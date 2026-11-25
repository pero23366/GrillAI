<script setup lang="ts">
import { ref, computed } from 'vue'
import { copyText } from '@/utils/clipboard'
import { visibleItems } from '@/components/report/visibleItems'
import {formatTime} from '@/utils/datetime'
// 这一页不写逻辑，只负责显示。
// 需要的东西全部通过 props 从外面传进来 —— 页面自己不去取数据
import type { Report } from '@/types/report'
const shownItems = computed(() => visibleItems(props.report.items))
// defineProps 是 Vue 的固定写法，不用 import，直接就能用。
// 它在这里的意思是："谁用我，就必须给我这两样东西"：
//   report = 整份报告（封面要数它有几条、要显示生成时间和来源）
//   total  = 总页数（先收着，封面暂时不显示页码）
// 接了返回值，因为下面拼复制文本时 script 里要用 props.report
const props = defineProps<{ report: Report; total: number }>()

// 向父组件喊一声。 CoverPage 不知道"下一页"是哪一页，那是书的职责
const emit = defineEmits<{
  (e: 'next'): void
}>()

// 复制按钮的三种状态：待命 / 成功 / 失败
const copyState = ref<'idle' | 'ok' | 'fail'>('idle')
let timer: ReturnType<typeof setTimeout> | undefined

async function copyAll() {
  const shown = props.report.items.filter(it => it.status !== 'green')
  // 只复制诘问，不复制症状和后果。
  // 理由：症状是写给人看的，粘给 AI 会被它「消化」成一段舒服的总结 —— 那正是这本书要防的事
  const text =
    `以下 ${shown.length} 条，请逐条把原始输出贴出来，不要用总结回答：\n\n` +
    shown.map((it, i) => `${i + 1}. ${it.challengeForHuman}`).join('\n\n')

  copyState.value = (await copyText(text)) ? 'ok' : 'fail'

  // 1.6 秒后回到待命，否则按钮永远停在"已复制"
  clearTimeout(timer)
  timer = setTimeout(() => (copyState.value = 'idle'), 1600)
}

</script>

<template>
  <div class="cover">
    <div class="cover-top">
      <h1 class="cover-brand">诘问</h1>

      <p class="cover-kicker">本次检查</p>
      <!-- 把"未通过"包进 span，才能单独给它上红色 -->

      <<p class="cover-verdict">
        {{ report.summary.red }} 条 <span class="mark-red">未通过</span>
        <template v-if="report.summary.yellow">
          <span class="sep">·</span>{{ report.summary.yellow }} 条 <span class="mark-yellow">待定</span>
        </template>
        </p>


        <p class="cover-meta">
          {{ formatTime(report.generatedAt) }}<br />
          <span class="dim">{{ report.source }}
            共查 {{ report.summary.total }} 条 · 通过 {{ report.summary.green }} 条
          </span>

        </p>

    </div>

    <!-- 底部：一个主行动 + 一个弱行动。
         两个按钮重量不同 —— 只有"复制"是实心墨色，全页唯一一块 -->
    <div class="cover-foot">
      <button class="btn-solid" type="button" @click="copyAll">
        {{ copyState === 'idle' ? '复制全部诘问' : copyState === 'ok' ? `已复制 ${shownItems.length} 条` : '复制失败' }}
      </button>

      <button class="btn-text" type="button" @click="emit('next')">翻开 →</button>
    </div>

  </div>
</template>

<style scoped>
/* 书名：宋体 + 大字距。两个字拉开距离，才有"题"的感觉，不像网页标题 */
.cover-brand {
  font-family: var(--serif);
  font-size: clamp(26px, 3.4vw, 32px);
  /* 最小 26、最大 32，中间跟着窗口宽度缩放 */
  font-weight: 400;
  /* 宋体一加粗就糊，原型一律用 400 */
  letter-spacing: 0.34em;
  /*相对单位 间距根据字体大小计算*/
}

/* "本次检查"：等宽小字。它的作用是标签，不是正文 */
.cover-kicker {
  font-family: var(--mono);
  font-size: 11px;
  letter-spacing: 0.26em;
  color: var(--ink-3);
  margin-top: 18px;
}

/* 结论：全页最大的字 */
.cover-verdict {
  font-family: var(--serif);
  font-size: clamp(34px, 5.2vw, 46px);
  font-weight: 400;
  line-height: 1.28;
  /* 大字必须收紧行距，用 1.9 两行会散开 */
  margin-top: 14px;
}

/* "未通过"三个字：全页唯一的红 */
.mark-red {
  color: var(--red);
}
.mark-yellow{
  color: var(--yellow)
}

/* 时间和来源：等宽小字，像文件上的打印注记 */
.cover-meta {
  font-family: var(--mono);
  font-size: 11.5px;
  line-height: 2;
  color: var(--ink-3);
  margin-top: 40px;
}

/* 来源比时间再淡一档，因为它是次要信息 */
.dim {
  color: var(--ink-3);
  opacity: 0.75;
  /*不透明度 */
}

/* 整页撑满纸的内高，内容靠上、按钮靠下 */
.cover {
  min-height: 100%;
  /* 100% 相对 .page-scroll 的高度（620px） */
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  /* 上下两端对齐，中间自动撑开 */
}

/* 底部那条：一条细线隔开"结论"和"行动" */
.cover-foot {
  display: flex;
  align-items: center;
  gap: 22px;
  /* 两个按钮之间的距离 */
  flex-wrap: wrap;
  /* 纸窄了允许换行，不至于挤出纸外 */
  padding-top: 30px;
  border-top: 1px solid var(--rule);
}

/* 主行动：全页唯一的实心墨色块 */
.btn-solid {
  font-family: var(--mono);
  font-size: 12px;
  letter-spacing: 0.1em;
  line-height: 1;
  padding: 13px 20px;
  border: 1px solid var(--ink);
  border-radius: 0;
  /* 全书没有圆角 */
  background: var(--ink);
  /* 唯一一处反色：墨底纸字 */
  color: var(--paper);
  cursor: pointer;
  transition: background-color .16s, color .16s;
}

.btn-solid:hover {
  background: #000;
}

.btn-solid:active {
  transform: translateY(1px);
}

/* 按下去"陷"1px，手感 */

/* 弱行动：像一句带下划线的文字，不像按钮 */
.btn-text {
  font-family: var(--serif);
  font-size: 15px;
  background: none;
  border: none;
  padding: 0 0 3px;
  color: var(--ink-2);
  cursor: pointer;
  border-bottom: 1px solid var(--rule-firm);
  transition: color .16s, border-color .16s;
}

.btn-text:hover {
  color: var(--ink);
  border-bottom-color: var(--ink);
}
</style>
