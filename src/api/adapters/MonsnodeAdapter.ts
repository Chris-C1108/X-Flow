import { getRuntimeAdapter } from '../../runtime';
import { FetchParams } from '../ApiClient';
import { SiteAdapter, FetchListResult, UnifiedVideoItem, FilterGroup } from './SiteAdapter';
import {
    normalizeVideoUrl,
    parseTwitterHandleFromUrl,
    isCloudflareChallengeResponse,
    requestWithRetry
} from './Helper';

export class MonsnodeAdapter implements SiteAdapter {
    id = 'monsnode';
    name = 'Monsnode (HTML Scraper & Redirect resolver)';

    private static readonly RANGE_MAP: Record<string, string> = {
        daily: '24h',
        weekly: '3d',
        monthly: '7d',
        all: '7d',
        '24h': '24h',
        '3d': '3d',
        '7d': '7d'
    };

    matches(hostname: string): boolean {
        return hostname.includes('monsnode.com');
    }

    getFilterGroups(isAnime: boolean): FilterGroup[] {
        return [
            {
                id: 'range',
                title: '范围 Period',
                type: 'range',
                options: [
                    { id: '24h', label: '24小时榜', en: '24 Hours' },
                    { id: '3d', label: '3天榜', en: '3 Days' },
                    { id: '7d', label: '周榜', en: 'Weekly' }
                ]
            },
            {
                id: 'sort',
                title: '排序 Sort',
                type: 'sort',
                options: [
                    { id: 'pv', label: '综合排行' },
                    { id: 'favorite', label: '推荐排行' }
                ]
            }
        ];
    }

    async fetchList(params: FetchParams, isAnime: boolean): Promise<FetchListResult> {
        const runtime = getRuntimeAdapter();
        const origin = window.location.origin;
        
        const page = String(Math.max(0, parseInt(params.cursor || '0')));
        const urlParams = new URLSearchParams();
        urlParams.set('page', page);

        const rangeKey = params.range || 'daily';
        const mappedPeriod = MonsnodeAdapter.RANGE_MAP[rangeKey] ?? rangeKey ?? '24h';
        const mappedRanking = params.sort === 'pv' ? '8' : '1';

        urlParams.set('period', mappedPeriod);
        urlParams.set('ranking', mappedRanking);

        const res = await runtime.http.request<string>({
            method: 'GET',
            url: `${origin}/?${urlParams.toString()}`,
            headers: { Accept: 'text/html' },
            responseType: 'text',
            timeoutMs: 8000,
        });

        if (res.status >= 200 && res.status < 300) {
            const doc = new DOMParser().parseFromString(res.text, 'text/html');
            const cards = doc.querySelectorAll('.listn');
            
            const posts: UnifiedVideoItem[] = [];
            cards.forEach(card => {
                const redirectLink = card.querySelector('a[href*="redirect.php?v="], a[href*="twjn.php?v="]');
                const redirectHref = redirectLink?.getAttribute('href') || '';
                const vIdMatch = redirectHref.match(/v=(\d+)/);
                const vId = vIdMatch ? vIdMatch[1] : '';
                if (!vId) return;

                const id = vId;

                const img = card.querySelector('img');
                const thumb = normalizeVideoUrl(img?.getAttribute('src') || '');

                const userLink = card.querySelector('.user a');
                const author = userLink?.textContent?.trim()?.replace(/^@/, '') || 'unknown';
                const rawAlt = img?.getAttribute('alt') || '';
                const cleanedAlt = rawAlt.replace(/https?:\/\/t\.co\/\S+/gi, '').replace(/\s+/g, ' ').trim();
                const title = cleanedAlt
                    ? (cleanedAlt.length > 120 ? cleanedAlt.slice(0, 120) + '...' : cleanedAlt)
                    : `@${author} 的 Monsnode 视频`;

                const cardId = card.getAttribute('id') || vId;

                posts.push({
                    id,
                    url_cd: vId, // Store internal vId as url_cd to use in twjn.php resolution
                    thumbnail: thumb,
                    title,
                    tweet_account: author,
                    favorite: 0,
                    pv: 0,
                    duration: 0,
                    url: '', // Resolved lazy
                    isDetailsLoaded: false,
                    originalUrl: `https://monsnode.com/v${cardId}`
                });
            });

            const nextPage = String(parseInt(page) + 1);
            return {
                posts,
                nextCursor: nextPage,
                hasMore: posts.length > 0
            };
        }

        throw new Error(`Monsnode Scrape Error: ${res.status}`);
    }

    async fetchDetailHtml(postId: string): Promise<string> {
        // For Monsnode, the detail URL is twjn.php?v={url_cd} which returns the code with base64 URLs
        const runtime = getRuntimeAdapter();
        const origin = window.location.origin;
        const url = `${origin}/twjn.php?v=${postId}`;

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
            throw new Error('Monsnode redirect blocked by Cloudflare challenge');
        }
        if (res.status >= 200 && res.status < 300) {
            return res.text;
        }
        throw new Error(`Monsnode redirect file fetch error: ${res.status}`);
    }

    parseDetailHtml(html: string): {
        title?: string;
        tweetAccount?: string;
        videoPath?: string;
        originalUrl?: string;
    } {
        if (!html || isCloudflareChallengeResponse(html)) {
            return {};
        }

        let videoUrl = '';
        let tweetUrl = '';

        const atobRe = /atob\(\s*['"]([^'"]+)['"]\s*\)/g;
        const decodedUrls: string[] = [];
        let match: RegExpExecArray | null;
        while ((match = atobRe.exec(html)) !== null) {
            try {
                const decoded = atob(match[1]).trim();
                if (decoded && !decoded.includes('/cdn-cgi/content') && !decoded.includes('__cf_chl')) {
                    decodedUrls.push(decoded);
                }
            } catch {
                // Ignore malformed base64
            }
        }

        const vidCandidate =
            decodedUrls.find((u) => u.includes('video.twimg.com') || u.includes('.mp4')) ||
            decodedUrls.find((u) => /^https?:\/\//i.test(u) && !/(?:x|twitter)\.com\//i.test(u));
        if (vidCandidate) {
            videoUrl = normalizeVideoUrl(vidCandidate);
        }

        const tweetCandidate = decodedUrls.find((u) => /(?:x|twitter)\.com\//i.test(u));
        if (tweetCandidate) {
            tweetUrl = tweetCandidate;
        }

        // Fallback to explicit DOM links if base64 script is absent, strictly skipping Cloudflare /cdn-cgi/content honeypots
        if (!videoUrl || !tweetUrl) {
            try {
                const doc = new DOMParser().parseFromString(html, 'text/html');
                const origin = window.location.origin;
                if (!videoUrl) {
                    const directEl = doc.querySelector('video source[src], video[src], a#main_link[href]');
                    const rawHref = directEl?.getAttribute('src') || directEl?.getAttribute('href') || '';
                    if (rawHref && !rawHref.includes('/cdn-cgi/content') && !rawHref.includes('__cf_chl')) {
                        videoUrl = normalizeVideoUrl(rawHref.startsWith('http') ? rawHref : `${origin}${rawHref}`);
                    }
                }
                if (!tweetUrl) {
                    const extraHref = doc.querySelector('a#extra_link[href]')?.getAttribute('href') || '';
                    if (extraHref && /(?:x|twitter)\.com\//i.test(extraHref)) {
                        tweetUrl = extraHref;
                    }
                }
            } catch {
                // Ignore DOM parse errors
            }
        }

        const handle = parseTwitterHandleFromUrl(tweetUrl);
        return {
            title: '',
            tweetAccount: handle !== 'unknown' ? handle : undefined,
            videoPath: videoUrl,
            originalUrl: tweetUrl || undefined
        };
    }

    async resolveVideoUrl(videoPath: string): Promise<string> {
        if (!videoPath || videoPath.includes('/cdn-cgi/content') || videoPath.includes('__cf_chl')) return '';
        if (videoPath.startsWith('http://') || videoPath.startsWith('https://')) {
            return normalizeVideoUrl(videoPath);
        }

        const parsed = this.parseDetailHtml(videoPath);
        if (parsed.videoPath && parsed.videoPath !== videoPath && !parsed.videoPath.includes('/cdn-cgi/content') && !parsed.videoPath.includes('__cf_chl')) {
            return normalizeVideoUrl(parsed.videoPath);
        }
        return '';
    }
}
