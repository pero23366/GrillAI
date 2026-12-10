<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { fetchDoctor } from '@/api/doctor'
import book from '@book/tier1.json'
import InstallGuide from '@/components/configure/install/InstallGuide.vue'
import { INSTALL, type InstallSpec } from '@/utils/installCommands'
// tier1.json 里每条判据的形状（只用得到 id 和 tools）
type BookPage = { id: string; tools?: string[] }

// 这个工具被几条判据需要。
// node 特殊：check.mjs 本身就跑在 node 上，所以是"全部"
function needCount(tool: string) {
  const pages = book as BookPage[]
  return pages.filter((p) => tool === 'node' || (p.tools ?? []).includes(tool)).length
}

type Status = 'ok' | 'missing' | 'unknown'

interface DepRow {
  id: string
  label: string
  why: string
  group: 'product' | 'judge'
  status: Status
  version: string
  builtin?: boolean
}

const META = [
  { id: 'node', why: `全部 ${needCount('node')} 条判据都由它执行，下载了本软件即自带`, group: 'judge' as const, builtin: true },
  { id: 'git', why: `自动化必装：hook 由 Git Bash 执行；另有 ${needCount('git')} 条判据查 .env`, group: 'product' as const },
  { id: 'npm', why: `${needCount('npm')} 条：依赖里有没有已知漏洞`, group: 'judge' as const },
]


const rows = ref<DepRow[]>(
  META.map((m) => ({ ...m, label: m.id, status: 'unknown', version: '' })),
)

const loading = ref(true)

async function load() {
  loading.value = true
  try {
    const r = await fetchDoctor()

    // 按 id 合并：接口给"有没有"，META 给"为什么"
    rows.value = META.map((m) => {
      const hit = r.deps.find((d) => d.id === m.id)
      return {
        ...m,
        label: hit?.label ?? m.id,                                  // 后端没给名字就退回 id
        status: hit ? (hit.installed ? 'ok' : 'missing') : 'unknown',
        version: hit?.version ?? '',
      }
    })
  } catch {
    // 失败就全部退回"未检测"。不能留着上一次的结果冒充这一次
    rows.value = rows.value.map((r) => ({ ...r, status: 'unknown', version: '' }))
  } finally {
    loading.value = false
  }
}
onMounted(load)
// 勾选状态：默认全勾（用户只做减法）
const on = ref<Record<string, boolean>>({
  node: true,
  git: true,
  npm: true,
})

const productDeps = computed(() => rows.value.filter((d) => d.group === 'product'))
const judgeDeps = computed(() => rows.value.filter((d) => d.group === 'judge'))

// 还缺什么 = 勾了 + 没装。已装的不算
const missing = computed(() =>
  rows.value.filter((d) => !d.builtin && on.value[d.id] && d.status === 'missing'),
)

function statusText(d: DepRow) {
  if (d.builtin) return '自带'
  return d.status === 'ok' ? '已安装' : d.status === 'missing' ? '未安装' : '未检测'
}

const unknownCount = computed(() => rows.value.filter((d) => d.status === 'unknown').length)

const missingText = computed(() => {
  if (loading.value) return '检测中…'
  if (missing.value.length) return missing.value.map((d) => d.label).join('、')
  if (unknownCount.value) return `还有 ${unknownCount.value} 项没检测出来`
  return '什么都不缺'
})
const installGuides = computed(() => {
  const out: InstallSpec[] = []
  const seen = new Set<string>()
  for (const d of missing.value) {
    const spec = INSTALL[d.id]
    if (!spec || seen.has(spec.command)) continue   // node/npm 共用同一条命令，只显示一次
    seen.add(spec.command)
    out.push(spec)
  }
  return out
})

const copiedAll = ref(false)
async function copyInstall() {
  const text = installGuides.value.map(s => s.command).join('\r\n')
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
    copiedAll.value = true
    setTimeout(() => { copiedAll.value = false }, 1600)
  } catch { copiedAll.value = false }
}

const copyLabel = computed(() => {
  if (loading.value) return '检测中…'
  if (installGuides.value.length) return copiedAll.value ? '已复制' : '复制安装命令'
  if (unknownCount.value) return `还有 ${unknownCount.value} 项未检测`
  return '已全部安装'
})
const canCopy = computed(() => !loading.value && installGuides.value.length > 0)


</script>

<template>
  <article>
    <div class="cfg-eyebrow">第三章 · 可选，只装你要用的工具</div>
    <h1 class="cfg-h1">依赖选择</h1>
    <p class="cfg-lead">
      这一页不管「查什么」，只管「拿什么去查」。判据在质疑之书里挑；
      这里只算一件事——书里那些判据，一共要哪几样工具。
    </p>

    <h2>为什么判据不在这里挑</h2>
    <p>
      一条判据就是一段 JSON。全带上不占地方——就算第一版扩到 30 条，
      也压不垮什么。
    </p>
    <p>
      真正有代价的是<strong>装工具</strong>：装、升级、卸载，每一步都在动你的机器。
      所以牵制项只有工具，判据默认全带。
    </p>

    <h2>走法</h2>
    <ol class="cfg-steps">
      <li>
        <b>去质疑之书挑判据</b> —— 按「这条能干什么、有多严重」排。
        挑完它会告诉你需要哪几样工具。
      </li>
      <li><b>回到这一页</b> —— 下面几项，缺哪个勾哪个。</li>
      <li><b>挑一种装法</b> —— 一键下载，或者复制命令自己跑。</li>
    </ol>

    <RouterLink class="cfg-link-out" to="/book">
      <span>质疑之书 · 挑判据（按后果排序）</span>
      <span class="r">/book →</span>
    </RouterLink>

    <h2>判据依赖</h2>
    <p>按书里全部判据算出来的。你在书里关掉某一条，这里会跟着少。</p>
    <dl class="cfg-list cols-check">
      <div v-for="d in judgeDeps" :key="d.id" :class="{ off: !on[d.id] }">
        <input v-model="on[d.id]" class="cfg-check" type="checkbox" />
        <dt>{{ d.label }}</dt>
        <dd>{{ d.why }}</dd>
        <dd class="cfg-st" :class="{ miss: d.status === 'missing' }" :title="d.version">
          {{ statusText(d) }}
        </dd>


      </div>
    </dl>

    <h2>自动化依赖</h2>
    <p>
      「收工自动跑」靠的是 hook，而 hook 由 Git Bash 执行；<strong>另外还有
        {{ needCount('git') }} 条判据</strong>要查 .env 有没有被提交。没有 git，这两件事都不成立。
    </p>
    <dl class="cfg-list cols-check">
      <div v-for="d in productDeps" :key="d.id" :class="{ off: !on[d.id] }">
        <input v-if="!d.builtin" v-model="on[d.id]" class="cfg-check" type="checkbox" />
        <span v-else class="cfg-check" aria-hidden="true"></span>
        <dt>{{ d.label }}</dt>
        <dd>{{ d.why }}</dd>
        <dd class="cfg-st" :class="{ miss: d.status === 'missing' }" :title="d.version">
          {{ statusText(d) }}
        </dd>
      </div>
    </dl>

    <div class="cfg-result">
      <div class="say">
        <template v-if="loading">检测中…</template>
        <template v-else-if="missing.length">
          还缺：<b class="cfg-miss">{{ missingText }}</b>
        </template>
        <template v-else-if="unknownCount">
          还有 {{ unknownCount }} 项没检测出来，点「重新检测」再试一次。
        </template>
        <template v-else>环境齐全，没有要装的。</template>
      </div>

      <div class="acts">
        <button class="cfg-btn ghost" type="button" :disabled="!canCopy" :title="canCopy ? '复制勾选且未安装的命令' : copyLabel"
          @click="copyInstall">
          {{ copyLabel }}
        </button>

        <button class="cfg-btn ghost" type="button" :disabled="loading" @click="load">
          重新检测
        </button>

        <button class="cfg-btn ghost" type="button" disabled title="这一版还没做，先用上面的命令">
          一键下载
        </button>
      </div>
    </div>

    <div v-if="installGuides.length" class="igu-list">
      <InstallGuide v-for="s in installGuides" :key="s.command" :command="s.command" :check="s.check" :note="s.note" />
    </div>


    <h2>怎么装</h2>
    <ol class="cfg-steps">
      <li>
        <b>一键下载</b> —— 它按下面的命令替你跑，跑完把输出贴回来；
        失败就停在这一步，不会跳过。
      </li>
      <li>
        <b>粘进 PowerShell 回车</b> —— 装完回来点「重新检测」，
        上面的状态会变。
      </li>

    </ol>

    <div class="cfg-mv">
      <div class="hd">这一步会动什么</div>
      <dl>
        <div>
          <dt>命令</dt>
          <dd class="zh">按勾选生成；勾了哪几项，就只跑哪几条</dd>
        </div>
        <div>
          <dt>目录</dt>
          <dd>全局安装目录（如 %APPDATA%\npm），不进你的项目</dd>
        </div>
        <div>
          <dt>目的</dt>
          <dd class="zh">让判据能调用 node、git、npm</dd>
        </div>
        <div>
          <dt>回滚</dt>
          <dd class="zh">用你自己装它的方式卸（控制面板、包管理器）。这一页不提供卸载</dd>
        </div>
      </dl>
    </div>

    <h2>这一页不卸载任何东西</h2>
    <p>
      上面列的 node、git、npm 大概率是你早就装好的，不是这一页装的。
      谁装的谁卸——用系统控制面板或你自己的包管理器，比这里一个按钮可靠得多。
    </p>
    <p>
      取消勾选也不会删掉任何东西：勾选只决定「这次要装哪几个」，
      已经装好的照旧在那儿，你的其他项目还在用它们。
    </p>


    <p class="cfg-footnote">
      本页是样张：状态来自本机实际检测，但「一键下载」还是灰的，
      点了不会真的跑命令；勾选只改页面上的字。
    </p>
  </article>
</template>
