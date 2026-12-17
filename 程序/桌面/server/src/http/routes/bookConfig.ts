import { Router, type Request, type Response } from 'express'
import { ok, fail } from '../envelope.js'
import {
  BookConfigInputError,
  type BookConfigService,
} from '../../services/bookConfig.js'

/** 空对象兜底，避免 req.body 不是普通对象时取值抛错 */
function bodyOf(req: Request): Record<string, unknown> {
  const body = req.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) return {}
  return body as Record<string, unknown>
}

/** 保存失败：输入错误 400，其余按写盘失败 500 */
function sendSaveError(res: Response, error: unknown) {
  if (error instanceof BookConfigInputError) {
    fail(res, 400, error.message)
    return
  }
  const reason = error instanceof Error ? error.message : String(error)
  fail(res, 500, reason || '保存质疑之书配置失败')
}

export function bookConfigRouter(deps: { service: BookConfigService }) {
  const r = Router()

  // 读取配置；损坏时带 source / warning / backupPath
  r.get('/config', (_req, res) => {
    try {
      ok(res, deps.service.getConfig())
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      fail(res, 500, `读取质疑之书配置失败：${reason}`)
    }
  })

  // 只保存判据启用集合
  r.put('/criteria', (req, res) => {
    try {
      const body = bodyOf(req)
      ok(res, deps.service.saveCriteria(body.enabledCriterionIds))
    } catch (error) {
      sendSaveError(res, error)
    }
  })

  // 只保存 Hook 集合
  r.put('/hook', (req, res) => {
    try {
      const body = bodyOf(req)
      ok(res, deps.service.saveHook(body.hookCriterionIds))
    } catch (error) {
      sendSaveError(res, error)
    }
  })

  return r
}