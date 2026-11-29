<script setup lang="ts">
import type { Section } from '@/mock/setup/setup'

// 目录数据从外面传进来：书壳只负责画，不自己 import 数据。
// 以后换成真实数据源，这个组件一行都不用改。
defineProps<{
  sections: Section[]
  current: string          // 当前章的 key，用来画红色选中条
}>()

// 只往外抛「点了哪一章」，不自己改路由 —— 换页是页面的事
const emit = defineEmits<{
  (e: 'pick', key: string): void
}>()
</script>

<template>
  <aside class="cfg-cover">
    <div class="cfg-kicker">GrillAI · 装帧</div>
    <div class="cfg-cover-title">配置</div>
    <div class="cfg-cover-rule"></div>

    <div class="cfg-toc-label">目录</div>

    <ul class="cfg-toc">
      <!-- 一个 section 可能要渲染两行（分组标签 + 条目），所以用 template 包 -->
      <template v-for="s in sections" :key="s.key">
        <li v-if="s.group" class="cfg-toc-group">{{ s.group }}</li>

        <li>
          <button
            type="button"
            :class="{ 'is-on': s.key === current }"
            @click="emit('pick', s.key)"
          >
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
