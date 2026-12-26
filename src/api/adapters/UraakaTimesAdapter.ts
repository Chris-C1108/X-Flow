import { getRuntimeAdapter } from '../../runtime';
import { FetchParams } from '../ApiClient';
import { SiteAdapter, FetchListResult, UnifiedVideoItem, FilterGroup, AdapterCapabilities } from './SiteAdapter';
import { normalizeVideoUrl, getCanonicalVideoId, requestWithRetry } from './Helper';

interface UraakaVideoEntry {
    tweet_id?: string;
    twitter_id?: string;
    video_link: string | null;
    video_link_low?: string | null;
    video_webp?: string | null;
    video_thumbnail: string | null;
    video_format?: string | null;
    duration?: number | null;
    is_myfans_sample?: boolean;
    source?: string;
}

interface UraakaTweet {
    tweet_id: string;
    twitter_id: string;
    tweet?: string;
    posted_text?: string;
    tweet_time?: string;
    views: number;
    favorite: number;
    good?: number;
    seo_title: string | null;
    is_super_promoted: boolean;
    myfans_promote?: boolean;
    has_playable_video?: boolean;
    twitter_source?: {
        tweet_id?: string;
        twitter_id?: string;
        video_link?: string;
        tweet_url?: string;
        duration?: number;
    };
    user?: {
        twitter_id: string;
        twitter_name: string;
        user_thumbnail?: string;
    };
    video: UraakaVideoEntry[];
    tags?: Array<{ tag_name: string }>;
}

/**
 * 裏垢タイムズ (uraaka-times.com) Adapter
 *
 * - Latest / Popular list: GET /api/tweets?sort={new|popular|recommend}&page={n}&limit={n}&playable=1
 * - Rankings: GET /api/tweets/ranking?period={daily|weekly|monthly|all}&playable=1
 * - Lazy UUID detail resolution: GET /api/tweets/{id}
 * - Author feed: GET /api/tweets?page={n}&limit=20&playable=1&user_id={username}
 */
export class UraakaTimesAdapter implements SiteAdapter {
    id = 'uraaka-times';
    name = '裏垢タイムズ (REST API)';
    readonly capabilities: AdapterCapabilities = {
        authorVideos: true,
        similarVideos: true,
    };

    private static readonly RANKING_PERIODS = new Set(['daily', 'weekly', 'monthly', 'all']);

    private static readonly SORT_MAP: Record<string, string> = {
        new: 'new',
        recent: 'new',
        popular: 'popular',
        recommend: 'recommend',
        favorite: 'popular',
        pv: 'popular'
    };

    matches(hostname: string): boolean {
        return hostname.includes('uraaka-times.com');
    }

    getFilterGroups(_isAnime: boolean): FilterGroup[] {
        return [
            {
                id: 'range',
                title: '榜单 Period',
                type: 'range',
                options: [
                    { id: 'new', label: '最新', en: 'Latest' },
                    { id: 'daily', label: '日榜', en: 'Daily' },
                    { id: 'weekly', label: '周榜', en: 'Weekly' },
                    { id: 'monthly', label: '月榜', en: 'Monthly' },
                    { id: 'all', label: '殿堂榜', en: 'All Time' },
                    { id: 'popular', label: '人気', en: 'Popular' }
                ]
            }
        ];
    }

    private mapTweetList(rawItems: UraakaTweet[]): UnifiedVideoItem[] {
        const posts: UnifiedVideoItem[] = [];

        rawItems.forEach((item) => {
            if (!item || !Array.isArray(item.video) || item.video.length === 0) return;

            const tweetIdStr = String(item.tweet_id || '');
            if (!tweetIdStr || tweetIdStr.startsWith('promoted_')) return;
            if (item.is_super_promoted) return;

            const directVid = item.video.find(
                (v) => !v.is_myfans_sample && typeof v.video_link === 'string' && v.video_link.includes('video.twimg.com')
            );

            // Keep items with either a direct video.twimg.com link OR a playable flag (UUID entries resolved lazily via /api/tweets/{id})
            if (!directVid && item.has_playable_video !== true) return;

            const firstVid = directVid || item.video[0];
            const normVideoUrl = directVid ? normalizeVideoUrl(directVid.video_link) : '';
            const thumb = normalizeVideoUrl(firstVid?.video_thumbnail || firstVid?.video_webp || '');
            const handle = item.user?.twitter_id || item.twitter_id || 'unknown';

            const rawText = item.seo_title || item.tweet || item.posted_text || '';
            const title =
                (rawText.length > 120 ? rawText.substring(0, 120) + '...' : rawText) ||
                `@${handle}`;

            const isNumericId = /^\d+$/.test(tweetIdStr);
            const canonicalId = normVideoUrl
                ? getCanonicalVideoId({ id: tweetIdStr, url: normVideoUrl })
                : tweetIdStr;
            const previewUrl =
                directVid?.video_link_low && directVid.video_link_low.includes('video.twimg.com')
                    ? normalizeVideoUrl(directVid.video_link_low)
                    : undefined;
            const tags = (item.tags || [])
                .map(t => t.tag_name?.trim())
                .filter((x): x is string => Boolean(x));

            posts.push({
                id: canonicalId,
                url_cd: tweetIdStr,
                thumbnail: thumb,
                title,
                tweet_account: handle,
                authorDisplayName: item.user?.twitter_name,
                authorAvatar: normalizeVideoUrl(item.user?.user_thumbnail) || undefined,
                favorite: Number(item.favorite ?? item.good ?? 0),
                pv: Number(item.views || 0),
                duration: Math.round(Number(directVid?.duration || 0)),
                url: normVideoUrl,
                previewUrl: previewUrl && previewUrl !== normVideoUrl ? previewUrl : undefined,
                tags: tags.length > 0 ? tags : undefined,
                publishedAt: item.tweet_time || undefined,
                isDetailsLoaded: Boolean(normVideoUrl),
                originalUrl: isNumericId
                    ? `https://x.com/${handle}/status/${tweetIdStr}`
                    : `https://uraaka-times.com/detail/${tweetIdStr}`
            });
        });

        return posts;
    }

    async fetchList(params: FetchParams, _isAnime: boolean): Promise<FetchListResult> {
        const runtime = getRuntimeAdapter();
        const origin = window.location.origin;

        const mode = params.range || params.sort || 'new';

        if (UraakaTimesAdapter.RANKING_PERIODS.has(mode)) {
            const url = `${origin}/api/tweets/ranking?period=${encodeURIComponent(mode)}&playable=1`;
            const res = await runtime.http.request<UraakaTweet[]>({
                method: 'GET',
                url,
                headers: { Accept: 'application/json' },
                responseType: 'json',
                timeoutMs: 10000,
            });

            if (res.status >= 200 && res.status < 300) {
                const rawItems: UraakaTweet[] = Array.isArray(res.data) ? res.data : [];
                return {
                    posts: this.mapTweetList(rawItems),
                    nextCursor: '',
                    hasMore: false
                };
            }

            throw new Error(`UraakaTimes Ranking API Error: ${res.status}`);
        }

        const sort = UraakaTimesAdapter.SORT_MAP[mode] ?? 'new';
        const pageNum = Math.max(1, parseInt(params.cursor || '1', 10) || 1);
        const limitNum = params.per_page || 50;
        const url = `${origin}/api/tweets?sort=${encodeURIComponent(sort)}&page=${pageNum}&limit=${limitNum}&playable=1`;

        const res = await runtime.http.request<UraakaTweet[]>({
            method: 'GET',
            url,
            headers: { Accept: 'application/json' },
            responseType: 'json',
            timeoutMs: 10000,
        });

        if (res.status >= 200 && res.status < 300) {
            const rawItems: UraakaTweet[] = Array.isArray(res.data) ? res.data : [];
            const posts = this.mapTweetList(rawItems);

            return {
                posts,
                nextCursor: String(pageNum + 1),
                hasMore: rawItems.length >= Math.min(limitNum, 20)
            };
        }

        throw new Error(`UraakaTimes API Error: ${res.status}`);
    }

    async fetchDetailHtml(postId: string): Promise<string> {
        if (!postId) return '';
        const runtime = getRuntimeAdapter();
        const origin = window.location.origin;

        const res = await requestWithRetry(
            () => runtime.http.request<string>({
                method: 'GET',
                url: `${origin}/api/tweets/${encodeURIComponent(postId)}`,
                headers: { Accept: 'application/json' },
                responseType: 'text',
                timeoutMs: 8000,
            }),
            { maxRetries: 2, baseDelayMs: 450 }
        );

        if (res.status >= 200 && res.status < 300) {
            return res.text;
        }
        return '';
    }

    parseDetailHtml(html: string): {
        title?: string;
        tweetAccount?: string;
        videoPath?: string;
        originalUrl?: string;
        duration?: number;
    } {
        if (!html) return {};

        try {
            const data = JSON.parse(html) as UraakaTweet;
            const videos = Array.isArray(data?.video) ? data.video : [];
            const isSafeLink = (u: string | null | undefined): u is string =>
                typeof u === 'string' && !u.includes('/cdn-cgi/') && !u.includes('__cf_chl');

            const vid =
                videos.find(
                    (v) => !v.is_myfans_sample && isSafeLink(v.video_link) && v.video_link.includes('video.twimg.com')
                ) ||
                videos.find((v) => !v.is_myfans_sample && isSafeLink(v.video_link) && v.video_link.includes('.mp4')) ||
                videos.find((v) => isSafeLink(v.video_link) && v.video_link.includes('.mp4'));

            const twSrc = data.twitter_source;
            const rawVideoLink = vid?.video_link || (isSafeLink(twSrc?.video_link) ? twSrc.video_link : '') || '';
            const videoPath = normalizeVideoUrl(rawVideoLink);
            const rawDuration = vid?.duration || twSrc?.duration;
            const duration = rawDuration ? Math.round(Number(rawDuration)) : undefined;
            const tweetAccount = vid?.twitter_id || twSrc?.twitter_id || data.user?.twitter_id || data.twitter_id || undefined;
            const rawTweetId = String(vid?.tweet_id || twSrc?.tweet_id || '');
            const originalUrl =
                twSrc?.tweet_url ||
                (rawTweetId && /^\d+$/.test(rawTweetId)
                    ? `https://x.com/${tweetAccount || 'i'}/status/${rawTweetId}`
                    : undefined);

            const rawText = data.seo_title || data.tweet || data.posted_text || '';
            const title = rawText ? (rawText.length > 120 ? rawText.substring(0, 120) + '...' : rawText) : undefined;

            return {
                title,
                tweetAccount,
                videoPath,
                originalUrl,
                duration
            };
        } catch {
            return {};
        }
    }

    async resolveVideoUrl(videoPath: string): Promise<string> {
        return normalizeVideoUrl(videoPath);
    }

    async fetchAuthorVideos(username: string, cursor?: string): Promise<FetchListResult> {
        if (!username || username === 'unknown' || username === 'loading') {
            return { posts: [], nextCursor: '', hasMore: false };
        }

        const runtime = getRuntimeAdapter();
        const origin = window.location.origin;
        const pageNum = Math.max(1, parseInt(cursor || '1', 10) || 1);
        const url = `${origin}/api/tweets?page=${pageNum}&limit=20&playable=1&user_id=${encodeURIComponent(username)}`;

        const res = await runtime.http.request<UraakaTweet[]>({
            method: 'GET',
            url,
            headers: { Accept: 'application/json' },
            responseType: 'json',
            timeoutMs: 10000,
        });

        if (res.status >= 200 && res.status < 300) {
            const rawItems: UraakaTweet[] = Array.isArray(res.data) ? res.data : [];
            return {
                posts: this.mapTweetList(rawItems),
                nextCursor: String(pageNum + 1),
                hasMore: rawItems.length >= 20
            };
        }

        return { posts: [], nextCursor: '', hasMore: false };
    }

    async fetchSimilarVideos(item: UnifiedVideoItem): Promise<UnifiedVideoItem[]> {
        const id = item.url_cd || item.id;
        if (!id) return [];

        const runtime = getRuntimeAdapter();
        const origin = window.location.origin;

        try {
            const res = await runtime.http.request<UraakaTweet[]>({
                method: 'GET',
                url: `${origin}/api/tweets/${encodeURIComponent(id)}/similar?limit=20`,
                headers: { Accept: 'application/json' },
                responseType: 'json',
                timeoutMs: 8000,
            });
            if (res.status >= 200 && res.status < 300) {
                const rawItems: UraakaTweet[] = Array.isArray(res.data) ? res.data : [];
                return this.mapTweetList(rawItems);
            }
        } catch {
            // Return empty on failure
        }
        return [];
    }
}
