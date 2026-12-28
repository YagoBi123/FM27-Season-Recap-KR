/* mod-chatsay.js — chat-play-v1: the manager's row under the fan chat over the game (jacob 12-23 card 'A와 C 먼저').
   Four say buttons, 📊 (open a poll) and 🤝 (a pledge). It only draws what the chat engine allows ('yagobi.fcplay', mod-fcplay.js) and a press goes
   back through app.js as 'yagobi.ovplay'. The row is one wide click spot, so it shows only on an exe that knows wide spots (window.__ovHot >= 2). */
(function () {
  var Y = window.YG; if (!Y || !Y.mods || Y.mods.chatsay) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var CSS = 0, LOCAL = 0, LAST = '';
  function css() { if (CSS) return; CSS = 1; var st = document.createElement('style'); st.id = 'chatsay-css';
    st.textContent = '#ovFan .ovf-say{display:flex;gap:5px;padding:6px 7px 7px;flex:none;border-top:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.26)}'
      + '#ovFan .ovf-say button{flex:0 0 auto;min-width:0;height:32px;padding:0 7px;border:1px solid rgba(255,255,255,.3);border-radius:8px;background:rgba(255,255,255,.09);color:#fff;font:800 13.5px/1 inherit;font-family:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;transition:transform .15s,background .15s}'
      + '#ovFan .ovf-say button.ic{flex:0 0 38px;padding:0;font-size:16px}#ovFan .ovf-say button.pr{flex:1 1 60px;text-align:center;border-color:#f5b83d;background:rgba(245,184,61,.2)}'
      + '#ovFan .ovf-say button.hit{transform:scale(.94);background:#f5b83d;color:#14100a}#ovFan .ovf-say.cd button,#ovFan .ovf-say button.no{opacity:.5;cursor:default}'
      + '#ovFan .ovf-say button.done{border-color:#f5b83d;color:#f5b83d;opacity:.9}';
    document.head.appendChild(st); }
  function read() { try { return JSON.parse(localStorage.getItem('yagobi.fcplay') || 'null'); } catch (e) { return null; } }
  function html(st, w, now) {
    if (!st || st.off || !st.b || now - (st.at || 0) > 150000) return '';
    var n = w >= 420 ? 4 : w >= 340 ? 3 : 2, cd = now < Math.max(st.cd || 0, LOCAL) || !(st.left > 0);
    var h = st.b.slice(0, n).map(function (b) { return '<button type="button" data-ovsay="' + esc(b.k) + '" class="' + (b.k === 'pr' ? 'pr' : '') + '" title="' + esc(b.t) + '">' + (b.k === 'pr' ? b.i + ' ' : '') + esc(b.s || b.t) + '</button>'; }).join('');
    h += '<button type="button" data-ovsay="poll" class="ic' + (st.poll ? '' : ' no') + '" title="투표 열기">📊</button>';
    h += st.pl ? '<button type="button" class="ic done" title="오늘 공약 · ' + esc(st.pl) + '">🤝</button>' : '<button type="button" data-ovsay="pl" class="ic' + (st.plOk ? '' : ' no') + '" title="공약 걸기">🤝</button>';
    return '<div class="ovf-say' + (cd ? ' cd' : '') + '">' + h + '</div>';
  }
  function sync(fe, on) {
    var box = fe && fe.querySelector('.ov-fan:not(.ovf-chip)'), old = fe && fe.querySelector('.ovf-say');
    var h = on && box && window.__ovHot >= 2 ? html(read(), box.clientWidth, Date.now()) : '';
    if (!h) { if (old) old.remove(); LAST = ''; return; }
    css();
    if (old && old.parentNode === box && box.lastElementChild === old && h === LAST) return;
    if (old && h === LAST) { box.appendChild(old); return; }
    var t = document.createElement('div'); t.innerHTML = h; if (old) old.remove(); box.appendChild(t.firstChild); LAST = h;
  }
  // a press: the row rests for the engine's gap at once, before the engine's own answer arrives
  function hit(bt) { if (!bt || bt.classList.contains('no') || (bt.parentNode && bt.parentNode.classList.contains('cd'))) return false; LOCAL = Date.now() + 15000; bt.classList.add('hit'); LAST = ''; return true; }
  Y.mods.chatsay = { sync: sync, hit: hit, _html: html };
})();
