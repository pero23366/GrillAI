import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  defaultBookConfig,
  readBookConfigStrict,
} from '../lib/book-config.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const CHECK = path.resolve(HERE, '../check.mjs')

/** 解析 Hook 额外参数；路径由安装命令显式传入时优先使用 */
function parseCli(argv) {
  const options = { dataDir: null, bookPath: null, error: null }
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i]
    if (key === '--data-dir' || key === '--book') {
      const value = argv[++i]
      if (value === undefined || value.trim() === '') {
        return { ...options, error: `${key} 缺少路径参数` }
      }
      if (key === '--data-dir') options.dataDir = value
      else options.bookPath = value
    }
    // 其他参数忽略，避免未来调用方附加参数时把 Hook 打断
  }
  return options
}

function resolveDataDir(explicit) {
  if (explicit) return path.resolve(explicit)
  if (!process.env.APPDATA) return null
  return path.resolve(process.env.APPDATA, 'GrillAI', '数据')
}

function resolveBookPath(explicit) {
  if (explicit) return path.resolve(explicit)
  const candidates = [
    // 打包态：resources/tools/hook → resources/book/tier1.json
    path.resolve(HERE, '../../book/tier1.json'),
    // 开发态：程序/工具/hook → 数据/book/tier1.json
    path.resolve(HERE, '../../../数据/book/tier1.json'),
  ]
  return candidates.find((p) => fs.existsSync(p)) ?? null
}

/** 判据书只取 id 和 tools，交给共享配置模块校验和计算默认值 */
function readCriteria(bookPath) {
  let pages
  try {
    pages = JSON.parse(fs.readFileSync(bookPath, 'utf8'))
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    throw new Error(`读取判据书失败（${bookPath}）：${reason}`)
  }

  if (!Array.isArray(pages)) {
    throw new Error(`判据书必须是数组：${bookPath}`)
  }

  const seen = new Set()
  const criteria = pages.map((page, index) => {
    if (!page || typeof page !== 'object' || Array.isArray(page)) {
      throw new Error(`判据书第 ${index + 1} 条不是对象`)
    }
    if (typeof page.id !== 'string' || page.id.trim() === '') {
      throw new Error(`判据书第 ${index + 1} 条缺少有效 id`)
    }
    if (seen.has(page.id)) {
      throw new Error(`判据书存在重复 id：${page.id}`)
    }
    seen.add(page.id)

    if (page.tools !== undefined && !Array.isArray(page.tools)) {
      throw new Error(`判据 ${page.id} 的 tools 不是数组`)
    }
    const tools = page.tools ?? []
    if (tools.some((tool) => typeof tool !== 'string')) {
      throw new Error(`判据 ${page.id} 的 tools 只能包含字符串`)
    }

    return { id: page.id, tools }
  })

  if (criteria.length === 0) {
    throw new Error(`判据书没有判据条目：${bookPath}`)
  }
  return criteria
}

/**
 * 构建本次收工检查范围。
 * 配置缺失 → 使用默认名单；配置损坏/无法定位 → 返回 error，按放行处理。
 */
function buildHookScope(cli) {
  if (cli.error) return { error: cli.error }

  const dataDir = resolveDataDir(cli.dataDir)
  if (!dataDir) {
    return {
      error: '无法定位质疑之书配置目录：未传 --data-dir 且缺少 APPDATA',
    }
  }

  const bookPath = resolveBookPath(cli.bookPath)
  if (!bookPath || !fs.existsSync(bookPath)) {
    return { error: `找不到判据书 tier1.json：${bookPath ?? '未找到候选路径'}` }
  }

  let criteria
  try {
    criteria = readCriteria(bookPath)
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) }
  }

  const read = readBookConfigStrict({ dataDir, criteria })
  if (read.status === 'invalid' || read.status === 'unreadable') {
    return { error: `质疑之书配置不可用，本次放行：${read.reason}` }
  }

  const config = read.status === 'missing'
    ? defaultBookConfig(criteria)
    : read.config

  const enabled = new Set(config.enabledCriterionIds)
  const hooks = new Set(config.hookCriterionIds)

  // 只检查「判据启用 ∩ Hook 启用」，顺序沿用判据书
  const ids = criteria
    .filter((item) => enabled.has(item.id) && hooks.has(item.id))
    .map((item) => item.id)

  return { error: null, ids, bookPath }
}

function emptyResult(error) {
  const result = {
    results: [],
    summary: { total: 0, red: 0, yellow: 0, green: 0, block: false },
  }
  if (error) result.error = error
  return result
}

function runCheck(ids, bookPath) {
  const onlyArg = `--only=${ids.join(',')}`
  try {
    const out = execFileSync(
      process.execPath,
      [
        CHECK,
        '--project',
        projectRoot,
        '--book',
        bookPath,
        onlyArg,
        '--json'
      ],
      {
        encoding: 'utf8',
        timeout: 40000,                                          // 与 check.mjs 内部命令超时同量级
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    return JSON.parse(out)
  } catch (e) {
    // check.mjs 的 fail() 是"先输出合法 JSON、再 exit 1"，所以先试着从 stdout 里捞回来
    try {
      const data = JSON.parse(String(e.stdout || ''))
      if (data && data.summary) return data
    } catch { /* stdout 里也没有，走下面的兜底 */ }
    return emptyResult(e.message || '检查没跑成')
  }
}

const raw = fs.readFileSync(0, 'utf8')
let input = {}
try { input = JSON.parse(raw || '{}') } catch { process.exit(0) }

const second = input.stop_hook_active === true
const projectRoot = path.resolve(input.cwd || process.cwd())

const cli = parseCli(process.argv.slice(2))
const scope = buildHookScope(cli)

const data = scope.error
  ? emptyResult(scope.error)
  : scope.ids.length === 0
    ? emptyResult()
    : runCheck(scope.ids, scope.bookPath)

// 落盘：给前端读的，不是给人读的。一次会话两份，first 与 final
function writeCheck(phase) {
  const dir = path.join(projectRoot, '.grill')
  fs.mkdirSync(dir, { recursive: true })
  const payload = {
    phase,                                                     // 'first' | 'final'
    checkedAt: new Date().toISOString(),                       // ISO 存，本地时间由前端转
    projectPath: projectRoot,
    sessionId: input.session_id ?? null,                       // 同会话后续轮次靠它归组
    generationId: input.generation_id ?? null,
    results: data.results ?? [],
    summary: data.summary ?? { total: 0, red: 0, yellow: 0, green: 0, block: false },
  }
  if (data.error) payload.error = data.error                    // 有错就带上，前端据此显示"没判成"
  if (phase === 'first') {
    const prev = path.join(dir, 'check-final.json')
    try {
      if (fs.existsSync(prev)) {
        const old = JSON.parse(fs.readFileSync(prev, 'utf8'))
        // 同一个 generation 才留（正常流程不会出现，纯防御）；换了轮次就删
        const sameGen = old.generationId && payload.generationId && old.generationId === payload.generationId
        if (!sameGen) fs.unlinkSync(prev)
      }
    } catch { /* 删不掉也不能挡住 first 落盘，前端还有 generationId 可以对 */ }
  }

  const file = phase === 'final' ? 'check-final.json' : 'check-first.json'
  fs.writeFileSync(path.join(dir, file), JSON.stringify(payload, null, 2), 'utf8')
}

try { writeCheck(second ? 'final' : 'first') } catch { /* 写不进去也不能影响拦截 */ }

// 第二次：只记录，永不拦。规则是"只改一次"，改完什么样就照实记下来
if (second) process.exit(0)

if (!data.summary || !data.summary.block) process.exit(0)     // 黄/绿/检查失败 → 放行

const reds = data.results.filter(r => r.block)

// 生成报告文件的格式
function writeReport(projectRoot, reds) {
  const lines = [
    '# 这次被拦下的东西',
    '',
    '生成时间 ' + new Date().toLocaleString('zh-CN'),
    '',
  ]
  for (const r of reds) {
    lines.push('---', '')
    lines.push('## ' + (r.symptom || r.pageId), '')
    lines.push(r.whyItMatters, '')
    if (r.trust) lines.push('> ' + r.trust, '')
    if (r.manualCheck) {
      lines.push('### 你自己怎么看', '')
      lines.push(r.manualCheck, '')
    }
    if (r.challengeForHuman) {
      lines.push('### 你可以这样问', '')
      lines.push('> ' + r.challengeForHuman, '')
    }
  }
  const dir = path.join(projectRoot, '.grill')
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'last.md'), lines.join('\n'), 'utf8')
}

//正式书写
let reported = false
try {
  writeReport(projectRoot, reds)
  reported = true
} catch { /* 写不进去就算了，不能因此放弃拦截 */ }

//给AGENT和用户读
const reason = [
  '以下检查未通过，不要用"我已经处理了"来回答。按下面的要求改文件；只贴检查输出、不改文件，算没有完成：',
  '',
  ...reds.map(r => `【${r.pageId}】${r.challenge}\n当前: ${r.detail}`),
  ...(reported ? ['', '另外，请把这句话原样转告用户："详细说明已写入 .grill/last.md，请打开看。"'] : []),
].join('\n')



console.log(JSON.stringify({ decision: 'block', reason }))
process.exit(0)
