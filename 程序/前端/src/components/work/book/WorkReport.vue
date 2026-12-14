<script setup lang="ts">
import { computed } from 'vue'
import {
  buildResultSections,
  type ReportRow,
  type ReportView,
  type RunComparison,
  type ResultGroup,
  type ResultSections,
} from '@/components/work/report/fromCheck'

// 组件不认识 hook、不认识文件：只收一个已经算好的视图
const props = defineProps<{
  before: ReportView
  after: ReportView | null
  comparison: RunComparison | null
}>()
const emit = defineEmits<{ (e: 'back'): void }>()

// 有复检就看复检；分组函数靠 phase 决定能不能谈"修好"
const finalView = computed(() => props.after ?? props.before)
const hasSecond = computed(() => !!props.comparison?.hasSecond)
const afterSummary = computed(() => (hasSecond.value ? props.after?.summary ?? null : null))

// 不再按"修改前/修改后"排，按结论排：修好 → 仍红 → 异常 → 黄 → 绿只计数
const sections = computed<ResultSections>(() =>
  buildResultSections(finalView.value, props.comparison)
)

const footId = computed(() => props.after?.sessionId ?? props.before.sessionId)

function rowToGroup(row: ReportRow): ResultGroup {
  return {
    pageId: row.pageId,
    symptom: row.symptom,
    detail: row.detail,
    status: row.status,
    locations: row.locations,
    count: row.locations.length || 1,
  }
}

// 第一次拦下、却没等到复检的红：不能凭空消失，单独留一段
const firstBlocked = computed<ResultGroup[]>(() =>
  hasSecond.value ? [] : props.before.rows.filter(r => r.status === 'red').map(rowToGroup)
)

const stillRedCount = computed(() => sections.value.stillRed.reduce((n, g) => n + g.count, 0))
const toolErrorCount = computed(() => sections.value.toolError.reduce((n, g) => n + g.count, 0))

// 顶部那句：修了几类几个，Hook 判红的和没判红的分开说
const summaryLine = computed(() => {
  const s = sections.value
  if (!s.fixedCount) return ''
  const bits: string[] = []
  if (s.fixedByHook.length) bits.push(`Hook 拦截后修复 ${s.fixedByHookCount} 个`)
  if (s.fixedWithoutHook.length) bits.push(`Hook 未判红 ${s.fixedWithoutHookCount} 个`)
  return `本次修复 ${s.fixedByHook.length + s.fixedWithoutHook.length} 类共 ${s.fixedCount} 个问题，均已复检为绿（${bits.join('、')}）。`
})

// 位置没报告就老实说，不从 detail 里猜
function locText(g: ResultGroup): string {
  return g.locations.length ? g.locations.join('、') : '位置未报告'
}

</script>

<template>
  <!-- wk-rep：这一页是长文，让纸自己滚，不像工作页那样内部锁死 -->
  <section class="bk-body wk-body wk-rep">
    <p class="wk-eyebrow">REPORT · {{ after?.generatedAt ?? before.generatedAt }}</p>


    <h2 class="wk-rep-title">
      <b class="g">{{ sections.fixedCount }}</b> 处修好<span class="d">·</span>
      <b class="r">{{ stillRedCount }}</b> 处仍红<span class="d">·</span>
      <b class="y">{{ toolErrorCount }}</b> 处异常
    </h2>
    <p class="wk-meta">
      {{ before.projectPath }} · 共查 <b>{{ before.summary.total }}</b> 条
      · 修复前
      <b class="r">{{ before.summary.red }}</b> 红 /
      <b class="y">{{ before.summary.yellow }}</b> 黄 /
      <b class="g">{{ before.summary.green }}</b> 绿
      <template v-if="afterSummary">
        · 修复后
        <b class="r">{{ afterSummary.red }}</b> 红 /
        <b class="y">{{ afterSummary.yellow }}</b> 黄 /
        <b class="g">{{ afterSummary.green }}</b> 绿
      </template>
    </p>

    <p v-if="summaryLine" class="wk-rep-claim">{{ summaryLine }}</p>
    <p v-if="finalView.error" class="wk-rep-error">
      这一次没判成：{{ finalView.error }}；下面没有条目，不是"全部通过"。
    </p>
    <p v-if="comparison?.secondFailed" class="wk-rep-error">
      该复检却没跑成：复判缺失不等于通过
    </p>
    <p v-if="comparison && !comparison.hasSecond && !comparison.secondFailed" class="wk-rep-claim">
      第一次体检就是 0 红，没有可对比的"修改前"；Agent 自述的改动不计入这份报告。
    </p>

    <div v-if="sections.fixedByHook.length || sections.fixedWithoutHook.length" class="wk-rep-phase">
      <p class="wk-eyebrow">01 · 已修复 · 红 → 绿</p>

      <template v-if="sections.fixedByHook.length">
        <p class="wk-rep-claim">Hook 判红并拦下，Agent 改后复检转绿：</p>
        <ol class="wk-rep-list">
          <li v-for="(g, i) in sections.fixedByHook" :key="g.pageId" class="wk-rep-item">
            <div class="wk-rep-row">
              <span class="wk-rep-n">{{ String(i + 1).padStart(2, '0') }}</span>
              <div>
                <p class="wk-rep-sym">{{ g.symptom }} · {{ g.count }} 处</p>
                <p class="wk-rep-detail">{{ g.locations.length ? locText(g) : '位置未报告' }}</p>
              </div>
              <span class="wk-rep-v g">已修</span>
            </div>
          </li>
        </ol>
      </template>

      <template v-if="sections.fixedWithoutHook.length">
        <p class="wk-rep-claim">复检转绿，但 Hook 第一次没判红（Agent 先修好了）：</p>
        <ol class="wk-rep-list">
          <li v-for="(g, i) in sections.fixedWithoutHook" :key="g.pageId" class="wk-rep-item">
            <div class="wk-rep-row">
              <span class="wk-rep-n">{{ String(i + 1).padStart(2, '0') }}</span>
              <div>
                <p class="wk-rep-sym">{{ g.symptom }} · {{ g.count }} 处</p>
                <p class="wk-rep-detail">{{ g.locations.length ? locText(g) : '位置未报告' }}</p>
              </div>
              <span class="wk-rep-v g">先修</span>
            </div>
          </li>
        </ol>
      </template>
    </div>

    <div v-if="sections.stillRed.length" class="wk-rep-phase">
      <p class="wk-eyebrow">02 · 仍未通过 · 红 → 红</p>
      <p class="wk-rep-claim">Hook 拦下后改过一次，复检仍是红。建议手动查看产物；小概率是工具判错。</p>
      <ol class="wk-rep-list">
        <li v-for="(g, i) in sections.stillRed" :key="g.pageId" class="wk-rep-item is-red">
          <div class="wk-rep-row">
            <span class="wk-rep-n">{{ String(i + 1).padStart(2, '0') }}</span>
            <div>
              <p class="wk-rep-sym">{{ g.symptom }} · {{ g.count }} 处</p>
              <p class="wk-rep-detail">{{ g.locations.length ? locText(g) : '位置未报告' }}</p>
            </div>
            <span class="wk-rep-v r">仍红</span>
          </div>
        </li>
      </ol>
    </div>

    <div v-if="sections.toolError.length" class="wk-rep-phase">
      <p class="wk-eyebrow">03 · 异常 · 红 → 黄</p>
      <p class="wk-rep-error">复检从红变黄：这次判断不作数，也不提供覆盖，请人工查看。</p>
      <ol class="wk-rep-list">
        <li v-for="(g, i) in sections.toolError" :key="g.pageId" class="wk-rep-item">
          <div class="wk-rep-row">
            <span class="wk-rep-n">{{ String(i + 1).padStart(2, '0') }}</span>
            <div>
              <p class="wk-rep-sym">{{ g.symptom }} · {{ g.count }} 处</p>
              <p class="wk-rep-detail">{{ g.locations.length ? locText(g) : '位置未报告' }}</p>
            </div>
            <span class="wk-rep-v y">不作数</span>
          </div>
        </li>
      </ol>
    </div>

    <div v-if="firstBlocked.length" class="wk-rep-phase">
      <p class="wk-eyebrow">04 · 第一次拦下 · 未等到复检</p>
      <p class="wk-rep-error">第一次判红并拦下了，但复检没跑成：不能认为这些已经修好。</p>
      <ol class="wk-rep-list">
        <li v-for="(g, i) in firstBlocked" :key="g.pageId" class="wk-rep-item is-red">
          <div class="wk-rep-row">
            <span class="wk-rep-n">{{ String(i + 1).padStart(2, '0') }}</span>
            <div>
              <p class="wk-rep-sym">{{ g.symptom }} · {{ g.count }} 处</p>
              <p class="wk-rep-detail">{{ g.locations.length ? locText(g) : '位置未报告' }}</p>
            </div>
            <span class="wk-rep-v r">未复检</span>
          </div>
        </li>
      </ol>
    </div>


       <div v-if="sections.yellow.length" class="wk-rep-phase">
      <p class="wk-eyebrow">05 · 仍待定 · 黄</p>
      <ol class="wk-rep-list">
        <li v-for="(g, i) in sections.yellow" :key="g.pageId" class="wk-rep-item">
          <div class="wk-rep-row">
            <span class="wk-rep-n">{{ String(i + 1).padStart(2, '0') }}</span>
            <div>
              <p class="wk-rep-sym">{{ g.symptom }}</p>
              <p v-if="g.detail" class="wk-rep-detail">{{ g.detail }}</p>
            </div>
            <span class="wk-rep-v y">待定</span>
          </div>
        </li>
      </ol>
    </div>

    <p class="wk-rep-rest">另外 {{ sections.greenCount }} 条通过，不占纸 —— 书只印要你看的那几页。</p>

    <div class="wk-rep-foot">
      <button class="wk-btn" type="button" @click="emit('back')">回到这一页</button>
      <span v-if="footId" class="wk-rep-id">{{ footId }}</span>
    </div>
  </section>
</template>

