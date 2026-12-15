import { FilterGroup, FilterOption } from '../api/adapters/SiteAdapter';
import { getGroupTitle } from './Components';
import { escapeHtml } from '../utils/Format';
import { openExternalTab, showConfirmModal } from '../utils/Dom';
import { t, tFormat, tLabel, setLang, LangCode } from '../utils/i18n';
import { checkForUpdates } from '../runtime/updateChecker';
import { getScriptVersion } from '../runtime/version';

export interface FilterBarHost {
    getActiveFilters: () => FilterGroup[];
    getCurrentQuery: () => Record<string, any>;
    isBookmarksView: () => boolean;
    onFilterSelected: (groupId: string, value: string) => Promise<void>;
    onBookmarkSiteSelected: (site: string) => Promise<void>;
    onBookmarkSortSelected: (sort: string) => Promise<void>;
    onOpenBookmarks: () => void;
    onLanguageChanged: () => void;
}

export class FilterBar {
    private host: FilterBarHost;
    private globalEventsBound: boolean = false;

    constructor(host: FilterBarHost) {
        this.host = host;
    }

    public renderStandardPanel(
        panel: HTMLElement,
        filters: FilterGroup[],
        activeParams: Record<string, any>
    ): void {
        const extraGroups = filters.slice(2);
        const toggleBtn = document.getElementById('filter-toggle-btn');

        if (extraGroups.length === 0) {
            toggleBtn?.classList.add('is-hidden');
            panel.innerHTML = '';
            return;
        }
        toggleBtn?.classList.remove('is-hidden');

        const rowsHtml = extraGroups.map((group: FilterGroup) => {
            const activeId = activeParams[group.id] || group.options[0]?.id;
            const optionsHtml = group.options.map((opt: FilterOption) => {
                const isActive = opt.id === activeId;
                return `<button type="button" class="filter-option-btn ${isActive ? 'active' : ''}" data-filter-group="${escapeHtml(group.id)}" data-filter-value="${escapeHtml(opt.id)}">${escapeHtml(tLabel(opt.label))}</button>`;
            }).join('');

            return `
                <div class="filter-row">
                    <div class="filter-row-title">${escapeHtml(getGroupTitle(group))}</div>
                    <div class="filter-row-options">
                        ${optionsHtml}
                    </div>
                </div>
            `;
        }).join('');

        panel.innerHTML = `<div class="filter-rows-container">${rowsHtml}</div>`;
    }

    public bindDomEvents(rootElement: HTMLElement | null): void {
        const appLayout = rootElement?.querySelector('.app-layout') as HTMLElement | null;
        const sidebarToggleBtn = document.getElementById('sidebar-toggle-btn');
        sidebarToggleBtn?.addEventListener('click', () => {
            if (!appLayout) return;
            const collapsed = appLayout.classList.toggle('sidebar-collapsed');
            sidebarToggleBtn.setAttribute('aria-expanded', (!collapsed).toString());
            sidebarToggleBtn.setAttribute('aria-label', collapsed ? t('expandSidebar') : t('collapseSidebar'));
            sidebarToggleBtn.setAttribute('title', collapsed ? t('expandSidebar') : t('collapseSidebar'));
        });

        const rangeBtn = document.getElementById('mobile-range-btn');
        const rangeDropdown = document.getElementById('range-dropdown');
        const sortBtn = document.getElementById('mobile-sort-btn');
        const sortDropdown = document.getElementById('sort-dropdown');

        document.querySelectorAll('.site-switch-wrap:not(.lang-switch-wrap)').forEach(wrap => {
            wrap.querySelector('.site-switch-btn')?.addEventListener('click', (e) => {
                e.stopPropagation();
                const isActive = wrap.classList.contains('active');
                this.closeAllDropdowns({ excludeRange: true });
                if (!isActive) wrap.classList.add('active');
            });

            wrap.querySelector('.site-switch-dropdown')?.addEventListener('click', (e) => {
                const anchor = (e.target as HTMLElement).closest('a.site-dd-item') as HTMLAnchorElement | null;
                if (!anchor) return;
                e.preventDefault();
                e.stopPropagation();
                openExternalTab(anchor.href);
                this.closeAllDropdowns();
            });
        });

        document.querySelectorAll('.lang-switch-wrap').forEach(wrap => {
            wrap.querySelector('.site-switch-btn')?.addEventListener('click', (e) => {
                e.stopPropagation();
                const isActive = wrap.classList.contains('active');
                this.closeAllDropdowns({ excludeRange: true });
                if (!isActive) wrap.classList.add('active');
            });

            wrap.addEventListener('click', (e) => {
                const langBtn = (e.target as HTMLElement).closest('[data-lang]') as HTMLElement | null;
                if (!langBtn) return;
                e.stopPropagation();
                const selectedLang = langBtn.dataset.lang as LangCode;
                if (selectedLang) {
                    setLang(selectedLang);
                    this.host.onLanguageChanged();
                }
            });
        });

        rangeBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = rangeDropdown?.classList.contains('open');
            this.closeAllDropdowns();
            if (!isOpen) {
                rangeDropdown?.classList.add('open');
                rangeBtn.setAttribute('aria-expanded', 'true');
            }
        });

        sortBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = sortDropdown?.classList.contains('open');
            this.closeAllDropdowns();
            if (!isOpen) {
                sortDropdown?.classList.add('open');
                sortBtn.setAttribute('aria-expanded', 'true');
            }
        });

        const filterToggleBtn = document.getElementById('filter-toggle-btn');
        const filterExpandPanel = document.getElementById('filter-expand-panel');
        filterToggleBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = !filterExpandPanel?.classList.toggle('hidden');
            filterToggleBtn.classList.toggle('active', isOpen);
        });

        document.getElementById('my-bookmarks-btn')?.addEventListener('click', (e) => {
            e.stopPropagation();
            this.host.onOpenBookmarks();
        });

        const versionBtn = document.getElementById('xflow-version-btn') as HTMLButtonElement | null;
        versionBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            if (versionBtn.dataset.checking === '1') return;
            versionBtn.dataset.checking = '1';
            const label = versionBtn.querySelector('.sidebar-version-label');
            const defaultLabel = () => `v${getScriptVersion()} · ${t('checkUpdate')}`;
            if (label) label.textContent = t('checkingUpdate');
            void checkForUpdates().then((res) => {
                versionBtn.dataset.checking = '0';
                if (!res.ok) {
                    if (label) label.textContent = t('updateCheckFailed');
                    setTimeout(() => { if (label) label.textContent = defaultLabel(); }, 2500);
                    return;
                }
                if (res.hasUpdate && res.latestVersion) {
                    if (label) label.textContent = defaultLabel();
                    showConfirmModal(
                        t('updateAvailableTitle'),
                        tFormat('updateAvailableMessage', { version: res.latestVersion }),
                        () => openExternalTab(res.downloadUrl),
                    );
                } else {
                    if (label) label.textContent = `v${res.currentVersion} · ${t('upToDate')}`;
                    setTimeout(() => { if (label) label.textContent = defaultLabel(); }, 2500);
                }
            });
        });

        this.ensureGlobalListeners();
    }

    public syncFiltersUI(filters: FilterGroup[], activeParams: Record<string, string>): void {
        Object.entries(activeParams).forEach(([groupId, activeValue]) => {
            document.querySelectorAll(`.nav-item[data-filter-group="${groupId}"]`).forEach(n => {
                n.classList.toggle('active', (n as HTMLElement).dataset.filterValue === activeValue);
            });
            document.querySelectorAll(`.mobile-dd-item[data-filter-group="${groupId}"]`).forEach(n => {
                n.classList.toggle('active', (n as HTMLElement).dataset.filterValue === activeValue);
            });
            document.querySelectorAll(`.sort-btn[data-filter-group="${groupId}"]`).forEach(n => {
                n.classList.toggle('active', (n as HTMLElement).dataset.filterValue === activeValue);
            });
            document.querySelectorAll(`.extra-filter-dropdown[data-group-id="${groupId}"] .site-dd-item`).forEach(n => {
                n.classList.toggle('active', (n as HTMLElement).dataset.filterValue === activeValue);
            });

            const dropdownBtn = document.querySelector(`.extra-filter-dropdown[data-group-id="${groupId}"] .site-switch-btn span`);
            if (dropdownBtn) {
                const group = filters.find(g => g.id === groupId);
                const activeOpt = group?.options.find((o: FilterOption) => o.id === activeValue);
                if (group && activeOpt) {
                    dropdownBtn.textContent = `${getGroupTitle(group)}: ${tLabel(activeOpt.label)}`;
                }
            }
        });
    }

    public updateSectionTitle(filters: FilterGroup[], currentQuery: Record<string, any>): void {
        const el = document.getElementById('section-title');
        if (!el) return;

        const labels: string[] = [];
        filters.forEach(group => {
            const val = currentQuery[group.id];
            const opt = group.options.find(o => o.id === val) || group.options[0];
            if (opt) {
                labels.push(tLabel(opt.label));
            }
        });
        el.textContent = labels.join(' · ');
    }

    public closeAllDropdowns(options?: { excludeRange?: boolean }): void {
        if (!options?.excludeRange) {
            document.getElementById('range-dropdown')?.classList.remove('open');
            document.getElementById('mobile-range-btn')?.setAttribute('aria-expanded', 'false');
        }
        document.getElementById('sort-dropdown')?.classList.remove('open');
        document.getElementById('mobile-sort-btn')?.setAttribute('aria-expanded', 'false');
        document.querySelectorAll('.site-switch-wrap').forEach(w => w.classList.remove('active'));
        document.querySelectorAll('.filter-dd-wrap').forEach(d => d.classList.remove('active'));
    }

    private ensureGlobalListeners(): void {
        if (this.globalEventsBound) return;
        this.globalEventsBound = true;

        document.addEventListener('click', () => this.closeAllDropdowns());

        document.addEventListener('click', async (e) => {
            const target = e.target as HTMLElement;

            const bSiteBtn = target.closest('[data-bookmark-site]') as HTMLElement | null;
            if (bSiteBtn) {
                e.stopPropagation();
                await this.host.onBookmarkSiteSelected(bSiteBtn.dataset.bookmarkSite!);
                return;
            }

            const bSortBtn = target.closest('[data-bookmark-sort]') as HTMLElement | null;
            if (bSortBtn) {
                e.stopPropagation();
                await this.host.onBookmarkSortSelected(bSortBtn.dataset.bookmarkSort!);
                return;
            }

            const filterItem = target.closest('[data-filter-group][data-filter-value]') as HTMLElement | null;
            if (filterItem) {
                e.stopPropagation();
                const groupId = filterItem.dataset.filterGroup!;
                const value = filterItem.dataset.filterValue!;
                this.closeAllDropdowns();
                const currentQuery = this.host.getCurrentQuery();
                this.syncFiltersUI(this.host.getActiveFilters(), Object.assign({}, currentQuery, { [groupId]: value }));
                await this.host.onFilterSelected(groupId, value);
            }
        });
    }
}
