import { Layout } from './Layout';
import { log } from '../utils/Logger';
import { escapeHtml } from '../utils/Format';
import { t } from '../utils/i18n';
import { perfMark, perfMeasure } from '../utils/Perf';
import appCssText from '../styles/index.css?inline';

/**
 * Sandbox — document.open() 模式
 *
 * main.ts 已通过 document.open()/write()/close() 重写了整个文档。
 * document.body 和 #xflow-app-root 已存在。
 *
 * 职责：
 *   1. 注入 CSS + 字体
 *   2. 固定时长 Splash 遮罩（掩盖源站闪白）
 *   3. 后台网络检测 → 失败时在主界面顶部弹出 Banner
 *   4. 启动 Layout
 */
export class Sandbox {
    private static _instance: Sandbox;
    private appRoot: HTMLElement | null = null;

    /** 网络探测超时 */
    private static readonly PROBE_TIMEOUT = 4000;

    private constructor() { }

    public static getInstance() {
        if (!Sandbox._instance) {
            Sandbox._instance = new Sandbox();
        }
        return Sandbox._instance;
    }

    private async unregisterHostServiceWorkers(): Promise<void> {
        if (typeof navigator === 'undefined' || !navigator.serviceWorker) return;
        try {
            const registrations = await navigator.serviceWorker.getRegistrations();
            for (const reg of registrations) {
                const success = await reg.unregister();
                if (success) {
                    log('Sandbox: Unregistered host Service Worker successfully');
                }
            }
        } catch (err) {
            console.warn('X-Flow: Failed to clean host Service Workers', err);
        }
    }

    public async initialize() {
        if (this.appRoot) return;

        // ── 异步注销 host Service Worker（不阻塞首屏 CSS 注入与 Layout 初始化）──
        void this.unregisterHostServiceWorkers();

        try {
            // iOS Safari: document.baseURI null → Vite URL 构造崩溃
            try {
                const OriginalURL = window.URL;
                window.URL = new Proxy(OriginalURL, {
                    // @ts-ignore
                    construct(target, args) {
                        if (args.length > 1 && (args[1] === null || args[1] === undefined)) {
                            return new target(args[0]);
                        }
                        // @ts-ignore
                        return new target(...args);
                    }
                });
            } catch (_) {}

            const styleTarget = document.head || document.documentElement;
            if (styleTarget && !document.querySelector('meta[name="referrer"]')) {
                const mr = document.createElement('meta');
                mr.name = 'referrer';
                mr.content = 'no-referrer';
                styleTarget.appendChild(mr);
            }

            // 注入应用 CSS（去重后写入）
            document.querySelectorAll('style[data-xflow-app="1"]').forEach((el) => el.remove());
            const style = document.createElement('style');
            style.setAttribute('data-xflow-app', '1');
            style.textContent = appCssText;
            styleTarget?.appendChild(style);

            // 注入字体 (Asynchronous load to prevent blocking API request)
            const fontFrag = document.createDocumentFragment();
            const preconnect1 = document.createElement('link');
            preconnect1.rel = 'preconnect';
            preconnect1.href = 'https://fonts.googleapis.com';
            fontFrag.appendChild(preconnect1);

            const preconnect2 = document.createElement('link');
            preconnect2.rel = 'preconnect';
            preconnect2.href = 'https://fonts.gstatic.com';
            preconnect2.crossOrigin = '';
            fontFrag.appendChild(preconnect2);

            const fontLink = document.createElement('link');
            fontLink.rel = 'stylesheet';
            fontLink.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@400;500;600;700&family=Syne:wght@500;700;800&display=swap';
            fontLink.media = 'print';
            fontLink.onload = function() {
                // @ts-ignore
                this.media = 'all';
            };
            fontFrag.appendChild(fontLink);

            styleTarget?.appendChild(fontFrag);

            // ── Splash 进度推进 ──────────────────────────────────────
            this.splashProgress(30);

            // 启动业务
            this.splashProgress(60);
            this.appRoot = this.ensureAppRoot();
            this.appRoot.dataset.xflowState = 'booting';
            log('Sandbox: document.open() clean slate ready');
            const layout = new Layout();
            layout.init(this.appRoot);

            // ── 后台网络检测：延迟 3 秒，避免抢占首屏 API 带宽 ───────────────────
            setTimeout(() => {
                void this.checkNetworkInBackground();
            }, 3000);

            // Layout 渲染完成
            this.splashProgress(100);
            this.appRoot.dataset.xflowState = 'ready';
            perfMark('xf:sandbox-ready');
            perfMeasure('xf:boot-duration', 'xf:early-boot', 'xf:sandbox-ready');
        } catch (e) {
            // 捕获任意初始化异常；不要 rethrow（防止 finally 中 hideSplash 被跳过）
            console.error('X-Flow Sandbox init error:', e);
            this.appRoot = this.appRoot || document.getElementById('xflow-app-root');
            if (this.appRoot) this.appRoot.dataset.xflowState = 'failed';
        } finally {
            // ✅ 无论成功或失败，Splash 必须移除
            // 否则 z-index:2147483647 的遮罩会永久盖住整个页面（表现为黑屏）
            await this.hideSplash();
        }
    }

    private ensureAppRoot() {
        let body = document.body;
        if (!body && document.documentElement) {
            body = document.createElement('body');
            document.documentElement.appendChild(body);
        }
        body?.classList.add('xf-boot-body');

        const existingRoot = document.getElementById('xflow-app-root');
        if (existingRoot && existingRoot.nodeType === 1) {
            return existingRoot;
        }

        log('Sandbox: appRoot missing after document.write() — rebuilding shell');

        if (body) {
            const preservedIds = new Set(['xflow-splash', 'xflow-net-banner']);
            Array.from(body.children).forEach((child) => {
                const tag = child.tagName?.toLowerCase();
                if (!preservedIds.has(child.id) && tag !== 'xflow-confirm-dialog') {
                    child.remove();
                }
            });
        }

        const rebuiltRoot = document.createElement('div');
        rebuiltRoot.id = 'xflow-app-root';
        body?.prepend(rebuiltRoot);
        return rebuiltRoot;
    }

    // ─── Splash Screen ──────────────────────────────────────────

    private splashProgress(pct: number) {
        const bar = document.getElementById('xflow-splash-bar');
        if (bar) bar.style.width = pct + '%';
    }

    /** 平滑隐藏 splash，固定 600ms 过渡 */
    private hideSplash(): Promise<void> {
        return new Promise((resolve) => {
            const splash = document.getElementById('xflow-splash');
            if (!splash) { resolve(); return; }

            // 短暂停留确保主界面已首次渲染
            setTimeout(() => {
                splash.classList.add('xflow-splash-hiding');

                setTimeout(() => {
                    splash.remove();
                    resolve();
                }, 600);
            }, 200);
        });
    }

    // ─── Network Check (Background) ─────────────────────────────

    /**
     * 后台双链路探测，完全不阻塞 UI。
     * 失败时在主界面顶部插入警告 Banner。
     */
    private async checkNetworkInBackground() {
        try {
            const TIMEOUT = Sandbox.PROBE_TIMEOUT;

            const probeImage = (): Promise<boolean> => {
                return new Promise((resolve) => {
                    const img = new Image();
                    const timer = setTimeout(() => resolve(false), TIMEOUT);
                    img.onload = () => { clearTimeout(timer); resolve(true); };
                    img.onerror = () => {
                        clearTimeout(timer);
                        // CORS onerror ≠ 网络不可达，视为可达
                        resolve(true);
                    };
                    img.src = 'https://pbs.twimg.com/profile_images/1/normal.jpg?' + Date.now();
                });
            };

            const probeVideo = (): Promise<boolean> => {
                return new Promise((resolve) => {
                    const timer = setTimeout(() => resolve(false), TIMEOUT);
                    const gmXhr = typeof GM_xmlhttpRequest === 'function'
                        ? GM_xmlhttpRequest
                        : (typeof GM !== 'undefined' && GM && typeof GM.xmlHttpRequest === 'function'
                            ? GM.xmlHttpRequest.bind(GM)
                            : null);
                    if (!gmXhr) {
                        clearTimeout(timer);
                        resolve(false);
                        return;
                    }
                    try {
                        gmXhr({
                            method: 'HEAD',
                            url: 'https://video.twimg.com/ext_tw_video/1/pu/vid/avc1/270x480/probe.mp4?' + Date.now(),
                            timeout: TIMEOUT,
                            onload: () => { clearTimeout(timer); resolve(true); },
                            onerror: () => { clearTimeout(timer); resolve(false); },
                            ontimeout: () => { clearTimeout(timer); resolve(false); },
                        });
                    } catch {
                        clearTimeout(timer);
                        resolve(false);
                    }
                });
            };

            const [imgOk, videoOk] = await Promise.all([probeImage(), probeVideo()]);

            if (imgOk && videoOk) {
                log('Network check: OK');
                return;
            }

            log(`Network check failed: image=${imgOk}, video=${videoOk}`);
            this.showNetworkBanner();
        } catch (error) {
            console.error('X-Flow network check error:', error);
        }
    }

    /**
     * 在主界面顶部插入一条可关闭的警告 Banner。
     */
    private showNetworkBanner() {
        // 防重复
        if (document.getElementById('xflow-net-banner')) return;

        const banner = document.createElement('div');
        banner.id = 'xflow-net-banner';
        banner.innerHTML = [
            '<div class="xflow-net-banner-inner">',
                `<span class="xflow-net-banner-title">${escapeHtml(t('netBannerTitle'))}</span>`,
                '<br>',
                `<span class="xflow-net-banner-desc">${escapeHtml(t('netBannerDesc'))}</span>`,
            '</div>',
            '<button type="button" id="xflow-net-banner-close" class="xflow-net-banner-close">✕</button>',
        ].join('');

        document.body.appendChild(banner);

        const closeBanner = () => {
            banner.classList.add('hiding');
            setTimeout(() => banner.remove(), 350);
        };

        // 关闭按钮
        document.getElementById('xflow-net-banner-close')?.addEventListener('click', closeBanner);

        // 15 秒后自动消失
        setTimeout(() => {
            if (banner.parentElement) {
                closeBanner();
            }
        }, 15000);
    }
}
