import { Router } from 'express'
import fs from 'node:fs'
import { randomUUID } from 'node:crypto'
import { ok, fail } from '../envelope.js'
import type { Store } from '../../store.js'
import type { Runner } from '../../runner.js'
import type { BookConfigService } from '../../services/bookConfig.js'


// 【注意 .js 后缀】Node16 模块解析要求 ESM 写 .js，即便源文件是 .ts。
// 只服务本路由的类型，留在这里，不往上提到全局 types。
type ToolItem = {
  pageId?: string; status?: string; strength?: string; symptom?: string
  whyItMatters?: string; trust?: string; manualCheck?: string
  challengeForHuman?: string; detail?: string
  missingTools?: unknown
}
type ToolOutput = {
  results?: ToolItem[]
  summary?: { total?: number; red?: number; yellow?: number; green?: number }
  error?: string
}

const stripProblemPrefix = (s: string) => (s.startsWith('问题：') ? s.slice(3) : s)

// 只接受非空字符串数组；空数组、混入非字符串都视为没有缺工具
function readMissingTools(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined
  const tools = value.filter((v): v is string => typeof v === 'string' && v.trim() !== '')
  return tools.length > 0 ? tools : undefined
}

// 对应 $"run-{yyyyMMdd-HHmmss}-{Guid.NewGuid().ToString("N")[..6]}"
function newRunId(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  const stamp = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
  return `run-${stamp}-${randomUUID().replace(/-/g, '').slice(0, 6)}`
}

// 依赖由外面传进来：store/runner 仍然只在 index.ts new 一次，
// store.ts 里"单例靠约定"那条不会被打破。
export function reportsRouter(deps: { store: Store; runner: Runner; bookConfig: BookConfigService }) {
  const r = Router()

    // 顺序不能反：/:runId 在前会把 "latest" 当 runId
  r.get('/latest', (req, res) => {
    // 带 projectPath：返回该项目最近一份体检页报告；
    // 没匹配返回 null（200），让前端显示“还没查过”，不算错误。
    if ('projectPath' in req.query) {
      const raw = req.query.projectPath
      const projectPath = typeof raw === 'string' ? raw.trim() : ''
      ok(res, projectPath ? deps.store.latestFor(projectPath) : null)
      return
    }

    // 不带项目：保持原行为，返回全局最新
    const report = deps.store.latest()
    if (!report) return fail(res, 404, '还没有任何一次检测记录')
    ok(res, report)
  })


  r.get('/:runId', (req, res) => {
    const report = deps.store.get(req.params.runId)
    if (!report) return fail(res, 404, `找不到这份报告（runId: ${req.params.runId}）`)
    ok(res, report)
  })

  r.post('/', async (req, res) => {
    const raw = req.body?.projectPath
    if (typeof raw !== 'string' || !raw.trim()) {
      fail(res, 400, 'projectPath 不能为空')
      return
    }

    // C# 的 Directory.Exists 不抛异常，statSync 会 → 包一层
    let isDir = false
    try { isDir = fs.statSync(raw).isDirectory() } catch { /* 当不存在 */ }
    if (!isDir) { fail(res, 400, `目录不存在：${raw}`); return }

    // 每次体检都重新读取，确保刚在质疑之书里改过的判据立即生效
    let enabledCriterionIds: string[]
    try {
      enabledCriterionIds =
        deps.bookConfig.getConfig().config.enabledCriterionIds
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      fail(res, 500, `读取质疑之书配置失败：${reason}`)
      return
    }

    const tool = await deps.runner.run(raw, enabledCriterionIds)

    if (!tool.stdout.trim()) {
      fail(res, 500, `扫描工具没有输出。${tool.stderr}`)
      return
    }

    let output: ToolOutput
    try { output = JSON.parse(tool.stdout) as ToolOutput }
    catch { fail(res, 500, '扫描结果无法解析'); return }
    if (!output || typeof output !== 'object') { fail(res, 500, '扫描结果无法解析'); return }
    if (output.error) { fail(res, 400, `扫描失败：${output.error}`); return }

    const runId = newRunId()
    const s = output.summary ?? {}
    deps.store.save({
      runId,
      title: '这次被拦下的东西',
      generatedAt: new Date().toISOString(),
      source: raw,
      summary: { total: s.total ?? 0, red: s.red ?? 0, yellow: s.yellow ?? 0, green: s.green ?? 0 },
      items: (Array.isArray(output.results) ? output.results : []).map((i) => {
        const missingTools = readMissingTools(i.missingTools)
        return {
          pageId: i.pageId ?? '', status: i.status ?? '', strength: i.strength ?? '',
          symptom: stripProblemPrefix(i.symptom ?? ''), whyItMatters: i.whyItMatters ?? '',
          trust: i.trust ?? '', manualCheck: i.manualCheck ?? '',
          challengeForHuman: i.challengeForHuman ?? '', detail: i.detail ?? '',
          ...(missingTools ? { missingTools } : {}),
        }
      }),
    })

    ok(res, { runId })
  })

    return r
  }
