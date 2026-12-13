// 和 checkProjectPath 同一形状：调用方只需要判断 ok，不 ok 就显示 message
export type TaskCheck =
  | { ok: true; value: string }
  | { ok: false; value: string; message: string }

// 2000 字是个保守上限：再长它也不再是"一句话"，而且命令行参数会开始变脆
const MAX = 2000

export function checkWorkTask(raw: string): TaskCheck {
  const value = raw.trim()

  // ① 空值：纯空格也算空。空着手它不知道要干什么
  if (!value) {
    return { ok: false, value, message: '先写一句要它做的事，空着手它不知道干什么' }
  }

  // ② 换行：输入框是单行，但粘贴会带进来。CLI 的 -p 是命令行参数，换行会被截断
  if (/[\r\n]/.test(value)) {
    return { ok: false, value, message: '任务不能换行，一句话说清' }
  }

  // ③ 长度：先拦在这里，别等传到主进程才失败
  if (value.length > MAX) {
    return { ok: false, value, message: `任务太长了（${value.length} 字），最多 ${MAX} 字` }
  }

  return { ok: true, value }
}
