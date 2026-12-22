<script setup lang="ts">
import { DESKTOP_RELEASE } from '@/config/download'
import logoUrl from '@/assets/logo.svg'
import reportImg from '@/assets/report-red.png'
import './hero.css'

// 暂时用 scrollIntoView 滚到翻书区；等翻书逻辑做好后换成统一跳章方法
function showGuide() {
  document.querySelector('.hm-home .journey')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero-inner">
      <div class="hero-copy">
        <p class="hero-kicker">质疑之书 · 使用指引</p>

        <h1 class="hero-title" id="hero-title">
          AI 写完了。<br />
          <em>现在轮到你<span>检查它。</span></em>
        </h1>

        <p class="hero-lead">
          它说「能跑、最佳实践」。可密钥有没有写死、<code>.env</code> 有没有进 git、权限是不是只在前端拦——
          <strong>你甚至不知道该从哪里问起。</strong>
        </p>

        <p class="hero-lead hero-lead--sub">
          诘问把「该怀疑什么」写成 <b>10 条机器能判的判据</b>。两条路，把它送到你面前。
        </p>

        <div class="hero-cta">
          <a class="btn btn--lg" :href="DESKTOP_RELEASE.url" target="_blank" rel="noopener">
            <span class="btn__main">下载桌面版</span>
            <span class="btn__meta">Windows 10/11 · v{{ DESKTOP_RELEASE.version }}</span>
            <span class="btn__arrow" aria-hidden="true">↓</span>
          </a>

          <button class="link-arrow" type="button" @click="showGuide">
            往下滑，翻开书 <span aria-hidden="true">↓</span>
          </button>
        </div>

        <p class="hero-boundary">代码不出本机 · 不承诺安全，只承诺知情</p>

        <div class="hero-index" aria-label="两条使用路线">
          <button class="idx-btn" type="button">
            <span class="idx-btn__no">A</span>
            <span class="idx-btn__body">
              <b>手动 · 体检</b>
              <small>下载桌面版 → 选文件夹 → 翻报告</small>
            </span>
            <span class="idx-btn__arrow" aria-hidden="true">→</span>
          </button>

          <button class="idx-btn idx-btn--red" type="button">
            <span class="idx-btn__no">B</span>
            <span class="idx-btn__body">
              <b>自动 · 诘作</b>
              <small>配置 Agent 与 Hook → 派活 → 收工拦截</small>
            </span>
            <span class="idx-btn__arrow" aria-hidden="true">→</span>
          </button>
        </div>
      </div>

      <!-- 右栏视觉：立着的精装《质疑之书》+ 报告样张浮卡 -->
      <div class="hero-visual" aria-hidden="true">
        <div class="hero-stage">
          <div class="hero-stage__halo"></div>
          <div class="hero-stage__ring"></div>

          <div class="hero-stamp">
            <span>先知情</span>
            <span>再上线</span>
          </div>

          <div class="book3d">
            <div class="book3d__pages"></div>

            <div class="book3d__cover">
              <img class="book3d__logo" :src="logoUrl" alt="" />
              <span class="book3d__brand">GRILLAI · THE BOOK OF QUESTIONS</span>
              <span class="book3d__title">质疑之书</span>
              <span class="book3d__rule"></span>
              <span class="book3d__sub">把该怀疑什么<br />写成机器能判的判据</span>
              <span class="book3d__seal">诘</span>
              <span class="book3d__foot">诘问 · GrillAI</span>
            </div>

            <div class="book3d__ribbon"></div>
          </div>

          <figure class="snap snap--report">
            <span class="snap__tape"></span>
            <img :src="reportImg" alt="" />
            <figcaption><span>体检报告 · 红页</span><span>真实样张</span></figcaption>
          </figure>

          <div class="snap snap--note">
            <span class="snap__dot"></span>
            <span class="snap__code">1 红 · 2 黄 · 7 绿</span>
            <small>示例报告</small>
          </div>

          <div class="snap snap--stamp">不承诺安全<br />只承诺知情</div>
        </div>
      </div>
    </div>
    
    <!-- 首屏底部下滑提示：红线上下呼吸，点击同样滚到翻书区 -->
    <button class="hero-cue" type="button" aria-label="往下滑，进入翻书指引" @click="showGuide">
      <span class="hero-cue__line"></span>
      <span>继续往下滑 · 书会自己翻开</span>
    </button>

  </section>
</template>
