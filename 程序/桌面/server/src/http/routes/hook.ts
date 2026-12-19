import fs from 'node:fs'
import { Router, type Request } from 'express'
import { ok, fail } from '../envelope.js'
import { JsonError, type HookInstaller } from '../../services/hookInstaller.js'

const bodyPath = (req: Request): unknown => (req.body as any)?.projectPath
// 只有明确传 true 才算确认覆盖；缺省、字符串、undefined 都按“不覆盖”处理
const bodyOverwrite = (req: Request): boolean =>
  (req.body as any)?.overwrite === true

export function hookRouter(deps: { installer: HookInstaller }) {
  const r = Router()

  // 对应 HookController.Validate：null 表示通过，字符串就是给用户看的原因
  function validate(p: unknown): string | null {
    if (typeof p !== 'string' || !p.trim()) return 'projectPath 不能为空'
    let isDir = false
    try { isDir = fs.statSync(p).isDirectory() } catch { /* 当不存在 */ }
    if (!isDir) return `目录不存在：${p}`
    return null
  }

  // 【三条文案不一样，不能统一】前端可能直接把它显示给用户
  r.post('/plan', (req, res) => {
    const p = bodyPath(req)
    const err = validate(p)
    if (err) { fail(res, 400, err); return }
    try {
      ok(res, deps.installer.plan(p as string))
    } catch (e) {
      if (e instanceof JsonError) {
        fail(res, 400, `settings.json 解析失败，为避免覆盖你的配置，这次没有继续：${e.message}`)
        return
      }
      throw e   // C# 只 catch JsonException，其他交给框架 → 500
    }
  })

  r.post('/apply', (req, res) => {
    const p = bodyPath(req)
    const err = validate(p)
    if (err) { fail(res, 400, err); return }
    try {
      ok(res, deps.installer.apply(p as string,{
        overwrite: bodyOverwrite(req),
      }))
    } catch (e) {
      if (e instanceof JsonError) {
        fail(res, 400, `settings.json 解析失败，为避免覆盖你的配置，这次没有写：${e.message}`)
        return
      }
      // 权限不够 / 文件被占用：可能已经写了半个，.bak 在，要告诉用户怎么救
      fail(res, 500, `写入失败：${(e as Error).message}（若文件已被改动，可用同目录下的 settings.json.bak 恢复）`)
    }
  })

  r.post('/remove', (req, res) => {
    const p = bodyPath(req)
    const err = validate(p)
    if (err) { fail(res, 400, err); return }
    try {
      ok(res, deps.installer.remove(p as string))
    } catch (e) {
      if (e instanceof JsonError) {
        fail(res, 400, `settings.json 解析失败，为避免破坏你的配置，这次没有改：${e.message}`)
        return
      }
      fail(res, 500, `删除失败：${(e as Error).message}`)
    }
  })

  return r
}
