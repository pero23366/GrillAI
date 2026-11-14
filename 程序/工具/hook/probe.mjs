// 探针：只记录，不拦截。用来确认真实输入长什么样。
import fs from 'node:fs'

const LOG = 'D:/hook-probe.log'

fs.appendFileSync(LOG, `\n[ENTER] ${new Date().toISOString()}\n`)

const raw = fs.readFileSync(0, 'utf8')

fs.appendFileSync(LOG, `[STDIN] ${raw}\n`)

process.exit(0)
