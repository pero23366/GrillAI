const KEY = 'grill.projectPath'

export function readProject(): string {
  try {
    return sessionStorage.getItem(KEY) ?? ''
  } catch {
    // 隐私模式/被策略禁用时，读 sessionStorage 会直接抛
    return ''
  }
}

export function writeProject(path: string) {
  try {
    if (path) sessionStorage.setItem(KEY, path)
    else sessionStorage.removeItem(KEY)
  } catch {
    // 存不了就算了。本次会话里 projectPath.value 仍然是有效的，
    // 只是刷新之后会丢 —— 不该因为这个让页面报错
  }
}