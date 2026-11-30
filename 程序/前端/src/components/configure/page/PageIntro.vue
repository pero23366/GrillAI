<template>
  <article>
    <div class="cfg-eyebrow">第一章 · 先弄清楚五个入口</div>
    <h1 class="cfg-h1">配置必看</h1>
    <p class="cfg-lead">
      这一页不装任何东西。它只讲清三件事：左边五项各自管什么、
      你打算用哪一种方式跑检查、以及我们承诺到哪一步。
    </p>

    <h2>为什么必须先配置</h2>
    <p>
      Agent 说「做完了」的那一刻，是唯一能插进检查的位置。
      再早，它还没写完；再晚，它已经在跟你说下一件事了。
    </p>
    <p>
      不配也能用 —— 打开网页、填路径、点一次，照样出一本书。
      区别只在于：<strong>你会不会想起来点</strong>。
      而人在等结果的时候，最容易做的事就是相信它。
    </p>

    <h2>五个入口分别管什么</h2>
    <p>前三个装完就能用；后两个是自动化，两个都装才有「收工自动跑」。</p>

    <dl class="cfg-list">
      <div>
        <dt>01 配置必看</dt>
        <dd>就是这一页。不装东西，只让你知道自己在装什么。</dd>
      </div>
      <div>
        <dt>02 本地部署</dt>
        <dd>
          把前端、后端、工具、数据装进一个目录。解压、双击 start.bat，
          它就在你机器上跑起来了。装完之后，体检功能随时可用。
        </dd>
      </div>
      <div>
        <dt>03 依赖选择</dt>
        <dd>
          有一半判据要靠外部工具读文件、算依赖树。这一页只负责把这些工具装上 ——
          判据本身在质疑之书里挑。
        </dd>
      </div>
      <div>
        <dt>04 安装 Agent</dt>
        <dd>
          先只接 CodeBuddy CLI。hook 只能挂在 Agent 上，不装它就没有「收工自动跑」这件事。
        </dd>
      </div>
      <div>
        <dt>05 HOOK 配置</dt>
        <dd>
          让 Agent 在收工时停一下，先跑一遍判据，再决定要不要继续。
          这是「自动」真正发生的地方。
        </dd>
      </div>
    </dl>
        <h2>两种跑法</h2>
    <p>同一套判据，两种触发方式。区别只在「谁来记得这件事」。</p>

    <div class="cfg-tbl">
      <div class="tr hd">
        <div class="th"></div>
        <div class="cell">手动</div>
        <div class="cell">自动</div>
      </div>
      <div class="tr">
        <div class="th">什么时候跑</div>
        <div class="cell">你想起来的时候</div>
        <div class="cell">Agent 每次想说「做完了」的时候</div>
      </div>
      <div class="tr">
        <div class="th">要做什么</div>
        <div class="cell">开网页、填路径、点一次</div>
        <div class="cell">什么都不做</div>
      </div>
      <div class="tr">
        <div class="th">会漏的情况</div>
        <div class="cell">你忘了，或者太累不想点</div>
        <div class="cell">它没装 hook —— 也就是没走完 04、05</div>
      </div>
      <div class="tr">
        <div class="th">适合</div>
        <div class="cell">偶尔查一次、拿给别人看</div>
        <div class="cell">日常开发</div>
      </div>
    </div>

    <h2>怎么开始</h2>
    <ol class="cfg-steps">
      <li>
        <b>装 .NET 10</b>（02 页）—— 体检靠它替浏览器读你的磁盘。
        装完这一步，手动模式就能用了。
      </li>
      <li>
        <b>装要用的工具</b>（03 页）—— 只装书里判据真正需要的那几样，
        不是全装。
      </li>
      <li>
        <b>想要自动，再加 04、05</b> —— 先装 Agent，再把 hook 注进去。
        两个都做完，才有「收工自动跑」。
      </li>
    </ol>

    <h2>我们承诺什么，不承诺什么</h2>
    <dl class="cfg-list">
      <div>
        <dt>承诺</dt>
        <dd>
          告诉你哪里有问题；每条判据的出处可以复现（你可以自己去核）；
          代码不出你的机器。
        </dd>
      </div>
      <div>
        <dt>不承诺</dt>
        <dd>
          不保证你的项目是安全的；不保证查全（十条判据不是十全十美）；
          不替你改代码。
        </dd>
      </div>
    </dl>

    <h2>系统要求</h2>
    <div class="cfg-req">
      <div>
        <div class="k">OS</div>
        <div class="v">Windows 10 / 11</div>
      </div>
      <div>
        <div class="k">NODE</div>
        <div class="v">18.0 或更高</div>
      </div>
      <div>
        <div class="k">.NET</div>
        <div class="v">10.0</div>
      </div>
      <div>
        <div class="k">DISK</div>
        <div class="v">约 200 MB</div>
      </div>
    </div>

    <p class="cfg-footnote">
      本页是样张：版本号和安装状态都是假的。真正检测到的值，
      在 02、03 页显示。
    </p>

  </article>
</template>
