<script setup lang="ts">
import { computed, ref } from 'vue'
import { useBookStore } from '@/stores/book'
import BookSheet from '../shell/BookSheet.vue'
import BookHero from '../shell/BookHero.vue'
import BookRail from '../shell/BookRail.vue'
import type { BookChapterKey } from '@/types/book'

const emit = defineEmits<{
    navigate: [key: BookChapterKey]
}>()

const book = useBookStore()

const activeCount = computed(
    () => book.reminders.filter((item) => item.enabled).length,
)

const selectedIndex = computed(() => {
    const selected = book.selectedReminder
    if (!selected) return 0
    return book.reminders.findIndex((item) => item.id === selected.id) + 1
})

/** 这条提醒如果来自判据，找到原书页用于显示来源 */
const sourcePage = computed(() => {
    const selected = book.selectedReminder
    if (!selected || selected.source !== 'criterion' || !selected.pageId) {
        return null
    }
    return book.findPage(selected.pageId) ?? null
})

/** 还没就绪时只区分“读取中”和“读取失败”，不让页面误显示空列表 */
const readingText = computed(() =>
    book.remindersLoading || (!book.remindersReady && !book.remindersError)
        ? '读取中…'
        : book.remindersError || '读取提醒失败',
)

/* ---------- 新增提醒 ---------- */

const formTitle = ref('')
const formBody = ref('')
const formError = ref('')

function clearError() {
    if (formError.value) formError.value = ''
}

async function onAdd() {
    if (book.reminderSaving) return

    if (!formTitle.value.trim() || !formBody.value.trim()) {
        formError.value = '标题和内容都要写一点，才存得进来。'
        return
    }

    const added =await book.addReminder(formTitle.value, formBody.value)
    if (!added) {
        formError.value = '标题和内容都要写一点，才存得进来。'
        return
    }
    // store 已经自动选中新加的这条
    formTitle.value = ''
    formBody.value = ''
    formError.value = ''
}
</script>

<template>
    <!-- 左页：提醒列表 -->
    <BookSheet side="left" head-right="第 05 章 · 个性化" foot-left="05 / 05" foot-right="个性化 · 只进人的信道">
        <div class="qb-mine-left">
            <BookHero eyebrow="MY REMINDERS · 只给自己看" title="我自己的提醒" lead="总是栽跟头的那几件事，记在这里。
                    它只写给你看，不参与判据，也不进拦截 AI 的理由。" />

            <div v-if="!book.remindersReady && !book.remindersError" class="qb-mine-empty" role="status">
                读取中…
            </div>

            <div v-else-if="!book.remindersReady" class="qb-mine-empty" role="alert">
                <span>{{ readingText }}</span>
                <div class="qb-mine-retry">
                    <button type="button" class="qb-mini-btn" @click="book.loadReminders()">
                        重新读取
                    </button>
                </div>
            </div>


            <div v-if="book.remindersReady" class="qb-mine-count">
                <span>{{ book.reminders.length }} 条提醒</span>
                <span>{{ activeCount }} 条正在提醒</span>
            </div>
            <p v-if="book.remindersReady && book.remindersWarning" class="qb-mine-warning" role="status">
                {{ book.remindersWarning }}
            </p>

            <ul v-if="book.remindersReady && book.reminders.length" class="qb-mine-list">
                <li v-for="(item, index) in book.reminders" :key="item.id">
                    <button type="button" class="qb-mine-item" :class="{
                        'is-sel':
                            item.id === book.selectedReminder?.id,
                    }" :aria-pressed="item.id === book.selectedReminder?.id
                        " @click="book.selectReminder(item.id)">
                        <span class="qb-mi-no">
                            {{ String(index + 1).padStart(2, '0') }}
                        </span>
                        <span class="qb-mi-main">
                            <b>{{ item.title }}</b>
                            <span>{{ item.body }}</span>
                        </span>
                        <span class="qb-mi-state" :class="{ 'is-on': item.enabled }">
                            {{ item.enabled ? '提醒中' : '已关' }}
                        </span>
                    </button>
                </li>
            </ul>

            <div v-else class="qb-mine-empty">
                还没有提醒。<br />
                在右页写一条，或在判据页点「＋ 存为我的提醒」。
            </div>

            <p v-if="book.remindersReady" class="qb-footnote">
                在判据右页点「＋ 存为我的提醒」，会自动收进这里。
            </p>
        </div>
    </BookSheet>


    <!-- 右页：当前提醒详情 + 新增表单 -->
    <BookSheet side="right" head-right="提醒详情 · 只给人看" foot-left="05 · 右页" foot-right="写给你自己">
        <div class="qb-mine-right">

            <div v-if="!book.remindersReady && !book.remindersError" class="qb-mine-empty" role="status">
                读取中…
            </div>

            <div v-else-if="!book.remindersReady" class="qb-mine-empty" role="alert">
                <span>{{ readingText }}</span>
                <div class="qb-mine-retry">
                    <button type="button" class="qb-mini-btn" @click="book.loadReminders()">
                        重新读取
                    </button>
                </div>
            </div>


            <template v-if="book.remindersReady && book.selectedReminder">
                <div class="qb-r-top">
                    <div class="qb-r-head">
                        <p class="qb-eyebrow">
                            我的提醒 ·
                            {{ String(selectedIndex).padStart(2, '0') }}
                        </p>
                        <h2 class="qb-r-title">
                            {{ book.selectedReminder.title }}
                        </h2>
                    </div>
                    <div class="qb-seal" aria-hidden="true">
                        <span>己</span>
                    </div>
                </div>

                <p class="qb-mine-body">{{ book.selectedReminder.body }}</p>

                <p class="qb-mine-src">
                    <template v-if="sourcePage">
                        来自书页 {{ sourcePage.no }} · {{ sourcePage.title }}
                    </template>
                    <template v-else>自己写的</template>
                </p>

                <div class="qb-mine-acts">
                    <button type="button" class="qb-mini-btn" :disabled="book.reminderSaving"
                        @click="book.toggleReminder(book.selectedReminder.id)">
                        {{
                            book.selectedReminder.enabled
                                ? '先别提醒'
                                : '重新提醒'
                        }}
                    </button>
                    <button v-if="sourcePage" type="button" class="qb-mini-link" @click="emit('navigate', 'criteria')">
                        去判据页 →
                    </button>
                    <button type="button" class="qb-mini-link is-danger" :disabled="book.reminderSaving"
                        @click="book.removeReminder(book.selectedReminder.id)">
                        移除
                    </button>
                </div>
            </template>

            <template v-else-if="book.remindersReady">
                <div class="qb-r-top">
                    <div class="qb-r-head">
                        <p class="qb-eyebrow">我的提醒 · 空</p>
                        <h2 class="qb-r-title">还没有提醒</h2>
                    </div>
                    <div class="qb-seal" aria-hidden="true">
                        <span>己</span>
                    </div>
                </div>
                <p class="qb-r-lead">
                    在下面写一条，或者在判据页把一条判据存成提醒。
                </p>
            </template>

            <p v-if="book.remindersReady && book.remindersError" class="qb-mine-error" role="alert">
                {{ book.remindersError }}
            </p>


            <!-- 新增提醒 -->
            <form v-if="book.remindersReady" class="qb-mine-new" @submit.prevent="onAdd">
                <h3 class="qb-mini-h">再写一条</h3>
                <input v-model="formTitle" type="text" maxlength="40" placeholder="比如：提交前先看 .env 在不在 git 里"
                    autocomplete="off" spellcheck="false" aria-label="提醒标题" @input="clearError" />
                <textarea v-model="formBody" rows="2" maxlength="140" placeholder="想对自己说什么？" aria-label="提醒内容"
                    @input="clearError"></textarea>
                <p v-if="formError" class="qb-mine-error" role="alert">
                    {{ formError }}
                </p>
                <button type="submit" class="qb-add-btn" :disabled="book.reminderSaving">
                    {{ book.reminderSaving ? '保存中…' : '加进我的书' }}
                </button>
            </form>

            <p v-if="book.remindersReady" class="qb-footnote">
                个性化只写给你自己看；不参与判据，也不进拦截 AI 的理由。
            </p>
        </div>
        <template #rail>
            <BookRail />
        </template>
    </BookSheet>
</template>

<style scoped>
/* =========================================================
   05 个性化章 · 只属于提醒
   颜色使用 shell/book.css 的 --qb-* 变量
   ========================================================= */

/* ---------- 左页 ---------- */

.qb-mine-left {
    padding-bottom: 2px;
}

.qb-mine-count {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-top: 11px;
    padding: 7px 0;
    border-top: 1px solid var(--qb-rule-firm);
    border-bottom: 1px solid var(--qb-rule);
    font-family: var(--qb-mono);
    font-size: 9px;
    letter-spacing: .06em;
    color: var(--qb-ink-4);
}

.qb-mine-list {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
    border-top: 1px solid var(--qb-rule-firm);
}

.qb-mine-item {
    position: relative;
    width: 100%;
    display: grid;
    grid-template-columns: 24px 1fr auto;
    gap: 7px;
    align-items: start;
    padding: 11px 4px;
    border: 0;
    border-bottom: 1px solid var(--qb-rule);
    background: transparent;
    text-align: left;
    cursor: pointer;
    transition: background-color .15s ease;
}

.qb-mine-item:hover {
    background: rgba(28, 27, 25, .035);
}

.qb-mine-item.is-sel {
    background: rgba(178, 58, 46, .055);
}

.qb-mine-item.is-sel::before {
    content: "";
    position: absolute;
    left: 0;
    top: 11px;
    bottom: 11px;
    width: 2px;
    background: var(--qb-red);
}

.qb-mi-no {
    padding-top: 2px;
    font-family: var(--qb-mono);
    font-size: 9px;
    color: var(--qb-ink-4);
}

.qb-mi-main {
    min-width: 0;
    display: block;
}

.qb-mi-main b {
    display: block;
    font-family: var(--qb-serif);
    font-weight: 500;
    font-size: 13.5px;
    line-height: 1.5;
    color: var(--qb-ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.qb-mi-main span {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    margin-top: 2px;
    font-size: 11px;
    line-height: 1.65;
    color: var(--qb-ink-3);
    text-wrap: pretty;
}

.qb-mi-state {
    padding-top: 3px;
    font-family: var(--qb-mono);
    font-size: 8px;
    letter-spacing: .06em;
    color: var(--qb-ink-4);
    white-space: nowrap;
}

.qb-mi-state.is-on {
    color: var(--qb-red);
}

.qb-mine-empty {
    padding: 26px 10px;
    text-align: center;
    font-size: 12px;
    line-height: 1.9;
    color: var(--qb-ink-4);
}

.qb-footnote {
    margin: 14px 0 0;
    font-size: 11px;
    line-height: 1.75;
    color: var(--qb-ink-4);
    text-wrap: pretty;
}

/* ---------- 右页 ---------- */

.qb-mine-right {
    padding-bottom: 2px;
}

.qb-r-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 14px;
}

.qb-r-head {
    min-width: 0;
}

.qb-r-title {
    margin: 3px 0 0;
    font-family: var(--qb-serif);
    font-weight: 500;
    font-size: 24px;
    line-height: 1.35;
    letter-spacing: .03em;
    color: var(--qb-ink);
    text-wrap: pretty;
}

.qb-r-lead {
    margin: 9px 0 0;
    font-size: 12.5px;
    line-height: 1.82;
    color: var(--qb-ink-2);
    text-wrap: pretty;
}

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

.qb-mine-body {
    margin: 11px 0 0;
    font-family: var(--qb-serif);
    font-size: 15px;
    line-height: 1.9;
    color: var(--qb-ink);
    white-space: pre-wrap;
    text-wrap: pretty;
}

.qb-mine-src {
    margin: 11px 0 0;
    font-family: var(--qb-mono);
    font-size: 9px;
    letter-spacing: .05em;
    color: var(--qb-ink-4);
}

.qb-mine-acts {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 14px;
    margin-top: 11px;
    padding-top: 10px;
    border-top: 1px solid var(--qb-rule);
}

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
    transition: background-color .15s, border-color .15s;
}

.qb-mini-btn:hover {
    background: rgba(28, 27, 25, .05);
    border-color: var(--qb-ink-3);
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

.qb-mini-link.is-danger {
    color: var(--qb-red);
    border-bottom-color: rgba(178, 58, 46, .35);
}

.qb-mini-link.is-danger:hover {
    border-bottom-color: var(--qb-red);
}

/* 新增表单 */
.qb-mine-new {
    margin-top: 16px;
    padding-top: 12px;
    border-top: 1px solid var(--qb-rule-firm);
}

.qb-mini-h {
    margin: 0 0 7px;
    font-family: var(--qb-mono);
    font-size: 9px;
    font-weight: 400;
    letter-spacing: .16em;
    color: var(--qb-ink-4);
}

.qb-mine-new input,
.qb-mine-new textarea {
    display: block;
    width: 100%;
    box-sizing: border-box;
    border: 0;
    border-bottom: 1px solid var(--qb-rule-firm);
    background: rgba(255, 255, 255, .3);
    padding: 7px 8px;
    outline: none;
    color: var(--qb-ink);
    resize: none;
    transition: border-color .15s ease, background-color .15s ease;
}

.qb-mine-new input {
    font-family: var(--qb-serif);
    font-size: 14px;
}

.qb-mine-new textarea {
    margin-top: 6px;
    font-family: inherit;
    font-size: 12px;
    line-height: 1.65;
}

.qb-mine-new input::placeholder,
.qb-mine-new textarea::placeholder {
    color: var(--qb-ink-4);
    opacity: 1;
}

.qb-mine-new input:focus,
.qb-mine-new textarea:focus {
    border-bottom-color: var(--qb-ink);
    background: rgba(255, 255, 255, .56);
}

.qb-mine-error {
    margin: 7px 0 0;
    font-size: 11px;
    line-height: 1.6;
    color: var(--qb-red);
}

.qb-add-btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-top: 10px;
    padding: 7px 16px;
    border: 1px solid var(--qb-ink);
    background: var(--qb-ink);
    color: var(--qb-paper);
    font-family: var(--qb-serif);
    font-size: 12.5px;
    letter-spacing: .08em;
    cursor: pointer;
    transition: background-color .15s ease;
}

.qb-add-btn:hover {
    background: #34302a;
    border-color: #34302a;
}

.qb-mine-retry {
    margin-top: 10px;
}

.qb-mine-warning {
    margin: 8px 0 0;
    font-size: 11px;
    line-height: 1.65;
    color: var(--qb-red);
    text-wrap: pretty;
}

.qb-mini-btn:disabled,
.qb-mini-link:disabled,
.qb-add-btn:disabled {
    opacity: .45;
    cursor: not-allowed;
}


@media (max-width: 600px) {
    .qb-r-title {
        font-size: 21px;
    }
}
</style>