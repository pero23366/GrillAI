// 写剪贴板。返回 true 表示成功。
// 为什么包 try：这个 API 要求「安全上下文」（https 或 localhost），
// 而且用户可能拒绝授权。失败时要能降级提示，不能让页面崩掉
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
