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
      S.ev[k] = { date: String(t.date).slice(0, 10), t: t.club, k: 'xfer', p: P.xfer, x: (x[1] ? t.player + ' 영입 (' + t.club + '에서' : t.player + ', ' + t.club + '(으)로 이적 (') + (money(t.amount) ? ' · ' + money(t.amount) : '') + ')', pid: t.id, pn: t.player, out: x[1] ? 0 : 1, meet: 0 }; ch = true;
    });
    var ks = Object.keys(S.ev); if (ks.length > 400) ks.sort(function (a, b) { return String(S.ev[a].date).localeCompare(String(S.ev[b].date)); }).slice(0, ks.length - 400).forEach(function (k) { delete S.ev[k]; });
    return ch;
  }

  // ── the one calculator: replay the events in order, cooling by season ──
  var MEMO = { k: null, v: null };
  function model(d) {
    var S = load(d), mk = key(d) + '|' + (d.gameDate || '') + '|' + (Y.state.rvV || 0); if (MEMO.k === mk) return MEMO.v;
    var E = events(d, S), T = {}, fmL = function (t) { return inList(d.rivalsFierce, t) || inList(d.rivals, t) || !!(Y.derbyName && (Y.derbyName(d.club || '', t) || {}).pair); };
    var get = function (t) { var k = Object.keys(T).filter(function (x) { return same(x, t); })[0]; return T[k || t] = T[k || t] || { t: k || t, heat: 0, met: {}, ev: [], born: null, cold: null, why: [] }; };
    var nowS = seasonOf(d.gameDate || (E[E.length - 1] || {}).date || '2026-08-01'), curS = E.length ? seasonOf(E[0].date) : nowS;
    var roll = function (to) { while (curS < to) { Object.keys(T).forEach(function (k) { var x = T[k]; x.heat *= x.met[curS] ? 0.8 : 0.5; if (x.born && !x.cold && x.heat < COLD) x.cold = (curS + 1) + '-07-01'; }); curS++; } };
    var nBorn = function () { return Object.keys(T).filter(function (k) { return T[k].born && !T[k].cold; }).length; };
    E.forEach(function (e) {
      roll(seasonOf(e.date)); var x = get(e.t); x.heat = Math.min(100, x.heat + e.p); x.ev.push(e); if (e.meet !== 0) x.met[seasonOf(e.date)] = 1;
      if (!x.born && !fmL(x.t) && x.heat >= BORN && nBorn() < MAXB) { x.born = e.date; x.bornEv = e; x.bornHeat = Math.round(x.heat); var tot = {}; x.ev.forEach(function (q) { tot[q.k] = (tot[q.k] || 0) + q.p; }); x.why = Object.keys(tot).sort(function (a, b) { return tot[b] - tot[a]; }).slice(0, 2).map(function (k) { return KO[k]; }); }
      else if (x.born && x.cold && x.heat >= BORN) x.cold = null;   // an old feud flares up again
    });
    roll(nowS);
    // records from the career log (same numbers as the match log everywhere else)
    var log = (Y.recordMatches(d) || []).filter(function (m) { return m && m.opp && !friendly(m) && (!m.club || m.club === d.club); });   // this club only (PC 12-05: another save's 노리치 games were counted)
    var rec = function (t) { var g = log.filter(function (m) { return same(m.opp, t); }), r = { n: g.length, w: 0, d: 0, l: 0, gf: 0, ga: 0, g: g }; g.forEach(function (m) { if (m.res === 'W') r.w++; else if (m.res === 'L') r.l++; else r.d++; r.gf += +m.gf || 0; r.ga += +m.ga || 0; }); return r; };
    var list = [], seen = {};
    var add = function (t, tier) { if (!t || Object.keys(seen).some(function (k) { return same(k, t); })) return; seen[t] = 1; var x = get(t), dn = Y.derbyName ? Y.derbyName(d.club || '', t) : null; list.push({ t: x.t === t ? t : x.t, tier: tier, heat: Math.round(x.heat), ev: x.ev, born: x.born, bornEv: x.bornEv, bornHeat: x.bornHeat, cold: x.cold, why: x.why, dn: dn && dn.ko || '', r: rec(t) }); };
    (d.rivalsFierce || []).forEach(function (t) { add(t, 'derby'); });
    Object.keys(T).forEach(function (k) { var dn = Y.derbyName && Y.derbyName(d.club || '', k); if (dn && dn.pair) add(k, 'derby'); });
    Object.keys(T).filter(function (k) { return T[k].born && !T[k].cold; }).forEach(function (k) { add(k, 'born'); });
    (d.rivals || []).forEach(function (t) { add(t, 'fm'); });
    Object.keys(T).filter(function (k) { return !T[k].born && T[k].heat >= CAND; }).sort(function (a, b) { return T[b].heat - T[a].heat; }).slice(0, 3).forEach(function (k) { add(k, 'cand'); });
    Object.keys(T).filter(function (k) { return T[k].born && T[k].cold; }).forEach(function (k) { add(k, 'cold'); });
    var ord = { derby: 0, born: 1, cand: 2, fm: 3, cold: 4 };
    list.sort(function (a, b) { return ord[a.tier] - ord[b.tier] || b.heat - a.heat || b.r.n - a.r.n; });
    MEMO.k = mk; MEMO.v = { list: list, S: S }; return MEMO.v;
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
      try { var L = Y.loadJson('yagobi.outlets.leads', null) || { list: [] }; (L.list = L.list || []).unshift({ date: day, outlet: '', head: '"이제 ' + x.t + '은(는) 그냥 상대가 아니다"', src: 'rival' }); if (L.list.length > 30) L.list.length = 30; Y.saveJson('yagobi.outlets.leads', L); } catch (e) { }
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
    var ini = String(t || '?').replace(/^(FC|AFC|CF)\s+/i, '').split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase();
    return '<span class="rv-bd' + (big ? ' big' : '') + '">' + lg + '<i>' + esc(ini) + '</i></span>';
  }
  function tierTag(x) { var T = TIER[x.tier] || TIER.cand; return '<span class="rv-tg ' + T[1] + '">' + T[0] + '</span>'; }
  function heatBar(h) { return '<span class="rv-ht"><span><i style="width:' + Math.max(2, Math.min(100, h)) + '%"></i></span><b>' + h + '</b></span>'; }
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
    var xf = x.ev.filter(function (e) { return e.k === 'xfer'; }).slice(-1)[0]; if (xf) out.push([xf.out ? 'bad' : 'warn', xf.out ? '건너간 선수' : '데려온 선수', xf.pn, String(xf.date).slice(2, 7).replace('-', '.') + (xf.out ? ' ' + x.t + '(으)로' : ' ' + x.t + '에서'), xf.pid]);
    var b = top(them); if (b && them[b] >= 2 && !(xf && same(xf.pn, b))) out.push(['warn', '악몽', b, '우리 상대로 ' + them[b] + '골', null]);
    return out.slice(0, 3);
  }
  function html(d) {
    css(); var M; try { M = model(d); } catch (e) { Y.diag && Y.diag('rival.model', e); return '<div class="card"><p class="empty">라이벌을 계산하지 못했어요. 잠시 뒤 다시 열어 주세요.</p></div>'; }
    var L = M.list, st = Y.state;
    if (!L.length) return '<div class="card rv"><h3>라이벌</h3><p class="empty">아직 라이벌이 없어요. FM이 정한 숙적·라이벌이 있으면 여기 나오고, 경기가 쌓이면 야고비가 내 세이브의 악연을 찾아 새 라이벌을 만들어요.</p></div>';
    var sel = L.filter(function (x) { return x.t === st.rvPick; })[0] || L[0], nowS = seasonOf(d.gameDate || '2026-08-01');
    var cnt = function (t) { return L.filter(function (x) { return x.tier === t; }).length; }, der = L.filter(function (x) { return x.tier === 'derby'; }), dr = { w: 0, d: 0, l: 0, n: 0 }; der.forEach(function (x) { dr.w += x.r.w; dr.d += x.r.d; dr.l += x.r.l; dr.n += x.r.n; });
    var hot = L.filter(function (x) { return x.tier !== 'cold'; }).slice().sort(function (a, b) { return b.heat - a.heat; })[0];
    var nx = null; (d.next || []).some(function (g) { var x = L.filter(function (q) { return q.tier !== 'cold' && q.tier !== 'cand' && same(q.t, g.opp); })[0]; if (x) { nx = { g: g, x: x }; return true; } return false; });
    var dd = function (g) { var t = Y.topDate ? Y.topDate(d) : d.gameDate; return t && g.date ? Math.max(0, Math.round((Date.parse(String(g.date).slice(0, 10)) - Date.parse(String(t).slice(0, 10))) / 864e5)) : null; };
    var k = '<div class="rv-k">'
      + '<div><small>내 라이벌</small><b>' + L.filter(function (x) { return x.tier !== 'cold' && x.tier !== 'cand'; }).length + '<em>팀</em></b><span>더비 ' + cnt('derby') + ' · FM ' + cnt('fm') + ' · 야고비 ' + cnt('born') + (cnt('cand') ? ' · 후보 ' + cnt('cand') : '') + '</span></div>'
      + '<div><small>더비 통산</small><b>' + (dr.n ? dr.w + '-' + dr.d + '-' + dr.l : '–') + '</b><span>' + (dr.n ? dr.n + '경기 · 승률 ' + Math.round(dr.w * 100 / dr.n) + '%' : '야고비가 본 더비가 아직 없어요') + '</span></div>'
      + '<div><small>가장 뜨거운 라이벌</small><b class="rv-kt">' + (hot ? badge(d, hot.t) + esc(hot.t) + '<em>' + hot.heat + '</em>' : '–') + '</b><span>' + (hot ? esc((TIER[hot.tier] || TIER.cand)[0]) + (hot.born ? ' · ' + ym(hot.born) + ' 탄생' : '') : '') + '</span></div>'
      + '<div><small>다음 라이벌전</small><b>' + (nx ? (dd(nx.g) != null ? dTxt(dd(nx.g)) : Y.md(nx.g.date)) + '<em>vs ' + esc(nx.x.t) + '</em>' : '–') + '</b><span>' + (nx ? esc(Y.md(nx.g.date) + ' · ' + (nx.g.home ? '홈' : '원정') + (nx.x.dn ? ' · ' + nx.x.dn : '')) : '일정에 라이벌전이 없어요') + '</span></div></div>';
    var grp = { derby: ['지역 더비', 'FM 숙적 · 실제 더비'], born: ['야고비가 만든 라이벌', '내 세이브의 악연'], cand: ['라이벌 후보', '온도 40 이상 · 조용히 기록만'], fm: ['FM 라이벌', ''], cold: ['식은 라이벌', '온도 30 밑'] }, lastT = null;
    var list = L.map(function (x) {
      var h = x.tier !== lastT ? '<div class="rv-gp">' + tierTag(x) + '<span>' + esc(grp[x.tier][1]) + '</span></div>' : ''; lastT = x.tier;
      return h + '<button type="button" class="rv-row ' + x.tier + (x === sel ? ' on' : '') + '" data-rvpick="' + esc(x.t) + '">' + badge(d, x.t) + '<span class="rv-n"><b>' + esc(x.t) + '</b><em>' + esc(sub(x)) + '</em></span><span class="rv-wdl"><b>' + x.r.w + '</b>-' + x.r.d + '-' + x.r.l + '</span>' + heatBar(x.heat) + '</button>';
    }).join('');
    var x = sel, r = x.r, tot = Math.max(1, r.n), nxs = (d.next || []).filter(function (g) { return same(g.opp, x.t); })[0];
    var evs = x.ev.slice(-7), rows = evs.map(function (e) { var f = e.pid != null && Y.faceHtml ? Y.faceHtml(e.pid, e.pn, 'face rv-fc') : ''; return '<div class="rv-ev"><span class="d">' + esc(Y.ymd(String(e.date).slice(0, 10)).slice(2)) + '</span><span class="t">' + f + '<span>' + esc(e.x) + '<small>' + esc(KO[e.k]) + '</small></span></span><b>+' + e.p + '</b></div>'
      + (x.bornEv && e === x.bornEv && x.tier !== 'derby' && x.tier !== 'fm' ? '<div class="rv-ev born"><span class="d">' + esc(Y.ymd(String(e.date).slice(0, 10)).slice(2)) + '</span><span class="t"><span>🔥 라이벌 탄생 · 온도 ' + BORN + ' 넘음</span></span><b>' + x.bornHeat + '</b></div>' : ''); }).join('');
    var sh = seasonHeat(x, nowS), bars = sh.length ? '<div class="rv-ch">' + sh.map(function (s) { return '<div class="' + (s[1] >= BORN ? 'hot' : '') + '"><b>' + s[1] + '</b><i style="height:' + Math.max(2, s[1] * 0.78) + '%"></i><small>' + String(s[0]).slice(2) + '/' + String(s[0] + 1).slice(2) + '</small></div>'; }).join('') + '<span class="rv-60" style="bottom:' + Math.round(18 + 132 * BORN / 100 * 0.78) + 'px"></span></div>' : '<p class="empty">아직 온도가 오른 일이 없어요.</p>';
    var ppl = people(d, x), pp = ppl.length ? '<div class="rv-pp">' + ppl.map(function (p) { return '<div>' + (Y.faceHtml ? Y.faceHtml(p[4], p[2], 'face rv-fc big') : '') + '<span><small class="' + p[0] + '">' + p[1] + '</small><b>' + esc(p[2]) + '</b><em>' + esc(p[3]) + '</em></span></div>'; }).join('') + '</div>' : '';
    var det = '<div class="rv-dh">' + badge(d, d.club, 1) + '<div class="rv-dm">' + tierTag(x) + '<b>' + r.w + ' · ' + r.d + ' · ' + r.l + '</b><span>통산 승 · 무 · 패' + (r.n ? ' · ' + r.gf + '득 ' + r.ga + '실' : '') + '</span></div>' + badge(d, x.t, 1)
      + '<div class="rv-dx"><b>' + esc(x.t) + '</b><span>' + esc(x.dn || (x.born ? ym(x.born) + ' 탄생 · ' : '') + '온도 ' + x.heat) + '</span>' + (nxs ? '<em>다음 맞대결 ' + esc(Y.md(nxs.date)) + (dd(nxs) != null ? ' · ' + dTxt(dd(nxs)) : '') + ' · ' + (nxs.home ? '홈' : '원정') + '</em>' : '') + '</div></div>'
      + '<div class="rv-bar"><i class="w" style="width:' + r.w * 100 / tot + '%"></i><i class="d" style="width:' + r.d * 100 / tot + '%"></i><i class="l" style="width:' + r.l * 100 / tot + '%"></i></div>'
      + pp
      + '<div class="rv-2"><div><h4>왜 라이벌이 됐나<small>최근 7개</small></h4>' + (rows || '<p class="empty">' + (x.tier === 'derby' || x.tier === 'fm' ? 'FM이 정한 라이벌이에요. 맞대결이 쌓이면 이야기가 여기에 생겨요.' : '아직 기록된 순간이 없어요.') + '</p>') + '</div>'
      + '<div><h4>온도 흐름<small>점선 = 라이벌 기준 ' + BORN + '</small></h4>' + bars + '<p class="rv-note">안 만나면 시즌마다 절반으로 식어요. 30 밑으로 내려가면 식은 라이벌이 돼요.</p></div></div>'
      + '<div class="rv-games">' + r.g.slice().reverse().slice(0, 6).map(function (m) { return '<span class="rg-' + esc(m.res) + '"><i>' + ({ W: '승', D: '무', L: '패' }[m.res] || '') + '</i>' + esc(Y.ymd(m.date).slice(2)) + ' · ' + (m.home ? '홈' : '원정') + ' <b>' + m.gf + '-' + m.ga + '</b>' + (m.club && m.club !== d.club ? ' · ' + esc(m.club) + ' 시절' : '') + '</span>'; }).join('') + '</div>';
    return '<div class="card rv">' + k + '<div class="rv-sp"><div class="rv-l">' + list + '</div><div class="rv-d">' + det + '</div></div>'
      + '<p class="rv-foot">야고비가 본 경기 · 순위 · 이적 기록으로만 계산해요. FM 숨은 능력치는 쓰지 않아요. 로고와 얼굴은 내 FM 그래픽 폴더에서 가져와요.</p></div>';
  }
  // 팀 기록 card: with the 6 rooms on, a link to the tab (one place for rivals); the classic menu keeps the old card
  function diary(d) {
    var v6 = false; try { v6 = localStorage.getItem('yagobi.v6') === '1'; } catch (e) { }
    if (!v6) return diaryOld(d);
    css(); var M = model(d), L = M.list.filter(function (x) { return x.tier !== 'cold' && x.tier !== 'cand'; }).slice(0, 3);
    return '<div class="card rdiary rv-mini"><h3>📓 라이벌<small>기록 › 라이벌 탭으로 옮겼어요</small></h3>' + (L.length ? L.map(function (x) { return '<div class="rv-row s">' + badge(d, x.t) + '<span class="rv-n"><b>' + esc(x.t) + '</b><em>' + esc((TIER[x.tier] || TIER.cand)[0]) + '</em></span><span class="rv-wdl"><b>' + x.r.w + '</b>-' + x.r.d + '-' + x.r.l + '</span>' + heatBar(x.heat) + '</div>'; }).join('') : '<p class="empty">아직 라이벌이 없어요.</p>') + '<button type="button" class="rv-go" data-v6tab="rival">라이벌 탭 열기 ›</button></div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-rvpick]') : null; if (!b || !b.closest('#view-rival')) return;
    Y.state.rvPick = b.getAttribute('data-rvpick'); var v = document.getElementById('view-rival'), d = Y.state.data; if (v && d) { var h = html(d); v.innerHTML = h; v._yagobiHtml = null; }
  });
  function css() {
    if (document.getElementById('rv-css')) return; var c = document.createElement('style'); c.id = 'rv-css';
    c.textContent = '.rv{padding:0 18px 14px}.rv .empty{color:var(--muted)}'
      + '.rv-k{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-bottom:1px solid var(--line);margin:0 -18px;padding:0 18px}.rv-k>div{padding:14px 16px 12px 0;min-width:0}.rv-k>div+div{padding-left:16px;border-left:1px solid var(--hair)}'
      + '.rv-k small{display:block;font-size:12px;color:var(--muted);font-weight:700}.rv-k b{display:flex;align-items:center;gap:8px;font-size:26px;font-weight:850;margin:3px 0 1px;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rv-k b em{font-style:normal;font-size:13px;color:var(--muted);font-weight:700}.rv-k .rv-kt{font-size:19px}.rv-k span{font-size:12px;color:var(--faint)}'
      + '.rv-sp{display:grid;grid-template-columns:minmax(290px,370px) minmax(0,1fr);gap:22px;margin-top:14px}.rv-gp{display:flex;align-items:center;gap:8px;padding:10px 0 5px;font-size:12px;color:var(--faint)}'
      + '.rv-tg{font-size:11px;font-weight:800;padding:2px 7px;border-radius:3px;white-space:nowrap}.rv-tg.d{background:rgba(var(--acc-rgb),.15);color:var(--acc)}.rv-tg.f{background:rgba(var(--uic3_16_1r, 232, 179, 61), .16);color:var(--uic3_14_1, #c9952a)}.rv-tg.y{background:rgba(var(--uic8_13_1r, 91, 155, 213), .16);color:var(--uic8_13_1, #4f8fcf)}.rv-tg.c{background:var(--soft);color:var(--muted)}'
      + '.rv-row{display:grid;grid-template-columns:30px minmax(0,1fr) 52px 88px;gap:10px;align-items:center;width:100%;padding:7px 8px;border:0;border-bottom:1px solid var(--hair);background:none;color:inherit;text-align:left;cursor:pointer;font:inherit}.rv-row:hover{background:var(--soft)}.rv-row.on{background:var(--soft);box-shadow:inset 3px 0 0 var(--acc)}.rv-row.cold{opacity:.6}.rv-row.s{cursor:default}'
      + '.rv-n{min-width:0;display:flex;align-items:baseline;gap:7px}.rv-n b{font-size:14px;white-space:nowrap}.rv-n em{font-style:normal;font-size:12px;color:var(--faint);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.rv-wdl{font-size:13px;color:var(--muted);font-variant-numeric:tabular-nums}.rv-wdl b{color:var(--ink)}.rv-ht{display:flex;align-items:center;gap:7px}.rv-ht>span{flex:1;height:6px;border-radius:3px;background:var(--soft);overflow:hidden}.rv-ht i{display:block;height:100%;background:linear-gradient(90deg,var(--uic3_16_1, #e8b33d),var(--acc))}.rv-ht b{font-size:13px;width:22px;text-align:right;font-variant-numeric:tabular-nums}'
      + '.rv-bd{position:relative;width:30px;height:30px;border-radius:50%;background:var(--soft);display:grid;place-items:center;flex:none;overflow:hidden}.rv-bd i{font-style:normal;font-size:10.5px;font-weight:850;color:var(--muted)}.rv-bd .rv-lg{position:absolute;inset:2px;width:26px;height:26px;object-fit:contain;background:var(--panel)}.rv-bd.big{width:56px;height:56px}.rv-bd.big .rv-lg{inset:3px;width:50px;height:50px}.rv-bd.big i{font-size:15px}'
      + '.rv-dh{display:flex;align-items:center;gap:14px;padding:4px 0 12px}.rv-dm{text-align:center;min-width:150px}.rv-dm b{display:block;font-size:30px;font-weight:900;font-variant-numeric:tabular-nums;margin-top:4px}.rv-dm span{font-size:12px;color:var(--muted)}.rv-dx{margin-left:6px;min-width:0}.rv-dx b{display:block;font-size:21px;font-weight:850}.rv-dx span{font-size:12.5px;color:var(--muted)}.rv-dx em{display:block;font-style:normal;font-size:12.5px;color:var(--acc);font-weight:700;margin-top:2px}'
      + '.rv-bar{display:flex;height:7px;border-radius:4px;overflow:hidden;background:var(--soft)}.rv-bar i.w{background:var(--win)}.rv-bar i.d{background:var(--draw)}.rv-bar i.l{background:var(--loss)}'
      + '.rv-pp{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}.rv-pp>div{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--hair);border-radius:6px;min-width:0}.rv-pp span{min-width:0}.rv-pp small{display:block;font-size:11px;font-weight:800}.rv-pp small.ok{color:var(--ok)}.rv-pp small.bad{color:var(--bad)}.rv-pp small.warn{color:var(--uic3_14_1, #c9952a)}.rv-pp b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rv-pp em{display:block;font-style:normal;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.rv-fc{width:26px;height:26px;border-radius:50%;object-fit:cover;flex:none}.rv-fc.big{width:38px;height:38px}'
      + '.rv-2{display:grid;grid-template-columns:minmax(0,1fr) 230px;gap:20px;margin-top:14px}.rv-2 h4{white-space:nowrap;display:flex;align-items:baseline;gap:8px;font-size:14px;margin:0 0 6px}.rv-2 h4 small{margin-left:auto;font-size:11.5px;color:var(--faint);font-weight:500}'
      + '.rv-ev{display:grid;grid-template-columns:62px minmax(0,1fr) 40px;gap:10px;align-items:center;padding:6px 0;border-bottom:1px solid var(--hair)}.rv-ev .d{font-size:12px;color:var(--faint);font-variant-numeric:tabular-nums}.rv-ev .t{display:flex;align-items:center;gap:8px;font-size:13px;min-width:0}.rv-ev .t small{display:block;font-size:11.5px;color:var(--faint)}.rv-ev>b{text-align:right;font-size:13px;color:var(--uic3_14_1, #c9952a);font-variant-numeric:tabular-nums}'
      + '.rv-ev.born{background:rgba(var(--acc-rgb),.12);border-radius:4px;padding:7px 8px;margin:0 -8px;border:0}.rv-ev.born .t{font-weight:800}.rv-ev.born>b{color:var(--acc)}'
      + '.rv-ch{position:relative;display:flex;align-items:flex-end;gap:8px;height:150px;padding-bottom:18px;border-bottom:1px solid var(--line)}.rv-ch>div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;position:relative}.rv-ch>div i{display:block;width:100%;background:rgba(var(--uin24r, 128, 128, 128), .4);border-radius:2px 2px 0 0}.rv-ch>div.hot i{background:linear-gradient(180deg,var(--acc),var(--uic3_16_1, #e8b33d))}.rv-ch>div b{font-size:12px;margin-bottom:3px}.rv-ch>div small{position:absolute;bottom:-17px;font-size:11px;color:var(--faint)}'
      + '.rv-60{position:absolute;left:0;right:0;border-top:1px dashed rgba(var(--acc-rgb),.6);font-size:11px;color:var(--acc);line-height:1;padding-top:2px}'
      + '.rv-note{font-size:12px;color:var(--faint);margin-top:22px;line-height:1.5}.rv-games{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}.rv-games span{font-size:12px;color:var(--muted);border:1px solid var(--hair);border-radius:4px;padding:3px 8px}.rv-games i{font-style:normal;font-weight:800;margin-right:5px}.rv-games .rg-W i{color:var(--win)}.rv-games .rg-L i{color:var(--loss)}.rv-games b{color:var(--ink)}'
      + '.rv-foot{font-size:11.5px;color:var(--faint);margin-top:12px}.rv-mini .rv-row{grid-template-columns:30px minmax(0,1fr) 52px 90px}.rv-go{margin-top:10px;border:1px solid var(--line);background:var(--soft);color:var(--ink);border-radius:6px;padding:6px 12px;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer}'
      + '@media (max-width:1100px){.rv-sp{grid-template-columns:1fr}.rv-l{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:24px;align-content:start}.rv-gp{grid-column:1/-1}.rv-k{grid-template-columns:repeat(2,minmax(0,1fr))}.rv-k>div:nth-child(3){border-left:0;padding-left:0}}@media (max-width:760px){.rv-2,.rv-pp,.rv-l{grid-template-columns:1fr}.rv-dh{flex-wrap:wrap}}';
    document.head.appendChild(c);
  }
  Y.mods.rival = { tick: tick, html: html, diary: diary, model: model };
})();
