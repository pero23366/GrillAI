<script setup lang="ts">
// 版权页：书的最后一页。原型里的 colophonPage()
import type { Report } from '@/types/report'
import {formatTime} from '@/utils/datetime'
// 只要 report（取来源和生成时间）；total 收着，页码归书本画，这里不用
const props = defineProps<{ report: Report; total: number }>()

// 只负责喊一声"回封面"，具体跳到第几页由书决定
const emit = defineEmits<{
  (e: 'back'): void
}>()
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
      <dd>{{ formatTime(report.generatedAt) }}</dd>

      <dt>判据</dt>
      <dd>npm / git / OWASP / Vue 官方文档</dd>
    </dl>
    <div class="colophon-foot">
      <button class="back-link" type="button" @click="emit('back')">回到封面</button>
    </div>


  </section>
</template>

<style scoped>
/* 整页：内容垂直居中。*/
.colophon {
  height: 100%;
  /* 撑满纸的内边（724 - 36 - 68 = 620px） */
  display: flex;
  /* 变成纵向容器，下一行的居中才有作用 */
  flex-direction: column;
  justify-content: center;
  /* 内容整体上下居中——版权页是收尾，不该从顶端开始写 */
  max-width: 30em;
  /* 一行最多约 30 个字，这是最好读的宽度 */
}

/* 全页最重的一句 */
.pledge {
  margin: 0;
  /* p 默认带上下 1em 外边距，不清掉，居中会偏 */
  font-family: var(--serif);
  font-size: 20px;
  line-height: 2;
  /* 两行之间留得松：这句话是要"停一下"的地方 */
  letter-spacing: 0.02em;
  color: var(--ink);
}

/* 下面三行注记：来源 / 生成 / 判据 */
.colophon-list {
  margin: 40px 0 0;
  /* dl 默认有上下 1em、左右 40px，全部压掉再自己定 */
  padding: 22px 0 0;
  /* 上内边距把文字推离那道线 */
  border-top: 1px solid var(--rule);
  /* 用一条线，把"承诺"和"注记"隔开 */

  /* 两列对齐：左边放词，右边放说明。用 grid 不用 <table>，
     因为这个结构是"词→解释"，不是表格数据 */
  display: grid;
  grid-template-columns: 5.5em 1fr;
  /* 左列固定 5.5 字宽，右列吃掉剩余全部 */
  gap: 10px 16px;
  /* 行距 10、列距 16 */

  font-family: var(--mono);
  /* 机器注记，用等宽字 */
  font-size: 11.5px;
  line-height: 1.9;
  letter-spacing: 0.04em;
  color: var(--ink-3);
}

/* 左边的词：再淡一档，它的身份是标签 */
.colophon-list dt {
  color: var(--ink-4);
  letter-spacing: 0.12em;
}

/* 右边的说明：dd 默认有约 40px 左缩进，
   在 grid 里会直接把字顶出格子，必须清零 */
.colophon-list dd {
  margin: 0;
}

.colophon-foot {
  margin-top: 44px;       /* 离上面那三行注记远一点，它是这一页的出口 */
}

/* 一行字 + 一条下划线。版权页不该有"按钮"，只该有一个出口 */
.back-link {
  font-family: var(--serif);
  font-size: 15px;
  background: none;
  border: none;
  padding: 0 0 3px;
  color: var(--ink-2);
  cursor: pointer;
  border-bottom: 1px solid var(--rule-firm);
  transition: color .16s, border-color .16s;
}

.back-link:hover {
  color: var(--ink);
  border-bottom-color: var(--ink);
}

</style>
