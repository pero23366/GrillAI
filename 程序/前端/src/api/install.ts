export type InstallId = 'git' | 'npm' | 'codebuddy'| 'codebuddy-auth'

export interface InstallResult {
  ok: boolean
  message?: string
}

/** 只有桌面版 preload 会注入这个对象；网页版是 undefined */
export function hasInstallBridge(): boolean {
  return typeof window !== 'undefined' && !!window.__DESKTOP_INSTALL__
}

/** 复制安装命令并打开 PowerShell；不会自动执行命令 */
export async function pasteInstall(id: InstallId): Promise<InstallResult> {
  const bridge = typeof window !== 'undefined' ? window.__DESKTOP_INSTALL__ : undefined
  if (!bridge) {
    return { ok: false, message: '网页演示版不能打开 PowerShell，请复制上面的命令手动执行。' }
  }
  try {
    return await bridge.openTerminal(id)
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : '无法打开 PowerShell' }
  }
}
