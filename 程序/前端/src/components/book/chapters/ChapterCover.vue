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

type MatrixMark = 'on' | 'off' | 'any'

interface MatrixRow {
    criterion: MatrixMark
    criterionText: string
    hook: MatrixMark
    hookText: string
    manual: boolean
    manualText: string
    auto: boolean
    autoText: string
    result: string
}

/** 两层开关配合的读法表：概念固定，不随演示数据变化 */
const MATRIX_ROWS: readonly MatrixRow[] = [
    {
        criterion: 'on',
        criterionText: '开',
        hook: 'on',
        hookText: '开',
        manual: true,
        manualText: '查',
        auto: true,
        autoText: '查',
        result: '两层都生效',
    },
    {
        criterion: 'on',
        criterionText: '开',
        hook: 'off',
        hookText: '关',
        manual: true,
        manualText: '查',
        auto: false,
        autoText: '不查',
        result: '只体检，不自动',
    },
    {
        criterion: 'off',
        criterionText: '关',
        hook: 'any',
        hookText: '任意',
        manual: false,
        manualText: '不查',
        auto: false,
        autoText: '不查',
        result: '连体检也不用',
    },
]
</script>


<template>
    <!-- 封面左页：深色环衬、左对齐书名与目录 -->
    <BookSheet side="left" dark centered head-right="封面 · 环衬" foot-left="01 / 05" foot-right="质疑之书">
        <div class="qb-cover-inner">
            <p class="qb-cv-kicker">GRILLAI —— THE BOOK OF QUESTIONS</p>
            <h1 class="qb-cv-title">质疑之书</h1>
            <div class="qb-cv-seal" aria-hidden="true">诘</div>
            <div class="qb-cv-rule" aria-hidden="true"></div>
            <p class="qb-cv-lead">
                vibe coding 之后，别人递给你一份清单，<br />
                我们递给你一本质疑之书。
            </p>

            <p class="qb-cv-toc-label">五章</p>
            <ol class="qb-cv-toc">
                <li v-for="item in coverToc" :key="item.key">
                    <button type="button" :class="{ 'is-on': item.key === 'cover' }"
                        @click="emit('navigate', item.key)">
                        <span class="n">{{ item.no }}</span>
                        <span class="t">{{ item.label }}</span>
                        <span class="s">{{ item.note }}</span>
                    </button>
                </li>
            </ol>

            <div class="qb-cv-foot">
                <p class="qb-cv-quote">“不承诺安全，只承诺知情。”</p>
                <button type="button" class="qb-btn-paper" @click="emit('navigate', 'criteria')">
                    翻开这本书 <span aria-hidden="true">→</span>
                </button>
            </div>
        </div>
    </BookSheet>

    <!-- 封面右页：读法说明 -->
    <BookSheet side="right" head-right="读法 · 两层开关" foot-left="两侧书签可翻页" foot-right="01 / 05">
        <div class="qb-cover-right">
            <div class="qb-cr-top">
                <div class="qb-cr-head">
                    <p class="qb-r-eyebrow">BEFORE YOU OPEN · 读法</p>
                    <h2 class="qb-r-title">怎么读这本书</h2>
                </div>
                <div class="qb-seal" aria-hidden="true">
                    <span>读</span>
                </div>
            </div>

            <p class="qb-r-lead">
                十条判据，每页六段：前三段给人，后两段给机器。
                两层开关彼此独立——关掉 Hook 只停自动拦截，关掉判据才连手动体检一起停。
            </p>

            <div class="qb-matrix" role="table" aria-label="两层开关的配合">
                <div class="qb-mx-row qb-mx-head" role="row">
                    <span role="columnheader">判据</span>
                    <span role="columnheader">Hook</span>
                    <span role="columnheader">手动体检</span>
                    <span role="columnheader">收工自动</span>
                    <span role="columnheader">结果</span>
                </div>
                <div v-for="row in MATRIX_ROWS" :key="row.result" class="qb-mx-row" role="row">
                    <span class="qb-mx-cell" role="cell">
                        <i class="qb-mx-ic" :class="`is-${row.criterion}`"></i>
                        {{ row.criterionText }}
                    </span>
                    <span class="qb-mx-cell" role="cell">
                        <i class="qb-mx-ic" :class="`is-${row.hook}`"></i>
                        {{ row.hookText }}
                    </span>
                    <span role="cell" :class="row.manual ? 'qb-mx-yes' : 'qb-mx-not'">
                        {{ row.manualText }}
                    </span>
                    <span role="cell" :class="row.auto ? 'qb-mx-yes' : 'qb-mx-not'">
                        {{ row.autoText }}
                    </span>
                    <span class="qb-mx-why" role="cell">{{ row.result }}</span>
                </div>
            </div>

            <div class="qb-stat-row" aria-label="当前状态">
                <div>
                    <b>{{ coverStats.total }}</b>
                    <span>页书页</span>
                </div>
                <div>
                    <b>{{ coverStats.enabled }}</b>
                    <span>条启用的判据</span>
                </div>
                <div>
                    <b>{{ coverStats.autoHook }}</b>
                    <span>条自动拦截</span>
                </div>
            </div>

            <div class="qb-cta-row">
                <button type="button" class="qb-btn-ink" @click="emit('navigate', 'criteria')">
                    翻开判据 <span aria-hidden="true">→</span>
                </button>
                <button type="button" class="qb-cr-link" @click="emit('navigate', 'deps')">
                    先看依赖命令
                </button>
                <button type="button" class="qb-cr-link" @click="emit('navigate', 'hook')">
                    看 Hook 名单
                </button>
            </div>

            <p class="qb-footnote">
                关掉任何一条都不会删除数据，只是不再使用它。
                Hook 层的开关不会改写判据层。
            </p>
        </div>

        <template #rail>
            <BookRail />
        </template>
    </BookSheet>
</template>

<style scoped>
/* =========================================================
   01 封面章 · 只属于封面
   书页外壳/纸张/页眉页脚由 BookSheet + shell/book.css 提供
   ========================================================= */

/* ---------- 左页：封面 ---------- */

.qb-cover-inner {
    position: relative;
    flex: 1;
    display: flex;
    flex-direction: column;
    width: 100%;
    min-height: 100%;
}

.qb-cv-kicker {
    margin: 0;
    padding-right: 52px;
    font-family: var(--qb-mono);
    font-size: 9px;
    letter-spacing: .2em;
    line-height: 1.6;
    color: var(--qb-cover-ink-2);
}

.qb-cv-title {
    margin: 10px 0 0;
    font-family: var(--qb-serif);
    font-weight: 500;
    font-size: clamp(34px, 4vw, 44px);
    line-height: 1.14;
    letter-spacing: .12em;
    color: var(--qb-cover-bright);
}

/* 红色方印：在右上角，不在标题下 */
.qb-cv-seal {
    position: absolute;
    top: 0;
    right: 0;
    width: 40px;
    height: 40px;
    display: grid;
    place-items: center;
    border: 1.5px solid rgba(214, 98, 74, .88);
    border-radius: 2px;
    color: #e39a86;
    font-family: var(--qb-serif);
    font-size: 18px;
    line-height: 1;
    transform: rotate(3deg);
    box-shadow:
        inset 0 0 0 2px var(--qb-cover),
        inset 0 0 0 3px rgba(214, 98, 74, .38);
}

.qb-cv-rule {
    height: 1px;
    margin: 16px 0 13px;
    background: linear-gradient(90deg,
            rgba(207, 198, 180, .42),
            rgba(207, 198, 180, .04));
}

.qb-cv-lead {
    margin: 0;
    font-size: 12.5px;
    line-height: 1.85;
    color: var(--qb-cover-ink);
    text-wrap: pretty;
}
.qb-cv-toc-label {
    margin: 18px 0 5px;
    font-family: var(--qb-mono);
    font-size: 8.5px;
    letter-spacing: .22em;
    color: var(--qb-cover-ink-2);
}

.qb-cv-toc {
    list-style: none;
    margin: 0;
    padding: 0;
}

.qb-cv-toc button {
    position: relative;
    width: 100%;
    display: grid;
    grid-template-columns: 26px 1fr auto;
    align-items: baseline;
    gap: 8px;
    padding: 6px 0;
    border: 0;
    background: none;
    text-align: left;
    font: inherit;
    font-size: 12.5px;
    color: var(--qb-cover-ink-2);
    cursor: pointer;
    transition: color .2s ease;
}

.qb-cv-toc button:hover {
    color: var(--qb-cover-bright);
}

.qb-cv-toc .n {
    font-family: var(--qb-mono);
    font-size: 9px;
    letter-spacing: .06em;
    opacity: .85;
}

.qb-cv-toc .t {
    font-family: var(--qb-serif);
    letter-spacing: .08em;
}

.qb-cv-toc .s {
    font-family: var(--qb-mono);
    font-size: 8.5px;
    letter-spacing: .08em;
    color: var(--qb-cover-ink-2);
}

.qb-cv-toc button.is-on .n {
    color: #e08b76;
    opacity: 1;
}

/* 当前章：封面 */
.qb-cv-toc button.is-on {
    color: var(--qb-cover-bright);
}

.qb-cv-toc button.is-on .n {
    color: #e08b76;
    opacity: 1;
}

.qb-cv-toc button.is-on .s {
    color: var(--qb-cover-ink);
}

.qb-cv-toc button.is-on::before {
    content: "";
    position: absolute;
    left: -11px;
    top: 7px;
    width: 2px;
    height: 15px;
    background: #c9523c;
}

/* 底部：引语 + 翻开按钮 */
.qb-cv-foot {
    margin-top: auto;
    padding-top: 14px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    border-top: 1px solid rgba(207, 198, 180, .16);
}

.qb-cv-quote {
    margin: 0;
    font-family: var(--qb-serif);
    font-size: 11.5px;
    letter-spacing: .04em;
    color: var(--qb-cover-ink-2);
    text-wrap: pretty;
}

.qb-btn-paper {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    flex: none;
    padding: 8px 18px;
    border: 1px solid rgba(207, 198, 180, .55);
    background: transparent;
    color: var(--qb-cover-bright);
    font-family: var(--qb-serif);
    font-size: 13px;
    letter-spacing: .08em;
    cursor: pointer;
    transition:
        background-color .18s ease,
        color .18s ease,
        border-color .18s ease;
}

.qb-btn-paper:hover {
    background: var(--qb-cover-bright);
    color: var(--qb-ink);
    border-color: var(--qb-cover-bright);
}

/* ---------- 右页：怎么读这本书 ---------- */

.qb-cover-right {
    display: flex;
    flex-direction: column;
    padding-bottom: 2px;
}

.qb-cr-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 14px;
}

.qb-cr-head {
    min-width: 0;
}

.qb-r-eyebrow {
    margin: 0;
    font-family: var(--qb-mono);
    font-size: 9.5px;
    letter-spacing: .16em;
    line-height: 1.5;
    color: var(--qb-ink-4);
}

.qb-r-title {
    margin: 3px 0 0;
    font-family: var(--qb-serif);
    font-weight: 500;
    font-size: 26px;
    line-height: 1.32;
    letter-spacing: .04em;
    color: var(--qb-ink);
    text-wrap: pretty;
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

.qb-r-lead {
    margin: 9px 0 0;
    font-size: 12.5px;
    line-height: 1.82;
    color: var(--qb-ink-2);
    text-wrap: pretty;
}

/* 读法矩阵 */
.qb-matrix {
    margin-top: 14px;
    border-top: 1px solid var(--qb-rule-firm);
    border-bottom: 1px solid var(--qb-rule-firm);
}

.qb-mx-row {
    display: grid;
    grid-template-columns: 54px 54px 64px 64px 1fr;
    align-items: center;
    gap: 4px;
    padding: 8px 0;
    border-bottom: 1px solid var(--qb-rule);
    font-size: 12px;
    color: var(--qb-ink-2);
}

.qb-mx-row:last-child {
    border-bottom: 0;
}

.qb-mx-row.qb-mx-head {
    padding: 7px 0;
    font-family: var(--qb-mono);
    font-size: 8.5px;
    letter-spacing: .1em;
    color: var(--qb-ink-4);
}

.qb-mx-cell {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    white-space: nowrap;
}

.qb-mx-ic {
    flex: none;
    display: inline-block;
    width: 9px;
    height: 9px;
    border: 1px solid var(--qb-rule-firm);
    background: transparent;
    transform: rotate(45deg);
}

.qb-mx-ic.is-on {
    background: var(--qb-ink);
    border-color: var(--qb-ink);
}

.qb-mx-ic.is-off {
    background: transparent;
}

.qb-mx-ic.is-any {
    border-style: dashed;
    background: transparent;
}

.qb-mx-yes {
    color: var(--qb-ink);
    font-weight: 600;
}

.qb-mx-not {
    color: var(--qb-ink-4);
}

.qb-mx-why {
    font-size: 11px;
    color: var(--qb-ink-3);
    white-space: nowrap;
}

/* 三格统计 */
.qb-stat-row {
    display: flex;
    margin-top: 16px;
    border-top: 1px solid var(--qb-rule);
    border-bottom: 1px solid var(--qb-rule);
}

.qb-stat-row > div {
    flex: 1;
    min-width: 0;
    padding: 9px 0 8px;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.qb-stat-row > div + div {
    border-left: 1px solid var(--qb-rule);
    padding-left: 16px;
}

.qb-stat-row b {
    font-family: var(--qb-serif);
    font-weight: 500;
    font-size: 25px;
    line-height: 1.1;
    color: var(--qb-ink);
    font-variant-numeric: tabular-nums;
}

.qb-stat-row span {
    font-family: var(--qb-mono);
    font-size: 8.5px;
    letter-spacing: .1em;
    color: var(--qb-ink-4);
    white-space: nowrap;
}

/* 动作区 */
.qb-cta-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 16px;
    margin-top: 16px;
}

.qb-btn-ink {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 9px 20px;
    border: 1px solid var(--qb-ink);
    background: var(--qb-ink);
    color: var(--qb-paper);
    font-family: var(--qb-serif);
    font-size: 13.5px;
    letter-spacing: .08em;
    cursor: pointer;
    transition: background-color .15s ease, transform .15s ease;
}

.qb-btn-ink:hover {
    background: #34302a;
    border-color: #34302a;
}

.qb-btn-ink:active {
    transform: translateY(1px);
}

.qb-cr-link {
    padding: 0 0 2px;
    border: 0;
    border-bottom: 1px solid var(--qb-rule-firm);
    background: none;
    font: inherit;
    font-size: 12px;
    color: var(--qb-ink-2);
    cursor: pointer;
    white-space: nowrap;
    transition: color .15s ease, border-color .15s ease;
}

.qb-cr-link:hover {
    color: var(--qb-ink);
    border-bottom-color: var(--qb-ink);
}

.qb-footnote {
    margin: 14px 0 0;
    font-size: 11px;
    line-height: 1.75;
    color: var(--qb-ink-4);
    text-wrap: pretty;
}

/* ---------- 响应式 ---------- */

@media (max-width: 980px) {
    .qb-cover-inner {
        min-height: 0;
    }

    .qb-seal {
        width: 34px;
        height: 34px;
        margin-right: 0;
        font-size: 13.5px;
    }

    .qb-cv-seal {
        width: 36px;
        height: 36px;
        font-size: 16px;
    }
}

@media (max-width: 600px) {
    .qb-r-title {
        font-size: 22px;
    }

    .qb-mx-row {
        grid-template-columns: 42px 42px 54px 54px 1fr;
        gap: 4px;
        padding: 7px 0;
        font-size: 11px;
    }

    .qb-mx-row.qb-mx-head {
        font-size: 8px;
        letter-spacing: .04em;
    }

    .qb-mx-why {
        font-size: 10px;
    }

    .qb-stat-row b {
        font-size: 21px;
    }

    .qb-stat-row span {
        font-size: 8px;
        letter-spacing: .04em;
    }

    .qb-stat-row > div + div {
        padding-left: 10px;
    }

    .qb-cv-foot {
        flex-wrap: wrap;
    }
}
</style>

