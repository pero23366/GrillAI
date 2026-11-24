<script setup lang="ts">
// 这个页面现在没有任何逻辑，只需要渲染一段诚实的说明。
// 留空 script 也行，但保留它说明「这里将来要有东西」，不会被误当成纯静态页删掉。
import PageLayout from '@/components/common/PageLayout.vue'
</script>

<template>
  <!-- 纸色 #dcd5c5 复用书封的纸色，让空壳页看起来仍属于同一本书 -->
  <PageLayout bgColor="#dcd5c5" contentColor="transparent">
    <div class="paper">
      <!-- 标题直接说清楚它是谁，不用「诘作」以外的词 -->
      <h1 class="paper-title">诘作</h1>
      <p class="paper-lead">
        这里将来做的事是：你在浏览器里给本机 Agent 派一个活，看着它改完，收工时自动出一份体检单。
      </p>
      <!-- 关键的一句：不装成「正在开发中」也不装成「已完成」 -->
      <p class="paper-state">
        当前未接通。它需要一条从浏览器到本机进程的通道（中继），
        这条通道还没开始做——因为它的不确定性最大，不排在前面。
      </p>
      <!-- 给一个此刻就能用的替代动作，不让用户空手离开 -->
      <RouterLink to="/test" class="paper-link">先去体检一个已有项目 →</RouterLink>
    </div>
  </PageLayout>
</template>
