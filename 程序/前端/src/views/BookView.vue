<script setup lang="ts">
import { useAppStore } from '@/stores/app'
import PageLayout from '@/components/common/PageLayout.vue'
const appStore = useAppStore()
</script>

<template>
<PageLayout bgColor="#000" contentColor="#ffffff">
    <h1>质疑之书</h1>
    <p>这是质疑之书页面。</p>
    <p>Pinia 状态：{{ appStore.isLoading ? '加载中' : '空闲' }}</p>
    <button @click="appStore.setLoading(!appStore.isLoading)">切换状态</button>
   
</PageLayout>

</template>

<style scoped>

</style>
