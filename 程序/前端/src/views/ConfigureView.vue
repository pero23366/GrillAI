<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import penUrl from '@/assets/pen.svg'
import { useRoute, useRouter } from 'vue-router'
import ConfigCover from '@/components/configure/book/ConfigCover.vue'
import PageIntro from '@/components/configure/page/PageIntro.vue'
import PageLocal from '@/components/configure/page/PageLocal.vue'
import PageAgent from '@/components/configure/page/PageAgent.vue'
import PageHook from '@/components/configure/page/PageHook.vue'
import PageDeps from '@/components/configure/page/PageDeps.vue'
import { SECTIONS, findSection } from '@/mock/setup/setup'
import { pingHealth } from '@/api/system'   // S1-1 新建的那个探活函数
import { usePen } from '@/composables/usePen'
// 顺序即优先级：书壳先，页面后。同权重时后写的赢，
// 所以 configure.css 里的 .cfg-cover padding 能压住 book.css 的同名属性
import '@/components/common/book/book.css'
import '@/components/configure/book/configure.css'
import '@/components/configure/book/prose.css'

const route = useRoute()
const router = useRouter()

// 后端在不在。三态：null = 还没探过 / true / false。
// 不能拿 false 当初始值 —— 页面一进来就会先闪一下"未连接"，那是假信息。
const online = ref<boolean | null>(null)

// 三态变成一句话。放进 computed，模板里就只剩一个插值，
// 不用在 HTML 里套两层三元（`a ? : b ? : c` 那种读起来最费劲）
const statusText = computed(() =>
  online.value === null ? '检测中…'
    : online.value ? '本机服务已连接'
      : '本机服务未连接',
)

// 探一次。不写 try/catch —— pingHealth 内部已经把失败吞成 false 了，
// 这里再包一层只是重复
async function probe() {
  const r = await pingHealth()
  online.value = r.online
}

// 给状态点用：点一下重探。
// 先把 online 放回 null，让界面立刻变回"检测中…"——
// 否则用户点完 2 秒内界面一动不动，会以为没点上
function retry() {
  online.value = null
  probe()
}

// 挂载后探一次。直接传函数引用，不要写成 onMounted(() => probe())；
// probe 是 async，返回的 Promise 会被 onMounted 忽略，这是预期行为
onMounted(probe)


// 当前章：URL 里是什么就是什么，没有就回第一章。
// 不用本地 ref —— 刷新、分享、后退键才不会丢章。
const current = computed(() => findSection(route.params.tab as string | undefined))

// 总页数补两位：5 → 05
const total = String(SECTIONS.length).padStart(2, '0')

const bodyEl = ref<HTMLElement | null>(null)
const penEl = ref<HTMLElement | null>(null)
const inkEl = ref<HTMLElement | null>(null)

const { reset,update } = usePen({
  listenOn: bodyEl,
  getBox: () => bodyEl.value,
  pen: penEl,
  ink: inkEl,
})


watch(() => route.params.tab, () => nextTick(() => {
  if (route.hash) {
    update()
    return
  }
  reset()
}))
//避免reset()在页面切换时被调用，导致笔迹消失

function go(key: string) {
  if (key === current.value.key) return   // 点自己就别多压一条历史记录
  router.push({ name: 'configure', params: { tab: key } })
}

</script>

<template>
  <div class="bk-desk cfg-desk">
    <div class="bk-book">
      <ConfigCover :sections="SECTIONS" :current="current.key" @pick="go" />

      <section class="bk-sheet">
        <header class="bk-head">
          <span class="l">
            <span>诘问</span>
            <span class="sep"></span>
            <span>{{ current.head }}</span>
          </span>
          <button class="cfg-ping" :class="{ off: online === false, busy: online === null }" type="button"
            :title="online === false ? '点一下重试' : '点一下重新检测'" @click="retry">
            <span class="dot"></span>
            {{ statusText }}
            <span class="pages">共 {{ total }} 页</span>
          </button>


        </header>

        <div ref="bodyEl" class="bk-body cfg-body">

          <!-- 按章切换内容。现在只接了第一章，其余四章还是占位 -->

          <PageIntro v-if="current.key === 'intro'" />
          <PageLocal v-else-if="current.key === 'local'" />
          <PageAgent v-else-if="current.key === 'agent'" />
          <PageHook v-else-if="current.key === 'hook'" />
          <PageDeps v-else-if="current.key === 'deps'" />
          <template v-else>
            <div class="cfg-eyebrow">{{ current.eyebrow }}</div>
            <h1 class="cfg-h1">{{ current.title }}</h1>
            <p class="cfg-lead">{{ current.lead }}</p>
          </template>
        </div>
        <div ref="inkEl" class="cfg-pen-ink"></div>
        <img ref="penEl" class="cfg-pen" :src="penUrl" alt="" />

        <div class="bk-folio">{{ current.no }} / {{ total }}</div>
      </section>
    </div>
  </div>
</template>
