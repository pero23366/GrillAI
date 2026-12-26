import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { clipboard } from 'electron'

export type InstallId = 'git' | 'npm' | 'codebuddy' | 'codebuddy-auth'

const GIT_INSTALL = `$u='https://registry.npmmirror.com/-/binary/git-for-windows/v2.56.1.windows.2/Git-2.56.1.2-64-bit.exe'; $f=Join-Path $env:TEMP 'Git-2.56.1.2-64-bit.exe'; curl.exe -fsSL -o "$f" $u; if ($LASTEXITCODE -eq 0) { Start-Process $f -ArgumentList '/VERYSILENT','/NORESTART','/NOCANCEL','/SP-' -Verb RunAs -Wait } else { Write-Host '下载失败，请检查网络后重试' -ForegroundColor Red }`

const NPM_INSTALL = `$u='https://registry.npmmirror.com/-/binary/node/v22.20.0/node-v22.20.0-x64.msi'; $f=Join-Path $env:TEMP 'node-v22.20.0-x64.msi'; curl.exe -fsSL -o "$f" $u; if ($LASTEXITCODE -eq 0) { Start-Process msiexec.exe -ArgumentList ('/i "' + $f + '" /qn /norestart') -Verb RunAs -Wait } else { Write-Host '下载失败，请检查网络后重试' -ForegroundColor Red }`


// 命令固定在主进程里；页面只能传 id，不能传命令字符串
const COMMANDS: Record<InstallId, string> = {
  git: GIT_INSTALL,
  npm: NPM_INSTALL,
  codebuddy: 'Set-ExecutionPolicy Bypass -Scope Process -Force; if ($?) { npm install -g @tencent-ai/codebuddy-code --registry=https://registry.npmmirror.com }',
  'codebuddy-auth': 'Set-ExecutionPolicy Bypass -Scope Process -Force; if ($?) { codebuddy }',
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
    child.on('error', () => { })
    child.unref()
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : String(e) }
  }


  clipboard.writeText(COMMANDS[input])
  return { ok: true }
}