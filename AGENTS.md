# X-Flow — AGENTS.md

> 本文档是 **X-Flow (`Twitter排行榜：TikTok版`, SleazyFork `562631`)** 的系统宪法与上下文路由中枢。严格压控在 **20 KB 以内**（CI 硬上限 22 KB，防 24 KB 静默截断）。后续迭代总纲见 [改造计划.md](改造计划.md)，详述工程剧本见 [docs/workflow-and-lessons.md](docs/workflow-and-lessons.md) 与 [GreasyFork&sleazyfork_rules.md](GreasyFork&sleazyfork_rules.md)。

## 🧭 功能演进与动态对齐准则
1. **不一致性检测**：若用户需求涉及架构、存储、合规或发版流程变更且与本文档冲突，Agent 必须先主动指出差异并确认，完成后同步更新 `AGENTS.md` 与 [TODO.md](TODO.md)。
2. **上下文路由**：重构或排错前先查阅 [docs/handoff/handoff-readme.md](docs/handoff/handoff-readme.md) 与下方 **Experience Index**；通用技术规范见 `.agents/skills/`（`userscript-spa-integration`、`modern-css-governance`、`gesture-event-blackhole`、`multi-tab-lease-statemachine`）。

---

## 🚨 核心红线：Userscript 元信息、SemVer 与发版闭环

1. **主键永久不可变**：`@namespace` 固定为 `xflow.loadingi.local`，`@name` 与多语言名称严禁漂移，否则破坏脚本管理器升级链。
2. **SemVer 2.0.0 单调递增（方案 A 标准）**：
   - 正式版格式 `MAJOR.MINOR.PATCH`（当前 `6.3.4`）；测试版格式 `MAJOR.MINOR.PATCH-beta.XXX`（如 `6.3.5-beta.001`）。
   - **FORBIDDEN**：在已发布 `A.B.C` 后再发布 `A.B.C-beta.001`（SemVer 判定 `6.3.4 > 6.3.4-beta.001` 导致失更）；严禁使用 `split('-')[0]` 截断比对版本。
   - **USE**：统一执行 `npm run bump`（测试自增）、`npm run bump:release`（转正去后缀）或 `npm run bump -- <ver>`，内置防倒退卫兵并原子同步 `package.json`、`src/runtime/version.ts`、`README.md`。
3. **版本号语义绑定更新直链**：
   - `vite.config.ts` 按 `pkg.version.includes('-') ? 'dev' : 'master'` 自动绑定 `@downloadURL` 与 `@updateURL` 至 `raw.githubusercontent.com/Chris-C1108/X-Flow/<branch>/dist/userscript/x-flow.(user|meta).js`，并伴生输出 `x-flow.meta.js`。
   - **FORBIDDEN**：使用 `git rev-parse` 决定分支、使用 `cdn.jsdelivr.net` 分支强缓存，或使用 GitHub `blob/`/`tree/` 网页链接。
4. **双轨发版 7 步 SOP（建议在初始化 `dev` 分支后执行，绝不切换本地开发分支）**：
   1. `npm run bump:release`（剥离预发布后缀转正）
   2. `npm run ci:check`（全项门禁 + 构建产物）
   3. `git add . && git commit -m "chore(release): vX.Y.Z"`
   4. `git push origin dev:master`（原子镜像直推正式分支）
   5. `git tag -a vX.Y.Z -m "Release vX.Y.Z" && git push origin vX.Y.Z`（触发 `release.yml`）
   6. `npm run bump`（开启 `vX.Y.(Z+1)-beta.001`）
   7. `npm run ci:check && git add . && git commit -m "chore(test): vX.Y.(Z+1)-beta.001" && git push origin dev`
5. **日常修复 / 功能自动提交 `dev` 分支闭环**：
   - 每完成一次修复或功能添加并通过验证后，**自动**在 `dev` 分支完成闭环：若当前预发布版本已推送过远端则先执行 `npm run bump` 自增 beta 版本号 → 运行 `npm run ci:check` 确认全项门禁通过 → `git add -A && git commit` → `git push origin dev`（仅推送 `dev`，绝不自动推送 `master` 或打正式版 Tag）。

---

## 🛡️ 平台合规、SPA/Shadow DOM、CSS 与存储红线

1. **零遥测与零混淆（绝对红线，详见 [GreasyFork&sleazyfork_rules.md](GreasyFork&sleazyfork_rules.md)）**：
   - **FORBIDDEN**：任何网络遥测、用户行为回传（`telemetry.x-flow.ccwu.cc` 已永久下线）、设备指纹、引入 `rollup-plugin-obfuscator` / `eval(p,a,c,k)` / `_0x...` 变量混淆、`minify: true`。
   - **USE**：100% 纯本地运行，`vite.config.ts` 保持 `minify: false` + 注释剥离 + Acorn AST 审查；单文件体积硬上限 1.8 MB（目标 < 500 KiB）。
2. **SPA 接管与 Shadow DOM 隔离**：
   - 宿主是动态 React/Next.js SPA，`@run-at document-start` 必须先冻结导航/定时器，桌面走 `document.open()` + CSP `<meta>`（桌面端严禁在 `document.open()` 前调用 `window.stop()`），移动端走 `window.stop()` + `innerHTML` 避开 `about:blank`。
   - 弹窗挂载优先探测 `document.querySelector('dialog[open]')` 继承 Top Layer；Light DOM `body > :not(...)` 规则必须豁免 `:not(xflow-confirm-dialog)`；Shadow DOM 外部交互判断使用 `e.composedPath()`。
   - 浮层外部点击关闭一律用 `click`（严禁 `pointerdown`/`touchstart` capture 防松手穿透），并在覆盖层阻断 `touch*/pointerdown/wheel` 冒泡。
3. **CSS 与渲染治理**：
   - 严禁引入 Tailwind CSS；保持原生现代 CSS（Tokens/Core/Components/Responsive 8 分层）+ CSS Variables（`--z-*` 标尺）；遵守 `compliance-lint.mjs` 对 `!important`（棘轮 `<= 25`）与内联 `style=""`（棘轮 `<= 6`）的只减不增限制；动画与拖拽优先 GPU `transform: translate3d()` 与 `prefers-reduced-motion`。
4. **双写存储与剪贴板单一入口**：
   - **存储**：跨域状态统一走 `src/engine/ReactiveStore.ts`（`GM_setValue` + `localStorage` `xflow_gm_bak_` 镜像双写、`get()` 穿透自愈、绝不提前 `return` 的对称双删 `remove()` 与 `GM_addValueChangeListener` 跨标签热同步）。
   - **剪贴板**：全项目复制统一调用 `src/utils/Clipboard.ts` `copyToClipboard()`，严禁在其他模块裸调 `navigator.clipboard.writeText`、`GM_setClipboard` 或 `execCommand('copy')`。

---

## 📁 目录拓扑与核心命令

```
X-Flow/
├── AGENTS.md / 改造计划.md / TODO.md / GreasyFork&sleazyfork_rules.md
├── vite.config.ts / tsconfig.json / package.json / x-flow-dev.user.js
├── .github/workflows/     # ci.yml (PR/Push), release.yml (v* Tag)
├── docs/                  # workflow-and-lessons.md, handoff/
├── scripts/               # bump-version.mjs, compliance-lint.mjs, ci-test.mjs, strip-comments.mjs
├── tests/                 # run-all.mjs + 10 suites (adapters, cache-manager, xss, i18n, semver, update...)
├── .agents/               # knowledge/ (Experience Index), skills/, todo/
└── src/
    ├── main.ts            # document-start 三层防御 + Layer 4 自愈 + xf:early-boot
    ├── api/               # ApiClient, CacheManager (sessionStorage LRU), CommentService, PoolManager, adapters/
    ├── engine/            # ReactiveStore, Storage, ProgressManager, VolumeLease (零轮询租约)
    ├── player/            # TikTokMode, PlaybackControls, CommentDrawer, AuthorPanel, VirtualList, GestureController
    ├── runtime/           # adapter, userscriptAdapter, updateChecker, version (SCRIPT_VERSION), global.d.ts
    ├── styles/            # index.css, 00_tokens, 01_core, 02_components/, 03_responsive
    ├── ui/                # Sandbox, Layout, CardPreview, FilterBar, BookmarksView, Components, ConfirmModalElement
    └── utils/             # Clipboard, Dom (openExternalTab), Format (XSS/URL净化), Logger, Perf, i18n
```

- **常用命令**：`npm run dev`（HMR 热加载）| `npm run bump` / `npm run bump:release` | `npm run typecheck` | `npm run build` | `npm run test` | `npm run lint:compliance` | **`npm run ci:check`**（提交/发版前必跑全项门禁）。

---

## 🔄 交接沉淀与 Knowledge 规范

重要重构或排错收尾后必须同步：① `.agents/knowledge/<snake_case>.md`（含 `// ✅ GOOD` / `// ❌ BAD`、`AI_Guidance` `ALWAYS/NEVER`）并注册下表；② `docs/handoff/yyyy-mm-dd-hhmmss-handoff.md` 与 `*-lesson.md`；③ 倒序追加至 `docs/handoff/handoff-readme.md`。

## 🛑 Experience Index — MANDATORY

> 写代码或排查 BUG 前先匹配下表并阅读对应文件。注意部分条目为 **❌ FAILED / ❌ FORBIDDEN** 反面教材。`【TM-ONLY】` 仅适用于 Userscript 运行时。

### 🏗️ Architecture, Sandbox & Compliance
| ID | Trigger Keywords | Verdict | Knowledge File |
|----|------------------|---------|----------------|
| 01 | head, innerHTML, css, unstyled | 【TM-ONLY】 NEVER wipe `document.head` in userscripts; preserve Monkey-injected styles | [sandbox_css_protection.md](.agents/knowledge/sandbox_css_protection.md) |
| 04 | 403, referrer, twimg, video load, NotSupportedError | 【TM-ONLY】 Use document-level `<meta referrer>` NOT element-level `referrerpolicy` for media | [video_referrer_403_fix.md](.agents/knowledge/video_referrer_403_fix.md) |
| 06 | channel, switch, baseUrl, isAnimeOnly, CORS | 【TM-ONLY】 Channel switch = flip `isAnimeOnly` query param; NEVER change `baseUrl` domain | [channel_switch_api_design.md](.agents/knowledge/channel_switch_api_design.md) |
| 07 | media query, display: none, mobile button, order | CSS base styles MUST be defined BEFORE `@media` queries to avoid cascade overriding | [css_declaration_order_cascading.md](.agents/knowledge/css_declaration_order_cascading.md) |
| 09 | blank screen, white, FOUC, error, finally | 【TM-ONLY】 Always remove FOUC hide in `finally` block or error state | [api_error_fouc_protection.md](.agents/knowledge/api_error_fouc_protection.md) |
| 10 | range, daily, all, 日榜, 总榜 | API `range=daily` is INVALID — daily = `""`; use `RANGE_MAP` in `ApiClient` | [api_range_param_mapping.md](.agents/knowledge/api_range_param_mapping.md) |
| 11 | hydration, React, error 418, white screen, FOUC, 白屏 | 【TM-ONLY】 ✅ SOLVED — Pre-emptive freeze + `document.open()` + CSP + selective error filter | [react_hydration_coexistence.md](.agents/knowledge/react_hydration_coexistence.md) |
| 12 | redirect, clickjacking, Tab-under, location.replace | 【TM-ONLY】 ✅ SOLVED — `document.open()` + CSP meta blocks JS-evading redirects | [global_clickjacking_defense.md](.agents/knowledge/global_clickjacking_defense.md) |
| 14 | carousel, loop, swipe back, jump | Clone 6-slot track (`clone-last \| r0..r3 \| clone-first`); `transitionend` instant-jump | [infinite_carousel_clone_pattern.md](.agents/knowledge/infinite_carousel_clone_pattern.md) |
| 15 | safari, long press, select, callout, bounce | `-webkit-user-select:none` + `-webkit-touch-callout:none` + `overscroll-behavior:none` | [safari_spa_behavior_suppression.md](.agents/knowledge/safari_spa_behavior_suppression.md) |
| 18 | redirect, ad, window.stop, reload loop | 【TM-ONLY】 ✅ SOLVED — `document.open()` + CSP meta in `<head>` blocks 3rd-party scripts | [anti_ad_redirect_postmortem.md](.agents/knowledge/anti_ad_redirect_postmortem.md) |
| 19 | CSP, document.open, document.write, frame-src | 【TM-ONLY】 ✅ `document.open()` + CSP meta clean document; GM API unaffected by CSP | [csp_meta_document_open_solution.md](.agents/knowledge/csp_meta_document_open_solution.md) |
| 23 | appRoot, xflow-app-root, dataset null | 【TM-ONLY】 Self-heal `#xflow-app-root` inside Sandbox before touching `.dataset` or Layout | [app_root_self_heal_after_document_write.md](.agents/knowledge/app_root_self_heal_after_document_write.md) |
| 28 | fetch, GET, credentials, Cloudflare, WAF, Turnstile | 【TM-ONLY】 Add `credentials: 'include'` and omit `body` on GET/HEAD fetch calls | [same_origin_fetch_credentials.md](.agents/knowledge/same_origin_fetch_credentials.md) |
| 30 | about:blank, mobile, document.open, null origin | 【TM-ONLY】 Mobile WebKit resets URL to `about:blank` on `document.open()`; use `innerHTML` | [mobile_about_blank_takeover_bypass.md](.agents/knowledge/mobile_about_blank_takeover_bypass.md) |
| 31 | active class, transition, modal, offsetHeight | Trigger reflow (`offsetHeight` / `rAF`) before adding active class on display-toggled nodes | [modal_active_transition_hook.md](.agents/knowledge/modal_active_transition_hook.md) |
| 32 | Shadow DOM, xflow-confirm-dialog, body > :not, modal hidden | 【TM-ONLY】 Exempt Custom Element Shadow Hosts in Light DOM `display:none !important` rules | [shadow_host_light_dom_hide_trap.md](.agents/knowledge/shadow_host_light_dom_hide_trap.md) |
| 35 | Stay, Safari, iOS, Cloudflare, _cf_chl_opt, script tag, innerHTML | 【TM-ONLY】 Detect Cloudflare via DOM selectors/runtime globals, NEVER scan `documentElement.innerHTML` (self-aborts `<script>` injections) | [stay_script_tag_self_cf_abort.md](.agents/knowledge/stay_script_tag_self_cf_abort.md) |
| 37 | prefers-reduced-motion, reduce motion, cardRise, opacity: 0, tm-author-panel, tm-comment-panel, site-switch-dropdown, transform: none | Keep `.media-card` base `opacity: 1` (`backwards`), hide closed drawers via `visibility: hidden; pointer-events: none`, and preserve `translateX(-50%)` centering under reduced motion | [reduced_motion_css_visibility_guard.md](.agents/knowledge/reduced_motion_css_visibility_guard.md) |

### 🛠️ Build, Versioning & Syntax
| ID | Trigger Keywords | Verdict | Knowledge File |
|----|------------------|---------|----------------|
| 02 | backtick, syntax error, vite | Escape backticks carefully or use standard quotes for template segments | [template_literal_syntax_safety.md](.agents/knowledge/template_literal_syntax_safety.md) |
| 13 | vite client, URL, null, safari | 【TM-ONLY】 Configure `noframes` & proxy `window.URL` for strict `baseURI` null bypass in iOS | [safari_null_base_uri_crash.md](.agents/knowledge/safari_null_base_uri_crash.md) |
| 16 | obfuscate, encrypt, rollup-plugin-obfuscator, _0x | ❌ **FORBIDDEN** (GreasyFork/SleazyFork ban) — Keep `minify: false` + AST readable audit | [build_obfuscation_tampermonkey.md](.agents/knowledge/build_obfuscation_tampermonkey.md) |
| 22 | document-start, splash missing, static import | 【TM-ONLY】 Keep bootstrap entry free of delayed heavy chain; clean `document` early | [document_start_static_import_delay.md](.agents/knowledge/document_start_static_import_delay.md) |
| 33 | SemVer, beta, release, downloadURL, updateURL, branch | 【TM-ONLY】 Plan A monotonic SemVer + version-semantic branch (`dev`/`master`), never `git` HEAD | [semver_branch_semantic_versioning.md](.agents/knowledge/semver_branch_semantic_versioning.md) |

### 📱 Player, Storage & Performance
| ID | Trigger Keywords | Verdict | Knowledge File |
|----|------------------|---------|----------------|
| 03 | virtual list, index, swipe | Use absolute modulo for node recycling; sync play state with transition delay | [virtual_list_state_sync.md](.agents/knowledge/virtual_list_state_sync.md) |
| 05 | preload, buffer, slow, twimg, black screen | Tiered preload: current=`auto`, next after 2s, prev after 4s; clear timers on navigate | [video_preload_strategy.md](.agents/knowledge/video_preload_strategy.md) |
| 08 | progress, swipe, touch, collision, region | Partition screen: bottom 15% for seeking; ignore vertical swiping there | [player_gesture_partitioning.md](.agents/knowledge/player_gesture_partitioning.md) |
| 17 | hover play, mobile, touch, preview, 450ms | Long-press 450ms delay + `touchmove` scroll-cancel + `touchend` `preventDefault` | [mobile_touch_hover_preview.md](.agents/knowledge/mobile_touch_hover_preview.md) |
| 20 | like, bookmark, GM_setValue, localStorage, dual-write | 【TM-ONLY】 Use `ReactiveStore` (`GM_setValue` + `localStorage` mirror/heal/symmetric delete) | [like_bookmark_gm_persistence.md](.agents/knowledge/like_bookmark_gm_persistence.md) |
| 21 | hero carousel, hidden video, seek slow, freeze | Only visible hero card may hold `src`/play; unload hidden hero videos before player open | [hero_video_bandwidth_priority.md](.agents/knowledge/hero_video_bandwidth_priority.md) |
| 24 | hc-card-overlay, leak, 漏光, subpixel | Hero overlay needs `inset:-1px` overscan + `isolation:isolate` + paint containment | [hero_overlay_light_leak_fix.md](.agents/knowledge/hero_overlay_light_leak_fix.md) |
| 25 | media-grid, cache key, perPage, collision | Cache key must include `category` + `perPage`; avoid Hero(3) polluting grid(50) | [cache_key_per_page_collision.md](.agents/knowledge/cache_key_per_page_collision.md) |
| 27 | twihub, cursor, detail, redirect | SvelteKit cursor pagination + lazy HTML detail parsing & redirect resolving | [twihub_api_and_details_lazy_load.md](.agents/knowledge/twihub_api_and_details_lazy_load.md) |
| 29 | referrerpolicy, video, twimg, 403, buffer | 【TM-ONLY】 NEVER set `referrerpolicy` on `<video>` tag; rely on `<meta referrer>` | [video_tag_referrer_policy.md](.agents/knowledge/video_tag_referrer_policy.md) |
| 34 | sessionStorage, LRU, CacheManager, XSS, sanitizeHttpUrl, innerHTML | Cache lists in `sessionStorage` LRU (<=20, not GM); sanitize all HTML/URL/CSS sinks | [cache_session_storage_and_xss_sanitization.md](.agents/knowledge/cache_session_storage_and_xss_sanitization.md) |
| 36 | cdn-cgi/content, honeypot, loading, cover only, twivideo, monsnode | Ignore CF `/cdn-cgi/content` honeypot; `<video>` 302 fallback + clear `loading` + no empty URL lock | [cf_honeypot_and_cover_only_guard.md](.agents/knowledge/cf_honeypot_and_cover_only_guard.md) |
| 38 | twihub, videoDeleted, 429, 503, preferGm, media-src, mobile mute, is-muted | Retry transient detail fetches, `preferGm` redirect probes + `finalUrl` guard, CSP `media-src https:`, sequential prefetch backoff, mobile 44px red muted button | [twihub_redirect_retry_and_mobile_mute.md](.agents/knowledge/twihub_redirect_retry_and_mobile_mute.md) |

### 🚀 Deployment & Pages
| ID | Trigger Keywords | Verdict | Knowledge File |
|----|------------------|---------|----------------|
| 26 | pages deploy, secret, env undefined, branch main | Pages Functions secrets only in Production; deploy with `--branch main` | [pages_functions_production_deploy.md](.agents/knowledge/pages_functions_production_deploy.md) |

---

<!-- code-review-graph MCP tools -->
## MCP Tools: code-review-graph
若当前环境挂载了 `code-review-graph` MCP，探索依赖/调用链/影响面优先使用图谱工具（`semantic_search_nodes`、`query_graph`、`get_impact_radius`、`detect_changes`、`get_review_context`、`get_affected_flows`），图谱未覆盖时再回退搜索与读文件。
