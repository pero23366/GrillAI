<script setup lang="ts">
import SiteNav from '@/components/common/SiteNav.vue'
import FooterNav from './components/common/FooterNav.vue';
</script>

<template>
  
  <div class="app-warrper">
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
display:flex;
flex-direction: column;
min-height:100vh;
}
.main-content{
  display: flex;
  flex-direction:column;
  flex:1;
}
</style>