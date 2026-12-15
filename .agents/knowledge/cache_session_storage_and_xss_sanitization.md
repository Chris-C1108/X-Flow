# sessionStorage LRU 缓存治理与外部数据 XSS/URL 净化

- **Subject:** 避免将大体积 API 分页缓存长期写入 `GM_setValue`（`CacheManager` 膨胀），并阻断第三方站点 API/HTML 数据直拼 DOM 带来的 XSS 与协议注入风险
- **Env:** Userscript (`GM_setValue` / `sessionStorage`) + 多站适配器 DOM 渲染
- **Runtime Scope:** All Runtimes (`CacheManager` & UI/Player HTML/URL Sinks)
- **Issue:**
  1. `CacheManager` 若把最多 50 条视频列表的 JSON 长期写入 `GM_setValue` 且过期未做真删除，会持续撑大油猴扩展存储配额并拖慢跨标签读写；此外缓存 Key 忽略多维度筛选字段时易造成跨页覆盖；
  2. 适配器抓取的外站标题、作者名、缩略图、视频 URL 若直接插值进模板字符串 `innerHTML`、`url(...)` 或内联 `onclick="..."`，在异常或恶意站点响应下可触发 DOM XSS 或 `javascript:`/`data:` 伪协议执行。
- **Solution:**
  1. `CacheManager` 迁入会话级 `sessionStorage` + 固定前缀与最大 20 桶 LRU 索引（`xflow_cache_v3_lru_index`），过期时调用真实 `removeItem()` 清理，并全量 `try/catch` 兜底 Safari 无痕模式 `SecurityError`；
  2. `src/utils/Format.ts` 集中维护 `escapeHtml()`、`sanitizeHttpUrl()` 与 `sanitizeCssUrl()`，所有 `innerHTML`、`<img src>`、`<video src>`、`<a href>` 与 CSS `backgroundImage` 统一净化，严禁内联 `onclick="..."` 事件字符串。
- **Action_Steps:**
  ```ts
  // ✅ GOOD — 会话级 LRU 缓存 + 出口强制协议与 HTML 净化
  const CACHE_INDEX_KEY = 'xflow_cache_v3_lru_index'; // 上限 20 桶，过期调用 removeItem()
  const safeThumb = sanitizeHttpUrl(item.thumbnail);
  const safeUrl = sanitizeHttpUrl(item.url);
  node.style.backgroundImage = safeThumb ? `url("${sanitizeCssUrl(safeThumb)}")` : 'none';
  card.innerHTML = `<div class="title">${escapeHtml(item.title)}</div>`;
  retryBtn?.addEventListener('click', retryHandler);

  // ❌ BAD — 大列表长期写入 GM_setValue，或裸拼外部 URL / inline onclick
  saveGM(cacheKey, largeListJson);
  node.style.backgroundImage = `url("${item.thumbnail}")`;
  html += `<button onclick="retry('${msg}')">${item.title}</button>`;
  ```
- **AI_Guidance:**
  - **ALWAYS:** 接口分页/详情临时缓存放入 `sessionStorage` 并配合 LRU 上限与真实 `removeItem()`，同时包裹 `try/catch` 兼容隐私模式禁用存储。
  - **ALWAYS:** 任何来自外部适配器或用户的文本/URL/CSS `url(...)` 在写入 DOM 前均须通过 `escapeHtml()`、`sanitizeHttpUrl()`、`sanitizeCssUrl()`。
  - **NEVER:** 在 HTML 模板字符串中使用内联 `onclick="..."` 传参或跳过 `sanitizeHttpUrl` 直接赋值给 `href`/`src`/`openExternalTab`。
