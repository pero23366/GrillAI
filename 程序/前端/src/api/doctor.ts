import { httpGet } from './request'
import type { DoctorResult } from '@/types/doctor'

/**
 * 体检。projectPath 可选：不传就只查四样全局工具。
 * 注意这里没有 USE_MOCK 开关 —— doctor 的检测结果是交接文档里
 * 明令"不能假"的三样之一，假数据在这里没有立足点
 */
export function fetchDoctor(projectPath?: string): Promise<DoctorResult> {
  return httpGet<DoctorResult>('/doctor', projectPath ? { projectPath } : undefined)
}