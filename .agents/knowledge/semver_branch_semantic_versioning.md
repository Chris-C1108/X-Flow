# SemVer 2.0.0 单调递增与版本号语义分支绑定

- **Subject:** 油猴脚本预发布版本优先级倒退 (`6.3.4 > 6.3.4-beta.001`) 与编译期 `@downloadURL` 分支串流
- **Env:** Vite + vite-plugin-monkey + GitHub Raw + SleazyFork
- **Runtime Scope:** 【TM-ONLY】
- **Issue:**
  1. 已存在正式版 `A.B.C` 后再推送 `A.B.C-beta.001`，依据 SemVer 2.0.0 正式版严格大于同名预发布版，导致正式版用户检测不到更新、测试版用户反向收到“升级回旧正式版”提示；
  2. `vite.config.ts` 若用 `git rev-parse --abbrev-ref HEAD` 决定 `@downloadURL` / `@updateURL` 分支，在 `dev` 分支打包转正版推往 `master` 时会把测试通道 URL 打进正式版产物。
- **Solution:**
  1. 采用 **方案 A 单调递增生命周期**：正式版 `6.3.4` 之后的测试版必须以 `6.3.5-beta.001` 起步，转正剥离后缀为 `6.3.5`；使用 `scripts/bump-version.mjs` 内置防倒退卫兵；
  2. 由版本号语义决定更新通道：`pkg.version.includes('-') ? 'dev' : 'master'`（允许 `BUILD_TARGET_BRANCH` 覆盖），并同时生成 `.user.js` 与 `.meta.js` 由 `compliance-lint.mjs` 强核验。
- **Action_Steps:**
  ```ts
  // ✅ GOOD — 版本语义决定分发分支，绝不依赖本地 git 当前分支
  const isPrerelease = String(pkg.version).includes('-');
  const targetBranch = process.env.BUILD_TARGET_BRANCH || (isPrerelease ? 'dev' : 'master');

  // ❌ BAD — 在 dev 分支执行 release 打包时会把 @updateURL 错指到 dev
  const targetBranch = execSync('git rev-parse --abbrev-ref HEAD').toString().trim();
  ```
- **AI_Guidance:**
  - **ALWAYS:** 使用 `npm run bump` / `npm run bump:release` 原子同步 `package.json`、`src/runtime/version.ts` 与 `README.md`。
  - **ALWAYS:** `@downloadURL` / `@updateURL` 使用 `raw.githubusercontent.com` 直链，严禁使用 `cdn.jsdelivr.net` 分支缓存（12–24 小时陈旧缓存）或 GitHub `blob/` 网页路径。
  - **NEVER:** 手动在单一文件改版本号，或在 `X.Y.Z` 发布后再发布 `X.Y.Z-beta.001`。
