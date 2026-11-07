<script setup lang="ts">
import { useAppStore } from '@/stores/app'

const appStore = useAppStore()
</script>

<template>
  <div class="home">
    <h1>诘问 · GrillAI</h1>
    <p>首页已挂载到路由，后续页面照这个模式添加。</p>
    <p>Pinia 状态：{{ appStore.isLoading ? '加载中' : '空闲' }}</p>
    <button @click="appStore.setLoading(!appStore.isLoading)">切换状态</button>
  </div>
</template>

<style scoped>
.home {

  max-width: 800px;
  padding: 200px;
}
</style>
