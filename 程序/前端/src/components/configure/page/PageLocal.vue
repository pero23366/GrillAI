<script setup lang="ts">
import { ref } from 'vue'

// 命令写成一个整体字符串：换行、缩进都原样保留，
// 不用在模板里拼一堆 <br>，也不用担心复制出来多了空格
const CMD = `cd 程序\\前端
npm install
npm run dev

cd 程序\\后端
npm --prefix server run build&&node resources/server/server.mjs`

const copied = ref(false)

async function copyCmd() {
  try {
    await navigator.clipboard.writeText(CMD)
    copied.value = true
    setTimeout(() => { copied.value = false }, 1600)
  } catch {
    // 浏览器拒绝（非 https、非 localhost）就什么都不做，不要假装成功
    copied.value = false
  }
}
</script>

<template>
  <article>
    <div class="cfg-eyebrow">第二章 · 把整套东西放到这台机器上</div>
    <h1 class="cfg-h1">本地部署</h1>
    <p class="cfg-lead">
      安装包把前端、后端、工具、判据书装进一个目录。装完双击桌面图标，
      它就在你机器上跑起来了。
    </p>

    <h2>为什么只能装在本机</h2>
    <p>
      检测要读你磁盘上的文件。浏览器没有这个权限，也没有任何设置能把它打开——
      这是沙箱，不是没做到的功能。
    </p>
    <p>
      所以必须有一个本机进程替你读。<strong>这就是为什么要装 .NET</strong>，
      不是因为它好用，是因为它得能碰你的磁盘。
    </p>

    <h2>两条启动方式</h2>
    <p>
      日常用走第一条，双击就行。<strong>第二条只在你要改代码时才需要</strong>，
      它要求这台机器上有 Node 和 .NET。
    </p>

    <p>
      <strong>
        <RouterLink to="/download">去下载桌面版 →</RouterLink>
      </strong>
    </p>

    <p>
      从源码起：<strong>两个终端，各跑一组</strong>。第一组出书的页面，第二组是本机服务。
    </p>

    <div class="cfg-pre">
      <button class="copy" :class="{ done: copied }" type="button" @click="copyCmd">
        {{ copied ? '已复制' : '复制' }}
      </button>
      <pre>{{ CMD }}</pre>
    </div>


    <p class="cfg-footnote">
      源码跑起来只适合开发。日常用装好的那个 —— 双击一个图标，不用开终端。
    </p>


    <h2>装好之后你会得到什么</h2>
    <p>一个目录，四样东西：</p>
    <dl class="cfg-list">
      <div>
        <dt>前端</dt>
        <dd>出书的那几页。你在浏览器里看到的一切。</dd>
      </div>
      <div>
        <dt>后端</dt>
        <dd>替浏览器读磁盘、跑检测、把报告落盘。这就是 .NET 那一部分。</dd>
      </div>
      <div>
        <dt>工具</dt>
        <dd><code>check.mjs</code> —— 十条判据本体。红黄绿由它判。</dd>
      </div>
      <div>
        <dt>数据</dt>
        <dd>质疑之书（<code>tier1.json</code>）和你跑过的历史报告。</dd>
      </div>
    </dl>

    <h2>现在和打包后的差别</h2>
    <p>检测能力是一样的——同一套 <code>check.mjs</code>。差别只在启动和数据放在哪。</p>

    <div class="cfg-tbl">
      <div class="tr hd">
        <div class="th"></div>
        <div class="cell">现在（源码）</div>
        <div class="cell">打包后</div>
      </div>
      <div class="tr">
        <div class="th">启动</div>
        <div class="cell">两个终端，各敲一组命令</div>
        <div class="cell">双击 start.bat</div>
      </div>
      <div class="tr">
        <div class="th">要先装什么</div>
        <div class="cell">Node、.NET、npm 依赖</div>
        <div class="cell">什么都不用，解压即用</div>
      </div>
      <div class="tr">
        <div class="th">检测能力</div>
        <div class="cell">完整</div>
        <div class="cell">完整，同一套判据</div>
      </div>
      <div class="tr">
        <div class="th">更新</div>
        <div class="cell">git pull，再装依赖</div>
        <div class="cell">重新解压覆盖</div>
      </div>
    </div>
  </article>
</template>
