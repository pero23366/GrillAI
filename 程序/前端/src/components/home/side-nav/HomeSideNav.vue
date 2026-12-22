<script setup lang="ts">
import { DESKTOP_RELEASE } from '@/config/download'
import logoUrl from '@/assets/logo.svg'
import { activeNav } from '@/composables/useBookScroll'
import './sidenav.css'

// goto 是章节序号（0–4），点击后由 useBookScroll 的事件委托负责跳转
const navItems = [
  { nav: 'exam', goto: 2, name: '体检', desc: '下载后 · 手动检查' },
  { nav: 'config', goto: 3, name: '配置', desc: '装 Agent 与 Stop Hook' },
  { nav: 'work', goto: 3, name: '诘作', desc: '派活 · 收工自动查' },
  { nav: 'book', goto: 1, name: '质疑之书', desc: '10 条判据的源头' },
]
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
      <button
        v-for="item in navItems"
        :key="item.nav"
        type="button"
        class="sidenav__link"
        :class="{ 'is-active': activeNav.includes(item.nav) }"
        :data-goto="item.goto"
        :data-nav="item.nav"
        :aria-current="activeNav.includes(item.nav) ? 'location' : undefined"
      >
        <span class="sidenav__txt">
          <b>{{ item.name }}</b>
          <small>{{ item.desc }}</small>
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
