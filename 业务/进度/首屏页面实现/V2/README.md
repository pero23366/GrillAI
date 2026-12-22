# 首屏 V2 · 左侧「书脊栏」+ 滚动翻书指引

> 位置：`D:\Program\GrillAI\诘问\业务\进度\首屏页面实现\V2\`
> 来源：从同目录 `V1/` 复制。**只做一件事**：V1 的页内顶栏 → 左侧书脊栏，并按真实 App 已有顶栏 / 尾栏重新协调留白与断点。首屏文案、翻书 10 页、引擎室内容未改。
> 设计记录见同目录 `brand-spec.md`。

## 怎么打开

直接双击 `index.html`（无依赖、无外链、无构建）。  
本地服务：在本目录 `npx serve .` 或 `python -m http.server`。

## V2 改了什么

| 项 | V1 | V2 |
|---|---|---|
| 导航位置 | 顶部固定 `.topbar` | 左侧粘性 `.sidenav`（V1 顶栏整条搬入） |
| 侧栏内容 | 无 | 品牌（真 Logo）→「使用指引 · GUIDE」→ 体检 / 配置 / 诘作 / 质疑之书（各带一句指引）→ 底部下载桌面版 + 版本 + 尺寸 + 边界说明 |
| 侧栏材质 | — | 与《质疑之书》书封同一块深棕布面（受光 + 横竖布纹 + 金色书脊线 + 红色选中条），不再是通用后台侧栏 |
| 侧栏状态 | — | 滚动到翻书章节时自动高亮：两条路→质疑之书；手动→体检；自动→配置 + 诘作；同一本书→质疑之书；首屏不强行高亮 |
| 首屏 | 顶栏 66px；两栏 1.08/0.92；标题 5.2vw | 无顶栏；两栏 1.17/0.83；标题 4.55vw；路线索引按内容 0.92/1.08 分宽，1280 下两条说明都能单行 |
| 翻书 | 顶部留 66px；章节旁白 204px | 顶部只留章节栏；章节旁白 188px；书页高度按可见舞台计算；单页模式 ≤1120px |
| 断点 | 首屏 ≤980 单列；顶栏 ≤980 精简；单页 ≤1120 | 首屏单列 ≤1180；单页 ≤1120；**侧栏 ≤900 收起**（把手机导航交给真实 App 的 SiteNav / FooterNav，避免第二条顶栏） |
| 提示条 | 按整屏居中 | 按内容区居中（`left: calc(50% + 侧栏宽 / 2)`），≤900 回到 50% |

## 和真实产品的顶栏 / 尾栏怎么协调

真实 `App.vue` 已有 `TitleBar`（桌面 32px）+ `SiteNav`（56px）和 `FooterNav`，所以 V2 不再在页面里画第二条全宽顶栏。侧栏、首屏、翻书舞台都按下面的变量计算，独立预览默认全为 0：

```css
:root {
  --side-w: 212px;        /* 书脊栏宽度 */
  --app-top: 0px;         /* 真实顶栏总高：有 TitleBar 时 32 + 56 = 88px */
  --app-bottom: 0px;      /* 真实 FooterNav 高度，例如 48px */
  --shell-h: calc(100vh - var(--app-top) - var(--app-bottom));
}
```

若首页仍走 window 滚动，只需在嵌入时改 `--app-top: 88px; --app-bottom: 48px;`：

- 侧栏 `top: var(--app-top)`、高 `--shell-h`，恰好落在两条产品栏之间；
- 首屏 `min-height: var(--shell-h)`；
- 翻书 `position: sticky; top: var(--app-top); height: var(--shell-h)`；`app.js` 里 `shellH()` 读 pin 的实际高度，`journey` 高度为 `calc(var(--shell-h) + 翻页行程)`，滚动距离自动跟着缩短。

已用 1440×900 + 模拟 88px 顶栏 + 48px 尾栏验证：侧栏 `88 → 852`，首屏同高；翻书 pin `88 → 852`，书底 `793`、滚动提示底 `824`，没有压到尾栏。

> 若嵌入后保留 `.main-content` 作为滚动容器（而不是 window 滚动）：把 `.sidenav` 改为 `top: 0; height: 100%`，`.hero` 改 `min-height: 100%`，`.journey__pin` 改 `top: 0; height: 100%`，并把 `app.js` 的 `shellH()` / 滚动目标改为读该滚动容器（别用 `window.innerHeight` / `window.scrollY`）。两种方式选一种，不要混用。

## 交互（与 V1 一致）

- 桌面 >1120px：5 个跨页，滚动驱动书叶 `rotateY(0 → -180deg)`，可逆。
- ≤1120px：一页一页读，10 页连续翻。
- 侧栏四项、首屏路线索引、顶部章节栏、页内链接均可点击跳转。
- 下载按钮（侧栏、首屏、末页）在原型里弹提示条；按住 `Ctrl / ⌘` 点击放行真实 R2 地址。
- 支持 `prefers-reduced-motion`；支持 `?at=0..1` 直接落到翻书进度（验收用）。

## 文件

```text
V2/
├── index.html     左侧栏 + 首屏 + 翻书 + 引擎室；10 个书稿 <template>
├── styles.css     设计变量、左栏、首屏、翻书 3D、书页、引擎室、响应式
├── app.js         滚动翻页、章节切换、侧栏高亮、跳转、原型提示条、壳高度适配
├── assets/        logo-w.svg（浅底）、logo-color.svg（深底）、report-red.png（真实样张）
├── brand-spec.md  V1 设计记录 + V2 变更
├── README.md      本文件
└── preview/       V2 定稿截图
```

## 已验证

- Chrome 无头 + CDP：`1440×900`、`1366×768`、`1280×720`、`1920×1080`、`1024×768`、`820×1180`、`390×844`、`360×780`。
- 全部跨页 / 单页：无纵向、横向溢出；`1280×720` 首屏两条路线说明均单行。
- 侧栏点击体检 / 配置：跳转、章节栏、侧栏高亮三方同步；`配置 + 诘作` 在自动路线同时高亮。
- 模拟真实 App 壳（88px / 48px）：侧栏、首屏、翻书 pin 高度全部对齐。

## 接回 Vue

- 左侧栏结构对应 `index.html` 顶部 `<aside class="sidenav">`，样式对应 `styles.css` 的 `.site-frame / .sidenav*`。
- `app.js` 新增：`NAV_BY_CHAPTER`、`sideLinks`、`shellH()`；下载拦截、滚动翻页沿用 V1。
- 按钮去向：体检 → `/test`；配置 → `/configure?tab=agent`（装 Agent 后再定位 Hook）；诘作 → `/work`；质疑之书 → `/book`；下载 → `DESKTOP_RELEASE`，移除 `.js-download` 拦截提示。
- ≤900 侧栏隐藏是故意的：手机上由产品自己的 SiteNav / FooterNav 承担导航。
