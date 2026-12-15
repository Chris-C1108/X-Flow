/**
 * X-Flow CI 自动化构建与质量核验套件
 *
 * 1. 版本多处强同步校验 (package.json === src/runtime/version.ts)
 * 2. TypeScript 静态类型检查 (tsc --noEmit)
 * 3. Vite 生产构建与伴生元信息 (.user.js + .meta.js)
 * 4. GreasyFork/SleazyFork 7重合规与架构门禁 (compliance-lint)
 * 5. 自动化核心单元测试 (tests/run-all.mjs)
 * 6. VM 无头沙箱启动与防重入/CF/iframe 守卫烟雾测试
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

function runStep(name, fn) {
    process.stdout.write(`▶ 正在执行: ${name}... `);
    try {
        fn();
        console.log('✅ 通过');
    } catch (err) {
        console.log('❌ 失败');
        console.error('\n' + (err?.message || err));
        process.exit(1);
    }
}

console.log('====================================================');
console.log('🚀 X-Flow 自动化 CI 构建与质量检验流程');
console.log('====================================================\n');

runStep('版本号多处强同步校验', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));
    const version = pkg.version;
    const verTs = fs.readFileSync(path.join(ROOT_DIR, 'src/runtime/version.ts'), 'utf8');
    if (!verTs.includes(`SCRIPT_VERSION = '${version}'`)) {
        throw new Error(`src/runtime/version.ts SCRIPT_VERSION 未同步版本 ${version}`);
    }
});

runStep('TypeScript 类型检查 (npm run typecheck)', () => {
    execSync('npm run typecheck', { cwd: ROOT_DIR, stdio: 'inherit' });
});

runStep('生产构建与元数据生成 (npm run build)', () => {
    execSync('npm run build', { cwd: ROOT_DIR, stdio: 'pipe' });
    if (!fs.existsSync(path.join(ROOT_DIR, 'dist/userscript/x-flow.user.js'))) {
        throw new Error('未生成 dist/userscript/x-flow.user.js 产物！');
    }
    if (!fs.existsSync(path.join(ROOT_DIR, 'dist/userscript/x-flow.meta.js'))) {
        throw new Error('未生成 dist/userscript/x-flow.meta.js 元信息伴生文件！');
    }
});

runStep('7重合规与架构静态门禁 (compliance-lint)', () => {
    execSync('node scripts/compliance-lint.mjs', { cwd: ROOT_DIR, stdio: 'inherit' });
});

runStep('自动化单元测试套件 (tests/run-all.mjs)', () => {
    execSync('node tests/run-all.mjs', { cwd: ROOT_DIR, stdio: 'inherit' });
});

function createSandboxContext({
    isIframe = false,
    title = 'Truvaze',
    hostname = 'truvaze.com',
    isMobile = false,
    documentElementNull = false,
    customElementsNull = false,
    freezeGlobals = false,
    initialDocHtml = '',
    cfDomMatch = false,
} = {}) {
    const timers = new Set();
    let timerSeq = 1;
    let activeParserAborted = false;
    let writtenHtml = '';
    let innerHtmlWritten = '';
    let hasWrittenAppRoot = false;

    function createMockElement(tag = 'div', initialHtml = '') {
        let htmlVal = String(initialHtml || '');
        const el = {
            tagName: String(tag).toUpperCase(),
            id: '',
            className: '',
            textContent: '',
            get innerHTML() { return htmlVal; },
            set innerHTML(v) {
                htmlVal = String(v);
                if (this.tagName === 'HTML' && htmlVal.includes('xflow-app-root')) {
                    innerHtmlWritten = htmlVal;
                    hasWrittenAppRoot = true;
                }
            },
            dataset: {},
            style: {
                setProperty() {},
                removeProperty() {},
                cssText: '',
            },
            classList: {
                add() {},
                remove() {},
                toggle() {},
                contains() { return false; },
            },
            children: [],
            childNodes: [],
            appendChild(child) {
                this.children.push(child);
                if (child?.id === 'xflow-app-root') hasWrittenAppRoot = true;
                return child;
            },
            prepend(child) {
                this.children.unshift(child);
                if (child?.id === 'xflow-app-root') hasWrittenAppRoot = true;
                return child;
            },
            append() {},
            removeChild() {},
            remove() {},
            setAttribute() {},
            getAttribute() { return null; },
            hasAttribute() { return false; },
            addEventListener() {},
            removeEventListener() {},
            dispatchEvent() { return true; },
            querySelector() { return null; },
            querySelectorAll() { return []; },
            closest() { return null; },
            attachShadow() {
                return {
                    innerHTML: '',
                    adoptedStyleSheets: [],
                    appendChild() {},
                    querySelector() { return null; },
                };
            },
        };
        return el;
    }

    const headEl = createMockElement('head');
    const bodyEl = createMockElement('body');
    const docEl = createMockElement('html', initialDocHtml);
    const appRootEl = createMockElement('div');
    appRootEl.id = 'xflow-app-root';

    const loc = {
        href: `https://${hostname}/`,
        origin: `https://${hostname}`,
        hostname,
        pathname: '/',
        search: '',
        replace() {},
        assign() {},
        reload() {},
    };

    const documentMock = {
        readyState: 'loading',
        title,
        head: documentElementNull ? null : headEl,
        body: documentElementNull ? null : bodyEl,
        documentElement: documentElementNull ? null : docEl,
        activeElement: documentElementNull ? null : bodyEl,
        open() {
            if (activeParserAborted) return this;
            writtenHtml = '';
            hasWrittenAppRoot = false;
            return this;
        },
        write(html) {
            if (activeParserAborted) return;
            writtenHtml += String(html || '');
            if (writtenHtml.includes('id="xflow-app-root"')) {
                hasWrittenAppRoot = true;
            }
        },
        close() {
            if (activeParserAborted) return;
            this.readyState = 'complete';
        },
        createElement(tag) { return createMockElement(tag); },
        createDocumentFragment() { return createMockElement('#fragment'); },
        getElementById(id) {
            if (id === 'xflow-app-root' && hasWrittenAppRoot) return appRootEl;
            return null;
        },
        querySelector(sel) {
            if (cfDomMatch && typeof sel === 'string' && sel.includes('#challenge-form')) return {};
            if (sel === '#xflow-app-root' && hasWrittenAppRoot) return appRootEl;
            return null;
        },
        querySelectorAll() { return []; },
        addEventListener() {},
        removeEventListener() {},
    };

    const windowMock = {
        location: loc,
        history: { pushState() {}, replaceState() {} },
        document: documentMock,
        top: isIframe ? { name: 'parent' } : null,
        self: null,
        stop() {
            if (documentMock.readyState === 'loading') {
                activeParserAborted = true;
                documentMock.readyState = 'complete';
            }
        },
        open() { return null; },
        addEventListener() {},
        removeEventListener() {},
        dispatchEvent() { return true; },
        requestAnimationFrame() { return 0; },
        setTimeout(fn) {
            const id = timerSeq++;
            timers.add(id);
            return id;
        },
        clearTimeout(id) { timers.delete(id); },
        clearInterval(id) { timers.delete(id); },
        fetch() { return Promise.resolve({ ok: true, status: 200, text: async () => '{}' }); },
        URL,
        onerror: null,
    };
    if (freezeGlobals) {
        Object.defineProperty(windowMock, 'open', { value: windowMock.open, writable: false, configurable: false });
        Object.defineProperty(windowMock, 'requestAnimationFrame', { value: windowMock.requestAnimationFrame, writable: false, configurable: false });
        Object.defineProperty(documentMock, 'createElement', { value: documentMock.createElement, writable: false, configurable: false });
    }
    windowMock.self = windowMock;
    if (!isIframe) windowMock.top = windowMock;

    const ua = isMobile
        ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'
        : 'Mozilla/5.0 CI-Runner';

    const sandbox = {
        window: windowMock,
        self: windowMock,
        top: windowMock.top,
        location: loc,
        history: windowMock.history,
        document: documentMock,
        navigator: { userAgent: ua, language: 'zh-CN', languages: ['zh-CN'], maxTouchPoints: isMobile ? 5 : 0 },
        console: { log() {}, info() {}, debug() {}, warn() {}, error() {}, trace() {} },
        performance: { mark() {}, measure() {}, getEntriesByType() { return []; }, getEntriesByName() { return []; }, now() { return Date.now(); } },
        setTimeout: windowMock.setTimeout,
        clearTimeout: windowMock.clearTimeout,
        setInterval: windowMock.setTimeout,
        clearInterval: windowMock.clearInterval,
        requestAnimationFrame: windowMock.requestAnimationFrame,
        Event: class MockEvent { constructor(type) { this.type = type; } },
        HTMLElement: class MockHTMLElement {},
        MutationObserver: class MockMutationObserver { observe() {} disconnect() {} takeRecords() { return []; } },
        XMLHttpRequest: class MockXHR { open() {} send() {} setRequestHeader() {} },
        CSSStyleSheet: class MockCSSStyleSheet { replaceSync() {} },
        customElements: customElementsNull ? null : { get() { return undefined; }, define() {} },
        localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
        sessionStorage: (() => {
            const ss = new Map();
            return {
                getItem: (k) => (ss.has(k) ? ss.get(k) : null),
                setItem: (k, v) => { ss.set(k, String(v)); },
                removeItem: (k) => { ss.delete(k); },
                key: (i) => Array.from(ss.keys())[i] ?? null,
                get length() { return ss.size; },
            };
        })(),
        GM_info: { script: { version: '6.3.4' } },
        GM_getValue: () => '',
        GM_setValue: () => {},
        GM_deleteValue: () => {},
        GM_setClipboard: () => {},
        GM_openInTab: () => {},
        GM_addValueChangeListener: () => 1,
        GM_removeValueChangeListener: () => {},
        GM_xmlhttpRequest: () => {},
    };
    sandbox.window.HTMLElement = sandbox.HTMLElement;
    sandbox.window.localStorage = sandbox.localStorage;
    sandbox.window.sessionStorage = sandbox.sessionStorage;
    sandbox.unsafeWindow = windowMock;

    return {
        sandbox,
        cleanup: () => timers.clear(),
        getState: () => ({ activeParserAborted, writtenHtml, innerHtmlWritten, hasWrittenAppRoot, readyState: documentMock.readyState }),
    };
}

runStep('VM 无头沙箱启动与三大守卫烟雾测试', () => {
    const code = fs.readFileSync(path.join(ROOT_DIR, 'dist/userscript/x-flow.user.js'), 'utf8');

    if (!code.includes('customElements.define("xflow-confirm-dialog"') && !code.includes("customElements.define('xflow-confirm-dialog'")) {
        throw new Error('构建产物缺失 xflow-confirm-dialog Web Component 注册 (被误 Tree-Shaking)！');
    }

    // Case A: iframe 守卫必须主动中止而不污染宿主
    {
        const { sandbox, cleanup } = createSandboxContext({ isIframe: true });
        try {
            vm.createContext(sandbox);
            let threwExpected = false;
            try {
                vm.runInContext(code, sandbox);
            } catch (err) {
                if (String(err?.message).includes('abort in iframe')) {
                    threwExpected = true;
                } else {
                    throw err;
                }
            }
            if (!threwExpected) throw new Error('iframe 守卫未按预期触发中止！');
        } finally {
            cleanup();
        }
    }

    // Case B: Cloudflare 验证页必须跳过接管
    {
        const { sandbox, cleanup } = createSandboxContext({ title: 'Just a moment...' });
        try {
            vm.createContext(sandbox);
            let threwExpected = false;
            try {
                vm.runInContext(code, sandbox);
            } catch (err) {
                if (String(err?.message).includes('Cloudflare challenge')) {
                    threwExpected = true;
                } else {
                    throw err;
                }
            }
            if (!threwExpected) throw new Error('Cloudflare 验证页守卫未按预期中止接管！');
        } finally {
            cleanup();
        }
    }

    // Case B2: Cloudflare DOM 选择器匹配时也必须中止接管
    {
        const { sandbox, cleanup } = createSandboxContext({ title: 'Truvaze', cfDomMatch: true });
        try {
            vm.createContext(sandbox);
            let threwExpected = false;
            try {
                vm.runInContext(code, sandbox);
            } catch (err) {
                if (String(err?.message).includes('Cloudflare challenge')) {
                    threwExpected = true;
                } else {
                    throw err;
                }
            }
            if (!threwExpected) throw new Error('Cloudflare DOM 选择器守卫未按预期中止接管！');
        } finally {
            cleanup();
        }
    }

    // Case C: 桌面端顶层窗口冷启动必须不被 window.stop() 阻断 document.write()
    {
        const { sandbox, cleanup, getState } = createSandboxContext({ isIframe: false, title: 'Truvaze', hostname: 'truvaze.com' });
        try {
            vm.createContext(sandbox);
            vm.runInContext(code, sandbox);
            if (!sandbox.window.__XFLOW_INIT__) {
                throw new Error('顶层窗口冷启动未设置 __XFLOW_INIT__ 标记！');
            }
            const st = getState();
            if (!st.writtenHtml.includes('xflow-app-root') || !st.writtenHtml.includes('Content-Security-Policy')) {
                throw new Error('桌面端冷启动 document.write() 未写入干净接管文档与 CSP！');
            }
        } finally {
            cleanup();
        }
    }

    // Case D: 移动端超早期 documentElement=null 启动不得抛出未捕获异常且不得提前调用 window.stop()
    {
        const { sandbox, cleanup, getState } = createSandboxContext({
            isIframe: false,
            title: 'Truvaze',
            hostname: 'truvaze.com',
            isMobile: true,
            documentElementNull: true,
        });
        try {
            vm.createContext(sandbox);
            vm.runInContext(code, sandbox);
            if (!sandbox.window.__XFLOW_INIT__) {
                throw new Error('移动端早期启动未设置 __XFLOW_INIT__ 标记！');
            }
            if (getState().activeParserAborted) {
                throw new Error('documentElement 为 null 时提前调用 window.stop() 导致解析器被中止！');
            }
        } finally {
            cleanup();
        }
    }

    // Case E: iOS Safari 隔离世界（customElements=null + 只读全局属性 + 移动端无 docEl）启动必须无异常完成
    {
        const { sandbox, cleanup } = createSandboxContext({
            isIframe: false,
            title: 'Truvaze',
            hostname: 'truvaze.com',
            isMobile: true,
            documentElementNull: true,
            customElementsNull: true,
            freezeGlobals: true,
        });
        try {
            vm.createContext(sandbox);
            vm.runInContext(code, sandbox);
            if (!sandbox.window.__XFLOW_INIT__) {
                throw new Error('Safari 隔离世界加固测试未设置 __XFLOW_INIT__ 标记！');
            }
        } finally {
            cleanup();
        }
    }

    // Case F: iOS Stay <script> 标签页内注入（documentElement.innerHTML 含脚本自身文本）绝不可自检误判 Cloudflare
    {
        const { sandbox, cleanup, getState } = createSandboxContext({
            isIframe: false,
            title: 'X(Twitter)無料エロ動画保存ランキング',
            hostname: 'truvaze.com',
            isMobile: true,
            initialDocHtml: `<head><script>${code}</script></head><body><div id="__next">Host</div></body>`,
        });
        try {
            vm.createContext(sandbox);
            vm.runInContext(code, sandbox);
            if (!sandbox.window.__XFLOW_INIT__) {
                throw new Error('Stay <script> 标签注入场景下未完成初始化！');
            }
            const st = getState();
            if (!st.hasWrittenAppRoot || !st.innerHtmlWritten.includes('id="xflow-app-root"') || !st.innerHtmlWritten.includes('Content-Security-Policy')) {
                throw new Error('Stay <script> 标签注入场景下未能替换移动端 DOM 并写入 CSP！');
            }
        } finally {
            cleanup();
        }
    }
});

console.log('\n====================================================');
console.log('🎉 所有 CI 检查项 100% 通过！');
console.log('====================================================');
process.exit(0);
