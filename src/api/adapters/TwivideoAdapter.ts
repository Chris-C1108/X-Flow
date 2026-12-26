import { getRuntimeAdapter } from '../../runtime';
import { FetchParams } from '../ApiClient';
import { SiteAdapter, FetchListResult, UnifiedVideoItem, FilterGroup } from './SiteAdapter';
import {
    parseTwitterHandleFromUrl,
    extractText,
    normalizeVideoUrl,
    getCanonicalVideoId,
    isCloudflareChallengeResponse,
    isDirectMediaUrl
} from './Helper';

export class TwivideoAdapter implements SiteAdapter {
    id = 'twivideo';
    name = 'TwiVideo (AJAX HTML Hybrid)';

    private static readonly RANGE_MAP: Record<string, string> = {
        daily: 'ranking_24',
        weekly: 'ranking_168',
        monthly: 'ranking_168',
        all: 'ranking_168',
        ranking_24: 'ranking_24',
        ranking_72: 'ranking_72',
        ranking_168: 'ranking_168',
        realtime: 'realtime',
        trending: 'trending',
        likeranking: 'likeranking',
        archives: 'archives'
    };

    matches(hostname: string): boolean {
        return hostname.includes('twivideo.net');
    }

    getFilterGroups(_isAnime: boolean): FilterGroup[] {
        return [
            {
                id: 'range',
                title: '排行 Period',
                type: 'range',
                options: [
                    { id: 'ranking_24', label: '24小时榜', en: '24 Hours' },
                    { id: 'ranking_72', label: '3天榜', en: '3 Days' },
                    { id: 'ranking_168', label: '周榜', en: 'Weekly' },
                    { id: 'realtime', label: '实时排行', en: 'Realtime' },
                    { id: 'trending', label: '急上升', en: 'Trending' },
                    { id: 'likeranking', label: '高评价', en: 'Top Likes' },
                    { id: 'archives', label: '话题排行', en: 'Archives' }
                ]
            }
        ];
    }

    private viewTokenPromise: Promise<string> | null = null;
    private recentFallbackHeads = new Map<string, number>();

    private fetchViewToken(forceRefresh = false): Promise<string> {
        if (forceRefresh) {
            this.viewTokenPromise = null;
        }
        if (this.viewTokenPromise) return this.viewTokenPromise;

        this.viewTokenPromise = (async () => {
            try {
                const runtime = getRuntimeAdapter();
                const origin = window.location.origin;

                const res = await runtime.http.request<any>({
                    method: 'POST',
                    url: `${origin}/templates/ajax_view_token.php`,
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                        'Accept': 'application/json, text/javascript, */*; q=0.01'
                    },
                    responseType: 'json',
                    timeoutMs: 8000,
                });

                if (res.status >= 200 && res.status < 300) {
                    const obj = typeof res.data === 'object' && res.data !== null
                        ? res.data
                        : JSON.parse(res.text || '{}');
                    const token = obj?.token?.trim() || obj?.view_token?.trim() || '';
                    if (token) return token;
                }
            } catch (e) {
                console.error('Failed to fetch Twivideo token', e);
            }
            this.viewTokenPromise = null;
            return '';
        })();

        return this.viewTokenPromise;
    }

    private buildListBody(mode: string, offset: string, limit: string, viewToken: string): string {
        const bodyParams = new URLSearchParams();
        bodyParams.append('offset', offset);
        bodyParams.append('limit', limit);
        bodyParams.append('tag', 'null');

        switch (mode) {
            case 'ranking_72':
                bodyParams.append('type', 'ranking');
                bodyParams.append('order', '72');
                bodyParams.append('le', '1000');
                bodyParams.append('ty', 'p6');
                bodyParams.append('offset_int', offset);
                break;
            case 'ranking_168':
                bodyParams.append('type', 'ranking');
                bodyParams.append('order', '168');
                bodyParams.append('le', '1000');
                bodyParams.append('ty', 'p6');
                bodyParams.append('offset_int', offset);
                break;
            case 'realtime':
                bodyParams.append('type', '0');
                bodyParams.append('order', 'post_date');
                bodyParams.append('le', '1000');
                bodyParams.append('ty', 'p4');
                break;
            case 'trending':
                bodyParams.append('type', 'trending');
                bodyParams.append('order', 'r_count');
                bodyParams.append('le', '1015');
                bodyParams.append('ty', 'p7');
                bodyParams.append('offset_int', offset);
                bodyParams.append('offset_count', offset);
                break;
            case 'likeranking':
                bodyParams.append('type', 'likeranking');
                bodyParams.append('order', '24');
                bodyParams.append('le', '1000');
                bodyParams.append('ty', 'p6');
                bodyParams.append('offset_int', offset);
                break;
            case 'archives':
                bodyParams.append('type', '1');
                bodyParams.append('order', 'post_date');
                bodyParams.append('le', '1000');
                bodyParams.append('ty', 'p5');
                break;
            case 'ranking_24':
            default:
                bodyParams.append('type', 'ranking');
                bodyParams.append('order', '24');
                bodyParams.append('le', '1000');
                bodyParams.append('ty', 'p6');
                bodyParams.append('offset_int', offset);
                break;
        }

        bodyParams.append('myarray', '[]');
        bodyParams.append('view_token', viewToken);
        return bodyParams.toString();
    }

    async fetchList(params: FetchParams, _isAnime: boolean): Promise<FetchListResult> {
        const runtime = getRuntimeAdapter();
        const origin = window.location.origin;

        const offset = params.cursor || '0';
        const limitNum = params.per_page || 50;
        const limit = String(limitNum);
        const rangeKey = params.range || 'ranking_24';
        const mode = TwivideoAdapter.RANGE_MAP[rangeKey] ?? 'ranking_24';

        let viewToken = await this.fetchViewToken();

        const requestLists = (token: string) =>
            runtime.http.request<string>({
                method: 'POST',
                url: `${origin}/templates/view_lists.php`,
                body: this.buildListBody(mode, offset, limit, token),
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'X-Requested-With': 'XMLHttpRequest',
                    'Accept': '*/*'
                },
                responseType: 'text',
                timeoutMs: 8000,
            });

        let res = await requestLists(viewToken);
        if ((res.status < 200 || res.status >= 300 || !res.text?.trim()) && offset === '0') {
            viewToken = await this.fetchViewToken(true);
            if (viewToken) {
                res = await requestLists(viewToken);
            }
        }

        if (res.status >= 200 && res.status < 300) {
            const doc = new DOMParser().parseFromString(`<div>${res.text}</div>`, 'text/html');
            const cards = doc.querySelectorAll('.art_li');

            const posts: UnifiedVideoItem[] = [];
            cards.forEach((card, i) => {
                if (card.className && card.className.includes('item_add')) return;

                const videoLink = card.querySelector('.item_image a');
                const rawHref = videoLink?.getAttribute('href') || '';
                const snsLinkDirect = card.querySelector('.tw_icon a[href*="link.php"]') || card.querySelector('.tw_icon a');
                const snsLinkHref = snsLinkDirect?.getAttribute('href') || '';
                const snsLegacySpan = card.querySelector('.tw_icon span.sns_link');

                const itemId =
                    videoLink?.getAttribute('data-id') ||
                    rawHref.match(/[?&]id=(\d+)/)?.[1] ||
                    snsLinkHref.match(/[?&]id=(\d+)/)?.[1] ||
                    snsLegacySpan?.getAttribute('data-link-id') ||
                    '';

                if (!itemId && !rawHref) return;

                const isDirectMp4 = rawHref.includes('video.twimg.com') || rawHref.includes('.mp4');
                const directVideoUrl = isDirectMp4 ? normalizeVideoUrl(rawHref) : '';

                const img = card.querySelector('.item_image img');
                const thumb = normalizeVideoUrl(img?.getAttribute('src') || '');

                const likesStr = extractText(card, '.like_count_int');
                const likes = parseInt(likesStr, 10) || 0;

                const fallbackId = itemId || `twivideo_${offset}_${i}`;
                const canonicalId = directVideoUrl
                    ? getCanonicalVideoId({ id: fallbackId, url: directVideoUrl })
                    : fallbackId;

                const snsDirectHref = snsLinkHref && !snsLinkHref.includes('link.php')
                    ? snsLinkHref
                    : (itemId ? `${origin}/api/link.php?id=${itemId}` : undefined);

                posts.push({
                    id: canonicalId,
                    url_cd: itemId,
                    thumbnail: thumb,
                    title: `TwiVideo #${itemId || i + 1}`,
                    tweet_account: 'loading',
                    favorite: likes,
                    pv: 0,
                    duration: 0,
                    url: directVideoUrl,
                    isDetailsLoaded: false,
                    originalUrl: snsDirectHref
                });
            });

            const nextOffset = String((parseInt(offset, 10) || 0) + (posts.length > 0 ? limitNum : 0));
            return {
                posts,
                nextCursor: posts.length > 0 ? nextOffset : '',
                hasMore: posts.length > 0
            };
        }

        throw new Error(`TwiVideo List Fetch Error: ${res.status}`);
    }

    async fetchDetailHtml(postId: string): Promise<string> {
        if (!postId || !/^\d+$/.test(postId)) return '';

        const runtime = getRuntimeAdapter();
        const origin = window.location.origin;

        const [vRes, lRes] = await Promise.all([
            runtime.http.request<string>({
                method: 'HEAD',
                url: `${origin}/api/video.php?id=${postId}`,
                responseType: 'text',
                timeoutMs: 8000,
                preferGm: true,
            }).catch(() => null),
            runtime.http.request<string>({
                method: 'HEAD',
                url: `${origin}/api/link.php?id=${postId}`,
                responseType: 'text',
                timeoutMs: 8000,
                preferGm: true,
            }).catch(() => null),
        ]);

        let videoUrl = '';
        if (
            vRes?.finalUrl &&
            !vRes.finalUrl.includes('/api/video.php') &&
            !isCloudflareChallengeResponse('', vRes.finalUrl) &&
            isDirectMediaUrl(vRes.finalUrl)
        ) {
            videoUrl = normalizeVideoUrl(vRes.finalUrl);
        }

        let tweetUrl = '';
        if (lRes) {
            const safeFinal = lRes.finalUrl && !isCloudflareChallengeResponse('', lRes.finalUrl) ? lRes.finalUrl : '';
            const candidate =
                safeFinal && /(?:x|twitter)\.com\//i.test(safeFinal)
                    ? safeFinal
                    : (lRes.text || '').trim();
            if (/(?:x|twitter)\.com\//i.test(candidate)) {
                tweetUrl = candidate;
            }
        }

        // Preserve same-origin stream/link fallback when Cloudflare blocks GM_xmlhttpRequest HEAD
        if (!videoUrl) {
            videoUrl = `${origin}/api/video.php?id=${postId}`;
            this.recentFallbackHeads.set(videoUrl, Date.now());
        }
        if (!tweetUrl) {
            tweetUrl = `${origin}/api/link.php?id=${postId}`;
        }

        return JSON.stringify({ postId, videoUrl, tweetUrl });
    }

    parseDetailHtml(html: string): {
        title?: string;
        tweetAccount?: string;
        videoPath?: string;
        originalUrl?: string;
    } {
        let postId = '';
        let videoUrl = '';
        let tweetUrl = '';

        if (html) {
            try {
                const parsed = JSON.parse(html);
                if (parsed && typeof parsed === 'object') {
                    postId = String(parsed.postId || '');
                    videoUrl = parsed.videoUrl || '';
                    tweetUrl = parsed.tweetUrl || '';
                }
            } catch {
                tweetUrl = html.trim();
            }
        }

        const isTweetStatusUrl = /(?:x|twitter)\.com\//i.test(tweetUrl);
        const username = isTweetStatusUrl ? parseTwitterHandleFromUrl(tweetUrl) : 'unknown';
        const validHandle = username !== 'unknown' ? username : undefined;

        return {
            title: validHandle ? `@${validHandle} 的推特视频` : (postId ? `TwiVideo #${postId}` : undefined),
            tweetAccount: validHandle || 'unknown',
            videoPath: videoUrl,
            originalUrl: (isTweetStatusUrl || tweetUrl.includes('/api/link.php')) ? tweetUrl : undefined
        };
    }

    async resolveVideoUrl(videoPath: string): Promise<string> {
        if (!videoPath) return '';

        if (videoPath.includes('/api/video.php')) {
            const runtime = getRuntimeAdapter();
            const origin = window.location.origin;
            const fullUrl = normalizeVideoUrl(videoPath.startsWith('http') ? videoPath : `${origin}${videoPath}`);
            const cachedFallbackAt = this.recentFallbackHeads.get(fullUrl);
            if (cachedFallbackAt !== undefined) {
                if (Date.now() - cachedFallbackAt < 5000) {
                    return fullUrl;
                }
                this.recentFallbackHeads.delete(fullUrl);
            }
            try {
                const res = await runtime.http.request<string>({
                    method: 'HEAD',
                    url: fullUrl,
                    responseType: 'text',
                    timeoutMs: 8000,
                    preferGm: true,
                });
                if (
                    res.finalUrl &&
                    !res.finalUrl.includes('/api/video.php') &&
                    !isCloudflareChallengeResponse('', res.finalUrl) &&
                    isDirectMediaUrl(res.finalUrl)
                ) {
                    return normalizeVideoUrl(res.finalUrl);
                }
            } catch {
                // Fall back to direct <video> same-origin 302 playback below
            }
            return fullUrl;
        }

        return normalizeVideoUrl(videoPath);
    }
}
