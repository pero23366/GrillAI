import { describe, expect, it } from 'vitest'
import { adaptLine,isAuthError  } from './adapt'

// 样本取自 D:\tmp\redtest\out.jsonl，字段名原样保留，只删掉了无关的大字段
const init = JSON.stringify({
  type: 'system', subtype: 'init',
  session_id: '01a26e47-0372-7c30-a4bc-d18429c87d0a',
  cwd: 'd:\\tmp\\redtest',
})

const readTool = JSON.stringify({
  type: 'assistant',
  message: { content: [{ type: 'tool_use', id: 'call_1', name: 'Read', input: { file_path: 'd:\\tmp\\redtest\\src\\a.ts' } }] },
})

const bashTool = JSON.stringify({
  type: 'assistant',
  message: { content: [{ type: 'tool_use', id: 'call_2', name: 'Bash', input: { command: 'cd d:/tmp/redtest && ls -la' } }] },
})

const thinkingOnly = JSON.stringify({
  type: 'assistant',
  message: { content: [{ type: 'thinking', thinking: 'The user wants me to read src/a.ts.' }] },
})

const okResult = JSON.stringify({ type: 'result', subtype: 'success', is_error: false, num_turns: 4, duration_ms: 5200 })
const badResult = JSON.stringify({ type: 'result', subtype: 'error_max_turns', is_error: true })

describe('adaptLine', () => {
  it('system/init 印出会话 id 和 cwd', () => {
    const lines = adaptLine(init)
    expect(lines).toHaveLength(1)
    expect(lines[0].mark).toBe('›')
    expect(lines[0].parts.map(p => p.v).join('')).toContain('d:\\tmp\\redtest')
  })

  it('Read 工具变成「路径 读取」，路径走等宽', () => {
    const [line] = adaptLine(readTool)
    expect(line.parts[0]).toEqual({ mono: true, v: 'd:\\tmp\\redtest\\src\\a.ts' })
    expect(line.parts[1]).toEqual({ v: ' 读取' })
  })

  it('Bash 命令整条走等宽，且用 › 起头', () => {
    const [line] = adaptLine(bashTool)
    expect(line.mark).toBe('›')
    expect(line.parts[0]).toEqual({ mono: true, v: 'cd d:/tmp/redtest && ls -la' })
  })

  it('纯文本只留一行，换行被压平', () => {
    const raw = JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: '第一行\n第二行' }] } })
    const [line] = adaptLine(raw)
    expect(line.parts[0].v).toBe('第一行 第二行')
  })

  it('thinking 不进账', () => {
    expect(adaptLine(thinkingOnly)).toEqual([])
  })

  it('成功收工是 ✓ + ok，max-turns 收尾是 ! + need', () => {
    const [ok] = adaptLine(okResult)
    expect(ok.mark).toBe('✓')
    expect(ok.tone).toBe('ok')
    expect(ok.note).toBe('5.2s')

    const [bad] = adaptLine(badResult)
    expect(bad.mark).toBe('!')
    expect(bad.tone).toBe('need')
  })

  it('坏行和工具结果都不进账', () => {
    expect(adaptLine('{不是 json')).toEqual([])
    expect(adaptLine(JSON.stringify({ type: 'user', message: { content: [{ type: 'tool_result', content: [] }] } }))).toEqual([])
  })

  it('正常长度的回答不截断', () => {
    const text = '这是一段正常长度的回答，'.repeat(8)   // 约 96 字
    const [line] = adaptLine(JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text }] } }))
    expect(line.parts[0].v).toBe(text)
  })

  it('异常长的回答截到 600 字，末尾留省略号', () => {
    const text = '长'.repeat(2000)
    const [line] = adaptLine(JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text }] } }))
    const v = line.parts[0].v
    expect(v.length).toBe(600)  // 2000 个汉字，每个汉字占 2 个 JS 字符
    expect(v.endsWith('…')).toBe(true)
  })

  const authResult = JSON.stringify({
  type: 'result',
  subtype: 'error_during_execution',
  is_error: true,
  errors: ['401 Authentication required. Please use /login command to sign in to your account'],
  errors_info: [{ status: 401, code: 401, category: 'auth' }],
})

it('401 显示登录失效，而不是 error_during_execution', () => {
  expect(isAuthError(authResult)).toBe(true)
  const [line] = adaptLine(authResult)
  expect(line.tone).toBe('need')
  const text = line.parts.map(p => p.v).join('')
  expect(text).toContain('登录失效')
  expect(text).not.toContain('error_during_execution')
})

it('普通失败仍显示 subtype，并附上 errors[0]', () => {
  const raw = JSON.stringify({ type: 'result', subtype: 'error_max_turns', is_error: true, errors: ['hit max turns'] })
  expect(isAuthError(raw)).toBe(false)
  expect(adaptLine(raw)[0].parts.map(p => p.v).join('')).toContain('hit max turns')
})


})