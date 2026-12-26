export interface InstallSpec {
  label: string
  command: string
  check: string
  note?: string
}

// 与 桌面/src/main/installer.ts 的 COMMANDS 保持一致；升级 Git/Node 镜像版本时两处同步改
const GIT_INSTALL = `$u='https://registry.npmmirror.com/-/binary/git-for-windows/v2.56.1.windows.2/Git-2.56.1.2-64-bit.exe'; $f=Join-Path $env:TEMP 'Git-2.56.1.2-64-bit.exe'; curl.exe -fsSL -o "$f" $u; if ($LASTEXITCODE -eq 0) { Start-Process $f -ArgumentList '/VERYSILENT','/NORESTART','/NOCANCEL','/SP-' -Verb RunAs -Wait } else { Write-Host '下载失败，请检查网络后重试' -ForegroundColor Red }`

const NPM_INSTALL = `$u='https://registry.npmmirror.com/-/binary/node/v22.20.0/node-v22.20.0-x64.msi'; $f=Join-Path $env:TEMP 'node-v22.20.0-x64.msi'; curl.exe -fsSL -o "$f" $u; if ($LASTEXITCODE -eq 0) { Start-Process msiexec.exe -ArgumentList ('/i "' + $f + '" /qn /norestart') -Verb RunAs -Wait } else { Write-Host '下载失败，请检查网络后重试' -ForegroundColor Red }`

export const INSTALL: Record<string, InstallSpec> = {
  git: {
    label: 'Git',
    command: GIT_INSTALL,
    check: 'git --version',
    note: '这一项不是可选的：Windows 上 CodeBuddy 的 hook 由 Git Bash 执行，没有 git，hook 根本跑不起来。',
  },
  npm: {
    label: 'npm',
    command: NPM_INSTALL,
    check: 'npm -v',
    note: 'npm 随 Node 一起装；这条是把 Node 重装一遍，用来修“有 node 没 npm”。',
  },
}

export const CODEBUDDY: InstallSpec = {
  label: 'CodeBuddy CLI',
  command: 'Set-ExecutionPolicy Bypass -Scope Process -Force; if ($?) { npm install -g @tencent-ai/codebuddy-code --registry=https://registry.npmmirror.com }',
  check: 'codebuddy --version',
  note: '第一次运行 codebuddy 会让你选登录方式，按 ↑↓ 选中文站、回车，在浏览器完成登录。进入项目后输入 /init 建上下文；这一步可选，hook 不依赖它。',
}
// 与桌面/src/main/installer.ts 的 COMMANDS['codebuddy-auth'] 保持一致
export const CODEBUDDY_AUTH: InstallSpec = {
  label: 'CodeBuddy CLI 首次注册',
  command: 'Set-ExecutionPolicy Bypass -Scope Process -Force; if ($?) { codebuddy }',
  check: 'codebuddy --version',
  note: '',
}
