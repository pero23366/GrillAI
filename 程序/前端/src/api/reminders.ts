import { httpGet, httpPut } from './request'
import {
    mockFetchBookReminders,
    mockSaveBookReminders,
} from '@/mock/book/reminders'
import type { BookReminder } from '@/types/book'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === '1'

/** 提醒文件落盘后的配置结构 */
export interface BookRemindersConfig {
    version: number
    reminders: BookReminder[]
}

/** GET / PUT /api/book/reminders 的统一返回结构 */
export interface BookRemindersLoadResult {
    config: BookRemindersConfig
    source: 'file' | 'default'
    warning: string | null
    backupPath: string | null
}

/** 读取提醒；真实模式读磁盘，网页演示模式读 mock */
export function fetchBookReminders(): Promise<BookRemindersLoadResult> {
    if (USE_MOCK) return mockFetchBookReminders()
    return httpGet<BookRemindersLoadResult>('/book/reminders')
}

/** 整表保存提醒；返回保存后的完整结果 */
export function saveBookReminders(
    reminders: BookReminder[],
): Promise<BookRemindersLoadResult> {
    if (USE_MOCK) return mockSaveBookReminders(reminders)
    return httpPut<BookRemindersLoadResult>('/book/reminders', { reminders })
}