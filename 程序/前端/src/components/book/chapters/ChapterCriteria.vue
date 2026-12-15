<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useBookStore } from '@/stores/book'
import { copyText } from '@/utils/clipboard'
import { INSTALL } from '@/utils/installCommands'
import BookSheet from '../shell/BookSheet.vue'
import type {
    BookChapterKey,
    BookLastResult,
    BookStrength,
    BookTierFilter,
} from '@/types/book'

const emit = defineEmits<{
    navigate: [key: BookChapterKey]
}>()

const book = useBookStore()

/* ---------- 左页：筛选与选中 ---------- */

const keyword = ref('')
const tierFilter = ref<BookTierFilter>('all')
const selectedPageId = ref<string>(book.pages[0]?.id ?? '')

const STRENGTH_LABEL: Record<BookStrength, string> = {
    strong: '一档 · 不可挽回',
    medium: '二档 · 能补但代价大',
    weak: '三档 · 改一下就好',
}

const STRENGTH_SHORT: Record<BookStrength, string> = {
    strong: '一档',
    medium: '二档',
    weak: '三档',
}

const FILTERS: readonly { key: BookTierFilter; label: string }[] = [
    { key: 'all', label: '全部' },
    { key: 'strong', label: '一档' },
    { key: 'medium', label: '二档' },
    { key: 'weak', label: '三档' },
]

const visiblePages = computed(() => {
    const kw = keyword.value.trim().toLowerCase()
    return book.pages.filter((page) => {
        if (tierFilter.value !== 'all' && page.strength !== tierFilter.value) {
            return false
        }
        if (!kw) return true
        const haystack = [
            page.title,
            page.symptom,
            page.id,
            page.mark,
            page.strength,
            STRENGTH_LABEL[page.strength],
            STRENGTH_SHORT[page.strength],
        ]
            .join(' ')
            .toLowerCase()
        return haystack.includes(kw)
    })
})

//判断当前是否处于筛选状态
function isFiltered(): boolean {
    return tierFilter.value !== 'all' || keyword.value.trim() !== ''
}
//一键清空筛选
function resetFilters() {
    keyword.value = ''
    tierFilter.value = 'all'
}
//切换当前选中的书页
function selectPage(id: string) {
    selectedPageId.value = id
}

/* ---------- 右页：当前判据 ---------- */

const selectedPage = computed(
    () => book.findPage(selectedPageId.value) ?? book.pages[0] ?? null,
)
const selectedEnabled = computed(() =>
    selectedPage.value ? book.isCriterionEnabled(selectedPage.value.id) : false,
)

/** 界面上第二个开关的生效状态：判据没开时，即使 Hook 草稿里选了也显示关 */
const selectedHookEffective = computed(() => {
    if (!selectedPage.value) return false
    return (
        selectedEnabled.value && book.isHookEnabled(selectedPage.value.id)
    )
})

const selectedReminderExists = computed(() => {
    if (!selectedPage.value) return false
    return book.reminders.some(
        (item) =>
            item.source === 'criterion' &&
            item.pageId === selectedPage.value?.id,
    )
})

const rightHead = computed(
    () => `书页 · ${selectedPage.value?.no ?? '--'} / 10`,
)
const rightFoot = computed(
    () => `${selectedPage.value?.no ?? '--'} / 10`,
)


//计算当前选中判据页的“上次检查结果”怎么展示
type LastTone = 'red' | 'yellow' | 'green' | 'unknown'

const LAST_TEXT: Record<LastTone, string> = {
    red: '红',
    yellow: '黄',
    green: '绿',
    unknown: '待定',
}

const selectedLast = computed<{ tone: LastTone; text: string }>(() => {
    const result: BookLastResult = selectedPage.value?.lastResult ?? null
    if (!result) {
        return { tone: 'unknown', text: '还没查过' }
    }
    const tone: LastTone = result.status
    const location = result.location ? ` · ${result.location}` : ''
    return {
        tone,
        text: `${LAST_TEXT[tone]} · ${result.summary}${location}`,
    }
})

/** 机器的信道：直接展示 verdict 里真实存在的字段 */
/**把当前选中判据页的 page.verdict（判据规则本体）转成一个有序的键值对数组 */
const verdictLines = computed<Array<[string, string]>>(() => {
    const page = selectedPage.value
    if (!page) return []
    const v = page.verdict
    const rows: Array<[string, string]> = [
        ['type', v.type],
        ['spec', v.spec],
    ]
    if (v.scope) rows.push(['scope', v.scope])
    if (v.flags) rows.push(['flags', v.flags])
    if (page.requires) rows.push(['requires', page.requires])
    rows.push(['passOn', v.passOn])
    if (v.unknownIfOutputMatches) {
        rows.push(['unknownIf', v.unknownIfOutputMatches])
    }
    return rows
})

const verdictMeta = computed(() => {
    const v = selectedPage.value?.verdict
    return v ? `${v.type} · ${v.passOn}` : ''
})



/* ---------- 缺依赖命令 ---------- */
/**计算“当前选中判据页真正缺失、且需要展示安装命令的工具列表” */

interface MissingInstall {
    id: string
    label: string
    command: string
    check: string
}

const missingInstall = computed<MissingInstall[]>(() => {
    const page = selectedPage.value
    if (!page || !selectedEnabled.value) return []
    return book.missingToolsForPage(page.id).flatMap((id) => {
        const spec = INSTALL[id]
        if (!spec) return []
        return [{
            id,
            label: spec.label,
            command: spec.command,
            check: spec.check,
        }]
    })
})
/* ---------- 动作 ---------- */

/**切换当前判据的启用状态 */
function toggleEnabled() {
    if (!selectedPage.value) return
    book.toggleCriterion(selectedPage.value.id)
}
/**切换当前判据是否加入 Hook 自动检查 */
function toggleHook() {
    if (!selectedPage.value) return
    book.toggleHook(selectedPage.value.id)
}
/**把当前判据存成“我的提醒”，然后通过 emit('navigate', 'mine') 通知父组件跳去“我的/提醒”章节 */
function saveAsReminder() {
    if (!selectedPage.value) return
    book.saveCriterionAsReminder(selectedPage.value.id)
    emit('navigate', 'mine')
}

/**复制按钮的反馈状态机 */
const copied = ref<{ key: string; ok: boolean } | null>(null)
let copyTimer: ReturnType<typeof setTimeout> | null = null

async function copyCommand(key: string, command: string) {
    const ok = await copyText(command)
    copied.value = { key, ok }
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
        copied.value = null
        copyTimer = null
    }, 2400)
}

function copiedLabel(key: string, fallback: string): string {
    if (copied.value?.key !== key) return fallback
    return copied.value.ok ? '已复制' : '复制失败'
}
/**卸载清理监听 */
onBeforeUnmount(() => {
    if (copyTimer) clearTimeout(copyTimer)
})
</script>
