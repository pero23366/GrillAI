// 这一页只有五种状态。它不是"任意字符串"，所以用联合类型钉死：
// 少写一个状态，后面 switch / 查表立刻编译报错，不会静默走进 default
export type WorkStatus = 'idle' | 'running' | 'stopped' | 'exited' | 'report'

// 目录右边那两个字。同样是封闭集合 —— 模板里不可能拼出一个奇怪的状态词
export type StepState = '未到' | '现在' | '已选' | '已交代' | '写完' | '中断' | '完成' | '已出'

// 书壳目录的一行。key 只在本页内用，不进 URL（路由不按章拆，05 也不占路径）
export interface WorkStep {
  key: 'project' | 'brief' | 'writing' | 'check' | 'report' // 五个位置，写死比 string 安全
  no: string   // '01'，两位
  label: string // '选项目'
}

// 输出里一段可以混排的字：路径、文件名、数字走等宽，其余走衬线。
// 用结构而不是 v-html —— 日志内容将来来自子进程，v-html 就是把外部输出当代码执行
export type TextPart = { mono: true; v: string } | { mono?: false; v: string }

// 账目的一行：标记 | 正文 | 右对齐的数字
export interface AgentLine {
  mark: '›' | '·' | '!' | '✓' | '×' // 行首那一个记号
  parts: TextPart[]                  // 正文，可混排
  note?: string                      // 右列：'+86 −3'、'3.4s'，没有就不印
  tone?: 'need' | 'ok'               // need = 全书唯一的红；ok = 墨色加重
}

// 一次会话的全部事实。组件只读它，不自己算 —— 桌宠念的数字也必须是这里的字段
export interface WorkSession {
  sessionId: string        // 'c-9f2a'
  projectPath: string      // 用户选的目录
  task: string             // 一句话任务
  startedAt: string        // 'HH:mm'
  elapsed: number          // 秒，计时器写进来
  exitCode: number | null  // 没跑完就是 null，不要用 0 冒充
  runId: string            // 报告 id，05 页与跳转都用它
}
