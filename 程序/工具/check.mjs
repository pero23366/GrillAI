//对工具的配置
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path';
import { fileURLToPath } from 'node:url';



const HERE = path.dirname(fileURLToPath(import.meta.url));
const BOOK_CANDIDATES = [
  path.resolve(HERE, '../book/tier1.json'),
  path.resolve(HERE, '../../数据/book/tier1.json'),
]
const DEFAULT_BOOK = BOOK_CANDIDATES.find((p) => fs.existsSync(p)) ?? BOOK_CANDIDATES[1]

// console.log('脚本所在目录:', HERE);
// console.log('默认书路径 :',DEFAULT_BOOK)

//parseArgs 存在的意义：让同一个脚本，被不同的人、以不同的方式调用，是目录级别
function parseArgs(argv) {

  const args = {
    project: '.', book: DEFAULT_BOOK, json: false, only: null,
    onlyParseError: null,
  }

  for (let i = 0; i < argv.length; i++) {
    const key = argv[i]
    if (key === '--project') args.project = argv[++i]
    //调用工具在对应工作区的文件夹工作
    else if (key === '--book') args.book = argv[++i]
    //不同页码
    else if (key === '--json') args.json = true
    //记录命中结果

    //把命令行参数解析进 args.only
    //支持两种写法
    //写法 1：--only=sec-hardcoded-key
    else if (key === '--json') args.json = true
    //写法 2：--only sec-hardcoded-key
    //只检查指定判据；--only= 表示明确空名单
    else if (key === '--only') {
      const value = argv[++i]
      if (value === undefined || value.startsWith('--')) {
        args.onlyParseError = '--only 后必须提供判据 id，空名单请使用 --only='
      } else {
        args.only = value
      }
    }
    else if (key.startsWith('--only=')) {
      args.only = key.slice('--only='.length)
    }
  }
  return args
}



//利用正则（目前的文件量，正则为优），作为实现 功能匹配文件 的材料，
function globToRegex(glob) {
  let g = glob
    .replace(/\{([^{}]*)\}/g, (_, inner) => '(' + inner.split(',').join('|') + ')')
    .replace(/[.]/g, '\\.')
    .replace(/\x2a\x2a\//g, '@@SLASH@@')
    .replace(/\x2a\x2a/g, '@@ALL@@')
    .replace(/\x2a/g, '[^/]*')
    .replace(/@@SLASH@@/g, '(?:[^/]*/)*')
    .replace(/@@ALL@@/g, '.*')
  return new RegExp('^' + g + '$')
}





//利用递归让程序能够遍历整个项目目录，获取所有文件的路径，是文件级别
function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'dist') continue
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(fullPath, out)
    else out.push(fullPath)
  }
  return out;
}

//1.筛子只认相对路径2.把正则的/转换为\
//绝对路径 → 相对路径
function toRel(projectRoot, fullPath) {
  return path.relative(projectRoot, fullPath).replace(/\\/g, '/')
}
function pickFile(files, projectRoot, scope) {
  const regex = globToRegex(scope)
  return files
    .map(f => ({ full: f, rel: toRel(projectRoot, f) }))
    .filter(f => regex.test(f.rel))

}



//真正的执行器，去使用书的配置，去匹配项目的文件
//扫描型
function scanRegex(verdict, targets) {
  if (typeof verdict.spec !== 'string') {
    throw new Error(`判据缺少 spec 字段: ${JSON.stringify(verdict)}`)
  }
  const flags = (verdict.flags ?? '').replace('g', '')
  const re = new RegExp(verdict.spec, flags)
  const hits = [];

  for (const target of targets) {
    const lines = fs.readFileSync(target.full, 'utf8').split('\n')
    for (let i = 0; i < lines.length; i++) {
      if (re.test(lines[i])) {
        hits.push({ file: target.rel, line: i + 1, text: lines[i].trim() })
      }
    }
  }
  return hits;
}
//命令行
function runCommand(verdict, projectRoot) {
  try {
    execSync(verdict.spec, {
      cwd: projectRoot,
      encoding: 'utf8',
      timeout: 15000,
      stdio: 'pipe',
    })
    return { code: 0, output: '', timeout: false }
  } catch (e) {
    if (e.signal) {
      return { code: null, output: '', timeout: true }
    }
    return {
      code: typeof e.status === 'number' ? e.status : 1,
      output: (e.stdout || '') + (e.stderr || ''),
      timeout: false,
    }
  }
}

// 工具探测：node 就是当前跑体检的进程，视为始终可用；
// npm / git 实际执行一次版本命令，失败或超时都算未安装。
// 同一进程内缓存，避免每条判据重复探测。
const TOOL_PROBES = {
  npm: 'npm -v',
  git: 'git --version',
}
const toolProbeCache = new Map()

function hasTool(tool) {
  if (tool === 'node') return true
  if (toolProbeCache.has(tool)) return toolProbeCache.get(tool)

  const cmd = TOOL_PROBES[tool]
  if (!cmd) {
    // 书里出现未知工具，不能假装它存在
    toolProbeCache.set(tool, false)
    return false
  }

  let ok = false
  try {
    execSync(cmd, {
      encoding: 'utf8',
      timeout: 3000,
      stdio: 'pipe',
      windowsHide: true,
    })
    ok = true
  } catch {
    ok = false
  }
  toolProbeCache.set(tool, ok)
  return ok
}

/** 某条判据需要的工具里，当前缺失的都有哪些 */
function missingToolsFor(page) {
  const required = Array.isArray(page.tools) ? page.tools : []
  return required.filter((tool) => !hasTool(tool))
}


//结果可视化
function judgeRegex(verdict, hits, targetCount) {
  if (targetCount === 0) return 'yellow'
  if (verdict.passOn === 'no-match') return hits.length === 0 ? 'green' : 'red'
  return 'yellow'
}

// 命令型判据：不仅要判颜色，还要说清"为什么是这个颜色"。
// 原来只返回 status，调用方只能拿退出码当理由，
// 于是"网络挂了判不了"和"退出码 1 真有问题"在书里长得一模一样。
function judgeCommand(verdict, r) {
  if (r.timeout) return { status: 'yellow', detail: '超时（这条没判成）' }

  if (verdict.unknownIfOutputMatches) {
    const re = new RegExp(verdict.unknownIfOutputMatches, 'i')
    // 输出里出现网络/端点错误 → 工具自己没跑成，不能当结论用
    if (re.test(r.output || '')) {
      return { status: 'yellow', detail: '判不了 · 命令没跑成（网络或端点出错）' }
    }
  }

  // 到了这里退出码才是真的判据
  if (verdict.passOn === 'exit-0') {
    return { status: r.code === 0 ? 'green' : 'red', detail: '退出码 ' + r.code }
  }
  if (verdict.passOn === 'exit-nonzero') {
    return { status: r.code !== 0 ? 'green' : 'red', detail: '退出码 ' + r.code }
  }

  // passOn 写错了，不猜，判不了
  return { status: 'yellow', detail: '判不了 · 这条没有明确的通过条件' }
}


function shouldBlock(status) {
  return status === 'red'
}
//--json 模式下，出错也要输出合法 JSON
function fail(msg, jsonMode) {
  if (jsonMode) {
    console.log(JSON.stringify({
      results: [],
      summary: { total: 0, red: 0, yellow: 0, green: 0, block: false },
      error: msg,
    }))
  } else {
    console.error('[失败]', msg)
  }
  process.exit(1)
}





//对工具去使用书的配置

//排除边界情况，保证项目路径和书路径存在

function main() {
  const args = parseArgs(process.argv.slice(2))
  const projectRoot = path.resolve(args.project)
  const bookPath = path.resolve(args.book)

  if (!fs.existsSync(projectRoot)) fail('项目路径不存在: ' + projectRoot, args.json)
  if (!fs.existsSync(bookPath)) fail('书不存在: ' + bookPath, args.json)


  const pages = JSON.parse(fs.readFileSync(bookPath, 'utf8'))

  //解析错误直接失败
  if (args.onlyParseError) {
    fail(args.onlyParseError, args.json)
  }
  //默认选全部
  let selectedPages = pages
  //只有传了 --only 才过滤
  if (args.only !== null) {
    const ids = args.only === ''
      ? []
      : [...new Set(args.only.split(',').map((id) => id.trim()).filter(Boolean))]
    //校验未知判据
    const knownIds = new Set(pages.map((page) => page.id))
    const unknownIds = ids.filter((id) => !knownIds.has(id))

    if (unknownIds.length > 0) {
      fail('--only 包含未知判据：' + unknownIds.join('、'), args.json)
    }
    //按书中顺序过滤
    const chosen = new Set(ids)
    // 保持书中的顺序，不受参数顺序和重复项影响
    selectedPages = pages.filter((page) => chosen.has(page.id))
  }


  // console.log('OK 执行器就绪')
  // console.log('   项目 :', projectRoot)
  // console.log('   书   :', bookPath)
  // console.log('   页数 :', pages.length)

  const files = walk(projectRoot)

  //运行区
  //对应工具匹配对对应功能
  //hook要求纯JSON，必须完整输出
  const results = []
  for (const page of selectedPages) {

    const v = page.verdict
    const strength = page.strength ?? 'medium'
    let status = 'yellow'
    let detail = ''
    let hits = []

    const missing = page.requires && !fs.existsSync(path.join(projectRoot, page.requires))
    const missingTools = missingToolsFor(page)

    if (missingTools.length > 0) {
      status = 'yellow'
      detail = `缺少 ${missingTools.join('、')}，这条未执行`
    }
    else if (missing) {
      status = 'yellow'
      detail = `缺少 ${page.requires}，这条判不了`
    }

    else if (v.type === 'regex') {
      const targets = pickFile(files, projectRoot, v.scope)
      hits = scanRegex(v, targets)
      status = judgeRegex(v, hits, targets.length)
      detail = targets.length === 0
        ? `没有文件匹配 ${v.scope}，这条判不了`
        : `${targets.length} 个文件，命中 ${hits.length} 处`
      if (hits.length > 0) detail += `  例: ${hits[0].file}:${hits[0].line}`
    } else if (v.type === 'command') {
      const r = runCommand(v, projectRoot)
      const judged = judgeCommand(v, r)
      status = judged.status
      detail = judged.detail
    } else {
      detail = '未知类型 ' + v.type
    }

    const item={
      pageId: page.id,
      status,
      block: shouldBlock(status),
      strength,
      detail,
      hits: hits.map(h => ({ file: h.file, line: h.line })),
      trust: page.trust ?? '',
      symptom: page.symptom ?? '',
      whyItMatters: page.whyItMatters ?? '',
      manualCheck: page.manualCheck ?? '',
      challenge: page.challengeForAgent,
      challengeForHuman: page.challengeForHuman ?? '',
    }
    if (missingTools.length > 0) item.missingTools = missingTools
    results.push(item)
  }

  const summary = {
    total: results.length,
    red: results.filter(r => r.status === 'red').length,
    yellow: results.filter(r => r.status === 'yellow').length,
    green: results.filter(r => r.status === 'green').length,
    block: results.some(r => r.block),
  }


  //给agent的输出，json格式，便于agent解析
  if (args.json) {
    console.log(JSON.stringify({ results, summary }, null, 2))
  }

  //给人看的输出，表格格式，便于人解析
  else {
    console.log('')
    for (const r of results) {
      console.log(
        ' ',
        r.status.toUpperCase().padEnd(6),
        r.pageId.padEnd(26),
        '(' + r.strength + ')',
        r.block ? '⛔ 会拦' : '     ',
        r.detail,
      )
    }
    console.log('')
    console.log(
      `汇总: ${summary.red} 红 / ${summary.yellow} 黄 / ${summary.green} 绿`,
      summary.block ? '→ 会拦住 agent' : '→ 放行',
    )
  }



}
main();
