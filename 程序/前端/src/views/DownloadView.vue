<script setup lang="ts">
import PageLayout from '@/components/common/PageLayout.vue'
import { DESKTOP_RELEASE } from '@/config/download'
</script>

<template>
  <PageLayout bgColor="var(--c-paper)" contentColor="transparent">
    <div class="dl">
      <h1 class="paper-title">把诘问装到你的电脑上</h1>

      <p class="paper-lead dl-lead">
        桌面版能读你本机的项目文件夹，网页版读不到。所有检查都在本机完成，代码不会离开这台电脑。
      </p>

      <p class="dl-meta">Windows 10 / 11 · 约 200MB</p>

      <!-- 有地址时是真链接，没地址时是禁用按钮：不给一个会 404 的入口 -->
      <a
        v-if="DESKTOP_RELEASE.ready"
        class="paper-button dl-go"
        :href="DESKTOP_RELEASE.url"
        target="_blank"
        rel="noopener"
      >
        下载 v{{ DESKTOP_RELEASE.version }}
      </a>
      <button v-else class="paper-button dl-go" disabled>即将发布</button>

      <p class="paper-note dl-note">
        安装时若弹出「Windows 已保护你的电脑」，点「更多信息」→「仍要运行」。安装包没有购买签名证书。
      </p>
    </div>
  </PageLayout>
</template>

<style scoped>
/* 只用本页独有的：居中、按钮宽度、说明宽度。排版与按钮全部来自 style.css */
.dl {
  text-align: center;
}

.dl-lead {
  max-width: 460px;
  margin: 0 auto 22px;
}

.dl-meta {
  margin: 0 0 24px;
  font-size: 13px;
  color: var(--c-paper-note);
}

/* paper-button 原本是给 <button> 的；这里是 <a>，要补两行让它长得一样 */
.dl-go {
  display: inline-block;
  padding: 10px 32px;
  text-decoration: none;
}

.dl-note {
  max-width: 420px;
  margin: 26px auto 0;
  font-size: 12px;
  line-height: 1.7;
}
</style>