<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useBookStore } from '@/stores/book'
import BookSheet from '../shell/BookSheet.vue'
import BookHero from '../shell/BookHero.vue'
import BookRail from '../shell/BookRail.vue'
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

/** 保存成功提示，只显示 1 秒 */
const savedHint = ref(false)
let savedTimer: ReturnType<typeof setTimeout> | null = null
let disposed = false

function clearSavedHint() {
    if (savedTimer) {
        clearTimeout(savedTimer)
        savedTimer = null
    }
    savedHint.value = false
}

async function onConfirm() {
    if (!book.isHookDirty || book.hookSaving) return
    clearSavedHint()

    const ok = await book.saveHook()
    if (!ok || disposed) return

    savedHint.value = true
    savedTimer = setTimeout(() => {
        savedHint.value = false
        savedTimer = null
    }, 1000)
}

/** 改动草稿时清掉旧的成功标记，避免和未保存状态冲突 */
function onToggleHook(id: string) {
    if (book.hookSaving) return
    clearSavedHint()
    book.toggleHook(id)
}

onBeforeUnmount(() => {
    disposed = true
    clearSavedHint()
})

</script>

<template>
    <!-- 左页：只列启用判据的 Hook 名单 -->
    <BookSheet side="left" head-right="第 04 章 · HOOK" foot-left="04 / 05" foot-right="开关只动 Hook 层">
        <div class="qb-hook-left">
            <BookHero eyebrow="STOP HOOK · 收工那一刻" title="收工自动查哪几条" lead="只决定收工时自动查不查；关掉只停自动拦截，判据还在。" />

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
                        :aria-busy="book.hookSaving" :disabled="book.hookSaving" :aria-label="`收工自动检查：${page.title}`"
                        @click="onToggleHook(page.id)">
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
                <span class="qb-hc-state" :class="{
                    'is-dirty': book.isHookDirty && !book.hookSaving,
                    'is-ok':
                        savedHint && !book.isHookDirty && !book.hookSaving,
                }" role="status" aria-live="polite">
                    {{
                        book.hookSaving
                            ? '正在保存…'
                            : book.isHookDirty
                                ? '有改动未保存'
                                : savedHint
                                    ? '已保存到配置 ✓'
                                    : '已保存 · 随时可回来改'
                    }}
                </span>

                <button type="button" class="qb-confirm-btn" :disabled="!book.isHookDirty || book.hookSaving"
                    :aria-busy="book.hookSaving" @click="onConfirm">
                    {{ book.hookSaving ? '保存中…' : '确定' }}
                </button>
            </div>

            <p v-if="book.configError" class="qb-hook-feedback is-error" role="alert">
                保存失败：{{ book.configError }}
            </p>

            <p v-else-if="book.configWarning" class="qb-hook-feedback is-warn" role="status">
                {{ book.configWarning }}
            </p>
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
        <template #rail>
            <BookRail />
        </template>
    </BookSheet>
</template>


<style scoped>
/* =========================================================
   04 HOOK 章 · 只属于 Hook 层
   颜色使用 shell/book.css 的 --qb-* 变量
   ========================================================= */

/* ---------- 左页 ---------- */

.qb-hook-left {
    padding-bottom: 2px;
}

.qb-hook-stats {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 18px;
    margin: 10px 0 8px;
    padding: 6px 0 5px;
    border-top: 1px solid var(--qb-rule-firm);
    border-bottom: 1px solid var(--qb-rule-firm);
}

.qb-hs-item {
    text-align: center;
}

.qb-hs-item b {
    display: block;
    font-family: var(--qb-serif);
    font-weight: 500;
    font-size: 24px;
    line-height: 1.15;
    color: var(--qb-ink);
    font-variant-numeric: tabular-nums;
}

.qb-hs-item span {
    font-family: var(--qb-mono);
    font-size: 8.5px;
    letter-spacing: .1em;
    color: var(--qb-ink-4);
    white-space: nowrap;
}

.qb-hs-x {
    font-family: var(--qb-serif);
    font-size: 16px;
    color: var(--qb-rule-firm);
}

.qb-hook-list {
    border-top: 1px solid var(--qb-rule-firm);
}

.qb-hook-row {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 4.5px 0;
    border-bottom: 1px solid var(--qb-rule);
}

.qb-htog {
    position: relative;
    flex: none;
    width: 32px;
    height: 18px;
    padding: 0;
    border: 1px solid var(--qb-rule-firm);
    border-radius: 18px;
    background: rgba(28, 27, 25, .04);
    cursor: pointer;
    transition: background-color .2s ease, border-color .2s ease;
}

.qb-htog-knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--qb-ink-3);
    transition:
        transform .2s cubic-bezier(.2, .8, .2, 1),
        background-color .2s ease;
}

.qb-hook-row.is-on .qb-htog {
    background: var(--qb-ink);
    border-color: var(--qb-ink);
}

.qb-hook-row.is-on .qb-htog-knob {
    transform: translateX(14px);
    background: var(--qb-paper);
}

.qb-htog:hover {
    border-color: var(--qb-ink-3);
}

.qb-hn-no {
    flex: none;
    width: 17px;
    font-family: var(--qb-mono);
    font-size: 9px;
    color: var(--qb-ink-4);
}

.qb-hn-t {
    flex: 1;
    min-width: 0;
    font-size: 12.5px;
    line-height: 1.5;
    color: var(--qb-ink);
    white-space: nowrap;
    /**不允许换行，强制一行 */
    overflow: hidden;
    /**超出部分裁掉 */
    text-overflow: ellipsis;
    /**在裁切处显示 ... */
}

.qb-hook-row:not(.is-on) .qb-hn-t {
    color: var(--qb-ink-2);
}

.qb-hn-tag {
    flex: none;
    padding: 1px 5px;
    border: 1px solid var(--qb-rule);
    font-family: var(--qb-mono);
    font-size: 8px;
    letter-spacing: .08em;
    color: var(--qb-ink-4);
    white-space: nowrap;
}

.qb-hook-row.is-on .qb-hn-tag {
    color: var(--qb-red);
    border-color: rgba(178, 58, 46, .35);
    background: rgba(178, 58, 46, .055);
}

.qb-hook-empty {
    padding: 20px 10px;
    text-align: center;
    font-size: 12px;
    line-height: 1.8;
    color: var(--qb-ink-4);
}

.qb-hook-empty p {
    margin: 0 0 6px;
}

.qb-hook-off-note {
    margin: 7px 0 0;
    font-size: 10.5px;
    line-height: 1.7;
    color: var(--qb-ink-4);
    text-wrap: pretty;
}

.qb-hook-confirm {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 9px;
}

.qb-hc-state {
    font-family: var(--qb-mono);
    font-size: 9px;
    letter-spacing: .04em;
    color: var(--qb-ink-4);
    line-height: 1.5;
}

.qb-hc-state.is-dirty {
    color: var(--qb-red);
}

.qb-hc-state.is-ok {
    color: #3f6f4a;
    font-weight: 600;
}

.qb-confirm-btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 7px 16px;
    border: 1px solid var(--qb-ink);
    background: var(--qb-ink);
    color: var(--qb-paper);
    font-family: var(--qb-serif);
    font-size: 12.5px;
    letter-spacing: .08em;
    cursor: pointer;
    transition: background-color .15s ease, opacity .15s ease;
}

.qb-confirm-btn:hover:not(:disabled) {
    background: #34302a;
    border-color: #34302a;
}

.qb-confirm-btn:disabled {
    opacity: .35;
    cursor: default;
}

/* ---------- 保存反馈 ---------- */

.qb-hook-feedback {
    margin: 8px 0 0;
    padding: 7px 9px;
    border-left: 2px solid var(--qb-rule-firm);
    font-size: 11px;
    line-height: 1.65;
    overflow-wrap: anywhere;
    text-wrap: pretty;
}

.qb-hook-feedback.is-error {
    border-left-color: var(--qb-red);
    background: rgba(178, 58, 46, .055);
    color: var(--qb-red);
}

.qb-hook-feedback.is-warn {
    border-left-color: var(--qb-yellow);
    background: rgba(138, 109, 31, .07);
    color: var(--qb-ink-3);
}

/* ---------- 右页 ---------- */

.qb-hook-right {
    padding-bottom: 2px;
}

.qb-r-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 14px;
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

/* 公式 */
.qb-formula {
    margin-top: 13px;
    border-top: 1px solid var(--qb-rule-firm);
    border-bottom: 1px solid var(--qb-rule-firm);
}

.qb-fm-row {
    display: flex;
    align-items: baseline;
    gap: 8px;
    padding: 8px 0;
    font-size: 12px;
    color: var(--qb-ink-2);
}

.qb-fm-row+.qb-fm-row {
    border-top: 1px solid var(--qb-rule);
}

.qb-fm-k {
    flex: none;
    width: 56px;
    font-family: var(--qb-mono);
    font-size: 9px;
    letter-spacing: .08em;
    color: var(--qb-ink-4);
}

.qb-fm-eq {
    color: var(--qb-ink-4);
    font-family: var(--qb-mono);
    font-size: 11px;
}

.qb-fm-v {
    color: var(--qb-ink);
}

.qb-fm-c {
    margin-left: auto;
    font-family: var(--qb-mono);
    font-size: 10px;
    letter-spacing: .04em;
    color: var(--qb-red);
    white-space: nowrap;
}

.qb-mini-h {
    margin: 0 0 6px;
    font-family: var(--qb-mono);
    font-size: 9px;
    font-weight: 400;
    letter-spacing: .16em;
    color: var(--qb-ink-4);
}

.qb-hook-right .qb-mini-h:first-of-type {
    margin-top: 16px;
}

.qb-eff-list {
    list-style: none;
    padding: 0;
    margin: 2px 0 0;
    border-top: 1px solid var(--qb-rule-firm);
}

.qb-eff-list li {
    display: flex;
    align-items: baseline;
    gap: 10px;
    padding: 6px 0;
    border-bottom: 1px solid var(--qb-rule);
    font-size: 12.5px;
    line-height: 1.6;
}

.qb-eff-no {
    flex: none;
    font-family: var(--qb-mono);
    font-size: 9px;
    color: var(--qb-red);
}

.qb-eff-t {
    flex: 1;
    min-width: 0;
    color: var(--qb-ink);
}

.qb-eff-tg {
    flex: none;
    font-family: var(--qb-mono);
    font-size: 8px;
    letter-spacing: .08em;
    color: var(--qb-ink-4);
}

.qb-eff-list li.qb-eff-empty {
    display: block;
    padding: 12px 0;
    font-size: 12px;
    color: var(--qb-ink-3);
    text-align: center;
}

.qb-only-manual {
    margin-top: 14px;
}

.qb-only-manual p {
    margin: 0;
    font-size: 11.5px;
    line-height: 1.75;
    color: var(--qb-ink-3);
    text-wrap: pretty;
}

.qb-footnote {
    margin: 14px 0 0;
    font-size: 11px;
    line-height: 1.75;
    color: var(--qb-ink-4);
    text-wrap: pretty;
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
}

.qb-mini-link:hover {
    color: var(--qb-ink);
    border-bottom-color: var(--qb-ink);
}

@media (max-width: 600px) {
    .qb-hook-title {
        font-size: 21px;
    }

    .qb-hook-lead {
        font-size: 11.5px;
    }

    .qb-r-title {
        font-size: 22px;
    }

    .qb-fm-row {
        flex-wrap: wrap;
    }

    .qb-fm-c {
        margin-left: 0;
    }
}
</style>
