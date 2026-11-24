<template>
  <header class="site-nav">
    <nav class="nav-inner">

      <RouterLink to="/" class="brand">
        <span class="brand-mark">诘</span>
        <span class="brand-name">诘问</span>
      </RouterLink>


      <div class="nav-links">
        <RouterLink to="/test">体检</RouterLink>
        <RouterLink to="/configure">配置</RouterLink>
        <RouterLink to="/work">诘作</RouterLink>
        <RouterLink to="/book">质疑之书</RouterLink>
      </div>

    </nav>
  </header>
</template>

<style scoped>
.site-nav {
  background: var(--c-brand);
  border-bottom: 1px solid var(--c-line);
}

.nav-inner {
  max-width: var(--page-max);
  height: var(--nav-h);
  margin: 0 auto;
  padding: 0 24px;

  display: flex;
  align-items: center;
  gap: 32px;
}

/* ---------- 品牌 ---------- */
.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--c-ink-strong);
  font-size: 15px;
  font-weight: 500;
}

.brand-mark {
  width: 24px;
  height: 24px;
  border-radius: var(--radius-sm);
  background: var(--c-ink-strong);
  color: #fff;
  font-size: 13px;

  display: grid;
  place-items: center;
  /*网格布局实现绝对居中*/
}

/* ---------- 中间导航 ---------- */
.nav-links {
  display: flex;
  align-items: center;
  gap: 4px;
}

.nav-links a {
  padding: 7px 12px;
  /*撑开点击热区*/
  border-radius: var(--radius-sm);
  color: var(--c-ink);
  font-size: 14px;
  transition: background-color 0.15s ease;
}

.nav-links a:hover {
  background: rgba(255, 255, 255, 0.28);
}

/* 当前页：用浅白底 + 深字，不再用亮绿（在浅蓝上几乎看不清） */
.nav-links a.router-link-exact-active {
  background: rgba(255, 255, 255, 0.55);
  color: var(--c-ink-strong);
  font-weight: 500;
}
</style>
