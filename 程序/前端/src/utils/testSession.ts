import type { Report } from '@/types/report'

const REPORT_KEY = 'grill.testReport'
const STAGE_KEY = 'grill.testStage'
const REPORT_VER = 2

export type TestStage = 'input' | 'report'

export interface TestReportState {
  report: Report
  page: number
}

export function readTestReport(): TestReportState | null {
  try {
    const raw = sessionStorage.getItem(REPORT_KEY)
    if (!raw) return null
    const saved = JSON.parse(raw)
    if (!saved || saved.v !== REPORT_VER) return null
    if (!saved.report || !Array.isArray(saved.report.items)) return null
    const page = typeof saved.page === 'number' && saved.page >= 0 ? Math.floor(saved.page) : 0
    return { report: saved.report, page }
  } catch {
    return null
  }
}

export function saveTestReport(report: Report, page: number) {
  try {
    sessionStorage.setItem(REPORT_KEY, JSON.stringify({ v: REPORT_VER, report, page }))
  } catch {
    // 存储失败只影响回来恢复
  }
}

export function readTestStage(): TestStage {
  try {
    return sessionStorage.getItem(STAGE_KEY) === 'report' ? 'report' : 'input'
  } catch {
    return 'input'
  }
}

export function setTestStage(stage: TestStage) {
  try {
    sessionStorage.setItem(STAGE_KEY, stage)
  } catch {
    // 忽略
  }
}
