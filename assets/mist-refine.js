/*! mist-refine.js — 体验微调层（无依赖 / 不干预播放与音源逻辑） */
(function () {
  'use strict';

  /* 1. 把技术性报错换成有人味的文案 */
  var SOFT = [
    [/an audio error has occurred[^\n]*/i, '这条线路睡着了，换下一首。'],
    [/线路暂不可用[^\n]*/,                  '正在换一条线路…'],
    [/not supported the audio format/i,     '这首歌的格式暂时读不了。'],
    [/歌词(加载|获取)失败/,                  '歌词还在路上…']
  ];
  function soften(el) {
    if (!el) return;
    var t = el.textContent || '';
    if (t === el.__mlSoft) return;
    for (var i = 0; i < SOFT.length; i++) {
      if (SOFT[i][0].test(t)) {
        el.textContent = t.replace(SOFT[i][0], SOFT[i][1]);
        el.__mlSoft = el.textContent;
        return;
      }
    }
  }

  /* 2. 时间数字统一等宽，列不再抖 */
  var TIME = /^\s*\d{1,3}:\d{2}\s*$/;
  function numerify(root) {
    if (!root || !root.querySelectorAll) return;
    var els = root.querySelectorAll('span,div,td,em,small,i,b,p');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el.children.length && TIME.test(el.textContent)) el.classList.add('ml-num');
    }
  }

  /* 3. 用真实 metadata 回填当前曲目时长（修 4:03 / 4:04 不一致） */
  function fmt(s) {
    if (!isFinite(s) || s <= 0) return '';
    var m = Math.floor(s / 60), r = Math.floor(s % 60);
    return m + ':' + (r < 10 ? '0' : '') + r;
  }
  function bindAudio() {
    var a = document.querySelector('.aplayer audio') || document.querySelector('audio');
    if (!a || a.__mlBound) return;
    a.__mlBound = true;
    a.addEventListener('loadedmetadata', function () {
      var d = fmt(a.duration);
      if (!d) return;
      var cell = document.querySelector('.grp-row.on .dur');
      if (cell && cell.textContent.trim() !== d) cell.textContent = d;
    });
  }

  /* 4. rAF 批处理，避免高频 MutationObserver 打爆主线程 */
  var queued = false;
  function tick() {
    queued = false;
    try {
      var nodes = document.querySelectorAll('.aplayer-notice, #status');
      for (var i = 0; i < nodes.length; i++) soften(nodes[i]);
      bindAudio();
    } catch (e) {}
  }
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(tick);
  }

  function init() {
    document.documentElement.setAttribute('data-refine', '1');
    tick();
    numerify(document.getElementById('groups') || document.body);

    new MutationObserver(schedule).observe(document.body, {
      childList: true, subtree: true, characterData: true
    });

    var g = document.getElementById('groups');
    if (g) {
      var pending = null;
      new MutationObserver(function () {
        clearTimeout(pending);
        pending = setTimeout(function () { numerify(g); }, 180);
      }).observe(g, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else { init(); }
})();
