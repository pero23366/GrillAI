import { parseArgs } from 'node:util'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import fs from 'node:fs'

const HERE = path.dirname(fileURLToPath(import.meta.url))

function firstExisting(candidates: string[]): string {
  return candidates.find((p) => fs.existsSync(p)) ?? candidates[candidates.length - 1]
}

export type Config = {
  port: number
  nodeExe: string
  hookNode: string
  toolsDir: string
  dataDir: string
}

export function loadConfig(): Config {
  const { values } = parseArgs({
    options: {
      node: { type: 'string', default: 'node' },
      'tools-dir': { type: 'string' },
      'data-dir': { type: 'string' },
      'hook-node': { type: 'string' },
      port: { type: 'string', default: '5000' },
    },
    allowPositionals: true,
  })

  // 【这两个 path.resolve 对的是 C# 的 Path.GetFullPath】
  // 少了它，用户传相对路径时 spawn 会按 server 自己的工作目录解析，位置就错了。
  const toolsDir = path.resolve(
    values['tools-dir'] ?? firstExisting([
      path.resolve(HERE, '../tools'),
      path.resolve(HERE, '../../../工具'),
    ])
  )

  const dataDir = path.resolve(
    values['data-dir'] ??
      path.join(process.env.APPDATA ?? process.cwd(), 'GrillAI', '数据')
  )

  return {
    port: Number(values.port),
    // 【为什么有 !】C# 的 required 保证非空；TS 里 default 只在"没传"时生效，
    // 类型上仍然是 string | undefined，这个 ! 是在声明"默认值兜住了"。
    nodeExe: values.node!,
    hookNode: values['hook-node'] ?? values.node!,
    toolsDir,
    dataDir,
  }
}
