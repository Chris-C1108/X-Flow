import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

async function loadFormatModule() {
    const result = buildSync({
        entryPoints: [path.join(ROOT_DIR, 'src/utils/Format.ts')],
        bundle: true,
        write: false,
        format: 'esm',
        platform: 'neutral',
    });
    const jsCode = result.outputFiles[0].text;
    const dataUrl = 'data:text/javascript;base64,' + Buffer.from(jsCode, 'utf8').toString('base64');
    return import(dataUrl);
}

const { escapeHtml, sanitizeHttpUrl, sanitizeCssUrl } = await loadFormatModule();

// 1. escapeHtml escapes HTML special characters and handles nullish/non-string input
{
    assert.equal(
        escapeHtml(`<img src="x" onerror='alert(1)'> &`),
        '&lt;img src=&quot;x&quot; onerror=&#39;alert(1)&#39;&gt; &amp;'
    );
    assert.equal(escapeHtml(null), '');
    assert.equal(escapeHtml(undefined), '');
    assert.equal(escapeHtml(42), '42');
}

// 2. sanitizeHttpUrl allows http/https/root-relative paths
{
    assert.equal(sanitizeHttpUrl('https://pbs.twimg.com/media/abc.jpg?name=large'), 'https://pbs.twimg.com/media/abc.jpg?name=large');
    assert.equal(sanitizeHttpUrl('http://example.com/v.mp4'), 'http://example.com/v.mp4');
    assert.equal(sanitizeHttpUrl('/api/media/123'), '/api/media/123');
}

// 3. sanitizeHttpUrl rejects dangerous schemes and protocol-relative URLs
{
    const malicious = [
        '',
        '   ',
        'javascript:alert(1)',
        'JAVASCRIPT:alert(document.cookie)',
        '  \tjavascript:void(0)',
        'data:text/html,<script>alert(1)</script>',
        'vbscript:msgbox(1)',
        'file:///etc/passwd',
        '//evil.example/steal.js',
        'ht tp://broken.example',
    ];
    for (const input of malicious) {
        assert.equal(sanitizeHttpUrl(input), '', `Expected rejection for: ${JSON.stringify(input)}`);
    }
}

// 4. sanitizeCssUrl rejects dangerous schemes and escapes quotes/parens
{
    assert.equal(sanitizeCssUrl('javascript:alert(1)'), '');
    assert.equal(sanitizeCssUrl('data:image/svg+xml,<svg/>'), '');
    assert.equal(
        sanitizeCssUrl('https://pbs.twimg.com/a(1)b.jpg'),
        'https://pbs.twimg.com/a\\(1\\)b.jpg'
    );
    const cssSafe = sanitizeCssUrl("https://example.com/a(b)'\"\\c.jpg");
    assert.ok(cssSafe.startsWith('https://example.com/'));
    assert.equal(/(?<!\\)["'()]/.test(cssSafe), false, 'Unescaped CSS delimiter must not remain');
}

console.log('   ✅ xss-sanitization.test.mjs passed');
