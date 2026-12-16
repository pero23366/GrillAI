<script setup lang="ts">
import { computed, ref } from 'vue'
import { useBookStore } from '@/stores/book'
import BookSheet from '../shell/BookSheet.vue'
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

/* ---------- 新增提醒 ---------- */

const formTitle = ref('')
const formBody = ref('')
const formError = ref('')

function clearError() {
    if (formError.value) formError.value = ''
}

function onAdd() {
    const added = book.addReminder(formTitle.value, formBody.value)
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
            <header class="qb-mine-hero">
                <p class="qb-eyebrow">MY REMINDERS · 只给自己看</p>
                <h1 class="qb-mine-title">我自己的提醒</h1>
                <p class="qb-mine-lead">
                    总是栽跟头的那几件事，记在这里。
                    它只写给你看，不参与判据，也不进拦截 AI 的理由。
                </p>
            </header>

            <div class="qb-mine-count">
                <span>{{ book.reminders.length }} 条提醒</span>
                <span>{{ activeCount }} 条正在提醒</span>
            </div>

            <ul v-if="book.reminders.length" class="qb-mine-list">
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

            <p class="qb-footnote">
                在判据右页点「＋ 存为我的提醒」，会自动收进这里。
            </p>
        </div>
    </BookSheet>


    <!-- 右页：当前提醒详情 + 新增表单 -->
    <BookSheet side="right" head-right="提醒详情 · 只给人看" foot-left="05 · 右页" foot-right="写给你自己">
        <div class="qb-mine-right">
            <template v-if="book.selectedReminder">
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
                    <button type="button" class="qb-mini-btn" @click="book.toggleReminder(book.selectedReminder.id)">
                        {{
                            book.selectedReminder.enabled
                                ? '先别提醒'
                                : '重新提醒'
                        }}
                    </button>
                    <button v-if="sourcePage" type="button" class="qb-mini-link" @click="emit('navigate', 'criteria')">
                        去判据页 →
                    </button>
                    <button type="button" class="qb-mini-link is-danger"
                        @click="book.removeReminder(book.selectedReminder.id)">
                        移除
                    </button>
                </div>
            </template>

            <template v-else>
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

            <!-- 新增提醒 -->
            <form class="qb-mine-new" @submit.prevent="onAdd">
                <h3 class="qb-mini-h">再写一条</h3>
                <input v-model="formTitle" type="text" maxlength="40" placeholder="比如：提交前先看 .env 在不在 git 里"
                    autocomplete="off" spellcheck="false" aria-label="提醒标题" @input="clearError" />
                <textarea v-model="formBody" rows="2" maxlength="140" placeholder="想对自己说什么？" aria-label="提醒内容"
                    @input="clearError"></textarea>
                <p v-if="formError" class="qb-mine-error" role="alert">
                    {{ formError }}
                </p>
                <button type="submit" class="qb-add-btn">
                    加进我的书
                </button>
            </form>

            <p class="qb-footnote">
                个性化只写给你自己看；不参与判据，也不进拦截 AI 的理由。
            </p>
        </div>
    </BookSheet>
</template>
