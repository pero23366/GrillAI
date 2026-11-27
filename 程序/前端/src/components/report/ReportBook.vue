                <script setup lang="ts">
                import { computed, ref, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
                import { buildPages } from './buildPages'
                import type { Report } from '@/types/report'
                import CoverPage from './pages/CoverPage.vue'
                import ItemPage from './pages/ItemPage.vue'
                import ColophonPage from './pages/ColophonPage.vue'
                import penUrl from '@/assets/pen.svg'

                // 笔的高度，必须和 CSS 里 .pen 的 height 一致
                const PEN_H = 22

                // 笔这个 DOM 元素，模板里的 ref="penEl" 会填进来
                const penEl = ref<HTMLElement | null>(null)
                //  轨迹线
                const inkEl = ref<HTMLElement | null>(null)

                // 滚动容器这个 DOM 元素。模板里的 ref="scroller" 会把它填进来
                const scroller = ref<HTMLElement | null>(null)


                // props 拿到 props 这个对象，因为 script 里要用 props.report
                const props = defineProps<{ report: Report }>()

                // 这本书有几页、每页是什么类型 —— 交给 buildPages 算，组件不自己算
                // computed = 它依赖 props.report，report 变了它会自动重算
                const pages = computed(() => buildPages(props.report))

                // 现在停在第几页。用"下标"而不是"页码"，因为数组是从 0 数的
                const cur = ref(0)

                // 当前这一页的内容
                const current = computed(() => pages.value[cur.value])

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
                    if (scroller.value) scroller.value.scrollTop = 0
                    updatePen()
                  })

                }


                // 每次滚动都调一次：算出滚到哪，把笔挪过去
                function updatePen() {
                  const box = scroller.value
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

                // 挂上去：窗口级监听，焦点在哪都能用
                onMounted(() => {
                  window.addEventListener('keydown', onKey)

                  // passive: true 告诉浏览器"这里不会 preventDefault"，滚动更顺
                  scroller.value?.addEventListener('scroll', updatePen, { passive: true })

                  // 窗口缩放时行程会变
                  window.addEventListener('resize', updatePen)
                  updatePen()   // 首帧先算一次：可能一进来内容就溢出了
                })
                // 摘下来：不加这句，你每进一次这个页面就多挂一个监听，
                // 结果按一下方向键翻两页、三页、四页……越翻越离谱
                onBeforeUnmount(() => {
                  window.removeEventListener('keydown', onKey)
                  scroller.value?.removeEventListener('scroll', updatePen)
                  window.removeEventListener('resize', updatePen)
                })

</script>

                <template>
                  <div class="book-wrap">
                    <div class="book">
                      <!-- kind 决定用哪个组件渲染。只渲染当前这一页，其余的压根不存在于页面上 -->

                      <div ref="scroller" class="page-scroll">
                        <CoverPage v-if="current?.kind === 'cover'" :report="current.report" :total="current.total"
                          @next="go(cur + 1)" />

                        <ItemPage v-else-if="current?.kind === 'item'" :item="current.item" :position="current.position"
                          :itemTotal="current.itemTotal" />

                        <ColophonPage v-else-if="current?.kind === 'colophon'" :report="current.report"
                          :total="current.total" @back="go(0)" />

                        <!-- 剩下的情况就是 empty：一条问题都没有 -->
                        <p v-else>这次没有查到问题。| { kind: 'empty'; total: number; passed: number }</p>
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

<style scoped>
.book-wrap {
  --gutter: 96px;

  --paper: #f6f4ef;
  /* 纸 */
  --ink: #1c1b19;
  /* 最深的字 */
  --ink-2: #54514b;
  /* 正文 */
  --ink-3: #6f6a61;
  /* 说明文字 */
  --ink-4: #8a8478;
  /* 最淡的一档：页码、共几条这种"注脚"文字 */

  --rule: #cfc6b4;
  /* 分隔线 */
  --rule-firm: #b8af9d;
  /* 比 --rule 深一档的线，要引起注意时用它 */
  --red: #b23a2e;
  /* 全页唯一的强调色，只给"未通过"和分隔线用 */
  --yellow: #8a6d1f;
  --mono: ui-monospace, "SFMono-Regular", Consolas, monospace;
  /* 等宽字体：机器输出的味道 */


  --serif: "Noto Serif SC", "Source Han Serif SC", "Songti SC", "SimSun", serif;
  --sans: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;

  display: flex;
  flex-direction: column;
  /* 书在上，按钮在下 */
  align-items: center;
  /* 两者水平居中（按钮条比纸窄，不居中会贴左边） */
  gap: 14px;
  /* 纸和按钮之间的距离，取自原型 .desk 的 gap */
  --desk: #dcd5c5;
  /* 桌面色。孔里"透"出来的就是这个颜色 —— 必须和外面 PageLayout 的底色一致 */

}


.book {


  position: relative;
  width: min(684px, 100%);
  height: min(724px, 70vh);
  height: min(724px, 70dvh);
  /*70vh 就是当前浏览器窗口高度的 70%*/
  /*min的意思是再大也不能超过684px的意思*/
  /*dvh（dynamic viewport height）是跟着地址栏伸缩的“当前可视高度” */
  /*iOS Safari 里地址栏占掉的那几十像素 */

  /* 纸色和颗粒是两层：下面一层是颜色，上面一层是噪声 */
  background-color: var(--paper);

  /* 噪点图：一个 140×140 的 SVG 平铺。
      里面的 feTurbulence 是 SVG 的噪声滤镜，生成"纤维状"的随机灰度 */
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)' opacity='0.18'/%3E%3C/svg%3E");

  background-repeat: repeat;
  /* 平铺满整张纸 */

  /* 关键一行：让噪声和纸色"相乘"。
      multiply 正片叠底  */
  background-blend-mode: multiply;



  box-shadow: 0 26px 60px -34px rgba(72, 58, 34, 0.55);
  /*水平偏移 x 垂直偏移 y 模糊半径 扩展半径 颜色*/
  /*-34px：扩展半径（收缩）负数会让阴影比书本本身还要小，收紧在书本下方*/
  /*0.55 是不透明度 */

  /* 不许溢出纸外：超出的部分直接切掉 */
  overflow: hidden;




  /* 下面四个都是"会继承"的属性：写在这一层，里面所有字自动跟着变 */
  color: var(--ink);
  font-family: var(--sans);
  font-size: 16px;
  line-height: 1.9;
}

/* 装订暗部：纸叠在一起时，靠脊的那一边受不到光。
          没有这道渐变，纸就是一块贴在屏幕上的纯色块 */
.book::before {
  content: "";
  /* 伪元素必须有 content，哪怕是空字符串，否则不渲染 */
  position: absolute;
  left: 0;
  /* 贴着纸的左边缘 */
  top: 0;
  bottom: 0;
  /* 上下拉满整个高度 */
  width: calc(var(--gutter) - 4px);
  /* 略窄于 96px 的留白区，暗部不能碰到正文 */
  z-index: 1;
  /* 在纸的底色之上、孔之下 */
  pointer-events: none;
  /* 它只是一层光，不该挡住文字选中 */

  /* 从左到右由深到透明。这就是"光从左上方照过来、脊那边背光" */
  background: linear-gradient(90deg,
      rgba(118, 102, 74, 0.075),
      rgba(118, 102, 74, 0.022) 58%,
      transparent);
}


.book::after {
  content: "";
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: calc(var(--gutter) * 2 / 3);
  /* 孔的圆心落在 32px 处，正在 96px 留白区的左半边 */
  z-index: 2;
  /* 在暗部之上 */
  pointer-events: none;
  background-repeat: no-repeat;

  /* 4 个径向渐变，各画一个孔。位置 15% / 38% / 61% / 84% 是沿着纸高均匀分布的 */
  background-image:
    radial-gradient(circle at 50% 15%,
      /* 1. 位置和形状 */
      var(--desk) 0 6.5px,
      /* 2. 孔洞本身 */
      rgba(84, 70, 46, 0.3) 6.5px 7.8px,
      /* 3. 纸张厚度阴影 */
      rgba(84, 70, 46, 0.06) 7.8px 9px,
      /* 4. 孔洞边缘的光晕 */
      transparent 9px
      /* 5. 外面完全透明 */
    ),
    radial-gradient(circle at 50% 38%, var(--desk) 0 6.5px, rgba(84, 70, 46, 0.3) 6.5px 7.8px, rgba(84, 70, 46, 0.06) 7.8px 9px, transparent 9px),
    radial-gradient(circle at 50% 61%, var(--desk) 0 6.5px, rgba(84, 70, 46, 0.3) 6.5px 7.8px, rgba(84, 70, 46, 0.06) 7.8px 9px, transparent 9px),
    radial-gradient(circle at 50% 84%, var(--desk) 0 6.5px, rgba(84, 70, 46, 0.3) 6.5px 7.8px, rgba(84, 70, 46, 0.06) 7.8px 9px, transparent 9px);
}

/* 装的内容太多时，在这一层滚。
   用 inset 而不是 padding：inset 让滚动条出现在内容区内侧，
   纸的四周留白永远固定，不会随着内容滚走 */


/* 页码：固定在纸的右下角，不参与内容排版 */
.page-no {
  position: absolute;
  /* 相对 .book 定位 —— 因为 .book 上有 position: relative（那行早就写了） */
  right: 48px;
  /* 离纸右边 48px */
  bottom: 24px;
  /* 离纸下边 24px。落在 .book 那 68px 的下内边距里，所以不会被 overflow 裁掉 */

  z-index: 4;
  /* 压在内页内容之上：内容长了、翻到纸底时，页码不能被字盖住 */

  font-family: var(--mono);
  /* 机器注记，等宽字 */
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--ink-4);
  /* 最淡的一档，它是"注脚"不是正文 */

  pointer-events: none;
  /* 它只是印上去的数字，不该挡住底下文字的选中和点击 */
  /*鼠标/触摸拦截器 同时可穿透到下面的元素 */
}


/* 翻页条：两个按钮横排 */
.book-nav {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* 按钮：方角、透明底、一条细边框。
            它属于"纸"的世界，所以不用圆角、不用实心色块 —— 全书没有一个圆角 */
.book-nav button {
  width: 42px;
  height: 34px;
  display: grid;
  /* 里面只有一个箭头，grid + place-items 能让它像素级居中 */
  place-items: center;
  font-family: var(--mono);
  font-size: 14px;
  background: transparent;
  /* 不要底色：按钮不该比书更抢眼 */
  border: 1px solid var(--rule-firm);
  border-radius: 0;
  color: var(--ink-2);
  cursor: pointer;
  /* 鼠标变手，不然看不出它能点 */
  transition: color .16s, border-color .16s, background-color .16s;
}

/* 悬停：只在"真能点"时亮。
            :not(:disabled) 很重要 —— 否则灰掉的按钮还会回应鼠标，等于骗人 */
.book-nav button:hover:not(:disabled) {
  color: var(--ink);
  border-color: var(--ink-3);
  background: rgba(28, 27, 25, 0.04);
}

/* 灰掉：封面的 ←、版权页的 → */
.book-nav button:disabled {
  opacity: 0.32;
  cursor: default;
  /* 不显示小手，因为它点不动 */
}

.page-scroll {
  position: absolute;
  inset: 36px 56px 68px var(--gutter);
  /* 上 右 下 左 —— 就是原来 padding 的四个值 */
  overflow-y: auto;
  /* 纵向才滚 */
  overflow-x: hidden;
  /* 横向不许滚，中文不该出现横向滚动条 */

  scrollbar-width: none;
  /* Firefox：整个滚动条不占位、不显示 */
}

/* Chrome / Edge：它们不认上面那条，要写这个 */
.page-scroll::-webkit-scrollbar {
  display: none;
}

/* 笔：沿书脊那条竖线上下滑，代替滚动条 */
.pen {
  position: absolute;
  right: 18px;
  /* 孔心在 32px，笔宽 20 → 22 让笔身正对那条线。更靠边就往小调 */
  top: 36px;
  /* 与 .page-scroll 的上边对齐（36 + 68 就是原来的上下 padding） */
  width: 20px;
  height: 22px;
  /* ⚠️ 改这里必须同步改脚本里的 PEN_H */
  z-index: 3;
  /* 在孔（2）之上、页码（4）之下 */
  pointer-events: none;
  /* 它只是指示器，不该挡住文字选中 */
  opacity: 0;
  /* 默认隐藏；脚本判断"这一页能滚"才显示 */
  will-change: transform;
  /* 提前提到合成层，滚动时更跟手 */
}

/* 笔走过的轨迹：从纸顶到笔尖的一段墨线。
   高度由脚本按滚动比例设置，所以往下滚它变长、往上滚它缩短 */
.pen-ink {
  position: absolute;
  top: 30px;
  /* 和笔同一条起跑线 */
  right: 30px;
  /* 笔的中心在距右 28px，线宽 2 → 27 让线正对笔身中央 */
  width: 2px;
  height: 0;
  /* 初始为 0，由脚本撑开 */
  z-index: 2;
  /* 在笔（3）之下、孔（2）旁边 */
  pointer-events: none;
  opacity: 0;

  /* 顶部几乎看不见、越往下越深 —— 像刚写完还没干的那一段。
     想要一条一样深的硬线，就把下面这行换成 background: rgba(84, 70, 46, 0.16) */
  background: linear-gradient(to bottom,
      rgba(84, 70, 46, 0.03),
      rgba(84, 70, 46, 0.22));
}

@media (max-width: 720px) {
  .book-wrap {
    --gutter: 64px;

  }

  /* 暗部 92 → 60（= 64 - 4），孔层 64 → 46（= 64 - 32） */
  /* 这两个值由上面的 calc 自动得出，无需再写 */

  .book::after {
    background-image:
      radial-gradient(circle at 50% 15%, var(--desk) 0 5px, rgba(88, 74, 50, 0.18) 5px 6px, transparent 6.5px),
      radial-gradient(circle at 50% 38%, var(--desk) 0 5px, rgba(88, 74, 50, 0.18) 5px 6px, transparent 6.5px),
      radial-gradient(circle at 50% 61%, var(--desk) 0 5px, rgba(88, 74, 50, 0.18) 5px 6px, transparent 6.5px),
      radial-gradient(circle at 50% 84%, var(--desk) 0 5px, rgba(88, 74, 50, 0.18) 5px 6px, transparent 6.5px);
  }

  /* 上 36→34 省 2px；右 56→24 省 32px；下 68→44，不跟样图的 34 */
  .page-scroll {
    inset: 34px 24px 44px var(--gutter);
  }

  /* 笔和墨线必须跟着上内边距走，否则会浮在正文上 */
  .pen {
    top: 34px;
    right: 2px;
  }

  .pen-ink {
    right: 12px;
  }

  /* 页码钉在右下，窄屏往里收一点，别贴边 */
  .page-no {
    right: 28px;
    bottom: 20px;
  }
}
</style>