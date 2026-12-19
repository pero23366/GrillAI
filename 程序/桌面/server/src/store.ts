import fs from 'node:fs'
import path from 'node:path'

// 和 ReportDto.cs 一一对应。字段名必须驼峰 —— C# 的 JsonSerializerDefaults.Web
// 会做驼峰化，JS 对象天然是这样，两边落盘格式才对得上。
export type Summary = { total: number; red: number; yellow: number; green: number }

export type Item = {
  pageId: string
  status: string
  strength: string
  symptom: string
  whyItMatters: string
  trust: string
  manualCheck: string
  challengeForHuman: string
  detail: string
  missingTools?: string[]
}

export type Report = {
  runId: string
  title: string
  generatedAt: string
  source: string
  summary: Summary
  items: Item[]
}

// runId 会拼进文件名，不挡就等着 ../.. 的路径穿越。
// C# 逐字符判断 IsAsciiLetterOrDigit，正则等价。
const SAFE_RUN_ID = /^[A-Za-z0-9-]{1,64}$/
export const isSafeRunId = (id: string): boolean => SAFE_RUN_ID.test(id)

// 【这是 C# 强类型反序列化的弱化替代】
// JSON.parse 只验语法，不验字段类型；C# 的 JsonSerializer 遇到 "runId": 123 会抛。
// 少了这一层，一个手改坏的文件会被当成正常报告缓存进内存，之后每次请求都返回残缺对象。
function isReport(v: unknown): v is Report {
  if (!v || typeof v !== 'object') return false
  const o = v as Record<string, unknown>
  return typeof o.runId === 'string'
    && typeof o.generatedAt === 'string'
    && Array.isArray(o.items)
}

// 【为什么是工厂，且只能调用一次】
// C# 里 ReportStore 是 Singleton，DI 保证进程内唯一。
// Node 没有容器，唯一性靠「index.ts 只 createStore 一次」这个约定。
// 调用两次 = 两个 Map、两份缓存、落盘路径打架。
export function createStore(dataDir: string) {
  const dir = path.join(dataDir, 'runs')
  const map = new Map<string, Report>()
  let latest: Report | null = null

  // C# 的 Directory.CreateDirectory：不存在就建，已存在不报错
  fs.mkdirSync(dir, { recursive: true })
  console.log(`报告落盘目录：${dir}`)

  function save(report: Report): void {
    // 先内存、后磁盘，顺序和 C# 一致；写盘不 try-catch ——
    // 持久化悄悄失败比检查失败更糟：用户以为存住了，重启后链接全废。
    map.set(report.runId, report)
    latest = report

    const file = path.join(dir, `${report.runId}.json`)
    fs.writeFileSync(file, JSON.stringify(report, null, 2), 'utf8')
  }

  function get(runId: string): Report | null {
    const cached = map.get(runId)
    if (cached) return cached

    if (!isSafeRunId(runId)) return null

    const file = path.join(dir, `${runId}.json`)
    if (!fs.existsSync(file)) return null

    try {
      const parsed: unknown = JSON.parse(fs.readFileSync(file, 'utf8'))
      if (!isReport(parsed)) return null
      map.set(runId, parsed)   // 读一次就缓存，和 C# 一样
      return parsed
    } catch {
      // 单个文件坏了不该让整个服务起不来（对应 catch JsonException）
      return null
    }
  }

  // C# 的 Latest 是属性，懒加载。这里换成函数，时机一样：
  // 内存有就返回，没有才翻磁盘 —— 注意 null 不缓存，下次还会再读，
  // 这一点也和 C# 一致（它把 null 赋给 _latest，下次仍然会重新 Load）。
  function current(): Report | null {
    if (latest) return latest
    latest = loadLatestFromDisk()
    return latest
  }

  function loadLatestFromDisk(): Report | null {
    try {
      const newest = fs.readdirSync(dir)
        .filter((f) => f.startsWith('run-') && f.endsWith('.json'))
        .sort()
        .pop()          // C# 是 OrderByDescending + First，等价

      if (!newest) return null

      const parsed: unknown = JSON.parse(fs.readFileSync(path.join(dir, newest), 'utf8'))
      return isReport(parsed) ? parsed : null
    } catch {
      return null
    }
  }

  return { save, get, latest: current }
}

export type Store = ReturnType<typeof createStore>
