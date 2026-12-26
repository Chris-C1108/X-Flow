# `prefers-reduced-motion` 下卡片隐身、抽屉常驻与居中错位治理

- **Subject:** 开启系统「减少动画（Reduce Motion）」时，视频卡片列表空白不可见（但仍可悬停发起请求）、播放器底部评论抽屉与右侧作者侧栏常驻遮挡并拦截关闭按钮 `#tm-close-btn` 点击、顶部站点/语言/筛选下拉菜单向右偏移 50%。
- **Env:** Chrome / Safari / Edge / Firefox（Windows 10/11、macOS、iOS 开启 `prefers-reduced-motion: reduce`）
- **Runtime Scope:** 适用于所有前端项目（包括 Userscript 和 Web App）
- **Issue:**
  1. **`.media-card` 基础规则依赖 `forwards` 动画翻转为可见**：基础样式声明 `opacity: 0; transform: translateY(12px); animation: cardRise 0.4s var(--ease-out) forwards;`。`@media (prefers-reduced-motion: reduce)` 执行 `animation: none !important;` 后动画被取消，基础态 `opacity: 0` 永久残留，卡片透明但仍接收悬停/点击事件并创建预览 `<video>`。
  2. **`.tm-comment-panel` / `.tm-author-panel` 仅靠 `transform` 移出屏幕隐藏**：未激活态保持 `pointer-events: auto` 且缺少 `visibility: hidden`。`@media (prefers-reduced-motion: reduce)` 粗暴应用 `transform: none` 后两个抽屉回到屏内常驻，其中 `.tm-author-panel`（`z-index: var(--z-modal)` = 50）合法高于 `.tm-topbar`（`z-index: var(--z-controls)` = 20），导致关闭按钮 `#tm-close-btn` 点击被拦截。
  3. **`.site-switch-dropdown` 依赖 `transform: translateX(-50%)` 水平居中**：`transform: none` 连带破坏了定位居中，导致下拉菜单偏右 50%。
  4. **切忌误改层叠关系或删除无障碍媒体查询**：`.tm-author-panel` 拥有自己的顶部栏和 `#tm-author-close`（且移动端 `<= 768px` 全屏覆盖），将其 `z-index` 降到 `15` 或把 `.tm-topbar` 提到 `60` 会导致侧栏真正打开时顶部控件错位覆盖作者面板头部。
- **Solution:**
  1. `.media-card` 基础态改为 `opacity: 1; animation: cardRise 0.4s var(--ease-out) backwards;`（既保留交错延迟 `animation-delay` 期间不闪烁，又保证禁用动画时自然停留在可见态且不锁死 `:active` 缩放）。
  2. `.tm-comment-panel` 与 `.tm-author-panel` 未激活态补全 `visibility: hidden; pointer-events: none;`，激活态显式声明 `visibility: visible; pointer-events: auto;`，保留原有 `z-index: var(--z-modal)` 与 `.tm-topbar` `var(--z-controls)` 层级契约。
  3. 在 `@media (prefers-reduced-motion: reduce)` 中（保持在 `@media (max-width: 768px)` 之后）：
     - 抽屉改为 `opacity` + `visibility` + `pointer-events` 切换（保持 `transform: none`）；
     - `.media-card` 显式声明 `opacity: 1`；
     - `.site-switch-dropdown` 及其激活态保留 `transform: translateX(-50%)`；
     - `.mobile-dropdown` 过渡保留 `visibility`。
  4. 严禁全局通配 `* { animation: none !important; }`，以免破坏 `PlaybackControls.ts` 中依赖 `animationend` 移除 `.tm-doubletap-feedback` 节点的清理逻辑。
- **Action_Steps:**
  ```css
  /* ❌ BAD — 基础态隐藏依赖 animation forwards；抽屉仅靠 transform 隐藏；无差别 transform: none */
  .media-card {
      opacity: 0;
      transform: translateY(12px);
      animation: cardRise 0.4s var(--ease-out) forwards;
  }
  .tm-author-panel {
      transform: translateX(100%);
      pointer-events: auto;
  }
  @media (prefers-reduced-motion: reduce) {
      .tm-author-panel, .site-switch-dropdown { transform: none; }
      .media-card { animation: none !important; }
  }

  /* ✅ GOOD — 基础态可见 + backwards；抽屉双保险显隐；减少动画模式保留居中与可访问显隐 */
  .media-card {
      opacity: 1;
      animation: cardRise 0.4s var(--ease-out) backwards;
  }
  .tm-author-panel {
      transform: translateX(100%);
      visibility: hidden;
      pointer-events: none;
  }
  .tm-author-panel.active {
      transform: translateX(0);
      visibility: visible;
      pointer-events: auto;
  }
  @media (prefers-reduced-motion: reduce) {
      .site-switch-dropdown,
      .site-switch-wrap.active .site-switch-dropdown {
          transform: translateX(-50%);
      }
      .tm-comment-panel,
      .tm-author-panel {
          opacity: 0;
          visibility: hidden;
          pointer-events: none;
          transform: none;
      }
      .tm-comment-panel.active,
      .tm-author-panel.active {
          opacity: 1;
          visibility: visible;
          pointer-events: auto;
          transform: none;
      }
      .media-card { opacity: 1; }
  }
  ```
- **AI_Guidance:**
  - **ALWAYS:** 为入场动画元素设置可见的默认终态（如 `opacity: 1`）并优先使用 `animation-fill-mode: backwards`，防止动画禁用或中断时元素永久隐身。
  - **ALWAYS:** 为离屏抽屉/浮层同时提供 `visibility: hidden` + `pointer-events: none` 作为隐藏态契约，不能仅依赖 `transform: translate*`。
  - **ALWAYS:** 编写 `@media (prefers-reduced-motion: reduce)` 时逐类排查依赖 `transform` 实现定位居中（如 `translateX(-50%)`）的选择器，避免用 `transform: none` 误伤布局。
  - **NEVER:** 为修复抽屉拦截点击而倒置 `.tm-author-panel`（`--z-modal`）与 `.tm-topbar`（`--z-controls`）的层级关系，也不要用 JS 行内样式或设置开关兜底静态 `opacity: 1`。
  - **NEVER:** 删除 `@media (prefers-reduced-motion: reduce)` 或添加 `* { animation: none !important; }`（会阻断 `animationend` 清理逻辑）。
