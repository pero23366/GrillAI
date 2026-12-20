export type ProjectPathCheck =
  | { ok: true; value: string }
  | { ok: false; value: string; message: string }


const SHAPE = /^[A-Za-z]:[\\/][^\\/:*?"<>|\r\n]+(?:[\\/][^\\/:*?"<>|\r\n]+)*[\\/]?$/

export function checkProjectPath(raw: string): ProjectPathCheck {
  const value = raw.trim()

  // ① 空值：trim 之后才算空，纯空格也拦
  if (!value) {
    return { ok: false, value, message: '请先填一个项目的文件夹路径' }
  }

  // ② 只到盘符根：D:\ 是合法目录，但不是“项目文件夹”，单独给一句话
  if (/^[A-Za-z]:[\\/]$/.test(value)) {
    return { ok: false, value, message: '还差一层文件夹，例如 D:\\code\\my-app' }
  }

  // ③ 必须从盘符开始（相对路径、UNC 现在都不支持）
  if (!/^[A-Za-z]:[\\/]/.test(value)) {
    return { ok: false, value, message: '请从盘符开始，例如 D:\\code\\my-app' }
  }

  // ④ 完整形状：层与层之间不能有连续分隔符，也不能出现 Windows 禁用字符
  if (!SHAPE.test(value)) {
    return { ok: false, value, message: '这个路径的写法不对：不要有空层，也不要包含 < > : " | ? *' }
  }

  return { ok: true, value }
}

const KEY = 'grill.projectPath'
/**
 * 当前项目路径是界面偏好，放 localStorage：
 * 关闭应用重启后仍能知道上次选的是哪个项目；
 * 它只是查询报告的指针，报告本身仍在 .grill 或后端 runs 里。
 */
export function readProject(): string {
  try {
    return localStorage.getItem(KEY) ?? ''
  } catch {
    // 隐私模式/被策略禁用时，读 localStorage 会直接抛
    return ''
  }
}

export function writeProject(path: string) {
  try {
    if (path) localStorage.setItem(KEY, path)
    else localStorage.removeItem(KEY)
  } catch {
    // 存不了就算了。本次会话里 projectPath.value 仍然是有效的，
    // 只是刷新之后会丢 —— 不该因为这个让页面报错
  }
}