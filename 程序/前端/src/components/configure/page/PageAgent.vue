<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { fetchDoctor } from '@/api/doctor'
import { planHook } from '@/api/hook'
import { checkProjectPath, readProject, writeProject } from '@/utils/projectPath'
import InstallGuide from '@/components/configure/install/InstallGuide.vue'
import { CODEBUDDY, CODEBUDDY_AUTH } from '@/utils/installCommands'
import { hasInstallBridge, pasteInstall } from '@/api/install'
import { hasFolderBridge, pickFolder } from '@/api/folder'

const saveError = ref('')

const cli = ref<'ok' | 'missing' | 'unknown'>('unknown')
const cliVersion = ref('')
const checking = ref(false)

// 装 CodeBuddy CLI 的前置环境：npm、Git
const npmState = ref<'ok' | 'missing' | 'unknown'>('unknown')
const gitState = ref<'ok' | 'missing' | 'unknown'>('unknown')

const prereqReady = computed(() => npmState.value === 'ok' && gitState.value === 'ok')

const prereqHint = computed(() => {
  if (npmState.value === 'unknown' || gitState.value === 'unknown') {
    return '还没确认 npm 和 Git，先点「重新检测」'
  }
  const miss: string[] = []
  if (npmState.value !== 'ok') miss.push('npm')
  if (gitState.value !== 'ok') miss.push('Git')
  return miss.length ? `缺 ${miss.join('、')}：先到质疑之书·依赖页安装` : ''
})

function envText(state: 'ok' | 'missing' | 'unknown', name: string) {
  if (state === 'ok') return `${name} 已就绪`
  if (state === 'missing') return `${name} 未安装`
  return `${name} 未检测`
}

const canPaste = hasInstallBridge()
const cliPasteBusy = ref(false)
const cliPasteState = ref<{ ok: boolean; message?: string } | null>(null)

const projectInput = ref(readProject())
const projectPath = ref(readProject())

const dir = ref<'ok' | 'missing' | 'unknown'>('unknown')

// hook 装没装。plan 接口顺手就能回答，不用另开一个
const hookInstalled = ref(false)
const hookChecked = ref(false)      // 区分"没查过"和"查了但没装"


async function check() {
  if (checking.value) return
  checking.value = true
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

    const depState = (id: string): 'ok' | 'missing' => {
      const dep = doc.deps.find((d) => d.id === id)
      return dep?.installed ? 'ok' : 'missing'
    }
    npmState.value = depState('npm')
    gitState.value = depState('git')

    dir.value = projectPath.value
      ? (doc.agent.projectDirExists ? 'ok' : 'missing')
      : 'unknown'
    hookChecked.value = plan !== null
    hookInstalled.value = plan?.alreadyInstalled ?? false
  } catch {
    cli.value = 'unknown'
    cliVersion.value = ''
    npmState.value = 'unknown'
    gitState.value = 'unknown'
    dir.value = 'unknown'
    hookChecked.value = false
    hookInstalled.value = false
  }
  finally {
    checking.value = false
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

const canPick = hasFolderBridge()
const pickingFolder = ref(false)

async function chooseFolder() {
  if (pickingFolder.value) return
  pickingFolder.value = true
  try {
    const picked = await pickFolder(projectInput.value || undefined)
    if (!picked) return              // 取消 / 无桥 / 失败：保留原输入
    projectInput.value = picked
    saveProject()                    // 选中即校验、保存、重新检测
  } finally {
    pickingFolder.value = false
  }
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
  if (npmState.value !== 'ok' || gitState.value !== 'ok') {
    return npmState.value === 'unknown' || gitState.value === 'unknown'
      ? '还没确认 npm 和 Git'
      : 'npm 或 Git 还没装好'
  }
  if (cli.value === 'missing') return 'codebuddy 还没装'
  if (cli.value === 'unknown') return '还没检测到 codebuddy'
  if (!projectPath.value) return '还没选项目'
  if (dir.value === 'unknown') return '还没检查这个项目'
  return ''
})

function goHook() {
  if (blocker.value) return       // 兜底：按钮灰着也能被键盘触发，这里再挡一次
  router.push({ name: 'configure', params: { tab: 'hook' }, hash: '#inject' })
}

function cliText() {
  return cli.value === 'ok' ? '已安装' : cli.value === 'missing' ? '未安装' : '未检测'
}
// 「未选项目」必须单独说，不能混进「未检测」——
// 前者要用户去填路径，后者只要再点一次检测，是两种不同的下一步
function dirText() {
  if (!projectPath.value) return '未选项目'
  return dir.value === 'ok' ? '已就绪' : dir.value === 'missing' ? '将由 05 页创建' : '未检测'
}
async function pasteCli() {
  if (!prereqReady.value || cliPasteBusy.value || cli.value === 'ok') return
  cliPasteBusy.value = true
  cliPasteState.value = null
  const res = await pasteInstall('codebuddy')
  cliPasteBusy.value = false
  cliPasteState.value = res
}
// 首次注册 / 重新登录：复制 codebuddy 并打开 PowerShell，由用户自己按 Ctrl+V 回车
const authPasteBusy = ref(false)
const authPasteState = ref<{ ok: boolean; message?: string } | null>(null)

async function pasteAuth() {
  if (authPasteBusy.value) return
  authPasteBusy.value = true
  authPasteState.value = null
  const res = await pasteInstall('codebuddy-auth')
  authPasteBusy.value = false
  authPasteState.value = res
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
      装 CodeBuddy CLI 之前，先确认 npm 和 Git 已经装好。
      桌面版可直接点「粘贴安装」自动复制命令并打开 PowerShell。
      安装完成后用 codebuddy --version 确认。
    </p>

    <p class="cfg-prereq" :class="{ miss: !prereqReady }">
      前置环境：{{ envText(npmState, 'npm') }} · {{ envText(gitState, 'Git') }}
    </p>
    <p v-if="prereqHint" class="cfg-prereq-hint">{{ prereqHint }}</p>

    <InstallGuide :command="CODEBUDDY.command" :check="CODEBUDDY.check" :note="CODEBUDDY.note"
      after="回到这一页点「重新检测」，“CodeBuddy CLI”会从「未安装」变成「已安装」。" />

    <div class="cfg-install-row">
      <button v-if="canPaste" class="cfg-btn" type="button" :disabled="!prereqReady || cliPasteBusy || cli === 'ok'"
        :title="cli === 'ok' ? 'CodeBuddy CLI 已安装' : prereqHint || '复制命令并打开 PowerShell'" @click="pasteCli">
        {{ cliPasteBusy ? '正在打开 PowerShell…' : cli === 'ok' ? 'CodeBuddy CLI 已安装' : '粘贴安装 CodeBuddy CLI' }}
      </button>
      <RouterLink v-if="!prereqReady" class="cfg-btn ghost" to="/book?chapter=deps">
        去依赖页装 npm / Git
      </RouterLink>
      <a class="cfg-doc-link" href="https://www.codebuddy.cn/docs/cli/installation" target="_blank"
        rel="noopener">CodeBuddy CLI 官方安装文档 ↗</a>
    </div>

    <p v-if="canPaste && cliPasteState?.ok" class="cfg-paste-guide">
      已复制命令并打开 PowerShell：<br />
      1. 确认弹出小黑屏左上角有“Windows PowerShell”的字样。<br />
      2. 点击屏幕。<br />
      3. 粘贴（Ctrl+V）后按回车执行。
    </p>
    <p v-else-if="canPaste && cliPasteState && !cliPasteState.ok" class="cfg-paste-error" role="alert">
      {{ cliPasteState.message || '无法打开 PowerShell，请复制上面的命令手动执行。' }}
    </p>
    <h2>第一次使用：注册一次</h2>
    <p>
      装好 CodeBuddy CLI 后，第一次在诘作里用之前要先注册一次。
      桌面版点下面的按钮会复制命令并打开 PowerShell；网页版请自己在命令行里输入
      <code>{{ CODEBUDDY_AUTH.command }}</code>。
    </p>

    <div class="cfg-install-row">
      <button v-if="canPaste" class="cfg-btn" type="button" :disabled="authPasteBusy" @click="pasteAuth">
        {{ authPasteBusy ? '正在打开 PowerShell…' : '打开命令行做首次注册' }}
      </button>
    </div>

    <ol class="cfg-steps">
      <li>
        在打开的 PowerShell 里按 <kbd>Ctrl</kbd> + <kbd>V</kbd> 粘贴
        <code>{{ CODEBUDDY_AUTH.command }}</code>，回车启动。
      </li>
      <li>
        按界面提示用 <kbd>↑</kbd> <kbd>↓</kbd> 选择：先选 <b>3.Trust folder and all subdirectories.（信任该文件夹及其子文件夹）</b>，
        再选 <b>Log in Via Chinese site.（中国站）</b>。/model可以换模型（模型用默认的也行）
      </li>
      <li>
        按提示完成登录（浏览器打开或手机扫码）。完成后回到诘作页重新点「开始」。
      </li>
    </ol>

    <p v-if="canPaste && authPasteState?.ok" class="cfg-paste-guide">
      已复制命令并打开 PowerShell：<br />
      1. 确认弹出小黑屏左上角有“Windows PowerShell”的字样。<br />
      2. 点击窗口，按 Ctrl+V 粘贴后回车。<br />
      3. 完成后回到诘作页重新点「开始」。
    </p>
    <p v-else-if="canPaste && authPasteState && !authPasteState.ok" class="cfg-paste-error" role="alert">
      {{ authPasteState.message || '无法打开 PowerShell，请手动打开命令行执行 codebuddy。' }}
    </p>
    <h2>先选项目</h2>
    <p>
      hook 是写进项目里的，所以得先知道是哪个项目。
      这里选的路径，05 页会接着用，不用再填一次。
    </p>



    <div class="cfg-pick">
      <input v-model="projectInput" class="cfg-pick-in" type="text" aria-label="项目路径" placeholder="D:\你的项目"
        spellcheck="false" @input="saveError = ''" @keyup.enter="saveProject" />
      <button v-if="canPick" class="cfg-btn ghost" type="button" :disabled="pickingFolder" @click="chooseFolder">
        {{ pickingFolder ? '选择中…' : '选择文件夹' }}
      </button>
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
        <dd class="cfg-st">
          {{ cliText() }}
        </dd>
      </div>
      <div>
        <dt>落点</dt>
        <dd><code>.codebuddy/</code> 在 05 页装 hook 时自动创建，不用手动建</dd>
        <dd class="cfg-st">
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
        <button class="cfg-btn ghost" type="button" :disabled="checking" @click="check"> {{ checking ? '检测中…' : '重新检测'
        }}</button>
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
          <dd><code>npm install -g @tencent-ai/codebuddy-code --registry=https://registry.npmmirror.com</code></dd>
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
          <dd><code>npm uninstall -g @tencent-ai/codebuddy-code</code></dd>
        </div>
      </dl>
    </div>

    <p class="cfg-footnote">
      本页状态来自本机实际检测；05 页真正写入前会先给你看 diff，
      写入和回滚需要本机服务接通。
    </p>
  </article>
</template>
