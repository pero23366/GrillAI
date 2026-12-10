// 配置页的数据。等后端 doctor 接口接通，这个文件被真实返回替换，
// 页面组件不用改 —— 它们只认下面这几个类型。

/** 一个目录项 = 一章 = 一个页面。 */
export interface Section {
  key: string      // 进 URL 的短名：/configure/deps
  no: string       // 章号，两位
  title: string    // 目录里显示的名字
  eyebrow: string  // 正文顶上那行小字
  lead: string     // 一句话导语
  head: string     // 页眉里显示的章名
  group?: string   // 可选。可选。有值就在这一章前面插一行分组标签；同组只有第一章写它
}

/** 五章。顺序 = 阅读顺序 = 左侧书壳的顺序。 */
export const SECTIONS: Section[] = [
  {
    key: 'intro',
    no: '01',
    title: '配置必看',
    eyebrow: '第一章 · 先弄清楚五个入口',
    lead: '这一页不装任何东西。它只让你知道左边五项各自管什么，以及你打算用哪一种方式跑检查。',
    head: '配置必看',
    group: '本地部署',
  },
  {
    key: 'local',
    no: '02',
    title: '本地部署',
    eyebrow: '第二章 · 把整套东西放到这台机器上',
    lead: '打包版把前端、后端、工具、数据装成一个目录。解压、双击 start.bat，它就起来了。',
    head: '本地部署',
  },
  {
    key: 'deps',
    no: '03',
    title: '依赖选择',
    eyebrow: '第三章 · 只负责把工具装上',
    lead: '这一页不管「查什么」，只管「拿什么去查」。判据在质疑之书里挑，这里只算要哪几样工具。',
    head: '依赖选择',
    group: '个性化选择',
  },
  {
    key: 'agent',
    no: '04',
    title: '安装 Agent',
    eyebrow: '第四章 · 把检查挂到收工那一刻',
    lead: '先只接 CodeBuddy CLI。hook 只能挂在 Agent 上，不装它就没有「收工自动跑」这件事。',
    head: '安装 Agent',
    group: '自动化配置',
  },
  {
    key: 'hook',
    no: '05',
    title: 'HOOK 配置',
    eyebrow: '第五章 · 让它在收工时停一下',
    lead: 'hook 是 Agent 自己的约定：走到某个时刻，先停下来跑一条命令，看完结果再决定要不要继续。',
    head: 'HOOK 配置',
  },
]

/** 按 key 取一章；URL 里写了乱七八糟的值就回第一章。 */
export function findSection(key: string | undefined): Section {
  return SECTIONS.find((s) => s.key === key) ?? SECTIONS[0]
}
