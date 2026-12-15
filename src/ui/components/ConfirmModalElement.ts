/**
 * X-Flow Confirm Modal — Shadow DOM Web Component
 *
 * 遵循 userscript-spa-integration & gesture-event-blackhole 规范：
 * 1. Custom Element + attachShadow({ mode: 'open' }) + adoptedStyleSheets 强隔离
 * 2. 事件黑洞拦截 (touch/pointer/wheel stopPropagation) 防止穿透到底层播放器
 * 3. click 背景关闭 + Escape 关闭 + settled 防重入守卫
 * 4. 支持 prefers-reduced-motion 无障碍减弱动效
 */

import { escapeHtml } from '../../utils/Format';
import { t } from '../../utils/i18n';

const confirmDialogCss = `
:host {
    position: fixed;
    inset: 0;
    z-index: 70;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: auto;
    touch-action: none;
    contain: layout style;
}

.xflow-confirm-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.75);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    opacity: 0;
    transition: opacity 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    box-sizing: border-box;
    width: 100vw;
    height: 100vh;
}

.xflow-confirm-overlay.show {
    opacity: 1;
}

.xflow-confirm-modal {
    background: #181824;
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 16px;
    padding: 24px;
    max-width: 420px;
    width: 100%;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.05);
    transform: scale(0.92) translateY(8px);
    transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    color: #fff;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    box-sizing: border-box;
}

.xflow-confirm-overlay.show .xflow-confirm-modal {
    transform: scale(1) translateY(0);
}

.xflow-confirm-modal h3 {
    margin: 0 0 10px 0;
    font-size: 18px;
    font-weight: 700;
    color: #fff;
}

.xflow-confirm-modal p {
    margin: 0 0 24px 0;
    font-size: 14px;
    color: rgba(255, 255, 255, 0.75);
    line-height: 1.5;
}

.xflow-confirm-actions {
    display: flex;
    gap: 12px;
    justify-content: flex-end;
}

.xflow-confirm-btn {
    padding: 10px 18px;
    border-radius: 10px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    border: none;
    transition: all 0.2s ease;
    outline: none;
}

.xflow-confirm-btn.cancel-btn {
    background: rgba(255, 255, 255, 0.08);
    color: rgba(255, 255, 255, 0.85);
}

.xflow-confirm-btn.cancel-btn:hover {
    background: rgba(255, 255, 255, 0.14);
}

.xflow-confirm-btn.confirm-btn {
    background: #00F0FF;
    color: #000;
    font-weight: 700;
}

.xflow-confirm-btn.confirm-btn:hover {
    background: #38f5ff;
    box-shadow: 0 0 16px rgba(0, 240, 255, 0.4);
}

.xflow-confirm-btn:active {
    transform: scale(0.96);
}

@media (prefers-reduced-motion: reduce) {
    .xflow-confirm-overlay,
    .xflow-confirm-modal,
    .xflow-confirm-btn {
        transition: opacity 0.12s ease-out;
        transform: none;
    }
}
`;

const BaseHTMLElement = (
    typeof HTMLElement === 'function'
        ? HTMLElement
        : (class {} as unknown as typeof HTMLElement)
);

export class ConfirmModalElement extends BaseHTMLElement {
    private shadow: ShadowRoot;
    private activeKeyHandler: ((e: KeyboardEvent) => void) | null = null;

    constructor() {
        super();
        this.shadow = this.attachShadow({ mode: 'open' });
    }

    disconnectedCallback() {
        if (this.activeKeyHandler) {
            document.removeEventListener('keydown', this.activeKeyHandler, true);
            this.activeKeyHandler = null;
        }
    }

    public open(title: string, message: string, onConfirm: () => void, onCancel?: () => void) {
        this.shadow.innerHTML = '';

        let attachedSheet = false;
        if (typeof CSSStyleSheet !== 'undefined' && 'adoptedStyleSheets' in this.shadow) {
            try {
                const sheet = new CSSStyleSheet();
                sheet.replaceSync(confirmDialogCss);
                this.shadow.adoptedStyleSheets = [sheet];
                attachedSheet = true;
            } catch {
                attachedSheet = false;
            }
        }
        if (!attachedSheet) {
            const style = document.createElement('style');
            style.textContent = confirmDialogCss;
            this.shadow.appendChild(style);
        }

        const overlay = document.createElement('div');
        overlay.className = 'xflow-confirm-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.innerHTML = `
            <div class="xflow-confirm-modal">
                <h3></h3>
                <p></p>
                <div class="xflow-confirm-actions">
                    <button type="button" class="xflow-confirm-btn cancel-btn" id="confirm-cancel">${escapeHtml(t('confirmNo'))}</button>
                    <button type="button" class="xflow-confirm-btn confirm-btn" id="confirm-ok">${escapeHtml(t('confirmYes'))}</button>
                </div>
            </div>
        `;

        overlay.querySelector('h3')!.textContent = title;
        overlay.querySelector('p')!.textContent = message;

        this.shadow.appendChild(overlay);

        requestAnimationFrame(() => {
            overlay.classList.add('show');
        });

        let settled = false;

        const cleanup = () => {
            if (this.activeKeyHandler) {
                document.removeEventListener('keydown', this.activeKeyHandler, true);
                this.activeKeyHandler = null;
            }
            overlay.classList.remove('show');
            setTimeout(() => {
                this.remove();
            }, 250);
        };

        const finish = (callback?: () => void) => {
            if (settled) return;
            settled = true;
            try {
                callback?.();
            } finally {
                cleanup();
            }
        };

        // 事件黑洞守卫：阻断触摸/指针/滚轮穿透到底层播放器或宿主
        const stopLeak = (e: Event) => {
            e.stopPropagation();
        };
        ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'pointerdown', 'wheel', 'contextmenu'].forEach((evt) => {
            overlay.addEventListener(evt, stopLeak, { passive: true });
        });

        this.activeKeyHandler = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                finish(onCancel);
            }
        };
        document.addEventListener('keydown', this.activeKeyHandler, true);

        overlay.querySelector('#confirm-ok')?.addEventListener('click', () => {
            finish(onConfirm);
        });

        overlay.querySelector('#confirm-cancel')?.addEventListener('click', () => {
            finish(onCancel);
        });

        // 外部点击关闭仅用 click，绝不用 pointerdown/touchstart capture 防松手穿透
        overlay.addEventListener('click', (e) => {
            const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
            if (e.target === overlay || (path.length > 0 && path[0] === overlay)) {
                finish(onCancel);
            }
        });
    }
}

export function ensureConfirmModalElement(): boolean {
    try {
        if (
            typeof customElements !== 'undefined' &&
            customElements !== null &&
            typeof customElements.get === 'function' &&
            typeof customElements.define === 'function'
        ) {
            if (!customElements.get('xflow-confirm-dialog')) {
                customElements.define('xflow-confirm-dialog', ConfirmModalElement);
            }
            return !!customElements.get('xflow-confirm-dialog');
        }
    } catch {
        // Safari WebExtension isolated worlds may forbid customElements.define
    }
    return false;
}
