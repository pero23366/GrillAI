import { httpPost } from './request'
import type { HookApplyResult, HookPlan } from '@/types/hook'

// 只读预演：只返回"会改成什么样"，不写盘
export function planHook(
  projectPath: string,
): Promise<HookPlan> {
  return httpPost<HookPlan>('/hook/plan', {
    projectPath,
  })
}

// 真写盘。前端只能在用户看过 plan 之后才调
export function applyHook(
  projectPath: string,
  options: { overwrite?: boolean } = {},
): Promise<HookApplyResult> {
  return httpPost<HookApplyResult>('/hook/apply', {
    projectPath,
    overwrite: options.overwrite === true,
  })
}

export function removeHook(projectPath: string): Promise<HookApplyResult> {
  return httpPost<HookApplyResult>('/hook/remove', { projectPath })
}
