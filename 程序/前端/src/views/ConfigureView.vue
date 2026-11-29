<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ConfigCover from '@/components/configure/ConfigCover.vue'
import { SECTIONS, findSection } from '@/mock/setup/setup'

// 全局样式，故意不加 scoped —— 后面五个页面组件共用同一套 cfg- 类
import '@/components/configure/configure.css'

const route = useRoute()
const router = useRouter()

// 当前章：URL 里是什么就是什么，没有就回第一章。
// 不用本地 ref —— 刷新、分享、后退键才不会丢章。
const current = computed(() => findSection(route.params.tab as string | undefined))

// 总页数补两位：5 → 05
const total = String(SECTIONS.length).padStart(2, '0')

function go(key: string) {
  if (key === current.value.key) return   // 点自己就别多压一条历史记录
  router.push({ name: 'configure', params: { tab: key } })
}
</script>

<template>
  <div class="cfg-desk">
    <div class="cfg-book">
      <ConfigCover :sections="SECTIONS" :current="current.key" @pick="go" />

      <section class="cfg-sheet">
        <header class="cfg-head">
          <span class="l">
            <span>诘问</span>
            <span class="sep"></span>
            <span>{{ current.head }}</span>
          </span>
          <span>共 {{ total }} 页</span>
        </header>

        <div class="cfg-body">
          <!-- 第 1 步只有骨架。第 2 步把这里换成 <PageIntro /> 等五个组件 -->
          <div class="cfg-eyebrow">{{ current.eyebrow }}</div>
          <h1 class="cfg-h1">{{ current.title }}</h1>
          <p class="cfg-lead">{{ current.lead }}</p>
        </div>

        <div class="cfg-no">{{ current.no }} / {{ total }}</div>
      </section>
    </div>
  </div>
</template>
