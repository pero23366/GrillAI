//无后端时的数据源可作为示例使用/断网/无后端  使用
import type { Report,CreateReportInput, CreateReportResult } from '@/types/report'

export const mockReport: Report = {
  runId: 'mock-20261115-2241',
  title: '这次被拦下的东西',
  generatedAt: '2026-11-15T22:41:07+08:00',
  source: '.grill/last.md',
  summary: { total: 3, red: 3, yellow: 0, green: 0 },
  items: [
    {
      pageId: 'sec-hardcoded-key',
      status: 'red',
      strength: 'strong',
      symptom: '密钥可能直接写在代码里了',
      whyItMatters: '代码一旦被分享、提交或截图，拿到它的人就能用你的密钥花你的钱，账单寄给你。删掉代码也没用——已经发出去的东西收不回来。',
      trust: 'DeepSeek、阿里云、AWS 的控制台都在显眼位置写着同一句：密钥不要写进代码。这不是安全建议，是它们的封禁规则。',
      manualCheck: '在编辑器里按 Ctrl+F 搜 sk-（DeepSeek 和 OpenAI 的密钥都这样开头），再搜 AKIA（AWS 的）。搜到的是一长串字母数字，那就是密钥。',
      challengeForHuman: '问 AI：这条密钥是从环境变量读的，还是直接写在这一行？让它把那一行原文贴给你看，不要总结。',
      detail: '41 个文件，命中 1 处  例: src/utils/request.ts:8',
    },
    {
      pageId: 'sec-npm-audit',
      status: 'red',
      strength: 'strong',
      symptom: '依赖里可能有已知漏洞',
      whyItMatters: '别人能在你的网站上执行任意代码——意思是，他能拿走你的数据库，或者借你的网站干别的事。而你的项目此刻看起来一切正常。',
      trust: 'npm 官方自带的安全检查，背后是几百万个项目共用的漏洞库。不是我判断的，是 npm 自己报的。',
      manualCheck: '这页没法靠眼睛查：漏洞藏在依赖包的代码里，你打开 node_modules 只会看到几十万行别人的代码。这正是它必须交给工具的原因。',
      challengeForHuman: '问 AI：这个项目的依赖里有已知漏洞吗？让它把 npm audit 的原始输出贴出来，不要总结。',
      detail: '退出码 1',
    },
    {
      pageId: 'sec-env-committed',
      status: 'red',
      strength: 'strong',
      symptom: '密钥文件可能被提交到 git 里了',
      whyItMatters: '一旦提交，它就永远留在 git 历史里了。后面删掉、加进 .gitignore 都不算数——第一次推送的那一刻，它已经到了别人能拉取的地方。',
      trust: 'git 自己的记录。这不是谁的建议，是 git 会如实告诉你这个文件有没有被它跟踪。',
      manualCheck: '打开你项目所在的文件夹，看有没有一个叫 .env 的文件。如果有，去 GitHub 上打开这个仓库，看文件列表里还能不能找到它。能看见，就是已经提交上去了。',
      challengeForHuman: '问 AI：.env 这个文件是不是被 git 跟踪了？让它执行 git ls-files .env 并把输出贴给你，不要只说「已经加到 gitignore 了」。',
      detail: '退出码 0',
    },
  ],
}

// 假装后端在扫描：等 800 毫秒，再给一个像真 runId 的字符串
// 参数前面加下划线：tsconfig 里开了 noUnusedParameters，
// 不用的参数会报错，_ 开头是 TS 约定的「我知道没用」
export async function mockSubmitReport(_input: CreateReportInput): Promise<CreateReportResult> {
  await new Promise((resolve) => setTimeout(resolve, 800))
  return { runId: `mock-${Date.now()}` }
}

// 只做「形状检查」，不做「存在性检查」。
// 理由：mock 没有数据库，刷新页面后没有地方记住刚才那个 id，
// 一旦做成存在性检查，F5 就必然报错，等于把「刷新能用」这个优点弄丢了
export function mockFetchReport(runId?: string): Report {
  // 不带 id：当作「最新一份」，直接用种子报告
  if (!runId) return mockReport

  // 带 id：必须长得像我们发的 id，否则就是在传参上出了问题
  const looksLikeSeed = runId === mockReport.runId
  const looksLikeRun = /^mock-\d{10,}$/.test(runId)

  if (!looksLikeSeed && !looksLikeRun) {
    throw new Error(`找不到这份报告（runId: ${runId}）`)
  }

  // 顺带把 id 贴回去，让页面显示的 id 和 URL 一致
  return { ...mockReport, runId }
}
