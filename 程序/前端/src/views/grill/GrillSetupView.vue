<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import PageLayout from '@/components/common/PageLayout.vue'
import { submitReport } from '@/api/report'


const router = useRouter()

const projectPath = ref('')

const submitting = ref(false)

const hint = ref('')

async function start() {
  // trim 去掉首尾空格：用户复制路径时经常会带上一个空格，肉眼看不出来
  const path = projectPath.value.trim()

  if (!path) {
    hint.value = '请先输入"一个"你想要检测的项目的"文件夹路径"'
    return
  }
  hint.value = ''
  submitting.value=true

  try{
    const {runId}=await submitReport({projectPath:path})
    router.push({name:'grill-report',params:{runId}})
  }catch(e)
  {
    hint.value=e instanceof Error?e.message:'提交失败，请稍后再试'
  }finally
  {
    submitting.value=false
  }

}
</script>

<template>
  <PageLayout bgColor="#dcd5c5" contentColor="transparent">
    <div class="setup">
      <h1 class="setup-title">开始诘问</h1>
      <p class="setup-hint">填上项目所在的文件夹，我们去里面找那些「看起来正常、其实已经出事」的地方。</p>
      <!-- 用 form 而不是裸 button：这样按回车键也能提交 -->
      <form class="setup-form" @submit.prevent="start">
        <label class="setup-label" for="project-path">输入项目路径</label>
        <input id="project-path" v-model="projectPath" class="setup-input" type="text" placeholder="例如:D:\code\my-app"
          autocomplete="off" spellcheck="false" />
        <p v-if="hint" class="setup-error">{{ hint }}</p>
        <button type="submit" class="setup-go" :disabled="submitting">
          {{ submitting?'正在扫描...':'开始' }}</button>
      </form>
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
  line-height: 1.7;
}

.setup-form {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
  max-width: 420px;
  margin: 0 auto;
  text-align: left;
}

.setup-label {
  font-size: 13px;
  color: #6f6a61;
}

.setup-input {
  padding: 10px 12px;
  border: 1px solid #b8af9d;
  background: #f6f4ef;
  color: #1c1b19;
  font-family: inherit;
  font-size: 15px;
}

.setup-input:focus {
  outline: none;
  border-color: #1c1b19;
}

.setup-error {
  margin: 0;
  font-size: 13px;
  color: #b23a2e;
}

.setup-go {
  margin-top: 8px;
  padding: 10px 32px;
  border: 1px solid #1c1b19;
  background: #1c1b19;
  color: #f6f4ef;
  font-size: 15px;
  cursor: pointer;
}
.setup-go:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

</style>