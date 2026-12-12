<script setup lang="ts">
import { computed } from 'vue'
import WorkCover from '@/components/work/book/WorkCover.vue'
import { useWorkSession } from '@/composables/useWorkSession'
import { RUN_STATE, WORK_STEPS } from '@/mock/work/work'
import WorkPaper from '@/components/work/book/WorkPaper.vue'
import WorkReport from '@/components/work/book/WorkReport.vue'
import { mockReport } from '@/mock/report/report'
import '@/components/common/book/book.css'
import '@/components/work/book/work.css'
import { buildReportView } from '@/components/work/report/fromCheck'
import { DEMO_FINAL, DEMO_FIRST } from '@/mock/work/check'

const reportView = computed(() => buildReportView(DEMO_FIRST, DEMO_FINAL))
// 一定要解构。写成 const w = useWorkSession() 的话，模板里的 w.status 是 Ref 对象本身，
// 不会自动解包，会渲染成 [object Object]
const {
  draft, status, steps, folio, say, note, session, lines, exitLabel, clockText,
  editable, formError, reportLabel, start, stop, again, openReport, back,
} = useWorkSession()

// exited 单独拼：退出码必须来自 exitCode，不能用常量冒充
const runState = computed(() =>
  status.value === 'exited'
    ? `本机 Agent 已退出 · 码 ${exitLabel.value}`
    : RUN_STATE[status.value],
)

// 目录即翻页：05 只有出过报告才翻得动，其余步骤从报告页退回工作页
function onPick(key: (typeof WORK_STEPS)[number]['key']) {
  if (key === 'report') { openReport(); return }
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

        <div class="bk-folio">{{ folio }} / 05</div>
      </section>
    </div>
  </div>
</template>