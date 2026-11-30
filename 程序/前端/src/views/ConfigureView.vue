<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ConfigCover from '@/components/configure/book/ConfigCover.vue'
import PageIntro from '@/components/configure/page/PageIntro.vue'
import PageLocal from '@/components/configure/page/PageLocal.vue'
import PageAgent from '@/components/configure/page/PageAgent.vue'
import PageHook from '@/components/configure/page/PageHook.vue'
import PageDeps from '@/components/configure/page/PageDeps.vue'
import { SECTIONS, findSection } from '@/mock/setup/setup'

// 全局样式，故意不加 scoped —— 后面五个页面组件共用同一套 cfg- 类
import '@/components/configure/book/configure.css'
import '@/components/configure/book/prose.css' 

import { pingHealth } from '@/api/system'
pingHealth().then(console.log)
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
          <!-- 按章切换内容。现在只接了第一章，其余四章还是占位 -->

          <PageIntro v-if="current.key === 'intro'" />
          <PageLocal v-else-if="current.key === 'local'" />
          <PageAgent v-else-if="current.key === 'agent'" />
          <PageHook v-else-if="current.key === 'hook'" />
          <PageDeps v-else-if="current.key === 'deps'" />
          <template v-else>
            <div class="cfg-eyebrow">{{ current.eyebrow }}</div>
            <h1 class="cfg-h1">{{ current.title }}</h1>
            <p class="cfg-lead">{{ current.lead }}</p>
          </template>
        </div>

        <div class="cfg-no">{{ current.no }} / {{ total }}</div>
      </section>
    </div>
  </div>
</template>
