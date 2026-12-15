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

export function formatCount(num: number): string {
    if (num >= 100000000) return (num / 100000000).toFixed(1).replace(/\.0$/, '') + '亿';
    if (num >= 10000) return (num / 10000).toFixed(1).replace(/\.0$/, '') + '万';
    return String(num || 0);
}
