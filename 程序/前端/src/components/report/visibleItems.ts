import type { ReportItem } from '@/types/report'

/**
 * 书的规则：只把需要人看的条目印成内页。
 * 红 = 有问题，黄 = 工具判不了，都要人；绿 = 过了，不占纸。
 */
export function visibleItems(items: ReportItem[]): ReportItem[] {
  return items.filter(it => it.status !== 'green')
}
