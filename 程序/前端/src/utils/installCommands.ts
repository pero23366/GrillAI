export interface InstallSpec {
  label: string
  command: string
  check: string
  note?: string
}

export const INSTALL: Record<string, InstallSpec> = {
  dotnet: {
    label: '.NET SDK 10',
    command: 'winget install --id Microsoft.DotNet.SDK.10 -e --accept-source-agreements --accept-package-agreements',
    check: 'dotnet --version',
  },
  node: {
    label: 'Node.js 22',
    command: 'winget install --id OpenJS.NodeJS.22 -e --accept-source-agreements --accept-package-agreements',
    check: 'node -v',
  },
  git: {
    label: 'Git',
    command: 'winget install --id Git.Git -e --accept-source-agreements --accept-package-agreements',
    check: 'git --version',
    note: '这一项不是可选的：Windows 上 CodeBuddy 的 hook 由 Git Bash 执行，没有 git，hook 根本跑不起来。',
  },
  npm: {
    label: 'npm',
    command: 'winget install --id OpenJS.NodeJS.22 -e --accept-source-agreements --accept-package-agreements',
    check: 'npm -v',
    note: 'npm 随 Node 一起装；这条是把 Node 重装一遍，用来修“有 node 没 npm”。',
  },
}

export const CODEBUDDY: InstallSpec = {
  label: 'CodeBuddy CLI',
  command: 'npm install -g @tencent-ai/codebuddy-code',
  check: 'codebuddy --version',
  note: '第一次运行 codebuddy 会让你选登录方式，按 ↑↓ 选中文站、回车，在浏览器完成登录。进入项目后输入 /init 建上下文；这一步可选，hook 不依赖它。',
}
