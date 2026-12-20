/* mod-ppfotmob.js — only the visible overlay pp board needs the WebView host. */
(function () {
  'use strict';
  var Y = window.YG, OV = Y.mods.pptab._view.OV;
  function size4(root, send) {
    if (!root || !send) return;
    var w = Math.ceil(root.offsetWidth), h = Math.ceil(root.offsetHeight), msg = 'ov:show:' + Math.max(240, w) + 'x' + Math.max(32, h);
    if (msg !== OV.sent) { OV.sent = msg; send(msg); }
    var r = root.getBoundingClientRect(), hot = 'ov:hot:' + [Math.round(r.left), Math.round(r.top), Math.ceil(r.width), Math.ceil(r.height)].join(':');
    if (hot !== OV.hot) { OV.hot = hot; send(hot); }
  }
  function overlayFour(root, d, m, send, inf, mg) {
    var { create4, mount4, paint4, cap4, visible } = Y.mods.ppview;
    if (!root._four) {
      root.innerHTML = '<div class="pp-info" hidden></div><yg-pp-four ov>' + (Y.ovGear ? Y.ovGear('pp', 'pp-gear') : '') +
        '<button type="button" data-ppoff="1" title="선수 기록 판 끄기">✕</button></yg-pp-four>';
      root._four = create4(true, size4); mount4(root.lastChild, root._four); root.__h = null;
    }
    var v = root._four, info = root.firstChild;
    v.send = send;
    var cls = 'ppwin pp4win' + (inf ? ' pp-mg pp-mg-' + (mg === 'line' ? 'l' : 'c') : '');
    if (root.className !== cls) root.className = cls;
    visible(info, inf);
    if (info._html !== inf) { info._html = inf; info.innerHTML = inf || ''; }
    var limit = Math.max(0, Math.min(cap4(), parseFloat(document.documentElement.style.getPropertyValue('--ovbh')) || Infinity, window.__y7Windows?.bodyMax || +window.__ovMax || Infinity) - (inf ? info.offsetHeight : 0));
    v.box.style.maxHeight = Math.floor(limit) + 'px';
    paint4(v, d, m, m.mineHome != null ? !!m.mineHome : m.home === d.club);
    size4(root, send);
  }
  Y.mods.ppfotmob = { overlayFour };
})();
