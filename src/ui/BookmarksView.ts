import { SITE_REGISTRY, normalizeBookmarkSiteKey } from '../api/adapters/SiteRegistry';
import type { UnifiedVideoItem } from '../api/adapters/SiteAdapter';
import { escapeHtml } from '../utils/Format';
import { t, tFormat } from '../utils/i18n';
import { loadGM, saveGM, subscribeStorage, STORAGE_KEYS, BookmarkItem } from '../engine/Storage';
import { showConfirmModal } from '../utils/Dom';
import { copyToClipboard } from '../utils/Clipboard';

export interface BookmarksViewHost {
    getDataPool: () => UnifiedVideoItem[];
    onRefreshRequested: () => void;
}

export class BookmarksView {
    public isActive: boolean = false;
    public filterSite: string = 'all';
    public sort: string = 'recent';
    public includeDownloaded: boolean = true;

    private host: BookmarksViewHost;
    private globalEventsBound: boolean = false;

    constructor(host: BookmarksViewHost) {
        this.host = host;

        subscribeStorage(STORAGE_KEYS.BOOKMARKS_V2, (_newList, _oldList, remote) => {
            if (remote && this.isActive) {
                this.host.onRefreshRequested();
            }
        });

        subscribeStorage(STORAGE_KEYS.DOWNLOADED, (_newDownloaded, _oldDownloaded, remote) => {
            if (remote && this.isActive) {
                this.host.onRefreshRequested();
            }
        });
    }

    public ensureGlobalListeners(): void {
        if (this.globalEventsBound) return;
        this.globalEventsBound = true;

        document.addEventListener('change', (e) => {
            const chk = e.target as HTMLInputElement;
            if (chk.id === 'bookmark-include-downloaded-chk') {
                this.includeDownloaded = chk.checked;
                this.host.onRefreshRequested();
            }
        });

        document.addEventListener('click', async (e) => {
            const target = e.target as HTMLElement;

            const selectAllBtn = target.closest('#bookmark-select-all-btn') as HTMLButtonElement | null;
            if (selectAllBtn) {
                e.stopPropagation();
                document.querySelectorAll('.media-card').forEach(card => {
                    let chk = card.querySelector('.bookmark-select-chk') as HTMLInputElement | null;
                    if (!chk) {
                        chk = document.createElement('input');
                        chk.type = 'checkbox';
                        chk.className = 'bookmark-select-chk';
                        chk.checked = true;
                        card.appendChild(chk);
                    } else {
                        chk.checked = true;
                        chk.classList.remove('is-hidden');
                    }
                });
                selectAllBtn.classList.add('is-hidden');
                document.getElementById('bookmark-copy-links-btn')?.classList.remove('is-hidden');
                document.getElementById('bookmark-cancel-select-btn')?.classList.remove('is-hidden');
                return;
            }

            const cancelBtn = target.closest('#bookmark-cancel-select-btn') as HTMLButtonElement | null;
            if (cancelBtn) {
                e.stopPropagation();
                document.querySelectorAll('.bookmark-select-chk').forEach(chk => chk.classList.add('is-hidden'));
                cancelBtn.classList.add('is-hidden');
                document.getElementById('bookmark-copy-links-btn')?.classList.add('is-hidden');
                document.getElementById('bookmark-select-all-btn')?.classList.remove('is-hidden');
                return;
            }

            const copyBtn = target.closest('#bookmark-copy-links-btn') as HTMLButtonElement | null;
            if (copyBtn) {
                e.stopPropagation();
                const selectedIds = new Set<string>();
                document.querySelectorAll('.media-card').forEach(card => {
                    const chk = card.querySelector('.bookmark-select-chk') as HTMLInputElement | null;
                    if (chk && chk.checked) {
                        const idx = card.getAttribute('data-index');
                        if (idx !== null) selectedIds.add(idx);
                    }
                });

                const list = this.host.getDataPool();
                const links: string[] = [];
                const copiedIds: string[] = [];
                selectedIds.forEach(idxStr => {
                    const item = list[parseInt(idxStr, 10)];
                    if (item) {
                        const link = item.originalUrl || item.url || '';
                        if (link) links.push(link);
                        copiedIds.push(item.id);
                    }
                });

                if (links.length === 0) return;

                try {
                    const copied = await copyToClipboard(links.join('\n'));
                    if (!copied) throw new Error('Clipboard copy failed');

                    const originalText = copyBtn.textContent;
                    copyBtn.textContent = t('copied');
                    copyBtn.classList.add('is-copied');

                    setTimeout(() => {
                        copyBtn.textContent = originalText;
                        copyBtn.classList.remove('is-copied');
                    }, 1500);

                    showConfirmModal(
                        t('markDownloadedTitle'),
                        tFormat('markDownloadedMessage', { count: links.length }),
                        () => {
                            const downloaded = new Set(loadGM(STORAGE_KEYS.DOWNLOADED, []) as string[]);
                            copiedIds.forEach(id => downloaded.add(id));
                            saveGM(STORAGE_KEYS.DOWNLOADED, Array.from(downloaded));
                            this.host.onRefreshRequested();
                        }
                    );
                } catch (err) {
                    console.error('Failed to copy links:', err);
                }
            }
        });
    }

    public renderFilterPanel(panel: HTMLElement): void {
        const sites = [
            { id: 'all', label: t('all') },
            ...SITE_REGISTRY.map(site => ({
                id: site.key,
                label: site.nameI18nKey ? t(site.nameI18nKey) : site.name,
            })),
        ];

        const sitesHtml = sites.map(opt => {
            const isActive = opt.id === this.filterSite;
            return `<button type="button" class="filter-option-btn ${isActive ? 'active' : ''}" data-bookmark-site="${escapeHtml(opt.id)}">${escapeHtml(opt.label)}</button>`;
        }).join('');

        const sorts = [
            { id: 'recent', label: t('sortRecentBookmark') },
            { id: 'oldest', label: t('sortOldestBookmark') },
            { id: 'views', label: t('mostViews') },
            { id: 'duration', label: t('longest') },
        ];

        const sortsHtml = sorts.map(opt => {
            const isActive = opt.id === this.sort;
            return `<button type="button" class="filter-option-btn ${isActive ? 'active' : ''}" data-bookmark-sort="${escapeHtml(opt.id)}">${escapeHtml(opt.label)}</button>`;
        }).join('');

        panel.innerHTML = `
            <div class="filter-rows-container">
                <div class="filter-row">
                    <div class="filter-row-title">${escapeHtml(t('filter_category'))}</div>
                    <div class="filter-row-options">${sitesHtml}</div>
                </div>
                <div class="filter-row">
                    <div class="filter-row-title">${escapeHtml(t('filter_sort'))}</div>
                    <div class="filter-row-options">${sortsHtml}</div>
                </div>
                <div class="filter-row">
                    <div class="filter-row-title">${escapeHtml(t('batchActions'))}</div>
                    <div class="filter-row-options filter-row-options--batch">
                        <label class="bookmark-chk-label">
                            <input type="checkbox" class="bookmark-chk-input" id="bookmark-include-downloaded-chk" ${this.includeDownloaded ? 'checked' : ''}>
                            ${escapeHtml(t('includeDownloaded'))}
                        </label>
                        <button type="button" class="bookmark-copy-btn" id="bookmark-select-all-btn">${escapeHtml(t('selectAll'))}</button>
                        <button type="button" class="bookmark-copy-btn is-hidden" id="bookmark-copy-links-btn">${escapeHtml(t('copyLinks'))}</button>
                        <button type="button" class="bookmark-copy-btn bookmark-copy-btn--secondary is-hidden" id="bookmark-cancel-select-btn">${escapeHtml(t('cancel'))}</button>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('filter-toggle-btn')?.classList.remove('is-hidden');
    }

    public buildViewData(): { videos: UnifiedVideoItem[]; siteLabel: string; sortLabel: string } {
        const bookmarks = loadGM(STORAGE_KEYS.BOOKMARKS_V2, []) as BookmarkItem[];
        let filtered = bookmarks;

        if (this.filterSite !== 'all') {
            filtered = bookmarks.filter(b => normalizeBookmarkSiteKey(b.currentRankingSite) === this.filterSite);
        }

        if (!this.includeDownloaded) {
            const downloaded = new Set(loadGM(STORAGE_KEYS.DOWNLOADED, []) as string[]);
            filtered = filtered.filter(b => !downloaded.has(b.id));
        }

        if (this.sort === 'recent') {
            filtered.sort((a, b) => b.bookmarkTime - a.bookmarkTime);
        } else if (this.sort === 'oldest') {
            filtered.sort((a, b) => a.bookmarkTime - b.bookmarkTime);
        } else if (this.sort === 'views') {
            filtered.sort((a, b) => (b.pv || 0) - (a.pv || 0));
        } else if (this.sort === 'duration') {
            filtered.sort((a, b) => (b.duration || 0) - (a.duration || 0));
        }

        const videos: UnifiedVideoItem[] = filtered.map(b => ({
            id: b.id,
            url_cd: b.url_cd || '',
            thumbnail: b.thumbnail || '',
            title: b.tweetTitle || '',
            tweet_account: b.authorId || '',
            favorite: 0,
            pv: b.pv || 0,
            duration: b.duration || 0,
            url: b.url || '',
            siteKey: normalizeBookmarkSiteKey(b.currentRankingSite) || undefined,
            isDetailsLoaded: !!b.url,
            originalUrl: b.videoUrl,
        }));

        const siteDef = SITE_REGISTRY.find(s => s.key === this.filterSite);
        const siteLabel = this.filterSite === 'all'
            ? t('allSites')
            : (siteDef ? (siteDef.nameI18nKey ? t(siteDef.nameI18nKey) : siteDef.name) : this.filterSite.toUpperCase());
        const sortLabel = this.sort === 'recent'
            ? t('sortRecentBookmark')
            : (this.sort === 'oldest' ? t('sortOldestBookmark') : (this.sort === 'views' ? t('mostViews') : t('longest')));

        return { videos, siteLabel, sortLabel };
    }
}
