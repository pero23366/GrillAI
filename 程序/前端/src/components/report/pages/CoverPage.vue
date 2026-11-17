<script setup lang="ts">
// 这一页不写逻辑，只负责显示。
// 需要的东西全部通过 props 从外面传进来 —— 页面自己不去取数据
import type { Report } from '@/types/report'

// defineProps 是 Vue 的固定写法，不用 import，直接就能用。
// 它在这里的意思是："谁用我，就必须给我这两样东西"：
//   report = 整份报告（封面要数它有几条、要显示生成时间和来源）
//   total  = 总页数（先收着，封面暂时不显示页码）
defineProps<{ report: Report; total: number }>()
</script>

<template>
  <div class="cover">
    <h1>诘问</h1>

    <p>本次检查</p>
    <p>{{ report.items.length }} 条未通过</p>

    <p>{{ report.generatedAt }}</p>
    <p>{{ report.source }}</p>
  </div>
</template>
