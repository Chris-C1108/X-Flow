/**
 * @file Perf.ts
 * @description User Timing (`xf:*`) 轻量级性能打点与耗时度量工具，全链路 try/catch 容灾。
 */

/** 记录 User Timing 性能时间戳标记（例如 `xf:early-boot`、`xf:sandbox-ready`）。 */
export function perfMark(name: string): void {
    try {
        if (typeof performance !== 'undefined' && typeof performance.mark === 'function') {
            performance.mark(name);
        }
    } catch {
        // 忽略受限宿主环境或测试沙箱对 Performance API 的限制
    }
}

/** 计算并记录两个标记之间的耗时度量（缺省 endMark 时以当前时刻为终点）。 */
export function perfMeasure(name: string, startMark: string, endMark?: string): number | null {
    try {
        if (typeof performance !== 'undefined' && typeof performance.measure === 'function') {
            const entry = endMark
                ? performance.measure(name, startMark, endMark)
                : performance.measure(name, startMark);
            return typeof entry?.duration === 'number' ? entry.duration : null;
        }
    } catch {
        // 起始 mark 不存在或浏览器不支持返回值时静默降级
    }
    return null;
}
