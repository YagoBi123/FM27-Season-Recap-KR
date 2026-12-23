/* 🧠 기억 (cohist-v1, jacob 12-11 '위에 정보랑 비서 말도 더 늘려' · '몇시즌해도 새롭게'): career memory for the top strip cards and the 비서.
   Facts come only from what 야고비 already keeps: the career match log (recordMatches: every match of this career, every season and club),
   the 레전드관 season rows (lgAll), careerSeasons, today's squad numbers. Worked out once a match (cached by match id), nothing read in play.
   Memory 'yagobi.cohmem.<career>': { n: matches seen, ids: {matchId: n}, f: {factKey: n}, w: {wordingKey: n} } — a fact is not used again
   within GAP matches (about one season), and each kind's wordings go oldest-first over the whole career. Loaded by the match assistant and by the optional season comparison. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.coHist) return;
  var GAP = 38, H = null, C = { id: '', F: null, used: {}, kinds: {} };
  function h() { if (!H && window.YG_COH) H = window.YG_COH(); return H; }
  var nk = function (x) { return String(x || '').toLowerCase().replace(/[^a-z0-9가-힣]/g, ''); };
  function E(s) { return h().esc(String(s == null ? '' : s)); }
  function ln(n) { return h().lastName(n) || n; }
  // ── memory across matches ──
  function memLoad(d) { var k = h().careerKey(d, 'cohmem'), M = h().loadJson(k, null); if (!M || typeof M !== 'object') M = {}; M.n = +M.n || 0; M.ids = M.ids || {}; M.f = M.f || {}; M.w = M.w || {}; return { k: k, M: M }; }
  function memSave(o) { var M = o.M, ids = Object.keys(M.ids); if (ids.length > 60) ids.sort(function (a, b) { return M.ids[a] - M.ids[b]; }).slice(0, ids.length - 60).forEach(function (x) { delete M.ids[x]; });
    [M.f, M.w].forEach(function (T) { Object.keys(T).forEach(function (x) { if (M.n - T[x] > GAP * 4) delete T[x]; }); }); h().saveJson(o.k, M); }
  function memNo(o, mid) { if (o.M.ids[mid] == null) { o.M.n++; o.M.ids[mid] = o.M.n; memSave(o); } return o.M.ids[mid]; }
  function freshF(o, key, n) { var v = o.M.f[key]; return v == null || n - v >= GAP; }   // v === n: already used this match (another window)
  function pickW(o, kind, arr, n) { var best = 0, ba = -1; arr.forEach(function (t, i) { var v = o.M.w[kind + '#' + i], a = v == null ? 1e9 : n - v; if (a > ba) { ba = a; best = i; } }); o.M.w[kind + '#' + best] = n; return arr[best]; }
  function josa(w, a, b) { var c = String(w || '').replace(/[^가-힣0-9a-zA-Z]+$/, '').slice(-1), code = c.charCodeAt(0); if (code >= 0xac00 && code <= 0xd7a3) return w + ((code - 0xac00) % 28 ? a : b); if (/[0-9]/.test(c)) return w + ('013678'.indexOf(c) >= 0 ? a : b); return w + a + '(' + b + ')'; }
  function resKo(r) { return r === 'W' ? '승' : r === 'D' ? '무' : '패'; }
  function yrs(a, b) { var x = Date.parse(String(a).slice(0, 10)), y = Date.parse(String(b).slice(0, 10)); return isNaN(x) || isNaN(y) ? 0 : Math.floor((y - x) / (365.25 * 864e5)); }
  function seaKey(s) { var q = /(\d{4})/.exec(String(s || '')); return q ? +q[1] : 0; }
  function pts(A) {
    return A.reduce(function (t, g) { return t + (g.res === 'W' ? 3 : g.res === 'D' ? 1 : 0); }, 0);
  }
  // A single league filter for the assistant, the home row and the recap. Never substitute a cup or a skipped year.
  function leagueHistory(d, log) {
    var sea = d.season, year = seaKey(sea), cur = [], seas = Object.create(null);
    (log || []).forEach(function (g) {
      if (!g || !g.season || !g.date || g.club !== d.club || !/^[WDL]$/.test(g.res) || g.lg === false || g.league === false) return;
      if (/친선|friendl|컵|cup|trophy|트로피|챔피언스|유로파|컨퍼런스 리그|플레이오프|play[ -]?off|shield|실드|champions league|europa league|conference league/i.test(g.comp || '')) return;
      if (g.season === sea) cur.push(g);
      else if (seaKey(g.season) < year) (seas[g.season] = seas[g.season] || []).push(g);
    });
    return { cur: cur, seas: seas };
  }
  function lastYear(d, history) {
    var year = seaKey(d.season), cur = history.cur, seas = history.seas, n = cur.length;
    var prev = Object.keys(seas).filter(function (s) { return seaKey(s) === year - 1; })[0];
    if (!prev || n < 3 || seas[prev].length < n) return null;
    function total(a) {
      function sum(k) { return a.every(function (g) { return g[k] != null && isFinite(+g[k]); }) ?
        a.reduce(function (v, g) { return v + (+g[k]); }, 0) : null; }
      var end = a[n - 1];
      return { points: pts(a), gf: sum('gf'), ga: sum('ga'), pos: +(end.pos || end.position) || null, comp: end.comp };
    }
    return { n: n, prev: prev, before: total(seas[prev].slice(0, n)), now: total(cur) };
  }
  function compare(d, log) {
    return lastYear(d, leagueHistory(d, (log || []).filter(Boolean).sort(function (a,b) {
      return String(a.date).localeCompare(String(b.date));
    })));
  }
  // ── the facts of today (once a match) ──
  function build(d, m, mh) {
    var F = [], today = String(m.date || d.gameDate || '').slice(0, 10), opp = h().cleanName(mh ? m.away : m.home), oK = nk(opp), club = d.club || '', sea = d.season || '';
    var L = []; try { L = h().recordMatches(d) || []; } catch (e) { L = []; }
    L = L.filter(function (g) { return g && g.res && g.date && String(g.date).slice(0, 10) < today && !h().isFriendlyComp(g.comp); }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    var mine = (mh ? m.hMen : m.aMen) || [], sq = d.squad || [];
    var add = function (key, kind, pr, strip, say) { F.push({ key: key, kind: kind, pr: pr, strip: strip, say: say }); };
    // 1 this opponent over the whole career
    var G = L.filter(function (g) { return nk(g.opp) === oK; });
    if (G.length >= 3) {
      var w = G.filter(function (g) { return g.res === 'W'; }).length, dr = G.filter(function (g) { return g.res === 'D'; }).length, lo = G.length - w - dr, gf = 0, ga = 0, big = null;
      G.forEach(function (g) { gf += +g.gf || 0; ga += +g.ga || 0; var df = (+g.gf || 0) - (+g.ga || 0); if (g.res === 'W' && (!big || df > big.df)) big = { df: df, g: g }; });
      var bigT = big && big.df >= 2 ? big.g.gf + '-' + big.g.ga + ' (' + big.g.season + ')' : '';
      add('h2h:' + oK, 'h2h', 60, [{ tag: '전적', ic: '📚', t: E(opp) + ' 상대 커리어', l1: '<em>' + w + '승 ' + dr + '무 ' + lo + '패</em> · ' + gf + '득점 ' + ga + '실점', l2: bigT ? '최다 점수 차 승리 ' + E(bigT) : (G.length + 1) + '번째 만남' }, { tag: '전적', ic: '📚', t: (G.length + 1) + '번째 ' + E(opp) + '전', l1: '승률 <em>' + Math.round(w / G.length * 100) + '%</em> · ' + w + '승 ' + dr + '무 ' + lo + '패', l2: '골 득실 ' + (gf - ga >= 0 ? '+' : '') + (gf - ga) }, { tag: '전적', ic: '📚', t: E(opp) + ' 상대', l1: '통산 <em>' + gf + '골</em> 넣고 ' + ga + '골 내줌', l2: G.length + '경기 · 감독 커리어 전체' }],
        [josa(E(opp), '과는', '와는') + ' 벌써 ' + (G.length + 1) + '번째 만남이에요. 지금까지 ' + w + '승 ' + dr + '무 ' + lo + '패예요.',
         '기록 찾아봤어요. 감독님 커리어에서 ' + E(opp) + ' 상대 ' + w + '승 ' + dr + '무 ' + lo + '패, ' + gf + '골 넣고 ' + ga + '골 내줬어요.',
         E(opp) + ' 상대 통산 전적은 ' + w + '승 ' + dr + '무 ' + lo + '패예요.' + (bigT ? ' 제일 크게 이긴 건 ' + E(bigT) + '였어요.' : '')]);
    }
    if (G.length >= 2) {
      var lw = G.filter(function (g) { return g.res === 'W'; }).pop();
      if (!lw) add('nowin:' + oK, 'nowin', 75, { tag: '전적', ic: '🧱', t: E(opp) + ' 상대', l1: '<em>' + G.length + '경기 무승</em>', l2: '오늘이 첫 승 도전' },
        [E(opp) + ' 상대로는 아직 한 번도 못 이겼어요. ' + G.length + '경기째예요. 오늘 첫 승 해요.', '이 팀한테 ' + G.length + '번 만나서 한 번도 못 이겼어요. 오늘은 끊어야죠.', E(opp) + '전 첫 승, 오늘 노려 봐요. 지금까지 ' + G.length + '경기 무승이에요.']);
      else { var ya = yrs(lw.date, today); if (ya >= 2) add('lastwin:' + oK, 'lastwin', 70, { tag: '전적', ic: '⏳', t: E(opp) + ' 상대 마지막 승리', l1: '<em>' + ya + '년 전</em> · ' + lw.gf + '-' + lw.ga, l2: E(lw.season || '') },
        [E(opp) + ' 상대 마지막 승리가 ' + ya + '년 전이에요. ' + lw.gf + '-' + lw.ga + '였죠.', ya + '년 만의 ' + E(opp) + '전 승리, 오늘 해 봐요.', E(opp) + '한테 이긴 지 벌써 ' + ya + '년이 지났어요.']); }
    }
    // 2 N년 전 오늘
    var md = today.slice(5), ago = L.filter(function (g) { return String(g.date).slice(5, 10) === md && String(g.date).slice(0, 4) !== today.slice(0, 4); }).pop();
    if (ago) { var ay = +today.slice(0, 4) - +String(ago.date).slice(0, 4); add('ago:' + ago.date, 'ago', String(ago.opp || '') === String(opp || '') ? 65 : 40,   /* today-first-v1: a memory about another club waits behind lines about today's opponent */ { tag: '오늘의 기억', ic: '📅', t: ay + '년 전 오늘', l1: E(ago.opp) + '전 <em>' + ago.gf + '-' + ago.ga + ' ' + resKo(ago.res) + '</em>', l2: E((ago.club && ago.club !== club ? ago.club + ' · ' : '') + (ago.season || '')) },
      [ay + '년 전 오늘 기억나요? ' + E(ago.opp) + '전 ' + ago.gf + '-' + ago.ga + (ago.res === 'W' ? ' 승리였어요.' : ago.res === 'D' ? ' 무승부였어요.' : '로 졌어요.'), '오늘 날짜에 ' + ay + '년 전엔 ' + E(ago.opp) + '전이 있었어요. ' + ago.gf + '-' + ago.ga + '.', '딱 ' + ay + '년 전 오늘, ' + josa(E(ago.opp), '을', '를') + ' 상대로 ' + ago.gf + '-' + ago.ga + '. 시간 빠르네요.']); }
    // 3 작년 이맘때 (league games of this club)
    var history = leagueHistory(d, L), cur = history.cur, seas = history.seas, ly = lastYear(d, history);
    if (ly && ly.before.gf != null && ly.now.gf != null) {
      var prevS = ly.prev, p0 = ly.before.points, p1 = ly.now.points, n0 = ly.n, f0 = ly.before.gf, f1 = ly.now.gf;
      add('lastyr:' + sea + ':' + n0, 'lastyr', 55, [{ tag: '작년 이맘때', ic: '🔁', t: '리그 ' + n0 + '경기 기준', l1: '승점 ' + p0 + ' → <em>' + p1 + '</em>', l2: '득점 ' + f0 + ' → ' + f1 + ' · ' + E(prevS) }, { tag: '작년 이맘때', ic: '🔁', t: E(prevS) + ' 같은 시점', l1: '<em>' + (p1 >= p0 ? '+' : '') + (p1 - p0) + '</em> 승점 차이', l2: n0 + '경기 · 승점 ' + p0 + ' → ' + p1 }, { tag: '시즌 비교', ic: '🔁', t: '지난 시즌 ' + n0 + '경기째', l1: '득점 ' + f0 + ' → <em>' + f1 + '</em>', l2: '승점 ' + p0 + ' → ' + p1 }],
        ['작년 이맘때(' + n0 + '경기)는 승점 ' + p0 + '이었어요. 올해는 ' + p1 + '. ' + (p1 > p0 ? '확실히 좋아졌어요.' : p1 < p0 ? '조금 더 힘내야 해요.' : '똑같은 페이스예요.'), '지난 시즌 같은 ' + n0 + '경기에서 승점 ' + p0 + ', 지금은 ' + p1 + '이에요.', n0 + '경기 기준으로 작년보다 승점이 ' + (p1 >= p0 ? (p1 - p0) + '점 많아요.' : (p0 - p1) + '점 적어요.')]); }
    // 4 감독 · 클럽 이정표
    var nAll = L.length + 1, wAll = L.filter(function (g) { return g.res === 'W'; }).length, nClub = L.filter(function (g) { return g.club === club; }).length + 1;
    if (nAll >= 50 && nAll % 50 === 0) add('mgr:' + nAll, 'mgr', 80, { tag: '감독 이정표', ic: '🧢', t: '감독 커리어', l1: '<em>통산 ' + nAll + '번째 경기</em>', l2: '지금까지 ' + wAll + '승' }, ['오늘이 감독님 통산 ' + nAll + '번째 경기예요! 지금까지 ' + wAll + '승.', '감독님, 오늘 경기로 통산 ' + nAll + '경기예요. 축하드려요!', '통산 ' + nAll + '번째 경기예요. ' + wAll + '승 쌓았어요.']);
    var wNext = Math.ceil((wAll + 1) / 25) * 25; if (wAll >= 20 && wNext - wAll === 1) add('mgrw:' + wNext, 'mgrw', 82, { tag: '감독 이정표', ic: '🏅', t: '오늘 이기면', l1: '<em>통산 ' + wNext + '승</em>', l2: nAll + '번째 경기' }, ['오늘 이기면 감독님 통산 ' + wNext + '승이에요!', '통산 ' + wNext + '승까지 딱 1승 남았어요.', wNext + '승 고지가 바로 앞이에요. 오늘 찍어요!']);
    if (nClub >= 50 && nClub % 50 === 0 && nClub !== nAll) add('club:' + nClub, 'club', 78, { tag: '감독 이정표', ic: '🏟', t: E(club), l1: '<em>' + nClub + '번째 경기</em>', l2: '이 클럽 지휘' }, [E(club) + ' 지휘 ' + nClub + '번째 경기예요.', '이 클럽에서만 벌써 ' + nClub + '경기째예요.', '오늘이 ' + E(club) + '에서 ' + nClub + '번째 경기예요.']);
    // 5 시즌을 넘는 홈 · 원정 무패
    var home = !!mh, run = 0; for (var i = L.length - 1; i >= 0; i--) { var g = L[i]; if (g.club !== club || !!g.home !== home) continue; if (g.res === 'L') break; run++; }
    if (run >= 6) add('run:' + (home ? 'h' : 'a') + ':' + run, 'run', 58, [{ tag: '기록', ic: home ? '🏠' : '🚌', t: home ? '홈 무패' : '원정 무패', l1: '<em>' + run + '경기</em> 무패 중', l2: '시즌 상관없이 이어진 기록' }, { tag: '기록', ic: home ? '🏠' : '🚌', t: (home ? '홈' : '원정') + '에서 안 지는 중', l1: '<em>' + (run + 1) + '경기째</em> 도전', l2: '마지막 ' + (home ? '홈' : '원정') + ' 패배 뒤 ' + run + '경기' }], [(home ? '홈' : '원정') + '에서 ' + run + '경기째 안 졌어요. 오늘도 이어 가요.', (home ? '홈' : '원정') + ' 무패가 ' + run + '경기째예요.', run + '경기 연속 ' + (home ? '홈' : '원정') + ' 무패, 오늘 지켜요.']);
    // 6 구단 최고 시즌 페이스 · 승격 첫 시즌
    if (cur.length >= 8) { var best = null; Object.keys(seas).forEach(function (s) { var A = seas[s]; if (A.length >= 20) { var pp = pts(A) / A.length; if (!best || pp > best.pp) best = { s: s, pp: pp }; } }); var pc = pts(cur) / cur.length;
      if (best && Math.abs(pc - best.pp) <= 0.25) add('pace:' + sea + ':' + cur.length, 'pace', 50, [{ tag: '시즌 페이스', ic: '📈', t: '최고 시즌(' + E(best.s) + ')과 비교', l1: '경기당 <em>' + pc.toFixed(2) + '</em> : ' + best.pp.toFixed(2), l2: pc >= best.pp ? '최고 시즌보다 빨라요' : '최고 시즌에 살짝 못 미쳐요' }, { tag: '시즌 페이스', ic: '📈', t: '구단 기록 도전', l1: pc >= best.pp ? '<em>최고 시즌보다 빠름</em>' : '최고 시즌까지 <em>' + (best.pp - pc).toFixed(2) + '</em>', l2: '경기당 승점 · ' + E(best.s) + ' 기준' }], ['지금 경기당 승점 ' + pc.toFixed(2) + '점이에요. 우리 최고 시즌(' + E(best.s) + ')이 ' + best.pp.toFixed(2) + '점이었어요.', pc >= best.pp ? '이대로면 우리 클럽 최고 시즌보다 빨라요!' : '최고 시즌 페이스에 거의 다 왔어요. 조금만 더!', E(best.s) + ' 시즌 페이스와 거의 같아요. 그때 기억나죠?']); }
    var CS = (d.careerSeasons || []).filter(function (s) { return s && s.club === club; }).sort(function (a, b) { return seaKey(b.season) - seaKey(a.season); });
    if (CS[0] && CS[0].tone === 'up' && CS[0].season !== sea && cur.length < 12) add('promo:' + sea + ':' + cur.length, 'promo', 45, { tag: '시즌', ic: '⬆', t: '승격 첫 시즌', l1: '리그 <em>' + (cur.length + 1) + '번째</em> 경기', l2: '지난 시즌 ' + (CS[0].pos ? CS[0].pos + '위로 ' : '') + '승격' }, ['승격하고 ' + (cur.length + 1) + '번째 리그 경기예요. 이 리그에 익숙해지는 중이에요.', '새 리그 ' + (cur.length + 1) + '번째 경기예요. 한 단계 위 상대들, 해 볼 만해요.', '작년에 올라왔죠. 이 리그에서 ' + (cur.length + 1) + '번째 경기예요.']);
    // 7 players: club totals, apps milestones, best season, goals against today's opponent
    var lg = []; try { lg = h().lgAll(d) || []; } catch (e) { lg = []; }
    var byN = {}; lg.forEach(function (p) { byN[nk(p.n)] = p; });
    var tot = function (p, sqp) { var G0 = 0, A0 = 0, best0 = 0; (p ? p.seasons || [] : []).forEach(function (s) { if (s === sea) return; var v = p.rows[s] || []; G0 += +v[1] || 0; A0 += +v[0] || 0; best0 = Math.max(best0, +v[1] || 0); }); return { g: G0 + (+(sqp && sqp.goals) || 0), a: A0 + (+(sqp && sqp.apps) || 0), best: best0, cg: +(sqp && sqp.goals) || 0 }; };
    var ALL = lg.map(function (p) { var s0 = sq.filter(function (q) { return nk(q.name) === nk(p.n); })[0]; return { n: p.n, t: tot(p, s0) }; });
    var perf = {}; try { (h().perfAll(d).games || []).forEach(function (gm) { if (gm && nk(gm.opp) === oK) (gm.ps || []).forEach(function (x) { if (x && x.g > 0) perf[nk(x.n)] = (perf[nk(x.n)] || 0) + x.g; }); }); } catch (e) { }
    var MS = [10, 25, 50, 75, 100, 125, 150, 200, 250, 300], AP = [50, 100, 150, 200, 250, 300, 350, 400, 500];
    mine.filter(function (p) { return p && p.name && !p.red && !(p.off != null && !isNaN(p.off)); }).forEach(function (p) {
      var k = nk(p.name), s0 = sq.filter(function (q) { return nk(q.name) === k; })[0], T = tot(byN[k], s0), nm = E(ln(p.name)), keeper = s0 && s0.keeper;
      if (T.g >= 10 && !keeper) { var rk = 1 + ALL.filter(function (x) { return x.t.g > T.g; }).length, nx = MS.filter(function (v) { return v > T.g; })[0], left = nx ? nx - T.g : 99;
        add('pclub:' + k + ':' + T.g, 'pclub', left <= 2 ? 72 : rk <= 3 ? 52 : 35, [{ tag: '선수', ic: '⚽', t: nm + ' · 클럽 통산', l1: '<em>' + T.g + '골</em> · 역대 ' + rk + '위', l2: left <= 3 ? nx + '골까지 ' + left + '골' : '야고비 기록 기준' }, { tag: '클럽 득점 순위', ic: '⚽', t: '역대 ' + rk + '위', l1: '<em>' + nm + '</em> ' + T.g + '골', l2: left <= 3 ? nx + '호골까지 ' + left : '우리 팀에서 넣은 골' }],
          [nm + ', 우리 팀 통산 ' + T.g + '골이에요. 클럽 역대 ' + rk + '위.' + (left <= 3 ? ' ' + nx + '골까지 ' + left + '골!' : ''), (left <= 2 ? nm + ' 클럽 ' + nx + '호골까지 ' + left + '골 남았어요. 오늘 보고 싶어요!' : nm + ' 선수는 우리 팀에서만 ' + T.g + '골 넣었어요.'), '클럽 통산 득점 ' + rk + '위 ' + nm + ', 지금까지 ' + T.g + '골이에요.']); }
      if (AP.indexOf(T.a + 1) >= 0 && T.a >= 49) add('papps:' + k + ':' + (T.a + 1), 'papps', 76, { tag: '선수', ic: '🎽', t: nm, l1: '클럽 <em>' + (T.a + 1) + '번째</em> 경기', l2: '야고비 기록 기준' }, ['오늘이 ' + nm + '의 우리 팀 ' + (T.a + 1) + '번째 경기예요.', nm + ', 오늘로 클럽 ' + (T.a + 1) + '경기예요. 대단해요.', (T.a + 1) + '번째 경기를 뛰는 ' + nm + ', 박수 한번 쳐 줘요.']);
      if (T.best >= 5 && T.cg >= T.best - 2 && !keeper) add('pbest:' + k + ':' + sea + ':' + T.cg, 'pbest', T.cg >= T.best ? 74 : 62, [{ tag: '선수', ic: '🎯', t: nm + ' · 시즌 ' + T.cg + '골', l1: T.cg >= T.best ? '<em>개인 시즌 최다 타이</em>' : '개인 최다 <em>' + T.best + '골</em>까지 ' + (T.best - T.cg), l2: '우리 팀에서 뛴 시즌 기준' }, { tag: '기록 도전', ic: '🎯', t: nm, l1: '시즌 <em>' + T.cg + '골</em> / 최고 ' + T.best + '골', l2: T.cg >= T.best ? '한 골이면 개인 신기록' : '신기록까지 ' + (T.best - T.cg + 1) + '골' }],
        [T.cg >= T.best ? nm + ', 한 골만 더 넣으면 우리 팀에서 개인 시즌 최다 골이에요.' : nm + ', 개인 시즌 최다 ' + T.best + '골까지 ' + (T.best - T.cg) + '골 남았어요.', nm + ' 이번 시즌 ' + T.cg + '골. 최고 기록 ' + T.best + '골이 보여요.', '이번 시즌 ' + nm + ' 감이 좋아요. 벌써 ' + T.cg + '골이에요.']);
      var pv = perf[k] || 0; if (pv >= 2 && !keeper) add('pvs:' + k + ':' + oK + ':' + pv, 'pvs', 57, { tag: '선수', ic: '🎯', t: nm + ' · ' + E(opp) + ' 상대', l1: '커리어 <em>' + pv + '골</em>', l2: '오늘도 골 노려요' }, [nm + ' 선수는 ' + E(opp) + ' 상대로 통산 ' + pv + '골 넣었어요. 오늘도 기대돼요.', E(opp) + '만 만나면 ' + nm + ' 선수가 잘해요. 벌써 ' + pv + '골.', nm + ', ' + E(opp) + ' 킬러예요. 통산 ' + pv + '골.']);
    });
    F.sort(function (a, b) { return b.pr - a.pr; });
    return F;
  }
  function factsOf(d, m, mh) { var id = h().mcId(m); if (C.id !== id) { C.id = id; C.used = {}; C.kinds = {}; try { C.F = build(d, m, mh); } catch (e) { C.F = []; try { h().diag('cohist', e); } catch (er) { } } } return C.F || []; }
  // next fact for a place: not used this match (strip and 비서 share), not used within GAP matches of this career
  // a kind rests a few matches too (the 상대 커리어 card every match would feel the same); rare events (milestones, 오늘의 기억) never wait
  var KCD = { h2h: 4, pvs: 5, pclub: 5, lastyr: 12, run: 8, pace: 12, pbest: 6, promo: 8 };
  // md = 's' (strip) or 'c' (비서): the kind's rest is kept per place, a fact is used once in either place
  function next(d, m, mh, md) {
    if (!h()) return null; var F = factsOf(d, m, mh); if (!F.length) return null; var o = memLoad(d), n = memNo(o, h().mcId(m)); o.M.k = o.M.k || {};
    var f = F.filter(function (x) { var kv = o.M.k[md + x.kind]; return !C.used[x.key] && !C.kinds[md + x.kind] && freshF(o, x.key, n) && (kv == null || (kv !== n && n - kv >= (KCD[x.kind] || 0))); })[0]; if (!f) return null;
    C.used[f.key] = 1; C.kinds[md + f.kind] = 1; o.M.f[f.key] = n; o.M.k[md + f.kind] = n; return { f: f, o: o, n: n };
  }
  Y.coHist = {
    lastYear: compare,
    // a card for the top strip / note window (pnote shape: tag · t · g · l1 · l2)
    strip: function (d, m, mh, icon) { var r = next(d, m, mh, 's'); if (!r) return null; var s = Array.isArray(r.f.strip) ? pickW(r.o, r.f.kind + ':s', r.f.strip, r.n) : r.f.strip; memSave(r.o); return { tag: s.tag, t: s.t, g: icon ? icon(s.ic) : '', l1: s.l1, l2: s.l2 || '', _mem: r.f.key }; },
    // one 비서 line (plain text; the caller adds the voice)
    say: function (d, m, mh) { var r = next(d, m, mh, 'c'); if (!r) return null; var t = pickW(r.o, r.f.kind, r.f.say, r.n); memSave(r.o); return { key: r.f.key, kind: r.f.kind, text: String(t).replace(/<[^>]+>/g, '') }; },
    _facts: function (d, m, mh) { C.id = ''; return factsOf(d, m, mh); }, _reset: function () { C.id = ''; }
  };
})();
