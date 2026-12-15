<script setup lang="ts">

import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

// 五章顺序 = 页签顺序 = 翻页顺序
const CHAPTERS = [
    { key: 'cover', label: '封面' },
    { key: 'criteria', label: '判据' },
    { key: 'deps', label: '依赖' },
    { key: 'hook', label: 'HOOK' },
    { key: 'mine', label: '个性化' },
] as const

type ChapterKey = (typeof CHAPTERS)[number]['key']

// 第 1 步只有「当前哪一章」；筛选、选中、开关等状态第 2 步进 store
const chapter = ref<ChapterKey>('cover')

const chapterIndex = computed(() => CHAPTERS.findIndex((c) => c.key === chapter.value))
const indexText = computed(() => String(chapterIndex.value + 1).padStart(2, '0'))
const atFirst = computed(() => chapterIndex.value <= 0)
const atLast = computed(() => chapterIndex.value >= CHAPTERS.length - 1)

interface Placeholder {
    label: string
    eyebrow: string
    title: string
    lead: string
    step: string
    rightEyebrow: string
    rightTitle: string
    rightText: string
}

// 每章的占位文案：后面由各章组件替换
const PLACEHOLDERS: Record<ChapterKey, Placeholder> = {
    cover: {
        label: '封面',
        eyebrow: 'GRILLAI —— THE BOOK OF QUESTIONS',
        title: '质疑之书',
        lead: 'vibe coding 之后，别人递给你一份清单，我们递给你一本质疑之书。',
        step: '后续步骤接入封面章',
        rightEyebrow: 'BEFORE YOU OPEN · 读法',
        rightTitle: '怎么读这本书',
        rightText: '两层开关的读法矩阵与实时统计，会在后续步骤填进这一页。',
    },
    criteria: {
        label: '判据',
        eyebrow: 'THE TEN PAGES · 目录',
        title: '选择判据',
        lead: '按后果分三档。点一枚印章翻到右页；两层开关各管一层。',
        step: '后续步骤接入判据章',
        rightEyebrow: 'DETAIL · 书页详情',
        rightTitle: '书页详情',
        rightText: '十枚菱形印章、三档筛选、六段正文与两层开关，后续在右页出现。',
    },
    deps: {
        label: '依赖',
        eyebrow: 'TOOLS · 拿什么去查',
        title: '依赖',
        lead: '按此刻启用的判据算。关掉判据，这里跟着少；关掉 Hook 不会。',
        step: '后续步骤接入依赖章',
        rightEyebrow: 'INSTALL · 缺什么补什么',
        rightTitle: '安装命令',
        rightText: '缺哪样工具就在这一页贴出命令；一键下载这一版仍然是灰的。',
    },
    hook: {
        label: 'HOOK',
        eyebrow: 'STOP HOOK · 收工那一刻',
        title: '收工自动查哪几条',
        lead: '只决定收工时自动查不查；关掉只停自动拦截，判据还在。',
        step: '后续步骤接入 HOOK 章',
        rightEyebrow: 'HOW IT WORKS · 交集',
        rightTitle: 'Hook 读的是交集',
        rightText: '左边勾哪些判据进入收工自动检查，右边只读交集的名单。',
    },
    mine: {
        label: '个性化',
        eyebrow: 'MY REMINDERS · 只给自己看',
        title: '我自己的提醒',
        lead: '总是栽跟头的那几件事，记在这里。它只写给你看，不参与判据，也不进拦截 AI 的理由。',
        step: '后续步骤接入个性化章',
        rightEyebrow: 'MY REMINDERS · 提醒详情',
        rightTitle: '提醒详情 · 只给人看',
        rightText: '总是栽跟头的那几件事，记在这里当提醒；只进人的信道。',
    },
}

const placeholder = computed(() => PLACEHOLDERS[chapter.value])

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
    const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase() ?? ''
    if (tag === 'input' || tag === 'textarea') return   // 输入框里按左右键是在改光标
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
    <div class="qb-desk">
        <div class="qb-book-wrap">
            <!-- 顶部书签页签 -->
            <nav class="qb-tabs" role="tablist" aria-label="质疑之书章节">
                <button v-for="c in CHAPTERS" :key="c.key" type="button" class="qb-tab"
                    :class="{ 'is-on': c.key === chapter }" role="tab" :aria-selected="c.key === chapter"
                    :tabindex="c.key === chapter ? 0 : -1" :title="c.label" @click="go(c.key)">
                    <span class="qb-tab-ico" aria-hidden="true">
                        <svg v-if="c.key === 'cover'" viewBox="0 0 18 18" fill="none" stroke="currentColor"
                            stroke-width="1.2" stroke-linejoin="round">
                            <path
                                d="M9 4.2C7.4 3.1 5 2.8 2.5 3.4v10.2c2.5-.6 4.9-.3 6.5.8 1.6-1.1 4-1.4 6.5-.8V3.4C13 2.8 10.6 3.1 9 4.2Z" />
                            <path d="M9 4.2v10.2" />
                        </svg>
                        <svg v-else-if="c.key === 'criteria'" viewBox="0 0 18 18" fill="none" stroke="currentColor"
                            stroke-width="1.2" stroke-linejoin="round">
                            <path d="M9 2l7 7-7 7-7-7 7-7Z" />
                            <path d="M9 6l3 3-3 3-3-3 3-3Z" />
                        </svg>
                        <svg v-else-if="c.key === 'deps'" viewBox="0 0 18 18" fill="none" stroke="currentColor"
                            stroke-width="1.2" stroke-linejoin="round">
                            <path d="M3 6.2 9 3l6 3.2v5.6L9 15l-6-3.2V6.2Z" />
                            <path d="M3 6.2 9 9.4l6-3.2M9 9.4V15" />
                        </svg>
                        <svg v-else-if="c.key === 'hook'" viewBox="0 0 18 18" fill="none" stroke="currentColor"
                            stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M10 2.5h5" />
                            <path d="M12.5 2.5v8a3.75 3.75 0 1 1-7.5 0" />
                        </svg>
                        <svg v-else viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.2"
                            stroke-linejoin="round">
                            <path d="M5 2.5h8v13l-4-3-4 3v-13Z" />
                        </svg>
                    </span>
                    <span class="qb-tab-label">{{ c.label }}</span>
                </button>
            </nav>
            <div class="qb-book">
                <div class="qb-cover-plate"></div>
                <!--厚度-->
                <div class="qb-page-stack"></div>
                <!--书签-->
                <div class="qb-ribbon-bottom"></div>

                <div class="qb-spread">
                    <!-- 左页占位：封面章用深色环衬，其余用米白纸 -->
                    <section class="qb-page qb-page-left" :class="{ 'qb-page-dark': chapter === 'cover' }">
                        <header class="qb-page-head">
                            <span class="qb-ph-l">
                                <span>诘问</span><i class="qb-ph-sep"></i><span>质疑之书</span>
                            </span>
                            <span class="qb-ph-r">第 {{ indexText }} 章 · {{ placeholder.label }}</span>
                        </header>
                        <div class="qb-page-scroll qb-placeholder">
                            <p class="qb-eyebrow">{{ placeholder.eyebrow }}</p>
                            <h1 class="qb-placeholder-title">{{ placeholder.title }}</h1>
                            <p class="qb-placeholder-lead">{{ placeholder.lead }}</p>
                            <span class="qb-placeholder-note">{{ placeholder.step }}</span>
                        </div>
                        <footer class="qb-page-foot">
                            <span>{{ indexText }} / 05</span>
                            <span>书壳已就绪</span>
                        </footer>
                    </section>

                    <!-- 右页占位 -->
                    <section class="qb-page qb-page-right">
                        <header class="qb-page-head">
                            <span class="qb-ph-l">
                                <span>诘问</span><i class="qb-ph-sep"></i><span>质疑之书</span>
                            </span>
                            <span class="qb-ph-r">右页</span>
                        </header>
                        <div class="qb-page-scroll qb-placeholder">
                            <p class="qb-eyebrow">{{ placeholder.rightEyebrow }}</p>
                            <h2 class="qb-placeholder-title qb-placeholder-title-sm">{{ placeholder.rightTitle }}</h2>
                            <p class="qb-placeholder-lead">{{ placeholder.rightText }}</p>
                        </div>
                        <footer class="qb-page-foot">
                            <span>{{ indexText }} · 右页</span>
                            <span>样张 V1 → Vue</span>
                        </footer>
                    </section>
                </div>
            </div>

            <!-- 左右翻页书签 -->
            <button class="qb-flip qb-flip-prev" type="button" :disabled="atFirst" title="上一章（← / Q）" @click="step(-1)">
                <svg viewBox="0 0 10 16" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true">
                    <path d="M8 2 2 8l6 6" />
                </svg>
            </button>
            <button class="qb-flip qb-flip-next" type="button" :disabled="atLast" title="下一章（→ / E）" @click="step(1)">
                <svg viewBox="0 0 10 16" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true">
                    <path d="M2 2l6 6-6 6" />
                </svg>
            </button>
        </div>
    </div>
</template>

<style scoped></style>
