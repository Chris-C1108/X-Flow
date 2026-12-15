import { loadGM, saveGM, STORAGE_KEYS } from './Storage';

export const AUDIBLE_LEASE_MS = 5 * 60_000;

export interface VolumeLeaseState {
    lastUnmutedTime: number;
    lastExplicitMuteTime: number;
}

export interface MuteDecisionInput {
    lease: VolumeLeaseState;
    localAudibleTime: number;
    now?: number;
    leaseDurationMs?: number;
}

const DEFAULT_LEASE: VolumeLeaseState = {
    lastUnmutedTime: 0,
    lastExplicitMuteTime: 0,
};

/**
 * 纯函数判定引擎：判断多标签并发重入时是否应默认静音。
 * 遵循零轮询有声租约 + 双时间戳因果覆盖原则：
 * 1. 从未有声过 (latestAudible <= 0) -> 默认静音
 * 2. 跨标签发生过比最新有声更晚的主动静音 (lastExplicitMuteTime > latestAudible) -> 自动静音
 * 3. 租约超过 5 分钟未续期 (now - latestAudible > leaseDurationMs) -> 自动静音
 */
export function checkShouldDefaultMute(input: MuteDecisionInput): boolean {
    const now = input.now ?? Date.now();
    const leaseDurationMs = input.leaseDurationMs ?? AUDIBLE_LEASE_MS;
    const remoteUnmuted = Number(input.lease?.lastUnmutedTime || 0);
    const remoteExplicitMute = Number(input.lease?.lastExplicitMuteTime || 0);
    const localAudible = Number(input.localAudibleTime || 0);

    const latestAudible = Math.max(remoteUnmuted, localAudible);
    if (latestAudible <= 0) return true;
    if (remoteExplicitMute > latestAudible) return true;
    if (now - latestAudible > leaseDurationMs) return true;
    return false;
}

export class VolumeLeaseController {
    private localAudibleTime: number = 0;
    private listenersAttached: boolean = false;

    public readLease(): VolumeLeaseState {
        const raw = loadGM(STORAGE_KEYS.VOLUME_LEASE, DEFAULT_LEASE) as Partial<VolumeLeaseState> | null;
        return {
            lastUnmutedTime: Number(raw?.lastUnmutedTime || 0),
            lastExplicitMuteTime: Number(raw?.lastExplicitMuteTime || 0),
        };
    }

    public getLocalAudibleTime(): number {
        return this.localAudibleTime;
    }

    public recordAudible(now: number = Date.now()): VolumeLeaseState {
        const prev = this.readLease();
        this.localAudibleTime = now;
        const next: VolumeLeaseState = {
            lastUnmutedTime: Math.max(prev.lastUnmutedTime, now),
            lastExplicitMuteTime: prev.lastExplicitMuteTime,
        };
        saveGM(STORAGE_KEYS.VOLUME_LEASE, next);
        return next;
    }

    public recordExplicitMute(now: number = Date.now()): VolumeLeaseState {
        const prev = this.readLease();
        this.localAudibleTime = 0;
        const next: VolumeLeaseState = {
            lastUnmutedTime: prev.lastUnmutedTime,
            lastExplicitMuteTime: Math.max(prev.lastExplicitMuteTime, now),
        };
        saveGM(STORAGE_KEYS.VOLUME_LEASE, next);
        return next;
    }

    public recordBackgroundLeave(isCurrentlyAudible: boolean, now: number = Date.now()): void {
        if (isCurrentlyAudible) {
            this.recordAudible(now);
        } else {
            this.localAudibleTime = 0;
        }
    }

    public shouldDefaultMute(now: number = Date.now()): boolean {
        return checkShouldDefaultMute({
            lease: this.readLease(),
            localAudibleTime: this.localAudibleTime,
            now,
        });
    }

    public attachLifecycleListeners(hooks: {
        isOpen: () => boolean;
        isActivelyPlayingAudible: () => boolean;
        applyDefaultMute: () => void;
    }): void {
        if (this.listenersAttached) return;
        this.listenersAttached = true;

        if (typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'hidden') {
                    this.recordBackgroundLeave(hooks.isOpen() && hooks.isActivelyPlayingAudible());
                    return;
                }
                if (document.visibilityState === 'visible') {
                    if (hooks.isOpen() && !hooks.isActivelyPlayingAudible() && this.shouldDefaultMute()) {
                        hooks.applyDefaultMute();
                    }
                }
            });
        }

        if (typeof window !== 'undefined') {
            window.addEventListener('pagehide', () => {
                this.recordBackgroundLeave(hooks.isOpen() && hooks.isActivelyPlayingAudible());
            });
        }
    }
}
