import { describe, expect, it } from 'vitest'
import { buildResultSections,buildReportView, compareChecks, type CheckRecord, type CheckResult } from './fromCheck'

// 造一条判据。默认是绿、没被拦，用例只写需要改的字段
function item(pageId: string, status: CheckResult['status'], block = false): CheckResult {
  return { pageId, status, block, strength: 'medium', detail: `${pageId} 的说明`, symptom: `问题：${pageId}` }
}

// 造一份记录。summary 由 results 算出来，避免用例里手写数字对不上
function rec(phase: 'first' | 'final', results: CheckResult[], extra: Partial<CheckRecord> = {}): CheckRecord {
  const count = (s: CheckResult['status']) => results.filter(r => r.status === s).length
  return {
    phase,
    checkedAt: '2026-12-12T11:15:54.737Z',
    projectPath: 'D:\\code\\my-app',
    sessionId: 's1',
    generationId: 'g1',
    results,
    summary: {
      total: results.length,
      red: count('red'),
      yellow: count('yellow'),
      green: count('green'),
      block: results.some(r => r.block),
    },
    ...extra,
  }
}

describe('buildReportView：一份记录就是一份报告', () => {
  it('没有记录就返回 null', () => {
    expect(buildReportView(null)).toBeNull()
  })

  it('位置优先用 hits，旧记录从 detail 兜底', () => {
  const view = buildReportView(rec('first', [
    { ...item('a', 'red', true), hits: [{ file: 'src/a.ts', line: 2 }] },
    { ...item('b', 'red', true), detail: '命中 1 处  例: src/b.ts:9' },
    { ...item('c', 'red', true), detail: '没有位置' },
  ]))!

  expect(view.rows.find(r => r.pageId === 'a')!.locations).toEqual(['src/a.ts:2'])
  expect(view.rows.find(r => r.pageId === 'b')!.locations).toEqual(['src/b.ts:9'])
  expect(view.rows.find(r => r.pageId === 'c')!.locations).toEqual([])
})


  it('只印非绿：黄占纸，绿沉底并计数', () => {
    const view = buildReportView(rec('first', [item('a', 'green'), item('b', 'yellow')]))!

    expect(view.rows).toHaveLength(1)
    expect(view.rows[0].pageId).toBe('b')
    expect(view.rows[0].no).toBe('02')             // 原始位置，不是筛选后的 01
    expect(view.rows[0].changed).toBe(false)       // 没有可比对象
    expect(view.restCount).toBe(1)
    expect(view.phase).toBe('first')
    expect(view.summary.yellow).toBe(1)
  })

  it('变动的那条即使现在是绿，也必须占纸', () => {
    const view = buildReportView(
      rec('final', [item('a', 'green'), item('b', 'yellow')]),
      ['a'],                                        // a 是从红改成绿的
    )!

    expect(view.rows.map(r => r.pageId)).toContain('a')
    expect(view.rows.find(r => r.pageId === 'a')!.changed).toBe(true)
    expect(view.restCount).toBe(0)                  // 两条都印，没有沉底的
  })

  it('变动的排在最前，其余保持原顺序', () => {
    const view = buildReportView(
      rec('final', [item('a', 'yellow'), item('b', 'green'), item('c', 'yellow')]),
      ['b'],                                        // b 变了
    )!

    expect(view.rows.map(r => r.pageId)).toEqual(['b', 'a', 'c'])
    expect(view.rows[0].no).toBe('02')              // 排到第一，但编号仍是原始位置
  })

  it('这一份没跑成：空条目 + error，不是「全部通过」', () => {
    const view = buildReportView(rec('first', [], { error: '书不存在' }))!

    expect(view.error).toBe('书不存在')
    expect(view.rows).toHaveLength(0)
    expect(view.restCount).toBe(0)
  })

  it('剥掉「问题：」前缀，时间按本地时区格式化', () => {
    const view = buildReportView(rec('first', [item('a', 'yellow')]))!

    expect(view.rows[0].symptom).toBe('a')          // 不是「问题：a」
    expect(view.generatedAt).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/)
    expect(view.generatedAt).not.toContain('T')     // 不是 ISO 原样
  })
})

describe('compareChecks：只算两次之间的差异', () => {
  it('没有第一次就返回 null', () => {
    expect(compareChecks(null, rec('final', [item('a', 'green')]))).toBeNull()
  })

  it('红 → 绿：进 fixedIds，同时也进 changedIds', () => {
    const cmp = compareChecks(
      rec('first', [item('a', 'red', true), item('b', 'green')]),
      rec('final', [item('a', 'green'), item('b', 'green')]),
    )!

    expect(cmp.fixedIds).toEqual(['a'])
    expect(cmp.changedIds).toEqual(['a'])
    expect(cmp.stillRedIds).toEqual([])
    expect(cmp.hasSecond).toBe(true)
    expect(cmp.secondFailed).toBe(false)
    expect(cmp.before.red).toBe(1)
    expect(cmp.after!.red).toBe(0)                  // 前后两个数字都在
  })

  it('红 → 红：进 stillRedIds，颜色没变所以不在 changedIds', () => {
    const cmp = compareChecks(
      rec('first', [item('a', 'red', true)]),
      rec('final', [item('a', 'red', true)]),
    )!

    expect(cmp.stillRedIds).toEqual(['a'])
    expect(cmp.fixedIds).toEqual([])
    expect(cmp.changedIds).toEqual([])              // 没变
  })

  it('红 → 黄：算工具事故，单独一类，不混进「没修好」', () => {
    const cmp = compareChecks(
      rec('first', [item('a', 'red', true)]),
      rec('final', [item('a', 'yellow')]),
    )!

    expect(cmp.toolErrorIds).toEqual(['a'])
    expect(cmp.fixedIds).toEqual([])
    expect(cmp.stillRedIds).toEqual([])
  })

  it('没拿到复检：hasSecond 为假、secondFailed 为真、after 为 null', () => {
    const cmp = compareChecks(rec('first', [item('a', 'red', true)]), null)!

    expect(cmp.hasSecond).toBe(false)
    expect(cmp.secondFailed).toBe(true)
    expect(cmp.after).toBeNull()                    // 不是 0 红，是"不知道"
    expect(cmp.blockedCount).toBe(1)
  })

  it('复检带 error：不算跑成，after 仍是 null', () => {
    const cmp = compareChecks(
      rec('first', [item('a', 'red', true)]),
      rec('final', [], { error: '检查没跑成' }),
    )!

    expect(cmp.hasSecond).toBe(false)
    expect(cmp.secondFailed).toBe(true)
    expect(cmp.after).toBeNull()
  })

  it('第一次没拦过：secondFailed 为假，但顺手改动仍记进 changedIds', () => {
    const cmp = compareChecks(
      rec('first', [item('a', 'yellow'), item('b', 'green')]),
      rec('final', [item('a', 'green'), item('b', 'green')]),
    )!

    expect(cmp.secondFailed).toBe(false)            // 没拦过，就不该有复检
    expect(cmp.changedIds).toEqual(['a'])           // 黄变绿也是变动，要提前
    expect(cmp.fixedIds).toEqual([])                // 但它没被拦过，不算「已修好」
  })
})
describe('buildResultSections：按结果分组', () => {
  it('Hook 修复、未判红修复、仍红、异常、黄、绿各归各段', () => {
    const first = rec('first', [
      item('a', 'red', true),
      item('b', 'yellow'),
      item('c', 'red', true),
      item('d', 'red', true),
      item('e', 'yellow'),
      item('f', 'green'),
    ])
    const final = rec('final', [
      item('a', 'green'),
      item('b', 'green'),
      item('c', 'red', true),
      item('d', 'yellow'),
      item('e', 'yellow'),
      item('f', 'green'),
    ])

    const cmp = compareChecks(first, final)!
    const view = buildReportView(final, cmp.changedIds)!
    const s = buildResultSections(view, cmp)

    expect(s.fixedByHook.map(g => g.pageId)).toEqual(['a'])
    expect(s.fixedWithoutHook.map(g => g.pageId)).toEqual(['b'])
    expect(s.stillRed.map(g => g.pageId)).toEqual(['c'])
    expect(s.toolError.map(g => g.pageId)).toEqual(['d'])
    expect(s.yellow.map(g => g.pageId)).toEqual(['e'])
    expect(s.greenCount).toBe(1)          // f 是没变的绿，不占纸
    expect(s.fixedCount).toBe(2)
  })
})
