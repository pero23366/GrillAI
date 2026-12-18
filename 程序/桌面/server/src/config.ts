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
  bookPath: string
}

export function loadConfig(): Config {
  const { values } = parseArgs({
    options: {
      node: { type: 'string', default: 'node' },
      'tools-dir': { type: 'string' },
      'data-dir': { type: 'string' },
      'hook-node': { type: 'string' },
      port: { type: 'string', default: '5000' },
      'book': { type: 'string' },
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

  // 判据书路径：打包态在 tools 同级 book，开发态在仓库数据目录。
  const bookPath = path.resolve(
    values.book ??
    firstExisting([
      path.resolve(toolsDir, '../book/tier1.json'),
      path.resolve(toolsDir, '../../数据/book/tier1.json'),
    ]),
  )

  if (!fs.existsSync(bookPath) || !fs.statSync(bookPath).isFile()) {
    throw new Error(
      `找不到判据书 tier1.json：${bookPath}；可用 --book 指定书源路径`,
    )
  }


  return {
    port: Number(values.port),
    // 【为什么有 !】C# 的 required 保证非空；TS 里 default 只在"没传"时生效，
    // 类型上仍然是 string | undefined，这个 ! 是在声明"默认值兜住了"。
    nodeExe: values.node!,
    hookNode: values['hook-node'] ?? values.node!,
    toolsDir,
    dataDir,
    bookPath,
  }
}
