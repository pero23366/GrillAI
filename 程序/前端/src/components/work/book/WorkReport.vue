<script setup lang="ts">
import { computed } from 'vue'
import type { Report, ReportItem } from '@/types/report'
import { visibleItems } from '@/components/report/visibleItems'

const props = defineProps<{ report: Report; projectPath: string }>()
const emit = defineEmits<{ (e: 'back'): void }>()

const pad = (n: number) => String(n).padStart(2, '0')

// 只印红和黄。规则不在这里重写，直接用报告书那份 —— 一处改动，两处同步
const items = computed(() => visibleItems(props.report.items))

// 编号取"它在十条判据里的位置"，不是筛选后的序号：
// 这样"第 06 条"能跟"共查 10 条"对上
function no(item: ReportItem) {
  return pad(props.report.items.indexOf(item) + 1)
}

const flag = (item: ReportItem) => (item.status === 'red' ? '未通过' : '待定')

// 时间取到分钟：「2026-11-25 19:45:07」→「2026-11-25 19:45」
const time = computed(() => props.report.generatedAt.replace('T', ' ').slice(0, 16))
</script>

<template>
  <!-- wk-rep：这一页是长文，让纸自己滚，不像工作页那样内部锁死 -->
  <section class="bk-body wk-body wk-rep">
    <p class="wk-eyebrow">REPORT · <span class="mono">{{ report.runId }}</span></p>

    <h2 class="wk-rep-title">
      <b class="r">{{ report.summary.red }} 条</b>未通过<span class="d">·</span><b class="y">{{ report.summary.yellow }} 条</b>待定<span
        class="d">·</span><b class="g">{{ report.summary.green }} 条</b>通过
    </h2>

    <p class="wk-meta">{{ projectPath }} · {{ time }} · 共查 <b>{{ report.summary.total }}</b> 条</p>

    <ol class="wk-rep-list">
      <li v-for="it in items" :key="it.pageId" class="wk-rep-item" :class="{ 'is-red': it.status === 'red' }">
        <div class="wk-rep-row">
          <span class="wk-rep-n">{{ no(it) }}</span>
          <div>
            <p class="wk-rep-sym">{{ it.symptom }}</p>
            <p v-if="it.detail" class="wk-rep-detail">{{ it.detail }}</p>
          </div>
          <span class="wk-rep-v" :class="it.status === 'red' ? 'r' : 'y'">{{ flag(it) }}</span>
        </div>

        <!-- 只有红的那条多占一块纸：印的是原文，不是我写的总结 -->
        <p v-if="it.status === 'red'" class="wk-rep-ask">
          <em>怎么问它</em>{{ it.challengeForHuman }}
        </p>
      </li>
    </ol>

    <p class="wk-rep-rest">另外 {{ report.summary.green }} 条通过，不占纸 —— 书只印要你看的那几页。</p>

    <div class="wk-rep-foot">
      <button class="wk-btn" type="button" @click="emit('back')">回到这一页</button>
      <span class="wk-rep-id">/report/{{ report.runId }}</span>
    </div>
  </section>
</template>
