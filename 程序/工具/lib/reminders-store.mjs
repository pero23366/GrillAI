import fs from 'node:fs'
import path from 'node:path'

export const REMINDERS_VERSION = 1
export const REMINDERS_RELATIVE_PATH = 'book/reminders.json'

const TITLE_MAX = 40
const BODY_MAX = 140


/**
 * @typedef {{
 *   id: string,
 *   title: string,
 *   body: string,
 *   enabled: boolean,
 *   source: 'manual' | 'criterion',
 *   pageId?: string,
 *   updatedAt: string,
 * }} Reminder
 *
 * @typedef {{
 *   version: number,
 *   reminders: Reminder[],
 * }} RemindersConfig
 *
 * @typedef {{ ok: true, config: RemindersConfig }
 *   | { ok: false, errors: string[] }} ValidateResult
 */

function remindersPath(dataDir) {
    return path.join(dataDir, REMINDERS_RELATIVE_PATH)
}

function errorText(error) {
    return error instanceof Error ? error.message : String(error)
}

function readText(value, field, max, errors, index) {
    if (typeof value !== 'string') {
        errors.push(`第 ${index + 1} 条提醒的 ${field} 必须是字符串`)
        return ''
    }

    const text = value.trim()
    if (!text) {
        errors.push(`第 ${index + 1} 条提醒的 ${field} 不能为空`)
    } else if (text.length > max) {
        errors.push(`第 ${index + 1} 条提醒的 ${field} 不能超过 ${max} 个字`)
    }
    return text
}

/**
 * 校验并规范化整份提醒数据。
 * 只返回约定字段，忽略对象上多余的旧字段。
 */

export function validateReminders(raw) {
    const errors = []

    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        return { ok: false, errors: ['提醒数据必须是对象'] }
    }

    const value = /** @type {Record<string, unknown>} */ (raw)

    if (value.version !== REMINDERS_VERSION) {
        errors.push(`version 必须是 ${REMINDERS_VERSION}`)
    }

    if (!Array.isArray(value.reminders)) {
        errors.push('reminders 必须是数组')
        return { ok: false, errors }
    }

    const seenIds = new Set()

    const reminders = value.reminders.map((item, index) => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) {
            errors.push(`第 ${index + 1} 条提醒不是对象`)
            return null
        }

        const r = /** @type {Record<string, unknown>} */ (item)
        const id = readText(r.id, 'id', 100, errors, index)
        const title = readText(r.title, '标题', TITLE_MAX, errors, index)
        const body = readText(r.body, '内容', BODY_MAX, errors, index)

        if (id && seenIds.has(id)) {
            errors.push(`提醒 id 重复：${id}`)
        }
        if (id) seenIds.add(id)

        if (typeof r.enabled !== 'boolean') {
            errors.push(`第 ${index + 1} 条提醒的 enabled 必须是布尔值`)
        }

        if (r.source !== 'manual' && r.source !== 'criterion') {
            errors.push(`第 ${index + 1} 条提醒的 source 必须是 manual 或 criterion`)
        }

        let pageId
        if (r.source === 'criterion') {
            if (typeof r.pageId !== 'string' || !r.pageId.trim()) {
                errors.push(`第 ${index + 1} 条判据提醒缺少 pageId`)
            } else {
                pageId = r.pageId.trim()
            }
        }

        if (typeof r.updatedAt !== 'string' || !r.updatedAt.trim()) {
            errors.push(`第 ${index + 1} 条提醒缺少 updatedAt`)
        } else if (!/^\d{4}-\d{2}-\d{2}$/.test(r.updatedAt.trim())) {
            errors.push(`第 ${index + 1} 条提醒的 updatedAt 必须是 YYYY-MM-DD`)
        }

        return {
            id,
            title,
            body,
            enabled: r.enabled === true,
            source: r.source,
            updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt.trim() : '',
            ...(pageId ? { pageId } : {}),
        }
    })

    if (errors.length > 0) return { ok: false, errors }

    return {
        ok: true,
        config: {
            version: REMINDERS_VERSION,
            reminders: /** @type {Reminder[]} */ (reminders),
        },
    }
}

/** 把损坏文件改名备份，返回备份路径 */
function backupCorruptFile(file) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-')
    let backup = `${file}.corrupt-${stamp}`
    let seq = 1

    while (fs.existsSync(backup)) {
        backup = `${file}.corrupt-${stamp}-${seq++}`
    }

    fs.renameSync(file, backup)
    return backup
}

/**
 * 读取提醒。
 * 文件不存在：返回空列表，不创建文件。
 * 文件损坏：备份原文件，回退空列表并返回告警。
 *
 * @returns {{
 *   config: RemindersConfig,
 *   source: 'file' | 'default',
 *   warning: string | null,
 *   backupPath: string | null,
 * }}
 */
export function loadReminders({ dataDir }) {
    const file = remindersPath(dataDir)
    const fallback = () => ({
        version: REMINDERS_VERSION,
        reminders: [],
    })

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
        const checked = validateReminders(parsed)

        if (!checked.ok) {
            throw new Error(checked.errors.join('；'))
        }

        return {
            config: checked.config,
            source: 'file',
            warning: null,
            backupPath: null,
        }
    } catch (error) {
        const reason = errorText(error)
        let backupPath = null
        let warning = `提醒文件损坏，已回退为空列表：${reason}`

        try {
            backupPath = backupCorruptFile(file)
            warning += `；损坏文件已备份到 ${backupPath}`
        } catch (backupError) {
            warning += `；损坏文件备份失败：${errorText(backupError)}`
        }

        return {
            config: fallback(),
            source: 'default',
            warning,
            backupPath,
        }
    }
}

/**
 * 保存整份提醒列表。
 * @param {{ dataDir: string, reminders: unknown }} options
 * @returns {RemindersConfig}
 */
export function saveReminders({ dataDir, reminders }) {
    const checked = validateReminders({
        version: REMINDERS_VERSION,
        reminders,
    })

    if (!checked.ok) {
        throw new Error(`提醒数据不合法：${checked.errors.join('；')}`)
    }

    const file = remindersPath(dataDir)
    const dir = path.dirname(file)
    const tmp = `${file}.${process.pid}.${Date.now()}.tmp`

    try {
        fs.mkdirSync(dir, { recursive: true })
        fs.writeFileSync(
            tmp,
            `${JSON.stringify(checked.config, null, 2)}\n`,
            'utf8',
        )
        fs.renameSync(tmp, file)
    } catch (error) {
        try {
            fs.unlinkSync(tmp)
        } catch {
            /* 临时文件可能尚未创建 */
        }
        throw new Error(`保存个性化提醒失败：${errorText(error)}`)
    }

    return checked.config
}