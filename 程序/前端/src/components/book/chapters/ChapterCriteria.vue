<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useBookStore } from '@/stores/book'
import { copyText } from '@/utils/clipboard'
import { INSTALL } from '@/utils/installCommands'
import BookHero from '../shell/BookHero.vue'
import BookRail from '../shell/BookRail.vue'
import BookSheet from '../shell/BookSheet.vue'
import type {
    BookChapterKey,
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
const reminderActionError = ref('')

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

//一键清空筛选
function resetFilters() {
    keyword.value = ''
    tierFilter.value = 'all'
}
//切换当前选中的书页
function selectPage(id: string) {
    selectedPageId.value = id
    reminderActionError.value = ''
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

/** 右页书口索引：使用全部判据，不受左侧搜索和档位筛选影响 */
const railItems = computed(() =>
    book.pages.map((page) => ({
        id: page.id,
        mark: page.mark,
        title: `第 ${page.no} 页 · ${page.title}`,
    })),
)


//计算当前选中判据页的“上次检查结果”怎么展示
type LastTone = 'red' | 'yellow' | 'green' | 'unknown'

const LAST_TEXT: Record<LastTone, string> = {
    red: '红',
    yellow: '黄',
    green: '绿',
    unknown: '待定',
}

function formatLastCheck(iso: string): string {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return iso
    const p = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

const lastCheckTitle = computed(() => {
    if (!book.lastCheckProject) return '尚未选择项目路径'
    const when = book.lastCheckAt ? formatLastCheck(book.lastCheckAt) : ''
    return when ? `${book.lastCheckProject} · ${when}` : book.lastCheckProject
})

const selectedLast = computed<{ tone: LastTone; text: string }>(() => {
    if (book.lastCheckLoading) {
        return { tone: 'unknown', text: '读取中…' }
    }
    if (book.lastCheckError) {
        return { tone: 'unknown', text: `没判成 · ${book.lastCheckError}` }
    }

    const result = selectedPage.value
        ? book.lastResultFor(selectedPage.value.id)
        : null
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

/** 当前判据需要额外工具，但本机工具还没有检测结果 */
const depCheckPending = computed(() => {
    const page = selectedPage.value
    if (!page || !selectedEnabled.value) return false
    if (page.tools.length === 0) return false
    return !book.toolsReady
})

async function recheckTools() {
    if (book.toolsLoading) return
    await book.recheckTools()
}


/* ---------- 动作 ---------- */

/**判据载入中间态 */
const saveSucceeded = ref(false)
let saveSucceededTimer: ReturnType<typeof setTimeout> | null = null

function clearSaveSucceededTimer() {
    if (saveSucceededTimer) {
        clearTimeout(saveSucceededTimer)
        saveSucceededTimer = null
    }
    saveSucceeded.value = false
}

/**切换当前判据的启用状态 */
async function toggleEnabled() {
    if (!selectedPage.value || book.criterionSaving) return

    clearSaveSucceededTimer()
    const ok = await book.toggleCriterion(selectedPage.value.id)

    if (!ok) return

    saveSucceeded.value = true
    saveSucceededTimer = setTimeout(() => {
        saveSucceeded.value = false
        saveSucceededTimer = null
    }, 1000)
}
/**切换当前判据是否加入 Hook 自动检查 */
function toggleHook() {
    if (!selectedPage.value) return
    book.toggleHook(selectedPage.value.id)
}
/**把当前判据存成“我的提醒”，然后通过 emit('navigate', 'mine') 通知父组件跳去“我的/提醒”章节 */
async function saveAsReminder() {
    if (!selectedPage.value || book.reminderSaving) return

    reminderActionError.value = ''

    const saved = await book.saveCriterionAsReminder(selectedPage.value.id)
    if (!saved) {
        reminderActionError.value =
            book.remindersError ||
            (book.remindersReady
                ? '保存提醒失败，请重试。'
                : '提醒还没读取完成，请稍后再试。')
        return
    }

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
    clearSaveSucceededTimer()
})
</script>

<template>

    <!-- 左页：目录、搜索筛选、菱形印章 -->
    <BookSheet side="left" head-right="第 02 章 · 判据" foot-left="02 / 05" foot-right="点印章 · 右页看全文">
        <div class="qb-crit-left">
            <BookHero eyebrow="THE TEN PAGES · 目录" title="选择判据" lead="按后果分三档。点一枚印章翻到右页；两层开关各管一层。" />

            <div class="qb-crit-tools">
                <label class="qb-search">
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true">
                        <circle cx="7" cy="7" r="4.4" />
                        <path d="M10.3 10.3 14 14" />
                    </svg>
                    <input v-model="keyword" type="search" placeholder="搜：密钥、http、eval…" spellcheck="false"
                        autocomplete="off" aria-label="搜索判据" />
                </label>
                <div class="qb-chips" role="group" aria-label="按后果筛选">
                    <button v-for="filter in FILTERS" :key="filter.key" type="button" class="qb-chip"
                        :class="{ 'is-on': tierFilter === filter.key }" :aria-pressed="tierFilter === filter.key"
                        @click="tierFilter = filter.key">
                        {{ filter.label }}
                    </button>
                </div>
            </div>

            <div v-if="visiblePages.length" class="qb-crit-grid">
                <button v-for="page in visiblePages" :key="page.id" type="button" class="qb-crit-item" :class="{
                    'is-sel': selectedPageId === page.id,
                    'is-off': !book.isCriterionEnabled(page.id),
                    'has-hook':
                        book.isCriterionEnabled(page.id) &&
                        book.isHookEnabled(page.id),
                }" :aria-pressed="selectedPageId === page.id" :title="page.symptom" @click="selectPage(page.id)">
                    <span class="qb-diamond" aria-hidden="true">
                        <span class="qb-dia-in">{{ page.mark }}</span>
                    </span>
                    <span class="qb-ci-txt">
                        <span class="qb-ci-top">
                            <b class="qb-ci-no">{{ page.no }}</b>
                            <span class="qb-ci-tier">
                                {{ STRENGTH_SHORT[page.strength] }}
                            </span>
                        </span>
                        <span class="qb-ci-name">{{ page.title }}</span>
                    </span>
                </button>
            </div>

            <div v-else class="qb-crit-empty">
                没有符合条件的判据。<br />
                换个词，或点「全部」。
                <div class="qb-crit-empty-act">
                    <button type="button" class="qb-mini-btn" @click="resetFilters">
                        重置筛选
                    </button>
                </div>
            </div>

            <div class="qb-legend">
                <span><i class="qb-lg-dia is-solid"></i>实心 = 自动也查</span>
                <span><i class="qb-lg-dia"></i>空心 = 只体检</span>
                <span><i class="qb-lg-dia is-dash"></i>虚线 = 判据已关</span>
            </div>
        </div>
    </BookSheet>

    <!-- 右页：当前书页详情 -->
    <BookSheet side="right" :head-right="rightHead" :foot-left="rightFoot" foot-right="右页可滚动">
        <div v-if="selectedPage" class="qb-crit-right">
            <div class="qb-detail-top">
                <div class="qb-detail-head">
                    <p class="qb-eyebrow">
                        第 {{ selectedPage.no }} 页 ·
                        {{ STRENGTH_LABEL[selectedPage.strength] }}
                    </p>
                    <h2 class="qb-detail-title">{{ selectedPage.title }}</h2>
                    <p class="qb-detail-sym">
                        <span>症状</span>{{ selectedPage.symptom }}
                    </p>
                </div>
                <div class="qb-seal" aria-hidden="true">
                    <span>{{ selectedPage.no }}</span>
                </div>
            </div>

            <p class="qb-last" :title="lastCheckTitle">
                <i class="qb-last-dot" :class="selectedLast.tone"></i>
                上次报告 · {{ selectedLast.text }}
            </p>


            <!-- 两层开关：判据启用 / Hook 启用，互不误伤 -->
            <div class="qb-switches">
                <div class="qb-sw" :class="{ 'is-on': selectedEnabled }">
                    <div class="qb-sw-row">
                        <div class="qb-sw-lab">
                            <b>判据启用</b>
                            <span>手动体检是否用它</span>
                        </div>
                        <div class="qb-sw-ctrl">
                            <button type="button" class="qb-tog" role="switch" :aria-checked="selectedEnabled"
                                :aria-busy="book.criterionSaving" :disabled="book.criterionSaving" aria-label="判据启用"
                                @click="toggleEnabled">
                                <span class="qb-tog-knob"></span>
                            </button>
                            <span class="qb-sw-state">
                                {{ selectedEnabled ? '开' : '关' }}
                            </span>
                        </div>
                    </div>
                    <p class="qb-sw-note">
                        <template v-if="selectedEnabled">
                            开：手动体检会跑这一条。
                        </template>
                        <template v-else>
                            关：手动体检也不再跑它；判据不删，只是不用。
                        </template>
                    </p>
                </div>

                <div class="qb-sw" :class="{
                    'is-on': selectedHookEffective,
                    'is-locked': !selectedEnabled,
                }">
                    <div class="qb-sw-row">
                        <div class="qb-sw-lab">
                            <b>Hook 启用</b>
                            <span>收工自动检查是否带上它</span>
                        </div>
                        <div class="qb-sw-ctrl">
                            <button type="button" class="qb-tog" role="switch" :aria-checked="selectedHookEffective"
                                aria-label="Hook 启用" :disabled="!selectedEnabled" @click="toggleHook">
                                <span class="qb-tog-knob"></span>
                            </button>
                            <span class="qb-sw-state">
                                {{ selectedHookEffective ? '开' : '关' }}
                            </span>
                        </div>
                    </div>
                    <p class="qb-sw-note">
                        <template v-if="!selectedEnabled">
                            判据已关：Hook 这层的选择保留，但不会生效。
                        </template>
                        <template v-else-if="selectedHookEffective">
                            开：收工自动检查会带上它；手动体检也照常查。
                        </template>
                        <template v-else>
                            关：只停自动拦截；手动体检照常查它。
                        </template>
                    </p>
                </div>
            </div>

            <div class="qb-save-slot" aria-live="polite">
                <p v-if="book.criterionSaving" class="qb-save-feedback is-busy" role="status">
                    正在保存到配置…
                </p>

                <p v-else-if="book.configError" class="qb-save-feedback is-error" role="alert">
                    保存失败：{{ book.configError }}
                </p>

                <p v-else-if="saveSucceeded" class="qb-save-feedback is-ok" role="status">
                    已保存
                </p>

                <p v-else-if="book.configWarning" class="qb-save-feedback is-warn" role="status">
                    {{ book.configWarning }}
                </p>
            </div>

            <!-- 需要工具但检测还没出结果：先不判断缺不缺 -->
            <div v-if="depCheckPending" class="qb-dep-need is-pending">
                <p class="qb-dn-head">
                    <template v-if="book.toolsLoading">
                        正在检测本机工具… 检测完成后才能判断这条判据缺不缺依赖。
                    </template>
                    <template v-else>
                        工具检测还没有结果：{{ book.toolsError || '尚未检测' }}。
                        暂时无法判断这条判据缺不缺依赖。
                    </template>
                </p>
                <div class="qb-dn-acts">
                    <button type="button" class="qb-mini-btn" :disabled="book.toolsLoading" @click="recheckTools">
                        {{ book.toolsLoading ? '检测中…' : '重新检测' }}
                    </button>
                    <button type="button" class="qb-mini-link" @click="emit('navigate', 'deps')">
                        去依赖页看全部
                    </button>
                </div>
            </div>


            <!-- 启用且缺工具时给命令 -->
            <div v-for="dep in missingInstall" :key="dep.id" class="qb-dep-need">
                <p class="qb-dn-head">
                    还缺 <b>{{ dep.label }}</b>，这条判据现在跑不了。先复制安装命令：
                </p>
                <code class="qb-cmd">{{ dep.command }}</code>
                <div class="qb-dn-acts">
                    <button type="button" class="qb-mini-btn" :class="{
                        'is-copied':
                            copied?.key === `dep:${dep.id}` && copied.ok,
                    }" @click="copyCommand(`dep:${dep.id}`, dep.command)">
                        {{ copiedLabel(`dep:${dep.id}`, '复制安装命令') }}
                    </button>
                    <button type="button" class="qb-mini-link" @click="emit('navigate', 'deps')">
                        去依赖页看全部
                    </button>
                </div>
            </div>
            <!-- 正文：全部来自真实 tier1.json -->
            <div class="qb-secs">
                <section class="qb-sec qb-sec-why">
                    <h3>后果</h3>
                    <p>{{ selectedPage.whyItMatters }}</p>
                </section>

                <section class="qb-sec">
                    <h3>手动排查</h3>
                    <p>{{ selectedPage.manualCheck }}</p>
                </section>

                <section class="qb-sec">
                    <h3>诘问</h3>
                    <blockquote>{{ selectedPage.challengeForHuman }}</blockquote>
                </section>

                <section class="qb-sec qb-sec-machine">
                    <div class="qb-mh">
                        <span>判据 · 机器的信道</span>
                        <span>{{ verdictMeta }}</span>
                    </div>
                    <div class="qb-mlines">
                        <template v-for="[key, value] in verdictLines" :key="key">
                            <span class="qb-mk">{{ key }}</span>
                            <span class="qb-mv">{{ value }}</span>
                        </template>
                    </div>
                </section>

                <section class="qb-sec qb-sec-trust">
                    <h3>可信度</h3>
                    <p>{{ selectedPage.trust }}</p>
                </section>
            </div>

            <div class="qb-detail-actions">
                <button type="button" class="qb-link-btn is-accent"
                    :disabled="book.reminderSaving || !book.remindersReady" @click="saveAsReminder">
                    {{
                        book.reminderSaving
                            ? '正在保存提醒…'
                            : '＋ ' +
                            (selectedReminderExists
                                ? '已存为提醒 · 去看看'
                                : '存为我的提醒')
                    }}
                </button>
                <span class="qb-detail-id">
                    {{ selectedPage.id
                    }}{{ selectedPage.requires ? ` · requires ${selectedPage.requires}` : '' }}
                </span>
            </div>
        </div>
        <p v-if="reminderActionError" class="qb-reminder-error" role="alert">
            {{ reminderActionError }}
        </p>
        <template #rail>
            <BookRail mode="marks" :items="railItems" :active-id="selectedPageId" @pick="selectPage" />
        </template>

    </BookSheet>
</template>

<style scoped>
/* =========================================================
   02 判据章 · 只属于判据
   颜色只用 shell/book.css 的 --qb-* 变量，不改 BookSheet 内部
   ========================================================= */

.qb-crit-left {
    padding-bottom: 2px;
}


/* ---------- 搜索与档位筛选 ---------- */

.qb-crit-tools {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 10px;
}

.qb-search {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 8px;
    border-bottom: 1px solid var(--qb-rule-firm);
    background: rgba(255, 255, 255, .28);
    color: var(--qb-ink-4);
    transition: border-color .15s ease, background-color .15s ease;
}

.qb-search:focus-within {
    border-bottom-color: var(--qb-ink);
    background: rgba(255, 255, 255, .55);
    color: var(--qb-ink-2);
}

.qb-search svg {
    width: 13px;
    height: 13px;
    flex: none;
}

.qb-search input {
    flex: 1;
    min-width: 0;
    border: 0;
    background: transparent;
    outline: none;
    font-size: 11.5px;
    color: var(--qb-ink);
}

.qb-search input::placeholder {
    color: var(--qb-ink-4);
    opacity: 1;
}

.qb-search input::-webkit-search-cancel-button {
    -webkit-appearance: none;
}

.qb-chips {
    display: flex;
    align-items: center;
    gap: 3px;
    flex: none;
}

.qb-chip {
    padding: 4px 8px;
    border: 1px solid transparent;
    background: transparent;
    font-family: var(--qb-mono);
    font-size: 9px;
    letter-spacing: .06em;
    color: var(--qb-ink-3);
    cursor: pointer;
    white-space: nowrap;
    transition: color .15s, border-color .15s, background-color .15s;
}

.qb-chip:hover {
    color: var(--qb-ink);
    border-color: var(--qb-rule-firm);
}

.qb-chip.is-on {
    color: var(--qb-paper);
    background: var(--qb-ink);
    border-color: var(--qb-ink);
}

/* ---------- 十枚菱形印章 ---------- */

.qb-crit-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1px 10px;
    margin-top: 11px;
}

.qb-crit-item {
    position: relative;
    display: flex;
    align-items: center;
    gap: 11px;
    min-width: 0;
    padding: 5px 4px;
    border: 0;
    background: transparent;
    text-align: left;
    cursor: pointer;
    color: var(--qb-ink);
    transition: background-color .15s ease;
}

.qb-crit-item:hover {
    background: rgba(28, 27, 25, .035);
}

.qb-diamond {
    position: relative;
    flex: none;
    width: 24px;
    height: 24px;
    margin: 4px 5px;
    display: grid;
    place-items: center;
    border: 1.5px solid var(--qb-ink-3);
    background: transparent;
    color: var(--qb-ink);
    transform: rotate(45deg);
    transition:
        transform .22s cubic-bezier(.2, .8, .2, 1),
        background-color .2s ease,
        border-color .2s ease,
        box-shadow .2s ease,
        color .2s ease;
}

.qb-dia-in {
    display: block;
    transform: rotate(-45deg);
    font-family: var(--qb-serif);
    font-size: 11px;
    line-height: 1;
    font-weight: 500;
}

.qb-crit-item:hover .qb-diamond {
    border-color: var(--qb-ink);
    transform: rotate(45deg) scale(1.07);
}

.qb-crit-item.has-hook .qb-diamond {
    background: var(--qb-ink);
    border-color: var(--qb-ink);
    color: var(--qb-paper);
}

.qb-crit-item.is-off .qb-diamond {
    border-style: dashed;
    border-color: var(--qb-rule-firm);
    color: var(--qb-ink-4);
    background: transparent;
}

.qb-crit-item.is-off .qb-dia-in {
    display: none;
}

.qb-crit-item.is-off .qb-diamond::before,
.qb-crit-item.is-off .qb-diamond::after {
    content: "";
    position: absolute;
    left: 50%;
    top: 50%;
    width: 10px;
    height: 1px;
    background: var(--qb-ink-4);
}

.qb-crit-item.is-off .qb-diamond::before {
    transform: translate(-50%, -50%) rotate(0deg);
}

.qb-crit-item.is-off .qb-diamond::after {
    transform: translate(-50%, -50%) rotate(90deg);
}

.qb-crit-item.is-sel .qb-diamond {
    box-shadow: 0 0 0 3px var(--qb-paper), 0 0 0 4.5px var(--qb-red);
    border-color: var(--qb-red);
}

.qb-crit-item.is-sel.has-hook .qb-diamond {
    border-color: var(--qb-ink);
}

.qb-crit-item.is-off.is-sel .qb-diamond {
    box-shadow: 0 0 0 3px var(--qb-paper), 0 0 0 4.5px rgba(178, 58, 46, .55);
}

.qb-ci-txt {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
}

.qb-ci-top {
    display: flex;
    align-items: baseline;
    gap: 6px;
}

.qb-ci-no {
    font-family: var(--qb-mono);
    font-weight: 400;
    font-size: 8.5px;
    letter-spacing: .06em;
    color: var(--qb-ink-4);
}

.qb-ci-tier {
    font-family: var(--qb-mono);
    font-size: 8px;
    letter-spacing: .08em;
    color: var(--qb-ink-4);
}

.qb-ci-name {
    font-size: 12.5px;
    line-height: 1.35;
    color: var(--qb-ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.qb-crit-item.is-off .qb-ci-name {
    color: var(--qb-ink-4);
}

.qb-crit-item.is-off .qb-ci-tier {
    opacity: .7;
}

.qb-crit-item.is-sel .qb-ci-name {
    font-weight: 600;
}

.qb-crit-item.is-sel .qb-ci-tier {
    color: var(--qb-red);
}

.qb-crit-empty {
    padding: 26px 10px;
    text-align: center;
    font-size: 12px;
    line-height: 1.9;
    color: var(--qb-ink-4);
}

.qb-crit-empty-act {
    margin-top: 8px;
}

.qb-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
    margin-top: 8px;
    padding-top: 9px;
    border-top: 1px solid var(--qb-rule);
    font-family: var(--qb-mono);
    font-size: 8.5px;
    letter-spacing: .04em;
    color: var(--qb-ink-4);
}

.qb-legend span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
}

.qb-lg-dia {
    width: 7px;
    height: 7px;
    border: 1px solid var(--qb-ink-3);
    transform: rotate(45deg);
    display: inline-block;
    background: transparent;
}

.qb-lg-dia.is-solid {
    background: var(--qb-ink);
    border-color: var(--qb-ink);
}

.qb-lg-dia.is-dash {
    border-style: dashed;
    border-color: var(--qb-rule-firm);
}

/* ---------- 右页详情 ---------- */

.qb-crit-right {
    padding-bottom: 2px;
}

.qb-detail-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 14px;
}

.qb-detail-head {
    min-width: 0;
}

.qb-detail-title {
    margin: 3px 0 0;
    font-family: var(--qb-serif);
    font-weight: 500;
    font-size: 24px;
    line-height: 1.32;
    letter-spacing: .03em;
    color: var(--qb-ink);
    text-wrap: pretty;
}

.qb-detail-sym {
    margin: 7px 0 0;
    font-size: 12.5px;
    line-height: 1.75;
    color: var(--qb-ink-2);
    text-wrap: pretty;
}

.qb-detail-sym span {
    display: inline-block;
    margin-right: 7px;
    padding: 1px 5px;
    border: 1px solid var(--qb-rule-firm);
    font-family: var(--qb-mono);
    font-size: 8.5px;
    letter-spacing: .1em;
    color: var(--qb-ink-4);
    vertical-align: 2px;
}

/* 圆形火漆印 */
.qb-seal {
    position: relative;
    flex: none;
    width: 38px;
    height: 38px;
    margin: 2px 6px 0 0;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--qb-ink);
    color: var(--qb-paper);
    font-family: var(--qb-serif);
    font-size: 15px;
    line-height: 1;
    transform: rotate(-5deg);
    box-shadow:
        0 0 0 2px var(--qb-paper),
        0 0 0 3px rgba(28, 27, 25, .42),
        inset 0 0 0 1px rgba(246, 244, 239, .25);
}

.qb-seal::after {
    content: "";
    position: absolute;
    inset: 4px;
    border: 1px dashed rgba(246, 244, 239, .42);
    border-radius: 50%;
}

.qb-seal span {
    position: relative;
    z-index: 1;
}

.qb-last {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 9px 0 0;
    font-family: var(--qb-mono);
    font-size: 9.5px;
    letter-spacing: .03em;
    color: var(--qb-ink-4);
}

.qb-last-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--qb-ink-3);
    flex: none;
}

.qb-last-dot.red {
    background: var(--qb-red);
}

.qb-last-dot.yellow {
    background: var(--qb-yellow);
}

.qb-last-dot.green {
    background: var(--qb-ink-3);
}

/* ---------- 两层开关 ---------- */

.qb-switches {
    margin-top: 11px;
    border-top: 1px solid var(--qb-rule-firm);
    border-bottom: 1px solid var(--qb-rule-firm);
}

.qb-sw {
    padding: 9px 0;
}

.qb-sw+.qb-sw {
    border-top: 1px solid var(--qb-rule);
}

.qb-sw-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
}

.qb-sw-lab b {
    display: block;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: .03em;
    color: var(--qb-ink);
    line-height: 1.4;
}

.qb-sw-lab span {
    display: block;
    margin-top: 1px;
    font-size: 10.5px;
    color: var(--qb-ink-4);
    line-height: 1.4;
}

.qb-sw.is-locked .qb-sw-lab b {
    color: var(--qb-ink-4);
}

.qb-sw-ctrl {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: none;
}

.qb-sw-state {
    min-width: 12px;
    text-align: right;
    font-family: var(--qb-mono);
    font-size: 9.5px;
    letter-spacing: .08em;
    color: var(--qb-ink-4);
}

.qb-sw.is-on .qb-sw-state {
    color: var(--qb-red);
}

.qb-tog {
    position: relative;
    width: 40px;
    height: 22px;
    padding: 0;
    border: 1px solid var(--qb-rule-firm);
    border-radius: 22px;
    background: rgba(28, 27, 25, .05);
    cursor: pointer;
    transition: background-color .2s ease, border-color .2s ease;
}

.qb-tog-knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--qb-ink-3);
    transition:
        transform .22s cubic-bezier(.2, .8, .2, 1),
        background-color .2s ease;
}

.qb-sw.is-on .qb-tog {
    background: var(--qb-ink);
    border-color: var(--qb-ink);
}

.qb-sw.is-on .qb-tog-knob {
    transform: translateX(18px);
    background: var(--qb-paper);
}

.qb-tog:hover:not(:disabled) {
    border-color: var(--qb-ink-3);
}

.qb-tog:disabled {
    opacity: .4;
    cursor: not-allowed;
}

.qb-sw.is-locked .qb-tog-knob {
    background: var(--qb-ink-4);
}

.qb-sw-note {
    margin: 5px 0 0;
    font-size: 11px;
    line-height: 1.68;
    color: var(--qb-ink-3);
    text-wrap: pretty;
}

/* ---------- 保存反馈 ---------- */

.qb-save-slot {
    margin-top: 6px;
}

.qb-save-feedback {
    margin: 9px 0 0;
    padding: 7px 9px;
    border-left: 2px solid var(--qb-rule-firm);
    font-size: 11px;
    line-height: 1.65;
    overflow-wrap: anywhere;
    text-wrap: pretty;
}

.qb-save-feedback.is-ok {
    border-left-color: var(--qb-green, #3f7a52);
    background: rgba(63, 122, 82, .07);
    color: #2f6842;
}

.qb-save-feedback.is-busy {
    color: var(--qb-ink-4);
}

.qb-save-feedback.is-error {
    border-left-color: var(--qb-red);
    background: rgba(178, 58, 46, .055);
    color: var(--qb-red);
}

.qb-save-feedback.is-warn {
    border-left-color: var(--qb-yellow);
    background: rgba(138, 109, 31, .07);
    color: var(--qb-ink-3);
}


/* ---------- 缺依赖提示 ---------- */

.qb-dep-need {
    margin-top: 10px;
    padding: 9px 11px 10px;
    border: 1px solid rgba(178, 58, 46, .26);
    border-left: 3px solid var(--qb-red);
    background: rgba(178, 58, 46, .055);
}

/* 工具状态未就绪：不确定缺不缺，用等待色而不是告警红 */
.qb-dep-need.is-pending {
    border-color: var(--qb-rule);
    border-left-color: var(--qb-yellow);
    background: rgba(138, 109, 31, .06);
}


.qb-dn-head {
    margin: 0 0 7px;
    font-size: 11.5px;
    line-height: 1.65;
    color: var(--qb-ink-2);
}

.qb-dn-head b {
    color: var(--qb-red);
    font-weight: 600;
}

.qb-cmd {
    display: block;
    padding: 6px 8px;
    border: 1px solid var(--qb-rule);
    background: rgba(255, 255, 255, .45);
    font-family: var(--qb-mono);
    font-size: 10px;
    line-height: 1.65;
    color: var(--qb-ink);
    word-break: break-all;
    user-select: all;
}

.qb-dn-acts {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 7px;
}

/* 通用小按钮（本章内） */
.qb-mini-btn {
    padding: 4px 11px;
    border: 1px solid var(--qb-rule-firm);
    background: transparent;
    font: inherit;
    font-size: 11px;
    letter-spacing: .02em;
    color: var(--qb-ink);
    cursor: pointer;
    white-space: nowrap;
    transition: background-color .15s, border-color .15s, color .15s;
}

.qb-mini-btn:hover:not(:disabled) {
    background: rgba(28, 27, 25, .05);
    border-color: var(--qb-ink-3);
}

.qb-mini-btn.is-copied {
    background: var(--qb-ink);
    border-color: var(--qb-ink);
    color: var(--qb-paper);
}

.qb-mini-link {
    padding: 0 0 1px;
    border: 0;
    border-bottom: 1px solid var(--qb-rule-firm);
    background: none;
    font: inherit;
    font-size: 11px;
    color: var(--qb-ink-2);
    cursor: pointer;
    white-space: nowrap;
    transition: color .15s, border-color .15s;
}

.qb-mini-link:hover {
    color: var(--qb-ink);
    border-bottom-color: var(--qb-ink);
}

.qb-link-btn {
    padding: 0 0 2px;
    border: 0;
    border-bottom: 1px solid var(--qb-rule-firm);
    background: none;
    font: inherit;
    font-size: 12.5px;
    color: var(--qb-ink-2);
    cursor: pointer;
    white-space: nowrap;
    transition: color .15s, border-color .15s;
}

.qb-link-btn:hover {
    color: var(--qb-ink);
    border-bottom-color: var(--qb-ink);
}

.qb-link-btn.is-accent {
    color: var(--qb-red);
    border-bottom-color: rgba(178, 58, 46, .38);
}

.qb-link-btn.is-accent:hover {
    border-bottom-color: var(--qb-red);
}

/* ---------- 正文各段 ---------- */

.qb-secs {
    margin-top: 12px;
}

.qb-sec {
    padding: 9px 0 10px;
    border-top: 1px solid var(--qb-rule);
}

.qb-sec h3 {
    margin: 0 0 4px;
    font-family: var(--qb-mono);
    font-size: 8.5px;
    font-weight: 400;
    letter-spacing: .16em;
    color: var(--qb-ink-4);
}

.qb-sec p {
    margin: 0;
    font-size: 12.5px;
    line-height: 1.8;
    color: var(--qb-ink-2);
    text-wrap: pretty;
}

.qb-sec-why {
    border-top-color: var(--qb-rule-firm);
}

.qb-sec-why p {
    font-family: var(--qb-serif);
    font-size: 13.5px;
    line-height: 1.85;
    color: var(--qb-ink);
}

.qb-sec blockquote {
    margin: 0;
    padding: 2px 0 2px 11px;
    border-left: 2px solid var(--qb-red);
    font-size: 12.5px;
    line-height: 1.8;
    color: var(--qb-ink);
    text-wrap: pretty;
}

.qb-sec-trust h3::before {
    content: "";
    display: inline-block;
    width: 5px;
    height: 5px;
    margin-right: 6px;
    background: var(--qb-ink-3);
    transform: rotate(45deg) translateY(-1px);
}

.qb-sec-trust p {
    font-size: 11.5px;
    line-height: 1.75;
    color: var(--qb-ink-3);
}

/* 机器的信道：深色块，与纸面形成工具/人的分区 */
.qb-sec-machine {
    margin: 12px 0 2px;
    padding: 10px 12px 11px;
    border-top: 0;
    background: var(--qb-cover);
    color: var(--qb-cover-ink);
    box-shadow: 0 10px 22px -16px rgba(0, 0, 0, .6);
}

.qb-mh {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 7px;
    font-family: var(--qb-mono);
    font-size: 8px;
    letter-spacing: .14em;
    color: var(--qb-cover-ink-2);
    text-transform: uppercase;
}

.qb-mlines {
    display: grid;
    grid-template-columns: 42px 1fr;
    gap: 3px 10px;
    font-family: var(--qb-mono);
    font-size: 10px;
    line-height: 1.65;
}

.qb-mk {
    color: var(--qb-cover-ink-2);
    letter-spacing: .04em;
}

.qb-mv {
    color: #ece4d2;
    word-break: break-all;
    white-space: pre-wrap;
    text-wrap: pretty;
}

/* 底部动作 */
.qb-detail-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px solid var(--qb-rule-firm);
}

.qb-detail-id {
    font-family: var(--qb-mono);
    font-size: 8.5px;
    letter-spacing: .02em;
    color: var(--qb-ink-4);
    text-align: right;
    word-break: break-all;
}

.qb-reminder-error {
    margin: 8px 0 0;
    font-size: 11px;
    line-height: 1.65;
    color: var(--qb-red);
    text-wrap: pretty;
}

.qb-link-btn:disabled {
    opacity: .45;
    cursor: not-allowed;
}

/* ---------- 窄屏 ---------- */

@media (max-width: 600px) {
    .qb-crit-tools {
        flex-wrap: wrap;
    }

    .qb-search {
        flex: 1 1 100%;
    }

    .qb-chips {
        flex: 1;
        justify-content: flex-start;
    }

    .qb-crit-grid {
        grid-template-columns: 1fr;
    }

    .qb-detail-title {
        font-size: 20px;
    }

    .qb-detail-actions {
        align-items: flex-start;
        flex-direction: column;
    }

    .qb-detail-id {
        text-align: left;
    }
}
</style>