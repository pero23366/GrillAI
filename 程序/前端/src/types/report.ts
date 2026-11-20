export type VerdictStatus = 'red' | 'yellow' | 'green' | 'unknown'
export type Strength = 'strong' | 'medium' | 'weak'
export type ItemDecision = 'pending' | 'fixed' | 'ignored'

export interface ReportItem {
  /** 书页 id，如 sec-hardcoded-key。将来做「忽略这条」靠它，别用下标 */
  pageId: string
  status: VerdictStatus
  strength: Strength
  symptom: string
  whyItMatters: string
  trust: string
  manualCheck: string
  challengeForHuman: string
  /** 检测器给的一行摘要，如「41 个文件，命中 1 处」 */
  detail?: string
  /** 预留：用户对这条的决定 */
  decision?: ItemDecision
}

export interface ReportSummary {
  total: number
  red: number
  yellow: number
  green: number
}

export interface Report {
  runId: string
  //运行的唯一标识符（Run ID）
  title: string
  generatedAt: string
  //生成时间
  source: string
  //报告的数据来源
  summary: ReportSummary
  items: ReportItem[]
}

/** 提交一次诘问时前端要传的东西。以后加开关就往这里加字段 */
export interface CreateReportInput {
  projectPath: string
}

/** POST /reports 的返回值：只给一个 id，报告内容之后再去取 */
export interface CreateReportResult {
  runId: string
}
