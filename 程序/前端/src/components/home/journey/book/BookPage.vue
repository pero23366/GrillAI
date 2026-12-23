<script setup lang="ts">
import './pages.css'
import logoW from '@/assets/logo-w.svg'
import reportImg from '@/assets/report-red.png'
import { useReleaseStore } from '@/stores/release'

defineProps<{ page: number }>()

const release = useReleaseStore()

</script>

<template>
    <!-- 01 左：能跑，不等于对 -->
    <div v-if="page === 0" class="page__inner">
        <header class="p-head"><span>诘问 · 使用指引</span><span>序 / 开卷</span></header>

        <div class="p-body">
            <p class="p-ord">01</p>
            <h2 class="p-title">能跑，<br />不等于对。</h2>
            <p class="p-lead">
                AI 几分钟就交了一个能跑的功能。语法没错，页面也开得出来——但有些问题，恰好藏在「看起来正常」里。
            </p>

            <ul class="blind-list">
                <li>
                    <i>01</i>
                    <div><b>密钥写死在代码里</b><span>调用照样成功，控制台也不报错。</span></div>
                </li>
                <li>
                    <i>02</i>
                    <div><b><code>.env</code> 跟着进了 git</b><span>本地毫无感觉，删掉文件也追不回来。</span></div>
                </li>
                <li>
                    <i>03</i>
                    <div><b>权限只在前端拦了一下</b><span>页面看不见按钮，接口其实裸奔。</span></div>
                </li>
            </ul>

            <p class="p-pull">你不需要成为安全专家。你只需要知道，哪一页值得停下来看一眼。</p>
            <p class="p-footnote p-footnote--accent">不是你不仔细。是你不知道该从哪里开始怀疑。</p>
        </div>

        <footer class="p-foot"><span>GRILLAI · THE BOOK OF QUESTIONS</span><span>01 / 10</span></footer>
    </div>

    <!-- 02 右：这本书怎么读 -->
    <div v-else-if="page === 1" class="page__inner">
        <header class="p-head"><span>诘问 · 使用指引</span><span>这本书怎么读</span></header>

        <div class="p-body">
            <p class="p-kicker">THE PREMISE</p>
            <blockquote class="p-quote">“你不知道该搜什么，<br />取决于你已经知道什么。”</blockquote>
            <p class="p-text">
                所以这件事不能靠「再仔细看一眼」解决。它需要一本你手上本来就有的书：
                <b>写清楚哪些地方该怀疑、看到什么算过关。</b>
            </p>

            <div class="six">
                <div class="six__block">
                    <span class="six__label">写给人 · 你的信道</span>
                    <div class="six__chips">
                        <span>症状</span><span>后果</span><span>手动排查</span><span>诘问</span>
                    </div>
                </div>
                <div class="six__block six__block--machine">
                    <span class="six__label">写给机器 · 跑出结论</span>
                    <div class="six__chips">
                        <span>判据</span><span>可信度</span>
                    </div>
                </div>
            </div>

            <p class="p-callout">
                <i></i><b>判不了，就写判不了。</b>黄色不是通过，只是缺文件、缺工具，没有结论。
            </p>

            <div class="howto">
                <span class="howto__label">拿到报告，这样翻</span>
                <div class="howto__row">
                    <div><i>01</i><b>先翻红页</b><span>看它写清不修会失去什么</span></div>
                    <div><i>02</i><b>再看黄页</b><span>判不了，别当成通过</span></div>
                    <div><i>03</i><b>绿页跳过</b><span>全部通过，不会进书</span></div>
                </div>
            </div>
        </div>

        <footer class="p-foot"><span>每一页固定六段 · 两半不交叉</span><span>02 / 10</span></footer>
    </div>

    <!-- 03 左：同一份书源，十条判据 -->
    <div v-else-if="page === 2" class="page__inner">
        <header class="p-head"><span>两条路线</span><span>书是唯一的源头</span></header>

        <div class="p-body">
            <p class="p-kicker">ONE SOURCE · 十页判据</p>
            <h2 class="p-title">先有书，<br />再谈怎么跑。</h2>
            <p class="p-lead">
                质疑之书是整套东西的唯一真相。10 条判据全写在 <code>数据/book/tier1.json</code>，体检和诘作读的是同一份。
            </p>

            <ol class="crit-list">
                <li><i>01</i>密钥写进代码</li>
                <li><i>02</i>依赖带已知漏洞</li>
                <li><i>03</i><code>.env</code> 被提交进 git</li>
                <li><i>04</i><code>v-html</code> 渲染未转义</li>
                <li><i>05</i>凭证存进 localStorage</li>
                <li><i>06</i>请求走明文 http</li>
                <li><i>07</i>权限只在页面判断</li>
                <li><i>08</i>console 打印敏感信息</li>
                <li><i>09</i>环境变量漏进构建产物</li>
                <li><i>10</i><code>eval</code> 执行动态字符串</li>
            </ol>

            <p class="p-callout p-callout--tight">
                <i></i><b>十条里没有「代码风格」和「性能优化」。</b>只收不可挽回的错：泄露、越权、进了 git 历史——删掉代码也追不回来的那种。
            </p>
            <p class="p-footnote">判据写错了就改它。这本书本身，也可以被质疑。</p>
        </div>

        <footer class="p-foot"><span>数据/book/tier1.json</span><span>03 / 10</span></footer>
    </div>

    <!-- 04 右：一个源头，分岔出两条路 -->
    <div v-else-if="page === 3" class="page__inner">
        <header class="p-head"><span>两条路线</span><span>同一本书，两种送达</span></header>

        <div class="p-body">
            <p class="p-kicker">TWO ROUTES · 从书出发</p>
            <h2 class="p-title">两条路，<br />送到你面前。</h2>

            <div class="fork">
                <div class="fork__source">
                    <img :src="logoW" alt="" />
                    <div><b>质疑之书</b><span>10 条判据 · 固定六段 · 一份书源</span></div>
                </div>

                <svg class="fork__lines" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M200 0 C200 22, 92 14, 92 40" fill="none" stroke="#1c1b19" stroke-width="1.6" />
                    <path d="M200 0 C200 22, 308 14, 308 40" fill="none" stroke="#b23a2e" stroke-width="1.8" />
                    <circle cx="200" cy="2" r="3.4" fill="#c6a048" />
                    <circle cx="92" cy="38" r="3" fill="#1c1b19" />
                    <circle cx="308" cy="38" r="3" fill="#b23a2e" />
                </svg>

                <div class="fork__cols">
                    <article class="fork-card">
                        <div class="fork-card__top">
                            <span class="badge">路线 A</span>
                            <small>手动 · 想查就查</small>
                        </div>
                        <h3>下载 → 体检 → 报告</h3>
                        <p>把项目文件夹交给它，几秒后翻到红页、黄页。适合交付前自己把关一次。</p>
                        <button class="text-link" type="button" data-goto="2">
                            翻开路线 A <span aria-hidden="true">→</span>
                        </button>
                    </article>

                    <article class="fork-card fork-card--red">
                        <div class="fork-card__top">
                            <span class="badge badge--red">路线 B</span>
                            <small>自动 · 收工就跑</small>
                        </div>
                        <h3>配置 → 装 Agent → 诘作</h3>
                        <p>让检查挂在 Agent 收工那一刻。它说做完了，先过一遍判据再算完。</p>
                        <button class="text-link" type="button" data-goto="3">
                            翻开路线 B <span aria-hidden="true">→</span>
                        </button>
                    </article>
                </div>
            </div>

            <p class="p-callout p-callout--tight">
                <i></i><b>只有一个源文件。</b>改一条判据，体检和诘作一起变——两条路不会各说各话。
            </p>
            <p class="p-footnote p-footnote--center">两条路不互斥：先用 A 查一次，再让 B 替你盯着。</p>
        </div>

        <footer class="p-foot"><span>同一套判据 · 两种交付方式</span><span>04 / 10</span></footer>
    </div>

    <!-- 05 左：路线 A，四步 -->
    <div v-else-if="page === 4" class="page__inner">
        <header class="p-head"><span>路线 A · 手动化</span><span>下载桌面版 → 体检</span></header>

        <div class="p-body">
            <p class="p-kicker p-kicker--red">ROUTE A · 下载桌面版</p>
            <h2 class="p-title">把项目文件夹<br />交给它。</h2>

            <ol class="steps">
                <li>
                    <i>01</i>
                    <div>
                        <b>下载桌面版</b>
                        <p>Windows 10 / 11 安装包，约 100 MB。网页版读不到本机目录。</p>
                    </div>
                </li>
                <li>
                    <i>02</i>
                    <div>
                        <b>打开「体检」，选文件夹</b>
                        <p>也可以直接贴绝对路径，例如 <code>D:\code\my-app</code>。</p>
                    </div>
                </li>
                <li>
                    <i>03</i>
                    <div>
                        <b>开始体检</b>
                        <p>10 条判据各跑一遍：正则、命令退出码、依赖审计。<strong>缺工具就判黄，不装作通过。</strong></p>
                    </div>
                </li>
                <li>
                    <i>04</i>
                    <div>
                        <b>翻开报告</b>
                        <p>红页写清不修会损失什么；黄页说判不了；绿页通过，不进书。</p>
                    </div>
                </li>
            </ol>

            <div class="cmd-strip" aria-label="手动体检的后端链路">
                <span>POST /api/reports</span><i>→</i><span>check.mjs --only</span><i>→</i><span>runs/run-*.json</span>
            </div>
        </div>

        <footer class="p-foot"><span>全部在本机完成 · 代码不出本机</span><span>05 / 10</span></footer>
    </div>

    <!-- 06 右：路线 A 报告样张 -->
    <div v-else-if="page === 5" class="page__inner">
        <header class="p-head"><span>路线 A · 手动化</span><span>你会拿到什么</span></header>

        <div class="p-body">
            <p class="p-kicker">WHAT YOU GET · 报告</p>
            <h2 class="p-title p-title--sm">翻到红的，<br />就知道该修哪。</h2>

            <figure class="polaroid">
                <img :src="reportImg" alt="体检报告红页样张：请求的地址可能是明文的，会被别人看到内容" />
                <figcaption><span>真实样张 · 报告内页</span><span>未通过 / 红页</span></figcaption>
            </figure>

            <div class="legend">
                <div><b class="dot dot--red"></b><span><strong>红</strong> 有问题，写清损失</span></div>
                <div><b class="dot dot--ochre"></b><span><strong>黄</strong> 判不了，不装通过</span></div>
                <div><b class="dot dot--green"></b><span><strong>绿</strong> 通过，不进书</span></div>
            </div>

            <p class="p-callout p-callout--tight">
                <i></i><b>黄页不提供「复制」。</b>判不了的东西，不该被当成能带走的结论。
            </p>
        </div>

        <footer class="p-foot"><span>每页六段：症状 / 后果 / 手动排查 / 诘问 / 判据 / 可信度</span><span>06 / 10</span></footer>
    </div>

    <!-- 07 左：路线 B，配置 + 诘作 -->
    <div v-else-if="page === 6" class="page__inner">
        <header class="p-head"><span>路线 B · 自动化</span><span>配置 → 诘作</span></header>

        <div class="p-body">
            <p class="p-kicker p-kicker--red">ROUTE B · 配置 → 诘作</p>
            <h2 class="p-title">让检查挂在<br />Agent 收工那一刻。</h2>

            <ol class="steps steps--tight">
                <li>
                    <i>01</i>
                    <div>
                        <b>去「配置」装 Agent</b>
                        <p>先装 CodeBuddy CLI，要 npm 与 Git。没有 Agent，就没有「收工」这个时刻。</p>
                    </div>
                </li>
                <li>
                    <i>02</i>
                    <div>
                        <b>装 Stop Hook</b>
                        <p>入口写进项目 <code>.codebuddy/settings.json</code>。先看 diff 再确认，原有 hooks 一条不动。</p>
                    </div>
                </li>
                <li>
                    <i>03</i>
                    <div>
                        <b>去「诘作」派活</b>
                        <p>选项目、写下任务。Agent 只在那个目录里动手，每一步有账目。</p>
                    </div>
                </li>
                <li>
                    <i>04</i>
                    <div>
                        <b>收工自动体检</b>
                        <p>退出即触发 Hook：红项带着证据回到对话，这一轮不算完。</p>
                    </div>
                </li>
            </ol>

            <p class="p-footnote p-footnote--accent">它不替 Agent 改代码；它只让「没过」这件事藏不住。</p>
        </div>

        <footer class="p-foot"><span>自动范围 = 已启用判据 ∩ Hook 勾选</span><span>07 / 10</span></footer>
    </div>

    <!-- 08 右：一次收工的证据链 -->
    <div v-else-if="page === 7" class="page__inner">
        <header class="p-head"><span>路线 B · 自动化</span><span>一次收工的证据链</span></header>

        <div class="p-body">
            <p class="p-kicker">ONE FINISH · ONE CHECK</p>
            <h2 class="p-title p-title--sm">它说做完了。<br />退出码说：再等等。</h2>

            <div class="timeline">
                <div class="tl">
                    <span class="tl__dot"></span>
                    <div><b>你写下任务</b>
                        <p>在「诘作」选项目、写清要做什么。</p>
                    </div>
                </div>
                <div class="tl">
                    <span class="tl__dot"></span>
                    <div><b>Agent 动手</b>
                        <p>本机 CodeBuddy CLI 只在那个目录里工作。</p>
                    </div>
                </div>
                <div class="tl">
                    <span class="tl__dot tl__dot--ochre"></span>
                    <div><b>收工 → Stop Hook 触发</b>
                        <p><code>grill-stop.mjs</code> 读取「启用判据 ∩ Hook 勾选」，只跑交集。</p>
                    </div>
                </div>
                <div class="tl tl--red">
                    <span class="tl__dot tl__dot--red"></span>
                    <div><b>红项带证据回去</b>
                        <p>不写总结，只把检查结果交回对话。修完重跑，才算收工。</p>
                    </div>
                </div>
            </div>

            <p class="p-callout p-callout--tight p-callout--push">
                <i></i><b>「已修复」不算证据。</b>重跑之后红转绿，才算这一轮真的收工。
            </p>

            <div class="terminal" aria-label="收工检查输出示意">
                <div class="terminal__bar"><i></i><i></i><i></i><span>grill-stop · 收工检查</span></div>
                <pre><span class="t-mut">$ node grill-stop.mjs --data-dir … --book …</span>
<span class="t-ink">收工检查 · 共查 10 条</span>
<span class="t-red">1 红</span>  ·  <span class="t-ochre">2 黄</span>  ·  <span class="t-green">7 绿</span>
<span class="t-mut">→ 红项证据已交回 Agent，本轮不通过</span></pre>
            </div>
        </div>

        <footer class="p-foot"><span>钩在 .codebuddy/settings.json 的 hooks.Stop</span><span>08 / 10</span></footer>
    </div>
    <!-- 09 左：同一套判据，两种跑法 -->
    <div v-else-if="page === 8" class="page__inner">
        <header class="p-head"><span>质疑之书</span><span>两条路的共同脊柱</span></header>

        <div class="p-body">
            <p class="p-kicker">THE SPINE · 串联两条路</p>
            <h2 class="p-title">同一套判据，<br />两种跑法。</h2>

            <table class="compare">
                <thead>
                    <tr>
                        <th></th>
                        <th>手动 · 体检</th>
                        <th>自动 · 诘作</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <th>何时跑</th>
                        <td>你想查的时候</td>
                        <td>Agent 每次收工</td>
                    </tr>
                    <tr>
                        <th>查哪些</th>
                        <td>已启用判据</td>
                        <td>已启用 ∩ Hook 勾选</td>
                    </tr>
                    <tr>
                        <th>结果去哪</th>
                        <td>排成一本报告</td>
                        <td>红项证据回给 Agent</td>
                    </tr>
                </tbody>
            </table>

            <div class="formula">
                <p class="formula__eq">
                    <span>自动检查范围</span><b>已启用判据</b><i>∩</i><b>Hook 勾选</b>
                </p>
                <p class="formula__note">
                    空交集 → 不自动触发、不拦截。判据关掉只是不再使用，不删任何数据。
                </p>
            </div>

            <blockquote class="p-quote p-quote--sm">“不承诺安全，只承诺知情。”</blockquote>
        </div>

        <footer class="p-foot"><span>质疑之书 · 封面 / 判据 / 依赖 / HOOK / 个性化</span><span>09 / 10</span></footer>
    </div>

    <!-- 10 右：现在选一条路 -->
    <div v-else-if="page === 9" class="page__inner">
        <header class="p-head"><span>现在，选一条路</span><span>开始使用</span></header>

        <div class="p-body p-body--final">
            <p class="p-kicker">START HERE · 从这里开始</p>
            <h2 class="p-title">先选一条路，<br />现在就能开始。</h2>

            <div class="final-list">
                <div class="final-card">
                    <div class="final-card__head">
                        <span class="badge">A</span>
                        <div><b>手动 · 先查一次</b><small>下载桌面版 → 选文件夹 → 体检</small></div>
                    </div>
                    <a class="btn btn--ink btn--sm" :href="release.url" target="_blank" rel="noopener">
                        <span>下载桌面版</span>
                        <small>v{{ release.version }} · Windows ↓</small>
                    </a>
                </div>

                <div class="final-card final-card--red">
                    <div class="final-card__head">
                        <span class="badge badge--red">B</span>
                        <div><b>自动 · 让检查常在</b><small>配置 Agent 与 Hook → 诘作</small></div>
                    </div>
                    <button class="btn btn--red btn--sm" type="button" data-goto="3">
                        <span>看路线 B 怎么走</span>
                        <small>回到 04 页 ↑</small>
                    </button>
                </div>
            </div>

            <p class="p-choose">
                <b>怎么选？</b>只想赶紧查一次 → 走 A；想让每次收工都被拦一下 → 走 B。
            </p>
            <p class="p-meta">Windows 10 / 11 · 本机检查 · 代码不出本机</p>
            <p class="p-footnote p-footnote--center">网页版只能试读；真实体检与 Agent，都在桌面版里。</p>
        </div>

        <footer class="p-foot"><span>诘问 GrillAI · 先知情，再上线</span><span>10 / 10</span></footer>
    </div>
</template>
