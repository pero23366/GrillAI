// 2026-11-25T18:19:38.8237479+08:00  →  "2026-11-25 18:19"
export function formatTime(iso: string): string {
  const d = new Date(iso)
  // 解析失败就原样返回：宁可显示丑时间，也不能让整页白掉
  if (Number.isNaN(d.getTime())) return iso
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}
