export interface SiteDefinition {
    key: string;
    name: string;
    nameI18nKey?: string;
    url: string;
    domains: string[];
    mirrorDomains?: string[];
    announcementUrl?: string;
    legacyBookmarkKeys?: string[];
}

export const SITE_REGISTRY: readonly SiteDefinition[] = [
    {
        key: 'pektino',
        name: 'Pektino',
        url: 'https://pektino.com',
        domains: ['pektino.com'],
        mirrorDomains: ['truvaze.com', 'x-ero-anime.com', 'twitter-ero-video-ranking.com'],
        announcementUrl: 'https://t.me/twittervideoranking',
    },
    {
        key: 'twihub',
        name: 'TwiHub',
        url: 'https://twihub.link',
        domains: ['twihub.link'],
        mirrorDomains: ['twihub.net'],
    },
    {
        key: 'twikeep',
        name: 'TwiKeep',
        url: 'https://www.twikeep.com',
        domains: ['twikeep.com'],
    },
    {
        key: 'twiidol',
        name: 'TwiIdol',
        url: 'https://www.twiidol.com',
        domains: ['twiidol.com'],
    },
    {
        key: 'twiigle',
        name: 'Twiigle',
        url: 'https://twiigle.com',
        domains: ['twiigle.com'],
    },
    {
        key: 'monsnode',
        name: 'Monsnode',
        url: 'https://monsnode.com',
        domains: ['monsnode.com'],
    },
    {
        key: 'twivideo',
        name: 'TwiVideo',
        url: 'https://twivideo.net',
        domains: ['twivideo.net'],
    },
    {
        key: 'xiaohuangniao',
        name: '小黄鸟',
        nameI18nKey: 'siteXiaoHuangNiao',
        url: 'https://xiaohuangniao.me',
        domains: ['xiaohuangniao.me'],
    },
    {
        key: 'twidouga',
        name: 'TwiDouga',
        url: 'https://www.twidouga.net',
        domains: ['twidouga.net'],
    },
    {
        key: 'javtwi',
        name: 'JavTwi',
        url: 'https://javtwi.com',
        domains: ['javtwi.com'],
        announcementUrl: 'https://twitter.com/JAVTWI_COM',
    },
    {
        key: 'xhotvideo',
        name: 'XHotVideo',
        url: 'https://xhotvideo.com',
        domains: ['xhotvideo.com'],
    },
    {
        key: 'uraaka-times',
        name: 'UraakaTimes',
        url: 'https://uraaka-times.com',
        domains: ['uraaka-times.com'],
        legacyBookmarkKeys: ['uraakatimes'],
    },
    {
        key: 'twixive',
        name: 'TwiXive',
        url: 'https://twixive.net/ranking/24h',
        domains: ['twixive.net'],
    },
];

export function matchesSiteDefinition(site: SiteDefinition, hostname: string): boolean {
    const cleanHost = (hostname || '').toLowerCase();
    if (!cleanHost) return false;
    const allDomains = site.mirrorDomains
        ? [...site.domains, ...site.mirrorDomains]
        : site.domains;
    return allDomains.some(d => cleanHost === d || cleanHost.endsWith(`.${d}`) || cleanHost.includes(d));
}

export function resolveSiteByHostname(hostname: string): SiteDefinition | undefined {
    return SITE_REGISTRY.find(site => matchesSiteDefinition(site, hostname));
}

export function resolveSiteKey(hostname: string, fallbackKey?: string): string {
    return resolveSiteByHostname(hostname)?.key || fallbackKey || 'pektino';
}

export function normalizeBookmarkSiteKey(rawKey: string | undefined): string {
    const cleaned = (rawKey || '').trim().toLowerCase();
    if (!cleaned) return '';
    for (const site of SITE_REGISTRY) {
        if (site.key === cleaned || site.legacyBookmarkKeys?.includes(cleaned)) {
            return site.key;
        }
    }
    return cleaned;
}
