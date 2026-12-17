//常量与配置约定
export const BOOK_CONFIG_VERSION = 1
export const BOOK_CONFIG_RELATIVE_PATH = 'book/settings.json'


/**
 * @typedef {{ id: string, tools?: readonly string[] }} CriterionMeta
 * @typedef {{
 *   version: number,
 *   enabledCriterionIds: string[],
 *   hookCriterionIds: string[],
 * }} BookConfig
 * @typedef {{ ok: true, config: BookConfig }
 *   | { ok: false, errors: string[] }} ValidateResult
 */


//判断是否依赖额外工具
function extraTools(criterion) {
    return (criterion.tools ?? []).filter((tool) => tool && tool !== 'node')
}


//生成默认配置
export function defaultBookConfig(criteria) {
    const ids = criteria
        .filter((criterion) => extraTools(criterion).length === 0)
        .map((criterion) => criterion.id)

    return {
        version: BOOK_CONFIG_VERSION,
        enabledCriterionIds: [...ids],
        hookCriterionIds: [...ids],
    }
}


//校验 + 规范化
export function validateBookConfig(raw, criteria) {
    const errors = []
    //第一步：根对象校验
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        return { ok: false, errors: ['配置必须是对象'] }
    }
    //版本校验
    const value = /** @type {Record<string, unknown>} */ (raw)
    if (value.version !== BOOK_CONFIG_VERSION) {
        errors.push(`version 必须是 ${BOOK_CONFIG_VERSION}`)
    }
    //内部 normalize 规范化函数
    const normalize = (input, field) => {
        if (!Array.isArray(input)) {
            errors.push(`${field} 必须是字符串数组`)
            return []
        }

        const known = new Set(criteria.map((criterion) => criterion.id))
        const chosen = new Set()

        for (const id of input) {
            if (typeof id !== 'string' || id.trim() === '') {
                errors.push(`${field} 只能包含非空字符串`)
            } else if (!known.has(id)) {
                errors.push(`${field} 包含未知判据：${id}`)
            } else {
                chosen.add(id)
            }
        }

        return criteria
            .filter((criterion) => chosen.has(criterion.id))
            .map((criterion) => criterion.id)
    }
    //分别校验两个名单
    const enabledCriterionIds = normalize(
        value.enabledCriterionIds,
        'enabledCriterionIds',
    )
    const hookCriterionIds = normalize(
        value.hookCriterionIds,
        'hookCriterionIds',
    )
    if (errors.length) return { ok: false, errors }

    return {
        ok: true,
        config: {
            version: BOOK_CONFIG_VERSION,
            enabledCriterionIds,
            hookCriterionIds,
        },
    }
}