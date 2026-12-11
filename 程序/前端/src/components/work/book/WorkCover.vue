<script setup lang="ts">
import type { StepState, WorkStep } from '@/types/work'
import WorkPet from './WorkPet.vue'

defineProps<{
  steps: WorkStep[]
  states: StepState[]   // 与 steps 同序，来自 stepStates()
  sessionId: string
  lineCount: number
  exitLabel: string
  say: string
}>()

const emit = defineEmits<{ (e: 'pick', key: WorkStep['key']): void }>()

// 「现在」由状态词推导，不另外传一个下标：
// 状态词已经是唯一真相，多一个 index 就多一处能不同步的地方
function cls(state: StepState) {
  return {
    'is-now': state === '现在',
    'is-done': state !== '现在' && state !== '未到',
  }
}
</script>

<template>
  <aside class="bk-cover wk-cover">
    <p class="wk-kicker">GRILLAI —— WORK</p>
    <h1 class="wk-cover-title">诘作</h1>
    <div class="wk-cover-rule"></div>

    <p class="wk-toc-label">这一次</p>
    <ol class="wk-steps">
      <li v-for="(s, i) in steps" :key="s.key">
        <button type="button" class="wk-step" :class="cls(states[i])" @click="emit('pick', s.key)">
          <span class="n">{{ s.no }}</span>
          <span class="t">{{ s.label }}</span>
          <span class="s">{{ states[i] }}</span>
        </button>
      </li>
    </ol>

    <div class="wk-ledger">
      <div><span>会话</span><b>{{ sessionId }}</b></div>
      <div><span>输出</span><b>{{ lineCount }} 行</b></div>
      <div><span>退出</span><b>{{ exitLabel }}</b></div>
    </div>

    <RouterLink class="wk-cross" to="/book">
      质疑之书 · 十页判据 <i>→</i>
    </RouterLink>

    <WorkPet :say="say" />
  </aside>
</template>
