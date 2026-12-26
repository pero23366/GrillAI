<script setup lang="ts">
import { computed, ref, watch, onMounted } from 'vue'
import WorkCover from '@/components/work/book/WorkCover.vue'
import { useWorkSession } from '@/composables/useWorkSession'
import { RUN_STATE, WORK_STEPS, sayWithSummary, noteWithTotal } from '@/mock/work/work'
import WorkPaper from '@/components/work/book/WorkPaper.vue'
import WorkReport from '@/components/work/book/WorkReport.vue'
import { mockReport } from '@/mock/report/report'
import '@/components/common/book/book.css'
import '@/components/work/book/work.css'
import { buildReportView, compareChecks, type ReportView, type RunComparison, } from '@/components/work/report/fromCheck'
import { readChecks } from '@/api/checks'
import { hasAgent } from '@/api/agent'
import { DEMO_FIRST, DEMO_FINAL } from '@/mock/work/check'
import { fetchBookConfig } from '@/api/book'
import type { ReportSummary } from '@/types/report'
import { useRouter } from 'vue-router'
import { writeProject } from '@/utils/projectPath'
import { hasFolderBridge, pickFolder } from '@/api/folder'
import { DEMO } from '@/mock/work/script'
import { hasInstallBridge, pasteInstall } from '@/api/install'


const beforeView = ref<ReportView | null>(null)
const router = useRouter()
const afterView = ref<ReportView | null>(null)
const comparison = ref<RunComparison | null>(null)
// 兼容旧 WorkReport：它现在只收一份 view，这里先给它“最新那份”。
// 下一步改 WorkReport 后，这行还留着给 04 页算数字用。
const reportView = computed(() => afterView.value ?? beforeView.value)
const reportNote = ref<string | null>(null)   // 读不到的原因
const reading = ref(false)
// 能力判断看桥，不看壳：桌面壳在，但 preload 没装好时，这里也不能开工
const desktop = hasAgent()
const canPick = hasFolderBridge()
const pickingFolder = ref(false)

const WORK_TASK_KEY = 'grill.workTask'

/** 去配置页之前保存当前任务，返回写作页时继续保留 */
function saveWorkTask() {
  try {
    sessionStorage.setItem(WORK_TASK_KEY, draft.task)
  } catch {
    // 存不了不影响跳转；项目路径仍由 writeProject 处理
  }
}

function restoreWorkTask() {
  try {
    const saved = sessionStorage.getItem(WORK_TASK_KEY)
    if (saved !== null && !draft.task) draft.task = saved
  } catch {
    // 隐私模式或存储被禁用时，忽略即可
  }
}


/** 写作页只读摘要：已启用判据 ∩ 已保存 Hook，不读取 Hook 草稿 */
const autoCheckCount = ref<number | null>(null)
const autoCheckLoading = ref(true)
const autoCheckError = ref<string | null>(null)

async function loadAutoCheckSummary() {
  autoCheckLoading.value = true
  autoCheckError.value = null

  try {
    const loaded = await fetchBookConfig()
    const hookIds = new Set(loaded.config.hookCriterionIds)
    autoCheckCount.value = loaded.config.enabledCriterionIds.filter((id) =>
      hookIds.has(id),
    ).length
  } catch (error) {
    // 读不到就显示未读取，不拿旧的条数或演示数字冒充当前设置
    autoCheckCount.value = null
    autoCheckError.value =
      error instanceof Error && error.message
        ? error.message
        : '读取 Hook 设置失败'
  } finally {
    autoCheckLoading.value = false
  }
}

const canOpenAuth = hasInstallBridge()

async function openAuthTerminal() {
  const res = await pasteInstall('codebuddy-auth')
  if (!res.ok) formError.value = res.message || '无法打开 PowerShell'
}

const {
   draft, status, steps, folio, say: sayBase, note: noteBase, session, lines, exitLabel, clockText,
  editable, formError, hookSetupRequired, cliMissing, authRequired, reportLabel, hasSnapshot,
  start, stop, again, openReport, back,
} = useWorkSession()

async function chooseFolder() {
  if (pickingFolder.value || status.value !== 'idle' || !editable.value) return
  pickingFolder.value = true
  try {
    const picked = await pickFolder(draft.projectPath)
    // 取消或失败返回 null：保留用户原来的路径
    if (picked) draft.projectPath = picked
  } finally {
    pickingFolder.value = false
  }
}

// 网页演示：点击示例路径 = 填入演示路径和任务并直接开始
async function startDemo() {
  if (desktop || status.value !== 'idle' || !editable.value) return
  draft.projectPath = DEMO.projectPath
  draft.task = DEMO.task
  await start()
}


async function loadChecks() {
  reading.value = true
  // 网页版读不到本机目录，仍用两份 demo 撑起「修改前 / 修改后」
  const pair = desktop
    ? await readChecks(session.value.projectPath)
    : { first: DEMO_FIRST, final: DEMO_FINAL, reason: null as string | null }

  // 先算差异，再把 changedIds 回灌给两份视图：
  // 这样「原本绿、后来变红」也会在修改前那段占纸，前后能对上。
  const cmp = compareChecks(pair.first, pair.final)
  comparison.value = cmp
  beforeView.value = buildReportView(pair.first, cmp?.changedIds)
  afterView.value = buildReportView(pair.final, cmp?.changedIds)

  reportNote.value = beforeView.value ? null : (pair.reason ?? '没有这一次的检查记录')
  reading.value = false
}

// 写作页每次进入都会重新挂载；从质疑之书回来时重新读取最新配置
onMounted(() => {
  if (!hasSnapshot)
    restoreWorkTask()
  // 网页演示模式：输入框直接带演示路径和任务，桌面版不预填
  if (!desktop) {
    draft.projectPath = DEMO.projectPath
    draft.task = DEMO.task
  }
  void loadAutoCheckSummary()
  if (status.value === 'exited' || status.value === 'report') void loadChecks()
})

function goHookSetup() {
  const path = draft.projectPath.trim()

  // 配置页 Hook 读取的是 sessionStorage 中的项目路径
  if (path) writeProject(path)
  saveWorkTask()

  void router.push({
    name: 'configure',
    params: { tab: 'hook' },
    hash: '#inject',
  })
}


// 收工时读一次；点 05 再读一次（复判可能刚落盘，缓存会读到旧的）
watch(status, (s) => {
  if (s === 'exited') void loadChecks()
  if (s === 'running') {
    // 新一轮开始：旧的两份报告都作废，不拿上一次的绿冒充这一次的绿
    beforeView.value = null
    afterView.value = null
    comparison.value = null
    reportNote.value = null
  }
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
          :form-error="formError" :report-label="reportLabel" :note="note" :summary="summary"
          :auth-required="authRequired" :can-open-auth="canOpenAuth" @open-auth="openAuthTerminal"
          :auto-check-count="autoCheckCount" :auto-check-loading="autoCheckLoading" :auto-check-error="autoCheckError"
          :hook-setup-required="hookSetupRequired" :cli-missing="cliMissing" :can-pick="canPick" :demo="!desktop"
          :demo-path="DEMO.projectPath" @pick="chooseFolder" @demo-start="startDemo" @setup-hook="goHookSetup"
          @start="start" @stop="stop" @again="again" @report="openReport" />

        <WorkReport v-else-if="beforeView" :before="beforeView" :after="afterView" :comparison="comparison"
          @back="back" />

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