<script setup lang="ts">
type WinCtl = { minimize(): void; toggleMaximize(): void; close(): void }

const wc = (window as any).windowControl as WinCtl | undefined
</script>

<template>
  <header class="titlebar">
    <RouterLink to="/" class="tb-brand">
      <span class="tb-logo" />
      <span class="tb-name">诘问 GrillAI</span>
    </RouterLink>

    <div class="tb-actions">
      <button class="tb-btn" aria-label="最小化" @click="wc?.minimize()">
        <span class="tb-ico tb-ico--min" />
      </button>
      <button class="tb-btn" aria-label="最大化" @click="wc?.toggleMaximize()">
        <span class="tb-ico tb-ico--max" />
      </button>
      <button class="tb-btn tb-btn--close" aria-label="关闭" @click="wc?.close()">
        <span class="tb-ico tb-ico--close" />
      </button>
    </div>
  </header>
</template>

<style scoped>
.titlebar {
  height: 32px;
  display: flex;
  align-items: center;
  background: var(--c-titlebar);
  color: var(--c-ink-strong);
  /* 【整条可拖】少了这行，窗口只能靠边缘拖 */
  -webkit-app-region: drag;
  user-select: none;
}

.tb-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-left: 12px;
  color: var(--c-ink-strong);
}

.tb-logo {
  width: 16px;
  height: 16px;
  background: url('../../assets/icon-32.png') no-repeat center / contain;
}

.tb-name {
  font-size: 12px;
  letter-spacing: 0.02em;
  opacity: 0.85;
}

.tb-actions {
  margin-left: auto;
  display: flex;
}

.tb-btn {
  width: 46px;
  height: 32px;
  display: grid;
  place-items: center;
  border: 0;
  background: transparent;
  cursor: default;
  -webkit-app-region: no-drag;
}

.tb-btn:hover { background: rgba(8, 36, 58, 0.1); }
.tb-btn--close:hover { background: #c42b1c; }

.tb-ico {
  width: 10px;
  height: 10px;
  background: var(--c-ink-strong);
  -webkit-mask-repeat: no-repeat;
  -webkit-mask-position: center;
  -webkit-mask-size: contain;
}

.tb-btn--close:hover .tb-ico { background: #fff; }

.tb-ico--min   { -webkit-mask-image: url('../../assets/window/minimize.svg'); }
.tb-ico--max   { -webkit-mask-image: url('../../assets/window/maximize.svg'); }
.tb-ico--close { -webkit-mask-image: url('../../assets/window/close.svg'); }
</style>