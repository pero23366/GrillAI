import { execFileSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const TIMEOUT_MS = 2000
type Raw = { code: number; out: string }

/** 展开注册表 REG_EXPAND_SZ 里的 %VAR%；未知变量原样保留 */
function expandEnv(value: string): string {
  return value.replace(/%([^%]+)%/g, (whole, name: string) => {
    const key = Object.keys(process.env).find((k) => k.toLowerCase() === name.toLowerCase())
    return key ? (process.env[key] ?? whole) : whole
  })
}

/**
 * 后端进程启动后 PATH 就固定了；刚装进系统的 Git / Node 只写进注册表，
 * 所以重新检测仍是旧 PATH。每次检测前重读 系统级 + 用户级 Path 合并进去。
 */
function envWithLatestPath(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env }
  if (process.platform !== 'win32') return env

  const keys = [
    'HKLM\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment',
    'HKCU\\Environment',
  ]
  const fresh: string[] = []
  for (const key of keys) {
    try {
      const text = execFileSync('reg', ['query', key, '/v', 'Path'], {
        encoding: 'utf8',
        windowsHide: true,
        timeout: 1500,
      })
      // 行形如：    Path    REG_EXPAND_SZ    C:\Windows\system32;...
      const line = text.split(/\r?\n/).find((l) => /^\s*Path\s+REG_/i.test(l))
      if (!line) continue
      const value = line.replace(/^\s*Path\s+REG_(?:EXPAND_)?SZ\s+/i, '').trim()
      if (value) fresh.push(expandEnv(value))
    } catch {
      // 读不到某项（如 HKCU 无 Path）就跳过，不让检测因此失败
    }
  }
  if (!fresh.length) return env

  let current = ''
  for (const k of Object.keys(env)) {
    if (k.toLowerCase() === 'path') {
      current = env[k] ?? ''
      delete env[k]
    }
  }
  env.Path = [...fresh, current].filter(Boolean).join(';')
  return env
}


// 对应 Doctor.ProbeAsync：跑一条命令，2 秒拿不到就当"没装"
function runProbe(exe: string, args: string, env: NodeJS.ProcessEnv): Promise<Raw> {
  return new Promise((resolve) => {
    // Windows 上 node/npm 是 .cmd 包装，直接 spawn 会 ENOENT —— C# 也是套 cmd /c
    const child = process.platform === 'win32'
      ? spawn('cmd.exe', ['/c', `${exe} ${args}`], { windowsHide: true, env })
      : spawn(exe, args.split(/\s+/), { windowsHide: true, env })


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

async function probeDep(id: string, label: string, exe: string, args: string,env:NodeJS.ProcessEnv) {
  const r = await runProbe(exe, args ,env)
  // installed=false 时 version 必须是空串，前端靠这个区分"没装"和"装了读不到版本"
  if (r.code !== 0) return { id, label, installed: false, version: '' }
  // git --version 后面常跟换行，取第一行再 trim
  return { id, label, installed: true, version: r.out.trim().split('\n')[0].trim() }
}

export async function runDoctor(projectPath?: string) {
  
  const env = envWithLatestPath()
  // 四条并发 = C# 的 Task.WhenAll。串行最坏 8 秒，用户以为卡死
  const deps = await Promise.all(DEPS.map((d) => probeDep(d.id, d.label, d.exe, d.args,env)))

  // agent 段串在后面，和 C# 一致（先 WhenAll，再 ProbeAgentAsync）
  const cli = await probeDep('codebuddy', 'CodeBuddy CLI', 'codebuddy', '--version',env)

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
