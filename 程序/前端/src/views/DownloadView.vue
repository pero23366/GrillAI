<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { DESKTOP_RELEASE } from '@/config/download'
import { useReleaseStore } from '@/stores/release'
import logoUrl from '@/assets/logo.svg'
import qrUrl from '@/assets/download-qr.png'

const release = useReleaseStore()

onMounted(() => {
  void release.ensureLoaded()
})

// 只有真的读到远端清单（且不低于本页版本）才敢叫「最新版本」
const versionLabel = computed(() =>
  release.checked && (release.result.status === 'same' || release.result.status === 'newer')
    ? '最新版本'
    : '当前版本',
)

// 清单成功读取且版本不旧时才有备用链接；旧版或降级时不显示
const alternatives = computed(() => release.result.alternatives ?? [])

</script>


<template>
  <div class="dl-page">
    <div class="dl-wrap">
      <!-- 主卡片：左内容 + 右票据 -->
      <section class="dl-card" aria-labelledby="dlTitle">
        <div class="dl-main">
          <div class="dl-kicker">
            <span class="kicker-chip"><span class="kicker-dot" aria-hidden="true"></span>Windows 桌面版</span>
            <span class="kicker-note">本机读写 · 无需账号</span>
          </div>

          <h1 class="dl-title" id="dlTitle">把诘问装到你的电脑上</h1>

          <p class="dl-lead">
            桌面版能读你本机的项目文件夹，网页版读不到。所有检查都在本机完成，代码不会离开这台电脑。
          </p>

          <div class="dl-rule" aria-hidden="true"></div>

          <div class="dl-action">
            <!-- 有地址时是真链接，没地址时是禁用按钮：不给一个会 404 的入口 -->
            <a v-if="DESKTOP_RELEASE.ready" class="dl-btn" :href="release.url" target="_blank" rel="noopener">
              <svg class="dl-btn-icon" viewBox="0 0 20 20" width="17" height="17" aria-hidden="true">
                <path d="M10 3v9m0 0 3.4-3.4M10 12 6.6 8.6M4 14.5v1.2c0 .7.6 1.3 1.3 1.3h9.4c.7 0 1.3-.6 1.3-1.3v-1.2"
                  fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span>下载 v{{ release.version }}</span>
            </a>
            <button v-else class="dl-btn" type="button" disabled>
              <svg class="dl-btn-icon" viewBox="0 0 20 20" width="17" height="17" aria-hidden="true">
                <path d="M10 3v9m0 0 3.4-3.4M10 12 6.6 8.6M4 14.5v1.2c0 .7.6 1.3 1.3 1.3h9.4c.7 0 1.3-.6 1.3-1.3v-1.2"
                  fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span>即将发布</span>
            </button>

            <p class="dl-meta">
              <span>Windows 10 / 11</span>
              <span class="meta-dot" aria-hidden="true">·</span>
              <span>约 100 MB</span>
            </p>
          </div>

          <p v-if="release.showFallbackNote" class="dl-fallback" role="status">
            暂时查不到最新版本，以上为页面内置版本。
          </p>
          <details class="dl-slow">
            <summary class="dl-slow__sum">下载很慢？</summary>
            <div class="dl-slow__body">
              <div class="dl-slow__item dl-slow__item--qr">
                <p class="dl-slow__title">用手机下载，再传回电脑</p>
                <p class="dl-slow__desc">
                  如果电脑下得很慢，可以扫码（最好用相机扫码）打开下载页，在手机上下好安装包，再用「微信文件传输助手」或 USB 线传回电脑。
                </p>
                <img class="dl-slow__qr" :src="qrUrl" alt="扫码打开下载页" width="110" height="110" />
              </div>

              <div v-if="alternatives.length" class="dl-slow__item">
                <p class="dl-slow__title">夸克网盘下载</p>
                <ul class="dl-slow__alts">
                  <li v-for="alt in alternatives" :key="alt.url">
                    <a :href="alt.url" target="_blank" rel="noopener noreferrer">打开网盘分享</a>
                    <span v-if="alt.code" class="dl-slow__code">提取码：<b>{{ alt.code }}</b></span>
                  </li>
                </ul>
                <p class="dl-slow__desc">网盘可能需要登录或使用客户端；主按钮能下时优先用主按钮。</p>
              </div>
            </div>
          </details>

          <div class="dl-note" role="note">
            <span class="note-mark" aria-hidden="true">!</span>
            <p>
              <strong>安装提示</strong>
              安装时若弹出「Windows 已保护你的电脑」，点「更多信息」→「仍要运行」。安装包没有购买签名证书。
            </p>
          </div>
        </div>

        <!-- 右侧票据：版本、系统、大小一眼可见 -->
        <aside class="ticket" aria-label="安装包信息">
          <div class="ticket-head">
            <img class="ticket-logo" :src="logoUrl" alt="" width="44" height="44" />
            <div>
              <p class="ticket-kicker">DESKTOP RELEASE</p>
              <p class="ticket-name">诘问 · 桌面版</p>
            </div>
          </div>

          <div class="ticket-ver">
            <span class="ver-label">{{ versionLabel }}</span>
            <span class="ver-num">v{{ release.version }}</span>
          </div>

          <dl class="ticket-rows">
            <div class="ticket-row">
              <dt>系统</dt>
              <span class="leader" aria-hidden="true"></span>
              <dd>Windows 10 / 11</dd>
            </div>
            <div class="ticket-row">
              <dt>安装包</dt>
              <span class="leader" aria-hidden="true"></span>
              <dd>约 100 MB</dd>
            </div>
            <div class="ticket-row">
              <dt>语言</dt>
              <span class="leader" aria-hidden="true"></span>
              <dd>简体中文</dd>
            </div>
          </dl>

          <div class="ticket-foot" aria-hidden="true">
            <span class="barcode"></span>
            <span class="ticket-code">GRILLAI · WIN X64</span>
          </div>
        </aside>
      </section>

      <!-- 三张小卡：把「为什么是桌面版」拆开说 -->
      <ul class="facts" aria-label="桌面版说明">
        <li class="fact">
          <span class="fact-no">01</span>
          <h2>读得到你的项目</h2>
          <p>选中真实项目文件夹，检查 .env、依赖和项目里的检查记录。</p>
        </li>
        <li class="fact">
          <span class="fact-no">02</span>
          <h2>检查不出本机</h2>
          <p>所有体检在本机完成，代码不会上传到任何服务器。</p>
        </li>
        <li class="fact">
          <span class="fact-no">03</span>
          <h2>不用账号</h2>
          <p>以项目路径为键，没有登录和云同步；报告与配置只留在你电脑上。</p>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
/* =========================================================
   下载页：纸色底 + 主卡片（左内容）
   局部变量只作用在 .dl-page 内，不污染全站
   ========================================================= */
.dl-page {
  --paper: #f6f4ef;
  --paper-bright: #fbf9f4;
  --ink: #1c1b19;
  --ink-2: #54514b;
  --ink-3: #6f6a61;
  --ink-4: #8a8478;
  --rule-firm: #b8af9d;
  --gold: #b08a3e;
  --desk: #dcd5c5;

  --serif: "Noto Serif SC", "Source Han Serif SC", "Songti SC", "STZhongsong", "SimSun", serif;
  --mono: ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace;

  /* 纸纤维：与 book.css 同一张噪点图 */
  --noise: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)' opacity='0.18'/%3E%3C/svg%3E");

  /* 撑满 main-content：内容少时居中，内容多时由 main-content 自己滚 */
  flex: 1 0 auto;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: clamp(24px, 4vh, 42px) 24px clamp(30px, 4.6vh, 50px);
  background-color: var(--c-paper);
  background-image:
    var(--noise),
    radial-gradient(120% 90% at 50% 0%, #e5dfd2 0%, #dcd5c5 46%, #d2cab8 100%);
  color: var(--ink);
  font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
  font-size: 14px;
  line-height: 1.75;
  -webkit-font-smoothing: antialiased;
}

/* 用 :where() 把元素重置的权重降到 0，后面的类选择器才能覆盖 margin */
.dl-page :where(h1, h2, p, dl, dd) {
  margin: 0;
}

.dl-page :where(ul) {
  margin: 0;
  padding: 0;
  list-style: none;
}


.dl-wrap {
  width: 100%;
  max-width: 980px;
}

/* ---------- 主卡片：左内容 + 右票据 ---------- */
.dl-card {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 286px;
  border: 1px solid #c3baa8;
  border-radius: 4px;
  background-color: var(--paper);
  background-image: var(--noise), linear-gradient(180deg, var(--paper-bright) 0%, var(--paper) 100%);
  box-shadow:
    0 1px 0 rgba(255, 255, 255, 0.7) inset,
    0 26px 48px -28px rgba(40, 32, 20, 0.5),
    0 3px 10px rgba(40, 32, 20, 0.08);
}

.dl-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding: clamp(24px, 3.8vw, 40px) clamp(22px, 3.6vw, 42px) clamp(22px, 3.2vw, 34px);
}

/* ---------- 左栏：标签、标题、说明 ---------- */
.dl-kicker {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 14px;
}

.kicker-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 3px 10px 3px 9px;
  border: 1px solid #c3baa8;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.46);
  color: var(--ink-2);
  font-size: 11.5px;
  line-height: 1.7;
  letter-spacing: 0.08em;
}

.kicker-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--gold);
  box-shadow: 0 0 0 2px rgba(176, 138, 62, 0.18);
}

.kicker-note {
  color: var(--ink-4);
  font-size: 12px;
  letter-spacing: 0.04em;
}

.dl-title {
  margin-top: clamp(14px, 2.2vh, 20px);
  font-family: var(--serif);
  font-size: clamp(26px, 3.1vw, 36px);
  font-weight: 700;
  line-height: 1.28;
  letter-spacing: 0.02em;
  color: var(--ink);
  text-wrap: balance;
}

.dl-lead {
  max-width: 30em;
  margin-top: clamp(10px, 1.6vh, 14px);
  color: var(--ink-2);
  font-size: 14.5px;
  line-height: 1.9;
  text-wrap: pretty;
}

.dl-rule {
  height: 1px;
  margin: clamp(18px, 2.8vh, 26px) 0 clamp(16px, 2.4vh, 22px);
  background: linear-gradient(to right, var(--rule-firm), rgba(184, 175, 157, 0) 92%);
}

/* ---------- 下载按钮 ---------- */
.dl-action {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 16px;
}

.dl-btn {
  position: relative;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 12px 24px 12px 22px;
  border: 1px solid var(--ink);
  border-radius: 2px;
  background: var(--ink);
  color: #f6f4ef;
  font-family: inherit;
  font-size: 15px;
  line-height: 1.4;
  letter-spacing: 0.04em;
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
  box-shadow: 0 10px 20px -12px rgba(28, 27, 25, 0.6);
  transition: transform 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease;
}

.dl-btn::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(105deg, transparent 32%, rgba(255, 255, 255, 0.16) 46%, transparent 60%);
  transform: translateX(-120%);
  transition: transform 0.55s ease;
  pointer-events: none;
}

.dl-btn:not(:disabled):hover {
  background: #2f2c26;
  transform: translateY(-1px);
  box-shadow: 0 14px 24px -12px rgba(28, 27, 25, 0.66);
}

.dl-btn:not(:disabled):hover::after {
  transform: translateX(120%);
}

.dl-btn:not(:disabled):hover .dl-btn-icon {
  transform: translateY(2px);
}

.dl-btn:not(:disabled):active {
  transform: translateY(0);
  box-shadow: 0 6px 14px -10px rgba(28, 27, 25, 0.6);
}

.dl-btn:focus-visible {
  outline: 2px solid #6ba0cb;
  outline-offset: 3px;
}

.dl-btn:disabled {
  cursor: default;
  opacity: 0.72;
}

.dl-btn-icon {
  flex: none;
  transition: transform 0.16s ease;
}

.dl-meta {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--ink-3);
  font-size: 12.5px;
  letter-spacing: 0.02em;
  white-space: nowrap;
}

.dl-fallback {
  margin-top: 10px;
  color: var(--ink-3);
  font-size: 12.5px;
  line-height: 1.7;
}

/* ---------- 下载很慢？备用方式 ---------- */
.dl-slow {
  margin-top: clamp(14px, 2.2vh, 18px);
  border: 1px solid #c3baa8;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.34);
  color: var(--ink-3);
  font-size: 12.5px;
  line-height: 1.8;
}

.dl-slow__sum {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  color: var(--ink-2);
  font-weight: 600;
  cursor: pointer;
  list-style: none;
  user-select: none;
}

.dl-slow__sum::-webkit-details-marker {
  display: none;
}

.dl-slow__sum::after {
  content: "+";
  color: var(--ink-4);
  font-family: var(--mono);
  font-size: 14px;
  line-height: 1;
}

.dl-slow[open] .dl-slow__sum::after {
  content: "−";
}

.dl-slow__body {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  padding: 4px 12px 12px;
  border-top: 1px dashed rgba(184, 175, 157, 0.7);
}

.dl-slow__item {
  flex: 1 1 250px;
  min-width: 0;
}

.dl-slow__title {
  margin: 6px 0 0;
  color: var(--ink-2);
  font-weight: 600;
}

.dl-slow__desc {
  margin: 2px 0 0;
  font-size: 12px;
}

.dl-slow__qr {
  display: block;
  width: 110px;
  height: 110px;
  margin-top: 8px;
  border: 1px solid #c3baa8;
  border-radius: 2px;
  background: #fff;
  image-rendering: pixelated;
}

.dl-slow__alts {
  margin: 6px 0 0;
  padding: 0;
  list-style: none;
}

.dl-slow__alts li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
}

.dl-slow__alts a {
  color: #7a5a1e;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.dl-slow__code {
  color: var(--ink-2);
  font-family: var(--mono);
  font-size: 12px;
}

@media (max-width: 720px) {
  /* 手机上扫自己屏幕没意义，只留网盘入口 */
  .dl-slow__item--qr {
    display: none;
  }
}


.meta-dot {
  color: var(--rule-firm);
}

/* ---------- 安装提示 ---------- */
.dl-note {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-top: clamp(16px, 2.6vh, 24px);
  padding: 10px 14px 10px 12px;
  border-left: 2px solid var(--gold);
  border-radius: 0 2px 2px 0;
  background: rgba(176, 138, 62, 0.08);
  color: var(--ink-3);
  font-size: 12.5px;
  line-height: 1.8;
}

.note-mark {
  flex: none;
  width: 16px;
  height: 16px;
  margin-top: 3px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--gold);
  border-radius: 50%;
  color: var(--gold);
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
}

.dl-note strong {
  margin-right: 4px;
  color: var(--ink-2);
  font-weight: 600;
}

/* 矮窗口 / 桌面版带标题栏时收紧左栏留白 */
@media (min-width: 861px) and (max-height: 800px) {
  .dl-page {
    padding: 14px 24px 18px;
  }

  .dl-main {
    padding: 26px clamp(22px, 3.6vw, 42px) 22px;
  }

  .dl-title {
    margin-top: 12px;
  }

  .dl-lead {
    margin-top: 8px;
  }

  .dl-rule {
    margin: 14px 0;
  }

  .dl-note {
    margin-top: 14px;
  }
}

/* 窄屏左栏 */
@media (max-width: 720px) {
  .dl-page {
    align-items: flex-start;
    padding: 18px 14px 28px;
  }

  .dl-main {
    padding: 22px 18px 20px;
  }

  .dl-lead {
    font-size: 14px;
  }

  .dl-btn {
    width: 100%;
    padding: 12px 18px;
  }

  .dl-meta {
    width: 100%;
    justify-content: center;
  }
}

/* ---------- 右侧票据 ---------- */
.ticket {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 28px 24px 22px;
  border-left: 1px dashed var(--rule-firm);
  border-radius: 0 4px 4px 0;
  background-color: #ece5d5;
  background-image: var(--noise), linear-gradient(180deg, #f1ebde 0%, #ebe4d4 100%);
}

/* 票据上下各挖一个四分之一圆缺口，露出底下的纸色 */
.ticket::before,
.ticket::after {
  content: "";
  position: absolute;
  left: -9px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--desk);
  pointer-events: none;
}

.ticket::before {
  top: -9px;
  clip-path: inset(50% 0 0 50%);
}

.ticket::after {
  bottom: -9px;
  clip-path: inset(0 0 50% 50%);
}

.ticket-head {
  display: flex;
  align-items: center;
  gap: 12px;
}

.ticket-logo {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  filter: drop-shadow(0 4px 6px rgba(28, 27, 25, 0.18));
}

.ticket-kicker {
  font-family: var(--mono);
  font-size: 10px;
  line-height: 1.4;
  letter-spacing: 0.16em;
  color: var(--ink-4);
}

.ticket-name {
  margin-top: 2px;
  font-family: var(--serif);
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.03em;
  color: var(--ink);
}

.ticket-ver {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-top: clamp(16px, 2.6vh, 22px);
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(184, 175, 157, 0.7);
}

.ver-label {
  color: var(--ink-3);
  font-size: 12px;
  letter-spacing: 0.06em;
}

.ver-num {
  font-family: var(--mono);
  font-size: 25px;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: 0.01em;
  color: var(--ink);
}

.ticket-rows {
  margin-top: 10px;
}

.ticket-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 4px 0;
  font-size: 12.5px;
}

.ticket-row dt {
  flex: none;
  color: var(--ink-3);
  letter-spacing: 0.04em;
}

.ticket-row .leader {
  flex: 1;
  min-width: 12px;
  border-bottom: 1px dotted rgba(138, 132, 120, 0.7);
  transform: translateY(-3px);
}

.ticket-row dd {
  flex: none;
  color: var(--ink-2);
  font-family: var(--mono);
  font-size: 12px;
}

.ticket-foot {
  margin-top: auto;
  padding-top: clamp(16px, 2.8vh, 26px);
}

.barcode {
  display: block;
  height: 24px;
  background: repeating-linear-gradient(90deg,
      #1c1b19 0 2px,
      transparent 2px 4px,
      #1c1b19 4px 5px,
      transparent 5px 8px,
      #1c1b19 8px 11px,
      transparent 11px 13px,
      #1c1b19 13px 14px,
      transparent 14px 18px);
  opacity: 0.72;
}

.ticket-code {
  display: block;
  margin-top: 6px;
  font-family: var(--mono);
  font-size: 9.5px;
  line-height: 1.4;
  letter-spacing: 0.2em;
  text-align: center;
  color: var(--ink-4);
}

/* ---------- 底部三张小卡 ---------- */
.facts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-top: 14px;
}

.fact {
  padding: 15px 18px 14px;
  border: 1px solid #c7beac;
  border-radius: 3px;
  background-color: rgba(246, 244, 239, 0.66);
  transition: transform 0.16s ease, border-color 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease;
  animation: dl-rise 0.5s backwards cubic-bezier(0.2, 0.75, 0.25, 1);
}

.fact:nth-child(1) {
  animation-delay: 0.08s;
}

.fact:nth-child(2) {
  animation-delay: 0.14s;
}

.fact:nth-child(3) {
  animation-delay: 0.2s;
}

.fact:hover {
  transform: translateY(-2px);
  border-color: #a99e88;
  background-color: var(--paper);
  box-shadow: 0 12px 24px -18px rgba(40, 32, 20, 0.45);
}

.fact-no {
  font-family: var(--mono);
  font-size: 10.5px;
  letter-spacing: 0.14em;
  color: var(--ink-4);
}

.fact h2 {
  margin-top: 5px;
  font-family: var(--serif);
  font-size: 15px;
  font-weight: 600;
  line-height: 1.45;
  letter-spacing: 0.02em;
  color: var(--ink);
}

.fact p {
  margin-top: 5px;
  color: var(--ink-3);
  font-size: 12.5px;
  line-height: 1.8;
  text-wrap: pretty;
}

/* 主卡片入场：用 backwards 而不是 both，动画结束后 hover 上浮才不会被定住 */
.dl-card {
  animation: dl-rise 0.5s backwards cubic-bezier(0.2, 0.75, 0.25, 1);
}

@keyframes dl-rise {
  from {
    opacity: 0;
    transform: translateY(10px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 矮窗口 / 桌面版带标题栏时：票据与小卡同步收紧 */
@media (min-width: 861px) and (max-height: 800px) {
  .ticket {
    padding: 22px 24px 18px;
  }

  .ticket-ver {
    margin-top: 14px;
  }

  .facts {
    margin-top: 12px;
  }

  .fact {
    padding: 12px 18px 11px;
  }
}

/* ---------- 响应式 ---------- */
@media (max-width: 860px) {
  .dl-card {
    grid-template-columns: 1fr;
  }

  .ticket {
    border-left: 0;
    border-top: 1px dashed var(--rule-firm);
    border-radius: 0 0 4px 4px;
    padding: 20px 22px 18px;
  }

  .ticket::before,
  .ticket::after {
    display: none;
  }

  .ticket-ver {
    margin-top: 14px;
  }

  .ticket-rows {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px 20px;
  }

  .ticket-row .leader {
    display: none;
  }

  .ticket-row {
    justify-content: space-between;
    gap: 6px;
  }

  .ticket-foot {
    display: none;
  }
}

@media (max-width: 760px) {
  .facts {
    grid-template-columns: 1fr;
    gap: 10px;
  }

  .fact {
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr);
    column-gap: 8px;
    padding: 13px 16px 12px;
  }

  .fact-no {
    grid-row: 1 / span 2;
    padding-top: 3px;
  }

  .fact h2 {
    margin-top: 0;
  }

  .fact p {
    grid-column: 2;
    margin-top: 3px;
  }
}

@media (max-width: 720px) {
  .ticket {
    padding: 18px 18px 16px;
  }

  .ticket-rows {
    grid-template-columns: 1fr;
    gap: 0;
  }

  .ticket-row {
    padding: 3px 0;
  }
}

@media (prefers-reduced-motion: reduce) {

  .dl-card,
  .fact,
  .dl-btn,
  .dl-btn::after,
  .dl-btn-icon {
    animation-duration: 0.001ms !important;
    animation-delay: 0ms !important;
    transition-duration: 0.001ms !important;
  }
}
</style>
