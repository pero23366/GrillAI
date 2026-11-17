import { httpGet } from './request'
import type { Report } from '@/types/report'
import { mockReport } from '@/mock/report'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === '1'
//是否使用假数据（后端没接的时候）

export async function fetchReport(runId? :string):Promise<Report>
{
    if(USE_MOCK) return mockReport
    //返回假数据
    const path = runId ? `/reports/${encodeURIComponent(runId)}`:`/reports/latest`
    //有就给完整的相对路径·${encodeURIComponent(runId)}·排除影响路径的特殊符号
    //没有就返回最新的文章
    return httpGet<Report>(path)
}