<script setup lang="ts">
import type { Section } from '@/mock/setup/setup'
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

// 目录数据从外面传进来：书壳只负责画，不自己 import 数据。
// 以后换成真实数据源，这个组件一行都不用改。
const props = defineProps<{
  sections: Section[]
  current: string
}>()

// 只往外抛「点了哪一章」，不自己改路由 —— 换页是页面的事
const emit = defineEmits<{
  (e: 'pick', key: string): void
}>()

const tocEl = ref<HTMLElement | null>(null)
const inkEl = ref<HTMLElement | null>(null)
const ready = ref(false)

function moveInk() {
  const toc = tocEl.value
  const ink = inkEl.value
  if (!toc || !ink) return

  const btn = toc.querySelector<HTMLElement>('button.is-on')
  if (!btn) return

  // 横排还是竖排，看容器当前的 flex 方向 —— 窗口拉窄时会变，不能写死
  const horizontal = getComputedStyle(toc).flexDirection === 'row'

  if (horizontal) {
    ink.style.width = `${btn.offsetWidth}px`
    ink.style.height = '2px'
    ink.style.transform = `translateX(${btn.offsetLeft}px)`
  } else {
    ink.style.height = `${btn.offsetHeight}px`
    ink.style.width = '2px'
    ink.style.transform = `translateY(${btn.offsetTop}px)`
  }
}

onMounted(() => {
  moveInk()
  // 第一帧定位完再让它出现，否则会看到红条从顶上滑下来
  requestAnimationFrame(() => { ready.value = true })
  window.addEventListener('resize', moveInk)
})

onBeforeUnmount(() => window.removeEventListener('resize', moveInk))

// 点目录换章：等 DOM 的 is-on 换完，再把线挪过去
watch(() => props.current, () => nextTick(moveInk))

</script>

<template>
  <aside class="bk-cover cfg-cover">
    <div class="cfg-kicker">GrillAI · 装帧</div>
    <div class="cfg-cover-title">配置</div>
    <div class="cfg-cover-rule"></div>

    <div class="cfg-toc-label">目录</div>

    <ul ref="tocEl" class="cfg-toc" :class="{ ready }">
      <span ref="inkEl" class="cfg-toc-ink"></span>

      <!-- 一个 section 可能要渲染两行（分组标签 + 条目），所以用 template 包 -->
      <template v-for="s in sections" :key="s.key">
        <li v-if="s.group" class="cfg-toc-group">{{ s.group }}</li>

        <li>
          <button type="button" :class="{ 'is-on': s.key === current }" @click="emit('pick', s.key)">
            <span class="no">{{ s.no }}</span>
            <span class="t">{{ s.title }}</span>
            <span class="p">p.{{ s.no }}</span>
          </button>
        </li>
      </template>
    </ul>

    <div class="cfg-quote">
      Agent 说「做完了」。<br />
      这一页问的是：<em>谁替你确认。</em>
    </div>

    <div class="cfg-cover-foot">
      <RouterLink class="cfg-cross" to="/book">
        <span>质疑之书 · 十页判据</span>
        <span class="arrow">→</span>
      </RouterLink>
    </div>
  </aside>
</template>
