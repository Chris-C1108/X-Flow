import { ApiClient, FetchParams } from './ApiClient';
import { CacheManager, QueryState } from './CacheManager';
import { log } from '../utils/Logger';
import { getRuntimeAdapter } from '../runtime';
import type { RuntimeAdapter } from '../runtime/adapter';
import { AdapterManager } from './adapters/AdapterManager';
import { getCanonicalVideoId } from './adapters/Helper';
import type {
    UnifiedVideoItem,
    FilterGroup,
    AdapterCapabilities,
    AdapterComment,
    FetchListResult,
} from './adapters/SiteAdapter';

export interface LoadResult {
    fromCache: boolean;
}

/**
 * 职责：
 * 1. 维护内存中的视频数据池
 * 2. 自动补充数据，防止用户刷到底部白屏
 * 3. 限制并发请求，避免原站 429
 * 4. CacheManager 集成：缓存已加载组合，支持秒开切换
 * 5. 后台预加载：预取相邻维度组合的第一页
 */
export class PoolManager {
    private api: ApiClient;
    private cache: CacheManager;
    private dataPool: UnifiedVideoItem[] = [];
    private isLoading: boolean = false;
    private hasMore: boolean = true;
    private listeners: ((items: UnifiedVideoItem[]) => void)[] = [];
    private detailListeners: ((item: UnifiedVideoItem) => void)[] = [];
    private activeRequestId: number = 0;
    private preloadInFlight = new Set<string>();
    private detailInFlight = new Map<string, Promise<UnifiedVideoItem>>();
    private prefetchBackoffUntil = 0;
    private readonly runtime: RuntimeAdapter;

    // Current active query state
    private currentQuery: QueryState = {
        isAnimeOnly: false,
        range: 'daily',
        sort: 'favorite',
        perPage: 50,
    };
    private nextCursor: string = '';

    constructor(runtime: RuntimeAdapter = getRuntimeAdapter()) {
        this.runtime = runtime;
        this.api = new ApiClient(runtime);
        this.cache = new CacheManager();
        // Sync initial channel from domain detection
        this.currentQuery.isAnimeOnly = this.api.getIsAnime();
    }

    /**
     * 加载初始数据。先查缓存，命中则秒开；否则 fetch page 1。
     */
    public async loadInitialData(params: Partial<QueryState> = {}): Promise<LoadResult> {
        const requestId = ++this.activeRequestId;

        // Merge incoming params into current query
        this.currentQuery = {
            ...this.currentQuery,
            ...params,
        };
        this.nextCursor = '';
        this.dataPool = [];
        this.hasMore = true;
        this.isLoading = false;

        // Sync channel to ApiClient
        this.api.setChannel(this.currentQuery.isAnimeOnly);

        log(`PoolManager: loadInitialData for ${this.cache.makeKey(this.currentQuery)}`);

        // Check cache
        const cached = this.cache.get(this.currentQuery);
        if (cached) {
            log(`PoolManager: Cache HIT — ${cached.items.length} items`);
            this.dataPool = [...cached.items];
            this.nextCursor = cached.nextCursor;
            this.hasMore = cached.hasMore;
            this.listeners.forEach(cb => cb(this.dataPool));
            return { fromCache: true };
        }

        // Cache miss → fetch from API
        log('PoolManager: Cache MISS — fetching page 1');
        await this.fetchPageInternal(requestId);
        return { fromCache: false };
    }

    /**
     * 加载下一页数据（分页续取）
     */
    public async fetchNextPage(): Promise<UnifiedVideoItem[]> {
        if (this.isLoading || !this.hasMore) return [];
        const requestId = this.activeRequestId; // Use current request scope
        return this.fetchPageInternal(requestId);
    }

    /**
     * 内部 fetch 实现，带请求 ID 防竞态
     */
    private async fetchPageInternal(requestId: number): Promise<UnifiedVideoItem[]> {
        if (this.isLoading) return [];
        this.isLoading = true;

        const queryKey = this.cache.makeKey(this.currentQuery);
        log(`PoolManager: Fetching page for ${queryKey} with cursor ${this.nextCursor}`);

        try {
            const { isAnimeOnly: _isAnime, perPage: _perPage, ...extraParams } = this.currentQuery;
            const fetchParams: FetchParams = {
                ...extraParams,
                range: this.currentQuery.range,
                sort: this.currentQuery.sort,
                category: this.currentQuery.category || '',
                cursor: this.nextCursor,
                per_page: this.currentQuery.perPage || 80,
            };
            const data = await this.api.fetchList(fetchParams);

            // Stale response guard: ignore if a newer request has been issued
            if (requestId !== this.activeRequestId) {
                log('PoolManager: Stale response discarded');
                return [];
            }

            if (data?.posts?.length > 0) {
                const newItems = data.posts;
                this.dataPool = [...this.dataPool, ...newItems];
                this.nextCursor = data.nextCursor || '';
                this.hasMore = data.hasMore || false;

                if (!this.nextCursor) {
                    this.hasMore = false;
                }

                // Update cache with accumulated data
                this.cache.set(this.currentQuery, {
                    items: [...this.dataPool],
                    nextCursor: this.nextCursor,
                    hasMore: this.hasMore,
                    updatedAt: Date.now(),
                });

                this.listeners.forEach(cb => cb(newItems));
                return newItems;
            } else {
                this.hasMore = false;
                return [];
            }
        } catch (e) {
            log('加载更多数据失败', e);
            throw e;
        } finally {
            this.isLoading = false;
        }
    }

    /**
     * 后台预加载指定维度组合的第一页（不影响当前 dataPool）
     */
    public async preload(query: QueryState): Promise<void> {
        if (this.cache.hasFresh(query)) return;

        const key = this.cache.makeKey(query);
        if (this.preloadInFlight.has(key)) return;

        this.preloadInFlight.add(key);
        log(`PoolManager: Preloading ${key}...`);

        try {
            // Use a fresh ApiClient to avoid mutating current channel state
            const tempApi = new ApiClient(this.runtime);
            tempApi.setChannel(query.isAnimeOnly);

            const { isAnimeOnly: _isAnime, perPage: _perPage, ...extraQueryParams } = query;
            const data = await tempApi.fetchList({
                ...extraQueryParams,
                range: query.range,
                sort: query.sort,
                category: query.category || '',
                cursor: '',
                per_page: query.perPage || 80,
            });

            const items = data?.posts || [];

            this.cache.set(query, {
                items,
                nextCursor: data?.nextCursor || '',
                hasMore: data?.hasMore || false,
                updatedAt: Date.now(),
            });
            log(`PoolManager: Preload done for ${key} (${items.length} items)`);
        } catch (e) {
            log(`PoolManager: Preload failed for ${key}`, e);
        } finally {
            this.preloadInFlight.delete(key);
        }
    }

    public supportsLazyDetails(): boolean {
        const adapter = AdapterManager.getInstance().getActiveAdapter();
        return typeof adapter.fetchDetailHtml === 'function' && typeof adapter.parseDetailHtml === 'function';
    }

    /**
     * 延迟加载视频详情（推特账号，标题，最终视频流地址）
     */
    public async loadDetails(item: UnifiedVideoItem, options?: { force?: boolean }): Promise<UnifiedVideoItem> {
        const force = Boolean(options?.force);
        if (!item) return item;
        if (!force && item.isDetailsLoaded && item.url) return item;
        if (force && !this.supportsLazyDetails()) return item;

        const lookupId = item.url_cd || item.id;
        const flightKey = `${this.getSiteKey()}:${lookupId}`;
        const existing = this.detailInFlight.get(flightKey);
        if (existing) return existing;

        const task = (async (): Promise<UnifiedVideoItem> => {
            try {
                log(`PoolManager: Loading details for post ${lookupId}`);
                const html = await this.api.fetchDetailHtml(lookupId);

                const adapter = AdapterManager.getInstance().getActiveAdapter();
                const parsed = adapter.parseDetailHtml ? adapter.parseDetailHtml(html) : {};

                if (parsed.tweetAccount && parsed.tweetAccount !== 'unknown' && parsed.tweetAccount !== 'loading') {
                    item.tweet_account = parsed.tweetAccount;
                } else if (!item.tweet_account || item.tweet_account === 'loading') {
                    item.tweet_account = 'unknown';
                }

                if (parsed.title && parsed.title !== 'Loading...') {
                    item.title = parsed.title;
                } else if (!item.title || item.title === 'Loading...') {
                    item.title = item.tweet_account && item.tweet_account !== 'unknown'
                        ? `@${item.tweet_account}`
                        : String(item.id || lookupId);
                }

                if (parsed.originalUrl) {
                    item.originalUrl = parsed.originalUrl;
                }
                if (typeof parsed.duration === 'number' && parsed.duration > 0) {
                    item.duration = Math.round(parsed.duration);
                }
                if (Array.isArray(parsed.tags) && parsed.tags.length > 0) {
                    item.tags = parsed.tags;
                }
                if (parsed.authorAvatar) {
                    item.authorAvatar = parsed.authorAvatar;
                }

                const videoPath = parsed.videoPath || '';
                if (videoPath) {
                    log(`PoolManager: Resolving video URL for ${videoPath}`);
                    let resolved = await this.api.resolveVideoUrl(videoPath);
                    if (resolved && resolved.startsWith('http://')) {
                        resolved = resolved.replace('http://', 'https://');
                    }
                    if (resolved) {
                        item.url = resolved;
                        item.id = getCanonicalVideoId(item);
                    }
                }
                item.isDetailsLoaded = Boolean(item.url);
                this.detailListeners.forEach(cb => cb(item));
                log(`PoolManager: Loaded details for ${item.id} (resolved=${Boolean(item.url)})`);
            } catch (e) {
                if (!item.url) {
                    item.isDetailsLoaded = false;
                }
                log(`PoolManager: Failed to load details for ${item.id}`, e);
            } finally {
                this.detailInFlight.delete(flightKey);
            }
            return item;
        })();

        this.detailInFlight.set(flightKey, task);
        return task;
    }

    public getFilterGroups(): FilterGroup[] {
        return this.api.getFilterGroups();
    }

    public getCapabilities(): Required<AdapterCapabilities> {
        return this.api.getCapabilities();
    }

    public getSiteKey(): string {
        return this.api.getSiteKey();
    }

    public async fetchAuthorVideos(username: string, cursor?: string, authorId?: string): Promise<FetchListResult> {
        return this.api.fetchAuthorVideos(username, cursor, authorId);
    }

    public async fetchSimilarVideos(item: UnifiedVideoItem): Promise<UnifiedVideoItem[]> {
        return this.api.fetchSimilarVideos(item);
    }

    public async fetchComments(item: UnifiedVideoItem): Promise<AdapterComment[]> {
        return this.api.fetchComments(item);
    }

    public async postComment(item: UnifiedVideoItem, message: string): Promise<boolean> {
        return this.api.postComment(item, message);
    }

    /**
     * 检查指定组合是否有新鲜缓存
     */
    public hasFreshCache(params: Partial<QueryState>): boolean {
        const query = { ...this.currentQuery, ...params };
        return this.cache.hasFresh(query);
    }

    /**
     * 从缓存层读取指定查询的数据（不影响当前 dataPool）。
     * 用于 Hero Carousel 等场景，与 TikTokMode 共享已缓冲视频数据。
     */
    public getCachedItems(params: Partial<QueryState>): UnifiedVideoItem[] {
        const query = { ...this.currentQuery, ...params };
        const entry = this.cache.get(query);
        return entry?.items || [];
    }

    public onDataAdded(cb: (items: UnifiedVideoItem[]) => void) {
        this.listeners.push(cb);
    }

    public onDetailLoaded(cb: (item: UnifiedVideoItem) => void) {
        this.detailListeners.push(cb);
    }

    public getIsLoading() {
        return this.isLoading;
    }

    public hasMoreData() {
        return this.hasMore;
    }

    public getDataPool(): UnifiedVideoItem[] {
        return this.customDataPool || this.dataPool;
    }

    public getCurrentQuery(): QueryState {
        return { ...this.currentQuery };
    }

    public getApiClient(): ApiClient {
        return this.api;
    }

    // ── Custom Data Pool (for bookmarks / author videos) ──────────
    private customDataPool: UnifiedVideoItem[] | null = null;

    public setCustomDataPool(list: UnifiedVideoItem[]) {
        this.customDataPool = list;
    }

    public clearCustomDataPool() {
        this.customDataPool = null;
    }

    public getRawDataPool(): UnifiedVideoItem[] {
        return this.dataPool;
    }

    public getCustomDataPool(): UnifiedVideoItem[] | null {
        return this.customDataPool;
    }

    // ── Background Details Prefetching ────────────────────────────
    private prefetchAbortId = 0;

    /**
     * 停止当前的后台预采集任务，释放 HTTP 连接池
     */
    public stopPrefetching() {
        this.prefetchAbortId++;
        log('PoolManager: Prefetching stopped');
    }

    /**
     * 后台串行视频预采集：从 currentIndex 起，逐个预加载接下来 count 个未加载详情的视频。
     * 单并发并在失败时触发短暂退避，降低 Cloudflare 限流与误报概率。
     */
    public async startPrefetching(currentIndex: number, count: number = 3, delayMs: number = 1200) {
        if (Date.now() < this.prefetchBackoffUntil) return;
        const abortId = ++this.prefetchAbortId;
        const pool = this.getDataPool();

        // 收集需要预加载详情的视频
        const itemsToPrefetch: UnifiedVideoItem[] = [];
        for (let offset = 1; offset <= count; offset++) {
            const idx = currentIndex + offset;
            if (idx >= pool.length) break;
            const item = pool[idx];
            if (item && !item.isDetailsLoaded) {
                itemsToPrefetch.push(item);
            }
        }

        if (itemsToPrefetch.length === 0) return;

        for (let i = 0; i < itemsToPrefetch.length; i++) {
            if (abortId !== this.prefetchAbortId) break;
            const item = itemsToPrefetch[i];
            try {
                const loaded = await this.loadDetails(item);
                if (!loaded?.url) {
                    this.prefetchBackoffUntil = Date.now() + 5000;
                    break;
                }
            } catch {
                this.prefetchBackoffUntil = Date.now() + 5000;
                break;
            }

            if (i < itemsToPrefetch.length - 1 && abortId === this.prefetchAbortId) {
                await new Promise(r => setTimeout(r, delayMs));
            }
        }
    }
}
