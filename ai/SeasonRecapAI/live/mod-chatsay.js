/* mod-chatsay.js — chat-play-v1: the manager's row under the fan chat over the game (jacob 12-23 card 'A와 C 먼저').
   Say buttons and ＋ (투표 · 공약 · 고르기 · 마이크 · 쓰기). It only draws what the chat engine allows ('yagobi.fcplay', mod-fcplay.js; 'yagobi.fcjoin', mod-fcjoin.js)
   and a press goes back through app.js as 'yagobi.ovplay'. chat-join-v1 (jacob 12-30 card '시안 전부'): while something waits for the manager
   (골 연타, a question, the quiz, a line to pick, the microphone, typing) the same row shows that instead, at the same height.
   The row is one wide click spot, so it shows only on an exe that knows wide spots (window.__ovHot >= 2); 쓰기 needs window.__ovType. */
(function () {
  var Y = window.YG; if (!Y || !Y.mods || Y.mods.chatsay) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var CSS = 0, LOCAL = 0, LAST = '', FE = null, MENU = 0, TYPE = 0, MASH = null, JW = 0, SEEN = 0;
  function css() { if (CSS) return; CSS = 1; var st = document.createElement('style'); st.id = 'chatsay-css';
    st.textContent = '#ovFan .ovf-say{display:flex;gap:5px;padding:6px 7px 7px;flex:none;align-items:center;border-top:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.26);color:#fff}'
      + '#ovFan .ovf-say button{flex:0 0 auto;min-width:0;height:32px;padding:0 7px;border:1px solid rgba(255,255,255,.3);border-radius:8px;background:rgba(255,255,255,.09);color:#fff;font:800 13.5px/1 inherit;font-family:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;transition:transform .15s,background .15s}'
      + '#ovFan .ovf-say button.ic{flex:0 0 38px;padding:0;font-size:16px}#ovFan .ovf-say button.pr{flex:1 1 60px;text-align:center;border-color:#f5b83d;background:rgba(245,184,61,.2)}'
      + '#ovFan .ovf-say button.hit{transform:scale(.94);background:#f5b83d;color:#14100a}#ovFan .ovf-say.cd button:not(.go),#ovFan .ovf-say button.no{opacity:.5;cursor:default}'
      + '#ovFan .ovf-say button.done{border-color:#f5b83d;color:#f5b83d;opacity:.9}#ovFan .ovf-say button.f{flex:1 1 0;text-align:center}#ovFan .ovf-say button.x{flex:0 0 28px;padding:0;margin-left:auto;opacity:.75}#ovFan .ovf-say button.k{flex:0 0 auto;border-color:#f5b83d;background:rgba(245,184,61,.2)}'
      + '#ovFan .ov-fan>.ovf-say.two{flex-wrap:wrap;gap:4px 5px;padding:5px 7px}#ovFan .ovf-say.two p{flex:1 0 100%;line-height:16px}#ovFan .ov-fan>.ovf-say.two button{height:29px;flex:1 1 auto;padding:0 4px;letter-spacing:-.02em}'
      + '#ovFan .ovf-say p{flex:1 1 0;min-width:0;margin:0;font:700 13.5px/1.3 inherit;font-family:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#ovFan .ovf-say p b{color:#f5b83d;font-weight:800;margin-right:5px}#ovFan .ovf-say button small{font-weight:600;font-size:12px;opacity:.75;margin-left:4px}#ovFan .ovf-say button.say2{height:42px;text-align:left;font-size:13px;line-height:1.25}#ovFan .ovf-say button.say2 small{display:block;margin:0;overflow:hidden;text-overflow:ellipsis}'
      + '#ovFan .ovf-say button.m{position:relative;flex:1 1 0;font-size:18px;background:#b3243f;border-color:#ff9aa8;transition:none}#ovFan .ovf-say button.m:active{transform:scale(.97)}#ovFan .ovf-say button.m span{color:inherit;opacity:1;font:inherit}#ovFan .ovf-say button.m i{position:absolute;left:0;right:0;bottom:0;height:3px;background:#fff;transform-origin:0 0}'
      + '#ovFan .ovf-say input{flex:1 1 0;min-width:0;height:32px;box-sizing:border-box;padding:0 9px;border:1px solid #f5b83d;border-radius:8px;background:#0c0f16;color:#fff;font:600 14px/1 inherit;font-family:inherit;outline:none}';
    document.head.appendChild(st); }
  function read(k) { try { return JSON.parse(localStorage.getItem(k || 'yagobi.fcplay') || 'null'); } catch (e) { return null; } }
  function b(k, t, c, tip) { return '<button type="button" data-ovsay="' + k + '"' + (c ? ' class="' + c + '"' : '') + (tip ? ' title="' + esc(tip) + '"' : '') + '>' + t + '</button>'; }
  var X = b('j:x', '✕', 'x go', '닫기');
  function wrap(h, c) { return '<div class="ovf-say' + (c || '') + '">' + h + '</div>'; }
  function mashText(n) { return '고' + '오'.repeat(Math.min(5, Math.floor(n / 8))) + '올' + 'ㄹ'.repeat(Math.min(9, 1 + Math.floor(n / 4))) + '!'.repeat(Math.min(3, Math.floor(n / 14))); }
  // what waits for the manager now ('' = the usual row)
  function joinHtml(J, w, now) {
    if (!J || J.off || !J.m || now > J.until || now - (J.at || 0) > 150000) return ''; var d = J.d || {};
    if (J.m === 'mash') { if (!MASH || MASH.key !== J.until) MASH = { key: J.until, n: d.n || 0, t0: d.start || now, sent: 0 }; if (now - MASH.t0 > 6000) return ''; return wrap(b('mash', '<span>골ㄹㄹㄹ 눌러요!!</span><i></i>', 'm pr go', '6초 동안 연타') + (d.best && w >= 340 ? '<p style="flex:0 0 auto"><b>시즌 최고</b>' + (+d.best || 0) + '번</p>' : '')); }
    if (J.m === 'q' || J.m === 'quiz') { var z = J.m === 'quiz'; return wrap('<p><b>' + (z ? '퀴즈' : esc(d.n)) + '</b>' + esc(d.t) + '</p>' + (d.a || []).slice(0, 3).map(function (t, i) { return b((z ? 'j:z:' : 'j:a:') + i + (z && d.key ? ':' + d.key : ''), esc(t), 'f go', t); }).join('') + X, ' two'); }
    if (J.m === 'res') return wrap('<p><b>' + esc(d.t) + '</b>' + esc(d.s) + ' · 감독 ' + (+d.w || 0) + ' 대 채팅 ' + (+d.l || 0) + '</p>' + X);
    if (J.m === 'pick') return wrap((d.r || []).slice(0, w >= 640 ? 3 : 2).map(function (r, i) { return b('j:p:' + i, '<small>' + esc(r[0]) + '</small>' + esc(r[1]), 'f go say2', r[0] + ' · ' + r[1]); }).join('') + X);
    if (J.m === 'pick2') return wrap('<p><b>' + esc(d.n) + '</b>' + esc(d.t) + '</p>' + b('j:h:0', '❤️', 'ic go', '하트') + b('j:r:0', '답하기', 'k pr go', '답하기') + b('j:n:0', '📌', 'ic go', '고정') + X);
    if (J.m === 'mic') return wrap('<p><b>🎤 ' + esc(d.n) + '</b>' + (w >= 380 ? '중계 중' : '') + '</p>' + (d.more ? '' : b('j:more', '계속해요', 'k pr go')) + b('j:cut', '마이크 회수', 'go')); return '';
  }
  function menuHtml(st, J, w, now) { var s = w < 410, cd = now < Math.max(st.cd || 0, LOCAL) || !(st.left > 0), L = function (i, t) { return s ? i : i + ' ' + t; }, j = J && !J.off && !J.m ? J : {};
    return wrap(b('poll', L('📊', '투표'), 'f go' + (st.poll && !cd ? '' : ' no'), '투표 열기') + (st.pl ? '<button type="button" class="f go done" title="오늘 공약 · ' + esc(st.pl) + '">' + L('🤝', '공약') + '</button>' : b('pl', L('🤝', '공약'), 'f go' + (st.plOk && !cd ? '' : ' no'), '공약 걸기'))
      + b('j:pick', L('💬', '고르기'), 'f go' + (j.pick ? '' : ' no'), '팬 말 하나 고르기') + b('j:mic', L('🎤', '마이크'), 'f go' + (j.mic ? '' : ' no'), '단골에게 1분 중계 맡기기') + (window.__ovType ? b('type', L('✏️', '쓰기'), 'f go' + (J && J.type && now > (J.wait || 0) ? '' : ' no'), '직접 한마디 쓰기') : '') + b('menu', '✕', 'x go', '닫기')); }
  function html(st, w, now, J) {
    if (!st || st.off || !st.b || now - (st.at || 0) > 150000) return '';
    if (J && J.id !== st.id) J = null;
    if (TYPE) return wrap('<input type="text" maxlength="40" placeholder="한마디 쓰고 Enter" spellcheck="false">' + b('send', '보내기', 'k pr go') + b('type', '✕', 'x go', '닫기'));
    var jh = joinHtml(J, w, now); if (jh) return jh; if (now < MENU) return menuHtml(st, J, w, now);
    var n = w >= 420 ? 4 : w >= 340 ? 3 : 2, cd = now < Math.max(st.cd || 0, LOCAL) || !(st.left > 0);
    return wrap(st.b.slice(0, n).map(function (q) { return '<button type="button" data-ovsay="' + esc(q.k) + '" class="' + (q.k === 'pr' ? 'pr' : 'f') + '" title="' + esc(q.t) + '">' + (q.k === 'pr' ? q.i + ' ' : '') + esc(q.s || q.t) + '</button>'; }).join('') + b('menu', '＋', 'ic go', '투표 · 공약 · 고르기 · 마이크' + (window.__ovType ? ' · 쓰기' : '')), cd ? ' cd' : '');
  }
  function sync(fe, on) {
    FE = fe; var box = fe && fe.querySelector('.ov-fan:not(.ovf-chip)'), old = box && box.querySelector(':scope > .ovf-say'), now = Date.now(), J = read('yagobi.fcjoin');
    var h = on && box && window.__ovHot >= 2 ? html(read(), box.clientWidth, now, J) : '';
    if (!h) { if (TYPE) typeOff(true); if (old) old.remove(); LAST = ''; return; }
    if (J && J.m === 'quiz' && J.d && J.d.wait && SEEN !== J.until && !document.hidden) { SEEN = J.until; send('j:seen:0:' + J.d.key); }   // the quiz starts to count when he can see it
    css();
    if (old && old.parentNode === box && box.lastElementChild === old && h === LAST) return;
    if (old && h === LAST) { box.appendChild(old); return; }
    var t = document.createElement('div'); t.innerHTML = h; if (old) old.remove(); var row = t.firstChild; row.__keep = 1; box.appendChild(row); LAST = h;
    var m = row.querySelector('.m i'); if (m && m.animate) m.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: 6000, fill: 'forwards' });
  }
  function redraw() { if (FE) sync(FE, true); }
  function send(k) { try { Y.saveJson('yagobi.ovplay', { k: k, at: Date.now() }); if (Y.mods.fanchat && Y.mods.fanchat._play) Y.mods.fanchat._play(k); } catch (e) { } }
  function host(m) { try { window.chrome.webview.postMessage(m); } catch (e) { } }
  function typeOff(quiet) { if (!TYPE) return; TYPE = 0; host('ov:type:0'); if (!quiet) redraw(); }
  function typeOn() { TYPE = 1; MENU = 0; redraw(); host('ov:type:1'); var i = FE && FE.querySelector('.ov-fan > .ovf-say input'); if (!i) return; i.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.isComposing || e.keyCode === 229) return; if (e.key === 'Enter') say(); else if (e.key === 'Escape') typeOff(); }); var f = function () { if (TYPE) i.focus(); }; f(); setTimeout(f, 120); setTimeout(f, 400); }
  function say() { var i = FE && FE.querySelector('.ov-fan > .ovf-say input'), t = i ? i.value.trim() : ''; if (t) send('j:say:' + t.slice(0, 40)); typeOff(); }
  window.__ovTyped = function () { if (TYPE) { TYPE = 0; redraw(); } };   // the exe gave the keyboard back to the game
  // Flush the last partial batch on close. Bind it to this goal so the
  // delayed callback cannot feed another burst after VAR or a quick second goal.
  function flush(m) {
    if (!m || !m.pending) return;
    m.pending = 0; m.sent = Date.now();
    send('j:mash:' + m.n + ':' + m.key + ':' + m.t0);
  }
  // Run before the same window releases its chat lease.
  window.addEventListener('pagehide', function () { flush(MASH); }, true);
  // a press: the row rests for the engine's gap at once, before the engine's own answer arrives. true = app.js sends it to the engine
  function hit(bt) {
    var k = bt && bt.getAttribute && bt.getAttribute('data-ovsay'), now = Date.now(); if (!bt || bt.classList.contains('no')) return false;
    if (k === 'mash') {
      var m = MASH; if (!m || now - m.t0 > 6000) return false;
      m.n++; bt.firstChild.textContent = mashText(m.n) + ' ' + m.n;
      m.pending = 1; clearTimeout(m.tm);
      if (now - m.sent > 350) flush(m);
      else m.tm = setTimeout(function () { flush(m); }, 360);
      return false;
    }
    if (k === 'menu') { MENU = now < MENU ? 0 : now + 9000; redraw(); return false; } if (k === 'type') { if (TYPE) typeOff(); else typeOn(); return false; } if (k === 'send') { say(); return false; }
    if (/^j:/.test(k || '')) { if (now < JW) return false; JW = now + 700; MENU = 0; bt.classList.add('hit'); LAST = ''; return true; }
    if (bt.parentNode && bt.parentNode.classList.contains('cd') || now < LOCAL) return false; LOCAL = now + 15000; MENU = 0; bt.classList.add('hit'); LAST = ''; return true;
  }
  Y.mods.chatsay = { sync: sync, hit: hit, _html: html };
})();
