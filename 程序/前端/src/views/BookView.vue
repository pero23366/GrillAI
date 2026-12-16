<script setup lang="ts">

import { computed, onBeforeUnmount, onMounted, ref, type Component } from 'vue'
import BookShell from '@/components/book/shell/BookShell.vue'
import ChapterCover from '@/components/book/chapters/ChapterCover.vue'
import ChapterPending from '@/components/book/chapters/ChapterPending.vue'
import ChapterCriteria from '@/components/book/chapters/ChapterCriteria.vue'
import ChapterDeps from '@/components/book/chapters/ChapterDeps.vue'
import ChapterHook from '@/components/book/chapters/ChapterHook.vue'
import ChapterMine from '@/components/book/chapters/ChapterMine.vue'
import type { BookChapter, BookChapterKey } from '@/types/book'

// 五章顺序 = 页签顺序 = 翻页顺序
const CHAPTERS: readonly BookChapter[] = [
  { key: 'cover', label: '封面' },
  { key: 'criteria', label: '判据' },
  { key: 'deps', label: '依赖' },
  { key: 'hook', label: 'HOOK' },
  { key: 'mine', label: '个性化' },
] 

const chapter = ref<BookChapterKey>('cover')
// 已迁移完成的正式章节；其余章节先由 ChapterPending 占位
const CHAPTER_VIEWS: Partial<Record<BookChapterKey, Component>> = {
    cover: ChapterCover,
    criteria: ChapterCriteria,
    deps: ChapterDeps,
    hook: ChapterHook,
    mine: ChapterMine
}

const chapterIndex = computed(() => CHAPTERS.findIndex((c) => c.key === chapter.value))
const indexText = computed(() => String(chapterIndex.value + 1).padStart(2, '0'))
const atFirst = computed(() => chapterIndex.value <= 0)
const atLast = computed(() => chapterIndex.value >= CHAPTERS.length - 1)
const currentChapter = computed(() => CHAPTER_VIEWS[chapter.value] ?? null)
const pendingLabel = computed(() => CHAPTERS[chapterIndex.value]?.label ?? '')
function go(key: string) {
  const found = CHAPTERS.find((c) => c.key === key)
  if (!found || found.key === chapter.value) return   // 点当前章不重复渲染
  chapter.value = found.key
}

function step(delta: number) {
  const next = CHAPTERS[chapterIndex.value + delta]
  if (!next) return                                   // 首尾之外不绕回，按钮也会禁用
  chapter.value = next.key
}
function onKeydown(e: KeyboardEvent) {
   if (e.metaKey || e.ctrlKey || e.altKey) return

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
//组件挂载后开始监听
onMounted(() => document.addEventListener('keydown', onKeydown))
//组件销毁前立刻解绑
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))

</script>

<template>
    <BookShell
        :chapters="CHAPTERS"
        :current="chapter"
        :at-first="atFirst"
        :at-last="atLast"
        @pick="go"
        @prev="step(-1)"
        @next="step(1)"
    >
        <!-- key 让换章时重新挂载，滚动位置、选中项自然回到初始 -->
        <component :is="currentChapter" v-if="currentChapter" :key="chapter" @navigate="go" />
        <ChapterPending
            v-else
            :key="`pending-${chapter}`"
            :no="indexText"
            :label="pendingLabel"
        />
    </BookShell>
</template>