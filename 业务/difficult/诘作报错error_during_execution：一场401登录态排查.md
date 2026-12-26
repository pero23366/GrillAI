# 难点：诘作红字 `error_during_execution`——一场 401 登录态排查

> 状态：**现象已定位，解法已验证；确切触发链路未能 100% 钉死**（2026-12-24 ~ 12-25）  
> 一句话：页面上的红字不是「检查没过」，是 CodeBuddy CLI 的通用失败壳；真实原因是 `401 登录态失效`，而失效来自同一账号多端会话互踢 + 常驻客户端保活轮换。  
> 确定的解法：**先排查并关掉其他在线客户端 → 终端 `codebuddy` → `/login` 手动扫码（不要用免扫码的「上次登录」）→ 不行多试两遍。**



---

## 一、现象

- 在桌面版「诘作」页填好项目路径和任务，点开始，运行结束后页面上出现红字：

```
! 没收成 · error_during_execution
```

- 这个红字来自前端对 CLI `result` 事件的渲染（`程序/前端/src/components/work/agent/adapt.ts`）：  
  `subtype !== 'success'` 时只显示 `o.subtype`，没有展示同一行 JSON 里的 `o.errors` / `o.errors_info`。
- 第一反应很自然：**是不是 Hook 坏了？** 因为诘作的启动前置会检查项目的 Stop Hook，而 Hook 又是项目自己独有的东西。事后证明这个方向完全错了。

---

## 二、排查过程（心路历程）

### 1. 先查 Hook：配置、文件、数据都对得上

用户提供的那条 Hook 配置：

```
"C:/Users/14871/nodejs/node.exe" "D:/项目版本/V1.3.2/GrillAI/resources/tools/hook/grill-stop.mjs"
  --data-dir "C:/Users/14871/AppData/Roaming/GrillAI/数据" --book "D:/项目版本/V1.3.2/GrillAI/resources/book/tier1.json"
```

逐项核对：

| 依赖                                        | 结果                        |
| ----------------------------------------- | ------------------------- |
| `C:/Users/14871/nodejs/node.exe`          | 存在                        |
| `resources/tools/hook/grill-stop.mjs`     | 存在，内容与仓库一致                |
| `../lib/book-config.mjs` / `../check.mjs` | 存在                        |
| `resources/book/tier1.json`               | 合法 JSON 数组                |
| `数据/book/settings.json`                   | 合法；`enabled ∩ hook` = 4 条 |

### 2. 手动跑 Hook：exit 0，还写了检查记录

用和 CLI 一样的 stdin 协议（先 `stop_hook_active:false`，再 `true`）手动跑：

```powershell
@'
{"cwd":"D:\tmp\Twotest","stop_hook_active":false,"session_id":"manual-test","generation_id":"g1"}
'@ | & $node $hook --data-dir $data --book $book
```

结果：

- 两次 `exit=0`；
- 项目下写出了 `.grill/check-first.json`（4 条全黄：目录里没有 `src/**`、没有 `.env`，属正常的「判不了」），第二次写出 `check-final.json`。
- **Hook 无罪。**

### 3. 裸测 CLI：401 暴露在眼前

不带项目、直接用同样参数问一句 `hi`：

```powershell
codebuddy -p "hi" --output-format stream-json --max-turns 1 -y
```

输出的 `result` 行（节选）：

```json
{
  "type": "result",
  "subtype": "error_during_execution",
  "is_error": true,
  "errors": ["401 Authentication required. Please use /login command to sign in to your account (auth-type:cli-external-link, token-type:Bearer, token-length:1746) (target: https://copilot.tencent.com) ..."],
  "errors_info": [{ "status": 401, "code": 401, "category": "auth" }],
  "usage": { "input_tokens": 0, "output_tokens": 0 }
}
```

看到几个点：

- `token-length: 1746` → 本机**有** token，不是「没登录」；
- 服务器认定 401 → 这张票**已被作废**；
- `input_tokens: 0` → 请求在认证阶段就被拒，模型根本没被调用；
- `error_during_execution` 只是 CLI 对「执行中途失败」的统一壳，**不看 `errors` 就永远不知道是 401**。

也顺手确认了：裸测同样失败，所以与项目、Hook、GrillAI 都无关。

### 4. 第一次「修好」：`/logout` 再 `/login`

当时只知道 401。按提示 `/login` 没解决，`/logout` 之后再 `/login` 就好了。  
于是产生了一个**后来被修正的说法**：「必须先 logout 再 login」。当时看起来很有道理——清掉旧凭据、重新授权。

### 5. 跨机复现：现象把人绕晕

接着用户补充了一串操作：

- 自己电脑原本能用；
- 昨天用自己手机扫朋友 A 的电脑，一次成功；
- 今天扫朋友 B 的电脑，不行；
- 接着自己的电脑也不行了；
- 用朋友 B 的手机扫 B 的电脑，也不行；
- 最后自己电脑 `/logout` 再扫行了，朋友电脑同样处理后也行了。

第一版解释是「多端单会话，后登录顶掉先登录」：

- 在 A 登录 → 自己的旧会话被吊销（当时没发请求所以没感觉）；
- 在 B 登录 → A 和自己的都失效；
- 但解释不了两件事：**B 是新机器，第一次扫码为什么也不行？** 以及**A 一次就行、B 却一开始就不行**。

### 6. 关键复现：保留下来的现象是「哪条登录路径」

用户又做了一次精细复现：

1. 输入 `/logout` → 立刻无法输出（正常，已登出）；
2. `/logout` 之后程序**自动登录一次**：浏览器跳转，不用扫码，页面有「上次登录」；
3. 随后立刻扫描 → 不行；
4. 关闭 GrillAI 重开 → 不行；
5. 等 1 分钟 → 不行（同一时刻 WorkBuddy 的 token 也过期了）；
6. 手动 `/login` → 要扫码 → 扫完**直接可以**，而且**不需要重开 GrillAI**。

这一次把两个先前的解释都推翻了：

- **「要重启 GrillAI 让新凭据生效」不成立**：手动扫码后立即可用；而且 `agentRunner.ts` 每次诘作开始都会新 `spawn` 一个 `codebuddy` 子进程，本来就每次新读凭据。
- **「必须先 logout 再 login」不精确**：`/logout` 只是触发了账号级会话吊销，不是修复动作；真正让 CLI 能用的是后面那次**手动 `/login` 扫码**。

### 7. 收敛出的最终假设（未 100% 证实）

把现象对齐后，目前最自洽的解释是两条叠加：

**① 账号级会话互斥 + 常驻客户端偷换「最新票」**

- 同一账号的 OAuth 会话（`cli-external-link` / Bearer）是账号级的，新登录会吊销旧的；`/logout` 也会吊销服务端会话，且**跨产品生效**——所以「同一时刻 WorkBuddy 的 token 也过期了」。
- 但 WorkBuddy / CodeBuddy 的常驻进程并非常驻一个静态 token，而是会按调度周期或事件做**保活/刷新**（CHANGELOG 里明确写了服务模式会按服务端调度周期保活）。
- 于是当你在一台机器上刚扫码拿到新票时，另一台还活着的老客户端可能很快又刷新出一张新票，把刚才那张顶掉：
  - 表面看是「B 后登录的应该优先」，实际是「谁最后刷新谁有效」；
  - 新扫码的机器反而可能瞬间变成持着一张已被作废的票 → 第一次 401（B 第一次扫码就失败的可能原因）；
  - 而其他本来正常的机器也会因为这次登录一起失效（自己电脑随后也不行了）。
- A 一次就成功，可能与当时的时机/对端是否活跃有关：如果扫 A 时其他客户端的保活没有紧接着发生，票就稳住了。

**② 免扫码的「上次登录」是一条坏路径**

- `/logout` 后自动弹出的「上次登录」是浏览器里缓存的旧授权，免扫码就能完成，看起来登录成功，但签出来的票仍会被网关判 401；而且它和手动扫码抢跑时，还会把刚扫出来的票顶掉（复现里的「即刻扫描不行」）。
- 手动 `/login` 强制扫码，是完整的新授权，所以扫完就能用。

**诚实留白**：B 第一次失败时没有留下终端日志，所以无法在 ①②（以及可能的首次设备登记异常）之间 100% 定案。但无论具体是哪条，解法一致。

---

## 三、确定的解决方案（已验证）

**先排查其他在线客户端，关掉它们，再在终端手动登录：**

1. **排查并关闭同账号的其他在线客户端**：其他机器上开着的 WorkBuddy、CodeBuddy（包括托盘图标、后台进程/服务，不只是关窗口）。它们是同账号会话轮换的干扰源。
2. 打开终端输入 `codebuddy`，然后输入 `/login`，**手动手机扫码**。
   - **不要点浏览器里的「上次登录」/让它自动免扫码重登**；那种「看起来登进去了」的票可能是坏的。
3. **不行就多试两遍**（账号级吊销或轮换可能存在延迟/竞态）。
4. **验证**（唯一标准）：

```powershell
codebuddy -p "hi" --output-format stream-json --max-turns 1 -y
```

看到 `result` 里 `"subtype":"success"` 才算成功；仍是 `error_during_execution` 就再走一遍第 2 步。

1. **不需要重启 GrillAI**。扫码成功后直接回诘作页重新开始；GrillAI 每次都会新起 CLI 子进程读新凭据。等待时间（等 1 分钟）也没有帮助，不要空耗。

补充两点：

- 同账号不要在多台机器长期并行登录使用；能分账号就分账号，或者改用 API Key 模式（`CODEBUDDY_API_KEY` + `CODEBUDDY_INTERNET_ENVIRONMENT=internal`），它不参与这种浏览器会话互踢。
- 如果只是测试判据，被测项目要有 `src/**` 和 `.env` 等；空目录只会得到全黄、不拦截，这属于另一件事。

---

## 四、暴露出的产品问题（待补）

1. **错误被折叠了**：`adapt.ts` 只渲染 `subtype`，把 `errors[0]` / `errors_info.status` 丢了；用户只能看到 `error_during_execution` 这种天书。应该在 401/auth 时提示人话（去手动扫码、排查其他在线客户端），其他错误至少附上 `errors[0]`。
2. **stderr 只在退出码非 0 时显示**（`useWorkSession.ts`），而这里 CLI 退出码可能是 0 并只在 `result` 里带错，线索被漏掉。
3. **登录说明缺失**：README / 详细附件 / 常见问题里应该写清手动 `/login` 的流程，以及「不要用免扫码的自动重登」「同账号多端会互踢」。
4. **排查工具**：Hook 有手动验证方法，CLI 登录态却没有；可以提供一个「一键验证登录」的提示或脚本。

---

## 五、可复用的排查顺序（以后遇到同类红字）

1. **先读原始错误，不要读 UI**：用 `codebuddy -p "hi" --output-format stream-json --max-turns 1 -y` 裸测；或从 result 行里 `JSON.parse` 出 `subtype / errors / errors_info`。
2. **分层隔离**：
   - 裸测 CLI 也错 → 问题在 CLI/账号/网络，不在项目、Hook、GrillAI；
   - 裸测正常、项目里错 → 再查项目、Hook、任务内容。
3. **手动验证 Hook**：喂 stdin 两次（`stop_hook_active:false/true`），看退出码、stdout JSON 和 `.grill/check-first.json`。
4. **一个假设推翻就换**：本次依次推翻了 Hook 错、必须 logout、必须重启 GrillAI，最后才落到「手动扫码 + 关掉其他在线客户端」。
5. **留证据**：失败时保存 result 原始行和 stderr；跨机问题时记录「哪台机器、什么时间、当时有哪些客户端在线」——否则只能靠猜。
