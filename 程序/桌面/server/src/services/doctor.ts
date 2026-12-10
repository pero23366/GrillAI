import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const TIMEOUT_MS = 2000
type Raw = { code: number; out: string }

// 对应 Doctor.ProbeAsync：跑一条命令，2 秒拿不到就当"没装"
function runProbe(exe: string, args: string): Promise<Raw> {
  return new Promise((resolve) => {
    // Windows 上 node/npm 是 .cmd 包装，直接 spawn 会 ENOENT —— C# 也是套 cmd /c
    const child = process.platform === 'win32'
      ? spawn('cmd.exe', ['/c', `${exe} ${args}`], { windowsHide: true })
      : spawn(exe, args.split(/\s+/), { windowsHide: true })

    let out = ''
    let settled = false
    let timer: ReturnType<typeof setTimeout>

    const finish = (r: Raw) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(r)
    }

    child.stdout.setEncoding('utf8')
    child.stdout.on('data', (c: string) => { out += c })
    child.stderr.resume()   // 不读会塞满缓冲区，但内容我们不关心

    // 命令不存在 / 没权限：C# 是 try-catch，这里统一当"没装"
    child.on('error', () => finish({ code: -1, out: '' }))

    timer = setTimeout(() => {
      // 【迁移差异】C# 是 Kill(entireProcessTree:true)；
      // Node 的 kill() 在 Windows 上只杀 cmd.exe，npm 子进程会变孤儿，所以走 taskkill /T
      if (child.pid) spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true })
      finish({ code: -1, out: '' })
    }, TIMEOUT_MS)

    // close 而不是 exit，理由同 runner.ts
    child.on('close', (code) => finish({ code: code ?? -1, out }))
  })
}

const DEPS = [
  { id: 'dotnet', label: '.NET', exe: 'dotnet', args: '--version' },
  { id: 'node', label: 'Node.js', exe: 'node', args: '-v' },
  { id: 'git', label: 'git', exe: 'git', args: '--version' },
  { id: 'npm', label: 'npm', exe: 'npm', args: '-v' },
]

async function probeDep(id: string, label: string, exe: string, args: string) {
  const r = await runProbe(exe, args)
  // installed=false 时 version 必须是空串，前端靠这个区分"没装"和"装了读不到版本"
  if (r.code !== 0) return { id, label, installed: false, version: '' }
  // git --version 后面常跟换行，取第一行再 trim
  return { id, label, installed: true, version: r.out.trim().split('\n')[0].trim() }
}

export async function runDoctor(projectPath?: string) {
  // 四条并发 = C# 的 Task.WhenAll。串行最坏 8 秒，用户以为卡死
  const deps = await Promise.all(DEPS.map((d) => probeDep(d.id, d.label, d.exe, d.args)))

  // agent 段串在后面，和 C# 一致（先 WhenAll，再 ProbeAgentAsync）
  const cli = await probeDep('codebuddy', 'CodeBuddy CLI', 'codebuddy', '--version')

  let dirExists = false
  if (projectPath?.trim()) {
    try { dirExists = fs.statSync(path.join(projectPath, '.codebuddy')).isDirectory() }
    catch { /* 非法字符/不存在，一律当不存在 */ }
  }

  return {
    deps,
    agent: {
      cliInstalled: cli.installed,
      version: cli.version,
      projectDirExists: dirExists,
      projectPath: projectPath ?? '',   // 回显，便于排查"看的是哪个项目"
    },
    checkedAt: new Date().toISOString(),
  }
}
