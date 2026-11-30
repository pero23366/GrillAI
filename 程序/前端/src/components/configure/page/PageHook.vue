<script setup lang="ts">
import { ref } from 'vue'

// JSON 不从 JS 字符串里拼 —— 那样每层引号都要转义，改一次错一次。
// 直接放在模板的 <pre> 里，复制时读 DOM 的纯文本。
const jsonEl = ref<HTMLElement | null>(null)
const copied = ref(false)

async function copyJson() {
  const text = jsonEl.value?.textContent ?? ''
  try {
    await navigator.clipboard.writeText(text)
    copied.value = true
    setTimeout(() => { copied.value = false }, 1600)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <article>
    <div class="cfg-eyebrow">第五章 · 让它在收工时停一下</div>
    <h1 class="cfg-h1">HOOK 配置</h1>
    <p class="cfg-lead">
      hook 是 Agent 自己的约定：走到某个时刻，先停下来跑一条命令，
      看完结果再决定要不要继续。要用的那个时刻叫 Stop ——
      它想说「做完了」的那一刻。
    </p>

    <h2>为什么必须配</h2>
    <p>
      没有 hook，检查只能靠你想起来去点。而人在等结果的时候，
      最容易做的事就是<strong>相信它</strong>。
    </p>
    <p>
      配了之后，退出码不撒谎：检查没过，这一轮就不算结束，它得回去改。
    </p>

    <h2>注入什么</h2>
    <p>
      判据在质疑之书里挑，这一页不重复问。要注入的其实只有一件事：
      让 Agent 在收工时，把书里那些判据跑一遍。
    </p>

    <RouterLink class="cfg-link-out" to="/book">
      <span>质疑之书 · 看看收工时要跑哪几页</span>
      <span class="r">/book →</span>
    </RouterLink>

    <h2>两种注入方式</h2>
    <div class="cfg-tbl">
      <div class="tr hd">
        <div class="th"></div>
        <div class="cell">一键注入</div>
        <div class="cell">手动粘贴</div>
      </div>
      <div class="tr">
        <div class="th">你要做什么</div>
        <div class="cell">选一个项目文件夹</div>
        <div class="cell">复制下面那段 JSON</div>
      </div>
      <div class="tr">
        <div class="th">你会看到</div>
        <div class="cell">diff，确认之后才写</div>
        <div class="cell">粘进去，再选文件夹</div>
      </div>
      <div class="tr">
        <div class="th">现在能用吗</div>
        <div class="cell">还不能，要打包版</div>
        <div class="cell">能，诘作页已经可以粘</div>
      </div>
    </div>

    <h2>要注入的内容</h2>
    <p>
      写进项目的 <code>.codebuddy/settings.json</code>。
      命令里的安装路径由本机服务填，不需要你改。
    </p>

    <div class="cfg-pre">
      <button
        class="copy"
        :class="{ done: copied }"
        type="button"
        @click="copyJson"
      >
        {{ copied ? '已复制' : '复制' }}
      </button>
      <pre ref="jsonEl">{
  "hooks": {
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node \"&lt;安装目录&gt;/程序/工具/hook/grill-stop.mjs\""
          }
        ]
      }
    ]
  }
}</pre>
    </div>

    <h2>手动怎么粘</h2>
    <ol class="cfg-steps">
      <li><b>复制上面那段 JSON</b>。</li>
      <li>打开<b>诘作</b>页，点桌宠旁边的输入栏。</li>
      <li>粘贴，然后选项目文件夹。</li>
      <li>它先显示 diff，你确认之后才写。</li>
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

    <div class="cfg-result">
      <div class="say">
        装好之后，这一步会替你往项目里写 <b>.codebuddy/settings.json</b>。
      </div>
      <div class="acts">
        <button class="cfg-btn ghost" type="button">先看要改什么</button>
        <button class="cfg-btn" type="button" disabled title="本机服务未接通">
          一键注入
        </button>
      </div>
    </div>

    <h2>删除</h2>
    <p>两种删除，作用不同：</p>
    <dl class="cfg-list">
      <div>
        <dt>只删 hook</dt>
        <dd>不再自动跑。判据还在，你随时能手动扫一次。</dd>
      </div>
      <div>
        <dt>去书里关判据</dt>
        <dd>连手动扫也不再问这一条。等于承认这件事你不想知道。</dd>
      </div>
    </dl>

    <p class="cfg-footnote">
      建议先只删 hook，观察一周再决定要不要去书里关判据 ——
      大部分「误报」其实是偶尔一次。本页是样张，JSON 是假的，不会写任何文件。
    </p>
  </article>
</template>
