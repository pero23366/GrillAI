/* =========================================================
   质疑之书 · 状态仓库
   判据启用 / Hook 选择来自桌面 server 配置；
   工具状态来自 /api/doctor 真实检测；
   体检结果、提醒仍为演示状态。
   ========================================================= */


import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
    BOOK_PAGES,
    INITIAL_REMINDERS,
    INITIAL_TOOLS,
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
} from '@/types/book'
import { fetchDoctor } from '@/api/doctor'

/** 今天，格式 YYYY-MM-DD，按本地时区 */
function today(): string {
    const d = new Date()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    return `${d.getFullYear()}-${mm}-${dd}`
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


    /* ---------- 个性化提醒 ---------- */

    const reminders = ref<BookReminder[]>(
        INITIAL_REMINDERS.map((item) => ({ ...item })),
    )

    const selectedReminderId = ref<string | null>(reminders.value[0]?.id ?? null)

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

    let reminderSeq = reminders.value.length

    function nextReminderId(): string {
        reminderSeq += 1
        return `r${reminderSeq}`
    }

    /** 手动新增提醒；标题和正文都去了空白，空内容不接收 */
    function addReminder(title: string, body: string): BookReminder | null {
        const cleanTitle = title.trim()
        const cleanBody = body.trim()
        if (!cleanTitle || !cleanBody) return null

        const reminder: BookReminder = {
            id: nextReminderId(),
            title: cleanTitle,
            body: cleanBody,
            enabled: true,
            source: 'manual',
            updatedAt: today(),
        }
        reminders.value.push(reminder)
        selectedReminderId.value = reminder.id
        return reminder
    }

    /**
     * 从判据页“存为我的提醒”：
     * 已存在同源提醒就选中它；不存在就新增并选中。
     * 注意：这里只写进人的信道，不进 Agent 拦截理由。
     */
    function saveCriterionAsReminder(pageId: string): BookReminder | null {
        const page = findPage(pageId)
        if (!page) return null

        const existing = reminders.value.find(
            (item) => item.source === 'criterion' && item.pageId === pageId,
        )
        if (existing) {
            selectedReminderId.value = existing.id
            return existing
        }

        const reminder: BookReminder = {
            id: nextReminderId(),
            title: page.title,
            body: page.whyItMatters,
            enabled: true,
            source: 'criterion',
            pageId,
            updatedAt: today(),
        }
        reminders.value.push(reminder)
        selectedReminderId.value = reminder.id
        return reminder
    }

    function toggleReminder(id: string) {
        const reminder = reminders.value.find((item) => item.id === id)
        if (!reminder) return
        reminder.enabled = !reminder.enabled
    }

    /** 移除提醒；如果删的是当前选中项，选相邻项，列表为空则清空选中 */
    function removeReminder(id: string) {
        const index = reminders.value.findIndex((item) => item.id === id)
        if (index < 0) return

        reminders.value.splice(index, 1)

        if (selectedReminderId.value === id) {
            const next =
                reminders.value[index] ?? reminders.value[index - 1] ?? null
            selectedReminderId.value = next?.id ?? null
        }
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

    }
})