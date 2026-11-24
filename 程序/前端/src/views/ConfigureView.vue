<script setup lang="ts">
import PageLayout from '@/components/common/PageLayout.vue';



</script>

<template>
  <PageLayout bgColor="#dcd5c5" contentColor="transparent">
    <h1 class="paper-title">配置</h1>
    
    <p class="paper-text">
      给已经存在的项目装上检查。一次性动作，装完就不用再管。
      当前可装的是「事后」这一档：Agent 干完活，自动跑一遍判据。
      一键安装还没做（P4），现在需要手动放一个 hook 文件；
      装好之后，它会在 Agent 收工时报一次红。
    </p>

  </PageLayout>
</template>

<style scoped></style>
