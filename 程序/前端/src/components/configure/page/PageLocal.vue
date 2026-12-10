<template>
  <article>
    <div class="cfg-eyebrow">第二章 · 把整套东西放到这台机器上</div>
    <h1 class="cfg-h1">本地部署</h1>
    <p class="cfg-lead">
      下载一个安装包，双击，一路下一步。装完桌面会出现图标 ——
      双击它，就是完整的软件。
    </p>

    <h2>为什么必须装在本机</h2>
    <p>
      检测要读你磁盘上的文件。浏览器没有这个权限，也没有任何设置能把它打开 ——
      这是沙箱，不是没做到的功能。
    </p>
    <p>
      所以书只能在你的机器上生成。<strong>安装包里已经带了做这件事所需的一切</strong>，
      不用再装 .NET、Node，或别的什么运行时。
    </p>

    <h2>三步装好</h2>
    <ol class="cfg-steps">
      <li><b>下载</b> —— 需要Windows 10 / 11，64 位。</li>
      <li>
        <b>双击安装包</b> —— 如果出现「Windows 已保护你的电脑」，
        点「更多信息 → 仍要运行」，这不是病毒警告，是没买代码签名证书的必然结果。
      </li>
      <li>
        <b>双击桌面图标</b> —— 打开就是完整软件，不用开终端，不用另外起服务。
      </li>
    </ol>

    <p>
      <strong><RouterLink to="/download">去下载桌面版 →</RouterLink></strong>
    </p>

    <h2>装好之后，你得到什么</h2>
    <p>一个软件，四样东西都在里面：</p>
    <dl class="cfg-list">
      <div>
        <dt>界面</dt>
        <dd>出书的那几页。你在窗口里看到的一切。</dd>
      </div>
      <div>
        <dt>本机服务</dt>
        <dd>替浏览器读磁盘、跑检测、把报告存下来。它随软件一起启动，你看不到它。</dd>
      </div>
      <div>
        <dt>工具</dt>
        <dd><code>check.mjs</code> —— 判据的执行者。红黄绿由它判。</dd>
      </div>
      <div>
        <dt>数据</dt>
        <dd>质疑之书（<code>tier1.json</code>）和你跑过的历史报告。</dd>
      </div>
    </dl>

    <h2>装完之后</h2>
    <p>
      打开软件 → 填一个项目文件夹 → 等几秒 → 翻书。
      这就是手动模式，不需要 04、05 两章。
    </p>

    <p class="cfg-footnote">
      报告存在 <code>%APPDATA%\GrillAI\数据</code>。卸载软件不会删它；
      想彻底清干净，手动删这个目录。
    </p>
  </article>
</template>
