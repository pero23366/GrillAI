                <script setup lang="ts">
                import { computed, ref, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
                import { buildPages } from '../buildPages'
                import type { Report } from '@/types/report'
                import CoverPage from '../pages/CoverPage.vue'
                import ItemPage from '../pages/ItemPage.vue'
                import ColophonPage from '../pages/ColophonPage.vue'
                import penUrl from '@/assets/pen.svg'
                import { usePen } from '@/composables/usePen'
                // 笔这个 DOM 元素，模板里的 ref="penEl" 会填进来
                const penEl = ref<HTMLElement | null>(null)
                //  轨迹线
                const inkEl = ref<HTMLElement | null>(null)

                const bookEl = ref<HTMLElement | null>(null)

                function currentScroller() {
                  return bookEl.value?.querySelector<HTMLElement>('.page[data-state="current"] .page-scroll') ?? null
                }
                //现查当前那一页的滚动容器
                // props 拿到 props 这个对象，因为 script 里要用 props.report
                const props = defineProps<{ report: Report }>()

                // 这本书有几页、每页是什么类型 —— 交给 buildPages 算，组件不自己算
                // computed = 它依赖 props.report，report 变了它会自动重算
                const pages = computed(() => buildPages(props.report))

                // 现在停在第几页。用"下标"而不是"页码"，因为数组是从 0 数的
                const cur = ref(0)

                const { update: updatePen } = usePen({
                  listenOn: bookEl,
                  getBox: currentScroller,          // ← 直接用，别再抄一遍选择器
                  pen: penEl,
                  ink: inkEl,
                })


                // 页数变少时（比如从 12 页的书切到 3 页），把页码夹回有效范围，
                // 否则 current 会是 undefined，整个书区空白
                watch(
                  () => pages.value.length,
                  (len) => {
                    if (cur.value > len - 1) cur.value = Math.max(0, len - 1)
                  }
                )


                // 翻页。Math.max / Math.min 是夹住范围，防止翻到 -1 或超出最后一页
                //数学防抖 防止浏览器的边界处理 出现亚像素问题 
                //当你明明滚到最底部时，算出来可能是 1.0001。
                //当你明明在最顶部时，算出来可能是 -0.001

                function go(i: number) {
                  const next = Math.max(0, Math.min(pages.value.length - 1, i))
                  if (next === cur.value) return    // 位置没变（比如首页点 ←），什么都不用做

                  cur.value = next

                  // 页面内容已经换了，但滚动位置还留在上一页。
                  // 用 nextTick 等 DOM 更新完再归零，否则改的是旧的滚动容器
                  nextTick(() => {
                    // 用 if，不用 ?. —— 可选链只能读，不能出现在 = 左边
                    const box = currentScroller()
                    if (box) box.scrollTop = 0
                    updatePen()
                  })

                }


                // 每次滚动都调一次：算出滚到哪，把笔挪过去

                // 页码要两位数：1 → 01
                const pad = (n: number) => String(n).padStart(2, '0')

                // 上一次触摸的起点。只记坐标，不在 touchstart 里做判断 ——
                // 那时候还不知道用户要往哪划
                let tx = 0
                let ty = 0

                function onTouchStart(e: TouchEvent) {
                  const t = e.changedTouches[0]
                  if (!t) return
                  tx = t.clientX
                  ty = t.clientY
                }

                function onTouchEnd(e: TouchEvent) {
                  const t = e.changedTouches[0]
                  if (!t) return

                  const dx = t.clientX - tx
                  const dy = t.clientY - ty

                  // ① 横向位移不够 48px：可能是误触，不翻
                  if (Math.abs(dx) < 48) return

                  // ② 纵向比横向还大（或接近）：用户在上下滚正文，不是翻页。
                  //    1.4 是方向比，没有它的话斜着划会又滚又翻
                  if (Math.abs(dx) < Math.abs(dy) * 1.4) return

                  go(dx < 0 ? cur.value + 1 : cur.value - 1)
                }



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
                onMounted(() => {
                  
                  window.addEventListener('keydown', onKey)

                  // 窗口缩放时行程会变
                  window.addEventListener('resize', updatePen)


                  updatePen()   // 首帧先算一次：可能一进来内容就溢出了
                })
                // 摘下来：不加这句，你每进一次这个页面就多挂一个监听，
                // 结果按一下方向键翻两页、三页、四页……越翻越离谱
                onBeforeUnmount(() => {
                  window.removeEventListener('keydown', onKey)
                  window.removeEventListener('resize', updatePen)

                })

</script>

                <template>
                  <div class="book-wrap">
                    <div class="book" ref="bookEl" @touchstart.passive="onTouchStart" @touchend.passive="onTouchEnd">

                      <!-- kind 决定用哪个组件渲染。只渲染当前这一页，其余的压根不存在于页面上 -->

                      <div v-for="(p, i) in pages" :key="i" class="page"
                        :data-state="i < cur ? 'past' : i === cur ? 'current' : 'next'" :inert="i !== cur">
                        <div class="page-scroll">
                          <CoverPage v-if="p.kind === 'cover'" :report="p.report" :total="p.total"
                            @next="go(cur + 1)" />

                          <ItemPage v-else-if="p.kind === 'item'" :item="p.item" :position="p.position"
                            :itemTotal="p.itemTotal" />

                          <ColophonPage v-else-if="p.kind === 'colophon'" :report="p.report" :total="p.total"
                            @back="go(0)" />

                          <!-- 剩下的情况就是 empty：一条问题都没有 -->
                          <p v-else>这次没有查到问题。| { kind: 'empty'; total: number; passed: number }</p>
                        </div>

                        <!-- 页码：印在这一页上，翻页时跟着纸一起走 -->
                        <div class="page-no">{{ pad(i + 1) }} / {{ pad(pages.length) }}</div>

                      </div>

                      <!-- 轨迹线：画在笔下面，长度跟着滚动走 -->
                      <div ref="inkEl" class="pen-ink"></div>

                      <!-- 笔：代替滚动条。在滚动容器外面，所以内容滚它不滚 -->
                      <img ref="penEl" class="pen" :src="penUrl" alt="" />

                    </div>
                    <!-- 翻页按钮 -->
                    <nav class="book-nav">
                      <button :disabled="cur === 0" @click="go(cur - 1)">←</button>
                      <button :disabled="cur === pages.length - 1" @click="go(cur + 1)">→</button>
                    </nav>
                  </div>
                </template>

<style scoped src="./Reportbook.css"></style>