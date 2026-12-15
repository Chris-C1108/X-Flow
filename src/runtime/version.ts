/**
 * X-Flow 版本唯一权威常量（与 package.json 保持强同步）
 * 由 scripts/bump-version.mjs 原子递增维护，严禁手动单独修改
 */
export const SCRIPT_VERSION = '6.3.5-beta.001';

export function getScriptVersion(): string {
    try {
        if (typeof GM_info !== 'undefined' && GM_info?.script?.version) {
            return String(GM_info.script.version);
        }
    } catch {
        // ignore sandbox access error
    }
    return SCRIPT_VERSION;
}
