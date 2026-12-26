import { formatTime } from '../utils/Format';
import { loadJSON, saveJSON, STORAGE_KEYS } from '../engine/Storage';

export interface PlaybackControlsHost {
    modal: HTMLElement;
    uiLayer: HTMLElement;
    isModalOpen: () => boolean;
    getCurrentVideo: () => HTMLVideoElement | null;
    getVideoNodes: () => HTMLElement[];
    onNavigate: (delta: number) => void;
    onClose: () => void;
    onOpenAuthorPanel: () => void;
    onTogglePlay: () => void;
    onUpdateSwipeTransform: (deltaY: number) => void;
    onSetSwipeTransition: (enable: boolean) => void;
    onAudioStateChange?: (action: 'unmute' | 'mute') => void;
}

export class PlaybackControls {
    private host: PlaybackControlsHost;
    private progressFill: HTMLElement;
    private timeText: HTMLElement;
    private playbackRate: number;
    private volume: number;
    private isMuted: boolean;
    private isDraggingProgress: boolean = false;
    private idleTimer: ReturnType<typeof setTimeout> | null = null;
    private centerIconTimer: ReturnType<typeof setTimeout> | null = null;
    private longPressTimer: ReturnType<typeof setTimeout> | null = null;
    private isLongPressing: boolean = false;
    private savedPlaybackRate: number = 1;
    private lastTapTime: number = 0;
    private lastTapX: number = 0;
    private doubleTapTimer: ReturnType<typeof setTimeout> | null = null;
    private highlightMarkers: HTMLElement[] = [];
    private volWrapEl: HTMLElement | null = null;
    private volBtnEl: HTMLButtonElement | null = null;
    private volFillEl: HTMLElement | null = null;
    private volIconEl: SVGElement | null = null;
    private eventsBound: boolean = false;

    constructor(host: PlaybackControlsHost) {
        this.host = host;
        this.playbackRate = loadJSON(STORAGE_KEYS.PLAYBACK_RATE, 1) as number;
        const savedVol = loadJSON(STORAGE_KEYS.VOLUME, { volume: 0.7, muted: false }) as { volume: number; muted: boolean };
        this.volume = typeof savedVol?.volume === 'number' ? savedVol.volume : 0.7;
        this.isMuted = !!savedVol?.muted;
        this.progressFill = this.host.uiLayer.querySelector('#tm-progress-fill') as HTMLElement;
        this.timeText = this.host.uiLayer.querySelector('#tm-time') as HTMLElement;
    }

    public init(): void {
        if (this.eventsBound) return;
        this.eventsBound = true;
        this.bindSpeedAndModalButtons();
        this.bindSwipeMask();
        this.bindKeyboard();
        this.bindProgressBar();
        this.bindVolumeControls();
        this.setupIdleTracker();
    }

    public getPlaybackRate(): number {
        return this.playbackRate;
    }

    public getVolume(): number {
        return this.volume;
    }

    public getIsMuted(): boolean {
        return this.isMuted;
    }

    public setMuted(muted: boolean, persist: boolean = true): void {
        if (!muted && this.volume <= 0) {
            this.volume = 0.7;
        }
        this.isMuted = muted;
        const video = this.host.getCurrentVideo();
        if (video) {
            video.volume = this.isMuted ? 0 : this.volume;
            video.muted = this.isMuted;
        }
        if (this.volFillEl) {
            this.volFillEl.style.width = `${(this.isMuted ? 0 : this.volume) * 100}%`;
        }
        this.updateVolIcon();
        if (persist) {
            saveJSON(STORAGE_KEYS.VOLUME, { volume: this.volume, muted: this.isMuted });
        }
    }

    public applyAudioStateToVideo(video: HTMLVideoElement): void {
        video.playbackRate = this.playbackRate;
        video.volume = this.isMuted ? 0 : this.volume;
        video.muted = this.isMuted;
    }

    public updateProgressDisplay(currentTime: number, duration: number): void {
        if (!duration || !isFinite(duration)) return;
        const p = (currentTime / duration) * 100;
        if (this.progressFill) {
            this.progressFill.style.width = `${p}%`;
        }
        if (this.timeText) {
            this.timeText.textContent = `${formatTime(currentTime)} / ${formatTime(duration)}`;
        }
        const progressWrap = this.host.uiLayer.querySelector('#tm-progress-wrap');
        if (progressWrap) {
            progressWrap.setAttribute('aria-valuenow', String(Math.round(p)));
        }
    }

    public resetProgress(): void {
        if (this.progressFill) {
            this.progressFill.style.width = '0%';
        }
        if (this.timeText) {
            this.timeText.textContent = '0:00 / 0:00';
        }
        const progressWrap = this.host.uiLayer.querySelector('#tm-progress-wrap');
        if (progressWrap) {
            progressWrap.setAttribute('aria-valuenow', '0');
        }
        this.clearHighlightMarkers();
    }

    public showCenterPlayPauseIcon(paused: boolean): void {
        const centerIcon = this.host.uiLayer.querySelector('#tm-center-icon') as HTMLElement | null;
        const centerSvg = this.host.uiLayer.querySelector('#tm-center-svg') as SVGElement | null;
        if (centerSvg) {
            centerSvg.innerHTML = paused
                ? '<path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>'
                : '<path d="M8 5v14l11-7z"/>';
        }
        if (centerIcon) {
            centerIcon.classList.remove('show');
            void centerIcon.offsetWidth;
            centerIcon.classList.add('show');
            if (this.centerIconTimer) clearTimeout(this.centerIconTimer);
            this.centerIconTimer = setTimeout(() => centerIcon.classList.remove('show'), 600);
        }
    }

    public closeSpeedPanel(): void {
        this.host.uiLayer.querySelector('#tm-speed-panel')?.classList.remove('active');
    }

    public clearHighlightMarkers(): void {
        for (const m of this.highlightMarkers) {
            m.remove();
        }
        this.highlightMarkers = [];
    }

    public clearIdleTimer(): void {
        if (this.idleTimer) {
            clearTimeout(this.idleTimer);
            this.idleTimer = null;
        }
        this.host.modal.classList.remove('tm-idle');
    }

    public clearTimers(): void {
        this.clearIdleTimer();
        if (this.longPressTimer) {
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
        }
        if (this.doubleTapTimer) {
            clearTimeout(this.doubleTapTimer);
            this.doubleTapTimer = null;
        }
        if (this.centerIconTimer) {
            clearTimeout(this.centerIconTimer);
            this.centerIconTimer = null;
        }
    }

    private bindSpeedAndModalButtons(): void {
        const speedBtn = this.host.uiLayer.querySelector('#tm-speed-btn');
        const speedPanel = this.host.uiLayer.querySelector('#tm-speed-panel');
        const speedLabel = this.host.uiLayer.querySelector('#tm-speed-label');
        if (speedLabel) {
            speedLabel.textContent = this.playbackRate === 1 ? '1×' : `${this.playbackRate}×`;
        }

        speedBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            speedPanel?.classList.toggle('active');
        });

        speedPanel?.addEventListener('click', (e) => {
            e.stopPropagation();
            const target = (e.target as HTMLElement).closest('.tm-speed-option') as HTMLElement | null;
            if (!target) return;
            const rate = parseFloat(target.dataset.rate || '1');
            this.playbackRate = rate;
            saveJSON(STORAGE_KEYS.PLAYBACK_RATE, rate);

            speedPanel.querySelectorAll('.tm-speed-option').forEach(o => o.classList.remove('active'));
            target.classList.add('active');
            if (speedLabel) speedLabel.textContent = rate === 1 ? '1×' : `${rate}×`;
            speedPanel.classList.remove('active');

            const video = this.host.getCurrentVideo();
            if (video) video.playbackRate = rate;
        });

        this.host.modal.addEventListener('click', () => {
            speedPanel?.classList.remove('active');
        });

        const pipBtn = this.host.uiLayer.querySelector<HTMLButtonElement>('#tm-pip-btn');
        if (pipBtn && document.pictureInPictureEnabled) {
            pipBtn.classList.remove('is-hidden');
            pipBtn.addEventListener('click', async (e) => {
                e.stopPropagation();
                try {
                    const video = this.host.getCurrentVideo();
                    if (document.pictureInPictureElement) {
                        await document.exitPictureInPicture();
                    } else if (video) {
                        await video.requestPictureInPicture();
                    }
                } catch (err) {
                    console.log('PiP not available', err);
                }
            });
        }

        this.host.uiLayer.querySelector('#tm-close-btn')?.addEventListener('click', () => this.host.onClose());
    }

    private bindSwipeMask(): void {
        const swipeMask = this.host.uiLayer.querySelector('#tm-swipe-mask');
        const speedTip = this.host.uiLayer.querySelector('#tm-speed-tip') as HTMLElement | null;
        if (!swipeMask) return;

        let startY = 0;
        let startX = 0;
        let isMoving = false;
        let touchScrolled = false;

        swipeMask.addEventListener('touchstart', (e: Event) => {
            const te = e as TouchEvent;
            const touchY = te.touches[0].clientY;
            const touchX = te.touches[0].clientX;
            const screenH = window.innerHeight;
            touchScrolled = false;
            startX = touchX;

            if (touchY > screenH * 0.85) {
                isMoving = false;
                return;
            }
            startY = touchY;
            isMoving = true;
            this.host.onSetSwipeTransition(false);

            if (this.longPressTimer) clearTimeout(this.longPressTimer);
            this.longPressTimer = setTimeout(() => {
                if (!touchScrolled && this.host.isModalOpen()) {
                    this.isLongPressing = true;
                    const video = this.host.getCurrentVideo();
                    if (video) {
                        this.savedPlaybackRate = video.playbackRate;
                        video.playbackRate = 1.5;
                    }
                    speedTip?.classList.add('show');
                }
            }, 450);
        }, { passive: true });

        swipeMask.addEventListener('touchmove', (e: Event) => {
            const te = e as TouchEvent;
            const deltaX = Math.abs(te.touches[0].clientX - startX);
            const deltaYMove = Math.abs(te.touches[0].clientY - startY);
            if (deltaX > 10 || deltaYMove > 10) {
                touchScrolled = true;
                if (this.longPressTimer) { clearTimeout(this.longPressTimer); this.longPressTimer = null; }
                if (this.isLongPressing) this.cancelLongPress(speedTip);
            }
            if (!isMoving) return;
            const deltaY = te.touches[0].clientY - startY;
            this.host.onUpdateSwipeTransform(deltaY);
        }, { passive: false });

        swipeMask.addEventListener('touchend', (e: Event) => {
            const te = e as TouchEvent;
            if (this.longPressTimer) { clearTimeout(this.longPressTimer); this.longPressTimer = null; }
            if (this.isLongPressing) {
                this.cancelLongPress(speedTip);
                isMoving = false;
                return;
            }
            if (!isMoving) return;
            isMoving = false;

            const deltaX = te.changedTouches[0].clientX - startX;
            const deltaY = te.changedTouches[0].clientY - startY;

            if (deltaX < -60 && Math.abs(deltaY) < 60) {
                this.host.onUpdateSwipeTransform(0);
                this.host.onOpenAuthorPanel();
                return;
            }

            if (deltaX > 60 && Math.abs(deltaY) < 60) {
                this.host.onUpdateSwipeTransform(0);
                this.host.onClose();
                return;
            }

            this.host.onSetSwipeTransition(true);
            if (deltaY < -70) {
                this.host.onNavigate(1);
            } else if (deltaY > 70) {
                this.host.onNavigate(-1);
            } else {
                this.host.onUpdateSwipeTransform(0);
            }
        }, { passive: true });

        swipeMask.addEventListener('touchcancel', () => {
            if (this.longPressTimer) { clearTimeout(this.longPressTimer); this.longPressTimer = null; }
            if (this.isLongPressing) this.cancelLongPress(speedTip);
        }, { passive: true });

        swipeMask.addEventListener('wheel', (e: Event) => {
            if (!this.host.isModalOpen()) return;
            const we = e as WheelEvent;
            we.preventDefault();
            this.host.onNavigate(we.deltaY > 0 ? 1 : -1);
        }, { passive: false });

        swipeMask.addEventListener('click', (e: Event) => {
            if (this.isLongPressing) return;
            this.closeSpeedPanel();
            const me = e as MouseEvent;
            const now = Date.now();
            const screenW = window.innerWidth;
            const tapX = me.clientX;

            if (now - this.lastTapTime < 300 && Math.abs(tapX - this.lastTapX) < 80) {
                if (this.doubleTapTimer) { clearTimeout(this.doubleTapTimer); this.doubleTapTimer = null; }
                const video = this.host.getCurrentVideo();
                if (!video || !video.duration) return;

                const ratio = tapX / screenW;
                if (ratio < 0.333) {
                    video.currentTime = Math.max(0, video.currentTime - 10);
                    this.showDoubleTapFeedback('left');
                } else if (ratio > 0.666) {
                    video.currentTime = Math.min(video.duration, video.currentTime + 10);
                    this.showDoubleTapFeedback('right');
                }
                this.lastTapTime = 0;
            } else {
                this.lastTapTime = now;
                this.lastTapX = tapX;
                this.doubleTapTimer = setTimeout(() => {
                    this.host.onTogglePlay();
                    this.doubleTapTimer = null;
                }, 300);
            }
        });
    }

    private bindKeyboard(): void {
        document.addEventListener('keydown', (e) => {
            if (!this.host.isModalOpen()) return;
            if (e.key === 'Escape') this.host.onClose();
            else if (e.key === 'ArrowUp') this.host.onNavigate(-1);
            else if (e.key === 'ArrowDown') this.host.onNavigate(1);
            else if (e.key === ' ') {
                e.preventDefault();
                this.host.onTogglePlay();
            } else if (e.key === 'ArrowLeft') {
                const v = this.host.getCurrentVideo();
                if (v) v.currentTime = Math.max(0, v.currentTime - 5);
            } else if (e.key === 'ArrowRight') {
                const v = this.host.getCurrentVideo();
                if (v && v.duration) v.currentTime = Math.min(v.duration, v.currentTime + 5);
            }
        });
    }

    private bindProgressBar(): void {
        const progressWrap = this.host.uiLayer.querySelector('#tm-progress-wrap');
        if (!progressWrap) return;

        progressWrap.addEventListener('click', (e: Event) => {
            e.stopPropagation();
            this.seekToPosition((e as MouseEvent).clientX);
        });

        progressWrap.addEventListener('touchstart', (e: Event) => {
            e.stopPropagation();
            this.isDraggingProgress = true;
            progressWrap.classList.add('dragging');
            this.seekToPosition((e as TouchEvent).touches[0].clientX);
        }, { passive: false });

        progressWrap.addEventListener('touchmove', (e: Event) => {
            if (!this.isDraggingProgress) return;
            e.preventDefault();
            e.stopPropagation();
            this.seekToPosition((e as TouchEvent).touches[0].clientX);
        }, { passive: false });

        progressWrap.addEventListener('touchend', (e: Event) => {
            if (!this.isDraggingProgress) return;
            e.stopPropagation();
            this.isDraggingProgress = false;
            progressWrap.classList.remove('dragging');
        }, { passive: true });

        progressWrap.addEventListener('mousedown', (e: Event) => {
            const me = e as MouseEvent;
            me.stopPropagation();
            me.preventDefault();
            this.isDraggingProgress = true;
            progressWrap.classList.add('dragging');
            this.seekToPosition(me.clientX);

            const onMouseMove = (ev: MouseEvent) => {
                if (!this.isDraggingProgress) return;
                this.seekToPosition(ev.clientX);
            };
            const onMouseUp = () => {
                this.isDraggingProgress = false;
                progressWrap.classList.remove('dragging');
                document.removeEventListener('mousemove', onMouseMove);
                document.removeEventListener('mouseup', onMouseUp);
            };
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        });
    }

    private bindVolumeControls(): void {
        this.volWrapEl = this.host.uiLayer.querySelector('#tm-volume-wrap') as HTMLElement | null;
        this.volBtnEl = this.host.uiLayer.querySelector('#tm-vol-btn') as HTMLButtonElement | null;
        const volSliderWrap = this.host.uiLayer.querySelector('.tm-vol-slider-wrap');
        this.volFillEl = this.host.uiLayer.querySelector('#tm-vol-fill') as HTMLElement | null;
        this.volIconEl = this.host.uiLayer.querySelector('#tm-vol-icon') as SVGElement | null;

        const applyVolume = () => {
            this.setMuted(this.isMuted, true);
            this.host.onAudioStateChange?.(this.isMuted || this.volume <= 0 ? 'mute' : 'unmute');
        };

        this.volBtnEl?.addEventListener('click', (e) => {
            e.stopPropagation();
            const currentlyMuted = this.isMuted || this.volume <= 0;
            if (currentlyMuted) {
                if (this.volume <= 0) this.volume = 0.7;
                this.isMuted = false;
            } else {
                this.isMuted = true;
            }
            applyVolume();
        });

        const setVolFromX = (clientX: number) => {
            if (!volSliderWrap) return;
            const rect = (volSliderWrap as HTMLElement).getBoundingClientRect();
            this.volume = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
            this.isMuted = this.volume <= 0;
            applyVolume();
        };

        volSliderWrap?.addEventListener('click', (e: Event) => {
            e.stopPropagation();
            setVolFromX((e as MouseEvent).clientX);
        });

        volSliderWrap?.addEventListener('mousedown', (e: Event) => {
            const me = e as MouseEvent;
            me.stopPropagation();
            me.preventDefault();
            setVolFromX(me.clientX);
            const onMove = (ev: MouseEvent) => setVolFromX(ev.clientX);
            const onUp = () => {
                document.removeEventListener('mousemove', onMove);
                document.removeEventListener('mouseup', onUp);
            };
            document.addEventListener('mousemove', onMove);
            document.addEventListener('mouseup', onUp);
        });

        if (this.volFillEl) {
            this.volFillEl.style.width = `${(this.isMuted ? 0 : this.volume) * 100}%`;
        }
        this.updateVolIcon();
    }

    private updateVolIcon(): void {
        const effectivelyMuted = this.isMuted || this.volume <= 0;
        this.volBtnEl?.classList.toggle('is-muted', effectivelyMuted);
        this.volWrapEl?.classList.toggle('is-muted', effectivelyMuted);
        this.volBtnEl?.setAttribute('aria-pressed', effectivelyMuted ? 'true' : 'false');
        if (!this.volIconEl) return;
        if (effectivelyMuted) {
            this.volIconEl.innerHTML = '<path d="M11 5L6 9H2V15H6L11 19V5Z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M23 9L17 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 9L23 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>';
        } else if (this.volume < 0.5) {
            this.volIconEl.innerHTML = '<path d="M11 5L6 9H2V15H6L11 19V5Z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.54 8.46C16.4774 9.39764 17.004 10.6692 17.004 11.995C17.004 13.3208 16.4774 14.5924 15.54 15.53" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>';
        } else {
            this.volIconEl.innerHTML = '<path d="M11 5L6 9H2V15H6L11 19V5Z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.54 8.46C16.4774 9.39764 17.004 10.6692 17.004 11.995C17.004 13.3208 16.4774 14.5924 15.54 15.53" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.54 5.46C20.4246 7.34535 21.4681 9.90302 21.4681 12.575C21.4681 15.247 20.4246 17.8047 18.54 19.69" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>';
        }
    }

    private seekToPosition(clientX: number): void {
        const progressTrack = this.host.uiLayer.querySelector('.tm-progress') as HTMLElement | null;
        if (!progressTrack) return;
        const rect = progressTrack.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        const video = this.host.getCurrentVideo();
        if (video && video.duration && isFinite(video.duration)) {
            video.currentTime = ratio * video.duration;
            this.updateProgressDisplay(video.currentTime, video.duration);
        }
    }

    private cancelLongPress(speedTip: HTMLElement | null): void {
        this.isLongPressing = false;
        const video = this.host.getCurrentVideo();
        if (video) {
            video.playbackRate = this.savedPlaybackRate;
        }
        speedTip?.classList.remove('show');
    }

    private showDoubleTapFeedback(side: 'left' | 'right'): void {
        const el = document.createElement('div');
        el.className = `tm-doubletap-feedback ${side}`;
        el.innerHTML = side === 'left'
            ? '<svg viewBox="0 0 24 24"><path d="M15.41 16.59L10.83 12l4.58-4.59L14 6l-6 6 6 6z"/></svg> 10s'
            : '10s <svg viewBox="0 0 24 24"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6z"/></svg>';
        this.host.uiLayer.appendChild(el);
        el.addEventListener('animationend', () => el.remove());
    }

    private resetIdleTimer(): void {
        if (!this.host.isModalOpen()) return;
        const modal = this.host.modal;
        modal.classList.remove('tm-idle');
        if (this.idleTimer) {
            clearTimeout(this.idleTimer);
            this.idleTimer = null;
        }
        const video = this.host.getCurrentVideo();
        const isPaused = video ? video.paused : true;
        const isPanelOpen = !!modal.querySelector('.tm-comment-panel.active, .tm-author-panel.active, .tm-settings.active, .tm-speed-panel.active');

        if (!isPaused && !isPanelOpen) {
            this.idleTimer = setTimeout(() => {
                const currentPanelOpen = !!modal.querySelector('.tm-comment-panel.active, .tm-author-panel.active, .tm-settings.active, .tm-speed-panel.active');
                if (this.host.isModalOpen() && video && !video.paused && !currentPanelOpen) {
                    modal.classList.add('tm-idle');
                }
            }, 3000);
        }
    }

    private setupIdleTracker(): void {
        ['mousemove', 'mousedown', 'touchstart', 'touchmove', 'keydown'].forEach(evt => {
            this.host.modal.addEventListener(evt, () => this.resetIdleTimer(), { passive: true });
        });

        this.host.getVideoNodes().forEach(n => {
            const v = n.querySelector('.tm-video') as HTMLVideoElement | null;
            if (v) {
                v.addEventListener('play', () => this.resetIdleTimer());
                v.addEventListener('pause', () => {
                    this.clearIdleTimer();
                });
            }
        });
    }
}
