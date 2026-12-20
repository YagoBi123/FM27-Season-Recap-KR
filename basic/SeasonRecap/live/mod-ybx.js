/* YagoBet · virtual coins only. mod-fanchat owns payments and persistence.
   A slip uses one joint score model. Each career stores its own slips, even with a shared wallet.
   Only the window holding the store may settle, once per item and never during replay. */
(function(){
'use strict';
var Y=window.YG;if(!Y)return;Y.mods=Y.mods ||{};if(Y.mods.ybx)return;
var H=Y.ybx_;if(!H)return;
var esc=Y.esc,PER=1000,K='|';
var won=H.won,wonN=H.wonN;
function S(){return H.shop();}
function D(){return Y.state && Y.state.data;}
function day(){return H.day();}
function dn(x){return H.dayN(x);}
function ck(){try{return String(H.ck()|| '_');}catch(e){return '_';}}
function hash(t){var h=0;t=String(t);for(var i=0;i<t.length;i++)h=(h*31 + t.charCodeAt(i))| 0;return Math.abs(h);}
function rng(seed){var x=hash(seed)|| 1;return function(){x=(x*1103515245 + 12345)& 0x7fffffff;return x / 0x7fffffff;};}
function odd(p,m){return Math.max(1.05,Math.round((m || 0.92)/ Math.max(0.004,p)*100)/ 100);}
function save(s){s.rev=Date.now();H.save();}
function fresh(){H.merge();return S();}   // Fable: read the other window's copy right before any write
  function on(){return !!(H.cfg().pred && !H.noPay());}
  // per-career maps (shared wallet mode: two careers never see each other's slips)
  function mGet(s,k){var m=s && s[k];if(!m || typeof m !=='object' || m.legs || m.side)return null;return m[ck()]|| null;}
function mSet(s,k,v){if(!s[k]|| typeof s[k]!=='object' || s[k].legs || s[k].side)s[k]={};if(v==null)delete s[k][ck()];else s[k][ck()]=v;}
function mObj(s,k){var o=mGet(s,k);if(!o){o={};mSet(s,k,o);}return o;}

  // Fixture identity is stricter than the short club names used for display.
  function dateOf(x) { return String(x && x.date || '').slice(0, 10); }
  function same(a, b) { return String(a || '').replace(/\s/g, '').toLowerCase() === String(b || '').replace(/\s/g, '').toLowerCase(); }
  function friendly(x) { return !!(x && (x.friendly || (Y.isFriendlyComp ? Y.isFriendlyComp(x.comp) : /친선|friendl|프리시즌|pre-?season/i.test(x.comp)))); }
  function postponed(x) { return !!(x && (x.postponed || x.cancelled || x.canceled || /postpon|cancel|연기|취소/i.test(x.status || x.period || ''))); }
  function leagueFixture(x) { return !!(x && x.league && !/플레이\s*오프|play[\s-]?off/i.test([x.stage, x.comp].join(' '))); }
  function matchId(m) { return [m.date, m.home, m.away].join(K); }
  function fixtureId(g, us) { return [g.day, g.home ? us : g.opp, g.home ? g.opp : us].join(K); }
  function sameFixture(B, f) {
    return !!(f && dateOf(f) === B.day && same(f.opp, B.opp) && (!f.comp || !B.comp || same(f.comp, B.comp)) &&
      (f.home == null || B.home == null || !!f.home === B.home));
  }
  function sameLive(B, m) {
    if (!m || dateOf(m) !== B.day || (m.comp && B.comp && !same(m.comp, B.comp))) return false;
    var home = m.mineHome == null ? same(m.away, B.opp) : !!m.mineHome;
    return (B.home == null || B.home === home) && same(B.opp, home ? m.away : m.home) &&
      (m.mineHome != null || !B.us || same(B.us, home ? m.home : m.away));
  }
  function ourGame(d) {
    var C = H.C(), m = d && d.liveMatch && d.liveMatch.match, nx = H.nextAny(d), T = (d && d.table) || [];
    var me = T.filter(function (r) { return r && r.mine; })[0], live = !!(m && m.live && C && C.id === matchId(m));
    var opp = live ? (m.mineHome != null ? (m.mineHome ? m.away : m.home) : m.home === d.club ? m.away : m.home) : nx && nx.opp, home = live ? (m.mineHome != null ? !!m.mineHome : m.home === d.club) : !!(nx && nx.home);
    var f = live ? m : nx, fx = live && !(nx && sameLive({ day: dateOf(nx), opp: nx.opp, home: nx.home, us: d.club, comp: nx.comp }, m)) ? null : nx;
    var league = leagueFixture(fx || f);
    if (live && !fx && m.league == null && !/플레이\s*오프|play[\s-]?off/i.test(m.stage)) {
      // A foreign cup name need not contain "cup"; don't infer league from an opponent's name.
      league = m.comp ? same(m.comp, d.division) : !!(Y.mcLeagueMatch && Y.mcLeagueMatch(d, m));
    }
    var op = T.filter(function (r) { return r && !r.mine && same(r.team, opp); })[0];
    if (!op && league) op = T.filter(function (r) { return r && !r.mine && H.short(r.team) === H.short(opp || ''); })[0];
    // Player lines may include extra-time goals. Offer only markets derivable from the 90' score in cups.
    var sq = league && (d.squad || []).filter(function (p) { return p && !p.injured && (p.apps || 0) >= 3 && (p.goals || 0) > 0; }).sort(function (a, b) { return (b.goals || 0) - (a.goals || 0); })[0];
    var g = { day: dateOf(f), opp: opp || '', home: home, me: me, op: op, top: sq || null, live: live, nx: nx, league: league,
      fx: fx || f, comp: f && f.comp || fx && fx.comp || '', blocked: friendly(f) || friendly(fx) || postponed(f) || postponed(fx) };
    g.fid = live ? C.id : fixtureId(g, d.club);
    return g;
  }
  // No shared table: shrink missing rates to 1.3; use only available, comparable strength hints.
  function cupEdge(d, g) {
    var f = g.fx || {}, st = d.status || {}, pos = g.me && g.me.pos || st.position, op = f.oppPos || f.oppPosition;
    var clip = function (v) { return Math.max(-1, Math.min(1, v)); };
    var relative = function (a, b) { return a > 0 && b > 0 && isFinite(a) && isFinite(b) ? clip(Math.log(a / b)) : 0; };
    var form = (d.recent || []).filter(function (r) { return r && dateOf(r) && dateOf(r) < g.day && !friendly(r) && /^[WDL]$/.test(r.res); })
      .sort(function (a, b) { return dateOf(b).localeCompare(dateOf(a)); }).slice(0, 5)
      .reduce(function (n, r) { return n + (r.res === 'W' ? 1 : r.res === 'L' ? -1 : 0); }, 0);
    var mine = d.divisionLevel || st.divisionLevel, theirs = f.oppLevel || f.oppDivisionLevel || f.oppDivision;
    var edge = 0.035 * form;
    if (mine > 0 && theirs > 0) edge += 0.32 * clip((theirs - mine) / 2);
    if (pos > 0 && op > 0) edge += 0.14 * clip((op - pos) / 12);
    edge += 0.14 * relative(d.squadValue || st.squadValue, f.oppSquadValue || f.oppValue);
    edge += 0.14 * relative(d.reputation || st.reputation, f.oppReputation || f.oppRep);
    return Math.max(-0.45, Math.min(0.45, edge));
  }
  function mus(g, d) {
    function pg(r, k) { return r && r.played > 0 && r[k] != null && r[k] >= 0 && isFinite(r[k]) ? (+r[k] + 1.3 * 4) / (+r.played + 4) : 1.3; }
    var st = d.status || {}, me = g.me || { played: st.played, gf: st.goalsFor, ga: st.goalsAgainst };
    var edge = !g.league && (!g.op || !g.me) ? cupEdge(d, g) : 0;
    var u = (pg(me, 'gf') + pg(g.op, 'ga')) / 2 + (g.home ? 0.12 : -0.05) + edge, t = (pg(g.op, 'gf') + pg(me, 'ga')) / 2 + (g.home ? -0.05 : 0.12) - edge;
    return { u: Math.max(0.35, Math.min(3.2, u)), t: Math.max(0.3, Math.min(3.2, t)) }; }
  function pmf(l, k) { var p = Math.exp(-l); for (var i = 1; i <= k; i++) p *= l / i; return p; }
  function cmb(n, k) { var r = 1; for (var i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; }
  // one score grid for every leg: R 결과 (w d l, ours) · G 총 골 (u ≤2, o ≥3) · S 득점왕 (1 ≥1골, 2 ≥2골) · CS 무실점 (y n)
  function pLegs(M, legs) {
    var P = 0; for (var i = 0; i <= 9; i++) for (var j = 0; j <= 9; j++) { var p = pmf(M.u, i) * pmf(M.t, j); if (p < 1e-7) continue;
      var f = 1; for (var x = 0; x < legs.length && f > 0; x++) { var l = legs[x];
        if (l.m === 'R') f *= (l.k === 'w' ? i > j : l.k === 'l' ? i < j : i === j) ? 1 : 0;
        else if (l.m === 'G') f *= (l.k === 'o' ? i + j >= 3 : i + j <= 2) ? 1 : 0;
        else if (l.m === 'CS') f *= (l.k === 'y' ? j === 0 : j > 0) ? 1 : 0;
        else if (l.m === 'X') { var xs = String(l.k).split('-'); f *= (i === +xs[0] && j === +xs[1]) ? 1 : 0; }   // yb-md-v1: exact score
        else if (l.m === 'S') { var q = M.q || 0, need = +l.k || 1, miss = 0; for (var m = 0; m < need && m <= i; m++) miss += cmb(i, m) * Math.pow(q, m) * Math.pow(1 - q, i - m); f *= Math.max(0, 1 - miss); } }
      P += p * f; }
    return P; }
  function cOdds(M, legs) { if (!legs.length) return 0; var P = pLegs(M, legs); if (P < 0.003) return 0; return odd(P, 0.92 * Math.pow(0.97, legs.length - 1)); }   // 0 = can't happen together
  function markets(d) {
    var g = ourGame(d); if (!dn(g.day) || !g.opp || g.blocked || (g.league && (!g.me || !g.op))) return null; var M = mus(g, d), x = { g: g, M: M };
    if (g.top) { var gpg = Math.max(0.08, Math.min(1.2, (g.top.goals || 0) / Math.max(1, g.top.apps || 1))) * 0.95; M.q = Math.min(0.6, gpg / M.u); x.top = g.top.name; }
    var one = function (m, k) { return odd(pLegs(M, [{ m: m, k: k }])); };
    x.R = { w: one('R', 'w'), d: one('R', 'd'), l: one('R', 'l') }; x.G = { u: one('G', 'u'), o: one('G', 'o') }; x.CS = { y: one('CS', 'y'), n: one('CS', 'n') };
    if (x.top) x.S = { 1: one('S', '1'), 2: one('S', '2') };
    x.X = {}; for (var a = 0; a <= 6; a++) for (var b = 0; b <= 6; b++) x.X[a + '-' + b] = one('X', a + '-' + b);   // yb-md-v1: 스코어 맞히기 (no odds cap, jacob)
    var bi = 0; Object.keys(x.X).forEach(function (k) { if (!bi || x.X[k] < x.X[bi]) bi = k; }); x.Xb = bi;
    return x; }
  var MK_L = { R: { w: '승', d: '무', l: '패' }, G: { u: '2골 이하', o: '3골 이상' }, S: { 1: '1골 이상', 2: '2골 이상' }, CS: { y: '무실점', n: '실점 있음' } };
  function legName(l, top, us, op) { return l.m === 'R' ? (l.k === 'w' ? us + ' 승' : l.k === 'l' ? op + ' 승' : '무승부') : l.m === 'G' ? '총 ' + MK_L.G[l.k] : l.m === 'S' ? H.short(top || '') + ' ' + MK_L.S[l.k] : l.m === 'X' ? '스코어 ' + l.k : l.k === 'y' ? '무실점' : '실점 있음'; }
  var UB = { p: {}, amt: 0, sc: null };   // what is picked, not placed yet

  // the slip: s.ybB[career] = { id ('pre|day' until our kick-off), day, opp, us, top, M, legs [{m,k,o}], amt, odds, at, done, res w/l/v/x, win }
  function bCur() { return mGet(S(), 'ybB'); }
  function paid(id) { return !!(id && H.paid && H.paid(id)); }
  function bOpen(d, g) {
    if (!on() || !g || !g.day || !g.opp || g.blocked || paid(g.fid) || recentOf(d, g)) return false;
    var C = H.C(), m = d.liveMatch && d.liveMatch.match;
    if (g.live) return !!(C && !C.over && !C.rep && C.snap && !C.spW && !finished(m) && !extended(m) &&
      (C.snap.min || 0) <= 10 && !(C.snap.us + C.snap.ts) && pair(m.hs, m.as) && !(+m.hs + +m.as) && !(parseInt(m.time, 10) > 10));
    return !!(g.nx && !H.live(d) && !LIVE0[ck() + K + g.fid] && dn(day()) && dn(g.nx.date) >= dn(day()) &&
      !(m && finished(m) && sameLive(g, m)));
  }
  function uLegs(x) { var legs = []; ['R', 'X', 'G', 'S', 'CS'].forEach(function (m) { var k = UB.p[m], o = k != null && x[m] && x[m][k]; if (o) legs.push({ m: m, k: k, o: o }); }); return legs; }
  function bPlace() {
    var d = D(); H.merge(); var s = S(), x = markets(d); if (!s || !x || !bOpen(d, x.g) || (UB.fid && UB.fid !== x.g.fid)) return; var B0 = bCur(); if (B0 && !B0.done) return;
    var legs = uLegs(x), od = cOdds(x.M, legs); if (!legs.length || !od) return;   // yb-md-v1: one pick is a slip too
    var amt = Math.min(UB.amt, H.cap()); if (!(amt >= 1000)) return; var C = H.C(), g = x.g;
    s.spent += amt; mSet(s, 'ybB', { id: g.live && C ? C.id : 'pre|' + g.day, day: g.day, opp: g.opp, us: (d.club || ''), top: x.top || '', M: x.M, legs: legs, amt: amt, odds: od, at: Date.now(), done: 0,
      fid: g.fid, comp: g.comp, cup: !g.league, home: g.home, sea: H.sea(), seen: day() });
    UB = { p: {}, amt: 0, sc: null }; save(s);
    if (g.live && C) H.sys('🧩 감독님 ' + (legs.length > 1 ? '한 경기 조합 ' + legs.length + '개' : '우리 경기 한 장') + ' · ×' + od.toFixed(2), 300); }
  // Fable: cancel only before the match day (on the day FM may already have played it without us)
  function bCanX(d, B) { return !!(B && !B.done && /^pre\|/.test(B.id) && !H.live(d) && dn(day()) && dn(day()) < dn(B.day)); }
  function record(s, b, kind, fields) {
    if (!H.record) return;
    H.record(s, Object.assign({ id: b.fid || b.id, at: b.at, day: b.day || String(b.id).slice(0, 10), sea: b.sea || H.sea(),
      comp: b.comp || (b.cup ? '컵' : '리그'), cup: !!b.cup, kind: kind, match: (b.us || '우리 팀') + ' vs ' + (b.opp || '상대 팀'),
      odds: b.odds || b.o || 0, amt: b.amt || 0, win: b.win || 0, res: b.res, why: b.why || '' }, fields));
  }
  function recordBuilder(s, B) {
    record(s, B, 'b', {
      scorer: !B.cup && /^[wl]$/.test(B.res) && B.legs.some(function (l) {
        return l.m === 'S' && /^[wl]$/.test(l.r);
      }) ? B.top : '',
      pick: B.legs.map(function (l) { return legName(l, B.top, B.us || '우리 팀', B.opp || '상대 팀'); }).join(' · '),
      exact: B.res === 'w' && B.legs.some(function (l) { return l.m === 'X'; }),
      upset: B.cup && B.res === 'w' && B.legs.some(function (l) { return l.m === 'R' && l.k !== 'd' && l.o >= 3; })
    });
  }
  function bBack(s, B, why, res) {
    B.done = 1; B.res = res; B.why = why; B.win = 0; s.spent = Math.max(0, s.spent - B.amt); recordBuilder(s, B);
  }
  function bCancel() { var d = D(); H.merge(); var s = S(), B = bCur(); if (!s || !bCanX(d, B)) return; bBack(s, B, '경기 전에 취소했어요', 'x'); save(s); }
  var LIVE0 = {};   // when this window first saw a match live: a slip placed after that is never taken over
  function bAdopt(B, id) {
    if (!/^pre\|/.test(B.id) || !id || B.at > LIVE0[ck() + K + id]) return false;
    var a = id.split(K);
    if (id !== B.fid && !sameLive(B, {date: a[0], home: a[1], away: a[2]})) return false;
    B.id = B.fid = id; return true;
  }
  function bVoid(s, B, why) { bBack(s, B, why, 'v'); save(s);
    try { if (Y.onNote) Y.onNote('🎫', bNm(B).slice(3) + ' · ' + why, wonN(B.amt) + ' ' + H.cur.name + '을 전액 환불했어요', ''); } catch (e) { } }
  function played(sn, name) { if (!sn || !name) return null; var L = sn.men || []; if (!L.length) return null; var p = L.filter(function (q) { return q && q.name === name; })[0]; return p ? p : false; }
  function bSettle(sn, B, s) {
    var us = +sn.us || 0, ts = +sn.ts || 0, r = us > ts ? 'w' : us < ts ? 'l' : 'd', lost = false, live = [];
    B.legs.forEach(function (l) { var ok;
      if (l.m === 'S') { var pl = played(sn, B.top); if (!pl) { l.r = 'v'; return; } ok = (+pl.goals || 0) >= (+l.k || 1); }   // didn't play (or no lineup) → this leg drops out
      else ok = l.m === 'R' ? l.k === r : l.m === 'X' ? l.k === us + '-' + ts : l.m === 'G' ? (l.k === 'o' ? us + ts >= 3 : us + ts <= 2) : (l.k === 'y' ? ts === 0 : ts > 0);
      l.r = ok ? 'w' : 'l'; if (!ok) lost = true; else live.push(l); });
    B.done = 1; B.sc = us + '-' + ts;
    if (lost) { B.res = 'l'; B.win = 0; }
    else if (!live.length) { B.res = 'v'; B.win = 0; s.spent = Math.max(0, s.spent - B.amt); }
    else { if (live.length < B.legs.length) B.odds = live.length > 1 && B.M ? (cOdds(B.M, live) || 1.05) : live[0].o; B.res = 'w'; B.win = Math.round(B.amt * (B.odds - 1) / 1000) * 1000; s.spent = Math.max(0, s.spent - B.amt); H.pay(s, B.win); }
    if (B.res === 'v') B.why = '판정할 항목이 없어요';
    recordBuilder(s, B); statAdd(s, 'b', B.res, B.amt, B.win, B.sea); save(s);
    var us0 = H.short(B.us), op0 = H.short(B.opp);
    H.sys(B.res === 'w' ? bNm(B) + ' 적중! ×' + B.odds.toFixed(2) + ' · +' + won(B.win) : B.res === 'v' ? bNm(B) + ' · 판정할 칸이 없어 돌려받았어요' : bNm(B) + ' 빗나감 · ' + B.legs.filter(function (l) { return l.r === 'l'; }).map(function (l) { return legName(l, B.top, us0, op0); }).join(' · '), 1800);
    if (B.res === 'w') H.bet('hit', { legs: B.legs.length, odds: B.odds, coins: Math.round(B.win / PER), picks: B.legs.map(function (l) { return legName(l, B.top, us0, op0); }) }); }
  function bNm(B) { return B && B.legs && B.legs.length === 1 ? '🎫 우리 경기 한 장' : '🧩 한 경기 조합'; }
  function hdr(t, sub) { return '<div class="fpt-hd"><b class="ybet" title="YagoBet · Y코인으로 결과 맞히기 (진짜 돈 아님)">Yago<span>Bet</span></b><small>' + t + '</small></div>' + (sub ? '<div class="ybx-6r">' + sub + '</div>' : ''); }
  function bHtml(d, md) {
    var s = S(), B = bCur(), on1 = on(); if (!s || (!on1 && !(B && !B.done))) return '';
    var x = on1 ? markets(d) : null;
    var g = x ? x.g : ourGame(d), us = H.short(d.club || '우리');
    if (md && (!on1 || g.blocked || (B && !B.done && B.day !== g.day))) return '';
    var resH = '';
    if (B && (!B.done || (B.res !== 'x' && dn(day()) - dn(B.day) <= 2 * 864e5))) {
      var opB = H.short(B.opp || '상대');
      var rows = B.legs.map(function (l) { var st = l.r === 'w' ? '✅' : l.r === 'l' ? '❌' : l.r === 'v' ? '➖' : B.done ? '⏹' : '⏳'; return '<div class="fpt-sl"><span>' + st + ' ' + esc(legName(l, B.top, us, opB)) + '</span><em>×' + l.o.toFixed(2) + '</em></div>'; }).join('');
      var res = B.done ? (B.res === 'w' ? '적중! +' + won(B.win) : B.res === 'v' ? esc(B.why || '결과를 확인할 수 없어요') + ' · ' + won(B.amt) + ' 전액 환불했어요' : '빗나갔어요' + (B.sc ? ' · ' + B.sc : '')) : '진행 중 · 맞히면 +' + won(Math.round(B.amt * (B.odds - 1) / 1000) * 1000);
      resH = '<div class="fpt-box ybx-b">' + hdr(bNm(B) + ' · vs ' + esc(opB) + ' · ×' + B.odds.toFixed(2) + ' · ' + won(B.amt), B.cup ? esc(B.comp || '컵') + ' · 90분 결과 기준' + (B.sc ? ' · ' + B.sc : '') : '') + rows + '<div class="fpt-res' + (B.res === 'w' ? ' hit' : '') + '">' + res + '</div>' + (bCanX(d, B) ? '<button type="button" class="fpt-x" data-ybxbx="1">취소 · 경기 날 전이라 ' + won(B.amt) + ' 다 돌려받아요</button>' : '') + '</div>';
      if (!B.done) return resH;
    }
    if (!x || !bOpen(d, g)) return resH; var opN = H.short(g.opp || '상대'); if (UB.fid !== g.fid) UB = { p: {}, amt: 0, sc: null, fid: g.fid };
    var legs = uLegs(x), od = legs.length ? cOdds(x.M, legs) : 0, raw = legs.reduce(function (a, l) { return a * l.o; }, 1), cap = H.cap(), wal = H.wallet();
    var row = function (m, lab, keys, sub) { if (!x[m]) return ''; return '<div class="fpt-fx"><span class="fpt-t">' + lab + (sub ? ' <em>' + esc(sub) + '</em>' : '') + '</span><span class="fpt-oc">' + keys.map(function (k) {
      var tmp = legs.filter(function (l) { return l.m !== m; }).concat([{ m: m, k: k, o: x[m][k] }]), bad = tmp.length >= 2 && !cOdds(x.M, tmp), inX = UB.p.X && /^(R|G|CS)$/.test(m);   // Fable: an exact score already decides 결과 · 총 골 · 무실점
      return '<button type="button" class="' + (UB.p[m] === k ? 'on' : '') + '" data-ybxb="' + m + '#' + k + '"' + (inX ? ' disabled title="스코어에 이미 들어 있어요"' : bad ? ' disabled title="같이 나올 수 없어요"' : '') + '>' + esc(m === 'R' ? (md ? MK_L.R[k] : k === 'w' ? us + ' 승' : k === 'l' ? opN + ' 승' : '무') : MK_L[m][k]) + '<b>' + x[m][k].toFixed(2) + '</b></button>'; }).join('') + '</span></div>'; };
    var tp = g.top;
    var chips = H.chips().map(function (v) { return '<button type="button" class="fp-a' + (UB.amt === v ? ' on' : '') + '" data-ybxba="' + v + '">' + (v === cap ? '최대 ' : '') + won(v) + '</button>'; }).join('');
    var ok = legs.length >= 1 && od && UB.amt >= 1000 && UB.amt <= cap;
    if (!UB.sc) UB.sc = String(x.Xb || '1-1').split('-').map(Number);
    var sk = UB.sc[0] + '-' + UB.sc[1], xo = x.X[sk] || 0, xOn = UB.p.X === sk, xRare = !cOdds(x.M, [{ m: 'X', k: sk, o: xo }]), xBad = xRare || (!xOn && legs.length && !cOdds(x.M, legs.filter(function (l) { return !/^(X|R|G|CS)$/.test(l.m); }).concat([{ m: 'X', k: sk, o: xo }])));
    var scRow = '<div class="fpt-fx ybx-scr"><span class="fpt-t">스코어 맞히기 <em>' + esc(us) + ' : ' + esc(opN) + '</em></span><span class="fpt-oc"><span class="ybx-st"><button type="button" data-ybxsc="0-">−</button><b>' + UB.sc[0] + '</b><button type="button" data-ybxsc="0+">+</button><i>:</i><button type="button" data-ybxsc="1-">−</button><b>' + UB.sc[1] + '</b><button type="button" data-ybxsc="1+">+</button></span><button type="button" class="' + (xOn ? 'on' : '') + '" data-ybxb="X#' + sk + '"' + (xBad ? ' disabled title="' + (xRare ? '너무 드문 스코어예요' : '같이 나올 수 없어요') + '"' : '') + '>' + (xRare ? '너무 드문 스코어' : (xOn ? '골랐어요' : '이 스코어') + '<b>' + xo.toFixed(2) + '</b>') + '</button></span></div>';
    var oneTx = legs.length === 1 ? '<div class="fpt-tot"><span>한 장 · ' + esc(legName(legs[0], x.top, us, opN)) + '</span><b>' + (od ? '×' + od.toFixed(2) : '') + '</b></div>' : '';
    var tot = legs.length >= 2 ? '<div class="fpt-tot"><span>' + legs.length + '개 묶음' + (od && Math.abs(od - raw) > 0.01 ? ' <small>따로 곱하면 ×' + raw.toFixed(2) + ' · ' + (od < raw ? '같이 일어나기 쉬운 묶음이라 배당이 낮아요' : '같이 일어나기 어려운 묶음이라 배당이 높아요') + '</small>' : '') + '</span><b>' + (od ? '×' + od.toFixed(2) : '같이 나올 수 없어요') + '</b></div>' : oneTx || '<div class="fpt-tot"><span>여러 예측을 한 장에 묶을 수 있어요.</span></div>';
    var am = '<div class="fp-am"><span>걸 금액(Y코인) <small>보유 ' + won(wal) + ' · ' + H.capTx() + '</small></span><div>' + chips + '</div></div>';
    var go = '<button type="button" class="primary fp-go" data-ybxbgo="1"' + (ok ? '' : ' disabled') + '>' + (ok ? '🎫 ' + won(UB.amt) + ' 걸기 · 맞히면 +' + won(Math.round(UB.amt * (od - 1) / 1000) * 1000) : cap < 1000 ? '코인이 없어요 · 하루 한 번 300까지 채워져요' : !legs.length ? '하나 이상 골라 주세요' : !od ? '같이 나올 수 없는 묶음이에요' : '금액을 골라 주세요') + '</button>';
    var mk = row('R', md ? esc(us) + ' 결과' : '결과', ['w', 'd', 'l']) + scRow + row('G', '총 골', ['u', 'o'], '예상 ' + (x.M.u + x.M.t).toFixed(1) + '골') + (tp ? row('S', (md ? '' : '득점 · ') + esc(H.short(tp.name)) + (md ? ' 골' : ''), ['1', '2'], md ? (tp.goals || 0) + '골' : (tp.apps || 0) + '경기 ' + (tp.goals || 0) + '골 · 결장 시 제외') : '') + row('CS', '무실점', ['y', 'n']);
    var rule = g.league ? '' : '<b>90분 결과 기준</b> · 연장과 승부차기는 제외해요<br>';
    var sub = rule + (g.live ? '10분까지 무득점일 때 골라요' : '킥오프 전까지 골라요') + (dn(day()) >= dn(g.day) ? ' · 오늘은 건 뒤 취소할 수 없어요' : '');
    var title = md ? '오늘 우리 경기' : '🧩 한 경기 조합 · vs ' + esc(opN);
    if (!g.league && g.comp) title += ' · ' + esc(g.comp);
    return resH + '<div class="fpt-box ybx-b' + (md ? ' ybx-md' : '') + '">' + hdr(title, sub) + mk + tot + am + go +
      (md && g.league ? '<div class="ybx-mdl">다른 경기 미리 걸기 · 스코어 6 → 매치센터</div>' : '') + '</div>';
  }

  // ── ⚡ 다음 골은? window s.ybNW = { ck, id, at, o, bu, bt, k } (shared by both windows) · pick s.ybN[career] = { id, side u/t/n, amt, o, bu, bt, at, wa } ──
  var NG_MS = 30000;
  function ngOdds(sn) { var mn = Math.max(1, sn.min || 0), rU = Math.max(0.006, ((sn.xg || 0) / Math.max(10, mn)) * 0.5 + 0.0145 * 0.5), rT = Math.max(0.006, ((sn.oxg || 0) / Math.max(10, mn)) * 0.5 + 0.0145 * 0.5);
    var R = Math.max(2, 93 - mn), p0 = Math.exp(-(rU + rT) * R), pu = rU / (rU + rT) * (1 - p0), pt = rT / (rU + rT) * (1 - p0); return { u: odd(pu), t: odd(pt), n: odd(p0) }; }
  function ngWin() { var C = H.C(), s = S(), W = s && s.ybNW, sn = C && C.snap; if (!W || !C || !sn || C.over || C.rep || W.id !== C.id || W.ck !== ck()) return null;
    var d = D(), m = d && d.liveMatch && d.liveMatch.match;
    if (!m || !m.live || matchId(m) !== W.id || finished(m) || extended(m) || friendly(m)) return null;
    if (Date.now() - W.at >= NG_MS || (sn.min || 0) >= 85 || (sn.us || 0) !== W.bu || (sn.ts || 0) !== W.bt) return null; return W; }   // Fable: any score change shuts it at once
  function ngTick() { var C = H.C(), sn = C && C.snap; if (!C || !sn || C.over || C.rep || !on()) return; var tot = (sn.us || 0) + (sn.ts || 0), mn = sn.min || 0, s = S(); if (!s) return;
    if (C.ngTot == null) { C.ngTot = tot; return; }
    var why = tot > C.ngTot ? 'goal' : tot < C.ngTot ? 'undo' : (mn >= 45 && mn <= 47 && s.ybNH !== C.id) ? 'ht' : ''; C.ngTot = tot;
    if (s.ybNW && s.ybNW.id === C.id && (why === 'goal' || why === 'undo' || mn >= 85) && !ngWin()) { s = fresh(); s.ybNW = null; save(s); }
    if (!why || why === 'undo' || mn >= 85) return; if (why === 'ht') s.ybNH = C.id;   // half time once a match, also after a reload
    var g = ourGame(D()); if (!g.live || g.blocked || paid(C.id)) return;
    s = fresh(); var o = ngOdds(sn); o.at = Date.now(); s.ybNW = { ck: ck(), id: C.id, at: o.at, o: o, bu: sn.us || 0, bt: sn.ts || 0, k: why, cup: !g.league }; save(s);
    setTimeout(function () { try { H.paint(); } catch (e) { } }, NG_MS + 150);   // Fable: the box leaves on time even in a quiet spell
    var am = H.chips()[0] || 0; if (!(am >= 1000)) return;
    }   // ng-say-v1 (jacob 12-14 02:33 '멀 고르라는건데'): no second line in the chat; the box above says it all   // ng-pin-v1 (PC 12-12: buttons inside the scrolling chat moved every second, 3 clicks missed)
  var NG_PH = { k: '', h: '' };
  function ngPin(ov) {   // ng-pin-v1: the open ⚡ window sits in the fixed slot above the chat (fcp-pin .fc-pxpin); the html changes only when its state does, so a click never lands on a redrawn button
    var W = ngWin(), C = H.C(); if (!W || !C || !on()) return ''; var s = S(), N = s && mGet(s, 'ybN'), am = H.chips()[0] || 0, mine = N && N.id === C.id, nm = { u: esc(C.ctx.cs), t: esc(C.ctx.os), n: '추가 골 없음' };   // Fable: an earlier pick still waiting = no buttons (one pick at a time)
    if (!mine && am < 1000) return '';   // Fable: an empty wallet gets no box
    if (ov) return '<div class="fc-m sys px pxone ybng-pin">' + (mine ? '⚡ 다음 골 예측 · 감독님 선택 <b>' + nm[N.side] + '</b> ×' + N.o.toFixed(2) + (N.wa === W.at ? '' : ' · 결과 기다리는 중') : '⚡ <b>다음 골, 누가 넣을까?</b> Y코인 걸기 · ' + nm.u + ' ×' + W.o.u.toFixed(2) + ' · ' + nm.t + ' ×' + W.o.t.toFixed(2) + ' · 골 없음 ×' + W.o.n.toFixed(2) + '<br><small>고르는 곳: 야고비 창 › 매치센터의 ⚡ 다음 골은? (30초)</small>') + '</div>';   // ng-say-v1: what it is · the choices · where to press
    var k = W.at + '|' + (mine ? N.side + N.at : 'o' + am); if (NG_PH.k === k) return NG_PH.h;
    var body = mine ? '<span class="ybng-t">⚡ 다음 골 · 감독님 <b>' + nm[N.side] + '</b> ' + won(N.amt) + ' · ×' + N.o.toFixed(2) + (N.wa === W.at ? '' : ' <small>앞 판이 아직 진행 중이에요</small>') + '</span>'
      : '<span class="ybng-t">⚡ 다음 골은? <small>' + (W.cup ? '90분 결과 기준 · ' : '') + '누르면 ' + won(am) + '</small></span><span class="ybx-ng">' + ['u', 't', 'n'].map(function (x) { return '<button type="button" class="fc-plink" data-ybng="' + x + '" data-ybns="1" data-ybnw="' + W.at + '">' + nm[x] + ' <b>' + W.o[x].toFixed(2) + '</b></button>'; }).join('') + '</span>';
    var gone = Math.max(0, (Date.now() - W.at) / 1000);
    NG_PH = { k: k, h: '<div class="fc-m sys ybng-pin">' + body + '<i class="ybng-bar" style="animation-duration:' + NG_MS / 1000 + 's;animation-delay:-' + gone.toFixed(1) + 's"></i></div>' }; return NG_PH.h; }
  var NG_AMT = 0;
  function ngAmt() { var c = H.chips(); if (NG_AMT && NG_AMT <= H.cap()) return NG_AMT; return c[0] || 0; }
  function ngPlace(side, small, wa) { var C = H.C(); H.merge(); var s = S(), W = ngWin(); if (!s || !W || !C || mGet(s, 'ybN') || !on() || C.rep || C.over || !W.o[side] || (wa && +wa !== W.at)) return 'closed';   // Fable: an old chat line never bets at a newer window's odds
    var amt = Math.min(small ? H.chips()[0] || 0 : ngAmt(), H.cap()); if (!(amt >= 1000)) return 'money';
    var d = D(), g = ourGame(d); if (!g.live || g.blocked || paid(C.id) || recentOf(d, g)) return 'closed';
    s.spent += amt; mSet(s, 'ybN', { id: C.id, side: side, amt: amt, o: W.o[side], bu: W.bu, bt: W.bt, at: Date.now(), wa: W.at,
      day: g.day, us: d.club, opp: g.opp, comp: g.comp, home: g.home, cup: !g.league, sea: H.sea() }); save(s);
    H.sys('⚡ 다음 골 · 감독님 ' + (side === 'u' ? esc(C.ctx.cs) : side === 't' ? esc(C.ctx.os) : '추가 골 없음') + ' ' + won(amt) + ' · ×' + W.o[side].toFixed(2), 200); return 'ok'; }
  function recordGoal(s, N, res, win, why) {
    record(s, N, 'n', { res: res, win: win, why: why || '',
      pick: '다음 골 · ' + (N.side === 'u' ? N.us || '우리 팀' : N.side === 't' ? N.opp || '상대 팀' : '추가 골 없음') });
  }
  function ngSettle(N, s, kind, quiet) {   // kind: 'u' / 't' / 'n' (no more goals) / 'v' (can't tell)
    var hit = kind === N.side; mSet(s, 'ybN', null);
    var nlog = function (res, w) { mSet(s, 'ybNL', (mGet(s, 'ybNL') || []).filter(function (x) { return x && x.id === N.id; }).concat([{ id: N.id, side: N.side, o: N.o, amt: N.amt, res: res, win: w }]).slice(-3)); };   // yb-res-v1: this match's ⚡ picks for the result card
    if (kind === 'v') { s.spent = Math.max(0, s.spent - N.amt); recordGoal(s, N, 'v', 0, '다음 골을 확인할 수 없어요'); nlog('v', 0); save(s);
      if (Y.onNote) Y.onNote('⚡', '다음 골을 확인할 수 없어요', wonN(N.amt) + ' ' + H.cur.name + '을 전액 환불했어요', ''); return; }
    var win = hit ? Math.round(N.amt * (N.o - 1) / 1000) * 1000 : 0; if (hit) { s.spent = Math.max(0, s.spent - N.amt); H.pay(s, win); }
    if (H.coinEvent) H.coinEvent(N.id,function () { var pick = {u:'우리 팀',t:'상대 팀',n:'추가 골 없음'}[N.side] || '';
      return {k:hit?'hit':'miss',who:pick,line:'다음 골 · '+pick+' · '+Math.round(N.amt/1000)+' 코인 걸고',n:Math.round((hit?win:N.amt)/1000)}; });
    recordGoal(s, N, hit ? 'w' : 'l', win); statAdd(s, 'n', hit ? 'w' : 'l', N.amt, win, N.sea); nlog(hit ? 'w' : 'l', win); save(s);
    if (!quiet) H.sys('⚡ 다음 골 ' + (hit ? '적중 +' + won(win) : '빗나감'), 900); }
  function ngCheck() { var s = S(), N = mGet(s, 'ybN'), C = H.C(); if (!N || !C || C.id !== N.id || C.rep || H.noPay() || N.extra) return; var sn = C.snap; if (!sn || sn.scoreOK === false || (N.cup && extended(sn))) return;
    if ((sn.us || 0) < N.bu || (sn.ts || 0) < N.bt) { N.bu = Math.min(N.bu, sn.us || 0); N.bt = Math.min(N.bt, sn.ts || 0); save(s); return; }   // Fable: a goal taken back (VAR) lowers the baseline
    var du = (sn.us || 0) - N.bu, dt = (sn.ts || 0) - N.bt;
    if (du > 0 && dt > 0) ngSettle(N, s, 'v'); else if (du > 0) ngSettle(N, s, 'u'); else if (dt > 0) ngSettle(N, s, 't'); }

  // ── 🎯 스코어 6 (no coins): s.ybS6[career][round] = { g: [{h,a,d,us}], p: {key:[x,y]}, at, done, pts, ex, rs, res {key:[x,y]}, sea } ──
  var S6_JACK = 5000000, S6_N = 6;
  function s6Games(d) { var nx = H.next(d); if (!leagueFixture(nx)) return null; var T = d.table || [], me = T.filter(function (r) { return r.mine; })[0], cl = (me && me.team) || d.club;
    var ours = { h: nx.home ? cl : nx.opp, a: nx.home ? nx.opp : cl, d: String(nx.date).slice(0, 10), us: 1 }; var G = H.games(d).slice(0, S6_N - 1).map(function (g) { return { h: g.h, a: g.a, d: g.d }; });
    if (G.length < S6_N - 1) return null; return { rk: ours.d, g: [ours].concat(G) }; }   // Fable: six games or none (the jackpot means all six)
  function s6Key(x) { return x.h + K + x.a; }
  function s6All(s) { return mGet(s, 'ybS6') || {}; }
  function s6R(d) { var nx = H.next(d); if (!leagueFixture(nx)) return null; var rk = dateOf(nx), cur = s6All(S())[rk]; return cur && cur.g ? { rk: rk, g: cur.g } : s6Games(d); }   // a sent round stays as sent (FM drops started games from its list)
  // Fable: shut as soon as any of its games is playing or played (FM lists results of earlier kick-offs the same day)
  function s6Lock(d, R) { if (!R) return true; if (H.live(d)) return true; var td = dn(day()), M = H.rf(d), on0 = {};
    (((d.liveMatch && d.liveMatch.scores) || [])).forEach(function (x) { if (x && x.home) on0[x.home + K + x.away] = 1; });
    return td > dn(R.rk) || R.g.some(function (x) { var y = M[String(x.d).slice(0, 10) + K + x.h + K + x.a]; return dn(x.d) < td || on0[s6Key(x)] || (y && (y.r || y.lv)); }); }
  var U6 = {};
  function s6Past(s, A, R) { var past = Object.keys(A).filter(function (k) { return A[k].done && dn(day()) - dn(k) <= 3 * 864e5 && (!R || k !== R.rk); }).sort().pop(); if (!past) return '';
    var P = A[past]; return '<div class="fpt-box ybx-6">' + hdr('🎯 스코어 6 · ' + past.slice(5).replace('-', '/') + ' 라운드 · ' + P.pts + '점' + (P.jack ? ' · 🎉 잭팟 +' + won(S6_JACK) : '')) + P.g.map(function (x) { var k = s6Key(x), p = P.p[k], r = P.res && P.res[k]; var pt = !p || !r ? 0 : p[0] === r[0] && p[1] === r[1] ? 5 : Math.sign(p[0] - p[1]) === Math.sign(r[0] - r[1]) ? 2 : 0;
      return '<div class="fpt-sl"><span>' + esc(H.short(x.h)) + ' <i>' + (r ? r[0] + '-' + r[1] : '–') + '</i> ' + esc(H.short(x.a)) + ' · 내 예측 ' + (p ? p[0] + '-' + p[1] : '–') + '</span><em>' + (r ? '+' + pt : '…') + '</em></div>'; }).join('') + '</div>'; }
  function s6Html(d) {
    if (!on()) return ''; var s = S(); if (!s) return ''; var R = s6R(d), A = s6All(s);
    var lg = s6League(s); var lgH = lg ? '<div class="ybx-lg"><i>시즌 순위</i>' + lg.slice(0, 5).map(function (r, i) { return '<span class="' + (r.me ? 'me' : '') + '">' + (i + 1) + ' ' + esc(r.n) + ' <b>' + r.p + '</b></span>'; }).join('') + '</div>' : '';
    var pastH = s6Past(s, A, R);
    if (!R) return pastH ? pastH.replace(/<\/div>$/, lgH + '</div>') : '';
    var cur = A[R.rk], lock = s6Lock(d, R), mine = cur ? cur.p : null;
    if (lock && !cur) return pastH;
    var p6 = U6[R.rk] || (U6[R.rk] = JSON.parse(JSON.stringify(mine || {})));
    var nm = H.nm(R.g.reduce(function (o, x) { return o.concat([x.h, x.a]); }, []));
    var rows = R.g.map(function (x, i) { var k = s6Key(x), v = p6[k] || null;
      var st = function (j) { var b = '<b class="' + (v ? '' : 'nil') + '">' + (v ? v[j] : '?') + '</b>'; return lock ? b : '<button type="button" data-ybs6="' + i + '#' + j + '#-" aria-label="하나 빼기">−</button>' + b + '<button type="button" data-ybs6="' + i + '#' + j + '#+" aria-label="하나 더하기">+</button>'; };
      return '<div class="fpt-fx ybx-s6r' + (x.us ? ' us' : '') + '"><span class="fpt-t">' + nm(x.h) + ' <i>vs</i> ' + nm(x.a) + '</span><span class="ybx-st">' + st(0) + '<i>:</i>' + st(1) + '</span></div>'; }).join('');
    var full = R.g.every(function (x) { return p6[s6Key(x)]; }), same = cur && JSON.stringify(cur.p) === JSON.stringify(p6);
    return pastH + '<div class="fpt-box ybx-6">' + hdr('🎯 스코어 6 · ' + R.rk.slice(5).replace('-', '/') + ' 라운드 · ' + (lock ? '마감' : '첫 경기 전까지'), '무료 · 정확 <b>5점</b> · 결과 <b>2점</b> · 6개 다 정확하면 <b>잭팟 ' + wonN(S6_JACK) + '</b>') + rows
      + (lock ? '<div class="fpt-res">제출했어요 · 결과를 기다려요</div>' : '<button type="button" class="primary fp-go" data-ybs6go="' + esc(R.rk) + '"' + (full && !same ? '' : ' disabled') + '>' + (!full ? '6경기 스코어를 다 골라 주세요' : same ? '제출했어요 · 첫 경기 전까지 고칠 수 있어요' : cur ? '🎯 고친 예측 다시 제출 (무료)' : '🎯 제출 (무료)') + '</button>') + lgH + '</div>';
  }
  function s6Step(v) { var d = D(), R = s6R(d); if (!R || s6Lock(d, R)) return; var a = v.split('#'), i = +a[0], j = +a[1], x = R.g[i]; if (!x) return; var k = s6Key(x), p6 = U6[R.rk] = U6[R.rk] || {}, c = p6[k] || [0, 0]; c = c.slice(); c[j] = Math.max(0, Math.min(9, c[j] + (a[2] === '+' ? 1 : -1))); p6[k] = c; }
  function s6Submit(rk) { var d = D(); H.merge(); var R = s6R(d), s = S(); if (!s || !R || R.rk !== rk || s6Lock(d, R)) return; var p6 = U6[rk] || {}; if (!R.g.every(function (x) { return p6[s6Key(x)]; })) return;
    var A = mObj(s, 'ybS6'), o = A[rk]; if (o && o.done) return; A[rk] = { g: R.g, p: JSON.parse(JSON.stringify(p6)), at: Date.now(), done: 0, sea: H.sea(), comp: H.next(d).comp || d.division };
    Object.keys(A).forEach(function (k) { if (dn(k) && dn(day()) - dn(k) > 60 * 864e5) delete A[k]; }); save(s); }
  function s6Settle(d, ourSn) {   // ours from the match, the rest (and ours when we didn't watch) from the round list; 5 days past with no result = 0 for that game
    var s = S(); if (!s || H.noPay()) return; var A = mGet(s, 'ybS6'); if (!A) return; var M = H.rf(d), td = dn(day()), C = H.C(), any = 0;
    Object.keys(A).forEach(function (rk) { var P = A[rk]; if (!P || P.done) return; P.res = P.res || {};
      P.g.forEach(function (x) { var k = s6Key(x); if (P.res[k]) return;
        if (x.us && ourSn && C && !C.rep && C.id === [x.d, x.h, x.a].join(K)) { var mh = H.short(x.h) === H.short(C.ctx.cs) || x.h === d.club; P.res[k] = mh ? [+ourSn.us || 0, +ourSn.ts || 0] : [+ourSn.ts || 0, +ourSn.us || 0]; any = 1; return; }
        Object.keys(M).forEach(function (q) { var y = M[q]; if (y.r && y.h === x.h && y.a === x.a && Math.abs(dn(y.d) - dn(x.d)) <= 3 * 864e5) { P.res[k] = [+y.hs || 0, +y['as'] || 0]; any = 1; } }); });
      var left = P.g.filter(function (x) { return !P.res[s6Key(x)]; }), late = td && td - dn(rk) > 5 * 864e5;
      if (left.length && !late) return;
      var pts = 0, ex = 0, rs = 0; P.g.forEach(function (x) { var k = s6Key(x), p = P.p[k], r = P.res[k]; if (!p || !r) return; if (p[0] === r[0] && p[1] === r[1]) { pts += 5; ex++; } else if (Math.sign(p[0] - p[1]) === Math.sign(r[0] - r[1])) { pts += 2; rs++; } });
      P.done = 1; P.pts = pts; P.ex = ex; P.rs = rs; any = 1; if (ex === S6_N && P.g.length === S6_N && !H.noPay()) { P.jack = 1; H.pay(s, S6_JACK); }
      var L = s6LeagueRaw(s, P.sea || H.sea()); L.me += pts; L.n++; L.fans = L.fans || {}; s6Fans().forEach(function (f) { L.fans[f] = (L.fans[f] || 0) + s6FanPts(f, rk, P.g.length); });
      record(s, P, 's', {id: 's6|' + rk, day: rk, res: P.jack ? 'w' : 'l', win: P.jack ? S6_JACK : 0,
        match: '스코어 6 · ' + P.g[0].h + ' vs ' + P.g[0].a + ' 외 5경기',
        pick: P.g.map(function (g) { return (P.p[s6Key(g)] || []).join('-'); }).join(' · ') + ' (' + pts + '점)'});
      statAdd(s, 's', P.jack ? 'j' : 'r', 0, P.jack ? S6_JACK : 0, P.sea);
      try { if (Y.onNote) Y.onNote('🎯', '스코어 6 · ' + rk.slice(5).replace('-', '/') + ' 라운드 ' + pts + '점' + (P.jack ? ' · 🎉 잭팟!' : ''), '정확 ' + ex + '개 · 결과 ' + rs + '개' + (P.jack ? ' · +' + wonN(S6_JACK) + ' ' + H.cur.name + ' 지갑으로' : ''), ''); } catch (e) { } });
    if (any) save(s); }
  function s6Fans() { var L = H.plFans(); return (L && L.length ? L : ['밸리퍼레이드', '반탐스', '클라렛앤앰버', '원정석지킴이', '노스스탠드', '우리동네구단', '버스타고원정', '오늘도직관']).slice(0, 8); }
  function s6FanPts(f, rk, n) { var r = rng(f + '|' + rk), sk = 0.75 + (hash(f) % 5) * 0.12, p = 0; for (var i = 0; i < n; i++) { var q = r(); if (q < 0.09 * sk) p += 5; else if (q < 0.5 * sk) p += 2; } return p; }
  function s6LeagueRaw(s, sea) { var LL = mObj(s, 'ybS6L'), L = LL[sea]; if (!L) { L = LL[sea] = { me: 0, n: 0, fans: {} }; Object.keys(LL).sort().slice(0, -4).forEach(function (k) { delete LL[k]; }); } return L; }
  function s6League(s) { var LL = mGet(s, 'ybS6L'), L = LL && LL[H.sea()]; if (!L || !L.n) return null; var rows = [{ n: '감독 (나)', p: L.me, me: 1 }].concat(Object.keys(L.fans || {}).map(function (f) { return { n: f, p: L.fans[f] }; })); return rows.sort(function (a, b) { return b.p - a.p || (b.me ? 1 : 0) - (a.me ? 1 : 0); }); }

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

  // ── 📒 stats: s.ybX[career][sea] = { b: [n, hits, staked, won], n: [...], s: [rounds, jackpots, 0, won] } ──
  function statAdd(s, k, res, amt, win, season) { if (res === 'v' || res === 'x') return; var XX = mObj(s, 'ybX'), sea = season || H.sea(), X = XX[sea] = XX[sea] || {}; Object.keys(XX).sort().slice(0, -4).forEach(function (q) { delete XX[q]; });
    var a = X[k] = X[k] || [0, 0, 0, 0]; a[0]++; if (res === 'w' || res === 'j') a[1]++; a[2] += amt || 0; a[3] += win || 0; }
  function recHtml() { if (!on()) return ''; var s = S(), XX = mGet(s, 'ybX'), X = XX && XX[H.sea()]; if (!X) return ''; var b = X.b, n = X.n, z = X.s;
    var c = function (lab, a) { if (!a || !a[0]) return ''; return '<span>' + lab + '<b>' + a[1] + '/' + a[0] + '</b><small>' + (a[3] ? '+' + wonN(a[3]) : '−') + '</small></span>'; };
    var h = c('🧩 조합', b) + c('⚡ 다음 골', n) + (z && z[0] ? '<span>🎯 스코어 6<b>' + z[0] + '라운드</b>' + (z[1] ? '<small>잭팟 ' + z[1] + '번</small>' : '') + '</span>' : ''); if (!h) return '';
    return '<div class="yb-box ybx-rec"><div class="fpl-hd"><b>📒 조합 · 다음 골 · 스코어 6 기록</b><small>이번 시즌 · 적중/횟수 · 딴 코인</small></div><div class="yb-k">' + h + '</div></div>'; }

  // ── 하나로 묶는 그림 · tick · settle · off ──
  function matchHtml() { var d = D(); if (!d) return ''; if (!on()) return bHtml(d); var C = H.C(), W = ngWin(), s = S(), N = mGet(s, 'ybN'), h = '';
    if (N && C && N.id === C.id) h += '<div class="fpt-box ybx-n">' + hdr('⚡ 다음 골 · ' + (N.side === 'u' ? esc(C.ctx.cs) : N.side === 't' ? esc(C.ctx.os) : '추가 골 없음') + ' · ×' + N.o.toFixed(2) + ' · ' + won(N.amt) + ' · 진행 중') + '</div>';
    else if (W && C) { var sec = Math.max(0, Math.ceil((NG_MS - (Date.now() - W.at)) / 1000)); h += '<div class="fpt-box ybx-n">' + hdr('⚡ 다음 골은? · ' + sec + '초 · ' + (W.k === 'ht' ? '하프타임' : '골 뒤') + ' · 85분 전까지', W.cup ? '90분 결과 기준 · 연장과 승부차기는 제외해요' : '') + '<div class="fpt-oc ybx-ng">'
      + ['u', 't', 'n'].map(function (k) { return '<button type="button" data-ybng="' + k + '">' + (k === 'u' ? esc(C.ctx.cs) : k === 't' ? esc(C.ctx.os) : '추가 골 없음') + '<b>' + W.o[k].toFixed(2) + '</b></button>'; }).join('') + '</div><div class="fp-am"><span>걸 금액(Y코인)</span><div>' + H.chips().map(function (v) { return '<button type="button" class="fp-a' + (ngAmt() === v ? ' on' : '') + '" data-ybna="' + v + '">' + won(v) + '</button>'; }).join('') + '</div></div></div>'; }
    return h + bHtml(d); }
  function wrap(h) { return h ? '<div class="card gmd-c ybq">' + h + '</div>' : ''; }
  function resFor(g) {   // yb-res-v1 (jacob 12-12 photo of the result card '여기 야고벳 결과'): what our match's slips did, for that card
    var s = S(), out = []; if (!s || !g || !g.date) return out; var day = String(g.date).slice(0, 10), d = D(), us = H.short((d && d.club) || '우리'), C = H.C();
    var B = mGet(s, 'ybB'); if (B && B.res !== 'x' && B.day === day && (!g.opp || sameFixture(B, g))) out.push({ k: 'b', ic: B.legs.length > 1 ? '🧩' : '🎫', t: B.legs.length > 1 ? '조합 ' + B.legs.length + '개' : legName(B.legs[0], B.top, us, H.short(B.opp || '')), o: B.odds, amt: B.amt, res: B.done ? B.res : 'o', win: B.win || 0 });   // Fable: the card can come before the settle → 정산 중
    var NL = (mGet(s, 'ybNL') || []).filter(function (x) { return x && String(x.id).slice(0, 10) === day; }), N = mGet(s, 'ybN'); if (N && String(N.id).slice(0, 10) === day) NL = NL.concat([{ res: 'o', win: 0 }]);
    if (NL.length) { var hw = NL.filter(function (x) { return x.res === 'w'; }), op = NL.some(function (x) { return x.res === 'o'; }), ws = hw.reduce(function (a, x) { return a + (x.win || 0); }, 0);
      out.push({ k: 'n', ic: '⚡', t: '다음 골' + (NL.length > 1 ? ' ' + NL.length + '번' : '') + (hw.length && NL.length > 1 ? ' · ' + hw.length + '번' : ''), res: hw.length ? 'w' : op ? 'o' : NL.every(function (x) { return x.res === 'v'; }) ? 'v' : 'l', win: ws, o: NL.length === 1 ? NL[0].o : 0 }); }   // Fable: one ⚡ line however many picks
    return out; }
  function bCard(d) { return d ? wrap(bHtml(d)) : ''; }
  function s6Card(d) { return d && on() ? wrap(s6Html(d)) : ''; }
  function openPin(ov) {   // yb-door-v1 (jacob 12-12 rec: 0–10' line in the fixed slot): our match still open, nothing placed on it yet; leaves quietly when it shuts (no countdown)
    if (ov) return ''; var d = D(), C = H.C(), sn = C && C.snap; if (!d || !C || !sn || (sn.min || 0) > 10 || (sn.us || 0) + (sn.ts || 0) || !on() || C.rep || C.over || C.tab === 'don') return ''; var B0 = bCur(); if (B0 && !B0.done) return ''; var g = ourGame(d); if (!g.live || (g.league && (!g.me || !g.op)) || !bOpen(d, g)) return '';
    var B = bCur(); if (B && !B.done && B.id === C.id) return ''; if (!((H.chips()[0] || 0) >= 1000)) return '';
    return '<div class="fc-m sys ybop-pin"><span>🎫 우리 경기, 아직 걸 수 있어요</span><button type="button" class="fc-plink" data-fctab="don">걸기</button></div>'; }
  function mdHtml(d) { if (!d) return ''; try { return bHtml(d, 1); } catch (e) { return ''; } }   // yb-md-v1 (jacob 12-12 '이 화면에 · 내 경기 거는거 · 오른쪽에 새로로'): the match-day window's right column
  function preHtml(d) { if (!d) return ''; return wrap(bHtml(d)) + (on() ? wrap(s6Html(d)) : ''); }
  function busy(s) { var B = mGet(s, 'ybB'); if ((B && !B.done) || mGet(s, 'ybN')) return true; var A = mGet(s, 'ybS6'); return !!(A && Object.keys(A).some(function (k) { return A[k] && !A[k].done; })); }
  var LM = 0, S6K = '';
  function bNote(B) { try { if (Y.onNote) Y.onNote('🧩', bNm(B).slice(3) + ' · ' + (B.res === 'w' ? '적중! +' + wonN(B.win) + ' ' + H.cur.name : B.res === 'v' ? '돌려받았어요' : '빗나감 · ' + (B.sc || '')), 'FM 경기 결과로 정산했어요', ''); } catch (e) { } }
  // An empty cell is not a nil-nil draw. Convert home/away to our perspective once.
  function pair(a, b, home) {
    if (!/^\d{1,2}$/.test(String(a)) || !/^\d{1,2}$/.test(String(b))) return null;
    return home === false ? { us: +b, ts: +a } : { us: +a, ts: +b };
  }
  function explicit90(m, home) {
    if (!m) return null;
    var p = m.score90 || m.regulation || {}, v = typeof p === 'string' && p.match(/^(\d+)\s*[-:]\s*(\d+)$/);
    return pair(m.gf90, m.ga90) || pair(m.us90, m.ts90) || pair(m.hs90, m.as90, home) ||
      pair(p.gf, p.ga) || pair(p.us, p.ts) || pair(p.hs, p.as, home) ||
      (Array.isArray(p) ? pair(p[0], p[1], home) : v ? pair(v[1], v[2], home) : null);
  }
  function extended(m) {
    if (!m) return false;
    var per = String(m.period || m.per || ''), t = String(m.time || '');
    return !!(m.aet || m.et || m.extraTime || m.so || m.shootout || m.pso || m.pens || m.penalties || m.penWin || m.penLoss ||
      /extra|연장|^(?:A?ET|PK|PEN)\b|penalties|shoot|승부차기/i.test(per) ||
      /연장|승부차기|\b(?:aet|pso|pens?|pk|p)\b|\(\s*\d+\s*[-:]\s*\d+\s*\)/i.test(m.mscore || '') ||
      (!m.added && !/\+/.test(t) && (parseInt(t, 10) >= 100 || m.min >= 100)) ||
      (m.hInc || []).concat(m.aInc || []).some(function (e) { return e && /^[78]$/.test(e.type); }));
  }
  function finished(m) { return !!(m && (m.done || /full[ _-]?time|경기\s*(?:종료|끝)|finished|^(?:FT|AET)$/i.test(m.period || m.per || ''))); }
  function regulation(m, home) {
    if (!m) return null;
    if (home == null) home = m.mineHome;
    var v = explicit90(m, home); if (v) return v;
    if (m.scoreOK === false || extended(m)) return null;
    v = pair(m.gf, m.ga) || pair(m.hs, m.as, home) || pair(m.us, m.ts);
    if (v && m.res && String(m.res).toUpperCase() !== (v.us === v.ts ? 'D' : v.us > v.ts ? 'W' : 'L')) return null;
    return v;
  }
  function recentOf(d, B) {
    return ((d && d.recent) || []).find(function (r) { return sameFixture(B, r) && !friendly(r) && !postponed(r); });
  }
  // FullTime at 90' can precede a second FullTime at 120'. A mere 90:00 poll is not
  // the final whistle: a stoppage-time goal can still change the score, even in a tie.
  function finalScore(B, m, r, sn, extra, home) {
    var known = explicit90(m, home) || explicit90(r) || explicit90(sn) || B.r90;
    if (known) return known;
    if (B.extra || extra || extended(m) || extended(r) || extended(sn)) return false;
    return regulation(m, home) || regulation(r) || regulation(sn);
  }
  function bResult(s, B, m, r, sn, extra) {
    var home = m && m.mineHome != null ? !!m.mineHome : B.home;
    var sc = finalScore(B, m, r, sn, extra, home);
    if (sc === false) {
      bVoid(s, B, '연장·승부차기 전 90분 결과를 확인할 수 없어요'); return true;
    }
    if (!sc) return false;
    if (/^pre\|/.test(B.id)) B.id = 'fm|' + B.day;
    bSettle({us: sc.us, ts: sc.ts, men: (sn && sn.men) || (m && (home ? m.hMen : m.aMen)) || []}, B, s);
    if (!sn) bNote(B);
    return true;
  }
  function bTick(d, s, B, m, C, td) {
    var due = dn(B.day), active = sameLive(B, m) && (m.live || finished(m) || postponed(m)), id = active ? matchId(m) : B.fid || B.id;
    if ((C && C.rep && C.id === id) || (!B.wait && (paid(id) || (id !== B.fid && paid(B.fid))))) return bVoid(s, B, '이미 정산한 경기예요');
    if (td && (td < dn(B.seen) || (!active && !/^pre\|/.test(B.id) && td < due))) return bVoid(s, B, '경기 날짜가 이전으로 돌아갔어요');
    if (active && postponed(m)) return bVoid(s, B, '경기가 연기되거나 취소됐어요');
    var changed = false, r = td >= due && recentOf(d, B);
    if (active && (m.live || finished(m)) && !H.noPay()) {
      if (bAdopt(B, id)) changed = true;
      if (!B.extra && (extended(m) || (C && C.id === id && (C.so || (C.prev && C.prev.et))))) { B.extra = true; changed = true; }
      if (B.extra && !B.r90) { var p = explicit90(m, B.home); if (p) { B.r90 = p; changed = true; } }
      if (finished(m) && bResult(s, B, m, r)) return;
    }
    if (r && !H.noPay() && bResult(s, B, null, r)) return;
    if (td && td - due >= 2 * 864e5) return bVoid(s, B, '경기 결과를 확인할 수 없어요');
    if (!active && td && td <= due && Array.isArray(d.next) && /^pre\|/.test(B.id)) {
      var f = d.next.find(function (x) { return sameFixture(B, x); });
      var moved = !f && d.next.some(function (x) { return x && same(x.opp, B.opp) && (!x.comp || !B.comp || same(x.comp, B.comp)) && dn(x.date) > due; });
      if (postponed(f) || moved || (!f && td < due)) return bVoid(s, B, '경기 일정이 바뀌었어요');
    }
    if (td && B.seen !== day()) { B.seen = day(); changed = true; }
    if (changed) save(s);
  }
  // A goal in extra time must not turn a pending "no further goals" pick into a loss.
  function ngResult(d, s, N, m, C, td, sn) {
    var parts = N.id.split(K), due = dn(parts[0]), active = m && matchId(m) === N.id;
    if ((td && td < due && !active) || (C && C.id === N.id && C.rep)) return ngSettle(N, s, 'v', 1);
    var r = td >= due && recentOf(d, N.opp ? N : { day: parts[0], opp: parts[1] === d.club ? parts[2] : parts[1] });
    var ft = active && finished(m) ? m : null;
    if (active && N.cup && !N.extra && extended(m)) { N.extra = true; N.r90 = explicit90(m, N.home); save(s); }
    if (!H.noPay() && (r || ft || sn)) {
      var extra = N.cup && C && C.id === N.id && (C.so || (C.prev && C.prev.et));
      var sc = finalScore(N, ft, r, !N.cup || finished(sn) ? sn : null, extra, N.home);
      if (sc === false) return ngSettle(N, s, 'v', 1);
      if (sc) {
        var du = sc.us - N.bu, dt = sc.ts - N.bt;
        return ngSettle(N, s, du < 0 || dt < 0 || (du && dt) ? 'v' : du ? 'u' : dt ? 't' : 'n', !active && !sn);
      }
    }
    if (td - due >= 2 * 864e5) return ngSettle(N, s, 'v', 1);
    if (!sn && active && m.live && !ft) ngCheck();
  }
  function tick(d) { if (!d || d.archive || !H.lead()) return; var now = Date.now(), m = d.liveMatch && d.liveMatch.match;
    if (m && m.live) { var lk = ck() + K + matchId(m); if (!LIVE0[lk]) { LIVE0[lk] = now; Object.keys(LIVE0).slice(0, -16).forEach(function (k) { delete LIVE0[k]; }); } }
    var s = S(); if (!s) return; var B0 = mGet(s, 'ybB'), money = (B0 && !B0.done) || mGet(s, 'ybN');
    if (money || now - LM > 5000) { LM = now; s = fresh(); }   // Fable: an open slip reads the other window every poll, else every 5 s
    try { ngTick(); } catch (e) { } s = S(); if (!busy(s)) return;
    var C = H.C(), live = H.live(d), td = dn(day()), B = mGet(s, 'ybB');
    if (B && !B.done) bTick(d, s, B, m, C, td);
    var N = mGet(s, 'ybN'); if (N) ngResult(d, s, N, m, C, td);
    if (!live) { var k = (d.roundFx ? (d.roundFx.length + ':' + JSON.stringify(d.roundFx).length) : '-') + K + day(); if (k !== S6K) { S6K = k; try { fresh(); s6Settle(d, null); } catch (e) { } } } }
  function settle(sn) { var s = S(), C = H.C(); if (!s || !C || C.rep || H.noPay() || !H.lead()) return; H.merge(); s = S();
    var d = D(), m = d.liveMatch && d.liveMatch.match;
    var B = mGet(s, 'ybB'); if (B && !B.done) {
      if (!m || matchId(m) !== C.id || sameLive(B, m)) bAdopt(B, C.id);
      if (B.id === C.id) {
        // econSettle marks FC.paid just before this callback. A dropped feed at 85'
        // is not a final score; let the corresponding FM report finish this same slip.
        var ft = sameLive(B, m) && finished(m) ? m : null;
        var finalSn = !B.cup || finished(sn) ? sn : null;
        if (!bResult(s, B, ft, recentOf(d, B), finalSn, C.so || (C.prev && C.prev.et))) { B.wait = 1; save(s); }
      }
    }
    var N = mGet(s, 'ybN'); if (N && N.id === C.id) ngResult(d, s, N, m, C, dn(day()), sn);
    if (s.ybNW && s.ybNW.id === C.id) { s.ybNW = null; save(s); }
    try { s6Settle(D(), sn); } catch (e) { } }
  function off(win) { var s = S(), back = 0, kept = 0; if (!s) return { back: 0 }; var B = mGet(s, 'ybB'), d = D(), C = H.C();
    if (B && !B.done) { if (bCanX(d, B) || (win && C && B.id === C.id)) { bBack(s, B, '예측을 꺼서 취소했어요', 'x'); back += B.amt; } else kept = 1; }
    var N = mGet(s, 'ybN'), W = ngWin(); if (N) { if (W && N.wa === W.at) { s.spent = Math.max(0, s.spent - N.amt); back += N.amt; mSet(s, 'ybN', null); recordGoal(s, N, 'x', 0, '예측을 꺼서 취소했어요'); } else kept = 1; }   // Fable: only while its 30 s are still running
    return { back: back, kept: kept }; }
  function openAny(s) { var B = mGet(s, 'ybB'); return !!((B && !B.done) || mGet(s, 'ybN')); }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-ybxb],[data-ybxba],[data-ybxsc],[data-ybxbgo],[data-ybxbx],[data-ybng],[data-ybna],[data-ybs6],[data-ybs6go]') : null; if (!t || t.disabled) return; e.preventDefault();
    try { H.sync(); } catch (er) { }
    if (t.hasAttribute('data-ybxb')) { var v = t.getAttribute('data-ybxb').split('#'); if (UB.p[v[0]] === v[1]) delete UB.p[v[0]]; else { UB.p[v[0]] = v[1]; if (v[0] === 'X') { delete UB.p.R; delete UB.p.G; delete UB.p.CS; } } }
    else if (t.hasAttribute('data-ybxba')) UB.amt = +t.getAttribute('data-ybxba');
    else if (t.hasAttribute('data-ybxsc')) { var q = t.getAttribute('data-ybxsc'), w0 = UB.p.X; UB.sc = UB.sc || [1, 1]; UB.sc[+q[0]] = Math.max(0, Math.min(6, UB.sc[+q[0]] + (q[1] === '+' ? 1 : -1))); if (w0) UB.p.X = UB.sc[0] + '-' + UB.sc[1]; }   // yb-md-v1: moving the score keeps it picked
    else if (t.hasAttribute('data-ybxbgo')) bPlace();
    else if (t.hasAttribute('data-ybxbx')) bCancel();
    else if (t.hasAttribute('data-ybna')) NG_AMT = +t.getAttribute('data-ybna');
    else if (t.hasAttribute('data-ybng')) { var r = ngPlace(t.getAttribute('data-ybng'), t.hasAttribute('data-ybns'), t.getAttribute('data-ybnw')); if (r !== 'ok') { try { t.textContent = r === 'money' ? '코인이 모자라요' : '이번 판은 닫혔어요'; t.disabled = true; } catch (er) { } } }
    else if (t.hasAttribute('data-ybs6')) s6Step(t.getAttribute('data-ybs6'));
    else if (t.hasAttribute('data-ybs6go')) s6Submit(t.getAttribute('data-ybs6go'));
    var gyb = t.closest('.gx-yb'), mdb = t.closest('.mp-ybs');   // yb-door-v1 · yb-md-v1: every open YagoBet place shows the same slip at once (tab · match-day column)
    // Update the contents only. Keep the tab grid, columns and other scroll positions.
    for(const el of document.querySelectorAll('.gx-yb')){
      if(el.querySelector('.gx-v.gx-yb'))continue;
      if(el!==gyb&&!el.childElementCount)continue;
      try{
        const w=document.createElement('div');
        w.innerHTML=Y.mods.fanchat.ybHome(D());
        if(w.children.length && w.children.length===el.children.length){
          for(let i=0;i<w.children.length;i++){
            const col=el.children[i],next=w.children[i];
            if(!col.isEqualNode(next))col.replaceChildren(...next.childNodes);
          }
        }else if(w.firstElementChild)el.replaceChildren(...w.childNodes);
      }catch(er){}
    }
    [].forEach.call(document.querySelectorAll('#md-prog .mp-ybs'), function (el) { try { el.innerHTML = mdHtml(D()); } catch (er) { } });
    if (gyb) { try { H.paint(); } catch (er) { } return; }
    var box = mdb ? null : t.closest('.ybp,.ybq'); if (box && box.parentNode) { var h = ''; try { h = Y.mods.fanchat.ybPre(D()); } catch (er) { } var host = box.parentNode, all = host.querySelectorAll(':scope > .ybp, :scope > .ybq'), first = all[0]; if (first) { first.insertAdjacentHTML('beforebegin', '<i class="ybx-mark"></i>'); [].forEach.call(all, function (x) { x.remove(); }); var mk = host.querySelector(':scope > .ybx-mark'); if (mk) { mk.insertAdjacentHTML('afterend', h); mk.remove(); } } }
    try { H.paint(); } catch (er) { }
  }, true);
  (function () { if (document.getElementById('ybx-css')) return; var st = document.createElement('style'); st.id = 'ybx-css'; st.textContent =
    '.ybx-b,.ybx-6,.ybx-n{margin:0 0 10px}.gmd-c:is(.ybp,.ybq)+.gmd-c.ybq{margin-top:10px}.ybq .fpt-box+.fpt-box{border-top:1px solid rgba(255,255,255,.08)!important}'
    + '.ybq .ybx-s6r{flex-wrap:nowrap!important;align-items:center}.ybq .ybx-s6r .fpt-t{flex:1 1 auto!important;min-width:0;font-size:12px;line-height:1.3}.ybx-6r{font-size:11px;color:var(--uin29, #9aa6ba);margin:-2px 0 5px}.ybx-6r b{color:var(--uin36, #e3e8f0)}'
    + '.ybx-st{display:flex;align-items:center;gap:3px;flex:none}.ybx-st button{width:28px;height:28px;padding:0;border-radius:6px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.07);color:inherit;cursor:pointer;font-size:13px;line-height:1}.ybx-st b{min-width:14px;text-align:center;font-size:13.5px;font-variant-numeric:tabular-nums}.ybx-st b.nil{color:var(--uin29, #9aa6ba);font-weight:500}.ybx-st i{font-style:normal;color:var(--uin29, #9aa6ba)}'
    + '.ybx-s6r.us .fpt-t{font-weight:800}.ybx-lg{display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:7px;font-size:11px;color:var(--uin29, #9aa6ba)}.ybx-lg>i{font-style:normal;font-weight:700}.ybx-lg .me{color:#ffd36b;font-weight:800}.ybx-lg b{color:var(--uin36, #e3e8f0)}'
    + '.gm-top .gm-ng{flex:1 1 auto;min-width:0}.gm-ng .ybng-pin{margin:0;font-size:13.5px}body:not(.hts-on) #view-game:has(.gm-ng .ybng-pin) [data-fc] .fc-pxpin .ybng-pin{display:none}body.sbhero:not(.hts-on) #view-game .gm-top.gm-top:has(>.gm-ng){display:flex!important;margin:0 0 10px}body.sbhero #view-game .gm-top:has(>.gm-ng)>.gm-report{display:none}'
    + '.ybng-pin{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:5px 8px;padding:6px 9px 8px!important;border:1px solid rgba(255,211,107,.45);border-radius:8px;background:rgba(255,211,107,.08);overflow:hidden}.ybng-pin .ybng-t{font-weight:700}.ybng-pin .ybng-t small{font-weight:600;opacity:.9;margin-left:4px}.ybng-pin .ybx-ng{flex:1 1 100%}.ybng-pin .ybx-ng button{padding:7px 8px;min-height:34px;font-size:13px}.ybng-pin .ybx-ng button b{margin-left:3px}.ybng-bar{position:absolute;left:0;bottom:0;height:2px;width:100%;background:#ffd36b;transform-origin:left;animation:ybngBar linear forwards}@keyframes ybngBar{to{transform:scaleX(0)}}@media (prefers-reduced-motion:reduce){.ybng-bar{animation:none}}'
    // Match centre only. Keep the chat pin, shop skins and the original countdown animation.
    + '.gm-ng .fc-m.ybng-pin{--ng-ink:#eef8f1;--ng-ac:#8de3b6;--ng-btn:#20382d;--ng-line:#3b6150;background:#131a17;border-color:#2a4539;color:var(--ng-ink);padding:4px 12px 6px!important;min-height:42px;justify-content:center;gap:6px 18px;border-radius:6px;letter-spacing:0}'
    + 'html[data-theme=light] .gm-ng .fc-m.ybng-pin{--ng-ink:#162e23;--ng-ac:#096242;--ng-btn:#e2f3e9;--ng-line:#84af98;background:#f6fbf8;border-color:#b3d0c2}'
    + '.gm-ng .ybng-pin .ybng-t{font-size:14px;color:inherit}.gm-ng .ybng-pin .ybng-t small{font-size:12px}.gm-ng .ybng-pin .ybx-ng{flex:1 1 450px;max-width:690px;min-width:0;flex-wrap:wrap;justify-content:center;gap:6px}'
    + '.gm-ng .ybng-pin .fc-plink{flex:1 1 130px;min-width:0;min-height:30px;padding:4px 10px;margin:0;line-height:1.3;border-radius:5px;border-color:var(--ng-line);background:var(--ng-btn);color:var(--ng-ink)}.gm-ng .ybng-pin b{font-size:14px;font-variant-numeric:tabular-nums;color:var(--ng-ac)}'
    + '.gm-ng .ybng-pin .fc-plink:is(:hover,:focus-visible){border-color:var(--ng-ac);box-shadow:inset 0 0 0 1px var(--ng-ac)}.gm-ng .ybng-pin .ybng-bar{background:var(--ng-ac)}'
    + '.ybop-pin{display:flex;align-items:center;gap:8px;padding:6px 9px!important;border:1px solid rgba(46,204,113,.45);border-radius:8px;background:rgba(46,204,113,.08);font-weight:700}.ybop-pin button{margin-left:auto;padding:4px 12px;min-height:30px}'
    + '.ybx-ng{display:flex;gap:4px}.ybx-ng button{flex:1;justify-content:center}.ybx-rec .yb-k small{display:block;font-size:11px;color:inherit}';
    document.head.appendChild(st); })();
  Y.mods.ybx = { tick: tick, settle: settle, finalScore: finalScore, explicit90: explicit90, extended: extended,
    matchHtml: matchHtml, preHtml: preHtml, recHtml: recHtml, mdHtml: mdHtml, deco: deco, off: off, open: openAny, resFor: resFor, pin: function (ov) { return ngPin(ov) || openPin(ov); }, ng: function () { return ngPin(false); }, bCard: bCard, s6Card: s6Card,
    _m: function () { return markets(D()); }, _ng: function () { return ngWin(); }, _s6: function () { return s6Games(D()); }, _set6: function (rk, p) { U6[rk] = p; }, _p: function (legs) { var x = markets(D()); return x ? cOdds(x.M, legs) : 0; }, _ck: ck };
  try { if (Y.rerender) setTimeout(Y.rerender, 50); } catch (e) { }
})();
