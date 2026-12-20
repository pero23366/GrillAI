/* =========================================================
   质疑之书 · 网页 demo 提醒 mock
   只在 VITE_USE_MOCK=1 时使用；
   只是让页面有数据可展示，不做校验、不写盘，刷新恢复初始。
   ========================================================= */

import { INITIAL_REMINDERS } from './book'
import type { BookReminder } from '@/types/book'
import type { BookRemindersLoadResult } from '@/api/reminders'

let demo: BookReminder[] = INITIAL_REMINDERS.map((item) => ({ ...item }))

function snapshot(source: 'default' | 'file'): BookRemindersLoadResult {
    return {
        config: {
            version: 1,
            reminders: demo.map((item) => ({ ...item })),
        },
        source,
        warning: null,
        backupPath: null,
    }
}

export async function mockFetchBookReminders() {
    return snapshot('default')
}

export async function mockSaveBookReminders(reminders: BookReminder[]) {
    demo = reminders.map((item) => ({ ...item }))
    return snapshot('file')
}
