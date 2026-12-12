/**
 * 两份 demo 检查记录，形状与 hook 落盘的 check-first.json / check-final.json 一致。
 * 第 6 步接上 IPC 之后，这个文件整个删掉。
 */
import { mockReport } from '@/mock/report/report'
import type { CheckRecord, CheckResult } from '@/components/work/report/fromCheck'

const toResult = (it: (typeof mockReport.items)[number]): CheckResult => ({
  pageId: it.pageId,
  status: it.status === 'unknown' ? 'yellow' : it.status,   // 真实工具不会给 unknown，防御一下
  block: it.status === 'red',                                // 新规则：红就拦
  strength: it.strength,
  detail: it.detail,
  symptom: it.symptom,
  whyItMatters: it.whyItMatters,
  trust: it.trust,
  manualCheck: it.manualCheck,
  challengeForHuman: it.challengeForHuman,
})

const count = (rs: CheckResult[]): CheckRecord['summary'] => ({
  total: rs.length,
  red: rs.filter(r => r.status === 'red').length,
  yellow: rs.filter(r => r.status === 'yellow').length,
  green: rs.filter(r => r.status === 'green').length,
  block: rs.some(r => r.block),
})

const base = {
  projectPath: 'D:\\code\\my-app',
  sessionId: 'c-9f2a',
  generationId: 'g-demo',
  results: mockReport.items.map(toResult),
}

// 第一次：1 红 2 黄 7 绿（和 report.json 一致）
export const DEMO_FIRST: CheckRecord = {
  ...base,
  phase: 'first',
  checkedAt: '2026-12-12T07:58:03.000Z',                     // UTC，页面会显示 15:58
  summary: count(base.results),
}

// 复检：那条红仍然是红 → 页面上是「未通过」+ 红尾巴
// 想看一眼「已修好」长什么样：把下面那个 status 改成 'green' 即可
export const DEMO_FINAL: CheckRecord = {
  ...base,
  phase: 'final',
  checkedAt: '2026-12-12T07:58:41.000Z',
  summary: count(base.results),
}
