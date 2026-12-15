/**
 * X-Flow 自动化版本号原子递增脚本
 *
 * 职责：
 * 1. 严格遵循 SemVer 2.0.0 单调递增规范 (方案 A: X.Y.Z-beta.001 -> X.Y.Z)
 * 2. 支持默认测试版自增 (npm run bump)、转正发版 (npm run bump:release)、指定版本与 --dry-run
 * 3. 内置防版本倒退卫兵，原子同步 package.json、src/runtime/version.ts 与 README.md 版本徽章
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PKG_PATH = path.join(ROOT_DIR, 'package.json');
const VERSION_TS_PATH = path.join(ROOT_DIR, 'src/runtime/version.ts');
const README_PATH = path.join(ROOT_DIR, 'README.md');

/**
 * SemVer 2.0.0 解析器
 */
export function parseSemVer(v) {
    const raw = String(v).replace(/^v/i, '').trim();
    const [core, ...preParts] = raw.split('-');
    const prerelease = preParts.length > 0 ? preParts.join('-') : null;
    const coreNums = core.split('.').map((n) => parseInt(n, 10));
    while (coreNums.length < 3) coreNums.push(0);
    return {
        core: coreNums.slice(0, 3),
        prerelease: prerelease ? prerelease.split('.') : [],
    };
}

/**
 * SemVer 2.0.0 比对引擎 (防版本倒退卫兵)
 * @returns {number} 1 (v1 > v2) | -1 (v1 < v2) | 0 (v1 === v2)
 */
export function compareVersions(v1, v2) {
    const r1 = parseSemVer(v1);
    const r2 = parseSemVer(v2);
    for (let i = 0; i < 3; i += 1) {
        if (r1.core[i] > r2.core[i]) return 1;
        if (r1.core[i] < r2.core[i]) return -1;
    }
    if (r1.prerelease.length === 0 && r2.prerelease.length > 0) return 1;
    if (r1.prerelease.length > 0 && r2.prerelease.length === 0) return -1;
    if (r1.prerelease.length > 0 && r2.prerelease.length > 0) {
        const len = Math.max(r1.prerelease.length, r2.prerelease.length);
        for (let i = 0; i < len; i += 1) {
            const p1 = r1.prerelease[i];
            const p2 = r2.prerelease[i];
            if (p1 === undefined) return -1;
            if (p2 === undefined) return 1;
            const n1 = /^\d+$/.test(p1) ? parseInt(p1, 10) : null;
            const n2 = /^\d+$/.test(p2) ? parseInt(p2, 10) : null;
            if (n1 !== null && n2 !== null) {
                if (n1 > n2) return 1;
                if (n1 < n2) return -1;
            } else if (n1 !== null && n2 === null) {
                return -1;
            } else if (n1 === null && n2 !== null) {
                return 1;
            } else {
                const cmp = p1.localeCompare(p2);
                if (cmp !== 0) return cmp > 0 ? 1 : -1;
            }
        }
    }
    return 0;
}

/**
 * 计算下一版本（方案 A 标准）
 */
export function bumpPatch(version, isRelease = false) {
    const semverAlphaMatch = String(version).match(/^(\d+\.\d+\.\d+)-([a-zA-Z]+)\.(\d+)$/);
    if (semverAlphaMatch) {
        const base = semverAlphaMatch[1];
        const tag = semverAlphaMatch[2];
        if (isRelease) {
            return base;
        }
        const num = parseInt(semverAlphaMatch[3], 10) + 1;
        const width = Math.max(semverAlphaMatch[3].length, 3);
        const padded = String(num).padStart(width, '0');
        return `${base}-${tag}.${padded}`;
    }

    const legacyDashMatch = String(version).match(/^(\d+\.\d+\.\d+)-(\d+)$/);
    if (legacyDashMatch) {
        const base = legacyDashMatch[1];
        if (isRelease) {
            return base;
        }
        const num = parseInt(legacyDashMatch[2], 10) + 1;
        const width = Math.max(legacyDashMatch[2].length, 3);
        const padded = String(num).padStart(width, '0');
        return `${base}-beta.${padded}`;
    }

    const parts = String(version).split('.').map((n) => parseInt(n, 10));
    if (parts.length !== 3 || parts.some(Number.isNaN)) {
        throw new Error(`非法版本号格式: ${version}，期望格式如 6.3.5 或 6.3.5-beta.001`);
    }
    parts[2] += 1;
    if (isRelease) {
        return parts.join('.');
    }
    return `${parts.join('.')}-beta.001`;
}

export function run(argv = process.argv.slice(2)) {
    const flags = new Set(argv.filter((a) => a.startsWith('--')));
    const positional = argv.filter((a) => !a.startsWith('--'));
    const isRelease = flags.has('--release');
    const isDryRun = flags.has('--dry-run');

    const pkg = JSON.parse(fs.readFileSync(PKG_PATH, 'utf8'));
    const oldVersion = pkg.version;
    const targetVersion = positional[0] ? positional[0].trim() : bumpPatch(oldVersion, isRelease);

    if (!/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test(targetVersion)) {
        console.error(`❌ 非法目标版本号: ${targetVersion}`);
        process.exit(1);
    }

    const cmp = compareVersions(targetVersion, oldVersion);
    if (cmp <= 0) {
        console.error(`❌ [SemVer 防倒退阻断] 目标版本 ${targetVersion} 小于或等于当前版本 ${oldVersion}！`);
        console.error(`   依据 SemVer 2.0.0 规范，相同核心版本下正式版严格大于预发布版 (例如 6.3.4 > 6.3.4-beta.001)。`);
        console.error(`   若需开启新测试版，请使用更高核心版本号 (如 6.3.5-beta.001)。`);
        process.exit(1);
    }

    console.log(`🚀 ${isDryRun ? '[DRY-RUN] ' : ''}版本号流转校验: ${oldVersion} ➔ ${targetVersion}`);
    if (isDryRun) {
        console.log('   ✅ 防倒退校验通过（--dry-run 未修改任何文件）。');
        return targetVersion;
    }

    // 1. package.json
    pkg.version = targetVersion;
    fs.writeFileSync(PKG_PATH, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
    console.log(`  ✅ [1/3] package.json 已同步为 ${targetVersion}`);

    // 2. src/runtime/version.ts
    if (!fs.existsSync(VERSION_TS_PATH)) {
        throw new Error(`缺失版本常量文件: ${VERSION_TS_PATH}`);
    }
    let verTs = fs.readFileSync(VERSION_TS_PATH, 'utf8');
    const replacedVerTs = verTs.replace(
        /export const SCRIPT_VERSION = ['"][^'"]+['"];/,
        `export const SCRIPT_VERSION = '${targetVersion}';`
    );
    if (replacedVerTs === verTs && !verTs.includes(`'${targetVersion}'`)) {
        throw new Error('未能更新 src/runtime/version.ts 中的 SCRIPT_VERSION');
    }
    fs.writeFileSync(VERSION_TS_PATH, replacedVerTs, 'utf8');
    console.log(`  ✅ [2/3] src/runtime/version.ts 已同步为 ${targetVersion}`);

    // 3. README.md shields.io badge (optional match, hyphen escaped as --)
    if (fs.existsSync(README_PATH)) {
        const readme = fs.readFileSync(README_PATH, 'utf8');
        const escapedForShields = targetVersion.replace(/-/g, '--');
        const nextReadme = readme.replace(
            /badge\/Version-[^"&\s]+-blue\.svg/g,
            `badge/Version-${escapedForShields}-blue.svg`
        );
        if (nextReadme !== readme) {
            fs.writeFileSync(README_PATH, nextReadme, 'utf8');
            console.log(`  ✅ [3/3] README.md 版本徽章已同步为 ${targetVersion}`);
        } else {
            console.log('  ℹ️ [3/3] README.md 未检测到需更新的版本徽章。');
        }
    }

    console.log(`\n🎉 版本号 ${targetVersion} 原子同步完成！`);
    return targetVersion;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    run();
}
