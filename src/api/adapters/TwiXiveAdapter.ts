import { getRuntimeAdapter } from '../../runtime';
import { FetchParams } from '../ApiClient';
import { SiteAdapter, FetchListResult, UnifiedVideoItem, FilterGroup, AdapterCapabilities } from './SiteAdapter';
import { normalizeVideoUrl, getCanonicalVideoId, requestWithRetry } from './Helper';

interface TwiXiveAuthor {
    id?: string | number;
    username?: string;
    name?: string;
    avatar?: string;
}

interface TwiXiveVideo {
    id?: string | number;
    postId?: string | number;
    authorId?: string | number;
    url?: string;
    thumbnail?: string;
    width?: number;
    height?: number;
    createdAt?: string;
    author?: TwiXiveAuthor;
}

interface TwiXiveMetrics {
    downloads?: number;
    archives?: number;
    score?: number;
}

interface TwiXiveRankingItem {
    video?: TwiXiveVideo;
    metrics?: TwiXiveMetrics;
}

interface TwiXiveRankingResponse {
    items?: TwiXiveRankingItem[];
}

interface TwiXiveAuthorVideosResponse {
    user?: TwiXiveAuthor;
    videos?: TwiXiveVideo[];
    pageInfo?: {
        hasNextPage?: boolean;
        nextCursor?: string | null;
    };
}

interface TwiXiveModeSpec {
    file: string;
    kind: 'day' | 'trend' | 'new';
    days?: number;
}

/**
 * TwiXive (twixive.net) Adapter
 *
 * - Primary: Public static CDN JSON at https://data.twixive.net/ranking/{other/}{day-1|day-3|day-7|trend|new}.json (no Referer required)
 * - Fallback: Dynamic API /api/rankings/video?kind=&days=&region=&limit=&offset= (requires Referer via preferGm)
 * - Author feed: /api/users/{username}/videos?limit=20&cursor=... (requires Referer via preferGm)
 */
export class TwiXiveAdapter implements SiteAdapter {
    id = 'twixive';
    name = 'TwiXive (Next.js CDN JSON & API)';
    readonly capabilities: AdapterCapabilities = {
        authorVideos: true,
    };

    private static readonly CDN_BASE = 'https://data.twixive.net';
    private static readonly CACHE_TTL_MS = 5 * 60_000;
    private static readonly MAX_CACHE_KEYS = 10;

    private static readonly RANGE_MAP: Record<string, string> = {
        daily: '24h',
        '24h': '24h',
        '3days': '3days',
        '3d': '3days',
        weekly: '7days',
        '7days': '7days',
        '7d': '7days',
        monthly: '7days',
        all: '7days',
        trend: 'trend',
        trending: 'trend',
        new: 'new',
        recent: 'new',
    };

    private static readonly MODE_SPECS: Record<string, TwiXiveModeSpec> = {
        '24h': { file: 'day-1.json', kind: 'day', days: 1 },
        '3days': { file: 'day-3.json', kind: 'day', days: 3 },
        '7days': { file: 'day-7.json', kind: 'day', days: 7 },
        trend: { file: 'trend.json', kind: 'trend' },
        new: { file: 'new.json', kind: 'new' },
    };

    private rankingCache = new Map<string, { items: UnifiedVideoItem[]; expiresAt: number }>();

    matches(hostname: string): boolean {
        return hostname.includes('twixive.net');
    }

    getSiteKey(): string {
        return 'twixive';
    }

    getFilterGroups(_isAnime: boolean): FilterGroup[] {
        return [
            {
                id: 'range',
                title: '排行范围',
                type: 'range',
                options: [
                    { id: '24h', label: '24小时榜', en: '24 Hours' },
                    { id: '3days', label: '3天榜', en: '3 Days' },
                    { id: '7days', label: '7天榜', en: '7 Days' },
                    { id: 'trend', label: '热门趋势', en: 'Trending' },
                    { id: 'new', label: '最新视频', en: 'Latest' },
                ],
            },
            {
                id: 'category',
                title: '地区 Region',
                type: 'category',
                options: [
                    { id: 'JP', label: '日本区', en: 'Japan' },
                    { id: 'OTHER', label: '国际区', en: 'Global' },
                ],
            },
        ];
    }

    private parseJsonBody<T>(data: unknown, text?: string): T | null {
        if (data && typeof data === 'object') {
            return data as T;
        }
        if (typeof text === 'string' && text.trim()) {
            try {
                return JSON.parse(text) as T;
            } catch {
                return null;
            }
        }
        return null;
    }

    private setCache(key: string, items: UnifiedVideoItem[]): void {
        if (this.rankingCache.has(key)) {
            this.rankingCache.delete(key);
        } else if (this.rankingCache.size >= TwiXiveAdapter.MAX_CACHE_KEYS) {
            const oldest = this.rankingCache.keys().next().value;
            if (oldest !== undefined) {
                this.rankingCache.delete(oldest);
            }
        }
        this.rankingCache.set(key, {
            items,
            expiresAt: Date.now() + TwiXiveAdapter.CACHE_TTL_MS,
        });
    }

    private mapVideoEntry(
        video: TwiXiveVideo | undefined,
        metrics?: TwiXiveMetrics,
        fallbackAuthor?: TwiXiveAuthor,
        fallbackId: string = ''
    ): UnifiedVideoItem | null {
        if (!video) return null;
        const normVideo = normalizeVideoUrl(video.url);
        if (!normVideo || normVideo.includes('/cdn-cgi/') || normVideo.includes('__cf_chl')) {
            return null;
        }

        const normThumb = normalizeVideoUrl(video.thumbnail);
        const author = video.author || fallbackAuthor;
        const username = (author?.username || '').replace(/^@/, '').trim() || 'unknown';
        const authorDisplayName = author?.name?.trim() || undefined;
        const authorAvatar = normalizeVideoUrl(author?.avatar) || undefined;
        const authorId = author?.id
            ? String(author.id)
            : (video.authorId ? String(video.authorId) : undefined);

        const postId = String(video.postId || '').trim();
        const rawId = String(video.id || postId || fallbackId).trim();
        const canonicalId = getCanonicalVideoId({ id: rawId, url: normVideo });

        const w = Number(video.width || 0);
        const h = Number(video.height || 0);
        const aspectRatio = w > 0 && h > 0 ? w / h : undefined;

        const favorite = Math.round(Number(metrics?.archives || 0));
        const pv = Math.round(Number(metrics?.downloads || 0));
        const title = authorDisplayName
            ? `${authorDisplayName} (@${username})`
            : (username !== 'unknown' ? `@${username}` : `TwiXive #${rawId}`);

        const originalUrl =
            postId && /^\d+$/.test(postId)
                ? (username !== 'unknown'
                    ? `https://x.com/${username}/status/${postId}`
                    : `https://x.com/i/status/${postId}`)
                : `https://twixive.net/video/${encodeURIComponent(rawId)}`;

        return {
            id: canonicalId,
            url_cd: rawId,
            thumbnail: normThumb,
            title,
            tweet_account: username,
            authorDisplayName,
            authorAvatar,
            authorId,
            favorite,
            pv,
            duration: 0,
            url: normVideo,
            publishedAt: video.createdAt || undefined,
            aspectRatio,
            isDetailsLoaded: true,
            originalUrl,
        };
    }

    private slicePage(items: UnifiedVideoItem[], offset: number, limit: number): FetchListResult {
        const posts = items.slice(offset, offset + limit);
        const nextOffset = offset + limit;
        const hasMore = nextOffset < items.length;
        return {
            posts,
            nextCursor: hasMore ? String(nextOffset) : '',
            hasMore,
        };
    }

    async fetchList(params: FetchParams, _isAnime: boolean): Promise<FetchListResult> {
        const runtime = getRuntimeAdapter();
        const origin = (typeof window !== 'undefined' && window.location?.origin) || runtime.env.apiBase || 'https://twixive.net';

        const mode = TwiXiveAdapter.RANGE_MAP[params.range || '24h'] ?? '24h';
        const spec = TwiXiveAdapter.MODE_SPECS[mode] || TwiXiveAdapter.MODE_SPECS['24h'];
        const region = params.category === 'OTHER' ? 'OTHER' : 'JP';
        const offset = Math.max(0, parseInt(params.cursor || '0', 10) || 0);
        const limit = Math.max(1, params.per_page || 50);

        const cacheKey = `${region}:${mode}`;
        const cached = this.rankingCache.get(cacheKey);
        if (cached && Date.now() < cached.expiresAt) {
            return this.slicePage(cached.items, offset, limit);
        }

        // Primary: public static JSON CDN (no Referer required)
        const cdnPath = region === 'OTHER' ? `other/${spec.file}` : spec.file;
        const cdnUrl = `${TwiXiveAdapter.CDN_BASE}/ranking/${cdnPath}`;
        try {
            const cdnRes = await requestWithRetry(
                () => runtime.http.request<TwiXiveRankingResponse>({
                    method: 'GET',
                    url: cdnUrl,
                    headers: { Accept: 'application/json' },
                    responseType: 'json',
                    timeoutMs: 10000,
                }),
                { maxRetries: 2, baseDelayMs: 450 }
            );
            if (cdnRes.status >= 200 && cdnRes.status < 300) {
                const payload = this.parseJsonBody<TwiXiveRankingResponse>(cdnRes.data, cdnRes.text);
                if (payload && Array.isArray(payload.items)) {
                    const mapped: UnifiedVideoItem[] = [];
                    payload.items.forEach((entry, idx) => {
                        const item = this.mapVideoEntry(entry?.video, entry?.metrics, undefined, `${mode}_${idx}`);
                        if (item) mapped.push(item);
                    });
                    this.setCache(cacheKey, mapped);
                    return this.slicePage(mapped, offset, limit);
                }
            }
        } catch {
            // Fall through to Referer-authenticated API endpoint below
        }

        // Fallback: dynamic API requires explicit Referer via GM_xmlhttpRequest (bypasses document no-referrer meta)
        const q = new URLSearchParams({
            kind: spec.kind,
            region,
            limit: String(limit),
            offset: String(offset),
        });
        if (spec.days !== undefined) {
            q.set('days', String(spec.days));
        }

        const apiRes = await requestWithRetry(
            () => runtime.http.request<TwiXiveRankingResponse>({
                method: 'GET',
                url: `${origin}/api/rankings/video?${q.toString()}`,
                headers: {
                    Accept: 'application/json',
                    Referer: `${origin}/ranking/24h`,
                },
                responseType: 'json',
                timeoutMs: 10000,
                preferGm: true,
            }),
            { maxRetries: 2, baseDelayMs: 450 }
        );

        if (apiRes.status >= 200 && apiRes.status < 300) {
            const payload = this.parseJsonBody<TwiXiveRankingResponse>(apiRes.data, apiRes.text);
            const rawItems = Array.isArray(payload?.items) ? payload.items : [];
            const posts: UnifiedVideoItem[] = [];
            rawItems.forEach((entry, idx) => {
                const item = this.mapVideoEntry(entry?.video, entry?.metrics, undefined, `${mode}_${offset + idx}`);
                if (item) posts.push(item);
            });
            const hasMore = posts.length >= limit;
            return {
                posts,
                nextCursor: hasMore ? String(offset + posts.length) : '',
                hasMore,
            };
        }

        throw new Error(`TwiXive API Error: ${apiRes.status}`);
    }

    async fetchAuthorVideos(username: string, cursor?: string): Promise<FetchListResult> {
        const cleanUser = (username || '').replace(/^@/, '').trim();
        if (!cleanUser || cleanUser === 'unknown' || cleanUser === 'loading') {
            return { posts: [], nextCursor: '', hasMore: false };
        }

        const runtime = getRuntimeAdapter();
        const origin = (typeof window !== 'undefined' && window.location?.origin) || runtime.env.apiBase || 'https://twixive.net';
        const q = new URLSearchParams({ limit: '20' });
        if (cursor) {
            q.set('cursor', cursor);
        }

        try {
            const res = await requestWithRetry(
                () => runtime.http.request<TwiXiveAuthorVideosResponse>({
                    method: 'GET',
                    url: `${origin}/api/users/${encodeURIComponent(cleanUser)}/videos?${q.toString()}`,
                    headers: {
                        Accept: 'application/json',
                        Referer: `${origin}/user/${encodeURIComponent(cleanUser)}`,
                    },
                    responseType: 'json',
                    timeoutMs: 10000,
                    preferGm: true,
                }),
                { maxRetries: 1, baseDelayMs: 450 }
            );

            if (res.status >= 200 && res.status < 300) {
                const payload = this.parseJsonBody<TwiXiveAuthorVideosResponse>(res.data, res.text);
                const rawVideos = Array.isArray(payload?.videos) ? payload.videos : [];
                const posts: UnifiedVideoItem[] = [];
                rawVideos.forEach((video, idx) => {
                    const item = this.mapVideoEntry(video, undefined, payload?.user, `${cleanUser}_${idx}`);
                    if (item) posts.push(item);
                });
                const nextCursor = payload?.pageInfo?.hasNextPage && payload?.pageInfo?.nextCursor
                    ? String(payload.pageInfo.nextCursor)
                    : '';
                return {
                    posts,
                    nextCursor,
                    hasMore: Boolean(nextCursor),
                };
            }
        } catch {
            // Return empty author feed on failure
        }

        return { posts: [], nextCursor: '', hasMore: false };
    }
}
