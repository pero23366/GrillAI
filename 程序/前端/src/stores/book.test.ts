import { beforeEach, describe, expect, it,vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import {
    fetchBookConfig,
    saveBookCriteria,
    saveBookHook,
    type BookServerConfig,
} from '@/api/book'
import { useBookStore } from './book'

let store: ReturnType<typeof useBookStore>

vi.mock('@/api/book', () => ({
    fetchBookConfig: vi.fn(),
    saveBookCriteria: vi.fn(),
    saveBookHook: vi.fn(),
}))

const mockedFetch = vi.mocked(fetchBookConfig)
const mockedSaveCriteria = vi.mocked(saveBookCriteria)
const mockedSaveHook = vi.mocked(saveBookHook)

/** 当前判据书里仅依赖内置 Node、无额外工具的 8 条 */
const NODE_IDS = [
    'sec-hardcoded-key',
    'sec-eval-usage',
    'sec-token-in-webstorage',
    'sec-plain-http',
    'sec-console-sensitive',
    'sec-vite-env-leak',
    'sec-v-html-raw',
    'sec-frontend-permission',
]
let serverState: BookServerConfig

function snapshot(): BookServerConfig {
    return {
        version: serverState.version,
        enabledCriterionIds: [...serverState.enabledCriterionIds],
        hookCriterionIds: [...serverState.hookCriterionIds],
    }
}

function primeServer(
    enabled: readonly string[] = NODE_IDS,
    hook: readonly string[] = NODE_IDS,
    warning: string | null = null,
) {
    serverState = {
        version: 1,
        enabledCriterionIds: [...enabled],
        hookCriterionIds: [...hook],
    }

    mockedFetch.mockResolvedValue({
        config: snapshot(),
        source: 'file',
        warning,
        backupPath: null,
    })
    mockedSaveCriteria.mockImplementation(async (ids) => {
        serverState = {
            ...serverState,
            enabledCriterionIds: [...new Set(ids)],
        }
        return snapshot()
    })
    mockedSaveHook.mockImplementation(async (ids) => {
        serverState = {
            ...serverState,
            hookCriterionIds: [...new Set(ids)],
        }
        return snapshot()
    })
}

async function loadWith(
    enabled: readonly string[] = NODE_IDS,
    hook: readonly string[] = NODE_IDS,
    warning: string | null = null,
) {
    primeServer(enabled, hook, warning)
    await store.loadConfig()
}

beforeEach(async () => {
    setActivePinia(createPinia())
    vi.resetAllMocks()
    primeServer()
    store = useBookStore()
    await store.loadConfig()
})

describe('配置加载', () => {
    it('启动读取后以 server 名单为准；默认仅开放 Node 判据', () => {
        expect(store.pages).toHaveLength(10)
        expect(store.configReady).toBe(true)
        expect(store.configLoading).toBe(false)
        expect(store.configError).toBeNull()
        expect(store.enabledPages.map((page) => page.id)).toEqual(NODE_IDS)
        expect(store.hookPageIds.size).toBe(8)
        expect(store.disabledPages.map((page) => page.id)).toEqual([
            'sec-npm-audit',
            'sec-env-committed',
        ])
    })

    it('加载失败保持未就绪、显示错误；重试成功后恢复', async () => {
        mockedFetch.mockRejectedValueOnce(new Error('后端未连接'))

        const failed = await store.loadConfig()
        expect(failed).toBe(false)
        expect(store.configReady).toBe(false)
        expect(store.configError).toBe('后端未连接')
        expect(store.enabledPages).toHaveLength(0)

        const retried = await store.loadConfig()
        expect(retried).toBe(true)
        expect(store.configReady).toBe(true)
        expect(store.configError).toBeNull()
        expect(store.enabledPages.map((page) => page.id)).toEqual(NODE_IDS)
    })

    it('后端告警原样保留；保存成功后清除告警', async () => {
        await loadWith(NODE_IDS, NODE_IDS, '配置文件损坏，已回退默认配置')
        expect(store.configWarning).toBe('配置文件损坏，已回退默认配置')

        await store.toggleCriterion('sec-eval-usage')
        expect(store.configWarning).toBeNull()
    })
})

describe('判据层与 Hook 层解耦', () => {
    it('明文 http 判据可启用但不在 Hook，自动拦截取交集', async () => {
        await loadWith(
            NODE_IDS,
            NODE_IDS.filter((id) => id !== 'sec-plain-http'),
        )
        expect(store.isCriterionEnabled('sec-plain-http')).toBe(true)
        expect(store.isHookEnabled('sec-plain-http')).toBe(false)
        expect(store.hookPages).toHaveLength(7)
    })

    it('关掉判据：只从启用集合移除，Hook 勾选仍保留', async () => {
        const id = 'sec-hardcoded-key'

        const ok = await store.toggleCriterion(id)

        expect(ok).toBe(true)
        expect(store.isCriterionEnabled(id)).toBe(false)
        expect(store.enabledPages).toHaveLength(7)
        expect(store.hookPages).toHaveLength(7)
        expect(store.hookPageIds.has(id)).toBe(true)
        expect(store.savedHookPageIds.has(id)).toBe(true)
        expect(store.isHookDirty).toBe(false)
    })

    it('重新启用判据：原来的 Hook 勾选自动恢复生效', async () => {
        const id = 'sec-hardcoded-key'
        await store.toggleCriterion(id)
        await store.toggleCriterion(id)

        expect(store.isCriterionEnabled(id)).toBe(true)
        expect(store.isHookEnabled(id)).toBe(true)
        expect(store.hookPages).toHaveLength(8)
    })

    it('关掉某条 Hook：判据仍启用，手动体检与依赖需求不变', () => {
        const id = 'sec-eval-usage'

        store.toggleHook(id)

        expect(store.isCriterionEnabled(id)).toBe(true)
        expect(store.enabledPages).toHaveLength(8)
        expect(store.hookPages).toHaveLength(7)
        expect(store.isHookEnabled(id)).toBe(false)
        expect(store.neededTools.map((tool) => tool.id)).toEqual(['node'])
    })

    it('已关闭的判据不能在 Hook 层重新打开', () => {
        const id = 'sec-npm-audit'
        expect(store.isCriterionEnabled(id)).toBe(false)

        store.toggleHook(id)

        expect(store.isHookEnabled(id)).toBe(false)
        expect(store.isHookDirty).toBe(false)
    })

    it('依赖需求随启用集合变化；检测只补当前需要的缺失工具', async () => {
        const withExtra = [...NODE_IDS, 'sec-npm-audit', 'sec-env-committed']
        await loadWith(withExtra)
        expect(store.neededTools.map((tool) => tool.id)).toEqual([
            'node',
            'git',
            'npm',
        ])
        expect(store.missingTools.map((tool) => tool.id)).toEqual(['npm'])

        await store.toggleCriterion('sec-npm-audit')
        expect(store.neededTools.map((tool) => tool.id)).toEqual(['node', 'git'])
        expect(store.missingTools).toEqual([])
        expect(store.toolNeedCount('npm')).toBe(0)
        expect(store.toolNeedCount('git')).toBe(1)
        expect(store.toolNeedCount('node')).toBe(9)

        store.simulateRecheck()
        expect(store.findTool('npm')?.installed).toBe(false)
        await store.toggleCriterion('sec-npm-audit')
        expect(store.missingTools.map((tool) => tool.id)).toEqual(['npm'])
    })

    it('判据详情只返回该条自己缺的工具', () => {
        expect(store.missingToolsForPage('sec-npm-audit')).toEqual(['npm'])
        expect(store.missingToolsForPage('sec-hardcoded-key')).toEqual([])
        expect(store.missingToolsForPage('不存在')).toEqual([])
    })
})

describe('保存、失败回滚与 Hook 草稿', () => {
    it('判据保存失败：回滚开关并记录错误；重试成功清错', async () => {
        const id = 'sec-hardcoded-key'
        mockedSaveCriteria.mockRejectedValueOnce(new Error('磁盘写入失败'))

        const ok = await store.toggleCriterion(id)

        expect(ok).toBe(false)
        expect(store.isCriterionEnabled(id)).toBe(true)
        expect(store.criterionSaving).toBe(false)
        expect(store.configError).toBe('磁盘写入失败')

        expect(await store.toggleCriterion(id)).toBe(true)
        expect(store.isCriterionEnabled(id)).toBe(false)
        expect(store.configError).toBeNull()
    })

    it('改一条 Hook 出现未保存；改回原样后不再是未保存', () => {
        const id = 'sec-eval-usage'

        store.toggleHook(id)
        expect(store.isHookDirty).toBe(true)

        store.toggleHook(id)
        expect(store.isHookDirty).toBe(false)
    })

    it('点确定成功后才更新已保存 Hook 名单', async () => {
        const id = 'sec-plain-http'

        store.toggleHook(id)
        expect(store.isHookDirty).toBe(true)
        expect(store.hookPages).toHaveLength(7)

        expect(await store.saveHook()).toBe(true)
        expect(store.isHookDirty).toBe(false)
        expect(store.savedHookPageIds.has(id)).toBe(false)
        expect(store.hookPages).toHaveLength(7)
    })

    it('Hook 保存失败：保留草稿与未保存状态，可重试', async () => {
        const id = 'sec-plain-http'
        store.toggleHook(id)
        mockedSaveHook.mockRejectedValueOnce(new Error('配置目录不可写'))

        expect(await store.saveHook()).toBe(false)

        expect(store.hookSaving).toBe(false)
        expect(store.configError).toBe('配置目录不可写')
        expect(store.isHookDirty).toBe(true)
        expect(store.isHookEnabled(id)).toBe(false)
        expect(store.savedHookPageIds.has(id)).toBe(true)
    })

    it('保存判据不会冲掉尚未保存的 Hook 草稿', async () => {
        const draftId = 'sec-plain-http'
        store.toggleHook(draftId)
        expect(store.isHookDirty).toBe(true)

        await store.toggleCriterion('sec-eval-usage')

        expect(store.isCriterionEnabled('sec-eval-usage')).toBe(false)
        // 草稿仍是用户改的“关”，没有被后端旧名单覆盖
        expect(store.hookPageIds.has(draftId)).toBe(false)
        // 已保存名单仍来自后端
        expect(store.savedHookPageIds.has(draftId)).toBe(true)
        expect(store.isHookDirty).toBe(true)
    })

    it('关闭判据再保存 Hook，不会把它从 Hook 草稿里删掉', async () => {
        const id = 'sec-plain-http'

        store.toggleHook(id)
        await store.saveHook()
        await store.toggleCriterion(id)

        expect(store.isCriterionEnabled(id)).toBe(false)
        expect(store.isHookDirty).toBe(false)
        expect(store.hookPageIds.has(id)).toBe(false)
        expect(store.savedHookPageIds.has(id)).toBe(false)
        expect(store.hookCandidatePages.some((page) => page.id === id)).toBe(false)
    })
})

describe('个性化提醒', () => {
    it('初始 3 条，默认选中第一条', () => {
        expect(store.reminders).toHaveLength(3)
        expect(store.selectedReminder?.id).toBe('r1')
        expect(store.reminders.every((item) => item.enabled)).toBe(true)
    })

    it('新增提醒会去掉首尾空白并自动选中；空内容不接收', () => {
        expect(store.addReminder('   ', '正文')).toBeNull()
        expect(store.addReminder('标题', '   ')).toBeNull()
        expect(store.reminders).toHaveLength(3)

        const added = store.addReminder('  收工前看 console  ', '  别打印 token  ')

        expect(added).not.toBeNull()
        expect(store.reminders).toHaveLength(4)
        expect(store.selectedReminder?.id).toBe(added?.id)
        expect(added?.title).toBe('收工前看 console')
        expect(added?.body).toBe('别打印 token')
        expect(added?.source).toBe('manual')
        expect(added?.enabled).toBe(true)
    })

    it('把判据存为提醒：自动新增并选中，反复点不重复堆积', () => {
        const first = store.saveCriterionAsReminder('sec-console-sensitive')

        expect(first).not.toBeNull()
        expect(store.reminders).toHaveLength(4)
        expect(store.selectedReminder?.id).toBe(first?.id)
        expect(first?.source).toBe('criterion')
        expect(first?.pageId).toBe('sec-console-sensitive')

        const second = store.saveCriterionAsReminder('sec-console-sensitive')
        expect(second?.id).toBe(first?.id)
        expect(store.reminders).toHaveLength(4)

        // 不存在的判据不应生成空提醒
        expect(store.saveCriterionAsReminder('不存在')).toBeNull()
        expect(store.reminders).toHaveLength(4)
    })

    it('已从某条判据存过提醒时，再点“存为提醒”只选中已有的那条', () => {
        // 初始 r1 来自 sec-plain-http
        store.selectReminder('r3')

        const existing = store.saveCriterionAsReminder('sec-plain-http')

        expect(existing?.id).toBe('r1')
        expect(store.reminders).toHaveLength(3)
        expect(store.selectedReminder?.id).toBe('r1')
    })

    it('提醒可以单独开关，不影响其它提醒', () => {
        store.toggleReminder('r2')

        expect(store.reminders.find((item) => item.id === 'r2')?.enabled).toBe(false)
        expect(store.reminders.find((item) => item.id === 'r1')?.enabled).toBe(true)
    })

    it('删除当前选中项后，选中落到相邻项；删的不是当前项则选中不变', () => {
        // 初始选中 r1；先删 r1，应该落到原来的后一条 r2
        store.removeReminder('r1')
        expect(store.reminders).toHaveLength(2)
        expect(store.selectedReminder?.id).toBe('r2')

        // 此时选中 r2；切换选中 r3 后再删 r2，当前选中 r3 不应被改掉
        store.selectReminder('r3')
        store.removeReminder('r2')
        expect(store.reminders).toHaveLength(1)
        expect(store.selectedReminder?.id).toBe('r3')
    })

    it('删除最后一条当前选中项：列表为空时选中也为空', () => {
        store.selectReminder('r3')
        store.removeReminder('r3')

        expect(store.reminders).toHaveLength(2)
        // 原列表里 r3 后面没有了，回退到前一条 r2
        expect(store.selectedReminder?.id).toBe('r2')

        store.removeReminder('r2')
        store.removeReminder('r1')
        expect(store.reminders).toHaveLength(0)
        expect(store.selectedReminder).toBeNull()
    })
})
