<script setup lang="ts">
import { computed, ref } from 'vue'
import { useBookScroll } from '@/composables/useBookScroll'
import './journey.css'
import BookPage from './page/BookPage.vue'

const journeyEl = ref<HTMLElement | null>(null)
const bookEl = ref<HTMLElement | null>(null)
const leafEl = ref<HTMLElement | null>(null)

const { current, progress, cueText, pages } = useBookScroll({ journeyEl, bookEl, leafEl })

const chapters = [
  {
    no: '01',
    tab: '开卷',
    kicker: 'PREFACE · 序',
    title: ['先承认：', '你不知道该怀疑哪。'],
    desc: 'AI 写完了，代码也能跑。但有些问题偏偏藏在「看起来正常」里——先把它们摊在纸上。',
    hint: '继续下滑 · 翻到两条路线',
  },
  {
    no: '02',
    tab: '两条路',
    kicker: 'ONE SOURCE · 一条线',
    title: ['同一本书，', '分岔出两条路。'],
    desc: '质疑之书是唯一的源头：10 条判据写在同一个文件里。区别只在谁在什么时候翻开它。',
    hint: '继续下滑 · 先走手动路线',
  },
  {
    no: '03',
    tab: '手动 · 体检',
    kicker: 'ROUTE A · 手动化',
    title: ['下载桌面版，', '选个文件夹就查。'],
    desc: '想查的时候再查。红页写清损失，黄页直说判不了——几秒后，你知道该先修哪。',
    hint: '继续下滑 · 再看自动路线',
  },
  {
    no: '04',
    tab: '自动 · 诘作',
    kicker: 'ROUTE B · 自动化',
    title: ['把检查挂在', 'Agent 收工时。'],
    desc: '去配置装好 Agent 与 Stop Hook，再到诘作派活。它说做完了不算完，退出码过了才算。',
    hint: '继续下滑 · 看两条路怎么合流',
  },
  {
    no: '05',
    tab: '同一本书',
    kicker: 'THE SPINE · 合流',
    title: ['两条路，', '共用同一套判据。'],
    desc: '手动查启用判据，自动查「启用 ∩ Hook 勾选」。空交集不拦，判据关了不删数据。',
    hint: '最后一页 · 选一条路开始',
  },
]

const chapter = computed(() => chapters[current.value])
</script>

<template>
  <section ref="journeyEl" class="journey" aria-label="使用指引：翻开质疑之书">
    <div class="journey-pin">
      <!-- 顶部章节条 -->
      <div class="journey-bar">
        <div class="journey-toc" role="tablist" aria-label="指引章节">
          <button v-for="(c, i) in chapters" :key="c.no" type="button" class="toc-btn"
            :class="{ 'is-active': i === current }" role="tab" :aria-selected="i === current" :data-goto="i">
            <i>{{ c.no }}</i>
            <span>{{ c.tab }}</span>
          </button>
        </div>

        <div class="journey-meter" aria-hidden="true">
          <span class="journey-count">{{ chapter.no }} / 05</span>
          <span class="journey-track">
            <i :style="{ width: `${(progress * 100).toFixed(2)}%` }"></i>
          </span>
        </div>
      </div>

      <div class="journey-grid">
        <!-- 左侧旁白栏 -->
        <aside class="rail" aria-live="polite">
          <p class="rail-no">{{ chapter.no }}<small>/ 05</small></p>
          <p class="rail-kicker">{{ chapter.kicker }}</p>
          <h2 class="rail-title">{{ chapter.title[0] }}<br />{{ chapter.title[1] }}</h2>
          <p class="rail-desc">{{ chapter.desc }}</p>

          <div class="rail-foot">
            <div class="rail-dots" aria-hidden="true">
              <i v-for="(c, i) in chapters" :key="c.no" :class="{ 'is-on': i === current }"></i>
            </div>
            <p class="rail-hint">{{ chapter.hint }}</p>
          </div>
        </aside>

        <!-- 右侧书壳 -->
        <div class="book-area">
          <div class="book-shell">
            <div ref="bookEl" class="book">
              <div class="book-board" aria-hidden="true"></div>

              <article class="page page--left" aria-hidden="true">
                <div class="holes" aria-hidden="true"><i v-for="n in 5" :key="n"></i></div>
                <BookPage :page="pages.baseLeft" />
              </article>

              <article class="page page--right" aria-hidden="true">
                <div class="holes" aria-hidden="true"><i v-for="n in 5" :key="n"></i></div>
                <BookPage :page="pages.baseRight" />
              </article>

              <div ref="leafEl" class="leaf" aria-hidden="true">
                <div class="leaf-face leaf-face--front page page--right">
                  <div class="holes" aria-hidden="true"><i v-for="n in 5" :key="n"></i></div>
                  <BookPage :page="pages.leafFront" />
                </div>
                <div class="leaf-face leaf-face--back page page--left">
                  <div class="holes" aria-hidden="true"><i v-for="n in 5" :key="n"></i></div>
                  <BookPage :page="pages.leafBack" />
                </div>
              </div>

              <div class="book-shade book-shade--left" aria-hidden="true"></div>
              <div class="book-shade book-shade--right" aria-hidden="true"></div>
              <div class="spine" aria-hidden="true"></div>
            </div>
          </div>

          <p class="book-area-cue">
            <span class="book-area-cue-icon" aria-hidden="true"></span>
            <span>{{ cueText }}</span>
          </p>
        </div>
      </div>
    </div>
  </section>
</template>
