<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import WorkCover from '@/components/work/book/WorkCover.vue'
import { useWorkSession } from '@/composables/useWorkSession'
import { RUN_STATE, WORK_STEPS, sayWithSummary, noteWithTotal } from '@/mock/work/work'
import WorkPaper from '@/components/work/book/WorkPaper.vue'
import WorkReport from '@/components/work/book/WorkReport.vue'
import { mockReport } from '@/mock/report/report'
import '@/components/common/book/book.css'
import '@/components/work/book/work.css'
import { buildReportView, type ReportView } from '@/components/work/report/fromCheck'
import { readChecks } from '@/api/checks'
import { hasAgent } from '@/api/agent'
import { DEMO_FIRST, DEMO_FINAL } from '@/mock/work/check'
import type { ReportSummary } from '@/types/report'


const reportView = ref<ReportView | null>(null)
const reportNote = ref<string | null>(null)   // 读不到的原因
const reading = ref(false)
// 能力判断看桥，不看壳：桌面壳在，但 preload 没装好时，这里也不能开工
const desktop = hasAgent()


const {
  draft, status, steps, folio,  say: sayBase, note: noteBase, session, lines, exitLabel, clockText,
  editable, formError, reportLabel, start, stop, again, openReport, back,
} = useWorkSession()
async function loadChecks() {
  reading.value = true
  // 网页版读不到本机目录，用 demo 两份记录撑起 05，页眉会标注"演示数据"
  if (!desktop) {
    reportView.value = buildReportView(DEMO_FIRST, DEMO_FINAL)
    reportNote.value = null
    reading.value = false
    return
  }
  const pair = await readChecks(session.value.projectPath)
  reportView.value = buildReportView(pair.first, pair.final)
  reportNote.value = reportView.value ? null : (pair.reason ?? '没有这一次的检查记录')
  reading.value = false
}

// 收工时读一次；点 05 再读一次（复判可能刚落盘，缓存会读到旧的）
watch(status, (s) => {
  if (s === 'exited') void loadChecks()
  if (s === 'running') { reportView.value = null; reportNote.value = null }  // 新一轮，旧报告作废
})
// exited 单独拼：退出码必须来自 exitCode，不能用常量冒充
const runState = computed(() =>
  status.value === 'exited'
    ? `本机 Agent 已退出 · 码 ${exitLabel.value}`
    : RUN_STATE[status.value],
)

// 桌宠只念真实数字：reportView 还没读出来时，退回不带数字的兜底台词
const say = computed(() => {
  const s = reportView.value?.summary
  if (s && (status.value === 'exited' || status.value === 'report')) return sayWithSummary(s)
  return sayBase.value
})

// 脚注同理：只有收工页会印"跑完几条"，报告页用的是 WorkReport 自己那句
const note = computed(() => {
  const s = reportView.value?.summary
  if (s && status.value === 'exited') return noteWithTotal(s.total)
  return noteBase.value
})

// 收工体检的数字必须来自这次报告。
// idle/running/stopped 时这个数字是"会查多少条"的承诺，不是结果，所以仍用判据总数；
// exited/report 时换成这次真实结果；还没读出来先给 0，不拿 demo 冒充
const summary = computed<ReportSummary>(() => {
  if (status.value === 'exited' || status.value === 'report') {
    return reportView.value?.summary ?? { total: 0, red: 0, yellow: 0, green: 0 }
  }
  return mockReport.summary
})


// 目录即翻页：05 只有出过报告才翻得动，其余步骤从报告页退回工作页
function onPick(key: (typeof WORK_STEPS)[number]['key']) {
  if (key === 'report') { openReport(); void loadChecks(); return }
  back()
}
</script>

<template>

  <div class="bk-desk wk-desk">
    <div class="bk-book">
      <WorkCover :steps="WORK_STEPS" :states="steps" :session-id="session.sessionId" :line-count="lines.length"
        :exit-label="exitLabel" :say="say" @pick="onPick" />

      <!-- st-* 挂在纸上：后面所有"按状态变样子"的规则都以它为前提 -->
      <section class="bk-sheet" :class="`st-${status}`">
        <header class="bk-head">
          <span class="l">
            <span>诘问</span>
            <span class="sep"></span>
            <span>诘作</span>
          </span>
          <span class="wk-head-r">
            <i class="wk-dot"></i>
            <!-- 网页版不说"本机 Agent"，因为它没有 Agent -->
            <span v-if="!desktop">演示数据 · 实际运行需桌面版</span>
            <template v-else>
              <span>{{ runState }}</span>
              <i class="wk-mid">·</i>
              <span class="wk-clock">{{ clockText }}</span>
            </template>
          </span>

        </header>

        <WorkPaper v-if="status !== 'report'" :status="status" :session-id="session.sessionId" v-model:task="draft.task"
          v-model:path="draft.projectPath" :started-at="session.startedAt" :editable="editable" :lines="lines"
          :form-error="formError" :report-label="reportLabel" :note="note" :summary="summary" @start="start"
          @stop="stop" @again="again" @report="openReport" />

        <WorkReport v-else-if="reportView" :view="reportView" @back="back" />

        <!-- 读不到：说清楚是"没记录"，不是"全部通过"。这是 hook 没装/没触发时的唯一诚实说法 -->
        <section v-else class="bk-body wk-body wk-rep">
          <p class="wk-eyebrow">REPORT</p>
          <p class="wk-rep-error">
            {{ reading ? '正在读这次的结果…' : (reportNote ?? '没有这一次的检查记录') }}<br />
            没有检查记录不等于没有问题，只说明这次没有留下证据。
          </p>
          <div class="wk-rep-foot">
            <button class="wk-btn" type="button" @click="back">回到这一页</button>
          </div>
        </section>

        <div class="bk-folio">{{ folio }} / 05</div>
      </section>
    </div>
  </div>
</template>