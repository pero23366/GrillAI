<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import type { AgentLine, WorkStatus } from '@/types/work'
import type { ReportSummary } from '@/types/report'

// 组件不认识状态机，只收事实和事件。这样它能单独截图审查，也能被测试直接挂载
const props = defineProps<{
  status: WorkStatus      // 只为给根节点加 st-* ：哪些块出现由 CSS 决定
  sessionId: string
  task: string
  path: string
  startedAt: string
  editable: boolean
  lines: AgentLine[]
  formError: string | null
  reportLabel: string
  note: string
  summary: ReportSummary  // 1 红 2 黄 7 绿 —— 来自 report.json，不在这里编
  autoCheckCount: number | null
  autoCheckLoading: boolean
  autoCheckError: string | null
  hookSetupRequired: boolean
  cliMissing: boolean
  canPick: boolean
  demo?: boolean        // 网页演示模式才显示示例路径
  demoPath?: string     // 示例路径文本，由 WorkView 传进来
  authRequired: boolean
  canOpenAuth: boolean
}>()

const emit = defineEmits<{
  (e: 'update:task', v: string): void
  (e: 'update:path', v: string): void
  (e: 'start'): void
  (e: 'setupHook'): void
  (e: 'stop'): void
  (e: 'again'): void
  (e: 'report'): void
  (e: 'pick'): void
  (e: 'demoStart'): void
  (e: 'openAuth'): void
}>()

const logEl = ref<HTMLElement | null>(null)
const scrolled = ref(false)

// 新行进账就滚到底。必须等 nextTick —— 不然新节点还没进 DOM，
// scrollHeight 还是旧值，只会滚到"上一行"
watch(() => props.lines.length, async () => {
  await nextTick()
  const el = logEl.value
  if (el) el.scrollTop = el.scrollHeight
})

// 滚过一屏才给顶上加渐隐，提示"上面还有"
function onScroll() {
  scrolled.value = (logEl.value?.scrollTop ?? 0) > 2
}

function onEnter(e: KeyboardEvent) {
  // 中文输入法选词时的回车只用于上屏，不触发开始
  if (e.isComposing) return
  if (props.status !== 'idle' || !props.editable) return
  e.preventDefault()
  emit('start')
}
const authEl = ref<HTMLElement | null>(null)

watch(() => props.authRequired, async (v) => {
  if (!v) return
  await nextTick()
  const box = logEl.value
  const g = authEl.value
  if (!box || !g) return
  box.scrollTop += g.getBoundingClientRect().top - box.getBoundingClientRect().top - 6
})

</script>

<template>
  <!-- 双类名：bk-body 给位置和滚动，wk-body 给这一页的排法 -->
  <section class="bk-body wk-body" :class="[`st-${status}`, { 'has-auth': authRequired }]">
    <p class="wk-eyebrow">WORK · 会话 {{ sessionId }}</p>

    <!-- 先选项目：确定在哪做 -->
    <div class="wk-path">
      <span class="wk-path-l">项目</span>
      <input class="wk-path-in" :value="path" :readonly="!editable" placeholder="例：D:\code\my-app" spellcheck="false"
        autocomplete="off" aria-label="项目目录" @keydown.enter="onEnter"
        @input="emit('update:path', ($event.target as HTMLInputElement).value)" />
      <button v-if="canPick" class="wk-ghost" type="button" :disabled="!editable" @click="emit('pick')">
        选择文件夹
      </button>
    </div>

    <p v-if="demo && editable" class="wk-demo">
      示例路径：
      <button type="button" class="wk-demo-link" title="点击用演示路径和任务直接开始" @click="emit('demoStart')">{{ demoPath
      }}</button>
      · 点击直接开始
    </p>

    <!-- 再选检查方式并写任务：左边选 Hook，右边写要做什么 -->
    <div class="wk-task-row">
      <RouterLink class="wk-hook-pick" to="/book?chapter=hook" :title="autoCheckError ?? '去质疑之书选择收工自动检查的判据'">
        <span class="wk-hook-k">选 Hook</span>
        <span class="wk-hook-v">
          <template v-if="autoCheckLoading">读取中…</template>
          <template v-else-if="autoCheckCount !== null">
            自动查 {{ autoCheckCount }} 条
          </template>
          <template v-else>未读取</template>
        </span>
      </RouterLink>

      <!-- 任务不是标题：底下永远留一条写字线，运行中只变只读 -->
      <input class="wk-task" :value="task" :readonly="!editable" placeholder="例：写一个 .txt 文本，里面写“写入成功”"
        spellcheck="false" autocomplete="off" aria-label="这一页的活" @keydown.enter="onEnter"
        @input="emit('update:task', ($event.target as HTMLInputElement).value)" />
    </div>

    <!-- 项目已经在上面显示，这里不再重复路径 -->
    <p class="wk-meta">
      起于 {{ startedAt }} · 共查 <b>{{ summary.total }}</b> 条
    </p>


    <p v-if="formError" class="wk-err">{{ formError }}</p>
    <div v-if="cliMissing" class="wk-hook-setup-row">
      <RouterLink class="wk-link wk-hook-setup" to="/configure/agent">
        去配置页安装并注册 CodeBuddy CLI →
      </RouterLink>
    </div>
    <div v-if="hookSetupRequired" class="wk-hook-setup-row">
      <button class="wk-link wk-hook-setup" type="button" @click="emit('setupHook')">
        去配置页安装收工 Hook →
      </button>
    </div>
    <div class="wk-actions">
      <button class="wk-btn" type="button" @click="emit('start')">开始</button>
      <span class="wk-hint">codebuddy · 非交互 · 只在这个目录里动</span>
    </div>

    <!-- 规矩只在新会话出现：它写的是"我承诺什么"，跑起来就不该还占着纸 -->
    <dl class="wk-pact">
      <div>
        <dt>目录</dt>
        <dd>只在这个目录里动 · 不接收任意命令，也不接收任意可执行文件路径</dd>
      </div>
      <div>
        <dt>收工</dt>
        <dd>退出即跑 {{ summary.total }} 条判据 · 数字进报告 · 关掉窗口还能读</dd>
      </div>
      <div>
        <dt>停止</dt>
        <dd>收整个进程树 · 不留端口 · 不留半截会话</dd>
      </div>
    </dl>

    <div class="wk-out-head">
      <h3>它写的</h3>
      <div class="wk-out-tools">
        <span class="wk-out-count">{{ lines.length }} 行</span>
        <button class="wk-ghost wk-stop" type="button" @click="emit('stop')">停止</button>
        <button class="wk-ghost wk-back" type="button" @click="emit('again')">返回</button>
      </div>
    </div>

    <div ref="logEl" class="wk-out-scroll" :class="{ 'is-scrolled': scrolled }" @scroll="onScroll">

      <div class="wk-log">
        <p v-if="!lines.length" class="wk-log-empty">这一页还是空的。</p>

        <!-- 每一行是结构，不是 HTML 字符串：日志将来是子进程的真实输出，
           用 v-html 等于把它当代码执行 -->
        <p v-for="(l, i) in lines" :key="i" class="wk-line"
          :class="{ 'is-need': l.tone === 'need', 'is-ok': l.tone === 'ok', 'is-last': i === lines.length - 1 }">
          <span class="m">{{ l.mark }}</span>
          <span class="t">
            <span v-for="(p, j) in l.parts" :key="j" :class="{ mono: p.mono }">{{ p.v }}</span>
          </span>
          <span class="n">{{ l.note }}</span>
        </p>
      </div>
      <section v-if="authRequired" ref="authEl" class="wk-auth-guide" role="status">
        <p class="wk-auth-title">登录失效（401）· 按下面顺序处理</p>
        <ol class="wk-auth-steps">
          <li>
            先检测并关掉<strong>其他电脑</strong>上同时占线的 CodeBuddy / WorkBuddy（包括托盘和后台进程）；
            这台电脑上的 CodeBuddy、WorkBuddy 可以一起开，不用关。
          </li>
          <li>
            在命令行里先输入 <code>/logout</code>，再输入 <code>/login</code>。<code>/logout</code>后可能自动登入一次，不要点免扫码的「上次登录」；
            点界面下面的「用其他账号登录 / 其他登录方式」，再用手机扫码；也可以自动登录后再手动输入一次 <code>/login</code>
          </li>
          <li>
            扫码成功后回到这一页重新点「开始」。还不行就再试一遍。
          </li>
        </ol>
        <button v-if="canOpenAuth" type="button" class="wk-link" @click="emit('openAuth')">
          打开命令行重新登录
        </button>
      </section>
    </div>
    <div class="wk-strip">
      <div>
        <p class="wk-strip-k">收工体检 · {{ summary.total }} 条判据</p>
        <p class="wk-strip-v">
          <b class="r">{{ summary.red }} 红</b> ·
          <b class="y">{{ summary.yellow }} 黄</b> ·
          <b class="g">{{ summary.green }} 绿</b>
        </p>
      </div>
      <div class="wk-strip-r">
        <button class="wk-btn" type="button" @click="emit('report')">{{ reportLabel }}</button>
        <button class="wk-link" type="button" @click="emit('again')">再跑一次</button>
      </div>
    </div>

    <p class="wk-note">{{ note }}</p>
  </section>
</template>
