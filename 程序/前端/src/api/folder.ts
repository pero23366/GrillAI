/** 只有桌面版 preload 会注入；网页演示版是 undefined */
export function hasFolderBridge(): boolean {
  return typeof window !== 'undefined' && !!window.__DESKTOP_FOLDER__
}

/**
 * 打开系统选文件夹对话框。
 * 选中返回绝对路径；取消、没有桥（网页版）或调用失败都返回 null，页面据此保留原值。
 */
export async function pickFolder(defaultPath?: string): Promise<string | null> {
  const bridge = typeof window !== 'undefined' ? window.__DESKTOP_FOLDER__ : undefined
  if (!bridge) return null
  try {
    const picked = await bridge.pick(defaultPath)
    return typeof picked === 'string' && picked.trim() ? picked : null
  } catch {
    return null
  }
}
