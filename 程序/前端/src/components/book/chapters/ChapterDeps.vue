<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useBookStore } from '@/stores/book'
import { copyText } from '@/utils/clipboard'
import { INSTALL } from '@/utils/installCommands'
import BookSheet from '../shell/BookSheet.vue'
import BookHero from '../shell/BookHero.vue'
import BookRail from '../shell/BookRail.vue'
import type { BookChapterKey, BookToolId, BookToolState } from '@/types/book'
import { hasInstallBridge, pasteInstall } from '@/api/install'

const emit = defineEmits<{
    navigate: [key: BookChapterKey]
}>()

const book = useBookStore()

/* ---------- 左页：工具清单 ---------- */

const TOOL_MARK: Record<BookToolId, string> = {
    node: 'N',
    git: 'G',
    npm: 'n',
}

function needCount(id: BookToolId): number {
    return book.toolNeedCount(id)
}

function isNeeded(tool: BookToolState): boolean {
    return needCount(tool.id) > 0 || isCliTool(tool)
}

function statusText(tool: BookToolState): string {
    if (!book.toolsReady) {
        if (book.toolsLoading) return '检测中…'
        return book.toolsError ? '检测失败' : '未检测'
    }

    if (tool.id === 'node') return tool.installed ? '自带' : '未安装'
    return tool.installed ? '已安装' : '未安装'
}

function toolWhy(id: BookToolId): string {
    const n = needCount(id)
    if (n === 0) return '当前没有启用的判据需要它。'
    switch (id) {
        case 'node':
            return `${n} 条启用的判据由它执行，随软件自带。`
        case 'git':
            return n > 0
                ? `${n} 条启用的判据查 .env 是否被提交；收工 hook 也由 Git Bash 执行。`
                : '装 CodeBuddy CLI 和收工 hook（Git Bash）都需要它。'
        case 'npm':
            return n > 0
                ? `${n} 条启用的判据查依赖里有没有已知漏洞。`
                : '配置页装 CodeBuddy CLI 要用 npm。'
    }
}

function isCliTool(tool: BookToolState): boolean {
    return tool.id === 'npm' || tool.id === 'git'
}

function needText(tool: BookToolState): string {
    const n = needCount(tool.id)
    if (n > 0) return `当前 ${n} 条启用的判据需要它`
    if (isCliTool(tool)) return '配置页安装 CodeBuddy CLI 也需要它'
    return '当前没有启用的判据需要它'
}


/* ---------- 右页：安装卡 ---------- */

interface InstallCard {
    id: 'git' | 'npm'
    label: string
    command: string
    check: string
    note?: string
    need: number
}

const installCards = computed<InstallCard[]>(() => {
    if (!book.toolsReady) return []
    return book.tools.flatMap((tool) => {
        if (tool.id !== 'git' && tool.id !== 'npm') return []
        const spec = INSTALL[tool.id]
        if (!spec || tool.installed) return []
        const need = needCount(tool.id)
        if (need === 0 && !isCliTool(tool)) return []
        return [{
            id: tool.id,
            label: spec.label,
            command: spec.command,
            check: spec.check,
            note: spec.note,
            need,
        }]
    })
})

function needLabel(card: InstallCard): string {
    return card.need > 0 ? `${card.need} 条启用的判据需要` : '配置页安装 CLI 需要'
}

const rightHead = computed(() => {
    if (!book.toolsReady) {
        return book.toolsLoading ? '检测 · 正在检查本机' : '检测 · 还没有结果'
    }
    return installCards.value.length
        ? '安装命令 · 复制即用'
        : '安装命令 · 没有缺的'
})

/* ---------- 动作 ---------- */

const copied = ref<{ key: string; ok: boolean } | null>(null)
let copyTimer: ReturnType<typeof setTimeout> | null = null

async function copyCommand(key: string, command: string) {
    const ok = await copyText(command)
    copied.value = { key, ok }
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
        copied.value = null
        copyTimer = null
    }, 2400)
}

function copyLabel(key: string, fallback = '复制'): string {
    if (copied.value?.key !== key) return fallback
    return copied.value.ok ? '已复制' : '复制失败'
}

const canPaste = hasInstallBridge()
const pasteBusy = ref<string | null>(null)
const pasteState = ref<{ id: string; ok: boolean; message?: string } | null>(null)

async function pasteInstallCard(card: InstallCard) {
    if (pasteBusy.value) return
    pasteBusy.value = card.id
    pasteState.value = null
    const res = await pasteInstall(card.id)
    pasteBusy.value = null
    pasteState.value = { id: card.id, ok: res.ok, message: res.message }
}


const recheckOk = ref(false)
let recheckTimer: ReturnType<typeof setTimeout> | null = null

async function recheck() {
    if (book.toolsLoading) return
    recheckOk.value = false
    if (recheckTimer) {
        clearTimeout(recheckTimer)
        recheckTimer = null
    }

    const ok = await book.recheckTools()
    if (!ok) return          // 失败时不显示“已重新检测”，错误由 store 的 toolsError 呈现
    recheckOk.value = true
    recheckTimer = setTimeout(() => {
        recheckOk.value = false
        recheckTimer = null
    }, 1600)
}

onBeforeUnmount(() => {
    if (copyTimer) clearTimeout(copyTimer)
    if (recheckTimer) clearTimeout(recheckTimer)
})
</script>

<template>
    <!-- 左页：当前需要哪些工具 -->
    <BookSheet side="left" head-right="第 03 章 · 依赖" foot-left="03 / 05" foot-right="依赖随判据增减">
        <div class="qb-deps-left">
            <BookHero eyebrow="TOOLS · 拿什么去查" title="依赖" lead="按此刻启用的判据算。关掉判据，这里跟着少；关掉 Hook 不会。" />

            <div class="qb-dep-stats">
                <div>
                    <b>{{ book.enabledPages.length }}</b>
                    <span>启用的判据</span>
                </div>
                <div>
                    <b>{{ book.neededTools.length }}</b>
                    <span>样工具</span>
                </div>
                <div>
                    <b>{{ installCards.length }}</b>
                    <span>样还缺</span>
                </div>
            </div>

            <p v-if="book.toolsLoading" class="qb-tool-note" role="status">
                正在检测本机工具…
            </p>
            <p v-else-if="!book.toolsReady" class="qb-tool-note is-error" role="alert">
                工具检测失败：{{ book.toolsError || '尚未得到检测结果' }}
            </p>
            <p v-else-if="book.toolsError" class="qb-tool-note is-error" role="alert">
                重新检测失败，下面仍是上一次的结果：{{ book.toolsError }}
            </p>


            <div class="qb-tool-list">
                <div v-for="tool in book.tools" :key="tool.id" class="qb-tool" :class="{
                    'is-idle': !isNeeded(tool),
                    'is-ok': book.toolsReady && tool.installed,
                    'is-missing': book.toolsReady && isNeeded(tool) && !tool.installed,
                }">
                    <span class="qb-tool-mark" aria-hidden="true">
                        <i>{{ TOOL_MARK[tool.id] }}</i>
                    </span>
                    <div class="qb-tool-main">
                        <div class="qb-tool-top">
                            <b class="qb-tool-name">{{ tool.label }}</b>
                            <span v-if="tool.version" class="qb-tool-ver">
                                {{ tool.version }}
                            </span>
                            <span class="qb-tool-stat">
                                {{ statusText(tool) }}
                            </span>
                        </div>
                        <p class="qb-tool-why">{{ toolWhy(tool.id) }}</p>
                        <p class="qb-tool-need">
                            {{ needText(tool) }}
                        </p>
                    </div>
                </div>
            </div>

            <p class="qb-footnote">
                缺哪样右页会贴出命令：桌面版点「粘贴安装」自动复制并打开 PowerShell。
            </p>
        </div>
    </BookSheet>

    <!-- 右页：安装卡或空态 -->
    <BookSheet side="right" :head-right="rightHead" foot-left="03 · 右页" foot-right="装完回来重新检测">

        <div v-if="!book.toolsReady" class="qb-deps-right qb-tools-state">
            <div class="qb-r-top">
                <div>
                    <p class="qb-eyebrow">DETECT · 尚未得到工具状态</p>
                    <h2 class="qb-r-title">先检测本机工具</h2>
                </div>
                <div class="qb-seal" aria-hidden="true">
                    <span>检</span>
                </div>
            </div>

            <p v-if="book.toolsLoading" class="qb-r-lead">
                正在检查本机的 Node.js、Git 和 npm…
            </p>
            <p v-else class="qb-r-lead">
                没能完成检测：{{ book.toolsError || '请求失败' }}。
                在拿到结果之前，不会把任何工具误标成缺失或已安装。
            </p>

            <div class="qb-deps-result is-center">
                <button type="button" class="qb-mini-btn" :disabled="book.toolsLoading" @click="recheck">
                    {{ book.toolsLoading ? '检测中…' : '重新检测' }}
                </button>
            </div>
        </div>

        <div v-else-if="installCards.length" class="qb-deps-right">
            <div class="qb-r-top">
                <div>
                    <p class="qb-eyebrow">
                        INSTALL · 还差 {{ installCards.length }} 样
                    </p>
                    <h2 class="qb-r-title">把缺的补上</h2>
                </div>
                <div class="qb-seal" aria-hidden="true">
                    <span>装</span>
                </div>
            </div>
            <p class="qb-r-lead">
                只列还缺的工具（包括配置页装 CodeBuddy CLI 要用的 npm 和 Git）。
                桌面版直接点「粘贴安装」。
            </p>

            <div v-for="card in installCards" :key="card.id" class="qb-install-card">
                <div class="qb-ic-head">
                    <div class="qb-ic-title">
                        <b>{{ card.label }}</b>
                        <span class="qb-ic-tag">未安装</span>
                    </div>
                    <span class="qb-ic-need">
                        {{ needLabel(card) }}
                    </span>
                </div>

                <div class="qb-cmd-row">
                    <code class="qb-cmd">{{ card.command }}</code>
                    <button type="button" class="qb-copy-btn" :class="{
                        'is-copied':
                            copied?.key === `install:${card.id}` &&
                            copied.ok,
                    }" @click="copyCommand(`install:${card.id}`, card.command)">
                        {{ copyLabel(`install:${card.id}`) }}
                    </button>
                </div>
                <button v-if="canPaste" type="button" class="qb-paste-btn" :disabled="pasteBusy !== null"
                    @click="pasteInstallCard(card)">
                    {{ pasteBusy === card.id ? '正在打开 PowerShell…' : '粘贴安装' }}
                </button>
                <p v-if="canPaste && pasteState?.id === card.id && pasteState.ok" class="qb-paste-guide">
                    已复制命令并打开 PowerShell：<br />
                    1. 确认弹出小黑屏左上角有“Windows PowerShell”的字样。<br />
                    2. 点击屏幕。<br />
                    3. 粘贴（Ctrl+V）后按回车执行。
                </p>
                <p v-else-if="canPaste && pasteState?.id === card.id && !pasteState.ok" class="qb-install-msg"
                    role="alert">
                    {{ pasteState.message || '无法打开 PowerShell，请复制上面的命令手动执行。' }}
                </p>

                <p class="qb-ic-meta">
                    装完在 PowerShell 输入
                    <code>{{ card.check }}</code>，能看到版本号；再回来点「重新检测」。
                </p>
                <p v-if="card.note" class="qb-ic-note">{{ card.note }}</p>
            </div>

            <div class="qb-deps-result">
                <p class="qb-deps-say">
                    命令只装全局工具，不进你的项目，也不卸载任何东西。
                    桌面版点「粘贴安装」只会复制命令并打开 PowerShell，不会替你执行。
                </p>
                <button type="button" class="qb-mini-btn" :disabled="book.toolsLoading" @click="recheck">
                    {{
                        book.toolsLoading
                            ? '检测中…'
                            : recheckOk
                                ? '已重新检测'
                                : '重新检测'
                    }}
                </button>
            </div>
        </div>

        <div v-else class="qb-deps-right">
            <div class="qb-r-top">
                <div>
                    <p class="qb-eyebrow">INSTALL · 没有缺的</p>
                    <h2 class="qb-r-title">不用装什么</h2>
                </div>
                <div class="qb-seal" aria-hidden="true">
                    <span>齐</span>
                </div>
            </div>

            <div class="qb-empty-ok">
                <span class="qb-ok-mark" aria-hidden="true"><i>齐</i></span>
                <p>当前启用的判据都齐活。</p>
            </div>
            <p class="qb-r-lead is-center">
                在判据页重新启用需要 npm 或 Git 的判据，这里会立刻把安装命令补上。
            </p>
            <div class="qb-deps-result is-center">
                <button type="button" class="qb-mini-btn" :disabled="book.toolsLoading" @click="recheck">
                    {{
                        book.toolsLoading
                            ? '检测中…'
                            : recheckOk
                                ? '已重新检测'
                                : '重新检测'
                    }}
                </button>

                <button type="button" class="qb-mini-link" @click="emit('navigate', 'criteria')">
                    回判据页
                </button>
            </div>
        </div>
        <template #rail>
            <BookRail />
        </template>
    </BookSheet>
</template>

<style scoped>
/* =========================================================
   03 依赖章 · 只属于依赖
   颜色使用 shell/book.css 的 --qb-* 变量
   ========================================================= */

/* ---------- 左页 ---------- */

.qb-deps-left {
    padding-bottom: 2px;
}


.qb-dep-stats {
    display: flex;
    margin-top: 10px;
    border-top: 1px solid var(--qb-rule-firm);
    border-bottom: 1px solid var(--qb-rule-firm);
}

.qb-dep-stats>div {
    flex: 1;
    padding: 8px 0 7px;
    text-align: center;
}

.qb-dep-stats>div+div {
    border-left: 1px solid var(--qb-rule);
}

.qb-dep-stats b {
    display: block;
    font-family: var(--qb-serif);
    font-weight: 500;
    font-size: 21px;
    line-height: 1.2;
    color: var(--qb-ink);
    font-variant-numeric: tabular-nums;
}

.qb-dep-stats span {
    font-family: var(--qb-mono);
    font-size: 8.5px;
    letter-spacing: .1em;
    color: var(--qb-ink-4);
    white-space: nowrap;
}

.qb-tool-list {
    margin-top: 10px;
}

.qb-tool {
    display: grid;
    grid-template-columns: 34px 1fr;
    gap: 11px;
    padding: 10px 0;
    border-bottom: 1px solid var(--qb-rule);
}

.qb-tool:first-child {
    border-top: 1px solid var(--qb-rule-firm);
}

.qb-tool.is-idle {
    opacity: .5;
}

.qb-tool-mark {
    width: 26px;
    height: 26px;
    margin: 3px 0 0 4px;
    display: grid;
    place-items: center;
    border: 1.5px solid var(--qb-ink-3);
    color: var(--qb-ink);
    transform: rotate(45deg);
    background: transparent;
}

.qb-tool-mark i {
    display: block;
    font-style: normal;
    font-family: var(--qb-mono);
    font-size: 10px;
    transform: rotate(-45deg);
}

.qb-tool.is-missing .qb-tool-mark {
    border-color: var(--qb-red);
    color: var(--qb-red);
}

.qb-tool.is-missing .qb-tool-name {
    color: var(--qb-red);
}

.qb-tool-main {
    min-width: 0;
}

.qb-tool-top {
    display: flex;
    align-items: baseline;
    gap: 8px;
}

.qb-tool-name {
    font-family: var(--qb-serif);
    font-weight: 500;
    font-size: 14.5px;
    letter-spacing: .02em;
    color: var(--qb-ink);
}

.qb-tool-ver {
    font-family: var(--qb-mono);
    font-size: 9px;
    color: var(--qb-ink-4);
}

.qb-tool-stat {
    margin-left: auto;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-family: var(--qb-mono);
    font-size: 8.5px;
    letter-spacing: .08em;
    white-space: nowrap;
    color: var(--qb-ink-3);
}

.qb-tool-stat::before {
    content: "";
    width: 5px;
    height: 5px;
    background: currentColor;
    transform: rotate(45deg);
}

.qb-tool.is-missing .qb-tool-stat {
    color: var(--qb-red);
}

.qb-tool-why {
    margin: 3px 0 0;
    font-size: 11.5px;
    line-height: 1.65;
    color: var(--qb-ink-3);
    text-wrap: pretty;
}

.qb-tool-need {
    margin: 3px 0 0;
    font-family: var(--qb-mono);
    font-size: 8.5px;
    letter-spacing: .04em;
    color: var(--qb-ink-4);
}

/* ---------- 真实检测状态 ---------- */

.qb-tool-note {
    margin: 10px 0 0;
    padding: 7px 9px;
    border-left: 2px solid var(--qb-rule-firm);
    font-size: 11px;
    line-height: 1.65;
    color: var(--qb-ink-3);
    overflow-wrap: anywhere;
    text-wrap: pretty;
}

.qb-tool-note.is-error {
    border-left-color: var(--qb-red);
    background: rgba(178, 58, 46, .055);
    color: var(--qb-red);
}

.qb-tools-state {
    padding-bottom: 10px;
}

.qb-tools-state .qb-deps-result {
    margin-top: 16px;
}


.qb-footnote {
    margin: 14px 0 0;
    font-size: 11px;
    line-height: 1.75;
    color: var(--qb-ink-4);
    text-wrap: pretty;
}

/* ---------- 右页 ---------- */

.qb-deps-right {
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

.qb-r-lead.is-center {
    text-align: center;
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

/* 安装卡 */
.qb-install-card {
    margin-top: 12px;
    padding: 11px 13px 12px;
    border: 1px solid var(--qb-rule-firm);
    background: rgba(255, 255, 255, .32);
}

.qb-ic-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
}

.qb-ic-title {
    display: inline-flex;
    align-items: center;
    gap: 8px;
}

.qb-ic-title b {
    font-family: var(--qb-serif);
    font-weight: 500;
    font-size: 16px;
    color: var(--qb-ink);
}

.qb-ic-tag {
    padding: 1px 5px;
    border: 1px solid rgba(178, 58, 46, .38);
    color: var(--qb-red);
    font-family: var(--qb-mono);
    font-size: 8.5px;
    letter-spacing: .08em;
}

.qb-ic-need {
    font-family: var(--qb-mono);
    font-size: 8.5px;
    letter-spacing: .04em;
    color: var(--qb-ink-4);
    white-space: nowrap;
}

.qb-cmd-row {
    display: flex;
    align-items: stretch;
    gap: 6px;
    margin-top: 9px;
}

.qb-cmd {
    flex: 1;
    min-width: 0;
    margin: 0;
    padding: 8px 10px;
    background: var(--qb-cover);
    color: #ece4d2;
    font-family: var(--qb-mono);
    font-size: 10px;
    line-height: 1.6;
    word-break: break-all;
    user-select: all;
}

.qb-copy-btn {
    flex: none;
    padding: 0 12px;
    border: 1px solid var(--qb-ink);
    background: transparent;
    color: var(--qb-ink);
    font-size: 11px;
    letter-spacing: .04em;
    cursor: pointer;
    white-space: nowrap;
    transition: background-color .15s, color .15s;
}

.qb-paste-btn {
    display: block;
    width: 100%;
    margin-top: 8px;
    padding: 7px 12px;
    border: 1px solid var(--qb-ink);
    background: var(--qb-ink);
    color: var(--qb-paper);
    font-size: 11.5px;
    letter-spacing: .06em;
    cursor: pointer;
    transition: opacity .15s;
}

.qb-paste-btn:hover:not(:disabled) {
    opacity: .86;
}

.qb-paste-btn:disabled {
    opacity: .5;
    cursor: default;
}

.qb-paste-guide {
    margin: 7px 0 0;
    padding: 7px 9px;
    border-left: 2px solid var(--qb-ink);
    background: rgba(255, 255, 255, .36);
    font-size: 10.5px;
    line-height: 1.75;
    color: var(--qb-ink-2);
}

.qb-install-msg {
    margin: 7px 0 0;
    color: var(--qb-red);
    font-size: 10.5px;
    line-height: 1.7;
}


.qb-copy-btn:hover,
.qb-copy-btn.is-copied {
    background: var(--qb-ink);
    color: var(--qb-paper);
}

.qb-ic-meta {
    margin: 8px 0 0;
    font-size: 11px;
    line-height: 1.7;
    color: var(--qb-ink-3);
    text-wrap: pretty;
}

.qb-ic-meta code {
    padding: 1px 4px;
    border: 1px solid var(--qb-rule);
    background: rgba(255, 255, 255, .5);
    font-family: var(--qb-mono);
    font-size: 9.5px;
    color: var(--qb-ink);
}

.qb-ic-note {
    margin: 5px 0 0;
    padding-left: 9px;
    border-left: 2px solid var(--qb-rule);
    font-size: 10.5px;
    line-height: 1.7;
    color: var(--qb-ink-4);
    text-wrap: pretty;
}

.qb-deps-result {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 13px;
    padding-top: 11px;
    border-top: 1px solid var(--qb-rule-firm);
}

.qb-deps-result.is-center {
    justify-content: center;
}

.qb-deps-say {
    flex: 1 1 100%;
    margin: 0 0 2px;
    font-size: 11.5px;
    line-height: 1.7;
    color: var(--qb-ink-3);
    text-wrap: pretty;
}

.qb-deps-say b {
    color: var(--qb-ink-2);
    font-weight: 600;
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
    transition: background-color .15s, border-color .15s, color .15s;
}

.qb-mini-btn:hover:not(:disabled) {
    background: rgba(28, 27, 25, .05);
    border-color: var(--qb-ink-3);
}

.qb-mini-btn:disabled {
    opacity: .42;
    cursor: not-allowed;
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

/* 空态 */
.qb-empty-ok {
    padding: 22px 0 8px;
    text-align: center;
}

.qb-ok-mark {
    display: inline-grid;
    place-items: center;
    width: 46px;
    height: 46px;
    margin-bottom: 10px;
    border: 1.5px solid var(--qb-ink);
    color: var(--qb-ink);
    font-family: var(--qb-serif);
    font-size: 18px;
    transform: rotate(45deg);
    box-shadow:
        inset 0 0 0 3px var(--qb-paper),
        inset 0 0 0 4px var(--qb-rule-firm);
}

.qb-ok-mark i {
    display: block;
    font-style: normal;
    transform: rotate(-45deg);
}

.qb-empty-ok p {
    margin: 0;
    font-family: var(--qb-serif);
    font-size: 15px;
    color: var(--qb-ink);
}

@media (max-width: 600px) {
    .qb-deps-title {
        font-size: 21px;
    }

    .qb-deps-lead {
        font-size: 11.5px;
    }

    .qb-r-title {
        font-size: 22px;
    }

    .qb-cmd-row {
        flex-direction: column;
    }

    .qb-copy-btn {
        padding: 7px 12px;
    }
}
</style>