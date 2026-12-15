import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useBookStore } from './book'

let store: ReturnType<typeof useBookStore>

beforeEach(() => {
    // 每条测试都用全新的 Pinia，避免上一条的开关、提醒串进来
    setActivePinia(createPinia())
    store = useBookStore()
})

describe('初始演示数据', () => {
    it('十页判据，判据启用 8 条，Hook 自动检查 5 条', () => {
        expect(store.pages).toHaveLength(10)
        expect(store.enabledPages).toHaveLength(8)
        expect(store.hookPages).toHaveLength(5)
    })

    it('两条三档弱判据默认不启用', () => {
        expect(store.disabledPages.map((page) => page.id)).toEqual([
            'sec-v-html-raw',
            'sec-frontend-permission',
        ])
        expect(store.isCriterionEnabled('sec-v-html-raw')).toBe(false)
        expect(store.isCriterionEnabled('sec-frontend-permission')).toBe(false)
    })

    it('明文 http 判据开着，但不在 Hook 自动检查里', () => {
        expect(store.isCriterionEnabled('sec-plain-http')).toBe(true)
        expect(store.isHookEnabled('sec-plain-http')).toBe(false)
        expect(store.hookPages.some((page) => page.id === 'sec-plain-http')).toBe(false)
    })

    it('初始需要 Node / Git / npm，只缺 npm', () => {
        expect(store.neededTools.map((tool) => tool.id)).toEqual(['node', 'git', 'npm'])
        expect(store.missingTools.map((tool) => tool.id)).toEqual(['npm'])
    })
})

describe('判据层与 Hook 层解耦', () => {
    it('关掉某条判据：只从启用集合移除，Hook 里的选择仍保留', () => {
        const id = 'sec-npm-audit'

        store.toggleCriterion(id)

        expect(store.isCriterionEnabled(id)).toBe(false)
        expect(store.enabledPages).toHaveLength(7)
        // 自动检查取交集，所以也少一条
        expect(store.hookPages).toHaveLength(4)
        // 但用户在 Hook 里的勾选没有被清掉
        expect(store.hookPageIds.has(id)).toBe(true)
        // 这份草稿仍和已保存名单一致，不算有未保存改动
        expect(store.isHookDirty).toBe(false)
    })

    it('重新启用判据：原来的 Hook 勾选自动恢复生效', () => {
        const id = 'sec-npm-audit'
        store.toggleCriterion(id)
        store.toggleCriterion(id)

        expect(store.isCriterionEnabled(id)).toBe(true)
        expect(store.isHookEnabled(id)).toBe(true)
        expect(store.hookPages).toHaveLength(5)
        expect(store.isHookDirty).toBe(false)
    })

    it('关掉某条 Hook：判据仍启用，手动体检与依赖需求都不受影响', () => {
        const id = 'sec-npm-audit'

        store.toggleHook(id)

        expect(store.isCriterionEnabled(id)).toBe(true)
        expect(store.enabledPages).toHaveLength(8)
        expect(store.neededTools.map((tool) => tool.id)).toContain('npm')
        expect(store.missingTools.map((tool) => tool.id)).toEqual(['npm'])
        // 只影响收工自动检查
        expect(store.hookPages).toHaveLength(4)
        expect(store.isHookEnabled(id)).toBe(false)
    })

    it('已关闭的判据不能在 Hook 层重新打开', () => {
        const id = 'sec-v-html-raw'
        expect(store.isCriterionEnabled(id)).toBe(false)

        store.toggleHook(id)

        expect(store.isHookEnabled(id)).toBe(false)
        expect(store.isHookDirty).toBe(false)
    })

    it('关掉判据后，依赖按启用集合少掉对应工具', () => {
        // 初始 npm 只被 sec-npm-audit 这条启用判据需要
        store.toggleCriterion('sec-npm-audit')

        expect(store.neededTools.map((tool) => tool.id)).toEqual(['node', 'git'])
        expect(store.missingTools).toEqual([])
        expect(store.toolNeedCount('npm')).toBe(0)
        expect(store.toolNeedCount('git')).toBe(1)
        expect(store.toolNeedCount('node')).toBe(7)
    })

    it('判据详情只返回该条自己缺的工具', () => {
        expect(store.missingToolsForPage('sec-npm-audit')).toEqual(['npm'])
        expect(store.missingToolsForPage('sec-hardcoded-key')).toEqual([])
        expect(store.missingToolsForPage('不存在')).toEqual([])
    })
})

describe('Hook 草稿与保存', () => {
    it('改一条 Hook 出现未保存；改回原样后不再是未保存', () => {
        const id = 'sec-token-in-webstorage'

        store.toggleHook(id)
        expect(store.isHookDirty).toBe(true)

        store.toggleHook(id)
        expect(store.isHookDirty).toBe(false)
    })

    it('点保存后才能把当前选择定为已保存；之后再改又变成未保存', () => {
        const id = 'sec-plain-http'

        store.toggleHook(id)
        expect(store.isHookDirty).toBe(true)
        expect(store.hookPages).toHaveLength(6)

        store.saveHook()
        expect(store.isHookDirty).toBe(false)
        expect(store.savedHookPageIds.has(id)).toBe(true)

        store.toggleHook(id)
        expect(store.isHookDirty).toBe(true)
        expect(store.hookPages).toHaveLength(5)
    })

    it('关闭判据再点保存，不会把它从 Hook 草稿里删掉', () => {
        const id = 'sec-npm-audit'

        store.toggleHook(id)      // 先取消勾选，产生草稿
        store.saveHook()
        store.toggleCriterion(id) // 再关判据

        expect(store.isHookDirty).toBe(false)
        expect(store.hookPageIds.has(id)).toBe(false)
        expect(store.savedHookPageIds.has(id)).toBe(false)
        // Hook 章左边只列已启用判据
        expect(store.hookCandidatePages.some((page) => page.id === id)).toBe(false)
    })
})

describe('演示用依赖重新检测', () => {
    it('标记工具已装后，缺失列表清空，版本有值', () => {
        store.simulateRecheck()

        expect(store.missingTools).toEqual([])
        expect(store.findTool('npm')?.installed).toBe(true)
        expect(store.findTool('npm')?.version).toBeTruthy()
    })
    
    it('不需要的工具即使没装，也不进 missingTools；重新检测也不会顺手装它', () => {
        // 关掉唯一需要 npm 的判据后，npm 就不再是缺少项
        store.toggleCriterion('sec-npm-audit')
        expect(store.missingTools).toEqual([])

        // 重新检测只处理“当前需要且缺失”的工具，不会去动 npm
        store.simulateRecheck()
        expect(store.findTool('npm')?.installed).toBe(false)
        expect(store.findTool('npm')?.version).toBeNull()

        // 重新启用判据，npm 回到需求里，仍然显示缺失
        store.toggleCriterion('sec-npm-audit')
        expect(store.missingTools.map((tool) => tool.id)).toEqual(['npm'])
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
