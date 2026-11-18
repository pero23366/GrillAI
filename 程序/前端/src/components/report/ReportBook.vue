<script setup lang="ts">
import { computed, ref,onMounted, onBeforeUnmount } from 'vue'
import { buildPages } from './buildPages'
import type { Report } from '@/types/report'
import CoverPage from './pages/CoverPage.vue'
import ItemPage from './pages/ItemPage.vue'
import ColophonPage from './pages/ColophonPage.vue'

// props 拿到 props 这个对象，因为 script 里要用 props.report
const props = defineProps<{ report: Report }>()

// 这本书有几页、每页是什么类型 —— 交给 buildPages 算，组件不自己算
// computed = 它依赖 props.report，report 变了它会自动重算
const pages = computed(() => buildPages(props.report))

// 现在停在第几页。用"下标"而不是"页码"，因为数组是从 0 数的
const cur = ref(0)

// 当前这一页的内容
const current = computed(() => pages.value[cur.value])

// 翻页。Math.max / Math.min 是夹住范围，防止翻到 -1 或超出最后一页
function go(i: number) {
  cur.value = Math.max(0, Math.min(pages.value.length - 1, i))
}

// 页码要两位数：1 → 01
const pad = (n: number) => String(n).padStart(2, '0')


//e.preventDefault() 阻止默认浏览器设置方向键干扰（全屏动）
// 方向键翻页
function onKey(e: KeyboardEvent) {
  if (e.key === 'ArrowRight' || e.key === 'PageDown') {
    e.preventDefault()        // 阻止浏览器默认行为（否则方向键会滚动整页）
    go(cur.value + 1)
  }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
    e.preventDefault()
    go(cur.value - 1)
  }
  if (e.key === 'Home') { e.preventDefault(); go(0) }
  if (e.key === 'End') { e.preventDefault(); go(pages.value.length - 1) }
}

// 挂上去：窗口级监听，焦点在哪都能用
onMounted(() => window.addEventListener('keydown', onKey))

// 摘下来：不加这句，你每进一次这个页面就多挂一个监听，
// 结果按一下方向键翻两页、三页、四页……越翻越离谱
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

</script>

<template>
  <div class="book">
    <!-- kind 决定用哪个组件渲染。只渲染当前这一页，其余的压根不存在于页面上 -->
    <CoverPage
      v-if="current?.kind === 'cover'"
      :report="current.report"
      :total="current.total"
    />

    <ItemPage
      v-else-if="current?.kind === 'item'"
      :item="current.item"
      :position="current.position"
      :itemTotal="current.itemTotal"
    />

    <ColophonPage
      v-else-if="current?.kind === 'colophon'"
      :report="current.report"
      :total="current.total"
    />

    <!-- 剩下的情况就是 empty：一条问题都没有 -->
    <p v-else>这次没有查到问题。</p>

    
     <!-- 页码：现在跟在内容后面，贴 CSS 后会固定到纸的右下角 -->
    <div class="page-no">{{ pad(cur + 1) }} / {{ pad(pages.length) }}</div>

    <!-- 翻页按钮 -->
    <nav class="book-nav">
      <button :disabled="cur === 0" 
      @click="go(cur - 1)">←</button>
      <button :disabled="cur === pages.length - 1"
      @click="go(cur + 1)">→</button>
    </nav>
    </div>
 
</template>

<style scoped>
.book{
  --paper: #f6f4ef;   /* 纸 */
  --ink:   #1c1b19;   /* 最深的字 */
  --ink-2: #54514b;   /* 正文 */
  --ink-3: #6f6a61;   /* 说明文字 */
  --rule:  #cfc6b4;   /* 分隔线 */
  --red:  #b23a2e;   /* 全页唯一的强调色，只给"未通过"和分隔线用 */
  --mono: ui-monospace, "SFMono-Regular", Consolas, monospace;  /* 等宽字体：机器输出的味道 */


  --serif: "Noto Serif SC", "Source Han Serif SC", "Songti SC", "SimSun", serif;
  --sans:  "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;

  position: relative;
  width: min(684px,100%);
  height: min(724px,70vh);
  /*70vh 就是当前浏览器窗口高度的 70%*/
  /*min的意思是再大也不能超过684px的意思*/ 
  background:#f6f4ef;

  box-shadow: 0 26px 60px -34px rgba(72, 58, 34, 0.55);
  /*水平偏移 x 垂直偏移 y 模糊半径 扩展半径 颜色*/ 
  /*-34px：扩展半径（收缩）负数会让阴影比书本本身还要小，收紧在书本下方*/ 
  /*0.55 是不透明度 */

    /* 不许溢出纸外：超出的部分直接切掉 */
  overflow: hidden;

 /* 四周留白。左边 96px 是给活页孔预留的位子 —— 孔还没画，所以现在左边看着特别空 */
  padding: 36px 56px 68px 96px;
  /*顺时针 */

  /* 下面四个都是"会继承"的属性：写在这一层，里面所有字自动跟着变 */
  color: var(--ink);
  font-family: var(--sans);
  font-size: 16px;
  line-height: 1.9;
}
</style>