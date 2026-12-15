import { getRuntimeAdapter } from '../../runtime';
import { FetchParams } from '../ApiClient';
import { SiteAdapter, FetchListResult, UnifiedVideoItem, FilterGroup, VideoVariant } from './SiteAdapter';
import { normalizeVideoUrl, getCanonicalVideoId } from './Helper';

export class XiaoHuangNiaoAdapter implements SiteAdapter {
    id = 'xiaohuangniao';
    name = 'XiaoHuangNiao (JSON API)';

    matches(hostname: string): boolean {
        return hostname.includes('xiaohuangniao.me');
    }

    getFilterGroups(_isAnime: boolean): FilterGroup[] {
        return [
            {
                id: 'sort',
                title: '排序 Sort',
                type: 'sort',
                options: [
                    { id: 'recent', label: '最新', en: 'Latest' },
                    { id: 'favorite', label: '最多点赞', en: 'Most Liked' },
                    { id: 'pv', label: '最多播放', en: 'Most Viewed' }
                ]
            }
        ];
    }

    private pickBestVideoUrl(tweet: any): {
        videoUrl: string;
        previewUrl?: string;
        variants: VideoVariant[];
        durationMs: number;
    } {
        const candidates: VideoVariant[] = [];
        const seen = new Set<string>();
        const pushCandidate = (rawUrl: any, bitrate?: any, width?: any, height?: any) => {
            const url = normalizeVideoUrl(rawUrl);
            if (!url || seen.has(url)) return;
            seen.add(url);
            const br = Number(bitrate || 0) || undefined;
            const w = Number(width || 0) || undefined;
            const h = Number(height || 0) || undefined;
            candidates.push({ url, bitrate: br, width: w, height: h });
        };

        // 1. Modern mediaUrls[] array
        const mediaUrls = Array.isArray(tweet?.mediaUrls) ? tweet.mediaUrls : [];
        const videoEntries = mediaUrls
            .filter((m: any) => m && m.url && (m.type === 'video' || String(m.url).includes('.mp4')))
            .sort((a: any, b: any) => Number(b.bitrate || 0) - Number(a.bitrate || 0));
        videoEntries.forEach((m: any) => pushCandidate(m.url, m.bitrate, m.width, m.height));

        // 2. Modern extendedEntities.media[].video_info (snake_case)
        const extMedia = Array.isArray(tweet?.extendedEntities?.media) ? tweet.extendedEntities.media : [];
        const extWithVideo = extMedia.find((m: any) => Array.isArray(m?.video_info?.variants));
        const extVariants = (extWithVideo?.video_info?.variants || [])
            .filter((v: any) => v && v.url && (v.content_type === 'video/mp4' || String(v.url).includes('.mp4')))
            .sort((a: any, b: any) => Number(b.bitrate || 0) - Number(a.bitrate || 0));
        extVariants.forEach((v: any) => pushCandidate(v.url, v.bitrate));

        // 3. Legacy mediaEntities[].videoInfo (camelCase)
        const legacyMedia = tweet?.mediaEntities?.[0];
        const legacyVariants = (legacyMedia?.videoInfo?.variants || [])
            .filter((v: any) => v && v.url && (v.contentType === 'video/mp4' || String(v.url).includes('.mp4')))
            .sort((a: any, b: any) => Number(b.bitrate || 0) - Number(a.bitrate || 0));
        legacyVariants.forEach((v: any) => pushCandidate(v.url, v.bitrate));

        candidates.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
        candidates.forEach((v, idx) => {
            v.quality = idx === 0 ? 'hd' : (idx === candidates.length - 1 ? 'low' : 'sd');
        });

        const videoUrl = candidates[0]?.url || '';
        const lowest = candidates.length > 1 ? candidates[candidates.length - 1].url : '';
        const previewUrl = lowest && lowest !== videoUrl ? lowest : undefined;
        const durationMs = Number(
            extWithVideo?.video_info?.duration_millis ||
            videoEntries[0]?.duration ||
            legacyMedia?.videoInfo?.durationMillis ||
            0
        );

        return { videoUrl, previewUrl, variants: candidates, durationMs };
    }

    async fetchList(params: FetchParams, _isAnime: boolean): Promise<FetchListResult> {
        const runtime = getRuntimeAdapter();
        const origin = window.location.origin;

        const pageNum = Math.max(1, parseInt(params.cursor || '1', 10) || 1);
        const page = String(pageNum);
        const limit = String(params.per_page || 40);

        const q = new URLSearchParams();
        q.append('page', page);
        q.append('limit', limit);
        q.append('minDuration', '1000');

        if (params.sort === 'favorite') {
            q.append('order', 'likeCount');
        } else if (params.sort === 'pv') {
            q.append('order', 'viewCount');
        } else {
            q.append('order', 'tweetId');
        }

        if (params.range && params.range !== 'daily') {
            q.append('range', params.range);
        }

        const res = await runtime.http.request<string>({
            method: 'GET',
            url: `${origin}/api/tweet?${q.toString()}`,
            headers: { Accept: 'application/json' },
            responseType: 'text',
            timeoutMs: 8000,
        });

        if (res.status >= 200 && res.status < 300) {
            let data: any;
            try {
                data = JSON.parse(res.text);
            } catch {
                throw new Error('Failed to parse XiaoHuangNiao JSON response');
            }

            const rawTweets = Array.isArray(data)
                ? data
                : (data?.data?.tweets || data?.data || data?.tweets || []);
            const posts: UnifiedVideoItem[] = [];

            rawTweets.forEach((t: any) => {
                if (t.isPinned && pageNum > 1) return;

                const { videoUrl, previewUrl, variants, durationMs } = this.pickBestVideoUrl(t);
                if (!videoUrl) return;

                const extMedia = t.extendedEntities?.media?.[0];
                const legacyMedia = t.mediaEntities?.[0];
                const thumb = normalizeVideoUrl(
                    extMedia?.media_url_https ||
                    extMedia?.media_url ||
                    legacyMedia?.media_url_https ||
                    legacyMedia?.media_url ||
                    ''
                );

                const ar = extMedia?.video_info?.aspect_ratio;
                const aspectRatio =
                    Array.isArray(ar) && Number(ar[0]) > 0 && Number(ar[1]) > 0
                        ? Number(ar[0]) / Number(ar[1])
                        : undefined;

                const author = t.author?.userName || 'unknown';
                const authorDisplayName = t.author?.name || author;
                const authorAvatar = normalizeVideoUrl(t.author?.profilePicture || '') || undefined;
                const duration = durationMs > 0 ? Math.round(durationMs / 1000) : 0;
                const normVideoUrl = normalizeVideoUrl(videoUrl);
                const tweetIdStr = String(t.tweetId || t.id);

                posts.push({
                    id: getCanonicalVideoId({ id: tweetIdStr, url: normVideoUrl }),
                    url_cd: tweetIdStr,
                    thumbnail: thumb,
                    title: t.text || `小黄鸟视频 ${tweetIdStr}`,
                    tweet_account: author,
                    authorDisplayName,
                    authorAvatar,
                    favorite: Number(t.likeCount || 0),
                    pv: Number(t.viewCount || 0),
                    duration,
                    url: normVideoUrl,
                    previewUrl,
                    variants: variants.length > 0 ? variants : undefined,
                    publishedAt: t.tweetCreatedAt || undefined,
                    aspectRatio,
                    isDetailsLoaded: true,
                    originalUrl: `https://x.com/${author}/status/${tweetIdStr}`
                });
            });

            const totalPages = Number(data?.data?.totalPages || 0);
            const hasMore = totalPages > 0 ? pageNum < totalPages : rawTweets.length > 0;

            return {
                posts,
                nextCursor: String(pageNum + 1),
                hasMore
            };
        }

        throw new Error(`XiaoHuangNiao API Error: ${res.status}`);
    }

    async fetchDetailHtml(_postId: string): Promise<string> {
        return '';
    }

    async resolveVideoUrl(videoPath: string): Promise<string> {
        return normalizeVideoUrl(videoPath);
    }
}
