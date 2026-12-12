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

/** 书上的状态。它不是 check 的 status，而是"这一轮发生了什么" */
export type RowState =
    | 'record'      // 第一次就放行（黄），记录在案
    | 'fixed'       // 第一次被拦，改完转绿
    | 'still-red'   // 第一次被拦，改完仍不是绿
    | 'unchecked'   // 第一次被拦，但没拿到复检结果

export interface ReportRow {
    pageId: string
    no: string                        // '02'：它在全部判据里的原始位置
    symptom: string                   // 已剥掉「问题：」前缀
    detail: string
    state: RowState
    status: CheckResult['status']     // 最终颜色，决定编号与状态字的颜色
}

export interface ReportView {
    projectPath: string
    generatedAt: string               // 本地时间 'YYYY-MM-DD HH:mm'
    summary: CheckSummary             // 结论行用的那份（有 final 就用 final）
    blockedCount: number              // 第一次被拦下几条
    hasSecond: boolean                // 有没有一份"跑成了"的复检
    secondFailed: boolean             // 该复检却没跑成 → 页面要说"复检没跑成"
    rows: ReportRow[]                 // 只含要印的条目
    restGreen: number                 // 不占纸的绿，用来写「另外 N 条通过」
    sessionId: string | null
    generationId: string | null
    error?: string                    // 第一次就没跑成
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

// 一条判据在这一轮里属于哪种状态
function rowState(before: CheckResult | undefined, after: CheckResult, hasSecond: boolean): RowState {
    if (!before || !before.block) return 'record'    // 第一次没有拦它 → 只能"记录在案"
    if (!hasSecond) return 'unchecked'               // 拦了，但复检没跑成
    return after.status === 'green' ? 'fixed' : 'still-red'   // 只有绿算修好，黄不算
}

// 印不印：绿的、且这一轮没发生过事 → 不占纸
function isPrinted(row: ReportRow): boolean {
    if (row.state !== 'record') return true          // 被拦过、已修好、没复检：都要印
    return row.status !== 'green'                    // 记录在案的黄要印；绿不占纸
}

export function buildReportView(first: CheckRecord | null, final: CheckRecord | null): ReportView | null {
    if (!first) return null                          // 没有第一次，就没有这一轮

    // 第一次就没跑成：照样返回视图，让页面能说"没判成"，而不是空白
    if (first.error && first.results.length === 0) {
        return {
            projectPath: first.projectPath,
            generatedAt: formatLocal(first.checkedAt),
            summary: first.summary,
            blockedCount: 0,
            hasSecond: false,
            secondFailed: false,
            rows: [],
            restGreen: 0,
            sessionId: first.sessionId,
            generationId: first.generationId,
            error: first.error,
        }
    }
    const usableFinal = final && !final.error ? final : null
    const later = usableFinal  ?? first                     // 结论以"最后一次看到的"为准
    const hasSecond = !!usableFinal        // 有文件且没 error 才算跑成了
    // 该有复检却没拿到：第一次拦过，却没有可用的 final
    const secondFailed = first.summary.block === true && !hasSecond

    const all: ReportRow[] = later.results.map((r, i) => ({
        pageId: r.pageId,
        no: pad(i + 1),                                // 原始位置，不是筛选后的序号
        symptom: stripPrefix(r.symptom ?? ''),
        detail: r.detail ?? '',
        state: rowState(first.results.find(x => x.pageId === r.pageId), r, hasSecond),
        status: r.status,
    }))

    const rows = all.filter(isPrinted)
    const restGreen = all.length - rows.length       // 被筛掉的必然是绿

    return {
        projectPath: later.projectPath,
        generatedAt: formatLocal(later.checkedAt),
        summary: later.summary,
        blockedCount: first.results.filter(r => r.block).length,
        hasSecond,
        secondFailed,
        rows,
        restGreen,
        sessionId: later.sessionId,
        generationId: later.generationId,
    }
}
