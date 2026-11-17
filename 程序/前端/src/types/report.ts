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
  title: string
  generatedAt: string
  source: string
  summary: ReportSummary
  items: ReportItem[]
}
