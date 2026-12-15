# Shadow Host 被 Light DOM 全局隐藏规则误杀陷阱

- **Subject:** Light DOM `body > :not(...) { display: none !important; }` 导致 Shadow DOM Custom Element (`<xflow-confirm-dialog>`) 完全不可见
- **Env:** Tampermonkey + Custom Elements v1 + Shadow DOM (`open`)
- **Runtime Scope:** 【TM-ONLY】
- **Issue:** 将确认框改造为挂载在 `document.body` 的 `<xflow-confirm-dialog>` Web Component 后，弹窗触发时 DOM 节点已插入但界面完全黑屏不可见。原因是 `src/styles/player.css` 为清场源站 DOM 声明了 `body > :not(#xflow-app-root):not(#xflow-splash):not(.xflow-confirm-overlay):not(#xflow-net-banner) { display: none !important; }`，Light DOM 的 `!important` 优先级高于 Shadow DOM 内部 `:host { display: flex; }`。
- **Solution:**
  1. 在宿主清场 `:not(...)` 选择器中显式豁免 `:not(xflow-confirm-dialog)`；
  2. 将 `<xflow-confirm-dialog>` 优先挂载至活跃原生 Top-Layer `<dialog open>`（降级 `document.body`）；
  3. 在 `overlay` 上绑定事件黑洞（阻止 `touch*/pointerdown/wheel` 冒泡穿透到底层播放器），外部点击关闭只用 `click` + `Escape` + `settled` 防重入锁。
- **Action_Steps:**
  ```css
  /* ✅ GOOD */
  body > :not(#xflow-app-root):not(#xflow-splash):not(xflow-confirm-dialog):not(.xflow-confirm-overlay):not(#xflow-net-banner) {
      display: none !important;
  }

  /* ❌ BAD — 仅豁免了旧版 .xflow-confirm-overlay，导致新 Shadow Host 标签被整个隐藏 */
  body > :not(#xflow-app-root):not(#xflow-splash):not(.xflow-confirm-overlay):not(#xflow-net-banner) {
      display: none !important;
  }
  ```
- **AI_Guidance:**
  - **ALWAYS:** 新增任何挂载在 `document.body` 下的 Shadow Host Custom Element 时，同步检查全局 `:not(...)` 清场选择器并加入 `compliance-lint.mjs` 静态门禁。
  - **ALWAYS:** 弹窗优先探测 `document.querySelector('dialog[open]')` 挂载，继承浏览器 Top Layer。
  - **NEVER:** 使用 `pointerdown` / `touchstart` capture 做弹窗外部关闭（会导致松手后的 `click` 穿透点中下层播放器）。
