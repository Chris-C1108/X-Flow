import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { transformSync } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

async function loadReactiveStoreModule() {
    const tsSource = fs.readFileSync(path.join(ROOT_DIR, 'src/engine/ReactiveStore.ts'), 'utf8');
    const jsCode = transformSync(tsSource, { loader: 'ts', format: 'esm' }).code;
    const dataUrl = 'data:text/javascript;base64,' + Buffer.from(jsCode, 'utf8').toString('base64');
    return import(dataUrl);
}

const { ReactiveStoreManager, LOCAL_BACKUP_PREFIX } = await loadReactiveStoreModule();

function createMockStores() {
    const gmMap = new Map();
    const lsMap = new Map();
    const gmListeners = new Map();
    let seq = 1;

    globalThis.GM_getValue = (k, def) => (gmMap.has(k) ? gmMap.get(k) : def);
    globalThis.GM_setValue = (k, v) => {
        const oldVal = gmMap.get(k);
        gmMap.set(k, v);
        for (const [, entry] of gmListeners) {
            if (entry.key === k) entry.cb(k, oldVal, v, false);
        }
    };
    globalThis.GM_deleteValue = (k) => { gmMap.delete(k); };
    globalThis.GM_addValueChangeListener = (k, cb) => {
        const id = seq++;
        gmListeners.set(id, { key: k, cb });
        return id;
    };
    globalThis.GM_removeValueChangeListener = (id) => {
        gmListeners.delete(id);
    };
    globalThis.localStorage = {
        getItem: (k) => (lsMap.has(k) ? lsMap.get(k) : null),
        setItem: (k, v) => { lsMap.set(k, String(v)); },
        removeItem: (k) => { lsMap.delete(k); },
    };

    return {
        gmMap,
        lsMap,
        gmListeners,
        triggerRemote(key, oldRaw, newRaw) {
            for (const [, entry] of gmListeners) {
                if (entry.key === key) entry.cb(key, oldRaw, newRaw, true);
            }
        },
    };
}

// 1. 双写镜像：同时写入 GM 与 localStorage
{
    const env = createMockStores();
    const store = new ReactiveStoreManager();
    store.set('xflow_likes_v1', ['v1', 'v2']);

    assert.equal(env.gmMap.get('xflow_likes_v1'), '["v1","v2"]');
    assert.equal(env.lsMap.get(LOCAL_BACKUP_PREFIX + 'xflow_likes_v1'), '["v1","v2"]');
    assert.deepEqual(store.get('xflow_likes_v1', []), ['v1', 'v2']);
}

// 2. 穿透互愈：GM 丢失时穿透读取 localStorage 并反向自愈回写 GM
{
    const env = createMockStores();
    const store = new ReactiveStoreManager();
    env.lsMap.set(LOCAL_BACKUP_PREFIX + 'xflow_bookmarks_v2', JSON.stringify([{ id: 'b1' }]));
    assert.equal(env.gmMap.has('xflow_bookmarks_v2'), false);

    const read = store.get('xflow_bookmarks_v2', []);
    assert.deepEqual(read, [{ id: 'b1' }]);
    assert.equal(env.gmMap.get('xflow_bookmarks_v2'), JSON.stringify([{ id: 'b1' }]), '读取灾备后必须自动反向自愈回写 GM');
}

// 3. 对称双删防复活：remove() 必须同时清空 GM 与 localStorage
{
    const env = createMockStores();
    const store = new ReactiveStoreManager();
    store.set('xflow_downloaded_v1', ['d1']);
    store.remove('xflow_downloaded_v1');

    assert.equal(env.gmMap.has('xflow_downloaded_v1'), false);
    assert.equal(env.lsMap.has(LOCAL_BACKUP_PREFIX + 'xflow_downloaded_v1'), false);
    assert.deepEqual(store.get('xflow_downloaded_v1', ['fallback']), ['fallback'], '删后绝不可从灾备复活');
}

// 4. GM_deleteValue 不可用时仍清空 localStorage 并置空 GM
{
    const env = createMockStores();
    delete globalThis.GM_deleteValue;
    const store = new ReactiveStoreManager();
    store.set('xflow_temp', { ok: true });
    store.remove('xflow_temp');

    assert.equal(env.lsMap.has(LOCAL_BACKUP_PREFIX + 'xflow_temp'), false);
    assert.deepEqual(store.get('xflow_temp', null), null);
}

// 5. 跨标签订阅与退订清理
{
    const env = createMockStores();
    const store = new ReactiveStoreManager();
    const events = [];
    const unsub = store.subscribe('xflow_likes_v1', (next, prev, remote) => {
        events.push({ next, prev, remote });
    });

    assert.equal(env.gmListeners.size, 1);
    env.triggerRemote('xflow_likes_v1', '["a"]', '["a","b"]');
    assert.deepEqual(events, [{ next: ['a', 'b'], prev: ['a'], remote: true }]);

    unsub();
    assert.equal(env.gmListeners.size, 0, '最后一个订阅退订后必须解除 GM_addValueChangeListener');
}

console.log('   ✅ storage-dual-write.test.mjs passed');
