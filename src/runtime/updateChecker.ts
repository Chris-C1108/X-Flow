/**
 * @file updateChecker.ts
 * @description 语义化版本 (SemVer 2.0.0) 比对与双轨自查更新检测器（遵循 dev / master 分支映射）。
 */

import type { HttpRequestOptions, HttpResponse } from './adapter';
import { userscriptAdapter } from './userscriptAdapter';
import { getScriptVersion } from './version';

export type UpdateChannel = 'dev' | 'master';

export interface ParsedSemVer {
    core: [number, number, number];
    prerelease: string[];
}

export interface UpdateCheckResult {
    ok: boolean;
    channel: UpdateChannel;
    currentVersion: string;
    latestVersion: string | null;
    hasUpdate: boolean;
    metaUrl: string;
    downloadUrl: string;
    error?: string;
}

const REPO_RAW_BASE = 'https://raw.githubusercontent.com/Chris-C1108/X-Flow';

/** SemVer 2.0.0 解析器（与 scripts/bump-version.mjs 保持严格一致）。 */
export function parseSemVer(version: string): ParsedSemVer {
    const raw = String(version || '').replace(/^v/i, '').trim();
    const [core, ...preParts] = raw.split('-');
    const prerelease = preParts.length > 0 ? preParts.join('-') : '';
    const coreNums = core.split('.').map((n) => parseInt(n, 10) || 0);
    while (coreNums.length < 3) coreNums.push(0);
    return {
        core: [coreNums[0], coreNums[1], coreNums[2]],
        prerelease: prerelease ? prerelease.split('.') : [],
    };
}

/**
 * SemVer 2.0.0 严格比对引擎（严禁 split('-')[0] 截断对比）。
 * @returns `1` (v1 > v2) | `-1` (v1 < v2) | `0` (v1 === v2)
 */
export function compareSemVer(v1: string, v2: string): -1 | 0 | 1 {
    const r1 = parseSemVer(v1);
    const r2 = parseSemVer(v2);

    for (let i = 0; i < 3; i += 1) {
        if (r1.core[i] > r2.core[i]) return 1;
        if (r1.core[i] < r2.core[i]) return -1;
    }

    if (r1.prerelease.length === 0 && r2.prerelease.length > 0) return 1;
    if (r1.prerelease.length > 0 && r2.prerelease.length === 0) return -1;

    if (r1.prerelease.length > 0 && r2.prerelease.length > 0) {
        const len = Math.max(r1.prerelease.length, r2.prerelease.length);
        for (let i = 0; i < len; i += 1) {
            const p1 = r1.prerelease[i];
            const p2 = r2.prerelease[i];
            if (p1 === undefined) return -1;
            if (p2 === undefined) return 1;

            const n1 = /^\d+$/.test(p1) ? parseInt(p1, 10) : null;
            const n2 = /^\d+$/.test(p2) ? parseInt(p2, 10) : null;

            if (n1 !== null && n2 !== null) {
                if (n1 > n2) return 1;
                if (n1 < n2) return -1;
            } else if (n1 !== null && n2 === null) {
                return -1;
            } else if (n1 === null && n2 !== null) {
                return 1;
            } else {
                const cmp = p1.localeCompare(p2);
                if (cmp !== 0) return cmp > 0 ? 1 : -1;
            }
        }
    }

    return 0;
}

/** 根据当前版本预发布后缀映射对应更新分支（含 `-` 走 `dev`，正式版走 `master`）。 */
export function getUpdateChannel(version: string = getScriptVersion()): UpdateChannel {
    return String(version || '').includes('-') ? 'dev' : 'master';
}

export function getMetaUrl(version: string = getScriptVersion()): string {
    return `${REPO_RAW_BASE}/${getUpdateChannel(version)}/dist/userscript/x-flow.meta.js`;
}

export function getDownloadUrl(version: string = getScriptVersion()): string {
    return `${REPO_RAW_BASE}/${getUpdateChannel(version)}/dist/userscript/x-flow.user.js`;
}

/** 从伴生 `.meta.js` 文本头中提取 `@version` 字段。 */
export function extractMetaVersion(metaText: string): string | null {
    const match = String(metaText || '').match(/^\s*\/\/\s*@version\s+([^\s\r\n]+)/m);
    return match ? match[1].trim() : null;
}

export type UpdateHttpRequest = (options: HttpRequestOptions) => Promise<HttpResponse<string>>;

/** 主动拉取对应分支的 `.meta.js` 并以 SemVer 2.0.0 判定是否存在更新。 */
export async function checkForUpdates(
    currentVersion: string = getScriptVersion(),
    httpRequest: UpdateHttpRequest = (opts) => userscriptAdapter.http.request<string>(opts),
): Promise<UpdateCheckResult> {
    const channel = getUpdateChannel(currentVersion);
    const metaUrl = getMetaUrl(currentVersion);
    const downloadUrl = getDownloadUrl(currentVersion);

    try {
        const res = await httpRequest({
            method: 'GET',
            url: metaUrl,
            headers: { 'Cache-Control': 'no-cache' },
            responseType: 'text',
            timeoutMs: 8000,
        });

        if (res.status >= 400) {
            return {
                ok: false,
                channel,
                currentVersion,
                latestVersion: null,
                hasUpdate: false,
                metaUrl,
                downloadUrl,
                error: `HTTP ${res.status}`,
            };
        }

        const rawText = typeof res.text === 'string' && res.text ? res.text : String(res.data || '');
        const latestVersion = extractMetaVersion(rawText);
        if (!latestVersion) {
            return {
                ok: false,
                channel,
                currentVersion,
                latestVersion: null,
                hasUpdate: false,
                metaUrl,
                downloadUrl,
                error: 'MISSING_VERSION_HEADER',
            };
        }

        return {
            ok: true,
            channel,
            currentVersion,
            latestVersion,
            hasUpdate: compareSemVer(latestVersion, currentVersion) > 0,
            metaUrl,
            downloadUrl,
        };
    } catch (err) {
        return {
            ok: false,
            channel,
            currentVersion,
            latestVersion: null,
            hasUpdate: false,
            metaUrl,
            downloadUrl,
            error: err instanceof Error ? err.message : String(err),
        };
    }
}
