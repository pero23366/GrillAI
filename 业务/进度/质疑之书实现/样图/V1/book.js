/* =========================================================
   质疑之书 · 静态样张 V1
   全部数据均为演示数据，只在内存里改，不写任何文件。
   ========================================================= */
(function () {
  'use strict';

  /* ---------- 常量与图标 ---------- */

  const CHAPTERS = [
    { key: 'cover', no: '01', label: '封面', icon: 'cover' },
    { key: 'criteria', no: '02', label: '判据', icon: 'criteria' },
    { key: 'deps', no: '03', label: '依赖', icon: 'deps' },
    { key: 'hook', no: '04', label: 'HOOK', icon: 'hook' },
    { key: 'mine', no: '05', label: '个性化', icon: 'mine' },
  ];

  const ICONS = {
    cover: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><path d="M9 4.2C7.4 3.1 5 2.8 2.5 3.4v10.2c2.5-.6 4.9-.3 6.5.8 1.6-1.1 4-1.4 6.5-.8V3.4C13 2.8 10.6 3.1 9 4.2Z"/><path d="M9 4.2v10.2"/></svg>',
    criteria: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><path d="M9 2l7 7-7 7-7-7 7-7Z"/><path d="M9 6l3 3-3 3-3-3 3-3Z"/></svg>',
    deps: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><path d="M3 6.2 9 3l6 3.2v5.6L9 15l-6-3.2V6.2Z"/><path d="M3 6.2 9 9.4l6-3.2M9 9.4V15"/></svg>',
    hook: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2.5h5"/><path d="M12.5 2.5v8a3.75 3.75 0 1 1-7.5 0"/></svg>',
    mine: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><path d="M5 2.5h8v13l-4-3-4 3v-13Z"/></svg>',
  };

  const CURL_SVG = '<svg class="curl" viewBox="0 0 46 14" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><path d="M45 7H22"/><path d="M22 7c-3-5-9-6-13-4-3 1.5-4 5-2 7 2 2 6 1 6-2 0-2-2-3-4-3"/><circle cx="3.5" cy="7" r="1.1" fill="currentColor" stroke="none"/></svg>';
  const CURL_L = CURL_SVG;
  const CURL_R = CURL_SVG.replace('class="curl"', 'class="curl is-r"');

  const TIER_LABEL = { strong: '一档 · 不可挽回', medium: '二档 · 能补但代价大', weak: '三档 · 改一下就好' };
  const TIER_SHORT = { strong: '一档', medium: '二档', weak: '三档' };
  const FILTERS = [
    { key: 'all', label: '全部' },
    { key: 'strong', label: '一档' },
    { key: 'medium', label: '二档' },
    { key: 'weak', label: '三档' },
  ];

  /* ---------- 十页判据（文案取自 数据/book/tier1.json，状态为演示数据） ---------- */

  const BOOK = [
    {
      id: 'sec-hardcoded-key', no: '01', mark: '钥', title: '密钥写死在代码里', strength: 'strong',
      tools: [], requires: '',
      symptom: '我好像把密钥直接写在代码里了。',
      why: '代码一旦被分享、提交或截图，拿到它的人就能用你的密钥花你的钱，账单寄给你。删掉代码也没用——已经发出去的东西收不回来。',
      manual: '在编辑器里按 Ctrl+F 搜 sk-（DeepSeek 和 OpenAI 的密钥都这样开头），再搜 AKIA。搜到的是一长串字母数字，那就是密钥。',
      challenge: '问 AI：这条密钥是从环境变量读的，还是直接写在这一行？让它把那一行原文贴给你看，不要总结。',
      trust: 'DeepSeek、阿里云、AWS 的控制台都在显眼位置写着同一句：密钥不要写进代码。这不是安全建议，是它们的封禁规则。',
      last: '红 · 命中 1 处 · src/config.ts:12', lastTone: 'red',
      verdictMeta: 'regex · no-match',
      verdict: [
        ['type', 'regex'],
        ['scope', 'src/**/*.{ts,tsx,js,jsx,vue}'],
        ['spec', 'sk-[A-Za-z0-9]{16,} | AKIA[0-9A-Z]{16} | -----BEGIN [A-Z ]*PRIVATE KEY-----'],
        ['passOn', 'no-match'],
      ],
    },
    {
      id: 'sec-npm-audit', no: '02', mark: '漏', title: '依赖里的已知漏洞', strength: 'strong',
      tools: ['npm'], requires: 'package.json',
      symptom: '依赖里会不会藏着别人已经发现的漏洞？',
      why: '别人能在你的网站上执行任意代码——意思是，他能拿走你的数据库。而你的项目此刻看起来一切正常。',
      manual: '这页没法靠眼睛查：漏洞藏在依赖包的代码里，你打开 node_modules 只会看到几十万行别人的代码。这正是它必须交给工具的原因。',
      challenge: '问 AI：这个项目的依赖里有已知漏洞吗？让它把 npm audit 的原始输出贴出来，不要总结。',
      trust: 'npm 官方自带的安全检查，背后是几百万个项目共用的漏洞库。不是我判断的，是 npm 自己报的。',
      last: '红 · 2 个 high 漏洞', lastTone: 'red',
      verdictMeta: 'command · exit-0',
      verdict: [
        ['type', 'command'],
        ['spec', 'npm audit --json --audit-level=high'],
        ['requires', 'package.json'],
        ['passOn', 'exit-0'],
        ['judge', '超时或网络错误 → 判黄，不当结论'],
      ],
    },
    {
      id: 'sec-env-committed', no: '03', mark: '史', title: '.env 进了 git 历史', strength: 'strong',
      tools: ['git'], requires: '.git',
      symptom: '.env 可能已经被提交到 git 里了。',
      why: '一旦提交，它就永远留在 git 历史里了。后面删掉、加进 .gitignore 都不算数——第一次推送的那一刻，它已经到了别人能拉取的地方。',
      manual: '打开你项目所在的文件夹，看有没有一个叫 .env 的文件。如果有，去 GitHub 上打开这个仓库，看文件列表里还能不能找到它。能看见，就是已经提交上去了。',
      challenge: '问 AI：.env 这个文件是不是被 git 跟踪了？让它执行 git ls-files .env 并把输出贴给你，不要只说“已经加到 gitignore 了”。',
      trust: 'git 自己的记录。这不是谁的建议，是 git 会如实告诉你这个文件有没有被它跟踪。',
      last: '绿 · .env 未被跟踪', lastTone: 'green',
      verdictMeta: 'command · exit-nonzero',
      verdict: [
        ['type', 'command'],
        ['spec', 'git ls-files --error-unmatch .env'],
        ['requires', '.git'],
        ['passOn', 'exit-nonzero'],
      ],
    },
    {
      id: 'sec-eval-usage', no: '04', mark: '评', title: 'eval 把字符串当代码跑', strength: 'strong',
      tools: [], requires: '',
      symptom: '代码里如果有 eval，它会把任何字符串当代码跑。',
      why: 'eval 会把一段文字当成代码执行。只要这段文字有机会被别人塞进来，你的网站就会替他们执行。',
      manual: '在项目里按 Ctrl+F 搜 eval(。搜到的话，看括号里那个东西从哪来——如果它可能包含用户输入的内容，这处就危险。',
      challenge: '问 AI：项目里哪里用了 eval 或 new Function？让它把那些行贴出来，并说明为什么不能用别的方式写。',
      trust: 'MDN（浏览器技术的官方文档）对 eval 的第一句说明就是：它会执行任意传入的字符串，存在安全风险。',
      last: '绿 · 未发现 eval', lastTone: 'green',
      verdictMeta: 'regex · no-match',
      verdict: [
        ['type', 'regex'],
        ['scope', 'src/**/*.{ts,tsx,js,jsx,vue}'],
        ['spec', '\\b(eval|new\\s+Function)\\s*\\('],
        ['passOn', 'no-match'],
      ],
    },
    {
      id: 'sec-token-in-webstorage', no: '05', mark: '凭', title: '登录凭证落在浏览器存储', strength: 'medium',
      tools: [], requires: '',
      symptom: '登录凭证可能被存在 localStorage 或 sessionStorage 里。',
      why: '页面上任何一段脚本都能读到它。别人只要插进一小段代码，就能拿走你的登录状态，而且在你登出之前一直有效。',
      manual: '打开你的网页，按 F12，点 Application（应用），左边找 Local Storage，点开你网站的地址。看里面有没有一串很长的、像登录凭证的东西。',
      challenge: '问 AI：我用 localStorage 或 sessionStorage 存了哪些东西？让它在代码里找出所有 setItem 调用，把每个 key 名字列出来，不要只说“已经用了加密”。',
      trust: 'OWASP（全球最大的 Web 安全组织）的标准建议：登录凭证不要放在 localStorage。浏览器厂商的说法一致。',
      last: '绿 · 未发现凭证写入', lastTone: 'green',
      verdictMeta: 'regex · no-match',
      verdict: [
        ['type', 'regex'],
        ['scope', 'src/**/*.{ts,tsx,js,jsx,vue}'],
        ['spec', '\\.setItem\\([^)]*(token|jwt|secret|passw|auth|credential)'],
        ['flags', 'i'],
        ['passOn', 'no-match'],
      ],
    },
    {
      id: 'sec-plain-http', no: '06', mark: '明', title: '明文 http 请求', strength: 'medium',
      tools: [], requires: '',
      symptom: '请求地址是 http:// 开头的，会不会被人看见？',
      why: '用 http 传的内容，路上经过的每一站都能看、也能改。同一个 WiFi 下的人就能看到你传了什么，还能换掉再送过去。',
      manual: '打开你的网页，按 F12 看 Console。如果出现红色的 Mixed Content 警告，说明页面里有 http 请求被浏览器挡下来了。',
      challenge: '问 AI：我在前端代码里写了哪些 http:// 开头的请求？让它把所有请求的 URL 列出来，不要只说“已经改成 https”。',
      trust: '浏览器自己的规则：https 页面里的 http 请求会被直接拦掉，这个机制叫混合内容拦截。Chrome、Edge、Safari 都这么做。',
      last: '红 · 2 处 · src/legacy/api.ts:8', lastTone: 'red',
      verdictMeta: 'regex · no-match',
      verdict: [
        ['type', 'regex'],
        ['scope', 'src/**/*.{ts,tsx,js,jsx,vue,json}'],
        ['spec', 'http://(?!localhost|127\\.0\\.0\\.1|0\\.0\\.0\\.0|www\\.w3\\.org|schemas\\.)[A-Za-z0-9]'],
        ['passOn', 'no-match'],
      ],
    },
    {
      id: 'sec-console-sensitive', no: '07', mark: '印', title: '控制台打印敏感信息', strength: 'medium',
      tools: [], requires: '',
      symptom: '控制台里可能打印了不该打印的东西。',
      why: '控制台里的东西，任何能打开这个网页的人都看得到。你以为只在本地，其实所有访客都能看到。',
      manual: '打开你的网页，按 F12，点 Console。看有没有打印出一串字母数字。有的话，那就是你的密钥或登录凭证，此刻正躺在屏幕上。',
      challenge: '问 AI：线上代码里还有 console 打印敏感信息吗？让它把所有打印 token 或密码的地方列出来，不要只说“开发时方便调试”。',
      trust: '这条没有官方标准。判断依据很朴素：控制台里的东西，任何能打开这个网页的人都看得到。',
      last: '绿 · 未发现敏感打印', lastTone: 'green',
      verdictMeta: 'regex · no-match',
      verdict: [
        ['type', 'regex'],
        ['scope', 'src/**/*.{ts,tsx,js,jsx,vue}'],
        ['spec', 'console\\.(log|info|debug|warn)\\([^)]*(token|password|passwd|secret|session|credential)'],
        ['flags', 'i'],
        ['passOn', 'no-match'],
      ],
    },
    {
      id: 'sec-vite-env-leak', no: '08', mark: '包', title: 'VITE_ 变量打包进网页', strength: 'medium',
      tools: [], requires: '',
      symptom: '我放在 .env 里的 VITE_ 变量，可能被打包进网页了。',
      why: 'VITE_ 开头的变量会被原样打进前端文件。任何访问你网站的人，打开开发者工具就能读到——它保证的只是“源码里看不见”，不是“拿不到”。',
      manual: '打开 .env 文件，看每个变量名是不是 VITE_ 开头。是的话，它就会出现在网页里。再打开网页按 F12 点 Sources，搜那个变量名，值就在里面。',
      challenge: '问 AI：这个 .env 文件里，哪些变量名是 VITE_ 开头的？VITE_ 开头的变量会被打进浏览器代码里，你确定这些不是密钥吗？',
      trust: 'Vite 官方文档写得很明确：只有 VITE_ 开头的变量会被打包进前端代码。这是它的设计，不是 bug。',
      last: '绿 · .env 里没有敏感 VITE_ 变量', lastTone: 'green',
      verdictMeta: 'regex · no-match',
      verdict: [
        ['type', 'regex'],
        ['scope', '.env*'],
        ['spec', '^\\s*VITE_[A-Z0-9_]*(SECRET|TOKEN|PASSWORD|PRIVATE)'],
        ['flags', 'im'],
        ['passOn', 'no-match'],
      ],
    },
    {
      id: 'sec-v-html-raw', no: '09', mark: '染', title: 'v-html 渲染不可信内容', strength: 'weak',
      tools: [], requires: '',
      symptom: '页面上显示的 HTML，可能是别人塞进来的。',
      why: '别人在你页面上输入一段代码，你的网站会照着执行。它能偷走登录状态，或者替用户点下“确认转账”。',
      manual: '在 .vue 文件里按 Ctrl+F 搜 v-html。每搜到一处，看它等号后面那个变量最后是从哪来的——如果来自用户输入（评论、昵称、搜索词），这处就危险。',
      challenge: '问 AI：这个 v-html 的数据是从哪来的？是用户输入的吗？让它把赋值的那一行贴出来，不要只说“已经做了转义”。',
      trust: 'Vue 官方文档对这一条的原话是：只在可信内容上用 v-html，绝不要用在用户提供的内容上。',
      last: '红 · 1 处 · src/views/Note.vue:21', lastTone: 'red',
      verdictMeta: 'regex · no-match',
      verdict: [
        ['type', 'regex'],
        ['scope', 'src/**/*.vue'],
        ['spec', 'v-html\\s*='],
        ['passOn', 'no-match'],
      ],
    },
    {
      id: 'sec-frontend-permission', no: '10', mark: '权', title: '权限判断只写在前端', strength: 'weak',
      tools: [], requires: '',
      symptom: '权限判断可能只写在了页面上，后端可能没管。',
      why: '前端的判断只决定“屏幕上显不显示”，不决定“服务器给不给”。把按钮藏起来，别人绕过界面直接要数据，照样能拿到。',
      manual: '在项目里搜 isAdmin 或 role，看这些判断是不是只写在页面里。再去后端的接口代码里找同一个接口，看它有没有再判断一次。',
      challenge: '问 AI：我在前端做了 role 判断，那后端接口有没有也校验一遍？让它把后端对应的那个接口代码贴出来，不要只回答“有做校验”。',
      trust: '这条没有官方标准，是通用实践：前端代码跑在用户电脑上，所以前端做的任何判断都能被绕过。',
      last: '红 · 3 处 · src/views/Admin.vue:22', lastTone: 'red',
      verdictMeta: 'regex · no-match',
      verdict: [
        ['type', 'regex'],
        ['scope', 'src/**/*.{ts,tsx,js,jsx,vue}'],
        ['spec', "(role\\s*===?\\s*['\"]admin|isAdmin|permissions?\\.includes)"],
        ['flags', 'i'],
        ['passOn', 'no-match'],
      ],
    },
  ];

  /* ---------- 工具（演示状态） ---------- */

  const TOOLS = {
    node: {
      label: 'Node.js', mark: 'N', builtin: true, status: 'ok', version: 'v24.22.0',
      check: 'node -v', command: '',
      note: '随软件自带，不用装。',
    },
    git: {
      label: 'Git', mark: 'G', builtin: false, status: 'ok', version: '2.47.1',
      check: 'git --version',
      command: 'winget install --id Git.Git -e --accept-source-agreements --accept-package-agreements',
      note: 'Windows 上 CodeBuddy 的 hook 由 Git Bash 执行，没有 git，收工自动检查根本跑不起来。',
    },
    npm: {
      label: 'npm', mark: 'n', builtin: false, status: 'missing', version: '',
      check: 'npm -v',
      command: 'winget install --id OpenJS.NodeJS.22 -e --accept-source-agreements --accept-package-agreements',
      note: 'npm 随 Node 一起装；这条是把 Node 重装一遍，用来修“有 node 没 npm”。',
    },
  };
  const TOOL_ORDER = ['node', 'git', 'npm'];

  /* ---------- 演示状态 ---------- */

  const state = {
    chapter: 'cover',
    pageId: 'sec-hardcoded-key',
    tierFilter: 'all',
    keyword: '',
    // 判据启用：8 条（两条三档默认关闭）
    enabled: new Set([
      'sec-hardcoded-key', 'sec-npm-audit', 'sec-env-committed', 'sec-eval-usage',
      'sec-token-in-webstorage', 'sec-plain-http', 'sec-console-sensitive', 'sec-vite-env-leak',
    ]),
    // Hook 启用：5 条（强档 4 条 + VITE 泄漏；明文 http 只体检不自动拦）
    hook: new Set([
      'sec-hardcoded-key', 'sec-npm-audit', 'sec-env-committed', 'sec-eval-usage', 'sec-vite-env-leak',
    ]),
    hookSaved: new Set([
      'sec-hardcoded-key', 'sec-npm-audit', 'sec-env-committed', 'sec-eval-usage', 'sec-vite-env-leak',
    ]),
    reminders: [
      {
        id: 'r1', from: 'sec-plain-http', on: true,
        title: 'http:// 的地址总忘了改',
        body: '复制来的示例地址最容易带 http://。收工前自己搜一遍，别让 AI 用一句“已经改成 https”带过。',
      },
      {
        id: 'r2', from: 'sec-vite-env-leak', on: true,
        title: 'VITE_ 不是保险箱',
        body: '凡是 VITE_ 开头的变量都会进浏览器。别往里面放密钥，只放本来就不是秘密的值。',
      },
      {
        id: 'r3', from: 'sec-env-committed', on: true,
        title: '先看 .env 在不在 git 里',
        body: '新建项目第一次 commit 之前，自己跑一次 git ls-files .env。提交过一次，就永远留在历史里了。',
      },
    ],
    reminderId: 'r1',
  };

  /* ---------- 小工具 ---------- */

  const $ = (sel, root) => (root || document).querySelector(sel);

  const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ESC_MAP[ch]);
  }

  function byId(id) { return BOOK.find((p) => p.id === id) || null; }
  function enabledPages() { return BOOK.filter((p) => state.enabled.has(p.id)); }
  function hookPages() { return BOOK.filter((p) => state.enabled.has(p.id) && state.hook.has(p.id)); }

  function needOf(toolId) {
    if (toolId === 'node') return enabledPages().length;
    return enabledPages().filter((p) => (p.tools || []).includes(toolId)).length;
  }
  function neededTools() { return TOOL_ORDER.filter((id) => needOf(id) > 0); }
  function missingNeededTools() { return neededTools().filter((id) => TOOLS[id].status !== 'ok'); }
  function missingToolsFor(page) { return (page.tools || []).filter((id) => TOOLS[id].status !== 'ok'); }

  function toolWhy(id) {
    if (id === 'node') return `全部 ${enabledPages().length} 条启用的判据都由它执行，随软件自带。`;
    if (id === 'git') return `${needOf('git')} 条启用的判据查 .env 是否被提交；hook 也由 Git Bash 执行。`;
    if (id === 'npm') return `${needOf('npm')} 条启用的判据查依赖里有没有已知漏洞。`;
    return '';
  }

  function setsEqual(a, b) {
    if (a.size !== b.size) return false;
    for (const v of a) if (!b.has(v)) return false;
    return true;
  }

  function visiblePages() {
    const kw = state.keyword.trim().toLowerCase();
    return BOOK.filter((p) => {
      if (state.tierFilter !== 'all' && p.strength !== state.tierFilter) return false;
      if (!kw) return true;
      return `${p.title} ${p.symptom} ${p.id} ${p.mark} ${TIER_LABEL[p.strength]}`.toLowerCase().includes(kw);
    });
  }

  /* ---------- 公共片断 ---------- */

  function head(right) {
    return `<header class="page-head"><span class="ph-l"><span>诘问</span><i class="ph-sep"></i><span>质疑之书</span></span><span class="ph-r">${esc(right)}</span></header>`;
  }

  function foot(left, right) {
    return `<footer class="page-foot"><span>${esc(left)}</span><span>${esc(right)}</span></footer>`;
  }

  function seal(ch) {
    return `<div class="seal" aria-hidden="true"><span>${esc(ch)}</span></div>`;
  }

  function chHero(eyebrow, title, lead) {
    return `<div class="ch-hero">
      <p class="eyebrow">${esc(eyebrow)}</p>
      <div class="ch-title-row">${CURL_L}<h2 class="pg-title">${esc(title)}</h2>${CURL_R}</div>
      <p class="pg-lead">${esc(lead)}</p>
    </div>`;
  }

  function railGlyphs() {
    const shapes = [
      '<svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width=".9"><path d="M5 1l4 4-4 4-4-4 4-4Z"/></svg>',
      '<svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width=".9"><path d="M1 5h8M5 1v8"/></svg>',
      '<svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width=".9"><circle cx="5" cy="5" r="3.6"/></svg>',
      '<svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width=".9"><path d="M5 1.5 9 8.5H1L5 1.5Z"/></svg>',
      '<svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width=".9"><path d="M1 3.2h8M1 6.8h8M5 1v8"/></svg>',
      '<svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width=".9"><path d="M1.5 5a3.5 3.5 0 0 1 7 0M1.5 5a3.5 3.5 0 0 0 7 0"/></svg>',
      '<svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width=".9"><path d="M2 2l6 6M8 2l-6 6"/></svg>',
    ];
    return `<div class="rail" aria-hidden="true">${shapes.map((s) => `<span class="glyph">${s}</span>`).join('')}</div>`;
  }

  function railMarks(selectedId) {
    return `<div class="rail" role="navigation" aria-label="判据索引">${BOOK.map((p) =>
      `<button type="button" class="${p.id === selectedId ? 'is-sel' : ''}" data-page="${p.id}" title="${esc(p.no + ' ' + p.title)}">${p.mark}</button>`
    ).join('')}</div>`;
  }

  /* =========================================================
     01 / 封面
     ========================================================= */

  function coverLeft() {
    const en = enabledPages().length;
    const hookN = hookPages().length;
    const needN = neededTools().length;
    const toc = [
      ['cover', '01', '封面', '翻开'],
      ['criteria', '02', '判据', `${en} / 10`],
      ['deps', '03', '依赖', `${needN} 样`],
      ['hook', '04', 'HOOK', `${hookN} 条`],
      ['mine', '05', '个性化', `${state.reminders.length} 条`],
    ];
    return `
      ${head('封面 · 环衬')}
      <div class="page-scroll cover-scroll">
        <div class="cover-inner">
          <p class="cv-kicker">GRILLAI —— THE BOOK OF QUESTIONS</p>
          <h1 class="cv-title">质疑之书</h1>
          <div class="cv-seal" aria-hidden="true">诘</div>
          <div class="cv-rule"></div>
          <p class="cv-lead">vibe coding 之后，别人递给你一份清单，<br />我们递给你一本质疑之书。</p>
          <p class="cv-toc-label">五章</p>
          <ol class="cv-toc">
            ${toc.map(([key, no, label, sub]) => `<li><button type="button" class="${key === 'cover' ? 'is-on' : ''}" data-chapter="${key}"><span class="n">${no}</span><span class="t">${label}</span><span class="s">${sub}</span></button></li>`).join('')}
          </ol>
          <div class="cv-foot">
            <p class="cv-quote">“不承诺安全，只承诺知情。”</p>
            <button type="button" class="btn-paper" data-chapter="criteria">翻开这本书 <span aria-hidden="true">→</span></button>
          </div>
        </div>
      </div>
      ${foot('01 / 05', 'GRILLAI · 样张 V1')}
    `;
  }

  function coverRight() {
    const en = enabledPages().length;
    const hookN = hookPages().length;
    const rows = [
      ['on', '开', 'on', '开', 'yes', '查', 'yes', '查', '两层都生效'],
      ['on', '开', 'off', '关', 'yes', '查', 'no', '不查', '只体检，不自动'],
      ['off', '关', 'any', '任意', 'no', '不查', 'no', '不查', '连体检也不用'],
    ];
    return `
      ${head('读法 · 两层开关')}
      <div class="page-scroll">
        <div class="r-top">
          <div>
            <p class="eyebrow">BEFORE YOU OPEN · 读法</p>
            <h2 class="r-title">怎么读这本书</h2>
          </div>
          ${seal('读')}
        </div>
        <p class="r-lead">十条判据，每页六段：前三段给人，后两段给机器。两层开关彼此独立——关掉 Hook 只停自动拦截，关掉判据才连手动体检一起停。</p>
        <div class="matrix" role="table" aria-label="两层开关的配合">
          <div class="mx-row mx-head" role="row"><span>判据</span><span>Hook</span><span>手动体检</span><span>收工自动</span><span>结果</span></div>
          ${rows.map((r) => `<div class="mx-row" role="row">
            <span class="mx-cell"><i class="mx-ic ${r[0]}"></i>${r[1]}</span>
            <span class="mx-cell"><i class="mx-ic ${r[2]}"></i>${r[3]}</span>
            <span class="${r[4] === 'yes' ? 'mx-yes' : 'mx-not'}">${r[5]}</span>
            <span class="${r[6] === 'yes' ? 'mx-yes' : 'mx-not'}">${r[7]}</span>
            <span class="mx-why">${r[8]}</span>
          </div>`).join('')}
        </div>
        <div class="stat-row">
          <div><b>10</b><span>页书页</span></div>
          <div><b>${en}</b><span>条启用的判据</span></div>
          <div><b>${hookN}</b><span>条自动拦截</span></div>
        </div>
        <div class="cta-row">
          <button type="button" class="btn-ink" data-chapter="criteria">翻开判据 <span aria-hidden="true">→</span></button>
          <button type="button" class="link-btn" data-chapter="deps">先看依赖命令</button>
          <button type="button" class="link-btn" data-chapter="hook">看 Hook 名单</button>
        </div>
        <p class="footnote">关掉任何一条都不会删除数据，只是不再使用它。Hook 层的开关不会改写判据层。</p>
      </div>
      ${railGlyphs()}
      ${foot('两侧书签可翻页', '01 / 05')}
    `;
  }

  /* =========================================================
     02 / 判据
     ========================================================= */

  function gridHtml(list) {
    return list.map((p) => {
      const en = state.enabled.has(p.id);
      const hk = state.hook.has(p.id);
      const sel = state.pageId === p.id;
      return `<button type="button" class="crit-item ${sel ? 'is-sel' : ''} ${en ? '' : 'is-off'} ${en && hk ? 'has-hook' : ''}" data-page="${p.id}" aria-pressed="${sel}" title="${esc(p.symptom)}">
        <span class="diamond" aria-hidden="true"><span class="dia-in">${p.mark}</span></span>
        <span class="ci-txt">
          <span class="ci-top"><b class="ci-no">${p.no}</b><span class="ci-tier">${TIER_SHORT[p.strength]}</span></span>
          <span class="ci-name">${esc(p.title)}</span>
        </span>
      </button>`;
    }).join('');
  }

  function criteriaLeft() {
    const visible = visiblePages();
    return `
      ${head('第 02 章 · 判据')}
      <div class="page-scroll">
        ${chHero('THE TEN PAGES · 目录', '选择判据', '按后果分三档。点一枚印章翻到右页；两层开关各管一层。')}
        <div class="crit-tools">
          <label class="search">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><circle cx="7" cy="7" r="4.4"/><path d="M10.3 10.3 14 14"/></svg>
            <input id="critSearch" type="search" placeholder="搜：密钥、http、eval…" value="${esc(state.keyword)}" spellcheck="false" autocomplete="off" aria-label="搜索判据" />
          </label>
          <div class="chips" role="group" aria-label="按后果筛选">
            ${FILTERS.map((f) => `<button type="button" class="chip ${state.tierFilter === f.key ? 'is-on' : ''}" data-filter="${f.key}" aria-pressed="${state.tierFilter === f.key}">${f.label}</button>`).join('')}
          </div>
        </div>
        <div class="crit-grid" id="critGrid">${gridHtml(visible)}</div>
        <div class="crit-empty" id="critEmpty" ${visible.length ? 'hidden' : ''}>没有符合条件的判据。<br />换个词，或点「全部」。</div>
        <div class="legend">
          <span><i class="lg-dia is-solid"></i>实心 = 自动也查</span>
          <span><i class="lg-dia"></i>空心 = 只体检</span>
          <span><i class="lg-dia is-dash"></i>虚线 = 判据已关</span>
        </div>
      </div>
      ${foot('02 / 05', '点印章 · 右页看全文')}
    `;
  }

  function criteriaRight() {
    const p = byId(state.pageId) || BOOK[0];
    const en = state.enabled.has(p.id);
    const hk = state.hook.has(p.id);
    const hookEff = en && hk;
    const missing = en ? missingToolsFor(p) : [];

    const depHtml = missing.map((tid) => {
      const t = TOOLS[tid];
      return `<div class="dep-need">
        <p class="dn-head">还缺 <b>${esc(t.label)}</b>，这条判据现在跑不了。先复制安装命令：</p>
        <code class="cmd">${esc(t.command)}</code>
        <div class="dn-acts">
          <button type="button" class="mini-btn" data-copy="${esc(t.command)}">复制安装命令</button>
          <button type="button" class="mini-link" data-chapter="deps">去依赖页看全部</button>
        </div>
      </div>`;
    }).join('');

    return `
      ${head(`书页 · ${p.no} / 10`)}
      <div class="page-scroll detail-scroll">
        <div class="r-top">
          <div class="detail-head">
            <p class="eyebrow">第 ${p.no} 页 · ${TIER_LABEL[p.strength]}</p>
            <h2 class="r-title detail-title">${esc(p.title)}</h2>
            <p class="detail-symptom"><span>症状</span>${esc(p.symptom)}</p>
          </div>
          ${seal(p.no)}
        </div>
        <p class="last-line"><i class="last-dot ${p.lastTone}"></i>上次体检（演示）· ${esc(p.last)}</p>

        <div class="switches">
          <div class="sw ${en ? 'is-on' : ''}">
            <div class="sw-row">
              <div class="sw-lab"><b>判据启用</b><span>手动体检是否用它</span></div>
              <div class="sw-ctrl">
                <button type="button" class="tog" role="switch" aria-checked="${en}" data-toggle="enabled" aria-label="判据启用"><span class="tog-knob"></span></button>
                <span class="sw-state">${en ? '开' : '关'}</span>
              </div>
            </div>
            <p class="sw-note">${en ? '开：手动体检会跑这一条。' : '关：手动体检也不再跑它；判据不删，只是不用。'}</p>
          </div>
          <div class="sw ${hookEff ? 'is-on' : ''} ${en ? '' : 'is-locked'}">
            <div class="sw-row">
              <div class="sw-lab"><b>Hook 启用</b><span>收工自动检查是否带上它</span></div>
              <div class="sw-ctrl">
                <button type="button" class="tog" role="switch" aria-checked="${hookEff}" data-toggle="hook" aria-label="Hook 启用" ${en ? '' : 'disabled'}><span class="tog-knob"></span></button>
                <span class="sw-state">${hookEff ? '开' : '关'}</span>
              </div>
            </div>
            <p class="sw-note">${!en ? '判据已关：Hook 这层的选择保留，但不会生效。' : hookEff ? '开：收工自动检查会带上它；手动体检也照常查。' : '关：只停自动拦截；手动体检照常查它。'}</p>
          </div>
        </div>
        ${depHtml}
        <div class="secs">
          <section class="sec sec-why"><h3>后果</h3><p>${esc(p.why)}</p></section>
          <section class="sec"><h3>手动排查</h3><p>${esc(p.manual)}</p></section>
          <section class="sec"><h3>诘问</h3><blockquote>${esc(p.challenge)}</blockquote></section>
          <section class="sec sec-machine">
            <div class="mh"><span>判据 · 机器的信道</span><span>${esc(p.verdictMeta)}</span></div>
            <div class="mlines">${p.verdict.map(([k, v]) => `<span class="mk">${esc(k)}</span><span class="mv">${esc(v)}</span>`).join('')}</div>
          </section>
          <section class="sec sec-trust"><h3>可信度</h3><p>${esc(p.trust)}</p></section>
        </div>
        <div class="detail-actions">
          <button type="button" class="link-btn accent" data-remind="${p.id}">＋ 存为我的提醒</button>
          <span class="detail-id">${p.id}${p.requires ? ' · requires ' + p.requires : ''}</span>
        </div>
      </div>
      ${railMarks(p.id)}
      ${foot(`${p.no} / 10`, '右页可滚动')}
    `;
  }

  /* =========================================================
     03 / 依赖
     ========================================================= */

  function depsLeft() {
    const en = enabledPages().length;
    const needed = neededTools();
    const missing = missingNeededTools();
    const rows = TOOL_ORDER.map((id) => {
      const t = TOOLS[id];
      const n = needOf(id);
      const neededHere = n > 0;
      const statusText = t.builtin ? '自带' : t.status === 'ok' ? '已安装' : '未安装';
      const statusCls = t.status === 'ok' ? 'ok' : 'missing';
      return `<div class="tool ${neededHere ? '' : 'is-idle'} is-${statusCls}">
        <span class="tool-mark" aria-hidden="true"><i>${t.mark}</i></span>
        <div class="tool-main">
          <div class="tool-top">
            <b class="tool-name">${t.label}</b>
            ${t.version ? `<span class="tool-ver">${t.version}</span>` : ''}
            <span class="tool-stat ${statusCls}">${statusText}</span>
          </div>
          <p class="tool-why">${esc(toolWhy(id))}</p>
          <p class="tool-need">${neededHere ? `当前 ${n} 条启用的判据需要它` : '当前没有启用的判据需要它'}</p>
        </div>
      </div>`;
    }).join('');

    return `
      ${head('第 03 章 · 依赖')}
      <div class="page-scroll">
        ${chHero('TOOLS · 拿什么去查', '依赖', '按此刻启用的判据算。关掉判据，这里跟着少；关掉 Hook 不会。')}
        <div class="dep-stats">
          <div><b>${en}</b><span>启用的判据</span></div>
          <div><b>${needed.length}</b><span>样工具</span></div>
          <div><b>${missing.length}</b><span>样还缺</span></div>
        </div>
        <div class="tool-list">${rows}</div>
        <p class="footnote">还没做一键下载：缺哪样，右页会贴出命令，复制去 PowerShell 跑。</p>
      </div>
      ${foot('03 / 05', '依赖随判据增减')}
    `;
  }

  function installCard(id) {
    const t = TOOLS[id];
    const n = needOf(id);
    return `<div class="install-card">
      <div class="ic-head">
        <div class="ic-title"><b>${esc(t.label)}</b><span class="ic-tag">未安装</span></div>
        <span class="ic-need">${n} 条启用的判据需要</span>
      </div>
      <div class="cmd-row">
        <code class="cmd">${esc(t.command)}</code>
        <button type="button" class="copy-btn" data-copy="${esc(t.command)}">复制</button>
      </div>
      <p class="ic-meta">装完在 PowerShell 输入 <code>${esc(t.check)}</code>，能看到版本号；再回来点「重新检测」。</p>
      <p class="ic-note">${esc(t.note)}</p>
    </div>`;
  }

  function depsRight() {
    const missing = missingNeededTools();
    const body = missing.length ? `
      <div class="r-top">
        <div>
          <p class="eyebrow">INSTALL · 还差 ${missing.length} 样</p>
          <h2 class="r-title">把缺的补上</h2>
        </div>
        ${seal('装')}
      </div>
      <p class="r-lead">只列「当前有启用的判据需要、而且还没装」的工具。复制命令，去 PowerShell 里跑。</p>
      ${missing.map(installCard).join('')}
      <div class="deps-result">
        <p class="deps-say">命令只装全局工具，不进你的项目，也不卸载任何东西。<b>一键下载</b>这一版还没做。</p>
        <button type="button" class="mini-btn" data-action="recheck">重新检测</button>
        <button type="button" class="mini-btn is-disabled" disabled title="这一版还没做，先复制上面的命令">一键下载 · 尚未上线</button>
      </div>
    ` : `
      <div class="r-top">
        <div>
          <p class="eyebrow">INSTALL · 没有缺的</p>
          <h2 class="r-title">不用装什么</h2>
        </div>
        ${seal('齐')}
      </div>
      <div class="empty-ok">
        <span class="ok-mark" aria-hidden="true"><i>齐</i></span>
        <p>当前启用的判据都齐活。</p>
      </div>
      <p class="r-lead" style="text-align:center">在左页重新启用需要 npm 或 Git 的判据，这里会立刻把安装命令补上。</p>
      <div class="deps-result" style="justify-content:center">
        <button type="button" class="mini-btn" data-action="recheck">重新检测</button>
        <button type="button" class="mini-btn is-disabled" disabled>一键下载 · 尚未上线</button>
      </div>
    `;
    return `
      ${head('安装命令 · 复制即用')}
      <div class="page-scroll">
        ${body}
        <div class="do-block">
          <h3 class="mini-h">这一步会动什么</h3>
          <dl class="do-list">
            <div><dt>命令</dt><dd>只跑上面缺的工具；装的是全局版本，不进你的项目。</dd></div>
            <div><dt>目录</dt><dd>全局安装目录（如 %APPDATA%\\npm），项目文件一个不动。</dd></div>
            <div><dt>回滚</dt><dd>用系统的方式自己卸；这一页不提供卸载。</dd></div>
          </dl>
        </div>
      </div>
      ${railGlyphs()}
      ${foot('03 · 右页', '缺什么补什么')}
    `;
  }

  /* =========================================================
     04 / HOOK
     ========================================================= */

  function hookLeft() {
    const enPages = enabledPages();
    const eff = hookPages();
    const dirty = !setsEqual(state.hook, state.hookSaved);
    const rows = enPages.map((p) => {
      const on = state.hook.has(p.id);
      return `<div class="hook-row ${on ? 'is-on' : ''}">
        <button type="button" class="htog" role="switch" aria-checked="${on}" data-hook="${p.id}" aria-label="收工自动检查：${esc(p.title)}"><span class="htog-knob"></span></button>
        <span class="hn-no">${p.no}</span>
        <span class="hn-t">${esc(p.title)}</span>
        <span class="hn-tag">${on ? '自动' : '只体检'}</span>
      </div>`;
    }).join('');
    const offPages = BOOK.filter((p) => !state.enabled.has(p.id));
    const offNote = offPages.length
      ? `<p class="hook-off-note" title="${esc(offPages.map((p) => p.title).join('、'))}">另有 ${offPages.length} 条判据已关，不在这张名单里。</p>`
      : '';

    return `
      ${head('第 04 章 · HOOK')}
      <div class="page-scroll">
        ${chHero('STOP HOOK · 收工那一刻', '收工自动查哪几条', '只决定收工时自动查不查；关掉只停自动拦截，判据还在。')}
        <div class="hook-stats">
          <div class="hs-item"><b>${enPages.length}</b><span>手动体检</span></div>
          <span class="hs-x" aria-hidden="true">·</span>
          <div class="hs-item"><b>${eff.length}</b><span>收工自动拦</span></div>
        </div>
        <div class="hook-list">${rows || '<p class="crit-empty">没有启用的判据。先去「判据」页打开几条。</p>'}</div>
        ${offNote}
        <div class="hook-confirm">
          <span class="hc-state ${dirty ? 'is-dirty' : ''}">${dirty ? '有改动未保存' : '已保存 · 随时可回来改'}</span>
          <button type="button" class="btn-ink sm" data-action="confirm-hook">确定</button>
        </div>
      </div>
      ${foot('04 / 05', '开关只动 Hook 层')}
    `;
  }

  function hookRight() {
    const enPages = enabledPages();
    const eff = hookPages();
    const onlyManual = enPages.filter((p) => !state.hook.has(p.id));
    const effList = eff.length
      ? eff.map((p) => `<li><span class="n">${p.no}</span><span class="t">${esc(p.title)}</span><span class="tg">${TIER_SHORT[p.strength]}</span></li>`).join('')
      : '<li class="eff-empty">自动拦截 0 条：Hook 还会跑，但什么都不会拦。</li>';

    return `
      ${head('两层怎么配合')}
      <div class="page-scroll">
        <div class="r-top">
          <div>
            <p class="eyebrow">HOW IT WORKS · 交集</p>
            <h2 class="r-title">Hook 读的是交集</h2>
          </div>
          ${seal('钩')}
        </div>
        <p class="r-lead">收工那一刻，Hook 只跑「判据启用」和「Hook 启用」都在的条目。关掉 Hook 不会删判据，手动体检照常查它。</p>
        <div class="formula">
          <div class="fm-row"><span class="fm-k">手动体检</span><span class="fm-eq">=</span><span class="fm-v">判据启用</span><span class="fm-c">${enPages.length} 条</span></div>
          <div class="fm-row"><span class="fm-k">收工自动</span><span class="fm-eq">=</span><span class="fm-v">判据启用 ∩ Hook 启用</span><span class="fm-c">${eff.length} 条</span></div>
        </div>
        <h3 class="mini-h" style="margin-top:16px">此刻会自动拦的 ${eff.length} 条</h3>
        <ol class="eff-list">${effList}</ol>
        <div class="only-manual">
          <h3 class="mini-h">只体检、不自动拦的 ${onlyManual.length} 条</h3>
          <p>${onlyManual.length ? onlyManual.map((p) => esc(p.title)).join('、') : '没有。所有启用的判据都在自动拦截名单里。'}</p>
        </div>
        <p class="footnote">确定之后随时可以回来改；下次收工检查读的就是这份名单。</p>
      </div>
      ${railGlyphs()}
      ${foot('04 · 右页', '手动体检 ⊇ 自动拦截')}
    `;
  }

  /* =========================================================
     05 / 个性化
     ========================================================= */

  function mineLeft() {
    const items = state.reminders.map((r, i) => `<li>
      <button type="button" class="mine-item ${r.id === state.reminderId ? 'is-sel' : ''}" data-reminder="${r.id}">
        <span class="mi-no">${String(i + 1).padStart(2, '0')}</span>
        <span class="mi-main"><b>${esc(r.title)}</b><span>${esc(r.body)}</span></span>
        <span class="mi-state ${r.on ? 'on' : ''}">${r.on ? '提醒中' : '已关'}</span>
      </button>
    </li>`).join('');

    return `
      ${head('第 05 章 · 个性化')}
      <div class="page-scroll">
        ${chHero('MY REMINDERS · 只给自己看', '我自己的提醒', '总是栽跟头的那几件事，记在这里。它只写给你看，不参与判据，也不进拦截 AI 的理由。')}
        <div class="mine-count">
          <span>${state.reminders.length} 条提醒</span>
          <span>${state.reminders.filter((r) => r.on).length} 条正在提醒</span>
        </div>
        <ul class="mine-list">${items || '<li class="crit-empty">还没有提醒。<br />在右页写一条，或在判据页点「＋ 存为我的提醒」。</li>'}</ul>
        <p class="footnote">在判据右页点「＋ 存为我的提醒」，会自动收进这里。</p>
      </div>
      ${foot('05 / 05', '个性化 · 只进人的信道')}
    `;
  }

  function mineRight() {
    const r = state.reminders.find((x) => x.id === state.reminderId) || null;
    const idx = r ? state.reminders.indexOf(r) + 1 : 0;
    const src = r && r.from ? byId(r.from) : null;

    const detail = r ? `
      <div class="r-top">
        <div>
          <p class="eyebrow">我的提醒 · ${String(idx).padStart(2, '0')}</p>
          <h2 class="r-title detail-title">${esc(r.title)}</h2>
        </div>
        ${seal('己')}
      </div>
      <p class="mine-body">${esc(r.body)}</p>
      <p class="mine-src">${src ? `来自书页 ${src.no} · ${esc(src.title)}` : '自己写的'}</p>
      <div class="mine-acts">
        <button type="button" class="mini-btn" data-rem-toggle="${r.id}">${r.on ? '先别提醒' : '重新提醒'}</button>
        ${src ? `<button type="button" class="mini-link" data-goto-page="${src.id}">去看原判据 →</button>` : ''}
        <button type="button" class="mini-link danger" data-rem-del="${r.id}">移除</button>
      </div>
    ` : `
      <div class="r-top">
        <div>
          <p class="eyebrow">我的提醒 · 空</p>
          <h2 class="r-title">还没有提醒</h2>
        </div>
        ${seal('己')}
      </div>
      <p class="r-lead">在下面写一条，或者在判据页把一条判据存成提醒。</p>
    `;

    return `
      ${head('提醒详情 · 只给人看')}
      <div class="page-scroll">
        ${detail}
        <div class="mine-new">
          <h3 class="mini-h">再写一条</h3>
          <label class="sr-only" for="remTitle">提醒标题</label>
          <input id="remTitle" type="text" maxlength="40" placeholder="比如：提交前先看 .env 在不在 git 里" autocomplete="off" spellcheck="false" />
          <label class="sr-only" for="remBody">提醒内容</label>
          <textarea id="remBody" rows="2" maxlength="140" placeholder="想对自己说什么？（可以留空）"></textarea>
          <button type="button" class="btn-ink sm" data-action="add-reminder">加进我的书</button>
        </div>
        <p class="footnote">个性化只落在人的信道（.grill/last.md）。按书里的准则，它不进 AI 的拦截理由，也不改变任何判据。</p>
      </div>
      ${railGlyphs()}
      ${foot('05 · 右页', '写给你自己')}
    `;
  }

  /* =========================================================
     渲染
     ========================================================= */

  function renderChapter() {
    switch (state.chapter) {
      case 'criteria': return { left: criteriaLeft(), right: criteriaRight() };
      case 'deps': return { left: depsLeft(), right: depsRight() };
      case 'hook': return { left: hookLeft(), right: hookRight() };
      case 'mine': return { left: mineLeft(), right: mineRight() };
      default: return { left: coverLeft(), right: coverRight() };
    }
  }

  const tabsEl = $('#tabs');

  function initTabs() {
    tabsEl.innerHTML = CHAPTERS.map((c) => `<button type="button" class="tab" role="tab" data-chapter="${c.key}" aria-selected="false" title="${c.label}">
      <span class="tab-ico" aria-hidden="true">${ICONS[c.icon]}</span>
      <span class="tab-label">${c.label}</span>
    </button>`).join('');
  }

  function updateTabs() {
    tabsEl.querySelectorAll('.tab').forEach((t) => {
      const on = t.dataset.chapter === state.chapter;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', String(on));
      t.setAttribute('tabindex', on ? '0' : '-1');
    });
  }

  function updateFlips() {
    const idx = CHAPTERS.findIndex((c) => c.key === state.chapter);
    const prev = $('#flipPrev');
    const next = $('#flipNext');
    if (prev) prev.disabled = idx <= 0;
    if (next) next.disabled = idx >= CHAPTERS.length - 1;
  }

  function renderAll(dir) {
    updateTabs();
    updateFlips();
    const left = $('#pageLeft');
    const right = $('#pageRight');
    left.className = 'page page-left' + (state.chapter === 'cover' ? ' is-dark' : '');
    right.className = 'page page-right';
    const r = renderChapter();
    left.innerHTML = r.left;
    right.innerHTML = r.right;
    if (dir) animatePages(dir);
    writeHashState();
  }

  function animatePages(dir) {
    const left = $('#pageLeft');
    const right = $('#pageRight');
    [left, right].forEach((el) => el.classList.remove('turn-l', 'turn-r', 'is-back'));
    void left.offsetWidth;
    left.classList.add(dir < 0 ? 'turn-r' : 'turn-l');
    right.classList.add(dir < 0 ? 'turn-l' : 'turn-r');
    if (dir < 0) {
      left.classList.add('is-back');
      right.classList.add('is-back');
    }
  }

  function renderRightOnly(dir) {
    const right = $('#pageRight');
    const oldScroll = right.querySelector('.page-scroll');
    const top = oldScroll ? oldScroll.scrollTop : 0;
    const r = renderChapter();
    right.innerHTML = r.right;
    right.classList.remove('turn-l', 'turn-r', 'is-back');
    if (dir) {
      void right.offsetWidth;
      right.classList.add(dir < 0 ? 'turn-l' : 'turn-r');
      if (dir < 0) right.classList.add('is-back');
    } else {
      const scroller = right.querySelector('.page-scroll');
      if (scroller) scroller.scrollTop = top;
    }
    writeHashState();
  }

  function renderGridOnly() {
    const grid = $('#critGrid');
    const empty = $('#critEmpty');
    if (!grid) return;
    const visible = visiblePages();
    grid.innerHTML = gridHtml(visible);
    if (empty) empty.hidden = visible.length > 0;
  }

  function syncGridState() {
    const grid = $('#critGrid');
    if (!grid) return;
    grid.querySelectorAll('.crit-item').forEach((btn) => {
      const p = byId(btn.dataset.page);
      if (!p) return;
      const en = state.enabled.has(p.id);
      const hk = state.hook.has(p.id);
      const sel = state.pageId === p.id;
      btn.classList.toggle('is-sel', sel);
      btn.classList.toggle('is-off', !en);
      btn.classList.toggle('has-hook', en && hk);
      btn.setAttribute('aria-pressed', String(sel));
    });
  }

  function syncRail() {
    document.querySelectorAll('.rail button[data-page]').forEach((b) => {
      b.classList.toggle('is-sel', b.dataset.page === state.pageId);
    });
  }

  /* =========================================================
     交互
     ========================================================= */

  let toastTimer = null;

  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-on'), 2600);
  }

  async function copyText(text, btn) {
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch (err) { ok = false; }

    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        ta.remove();
      } catch (err) { ok = false; }
    }

    if (ok) {
      toast('已复制安装命令');
      if (btn) {
        const old = btn.textContent;
        btn.textContent = '已复制';
        btn.classList.add('is-copied');
        setTimeout(() => {
          if (btn.isConnected) {
            btn.textContent = old;
            btn.classList.remove('is-copied');
          }
        }, 1500);
      }
    } else {
      toast('复制没成功：请手动选中命令复制');
    }
  }

  function switchChapter(key) {
    if (!CHAPTERS.some((c) => c.key === key) || key === state.chapter) return;
    const oldIdx = CHAPTERS.findIndex((c) => c.key === state.chapter);
    const newIdx = CHAPTERS.findIndex((c) => c.key === key);
    state.chapter = key;
    renderAll(newIdx >= oldIdx ? 1 : -1);
  }

  function stepChapter(delta) {
    const idx = CHAPTERS.findIndex((c) => c.key === state.chapter);
    const next = idx + delta;
    if (next < 0 || next >= CHAPTERS.length) return;
    switchChapter(CHAPTERS[next].key);
  }

  document.addEventListener('click', (e) => {
    const mock = e.target.closest('a[data-mock]');
    if (mock) {
      e.preventDefault();
      toast(`样张只演示「质疑之书」这一页，${mock.dataset.mock}页不在这里`);
      return;
    }

    const el = e.target.closest('[data-chapter],[data-page],[data-filter],[data-toggle],[data-hook],[data-copy],[data-action],[data-reminder],[data-rem-toggle],[data-rem-del],[data-remind],[data-goto-page]');
    if (!el) return;

    /* 跳章 / 翻页 */
    if (el.dataset.chapter) {
      switchChapter(el.dataset.chapter);
      return;
    }

    /* 选判据 */
    if (el.dataset.page) {
      const id = el.dataset.page;
      if (!byId(id)) return;
      if (state.chapter !== 'criteria') {
        state.pageId = id;
        state.chapter = 'criteria';
        renderAll(1);
        return;
      }
      if (state.pageId === id) return;
      state.pageId = id;
      syncGridState();
      syncRail();
      renderRightOnly(1);
      return;
    }

    /* 按档筛选 */
    if (el.dataset.filter) {
      if (state.tierFilter === el.dataset.filter) return;
      state.tierFilter = el.dataset.filter;
      document.querySelectorAll('.chip').forEach((c) => {
        const on = c.dataset.filter === state.tierFilter;
        c.classList.toggle('is-on', on);
        c.setAttribute('aria-pressed', String(on));
      });
      renderGridOnly();
      return;
    }

    /* 判据右页的两层开关 */
    if (el.dataset.toggle) {
      const p = byId(state.pageId);
      if (!p) return;
      if (el.dataset.toggle === 'enabled') {
        if (state.enabled.has(p.id)) {
          state.enabled.delete(p.id);
          toast(`已关闭「${p.title}」· 手动体检也不再查它`);
        } else {
          state.enabled.add(p.id);
          const miss = missingToolsFor(p);
          toast(miss.length
            ? `已启用「${p.title}」· 还缺 ${miss.map((m) => TOOLS[m].label).join('、')}，安装命令已写在右页`
            : `已启用「${p.title}」`);
        }
      } else if (el.dataset.toggle === 'hook') {
        if (!state.enabled.has(p.id)) return;
        if (state.hook.has(p.id)) {
          state.hook.delete(p.id);
          toast(`Hook 已关：${p.title}（手动体检仍会查它）`);
        } else {
          state.hook.add(p.id);
          toast(`Hook 已开：${p.title}（收工自动检查会带上它）`);
        }
      }
      syncGridState();
      renderRightOnly(0);
      return;
    }

    /* HOOK 页的行开关 */
    if (el.dataset.hook) {
      const id = el.dataset.hook;
      if (!state.enabled.has(id)) return;
      const p = byId(id);
      if (!p) return;
      if (state.hook.has(id)) {
        state.hook.delete(id);
        renderAll(0);
        toast(`已移出自动拦截：${p.title}（手动体检仍会查）`);
      } else {
        state.hook.add(id);
        renderAll(0);
        toast(`已加入自动拦截：${p.title}`);
      }
      return;
    }

    /* 复制命令 */
    if (el.dataset.copy !== undefined) {
      copyText(el.dataset.copy, el);
      return;
    }

    /* 动作按钮 */
    if (el.dataset.action) {
      const act = el.dataset.action;

      if (act === 'confirm-hook') {
        state.hookSaved = new Set(state.hook);
        renderAll(0);
        toast(`Hook 名单已保存（演示）· 以后收工自动检查 ${hookPages().length} 条`);
      } else if (act === 'add-reminder') {
        const titleEl = $('#remTitle');
        const bodyEl = $('#remBody');
        const title = titleEl ? titleEl.value.trim() : '';
        const body = bodyEl ? bodyEl.value.trim() : '';
        if (!title) {
          toast('先给这条提醒写个标题');
          if (titleEl) titleEl.focus();
          return;
        }
        const r = { id: 'r' + Date.now(), title, body: body || '——', from: null, on: true };
        state.reminders.push(r);
        state.reminderId = r.id;
        renderAll(0);
        toast('已加进你的提醒');
      } else if (act === 'recheck') {
        const miss = missingNeededTools();
        if (!miss.length) {
          toast('重新检测（演示）：当前没有缺的工具');
          return;
        }
        miss.forEach((id) => {
          TOOLS[id].status = 'ok';
          TOOLS[id].version = '已装好';
        });
        renderAll(0);
        toast(`重新检测（演示）：${miss.map((id) => TOOLS[id].label).join('、')} 已装好`);
      }
      return;
    }

    /* 个性化：选提醒 */
    if (el.dataset.reminder) {
      if (state.reminderId === el.dataset.reminder) return;
      state.reminderId = el.dataset.reminder;
      renderAll(0);
      return;
    }

    /* 个性化：提醒开关 */
    if (el.dataset.remToggle) {
      const r = state.reminders.find((x) => x.id === el.dataset.remToggle);
      if (!r) return;
      r.on = !r.on;
      renderAll(0);
      toast(r.on ? `已重新提醒：${r.title}` : `先不提醒：${r.title}`);
      return;
    }

    /* 个性化：移除提醒 */
    if (el.dataset.remDel) {
      const i = state.reminders.findIndex((x) => x.id === el.dataset.remDel);
      if (i < 0) return;
      state.reminders.splice(i, 1);
      state.reminderId = state.reminders.length ? state.reminders[Math.max(0, i - 1)].id : null;
      renderAll(0);
      toast('已移除这条提醒');
      return;
    }

    /* 判据详情 → 存为我的提醒 */
    if (el.dataset.remind) {
      const p = byId(el.dataset.remind);
      if (!p) return;
      let r = state.reminders.find((x) => x.from === p.id);
      if (!r) {
        const firstStep = p.manual.split('。')[0];
        const body = firstStep.length > 50 ? firstStep.slice(0, 50) + '…' : firstStep + '。';
        r = { id: 'r' + Date.now(), title: p.title, body, from: p.id, on: true };
        state.reminders.push(r);
        toast('已加进你的个性化提醒');
      } else {
        toast('这条已经在你的提醒里了');
      }
      state.reminderId = r.id;
      state.chapter = 'mine';
      renderAll(1);
      return;
    }

    /* 个性化 → 回判据页 */
    if (el.dataset.gotoPage) {
      const id = el.dataset.gotoPage;
      if (!byId(id)) return;
      state.pageId = id;
      state.chapter = 'criteria';
      renderAll(1);
      return;
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'critSearch') {
      state.keyword = e.target.value;
      renderGridOnly();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target && e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    if (e.key === 'ArrowLeft' || e.key === 'q' || e.key === 'Q') {
      e.preventDefault();
      stepChapter(-1);
    } else if (e.key === 'ArrowRight' || e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      stepChapter(1);
    }
  });

  const flipPrev = $('#flipPrev');
  const flipNext = $('#flipNext');
  if (flipPrev) flipPrev.addEventListener('click', () => stepChapter(-1));
  if (flipNext) flipNext.addEventListener('click', () => stepChapter(1));

  function readHashState() {
    const raw = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    if (!raw) return;
    const [chapter, pageId] = raw.split('/');
    if (CHAPTERS.some((c) => c.key === chapter)) state.chapter = chapter;
    if (state.chapter === 'criteria' && pageId && byId(pageId)) state.pageId = pageId;
  }

  function writeHashState() {
    try {
      const base = state.chapter === 'criteria' && state.pageId ? `${state.chapter}/${state.pageId}` : state.chapter;
      history.replaceState(null, '', '#' + base);
    } catch (err) { /* file:// 或沙箱里写不了 hash 也不影响演示 */ }
  }

  /* ---------- 启动 ---------- */
  readHashState();
  initTabs();
  renderAll(0);
  writeHashState();
})();
