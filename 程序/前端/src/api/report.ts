import { httpGet, httpPost } from './request'
import type { Report,CreateReportInput,CreateReportResult } from '@/types/report'
import { mockFetchReport,mockSubmitReport } from '@/mock/report/report'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === '1'
//是否使用假数据（后端没接的时候）

export async function fetchReport(runId? :string):Promise<Report>
{
    if (USE_MOCK) return mockFetchReport(runId)
    //返回假数据
    const path = runId ? `/reports/${encodeURIComponent(runId)}`:`/reports/latest`
    //有就给完整的相对路径·${encodeURIComponent(runId)}·排除影响路径的特殊符号
    //没有就返回最新的文章
    return httpGet<Report>(path)
}

export async function submitReport(input:CreateReportInput):Promise<CreateReportResult>
{
    if (USE_MOCK) return mockSubmitReport(input)
        return httpPost<CreateReportResult>('/reports',input)
    
}
/**
 * 读取某个项目最近一份体检页报告。
 * 没有记录时后端返回 null（不是错误）；网页演示模式不读。
 */
export async function fetchLatestReportFor(projectPath: string): Promise<Report | null> {
    const value = projectPath.trim()
    if (!value || USE_MOCK) return null
    return httpGet<Report | null>('/reports/latest', { projectPath: value })
}
