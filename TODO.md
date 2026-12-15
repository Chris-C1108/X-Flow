# X-Flow 现代油猴工程化升级看板 (TODO.md)

基于工程五维诊断建立全流程自动化改进任务看板。**后续维护 Agent 执行细节、技术债快照与验收标准请优先查阅根目录 [改造计划.md](改造计划.md)**。

---

## 📊 总体进度仪表板

| 阶段 | 任务主题 | 状态 | 核心产出 |
| :--- | :--- | :---: | :--- |
| **Phase 1** | 构建底座加固与合规静态门禁 | ✅ 完成 | 消除循环动态引用、严格模式分号加固、`compliance-lint.mjs`、`npm run ci:check` |
| **Phase 2** | CI/CD 自动化与安全隔离发版 | ✅ 完成 | `.github/workflows/ci.yml` (PR/Push质检)、`.github/workflows/release.yml` (Tag发版) |
| **Phase 3** | 跨标签页响应式状态机 (ReactiveStore) | ✅ 完成 | `ReactiveStore.ts`、`GM_addValueChangeListener` 收藏/点赞多标签热同步 |
| **Phase 4** | 独立组件 Shadow DOM 微前端隔离 | ✅ 完成 | Custom Element (`<xflow-confirm-dialog>`)、`adoptedStyleSheets` 强隔离 |
| **Phase 5** | Agent 工程化闭环、SemVer、7重门禁与运行时加固 | ✅ 完成 | 修复确认框隐藏回归、统一 `Clipboard.ts`、双写自愈存储、`bump-version.mjs`、`ci-test.mjs`、4 项 SPA Skills 与 `<20KB AGENTS.md` |
| **Phase 6** | 仓库 EOL/双分支收尾与 CSS/TS 渐进严控 | ⬜ 待开始 | 清理 CRLF 噪音、初始化 `dev` 分支、`strictNullChecks`/`noImplicitAny` 全量收紧、`player.css` 拆分减 `!important` |

---

## Phase 1: 构建底座加固与合规静态门禁

- [x] **1.1 模块引用异味消除**：将 `TikTokMode.ts` 内针对 `Dom.ts` 的动态引用 (`await import`) 改为模块级静态引用，消除 Vite 动态分包告警。
- [x] **1.2 严格模式与分号防线加固**：检查 `vite.config.ts` 与 bundle 产物，确保 IIFE 入口与严格模式之间有明确分号隔断，避免 ASI 灾难。
- [x] **1.3 静态合规审查门禁脚本**：编写 `scripts/compliance-lint.mjs`，覆盖：
  - 产物体积硬预算检查（阻断 > 1.8 MB，警告 > 500 kB）
  - 外部黑名单域名扫描（零遥测、零外部追踪）
  - 元数据完整性审计（版本号、namespace `xflow.loadingi.local`、根域名与泛域名匹配）
  - 代码语法健康与未压缩透明性校验
- [x] **1.4 NPM 脚本集成**：在 `package.json` 注入 `npm run lint:compliance` 与 `npm run ci:check`。
- [x] **Phase 1 验收**：`npm run build && npm run lint:compliance` 无报错零告警通过 (构建 1.4s，体积 304 KiB)。

---

## Phase 2: CI/CD 自动化与安全隔离发版

- [x] **2.1 CI 质检流水线**：配置 `.github/workflows/ci.yml`，在 Pull Request 与日常 Push 时自动运行依赖安装、生产构建与合规门禁，并暂存 Artifacts。
- [x] **2.2 Tag 隔离安全发版流水线**：配置 `.github/workflows/release.yml`，仅在推送正式 `v*` 语义化标签时触发 GitHub Release 资产生成。
- [x] **Phase 2 验收**：CI 与 Release 动作全套就绪，隔离规则严密。

---

## Phase 3: 跨标签页响应式状态机 (ReactiveStore)

- [x] **3.1 响应式存储核心**：编写 `src/engine/ReactiveStore.ts`，利用 `GM_addValueChangeListener` 监听外部标签页存储变更，并在非受信沙箱环境具备平滑降级能力。
- [x] **3.2 Storage.ts 响应式接入**：重构 `saveGM` / `loadGM`，暴露 `subscribeStorage(key, callback)`，支持订阅收藏夹 (`xflow_bookmarks_v2`)、点赞 (`xflow_likes_v1`) 与已下载列表 (`xflow_downloaded_v1`)。
- [x] **3.3 界面联动响应**：在 `Layout.ts` 与 `TikTokMode.ts` 中注册监听器，远端变更时自动更新本页面点赞高亮与收藏网格视图。
- [x] **Phase 3 验收**：`grant` 完整声明，类型安全，代码全量构建无报错。

---

## Phase 4: 独立组件 Shadow DOM 微前端隔离

- [x] **4.1 对话框 Custom Element 封装**：创建 `src/ui/components/ConfirmModalElement.ts`，基于 `customElements.define('xflow-confirm-dialog')` 与 Shadow DOM。
- [x] **4.2 adoptedStyleSheets 样式隔离**：将确认弹窗的 CSS 抽离为原生样式表注入 Shadow Root，零盒模型占用、零全局样式污染。
- [x] **4.3 重构 Dom.ts showConfirmModal**：适配新 Shadow DOM 组件，保持上层调用 API 100% 向后兼容。
- [x] **Phase 4 验收**：生产构建 304.75 KiB，门禁审查全绿通过，Shadow Root 完全封装着弹窗视觉与动效。

---

## Phase 5: Agent 工程化闭环、SemVer 版本管线、7 重 CI 门禁与运行时加固

- [x] **5.1 依赖与类型基座**：删除无用 `src/styles/tailwind.css` 与违规依赖 `rollup-plugin-obfuscator`，新增 `acorn`、`tsconfig.json`、`src/runtime/version.ts`（同步修复 `TikTokMode.ts` `updateActionButtons()` 未定义隐患及 `SiteAdapter.ts` `'duration'` 类型）。
- [x] **5.2 构建与更新元数据升级**：升级 `vite.config.ts` 按版本号语义自动绑定 `master`/`dev` `@downloadURL` / `@updateURL`，伴生输出 `dist/userscript/x-flow.meta.js`，加装严格模式 ASI 分号防线。
- [x] **5.3 运行时稳定性加固**：修复 `player.css` 漏豁免 `xflow-confirm-dialog` 导致的确认框隐身回归并加装 Top-Layer + Event Blackhole；新增 `src/utils/Clipboard.ts` 统一剪贴板入口；升级 `ReactiveStore.ts` 镜像双写、穿透自愈与对称双删。
- [x] **5.4 自动化版本、7 重合规门禁与 CI/单测**：新增 `scripts/bump-version.mjs`（SemVer 2.0.0 方案 A + 防倒退卫兵）、升级 `scripts/compliance-lint.mjs`（7 Gates）、新增 `scripts/ci-test.mjs` 与 `tests/*.test.mjs`（Node 20/26 兼容 + VM 沙箱烟雾测试），同步升级 `.github/workflows/`。
- [x] **5.5 宪法、文档与技能沉淀**：新增 `GreasyFork&sleazyfork_rules.md`、`docs/workflow-and-lessons.md`、`docs/handoff/`、4 项 SPA Skills、更新 `.agents/knowledge/` 并重写精简 `<20KB` `AGENTS.md`。

---

## Phase 6: 仓库 EOL / 双分支收尾与渐进严控 (Backlog)

- [ ] **6.1 Git 环境整理与双轨分支初始化**：清理 Windows 复制残留 CRLF、合入 Phase 1–5 改动并创建远程 `dev` 分支启用 `dev` -> `dev:master` 双轨发版。
- [ ] **6.2 TypeScript 全量严格收紧**：修复历史适配器与 `CacheManager.ts` / `userscriptAdapter.ts` 的 `noImplicitAny` 与 `strictNullChecks`，移除 `tsconfig.json` 中的两项宽松覆写。
- [ ] **6.3 CSS 模块化与内联样式清零**：将 `src/styles/player.css` 按 Tokens/Core/Components/Responsive 拆层，持续压低 `!important`（基线 `135`）与模板内联 `style=""`（基线 `41`）。
