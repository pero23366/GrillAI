<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import PageLayout from '@/components/common/PageLayout.vue'
import { submitReport } from '@/api/report'

// 这里只需要跳转；读 URL 参数是报告页的事，本页用不到 useRoute
const router = useRouter()

const projectPath = ref('')    // 输入框的值，由 v-model 双向绑定
const submitting = ref(false)   // 提交中：用来禁用按钮 + 换文案，防重复点击
const hint = ref('')            // 错误提示；空字符串表示没有错误

// 判断是不是示例模式。注意这不是运行时读配置，是构建时就被替换成字面量的
const IS_MOCK = import.meta.env.VITE_USE_MOCK === '1'


async function start() {
  // trim 去掉首尾空格：用户复制路径时经常会带上一个空格，肉眼看不出来
  const path = projectPath.value.trim()

  if (!path) {
    hint.value = '请先填一个项目的文件夹路径'
    return
  }
  // 形状不对就当场拦下：省一次网络往返，也让 demo 模式不至于「输 2 也出书」
  if (!looksLikePath(path)) {
    hint.value = '这不像一个完整的文件夹路径，请从盘符开始，例如 D:\\code\\my-app'
    return
  }

  hint.value = ''
  submitting.value = true

  try {
    const { runId } = await submitReport({ projectPath: path })
    // 跳转用 name 不拼字符串：以后路由再改名，只改 router，这里不会漏
    router.push({ name: 'report', params: { runId } })
  } catch (e) {
    hint.value = e instanceof Error ? e.message : '提交失败，请稍后再试'
  } finally {
    // 不管成败都要解锁，否则失败一次按钮就永远点不动了
    submitting.value = false
  }
}
// 只判"长得像不像一个绝对路径"，不判它是否真的存在 ——
// 浏览器没有文件系统权限，存在性只能由后端用 Directory.Exists 判断。
function looksLikePath(p: string): boolean {
  return /^([A-Za-z]:[\\/])/.test(p)
}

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
        <input id="project-path" v-model="projectPath" class="setup-input" type="text" placeholder="例如:D:\code\my-app"
          autocomplete="off" spellcheck="false" />
        <p v-if="IS_MOCK" class="paper-note">
          示例模式：不会真的读取文件夹，任何路径都会展示同一份示例报告。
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
</style>
