# 难点：第一次打包 Electron，七个坑连着

> 状态：**已跑通**（2026-12-04，V1 桌面版能双击出书）
> 一句话：dev 里所有绿灯都不算数。打包换掉了三样东西——**目录布局、资源来源、加载协议**——而这三样 dev 一个都不会走到。

---

## 一、现象

一天里连续出现四种「看起来无关」的报错：

| 阶段 | 现象 |
|---|---|
| 打包 | 一个叫 `...桌面resourceserver` 的怪文件夹出现在后端目录 |
| 启动 | 窗口开了，一片白，`#app` 永远是空的 |
| 页面 | `Network Error`、配置页「本机服务未连接」 |
| 体检 | `书不存在: D:\tmp\grill-v5\数据\book\tier1.json` |

它们全都只在**打包版**出现，`npm run dev` 一路正常。这就是最费时间的地方：**你手上的验证工具，验证不了你正在改的东西。**

---

## 二、七个坑，按撞上的顺序

### 坑 1 · 反斜杠被 shell 吃掉，产物跑到了错误目录

```bash
dotnet publish -c Release -r win-x64 --self-contained true -o ..\..\桌面\resources\server
```

结果 `程序\后端\Grill.Api` 下多出 `...桌面resourceserver`，`resources\server` 是空的。

**根因**：命令贴在 Git Bash 里，`\` 在 bash 中是转义符，`\r`、`\s`、`\桌` 都被消解，dotnet 收到的是一个不含分隔符的字符串，于是当目录名用了。

**识别特征**：多出来的文件夹名里**一个分隔符都没有**，像把路径原文删掉斜杠。

**修法**：跨 shell 的路径一律「双引号 + 正斜杠」：

```bash
dotnet publish ... -o "D:/Program/GrillAI/诘问/程序/桌面/resources/server"
```

---

### 坑 2 · 白屏：Vite 默认 `base: '/'`，在 `file://` 下全 404

窗口能开、标题正确、`#app` 空。

**根因**：`dist/index.html` 里写的是 `src="/assets/index-xxx.js"`。HTTP 下指站点根；`file://` 下解析成 `file:///C:/assets/...`（盘符根），一个都不存在。

**识别特征**：Console 里成片的 `net::ERR_FILE_NOT_FOUND`，文件名都是 `assets/*.js`。

**修法**：`vite.config.ts` 加 `base: './'`。之后再有问题，先看 `dist/index.html` 里是不是 `./assets/`。

> 对公网 demo 无害：站点根部署时 `./assets/` 和 `/assets/` 解析结果一样。

---

### 坑 3 · preload 路径多了一层 `..`

```
Unable to load preload script: ...\程序\桌面\preload\index.js
```

**根因**：`__dirname` 是 `dist/main`，`path.join(__dirname, '..', '..', 'preload')` 会跑到 `dist` 外面。正确是一个 `..`。

**识别特征**：报错路径里**没有 `dist`**。

**修法**：

```ts
preload: path.join(__dirname, '..', 'preload', 'index.js')
```

**同一个文件里层级不一样，别照抄**：`indexHtml` 那行要三个 `..`（`dist/main` → `dist` → `桌面` → `程序` → `前端/dist`）。

---

### 坑 4 · `__API_BASE__` 是 `undefined`：sandbox 下别依赖 `process.argv`

preload 用了 `additionalArguments` + `process.argv.find(...)`，在 dev 有时能读到，打包后稳定读不到。

**根因**：`additionalArguments` 是追加到**渲染进程命令行**上的，sandboxed preload 能不能读到它依赖 Electron 版本行为（45 对这块有改动）。这不是我们该押注的地方。

**识别特征**：
- Console 里**没有** preload 里那行 `console.log`；
- `window.__API_BASE__` 是 `undefined`（不是 `''`）；
- Network 里请求地址是 `file:///D:/api/health` 这种。

**修法**：换同步 IPC，不碰命令行。

```ts
// preload
const base = (ipcRenderer.sendSync('api:base') as string) || ''
contextBridge.exposeInMainWorld('__API_BASE__', base)

// main（开窗之前就要注册）
let apiBase = ''
ipcMain.on('api:base', (e) => { e.returnValue = apiBase })   // 用 on 不用 once
```

**经验**：`undefined` 和 `''` 是两个完全不同的结论——前者是 preload 没跑，后者是跑了但没拿到值。所以 preload 里留一行 `console.log('[preload] loaded')` 很值，它把这两种情况分开了。

---

### 坑 5 · `/health` 404：`base` 的语义两边不一致

```
GET http://127.0.0.1:61648/health   404
```

**根因**：`base.ts` 里 `API_BASE` 的约定是「**API 根**」（带 `/api`），而 preload 注入的是「**origin**」（不带）。dev 时 `API_BASE = '/api'`，拼出 `/api/health` 正好对；打包后 origin 直接当 base 用，前缀就丢了。

**识别特征**：URL 里少了 `/api`，但后端的 `/api/health` 用 curl 打是好的。

**修法**：统一在 `base.ts` 里补，其他文件不动。

```ts
export const API_BASE = runtime
  ? `${runtime.replace(/\/$/, '')}/api`
  : import.meta.env.VITE_API_BASE_URL || '/api'
```

**这一类最阴**：dev 走 vite proxy，`/api` 前缀是 proxy 那边加的。**dev 永远发现不了，只有 `file://` + 直连后端才暴露。**

---

### 坑 6 · 「书不存在」：数据文件没随包，且相对路径指向安装根

```
书不存在: D:\tmp\grill-v5\数据\book\tier1.json
```

两处错叠在一起：

1. `check.mjs` 用 `../../数据/book/tier1.json`；打包后 `HERE = resources/tools`，往上两级是**安装根**，那里没有 `数据/`；
2. `electron-builder.yml` 的 `extraResources` 写成 `../数据/book`，少一层（应为 `../../数据/book`，因为 `数据` 在仓库根，而壳在 `程序/桌面`）。

**识别特征**：报错路径里出现「安装目录\数据」。

**修法**：脚本留两个候选 + 配置带对路径。

```js
const BOOK_CANDIDATES = [
  path.resolve(HERE, '../book/tier1.json'),          // 打包后：resources/book
  path.resolve(HERE, '../../数据/book/tier1.json'),  // 仓库里
]
const DEFAULT_BOOK = BOOK_CANDIDATES.find(p => fs.existsSync(p)) ?? BOOK_CANDIDATES[1]
```

```yaml
extraResources:
  - from: ../../数据/book
    to: book
```

**这个坑的可怕之处**：`from` 路径写错，electron-builder **不报错、不中断**，只是安静地少打一个目录，包照样生成。

---

### 坑 7 · 「改了没生效」：三种「旧」长得一模一样

改完代码，行为不变。可能的原因有三层，症状完全一样：

| 层 | 真相 | 识别方法 |
|---|---|---|
| 1 | 前端没重新 build | `dist/assets/request-xxxx.js` 的 **hash 没变** |
| 2 | build 了但 `resources/web` 没重拷 | `dist` 里是新的，`resources/web` 里是旧的 |
| 3 | 跑的是解压旧目录的 exe | 单实例锁让 `npm start` 静默退出，你看到的是旧窗口 |

第 3 层最耗时，因为**它看起来像代码问题**：`location.href` 显示 `file:///D:/tmp/.../resources/web/index.html`，而不是 dev 该加载的 `程序/前端/dist/index.html`。

**根因**：dev 和打包版共用 `%APPDATA%/GrillAI`，单实例锁（`requestSingleInstanceLock`）会让后启动的那个直接 `app.quit()`。加上 `net\disk_cache: Unable to move the cache: 拒绝访问`——这就是两个进程抢同一个 userData 的旁证。

**修法**：
- 运行入口唯一：改代码只用 `npm start`，验收只装/解压**新包**，不要手工拼目录；
- 每次「改完要验证」之前，先 `tasklist | grep -i grill` 确认清空。

---

## 三、三条要固化的规矩

### 规矩 1 · 排查代码之前，先更新产物

`dev` 能跑 ≠ `dist` 更新了。Vite 在 dev 下**只往内存里编译**，不写 `dist/`。

所以顺序永远是：**改源码 → build → 看 hash 变了 → 再排查**。

```bash
cd 程序/前端 && npm run build
ls dist/assets | grep request      # hash 必须和上次不同
```

hash 没变就别往下走，那不是代码问题。

`npm run build` 是 `vue-tsc -b && vite build`：**类型检查一红，后半截根本不执行**，`dist` 保持旧样。所以「改了没生效」也可能是类型错误造成的静默失败。

### 规矩 2 · 产物生成之后，必须 ls 核心产物

配置写错时，`electron-builder` 大多**只警告、不失败**。包能打出来，但少了东西——只有 `ls` 能发现。

```bash
ls resources/book/tier1.json          # 判据书
ls resources/tools/check.mjs          # 检测器
ls resources/web/index.html           # 前端
ls resources/server/Grill.Api.exe     # 后端
```

`app.asar` 是打包那一刻 `dist/` 的**快照**，`resources/*` 是那一刻源目录的**拷贝**。两者都不会自己更新。

### 规矩 3 · 运行优先，入口唯一

先让它跑起来（`--win zip` 比 NSIS 快几十倍，且不需要额外下载），再谈安装包。

而且**只保留两个运行入口**：

| 场景 | 入口 | 加载的代码 |
|---|---|---|
| 改代码 | `npm start` | 仓库里的 `dist` + `程序/前端/dist` |
| 验收 | 新打的 zip / 安装包 | `app.asar` + `resources/*` |

手工解压一份到任意目录、又同时开 dev，会和 dev 抢同一个 `%APPDATA%/GrillAI`，出现「改了没生效」几乎无法自查。

---

## 四、打包检查清单（每次发布前手点一遍）

```bash
# 1) 源码自检（该有的改动在不在）
grep -Fn "electronDist" 程序/桌面/electron-builder.yml
grep -Fn "../../数据/book" 程序/桌面/electron-builder.yml
grep -Fn "sendSync" 程序/桌面/src/preload/index.ts
grep -Fn "api:base" 程序/桌面/src/main/index.ts
grep -Fn "BOOK_CANDIDATES" 程序/工具/check.mjs
grep -Fn "replace(/" 程序/前端/src/api/base.ts

# 2) 构建（两边都要）
cd 程序/前端 && npm run build && ls dist/assets | grep request
cd ../桌面 && npm run build && ls dist/preload/index.js

# 3) 拷资源
rm -rf resources/tools resources/web
cp -r ../工具 resources/tools
cp -r ../前端/dist resources/web

# 4) 打包
npx electron-builder --win zip

# 5) 解压到全新目录 + 验资源（四行都要有输出）
rm -rf /d/tmp/grill-final && mkdir -p /d/tmp/grill-final
unzip -q release/GrillAI-0.0.1-win.zip -d /d/tmp/grill-final
ls /d/tmp/grill-final/resources/book/tier1.json
ls /d/tmp/grill-final/resources/tools/check.mjs
ls /d/tmp/grill-final/resources/web/index.html
ls /d/tmp/grill-final/resources/server/Grill.Api.exe
```

运行时验收五项：

| 检查 | 期望 |
|---|---|
| Console | 有 `[preload] loaded` |
| `window.__API_BASE__` | `http://127.0.0.1:5xxxx`（不带 `/api`） |
| Network | `.../api/health` → 200 |
| 体检 | 出书，不报「书不存在」 |
| 关窗后 `tasklist \| grep -i grill` | 无残留 |

---

## 五、30 秒判断表

| 看到什么 | 先查哪里 |
|---|---|
| 窗口白、`#app` 空 | `dist/index.html` 是不是 `./assets/`（`base: './'`） |
| `Unable to load preload script` | 报错路径里有没有 `dist`；层级对不对 |
| `__API_BASE__` 是 `undefined` | preload 没跑：路径、或 preload 内抛错 |
| `__API_BASE__` 是 `''` | preload 跑了但拿不到值：IPC handler / 赋值时机 |
| 请求 `file:///.../api/xxx` | 注入没生效 |
| 请求 `http://127.0.0.1:xxxx/health` 404 | base 少了 `/api` |
| `书不存在: ...\安装目录\数据\book` | `check.mjs` 候选 + `extraResources` 的 `from` |
| 改了没生效 | 先看产物的 **hash/文件名**，再看进程有没有清空 |

---

## 六、留给下一次的话

这次真正花时间的，不是七个坑中的任何一个，而是**「我以为我在测新代码」这个错觉**。

三个错觉各花了十几分钟：

- 以为 `npm start` 开的是新窗口（其实是旧包，新的被单实例锁退掉了）；
- 以为改了源码就等于产物更新了（`dev` 在内存里编译，`dist` 一个字没动）；
- 以为包打出来就是完整的（`from` 路径写错，构建器一声不吭）。

所以下次开工前，先建立两个「必须亲眼看到」的锚点：

1. **产物文件名变了**（hash）；
2. **包里四个资源都有**（`ls`）。

这两个锚点成立，剩下的才是代码问题；不成立，再怎么读代码都是在猜。
