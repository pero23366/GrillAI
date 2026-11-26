import { describe, expect, it } from 'vitest'
import { buildPages } from './buildPages'
import type { Report, ReportItem } from '@/types/report'

// 造一条最小可用的 item：只填 buildPages 关心的字段，
// 其余填空字符串——测试不该因为文案改动而失败
function item(status: ReportItem['status'], pageId = 'x'): ReportItem {
  return {
    pageId,
    status,
    strength: 'strong',
    symptom: '',
    whyItMatters: '',
    trust: '',
    manualCheck: '',
    challengeForHuman: '',
  }
}

function makeReport(items: ReportItem[]): Report {
  return {
    runId: 'run-test',
    title: 't',
    generatedAt: '2026-01-01T00:00:00+08:00',
    source: 'D:/x',
    summary: { total: items.length, red: 0, yellow: 0, green: 0 },
    items,
  }
}

describe('buildPages', () => {
  it('一红一黄 → 封面 + 两页 + 版权页', () => {
    const pages = buildPages(makeReport([item('red'), item('yellow')]))

    expect(pages).toHaveLength(4)
    expect(pages[0].kind).toBe('cover')
    expect(pages[1].kind).toBe('item')
    expect(pages[2].kind).toBe('item')
    expect(pages[3].kind).toBe('colophon')
  })

  it('绿项不进书：三绿一红 → 只印那一红', () => {
    const pages = buildPages(
      makeReport([item('green'), item('red'), item('green'), item('green')]),
    )

    const items = pages.filter(p => p.kind === 'item')
    expect(items).toHaveLength(1)
    expect(pages).toHaveLength(3)   // 封面 + 1 + 版权页
  })

  it('全绿 → 只有一页空态，封面和版权页都不出现', () => {
    const pages = buildPages(makeReport([item('green'), item('green')]))

    expect(pages).toHaveLength(1)
    expect(pages[0].kind).toBe('empty')
  })

  it('items 为空数组 → 同样落到空态，不崩', () => {
    const pages = buildPages(makeReport([]))

    expect(pages).toHaveLength(1)
    expect(pages[0].kind).toBe('empty')
  })

  it('页码从 2 起，itemTotal 等于进书的条数', () => {
    const pages = buildPages(makeReport([item('red'), item('yellow'), item('red')]))

    const items = pages.filter(p => p.kind === 'item')
    expect(items.map(p => p.kind === 'item' && p.position)).toEqual([2, 3, 4])
    for (const p of items) {
      if (p.kind === 'item') expect(p.itemTotal).toBe(3)
    }
  })

  it('每页的 total 都等于实际页数（防「只改了 total 忘了页数」）', () => {
    const pages = buildPages(makeReport([item('red'), item('yellow')]))

    for (const p of pages) expect(p.total).toBe(pages.length)
  })
})
