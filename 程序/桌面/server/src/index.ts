import express from 'express'
import cors from 'cors'
import { loadConfig } from './config.js'

const cfg = loadConfig()
const app = express()

app.use(cors())
app.use(express.json({ limit: '1mb' }))

// 字段是 status，和 Program.cs 里 new { status = "ok" } 完全一致。
// 前端 pingHealth 判断的正是 status === 'ok'，不是 online。
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() })
})

// 兜底 404：C# 由框架自动返回，Express 必须自己写。
// 信封形状照抄 ApiResult，前端错误态才不用改。
app.use((_req, res) => {
  res.status(404).json({ code: 404, message: 'not found', data: null })
})

const server = app.listen(cfg.port, '127.0.0.1', () => {
  const addr = server.address()
  const port = typeof addr === 'object' && addr ? addr.port : cfg.port

  // 【这一行替代了 Kestrel 的 "Now listening on: http://..."】
  // 不解析框架日志，自己打固定格式，backend.ts 抓它更可靠。
  console.log(`GRILL_LISTENING ${port}`)
})
