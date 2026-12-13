// 与主进程 agentRunner.ts 的 AgentEvent 一一对应。
// 不在两个项目之间 import：IPC 是运行时边界，两边各自声明、靠形状对齐
export type AgentEvent =
  | { type: 'start'; sessionId: string }
  | { type: 'stdout'; sessionId: string; line: string }
  | { type: 'stderr'; sessionId: string; data: string }
  | { type: 'exit'; sessionId: string; code: number | null }
  | { type: 'error'; sessionId: string; message: string }

export type AgentStartResult =
  | { ok: true; sessionId: string }
  | { ok: false; message: string }

interface AgentBridge {
  start(payload: { projectPath: string; prompt: string }): Promise<AgentStartResult>
  stop(sessionId: string): Promise<void>
  onEvent(cb: (event: AgentEvent) => void): () => void
}

declare global {
  interface Window {
    __DESKTOP_AGENT__?: AgentBridge   // 只有桌面版有；网页版是 undefined
  }
}
// vitest 默认是 node 环境，没有 window；globalThis 在浏览器里就是 window
const root = globalThis as unknown as { __DESKTOP_AGENT__?: AgentBridge }

function bridge(): AgentBridge | undefined {
    return root.__DESKTOP_AGENT__
}

export function hasAgent(): boolean {
 return !!bridge()
}



//对应preload暴露的3个方法
export async function startAgent(payload: { projectPath: string; prompt: string }): Promise<AgentStartResult> {
  const b = bridge()
  if (!b) return { ok: false, message: '网页版不能运行 Agent，请用桌面版' }
  try {
    return await b.start(payload)
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : String(e) }
  }
}

export function stopAgent(sessionId: string): void {
  void bridge()?.stop(sessionId)
}

export function onAgentEvent(cb: (event: AgentEvent) => void): () => void {
  const b = bridge()
  if (!b) return () => {}
  return b.onEvent(cb)
}
