import type { WorkStep, WorkStatus, StepState } from '@/types/work'

// 目录五步 = 状态机的五个位置。顺序就是阅读顺序，也页码顺序
export const WORK_STEPS: WorkStep[] = [
  { key: 'project', no: '01', label: '选项目' },
  { key: 'brief', no: '02', label: '交代一句话' },
  { key: 'writing', no: '03', label: '它在写这一页' },
  { key: 'check', no: '04', label: '收工体检' },
  { key: 'report', no: '05', label: '最新报告' },
]

// 目录永远五格。写成元组，长度写错在编译期就炸，而不是等跑起来少一格
type Five = [StepState, StepState, StepState, StepState, StepState]

// 每个状态下五格各自写什么。查表而不是在模板里写 if 链：
// 加一个状态＝加一行，不用回头改组件
export const STEP_STATES: Record<WorkStatus, Five> = {
  idle: ['现在', '未到', '未到', '未到', '未到'],
  running: ['已选', '已交代', '现在', '未到', '未到'],
  stopped: ['已选', '已交代', '中断', '未到', '未到'],
  exited: ['已选', '已交代', '写完', '现在', '未到'],
  report: ['已选', '已交代', '写完', '完成', '现在'],
}

// "这一次报告出没出"是状态之外的第二个维度：跑完了但还没点体检，04 是"现在"；
// 出过报告再翻回来，04 该写"已出"。把这个例外收成一个函数，组件不必知道
export function stepStates(status: WorkStatus, reportReady: boolean): StepState[] {
  const s = [...STEP_STATES[status]] // 拷一份再改，别污染常量表
  if (status === 'exited' && reportReady) s[4] = '已出'
  return s
}

// 页码跟着目录走，不自己编
export const FOLIO: Record<WorkStatus, string> = {
  idle: '01', running: '03', stopped: '03', exited: '04', report: '05',
}

// 台词。桌宠只念报告里的数字，不总结、不形容 —— 这是产品的一条硬线
export const SAY = {
  idle: '先选个目录和要求吧，我猜不到你的想法的啦~（；´д｀）ゞ',
  running: '还在写呢，数字出来之前，我就不说话了哦~(˘･_･˘)',
  stopped: '终止了呢，嗯，，停止不算失败，也不算完成呢〒▽〒',
  exited: '它说做完了，记得看一下红的那条哦{{{(>_<)}}}',
  report: '只会印要看的那几条，其余不占纸哦(。・ω・。)',
} as const

// 路径空掉时的那句红字。它不是第五个状态，只是 idle 上的一条提示 ——
// 所以不进 WorkStatus，单独给台词表留一个 key
export const SAY_ERROR = '没有目录，我可不会开工哦~(〃｀ 3`〃)'

// 有真实摘要时，把数字拼进台词。
// 三种情况分开：有红先提红；没红有黄就提黄；全绿也要说清"绿是工具判的"
export function sayWithSummary(s: { red: number; yellow: number; green: number }): string {
  if (s.red > 0) return `${s.red} 红 ${s.yellow} 黄 ${s.green} 绿。它说做完了 —— 红的那条你还没看呢{{{(>_<)}}}`
  if (s.yellow > 0) return `${s.red} 红 ${s.yellow} 黄 ${s.green} 绿。黄的那 ${s.yellow} 条我判不了，你得自己看。`
  return `${s.green} 条全绿。它说做完了 —— 绿是工具判的，不是它自己说的。`
}


// —— 追加在 work.ts 末尾（SAY_ERROR 之后）——
// 脚注。桌宠可以撒娇，脚注不能：它写的是"这一步会发生什么"，是产品承诺
export const NOTE = {
  idle: '这一页只做一件事：让它写，然后让机器判。桌宠只念报告里的数字，不替它说好话。',
  running: '同一时间只跑一个会话。点停止，整个进程树一起收掉（taskkill /PID <pid> /T /F）。',
  stopped: '停止不是失败，也不算完成。想留个证据，再跑一次，让它自己收工。',
  exited: '报告由 check.mjs跑完整套判据生成。桌宠只念报告里的数字，不替你下结论。',
  report: '这些是 check.mjs 判的，不是我说的。要改哪条，回到 04 再跑一次。',
} as const

// 有真实摘要时，脚注里的"几条判据"也换成真实数字
export function noteWithTotal(total: number): string {
  return `报告由 check.mjs 跑完 ${total} 条判据生成。桌宠只念报告里的数字，不替你下结论。`
}


// 页眉右侧那句状态。它不是台词，不带情绪地产：说的是本机此刻在干什么。
// 唯独 exited 不写死在表里 —— 退出码必须来自 exitCode，写死 0 会和停止态打架
export const RUN_STATE = {
  idle: '本机 127.0.0.1 · 未开始',
  running: '本机 Agent 运行中',
  stopped: '已停止 · 无退出码',
  exited: '本机 Agent 已退出',
  report: '报告已生成',
} as const