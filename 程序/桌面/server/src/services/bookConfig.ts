import fs from 'node:fs'

import {
  loadBookConfig,
  saveCriteria as writeCriteria,
  saveHook as writeHook,
  validateBookConfig,
} from '../../../../工具/lib/book-config.mjs'

type CriterionMeta = {
  id: string
  tools: readonly string[]
}

type BookConfig = {
  version: number
  enabledCriterionIds: string[]
  hookCriterionIds: string[]
}

type BookConfigLoadResult = {
  config: BookConfig
  source: 'file' | 'default'
  warning: string | null
  backupPath: string | null
}

type ValidateResult =
  | { ok: true; config: BookConfig }
  | { ok: false; errors: string[] }

  /** 输入不合法：路由应返回 400 */
export class BookConfigInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BookConfigInputError'
  }
}

/** 从 tier1.json 提取配置需要的判据元数据 */
function readCriteria(bookPath: string): CriterionMeta[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(fs.readFileSync(bookPath, 'utf8'))
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    throw new Error(`读取判据书失败（${bookPath}）：${reason}`)
  }

  if (!Array.isArray(parsed)) {
    throw new Error(`判据书必须是数组：${bookPath}`)
  }

  const seen = new Set<string>()
  const criteria = parsed.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(`判据书第 ${index + 1} 条不是对象`)
    }

    const record = item as Record<string, unknown>
    if (typeof record.id !== 'string' || record.id.trim() === '') {
      throw new Error(`判据书第 ${index + 1} 条缺少有效 id`)
    }
    if (seen.has(record.id)) {
      throw new Error(`判据书存在重复 id：${record.id}`)
    }
    if (record.tools !== undefined && !Array.isArray(record.tools)) {
      throw new Error(`判据 ${record.id} 的 tools 不是数组`)
    }

    const tools = record.tools ?? []
    if (tools.some((tool) => typeof tool !== 'string')) {
      throw new Error(`判据 ${record.id} 的 tools 只能包含字符串`)
    }

    seen.add(record.id)
    return { id: record.id, tools: tools as string[] }
  })

  if (criteria.length === 0) {
    throw new Error(`判据书没有判据条目：${bookPath}`)
  }
  return criteria
}

/** 创建书配置服务：判据元数据在创建时读取一次 */
export function createBookConfigService(deps: {
  dataDir: string
  bookPath: string
}) {
  const criteria = readCriteria(deps.bookPath)
/** 读取配置；文件缺失或损坏时由共享模块回退默认值 */
  function getConfig(): BookConfigLoadResult {
    return loadBookConfig({
      dataDir: deps.dataDir,
      criteria,
    }) as BookConfigLoadResult
  }

  /** 只保存判据启用集合；非法输入抛 BookConfigInputError */
  function saveCriteria(enabledIds: unknown): BookConfig {
    const checked = validateBookConfig(
      {
        ...getConfig().config,
        enabledCriterionIds: enabledIds,
      },
      criteria,
    ) as ValidateResult

    if (!checked.ok) {
      throw new BookConfigInputError(checked.errors.join('；'))
    }

    return writeCriteria({
      dataDir: deps.dataDir,
      criteria,
      enabledIds: checked.config.enabledCriterionIds,
    }) as BookConfig
  }

   /** 只保存 Hook 集合；非法输入抛 BookConfigInputError */
  function saveHook(hookIds: unknown): BookConfig {
    const checked = validateBookConfig(
      {
        ...getConfig().config,
        hookCriterionIds: hookIds,
      },
      criteria,
    ) as ValidateResult

    if (!checked.ok) {
      throw new BookConfigInputError(checked.errors.join('；'))
    }

    return writeHook({
      dataDir: deps.dataDir,
      criteria,
      hookIds: checked.config.hookCriterionIds,
    }) as BookConfig
  }

    return { getConfig, saveCriteria, saveHook }
}

export type BookConfigService = ReturnType<typeof createBookConfigService>