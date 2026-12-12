// 探针 v2：第一次拦一下，用来观察"被拦之后，宿主第二次送进来什么"
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))   // 标记文件放在 hook 目录，不污染用户项目
const LOG = 'D:/hook-probe.log'

const raw = fs.readFileSync(0, 'utf8')                      // 先读 stdin：读得慢宿主会一直等，日志写在后面
let input = {}
try { input = JSON.parse(raw || '{}') } catch { /* 解析不了也要继续记日志 */ }

const flags = `.stop_hook_active=${input.stop_hook_active}.loop_count=${input.loop_count}`   // 这一轮要验证的三个值

fs.appendFileSync(LOG, [
  '',
  `[ENTER] ${new Date().toISOString()}`,
  `[FLAGS] stop_hook_active=${input.stop_hook_active} loop_count=${input.loop_count} session=${input.session_id}`,
  `[STDIN] ${raw}`,
].join('\n'))

// 每个会话只拦一次。哪怕宿主永远不送 stop_hook_active=true，
// 也只会多一轮，不会把对话拖成死循环 —— 这是探针自己的安全阀
const marker = path.join(HERE, `.spike-${input.session_id || 'unknown'}`)

if (fs.existsSync(marker)) {
  fs.appendFileSync(LOG, `[RELEASE] 本会话已拦过一次，这次放行\n`)
  process.exit(0)                                            // exit 0 且不输出 decision，就是放行
}

fs.writeFileSync(marker, new Date().toISOString())
fs.appendFileSync(LOG, `[BLOCK] 第一次，输出 block\n`)
console.log(JSON.stringify({ decision: 'block', reason: '探针测试：随便回一句"收到"就行。' }))   // block 的唯一出口
process.exit(0)