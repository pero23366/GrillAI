<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import WorkCover from '@/components/work/book/WorkCover.vue'
import { useWorkSession } from '@/composables/useWorkSession'
import { RUN_STATE, WORK_STEPS } from '@/mock/work/work'
import WorkPaper from '@/components/work/book/WorkPaper.vue'
import WorkReport from '@/components/work/book/WorkReport.vue'
import { mockReport } from '@/mock/report/report'
import '@/components/common/book/book.css'
import '@/components/work/book/work.css'
import { buildReportView, type ReportView } from '@/components/work/report/fromCheck'
import { readChecks } from '@/api/checks'

const reportView = ref<ReportView | null>(null)
const reportNote = ref<string | null>(null)   // 读不到的原因
const reading = ref(false)
const {
  draft, status, steps, folio, say, note, session, lines, exitLabel, clockText,
  editable, formError, reportLabel, start, stop, again, openReport, back,
} = useWorkSession()
async function loadChecks() {
  reading.value = true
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
            <span>{{ runState }}</span>
            <i class="wk-mid">·</i>
            <span class="wk-clock">{{ clockText }}</span>
          </span>
        </header>

        <WorkPaper v-if="status !== 'report'" :status="status" :session-id="session.sessionId" v-model:task="draft.task"
          v-model:path="draft.projectPath" :started-at="session.startedAt" :editable="editable" :lines="lines"
          :form-error="formError" :report-label="reportLabel" :note="note" :summary="mockReport.summary" @start="start"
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