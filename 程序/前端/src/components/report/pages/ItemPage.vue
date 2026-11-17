<script setup lang="ts">
// 内页：一条问题占一页。原型里那个 itemPage() 函数就是它
import type { ReportItem } from '@/types/report'

// 这一页需要的三样材料：
//   item       = 这一条的全部内容（症状/后果/判据/手动排查/诘问）
//   position   = 它在书上第几页（第 1 条内页是第 2 页，因为封面占了第 1 页）
//   itemTotal  = 一共几条，右上角「共 03 条」用
defineProps<{ item: ReportItem; position: number; itemTotal: number }>()
//Vue 3 的编译器宏  专门用来在子组件里接收父组件传过来的数据。

// 页码要两位数：1 → 01。padStart 是字符串的方法，所以先 String() 转一下
const pad = (n: number) => String(n).padStart(2, '0')
</script>

<template>
  <article class="rec">
    <!-- 顶部：左边「01」，右边「共 03 条」 -->
    <header class="rec-head">
      <!-- 第几条 = 页码 - 1（封面占了第 1 页，所以第 1 条在第 2 页） -->
      <span class="rec-no">{{ pad(position - 1) }}</span>
      <span class="rec-of">共 {{ pad(itemTotal) }} 条</span>
    </header>

    <!-- 症状：这一页的标题 -->
    <h2>{{ item.symptom }}</h2>

    <!-- 后果：不修会怎样 -->
    <p>{{ item.whyItMatters }}</p>

    <!-- 判断依据：这条判据是谁定的 -->
    <section>
      <span>判断依据</span>
      <p>{{ item.trust }}</p>
    </section>

    <!-- 手动排查：不看 AI 自己怎么看 -->
    <section>
      <span>你自己怎么看</span>
      <p>{{ item.manualCheck }}</p>
    </section>

    <!-- 诘问：一句能逼 AI 交证据的话 -->
    <section>
      <span>你可以这样问</span>
      <blockquote>{{ item.challengeForHuman }}</blockquote>
    </section>
  </article>
</template>
