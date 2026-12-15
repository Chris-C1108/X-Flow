/**
 * 剪贴板统一入口工具函数 (Single Clipboard Entrypoint)
 *
 * 兼容现代 Clipboard API (含 Promise 保活 Safari User Activation)、
 * iOS Safari / Stay WebKit readonly + Range + execCommand('copy') 降级，
 * 以及桌面油猴管理器的 GM_setClipboard 降级通道。
 * 零遥测、零网络外传。
 */

/**
 * 判断当前运行环境是否为 iOS / iPadOS WebKit
 */
export function isIOSWebKit(): boolean {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    if (/iPad|iPhone|iPod/i.test(ua)) return true;
    return navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1;
}

/**
 * 获取当前活跃的剪贴板临时 DOM 挂载容器（规避 Top-Layer <dialog open> 导致 document.body inert）
 */
function getActiveCopyMountRoot(): Element | null {
    if (typeof document === 'undefined') return null;
    const openDialog = typeof document.querySelector === 'function'
        ? document.querySelector('dialog[open]')
        : null;
    if (openDialog && (openDialog as HTMLElement).isConnected !== false) {
        return openDialog;
    }
    return document.body || document.documentElement || null;
}

/**
 * 通过临时 textarea + Range/Selection + execCommand('copy') 同步复制文本
 * 严格遵循 iOS Safari WebKit 约束：font-size >= 16px、readonly 禁止软键盘、固定移出视口、createRange + setSelectionRange
 */
export function copyViaExecCommand(text: string): boolean {
    if (typeof document === 'undefined') return false;
    const value = text == null ? '' : String(text);
    if (!value) return false;

    const mountRoot = getActiveCopyMountRoot();
    if (!mountRoot) return false;

    const ios = isIOSWebKit();
    const selection = typeof window !== 'undefined' && typeof window.getSelection === 'function'
        ? window.getSelection()
        : null;
    const savedRanges: Range[] = [];
    if (selection && selection.rangeCount > 0) {
        for (let i = 0; i < selection.rangeCount; i += 1) {
            savedRanges.push(selection.getRangeAt(i));
        }
    }
    const prevActive = document.activeElement as HTMLElement | null;

    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.readOnly = true;
    textarea.setAttribute('readonly', '');
    textarea.setAttribute('aria-hidden', 'true');
    Object.assign(textarea.style, {
        position: 'fixed',
        top: '0',
        left: '-9999px',
        fontSize: '16px',
        opacity: '0',
        pointerEvents: 'none',
    });

    let copied = false;
    try {
        mountRoot.appendChild(textarea);

        if (ios) {
            if (typeof document.createRange === 'function' && selection) {
                const range = document.createRange();
                range.selectNodeContents(textarea);
                selection.removeAllRanges();
                selection.addRange(range);
            }
            if (typeof textarea.setSelectionRange === 'function') {
                textarea.setSelectionRange(0, value.length);
            }
            copied = Boolean(typeof document.execCommand === 'function' && document.execCommand('copy'));
        } else {
            try {
                textarea.focus?.({ preventScroll: true });
            } catch {
                textarea.focus?.();
            }
            textarea.select?.();
            if (typeof textarea.setSelectionRange === 'function') {
                textarea.setSelectionRange(0, value.length);
            }
            copied = Boolean(typeof document.execCommand === 'function' && document.execCommand('copy'));
        }
    } catch (err) {
        console.error('[clipboard] execCommand 复制失败:', err);
        copied = false;
    } finally {
        if (textarea.parentNode) {
            textarea.parentNode.removeChild(textarea);
        }
        if (selection) {
            try {
                selection.removeAllRanges();
                for (const r of savedRanges) {
                    selection.addRange(r);
                }
            } catch {
                // ignore selection restore errors
            }
        }
        if (!ios && prevActive && prevActive !== document.body && typeof prevActive.focus === 'function') {
            try {
                prevActive.focus({ preventScroll: true });
            } catch {
                // ignore focus restore errors
            }
        }
    }

    return copied;
}

/**
 * 调用油猴管理器剪贴板 API，区分空壳无返回实现与可确认结果实现
 */
async function tryGmSetClipboard(text: string, { strictPromiseOnly = false } = {}): Promise<boolean> {
    const g = globalThis as any;
    const gmFn = typeof g.GM_setClipboard === 'function'
        ? g.GM_setClipboard
        : (typeof g.GM !== 'undefined' && typeof g.GM?.setClipboard === 'function' ? g.GM.setClipboard : null);
    if (!gmFn) return false;

    try {
        const ret = gmFn(text, 'text');
        if (ret && typeof ret.then === 'function') {
            const resolved = await ret;
            return resolved !== false;
        }
        if (strictPromiseOnly) {
            return false;
        }
        return ret !== false;
    } catch {
        return false;
    }
}

/**
 * 复制文本到系统剪贴板（兼容同步字符串与异步 Promise<string>）
 */
export async function copyToClipboard(textOrPromise: string | Promise<string>): Promise<boolean> {
    const isPromise = Boolean(textOrPromise && typeof (textOrPromise as any).then === 'function');
    const isSecure = typeof window === 'undefined' || window.isSecureContext !== false;

    // 场景 A：现代 Clipboard API（在同步事件调用栈内直接触发，避免 await 丢失 User Activation）
    if (isSecure && typeof navigator !== 'undefined' && navigator.clipboard) {
        if (isPromise) {
            if (typeof ClipboardItem === 'function' && typeof navigator.clipboard.write === 'function' && typeof Blob === 'function') {
                try {
                    const clipboardItem = new ClipboardItem({
                        'text/plain': (textOrPromise as Promise<string>).then((t) => {
                            const resolvedText = t == null ? '' : String(t);
                            return new Blob([resolvedText], { type: 'text/plain' });
                        }),
                    });
                    await navigator.clipboard.write([clipboardItem]);
                    return true;
                } catch {
                    // 低版本 Safari 不支持 Promise 传入 ClipboardItem 等情况，降级走传统方案
                }
            }
        } else {
            const syncValue = textOrPromise == null ? '' : String(textOrPromise);
            if (!syncValue) return false;

            if (typeof navigator.clipboard.writeText === 'function') {
                try {
                    await navigator.clipboard.writeText(syncValue);
                    return true;
                } catch {
                    // 继续向下退回
                }
            }
        }
    }

    // 场景 B：传统 DOM 选区与管理器通道降级
    let value = '';
    if (isPromise) {
        try {
            const resolved = await (textOrPromise as Promise<string>);
            value = resolved == null ? '' : String(resolved);
        } catch (err) {
            console.error('[clipboard] 异步获取复制文本失败:', err);
            return false;
        }
    } else {
        value = textOrPromise == null ? '' : String(textOrPromise);
    }

    if (!value) return false;

    if (isIOSWebKit()) {
        if (copyViaExecCommand(value)) {
            return true;
        }
        return tryGmSetClipboard(value, { strictPromiseOnly: true });
    }

    if (await tryGmSetClipboard(value, { strictPromiseOnly: false })) {
        return true;
    }

    return copyViaExecCommand(value);
}
