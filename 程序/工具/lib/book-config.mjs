import fs from 'node:fs'
import path from 'node:path'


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

/** 配置文件完整路径 */
function settingsPath(dataDir) {
    return path.join(dataDir, BOOK_CONFIG_RELATIVE_PATH)
}

/** 把损坏文件改名备份，返回备份路径 */
function backupCorruptFile(file) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-')
    let backup = `${file}.corrupt-${stamp}`

    //防止重名覆盖
    let seq = 1
    while (fs.existsSync(backup)) {
        backup = `${file}.corrupt-${stamp}-${seq++}`
    }

    fs.renameSync(file, backup)
    //返回备份
    return backup
}

/**
 * 读取配置。不存在返回默认配置；损坏时备份后回退默认配置并返回告警。
 * @returns {{
 *   config: BookConfig,
 *   source: 'file' | 'default',
 *   warning: string | null,
 *   backupPath: string | null,
 * }}
 */

export function loadBookConfig({ dataDir, criteria }) {
    const file = settingsPath(dataDir)
    const fallback = () => defaultBookConfig(criteria)

    if (!fs.existsSync(file)) {
        return {
            config: fallback(),
            source: 'default',
            warning: null,
            backupPath: null,
        }
    }

    try {
        const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
        const checked = validateBookConfig(parsed, criteria)
        if (!checked.ok) throw new Error(checked.errors.join('；'))
        return {
            config: checked.config,
            source: 'file',
            warning: null,
            backupPath: null,
        }
    } catch (error) {
        const reason = error instanceof Error ? error.message : String(error)
        let backupPath = null
        let warning = `配置文件损坏，已回退默认配置：${reason}`
        try {
            backupPath = backupCorruptFile(file)
            warning += `；损坏文件已备份到 ${backupPath}`
        } catch (backupError) {
            const backupReason =
                backupError instanceof Error
                    ? backupError.message
                    : String(backupError)
            warning += `；损坏文件备份失败：${backupReason}`
        }
        return {
            config: fallback(),
            source: 'default',
            warning,
            backupPath,
        }
    }
}

/** 写临时文件再替换，避免留下半截 JSON */
function writeBookConfig({ dataDir, criteria, config }) {
    const checked = validateBookConfig(config, criteria)
    if (!checked.ok) {
        throw new Error(`配置不合法：${checked.errors.join('；')}`)
    }

    const file = settingsPath(dataDir)
    const dir = path.dirname(file)
    const tmp = `${file}.${process.pid}.${Date.now()}.tmp`

    try {
        fs.mkdirSync(dir, { recursive: true })
        fs.writeFileSync(tmp, `${JSON.stringify(checked.config, null, 2)}\n`, 'utf8')
        fs.renameSync(tmp, file)
    } catch (error) {
        try {
            fs.unlinkSync(tmp)
        } catch {
            /* 临时文件可能尚未创建 */
        }
        const reason = error instanceof Error ? error.message : String(error)
        throw new Error(`保存质疑之书配置失败：${reason}`)
    }

    return checked.config
}

/** 只保存判据启用集合，保留磁盘上的 Hook 集合 */
export function saveCriteria({ dataDir, criteria, enabledIds }) {
    const current = loadBookConfig({ dataDir, criteria }).config
    return writeBookConfig({
        dataDir,
        criteria,
        config: {
            ...current,
            enabledCriterionIds: enabledIds,
        },
    })
}

/** 只保存 Hook 集合，不要求 id 当前处于启用状态 */
export function saveHook({ dataDir, criteria, hookIds }) {
    const current = loadBookConfig({ dataDir, criteria }).config
    return writeBookConfig({
        dataDir,
        criteria,
        config: {
            ...current,
            hookCriterionIds: hookIds,
        },
    })
}

/**
 * 供 Hook 使用的严格只读入口。
 * - 不创建目录，不备份，不重命名，不修改磁盘；
 * - 文件不存在返回 missing，由调用方按默认配置处理；
 * - 损坏、结构非法、不可读都明确失败，不回退默认配置。
 * @returns {{
 *   status: 'ok',
 *   config: BookConfig,
 * } | {
 *   status: 'missing',
 * } | {
 *   status: 'invalid' | 'unreadable',
 *   reason: string,
 * }}
 */

export function readBookConfigStrict({ dataDir, criteria }) {
    const file = settingsPath(dataDir)
    //区分“不存在”和“读不了”
    let raw
    try {
        raw = fs.readFileSync(file, 'utf8')
    } catch (error) {
        if (error && error.code === 'ENOENT') {
            return { status: 'missing' }
        }
        const reason = error instanceof Error ? error.message : String(error)
        return {
            status: 'unreadable',
            reason: `无法读取配置文件（${file}）：${reason}`,
        }
    }
    //解析 JSON(保证是合法 JSON)
    let parsed
    try {
        parsed = JSON.parse(raw)
    } catch (error) {
        const reason = error instanceof Error ? error.message : String(error)
        return {
            status: 'invalid',
            reason: `配置文件不是合法 JSON：${reason}`,
        }
    }
    //业务校验
    const checked = validateBookConfig(parsed, criteria)
    if (!checked.ok) {
        return {
            status: 'invalid',
            reason: `配置内容不合法：${checked.errors.join('；')}`,
        }
    }
    //返回规范化配置
    return {
        status: 'ok',
        config: checked.config,
    }
}