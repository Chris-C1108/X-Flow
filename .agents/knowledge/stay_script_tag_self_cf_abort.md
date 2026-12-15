# Stay `<script>` 标签注入触发 Cloudflare 自检误杀根治

- **Subject:** iOS Safari Stay App（或 Userscripts / page-mode 注入器）以 `<script>` 标签形式将未混淆脚本文本注入页面后，`documentElement.innerHTML` 扫描导致 X-Flow 自检测为 Cloudflare 验证页并中止接管。
- **Env:** iOS Safari + Stay App (`@inject-into auto` / page mode) + Vite 5 unminified userscript (`minify: false`)
- **Runtime Scope:** `【TM-ONLY】`
- **Issue:**
  1. 自 `v6.3.4` 严格遵循 GreasyFork/SleazyFork 无混淆规范移除 `rollup-plugin-obfuscator` 后，构建产物中直接保留明文字符串 `"_cf_chl_opt"`、`"cf-challenge"` 与 `"challenge-form"`；
  2. Stay App 在 iOS Safari 探测到脚本访问非白名单 `window.*` 属性时，会回退以 `<script>...</script>` 节点将整份 `.user.js` 源码注入到宿主 `<head>` 或 `<html>`；
  3. 此时 `document.documentElement.innerHTML` 包含脚本自身源码，导致 `vite.config.ts` (`earlyBootstrapBanner`) 与 `src/main.ts` 中的 `html.indexOf('_cf_chl_opt') !== -1` 100% 命中自杀，抛出 `Error: X-Flow: Aborted due to Cloudflare challenge`，页面保持宿主原貌且完全无法载入 X-Flow；
  4. 同步隐患：移动端 `_writeCleanInnerHtml()` 在检查 `documentElement` 之前调用 `window.stop()`；`vite.config.ts` 未锁 `target: 'es2020'` 且缺少 `@inject-into auto`、`GM.xmlHttpRequest` / `GM.openInTab` / `GM.setClipboard` / `GM_addStyle` 兼容声明；`userscriptAdapter.ts` 未对 Stay 同源 `fetch` 做接收者绑定与 JSON 字符串响应兜底。
- **Solution:**
  1. 彻底废除 `document.documentElement.innerHTML` 字符串匹配 Cloudflare 逻辑，改为检测运行时全局标记 `(window as any)._cf_chl_opt`、规范 `document.title` 与真实 Cloudflare 结构化 DOM 选择器（`#challenge-form`, `#cf-challenge-running`, `#turnstile-wrapper`, `script[src*="/cdn-cgi/challenge-platform/"]` 等）；
  2. `_writeCleanInnerHtml()` 先确认 `document.documentElement` 存在再按需执行 `window.stop()`，移动端缺失 `documentElement` 时增加有限周期轮询兜底；
  3. 对齐 `Miss_Player` 的 iOS Safari / Stay 工程基线：锁定 `es2020` 输出、`@inject-into auto`、兼容 `GM.*` / `GM_*` 双协议与 `window.fetch.bind(window)`、`index.css` 去除阻塞 `@import` 字体并补齐 `vw/vh` 与 Hex 回退。
- **Action_Steps:**
  ```ts
  // ❌ BAD — 扫描 documentElement.innerHTML，page 模式注入的 <script> 会匹配自身源码字符串
  const html = document.documentElement ? document.documentElement.innerHTML : '';
  const isCf = html.indexOf('_cf_chl_opt') !== -1 ||
    (html.indexOf('cf-challenge') !== -1 && html.indexOf('challenge-form') !== -1);

  // ✅ GOOD — 仅检查运行时全局变量、页面标题与结构化 Cloudflare DOM 元素，完全免疫脚本文本污染
  const CF_SELECTOR = '#challenge-form,#cf-challenge-running,#challenge-running,#challenge-stage,#turnstile-wrapper,.cf-browser-verification,input[name="cf_chl_tk"],form[action*="__cf_chl_"],script[src*="/cdn-cgi/challenge-platform/"],script[src*="challenges.cloudflare.com/turnstile"]';
  const title = String(document.title || '').trim();
  const isCf = Boolean(
    (window as any)._cf_chl_opt ||
    title === 'Just a moment...' ||
    title === '请稍候...' ||
    title === 'Attention Required! | Cloudflare' ||
    title === 'Checking your browser...' ||
    (typeof document.querySelector === 'function' && document.querySelector(CF_SELECTOR))
  );
  ```
- **AI_Guidance:**
  - **ALWAYS:** 在 Userscript 中探测宿主页面特征（Cloudflare、框架、广告等）时，使用 `document.querySelector(...)` 检测 DOM 结构或读取运行时 JS 全局变量，并使用真实真机/WebKit `<script>` 标签注入场景回归验证。
  - **ALWAYS:** 在调用 `window.stop()` 或替换 `documentElement.innerHTML` 前确认 `document.documentElement` 非空。
  - **NEVER:** 对 `document.documentElement.innerHTML`、`document.head.innerHTML` 或 `body.innerHTML` 做子串 `indexOf` / 正则扫描来判断页面状态——明文 `<script>` 注入、注释或 JSON 文本都会造成自我命中自杀。
