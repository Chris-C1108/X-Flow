import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

async function loadModule(entryRelPath) {
    const result = buildSync({
        entryPoints: [path.join(ROOT_DIR, entryRelPath)],
        bundle: true,
        write: false,
        format: 'esm',
        platform: 'neutral',
    });
    const jsCode = result.outputFiles[0].text;
    const dataUrl = 'data:text/javascript;base64,' + Buffer.from(jsCode, 'utf8').toString('base64');
    return import(dataUrl);
}

const { TRANSLATIONS, LABEL_KEY_MAP, setLang, t, tFormat, tLabel } = await loadModule('src/utils/i18n.ts');
const { formatCount } = await loadModule('src/utils/Format.ts');

const EXPECTED_LANGS = ['zh-CN', 'zh-TW', 'ja', 'ko', 'en', 'vi'];

// 1. All 6 languages exist and have 100% identical key sets with non-empty values
{
    assert.deepEqual(Object.keys(TRANSLATIONS).sort(), [...EXPECTED_LANGS].sort());
    const baseKeys = Object.keys(TRANSLATIONS['zh-CN']).sort();

    for (const lang of EXPECTED_LANGS) {
        const dict = TRANSLATIONS[lang];
        const keys = Object.keys(dict).sort();
        assert.deepEqual(keys, baseKeys, `Language "${lang}" key set must match zh-CN exactly`);

        for (const key of keys) {
            assert.equal(typeof dict[key], 'string', `${lang}.${key} must be a string`);
            assert.ok(dict[key].trim().length > 0, `${lang}.${key} must not be empty`);
        }
    }
}

// 2. Every LABEL_KEY_MAP target exists in TRANSLATIONS
{
    const baseKeys = new Set(Object.keys(TRANSLATIONS['zh-CN']));
    for (const [label, key] of Object.entries(LABEL_KEY_MAP)) {
        assert.ok(baseKeys.has(key), `LABEL_KEY_MAP["${label}"] -> "${key}" missing from TRANSLATIONS`);
    }

    setLang('en');
    assert.equal(tLabel('下载最多'), 'Most Downloaded');
    assert.equal(tLabel('宝藏视频'), 'Hidden Gems');
    assert.equal(tLabel('急上升'), 'Rising');
}

// 3. tFormat substitutes parameterized tokens
{
    setLang('en');
    assert.equal(
        tFormat('markDownloadedMessage', { count: 7 }),
        'Copied 7 video links. Mark these videos as downloaded?'
    );
    setLang('zh-CN');
    assert.equal(t('confirmYes'), '是');
}

// 4. formatCount localizes units across all 6 languages
{
    assert.equal(formatCount(15000, 'zh-CN'), '1.5万');
    assert.equal(formatCount(200000000, 'zh-CN'), '2亿');
    assert.equal(formatCount(15000, 'zh-TW'), '1.5萬');
    assert.equal(formatCount(200000000, 'zh-TW'), '2億');
    assert.equal(formatCount(15000, 'ja'), '1.5万');
    assert.equal(formatCount(200000000, 'ja'), '2億');
    assert.equal(formatCount(15000, 'ko'), '1.5만');
    assert.equal(formatCount(200000000, 'ko'), '2억');
    assert.equal(formatCount(1500, 'en'), '1.5K');
    assert.equal(formatCount(2500000, 'en'), '2.5M');
    assert.equal(formatCount(3500000000, 'vi'), '3.5B');
}

console.log('   ✅ i18n-completeness.test.mjs passed');
