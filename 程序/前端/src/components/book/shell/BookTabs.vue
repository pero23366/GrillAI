<script setup lang="ts">
import type { BookChapter, BookChapterKey } from '@/types/book'

// 章节顺序、名称由父级传入；组件不自己维护目录
defineProps<{
    chapters: readonly BookChapter[]
    current: BookChapterKey
}>()

const emit = defineEmits<{
    pick: [key: BookChapterKey]
}>()
</script>

<template>
    <nav class="qb-tabs" role="tablist" aria-label="质疑之书章节">
        <button
            v-for="c in chapters"
            :key="c.key"
            type="button"
            class="qb-tab"
            :class="{ 'is-on': c.key === current }"
            role="tab"
            :aria-selected="c.key === current"
            :tabindex="c.key === current ? 0 : -1"
            :title="c.label"
            @click="emit('pick', c.key)"
        >
            <span class="qb-tab-ico" aria-hidden="true">
                <svg
                    v-if="c.key === 'cover'"
                    viewBox="0 0 18 18"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.2"
                    stroke-linejoin="round"
                >
                    <path
                        d="M9 4.2C7.4 3.1 5 2.8 2.5 3.4v10.2c2.5-.6 4.9-.3 6.5.8 1.6-1.1 4-1.4 6.5-.8V3.4C13 2.8 10.6 3.1 9 4.2Z"
                    />
                    <path d="M9 4.2v10.2" />
                </svg>
                <svg
                    v-else-if="c.key === 'criteria'"
                    viewBox="0 0 18 18"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.2"
                    stroke-linejoin="round"
                >
                    <path d="M9 2l7 7-7 7-7-7 7-7Z" />
                    <path d="M9 6l3 3-3 3-3-3 3-3Z" />
                </svg>
                <svg
                    v-else-if="c.key === 'deps'"
                    viewBox="0 0 18 18"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.2"
                    stroke-linejoin="round"
                >
                    <path d="M3 6.2 9 3l6 3.2v5.6L9 15l-6-3.2V6.2Z" />
                    <path d="M3 6.2 9 9.4l6-3.2M9 9.4V15" />
                </svg>
                <svg
                    v-else-if="c.key === 'hook'"
                    viewBox="0 0 18 18"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                >
                    <path d="M10 2.5h5" />
                    <path d="M12.5 2.5v8a3.75 3.75 0 1 1-7.5 0" />
                </svg>
                <svg
                    v-else
                    viewBox="0 0 18 18"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.2"
                    stroke-linejoin="round"
                >
                    <path d="M5 2.5h8v13l-4-3-4 3v-13Z" />
                </svg>
            </span>
            <span class="qb-tab-label">{{ c.label }}</span>
        </button>
    </nav>
</template>

<style scoped>
/* =========================================================
   质疑之书 · 顶部书签页签
   只属于 BookTabs；书壳公共样式在 ./book.css
   ========================================================= */

.qb-tabs {
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    z-index: 7;
    height: 40px;
    display: flex;
    align-items: flex-end;
    gap: 4px;
}

.qb-tab {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    width: 64px;
    height: 35px;
    padding: 3px 4px 4px;
    border: 1px solid rgba(207, 198, 180, .16);
    border-bottom: 0;
    border-radius: 3px 3px 0 0;
    background: linear-gradient(180deg, #3c352c, #2b2620);
    color: #a79d88;
    cursor: pointer;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .06);
    transition:
        transform .2s ease,
        color .2s ease,
        background-color .2s ease;
}

.qb-tab:hover {
    color: var(--qb-cover-bright);
    transform: translateY(-2px);
}

.qb-tab-ico svg {
    width: 15px;
    height: 15px;
}

.qb-tab-label {
    font-family: var(--qb-mono);
    font-size: 8.5px;
    letter-spacing: .08em;
    line-height: 1;
    white-space: nowrap;
}

/* 当前章：纸色页签 + 顶部红线，像从书脊里伸出来 */
.qb-tab.is-on {
    height: 40px;
    background: linear-gradient(180deg, #f7f4ed, #f1ebdd);
    color: var(--qb-ink);
    border-color: rgba(120, 95, 60, .28);
    border-bottom-color: transparent;
    box-shadow:
        inset 0 2px 0 var(--qb-red),
        0 -4px 10px -6px rgba(0, 0, 0, .5);
}

.qb-tab.is-on .qb-tab-label {
    color: var(--qb-ink-2);
}

@media (max-width: 980px) {
    .qb-tabs {
        position: static;
        transform: none;
        height: auto;
        flex-wrap: wrap;
        justify-content: center;
        margin-bottom: 10px;
        gap: 5px;
    }

    .qb-tab {
        height: 36px;
    }

    .qb-tab:hover {
        transform: none;
    }

    .qb-tab.is-on {
        height: 36px;
    }
}

@media (max-width: 600px) {
    .qb-tab {
        width: 56px;
    }

    .qb-tab-label {
        font-size: 8px;
    }
}
</style>
