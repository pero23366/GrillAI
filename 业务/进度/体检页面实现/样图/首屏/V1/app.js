/* 诘问 GrillAI · 体检首屏样张 V1
   只是纯前端展示：不请求接口，不读取真实磁盘。
   交互覆盖：手动输入、模拟选择文件夹、开始体检演示、表单校验、轻提示、焦点管理。 */
(function () {
  'use strict';

  var EXAMPLE_PATH = 'D:\\code\\my-app';

  var app = document.getElementById('app');
  var form = document.getElementById('checkupForm');
  var input = document.getElementById('projectPath');
  var pathField = document.getElementById('pathField');
  var pickBtn = document.getElementById('pickBtn');
  var exampleBtn = document.getElementById('exampleBtn');
  var startBtn = document.getElementById('startBtn');
  var startText = document.getElementById('startText');
  var errorBox = document.getElementById('pathError');
  var errorText = document.getElementById('pathErrorText');
  var stamp = document.getElementById('stamp');
  var toast = document.getElementById('toast');
  var modal = document.getElementById('folderModal');

  var toastTimer = null;
  var loadingTimer = null;
  var stampTimer = null;
  var isLoading = false;
  var lastFocused = null;

  /* ---------- 轻提示 ---------- */
  function showToast(message, duration) {
    if (toastTimer) window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('is-show');
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('is-show');
      toastTimer = null;
    }, duration || 3200);
  }

  /* ---------- 待检章 ---------- */
  function setStamp(text) {
    stamp.textContent = text;
    stamp.classList.remove('is-pulse');
    // 强制重排，让同一个动画可以连续触发
    void stamp.offsetWidth;
    stamp.classList.add('is-pulse');
  }

  /* ---------- 校验 ---------- */
  function validatePath(raw) {
    var value = String(raw || '').trim();

    if (!value) {
      return { ok: false, message: '先填上项目所在的文件夹，再开始体检。' };
    }
    if (!/^[A-Za-z]:[\\/]/.test(value)) {
      return { ok: false, message: '路径要从盘符开始，例如 D:\\code\\my-app。' };
    }
    if (!value.replace(/^[A-Za-z]:[\\/]/, '').replace(/[\\/]+/g, '')) {
      return { ok: false, message: '还差一层：请选到具体的项目文件夹，而不是整个盘。' };
    }
    if (value.length > 260) {
      return { ok: false, message: '路径太长了，请确认是否选到了正确的项目文件夹。' };
    }
    return { ok: true, value: value.replace(/\//g, '\\') };
  }

  function showError(message) {
    errorText.textContent = message;
    errorBox.hidden = false;
    pathField.classList.remove('has-error');
    void pathField.offsetWidth;
    pathField.classList.add('has-error');
    input.setAttribute('aria-invalid', 'true');
  }

  function clearError() {
    if (errorBox.hidden && !pathField.classList.contains('has-error')) return;
    errorBox.hidden = true;
    errorText.textContent = '';
    pathField.classList.remove('has-error');
    input.removeAttribute('aria-invalid');
  }

  /* ---------- 选择文件夹弹层 ---------- */
  var focusableSelector = 'button:not([disabled]), [href], input:not([disabled])';

  function openFolderModal() {
    if (isLoading) return;
    lastFocused = document.activeElement;
    modal.hidden = false;
    var first = modal.querySelector('.folder-item');
    if (first) first.focus();
  }

  function closeFolderModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
  }

  function chooseMockFolder(path) {
    input.value = path;
    clearError();
    closeFolderModal();
    input.focus();
    showToast('已回填路径：' + path + '（样张模拟，不会读取真实磁盘）', 2800);
  }

  pickBtn.addEventListener('click', openFolderModal);

  modal.addEventListener('click', function (event) {
    var closeEl = event.target.closest('[data-close]');
    if (closeEl) {
      closeFolderModal();
      return;
    }
    var item = event.target.closest('.folder-item');
    if (item) {
      chooseMockFolder(item.getAttribute('data-path') || EXAMPLE_PATH);
    }
  });

  document.addEventListener('keydown', function (event) {
    if (modal.hidden) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      closeFolderModal();
      return;
    }

    // 简单的焦点循环，Tab 不会跑到弹层后面
    if (event.key === 'Tab') {
      var nodes = Array.prototype.slice.call(modal.querySelectorAll(focusableSelector));
      if (!nodes.length) return;
      var first = nodes[0];
      var last = nodes[nodes.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  /* ---------- 输入与示例 ---------- */
  input.addEventListener('input', clearError);

  exampleBtn.addEventListener('click', function () {
    if (isLoading) return;
    input.value = EXAMPLE_PATH;
    clearError();
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
    showToast('已填入示例路径，点「开始体检」看演示流程。', 2400);
  });

  /* ---------- 开始体检（仅演示） ---------- */
  function setLoading(on) {
    isLoading = on;
    startBtn.classList.toggle('is-loading', on);
    startBtn.disabled = on;
    startBtn.setAttribute('aria-busy', on ? 'true' : 'false');
    pickBtn.disabled = on;
    exampleBtn.disabled = on;
    input.readOnly = on;
    startText.textContent = on ? '正在翻查…' : '开始体检';
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (isLoading) return;

    var result = validatePath(input.value);
    if (!result.ok) {
      showError(result.message);
      input.focus();
      return;
    }

    clearError();
    input.value = result.value;
    setLoading(true);
    setStamp('查中');

    // 样张只演示“提交 → 翻查 → 已查”的界面节奏，不连接后端
    loadingTimer = window.setTimeout(function () {
      setLoading(false);
      setStamp('已查');
      showToast('样张演示：真实版本会在这里为「' + result.value + '」开始体检，并生成报告。', 4200);

      if (stampTimer) window.clearTimeout(stampTimer);
      stampTimer = window.setTimeout(function () {
        if (!isLoading) stamp.textContent = '待检';
      }, 2800);
    }, 1400);
  });

  /* ---------- 顶部导航：只展示体检首屏 ---------- */
  var navEls = document.querySelectorAll('[data-nav]');
  Array.prototype.forEach.call(navEls, function (el) {
    el.addEventListener('click', function (event) {
      event.preventDefault();
      var label = el.getAttribute('data-nav');
      if (label === '体检') {
        if (!modal.hidden) return;
        input.focus();
        return;
      }
      showToast('这张样张只展示「体检」首屏；' + label + ' 页面不在本次范围内。', 2600);
    });
  });

  /* ---------- 台灯随鼠标轻轻移动（只影响桌面背景光斑） ---------- */
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  if (app && !reduceMotion && finePointer) {
    var rafId = 0;
    var nextX = 30;
    var nextY = 18;

    var applySpot = function () {
      rafId = 0;
      app.style.setProperty('--spot-x', nextX.toFixed(1) + '%');
      app.style.setProperty('--spot-y', nextY.toFixed(1) + '%');
    };

    app.addEventListener('pointermove', function (event) {
      var rect = app.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      nextX = ((event.clientX - rect.left) / rect.width) * 100;
      nextY = ((event.clientY - rect.top) / rect.height) * 100;
      if (!rafId) rafId = window.requestAnimationFrame(applySpot);
    });

    app.addEventListener('pointerleave', function () {
      nextX = 30;
      nextY = 18;
      if (!rafId) rafId = window.requestAnimationFrame(applySpot);
    });
  }

  window.addEventListener('beforeunload', function () {
    if (toastTimer) window.clearTimeout(toastTimer);
    if (loadingTimer) window.clearTimeout(loadingTimer);
    if (stampTimer) window.clearTimeout(stampTimer);
  });
})();
