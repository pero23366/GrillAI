import type { Response } from 'express'

// 全后端唯一的响应信封 = C# 的 ApiResult<T>。
// 之前每条路由手写 { code: 0, message: 'ok', data }，改字段要改三处。
export const ok = <T>(res: Response, data: T) =>
  res.json({ code: 0, message: 'ok', data })

// status 由调用点决定（BadRequest/NotFound/500），业务码固定 1 ——
// 和 C# 一样：HTTP 码表达"哪类错"，code 表达"成功与否"。
export const fail = (res: Response, status: number, message: string) =>
  res.status(status).json({ code: 1, message, data: null })
