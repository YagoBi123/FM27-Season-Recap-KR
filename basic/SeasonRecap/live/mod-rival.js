/* 야고비 6 · 기록 › 라이벌 (rival-v1, 2026-12-05)
 * Three kinds of rival: 지역 더비 (FM's fierce-rival list or a real derby pair), FM 라이벌 (FM's rival list), and
 * 야고비가 만든 라이벌: a team whose '온도' passed 60 from what happened in this save (close games, cup knockouts and
 * shoot-outs, race clashes, transfers between the clubs, big margins, red cards, late winners, the manager's old club).
 * Heat halves for each season the teams don't meet (×0.8 when they do); a born rival under 30 goes '식은 라이벌'.
 * Only what FM shows: the career match log, Yagobi's match records, the table, the transfer lists. No hidden attributes.
 * Weight: loaded when the tab opens or once per FM day outside our match (app.js v52Tick); nothing runs in-match.
 * Store careerKey(d,'rival'): { v, day, ev{key:event} (race/transfer events that can't be rebuilt later), ann{team:date},
 * c{born[], cold[], day} (the small cache app.js rivalOf reads) }.
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.rival) return;
  var P = { close: 6, late: 8, ko: 15, pen: 20, fin: 25, race: 12, xfer: 10, big: 8, red: 6, old: 25 }, BORN = 60, COLD = 30, CAND = 40, MAXB = 3;
  var KO = { close: '박빙 승부', late: '막판 결승골', ko: '컵 토너먼트 맞대결', pen: '승부차기', fin: '결승전', race: '순위 경쟁 맞대결', xfer: '두 팀 사이 이적', big: '대승 · 대패', red: '거친 경기', old: '감독 옛 팀' };
  var RING = ['#d9a933', '#d2554f', '#4f86d6', '#3fae7a', '#8f6fd6', '#e0803a'];
  var TIER = { derby: ['지역 더비', 'd'], fm: ['FM 라이벌', 'f'], born: ['야고비가 만든 라이벌', 'y'], cand: ['라이벌 후보', 'c'], cold: ['식은 라이벌', 'c'] };
  function esc(s) { return Y.esc ? Y.esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function key(d) { return Y.careerKey(d, 'rival'); }
  function load(d) { var s = Y.loadJson(key(d), null); if (!s || typeof s !== 'object') s = {}; s.ev = s.ev || {}; s.ann = s.ann || {}; s.c = s.c || {}; return s; }
  function save(d, s) { Y.saveJson(key(d), s); Y.state.rvV = (Y.state.rvV || 0) + 1; MEMO.k = null; }
  function nm(n) { return String(Y.cleanName ? Y.cleanName(n || '') : n || '').replace(/\s+/g, '').toLowerCase(); }
  function dTxt(n) { return n === 0 ? '오늘' : 'D-' + n; }   // rv-day-v1 (블랙번 프레스턴전 날 'D-1'): dates compared by day, match day = 오늘
  function same(a, b) { a = nm(a); b = nm(b); return !!a && !!b && (a === b || a.indexOf(b) >= 0 || b.indexOf(a) >= 0); }
  function seasonOf(date) { var y = +String(date).slice(0, 4), m = +String(date).slice(5, 7); return m >= 7 ? y : y - 1; }
  function inList(L, t) { return (L || []).some(function (n) { return same(n, t); }); }
  function friendly(m) { return (window.YG && YG.isFriendlyComp ? YG.isFriendlyComp(m.comp) : /친선|friendl/i.test(m.comp || '')); }
  function isLeague(m, lgComp) { return m.lg != null ? m.lg : !!lgComp[m.season + '|' + m.comp]; }
  function ym(dt) { dt = String(dt || ''); return dt.slice(0, 4) + '년 ' + (+dt.slice(5, 7)) + '월'; }
  function money(x) { x = +x || 0; if (!(x >= 1e3)) return ''; if (Y.money) return Y.money(x); return x >= 1e6 ? '£' + (x / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : x >= 1e3 ? '£' + Math.round(x / 1e3) + 'K' : ''; }

  // ── events: rebuilt from the logs each day, plus the stored ones ──
  function events(d, S) {
    var log = (Y.recordMatches(d) || []).filter(function (m) { return m && m.date && m.opp && !friendly(m); }), E = [];
    var cnt = {}, lgComp = {}; log.forEach(function (m) { var k = m.season + '|' + m.comp; cnt[k] = (cnt[k] || 0) + 1; });
    var top = {}; Object.keys(cnt).forEach(function (k) { var s = k.split('|')[0]; if (!top[s] || cnt[k] > cnt[top[s]]) top[s] = k; }); Object.keys(top).forEach(function (s) { lgComp[top[s]] = 1; });
    var mine = log.filter(function (m) { return !m.club || m.club === d.club; }), first = mine[0];
    // the manager's old clubs: the clubs this career's log shows before this one
    // PC 12-05: another save's games can sit in the same log (same save name), so old clubs only count once the game itself says so: off for now
    var old = {};
    if (first) Object.keys(old).forEach(function (c) { E.push({ date: first.date, t: c, k: 'old', p: P.old, x: '예전에 맡았던 클럽', meet: 0 }); });
    mine.forEach(function (m) {
      var gf = +m.gf, ga = +m.ga; if (isNaN(gf) || isNaN(ga)) return; var mg = Math.abs(gf - ga), sc = gf + '-' + ga, where = m.home ? '홈' : '원정', res = { W: '승', D: '무', L: '패' }[m.res] || '';
      if (!isLeague(m, lgComp)) {
        var st = String(m.st || ''), fin = /결승|final/i.test(st) && !/준결승|semi|quarter|8강|16강|4강/i.test(st);
        if (m.pen) E.push({ date: m.date, t: m.opp, k: 'pen', p: P.pen, x: (m.comp || '컵') + ' ' + sc + ' · 승부차기 ' + (m.pen === 'W' ? '승리' : '탈락'), r: m.pen === 'W' ? 'W' : 'L' });
        else if (fin) E.push({ date: m.date, t: m.opp, k: 'fin', p: P.fin, x: (m.comp || '') + ' 결승 ' + sc + ' ' + res, r: m.res });
        else if (st && !/조|그룹|group|리그 ?페이즈|league ?phase|예선|qualif/i.test(st) && m.res !== 'D') E.push({ date: m.date, t: m.opp, k: 'ko', p: P.ko, x: (m.comp || '') + ' ' + st + ' ' + sc + ' ' + res, r: m.res });
      }
      if (mg >= 4) E.push({ date: m.date, t: m.opp, k: 'big', p: P.big, x: where + ' ' + sc + (m.res === 'W' ? ' 대승' : ' 대패'), r: m.res });
      else if (mg <= 1) E.push({ date: m.date, t: m.opp, k: 'close', p: P.close, x: where + ' ' + sc + ' ' + res, r: m.res });
    });
    // late winners and red cards: Yagobi's own match records (the matches it watched live)
    var recs = []; try { recs = (Y.mcStore(d).list || []); } catch (e) { }
    recs.forEach(function (r) {
      if (!r || !r.date || !Array.isArray(r.ev) || !r.ev.length) return; var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, opp = mh ? r.away : r.home; if (!opp) return; if (!same(mh ? r.home : r.away, d.club)) return;   // an-club-v1: a match of this career's earlier club is not this club's rivalry
      var us = +(mh ? r.hs : r['as']) || 0, th = +(mh ? r['as'] : r.hs) || 0, gl = r.ev.filter(function (e) { return e && (e.k === 'goal' || e.k === 'og') && e.t != null; }).sort(function (a, b) { return a.t - b.t; }), last = gl[gl.length - 1];
      if (last && Math.abs(us - th) === 1 && +last.t >= 85) { var ours = (last.home === mh) !== (last.k === 'og'); if (ours === (us > th)) E.push({ date: r.date, t: opp, k: 'late', p: P.late, x: last.t + '분 결승골' + (last.who ? ' · ' + last.who : '') + (us > th ? '' : ' 허용') + ' · ' + us + '-' + th, r: us > th ? 'W' : 'L', meet: 0 }); }
      var red = r.ev.filter(function (e) { return e && e.k === 'red'; }).length; if (red) E.push({ date: r.date, t: opp, k: 'red', p: P.red, x: '퇴장 ' + red + '장 · ' + us + '-' + th, meet: 0 });
    });
    Object.keys(S.ev).forEach(function (k) { E.push(S.ev[k]); });
    return E.sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
  }
  // race clashes and transfers can't be rebuilt later (the table moves on, the market list is one season): keep them
  function remember(d, S) {
    var ch = false, gd = String(d.gameDate || '').slice(0, 10), T = d.table || [], me = T.filter(function (r) { return r.mine; })[0], st = d.status || {};
    var played = +st.played || +(me && me.played) || 0, total = played + (+st.remaining || 0);
    (d.recent || []).forEach(function (g) {
      if (!g || !g.league || !g.date || !g.opp || !me || !gd) return; if ((Date.parse(gd) - Date.parse(g.date)) / 864e5 > 10) return;
      var k = g.date + '|' + g.opp + '|race'; if (S.ev[k]) return; var or = T.filter(function (r) { return same(r.team, g.opp); })[0]; if (!or || !total || played < total * 0.55) return;
      var gap = Math.abs((+me.points || 0) - (+or.points || 0)), n = T.length || 20, hi = me.pos <= 6 && or.pos <= 6, lo = me.pos > n - 6 && or.pos > n - 6;
      if (gap <= 6 && (hi || lo)) { S.ev[k] = { date: g.date, t: g.opp, k: 'race', p: P.race, x: (hi ? (me.pos <= 2 || or.pos <= 2 ? '우승 · 승격 경쟁' : '상위권 경쟁') : '잔류 경쟁') + ' · 승점 ' + gap + '점 차 · ' + g.gf + '-' + g.ga, r: g.res }; ch = true; }
    });
    var m = d.market || {}, deals = [];
    (m.arrivals || []).forEach(function (t) { deals.push([t, 1]); }); (m.departures || []).forEach(function (t) { deals.push([t, 0]); });
    var fees = deals.filter(function (x) { return !x[0].loan; }).map(function (x) { return +x[0].amount || 0; }).sort(function (a, b) { return b - a; }), cut = Math.max(1e6, fees[2] || 0);
    deals.forEach(function (x) {
      var t = x[0]; if (!t || !t.club || !t.player || !t.date || t.loan || (+t.amount || 0) < cut) return; var k = t.date + '|' + t.club + '|' + t.player; if (S.ev[k]) return;
      S.ev[k] = { date: String(t.date).slice(0, 10), t: t.club, k: 'xfer', p: P.xfer, x: (x[1] ? t.player + ' 영입 (' + t.club + '에서' : t.player + ', ' + window.YG.ro(t.club) + ' 이적 (') + (money(t.amount) ? ' · ' + money(t.amount) : '') + ')', pid: t.id, pn: t.player, out: x[1] ? 0 : 1, meet: 0 }; ch = true;
    });
    var ks = Object.keys(S.ev); if (ks.length > 400) ks.sort(function (a, b) { return String(S.ev[a].date).localeCompare(String(S.ev[b].date)); }).slice(0, ks.length - 400).forEach(function (k) { delete S.ev[k]; });
    return ch;
  }

  // ── the one calculator: replay the events in order, cooling by season ──
  var MEMO = { k: null, v: null };
  function model(d) {
    var S = load(d), mk = key(d) + '|' + (d.gameDate || '') + '|' + (Y.state.rvV || 0); if (MEMO.k === mk) return MEMO.v;
    var E = events(d, S), T = {}, fmL = function (t) { return inList(d.rivalsFierce, t) || inList(d.rivals, t) || !!(Y.derbyName && (Y.derbyName(d.club || '', t) || {}).pair); };
    var get = function (t) { var k = Object.keys(T).filter(function (x) { return same(x, t); })[0]; return T[k || t] = T[k || t] || { t: k || t, heat: 0, met: {}, ev: [], born: null, cold: null, why: [], byK: {} }; };
    var nowS = seasonOf(d.gameDate || (E[E.length - 1] || {}).date || '2026-08-01'), curS = E.length ? seasonOf(E[0].date) : nowS;
    var roll = function (to) { while (curS < to) { Object.keys(T).forEach(function (k) { var x = T[k]; var f = x.met[curS] ? 0.8 : 0.5; x.heat *= f; Object.keys(x.byK).forEach(function (q) { x.byK[q] *= f; }); if (x.born && !x.cold && x.heat < COLD) x.cold = (curS + 1) + '-07-01'; }); curS++; } };
    var nBorn = function () { return Object.keys(T).filter(function (k) { return T[k].born && !T[k].cold; }).length; };
    E.forEach(function (e) {
      roll(seasonOf(e.date)); var x = get(e.t), h0 = x.heat + e.p; x.heat = Math.min(100, h0); x.byK[e.k] = (x.byK[e.k] || 0) + e.p; if (h0 > 100) Object.keys(x.byK).forEach(function (q) { x.byK[q] *= 100 / h0; }); x.ev.push(e); if (e.meet !== 0) x.met[seasonOf(e.date)] = 1;
      if (!x.born && !fmL(x.t) && x.heat >= BORN && nBorn() < MAXB) { x.born = e.date; x.bornEv = e; x.bornHeat = Math.round(x.heat); var tot = {}; x.ev.forEach(function (q) { tot[q.k] = (tot[q.k] || 0) + q.p; }); x.why = Object.keys(tot).sort(function (a, b) { return tot[b] - tot[a]; }).slice(0, 2).map(function (k) { return KO[k]; }); }
      else if (x.born && x.cold && x.heat >= BORN) x.cold = null;   // an old feud flares up again
    });
    roll(nowS);
    // records from the career log (same numbers as the match log everywhere else)
    var log = (Y.recordMatches(d) || []).filter(function (m) { return m && m.opp && !friendly(m) && (!m.club || m.club === d.club); });   // this club only (PC 12-05: another save's 노리치 games were counted)
    var rec = function (t) { var g = log.filter(function (m) { return same(m.opp, t); }), r = { n: g.length, w: 0, d: 0, l: 0, gf: 0, ga: 0, g: g }; g.forEach(function (m) { if (m.res === 'W') r.w++; else if (m.res === 'L') r.l++; else r.d++; r.gf += +m.gf || 0; r.ga += +m.ga || 0; }); return r; };
    var list = [], seen = {};
    var add = function (t, tier) { if (!t || Object.keys(seen).some(function (k) { return same(k, t); })) return; seen[t] = 1; var x = get(t), dn = Y.derbyName ? Y.derbyName(d.club || '', t) : null; list.push({ t: x.t === t ? t : x.t, tier: tier, heat: Math.round(x.heat), nextS: Math.round(x.heat * (x.met[nowS] ? 0.8 : 0.5)), metNow: !!x.met[nowS], byK: x.byK, ev: x.ev, born: x.born, bornEv: x.bornEv, bornHeat: x.bornHeat, cold: x.cold, why: x.why, dn: dn && dn.ko || '', r: rec(t) }); };
    (d.rivalsFierce || []).forEach(function (t) { add(t, 'derby'); });
    Object.keys(T).forEach(function (k) { var dn = Y.derbyName && Y.derbyName(d.club || '', k); if (dn && dn.pair) add(k, 'derby'); });
    Object.keys(T).filter(function (k) { return T[k].born && !T[k].cold; }).forEach(function (k) { add(k, 'born'); });
    (d.rivals || []).forEach(function (t) { add(t, 'fm'); });
    Object.keys(T).filter(function (k) { return !T[k].born && T[k].heat >= CAND; }).sort(function (a, b) { return T[b].heat - T[a].heat; }).slice(0, 3).forEach(function (k) { add(k, 'cand'); });
    Object.keys(T).filter(function (k) { return T[k].born && T[k].cold; }).forEach(function (k) { add(k, 'cold'); });
    var ord = { derby: 0, born: 1, cand: 2, fm: 3, cold: 4 };
    list.sort(function (a, b) { return ord[a.tier] - ord[b.tier] || b.heat - a.heat || b.r.n - a.r.n; });
    // rv-warm-v1 (12-11): the teams warming up below 후보 (온도 40), so an empty tab can say who is closest
    var warm = Object.keys(T).filter(function (k) { return !T[k].born && T[k].heat > 0 && T[k].heat < CAND && !list.some(function (q) { return same(q.t, k); }); }).sort(function (a, b) { return T[b].heat - T[a].heat; }).slice(0, 3).map(function (k) { var x = T[k], why = Object.keys(x.byK).sort(function (a, b) { return x.byK[b] - x.byK[a]; })[0]; return { t: x.t, heat: Math.round(x.heat), why: why ? KO[why] || '' : '', n: rec(x.t).n }; });
    MEMO.k = mk; MEMO.v = { list: list, S: S, warm: warm }; return MEMO.v;
  }

  // ── once per FM day (never during our match): keep events, refresh the cache, announce a birth ──
  function tick(d) {
    if (!d || !d.club || !d.gameDate || (Y.matchOn && Y.matchOn())) return;
    var S = load(d), day = String(d.gameDate).slice(0, 10); if (S.day === day) return;
    var ch = remember(d, S); S.day = day; if (ch) MEMO.k = null;
    var M; try { MEMO.k = null; M = model(d); } catch (e) { Y.diag && Y.diag('rival', e); return; }
    var born = M.list.filter(function (x) { return x.tier === 'born'; }), first = !S.init;
    S.c = { day: day, born: born.map(function (x) { return x.t; }), cold: M.list.filter(function (x) { return x.tier === 'cold'; }).map(function (x) { return x.t; }) };
    born.forEach(function (x) {
      if (S.ann[x.t] === x.born) return; S.ann[x.t] = x.born;
      var age = (Date.parse(day) - Date.parse(x.born)) / 864e5; if (first || !(age >= 0 && age <= 14)) return;   // a backlog found on the first run stays quiet
      var line = (x.why || []).join(' + ') + ' · 온도 ' + x.bornHeat;
      try { if (Y.onNote) Y.onNote('🔥', '새 라이벌 탄생 · ' + x.t, line, 'rival'); } catch (e) { }
      try { var L = Y.loadJson('yagobi.outlets.leads', null) || { list: [] }; (L.list = L.list || []).unshift({ date: day, outlet: '', head: '"이제 ' + window.YG.jos(x.t, '은', '는') + ' 그냥 상대가 아니다"', src: 'rival' }); if (L.list.length > 30) L.list.length = 30; Y.saveJson('yagobi.outlets.leads', L); } catch (e) { }
    });
    S.init = 1; save(d, S);
    if (Y.state.view === 'rival') try { Y.rerender && Y.rerender(); } catch (e) { }
  }
function diaryOld(d) {
    var log = Y.recordMatches(d);
    if (log.length < 4) return '<div class="card rdiary"><h3>📓 라이벌 일지<small>커리어 전체</small></h3><p class="empty">Yagobi가 본 경기가 쌓이면(4경기 이상) 더비, 천적, 단골 먹잇감과의 역대 전적이 여기에 정리돼요. 시즌이 바뀌어도, 클럽을 옮겨도 계속 쌓여요.</p></div>';
    var by = {}; log.forEach(function (m) { (by[m.opp] = by[m.opp] || []).push(m); });
    var derby = d.extras && d.extras.rival && d.extras.rival.team;
    var teams = Object.keys(by);
    var stat = function (t) { var g = by[t] || [], w = 0, dr = 0, l = 0, gf = 0, ga = 0; g.forEach(function (m) { if (m.res === 'W') w++; else if (m.res === 'L') l++; else dr++; gf += m.gf; ga += m.ga; }); return { t: t, g: g, w: w, d: dr, l: l, gf: gf, ga: ga }; };
    var all = teams.map(stat);
    var most = all.slice().sort(function (a, b) { return b.g.length - a.g.length; })[0];
    var nemesis = all.filter(function (x) { return x.g.length >= 2 && x.l > x.w; }).sort(function (a, b) { return (b.l - b.w) - (a.l - a.w); })[0];
    var prey = all.filter(function (x) { return x.g.length >= 2 && x.w > x.l; }).sort(function (a, b) { return (b.w - b.l) - (a.w - a.l); })[0];
    var picks = [];
    if (derby && by[derby]) picks.push(['⚔️ 더비', stat(derby)]);
    if (nemesis && nemesis.t !== derby) picks.push(['😈 천적', nemesis]);
    if (prey && prey.t !== derby) picks.push(['🍖 단골 먹잇감', prey]);
    if (most && most.g.length >= 2 && picks.every(function (p) { return p[1].t !== most.t; })) picks.push(['🔁 가장 많이 만난 팀', most]);
    if (!picks.length) return '';
    var sel = picks.filter(function (p) { return p[1].t === Y.state.rivalPick; })[0] || picks[0], x = sel[1];
    var tot = Math.max(1, x.g.length), next = (d.next || []).filter(function (g) { return g.opp === x.t; })[0];
    var best = x.g.slice().sort(function (a, b) { return (b.gf - b.ga) - (a.gf - a.ga); })[0], worst = x.g.slice().sort(function (a, b) { return (a.gf - a.ga) - (b.gf - b.ga); })[0];
    var streak = 0, sres = null; x.g.slice().reverse().forEach(function (m) { if (sres === null) { sres = m.res; streak = 1; } else if (m.res === sres && streak > 0) streak++; else streak = -Math.abs(streak); });
    streak = Math.abs(streak);
    return '<div class="card rdiary"><h3>📓 라이벌 일지<small>커리어 전체 · Yagobi가 본 경기부터 쌓여요</small></h3>'
      + '<div class="seg small" id="rivalPick">' + picks.map(function (p) { return '<button type="button" data-rival="' + esc(p[1].t) + '" class="' + (p === sel ? 'on' : '') + '">' + p[0] + '</button>'; }).join('') + '</div>'
      + '<div class="rd-head">' + Y.teamLogo(d, x.t, 'tlogo big') + '<div><b>vs ' + esc(x.t) + '</b><span>' + x.g.length + '경기 ' + x.w + '승 ' + x.d + '무 ' + x.l + '패 · ' + x.gf + '득 ' + x.ga + '실</span></div>'
      + (next ? '<em class="rd-next">다음 맞대결 ' + Y.md(next.date) + (Y.topDate(d) ? ' · ' + dTxt(Math.max(0, Math.round((Date.parse(String(next.date).slice(0, 10)) - Date.parse(String(Y.topDate(d)).slice(0, 10))) / 86400000))) : '') + '</em>' : '') + '</div>'
      + '<div class="rv-bar"><i class="w" style="width:' + (x.w * 100 / tot) + '%"></i><i class="d" style="width:' + (x.d * 100 / tot) + '%"></i><i class="l" style="width:' + (x.l * 100 / tot) + '%"></i></div>'
      + '<div class="rd-facts">' + (best && best.gf > best.ga ? '<span>🏆 최고의 날: ' + Y.md(best.date) + ' ' + best.gf + '-' + best.ga + '</span>' : '') + (worst && worst.gf < worst.ga ? '<span>💀 악몽: ' + Y.md(worst.date) + ' ' + worst.gf + '-' + worst.ga + '</span>' : '') + (streak >= 2 && sres ? '<span>' + (sres === 'W' ? '🔥 ' + streak + '연승 중' : sres === 'L' ? '🥶 ' + streak + '연패 중' : '🤝 ' + streak + '연속 무') + '</span>' : '') + '</div>'
      + '<div class="rd-games">' + x.g.slice().reverse().slice(0, 8).map(function (m) { return '<div class="mrow"><i class="rb ' + m.res + '">' + { W: '승', D: '무', L: '패' }[m.res] + '</i><span>' + Y.ymd(m.date) + '</span><b>' + (m.home ? '홈' : '원정') + ' ' + m.gf + '-' + m.ga + '</b><small>' + esc(m.comp || '') + (m.club && m.club !== d.club ? ' · ' + esc(m.club) + ' 시절' : '') + '</small></div>'; }).join('') + '</div></div>';
  }

  // ── screen: 기록 › 라이벌 ──
  function badge(d, t, big) {
    var lg = ''; try { lg = Y.teamLogo ? Y.teamLogo(d, t, 'rv-lg' + (big ? ' big' : '')) : ''; } catch (e) { }
    var nm0 = String(t || '?').replace(/^(FC|AFC|CF)\s+/i, '').trim(), ini = /[\uac00-\ud7a3]/.test(nm0) ? nm0.split(/\s+/)[0].slice(0, 2) : nm0.split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase();
    var hs = 0; for (var i = 0; i < nm0.length; i++) hs = (hs * 31 + nm0.charCodeAt(i)) | 0;   // rv-mono-v1: ring colour fixed per club name
    return '<span class="rv-bd' + (big ? ' big' : '') + '" style="--rvc:' + RING[Math.abs(hs) % RING.length] + '"><i>' + esc(ini) + '</i>' + lg + '</span>';
  }
  function tierTag(x) { var T = TIER[x.tier] || TIER.cand; return '<span class="rv-tg ' + T[1] + '">' + T[0] + '</span>'; }
  function heatBar(h, sc) { sc = Math.min(100, Math.max(75, sc || 0)); var w = h > 0 ? Math.min(100, Math.max(10, h * 100 / sc)) : 0; return '<span class="rv-ht"><span><i style="width:' + w.toFixed(1) + '%"></i><u style="left:' + (BORN * 100 / sc).toFixed(1) + '%" title="라이벌 기준 ' + BORN + '"></u></span><b>' + h + '</b></span>'; }   // rv-bar-v2
  // rv-why-v1: every head-to-head in one list, with what each one did to the heat (±0 when nothing)
  function timeline(d, x) {
    var rows = [], used = {}, dk = function (v) { return String(v || '').slice(0, 10); };
    x.r.g.forEach(function (m) { var ev = x.ev.filter(function (e, i) { if (used[i] || dk(e.date) !== dk(m.date)) return false; used[i] = 1; return true; }); rows.push({ date: dk(m.date), m: m, ev: ev }); });
    x.ev.forEach(function (e, i) { if (!used[i]) rows.push({ date: dk(e.date), m: null, ev: [e] }); });
    rows.sort(function (a, b) { return b.date.localeCompare(a.date); });
    var plain = { close: 1, big: 1 };
    return rows.slice(0, 8).map(function (o) {
      var m = o.m, p = o.ev.reduce(function (s, e) { return s + e.p; }, 0), fe = o.ev.filter(function (e) { return e.pid != null; })[0];
      var res = m ? '<span class="r rg-' + esc(m.res) + '">' + ({ W: '승', D: '무', L: '패' }[m.res] || '') + ' ' + esc(m.gf + '-' + m.ga) + '</span>' : '<span class="r">–</span>';
      var tags = o.ev.map(function (e) { return KO[e.k]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' · ');
      var more = o.ev.filter(function (e) { return !plain[e.k]; }).map(function (e) { return e.x; }).join(' · ');
      var main = m ? (m.home ? '홈' : '원정') + (m.comp ? ' · ' + m.comp : '') : (o.ev[0] && o.ev[0].x || '');
      var sub = m ? (tags ? tags + (more ? ' · ' + more : '') : '온도 변화 없음') : tags;
      var born = x.bornEv && o.ev.indexOf(x.bornEv) >= 0 && x.tier !== 'derby' && x.tier !== 'fm';
      return '<div class="rv-ev' + (p ? '' : ' z') + '"><span class="d">' + esc(Y.ymd(o.date).slice(2)) + '</span>' + res + '<span class="t">' + (fe && Y.faceHtml ? Y.faceHtml(fe.pid, fe.pn, 'face rv-fc') : '') + '<span>' + esc(main) + '<small>' + esc(sub) + '</small></span></span><b>' + (p ? '+' + p : '±0') + '</b></div>'
        + (born ? '<div class="rv-ev born"><span class="d">' + esc(Y.ymd(o.date).slice(2)) + '</span><span class="r"></span><span class="t"><span>🔥 라이벌 탄생 · 온도 ' + BORN + ' 넘음</span></span><b>' + x.bornHeat + '</b></div>' : '');
    }).join('');
  }
  // rv-src-v1: where today's heat came from (each reason cools with the same season factors, so they add up to the heat)
  function sources(x) {
    var K = Object.keys(x.byK || {}).filter(function (k) { return x.byK[k] > 0; }); if (!x.heat || !K.length) return '';
    var raw = K.map(function (k) { return [k, x.byK[k]]; }), fl = raw.map(function (r) { return [r[0], Math.floor(r[1]), r[1] - Math.floor(r[1])]; }), left = x.heat - fl.reduce(function (s, r) { return s + r[1]; }, 0);
    fl.slice().sort(function (a, b) { return b[2] - a[2]; }).forEach(function (r) { if (left > 0) { r[1]++; left--; } });
    fl = fl.filter(function (r) { return r[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 5); if (!fl.length) return '';
    var mx = fl[0][1];
    return '<div class="rv-src"><h4>온도는 어디서 왔나<small>지금 ' + x.heat + '</small></h4>' + fl.map(function (r) { return '<div><span>' + esc(KO[r[0]]) + '</span><span class="b"><i style="width:' + (r[1] * 100 / mx).toFixed(1) + '%"></i></span><em>' + r[1] + '</em></div>'; }).join('') + '</div>';
  }
  function sub(x) { return x.dn || (x.tier === 'born' || x.tier === 'cold' || x.tier === 'cand' ? (x.why || []).join(' · ') || (x.tier === 'cand' ? '온도 ' + x.heat : '') : x.tier === 'fm' ? 'FM 라이벌' : 'FM 숙적'); }
  function seasonHeat(x, nowS) {
    var S = {}, h = 0, cs = null; x.ev.forEach(function (e) { var s = seasonOf(e.date); if (cs != null) while (cs < s) { S[cs] = Math.round(h); h *= x.ev.some(function (q) { return q.meet !== 0 && seasonOf(q.date) === cs; }) ? 0.8 : 0.5; cs++; } cs = s; h = Math.min(100, h + e.p); });
    if (cs != null) { while (cs < nowS) { S[cs] = Math.round(h); h *= x.ev.some(function (q) { return q.meet !== 0 && seasonOf(q.date) === cs; }) ? 0.8 : 0.5; cs++; } S[cs] = Math.round(h); }
    return Object.keys(S).sort().slice(-5).map(function (k) { return [+k, S[k]]; });
  }
  function people(d, x) {
    var out = [], recs = []; try { recs = Y.mcStore(d).list || []; } catch (e) { }
    var us = {}, them = {}; recs.forEach(function (r) { if (!r) return; var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, opp = mh ? r.away : r.home; if (!same(opp, x.t)) return; if (!same(mh ? r.home : r.away, d.club)) return;
      ((mh ? r.hMen : r.aMen) || []).forEach(function (m) { if (m && m.name && +m.goals) us[m.name] = (us[m.name] || 0) + (+m.goals); });
      ((mh ? r.aMen : r.hMen) || []).forEach(function (m) { if (m && m.name && +m.goals) them[m.name] = (them[m.name] || 0) + (+m.goals); }); });
    var top = function (o) { return Object.keys(o).sort(function (a, b) { return o[b] - o[a]; })[0]; }, sq = function (n) { return (d.squad || []).filter(function (p) { return same(p.name, n); })[0]; };
    var a = top(us); if (a && us[a] >= 2) { var p = sq(a); out.push(['ok', '라이벌 킬러', a, x.t + '전 ' + us[a] + '골', p && p.id]); }
    var xf = x.ev.filter(function (e) { return e.k === 'xfer'; }).slice(-1)[0]; if (xf) out.push([xf.out ? 'bad' : 'warn', xf.out ? '건너간 선수' : '데려온 선수', xf.pn, String(xf.date).slice(2, 7).replace('-', '.') + (xf.out ? ' ' + window.YG.ro(x.t) : ' ' + x.t + '에서'), xf.pid]);
    var b = top(them); if (b && them[b] >= 2 && !(xf && same(xf.pn, b))) out.push(['warn', '악몽', b, '우리 상대로 ' + them[b] + '골', null]);
    return out.slice(0, 3);
  }
  // next-eight-v1 (PC 01-02, after the away derby: '남은 맞대결이 없어요' with the home one still to come): the read brings the next eight matches only
  function none(d, w) { var n = (d.next || []).length; return n >= 8 ? '다음 ' + n + '경기 안에는 ' + w + ' 없어요' : n || !((d.status || {}).remaining > 0) ? '일정에 남은 ' + w + ' 없어요' : '아직 읽은 일정이 없어요'; }
  // rv-stage-v1 (방 점검 12-26, jacob "셋 다"): both clubs in their own colours with big crests, our record between them, then the last
  //   meetings with our scorers and the next one. G = null: the list below already has every meeting, so only the next one is added.
  function stage(d, t, R, G, sub, tag) {
    var T = d.table || [], me = T.filter(function (r) { return r.mine; })[0], op = T.filter(function (r) { return same(r.team, t); })[0];
    var pos = function (r) { return r && r.pos ? r.pos + '위 · 승점 ' + (+r.points || 0) : ''; };
    var c = String(d.color || ''), rgb = /^#?([0-9a-f]{6})$/i.exec(c), own = rgb ? [0, 2, 4].map(function (i) { return parseInt(rgb[1].substr(i, 2), 16); }) : (c.match(/^rgb\((\d+)\D+(\d+)\D+(\d+)/i) || []).slice(1).map(Number);
    var side = function (n, l2, l3, us) { return '<div class="' + (us ? 'us' : 'op') + '"' + (us && own.length === 3 ? ' style="background:' + ground(own) + '"' : '') + '><p>' + (us ? '' : tag || '') + '<b>' + esc(n) + '</b>' + [l2, l3].filter(Boolean).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</p>' + badge(d, n, 1) + '</div>'; };
    var nx = (d.next || []).filter(function (g) { return same(g.opp, t); })[0], day = Y.topDate ? Y.topDate(d) : d.gameDate;
    var n = nx && nx.date && day ? Math.max(0, Math.round((Date.parse(String(nx.date).slice(0, 10)) - Date.parse(String(day).slice(0, 10))) / 864e5)) : null;
    var gap = nx && nx.league && me && op ? Math.abs((+me.points || 0) - (+op.points || 0)) : null;
    var next = nx ? '<div class="nx"><small>다음 맞대결' + (n == null ? '' : n ? ' · ' + n + '일 뒤' : ' · 오늘') + '</small><b>' + (+String(nx.date).slice(5, 7)) + '월 ' + (+String(nx.date).slice(8, 10)) + '일 ' + (nx.home ? '홈' : '원정') + '</b><span>' + esc(nx.comp || '') + (gap == null ? '' : '<i> · </i>' + (gap ? '지금 승점 ' + gap + '점 차예요' : '지금 승점이 같아요')) + '</span></div>'
      : '<div class="nx no"><small>다음 맞대결</small><span>' + none(d, '맞대결이') + '</span></div>';
    var past = (G || []).slice(-3).map(function (m) {
      var who = m.pen ? '승부차기에서 ' + (m.pen === 'W' ? '이겼어요' : '졌어요') : scorers(d, m);
      return '<div><small>' + esc(Y.ymd(m.date) + ' · ' + (m.home ? '홈' : '원정')) + '</small><b class="r' + esc(m.res) + '">' + m.gf + '-' + m.ga + '</b><span title="' + esc(who) + '">' + esc(who || m.comp || '') + '</span></div>'; }).join('');
    return '<div class="rv-vs' + (G ? '' : ' s') + '"><div class="v">' + side(d.club || '', pos(me), '', 1) + '<div class="m"><small>우리 기준 전적' + (R.fm ? ' · FM 기록' : '') + '</small>' + (R.n ? '<b>' + R.w + '승</b><em>' + R.d + '무 ' + R.l + '패</em><small>' + R.gf + '골 넣고 ' + R.ga + '골 내줌</small>' : '<em>아직 없어요</em>') + '</div>' + side(t, pos(op), sub) + '</div><div class="p">' + past + next + '</div></div>';
  }
  // our scorers of one meeting: 야고비's match record first, the per-match ledger of this season second
  function scorers(d, m) {
    var dt = String(m.date).slice(0, 10), L = null, on = function (g) { return g && String(g.date).slice(0, 10) === dt; };
    try { var r = (Y.mcStore(d).list || []).filter(on)[0]; if (r) L = ((r.mineHome != null ? r.mineHome : same(r.home, d.club)) ? r.hMen : r.aMen || []).map(function (p) { return [p.name, +p.goals || 0]; }); } catch (e) { }
    if (!L || !L.some(function (p) { return p[1]; })) try { var g = (Y.perfAll(d).games || []).filter(on)[0]; if (g && !g.multi) L = (g.ps || []).map(function (p) { return [p.n, +p.g || 0]; }); } catch (e) { }
    return (L || []).filter(function (p) { return p[1]; }).map(function (p) { return Y.lastName(p[0]) + (p[1] > 1 ? ' ' + p[1] + '골' : ''); }).join(', ');
  }
  // a club colour darkened until white text reads well on it
  function ground(c) {
    var lum = function (v) { return v.reduce(function (s, x, i) { x /= 255; return s + (x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4)) * [.2126, .7152, .0722][i]; }, 0); };
    c = c.slice(); for (var i = 0; i < 24 && lum(c) > .07; i++) c = c.map(function (x) { return x * .9; });
    return 'rgb(' + c.map(Math.round).join(',') + ')';
  }
  // the other club's colour comes from its crest: the most common strong colour, else the plain grey of the CSS stays
  var TINT = {};
  document.addEventListener('load', function (e) {
    var im = e.target; if (!im.classList || !im.classList.contains('rv-lg') || !im.closest('.rv-vs')) return;
    im.parentNode.classList.add('ok'); var box = im.closest('.op'); if (!box) return;
    if (TINT[im.src] == null) try {
      var cv = document.createElement('canvas'), x = cv.getContext('2d'), B = {}, best = null; cv.width = cv.height = 24; x.drawImage(im, 0, 0, 24, 24);
      for (var q = x.getImageData(0, 0, 24, 24).data, i = 0; i < q.length; i += 4) {
        var hi = Math.max(q[i], q[i + 1], q[i + 2]), lo = Math.min(q[i], q[i + 1], q[i + 2]); if (q[i + 3] < 200 || hi < 50 || hi - lo < hi * .4) continue;
        var k = [q[i] >> 6, q[i + 1] >> 6, q[i + 2] >> 6].join(), b = B[k] = B[k] || [0, 0, 0, 0]; b[0]++; b[1] += q[i]; b[2] += q[i + 1]; b[3] += q[i + 2]; if (!best || b[0] > best[0]) best = b;
      }
      TINT[im.src] = best && best[0] > 12 ? ground([best[1] / best[0], best[2] / best[0], best[3] / best[0]]) : '';
    } catch (err) { TINT[im.src] = ''; }
    var v = TINT[im.src], u = box.parentNode.querySelector('.us'), near = function (a, b) { a = a.match(/\d+/g); b = b.match(/\d+/g); return a && b && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 60; };
    if (v && !(u && u.style.background && near(v, u.style.background))) box.style.background = v;   // two clubs of one colour: theirs stays grey
  }, true);
  // rv-warm-v1 (12-11): the empty tab was one sentence on a blank page → the three teams closest to becoming a rival, with their 온도 bar
  //   (후보 at 40, rival at 60), or — before any heat at all — the table neighbours to watch. Read-only, same model.
  function emptyHtml(d, W) {
    var rows = W.map(function (w) { return '<div class="rv-wm"><span class="rv-wn">' + badge(d, w.t) + '<b>' + esc(w.t) + '</b><small>' + (w.why ? esc(w.why) + ' · ' : '') + w.n + '번 만남</small></span><span class="rv-wb"><i style="width:' + Math.min(100, w.heat / 60 * 100).toFixed(0) + '%"></i><u style="left:' + (CAND / 60 * 100).toFixed(0) + '%"></u></span><b class="rv-wh">' + w.heat + '°</b></div>'; }).join('');
    if (!rows) { var T0 = d.table || [], me = -1; T0.forEach(function (r, i) { if (r.me || r.team === d.club) me = i; });
      var nb = me < 0 ? [] : [T0[me - 1], T0[me + 1]].filter(Boolean);
      rows = nb.map(function (r) { return '<div class="rv-wm"><span class="rv-wn">' + badge(d, r.team) + '<b>' + esc(r.team) + '</b><small>순위 바로 ' + (T0.indexOf(r) < me ? '위' : '아래') + ' · ' + r.pos + '위</small></span><span class="rv-wb"><i style="width:0"></i><u style="left:' + (CAND / 60 * 100).toFixed(0) + '%"></u></span><b class="rv-wh">0°</b></div>'; }).join(''); }
    // rv-r8 (jacob 12-22 시안 R8): before a rival exists, the warmest team gets the big box (record, last meeting, next meeting from our own match log),
    //   and the table neighbours are listed under the warm teams so the page is not half empty.
    var hero = '';
    if (W.length) { var w0 = W[0], G = (Y.recordMatches(d) || []).filter(function (m) { return m && m.opp && same(m.opp, w0.t) && !friendly(m) && (!m.club || m.club === d.club); }), R = { w: 0, d: 0, l: 0 };
      G.forEach(function (m) { R[m.res === 'W' ? 'w' : m.res === 'L' ? 'l' : 'd']++; });
      R.n = G.length; R.gf = G.reduce(function (t, m) { return t + (+m.gf || 0); }, 0); R.ga = G.reduce(function (t, m) { return t + (+m.ga || 0); }, 0);
      hero = '<div class="card rv rv-e8">' + stage(d, w0.t, R, G, w0.heat + '°' + (w0.why ? ' · ' + w0.why : '')) + '</div>';
      var T1 = d.table || [], me1 = -1; T1.forEach(function (r, i) { if (r.mine) me1 = i; });
      if (me1 >= 0) rows += [T1[me1 - 1], T1[me1 + 1]].filter(function (r) { return r && !W.some(function (q) { return same(q.t, r.team); }); }).map(function (r) { return '<div class="rv-wm"><span class="rv-wn">' + badge(d, r.team) + '<b>' + esc(r.team) + '</b><small>순위 바로 ' + (T1.indexOf(r) < me1 ? '위' : '아래') + ' · ' + r.pos + '위 · 승점 ' + Math.abs((+r.points || 0) - (+T1[me1].points || 0)) + '점 차</small></span><span class="rv-wb"><i style="width:0"></i><u style="left:' + (CAND / 60 * 100).toFixed(0) + '%"></u></span><b class="rv-wh">0°</b></div>'; }).join(''); }
    return (hero ? '<div class="rv-e8g">' + hero : '') + '<div class="card rv"><h3>' + (Y.yic ? Y.yic('rival', '⚔️', '라이벌') + ' ' : '') + '라이벌<small>아직 없어요 · 가장 가까운 팀</small></h3>'
      + '<style>.rv-e8g{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:16px;align-items:start}.rv-e8g>.card{margin:0}.rv-e8{padding:0;overflow:hidden;align-self:stretch;display:flex}@media(max-width:1100px){.rv-e8g{grid-template-columns:minmax(0,1fr)}}.rv-wm{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(90px,1fr) 44px;gap:12px;align-items:center;padding:8px 0;border-top:1px solid var(--line)}.rv-wm:first-of-type{border-top:0}.rv-wn{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;column-gap:10px;min-width:0}.rv-wn>:first-child{grid-row:1/3}.rv-wn>:is(b,small){grid-column:2}.rv-wn b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rv-wn small{color:var(--muted);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rv-wb{position:relative;height:8px;border-radius:4px;background:var(--soft)}.rv-wb i{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:var(--acc)}.rv-wb u{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--muted)}.rv-wh{text-align:right;font-size:14px}</style>'
      + (rows || '<p class="empty">경기가 쌓이면 여기 후보가 보여요.</p>')
      + '<p class="note" style="margin:8px 0 0">온도는 박빙 승부 · 막판 결승골 · 컵 맞대결 · 두 팀 사이 이적 같은 일로 올라요. 막대의 선(40°)을 넘으면 <b>라이벌 후보</b>, 60°면 <b>야고비가 만든 라이벌</b>이 돼요. FM이 정한 숙적이 있으면 바로 여기 나와요.</p></div>' + (hero ? '</div>' + (Y.modPiece ? Y.modPiece('fill3', 'rival', [d, W[0].t]) : '') : '');
  }
  // rv-fmh2h-v1 (PC 196: 라이벌 0-0-0 while 홈 said '지난 맞대결 패 2-3'): no meeting in our records yet → FM's own meetings with the next opponent.
  function recOf(d, x) {
    if (x.r.n) return x.r;
    var g = (d.next || []).filter(function (q) { return same(q.opp, x.t); })[0], r = { n: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, fm: 1 };
    ((g && g.meetings) || []).forEach(function (m) { if (!m || !m.res) return; r.n++; r[m.res === 'W' ? 'w' : m.res === 'L' ? 'l' : 'd']++; r.gf += +m.gf || 0; r.ga += +m.ga || 0; });
    return r.n ? r : x.r;
  }
  // rv-lg-v1: the empty right half holds this season's table line of both clubs (d.table only, nothing new read)
  function league(d, x) {
    var T = d.table || [], me = T.filter(function (r) { return r.mine; })[0], op = T.filter(function (r) { return same(r.team, x.t); })[0], h = '<div class="rv-lgc"><h4>이번 시즌 리그<small>우리 : ' + esc(x.t) + '</small></h4>';
    if (!me || !op) return h + '<p class="empty rv-none">지금은 같은 리그에 없어요.</p></div>';
    var pg = function (r, k) { return +r.played ? (+r[k] || 0) / +r.played : null; }, f2 = function (v) { return v == null ? '–' : v.toFixed(2); }, sg = function (v) { return (v > 0 ? '+' : '') + v; };
    var line = function (n, a, b, ta, tb, low) { var w = a === b || a == null || b == null ? 0 : (a > b) === !low ? 1 : 2; return '<div class="rv-lgr"><b class="' + (w === 1 ? 'up' : '') + '">' + ta + '</b><span>' + n + '</span><b class="' + (w === 2 ? 'up' : '') + '">' + tb + '</b></div>'; };
    var form = function (r) { return '<i class="rv-f5">' + String(r.form || '').slice(-5).split('').map(function (c) { return '<u class="' + c + '">' + ({ W: '승', D: '무', L: '패' }[c] || '') + '</u>'; }).join('') + '</i>'; };
    return h + line('순위', +me.pos, +op.pos, me.pos + '위', op.pos + '위', 1) + line('승점', +me.points, +op.points, me.points, op.points) + line('경기당 득점', pg(me, 'gf'), pg(op, 'gf'), f2(pg(me, 'gf')), f2(pg(op, 'gf')))
      + line('경기당 실점', pg(me, 'ga'), pg(op, 'ga'), f2(pg(me, 'ga')), f2(pg(op, 'ga')), 1) + line('득실차', +me.gd, +op.gd, sg(+me.gd || 0), sg(+op.gd || 0)) + (me.form || op.form ? '<div class="rv-lgr f">' + form(me) + '<span>최근 5경기</span>' + form(op) + '</div>' : '') + '</div>';
  }
  function html(d) {
    css(); var M; try { M = model(d); } catch (e) { Y.diag && Y.diag('rival.model', e); return '<div class="card"><p class="empty">라이벌을 계산하지 못했어요. 잠시 뒤 다시 열어 주세요.</p></div>'; }
    var L = M.list, st = Y.state;
    if (!L.length) return emptyHtml(d, M.warm || []);
    var sel = L.filter(function (x) { return x.t === st.rvPick; })[0] || null, nowS = seasonOf(d.gameDate || '2026-08-01');
    var hsc = L.reduce(function (m, q) { return Math.max(m, q.heat); }, 0), cnt = function (t) { return L.filter(function (x) { return x.tier === t; }).length; }, der = L.filter(function (x) { return x.tier === 'derby'; }), dr = { w: 0, d: 0, l: 0, n: 0 }; der.forEach(function (x) { dr.w += x.r.w; dr.d += x.r.d; dr.l += x.r.l; dr.n += x.r.n; });
    var hot = L.filter(function (x) { return x.tier !== 'cold'; }).slice().sort(function (a, b) { return b.heat - a.heat; })[0];
    var nx = null; (d.next || []).some(function (g) { var x = L.filter(function (q) { return q.tier !== 'cold' && q.tier !== 'cand' && same(q.t, g.opp); })[0]; if (x) { nx = { g: g, x: x }; return true; } return false; });
    // rv-pick-v1 (PC 195 Venezia: the first row had no games, so the tab opened on an empty card): open on the next rival match, else the hottest, else the most-met
    if (!sel) sel = (nx && nx.x) || (hot && hot.heat > 0 ? hot : null) || L.slice().sort(function (a, b) { return b.r.n - a.r.n; })[0] || L[0];
    var dd = function (g) { var t = Y.topDate ? Y.topDate(d) : d.gameDate; return t && g.date ? Math.max(0, Math.round((Date.parse(String(g.date).slice(0, 10)) - Date.parse(String(t).slice(0, 10))) / 864e5)) : null; };
    var k = '<div class="rv-k">'
      + '<div><small>' + (Y.yic ? Y.yic('rival', '⚔️', '라이벌') + ' ' : '') + '내 라이벌</small><b>' + L.filter(function (x) { return x.tier !== 'cold' && x.tier !== 'cand'; }).length + '<em>팀</em></b><span>더비 ' + cnt('derby') + ' · FM ' + cnt('fm') + ' · 야고비 ' + cnt('born') + (cnt('cand') ? ' · 후보 ' + cnt('cand') : '') + '</span></div>'
      + '<div><small>더비 통산</small><b>' + (dr.n ? dr.w + '-' + dr.d + '-' + dr.l : '–') + '</b><span>' + (dr.n ? dr.n + '경기 · 승률 ' + Math.round(dr.w * 100 / dr.n) + '%' : '야고비가 본 더비가 아직 없어요') + '</span></div>'
      + '<div' + (hot ? ' class="rv-kgo" role="button" tabindex="0" data-rvpick="' + esc(hot.t) + '" title="' + esc(hot.t) + ' 열기"' : '') + '><small>가장 뜨거운 라이벌</small><b class="rv-kt">' + (hot ? badge(d, hot.t) + esc(hot.t) + '<em>' + hot.heat + '</em>' : '–') + '</b><span>' + (hot ? esc((TIER[hot.tier] || TIER.cand)[0]) + (hot.born ? ' · ' + ym(hot.born) + ' 탄생' : '') : '') + '</span></div>'
      + '<div' + (nx ? ' class="rv-kgo" role="button" tabindex="0" data-rvpick="' + esc(nx.x.t) + '" title="' + esc(nx.x.t) + ' 열기"' : '') + '><small>다음 라이벌전</small><b>' + (nx ? (dd(nx.g) != null ? dTxt(dd(nx.g)) : Y.md(nx.g.date)) + '<em>vs ' + esc(nx.x.t) + '</em>' : '–') + '</b><span>' + (nx ? esc(Y.md(nx.g.date) + ' · ' + (nx.g.home ? '홈' : '원정') + (nx.x.dn ? ' · ' + nx.x.dn : '')) : none(d, '라이벌전이')) + '</span></div></div>';
    var grp = { derby: ['지역 더비', 'FM 숙적 · 실제 더비'], born: ['야고비가 만든 라이벌', '내 세이브의 악연'], cand: ['라이벌 후보', '온도 40 이상 · 조용히 기록만'], fm: ['FM 라이벌', ''], cold: ['식은 라이벌', '온도 30 밑'] }, lastT = null;
    var list = L.map(function (x) {
      var h = x.tier !== lastT ? '<div class="rv-gp">' + tierTag(x) + '<span>' + esc(grp[x.tier][1]) + '</span></div>' : ''; lastT = x.tier; var q = recOf(d, x);
      return h + '<button type="button" class="rv-row ' + x.tier + (x === sel ? ' on' : '') + '" data-rvpick="' + esc(x.t) + '">' + badge(d, x.t) + '<span class="rv-n"><b>' + esc(x.t) + '</b><em>' + esc(sub(x)) + '</em></span><span class="rv-wdl"' + (q.fm ? ' title="FM 기록"' : '') + '><b>' + q.w + '</b>-' + q.d + '-' + q.l + '</span>' + heatBar(x.heat, hsc) + '</button>';
    }).join('');
    var x = sel, r = x.r, nxs = (d.next || []).filter(function (g) { return same(g.opp, x.t); })[0], rFm = 0;
    r = recOf(d, x); rFm = r.fm ? r.n : 0;
    var rows = timeline(d, x);
    var sh = seasonHeat(x, nowS), lnY = function (v) { return Math.round(18 + 132 * v / 100 * 0.78); }, nxB = x.heat > 0 && sh.length ? '<div class="nx" title="안 만나면 시즌마다 절반으로 식어요"><b>' + x.nextS + '</b><i style="height:' + Math.max(2, x.nextS * 0.78) + '%"></i><small>다음 시즌</small></div>' : '';
    var bars = sh.length ? '<div class="rv-ch">' + sh.slice(nxB ? -4 : -5).map(function (s) { return '<div class="' + (s[1] >= BORN ? 'hot' : '') + '"><b>' + s[1] + '</b><i style="height:' + Math.max(2, s[1] * 0.78) + '%"></i><small>' + String(s[0]).slice(2) + '/' + String(s[0] + 1).slice(2) + '</small></div>'; }).join('') + nxB + '<span class="rv-60" style="bottom:' + lnY(BORN) + 'px">' + BORN + '</span><span class="rv-60 c" style="bottom:' + lnY(COLD) + 'px">' + COLD + '</span></div>' : '<p class="empty">아직 온도가 오른 일이 없어요.</p>';
    var ppl = people(d, x), pp = ppl.length ? '<div class="rv-pp">' + ppl.map(function (p) { return '<div>' + (Y.faceHtml ? Y.faceHtml(p[4], p[2], 'face rv-fc big') : '') + '<span><small class="' + p[0] + '">' + p[1] + '</small><b>' + esc(p[2]) + '</b><em>' + esc(p[3]) + '</em></span></div>'; }).join('') + '</div>' : '';
    var det = stage(d, x.t, r, null, (x.dn ? x.dn + ' · ' : x.born ? ym(x.born) + ' 탄생 · ' : '') + '온도 ' + x.heat + (x.heat > 0 ? (x.metNow ? ', 다음 시즌 ' : ', 안 만나면 다음 시즌 ') + x.nextS : ''), tierTag(x))
      + pp
      + (!r.n && !x.ev.length ? '<div class="rv-none1 yes yes-sm">' + (Y.esArt ? Y.esArt('rival') : '') + '<b>야고비가 본 맞대결이 아직 없어요</b><span>' + (x.tier === 'derby' || x.tier === 'fm' ? 'FM이 정한 라이벌이에요. ' : '') + '야고비를 켜 두고 치른 경기부터 세어요. ' /* rv-seen-v1 (PC 12-23: West Brom 0-0-0 '아직 맞대결이 없어요' though the two had met this season) */ + (nxs ? '다음 맞대결은 ' + esc(Y.md(nxs.date)) + ' · ' + (nxs.home ? '홈' : '원정') + '이에요. ' : '다음에 만나면 ') + '경기와 온도가 여기에 쌓여요.</span></div>' : '<div class="rv-2"><div><h4>맞대결 · 온도가 오른 순간<small>최근 8개 · 숫자 = 오른 온도</small></h4>' + (rows || '<p class="empty rv-none">' + (rFm ? 'FM이 기억하는 맞대결 · ' + nxs.meetings.filter(function (m) { return m && m.res; }).slice(0, 4).map(function (m) { return esc(Y.ymd(m.date) + ' ' + (m.home ? '홈' : '원정') + ' ' + m.gf + '-' + m.ga + ' ' + ({ W: '승', D: '무', L: '패' }[m.res] || '')); }).join(' · ') + '<br>온도는 야고비가 함께 본 경기부터 쌓여요.' : x.tier === 'derby' || x.tier === 'fm' ? 'FM이 정한 라이벌이에요. 아직 맞대결이 없어요. 만나면 경기와 온도가 여기에 쌓여요.' : '아직 기록된 순간이 없어요.') + '</p>') + sources(x) + '</div>'
      + '<div><h4>온도 흐름<small>' + BORN + ' = 라이벌 · ' + COLD + ' = 식음</small></h4>' + bars + '<p class="rv-note">안 만나면 시즌마다 절반, 만나면 0.8배로 식어요. 야고비가 만든 라이벌은 ' + COLD + ' 밑이면 식은 라이벌이에요.</p></div></div>');
    return '<div class="card rv">' + k + '<div class="rv-sp"><div class="rv-l">' + list + '</div><div class="rv-d">' + det + '</div>' + league(d, x) + '</div>' + (Y.modPiece ? Y.modPiece('fill3', 'rival', [d, x.t]) : '')
      + '<p class="rv-foot">야고비가 본 경기 · 순위 · 이적 기록으로만 계산해요. FM 숨은 능력치는 쓰지 않아요. 로고와 얼굴은 내 FM 그래픽 폴더에서 가져와요.</p></div>';
  }
  // 팀 기록 card: with the 6 rooms on, a link to the tab (one place for rivals); the classic menu keeps the old card
  function diary(d) {
    var v6 = false; try { v6 = localStorage.getItem('yagobi.v6') === '1'; } catch (e) { }
    if (!v6) return diaryOld(d);
    css(); var M = model(d), L = M.list.filter(function (x) { return x.tier !== 'cold' && x.tier !== 'cand'; }).slice(0, 3);
    return '<div class="card rdiary rv-mini"><h3>📓 라이벌<small>기록 › 라이벌 탭으로 옮겼어요</small></h3>' + (L.length ? L.map(function (x) { return '<div class="rv-row s">' + badge(d, x.t) + '<span class="rv-n"><b>' + esc(x.t) + '</b><em>' + esc((TIER[x.tier] || TIER.cand)[0]) + '</em></span><span class="rv-wdl"><b>' + x.r.w + '</b>-' + x.r.d + '-' + x.r.l + '</span>' + heatBar(x.heat, L.reduce(function (m, q) { return Math.max(m, q.heat); }, 0)) + '</div>'; }).join('') : '<p class="empty">아직 라이벌이 없어요.</p>') + '<button type="button" class="rv-go" data-v6tab="rival">라이벌 탭 열기 ›</button></div>';
  }
  document.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.classList && e.target.classList.contains('rv-kgo')) { e.preventDefault(); e.target.click(); } });
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-rvpick]') : null; if (!b || !b.closest('#view-rival')) return;
    Y.state.rvPick = b.getAttribute('data-rvpick'); var v = document.getElementById('view-rival'), d = Y.state.data; if (v && d) { var h = html(d); v.innerHTML = h; v._yagobiHtml = null; }
  });
  function css() {
    if (document.getElementById('rv-css')) return; var c = document.createElement('style'); c.id = 'rv-css';
    c.textContent = '.rv{padding:0 18px 14px}.rv .empty{color:var(--muted)}'
      + '.rv-k{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-bottom:1px solid var(--line);margin:0 -18px;padding:0 18px}.rv-k>div{padding:14px 16px 12px 0;min-width:0}.rv-k>div+div{padding-left:16px;border-left:1px solid var(--hair)}'
      + '.rv-k small{display:block;font-size:12px;color:var(--muted);font-weight:700}.rv-k b{display:flex;align-items:center;gap:8px;font-size:26px;font-weight:850;margin:3px 0 1px;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rv-k b em{font-style:normal;font-size:13px;color:var(--muted);font-weight:700}.rv-k .rv-kt{font-size:19px}.rv-k span{font-size:12px;color:var(--faint)}.rv-kgo{cursor:pointer;position:relative;border-radius:4px}.rv-kgo:hover{background:var(--soft)}.rv-kgo:focus-visible{outline:2px solid var(--acc);outline-offset:-2px}.rv-kgo:after{content:"열기 ›";position:absolute;right:10px;top:14px;font-size:12px;font-weight:700;color:var(--acc);opacity:.75}.rv-kgo:hover:after{opacity:1}'
      + '.rv-sp{display:grid;grid-template-columns:minmax(290px,370px) minmax(0,1fr);gap:22px;margin-top:14px}.rv-gp{display:flex;align-items:center;gap:8px;padding:10px 0 5px;font-size:12px;color:var(--faint)}'
      + '.rv-tg{font-size:11px;font-weight:800;padding:2px 7px;border-radius:3px;white-space:nowrap}.rv-tg.d{background:rgba(var(--acc-rgb),.15);color:var(--acc)}.rv-tg.f{background:rgba(var(--uic3_16_1r, 232, 179, 61), .16);color:var(--uic3_14_1, #c9952a)}.rv-tg.y{background:rgba(var(--uic8_13_1r, 91, 155, 213), .16);color:var(--uic8_13_1, #4f8fcf)}.rv-tg.c{background:var(--soft);color:var(--muted)}'
      + '.rv-row{display:grid;grid-template-columns:30px minmax(0,1fr) 52px 88px;gap:10px;align-items:center;width:100%;padding:7px 8px;border:0;border-bottom:1px solid var(--hair);background:none;color:inherit;text-align:left;cursor:pointer;font:inherit}.rv-row:hover{background:var(--soft)}.rv-row.on{background:var(--soft);box-shadow:inset 3px 0 0 var(--acc)}.rv-row.cold{opacity:.6}.rv-row.s{cursor:default}'
      + '.rv-n{min-width:0;display:flex;align-items:baseline;gap:7px}.rv-n b{font-size:14px;white-space:nowrap}.rv-n em{font-style:normal;font-size:12px;color:var(--faint);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.rv-wdl{font-size:13px;color:var(--muted);font-variant-numeric:tabular-nums}.rv-wdl b{color:var(--ink)}.rv-ht{display:flex;align-items:center;gap:7px}.rv-ht>span{flex:1;height:6px;border-radius:3px;background:var(--soft);position:relative}.rv-ht i{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,var(--uic3_16_1, #e8b33d),var(--acc))}.rv-ht u{position:absolute;top:-3px;bottom:-3px;width:2px;margin-left:-1px;background:rgba(var(--acc-rgb),.65);border-radius:1px}.rv-ht b{font-size:13px;width:22px;text-align:right;font-variant-numeric:tabular-nums}'
      + '.rv-bd{position:relative;width:30px;height:30px;border-radius:50%;flex:none;overflow:hidden}.rv-bd i{position:absolute;inset:0;display:grid;place-items:center;border-radius:50%;border:2px solid var(--rvc,var(--line));background:radial-gradient(circle at 32% 26%,rgba(255,255,255,.10),transparent 62%),var(--soft);font-style:normal;font-size:11px;font-weight:850;color:var(--rvc,var(--muted));letter-spacing:-.04em;white-space:nowrap}.rv-bd .rv-lg{position:absolute;inset:0;width:100%;height:100%;padding:2px;box-sizing:border-box;object-fit:contain;background:var(--panel)}.rv-bd.big{width:56px;height:56px}.rv-bd.big .rv-lg{padding:3px}.rv-bd.big i{font-size:16px;border-width:3px}'
      + '.rv-vs{container-type:inline-size;flex:1;min-width:0;display:flex;flex-direction:column}.rv-vs .v{flex:1;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);min-height:190px;color:#fff}.rv-vs .v>div{display:flex;align-items:center;gap:20px;padding:18px 24px;min-width:0;background:#3c424c}.rv-vs .us{justify-content:flex-end;text-align:right}.rv-vs .op{flex-direction:row-reverse;justify-content:flex-end}.rv-vs p{margin:0;min-width:0}.rv-vs p b{display:block;font-size:27px;font-weight:850;letter-spacing:-.02em;line-height:1.2;word-break:keep-all;overflow-wrap:anywhere}.rv-vs p span{display:block;font-size:14px;margin-top:4px;color:#fff}.rv-vs .rv-tg{display:inline-block;background:#0006;color:#fff;font-size:12px;margin:0 0 5px}'
      + '.rv-vs .rv-bd.big{width:132px;height:132px}.rv-vs .rv-bd.big i{font-size:34px;color:#fff;border-color:#fff8;background:none}.rv-vs .rv-bd.ok{border-radius:0}.rv-vs .rv-bd.ok i{display:none}.rv-vs .rv-bd.big .rv-lg{padding:0;background:none;border-radius:0}.rv-vs .v>.m{flex-direction:column;justify-content:center;gap:2px;background:#141414;text-align:center;min-width:176px;color:#fff}.rv-vs .m b{font-size:42px;font-weight:850;line-height:1.15}.rv-vs .m em{font-style:normal;font-size:18px;font-weight:750}.rv-vs .m small{font-size:13px;color:#c4c4c4}.rv-vs .m em+small{margin-top:6px}'
      + '.rv-vs .p{display:flex}.rv-vs .p>div{flex:1 1 0;min-width:0;padding:14px 18px;border-top:1px solid var(--line)}.rv-vs .p>div+div{border-left:1px solid var(--line)}.rv-vs .p small{display:block;font-size:13px;color:var(--muted);white-space:nowrap}.rv-vs .p b{display:block;font-size:32px;font-weight:850;line-height:1.25;font-variant-numeric:tabular-nums}.rv-vs .p b.rW{color:var(--ok)}.rv-vs .p b.rL{color:var(--bad)}.rv-vs .p span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:14px;line-height:1.45}.rv-vs .p>.nx{flex-grow:1.2;background:var(--acc);border-color:var(--acc)}.rv-vs .nx :is(small,b,span){color:var(--on-acc)}.rv-vs .nx small{font-weight:700}.rv-vs .nx b{font-size:26px}.rv-vs .p>.nx.no{background:none;border-color:var(--line)}.rv-vs .nx.no :is(small,span){color:var(--muted)}'
      + '.rv-vs.s{border:1px solid var(--line);border-radius:6px;overflow:hidden}.rv-vs.s .v{min-height:132px}.rv-vs.s .rv-bd.big{width:92px;height:92px}.rv-vs.s p b{font-size:22px}.rv-vs.s .m b{font-size:32px}.rv-vs.s .v>.m{min-width:150px}.rv-vs.s .p>div{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 14px;padding:9px 18px}.rv-vs.s .nx b{font-size:18px}.rv-vs .p span i{font-style:normal}.rv-vs.s .p span{display:block}'
      + '@container (max-width:1000px){.rv-vs .v>div{gap:14px;padding:14px 16px}.rv-vs .rv-bd.big{width:88px;height:88px}.rv-vs p b{font-size:21px}.rv-vs .v>.m{min-width:140px}}@container (max-width:760px){.rv-vs .v>div{flex-direction:column-reverse;justify-content:center;text-align:center;gap:8px;padding:14px 10px}.rv-vs .rv-bd.big,.rv-vs.s .rv-bd.big{width:72px;height:72px}.rv-vs p b,.rv-vs.s p b{font-size:18px}.rv-vs .v>.m,.rv-vs.s .v>.m{flex-direction:column;min-width:128px;gap:2px}.rv-vs .p{flex-wrap:wrap}.rv-vs .p>div{flex-basis:28%;padding:10px 12px}.rv-vs .p>.nx{flex-basis:100%}.rv-vs .p b{font-size:24px}}'
      + '.rv-bar{display:flex;height:7px;border-radius:4px;overflow:hidden;background:var(--soft)}.rv-bar i.w{background:var(--win)}.rv-bar i.d{background:var(--draw)}.rv-bar i.l{background:var(--loss)}'
      + '.rv-pp{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}.rv-pp>div{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--hair);border-radius:6px;min-width:0}.rv-pp span{min-width:0}.rv-pp small{display:block;font-size:11px;font-weight:800}.rv-pp small.ok{color:var(--ok)}.rv-pp small.bad{color:var(--bad)}.rv-pp small.warn{color:var(--uic3_14_1, #c9952a)}.rv-pp b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rv-pp em{display:block;font-style:normal;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.rv-fc{width:26px;height:26px;border-radius:50%;object-fit:cover;flex:none}.rv-fc.big{width:38px;height:38px}'
      + '.rv-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:20px;margin-top:14px}.rv-2 h4{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 8px;font-size:14px;margin:0 0 6px}.rv-2 h4 small{margin-left:auto;font-size:12px;color:var(--faint);font-weight:500}'
      + '.rv-ev{display:grid;grid-template-columns:62px 52px minmax(0,1fr) 40px;gap:10px;align-items:center;padding:6px 0;border-bottom:1px solid var(--hair)}.rv-ev .d{font-size:12px;color:var(--faint);font-variant-numeric:tabular-nums}.rv-ev .t{display:flex;align-items:center;gap:8px;font-size:13px;min-width:0}.rv-ev .t small{display:block;font-size:12px;color:var(--faint)}.rv-ev>b{text-align:right;font-size:13px;color:var(--uic3_14_1, #c9952a);font-variant-numeric:tabular-nums}.rv-ev.z>b{color:var(--faint);font-weight:600}.rv-ev .r{font-size:13px;font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums}.rv-ev .rg-W{color:var(--win)}.rv-ev .rg-L{color:var(--loss)}.rv-ev .rg-D{color:var(--muted)}.rv-ev .t>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rv-ev .t small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rv-none1{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin-top:14px;border:1px dashed var(--line);border-radius:6px;padding:12px 14px;font-size:13px}.rv-none1 b{font-size:14px}.rv-none1 span{color:var(--muted)}.rv-none{border:1px dashed var(--line);border-radius:6px;padding:14px;font-size:13px}'
      + '.rv-ev.born{background:rgba(var(--acc-rgb),.12);border-radius:4px;padding:7px 8px;margin:0 -8px;border:0}.rv-ev.born .t{font-weight:800}.rv-ev.born>b{color:var(--acc)}'
      + '.rv-ch{position:relative;display:flex;align-items:flex-end;gap:8px;height:150px;padding-bottom:18px;border-bottom:1px solid var(--line)}.rv-ch>div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;position:relative}.rv-ch>div i{display:block;width:100%;background:rgba(var(--uin24r, 128, 128, 128), .4);border-radius:2px 2px 0 0}.rv-ch>div.nx i{background:repeating-linear-gradient(45deg,rgba(var(--uin24r, 128, 128, 128),.25) 0 4px,transparent 4px 8px);border:1px dashed rgba(var(--uin24r, 128, 128, 128),.7);border-bottom:0;box-sizing:border-box}.rv-ch>div.nx b{color:var(--faint)}.rv-ch>div.hot i{background:linear-gradient(180deg,var(--acc),var(--uic3_16_1, #e8b33d))}.rv-ch>div b{font-size:12px;margin-bottom:3px}.rv-ch>div small{position:absolute;bottom:-17px;font-size:11px;color:var(--faint)}'
      + '.rv-60{position:absolute;left:0;right:0;border-top:1px dashed rgba(var(--acc-rgb),.6);font-size:11px;color:var(--acc);line-height:1;padding-top:2px;text-align:right;pointer-events:none}.rv-60.c{border-top:1px dotted var(--muted);color:var(--muted)}'
      + '.rv-note{font-size:12px;color:var(--faint);margin-top:22px;line-height:1.5}.rv-src{margin-top:16px;max-width:520px}.rv-src h4{font-size:13px}.rv-src>div{display:grid;grid-template-columns:104px minmax(0,1fr) 26px;gap:8px;align-items:center;font-size:13px;padding:3px 0}.rv-src .b{height:6px;border-radius:3px;background:var(--soft);overflow:hidden}.rv-src .b i{display:block;height:100%;background:var(--acc)}.rv-src em{font-style:normal;text-align:right;color:var(--acc);font-weight:700;font-variant-numeric:tabular-nums}.rv-games{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}.rv-games span{font-size:12px;color:var(--muted);border:1px solid var(--hair);border-radius:4px;padding:3px 8px}.rv-games i{font-style:normal;font-weight:800;margin-right:5px}.rv-games .rg-W i{color:var(--win)}.rv-games .rg-L i{color:var(--loss)}.rv-games b{color:var(--ink)}'
      + '.rv-lgc h4{display:flex;align-items:baseline;gap:8px;font-size:14px;margin:0 0 6px;white-space:nowrap}.rv-lgc h4 small{margin-left:auto;font-size:12px;color:var(--muted);font-weight:500;overflow:hidden;text-overflow:ellipsis}.rv-lgr{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:12px;align-items:center;padding:8px 0;border-top:1px solid var(--hair)}.rv-lgr>span{font-size:13px;color:var(--muted);text-align:center;min-width:84px}.rv-lgr>b{font-size:19px;font-weight:850;font-variant-numeric:tabular-nums;color:var(--muted)}.rv-lgr>b.up{color:var(--ink)}.rv-lgr>:last-child{text-align:right}.rv-f5{display:flex;gap:3px;font-style:normal}.rv-lgr>.rv-f5:last-child{justify-content:flex-end}.rv-f5 u{width:21px;height:21px;display:grid;place-items:center;border-radius:4px;text-decoration:none;font-size:12px;font-weight:800;color:#fff;background:#6b7079}.rv-f5 u.W{background:#1f7a4d}.rv-f5 u.L{background:#a8323f}'
      + '@media (min-width:1860px){.rv-sp{grid-template-columns:minmax(340px,440px) minmax(0,1fr) minmax(300px,400px);gap:30px}}@media (min-width:1101px) and (max-width:1859px){.rv-lgc{grid-column:2}}'
      + '.rv-foot{font-size:12px;color:var(--faint);margin-top:12px}.rv-mini .rv-row{grid-template-columns:30px minmax(0,1fr) 52px 90px}.rv-go{margin-top:10px;border:1px solid var(--line);background:var(--soft);color:var(--ink);border-radius:6px;padding:6px 12px;font:inherit;font-size:13px;font-weight:700;cursor:pointer}'
      + '@media (max-width:1100px){.rv-sp{grid-template-columns:1fr}.rv-l{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:24px;align-content:start}.rv-gp{grid-column:1/-1}.rv-k{grid-template-columns:repeat(2,minmax(0,1fr))}.rv-k>div:nth-child(3){border-left:0;padding-left:0}}@media (max-width:760px){.rv-2,.rv-pp,.rv-l{grid-template-columns:1fr}}';
    document.head.appendChild(c);
  }
  Y.mods.rival = { tick: tick, html: html, diary: diary, model: model };
})();
