<script setup lang="ts">

import { computed, onBeforeUnmount, onMounted, ref, watch, type Component } from 'vue'
import BookShell from '@/components/book/shell/BookShell.vue'
import ChapterCover from '@/components/book/chapters/ChapterCover.vue'
import ChapterCriteria from '@/components/book/chapters/ChapterCriteria.vue'
import ChapterDeps from '@/components/book/chapters/ChapterDeps.vue'
import ChapterHook from '@/components/book/chapters/ChapterHook.vue'
import ChapterMine from '@/components/book/chapters/ChapterMine.vue'
import { useBookStore } from '@/stores/book'
import BookConfigState from '@/components/book/shell/BookConfigState.vue'
import { useRoute, useRouter } from 'vue-router'
import type { BookChapter, BookChapterKey } from '@/types/book'

const book = useBookStore()
const route = useRoute()
const router = useRouter()


// 五章顺序 = 页签顺序 = 翻页顺序
const CHAPTERS: readonly BookChapter[] = [
    { key: 'cover', label: '封面' },
    { key: 'criteria', label: '判据' },
    { key: 'deps', label: '依赖' },
    { key: 'hook', label: 'HOOK' },
    { key: 'mine', label: '个性化' },
]

const chapterKeys = new Set<BookChapterKey>(
    CHAPTERS.map((item) => item.key),
)

/** 查询参数转章节 */
function chapterFromQuery(value: unknown): BookChapterKey {
    //排除重复的 query key 
    const raw = Array.isArray(value) ? value[0] : value
    //返回合法 key ，未知值回退封面
    return typeof raw === 'string' && chapterKeys.has(raw as BookChapterKey)
        ? (raw as BookChapterKey)
        : 'cover'
}

const chapter = ref<BookChapterKey>(chapterFromQuery(route.query.chapter))
// 已迁移完成的正式章节；其余章节先由 ChapterPending 占位
const CHAPTER_VIEWS: Partial<Record<BookChapterKey, Component>> = {
    cover: ChapterCover,
    criteria: ChapterCriteria,
    deps: ChapterDeps,
    hook: ChapterHook,
    mine: ChapterMine
}

const chapterIndex = computed(() => CHAPTERS.findIndex((c) => c.key === chapter.value))
const atFirst = computed(() => chapterIndex.value <= 0)
const atLast = computed(() => chapterIndex.value >= CHAPTERS.length - 1)
const currentChapter = computed(() => CHAPTER_VIEWS[chapter.value] ?? null)

/** 章节状态与 URL 同步：封面不带参数，其余章节写 ?chapter=... */

function openChapter(key: BookChapterKey) {
    if (key === chapter.value) return

    chapter.value = key
    const query = { ...route.query }

    if (key === 'cover') delete query.chapter
    else query.chapter = key

    void router.replace({ name: 'book', query })
}

function go(key: string) {
    const found = CHAPTERS.find((c) => c.key === key)
    if (!found) return   // 点当前章不重复渲染
    openChapter(found.key)
}

function step(delta: number) {
    const next = CHAPTERS[chapterIndex.value + delta]
    if (!next) return                                   // 首尾之外不绕回，按钮也会禁用
    openChapter(next.key)
}
function onKeydown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return

    if (!book.configReady) return


    const target = e.target as HTMLElement | null
    const tag = target?.tagName?.toLowerCase() ?? ''
    // 输入框里的左右键是移动光标，不翻章
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return
    if (target?.isContentEditable) return

    if (e.key === 'ArrowLeft' || e.key === 'q' || e.key === 'Q') {
        e.preventDefault()
        step(-1)
    } else if (e.key === 'ArrowRight' || e.key === 'e' || e.key === 'E') {
        e.preventDefault()
        step(1)
    }
}

// 监听浏览器前进、后退或外部改变查询参数
watch(
    () => route.query.chapter,
    (value) => {
        if (route.name !== 'book') return
        //“地址栏值 → 合法章节”
        const raw = Array.isArray(value) ? value[0] : value
        const next = chapterFromQuery(raw)
        chapter.value = next

        // 参数统一规范化
        const canonical = next === 'cover' ? undefined : next
        if (raw === canonical) return

        const query = { ...route.query }
        if (canonical === undefined) delete query.chapter
        else query.chapter = canonical

        void router.replace({ name: 'book', query })
    },
)

//组件挂载后开始监听
onMounted(() => {
    document.addEventListener('keydown', onKeydown)
    void book.loadConfig()
    void book.loadTools()
    void book.loadLastCheck()
    void book.loadReminders()
})
//组件销毁前立刻解绑
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))

</script>

<template>
    <BookConfigState v-if="!book.configReady" :loading="book.configLoading" :error="book.configError"
        @retry="book.loadConfig" />

    <BookShell v-else :chapters="CHAPTERS" :current="chapter" :at-first="atFirst" :at-last="atLast" @pick="go"
        @prev="step(-1)" @next="step(1)">
        <!-- key 让换章时重新挂载，滚动位置、选中项自然回到初始 -->
        <component :is="currentChapter" :key="chapter" @navigate="go" />
    </BookShell>
</template>