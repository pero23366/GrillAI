import { describe, expect, it } from 'vitest'
import { buildReportView, type CheckRecord, type CheckResult } from './fromCheck'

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

describe('buildReportView', () => {
  it('没有第一次记录就返回 null', () => {
    expect(buildReportView(null, null)).toBeNull()
  })

  it('第一次全绿/有黄、没有复检：黄的印出来算「记录在案」，绿的不占纸', () => {
    const view = buildReportView(rec('first', [item('a', 'green'), item('b', 'yellow')]), null)!

    expect(view.rows).toHaveLength(1)                  // 只印黄那条
    expect(view.rows[0].state).toBe('record')
    expect(view.rows[0].no).toBe('02')                 // 原始位置
    expect(view.restGreen).toBe(1)
    expect(view.blockedCount).toBe(0)
    expect(view.hasSecond).toBe(false)
    expect(view.secondFailed).toBe(false)              // 没拦过，就不该有复检
  })

  it('第一次红、复检转绿：算「已修好」，且要印出来', () => {
    const first = rec('first', [item('a', 'red', true), item('b', 'green')])
    const final = rec('final', [item('a', 'green'), item('b', 'green')])
    const view = buildReportView(first, final)!

    expect(view.hasSecond).toBe(true)
    expect(view.blockedCount).toBe(1)
    expect(view.rows).toHaveLength(1)                  // 修好的那条也要占纸
    expect(view.rows[0].state).toBe('fixed')
    expect(view.rows[0].status).toBe('green')
    expect(view.restGreen).toBe(1)
  })

  it('第一次红、复检仍红：算「仍未通过」', () => {
    const first = rec('first', [item('a', 'red', true)])
    const final = rec('final', [item('a', 'red', true)])
    const view = buildReportView(first, final)!

    expect(view.rows[0].state).toBe('still-red')
    expect(view.rows[0].status).toBe('red')
  })

  it('第一次红、复检变黄：仍然算「仍未通过」——只有绿才是修好', () => {
    const first = rec('first', [item('a', 'red', true)])
    const final = rec('final', [item('a', 'yellow')])
    const view = buildReportView(first, final)!

    expect(view.rows[0].state).toBe('still-red')
    expect(view.rows[0].status).toBe('yellow')
  })

  it('第一次红、没拿到复检：算「没复检」，并标记 secondFailed', () => {
    const first = rec('first', [item('a', 'red', true)])
    const view = buildReportView(first, null)!

    expect(view.hasSecond).toBe(false)
    expect(view.secondFailed).toBe(true)
    expect(view.rows[0].state).toBe('unchecked')
  })

  it('复检那份带 error：不算跑成，仍旧标记 secondFailed', () => {
    const first = rec('first', [item('a', 'red', true)])
    const final = rec('final', [], { error: '检查没跑成', summary: { total: 0, red: 0, yellow: 0, green: 0, block: false } })
    const view = buildReportView(first, final)!

    expect(view.hasSecond).toBe(false)
    expect(view.secondFailed).toBe(true)
    expect(view.rows[0].state).toBe('unchecked')       // 用的是 first 的结果，不是空的 final
  })

  it('第一次就没跑成：返回空条目 + error，页面据此说「没判成」', () => {
    const bad = rec('first', [], { error: '书不存在', summary: { total: 0, red: 0, yellow: 0, green: 0, block: false } })
    const view = buildReportView(bad, null)!

    expect(view.error).toBe('书不存在')
    expect(view.rows).toHaveLength(0)
    expect(view.restGreen).toBe(0)
  })

  it('剥掉 symptom 的「问题：」前缀，时间按本地时区格式化', () => {
    const view = buildReportView(rec('first', [item('a', 'yellow')]), null)!

    expect(view.rows[0].symptom).toBe('a')             // 不是「问题：a」
    expect(view.generatedAt).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/)
    expect(view.generatedAt).not.toContain('T')        // 不是 ISO 原样
  })
})
