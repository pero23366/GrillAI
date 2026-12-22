import type { AgentLine } from '@/types/work'
import { mockReport } from '@/mock/report/report' // 只为拿 runId：报告 id 全库只能有一份

// 每行之间的间隔。1150ms 是"读得完一行、又没闲到走神"的节奏，
// 也让八行刚好在 9 秒左右收工 —— 演示时不用等太久
export const TICK_MS = 1150

// 演示用的会话事实。真机上 sessionId 由主进程给、路径由用户选，
// 现在只有这一份，放在这里让页面先跑起来
export const DEMO = {
  sessionId: 'c-9f2a',
  task: '写一个 .txt 文本，里面写“写入成功”',
  projectPath: 'D:\\code\\my-app', // 渲染出来是 D:\code\my-app，反斜杠在字符串里要写两个
  runId: mockReport.runId,        // 直接指向现成那份报告，不另造一个 id
} as const

// 八行账。用 parts 而不是一整句 HTML：路径走等宽、中文走衬线，
// 这个混排是设计的一部分，也是不用 v-html 的唯一办法
// 路径是入参，不写死 —— 用户改成别的目录，第一行必须跟着变
export function buildScript(o: { sessionId: string; projectPath: string }): AgentLine[] {
  return [
    // 建会话：把 id 和 cwd 印在第一行，"它在哪跑"这件事一开始就说清
    { mark: '›', parts: [{ mono: true, v: o.sessionId }, { v: ' 建立 · cwd = ' }, { mono: true, v: o.projectPath }], note: '0.0s' },
    // 27 个文件要和报告的扫描口径一致：报告里写"27 个文件，命中 0 处"，这里不能写 12
    { mark: '·', parts: [{ v: '读 ' }, { mono: true, v: '27' }, { v: ' 个文件 · 跳过 ' }, { mono: true, v: 'node_modules' }], note: '0.3s' },
    // 写入两行给 right 列一个"改了多大"，像账本
    { mark: '·', parts: [{ mono: true, v: 'src/views/Settings.vue' }, { v: ' 写入' }], note: '+86 −3' },
    { mark: '·', parts: [{ mono: true, v: 'src/styles/theme.css' }, { v: ' 新建' }], note: '+41' },
    // tone:'need' 是全书唯一允许上红的一行：它在等你，不是在报错
    { mark: '!', parts: [{ mono: true, v: 'src/main.ts' }, { v: ' 改了启动顺序 · 等你确认' }], note: '—', tone: 'need' },
    { mark: '›', parts: [{ mono: true, v: 'pnpm build' }], note: '—' },
    // ok：墨色加重，不上绿 —— 这套书里没有绿色，通过就是不吭声
    { mark: '✓', parts: [{ v: 'build 通过' }], note: '3.4s', tone: 'ok' },
    // 最后一行自带退出码，它和 meta 里的"退出码 0"是同一个事实，只是印了两处
    { mark: '›', parts: [{ v: '收工 · 退出码 ' }, { mono: true, v: '0' }], note: '—' },
  ]
}
// 假播放器。真机上这里会是主进程推 agent:event，现在用定时器顶替。
// 返回一个取消函数：停止、重跑、组件卸载，都只能靠"把它关掉"来收尾
export function playScript(
  lines: AgentLine[],
  onLine: (line: AgentLine, index: number) => void,
  onDone: () => void,
  tick = TICK_MS,
): () => void {
  // 空脚本也得有一条出路，否则 onDone 永远不来，页面卡在 running
  if (lines.length === 0) {
    onDone()
    return () => { } // 返回空取消函数，调用方不用判空
  }

  let i = 0 // 当前吐到第几行
  let timer: ReturnType<typeof setTimeout> | null = null
  function emitNext() {
    onLine(lines[i], i)
    i += 1
    if (i >= lines.length) {
      onDone()
      return
    }
    timer = setTimeout(emitNext, tick)
  }

  emitNext()   // 第一行立刻出（首帧），之后每隔 tick 出下一行
  return () => {
    if (timer) { clearTimeout(timer); timer = null }
  }
}