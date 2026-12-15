import { AdapterComment, UnifiedVideoItem } from '../api/adapters/SiteAdapter';
import { escapeHtml, formatCount } from '../utils/Format';
import { t } from '../utils/i18n';

export interface CommentDrawerHost {
    uiLayer: HTMLElement;
    getCurrentItem: () => UnifiedVideoItem | null;
    fetchComments: (item: UnifiedVideoItem) => Promise<AdapterComment[]>;
    postComment: (item: UnifiedVideoItem, message: string) => Promise<boolean>;
    onBeforeOpen?: () => void;
}

export class CommentDrawer {
    private host: CommentDrawerHost;
    private panel: HTMLElement | null = null;
    private listEl: HTMLElement | null = null;
    private inputEl: HTMLInputElement | null = null;
    private sendBtn: HTMLButtonElement | null = null;
    private bound: boolean = false;

    public static getTemplate(): string {
        return `
            <div class="tm-comment-panel" id="tm-comment-panel">
                <div class="tm-comment-header">
                    <span id="tm-comment-title">${escapeHtml(t('commentsTitle'))}</span>
                    <button type="button" class="tm-comment-close" id="tm-comment-close" aria-label="Close comments">
                        <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                    </button>
                </div>
                <div class="tm-comment-body" id="tm-comment-list"></div>
                <div class="tm-comment-footer">
                    <input type="text" class="tm-comment-input" id="tm-comment-input" placeholder="${escapeHtml(t('commentPlaceholder'))}" />
                    <button type="button" class="tm-comment-send" id="tm-comment-send" disabled>${escapeHtml(t('send'))}</button>
                </div>
            </div>
        `;
    }

    constructor(host: CommentDrawerHost) {
        this.host = host;
    }

    public init(): void {
        if (this.bound) return;
        this.bound = true;

        this.panel = this.host.uiLayer.querySelector('#tm-comment-panel') as HTMLElement | null;
        this.listEl = this.host.uiLayer.querySelector('#tm-comment-list') as HTMLElement | null;
        this.inputEl = this.host.uiLayer.querySelector('#tm-comment-input') as HTMLInputElement | null;
        this.sendBtn = this.host.uiLayer.querySelector('#tm-comment-send') as HTMLButtonElement | null;

        if (this.inputEl) {
            this.inputEl.disabled = true;
        }

        const commentBtn = this.host.uiLayer.querySelector('#tm-comment-btn');
        const commentClose = this.host.uiLayer.querySelector('#tm-comment-close');

        commentBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            this.open();
        });

        commentClose?.addEventListener('click', () => {
            this.close();
        });

        if (this.panel) {
            const stopLeak = (e: Event) => e.stopPropagation();
            ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'pointerdown', 'wheel', 'contextmenu'].forEach((evt) => {
                this.panel!.addEventListener(evt, stopLeak, { passive: true });
            });
        }

        this.inputEl?.addEventListener('input', () => {
            if (this.sendBtn && this.inputEl) {
                this.sendBtn.disabled = !this.inputEl.value.trim();
            }
        });

        this.inputEl?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && this.sendBtn && !this.sendBtn.disabled) {
                this.sendBtn.click();
            }
        });

        this.sendBtn?.addEventListener('click', () => {
            void this.handleSubmit();
        });

        this.bindVisualViewport();
    }

    public open(): void {
        if (!this.panel) return;
        this.host.onBeforeOpen?.();
        if (this.inputEl) {
            this.inputEl.disabled = false;
        }
        this.panel.classList.add('active');
        void this.loadComments();
    }

    public close(): void {
        if (!this.panel) return;
        this.panel.classList.remove('active');
        if (this.inputEl) {
            this.inputEl.blur();
            this.inputEl.disabled = true;
        }
        this.panel.style.setProperty('--keyboard-height', '0px');
    }

    public isOpen(): boolean {
        return !!this.panel?.classList.contains('active');
    }

    public updateCountBadge(item: UnifiedVideoItem | null): void {
        const commentCountTxt = this.host.uiLayer.querySelector('#tm-comment-count');
        if (!commentCountTxt) return;
        const count = item?.commentCount || 0;
        commentCountTxt.textContent = count > 0 ? formatCount(count) : t('commentsTitle');
    }

    public retranslateUI(): void {
        const titleEl = this.host.uiLayer.querySelector('#tm-comment-title');
        if (titleEl) titleEl.textContent = t('commentsTitle');
        if (this.inputEl) this.inputEl.placeholder = t('commentPlaceholder');
        if (this.sendBtn) this.sendBtn.textContent = t('send');
        const commentSpan = this.host.uiLayer.querySelector('#tm-comment-btn .txt');
        if (commentSpan) commentSpan.textContent = t('commentsTitle');
    }

    public async loadComments(): Promise<void> {
        const item = this.host.getCurrentItem();
        if (!this.listEl || !item || !(item.url_cd || item.id)) return;

        this.listEl.innerHTML = '<div class="tm-comment-loading"><div class="spinner"></div></div>';

        try {
            const comments = await this.host.fetchComments(item);
            if (!comments || comments.length === 0) {
                this.listEl.innerHTML = `<div class="tm-comment-empty">${escapeHtml(t('noCommentsYet'))}</div>`;
                return;
            }

            this.listEl.innerHTML = comments.map(c => `
                <div class="tm-comment-item">
                    <span class="tm-comment-time">${escapeHtml(c.time)}</span>
                    <div class="tm-comment-content">${escapeHtml(c.content)}</div>
                </div>
            `).join('');
        } catch {
            this.listEl.innerHTML = `<div class="tm-comment-empty">${escapeHtml(t('commentLoadFailed'))}</div>`;
        }
    }

    private async handleSubmit(): Promise<void> {
        if (!this.inputEl || !this.sendBtn || !this.listEl) return;
        const msg = this.inputEl.value.trim();
        if (!msg) return;

        const item = this.host.getCurrentItem();
        if (!item || !(item.url_cd || item.id)) return;

        this.sendBtn.disabled = true;
        const originalText = this.sendBtn.textContent;
        this.sendBtn.textContent = '...';

        try {
            const success = await this.host.postComment(item, msg);
            if (success) {
                this.inputEl.value = '';
                const newCommentHtml = `<div class="tm-comment-item tm-comment-item--new">
                    <span class="tm-comment-time">${escapeHtml(t('justNow'))}</span>
                    <div class="tm-comment-content">${escapeHtml(msg)}</div>
                </div>`;
                const emptyState = this.listEl.querySelector('.tm-comment-empty');
                if (emptyState) emptyState.remove();
                this.listEl.insertAdjacentHTML('afterbegin', newCommentHtml);

                const countEl = this.host.uiLayer.querySelector('#tm-comment-count');
                if (countEl) {
                    const countText = countEl.textContent === t('commentsTitle') ? '0' : countEl.textContent;
                    const count = (parseInt(countText || '0', 10) || 0) + 1;
                    countEl.textContent = formatCount(count);
                    item.commentCount = (item.commentCount || 0) + 1;
                }
            } else {
                alert(t('commentPostFailed'));
            }
        } catch (err) {
            alert(`${t('commentPostFailed')}: ${err}`);
        } finally {
            this.sendBtn.textContent = originalText;
            this.sendBtn.disabled = !this.inputEl.value.trim();
        }
    }

    private bindVisualViewport(): void {
        if (typeof window === 'undefined' || !window.visualViewport || !this.panel) return;
        const vv = window.visualViewport;
        const syncKeyboardHeight = () => {
            if (!this.panel || !this.isOpen()) return;
            const rawDiff = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
            const kbHeight = rawDiff > 60 ? Math.round(rawDiff) : 0;
            this.panel.style.setProperty('--keyboard-height', `${kbHeight}px`);
        };
        vv.addEventListener('resize', syncKeyboardHeight);
        vv.addEventListener('scroll', syncKeyboardHeight);
    }
}
