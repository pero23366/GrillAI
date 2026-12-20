/* =========================================================
   质疑之书 · 状态仓库
   判据启用 / Hook 选择来自桌面 server 配置；
   工具状态来自 /api/doctor 真实检测；
      上次报告来自真实记录，提醒来自 /api/book/reminders（网页演示走 mock）。
   ========================================================= */


import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
    BOOK_PAGES,
} from '@/mock/book/book'
import {
    fetchBookConfig,
    saveBookCriteria,
    saveBookHook,
} from '@/api/book'
import type {
    BookPage,
    BookReminder,
    BookToolId,
    BookToolState,
    BookLastResult
} from '@/types/book'
import { fetchDoctor } from '@/api/doctor'
import { readChecks } from '@/api/checks'
import { readProject } from '@/utils/projectPath'
import type { CheckResult } from '@/components/work/report/fromCheck'
import { fetchLatestReportFor } from '@/api/report'
import type { ReportItem } from '@/types/report'
import {
    fetchBookReminders,
    saveBookReminders,
} from '@/api/reminders'

// 网页演示（VITE_USE_MOCK=1）没有桌面桥：书页用 mock 里的演示体检结果；
// 桌面真实模式只读项目 .grill 记录。
const USE_MOCK = import.meta.env.VITE_USE_MOCK === '1'


/** 今天，格式 YYYY-MM-DD，按本地时区 */
function today(): string {
    const d = new Date()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    return `${d.getFullYear()}-${mm}-${dd}`
}

type LastCheckValue = NonNullable<BookLastResult>

/** 把 check.mjs 的一条结果整理成书页要展示的“上次体检” */
function toLastResult(item: CheckResult): LastCheckValue {
    const detail = (item.detail ?? '').trim()
    const hit = item.hits?.[0]

    // 红色明细末尾可能带「  例: src/a.js:3」，拆出来，避免 summary 和 location 重复
    const match = detail.match(/^(.*?)\s*例:\s*(\S+:\d+)\s*$/)
    const summary =
        (match ? match[1] : detail).trim() ||
        (item.status === 'green' ? '通过' : '无详情')
    const location = hit ? `${hit.file}:${hit.line}` : match?.[2]

    return location
        ? { status: item.status, summary, location }
        : { status: item.status, summary }
}

/** 体检页报告的一条结果 → 书页展示结构 */

//单条报告 → 书页展示结构
function toReportLastResult(item: ReportItem): LastCheckValue {
    const raw = (item.detail || item.symptom || '')
        .trim()
        .replace(/^问题[：:]\s*/, '')
    //尝试提取
    const match = raw.match(/^(.*?)\s*例:\s*(\S+:\d+)\s*$/)
    //兜底摘要
    const summary =
        (match ? match[1] : raw).trim() ||
        (item.status === 'green' ? '通过' : '无详情')
    const location = match?.[2]
    //返回结构
    return location
        ? { status: item.status, summary, location }
        : { status: item.status, summary }
}

//把“一个数组”，变成“按 pageId 可以直接查的对象”
function mapLastResults<T extends { pageId: string }>(
    items: readonly T[],
    convert: (item: T) => LastCheckValue,
): Record<string, LastCheckValue> {
    const next: Record<string, LastCheckValue> = {}
    for (const item of items) {
        if (!item?.pageId) continue
        next[item.pageId] = convert(item)
    }
    return next
}
//安全解析时间
function timeOf(iso: string | null | undefined): number {
    if (!iso) return 0
    const t = Date.parse(iso)
    return Number.isNaN(t) ? 0 : t
}


export const useBookStore = defineStore('book', () => {
    /* ---------- 书页（只读数据源） ---------- */

    const pages = BOOK_PAGES

    function findPage(id: string): BookPage | undefined {
        return pages.find((page) => page.id === id)
    }

    /* ---------- 配置加载状态 ---------- */

    const configReady = ref(false)
    const configLoading = ref(false)
    const configError = ref<string | null>(null)
    const configWarning = ref<string | null>(null)
    const criterionSaving = ref(false)
    const hookSaving = ref(false)

    function errorMessage(error: unknown): string {
        return error instanceof Error && error.message
            ? error.message
            : '请求失败，请重试'
    }

    /* ---------- 判据开关 ---------- */

    const enabledPageIds = ref<Set<string>>(new Set())

    const enabledPages = computed(() =>
        pages.filter((page) => enabledPageIds.value.has(page.id)),
    )

    function isCriterionEnabled(id: string): boolean {
        return enabledPageIds.value.has(id)
    }

    /** 启动或重试时从后端读取配置 */
    async function loadConfig(): Promise<boolean> {
        if (configLoading.value) return false
        configLoading.value = true
        configError.value = null

        try {
            const loaded = await fetchBookConfig()
            enabledPageIds.value = new Set(loaded.config.enabledCriterionIds)
            hookPageIds.value = new Set(loaded.config.hookCriterionIds)
            savedHookPageIds.value = new Set(loaded.config.hookCriterionIds)
            configWarning.value = loaded.warning
            configReady.value = true
            return true
        } catch (error) {
            enabledPageIds.value = new Set()
            hookPageIds.value = new Set()
            savedHookPageIds.value = new Set()
            configWarning.value = null
            configReady.value = false
            configError.value = errorMessage(error)
            return false
        } finally {
            configLoading.value = false
        }
    }

    /**
        * 切换判据启用。
        * 先反映到界面，立即 PUT 保存；失败回滚到请求前状态。
        */
    async function toggleCriterion(id: string): Promise<boolean> {
        if (!configReady.value || criterionSaving.value || !findPage(id)) {
            return false
        }

        //原子读写
        const previous = enabledPageIds.value
        const next = new Set(previous)
        if (next.has(id)) next.delete(id)
        else next.add(id)

        enabledPageIds.value = next
        criterionSaving.value = true
        configError.value = null

        try {
            const saved = await saveBookCriteria([...next])
            enabledPageIds.value = new Set(saved.enabledCriterionIds)
            // 只更新已保存的 Hook；保留用户尚未点确定的 Hook 草稿
            savedHookPageIds.value = new Set(saved.hookCriterionIds)
            configWarning.value = null
            return true
        } catch (error) {
            enabledPageIds.value = previous
            configError.value = errorMessage(error)
            return false
        } finally {
            criterionSaving.value = false
        }
    }

    /* ---------- Hook 开关 ---------- */

    /** 用户在 HOOK 章勾选的名单（含尚未保存的草稿） */
    const hookPageIds = ref<Set<string>>(new Set())

    /** 上次点“确定”保存的名单，只用来判断是否有未保存改动 */
    const savedHookPageIds = ref<Set<string>>(new Set())

    function isHookEnabled(id: string): boolean {
        return hookPageIds.value.has(id)
    }

    /** 只有启用的判据才能改 Hook；已关判据的 Hook 选择原样保留 */
    function toggleHook(id: string) {
        if (!enabledPageIds.value.has(id)) return
        const next = new Set(hookPageIds.value)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        hookPageIds.value = next
    }

    /** 真正参与收工自动检查的判据：判据启用 ∩ Hook 选择 */
    const hookPages = computed(() =>
        pages.filter(
            (page) =>
                enabledPageIds.value.has(page.id) && hookPageIds.value.has(page.id),
        ),
    )

    /** HOOK 章左边可操作的名单：只列启用的判据 */
    const hookCandidatePages = computed(() => enabledPages.value)

    /** 已关闭的判据，用于 HOOK 章提示“另有 N 条已关，不在这张名单里” */
    const disabledPages = computed(() =>
        pages.filter((page) => !enabledPageIds.value.has(page.id)),
    )

    const isHookDirty = computed(() => {
        const draft = hookPageIds.value
        const saved = savedHookPageIds.value
        if (draft.size !== saved.size) return true
        for (const id of draft) {
            if (!saved.has(id)) return true
        }
        return false
    })

    /**
        * 只有点“确定”才保存 Hook 草稿。
        * 失败时保留草稿与未保存状态，方便重试。
        */


    async function saveHook(): Promise<boolean> {
        if (!configReady.value || hookSaving.value) return false

        hookSaving.value = true
        configError.value = null


        try {
            const saved = await saveBookHook([...hookPageIds.value])
            enabledPageIds.value = new Set(saved.enabledCriterionIds)
            hookPageIds.value = new Set(saved.hookCriterionIds)
            savedHookPageIds.value = new Set(saved.hookCriterionIds)
            configWarning.value = null
            return true
        } catch (error) {
            configError.value = errorMessage(error)
            return false
        } finally {
            hookSaving.value = false
        }
    }

    /* ---------- 依赖工具（来自 /api/doctor 真实检测） ---------- */

    /** 书里只关心这三样；顺序固定为 Node → Git → npm */
    const BOOK_TOOL_META: readonly { id: BookToolId; label: string }[] = [
        { id: 'node', label: 'Node.js' },
        { id: 'git', label: 'Git' },
        { id: 'npm', label: 'npm' },
    ]

    /** 初始只是三条未检测的壳记录，不代表「未安装」 */
    const tools = ref<BookToolState[]>(
        BOOK_TOOL_META.map((item) => ({
            ...item,
            installed: false,
            version: null,
        })),
    )

    /** 是否至少成功检测过一次 */
    const toolsReady = ref(false)
    const toolsLoading = ref(false)
    const toolsError = ref<string | null>(null)

    function findTool(id: BookToolId): BookToolState | undefined {
        return tools.value.find((tool) => tool.id === id)
    }

    /** 某种工具被多少条启用的判据需要；Node 由所有启用判据共用 */
    function toolNeedCount(id: BookToolId): number {
        if (id === 'node') return enabledPages.value.length
        return enabledPages.value.filter((page) => page.tools.includes(id)).length
    }

    /** 当前启用判据真正需要的工具，保持 Node → Git → npm 的顺序 */
    const neededTools = computed(() =>
        tools.value.filter((tool) => toolNeedCount(tool.id) > 0),
    )

    /** 需要的工具里还没装的；尚未检测出结果时不把未知当成缺失 */
    const missingTools = computed(() =>
        toolsReady.value
            ? neededTools.value.filter((tool) => !tool.installed)
            : [],
    )

    /** 某条判据自己需要的工具里，哪些确实还没装 */
    function missingToolsForPage(pageId: string): BookToolId[] {
        if (!toolsReady.value) return []
        const page = findPage(pageId)
        if (!page) return []
        return page.tools.filter((id) => {
            const tool = findTool(id)
            return tool ? !tool.installed : false
        })
    }

    /**
     * 读取真实工具状态。
     * 失败时记录错误，不把「没查到」说成已安装或缺失；
     * 若之前成功过，保留上次结果但页面仍可显示本次错误。
     */
    async function loadTools(): Promise<boolean> {
        if (toolsLoading.value) return false
        toolsLoading.value = true
        toolsError.value = null

        try {
            const doctor = await fetchDoctor()
            const byId = new Map(doctor.deps.map((dep) => [dep.id, dep]))

            tools.value = BOOK_TOOL_META.map((item) => {
                const dep = byId.get(item.id)
                const installed = dep?.installed === true
                return {
                    ...item,
                    installed,
                    version: installed ? (dep?.version || null) : null,
                }
            })
            toolsReady.value = true
            return true
        } catch (error) {
            toolsError.value =
                error instanceof Error && error.message
                    ? error.message
                    : '工具检测失败'
            return false
        } finally {
            toolsLoading.value = false
        }
    }

    /** 「重新检测」与首次检测走同一条真实接口 */
    async function recheckTools(): Promise<boolean> {
        return loadTools()
    }

    /* ---------- 上次体检（读取当前项目的 .grill 真实记录） ---------- */

    const lastResults = ref<Record<string, LastCheckValue>>({})
    const lastCheckProject = ref('')
    const lastCheckAt = ref<string | null>(null)
    const lastCheckLoading = ref(false)
    const lastCheckError = ref<string | null>(null)
    let lastCheckRequest = 0

    /** 这条判据上次真实体检的结果；没查过或这份记录里没有它时为 null */
    function lastResultFor(pageId: string): BookLastResult {
        return lastResults.value[pageId] ?? null
    }
    /**
     * 读取当前项目的上次体检记录，与 05 页读同一批文件。
     * 网页演示（VITE_USE_MOCK=1）用 mock 书页的演示结果，不走桌面桥；
     * 桌面真实模式优先复检 final，没有再取 first；没项目/没记录/没跑成时清空，
     * 不能沿用旧项目的结果，更不能拿演示值充数。
     */

    async function loadLastCheck(): Promise<boolean> {

        // 网页演示：没有桌面桥，保留 mock 里的演示体检结果
        if (USE_MOCK) {
            const demo: Record<string, LastCheckValue> = {}
            for (const page of pages) {
                if (page.lastResult) demo[page.id] = page.lastResult
            }
            lastResults.value = demo
            // 让页面 title 直接说明这是网页展示数据，不冒充真实项目
            lastCheckProject.value = '演示项目（网页展示）'
            lastCheckAt.value = null
            lastCheckError.value = null
            lastCheckLoading.value = false
            return true
        }
        const requestId = ++lastCheckRequest
        const project = readProject().trim()

        // 换了项目：旧结果立即作废，不等异步返回
        if (lastCheckProject.value && lastCheckProject.value !== project) {
            lastResults.value = {}
            lastCheckAt.value = null
        }
        lastCheckProject.value = project

        if (!project) {
            lastResults.value = {}
            lastCheckAt.value = null
            lastCheckError.value = null
            lastCheckLoading.value = false
            return true
        }

        lastCheckLoading.value = true
        lastCheckError.value = null

        try {
            // 两个真实来源并行：诘作的 .grill 记录 + 体检页生成的报告
            const [pair, reportOutcome] = await Promise.all([
                readChecks(project),
                fetchLatestReportFor(project).then(
                    (report) => ({ ok: true as const, report }),
                    (error: unknown) => ({ ok: false as const, error }),
                ),
            ])
            if (requestId !== lastCheckRequest) return false

            const record = pair.final ?? pair.first
            const grillResults = Array.isArray(record?.results) ? record.results : []
            const grillOk = !!record && !record.error && grillResults.length > 0

            const report = reportOutcome.ok ? reportOutcome.report : null
            const reportItems =
                report && Array.isArray(report.items) ? report.items : []
            const reportOk = !!report && reportItems.length > 0

            // 两份都有：取时间较新的那一份
            if (
                reportOk &&
                report &&
                (!grillOk || timeOf(report.generatedAt) > timeOf(record?.checkedAt))
            ) {
                lastResults.value = mapLastResults(reportItems, toReportLastResult)
                lastCheckAt.value = report.generatedAt || null
                lastCheckError.value = null
                return true
            }

            if (grillOk && record) {
                lastResults.value = mapLastResults(grillResults, toLastResult)
                lastCheckAt.value = record.checkedAt || null
                lastCheckError.value = null
                return true
            }


            // 两份都没有可用结果：显示空态或错误，不沿用旧项目的颜色


            // 都没有可用结果：显示空态或错误，不沿用旧项目的颜色
            lastResults.value = {}
            lastCheckAt.value = record?.checkedAt ?? null
            const reportError = reportOutcome.ok
                ? null
                : reportOutcome.error instanceof Error && reportOutcome.error.message
                    ? reportOutcome.error.message
                    : '读取体检页结果失败'
            lastCheckError.value = record?.error ?? reportError
            return !lastCheckError.value
        } catch (error) {
            if (requestId !== lastCheckRequest) return false
            lastResults.value = {}
            lastCheckAt.value = null
            lastCheckError.value =
                error instanceof Error && error.message
                    ? error.message
                    : '读取上次体检失败'
            return false
        } finally {
            if (requestId === lastCheckRequest) lastCheckLoading.value = false
        }
    }


    /* ---------- 个性化提醒 ---------- */

    const reminders = ref<BookReminder[]>([])
    const remindersReady = ref(false)
    const remindersLoading = ref(false)
    const remindersError = ref<string | null>(null)
    const remindersWarning = ref<string | null>(null)
    const reminderSaving = ref(false)

    const selectedReminderId = ref<string | null>(null)

    /** 提醒被删除后，选中项自动落到当前第一条 */
    const selectedReminder = computed<BookReminder | null>(() => {
        return (
            reminders.value.find((item) => item.id === selectedReminderId.value) ??
            reminders.value[0] ??
            null
        )
    })

    function selectReminder(id: string) {
        if (!reminders.value.some((item) => item.id === id)) return
        selectedReminderId.value = id
    }

    let reminderSeq = 0

    function nextReminderId(): string {
        reminderSeq += 1
        return `r-${Date.now().toString(36)}-${reminderSeq}`
    }

    /** 读取提醒；真实模式和网页演示模式统一走 api/reminders */
    async function loadReminders(): Promise<boolean> {
        if (remindersLoading.value) return false

        remindersLoading.value = true
        remindersError.value = null

        try {
            const loaded = await fetchBookReminders()
            reminders.value = loaded.config.reminders
            remindersWarning.value = loaded.warning
            remindersReady.value = true

            if (
                !reminders.value.some(
                    (item) => item.id === selectedReminderId.value,
                )
            ) {
                selectedReminderId.value = reminders.value[0]?.id ?? null
            }
            return true
        } catch (error) {
            reminders.value = []
            selectedReminderId.value = null
            remindersReady.value = false
            remindersWarning.value = null
            remindersError.value = errorMessage(error)
            return false
        } finally {
            remindersLoading.value = false
        }
    }

    /**
     * 整表保存的公共流程：
     * 先改界面，再保存；成功采用后端返回结果，失败回滚列表和选中项。
     */
    async function persistReminders(
        next: BookReminder[],
        nextSelectedId?: string | null,
    ): Promise<boolean> {
        if (!remindersReady.value || reminderSaving.value) return false

        const previous = reminders.value
        const previousSelected = selectedReminderId.value

        reminders.value = next
        if (nextSelectedId !== undefined) {
            selectedReminderId.value = nextSelectedId
        }

        reminderSaving.value = true
        remindersError.value = null
        try {
            const saved = await saveBookReminders(next)
            reminders.value = saved.config.reminders
            remindersWarning.value = saved.warning

            if (
                !reminders.value.some(
                    (item) => item.id === selectedReminderId.value,
                )
            ) {
                selectedReminderId.value = reminders.value[0]?.id ?? null
            }
            return true
        } catch (error) {
            reminders.value = previous
            selectedReminderId.value = previousSelected
            remindersError.value = errorMessage(error)
            return false
        } finally {
            reminderSaving.value = false
        }
    }

    /** 手动新增提醒；标题和正文都去了空白，空内容不接收 */
    async function addReminder(title: string, body: string): Promise<BookReminder | null> {
        const cleanTitle = title.trim()
        const cleanBody = body.trim()
        if (!cleanTitle || !cleanBody) return null
        if (!remindersReady.value || reminderSaving.value) return null

        const reminder: BookReminder = {
            id: nextReminderId(),
            title: cleanTitle,
            body: cleanBody,
            enabled: true,
            source: 'manual',
            updatedAt: today(),
        }
        const ok = await persistReminders(
            [...reminders.value, reminder],
            reminder.id,
        )
        if (!ok) return null

        return reminder
    }

    /**
     * 从判据页“存为我的提醒”：
     * 已存在同源提醒就选中它；不存在就新增并选中。
     * 注意：这里只写进人的信道，不进 Agent 拦截理由。
     */
    async function saveCriterionAsReminder(pageId: string): Promise<BookReminder | null> {
        const page = findPage(pageId)
        if (!page) return null

        const existing = reminders.value.find(
            (item) => item.source === 'criterion' && item.pageId === pageId,
        )
        if (existing) {
            selectedReminderId.value = existing.id
            return existing
        }

        if (!remindersReady.value || reminderSaving.value) return null

        const reminder: BookReminder = {
            id: nextReminderId(),
            title: page.title,
            body: page.whyItMatters,
            enabled: true,
            source: 'criterion',
            pageId,
            updatedAt: today(),
        }
        const ok = await persistReminders(
            [...reminders.value, reminder],
            reminder.id,
        )
        if (!ok) return null

        return reminder
    }

    async function toggleReminder(id: string): Promise<boolean> {
        if (!remindersReady.value || reminderSaving.value) return false

        const target = reminders.value.find((item) => item.id === id)
        if (!target) return false

        const next = reminders.value.map((item) =>
            item.id === id
                ? { ...item, enabled: !item.enabled, updatedAt: today() }
                : item,
        )
        return persistReminders(next)
    }

    /** 移除提醒；如果删的是当前选中项，选相邻项，列表为空则清空选中 */
    async function removeReminder(id: string): Promise<boolean> {
        if (!remindersReady.value || reminderSaving.value) return false

        const index = reminders.value.findIndex((item) => item.id === id)
        if (index < 0) return false

        const next = reminders.value.filter((item) => item.id !== id)

        let nextSelected: string | null | undefined
        if (selectedReminderId.value === id) {
            const adjacent = next[index] ?? next[index - 1] ?? null
            nextSelected = adjacent?.id ?? null
        }

        return persistReminders(next, nextSelected)
    }


    return {
        // 书页
        pages,
        findPage,

        // 判据层
        enabledPageIds,
        enabledPages,
        isCriterionEnabled,
        toggleCriterion,

        // Hook 层
        hookPageIds,
        savedHookPageIds,
        hookPages,
        hookCandidatePages,
        disabledPages,
        isHookEnabled,
        toggleHook,
        isHookDirty,
        saveHook,

        // 工具
        tools,
        toolsReady,
        toolsLoading,
        toolsError,
        findTool,
        toolNeedCount,
        neededTools,
        missingTools,
        missingToolsForPage,
        loadTools,
        recheckTools,

        // 提醒
        reminders,
        selectedReminderId,
        selectedReminder,
        selectReminder,
        addReminder,
        saveCriterionAsReminder,
        toggleReminder,
        removeReminder,

        // 配置加载
        configReady,
        configLoading,
        configError,
        configWarning,
        criterionSaving,
        hookSaving,
        loadConfig,

        // 上次体检
        lastResults,
        lastCheckProject,
        lastCheckAt,
        lastCheckLoading,
        lastCheckError,
        lastResultFor,
        loadLastCheck,

        // 提醒
        remindersReady,
        remindersLoading,
        remindersError,
        remindersWarning,
        reminderSaving,
        loadReminders,


    }
})