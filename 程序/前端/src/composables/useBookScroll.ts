import { computed, onBeforeUnmount, onMounted, reactive, ref, type Ref } from 'vue'

const CHAPTER_COUNT = 5

// 章节 → 左侧书脊栏需要高亮的项（与原型保持一致）
export const NAV_BY_CHAPTER: string[][] = [
  [],
  ['book'],
  ['exam'],
  ['config', 'work'],
  ['book'],
]

// 模块级状态：HomeJourney 写入，HomeSideNav 读取
export const activeChapter = ref(0)
export const activeNav = computed(() => NAV_BY_CHAPTER[activeChapter.value] ?? [])

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const smooth = (t: number) => {
  const x = clamp(t, 0, 1)
  return x * x * (3 - 2 * x)
}

export function useBookScroll(opts: {
  journeyEl: Ref<HTMLElement | null>
  bookEl: Ref<HTMLElement | null>
  leafEl: Ref<HTMLElement | null>
}) {
  const { journeyEl, bookEl, leafEl } = opts

  const current = ref(0)
  const progress = ref(0)
  const cueText = ref('滚动鼠标 · 翻到下一页')
  // 四个可见页面的页号（0–9），第 8 步按它渲染书稿
  const pages = reactive({ baseLeft: 0, baseRight: 1, leafFront: 1, leafBack: 2 })

  let scroller: HTMLElement | null = null
  let single = false
  let steps = CHAPTER_COUNT
  let rafId = 0
  let resizeRaf = 0
  let ro: ResizeObserver | null = null
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

  function setChapter(ch: number) {
    current.value = ch
    activeChapter.value = ch
  }

  /* ---------- 核心：滚动进度 → 翻页 ---------- */
  function renderScroll() {
    const el = journeyEl.value
    const book = bookEl.value
    const leaf = leafEl.value
    if (!el || !book || !leaf || !scroller) return

    // 相对“滚动容器可见区顶部”的位置，不是相对 window
    const rect = el.getBoundingClientRect()
    const scRect = scroller.getBoundingClientRect()
    const top = rect.top - scRect.top
    const vh = scroller.clientHeight

    // 还在首屏或已经滚出翻书区：不做重活
    if (top > vh + 40 || top + el.offsetHeight < -40) return

    const scrollable = Math.max(1, el.offsetHeight - vh)
    const p = clamp(-top / scrollable, 0, 1)
    progress.value = p

    const pos = p * (steps - 1)
    let idx = Math.floor(pos + 1e-6)
    if (idx >= steps - 1) idx = steps - 1
    const t = idx >= steps - 1 ? 0 : clamp(pos - idx, 0, 1)
    const isLast = idx >= steps - 1

    // 翻页系数：前后各留一小段静止，方便读页
    const reduce = reduceMotion.matches
    const W = clamp(reduce ? (t < 0.5 ? 0 : 1) : smooth((t - 0.08) / 0.84), 0, 1)
    const lift = reduce ? 0 : Math.sin(Math.PI * W) * 0.92
    const turn = reduce ? 0 : Math.sin(Math.PI * W) * 0.86
    book.style.setProperty('--lift', lift.toFixed(3))
    book.style.setProperty('--turn', turn.toFixed(3))

    if (single) {
      /* ----- ≤1120：单页，一页一页翻 ----- */
      const ch = Math.min(CHAPTER_COUNT - 1, Math.floor((idx + (t > 0.55 ? 1 : 0)) / 2))
      setChapter(ch)

      if (isLast) {
        pages.baseRight = 9
        pages.leafFront = 9
        leaf.style.visibility = 'hidden'
        cueText.value = '已到最后一页 · 继续下滑看引擎室'
        return
      }

      pages.baseRight = idx + 1
      pages.leafFront = idx
      leaf.style.visibility = 'visible'
      leaf.style.opacity = W > 0.72 ? String(clamp(1 - (W - 0.72) / 0.28, 0, 1)) : '1'
      leaf.style.transform = `rotateY(${(-108 * W).toFixed(2)}deg)`
      cueText.value = W > 0.06 && W < 0.94 ? '正在翻页…' : '继续下滑 · 翻到下一页'
      return
    }

    /* ----- 桌面：双页跨页翻 ----- */
    setChapter(idx)

    if (isLast) {
      pages.baseLeft = idx * 2
      pages.baseRight = idx * 2 + 1
      leaf.style.visibility = 'hidden'
      leaf.style.transform = 'rotateY(0deg)'
      cueText.value = '已到最后一页 · 继续下滑看引擎室'
      return
    }

    pages.baseLeft = idx * 2
    pages.leafFront = idx * 2 + 1
    pages.leafBack = (idx + 1) * 2
    pages.baseRight = (idx + 1) * 2 + 1
    leaf.style.visibility = 'visible'
    leaf.style.opacity = '1'
    leaf.style.transform = `rotateY(${(-180 * W).toFixed(2)}deg)`
    cueText.value = W > 0.06 && W < 0.94 ? '正在翻页…' : '继续下滑 · 翻到下一页'
  }

  /* ---------- 尺寸 / 模式：重算 journey 总高度 ---------- */
  function syncSize() {
    const el = journeyEl.value
    if (!el || !scroller) return
    single = window.innerWidth <= 1120
    steps = single ? 10 : CHAPTER_COUNT
    const h = scroller.clientHeight
    // 桌面 4 次翻页，每次 94% 屏高；单页 9 次，每次 78%
    const per = single ? 0.78 : 0.94
    el.style.height = `${Math.round(h + (steps - 1) * h * per)}px`
    renderScroll()
  }

  function onScroll() {
    if (rafId) return
    rafId = requestAnimationFrame(() => {
      rafId = 0
      renderScroll()
    })
  }

  function onResize() {
    if (resizeRaf) return
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0
      syncSize()
    })
  }

  /* ---------- 跳到某章：按容器 scrollTop 算绝对位置 ---------- */
  function scrollToChapter(ci: number | string) {
    const el = journeyEl.value
    if (!el || !scroller) return
    const target = clamp(Number(ci) || 0, 0, CHAPTER_COUNT - 1)
    const unitIndex = single ? target * 2 : target
    const p = steps > 1 ? unitIndex / (steps - 1) : 0
    const scTop = scroller.getBoundingClientRect().top
    const journeyTop = el.getBoundingClientRect().top - scTop + scroller.scrollTop
    const scrollable = Math.max(1, el.offsetHeight - scroller.clientHeight)
    const y = Math.round(journeyTop + p * scrollable + 2)
    scroller.scrollTo({ top: y, behavior: reduceMotion.matches ? 'auto' : 'smooth' })
  }

  /* ---------- 事件委托：首页内所有 [data-goto] 都跳章 ---------- */
  function onClick(e: MouseEvent) {
    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-goto]')
    if (!target || !target.closest('.hm-home')) return
    e.preventDefault()
    scrollToChapter(target.dataset.goto ?? '0')
  }

  onMounted(() => {
    const el = journeyEl.value
    if (!el) return
    scroller = el.closest('.main-content') as HTMLElement | null
    if (!scroller) return

    activeChapter.value = 0
    current.value = 0
    syncSize()

    scroller.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize, { passive: true })
    document.addEventListener('click', onClick)

    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(onResize)
      ro.observe(scroller)
    }

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => renderScroll())
    }
  })

  onBeforeUnmount(() => {
    if (rafId) cancelAnimationFrame(rafId)
    if (resizeRaf) cancelAnimationFrame(resizeRaf)
    scroller?.removeEventListener('scroll', onScroll)
    window.removeEventListener('resize', onResize)
    document.removeEventListener('click', onClick)
    ro?.disconnect()
    ro = null
    if (journeyEl.value) journeyEl.value.style.height = ''
  })

  return { current, progress, cueText, pages, scrollToChapter }
}
