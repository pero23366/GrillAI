/* =========================================================
   诘问 GrillAI · 首屏与滚动翻书指引 V2（顶栏 → 左侧书脊栏）
   无依赖。滚动位置 → 翻页角度，全程可逆。
   ========================================================= */
(() => {
  'use strict';

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isSinglePage = () => window.innerWidth <= 1120;

  /* ---------- 章节旁白（左栏 / 顶部目录） ---------- */
  const CHAPTERS = [
    {
      no: '01', tab: '开卷', kicker: 'PREFACE · 序',
      title: '先承认：<br>你不知道该怀疑哪。',
      desc: 'AI 写完了，代码也能跑。但有些问题偏偏藏在「看起来正常」里——先把它们摊在纸上。',
      hint: '继续下滑 · 翻到两条路线',
    },
    {
      no: '02', tab: '两条路', kicker: 'ONE SOURCE · 一条线',
      title: '同一本书，<br>分岔出两条路。',
      desc: '质疑之书是唯一的源头：10 条判据写在同一个文件里。区别只在谁在什么时候翻开它。',
      hint: '继续下滑 · 先走手动路线',
    },
    {
      no: '03', tab: '手动 · 体检', kicker: 'ROUTE A · 手动化',
      title: '下载桌面版，<br>选个文件夹就查。',
      desc: '想查的时候再查。红页写清损失，黄页直说判不了——几秒后，你知道该先修哪。',
      hint: '继续下滑 · 再看自动路线',
    },
    {
      no: '04', tab: '自动 · 诘作', kicker: 'ROUTE B · 自动化',
      title: '把检查挂在<br>Agent 收工时。',
      desc: '去配置装好 Agent 与 Stop Hook，再到诘作派活。它说做完了不算完，退出码过了才算。',
      hint: '继续下滑 · 看两条路怎么合流',
    },
    {
      no: '05', tab: '同一本书', kicker: 'THE SPINE · 合流',
      title: '两条路，<br>共用同一套判据。',
      desc: '手动查启用判据，自动查「启用 ∩ Hook 勾选」。空交集不拦，判据关了不删数据。',
      hint: '最后一页 · 选一条路开始',
    },
  ];

  /* ---------- 书页模板 → HTML ---------- */
  const PAGE_IDS = ['p0-l', 'p0-r', 'p1-l', 'p1-r', 'p2-l', 'p2-r', 'p3-l', 'p3-r', 'p4-l', 'p4-r'];
  const PAGES = PAGE_IDS.map((id) => {
    const tpl = document.getElementById(id);
    if (!tpl) return '';
    return `<div class="holes" aria-hidden="true">${'<i></i>'.repeat(5)}</div>${tpl.innerHTML}`;
  });

  /* 章节 → 左侧栏高亮项：两条路那页对应「质疑之书」，自动路线同时涉及「配置」与「诘作」 */
  const NAV_BY_CHAPTER = [[], ['book'], ['exam'], ['config', 'work'], ['book']];

  /* ---------- DOM ---------- */
  const $ = (s) => document.querySelector(s);
  const sideLinks = Array.from(document.querySelectorAll('.sidenav__link'));
  const journey = $('#journey');
  const journeyPin = journey.querySelector('.journey__pin');
  // 可见舞台高度：独立预览 = 100vh；嵌入真实壳时随 --app-top / --app-bottom 收缩
  const shellH = () => (journeyPin ? journeyPin.offsetHeight : window.innerHeight);
  const book = $('#book');
  const baseLeft = $('#baseLeft');
  const baseRight = $('#baseRight');
  const leaf = $('#leaf');
  const leafFront = $('#leafFront');
  const leafBack = $('#leafBack');
  const meterFill = $('#meterFill');
  const meterCount = $('#meterCount');
  const tocBtns = Array.from(document.querySelectorAll('.toc-btn'));
  const railEl = $('.rail');
  const railNo = $('#railNo');
  const railKicker = $('#railKicker');
  const railTitle = $('#railTitle');
  const railDesc = $('#railDesc');
  const railHint = $('#railHint');
  const railDots = $('#railDots');
  const bookCueText = $('#bookCueText');
  const toast = $('#toast');

  /* ---------- 状态 ---------- */
  let single = null;          // 当前是否单页模式
  let steps = 0;              // 翻页单位总数：桌面 5 跨页，手机 10 页
  let currentKey = '';        // 当前渲染的书页组合
  let currentChapter = -1;
  let cueText = '';
  let rafId = 0;

  /* ---------- 初始化侧栏圆点 ---------- */
  railDots.innerHTML = CHAPTERS.map(() => '<i></i>').join('');
  const dotEls = Array.from(railDots.children);

  /* ---------- 页面内容写入 ---------- */
  function setPage(el, pageIndex) {
    const key = String(pageIndex);
    if (el.dataset.page === key) return;
    el.dataset.page = key;
    el.innerHTML = PAGES[pageIndex] || '';
  }

  /* ---------- 尺寸 / 模式 ---------- */
  function setupMode() {
    single = isSinglePage();
    steps = single ? PAGES.length : CHAPTERS.length;
    // 桌面 4 次翻页，每次 94vh；手机 9 次翻页，每次 78vh
    const per = single ? 78 : 94;
    journey.style.height = `calc(var(--shell-h) + ${(steps - 1) * per}vh)`;
    currentKey = '';
    currentChapter = -1;
  }

  function updateChapter(ch, animate) {
    if (ch === currentChapter) return;
    currentChapter = ch;
    const c = CHAPTERS[ch];
    railNo.textContent = c.no;
    railKicker.textContent = c.kicker;
    railTitle.innerHTML = c.title;
    railDesc.textContent = c.desc;
    railHint.textContent = c.hint;

    tocBtns.forEach((btn, i) => {
      const on = i === ch;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    dotEls.forEach((d, i) => d.classList.toggle('is-on', i === ch));
    meterCount.textContent = `${c.no} / ${String(CHAPTERS.length).padStart(2, '0')}`;

    // 左侧书脊栏跟随章节：当前相关项加亮，并给读屏器 aria-current
    const activeNav = new Set(NAV_BY_CHAPTER[ch] || []);
    sideLinks.forEach((btn) => {
      const on = activeNav.has(btn.dataset.nav);
      btn.classList.toggle('is-active', on);
      if (on) btn.setAttribute('aria-current', 'location');
      else btn.removeAttribute('aria-current');
    });

    if (animate && !reduceMotion.matches && railEl && !single) {
      const frames = [
        { opacity: 0, transform: 'translateY(7px)' },
        { opacity: 1, transform: 'none' },
      ];
      [railNo, railKicker, railTitle, railDesc, railHint].forEach((el, i) => {
        if (el.animate) el.animate(frames, { duration: 380, delay: i * 24, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
      });
    }
  }

  /* ---------- 核心：滚动进度 → 翻页 ---------- */
  function renderScroll() {
    const rect = journey.getBoundingClientRect();
    const viewH = shellH();
    const scrollable = Math.max(1, journey.offsetHeight - viewH);
    // 尽量只渲染进入视口附近的阶段
    if (rect.top > viewH + 40 || rect.bottom < -40) {
      // 还在首屏或已离开：让进度条跟随但不做重活
      return;
    }
    const progress = scrollable > 0 ? clamp(-rect.top / scrollable, 0, 1) : 0;
    meterFill.style.width = `${(progress * 100).toFixed(2)}%`;

    const pos = progress * (steps - 1);
    let idx = Math.floor(pos + 1e-6);
    if (idx >= steps - 1) { idx = steps - 1; }
    const t = idx >= steps - 1 ? 0 : clamp(pos - idx, 0, 1);
    const isLast = idx >= steps - 1;

    // 翻页系数：前后各留一小段静止，便于读页
    const rawW = reduceMotion.matches ? (t < .5 ? 0 : 1) : smooth((t - .08) / .84);
    const W = clamp(rawW, 0, 1);
    const lift = reduceMotion.matches ? 0 : Math.sin(Math.PI * W) * .92;
    const turn = reduceMotion.matches ? 0 : Math.sin(Math.PI * W) * .86;
    book.style.setProperty('--lift', lift.toFixed(3));
    book.style.setProperty('--turn', turn.toFixed(3));

    if (single) {
      /* ----- 手机 / 窄窗：一页一页翻 ----- */
      const ch = Math.min(CHAPTERS.length - 1, Math.floor((idx + (t > .55 ? 1 : 0)) / 2));
      updateChapter(ch, true);

      if (isLast) {
        setPage(baseRight, PAGES.length - 1);
        leaf.style.visibility = 'hidden';
        setCue('已到最后一页 · 继续下滑看引擎室');
        return;
      }
      const from = idx;
      const to = idx + 1;
      const key = `m-${from}`;
      if (key !== currentKey) {
        currentKey = key;
        setPage(baseRight, to);
        setPage(leafFront, from);
      }
      leaf.style.visibility = 'visible';
      leaf.style.opacity = W > .72 ? String(clamp(1 - (W - .72) / .28, 0, 1)) : '1';
      leaf.style.transform = `rotateY(${(-108 * W).toFixed(2)}deg)`;
      setCue(W > .06 && W < .94 ? '正在翻页…' : '继续下滑 · 翻到下一页');
      return;
    }

    /* ----- 桌面 / 大窗：双页跨页翻 ----- */
    updateChapter(idx, true);

    if (isLast) {
      const key = `d-last-${idx}`;
      if (key !== currentKey) {
        currentKey = key;
        setPage(baseLeft, idx * 2);
        setPage(baseRight, idx * 2 + 1);
      }
      leaf.style.visibility = 'hidden';
      leaf.style.transform = 'rotateY(0deg)';
      setCue('已到最后一页 · 继续下滑看引擎室');
      return;
    }

    const key = `d-${idx}`;
    if (key !== currentKey) {
      currentKey = key;
      setPage(baseLeft, idx * 2);          // A.left
      setPage(leafFront, idx * 2 + 1);     // A.right（正面）
      setPage(leafBack, (idx + 1) * 2);    // B.left（背面）
      setPage(baseRight, (idx + 1) * 2 + 1); // B.right
    }
    leaf.style.visibility = 'visible';
    leaf.style.opacity = '1';
    leaf.style.transform = `rotateY(${(-180 * W).toFixed(2)}deg)`;
    setCue(W > .06 && W < .94 ? '正在翻页…' : '继续下滑 · 翻到下一页');
  }

  function setCue(text) {
    if (text === cueText) return;
    cueText = text;
    bookCueText.textContent = text;
  }

  /* ---------- 滚动调度 ---------- */
  function onScroll() {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      renderScroll();
    });
  }

  /* ---------- 跳到某个章节 ---------- */
  function scrollToChapter(ci) {
    const target = clamp(Number(ci) || 0, 0, CHAPTERS.length - 1);
    const unitIndex = single ? target * 2 : target;
    const p = steps > 1 ? unitIndex / (steps - 1) : 0;
    const rectTop = journey.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(1, journey.offsetHeight - shellH());
    const y = Math.round(rectTop + p * scrollable + 2);
    window.scrollTo({ top: y, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  }

  document.addEventListener('click', (e) => {
    const go = e.target.closest('[data-goto]');
    if (go) {
      e.preventDefault();
      scrollToChapter(go.dataset.goto);
      return;
    }
    const dl = e.target.closest('.js-download');
    if (dl) {
      // 原型：不直接触发 100MB 下载；带修饰键时放行真实链接
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      showToast('原型提示：接入后这里会下载 <b>GrillAI-Setup-1.2.4.exe</b>。按住 Ctrl / ⌘ 点击可打开真实地址。');
    }
  });

  /* ---------- 原型提示条 ---------- */
  let toastTimer = 0;
  function showToast(html) {
    toast.innerHTML = html;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-on'), 3600);
  }

  /* ---------- 引擎室入场 ---------- */
  const reveals = Array.from(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: .16, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- 尺寸变化 ---------- */
  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      const nextSingle = isSinglePage();
      if (nextSingle !== single) setupMode();
      renderScroll();
    });
  }, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- 启动 ---------- */
  function init() {
    setupMode();
    renderScroll();

    // 供截图验收：?at=0.42 直接落在翻书进度 42% 处（不影响正常访问）
    const at = new URLSearchParams(location.search).get('at');
    if (at !== null && !Number.isNaN(Number(at))) {
      const p = clamp(Number(at), 0, 1);
      const rectTop = journey.getBoundingClientRect().top + window.scrollY;
      const scrollable = Math.max(1, journey.offsetHeight - shellH());
      // 验收参数用即时跳转，避免平滑滚动在无头截图里停在半路
      window.scrollTo({ top: Math.round(rectTop + p * scrollable + 2), behavior: 'instant' });
      renderScroll();
    }
    // 字体加载完再量一次
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => renderScroll());
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
