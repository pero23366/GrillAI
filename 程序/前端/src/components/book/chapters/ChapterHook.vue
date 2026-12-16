<script setup lang="ts">
import { computed } from 'vue'
import { useBookStore } from '@/stores/book'
import BookSheet from '../shell/BookSheet.vue'
import type { BookChapterKey, BookStrength } from '@/types/book'

const emit = defineEmits<{
    navigate: [key: BookChapterKey]
}>()

const book = useBookStore()

const STRENGTH_SHORT: Record<BookStrength, string> = {
    strong: '一档',
    medium: '二档',
    weak: '三档',
}

/** 启用但没进 Hook：只做手动体检 */
const onlyManualPages = computed(() =>
    book.enabledPages.filter((page) => !book.hookPageIds.has(page.id)),
)

function onConfirm() {
    if (!book.isHookDirty) return
    book.saveHook()
}
</script>

<template>
    <!-- 左页：只列启用判据的 Hook 名单 -->
    <BookSheet side="left" head-right="第 04 章 · HOOK" foot-left="04 / 05" foot-right="开关只动 Hook 层">
        <div class="qb-hook-left">
            <header class="qb-hook-hero">
                <p class="qb-eyebrow">STOP HOOK · 收工那一刻</p>
                <h1 class="qb-hook-title">收工自动查哪几条</h1>
                <p class="qb-hook-lead">
                    只决定收工时自动查不查；关掉只停自动拦截，判据还在。
                </p>
            </header>

            <div class="qb-hook-stats" aria-label="当前检查数量">
                <div class="qb-hs-item">
                    <b>{{ book.enabledPages.length }}</b>
                    <span>手动体检</span>
                </div>
                <span class="qb-hs-x" aria-hidden="true">·</span>
                <div class="qb-hs-item">
                    <b>{{ book.hookPages.length }}</b>
                    <span>收工自动拦</span>
                </div>
            </div>

            <div v-if="book.hookCandidatePages.length" class="qb-hook-list">
                <div v-for="page in book.hookCandidatePages" :key="page.id" class="qb-hook-row"
                    :class="{ 'is-on': book.isHookEnabled(page.id) }">
                    <button type="button" class="qb-htog" role="switch" :aria-checked="book.isHookEnabled(page.id)"
                        :aria-label="`收工自动检查：${page.title}`" @click="book.toggleHook(page.id)">
                        <span class="qb-htog-knob"></span>
                    </button>
                    <span class="qb-hn-no">{{ page.no }}</span>
                    <span class="qb-hn-t" :title="page.title">
                        {{ page.title }}
                    </span>
                    <span class="qb-hn-tag">
                        {{ book.isHookEnabled(page.id) ? '自动' : '只体检' }}
                    </span>
                </div>
            </div>

            <div v-else class="qb-hook-empty">
                <p>没有启用的判据，收工自动检查没有东西可查。</p>
                <button type="button" class="qb-mini-link" @click="emit('navigate', 'criteria')">
                    去判据页打开几条
                </button>
            </div>

            <p v-if="book.disabledPages.length" class="qb-hook-off-note"
                :title="book.disabledPages.map((page) => page.title).join('、')">
                另有 {{ book.disabledPages.length }} 条判据已关，不在这张名单里。
                它们原本的 Hook 勾选会保留，重新启用后自动恢复。
            </p>

            <div class="qb-hook-confirm">
                <span class="qb-hc-state" :class="{ 'is-dirty': book.isHookDirty }">
                    {{
                        book.isHookDirty
                            ? '有改动未保存'
                            : '已保存 · 随时可回来改'
                    }}
                </span>
                <button type="button" class="qb-confirm-btn" :disabled="!book.isHookDirty" @click="onConfirm">
                    确定
                </button>
            </div>
        </div>
    </BookSheet>

    <!-- 右页：交集说明与两份名单 -->
    <BookSheet side="right" head-right="两层怎么配合" foot-left="04 · 右页" foot-right="手动体检 ⊇ 自动拦截">
        <div class="qb-hook-right">
            <div class="qb-r-top">
                <div>
                    <p class="qb-eyebrow">HOW IT WORKS · 交集</p>
                    <h2 class="qb-r-title">Hook 读的是交集</h2>
                </div>
                <div class="qb-seal" aria-hidden="true">
                    <span>钩</span>
                </div>
            </div>

            <p class="qb-r-lead">
                收工那一刻，Hook 只跑「判据启用」和「Hook 启用」都在的条目。
                关掉 Hook 不会删判据，手动体检照常查它。
            </p>

            <div class="qb-formula">
                <div class="qb-fm-row">
                    <span class="qb-fm-k">手动体检</span>
                    <span class="qb-fm-eq">=</span>
                    <span class="qb-fm-v">判据启用</span>
                    <span class="qb-fm-c">{{ book.enabledPages.length }} 条</span>
                </div>
                <div class="qb-fm-row">
                    <span class="qb-fm-k">收工自动</span>
                    <span class="qb-fm-eq">=</span>
                    <span class="qb-fm-v">判据启用 ∩ Hook 启用</span>
                    <span class="qb-fm-c">{{ book.hookPages.length }} 条</span>
                </div>
            </div>

            <h3 class="qb-mini-h">
                此刻会自动拦的 {{ book.hookPages.length }} 条
            </h3>
            <ol class="qb-eff-list">
                <li v-for="page in book.hookPages" :key="page.id">
                    <span class="qb-eff-no">{{ page.no }}</span>
                    <span class="qb-eff-t">{{ page.title }}</span>
                    <span class="qb-eff-tg">
                        {{ STRENGTH_SHORT[page.strength] }}
                    </span>
                </li>
                <li v-if="!book.hookPages.length" class="qb-eff-empty">
                    自动拦截 0 条：Hook 还会跑，但什么都不会拦。
                </li>
            </ol>

            <div class="qb-only-manual">
                <h3 class="qb-mini-h">
                    只体检、不自动拦的 {{ onlyManualPages.length }} 条
                </h3>
                <p v-if="onlyManualPages.length">
                    {{onlyManualPages.map((page) => page.title).join('、')}}
                </p>
                <p v-else>
                    没有。所有启用的判据都在自动拦截名单里。
                </p>
            </div>

            <p class="qb-footnote">
                确定之后随时可以回来改；下次收工检查读的就是这份名单。
            </p>
        </div>
    </BookSheet>
</template>

