import { getRuntimeAdapter } from '../../runtime';
import { FetchParams } from '../ApiClient';
import { SiteAdapter, FetchListResult, UnifiedVideoItem, FilterGroup, AdapterCapabilities } from './SiteAdapter';
import {
    parseDuration,
    parseViews,
    normalizeVideoUrl,
    isCloudflareChallengeResponse,
    requestWithRetry
} from './Helper';

export class XHotVideoAdapter implements SiteAdapter {
    id = 'xhotvideo';
    name = 'XHotVideo (HTML Scraper)';
    readonly capabilities: AdapterCapabilities = {
        similarVideos: true,
    };

    private static readonly MAX_SIMILAR_CACHE = 30;
    private similarCache = new Map<string, UnifiedVideoItem[]>();

    private static readonly RANGE_MAP: Record<string, string> = {
        daily: 'day',
        weekly: 'week',
        monthly: 'month',
        all: 'total',
        day: 'day',
        week: 'week',
        month: 'month',
        total: 'total'
    };

    matches(hostname: string): boolean {
        return hostname.includes('xhotvideo.com');
    }

    getFilterGroups(isAnime: boolean): FilterGroup[] {
        return [
            {
                id: 'range',
                title: '榜单 Period',
                type: 'range',
                options: [
                    { id: 'all', label: '全部热门', en: 'All' },
                    { id: 'day', label: '今日热门', en: 'Daily' },
                    { id: 'week', label: '本周热门', en: 'Weekly' },
                    { id: 'month', label: '本月热门', en: 'Monthly' },
                    { id: 'total', label: '总热门', en: 'Total' }
                ]
            },
            {
                id: 'sort',
                title: '排序 Sort',
                type: 'sort',
                options: [
                    { id: 'views', label: '播放最多' },
                    { id: 'new', label: '最新发布' },
                    { id: 'duration', label: '时长最长' },
                    { id: 'old', label: '最早收录' }
                ]
            },
            {
                id: 'duration',
                title: '时长 Duration',
                type: 'duration',
                options: [
                    { id: 'all', label: '全部时长' },
                    { id: 'short', label: '5 分钟内' },
                    { id: 'medium', label: '5-30 分钟' },
                    { id: 'long', label: '30 分钟以上' }
                ]
            },
            {
                id: 'tag',
                title: '标签 Tags',
                type: 'tag',
                options: [
                    { id: 'all', label: '全部标签' },
                    { id: 'anime', label: '动漫二次元' },
                    { id: 'jk', label: '女高中生' },
                    { id: 'kyonyu', label: '丰满胸部' },
                    { id: 'lolita', label: '少女萝莉' },
                    { id: 'shaved', label: '光滑白虎' },
                    { id: 'beautiful-girl', label: '美少女' },
                    { id: 'hamedori', label: '真实自拍' },
                    { id: 'personal-filming', label: '私人拍摄' },
                    { id: 'sm', label: 'SM 题材' },
                    { id: 'small-breasts', label: '小胸' },
                    { id: 'masturbation', label: '自我满足' },
                    { id: 'fellatio', label: '深喉' },
                    { id: 'outdoor', label: '户外场景' },
                    { id: 'shirouto', label: '素人' },
                    { id: 'cosplay', label: '角色扮演' },
                    { id: 'married-woman', label: '人妻' }
                ]
            }
        ];
    }

    private parseCards(doc: Document): UnifiedVideoItem[] {
        const cards = doc.querySelectorAll('a.video-card');
        const posts: UnifiedVideoItem[] = [];

        cards.forEach(card => {
            const href = card.getAttribute('href') || '';
            const id = href.replace(/^\/video\//, '').replace(/\/$/, '');
            if (!id) return;

            const img = card.querySelector('.thumb img');
            const thumb = normalizeVideoUrl(img?.getAttribute('src') || '');

            const durationEl = card.querySelector('.thumb .duration');
            const durationStr = durationEl?.textContent?.trim() || '';
            const duration = parseDuration(durationStr);

            const titleEl = card.querySelector('.card-title');
            const title = titleEl?.textContent?.trim() || id;

            const metaEl = card.querySelector('.card-meta');
            const metaStr = metaEl?.textContent?.trim() || '';
            const pv = parseViews(metaStr);

            posts.push({
                id,
                url_cd: id,
                thumbnail: thumb,
                title,
                tweet_account: 'unknown',
                favorite: 0,
                pv,
                duration,
                url: '',
                isDetailsLoaded: false,
                originalUrl: `https://xhotvideo.com/video/${id}`
            });
        });

        return posts;
    }

    private setSimilarCache(postId: string, items: UnifiedVideoItem[]): void {
        if (this.similarCache.size >= XHotVideoAdapter.MAX_SIMILAR_CACHE) {
            const oldest = this.similarCache.keys().next().value;
            if (oldest !== undefined) this.similarCache.delete(oldest);
        }
        this.similarCache.set(postId, items);
    }

    async fetchList(params: FetchParams, isAnime: boolean): Promise<FetchListResult> {
        const runtime = getRuntimeAdapter();
        const origin = window.location.origin;
        
        const page = params.cursor || '1';
        let path = '/videos';

        const tag = params.tag;
        const duration = params.duration;
        const sortKey = params.sort;
        const rangeKey = params.range;

        const mappedSort = sortKey === 'recent' ? 'new' : sortKey;
        const hasActiveSort = !!mappedSort && mappedSort !== 'views' && mappedSort !== 'favorite' && mappedSort !== 'pv';
        const hasActiveDuration = !!duration && duration !== 'all' && duration !== '0,0';

        if (tag && tag !== 'all') {
            path = `/videos/tag/${tag}/page/${page}`;
        } else if (hasActiveSort && hasActiveDuration) {
            path = `/videos/sort/${mappedSort}/duration/${duration}/page/${page}`;
        } else if (hasActiveDuration) {
            path = `/videos/duration/${duration}/page/${page}`;
        } else if (hasActiveSort) {
            path = `/videos/sort/${mappedSort}/page/${page}`;
        } else if (rangeKey && rangeKey !== 'all') {
            const mappedRange = XHotVideoAdapter.RANGE_MAP[rangeKey] ?? rangeKey;
            if (mappedRange) {
                path = `/videos/period/${mappedRange}/page/${page}`;
            } else {
                path = `/videos/page/${page}`;
            }
        } else {
            path = `/videos/page/${page}`;
        }

        const res = await runtime.http.request<string>({
            method: 'GET',
            url: `${origin}${path}`,
            headers: { Accept: 'text/html' },
            responseType: 'text',
            timeoutMs: 8000,
        });

        if (res.status >= 200 && res.status < 300) {
            const doc = new DOMParser().parseFromString(res.text, 'text/html');
            const posts = this.parseCards(doc);

            const nextPage = String(parseInt(page) + 1);
            return {
                posts,
                nextCursor: nextPage,
                hasMore: posts.length > 0
            };
        }

        throw new Error(`XHotVideo Scrape Error: ${res.status}`);
    }

    async fetchDetailHtml(postId: string): Promise<string> {
        const runtime = getRuntimeAdapter();
        const origin = window.location.origin;
        const url = `${origin}/video/${postId}`;

        const res = await requestWithRetry(
            () => runtime.http.request<string>({
                method: 'GET',
                url: url,
                headers: { Accept: 'text/html' },
                responseType: 'text',
                timeoutMs: 8000,
            }),
            { maxRetries: 2, baseDelayMs: 450 }
        );

        if (isCloudflareChallengeResponse(res.text, res.finalUrl)) {
            throw new Error(`Detail HTML blocked by Cloudflare challenge for ${postId}`);
        }
        if (res.status >= 200 && res.status < 300) {
            try {
                const doc = new DOMParser().parseFromString(res.text, 'text/html');
                const related = this.parseCards(doc).filter(item => item.id !== postId);
                this.setSimilarCache(postId, related);
            } catch {
                // Do not fail detail HTML retrieval if related-card parsing fails
            }
            return res.text;
        }
        throw new Error(`Detail HTML error for ${postId}: ${res.status}`);
    }

    parseDetailHtml(html: string): { title?: string; tweetAccount?: string; videoPath?: string; tags?: string[] } {
        if (!html || isCloudflareChallengeResponse(html)) {
            return {};
        }

        const doc = new DOMParser().parseFromString(html, 'text/html');
        const isBlocked = (u: string) => !u || u.includes('/cdn-cgi/') || u.includes('__cf_chl');
        const candidates = [
            doc.querySelector('video#mainPlayer source')?.getAttribute('src'),
            doc.querySelector('video#mainPlayer')?.getAttribute('src'),
            doc.querySelector('a.download-action')?.getAttribute('href'),
            doc.querySelector('video source[src]')?.getAttribute('src'),
            doc.querySelector('video[src]')?.getAttribute('src'),
        ];

        let rawVideoPath = '';
        for (const c of candidates) {
            const cleaned = (c || '').trim();
            if (cleaned && !isBlocked(cleaned)) {
                rawVideoPath = cleaned;
                break;
            }
        }
        if (!rawVideoPath) {
            const twimgMatch = html.match(/https?:(?:\\\/|\/){2}video\.twimg\.com(?:\\\/|\/)(?:[^\s"'<>\\]|\\\/|\\u0026)+\.mp4(?:\?(?:[^\s"'<>\\]|\\u0026)*)?/i);
            if (twimgMatch) {
                const unescaped = twimgMatch[0]
                    .replace(/\\\//g, '/')
                    .replace(/\\u0026/gi, '&')
                    .replace(/&amp;/gi, '&');
                if (!isBlocked(unescaped)) rawVideoPath = unescaped;
            }
        }
        const videoPath = normalizeVideoUrl(rawVideoPath);
        
        const titleEl = doc.querySelector('h1') || doc.querySelector('.card-title');
        const title = titleEl?.textContent?.trim() || '';

        const tagSet = new Set<string>();
        doc.querySelectorAll('a[href*="/tag/"]').forEach(el => {
            const raw = (el.textContent || '').replace(/^#\s*/, '').trim();
            if (raw) tagSet.add(raw);
        });
        const tags = Array.from(tagSet);

        return {
            title,
            tweetAccount: undefined,
            videoPath,
            tags: tags.length > 0 ? tags : undefined
        };
    }

    async fetchSimilarVideos(item: UnifiedVideoItem): Promise<UnifiedVideoItem[]> {
        const postId = item.url_cd || item.id;
        if (!postId) return [];
        const cached = this.similarCache.get(postId);
        if (cached) return cached;
        try {
            await this.fetchDetailHtml(postId);
            return this.similarCache.get(postId) || [];
        } catch {
            return [];
        }
    }

    async resolveVideoUrl(videoPath: string): Promise<string> {
        return normalizeVideoUrl(videoPath);
    }
}
