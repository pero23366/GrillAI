/* 诘问 GrillAI · 下载页样张
   纯前端展示：不连接后端，不会真的开始下载。
   顶栏/页脚的其它页面入口只给出范围提示。 */
(function () {
  'use strict';

  var VERSION = 'v1.2.4';

  var downloadBtn = document.getElementById('downloadBtn');
  var downloadText = document.getElementById('downloadText');
  var toast = document.getElementById('toast');

  var toastTimer = null;
  var busyTimer = null;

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

  /* ---------- 下载按钮：样张里只演示按钮的反馈，不假装真在下载 ---------- */
  function handleDownload() {
    if (downloadBtn.disabled) return;

    downloadBtn.disabled = true;
    downloadText.textContent = '正在准备…';

    busyTimer = window.setTimeout(function () {
      downloadBtn.disabled = false;
      downloadText.textContent = '下载 ' + VERSION;
      showToast('样张演示：这里会开始下载诘问桌面版安装包 ' + VERSION + '，本页不会真的下载。', 3400);
    }, 520);
  }

  downloadBtn.addEventListener('click', handleDownload);

  /* ---------- 其它导航/页脚链接：不假装能跳转 ---------- */
  var demoLinks = document.querySelectorAll('.demo-link');

  Array.prototype.forEach.call(demoLinks, function (link) {
    link.addEventListener('click', function (event) {
      event.preventDefault();
      var name = link.getAttribute('data-nav') || '该页面';
      showToast('样张只展示「下载」页，未带入「' + name + '」。');
    });
  });

  var downloadNav = document.querySelector('.nav-download');
  if (downloadNav) {
    downloadNav.addEventListener('click', function (event) {
      event.preventDefault();
      showToast('你已经在下载页了。');
    });
  }
})();
