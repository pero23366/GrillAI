/* =========================================================
   质疑之书 · 网页 demo 配置 mock
   只在 VITE_USE_MOCK=1 时使用；刷新页面恢复初始演示状态。
   ========================================================= */

import {
    BOOK_PAGES,
    INITIAL_ENABLED_IDS,
    INITIAL_HOOK_IDS,
} from './book'
import type {
    BookConfigLoadResult,
    BookServerConfig,
} from '@/api/book'

/** 当前演示配置：保存只改内存，不写磁盘 */
let state: BookServerConfig = {
    version: 1,
    enabledCriterionIds: [...INITIAL_ENABLED_IDS],
    hookCriterionIds: [...INITIAL_HOOK_IDS],
}

/** 去重并按书页顺序排列，模拟后端的规范化结果 */
function normalize(ids: readonly string[]): string[] {
    const chosen = new Set(ids)
    return BOOK_PAGES.filter((page) => chosen.has(page.id)).map(
        (page) => page.id,
    )
}

/** 返回副本，避免调用方直接改到 mock 内部状态 */
function cloneConfig(): BookServerConfig {
    return {
        version: state.version,
        enabledCriterionIds: [...state.enabledCriterionIds],
        hookCriterionIds: [...state.hookCriterionIds],
    }
}

export async function mockFetchBookConfig(): Promise<BookConfigLoadResult> {
    return {
        config: cloneConfig(),
        source: 'default',
        warning: null,
        backupPath: null,
    }
}

export async function mockSaveBookCriteria(
    enabledCriterionIds: string[],
): Promise<BookServerConfig> {
    state = {
        ...state,
        enabledCriterionIds: normalize(enabledCriterionIds),
    }
    return cloneConfig()
}

export async function mockSaveBookHook(
    hookCriterionIds: string[],
): Promise<BookServerConfig> {
    state = {
        ...state,
        hookCriterionIds: normalize(hookCriterionIds),
    }
    return cloneConfig()
}
