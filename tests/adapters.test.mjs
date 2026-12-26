import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

// ── Lightweight HTML parser + selector engine for DOMParser tests ──────────
const VOID_TAGS = new Set([
    'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
    'link', 'meta', 'param', 'source', 'track', 'wbr'
]);

function decodeEntities(str) {
    return str
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'");
}

function parseAttributes(attrText) {
    const attrs = new Map();
    const re = /([a-zA-Z_:][\w:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    let m;
    while ((m = re.exec(attrText)) !== null) {
        const key = m[1].toLowerCase();
        const val = m[2] ?? m[3] ?? m[4] ?? '';
        attrs.set(key, decodeEntities(val));
    }
    return attrs;
}

class MockElement {
    constructor(tagName, attrs = new Map(), parent = null) {
        this.tagName = tagName.toUpperCase();
        this.attrs = attrs;
        this.parent = parent;
        this.children = [];
        this.textParts = [];
        this.classList = {
            contains: (cls) => {
                const raw = this.attrs.get('class') || '';
                return raw.split(/\s+/).filter(Boolean).includes(cls);
            }
        };
    }

    get id() {
        return this.attrs.get('id') || '';
    }

    get className() {
        return this.attrs.get('class') || '';
    }

    get previousElementSibling() {
        if (!this.parent) return null;
        const idx = this.parent.children.indexOf(this);
        return idx > 0 ? this.parent.children[idx - 1] : null;
    }

    get nextElementSibling() {
        if (!this.parent) return null;
        const idx = this.parent.children.indexOf(this);
        return idx >= 0 && idx < this.parent.children.length - 1 ? this.parent.children[idx + 1] : null;
    }

    get textContent() {
        const own = this.textParts.join('');
        const childText = this.children.map((c) => c.textContent).join('');
        return own + childText;
    }

    getAttribute(name) {
        const val = this.attrs.get(String(name).toLowerCase());
        return val === undefined ? null : val;
    }

    hasAttribute(name) {
        return this.attrs.has(String(name).toLowerCase());
    }

    getElementById(id) {
        for (const child of this.children) {
            if (child.id === id) return child;
            const nested = child.getElementById(id);
            if (nested) return nested;
        }
        return null;
    }

    querySelectorAll(selector) {
        const groups = splitSelectorGroups(selector);
        const results = [];
        const seen = new Set();

        const walk = (node) => {
            for (const child of node.children) {
                for (const group of groups) {
                    if (matchesSelectorChain(child, group, this) && !seen.has(child)) {
                        seen.add(child);
                        results.push(child);
                        break;
                    }
                }
                walk(child);
            }
        };

        walk(this);
        return results;
    }

    querySelector(selector) {
        return this.querySelectorAll(selector)[0] || null;
    }
}

function splitSelectorGroups(selector) {
    const groups = [];
    let current = '';
    let bracketDepth = 0;
    let quoteChar = '';
    for (const ch of selector) {
        if (quoteChar) {
            current += ch;
            if (ch === quoteChar) quoteChar = '';
            continue;
        }
        if (ch === '"' || ch === "'") {
            quoteChar = ch;
            current += ch;
            continue;
        }
        if (ch === '[') bracketDepth++;
        if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);
        if (ch === ',' && bracketDepth === 0) {
            if (current.trim()) groups.push(tokenizeChain(current.trim()));
            current = '';
            continue;
        }
        current += ch;
    }
    if (current.trim()) groups.push(tokenizeChain(current.trim()));
    return groups;
}

function tokenizeChain(chain) {
    const parts = [];
    let current = '';
    let bracketDepth = 0;
    let quoteChar = '';
    for (const ch of chain) {
        if (quoteChar) {
            current += ch;
            if (ch === quoteChar) quoteChar = '';
            continue;
        }
        if (ch === '"' || ch === "'") {
            quoteChar = ch;
            current += ch;
            continue;
        }
        if (ch === '[') bracketDepth++;
        if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);
        if (/\s/.test(ch) && bracketDepth === 0) {
            if (current) {
                parts.push(current);
                current = '';
            }
            continue;
        }
        current += ch;
    }
    if (current) parts.push(current);
    return parts;
}

function matchesSimple(el, sel) {
    if (!el || el.tagName === '#ROOT') return false;
    let rest = sel.trim();

    // Handle :not(...)
    const notMatches = [];
    rest = rest.replace(/:not\(([^)]+)\)/g, (_, inner) => {
        notMatches.push(inner.trim());
        return '';
    });
    for (const neg of notMatches) {
        if (matchesSimple(el, neg)) return false;
    }

    // Handle [attr*="val"] or [attr="val"] or [attr]
    const attrMatches = [];
    rest = rest.replace(/\[([^\]=*~|^$]+)(?:(\*?=)(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]/g, (_, name, op, dq, sq, bare) => {
        attrMatches.push({ name: name.trim(), op, val: dq ?? sq ?? bare ?? '' });
        return '';
    });
    for (const am of attrMatches) {
        if (!el.hasAttribute(am.name)) return false;
        const actual = el.getAttribute(am.name) ?? '';
        if (am.op === '*=' && !actual.includes(am.val)) return false;
        if (am.op === '=' && actual !== am.val) return false;
    }

    // Extract #id
    const idMatch = rest.match(/#([a-zA-Z0-9_-]+)/);
    if (idMatch) {
        if (el.id !== idMatch[1]) return false;
        rest = rest.replace(idMatch[0], '');
    }

    // Extract .classes
    const classMatches = [...rest.matchAll(/\.([a-zA-Z0-9_-]+)/g)];
    for (const cm of classMatches) {
        if (!el.classList.contains(cm[1])) return false;
    }
    rest = rest.replace(/\.[a-zA-Z0-9_-]+/g, '');

    // Remaining tag name
    if (rest && rest !== '*') {
        if (el.tagName !== rest.toUpperCase()) return false;
    }
    return true;
}

function matchesSelectorChain(el, chain, rootBoundary) {
    if (chain.length === 0) return false;
    if (!matchesSimple(el, chain[chain.length - 1])) return false;
    let cur = el.parent;
    let i = chain.length - 2;
    while (i >= 0) {
        if (chain[i] === '>') {
            i--;
            if (i < 0 || !cur || cur === rootBoundary || !matchesSimple(cur, chain[i])) {
                return false;
            }
            cur = cur.parent;
            i--;
            continue;
        }
        while (cur && cur !== rootBoundary && !matchesSimple(cur, chain[i])) {
            cur = cur.parent;
        }
        if (!cur || cur === rootBoundary) return false;
        cur = cur.parent;
        i--;
    }
    return true;
}

function parseHtmlDocument(html) {
    const root = new MockElement('#ROOT');
    const stack = [root];
    const tokenRe = /<!--[\s\S]*?-->|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:\s+[^>"']*(?:"[^"]*"|'[^']*')?)*)\s*(\/?)>|([^<]+)/g;
    let m;

    while ((m = tokenRe.exec(html)) !== null) {
        const [, closeTag, openTag, attrStr, selfClose, text] = m;
        if (closeTag) {
            const upper = closeTag.toUpperCase();
            for (let i = stack.length - 1; i >= 1; i--) {
                if (stack[i].tagName === upper) {
                    stack.length = i;
                    break;
                }
            }
        } else if (openTag) {
            const parent = stack[stack.length - 1];
            const el = new MockElement(openTag, parseAttributes(attrStr || ''), parent);
            parent.children.push(el);

            const lower = openTag.toLowerCase();
            if (lower === 'script' || lower === 'style') {
                const closeRe = new RegExp(`</${lower}\\s*>`, 'i');
                const rest = html.slice(tokenRe.lastIndex);
                const endMatch = closeRe.exec(rest);
                if (endMatch) {
                    el.textParts.push(rest.slice(0, endMatch.index));
                    tokenRe.lastIndex += endMatch.index + endMatch[0].length;
                }
                continue;
            }

            if (!selfClose && !VOID_TAGS.has(lower)) {
                stack.push(el);
            }
        } else if (text) {
            const parent = stack[stack.length - 1];
            if (parent.children.length === 0) {
                parent.textParts.push(decodeEntities(text));
            }
        }
    }

    return root;
}

globalThis.DOMParser = class MockDOMParser {
    parseFromString(html) {
        return parseHtmlDocument(html);
    }
};

// ── Bundle TypeScript adapter & pool modules in-memory via esbuild ───────
const runtimeShimPlugin = {
    name: 'runtime-shim',
    setup(pluginBuild) {
        pluginBuild.onResolve({ filter: /(?:^|\/)runtime$/ }, () => ({
            path: 'virtual:runtime-shim',
            namespace: 'runtime-shim',
        }));
        pluginBuild.onLoad({ filter: /.*/, namespace: 'runtime-shim' }, () => ({
            contents: `export function getRuntimeAdapter() { return globalThis.__TEST_RUNTIME__; }`,
            loader: 'js',
        }));
    },
};

const entrySource = `
export * as Helper from './src/api/adapters/Helper.ts';
export * as SiteRegistry from './src/api/adapters/SiteRegistry.ts';
export { AdapterManager } from './src/api/adapters/AdapterManager.ts';
export { PoolManager } from './src/api/PoolManager.ts';
export { TwidougaAdapter } from './src/api/adapters/TwidougaAdapter.ts';
export { TwivideoAdapter } from './src/api/adapters/TwivideoAdapter.ts';
export { UraakaTimesAdapter } from './src/api/adapters/UraakaTimesAdapter.ts';
export { XiaoHuangNiaoAdapter } from './src/api/adapters/XiaoHuangNiaoAdapter.ts';
export { NextApiAdapter } from './src/api/adapters/NextApiAdapter.ts';
export { TwiigleAdapter } from './src/api/adapters/TwiigleAdapter.ts';
export { JavtwiAdapter } from './src/api/adapters/JavtwiAdapter.ts';
export { MonsnodeAdapter } from './src/api/adapters/MonsnodeAdapter.ts';
export { XHotVideoAdapter } from './src/api/adapters/XHotVideoAdapter.ts';
export { PektinoAdapter } from './src/api/adapters/PektinoAdapter.ts';
export { TwiHubAdapter } from './src/api/adapters/TwiHubAdapter.ts';
export { TwiXiveAdapter } from './src/api/adapters/TwiXiveAdapter.ts';
`;

const built = await build({
    stdin: {
        contents: entrySource,
        resolveDir: ROOT_DIR,
        loader: 'ts',
    },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    plugins: [runtimeShimPlugin],
});

const bundleCode = built.outputFiles[0].text;
const mod = await import('data:text/javascript;base64,' + Buffer.from(bundleCode, 'utf8').toString('base64'));

function createTestEnv(origin, handler) {
    const u = new URL(origin);
    const storageMap = new Map();
    const requests = [];

    globalThis.window = {
        location: {
            origin: u.origin,
            hostname: u.hostname,
            href: origin,
        },
    };

    const runtime = {
        env: {
            mode: 'userscript',
            apiBase: u.origin,
            isAnimeHost: false,
        },
        http: {
            async request(options) {
                requests.push(options);
                return handler(options);
            },
        },
        storage: {
            get(key, fallback) {
                return storageMap.has(key) ? storageMap.get(key) : fallback;
            },
            set(key, val) {
                storageMap.set(key, val);
            },
        },
    };

    globalThis.__TEST_RUNTIME__ = runtime;
    return { runtime, requests };
}

// ── 1. Helper tests ──────────────────────────────────────────────────────
{
    const { parseTwitterHandleFromUrl, normalizeVideoUrl } = mod.Helper;
    assert.equal(parseTwitterHandleFromUrl('https://x.com/2gy1gj/status/2132402547449290816'), '2gy1gj');
    assert.equal(parseTwitterHandleFromUrl('https://twitter.com/sljafdosuahb01'), 'sljafdosuahb01');
    assert.equal(parseTwitterHandleFromUrl('https://x.com/i/status/12345'), 'unknown');
    assert.equal(parseTwitterHandleFromUrl('https://x.com/intent/tweet?text=hi'), 'unknown');

    assert.equal(
        normalizeVideoUrl('http://video.twimg.com/amplify_video/1/vid/avc1/720x1280/a.mp4?'),
        'https://video.twimg.com/amplify_video/1/vid/avc1/720x1280/a.mp4'
    );
    assert.equal(
        normalizeVideoUrl('http://video.twimg.com/amplify_video/1/vid/avc1/720x1280/a.mp4?tag=12'),
        'https://video.twimg.com/amplify_video/1/vid/avc1/720x1280/a.mp4?tag=12'
    );
    assert.equal(
        normalizeVideoUrl('http://pbs.twimg.com/media/abc.jpg'),
        'https://pbs.twimg.com/media/abc.jpg'
    );
}

// ── 2. TwidougaAdapter tests (realtime HTML p1, JSON API p2+, rankings) ──
{
    const { requests } = createTestEnv('https://www.twidouga.net', async (opts) => {
        if (opts.url.endsWith('/jp/realtime_t1.php')) {
            return {
                status: 200,
                text: `
                    <div class="grid-item" data-id="17879479" data-tweetid="2132402547449290816"
                         data-video="https://video.twimg.com/amplify_video/2132402491258224641/vid/avc1/720x1280/h3Z8wrqmWEhGYbNa.mp4"
                         data-image="https://pbs.twimg.com/amplify_video_thumb/2132402491258224641/img/ttB-XIpCIeuNrqxi.jpg"
                         data-url="https://x.com/2gy1gj/status/2132402547449290816">
                        <a href="video.php?table=twidouga&id=17879479" class="grid-item-link"></a>
                    </div>
                `,
                data: '',
            };
        }
        if (opts.url.endsWith('/jp/api/videos.php?page=2')) {
            return {
                status: 200,
                text: '',
                data: [
                    {
                        id: 17879441,
                        tweetid: '2132337032890585319',
                        url: 'https://x.com/vjhyyu/status/2132337032890585319',
                        image: 'https://pbs.twimg.com/ext_tw_video_thumb/2131778098681290752/pu/img/mXqz7HEnynurjwBF.jpg',
                        video: 'https://video.twimg.com/ext_tw_video/2131778098681290752/pu/vid/avc1/584x1276/xyzXnt_dp2RphR2n.mp4?tag=12',
                        video_lq: 'https://video.twimg.com/ext_tw_video/2131778098681290752/pu/vid/avc1/320x700/low.mp4',
                        video2: 'https://video.twimg.com/ext_tw_video/2131778098681290752/pu/vid/avc1/584x1276/part2.mp4',
                        image2: 'https://pbs.twimg.com/part2.jpg',
                        userid: '777888',
                        date: '2026-04-01T12:00:00Z',
                        hashtag: '#巨乳 #素人',
                        actress_name: 'ModelA',
                        hinban: 'ABC-123',
                        image_w: 584,
                        image_h: 1276,
                    },
                ],
            };
        }
        if (opts.url.endsWith('/jp/genre.php?g=kyonyu')) {
            return {
                status: 200,
                text: `
                    <div class="rank-item" data-id="77" data-userid="u_77"
                         data-video="https://video.twimg.com/amplify_video/77/vid/avc1/720x1280/main.mp4"
                         data-video-lq="https://video.twimg.com/amplify_video/77/vid/avc1/320x568/lq.mp4"
                         data-video2="https://video.twimg.com/amplify_video/77/vid/avc1/720x1280/seg2.mp4"
                         data-image2="https://pbs.twimg.com/seg2.jpg"
                         data-image="https://pbs.twimg.com/77.jpg"
                         data-url="https://x.com/genre_user/status/7777">
                        <div class="rank-badge">第1位</div>
                    </div>
                `,
                data: '',
            };
        }
        if (opts.url.endsWith('/jp/ranking_t1.php')) {
            return {
                status: 200,
                text: `
                    <div id="tdg-cnry-rk" class="rank-item" data-id="0" data-video="https://video.twimg.com/canary.mp4"></div>
                    <div class="rank-item" data-id="1" data-video="https://video.twimg.com/amplify_video/2132021694453936128/vid/avc1/720x1280/4FBLeCw2lhuytTRl.mp4"
                         data-image="https://pbs.twimg.com/amplify_video_thumb/2132021694453936128/img/2XQogkW4LPR16-_a.jpg"
                         data-url="https://x.com/iFZICsVCy616007/status/2132021762095526110">
                        <div class="rank-badge">第1位</div>
                        <div class="rank-meta">21回保存 · <a href="creator.php?id=123">@iFZICsVCy616007</a></div>
                    </div>
                `,
                data: '',
            };
        }
        if (opts.url.endsWith('/jp/ranking_tweek.php')) {
            return {
                status: 200,
                text: `<div class="rank-item" data-id="99" data-video="https://video.twimg.com/amplify_video/777/vid/avc1/720x1280/w.mp4" data-url="https://x.com/weekly_user/status/888"><div class="rank-badge">第1位</div></div>`,
                data: '',
            };
        }
        throw new Error(`Unexpected twidouga URL: ${opts.url}`);
    });

    const adapter = new mod.TwidougaAdapter();
    assert.equal(adapter.matches('www.twidouga.net'), true);

    const p1 = await adapter.fetchList({ range: 'realtime' }, false);
    assert.equal(p1.posts.length, 1);
    assert.equal(p1.posts[0].tweet_account, '2gy1gj');
    assert.equal(p1.posts[0].url, 'https://video.twimg.com/amplify_video/2132402491258224641/vid/avc1/720x1280/h3Z8wrqmWEhGYbNa.mp4');
    assert.equal(p1.nextCursor, '2');
    assert.equal(p1.hasMore, true);

    const p2 = await adapter.fetchList({ range: 'realtime', cursor: p1.nextCursor }, false);
    assert.equal(p2.posts.length, 1);
    assert.equal(p2.posts[0].tweet_account, 'vjhyyu');
    assert.equal(p2.posts[0].previewUrl, 'https://video.twimg.com/ext_tw_video/2131778098681290752/pu/vid/avc1/320x700/low.mp4');
    assert.equal(p2.posts[0].extraVideos?.length, 1);
    assert.equal(p2.posts[0].authorId, '777888');
    assert.equal(p2.posts[0].publishedAt, '2026-04-01T12:00:00Z');
    assert.deepEqual(p2.posts[0].tags, ['巨乳', '素人', 'ModelA', 'ABC-123']);
    assert.equal(Math.abs((p2.posts[0].aspectRatio || 0) - 584 / 1276) < 0.001, true);
    assert.equal(p2.nextCursor, '3');

    const genreGroup = adapter.getFilterGroups(false).find(g => g.id === 'tag');
    assert.equal(Boolean(genreGroup && genreGroup.options.some(o => o.id === 'kyonyu')), true);
    const genreRes = await adapter.fetchList({ tag: 'kyonyu' }, false);
    assert.equal(genreRes.posts.length, 1);
    assert.equal(genreRes.posts[0].authorId, 'u_77');
    assert.equal(genreRes.posts[0].previewUrl, 'https://video.twimg.com/amplify_video/77/vid/avc1/320x568/lq.mp4');
    assert.equal(genreRes.posts[0].extraVideos?.length, 1);

    const daily = await adapter.fetchList({ range: 'daily' }, false);
    assert.equal(daily.posts.length, 1, 'canary #tdg-cnry-rk must be filtered out');
    assert.equal(daily.posts[0].tweet_account, 'iFZICsVCy616007');
    assert.equal(daily.posts[0].url_cd, '2132021762095526110');
    assert.equal(daily.posts[0].title.startsWith('第1位 - '), true);
    assert.equal(daily.posts[0].favorite, 21);
    assert.equal(daily.nextCursor, '2');
    assert.equal(daily.hasMore, true);

    const weekly = await adapter.fetchList({ range: 'weekly' }, false);
    assert.equal(weekly.posts.length, 1);
    assert.equal(weekly.hasMore, false);
    assert.equal(requests.some((r) => r.url.includes('videos.php?page=1')), false, 'must NEVER hit forbidden page=1 JSON endpoint');
}

// ── 3. TwivideoAdapter tests ─────────────────────────────────────────────
{
    let tokenCalls = 0;
    const { requests } = createTestEnv('https://twivideo.net', async (opts) => {
        if (opts.url.endsWith('/templates/ajax_view_token.php')) {
            tokenCalls++;
            return { status: 200, text: '', data: { ok: true, token: `tok_${tokenCalls}` } };
        }
        if (opts.url.endsWith('/templates/view_lists.php')) {
            if (opts.body.includes('view_token=tok_1') && opts.body.includes('order=24')) {
                // Force retry with refreshed token on first request
                return { status: 200, text: '   ', data: '' };
            }
            return {
                status: 200,
                text: `
                    <div class="art_li ty_0">
                        <div class="item_inner">
                            <div class="item_image">
                                <a href="/api/video.php?id=4478293" class="item_clk item_link" data-id="4478293">
                                    <img src="https://pbs.twimg.com/ext_tw_video_thumb/1771855402713612288/pu/img/GvXkl5av0joUEz_x.jpg" />
                                </a>
                            </div>
                            <div class="tw_icon">
                                <a href="/api/link.php?id=4478293" class="sns_link_direct"></a>
                            </div>
                            <div class="like_count"><span class="like_count_int">128</span></div>
                        </div>
                    </div>
                `,
                data: '',
            };
        }
        if (opts.method === 'HEAD' && opts.url.includes('/api/video.php?id=4478293')) {
            return {
                status: 200,
                text: '',
                data: '',
                finalUrl: 'https://video.twimg.com/amplify_video/2131988906069368833/vid/avc1/406x720/N2-gs_CQEsuBJglK.mp4',
            };
        }
        if (opts.method === 'HEAD' && opts.url.includes('/api/link.php?id=4478293')) {
            return {
                status: 200,
                text: '',
                data: '',
                finalUrl: 'https://x.com/reznov_rodas/status/2131989205135864011',
            };
        }
        throw new Error(`Unexpected twivideo request: ${opts.method} ${opts.url}`);
    });

    const adapter = new mod.TwivideoAdapter();
    const listRes = await adapter.fetchList({ range: 'ranking_24' }, false);
    assert.equal(tokenCalls, 2, 'should refresh token when offset=0 list returns empty');
    assert.equal(listRes.posts.length, 1);
    assert.equal(listRes.posts[0].url_cd, '4478293');
    assert.equal(listRes.posts[0].favorite, 128);
    assert.equal(listRes.posts[0].isDetailsLoaded, false);

    // Verify trending mode parameters match live site JS
    await adapter.fetchList({ range: 'trending' }, false);
    const trendingReq = requests[requests.length - 1];
    assert.equal(trendingReq.body.includes('type=trending') && trendingReq.body.includes('order=r_count') && trendingReq.body.includes('ty=p7'), true);

    // Verify lazy detail resolution via HEAD redirects
    const rawDetail = await adapter.fetchDetailHtml('4478293');
    const parsed = adapter.parseDetailHtml(rawDetail);
    assert.equal(parsed.tweetAccount, 'reznov_rodas');
    assert.equal(parsed.originalUrl, 'https://x.com/reznov_rodas/status/2131989205135864011');
    assert.equal(parsed.videoPath, 'https://video.twimg.com/amplify_video/2131988906069368833/vid/avc1/406x720/N2-gs_CQEsuBJglK.mp4');
    assert.equal(await adapter.resolveVideoUrl(parsed.videoPath), parsed.videoPath);

    // Cloudflare-blocked HEAD fallback must still yield playable same-origin stream & clear 'loading'
    const blockedEnv = createTestEnv('https://twivideo.net', async () => ({ status: 403, text: 'Just a moment...', data: '' }));
    const blockedDetail = await adapter.fetchDetailHtml('4478293');
    assert.equal(blockedEnv.requests.every((r) => r.method === 'HEAD' && r.preferGm === true), true, 'twivideo HEAD probes must set preferGm: true');
    const blockedParsed = adapter.parseDetailHtml(blockedDetail);
    assert.equal(blockedParsed.videoPath, 'https://twivideo.net/api/video.php?id=4478293');
    assert.equal(blockedParsed.originalUrl, 'https://twivideo.net/api/link.php?id=4478293');
    assert.equal(blockedParsed.tweetAccount, 'unknown');
    assert.equal(blockedParsed.title, 'TwiVideo #4478293');
    const headsBeforeResolve = blockedEnv.requests.length;
    assert.equal(
        await adapter.resolveVideoUrl('https://twivideo.net/api/video.php?id=4478293'),
        'https://twivideo.net/api/video.php?id=4478293'
    );
    assert.equal(blockedEnv.requests.length, headsBeforeResolve, 'resolveVideoUrl must skip duplicate HEAD immediately after fallback');
}

// ── 4. UraakaTimesAdapter tests ──────────────────────────────────────────
{
    const { requests } = createTestEnv('https://uraaka-times.com', async (opts) => {
        if (opts.url.includes('/api/tweets?sort=new') && opts.url.includes('playable=1')) {
            return {
                status: 200,
                text: '',
                data: [
                    {
                        tweet_id: 'promoted_10',
                        twitter_id: 'ad_user',
                        is_super_promoted: true,
                        views: 999,
                        favorite: 99,
                        seo_title: null,
                        video: [{ video_link: 'https://video.twimg.com/ad.mp4', video_thumbnail: '' }],
                    },
                    {
                        tweet_id: '2131726642808774771',
                        twitter_id: 'sekaiisan_gachi',
                        is_super_promoted: false,
                        has_playable_video: true,
                        views: 8331,
                        favorite: 96,
                        seo_title: 'Direct clip',
                        tweet_time: '2026-04-02T08:00:00Z',
                        user: {
                            twitter_id: 'sekaiisan_gachi',
                            twitter_name: '世界遺産',
                            user_thumbnail: 'https://pbs.twimg.com/profile_images/avatar.jpg',
                        },
                        tags: [{ tag_name: '素人' }, { tag_name: '裏垢' }],
                        video: [{
                            video_link: 'https://video.twimg.com/amplify_video/2131726557358297088/vid/avc1/934x1662/JG0XQxEa8VQIThme.mp4?tag=29',
                            video_link_low: 'https://video.twimg.com/amplify_video/2131726557358297088/vid/avc1/320x568/low.mp4',
                            video_thumbnail: 'https://pbs.twimg.com/amplify_video_thumb/2131726557358297088/img/Gwf5SHIxQqPRiWrM.jpg',
                            duration: 36,
                        }],
                    },
                    {
                        tweet_id: '5678e0a7-ef2d-4765-9699-f440ad7a6f3a',
                        twitter_id: 'kotomeguchan',
                        is_super_promoted: false,
                        has_playable_video: true,
                        views: 500,
                        favorite: 10,
                        seo_title: null,
                        posted_text: 'UUID video post',
                        video: [{
                            video_link: null,
                            video_thumbnail: 'https://content.mfcdn.jp/uploads/post/thumb.webp',
                        }],
                    },
                ],
            };
        }
        if (opts.url.includes('/api/tweets/ranking?period=daily&playable=1')) {
            return {
                status: 200,
                text: '',
                data: [
                    {
                        tweet_id: '2afd6fb0-0a53-4d29-b4a6-46c65bef9f70',
                        twitter_id: 'msr_466',
                        is_super_promoted: false,
                        myfans_promote: true,
                        has_playable_video: true,
                        views: 1200,
                        favorite: 80,
                        seo_title: null,
                        tweet: 'Ranked post',
                        video: [{ video_link: null, video_thumbnail: 'https://content.mfcdn.jp/thumb.webp' }],
                    },
                    {
                        tweet_id: 'dead-no-video',
                        twitter_id: 'ad_only',
                        is_super_promoted: false,
                        has_playable_video: false,
                        views: 10,
                        favorite: 1,
                        seo_title: null,
                        video: [{ video_link: null, video_thumbnail: 'https://content.mfcdn.jp/ad.webp' }],
                    },
                ],
            };
        }
        if (opts.url.endsWith('/api/tweets/2afd6fb0-0a53-4d29-b4a6-46c65bef9f70')) {
            return {
                status: 200,
                text: JSON.stringify({
                    tweet_id: '2afd6fb0-0a53-4d29-b4a6-46c65bef9f70',
                    twitter_id: 'msr_466',
                    video: [
                        {
                            tweet_id: '2106254938401812480',
                            twitter_id: 'msr_466',
                            video_link: 'https://video.twimg.com/amplify_video/2106254938401812480/vid/avc1/3840x2160/4MxqDh7CPEbN300W.mp4?tag=29',
                            duration: 13,
                            is_myfans_sample: false,
                        },
                    ],
                }),
                data: null,
            };
        }
        if (opts.url.includes('/api/tweets?page=1&limit=20&playable=1&user_id=msr_466')) {
            return {
                status: 200,
                text: '',
                data: [
                    {
                        tweet_id: '2106254938401812480',
                        twitter_id: 'msr_466',
                        is_super_promoted: false,
                        views: 400,
                        favorite: 20,
                        seo_title: 'Author clip',
                        video: [{
                            video_link: 'https://video.twimg.com/amplify_video/2106254938401812480/vid/avc1/3840x2160/4MxqDh7CPEbN300W.mp4?tag=29',
                            video_thumbnail: 'https://pbs.twimg.com/thumb.jpg',
                        }],
                    },
                ],
            };
        }
        if (opts.url.includes('/api/tweets/2131726642808774771/similar?limit=20')) {
            return {
                status: 200,
                text: '',
                data: [
                    {
                        tweet_id: '99887766',
                        twitter_id: 'sim_user',
                        is_super_promoted: false,
                        views: 300,
                        favorite: 15,
                        seo_title: 'Similar Uraaka',
                        video: [{
                            video_link: 'https://video.twimg.com/amplify_video/99887766/vid/avc1/720x1280/sim.mp4',
                            video_thumbnail: 'https://pbs.twimg.com/sim.jpg',
                        }],
                    },
                ],
            };
        }
        throw new Error(`Unexpected uraaka URL: ${opts.url}`);
    });

    const adapter = new mod.UraakaTimesAdapter();
    const listRes = await adapter.fetchList({ range: 'new' }, false);
    assert.equal(adapter.capabilities.authorVideos, true);
    assert.equal(adapter.capabilities.similarVideos, true);
    assert.equal(requests[0].url.includes('playable=1'), true);
    assert.equal(listRes.posts.length, 2, 'promoted item must be filtered while both direct & playable UUID are kept');
    assert.equal(listRes.posts[0].isDetailsLoaded, true);
    assert.equal(listRes.posts[0].authorAvatar, 'https://pbs.twimg.com/profile_images/avatar.jpg');
    assert.deepEqual(listRes.posts[0].tags, ['素人', '裏垢']);
    assert.equal(listRes.posts[0].publishedAt, '2026-04-02T08:00:00Z');
    assert.equal(listRes.posts[0].previewUrl, 'https://video.twimg.com/amplify_video/2131726557358297088/vid/avc1/320x568/low.mp4');
    assert.equal(listRes.posts[1].isDetailsLoaded, false);
    assert.equal(listRes.posts[1].url_cd, '5678e0a7-ef2d-4765-9699-f440ad7a6f3a');

    const simRes = await adapter.fetchSimilarVideos(listRes.posts[0]);
    assert.equal(simRes.length, 1);
    assert.equal(simRes[0].tweet_account, 'sim_user');

    const rankRes = await adapter.fetchList({ range: 'daily' }, false);
    assert.equal(rankRes.posts.length, 1);
    assert.equal(rankRes.hasMore, false);

    const detText = await adapter.fetchDetailHtml('2afd6fb0-0a53-4d29-b4a6-46c65bef9f70');
    const parsedDet = adapter.parseDetailHtml(detText);
    assert.equal(parsedDet.duration, 13);
    assert.equal(parsedDet.tweetAccount, 'msr_466');
    assert.equal(parsedDet.originalUrl, 'https://x.com/msr_466/status/2106254938401812480');
    assert.equal(parsedDet.videoPath.includes('video.twimg.com'), true);

    const authorRes = await adapter.fetchAuthorVideos('msr_466');
    assert.equal(authorRes.posts.length, 1);

    // twitter_source fallback when video array lacks mp4 link
    const twSrcDetail = JSON.stringify({
        tweet_id: 'uuid-tw-src',
        twitter_source: {
            tweet_id: '2131723162933223483',
            twitter_id: 'kotomeguchan',
            tweet_url: 'https://x.com/kotomeguchan/status/2131723162933223483',
            video_link: 'https://video.twimg.com/amplify_video/2131723094750556160/vid/avc1/1080x1920/ok.mp4',
            duration: 45,
        },
        video: [{ video_link: null, video_format: 'm3u8', is_myfans_sample: true }],
    });
    const parsedTwSrc = adapter.parseDetailHtml(twSrcDetail);
    assert.equal(parsedTwSrc.videoPath, 'https://video.twimg.com/amplify_video/2131723094750556160/vid/avc1/1080x1920/ok.mp4');
    assert.equal(parsedTwSrc.tweetAccount, 'kotomeguchan');
    assert.equal(parsedTwSrc.originalUrl, 'https://x.com/kotomeguchan/status/2131723162933223483');
    assert.equal(parsedTwSrc.duration, 45);

    // Retry on 503 and reject CF challenge/honeypot video links
    let uraakaDetailAttempts = 0;
    createTestEnv('https://uraaka-times.com', async () => {
        uraakaDetailAttempts++;
        if (uraakaDetailAttempts === 1) return { status: 503, text: 'Unavailable', data: null };
        return {
            status: 200,
            text: JSON.stringify({
                tweet_id: 'retry-ura',
                video: [
                    { video_link: 'https://uraaka-times.com/cdn-cgi/content?id=trap' },
                    { video_link: 'https://video.twimg.com/amplify_video/888/vid/720x1280/safe.mp4' },
                ],
            }),
            data: null,
        };
    });
    const uraRetryText = await adapter.fetchDetailHtml('retry-ura');
    assert.equal(uraakaDetailAttempts, 2, 'UraakaTimes fetchDetailHtml must retry transient 503');
    assert.equal(adapter.parseDetailHtml(uraRetryText).videoPath, 'https://video.twimg.com/amplify_video/888/vid/720x1280/safe.mp4');
}

// ── 5. XiaoHuangNiaoAdapter tests ────────────────────────────────────────
{
    const { requests } = createTestEnv('https://xiaohuangniao.me', async (opts) => {
        return {
            status: 200,
            text: JSON.stringify({
                success: true,
                data: {
                    total: 100,
                    page: 1,
                    totalPages: 5,
                    tweets: [
                        {
                            id: 'pin1',
                            tweetId: '111',
                            isPinned: true,
                            text: 'Photo only',
                            mediaUrls: [{ url: 'https://pbs.twimg.com/media/photo.jpg', type: 'photo' }],
                        },
                        {
                            id: 'vid1',
                            tweetId: '1974107008459780491',
                            isPinned: false,
                            text: 'Sample Video',
                            likeCount: 677,
                            viewCount: 48398,
                            tweetCreatedAt: '2026-04-03T10:00:00Z',
                            author: { name: 'snow', userName: 'WSNBBHHHHH', profilePicture: 'https://pbs.twimg.com/profile_images/snow.jpg' },
                            mediaUrls: [
                                { url: 'https://video.twimg.com/ext_tw_video/1974106958828613635/pu/vid/avc1/480x270/low.mp4?tag=12', type: 'video', bitrate: 256000, duration: 18924 },
                                { url: 'https://video.twimg.com/ext_tw_video/1974106958828613635/pu/vid/avc1/1280x720/hd.mp4?tag=12', type: 'video', bitrate: 2176000, duration: 18924 },
                            ],
                            extendedEntities: {
                                media: [{
                                    media_url_https: 'https://pbs.twimg.com/ext_tw_video_thumb/1974106958828613635/pu/img/AZOokZ21PriHHmdR.jpg',
                                    video_info: {
                                        aspect_ratio: [16, 9],
                                        duration_millis: 18924,
                                        variants: [
                                            { url: 'https://video.twimg.com/ext_tw_video/1974106958828613635/pu/pl/a.m3u8', content_type: 'application/x-mpegURL', bitrate: 0 },
                                            { url: 'https://video.twimg.com/ext_tw_video/1974106958828613635/pu/vid/avc1/1280x720/hd.mp4?tag=12', content_type: 'video/mp4', bitrate: 2176000 },
                                        ],
                                    },
                                }],
                            },
                        },
                        {
                            id: 'vid2',
                            tweetId: '222',
                            isPinned: false,
                            text: 'Fallback extendedEntities only',
                            likeCount: 10,
                            viewCount: 200,
                            author: { name: 'ext', userName: 'ext_user' },
                            extendedEntities: {
                                media: [{
                                    media_url_https: 'https://pbs.twimg.com/thumb2.jpg',
                                    video_info: {
                                        duration_millis: 12000,
                                        variants: [
                                            { url: 'https://video.twimg.com/ext_tw_video/222/vid/avc1/640x360/low.mp4', content_type: 'video/mp4', bitrate: 500000 },
                                            { url: 'https://video.twimg.com/ext_tw_video/222/vid/avc1/1280x720/hi.mp4', content_type: 'video/mp4', bitrate: 2000000 },
                                        ],
                                    },
                                }],
                            },
                        },
                    ],
                },
            }),
            data: null,
        };
    });

    const adapter = new mod.XiaoHuangNiaoAdapter();
    const res = await adapter.fetchList({ sort: 'favorite' }, false);
    assert.equal(requests[0].url.includes('minDuration=1000'), true);
    assert.equal(requests[0].url.includes('order=likeCount'), true);
    assert.equal(res.posts.length, 2);
    assert.equal(res.posts[0].url.includes('1280x720/hd.mp4'), true);
    assert.equal(res.posts[0].previewUrl?.includes('480x270/low.mp4'), true);
    assert.equal(res.posts[0].variants?.length, 2);
    assert.equal(res.posts[0].authorAvatar, 'https://pbs.twimg.com/profile_images/snow.jpg');
    assert.equal(res.posts[0].publishedAt, '2026-04-03T10:00:00Z');
    assert.equal(Math.abs((res.posts[0].aspectRatio || 0) - 16 / 9) < 0.001, true);
    assert.equal(res.posts[0].thumbnail, 'https://pbs.twimg.com/ext_tw_video_thumb/1974106958828613635/pu/img/AZOokZ21PriHHmdR.jpg');
    assert.equal(res.posts[0].duration, 19);
    assert.equal(res.posts[1].url.includes('1280x720/hi.mp4'), true);
    assert.equal(res.posts[1].duration, 12);
    assert.equal(res.hasMore, true);
}

// ── 6. NextApiAdapter tests (twiidol empty-ranking fallback & random/recent) ──
{
    const { requests } = createTestEnv('https://www.twiidol.com', async (opts) => {
        if (opts.url.includes('metric=likes')) {
            return { status: 200, text: '', data: { ok: true, items: [], nextCursor: null } };
        }
        if (opts.url.includes('metric=downloads')) {
            return {
                status: 200,
                text: '',
                data: {
                    ok: true,
                    items: [{
                        tweetId: '2132467248199770437',
                        bestVideoUrl: 'https://video.twimg.com/amplify_video/2132467179891417088/vid/avc1/720x1280/5-YYMvAS1O2MWG4U.mp4?tag=29',
                        thumbnailUrl: 'https://pbs.twimg.com/amplify_video_thumb/2132467179891417088/img/wPqsQAzaJYyVyhA0.jpg',
                        count: 15,
                        userName: '2525youka2525',
                        userId: '123456789',
                        createdAt: '2026-04-04T01:02:03Z',
                    }],
                    nextCursor: '20',
                },
            };
        }
        if (opts.url.includes('/api/history?cursor=0&random=1')) {
            return {
                status: 200,
                text: '',
                data: {
                    ok: true,
                    items: [{
                        tweetId: '999',
                        bestVideoUrl: 'https://video.twimg.com/amplify_video/999/vid/avc1/720x1280/rand.mp4',
                        thumbnailUrl: 'https://pbs.twimg.com/rand.jpg',
                        userName: 'idol_rand',
                    }],
                    nextCursor: '20',
                },
            };
        }
        throw new Error(`Unexpected twiidol URL: ${opts.url}`);
    });

    const adapter = new mod.NextApiAdapter();
    assert.equal(adapter.getSiteKey('www.twiidol.com'), 'twiidol');
    assert.equal(adapter.getSiteKey('www.twikeep.com'), 'twikeep');
    const groups = adapter.getFilterGroups(false);
    assert.equal(groups[1].options[0].id, 'downloads', 'twiidol must default to downloads');

    const fallbackRes = await adapter.fetchList({ range: 'daily', sort: 'favorite', cursor: '0' }, false);
    assert.equal(requests.some((r) => r.url.includes('metric=downloads')), true);
    assert.equal(fallbackRes.posts.length, 1);
    assert.equal(fallbackRes.posts[0].tweet_account, '2525youka2525');
    assert.equal(fallbackRes.posts[0].authorId, '123456789');
    assert.equal(fallbackRes.posts[0].publishedAt, '2026-04-04T01:02:03Z');
    assert.equal(fallbackRes.posts[0].pv, 15, 'downloads metric should report count in pv rather than count*10');
    assert.equal(fallbackRes.posts[0].favorite, 0);

    const randomRes = await adapter.fetchList({ sort: 'random', cursor: '0' }, false);
    assert.equal(randomRes.posts.length, 1);
    assert.equal(randomRes.posts[0].pv, 0);
}

// ── 7. TwiigleAdapter tests ──────────────────────────────────────────────
{
    const { requests } = createTestEnv('https://twiigle.com', async (opts) => {
        return {
            status: 200,
            text: `
                <div class="art_li">
                    <div class="item_image">
                        <a href="https://twiigle.com/contents.html#contents=https://video.twimg.com/amplify_video/2121936168048840704/vid/avc1/1280x720/XhOBtiFgmSiZcEUZ.mp4?tag=29" data-id="987654">
                            <img src="https://pbs.twimg.com/amplify_video_thumb/2121936168048840704/img/3HprnlsvkBhHVJHX.jpg" />
                        </a>
                    </div>
                    <div class="item_ranking">No.1</div>
                    <div class="tw_icon"><a href="https://twitter.com/sljafdosuahb01"></a></div>
                </div>
                <div class="art_li">
                    <div class="item_image">
                        <a href="https://ad.example.com/no-video">
                            <img src="https://pbs.twimg.com/ad.jpg" />
                        </a>
                    </div>
                </div>
            `,
            data: '',
        };
    });

    const adapter = new mod.TwiigleAdapter();
    const res = await adapter.fetchList({ range: 'daily', category: '1w' }, false);
    assert.equal(requests[0].url.endsWith('/1w.html'), true, 'category must override default range=daily');
    assert.equal(res.posts.length, 1, 'cards without videoUrl must be skipped');
    assert.equal(res.posts[0].tweet_account, 'sljafdosuahb01');
    assert.equal(res.posts[0].url_cd, '987654');
}

// ── 8. JavtwiAdapter tests ───────────────────────────────────────────────
{
    const { requests } = createTestEnv('https://javtwi.com', async () => ({
        status: 200,
        text: `
            <span class="center_text_rank">No.1</span><br />
            <a class="center_contents" href="http://video.twimg.com/amplify_video/1937875887107842048/vid/avc1/1280x720/g0zuJuWjWKCeiGYc.mp4?">
                <img class="center_contents" src="http://pbs.twimg.com/amplify_video_thumb/1937875887107842048/img/DARn_ttmf4GFHpTk.jpg" />
            </a>
        `,
        data: '',
    }));

    const adapter = new mod.JavtwiAdapter();
    const res = await adapter.fetchList({ range: 'daily', category: 'best' }, false);
    assert.equal(requests[0].url.endsWith('/best.html'), true);
    assert.equal(res.posts.length, 1);
    assert.equal(res.posts[0].url, 'https://video.twimg.com/amplify_video/1937875887107842048/vid/avc1/1280x720/g0zuJuWjWKCeiGYc.mp4');
    assert.equal(res.posts[0].thumbnail, 'https://pbs.twimg.com/amplify_video_thumb/1937875887107842048/img/DARn_ttmf4GFHpTk.jpg');
    assert.equal(res.posts[0].title.startsWith('No.1 - '), true);

    // Live HTML places .center_text_rank AFTER each video anchor (not before)
    assert.equal(mod.Helper.normalizeVideoUrl('//video.twimg.com/proto_rel.mp4?'), 'https://video.twimg.com/proto_rel.mp4');
    createTestEnv('https://javtwi.com', async () => ({
        status: 200,
        text: `
            <a class="center_contents" href="http://video.twimg.com/amplify_video/111/vid/1280x720/a.mp4?">
                <img class="center_contents" src="http://pbs.twimg.com/a.jpg" />
            </a>
            <a class="center_post_plus" href="https://x.com"></a>
            <a class="center_post_minus" href="https://x.com"></a>
            <a class="center_search" href="https://google.com"></a>
            <span class="center_text_rank">No.1</span>
            <a class="center_contents" href="http://video.twimg.com/amplify_video/222/vid/1280x720/b.mp4?">
                <img class="center_contents" src="http://pbs.twimg.com/b.jpg" />
            </a>
            <span class="center_text_rank">No.2</span>
        `,
        data: '',
    }));
    const liveOrderRes = await adapter.fetchList({ category: 'top' }, false);
    assert.equal(liveOrderRes.posts.length, 2);
    assert.equal(liveOrderRes.posts[0].title.startsWith('No.1 - '), true);
    assert.equal(liveOrderRes.posts[1].title.startsWith('No.2 - '), true);
}

// ── 9. MonsnodeAdapter tests ─────────────────────────────────────────────
{
    createTestEnv('https://monsnode.com', async () => ({
        status: 200,
        text: `
            <div class="listn" id="101">
                <a href="/redirect.php?v=101">
                    <img src="https://pbs.twimg.com/thumb.jpg" alt="测试标题  https://t.co/abc123" />
                </a>
                <div class="user"><a href="https://x.com/mons_user">@mons_user</a></div>
            </div>
        `,
        data: '',
    }));
    const adapter = new mod.MonsnodeAdapter();
    const listRes = await adapter.fetchList({ range: '24h', sort: 'favorite' }, false);
    assert.equal(listRes.posts.length, 1);
    assert.equal(listRes.posts[0].title, '测试标题');

    const vidB64 = Buffer.from('https://video.twimg.com/amplify_video/2123320668234334208/vid/avc1/640x360/90Oh0uVhKZ-_DLtC.mp4?tag=29').toString('base64');
    const twB64 = Buffer.from('https://x.com/Blackshirtsex/status/2124989876659687780').toString('base64');
    const html = `<a href="https://monsnode.com/cdn-cgi/content?id=honeypot" aria-hidden="true"></a><script>var u = atob('${vidB64}'); var eu = atob('${twB64}');</script>`;

    const parsed = adapter.parseDetailHtml(html);
    assert.equal(parsed.tweetAccount, 'Blackshirtsex');
    assert.equal(parsed.originalUrl, 'https://x.com/Blackshirtsex/status/2124989876659687780');
    assert.equal(parsed.videoPath.includes('video.twimg.com'), true);
    assert.equal(await adapter.resolveVideoUrl(parsed.videoPath), parsed.videoPath);
    assert.equal(await adapter.resolveVideoUrl('https://monsnode.com/cdn-cgi/content?id=honeypot'), '');
    assert.equal(adapter.parseDetailHtml('<div>empty</div>').videoPath, '', 'Monsnode must never leak raw HTML as videoPath');
    assert.deepEqual(adapter.parseDetailHtml('<title>Just a moment...</title><script>var _cf_chl_opt={};</script>'), {});

    let monsAttempts = 0;
    createTestEnv('https://monsnode.com', async () => {
        monsAttempts++;
        if (monsAttempts === 1) return { status: 503, text: 'busy', data: '' };
        return { status: 200, text: html, data: '' };
    });
    const monsHtml = await adapter.fetchDetailHtml('101');
    assert.equal(monsAttempts, 2, 'Monsnode fetchDetailHtml must retry transient 503');
    assert.equal(adapter.parseDetailHtml(monsHtml).videoPath?.includes('video.twimg.com'), true);
}

// ── 10. XHotVideoAdapter tests ───────────────────────────────────────────
{
    const { requests } = createTestEnv('https://xhotvideo.com', async (opts) => {
        if (opts.url.includes('/video/pb95zujipycd-zwh')) {
            return {
                status: 200,
                text: `
                    <h1>Detail Heading</h1>
                    <video id="mainPlayer"><source src="http://video.twimg.com/clip.mp4"></video>
                    <a href="/videos/tag/anime">#anime</a>
                    <a href="/videos/tag/jk"># jk</a>
                    <a class="video-card" href="/video/rel001">
                        <span class="thumb"><img src="https://pbs.twimg.com/rel1.jpg" /><span class="duration">1:00</span></span>
                        <span class="card-title">Related Video 1</span>
                        <span class="card-meta"><span>2K 播放</span></span>
                    </a>
                `,
                data: '',
            };
        }
        return {
            status: 200,
            text: `
                <a class="video-card" href="/video/pb95zujipycd-zwh">
                    <span class="thumb">
                        <img src="https://pbs.twimg.com/ext_tw_video_thumb/1174339813216006144/pu/img/Qr9nyGQZ6-R1rN2e.jpg" />
                        <span class="duration">2:18</span>
                    </span>
                    <span class="card-title">pb95zujipycd-zwh</span>
                    <span class="card-meta"><span>36.1K 播放</span></span>
                </a>
            `,
            data: '',
        };
    });

    const adapter = new mod.XHotVideoAdapter();
    assert.equal(adapter.capabilities.similarVideos, true);
    const tagGroup = adapter.getFilterGroups(false).find(g => g.id === 'tag');
    assert.equal(tagGroup?.options.length, 17);

    const rTotal = await adapter.fetchList({ range: 'total', sort: 'views', duration: 'all', tag: 'all' }, false);
    assert.equal(requests[0].url.endsWith('/videos/period/total/page/1'), true);
    assert.equal(rTotal.posts[0].duration, 138);
    assert.equal(rTotal.posts[0].pv, 36100);

    await adapter.fetchList({ sort: 'new', duration: 'short' }, false);
    assert.equal(requests[1].url.endsWith('/videos/sort/new/duration/short/page/1'), true);

    await adapter.fetchList({ tag: 'anime' }, false);
    assert.equal(requests[2].url.endsWith('/videos/tag/anime/page/1'), true);

    const detailHtml = await adapter.fetchDetailHtml('pb95zujipycd-zwh');
    const parsed = adapter.parseDetailHtml(detailHtml);
    assert.equal(parsed.tweetAccount, undefined);
    assert.equal(parsed.videoPath, 'https://video.twimg.com/clip.mp4');
    assert.deepEqual(parsed.tags, ['anime', 'jk']);

    const reqCountBeforeSimilar = requests.length;
    const sim = await adapter.fetchSimilarVideos(rTotal.posts[0]);
    assert.equal(requests.length, reqCountBeforeSimilar, 'similarVideos must hit populated detail cache without extra request');
    assert.equal(sim.length, 1);
    assert.equal(sim[0].id, 'rel001');
    assert.deepEqual(adapter.parseDetailHtml('<title>Just a moment...</title><script>var _cf_chl_opt={};</script>'), {});
    assert.equal(
        adapter.parseDetailHtml('<script>const src="https:\\/\\/video.twimg.com\\/amplify_video\\/42\\/vid\\/720x1280\\/raw.mp4?tag=12\\u0026a=1";</script>').videoPath,
        'https://video.twimg.com/amplify_video/42/vid/720x1280/raw.mp4?tag=12&a=1'
    );

    let xhotAttempts = 0;
    createTestEnv('https://xhotvideo.com', async () => {
        xhotAttempts++;
        if (xhotAttempts === 1) return { status: 429, text: 'rate limited', data: '' };
        return { status: 200, text: '<h1>Recovered</h1><video><source src="https://video.twimg.com/ok.mp4"></video>', data: '' };
    });
    const xhotRetryHtml = await adapter.fetchDetailHtml('retry-xhot');
    assert.equal(xhotAttempts, 2, 'XHotVideo fetchDetailHtml must retry transient 429');
    assert.equal(adapter.parseDetailHtml(xhotRetryHtml).videoPath, 'https://video.twimg.com/ok.mp4');
}

// ── 11. PektinoAdapter & TwiHubAdapter tests ─────────────────────────────
{
    const { requests } = createTestEnv('https://pektino.com', async (opts) => {
        if (opts.url.includes('/zh-CN/movie/')) {
            return {
                status: 200,
                text: `<div class="comment"><div class="space-y-2"><div class="border-b"><span>2026-04-01</span><p>Nice clip</p></div></div></div>`,
                data: '',
            };
        }
        if (opts.url.includes('/api/media/') && opts.url.includes('/comments') && opts.method === 'POST') {
            return { status: 200, text: '', data: { ok: true } };
        }
        return {
            status: 200,
            text: '',
            data: {
                items: [
                    {
                        url_cd: 'pek_1',
                        url: 'https://video.twimg.com/pek1.mp4',
                        thumbnail: 'https://pbs.twimg.com/pek1.jpg',
                        tweet_account: 'pek_user',
                        favorite: 10,
                        pv: 100,
                        time: 30,
                        _count: { comments: 4 },
                        posted_at: '2026-04-05T00:00:00Z',
                    },
                ],
                currentPage: 1,
                lastPage: 1,
            },
        };
    });

    const pektino = new mod.PektinoAdapter();
    assert.equal(pektino.capabilities.comments, true);
    assert.equal(pektino.capabilities.animeChannel, true);
    assert.equal(pektino.getSiteKey(), 'pektino');
    const treasureRes = await pektino.fetchList({ range: 'treasure', duration: '300,900', sort: 'pv' }, false);
    assert.equal(requests[0].url.includes('range=treasure'), true);
    assert.equal(requests[0].url.includes('min_time=300'), true);
    assert.equal(requests[0].url.includes('max_time=900'), true);
    assert.equal(treasureRes.posts[0].commentCount, 4);
    assert.equal(treasureRes.posts[0].publishedAt, '2026-04-05T00:00:00Z');

    await pektino.fetchList({ range: 'random' }, false);
    assert.equal(requests[1].url.includes('range=random'), true);

    const comments = await pektino.fetchComments(treasureRes.posts[0]);
    assert.equal(comments.length, 1);
    assert.equal(comments[0].content, 'Nice clip');
    assert.equal(await pektino.postComment(treasureRes.posts[0], 'Hello'), true);

    const twihub = new mod.TwiHubAdapter();
    assert.equal(twihub.matches('twihub.net'), true);
    assert.equal(twihub.matches('twihub.link'), true);
    assert.equal(twihub.matches('www.twihub.link'), true);

    // TwiHub list normalization, retry, fallback parsers, mirror rewrite & resolveVideoUrl hardening
    let twihubDetailAttempts = 0;
    const twihubEnv = createTestEnv('https://twihub.link', async (opts) => {
        if (opts.url.includes('/api/v1/posts')) {
            return {
                status: 200,
                text: '',
                data: {
                    posts: [
                        {
                            postId: '1001',
                            thumbnailUrl: '//pbs.twimg.com/thumb1.jpg',
                            likesCount: 42,
                            viewsCount: 900,
                            firstVideoDuration: 12,
                        },
                        {
                            postId: '1002',
                            thumbnailUrl: 'https://pbs.twimg.com/thumb2.jpg',
                            videoUrl: 'https://video.twimg.com/direct.mp4',
                        },
                    ],
                    nextCursor: 'next',
                    hasMore: true,
                },
            };
        }
        if (opts.url.endsWith('/posts/1001')) {
            twihubDetailAttempts++;
            if (twihubDetailAttempts === 1) {
                return { status: 503, text: 'Service Unavailable', data: '' };
            }
            return {
                status: 200,
                text: `
                    <a id="video-link" href="/r/v/abc123">Watch</a>
                    <div id="author-handle"><span>@hub_author</span></div>
                    <div class="mt-4"><p class="text-gray-200">Hub Title</p></div>
                    <a href="https://x.com/hub_author/status/1001">X</a>
                `,
                data: '',
            };
        }
        if (opts.url.endsWith('/posts/cf-blocked')) {
            return {
                status: 200,
                text: '<title>Just a moment...</title><script>var _cf_chl_opt={};</script>',
                data: '',
            };
        }
        if (opts.method === 'HEAD' && opts.url === 'https://twihub.link/r/v/abc123') {
            return {
                status: 200,
                text: '',
                data: '',
                finalUrl: 'https://video.twimg.com/amplify_video/1001/vid/720x1280/clip.mp4',
            };
        }
        if (opts.method === 'HEAD' && opts.url === 'https://twihub.link/r/v/poisoned') {
            return {
                status: 200,
                text: '',
                data: '',
                finalUrl: 'https://twihub.link/?__cf_chl_rt_tk=trap',
            };
        }
        throw new Error(`Unexpected twihub URL: ${opts.method} ${opts.url}`);
    });

    const hubList = await twihub.fetchList({ range: '1d' }, false);
    assert.equal(hubList.posts[0].thumbnail, 'https://pbs.twimg.com/thumb1.jpg');
    assert.equal(hubList.posts[0].isDetailsLoaded, false);
    assert.equal(hubList.posts[1].url, 'https://video.twimg.com/direct.mp4');
    assert.equal(hubList.posts[1].isDetailsLoaded, true);

    const hubHtml = await twihub.fetchDetailHtml('1001');
    assert.equal(twihubDetailAttempts, 2, 'TwiHub fetchDetailHtml must retry transient 503');
    const hubParsed = twihub.parseDetailHtml(hubHtml);
    assert.equal(hubParsed.videoPath, 'https://twihub.link/r/v/abc123');
    assert.equal(hubParsed.tweetAccount, 'hub_author');
    assert.equal(hubParsed.title, 'Hub Title');
    assert.equal(hubParsed.originalUrl, 'https://x.com/hub_author/status/1001');

    await assert.rejects(() => twihub.fetchDetailHtml('cf-blocked'), /Cloudflare challenge/);
    assert.deepEqual(
        twihub.parseDetailHtml('<title>Just a moment...</title><script>var _cf_chl_opt={};</script>'),
        { title: '', tweetAccount: '', videoPath: '' }
    );

    // Fallback parsers & mirror origin rewrite
    assert.equal(
        twihub.parseDetailHtml('<a href="https://twihub.net/r/v/mir1">Mirror</a>').videoPath,
        'https://twihub.link/r/v/mir1'
    );
    assert.equal(
        twihub.parseDetailHtml('<video><source src="https://video.twimg.com/src.mp4" /></video>').videoPath,
        'https://video.twimg.com/src.mp4'
    );
    assert.equal(
        twihub.parseDetailHtml('<a href="https://twihub.link/cdn-cgi/content?id=trap"></a><script>var u="https:\\/\\/video.twimg.com\\/amplify_video\\/77\\/vid\\/720x1280\\/raw.mp4?tag=12\\u0026x=1";</script>').videoPath,
        'https://video.twimg.com/amplify_video/77/vid/720x1280/raw.mp4?tag=12&x=1'
    );

    // Direct media URL skips HTTP HEAD; /r/v/ probes with preferGm: true and rejects poisoned CF finalUrl
    const reqsBeforeDirect = twihubEnv.requests.length;
    assert.equal(
        await twihub.resolveVideoUrl('https://video.twimg.com/amplify_video/1001/vid/720x1280/fast.mp4'),
        'https://video.twimg.com/amplify_video/1001/vid/720x1280/fast.mp4'
    );
    assert.equal(twihubEnv.requests.length, reqsBeforeDirect, 'direct media URL must bypass HEAD request');

    assert.equal(
        await twihub.resolveVideoUrl('/r/v/abc123'),
        'https://video.twimg.com/amplify_video/1001/vid/720x1280/clip.mp4'
    );
    const headReq = twihubEnv.requests[twihubEnv.requests.length - 1];
    assert.equal(headReq.method, 'HEAD');
    assert.equal(headReq.preferGm, true);

    assert.equal(
        await twihub.resolveVideoUrl('/r/v/poisoned'),
        'https://twihub.link/r/v/poisoned',
        'poisoned __cf_chl finalUrl must fall back to clean same-origin /r/v/ URL'
    );
    assert.equal(await twihub.resolveVideoUrl('https://twihub.link/cdn-cgi/content?id=trap'), '');
}

// ── 11b. TwiXiveAdapter tests (CDN JSON + cache slicing + API/author fallback) ──
{
    let failCdn = false;
    const { requests } = createTestEnv('https://twixive.net', async (opts) => {
        if (opts.url === 'https://data.twixive.net/ranking/day-1.json') {
            if (failCdn) return { status: 500, text: 'CDN error', data: null };
            return {
                status: 200,
                text: '',
                data: {
                    kind: 'day',
                    items: [
                        {
                            video: {
                                id: '2135746819787526144',
                                postId: '2135746924582170804',
                                url: 'https://video.twimg.com/amplify_video/2135746819787526144/vid/avc1/720x1280/UkDxWDBNE_Gv9_oy.mp4?tag=29',
                                thumbnail: 'https://pbs.twimg.com/amplify_video_thumb/2135746819787526144/img/Se-u-zmeETljCmuX.jpg',
                                width: 720,
                                height: 1280,
                                createdAt: '2026-12-25 15:11:37',
                                author: {
                                    id: '1964705362147438592',
                                    username: 'fc45555519',
                                    name: '7桁の魔法',
                                    avatar: 'https://pbs.twimg.com/profile_images/1964710858204012544/_5FqDkgw_normal.jpg',
                                },
                            },
                            metrics: { downloads: 380, archives: 131, score: 4351.9 },
                        },
                        {
                            video: {
                                id: '2000000000000000002',
                                postId: '2000000000000000003',
                                url: 'https://video.twimg.com/amplify_video/2000000000000000002/vid/avc1/1280x720/clip2.mp4',
                                thumbnail: 'https://pbs.twimg.com/thumb2.jpg',
                                width: 1280,
                                height: 720,
                                createdAt: '2026-12-26 01:00:00',
                                author: { id: '2', username: 'user2', name: 'User Two' },
                            },
                            metrics: { downloads: 50, archives: 10 },
                        },
                        {
                            video: {
                                id: '2000000000000000004',
                                url: 'https://video.twimg.com/amplify_video/2000000000000000004/vid/avc1/640x640/clip3.mp4',
                                thumbnail: 'https://pbs.twimg.com/thumb3.jpg',
                            },
                        },
                        {
                            video: {
                                id: 'trap-item',
                                url: 'https://twixive.net/cdn-cgi/content?id=trap',
                            },
                        },
                    ],
                },
            };
        }
        if (opts.url === 'https://data.twixive.net/ranking/other/trend.json') {
            return {
                status: 200,
                text: '',
                data: {
                    kind: 'trend',
                    items: [
                        {
                            video: {
                                id: '3001',
                                postId: '3002',
                                url: 'https://video.twimg.com/amplify_video/3001/vid/avc1/720x1280/other.mp4',
                                thumbnail: 'https://pbs.twimg.com/other.jpg',
                                author: { username: 'global_user', name: 'Global' },
                            },
                            metrics: { downloads: 29, archives: 12 },
                        },
                    ],
                },
            };
        }
        if (opts.url.startsWith('https://twixive.net/api/rankings/video?')) {
            assert.equal(opts.preferGm, true, 'TwiXive API fallback must set preferGm: true');
            assert.equal(Boolean(opts.headers?.Referer?.includes('twixive.net')), true, 'TwiXive API fallback must send Referer');
            return {
                status: 200,
                text: '',
                data: {
                    kind: 'day',
                    items: [
                        {
                            video: {
                                id: '4001',
                                postId: '4002',
                                url: 'https://video.twimg.com/amplify_video/4001/vid/avc1/720x1280/fb.mp4',
                                thumbnail: 'https://pbs.twimg.com/fb.jpg',
                                author: { username: 'fallback_user' },
                            },
                            metrics: { downloads: 7, archives: 3 },
                        },
                    ],
                },
            };
        }
        if (opts.url.startsWith('https://twixive.net/api/users/fc45555519/videos?')) {
            assert.equal(opts.preferGm, true, 'TwiXive author videos must set preferGm: true');
            assert.equal(Boolean(opts.headers?.Referer?.includes('/user/fc45555519')), true, 'TwiXive author videos must send Referer');
            if (opts.url.includes('cursor=cur_2')) {
                return {
                    status: 200,
                    text: '',
                    data: {
                        user: { id: '1964705362147438592', username: 'fc45555519', name: '7桁の魔法' },
                        videos: [
                            {
                                id: '5002',
                                postId: '5003',
                                url: 'https://video.twimg.com/amplify_video/5002/vid/avc1/720x1280/a2.mp4',
                                thumbnail: 'https://pbs.twimg.com/a2.jpg',
                            },
                        ],
                        pageInfo: { hasNextPage: false, nextCursor: null },
                    },
                };
            }
            return {
                status: 200,
                text: '',
                data: {
                    user: { id: '1964705362147438592', username: 'fc45555519', name: '7桁の魔法' },
                    videos: [
                        {
                            id: '5001',
                            postId: '5000',
                            url: 'https://video.twimg.com/amplify_video/5001/vid/avc1/720x1280/a1.mp4',
                            thumbnail: 'https://pbs.twimg.com/a1.jpg',
                        },
                    ],
                    pageInfo: { hasNextPage: true, nextCursor: 'cur_2' },
                },
            };
        }
        throw new Error(`Unexpected twixive URL: ${opts.url}`);
    });

    const adapter = new mod.TwiXiveAdapter();
    assert.equal(adapter.matches('twixive.net'), true);
    assert.equal(adapter.matches('www.twixive.net'), true);
    assert.equal(adapter.getSiteKey(), 'twixive');
    assert.equal(adapter.capabilities.authorVideos, true);
    assert.equal(adapter.getFilterGroups(false).length, 2);

    const page1 = await adapter.fetchList({ range: '24h', category: 'JP', per_page: 2 }, false);
    assert.equal(page1.posts.length, 2);
    assert.equal(page1.hasMore, true);
    assert.equal(page1.nextCursor, '2');
    assert.equal(page1.posts[0].tweet_account, 'fc45555519');
    assert.equal(page1.posts[0].authorDisplayName, '7桁の魔法');
    assert.equal(page1.posts[0].authorId, '1964705362147438592');
    assert.equal(page1.posts[0].authorAvatar, 'https://pbs.twimg.com/profile_images/1964710858204012544/_5FqDkgw_normal.jpg');
    assert.equal(page1.posts[0].favorite, 131);
    assert.equal(page1.posts[0].pv, 380);
    assert.equal(Math.abs((page1.posts[0].aspectRatio || 0) - 720 / 1280) < 0.001, true);
    assert.equal(page1.posts[0].publishedAt, '2026-12-25 15:11:37');
    assert.equal(page1.posts[0].originalUrl, 'https://x.com/fc45555519/status/2135746924582170804');
    assert.equal(page1.posts[0].isDetailsLoaded, true);

    const reqCountBeforePage2 = requests.length;
    const page2 = await adapter.fetchList({ range: '24h', category: 'JP', cursor: page1.nextCursor, per_page: 2 }, false);
    assert.equal(requests.length, reqCountBeforePage2, 'page 2 must slice cached CDN list with 0 extra HTTP requests');
    assert.equal(page2.posts.length, 1, 'CF honeypot item must be skipped');
    assert.equal(page2.hasMore, false);
    assert.equal(page2.posts[0].originalUrl, 'https://twixive.net/video/2000000000000000004');

    const globalTrend = await adapter.fetchList({ range: 'trend', category: 'OTHER', per_page: 10 }, false);
    assert.equal(globalTrend.posts.length, 1);
    assert.equal(globalTrend.posts[0].tweet_account, 'global_user');

    // Fallback API when CDN fails (use uncached mode 'new' or fresh adapter instance)
    const fallbackAdapter = new mod.TwiXiveAdapter();
    failCdn = true;
    const fbRes = await fallbackAdapter.fetchList({ range: '24h', category: 'JP', per_page: 10 }, false);
    assert.equal(fbRes.posts.length, 1);
    assert.equal(fbRes.posts[0].tweet_account, 'fallback_user');
    assert.equal(fbRes.posts[0].favorite, 3);
    assert.equal(fbRes.posts[0].pv, 7);

    // Author feed + cursor pagination
    const authP1 = await adapter.fetchAuthorVideos('fc45555519');
    assert.equal(authP1.posts.length, 1);
    assert.equal(authP1.hasMore, true);
    assert.equal(authP1.nextCursor, 'cur_2');
    assert.equal(authP1.posts[0].tweet_account, 'fc45555519');
    const authP2 = await adapter.fetchAuthorVideos('fc45555519', authP1.nextCursor);
    assert.equal(authP2.posts.length, 1);
    assert.equal(authP2.hasMore, false);
}

// ── 12. PoolManager integration tests (extra params & loadDetails) ───────
{
    mod.AdapterManager.instance = undefined;
    const { runtime, requests } = createTestEnv('https://xhotvideo.com', async (opts) => {
        if (opts.url.includes('/videos/duration/short/page/1')) {
            return {
                status: 200,
                text: `<a class="video-card" href="/video/abc123"><span class="thumb"><img src="https://pbs.twimg.com/a.jpg" /><span class="duration">0:45</span></span><span class="card-title">abc123</span><span class="card-meta"><span>1K 播放</span></span></a>`,
                data: '',
            };
        }
        if (opts.url.endsWith('/video/abc123')) {
            return {
                status: 200,
                text: `<h1>Updated Title</h1><video id="mainPlayer"><source src="https://video.twimg.com/ext_tw_video/555/pu/vid/avc1/720x1280/ok.mp4" /></video><a href="/videos/tag/cosplay">#cosplay</a><a class="video-card" href="/video/sim789"><span class="thumb"><img src="https://pbs.twimg.com/s.jpg" /><span class="duration">0:30</span></span><span class="card-title">Sim</span><span class="card-meta"><span>500 播放</span></span></a>`,
                data: '',
            };
        }
        throw new Error(`Unexpected PoolManager URL: ${opts.url}`);
    });

    const pool = new mod.PoolManager(runtime);
    assert.equal(pool.getSiteKey(), 'xhotvideo');
    assert.equal(pool.getCapabilities().similarVideos, true);
    assert.equal(pool.getFilterGroups().length, 4);

    await pool.loadInitialData({ range: 'all', sort: 'views', duration: 'short', tag: 'all' });
    assert.equal(requests[0].url.endsWith('/videos/duration/short/page/1'), true, 'PoolManager must forward extra filter keys like duration');
    assert.equal(pool.getDataPool()[0].siteKey, 'xhotvideo');

    const item = {
        id: 'canonical_abc',
        url_cd: 'abc123',
        thumbnail: 'https://pbs.twimg.com/a.jpg',
        title: 'abc123',
        tweet_account: 'real_author',
        favorite: 0,
        pv: 0,
        duration: 0,
        url: '',
        isDetailsLoaded: false,
    };
    await pool.loadDetails(item);
    assert.equal(requests[1].url.endsWith('/video/abc123'), true, 'loadDetails must fetch using item.url_cd || item.id');
    assert.equal(item.tweet_account, 'real_author', 'unknown tweetAccount from parseDetailHtml must not clobber existing author');
    assert.equal(item.url, 'https://video.twimg.com/ext_tw_video/555/pu/vid/avc1/720x1280/ok.mp4');
    assert.deepEqual(item.tags, ['cosplay']);
    assert.equal(item.isDetailsLoaded, true);

    const sim = await pool.fetchSimilarVideos(item);
    assert.equal(sim.length, 1);
    assert.equal(sim[0].id, 'sim789');

    // Concurrent loadDetails coalescing + sentinel clearing + retry when video URL empty
    let detailHits = 0;
    let shouldResolve = false;
    mod.AdapterManager.instance = undefined;
    const { runtime: rt2 } = createTestEnv('https://xhotvideo.com', async (opts) => {
        if (opts.url.endsWith('/video/retry123')) {
            detailHits++;
            return {
                status: 200,
                text: shouldResolve
                    ? `<h1>Real Title</h1><video id="mainPlayer"><source src="https://video.twimg.com/ext_tw_video/777/pu/vid/avc1/720x1280/ok.mp4" /></video>`
                    : `<div>missing</div>`,
                data: '',
            };
        }
        return { status: 200, text: '', data: '' };
    });
    const pool2 = new mod.PoolManager(rt2);
    const pendingItem = {
        id: 'retry123',
        url_cd: 'retry123',
        thumbnail: 'https://pbs.twimg.com/r.jpg',
        title: 'Loading...',
        tweet_account: 'loading',
        favorite: 0,
        pv: 0,
        duration: 0,
        url: '',
        isDetailsLoaded: false,
    };
    await Promise.all([pool2.loadDetails(pendingItem), pool2.loadDetails(pendingItem)]);
    assert.equal(detailHits, 1, 'concurrent loadDetails calls must coalesce into one request');
    assert.equal(pendingItem.tweet_account, 'unknown', 'loading sentinel must be replaced when detail parse returns nothing');
    assert.equal(pendingItem.title, 'retry123', 'Loading... title must fall back cleanly');
    assert.equal(pendingItem.isDetailsLoaded, false, 'empty video URL must not permanently lock isDetailsLoaded');

    shouldResolve = true;
    await pool2.loadDetails(pendingItem);
    assert.equal(detailHits, 2, 'failed detail load with empty URL must allow subsequent retry');
    assert.equal(pendingItem.title, 'Real Title');
    assert.equal(pendingItem.url, 'https://video.twimg.com/ext_tw_video/777/pu/vid/avc1/720x1280/ok.mp4');
    assert.equal(pendingItem.isDetailsLoaded, true);
    assert.equal(pool2.supportsLazyDetails(), true);

    // force: true re-fetches even when already loaded; sequential prefetch backs off after first failure
    const prevHits = detailHits;
    await pool2.loadDetails(pendingItem, { force: true });
    assert.equal(detailHits, prevHits + 1, 'loadDetails({ force: true }) must re-fetch resolved lazy item');

    let prefetchHits = 0;
    mod.AdapterManager.instance = undefined;
    const { runtime: rt3 } = createTestEnv('https://xhotvideo.com', async () => {
        prefetchHits++;
        return { status: 200, text: '<div>no video</div>', data: '' };
    });
    const pool3 = new mod.PoolManager(rt3);
    pool3.setCustomDataPool([
        { id: 'c0', url_cd: 'c0', thumbnail: '', title: '0', tweet_account: 'a', favorite: 0, pv: 0, duration: 0, url: 'https://video.twimg.com/0.mp4', isDetailsLoaded: true },
        { id: 'c1', url_cd: 'c1', thumbnail: '', title: '1', tweet_account: 'a', favorite: 0, pv: 0, duration: 0, url: '', isDetailsLoaded: false },
        { id: 'c2', url_cd: 'c2', thumbnail: '', title: '2', tweet_account: 'a', favorite: 0, pv: 0, duration: 0, url: '', isDetailsLoaded: false },
    ]);
    await pool3.startPrefetching(0, 2, 10);
    assert.equal(prefetchHits, 1, 'sequential startPrefetching must abort and back off after first empty resolution');
    await pool3.startPrefetching(0, 2, 10);
    assert.equal(prefetchHits, 1, 'active backoff window must suppress immediate follow-up prefetch');

    mod.AdapterManager.instance = undefined;
    const { runtime: rtDirect } = createTestEnv('https://javtwi.com', async () => ({ status: 200, text: '', data: '' }));
    const poolDirect = new mod.PoolManager(rtDirect);
    assert.equal(poolDirect.supportsLazyDetails(), false, 'direct-URL adapter must report supportsLazyDetails() === false');
}

// ── 13. SiteRegistry, AdapterManager & architectural boundary checks ─────
{
    const {
        SITE_REGISTRY,
        resolveSiteByHostname,
        resolveSiteKey,
        normalizeBookmarkSiteKey,
    } = mod.SiteRegistry;

    assert.equal(SITE_REGISTRY.length, 13);
    assert.equal(resolveSiteKey('truvaze.com'), 'pektino');
    assert.equal(resolveSiteKey('twihub.net'), 'twihub');
    assert.equal(resolveSiteKey('twixive.net'), 'twixive');
    assert.equal(resolveSiteByHostname('www.twixive.net')?.key, 'twixive');
    assert.equal(resolveSiteByHostname('www.twidouga.net')?.key, 'twidouga');
    assert.equal(resolveSiteKey('unknown.example'), 'pektino');
    assert.equal(normalizeBookmarkSiteKey('uraakatimes'), 'uraaka-times');
    assert.equal(normalizeBookmarkSiteKey('PEKTINO'), 'pektino');

    mod.AdapterManager.instance = undefined;
    createTestEnv('https://truvaze.com', async () => ({ status: 200, text: '', data: {} }));
    const pekMgr = mod.AdapterManager.getInstance();
    assert.equal(pekMgr.getActiveSiteKey(), 'pektino');
    assert.deepEqual(pekMgr.getActiveCapabilities(), {
        comments: true,
        authorVideos: false,
        similarVideos: false,
        animeChannel: true,
    });

    mod.AdapterManager.instance = undefined;
    createTestEnv('https://www.twiidol.com', async () => ({ status: 200, text: '', data: {} }));
    assert.equal(mod.AdapterManager.getInstance().getActiveSiteKey(), 'twiidol');

    // Architectural boundary checks: src/player and src/ui must not bypass PoolManager
    for (const dir of ['src/player', 'src/ui']) {
        const absDir = path.join(ROOT_DIR, dir);
        const files = fs.readdirSync(absDir).filter(f => f.endsWith('.ts'));
        for (const file of files) {
            const content = fs.readFileSync(path.join(absDir, file), 'utf8');
            assert.equal(/AdapterManager/.test(content), false, `${dir}/${file} must not reference AdapterManager`);
            assert.equal(/CommentService/.test(content), false, `${dir}/${file} must not import CommentService`);
            assert.equal(/_count\??\.comments/.test(content), false, `${dir}/${file} must not read raw _count.comments`);
        }
    }
}

console.log('   ✅ adapters.test.mjs passed (all 12 adapters + Helper + PoolManager + SiteRegistry + boundaries)');
