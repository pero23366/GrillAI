import { onBeforeUnmount, onMounted, type Ref } from 'vue'

interface UsePenOptions {
  /** 挂滚动监听的外层元素。scroll 不冒泡，要靠 capture 才收得到 */
  listenOn: Ref<HTMLElement | null>
  /** 每次更新时取真正的滚动容器 —— 报告书里它会随翻页换 */
  getBox: () => HTMLElement | null
  pen: Ref<HTMLElement | null>
  ink: Ref<HTMLElement | null>
  /** 笔高，必须与 CSS 里 .pen / .cfg-pen 的 height 一致 */
  penHeight?: number
}

export function usePen(o: UsePenOptions) {
  const PEN_H = o.penHeight ?? 22

  function update() {
    const box = o.getBox()
    const pen = o.pen.value
    const ink = o.ink.value
    if (!box || !pen || !ink) return

    const scrollable = box.scrollHeight - box.clientHeight

    // 内容不够长：笔不出现，免得暗示"下面还有"
    if (scrollable <= 0) {
      pen.style.opacity = '0'
      ink.style.opacity = '0'
      return
    }

    pen.style.opacity = '0.75'
    ink.style.opacity = '1'

    const ratio = Math.min(1, Math.max(0, box.scrollTop / scrollable))
    const travel = box.clientHeight - PEN_H

    pen.style.transform = `translateY(${ratio * travel}px)`
    ink.style.height = `${ratio * travel + PEN_H}px`
  }

  /** 换页/换章：回到顶部并重算 */
  function reset() {
    const box = o.getBox()
    if (box) box.scrollTop = 0
    update()
  }

  // add 和 remove 的 capture 必须一致，否则摘不掉 —— 这是最容易被忽略的一行
  const opts = { passive: true, capture: true } as const

  onMounted(() => {
    o.listenOn.value?.addEventListener('scroll', update, opts)
    window.addEventListener('resize', update)
    update()
  })

  onBeforeUnmount(() => {
    o.listenOn.value?.removeEventListener('scroll', update, opts)
    window.removeEventListener('resize', update)
  })

  return { update, reset }
}
