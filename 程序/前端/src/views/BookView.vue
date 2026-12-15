<script setup lang="ts">

import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useBookStore } from '@/stores/book'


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

const book = useBookStore()

const coverStats = computed(() => ({
  total: book.pages.length,
  enabled: book.enabledPages.length,
  autoHook: book.hookPages.length,
  neededTools: book.neededTools.length,
  reminders: book.reminders.length,
}))

interface CoverTocItem {
  key: ChapterKey
  no: string
  label: string
  note: string
}

/** 封面目录：状态全部来自 store，不在模板里写死数字 */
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
        <button v-for="c in CHAPTERS" :key="c.key" type="button" class="qb-tab" :class="{ 'is-on': c.key === chapter }"
          role="tab" :aria-selected="c.key === chapter" :tabindex="c.key === chapter ? 0 : -1" :title="c.label"
          @click="go(c.key)">
          <span class="qb-tab-ico" aria-hidden="true">
            <svg v-if="c.key === 'cover'" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.2"
              stroke-linejoin="round">
              <path
                d="M9 4.2C7.4 3.1 5 2.8 2.5 3.4v10.2c2.5-.6 4.9-.3 6.5.8 1.6-1.1 4-1.4 6.5-.8V3.4C13 2.8 10.6 3.1 9 4.2Z" />
              <path d="M9 4.2v10.2" />
            </svg>
            <svg v-else-if="c.key === 'criteria'" viewBox="0 0 18 18" fill="none" stroke="currentColor"
              stroke-width="1.2" stroke-linejoin="round">
              <path d="M9 2l7 7-7 7-7-7 7-7Z" />
              <path d="M9 6l3 3-3 3-3-3 3-3Z" />
            </svg>
            <svg v-else-if="c.key === 'deps'" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.2"
              stroke-linejoin="round">
              <path d="M3 6.2 9 3l6 3.2v5.6L9 15l-6-3.2V6.2Z" />
              <path d="M3 6.2 9 9.4l6-3.2M9 9.4V15" />
            </svg>
            <svg v-else-if="c.key === 'hook'" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.2"
              stroke-linecap="round" stroke-linejoin="round">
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
            <template v-if="chapter === 'cover'">
              <header class="qb-page-head">
                <span class="qb-ph-l">
                  <span>诘问</span><i class="qb-ph-sep"></i><span>质疑之书</span>
                </span>
                <span class="qb-ph-r">第 {{ indexText }} 章 · {{ placeholder.label }}</span>
              </header>
              <div class="qb-page-scroll qb-cover-scroll">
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
                    <button v-for="item in coverToc" :key="item.key" type="button" class="qb-cv-toc-item"
                      @click="go(item.key)">
                      <span class="qb-cv-toc-no">{{ item.no }}</span>
                      <span class="qb-cv-toc-label-text">{{ item.label }}</span>
                      <span class="qb-cv-toc-note">{{ item.note }}</span>
                    </button>
                  </nav>
                </div>
              </div>

              <footer class="qb-page-foot">
                <span>01 / 05</span>
                <span>封面 · 环衬</span>
              </footer>
            </template>

            <template v-else>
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
            </template>
          </section>

          <!-- 右页：封面章显示读法矩阵，其余章暂时占位 -->
          <section class="qb-page qb-page-right">
            <template v-if="chapter === 'cover'">
              <header class="qb-page-head">
                <span class="qb-ph-l">
                  <span>诘问</span><i class="qb-ph-sep"></i><span>质疑之书</span>
                </span>
                <span class="qb-ph-r">右页</span>
              </header>

              <div class="qb-page-scroll qb-cover-right-scroll">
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
              </div>

              <footer class="qb-page-foot">
                <span>{{ indexText }} · 右页</span>
                <span>样张 V1 → Vue</span>
              </footer>
            </template>
            <template v-else>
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
            </template>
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

<style scoped>
/* =========================================================
   质疑之书 · 书壳与页签（暂住 BookView.vue）
   统一 qb- 前缀，避开公共书壳的 bk- 与诘作页的 wk-。
   后续章节复用多了再把书壳抽成 book.css。
   ========================================================= */

.qb-desk {
  --qb-paper: #f6f4ef;
  --qb-ink: #1c1b19;
  --qb-ink-2: #4d4a44;
  --qb-ink-3: #6f6a61;
  --qb-ink-4: #8a8478;
  --qb-rule: #cfc6b4;
  --qb-rule-firm: #b8af9d;
  --qb-red: #b23a2e;
  --qb-yellow: #8a6d1f;
  --qb-cover: #2b2620;
  --qb-cover-ink: #cfc6b4;
  --qb-cover-ink-2: #a79d88;
  --qb-cover-bright: #fbf7ec;
  --qb-mono: ui-monospace, "SFMono-Regular", Consolas, monospace;
  --qb-serif: "Noto Serif SC", "Source Han Serif SC", "STZhongsong", "Songti SC", "STSong", "SimSun", serif;
  --qb-sans: "Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --qb-head-h: 42px;
  --qb-foot-h: 36px;

  position: relative;
  flex: 1;
  /* 吃掉 App 里 main-content 的剩余高度 */
  min-height: 0;
  display: flex;
  padding: 34px 24px 26px;
  overflow: auto;
  /* 小窗口时允许滚动，不裁书 */
  color: var(--qb-ink);
  font-family: var(--qb-sans);
  line-height: 1.6;
  background: radial-gradient(120% 90% at 50% 18%, #e7e0d1 0%, #dcd5c5 56%, #d2cab8 100%);
}

.qb-desk::before {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: .5;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.78' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.22'/%3E%3C/svg%3E");
  mix-blend-mode: multiply;
}

.qb-desk::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(130% 100% at 50% 50%, transparent 55%, rgba(84, 68, 44, .16) 100%);
}

.qb-desk button {
  font: inherit;
}

.qb-desk svg {
  display: block;
}

/* ---------- 书与桌面 ---------- */

.qb-book-wrap {
  position: relative;
  z-index: 1;
  width: min(1100px, 100%);
  min-width: 0;
  margin: auto;
  /* 居中；内容超高时不会裁掉顶部 */
  padding-top: 40px;
  /* 给顶部页签留位 */
}

.qb-book {
  position: relative;
  min-width: 0;
  height: clamp(470px, calc(100vh - 238px), 650px);
}

/* 顶部书签页签 */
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
  transition: transform .2s ease, color .2s ease, background-color .2s ease;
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

.qb-tab.is-on {
  height: 40px;
  background: linear-gradient(180deg, #f7f4ed, #f1ebdd);
  color: var(--qb-ink);
  border-color: rgba(120, 95, 60, .28);
  border-bottom-color: transparent;
  box-shadow: inset 0 2px 0 var(--qb-red), 0 -4px 10px -6px rgba(0, 0, 0, .5);
}

.qb-tab.is-on .qb-tab-label {
  color: var(--qb-ink-2);
}

/* 露在纸外的红书壳 */
.qb-cover-plate {
  position: absolute;
  inset: 0 -11px -10px -9px;
  z-index: 0;
  border-radius: 5px;
  background:
    repeating-linear-gradient(90deg, rgba(0, 0, 0, .06) 0 1px, transparent 1px 3px),
    linear-gradient(135deg, #cf5538 0%, #b23a2e 48%, #8f2c24 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, .18),
    0 30px 60px -34px rgba(48, 32, 16, .85),
    0 12px 24px -14px rgba(48, 32, 16, .5);
}

/* 页叠：纸的厚度 */
.qb-page-stack {
  position: absolute;
  z-index: 1;
  top: 4px;
  right: -6px;
  bottom: -5px;
  left: 5px;
  border-radius: 0 3px 3px 3px;
  background: #efe8d8;
  box-shadow:
    1px 0 0 #cfc3ad, 2px 0 0 #f1ebde, 3px 0 0 #cfc3ad, 4px 0 0 #f1ebde,
    0 1px 0 #cfc3ad, 0 2px 0 #f1ebde, 0 3px 0 #cfc3ad, 0 4px 0 #f1ebde;
}

/* 书脊下方露出的红书签角 */
.qb-ribbon-bottom {
  position: absolute;
  z-index: 0;
  left: 50%;
  bottom: -14px;
  width: 46px;
  height: 14px;
  transform: translateX(-50%);
  background: linear-gradient(180deg, #b23a2e, #8f2c24);
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 64%, 0 100%);
}

.qb-spread {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 1px;
  height: 100%;
  min-width: 0;
  border-radius: 2px;
  background: #4a3b2c;
  box-shadow: 0 18px 36px -22px rgba(40, 28, 14, .65);
}

/* ---------- 单页纸张 ---------- */

.qb-page {
  position: relative;
  min-width: 0;
  height: 100%;
  overflow: hidden;
  color: var(--qb-ink);
  background-color: var(--qb-paper);
  background-image:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)' opacity='0.18'/%3E%3C/svg%3E"),
    radial-gradient(120% 80% at 50% 0%, rgba(255, 255, 255, .5), transparent 55%),
    linear-gradient(180deg, #f7f4ee, #f0eadd);
  background-blend-mode: multiply, normal, normal;
}

.qb-page-left {
  border-radius: 2px 0 0 2px;
}

.qb-page-right {
  border-radius: 0 2px 2px 0;
}

.qb-page-left::after,
.qb-page-right::before {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  width: 34px;
  z-index: 4;
  pointer-events: none;
}

.qb-page-left::after {
  right: 0;
  background: linear-gradient(270deg, rgba(70, 52, 30, .2), rgba(70, 52, 30, .04) 46%, transparent);
}

.qb-page-right::before {
  left: 0;
  background: linear-gradient(90deg, rgba(70, 52, 30, .2), rgba(70, 52, 30, .04) 46%, transparent);
}

.qb-page-right::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 34px;
  z-index: 3;
  pointer-events: none;
  background: linear-gradient(180deg, transparent, rgba(241, 235, 221, .92));
}

/* 深色环衬：封面章左页 */
.qb-page-dark {
  color: var(--qb-cover-ink);
  background-color: var(--qb-cover);
  background-image:
    repeating-linear-gradient(90deg, rgba(255, 255, 255, .016) 0 1px, transparent 1px 3px),
    repeating-linear-gradient(0deg, rgba(0, 0, 0, .05) 0 1px, transparent 1px 3px),
    radial-gradient(130% 90% at 0% 0%, rgba(255, 255, 255, .08), transparent 58%);
}

.qb-page-dark::after {
  background: linear-gradient(270deg, rgba(0, 0, 0, .35), transparent 60%);
}

/* ---------- 页眉 / 页脚 / 正文滚动框 ---------- */

.qb-page-head {
  position: absolute;
  top: 0;
  left: 34px;
  right: 38px;
  height: var(--qb-head-h);
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-bottom: 1px solid var(--qb-rule);
  font-family: var(--qb-mono);
  font-size: 9.5px;
  letter-spacing: .14em;
  color: var(--qb-ink-4);
  pointer-events: none;
}

.qb-page-right .qb-page-head {
  left: 36px;
  right: 44px;
}

.qb-ph-l {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}

.qb-ph-sep {
  width: 16px;
  height: 1px;
  background: var(--qb-rule-firm);
}

.qb-ph-r {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.qb-page-foot {
  position: absolute;
  bottom: 0;
  left: 34px;
  right: 34px;
  height: var(--qb-foot-h);
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-family: var(--qb-mono);
  font-size: 9px;
  letter-spacing: .12em;
  color: var(--qb-ink-4);
  pointer-events: none;
  white-space: nowrap;
}

.qb-page-right .qb-page-foot {
  left: 36px;
  right: 44px;
}

.qb-page-dark .qb-page-head {
  color: var(--qb-cover-ink-2);
  border-bottom-color: rgba(207, 198, 180, .16);
}

.qb-page-dark .qb-ph-sep {
  background: rgba(207, 198, 180, .35);
}

.qb-page-dark .qb-page-foot {
  color: var(--qb-cover-ink-2);
}

.qb-page-scroll {
  position: absolute;
  inset: 0;
  z-index: 2;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  padding: calc(var(--qb-head-h) + 14px) 42px calc(var(--qb-foot-h) + 8px) 36px;
  scrollbar-width: thin;
  scrollbar-color: rgba(120, 105, 80, .35) transparent;
}

.qb-page-left .qb-page-scroll {
  padding-right: 34px;
}

.qb-page-scroll::-webkit-scrollbar {
  width: 4px;
}

.qb-page-scroll::-webkit-scrollbar-thumb {
  background: rgba(120, 105, 80, .32);
  border-radius: 2px;
}

/* ---------- 占位内容 ---------- */

.qb-placeholder {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 10px;
}

.qb-eyebrow {
  font-family: var(--qb-mono);
  font-size: 9.5px;
  letter-spacing: .16em;
  color: var(--qb-ink-4);
  line-height: 1.5;
}

.qb-placeholder-title {
  margin: 0;
  font-family: var(--qb-serif);
  font-weight: 500;
  font-size: clamp(28px, 3.4vw, 40px);
  line-height: 1.22;
  letter-spacing: .1em;
  color: var(--qb-ink);
}

.qb-placeholder-title-sm {
  font-size: clamp(24px, 2.6vw, 30px);
}

.qb-placeholder-lead {
  max-width: 370px;
  margin: 0;
  font-size: 12.5px;
  line-height: 1.85;
  color: var(--qb-ink-3);
  text-wrap: pretty;
}

.qb-placeholder-note {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
  padding: 4px 9px;
  border: 1px solid var(--qb-rule);
  font-family: var(--qb-mono);
  font-size: 9px;
  letter-spacing: .06em;
  color: var(--qb-ink-4);
}

.qb-placeholder-note::before {
  content: "";
  width: 5px;
  height: 5px;
  background: var(--qb-red);
  transform: rotate(45deg);
}

.qb-page-dark .qb-placeholder-title {
  color: var(--qb-cover-bright);
}

.qb-page-dark .qb-placeholder-lead {
  color: var(--qb-cover-ink);
}

.qb-page-dark .qb-eyebrow {
  color: var(--qb-cover-ink-2);
}

.qb-page-dark .qb-placeholder-note {
  border-color: rgba(207, 198, 180, .28);
  color: var(--qb-cover-ink-2);
}

/* ---------- 左右翻页书签 ---------- */

.qb-flip {
  position: absolute;
  top: 50%;
  z-index: 6;
  width: 30px;
  height: 76px;
  padding: 0;
  border: 0;
  display: grid;
  place-items: center;
  background: linear-gradient(180deg, #3a332b, var(--qb-cover));
  color: var(--qb-cover-ink);
  cursor: pointer;
  box-shadow: 0 10px 18px -12px rgba(0, 0, 0, .65);
  transition: background-color .18s ease, color .18s ease, opacity .18s;
}

.qb-flip svg {
  width: 9px;
  height: 15px;
}

.qb-flip-prev {
  left: -30px;
  border-radius: 3px 0 0 3px;
}

.qb-flip-next {
  right: -30px;
  border-radius: 0 3px 3px 0;
}

.qb-flip:hover:not(:disabled) {
  background: #3c342b;
  color: var(--qb-cover-bright);
}

.qb-flip:disabled {
  opacity: .3;
  cursor: default;
}


/* ---------- 封面章 ---------- */

.qb-cover-scroll {
  display: flex;
}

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
  box-shadow: inset 0 0 0 2px rgba(43, 38, 32, .9), inset 0 0 0 3px rgba(207, 198, 180, .16);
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

.qb-cover-right-scroll {
  padding-top: calc(var(--qb-head-h) + 16px);
}

.qb-cv-right {
  display: flex;
  flex-direction: column;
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


/* ---------- 响应式 ---------- */

@media (max-width: 980px) {
  .qb-desk {
    display: block;
    padding: 16px 14px 22px;
    overflow: visible;
  }

  .qb-book-wrap {
    width: 100%;
    padding-top: 0;
  }

  .qb-book {
    height: auto;
  }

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

  .qb-spread {
    grid-template-columns: 1fr;
    height: auto;
  }

  .qb-cover-plate {
    inset: 0 -6px -7px -5px;
  }

  .qb-page-stack {
    top: 3px;
    right: -3px;
    bottom: -3px;
    left: 3px;
  }

  .qb-page {
    display: flex;
    flex-direction: column;
    height: auto;
  }

  .qb-page-left {
    border-radius: 2px 2px 0 0;
  }

  .qb-page-right {
    border-radius: 0 0 2px 2px;
  }

  .qb-page-left::after,
  .qb-page-right::before,
  .qb-page-right::after {
    display: none;
  }

  .qb-page-head,
  .qb-page-right .qb-page-head {
    position: static;
    flex: none;
    height: 40px;
    padding: 0 24px;
    left: auto;
    right: auto;
  }

  .qb-page-foot,
  .qb-page-right .qb-page-foot {
    position: static;
    flex: none;
    height: 32px;
    padding: 0 24px;
    left: auto;
    right: auto;
  }

  .qb-page-scroll,
  .qb-page-left .qb-page-scroll {
    position: static;
    flex: 1;
    inset: auto;
    overflow: visible;
    padding: 16px 24px 18px;
  }

  .qb-cover-inner {
    padding: 8px 0 4px;
  }

  .qb-cv-right {
    padding-bottom: 4px;
  }
}

@media (max-width: 600px) {
  .qb-tab {
    width: 56px;
  }

  .qb-tab-label {
    font-size: 8px;
  }

  .qb-page-head,
  .qb-page-foot {
    padding: 0 18px;
  }

  .qb-page-scroll,
  .qb-page-left .qb-page-scroll {
    padding: 16px 18px 18px;
  }

  .qb-placeholder-title {
    font-size: 26px;
  }

  .qb-placeholder-title-sm {
    font-size: 22px;
  }
}
</style>