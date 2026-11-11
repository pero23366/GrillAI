import fs from 'node:fs'
import path from 'node:path'

const pages = JSON.parse(fs.readFileSync('./book/tier1.json', 'utf8'))
const ALLOWED_PASSON = { regex: ['no-match'], command: ['exit-0', 'exit-nonzero'] }
const STRENGTH = ['strong', 'medium', 'weak']

console.log('===== 1. 字段校验 =====')
console.log('页数:', pages.length)
let bad = 0
for (const p of pages) {
  const errs = []
  if (!/^sec-[a-z0-9-]+$/.test(p.id)) errs.push('id 命名不规范')
  if (!STRENGTH.includes(p.strength)) errs.push('strength 非法: ' + p.strength)
  if (!ALLOWED_PASSON[p.verdict?.type]) errs.push('verdict.type 非法: ' + p.verdict?.type)
  else if (!ALLOWED_PASSON[p.verdict.type].includes(p.verdict.passOn))
    errs.push('passOn 非法: ' + JSON.stringify(p.verdict.passOn))
  if (!p.symptom || !p.challengeForHuman || !p.challengeForAgent) errs.push('文案字段缺失')
  if (p.verdict.type === 'regex') {
    if (!p.verdict.spec || !p.verdict.scope) errs.push('regex 型缺 spec/scope')
    else {
      try {
        new RegExp(p.verdict.spec, p.verdict.flags ?? '')
      } catch (e) {
        errs.push('正则编译失败: ' + e.message)
      }
    }
  }
  if (errs.length) {
    bad++
    console.log('  X', p.id, '->', errs.join(' / '))
  }
}
console.log(bad === 0 ? '  OK 全部合法' : `  ${bad} 页有问题`)

function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name)
    if (e.isDirectory()) walk(full, acc)
    else acc.push(full)
  }
  return acc
}

const exts = (scope) => {
  const m = scope.match(/\{([^}]+)\}/)
  if (m) return m[1].split(',').map((s) => '.' + s.trim())
  const one = scope.match(/\.([a-z]+)\*?$/)
  return one ? ['.' + one[1]] : []
}

console.log('\n===== 2. 在真实项目上试跑（只跑 regex 型）=====')
const TARGET = '../前端/src'
const allFiles = walk(TARGET)
console.log('目标目录:', TARGET, '共', allFiles.length, '个文件\n')

for (const p of pages) {
  if (p.verdict.type !== 'regex') {
    console.log(`[跳过] ${p.id}  (command 型)`);
    continue
  }
  const want = exts(p.verdict.scope)
  const files = allFiles.filter((f) => want.length === 0 || want.includes(path.extname(f)))
  const re = new RegExp(p.verdict.spec, p.verdict.flags ?? '')
  const hits = []
  for (const f of files) {
    const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)
    lines.forEach((line, i) => {
      if (re.test(line)) hits.push(`${f}:${i + 1}  ${line.trim().slice(0, 70)}`)
    })
  }
  const tag = hits.length === 0 ? 'green' : p.strength === 'strong' ? 'RED(会拦)' : 'RED(只提示)'
  console.log(`[${tag}] ${p.id}  (${p.strength})  命中 ${hits.length} 处`)
  hits.slice(0, 3).forEach((h) => console.log('      ' + h))
}
