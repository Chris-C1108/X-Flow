import { getRuntimeAdapter } from '../../runtime';
import { FetchParams } from '../ApiClient';
import { SiteAdapter, FetchListResult, UnifiedVideoItem, FilterGroup } from './SiteAdapter';
import { normalizeVideoUrl, getCanonicalVideoId } from './Helper';

export class JavtwiAdapter implements SiteAdapter {
    id = 'javtwi';
    name = 'JavTwi (HTML Scraper)';

    matches(hostname: string): boolean {
        return hostname.includes('javtwi.com');
    }

    getFilterGroups(isAnime: boolean): FilterGroup[] {
        return [
            {
                id: 'category',
                title: '分类 Category',
                type: 'category',
                options: [
                    { id: 'top', label: '推荐', en: 'Top' },
                    { id: 'index', label: '最新', en: 'Index' },
                    { id: 'best', label: '精品', en: 'Best' },
                    { id: 'rank', label: '排行', en: 'Rank' },
                    { id: 'new', label: '新品', en: 'New' }
                ]
            }
        ];
    }

    async fetchList(params: FetchParams, isAnime: boolean): Promise<FetchListResult> {
        const runtime = getRuntimeAdapter();
        const origin = window.location.origin;

        const key = params.category || params.range || 'top';
        const mapped = key === 'daily' ? 'top' : key;
        const path = mapped.endsWith('.html') ? mapped : `/${mapped}.html`;

        const res = await runtime.http.request<string>({
            method: 'GET',
            url: `${origin}${path}`,
            headers: { Accept: 'text/html' },
            responseType: 'text',
            timeoutMs: 8000,
        });

        if (res.status >= 200 && res.status < 300) {
            const doc = new DOMParser().parseFromString(res.text, 'text/html');
            
            // Find all anchor tags pointing directly to twimg videos
            const videoLinks = doc.querySelectorAll('a.center_contents[href*="video.twimg.com"]');
            const posts: UnifiedVideoItem[] = [];

            videoLinks.forEach((link, i) => {
                const videoUrl = link.getAttribute('href') || '';
                const normUrl = normalizeVideoUrl(videoUrl);
                if (!normUrl) return;

                const img = link.querySelector('img.center_contents') || link.querySelector('img');
                const thumb = normalizeVideoUrl(img?.getAttribute('src') || '');

                const idMatch = normUrl.match(/\/amplify_video\/(\d+)/) || normUrl.match(/\/ext_tw_video\/(\d+)/) || thumb.match(/\/img\/([^.?]+)/);
                const id = idMatch ? idMatch[1] : `javtwi_${i}`;

                // On live javtwi pages, .center_text_rank ("No.1") sits after the action icons following each video <a>;
                // check following siblings first (before the next video link), and fall back to preceding siblings for legacy/test markup.
                let rankText = '';
                let next: Element | null = (link as unknown as { nextElementSibling?: Element | null }).nextElementSibling ?? null;
                for (let step = 0; step < 6 && next; step++) {
                    if (next.tagName === 'A' && next.classList?.contains('center_contents')) break;
                    if (next.classList?.contains('center_text_rank')) {
                        rankText = next.textContent?.trim() || '';
                        break;
                    }
                    next = (next as unknown as { nextElementSibling?: Element | null }).nextElementSibling ?? null;
                }
                if (!rankText) {
                    let prev: Element | null = link.previousElementSibling;
                    for (let step = 0; step < 3 && prev; step++) {
                        if (prev.tagName === 'A') break;
                        if (prev.classList?.contains('center_text_rank')) {
                            rankText = prev.textContent?.trim() || '';
                            break;
                        }
                        prev = prev.previousElementSibling;
                    }
                }
                const title = rankText ? `${rankText} - JAVTWI Video ${id}` : `JAVTWI Video ${id}`;

                const canonicalId = getCanonicalVideoId({ id, url: normUrl });

                posts.push({
                    id: canonicalId,
                    url_cd: id,
                    thumbnail: thumb,
                    title: title,
                    tweet_account: 'unknown',
                    favorite: 0,
                    pv: 0,
                    duration: 0,
                    url: normUrl, // Direct video URL!
                    isDetailsLoaded: true, // Direct play!
                    originalUrl: undefined
                });
            });

            return {
                posts,
                nextCursor: '', // No pagination
                hasMore: false
            };
        }

        throw new Error(`JavTwi Scrape Error: ${res.status}`);
    }

    async fetchDetailHtml(postId: string): Promise<string> {
        return '';
    }

    async resolveVideoUrl(videoPath: string): Promise<string> {
        return videoPath;
    }
}
