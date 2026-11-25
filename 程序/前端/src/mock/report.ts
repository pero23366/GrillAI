import reportData from './report.json'
import type { Report, CreateReportInput, CreateReportResult } from '@/types/report'

export const mockReport = reportData as Report

export async function mockSubmitReport(_input: CreateReportInput): Promise<CreateReportResult> {
  await new Promise((resolve) => setTimeout(resolve, 800))
  return { runId: `mock-${Date.now()}` }
}

export function mockFetchReport(runId?: string): Report {
  if (!runId) return mockReport

  // 现在有两种合法 id，都要认：
  //   mock-1758...          本页点「开始检测」后生成的
  //   run-20261125-194507-5d1413   report.json 里那个真实 runId
  const looksLikeSeed = runId === mockReport.runId
  const looksLikeMock = /^mock-\d{10,}$/.test(runId)
  const looksLikeRun = /^run-\d{8}-\d{6}-[0-9a-f]{6}$/.test(runId)

  if (!looksLikeSeed && !looksLikeMock && !looksLikeRun) {
    throw new Error(`找不到这份报告（runId: ${runId}）`)
  }

  // 把 id 贴回去，让页面显示的 id 和 URL 一致
  return { ...mockReport, runId }
}