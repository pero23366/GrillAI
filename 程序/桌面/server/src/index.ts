import express from 'express'
import cors from 'cors'
import fs from 'node:fs'
import { randomUUID } from 'node:crypto'
import { loadConfig } from './config.js'
import { createStore } from './store.js'
import { createRunner } from './runner.js'

const cfg = loadConfig()
const app = express()
const store = createStore(cfg.dataDir)
const runner = createRunner(cfg.nodeExe, cfg.toolsDir)

const fail = (message: string) => ({ code: 1, message, data: null })

// 对应 ReportsController.StripProblemPrefix
const stripProblemPrefix = (s: string) => s.startsWith('问题：') ? s.slice(3) : s

// 对应 $"run-{DateTimeOffset.Now:yyyyMMdd-HHmmss}-{Guid.NewGuid().ToString("N")[..6]}"
function newRunId(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  const stamp = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
  return `run-${stamp}-${randomUUID().replace(/-/g, '').slice(0, 6)}`
}


// 【顺序不能反】Express 按注册顺序匹配，/:runId 放前面会把 "latest" 当成 runId。
// C# 的属性路由是字面量优先，所以它没有这个限制 —— 这是迁移里最容易漏的一条。
app.get('/api/reports/latest', (_req, res) => {
  const report = store.latest()
  if (!report) {
    // code 是业务码不是 HTTP 码：C# 的 ApiResult.Fail 是 code=1
    return res.status(404).json({ code: 1, message: '还没有任何一次检测记录', data: null })
  }
  res.json({ code: 0, message: 'ok', data: report })
})

app.get('/api/reports/:runId', (req, res) => {
  const report = store.get(req.params.runId)
  if (!report) {
    return res.status(404).json({
      code: 1,
      message: `找不到这份报告（runId: ${req.params.runId}）`,
      data: null,
    })
  }
  res.json({ code: 0, message: 'ok', data: report })
})

app.use(cors())
app.use(express.json({ limit: '1mb' }))

type ToolItem = {
  pageId?: string; status?: string; strength?: string; symptom?: string
  whyItMatters?: string; trust?: string; manualCheck?: string
  challengeForHuman?: string; detail?: string
}
type ToolOutput = {
  results?: ToolItem[]
  summary?: { total?: number; red?: number; yellow?: number; green?: number }
  error?: string
}

// 【必须排在 express.json() 后面】C# 模型绑定不看注册顺序，Express 看。
app.post('/api/reports', async (req, res) => {
  const raw = req.body?.projectPath
  if (typeof raw !== 'string' || !raw.trim()) {
    return res.status(400).json(fail('projectPath 不能为空'))
  }

  // C# Directory.Exists 不抛异常；Node 的 statSync 会，所以包一层，
  // 不然坏路径会变成 500，和原行为不一致。
  let isDir = false
  try { isDir = fs.statSync(raw).isDirectory() } catch { /* 当不存在 */ }
  if (!isDir) return res.status(400).json(fail(`目录不存在：${raw}`))

  const tool = await runner.run(raw)
  if (!tool.stdout.trim()) {
    return res.status(500).json(fail(`扫描工具没有输出。${tool.stderr}`))
  }

  let output: ToolOutput
  try { output = JSON.parse(tool.stdout) as ToolOutput }
  catch { return res.status(500).json(fail('扫描结果无法解析')) }
  if (!output || typeof output !== 'object') {
    return res.status(500).json(fail('扫描结果无法解析'))
  }
  if (output.error) {
    return res.status(400).json(fail(`扫描失败：${output.error}`))
  }

  const runId = newRunId()
  const s = output.summary ?? {}
  const report = {
    runId,
    title: '这次被拦下的东西',
    generatedAt: new Date().toISOString(),
    source: raw,
    summary: {
      total: s.total ?? 0, red: s.red ?? 0,
      yellow: s.yellow ?? 0, green: s.green ?? 0,
    },
    // C# 的属性都有默认空值/空集合，所以缺字段不能 undefined，必须补 ''
    items: (Array.isArray(output.results) ? output.results : []).map((r) => ({
      pageId: r.pageId ?? '', status: r.status ?? '', strength: r.strength ?? '',
      symptom: (r.symptom ?? '').startsWith('问题：')
        ? (r.symptom ?? '').slice(3) : (r.symptom ?? ''),
      whyItMatters: r.whyItMatters ?? '', trust: r.trust ?? '',
      manualCheck: r.manualCheck ?? '', challengeForHuman: r.challengeForHuman ?? '',
      detail: r.detail ?? '',
    })),
  }

  store.save(report)
  res.json({ code: 0, message: 'ok', data: { runId } })
})


// 字段是 status，和 Program.cs 里 new { status = "ok" } 完全一致。
// 前端 pingHealth 判断的正是 status === 'ok'，不是 online。
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() })
})

// 兜底 404：C# 由框架自动返回，Express 必须自己写。
// 信封形状照抄 ApiResult，前端错误态才不用改。
app.use((_req, res) => {
  res.status(404).json({ code: 1, message: 'not found', data: null })
})

const server = app.listen(cfg.port, '127.0.0.1', () => {
  const addr = server.address()
  const port = typeof addr === 'object' && addr ? addr.port : cfg.port

  // 【这一行替代了 Kestrel 的 "Now listening on: http://..."】
  // 不解析框架日志，自己打固定格式，backend.ts 抓它更可靠。
  console.log(`GRILL_LISTENING ${port}`)
})
