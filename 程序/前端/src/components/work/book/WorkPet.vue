<script setup lang="ts">
// 桌宠只做一件事：把状态机给的那句话念出来。
// 它不判断状态、不挑文案 —— 台词在 mock/work/work.ts 的 SAY 里，
// 这样"它到底会说什么"永远能在一个文件里读完
import petUrl from '@/assets/pet/xiaowo.png'

defineProps<{ say: string }>()
</script>

<template>
  <div class="wk-petwrap">
    <!-- 气泡是纸做的：和纸页同一个 --paper，不是新颜色 -->
    <p class="wk-say">{{ say }}</p>
    <img class="wk-pet" :src="petUrl" alt="小沃" />
  </div>
</template>
