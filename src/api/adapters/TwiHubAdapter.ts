import { getRuntimeAdapter } from '../../runtime';
import { FetchParams } from '../ApiClient';
import { SiteAdapter, FetchListResult, UnifiedVideoItem, FilterGroup } from './SiteAdapter';
import {
    normalizeVideoUrl,
    parseTwitterHandleFromUrl,
    isCloudflareChallengeResponse,
    isDirectMediaUrl,
    requestWithRetry
} from './Helper';

export class TwiHubAdapter implements SiteAdapter {
    id = 'twihub';
    name = 'TwiHub (SvelteKit)';

    private static readonly RANGE_MAP: Record<string, string> = {
        daily: '1d',
        weekly: '7d',
        monthly: '30d',
        all: '30d',
        '1d': '1d',
        '7d': '7d',
        '30d': '30d',
        realtime: 'realtime'
    };

    matches(hostname: string): boolean {
        return hostname.includes('twihub.net') || hostname.includes('twihub.link');
    }

    getFilterGroups(isAnime: boolean): FilterGroup[] {
        return [
            {
                id: 'range',
                title: '范围 Range',
                type: 'range',
                options: [
                    { id: '1d', label: '24小时', en: '24 Hours' },
                    { id: '7d', label: '7天榜', en: '7 Days' },
                    { id: '30d', label: '30天榜', en: '30 Days' },
                    { id: 'realtime', label: '最新', en: 'Latest' }
                ]
            },
            {
                id: 'sort',
                title: '排序 Sort',
                type: 'sort',
                options: [
                    { id: 'pv', label: '极高播放' },
                    { id: 'favorite', label: '最多喜欢' }
                ]
            }
        ];
    }

    private getBaseUrl(): string {
        const runtime = getRuntimeAdapter();
        return runtime.env.apiBase;
    }

    private isTwiHubHost(hostname: string): boolean {
        const h = (hostname || '').toLowerCase();
        return h === 'twihub.net' || h.endsWith('.twihub.net') || h === 'twihub.link' || h.endsWith('.twihub.link');
    }

    private normalizeOriginUrl(rawPath: string): string {
        const trimmed = (rawPath || '').trim();
        if (!trimmed) return '';
        const baseUrl = this.getBaseUrl();
        const normalized = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
        try {
            const base = new URL(`${normalized}/`);
            const parsed = new URL(trimmed, base);
            if (this.isTwiHubHost(parsed.hostname) && parsed.origin !== base.origin) {
                return `${base.origin}${parsed.pathname}${parsed.search}${parsed.hash}`;
            }
            return normalizeVideoUrl(parsed.href);
        } catch {
            return normalizeVideoUrl(trimmed);
        }
    }

    private buildMediaEndpoint(baseUrl: string): string {
        const normalized = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
        if (normalized.endsWith('/api')) {
            return `${normalized}/v1/posts`;
        }
        return `${normalized}/api/v1/posts`;
    }

    async fetchList(params: FetchParams, isAnime: boolean): Promise<FetchListResult> {
        const runtime = getRuntimeAdapter();
        const baseUrl = this.getBaseUrl();
        const mappedRange = TwiHubAdapter.RANGE_MAP[params.range || 'daily'] ?? params.range ?? '1d';
        
        const finalParams: Record<string, any> = {
            type: mappedRange,
            limit: (params.per_page || 80).toString(),
        };

        if (params.cursor) {
            finalParams.cursor = params.cursor;
        }

        const url = new URL(this.buildMediaEndpoint(baseUrl), window.location.origin);
        Object.keys(finalParams).forEach((k) => {
            if (finalParams[k] !== undefined) {
                url.searchParams.append(k, finalParams[k].toString());
            }
        });

        const res = await runtime.http.request<any>({
            method: 'GET',
            url: url.toString(),
            headers: { Accept: 'application/json' },
            responseType: 'json',
            timeoutMs: 8000,
        });

        if (res.status >= 200 && res.status < 300) {
            const rawItems = res.data?.posts || [];
            const posts: UnifiedVideoItem[] = rawItems.map((item: any) => {
                const directUrl = normalizeVideoUrl(item.videoUrl || item.mediaUrl || '');
                return {
                    id: String(item.postId),
                    url_cd: String(item.postId),
                    thumbnail: normalizeVideoUrl(item.thumbnailUrl),
                    favorite: item.likesCount || 0,
                    pv: item.viewsCount || 0,
                    duration: item.firstVideoDuration || 0,
                    title: 'Loading...',
                    tweet_account: 'loading',
                    url: directUrl,
                    isDetailsLoaded: Boolean(directUrl),
                    originalUrl: `https://x.com/i/status/${item.postId}`
                };
            });

            // Client-side sorting fallback for TwiHub SvelteKit API
            if (params.sort === 'pv') {
                posts.sort((a, b) => b.pv - a.pv);
            } else if (params.sort === 'favorite') {
                posts.sort((a, b) => b.favorite - a.favorite);
            }

            return {
                posts,
                nextCursor: res.data?.nextCursor || '',
                hasMore: !!res.data?.hasMore
            };
        }

        throw new Error(`TwiHub API Error: ${res.status}`);
    }

    async fetchDetailHtml(postId: string): Promise<string> {
        const runtime = getRuntimeAdapter();
        const baseUrl = this.getBaseUrl();
        const normalized = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
        const url = `${normalized}/posts/${postId}`;

        const res = await requestWithRetry(
            () => runtime.http.request<string>({
                method: 'GET',
                url: url,
                headers: { Accept: 'text/html' },
                responseType: 'text',
                timeoutMs: 10000,
            }),
            {
                maxRetries: 2,
                baseDelayMs: 450,
                shouldRetryResponse: (r) => r.status >= 200 && r.status < 300 && !r.text?.trim(),
            }
        );

        if (isCloudflareChallengeResponse(res.text, res.finalUrl)) {
            throw new Error('Detail HTML blocked by Cloudflare challenge');
        }
        if (res.status >= 200 && res.status < 300) {
            return res.text;
        }
        throw new Error(`Detail HTML error: ${res.status}`);
    }

    parseDetailHtml(html: string): { title: string; tweetAccount: string; videoPath: string; originalUrl?: string } {
        if (!html || isCloudflareChallengeResponse(html)) {
            return { title: '', tweetAccount: '', videoPath: '' };
        }

        const doc = new DOMParser().parseFromString(html, 'text/html');
        const isBlocked = (u: string) => !u || u.includes('/cdn-cgi/') || u.includes('__cf_chl');

        const pickCandidate = (...candidates: Array<string | null | undefined>): string => {
            for (const c of candidates) {
                const cleaned = (c || '').trim();
                if (!cleaned || isBlocked(cleaned)) continue;
                return cleaned;
            }
            return '';
        };

        let rawVideoPath = pickCandidate(
            doc.getElementById('video-link')?.getAttribute('href'),
            doc.querySelector('a[href*="/r/v/"]')?.getAttribute('href'),
            doc.querySelector('video source[src]')?.getAttribute('src'),
            doc.querySelector('video[src]')?.getAttribute('src'),
            doc.querySelector('a[href*="video.twimg.com"]')?.getAttribute('href')
        );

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
        if (!rawVideoPath) {
            const rvMatch = html.match(/["'](\/r\/v\/[A-Za-z0-9_-]+(?:\?[^"']*)?)["']/);
            if (rvMatch && !isBlocked(rvMatch[1])) {
                rawVideoPath = rvMatch[1];
            }
        }

        let videoPath = '';
        if (rawVideoPath) {
            if (/^https?:\/\//i.test(rawVideoPath)) {
                try {
                    const parsed = new URL(rawVideoPath);
                    videoPath = this.isTwiHubHost(parsed.hostname)
                        ? this.normalizeOriginUrl(rawVideoPath)
                        : normalizeVideoUrl(rawVideoPath);
                } catch {
                    videoPath = normalizeVideoUrl(rawVideoPath);
                }
            } else {
                videoPath = this.normalizeOriginUrl(rawVideoPath);
            }
        }

        const authorEl = doc.getElementById('author-handle');
        const rawAuthorText = authorEl?.querySelector('span')?.textContent?.trim() || authorEl?.textContent?.trim() || '';
        let tweetAccount = rawAuthorText.replace(/^@/, '').trim();
        const statusLinkEl = doc.querySelector('a[href*="x.com/"][href*="/status/"], a[href*="twitter.com/"][href*="/status/"]');
        const statusHref = statusLinkEl?.getAttribute('href') || '';
        if (!tweetAccount) {
            const anyXLink = statusHref || doc.querySelector('a[href*="x.com/"], a[href*="twitter.com/"]')?.getAttribute('href') || '';
            const parsedHandle = parseTwitterHandleFromUrl(anyXLink);
            if (parsedHandle !== 'unknown') {
                tweetAccount = parsedHandle;
            }
        }

        const titleEl = doc.querySelector('.mt-4 p.text-gray-200');
        const metaDesc =
            doc.querySelector('meta[property="og:description"]')?.getAttribute('content') ||
            doc.querySelector('meta[name="description"]')?.getAttribute('content') ||
            '';
        const title = titleEl?.textContent?.trim() || metaDesc.trim();

        return {
            title,
            tweetAccount,
            videoPath,
            ...(statusHref ? { originalUrl: statusHref } : {})
        };
    }

    async resolveVideoUrl(videoPath: string): Promise<string> {
        if (!videoPath || videoPath.includes('/cdn-cgi/') || videoPath.includes('__cf_chl')) {
            return '';
        }

        let url = '';
        if (/^https?:\/\//i.test(videoPath)) {
            try {
                const parsed = new URL(videoPath);
                url = this.isTwiHubHost(parsed.hostname)
                    ? this.normalizeOriginUrl(videoPath)
                    : normalizeVideoUrl(videoPath);
            } catch {
                url = normalizeVideoUrl(videoPath);
            }
        } else {
            url = this.normalizeOriginUrl(videoPath);
        }

        if (!url || url.includes('/cdn-cgi/') || url.includes('__cf_chl')) {
            return '';
        }
        if (isDirectMediaUrl(url)) {
            return normalizeVideoUrl(url);
        }

        const runtime = getRuntimeAdapter();
        try {
            const res = await runtime.http.request<string>({
                method: 'HEAD',
                url: url,
                responseType: 'text',
                timeoutMs: 8000,
                preferGm: true,
            });
            if (res.finalUrl && !isCloudflareChallengeResponse('', res.finalUrl) && isDirectMediaUrl(res.finalUrl)) {
                return normalizeVideoUrl(res.finalUrl);
            }
            return url;
        } catch {
            return url;
        }
    }

    async fetchAuthorVideos(username: string, cursor?: string): Promise<FetchListResult> {
        // TwiHub SvelteKit endpoint does not expose a clean per-author API route,
        // so we fall back to searching by username or returning empty (will open X.com profile link)
        return { posts: [], nextCursor: '', hasMore: false };
    }
}
