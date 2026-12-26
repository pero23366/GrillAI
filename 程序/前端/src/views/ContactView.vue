<script setup lang="ts">
import PageLayout from '@/components/common/PageLayout.vue'
</script>

<template>
  <PageLayout bgColor="#dcd5c5" contentColor="transparent">
    <article class="contact">
      <p class="contact-eyebrow">CONTACT · 联系</p>
      <h1 class="contact-title">找到我</h1>
      <p class="contact-lead">用着哪里不对、想加一条判据，或者只是想聊聊，都可以来。</p>

      <ul class="contact-card">
        <li><span class="k">QQ</span><span class="v">1487113261</span></li>
        <li><span class="k">微信</span><span class="v">pero233</span></li>
        <li>
          <span class="k">GitHub</span>
          <a class="v" href="https://github.com/pero23366/GrillAI" target="_blank" rel="noopener noreferrer">github.com/pero23366/GrillAI ↗</a>
        </li>
      </ul>
    </article>
  </PageLayout>
</template>

<style scoped>
.contact { max-width: 560px; margin: 0 auto; color: #1c1b19; font-size: 14px; line-height: 1.85; }
.contact-eyebrow { margin: 0; font-size: 11px; letter-spacing: .12em; color: #8a8272; }
.contact-title { margin: 6px 0 10px; font-size: 30px; font-weight: 500; letter-spacing: .04em; }
.contact-lead { margin: 0 0 18px; color: #4a463f; }
.contact-card { list-style: none; margin: 0; padding: 6px 16px; border: 1px solid #c3baa8; border-radius: 4px; background: rgba(255,255,255,.45); }
.contact-card li { display: flex; gap: 14px; padding: 8px 0; border-bottom: 1px solid rgba(184,175,157,.5); }
.contact-card li:last-child { border-bottom: 0; }
.contact-card .k { flex: 0 0 56px; color: #8a8272; font-size: 12px; }
.contact-card .v { color: #1c1b19; word-break: break-all; }
.contact-card a.v { color: #7a5a1e; text-decoration: underline; text-underline-offset: 2px; }
</style>
