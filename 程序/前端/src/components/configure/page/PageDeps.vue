<script setup lang="ts">
import { computed, ref } from 'vue'

interface Dep {
  id: string
  label: string
  why: string
  group: 'product' | 'judge'   // 产品依赖不能关；判据依赖可以
  installed: boolean           // 真实值将来来自 doctor
}

// 四行依赖。这里写死，等 doctor 接口通了换成接口返回
const DEPS: Dep[] = [
  {
    id: 'dotnet',
    label: '.NET 10',
    why: '本机服务：跑检测、出报告、写 hook 配置',
    group: 'product',
    installed: false,
  },
  {
    id: 'node',
    label: 'Node.js',
    why: '8 条判据要靠它读文件、跑正则',
    group: 'judge',
    installed: true,            // 假装已装，用来演示「卸载」长什么样
  },
  {
    id: 'git',
    label: 'git',
    why: '1 条：.env 有没有被提交进仓库',
    group: 'judge',
    installed: false,
  },
  {
    id: 'npm',
    label: 'npm',
    why: '1 条：依赖里有没有已知漏洞',
    group: 'judge',
    installed: false,
  },
]

// 勾选状态：默认全勾（用户只做减法）
const on = ref<Record<string, boolean>>({
  dotnet: true,
  node: true,
  git: true,
  npm: true,
})

const productDeps = computed(() => DEPS.filter((d) => d.group === 'product'))
const judgeDeps = computed(() => DEPS.filter((d) => d.group === 'judge'))

// 还缺什么 = 勾了 + 没装。已装的不算
const missing = computed(() => DEPS.filter((d) => on.value[d.id] && !d.installed))

const missingText = computed(() =>
  missing.value.length ? missing.value.map((d) => d.label).join('、') : '什么都不缺',
)
</script>

<template>
  <article>
    <div class="cfg-eyebrow">第三章 · 只负责把工具装上</div>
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

    <h2>产品依赖</h2>
    <p>
      这一项不是某条判据要用的，是整个产品要用的：
      <strong>浏览器读不到你的磁盘</strong>，得有个本机进程替它读。
    </p>
    <dl class="cfg-list cols-check">
      <div v-for="d in productDeps" :key="d.id" :class="{ off: !on[d.id] }">
        <input v-model="on[d.id]" class="cfg-check" type="checkbox" />
        <dt>{{ d.label }}</dt>
        <dd>{{ d.why }}</dd>
        <dd class="cfg-st" :class="{ miss: !d.installed }">
          {{ d.installed ? '已安装' : '未安装' }}
        </dd>
      </div>
    </dl>

    <h2>判据依赖</h2>
    <p>按书里全部判据算出来的。你在书里关掉某一条，这里会跟着少。</p>
    <dl class="cfg-list cols-check">
      <div v-for="d in judgeDeps" :key="d.id" :class="{ off: !on[d.id] }">
        <input v-model="on[d.id]" class="cfg-check" type="checkbox" />
        <dt>{{ d.label }}</dt>
        <dd>{{ d.why }}</dd>
        <dd class="cfg-st" :class="{ miss: !d.installed }">
          <template v-if="d.installed">
            已安装
            <button class="cfg-un" type="button">卸载</button>
          </template>
          <template v-else>未安装</template>
        </dd>
      </div>
    </dl>

    <div class="cfg-result">
      <div class="say">还缺：<b>{{ missingText }}</b></div>
      <div class="acts">
        <button class="cfg-btn ghost" type="button">复制安装命令</button>
        <button class="cfg-btn" type="button" disabled title="本机服务未接通">
          一键下载
        </button>
      </div>
    </div>

    <h2>怎么装</h2>
    <ol class="cfg-steps">
      <li>
        <b>一键下载</b> —— 它按下面的命令替你跑，跑完把输出贴回来；
        失败就停在这一步，不会跳过。
      </li>
      <li>
        <b>命令行</b> —— 复制命令，在自己的终端里跑一遍，回来点「重新检测」。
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
          <dd class="zh">每行右边的「卸载」，只撤销它装的那一个</dd>
        </div>
      </dl>
    </div>

    <h2>卸载</h2>
    <p>
      装错了、或者哪天不用了：每一行右边有「卸载」。它只撤销自己装的那一个——
      不删你的项目，也不动系统里别的东西。
    </p>
    <p>
      取消勾选不是卸载：勾选只影响「这次要装什么」，已装的不会因为你取消勾选就被删掉。
    </p>

    <p class="cfg-footnote">
      本页是样张：状态和条数都是假的，勾选只改页面上的字，不会真的下载或卸载。
      「8 条判据靠 Node.js」这个数要等 <code>tier1.json</code> 加上
      <code>requires</code> 字段才是真的。
    </p>
  </article>
</template>
