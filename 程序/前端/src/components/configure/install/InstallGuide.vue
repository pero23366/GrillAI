<script setup lang="ts">
import { ref, useId } from 'vue'

const props = defineProps<{
  command: string
  check: string
  note?: string
  after?: string
}>()

const open = ref(false)
const copied = ref(false)
const failed = ref(false)
const panel = useId()

async function copy() {
  try {
    await navigator.clipboard.writeText(props.command)
    copied.value = true
    failed.value = false
    setTimeout(() => { copied.value = false }, 1600)
  } catch {
    failed.value = true      // 不假装成功；浏览器会拒绝非安全上下文
  }
}
</script>

<template>
  <div class="igu">
    <div class="igu-row">
      <code class="igu-cmd">{{ command }}</code>
      <button class="igu-copy" type="button" @click="copy">
        {{ copied ? '已复制' : failed ? '复制失败' : '复制' }}
      </button>
    </div>

    <button class="igu-toggle" type="button" :aria-expanded="open" :aria-controls="panel" @click="open = !open">
      {{ open ? '收起步骤' : '点击查看具体操作步骤' }}
    </button>

    <div v-show="open" :id="panel" class="igu-card">
      <ol>
        <li>同时按 <kbd>Win</kbd> + <kbd>R</kbd>，在「运行」里输入 <code>powershell</code>，点「确定」或按回车。</li>
        <li>
          在打开的蓝色窗口里按 <kbd>Ctrl</kbd> + <kbd>V</kbd> 粘贴命令，回车。命令会自动下载并安装，可能要等一两分钟；
          如果弹出「用户账户控制」，点「是」。等到再次出现 <code>PS C:\...&gt;</code> 提示符。
        </li>

        <li>
          安装完成后关闭这个 PowerShell 窗口，重新打开一个（PATH 才会刷新），输入
          <code>{{ check }}</code> 回车，能看到版本号。
          {{ after ?? '回到这一页点「重新检测」，状态会从「未安装」变成「已安装」。' }}
          <br />
          如果状态没变，先完全退出并重新打开诘问——它用的是启动时的 PATH。
        </li>


      </ol>
      <p v-if="note" class="igu-note">{{ note }}</p>
      <p class="igu-note">
        如果命令红字提示「下载失败」，或被安全软件/公司策略拦截，改用对应工具的官网安装包；
        如果报「因为在此系统上禁止运行脚本」，先运行
        <code>Set-ExecutionPolicy -Scope CurrentUser RemoteSigned</code> 再重试。
      </p>

    </div>
  </div>
</template>
