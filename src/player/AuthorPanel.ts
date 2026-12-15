import { UnifiedVideoItem } from '../api/adapters/SiteAdapter';
import { escapeHtml, sanitizeHttpUrl } from '../utils/Format';
import { loadGM, saveGM, STORAGE_KEYS } from '../engine/Storage';
import { t, tFormat } from '../utils/i18n';
import { showConfirmModal, openExternalTab } from '../utils/Dom';
import { copyToClipboard } from '../utils/Clipboard';

export interface AuthorPanelHost {
    uiLayer: HTMLElement;
    getPoolItems: () => UnifiedVideoItem[];
    getCurrentItem: () => UnifiedVideoItem | null;
    loadAuthorVideos: (username: string, authorId?: string) => Promise<{ posts: UnifiedVideoItem[] } | null>;
    loadSimilarVideos?: (item: UnifiedVideoItem) => Promise<UnifiedVideoItem[]>;
    onBeforeOpen?: () => void;
    onSelectVideo: (videos: UnifiedVideoItem[], clickedIndex: number) => void;
}

export class AuthorPanel {
    private host: AuthorPanelHost;
    private panel: HTMLElement | null = null;
    private currentAuthorVideos: UnifiedVideoItem[] = [];
    private bound: boolean = false;

    public static getTemplate(): string {
        return `
            <div class="tm-author-panel" id="tm-author-panel">
                <div class="tm-author-header">
                    <span class="tm-author-title">${escapeHtml(t('authorProfileTitle'))}</span>
                    <button type="button" class="tm-author-close" id="tm-author-close" aria-label="Close author panel">
                        <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                    </button>
                </div>
                <div class="tm-author-profile">
                    <div class="tm-author-profile-top">
                        <div class="tm-author-avatar-big" id="tm-author-avatar">U</div>
                        <div class="tm-author-info-text">
                            <div class="tm-author-name-big" id="tm-author-panel-name">User</div>
                            <div class="tm-author-handle-big" id="tm-author-handle">@username</div>
                        </div>
                    </div>
                    <a href="#" class="tm-author-external-btn" id="tm-author-external-link" target="_blank" rel="noopener noreferrer">
                        <svg class="tm-author-external-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/></svg>
                        <span>${escapeHtml(t('viewOnTwitter'))}</span>
                    </a>
                </div>
                <div class="tm-author-batch-row">
                    <label class="bookmark-chk-label">
                        <input type="checkbox" class="bookmark-chk-input" id="tm-author-batch-downloaded-chk" checked>
                        <span class="tm-author-include-label">${escapeHtml(t('includeDownloaded'))}</span>
                    </label>
                    <div class="tm-author-batch-actions">
                        <button type="button" class="bookmark-copy-btn" id="tm-author-select-all-btn">${escapeHtml(t('selectAll'))}</button>
                        <button type="button" class="bookmark-copy-btn is-hidden" id="tm-author-batch-copy-btn">${escapeHtml(t('copyLinks'))}</button>
                        <button type="button" class="bookmark-copy-btn bookmark-copy-btn--secondary is-hidden" id="tm-author-cancel-select-btn">${escapeHtml(t('cancel'))}</button>
                    </div>
                </div>
                <div class="tm-author-videos-grid" id="tm-author-videos-grid"></div>
            </div>
        `;
    }

    constructor(host: AuthorPanelHost) {
        this.host = host;
    }

    public init(): void {
        if (this.bound) return;
        this.bound = true;

        this.panel = this.host.uiLayer.querySelector('#tm-author-panel') as HTMLElement | null;
        if (!this.panel) return;

        const stopLeak = (e: Event) => e.stopPropagation();
        ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'pointerdown', 'wheel', 'contextmenu'].forEach((evt) => {
            this.panel!.addEventListener(evt, stopLeak, { passive: true });
        });

        this.panel.querySelector('#tm-author-close')?.addEventListener('click', () => {
            this.close();
        });

        this.panel.querySelector('#tm-author-external-link')?.addEventListener('click', (e) => {
            const link = e.currentTarget as HTMLAnchorElement | null;
            if (!link) return;
            e.preventDefault();
            e.stopPropagation();
            openExternalTab(link.href);
        });

        let startX = 0;
        let startY = 0;
        this.panel.addEventListener('touchstart', (e: Event) => {
            const te = e as TouchEvent;
            startX = te.touches[0].clientX;
            startY = te.touches[0].clientY;
        }, { passive: true });

        this.panel.addEventListener('touchend', (e: Event) => {
            const te = e as TouchEvent;
            const deltaX = te.changedTouches[0].clientX - startX;
            const deltaY = te.changedTouches[0].clientY - startY;
            if (deltaX > 60 && Math.abs(deltaY) < 60) {
                this.close();
            }
        }, { passive: true });

        this.bindBatchActions();
    }

    public isOpen(): boolean {
        return !!this.panel?.classList.contains('active');
    }

    public close(): void {
        this.panel?.classList.remove('active');
    }

    public async open(): Promise<void> {
        if (!this.panel) return;
        this.panel.classList.add('active');
        this.resetBatchControls();
        this.host.onBeforeOpen?.();

        const list = this.host.getPoolItems();
        if (!list.length) return;
        const item = this.host.getCurrentItem();
        if (!item) return;

        const avatarEl = this.panel.querySelector('#tm-author-avatar') as HTMLElement | null;
        const nameEl = this.panel.querySelector('#tm-author-panel-name') as HTMLElement | null;
        const handleEl = this.panel.querySelector('#tm-author-handle') as HTMLElement | null;
        const externalLinkEl = this.panel.querySelector('#tm-author-external-link') as HTMLAnchorElement | null;
        const gridEl = this.panel.querySelector('#tm-author-videos-grid') as HTMLElement | null;

        const username = item.tweet_account || 'unknown';
        const displayName = item.authorDisplayName || username;

        if (avatarEl) {
            const safeAvatar = sanitizeHttpUrl(item.authorAvatar || '');
            const initial = displayName.charAt(0);
            avatarEl.textContent = '';
            if (safeAvatar) {
                const img = document.createElement('img');
                img.className = 'tm-author-avatar-img';
                img.src = safeAvatar;
                img.alt = displayName;
                img.referrerPolicy = 'no-referrer';
                img.onerror = () => {
                    avatarEl.textContent = initial;
                };
                avatarEl.appendChild(img);
            } else {
                avatarEl.textContent = initial;
            }
        }
        if (nameEl) nameEl.textContent = displayName;
        if (handleEl) handleEl.textContent = (username !== 'unknown' && username !== 'loading') ? `@${username}` : '';

        if (externalLinkEl) {
            if (username && username !== 'unknown' && username !== 'loading') {
                const safeExternalUrl = sanitizeHttpUrl(`https://x.com/${encodeURIComponent(username)}`);
                externalLinkEl.classList.toggle('is-hidden', !safeExternalUrl);
                externalLinkEl.href = safeExternalUrl || '#';
            } else {
                externalLinkEl.classList.add('is-hidden');
            }
        }

        if (!gridEl) return;
        gridEl.innerHTML = '<div class="tm-comment-loading"><div class="spinner"></div></div>';

        try {
            let videos: UnifiedVideoItem[] = [];
            if (username && username !== 'unknown' && username !== 'loading') {
                const result = await this.host.loadAuthorVideos(username, item.authorId);
                if (result && result.posts && result.posts.length > 0) {
                    videos = result.posts;
                }
            }
            if (videos.length === 0 && this.host.loadSimilarVideos) {
                const similar = await this.host.loadSimilarVideos(item);
                if (similar && similar.length > 0) {
                    videos = similar;
                }
            }
            if (videos.length === 0) {
                videos = list.slice(0, 15);
            }
            this.currentAuthorVideos = videos;

            if (videos.length === 0) {
                gridEl.innerHTML = `<div class="tm-comment-empty">${escapeHtml(t('noRelatedVideos'))}</div>`;
                return;
            }

            this.renderAuthorGrid(gridEl, videos);
        } catch (err) {
            console.error('Failed to load author videos', err);
            this.currentAuthorVideos = [];
            gridEl.innerHTML = `<div class="tm-comment-empty">${escapeHtml(t('loadError'))}</div>`;
        }
    }

    public retranslateUI(): void {
        const authorTitle = this.host.uiLayer.querySelector('.tm-author-title');
        if (authorTitle) authorTitle.textContent = t('authorProfileTitle');

        const externalLinkSpan = this.host.uiLayer.querySelector('#tm-author-external-link span');
        if (externalLinkSpan) externalLinkSpan.textContent = t('viewOnTwitter');

        const copyBtn = this.host.uiLayer.querySelector('#tm-author-batch-copy-btn');
        if (copyBtn) copyBtn.textContent = t('copyLinks');

        const selectBtn = this.host.uiLayer.querySelector('#tm-author-select-all-btn');
        if (selectBtn) selectBtn.textContent = t('selectAll');

        const cancelBtn = this.host.uiLayer.querySelector('#tm-author-cancel-select-btn');
        if (cancelBtn) cancelBtn.textContent = t('cancel');

        const includeLabel = this.host.uiLayer.querySelector('.tm-author-include-label');
        if (includeLabel) includeLabel.textContent = t('includeDownloaded');
    }

    private resetBatchControls(): void {
        const selectAllBtn = this.host.uiLayer.querySelector('#tm-author-select-all-btn') as HTMLElement | null;
        const authorCopyBtn = this.host.uiLayer.querySelector('#tm-author-batch-copy-btn') as HTMLElement | null;
        const cancelBtn = this.host.uiLayer.querySelector('#tm-author-cancel-select-btn') as HTMLElement | null;
        selectAllBtn?.classList.remove('is-hidden');
        authorCopyBtn?.classList.add('is-hidden');
        cancelBtn?.classList.add('is-hidden');
    }

    private renderAuthorGrid(gridEl: HTMLElement, videos: UnifiedVideoItem[]): void {
        const includeDownloadedChk = this.host.uiLayer.querySelector('#tm-author-batch-downloaded-chk') as HTMLInputElement | null;
        const includeDownloaded = includeDownloadedChk ? includeDownloadedChk.checked : true;
        const downloadedSet = new Set(loadGM(STORAGE_KEYS.DOWNLOADED, []) as string[]);
        const visibleVideos = includeDownloaded ? videos : videos.filter(v => !downloadedSet.has(String(v.id)));

        if (visibleVideos.length === 0) {
            gridEl.innerHTML = `<div class="tm-comment-empty">${escapeHtml(t('noRelatedVideos'))}</div>`;
            return;
        }

        gridEl.innerHTML = visibleVideos.map((video, idx) => {
            const durationStr = video.duration > 0 ? this.formatDuration(video.duration) : '';
            const isDownloaded = downloadedSet.has(String(video.id));
            const safeThumb = sanitizeHttpUrl(video.thumbnail);
            return `
                <div class="tm-author-video-card" data-id="${escapeHtml(String(video.id ?? ''))}" data-index="${idx}">
                    <img src="${escapeHtml(safeThumb)}" alt="Thumbnail" loading="lazy" referrerpolicy="no-referrer" />
                    ${durationStr ? `<span class="duration">${escapeHtml(durationStr)}</span>` : ''}
                    ${isDownloaded ? `<div class="tm-downloaded-badge">${escapeHtml(t('downloadedBadge'))}</div>` : ''}
                </div>
            `;
        }).join('');

        gridEl.querySelectorAll('.tm-author-video-card').forEach(card => {
            card.addEventListener('click', (e) => {
                e.stopPropagation();
                const chk = card.querySelector('.tm-author-select-chk') as HTMLInputElement | null;
                if (chk && !chk.classList.contains('is-hidden')) {
                    if (e.target !== chk) {
                        chk.checked = !chk.checked;
                    }
                    return;
                }

                const targetId = card.getAttribute('data-id') || '';
                if (!targetId) return;

                this.close();
                const clickedIndex = visibleVideos.findIndex(v => String(v.id) === targetId);
                this.host.onSelectVideo(visibleVideos, clickedIndex >= 0 ? clickedIndex : 0);
            });
        });
    }

    private bindBatchActions(): void {
        const authorCopyBtn = this.host.uiLayer.querySelector('#tm-author-batch-copy-btn') as HTMLButtonElement | null;
        const selectAllBtn = this.host.uiLayer.querySelector('#tm-author-select-all-btn') as HTMLButtonElement | null;
        const cancelBtn = this.host.uiLayer.querySelector('#tm-author-cancel-select-btn') as HTMLButtonElement | null;
        const includeChk = this.host.uiLayer.querySelector('#tm-author-batch-downloaded-chk') as HTMLInputElement | null;

        includeChk?.addEventListener('change', () => {
            const gridEl = this.host.uiLayer.querySelector('#tm-author-videos-grid') as HTMLElement | null;
            if (gridEl && this.currentAuthorVideos.length > 0) {
                this.resetBatchControls();
                this.renderAuthorGrid(gridEl, this.currentAuthorVideos);
            }
        });

        selectAllBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            const gridEl = this.host.uiLayer.querySelector('#tm-author-videos-grid') as HTMLElement | null;
            if (!gridEl) return;

            gridEl.querySelectorAll('.tm-author-video-card').forEach(card => {
                let chk = card.querySelector('.tm-author-select-chk') as HTMLInputElement | null;
                if (!chk) {
                    chk = document.createElement('input');
                    chk.type = 'checkbox';
                    chk.className = 'tm-author-select-chk';
                    chk.checked = true;
                    card.appendChild(chk);
                } else {
                    chk.checked = true;
                    chk.classList.remove('is-hidden');
                }
            });

            selectAllBtn.classList.add('is-hidden');
            authorCopyBtn?.classList.remove('is-hidden');
            cancelBtn?.classList.remove('is-hidden');
        });

        cancelBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            const gridEl = this.host.uiLayer.querySelector('#tm-author-videos-grid') as HTMLElement | null;
            gridEl?.querySelectorAll('.tm-author-select-chk').forEach(chk => {
                chk.classList.add('is-hidden');
            });
            selectAllBtn?.classList.remove('is-hidden');
            authorCopyBtn?.classList.add('is-hidden');
            cancelBtn.classList.add('is-hidden');
        });

        authorCopyBtn?.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (!this.currentAuthorVideos.length) return;
            const gridEl = this.host.uiLayer.querySelector('#tm-author-videos-grid') as HTMLElement | null;
            if (!gridEl) return;

            const selectedIds = new Set<string>();
            gridEl.querySelectorAll('.tm-author-video-card').forEach(card => {
                const chk = card.querySelector('.tm-author-select-chk') as HTMLInputElement | null;
                if (chk && chk.checked) {
                    const id = card.getAttribute('data-id');
                    if (id) selectedIds.add(id);
                }
            });

            const links: string[] = [];
            const copiedIds: string[] = [];
            selectedIds.forEach(id => {
                const video = this.currentAuthorVideos.find(v => String(v.id) === id);
                if (video) {
                    const url = video.originalUrl || video.url || '';
                    if (url) links.push(url);
                    copiedIds.push(String(video.id));
                }
            });

            if (links.length === 0) return;

            try {
                const copied = await copyToClipboard(links.join('\n'));
                if (!copied) throw new Error('Clipboard copy failed');

                const originalText = authorCopyBtn.textContent;
                authorCopyBtn.textContent = t('copied');
                authorCopyBtn.classList.add('is-copied');

                setTimeout(() => {
                    authorCopyBtn.textContent = originalText;
                    authorCopyBtn.classList.remove('is-copied');
                }, 1500);

                showConfirmModal(
                    t('markDownloadedTitle'),
                    tFormat('markDownloadedMessage', { count: links.length }),
                    () => {
                        const downloaded = new Set(loadGM(STORAGE_KEYS.DOWNLOADED, []) as string[]);
                        copiedIds.forEach(id => downloaded.add(id));
                        saveGM(STORAGE_KEYS.DOWNLOADED, Array.from(downloaded));

                        gridEl.querySelectorAll('.tm-author-video-card').forEach(card => {
                            const id = card.getAttribute('data-id') || '';
                            if (downloaded.has(id) && !card.querySelector('.tm-downloaded-badge')) {
                                const badge = document.createElement('div');
                                badge.className = 'tm-downloaded-badge';
                                badge.textContent = t('downloadedBadge');
                                card.appendChild(badge);
                            }
                        });
                        cancelBtn?.click();
                    }
                );
            } catch (err) {
                console.error('Failed to copy blogger links:', err);
            }
        });
    }

    private formatDuration(seconds: number): string {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = Math.floor(seconds % 60);
        if (h > 0) {
            return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        }
        return `${m}:${String(s).padStart(2, '0')}`;
    }
}
