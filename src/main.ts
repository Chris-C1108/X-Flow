import { Sandbox } from './ui/Sandbox';
import { initI18n, t } from './utils/i18n';
import { escapeHtml } from './utils/Format';
import { perfMark } from './utils/Perf';

/**
 * X-Flow 页面接管 — 三层防御策略
 *
 * 核心问题: @run-at document-start 并非绝对保证在所有 inline 脚本之前执行。
 * 在缓存命中的快速加载场景下，React inline 脚本可能已经开始执行，
 * 产生的 zombie 代码（定时器、微任务、事件监听）会在 document.open()
 * 之后继续运行，触发 Hydration Error #418，进而通过 location.replace()
 * 或 location.reload() 导航离开，使 X-Flow UI 无法注入。
 *
 * 解决策略:
 *   Layer 1 — Pre-emptive: 在 document.open() 前冻结所有导航和异步 API
 *   Layer 2 — Nuclear: document.open() + CSP 中止解析器并重写文档
 *   Layer 3 — Verification: document.close() 后恢复必要 API + 选择性错误处理
 */

// ── 防重入守卫（document.open 后浏览器可能重新注入脚本）──────────
const _clearEarlyBootArtifacts = () => {
    document.getElementById('xflow-preboot-banner-style')?.remove();
    document.getElementById('xflow-preboot-veil-style')?.remove();
};

const _CF_CHALLENGE_SELECTOR =
    '#challenge-form,#cf-challenge-running,#challenge-running,#challenge-stage,#turnstile-wrapper,.cf-browser-verification,input[name="cf_chl_tk"],form[action*="__cf_chl_"],script[src*="/cdn-cgi/challenge-platform/"],script[src*="challenges.cloudflare.com/turnstile"]';

const _isCloudflareChallenge = (): boolean => {
    const title = String(document.title || '').trim();
    return Boolean(
        (window as any)._cf_chl_opt ||
        title === 'Just a moment...' ||
        title === '请稍候...' ||
        title === 'Attention Required! | Cloudflare' ||
        title === 'Checking your browser...' ||
        (typeof document.querySelector === 'function' && document.querySelector(_CF_CHALLENGE_SELECTOR))
    );
};

const _appRoot = document.getElementById('xflow-app-root');
const _appHealthy = !!_appRoot?.querySelector('.app-layout') && _appRoot?.dataset.xflowState === 'ready';
const _hasInitFlag = !!(window as any).__XFLOW_INIT__;
const _isBooting = _hasInitFlag && (_appRoot?.dataset.xflowState === 'booting' || !!document.getElementById('xflow-splash'));

if (_hasInitFlag && (_appHealthy || _isBooting)) {
    if (_appHealthy) {
        // 已经是可用实例：仅清理早期 loading 覆盖层，避免误卡住
        _clearEarlyBootArtifacts();
        console.info('X-Flow: duplicate bootstrap detected, app already healthy');
    } else {
        console.info('X-Flow: duplicate bootstrap detected while booting, skipping');
    }
} else {
    const _isXiaoHuangNiao = window.location.hostname.includes('xiaohuangniao.me');
    if (_isXiaoHuangNiao) {
        console.info('X-Flow: Running on xiaohuangniao.me, aborting takeover.');
        _clearEarlyBootArtifacts();
        const root = document.documentElement;
        if (root) {
            root.style.background = '';
            root.style.overflow = '';
        }
        throw new Error('X-Flow: Aborted on xiaohuangniao.me');
    }

    if (_isCloudflareChallenge()) {
        console.warn('X-Flow: Cloudflare challenge page detected, aborting takeover.');
        _clearEarlyBootArtifacts();
        const root = document.documentElement;
        if (root) {
            root.style.background = '';
            root.style.overflow = '';
        }
        throw new Error('X-Flow: Aborted due to Cloudflare challenge');
    }

    // 重复注入但实例不健康时，允许强制重启（而不是直接跳过导致永久 loading）
    (window as any).__XFLOW_INIT__ = true;

// ── iframe 守卫 ─────────────────────────────────────────────
if (window.self !== window.top) throw new Error('X-Flow: abort in iframe');

// ── 极早期遮罩：在 document.open() 前先盖住当前文档，尽量压住源站闪屏 ──
try {
    const root = document.documentElement;
    if (root && !document.getElementById('xflow-preboot-veil-style')) {
        root.style.background = '#000';
        root.style.overflow = 'hidden';

        const veilStyle = document.createElement('style');
        veilStyle.id = 'xflow-preboot-veil-style';
        veilStyle.textContent = 'html,body{background:#000!important;}html::before{content:"";position:fixed;inset:0;z-index:2147483647;background:#000;pointer-events:none;}';
        (document.head || root).appendChild(veilStyle);
    }
} catch (_) {}

// ═══════════════════════════════════════════════════════════════
// Layer 1: Pre-emptive 防御 — 在 document.open() 之前执行
// 目标: 让 React/Next.js zombie 代码无法产生任何导航副作用
// ═══════════════════════════════════════════════════════════════

// 1a. 全局错误抑制: 阻止 React #418 错误触发框架级错误恢复逻辑
//     React 内部使用 try-catch 但某些路径依赖 window.onerror 传播
try { window.onerror = () => true; } catch (_) {}
window.addEventListener('unhandledrejection', (e) => { e.preventDefault(); });
window.addEventListener('error', (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
}, true);

// 1b. 冻结导航 API: 阻止 React "Falling back to browser navigation"
//     location.href setter 不可覆写（Web 安全铁律），
//     但 location.replace / assign / reload 可以覆写
try { window.location.replace = (() => {}) as any; } catch (_) {}
try { window.location.assign = (() => {}) as any; } catch (_) {}
try { window.location.reload = (() => {}) as any; } catch (_) {}
try { window.history.pushState = (() => {}) as any; } catch (_) {}
try { window.history.replaceState = (() => {}) as any; } catch (_) {}
try {
    (window as any).__XFLOW_ORIG_OPEN__ = typeof window.open === 'function' ? window.open.bind(window) : null;
} catch (_) {}
try { window.open = () => null; } catch (_) {}

// 1c. 桌面端不可在 document.open() 前调用 window.stop()：
//     HTML Standard §8.4.3 规定 loading 阶段调用 window.stop() 会永久置位 active_parser_was_aborted，
//     导致后续 document.open() / document.write() 静默失效；移动端则会在 Layer 2 内部调用 window.stop()。

// 1d. 清除所有定时器: 杀死 React inline script 注册的异步任务（限制步长防 Safari 大数 timer ID 卡死）
const _noop = () => {};
try {
    const _sentinelTimerId = window.setTimeout(_noop, 0);
    if (typeof _sentinelTimerId === 'number' && _sentinelTimerId > 0) {
        const _startId = Math.max(1, _sentinelTimerId - 500);
        for (let i = _startId; i < _sentinelTimerId; i++) {
            window.clearTimeout(i);
            window.clearInterval(i);
        }
        window.clearTimeout(_sentinelTimerId);
    }
} catch (_) {}

// 1e. 冻结 requestAnimationFrame: 阻止 React 渲染循环
const _origRAF = typeof window.requestAnimationFrame === 'function' ? window.requestAnimationFrame.bind(window) : null;
try { window.requestAnimationFrame = () => 0; } catch (_) {}

// ── 冻结 origin（document.open 后 location 仍可用，但保险起见提前捕获）──
(window as any).__XFLOW_ORIGIN__ = window.location.origin;
(window as any).__XFLOW_IS_ANIME__ = window.location.hostname.includes('anime');

// ═══════════════════════════════════════════════════════════════
// Layer 2: Cleansing & Rewrite
// On desktop: Use document.open() + document.write() + document.close() to abort parser and wipe document.
// On mobile: document.open() clears active URL and forces address bar to about:blank.
//            So we use window.stop() + document.documentElement.innerHTML replacement instead.
// ═══════════════════════════════════════════════════════════════
const _isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || 
                  (typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 0);

initI18n();
perfMark('xf:early-boot');

const _htmlContent = [
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">',
    '<meta name="theme-color" content="#000000">',
    '<meta name="referrer" content="no-referrer">',
    // ── P0: CSP 防御 — 浏览器层面阻止第三方脚本和 iframe ──
    '<meta http-equiv="Content-Security-Policy" content="' +
        "default-src 'self' 'unsafe-inline' data: blob:; " +
        "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
        "frame-src 'none'; " +
        `connect-src 'self' ${window.location.origin} https://video.twimg.com https://pbs.twimg.com https://x.com https://twitter.com https://raw.githubusercontent.com https://fonts.googleapis.com https://fonts.gstatic.com; ` +
        `img-src 'self' ${window.location.origin} https: data: blob:; ` +
        `media-src 'self' ${window.location.origin} https: blob:; ` +
        `style-src 'self' 'unsafe-inline' ${window.location.origin} https://fonts.googleapis.com; ` +
        "font-src 'self' https://fonts.gstatic.com; " +
        "object-src 'none'; " +
        `base-uri 'self' ${window.location.origin};` +
    '">',
    '<title>X-Flow</title>',
    '<style id="xflow-boot-style">',
        'html,body,body.xf-boot-body{margin:0;overflow:hidden;width:100dvw;height:100dvh;background:#000;}',
        '#xflow-app-root{width:100%;height:100%;background:var(--bg-base,#0D0D12);color:var(--text-100,#fff);overflow:hidden;position:relative;}',
        '#xflow-splash{position:fixed;inset:0;z-index:2147483647;background:linear-gradient(160deg,#0D0D12 0%,#131320 40%,#0D0D12 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:-apple-system,BlinkMacSystemFont,sans-serif;color:#fff;transition:opacity 0.6s cubic-bezier(0.16,1,0.3,1),transform 0.6s cubic-bezier(0.16,1,0.3,1);will-change:opacity,transform;}',
        '.xf-splash-orb{position:absolute;width:260px;height:260px;border-radius:50%;background:radial-gradient(circle,rgba(130,80,255,0.15) 0%,transparent 70%);filter:blur(60px);pointer-events:none;animation:xf-glow 3s ease-in-out infinite alternate;}',
        '.xf-splash-logo{position:relative;filter:drop-shadow(0 0 24px rgba(130,80,255,0.4));animation:xf-float 2.5s ease-in-out infinite;}',
        '.xf-splash-brand{margin-top:24px;font-size:28px;font-weight:800;letter-spacing:2px;background:linear-gradient(135deg,#fff 0%,rgba(255,255,255,0.6) 100%);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;}',
        '.xf-splash-tagline{margin-top:8px;font-size:12px;letter-spacing:4px;color:rgba(255,255,255,0.35);text-transform:uppercase;}',
        '#xflow-splash-status{margin-top:40px;font-size:13px;color:rgba(255,255,255,0.5);letter-spacing:1px;}',
        '.xf-splash-track{margin-top:16px;width:180px;height:2px;background:rgba(255,255,255,0.08);border-radius:2px;overflow:hidden;}',
        '#xflow-splash-bar{width:0%;height:100%;border-radius:2px;background:linear-gradient(90deg,#00F0FF,#8B5CF6,#FF1053);transition:width 0.4s cubic-bezier(0.16,1,0.3,1);}',
        '@keyframes xf-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}',
        '@keyframes xf-glow{0%{opacity:0.6;transform:scale(0.9)}100%{opacity:1;transform:scale(1.1)}}',
    '</style>',
    '</head>',
    '<body class="xf-boot-body">',
    '<div id="xflow-app-root"></div>',
    // ── Splash Screen — 纯遮罩，隐藏源站闪白 ──
    '<div id="xflow-splash">',
        '<div class="xf-splash-orb"></div>',
        '<svg class="xf-splash-logo" viewBox="0 0 24 24" width="56" height="56" fill="url(#splash-grad)">',
            '<defs><linearGradient id="splash-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#00F0FF"/><stop offset="100%" stop-color="#FF1053"/></linearGradient></defs>',
            '<path d="M12 2L2 22h20L12 2zm0 6l6 12H6l6-12z"/>',
        '</svg>',
        '<div class="xf-splash-brand">X-FLOW</div>',
        `<div class="xf-splash-tagline">${escapeHtml(t('splashTagline'))}</div>`,
        `<div id="xflow-splash-status">${escapeHtml(t('splashInit'))}</div>`,
        '<div class="xf-splash-track">',
            '<div id="xflow-splash-bar"></div>',
        '</div>',
    '</div>',
    '</body>'
].join('');

const _writeCleanInnerHtml = () => {
    const rootEl = document.documentElement;
    if (!rootEl) return false;
    if (document.readyState !== 'complete') {
        try { window.stop(); } catch (_) {}
    }
    rootEl.innerHTML = _htmlContent;
    return true;
};

const _applyCleanSlate = (onReady: () => void) => {
    if (_isMobile) {
        if (_writeCleanInnerHtml()) {
            onReady();
            return;
        }

        let applied = false;
        let docObserver: MutationObserver | null = null;
        let pollTimer: ReturnType<typeof setInterval> | null = null;
        let stopPollTimer: ReturnType<typeof setTimeout> | null = null;
        const cleanupWaiters = () => {
            docObserver?.disconnect();
            docObserver = null;
            if (pollTimer !== null) {
                clearInterval(pollTimer);
                pollTimer = null;
            }
            if (stopPollTimer !== null) {
                clearTimeout(stopPollTimer);
                stopPollTimer = null;
            }
        };
        const applyOnce = () => {
            if (applied) return false;
            if (_writeCleanInnerHtml()) {
                applied = true;
                cleanupWaiters();
                onReady();
                return true;
            }
            return false;
        };
        try {
            docObserver = new MutationObserver(() => {
                applyOnce();
            });
            docObserver.observe(document, { childList: true });
        } catch (_) {}
        try {
            pollTimer = setInterval(() => {
                applyOnce();
            }, 20);
            stopPollTimer = setTimeout(() => {
                if (pollTimer !== null) {
                    clearInterval(pollTimer);
                    pollTimer = null;
                }
            }, 3000);
        } catch (_) {}
        try {
            window.addEventListener('DOMContentLoaded', () => {
                applyOnce();
            }, { once: true });
        } catch (_) {}
        return;
    }

    try {
        document.open();
        document.write('<!DOCTYPE html><html lang="zh-CN">' + _htmlContent + '</html>');
        document.close();
    } catch (_) {}

    if (!document.getElementById('xflow-app-root')) {
        _writeCleanInnerHtml();
    }
    onReady();
};

// ═══════════════════════════════════════════════════════════════
// Layer 3: Post-write 恢复与验证
// ═══════════════════════════════════════════════════════════════

// 3a. 恢复 requestAnimationFrame（X-Flow 自身动画需要）
try { if (_origRAF) window.requestAnimationFrame = _origRAF; } catch (_) {}

// 3b. 选择性错误处理 — 只抑制 React zombie 代码的错误，放行 X-Flow 自身错误
try {
    window.onerror = (msg) => {
        if (typeof msg === 'string' &&
            (msg.includes('React') || msg.includes('#418') ||
             msg.includes('hydrat') || msg.includes('Minified') ||
             msg.includes('__next') || msg.includes('NEXT'))) {
            return true; // 吞掉 React/Next.js 错误
        }
        return false; // 放行 X-Flow 错误
    };
} catch (_) {}

// ── iframe 提权防御：阻止任何 iframe 修改 top.location ─────────
try {
    const _origCreate = document.createElement.bind(document);
    document.createElement = function(tag: string, options?: ElementCreationOptions) {
        const el = _origCreate(tag, options);
        if (String(tag).toLowerCase() === 'iframe') {
            el.setAttribute('sandbox', 'allow-scripts allow-same-origin');
        }
        return el;
    };
} catch (_) {}

// MutationObserver 兜底：捕获任何绕过 createElement 的 iframe 注入
try {
    const _observeTarget = document.documentElement || document;
    new MutationObserver((mutations) => {
        // ⚠️ 严防 React Hydration 删除 meta[name="referrer"]
        if (!document.querySelector('meta[name="referrer"]')) {
            const mr = document.createElement('meta');
            mr.name = 'referrer';
            mr.content = 'no-referrer';
            if (document.head) document.head.appendChild(mr);
        }

        for (const m of mutations) {
            for (const node of m.addedNodes) {
                if ((node as HTMLElement).tagName === 'IFRAME') {
                    const iframe = node as HTMLIFrameElement;
                    if (!iframe.hasAttribute('sandbox') ||
                        iframe.getAttribute('sandbox')!.includes('allow-top-navigation')) {
                        iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin');
                    }
                }
            }
        }
    }).observe(_observeTarget, { childList: true, subtree: true });
} catch (_) {}

// ── 启动应用 ──────────────────────────────────────────────────
console.log('X-Flow v6 Pro: 3-layer defense active — clean slate');

const _removeSplash = () => {
    document.getElementById('xflow-splash')?.remove();
};

let _xflowInitStartedAt = Date.now();

const _bootSandbox = (instance: Sandbox) => {
    _xflowInitStartedAt = Date.now();
    initI18n();

    void instance.initialize()
        .then(() => {
            window.dispatchEvent(new Event('xflow:booted'));
            _clearEarlyBootArtifacts();
        })
        .catch((error) => {
            console.error('X-Flow: fatal init error', error);
            const appRoot = document.getElementById('xflow-app-root');
            if (appRoot) appRoot.dataset.xflowState = 'failed';
            _removeSplash();
            _clearEarlyBootArtifacts();
        });
};

_applyCleanSlate(() => {
    _bootSandbox(Sandbox.getInstance());
});

// ── Layer 4: Fallback re-injection ──────────────────────────
// document.open/write/close 可能在某些浏览器场景下失败（back-forward cache、
// prerender、late parser re-assertion）。定时验证 appRoot 是否仍存在，
// 如果原始站点内容接管了 DOM，则重新清洗并注入。
const _verifyAndRecover = () => {
    const appRoot = document.getElementById('xflow-app-root');
    const hasAppStyle = !!document.querySelector('style[data-xflow-app="1"]');
    const splash = document.getElementById('xflow-splash');
    if (splash) {
        const splashAge = Date.now() - _xflowInitStartedAt;
        if (appRoot?.dataset.xflowState === 'booting' && splashAge < 4000) return;

        console.warn('X-Flow: splash stuck beyond boot window — force removing');
        splash.remove();
    }

    const shellReady = !!appRoot?.querySelector('.app-layout') && !!appRoot?.querySelector('#main-scroll');
    if (shellReady && appRoot?.dataset.xflowState === 'ready' && hasAppStyle) {
        if (document.body) {
            const allowedIds = new Set(['xflow-app-root', 'xflow-splash', 'xflow-net-banner']);
            Array.from(document.body.children).forEach((child) => {
                const tag = child.tagName?.toLowerCase();
                if (
                    !allowedIds.has(child.id) &&
                    tag !== 'xflow-confirm-dialog' &&
                    !child.classList?.contains('xflow-confirm-overlay')
                ) {
                    child.remove();
                }
            });
        }
        return;
    }

    console.warn(`X-Flow: app shell unhealthy (state=${appRoot?.dataset.xflowState ?? 'missing'}, style=${hasAppStyle}) — re-injecting!`);

    // 强制清洗 body
    let body = document.body;
    if (!body && document.documentElement) {
        body = document.createElement('body');
        document.documentElement.appendChild(body);
    }
    if (body) {
        body.innerHTML = '';
        body.classList.add('xf-boot-body');
    }

    // 重建 appRoot（由 01_core.css #xflow-app-root 控制 fixed 布局，避免 inline cssText 覆盖）
    const newRoot = document.createElement('div');
    newRoot.id = 'xflow-app-root';
    newRoot.dataset.xflowState = 'recovering';
    body?.appendChild(newRoot);

    const headTarget = document.head || document.documentElement;

    // 重新注入 theme-color
    if (headTarget && !document.querySelector('meta[name="theme-color"]')) {
        const mt = document.createElement('meta');
        mt.name = 'theme-color';
        mt.content = '#000000';
        headTarget.appendChild(mt);
    }

    // 重新注入 meta referrer
    if (headTarget && !document.querySelector('meta[name="referrer"]')) {
        const mr = document.createElement('meta');
        mr.name = 'referrer';
        mr.content = 'no-referrer';
        headTarget.appendChild(mr);
    }

    // 重新注入 CSP（如果 head 被篡改）
    if (headTarget && !document.querySelector('meta[http-equiv="Content-Security-Policy"]')) {
        const csp = document.createElement('meta');
        csp.httpEquiv = 'Content-Security-Policy';
        csp.content = "default-src 'self' 'unsafe-inline' data: blob:; " +
            "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
            "frame-src 'none'; " +
            `connect-src 'self' ${window.location.origin} https://video.twimg.com https://pbs.twimg.com https://x.com https://twitter.com https://raw.githubusercontent.com https://fonts.googleapis.com https://fonts.gstatic.com; ` +
            `img-src 'self' ${window.location.origin} https: data: blob:; ` +
            `media-src 'self' ${window.location.origin} https: blob:; ` +
            `style-src 'self' 'unsafe-inline' ${window.location.origin} https://fonts.googleapis.com; ` +
            "font-src 'self' https://fonts.gstatic.com; " +
            `object-src 'none'; base-uri 'self' ${window.location.origin};`;
        headTarget.appendChild(csp);
    }

    // 重新初始化 Sandbox（单例会跳过，需要重置）
    (Sandbox as any)._instance = null;
    const freshSandbox = Sandbox.getInstance();
    _bootSandbox(freshSandbox);
};

if (_isMobile) {
    window.addEventListener('DOMContentLoaded', _verifyAndRecover, { once: true });
    window.addEventListener('load', _verifyAndRecover, { once: true });
    setTimeout(_verifyAndRecover, 1500);
}

// 延迟验证：3s 和 6s（覆盖启动失败与 splash 卡死的窗口）
setTimeout(_verifyAndRecover, 3000);
setTimeout(_verifyAndRecover, 6000);

// ── 10 秒后完全恢复错误处理 ──
// React zombie 代码超过此时间应已全部死亡（定时器已清、rAF 已冻结过）
setTimeout(() => {
    try { window.onerror = null; } catch (_) {}
}, 10000);
}
