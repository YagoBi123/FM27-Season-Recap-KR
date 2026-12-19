/* 야고비 6 · 🌅 프리시즌 홈 + 📖 시즌 프리뷰 (prs-v1, 2026-12-14, jacob picked "A 프리시즌 홈 + E 리그 프리뷰" + 업그레이드 9개
 * + "프리뷰는 스토리텔링도" + "승격 강등 때문에 생기거나 없어지는 더비" + "몇 년 만의 승격 · 강등 등등" + "재미있는 요소는 계속")
 *
 * 홈 (프리시즌 = 6, 공식 경기 0, 리그 개막 전): the four '데이터 없음' boxes and the all-zero table become
 *   band  = 프리시즌 띠 (D-day · 친선 n/m · 개막 준비도) + 친선 성적표 (포메이션별 xG) · 몸 만들기 (경기 감각 + 다음 친선 선발 추천)
 *           · 친선 TOP 3 · 새 얼굴 적응
 *   depth = 빈 자리 · 뎁스 (app.js dkCheck: the same answer as 선수단 › 스쿼드 진단)
 *   last  = 지난 시즌 한 장 (+ 'N년 만의 1부')
 *   card  = 시즌 프리뷰 카드 (instead of the 0-point table) with the first league games' difficulty
 * 기록실 › 시즌 전망 top: page = the whole preview before the first league game (6 chapters, story text: AI when connected, otherwise
 *   sentences with the real numbers); after it a folded '시즌 전 예상 vs 지금' card that keeps the 8 경우의 수 scored all season.
 * Data: FM's own last-season final table, its media prediction for every team and the league's roll of honour come from ONE small read
 *   (POST /api/preview?y=YYYY, SeasonPreview.cs; once per season, never in a match). Missing → the chapter hides. The pre-season
 *   odds are a prior from FM's media prediction only (no games yet, so the 시즌 전망 calculator has nothing to run on); after the
 *   first league game 시즌 전망 takes over. Read/guide only: nothing is sent to FM (NO FM COMMANDS).
 * The in-FM recap (Ctrl+F6 · 결산만 모드) gets one line from POST /api/preview/book (PreviewBook.cs): 예상 순위 + 경우의 수 맞힌 개수.
 * Weight: lazy (loaded only in pre-season home / 시즌 전망); no timers except the 4 short read retries; one prior calc per season.
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.prs) return;
  var esc = Y.esc, cn = function (n) { return Y.cleanName ? Y.cleanName(n || '') : String(n || '').trim(); }, ln = function (n) { return Y.lastName ? Y.lastName(n) : String(n || '').split(' ').slice(-1)[0]; };
  var PV = { k: '', j: null, asked: 0, tries: 0, t: 0, gave: false }, SIM = { k: '', v: null }, BOOK = { sig: '' };
  var ZDOWN = 'down';

  // ── small helpers ──
  function yearOf(d) { var m = String(d && d.season || '').match(/(\d{4})/); return m ? +m[1] : 0; }
  function md(iso) { var p = String(iso || '').slice(5, 10).split('-'); return p.length === 2 ? +p[0] + '.' + +p[1] : ''; }
  function days(a, b) { var x = Date.parse(String(a || '').slice(0, 10)), y = Date.parse(String(b || '').slice(0, 10)); return isNaN(x) || isNaN(y) ? null : Math.round((y - x) / 864e5); }
  function same(a, b) { return !!a && !!b && (a === b || cn(a) === cn(b)); }
  function pc(v) { return v == null ? '–' : (v >= 0.995 ? '99' : v < 0.005 ? '<1' : String(Math.round(v * 100))) + '%'; }
  function n1(v) { return v == null || isNaN(v) ? '–' : (+v).toFixed(1); }
  function n2(v) { return v == null || isNaN(v) ? '–' : (+v).toFixed(2); }
  function today(d) { return String(d.gameDate || '').slice(0, 10); }
  function sKey(d) { return Y.careerKey(d, 'prs'); }
  function offKey(d) { return 'yagobi.prs.off.' + (d.career || d.club || '') + '.' + (d.season || ''); }
  function leagueNext(d) { return (d.next || []).filter(function (g) { return g && g.league && g.date && g.opp; }); }
  function opener(d) { return leagueNext(d)[0] || null; }
  // Korean particle after a word: the last Hangul syllable decides (받침 → a, none → b); no Hangul → 'a(b)'
  function jo(w, a, b) { w = String(w || ''); for (var i = w.length - 1; i >= 0; i--) { var c = w.charCodeAt(i); if (c >= 0xAC00 && c <= 0xD7A3) { var j = (c - 0xAC00) % 28; return w + (a === '으로' ? (j && j !== 8 ? '으로' : '로') : j ? a : b); } } return w + a + '(' + b + ')'; }
  function isFr(c) { return /친선|friendl|프리시즌|pre-?season|테스티모니얼|testimonial/i.test(String(c || '')); }

  // Pre-season = 6 on, our first official match not played yet, the league's first game still ahead (app.js asks this too).
  function on(d) {
    try {
      if (!d || d.seasonComplete || !d.season || (d.liveMatch && d.liveMatch.match && d.liveMatch.match.live)) return false;
      if (Y.noLeagueYet ? !Y.noLeagueYet(d) : lgRes(d).length) return false;   // FIX-3: cup games before the league opener keep the preview
      var op = opener(d); return !!(op && (!d.gameDate || days(today(d), op.date) >= 0));
    } catch (e) { return false; }
  }
  function homeOn(d) { if (!on(d)) return false; try { return localStorage.getItem(offKey(d)) !== '1'; } catch (e) { return true; } }

  // ── ① the FM read (last season, media prediction, roll of honour) ──
  function pv(d) {
    var y = yearOf(d), k = (d.career || d.club || '') + '|' + y;
    if (PV.k !== k) { PV.k = k; PV.j = null; PV.asked = 0; PV.tries = 0; PV.gave = false; clearTimeout(PV.t); PV.t = 0; }
    if (PV.j || PV.gave || PV.t || !y) return PV.j;
    var get = function () {
      PV.t = 0;
      fetch('/api/preview', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
        if (PV.k !== k) return;
        if (j && j.ok && j.y === y) { PV.j = j; repaint(); return; }
        if (!PV.asked) { PV.asked = 1; fetch('/api/preview?y=' + y, { method: 'POST', cache: 'no-store' }).catch(function () { }); }
        if (++PV.tries > 5) { PV.gave = true; repaint(); return; }
        PV.t = setTimeout(get, [3000, 8000, 20000, 40000, 70000][PV.tries - 1] || 70000);
      }).catch(function () { if (++PV.tries > 5) PV.gave = true; else PV.t = setTimeout(get, 20000); });
    };
    PV.t = setTimeout(get, 0);
    return null;
  }
  var rpT = 0;
  function repaint() { clearTimeout(rpT); rpT = setTimeout(function () { var v = Y.state && Y.state.view; if (v === 'now' || v === 'predict') Y.rerender(); }, 60); }

  // ── ② the league now, last season, who came and went ──
  function teamsNow(d) { return (d.table || []).map(function (r) { return r.team; }).filter(Boolean); }
  function media(d, J) {
    var m = (J && J.media || []).slice();
    if (!m.length && d.media) m = [{ team: d.club, pos: d.media }];
    return m;
  }
  function mediaPos(d, J, team) { var r = media(d, J).filter(function (x) { return same(x.team, team); })[0]; return r ? r.pos : null; }
  function zoneCount(d, z) { return (d.table || []).filter(function (r) { return r.zone === z; }).length; }
  function moves(d, J) {
    var now = teamsNow(d), last = (J && J.last) || [];
    if (!last.length) return null;
    var inn = now.filter(function (t) { return !last.some(function (r) { return same(r.team, t); }); });
    var out = last.filter(function (r) { return !now.some(function (t) { return same(t, r.team); }); });
    return { inn: inn, out: out, last: last };
  }

  // ── ③ the pre-season prior: FM's media prediction → points → 3,000 seasons (a fixed seed: the same numbers every time) ──
  function sim(d, J) {
    var k = PV.k + '|' + (J ? J.at : '') + '|' + (d.table || []).length; if (SIM.k === k) return SIM.v;
    var teams = teamsNow(d), M = media(d, J), n = teams.length, v = null;
    if (n >= 8 && M.length >= n * 0.7) {
      var base = teams.map(function (t) { var p = mediaPos(d, J, t); return p || Math.round(n * 0.6); });
      var games = Math.max(2 * (n - 1), 10), top = games * 2.3, bot = games * 0.78;   // a 38-game league: ~87 … ~30
      var exp = base.map(function (p) { return top - (top - bot) * (p - 1) / Math.max(1, n - 1); });
      var nDown = zoneCount(d, ZDOWN), nTop4 = Math.min(4, n - 1), seed = 1234567 + yearOf(d), rnd = function () { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
      var gs = function () { var u = 0; for (var i = 0; i < 6; i++) u += rnd(); return u - 3; };   // ~N(0, 0.71)
      var R = teams.map(function (t, i) { return { team: t, mine: same(t, d.club), media: base[i], champ: 0, top4: 0, down: 0, pos: 0, lo: [], pts: 0 }; }), RUNS = 3000;
      for (var s = 0; s < RUNS; s++) {
        var row = exp.map(function (e, i) { return { i: i, p: e + gs() * 11.3 }; }).sort(function (a, b) { return b.p - a.p; });
        row.forEach(function (x, place) { var r = R[x.i]; r.pos += place + 1; r.pts += x.p; if (place === 0) r.champ++; if (place < nTop4) r.top4++; if (nDown && place >= n - nDown) r.down++; if (r.mine) r.lo.push(place + 1); });
        if (nDown) R.cut = (R.cut || 0) + row[n - nDown - 1].p;
      }
      R.forEach(function (r) { r.champ /= RUNS; r.top4 /= RUNS; r.down /= RUNS; r.pos /= RUNS; r.pts /= RUNS; if (r.lo.length) { r.lo.sort(function (a, b) { return a - b; }); r.rng = [r.lo[Math.floor(RUNS * 0.1)], r.lo[Math.floor(RUNS * 0.9)]]; } r.lo = null; });
      v = { rows: R, nDown: nDown, cut: nDown ? Math.round((R.cut || 0) / RUNS) : null, mine: R.filter(function (r) { return r.mine; })[0] || null };
    }
    SIM.k = k; SIM.v = v; return v;
  }

  // ── ④ history: our club's league years (FM's club history + 야고비's own seasons), the league's roll of honour ──
  function ourYears(d) {
    var L = [], P = d.past && (!d.past.club || d.past.club === d.club) ? d.past : null;
    (P && P.league || []).forEach(function (l) { if (l && l.y) L.push({ y: +l.y, comp: l.comp || '', fate: l.fate || '', pos: l.pos }); });
    (d.careerSeasons || []).forEach(function (s) { var y = yearOf({ season: s.season }); if (y && same(s.club || d.club, d.club) && !L.some(function (x) { return x.y === y; })) L.push({ y: y, comp: s.division || '', fate: s.outcome || '', pos: parseInt(String(s.position || ''), 10) || null }); });
    return L.sort(function (a, b) { return a.y - b.y; });
  }
  function ourStory(d) {
    var y = yearOf(d), L = ourYears(d).filter(function (x) { return x.y < y; }), div = d.division || '', out = {};
    if (!L.length) return out;
    var lastHere = L.filter(function (x) { return same(x.comp, div); }).pop(), prev = L[L.length - 1];
    if (prev && prev.y === y - 1 && !same(prev.comp, div)) {
      out.up = /승격|promot|우승|champion/i.test(prev.fate) || null;
      if (lastHere) { out.back = y - (lastHere.y + 1); out.lastSeason = lastHere.y + '/' + String((lastHere.y + 1) % 100).replace(/^(\d)$/, '0$1'); }
      else if (y - L[0].y >= 10) { out.first = true; out.since = L[0].y; }
      var run = 0; for (var i = L.length - 1; i >= 0 && /승격|promot/i.test(L[i].fate); i--) run++;
      if (run >= 2) out.upRun = run;
      out.from = prev.comp; out.fromPos = prev.pos;
    }
    return out;
  }
  function honours(J) { return (J && J.hist || []).slice().sort(function (a, b) { return b.y - a.y; }); }
  function champStory(J, champ, y) {
    var H = honours(J), wins = H.filter(function (h) { return same(h.win, champ); }), o = { n: wins.length, span: H.length ? H[H.length - 1].y : null };
    if (!H.length) return o;
    var run = 0; for (var i = 0; i < H.length && same(H[i].win, champ); i++) run++;
    o.run = run;
    var prevWin = wins.filter(function (h) { return h.y < y - 1; })[0];
    if (run === 1 && prevWin) o.gap = (y - 1) - prevWin.y;
    else if (run === 1 && !prevWin && H.length >= 15) o.first = true;
    var cnt = {}; H.forEach(function (h) { cnt[h.win] = (cnt[h.win] || 0) + 1; }); o.most = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0]; o.mostN = cnt[o.most];
    return o;
  }

  // ── ⑤ derbies born and lost with promotion/relegation (DERBIES in app.js, via Y.derbyName) ──
  function derbyPairs(teams) {
    var out = [], seen = {};
    for (var i = 0; i < teams.length; i++) for (var j = i + 1; j < teams.length; j++) {
      var dn = Y.derbyName(teams[i], teams[j]); if (!dn) continue;
      var k = [cn(teams[i]), cn(teams[j])].sort().join('|'); if (seen[k]) continue; seen[k] = 1;
      out.push({ a: teams[i], b: teams[j], name: dn.ko, k: k });
    }
    return out;
  }
  function prevLeagueOpps(d) {   // who we met in the league last season (야고비's match records), for '우리 더비' when we moved division
    try {
      var y = yearOf(d), cs = (d.careerSeasons || []).filter(function (s) { return yearOf({ season: s.season }) === y - 1; })[0], div = cs && cs.division;
      if (!div) return [];
      var L = (Y.mcStore(d).list || []).filter(function (r) { return r && same(r.comp, div); }), o = {};
      L.forEach(function (r) { var h = r.mineHome != null ? r.mineHome : same(r.home, d.club), t = h ? r.away : r.home; if (t) o[t] = 1; });
      return Object.keys(o);
    } catch (e) { return []; }
  }
  function derbies(d, J) {
    var now = teamsNow(d), mv = moves(d, J), lastT = mv ? mv.last.map(function (r) { return r.team; }) : null;
    var P = derbyPairs(now), born = [], gone = [], ours = { born: [], gone: [], keep: [] };
    if (lastT) {
      var L = derbyPairs(lastT);
      P.forEach(function (p) { if (!L.some(function (q) { return q.k === p.k; })) born.push(p); });
      L.forEach(function (q) { if (!P.some(function (p) { return p.k === q.k; })) gone.push(q); });
    }
    var po = prevLeagueOpps(d);
    now.forEach(function (t) { if (same(t, d.club)) return; var dn = Y.derbyName(d.club || '', t); if (!dn) return; var was = po.some(function (o) { return same(o, t); }) || (lastT && lastT.some(function (o) { return same(o, d.club); }) && lastT.some(function (o) { return same(o, t); })); (was ? ours.keep : ours.born).push({ t: t, name: dn.ko }); });
    po.forEach(function (t) { var dn = Y.derbyName(d.club || '', t); if (dn && !now.some(function (x) { return same(x, t); })) ours.gone.push({ t: t, name: dn.ko }); });
    born = born.filter(function (p) { return !same(p.a, d.club) && !same(p.b, d.club); }); gone = gone.filter(function (p) { return !same(p.a, d.club) && !same(p.b, d.club); });
    return { born: born, gone: gone, ours: ours, known: !!lastT };
  }

  // ── ⑥ friendlies (FM's fixture list + 야고비's own match records) ──
  function friendlies(d) { return (d.friendlies || []).filter(function (g) { return g && g.date && g.opp; }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }); }
  function frRecs(d) {
    var y = yearOf(d), from = y + '-05-20', to = (opener(d) || {}).date || (y + '-09-01');
    var L = []; try { L = (Y.mcStore(d).list || []).filter(function (r) { return r && isFr(r.comp) && r.date && String(r.date).slice(0, 10) >= from && String(r.date).slice(0, 10) <= String(to).slice(0, 10); }); } catch (e) { }
    return L.map(function (r) {
      var h = r.mineHome != null ? !!r.mineHome : same(r.home, d.club), us = h ? r.hStats : r.aStats, th = h ? r.aStats : r.hStats;
      var g = function (s, k) { return s && s[k] != null && !isNaN(s[k]) ? +s[k] : null; };
      return { date: String(r.date).slice(0, 10), opp: h ? r.away : r.home, gf: +(h ? r.hs : r['as']) || 0, ga: +(h ? r['as'] : r.hs) || 0, xg: g(us, 'ExpectedGoals'), xga: g(th, 'ExpectedGoals'), pos: g(us, 'TotalPossession'), sh: g(us, 'Shots') != null ? g(us, 'Shots') : g(us, 'TotalShots'), form: r.form || '', men: (h ? r.hMen : r.aMen) || [] };
    }).sort(function (a, b) { return a.date.localeCompare(b.date); });
  }
  function frSum(d) {
    const F = friendlies(d), R = frRecs(d), played = F.filter(g => g.res);
    const count = r => played.filter(g => g.res === r).length;
    const goals = k => played.reduce((t,g) => t + (+g[k] || 0), 0);
    function av(k) {
      const xs = R.map(r => r[k]).filter(v => v != null);
      return xs.length ? xs.reduce((t,v) => t+v, 0)/xs.length : null;
    }
    var forms = {}; R.forEach(function (r) { if (!r.form || r.xg == null || r.xga == null) return; var f = forms[r.form] || (forms[r.form] = { form: r.form, n: 0, diff: 0 }); f.n++; f.diff += r.xg - r.xga; });
    var FL = Object.keys(forms).map(function (k) { var f = forms[k]; f.diff /= f.n; return f; }).sort(function (a, b) { return b.diff - a.diff; });
    var men = {}; R.forEach(function (r) { r.men.forEach(function (m) { if (!m || !m.name) return; var x = men[m.name] || (men[m.name] = { name: m.name, n: 0, g: 0, a: 0, rs: 0, rn: 0 }); x.n++; x.g += +m.goals || 0; x.a += +m.assists || 0; if (+m.rating > 0) { x.rs += +m.rating; x.rn++; } }); });
    var ML = Object.keys(men).map(function (k) { var x = men[k]; x.r = x.rn ? x.rs / x.rn : null; return x; });
    const next = F.find(g => !g.res && String(g.date).slice(0,10) >= today(d)) || null;
    return { F, R, played, w: count('W'), d: count('D'), l: count('L'), gf: goals('gf'), ga: goals('ga'), xg: av('xg'), xga: av('xga'), pos: av('pos'), sh: av('sh'), forms: FL, men: ML, next };
  }
  // the men who are likely to start: FM's current line-up when there is one, else each place's starter from dkCheck
  function regulars(d) {
    var LU = (d.lineup || []).map(function (x) { return x && x.name; }).filter(Boolean), sq = d.squad || [], byN = {};
    sq.forEach(function (p) { if (p && p.name) byN[cn(p.name)] = p; });
    var L = LU.map(function (n) { return byN[cn(n)]; }).filter(Boolean);
    if (L.length < 9) { try { L = []; (Y.dkCheck(d).rows || []).forEach(function (r) { (r.st || []).forEach(function (p) { if (L.indexOf(p) < 0) L.push(p); }); }); } catch (e) { } }
    return L.slice(0, 11);
  }
  function newFaces(d, S) {
    var y = yearOf(d), from = y + '-05-01', sq = {}; (d.squad || []).forEach(function (p) { if (p && p.name) sq[cn(p.name)] = p; });
    return ((d.market && d.market.arrivals) || []).filter(function (a) { return a && a.player && String(a.date || '9').slice(0, 10) >= from && String(a.date || '').slice(0, 10) <= today(d) && sq[cn(a.player)]; }).map(function (a) {
      var m = S.men.filter(function (x) { return same(x.name, a.player); })[0];
      return { name: a.player, from: a.club || '', loan: !!a.loan, p: sq[cn(a.player)], n: m ? m.n : 0, r: m ? m.r : null, g: m ? m.g : 0, a: m ? m.a : 0 };
    }).slice(0, 4);
  }
  function ready(d, S) {
    var X = regulars(d), sh = X.map(function (p) { return p.sharp; }).filter(function (v) { return v != null; }), co = X.map(function (p) { return p.cond; }).filter(function (v) { return v != null; });
    var avg = function (a) { return a.length ? a.reduce(function (t, v) { return t + v; }, 0) / a.length : null; };
    var holes = 0, rows = 0; try { (Y.dkCheck(d).rows || []).forEach(function (r) { rows++; if (r.lv === 'bad') holes++; }); } catch (e) { }
    var parts = [
      { k: '경기 감각', v: sh.length ? avg(sh) / 100 : null, t: sh.length ? '주전 평균 ' + Math.round(avg(sh)) + '%' : '' },
      { k: '체력', v: co.length ? avg(co) / 100 : null, t: co.length ? '주전 평균 ' + Math.round(avg(co)) + '%' : '' },
      { k: '빈 자리', v: rows ? 1 - holes / rows : null, t: rows ? (holes ? '급한 자리 ' + holes + '곳' : '급한 자리 없음') : '' },
      { k: '친선 소화', v: S.F.length ? S.played.length / S.F.length : null, t: S.F.length ? S.played.length + ' / ' + S.F.length + '경기' : '' }
    ].filter(function (p) { return p.v != null; });
    var W = { '경기 감각': 0.4, '체력': 0.2, '빈 자리': 0.2, '친선 소화': 0.2 }, tw = parts.reduce(function (t, p) { return t + W[p.k]; }, 0);
    var v = tw ? parts.reduce(function (t, p) { return t + W[p.k] * Math.max(0, Math.min(1, p.v)); }, 0) / tw : null;
    var low = X.filter(function (p) { return p.sharp != null && p.sharp < 60; }).sort(function (a, b) { return a.sharp - b.sharp; });
    return { v: v, parts: parts, low: low, X: X };
  }

  // ── ⑦ 경우의 수 8개, made once a season (texts frozen), scored all season ──
  function store(d) { var s = Y.loadJson(sKey(d), null); return s && s.y === yearOf(d) ? s : null; }
  function finalRow(d, team) { return (d.table || []).filter(function (r) { return same(r.team, team); })[0] || null; }
  function lgRes(d) {   // our league results in order, with the opponent when known
    var L = []; try { L = (Y.seasonGames(d) || []).filter(function (m) { return m && m.res && (m.lg || m.league || same(m.comp, d.division)); }).map(function (m) { return { res: m.res, opp: m.opp }; }); } catch (e) { }
    if (!L.length) L = (((d.chart || {}).rounds) || []).filter(function (r) { return r && r.res; }).map(function (r) { return { res: r.res, opp: r.opp }; });
    return L;
  }
  function makeScen(d, J, SM) {
    var y = yearOf(d), mv = moves(d, J), M = media(d, J), out = [], champ = J && J.last && J.last[0] ? J.last[0].team : null, nDown = zoneCount(d, ZDOWN);
    var P = function (team) { return SM ? (SM.rows.filter(function (r) { return same(r.team, team); })[0] || null) : null; };
    if (champ) { var cs = champStory(J, champ, y), run = (cs.run || 1) + 1; out.push({ id: 'king', ic: '👑', tag: '왕좌', t: cn(champ) + (run >= 2 ? ' ' + run + '연패?' : ' 우승 지킬까?'), sub: (P(champ) ? '우승 확률 ' + pc(P(champ).champ) : '') + (M[0] && !same(M[0].team, champ) ? ' · 언론 1순위는 ' + cn(M[0].team) : ''), team: champ }); }
    var fav = M[0] && !same(M[0].team, champ) ? M[0].team : (M[1] && M[1].team);
    if (fav) out.push({ id: 'fav', ic: '🎯', tag: '도전자', t: cn(fav) + ' 왕좌 탈환?', sub: (P(fav) ? '우승 확률 ' + pc(P(fav).champ) : '') + ' · 언론 예상 ' + (mediaPos(d, J, fav) || '–') + '위', team: fav });
    if (mv && mv.inn.length && nDown) { var allP = mv.inn.map(function (t) { var r = P(t); return r ? 1 - r.down : null; }).filter(function (v) { return v != null; }), pAll = allP.length ? allP.reduce(function (t, v) { return t * v; }, 1) : null; out.push({ id: 'promo', ic: '⬆', tag: '승격팀', t: '승격팀 ' + mv.inn.length + '팀 모두 잔류?', sub: (pAll != null ? '셋 다 살 확률 ' + pc(pAll) + ' · ' : '') + mv.inn.map(cn).join(' · '), teams: mv.inn }); }
    var goal = String(d.leagueObjective || ''), mp = mediaPos(d, J, d.club);
    if (nDown && /강등|잔류|survive|relegat/i.test(goal)) out.push({ id: 'goal', ic: '🛟', tag: '우리 목표', t: '이사회 목표 \'' + goal + '\' 성공?', sub: (SM && SM.mine ? '잔류 확률 ' + pc(1 - SM.mine.down) : '') + (mp ? ' · 언론 예상 ' + mp + '위' : '') });
    else if (mp) out.push({ id: 'goal', ic: '📈', tag: '우리 목표', t: '언론 예상 ' + mp + '위보다 위?', sub: goal ? '이사회 목표 ' + goal : '', mp: mp });
    var op = opener(d); if (op) { var pv2 = mediaPos(d, J, op.opp); out.push({ id: 'open', ic: '🏁', tag: '개막전', t: '개막전 ' + cn(op.opp) + ' ' + (op.home ? '홈' : '원정') + '에서 승점?', sub: md(op.date) + (pv2 ? ' · 상대 언론 예상 ' + pv2 + '위' : '') }); }
    out.push({ id: 'win5', ic: '🔥', tag: '첫 승', t: '첫 승은 리그 5경기 안에?', sub: SM && SM.mine ? '예상 순위 ' + Math.round(SM.mine.pos) + '위 팀의 출발' : '' });
    var DB = derbies(d, J), dby = DB.ours.born[0] || DB.ours.keep[0];
    if (dby) out.push({ id: 'derby', ic: '⚔', tag: '더비', t: dby.name + ' 한 번은 이긴다?', sub: 'vs ' + cn(dby.t) + (DB.ours.born[0] ? ' · 리그에서 다시 만나는 더비' : ''), team: dby.t });
    if (nDown) out.push({ id: 'xmas', ic: '🎄', tag: '박싱데이', t: '크리스마스에 강등권 밖?', sub: '12월 26일 순위로 판정' });
    var l4 = J && J.last && J.last[3] ? J.last[3].team : null; if (l4 && out.length < 8) out.push({ id: 'top4', ic: '🌍', tag: '작년 4위', t: cn(l4) + ' 올해도 TOP 4?', sub: P(l4) ? 'TOP 4 확률 ' + pc(P(l4).top4) : '', team: l4 });
    return out.slice(0, 8).map(function (s) { s.st = 'open'; return s; });
  }
  function score(d, s) {
    if (s.st !== 'open') return s.st;
    var fin = !!d.seasonComplete, L = lgRes(d), down = function (team) { var r = finalRow(d, team); return r ? r.zone === ZDOWN : null; };
    try {
      if (s.id === 'king' || s.id === 'fav') { if (fin) { var top = (d.table || []).filter(function (r) { return r.pos === 1; })[0]; return top ? (same(top.team, s.team) ? 'hit' : 'miss') : 'open'; } }
      if (s.id === 'promo' && fin) return (s.teams || []).some(function (t) { return down(t); }) ? 'miss' : 'hit';
      if (s.id === 'goal' && fin) { var me = finalRow(d, d.club); if (!me) return 'open'; return s.mp ? (me.pos < s.mp ? 'hit' : 'miss') : (me.zone === ZDOWN ? 'miss' : 'hit'); }
      if (s.id === 'open' && L.length) return L[0].res === 'L' ? 'miss' : 'hit';
      if (s.id === 'win5') { var w = L.slice(0, 5).some(function (x) { return x.res === 'W'; }); return w ? 'hit' : L.length >= 5 ? 'miss' : 'open'; }
      if (s.id === 'derby') { var vs = L.filter(function (x) { return x.opp && same(x.opp, s.team); }); if (vs.some(function (x) { return x.res === 'W'; })) return 'hit'; if (vs.length >= 2 || fin) return 'miss'; }
      if (s.id === 'xmas' && d.gameDate && today(d) >= yearOf(d) + '-12-26' && L.length) {
        // R-5: our place after the last league game on or before 12-26 (league games up to then = that round of FM's season chart)
        var xd = yearOf(d) + '-12-26', k = 0, R0 = ((d.chart || {}).rounds) || [], n = (d.table || []).length, nd = zoneCount(d, ZDOWN);
        try { k = (Y.seasonGames(d) || []).filter(function (m) { return m && m.res && m.date && String(m.date).slice(0, 10) <= xd && (m.lg || m.league || same(m.comp, d.division)); }).length; } catch (e) { }
        if (k && R0[k - 1] && R0[k - 1].pos && n && nd) return R0[k - 1].pos > n - nd ? 'miss' : 'hit';
        if (today(d) > yearOf(d) + '-12-31') return 'open';   // first opened much later, no dated rounds: not judged by today's table
        var mr = finalRow(d, d.club); if (mr) return mr.zone === ZDOWN ? 'miss' : 'hit'; }
      if (s.id === 'top4' && fin) { var r4 = finalRow(d, s.team); return r4 ? (r4.pos <= 4 ? 'hit' : 'miss') : 'open'; }
    } catch (e) { }
    return 'open';
  }
  // keep the store (made on the first pre-season visit with the FM read in), score it, tell the in-FM recap
  function tick(d) {
    var J = PV.j, s = store(d), ch = false;
    if (!s && J && on(d)) { var SM = sim(d, J); s = { y: yearOf(d), made: today(d), sc: makeScen(d, J, SM), mp: mediaPos(d, J, d.club) || d.media || null, rng: SM && SM.mine && SM.mine.rng || null, fav: (media(d, J)[0] || {}).team || null }; ch = true; }
    if (!s) return null;
    (s.sc || []).forEach(function (x) { var st = score(d, x); if (st !== x.st) { x.st = st; x.at = today(d); ch = true; } });
    if (ch) Y.saveJson(sKey(d), s);
    book(d, s);
    return s;
  }
  function book(d, s) {
    s = s || store(d) || { sc: [] };
    try {
      var hit = s.sc.filter(function (x) { return x.st === 'hit'; }).length, done = s.sc.filter(function (x) { return x.st !== 'open'; }).length;
      var body = { Career: d.career || null, Club: d.club, Season: d.season, Fav: s.fav || null, Pos: s.mp || null, Lo: s.rng ? s.rng[0] : null, Hi: s.rng ? s.rng[1] : null, Hit: hit, Done: done, Total: s.sc.length, At: today(d) };
      var cap = d.seasonComplete && Y.capsuleKept(d);
      if (cap && cap.result) {
        body.CapsuleHit = cap.result.hit; body.CapsuleTotal = cap.result.total;
      }
      var sig = JSON.stringify(body).replace(/"At":"[^"]*"/, '');
      if (body.Career && (body.Lo || body.Total || body.CapsuleTotal) && sig !== BOOK.sig) { BOOK.sig = sig; fetch('/api/preview/book', { method: 'POST', cache: 'no-store', body: JSON.stringify(body) }).catch(function () { }); }
    } catch (e) { }
  }

  // ── ⑧ the story (templates with the real numbers; the AI writes it instead when connected) ──
  function chapters(d, J, SM) {
    var y = yearOf(d), C = {}, last = (J && J.last) || [], mv = moves(d, J), nDown = zoneCount(d, ZDOWN);
    if (last.length >= 2) {
      var c = last[0], s2 = last[1], cs = champStory(J, c.team, y), gap = c.pts - s2.pts, bestA = last.slice().sort(function (a, b) { return b.gf - a.gf; })[0], bestD = last.slice().sort(function (a, b) { return a.ga - b.ga; })[0];
      var t = jo(cn(c.team), '이', '가') + ' 승점 ' + c.pts + '로 ' + (gap > 0 ? jo(cn(s2.team), '을', '를') + ' ' + gap + '점 차로 따돌리고' : '득실차로') + ' 정상에 올랐어요.';
      if (cs.run >= 2) t += ' 벌써 ' + cs.run + '연패, 올해 ' + (cs.run + 1) + '연패에 도전해요.';
      else if (cs.gap) t += ' ' + cs.gap + '년 만의 우승이었어요.';
      else if (cs.first) t += ' 기록에 남은 첫 리그 우승이었어요.';
      if (cs.n >= 2) t += ' 기록상 통산 ' + cs.n + '번째 우승.';
      var facts = ['득점 1위 ' + cn(bestA.team) + ' ' + bestA.gf + '골', '최소 실점 ' + cn(bestD.team) + ' ' + bestD.ga + '실점'];
      var cut = nDown && last.length > nDown ? last[last.length - nDown - 1] : null;
      if (cut) facts.push('잔류 커트라인 ' + cut.pts + '점 (' + cut.pos + '위 ' + cn(cut.team) + ')');
      var op = opener(d); if (op && same(op.opp, c.team)) t += ' 그리고 우리의 개막전 상대가 바로 이 디펜딩 챔피언이에요.';
      C.champ = { t: t, facts: facts, team: c.team, cs: cs, top4: last.slice(0, 4) };
    }
    if (mv) {
      var OS = ourStory(d), t2 = '';
      if (mv.inn.length) t2 += '올라온 팀은 ' + mv.inn.map(cn).join(', ') + '. ';
      if (mv.out.length) t2 += '작년에 ' + jo(mv.out.map(function (r) { return cn(r.team) + '(' + r.pts + '점)'; }).join(', '), '이', '가') + ' 내려갔어요. ';
      if (OS.back) t2 += '우리 ' + jo(cn(d.club), '은', '는') + ' ' + OS.lastSeason + ' 시즌 이후 ' + OS.back + '년 만에 ' + jo(d.division || '이 리그', '으로', '로') + ' 돌아왔어요.';
      else if (OS.first) t2 += '우리 ' + cn(d.club) + '에겐 기록(' + OS.since + '년~)에 남은 첫 ' + (d.division || '이 리그') + ' 무대예요.';
      if (OS.upRun) t2 += ' ' + OS.upRun + '시즌 연속 승격으로 올라왔어요.';
      var mp = mv.inn.map(function (t) { return mediaPos(d, J, t); }).filter(Boolean);
      if (mp.length) t2 += ' 언론은 승격팀을 ' + mp.sort(function (a, b) { return a - b; }).join('·') + '위로 봤어요.';
      C.moves = { t: t2.trim(), mv: mv, our: OS };
    }
    var DB = derbies(d, J);
    if (DB.born.length || DB.gone.length || DB.ours.born.length || DB.ours.gone.length) {
      var t3 = '';
      if (DB.ours.born.length) t3 += jo(DB.ours.born.map(function (x) { return x.name + '(vs ' + cn(x.t) + ')'; }).join(', '), '이', '가') + ' 리그에서 다시 열려요. ';
      if (DB.ours.gone.length) t3 += '대신 ' + jo(DB.ours.gone.map(function (x) { return x.name + '(vs ' + cn(x.t) + ')'; }).join(', '), '은', '는') + ' 올해 리그에선 못 봐요. ';
      if (DB.born.length) t3 += '리그 전체로는 ' + DB.born.map(function (p) { return p.name; }).join(', ') + ' 부활. ';
      if (DB.gone.length) t3 += jo(DB.gone.map(function (p) { return p.name; }).join(', '), '은', '는') + ' 강등·승격으로 사라졌어요.';
      C.derby = { t: t3.trim(), db: DB };
    }
    if (SM) {
      var R = SM.rows.slice().sort(function (a, b) { return b.champ - a.champ; }), D = SM.rows.slice().sort(function (a, b) { return b.down - a.down; });
      var t4 = '언론 예상으로 3,000번 시즌을 돌려 보면 우승은 ' + R.slice(0, 3).map(function (r) { return cn(r.team) + ' ' + pc(r.champ); }).join(', ') + '.';
      if (SM.nDown) t4 += ' 강등 1순위는 ' + D.slice(0, 3).map(function (r) { return cn(r.team) + ' ' + pc(r.down); }).join(', ') + '.';
      if (SM.cut) t4 += ' 잔류 커트라인은 승점 ' + SM.cut + ' 안팎.';
      C.odds = { t: t4, R: R, D: D };
    }
    var me = SM && SM.mine, goal = d.leagueObjective, op2 = opener(d), mp2 = mediaPos(d, J, d.club);
    var t5 = '';
    if (mp2) t5 += '언론은 우리를 ' + mp2 + '위로 봐요. ';
    if (me && me.rng) t5 += '야고비 계산은 ' + me.rng[0] + '~' + me.rng[1] + '위' + (SM.nDown ? ', 잔류 확률 ' + pc(1 - me.down) : '') + '. ';
    if (goal) t5 += '이사회 목표는 \'' + goal + '\'. ';
    if (SM && SM.cut) t5 += '목표 승점은 ' + (SM.cut + 1) + '점, 경기당 ' + n2((SM.cut + 1) / Math.max(1, 2 * ((d.table || []).length - 1))) + '점. ';
    if (op2) t5 += '첫 경기는 ' + md(op2.date) + ' ' + cn(op2.opp) + ' ' + (op2.home ? '홈' : '원정') + '.';
    C.us = { t: t5.trim(), me: me, mp: mp2 };
    var head = C.champ && C.moves && C.moves.mv.inn.length ? '왕좌는 지켜질까, ' + (C.moves.our.back || C.moves.our.first || C.moves.our.up ? jo(cn(d.club), '은', '는') + ' 살아남을까' : '승격팀은 살아남을까') : C.champ ? cn(C.champ.team) + '의 왕좌는 지켜질까' : (d.season || '') + ' 시즌이 열려요';
    C.head = head;
    return C;
  }
  // ── ⑦ 지켜볼 선수 (jacob "득점왕, 도움왕, 유소년, 기대되는 이적생 등등"): last season's league leaders (FM's league stats screen one
  // year back, SeasonPreview lead), the league's biggest signing per club this window (the stats read's transfer list), our own
  // new signings (FM's transfer history) and our academy's best prospects (the intake/youth read). Each part hides when unread.
  function leadOf(J, re, not) { return ((J && J.lead) || []).filter(function (b) { var t = (b.title || '') + ' ' + (b.titleLong || ''); return re.test(t) && !(not && not.test(t)); })[0] || null; }
  function teamIn(d, t) { return teamsNow(d).some(function (x) { return same(x, t); }); }
  function watch(d, J) {
    var W = { lead: [], sign: [], ours: [], youth: [], spend: [] }, mv = moves(d, J), outs = mv ? mv.out.map(function (r) { return r.team; }) : [];
    [['득점왕', /골|득점|goal/i, /기대|xg|expected|허용|실점|against|전환|conver|당|per/i, '골'], ['도움왕', /도움|어시|assist/i, /기대|xa|expected|당|per/i, '도움'], ['평점 1위', /평점|rating/i, null, '']].forEach(function (k) {
      var b = leadOf(J, k[1], k[2]); if (!b || !b.rows.length || !(b.rows[0].value > 0)) return;   // 0 = FM gave this season's empty board (Year context ignored)
      var top = b.rows[0], second = b.rows[1], note = '';
      var moved = top.team && !teamIn(d, top.team), down = outs.some(function (t) { return same(t, top.team); }), mine = top.team && same(top.team, d.club);
      if (mine) note = '우리 선수예요';
      else if (down) note = jo(cn(top.team), '이', '가') + ' 강등돼 리그를 떠났어요';
      else if (moved) note = '소속팀이 이 리그에 없어요';
      else if (second && second.value != null && top.value != null && top.value - second.value <= 1 && k[3]) note = '2위 ' + ln(second.name) + '와 ' + (top.value - second.value ? '1' + k[3] + ' 차' : '같은 기록');
      W.lead.push({ k: k[0], u: k[3], p: top, note: note, rest: b.rows.slice(1, 3) });
    });
    var tr = (d.stats && d.stats.transfers) || [];
    W.sign = tr.filter(function (t) { return t && t.topSigning && t.topSigningRaw > 0; }).sort(function (a, b) { return b.topSigningRaw - a.topSigningRaw; }).slice(0, 5)
      .map(function (t) { return { team: t.team, name: t.topSigning, fee: money(t.topSigningFee, t.topSigningRaw), raw: t.topSigningRaw, mine: t.mine || same(t.team, d.club), n: t.inCount }; });
    var sp = tr.filter(function (t) { return t && t.spentRaw > 0; }).sort(function (a, b) { return b.spentRaw - a.spentRaw; });
    var me = sp.filter(function (t) { return t.mine || same(t.team, d.club); })[0];
    W.spend = sp.slice(0, 6); if (me && W.spend.indexOf(me) < 0) W.spend.push(me);
    W.spendRank = me ? sp.indexOf(me) + 1 : 0; W.spendN = tr.length;
    var arr = ((d.market && d.market.arrivals) || []).filter(function (a) { return a && a.player; });
    W.ours = arr.slice().sort(function (a, b) { return (b.amount || 0) - (a.amount || 0); }).slice(0, 4);
    var yp = ((d.youth && d.youth.players) || []).filter(function (p) { return p && p.name && !p.onLoan; });
    var gr = { S: 0, A: 1, B: 2, C: 3, D: 4 };
    W.youth = yp.slice().sort(function (a, b) { return ((gr[a.grade] != null ? gr[a.grade] : 9) - (gr[b.grade] != null ? gr[b.grade] : 9)) || ((a.age || 30) - (b.age || 30)); }).slice(0, 3);
    W.any = W.lead.length || W.sign.length || W.ours.length || W.youth.length;
    return W;
  }
  // prs-money-v1 (PC 226: 'Enzo Fernández 125000000', '408844626'): the game's own money text when it has a currency in it, otherwise the raw
  // amount through the app's one money formatter (원 on a Korean game, the save's currency otherwise) — never a bare number
  function money(text, raw) {
    var t = String(text == null ? '' : text).trim();
    if (t && /[^\d.,\s+-]/.test(t)) return t;
    var v = raw != null && raw !== '' && !isNaN(+raw) ? +raw : t ? +t.replace(/[^\d.-]/g, '') : NaN;
    if (isNaN(v)) return t;
    try { return Y.moneyRawD ? Y.moneyRawD(v) : t; } catch (e) { return t; }
  }
  function face(p, logo) { try { return Y.faceHtml ? Y.faceHtml(p.id, p.name, 'prs-fc', logo) : ''; } catch (e) { return ''; } }
  function crest(d, team) { try { return Y.teamLogo ? Y.teamLogo(d, team, 'prs-lg') : ''; } catch (e) { return ''; } }
  function watchHtml(d, W) {
    var h = '';
    if (W.lead.length) h += '<div class="prs-ld">' + W.lead.map(function (x) {
      var p = x.p;
      return '<div><small>작년 ' + x.k + '</small><div class="prs-ldp">' + face(p, p.logo) + '<span><b>' + esc(cn(p.name)) + '</b><i>' + esc(cn(p.team || '')) + (p.pos ? ' · ' + esc(p.pos) : '') + '</i></span><em>' + esc(p.text || (p.value != null ? String(p.value) : '')) + '<s>' + esc(x.u) + '</s></em></div>'
        + (x.note ? '<p class="prs-ldn">' + esc(x.note) + '</p>' : '') + (x.rest.length ? '<p class="prs-ldr">' + x.rest.map(function (r, i) { return (i + 2) + '. ' + esc(ln(r.name)) + ' ' + esc(r.text || '') ; }).join(' · ') + '</p>' : '') + '</div>';
    }).join('') + '</div>';
    var cols = '';
    if (W.sign.length) cols += '<div><small>리그 기대되는 이적생 (팀별 최고 영입)</small>' + W.sign.map(function (s) { return '<span' + (s.mine ? ' class="me"' : '') + '>' + crest(d, s.team) + '<b>' + esc(cn(s.name)) + '</b><i>' + esc(cn(s.team)) + '</i><em>' + esc(s.fee || '') + '</em></span>'; }).join('') + '</div>';
    var mid = '';
    if (W.ours.length) mid += '<div><small>우리 새 얼굴</small>' + W.ours.map(function (a) { return '<span class="me">' + face({ id: a.id, name: a.player }, 'me') + '<b>' + esc(cn(a.player)) + '</b><i>← ' + esc(cn(a.club || '')) + '</i><em>' + esc(a.loan ? '임대' : a.free ? '자유' : money(a.fee, a.amount)) + '</em></span>'; }).join('') + '</div>';
    if (W.youth.length) mid += '<div' + (W.ours.length ? ' class="prs-wl2"' : '') + '><small>우리 유망주</small>' + W.youth.map(function (p) { return '<span>' + face({ id: p.id, name: p.name }, 'me') + '<b>' + esc(cn(p.name)) + '</b><i>' + (p.age ? p.age + '세 · ' : '') + esc(p.pos || '') + '</i>' + (p.grade ? '<em class="prs-gr gr' + esc(p.grade) + '">' + esc(p.grade) + '급</em>' : '') + '</span>'; }).join('') + '</div>';
    if (mid) cols += '<div class="prs-wlm">' + mid + '</div>';
    if (W.spend.length >= 3) { var mx = W.spend[0].spentRaw || 1; cols += '<div class="prs-spd"><small>이번 이적시장 지출' + (W.spendRank ? ' · 우리 ' + W.spendRank + '/' + W.spendN + '위' : '') + '</small>' + W.spend.map(function (t) { var mine = t.mine || same(t.team, d.club); return '<span' + (mine ? ' class="me"' : '') + '><i>' + crest(d, t.team) + '</i><b>' + esc(cn(t.team)) + '</b>' + bar(t.spentRaw / mx, mine ? 'gold' : '') + '<em>' + esc(money(t.spent, t.spentRaw)) + '</em></span>'; }).join('') + '</div>'; }
    if (cols) h += '<div class="prs-wl">' + cols + '</div>';
    return h;
  }
  function watchLine(W) {   // one sentence for the story / AI / popup
    var t = [];
    W.lead.forEach(function (x) { if (x.k !== '평점 1위') t.push('작년 ' + x.k + ' ' + cn(x.p.name) + '(' + cn(x.p.team || '') + ', ' + (x.p.text || x.p.value) + x.u + ')' + (x.note && !/2위/.test(x.note) ? ' — ' + x.note : '')); });
    if (W.sign[0]) t.push('리그 최고 영입 ' + cn(W.sign[0].name) + '(' + cn(W.sign[0].team) + ', ' + W.sign[0].fee + ')');
    if (W.ours[0]) t.push('우리 최고 영입 ' + cn(W.ours[0].player));
    if (W.youth[0] && W.youth[0].grade) t.push('유망주 ' + cn(W.youth[0].name) + '(' + W.youth[0].grade + '급)');
    return t.join(' · ');
  }
  // last season's points ladder: every team as a dot on one points line (zones coloured, the champion, the safety line, the promoted-in teams
  // and us marked). One narrow SVG, built only when the preview page is drawn.
  function ladder(d, J, nDown) {
    var L = (J && J.last) || []; if (L.length < 6) return '';
    var W = 480, H = 62, pad = 14, lo = Math.min.apply(null, L.map(function (r) { return r.pts; })), hi = Math.max.apply(null, L.map(function (r) { return r.pts; }));
    if (hi <= lo) return '';
    var x = function (p) { return pad + (p - lo) / (hi - lo) * (W - 2 * pad); }, stack = {}, dots = '', col = { champion: 'var(--warn,#f2b632)', promo: 'var(--ok,#4ade80)', europe: 'var(--ok,#4ade80)', playoff: 'var(--acc2,#60a5fa)', down: 'var(--bad,#f87171)' };
    L.forEach(function (r) {
      var k = Math.round(x(r.pts) / 9), s = stack[k] = (stack[k] || 0) + 1, cy = H - 16 - (s - 1) * 10, c = col[r.zone] || 'var(--muted,#888)', me = same(r.team, d.club);
      dots += '<circle cx="' + x(r.pts).toFixed(1) + '" cy="' + cy + '" r="' + (me ? 5.5 : 4) + '" fill="' + c + '"' + (me ? ' stroke="var(--ink,#fff)" stroke-width="1.5"' : '') + '><title>' + esc(r.pos + '위 ' + cn(r.team) + ' ' + r.pts + '점') + '</title></circle>';
    });
    var cut = nDown && L.length > nDown ? L[L.length - nDown - 1] : null, ch = L[0], ax = '';
    ax += '<line x1="' + pad + '" x2="' + (W - pad) + '" y1="' + (H - 8) + '" y2="' + (H - 8) + '" stroke="var(--hair,rgba(127,127,127,.35))"/>';
    if (cut) ax += '<line x1="' + x(cut.pts + 0.5).toFixed(1) + '" x2="' + x(cut.pts + 0.5).toFixed(1) + '" y1="4" y2="' + (H - 8) + '" stroke="var(--bad,#f87171)" stroke-dasharray="3 3"/>';
    var keys = '<div class="prs-ladk"><span>' + lo + '점</span>' + (cut ? '<span class="b">┆ 잔류선 ' + (cut.pts + 1) + '점</span>' : '') + '<span class="w">● 우승 ' + esc(cn(ch.team)) + ' ' + ch.pts + '점</span><span>' + hi + '점</span></div>';
    return '<div class="prs-lad"><small>작년 최종 승점 분포 · 점 하나가 한 팀</small>' + keys + '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="작년 승점 분포">' + ax + dots + '</svg></div>';
  }

  function aiStory(d, C) {
    if (!(Y.aiOn && Y.aiOn(d))) return '';
    var facts = ['- 리그: ' + (d.division || '') + ' ' + (d.season || '') + ', 우리 팀: ' + d.club];
    ['champ', 'moves', 'derby', 'odds', 'us'].forEach(function (k) { if (C[k] && C[k].t) facts.push('- ' + C[k].t); });
    if (C.champ) facts.push('- ' + C.champ.facts.join(', '));
    try { var WL = watchLine(watch(d, PV.j)); if (WL) facts.push('- 지켜볼 선수: ' + WL); } catch (e) { }
    var y = yearOf(d);
    return Y.modPiece('ai', 'block', [d, 'prs.story.' + y + '.' + (d.club || ''), { what: '시즌 프리뷰 이야기', go: 'AI가 프리뷰 이야기로 써 주기', empty: '아래 숫자로 AI가 개막 전 신문 1면 같은 시즌 프리뷰를 써 줄 수 있어요.', cls: 'prs-ai',
      build: function () { return { task: '이 축구 리그의 개막 전 시즌 프리뷰를 스포츠 신문 1면처럼 써. 작년 우승팀 이야기로 시작해 승격·강등, 더비, 우승·강등 후보, 마지막에 우리 팀 이야기로 끝내. 아래 사실과 숫자만 쓰고 없는 선수·사건은 지어내지 마. 3~4문단.\n출력은 아래 모양의 JSON 하나만. 키 이름은 그대로, 값은 한국어로.\n{ "title": "1면 제목 한 줄", "text": "본문 (문단 사이는 빈 줄)", "points": ["올해 볼거리 3개"] }', text: facts.join('\n') }; } }], 'prs-aiw');
  }

  // ── ⑨ the home pieces ──
  function cell(cls, head, sub, body, go) { return '<div class="prs-c ' + cls + '"' + (go ? ' data-go="' + go + '"' : '') + '><div class="prs-ch"><b>' + head + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>' + body + '</div>'; }
  function bar(v, cls) { return '<i class="prs-bar ' + (cls || '') + '"><u style="width:' + Math.round(Math.max(0, Math.min(1, v)) * 100) + '%"></u></i>'; }
  function friendlyWindow(S) {
    if (!S.played.length) return S.F.slice(0,5);
    const upcoming = S.next ? S.F.slice(S.F.indexOf(S.next)).filter(g => !g.res).slice(0,3) : [];
    const rows = S.played.slice(upcoming.length-4).concat(upcoming);
    return S.F.filter(g => rows.includes(g));
  }
  function band(d, goalHtml) {
    css(); var J = pv(d), S = frSum(d), RD = ready(d, S), op = opener(d), dd = op ? days(today(d), op.date) : null, NF = newFaces(d, S);
    var dl = null; try { dl = Y.dkWindow ? Y.dkWindow(d) : null; } catch (e) { }
    var dlD = dl && dl.open ? dl.days : null;   // the same window dates as 이적시장 (FM's own deadline notice when seen)
    tick(d);
    var strip = '<div class="prs-strip"><b class="prs-mode">🌅 프리시즌 모드</b><span>개막까지 <b class="prs-hot">D-' + (dd != null ? dd : '–') + '</b>' + (op ? ' · ' + esc(cn(op.opp)) + ' ' + (op.home ? '홈' : '원정') : '') + '</span>'
      + (S.F.length ? '<span>친선 <b>' + S.played.length + '/' + S.F.length + '</b> 끝</span>' : '') + (dlD != null && dlD >= 0 ? '<span>이적시장 마감 <b>D-' + dlD + '</b></span>' : '')
      + (RD.v != null ? '<span class="prs-rd" title="' + esc(RD.parts.map(function (p) { return p.k + ' ' + Math.round(p.v * 100) + '% (' + p.t + ')'; }).join(' · ')) + '">개막 준비도 <b>' + Math.round(RD.v * 100) + '%</b>' + bar(RD.v) + '</span>' : '')
      + '<button class="prs-off" data-prs-off="1" title="프리시즌 칸 대신 평소 홈 (빈 칸 포함)">평소 홈 보기</button></div>';
    // 친선 성적표
    var c1 = '';
    if (S.played.length) {
      c1 = '<div class="prs-big"><b>' + S.w + '</b><s>승</s><b>' + S.d + '</b><s>무</s><b>' + S.l + '</b><s>패</s><em>' + S.gf + '득 ' + S.ga + '실</em></div>'
        + (S.xg != null ? '<div class="prs-kv"><span>경기당 xG<b>' + n2(S.xg) + '</b></span><span>xGA<b>' + n2(S.xga) + '</b></span>' + (S.sh != null ? '<span>경기당 슈팅<b>' + n1(S.sh) + '</b></span>' : '') + (S.pos != null ? '<span>점유<b>' + Math.round(S.pos) + '%</b></span>' : '') + '</div>' : '')
        + (S.forms.length ? '<div class="prs-forms">' + S.forms.slice(0, 3).map(function (f, i) { return '<span class="' + (i === 0 && S.forms.length > 1 ? 'best' : '') + '">' + esc(f.form) + ' <b>' + (f.diff >= 0 ? '+' : '') + n2(f.diff) + '</b><small>xG 차 · ' + f.n + '경기</small></span>'; }).join('') + '</div>' : '');
    }
    if (S.F.length) {
      c1 += '<div class="prs-list">' + friendlyWindow(S).map(g => {
        const nx = g === S.next, cls = g.res ? 'r'+esc(g.res) : nx ? 'nx' : '';
        const result = g.res ? esc(g.gf != null && g.ga != null ? g.gf+'-'+g.ga : g.res) : nx ? '다음' : '–';
        const venue = S.played.length ? '' : g.home ? ' 홈' : ' 원정';
        return `<span class="${cls}"><em>${md(g.date)}</em>${esc(cn(g.opp))}${venue}<b>${result}</b></span>`;
      }).join('') + '</div>';
      if (!S.played.length) c1 += '<p class="prs-note">첫 친선이 끝나면 결과 · xG가 여기에 쌓여요</p>';
    } else c1 = '<p class="prs-note">FM 일정에 친선 경기가 아직 없어요. 친선을 잡으면 여기에 성적이 쌓여요.</p>';
    c1 += '<p class="prs-foot">친선은 상대 수준이 달라 참고용 · 리그 기록엔 안 섞여요</p>';
    // 몸 만들기
    var X = RD.X.filter(function (p) { return p.sharp != null; }).sort(function (a, b) { return a.sharp - b.sharp; }).slice(0, 5);
    var c2 = X.length ? '<div class="prs-sh">' + X.map(function (p) { var v = p.sharp / 100; return '<div><b>' + esc(ln(p.name)) + '</b><small>' + esc(p.pos || '') + '</small>' + bar(v, v < 0.5 ? 'bad' : v < 0.75 ? 'warn' : 'ok') + '<em>' + p.sharp + '%</em></div>'; }).join('') + '</div>' : '<p class="prs-note">FM이 경기 감각을 알려 주면 주전들 막대가 여기에 떠요</p>';
    if (RD.low.length) c2 += '<p class="prs-tip">👉 ' + (S.next ? md(S.next.date) + ' ' + esc(cn(S.next.opp)) + '전' : '다음 친선') + ' 선발 추천: <b>' + RD.low.slice(0, 3).map(function (p) { return esc(ln(p.name)); }).join(' · ') + '</b><small> · 90분 가까이 (FM에서 직접)</small></p>';
    // 친선 TOP 3
    var top = function (k, lab, f) { var L = S.men.filter(function (m) { return k === 'r' ? m.r != null && m.n >= 1 : m[k] > 0; }).sort(function (a, b) { return k === 'r' ? b.r - a.r : b[k] - a[k] || (b.r || 0) - (a.r || 0); }).slice(0, 3); return '<div class="prs-t3"><small>' + lab + '</small>' + (L.length ? '<b>' + esc(ln(L[0].name)) + '</b><em>' + f(L[0]) + '</em>' + (L.length > 1 ? '<i>' + L.slice(1).map(function (m) { return esc(ln(m.name)) + ' ' + f(m); }).join(' · ') + '</i>' : '') : '<em class="no">–</em>') + '</div>'; };
    var c3 = S.men.length ? '<div class="prs-t3s">' + top('g', '득점', function (m) { return m.g; }) + top('a', '도움', function (m) { return m.a; }) + top('r', '평점', function (m) { return n1(m.r); }) + '</div>' : '<p class="prs-note">야고비가 친선 경기 기록을 받으면 득점 · 도움 · 평점 TOP 3가 떠요</p>';
    c3 += '<p class="prs-foot">개막하면 리그 TOP 3로 바뀌어요</p>';
    // 새 얼굴 적응
    var c4 = NF.length ? '<div class="prs-nf">' + NF.map(function (x) { return '<div><b>' + esc(ln(x.name)) + '</b><small>' + esc(x.from) + (x.loan ? ' 임대' : '') + '</small><em>' + (x.n ? x.n + '경기' + (x.r != null ? ' · ' + n1(x.r) : '') + (x.g ? ' · ' + x.g + '골' : '') + (x.a ? ' · ' + x.a + '도움' : '') : '<s>아직 0경기</s>') + '</em></div>'; }).join('') + '</div>' + (NF.some(function (x) { return !x.n; }) ? '<p class="prs-tip">👉 아직 안 뛴 새 얼굴은 남은 친선에서 손발 맞추기</p>' : '') : '<p class="prs-note">이번 여름 새로 온 선수가 생기면 친선 출전 · 평점이 여기에 떠요</p>';
    var g0 = goalHtml ? '<div class="prs-goal">' + goalHtml + '</div>' : '';
    return '<div class="card prs-band">' + strip + Y.modPiece('capsule', 'render', [d, 'home']) + '<div class="prs-g">' + g0 + cell('c-fr', '친선 성적표', S.played.length ? S.played.length + '경기' : '', c1, 'game')
      + cell('c-sh', '몸 만들기', '경기 감각 낮은 순', c2, 'squad') + cell('c-t3', '친선 TOP 3', '득점 · 도움 · 평점', c3) + cell('c-nf', '새 얼굴 적응', NF.length ? NF.length + '명' : '', c4, 'squad') + '</div></div>';
  }
  function depth(d) {
    css(); var K = null; try { K = Y.dkCheck(d); } catch (e) { }
    if (!K || !K.rows || !K.rows.length) return '';
    var R = K.rows.slice().sort(function (a, b) { return a.score - b.score; }).slice(0, 6), lab = { bad: '빈 자리', warn: '얇음', good: '충분' };
    return '<div class="card prs-dp"><h3>빈 자리 · 뎁스<small>개막 전 점검</small><a class="prs-a" data-go="nsp">여름 계획 →</a></h3><div class="prs-dpl">' + R.map(function (r) {
      return '<div class="' + r.lv + '"><span>' + esc(r.k) + '</span><b>' + esc((r.st || []).map(function (p) { return ln(p.name); }).join(' · ') || '주전 없음') + '</b><small>' + ((r.bk || []).length ? '백업 ' + r.bk.length : '백업 없음') + '</small><em>' + lab[r.lv] + '</em></div>';
    }).join('') + '</div>' + (R[0] && R[0].why && R[0].why.length ? '<p class="prs-foot">' + esc(R[0].k) + ': ' + esc(R[0].why.slice(0, 2).join(' · ')) + ' · 스쿼드 진단과 같은 판정</p>' : '') + '</div>';
  }
  function lastCard(d) {
    css(); var y = yearOf(d), cs = (d.careerSeasons || []).filter(function (s) { return yearOf({ season: s.season }) === y - 1 && same(s.club || d.club, d.club); })[0];
    if (!cs) return '';
    var OS = ourStory(d), sub = OS.back ? OS.back + '년 만의 ' + esc(d.division || '') : OS.first ? '기록상 첫 ' + esc(d.division || '') : '';
    return '<div class="card prs-last" data-go="records"><h3>지난 시즌 한 장<small>' + esc(cs.season) + ' ' + esc(cs.division || '') + '</small></h3><p><b class="prs-hot">' + esc(cs.position || '') + (cs.outcome ? ' · ' + esc(cs.outcome) : '') + '</b>' + (cs.trophies ? ' · 🏆 ' + esc(cs.trophies) : '') + '</p>'
      + (sub || OS.upRun ? '<p class="prs-sub">' + [sub, OS.upRun ? OS.upRun + '시즌 연속 승격' : ''].filter(Boolean).join(' · ') + '</p>' : '') + '<p class="prs-foot">시즌 베스트 11은 개막 후 첫 경기부터 채워져요</p></div>';
  }
  function diffOf(d, J, t, SM) { var p = mediaPos(d, J, t), n = (d.table || []).length || 20; if (Y.derbyName(d.club || '', t)) return ['더비', 'dby']; if (!p) return ['', '']; return p <= Math.ceil(n * 0.3) ? ['어려움', 'hard'] : p >= Math.ceil(n * 0.7) ? ['기회', 'ok'] : ['보통', 'mid']; }
  function card(d) {
    css(); var J = pv(d), SM = J ? sim(d, J) : null, me = SM && SM.mine, mp = mediaPos(d, J, d.club) || d.media, C = J ? chapters(d, J, SM) : null;
    var head = '<h3>' + esc(d.season || '') + ' 시즌 프리뷰<small>' + esc(d.division || '') + '</small><a class="prs-a" data-prs-go="1">프리뷰 전체 →</a></h3>';
    var us = '<div class="prs-us"><span><small>이사회 목표</small><b>' + esc(d.leagueObjective || '–') + '</b></span><span><small>언론 예상</small><b>' + (mp ? mp + '위' : '–') + '</b></span>'
      + (me ? '<span><small>야고비 예상</small><b>' + me.rng[0] + '~' + me.rng[1] + '위</b></span>' + (SM.nDown ? '<span><small>잔류 확률</small><b class="' + (me.down > 0.5 ? 'dn' : me.down > 0.25 ? 'wn' : 'up') + '">' + pc(1 - me.down) + '</b>' + bar(1 - me.down) + '</span>' : '') : '') + '</div>';
    var rows = '';
    if (SM) { var R = C.odds.R.slice(0, 3), D = SM.nDown ? C.odds.D.slice(0, 3) : []; rows = '<div class="prs-od"><div><small>우승 후보</small>' + R.map(function (r) { return '<span' + (r.mine ? ' class="me"' : '') + '><b>' + esc(cn(r.team)) + '</b>' + bar(r.champ / Math.max(0.01, R[0].champ), 'gold') + '<em>' + pc(r.champ) + '</em></span>'; }).join('') + '</div>' + (D.length ? '<div><small>강등 후보</small>' + D.map(function (r) { return '<span' + (r.mine ? ' class="me"' : '') + '><b>' + esc(cn(r.team)) + '</b>' + bar(r.down, 'bad') + '<em>' + pc(r.down) + '</em></span>'; }).join('') + '</div>' : '') + '</div>'; }
    else rows = '<p class="prs-note">' + (PV.gave ? 'FM에서 리그 예상을 아직 못 읽었어요. FM에서 리그 화면을 한 번 열어 두면 다시 읽어요.' : 'FM에서 작년 순위 · 언론 예상을 읽는 중이에요…') + '</p>';
    var L = leagueNext(d).slice(0, 6), fx = L.length ? '<div class="prs-fx"><small>개막 첫 ' + L.length + '경기</small>' + L.map(function (g) { var f = diffOf(d, J, g.opp, SM); return '<span><em>' + md(g.date) + '</em>' + (g.home ? 'vs ' : '@ ') + esc(cn(g.opp)) + (f[0] ? '<i class="' + f[1] + '">' + f[0] + '</i>' : ''); }).join('</span>') + '</span></div>' : '';
    var line = C && C.champ ? '<p class="prs-sub">👑 작년 우승 ' + esc(cn(C.champ.team)) + (C.champ.cs.run >= 2 ? ' · ' + (C.champ.cs.run + 1) + '연패 도전' : '') + (C.moves && C.moves.our.back ? ' · 우리는 ' + C.moves.our.back + '년 만의 ' + esc(d.division || '') : '') + '</p>' : '';
    return '<div class="card prs-pv">' + head + us + line + rows + fx + '<p class="prs-foot">0점 순위표는 개막 후 첫 경기부터 다시 떠요 · 확률은 FM 언론 예상만으로 계산</p></div>';
  }

  // ── ⑩ 기록실 › 시즌 전망: the whole preview (pre-season) / '시즌 전 예상 vs 지금' (in season) ──
  function scenHtml(s, live) {
    var st = { open: ['진행 중', 'op'], hit: ['맞음 ✓', 'hit'], miss: ['빗나감', 'miss'] };
    return '<div class="prs-sc">' + s.map(function (x) { var q = st[x.st] || st.open; return '<div class="' + (live ? q[1] : '') + '"><small>' + x.ic + ' ' + esc(x.tag) + (live ? '<i>' + q[0] + '</i>' : '') + '</small><b>' + esc(x.t) + '</b><em>' + esc(x.sub || '') + '</em></div>'; }).join('') + '</div>';
  }
  function page(d) {
    return Y.modPiece('capsule', 'render', [d, 'preview']) + previewPage(d);
  }
  function previewPage(d) {
    css(); var J = pv(d), pre = on(d), S0 = tick(d);
    if (!pre) {
      if (!S0) return '';
      var hit = S0.sc.filter(function (x) { return x.st === 'hit'; }).length, done = S0.sc.filter(function (x) { return x.st !== 'open'; }).length, me = finalRow(d, d.club);
      return '<details class="card prs-was"><summary><b>📖 시즌 전 예상 vs 지금</b><span>개막 전 언론 ' + (S0.mp || '–') + '위' + (S0.rng ? ' · 야고비 ' + S0.rng[0] + '~' + S0.rng[1] + '위' : '') + (me && me.pos ? ' → 지금 ' + me.pos + '위' : '') + ' · 경우의 수 ' + done + '/' + S0.sc.length + ' 판정 · ' + hit + '개 맞음</span></summary>' + scenHtml(S0.sc, true) + '</details>';
    }
    if (!J) return '<div class="card prs-page"><h3>📖 ' + esc(d.season || '') + ' 시즌 프리뷰</h3><p class="prs-note">' + (PV.gave ? 'FM에서 작년 순위 · 언론 예상을 아직 못 읽었어요. FM에서 리그 화면을 한 번 열고 기다리면 다시 읽어요.' : 'FM에서 작년 순위 · 언론 예상 · 역대 우승 기록을 읽는 중이에요… (경기 중이 아닐 때, 한 번만)') + '</p></div>';
    var SM = sim(d, J), C = chapters(d, J, SM), me = SM && SM.mine, mp = mediaPos(d, J, d.club), y = yearOf(d);
    var no = 0, ch = function (n, title, body, cls) { no++; return '<section class="prs-cp ' + (cls || '') + '"><h4><i>' + no + '</i>' + title + '</h4>' + body + '</section>'; };   // PC 226: numbered by the chapters actually shown (no 1 → 4 jump)
    var html = '<div class="card prs-page"><div class="prs-hd"><div><small>' + esc(d.season || '') + ' ' + esc(d.division || '') + ' · 시즌 프리뷰</small><h2>' + esc(C.head) + '</h2></div>'
      + '<div class="prs-mine"><b>' + esc(cn(d.club)) + '</b><span>' + (mp ? '언론 ' + mp + '위' : '') + (me ? ' · 야고비 ' + me.rng[0] + '~' + me.rng[1] + '위' + (SM.nDown ? ' · 잔류 ' + pc(1 - me.down) : '') : '') + '</span><em>' + (d.leagueObjective ? '목표 ' + esc(d.leagueObjective) : '') + '</em></div>'
      + '<button class="prs-png" data-prs-png="1" title="1280×720 그림으로 저장 (커뮤니티 글용)">🖼 한 장 저장</button></div>';
    html += aiStory(d, C);
    html += '<div class="prs-cols">';
    if (C.champ) html += ch(1, '작년 우승팀 이야기', '<p>' + esc(C.champ.t) + '</p><div class="prs-facts">' + C.champ.facts.map(function (f) { return '<span>' + esc(f) + '</span>'; }).join('') + '</div><div class="prs-top4">' + C.champ.top4.map(function (r) { return '<span><i>' + r.pos + '</i>' + crest(d, r.team) + esc(cn(r.team)) + '<b>' + r.pts + '</b></span>'; }).join('') + '</div>' + ladder(d, J, zoneCount(d, ZDOWN))
      + (C.champ.cs.mostN >= 3 ? '<p class="prs-foot">기록(' + C.champ.cs.span + '년~) 최다 우승 ' + esc(cn(C.champ.cs.most)) + ' ' + C.champ.cs.mostN + '회</p>' : ''));
    if (C.moves) { var mv = C.moves.mv, OS = C.moves.our; html += ch(2, '올라온 팀 · 내려간 팀', '<p>' + esc(C.moves.t) + '</p><div class="prs-mv"><div><small>▲ 올라옴</small>' + mv.inn.map(function (t) { var r = SM && SM.rows.filter(function (x) { return same(x.team, t); })[0]; return '<span' + (same(t, d.club) ? ' class="me"' : '') + '><b>' + esc(cn(t)) + '</b><em>' + (same(t, d.club) && OS.back ? OS.back + '년 만' : same(t, d.club) && OS.first ? '첫 무대' : '') + '</em><i>' + (r && SM.nDown ? '잔류 ' + pc(1 - r.down) : '') + '</i></span>'; }).join('') + '</div><div><small>▼ 내려감</small>' + mv.out.map(function (r) { return '<span><b>' + esc(cn(r.team)) + '</b><em>' + r.pos + '위 · ' + r.pts + '점</em></span>'; }).join('') + '</div></div>'); }
    if (C.derby) { var DB = C.derby.db, dl = function (L, cls, f) { return L.map(function (x) { return '<span class="' + cls + '">' + f(x) + '</span>'; }).join(''); }; html += ch(3, '생긴 더비 · 사라진 더비', '<p>' + esc(C.derby.t) + '</p><div class="prs-db">' + dl(DB.ours.born, 'born me', function (x) { return '✚ <b>' + esc(x.name) + '</b> vs ' + esc(cn(x.t)); }) + dl(DB.ours.gone, 'gone me', function (x) { return '✖ <b>' + esc(x.name) + '</b> vs ' + esc(cn(x.t)); }) + dl(DB.born, 'born', function (p) { return '✚ <b>' + esc(p.name) + '</b> ' + esc(cn(p.a)) + ' · ' + esc(cn(p.b)); }) + dl(DB.gone, 'gone', function (p) { return '✖ <b>' + esc(p.name) + '</b> ' + esc(cn(p.a)) + ' · ' + esc(cn(p.b)); }) + '</div>' + (DB.known ? '' : '<p class="prs-foot">작년 리그 표를 못 읽어서 우리 팀 더비만 봤어요</p>'), 'c-db'); }
    if (C.odds) { var bars = function (L, k, cls) { var mx = Math.max(0.01, L[0][k]); return L.map(function (r) { return '<span' + (r.mine ? ' class="me"' : '') + '><b>' + esc(cn(r.team)) + '</b>' + bar(r[k] / mx, cls) + '<em>' + pc(r[k]) + '</em></span>'; }).join(''); };
      html += ch(4, '우승 후보 · 강등 후보', '<p>' + esc(C.odds.t) + '</p><div class="prs-od"><div><small>우승</small>' + bars(C.odds.R.slice(0, 4), 'champ', 'gold') + '</div>' + (SM.nDown ? '<div><small>강등</small>' + bars(C.odds.D.slice(0, 4), 'down', 'bad') + '</div>' : '') + '</div><p class="prs-foot">FM 언론 예상만으로 계산한 개막 전 확률 · 첫 리그 경기부터는 시즌 전망 계산기가 이어 받아요</p>'); }
    html += '</div>';
    var WT = watch(d, J);
    if (WT.any) html += ch(5, '지켜볼 선수', (watchLine(WT) ? '<p>' + esc(watchLine(WT)) + '.</p>' : '') + watchHtml(d, WT), 'c-wt');
    var S1 = store(d) || { sc: makeScen(d, J, SM) };
    html += ch(6, '올 시즌 경우의 수', scenHtml(S1.sc, false) + '<p class="prs-foot">시즌 내내 맞음 · 빗나감을 표시하고, 결산(Ctrl+F6 · 결산만 모드)에 맞힌 개수가 나와요</p>', 'c-sc');
    html += '<details class="prs-cp c-us"><summary><h4><i>' + (++no) + '</i>우리 팀 프리뷰</h4><span>' + esc(C.us.t.split('. ')[0] || '') + '</span></summary><p>' + esc(C.us.t) + '</p>' + depth(d) + '</details>';
    html += '<p class="prs-foot">데이터: 작년 순위 · 언론 예상 · 역대 우승은 FM이 보여 주는 리그 화면에서 한 번 읽어요 (' + esc(J.at || '') + '). 이야기 문장은 시즌마다 한 번 만들어 고정돼요.</p></div>';
    return html;
  }

  // ── ⑪ 1280×720 picture (the headline, our line, chapters' first sentence, 8 경우의 수) ──
  function png(d) {
    var J = PV.j; if (!J) return; var SM = sim(d, J), C = chapters(d, J, SM), S1 = store(d) || { sc: makeScen(d, J, SM) };
    var cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; var g = cv.getContext('2d'), F = '"Pretendard","Malgun Gothic",sans-serif';
    g.fillStyle = '#121316'; g.fillRect(0, 0, 1280, 720); g.fillStyle = '#c8102e'; g.fillRect(48, 126, 1184, 3);
    var tx = function (t, x, y, sz, col, w, maxW) { g.font = (w || 400) + ' ' + sz + 'px ' + F; g.fillStyle = col; var s = String(t || ''); if (maxW) while (s.length > 4 && g.measureText(s).width > maxW) s = s.slice(0, -2) + '…'; g.fillText(s, x, y); };
    var wrap = function (t, x, y, sz, col, maxW, lines) { g.font = '400 ' + sz + 'px ' + F; g.fillStyle = col; var w = String(t || '').split(' '), line = '', n = 0; for (var i = 0; i < w.length && n < lines; i++) { var tst = line ? line + ' ' + w[i] : w[i]; if (g.measureText(tst).width > maxW && line) { g.fillText(line, x, y + n * (sz + 7)); n++; line = w[i]; } else line = tst; } if (n < lines && line) g.fillText(line, x, y + n * (sz + 7)); };
    tx((d.season || '') + ' ' + (d.division || '') + ' · 시즌 프리뷰', 48, 64, 18, '#f2b632', 700);
    tx(C.head, 48, 108, 36, '#f4f1ea', 800, 860);
    var me = SM && SM.mine; tx(cn(d.club), 940, 74, 20, '#f4f1ea', 700, 290); tx((J.media && mediaPos(d, J, d.club) ? '언론 ' + mediaPos(d, J, d.club) + '위' : '') + (me ? ' · 야고비 ' + me.rng[0] + '~' + me.rng[1] + '위' : ''), 940, 100, 15, '#b8b2a6', 400, 290);
    var box = [['작년 우승팀', C.champ && C.champ.t], ['올라온 팀 · 내려간 팀', C.moves && C.moves.t], ['더비', C.derby && C.derby.t], ['우승 · 강등 후보', C.odds && C.odds.t]].filter(function (b) { return b[1]; }).slice(0, 4);
    box.forEach(function (b, i) { var x = 48 + (i % 2) * 600, y = 168 + Math.floor(i / 2) * 150; tx(b[0], x, y, 17, '#f2b632', 700); wrap(b[1], x, y + 30, 15, '#e6e1d6', 560, 4); });
    tx('올 시즌 경우의 수', 48, 488, 17, '#f2b632', 700);
    S1.sc.slice(0, 8).forEach(function (s, i) { var x = 48 + (i % 4) * 298, y = 520 + Math.floor(i / 4) * 82; g.fillStyle = '#1d1f24'; g.fillRect(x, y, 284, 70); tx(s.tag, x + 12, y + 22, 12, '#9c968a', 400); tx(s.t, x + 12, y + 44, 15, '#f4f1ea', 700, 262); tx(s.sub, x + 12, y + 62, 11, '#9c968a', 400, 262); });
    tx('야고비 · FM 언론 예상 기반 개막 전 확률', 48, 706, 11, '#6f6a60', 400);
    try { cv.toBlob(function (b) { if (!b) return; var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'season-preview-' + (d.season || '').replace(/\//g, '-') + '.png'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }, 'image/png'); } catch (e) { Y.diag('prs.png', e); }
  }

  // ── ⑫ the once-a-season card (prs-pop-v1): the day FM's media prediction is readable = FM's own preview day ──
  var POP = { k: '' };
  function popKey(d) { return 'yagobi.prs.pop.' + (d.career || d.club || '') + '.' + (d.season || ''); }
  function popup(d) {
    if (!on(d) || !Y.summaryCard || (Y.matchOn && Y.matchOn())) return false;
    try { if (localStorage.getItem(popKey(d))) return false; } catch (e) { return false; }
    var J = pv(d); if (!J) return false;
    var n = (d.table || []).length, M = media(d, J); if (!n || M.length < n * 0.7) return false;   // FM's preview not out yet
    if (POP.k === popKey(d)) return false; POP.k = popKey(d);
    try { localStorage.setItem(popKey(d), today(d) || '1'); } catch (e) { }
    css(); var SM = sim(d, J), C = chapters(d, J, SM), me = SM && SM.mine, mp = mediaPos(d, J, d.club), S1 = tick(d) || { sc: makeScen(d, J, SM) };
    var li = [];
    if (C.champ) li.push('👑 작년 우승 ' + esc(cn(C.champ.team)) + (C.champ.cs.run >= 2 ? ' · ' + (C.champ.cs.run + 1) + '연패 도전' : C.champ.cs.gap ? ' · ' + C.champ.cs.gap + '년 만의 우승이었어요' : ''));
    if (C.moves && (C.moves.our.back || C.moves.our.first)) li.push('⬆ 우리는 ' + (C.moves.our.back ? C.moves.our.back + '년 만의 ' : '기록상 첫 ') + esc(d.division || ''));
    if (C.derby && C.derby.db.ours.born.length) li.push('⚔ ' + esc(C.derby.db.ours.born[0].name) + ' vs ' + esc(cn(C.derby.db.ours.born[0].t)) + ' 다시 열려요');
    var WT = watch(d, J), g0 = WT.lead.filter(function (x) { return x.k === '득점왕'; })[0];
    if (g0) li.push('⚽ 작년 득점왕 ' + esc(cn(g0.p.name)) + ' (' + esc(cn(g0.p.team || '')) + ', ' + esc(g0.p.text || String(g0.p.value)) + '골)');
    if (WT.sign[0]) li.push('✍ 리그 최고 영입 ' + esc(cn(WT.sign[0].name)) + ' → ' + esc(cn(WT.sign[0].team)) + ' ' + esc(WT.sign[0].fee || ''));
    li.push('🎯 올 시즌 경우의 수 ' + S1.sc.length + '개 · 시즌 내내 맞음/빗나감 판정');
    var html = '<div class="prs-pop"><small>' + esc(d.season || '') + ' ' + esc(d.division || '') + ' · 시즌 프리뷰</small><h3>' + esc(C.head) + '</h3>'
      + '<div class="prs-us">' + (mp ? '<span><small>언론 예상</small><b>' + mp + '위</b></span>' : '') + (me ? '<span><small>야고비 예상</small><b>' + me.rng[0] + '~' + me.rng[1] + '위</b></span>' + (SM.nDown ? '<span><small>잔류 확률</small><b class="' + (me.down > 0.5 ? 'dn' : me.down > 0.25 ? 'wn' : 'up') + '">' + pc(1 - me.down) + '</b></span>' : '') : '') + (d.leagueObjective ? '<span><small>이사회 목표</small><b>' + esc(d.leagueObjective) + '</b></span>' : '') + '</div>'
      + '<ul>' + li.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>';
    Y.summaryCard({ html: html, cls: 'prs-popc', go: '프리뷰 보기', onGo: function () { Y.go('predict'); } });
    return true;
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target, b; if (!t || !t.closest) return; var d = Y.state && Y.state.data; if (!d) return;
    if ((b = t.closest('[data-prs-off]'))) { try { localStorage.setItem(offKey(d), '1'); } catch (e) { } Y.rerender(); return; }
    if ((b = t.closest('[data-prs-go]'))) { ev.preventDefault(); Y.go('predict'); return; }
    if ((b = t.closest('[data-prs-png]'))) { png(d); return; }
  });

  function css() {
    if (document.getElementById('prs-css')) return;
    var c = document.createElement('style'); c.id = 'prs-css';
    c.textContent = ''
      + '.prs-band small,.prs-pv small,.prs-dp small,.prs-last small,.prs-page small,.prs-was small{font-size:11px}'
      + '.prs-band{padding:12px 14px}.prs-strip{display:flex;flex-wrap:wrap;align-items:center;gap:6px 18px;padding:8px 12px;margin:-2px 0 10px;border:1px solid rgba(242,182,50,.35);border-radius:10px;background:rgba(242,182,50,.07);font-size:13px;color:var(--muted)}'
      + '.prs-strip b{color:var(--ink)}.prs-strip .prs-mode{color:var(--warn,#f2b632)}.prs-hot{color:var(--warn,#f2b632)!important}.prs-rd{display:inline-flex;align-items:center;gap:6px}.prs-rd .prs-bar{width:70px}'
      + '.prs-off{margin-left:auto;font-size:12px;color:var(--muted);background:none;border:1px solid var(--hair,rgba(255,255,255,.12));border-radius:7px;padding:3px 9px;cursor:pointer}.prs-off:hover{color:var(--ink)}'
      + '.prs-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.prs-g .prs-goal{grid-column:1/-1}.prs-goal>*{margin:0}'
      + '@media (max-width:1500px){.prs-g{grid-template-columns:repeat(2,minmax(0,1fr))}}'
      + '.prs-c{border:1px solid var(--hair,rgba(255,255,255,.1));border-radius:10px;padding:10px 12px;min-width:0;cursor:default}.prs-c[data-go]{cursor:pointer}'
      + '.prs-ch{display:flex;align-items:baseline;gap:8px;margin-bottom:8px}.prs-ch b{font-size:14px;color:var(--ink)}.prs-ch small{font-size:12px;color:var(--muted)}.prs-tag{margin-left:auto;font-style:normal;font-size:11px;color:var(--warn,#f2b632);border:1px solid rgba(242,182,50,.4);border-radius:5px;padding:0 5px}'
      + '.prs-big{display:flex;align-items:baseline;gap:2px;margin-bottom:6px}.prs-big b{font-size:28px;line-height:1;color:var(--ink)}.prs-big s{text-decoration:none;font-size:12px;color:var(--muted);margin-right:7px}.prs-big em{font-style:normal;font-size:12px;color:var(--muted);margin-left:4px}'
      + '.prs-kv{display:flex;gap:14px;margin-bottom:6px}.prs-kv span{display:flex;flex-direction:column;font-size:11px;color:var(--muted)}.prs-kv b{font-size:16px;color:var(--ink)}'
      + '.prs-forms{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}.prs-forms span{font-size:12px;color:var(--muted);border:1px solid var(--hair,rgba(255,255,255,.1));border-radius:6px;padding:2px 7px}.prs-forms span.best{border-color:rgba(74,222,128,.5)}.prs-forms b{color:var(--ink)}.prs-forms small{margin-left:4px;font-size:11px}'
      + '.prs-list{display:flex;flex-direction:column;gap:2px}.prs-list span{display:flex;gap:8px;font-size:12.5px;color:var(--ink)}.prs-list em{font-style:normal;color:var(--muted);width:34px}.prs-list b{margin-left:auto}.prs-list .rW b{color:var(--ok,#4ade80)}.prs-list .rL b{color:var(--bad,#f87171)}.prs-list .nx{background:color-mix(in srgb,var(--warn,#f2b632) 12%,transparent)}.prs-list .nx b{color:var(--warn,#f2b632)}'
      + '.prs-note{font-size:12.5px;color:var(--muted);margin:4px 0}.prs-foot{font-size:11.5px;color:var(--faint,var(--muted));margin:7px 0 0}.prs-tip{font-size:12.5px;color:var(--ink);margin:7px 0 0}.prs-tip small{color:var(--muted);font-size:11px}.prs-sub{font-size:13px;color:var(--muted);margin:4px 0}'
      + '.prs-bar{display:inline-block;height:6px;border-radius:3px;background:rgba(127,127,127,.18);overflow:hidden;vertical-align:middle}.prs-bar u{display:block;height:100%;background:var(--ok,#4ade80)}.prs-bar.warn u{background:var(--warn,#f2b632)}.prs-bar.bad u{background:var(--bad,#f87171)}.prs-bar.gold u{background:var(--warn,#f2b632)}'
      + '.prs-sh>div{display:grid;grid-template-columns:minmax(0,1fr) 36px 1fr 36px;align-items:center;gap:6px;font-size:12.5px;padding:2px 0}.prs-sh b{color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.prs-sh small{color:var(--muted);font-size:11px}.prs-sh .prs-bar{width:100%}.prs-sh em{font-style:normal;text-align:right;color:var(--ink)}'
      + '.prs-t3s{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.prs-t3{border:1px solid var(--hair,rgba(255,255,255,.08));border-radius:8px;padding:6px 8px;min-width:0}.prs-t3 small{display:block;font-size:11px;color:var(--muted)}.prs-t3 b{display:block;font-size:14px;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.prs-t3 em{font-style:normal;font-size:20px;font-weight:800;color:var(--warn,#f2b632)}.prs-t3 em.no{color:var(--muted)}.prs-t3 i{display:block;font-style:normal;font-size:11px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
      + '.prs-nf>div{display:flex;align-items:baseline;gap:8px;font-size:12.5px;padding:3px 0;border-bottom:1px solid var(--hair,rgba(255,255,255,.06))}.prs-nf b{color:var(--ink)}.prs-nf small{color:var(--muted);font-size:11px}.prs-nf em{margin-left:auto;font-style:normal;color:var(--ink)}.prs-nf s{text-decoration:none;color:var(--warn,#f2b632)}'
      + '.prs-a{margin-left:auto;font-size:12px;font-weight:600;color:var(--warn,#f2b632);cursor:pointer}.prs-dp h3,.prs-pv h3,.prs-last h3{display:flex;align-items:baseline;gap:8px}'
      + '.prs-dpl>div{display:grid;grid-template-columns:44px minmax(0,1fr) auto 52px;gap:8px;font-size:12.5px;padding:4px 0;border-bottom:1px solid var(--hair,rgba(255,255,255,.06))}.prs-dpl span{color:var(--muted)}.prs-dpl b{color:var(--ink);font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.prs-dpl small{color:var(--muted);font-size:11px}.prs-dpl em{font-style:normal;text-align:right}.prs-dpl .bad em{color:var(--bad,#f87171)}.prs-dpl .warn em{color:var(--warn,#f2b632)}.prs-dpl .good em{color:var(--ok,#4ade80)}'
      + '.prs-us{display:flex;flex-wrap:wrap;gap:6px 22px;margin:2px 0 6px}.prs-us span{display:flex;flex-direction:column;font-size:11px;color:var(--muted)}.prs-us b{font-size:18px;color:var(--ink)}.prs-us b.up{color:var(--ok,#4ade80)}.prs-us b.wn{color:var(--warn,#f2b632)}.prs-us b.dn{color:var(--bad,#f87171)}.prs-us .prs-bar{width:90px;margin-top:3px}'
      + '.prs-od{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 18px;margin:6px 0}.prs-od small{display:block;font-size:11px;color:var(--muted);margin-bottom:2px}.prs-od span{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(40px,1fr) 40px;align-items:center;gap:6px;font-size:12.5px;padding:2px 0}.prs-od b{color:var(--ink);font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.prs-od .prs-bar{width:100%}.prs-od em{font-style:normal;text-align:right;color:var(--ink)}.prs-od .me b{color:var(--warn,#f2b632);font-weight:700;white-space:normal;overflow:visible}'
      + '.prs-fx{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 18px;margin-top:6px}.prs-fx>small{grid-column:1/-1;font-size:11px;color:var(--muted)}.prs-fx span{display:flex;gap:6px;font-size:12.5px;color:var(--ink)}.prs-fx em{font-style:normal;color:var(--muted);width:34px}.prs-fx i{margin-left:auto;font-style:normal;font-size:11px;border-radius:5px;padding:0 6px}.prs-fx i.hard{color:var(--bad,#f87171);border:1px solid rgba(248,113,113,.45)}.prs-fx i.mid{color:var(--muted);border:1px solid var(--hair,rgba(255,255,255,.15))}.prs-fx i.ok{color:var(--ok,#4ade80);border:1px solid rgba(74,222,128,.45)}.prs-fx i.dby{color:var(--warn,#f2b632);border:1px solid rgba(242,182,50,.5)}'
      + '.prs-page{padding:16px 18px}.prs-hd{display:flex;align-items:flex-start;gap:16px;padding-bottom:10px;margin-bottom:12px;border-bottom:2px solid var(--acc,#c8102e)}.prs-hd small{font-size:12px;font-weight:700;color:var(--warn,#f2b632)}.prs-hd h2{margin:2px 0 0;font-size:24px;color:var(--ink)}'
      + '.prs-mine{margin-left:auto;display:flex;flex-direction:column;border:1px solid rgba(200,16,46,.6);border-radius:10px;padding:7px 12px;font-size:12.5px;color:var(--muted);min-width:220px}.prs-mine b{color:var(--ink);font-size:14px}.prs-png{font-size:12px;color:var(--muted);background:none;border:1px solid var(--hair,rgba(255,255,255,.15));border-radius:7px;padding:4px 9px;cursor:pointer;white-space:nowrap}'
      + '.prs-cols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}@media (min-width:2400px){.prs-cols{grid-template-columns:repeat(4,minmax(0,1fr))}}'
      + '.prs-cp{border:1px solid var(--hair,rgba(255,255,255,.1));border-radius:10px;padding:10px 12px;min-width:0}.prs-cp h4{display:flex;align-items:center;gap:8px;margin:0 0 6px;font-size:15px;color:var(--ink)}.prs-cp h4 i{font-style:normal;font-size:12px;background:var(--acc,#c8102e);color:#fff;border-radius:5px;padding:0 6px}.prs-cp p{font-size:13px;line-height:1.55;color:var(--ink);margin:0 0 6px;max-width:72ch}'
      + '.prs-facts{display:flex;flex-wrap:wrap;gap:5px}.prs-facts span{font-size:11.5px;color:var(--muted);border:1px solid var(--hair,rgba(255,255,255,.1));border-radius:6px;padding:1px 7px}'
      + '.prs-top4{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 12px;margin-top:6px}.prs-top4 span{display:flex;gap:6px;font-size:12.5px;color:var(--ink)}.prs-top4 i{font-style:normal;color:var(--muted);width:14px}.prs-top4 b{margin-left:auto}'
      + '.prs-mv{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 14px}.prs-mv small{display:block;font-size:11px;color:var(--muted)}.prs-mv span{display:flex;gap:6px;font-size:12.5px;padding:2px 0;color:var(--ink)}.prs-mv span.me b{color:var(--warn,#f2b632)}.prs-mv em{font-style:normal;color:var(--muted)}.prs-mv i{margin-left:auto;font-style:normal;color:var(--muted)}'
      + '.prs-db{display:flex;flex-direction:column;gap:3px}.prs-db span{font-size:12.5px;color:var(--muted)}.prs-db b{color:var(--ink)}.prs-db .born b{color:var(--ok,#4ade80)}.prs-db .gone b{color:var(--bad,#f87171)}.prs-db .me{font-weight:600}'
      + '.prs-page>.c-sc,.prs-page>.c-us{margin-top:12px}.prs-sc{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}@media (max-width:1400px){.prs-sc{grid-template-columns:repeat(2,minmax(0,1fr))}}'
      + '.prs-sc>div{border:1px solid var(--hair,rgba(255,255,255,.1));border-radius:9px;padding:8px 10px;min-width:0}.prs-sc small{display:flex;font-size:11px;color:var(--muted)}.prs-sc small i{margin-left:auto;font-style:normal}.prs-sc b{display:block;font-size:14px;color:var(--ink);margin:2px 0}.prs-sc em{font-style:normal;font-size:12px;color:var(--muted)}'
      + '.prs-sc .hit{border-color:rgba(74,222,128,.5)}.prs-sc .hit small i{color:var(--ok,#4ade80)}.prs-sc .miss{opacity:.7}.prs-sc .miss small i{color:var(--bad,#f87171)}.prs-sc .op small i{color:var(--warn,#f2b632)}'
      + '.c-us summary{display:flex;align-items:center;gap:10px;cursor:pointer;list-style:none}.c-us summary h4{margin:0}.c-us summary span{font-size:12.5px;color:var(--muted)}.c-us .prs-dp{margin-top:8px}'
      + '.prs-lg{width:16px;height:16px;object-fit:contain;flex:none;vertical-align:-3px;margin-right:4px}.prs-top4 .prs-lg{margin-right:0}'
      + '.prs-lad{margin-top:8px}.prs-lad small{display:block;font-size:11px;color:var(--muted)}.prs-lad svg{display:block;width:100%;max-width:560px;height:auto}.prs-ladk{display:flex;gap:12px;max-width:560px;font-size:11.5px;color:var(--muted);margin-top:2px}.prs-ladk span:last-child{margin-left:auto}.prs-ladk .b{color:var(--bad,#f87171)}.prs-ladk .w{color:var(--warn,#f2b632)}'
      + '.prs-page>.c-wt{margin-top:12px}.prs-ld{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px;margin:4px 0 8px}.prs-ld>div{border:1px solid var(--hair,rgba(255,255,255,.1));border-radius:9px;padding:8px 10px;min-width:0}.prs-ld>div>small{font-size:11px;color:var(--warn,#f2b632);font-weight:700}'
      + '.prs-ldp{display:flex;align-items:center;gap:9px;margin-top:4px}.prs-fc{width:40px;height:40px;border-radius:50%;object-fit:cover;flex:none;background:rgba(127,127,127,.15)}span.prs-fc{display:inline-flex;align-items:center;justify-content:center;font-size:11px}.prs-ldp>span{display:flex;flex-direction:column;min-width:0}.prs-ldp b{font-size:14px;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.prs-ldp i{font-style:normal;font-size:11.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.prs-ldp em{margin-left:auto;font-style:normal;font-size:24px;font-weight:800;color:var(--ink)}.prs-ldp em s{text-decoration:none;font-size:11px;font-weight:400;color:var(--muted);margin-left:2px}'
      + '.prs-cp p.prs-ldn{font-size:12px;color:var(--warn,#f2b632);margin:5px 0 0}.prs-cp p.prs-ldr{font-size:11.5px;color:var(--muted);margin:3px 0 0}'
      + '.prs-wl{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:6px 18px;align-items:start}.prs-wl2{margin-top:10px}.prs-wl>div>small,.prs-spd>small{display:block;font-size:11px;color:var(--muted);margin-bottom:3px}.prs-wl span{display:flex;align-items:center;gap:7px;font-size:12.5px;padding:3px 0;border-bottom:1px solid var(--hair,rgba(255,255,255,.06));min-width:0}.prs-wl .prs-fc{width:24px;height:24px}.prs-wl b{color:var(--ink);font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.prs-wl i{font-style:normal;font-size:11.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.prs-wl em{margin-left:auto;font-style:normal;color:var(--ink);white-space:nowrap}.prs-wl span.me b{color:var(--warn,#f2b632)}.prs-wl em.prs-gr{font-size:11.5px;font-weight:700;border:1px solid var(--hair,rgba(255,255,255,.15));border-radius:5px;padding:0 6px}.prs-wl em.grS,.prs-wl em.grA{color:var(--ok,#4ade80);border-color:rgba(74,222,128,.45)}'
      + '.prs-spd span{display:grid;grid-template-columns:20px minmax(0,1.2fr) minmax(50px,1fr) 58px;border-bottom:0!important;align-items:center;gap:6px;font-size:12.5px;padding:2px 0}.prs-spd b{color:var(--ink);font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.prs-spd .prs-bar{width:100%}.prs-spd em{font-style:normal;text-align:right;color:var(--ink)}.prs-spd .me b{color:var(--warn,#f2b632);font-weight:700}'
      + '.prs-pop .prs-us small{font-size:11px!important}.prs-pop{min-width:min(520px,80vw);max-width:620px}.prs-pop>small{font-size:12px;font-weight:700;color:var(--warn,#f2b632)}.prs-pop h3{margin:4px 0 10px;font-size:21px;color:var(--ink)}.prs-pop ul{margin:8px 0 0;padding:0;list-style:none}.prs-pop li{font-size:13.5px;color:var(--ink);padding:3px 0}'
      + '.prs-was summary{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;cursor:pointer}.prs-was summary span{font-size:12.5px;color:var(--muted)}.prs-was .prs-sc{margin-top:10px}.prs-aiw,.prs-ai{margin-bottom:12px}';
    document.head.appendChild(c);
  }

  Y.mods.prs = { book: book, on: on, popup: popup, homeOn: homeOn, band: band, depth: depth, last: lastCard, card: card, page: page, tick: function (d) { pv(d); return tick(d); },
    _: { money: money, watch: watch, ladder: ladder, sim: sim, chapters: chapters, derbies: derbies, makeScen: makeScen, score: score, frSum: frSum, ready: ready, ourStory: ourStory, champStory: champStory, PV: PV, png: png } };
})();
