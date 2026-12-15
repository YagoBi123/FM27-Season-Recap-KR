/* 🗺️ FM 화면 자리 지도 (ideas8 #10 · ov-map-v1, 야고비 6).
   One picture of FM's screen in 설정 › 경기 중: where FM itself (and other plugins, once their spots are confirmed on a PC) put
   things, and where 야고비's windows over FM sit — 팬 채팅, 비서 자막 (when it has its own window), 골 연출.
   A window that overlaps something gets a red edge and a [비키기] button that moves it to the nearest free spot. Clicking a
   spot chip moves it there. It only writes the same saved places the ✥ 위치 옮기기 drag writes (yagobi.overlay · yagobi.ovcap ·
   yagobi.ovgoal), so Yagobi.exe places the windows the same way.
   Weight: loaded only when the settings page draws it; nothing runs during a match. Sizes are approximate (1920×1080 shares). */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.ovmap)) return;
  var esc = Y.esc || function (s) { return String(s == null ? '' : s); };
  function lj(k, f) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? f : v; } catch (e) { return f; } }
  function sj(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  // things that are not ours: x, y, w, h as shares of FM's screen
  // From PC captures (idle-qa/fmjh-compare/0024, plugins/che-playerfocus, mot-goal): FM27's match screen in its widget view.
  // hard = never cover; soft = FM widgets and moment cards that a window may sit on when there is no better spot.
  var ZONES = [
    { k: 'fmsc', n: 'FM 점수 · 시간', x: 0, y: 0, w: 0.2, h: 0.065, hard: 1 },
    { k: 'fmtop', n: 'FM 위쪽 버튼', x: 0.68, y: 0, w: 0.32, h: 0.065, hard: 1 },
    { k: 'fmbar', n: 'FM 해설 줄 · 선수 줄', x: 0, y: 0.74, w: 1, h: 0.26, hard: 1 },
    { k: 'fmh', n: 'FM 포메이션 (홈)', x: 0.01, y: 0.1, w: 0.2, h: 0.48 },
    { k: 'fma', n: 'FM 포메이션 (원정)', x: 0.79, y: 0.1, w: 0.2, h: 0.48 },
    { k: 'pfoc', n: '선수 기록 플러그인 카드', x: 0.315, y: 0.065, w: 0.375, h: 0.15 },
    // ov3-v1: from the PC captures of 12-07 (overlay-v2/captures): the goal card top left with the scorers table, and the lower-third goal card
    { k: 'fmjhtl', mod: 'fmjh', n: '방송 플러그인 골 카드 · 득점 순위', x: 0.012, y: 0.075, w: 0.38, h: 0.25 },
    { k: 'fmjhlt', mod: 'fmjh', n: '방송 플러그인 득점 자막', x: 0.39, y: 0.655, w: 0.22, h: 0.085 }
    // Match Portraits' goal panel joins once a full-screen capture shows where it sits (fmjh-compare 2차).
  ];
  // om-mods-v1 (⑩ 다른 모드 자리 피하기, Fable 검수 3): other plugins found in BepInEx (/api/plugins, read once when this map is
  // drawn — nothing during a match). A zone with `mod` is drawn only for people who have that plugin, and a plugin joins with a zone
  // only after a real full-screen capture shows its spot; until then it is listed as '자리 확인 대기'. Names are matched loosely.
  var MODS = [
    { k: 'pstats', n: '선수 기록 플러그인', re: /player ?stats|playerfocus/i, zone: 'pfoc' },
    { k: 'mport', n: '골 사진 플러그인', re: /match ?portrait/i },
    { k: 'fmjh', n: '방송 플러그인', re: /fmjh|broadcast|prematch/i, zone: 'fmjhtl' },
    { k: 'heffem', n: '기타 플러그인', re: /heffem/i },
    { k: 'motta', n: '결산 플러그인', re: /motta/i },
    { k: 'fmbet', n: '베팅 플러그인', re: /fm ?bet\b/i },
    { k: 'city', n: '도시 변화', re: /city ?chang|도시 ?변화/i }
  ];
  var seen = null, asked = false;
  function scan() {
    if (asked) return; asked = true;
    try { fetch('/api/plugins', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (S) {
      var L = (S && S.ok && S.plugins) || []; seen = {};
      MODS.forEach(function (m) { if (L.some(function (x) { return !x.off && m.re.test(String(x.file || '') + ' ' + String(x.name || '')); })) seen[m.k] = 1; });
      redraw(); }).catch(function () { seen = {}; }); } catch (e) { seen = {}; }
  }
  function zones() { return ZONES.filter(function (z) { return !z.mod || (seen && seen[z.mod]); }); }
  function modsLine() {
    var on = seen ? MODS.filter(function (m) { return seen[m.k]; }) : []; if (!on.length) return '';
    var has = on.filter(function (m) { return m.zone; }), wait = on.filter(function (m) { return !m.zone; });
    return '<p class="om-mods">🧩 다른 모드: ' + (has.length ? has.map(function (m) { return '<b>' + esc(m.n) + '</b> ✓ 구역 있음'; }).join(' · ') : '')
      + (wait.length ? (has.length ? ' · ' : '') + '<b>' + esc(wait.map(function (m) { return m.n; }).join(' · ')) + '</b> 자리 확인 대기 <small>화면 캡처로 확인되면 지도에 들어가요</small>' : '') + '</p>';
  }
  // our windows: approximate sizes and the spots each can take
  var SZ = { chat: [0.165, 0.42], cap: [0.22, 0.1], goal: [0.47, 0.38], gs: [0.33, 0.056] };   // gstrip-v1: the goal strip, ~630×60 at 1920 · goal = the 900×406 득점 카드 (fj-low-v1)
  var SPOTS = {
    chat: [['br', '오른쪽 아래'], ['tr', '오른쪽 위'], ['tl', '왼쪽 위'], ['free:0.0100:0.3000', '왼쪽 가운데'], ['free:0.8250:0.3000', '오른쪽 가운데']],
    cap: [['tl', '왼쪽 위'], ['tr', '오른쪽 위'], ['bc', '아래 가운데'], ['bl', '왼쪽 아래'], ['br', '오른쪽 아래']],
    goal: [['tl', '왼쪽 위 · 점수판 밑'], ['mid', '가운데'], ['free:0.3400:0.0900', '위 가운데']],   // fj-tl-v1
    gs: [['tl', '왼쪽 위 · 점수판 밑'], ['tc0', '맨 위 가운데'], ['bc', '아래 가운데'], ['free:0.3350:0.0700', '위 가운데 한 칸 아래']]
  };
  var NAME = { chat: '💬 팬 채팅', cap: '🧢 비서 자막', goal: '🎆 골 연출', gs: '⚽ 위쪽 정보창 · 골 띠' };
  // om-off-v1 (jacob 12-09 02:25 KST "골 연출 못 끄나?" · "끄고 싶을 수도 있으니까" · "채팅이나 비서 말은?"): every window has 끄기 / 켜기 right here.
  // It writes the same switches as the toggles above the map (yagobi.overlay on · cap · goal · gstrip), so the two always agree.
  var ALL = ['chat', 'cap', 'goal', 'gs'], KEY = { chat: 'on', cap: 'cap', goal: 'goal', gs: 'gstrip' }, OFFN = { chat: '숫자 줄과 팬 채팅이 FM 위에 안 떠요', cap: '비서 한마디가 FM 위에 안 떠요', goal: '골이 들어가도 골 연출이 안 떠요', gs: '위쪽 정보판과 골 · 퇴장 띠가 안 떠요' };
  function setOn(w, on) {
    var c = lj('yagobi.overlay', {}) || {}, pc = false; try { pc = Y.ovCfg ? Y.ovCfg().cap === true : false; } catch (e) { pc = false; } c[KEY[w]] = !!on; if (w === 'chat' && c.cap == null && pc) c.cap = true;   /* a 비서 that was on stays on when the chat goes off */ sj('yagobi.overlay', c);
    if (w === 'chat' && on) { var fc = lj('yagobi.fanchat', {}) || {}; if (fc.on === false || fc.ov === false) { fc.on = true; fc.ov = true; sj('yagobi.fanchat', fc); } }
    try { [].forEach.call(document.querySelectorAll('[data-stovt]'), function (cb) { var k = cb.getAttribute('data-stovt'), oc = Y.ovCfg ? Y.ovCfg() : null; if (!('checked' in cb)) return; if (k === KEY[w]) cb.checked = !!on; else if (k === 'cap' && oc) cb.checked = !!oc.cap; }); } catch (e) { }
    try { if (Y.ovApply) Y.ovApply(); } catch (e) { }
  }
  function rectOf(w, place) {
    var s = SZ[w], W = s[0], H = s[1], m = String(place || ''), M = 0.008, T = 0.078;
    var f = m.match(/^free:([\d.]+):([\d.]+)$/); if (f) return { x: +f[1], y: +f[2], w: W, h: H };
    if (m === 'tc0') return { x: 0.5 - W / 2, y: 0, w: W, h: H };   // gstrip-v1: flush to the top edge, centred
    if (m === 'mid') return { x: 0.5 - W / 2, y: 0.42 - H / 2, w: W, h: H };
    var x = /l$/.test(m) ? M : /r$/.test(m) ? 1 - W - M : 0.5 - W / 2, y = /^b/.test(m) ? Math.min(0.75 - H, 1 - H - 0.14) : T;
    return { x: x, y: y, w: W, h: H };
  }
  function hit(a, b) { var ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); return ox > 0.01 && oy > 0.01; }
  // the saved places, the same keys app.js reads
  function cur() {
    var c = lj('yagobi.overlay', {}) || {}, fc = lj('yagobi.fanchat', {}) || {}, cap = lj('yagobi.ovcap', {}) || {}, gk = lj('yagobi.ovgoal', {}) || {};
    var oc = null; try { oc = Y.ovCfg ? Y.ovCfg() : null; } catch (e) { oc = null; }   // the same reading as the toggles above
    var chatOn = (oc ? !!oc.on : (c.on != null ? c.on === true : fc.ov !== false)) && fc.on !== false && fc.ov !== false, cs = oc ? oc.capStyle : c.capStyle, pin = !cs || cs === 'pin' || cs === 'line';
    var inChat = chatOn && c.cap == null && !(oc && oc.cap);   /* cap-off-v1: never switched by hand = the 비서 talks inside the chat window */
    var capOn = oc ? !!oc.cap || inChat : c.cap !== false;
    var out = {};
    var chat = oc || c;
    if (chatOn) out.chat = chat.place === 'free' && chat.fx != null && chat.fy != null ? 'free:' + (+chat.fx).toFixed(4) + ':' + (+chat.fy).toFixed(4) : (/^[tb][lcr]$/.test(chat.place) ? chat.place : 'br');
    if (capOn && !(pin && chatOn) && !inChat) out.cap = /^(tl|tr|bl|br|bc)$/.test(cap.at || '') ? cap.at : cap.fx != null && cap.fx >= 0 ? 'free:' + (+cap.fx).toFixed(4) + ':' + (+cap.fy).toFixed(4) : 'br';
    var goalOn = true; try { goalOn = Y.gwOn ? !!Y.gwOn() : true; } catch (e) { }
    if (goalOn) out.goal = gk.fx >= 0 && gk.fy >= 0 && gk.fx != null ? 'free:' + (+gk.fx).toFixed(4) + ':' + (+gk.fy).toFixed(4) : gk.pl === 'tl' || gk.pl === 'mid' ? gk.pl : (Y.gwPlace ? Y.gwPlace() : 'mid');   // fj-tl-v1: 방송 패널 on = top left
    var gsOn = true; try { gsOn = Y.gsOn ? !!Y.gsOn() : false; } catch (e) { }   // gstrip-v1: it lives in the note window (yagobi.ovnote)
    var nk = lj('yagobi.ovnote', {}) || {}; if (gsOn) out.gs = nk.pl === 'tc' ? 'tc0' : nk.pl === 'tl' || nk.pl === 'bc' ? nk.pl : nk.fx >= 0 && nk.fy >= 0 && nk.fx != null ? 'free:' + (+nk.fx).toFixed(4) + ':' + (+nk.fy).toFixed(4) : (Y.pnDef ? Y.pnDef() : 'tl');   // gs-tl-v1: default top left under FM's score box
    var mine = lj('yagobi.ovmine', {}) || {}, M = {}; ['chat', 'cap', 'goal', 'gs'].forEach(function (w) { var k = mine[w]; if (k && k.fx >= 0 && k.fx <= 1 && k.fy >= 0 && k.fy <= 1) M[w] = 'free:' + (+k.fx).toFixed(4) + ':' + (+k.fy).toFixed(4); });   /* place-keep-v1 */
    return { P: out, M: M, pinIn: capOn && pin && chatOn, on: { chat: chatOn, cap: capOn, goal: goalOn, gs: gsOn } };
  }
  function save(w, place) {
    try { if (Y.ovMineSeed) Y.ovMineSeed(); } catch (e) { }   /* place-keep-v1: the dragged place is kept before a chip replaces it */
    var f = String(place).match(/^free:([\d.]+):([\d.]+)$/);
    if (w === 'chat') { var c = lj('yagobi.overlay', {}) || {}; if (f) { c.place = 'free'; c.fx = +f[1]; c.fy = +f[2]; } else { c.place = place; delete c.fx; delete c.fy; } sj('yagobi.overlay', c); }
    else if (w === 'cap') sj('yagobi.ovcap', f ? { fx: +f[1], fy: +f[2] } : { at: place });
    else if (w === 'gs') { if (f) sj('yagobi.ovnote', { fx: +f[1], fy: +f[2] }); else if (place === 'tc0' || place === 'tl') sj('yagobi.ovnote', { pl: place === 'tl' ? 'tl' : 'tc' }); else if (place === 'bc') sj('yagobi.ovnote', { fx: 0.36, fy: 0.62, pl: 'bc' }); else try { localStorage.removeItem('yagobi.ovnote'); } catch (e) { } }   // gs-tl-v1: no key = 왼쪽 위
    else if (w === 'goal') { if (f) sj('yagobi.ovgoal', { fx: +f[1], fy: +f[2] }); else if (place === 'tl' || place === 'mid') sj('yagobi.ovgoal', { pl: place }); else try { localStorage.removeItem('yagobi.ovgoal'); } catch (e) { } }
    try { if (Y.ovApply) Y.ovApply(); } catch (e) { }
  }
  // what a window at `place` runs into: other things' zones and our other windows
  function clashes(w, place, P) {
    var r = rectOf(w, place), out = [];
    zones().forEach(function (z) { if (hit(r, z)) out.push({ n: z.n, hard: !!z.hard }); });
    Object.keys(P).forEach(function (o) { if (o !== w && !(w === 'goal' || o === 'goal') && hit(r, rectOf(o, P[o]))) out.push({ n: NAME[o], hard: true }); });   // the goal pop-up lasts 4 s and may sit over the rest
    return out;
  }
  function score(cl) { var h = 0, so = 0; cl.forEach(function (c) { if (c.hard) h++; else so++; }); return h * 10 + so; }
  // the free-est spot: never on a hard zone, then the fewest soft ones; only offered when it is better than where it is now
  function dodge(w, P) { var now = score(clashes(w, P[w], P)), best = null, bs = now; SPOTS[w].forEach(function (s) { var v = score(clashes(w, s[0], P)); if (v < bs && v < 10) { bs = v; best = s[0]; } }); return best; }
  function box(r, cls, label, extra) { return '<div class="om-b ' + cls + '" style="left:' + (r.x * 100).toFixed(2) + '%;top:' + (r.y * 100).toFixed(2) + '%;width:' + (r.w * 100).toFixed(2) + '%;height:' + (r.h * 100).toFixed(2) + '%" title="' + String(label).replace(/<[^>]*>/g, '').replace(/"/g, '') + '"' + (extra || '') + '><span>' + label + '</span></div>'; }
  function html() {
    var C = cur(), P = C.P, ws = Object.keys(P), sel = S.sel && P[S.sel] ? S.sel : ws[0];
    scan();
    var map = zones().map(function (z) { return box(z, 'om-z' + (z.hard ? '' : ' soft'), esc(z.n)); }).join('')
      + ws.map(function (w) { var cl = clashes(w, P[w], P), bad = cl.some(function (c) { return c.hard; }) ? ' bad' : cl.length ? ' soft' : ''; return box(rectOf(w, P[w]), 'om-w om-' + w + bad + (w === sel ? ' on' : ''), NAME[w], ' data-omsel="' + w + '"'); }).join('');
    var offBtn = function (w) { return '<button type="button" class="om-off" data-omoff="' + w + '" title="' + OFFN[w] + '">끄기</button>'; };
    var rows = ALL.map(function (w) {
      if (!C.on[w]) return '<div class="om-r off"><b>' + NAME[w] + '</b><span class="om-ch"><i class="om-st">꺼져 있어요 · ' + OFFN[w] + '</i><button type="button" class="om-onb" data-omon="' + w + '">켜기</button></span></div>';
      if (!P[w]) return '<div class="om-r"><b>' + NAME[w] + '</b><span class="om-ch"><i class="om-st">팬 채팅 안 📌에 붙어 있어요 (자막 스타일에서 바꿔요)</i>' + offBtn(w) + '</span></div>';
      var cl = clashes(w, P[w], P), hard = cl.filter(function (c) { return c.hard; }), fix = cl.length ? dodge(w, P) : null, nm = function (L) { return esc(L.map(function (c) { return c.n; }).join(' · ')); };
      return '<div class="om-r' + (w === sel ? ' on' : '') + '"><b data-omsel="' + w + '">' + NAME[w] + '</b>'
        + '<span class="om-ch">' + SPOTS[w].map(function (s) { return '<button type="button" data-omput="' + w + '|' + s[0] + '" class="' + (P[w] === s[0] ? 'on' : '') + '">' + s[1] + '</button>'; }).join('') + (C.M[w] && C.M[w] !== P[w] && !SPOTS[w].some(function (s) { return s[0] === C.M[w]; }) ? '<button type="button" class="om-mine" data-omput="' + w + '|' + C.M[w] + '" title="전에 직접 끌어서 놓은 자리로 돌아가요">↩ 내가 옮긴 자리</button>' : /^free:/.test(P[w]) && !SPOTS[w].some(function (s) { return s[0] === P[w]; }) ? '<i class="on">✥ 직접 옮긴 자리</i>' : '') + offBtn(w) + '</span>'
        + (hard.length ? '<em class="bad">⚠ ' + nm(hard) + '을 가려요' + (fix ? ' <button type="button" class="primary sm" data-omput="' + w + '|' + fix + '">비키기</button>' : '') + '</em>'
          : cl.length ? '<em class="soft">△ ' + nm(cl) + ' 위 · FM 위젯 보기 때만' + (fix ? ' <button type="button" class="ghost sm" data-omput="' + w + '|' + fix + '">비키기</button>' : w === 'chat' ? ' · 우리 팀 패널 반대쪽이 좋아요 (홈 경기면 오른쪽, 원정이면 왼쪽)' : '') + '</em>' : '<em class="ok">✓ 안 겹쳐요</em>') + '</div>';
    }).join('');
    return '<div class="om"><div class="om-h"><b>🗺️ FM 화면 자리 지도</b><small>FM 경기 화면(위젯 보기) 기준 · 빗금 = 가리면 안 되는 곳 · 점선 = FM 위젯 · 색 상자 = 야고비 창 (대략적인 크기)</small><span><button type="button" class="ghost sm" data-stmove="1" title="FM 화면 위 점선 상자를 직접 끌어서 옮겨요">✥ 직접 옮기기</button><button type="button" class="ghost sm" data-streset="1">↺ 처음 자리</button></span></div>' + modsLine()
      + '<div class="om-g"><div class="om-map" aria-label="FM 화면 자리 지도">' + map + '</div><div class="om-rows">' + rows + '</div></div></div>';
  }
  var S = { sel: null };
  function redraw() { var el = document.querySelector('.om'); if (!el) return; var t = document.createElement('div'); t.innerHTML = html(); el.parentNode.replaceChild(t.firstChild, el); }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t || !t.closest('.om')) return; var b;
    if (t.closest('[data-streset]')) { setTimeout(redraw, 50); return; }
    /* om-snap-v1 (for PC checks, not shown): Alt+click on the map's title keeps every saved place in yagobi.ovsnap, Shift+click puts them back */
    if ((b = t.closest('.om-h b')) && (e.altKey || e.shiftKey)) { var KS = ['yagobi.ovgoal', 'yagobi.ovnote', 'yagobi.ovcap', 'yagobi.ovmine'], sn, oc0 = lj('yagobi.overlay', {}) || {};
      if (e.altKey) { sn = { at: Date.now(), place: oc0.place == null ? null : oc0.place, fx: oc0.fx == null ? null : oc0.fx, fy: oc0.fy == null ? null : oc0.fy, k: {} }; KS.forEach(function (k) { var v = null; try { v = localStorage.getItem(k); } catch (x) { } sn.k[k] = v; }); sj('yagobi.ovsnap', sn); b.textContent = '🗺️ 자리 보관함에 담았어요'; }
      else { sn = lj('yagobi.ovsnap', null); if (!sn || !sn.k) { b.textContent = '🗺️ 담아 둔 자리가 없어요'; return; } ['place', 'fx', 'fy'].forEach(function (k) { if (sn[k] == null) delete oc0[k]; else oc0[k] = sn[k]; }); sj('yagobi.overlay', oc0); KS.forEach(function (k) { try { if (sn.k[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, sn.k[k]); } catch (x) { } }); try { if (Y.ovApply) Y.ovApply(); } catch (x) { } setTimeout(function () { redraw(); var nb = document.querySelector('.om-h b'); if (nb) nb.textContent = '🗺️ 담아 둔 자리로 되돌렸어요'; }, 50); }
      return; }   /* place-keep-v1: the map shows the reset at once, with ↩ 내가 옮긴 자리 */
    if ((b = t.closest('[data-omoff]'))) { setOn(b.getAttribute('data-omoff'), false); redraw(); return; }
    if ((b = t.closest('[data-omon]'))) { setOn(b.getAttribute('data-omon'), true); S.sel = b.getAttribute('data-omon'); redraw(); return; }
    if ((b = t.closest('[data-omput]'))) { var p = b.getAttribute('data-omput').split('|'); save(p[0], p[1]); S.sel = p[0]; redraw(); return; }
    if ((b = t.closest('[data-omsel]'))) { S.sel = b.getAttribute('data-omsel'); redraw(); }
  });
  /* om-sync-v1 (Fable review 12-09): the switches above the map redraw the map */
  document.addEventListener('click', function (e) { var t = e.target; if (t && t.closest && t.closest('[data-gspl]') && document.querySelector('.om')) setTimeout(redraw, 50); });
  document.addEventListener('change', function (e) { var t = e.target; if (t && t.getAttribute && t.getAttribute('data-stovt') && document.querySelector('.om')) setTimeout(redraw, 0); });
  if (!document.getElementById('om-css')) {
    var st = document.createElement('style'); st.id = 'om-css';
    st.textContent = '.om-mods{font-size:12.5px;margin:2px 0 8px;color:var(--ink2,var(--uin33, #b8c6da))}.om-mods small{opacity:.75;margin-left:4px}.om{container-type:inline-size;border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin-top:10px}'
      + '.om-h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:8px}.om-h b{font-size:13.5px}.om-h small{color:var(--muted);font-size:12px}.om-h span{margin-left:auto;display:flex;gap:6px}'
      + '.om-g{display:grid;grid-template-columns:minmax(260px,420px) minmax(0,1fr);gap:14px;align-items:start}@container (max-width:640px){.om-g{grid-template-columns:1fr}}'
      + '.om-map{position:relative;aspect-ratio:16/9;border-radius:8px;background:linear-gradient(180deg,var(--uic5_8_1, #2c5a34),var(--uic5_7_0, #23492a));overflow:hidden;border:1px solid var(--line)}'
      + '.om-b{position:absolute;border-radius:4px;display:flex;align-items:center;justify-content:center;text-align:center;overflow:hidden}.om-b span{font-size:10px;line-height:1.15;padding:1px 3px;font-weight:700}/* om-lbl-v1 (tidy 12-13: short boxes cut labels) */.om-z,.om-w{overflow:visible}.om-z span,.om-w span{white-space:nowrap;background:rgba(0,0,0,.6);border-radius:3px;position:relative;z-index:1;pointer-events:none}'
      + '.om-z{background:repeating-linear-gradient(135deg,rgba(0,0,0,.45) 0 6px,rgba(0,0,0,.3) 6px 12px);color:var(--uin37, #e6e6e6);border:1px dashed rgba(255,255,255,.35)}'
      + '.om-w{cursor:pointer;color:#fff;border:2px solid #fff;background:rgba(var(--uic9_13_2r, 79, 143, 247), .75)}.om-cap{background:rgba(var(--uic1_13_2r, 229, 83, 61), .75)}.om-goal{background:rgba(var(--uic3_17_1r, 242, 193, 78), .55);color:var(--uin10, #222);border-style:dashed}.om-gs{background:rgba(var(--uic5_14_2r, 34, 197, 94), .7)}'
      + '.om-w.bad{border-color:var(--uic1_13_2, #ff4d4d);box-shadow:0 0 0 2px rgba(var(--uic1_13_2r, 255, 77, 77), .5)}.om-w.soft{border-color:var(--uic3_17_1, #f2c14e)}.om-z.soft{background:rgba(0,0,0,.28);border-style:dotted}.om-w.on{outline:2px solid var(--acc);outline-offset:1px;z-index:2}'
      + '.om-rows{display:grid;gap:6px}.om-r{display:grid;gap:4px;padding:6px 9px;border-radius:7px;background:rgba(var(--uin24r, 127, 127, 127), .08)}.om-r.on{background:rgba(var(--uin24r, 127, 127, 127), .16)}.om-r>b{font-size:12.5px;cursor:pointer}'
      + '.om-ch{display:flex;flex-wrap:wrap;gap:4px}.om-ch button,.om-ch i{font:inherit;font-size:12px;font-style:normal;padding:2px 8px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--ink);cursor:pointer}.om-ch .on{background:var(--acc);border-color:var(--acc);color:#fff}'
      + '.om-r em{font-style:normal;font-size:12px}.om-r em.ok{color:var(--ok,var(--uic5_14_1, #3bb273))}.om-r em.soft{color:var(--uic3_15_1, #e0a422)}.om-r em.bad{color:var(--uic1_14_2, #ff6b5b);display:flex;align-items:center;gap:6px;flex-wrap:wrap}.om-r em .primary{padding:1px 9px;font-size:12px}'
      + '.om-ch .om-off{margin-left:auto;border-color:rgba(var(--uic1_14_2r, 255, 107, 91), .6);color:var(--uic1_15_1, #ff8a7a);font-size:12px}.om-ch .om-off:hover{background:rgba(var(--uic1_14_2r, 255, 107, 91), .15)}.om-ch .om-onb{background:var(--acc);border-color:var(--acc);color:#fff;font-size:12px;font-weight:700}.om-ch .om-st{border:0;padding-left:0;color:var(--muted);cursor:default;font-size:12px}.om-r.off>b{opacity:.6;cursor:default}'
      + '.om-ch .om-mine{border-style:dashed;border-color:var(--acc)}'
      + '.om-note,.om-none{margin:2px 0 0;font-size:12px;color:var(--muted)}';
    document.head.appendChild(st);
  }
  Y.mods = Y.mods || {}; Y.mods.ovmap = { html: html, _rect: rectOf, _clash: clashes };
})();
