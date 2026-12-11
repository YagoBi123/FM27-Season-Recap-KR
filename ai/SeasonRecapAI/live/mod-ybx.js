/* Yagobi — 🎫 YagoBet 업그레이드 (yb-up-v1, jacob 12-12 "더더더업글 · 실제 카지노/온라인 베팅 학습" → 전부 A+B+C, "리밋을 두지마" → 보유의 50%)
   🧩 한 경기 조합 : 우리 경기 하나로 결과 · 총 골 · 우리 득점왕 골 · 무실점 중 2~4개. 같이 일어나기 쉬운 건 배당을 조금 깎아요. 킥오프 전(매치센터 ·
                    경기 날 한 장) 또는 경기 중 10분·무득점까지. 판정은 우리 경기 기록으로 (90분 + 연장, 승부차기는 무승부).
   ⚡ 다음 골은?   : 골이 나거나 하프타임 때 30초만 열리는 한 판 (85분 전까지). 우리 · 상대 · 더 안 나옴. 다음 점수 변화로 판정.
   🎯 스코어 6     : 라운드 6경기 (우리 경기 + 다른 5경기) 스코어 맞히기. 코인 안 걸어요. 정확 5점 · 결과 2점. 6개 다 정확 → 잭팟 5,000 Y코인.
                    팬 8명과 시즌 순위표.
   🚀 · ▲▼ · 팬 %  : 라운드마다 한 경기 부스트 ×1.2 (한 장에 한 번) · 처음 본 배당보다 오르내린 쪽 화살표 · 팬들이 고른 비율 (deco).
   Virtual Y코인 only, never real money. No pop-up, no sound: cards in 매치센터 / 경기 날 한 장 / 팬 채팅 🎯 예측 탭, chat lines, 🔔 lines.
   Money moves only through mod-fanchat's handle (shop · ybPay · fcSave), the stake is taken and saved when placed, every item settles once
   (done set first), replays never settle, only the window that keeps the store settles. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return; Y.mods = Y.mods || {}; if (Y.mods.ybx) return;
  var H = Y.ybx_; if (!H) return;
  var esc = Y.esc, PER = 1000, LB = ['홈승', '무', '원정승'], K = '|';
  var won = H.won, wonN = H.wonN;
  function S() { return H.shop(); }
  function D() { return Y.state && Y.state.data; }
  function day() { return H.day(); }
  function dn(x) { return H.dayN(x); }
  function hash(t) { var h = 0; t = String(t); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return Math.abs(h); }
  function rng(seed) { var x = hash(seed) || 1; return function () { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x7fffffff; }; }
  function odd(p) { return Math.max(1.05, Math.min(60, Math.round(0.92 / Math.max(0.01, p) * 100) / 100)); }
  function save(s) { s.rev = Date.now(); H.save(); }
  function on() { return !!(H.cfg().pred && !H.noPay()); }
  function pois(l, k) { var p = Math.exp(-l), t = p; for (var i = 1; i <= k; i++) { t *= l / i; p += t; } return p; }   // P(X ≤ k)

  // ── our match model (table + squad; plain numbers when FM gives no table: a cup tie against another league) ──
  function ourGame(d) {   // { id-day, opp, home, us row, them row, top scorer }
    var C = H.C(), m = d && d.liveMatch && d.liveMatch.match, nx = H.nextAny(d), T = (d && d.table) || [];
    var me = T.filter(function (r) { return r.mine; })[0], live = !!(m && m.live && C && C.id);
    var opp = live ? (C.ctx && C.ctx.osFull) || (m.home === d.club ? m.away : m.home) : nx && nx.opp, home = live ? (m.mineHome != null ? !!m.mineHome : m.home === d.club) : !!(nx && nx.home);
    var op = T.filter(function (r) { return !r.mine && (r.team === opp || H.short(r.team) === H.short(opp || '')); })[0];
    var sq = (d.squad || []).filter(function (p) { return p && !p.injured && (p.apps || 0) >= 3 && (p.goals || 0) > 0; }).sort(function (a, b) { return (b.goals || 0) - (a.goals || 0); })[0];
    return { day: live ? String(m.date || '').slice(0, 10) : nx ? String(nx.date).slice(0, 10) : '', opp: opp || '', home: home, me: me, op: op, top: sq || null, live: live, nx: nx };
  }
  function mus(g) { var pg = function (r, k) { return r && r.played ? (r[k] || 0) / r.played : null; };
    var a = pg(g.me, 'gf'), b = pg(g.op, 'ga'), c = pg(g.op, 'gf'), e = pg(g.me, 'ga'), base = 1.3;
    var u = ((a != null ? a : base) + (b != null ? b : base)) / 2 + (g.home ? 0.12 : -0.05), t = ((c != null ? c : base) + (e != null ? e : base)) / 2 + (g.home ? -0.05 : 0.12);
    return { u: Math.max(0.35, Math.min(3.2, u)), t: Math.max(0.3, Math.min(3.2, t)) }; }
  // the markets: R 결과 (w d l from our side) · G 총 골 2.5 (o over, u under) · S 득점 (1 골, 2 두 골+) · CS 무실점 (y n)
  function markets(d) {
    var g = ourGame(d); if (!g.day || !g.opp) return null; var M = mus(g), R;
    if (g.me && g.op) { var o3 = H.odd3(g.home ? g.me : g.op, g.home ? g.op : g.me); R = g.home ? { w: o3[0], d: o3[1], l: o3[2] } : { w: o3[2], d: o3[1], l: o3[0] }; }
    else R = { w: g.home ? 2.2 : 2.9, d: 3.25, l: g.home ? 3.1 : 2.3 };
    var lam = M.u + M.t, pO = 1 - pois(lam, 2), cs = Math.exp(-M.t), x = { R: R, G: { o: odd(pO), u: odd(1 - pO) }, CS: { y: odd(cs), n: odd(1 - cs) }, g: g, M: M };
    if (g.top) { var gpg = Math.max(0.08, Math.min(1.2, (g.top.goals || 0) / Math.max(1, g.top.apps || 1))) * 0.95; x.S = { 1: odd(1 - Math.exp(-gpg)), 2: odd(1 - Math.exp(-gpg) * (1 + gpg)) }; x.top = g.top.name; }
    return x; }
  var MK_L = { R: { w: '승', d: '무', l: '패' }, G: { o: '2.5 위', u: '2.5 아래' }, S: { 1: '골', 2: '2골+' }, CS: { y: '무실점', n: '실점' } };
  function legName(l, top, us, op) { return l.m === 'R' ? (l.k === 'w' ? us + ' 승' : l.k === 'l' ? op + ' 승' : '무승부') : l.m === 'G' ? '총 골 ' + MK_L.G[l.k] : l.m === 'S' ? H.short(top || '') + ' ' + MK_L.S[l.k] : l.k === 'y' ? '무실점' : '실점 있음'; }
  // correlation: these come together more often than the product says → a little off (real bet builders price the same game this way)
  function bOdds(legs) { var o = 1, h = {}; legs.forEach(function (l) { o *= l.o; h[l.m] = l.k; });
    var f = 1; if (h.R === 'w' && h.G === 'o') f *= 0.95; if (h.R === 'w' && h.CS === 'y') f *= 0.88; if (h.R === 'w' && h.S) f *= 0.92; if (h.G === 'o' && h.S) f *= 0.94; if (h.G === 'u' && h.CS === 'y') f *= 0.9; if (h.R === 'd' && h.G === 'u') f *= 0.9;
    return Math.max(1.05, Math.round(o * f * 100) / 100); }
  function bBad(h) { return (h.R === 'l' && h.CS === 'y') || (h.R === 'd' && h.S === '2' && h.CS === 'y' && h.G === 'u'); }   // 지면서 무실점 can't happen; 무승부·무실점·2.5 아래 with 두 골 = 2-2 at least, so it can't happen either
  var UB = { p: {}, amt: 0 };   // what is picked, not placed yet

  // the slip: s.ybB = { id ('pre|day' until our kick-off), day, opp, top, legs [{m,k,o}], amt, odds, at, done, res w/l/v, win }
  function bCur() { var s = S(); return s && s.ybB || null; }
  function bOpen(d) { if (!on()) return false; var g = ourGame(d), C = H.C(); if (!g.day) return false;
    if (g.live) return !!(C && !C.over && !C.rep && C.snap && (C.snap.min || 0) <= 10 && !(C.snap.us + C.snap.ts));
    return !!(g.nx && dn(g.nx.date) >= dn(day())); }
  function bPlace() {
    var d = D(); H.merge(); var s = S(), x = markets(d); if (!s || !x || !bOpen(d)) return; var B0 = bCur(); if (B0 && !B0.done) return;
    var legs = []; Object.keys(UB.p).forEach(function (m) { var k = UB.p[m], o = x[m] && x[m][k]; if (o) legs.push({ m: m, k: k, o: o }); });
    var h = {}; legs.forEach(function (l) { h[l.m] = l.k; }); if (legs.length < 2 || bBad(h)) return;
    var amt = Math.min(UB.amt, H.cap()); if (!(amt >= 1000)) return; var C = H.C(), g = x.g;
    s.spent += amt; s.ybB = { id: g.live && C ? C.id : 'pre|' + g.day, day: g.day, opp: g.opp, us: (d.club || ''), top: x.top || '', legs: legs, amt: amt, odds: bOdds(legs), at: Date.now(), done: 0 };
    UB = { p: {}, amt: 0 }; save(s);
    if (g.live && C) H.sys('🧩 감독님 한 경기 조합 ' + legs.length + '개 · ×' + s.ybB.odds.toFixed(2), 300); }
  function bCanX(d, B) { return !!(B && !B.done && /^pre\|/.test(B.id) && !H.live(d) && dn(day()) <= dn(B.day)); }
  function bCancel() { var d = D(); H.merge(); var s = S(), B = bCur(); if (!s || !bCanX(d, B)) return; s.spent = Math.max(0, s.spent - B.amt); B.done = 1; B.res = 'x'; B.win = 0; save(s); }
  function bAdopt(B) { var C = H.C(); if (!B || B.done || !/^pre\|/.test(B.id) || !C || C.rep || C.over || !C.id) return false; if (Math.abs(dn(C.id.slice(0, 10)) - dn(B.day)) > 864e5 / 2) return false; B.id = C.id; return true; }
  function scorerGoals(name) { var C = H.C(), sn = C && C.snap; if (!sn || !name) return 0; var L = (sn.men || []).filter(function (p) { return p && p.name === name; })[0]; if (L && L.goals != null) return +L.goals || 0;
    var ln = H.last(name), n = 0; (sn.gl || []).forEach(function (g) { if (g && H.last(g.who || '') === ln) n++; }); return n; }
  function bSettle(sn, B, s) {
    var us = +sn.us || 0, ts = +sn.ts || 0, r = us > ts ? 'w' : us < ts ? 'l' : 'd', lost = false, all = true;
    B.legs.forEach(function (l) { var ok = l.m === 'R' ? l.k === r : l.m === 'G' ? (l.k === 'o' ? us + ts >= 3 : us + ts <= 2) : l.m === 'CS' ? (l.k === 'y' ? ts === 0 : ts > 0) : l.m === 'S' ? scorerGoals(B.top) >= (+l.k || 1) : false;
      l.r = ok ? 'w' : 'l'; if (!ok) lost = true; });
    B.done = 1; B.sc = us + '-' + ts;
    if (lost) { B.res = 'l'; B.win = 0; } else { B.res = 'w'; B.win = Math.round(B.amt * (B.odds - 1) / 1000) * 1000; s.spent = Math.max(0, s.spent - B.amt); H.pay(s, B.win); }
    statAdd(s, 'b', B.res, B.amt, B.win); save(s);
    H.sys(B.res === 'w' ? '🧩 한 경기 조합 적중! ×' + B.odds.toFixed(2) + ' · +' + won(B.win) : '🧩 한 경기 조합 빗나감 · ' + B.legs.filter(function (l) { return l.r === 'l'; }).map(function (l) { return legName(l, B.top, H.short(B.us), H.short(B.opp)); }).join(' · '), 1800);
    if (B.res === 'w') H.bet('hit', { legs: B.legs.length, odds: B.odds, coins: Math.round(B.win / PER), picks: B.legs.map(function (l) { return legName(l, B.top, H.short(B.us), H.short(B.opp)); }) }); }
  function bHtml(d, where) {
    if (!on()) return ''; var s = S(), B = bCur(), x = markets(d); if (!s) return '';
    var g = x ? x.g : ourGame(d), us = H.short(d.club || '우리'), op = H.short((B && B.opp) || (g && g.opp) || '상대');
    var hd = function (t) { return '<div class="fpt-hd"><b class="ybet" title="YagoBet · Y코인으로 결과 맞히기 (진짜 돈 아님)">Yago<span>Bet</span></b><small>' + t + '</small></div>'; };
    var resH = '';
    if (B && (!B.done || (B.res !== 'x' && dn(day()) - dn(B.day) <= 2 * 864e5)) && (!x || B.day === g.day || B.done)) {
      var rows = B.legs.map(function (l) { var st = l.r === 'w' ? '✅' : l.r === 'l' ? '❌' : B.done ? '⏹' : '⏳'; return '<div class="fpt-sl"><span>' + st + ' ' + esc(legName(l, B.top, us, op)) + '</span><em>×' + l.o.toFixed(2) + '</em></div>'; }).join('');
      var res = B.done ? (B.res === 'w' ? '적중! +' + won(B.win) : B.res === 'v' ? '경기를 못 읽어 돌려받았어요' : '빗나감' + (B.sc ? ' · ' + B.sc : '')) : '진행 중 · 맞히면 +' + won(Math.round(B.amt * (B.odds - 1) / 1000) * 1000);
      resH = '<div class="' + 'fpt-box ybx-b">' + hd('🧩 한 경기 조합 · ' + esc(us) + ' vs ' + esc(H.short(B.opp || op)) + ' · ×' + B.odds.toFixed(2) + ' · ' + won(B.amt)) + rows + '<div class="fpt-res' + (B.res === 'w' ? ' hit' : '') + '">' + res + '</div>' + (bCanX(d, B) ? '<button type="button" class="fpt-x" data-ybxbx="1">취소 · 킥오프 전이라 ' + won(B.amt) + ' 다 돌려받아요</button>' : '') + '</div>';
      if (!B.done || B.day === g.day || !x || !bOpen(d)) return resH;   // a finished slip of an earlier match stays on top of the next match's picker
    }
    if (!x || !bOpen(d) || (B && !B.done)) return resH; var opN = H.short(g.opp || '상대');
    var h = {}; Object.keys(UB.p).forEach(function (m) { h[m] = UB.p[m]; });
    var row = function (m, lab, keys, sub) { if (!x[m]) return ''; return '<div class="fpt-fx"><span class="fpt-t">' + lab + (sub ? ' <em>' + esc(sub) + '</em>' : '') + '</span><span class="fpt-oc">' + keys.map(function (k) { var tmp = JSON.parse(JSON.stringify(h)); tmp[m] = k; var bad = bBad(tmp);
      return '<button type="button" class="' + (h[m] === k ? 'on' : '') + '" data-ybxb="' + m + '#' + k + '"' + (bad ? ' disabled title="같이 일어날 수 없어요"' : '') + '>' + esc(m === 'R' ? (k === 'w' ? us + ' 승' : k === 'l' ? opN + ' 승' : '무') : m === 'S' ? MK_L.S[k] : MK_L[m][k]) + '<b>' + x[m][k].toFixed(2) + '</b></button>'; }).join('') + '</span></div>'; };
    var tp = g.top, legs = []; Object.keys(h).forEach(function (m) { if (x[m] && x[m][h[m]]) legs.push({ m: m, k: h[m], o: x[m][h[m]] }); });
    var od = legs.length >= 2 ? bOdds(legs) : 0, raw = legs.reduce(function (a, l) { return a * l.o; }, 1), cap = H.cap();
    var chips = H.chips().map(function (v) { return '<button type="button" class="fp-a' + (UB.amt === v ? ' on' : '') + '" data-ybxba="' + v + '">' + (v === cap ? '최대 ' : '') + won(v) + '</button>'; }).join('');
    var ok = legs.length >= 2 && UB.amt >= 1000 && UB.amt <= cap;
    return resH + '<div class="' + 'fpt-box ybx-b">' + hd('🧩 한 경기 조합 · ' + esc(us) + ' vs ' + esc(opN) + ' · 2~4개 · ' + (g.live ? '10분·무득점까지' : '킥오프 전까지'))
      + row('R', '결과', ['w', 'd', 'l']) + row('G', '총 골', ['u', 'o'], '예상 ' + (x.M.u + x.M.t).toFixed(1) + '골') + (tp ? row('S', '득점 · ' + esc(H.short(tp.name)), ['1', '2'], (tp.apps || 0) + '경기 ' + (tp.goals || 0) + '골') : '') + row('CS', '무실점', ['y', 'n'])
      + (legs.length >= 2 ? '<div class="fpt-tot"><span>' + legs.length + '개 묶음' + (od < raw - 0.01 ? ' <small>같이 일어나기 쉬워 −' + Math.round((1 - od / raw) * 100) + '%</small>' : '') + '</span><b>×' + od.toFixed(2) + '</b></div>' : '<div class="fpt-tot"><span>2개 이상 고르면 배당이 곱해져요</span></div>')
      + '<div class="fp-am"><span>걸 금액 <small>보유 ' + won(H.wallet()) + ' · 한 장은 보유의 절반까지</small></span><div>' + chips + '</div></div>'
      + '<button type="button" class="primary fp-go" data-ybxbgo="1"' + (ok ? '' : ' disabled') + '>' + (ok ? '🧩 ' + won(UB.amt) + ' 걸기 · 맞히면 +' + won(Math.round(UB.amt * (od - 1) / 1000) * 1000) : legs.length < 2 ? '골라 주세요' : '금액을 골라 주세요') + '</button></div>';
  }

  // ── ⚡ 다음 골은? (s.ybN = the one open pick: { id, side u/t/n, amt, o, bu, bt, at }) ──
  var NG_MS = 30000;
  function ngOdds(sn) { var mn = Math.max(1, sn.min || 0), rU = Math.max(0.006, ((sn.xg || 0) / Math.max(10, mn)) * 0.5 + 0.0145 * 0.5), rT = Math.max(0.006, ((sn.oxg || 0) / Math.max(10, mn)) * 0.5 + 0.0145 * 0.5);
    var R = Math.max(2, 93 - mn), p0 = Math.exp(-(rU + rT) * R), pu = rU / (rU + rT) * (1 - p0), pt = rT / (rU + rT) * (1 - p0); return { u: odd(pu), t: odd(pt), n: odd(p0) }; }
  function ngWin() { var C = H.C(); return C && C.ngW && Date.now() - C.ngW.at < NG_MS ? C.ngW : null; }
  function ngTick() { var C = H.C(), sn = C && C.snap; if (!C || !sn || C.over || C.rep || !on()) return; var tot = (sn.us || 0) + (sn.ts || 0), mn = sn.min || 0;
    if (C.ngTot == null) { C.ngTot = tot; return; }
    var why = tot !== C.ngTot ? 'goal' : (mn >= 45 && mn <= 47 && !C.ngHT) ? 'ht' : ''; C.ngTot = tot; if (why === 'ht') C.ngHT = 1;
    if (!why || mn >= 85) return; var o = ngOdds(sn); C.ngW = { at: Date.now(), o: o, bu: sn.us || 0, bt: sn.ts || 0, k: why };
    var am = ngAmt();
    H.sys('⚡ 다음 골은? 30초 · <button type="button" class="fc-plink" data-ybng="u">' + esc(C.ctx.cs) + ' ' + o.u.toFixed(2) + '</button> <button type="button" class="fc-plink" data-ybng="t">' + esc(C.ctx.os) + ' ' + o.t.toFixed(2) + '</button> <button type="button" class="fc-plink" data-ybng="n">더 안 나옴 ' + o.n.toFixed(2) + '</button> · ' + won(am), 1200); }
  var NG_AMT = 0;
  function ngAmt() { var c = H.chips(); if (NG_AMT && NG_AMT <= H.cap()) return NG_AMT; return c[0] || 0; }
  function ngPlace(side) { var C = H.C(), W = ngWin(); H.merge(); var s = S(); if (!s || !W || !C || s.ybN || !on() || C.rep) return 'closed'; var amt = Math.min(ngAmt(), H.cap()); if (!(amt >= 1000)) return 'money';
    s.spent += amt; s.ybN = { id: C.id, side: side, amt: amt, o: W.o[side], bu: W.bu, bt: W.bt, at: Date.now() }; save(s);
    H.sys('⚡ 다음 골 · 감독님 ' + (side === 'u' ? esc(C.ctx.cs) : side === 't' ? esc(C.ctx.os) : '더 안 나옴') + ' ' + won(amt) + ' · ×' + W.o[side].toFixed(2), 200); return 'ok'; }
  function ngSettle(N, s, kind, us, ts) {   // kind: 'u' / 't' / 'n' (no more goals) / 'v' (can't tell)
    var hit = kind === N.side; s.ybN = null;
    if (kind === 'v') { s.spent = Math.max(0, s.spent - N.amt); statAdd(s, 'n', 'v', N.amt, 0); save(s); return; }
    var win = hit ? Math.round(N.amt * (N.o - 1) / 1000) * 1000 : 0; if (hit) { s.spent = Math.max(0, s.spent - N.amt); H.pay(s, win); }
    statAdd(s, 'n', hit ? 'w' : 'l', N.amt, win); save(s);
    H.sys('⚡ 다음 골 ' + (hit ? '적중 +' + won(win) : '빗나감'), 900); }
  function ngCheck() { var s = S(), N = s && s.ybN, C = H.C(); if (!N) return; if (!C || C.id !== N.id) { if (C && C.id && C.id !== N.id) ngSettle(N, s, 'v'); return; }
    if (C.rep) return; var sn = C.snap; if (!sn) return; var du = (sn.us || 0) - N.bu, dt = (sn.ts || 0) - N.bt;
    if (du > 0 && dt > 0) ngSettle(N, s, 'v'); else if (du > 0) ngSettle(N, s, 'u'); else if (dt > 0) ngSettle(N, s, 't'); }

  // ── 🎯 스코어 6 (no coins): s.ybS6[round] = { g: [{h,a,d,us}], p: {key:[x,y]}, at, done, pts, ex, rs, res {key:[x,y]} } ──
  var S6_JACK = 5000000;
  function s6Games(d) { var nx = H.next(d); if (!nx) return null; var T = d.table || [], me = T.filter(function (r) { return r.mine; })[0], cl = (me && me.team) || d.club;
    var ours = { h: nx.home ? cl : nx.opp, a: nx.home ? nx.opp : cl, d: String(nx.date).slice(0, 10), us: 1 }; var G = H.games(d).slice(0, 5).map(function (g) { return { h: g.h, a: g.a, d: g.d }; });
    if (G.length < 3) return null; return { rk: ours.d, g: [ours].concat(G) }; }
  function s6Key(x) { return x.h + K + x.a; }
  function s6Lock(d, R) { if (!R) return true; var td = dn(day()), ourD = dn(R.rk); if (H.live(d)) return true; return R.g.some(function (x) { var xd = dn(x.d); return xd < td || (xd === td && !(xd === ourD)); }) || td > ourD; }
  var U6 = {};
  function s6Html(d, where) {
    if (!on()) return ''; var s = S(); if (!s) return ''; var R = s6Games(d), A = s.ybS6 || {}, past = Object.keys(A).filter(function (k) { return A[k].done && dn(day()) - dn(k) <= 3 * 864e5; }).sort().pop();
    var hd = function (t) { return '<div class="fpt-hd"><b class="ybet">Yago<span>Bet</span></b><small>' + t + '</small></div>'; };
    var lg = s6League(s); var lgH = lg ? '<div class="ybx-lg">' + lg.slice(0, 5).map(function (r, i) { return '<span class="' + (r.me ? 'me' : '') + '">' + (i + 1) + ' ' + esc(r.n) + ' <b>' + r.p + '</b></span>'; }).join('') + '</div>' : '';
    if (past && (!R || A[R.rk] == null || !R)) { var P = A[past]; return '<div class="' + 'fpt-box ybx-6">' + hd('🎯 스코어 6 · ' + past.slice(5).replace('-', '/') + ' 라운드 결과 · ' + P.pts + '점' + (P.jack ? ' · 🎉 잭팟 +' + won(S6_JACK) : '')) + P.g.map(function (x) { var k = s6Key(x), p = P.p[k], r = P.res && P.res[k]; var pt = !p || !r ? 0 : p[0] === r[0] && p[1] === r[1] ? 5 : Math.sign(p[0] - p[1]) === Math.sign(r[0] - r[1]) ? 2 : 0;
      return '<div class="fpt-sl"><span>' + esc(H.short(x.h)) + ' <i>' + (r ? r[0] + '-' + r[1] : '–') + '</i> ' + esc(H.short(x.a)) + ' · 내 예측 ' + (p ? p[0] + '-' + p[1] : '–') + '</span><em>' + (r ? '+' + pt : '…') + '</em></div>'; }).join('') + lgH + '</div>'; }
    if (!R) return ''; var cur = A[R.rk]; if (cur && cur.g) R = { rk: R.rk, g: cur.g }; var lock = s6Lock(d, R), mine = cur ? cur.p : null;   // the games as they were sent (FM drops a game from the list once it starts)
    var p6 = U6[R.rk] || (U6[R.rk] = JSON.parse(JSON.stringify(mine || {})));
    var nm = H.nm(R.g.reduce(function (o, x) { return o.concat([x.h, x.a]); }, []));
    var rows = R.g.map(function (x, i) { var k = s6Key(x), v = p6[k] || null, sv = cur && cur.res && cur.res[k];
      var st = function (j) { return lock ? '<b>' + (v ? v[j] : '–') + '</b>' : '<button type="button" data-ybs6="' + i + '#' + j + '#-">−</button><b>' + (v ? v[j] : '–') + '</b><button type="button" data-ybs6="' + i + '#' + j + '#+">+</button>'; };
      return '<div class="fpt-fx ybx-s6r' + (x.us ? ' us' : '') + '"><span class="fpt-t">' + nm(x.h) + ' <i>vs</i> ' + nm(x.a) + (sv ? ' <em>결과 ' + sv[0] + '-' + sv[1] + '</em>' : '') + '</span><span class="ybx-st">' + st(0) + '<i>:</i>' + st(1) + '</span></div>'; }).join('');
    var full = R.g.every(function (x) { return p6[s6Key(x)]; }), same = cur && JSON.stringify(cur.p) === JSON.stringify(p6);
    return '<div class="' + 'fpt-box ybx-6">' + hd('🎯 스코어 6 · 무료 · ' + (lock ? '마감' : '킥오프 전까지')) + '<div class="ybx-6r">정확 <b>5점</b> · 결과 <b>2점</b> · 6개 다 정확하면 <b>잭팟 ' + wonN(S6_JACK) + '</b></div>' + rows
      + (lock ? (cur ? '<div class="fpt-res">제출했어요 · 결과를 기다려요</div>' : '<div class="fpt-res">이번 라운드는 마감됐어요</div>') : '<button type="button" class="primary fp-go" data-ybs6go="' + esc(R.rk) + '"' + (full && !same ? '' : ' disabled') + '>' + (!full ? '6경기 스코어를 다 골라 주세요' : same ? '제출했어요 · 킥오프 전까지 바꿀 수 있어요' : cur ? '🎯 고친 예측 다시 제출 (무료)' : '🎯 제출 (무료)') + '</button>') + lgH + '</div>';
  }
  function s6R(d) { var R = s6Games(d), s = S(), cur = R && s && s.ybS6 && s.ybS6[R.rk]; return cur && cur.g ? { rk: R.rk, g: cur.g } : R; }
  function s6Step(v) { var d = D(), R = s6R(d); if (!R || s6Lock(d, R)) return; var a = v.split('#'), i = +a[0], j = +a[1], x = R.g[i]; if (!x) return; var k = s6Key(x), p6 = U6[R.rk] = U6[R.rk] || {}, c = p6[k] || [0, 0]; c = c.slice(); c[j] = Math.max(0, Math.min(9, c[j] + (a[2] === '+' ? 1 : -1))); p6[k] = c; }
  function s6Submit(rk) { var d = D(); H.merge(); var R = s6R(d); var s = S(); if (!s || !R || R.rk !== rk || s6Lock(d, R)) return; var p6 = U6[rk] || {}; if (!R.g.every(function (x) { return p6[s6Key(x)]; })) return;
    s.ybS6 = s.ybS6 || {}; var o = s.ybS6[rk]; if (o && o.done) return; s.ybS6[rk] = { g: R.g, p: JSON.parse(JSON.stringify(p6)), at: Date.now(), done: 0, sea: H.sea() };
    Object.keys(s.ybS6).forEach(function (k) { if (dn(k) && dn(day()) - dn(k) > 60 * 864e5) delete s.ybS6[k]; }); save(s); }
  function s6Settle(d, ourSn) {   // ours from the match, the rest from the round list; 5 days past with no result = 0 for that game
    var s = S(); if (!s || !s.ybS6) return; var M = H.rf(d), td = dn(day()), C = H.C();
    Object.keys(s.ybS6).forEach(function (rk) { var P = s.ybS6[rk]; if (!P || P.done) return; P.res = P.res || {}; var ch = 0;
      P.g.forEach(function (x) { var k = s6Key(x); if (P.res[k]) return;
        if (x.us && ourSn && C && Math.abs(dn(String(C.id).slice(0, 10)) - dn(x.d)) <= 864e5) { var mh = H.short(x.h) === H.short(C.ctx.cs) || x.h === d.club; P.res[k] = mh ? [ourSn.us, ourSn.ts] : [ourSn.ts, ourSn.us]; ch = 1; return; }
        Object.keys(M).forEach(function (q) { var y = M[q]; if (y.r && y.h === x.h && y.a === x.a && Math.abs(dn(y.d) - dn(x.d)) <= 3 * 864e5) { P.res[k] = [+y.hs || 0, +y['as'] || 0]; ch = 1; } }); });
      var left = P.g.filter(function (x) { return !P.res[s6Key(x)]; }), late = td && td - dn(rk) > 5 * 864e5;
      if (left.length && !late) { if (ch) save(s); return; }
      var pts = 0, ex = 0, rs = 0; P.g.forEach(function (x) { var k = s6Key(x), p = P.p[k], r = P.res[k]; if (!p || !r) return; if (p[0] === r[0] && p[1] === r[1]) { pts += 5; ex++; } else if (Math.sign(p[0] - p[1]) === Math.sign(r[0] - r[1])) { pts += 2; rs++; } });
      P.done = 1; P.pts = pts; P.ex = ex; P.rs = rs; if (ex === P.g.length && !H.noPay()) { P.jack = 1; H.pay(s, S6_JACK); }
      var L = s6LeagueRaw(s, P.sea || H.sea()); L.me += pts; L.n++; L.fans = L.fans || {}; s6Fans(s).forEach(function (f) { L.fans[f] = (L.fans[f] || 0) + s6FanPts(f, rk, P.g.length); });
      statAdd(s, 's', P.jack ? 'j' : 'w', 0, P.jack ? S6_JACK : 0); save(s);
      try { if (Y.onNote) Y.onNote('🎯', '스코어 6 · ' + rk.slice(5).replace('-', '/') + ' 라운드 ' + pts + '점' + (P.jack ? ' · 🎉 잭팟!' : ''), '정확 ' + ex + '개 · 결과 ' + rs + '개' + (P.jack ? ' · +' + wonN(S6_JACK) + ' ' + H.cur.name + ' 지갑으로' : ''), ''); } catch (e) { } }); }
  function s6Fans(s) { var L = H.plFans(); return (L && L.length ? L : ['밸리퍼레이드', '반탐스', '클라렛앤앰버', '원정석지킴이', '노스스탠드', '우리동네구단', '버스타고원정', '오늘도직관']).slice(0, 8); }
  function s6FanPts(f, rk, n) { var r = rng(f + '|' + rk), sk = 0.75 + (hash(f) % 5) * 0.12, p = 0; for (var i = 0; i < n; i++) { var q = r(); if (q < 0.09 * sk) p += 5; else if (q < 0.5 * sk) p += 2; } return p; }
  function s6LeagueRaw(s, sea) { s.ybS6L = s.ybS6L || {}; var L = s.ybS6L[sea]; if (!L) { L = s.ybS6L[sea] = { me: 0, n: 0, fans: {} }; Object.keys(s.ybS6L).sort().slice(0, -4).forEach(function (k) { delete s.ybS6L[k]; }); } return L; }
  function s6League(s) { var L = s.ybS6L && s.ybS6L[H.sea()]; if (!L || !L.n) return null; var rows = [{ n: '감독 (나)', p: L.me, me: 1 }].concat(Object.keys(L.fans || {}).map(function (f) { return { n: f, p: L.fans[f] }; })); return rows.sort(function (a, b) { return b.p - a.p || (b.me ? 1 : 0) - (a.me ? 1 : 0); }); }

  // ── 🚀 · ▲▼ · 팬 % on a list of games {key,h,a,o[3]} (round key rk) ──
  function deco(G, rk) { if (!G || !G.length || !on()) return G; var s = S(); rk = String(rk || '').slice(0, 10);
    var best = null, bv = 1e18; G.forEach(function (g) { var v = hash(g.key + '|' + rk); if (v < bv) { bv = v; best = g; } });
    var OD = s ? (s.ybOd = s.ybOd || {}) : {}, R = OD[rk] = OD[rk] || {}, put = 0;
    G.forEach(function (g) { var o = g.o.slice();
      if (R[g.key]) { g.ar = o.map(function (v, k) { var a = R[g.key][k]; return Math.abs(v - a) >= 0.05 ? (v > a ? 1 : -1) : 0; }); } else { R[g.key] = o; put = 1; }
      var pp = o.map(function (v) { return Math.pow(1 / v, 1.4); }), t = pp.reduce(function (a, b) { return a + b; }, 0), r = rng(g.key + rk), pc = pp.map(function (v) { return v / t * 100 + (r() - 0.5) * 10; }), t2 = pc.reduce(function (a, b) { return a + Math.max(1, b); }, 0);
      g.pop = pc.map(function (v) { return Math.round(Math.max(1, v) / t2 * 100); });
      if (g === best) { var k = o.indexOf(Math.min.apply(null, o)); g.bo = k; g.o0 = o[k]; g.o = o.slice(); g.o[k] = Math.round(o[k] * 1.2 * 100) / 100; } });
    if (put && s) { Object.keys(OD).sort().slice(0, -6).forEach(function (k) { delete OD[k]; }); }
    return G; }

  // ── 📒 stats: s.ybX[sea] = { b: [n, hits, staked, won], n: [...], s: [rounds, jackpots, 0, won] } ──
  function statAdd(s, k, res, amt, win) { var sea = H.sea(); s.ybX = s.ybX || {}; var X = s.ybX[sea] = s.ybX[sea] || {}; var a = X[k] = X[k] || [0, 0, 0, 0]; if (res === 'v') return; a[0]++; if (res === 'w' || res === 'j') a[1]++; a[2] += amt || 0; a[3] += win || 0; }
  function recHtml() { if (!on()) return ''; var s = S(), X = s && s.ybX && s.ybX[H.sea()]; if (!X) return ''; var b = X.b, n = X.n, z = X.s;
    var c = function (lab, a, money) { if (!a || !a[0]) return ''; return '<span>' + lab + '<b>' + a[1] + '/' + a[0] + '</b>' + (money ? '<small>' + (a[3] ? '+' + wonN(a[3]) : '−') + '</small>' : '') + '</span>'; };
    var h = c('🧩 조합', b, 1) + c('⚡ 다음 골', n, 1) + (z && z[0] ? '<span>🎯 스코어 6<b>' + z[0] + '라운드</b>' + (z[1] ? '<small>잭팟 ' + z[1] + '</small>' : '') + '</span>' : ''); if (!h) return '';
    return '<div class="yb-box ybx-rec"><div class="fpl-hd"><b>📒 이번 시즌 · 새 판</b><small>적중/횟수 · 딴 코인</small></div><div class="yb-k">' + h + '</div></div>'; }

  // ── 하나로 묶는 그림 · tick · settle · off ──
  function matchHtml() { var d = D(); if (!d || !on()) return ''; var C = H.C(), W = ngWin(), s = S(), N = s && s.ybN, h = '';
    if (N && C && N.id === C.id) h += '<div class="fpt-box ybx-n"><div class="fpt-hd"><b class="ybet">Yago<span>Bet</span></b><small>⚡ 다음 골 · ' + (N.side === 'u' ? esc(C.ctx.cs) : N.side === 't' ? esc(C.ctx.os) : '더 안 나옴') + ' · ×' + N.o.toFixed(2) + ' · ' + won(N.amt) + ' · 진행 중</small></div></div>';
    else if (W && C && !C.rep) { var sec = Math.max(0, Math.ceil((NG_MS - (Date.now() - W.at)) / 1000)); h += '<div class="fpt-box ybx-n"><div class="fpt-hd"><b class="ybet">Yago<span>Bet</span></b><small>⚡ 다음 골은? · ' + sec + '초 · ' + (W.k === 'ht' ? '하프타임' : '골 뒤') + '</small></div><div class="fpt-oc ybx-ng">'
      + ['u', 't', 'n'].map(function (k) { return '<button type="button" data-ybng="' + k + '">' + (k === 'u' ? esc(C.ctx.cs) : k === 't' ? esc(C.ctx.os) : '더 안 나옴') + '<b>' + W.o[k].toFixed(2) + '</b></button>'; }).join('') + '</div><div class="fp-am"><span>걸 금액</span><div>' + H.chips().map(function (v) { return '<button type="button" class="fp-a' + (ngAmt() === v ? ' on' : '') + '" data-ybna="' + v + '">' + won(v) + '</button>'; }).join('') + '</div></div></div>'; }
    return h + bHtml(d, 0); }
  function wrap(h) { return h ? '<div class="card gmd-c ybq">' + h + '</div>' : ''; }
  function preHtml(d) { if (!d || !on()) return ''; return wrap(bHtml(d, 1)) + wrap(s6Html(d, 1)); }
  function busy(s) { if ((s.ybB && !s.ybB.done) || s.ybN) return true; var A = s.ybS6; return !!(A && Object.keys(A).some(function (k) { return A[k] && !A[k].done; })); }
  function tick(d) { if (!d || !H.lead()) return; var s = S(); if (!s) return; if (!busy(s)) { try { ngTick(); } catch (e) { } return; } H.merge(); s = S();
    var B = bCur(); if (B && !B.done) { if (bAdopt(B)) save(s); else if (/^pre\|/.test(B.id) && dn(day()) - dn(B.day) > 864e5 && !H.live(d)) { B.done = 1; B.res = 'v'; s.spent = Math.max(0, s.spent - B.amt); save(s); try { if (Y.onNote) Y.onNote('🧩', '한 경기 조합 · 경기를 못 읽었어요', '건 ' + wonN(B.amt) + ' ' + H.cur.name + '은 돌려받았어요', ''); } catch (e) { } } }
    try { ngTick(); } catch (e) { } try { ngCheck(); } catch (e) { }
    try { s6Settle(d, null); } catch (e) { } }
  function settle(sn) { var s = S(), C = H.C(); if (!s || !C || C.rep || !H.lead()) return; H.merge(); s = S();
    var B = s.ybB; if (B && !B.done) { bAdopt(B); if (B.id === C.id) bSettle(sn, B, s); }
    var N = s.ybN; if (N && N.id === C.id) { var du = (sn.us || 0) - N.bu, dt = (sn.ts || 0) - N.bt; ngSettle(N, s, du > 0 && dt > 0 ? 'v' : du > 0 ? 'u' : dt > 0 ? 't' : 'n'); }
    try { s6Settle(D(), sn); } catch (e) { } }
  function off(win) { var s = S(), back = 0, kept = 0; if (!s) return { back: 0 }; var B = s.ybB, d = D();
    if (B && !B.done) { if (bCanX(d, B) || (win && B.id === (H.C() || {}).id)) { s.spent = Math.max(0, s.spent - B.amt); back += B.amt; B.done = 1; B.res = 'x'; } else kept = 1; }
    if (s.ybN) { s.spent = Math.max(0, s.spent - s.ybN.amt); back += s.ybN.amt; s.ybN = null; }
    return { back: back, kept: kept }; }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-ybxb],[data-ybxba],[data-ybxbgo],[data-ybxbx],[data-ybng],[data-ybna],[data-ybs6],[data-ybs6go]') : null; if (!t || t.disabled) return; e.preventDefault();
    try { H.sync(); } catch (er) { }
    if (t.hasAttribute('data-ybxb')) { var v = t.getAttribute('data-ybxb').split('#'); if (UB.p[v[0]] === v[1]) delete UB.p[v[0]]; else UB.p[v[0]] = v[1]; }
    else if (t.hasAttribute('data-ybxba')) UB.amt = +t.getAttribute('data-ybxba');
    else if (t.hasAttribute('data-ybxbgo')) bPlace();
    else if (t.hasAttribute('data-ybxbx')) bCancel();
    else if (t.hasAttribute('data-ybna')) NG_AMT = +t.getAttribute('data-ybna');
    else if (t.hasAttribute('data-ybng')) { var r = ngPlace(t.getAttribute('data-ybng')); if (r !== 'ok') { try { t.textContent = r === 'money' ? '코인이 모자라요' : '이번 판은 닫혔어요'; t.disabled = true; } catch (er) { } } }
    else if (t.hasAttribute('data-ybs6')) s6Step(t.getAttribute('data-ybs6'));
    else if (t.hasAttribute('data-ybs6go')) s6Submit(t.getAttribute('data-ybs6go'));
    var box = t.closest('.ybp,.ybq'); if (box && box.parentNode) { var h = ''; try { h = Y.mods.fanchat.ybPre(D()); } catch (er) { } var w = document.createElement('div'); w.innerHTML = h; var host = box.parentNode, all = host.querySelectorAll(':scope > .ybp, :scope > .ybq'), first = all[0]; if (first) { first.insertAdjacentHTML('beforebegin', '<i class="ybx-mark"></i>'); [].forEach.call(all, function (x) { x.remove(); }); var mk = host.querySelector(':scope > .ybx-mark'); if (mk) { mk.insertAdjacentHTML('afterend', h); mk.remove(); } } }
    try { H.paint(); } catch (er) { }
  }, true);
  (function () { if (document.getElementById('ybx-css')) return; var st = document.createElement('style'); st.id = 'ybx-css'; st.textContent =
    '.ybx-b,.ybx-6,.ybx-n{margin:0 0 10px}.gmd-c:is(.ybp,.ybq)+.gmd-c.ybq{margin-top:10px}.ybq .fpt-box+.fpt-box{border-top:1px solid rgba(255,255,255,.08)!important}.ybq .ybx-s6r{flex-wrap:nowrap!important;align-items:center}.ybq .ybx-s6r .fpt-t{flex:1 1 auto!important;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ybx-6r{font-size:11px;color:var(--uin29, #9aa6ba);margin:-2px 0 4px}.ybx-6r b{color:var(--uin36, #e3e8f0)}'
    + '.ybx-st{display:flex;align-items:center;gap:3px;flex:none}.ybx-st button{width:22px;height:22px;padding:0;border-radius:6px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.07);color:inherit;cursor:pointer;font-size:12px;line-height:1}.ybx-st b{min-width:14px;text-align:center;font-size:13px;font-variant-numeric:tabular-nums}.ybx-st i{font-style:normal;color:var(--uin29, #9aa6ba)}'
    + '.ybx-s6r.us .fpt-t{font-weight:800}.ybx-lg{display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:7px;font-size:11px;color:var(--uin29, #9aa6ba)}.ybx-lg .me{color:#ffd36b;font-weight:800}.ybx-lg b{color:var(--uin36, #e3e8f0)}'
    + '.ybx-ng{display:flex;gap:4px}.ybx-ng button{flex:1;justify-content:center}.ybx-rec .yb-k small{display:block;font-size:10px;color:#2ecc71}';
    document.head.appendChild(st); })();
  Y.mods.ybx = { tick: tick, settle: settle, matchHtml: matchHtml, preHtml: preHtml, recHtml: recHtml, deco: deco, off: off,
    _m: function () { return markets(D()); }, _ng: function () { return ngWin(); }, _s6: function () { return s6Games(D()); }, _set6: function (rk, p) { U6[rk] = p; } };
  try { if (Y.rerender) setTimeout(Y.rerender, 50); } catch (e) { }
})();
