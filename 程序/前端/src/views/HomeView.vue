<script setup lang="ts">
// 首页外壳：左侧书脊栏 + 右侧三块内容
import HomeSideNav from '@/components/home/HomeSideNav.vue'
import HomeHero from '@/components/home/HomeHero.vue'
import HomeJourney from '@/components/home/HomeJourney.vue'
import HomeEngine from '@/components/home/HomeEngine.vue'
import '@/components/home/home.css'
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
