<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { fetchDoctor } from '@/api/doctor'
import { planHook } from '@/api/hook'
import { checkProjectPath, readProject, writeProject } from '@/utils/projectPath'

const saveError = ref('')

// 包名和子命令会随版本变，所以不写死一条。
// 写死一条过期的，用户会在第三步卡住却不知道为什么。
const CMD = `# 包名与子命令以官方文档为准
npm install -g <官方包名>

codebuddy --version

codebuddy init`

const copied = ref(false)

async function copyCmd() {
  try {
    await navigator.clipboard.writeText(CMD)
    copied.value = true
    setTimeout(() => { copied.value = false }, 1600)
  } catch {
    copied.value = false    // 非 https / 非 localhost，浏览器直接拒绝
  }
}

const cli = ref<'ok' | 'missing' | 'unknown'>('unknown')
const cliVersion = ref('')

const projectInput = ref(readProject())
const projectPath = ref(readProject())

const dir = ref<'ok' | 'missing' | 'unknown'>('unknown')

// hook 装没装。plan 接口顺手就能回答，不用另开一个
const hookInstalled = ref(false)
const hookChecked = ref(false)      // 区分"没查过"和"查了但没装"


async function check() {
  try {
    // 两个请求并行：体检四项工具 + 读一下这个项目的 hook 现状。
    // 串行的话用户要等两轮
    const [doc, plan] = await Promise.all([
      fetchDoctor(projectPath.value || undefined),
      projectPath.value
        ? planHook(projectPath.value).catch(() => null)   // plan 失败不能连累体检
        : Promise.resolve(null),
    ])

    cli.value = doc.agent.cliInstalled ? 'ok' : 'missing'
    cliVersion.value = doc.agent.version

    dir.value = projectPath.value
      ? (doc.agent.projectDirExists ? 'ok' : 'missing')
      : 'unknown'
    hookChecked.value = plan !== null
    hookInstalled.value = plan?.alreadyInstalled ?? false
  } catch {
    cli.value = 'unknown'
    cliVersion.value = ''
    dir.value = 'unknown'
    hookChecked.value = false
    hookInstalled.value = false
  }

}

onMounted(check)

function saveProject() {
  const r = checkProjectPath(projectInput.value)
  if (!r.ok) {
    saveError.value = r.message
    return
  }

  saveError.value = ''
  projectInput.value = r.value     // 输入框和保存值一致，避免看着一个值存另一个
  projectPath.value = r.value
  writeProject(r.value)
  check()
}

function clearProject() {
  projectInput.value = ''
  projectPath.value = ''
  saveError.value = ''
  dir.value = 'unknown'
  writeProject('')
}

function hookText() {
  if (!projectPath.value) return '未选项目'
  if (!hookChecked.value) return '未检测'
  return hookInstalled.value ? '已安装' : '未安装'
}

const router = useRouter()

// 前两项为什么不成立。空串 = 都成立。
// 做成 computed 而不是散在模板里，是因为按钮的 disabled、提示文案、
// 跳转前的守卫要用同一个判断 —— 三处各写一遍迟早不一致
const blocker = computed(() => {
  if (cli.value === 'missing') return 'codebuddy 还没装'
  if (cli.value === 'unknown') return '还没检测到 codebuddy'
  if (!projectPath.value) return '还没选项目'
  if (dir.value === 'missing') return '这个项目里还没有 .codebuddy'
  if (dir.value === 'unknown') return '还没检查这个项目'
  return ''
})

function goHook() {
  if (blocker.value) return       // 兜底：按钮灰着也能被键盘触发，这里再挡一次
  router.push('/configure/hook#configMethod')
}

function cliText() {
  return cli.value === 'ok' ? '已安装' : cli.value === 'missing' ? '未安装' : '未检测'
}
// 「未选项目」必须单独说，不能混进「未检测」——
// 前者要用户去填路径，后者只要再点一次检测，是两种不同的下一步
function dirText() {
  if (!projectPath.value) return '未选项目'
  return dir.value === 'ok' ? '已就绪' : dir.value === 'missing' ? '未就绪' : '未检测'
}

</script>

<template>
  <article>
    <div class="cfg-eyebrow">第四章 · 把检查挂到收工那一刻</div>
    <h1 class="cfg-h1">安装 Agent</h1>
    <p class="cfg-lead">
      先只接 CodeBuddy CLI。hook 只能挂在 Agent 上，
      不装它就没有「收工自动跑」这件事。
    </p>

    <h2>为什么非要这一层</h2>
    <p>
      hook 不是操作系统的功能，是 Agent 自己提供的扩展点。
      换句话说：<strong>没有 Agent，就没有「收工」这个时刻</strong>，也就没有地方插检查。
    </p>
    <p>
      手动模式不需要它——网页点一次照样出书。
      要不要装，只取决于你想不想让它自动跑。
    </p>

    <h2>装 CLI</h2>
    <p>
      命令我不代填：包名和子命令会随版本变。下面是三步的形状，
      你照着官方文档把第一步的包名换掉就行。
    </p>

    <div class="cfg-pre">
      <button class="copy" :class="{ done: copied }" type="button" @click="copyCmd">
        {{ copied ? '已复制' : '复制' }}
      </button>
      <pre>{{ CMD }}</pre>
    </div>

    <h2>先选项目</h2>
    <p>
      hook 是写进项目里的，所以得先知道是哪个项目。
      这里选的路径，05 页会接着用，不用再填一次。
    </p>

    <div class="cfg-pick">
      <input v-model="projectInput" class="cfg-pick-in" type="text" aria-label="项目路径" placeholder="D:\你的项目"
        spellcheck="false" @input="saveError = ''" @keyup.enter="saveProject" />
      <button class="cfg-btn" type="button" @click="saveProject">用这个项目</button>
    </div>

    <p v-if="saveError" id="project-path-error" class="cfg-pick-error">{{ saveError }}</p>

    <p v-if="projectPath" class="cfg-pick-echo">
      当前：{{ projectPath }}
      <button class="cfg-pick-clear" type="button" @click="clearProject">清空</button>
    </p>

    <h2>装好之后，三件事要成立</h2>
    <dl class="cfg-list cols-3">
      <div>
        <dt>命令</dt>
        <dd><code>codebuddy --version</code> 能打印出版本号</dd>
        <dd class="cfg-st" :class="{ miss: cli === 'missing' }" :title="cliVersion">
          {{ cliText() }}
        </dd>
      </div>
      <div>
        <dt>落点</dt>
        <dd>项目里出现了 <code>.codebuddy/</code> —— hook 配置放这里</dd>
        <dd class="cfg-st" :class="{ miss: projectPath && dir === 'missing' }">
          {{ dirText() }}
        </dd>
      </div>
      <div>
        <dt>hook</dt>
        <dd>
          <template v-if="hookInstalled">已经装好了，下一页可以看 diff 或移除</template>
          <template v-else>还没装。下一页带你装，写之前先给你看 diff</template>
        </dd>
        <dd class="cfg-st" :class="{ miss: hookChecked && !hookInstalled }">
          {{ hookText() }}
        </dd>
      </div>

    </dl>

    <div class="cfg-result">
      <div class="say">
        <template v-if="blocker"> 还差：<b class="cfg-miss">{{ blocker }}</b></template>
        <template v-else-if="hookInstalled">已经装好了。下一页可以看被修改了的内容，也可以只撤掉 hook。</template>
        <template v-else>两项都成立，可以往下走了。</template>
      </div>


      <div class="acts">
        <button class="cfg-btn ghost" type="button" @click="check">重新检测</button>
        <button class="cfg-btn" type="button" :disabled="!!blocker" :title="blocker || '去 05 页装 hook'" @click="goHook">
          {{ hookInstalled ? '去看看已装的 hook' : '下一步：装 hook' }}
        </button>

      </div>
    </div>

    <h2>这一步会动什么</h2>
    <div class="cfg-mv">
      <div class="hd">装 Agent 会动什么</div>
      <dl>
        <div>
          <dt>命令</dt>
          <dd>npm install -g &lt;官方包名&gt;</dd>
        </div>
        <div>
          <dt>目录</dt>
          <dd>%APPDATA%\npm（全局），不进你的项目</dd>
        </div>
        <div>
          <dt>目的</dt>
          <dd class="zh">让 hook 有一个可以挂的地方</dd>
        </div>
        <div>
          <dt>回滚</dt>
          <dd>npm uninstall -g &lt;官方包名&gt;</dd>
        </div>
      </dl>
    </div>

    <p class="cfg-footnote">
      本页是样张：状态是假的，「安装 hook」按钮按不动。
      真正的检测要等本机服务接通。
    </p>
  </article>
</template>
