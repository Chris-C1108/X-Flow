import { PoolManager } from '../api/PoolManager';
import { QueryState } from '../api/CacheManager';
import { Components } from './Components';
import { FilterGroup } from '../api/adapters/SiteAdapter';
import { formatCount, escapeHtml, sanitizeHttpUrl } from '../utils/Format';
import { log } from '../utils/Logger';
import { t } from '../utils/i18n';
import { loadGM, STORAGE_KEYS } from '../engine/Storage';
import { TikTokMode } from '../player/TikTokMode';
import { CardPreview } from './CardPreview';
import { FilterBar } from './FilterBar';
import { BookmarksView } from './BookmarksView';

/**
 * 核心容器装配与数据展示调度
 */
export class Layout {
    private pool: PoolManager;
    private rootElement: HTMLElement | null = null;
    private player: TikTokMode;
    private cardPreview: CardPreview;
    private filterBar: FilterBar;
    private bookmarksView: BookmarksView;

    constructor() {
        this.pool = new PoolManager();
        this.player = new TikTokMode(this.pool);
        this.cardPreview = new CardPreview();

        this.bookmarksView = new BookmarksView({
            getDataPool: () => this.pool.getDataPool(),
            onRefreshRequested: () => this.loadBookmarksData(),
        });

        this.filterBar = new FilterBar({
            getActiveFilters: () => this.getActiveFilters(),
            getCurrentQuery: () => this.pool.getCurrentQuery(),
            isBookmarksView: () => this.bookmarksView.isActive,
            onFilterSelected: async (groupId, value) => {
                const primaryGroupId = this.getActiveFilters()[0]?.id || 'range';
                if (this.bookmarksView.isActive && (groupId === primaryGroupId || groupId === 'range')) {
                    this.bookmarksView.isActive = false;
                    this.pool.clearCustomDataPool();
                    this.createPageStructure();
                    this.bindEvents();
                }
                await this.applyFilters({ [groupId]: value });
            },
            onBookmarkSiteSelected: async (site) => {
                await this.applyFilters({ bookmarkSite: site });
            },
            onBookmarkSortSelected: async (sort) => {
                await this.applyFilters({ bookmarkSort: sort });
            },
            onOpenBookmarks: () => this.switchToBookmarksView(),
            onLanguageChanged: () => {
                this.createPageStructure();
                this.bindEvents();
                this.player.retranslateUI();
                this.renderAll();
            },
        });
    }

    public init(root: HTMLElement): void {
        this.rootElement = root;
        if (this.rootElement) {
            this.rootElement.className = this.pool.getApiClient().getIsAnime() ? 'theme-anime' : 'theme-real';
        }
        this.createPageStructure();
        this.bindEvents();
        this.player.init();
        this.player.onClose(() => {
            if (this.bookmarksView.isActive) {
                this.loadBookmarksData();
            } else {
                this.playNo1AutoVideo();
            }
        });
        this.player.onLibraryClick(() => {
            this.switchToBookmarksView();
        });
        this.bindDetailLoaderListener();
        void this.loadInitialData();
    }

    private getActiveFilters(): FilterGroup[] {
        return this.pool.getFilterGroups();
    }

    private bindDetailLoaderListener(): void {
        this.pool.onDetailLoaded((item) => {
            const grid = document.getElementById('grid-container');
            if (!grid) return;
            const cards = grid.querySelectorAll('.media-card');
            for (const card of cards) {
                const indexAttr = card.getAttribute('data-index');
                if (!indexAttr) continue;
                const index = parseInt(indexAttr, 10);
                const poolItem = this.bookmarksView.isActive
                    ? this.pool.getCustomDataPool()?.[index]
                    : this.pool.getDataPool()[index];
                if (poolItem && poolItem.id === item.id) {
                    const safeUrl = sanitizeHttpUrl(item.url);
                    if (safeUrl) card.setAttribute('data-video-url', safeUrl);
                    const authorEl = card.querySelector('.card-author');
                    if (authorEl) {
                        authorEl.textContent = this.getCleanBloggerName(item.authorDisplayName || item.tweet_account || '');
                    }
                    let titleEl = card.querySelector('.card-title');
                    if (!titleEl && item.title) {
                        titleEl = document.createElement('div');
                        titleEl.className = 'card-title';
                        const infoEl = card.querySelector('.card-info');
                        if (infoEl) {
                            const statsEl = infoEl.querySelector('.card-stats');
                            if (statsEl) infoEl.insertBefore(titleEl, statsEl);
                            else infoEl.appendChild(titleEl);
                        }
                    }
                    if (titleEl && item.title) {
                        titleEl.textContent = item.title;
                    }
                    break;
                }
            }
        });
    }

    private createPageStructure(): void {
        if (!this.rootElement) return;

        const filters = this.getActiveFilters();
        const activeParams = this.pool.getCurrentQuery();

        this.rootElement.innerHTML = `
            <div class="noise-overlay"></div>
            <div class="app-layout">
                ${Components.getSidebarHTML(filters, activeParams, this.bookmarksView.isActive)}
                <main class="main-container" id="main-scroll">
                    ${Components.getTopBarHTML(this.pool.getApiClient().getIsAnime(), filters, activeParams)}
                    <div class="content-pad">
                        <div class="filter-section-container">
                            <div class="filter-header-row">
                                <h2 class="section-title" id="section-title"></h2>
                                <button type="button" class="filter-toggle-btn ${filters.length > 2 ? '' : 'is-hidden'}" id="filter-toggle-btn" aria-label="Toggle Filters">
                                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M10 18v-6L3 5V3h18v2l-7 7v6l-4 2z"/></svg>
                                    <span>${escapeHtml(t('filter'))}</span>
                                </button>
                            </div>
                            <div class="filter-expand-panel hidden" id="filter-expand-panel"></div>
                        </div>
                        <div class="media-grid" id="grid-container">
                            ${this.generateSkeletons()}
                        </div>
                    </div>
                </main>
            </div>
        `;

        this.renderFilterPanel();
        this.filterBar.updateSectionTitle(filters, activeParams);

        const toggleBtn = document.getElementById('filter-toggle-btn');
        if (toggleBtn) {
            toggleBtn.classList.toggle('is-hidden', filters.length === 0);
        }
    }

    private renderFilterPanel(): void {
        const panel = document.getElementById('filter-expand-panel');
        if (!panel) return;
        if (this.bookmarksView.isActive) {
            this.bookmarksView.renderFilterPanel(panel);
            return;
        }
        this.filterBar.renderStandardPanel(panel, this.getActiveFilters(), this.pool.getCurrentQuery());
    }

    private generateSkeletons(): string {
        return Array(6).fill(0).map(() => `
            <div class="media-card media-card--skeleton">
                <div class="skeleton-pulse"></div>
            </div>
        `).join('');
    }

    private async applyFilters(partial: Partial<QueryState>, opts?: { channelSwitch?: boolean }): Promise<void> {
        this.pool.stopPrefetching();
        if (this.bookmarksView.isActive) {
            if (partial.bookmarkSite !== undefined) {
                this.bookmarksView.filterSite = partial.bookmarkSite;
            }
            if (partial.bookmarkSort !== undefined) {
                this.bookmarksView.sort = partial.bookmarkSort;
            }
            this.loadBookmarksData();
            return;
        }

        const willHitCache = this.pool.hasFreshCache(partial);
        if (!willHitCache) {
            const grid = document.getElementById('grid-container');
            if (grid) grid.innerHTML = this.generateSkeletons();
        }

        if (opts?.channelSwitch && partial.isAnimeOnly !== undefined) {
            if (this.rootElement) {
                this.rootElement.className = partial.isAnimeOnly ? 'theme-anime' : 'theme-real';
            }
            this.createPageStructure();
            this.bindEvents();
        }

        try {
            const result = await this.pool.loadInitialData(partial);
            this.filterBar.syncFiltersUI(this.getActiveFilters(), this.pool.getCurrentQuery() as Record<string, string>);
            if (this.pool.getDataPool().length === 0) {
                this.renderEmptyState();
            } else {
                this.renderAll();
            }
            log(`applyFilters: ${willHitCache ? 'Cache HIT ⚡' : 'Fetched'} (fromCache=${result.fromCache})`);
        } catch (error) {
            console.error('Failed to apply filters:', error);
            this.renderErrorState();
        }

        this.schedulePreloads();
    }

    private schedulePreloads(): void {
        const q = this.pool.getCurrentQuery();
        const filters = this.getActiveFilters();
        const primaryGroup = filters.find(g => g.type === 'range' || g.id === 'range' || g.id === 'category') || filters[0];
        const primaryKey = primaryGroup?.id || 'range';
        const options = primaryGroup ? primaryGroup.options.map(o => o.id) : ['daily', 'weekly', 'monthly', 'all'];
        const currentPrimaryValue = q[primaryKey] ?? q.range;
        const nextPrimaryValue = options.find(opt => opt !== currentPrimaryValue);

        const sameChannelOtherPrimary: QueryState | null = nextPrimaryValue
            ? {
                ...q,
                [primaryKey]: nextPrimaryValue,
                perPage: q.perPage ?? 50,
            }
            : null;

        const supportsAnimeChannel = this.pool.getCapabilities().animeChannel;
        const otherChannel: QueryState | null = supportsAnimeChannel
            ? {
                ...q,
                isAnimeOnly: !q.isAnimeOnly,
                perPage: q.perPage ?? 50,
            }
            : null;

        if (!sameChannelOtherPrimary && !otherChannel) return;

        setTimeout(() => {
            const p1 = sameChannelOtherPrimary ? this.pool.preload(sameChannelOtherPrimary) : Promise.resolve();
            if (otherChannel) {
                void p1.then(() => this.pool.preload(otherChannel));
            }
        }, 1500);
    }

    private bindEvents(): void {
        this.filterBar.bindDomEvents(this.rootElement);
        this.bookmarksView.ensureGlobalListeners();

        const mainContainer = document.getElementById('main-scroll');
        if (mainContainer) {
            let isFetching = false;
            let lastScrollTop = 0;

            mainContainer.addEventListener('scroll', () => {
                const scrollTop = mainContainer.scrollTop;
                const scrollHeight = mainContainer.scrollHeight;
                const clientHeight = mainContainer.clientHeight;

                if (scrollTop > lastScrollTop && !isFetching) {
                    const threshold = Math.min(scrollHeight * 0.3, 800);
                    if (scrollTop + clientHeight >= scrollHeight - threshold) {
                        isFetching = true;
                        void this.loadMoreData().finally(() => {
                            isFetching = false;
                        });
                    }
                }
                lastScrollTop = scrollTop;
            }, { passive: true });
        }

        const gridContainer = document.getElementById('grid-container');
        if (gridContainer) {
            this.cardPreview.bindGridEvents(gridContainer, {
                getItem: (index) => (
                    this.bookmarksView.isActive
                        ? this.pool.getCustomDataPool()?.[index]
                        : this.pool.getDataPool()[index]
                ) ?? null,
                loadDetails: (item) => this.pool.loadDetails(item),
                onOpenPlayer: (index, startTime) => this.player.openModal(index, startTime),
            });
        }
    }

    private async loadInitialData(): Promise<void> {
        try {
            const filters = this.getActiveFilters();
            const defaultParams: Partial<QueryState> = {};
            filters.forEach(group => {
                if (group.options && group.options.length > 0) {
                    defaultParams[group.id] = group.options[0].id;
                }
            });
            await this.pool.loadInitialData(defaultParams);
            this.filterBar.syncFiltersUI(filters, this.pool.getCurrentQuery() as Record<string, string>);

            if (this.pool.getDataPool().length === 0) {
                this.renderEmptyState();
            } else {
                this.renderAll();
            }
            this.schedulePreloads();
        } catch (error) {
            console.error('Failed to load initial data:', error);
            this.renderErrorState();
        }
    }

    private async loadMoreData(): Promise<void> {
        try {
            const prevLength = this.pool.getDataPool().length;
            this.pool.stopPrefetching();

            const newData = await this.pool.fetchNextPage();
            if (newData && newData.length > 0) {
                this.renderGrid(true);
                this.scheduleHomepagePrefetch(prevLength);
            } else if (this.pool.getDataPool().length === 0) {
                this.renderEmptyState();
            }
        } catch (error) {
            console.error('Failed to load more data:', error);
            this.appendRetryBlock();
        }
    }

    private loadBookmarksData(): void {
        const { videos, siteLabel, sortLabel } = this.bookmarksView.buildViewData();
        this.pool.setCustomDataPool(videos);

        const el = document.getElementById('section-title');
        if (el) {
            el.innerHTML = `${escapeHtml(t('myBookmarks'))} · ${escapeHtml(siteLabel)} · ${escapeHtml(sortLabel)} <button type="button" class="back-to-rankings-btn" id="back-to-rankings-btn">${escapeHtml(t('backToRankings'))}</button>`;
            document.getElementById('back-to-rankings-btn')?.addEventListener('click', (ev) => {
                ev.stopPropagation();
                this.bookmarksView.isActive = false;
                this.pool.clearCustomDataPool();
                this.createPageStructure();
                this.bindEvents();
                void this.loadInitialData();
            });
        }

        this.renderFilterPanel();

        if (videos.length === 0) {
            this.renderEmptyState();
        } else {
            this.renderGrid(false);
            this.playNo1AutoVideo();
        }
    }

    private renderAll(): void {
        this.filterBar.updateSectionTitle(this.getActiveFilters(), this.pool.getCurrentQuery());
        this.renderGrid(false);
        this.playNo1AutoVideo();
        this.scheduleHomepagePrefetch(0);
    }

    private renderEmptyState(): void {
        if (!this.bookmarksView.isActive) {
            this.filterBar.updateSectionTitle(this.getActiveFilters(), this.pool.getCurrentQuery());
        }
        const container = document.getElementById('grid-container');
        if (container) {
            container.innerHTML = `
                <div class="empty-state">
                    <svg viewBox="0 0 24 24" fill="var(--text-400)"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
                    <h3>${escapeHtml(t('emptyTitle'))}</h3>
                    <p>${t('emptyDesc')}</p>
                </div>
            `;
        }
    }

    private renderErrorState(): void {
        this.filterBar.updateSectionTitle(this.getActiveFilters(), this.pool.getCurrentQuery());
        const container = document.getElementById('grid-container');
        if (container) {
            container.innerHTML = `
                <div class="empty-state">
                    <svg viewBox="0 0 24 24" fill="var(--accent-primary)"><path d="M11 15h2v2h-2zm0-8h2v6h-2zm.99-5C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8z"/></svg>
                    <h3>${escapeHtml(t('errorTitle'))}</h3>
                    <p class="empty-state-desc">${escapeHtml(t('errorDesc'))}</p>
                    <button type="button" class="retry-btn" id="tm-retry-connect-btn">${escapeHtml(t('retryConnect'))}</button>
                </div>
            `;
            document.getElementById('tm-retry-connect-btn')?.addEventListener('click', () => {
                if (container) container.innerHTML = this.generateSkeletons();
                void this.loadInitialData();
            }, { once: true });
        }
    }

    private appendRetryBlock(): void {
        const container = document.getElementById('grid-container');
        if (!container || document.getElementById('tm-retry-block')) return;

        container.insertAdjacentHTML('beforeend', `
            <div id="tm-retry-block" class="retry-block">
                <p class="retry-block-msg">${escapeHtml(t('loadError'))}</p>
                <button type="button" class="retry-btn" id="tm-retry-load">${escapeHtml(t('retry'))}</button>
            </div>
        `);

        document.getElementById('tm-retry-load')?.addEventListener('click', () => {
            document.getElementById('tm-retry-block')?.remove();
            void this.loadMoreData();
        });
    }

    private switchToBookmarksView(): void {
        this.bookmarksView.isActive = true;
        this.createPageStructure();
        this.bindEvents();
        this.loadBookmarksData();
    }

    private playNo1AutoVideo(): void {
        const item = (
            this.bookmarksView.isActive
                ? this.pool.getCustomDataPool()?.[0]
                : this.pool.getDataPool()[0]
        ) ?? null;
        void this.cardPreview.playNo1AutoVideo(item, (v) => this.pool.loadDetails(v));
    }

    private getCleanBloggerName(name: string): string {
        return name ? name.replace(/的视频(空间)?$/g, '').trim() : '';
    }

    private scheduleHomepagePrefetch(startIndex: number = 0): void {
        this.pool.stopPrefetching();
        if (this.bookmarksView.isActive) return;

        setTimeout(() => {
            const playerModal = document.getElementById('tm-tiktok-modal');
            const isPlayerOpen = playerModal && (playerModal.classList.contains('active') || playerModal.style.display === 'block');
            if (!isPlayerOpen && !this.bookmarksView.isActive) {
                void this.pool.startPrefetching(startIndex, 8, 1200);
            }
        }, 2500);
    }

    private renderGrid(append: boolean = false): void {
        const container = document.getElementById('grid-container');
        if (!container) return;

        const list = this.pool.getDataPool();
        let html = '';
        const startIndex = append ? container.children.length : 0;

        document.getElementById('tm-retry-block')?.remove();
        const downloadedSet = new Set(loadGM(STORAGE_KEYS.DOWNLOADED, []) as string[]);

        for (let i = startIndex; i < list.length; i++) {
            const item = list[i];
            const rankNum = i + 1;
            const rankClass = rankNum === 1 ? 'rank-1' : (rankNum === 2 ? 'rank-2' : (rankNum === 3 ? 'rank-3' : ''));
            const isDownloaded = downloadedSet.has(item.id);
            const safeUrl = sanitizeHttpUrl(item.url);
            const safeThumb = sanitizeHttpUrl(item.thumbnail);

            html += `
            <div class="media-card" style="animation-delay: ${(i % 20) * 0.05}s" data-index="${i}" ${safeUrl ? `data-video-url="${escapeHtml(safeUrl)}"` : ''} role="button" tabindex="0" aria-label="${escapeHtml(item.title || 'Video card')}">
                <img src="${escapeHtml(safeThumb)}" alt="${escapeHtml(item.title || 'Thumbnail')}" class="card-img" loading="lazy" referrerpolicy="no-referrer">
                <div class="card-overlay"></div>
                <div class="card-rank ${rankClass}">No.${rankNum}</div>
                ${isDownloaded ? `<div class="card-downloaded-badge">${escapeHtml(t('downloadedBadge'))}</div>` : ''}
                <div class="card-info">
                    <div class="card-author">${escapeHtml(this.getCleanBloggerName(item.authorDisplayName || item.tweet_account || ''))}</div>
                    ${item.title ? `<div class="card-title">${escapeHtml(item.title)}</div>` : ''}
                    <div class="card-stats">
                        <span class="stat"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54z"/></svg> ${formatCount(item.favorite)}</span>
                        ${item.commentCount ? `<span class="stat"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M21.99 4c0-1.1-.89-2-1.99-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4-.01-18zM18 14H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z"/></svg> ${formatCount(item.commentCount)}</span>` : ''}
                        <span class="stat"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z"/></svg> ${formatCount(item.pv)}</span>
                    </div>
                </div>
            </div>`;
        }

        if (append) container.insertAdjacentHTML('beforeend', html);
        else container.innerHTML = html;
    }
}
