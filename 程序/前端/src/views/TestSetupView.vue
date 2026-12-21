<script setup lang="ts">
import { computed,ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { submitReport } from '@/api/report'
import { hasFolderBridge, pickFolder } from '@/api/folder'
import { checkProjectPath, writeProject } from '@/utils/projectPath'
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
// 封面流程 02 亮起时，纸上页码同步成 02；03 还不存在，先不切
const stepNo = computed(() => (submitting.value ? '02' : '01'))
const hint = ref('')            // 错误提示；空字符串表示没有错误
const pathInput = ref<HTMLInputElement | null>(null)
// 只有桌面版 preload 注入，网页演示不显示“选择文件夹”
const canPick = hasFolderBridge()
const picking = ref(false)

// 输入框一改就清掉上一次的红字，避免旧错误跟着新值走
function onInput() {
  if (hint.value) hint.value = ''
}

// 跳过导航用：把焦点送回项目路径输入框
// 不用 href="#projectPath"：当前是 hash 路由，点一下会把路由带跑
function focusInput() {
  pathInput.value?.focus()
}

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

async function start() {
  const r = checkProjectPath(projectPath.value)
  if (!r.ok) {
    hint.value = r.message
    pathInput.value?.focus()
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
  <div class="test-page">
    <!-- 跳过导航：用 @click.prevent 聚焦输入框，避免 hash 路由被 href 带跑 -->
    <a class="skip-link" href="#projectPath" @click.prevent="focusInput">跳到项目路径输入框</a>

    <div class="desk">
      <article class="book" aria-label="诘问体检 · 立案页">
        <!-- 左：布面书壳 -->
        <aside class="cover" aria-label="体检流程">
          <p class="cover-kicker">GRILLAI · 体检</p>
          <h2 class="cover-title">体检</h2>
          <div class="cover-rule" aria-hidden="true"></div>

          <p class="cover-label">本次流程</p>
          <ol class="cover-steps">
            <li class="step" :class="{ 'is-current': !submitting, 'is-done': submitting }">
              <span class="step-no">01</span>
              <span class="step-name">选定项目</span>
              <span class="step-page">p.01</span>
            </li>
            <li class="step" :class="{ 'is-current': submitting, 'is-lit': submitting }">
              <span class="step-no">02</span>
              <span class="step-name">逐条翻查</span>
              <span class="step-page">p.02</span>
            </li>
            <li class="step">
              <span class="step-no">03</span>
              <span class="step-name">装订成书</span>
              <span class="step-page">p.03</span>
            </li>
          </ol>


          <p class="cover-quote">
            代码说「没问题」。<br />
            这一页问的是：真的吗。
          </p>

          <div class="cover-foot">
            <RouterLink class="cover-link" to="/book">
              质疑之书 · 十页判据 <span aria-hidden="true">→</span>
            </RouterLink>
          </div>
        </aside>

        <!-- 右：活页纸 -->
        <section class="sheet" aria-labelledby="checkup-title">
          <header class="sheet-head">
            <span class="head-left">
              <span>诘问</span>
              <span class="head-sep" aria-hidden="true"></span>
              <span>开始体检</span>
            </span>
            <span class="head-right">本地检查 · 不上传代码</span>
          </header>

          <div class="sheet-body">
            <div class="hero">
              <div class="hero-main">
                <p class="eyebrow"><span class="eyebrow-line" aria-hidden="true"></span>本次体检 · CHECKUP</p>
                <h1 id="checkup-title">开始体检</h1>
              </div>
              <div class="hero-side" aria-hidden="true">
                <span class="hero-num">{{ stepNo }}</span>
                <span class="hero-meta">STEP {{ stepNo }} / 03</span>
              </div>
            </div>

            <p class="lead">
              填上项目所在的文件夹。我们去翻一翻那些「看起来正常、其实已经出事」的地方。
            </p>

            <div class="rule" aria-hidden="true"></div>

            <!-- 用 form 而不是裸 button：这样按回车键也能提交 -->
            <form class="checkup-form" novalidate @submit.prevent="start">
              <div class="field-head">
                <label for="projectPath"><span class="field-no">01</span>项目路径</label>
                <span class="field-meta">只读检查 · 不改项目文件</span>
              </div>

              <div class="path-row" :class="{ 'has-error': !!hint }">
                <input id="projectPath" ref="pathInput" v-model="projectPath" name="projectPath" type="text"
                  placeholder="例如 D:\code\my-app" autocomplete="off" spellcheck="false" :readonly="submitting"
                  :aria-invalid="hint ? 'true' : undefined" :aria-describedby="hint ? 'pathHint pathError' : 'pathHint'"
                  @input="onInput" />
                <button v-if="canPick" class="pick-btn" type="button" :disabled="submitting || picking"
                  @click="chooseFolder">
                  {{ picking ? '选择中…' : '选择文件夹' }}
                </button>
              </div>

              <div class="field-foot">
                <span v-if="IS_MOCK" class="example-wrap">
                  或填入
                  <button class="example-link" type="button" :disabled="submitting" title="点击用示例路径直接体检"
                    @click="startDemo">{{ DEMO_PATH }}</button>
                </span>
                <span class="enter-hint" id="pathHint">按 <kbd>Enter</kbd> 开始</span>
              </div>

              <!-- 只在这一行出错时才存在，不是隐藏 -->
              <p v-if="hint" id="pathError" class="field-error" role="alert">{{ hint }}</p>

              <button class="start-btn" :class="{ 'is-loading': submitting }" type="submit" :disabled="submitting"
                :aria-busy="submitting ? 'true' : 'false'">
                <span class="start-text">{{ submitting ? '正在体检…' : '开始体检' }}</span>
                <span class="start-arrow" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="M5 12h13m0 0-5-5m5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8"
                      stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </span>
              </button>
            </form>

            <footer class="sheet-note">
              <span>检查完成后，会装订成一本可逐页翻看的报告。</span>
              <span class="note-right">不会改动项目文件</span>
            </footer>
          </div>

          <div class="folio" aria-hidden="true">01 / 01</div>
        </section>
      </article>
    </div>
  </div>
</template>


<style scoped>
/* =========================================================
   体检首屏：布面书壳 + 活页纸（立案页）
   局部变量只作用在 .test-page 内，不污染全站
   ========================================================= */
.test-page {
  --paper: #f6f4ef;
  --ink: #1c1b19;
  --ink-2: #54514b;
  --ink-3: #6f6a61;
  --ink-4: #8a8478;
  --rule: #cfc6b4;
  --rule-firm: #b8af9d;
  --red: #b23a2e;
  --cover: #2b2620;
  --cover-ink: #cfc6b4;
  --cover-ink-2: #8f8672;
  --cover-bright: #fbf7ec;

  --serif: "Noto Serif SC", "Source Han Serif SC", "Songti SC", "STZhongsong", "SimSun", serif;
  --sans: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
  --mono: ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace;

  /* 纸纤维：与 book.css 同一张噪点图 */
  --noise: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)' opacity='0.18'/%3E%3C/svg%3E");

  /* 撑满 main-content：内容少时居中，内容多时由 main-content 滚动 */
  flex: 1 0 auto;
  width: 100%;
  min-width: 320px;
  display: flex;
  flex-direction: column;
  background: var(--c-paper);
  color: var(--ink);
  font-family: var(--sans);
  font-size: 14px;
  line-height: 1.8;
  -webkit-font-smoothing: antialiased;
}

/* 元素重置用 :where() 压低权重，后面所有类选择器才能正常覆盖 margin */
.test-page :where(h1, h2, p, ol, ul) {
  margin: 0;
}

.test-page :where(ol, ul) {
  padding: 0;
  list-style: none;
}

.test-page :where(button, input) {
  font: inherit;
  color: inherit;
}

.test-page :where(button) {
  -webkit-tap-highlight-color: transparent;
}

.test-page :where(svg) {
  display: block;
}

.test-page :where(a) {
  color: inherit;
  text-decoration: none;
}

.test-page :where(:focus-visible) {
  outline: 2px solid var(--red);
  outline-offset: 3px;
}

.skip-link {
  position: fixed;
  left: 12px;
  top: -48px;
  z-index: 200;
  padding: 8px 12px;
  border: 1px solid var(--rule-firm);
  background: var(--paper);
  color: var(--ink);
  font-size: 12px;
  transition: top 0.2s;
}

.skip-link:focus {
  top: 10px;
}

/* =========================================================
   桌面与书
   ========================================================= */
.desk {
  flex: 1;
  min-height: 0;
  display: grid;
  place-items: center;
  padding: 26px 24px 30px;
  background: var(--c-paper);
}

.book {
  --gutter: 96px;
  --pad-r: 44px;
  --head-h: 46px;
  --cover-w: 296px;

  position: relative;
  display: flex;
  width: min(1010px, 100%);
  align-self: stretch;
  max-height: 820px;
  min-height: 0;

  overflow: hidden;
  border-radius: 2px;
  box-shadow: 0 30px 70px -44px rgba(48, 38, 22, 0.75);
  animation: ts-book-in 0.5s cubic-bezier(0.2, 0.72, 0.3, 1) both;
}

/* ---------------- 左：布面书壳 ---------------- */
.cover {
  position: relative;
  flex: none;
  width: var(--cover-w);
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding: clamp(16px, 4vh, 36px) 26px 0 34px;
  overflow: hidden;
  border-radius: 2px 0 0 2px;
  color: var(--cover-ink);
  background-color: var(--cover);
  /* 布纹：横向 + 纵向两组细线交织，左上角一点受光 */
  background-image:
    repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.016) 0 1px, transparent 1px 3px),
    repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.05) 0 1px, transparent 1px 3px),
    radial-gradient(130% 90% at 0% 0%, rgba(255, 255, 255, 0.07), transparent 58%);
}

/* 壳与纸之间那道 1px 缝 */
.cover::after {
  content: "";
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 1px;
  background: rgba(0, 0, 0, 0.55);
}

/* ---------------- 左：布面书壳 ---------------- */
.cover {
  position: relative;
  flex: none;
  width: var(--cover-w);
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding: clamp(16px, 4vh, 36px) 26px 0 34px;
  overflow: hidden;
  border-radius: 2px 0 0 2px;
  color: var(--cover-ink);
  background-color: var(--cover);
  background-image:
    repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.016) 0 1px, transparent 1px 3px),
    repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.05) 0 1px, transparent 1px 3px),
    radial-gradient(130% 90% at 0% 0%, rgba(255, 255, 255, 0.07), transparent 58%);
}

.cover::after {
  content: "";
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 1px;
  background: rgba(0, 0, 0, 0.55);
}

.cover-kicker {
  flex: none;
  font-family: var(--mono);
  font-size: 10px;
  line-height: 1.6;
  letter-spacing: 0.22em;
  color: var(--cover-ink-2);
  white-space: nowrap;
}

.cover-title {
  flex: none;
  margin-top: clamp(6px, 1.4vh, 12px);
  font-family: var(--serif);
  font-size: clamp(20px, 3vh, 26px);
  font-weight: 500;
  line-height: 1.3;
  letter-spacing: 0.1em;
  color: var(--cover-bright);
}

.cover-rule {
  flex: none;
  height: 1px;
  margin: clamp(8px, 2vh, 20px) 0 clamp(10px, 2.4vh, 22px);
  background: linear-gradient(90deg, rgba(207, 198, 180, 0.4), rgba(207, 198, 180, 0.03));
}

.cover-label {
  flex: none;
  font-family: var(--mono);
  font-size: 10px;
  line-height: 1.6;
  letter-spacing: 0.22em;
  color: var(--cover-ink-2);
}

.cover-steps {
  flex: none;
  margin-top: clamp(4px, 1.2vh, 12px);
  display: flex;
  flex-direction: column;
  gap: 0;
}

.step {
  position: relative;
  display: grid;
  grid-template-columns: 26px minmax(0, 1fr) auto;
  align-items: baseline;
  gap: 8px;
  padding: clamp(4px, 1vh, 9px) 0;
  color: var(--cover-ink-2);
  font-size: clamp(12px, 1.7vh, 13.5px);
  line-height: 1.5;
}

.step-no {
  font-family: var(--mono);
  font-size: 10px;
  letter-spacing: 0.06em;
  opacity: 0.75;
}

.step-name {
  font-family: var(--sans);
  white-space: nowrap;
}

.step-page {
  font-family: var(--mono);
  font-size: 9px;
  letter-spacing: 0.1em;
  opacity: 0.55;
  white-space: nowrap;
}

.step.is-done {
  color: var(--cover-ink);
}

.step.is-current {
  color: var(--cover-bright);
}

.step.is-current::before {
  content: "";
  position: absolute;
  left: -12px;
  top: 50%;
  width: 2px;
  height: clamp(14px, 2.2vh, 18px);
  transform: translateY(-50%);
  background: var(--red);
}

.step.is-current .step-no {
  color: #d9a49b;
  opacity: 1;
}

.step.is-current .step-page {
  opacity: 0.8;
}

.cover-quote {
  flex: none;
  margin-top: auto;
  padding-left: 14px;
  border-left: 1px solid rgba(207, 198, 180, 0.28);
  font-family: var(--serif);
  font-size: clamp(12px, 1.6vh, 14px);
  line-height: 2;
  letter-spacing: 0.06em;
  color: rgba(207, 198, 180, 0.62);
  text-wrap: pretty;
}

.cover-foot {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: clamp(10px, 1.8vh, 16px);
  padding: clamp(5px, 1.6vh, 16px) 0 clamp(5px, 1.4vh, 14px);
  border-top: 1px solid rgba(207, 198, 180, 0.18);
}

.cover-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--cover-ink);
  font-family: var(--sans);
  font-size: clamp(12px, 1.7vh, 14px);
  line-height: 1.6;
  letter-spacing: 0.04em;
  white-space: nowrap;
  cursor: pointer;
  transition: color 0.15s ease;
}

.cover-link span {
  font-family: var(--mono);
  font-size: 11px;
  transition: transform 0.18s ease;
}

.cover-link:hover {
  color: var(--cover-bright);
}

.cover-link:hover span {
  transform: translateX(3px);
}

.cover-link:focus-visible {
  outline-color: var(--cover-ink);
}

/* ---------------- 右：活页纸 ---------------- */
.sheet {
  position: relative;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  border-radius: 0 2px 2px 0;
  background-color: var(--paper);
  background-image: var(--noise);
  background-repeat: repeat;
  background-blend-mode: multiply;
  box-shadow: 0 26px 60px -34px rgba(72, 58, 34, 0.55);
  color: var(--ink);
}

/* 装订暗部：靠脊的一侧背光 */
.sheet::before {
  content: "";
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: calc(var(--gutter) - 4px);
  z-index: 1;
  pointer-events: none;
  background: linear-gradient(90deg, rgba(118, 102, 74, 0.085), rgba(118, 102, 74, 0.025) 58%, transparent);
}

/* 活页孔：透出的是书壳色 */
.sheet::after {
  content: "";
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: calc(var(--gutter) * 2 / 3);
  z-index: 2;
  pointer-events: none;
  background-repeat: no-repeat;
  background-image:
    radial-gradient(circle at 50% 15%, var(--cover) 0 6.5px, rgba(0, 0, 0, 0.28) 6.5px 7.8px, transparent 9px),
    radial-gradient(circle at 50% 38%, var(--cover) 0 6.5px, rgba(0, 0, 0, 0.28) 6.5px 7.8px, transparent 9px),
    radial-gradient(circle at 50% 61%, var(--cover) 0 6.5px, rgba(0, 0, 0, 0.28) 6.5px 7.8px, transparent 9px),
    radial-gradient(circle at 50% 84%, var(--cover) 0 6.5px, rgba(0, 0, 0, 0.28) 6.5px 7.8px, transparent 9px);
}

/* 页眉 */
.sheet-head {
  position: absolute;
  z-index: 3;
  top: 0;
  left: var(--gutter);
  right: var(--pad-r);
  height: var(--head-h);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-bottom: 1px solid var(--rule);
  font-family: var(--mono);
  font-size: 10px;
  line-height: 1;
  letter-spacing: 0.16em;
  color: var(--ink-4);
  white-space: nowrap;
}

.head-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.head-sep {
  width: 18px;
  height: 1px;
  background: var(--rule-firm);
}

.head-right {
  color: var(--ink-4);
}

/* 正文滚动框：窗口偏矮、内容超出时只在这一层滚 */
.sheet-body {
  position: absolute;
  z-index: 3;
  inset: var(--head-h) var(--pad-r) 50px var(--gutter);
  display: flex;
  flex-direction: column;
  padding-top: clamp(14px, 2vh, 26px);
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

.sheet-body::-webkit-scrollbar {
  display: none;
}

/* 页码 */
.folio {
  position: absolute;
  z-index: 4;
  right: var(--pad-r);
  bottom: 22px;
  font-family: var(--mono);
  font-size: 11px;
  line-height: 1;
  letter-spacing: 0.1em;
  color: var(--ink-4);
  pointer-events: none;
}

/* ---------------- 页首：标题区 ---------------- */
.hero {
  flex: none;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
}

.eyebrow {
  display: flex;
  align-items: center;
  gap: 9px;
  font-family: var(--mono);
  font-size: 10px;
  line-height: 1.6;
  letter-spacing: 0.16em;
  color: var(--red);
  white-space: nowrap;
}

.eyebrow-line {
  width: 18px;
  height: 1px;
  background: var(--red);
}

.hero h1 {
  margin-top: 8px;
  font-family: var(--serif);
  font-size: clamp(36px, 3.6vw, 46px);
  font-weight: 500;
  line-height: 1.2;
  letter-spacing: 0.04em;
  color: var(--ink);
}

.hero-side {
  flex: none;
  padding-bottom: 3px;
  text-align: right;
  user-select: none;
}

.hero-num {
  display: block;
  font-family: var(--serif);
  font-size: clamp(38px, 4.2vw, 54px);
  font-weight: 400;
  line-height: 0.9;
  letter-spacing: 0.02em;
  color: #dcd4c5;
}

.hero-meta {
  display: block;
  margin-top: 8px;
  font-family: var(--mono);
  font-size: 9px;
  line-height: 1;
  letter-spacing: 0.14em;
  color: var(--ink-4);
}

.lead {
  flex: none;
  max-width: 29em;
  margin-top: clamp(8px, 1.5vh, 14px);
  font-size: clamp(13.5px, 1.15vw, 15px);
  line-height: 1.95;
  color: var(--ink-2);
  text-wrap: pretty;
}

.rule {
  flex: none;
  height: 1px;
  margin: clamp(14px, 2.4vh, 26px) 0 clamp(12px, 1.9vh, 18px);
  background: var(--rule);
}

/* =========================================================
   表单：沿用配置页「路径输入框 + 次按钮」的规范
   ========================================================= */
.checkup-form {
  flex: none;
  display: flex;
  flex-direction: column;
  margin-bottom: clamp(14px, 2.4vh, 24px);
}

.field-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
}

.field-head label {
  display: inline-flex;
  align-items: baseline;
  gap: 7px;
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.6;
  letter-spacing: 0.05em;
  color: var(--ink);
}

.field-no {
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 400;
  letter-spacing: 0.04em;
  color: var(--red);
}

.field-meta {
  font-family: var(--mono);
  font-size: 10px;
  line-height: 1.6;
  letter-spacing: 0.03em;
  color: var(--ink-4);
  white-space: nowrap;
}

.path-row {
  display: flex;
  align-items: stretch;
  gap: 8px;
}

.path-row input {
  flex: 1;
  min-width: 0;
  height: 46px;
  padding: 0 12px;
  border: 1px solid var(--rule-firm);
  border-radius: 3px;
  background: #fff;
  color: var(--ink);
  font-family: var(--mono);
  font-size: 13.5px;
  line-height: 1.4;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.path-row input::placeholder {
  color: var(--ink-4);
  opacity: 1;
}

.path-row input:hover {
  border-color: var(--ink-3);
}

.path-row input:focus {
  outline: none;
  border-color: var(--ink-2);
  box-shadow: 0 0 0 3px rgba(28, 27, 25, 0.055);
}

.path-row input:read-only {
  background: var(--paper);
}

.path-row.has-error input {
  border-color: var(--red);
  box-shadow: 0 0 0 3px rgba(178, 58, 46, 0.09);
}

.path-row.has-error {
  animation: ts-field-shake 0.3s ease;
}

.pick-btn {
  flex: none;
  height: 46px;
  padding: 0 16px;
  border: 1px solid var(--rule-firm);
  border-radius: 3px;
  background: transparent;
  color: var(--ink);
  font-size: 13px;
  line-height: 1;
  letter-spacing: 0.03em;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
}

.pick-btn:hover:not(:disabled) {
  background: rgba(28, 27, 25, 0.05);
  border-color: var(--ink-3);
}

.pick-btn:active:not(:disabled) {
  transform: translateY(1px);
}

.pick-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.field-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 18px;
  margin-top: 9px;
  font-size: 11.5px;
  line-height: 1.6;
  color: var(--ink-4);
}

.example-wrap {
  display: inline-flex;
  align-items: baseline;
  gap: 5px;
  white-space: nowrap;
}

.example-link {
  padding: 0 0 1px;
  border: 0;
  border-bottom: 1px dashed var(--ink-4);
  background: none;
  color: var(--ink-3);
  font-family: var(--mono);
  font-size: 11.5px;
  line-height: 1.5;
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
}

.example-link:hover:not(:disabled) {
  color: var(--ink);
  border-bottom-color: var(--ink);
}

.example-link:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.enter-hint {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-left: auto;
  white-space: nowrap;
  font-size: 11px;
}

.enter-hint kbd {
  padding: 1px 5px;
  border: 1px solid var(--rule-firm);
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.5);
  font-family: var(--mono);
  font-size: 10.5px;
  line-height: 1.55;
  color: var(--ink-3);
}

.field-error {
  margin-top: 8px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--red);
}

/* 主行动：墨色 + 纸色 + 方角 */
.start-btn {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 50px;
  margin-top: clamp(12px, 2vh, 18px);
  padding: 0 9px 0 22px;
  border: 1px solid var(--ink);
  border-radius: 3px;
  background: var(--ink);
  color: var(--paper);
  font-family: var(--serif);
  font-size: 16px;
  font-weight: 500;
  line-height: 1;
  letter-spacing: 0.16em;
  cursor: pointer;
  transition: background-color 0.2s ease, transform 0.18s ease, box-shadow 0.2s ease;
}

.start-btn::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(105deg, transparent 22%, rgba(255, 255, 255, 0.09) 48%, transparent 72%);
  transform: translateX(-115%);
  transition: transform 0.6s ease;
}

.start-btn:hover:not(.is-loading) {
  background: #33302a;
  transform: translateY(-1px);
  box-shadow: 0 12px 22px -16px rgba(28, 27, 25, 0.65);
}

.start-btn:hover:not(.is-loading)::before {
  transform: translateX(115%);
}

.start-btn:active:not(.is-loading) {
  transform: translateY(0);
}

.start-btn:focus-visible {
  outline: 2px solid var(--red);
  outline-offset: 3px;
}

.start-arrow {
  flex: none;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--paper);
  color: var(--ink);
  transition: transform 0.22s ease;
}

.start-arrow svg {
  width: 16px;
  height: 16px;
}

.start-btn:hover:not(.is-loading) .start-arrow {
  transform: translateX(3px);
}

.start-btn.is-loading {
  cursor: progress;
  transform: none;
}

.start-btn.is-loading .start-arrow svg {
  display: none;
}

.start-btn.is-loading .start-arrow::after {
  content: "";
  width: 14px;
  height: 14px;
  border: 2px solid rgba(28, 27, 25, 0.22);
  border-top-color: var(--ink);
  border-radius: 50%;
  animation: ts-spin 0.8s linear infinite;
}

.sheet-note {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-top: auto;
  padding-top: 11px;
  border-top: 1px solid var(--rule);
  font-size: 10.5px;
  line-height: 1.7;
  letter-spacing: 0.02em;
  color: var(--ink-4);
}

.note-right {
  flex: none;
  font-family: var(--mono);
  font-size: 9.5px;
  letter-spacing: 0.06em;
  white-space: nowrap;
}

/* =========================================================
   响应式：与产品书壳相同的三档（宽屏 / 721–1080 / ≤720）
   ========================================================= */
@media (max-width: 1080px) and (min-width: 721px) {
  .book {
    --gutter: 66px;
    --pad-r: 26px;
    --cover-w: 210px;
  }

  .cover {
    padding: 30px 16px 0 20px;
  }

  .cover-title {
    font-size: 21px;
  }

  .cover-rule {
    margin: 16px 0 20px;
  }

  .cover-steps {
    margin-top: 10px;
  }

  .step {
    grid-template-columns: 22px minmax(0, 1fr) auto;
    gap: 6px;
    padding: 8px 0;
    font-size: 12.5px;
  }

  .step-no {
    font-size: 9.5px;
  }

  .step-page {
    font-size: 8.5px;
  }

  .cover-quote {
    padding-left: 14px;
    font-size: 12px;
    line-height: 1.9;
  }

  .cover-foot {
    margin-top: 10px;
    padding: 8px 0 10px;
  }

  .cover-link {
    font-size: 12px;
    gap: 6px;
  }

  .sheet-head {
    font-size: 9px;
    letter-spacing: 0.12em;
  }

  .sheet-body {
    padding-top: 20px;
  }

  .hero h1 {
    font-size: 36px;
  }

  .hero-num {
    font-size: 40px;
  }
}

@media (max-height: 760px) and (min-width: 721px) {
  .cover-quote {
    display: none;
  }

  .cover-foot {
    margin-top: auto;
  }
}

@media (max-width: 720px) {
  .desk {
    display: block;
    padding: 10px 10px 14px;
  }

  .book {
    --gutter: 42px;
    --pad-r: 18px;

    flex-direction: column;
    width: 100%;
    height: auto;
    min-height: 0;
    border-radius: 2px;
    box-shadow: 0 20px 42px -28px rgba(48, 38, 22, 0.6);
  }

  /* 书壳横过来：只留一排流程标签，像配置页移动端 */
  /* 书壳横过来：只留一排流程标签，像配置页移动端 */
  .cover {
    width: 100%;
    padding: 0 12px;
    flex-direction: row;
    border-radius: 2px 2px 0 0;
  }

  .cover::after {
    display: none;
  }

  .cover-kicker,
  .cover-title,
  .cover-rule,
  .cover-label,
  .cover-quote,
  .cover-foot {
    display: none;
  }

  .cover-steps {
    flex: 1;
    width: 100%;
    min-width: 0;
    flex-direction: row;
    gap: 2px;
    margin: 0;
  }

  .step {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 12px 4px 10px;
    font-size: 12px;
    white-space: nowrap;
  }

  .step.is-current::before {
    left: 0;
    right: 0;
    top: auto;
    bottom: 0;
    width: auto;
    height: 2px;
    transform: none;
  }

  .step-page {
    display: none;
  }


  .sheet {
    display: flex;
    flex-direction: column;
    min-height: 540px;
    border-radius: 0 0 2px 2px;
  }

  /* 装订暗部：从上往下 */
  .sheet::before {
    left: 0;
    right: 0;
    top: 0;
    bottom: auto;
    width: auto;
    height: var(--gutter);
    background: linear-gradient(180deg, rgba(118, 102, 74, 0.1), rgba(118, 102, 74, 0.03) 58%, transparent);
  }

  /* 活页孔：横排在上边 */
  .sheet::after {
    left: 0;
    right: 0;
    top: 0;
    bottom: auto;
    width: auto;
    height: calc(var(--gutter) * 2 / 3);
    background-image:
      radial-gradient(circle at 15% 50%, var(--cover) 0 5px, rgba(0, 0, 0, 0.28) 5px 6px, transparent 7px),
      radial-gradient(circle at 38% 50%, var(--cover) 0 5px, rgba(0, 0, 0, 0.28) 5px 6px, transparent 7px),
      radial-gradient(circle at 61% 50%, var(--cover) 0 5px, rgba(0, 0, 0, 0.28) 5px 6px, transparent 7px),
      radial-gradient(circle at 84% 50%, var(--cover) 0 5px, rgba(0, 0, 0, 0.28) 5px 6px, transparent 7px);
  }

  .sheet-head {
    position: static;
    flex: none;
    height: 34px;
    margin: calc(var(--gutter) + 8px) 18px 0;
    font-size: 9px;
    letter-spacing: 0.1em;
  }

  .sheet-head .head-right {
    font-size: 8.5px;
    letter-spacing: 0.06em;
  }

  .sheet-body {
    position: static;
    inset: auto;
    flex: 1;
    overflow: visible;
    padding: 16px 18px 44px;
  }

  .hero-side {
    padding-bottom: 2px;
  }

  .hero-num {
    font-size: 40px;
  }

  .hero h1 {
    margin-top: 8px;
    font-size: clamp(30px, 7.6vw, 38px);
  }

  .lead {
    margin-top: 10px;
    font-size: 14px;
    line-height: 1.9;
  }

  .rule {
    margin: 18px 0 16px;
  }

  .field-meta {
    font-size: 9.5px;
  }

  .path-row input {
    height: 44px;
    font-size: 13px;
  }

  .pick-btn {
    height: 44px;
    padding: 0 11px;
    font-size: 12.5px;
  }

  .enter-hint {
    display: none;
  }

  .start-btn {
    height: 50px;
    font-size: 15px;
  }

  .sheet-note {
    margin-top: 24px;
    font-size: 10px;
  }

  .note-right {
    display: none;
  }

  .folio {
    right: 18px;
    bottom: 14px;
    font-size: 10px;
  }
}

@media (max-width: 420px) {
  .sheet-head {
    margin-left: 16px;
    margin-right: 16px;
    letter-spacing: 0.06em;
  }

  .sheet-head .head-right {
    font-size: 8px;
  }

  .sheet-body {
    padding-left: 16px;
    padding-right: 16px;
  }

  .hero-side {
    display: none;
  }
}

@media (max-width: 350px) {
  .step {
    font-size: 11px;
    gap: 4px;
  }

  .step-no {
    font-size: 8px;
  }

  .sheet-head .head-right {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {

  .book,
  .hero,
  .lead,
  .rule,
  .checkup-form,
  .sheet-note,
  .path-row.has-error,
  .start-btn,
  .start-btn::before,
  .start-btn.is-loading .start-arrow::after,
  .skip-link,
  .step,
  .cover-link,
  .step.is-lit::before,
  .step.is-lit .step-no,
  .cover-link span {
    animation: none !important;
    transition: none !important;
  }

}
</style>
