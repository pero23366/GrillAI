/* =========================================================
   质疑之书 · 数据类型
   只放类型，不放假数据、不放状态逻辑。
   真实判据字段对应 数据/book/tier1.json。
   ========================================================= */

/* ---------- 真实书源 ---------- */

/** 判据强度；同时对应页面的一档 / 二档 / 三档 */
export type BookStrength = 'strong' | 'medium' | 'weak'

/** 书源 tier1.json 当前使用的判据类型 */
export type BookVerdictType = 'regex' | 'command'

/** 检测器怎样才算通过 */
export type BookPassOn = 'no-match' | 'exit-0' | 'exit-nonzero'

/**
 * 判据的机器检测规则。
 * 字段保持与 tier1.json 同名，方便之后直接接收真实数据。
 */
export interface BookVerdict {
    type: BookVerdictType
    spec: string
    passOn: BookPassOn
    scope?: string
    flags?: string
    unknownIfOutputMatches?: string
}

/** 判据依赖的工具。node 虽未出现在当前 tier1.json，依赖章需要它 */
export type BookToolId = 'node' | 'git' | 'npm'

/**
 * tier1.json 中一条判据的原始结构。
 * 这里只保留现有字段；以后加判据时优先在这里补类型。
 */
export interface BookCriterionSource {
    id: string
    tier: 1 | 2 | 3
    trust: string
    symptom: string
    whyItMatters: string
    manualCheck: string
    challengeForHuman: string
    challengeForAgent: string
    verdict: BookVerdict

    /** 有的判据依赖 package.json，有的依赖 .git */
    requires?: string
    tools: BookToolId[]
    strength: BookStrength
}

/* ---------- 书页展示数据 ---------- */

/** 上次体检结果；null 表示还没体检过，不等于通过 */
export type BookLastResult = {
    status: 'red' | 'yellow' | 'green' | 'unknown'
    summary: string
    /** 已定位的问题位置，例如 src/config.ts:12 */
    location?: string
} | null

/**
 * 前端 mock 给书源补的展示信息。
 * 不进 tier1.json，也不参与真正的检测。
 */
export interface BookPageMeta {
    /** 对应 BookCriterionSource.id */
    id: string
    /** 书页序号，例如 01 */
    no: string
    /** 菱形印章里的单字，例如「钥」 */
    mark: string
    /** 比 symptom 更短的标题，例如「密钥写死在代码里」 */
    title: string
    lastResult: BookLastResult
}

/** 书页详情实际使用的数据 = 真实书源 + 展示补充 */
export type BookPage = BookCriterionSource & BookPageMeta

/* ---------- 章节与筛选 ---------- */

export type BookChapterKey = 'cover' | 'criteria' | 'deps' | 'hook' | 'mine'

export interface BookChapter {
    key: BookChapterKey
    label: string
}

/** 全部 / 一档 / 二档 / 三档 */
export type BookTierFilter = 'all' | BookStrength

/* ---------- 两层开关状态 ---------- */

/**
 * 判据层与 Hook 层各自记录一份 id 集合。
 *
 * enabledPageIds：判据启用，手动体检也使用。
 * hookPageIds：用户希望收工自动检查的判据选择。
 * savedHookPageIds：上次点「确定」保存的 Hook 选择。
 *
 * 真正参与自动检查的是：
 * enabledPageIds ∩ hookPageIds
 *
 * 注意：hookPageIds 里允许暂时保留已关闭判据的选择。
 * 这样重新启用判据时，不必让用户重新勾 Hook。
 */
export interface BookToggleState {
    enabledPageIds: Set<string>
    hookPageIds: Set<string>
    savedHookPageIds: Set<string>
}

/** Hook 章是否已保存。dirty 由两份 Hook 集合比较得出 */
export type BookSaveState = 'saved' | 'dirty'

/* ---------- 后端配置 ---------- */

/** 桌面 server /api/book 保存到磁盘的配置结构 */
export interface BookConfig {
    version: 1
    enabledCriterionIds: string[]
    hookCriterionIds: string[]
}

/** GET /api/book/config 的返回数据 */
export interface BookConfigLoadResult {
    config: BookConfig
    source: 'file' | 'default'
    warning: string | null
    backupPath: string | null
}

/* ---------- 依赖工具 ---------- */

export interface BookToolState {
    id: BookToolId
    label: string
    installed: boolean
    /** 未安装时为 null，例如 npm 的 10.8.2 */
    version: string | null
}

/* ---------- 个性化提醒 ---------- */

/** 手动添加，或从某条判据存过来 */
export type BookReminderSource = 'manual' | 'criterion'

export interface BookReminder {
    id: string
    title: string
    body: string
    enabled: boolean
    source: BookReminderSource
    /** source 为 criterion 时，记录来源判据，允许以后跳回原书页 */
    pageId?: string
    /** 例如 2026-12-15 */
    updatedAt: string
}
