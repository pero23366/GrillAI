<script setup lang="ts">
import { useAppStore } from '@/stores/app'

const appStore = useAppStore()
</script>

<template>
  <div class="test">
    <h1>测试</h1>
    <p>这是测试页面。</p>
    <p>Pinia 状态：{{ appStore.isLoading ? '加载中' : '空闲' }}</p>
    <button @click="appStore.setLoading(!appStore.isLoading)">切换状态</button>
  </div>
</template>

<style scoped>
.test {

  max-width: 800px;
  padding: 200px;
}
</style>
