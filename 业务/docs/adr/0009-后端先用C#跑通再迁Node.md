# 后端先用 C# 跑通，再迁到 Node

> 状态：accepted（2026-12-03）· **已执行完毕（2026-12-10，见 ADR 0010）**
> 结论一句话：**V1 保留 ASP.NET Core（Electron 壳 + C# 子进程），先把「双击就能用」的版本发出去；V2 在 12-06 之后把后端平移到 Node.js。壳不动、前端不动、接口契约不动。**

---

## 背景

体检功能（手动）已经完备，配置页五章也能跑，下一步是 Electron 分发（见 `业务/进度/剩余内容的再规划01/04.md`）。

分发形态一变，后端的语言选择就从「个人偏好」变成了「包体积问题」：

| 形态 | 包体 | 谁需要装运行时 |
|---|---|---|
| Electron + .NET self-contained | **约 180MB** | 谁都不用（都打进去了） |
| Electron + Node（Electron 自带） | **约 90MB** | 谁都不用 |

同时有两个现实约束压在时间线上：

1. **12-06 有 N2 考试**，之前不可能投入 2 天去学 Node 并重写后端；
2. 但也**不想停 4 天等考试**——Electron 壳那部分工作和 Node 完全无关，现在做一分不白花；停下来的真实成本是「回来要先读一遍自己写的文件」，比干活更贵。

C# 后端已经跑了 4 天：`CheckRunner`（起子进程）、`ReportStore`（内存 + 磁盘、runId 校验、路径穿越防护）、`HookInstaller`（合并原有 hooks、`.bak`、diff、幂等）、`Doctor`（探测 + PATH）、四个 controller + `{code,message,data}` 信封。**这套东西是能演示的资产，不是草稿。**

---

## 两条路的真实账

| | 选项 1：全用 C# 做完，再迁 | 选项 2：现在就迁到 Node |
|---|---|---|
| 到「能演示」 | **快**（0 天增量） | 慢 2–3 天 |
| 到「能投简历」 | 快，但简历是 C# 后端 | 慢 2–3 天，简历是纯 TS 全栈 |
| **迁移成本** | **高**：Agent 自动化要用 C# 写一遍、再用 Node 翻一遍 | **低**：自动化还没写，省掉整整一块 |
| 自动化的实现难度 | `Process` + 异步流 + SSE 通知 | `spawn` + stream 事件，天然更短 |
| 回归成本 | 代码越多，回归越多 | 现在只有 4 个接口，一轮 5 分钟 |
| JD 匹配 | 前端/全栈岗不加分，讲不清时还减分 | 纯 TS 全栈 + Electron，解释成本几乎为零 |

**决定性的那一条**：最想做的「Agent 自动化」，恰好是迁移里最贵、而在 Node 里最简单的一块。**先用 C# 写完再迁，等于把最贵的一块写两遍。**

---

## 决策

**分两阶段，中间不空窗。**

```
V1（现在 → 12-06）  Electron 壳 + C# 子进程，包体约 180MB，先把「双击能用」发出去
V2（12-06 之后）    后端 1:1 平移到 Node，壳与前端一行不改，包体降到约 90MB
```

V1 不是「临时方案」，它是**可回滚的基线**：V2 期间 C# 代码一行不改，随时能退回「能演示」的状态。

---

## 三条必须守的约束（否则 V2 会变贵十倍）

这三条现在就写进代码，与后端是 C# 还是 Node 无关：

**① 前端永远不知道端口和语言**
只读 `window.__API_BASE__`（preload 注入）。`request.ts:10` 改成：

```ts
baseURL: (window as any).__API_BASE__ ?? import.meta.env.VITE_API_BASE_URL ?? '/api'
```

如果图快把 `http://localhost:5000` 硬编码进某个 `axios.create`，V2 就要翻遍所有调用点——**那才是真正的消耗**。

**② 主进程里「起后端」只在一个文件里**
`main/backend.ts` 负责 spawn、拿端口、`pingHealth` 轮询、退出时 `kill`。对外只暴露 `start(): Promise<string>` 和 `stop()`。**别处不许出现 `spawn` 或端口号。**

**③ 后端能力用「契约」表达，不按代码对齐**
七个路由 + 统一信封写成一页清单，V2 对着清单逐个对齐：

```
GET  /api/health        → { online }
GET  /api/doctor        → deps[]
POST /api/reports       → { runId }
GET  /api/reports/:id   → Report
POST /api/hook/plan     → HookPlan
POST /api/hook/apply    → HookApplyResult
POST /api/hook/remove   → HookApplyResult
```

URL 不变 + 信封不变 ⇒ 前端一行不改。这也是 V2 面试时最实在的一句话：**接口契约先立，语言只是实现。**

---

## V1 的范围（到 12-06 为止，3 天）

```
第 1 天  Electron 骨架：窗口 + backend.ts + 动态端口 + __API_BASE__ 注入
         验收：双击图标 → 选项目 → 出书（一个终端都不用开）
第 2 天  打包：dotnet publish --self-contained → resources/；空机器双击验一次
         关窗杀子进程、单实例锁
第 3 天  02 页下载区（release.json，published:false 也先占位）+ 修 03 页命令不显示
```

### 三件「V2 也要再做一遍」的活，现在做最划算

这三件是**打包本身的必需品**，跟语言无关：

| 活 | 现状 | 为什么现在做不算白花 |
|---|---|---|
| Electron 自带 node 的路径传给后端 | `CheckRunner.cs:26` 写死 `FileName = "node"`，从 PATH 找 | Node 版同样要回答「用哪个 node 跑 check.mjs」 |
| 数据目录改到 `%APPDATA%/GrillAI/数据` | `ReportStore.cs:118` 从 cwd 往上找 `数据` | 装到 `Program Files` 后那里只读；Node 版同样需要 |
| 工具目录改成启动参数传入 | `CheckRunner.cs:17`、`HookInstaller.cs:16` 靠 `ContentRootPath + "../../工具"` | `dotnet publish` 后相对路径必然错；Node 版同样要靠参数 |

---

## V2 的迁移清单（12-06 之后，1.5–2 天）

```
半天   学：fs / path / child_process / express 最小用法
       跳过：webpack（Vite 已有）、手写 http 服务器、Promise 深入
半天   骨架 + 共享类型（types/ 提到 shared/）+ /health + /doctor
一天   /reports（spawn check.mjs、落盘、runId 校验、latest）
半天   /hook/{plan,apply,remove}（.bak、幂等、diff 三个行为逐一对照）
1 小时 改 backend.ts 的内部实现 + 打包配置（.NET publish → server 目录）
```

**估时口径**：半天理论 + 1.5 天写 + 半天回归。`86h C# + 一个月后端实战` 换来的是「知道有哪些坑」，不是「不用写」。

真正的坑不在语法，在这四个：未捕获的 Promise rejection 会让进程静默退出；`child_process` 两个流必须同时读（C# 那边已经踩过）；ESM 里没有 `__dirname`；Windows 下的编码与 CRLF。

### 验收：金标准响应 diff

后端目前**零测试**。迁移前做这一件事，比写十个单测都值：

```
迁移前：对固定项目跑一次 → 7 个接口的响应存成 golden/*.json
迁移后：同样请求 → 逐字段 diff（排除 generatedAt 一类时间字段）
```

20 分钟，能挡住 80% 的「迁完了但数不对」。

---

## 代价（必须记下来）

1. **V1 的包体是 180MB 而不是 90MB。** 这不是「过渡期小瑕疵」，是要发给别人看的东西，得接受。
2. **两套后端会并存一段时间。** 必须定死：V2 开始后 C# 侧只读、不再加功能，否则两边同时改，迁移永远做不完。
3. **C# 那 5 个 service 会被重写一遍。** 但这笔账要算清：**它不是「先做 C#」的额外成本，而是「用 Node 实现」的本来成本**。因先做 V1 而多花的，只有 `backend.ts` 的实现（半天）和打包配置（1 小时）。
4. **V2 可能被无限期推迟。** 「等有精力了再迁」是最容易烂尾的一句话。**给 V2 设触发条件**：投递简历前必须完成，或第一次有人反馈「安装包太大」，或 12-20 前。三者任一成立就开工。
5. **面试话术必须能讲圆。** 讲不清「为什么套两层」时，C# 就是减分项；能讲清「先拿结果、再做减法」，它就是加分项。这条不是技术债，是表达能力债。

---

## 边界：什么情况下放弃迁移

- **V1 够用且时间更紧**：可以无限期推迟。C# 不是原罪，**讲不出理由才是**。
- **Electron 化失败**（打包跑不通、后端拉不起来）：先解决壳，别谈迁移。语言不是当前的瓶颈。

---

## 与既有 ADR 的关系

- **0004（里程碑技术中立）**：本 ADR 是它在「后端语言」上的具体化——技术栈可以分阶段，判据不变。
- **0008（不做账号，本机文件即身份）**：不推翻。V1 把数据目录迁到 `%APPDATA%` 之后，「项目路径即主键」依然成立。
- 本 ADR **不推翻任何既有决策**，只确定「什么时候用什么语言」，以及「换语言时什么必须不动」。

---

## 一句留给评审的话

> 我不是「因为会 C# 所以用 C#」。我是先用最快能跑通的语言，拿到一个能演示的东西；再用最适合分发的语言，把实现换掉。
> **换的是实现，不是契约。** 前端、接口、数据格式，一行都没动。

---

## 执行结果（2026-12-10）

V2 已按本 ADR 完成。实现落在 `程序/桌面/server`（`config` / `store` / `runner` / `services/*` / `http/routes/*`），
用 esbuild 打成单文件 `resources/server/server.mjs`，由 `main/backend.ts` 调起。

三条约束逐条核对：

| 约束 | 结果 |
|---|---|
| ① 前端永远不知道端口和语言 | 成立。迁移期间前端只改了三处文案（`PageDeps` / `PageLocal` / `installCommands`），调用点一处未改 |
| ② 起后端只在 `main/backend.ts` | 成立。改动全部落在这一个文件里，`spawn` 与端口未外泄 |
| ③ 按契约对齐七个路由 | 成立。`health`、`doctor`、`reports`（POST / :runId / latest）、`hook/{plan,apply,remove}` |

另外三件「V2 也要再做一遍」的活，V1 时已提前落地，迁过来直接复用：`--node` 传可执行文件、`--tools-dir` 传工具目录、数据目录在 `%APPDATA%/GrillAI/数据`。

代价兑现情况：C# 侧自迁移开始**未加任何功能**（唯一改动是为打包服务的 `AppPaths` 注入）；老报告数据无需迁移，同一目录直接可读。
旧 C# 源码的处置（删除 / 归档到独立目录）另行决定，见 ADR 0010。
