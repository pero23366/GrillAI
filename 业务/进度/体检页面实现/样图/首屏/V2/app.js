/* 诘问 GrillAI · 体检首屏样张 V2
   纯前端展示：不连接后端，不读取真实磁盘。
   开始体检 → 校验路径 → 短暂提交态 → 跳转到 report.html（现有报告翻书页样张的原样副本）。 */
(function () {
  'use strict';

  var EXAMPLE_PATH = 'D:\\code\\my-app';
  var STORAGE_KEY = 'grill.testInput';
  var REPORT_PAGE = 'report.html';
  var SUBMIT_DELAY = 560;

  var form = document.getElementById('checkupForm');
  var input = document.getElementById('projectPath');
  var pathRow = document.getElementById('pathRow');
  var pickBtn = document.getElementById('pickBtn');
  var exampleBtn = document.getElementById('exampleBtn');
  var startBtn = document.getElementById('startBtn');
  var startText = document.getElementById('startText');
  var errorBox = document.getElementById('pathError');
  var toast = document.getElementById('toast');
  var modal = document.getElementById('folderModal');

  var toastTimer = null;
  var submitTimer = null;
  var isLoading = false;
  var lastFocused = null;

  /* ---------- 输入路径恢复（与现有 /test 页一致，sessionStorage 保留本轮输入） ---------- */
  function readSavedPath() {
    try {
      var saved = sessionStorage.getItem(STORAGE_KEY);
      return saved === null ? '' : saved;
    } catch (e) {
      return '';
    }
  }

  function savePath(value) {
    try {
      sessionStorage.setItem(STORAGE_KEY, value);
    } catch (e) {
      // 隐私模式或存储被禁用：只影响“返回时还在”，不影响当前输入
    }
  }

  input.value = readSavedPath();

  /* ---------- 轻提示 ---------- */
  function showToast(message, duration) {
    if (toastTimer) window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('is-show');
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('is-show');
      toastTimer = null;
    }, duration || 2800);
  }

  /* ---------- 校验与报错 ---------- */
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
    errorBox.textContent = message;
    errorBox.hidden = false;
    pathRow.classList.remove('has-error');
    void pathRow.offsetWidth; // 让同一次抖动可以重复触发
    pathRow.classList.add('has-error');
    input.setAttribute('aria-invalid', 'true');
  }

  function clearError() {
    if (errorBox.hidden && !pathRow.classList.contains('has-error')) return;
    errorBox.hidden = true;
    errorBox.textContent = '';
    pathRow.classList.remove('has-error');
    input.removeAttribute('aria-invalid');
  }

  input.addEventListener('input', function () {
    clearError();
    savePath(input.value);
  });

  /* ---------- 选择文件夹（样张：模拟目录弹层） ---------- */
  var focusableSelector = 'button:not([disabled]), [href], input:not([disabled])';

  function openFolderModal() {
    if (isLoading) return;
    lastFocused = document.activeElement;
    modal.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    var first = modal.querySelector('.folder-item');
    if (first) first.focus();
  }

  function closeFolderModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.documentElement.style.overflow = '';
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
  }

  function chooseFolder(path) {
    input.value = path;
    savePath(path);
    clearError();
    closeFolderModal();
    input.focus();
    showToast('已回填路径：' + path, 2000);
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
      chooseFolder(item.getAttribute('data-path') || EXAMPLE_PATH);
    }
  });

  document.addEventListener('keydown', function (event) {
    if (modal.hidden) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      closeFolderModal();
      return;
    }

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

  /* ---------- 示例路径 ---------- */
  exampleBtn.addEventListener('click', function () {
    if (isLoading) return;
    input.value = EXAMPLE_PATH;
    savePath(EXAMPLE_PATH);
    clearError();
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  });

  /* ---------- 提交：校验通过后去报告翻书页 ---------- */
  function setLoading(on) {
    isLoading = on;
    startBtn.classList.toggle('is-loading', on);
    startBtn.disabled = on;
    startBtn.setAttribute('aria-busy', on ? 'true' : 'false');
    pickBtn.disabled = on;
    exampleBtn.disabled = on;
    input.readOnly = on;
    startText.textContent = on ? '正在提交…' : '开始体检';
  }

  function reportUrl() {
    try {
      return new URL(REPORT_PAGE, window.location.href).href;
    } catch (e) {
      return REPORT_PAGE;
    }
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
    savePath(result.value);
    setLoading(true);

    // 样张没有后端：短暂展示提交态后，进入现有报告翻书页样张
    submitTimer = window.setTimeout(function () {
      window.location.assign(reportUrl());
    }, SUBMIT_DELAY);
  });

  /* ---------- 顶栏 / 页脚 / 书壳链接：样张只展示体检首屏 ---------- */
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
      showToast('这张样张只展示「体检」首屏；' + label + ' 页面不在本次范围内。', 2400);
    });
  });

  window.addEventListener('beforeunload', function () {
    if (toastTimer) window.clearTimeout(toastTimer);
    if (submitTimer) window.clearTimeout(submitTimer);
  });
})();
