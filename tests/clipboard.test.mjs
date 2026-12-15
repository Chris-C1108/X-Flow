import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { transformSync } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

async function loadClipboardModule() {
    const tsSource = fs.readFileSync(path.join(ROOT_DIR, 'src/utils/Clipboard.ts'), 'utf8');
    const jsCode = transformSync(tsSource, { loader: 'ts', format: 'esm' }).code;
    const dataUrl = 'data:text/javascript;base64,' + Buffer.from(jsCode, 'utf8').toString('base64');
    return import(dataUrl);
}

const { copyToClipboard, isIOSWebKit } = await loadClipboardModule();

function setNavigatorMock(mockNav) {
    Object.defineProperty(globalThis, 'navigator', {
        value: mockNav,
        configurable: true,
        writable: true,
    });
}

function setupDomMock({ hasOpenDialog = false, execResult = true } = {}) {
    const bodyChildren = [];
    const dialogChildren = [];
    let execCalled = 0;
    let lastTextarea = null;

    const dialogEl = {
        isConnected: true,
        appendChild(el) { el.parentNode = dialogEl; dialogChildren.push(el); return el; },
        removeChild(el) {
            const idx = dialogChildren.indexOf(el);
            if (idx >= 0) dialogChildren.splice(idx, 1);
            el.parentNode = null;
        },
    };
    const bodyEl = {
        appendChild(el) { el.parentNode = bodyEl; bodyChildren.push(el); return el; },
        removeChild(el) {
            const idx = bodyChildren.indexOf(el);
            if (idx >= 0) bodyChildren.splice(idx, 1);
            el.parentNode = null;
        },
    };

    globalThis.window = {
        isSecureContext: true,
        getSelection: () => ({
            rangeCount: 0,
            removeAllRanges() {},
            addRange() {},
        }),
    };
    globalThis.document = {
        body: bodyEl,
        documentElement: bodyEl,
        activeElement: bodyEl,
        querySelector: (sel) => (sel === 'dialog[open]' && hasOpenDialog ? dialogEl : null),
        createRange: () => ({ selectNodeContents() {} }),
        createElement: () => {
            lastTextarea = {
                value: '',
                readOnly: false,
                style: {},
                attrs: {},
                setAttribute(k, v) { this.attrs[k] = v; },
                setSelectionRange() {},
                focus() {},
                select() {},
            };
            return lastTextarea;
        },
        execCommand: (cmd) => {
            if (cmd === 'copy') execCalled += 1;
            return execResult;
        },
    };

    return {
        getExecCalled: () => execCalled,
        getLastTextarea: () => lastTextarea,
        bodyChildren,
        dialogChildren,
    };
}

// 1. 空字符串守卫
{
    setupDomMock();
    setNavigatorMock({ userAgent: 'Mozilla/5.0', clipboard: { writeText: async () => {} } });
    assert.equal(await copyToClipboard(''), false);
}

// 2. 现代 Clipboard API 主路径
{
    setupDomMock();
    let written = '';
    setNavigatorMock({
        userAgent: 'Mozilla/5.0',
        clipboard: {
            writeText: async (text) => { written = text; },
        },
    });
    assert.equal(await copyToClipboard('https://video.twimg.com/demo.mp4'), true);
    assert.equal(written, 'https://video.twimg.com/demo.mp4');
}

// 3. iOS Safari / Top-Layer <dialog open> 降级路径
{
    const dom = setupDomMock({ hasOpenDialog: true, execResult: true });
    delete globalThis.GM_setClipboard;
    setNavigatorMock({
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
        maxTouchPoints: 5,
    });
    assert.equal(isIOSWebKit(), true);
    const ok = await copyToClipboard('https://x.com/test/status/1');
    assert.equal(ok, true);
    assert.equal(dom.getExecCalled(), 1);
    assert.equal(dom.getLastTextarea().readOnly, true, 'iOS Safari 临时文本框必须设为 readonly 防弹软键盘');
    assert.equal(dom.getLastTextarea().style.fontSize, '16px', 'iOS Safari 临时文本框必须 >=16px 防缩放');
    assert.equal(dom.dialogChildren.length, 0, '复制结束后必须卸载临时 textarea');
}

// 4. 桌面端无 navigator.clipboard 时回退至 GM_setClipboard
{
    setupDomMock({ execResult: false });
    let gmCopied = '';
    globalThis.GM_setClipboard = (text) => { gmCopied = text; };
    setNavigatorMock({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X)', maxTouchPoints: 0 });
    const ok = await copyToClipboard('https://truvaze.com/v/123');
    assert.equal(ok, true);
    assert.equal(gmCopied, 'https://truvaze.com/v/123');
}

console.log('   ✅ clipboard.test.mjs passed');
