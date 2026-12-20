import { Router, type Request, type Response } from 'express'
import { ok, fail } from '../envelope.js'
import {
  ReminderInputError,
  type RemindersService,
} from '../../services/reminders.js'

/** 空对象兜底，避免 req.body 不是普通对象时取值抛错 */
function bodyOf(req: Request): Record<string, unknown> {
  const body = req.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) return {}
  return body as Record<string, unknown>
}

/** 保存失败：输入错误 400，其余按写盘失败 500 */
function sendSaveError(res: Response, error: unknown) {
  if (error instanceof ReminderInputError) {
    fail(res, 400, error.message)
    return
  }
  const reason = error instanceof Error ? error.message : String(error)
  fail(res, 500, reason || '保存个性化提醒失败')
}

export function remindersRouter(deps: { service: RemindersService }) {
  const r = Router()

  // 读取提醒；文件不存在返回空列表，损坏时带 source / warning / backupPath
  r.get('/', (_req, res) => {
    try {
      ok(res, deps.service.getReminders())
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      fail(res, 500, `读取个性化提醒失败：${reason}`)
    }
  })

  // 整表保存；请求体 { reminders: [...] }，返回保存后重新读取到的完整结果
  r.put('/', (req, res) => {
    try {
      const body = bodyOf(req)
      deps.service.saveReminders(body.reminders)
      ok(res, deps.service.getReminders())
    } catch (error) {
      sendSaveError(res, error)
    }
  })

  return r
}
