/* =========================================================
   质疑之书 · 假数据
   判据正文读取真实 tier1.json；
   开关、工具状态、上次结果、提醒目前全是演示数据。
   ========================================================= */

import rawCriteria from '@book/tier1.json'
import type {
    BookCriterionSource,
    BookPage,
    BookPageMeta,
    BookReminder,
    BookToolState,
} from '@/types/book'

/**
 * JSON 导入会把 "regex" 这类字面量扩宽成 string，
 * 因此在这里收窄为 BookCriterionSource；字段本身保持不变。
 */
const CRITERIA_SOURCE = rawCriteria as unknown as BookCriterionSource[]

/** 书页顺序（= 目录顺序 = 印章编号顺序），和样张 V1 一致 */
const PAGE_ORDER = [
    'sec-hardcoded-key',
    'sec-npm-audit',
    'sec-env-committed',
    'sec-eval-usage',
    'sec-token-in-webstorage',
    'sec-plain-http',
    'sec-console-sensitive',
    'sec-vite-env-leak',
    'sec-v-html-raw',
    'sec-frontend-permission',
] as const

type PageId = (typeof PAGE_ORDER)[number]

/**
 * 只属于前端的展示补充。
 * 这里的结果是演示数据，不代表这个项目真的做过体检。
 */
const CRITERIA_META: Record<PageId, BookPageMeta> = {
    'sec-hardcoded-key': {
        id: 'sec-hardcoded-key',
        no: '01',
        mark: '钥',
        title: '密钥写死在代码里',
        lastResult: {
            status: 'red',
            summary: '命中 1 处',
            location: 'src/config.ts:12',
        },
    },
    'sec-npm-audit': {
        id: 'sec-npm-audit',
        no: '02',
        mark: '漏',
        title: '依赖里的已知漏洞',
        lastResult: { status: 'red', summary: '2 个 high 漏洞' },
    },
    'sec-env-committed': {
        id: 'sec-env-committed',
        no: '03',
        mark: '史',
        title: '.env 进了 git 历史',
        lastResult: { status: 'green', summary: '.env 未被跟踪' },
    },
    'sec-eval-usage': {
        id: 'sec-eval-usage',
        no: '04',
        mark: '评',
        title: 'eval 把字符串当代码跑',
        lastResult: { status: 'green', summary: '未发现 eval' },
    },
    'sec-token-in-webstorage': {
        id: 'sec-token-in-webstorage',
        no: '05',
        mark: '凭',
        title: '登录凭证落在浏览器存储',
        lastResult: { status: 'green', summary: '未发现凭证写入' },
    },
    'sec-plain-http': {
        id: 'sec-plain-http',
        no: '06',
        mark: '明',
        title: '明文 http 请求',
        lastResult: {
            status: 'red',
            summary: '2 处',
            location: 'src/legacy/api.ts:8',
        },
    },
    'sec-console-sensitive': {
        id: 'sec-console-sensitive',
        no: '07',
        mark: '印',
        title: '控制台打印敏感信息',
        lastResult: { status: 'green', summary: '未发现敏感打印' },
    },
    'sec-vite-env-leak': {
        id: 'sec-vite-env-leak',
        no: '08',
        mark: '包',
        title: 'VITE_ 变量打包进网页',
        lastResult: { status: 'green', summary: '.env 里没有敏感 VITE_ 变量' },
    },
    'sec-v-html-raw': {
        id: 'sec-v-html-raw',
        no: '09',
        mark: '染',
        title: 'v-html 渲染不可信内容',
        lastResult: {
            status: 'red',
            summary: '1 处',
            location: 'src/views/Note.vue:21',
        },
    },
    'sec-frontend-permission': {
        id: 'sec-frontend-permission',
        no: '10',
        mark: '权',
        title: '权限判断只写在前端',
        lastResult: {
            status: 'red',
            summary: '3 处',
            location: 'src/views/Admin.vue:22',
        },
    },
}

/** 组装十页：正文来自书源，展示信息来自元数据 */
export const BOOK_PAGES: BookPage[] = PAGE_ORDER.map((id) => {
    const source = CRITERIA_SOURCE.find((item) => item.id === id)
    if (!source) {
        // 书源删了某条判据时尽早暴露，而不是整页静默少一页
        throw new Error(`[book mock] tier1.json 缺少判据：${id}`)
    }
    return { ...source, ...CRITERIA_META[id] }
})

/* ---------- 初始两层开关（演示数据） ---------- */

/** 初始判据启用：8 条，两条三档弱判据默认关闭 */
export const INITIAL_ENABLED_IDS: readonly string[] = [
    'sec-hardcoded-key',
    'sec-npm-audit',
    'sec-env-committed',
    'sec-eval-usage',
    'sec-token-in-webstorage',
    'sec-plain-http',
    'sec-console-sensitive',
    'sec-vite-env-leak',
]

/**
 * 初始 Hook 启用：5 条。
 * sec-plain-http 故意保持「判据开、Hook 关」，用来演示两层解耦。
 */
export const INITIAL_HOOK_IDS: readonly string[] = [
    'sec-hardcoded-key',
    'sec-npm-audit',
    'sec-env-committed',
    'sec-eval-usage',
    'sec-vite-env-leak',
]

/* ---------- 初始工具状态（演示数据） ---------- */

export const INITIAL_TOOLS: BookToolState[] = [
    { id: 'node', label: 'Node.js', installed: true, version: 'v24.22.0' },
    { id: 'git', label: 'Git', installed: true, version: '2.47.1' },
    { id: 'npm', label: 'npm', installed: false, version: null },
]

/* ---------- 初始个性化提醒（演示数据） ---------- */

export const INITIAL_REMINDERS: BookReminder[] = [
    {
        id: 'r1',
        title: 'http:// 的地址总忘了改',
        body: '复制来的示例地址最容易带 http://。收工前自己搜一遍，别让 AI 用一句“已经改成 https”带过。',
        enabled: true,
        source: 'criterion',
        pageId: 'sec-plain-http',
        updatedAt: '2026-12-14',
    },
    {
        id: 'r2',
        title: 'VITE_ 不是保险箱',
        body: '凡是 VITE_ 开头的变量都会进浏览器。别往里面放密钥，只放本来就不是秘密的值。',
        enabled: true,
        source: 'criterion',
        pageId: 'sec-vite-env-leak',
        updatedAt: '2026-12-14',
    },
    {
        id: 'r3',
        title: '先看 .env 在不在 git 里',
        body: '新建项目第一次 commit 之前，自己跑一次 git ls-files .env。提交过一次，就永远留在历史里了。',
        enabled: true,
        source: 'criterion',
        pageId: 'sec-env-committed',
        updatedAt: '2026-12-14',
    },
]