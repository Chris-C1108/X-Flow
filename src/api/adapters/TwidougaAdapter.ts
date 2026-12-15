import { getRuntimeAdapter } from '../../runtime';
import { FetchParams } from '../ApiClient';
import { SiteAdapter, FetchListResult, UnifiedVideoItem, FilterGroup } from './SiteAdapter';
import { parseTwitterHandleFromUrl, normalizeVideoUrl, getCanonicalVideoId } from './Helper';

export class TwidougaAdapter implements SiteAdapter {
    id = 'twidouga';
    name = 'TwiDouga (HTML / JSON Hybrid)';

    matches(hostname: string): boolean {
        return hostname.includes('twidouga.net');
    }

    getFilterGroups(_isAnime: boolean): FilterGroup[] {
        return [
            {
                id: 'range',
                title: '排行 Period',
                type: 'range',
                options: [
                    { id: 'realtime', label: '实时排行', en: 'Realtime' },
                    { id: 'daily', label: '24小时榜', en: '24 Hours' },
                    { id: 'weekly', label: '周榜', en: 'Weekly' },
                    { id: 'monthly', label: '月榜', en: 'Monthly' },
                    { id: 'hot', label: '急上升', en: 'Trending' }
                ]
            }
        ];
    }

    private buildItem(input: {
        rawId?: string;
        videoUrl?: string;
        thumbUrl?: string;
        tweetUrl?: string;
        rankText?: string;
        fallbackId: string;
    }): UnifiedVideoItem | null {
        const normVideo = normalizeVideoUrl(input.videoUrl);
        if (!normVideo) return null;

        const normThumb = normalizeVideoUrl(input.thumbUrl);
        const tweetUrl = (input.tweetUrl || '').trim();
        const author = parseTwitterHandleFromUrl(tweetUrl);
        const statusId = tweetUrl.match(/\/status\/(\d+)/)?.[1] || '';

        const itemId =
            (input.rawId && String(input.rawId).trim()) ||
            statusId ||
            normVideo.match(/\/amplify_video\/(\d+)/)?.[1] ||
            normVideo.match(/\/ext_tw_video\/(\d+)/)?.[1] ||
            normThumb.match(/\/img\/([^.?]+)/)?.[1] ||
            input.fallbackId;

        const canonicalId = getCanonicalVideoId({ id: itemId, url: normVideo });
        const prefix = input.rankText ? `${input.rankText} - ` : '';

        return {
            id: canonicalId,
            url_cd: itemId,
            thumbnail: normThumb,
            title: `${prefix}@${author} 的视频`,
            tweet_account: author,
            favorite: 0,
            pv: 0,
            duration: 0,
            url: normVideo,
            isDetailsLoaded: true,
            originalUrl: tweetUrl || undefined
        };
    }

    private parseRankHtml(html: string, prefix: string): UnifiedVideoItem[] {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const cards = doc.querySelectorAll('.rank-item[data-id]');
        const posts: UnifiedVideoItem[] = [];

        cards.forEach((card, i) => {
            if (card.getAttribute('id') === 'tdg-cnry-rk') return;

            const videoUrl = card.getAttribute('data-video') || card.getAttribute('data-video-lq') || '';
            const thumbUrl = card.getAttribute('data-image') || card.querySelector('img')?.getAttribute('src') || '';
            const tweetUrl =
                card.getAttribute('data-url') ||
                card.querySelector('a[href*="x.com"], a[href*="twitter.com"]')?.getAttribute('href') ||
                '';
            const statusId = tweetUrl.match(/\/status\/(\d+)/)?.[1] || '';
            const rawId = card.getAttribute('data-tweetid') || statusId || card.getAttribute('data-id') || '';
            const rankText = card.querySelector('.rank-badge')?.textContent?.trim() || '';

            const item = this.buildItem({
                rawId,
                videoUrl,
                thumbUrl,
                tweetUrl,
                rankText,
                fallbackId: `${prefix}_${i}`
            });
            if (item) posts.push(item);
        });

        return posts;
    }

    async fetchList(params: FetchParams, _isAnime: boolean): Promise<FetchListResult> {
        const runtime = getRuntimeAdapter();
        const origin = window.location.origin;
        const mode = params.range || 'realtime';
        const page = Math.max(1, parseInt(params.cursor || '1', 10) || 1);

        if (mode === 'realtime') {
            if (page >= 2) {
                const res = await runtime.http.request<any>({
                    method: 'GET',
                    url: `${origin}/jp/api/videos.php?page=${page}`,
                    headers: { Accept: 'application/json' },
                    responseType: 'json',
                    timeoutMs: 8000,
                });

                if (res.status >= 200 && res.status < 300) {
                    let rawList: any[] = [];
                    if (Array.isArray(res.data)) {
                        rawList = res.data;
                    } else if (typeof res.text === 'string' && res.text.trim()) {
                        try {
                            const parsed = JSON.parse(res.text);
                            if (Array.isArray(parsed)) rawList = parsed;
                        } catch {
                            rawList = [];
                        }
                    }

                    const posts: UnifiedVideoItem[] = [];
                    rawList.forEach((entry, i) => {
                        const built = this.buildItem({
                            rawId: entry?.tweetid || entry?.id,
                            videoUrl: entry?.video || entry?.video_lq,
                            thumbUrl: entry?.image,
                            tweetUrl: entry?.url,
                            fallbackId: `twidouga_rt_${page}_${i}`
                        });
                        if (built) posts.push(built);
                    });

                    return {
                        posts,
                        nextCursor: String(page + 1),
                        hasMore: rawList.length > 0
                    };
                }

                throw new Error(`TwiDouga API Error: ${res.status}`);
            }

            const res = await runtime.http.request<string>({
                method: 'GET',
                url: `${origin}/jp/realtime_t1.php`,
                headers: { Accept: 'text/html' },
                responseType: 'text',
                timeoutMs: 8000,
            });

            if (res.status >= 200 && res.status < 300) {
                const doc = new DOMParser().parseFromString(res.text, 'text/html');
                const gridCards = doc.querySelectorAll('.grid-item[data-id]');
                const posts: UnifiedVideoItem[] = [];

                if (gridCards.length > 0) {
                    gridCards.forEach((card, i) => {
                        const videoUrl = card.getAttribute('data-video') || card.getAttribute('data-video-lq') || '';
                        const thumbUrl = card.getAttribute('data-image') || card.querySelector('img')?.getAttribute('src') || '';
                        const tweetUrl =
                            card.getAttribute('data-url') ||
                            card.querySelector('a[href*="x.com"], a[href*="twitter.com"]')?.getAttribute('href') ||
                            '';
                        const rawId = card.getAttribute('data-tweetid') || card.getAttribute('data-id') || '';

                        const built = this.buildItem({
                            rawId,
                            videoUrl,
                            thumbUrl,
                            tweetUrl,
                            fallbackId: `twidouga_1_${i}`
                        });
                        if (built) posts.push(built);
                    });
                } else {
                    // Legacy fallback selector
                    const legacyCards = doc.querySelectorAll('.item');
                    legacyCards.forEach((card, i) => {
                        const videoLink = card.querySelector('a');
                        const videoUrl = videoLink?.getAttribute('href') || '';
                        const thumbUrl = card.querySelector('a img')?.getAttribute('src') || '';
                        const authorHref = card.querySelector('.saisei a')?.getAttribute('href') || '';
                        const built = this.buildItem({
                            videoUrl,
                            thumbUrl,
                            tweetUrl: authorHref,
                            fallbackId: `twidouga_legacy_${page}_${i}`
                        });
                        if (built) posts.push(built);
                    });
                }

                return {
                    posts,
                    nextCursor: '2',
                    hasMore: posts.length > 0
                };
            }

            throw new Error(`TwiDouga Scrape Error: ${res.status}`);
        }

        if (mode === 'daily') {
            if (page > 2) {
                return { posts: [], nextCursor: '', hasMore: false };
            }
            const path = page === 1 ? '/jp/ranking_t1.php' : '/jp/ranking_t2.php';
            const res = await runtime.http.request<string>({
                method: 'GET',
                url: `${origin}${path}`,
                headers: { Accept: 'text/html' },
                responseType: 'text',
                timeoutMs: 8000,
            });
            if (res.status >= 200 && res.status < 300) {
                const posts = this.parseRankHtml(res.text, `twidouga_daily_${page}`);
                return {
                    posts,
                    nextCursor: page === 1 ? '2' : '',
                    hasMore: page === 1 && posts.length > 0
                };
            }
            throw new Error(`TwiDouga Daily Ranking Error: ${res.status}`);
        }

        const rankPaths: Record<string, string> = {
            weekly: '/jp/ranking_tweek.php',
            monthly: '/jp/ranking_tmonth.php',
            hot: '/jp/ranking_hot.php'
        };
        const targetPath = rankPaths[mode] || '/jp/ranking_t1.php';
        const res = await runtime.http.request<string>({
            method: 'GET',
            url: `${origin}${targetPath}`,
            headers: { Accept: 'text/html' },
            responseType: 'text',
            timeoutMs: 8000,
        });

        if (res.status >= 200 && res.status < 300) {
            const posts = this.parseRankHtml(res.text, `twidouga_${mode}`);
            return {
                posts,
                nextCursor: '',
                hasMore: false
            };
        }

        throw new Error(`TwiDouga Ranking Error: ${res.status}`);
    }

    async fetchDetailHtml(_postId: string): Promise<string> {
        return '';
    }

    async resolveVideoUrl(videoPath: string): Promise<string> {
        return normalizeVideoUrl(videoPath);
    }
}
