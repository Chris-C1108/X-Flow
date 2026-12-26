# TwiHub/延迟加载适配器重试、流媒体兜底与移动端静音高亮

- **Subject:** `twihub.link` 及同构延迟加载站偶发误报“视频已被作者或 Twitter 删除”，以及移动端静音按钮隐藏与静音态红色高亮提醒。
- **Env:** Tampermonkey / Stay / Chrome + Mobile Safari (`twihub.link`, `twivideo.net`, `monsnode.com`, `xhotvideo.com`, `uraaka-times.com`)
- **Runtime Scope:** `Shared` + `【TM-ONLY】`
- **Issue:**
  1. **延迟详情并发限流与瞬态失败误判**：`PoolManager.startPrefetching()` 以 3 并发在 `openModal()` / `navigate()` 的 `T=0ms` 抢占当前视频带宽与 Cloudflare 配额；详情请求无 `408`/`429`/`5xx` 重试且无 CF challenge 识别，偶发 503/429/空响应即把当前视频误渲染为“已被作者删除”。
  2. **重定向 `HEAD` 浪费与毒化 `finalUrl`**：同源 `fetch()` 对跨域 302 媒体跳转必报 CORS 后再回退 `GM_xmlhttpRequest`，且 `twihub.net` -> `twihub.link` 镜像域名未归一化、`res.finalUrl` 未校验是否被 CF `__cf_chl` / `/cdn-cgi/` 污染；`MonsnodeAdapter` 无匹配时把原始 HTML 当 `videoPath` 泄露。
  3. **CSP 与播放器无自愈**：`src/main.ts` 两处 CSP 均将 `media-src` 锁死在 `https://video.twimg.com`，误拦其他 HTTPS CDN 视频流；`TikTokMode.loadNode()` 遇到一次 `video.onerror` 或后台预加载节点失败即永久显示错误遮罩，无自动重试与点击重试。
  4. **移动端静音入口缺失**：`src/styles/03_responsive.css` 在 `@media (max-width: 768px)` 中直接写 `.tm-volume-wrap { display: none; }`，导致移动端无法切换静音/有声，且静音态缺少红色高亮视觉提醒。
- **Solution:**
  1. `Helper.ts` 新增 `isCloudflareChallengeResponse`、`isDirectMediaUrl`、`isRetryableHttpStatus` 与 `requestWithRetry`；`HttpRequestOptions` 新增 `preferGm?: boolean`，`userscriptAdapter.ts` 增加同源 `fetch` `AbortController` 超时控制并跳过 `preferGm` 请求的无效 CORS 探测。
  2. `TwiHubAdapter` / `TwivideoAdapter` / `MonsnodeAdapter` / `XHotVideoAdapter` / `UraakaTimesAdapter` 全面接入瞬态重试、CF challenge 与 `/cdn-cgi/`/`__cf_chl` 拦截、镜像域名归一化、去重 `recentFallbackHeads` 与 `preferGm: true`；`MonsnodeAdapter` 不再把原始 HTML 作为 `videoPath`。
  3. `src/main.ts` 两处 CSP `media-src` 放宽为 `'self' ${origin} https: blob:`。
  4. `PoolManager` 将后台预加载改为单并发串行 + 失败 5s 退避，新增 `supportsLazyDetails()` 与 `loadDetails(item, { force })`；`TikTokMode` 延迟启动邻近预加载至当前视频解析窗口后（1500ms），为当前节点提供 1 次自动恢复（备选清晰度 / 强制重拉详情 / reload），且支持点击错误遮罩重试。
  5. `PlaybackControls` 同步 `.is-muted` 类与 `aria-pressed` 并在静音恢复时若 `volume <= 0` 重置至 `0.7`；`_tiktok_player.css` 增加红色 `.tm-vol-btn.is-muted` 高亮并在 `tm-idle` 保持静音按钮半透明可点击；`03_responsive.css` 在移动端恢复 44×44 `.tm-vol-btn`（隐藏滑条）。
- **Action_Steps:**
  ```ts
  // ❌ BAD — 盲信 HEAD finalUrl、无重试、且移动端隐藏静音入口
  return res.finalUrl || url;
  // @media (max-width: 768px) { .tm-volume-wrap { display: none; } }

  // ✅ GOOD — preferGm 探测 + CF/媒体直链校验 + 干净同源 302 兜底
  const res = await runtime.http.request<string>({ method: 'HEAD', url, responseType: 'text', timeoutMs: 8000, preferGm: true });
  if (res.finalUrl && !isCloudflareChallengeResponse('', res.finalUrl) && isDirectMediaUrl(res.finalUrl)) {
      return normalizeVideoUrl(res.finalUrl);
  }
  return url;
  ```
- **AI_Guidance:**
  - **ALWAYS:** 在延迟加载站对 `408`/`429`/`5xx` 使用有界重试与串行预加载退避，并严格校验 `finalUrl` 未被 `/cdn-cgi/` 或 `__cf_chl` 污染。
  - **ALWAYS:** 修改 `src/main.ts` CSP 时同步更新 `_htmlContent` 与 `_verifyAndRecover` 两处声明。
  - **ALWAYS:** 移动端保留可触控（>=44×44px）的静音切换按钮，并以 `.is-muted` 红色高亮 + `aria-pressed` 提示静音状态。
  - **NEVER:** 在 `openModal()` / `navigate()` 的 `T=0ms` 启动多并发后台详情预加载抢占当前视频配额。
  - **NEVER:** 把解析失败后的原始 HTML 字符串作为 `videoPath` 传递给 `resolveVideoUrl()`。
