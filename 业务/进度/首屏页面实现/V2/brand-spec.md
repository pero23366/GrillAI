# V2 · 首屏与滚动翻书指引 — 设计记录

> 生成时间：2026-12-22
> 范围：只写 `业务/进度/首屏页面实现/V2/`，未改动程序源码、V1 与其他业务文档。
> V1 的产品诊断、色彩、素材、叙事与事实来源继续有效；V2 只调整导航承载方式，见第 9 节。

## 1. 现状诊断（用户截图 + 源码）

- 首页 `HomeView.vue` 只有一个标题、两行说明、两个按钮和一行注脚，铺在 1120px 纸色底上。
- **问题不在"元素少"，在"没有回答下一步"**：第一次来的人不知道桌面版能做什么、配置和诘作是什么关系、质疑之书为什么存在。
- 视觉上，首屏的纸色、宋体、黑色主按钮本来就有"书"的性格；需要的是把书真正打开，而不是堆更多卡片。

## 2. Design Read（五档）

```yaml
artifact: 产品首页 / 滚动式使用指引（高保真静态原型）
audience: 用 AI 写完代码、想检查但不知道从哪怀疑的开发者与学生
visual-language: 纸上印刷 + 布面精装书 + 编辑式旁注；沿用产品已有的纸张、朱红、赭黄与书壳
mode: Redesign · Preserve（保留品牌资产、术语与真实链路；重构首页叙事与首屏）
visual-variance: 8
motion-intensity: 8
information-density: 5
asset-dependence: 7
brand-fidelity: 10
```

## 3. 保留 / 改进 / 移除

- **保留**：真实 Logo（书 + 问号 + 金环）、纸张色 `#f6f4ef`、书壳深棕 `#2b2620`、朱红 `#b23a2e`、赭黄 `#8a6d1f`、宋体标题、双位数页码、"不承诺安全，只承诺知情"。
- **改进**：用"合上的书 → 翻开的书 → 左页/右页 → 翻页"把两条路线讲成一次连续阅读；首屏给出清晰主行动与两条路线索引。
- **移除**：大段居中留白、只有两个按钮的封闭首屏、与使用路径无关的装饰。

## 4. 色彩与字体

| 角色 | 值 | 用途 |
|---|---|---|
| 桌面 | `#dcd5c5` | 页面底色、书页孔透出的桌面 |
| 纸张 | `#f6f4ef` | 报告/书页 |
| 墨 | `#1c1b19` / `#54514b` / `#777066` | 标题 / 正文 / 注脚 |
| 朱红 | `#b23a2e` | 唯一行动色、红页、路线 B、印章 |
| 赭黄 | `#8a6d1f` / `#c6a048` | 黄页、金环、书壳烫金 |
| 书壳 | `#2b2620` | 精装封面、萤火室深底 |

字体（均为本机已安装字体，无外链）：

- 标题/书页：`"Noto Serif SC", "Source Han Serif SC", "Songti SC", SimSun, serif`
- 界面/正文：`"Noto Sans SC", "Microsoft YaHei UI", "PingFang SC", sans-serif`
- 代码/编号：`"Cascadia Mono", Consolas, monospace`

间距 8px 基准；圆角克制在 2–6px（书页与按钮不做大圆角）；阴影只用"纸压在桌上"的软投影。

## 5. 品牌与产品素材（均复制到 `assets/`，不热链）

| 文件 | 来源 | 用途 |
|---|---|---|
| `assets/logo-w.svg` | `程序/前端/src/assets/logo-w.svg` | 浅底导航、页脚 |
| `assets/logo-color.svg` | `程序/前端/src/assets/logo.svg`（改名避免和浅底版混淆） | 深色书封、合上的书 |
| `assets/report-cover.png` | `业务/演示/体检-报告页/报告封面.png` | 首屏样张/封面记录 |
| `assets/report-red.png` | `业务/演示/体检-报告页/报告内页-RED.png` | 首屏浮卡、路线 A 右页真实样张 |

> 其余真实样张（报告封面、黄页、质疑之书跨页、完整视图）仍保留在原 `业务/演示/` 路径，V1 未复制，避免目录冗余。

## 6. 叙事结构（一条线，两条路）

```text
首屏（合上的书）：
  AI 写完了。现在轮到你检查它。 → 主 CTA：下载桌面版；次 CTA：往下翻
  路线索引：A 手动（下载 → 体检 → 报告） / B 自动（配置 → 诘作 → 收工拦截）

Sticky 翻书（5 个跨页 / 10 页）：
  01 开卷：能跑不等于对；六段结构；黄色不是通过
  02 源头：质疑之书 10 条判据（tier1.json） → 分叉成两条路
  03 路线 A 手动：下载桌面版 → 体检 → 报告（真实红页样张）
  04 路线 B 自动：配置 Agent + Stop Hook → 诘作 → 收工自动体检 → 红项证据回传
  05 合流：同一套判据的两种跑法；自动范围 = 已启用判据 ∩ Hook 勾选；最终 CTA

引擎室（colophon）：
  跑：POST /api/reports → check.mjs --only → 10 条判据
  存：runs/run-*.json、book/settings.json、hooks.Stop（plan → 确认 → apply）
  拦：grill-stop.mjs 取交集，空交集放行，红项带证据回传
```

## 7. 事实来源

- `诘问/README.md`：10 条判据、红/黄/绿定义、`POST /api/reports → check.mjs → /report/{runId}`。
- `业务/CONTEXT.md`：两条信道、软/硬约束、不承诺安全只承诺知情、准则 1–8。
- `程序/前端/src/views/DownloadView.vue`、`config/download.ts`：桌面版下载文案与 v1.2.4（来自 `桌面/package.json`）。
- `程序/前端/src/views/TestSetupView.vue`：填路径/选文件夹 → 开始体检 → 报告；网页演示读不到本机。
- `程序/前端/src/mock/setup/setup.ts`、`configure/page/PageAgent.vue`、`PageHook.vue`：配置五章、CodeBuddy CLI、`.codebuddy/settings.json` 的 Stop Hook、先 diff 再写。
- `程序/前端/src/components/work/book/WorkPaper.vue`、`业务/AGENT交接文档/交接-新对话06.md`：诘作、自动范围 = 已启用判据 ∩ Hook 选择、退出即跑、空交集放行。
- `程序/前端/src/api/hook.ts`、`api/report.ts`、`api/agent.ts`：接口名 `/hook/plan`、`/hook/apply`、`/reports`，Agent 走 Electron preload。

## 8. 交互与降级

- 桌面（> 1120px）：双页摊开，滚动驱动 `rotateY(0 → -180deg)` 的真实翻页；左右底页 + 翻动书叶 + 中缝阴影。
- 单页（≤ 1120px）：一页一页读，10 页连续翻；滚动驱动当前页以左侧为轴翻走，下一页露出。
- V2 首屏在 ≤ 1180px 改为单列；≤ 900px 收起书脊栏（由真实 App 的 SiteNav / FooterNav 接管导航）。
- 章节导航可点击跳转；支持 `prefers-reduced-motion`（取消漂浮与平滑滚动，翻页退化为在段落中点直接切换）。
- 下载按钮在原型中拦截并弹出"原型提示"，按住 Ctrl/⌘ 点击可打开真实 R2 地址；接入 Vue 后应改为真实下载/路由跳转。

## 9. V2 变更：页内顶栏 → 左侧书脊栏

- **动因**：真实 `App.vue` 已有 `TitleBar + SiteNav` 顶栏与 `FooterNav` 尾栏；V1 的页内固定顶栏会在真实壳里叠出第二条导航，也会在视觉上把整页再切一道横线。
- **做法**：删除 `.topbar`；`<div class="site-frame">` 内放粘性 `<aside class="sidenav">` + `.site-content`。原顶栏的品牌、四项导航（体检 / 配置 / 诘作 / 质疑之书）、下载按钮整条搬进侧栏，并加一句功能指引。
- **材质**：侧栏沿用《质疑之书》书封的深棕布面（受光 + 横竖布纹 + 金色书脊线），不引入新色；下载 CTA 用纸白底 + 朱红版本号，作为书脊上的"借书卡"。
- **状态**：滚动翻书进入某章时由 `NAV_BY_CHAPTER` 高亮对应项；首屏不强行高亮；自动路线同时高亮「配置 + 诘作」。
- **比例再平衡**：侧栏占 212px 后，首屏两栏改 1.17/0.83、标题上限 68px（4.55vw）；路线索引按文案长度 0.92/1.08 分宽；翻书章节旁白 188px，书高按 `--shell-h` 计算。
- **断点**：首屏单列 ≤ 1180；翻书单页 ≤ 1120；侧栏收起 ≤ 900；引擎室折两列 ≤ 980（沿 V1）。
- **壳高度变量**：`--app-top` / `--app-bottom` → `--shell-h`，同时驱动侧栏高度、首屏 min-height、翻书 sticky 舞台与 `app.js` 的 `shellH()`；独立预览均为 0，嵌入时填真实顶 / 尾栏高度即可（已用 88 / 48 模拟验证）。
