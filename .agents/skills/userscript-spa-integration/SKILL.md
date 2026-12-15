---
name: userscript-spa-integration
description: 油猴脚本 (Userscript) 与现代单页应用 (SPA) 深度集成、Shadow DOM 隔离、Top Layer 穿透、生命周期感知与容灾存储最佳实践。
---

# Userscript & SPA 深度集成规范 (Userscript SPA Integration)

本规范总结了现代油猴播放器在 React / Next.js / Vue / Svelte 等复杂第三方 SPA 宿主环境中长期稳定运行的实战架构法则。

---

## 1. SPA 单页路由与长效生命周期感知

现代 SPA 页面切换不触发整页刷新，仅通过 History API 或局部 DOM 替换（或由 React Hydration 回滚 DOM）。

### 核心实践：
1. **接管自愈巡检与轻量挂载**：
   - 若采用整页清洗接管，必须在异步阶段自检核心容器（如 `#xflow-app-root`）是否仍健康挂载；
   - 若采用局部悬浮挂载，建立 2.0~3.0 秒轻量巡检，仅在 `el.isConnected === false` 时重建，严禁无条件高频 DOM 重绘。
2. **HTML5 `<dialog>` 与 Top Layer 状态监听**：
   - 原生 `<dialog>` 通过 `showModal()` 进入浏览器 Top Layer，会压制普通 `document.body` 挂载节点；
   - 在 `MutationObserver` 中显式声明 `attributeFilter: ['open', 'src']`，并在捕获阶段监听全局 `close` / `cancel` 事件；
   - 弹窗挂载容器优先选择 `document.querySelector('dialog[open]') || document.body`。
3. **无损隐藏与 Layout 保全**：
   - 全屏播放器激活需隐藏宿主弹窗或组件时，避免破坏宿主 `ResizeObserver` 的 `display: none !important`，优先使用 `visibility: hidden !important; pointer-events: none !important;`；
   - 若在 Light DOM 使用 `body > :not(...) { display: none !important; }` 屏蔽源站残余节点，必须显式将自身 Shadow Host（如 `:not(xflow-confirm-dialog)`）加入豁免列表，否则 Light DOM `!important` 会压死 Shadow `:host`。

---

## 2. Shadow DOM 隔离与跨边界事件穿透

1. **穿透探测严禁使用 `e.target.closest()`**：
   - 监听 `document` 或外层容器事件时，来自 Shadow DOM 内部的事件会被浏览器重定向为自定义宿主标签；
   - 必须使用 `e.composedPath()` 遍历完整事件路径：
     ```ts
     const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
     const isInside = path.some((el) => el instanceof HTMLElement && el.classList.contains('xflow-confirm-modal'));
     ```
2. **Web Components 媒体容器抢救**：
   - 接管第三方 `<hlsjs-video>` / `<dash-video>` / `<mux-video>` 时，优先挂载最外层自定义媒体宿主而非剥离内部 `<video slot="media">`，防止 slot 解绑导致 MSE 断流。

---

## 3. 存储灾备双写与版本一致性

1. **镜像双写 + 穿透互愈 + 对称双删**：
   - `set()` 同步写入 `GM_setValue` 与同源 `localStorage` 灾备副本；
   - `get()` 优先读 `GM_getValue`，未命中时穿透 `localStorage` 并反向写回自愈 GM；
   - `remove()` 严禁在删除 GM 后提前 `return`，必须双端同步删除防复活；
   - 大体积二进制/海量缓存使用异步 `IndexedDB`，严禁塞入 `GM_getValue` 卡死脚本管理器 SQLite。
2. **跨标签响应式同步**：
   - 通过 `GM_addValueChangeListener`（`ReactiveStore`）同步收藏、已下载、点赞等轻量列表状态，非受信沙箱缺失该 API 时平滑降级。
3. **核心红线元数据保护**：
   - `@namespace` 与 `@name` 全局主键永久稳定；
   - `@downloadURL` / `@updateURL` 按版本号语义（是否含 `-` 预发布后缀）自动切换目标分支，严禁依赖本地 `git` 当前分支或 `jsdelivr` 长缓存链接。

---

## 4. 油猴特权 API 避开移动端限制

1. **防弹窗拦截 (`GM_openInTab`)**：
   - 在 iOS Safari / Stay 异步回调或 Shadow DOM 内部调用 `window.open(url, '_blank')` 极易被拦截；跨标签打开外链优先调用 `GM_openInTab(url, { active: true, insert: true })`。
2. **剪贴板单一入口 (`src/utils/Clipboard.ts`)**：
   - iOS Safari / 非 HTTPS / 异步点击链路下 `navigator.clipboard.writeText()` 常静默失败；统一封装 `ClipboardItem` Promise 保活 + `readonly` `16px` `Range` `execCommand('copy')` + `GM_setClipboard` 降级漏斗。
