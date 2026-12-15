<script setup lang="ts">
import BookTabs from './BookTabs.vue'
import './book.css'
import type { BookChapter, BookChapterKey } from '@/types/book'

withDefaults(
    defineProps<{
        chapters: readonly BookChapter[]
        current: BookChapterKey
        /** 当前是第一章：禁用左翻页书签 */
        atFirst?: boolean
        /** 当前是最后一章：禁用右翻页书签 */
        atLast?: boolean
    }>(),
    {
        atFirst: false,
        atLast: false,
    },
)

const emit = defineEmits<{
    pick: [key: BookChapterKey]
    prev: []
    next: []
}>()

// 不在模板里直接转写 $event，类型推断更清楚
function onPick(key: BookChapterKey) {
    emit('pick', key)
}
</script>

<template>
    <div class="qb-desk">
        <div class="qb-book-wrap">
            <BookTabs :chapters="chapters" :current="current" @pick="onPick" />

            <div class="qb-book">
                <!-- 纯装饰层：红书壳、页叠、书脊书签角 -->
                <div class="qb-cover-plate" aria-hidden="true"></div>
                <div class="qb-page-stack" aria-hidden="true"></div>
                <div class="qb-ribbon-bottom" aria-hidden="true"></div>

                <!-- 当前章节直接输出左右两张 BookSheet 作为网格子项 -->
                <div class="qb-spread">
                    <slot />
                </div>
            </div>

            <!-- 左右翻页书签 -->
            <button
                class="qb-flip qb-flip-prev"
                type="button"
                :disabled="atFirst"
                aria-label="上一章"
                title="上一章（← / Q）"
                @click="emit('prev')"
            >
                <svg
                    viewBox="0 0 10 16"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.3"
                    aria-hidden="true"
                >
                    <path d="M8 2 2 8l6 6" />
                </svg>
            </button>

            <button
                class="qb-flip qb-flip-next"
                type="button"
                :disabled="atLast"
                aria-label="下一章"
                title="下一章（→ / E）"
                @click="emit('next')"
            >
                <svg
                    viewBox="0 0 10 16"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.3"
                    aria-hidden="true"
                >
                    <path d="M2 2l6 6-6 6" />
                </svg>
            </button>
        </div>
    </div>
</template>
