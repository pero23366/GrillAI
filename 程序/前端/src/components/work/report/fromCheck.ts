/**
 * 把 hook 落盘的两份检查记录，变成 05 页要渲染的东西。
 *
 * 这里不读文件、不碰 Vue：输入是两个 JSON，输出是一个视图对象。
 * 规则全在这一个函数里：哪条印、状态字写什么、有没有第二次。
 */

export type CheckPhase = 'first' | 'final'

/** check.mjs --json 的 results[] 一项（hook 落盘时原样存下来） */
export interface CheckResult {
    pageId: string
    status: 'red' | 'yellow' | 'green'
    block: boolean                    // 第一次检查时这一条有没有触发拦截
    strength: string
    hits?: Array<{ file: string; line: number }>
    detail?: string
    symptom?: string
    whyItMatters?: string
    trust?: string
    manualCheck?: string
    challenge?: string
    challengeForHuman?: string
}

export interface CheckSummary {
    total: number
    red: number
    yellow: number
    green: number
    block: boolean
}

/** check-first.json / check-final.json 的原样形状 */
export interface CheckRecord {
    phase: CheckPhase
    checkedAt: string                 // ISO（UTC）
    projectPath: string
    sessionId: string | null
    generationId: string | null
    results: CheckResult[]
    summary: CheckSummary
    error?: string                    // 这一份是"没跑成"的记录
}

// RowState 整个删掉。
// 'fixed' / 'still-red' / 'unchecked' 不是检查结果，是两次比较的结论；
// 把它们塞进单份报告，才逼出了 beforeSummary、beforeStatus 这些字段。

/** 一份报告里的一行：只描述这一次看到了什么，不描述"和上次比怎么样" */
export interface ReportRow {
    pageId: string
    no: string                        // '02'：它在全部判据里的原始位置，不随筛选/排序变化
    symptom: string                   // 已剥掉「问题：」前缀
    detail: string
    locations: string[]
    status: CheckResult['status']     // 这一次的颜色，决定编号与状态字的颜色
    changed: boolean                  // 和上一次比颜色变了没有。没有可比对象时恒为 false
}

export interface ReportView {
    phase: CheckPhase                 // 'first' | 'final'：决定标题写「修改前」还是「修改后」
    projectPath: string
    generatedAt: string               // 本地时间 'YYYY-MM-DD HH:mm'
    summary: CheckSummary             // 这一份自己的数字，不和另一份混
    rows: ReportRow[]                 // 占纸的条目，变动的在前
    restCount: number                 // 不占纸的条数，写「另外 N 条…」
    sessionId: string | null
    generationId: string | null
    error?: string                    // 这一份没跑成
}

/**
 * 两次检查之间的关系。它不渲染任何东西，只回答「改了几条、还差几条」。
 * 04 页的收工条和 05 页的顶部对比都读它，两处数字从此不会各说各的。
 */
export interface RunComparison {
    before: CheckSummary
    after: CheckSummary | null        // 没有可用的复检就是 null：不是 0 红，是"不知道"
    changedIds: string[]              // 颜色变了的：给「修改后」排序，把变动的提到前面
    fixedIds: string[]                // 其中红 → 绿：书上的「已修好」
    stillRedIds: string[]             // 红 → 红：改了一遍还是红
    toolErrorIds: string[]            // 红 → 黄：工具事故，这次判断不作数
    blockedCount: number              // 第一次拦下几条
    hasSecond: boolean                // 有没有一份跑成了的复检
    secondFailed: boolean             // 该复检却没跑成
}
/** 一组结果：同一个 pageId 算一类；count 是位置数，没有位置也至少算 1 个问题 */
export interface ResultGroup {
    pageId: string
    symptom: string
    detail: string
    status: CheckResult['status']
    locations: string[]
    count: number
}

/** 05 页按这个顺序印：修好 → 仍红 → 异常 → 黄 → 绿只计数 */
export interface ResultSections {
    fixedByHook: ResultGroup[]        // 第一次判红并拦截，复检变绿
    fixedWithoutHook: ResultGroup[]   // 复检变绿，但 Hook 没判红
    stillRed: ResultGroup[]           // 判红并拦截，复检仍红
    toolError: ResultGroup[]          // 判红并拦截，复检变黄
    yellow: ResultGroup[]             // 其余仍待定
    greenCount: number                // 不占纸的绿
    fixedByHookCount: number
    fixedWithoutHookCount: number
    fixedCount: number
}


const pad = (n: number) => String(n).padStart(2, '0')

// tier1.json 里十条 symptom 都是「问题：…」开头；书上不要那四个字
const stripPrefix = (s: string) => s.replace(/^问题[：:]\s*/, '')

// checkedAt 是 ISO(UTC)。直接 slice 会差 8 小时，必须按本地时区格式化
function formatLocal(iso: string): string {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return iso
    const p = (n: number) => pad(n)
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

// 位置优先用 check.mjs 新给的 hits；
// 旧记录没有 hits，就从 detail 末尾的「例: file:line」兜底。
// 只取位置，不取原文：原文里可能就是密钥。
function locationsOf(r: CheckResult): string[] {
    if (r.hits?.length) {
        return [...new Set(r.hits.map(h => `${h.file}:${h.line}`))]
    }
    const m = (r.detail ?? '').match(/例:\s*(.+?:\d+)\s*$/)
    return m ? [m[1]] : []
}

// 印不印：变动的必须印 —— 哪怕它现在是绿。
// 不印的话，"红变绿的那条"会被"绿不占纸"的规则吃掉，页面就永远显示不出"修好了什么"。
// 其余只印非绿：绿是"没问题"，不占纸。
function isPrinted(row: ReportRow): boolean {
    if (row.changed) return true
    return row.status !== 'green'
}


/**
 * 一份检查记录 → 一份报告视图。
 * 不认识另一份记录：这一步只回答"这次看到了什么"。
 * changedIds 是可选的排序提示，来自 compareChecks。
 */
export function buildReportView(rec: CheckRecord | null, changedIds?: readonly string[]): ReportView | null {
    if (!rec) return null                          // 没有这份记录，就没有这份报告

    // 这一份就没跑成：照样返回视图，让页面能说"没判成"，而不是留一张白纸
    if (rec.error && rec.results.length === 0) {
        return {
            phase: rec.phase,
            projectPath: rec.projectPath,
            generatedAt: formatLocal(rec.checkedAt),
            summary: rec.summary,
            rows: [],
            restCount: 0,
            sessionId: rec.sessionId,
            generationId: rec.generationId,
            error: rec.error,
        }
    }

    const changedSet = new Set(changedIds ?? [])

    // no 用原始下标：它表示"这是第几条判据"，不是"第几个被印出来"。
    // 排序后会出现 05、02、07 这种不连号，那是对的。
    const all: ReportRow[] = rec.results.map((r, i) => ({
        pageId: r.pageId,
        no: pad(i + 1),
        symptom: stripPrefix(r.symptom ?? ''),
        detail: r.detail ?? '',
        locations: locationsOf(r),
        status: r.status,
        changed: changedSet.has(r.pageId),
    }))

    const printed = all.filter(isPrinted)

    // 变动在前、其余在后。用两次 filter 拼接，不用 sort：
    // sort 的稳定性依赖引擎，分组拼接的结果是确定的
    const changed = printed.filter(r => r.changed)
    const rest = printed.filter(r => !r.changed)
    const rows = [...changed, ...rest]

    return {
        phase: rec.phase,
        projectPath: rec.projectPath,
        generatedAt: formatLocal(rec.checkedAt),
        summary: rec.summary,
        rows,
        restCount: all.length - rows.length,          // 被筛掉的必然是"没变动的绿"
        sessionId: rec.sessionId,
        generationId: rec.generationId,
    }
}

    /**
 * 两次检查放一起，只算差异。
 *
 * 它负责所有"跨两次"的判断，这些判断以前散在 rowState 里。
 * 输出三个分类而不是一个计数：页面要能说清"修好几条、还红几条、哪条工具判废了"。
 */
export function compareChecks(first: CheckRecord | null, final: CheckRecord | null): RunComparison | null {
    if (!first) return null                        // 没有第一次，就没有这一轮

    // 带 error 的 final 不是"零红"，是"没判成"：不能拿来当对比基准
    const usableFinal = final && !final.error ? final : null
    const hasSecond = !!usableFinal
    const secondFailed = first.summary.block === true && !hasSecond

    const blockedCount = first.results.filter(r => r.block).length

    if (!usableFinal) {
        return {
            before: first.summary,
            after: null,
            changedIds: [],
            fixedIds: [],
            stillRedIds: [],
            toolErrorIds: [],
            blockedCount,
            hasSecond: false,
            secondFailed,
        }
    }

    const beforeById = new Map(first.results.map(r => [r.pageId, r]))
    const changedIds: string[] = []
    const fixedIds: string[] = []
    const stillRedIds: string[] = []
    const toolErrorIds: string[] = []

    for (const after of usableFinal.results) {
        const before = beforeById.get(after.pageId)
        if (!before) continue                      // 新增的判据没有"前"，不参与比较

        // 颜色变了就算变动：红→绿、黄→绿、甚至黄→红（变差）都算。
        // 用"变了"而不是"修好了"做排序依据，Agent 顺手改绿的黄也能被提前
        if (before.status !== after.status) changedIds.push(after.pageId)

        // 下面三类只处理"第一次被拦下过"的：没拦过就谈不上"改了还是红"
        if (!before.block) continue
        if (after.status === 'green') fixedIds.push(after.pageId)
        else if (after.status === 'yellow') toolErrorIds.push(after.pageId)
        else stillRedIds.push(after.pageId)
    }

    return {
        before: first.summary,
        after: usableFinal.summary,
        changedIds,
        fixedIds,
        stillRedIds,
        toolErrorIds,
        blockedCount,
        hasSecond,
        secondFailed,
    }
}

function toResultGroup(row: ReportRow): ResultGroup {
    return {
        pageId: row.pageId,
        symptom: row.symptom,
        detail: row.detail,
        status: row.status,
        locations: row.locations,
        count: row.locations.length || 1,
    }
}

function sumCount(groups: ResultGroup[]): number {
    return groups.reduce((n, g) => n + g.count, 0)
}

/**
 * 把一份“最终报告”拆成 05 页要印的几段。
 * view 传 after ?? before：有复检就分修复/仍红/异常；没复检就只剩黄。
 */
export function buildResultSections(view: ReportView | null, cmp: RunComparison | null): ResultSections {
    const empty: ResultSections = {
        fixedByHook: [],
        fixedWithoutHook: [],
        stillRed: [],
        toolError: [],
        yellow: [],
        greenCount: 0,
        fixedByHookCount: 0,
        fixedWithoutHookCount: 0,
        fixedCount: 0,
    }
    if (!view) return empty

    const final = view.phase === 'final'
    const fixedSet = new Set(cmp?.fixedIds ?? [])
    const changedSet = new Set(cmp?.changedIds ?? [])
    const stillSet = new Set(cmp?.stillRedIds ?? [])
    const toolSet = new Set(cmp?.toolErrorIds ?? [])

    const fixedByHook = final
        ? view.rows
            .filter(r => r.status === 'green' && fixedSet.has(r.pageId))
            .map(toResultGroup)
        : []

    const fixedWithoutHook = final
        ? view.rows
            .filter(r => r.status === 'green' && changedSet.has(r.pageId) && !fixedSet.has(r.pageId))
            .map(toResultGroup)
        : []

    // 当前 hook 只会在 first 拦红后再复检，所以“红→红”就是 stillSet；
    // 绿/黄→红要等 baseline 接入后再补 newRed。
    const stillRed = final
        ? view.rows
            .filter(r => r.status === 'red' && stillSet.has(r.pageId))
            .map(toResultGroup)
        : []

    const toolError = final
        ? view.rows
            .filter(r => toolSet.has(r.pageId))
            .map(toResultGroup)
        : []

    const yellow = view.rows
        .filter(r => r.status === 'yellow' && !toolSet.has(r.pageId))
        .map(toResultGroup)

    return {
        fixedByHook,
        fixedWithoutHook,
        stillRed,
        toolError,
        yellow,
        greenCount: view.restCount,
        fixedByHookCount: sumCount(fixedByHook),
        fixedWithoutHookCount: sumCount(fixedWithoutHook),
        fixedCount: sumCount(fixedByHook) + sumCount(fixedWithoutHook),
    }
}
