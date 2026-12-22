<script setup lang="ts">
// 内页：一条问题占一页。原型里那个 itemPage() 函数就是它
import type { ReportItem } from '@/types/report'
import { ref, computed } from 'vue'
import { copyText } from '@/utils/clipboard'

// 复制状态。只有一个按钮、一页一条，所以一个 ref 就够
const copyState = ref<'idle' | 'ok' | 'fail'>('idle')

let timer: ReturnType<typeof setTimeout> | undefined

async function copyAsk() {
  copyState.value = (await copyText(props.item.challengeForHuman)) ? 'ok' : 'fail'

  clearTimeout(timer)
  timer = setTimeout(() => (copyState.value = 'idle'), 1600)
}
const flagText = computed(() => {
  if (props.item.status === 'red') return '未通过'
  if (props.item.status === 'yellow') return '待定'
  return '通过'
})
// 这一页需要的三样材料：
//   item       = 这一条的全部内容（症状/后果/判据/手动排查/诘问）
//   position   = 它在书上第几页（第 1 条内页是第 2 页，因为封面占了第 1 页）
//   itemTotal  = 一共几条，右上角「共 03 条」用
const props = defineProps<{ item: ReportItem; position: number; itemTotal: number }>()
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
      <span class="rec-flag" :class="'is-' + item.status">{{ flagText }}</span>
      <span class="rec-of">共 {{ pad(itemTotal) }} 条</span>
    </header>

    <template v-if="item.status === 'yellow'">
      <h2 class="rec-title is-yellow">这条没判出来</h2>
      <p class="rec-reason">{{ item.detail || '工具没有说明原因' }}</p>
      <p class="rec-origin">它本来想查：{{ item.symptom }}</p>
    </template>
    <!-- 症状：这一页的标题 -->
    <h2 v-else class="rec-title" :class="'is-' + item.status">{{ item.symptom }}</h2>


    <!-- 后果：不修会怎样 -->
    <p class="rec-loss"> <span v-if="item.status === 'yellow'" class="loss-lead">如果真有问题，会是这样：</span>
      {{ item.whyItMatters }}</p>

    <!-- 判断依据：这条判据是谁定的 -->
    <section class="trust">
      <span>判断依据</span>
      <p>{{ item.trust }}</p>
    </section>

    <!-- 手动排查：不看 AI 自己怎么看 -->
    <section class="how">
      <span>你自己怎么看</span>
      <p>{{ item.manualCheck }}</p>
    </section>

    <!-- 诘问：一句能逼 AI 交证据的话 -->
    <section class="ask">
      <!-- 标签和按钮同一行：标签在左，「复制」推到右端 -->
      <div class="ask-head">
        <span>你可以这样问</span>
        <button v-if="item.status !== 'yellow'" class="btn-copy" type="button" @click="copyAsk">
          {{ copyState === 'ok' ? '已复制' : copyState === 'fail' ? '复制失败' : '复制' }}
        </button>
      </div>
      <blockquote>{{ item.challengeForHuman }}</blockquote>
    </section>

  </article>
</template>

<style scoped>
/* 状态字：小、带边框、颜色跟着状态走 */
.rec-flag {
  font-size: 12px;
  letter-spacing: 0.1em;
  padding: 0 6px;
  border: 1px solid currentColor;
  line-height: 1.6;
}

.is-red {
  color: var(--red);
}

.is-yellow {
  color: var(--yellow);
  /* 同封面：纸面上的「黄」必须是赭，不能用亮黄 */
}

/* 标题跟着状态染色 */
.rec-title.is-red {
  color: var(--red);
}

.rec-title.is-yellow {
  color: #8a6d1f;
}

/* 顶栏：左边"01"，右边"共 03 条"，底下一道细线 */
.rec-head {
  display: flex;
  /* 横着排，两个元素分左右 */
  align-items: baseline;
  /* 按"文字底部那条线"对齐，不是按盒子顶对齐 —— 字号不同时这一条最关键 */
  gap: 14px;
  /* 两个元素之间的最小距离 */
  padding-bottom: 12px;
  /* 线离文字留点空，不然线会贴着字 */
  border-bottom: 1px solid var(--rule);
  /* 用边框画线，比插一个 <hr> 干净 */
  margin-bottom: 22px;
  /* 线到标题的距离 */
}

/* 黄页的结论行：左边一道赭色竖线，像批注 */
.rec-reason {
  margin-top: 10px;
  padding-left: 10px;
  border-left: 2px solid #8a6d1f;
  font-family: var(--mono);
  font-size: 12.5px;
  line-height: 1.7;
  color: var(--ink-2);
  word-break: break-all;
  /* detail 里会有长路径，必须允许断行 */
}

/* 「它本来想查」：比正文小一档，明确是背景信息 */
.rec-origin {
  margin-top: 8px;
  font-size: 13.5px;
  color: var(--ink-3);
}

/* 「如果真有问题」：一句引导，不抢正文 */
.loss-lead {
  color: var(--ink-3);
}


/* 左边的序号 */
.rec-no {
  font-family: var(--mono);
  font-size: 13px;
  letter-spacing: 0.12em;
  color: var(--ink-2);
}

/* 右边的"共 03 条" */
.rec-of {
  font-family: var(--mono);
  font-size: 11px;
  letter-spacing: 0.12em;
  color: var(--ink-4);
  margin-left: auto;
  /* 把它推到最右边，吃掉所有剩余空间 */
}

/* 标题：这一页的"症状" */
.rec-title {
  font-family: var(--serif);
  font-size: clamp(21px, 2.7vw, 25px);
  font-weight: 400;
  line-height: 1.55;
  letter-spacing: 0.015em;
  /* 中文正文加一点点字距就够了，多了会散 */
}

/* 后果：第一句就是损失 */
.rec-loss {
  margin-top: 16px;
  font-size: 16px;
  line-height: 1.82;
  color: var(--ink-2);
  /* 比标题浅一档：它是正文，不是标题 */
}

/* 三块之间的间距。scoped 保证只作用于本组件的 <section>，所以不需要为它起类名 */
section {
  margin-top: 24px;
}

/* 每块开头的小标签：判断依据 / 你自己怎么看 / 你可以这样问 */
section>span,
.ask-head>span

/*>是子代选择器 */
  {
  display: block;
  /* span 是行内元素，行内元素不认 margin-bottom，必须转块级 */
  font-family: var(--mono);
  font-size: 11.5px;
  letter-spacing: 0.16em;
  color: var(--ink-3);
  margin-bottom: 9px;
  /* 标签和正文之间那道呼吸 */
}

/* 三块正文的共同字号 */
section>p {
  font-size: 15.5px;
  line-height: 1.82;
  color: var(--ink-2);
}

/* 判断依据：整块往右让，左边一条竖线 —— 它在说"这行是解释，不是正文" */
.trust {
  border-left: 1px solid var(--rule-firm);
  padding-left: 20px;
}

/* 缩进之后再小一档、淡一档，重量彻底让给正文 */
.trust>p {
  font-size: 14.5px;
  line-height: 1.92;
  color: var(--ink-3);
}

/* 诘问：离上面更远一点（26 而不是 24），因为它是这一页的落点 */
.how {
  margin-top: 26px;
}

/* 引文：上下两道等重的线夹住，中间是宋体大字 */
.ask>blockquote {

  margin: 0;
  /* blockquote 默认左右有缩进，必须清零，否则会歪 */
  padding: 14px 0;
  /* 上下留白，线不贴字 */
  border-top: 1px solid var(--rule-firm);
  border-bottom: 1px solid var(--rule-firm);
  font-family: var(--serif);
  font-size: 17px;
  line-height: 1.86;
  color: var(--ink);
}

/* 标签 + 按钮的一行 */
.ask-head {
  display: flex;
  align-items: baseline;
  /* 两种字号不同，按文字基线对齐才不会高低错落 */
  justify-content: space-between;
  gap: 12px;
}

/* 复制按钮：比正文更小的方框，它是个"附带的动作"，不是这一页的主行动 */
.btn-copy {
  font-family: var(--mono);
  font-size: 11px;
  letter-spacing: 0.08em;
  line-height: 1;
  padding: 5px 9px;
  background: transparent;
  border: 1px solid var(--rule-firm);
  border-radius: 0;
  color: var(--ink-3);
  cursor: pointer;
  transition: color .16s, border-color .16s;
}

.btn-copy:hover {
  color: var(--ink);
  border-color: var(--ink-3);
}
</style>