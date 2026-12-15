# X-Flow Agent 油猴 SPA 工程化工作流与避坑指南

> 本文档提炼自同源项目 **Miss Player** 历经百余个迭代周期沉淀的工程体系，并结合 **X-Flow** 在高对抗 React/Next.js SPA 宿主中的实战特性进行本地化落地。

---

## 一、Agent 宪法治理与 AGENTS.md 24KB 红线

1. **AGENTS.md 24,000 字节截断陷阱**：
   - Antigravity Desktop v2.34–v2.36 / CLI v1.5.x 会将超过 `24,000 B` 的 `AGENTS.md` 静默截断尾部（Miss Player 曾因 `AGENTS.md` 膨胀至 `64.8 KB` 丢失尾部 `41.4 KB` 规范）。
   - **治理原则**：`AGENTS.md` 只保留高信噪比系统宪法、目录路由与索引表，体积严格压在 **`<= 20,000 B`**（由 `compliance-lint.mjs` 强制门禁 `<= 22,000 B`）；详细剧本、长篇案例与标准 SOP 下沉至 `docs/`、`.agents/knowledge/` 与 `.agents/skills/`。
2. **动态一致性对齐**：
   - 当用户新需求与 `AGENTS.md` 既有架构、权限或合规红线冲突时，Agent 必须先主动指出差异并确认，完成后同步回写文档，杜绝“代码演进、文档滞后”。

---

## 二、SemVer 2.0.0 单调递增与双轨发版工作流

### 1. 历史踩坑：预发布版与正式版优先级倒退 (Priority Inversion)
- **错误做法**：发布 `6.3.4` 后，继续推送 `6.3.4-beta.001`。
- **SemVer 2.0.0 事实**：同核心版本下，正式版优先级严格高于预发布版（`6.3.4 > 6.3.4-beta.001`）。这会导致已装正式版的客户端永远检查不到更新，刚装测试版的客户端反而收到“升级回旧正式版”的荒谬提示。
- **工业级方案 A 标准**：
  - 正式版 `A.B.C`（如 `6.3.4`）之后的测试版，必须以 **`A.B.(C+1)-beta.001`**（如 `6.3.5-beta.001`）为起点；
  - 日常迭代执行 `npm run bump` 自增三位补零序号（`-beta.001 -> -beta.002`）；
  - 正式发版执行 `npm run bump:release` 剥离后缀转正为 `6.3.5`；
  - 严禁使用 `split('-')[0]` 粗暴比较版本，必须使用三段核心 + 数值/ASCII 逐段比较的严格 SemVer 引擎；`scripts/bump-version.mjs` 内置防倒退卫兵（`target <= current` 直接阻断退出）。

### 2. 编译期分支语义决议 vs Git 当前分支（幽灵失更与通道串流）
- **错误做法**：在 `vite.config.ts` 中用 `execSync('git rev-parse --abbrev-ref HEAD')` 决定 `@downloadURL` / `@updateURL` 分支。如果在 `dev` 分支转正正式版并原子推送 `dev:master`，产物里仍会残留 `.../dev/...` 链接，导致正式用户串流到测试通道。
- **正确做法**：**以版本号语义唯一决定通道**——`pkg.version.includes('-') ? 'dev' : 'master'`（支持 `BUILD_TARGET_BRANCH` 环境变量显式覆盖），并由 `compliance-lint.mjs` 双向核验 `.user.js` 与 `.meta.js` 一致性。
- **缓存穿透禁令**：严禁将 `cdn.jsdelivr.net` 针对分支的引用用作 `@updateURL`（12–24 小时强缓存导致真机测试失更），必须使用 `raw.githubusercontent.com` 直链，且禁止 GitHub Web 网页 `blob/` 或 `tree/` 路径。

### 3. 双分支发版 7 步 SOP（建议初始化 `dev` 后启用）
1. 在 `dev` 常驻开发分支执行 `npm run bump:release`（剥离 `-beta.xxx` 转正）；
2. 执行 `npm run ci:check` 确认 6 阶段质量与合规门禁 100% 通过并输出最新 `dist/userscript/`；
3. 提交发版变更：`git add . && git commit -m "chore(release): vX.Y.Z"`；
4. **原子镜像直推正式分支（不切换本地分支）**：`git push origin dev:master`；
5. 创建 Tag：`git tag -a vX.Y.Z -m "Release vX.Y.Z" && git push origin vX.Y.Z`（触发 `.github/workflows/release.yml` 自动挂载 `.user.js` 与 `.meta.js`）；
6. 执行 `npm run bump` 开启下一代测试版 `vX.Y.(Z+1)-beta.001`；
7. 执行 `npm run ci:check` 后提交并推送 `dev`：`git push origin dev`。

---

## 三、自动化 CI 与 7 重静态门禁 (`npm run ci:check`)

| 阶段 | 执行内容 | 阻断问题 |
| :--- | :--- | :--- |
| 1 | 版本一致性检查 | `package.json` 与 `src/runtime/version.ts` 脱节 |
| 2 | `tsc --noEmit` 类型检查 | 类似 Phase 3 `this.updateActionButtons()` 未定义方法的运行时崩溃 |
| 3 | `vite build` + `strip-comments.mjs` | 产物缺失、`.meta.js` 缺失、ASI `"use strict"(function` 缺分号 |
| 4 | `compliance-lint.mjs` (7 Gates) | 超 1.8MB、遥测黑名单、残留混淆依赖、`@downloadURL` 错配、`!important`/内联样式棘轮超标、旁路剪贴板调用、`AGENTS.md` > 22KB |
| 5 | `tests/run-all.mjs` (esbuild 转译) | 兼容 Node 20 CI 与 Node 26 本地的 SemVer / 双写存储 / 剪贴板测试 |
| 6 | `vm.runInContext` 沙箱烟雾测试 | iframe 守卫、Cloudflare 验证页跳过、顶层冷启动异常 |

---

## 四、油猴 SPA 实战核心避坑矩阵 (`FORBIDDEN -> USE`)

1. **Shadow Host 被宿主全局隐藏规则误杀（Phase 4 实测修复）**：
   - `FORBIDDEN`: 在 Light DOM 中写 `body > :not(#xflow-app-root) { display: none !important; }` 却漏掉 Shadow Host 自定义元素（Light DOM `!important` 优先级高于 Shadow `:host`）。
   - `USE`: 在豁免列表显式加入 `:not(xflow-confirm-dialog)`，并在 `compliance-lint.mjs` 设静态守卫。
2. **Shadow DOM 事件重定向与 Top-Layer 遮挡**：
   - `FORBIDDEN`: 外部容器/文档监听使用 `e.target.closest(...)` 或将弹窗盲目挂到 `document.body`。
   - `USE`: 使用 `e.composedPath()` 穿透边界；优先探测并挂载到活跃 `<dialog open>` 内以继承浏览器 Top Layer。
3. **iOS Safari / Stay 剪贴板静默失败**：
   - `FORBIDDEN`: 在业务代码散落 `navigator.clipboard.writeText(...)`（非 HTTPS、异步后丢失 User Activation 或 Stay 沙箱直接失败）。
   - `USE`: 全项目统一收口至 `src/utils/Clipboard.ts` `copyToClipboard()`（`ClipboardItem` Promise 保活 + `readonly` `16px` `Range` `execCommand('copy')` + `GM_setClipboard`），由 CI 门禁 `[6/7]` 强制校验。
4. **浮层穿透与事件黑洞**：
   - `FORBIDDEN`: 用 `pointerdown` / `touchstart` capture 做外部点击关闭（300ms 后松手 `click` 穿透点中底层视频）。
   - `USE`: 外部关闭仅用 `click`；浮层覆盖层阻断 `touch*/pointerdown/wheel` 冒泡（`ConfirmModalElement.ts`）。
5. **单通道 `GM_setValue` 脆弱性与删键复活**：
   - `FORBIDDEN`: 只读 `GM_getValue`，或在删除函数中写 `if (hasGM) { GM_deleteValue(k); return; }` 遗漏 `localStorage` 灾备导致删键复活。
   - `USE`: `ReactiveStore` 执行 `GM_setValue` + `localStorage` 镜像双写、`get()` 穿透自愈回写、以及绝不提前 `return` 的对称双删 `remove()`。
6. **跨标签同步与多标签音频冲突**：
   - `FORBIDDEN`: 用 `setInterval` 轮询刷存储（耗电阻止移动 CPU 休眠）或 `BroadcastChannel` 强行打断正在前台播放的标签页。
   - `USE`: 使用 `GM_addValueChangeListener`（`ReactiveStore`）同步收藏/点赞数据；跨标签音频静音策略遵守“活跃播放豁免 + 离散重入网关 + 双时间戳覆盖”（详见 `.agents/skills/multi-tab-lease-statemachine/SKILL.md`）。
7. **移动 WebKit SPA `document.open()` 接管踩坑**：
   - `FORBIDDEN`: 在移动端直接调用 `document.open()` 导致 URL 坍塌为 `about:blank`；或在模块顶层引入重型同步链阻塞 `document-start` 首屏接管。
   - `USE`: 桌面走 `document.open()` + CSP `<meta>` 核平第三方脚本；移动端走 `window.stop()` + `innerHTML` 清洗 + 提前冻结 `__XFLOW_ORIGIN__` + `#xflow-app-root` 自愈恢复。

---

## 五、会话交接与知识沉淀闭环

每次完成重要重构、修复疑难 BUG 或里程碑收尾时，必须同步落地：
1. `.agents/knowledge/<snake_case>.md` + 注册 `AGENTS.md` Experience Index（记录真实现象、`// ✅ GOOD` / `// ❌ BAD` 与 AI 边界）；
2. `docs/handoff/yyyy-mm-dd-hhmmss-handoff.md` 与 `*-lesson.md`；
3. 倒序追加一行至 `docs/handoff/handoff-readme.md` 总账；
4. 若提炼出跨项目通用模式，同步更新 `.agents/skills/*/SKILL.md`。
