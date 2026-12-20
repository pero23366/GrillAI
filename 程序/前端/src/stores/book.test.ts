import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import {
    fetchBookConfig,
    saveBookCriteria,
    saveBookHook,
    type BookServerConfig,
} from '@/api/book'
import { useBookStore } from './book'
import { fetchDoctor } from '@/api/doctor'
import type { DoctorResult } from '@/types/doctor'
import { readChecks, type CheckPair } from '@/api/checks'
import { readProject } from '@/utils/projectPath'
import type { CheckRecord, CheckResult } from '@/components/work/report/fromCheck'
import { fetchLatestReportFor } from '@/api/report'
import type { Report, ReportItem } from '@/types/report'
import {
    fetchBookReminders,
    saveBookReminders,
    type BookRemindersLoadResult,
} from '@/api/reminders'
import type { BookReminder } from '@/types/book'
vi.mock('@/api/reminders', () => ({
    fetchBookReminders: vi.fn(),
    saveBookReminders: vi.fn(),
}))

const mockedFetchReminders = vi.mocked(fetchBookReminders)
const mockedSaveReminders = vi.mocked(saveBookReminders)
vi.mock('@/api/checks', () => ({
    readChecks: vi.fn(),
}))
vi.mock('@/utils/projectPath', () => ({
    readProject: vi.fn(),
}))
vi.mock('@/api/report', () => ({
    fetchLatestReportFor: vi.fn(),
}))

const mockedLatestReport = vi.mocked(fetchLatestReportFor)

const mockedReadChecks = vi.mocked(readChecks)
const mockedReadProject = vi.mocked(readProject)


let store: ReturnType<typeof useBookStore>

vi.mock('@/api/book', () => ({
    fetchBookConfig: vi.fn(),
    saveBookCriteria: vi.fn(),
    saveBookHook: vi.fn(),
}))

vi.mock('@/api/doctor', () => ({
    fetchDoctor: vi.fn(),
}))

const mockedDoctor = vi.mocked(fetchDoctor)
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

function starterReminders(): BookReminder[] {
    return [
        {
            id: 'r1',
            title: 'http:// 的地址总忘了改',
            body: '收工前自己搜一遍。',
            enabled: true,
            source: 'criterion',
            pageId: 'sec-plain-http',
            updatedAt: '2026-12-14',
        },
        {
            id: 'r2',
            title: 'VITE_ 不是保险箱',
            body: '别往里面放密钥。',
            enabled: true,
            source: 'criterion',
            pageId: 'sec-vite-env-leak',
            updatedAt: '2026-12-14',
        },
        {
            id: 'r3',
            title: '先看 .env 在不在 git 里',
            body: '提交前跑一次 git ls-files .env。',
            enabled: true,
            source: 'criterion',
            pageId: 'sec-env-committed',
            updatedAt: '2026-12-14',
        },
    ]
}

function reminderResult(
    reminders: BookReminder[],
    source: 'file' | 'default' = 'file',
    warning: string | null = null,
): BookRemindersLoadResult {
    return {
        config: {
            version: 1,
            reminders: reminders.map((item) => ({ ...item })),
        },
        source,
        warning,
        backupPath: null,
    }
}


type DoctorDepOverride = { installed: boolean; version?: string }

/** 默认：node / git 已装、npm 未装，与之前演示初始态一致 */
function doctorResult(
    overrides: Partial<Record<'node' | 'git' | 'npm', DoctorDepOverride>> = {},
): DoctorResult {
    const pick = (
        id: 'node' | 'git' | 'npm',
        label: string,
        fallback: DoctorDepOverride,
    ) => {
        const value = overrides[id] ?? fallback
        return {
            id,
            label,
            installed: value.installed,
            version: value.installed ? (value.version ?? fallback.version ?? '') : '',
        }
    }

    return {
        deps: [
            { id: 'dotnet', label: '.NET', installed: false, version: '' },
            pick('node', 'Node.js', { installed: true, version: 'v24.22.0' }),
            pick('git', 'git', { installed: true, version: 'git version 2.47.1' }),
            pick('npm', 'npm', { installed: false, version: '' }),
        ],
        agent: {
            cliInstalled: false,
            version: '',
            projectDirExists: false,
            projectPath: '',
        },
        checkedAt: '2026-12-19T00:00:00.000Z',
    }
}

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
    mockedDoctor.mockResolvedValue(doctorResult())
    mockedReadProject.mockReturnValue('')
    mockedReadChecks.mockResolvedValue({ first: null, final: null })
    mockedLatestReport.mockResolvedValue(null)
    mockedFetchReminders.mockResolvedValue(reminderResult(starterReminders()))
    mockedSaveReminders.mockImplementation(async (reminders) =>
        reminderResult(reminders, 'file'),
    )
    store = useBookStore()
    await store.loadConfig()
    await store.loadTools()
    await store.loadReminders()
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

        // doctor 仍报告 npm 缺失时，重新检测不能把它标成已装
        await store.recheckTools()
        expect(mockedDoctor).toHaveBeenCalledTimes(2)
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

describe('工具真实检测', () => {
    it('启动检测后采用 doctor 结果，只取 node / git / npm', async () => {
        expect(store.toolsReady).toBe(true)
        expect(store.toolsError).toBeNull()
        expect(store.tools.map((tool) => tool.id)).toEqual(['node', 'git', 'npm'])
        expect(store.findTool('node')).toMatchObject({
            installed: true,
            version: 'v24.22.0',
        })
        expect(store.findTool('git')).toMatchObject({
            installed: true,
            version: 'git version 2.47.1',
        })
        expect(store.findTool('npm')).toMatchObject({
            installed: false,
            version: null,
        })
    })

    it('重新检测采用最新结果：缺的变已装、版本同步更新', async () => {
        mockedDoctor.mockResolvedValueOnce(
            doctorResult({ npm: { installed: true, version: '10.9.0' } }),
        )

        const ok = await store.recheckTools()

        expect(ok).toBe(true)
        expect(store.findTool('npm')).toMatchObject({
            installed: true,
            version: '10.9.0',
        })
        expect(store.missingTools).toEqual([])
    })

    it('首次检测失败：未就绪、不把未知当缺失，重试后恢复', async () => {
        setActivePinia(createPinia())
        store = useBookStore()
        await store.loadConfig()

        mockedDoctor.mockRejectedValueOnce(new Error('本机服务未连接'))
        const ok = await store.loadTools()
        await store.loadReminders()

        expect(ok).toBe(false)
        expect(store.toolsReady).toBe(false)
        expect(store.toolsError).toBe('本机服务未连接')
        expect(store.missingTools).toEqual([])
        expect(store.missingToolsForPage('sec-npm-audit')).toEqual([])
        expect(store.findTool('npm')?.installed).toBe(false)

        expect(await store.loadTools()).toBe(true)
        expect(store.toolsReady).toBe(true)
        expect(store.toolsError).toBeNull()
    })

    it('已检测成功后再失败：保留上次结果并显示本次错误', async () => {
        // 先启用一条需要 npm 的判据，npm 才会进入 missingTools 统计
        await loadWith([...NODE_IDS, 'sec-npm-audit'])

        mockedDoctor.mockRejectedValueOnce(new Error('检测超时'))

        const ok = await store.recheckTools()

        expect(ok).toBe(false)
        expect(store.toolsReady).toBe(true)
        expect(store.toolsError).toBe('检测超时')
        // 仍按上一次成功的真实结果判断缺失
        expect(store.missingTools.map((tool) => tool.id)).toEqual(['npm'])
    })

    it('Hook 开关不影响工具需求', async () => {
        await loadWith([...NODE_IDS, 'sec-npm-audit'], ['sec-hardcoded-key'])

        expect(store.neededTools.map((tool) => tool.id)).toEqual(['node', 'npm'])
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

    it('新增提醒会去掉首尾空白并自动选中；空内容不接收', async () => {
        expect(await store.addReminder('   ', '正文')).toBeNull()
        expect(await store.addReminder('标题', '   ')).toBeNull()
        expect(store.reminders).toHaveLength(3)

        const added = await store.addReminder('  收工前看 console  ', '  别打印 token  ')

        expect(added).not.toBeNull()
        expect(store.reminders).toHaveLength(4)
        expect(store.selectedReminder?.id).toBe(added?.id)
        expect(added?.title).toBe('收工前看 console')
        expect(added?.body).toBe('别打印 token')
        expect(added?.source).toBe('manual')
        expect(added?.enabled).toBe(true)
    })

    it('把判据存为提醒：自动新增并选中，反复点不重复堆积', async () => {
        const first = await store.saveCriterionAsReminder('sec-console-sensitive')

        expect(first).not.toBeNull()
        expect(store.reminders).toHaveLength(4)
        expect(store.selectedReminder?.id).toBe(first?.id)
        expect(first?.source).toBe('criterion')
        expect(first?.pageId).toBe('sec-console-sensitive')

        const second = await store.saveCriterionAsReminder('sec-console-sensitive')
        expect(second?.id).toBe(first?.id)
        expect(store.reminders).toHaveLength(4)

        // 不存在的判据不应生成空提醒
        expect(await store.saveCriterionAsReminder('不存在')).toBeNull()
        expect(store.reminders).toHaveLength(4)
    })

    it('已从某条判据存过提醒时，再点“存为提醒”只选中已有的那条', async () => {
        // 初始 r1 来自 sec-plain-http
        store.selectReminder('r3')

        const existing = await store.saveCriterionAsReminder('sec-plain-http')

        expect(existing?.id).toBe('r1')
        expect(store.reminders).toHaveLength(3)
        expect(store.selectedReminder?.id).toBe('r1')
    })

    it('提醒可以单独开关，不影响其它提醒', async () => {
        await store.toggleReminder('r2')

        expect(store.reminders.find((item) => item.id === 'r2')?.enabled).toBe(false)
        expect(store.reminders.find((item) => item.id === 'r1')?.enabled).toBe(true)
    })

    it('删除当前选中项后，选中落到相邻项；删的不是当前项则选中不变', async () => {
        // 初始选中 r1；先删 r1，应该落到原来的后一条 r2
        await store.removeReminder('r1')
        expect(store.reminders).toHaveLength(2)
        expect(store.selectedReminder?.id).toBe('r2')

        // 此时选中 r2；切换选中 r3 后再删 r2，当前选中 r3 不应被改掉
        store.selectReminder('r3')
        await store.removeReminder('r2')
        expect(store.reminders).toHaveLength(1)
        expect(store.selectedReminder?.id).toBe('r3')
    })

    it('删除最后一条当前选中项：列表为空时选中也为空', async () => {
        store.selectReminder('r3')
        await store.removeReminder('r3')

        expect(store.reminders).toHaveLength(2)
        // 原列表里 r3 后面没有了，回退到前一条 r2
        expect(store.selectedReminder?.id).toBe('r2')

        await store.removeReminder('r2')
        await store.removeReminder('r1')
        expect(store.reminders).toHaveLength(0)
        expect(store.selectedReminder).toBeNull()
    })

        it('保存失败：回滚列表和选中项，并保留错误', async () => {
        mockedSaveReminders.mockRejectedValueOnce(new Error('提醒目录不可写'))

        const added = await store.addReminder('新提醒', '正文')

        expect(added).toBeNull()
        expect(store.reminderSaving).toBe(false)
        expect(store.reminders).toHaveLength(3)
        expect(store.selectedReminder?.id).toBe('r1')
        expect(store.remindersError).toBe('提醒目录不可写')
    })

    it('读取失败清空并报错；重新读取成功后可恢复，并保留损坏告警', async () => {
        mockedFetchReminders.mockRejectedValueOnce(new Error('后端未连接'))
        expect(await store.loadReminders()).toBe(false)
        expect(store.remindersReady).toBe(false)
        expect(store.remindersError).toBe('后端未连接')
        expect(store.reminders).toHaveLength(0)

        mockedFetchReminders.mockResolvedValueOnce(
            reminderResult(starterReminders(), 'default', '提醒文件损坏，已备份'),
        )
        expect(await store.loadReminders()).toBe(true)
        expect(store.remindersReady).toBe(true)
        expect(store.remindersError).toBeNull()
        expect(store.remindersWarning).toBe('提醒文件损坏，已备份')
        expect(store.reminders).toHaveLength(3)
    })


    function makeResult(
        pageId: string,
        status: CheckResult['status'],
        overrides: Partial<CheckResult> = {},
    ): CheckResult {
        return {
            pageId,
            status,
            block: status === 'red',
            strength: 'medium',
            detail: status === 'green' ? '3 个文件，命中 0 处' : '',
            ...overrides,
        }
    }

    function makeRecord(
        phase: 'first' | 'final',
        results: CheckResult[],
        overrides: Partial<CheckRecord> = {},
    ): CheckRecord {
        return {
            phase,
            checkedAt: phase === 'final'
                ? '2026-12-19T09:00:00.000Z'
                : '2026-12-19T08:00:00.000Z',
            projectPath: 'D:\\code\\a',
            sessionId: 's1',
            generationId: 'g1',
            results,
            summary: {
                total: results.length,
                red: results.filter((r) => r.status === 'red').length,
                yellow: results.filter((r) => r.status === 'yellow').length,
                green: results.filter((r) => r.status === 'green').length,
                block: results.some((r) => r.block),
            },
            ...overrides,
        }
    }

    describe('上次体检（真实记录）', () => {
        it('没有项目路径：不读记录，结果为空', async () => {
            const ok = await store.loadLastCheck()

            expect(ok).toBe(true)
            expect(mockedReadChecks).not.toHaveBeenCalled()
            expect(store.lastResultFor('sec-hardcoded-key')).toBeNull()
            expect(store.lastCheckProject).toBe('')
            expect(store.lastCheckError).toBeNull()
        })

        it('项目没有 .grill 记录：结果为空，不沿用旧值', async () => {
            mockedReadProject.mockReturnValue('D:\\code\\a')
            mockedReadChecks.mockResolvedValueOnce({
                first: null,
                final: null,
                reason: '这个项目没有 .grill 记录',
            })

            const ok = await store.loadLastCheck()

            expect(ok).toBe(true)
            expect(mockedReadChecks).toHaveBeenCalledWith('D:\\code\\a')
            expect(store.lastResultFor('sec-npm-audit')).toBeNull()
            expect(store.lastCheckAt).toBeNull()
            expect(store.lastCheckError).toBeNull()
        })

        it('只有 first 时按 detail / hits 映射颜色、摘要和位置', async () => {
            mockedReadProject.mockReturnValue('D:\\code\\a')
            mockedReadChecks.mockResolvedValueOnce({
                first: makeRecord('first', [
                    makeResult('sec-hardcoded-key', 'red', {
                        detail: '41 个文件，命中 1 处  例: src/a.js:3',
                        hits: [{ file: 'src/a.js', line: 3 }],
                    }),
                    makeResult('sec-npm-audit', 'yellow', {
                        detail: '缺少 npm，这条未执行',
                        block: false,
                    }),
                ]),
                final: null,
            })

            await store.loadLastCheck()

            expect(store.lastResultFor('sec-hardcoded-key')).toEqual({
                status: 'red',
                summary: '41 个文件，命中 1 处',
                location: 'src/a.js:3',
            })
            expect(store.lastResultFor('sec-npm-audit')).toEqual({
                status: 'yellow',
                summary: '缺少 npm，这条未执行',
            })
            expect(store.lastResultFor('sec-eval-usage')).toBeNull()
            expect(store.lastCheckProject).toBe('D:\\code\\a')
            expect(store.lastCheckAt).toBe('2026-12-19T08:00:00.000Z')
        })

        it('有复检 final 时优先用 final', async () => {
            mockedReadProject.mockReturnValue('D:\\code\\a')
            mockedReadChecks.mockResolvedValueOnce({
                first: makeRecord('first', [
                    makeResult('sec-hardcoded-key', 'red', { detail: '命中 1 处' }),
                ]),
                final: makeRecord('final', [
                    makeResult('sec-hardcoded-key', 'green', { detail: '3 个文件，命中 0 处' }),
                ]),
            })

            await store.loadLastCheck()

            expect(store.lastResultFor('sec-hardcoded-key')).toEqual({
                status: 'green',
                summary: '3 个文件，命中 0 处',
            })
            expect(store.lastCheckAt).toBe('2026-12-19T09:00:00.000Z')
        })

        it('复检带 error：视为没判成，不回退显示 first 的颜色', async () => {
            mockedReadProject.mockReturnValue('D:\\code\\a')
            mockedReadChecks.mockResolvedValueOnce({
                first: makeRecord('first', [
                    makeResult('sec-hardcoded-key', 'green', { detail: '3 个文件，命中 0 处' }),
                ]),
                final: makeRecord('final', [], { error: '书不存在' }),
            })

            const ok = await store.loadLastCheck()

            expect(ok).toBe(false)
            expect(store.lastResultFor('sec-hardcoded-key')).toBeNull()
            expect(store.lastCheckError).toBe('书不存在')
        })

        it('换项目立即清空旧项目结果', async () => {
            mockedReadProject.mockReturnValue('D:\\code\\a')
            mockedReadChecks.mockResolvedValueOnce({
                first: makeRecord('first', [
                    makeResult('sec-hardcoded-key', 'red', { detail: '命中 1 处' }),
                ]),
                final: null,
            })
            await store.loadLastCheck()
            expect(store.lastResultFor('sec-hardcoded-key')).not.toBeNull()

            mockedReadProject.mockReturnValue('D:\\code\\b')
            mockedReadChecks.mockResolvedValueOnce({ first: null, final: null })
            await store.loadLastCheck()

            expect(store.lastResultFor('sec-hardcoded-key')).toBeNull()
            expect(store.lastCheckProject).toBe('D:\\code\\b')
        })

        it('先发出的读取回来得晚：不覆盖后选项目的空结果', async () => {
            let releaseFirst!: (pair: CheckPair) => void
            mockedReadChecks
                .mockImplementationOnce(
                    () => new Promise<CheckPair>((resolve) => { releaseFirst = resolve }),
                )
                .mockResolvedValueOnce({ first: null, final: null })

            mockedReadProject.mockReturnValue('D:\\code\\a')
            const firstLoad = store.loadLastCheck()

            mockedReadProject.mockReturnValue('D:\\code\\b')
            await store.loadLastCheck()

            releaseFirst({
                first: makeRecord('first', [
                    makeResult('sec-hardcoded-key', 'red', { detail: '命中 1 处' }),
                ]),
                final: null,
            })
            await firstLoad

            expect(store.lastCheckProject).toBe('D:\\code\\b')
            expect(store.lastResultFor('sec-hardcoded-key')).toBeNull()
        })

        it('网页演示模式保留 mock 展示结果，不调用桌面桥', async () => {
            vi.resetModules()
            vi.stubEnv('VITE_USE_MOCK', '1')
            try {
                setActivePinia(createPinia())
                const { useBookStore: useDemoBookStore } = await import('./book')
                const demoStore = useDemoBookStore()

                const ok = await demoStore.loadLastCheck()

                expect(ok).toBe(true)
                expect(mockedReadChecks).not.toHaveBeenCalled()
                expect(demoStore.lastCheckProject).toBe('演示项目（网页展示）')
                expect(demoStore.lastResultFor('sec-hardcoded-key')).toEqual({
                    status: 'red',
                    summary: '命中 1 处',
                    location: 'src/config.ts:12',
                })
            } finally {
                vi.unstubAllEnvs()
                vi.resetModules()
            }
        })
    })

    function makeReportItem(
        pageId: string,
        status: ReportItem['status'],
        overrides: Partial<ReportItem> = {},
    ): ReportItem {
        return {
            pageId,
            status,
            strength: 'medium',
            symptom: '',
            whyItMatters: '',
            trust: '',
            manualCheck: '',
            challengeForHuman: '',
            ...overrides,
        }
    }

    function makeReport(
        generatedAt: string,
        items: ReportItem[],
        overrides: Partial<Report> = {},
    ): Report {
        return {
            runId: `run-${generatedAt}`,
            title: '这次被拦下的东西',
            generatedAt,
            source: 'D:\\code\\a',
            summary: {
                total: items.length,
                red: items.filter((i) => i.status === 'red').length,
                yellow: items.filter((i) => i.status === 'yellow').length,
                green: items.filter((i) => i.status === 'green').length,
            },
            items,
            ...overrides,
        }
    }

    it('只有体检页报告：没有 .grill 也能显示结果', async () => {
        mockedReadProject.mockReturnValue('D:\\code\\a')
        mockedReadChecks.mockResolvedValueOnce({ first: null, final: null })
        mockedLatestReport.mockResolvedValueOnce(
            makeReport('2026-12-19T10:00:00.000Z', [
                makeReportItem('sec-hardcoded-key', 'red', {
                    symptom: '问题：密钥写死',
                    detail: '41 个文件，命中 1 处  例: src/config.ts:12',
                }),
                makeReportItem('sec-eval-usage', 'green', {
                    detail: '3 个文件，命中 0 处',
                }),
            ]),
        )

        const ok = await store.loadLastCheck()

        expect(ok).toBe(true)
        expect(store.lastResultFor('sec-hardcoded-key')).toEqual({
            status: 'red',
            summary: '41 个文件，命中 1 处',
            location: 'src/config.ts:12',
        })
        expect(store.lastResultFor('sec-eval-usage')).toEqual({
            status: 'green',
            summary: '3 个文件，命中 0 处',
        })
        expect(store.lastCheckAt).toBe('2026-12-19T10:00:00.000Z')
        expect(store.lastCheckError).toBeNull()
    })

    it('两份都有：体检页报告较新时用报告', async () => {
        mockedReadProject.mockReturnValue('D:\\code\\a')
        mockedReadChecks.mockResolvedValueOnce({
            first: makeRecord('first', [
                makeResult('sec-hardcoded-key', 'red', { detail: '命中 1 处' }),
            ]),
            final: null,
        })
        mockedLatestReport.mockResolvedValueOnce(
            makeReport('2026-12-19T10:00:00.000Z', [
                makeReportItem('sec-hardcoded-key', 'green', {
                    detail: '3 个文件，命中 0 处',
                }),
            ]),
        )

        await store.loadLastCheck()

        expect(store.lastResultFor('sec-hardcoded-key')).toEqual({
            status: 'green',
            summary: '3 个文件，命中 0 处',
        })
        expect(store.lastCheckAt).toBe('2026-12-19T10:00:00.000Z')
    })

    it('两份都有：.grill 记录较新时用 .grill', async () => {
        mockedReadProject.mockReturnValue('D:\\code\\a')
        mockedReadChecks.mockResolvedValueOnce({
            first: makeRecord(
                'first',
                [makeResult('sec-hardcoded-key', 'red', { detail: '命中 1 处' })],
                { checkedAt: '2026-12-19T11:00:00.000Z' },
            ),
            final: null,
        })
        mockedLatestReport.mockResolvedValueOnce(
            makeReport('2026-12-19T10:00:00.000Z', [
                makeReportItem('sec-hardcoded-key', 'green', {
                    detail: '3 个文件，命中 0 处',
                }),
            ]),
        )

        await store.loadLastCheck()

        expect(store.lastResultFor('sec-hardcoded-key')).toEqual({
            status: 'red',
            summary: '命中 1 处',
        })
        expect(store.lastCheckAt).toBe('2026-12-19T11:00:00.000Z')
    })

    it('体检页接口失败但 .grill 有记录：仍然用 .grill', async () => {
        mockedReadProject.mockReturnValue('D:\\code\\a')
        mockedReadChecks.mockResolvedValueOnce({
            first: makeRecord('first', [
                makeResult('sec-hardcoded-key', 'red', { detail: '命中 1 处' }),
            ]),
            final: null,
        })
        mockedLatestReport.mockRejectedValueOnce(new Error('接口超时'))

        const ok = await store.loadLastCheck()

        expect(ok).toBe(true)
        expect(store.lastResultFor('sec-hardcoded-key')).toEqual({
            status: 'red',
            summary: '命中 1 处',
        })
        expect(store.lastCheckError).toBeNull()
    })

    it('体检页接口失败且没有 .grill：显示错误而不是还没查过', async () => {
        mockedReadProject.mockReturnValue('D:\\code\\a')
        mockedReadChecks.mockResolvedValueOnce({ first: null, final: null })
        mockedLatestReport.mockRejectedValueOnce(new Error('接口超时'))

        const ok = await store.loadLastCheck()

        expect(ok).toBe(false)
        expect(store.lastResultFor('sec-hardcoded-key')).toBeNull()
        expect(store.lastCheckError).toBe('接口超时')
    })


})
