import { getLang, LangCode } from './i18n';

/**
 * 时间、数字格式化与安全转义
 */
const escapeMap: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
};

export function escapeHtml(str: unknown): string {
    return String(str ?? '').replace(/[&<>"']/g, s => escapeMap[s] || s);
}

/**
 * 严格 HTTP(S) 与站内相对路径 URL 白名单净化，阻断 javascript:/data:/vbscript:/protocol-relative 注入
 */
export function sanitizeHttpUrl(raw: unknown): string {
    const s = String(raw ?? '').trim();
    if (!s) return '';
    if (s.startsWith('/') && !s.startsWith('//')) return s;
    try {
        const u = new URL(s);
        return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : '';
    } catch {
        return '';
    }
}

/**
 * 净化并转义用于 CSS url("...") 的链接
 */
export function sanitizeCssUrl(raw: unknown): string {
    const safeUrl = sanitizeHttpUrl(raw);
    if (!safeUrl) return '';
    return safeUrl.replace(/["'\\()]/g, '\\$&');
}

export function formatTime(seconds: number): string {
    if (!isFinite(seconds) || seconds < 0) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatCount(num: number, lang: LangCode = getLang()): string {
    const value = Number(num || 0);
    if (!isFinite(value) || value < 0) return '0';
    if (lang === 'en' || lang === 'vi') {
        if (value >= 1_000_000_000) return (value / 1_000_000_000).toFixed(1).replace(/\.0$/, '') + 'B';
        if (value >= 1_000_000) return (value / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
        if (value >= 1_000) return (value / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
        return String(value);
    }
    const wanUnit = lang === 'zh-TW' ? '萬' : (lang === 'ko' ? '만' : '万');
    const yiUnit = (lang === 'zh-TW' || lang === 'ja') ? '億' : (lang === 'ko' ? '억' : '亿');
    if (value >= 100_000_000) return (value / 100_000_000).toFixed(1).replace(/\.0$/, '') + yiUnit;
    if (value >= 10_000) return (value / 10_000).toFixed(1).replace(/\.0$/, '') + wanUnit;
    return String(value);
}
