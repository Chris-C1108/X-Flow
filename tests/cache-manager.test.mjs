import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

async function loadCacheManagerModule() {
    const result = buildSync({
        entryPoints: [path.join(ROOT_DIR, 'src/api/CacheManager.ts')],
        bundle: true,
        write: false,
        format: 'esm',
        platform: 'neutral',
    });
    const jsCode = result.outputFiles[0].text;
    const dataUrl = 'data:text/javascript;base64,' + Buffer.from(jsCode, 'utf8').toString('base64');
    return import(dataUrl);
}

const { CacheManager, STORAGE_CACHE_PREFIX } = await loadCacheManagerModule();

function createMockSessionStorage() {
    const map = new Map();
    return {
        map,
        getItem(k) {
            return map.has(k) ? map.get(k) : null;
        },
        setItem(k, v) {
            map.set(k, String(v));
        },
        removeItem(k) {
            map.delete(k);
        },
    };
}

function makeQuery(range, extra = {}) {
    return { isAnimeOnly: false, range, sort: 'favorite', perPage: 50, ...extra };
}

function makeEntry(id, updatedAt = Date.now()) {
    return { items: [{ id }], nextCursor: 'next', hasMore: true, updatedAt };
}

// 1. CacheManager must NEVER invoke GM_getValue / GM_setValue / GM_deleteValue
{
    let gmCalled = false;
    globalThis.GM_getValue = () => { gmCalled = true; throw new Error('GM_getValue must not be called'); };
    globalThis.GM_setValue = () => { gmCalled = true; throw new Error('GM_setValue must not be called'); };
    globalThis.GM_deleteValue = () => { gmCalled = true; throw new Error('GM_deleteValue must not be called'); };

    const ss = createMockSessionStorage();
    const cache = new CacheManager(ss, 20);
    const q = makeQuery('daily');
    cache.set(q, makeEntry('v1'));

    assert.equal(gmCalled, false);
    assert.ok(ss.map.has(STORAGE_CACHE_PREFIX + cache.makeKey(q)));
    assert.deepEqual(cache.get(q).items, [{ id: 'v1' }]);
}

// 2. Fresh instance hydrates from sessionStorage
{
    const ss = createMockSessionStorage();
    const c1 = new CacheManager(ss, 20);
    const q = makeQuery('weekly');
    c1.set(q, makeEntry('v2'));

    const c2 = new CacheManager(ss, 20);
    const hit = c2.get(q);
    assert.ok(hit);
    assert.deepEqual(hit.items, [{ id: 'v2' }]);
}

// 3. Expiration performs REAL removeItem (no null tombstone)
{
    const ss = createMockSessionStorage();
    const cache = new CacheManager(ss, 20);
    const q = makeQuery('monthly');
    const storageKey = STORAGE_CACHE_PREFIX + cache.makeKey(q);
    ss.setItem(storageKey, JSON.stringify(makeEntry('old', Date.now() - 10 * 60_000)));

    assert.equal(cache.get(q, 5 * 60_000), null);
    assert.equal(ss.map.has(storageKey), false, 'Expired cache entry must be removed via removeItem');
}

// 4. LRU eviction at max 20 entries and recency refresh on get()
{
    const ss = createMockSessionStorage();
    const cache = new CacheManager(ss, 20);

    for (let i = 0; i < 20; i += 1) {
        cache.set(makeQuery(`r${i}`), makeEntry(`id-${i}`));
    }

    // Touch r0 so r0 becomes MRU and r1 becomes oldest
    assert.deepEqual(cache.get(makeQuery('r0')).items, [{ id: 'id-0' }]);

    // Write 5 new entries -> should evict r1..r5, keep r0
    for (let i = 20; i < 25; i += 1) {
        cache.set(makeQuery(`r${i}`), makeEntry(`id-${i}`));
    }

    const freshReader = new CacheManager(ss, 20);
    assert.ok(freshReader.get(makeQuery('r0')), 'Recently accessed entry r0 must survive LRU eviction');
    for (let i = 1; i <= 5; i += 1) {
        assert.equal(freshReader.get(makeQuery(`r${i}`)), null, `Oldest entry r${i} should be evicted`);
        assert.equal(ss.map.has(STORAGE_CACHE_PREFIX + cache.makeKey(makeQuery(`r${i}`))), false);
    }
    assert.ok(freshReader.get(makeQuery('r24')));
}

// 5. Private mode throwing sessionStorage degrades cleanly to memory-only
{
    const throwingStorage = {
        getItem() { throw new Error('SecurityError'); },
        setItem() { throw new Error('QuotaExceededError'); },
        removeItem() { throw new Error('SecurityError'); },
    };
    const cache = new CacheManager(throwingStorage, 20);
    const q = makeQuery('all');
    cache.set(q, makeEntry('mem-only'));
    assert.deepEqual(cache.get(q).items, [{ id: 'mem-only' }]);
    cache.delete(q);
    assert.equal(cache.get(q), null);
}

console.log('   ✅ cache-manager.test.mjs passed');
