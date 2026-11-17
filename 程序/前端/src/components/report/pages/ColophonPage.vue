<script setup lang="ts">
// 版权页：书的最后一页。原型里的 colophonPage()
import type { Report } from '@/types/report'

// 只要 report（取来源和生成时间）；total 收着，页码归书本画，这里不用
defineProps<{ report: Report; total: number }>()
</script>

<template>
  <section class="colophon">
    <!-- 全页最重的一句。<br /> 是换行，不是分段——
         换行让两句话在视觉上等重，分段会让第二句变轻 -->
    <p class="pledge">
      这本书不承诺安全，<br />
      只承诺知情。
    </p>

    <!-- dl = 定义列表：左边术语（dt），右边说明（dd）。
         用它是因为这不是表格，是"词 → 解释"的关系 -->
    <dl class="colophon-list">
      <dt>来源</dt>
      <dd>{{ report.source }}</dd>

      <dt>生成</dt>
      <dd>{{ report.generatedAt }}　由 Stop hook 触发</dd>

      <dt>判据</dt>
      <dd>npm / git / OWASP / Vue 官方文档</dd>
    </dl>
  </section>
</template>
