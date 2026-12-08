/* Yagobi 6 — winui-v1: what the window pairing (win-v2) is doing, shown in one place.
   jacob 12-07 picked all five ideas of the sheet "창 전환 · 진행에 붙은 기능, 이렇게 더 좋게":
     ① FM 신호등: one chip in the top bar says what FM is doing (기다림 · 진행 가능 · 처리 중 · 장면 중 · 경기 끝);
        a click takes the user to FM. It takes the place of the ⏸ strip at the bottom while this module is in.
     ④ 키보드 표시: while 야고비 is a layer over FM the keyboard is FM's; a small chip says so, a click gives it to 야고비.
     ② 미리 알림: a thin line a moment before a 3D clip takes the screen ("곧 장면") and one line after it ("방금: …").
     ⑤ 모니터 두 대: beside FM nothing moves, so only the chip changes ("장면 중").
   (③, the choices on "FM 화면 보기", lives in mod-pitch with the button itself.)
   Loaded only when it has something to show (a layer, a match with the switch on, FM waiting). Read only: no FM command.
   Feeds: YG.win (Yagobi.exe), mod-continue (FM's state), mod-pitch (match phase). No timers or reads of its own. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.win || Y.winUi && Y.winUi.ready) return;
  if (/[?&](mini|overlay)=1/.test(location.search)) return;
  var esc = Y.esc || function (s) { return String(s == null ? '' : s); };
  var U = { fm: null, match: null, key: '', kkey: '', lineT: 0, lineKey: '', el: null };

  function css() {
    if (document.getElementById('ywu-css')) return;
    var s = document.createElement('style'); s.id = 'ywu-css';
    s.textContent = [
      '#ywu{display:inline-flex;align-items:center;gap:6px;flex:none}#ywu[hidden]{display:none}',
      '.ywu-c{display:inline-flex;align-items:center;gap:6px;height:30px;max-width:230px;padding:0 10px;border-radius:999px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:700 12.5px/1 inherit;white-space:nowrap;cursor:default}',
      '.ywu-c[hidden]{display:none}button.ywu-c{cursor:pointer}button.ywu-c:hover{border-color:rgba(var(--acc-rgb),.7)}',
      '.ywu-c i{flex:none;width:9px;height:9px;border-radius:50%;background:var(--uin25, #7d8799)}.ywu-c .ywu-t{overflow:hidden;text-overflow:ellipsis}.ywu-c small{font-size:11.5px;font-weight:600;color:var(--muted);overflow:hidden;text-overflow:ellipsis}',
      '.ywu-wait{border-color:rgba(var(--uic3_16_1r, 240, 178, 60), .75);background:rgba(var(--uic3_16_1r, 240, 178, 60), .14)}.ywu-wait i{background:var(--uic3_16_1, #f0b23c);animation:ywub 1.6s ease-in-out infinite}',
      '.ywu-go i{background:var(--uic5_14_2, #3fbf6b)}.ywu-busy i{background:var(--uic8_13_1, #5b9bd5);animation:ywub 1s ease-in-out infinite}.ywu-clip i{background:var(--uic1_13_2, #e5604f)}.ywu-hold i{background:var(--uic10_14_1, #a78bfa)}',
      '.ywu-k{padding:0 9px;font-weight:700;color:var(--muted)}.ywu-k b{color:var(--ink);font-weight:800}',
      '@keyframes ywub{0%,100%{opacity:1}50%{opacity:.35}}@media (prefers-reduced-motion:reduce){.ywu-c i{animation:none!important}}',
      'header.top.tf3 #ywu .ywu-c small,header.top.tf4 #ywu .ywu-c small,header.top.tf5 #ywu .ywu-c small{display:none}header.top.tf5 #ywu .ywu-k{display:none}',
      '@media (max-width:1100px){#ywu .ywu-c small{display:none}#ywu .ywu-c{max-width:170px}}',
      '#ywl{position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:8990;display:flex;align-items:center;gap:10px;max-width:min(720px,calc(100vw - 24px));padding:7px 8px 7px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(var(--uin8r, 14, 20, 34), .94);color:var(--uin38, #e8eefc);font:700 13px/1.3 inherit;box-shadow:0 6px 22px rgba(0,0,0,.4);pointer-events:auto}',
      '#ywl[hidden]{display:none}#ywl span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-right:6px}#ywl small{font-weight:600;opacity:.75}',
      '#ywl button{flex:none;height:26px;padding:0 11px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:inherit;font:700 12px/1 inherit;cursor:pointer}#ywl button:hover{background:rgba(255,255,255,.18)}',
      '[data-theme="light"] #ywl{background:rgba(255,255,255,.96);color:var(--uin10, #142033);border-color:rgba(0,0,0,.14)}[data-theme="light"] #ywl button{border-color:rgba(0,0,0,.2);background:rgba(0,0,0,.04)}',
      '#ywu-tip{position:fixed;z-index:8991;max-width:260px;padding:9px 12px;border-radius:10px;border:1px solid rgba(var(--uic3_16_1r, 240, 178, 60), .6);background:var(--panel,var(--uin9, #131a29));color:var(--ink,var(--uin38, #e8eefc));font:600 12.5px/1.45 inherit;box-shadow:0 10px 26px rgba(0,0,0,.45)}'
    ].join('');
    document.head.appendChild(s);
  }
  function box() {
    if (U.el && U.el.isConnected) return U.el;
    var st = document.querySelector('header.top .state'); if (!st) return null;
    css();
    var el = document.createElement('span'); el.id = 'ywu'; el.hidden = true;
    el.innerHTML = '<button type="button" class="ywu-c ywu-s" hidden><i></i><span class="ywu-t"></span><small></small></button><button type="button" class="ywu-c ywu-k" hidden></button>';
    st.insertBefore(el, st.firstChild);
    el.querySelector('.ywu-s').addEventListener('click', sigClick);
    el.querySelector('.ywu-k').addEventListener('click', function () { try { Y.win.send('kbd'); } catch (e) { } });
    U.el = el; return el;
  }

  // ── ① the signal: what FM is doing now ──
  // match feed (mod-pitch): { on, phase: 'clip'|'between'|'ht'|'', post, hold, till, tillTx }   fm feed (mod-continue): { kind: 'ask'|'go'|'ready'|'busy'|null, what, min }
  function sigNow() {
    var w = Y.win.state(), apart = w.ov === 0, m = U.match, f = U.fm;
    if (m && m.on) {
      if (m.post) return { c: 'wait', t: '경기 끝', s: 'FM에 남은 일', go: 1, tip: '경기가 끝났어요. 팀 토크 · 기자회견 같은 남은 일은 FM에서 해요. 누르면 FM 창으로 가요.' };
      if (m.hold && m.till !== 'clip') return { c: 'hold', t: 'FM에 머무는 중', s: m.tillTx || '', act: 'resume', tip: '야고비가 자동으로 올라오지 않게 해 둔 상태예요. 누르면 다시 자동으로 바뀌어요.' };
      if (m.phase === 'clip') return { c: 'clip', t: '🎬 장면 중', s: apart ? 'FM 화면에서 재생' : '', tip: apart ? 'FM이 3D 장면을 보여 주는 중이에요. 야고비가 옆 화면에 있어서 창은 그대로 둬요.' : 'FM이 3D 장면을 보여 주는 중이에요.' };
      if (m.phase === 'ht') return { c: 'wait', t: m.brk || '하프타임', s: 'FM이 기다려요', go: 1, tip: (m.brk && m.brk !== '하프타임' ? m.brk + '이에요. 다음은 FM에서 계속을 눌러요.' : '전반이 끝났어요. 후반은 FM에서 시작해요.') + ' 누르면 FM 창으로 가요.' };
      if (m.phase === 'between') return { c: 'idle', t: '장면 사이', s: apart ? '' : '장면이 오면 FM 화면', tip: apart ? '다음 3D 장면을 기다리는 중이에요.' : '다음 3D 장면이 시작되면 FM 화면으로 바뀌어요.' };
      return null;
    }
    if (f && f.kind === 'busy') return { c: 'busy', t: 'FM 처리 중…', s: '날짜 넘기는 중', tip: 'FM이 날짜를 넘기고 있어요. 끝나면 여기가 바뀌어요.' };
    if (f && f.kind === 'ask') return { c: 'wait', t: 'FM이 기다려요', s: f.what || '감독의 답', go: 1, tip: 'FM이 ' + (f.what || '감독의 답') + ' 때문에 멈춰 있어요. 누르면 FM 창으로 가요.' };
    if (f && f.kind === 'go') return { c: 'wait', t: 'FM이 기다려요', s: (f.min || 1) + '분째 그대로', go: 1, tip: 'FM 창에서 스페이스바(또는 오른쪽 위 계속)를 눌러야 다음 날로 넘어가요. 누르면 FM 창으로 가요.' };
    if (f && f.kind === 'ready') return { c: 'go', t: 'FM 진행 가능', s: 'Space로 하루', tip: '야고비에서 Space나 ▶ 진행을 누르면 하루가 넘어가요.' };
    return null;
  }
  function sigClick() {
    var s = sigNow(); if (!s) return;
    if (s.act === 'resume') { try { var p = Y.mods && Y.mods.pitch; if (p && p.hold) p.hold(false); } catch (e) { } return; }
    if (!s.go) return;
    try { if (Y.fmFront) Y.fmFront(); else Y.win.send('fm'); } catch (e) { }
  }
  function kbNow() {
    var w = Y.win.state(); if (w.m !== 'layer') return null;
    if (w.fg === 'fm') return { h: '키보드 <b>FM</b>', tip: '지금 키보드는 FM에 있어요' + (w.why === 'run' ? ' (마우스가 야고비 위에 있으면 Space = 하루 진행)' : '') + '. 마우스는 야고비에서 그대로 써요. 누르면 야고비에서 글을 쓸 수 있어요.' };
    if (w.fg === 'me') return { h: '키보드 <b>야고비</b>', tip: '지금 키보드는 야고비에 있어요.' };
    return null;
  }
  function draw() {
    var el = box(); if (!el) return;
    var s = sigNow(), k = kbNow(), sb = el.querySelector('.ywu-s'), kb = el.querySelector('.ywu-k');
    var key = s ? s.c + '|' + s.t + '|' + s.s + '|' + (s.go || s.act ? 1 : 0) : '';
    if (key !== U.key) {
      U.key = key;
      if (!s) sb.hidden = true;
      else {
        sb.className = 'ywu-c ywu-s ywu-' + s.c; sb.title = s.tip || ''; sb.disabled = !(s.go || s.act); sb.style.cursor = s.go || s.act ? 'pointer' : 'default';
        sb.querySelector('.ywu-t').textContent = s.t; sb.querySelector('small').textContent = s.s || ''; sb.hidden = false;
        if (s.c === 'wait' && s.go) firstTip(sb);
      }
    }
    var kkey = k ? k.h : '';
    if (kkey !== U.kkey) { U.kkey = kkey; if (!k) kb.hidden = true; else { kb.innerHTML = k.h; kb.title = k.tip; kb.hidden = false; } }
    var hide = sb.hidden && kb.hidden; if (el.hidden !== hide) el.hidden = hide;
  }
  // Newcomer standard: the first time the chip turns amber it says once what it is.
  function firstTip(anchor) {
    try {
      if (localStorage.getItem('yagobi.winui.tip')) return; localStorage.setItem('yagobi.winui.tip', '1');
      var t = document.createElement('div'); t.id = 'ywu-tip'; t.textContent = 'FM이 감독을 기다릴 때 여기가 노랗게 돼요. 누르면 FM 창으로 가요.';
      document.body.appendChild(t);
      var r = anchor.getBoundingClientRect(); t.style.top = Math.round(r.bottom + 8) + 'px'; t.style.left = Math.round(Math.max(8, Math.min(window.innerWidth - t.offsetWidth - 8, r.left))) + 'px';
      setTimeout(function () { try { t.remove(); } catch (e) { } }, 7000);
    } catch (e) { }
  }

  // ── ② the thin line: "곧 장면" before a clip takes the screen, "방금: …" after it ──
  function line(html, ms, key, btn, onBtn) {
    css();
    var el = document.getElementById('ywl');
    if (!html) { if (el && (!key || U.lineKey === key)) { el.hidden = true; U.lineKey = ''; clearTimeout(U.lineT); } return; }
    if (!el) { el = document.createElement('div'); el.id = 'ywl'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    var top = document.querySelector('header.top'), bar = document.querySelector('.ycbar:not(.ycbar-intop)'), y = top ? top.getBoundingClientRect().bottom : 56;
    if (bar) { var br = bar.getBoundingClientRect(); if (br.top < y + 60 && br.bottom > y) y = br.bottom; }   // never over the 진행 strip under the top bar
    el.style.top = Math.round(y + 8) + 'px';
    el.innerHTML = '<span>' + html + '</span>' + (btn ? '<button type="button">' + esc(btn) + '</button>' : '');
    if (btn) el.querySelector('button').addEventListener('click', function () { line(null); try { onBtn && onBtn(); } catch (e) { } });
    el.hidden = false; U.lineKey = key || '';
    clearTimeout(U.lineT); U.lineT = setTimeout(function () { el.hidden = true; U.lineKey = ''; }, ms || 3500);
  }

  Y.winUi = {
    ready: true,
    fm: function (o) { U.fm = o || null; draw(); },
    match: function (o) { U.match = o || null; draw(); },
    // sec: seconds until FM takes the screen; onStay: the user wants to keep reading (this clip only)
    soon: function (sec, onStay) { if (Y.win.state().ov === 0) return; line('🎬 곧 장면 · <small>' + Math.max(1, Math.round(sec)) + '초 뒤 FM 화면 · 끝나면 여기로 돌아와요</small>', Math.max(1500, sec * 1000 + 400), 'soon', '그대로 있기', onStay); },
    soonOff: function () { line(null, 0, 'soon'); },
    just: function (tx) { if (tx) line('<small>방금</small> ' + esc(tx), 4000, 'just'); },
    _t: { sigNow: sigNow, kbNow: kbNow, state: U }
  };
  try { Y.win.on(function () { draw(); }); } catch (e) { }
  draw();
})();
