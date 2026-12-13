import fs from 'node:fs'
import path from 'node:path'
import { execFileSync, spawn, type ChildProcess } from 'node:child_process'
import { randomUUID } from 'node:crypto'

export type AgentEvent =
  | { type: 'start'; sessionId: string }
  | { type: 'stdout'; sessionId: string; line: string }   // 一行原始 JSON
  | { type: 'stderr'; sessionId: string; data: string }
  | { type: 'exit'; sessionId: string; code: number | null }
  | { type: 'error'; sessionId: string; message: string }

type Emit = (e: AgentEvent) => void

type Cli = { file: string; shell: boolean }

interface Session {
  sessionId: string
  child: ChildProcess
  stopping: boolean
  settled: boolean
}
//流式日志清洗与分类器
type LineKind = 'keep' | 'drop' | 'bad'
function classify(line: string): LineKind {
  let o: any
  try { o = JSON.parse(line) } catch { return 'bad' }
  if (!o || typeof o !== 'object') return 'bad'
  switch (o.type) {
    case 'system': return o.subtype === 'init' ? 'keep' : 'drop'  // usage_update 太吵
    case 'assistant':
    case 'user':
    case 'result': return 'keep'
    default: return 'drop'
  }
}

// 通过各种方式寻找 codebuddy 可执行文件的候选路径
// GUI 启动的 Electron 里 PATH 往往比终端少，所以不能只靠 `where`
function candidates(): string[] {
  const out: string[] = []
  if (process.env.GRILL_AGENT_CLI) out.push(process.env.GRILL_AGENT_CLI)
  try {
    const which = process.platform === 'win32' ? 'where' : 'which'
    const text = execFileSync(which, ['codebuddy'], { encoding: 'utf8' })
    out.push(...text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean))
  } catch { /* PATH 里没有，继续找 */ }
  const appData = process.env.APPDATA
  const local = process.env.LOCALAPPDATA
  if (appData) {
    out.push(path.join(appData, 'npm', 'codebuddy.exe'))
    out.push(path.join(appData, 'npm', 'codebuddy.cmd'))
  }
  if (local) {
    out.push(path.join(local, 'Programs', 'CodeBuddy', 'codebuddy.exe'))
    out.push(path.join(local, 'Programs', 'CodeBuddy', 'CodeBuddy.exe'))
  }
  // .exe 优先：能直接 spawn；.cmd 必须过 shell，参数转义更容易炸
  const rank = (p: string) => /\.exe$/i.test(p) ? 0 : /\.(cmd|bat)$/i.test(p) ? 1 : 2
  return out.sort((a, b) => rank(a) - rank(b))
}
//确定真的在哪里，返回执行方法
function resolveCli(): Cli | null {
  for (const p of candidates()) {
    try { if (!fs.statSync(p).isFile()) continue } catch { continue }
    return /\.(cmd|bat)$/i.test(p) ? { file: p, shell: true } : { file: p, shell: false }
  }
  return null
}

//agent启动一次任务
export function createAgentRunner(emit: Emit) {
  let session: Session | null = null

  function finish(s: Session, code: number | null) {
    //幂等性防重入
    if (s.settled) return
    s.settled = true
    // 解放内存
    if (session?.sessionId === s.sessionId) session = null
    emit({ type: 'exit', sessionId: s.sessionId, code })
  }
  function start(input: { projectPath: string; prompt: string }): { sessionId: string } {
    // 单会话：两个进程同时改一个项目，日志、锁、报告都会打架
    if (session) throw new Error('已经有一个会话在跑，先停止它')

    const root = path.resolve(input.projectPath.trim())
    let isDir = false
    try { isDir = fs.statSync(root).isDirectory() } catch { /* 当不存在 */ }
    if (!isDir) throw new Error(`目录不存在：${root}`)

    const prompt = input.prompt.trim()
    if (!prompt) throw new Error('任务不能为空')
    // -p 是把任务当命令行参数传的，换行会被 cmd 截断
    if (/[\r\n]/.test(prompt)) throw new Error('任务里不能有换行')

    const cli = resolveCli()
    if (!cli) throw new Error('找不到 CodeBuddy CLI。先装好，或在环境变量 GRILL_AGENT_CLI 里写完整路径')

    const sessionId = randomUUID()
    // --max-turns 必须够复检：spike 里给 3，第二次 Stop 直接被砍断
    const args = [
      '-p', prompt,
      '--output-format', 'stream-json',
      '--max-turns', '30',
      '--permission-mode', 'default',
      '--session-id', sessionId,
    ]

    const child = spawn(cli.file, args, {
      cwd: root,
      windowsHide: true,
      shell: cli.shell,
      env: { ...process.env },   // hook 要靠 PATH 找到 git bash
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    const s: Session = { sessionId, child, stopping: false, settled: false }
    session = s
    emit({ type: 'start', sessionId })

    let buf = ''
    let bad = 0

    child.stdout?.setEncoding('utf8')
    child.stdout?.on('data', (chunk: string) => {
      buf += chunk
      let i: number
      // 必须按行切：一个 chunk 可能是半行，按 chunk parse 会随机失败
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim()
        buf = buf.slice(i + 1)
        if (!line) continue
        const kind = classify(line)
        if (kind === 'keep') emit({ type: 'stdout', sessionId, line })
        if (kind === 'bad') {
          bad += 1
          if (bad === 20) emit({ type: 'error', sessionId, message: 'CLI 输出不是逐行 JSON，--output-format 可能没生效' })
        }
      }
    })

     child.stderr?.setEncoding('utf8')
    child.stderr?.on('data', (data: string) => emit({ type: 'stderr', sessionId, data }))

    child.on('error', (e) => {
      emit({ type: 'error', sessionId, message: e.message })
      finish(s, null)
    })

      // close 才保证 stdio 关完；exit 可能早于最后一批数据
    child.on('close', (code) => {
      const tail = buf.trim()
      if (tail && classify(tail) === 'keep') emit({ type: 'stdout', sessionId, line: tail })
      finish(s, code)
    })
    
      return { sessionId }
  }

  function stop(sessionId: string): void {
    const s = session
    if (!s || s.sessionId !== sessionId || s.stopping) return
    s.stopping = true
    const pid = s.child.pid
    if (!pid) { try { s.child.kill() } catch { /* 已经没了 */ } return }
    const k = spawn('taskkill', ['/PID', String(pid), '/T', '/F'], { windowsHide: true })
    k.on('error', () => { try { s.child.kill() } catch { /* 已经没了 */ } })
  }

   // 应用退出时统一清理，不能把子进程留给任务管理器
  function disposeAll(): void {
    const s = session
    if (!s) return
    const pid = s.child.pid
    if (pid) spawn('taskkill', ['/PID', String(pid), '/T', '/F'], { windowsHide: true })
    else { try { s.child.kill() } catch { /* 已经没了 */ } }
  }

  return { start, stop, disposeAll, resolveCli }
}

export type AgentRunner = ReturnType<typeof createAgentRunner>