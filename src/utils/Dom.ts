import { ConfirmModalElement } from '../ui/components/ConfirmModalElement';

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
    const dialog = document.createElement('xflow-confirm-dialog') as ConfirmModalElement;
    const openDialog = typeof document.querySelector === 'function'
        ? document.querySelector('dialog[open]')
        : null;
    const mountRoot = (openDialog && (openDialog as HTMLElement).isConnected !== false)
        ? openDialog
        : (document.body || document.documentElement);
    mountRoot?.appendChild(dialog);
    dialog.open(title, message, onConfirm, onCancel);
}
