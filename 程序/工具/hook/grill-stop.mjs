import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const CHECK = path.resolve(HERE, '../check.mjs')

const raw = fs.readFileSync(0, 'utf8')       // ← 关键：同步读完 stdin

let input = {}
try { input = JSON.parse(raw || '{}') } catch { process.exit(0) }

if (input.stop_hook_active === true) process.exit(0)

const projectRoot = input.cwd || process.cwd()

let out = ''
try {
  out = execFileSync('node', [CHECK, '--project', projectRoot, '--json'], {
    encoding: 'utf8',
    timeout: 40000,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
} catch { process.exit(0) }

let data
try { data = JSON.parse(out) } catch { process.exit(0) }
if (!data.summary || !data.summary.block) process.exit(0)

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
  '以下检查未通过，不要用"我已经处理了"来回答，按下面的要求执行并贴出输出：',
  '',
  ...reds.map(r => `【${r.pageId}】${r.challenge}\n当前: ${r.detail}`),
  ...(reported ? ['', '另外，请把这句话原样转告用户："详细说明已写入 .grill/last.md，请打开看。"'] : []),
].join('\n')



console.log(JSON.stringify({ decision: 'block', reason }))
process.exit(0)
