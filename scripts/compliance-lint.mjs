/**
 * X-Flow Compliance & Architecture Linter (7-Gate)
 *
 * 严格遵从 GreasyFork & SleazyFork 平台规范与 Userscript SPA 架构红线：
 * [1/7] 产物体积预算审计 (< 1.8 MB 硬红线, > 500 KiB 告警)
 * [2/7] 零遥测与禁止依赖审计 (无外部分析域名、无 rollup-plugin-obfuscator)
 * [3/7] Userscript Header 与 .meta.js 强一致及分支语义匹配
 * [4/7] AST 语法解析与反混淆审查 (禁 ASI 断句、禁 packer / _0x 混淆)
 * [5/7] CSS 治理与 Shadow Host 可见性棘轮 (禁 tailwind、放行 xflow-confirm-dialog、锁死 !important / 内联样式上限)
 * [6/7] 剪贴板单一入口静态门禁 (除 Clipboard.ts 外严禁裸调 clipboard / execCommand('copy'))
 * [7/7] AGENTS.md 24KB 截断红线与过时遥测指令清理校验
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as acorn from 'acorn';
import { transformSync } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_FILE = path.join(ROOT_DIR, 'dist/userscript/x-flow.user.js');
const META_FILE = path.join(ROOT_DIR, 'dist/userscript/x-flow.meta.js');
const PKG_FILE = path.join(ROOT_DIR, 'package.json');
const AGENTS_FILE = path.join(ROOT_DIR, 'AGENTS.md');
const STYLES_DIR = path.join(ROOT_DIR, 'src/styles');

const BLOCKED_DOMAINS = [
    'telemetry.x-flow.ccwu.cc',
    'xflow-telemetry',
    'google-analytics.com',
    'hotjar.com',
    'segment.io',
    'mixpanel.com',
    'clarity.ms',
];

const MAX_ALLOWED_SIZE_BYTES = 1.8 * 1024 * 1024;
const WARN_SIZE_BYTES = 500 * 1024;
const REQUIRED_NAMESPACE = 'xflow.loadingi.local';
const MAX_ALLOWED_IMPORTANT = 25;
const MAX_ALLOWED_INLINE_STYLES = 6;
const MAX_AGENTS_BYTES = 22000;

function collectFiles(dir, ext) {
    const results = [];
    if (!fs.existsSync(dir)) return results;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            results.push(...collectFiles(fullPath, ext));
        } else if (entry.name.endsWith(ext)) {
            results.push(fullPath);
        }
    }
    return results;
}

function runCheck() {
    console.log('====================================================');
    console.log('🛡️  开始执行 X-Flow 生产合规与架构安全门禁 (7-Gate)');
    console.log('====================================================\n');

    let hasErrors = false;
    let hasWarnings = false;

    if (!fs.existsSync(DIST_FILE)) {
        console.error('❌ 致命错误: 未找到构建产物 ' + DIST_FILE);
        console.error('   请先执行 npm run build 进行打包。\n');
        process.exit(1);
    }

    const code = fs.readFileSync(DIST_FILE, 'utf8');
    const pkg = JSON.parse(fs.readFileSync(PKG_FILE, 'utf8'));

    // [1/7] Bundle Size Budget
    const stat = fs.statSync(DIST_FILE);
    const sizeKB = (stat.size / 1024).toFixed(2);
    console.log(`📦 [1/7] 产物体积审核: ${sizeKB} KiB (${stat.size} 字节)`);
    if (stat.size > MAX_ALLOWED_SIZE_BYTES) {
        console.error(`   ❌ 严重违规: 产物大小超过 1.8 MB 上限 (当前 ${sizeKB} KiB)！触碰平台 2.0 MB 封禁线。`);
        hasErrors = true;
    } else if (stat.size > WARN_SIZE_BYTES) {
        console.warn('   ⚠️ 体积警告: 产物超过 500 KB 推荐预算线，建议关注。');
        hasWarnings = true;
    } else {
        console.log('   ✅ 体积健康，完全处于安全预算内。');
    }

    // [2/7] Zero Telemetry & Forbidden Build Deps
    console.log('\n🌐 [2/7] 零遥测端点与禁用混淆依赖审计:');
    const matchedBlacklist = BLOCKED_DOMAINS.filter((d) => code.includes(d));
    const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
    const forbiddenDeps = ['rollup-plugin-obfuscator', 'javascript-obfuscator'].filter((d) => d in allDeps);
    if (matchedBlacklist.length > 0) {
        console.error('   ❌ 严重违规: 检测到未授权追踪或历史违规域名:');
        matchedBlacklist.forEach((d) => console.error('      - ' + d));
        hasErrors = true;
    }
    if (forbiddenDeps.length > 0) {
        console.error(`   ❌ 严重违规: package.json 仍包含平台禁止的混淆依赖: ${forbiddenDeps.join(', ')}`);
        hasErrors = true;
    }
    if (matchedBlacklist.length === 0 && forbiddenDeps.length === 0) {
        console.log('   ✅ 零外部追踪端点、无混淆插件依赖，100% 纯本地运行。');
    }

    // [3/7] Userscript Header & .meta.js Integrity
    console.log('\n📋 [3/7] Userscript Header 与分支语义一致性审计:');
    const headerMatch = code.match(/^([\s\S]*?\/\/ ==\/UserScript==)/);
    const userHeader = headerMatch ? headerMatch[1].trim() : '';

    if (!fs.existsSync(META_FILE)) {
        console.error(`   ❌ 缺失元信息伴生文件: ${META_FILE}`);
        hasErrors = true;
    }
    const meta = fs.existsSync(META_FILE) ? fs.readFileSync(META_FILE, 'utf8').trim() : userHeader;
    if (fs.existsSync(META_FILE) && meta !== userHeader) {
        console.error('   ❌ x-flow.meta.js 与 x-flow.user.js 头部元数据不一致！');
        hasErrors = true;
    }

    const nsMatch = meta.match(/@namespace\s+(\S+)/);
    const currentNs = nsMatch ? nsMatch[1] : '';
    if (currentNs !== REQUIRED_NAMESPACE) {
        console.error(`   ❌ 严重违规: @namespace 不符合红线！期望: ${REQUIRED_NAMESPACE}，实际: ${currentNs}`);
        hasErrors = true;
    } else {
        console.log(`   ✅ @namespace 一致 (${REQUIRED_NAMESPACE})`);
    }

    const verMatch = meta.match(/@version\s+(\S+)/);
    const currentVer = verMatch ? verMatch[1] : '';
    if (currentVer !== pkg.version) {
        console.error(`   ❌ 版本不匹配: package.json 为 ${pkg.version}，元数据头为 ${currentVer}`);
        hasErrors = true;
    } else {
        console.log(`   ✅ @version 一致 (${currentVer})`);
    }

    const expectedBranch = String(pkg.version).includes('-') ? 'dev' : 'master';
    const expectedDownloadUrl = `https://raw.githubusercontent.com/Chris-C1108/X-Flow/${expectedBranch}/dist/userscript/x-flow.user.js`;
    const expectedUpdateUrl = `https://raw.githubusercontent.com/Chris-C1108/X-Flow/${expectedBranch}/dist/userscript/x-flow.meta.js`;
    const downloadLine = (meta.match(/@downloadURL\s+(\S+)/) || [])[1] || '';
    const updateLine = (meta.match(/@updateURL\s+(\S+)/) || [])[1] || '';

    if (downloadLine !== expectedDownloadUrl || updateLine !== expectedUpdateUrl) {
        console.error(`   ❌ 更新地址分支语义错配 (${expectedBranch} 通道):`);
        console.error(`      期望 @downloadURL: ${expectedDownloadUrl} (实际: ${downloadLine || '缺失'})`);
        console.error(`      期望 @updateURL  : ${expectedUpdateUrl} (实际: ${updateLine || '缺失'})`);
        hasErrors = true;
    } else if (/jsdelivr\.net|github\.com\/.*\/(?:blob|tree)\//i.test(`${downloadLine} ${updateLine}`)) {
        console.error('   ❌ 更新地址严禁使用 jsdelivr 或 GitHub HTML blob/tree 路径！');
        hasErrors = true;
    } else {
        console.log(`   ✅ @downloadURL / @updateURL 分支语义与直链匹配 (${expectedBranch})`);
    }

    const targetHosts = ['pektino.com', 'x-ero-anime.com', 'truvaze.com', 'twihub.net'];
    const missingMatches = [];
    for (const host of targetHosts) {
        const apexMatch = `*://${host}/*`;
        const wildMatch = `*://*.${host}/*`;
        if (!meta.includes(apexMatch)) missingMatches.push(apexMatch);
        if (!meta.includes(wildMatch)) missingMatches.push(wildMatch);
    }
    if (missingMatches.length > 0) {
        console.warn('   ⚠️ 规则警告: 缺失根域名直接匹配:');
        missingMatches.forEach((m) => console.warn('      - ' + m));
        hasWarnings = true;
    } else {
        console.log('   ✅ 关键目标站的根域名与泛子域名匹配规则完整覆盖。');
    }

    // [4/7] AST & Anti-Obfuscation Audit
    console.log('\n🔍 [4/7] AST 语法健康与反混淆审计:');
    if (code.includes('"use strict"(function') || code.includes("'use strict'(function")) {
        console.error('   ❌ 致命语法错误: 检测到 "use strict" 缺少分号，将导致浏览器抛出 TypeError！');
        hasErrors = true;
    } else {
        console.log('   ✅ 严格模式包装语法完整有效。');
    }

    const headerEndIdx = code.indexOf('// ==/UserScript==');
    const bodyCode = headerEndIdx !== -1 ? code.slice(headerEndIdx + '// ==/UserScript=='.length) : code;

    if (/eval\s*\(\s*function\s*\(\s*p\s*,\s*a\s*,\s*c\s*,\s*k/i.test(bodyCode)) {
        console.error('   ❌ 检测到 Packer eval(function(p,a,c,k...)) 违规压缩/混淆特征！');
        hasErrors = true;
    }
    const hexIdHits = bodyCode.match(/\b_0x[0-9a-f]{4,}\b/gi) || [];
    if (hexIdHits.length >= 5) {
        console.error(`   ❌ 检测到疑似十六进制混淆标识符 (${hexIdHits.length} 处 _0x...)，违反平台透明可审计原则！`);
        hasErrors = true;
    } else {
        console.log('   ✅ 代码无 Packer / _0x 十六进制混淆特征。');
    }

    try {
        acorn.parse(bodyCode, {
            ecmaVersion: 'latest',
            sourceType: 'script',
        });
        console.log('   ✅ AST 语法分析成功通过，无语法解析阻断。');
    } catch (parseErr) {
        console.error('   ❌ AST 解析失败: ' + parseErr.message);
        hasErrors = true;
    }

    // [5/7] CSS Governance & Shadow Host Visibility Ratchet
    console.log('\n🎨 [5/7] CSS 架构规范与 Shadow Host 可见性棘轮:');
    const tsFiles = collectFiles(path.join(ROOT_DIR, 'src'), '.ts');
    const tailwindPath = path.join(ROOT_DIR, 'src/styles/tailwind.css');
    const tailwindImports = tsFiles.filter((f) => /tailwind/i.test(fs.readFileSync(f, 'utf8')));
    if (fs.existsSync(tailwindPath) || tailwindImports.length > 0) {
        console.error('   ❌ 严禁引入 Tailwind CSS 或保留 dead tailwind.css 文件！');
        hasErrors = true;
    }

    const cssFiles = collectFiles(STYLES_DIR, '.css');
    if (cssFiles.length === 0) {
        console.error('   ❌ 未找到任何 src/styles/*.css 样式文件！');
        hasErrors = true;
    }
    const cssContent = cssFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
    if (!cssContent.includes(':not(xflow-confirm-dialog)')) {
        console.error('   ❌ src/styles/**/*.css 的 body > :not(...) 屏蔽规则未豁免 Shadow Host <xflow-confirm-dialog>！');
        hasErrors = true;
    } else {
        console.log(`   ✅ Shadow Host <xflow-confirm-dialog> 已在宿主屏蔽规则中正确豁免 (${cssFiles.length} 个分层 CSS 文件)。`);
    }

    const cssDeclOnly = cssContent.replace(/\/\*[\s\S]*?\*\//g, '');
    const impCount = (cssDeclOnly.match(/!important/g) || []).length;
    if (impCount > MAX_ALLOWED_IMPORTANT) {
        console.error(`   ❌ CSS !important 超标: 当前 ${impCount} 处 > 基线棘轮 ${MAX_ALLOWED_IMPORTANT} 处！`);
        hasErrors = true;
    } else {
        console.log(`   ✅ !important 数量受控 (${impCount} / 棘轮上限 ${MAX_ALLOWED_IMPORTANT})`);
    }

    let totalInlineStyles = 0;
    for (const f of tsFiles) {
        const src = fs.readFileSync(f, 'utf8');
        const matches = src.match(/style\s*=\s*["'`][^"'`]*["'`]/gi) || [];
        totalInlineStyles += matches.length;
    }
    if (totalInlineStyles > MAX_ALLOWED_INLINE_STYLES) {
        console.error(`   ❌ TS 模板内联 style="..." 超标: 当前 ${totalInlineStyles} 处 > 基线棘轮 ${MAX_ALLOWED_INLINE_STYLES} 处！`);
        hasErrors = true;
    } else {
        console.log(`   ✅ TS 模板行内样式受控 (${totalInlineStyles} / 棘轮上限 ${MAX_ALLOWED_INLINE_STYLES})`);
    }

    // [6/7] Single Clipboard Entrypoint Static Gate
    console.log('\n📋 [6/7] 剪贴板单一入口静态门禁:');
    const clipboardViolations = [];
    const forbiddenClipboardPatterns = [
        { label: 'GM_setClipboard', re: /\bGM_setClipboard\b/ },
        { label: 'GM.setClipboard', re: /\bGM\s*\??\.\s*setClipboard\b/ },
        { label: 'navigator.clipboard.write*', re: /\bnavigator\s*\??\.\s*clipboard\s*\??\.\s*write(?:Text)?\b/ },
        { label: "execCommand('copy')", re: /\bexecCommand\s*\(\s*['"]copy['"]\s*\)/ },
    ];

    for (const f of tsFiles) {
        const rel = path.relative(ROOT_DIR, f).replace(/\\/g, '/');
        if (rel === 'src/utils/Clipboard.ts' || rel === 'src/runtime/global.d.ts') continue;
        const raw = fs.readFileSync(f, 'utf8');
        const transformed = transformSync(raw, {
            loader: 'ts',
            legalComments: 'none',
            minifyWhitespace: false,
        }).code;
        const hits = forbiddenClipboardPatterns.filter((p) => p.re.test(transformed)).map((p) => p.label);
        if (hits.length > 0) {
            clipboardViolations.push(`${rel} (${hits.join(', ')})`);
        }
    }
    if (clipboardViolations.length > 0) {
        console.error(`   ❌ 严禁在 src/utils/Clipboard.ts 之外直接调用底层剪贴板 API (请统一调用 copyToClipboard): ${clipboardViolations.join('; ')}`);
        hasErrors = true;
    } else {
        console.log('   ✅ 剪贴板单一入口门禁通过: 全项目复制已收口至 src/utils/Clipboard.ts。');
    }

    // [7/7] AGENTS.md 24KB Truncation & Stale Telemetry Guard
    console.log('\n📜 [7/7] AGENTS.md 24KB 截断红线与过时遥测指令审计:');
    if (!fs.existsSync(AGENTS_FILE)) {
        console.error('   ❌ 缺失根目录 AGENTS.md 系统宪法文件！');
        hasErrors = true;
    } else {
        const agentsContent = fs.readFileSync(AGENTS_FILE, 'utf8');
        const agentsBytes = Buffer.byteLength(agentsContent, 'utf8');
        if (agentsBytes > MAX_AGENTS_BYTES) {
            console.error(`   ❌ AGENTS.md 体积超限 (${agentsBytes} 字节 > ${MAX_AGENTS_BYTES} 字节安全上限，将触发 24KB 静默截断)！`);
            hasErrors = true;
        } else {
            console.log(`   ✅ AGENTS.md 体积健康 (${agentsBytes} 字节 / 上限 ${MAX_AGENTS_BYTES} 字节)`);
        }
        if (/^##\s+Telemetry\s*&\s*Event\s*Tracking/im.test(agentsContent)) {
            console.error('   ❌ AGENTS.md 仍残留已废止的 "Telemetry & Event Tracking" 强制遥测章节！');
            hasErrors = true;
        } else {
            console.log('   ✅ AGENTS.md 已彻底清除过时遥测强制规范。');
        }
    }

    console.log('\n====================================================');
    if (hasErrors) {
        console.error('🛑 门禁审查失败: 发现违规或致命错误，发布流程已强制阻断！');
        process.exit(1);
    } else if (hasWarnings) {
        console.log('⚠️ 门禁审查通过，但存在优化警告。');
        process.exit(0);
    } else {
        console.log('🎉 门禁审查全项通过: 代码纯净、透明、合规，准予发布！');
        process.exit(0);
    }
}

runCheck();
