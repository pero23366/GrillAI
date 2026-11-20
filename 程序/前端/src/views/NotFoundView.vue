<script setup lang="ts">
import { useRoute } from 'vue-router'
import PageLayout from '@/components/common/PageLayout.vue'

// 把用户输错的地址显示出来，方便他自己发现少打了一个字母
const route = useRoute()
</script>

<template>
  <PageLayout bgColor="#dcd5c5" contentColor="transparent">
    <div class="nf">
      <p class="nf-code">404</p>
      <p class="nf-msg">没有这个页面：{{ route.fullPath }}</p>
      <RouterLink to="/" class="nf-back">回到首页</RouterLink>
    </div>
  </PageLayout>
</template>

<style scoped>
.nf {
  text-align: center;
}
.nf-code {
  font-family: Georgia, 'Songti SC', serif;
  font-size: 56px;
  color: #b23a2e;
  margin: 0 0 8px;
}
.nf-msg {
  color: #54514b;
  margin: 0 0 24px;
  word-break: break-all;
}
.nf-back {
  color: #1c1b19;
  border-bottom: 1px solid #b8af9d;
}
</style>
