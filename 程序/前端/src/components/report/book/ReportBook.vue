                <script setup lang="ts">
                import { computed, ref, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
                import { buildPages } from '../buildPages'
                import type { Report } from '@/types/report'
                import CoverPage from '../pages/CoverPage.vue'
                import ItemPage from '../pages/ItemPage.vue'
                import ColophonPage from '../pages/ColophonPage.vue'
                import penUrl from '@/assets/pen.svg'

                // 笔的高度，必须和 CSS 里 .pen 的 height 一致
                const PEN_H = 22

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
                function updatePen() {
                  const box = currentScroller()
                  const pen = penEl.value
                  const ink = inkEl.value
                  if (!box || !pen || !ink) return

                  // 这一页还能滚多远。<= 0 说明内容装得下，没有滚动条可言
                  const scrollable = box.scrollHeight - box.clientHeight
                  if (scrollable <= 0) {
                    pen.style.opacity = '0'      // 没有可滚的，笔和线都不出现
                    ink.style.opacity = '0'
                    return
                  }
                  pen.style.opacity = '0.75'
                  ink.style.opacity = '1'

                  // 滚动比例：0 = 顶部，1 = 底部。夹住，防亚像素算出 -0.001 或 1.0001
                  const ratio = Math.min(1, Math.max(0, box.scrollTop / scrollable))

                  // 笔能走的距离 = 可视高度 - 笔自身高度，否则笔会冲出下边界
                  const travel = box.clientHeight - PEN_H

                  pen.style.transform = `translateY(${ratio * travel}px)`

                  // 线长 = 笔走过的距离 + 笔自身高度（这样线正好画到笔的底边）
                  ink.style.height = `${ratio * travel + PEN_H}px`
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
                //滑动功能实现
                let tx = 0;
                let ty = 0;

                function onTouchStart(e: TouchEvent) {
                  tx = e.changedTouches[0].clientX;
                  ty = e.changedTouches[0].clientY;
                }

                function onTouchEnd(e: TouchEvent) {
                  const dx = e.changedTouches[0].clientX - tx;
                  const dy = e.changedTouches[0].clientY - ty;

                  if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
                  //点按钮之类的轻微颤动不处发
                  go(dx < 0 ? cur.value + 1 : cur.value - 1)
                }
                // 挂上去：窗口级监听，焦点在哪都能用
                onMounted(() => {
                  window.addEventListener('keydown', onKey)

                  // passive: true 告诉浏览器"这里不会 preventDefault"，滚动更顺
                  bookEl.value?.addEventListener('scroll', updatePen, { passive: true ,capture: true})

                  // 窗口缩放时行程会变
                  window.addEventListener('resize', updatePen)

                  bookEl.value?.addEventListener('touchstart', onTouchStart, { passive: true })
                  bookEl.value?.addEventListener('touchend', onTouchEnd, { passive: true })
                  updatePen()   // 首帧先算一次：可能一进来内容就溢出了
                })
                // 摘下来：不加这句，你每进一次这个页面就多挂一个监听，
                // 结果按一下方向键翻两页、三页、四页……越翻越离谱
                onBeforeUnmount(() => {
                  window.removeEventListener('keydown', onKey)
                  window.removeEventListener('resize', updatePen)
                  bookEl.value?.removeEventListener('touchstart', onTouchStart)
                  bookEl.value?.removeEventListener('touchend', onTouchEnd)
                })

</script>

                <template>
                  <div class="book-wrap">
                    <div class="book" ref="bookEl">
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

                      </div>

                      <!-- 轨迹线：画在笔下面，长度跟着滚动走 -->
                      <div ref="inkEl" class="pen-ink"></div>

                      <!-- 笔：代替滚动条。在滚动容器外面，所以内容滚它不滚 -->
                      <img ref="penEl" class="pen" :src="penUrl" alt="" />

                      <!-- 页码：现在跟在内容后面，贴 CSS 后会固定到纸的右下角 -->
                      <div class="page-no">{{ pad(cur + 1) }} / {{ pad(pages.length) }}</div>

                    </div>
                    <!-- 翻页按钮 -->
                    <nav class="book-nav">
                      <button :disabled="cur === 0" @click="go(cur - 1)">←</button>
                      <button :disabled="cur === pages.length - 1" @click="go(cur + 1)">→</button>
                    </nav>
                  </div>
                </template>

<style scoped src="./Reportbook.css"></style>