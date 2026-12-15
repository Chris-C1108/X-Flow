import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

// userscriptAdapter evaluates window.location at module init
if (!globalThis.window) {
    globalThis.window = {
        location: { origin: 'https://pektino.com', hostname: 'pektino.com' },
    };
}

async function loadUpdateCheckerBundle() {
    const result = buildSync({
        entryPoints: [path.join(ROOT_DIR, 'src/runtime/updateChecker.ts')],
        bundle: true,
        write: false,
        format: 'esm',
        platform: 'neutral',
    });
    const jsCode = result.outputFiles[0].text;
    const dataUrl = 'data:text/javascript;base64,' + Buffer.from(jsCode, 'utf8').toString('base64');
    return import(dataUrl);
}

const {
    compareSemVer,
    getUpdateChannel,
    getMetaUrl,
    getDownloadUrl,
    extractMetaVersion,
    checkForUpdates,
} = await loadUpdateCheckerBundle();

// 1. SemVer 2.0.0 strict precedence checks (never split('-')[0]!)
assert.equal(compareSemVer('6.3.5', '6.3.5-beta.001'), 1);
assert.equal(compareSemVer('6.3.5-beta.001', '6.3.5'), -1);
assert.equal(compareSemVer('6.3.5-beta.001', '6.3.4'), 1);
assert.equal(compareSemVer('6.3.4', '6.3.5-beta.001'), -1);
assert.equal(compareSemVer('6.3.5-beta.002', '6.3.5-beta.001'), 1);
assert.equal(compareSemVer('6.3.5-beta.10', '6.3.5-beta.2'), 1);
assert.equal(compareSemVer('v6.3.5-beta.001', '6.3.5-beta.001'), 0);

// 2. Version-semantic channel & URL routing (dev vs master)
assert.equal(getUpdateChannel('6.3.5-beta.001'), 'dev');
assert.equal(getUpdateChannel('6.3.5'), 'master');
assert.equal(
    getMetaUrl('6.3.5-beta.001'),
    'https://raw.githubusercontent.com/Chris-C1108/X-Flow/dev/dist/userscript/x-flow.meta.js',
);
assert.equal(
    getDownloadUrl('6.3.5-beta.001'),
    'https://raw.githubusercontent.com/Chris-C1108/X-Flow/dev/dist/userscript/x-flow.user.js',
);
assert.equal(
    getMetaUrl('6.3.5'),
    'https://raw.githubusercontent.com/Chris-C1108/X-Flow/master/dist/userscript/x-flow.meta.js',
);
assert.equal(
    getDownloadUrl('6.3.5'),
    'https://raw.githubusercontent.com/Chris-C1108/X-Flow/master/dist/userscript/x-flow.user.js',
);

// 3. @version header extraction
const sampleMeta = [
    '// ==UserScript==',
    '// @name         X-Flow',
    '// @version      6.3.5-beta.002',
    '// @namespace    xflow.loadingi.local',
    '// ==/UserScript==',
].join('\n');
assert.equal(extractMetaVersion(sampleMeta), '6.3.5-beta.002');
assert.equal(extractMetaVersion('// no version tag here'), null);

// 4. checkForUpdates HTTP flows with mocked httpRequest
let capturedRequest = null;
let mockResponse = { status: 200, data: sampleMeta, text: sampleMeta };
const mockHttpRequest = async (opts) => {
    capturedRequest = opts;
    return mockResponse;
};

// Case A: Newer beta update on dev channel
const resBetaUpdate = await checkForUpdates('6.3.5-beta.001', mockHttpRequest);
assert.equal(resBetaUpdate.ok, true);
assert.equal(resBetaUpdate.channel, 'dev');
assert.equal(resBetaUpdate.latestVersion, '6.3.5-beta.002');
assert.equal(resBetaUpdate.hasUpdate, true);
assert.equal(capturedRequest.headers['Cache-Control'], 'no-cache');
assert.equal(
    capturedRequest.url,
    'https://raw.githubusercontent.com/Chris-C1108/X-Flow/dev/dist/userscript/x-flow.meta.js',
);

// Case B: Formal release supersedes beta
mockResponse = { status: 200, data: '// @version 6.3.5', text: '// @version 6.3.5' };
const resPromote = await checkForUpdates('6.3.5-beta.001', mockHttpRequest);
assert.equal(resPromote.ok, true);
assert.equal(resPromote.hasUpdate, true);
assert.equal(resPromote.latestVersion, '6.3.5');

// Case C: Already up to date on master channel
const resUpToDate = await checkForUpdates('6.3.5', mockHttpRequest);
assert.equal(resUpToDate.ok, true);
assert.equal(resUpToDate.channel, 'master');
assert.equal(resUpToDate.hasUpdate, false);

// Case D: Error handling (HTTP 500 & missing header)
mockResponse = { status: 500, data: '', text: '' };
const resHttpError = await checkForUpdates('6.3.5', mockHttpRequest);
assert.equal(resHttpError.ok, false);
assert.equal(resHttpError.hasUpdate, false);

mockResponse = { status: 200, data: '// missing', text: '// missing' };
const resMissingHeader = await checkForUpdates('6.3.5', mockHttpRequest);
assert.equal(resMissingHeader.ok, false);
assert.equal(resMissingHeader.error, 'MISSING_VERSION_HEADER');

console.log('   ✅ update-checker.test.mjs passed');
