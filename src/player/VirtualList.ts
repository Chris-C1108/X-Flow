import { escapeHtml } from '../utils/Format';
import { t } from '../utils/i18n';

/**
 * 职责：
 * 1. 只创建 3 个视频容器节点 (Prev, Current, Next)
 * 2. 监听滑动偏移量，动态更新这 3 个节点的 transform 和 content
 * 3. 处理视频 object-fit: contain 与模糊背景的切换
 */

export class VirtualList {
    public container: HTMLElement;
    private nodes: HTMLElement[];

    constructor() {
        this.container = document.createElement('div');
        this.container.className = 'vl-container';
        this.nodes = [];

        for (let i = 0; i < 5; i++) {
            const node = document.createElement('div');
            node.className = 'tm-video-stage';
            node.innerHTML = `
                <img class="tm-thumb hidden" alt="" referrerpolicy="no-referrer">
                <video class="tm-video" playsinline webkit-playsinline preload="metadata"></video>
                <div class="tm-error-overlay hidden">
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
                    <span class="tm-error-msg">${escapeHtml(t('videoDeleted'))}</span>
                    <span class="tm-error-retry-hint">${escapeHtml(t('retry'))}</span>
                </div>
            `;
            this.container.appendChild(node);
            this.nodes.push(node);
        }
    }

    public getNodes() {
        return this.nodes;
    }

    public retranslateUI(): void {
        this.nodes.forEach(node => {
            const msgSpan = node.querySelector('.tm-error-msg');
            if (msgSpan) msgSpan.textContent = t('videoDeleted');
            const retrySpan = node.querySelector('.tm-error-retry-hint');
            if (retrySpan) retrySpan.textContent = t('retry');
        });
    }

    public getNodeIndex(logicalIndex: number) {
        return ((logicalIndex % 5) + 5) % 5;
    }

    public getNode(logicalIndex: number) {
        return this.nodes[this.getNodeIndex(logicalIndex)];
    }

    public setTransition(enable: boolean) {
        this.nodes.forEach(node => {
            node.style.transition = enable ? 'transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)' : 'none';
        });
    }

    public updateTransforms(currentIndex: number, offsetPx: number = 0) {
        const curr = this.getNodeIndex(currentIndex);
        const prev = this.getNodeIndex(currentIndex - 1);
        const next = this.getNodeIndex(currentIndex + 1);
        const prev2 = this.getNodeIndex(currentIndex - 2);
        const next2 = this.getNodeIndex(currentIndex + 2);

        this.nodes[prev2].style.transform = `translateY(calc(-200% + ${offsetPx}px))`;
        this.nodes[prev2].style.zIndex = '1';

        this.nodes[prev].style.transform = `translateY(calc(-100% + ${offsetPx}px))`;
        this.nodes[prev].style.zIndex = '1';

        this.nodes[curr].style.transform = `translateY(${offsetPx}px)`;
        this.nodes[curr].style.zIndex = '2';

        this.nodes[next].style.transform = `translateY(calc(100% + ${offsetPx}px))`;
        this.nodes[next].style.zIndex = '1';

        this.nodes[next2].style.transform = `translateY(calc(200% + ${offsetPx}px))`;
        this.nodes[next2].style.zIndex = '1';
    }
}
