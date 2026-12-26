import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

function stripComments(css) {
    return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

/**
 * Parse top-level CSS blocks while respecting nested braces inside @media / @supports rules.
 */
function parseBlocks(css) {
    const clean = stripComments(css);
    const blocks = [];
    let i = 0;

    while (i < clean.length) {
        const openIdx = clean.indexOf('{', i);
        if (openIdx === -1) break;
        const prelude = clean.slice(i, openIdx).trim();
        let depth = 1;
        let j = openIdx + 1;
        while (j < clean.length && depth > 0) {
            if (clean[j] === '{') depth += 1;
            else if (clean[j] === '}') depth -= 1;
            j += 1;
        }
        assert.equal(depth, 0, `Unclosed CSS block for prelude: ${prelude}`);
        const body = clean.slice(openIdx + 1, j - 1);
        blocks.push({ prelude, body, start: openIdx, end: j });
        i = j;
    }

    return blocks;
}

function parseDeclarations(body) {
    const map = new Map();
    for (const part of body.split(';')) {
        const colonIdx = part.indexOf(':');
        if (colonIdx === -1) continue;
        const prop = part.slice(0, colonIdx).trim().toLowerCase();
        const val = part.slice(colonIdx + 1).trim().replace(/\s+/g, ' ');
        if (prop) map.set(prop, val);
    }
    return map;
}

function splitSelectors(prelude) {
    return prelude.split(',').map((s) => s.trim().replace(/\s+/g, ' '));
}

function findRulesForSelector(css, selector) {
    const target = selector.trim().replace(/\s+/g, ' ');
    return parseBlocks(css).filter((b) => !b.prelude.startsWith('@') && splitSelectors(b.prelude).includes(target));
}

function getMergedDeclarations(css, selector) {
    const merged = new Map();
    for (const rule of findRulesForSelector(css, selector)) {
        for (const [prop, val] of parseDeclarations(rule.body)) {
            merged.set(prop, val);
        }
    }
    return merged;
}

const heroCardsCss = fs.readFileSync(path.join(ROOT_DIR, 'src/styles/02_components/_hero_cards.css'), 'utf8');
const panelsBadgesCss = fs.readFileSync(path.join(ROOT_DIR, 'src/styles/02_components/_panels_badges.css'), 'utf8');
const tiktokPlayerCss = fs.readFileSync(path.join(ROOT_DIR, 'src/styles/02_components/_tiktok_player.css'), 'utf8');
const responsiveCss = fs.readFileSync(path.join(ROOT_DIR, 'src/styles/03_responsive.css'), 'utf8');

// 1. .media-card base rule rests at opacity: 1 and uses backwards fill-mode
{
    const decls = getMergedDeclarations(heroCardsCss, '.media-card');
    assert.notEqual(decls.get('opacity'), '0', '.media-card base rule must not stay at opacity: 0');
    assert.equal(decls.get('opacity'), '1', '.media-card base rule must declare opacity: 1');
    const animation = decls.get('animation') || '';
    assert.match(animation, /\bcardRise\b/, '.media-card must animate with cardRise');
    assert.match(animation, /\bbackwards\b/, '.media-card cardRise animation must use backwards fill-mode');
}

// 2. Inactive drawers are hidden and non-interactive; active drawers are visible and interactive; z-index hierarchy preserved
{
    for (const baseSel of ['.tm-comment-panel', '.tm-author-panel']) {
        const inactive = getMergedDeclarations(panelsBadgesCss, baseSel);
        assert.equal(inactive.get('visibility'), 'hidden', `${baseSel} must default to visibility: hidden`);
        assert.equal(inactive.get('pointer-events'), 'none', `${baseSel} must default to pointer-events: none`);

        const active = getMergedDeclarations(panelsBadgesCss, `${baseSel}.active`);
        assert.equal(active.get('visibility'), 'visible', `${baseSel}.active must set visibility: visible`);
        assert.equal(active.get('pointer-events'), 'auto', `${baseSel}.active must set pointer-events: auto`);
    }

    const authorDecls = getMergedDeclarations(panelsBadgesCss, '.tm-author-panel');
    const topbarDecls = getMergedDeclarations(tiktokPlayerCss, '.tm-topbar');
    assert.equal(authorDecls.get('z-index'), 'var(--z-modal)', '.tm-author-panel must keep z-index: var(--z-modal)');
    assert.equal(topbarDecls.get('z-index'), 'var(--z-controls)', '.tm-topbar must keep z-index: var(--z-controls)');
}

// 3. @media (prefers-reduced-motion: reduce) ordering and declarations
{
    const topBlocks = parseBlocks(responsiveCss);
    const mobileIdx = topBlocks.findIndex((b) => /@media\s*\(\s*max-width\s*:\s*768px\s*\)/.test(b.prelude));
    const reducedIdx = topBlocks.findIndex((b) => /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/.test(b.prelude));
    assert.ok(mobileIdx !== -1, 'Expected @media (max-width: 768px) block');
    assert.ok(reducedIdx !== -1, 'Expected @media (prefers-reduced-motion: reduce) block');
    assert.ok(reducedIdx > mobileIdx, '@media (prefers-reduced-motion: reduce) must appear after @media (max-width: 768px)');

    const reducedBody = topBlocks[reducedIdx].body;

    const mediaCard = getMergedDeclarations(reducedBody, '.media-card');
    assert.equal(mediaCard.get('opacity'), '1', 'reduced-motion .media-card must explicitly set opacity: 1');

    for (const baseSel of ['.tm-comment-panel', '.tm-author-panel']) {
        const inactive = getMergedDeclarations(reducedBody, baseSel);
        assert.equal(inactive.get('opacity'), '0', `reduced-motion ${baseSel} must set opacity: 0`);
        assert.equal(inactive.get('visibility'), 'hidden', `reduced-motion ${baseSel} must set visibility: hidden`);
        assert.equal(inactive.get('pointer-events'), 'none', `reduced-motion ${baseSel} must set pointer-events: none`);

        const active = getMergedDeclarations(reducedBody, `${baseSel}.active`);
        assert.equal(active.get('opacity'), '1', `reduced-motion ${baseSel}.active must set opacity: 1`);
        assert.equal(active.get('visibility'), 'visible', `reduced-motion ${baseSel}.active must set visibility: visible`);
        assert.equal(active.get('pointer-events'), 'auto', `reduced-motion ${baseSel}.active must set pointer-events: auto`);
    }

    const siteSwitch = getMergedDeclarations(reducedBody, '.site-switch-dropdown');
    assert.equal(siteSwitch.get('transform'), 'translateX(-50%)', 'reduced-motion .site-switch-dropdown must preserve translateX(-50%) centering');
    assert.notEqual(siteSwitch.get('transform'), 'none', 'reduced-motion .site-switch-dropdown must not reset transform to none');

    const siteSwitchActive = getMergedDeclarations(reducedBody, '.site-switch-wrap.active .site-switch-dropdown');
    assert.equal(siteSwitchActive.get('transform'), 'translateX(-50%)', 'reduced-motion active .site-switch-dropdown must preserve translateX(-50%) centering');

    const mobileDropdown = getMergedDeclarations(reducedBody, '.mobile-dropdown');
    assert.match(mobileDropdown.get('transition') || '', /\bvisibility\b/, 'reduced-motion .mobile-dropdown must preserve visibility in transition');
}

console.log('   ✅ reduced-motion-css.test.mjs passed');
