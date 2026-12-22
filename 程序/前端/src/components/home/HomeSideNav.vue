<script setup lang="ts">
import { DESKTOP_RELEASE } from '@/config/download'
import logoUrl from '@/assets/logo.svg'
import './sidenav.css'
</script>

<template>
  <aside class="sidenav" aria-label="站内导航">
    <RouterLink class="sidenav__brand" to="/" aria-label="诘问 GrillAI 首页">
      <img class="sidenav__logo" :src="logoUrl" alt="" />
      <span class="sidenav__name">诘问</span>
      <span class="sidenav__en">GrillAI</span>
    </RouterLink>

    <div class="sidenav__rule" aria-hidden="true"></div>

    <p class="sidenav__eyebrow">
      <span class="sidenav__eyebrow-dot" aria-hidden="true"></span>
      使用指引 · GUIDE
    </p>

    <nav class="sidenav__nav" aria-label="产品导航">
      <button type="button" class="sidenav__link" data-goto="2" data-nav="exam">
        <span class="sidenav__txt">
          <b>体检</b>
          <small>下载后 · 手动检查</small>
        </span>
        <span class="sidenav__arrow" aria-hidden="true">→</span>
      </button>

      <button type="button" class="sidenav__link" data-goto="3" data-nav="config">
        <span class="sidenav__txt">
          <b>配置</b>
          <small>装 Agent 与 Stop Hook</small>
        </span>
        <span class="sidenav__arrow" aria-hidden="true">→</span>
      </button>

      <button type="button" class="sidenav__link" data-goto="3" data-nav="work">
        <span class="sidenav__txt">
          <b>诘作</b>
          <small>派活 · 收工自动查</small>
        </span>
        <span class="sidenav__arrow" aria-hidden="true">→</span>
      </button>

      <button type="button" class="sidenav__link" data-goto="1" data-nav="book">
        <span class="sidenav__txt">
          <b>质疑之书</b>
          <small>10 条判据的源头</small>
        </span>
        <span class="sidenav__arrow" aria-hidden="true">→</span>
      </button>
    </nav>

    <div class="sidenav__spacer" aria-hidden="true"></div>

    <div class="sidenav__foot">
      <a
        class="sidenav__cta"
        :href="DESKTOP_RELEASE.url"
        target="_blank"
        rel="noopener"
      >
        <span>下载桌面版</span>
        <small>v{{ DESKTOP_RELEASE.version }} <i aria-hidden="true">↓</i></small>
      </a>
      <p class="sidenav__meta">Windows 10/11 · 约 100 MB</p>
      <p class="sidenav__note"><span>代码不出本机</span>不承诺安全，只承诺知情</p>
    </div>
  </aside>
</template>
