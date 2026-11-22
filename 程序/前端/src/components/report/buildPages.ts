// 把报告里的数据类型拿进来用。type 表示"只在编译时用，编译后会被删掉"
import type { Report, ReportItem } from '@/types/report'
import { visibleItems } from '@/components/report/visibleItems'
// 一本书里的每一页，都只能是下面四种之一。
// 用 kind 这个字段区分是哪一种 —— 将来要加「目录页」，就是加一个新的 kind
export type BookPage =
  // ① 封面：书的第 1 页。要把整份报告传进去，因为封面要显示"3 条未通过"、时间、来源
  | { kind: 'cover'; total: number; report: Report }

  // ② 内页：一条书页（一条问题）占一页。
  //    item    = 这一条的具体内容
  //    position= 它在书上是第几页（从 2 开始，因为封面占了 1）
  | { kind: 'item'; total: number; position: number; itemTotal: number; item: ReportItem }

  // ③ 版权页：最后一页，"这本书不承诺安全，只承诺知情"
  | { kind: 'colophon'; total: number; report: Report }

  // ④ 空态：一条问题都没有时，整本书只有这一页（不能是空气）
  | { kind: 'empty'; total: number }


export function buildPages(report: Report): BookPage[] {
  // ① 兜底：后端有可能给 null。这样写保证 items 一定是数组，
  //    下一行 .length 才不会炸
  const items = report.items ?? []

  // ③ 总页数 = 问题条数 + 封面 1 页 + 版权页 1 页
  const shown = visibleItems(items)
  if (shown.length === 0) return [{ kind: 'empty', total: 1 }]
  const total = shown.length + 2

  // ④ 返回一个数组：封面 → 每条一个内页 → 版权页
  return [
    { kind: 'cover', total, report },        // 第 1 页

    ...shown.map((item, i) => ({             // 第 2 页起，一条一页
      kind: 'item' as const,
      //防止item被推断为string类型
      total,
      position: i + 2,                       // 数组第 0 条 → 书的第 2 页，所以 +2
      itemTotal: shown.length,               // 内页右上角「共 03 条」用这个
      item,
    })),

    { kind: 'colophon', total, report },     // 最后一页
  ]
}
