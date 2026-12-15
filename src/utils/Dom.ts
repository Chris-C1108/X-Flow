import { ensureConfirmModalElement, type ConfirmModalElement } from '../ui/components/ConfirmModalElement';
import { sanitizeHttpUrl } from './Format';

/**
 * DOM 操作辅助
 *
 * 现已全面升级为 Shadow DOM Web Component (<xflow-confirm-dialog>)
 * 保证外部宿主 CSS 无法穿透破坏，内部样式不污染 Light DOM。
 * 若当前存在浏览器原生 Top-Layer <dialog open>，优先挂载其内部以防压制遮挡。
 */
export function showConfirmModal(
    title: string,
    message: string,
    onConfirm: () => void,
    onCancel?: () => void
) {
    const registered = ensureConfirmModalElement();
    const dialog = registered
        ? (document.createElement('xflow-confirm-dialog') as ConfirmModalElement)
        : null;
    if (dialog && typeof dialog.open === 'function') {
        const openDialog = typeof document.querySelector === 'function'
            ? document.querySelector('dialog[open]')
            : null;
        const mountRoot = (openDialog && (openDialog as HTMLElement).isConnected !== false)
            ? openDialog
            : (document.body || document.documentElement);
        mountRoot?.appendChild(dialog);
        dialog.open(title, message, onConfirm, onCancel);
        return;
    }

    if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
        if (window.confirm(`${title}\n\n${message}`)) {
            onConfirm();
        } else {
            onCancel?.();
        }
    }
}

/**
 * 统一外链打开入口：优先调用 GM_openInTab 绕过 iOS Safari / Stay 弹窗拦截，
 * 依次降级至预冻结前的原生 window.open 与临时 <a target="_blank"> 点击。
 */
export function openExternalTab(rawUrl: string): boolean {
    const safeUrl = sanitizeHttpUrl(rawUrl);
    if (!safeUrl) return false;

    if (typeof GM_openInTab === 'function') {
        try {
            GM_openInTab(safeUrl, { active: true, insert: true });
            return true;
        } catch {
            // fall through to GM.openInTab fallback
        }
    }

    if (typeof GM !== 'undefined' && GM && typeof GM.openInTab === 'function') {
        try {
            GM.openInTab(safeUrl, { active: true, insert: true });
            return true;
        } catch {
            // fall through to window.open fallback
        }
    }

    if (typeof window !== 'undefined') {
        const origOpen = (window as any).__XFLOW_ORIG_OPEN__;
        const opener = typeof origOpen === 'function'
            ? origOpen
            : (typeof window.open === 'function' ? window.open.bind(window) : null);
        if (typeof opener === 'function') {
            try {
                const win = opener(safeUrl, '_blank', 'noopener,noreferrer');
                if (win) return true;
            } catch {
                // fall through to anchor fallback
            }
        }
    }

    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
        const a = document.createElement('a');
        a.href = safeUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.click();
        return true;
    }

    return false;
}
