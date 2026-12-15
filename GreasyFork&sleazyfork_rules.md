# GreasyFork & SleazyFork 脚本合规开发与发布准则

> 本准则基于 [SleazyFork Code Rules](https://sleazyfork.org/zh-CN/help/code-rules) 与 [GreasyFork Code Rules](https://greasyfork.org/zh-CN/help/code-rules) 制定，是 X-Flow 项目在功能设计、代码构建与版本分发时必须遵守的最高合规标准。

---

## 1. 核心合规红线 (Top Red Lines)

1. **绝对禁止隐瞒负面功能 (Zero Undisclosed Antifeatures)**
   - 任何未向用户披露的行为追踪、分析遥测（Telemetry）、设备指纹采集、后台统计回传或广告植入均属于平台禁止的负面功能。
   - **红线要求**：X-Flow 执行 **100% 纯本地运行原则**（配置与收藏仅存本地 `GM_*` / `localStorage`），严禁任何网络遥测与第三方分析回传（已彻底下线 `telemetry.x-flow.ccwu.cc` 等一切遥测端点并由 `compliance-lint.mjs` 扫描阻断）。
2. **绝对禁止代码混淆与压缩 (No Obfuscation / No Minification)**
   - 分发产物必须保持完全透明与人类可审计。
   - 严禁引入 `rollup-plugin-obfuscator`、`javascript-obfuscator`、`eval(function(p,a,c,k...))` 或 `_0x...` 标识符重命名。
   - `vite.config.ts` 构建配置永久保持 `minify: false`，ES 编译目标锁定现代浏览器（`es2020`），避免降级注入冗余垫片。
3. **单文件体积预算**
   - 平台硬性上限为 **2.0 MB**；X-Flow 通过 `compliance-lint.mjs` 实施 `1.8 MB` 硬阻断与 `500 KiB` 告警线。

---

## 2. 元信息与依赖规范

- **唯一主键不可变**：`@namespace` 永久锁定为 `xflow.loadingi.local`，与 `@name` 配合维持脚本升级链路（SleazyFork 脚本 ID: `562631`）。
- **分支语义更新直链**：`@downloadURL` 与 `@updateURL` 必须根据版本号语义绑定 `raw.githubusercontent.com` 直链（正式版 `master` / 测试版 `dev`），严禁使用 `jsdelivr` 分支缓存或 GitHub HTML `blob/` 路径。
- **最小化网络与匹配声明**：`@match` 必须同时覆盖根域名与泛子域名（`*://host/*` 与 `*://*.host/*`）；`@connect` 仅保留实际适配与视频 CDN 所需域名；严禁运行时从外部动态拉取核心逻辑执行。
- **版本同步**：`package.json` 与 `src/runtime/version.ts`（及 `README.md` 徽章）必须由 `npm run bump` 原子同步，严禁无实质变更刷榜更新。

---

## 3. 危机公关与违规处置 SOP

1. **代码先行**：收到平台举报或合规问询时，严禁未改代码先辩解；
2. **先修复并上线**：本地彻底清除涉事代码，通过 `npm run ci:check` 全项门禁并推送至 GitHub 触发平台更新；
3. **客观事实回复**：以英文客观说明“整改内容、修复版本号、对应 Commit”，申请关闭举报；
4. **严禁二次重传**：若脚本被下架，严禁以新脚本重新上传，必须通过既有申诉通道申请恢复。
