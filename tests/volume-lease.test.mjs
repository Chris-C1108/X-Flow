import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

async function loadVolumeLeaseModule() {
    const result = buildSync({
        entryPoints: [path.join(ROOT_DIR, 'src/engine/VolumeLease.ts')],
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
    AUDIBLE_LEASE_MS,
    checkShouldDefaultMute,
    VolumeLeaseController,
} = await loadVolumeLeaseModule();

function createMockStores() {
    const gmMap = new Map();
    const lsMap = new Map();
    globalThis.GM_getValue = (k, def) => (gmMap.has(k) ? gmMap.get(k) : def);
    globalThis.GM_setValue = (k, v) => { gmMap.set(k, v); };
    globalThis.GM_deleteValue = (k) => { gmMap.delete(k); };
    globalThis.localStorage = {
        getItem: (k) => (lsMap.has(k) ? lsMap.get(k) : null),
        setItem: (k, v) => { lsMap.set(k, String(v)); },
        removeItem: (k) => { lsMap.delete(k); },
    };
    return { gmMap, lsMap };
}

// 1. Cold start with no prior audible lease -> muted
{
    assert.equal(checkShouldDefaultMute({
        lease: { lastUnmutedTime: 0, lastExplicitMuteTime: 0 },
        localAudibleTime: 0,
        now: 1_000_000,
    }), true);
}

// 2. Active lease within 5 minutes -> unmuted
{
    const now = 1_000_000;
    assert.equal(checkShouldDefaultMute({
        lease: { lastUnmutedTime: now - 60_000, lastExplicitMuteTime: 0 },
        localAudibleTime: 0,
        now,
    }), false);
}

// 3. Expired lease (> 5 minutes) -> muted
{
    const now = 1_000_000;
    assert.equal(checkShouldDefaultMute({
        lease: { lastUnmutedTime: now - AUDIBLE_LEASE_MS - 1, lastExplicitMuteTime: 0 },
        localAudibleTime: 0,
        now,
    }), true);
}

// 4. Dual-timestamp causal override: newer explicit mute overrides older audible lease
{
    const now = 1_000_000;
    assert.equal(checkShouldDefaultMute({
        lease: { lastUnmutedTime: now - 30_000, lastExplicitMuteTime: now - 10_000 },
        localAudibleTime: now - 20_000,
        now,
    }), true);
}

// 5. Newer localAudibleTime overrides older remote explicit mute
{
    const now = 1_000_000;
    assert.equal(checkShouldDefaultMute({
        lease: { lastUnmutedTime: now - 60_000, lastExplicitMuteTime: now - 30_000 },
        localAudibleTime: now - 5_000,
        now,
    }), false);
}

// 6. VolumeLeaseController discrete checkpoints persist via GM + localStorage without polling
{
    const stores = createMockStores();
    const controller = new VolumeLeaseController();
    const t0 = 5_000_000;

    assert.equal(controller.shouldDefaultMute(t0), true);
    controller.recordAudible(t0);
    assert.equal(controller.shouldDefaultMute(t0 + 60_000), false);
    assert.ok(stores.gmMap.has('xflow_volume_lease_v1'));

    controller.recordExplicitMute(t0 + 90_000);
    assert.equal(controller.shouldDefaultMute(t0 + 95_000), true);

    controller.recordBackgroundLeave(true, t0 + 100_000);
    assert.equal(controller.shouldDefaultMute(t0 + 110_000), false);

    controller.recordBackgroundLeave(false, t0 + 120_000);
    assert.equal(controller.getLocalAudibleTime(), 0);
}

console.log('   ✅ volume-lease.test.mjs passed');
