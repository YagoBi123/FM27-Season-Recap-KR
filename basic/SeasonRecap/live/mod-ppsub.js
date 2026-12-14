/* mod-ppsub.js — pp-sub-v1 (jacob 12-13 23:19 KST "왼쪽 밑 선수기록창에서 교체도 가능하게" → 23:24 KST "a,b 둘 다 가능하게는?").
 * Substitutions from the FM 위 선수 기록 판 (?overlay=1&pp=1), two ways in one panel:
 *   A  press one of our rows → a small list opens right under it: the 비서's best three from the bench (same sums as the app's
 *      🔁 교체 줄: position fit, 체력, sharpness, the score), '후보 전체' for the rest → pick one → 「보내기」. The panel keeps its width.
 *   B  「교체」 in the title strip → two columns (경기 중 · 후보): press one on each side to pair them, several pairs wait in a line,
 *      「N명 보내기」 sends them together (one stoppage, like FM's own make-all-changes). The panel widens only while B is open.
 * Rules (project): only with 🧪 실험 기능 › 경기 중 FM 조작 on (otherwise the panel stays view-only, nothing here loads);
 * never sent to a stopped FM (half-time / pause → the buttons go grey and say so; mod-subs.send() checks it again);
 * FM brings the man on at the next stoppage, the row shows '↑ 이름 대기' until he is on.
 * Sending, the waiting list, the goal-question hint and the 용병술 장부 are mod-subs.js (loaded here on first need, nothing new sent to FM). */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc, cleanName = Y.cleanName, isPP = /[?&]overlay=1/.test(location.search) && /[?&]pp=1/.test(location.search);
  var P = { out: null, sel: null, all: false, tab: false, so: null, si: null, q: [], msgAt: 0 };
  var POS = { GK: 'GK', SW: 'SW', CB: 'DC', LB: 'DL', RB: 'DR', LWB: 'WBL', RWB: 'WBR', CDM: 'DM', CM: 'MC', LM: 'ML', RM: 'MR', CAM: 'AMC', LW: 'AML', RW: 'AMR', ST: 'ST' };
  function ln(n) { try { return Y.lastName ? Y.lastName(cleanName(n)) : cleanName(n); } catch (e) { return String(n || ''); } }
  function fpos(p) { return POS[p] || p || '–'; }
  function ftc(v) { return v == null ? '' : v >= 84 ? 'g' : v >= 80 ? 'l' : v >= 70 ? 'y' : v >= 60 ? 'o' : 'r'; }   // FM's own 체력 colours (fm-col-v1)
  function labOn() { try { return localStorage.getItem('yagobi.lab.inmatch') === '1'; } catch (e) { return false; } }
  function redraw() { try { if (Y.ppOvRedraw) Y.ppOvRedraw(); } catch (e) { } }
  // in the panel's own window, mod-subs' "draw again" means this panel (the app's whole-page render has nothing to draw here)
  if (isPP) Y.rerender = redraw;
  function su() { return Y.mods && Y.mods.subs; }
  function matchOf(d) { return d && d.liveMatch && d.liveMatch.match; }
  function mineHome(d, m) { return m.mineHome != null ? !!m.mineHome : m.home === d.club; }
  // on for this tick: lab on, our match running (not over), mod-subs here
  function on(d) {
    if (!isPP || !labOn()) return false;
    var m = matchOf(d); if (!m || !m.live || m.done || /^FullTime$/i.test(m.period || '')) { reset(); return false; }
    try { if (Y.mcOver && Y.mcOver(m)) { reset(); return false; } } catch (e) { }
    if (!su()) { if (Y.loadMod) Y.loadMod('subs', redraw); return false; }
    try { if (su().prune) su().prune(m, mineHome(d, m)); } catch (e) { }   // sub-drop-v2: waiting subs are checked every tick, not only with the picker open
    return true;
  }
  function reset() { P.out = P.sel = P.so = P.si = null; P.q = []; P.tab = false; P.all = false; }
  function ctx(d) {
    var m = matchOf(d), S = su(); if (!m || !S) return null;
    var c = null; try { c = S.ctx(d, m, mineHome(d, m)); S._state.ctx = c; } catch (e) { return null; }
    var st = S._state, free = c.gSubs != null ? c.gSubs - c.pend : st.left != null ? st.left : 5 - c.used - c.pend;   // FM's count first; else what mod-subs last heard; else 5 minus used and waiting
    c.left = Math.max(0, free); c.stopK = S.stopWhy ? S.stopWhy(d) : (String(m.playing) === 'False' ? 'stop' : ''); c.stop = !!c.stopK; c.busy = !!st.sending;   // sub-stop-v2: the same check mod-subs.send() makes
    return c;
  }
  function why(c) { var S = su(); return c.stop ? ((S && S.stopKo && S.stopKo[c.stopK]) || 'FM이 멈춰 있어요 · 경기가 흐르면 보낼 수 있어요 (하프타임은 FM 교체 화면)') : c.busy ? '보내는 중…' : c.left <= 0 ? '이 경기 교체를 다 썼어요' : ''; }
  function fitTag(f) { return f >= 3 ? ['g', '같은 자리'] : f >= 2 ? ['', '같은 줄'] : f >= 1.2 ? ['', '비슷한 자리'] : f < 0 ? ['x', '다른 자리'] : ['', '']; }
  function pendFor(name) { var S = su(); if (!S) return null; var x = (S._state.pend || []).filter(function (y) { return cleanName(y.out) === name; })[0]; return x ? x.in : null; }

  // ── A: hooks the panel's table calls for each of our rows ──
  function rowAttr(p) {
    var n = cleanName(p.name); if (p._gone || p.red) return '';
    return ' data-ppsr="' + esc(n) + '"' + (P.out === n ? ' data-ppson="1"' : '');
  }
  function rowTag(p) {
    var n = cleanName(p.name), w = pendFor(n); if (w) return '<i class="pps-tg" title="' + esc(ln(w)) + ' 투입 대기 · FM이 경기가 다음에 멈출 때 바꿔요 · 취소는 FM 교체 화면에서">↑ ' + esc(ln(w)) + '</i>';
    var k = P.q.filter(function (x) { return x.out === n; })[0]; return k ? '<i class="pps-tg q" title="「교체」 탭의 보낼 목록">↑ ' + esc(ln(k.in)) + '</i>' : '';
  }
  function after(p, ncols, d) {
    var n = cleanName(p.name); if (P.out !== n) return '';
    var c = ctx(d), S = su(); if (!c || !S) return '';
    var me = c.on.filter(function (x) { return x.name === n; })[0];
    if (!me) { P.out = null; return ''; }
    var L = S.bench(c, n); if (!P.sel || !L.some(function (x) { return x.b.name === P.sel; })) P.sel = L[0] && L[0].b.name;
    var shown = P.all ? L : L.slice(0, 3), w = why(c);
    var rows = shown.map(function (x, i) { var b = x.b, t = fitTag(x.k.f); return '<button type="button" class="pps-po' + (b.name === P.sel ? ' on' : '') + '" data-ppsin="' + esc(b.name) + '"><span class="p">' + esc(fpos(b.pos)) + '</span><span class="n">' + esc(ln(b.name)) + (i === 0 ? '<em>추천</em>' : '') + '</span><span class="t ' + t[0] + '">' + esc(t[1]) + '</span><b class="fq' + ftc(b.cond) + '">' + (b.cond != null ? b.cond : '–') + '</b></button>'; }).join('');
    var go = P.sel && !w;
    return '<tr class="pps-pk"><td colspan="' + ncols + '"><div class="pps-pkb">'
      + '<div class="pps-pkh"><span>↓ ' + esc(ln(n)) + ' 대신 · <b>비서 추천</b></span><span>교체 ' + c.left + ' 남음</span></div>'
      + (L.length ? '<div class="pps-pl">' + rows + '</div>' : '<p class="pps-no">남은 후보가 없어요</p>')
      + (L.length > 3 ? '<button type="button" class="pps-more" data-ppsall="1">' + (P.all ? '추천 3명만 ▴' : '후보 전체 ' + L.length + '명 ▾') + '</button>' : '')
      + (w ? '<p class="pps-why">' + esc(w) + '</p>' : '')
      + '<div class="pps-go"><button type="button" class="y" data-ppsgo="1"' + (go ? '' : ' disabled') + '>' + (P.sel ? esc(ln(n)) + ' ↔ ' + esc(ln(P.sel)) + ' 보내기' : '보내기') + '</button><button type="button" data-ppsx="1">닫기</button></div>'
      + '</div></td></tr>';
  }

  // ── B: the 교체 tab (two columns + a line of pairs) ──
  function tabBtn() { return '<button type="button" class="pps-tb' + (P.tab ? ' on' : '') + '" data-ppstab="1" title="경기 중 · 후보를 나란히 보고 여러 명 한 번에">교체</button>'; }
  function body(d) {
    var c = ctx(d); if (!c) return '';
    var qo = {}, qi = {}; P.q = P.q.filter(function (x) { return c.on.some(function (p) { return p.name === x.out; }) && c.bench.some(function (b) { return b.name === x.in; }); });
    P.q.forEach(function (x) { qo[x.out] = x.in; qi[x.in] = x.out; });
    var room = c.left - P.q.length, w = why(c);
    var LINE = { GK: 0, SW: 1, CB: 1, LB: 1, RB: 1, LWB: 2, RWB: 2, CDM: 2, CM: 3, LM: 3, RM: 3, CAM: 4, LW: 4, RW: 4, ST: 5 }, rk = function (x) { return LINE[x.pos] != null ? LINE[x.pos] : 6; };
    var ord = {}; try { var m0 = matchOf(d), O = Y.mcOrder((mineHome(d, m0) ? m0.hMen : m0.aMen) || [], 16, d); (O.men || []).forEach(function (p, i) { ord[cleanName(p.name)] = i; }); } catch (e) { }   /* R-2: the table's own row order */
    var oi = function (x, i) { return ord[x.name] != null ? ord[x.name] : 100 + rk(x) * 20 + i; };
    var L = c.on.map(function (p, i) { return { p: p, k: oi(p, i) }; }).sort(function (a, b) { return a.k - b.k; }).map(function (x) { return x.p; }).map(function (p) { var dim = qo[p.name] || pendFor(p.name); return '<button type="button" class="pps-r' + (P.so === p.name ? ' out' : '') + (dim ? ' dim' : '') + '" data-ppso="' + esc(p.name) + '"' + (dim ? ' disabled' : '') + '><span class="p">' + esc(fpos(p.pos)) + '</span><span class="n">' + esc(ln(p.name)) + (p.inj ? '<i class="pps-inj">부상</i>' : p.yellow ? '<i class="pps-yc"></i>' : '') + '</span><b class="fq' + ftc(p.cond) + '">' + (p.cond != null ? p.cond : '–') + '</b></button>'; }).join('');
    var R = c.bench.map(function (b, i) { return { b: b, k: rk(b) * 100 + i }; }).sort(function (a, b) { return a.k - b.k; }).map(function (x) { return x.b; }).map(function (b) {   /* 후보: GK · 수비 · 미드 · 공격 */ var dim = qi[b.name]; return '<button type="button" class="pps-r' + (P.si === b.name ? ' in' : '') + (dim ? ' dim' : '') + '" data-ppsi="' + esc(b.name) + '"' + (dim ? ' disabled' : '') + '><span class="p">' + esc(fpos(b.pos)) + '</span><span class="n">' + esc(ln(b.name)) + '</span><b class="fq' + ftc(b.cond) + '">' + (b.cond != null ? b.cond : '–') + '</b></button>'; }).join('');
    var hint = w ? '' : (room <= 0 ? '보낼 목록이 남은 교체 수만큼 찼어요' : P.so ? '오른쪽에서 들어갈 선수를 누르세요' : P.si ? '왼쪽에서 나갈 선수를 누르세요' : '나갈 선수 · 들어갈 선수를 하나씩 누르면 짝이 돼요');
    return '<div class="pps-b"><div class="pps-cols"><div><div class="pps-ch"><span>경기 중</span><span>체력</span></div>' + L + '</div>'
      + '<div><div class="pps-ch"><span>후보</span><span>체력</span></div>' + (R || '<p class="pps-no">남은 후보가 없어요</p>') + '</div></div>'
      + '<div class="pps-qb">' + (P.q.length ? P.q.map(function (x, k) { return '<button type="button" class="pps-qi" data-ppsq="' + k + '" title="빼기"><span class="o">↓' + esc(ln(x.out)) + '</span> → <span class="i">↑' + esc(ln(x.in)) + '</span> ✕</button>'; }).join('') : (w ? '<span class="pps-hint w">' + esc(w) + '</span>' : '<span class="pps-hint">' + esc(hint) + '</span>'))
      + '<button type="button" class="pps-send" data-ppsgoall="1"' + (P.q.length && !w ? '' : ' disabled') + '>' + (P.q.length ? P.q.length + '명 보내기' : '보내기') + '</button></div>'
      + (w && P.q.length ? '<p class="pps-why pps-bw">' + esc(w) + '</p>' : '')   /* R-1: why the button is grey, beside it in amber */
      + '<div class="pps-ft"><span>교체 <b>' + c.left + '</b> 남음' + (P.q.length && !w ? ' · ' + esc(hint) : '') + '</span></div></div>';
  }
  // one quiet line under the table: what mod-subs said about the last send (10 s), or the waiting count
  function status() {
    var S = su(); if (!S) return ''; var st = S._state, t = '';
    if (st.sending) t = '<p class="pps-st run">교체 보내는 중…</p>';
    else if (st.last && P.msgAt && Date.now() - P.msgAt < 15000) t = '<p class="pps-st ' + (st.last.ok ? 'ok' : 'bad') + '">' + esc(st.last.text || '') + '</p>';   // only what this panel sent, for 15 s
    if ((st.pend || []).some(function (x) { return x.gAt != null; })) t += '<p class="pps-st ask">골 뒤 FM이 「전술 변경을 수행할까요?」 물으면 「예」 · 야고비가 보낸 교체예요</p>';
    return t ? '<div class="pps-sts">' + t + '</div>' : '';
  }
  function hot(root, add) { [].forEach.call(root.querySelectorAll('.ppt-ov > .pp-wrap, .pps-b, .pps-sts'), add); }   // our whole table (header included), the 교체 tab, the status lines: ≤ 3 of the exe's 8 spots
  function send(pairs) {
    var S = su(); if (!S || !pairs.length) return;
    P.msgAt = Date.now(); S._state.fromRec = P.fromRec ? 1 : 0;
    try { S.send(pairs.map(function (x) { return { out: x.out, in: x.in }; })); } catch (e) { }
    redraw();
  }

  document.addEventListener('click', function (e) {
    if (!isPP) return; var t = e.target, b = t.closest && t.closest('[data-ppsr],[data-ppsin],[data-ppsgo],[data-ppsx],[data-ppsall],[data-ppstab],[data-ppso],[data-ppsi],[data-ppsq],[data-ppsgoall],[data-pppick],[data-ppopp]');
    if (!b) return;
    if (b.hasAttribute('data-pppick') || b.hasAttribute('data-ppopp')) { P.tab = false; P.out = null; return; }   // the 항목 list / the other side: the panel's own buttons, B closes
    e.preventDefault(); if (b.disabled) return;
    var d = Y.state && Y.state.data;
    if (b.hasAttribute('data-ppstab')) { P.tab = !P.tab; P.out = null; P.so = P.si = null; try { if (Y.mods.pptab && Y.mods.pptab._S) Y.mods.pptab._S.pick = false; } catch (er) { } }
    else if (b.hasAttribute('data-ppsr')) { var n = b.getAttribute('data-ppsr'); P.out = P.out === n ? null : n; P.sel = null; P.all = false; }
    else if (b.hasAttribute('data-ppsin')) { P.sel = b.getAttribute('data-ppsin'); }
    else if (b.hasAttribute('data-ppsall')) { P.all = !P.all; }
    else if (b.hasAttribute('data-ppsx')) { P.out = null; }
    else if (b.hasAttribute('data-ppsgo')) { var c = d && ctx(d); if (!c || why(c) || !P.out || !P.sel) return; var top = su().bench(c, P.out).slice(0, 3).some(function (x) { return x.b.name === P.sel; }); P.fromRec = top; send([{ out: P.out, in: P.sel }]); P.out = null; }
    else if (b.hasAttribute('data-ppso') || b.hasAttribute('data-ppsi')) {
      if (b.hasAttribute('data-ppso')) { var o = b.getAttribute('data-ppso'); P.so = P.so === o ? null : o; } else { var i2 = b.getAttribute('data-ppsi'); P.si = P.si === i2 ? null : i2; }
      var c2 = d && ctx(d); if (P.so && P.si && c2 && P.q.length < c2.left) { P.q.push({ out: P.so, in: P.si }); P.so = P.si = null; }
    }
    else if (b.hasAttribute('data-ppsq')) { P.q.splice(+b.getAttribute('data-ppsq'), 1); }
    else if (b.hasAttribute('data-ppsgoall')) { var c3 = d && ctx(d); if (!c3 || why(c3) || !P.q.length) return; P.fromRec = false; send(P.q.slice()); P.q = []; P.tab = false; }
    redraw();
  }, true);
  document.addEventListener('keydown', function (e) { if (isPP && e.key === 'Escape' && (P.out || P.tab)) { P.out = null; P.tab = false; redraw(); } });

  var cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    var R = 'html.overlay #ovRoot.ppwin ', s = document.createElement('style'); s.id = 'ppsCss';
    s.textContent = [
      R + '.pp-t tr[data-ppsr]{cursor:pointer}' + R + '.pp-t tr[data-ppsr]:hover td{background:rgba(242,177,52,.07)}',
      R + '.pp-t tr[data-ppson] td{background:rgba(242,177,52,.10)!important;border-top:1px solid #f2b134}' + R + '.pp-t tr[data-ppson] td.c-pos{box-shadow:inset 3px 0 0 #f2b134;color:#f2b134}',
      R + '.pps-tg{display:inline-block;max-width:74px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:-3px;font-style:normal;font-size:10.5px;font-weight:800;color:#f2b134;border:1px solid rgba(242,177,52,.55);border-radius:2px;padding:0 4px;line-height:15px;margin-left:5px;vertical-align:1px}' + R + '.pps-tg.q{color:#cfcfcf;border-color:#555}',
      R + '.pps-pk td{padding:0!important;height:auto!important;background:#101010!important;border-top:0!important;text-align:left}',
      R + '.pps-pkb{border-left:3px solid #f2b134;border-bottom:1px solid #f2b134;padding:6px 8px 7px 9px;min-width:0}',
      R + '.pps-pkh{display:flex;justify-content:space-between;gap:10px;font-size:11.5px;color:#9a9a9a;font-weight:700;margin-bottom:4px;white-space:nowrap}' + R + '.pps-pkh b{color:#f2b134}',
      R + '.pps-po{display:grid;grid-template-columns:34px minmax(0,1fr) auto 28px;align-items:center;gap:6px;width:100%;height:26px;padding:0 6px;margin-top:2px;border:0;border-radius:2px;background:transparent;color:#ededed;font:inherit;font-size:12.5px;text-align:left;cursor:pointer}',
      R + '.pps-po:hover{background:#1e1e1e}' + R + '.pps-po.on{background:#2a2a2a;box-shadow:inset 2px 0 0 #f2b134}',
      R + '.pps-po .p,' + R + '.pps-r .p{color:#8a8a8a;font-size:11.5px;font-weight:600}' + R + '.pps-po .n,' + R + '.pps-r .n{font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      R + '.pps-po em{font-style:normal;font-size:10px;font-weight:800;background:#f2b134;color:#15100a;border-radius:2px;padding:0 4px;margin-left:5px;vertical-align:1px}',
      R + '.pps-po .t{font-size:11px;color:#9a9a9a;font-weight:600;white-space:nowrap}' + R + '.pps-po .t.g{color:#7fd49a}' + R + '.pps-po .t.x{color:#e9967a}',
      R + '.pps-po b,' + R + '.pps-r b{text-align:right;font-weight:800}',
      R + '.fqg{color:#5cc46a}' + R + '.fql{color:#b5d34a}' + R + '.fqy{color:#e8c547}' + R + '.fqo{color:#f08a3a}' + R + '.fqr{color:#e5675a}',
      R + '.pps-pl{max-height:170px;overflow-y:auto;scrollbar-width:thin}',   /* 후보 전체 (FM allows up to 12 on the bench) scrolls after six, so the panel stays under a 720-px screen */
      R + '.pps-more{display:block;border:0;background:none;color:#9a9a9a;font:inherit;font-size:11.5px;padding:4px 6px 0;cursor:pointer}' + R + '.pps-more:hover{color:#ededed}',
      R + '.pps-why,' + R + '.pps-sts,' + R + '.pps-ft>span{width:0;min-width:100%;box-sizing:border-box}',   /* notes wrap inside the width the table already has, never widen it */
      R + '.pps-why{margin:5px 0 0;font-size:11.5px;color:#e8c547;white-space:normal;line-height:1.35}',
      R + '.pps-no{margin:4px 6px;font-size:12px;color:#8a8a8a}',
      R + '.pps-go{display:flex;gap:6px;margin-top:6px}' + R + '.pps-go button{font:inherit;font-size:12px;font-weight:800;border:0;border-radius:2px;height:26px;padding:0 10px;cursor:pointer;background:#262626;color:#b4b4b4}',
      R + '.pps-go button.y{flex:1;background:#f2b134;color:#15100a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' + R + '.pps-go button:disabled,' + R + '.pps-send:disabled{background:#262626;color:#666;cursor:default}',
      R + '.pps-tb{font-size:11.5px}' + R + '.pp-btns button.pps-tb.on{background:#ededed;color:#111}',
      R + '.pps-b{min-width:420px}' + R + '.pps-cols{display:grid;grid-template-columns:1fr 1fr}' + R + '.pps-cols>div+div{border-left:1px solid #2a2a2a}',
      R + '.pps-ch{display:flex;justify-content:space-between;height:22px;align-items:center;padding:0 8px;background:#121212;color:#8a8a8a;font-size:11px;font-weight:800}',
      R + '.pps-r{display:grid;grid-template-columns:38px minmax(0,1fr) 28px;align-items:center;width:100%;height:25px;padding:0 8px;border:0;border-top:1px solid #1f1f1f;background:transparent;color:#ededed;font:inherit;font-size:12.5px;text-align:left;cursor:pointer}',
      R + '.pps-r:hover{background:#1e1e1e}' + R + '.pps-r.out{background:rgba(229,103,90,.16);box-shadow:inset 3px 0 0 #e5675a}' + R + '.pps-r.in{background:rgba(92,196,106,.16);box-shadow:inset 3px 0 0 #5cc46a}' + R + '.pps-r.dim{opacity:.38;cursor:default}',
      R + '.pps-inj{font-style:normal;font-size:10px;font-weight:800;background:#c75a2a;color:#fff;border-radius:2px;padding:0 4px;margin-left:5px;line-height:15px}' + R + '.pps-yc{display:inline-block;width:7px;height:10px;border-radius:1px;background:#f2c94c;margin-left:5px;vertical-align:-1px}',
      R + '.pps-qb{display:flex;align-items:center;flex-wrap:wrap;gap:5px;padding:6px 8px;border-top:1px solid #2a2a2a;background:#121212;font-size:12px;min-height:38px}',
      R + '.pps-qi{border:0;border-radius:2px;background:#242424;color:#ededed;font:inherit;font-size:12px;font-weight:700;padding:3px 7px;cursor:pointer}' + R + '.pps-qi .o{color:#e5675a}' + R + '.pps-qi .i{color:#5cc46a}',
      R + '.pps-hint{color:#9a9a9a;font-size:12px;flex:1;width:0;min-width:60%}' + R + '.pps-hint.w{color:#e8c547}' + R + '.pps-bw{margin:0;padding:0 8px 6px;background:#121212}',
      R + '.pps-send{margin-left:auto;border:0;border-radius:2px;background:#f2b134;color:#15100a;font:inherit;font-size:12px;font-weight:800;height:26px;padding:0 12px;cursor:pointer}',
      R + '.pps-ft{min-height:24px;display:flex;align-items:center;padding:3px 10px;line-height:1.35;font-size:12px;color:#8a8a8a;font-weight:700;border-top:1px solid #2a2a2a}' + R + '.pps-ft b{color:#ededed;margin:0 3px}',
      R + '.pps-st{margin:0;padding:5px 10px;font-size:12px;font-weight:700;border-top:1px solid #2a2a2a;line-height:1.35;max-width:420px}' + R + '.pps-st.ok{color:#7fd49a}' + R + '.pps-st.bad{color:#e9967a}' + R + '.pps-st.run{color:#9fd0ff}' + R + '.pps-st.ask{color:#f2b134}'
    ].join('\n');
    document.head.appendChild(s);
  }
  css();
  Y.mods.ppsub = { on: on, rowAttr: rowAttr, rowTag: rowTag, after: after, tabBtn: tabBtn, tabOn: function () { return P.tab; }, body: body, status: status, hot: hot, _P: P };
})();
