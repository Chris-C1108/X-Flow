---
name: multi-tab-lease-statemachine
description: 现代 Web 与油猴脚本多标签页并发环境下的跨标签租约状态机、活跃播放自治豁免、零轮询有声租约与离散重入网关设计最佳实践。
---

# 多标签并发跨标签租约状态机规范 (Multi-Tab Lease State Machine)

在多标签页并发打开多个视频站页面时，跨标签状态同步（收藏、已下载、默认静音防打扰）与单标签沉浸播放之间需要清晰的状态机边界。

---

## 1. 数据列表同步 vs 媒体播放自治

1. **数据状态实时响应（`ReactiveStore`）**：
   - 收藏夹、点赞、已下载标记等幂等业务数据适合通过 `GM_addValueChangeListener`（`src/engine/ReactiveStore.ts`）进行跨标签实时订阅刷新；
   - 写操作必须走双写镜像（`GM_setValue` + `localStorage`），删操作必须对称双删防复活。
2. **活跃播放自治权（Active Playback Exemption）**：
   - **FORBIDDEN**：使用 `BroadcastChannel` 或 `storage` 事件向其他正在前台有声播放的标签页强制广播静音或暂停；
   - **FORBIDDEN**：使用 `setInterval` 定时器轮询写入活跃心跳（阻止移动端 CPU 休眠、严重耗电）。

---

## 2. 零轮询有声租约与离散重入网关 (Audible Lease Pattern)

若需实现“默认静音 + 5 分钟有声租约跨标签防爆音”：

1. **纯事件驱动落盘**：仅在播放 (`play`)、暂停 (`pause`)、切后台 (`visibilitychange: hidden`) 与页面卸载 (`pagehide`) 离散断点记录 `lastUnmutedTime`（静音离开时置 `0`）；
2. **三道离散重入网关惰性结算**：仅在 `visibilitychange: visible`、播放器重开、冷启动三处调用纯函数判定引擎 `checkShouldDefaultMute(settings, localAudibleTime)`；
3. **双时间戳因果覆盖**：同时记录 `lastUnmutedTime` 与 `lastExplicitMuteTime`，若外部标签页发出了更晚的主动静音意图（`lastExplicitMuteTime > lastUnmutedTime` 或 `> localAudibleTime`），重入时自动恢复静音防打扰。

---

## 3. 成对避坑禁令

- `FORBIDDEN`: 用 `setInterval` 心跳刷新存储状态 -> `USE`: 离散生命周期事件断点落盘。
- `FORBIDDEN`: 跨标签强行掐断正在前台播放的音频 -> `USE`: 活跃播放自治豁免 + 离散重入网关惰性结算。
- `FORBIDDEN`: 单一布尔值表示多标签静音状态 -> `USE`: 双时间戳账本（`lastUnmutedTime` + `lastExplicitMuteTime`）判定后发意图。
