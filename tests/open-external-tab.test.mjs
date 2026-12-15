import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

// ConfirmModalElement extends HTMLElement on module evaluation
globalThis.HTMLElement = class MockHTMLElement {};
globalThis.customElements = { get: () => undefined, define: () => {} };

async function loadDomModule() {
    const result = buildSync({
        entryPoints: [path.join(ROOT_DIR, 'src/utils/Dom.ts')],
        bundle: true,
        write: false,
        format: 'esm',
        platform: 'neutral',
    });
    const jsCode = result.outputFiles[0].text;
    const dataUrl = 'data:text/javascript;base64,' + Buffer.from(jsCode, 'utf8').toString('base64');
    return import(dataUrl);
}

const { openExternalTab } = await loadDomModule();

// 1. Rejects empty and dangerous schemes
{
    let gmCalled = false;
    globalThis.GM_openInTab = () => { gmCalled = true; };
    globalThis.window = { open: () => ({}) };

    assert.equal(openExternalTab(''), false);
    assert.equal(openExternalTab('javascript:alert(1)'), false);
    assert.equal(openExternalTab('data:text/html,<script>1</script>'), false);
    assert.equal(gmCalled, false);
}

// 2. Prefers GM_openInTab with { active: true, insert: true }
{
    const calls = [];
    globalThis.GM_openInTab = (url, opts) => {
        calls.push({ url, opts });
    };
    globalThis.window = {};

    const ok = openExternalTab('https://x.com/test_user');
    assert.equal(ok, true);
    assert.deepEqual(calls, [{ url: 'https://x.com/test_user', opts: { active: true, insert: true } }]);
}

// 3. Falls back to __XFLOW_ORIG_OPEN__ when GM_openInTab is unavailable
{
    delete globalThis.GM_openInTab;
    const opened = [];
    globalThis.window = {
        __XFLOW_ORIG_OPEN__: (url, target, features) => {
            opened.push({ url, target, features });
            return { closed: false };
        },
        open: () => null,
    };

    const ok = openExternalTab('https://pektino.com');
    assert.equal(ok, true);
    assert.deepEqual(opened, [{
        url: 'https://pektino.com/',
        target: '_blank',
        features: 'noopener,noreferrer',
    }]);
}

console.log('   ✅ open-external-tab.test.mjs passed');
