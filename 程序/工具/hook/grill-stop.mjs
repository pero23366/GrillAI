import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const CHECK = path.resolve(HERE, '../check.mjs')

const raw = fs.readFileSync(0, 'utf8')       // ← 关键：同步读完 stdin

let input = {}
try { input = JSON.parse(raw || '{}') } catch { process.exit(0) }

const second = input.stop_hook_active === true

const projectRoot = path.resolve(input.cwd || process.cwd())

function runCheck() {
  try {
    const out = execFileSync('node', [CHECK, '--project', projectRoot, '--json'], {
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
    return {
      results: [],
      summary: { total: 0, red: 0, yellow: 0, green: 0, block: false },
      error: e.message || '检查没跑成',
    }
  }
}

const data = runCheck()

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
