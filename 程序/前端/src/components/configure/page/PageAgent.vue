<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { fetchDoctor } from '@/api/doctor'
import { readProject, writeProject } from '@/utils/projectPath'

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


async function check() {
  try {
    // 不传 projectPath：这一行只问"全局有没有 codebuddy"，
    // 和项目无关，所以不需要先选项目
    const r = await fetchDoctor(projectPath.value || undefined)
    
    cli.value = r.agent.cliInstalled ? 'ok' : 'missing'
    cliVersion.value = r.agent.version

     dir.value = projectPath.value
      ? (r.agent.projectDirExists ? 'ok' : 'missing')
      : 'unknown'
  } catch {
    cli.value = 'unknown'
    cliVersion.value = ''
    dir.value = 'unknown'
  }
}

function saveProject() {
  const p = projectInput.value.trim()

  if (!p) {
    // 清空也是一种合法操作：清掉回显，状态回到"未选项目"
    projectPath.value = ''
    writeProject('')
    dir.value = 'unknown'
    return
  }

  projectPath.value = p
  writeProject(p)
  check()
}
function cliText() {
  return cli.value === 'ok' ? '已安装' : cli.value === 'missing' ? '未安装' : '未检测'
}
// 「未选项目」必须单独说，不能混进「未检测」——
// 前者要用户去填路径，后者只要再点一次检测，是两种不同的下一步
function dirText() {
  if (!projectPath) return '未选项目'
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
      <button
        class="copy"
        :class="{ done: copied }"
        type="button"
        @click="copyCmd"
      >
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
      <input
        v-model="projectInput"
        class="cfg-pick-in"
        type="text"
        placeholder="D:\你的项目"
        spellcheck="false"
        @keyup.enter="saveProject"
      />
      <button type="button" @click="saveProject">用这个项目</button>
    </div>

    <p v-if="projectPath" class="cfg-pick-echo">当前：{{ projectPath }}</p>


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
        <dd>还没装。那是下一页的事，这一页不做</dd>
        <dd class="cfg-st">未检测</dd>
      </div>
    </dl>

    <div class="cfg-result">
      <div class="say">
        前两件成立，才轮得到下一页。第三件本来就是空的。
      </div>
      <div class="acts">
        <button class="cfg-btn ghost" type="button" @click="check">重新检测</button>
        <button class="cfg-btn" type="button" disabled title="先完成上一步">
          安装 hook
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
