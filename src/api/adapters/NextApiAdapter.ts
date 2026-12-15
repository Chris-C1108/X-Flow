import { getRuntimeAdapter } from '../../runtime';
import { FetchParams } from '../ApiClient';
import { SiteAdapter, FetchListResult, UnifiedVideoItem, FilterGroup } from './SiteAdapter';
import { normalizeVideoUrl, getCanonicalVideoId } from './Helper';

export class NextApiAdapter implements SiteAdapter {
    id = 'nextapi';
    name = 'Next.js API (TwiKeep / TwiIdol)';

    private static readonly RANGE_MAP: Record<string, string> = {
        daily: '24h',
        weekly: '1w',
        monthly: '1m',
        all: '1y'
    };

    private static readonly METRIC_MAP: Record<string, string> = {
        favorite: 'likes',
        pv: 'views',
        downloads: 'downloads'
    };

    matches(hostname: string): boolean {
        return hostname.includes('twikeep.com') || hostname.includes('twiidol.com');
    }

    getSiteKey(hostname: string = window.location.hostname): string {
        return hostname.includes('twiidol.com') ? 'twiidol' : 'twikeep';
    }

    getFilterGroups(_isAnime: boolean): FilterGroup[] {
        const isIdol = window.location.hostname.includes('twiidol.com');
        return [
            {
                id: 'range',
                title: '范围 Range',
                type: 'range',
                options: [
                    { id: 'daily', label: '24小时', en: '24 Hours' },
                    { id: 'weekly', label: '1周', en: '1 Week' },
                    { id: 'monthly', label: '1个月', en: '1 Month' },
                    { id: 'all', label: '1年', en: '1 Year' }
                ]
            },
            {
                id: 'sort',
                title: '排序 Sort',
                type: 'sort',
                options: isIdol
                    ? [
                        { id: 'downloads', label: '下载最多' },
                        { id: 'recent', label: '最新视频' },
                        { id: 'favorite', label: '最多点赞' },
                        { id: 'pv', label: '最多播放' },
                        { id: 'random', label: '随机发现' }
                    ]
                    : [
                        { id: 'pv', label: '最多播放' },
                        { id: 'favorite', label: '最多点赞' },
                        { id: 'downloads', label: '下载最多' },
                        { id: 'recent', label: '最新视频' },
                        { id: 'random', label: '随机发现' }
                    ]
            }
        ];
    }

    private mapItems(rawItems: any[], metric: string): UnifiedVideoItem[] {
        return rawItems.map((item: any) => {
            const tweetId = String(item.tweetId || item.mediaKey || Date.now());
            const username = item.userName || 'unknown';
            const normUrl = normalizeVideoUrl(item.bestVideoUrl);
            const canonicalId = getCanonicalVideoId({ id: tweetId, url: normUrl });
            const hasCount = item.count !== undefined && item.count !== null;
            const countVal = hasCount ? Math.round(Number(item.count || 0)) : 0;
            const favorite = hasCount && metric === 'likes' ? countVal : 0;
            const pv = hasCount && (metric === 'views' || metric === 'downloads') ? countVal : 0;

            const publishedAt =
                item.createdAt ||
                item.updatedAt ||
                (typeof item.ts === 'number' ? new Date(item.ts).toISOString() : undefined);

            return {
                id: canonicalId,
                url_cd: tweetId,
                thumbnail: normalizeVideoUrl(item.thumbnailUrl),
                title: item.userDisplayName ? `${item.userDisplayName} (@${username})` : `@${username} 的视频`,
                tweet_account: username,
                authorDisplayName: item.userDisplayName || undefined,
                authorId: item.userId ? String(item.userId) : undefined,
                favorite,
                pv,
                duration: 0,
                url: normUrl,
                publishedAt,
                isDetailsLoaded: !!normUrl,
                originalUrl:
                    username !== 'unknown'
                        ? `https://x.com/${username}/status/${tweetId}`
                        : `https://x.com/i/status/${tweetId}`
            };
        });
    }

    async fetchList(params: FetchParams, _isAnime: boolean): Promise<FetchListResult> {
        const runtime = getRuntimeAdapter();
        const origin = window.location.origin;

        const mappedRange = NextApiAdapter.RANGE_MAP[params.range || 'daily'] ?? '24h';
        const mappedMetric = NextApiAdapter.METRIC_MAP[params.sort || 'favorite'] ?? 'likes';
        const cursor = params.cursor || '0';

        const fetchJson = async (url: string) => {
            return runtime.http.request<any>({
                method: 'GET',
                url,
                headers: { Accept: 'application/json' },
                responseType: 'json',
                timeoutMs: 8000,
            });
        };

        let url: string;
        if (params.sort === 'recent') {
            url = `${origin}/api/history?cursor=${encodeURIComponent(cursor)}`;
        } else if (params.sort === 'random') {
            url = `${origin}/api/history?cursor=${encodeURIComponent(cursor)}&random=1`;
        } else {
            url = `${origin}/api/ranking?range=${mappedRange}&metric=${mappedMetric}&cursor=${encodeURIComponent(cursor)}`;
        }

        let res = await fetchJson(url);

        if (res.status >= 200 && res.status < 300 && res.data?.ok) {
            let rawItems: any[] = res.data.items || [];
            let nextCursor = res.data.nextCursor;
            let resolvedMetric = (params.sort === 'recent' || params.sort === 'random') ? 'none' : mappedMetric;

            // TwiIdol / sparse-period fallback on initial page when ranking yields empty
            if (
                rawItems.length === 0 &&
                cursor === '0' &&
                params.sort !== 'recent' &&
                params.sort !== 'random'
            ) {
                if (mappedMetric !== 'downloads') {
                    const dlRes = await fetchJson(
                        `${origin}/api/ranking?range=${mappedRange}&metric=downloads&cursor=0`
                    ).catch(() => null);
                    if (dlRes && dlRes.status >= 200 && dlRes.status < 300 && dlRes.data?.ok && dlRes.data.items?.length > 0) {
                        rawItems = dlRes.data.items;
                        nextCursor = dlRes.data.nextCursor;
                        resolvedMetric = 'downloads';
                    }
                }
                if (rawItems.length === 0) {
                    const histRes = await fetchJson(`${origin}/api/history?cursor=0`).catch(() => null);
                    if (histRes && histRes.status >= 200 && histRes.status < 300 && histRes.data?.ok && histRes.data.items?.length > 0) {
                        rawItems = histRes.data.items;
                        nextCursor = histRes.data.nextCursor;
                        resolvedMetric = 'none';
                    }
                }
            }

            const posts = this.mapItems(rawItems, resolvedMetric);
            return {
                posts,
                nextCursor: nextCursor || '',
                hasMore: nextCursor !== null && nextCursor !== undefined && nextCursor !== ''
            };
        }

        throw new Error(`Next.js API Error: ${res.status}`);
    }

    async fetchAuthorVideos(_username: string, _cursor?: string): Promise<FetchListResult> {
        return { posts: [], nextCursor: '', hasMore: false };
    }
}
