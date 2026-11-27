<template>
  <div class="page-bg" :style="{ backgroundColor: bgColor }">
    <div class="page-content" :style="{ backgroundColor: contentColor }">
      <slot></slot>
    </div>
  </div>
</template>

<style scoped>
.page-bg {
  width: 100%;

  display: flex;
  flex-direction: column;
  flex: 1;
}

.page-content {

  width: 100%;
  max-width: 850px;
  margin: 0 auto;
  padding: 40px;


  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;


}

@media (max-width: 720px) {
  .page-content {
    padding: 20px;
  }
}
</style>

<script setup lang="ts">
defineProps({
  bgColor: { type: String, default: '#000' },
  contentColor: { type: String, default: '#fff' }
})
</script>