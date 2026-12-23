/* pface-v1 (jacob 12-22 "다른팀 선수는 이미지 못불러오나? 그래픽팩에있을텐데"): 다른 팀 선수 얼굴을 그래픽 팩에서 가져와 끼운다.
   Screens mark a slot with data-ofid="<FM player id>" (holding the crest or initials they already draw) and call YG.pface().
   Only ids on screen are asked, once per session; nothing is asked while a match is live; no picture → the slot stays as it was. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var FACE = {}, off = false, st = 0;
  function live() { try { var m = Y.state.data.liveMatch; m = m && m.match; return !!(m && m.live && !m.done); } catch (e) { return false; } }
  function css() {
    if (st) return; st = 1; var s = document.createElement('style');
    s.textContent = '[data-ofid].hf{position:relative;display:inline-grid;vertical-align:middle;flex:none}[data-ofid].hf>*{grid-area:1/1}'
      + '[data-ofid].hf>img.pf{object-fit:cover;object-position:50% 12%;border-radius:50%;background:var(--panel2,#0003)}'
      + '[data-ofid][data-ofk=swap].hf>:not(.pf){display:none!important}[data-ofid]:not([data-ofk]).hf>:not(.pf){width:46%!important;height:46%!important;min-width:10px;min-height:10px;place-self:end end;z-index:1;margin:0 -3px -3px 0;filter:drop-shadow(0 1px 1px #0009)}';
    document.head.appendChild(s);
  }
  function put(x) {
    var id = x.getAttribute('data-ofid'), old = x.firstElementChild; if (FACE[id] !== 1 || x.classList.contains('hf')) return;
    var b = old ? old.getBoundingClientRect() : null, w = Math.round(b && b.width || 22), im = new Image();
    im.onload = function () { if (!x.isConnected || x.classList.contains('hf')) return; css(); im.className = 'pf'; im.alt = ''; im.style.width = im.style.height = w + 'px'; x.classList.add('hf'); x.insertBefore(im, x.firstChild); };
    im.onerror = function () { FACE[id] = 0; };
    im.src = '/img/pface/' + id;
  }
  function paint() { [].forEach.call(document.querySelectorAll('[data-ofid]:not(.hf)'), put); }
  function ask(ids, n) {
    if (off || !ids.length || live()) { ids.forEach(function (id) { if (FACE[id] === 2) delete FACE[id]; }); return; }
    fetch('/api/lab/faces?ids=' + ids.join(','), { cache: 'no-store' }).then(function (r) { if (!r.ok) { off = true; throw 0; } return r.json(); }).then(function (a) {
      var got = {}; (a.have || []).forEach(function (id) { got[id] = FACE[id] = 1; });
      var rest = ids.filter(function (id) { return !got[id]; });
      if (a.busy && n < 8) setTimeout(function () { ask(rest, n + 1); }, 1200); else rest.forEach(function (id) { if (a.busy) delete FACE[id]; else FACE[id] = 0; });
      if ((a.have || []).length) paint();
    }).catch(function () { ids.forEach(function (id) { if (FACE[id] === 2) delete FACE[id]; }); });
  }
  function scan() {
    if (off) return; var ids = [];
    [].forEach.call(document.querySelectorAll('[data-ofid]:not(.hf)'), function (x) { var id = x.getAttribute('data-ofid'); if (!/^\d{1,12}$/.test(id)) return; if (FACE[id] == null) { FACE[id] = 2; ids.push(id); } });
    paint();
    for (var i = 0; i < ids.length; i += 100) ask(ids.slice(i, i + 100), 0);
  }
  Y.mods = Y.mods || {}; Y.mods.pface = { scan: scan };
})();
