import type { CheckRecord } from '@/components/work/report/fromCheck'

export interface CheckPair {
  first: CheckRecord | null
  final: CheckRecord | null
  reason?: string | null        // 读不到时的一句话，页面原样显示
}

interface ChecksBridge {
  read(projectPath: string): Promise<CheckPair>
}

declare global {
  interface Window {
    __DESKTOP_CHECKS__?: ChecksBridge   // 只有桌面版有；网页版是 undefined
  }
}

export async function readChecks(projectPath: string): Promise<CheckPair> {
  const bridge = window.__DESKTOP_CHECKS__
  if (!bridge) return { first: null, final: null, reason: '网页版读不到本机目录，报告要在桌面版里看' }

  try {
    return await bridge.read(projectPath)
  } catch (e) {
    return { first: null, final: null, reason: e instanceof Error ? e.message : String(e) }
  }
}