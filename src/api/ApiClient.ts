import { getRuntimeAdapter } from '../runtime';
import type { RuntimeAdapter } from '../runtime/adapter';
import { AdapterManager } from './adapters/AdapterManager';
import {
    FetchListResult,
    UnifiedVideoItem,
    FilterGroup,
    AdapterCapabilities,
    AdapterComment,
} from './adapters/SiteAdapter';

export interface FetchParams {
    range?: string;
    cursor?: string;
    sort?: string;
    category?: string;
    per_page?: number;
    [key: string]: any;
}

/**
 * 基础 Fetch 封装 (限流、并发控制)
 */
export class ApiClient {
    private readonly baseUrl: string;
    private isAnime: number;
    private readonly runtime: RuntimeAdapter;

    constructor(runtime: RuntimeAdapter = getRuntimeAdapter()) {
        this.runtime = runtime;
        this.baseUrl = runtime.env.apiBase;
        this.isAnime = runtime.env.isAnimeHost ? 1 : 0;
    }

    public setChannel(isAnimeChannel: boolean) {
        this.isAnime = isAnimeChannel ? 1 : 0;
    }

    private stampSiteKey(items: UnifiedVideoItem[], siteKey: string): void {
        items.forEach((item) => {
            if (!item.siteKey) item.siteKey = siteKey;
        });
    }

    public getFilterGroups(): FilterGroup[] {
        const adapter = AdapterManager.getInstance().getActiveAdapter();
        return adapter.getFilterGroups ? adapter.getFilterGroups(this.isAnime === 1) : [];
    }

    public getCapabilities(): Required<AdapterCapabilities> {
        return AdapterManager.getInstance().getActiveCapabilities();
    }

    public getSiteKey(): string {
        return AdapterManager.getInstance().getActiveSiteKey();
    }

    public async fetchList(params: FetchParams = {}): Promise<FetchListResult> {
        const manager = AdapterManager.getInstance();
        const adapter = manager.getActiveAdapter();
        const result = await adapter.fetchList(params, this.isAnime === 1);
        this.stampSiteKey(result.posts, manager.getActiveSiteKey());
        return result;
    }

    public async fetchDetailHtml(postId: string): Promise<string> {
        const adapter = AdapterManager.getInstance().getActiveAdapter();
        if (adapter.fetchDetailHtml) {
            return adapter.fetchDetailHtml(postId);
        }
        return '';
    }

    public async resolveVideoUrl(videoPath: string): Promise<string> {
        const adapter = AdapterManager.getInstance().getActiveAdapter();
        if (adapter.resolveVideoUrl) {
            return adapter.resolveVideoUrl(videoPath);
        }
        return videoPath;
    }

    public async fetchAuthorVideos(username: string, cursor?: string, authorId?: string): Promise<FetchListResult> {
        const manager = AdapterManager.getInstance();
        const adapter = manager.getActiveAdapter();
        if (!adapter.fetchAuthorVideos) {
            return { posts: [], nextCursor: '', hasMore: false };
        }
        const result = await adapter.fetchAuthorVideos(username, cursor, authorId);
        this.stampSiteKey(result.posts, manager.getActiveSiteKey());
        return result;
    }

    public async fetchSimilarVideos(item: UnifiedVideoItem): Promise<UnifiedVideoItem[]> {
        const manager = AdapterManager.getInstance();
        const adapter = manager.getActiveAdapter();
        if (!adapter.fetchSimilarVideos) return [];
        const items = await adapter.fetchSimilarVideos(item);
        this.stampSiteKey(items, manager.getActiveSiteKey());
        return items;
    }

    public async fetchComments(item: UnifiedVideoItem): Promise<AdapterComment[]> {
        const adapter = AdapterManager.getInstance().getActiveAdapter();
        if (!adapter.fetchComments) return [];
        return adapter.fetchComments(item);
    }

    public async postComment(item: UnifiedVideoItem, message: string): Promise<boolean> {
        const adapter = AdapterManager.getInstance().getActiveAdapter();
        if (!adapter.postComment) return false;
        return adapter.postComment(item, message);
    }

    public getIsAnime(): boolean {
        return this.isAnime === 1;
    }
}

