<script setup lang="ts">
// 首页外壳：左侧书脊栏 + 右侧三块内容
import { onMounted, onBeforeUnmount } from 'vue'
import HomeSideNav from '@/components/home/side-nav/HomeSideNav.vue'
import HomeHero from '@/components/home/hero/HomeHero.vue'
import HomeJourney from '@/components/home/journey/HomeJourney.vue'
import HomeEngine from '@/components/home/engine/HomeEngine.vue'
import '@/components/home/home.css'
import { useReleaseStore } from '@/stores/release'

// 首页的可见高度 = .main-content 的高度（已扣掉 TitleBar / SiteNav / FooterNav）
let ro: ResizeObserver | null = null

function syncShellHeight() {
  const scroller = document.querySelector<HTMLElement>('.main-content')
  const home = document.querySelector<HTMLElement>('.hm-home')
  if (!scroller || !home) return
  home.style.setProperty('--hm-vh', `${scroller.clientHeight}px`)
}

const release = useReleaseStore()

onMounted(() => {
  syncShellHeight()
  const scroller = document.querySelector<HTMLElement>('.main-content')
  if (scroller && 'ResizeObserver' in window) {
    ro = new ResizeObserver(syncShellHeight)
    ro.observe(scroller)
  }
  void release.ensureLoaded()
})

onBeforeUnmount(() => {
  ro?.disconnect()
  ro = null
})
</script>

<template>
  <div class="hm-home">
    <div class="site-frame">
      <HomeSideNav />

      <div class="site-content">
        <HomeHero />
        <HomeJourney />
        <HomeEngine />
      </div>
    </div>
  </div>
</template>
