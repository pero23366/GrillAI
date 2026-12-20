1. `loadConfig()` 读取启动参数和数据目录；
2. `express()` 创建应用；
3. 注册 `cors()` 和 `express.json({ limit: '1mb' })`；
4. 创建 `store`、`runner`、`bookConfigService`、`remindersService`；
5. 调用 `app.use('/api/book/reminders', remindersRouter({ service }))`；
6. `app.listen()` 开始监听。


## 一次 GET 请求怎么走

以 `GET /api/book/reminders` 为例：

text

```text
前端 fetch
  → Express 收到请求
  → cors 中间件
  → express.json 中间件（GET 没有请求体，基本跳过）
  → 匹配 app.use('/api/book/reminders')
  → remindersRouter 里的 r.get('/')
  → 路由处理函数调用 deps.service.getReminders()
  → services/reminders.ts 调用共享库 loadReminders({ dataDir })
  → reminders-store.mjs 读取 book/reminders.json
      不存在：返回空列表，不创建文件
      损坏：改名备份，返回空列表与 warning / backupPath
      正常：校验并返回 { version, reminders }
  → 回到路由，调用 ok(res, 数据)
  → res.json({ code: 0, message: 'ok', data })
  → Express 序列化为 JSON 并发给前端
```