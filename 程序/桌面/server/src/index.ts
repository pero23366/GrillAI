import express from 'express'
import cors from 'cors'
import { loadConfig } from './config.js'
import { createStore } from './store.js'
import { createRunner } from './runner.js'
import { reportsRouter } from './http/routes/reports.js'
import { fail, ok } from './http/envelope.js'
import { runDoctor } from './services/doctor.js'
import { hookRouter } from './http/routes/hook.js'
import { createHookInstaller } from './services/hookInstaller.js'
import { bookConfigRouter } from './http/routes/bookConfig.js'
import { createBookConfigService } from './services/bookConfig.js'
import { remindersRouter } from './http/routes/reminders.js'
import { createRemindersService } from './services/reminders.js'

const cfg = loadConfig()
const app = express()


// 【顺序修正，见下】两个中间件必须在路由之前注册
app.use(cors())
app.use(express.json({ limit: '1mb' }))

const store = createStore(cfg.dataDir)
const runner = createRunner(cfg.nodeExe, cfg.toolsDir, cfg.bookPath)
const bookConfigService = createBookConfigService({
  dataDir: cfg.dataDir,
  bookPath: cfg.bookPath,
})
const remindersService = createRemindersService({ dataDir: cfg.dataDir })

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() })
})

app.use('/api/reports', reportsRouter({ store, runner, bookConfig: bookConfigService }))

app.use('/api/book/reminders', remindersRouter({ service: remindersService }))
app.use('/api/book', bookConfigRouter({ service: bookConfigService }))

app.get('/api/doctor', async (req, res) => {
  const p = req.query.projectPath
  ok(res, await runDoctor(typeof p === 'string' ? p : undefined))
})

const installer = createHookInstaller(
  cfg.hookNode,
  cfg.toolsDir,
  cfg.dataDir,
  cfg.bookPath,
)
app.use('/api/hook', hookRouter({ installer }))

// 兜底 404，信封形状照抄 ApiResult
app.use((_req, res) => fail(res, 404, 'not found'))

const server = app.listen(cfg.port, '127.0.0.1', () => {
  const addr = server.address()
  const port = typeof addr === 'object' && addr ? addr.port : cfg.port
  console.log(`GRILL_LISTENING ${port}`)
})
