import type { AgentLine } from '@/types/work'

// 一行账放不下长文本：截断比撑破版面好，末尾留一个省略号说明被截过
const clip = (s: string, n = 64) => (s.length > n ? s.slice(0, n - 1) + '…' : s)
// 模型输出的 text 可能带换行，账目一行就是一行
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim()

// 工具调用：只挑对用户有意义的字段，其余参数不往书上抄
function toolLine(name: string, input: any): AgentLine {
    switch (name) {
        case 'Read':
            return { mark: '·', parts: [{ mono: true, v: clip(String(input?.file_path ?? '')) }, { v: ' 读取' }] }
        case 'Grep':
            return { mark: '·', parts: [{ v: '搜索 ' }, { mono: true, v: clip(String(input?.pattern ?? '')) }] }
        case 'Glob':
            return { mark: '·', parts: [{ v: '列出 ' }, { mono: true, v: clip(String(input?.pattern ?? '')) }] }
        case 'Edit':
        case 'Write':
            return { mark: '·', parts: [{ mono: true, v: clip(String(input?.file_path ?? '')) }, { v: ' 写入' }] }
        case 'Bash':
            return { mark: '›', parts: [{ mono: true, v: clip(String(input?.command ?? '')) }] }
        default:
            // 没见过的工具不隐藏：显示名字，用户至少知道它动过手
            return { mark: '·', parts: [{ v: clip(name) }] }
    }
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
                out.push({ mark: '›', parts: [{ v: clip(oneLine(c.text)) }] })
            }
            // thinking 不显示：它是过程，不是账目，而且可能会欺骗用户
        }
        return out
    }
    //结果
    if (o.type === 'result') {
        const ok = o.subtype === 'success' && o.is_error !== true
        const secs = typeof o.duration_ms === 'number' ? (o.duration_ms / 1000).toFixed(1) + 's' : undefined
        return [{
            mark: ok ? '✓' : '!',
            parts: ok
                ? [{ v: '收工 · 轮次 ' }, { mono: true, v: String(o.num_turns ?? '?') }]
                : [{ v: '没收成 · ' }, { mono: true, v: clip(String(o.subtype ?? 'error')) }],
            note: secs,
            tone: ok ? 'ok' : 'need',
        }]
    }
    return []   // tool_result / usage_update / 其它：不进账
}
