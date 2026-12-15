import { sanitizeHttpUrl } from '../utils/Format';
import type { UnifiedVideoItem } from '../api/adapters/SiteAdapter';

export interface CardPreviewHost {
    getItem: (index: number) => UnifiedVideoItem | null;
    loadDetails: (item: UnifiedVideoItem) => Promise<UnifiedVideoItem>;
    onOpenPlayer: (index: number, startTime: number) => void;
}

export class CardPreview {
    private hoverVideo: HTMLVideoElement | null = null;
    private hoverCard: HTMLElement | null = null;

    public clearActiveHoverVideo(): void {
        if (this.hoverVideo) {
            this.hoverVideo.pause();
            this.hoverVideo.removeAttribute('src');
            this.hoverVideo.load();
            this.hoverVideo.remove();
            this.hoverVideo = null;
        }
        if (this.hoverCard) {
            this.hoverCard.classList.remove('hover-playing', 'auto-playing-no1', 'video-playing');
            this.hoverCard = null;
        }
    }

    public async playNo1AutoVideo(
        item: UnifiedVideoItem | null,
        loadDetails: (item: UnifiedVideoItem) => Promise<UnifiedVideoItem>
    ): Promise<void> {
        const grid = document.getElementById('grid-container');
        if (!grid) return;

        this.clearActiveHoverVideo();

        const card = grid.querySelector('.media-card[data-index="0"]') as HTMLElement | null;
        if (!card || !item) return;

        await this.attachPreviewVideo(card, item, loadDetails, ['hover-playing', 'auto-playing-no1'], 'card-hover-video no1-auto-video');
    }

    public bindGridEvents(gridContainer: HTMLElement, host: CardPreviewHost): void {
        gridContainer.addEventListener('click', (e) => {
            const card = (e.target as HTMLElement).closest('.media-card') as HTMLElement | null;
            if (!card) return;

            const chk = card.querySelector('.bookmark-select-chk') as HTMLInputElement | null;
            if (chk && !chk.classList.contains('is-hidden')) {
                if (e.target !== chk) {
                    chk.checked = !chk.checked;
                }
                return;
            }

            const indexAttr = card.getAttribute('data-index');
            if (!indexAttr) return;
            const index = parseInt(indexAttr, 10);
            let startTime = 0;
            if (index === 0 && this.hoverCard === card && this.hoverVideo) {
                startTime = this.hoverVideo.currentTime;
            }
            this.clearActiveHoverVideo();
            host.onOpenPlayer(index, startTime);
        });

        gridContainer.addEventListener('mouseenter', async (e) => {
            const card = (e.target as HTMLElement).closest('.media-card') as HTMLElement | null;
            if (!card || card === this.hoverCard) return;
            this.clearActiveHoverVideo();

            const indexAttr = card.getAttribute('data-index');
            if (!indexAttr) return;
            const item = host.getItem(parseInt(indexAttr, 10));
            if (!item) return;

            await this.attachPreviewVideo(card, item, host.loadDetails, ['hover-playing'], 'card-hover-video');
        }, true);

        gridContainer.addEventListener('mouseleave', (e) => {
            const card = (e.target as HTMLElement).closest('.media-card') as HTMLElement | null;
            if (card && card === this.hoverCard) this.clearActiveHoverVideo();
        }, true);

        let touchTimer: ReturnType<typeof setTimeout> | null = null;
        let touchStartY = 0;
        let touchScrolled = false;

        gridContainer.addEventListener('touchstart', (e: TouchEvent) => {
            const card = (e.target as HTMLElement).closest('.media-card') as HTMLElement | null;
            if (!card) return;
            touchScrolled = false;
            touchStartY = e.touches[0].clientY;
            touchTimer = setTimeout(() => {
                if (!touchScrolled) {
                    const indexAttr = card.getAttribute('data-index');
                    if (!indexAttr) return;
                    const item = host.getItem(parseInt(indexAttr, 10));
                    if (!item) return;
                    this.clearActiveHoverVideo();
                    void this.attachPreviewVideo(card, item, host.loadDetails, ['hover-playing'], 'card-hover-video');
                }
            }, 450);
        }, { passive: true });

        gridContainer.addEventListener('touchmove', (e: TouchEvent) => {
            if (Math.abs(e.touches[0].clientY - touchStartY) > 10) {
                touchScrolled = true;
                if (touchTimer) { clearTimeout(touchTimer); touchTimer = null; }
            }
        }, { passive: true });

        gridContainer.addEventListener('touchend', (e: TouchEvent) => {
            if (touchTimer) { clearTimeout(touchTimer); touchTimer = null; }

            if (this.hoverCard) {
                const card = (e.target as HTMLElement).closest('.media-card') as HTMLElement | null;
                if (card && card === this.hoverCard) {
                    const indexAttr = card.getAttribute('data-index');
                    if (indexAttr) {
                        const index = parseInt(indexAttr, 10);
                        const startTime = this.hoverVideo ? this.hoverVideo.currentTime : 0;
                        this.clearActiveHoverVideo();
                        host.onOpenPlayer(index, startTime);
                    }
                } else {
                    this.clearActiveHoverVideo();
                }
                e.preventDefault();
            } else if (!touchScrolled) {
                const card = (e.target as HTMLElement).closest('.media-card') as HTMLElement | null;
                if (!card) return;
                const chk = card.querySelector('.bookmark-select-chk') as HTMLInputElement | null;
                if (chk && !chk.classList.contains('is-hidden')) {
                    if (e.target !== chk) chk.checked = !chk.checked;
                    e.preventDefault();
                    return;
                }
                const indexAttr = card.getAttribute('data-index');
                if (indexAttr) {
                    host.onOpenPlayer(parseInt(indexAttr, 10), 0);
                    e.preventDefault();
                }
            }
        }, { passive: false });

        gridContainer.addEventListener('touchcancel', () => {
            if (touchTimer) { clearTimeout(touchTimer); touchTimer = null; }
            this.clearActiveHoverVideo();
        }, { passive: true });
    }

    private async attachPreviewVideo(
        card: HTMLElement,
        item: UnifiedVideoItem,
        loadDetails: (item: UnifiedVideoItem) => Promise<UnifiedVideoItem>,
        cardClasses: string[],
        videoClass: string
    ): Promise<void> {
        this.hoverCard = card;
        card.classList.add(...cardClasses);

        const rawPreview = item.previewUrl || '';
        const isVideoPreview = rawPreview && !/\.(?:jpe?g|png|webp|gif|avif)(?:$|\?)/i.test(rawPreview);
        let videoUrl = sanitizeHttpUrl((isVideoPreview ? rawPreview : '') || item.url || card.dataset.videoUrl || '');
        if (!videoUrl) {
            try {
                const resolved = await loadDetails(item);
                videoUrl = sanitizeHttpUrl(resolved?.url || '');
                if (videoUrl) {
                    card.setAttribute('data-video-url', videoUrl);
                }
            } catch (err) {
                console.warn('Failed to resolve video URL on preview:', err);
            }
        }

        if (!videoUrl || card !== this.hoverCard) {
            if (card === this.hoverCard) this.clearActiveHoverVideo();
            return;
        }

        const video = document.createElement('video');
        video.className = videoClass;
        video.src = videoUrl;
        video.muted = true;
        video.autoplay = true;
        video.loop = true;
        video.playsInline = true;
        video.preload = 'auto';

        const onPlay = () => {
            card.classList.add('video-playing');
        };
        const onError = () => {
            if (this.hoverVideo === video) {
                this.clearActiveHoverVideo();
            } else {
                video.remove();
            }
        };
        video.addEventListener('playing', onPlay, { once: true });
        video.addEventListener('timeupdate', onPlay, { once: true });
        video.addEventListener('error', onError, { once: true });

        card.appendChild(video);
        this.hoverVideo = video;
        video.play().catch(() => {});
    }
}
