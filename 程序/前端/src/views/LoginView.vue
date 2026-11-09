<script setup lang="ts">
import PageLayout from '@/components/common/PageLayout.vue';
import { useAppStore } from '@/stores/app'

const appStore = useAppStore()
</script>

<template>
  <PageLayout bgColor="#000" contentColor="#ffffff">
    <h1>登录</h1>
    <p>这是登录页面。</p>
    <p>Pinia 状态：{{ appStore.isLoading ? '加载中' : '空闲' }}</p>
    <button @click="appStore.setLoading(!appStore.isLoading)">切换状态</button>
  </PageLayout>
</template>

<style scoped>

</style>
