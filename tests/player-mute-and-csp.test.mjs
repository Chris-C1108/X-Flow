import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

function stripComments(css) {
    return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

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
        blocks.push({ prelude, body });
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

function getMergedDeclarations(css, selector) {
    const target = selector.trim().replace(/\s+/g, ' ');
    const merged = new Map();
    for (const rule of parseBlocks(css).filter((b) => !b.prelude.startsWith('@') && splitSelectors(b.prelude).includes(target))) {
        for (const [prop, val] of parseDeclarations(rule.body)) {
            merged.set(prop, val);
        }
    }
    return merged;
}

// 1. Mobile mute button visibility & desktop/mobile red muted highlight CSS assertions
{
    const responsiveCss = fs.readFileSync(path.join(ROOT_DIR, 'src/styles/03_responsive.css'), 'utf8');
    const tiktokPlayerCss = fs.readFileSync(path.join(ROOT_DIR, 'src/styles/02_components/_tiktok_player.css'), 'utf8');

    const mobileBlock = parseBlocks(responsiveCss).find((b) => /@media\s*\(\s*max-width\s*:\s*768px\s*\)/.test(b.prelude));
    assert.ok(mobileBlock, 'Expected @media (max-width: 768px) block');

    const mobileVolWrap = getMergedDeclarations(mobileBlock.body, '.tm-volume-wrap');
    assert.equal(mobileVolWrap.get('display'), 'flex', 'mobile .tm-volume-wrap must be display: flex (not none)');
    assert.notEqual(mobileVolWrap.get('display'), 'none');

    const mobileVolSlider = getMergedDeclarations(mobileBlock.body, '.tm-vol-slider-wrap');
    assert.equal(mobileVolSlider.get('display'), 'none', 'mobile .tm-vol-slider-wrap must stay hidden');

    const mobileVolBtn = getMergedDeclarations(mobileBlock.body, '.tm-vol-btn');
    assert.equal(mobileVolBtn.get('width'), '44px', 'mobile .tm-vol-btn width must be 44px');
    assert.equal(mobileVolBtn.get('height'), '44px', 'mobile .tm-vol-btn height must be 44px');

    const mutedBtn = getMergedDeclarations(tiktokPlayerCss, '.tm-vol-btn.is-muted');
    assert.equal(mutedBtn.get('background-color'), '#ff3b30', '.tm-vol-btn.is-muted must use Miss_Player Apple red background #ff3b30');
    assert.equal(mutedBtn.get('color'), '#ffffff', '.tm-vol-btn.is-muted must use pure white icon color #ffffff');
    assert.match(mutedBtn.get('border-color') || '', /255,\s*59,\s*48/, '.tm-vol-btn.is-muted border-color must match red ring');

    const mutedBtnSvg = getMergedDeclarations(tiktokPlayerCss, '.tm-vol-btn.is-muted svg');
    assert.equal(mutedBtnSvg.get('stroke'), '#ffffff', '.tm-vol-btn.is-muted svg stroke must be #ffffff');

    const idleMutedWrap = getMergedDeclarations(tiktokPlayerCss, '#tm-tiktok-modal.tm-idle .tm-volume-wrap.is-muted');
    assert.equal(idleMutedWrap.get('pointer-events'), 'auto', 'muted volume wrap must stay interactive during idle');
}

// 2. CSP media-src allows https: in both injection sites of src/main.ts
{
    const mainTs = fs.readFileSync(path.join(ROOT_DIR, 'src/main.ts'), 'utf8');
    const mediaSrcMatches = mainTs.match(/media-src\s+[^;]+;/g) || [];
    assert.equal(mediaSrcMatches.length, 2, 'src/main.ts must define media-src in both _htmlContent and _verifyAndRecover');
    for (const directive of mediaSrcMatches) {
        assert.match(directive, /\bhttps:/, `CSP directive must allow https: media sources (${directive})`);
    }

    assert.match(mainTs, /<meta name="theme-color" content="#000000">/, 'src/main.ts must declare black theme-color meta');
    assert.match(mainTs, /html,body,body\.xf-boot-body\{[^}]*background:#000;/, 'src/main.ts boot CSS must set html, body, body.xf-boot-body background to #000');

    const coreCss = fs.readFileSync(path.join(ROOT_DIR, 'src/styles/01_core.css'), 'utf8');
    const bodyDecl = getMergedDeclarations(coreCss, 'body');
    const bootBodyDecl = getMergedDeclarations(coreCss, 'body.xf-boot-body');
    assert.equal(bodyDecl.get('background-color') || bodyDecl.get('background'), '#000', '01_core.css body background must be #000');
    assert.equal(bootBodyDecl.get('background-color') || bootBodyDecl.get('background'), '#000', '01_core.css body.xf-boot-body background must be #000');
}

// 3. PlaybackControls mute toggle, volume restoration, aria-pressed, and .is-muted class sync
{
    function makeClassList() {
        const set = new Set();
        return {
            add: (...cls) => cls.forEach((c) => set.add(c)),
            remove: (...cls) => cls.forEach((c) => set.delete(c)),
            contains: (c) => set.has(c),
            toggle: (c, force) => {
                const shouldAdd = force === undefined ? !set.has(c) : Boolean(force);
                if (shouldAdd) set.add(c);
                else set.delete(c);
                return shouldAdd;
            },
        };
    }

    function makeMockEl(id = '') {
        const attrs = new Map();
        const listeners = new Map();
        return {
            id,
            innerHTML: '',
            textContent: '',
            style: {},
            classList: makeClassList(),
            setAttribute(k, v) { attrs.set(k, String(v)); },
            getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
            addEventListener(type, fn) {
                const list = listeners.get(type) || [];
                list.push(fn);
                listeners.set(type, list);
            },
            dispatch(type, event = { stopPropagation() {}, preventDefault() {} }) {
                for (const fn of listeners.get(type) || []) fn(event);
            },
            querySelector() { return null; },
            querySelectorAll() { return []; },
            getBoundingClientRect() { return { left: 0, width: 100 }; },
        };
    }

    const storageMap = new Map();
    globalThis.localStorage = {
        getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
        setItem: (k, v) => { storageMap.set(k, String(v)); },
        removeItem: (k) => { storageMap.delete(k); },
    };
    globalThis.GM_getValue = (k, def) => (storageMap.has(k) ? storageMap.get(k) : def);
    globalThis.GM_setValue = (k, v) => { storageMap.set(k, v); };
    globalThis.GM_deleteValue = (k) => { storageMap.delete(k); };
    globalThis.document = {
        pictureInPictureEnabled: false,
        addEventListener() {},
        removeEventListener() {},
    };

    const result = buildSync({
        entryPoints: [path.join(ROOT_DIR, 'src/player/PlaybackControls.ts')],
        bundle: true,
        write: false,
        format: 'esm',
        platform: 'neutral',
    });
    const jsCode = result.outputFiles[0].text;
    const { PlaybackControls } = await import('data:text/javascript;base64,' + Buffer.from(jsCode, 'utf8').toString('base64'));

    const volWrap = makeMockEl('tm-volume-wrap');
    const volBtn = makeMockEl('tm-vol-btn');
    const volSliderWrap = makeMockEl('');
    const volFill = makeMockEl('tm-vol-fill');
    const volIcon = makeMockEl('tm-vol-icon');
    const video = { volume: 0, muted: true, playbackRate: 1, paused: true, addEventListener() {} };
    const uiMap = {
        '#tm-volume-wrap': volWrap,
        '#tm-vol-btn': volBtn,
        '.tm-vol-slider-wrap': volSliderWrap,
        '#tm-vol-fill': volFill,
        '#tm-vol-icon': volIcon,
    };
    const uiLayer = {
        ...makeMockEl('ui'),
        querySelector: (sel) => uiMap[sel] || null,
    };
    const audioEvents = [];
    const controls = new PlaybackControls({
        modal: makeMockEl('tm-tiktok-modal'),
        uiLayer,
        isModalOpen: () => true,
        getCurrentVideo: () => video,
        getVideoNodes: () => [],
        onNavigate() {},
        onClose() {},
        onOpenAuthorPanel() {},
        onTogglePlay() {},
        onUpdateSwipeTransform() {},
        onSetSwipeTransition() {},
        onAudioStateChange: (action) => audioEvents.push(action),
    });

    controls.init();
    controls.setMuted(true, false);
    assert.equal(volBtn.classList.contains('is-muted'), true);
    assert.equal(volWrap.classList.contains('is-muted'), true);
    assert.equal(volBtn.getAttribute('aria-pressed'), 'true');
    assert.equal(volIcon.innerHTML.includes('M11 5L6 9H2V15H6L11 19V5Z'), true, 'muted icon must use Miss_Player speaker path');
    assert.equal(volIcon.innerHTML.includes('M23 9L17 15'), true, 'muted icon must use Miss_Player X path');

    // Simulate volume === 0 before unmuting via click -> must restore volume to 0.7
    volSliderWrap.dispatch('click', { clientX: 0, stopPropagation() {}, preventDefault() {} });
    assert.equal(controls.getIsMuted(), true);
    assert.equal(volBtn.classList.contains('is-muted'), true);
    assert.equal(audioEvents[audioEvents.length - 1], 'mute');

    volBtn.dispatch('click');
    assert.equal(controls.getIsMuted(), false);
    assert.equal(controls.getVolume(), 0.7);
    assert.equal(volBtn.classList.contains('is-muted'), false);
    assert.equal(volWrap.classList.contains('is-muted'), false);
    assert.equal(volBtn.getAttribute('aria-pressed'), 'false');
    assert.equal(audioEvents[audioEvents.length - 1], 'unmute');

    volBtn.dispatch('click');
    assert.equal(controls.getIsMuted(), true);
    assert.equal(volBtn.classList.contains('is-muted'), true);
    assert.equal(volWrap.classList.contains('is-muted'), true);
    assert.equal(volBtn.getAttribute('aria-pressed'), 'true');
    assert.equal(audioEvents[audioEvents.length - 1], 'mute');
}

console.log('   ✅ player-mute-and-csp.test.mjs passed');
