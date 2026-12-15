import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSemVer, compareVersions, bumpPatch } from '../scripts/bump-version.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const BUMP_SCRIPT = path.join(ROOT_DIR, 'scripts/bump-version.mjs');

// 1. parseSemVer
assert.deepEqual(parseSemVer('v6.3.4'), { core: [6, 3, 4], prerelease: [] });
assert.deepEqual(parseSemVer('6.3.5-beta.001'), { core: [6, 3, 5], prerelease: ['beta', '001'] });

// 2. compareVersions strict SemVer 2.0.0 monotonicity
assert.equal(compareVersions('6.3.5-beta.001', '6.3.4'), 1);
assert.equal(compareVersions('6.3.5-beta.002', '6.3.5-beta.001'), 1);
assert.equal(compareVersions('6.3.5-beta.010', '6.3.5-beta.002'), 1);
assert.equal(compareVersions('6.3.5', '6.3.5-beta.002'), 1);
assert.equal(compareVersions('6.3.4-beta.001', '6.3.4'), -1, '正式版优先级必须严格高于同名预发布版');
assert.equal(compareVersions('6.3.5-beta.001', '6.3.5-alpha.999'), 1);
assert.equal(compareVersions('6.3.4', '6.3.4'), 0);

// 3. bumpPatch Plan A lifecycle
assert.equal(bumpPatch('6.3.4', false), '6.3.5-beta.001');
assert.equal(bumpPatch('6.3.5-beta.001', false), '6.3.5-beta.002');
assert.equal(bumpPatch('6.3.5-beta.009', false), '6.3.5-beta.010');
assert.equal(bumpPatch('6.3.5-beta.010', true), '6.3.5');
assert.equal(bumpPatch('6.3.5', true), '6.3.6');

// 4. CLI --dry-run & anti-regression guard
const currentVersion = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8')).version;
const expectedBeta = bumpPatch(currentVersion, false);
const expectedRelease = bumpPatch(currentVersion, true);

const nextBeta = spawnSync(process.execPath, [BUMP_SCRIPT, '--dry-run'], { cwd: ROOT_DIR, encoding: 'utf8' });
assert.equal(nextBeta.status, 0, nextBeta.stderr);
assert.equal(nextBeta.stdout.includes(`${currentVersion} ➔ ${expectedBeta}`), true, nextBeta.stdout);

const nextRelease = spawnSync(process.execPath, [BUMP_SCRIPT, '--release', '--dry-run'], { cwd: ROOT_DIR, encoding: 'utf8' });
assert.equal(nextRelease.status, 0, nextRelease.stderr);
assert.equal(nextRelease.stdout.includes(`${currentVersion} ➔ ${expectedRelease}`), true, nextRelease.stdout);

const regression = spawnSync(process.execPath, [BUMP_SCRIPT, '6.3.4-beta.001', '--dry-run'], { cwd: ROOT_DIR, encoding: 'utf8' });
assert.notEqual(regression.status, 0, '倒退到 6.3.4-beta.001 必须被防倒退卫兵阻断');

const sameVersion = spawnSync(process.execPath, [BUMP_SCRIPT, currentVersion, '--dry-run'], { cwd: ROOT_DIR, encoding: 'utf8' });
assert.notEqual(sameVersion.status, 0, `相同版本号 ${currentVersion} 必须被防倒退卫兵阻断`);

console.log('   ✅ semver-bump.test.mjs passed');
