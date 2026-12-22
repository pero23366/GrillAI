<script setup lang="ts">
import SiteNav from '@/components/common/SiteNav.vue'
import FooterNav from './components/common/FooterNav.vue';
import TitleBar from '@/components/common/TitleBar.vue'
const isDesktop = Boolean((window as any).__IS_DESKTOP__)
</script>

<template>

  <div class="app-warrper" :style="{ '--titlebar-h': isDesktop ? '32px' : '0px' }">

    <TitleBar v-if="isDesktop" />
    <SiteNav />
    <main class="main-content">
      <RouterView />
    </main>
    <FooterNav />
  </div>
</template>

<style scoped>

.app-warrper {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  /* padding-top 交给 style.css 的 #app，避免双份 env() */
}

/* 顶栏、导航、页脚不参与 flex 压缩，始终留在壳里 */
.app-warrper> :deep(header),
.app-warrper> :deep(footer) {
  flex: none;
}

.main-content {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
}
</style>