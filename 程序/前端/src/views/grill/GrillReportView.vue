<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { fetchReport } from '@/api/report'
import type { Report } from '@/types/report'
import PageLayout from '@/components/common/PageLayout.vue'
import ReportBook from '@/components/report/ReportBook.vue'

// useRoute 拿的是「当前地址的信息」，只读。改地址要用 useRouter
const route = useRoute()

// 三态：三者互斥，模板里 v-if / v-else-if 一条链走下来
const loading = ref(true)
const error = ref('')
const report = ref<Report | null>(null)

// 取数据。单独抽成函数，是因为「重试」按钮要能再调一次
async function load() {
  loading.value = true
  error.value = ''

  try {
    // route.params.runId 的类型是 string | string[]，这里断言成 string
    const runId = route.params.runId as string
    report.value = await fetchReport(runId)
  } catch (e) {
    // 拦截器已经把后端错误翻译成人话了，这里只管接住
    error.value = e instanceof Error ? e.message : '加载失败'
  } finally {
    // 不管成功失败，loading 都要关掉，否则页面永远转圈
    loading.value = false
  }
}

onMounted(load)

// 同一个组件从 /report/results/a 跳到 /report/results/b 时不会重新挂载，
// onMounted 不会再跑，所以得盯着 runId 变化
watch(() => route.params.runId, load)
</script>

<template>
  <PageLayout bgColor="#dcd5c5" contentColor="transparent">
    <p v-if="loading" class="state">正在装订…</p>

    <div v-else-if="error" class="state">
      <p>{{ error }}</p>
      <button type="button" class="retry" @click="load">重试</button>
    </div>

    <ReportBook v-else-if="report" :report="report" />
  </PageLayout>
</template>

<style scoped>
.state {
  text-align: center;
  color: #54514b;
}

.retry {
  margin-top: 12px;
  padding: 6px 16px;
  border: 1px solid #b8af9d;
  background: transparent;
  color: #1c1b19;
  cursor: pointer;
}
</style>
