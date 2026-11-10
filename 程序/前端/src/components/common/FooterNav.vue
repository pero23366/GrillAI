<template>
  <footer class="footer-nav">
    <div class="footer-inner">
      <p class="copy">© 2026 诘问 · GrillAI</p>

      <div class="footer-links">
        <RouterLink to="/about">关于</RouterLink>
        <RouterLink to="/contact">联系</RouterLink>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer-nav {
  background: var(--c-brand);
  border-top: 1px solid var(--c-line);
  /*border 让页脚和内容之间有一条分隔线 */
}

.footer-inner {
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 20px 24px;

  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;

  font-size: 13px;
  color: var(--c-ink-muted);
}

.footer-links {
  display: flex;
  align-items: center;
  gap: 16px;
}

.footer-links a {
  color: var(--c-ink);
}

.footer-links a:hover {
  color: var(--c-ink-strong);
  text-decoration: underline;
}
</style>
