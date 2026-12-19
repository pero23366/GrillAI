<template>
  <article>
    <div class="cfg-eyebrow">第一章 · 先弄清楚五个入口</div>
    <h1 class="cfg-h1">配置必看</h1>
    <p class="cfg-lead">
      这一页不装任何东西。它只讲清三件事：左边五项各自管什么、
      你打算用哪一种方式跑检查、以及我们承诺到哪一步。
    </p>

    <h2>五个入口分别管什么</h2>
    <p>本地部署装完就能用,后两个是自动化。</p>

    <dl class="cfg-list">
      <div>
        <dt>01 配置必看</dt>
        <dd>本页，不装东西，只让你知道配置页在做什么。</dd>
      </div>
      <div>
        <dt>02 本地部署</dt>
        <dd>
          下载安装包，一路下一步。装完桌面会有图标，双击就是完整的软件——
          前端、后端、检测工具、判据书都在里面，不用另外装运行时。
          装完之后，体检功能随时可用。
        </dd>
      </div>
      <div>
        <dt>03 依赖选择</dt>
        <dd>
          这一章不是必备的，软件装好就能出书；但是有些项目的“体检”工具要单独下载，例如书里那几条要查依赖、查 .env 的判据，
          这些才需要 npm 和 git。node 随软件自带，不用你装。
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
          这是「自动」真正发生的地方。配置好后可以使用诘作功能。
        </dd>
      </div>
      <div>
        <dt>*质疑之书</dt>
        <dd>
          通过质疑之书勾选你实际想要生效的判据和HOOK，安装对应的依赖。
          在个性化页面培养自己的质疑勇气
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
        <div class="cell">体检页、填路径、点一次</div>
        <div class="cell">什么都不做</div>
      </div>
      <div class="tr">
        <div class="th">会漏的情况</div>
        <div class="cell">你忘了，或者太累不想点<b>或者AGENT没有做</b></div>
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
        <b>装好本地部署</b>（02 页）—— 先把软件装好，前端、后端、工具都在里面。
        装完这一步，手动模式就能用了。
      </li>
      <li>
        <b>装要用的工具</b>（03 页）—— 安装你要的判据额外需要的依赖。
        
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
        <div class="k">RUNTIME</div>
        <div class="v">自带，不用另装</div>
      </div>
      <div>
        <div class="k">DISK</div>
        <div class="v">约 100 MB</div>
      </div>
    </div>

  </article>
</template>
