import type { AgentLine } from '@/types/work'

// 一行账按内容类型分档：不是全局调大一个数，而是"该读完的读完，该省的省掉"
const LEN = {
    text: 600,   // 模型说的话：一句话能完整留下，防的是整段 Markdown
    arg: 90,     // 工具参数：命令、搜索式，太长反而看不出重点
    path: 64,    // 文件路径：超过这个长度本身说明路径有问题
} as const

// 一行账放不下长文本：截断比撑破版面好，末尾留一个省略号说明被截过
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s)
// 模型输出的 text 可能带换行，账目一行就是一行
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim()

// 工具调用：只挑对用户有意义的字段，其余参数不往书上抄
function toolLine(name: string, input: any): AgentLine {
    switch (name) {
        case 'Read':
            return { mark: '·', parts: [{ mono: true, v: clip(String(input?.file_path ?? ''), LEN.path) }, { v: ' 读取' }] }
        case 'Grep':
            return { mark: '·', parts: [{ v: '搜索 ' }, { mono: true, v: clip(String(input?.pattern ?? ''), LEN.arg) }] }
        case 'Glob':
            return { mark: '·', parts: [{ v: '列出 ' }, { mono: true, v: clip(String(input?.pattern ?? ''), LEN.arg) }] }
        case 'Edit':
        case 'Write':
            return { mark: '·', parts: [{ mono: true, v: clip(String(input?.file_path ?? ''), LEN.path) }, { v: ' 写入' }] }
        case 'Bash':
            return { mark: '›', parts: [{ mono: true, v: clip(String(input?.command ?? ''), LEN.arg) }] }
        default:
            // 没见过的工具不隐藏：显示名字，用户至少知道它动过手
            return { mark: '·', parts: [{ v: clip(name, LEN.arg) }] }
    }
}

// 401 / 登录态失效：result 的 errors_info 或 errors 里带认证失败
function isAuthFailureField(o: any): boolean {
    const info = Array.isArray(o.errors_info) ? o.errors_info : []
    if (info.some((e: any) => e?.status === 401 || e?.category === 'auth')) return true
    const errors = Array.isArray(o.errors) ? o.errors : []
    return errors.some((e: unknown) => typeof e === 'string' && /401|authentication required|\/login/i.test(e))
}

/** 供状态层判断：这一行 raw stdout 是不是认证失败结果 */
export function isAuthError(raw: string): boolean {
    let o: any
    try { o = JSON.parse(raw) } catch { return false }
    return !!o && o.type === 'result' && !(o.subtype === 'success' && o.is_error !== true) && isAuthFailureField(o)
}


// 返回数组而不是单行：一个 assistant 事件可能同时带 thinking + tool_use
export function adaptLine(raw: string): AgentLine[] {
    let o: any
    try { o = JSON.parse(raw) } catch { return [] }
    if (!o || typeof o !== 'object') return []

    // 建会话：id 和 cwd 一开始就说清"它在哪跑"
    if (o.type === 'system' && o.subtype === 'init') {
        return [{
            mark: '›',
            parts: [
                { mono: true, v: String(o.session_id ?? '?') },
                { v: ' 建立 · cwd = ' },
                { mono: true, v: String(o.cwd ?? '?') },
            ],
        }]
    }
    //过程
    if (o.type === 'assistant' && Array.isArray(o.message?.content)) {
        const out: AgentLine[] = []
        for (const c of o.message.content) {
            if (c?.type === 'tool_use') {
                out.push(toolLine(String(c.name ?? '工具'), c.input))
            } else if (c?.type === 'text' && typeof c.text === 'string' && c.text.trim()) {
                out.push({ mark: '›', parts: [{ v: clip(oneLine(c.text), LEN.text) }] })
            }
            // thinking 不显示：它是过程，不是账目，而且可能会欺骗用户
        }
        return out
    }
    //结果
    if (o.type === 'result') {
        const ok = o.subtype === 'success' && o.is_error !== true
        const secs = typeof o.duration_ms === 'number' ? (o.duration_ms / 1000).toFixed(1) + 's' : undefined
        if (ok) {
            return [{
                mark: '✓',
                parts: [{ v: '收工 · 轮次 ' }, { mono: true, v: String(o.num_turns ?? '?') }],
                note: secs,
                tone: 'ok',
            }]
        }
        if (isAuthFailureField(o)) {
            return [{
                mark: '!',
                parts: [{ v: '登录失效 · ' }, { mono: true, v: '401' }, { v: ' · 需要重新登录' }],
                note: secs,
                tone: 'need',
            }]
        }
        const first = Array.isArray(o.errors) && typeof o.errors[0] === 'string'
            ? oneLine(clip(o.errors[0], LEN.text))
            : ''
        return [{
            mark: '!',
            parts: [
                { v: '没收成 · ' },
                { mono: true, v: clip(String(o.subtype ?? 'error'), LEN.arg) },
                ...(first ? [{ v: ' · ' }, { v: first }] : []),
            ],
            note: secs,
            tone: 'need',
        }]
    }
    return []   // tool_result / usage_update / 其它：不进账
}
