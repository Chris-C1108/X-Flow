---
name: modern-css-governance
description: Shadow DOM 与高对抗宿主隔离环境下的原生现代 CSS 架构、!important 收敛、全宽盒模型闭合、Z-Index 标尺与动静分离规范。
---

# 现代 CSS 架构与样式治理规范 (Modern CSS Governance)

在第三方宿主环境及油猴脚本开发中，样式失控是导致 UI 穿透、横向晃动与产物体积膨胀的主要根源。

---

## 1. 核心技术红线与禁令

### 1.1 严禁引入 Tailwind CSS 等外部原子化框架
- 原子类（`.flex`, `.text-sm`）打包进 Userscript 会膨胀体积并在 Light DOM 引发不可控冲突；
- 坚持 100% 原生现代 CSS + CSS 自定义属性（Design Tokens，如 `--bg-base`, `--theme-accent`, `--ease-out`）。

### 1.2 严格收敛 `!important` 与内联样式
- Shadow DOM 组件内部拥有天然物理隔离，严禁内部组件滥用 `!important`；
- Light DOM 样式应逐步收敛 `!important`（仅保留全局显示隐藏状态类或必须压制宿主行内样式的节点），并受 `compliance-lint.mjs` 棘轮门禁约束（只减不增）；
- 禁止在新增 JS/TS 模板字符串中堆积 `style="..."` 行内样式，全部抽离为语义化 CSS 类。

### 1.3 统一 Z-Index 标尺系统
- 消灭无序魔法数字（如随手写 `9999` / `999999`），统一阶梯标尺（10~60 级）：
  - `--z-base: 10`（主容器 / 视频舞台）
  - `--z-controls: 20`（控制栏 / 操作悬浮条）
  - `--z-sidebar: 30`（侧边栏 / 展开抽屉）
  - `--z-popover: 40`（下拉菜单 / 气泡提示）
  - `--z-modal: 50`（确认框 / 全屏播放器）
  - `--z-toast: 60`（顶部网络 Banner / 全局提示）

### 1.4 选择器嵌套深度 <= 3 层
- 保持选择器扁平轻量，降低移动端滚动样式重计算开销。

---

## 2. 盒模型闭合与纵向滚动约束

### 2.1 全宽盒模型强制闭合
- 凡声明 `width: 100%` 且含 `padding` 或 `border` 的容器，必须显式声明 `box-sizing: border-box; max-width: 100%;`，杜绝 `100% + padding*2` 撑爆视口引发左右晃动。

### 2.2 纵向滚动容器手势防横移
```css
.scroll-panel {
    touch-action: pan-y;
    overflow-x: hidden;
    overscroll-behavior-x: none;
}
```

---

## 3. JS 样式动静分离契约

- **禁止伪动态**：严禁在 JS 中用 `el.style.cssText = 'display:flex;...'` 控制静态状态或隐藏显示，改用 `.is-active` / `.is-hidden` / `.show` 状态类切换；
- **允许真动态**：仅连续物理计算（手势拖拽 `transform: translate3d(x, y, 0)`、进度条 `scaleX(...)`、动态 CSS 变量 `--keyboard-height`）允许写行内样式，手势释放吸附后应清理临时内联定位。

---

## 4. Flexbox 折叠列表自适应收缩 (Hugs Content)

- 折叠/展开分区严禁盲目使用 `flex: 1` 强抢剩余空间导致短内容底部出现数百像素死留白；
- 应当声明 `flex: 0 1 auto; max-height: 100%;`，使内容少时紧贴内容（Hugs Content），内容多时在内部 `overflow-y: auto` 滚动。

---

## 5. Shadow Host 与 Light DOM 共存铁律

- 若 Light DOM 存在 `body > :not(...) { display: none !important; }` 全局源站清场规则，所有挂载在 `document.body` 的 Custom Element Shadow Host（如 `xflow-confirm-dialog`）必须显式加入 `:not(...)` 豁免名单，防止整棵 Shadow 树被 Light DOM `!important` 物理隐藏。
