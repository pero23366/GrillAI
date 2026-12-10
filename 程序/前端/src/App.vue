<script setup lang="ts">
import SiteNav from '@/components/common/SiteNav.vue'
import FooterNav from './components/common/FooterNav.vue';
import TitleBar from '@/components/common/TitleBar.vue'
const isDesktop = Boolean((window as any).__IS_DESKTOP__)
</script>

<template>

  <div class="app-warrper">
    <TitleBar v-if="isDesktop" />
    <SiteNav />
    <main class="main-content">
      <RouterView />
    </main>
    <FooterNav />
  </div>
</template>

<style scoped>
body {
  margin: 0;
  padding: 0;
}

.app-warrper {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  padding-top: env(titlebar-area-height, 0px);
}

.main-content {
  display: flex;
  flex-direction: column;
  flex: 1;
}
</style>