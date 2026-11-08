<script setup lang="ts">
import { useAppStore } from '@/stores/app'

const appStore = useAppStore()
</script>

<template>
  <div class="Register">
    <h1>注册</h1>
    <p>这是注册页面。</p>
    <p>Pinia 状态：{{ appStore.isLoading ? '加载中' : '空闲' }}</p>
    <button @click="appStore.setLoading(!appStore.isLoading)">切换状态</button>
  </div>
</template>

<style scoped>
.Register {

  max-width: 800px;
  padding: 200px;
}
</style>
