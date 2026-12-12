<script setup lang="ts">
import type { ReportRow, ReportView } from '@/components/work/report/fromCheck'

// 组件不认识 hook、不认识文件：只收一个已经算好的视图
const props = defineProps<{ view: ReportView }>()
const emit = defineEmits<{ (e: 'back'): void }>()

// 状态字说的是"这一轮发生了什么"，不是工具的颜色
const STATE_TEXT: Record<ReportRow['state'], string> = {
  record: '待定',
  fixed: '已修好',
  'still-red': '未通过',
  unchecked: '未通过',
}

// 状态字颜色：红=要你看，黄=判不了，墨色=已了结。这套书不新造绿色
function stateTone(row: ReportRow) {
  if (row.state === 'still-red') return 'r'
  if (row.state === 'fixed') return 'g'
  return row.status === 'red' ? 'r' : 'y'
}
// 每条下面那句。四种状态四句话，没有第五种
function tail(row: ReportRow): string {
  if (row.state === 'record') return '第一次检查就放行 · 记录在案'
  if (row.state === 'still-red') return 'AGENT 修改了一遍还是红色，建议手动检查一次产物（有小概率是工具错了）'
  if (row.state === 'unchecked') return '复检没跑成 · 只有第一次的结果'
  return ''                                                    // fixed 不写尾巴，已修好本身就是结论
}
</script>

<template>
  <!-- wk-rep：这一页是长文，让纸自己滚，不像工作页那样内部锁死 -->
  <section class="bk-body wk-body wk-rep">
    <p class="wk-eyebrow">REPORT · {{ view.generatedAt }}</p>

    <h2 class="wk-rep-title">
      <b class="r">{{ view.summary.red }} 条</b>未通过<span class="d">·</span>
      <b class="y">{{ view.summary.yellow }} 条</b>待定<span class="d">·</span>
      <b class="g">{{ view.summary.green }} 条</b>通过
    </h2>

    <p class="wk-meta">
      {{ view.projectPath }} · 共查 <b>{{ view.summary.total }}</b> 条<template v-if="view.blockedCount"> · 拦下过
        <b>{{ view.blockedCount }}</b> 条</template><template v-if="view.hasSecond"> · 复判过一次</template>
    </p>

    <!-- 可信程度。只在真的拦过、也真的复判过时才说，否则这句话是假的 -->
    <p v-if="view.blockedCount && view.hasSecond" class="wk-rep-claim">
      红色这条已经改完再判过一遍；到底修没修好，仍要你自己看。
    </p>

    <!-- 第一次就没判成：说清楚，不假装有结果 -->
    <p v-if="view.error" class="wk-rep-error">
      这次没判成：{{ view.error }}<br />
      下面没有任何条目，不是"全部通过"。
    </p>

    <ol v-if="view.rows.length" class="wk-rep-list">
      <li v-for="row in view.rows" :key="row.pageId" class="wk-rep-item"
        :class="{ 'is-red': row.state  === 'still-red' }">
        <div class="wk-rep-row">
          <span class="wk-rep-n">{{ row.no }}</span>
          <div>
            <p class="wk-rep-sym">{{ row.symptom }}</p>
            <p v-if="row.detail" class="wk-rep-detail">{{ row.detail }}</p>
          </div>
          <span class="wk-rep-v" :class="stateTone(row)">{{ STATE_TEXT[row.state] }}</span>
        </div>

        <!-- 尾巴：为什么是这个状态。判据只说"像不像"，判决在人 -->
        <p v-if="tail(row)" class="wk-rep-tail" :class="{ 'is-alarm': row.state === 'still-red' }">
          {{ tail(row) }}
        </p>
      </li>
    </ol>

    <p class="wk-rep-rest">另外 {{ view.restGreen }} 条通过，不占纸 —— 书只印要你看的那几页。</p>

    <div class="wk-rep-foot">
      <button class="wk-btn" type="button" @click="emit('back')">回到这一页</button>
      <span v-if="view.sessionId" class="wk-rep-id">{{ view.sessionId }}</span>
    </div>
  </section>
</template>
