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
            },
            {
                id: 'tag',
                title: '分类 Genre',
                type: 'tag',
                options: [
                    { id: 'all', label: '全部标签', en: 'All' },
                    { id: 'kyonyu', label: '丰满胸部', en: 'Big Boobs' },
                    { id: 'av', label: 'AV1', en: 'AV' },
                    { id: 'hame', label: '真实自拍', en: 'Amateur Sex' },
                    { id: 'hitozuma', label: '人妻', en: 'Married' },
                    { id: 'ntr', label: 'NTR', en: 'NTR' },
                    { id: 'ona', label: '自我满足', en: 'Solo' },
                    { id: 'ura', label: '里站', en: 'Underground' },
                    { id: 'sm', label: 'SM', en: 'SM' },
                    { id: 'fera', label: '深喉', en: 'Blowjob' },
                    { id: 'cos', label: '角色扮演', en: 'Cosplay' },
                    { id: 'shio', label: '潮吹', en: 'Squirt' }
                ]
            }
        ];
    }

    private buildItem(input: {
        rawId?: string;
        videoUrl?: string;
        previewUrl?: string;
        thumbUrl?: string;
        tweetUrl?: string;
        rankText?: string;
        authorId?: string;
        favorite?: number;
        publishedAt?: string;
        aspectRatio?: number;
        extraVideos?: Array<{ url: string; thumbnail?: string }>;
        tags?: string[];
        fallbackId: string;
    }): UnifiedVideoItem | null {
        const normVideo = normalizeVideoUrl(input.videoUrl);
        if (!normVideo) return null;

        const normThumb = normalizeVideoUrl(input.thumbUrl);
        const normPreview = normalizeVideoUrl(input.previewUrl);
        const previewUrl = normPreview && normPreview !== normVideo ? normPreview : undefined;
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
            authorId: input.authorId || undefined,
            favorite: input.favorite ?? 0,
            pv: 0,
            duration: 0,
            url: normVideo,
            previewUrl,
            extraVideos: input.extraVideos && input.extraVideos.length > 0 ? input.extraVideos : undefined,
            tags: input.tags && input.tags.length > 0 ? input.tags : undefined,
            publishedAt: input.publishedAt || undefined,
            aspectRatio: input.aspectRatio,
            isDetailsLoaded: true,
            originalUrl: tweetUrl || undefined
        };
    }

    private extractExtraVideosFromElement(el: Element): Array<{ url: string; thumbnail?: string }> {
        const extras: Array<{ url: string; thumbnail?: string }> = [];
        for (const n of [2, 3, 4]) {
            const rawVid = el.getAttribute(`data-video${n}`) || el.getAttribute(`data-video${n}-lq`) || '';
            const normVid = normalizeVideoUrl(rawVid);
            if (!normVid) continue;
            const normImg = normalizeVideoUrl(el.getAttribute(`data-image${n}`) || '');
            extras.push({
                url: normVid,
                ...(normImg ? { thumbnail: normImg } : {}),
            });
        }
        return extras;
    }

    private parseRankHtml(html: string, prefix: string): UnifiedVideoItem[] {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const cards = doc.querySelectorAll('.rank-item[data-id]');
        const posts: UnifiedVideoItem[] = [];

        cards.forEach((card, i) => {
            if (card.getAttribute('id') === 'tdg-cnry-rk') return;

            const videoUrl = card.getAttribute('data-video') || card.getAttribute('data-video-lq') || '';
            const previewUrl = card.getAttribute('data-video-lq') || '';
            const thumbUrl = card.getAttribute('data-image') || card.querySelector('img')?.getAttribute('src') || '';
            const tweetUrl =
                card.getAttribute('data-url') ||
                card.querySelector('a[href*="x.com"], a[href*="twitter.com"]')?.getAttribute('href') ||
                '';
            const statusId = tweetUrl.match(/\/status\/(\d+)/)?.[1] || '';
            const rawId = card.getAttribute('data-tweetid') || statusId || card.getAttribute('data-id') || '';
            const authorId = card.getAttribute('data-userid') || '';
            const rankText = card.querySelector('.rank-badge')?.textContent?.trim() || '';
            const metaText = card.querySelector('.rank-meta')?.textContent || '';
            const savesMatch = metaText.match(/([\d,]+)\s*回保存/);
            const favorite = savesMatch ? parseInt(savesMatch[1].replace(/,/g, ''), 10) || 0 : 0;

            const item = this.buildItem({
                rawId,
                videoUrl,
                previewUrl,
                thumbUrl,
                tweetUrl,
                rankText,
                authorId,
                favorite,
                extraVideos: this.extractExtraVideosFromElement(card),
                fallbackId: `${prefix}_${i}`
            });
            if (item) posts.push(item);
        });

        return posts;
    }

    async fetchList(params: FetchParams, _isAnime: boolean): Promise<FetchListResult> {
        const runtime = getRuntimeAdapter();
        const origin = window.location.origin;

        // Genre endpoint takes precedence when a specific tag is selected
        if (params.tag && params.tag !== 'all') {
            const res = await runtime.http.request<string>({
                method: 'GET',
                url: `${origin}/jp/genre.php?g=${encodeURIComponent(params.tag)}`,
                headers: { Accept: 'text/html' },
                responseType: 'text',
                timeoutMs: 8000,
            });
            if (res.status >= 200 && res.status < 300) {
                const posts = this.parseRankHtml(res.text, `twidouga_genre_${params.tag}`);
                return { posts, nextCursor: '', hasMore: false };
            }
            throw new Error(`TwiDouga Genre Error: ${res.status}`);
        }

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
                        const extras: Array<{ url: string; thumbnail?: string }> = [];
                        for (const n of [2, 3, 4]) {
                            const v = normalizeVideoUrl(entry?.[`video${n}`] || entry?.[`video${n}_lq`]);
                            if (!v) continue;
                            const img = normalizeVideoUrl(entry?.[`image${n}`]);
                            extras.push({ url: v, ...(img ? { thumbnail: img } : {}) });
                        }

                        const rawTags = new Set<string>();
                        if (typeof entry?.hashtag === 'string' && entry.hashtag.trim()) {
                            entry.hashtag
                                .split(/[\s#]+/)
                                .map((t: string) => t.trim())
                                .filter(Boolean)
                                .forEach((t: string) => rawTags.add(t));
                        }
                        if (typeof entry?.actress_name === 'string' && entry.actress_name.trim()) {
                            rawTags.add(entry.actress_name.trim());
                        }
                        if (typeof entry?.hinban === 'string' && entry.hinban.trim()) {
                            rawTags.add(entry.hinban.trim());
                        }

                        const w = Number(entry?.image_w || 0);
                        const h = Number(entry?.image_h || 0);
                        const aspectRatio = w > 0 && h > 0 ? w / h : undefined;

                        const built = this.buildItem({
                            rawId: entry?.tweetid || entry?.id,
                            videoUrl: entry?.video || entry?.video_lq,
                            previewUrl: entry?.video_lq,
                            thumbUrl: entry?.image,
                            tweetUrl: entry?.url,
                            authorId: entry?.userid ? String(entry.userid) : undefined,
                            publishedAt: entry?.date || undefined,
                            aspectRatio,
                            extraVideos: extras,
                            tags: Array.from(rawTags),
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
                        const previewUrl = card.getAttribute('data-video-lq') || '';
                        const thumbUrl = card.getAttribute('data-image') || card.querySelector('img')?.getAttribute('src') || '';
                        const tweetUrl =
                            card.getAttribute('data-url') ||
                            card.querySelector('a[href*="x.com"], a[href*="twitter.com"]')?.getAttribute('href') ||
                            '';
                        const rawId = card.getAttribute('data-tweetid') || card.getAttribute('data-id') || '';
                        const authorId = card.getAttribute('data-userid') || '';

                        const built = this.buildItem({
                            rawId,
                            videoUrl,
                            previewUrl,
                            thumbUrl,
                            tweetUrl,
                            authorId,
                            extraVideos: this.extractExtraVideosFromElement(card),
                            fallbackId: `twidouga_1_${i}`
                        });
                        if (built) posts.push(built);
                    });
                } else {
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
