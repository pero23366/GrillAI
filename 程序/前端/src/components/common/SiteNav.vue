<template>
  <header class="site-nav">
    <nav class="nav-inner">

      <RouterLink to="/" class="brand">
        <span class="brand-mark" aria-hidden="true" />
        <span class="brand-name">诘问</span>
      </RouterLink>


      <div class="nav-links">
        <RouterLink to="/test">体检</RouterLink>
        <!-- nav-wide：离体检远一档。class 在这里，不写在 CSS 里猜第几个 -->
        <RouterLink to="/configure" class="nav-wide">配置</RouterLink>
        <RouterLink to="/work">诘作</RouterLink>
        <!-- nav-end：靠右 -->
        <RouterLink to="/book">质疑之书</RouterLink>
      </div>
      <RouterLink to="/download" class="nav-download">下载</RouterLink>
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
  gap: 20px;
}

/* ---------- 品牌 ---------- */
.brand {
  display: flex;
  /* 原来靠 .nav-cell 给的 flex，现在自己声明 */
  align-items: center;
  gap: 8px;
  color: var(--c-ink-strong);
  font-size: 15px;
  font-weight: 500;
}

.brand-mark {
  width: 24px;
  height: 26px;
  background: url('../../assets/logo-w.svg') no-repeat center / contain;
}

.brand-name {
  font-size: 14px;
  /* 15 → 14，和导航一致 */
  font-weight: 400;
  /* 500 → 400，把文字的重量降到接近线稿 */
}

/* ---------- 导航项：药丸，无边框 ---------- */
.nav-links {
  display: flex;
  align-items: center;
  flex: 1;
  /* 这里不写 gap：间距要分三档，统一 gap 做不到 */
}

.nav-links a {
  margin-left: 4px;
  padding: 7px 12px;
  /*撑开点击热区*/
  border-radius: var(--radius-sm);
  color: var(--c-ink);
  font-size: 14px;
  transition: background-color 0.15s ease;
}


.nav-links a:first-child {
  margin-left: 0;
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

.nav-links .nav-wide {
  margin-left: 32px;
}

.nav-download {
  padding: 7px 14px;
  border-radius: var(--radius-sm);
  background: var(--c-ink-strong);
  color: #fff;
  font-size: 14px;
  transition: background-color 0.15s ease;
}

.nav-download:hover {
  background: var(--c-ink);
}

@media(max-width:720px) {
  .nav-inner {
    padding: 0 12px;
    gap: 10px;
  }

  .brand-name {
    display: none
  }

  .nav-links a {
    padding: 6px 8px;
    margin-left: 2px;
  }

  .nav-links .nav-wide {
    margin-left: 8px;
  }

  .nav-download {
    padding: 6px 10px;
    font-size: 13px;
  }
}
</style>
