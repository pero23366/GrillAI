/**
 * 报告页的数据形状。
 *
 * 为什么单独定义一层类型，而不是直接用 last.md 的字符串：
 * 页面只认结构，不认 markdown 语法。以后报告来源换成接口（POST /api/report），
 * 只要把解析器换掉，ReportView 一行都不用改。
 */

/** 一条被拦下的东西。字段顺序 = 人读到的顺序，和 CONTEXT.md「书页」的定义一致 */
export interface ReportItem {
  /** 症状：局中人的话。来自 md 的 `## ` 行 */
  symptom: string
  /** 后果：不修会怎样。来自 `## ` 之后的正文 */
  whyItMatters: string
  /** 可信度：这条判据是谁定的。来自正文里的 `> ` 引用 */
  trust: string
  /** 你自己怎么看：`### 你自己怎么看` 这一段 */
  manualCheck: string
  /** 你可以这样问：`### 你可以这样问` 这一段的引用 */
  challengeForHuman: string
}

export interface Report {
  /** 报告标题，来自 md 的一级标题 */
  title: string
  /** 生成时间，原样保留字符串，不在前端做日期解析（格式由 hook 决定） */
  generatedAt: string
  items: ReportItem[]
}
