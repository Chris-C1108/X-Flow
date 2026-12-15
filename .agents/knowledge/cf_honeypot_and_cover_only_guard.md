# Cloudflare `/cdn-cgi/content` 蜜罐拦截、302 流兜底与封面空视频卡死治理

- **Subject:** 爬虫适配器（Monsnode / TwiVideo / JavTwi / UraakaTimes）与公共延迟加载管线（`PoolManager` / `TikTokMode` / `CardPreview`）出现“信息加载不正确（长期显示 `loading`/错位排名/虚高播放量）”或“只有封面没有视频（空 `url` 或 HTML 蜜罐喂给 `<video>`）”。
- **Env:** Tampermonkey / Stay / Chrome + Cloudflare-fronted ranking sites (`monsnode.com`, `twivideo.net`, `uraaka-times.com`, `javtwi.com`, `twidouga.net`, `twikeep.com`)
- **Runtime Scope:** `Shared` + `【TM-ONLY】` (302 cookie fallback)
- **Issue:**
  1. **Cloudflare AI Labyrinth 蜜罐误匹配**：Cloudflare 会在 HTML 响应顶部注入隐藏链接 `<a href=".../cdn-cgi/content?id=..." aria-hidden="true">`（返回 `"Corrosion Engineering..."` HTML 页面）；`MonsnodeAdapter` 优先查询 `a[href*="cdn-cgi/content"]`，把 HTML 当成视频 URL，导致播放器仅显示封面。
  2. **Cloudflare 屏蔽 `GM_xmlhttpRequest` 的同源 302 视频接口**：`twivideo.net` 的 `/api/video.php?id=...` 返回 302 跳转至 `video.twimg.com`，`fetch()` 因跨域重定向报 CORS 失败回退 `GM_xmlhttpRequest`，在 CF 严格校验下被 403 拦截；而浏览器原生 `<video src="/api/video.php?id=...">` 可携带 `cf_clearance` Cookie 自动跟随 302 正常播放。
  3. **占位符哨兵与空 URL 永久锁死**：`PoolManager.loadDetails()` 对 `'loading'`/`'Loading...'` 不覆盖（因非空为真），且在 `item.url` 仍为空时也置 `item.isDetailsLoaded = true`，无并发去重；`TikTokMode.loadNode()` 对空 `safeVideoUrl` 既不设 `src` 也不显错误遮罩，导致永久卡在封面图。
  4. **单站解析错位与伪造指标**：`JavtwiAdapter` 前向遍历 `.center_text_rank`（实测位于视频块后方）导致 `No.1` 顺延错位；`NextApiAdapter` 将 `count * 10` 伪造为播放量；`TwidougaAdapter` 漏采 `.rank-meta` 保存数；`UraakaTimesAdapter` 详情解析漏了 `twitter_source.video_link` 兜底。
- **Solution:**
  1. `MonsnodeAdapter` 彻底移除 `cdn-cgi/content` 选择器，明确拦截 `/cdn-cgi/content`，优先解码 `atob(...)` 并辅以 `#main_link`/`#extra_link`/`<video>` 提取。
  2. `TwivideoAdapter` 在 `HEAD` 被 CF 拦截时回退同源 `${origin}/api/video.php?id=${postId}` 与 `originalUrl: ${origin}/api/link.php?id=${postId}`，清理 `loading` 占位符。
  3. `PoolManager.loadDetails()` 增加 `detailInFlight` 并发去重、清理 `'loading'`/`'Loading...'` 哨兵，且仅在 `Boolean(item.url)` 时设置 `isDetailsLoaded = true`。
  4. `TikTokMode.loadNode()` 在 `loadPromise` 失败或 `safeVideoUrl` 为空时展示 `.tm-error-overlay`；`CardPreview` 绑定 `video` `error` 事件清理损坏悬浮节点；`Helper.normalizeVideoUrl()` 补全 `//` 协议相对地址。
- **Action_Steps:**
  ```ts
  // ❌ BAD — 抓取 CF 隐藏蜜罐，且在空 URL 时永久锁死 isDetailsLoaded
  const link = doc.querySelector('a[href*="cdn-cgi/content"]');
  item.isDetailsLoaded = true;

  // ✅ GOOD — 显式拒绝 /cdn-cgi/content，仅在拿到有效播放地址后标记已加载
  if (rawHref && !rawHref.includes('/cdn-cgi/content')) { /* use atob / #main_link */ }
  item.isDetailsLoaded = Boolean(item.url);
  ```
- **AI_Guidance:**
  - **ALWAYS:** 在 `PoolManager` / `TikTokMode` 中将空 `resolved.url` 与 `<video>` `onerror` 同等处理，绝不让用户停留在无错误提示的静态封面。
  - **ALWAYS:** 为带 `loading` / `Loading...` 占位值的异步字段显式判定哨兵并替换，并按 `(siteKey, lookupId)` 对并发详情请求去重。
  - **NEVER:** 在任何适配器选择器中使用 `a[href*="cdn-cgi/content"]`（这是 Cloudflare bot tarpit 蜜罐链接，而非媒体源）。
