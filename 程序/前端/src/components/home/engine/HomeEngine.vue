<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import './engine.css'

const rootEl = ref<HTMLElement | null>(null)
let io: IntersectionObserver | null = null

onMounted(() => {
  const root = rootEl.value
  if (!root) return

  const items = Array.from(root.querySelectorAll<HTMLElement>('.reveal'))

  // 老环境或不支持 IO：直接显示，不做入场
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-in'))
    return
  }

  // 滚动发生在 .main-content 上，所以观察的 root 要指定它，而不是 window
  const scroller = root.closest('.main-content') as HTMLElement | null

  io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-in')
        io?.unobserve(entry.target)
      })
    },
    {
      root: scroller,
      threshold: 0.16,
      rootMargin: '0px 0px -8% 0px',
    }
  )

  items.forEach((el) => io?.observe(el))
})

onBeforeUnmount(() => {
  io?.disconnect()
  io = null
})
</script>

<template>
  <section ref="rootEl" class="engine" aria-labelledby="engine-title">
    <div class="engine-inner">
      <header class="engine-head reveal">
        <div>
          <p class="engine-kicker">
            <span class="engine-kicker-line"></span>COLOPHON · 引擎室
          </p>
          <h2 id="engine-title">一本能执行的书，<br />背后只有三件事。</h2>
        </div>
        <p class="engine-lead">
          不是又一个 AI 在替你判断。是固定判据、本机进程，和写死的规则——
          模型不参与判定，退出码不撒谎。
        </p>
      </header>

      <div
        class="flow reveal"
        role="img"
        aria-label="一条请求线：页面到本机 Server，再到 check.mjs 判据，最后产出报告或 Hook 证据。"
      >
        <div class="flow-node">
          <span class="flow-idx">01</span>
          <b>页面</b>
          <small>体检 / 配置 / 诘作</small>
        </div>

        <span class="flow-link"><i></i><em>请求</em></span>

        <div class="flow-node">
          <span class="flow-idx">02</span>
          <b>本机 Server</b>
          <small>Express · 127.0.0.1</small>
        </div>

        <span class="flow-link"><i></i><em>子进程</em></span>

        <div class="flow-node flow-node--hot">
          <span class="flow-idx">03</span>
          <b>check.mjs</b>
          <small>只跑启用的判据</small>
        </div>

        <span class="flow-link"><i></i><em>证据</em></span>

        <div class="flow-node">
          <span class="flow-idx">04</span>
          <b>两处落点</b>
          <small>报告书页 / Hook 回传</small>
        </div>
      </div>

      <div class="engine-grid">
        <article class="engine-card reveal">
          <span class="engine-card-no">01 / 跑</span>
          <h3>一次体检，<br />就是起一个子进程。</h3>
          <p>
            <code>POST /api/reports</code> 收下项目路径，后端起
            <code>check.mjs --json --only …</code>，把启用判据各跑一遍：
            正则、命令退出码、<code>npm audit</code> 的返回。命中位置与结果写回报告，前端跳
            <code>/report/{runId}</code> 排成一本书。
          </p>
          <div class="engine-card-chips">
            <span>POST /api/reports</span>
            <span>check.mjs --only</span>
            <span>runs/run-*.json</span>
          </div>
        </article>

        <article class="engine-card reveal">
          <span class="engine-card-no">02 / 存</span>
          <h3>只写该写的文件，<br />写前先给你看。</h3>
          <p>
            判据与 Hook 选择分开存进 <code>book/settings.json</code>，自动检查永远是两者的交集。
            Hook 先由 <code>POST /api/hook/plan</code> 给出 before / after，确认后才
            <code>/api/hook/apply</code> 合并进项目的 <code>.codebuddy/settings.json</code>：
            原有 hooks 一条不动，坏配置先备份。
          </p>
          <div class="engine-card-chips">
            <span>enabledCriterionIds</span>
            <span>hookCriterionIds</span>
            <span>hook/plan → apply</span>
          </div>
        </article>

        <article class="engine-card reveal">
          <span class="engine-card-no">03 / 拦</span>
          <h3>不是全都查，<br />是只拦该拦的。</h3>
          <p>
            Agent 退出时触发 Stop Hook，<code>grill-stop.mjs</code> 只取「启用判据 ∩ Hook 勾选」。
            空交集直接放行；缺工具判黄、不判红；真有红项，就把原始证据交回 Agent，
            这一轮不算完——它不替 Agent 改代码，只让「没过」藏不住。
          </p>
          <div class="engine-card-chips">
            <span>grill-stop.mjs</span>
            <span>空交集放行</span>
            <span>缺工具 = 黄</span>
          </div>
        </article>
      </div>

      <div class="engine-quote reveal">
        <p>“ 不承诺安全，只承诺知情。 ”</p>
        <span>这是它唯一敢许的诺。</span>
      </div>
    </div>
  </section>
</template>
