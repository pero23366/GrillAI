<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { fetchReport } from '@/api/report'
import type { Report } from '@/types/report'
import PageLayout from '@/components/common/PageLayout.vue'
import ReportBook from '@/components/report/ReportBook.vue'


const report = ref<Report | null>(null)
//生命周期钩子
onMounted(async () => {
  report.value = await fetchReport()
})
</script>

<template>
   <PageLayout bgColor="#dcd5c5" contentColor="transparent">
    <ReportBook v-if="report" :report="report" />
  </PageLayout>
</template>

