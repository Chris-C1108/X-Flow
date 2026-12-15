---
name: gesture-event-blackhole
description: 移动端手势冲突消解、系统级全局事件黑洞、底层树物理冻结、长按穿透根治与 iOS 虚拟键盘 visualViewport 适配最佳实践。
---

# 移动端手势隔离与全局事件黑洞规范 (Gesture Event Blackhole)

在移动端浏览器（尤其是 iOS WebKit / Safari Stay）中，全屏播放器、滑动切集、抽屉面板与确认弹窗叠放极易发生手势穿透、长按触发原生下载气泡、视口推移与软键盘遮挡。

---

## 1. 浮层事件黑洞守卫 (Event Blackhole)

当模态弹窗或面板覆盖在全屏滑动播放器上方时，触摸与滚轮事件会冒泡至底层触发翻页或进度拖动：

1. **在覆盖层阻断穿透事件冒泡**：
   ```ts
   const stopLeak = (e: Event) => e.stopPropagation();
   ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'pointerdown', 'wheel', 'contextmenu'].forEach((evt) => {
       overlay.addEventListener(evt, stopLeak, { passive: true });
   });
   ```
2. **外部点击关闭严禁用 `pointerdown`/`touchstart` capture**：
   - 在 `pointerdown` 阶段立即关闭浮层，会导致 ~300ms 后用户抬手触发的 `click` 穿透命中下层视频暂停或跳转；
   - 外部关闭一律使用 `click` 事件，并在复杂连续手势场景辅以关闭后短暂冷却。

---

## 2. 顶级视口锁定与局部手势分区

- **顶级播放器容器**：使用 `height: 100dvh; overflow: hidden; overscroll-behavior: none; touch-action: none;`（或仅允许明确方向如 `pan-x`），彻底杜绝 iOS 橡皮筋回弹暴露底层页面；
- **内部可滚动面板**（如评论列表、博主作品网格）：显式声明 `touch-action: pan-y; overscroll-behavior-y: contain;` 并在容器上阻止非交互区的 `touchstart`/`touchmove` 冒泡至 `TikTokMode` 滑动层；
- **屏幕手势物理分区**：将进度条拖拽区严格限定在底部控制带，避开主舞台纵向切集手势区间。

---

## 3. iOS 虚拟键盘 `visualViewport` 与光标防脱节

1. **实时映射 `visualViewport`**：
   - 监听 `window.visualViewport` 的 `resize` 与 `scroll`，以 `Math.max(0, window.innerHeight - vv.height)` 计算真实软键盘高度（阈值 `> 60px`），直接推起底部输入面板（`bottom` 或 CSS 变量 `--keyboard-height`）。
2. **禁用动画父级 `will-change: transform` 防止 Caret 脱节**：
   - 当输入框处于聚焦状态且父容器执行位移动画时，WebKit 会缓存 0ms 光标位置导致光标浮空；给输入框自身加 `transform: translateZ(0)` 并避免在含输入框的祖先层滥用 `will-change: transform`。
3. **收起态物理禁用锁**：
   - 抽屉/评论栏收起时执行 `input.blur(); input.disabled = true;`，展开时恢复 `input.disabled = false;`，杜绝 iOS Safari 触摸预测穿透唤醒软键盘。

---

## 4. iOS WebKit 透明图层击穿防御 (Opaque Backing Store)

- 浮层面板不得依赖纯透明背景 + `pointer-events: none` 留白；
- 必须声明实体背景色（或有效半透明毛玻璃背景）与 `pointer-events: auto`，在 WebKit Compositor 层树形成不透明物理 Backing Store，防止触摸穿透命中底层宿主 `<input>`。
