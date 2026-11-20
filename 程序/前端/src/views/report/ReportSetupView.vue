<script setup lang="ts">
import { useRouter } from 'vue-router'
import PageLayout from '@/components/common/PageLayout.vue'


const router = useRouter()

function start()
{
    router.push({name:'report-result',params:{runId: 'demo'}})
}
</script>

<template>
  <PageLayout bgColor="#dcd5c5" contentColor="transparent">
    <div class="setup">
      <h1 class="setup-title">开始一次诘问</h1>
      <p class="setup-hint">设置项随后填进来。</p>
      <button type="button" class="setup-go" @click="start">开始</button>
    </div>
  </PageLayout>
</template>

<style scoped>
.setup {
  text-align: center;
}

.setup-title {
  font-size: 28px;
  margin: 0 0 12px;
  color: #1c1b19;
}

.setup-hint {
  margin: 0 0 28px;
  color: #54514b;
}

.setup-go {
  padding: 10px 32px;
  border: 1px solid #1c1b19;
  background: #1c1b19;
  color: #f6f4ef;
  cursor: pointer;
}
</style>