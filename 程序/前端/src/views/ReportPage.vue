<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fetchReport } from '@/api/report'
import type { Report } from '@/types/report'
import PageLayout from '@/components/common/PageLayout.vue'
import ReportBook from '@/components/report/book/ReportBook.vue'
import { readTestReport, saveTestReport, setTestStage } from '@/utils/testSession'

// useRoute 拿的是「当前地址的信息」，只读。改地址要用 useRouter
const route = useRoute()
const router = useRouter()

// 首次渲染就从现场还原，避免回来时闪“正在装订…”
const firstRunId = route.params.runId as string
const restored = readTestReport()
const sameAsRoute = restored?.report.runId === firstRunId

const loading = ref(!sameAsRoute)
const error = ref('')
const report = ref<Report | null>(sameAsRoute ? restored!.report : null)
const page = ref(sameAsRoute ? restored!.page : 0)

// 取数据。单独抽成函数，是因为「重试」按钮要能再调一次
async function load() {
  const runId = route.params.runId as string
  error.value = ''

  // 地址就是当前现场里的那份报告：直接还原，不请求
  const saved = readTestReport()
  if (saved && saved.report.runId === runId) {
    report.value = saved.report
    page.value = saved.page
    setTestStage('report')
    loading.value = false
    return
  }

  loading.value = true
  try {
    // route.params.runId 的类型是 string | string[]，这里断言成 string
    const fetched = await fetchReport(runId)
    report.value = fetched
    page.value = 0
    saveTestReport(fetched, 0)
    setTestStage('report')
  } catch (e) {
    // 拦截器已经把后端错误翻译成人话了，这里只管接住
    error.value = e instanceof Error ? e.message : '加载失败'
  } finally {
    // 不管成功失败，loading 都要关掉，否则页面永远转圈
    loading.value = false
  }
}

onMounted(load)

watch(() => route.params.runId, load)

// 翻页时同步覆盖同一份现场
watch(page, (next) => {
  if (report.value) saveTestReport(report.value, next)
})
// 再来一次：回到体检输入页重新开始，不重新提交当前报告
function again() {
  setTestStage('input')
  void router.push({ name: 'test-setup' })
}

</script>

<template>
  <PageLayout bgColor="#dcd5c5" contentColor="transparent">
    <p v-if="loading" class="state">正在装订…</p>

    <div v-else-if="error" class="state">
      <p>{{ error }}</p>
      <button type="button" class="retry" @click="load">重试</button>
    </div>

    <template v-else-if="report">
      <ReportBook :key="report.runId" :report="report" v-model:page="page" />
      <div class="report-again">
        <button type="button" class="again" @click="again">再来一次</button>
      </div>
    </template>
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

.report-again {
  flex: none;
  display: flex;
  justify-content: center;
  margin-top: 4px;
}

.again {
  padding: 7px 22px;
  border: 1px solid #b8af9d;
  background: transparent;
  color: #1c1b19;
  font-size: 13px;
  letter-spacing: .04em;
  cursor: pointer;
  transition: border-color .15s;
}

.again:hover {
  border-color: #1c1b19;
}
</style>
