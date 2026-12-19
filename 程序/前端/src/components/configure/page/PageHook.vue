<script setup lang="ts">
import { nextTick, ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { applyHook, planHook, removeHook } from '@/api/hook'
import { readProject } from '@/utils/projectPath'
import type { HookPlan } from '@/types/hook'




const route = useRoute()
const router = useRouter()

// 目标项目来自 04 页存进 sessionStorage 的值。
// 切章是 v-if 重新挂载，所以这里读一次就是最新的，不需要监听变化
const projectPath = ref(readProject())

// 三种界面状态：没事 / 读着 / 出错。plan 结果单独放着
const plan = ref<HookPlan | null>(null)
const loading = ref(false)
const error = ref('')

const planCopied = ref(false)
const planCopyFailed = ref(false)

async function copyPlan() {
  if (!plan.value) return
  try {
    await navigator.clipboard.writeText(plan.value.after)
    planCopied.value = true
    planCopyFailed.value = false
    setTimeout(() => { planCopied.value = false }, 1600)
  } catch {
    planCopied.value = false
    planCopyFailed.value = true   // 不假装成功
  }
}

async function showPlan() {
  if (!projectPath.value) return

  loading.value = true
  error.value = ''
  plan.value = null          // 先把上一次的结果清掉，避免旧 diff 配新路径
  planCopied.value = false
  planCopyFailed.value = false
  try {
    plan.value = await planHook(projectPath.value)
  } catch (e) {
    // 拦截器已经把后端的 message 转成了 Error.message，
    // 这里直接显示就行（"目录不存在：..."）
    error.value = e instanceof Error ? e.message : '请求失败'
  } finally {
    loading.value = false
  }
}

// 装没装，以最近一次 plan/apply 的结果为准
const installed = ref(false)
const installing = ref(false)
const notice = ref('')

// 进页面先静默问一次"装过没"，只为了决定按钮显示"注入"还是"移除"。
// 不设 plan.value —— 一进来就展开 diff 太吵
async function refresh() {
  if (!projectPath.value) return
  try {
    const p = await planHook(projectPath.value)
    installed.value = p.alreadyInstalled
  } catch {
    installed.value = false      // 问不到就当没装，用户点一下就会看到真实错误
  }
}

function scrollToHash(behavior: ScrollBehavior = 'smooth') {
  if (!route.hash) return
  const id = decodeURIComponent(route.hash.slice(1))
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView({ behavior, block: 'start' })
}

onMounted(() => {
  refresh()                               // 不 await：它不决定 #inject 在不在
  nextTick(() => scrollToHash('auto'))    // 首屏直接到位，不做动画
})

watch(() => route.hash, () => nextTick(() => scrollToHash()))



async function doInject() {
  installing.value = true
  error.value = ''
  notice.value = ''

  // 只有用户刚看过“原文件无法解析，将整体覆盖”的方案，才带 overwrite
  const overwrite = plan.value?.corrupt === true
  try {
    const r = await applyHook(projectPath.value, { overwrite })
    installed.value = r.changed || r.alreadyInstalled
    notice.value = overwrite
      ? `已用新配置覆盖原文件${r.backedUp ? '，原文件备份为 settings.json.bak' : ''}。`
      : r.changed
        ? `已写入${r.backedUp ? '，原文件备份为 settings.json.bak' : ''}。`
        : '已经装过了，这次没有改动。'
    plan.value = null            // 收掉 diff：写完了还留着，会让人以为能再点一次
  } catch (e) {
    error.value = e instanceof Error ? e.message : '注入失败'
  } finally {
    installing.value = false
  }
}

async function doRemove() {
  installing.value = true
  error.value = ''
  notice.value = ''

  try {
    const r = await removeHook(projectPath.value)
    installed.value = false
    notice.value = r.changed ? '已移除，其他 hook 一条没动。' : '本来就没装，什么都没改。'
    plan.value = null
  } catch (e) {
    error.value = e instanceof Error ? e.message : '移除失败'
  } finally {
    installing.value = false
  }
}

</script>

<template>
  <article>
    <div class="cfg-eyebrow">第五章 · 让它在收工时停一下</div>
    <h1 class="cfg-h1">HOOK 配置</h1>
    <p class="cfg-lead">
      这一页只做一件事：给当前项目安装收工检查的入口，也就是 Stop Hook。
      它决定收工时会不会停下来检查；具体检查哪些判据，装好之后再决定。
    </p>

    <h2>为什么必须配</h2>
    <p>
      没有 hook，检查只能靠你想起来去点。而人在等结果的时候，
      最容易做的事就是<strong>相信它</strong>。
    </p>
    <p>
      配了之后，退出码不撒谎：检查没过，这一轮就不算结束，它得回去改。
    </p>

    <h2>这一页装的是入口，不是判据</h2>
    <p>
      这里给项目装的是一个“箱子”：收工时会触发检查的 Stop Hook。
      箱子本身不挑判据，只负责让收工检查这件事有一个启动入口。
    </p>
    <p>
      装好之后，再去质疑之书的 Hook 章把判据放进这个箱子。
      如果项目里连 Hook 都没装，书里选得再全，收工也不会自动触发。
    </p>


    <h2 id="configMethod">两种装法</h2>
    <div class="cfg-tbl">
      <div class="tr hd">
        <div class="th"></div>
        <div class="cell">一键装（推荐）</div>
        <div class="cell">手动复制</div>
      </div>
      <div class="tr">
        <div class="th">你要做什么</div>
        <div class="cell">选一个项目文件夹</div>
        <div class="cell">把「改完之后」的内容复制走，粘进 CodeBuddy</div>
      </div>
      <div class="tr">
        <div class="th">你会看到</div>
        <div class="cell">改之前 / 改完之后对照，你点确认才写</div>
        <div class="cell">自己粘，这一页不替你写</div>
      </div>
      <div class="tr">
        <div class="th">从哪开始</div>
        <a class="jump" href="#" @click.prevent="router.push({ hash: '#inject' })">↓ 跳到下面动手（推荐）</a>
        <div class="cell"><a class="jump" href="#" @click.prevent="router.push({ hash: '#manual' })">↓ 看手动步骤</a></div>
      </div>
    </div>


    <h2>要注入的内容</h2>
    <p>
      写进项目的 <code>.codebuddy/settings.json</code>：一条 <code>Stop</code> hook，
      命令指向本仓库的 <code>程序/工具/hook/grill-stop.mjs</code>。
      它会合并进你原有的配置，原有 hook 一条不动。
    </p>
    <p class="cfg-footnote">
      这里不再放模板：安装路径和你已有的 hooks 都要参与合并。
      点下面的「先看要改什么」，在「改完之后」那一栏复制真实结果。
    </p>


    <h2 id="manual">手动怎么粘</h2>
    <ol class="cfg-steps">
      <li><b>点「先看要改什么」</b>，在「改完之后」那一栏点「复制」。</li>
      <li>打开<b>诘作</b>页，点桌宠旁边的输入栏。</li>
      <li>粘贴，然后选项目文件夹。</li>
      <li>它会先显示改动，你确认之后才写。</li>
    </ol>

    <h2>这一步会动什么</h2>
    <div class="cfg-mv">
      <div class="hd">注入 hook 会动什么</div>
      <dl>
        <div>
          <dt>写哪个</dt>
          <dd>&lt;项目&gt;/.codebuddy/settings.json</dd>
        </div>
        <div>
          <dt>怎么改</dt>
          <dd class="zh">
            只往 <code>hooks.Stop</code> 里 push 一条；你原有的 hook 一条不动
          </dd>
        </div>
        <div>
          <dt>还会写</dt>
          <dd>&lt;项目&gt;/.grill/last.md、last.json</dd>
        </div>
        <div>
          <dt>不碰</dt>
          <dd class="zh">你的源码、package.json、git 历史</dd>
        </div>
        <div>
          <dt>回滚</dt>
          <dd class="zh">
            同一处点「移除」，只删带 <code>grill-stop.mjs</code> 的那一条
          </dd>
        </div>
      </dl>
    </div>
    <h2 id="inject">动手：给这个项目装上</h2>
    <!-- 没选项目时，整块换成一句引导。别让按钮灰着却不说为什么 -->
    <div v-if="!projectPath" class="cfg-note">
      还没选项目。
      <RouterLink to="/configure/agent">去 04 页选一个</RouterLink>，再回来。
    </div>

    <template v-else>

      <p>
        先点左边那个按钮，看清改动再决定。写完之后这里会变成「移除」——
        随时可以只撤掉 hook，判据一条都不会动。
      </p>
      <p class="cfg-target">目标项目：<code>{{ projectPath }}</code></p>

      <div class="cfg-result">
        <div class="say">
          装好之后，这一步会替你往项目里写 <b>.codebuddy/settings.json</b>。
        </div>
        <div class="acts">
          <button class="cfg-btn ghost" type="button" :disabled="loading || installing" @click="showPlan">
            {{ loading ? '读取中…' : '先看要改什么' }}
          </button>

          <!-- 没装：必须先看过 diff 才能点。这行 disabled 就是那条产品边界 -->
          <button v-if="!installed" class="cfg-btn" type="button" :disabled="installing || !plan?.willChange"
            @click="doInject">
            {{ installing ? '写入中…' : plan?.corrupt ? '确认覆盖写入' : '确认写入' }}
          </button>

          <button v-else class="cfg-btn danger" type="button" :disabled="installing" @click="doRemove">
            {{ installing ? '移除中…' : '移除' }}
          </button>
        </div>

      </div>

      <RouterLink v-if="installed" class="cfg-link-out" to="/book?chapter=hook">
        <span>下一步 · 去质疑之书选择放进箱子的判据</span>
        <span class="r">/book?chapter=hook →</span>
      </RouterLink>


      <p v-if="notice" class="cfg-ok">{{ notice }}</p>

      <p v-if="error" class="cfg-err">{{ error }}</p>

      <div v-if="plan" class="cfg-diff">
        <div class="hd">
          <span class="path">{{ plan.target }}</span>
          <span v-if="plan.corrupt" class="tag hot">原文件无法解析，确认后将整体覆盖</span>
          <span v-else-if="plan.alreadyInstalled" class="tag">已经装过，不会重复写</span>
          <span v-else-if="!plan.willChange" class="tag">内容一致，无需改动</span>
          <span v-else class="tag hot">会新增一条</span>
        </div>

        <div class="cols">
          <div class="col">
            <div class="k">改之前{{ plan.corrupt ? '（原文件无法解析）' : '' }}</div>
            <pre v-if="plan.before.trim()">{{ plan.before }}</pre>
            <p v-else class="empty">文件还不存在，会新建。</p>
            <p v-if="plan.corrupt" class="empty">
              原因：{{ plan.parseError }}。确认写入会把原文件整体替换为右侧的新配置，并先备份为 settings.json.bak。
            </p>
          </div>


          <div class="col">
            <div class="k">
              改完之后
              <button class="copy-plan" type="button" title="复制合并后的完整 JSON" @click="copyPlan">
                {{ planCopied ? '已复制' : planCopyFailed ? '复制失败' : '复制' }}
              </button>
            </div>
            <pre>{{ plan.after }}</pre>
          </div>
        </div>


        <button class="close" type="button" @click="plan = null">收起</button>
      </div>
    </template>


    <h2>删除</h2>
    <p>两种删除，作用不同：</p>
    <dl class="cfg-list">
      <div>
        <dt>只删 hook入口</dt>
        <dd>
          把项目的启动入口拿掉，收工不再自动跑。
          书里的判据和 Hook 选择还在，手动体检也照常可用；以后重新装回 Hook 即可恢复。
        </dd>
      </div>
      <div>
        <dt>去书里关判据</dt>
        <dd>连手动扫也不再问这一条。等于承认这件事你不想知道。</dd>
      </div>
    </dl>

    <p class="cfg-footnote">
      建议先只删 hook，观察一周再决定要不要去书里关判据 ——
      大部分「误报」其实是偶尔一次。
    </p>
  </article>
</template>
