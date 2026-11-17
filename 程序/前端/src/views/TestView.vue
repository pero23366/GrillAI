<script setup lang="ts">
import PageLayout from '@/components/common/PageLayout.vue';
import { useAppStore } from '@/stores/app'
import { onMounted } from 'vue'
import { fetchReport } from '@/api/report'

const appStore = useAppStore()

onMounted(async()=>{
    const r =await fetchReport()
    console.log('[step1]',r.runId,r.items.length,r.items[0])
})
</script>

<template>
<PageLayout bgColor="#000" contentColor="#ffffff">
    <h1>测试</h1>
    <p>这是测试页面。</p>
    <p>Pinia 状态：{{ appStore.isLoading ? '加载中' : '空闲' }}</p>
    <button @click="appStore.setLoading(!appStore.isLoading)">切换状态</button>
</PageLayout>
</template>

<style scoped>

</style>
