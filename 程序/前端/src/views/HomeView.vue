<script setup lang="ts">
// 首页只服务一个动作：把用户送进 /test
import { useRouter } from 'vue-router'
const router = useRouter()
import PageLayout from '@/components/common/PageLayout.vue'
</script>

<template>
  <!-- 纸色与书封一致：让人一眼看出首页和报告是同一本书，不是两个产品 -->
  <PageLayout bgColor="#dcd5c5" contentColor="transparent">
    <div class="home">
      <!-- 一句话定位。不说「检测」「扫描」，说的是「你没法质疑它」 -->
      <h1 class="home-title">詰问 · GrillAI</h1>
      <p class="home-lead">
        代码能跑，但你说不清它做了什么。<br />
        这本书把「该怀疑什么」写成机器能判的判据——查一遍，
        红的地方讲清你会损失什么，判不出来的地方直说判不出来。
      </p>

      <div class="home-actions">
        <!-- 主按钮：进入完整链路 -->
        <button class="home-go" @click="router.push('/test')">拿一个项目试</button>
        <!-- 次按钮：只想自己看的人，不需要跑任何东西 -->
        <RouterLink class="home-alt" to="/book">先看看这本书</RouterLink>
      </div>

      <!-- 边界写在这里，比写在关于页有用：这是用户第一个会问的问题 -->
      <p class="home-note">
        它读你本机的文件夹，代码不出本机。它不承诺安全，只承诺让你知道。
      </p>
    </div>
  </PageLayout>
</template>
