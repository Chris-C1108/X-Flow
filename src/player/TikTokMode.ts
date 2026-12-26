import { VirtualList } from './VirtualList';
import { PlaybackControls } from './PlaybackControls';
import { CommentDrawer } from './CommentDrawer';
import { AuthorPanel } from './AuthorPanel';
import { PoolManager } from '../api/PoolManager';
import { escapeHtml, sanitizeHttpUrl, sanitizeCssUrl } from '../utils/Format';
import { loadJSON, loadGM, saveGM, subscribeStorage, STORAGE_KEYS, BookmarkItem } from '../engine/Storage';
import { UnifiedVideoItem } from '../api/adapters/SiteAdapter';
import { t } from '../utils/i18n';
import { openExternalTab } from '../utils/Dom';
import { ProgressManager } from '../engine/ProgressManager';
import { VolumeLeaseController } from '../engine/VolumeLease';
import { perfMark, perfMeasure } from '../utils/Perf';

export class TikTokMode {
    public isOpen: boolean = false;
    private pool: PoolManager;
    private vl: VirtualList;
    private modal: HTMLElement;
    private uiLayer: HTMLElement;
    private controls: PlaybackControls;
    private commentDrawer: CommentDrawer;
    private authorPanel: AuthorPanel;
    private volumeLease = new VolumeLeaseController();
    private currentIndex: number = 0;
    private loop: boolean;
    private bookmarks: Set<string>;
    private bookmarksList: BookmarkItem[] = [];
    private preloadTimer: ReturnType<typeof setTimeout> | null = null;
    private activeRecoveryTimer: ReturnType<typeof setTimeout> | null = null;
    private nodeLoadSeq: number = 0;
    private onCloseCallback: (() => void) | null = null;
    private onLibraryClickCallback: (() => void) | null = null;
    private titleText: HTMLElement;
    private authorText: HTMLElement;
    private tagsEl: HTMLElement | null = null;
    private pendingStartTime: number = 0;
    private hasBackup: boolean = false;
    private backupCustomPool: UnifiedVideoItem[] | null = null;
    private backupIndex: number = 0;

    constructor(pool: PoolManager) {
        this.pool = pool;
        this.vl = new VirtualList();
        this.loop = !!loadJSON(STORAGE_KEYS.LOOP, false);
        this.bookmarksList = loadGM(STORAGE_KEYS.BOOKMARKS_V2, []) as BookmarkItem[];
        this.bookmarks = new Set(this.bookmarksList.map(b => b.id));

        subscribeStorage<BookmarkItem[]>(STORAGE_KEYS.BOOKMARKS_V2, (newList) => {
            if (Array.isArray(newList)) {
                this.bookmarksList = newList;
                this.bookmarks = new Set(newList.map(b => b.id));
                this.updateActionButtons();
            }
        });

        this.modal = document.createElement('div');
        this.modal.id = 'tm-tiktok-modal';
        this.modal.style.display = 'none';
        this.modal.appendChild(this.vl.container);

        this.uiLayer = document.createElement('div');
        this.uiLayer.className = 'tm-ui-layer';
        this.uiLayer.innerHTML = this.buildUiTemplate();
        this.modal.appendChild(this.uiLayer);

        this.titleText = this.uiLayer.querySelector('#tm-title') as HTMLElement;
        this.authorText = this.uiLayer.querySelector('#tm-author-name') as HTMLElement;
        this.tagsEl = this.uiLayer.querySelector('#tm-tags') as HTMLElement | null;

        this.controls = new PlaybackControls({
            modal: this.modal,
            uiLayer: this.uiLayer,
            isModalOpen: () => this.isOpen,
            getCurrentVideo: () => this.getCurrentVideo(),
            getVideoNodes: () => this.vl.getNodes(),
            onNavigate: (delta) => this.navigate(delta),
            onClose: () => this.closeModal(),
            onOpenAuthorPanel: () => { void this.authorPanel.open(); },
            onTogglePlay: () => this.togglePlayCurrent(),
            onUpdateSwipeTransform: (deltaY) => this.vl.updateTransforms(this.currentIndex, deltaY),
            onSetSwipeTransition: (enable) => this.vl.setTransition(enable),
            onAudioStateChange: (action) => {
                if (action === 'unmute') this.volumeLease.recordAudible();
                else this.volumeLease.recordExplicitMute();
            },
        });

        this.commentDrawer = new CommentDrawer({
            uiLayer: this.uiLayer,
            getCurrentItem: () => this.pool.getDataPool()[this.currentIndex] ?? null,
            fetchComments: (item) => this.pool.fetchComments(item),
            postComment: (item, message) => this.pool.postComment(item, message),
            onBeforeOpen: () => this.authorPanel.close(),
        });

        this.authorPanel = new AuthorPanel({
            uiLayer: this.uiLayer,
            getPoolItems: () => this.pool.getDataPool(),
            getCurrentItem: () => this.pool.getDataPool()[this.currentIndex] ?? null,
            loadAuthorVideos: (username, authorId) => this.pool.fetchAuthorVideos(username, undefined, authorId),
            loadSimilarVideos: (item) => this.pool.fetchSimilarVideos(item),
            onBeforeOpen: () => this.commentDrawer.close(),
            onSelectVideo: (videos, clickedIndex) => {
                if (!this.hasBackup) {
                    this.backupCustomPool = this.pool.getCustomDataPool();
                    this.backupIndex = this.currentIndex;
                    this.hasBackup = true;
                }
                this.uiLayer.querySelector('#tm-back-playlist-btn')?.classList.remove('is-hidden');
                this.pool.setCustomDataPool(videos);
                this.openModal(clickedIndex);
            },
        });

        this.pool.onDataAdded(() => {
            if (this.isOpen) this.updateCountUI();
        });
    }

    public ensureInDom(): void {
        const root = document.getElementById('xflow-app-root') || document.body;
        if (!root) return;
        if (!root.contains(this.modal)) root.appendChild(this.modal);
    }

    public init(): void {
        this.ensureInDom();
        this.controls.init();
        this.commentDrawer.init();
        this.authorPanel.init();
        this.bindActionButtons();
        this.bindVolumeLease();
    }

    public openModal(index: number, startTime?: number): void {
        perfMark('xf:modal-open');
        this.ensureInDom();
        this.isOpen = true;
        this.modal.style.display = 'block';
        setTimeout(() => { if (this.isOpen) this.modal.classList.add('active'); }, 20);

        if (this.volumeLease.shouldDefaultMute()) {
            this.controls.setMuted(true, false);
        }

        this.currentIndex = index;
        this.pendingStartTime = startTime || 0;
        this.controls.resetProgress();
        this.vl.setTransition(false);
        this.vl.updateTransforms(this.currentIndex, 0);

        this.pool.stopPrefetching();
        void this.loadNode(this.currentIndex);
        this.playCurrent();
        this.scheduleNeighborLoad(this.currentIndex - 1, this.currentIndex + 1);
        perfMeasure('xf:modal-open-ready', 'xf:modal-open');
    }

    public closeModal(): void {
        this.clearPreloadTimer();
        this.clearRecoveryTimer();
        this.controls.clearTimers();
        this.commentDrawer.close();
        this.authorPanel.close();
        if (document.pictureInPictureElement) document.exitPictureInPicture().catch(() => {});

        this.isOpen = false;
        this.modal.classList.remove('active');
        setTimeout(() => {
            if (!this.isOpen) {
                this.modal.style.display = 'none';
                this.unloadAllVideos();
            }
        }, 200);

        this.pauseAll();
        this.pool.stopPrefetching();
        this.backupCustomPool = null;
        this.backupIndex = 0;
        this.hasBackup = false;
        this.uiLayer.querySelector('#tm-back-playlist-btn')?.classList.add('is-hidden');
        this.onCloseCallback?.();
    }

    public onClose(cb: () => void): void { this.onCloseCallback = cb; }
    public onLibraryClick(cb: () => void): void { this.onLibraryClickCallback = cb; }

    public retranslateUI(): void {
        if (!this.uiLayer) return;
        this.commentDrawer.retranslateUI();
        this.authorPanel.retranslateUI();
        this.vl.retranslateUI();
        ([
            ['#tm-back-playlist-btn', 'backPlaylist'],
            ['#tm-speed-tip', 'speedTip'],
            ['#tm-bookmark-btn .txt', 'actionBookmark'],
            ['#tm-author-btn .txt', 'actionProfile'],
            ['#tm-download-btn .txt', 'actionDownload'],
            ['#tm-library-btn .txt', 'myBookmarks'],
        ] as const).forEach(([sel, key]) => {
            const el = this.uiLayer.querySelector(sel);
            if (el) el.textContent = t(key);
        });
    }

    private buildUiTemplate(): string {
        return `
            <div class="tm-topbar">
                <div class="tm-pill" id="tm-count" aria-live="polite">1 / 1</div>
                <div class="tm-top-actions">
                    <button type="button" class="tm-btn tm-back-playlist-btn is-hidden" id="tm-back-playlist-btn" aria-label="Back to previous playlist" tabindex="0">${escapeHtml(t('backPlaylist'))}</button>
                    <button type="button" class="tm-btn tm-speed-btn" id="tm-speed-btn" aria-label="Playback speed" tabindex="0"><span id="tm-speed-label">1×</span></button>
                    <button type="button" class="tm-btn is-hidden" id="tm-pip-btn" aria-label="Picture in picture" tabindex="0"><svg viewBox="0 0 24 24"><path d="M19 7h-8v6h8V7zm2-4H3c-1.1 0-2 .9-2 2v14c0 1.1.9 1.98 2 1.98h18c1.1 0 2-.88 2-1.98V5c0-1.1-.9-2-2-2zm0 16.01H3V4.99h18v14.02z"/></svg></button>
                    <button type="button" class="tm-btn" id="tm-close-btn" aria-label="Close" tabindex="0"><svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg></button>
                </div>
            </div>
            <div class="tm-speed-panel" id="tm-speed-panel">${[0.5, 0.75, 1, 1.25, 1.5, 2].map(r =>
                `<button type="button" class="tm-speed-option${r === 1 ? ' active' : ''}" data-rate="${r}">${r}×</button>`
            ).join('')}</div>
            <div class="tm-center-icon" id="tm-center-icon"><svg id="tm-center-svg" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></div>
            <div class="tm-info"><div class="tm-author-name" id="tm-author-name"></div><h2 class="tm-title" id="tm-title"></h2><div class="tm-tags is-hidden" id="tm-tags"></div></div>
            <div class="tm-volume-wrap" id="tm-volume-wrap">
                <button type="button" class="tm-vol-btn" id="tm-vol-btn" aria-label="Toggle mute"><svg id="tm-vol-icon" viewBox="0 0 24 24" width="18" height="18" fill="none"><path d="M11 5L6 9H2V15H6L11 19V5Z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.54 8.46C16.4774 9.39764 17.004 10.6692 17.004 11.995C17.004 13.3208 16.4774 14.5924 15.54 15.53" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.54 5.46C20.4246 7.34535 21.4681 9.90302 21.4681 12.575C21.4681 15.247 20.4246 17.8047 18.54 19.69" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
                <div class="tm-vol-slider-wrap"><div class="tm-vol-fill" id="tm-vol-fill"></div></div>
            </div>
            <div class="tm-progress-wrap" id="tm-progress-wrap" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">
                <div class="tm-progress"><div class="tm-progress-fill" id="tm-progress-fill"></div></div>
                <div class="tm-time" id="tm-time">0:00 / 0:00</div>
            </div>
            <div class="tm-actions" id="tm-actions" role="group" aria-label="Video actions">
                <button type="button" class="tm-action author" id="tm-author-btn" aria-label="Author" tabindex="0"><div class="icon"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg></div><span class="txt">${escapeHtml(t('actionProfile'))}</span></button>
                <button type="button" class="tm-action comment${this.pool.getCapabilities().comments ? '' : ' is-hidden'}" id="tm-comment-btn" aria-label="Comments" tabindex="0"><div class="icon"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M21.99 4c0-1.1-.89-2-1.99-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4-.01-18zM18 14H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z"/></svg></div><span class="txt" id="tm-comment-count">${escapeHtml(t('commentsTitle'))}</span></button>
                <button type="button" class="tm-action bookmark" id="tm-bookmark-btn" aria-label="Bookmark" tabindex="0"><div class="icon"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z"/></svg></div><span class="txt">${escapeHtml(t('actionBookmark'))}</span></button>
                <button type="button" class="tm-action download" id="tm-download-btn" aria-label="Download" tabindex="0"><div class="icon"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg></div><span class="txt">${escapeHtml(t('actionDownload'))}</span></button>
                <button type="button" class="tm-action library" id="tm-library-btn" aria-label="My Library" tabindex="0"><div class="icon"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H8V4h12v12z"/></svg></div><span class="txt">${escapeHtml(t('myBookmarks'))}</span></button>
            </div>
            <div class="tm-speed-tip" id="tm-speed-tip">${escapeHtml(t('speedTip'))}</div>
            <div class="tm-swipe-mask" id="tm-swipe-mask"></div>
            ${CommentDrawer.getTemplate()}
            ${AuthorPanel.getTemplate()}
        `;
    }

    private bindActionButtons(): void {
        const bookmarkBtn = this.uiLayer.querySelector('#tm-bookmark-btn');
        bookmarkBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            const list = this.pool.getDataPool();
            if (!list.length) return;
            const item = list[this.currentIndex];
            const id = String(item.id);
            if (this.bookmarks.has(id)) {
                this.bookmarks.delete(id);
                this.bookmarksList = this.bookmarksList.filter(b => b.id !== id);
                bookmarkBtn.classList.remove('active');
            } else {
                this.bookmarks.add(id);
                const currentSiteKey = item.siteKey || this.pool.getSiteKey();
                this.bookmarksList.push({
                    bookmarkTime: Date.now(),
                    authorId: item.tweet_account || '',
                    videoUrl: item.originalUrl || item.url || '',
                    tweetTitle: item.title || '',
                    currentRankingSite: currentSiteKey,
                    id,
                    url_cd: item.url_cd || '',
                    thumbnail: item.thumbnail || '',
                    duration: item.duration || 0,
                    url: item.url || '',
                    pv: item.pv || 0,
                });
                bookmarkBtn.classList.add('active');
            }
            saveGM(STORAGE_KEYS.BOOKMARKS_V2, this.bookmarksList);
        });

        this.uiLayer.querySelector('#tm-library-btn')?.addEventListener('click', (e) => {
            e.stopPropagation(); this.closeModal(); this.onLibraryClickCallback?.();
        });
        this.uiLayer.querySelector('#tm-back-playlist-btn')?.addEventListener('click', (e) => {
            e.stopPropagation(); this.restorePlaylist();
        });

        this.uiLayer.querySelector('#tm-download-btn')?.addEventListener('click', (e) => {
            e.stopPropagation();
            const list = this.pool.getDataPool();
            if (!list.length) return;
            const item = list[this.currentIndex];
            const safeUrl = sanitizeHttpUrl(item.url);
            if (safeUrl && openExternalTab(safeUrl)) {
                const id = String(item.id);
                const downloaded = new Set(loadGM(STORAGE_KEYS.DOWNLOADED, []) as string[]);
                downloaded.add(id);
                saveGM(STORAGE_KEYS.DOWNLOADED, Array.from(downloaded));
            }
        });
    }

    private navigate(delta: number): void {
        perfMark('xf:switch-start');
        this.clearPreloadTimer();
        this.clearRecoveryTimer();
        this.pool.stopPrefetching();
        const list = this.pool.getDataPool();
        if (!list.length) return;

        this.pauseAll();
        this.controls.resetProgress();

        let nextIndex = this.currentIndex + delta;
        if (nextIndex < 0) {
            nextIndex = list.length - 1;
        } else if (nextIndex >= list.length) {
            if (this.pool.hasMoreData()) {
                if (!this.pool.getIsLoading()) void this.pool.fetchNextPage();
                return;
            }
            nextIndex = 0;
        }

        this.currentIndex = nextIndex;
        this.vl.setTransition(true);
        this.vl.updateTransforms(this.currentIndex, 0);

        void this.loadNode(this.currentIndex);
        perfMeasure('xf:switch-duration', 'xf:switch-start');
        this.scheduleNeighborLoad(this.currentIndex + delta, this.currentIndex - delta);

        setTimeout(() => { if (this.isOpen) this.playCurrent(); }, 350);
        if (this.currentIndex >= list.length - 5) void this.pool.fetchNextPage();
    }

    private clearPreloadTimer(): void {
        if (this.preloadTimer) { clearTimeout(this.preloadTimer); this.preloadTimer = null; }
    }

    private clearRecoveryTimer(): void {
        if (this.activeRecoveryTimer) { clearTimeout(this.activeRecoveryTimer); this.activeRecoveryTimer = null; }
    }

    private scheduleNeighborLoad(firstIdx: number, secondIdx: number): void {
        this.clearPreloadTimer();
        this.preloadTimer = setTimeout(() => {
            if (!this.isOpen) return;
            void this.loadNode(firstIdx);
            void this.loadNode(secondIdx);
            void this.pool.startPrefetching(this.currentIndex, 3, 1200);
            this.schedulePreload();
        }, 1500);
    }

    private restorePlaylist(): void {
        if (!this.hasBackup) return;
        if (this.backupCustomPool) this.pool.setCustomDataPool(this.backupCustomPool);
        const idx = this.backupIndex;
        this.backupCustomPool = null;
        this.backupIndex = 0;
        this.hasBackup = false;
        this.uiLayer.querySelector('#tm-back-playlist-btn')?.classList.add('is-hidden');
        this.openModal(idx);
    }

    private async loadNode(logicalIndex: number, forceReload: boolean = false): Promise<void> {
        const list = this.pool.getDataPool();
        if (logicalIndex < 0 || logicalIndex >= list.length) return;

        const item = list[logicalIndex];
        const node = this.vl.getNode(logicalIndex);
        const video = node.querySelector('.tm-video') as HTMLVideoElement;
        const thumb = node.querySelector('.tm-thumb') as HTMLImageElement;
        const errorOverlay = node.querySelector('.tm-error-overlay');
        const idxStr = logicalIndex.toString();
        const isSameNode = video.getAttribute('data-index') === idxStr;
        const needsReset =
            !isSameNode ||
            forceReload ||
            Boolean(errorOverlay && !errorOverlay.classList.contains('hidden')) ||
            Boolean(video.error);

        const loadSeq = needsReset ? ++this.nodeLoadSeq : Number(video.dataset.loadSeq || 0);
        if (needsReset) {
            video.dataset.loadSeq = String(loadSeq);
        }

        const isStale = () =>
            video.getAttribute('data-index') !== idxStr ||
            video.dataset.loadSeq !== String(loadSeq);

        const showError = () => {
            if (isStale()) return;
            thumb.classList.add('hidden');
            video.style.opacity = '0';
            errorOverlay?.classList.remove('hidden');
        };

        if (needsReset) {
            video.pause();
            video.removeAttribute('src');
            try { video.load(); } catch {}

            video.setAttribute('data-index', idxStr);
            video.loop = this.loop;
            video.preload = logicalIndex === this.currentIndex ? 'auto' : 'metadata';
            const safeThumb = sanitizeHttpUrl(item.thumbnail);
            thumb.src = safeThumb;
            node.style.backgroundImage = safeThumb ? `url("${sanitizeCssUrl(safeThumb)}")` : 'none';
            node.style.backgroundSize = 'cover';
            node.style.backgroundPosition = 'center';
            thumb.classList.remove('hidden');
            video.style.opacity = '0';
            errorOverlay?.classList.add('hidden');

            const showVideo = () => {
                if (isStale()) return;
                thumb.classList.add('hidden');
                video.style.opacity = '1';
                errorOverlay?.classList.add('hidden');
            };

            let recoveryAttempted = false;
            video.oncanplay = showVideo;
            video.onplaying = showVideo;
            video.onloadedmetadata = showVideo;
            video.onerror = () => {
                if (isStale()) return;
                if (logicalIndex !== this.currentIndex) {
                    thumb.classList.remove('hidden');
                    video.style.opacity = '0';
                    errorOverlay?.classList.add('hidden');
                    return;
                }
                if (recoveryAttempted) {
                    showError();
                    return;
                }
                recoveryAttempted = true;

                const variantAlt = Array.isArray(item.variants)
                    ? item.variants
                        .map(v => sanitizeHttpUrl(v.url))
                        .find(u => Boolean(u) && u !== video.src)
                    : '';
                const rawPreview = item.previewUrl || '';
                const isVideoPreview = Boolean(rawPreview) && !/\.(?:jpe?g|png|webp|gif|avif)(?:$|\?)/i.test(rawPreview);
                const previewAlt = isVideoPreview ? sanitizeHttpUrl(rawPreview) : '';
                const altUrl = variantAlt || (previewAlt && previewAlt !== video.src ? previewAlt : '');

                if (altUrl) {
                    video.src = altUrl;
                    video.play().catch(() => {});
                    return;
                }

                this.clearRecoveryTimer();
                if (this.pool.supportsLazyDetails()) {
                    this.activeRecoveryTimer = setTimeout(() => {
                        this.activeRecoveryTimer = null;
                        if (!this.isOpen || this.currentIndex !== logicalIndex || isStale()) return;
                        void this.pool.loadDetails(item, { force: true })
                            .then((refreshed) => {
                                if (!this.isOpen || this.currentIndex !== logicalIndex || isStale()) return;
                                const nextUrl = sanitizeHttpUrl(refreshed.url);
                                if (!nextUrl) {
                                    showError();
                                    return;
                                }
                                video.src = nextUrl;
                                video.load();
                                video.play().catch(() => {});
                            })
                            .catch(() => {
                                if (!isStale()) showError();
                            });
                    }, 500);
                    return;
                }

                this.activeRecoveryTimer = setTimeout(() => {
                    this.activeRecoveryTimer = null;
                    if (!this.isOpen || this.currentIndex !== logicalIndex || isStale()) return;
                    video.load();
                    video.play().catch(() => {});
                }, 500);
            };
        }

        const loadPromise = this.pool.loadDetails(item, { force: forceReload });
        let resolvedItem = item;
        try {
            resolvedItem = await loadPromise;
        } catch {
            if (isStale()) return;
            if (logicalIndex === this.currentIndex) {
                showError();
                this.playCurrent();
            }
            return;
        }
        if (isStale()) return;
        const safeVideoUrl = sanitizeHttpUrl(resolvedItem.url);
        if (!safeVideoUrl) {
            if (logicalIndex === this.currentIndex) {
                showError();
                this.playCurrent();
            }
            return;
        }
        if (video.src !== safeVideoUrl || forceReload) video.src = safeVideoUrl;
        if (logicalIndex === this.currentIndex) {
            this.playCurrent();
            this.scheduleNeighborLoad(this.currentIndex - 1, this.currentIndex + 1);
        }
    }

    private pauseAll(): void {
        const list = this.pool.getDataPool();
        if (list.length && this.currentIndex >= 0 && this.currentIndex < list.length) {
            const currentItem = list[this.currentIndex];
            const currentVideo = this.getCurrentVideo();
            if (currentVideo && currentVideo.duration && !currentVideo.paused) {
                ProgressManager.getInstance().saveProgress(String(currentItem.id), currentVideo.currentTime, currentVideo.duration, true);
            }
        }
        this.vl.getNodes().forEach(n => (n.querySelector('.tm-video') as HTMLVideoElement | null)?.pause());
    }

    private unloadAllVideos(): void {
        this.vl.getNodes().forEach(n => {
            const v = n.querySelector('.tm-video') as HTMLVideoElement | null;
            if (v) {
                v.pause();
                v.removeAttribute('src');
                try { v.load(); } catch {}
                v.removeAttribute('data-index');
            }
            n.querySelector('.tm-thumb')?.classList.add('hidden');
            n.style.backgroundImage = 'none';
        });
    }

    private updateActionButtons(): void {
        const item = this.pool.getDataPool()[this.currentIndex];
        const bookmarkBtn = this.uiLayer?.querySelector('#tm-bookmark-btn');
        if (bookmarkBtn && item) bookmarkBtn.classList.toggle('active', this.bookmarks.has(String(item.id)));
        const commentBtn = this.uiLayer?.querySelector('#tm-comment-btn');
        if (commentBtn) commentBtn.classList.toggle('is-hidden', !this.pool.getCapabilities().comments);
    }

    private playCurrent(): void {
        const list = this.pool.getDataPool();
        if (!list.length) return;

        const item = list[this.currentIndex];
        const videoId = String(item.id);
        const cleanName = this.getCleanBloggerName(item.authorDisplayName || (item.tweet_account !== 'loading' ? item.tweet_account : '') || '');
        if (this.authorText) this.authorText.textContent = cleanName;
        const hasRealTitle = Boolean(item.title && item.title !== 'Loading...');
        const resolvedTitle = hasRealTitle ? item.title : (item.isDetailsLoaded ? '' : t('loadingText'));
        this.titleText.textContent = resolvedTitle;
        this.titleText.style.display = resolvedTitle ? '' : 'none';

        if (this.tagsEl) {
            const tags = Array.isArray(item.tags) ? item.tags.filter(Boolean).slice(0, 3) : [];
            if (tags.length > 0) {
                this.tagsEl.innerHTML = tags.map(tag => `<span class="tm-tag-pill">#${escapeHtml(tag)}</span>`).join('');
                this.tagsEl.classList.remove('is-hidden');
            } else {
                this.tagsEl.innerHTML = '';
                this.tagsEl.classList.add('is-hidden');
            }
        }

        this.updateCountUI();
        this.updateActionButtons();
        this.commentDrawer.updateCountBadge(item);

        const video = this.getCurrentVideo();
        this.controls.applyAudioStateToVideo(video);

        const savedItem = ProgressManager.getInstance().getProgressItem(videoId);
        const startTime = this.pendingStartTime || (savedItem ? savedItem.time : 0) || 0;
        if (startTime > 0) {
            const duration = video.duration || item.duration || (savedItem ? savedItem.duration : 0) || 0;
            this.controls.updateProgressDisplay(startTime, duration);
        }

        if (startTime > 0 && item.url && video.src === sanitizeHttpUrl(item.url)) {
            this.pendingStartTime = 0;
            if (video.readyState >= 1) video.currentTime = startTime;
            else video.addEventListener('loadedmetadata', () => { video.currentTime = startTime; }, { once: true });
        }

        if (video.getAttribute('src')) {
            video.play().catch(e => console.log('Autoplay prevented', e));
        }

        const authorBtn = this.uiLayer.querySelector<HTMLButtonElement>('#tm-author-btn');
        if (authorBtn) {
            authorBtn.classList.remove('is-hidden');
            const btnText = authorBtn.querySelector('.txt');
            if (btnText) btnText.textContent = cleanName || t('authorFallback');
            authorBtn.onclick = (e) => { e.stopPropagation(); void this.authorPanel.open(); };
        }

        video.onleavepictureinpicture = () => {
            if (video.getAttribute('data-index') !== this.currentIndex.toString()) return;
            if (this.isOpen && !video.paused) video.play().catch(() => {});
        };

        this.controls.clearHighlightMarkers();

        video.ontimeupdate = () => {
            if (video.getAttribute('data-index') !== this.currentIndex.toString() || !video.duration) return;
            this.controls.updateProgressDisplay(video.currentTime, video.duration);
            ProgressManager.getInstance().saveProgress(videoId, video.currentTime, video.duration, false);
        };

        video.onended = () => {
            if (video.getAttribute('data-index') !== this.currentIndex.toString()) return;
            if (!this.loop) this.navigate(1);
        };
    }

    private schedulePreload(): void {
        this.clearPreloadTimer();
        const list = this.pool.getDataPool();
        if (!list.length) return;

        const checkAndPreload = () => {
            const video = this.getCurrentVideo();
            if (!video) return;

            let bufferedAhead = 0;
            const time = video.currentTime;
            for (let i = 0; i < video.buffered.length; i++) {
                const start = video.buffered.start(i);
                const end = video.buffered.end(i);
                if (time >= start && time <= end) {
                    bufferedAhead = end - time;
                    break;
                }
            }

            if (video.readyState >= 3 || bufferedAhead >= 6 || video.ended) {
                const nextIdx = this.currentIndex + 1;
                if (nextIdx < list.length) void this.preloadNode(nextIdx);
            } else {
                this.preloadTimer = setTimeout(checkAndPreload, 1500);
            }
        };

        this.preloadTimer = setTimeout(checkAndPreload, 2000);
    }

    private async preloadNode(logicalIndex: number): Promise<void> {
        const list = this.pool.getDataPool();
        if (logicalIndex < 0 || logicalIndex >= list.length) return;
        const video = this.vl.getNode(logicalIndex).querySelector('.tm-video') as HTMLVideoElement;
        const resolvedItem = await this.pool.loadDetails(list[logicalIndex]);
        if (video.getAttribute('data-index') === logicalIndex.toString() && logicalIndex !== this.currentIndex) {
            video.preload = 'auto';
            const safeVideoUrl = sanitizeHttpUrl(resolvedItem.url);
            if (safeVideoUrl && video.src !== safeVideoUrl) video.src = safeVideoUrl;
        }
    }

    private getCurrentVideo(): HTMLVideoElement {
        return this.vl.getNode(this.currentIndex).querySelector('.tm-video') as HTMLVideoElement;
    }

    private togglePlayCurrent(): void {
        const node = this.vl.getNode(this.currentIndex);
        const errorOverlay = node.querySelector('.tm-error-overlay');
        if (errorOverlay && !errorOverlay.classList.contains('hidden')) {
            void this.loadNode(this.currentIndex, true);
            return;
        }
        const video = this.getCurrentVideo();
        if (video.paused) {
            video.play().catch(e => console.log('Play prevented', e));
            this.controls.showCenterPlayPauseIcon(false);
        } else {
            video.pause();
            this.controls.showCenterPlayPauseIcon(true);
        }
    }

    private updateCountUI(): void {
        const list = this.pool.getDataPool();
        const countSpan = this.uiLayer.querySelector('#tm-count');
        if (countSpan) countSpan.textContent = `${this.currentIndex + 1} / ${list.length}${this.pool.hasMoreData() ? '+' : ''}`;
    }

    private getCleanBloggerName(name: string): string {
        return name ? name.replace(/的视频(空间)?$/g, '').trim() : '';
    }

    private bindVolumeLease(): void {
        this.volumeLease.attachLifecycleListeners({
            isOpen: () => this.isOpen,
            isActivelyPlayingAudible: () => !this.controls.getIsMuted() && !this.getCurrentVideo().paused,
            applyDefaultMute: () => this.controls.setMuted(true, false),
        });
        const syncAudible = () => { if (this.isOpen && !this.controls.getIsMuted()) this.volumeLease.recordAudible(); };
        this.vl.getNodes().forEach(n => {
            const v = n.querySelector('.tm-video') as HTMLVideoElement | null;
            v?.addEventListener('play', syncAudible);
            v?.addEventListener('pause', syncAudible);
        });
    }
}
