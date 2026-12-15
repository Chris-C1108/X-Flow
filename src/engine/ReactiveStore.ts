/**
 * ReactiveStore — 基于 GM_addValueChangeListener 的跨标签页响应式存储
 *
 * 核心特性（融合 Miss_Player 双写灾备经验）：
 * 1. 镜像双写持久化：set() 同步写入 GM_setValue 与同源 localStorage 灾备副本
 * 2. 穿透互愈双读：GM 存储未命中或异常时自动穿透 localStorage 并反向自愈回写 GM
 * 3. 对称双删防复活：remove() 绝不提前 return，保证 GM 与 localStorage 双端同步删除
 * 4. 跨标签响应式同步：远端标签页修改时 (remote === true) 触发订阅回调，非受信沙箱平滑降级
 */

export type StoreChangeListener<T = any> = (newValue: T, oldValue: T, remote: boolean) => void;

export const LOCAL_BACKUP_PREFIX = 'xflow_gm_bak_';

export class ReactiveStoreManager {
    private listeners = new Map<string, Set<StoreChangeListener>>();
    private gmListenerIds = new Map<string, number>();

    /**
     * 订阅指定 key 的状态变更
     */
    public subscribe<T = any>(key: string, listener: StoreChangeListener<T>): () => void {
        if (!this.listeners.has(key)) {
            this.listeners.set(key, new Set());
            this.bindGmListener(key);
        }

        this.listeners.get(key)!.add(listener as StoreChangeListener);

        return () => {
            const set = this.listeners.get(key);
            if (set) {
                set.delete(listener as StoreChangeListener);
                if (set.size === 0) {
                    this.listeners.delete(key);
                    this.unbindGmListener(key);
                }
            }
        };
    }

    /**
     * 读取指定 key（优先 GM，未命中时穿透 localStorage 灾备并反向自愈回写 GM）
     */
    public get<T = any>(key: string, fallback: T): T {
        const gmAvailable = typeof GM_getValue === 'function';
        if (gmAvailable) {
            try {
                const raw = GM_getValue(key, undefined);
                if (raw !== undefined && raw !== null && raw !== '') {
                    return this.safeParse(raw) as T;
                }
            } catch {
                // fall through to localStorage backup
            }
        }

        // 穿透灾备：GM 未就绪或为空时，读取同源 localStorage 灾备
        if (typeof localStorage !== 'undefined') {
            try {
                const backupRaw = localStorage.getItem(LOCAL_BACKUP_PREFIX + key);
                if (backupRaw !== null && backupRaw !== '') {
                    const parsed = this.safeParse(backupRaw) as T;
                    // 反向自愈回写 GM 存储
                    if (typeof GM_setValue === 'function') {
                        try {
                            GM_setValue(key, backupRaw);
                        } catch {
                            // ignore self-heal write failure
                        }
                    }
                    return parsed;
                }
            } catch {
                // ignore storage read error
            }
        }

        return fallback;
    }

    /**
     * 写入指定 key（自动 JSON 序列化并双写 GM_setValue + localStorage 灾备）
     */
    public set<T = any>(key: string, value: T): void {
        let serialized: string | undefined;
        try {
            serialized = JSON.stringify(value);
        } catch (err) {
            console.warn(`ReactiveStore: failed to serialize key ${key}`, err);
            return;
        }
        if (serialized === undefined) return;

        if (typeof GM_setValue === 'function') {
            try {
                GM_setValue(key, serialized);
            } catch (err) {
                console.warn(`ReactiveStore: failed to write GM key ${key}`, err);
            }
        }

        if (typeof localStorage !== 'undefined') {
            try {
                localStorage.setItem(LOCAL_BACKUP_PREFIX + key, serialized);
            } catch {
                // ignore quota or private-mode errors
            }
        }
    }

    /**
     * 对称删除指定 key（严禁提前 return，防止删后从灾备副本复活）
     */
    public remove(key: string): void {
        if (typeof GM_deleteValue === 'function') {
            try {
                GM_deleteValue(key);
            } catch {
                // continue to delete localStorage backup
            }
        } else if (typeof GM_setValue === 'function') {
            try {
                GM_setValue(key, '');
            } catch {
                // continue to delete localStorage backup
            }
        }

        if (typeof localStorage !== 'undefined') {
            try {
                localStorage.removeItem(LOCAL_BACKUP_PREFIX + key);
            } catch {
                // ignore storage remove errors
            }
        }
    }

    private bindGmListener(key: string) {
        if (typeof GM_addValueChangeListener !== 'function') return;
        try {
            const id = GM_addValueChangeListener(key, (_name: string, oldValue: any, newValue: any, remote: boolean) => {
                const parsedOld = this.safeParse(oldValue);
                const parsedNew = this.safeParse(newValue);
                const callbacks = this.listeners.get(key);
                if (callbacks) {
                    for (const cb of callbacks) {
                        try {
                            cb(parsedNew, parsedOld, remote);
                        } catch (e) {
                            console.error(`ReactiveStore listener error for ${key}:`, e);
                        }
                    }
                }
            });
            this.gmListenerIds.set(key, id);
        } catch (e) {
            console.warn(`ReactiveStore: could not register GM_addValueChangeListener for ${key}`, e);
        }
    }

    private unbindGmListener(key: string) {
        const id = this.gmListenerIds.get(key);
        if (id !== undefined && typeof GM_removeValueChangeListener === 'function') {
            try {
                GM_removeValueChangeListener(id);
            } catch {
                // ignore
            }
            this.gmListenerIds.delete(key);
        }
    }

    private safeParse(raw: any) {
        if (typeof raw !== 'string') return raw;
        try {
            return JSON.parse(raw);
        } catch {
            return raw;
        }
    }
}

export const ReactiveStore = new ReactiveStoreManager();
