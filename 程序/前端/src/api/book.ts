import { httpGet, httpPut } from './request'

/** 后端落盘的质疑之书配置 */
export interface BookServerConfig {
    version: number
    enabledCriterionIds: string[]
    hookCriterionIds: string[]
}

/** GET /api/book/config 的返回数据 */
export interface BookConfigLoadResult {
    config: BookServerConfig
    source: 'file' | 'default'
    warning: string | null
    backupPath: string | null
}

/** 读取配置；文件缺失或损坏时后端会回退默认值并返回告警 */
export function fetchBookConfig(): Promise<BookConfigLoadResult> {
    return httpGet<BookConfigLoadResult>('/book/config')
}

/** 只保存判据启用集合，返回后端规范化后的完整配置 */
export function saveBookCriteria(
    enabledCriterionIds: string[],
): Promise<BookServerConfig> {
    return httpPut<BookServerConfig>('/book/criteria', {
        enabledCriterionIds,
    })
}

/** 只保存 Hook 选择，返回后端规范化后的完整配置 */
export function saveBookHook(
    hookCriterionIds: string[],
): Promise<BookServerConfig> {
    return httpPut<BookServerConfig>('/book/hook', {
        hookCriterionIds,
    })
}
