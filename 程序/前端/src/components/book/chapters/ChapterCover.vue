<script setup lang="ts">
import { computed } from 'vue'
import { useBookStore } from '@/stores/book'
import BookSheet from '../shell/BookSheet.vue'
import BookRail from '../shell/BookRail.vue'
import type { BookChapterKey } from '@/types/book'

const emit = defineEmits<{
    navigate: [key: BookChapterKey]
}>()

const book = useBookStore()

const coverStats = computed(() => ({
    total: book.pages.length,
    enabled: book.enabledPages.length,
    autoHook: book.hookPages.length,
    neededTools: book.neededTools.length,
    reminders: book.reminders.length,
}))

interface CoverTocItem {
    key: BookChapterKey
    no: string
    label: string
    note: string
}

const coverToc = computed<CoverTocItem[]>(() => [
    { key: 'cover', no: '01', label: '封面', note: '翻开' },
    {
        key: 'criteria',
        no: '02',
        label: '判据',
        note: `${coverStats.value.enabled} / ${coverStats.value.total}`,
    },
    {
        key: 'deps',
        no: '03',
        label: '依赖',
        note: `${coverStats.value.neededTools} 样`,
    },
    {
        key: 'hook',
        no: '04',
        label: 'HOOK',
        note: `${coverStats.value.autoHook} 条`,
    },
    {
        key: 'mine',
        no: '05',
        label: '个性化',
        note: `${coverStats.value.reminders} 条`,
    },
])



</script>

<template>
    <BookSheet
        side="left"
        dark
        centered
        head-right="封面 · 环衬"
        foot-left="01 / 05"
        foot-right="封面 · 环衬"
    >
        <div class="qb-cover-inner">
            <p class="qb-cv-kicker">GRILLAI —— THE BOOK OF QUESTIONS</p>
            <h1 class="qb-cv-title">质疑之书</h1>
            <div class="qb-cv-seal" aria-hidden="true">诘</div>
            <div class="qb-cv-rule" aria-hidden="true"></div>
            <p class="qb-cv-lead">
                vibe coding 之后，别人递给你一份清单，<br />
                我们递给你一本质疑之书。
            </p>

            <p class="qb-cv-toc-label">五章 · 目录</p>
            <nav class="qb-cv-toc" aria-label="质疑之书目录">
                <button
                    v-for="item in coverToc"
                    :key="item.key"
                    type="button"
                    class="qb-cv-toc-item"
                    @click="emit('navigate', item.key)"
                >
                    <span class="qb-cv-toc-no">{{ item.no }}</span>
                    <span class="qb-cv-toc-label-text">{{ item.label }}</span>
                    <span class="qb-cv-toc-note">{{ item.note }}</span>
                </button>
            </nav>
        </div>
    </BookSheet>

    <BookSheet
        side="right"
        head-right="BEFORE YOU OPEN · 读法"
        foot-left="01 · 右页"
        foot-right="质疑之书 · 五章"
    >
        <div class="qb-cv-right">
            <p class="qb-eyebrow">BEFORE YOU OPEN · 读法</p>
            <h2 class="qb-cv-right-title">两层开关，各管一层</h2>
            <p class="qb-cv-right-lead">
                判据决定“这条还查不查”，Hook 只决定“收工时自动查不查”。
                关掉 Hook 不会关掉判据，手动体检照常进行。
            </p>

            <div class="qb-cv-stats" aria-label="当前状态">
                <div class="qb-cv-stat">
                    <b>{{ coverStats.total }}</b>
                    <span>页判据</span>
                </div>
                <div class="qb-cv-stat">
                    <b>{{ coverStats.enabled }}</b>
                    <span>条启用</span>
                </div>
                <div class="qb-cv-stat is-accent">
                    <b>{{ coverStats.autoHook }}</b>
                    <span>条自动拦截</span>
                </div>
            </div>

            <div class="qb-cv-matrix">
                <article class="qb-cv-cell">
                    <h3>手动体检</h3>
                    <p class="qb-cv-formula">= 判据启用</p>
                    <p>你点下检查时，用的就是这一层。</p>
                </article>
                <article class="qb-cv-cell is-accent">
                    <h3>收工自动</h3>
                    <p class="qb-cv-formula">= 判据启用 ∩ Hook 启用</p>
                    <p>两边都开着，Stop hook 才会拦住 AI。</p>
                </article>
                <article class="qb-cv-cell">
                    <h3>关掉 Hook</h3>
                    <p class="qb-cv-formula">只停自动拦截</p>
                    <p>判据还在，手动体检和依赖需求都不受影响。</p>
                </article>
                <article class="qb-cv-cell">
                    <h3>关掉判据</h3>
                    <p class="qb-cv-formula">两边都不用它</p>
                    <p>不删除；Hook 里的勾选会保留，重开就恢复。</p>
                </article>
            </div>
        </div>
    </BookSheet>
</template>

<style scoped>
/* =========================================================
   01 封面章 · 只属于封面
   书页外壳/纸张/页眉页脚由 BookSheet + shell/book.css 提供
   ========================================================= */

/* 左页 */

.qb-cover-inner {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 100%;
    padding: 4px 0;
    text-align: center;
}

.qb-cv-kicker {
    margin: 0 0 10px;
    font-family: var(--qb-mono);
    font-size: 8.5px;
    letter-spacing: .16em;
    color: var(--qb-cover-ink-2);
}

.qb-cv-title {
    margin: 0;
    font-family: var(--qb-serif);
    font-weight: 500;
    font-size: clamp(32px, 3.4vw, 44px);
    line-height: 1.15;
    letter-spacing: .16em;
    color: var(--qb-cover-bright);
    text-indent: .16em;
}

.qb-cv-seal {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    margin: 12px 0 10px;
    border: 1px solid rgba(207, 198, 180, .42);
    border-radius: 2px;
    font-family: var(--qb-serif);
    font-size: 15px;
    line-height: 1;
    color: var(--qb-cover-bright);
    box-shadow:
        inset 0 0 0 2px rgba(43, 38, 32, .9),
        inset 0 0 0 3px rgba(207, 198, 180, .16);
}

.qb-cv-rule {
    width: 32px;
    height: 1px;
    margin-bottom: 11px;
    background: var(--qb-red);
}

.qb-cv-lead {
    margin: 0 0 16px;
    font-family: var(--qb-serif);
    font-size: 11.5px;
    line-height: 1.9;
    color: var(--qb-cover-ink);
}

.qb-cv-toc-label {
    margin: 0 0 6px;
    font-family: var(--qb-mono);
    font-size: 8px;
    letter-spacing: .18em;
    color: var(--qb-cover-ink-2);
}

.qb-cv-toc {
    width: 100%;
    max-width: 250px;
    border-top: 1px solid rgba(207, 198, 180, .18);
}

.qb-cv-toc-item {
    display: grid;
    grid-template-columns: 26px 1fr auto;
    align-items: center;
    width: 100%;
    padding: 5px 4px;
    border: 0;
    border-bottom: 1px solid rgba(207, 198, 180, .12);
    background: transparent;
    color: var(--qb-cover-ink);
    text-align: left;
    cursor: pointer;
    transition: background-color .18s ease, color .18s ease;
}

.qb-cv-toc-item:hover {
    background: rgba(255, 255, 255, .05);
    color: var(--qb-cover-bright);
}

.qb-cv-toc-no {
    font-family: var(--qb-mono);
    font-size: 8px;
    letter-spacing: .08em;
    color: var(--qb-cover-ink-2);
}

.qb-cv-toc-label-text {
    font-family: var(--qb-serif);
    font-size: 12px;
    letter-spacing: .12em;
}

.qb-cv-toc-note {
    font-family: var(--qb-mono);
    font-size: 8px;
    color: var(--qb-cover-ink-2);
}

.qb-cv-toc-item:hover .qb-cv-toc-note {
    color: #d48a72;
}

/* 右页 */

.qb-cv-right {
    display: flex;
    flex-direction: column;
    padding-top: 2px;
}

.qb-cv-right-title {
    margin: 6px 0 8px;
    font-family: var(--qb-serif);
    font-weight: 500;
    font-size: clamp(21px, 2.2vw, 26px);
    line-height: 1.3;
    letter-spacing: .08em;
    color: var(--qb-ink);
}

.qb-cv-right-lead {
    margin: 0 0 14px;
    font-size: 11.5px;
    line-height: 1.85;
    color: var(--qb-ink-3);
    text-wrap: pretty;
}

.qb-cv-stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    margin-bottom: 14px;
    border-top: 1px solid var(--qb-rule-firm);
    border-bottom: 1px solid var(--qb-rule-firm);
}

.qb-cv-stat {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 8px 4px 7px;
    border-left: 1px solid var(--qb-rule);
}

.qb-cv-stat:first-child {
    border-left: 0;
}

.qb-cv-stat b {
    font-family: var(--qb-serif);
    font-weight: 500;
    font-size: 22px;
    line-height: 1.1;
    color: var(--qb-ink);
}

.qb-cv-stat span {
    font-family: var(--qb-mono);
    font-size: 8px;
    letter-spacing: .08em;
    color: var(--qb-ink-4);
}

.qb-cv-stat.is-accent b {
    color: var(--qb-red);
}

.qb-cv-matrix {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1px;
    border: 1px solid var(--qb-rule);
    background: var(--qb-rule);
}

.qb-cv-cell {
    padding: 9px 10px 10px;
    background: var(--qb-paper);
}

.qb-cv-cell.is-accent {
    background: #f6efe4;
}

.qb-cv-cell h3 {
    margin: 0 0 3px;
    font-family: var(--qb-serif);
    font-weight: 600;
    font-size: 12px;
    letter-spacing: .08em;
    color: var(--qb-ink);
}

.qb-cv-formula {
    margin: 0 0 5px;
    font-family: var(--qb-mono);
    font-size: 9px;
    line-height: 1.55;
    color: var(--qb-red);
}

.qb-cv-cell p:last-child {
    margin: 0;
    font-size: 10px;
    line-height: 1.7;
    color: var(--qb-ink-3);
    text-wrap: pretty;
}

@media (max-width: 980px) {
    .qb-cover-inner {
        padding: 8px 0 4px;
    }

    .qb-cv-right {
        padding-bottom: 4px;
    }
}
</style>
