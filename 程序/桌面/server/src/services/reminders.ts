import {
  REMINDERS_VERSION,
  loadReminders,
  saveReminders as writeReminders,
  validateReminders,
} from '../../../../工具/lib/reminders-store.mjs'

export type ReminderSource = 'manual' | 'criterion'

export type Reminder = {
  id: string
  title: string
  body: string
  enabled: boolean
  source: ReminderSource
  pageId?: string
  updatedAt: string
}

export type RemindersConfig = {
  version: number
  reminders: Reminder[]
}

export type RemindersLoadResult = {
  config: RemindersConfig
  source: 'file' | 'default'
  warning: string | null
  backupPath: string | null
}

/** 请求数据不合法：路由应返回 400 */
export class ReminderInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ReminderInputError'
  }
}

type ValidateResult =
  | { ok: true; config: RemindersConfig }
  | { ok: false; errors: string[] }


/**
 * 个性化提醒服务。
 * 每次操作都读取磁盘上的独立文件，不缓存，也不触碰 settings.json。
 */

export function createRemindersService(deps: { dataDir: string }) {
  /** 读取提醒；文件不存在或损坏时由共享模块回退空列表 */
  function getReminders(): RemindersLoadResult {
    return loadReminders({ dataDir: deps.dataDir }) as RemindersLoadResult
  }

   /**
   * 整表保存提醒列表。
   * 结构或字段非法抛 ReminderInputError；写盘失败抛普通错误。
   */
  function saveReminders(reminders: unknown): RemindersConfig {
    const checked = validateReminders({
      version: REMINDERS_VERSION,
      reminders,
    })as ValidateResult

    if (!checked.ok) {
      throw new ReminderInputError(checked.errors.join('；'))
    }

    return writeReminders({
      dataDir: deps.dataDir,
      reminders: checked.config.reminders,
    }) as RemindersConfig
  }

  return { getReminders, saveReminders }
}
export type RemindersService = ReturnType<typeof createRemindersService>