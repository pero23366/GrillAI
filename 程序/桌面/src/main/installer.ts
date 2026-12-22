import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { clipboard } from 'electron'

export type InstallId = 'git' | 'npm' | 'codebuddy'

// 命令固定在主进程里；页面只能传 id，不能传命令字符串
const COMMANDS: Record<InstallId, string> = {
  git: 'winget install --id Git.Git -e --accept-source-agreements --accept-package-agreements',
  npm: 'winget install --id OpenJS.NodeJS.22 -e --accept-source-agreements --accept-package-agreements',
  codebuddy: 'npm install -g @tencent-ai/codebuddy-code',
}

function isInstallId(v: unknown): v is InstallId {
  return typeof v === 'string' && v in COMMANDS
}

function powershellPath(): string | null {
  const root = process.env.SystemRoot || 'C:\\Windows'
  const exe = path.join(root, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
  return fs.existsSync(exe) ? exe : null
}

/**
 * 点击“粘贴安装”时：复制对应命令到剪贴板 + 打开一个保持不关的 PowerShell 窗口。
 * 只复制和开窗，不替用户执行任何命令。
 */
export function openInstallTerminal(input: unknown): { ok: boolean; message?: string } {
  if (process.platform !== 'win32') {
    return { ok: false, message: '粘贴安装目前只支持 Windows' }
  }
  if (!isInstallId(input)) {
    return { ok: false, message: '未知的安装项' }
  }
  const ps = powershellPath()
  if (!ps) {
    return { ok: false, message: '找不到 Windows PowerShell' }
  }

    try {
    // Electron 主进程是 GUI 进程，直接 spawn(detached) 不一定分配可见控制台；
    // 交给 cmd 的 start 新开一个 PowerShell 窗口，窗口名就是 "Windows PowerShell"
    const child = spawn(
      'cmd.exe',
      ['/d', '/c', 'start', '', ps, '-NoLogo', '-NoExit'],
      {
        detached: true,
        stdio: 'ignore',
        windowsHide: false,
        cwd: process.env.USERPROFILE || undefined,
      },
    )
    child.on('error', () => {})
    child.unref()
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : String(e) }
  }


  clipboard.writeText(COMMANDS[input])
  return { ok: true }
}