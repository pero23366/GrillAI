<script setup lang="ts">
import { ref,watch  } from 'vue'
import { useRouter } from 'vue-router'
import PageLayout from '@/components/common/PageLayout.vue'
import { submitReport } from '@/api/report'
import { hasFolderBridge, pickFolder } from '@/api/folder'
import { setTestStage } from '@/utils/testSession'

// 这里只需要跳转；读 URL 参数是报告页的事，本页用不到 useRoute
const router = useRouter()

// 判断是不是示例模式。注意这不是运行时读配置，是构建时就被替换成字面量的
const IS_MOCK = import.meta.env.VITE_USE_MOCK === '1'
const DEMO_PATH = 'D:\\code\\my-app'
// 输入状态放 sessionStorage：页面跳转回来/同窗口刷新还在，关窗即清
const TEST_INPUT_KEY = 'grill.testInput'
function readSavedInput(): string {
  try {
    const saved = sessionStorage.getItem(TEST_INPUT_KEY)
    if (saved !== null) return saved
  } catch {
    // 隐私模式或存储被禁用：退回默认值
  }
  return IS_MOCK ? DEMO_PATH : ''
}
const projectPath = ref(readSavedInput())    // 输入框的值，由 v-model 双向绑定
const submitting = ref(false)   // 提交中：用来禁用按钮 + 换文案，防重复点击
const hint = ref('')            // 错误提示；空字符串表示没有错误
// 只有桌面版 preload 注入，网页演示不显示“选择文件夹”
const canPick = hasFolderBridge()
const picking = ref(false)

async function chooseFolder() {
  if (submitting.value || picking.value) return
  picking.value = true
  try {
    const picked = await pickFolder(projectPath.value)
    // 取消或失败返回 null：不改原值，也不清掉已有提示
    if (picked) {
      projectPath.value = picked
      hint.value = ''
    }
  } finally {
    picking.value = false
  }
}

import { checkProjectPath, writeProject } from '@/utils/projectPath'

async function start() {
  const r = checkProjectPath(projectPath.value)
  if (!r.ok) {
    hint.value = r.message
    return
  }

  hint.value = ''
  submitting.value = true

  try {
    const { runId } = await submitReport({ projectPath: r.value })
    setTestStage('report')
    writeProject(r.value)
    router.push({ name: 'report', params: { runId } })
  } catch (e) {
    hint.value = e instanceof Error ? e.message : '提交失败，请稍后再试'
  } finally {
    submitting.value = false
  }
}

// 网页演示：点击示例路径 = 填入示例路径并直接提交体检
async function startDemo() {
  if (!IS_MOCK || submitting.value) return
  projectPath.value = DEMO_PATH
  await start()
}

// 每次改动立即记进 sessionStorage；存不了不影响输入与体检
watch(projectPath, (value) => {
  try {
    sessionStorage.setItem(TEST_INPUT_KEY, value)
  } catch {
    // 忽略存储异常
  }
})


</script>

<template>
  <!-- bgColor 也走变量：纸色只该在 :root 里定义一次 -->
  <PageLayout bgColor="var(--c-paper)" contentColor="transparent">
    <div class="setup">
      <!-- 直接复用公共排版类，不再自己定义一份 28px/深色/下边距 -->
      <h1 class="paper-title">开始体检</h1>
      <p class="paper-lead setup-lead">
        填上项目所在的文件夹，我们去里面找那些「看起来正常、其实已经出事」的地方。
      </p>

      <!-- 用 form 而不是裸 button：这样按回车键也能提交 -->
      <form class="setup-form" @submit.prevent="start">
        <label class="setup-label" for="project-path">输入项目路径</label>
        <div class="setup-path-row">
          <input id="project-path" v-model="projectPath" class="setup-input" type="text" placeholder="例如:D:\code\my-app"
            autocomplete="off" spellcheck="false" />
          <button v-if="canPick" type="button" class="setup-pick" :disabled="submitting || picking"
            @click="chooseFolder">
            {{ picking ? '选择中…' : '选择文件夹' }}
          </button>
        </div>
        <p v-if="IS_MOCK" class="paper-note setup-demo">
          示例路径：
          <button type="button" class="setup-demo-link" :disabled="submitting" title="点击用示例路径直接体检" @click="startDemo">{{
            DEMO_PATH }}</button>
          · 点击直接体检
        </p>
        <!-- 只在这一行出错时才存在，不是隐藏 -->
        <p v-if="hint" class="setup-error">{{ hint }}</p>
        <button type="submit" class="paper-button setup-go" :disabled="submitting">
          {{ submitting ? '正在体检…' : '开始体检' }}
        </button>
      </form>
    </div>
  </PageLayout>
</template>

<style scoped>
/* 只剩本页独有的东西：居中、表单、输入框。排版和按钮全部来自 style.css */
.setup {
  text-align: center;
}

/* paper-lead 是给左对齐正文用的，这里要跟标题一起居中并收窄 */
.setup-lead {
  max-width: 460px;
  margin: 0 auto 28px;
}

.setup-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 420px;
  margin: 0 auto;
  text-align: left;
  /* 标题居中，表单内容左对齐才好读 */
}

.setup-label {
  font-size: 13px;
  color: var(--c-paper-note);
}

.setup-input {
  padding: 10px 12px;
  border: 1px solid var(--c-paper-line);
  background: var(--c-paper-field);
  color: var(--c-paper-ink);
  font-family: inherit;
  /* input 默认不继承字体，不写会变成系统默认字 */
  font-size: 16px;
}

.setup-input:focus {
  outline: none;
  border-color: var(--c-paper-ink);
  /* 聚焦时描边变深，比发光更符合纸面 */
}

.setup-path-row {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 8px;
}

.setup-path-row .setup-input {
  flex: 1 1 220px;
  min-width: 0;
}

.setup-pick {
  flex: none;
  padding: 0 14px;
  border: 1px solid var(--c-paper-line);
  background: transparent;
  color: var(--c-paper-ink);
  font-size: 14px;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color .15s, color .15s, opacity .15s;
}

.setup-pick:hover:not(:disabled) {
  border-color: var(--c-paper-ink);
  color: var(--c-paper-ink);
}

.setup-pick:disabled {
  opacity: .5;
  cursor: not-allowed;
}


.setup-error {
  margin: 0;
  font-size: 13px;
  color: var(--c-paper-danger);
}

/* 复用 .paper-button，只覆盖这一处需要的宽度和禁用态 */
.setup-go {
  margin-top: 8px;
  padding: 10px 32px;
}

.setup-go:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.setup-demo {
  margin: 0;
}

.setup-demo-link {
  padding: 0;
  border: 0;
  border-bottom: 1px dashed var(--c-paper-note);
  background: none;
  color: var(--c-paper-note);
  font: inherit;
  cursor: pointer;
  transition: color .15s, border-color .15s;
}

.setup-demo-link:hover:not(:disabled) {
  color: var(--c-paper-ink);
  border-bottom-color: var(--c-paper-ink);
}

.setup-demo-link:disabled {
  opacity: .5;
  cursor: not-allowed;
}


</style>
