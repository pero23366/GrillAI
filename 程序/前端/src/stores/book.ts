/* =========================================================
   质疑之书 · 状态仓库（当前全部为内存状态）
   刷新页面会恢复初始演示数据。
   ========================================================= */

import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
    BOOK_PAGES,
    INITIAL_ENABLED_IDS,
    INITIAL_HOOK_IDS,
    INITIAL_REMINDERS,
    INITIAL_TOOLS,
} from '@/mock/book/book'
import type {
    BookPage,
    BookReminder,
    BookToolId,
    BookToolState,
} from '@/types/book'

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

    /* ---------- 判据开关 ---------- */

    const enabledPageIds = ref<Set<string>>(new Set(INITIAL_ENABLED_IDS))

    const enabledPages = computed(() =>
        pages.filter((page) => enabledPageIds.value.has(page.id)),
    )

    function isCriterionEnabled(id: string): boolean {
        return enabledPageIds.value.has(id)
    }

    /**
     * 切换判据启用。
     * 关闭时不动 Hook 选择：重新启用后恢复原来的勾选；
     * 判据本身不删除，只是不再进入任何检查。
     */
    function toggleCriterion(id: string) {
        if (!findPage(id)) return
        const next = new Set(enabledPageIds.value)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        enabledPageIds.value = next
    }

    /* ---------- Hook 开关 ---------- */

    /** 用户在 HOOK 章勾选的名单（含尚未保存的草稿） */
    const hookPageIds = ref<Set<string>>(new Set(INITIAL_HOOK_IDS))

    /** 上次点“确定”保存的名单，只用来判断是否有未保存改动 */
    const savedHookPageIds = ref<Set<string>>(new Set(INITIAL_HOOK_IDS))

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

    function saveHook() {
        savedHookPageIds.value = new Set(hookPageIds.value)
    }

      /* ---------- 依赖工具 ---------- */

    const tools = ref<BookToolState[]>(
        INITIAL_TOOLS.map((tool) => ({ ...tool })),
    )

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

    /** 需要的工具里还没装的 */
    const missingTools = computed(() =>
        neededTools.value.filter((tool) => !tool.installed),
    )

    /** 某条判据自己需要的工具里，哪些还没装 */
    function missingToolsForPage(pageId: string): BookToolId[] {
        const page = findPage(pageId)
        if (!page) return []
        return page.tools.filter((id) => {
            const tool = findTool(id)
            return !tool || !tool.installed
        })
    }

    /** 更新某项工具的安装状态，依赖章真实检测接通后也走这里 */
    function setToolInstalled(
        id: BookToolId,
        installed: boolean,
        version?: string,
    ) {
        const tool = findTool(id)
        if (!tool) return
        tool.installed = installed
        tool.version = installed ? (version ?? '已检测到') : null
    }

    /** 演示用“重新检测”：把当前缺失的工具标成已装好 */
    function simulateRecheck() {
        for (const tool of missingTools.value) {
            setToolInstalled(tool.id, true)
        }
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
        findTool,
        toolNeedCount,
        neededTools,
        missingTools,
        missingToolsForPage,
        setToolInstalled,
        simulateRecheck,

        // 提醒
        reminders,
        selectedReminderId,
        selectedReminder,
        selectReminder,
        addReminder,
        saveCriterionAsReminder,
        toggleReminder,
        removeReminder,
    }
})