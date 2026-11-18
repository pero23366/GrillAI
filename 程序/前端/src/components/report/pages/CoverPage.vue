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
    <h1 class="cover-brand">诘问</h1>

    <p class="cover-kicker">本次检查</p>
    <!-- 把"未通过"包进 span，才能单独给它上红色 -->
     
    <p class="cover-verdict">
      {{ report.items.length }} 条
      <span class="mark">未通过</span>
    </p>

    <p class="cover-meta">
      {{ report.generatedAt }}<br/>
      <span class="dim">{{ report.source }}</span>
    </p>
    <p>{{ report.source }}</p>
  </div>
</template>

<style scoped>
/* 书名：宋体 + 大字距。两个字拉开距离，才有"题"的感觉，不像网页标题 */
.cover-brand {
  font-family: var(--serif);
  font-size: clamp(26px, 3.4vw, 32px);  /* 最小 26、最大 32，中间跟着窗口宽度缩放 */
  font-weight: 400;                     /* 宋体一加粗就糊，原型一律用 400 */
  letter-spacing: 0.34em;
  /*相对单位 间距根据字体大小计算*/
}

/* "本次检查"：等宽小字。它的作用是标签，不是正文 */
.cover-kicker {
  font-family: var(--mono);
  font-size: 11px;
  letter-spacing: 0.26em;
  color: var(--ink-3);
  margin-top: 18px;
}

/* 结论：全页最大的字 */
.cover-verdict {
  font-family: var(--serif);
  font-size: clamp(34px, 5.2vw, 46px);
  font-weight: 400;
  line-height: 1.28;   /* 大字必须收紧行距，用 1.9 两行会散开 */
  margin-top: 14px;
}

/* "未通过"三个字：全页唯一的红 */
.mark {
  color: var(--red);
}

/* 时间和来源：等宽小字，像文件上的打印注记 */
.cover-meta {
  font-family: var(--mono);
  font-size: 11.5px;
  line-height: 2;
  color: var(--ink-3);
  margin-top: 40px;
}

/* 来源比时间再淡一档，因为它是次要信息 */
.dim {
  color: var(--ink-3);
  opacity: 0.75;
  /*不透明度 */
}
</style>

