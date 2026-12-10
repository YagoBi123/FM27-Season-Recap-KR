/* Yagobi v5.17 — 📰 the pre-match newspaper (out the day before a match) and the post-match column alert.
   Everything here is built from what the game shows: the table, our squad, the fixtures, past meetings
   from our own match archive. Pundits, fans and editors are invented; no real people or media brands. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;

  // ── Editions: the paper changes its name, colours and tone with the match ──
  var EDITIONS = {
    regular: { name: '야고비 스포츠', tag: '경기 전날판', cls: 'ed-regular', tone: 'calm' },
    opening: { name: '야고비 스포츠', tag: '개막 특집호', cls: 'ed-opening', tone: 'hope' },
    finalday: { name: '야고비 스포츠', tag: '최종전 특집호', cls: 'ed-finalday', tone: 'drama' },
    derby: { name: '더비 데일리', tag: '더비 특별판', cls: 'ed-derby', tone: 'taunt' },
    cupfinal: { name: '골든 에디션', tag: '결승 특별판', cls: 'ed-final', tone: 'glory' },
    semi: { name: '야고비 스포츠', tag: '준결승 특별판', cls: 'ed-final', tone: 'glory' },
    euro: { name: '유럽의 밤', tag: '대륙 대회 특별판', cls: 'ed-euro', tone: 'grand' },
    title: { name: '챔피언 타임스', tag: '우승 결정판', cls: 'ed-title', tone: 'glory' },
    playoff: { name: '야고비 스포츠', tag: '승격 결전판', cls: 'ed-playoff', tone: 'drama' },
    survival: { name: '서바이벌 리포트', tag: '잔류 생존호', cls: 'ed-survival', tone: 'grim' },
    crisis: { name: '야고비 스포츠', tag: '긴급 위기호', cls: 'ed-crisis', tone: 'grim' },
    party: { name: '야고비 스포츠', tag: '축제호', cls: 'ed-party', tone: 'party' }
  };
  function nextGame(d) { return (d && d.next || [])[0] || null; }
  function gid(g) { return g ? g.date + '|' + g.opp : ''; }
  function daysTo(d, g) { var x = Date.parse(d.gameDate), y = Date.parse(g && g.date); return isNaN(x) || isNaN(y) ? null : Math.round((y - x) / 864e5); }
  function rows(d) { return d.table || []; }
  function meRow(d) { return rows(d).filter(function (r) { return r.mine; })[0] || null; }
  // opp-row-v2 (PC 6.0.0 베네치아 · 토리노: '상대 분석' empty although the league table was there): the fixture's name and the table's
  // name are not always written the same (FC, accents, spaces) → exact, then cleaned, then one name inside the other
  function oppRow(d, g) { var R = rows(d), o = g && g.opp; if (!o) return null; var x = R.filter(function (r) { return r.team === o; })[0]; if (x) return x;
    var cn = function (t) { return (Y.cleanName ? Y.cleanName(t) : String(t || '')).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/\b(fc|cf|ac|afc|sc|ssc|calcio|club)\b/g, '').replace(/[^0-9a-z가-힣]/g, ''); }, k = cn(o);
    if (!k) return null; x = R.filter(function (r) { return cn(r.team) === k; })[0]; if (x) return x;
    if (k.length < 3) return null; var L = R.filter(function (r) { var t = cn(r.team); return t.length >= 3 && (t.indexOf(k) >= 0 || k.indexOf(t) >= 0); }); return L.length === 1 ? L[0] : null; }
  function rivalOf(d) { var r = d.extras && d.extras.rival; return r && r.team ? r : null; }
  function isDerby(d, g) { var r = rivalOf(d); return !!(r && g && (r.team === g.opp || Y.cleanName(r.team) === Y.cleanName(g.opp))); }
  function lastRes(d, n) { return (d.recent || []).slice(0, n).map(function (m) { return m.res; }); }
  function editionOf(d, g) {
    if (!g) return 'regular';
    var comp = String(g.comp || '') + ' ' + String(g.round || g.stage || ''), s = d.status || {}, me = meRow(d), tier = Y.compTier(g.comp || '');
    if (/준결승/.test(comp)) return 'semi';
    if (/결승/.test(comp)) return 'cupfinal';
    if (/플레이오프/.test(comp)) return 'playoff';
    if (isDerby(d, g)) return 'derby';
    if (tier === 'cont') return 'euro';
    if (g.league && me) {
      var rem = +s.remaining, n = rows(d).length, pts = +me.points || 0;
      var first = rows(d)[0], gap = first ? (+first.points || 0) - pts : 99;
      if (rem > 0 && rem <= 4 && me.pos <= 2 && gap <= rem * 3) return 'title';
      var drop = rows(d).filter(function (r) { return r.zone === 'relegation'; })[0];
      if (drop && rem > 0 && rem <= 12 && (me.zone === 'relegation' || pts - (+drop.points || 0) <= 4)) return 'survival';
      if (rem === 1) return 'finalday';
      if (!(+s.played)) return 'opening';
    }
    var lr = lastRes(d, 3);
    if (lr.length === 3 && lr.every(function (r) { return r === 'L'; })) return 'crisis';
    if ((+((d.status || {}).winRun) || 0) >= 3) return 'party';
    return 'regular';
  }

  // ── Small helpers ──
  function seeded(seed) { var x = Y.seedOf(seed) || 7; return function () { x = (x * 9301 + 49297) % 233280; return x / 233280; }; }
  function pickR(rnd, arr) { return arr[Math.floor(rnd() * arr.length) % arr.length]; }
  function shortName(n) { n = Y.cleanName(n || ''); var p = n.split(' '); return p.length > 1 ? p[p.length - 1] : n; }
  function formChips(f) { return '<span class="np-form">' + String(f || '').slice(-5).split('').map(function (c) { return '<i class="' + (c === 'W' ? 'w' : c === 'L' ? 'l' : 'd') + '">' + (c === 'W' ? '승' : c === 'L' ? '패' : '무') + '</i>'; }).join('') + '</span>'; }
  function careerApps(d, p) {
    try {
      var S = Y.loadJson(Y.careerKey(d, 'legend.' + (d.club || '')), null); if (!S || !S.p) return null;
      var e = S.p[p.id != null ? 'i' + p.id : 'n' + Y.cleanName(p.name)]; if (!e || !e.s) return null;
      var a = 0, g = 0; Object.keys(e.s).forEach(function (k) { if (k !== d.season) { a += +e.s[k][0] || 0; g += +e.s[k][1] || 0; } });
      return { apps: a + (+p.apps || 0), goals: g + (+p.goals || 0) };
    } catch (e) { return null; }
  }
  function lastMeetingRec(d, g) {
    var L = (Y.mcStore(d).list || []).filter(function (r) { return r && (r.home === g.opp || r.away === g.opp); });
    L.sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
    return L[0] || null;
  }

  // ── What the paper says ──
  function build(d, g0) {
    var g = g0 || nextGame(d); if (!g) return null;   // rb-v1: the card's own game when given
    var ed = editionOf(d, g), E = EDITIONS[ed], rnd = seeded(gid(g) + ed), me = meRow(d), op = oppRow(d, g), s = d.status || {};
    var odds = null; try { odds = Y.matchOdds(Y.strengths(d), Y.myTeamName(d), g.opp, g.home); } catch (e) { odds = null; }
    var squad = (d.squad || []).filter(function (p) { return p && p.name; });
    var hurt = (d.injuries || []).map(function (x) { return x.player; });
    var fit = squad.filter(function (p) { return !p.injured && hurt.indexOf(p.name) < 0; });
    var star = fit.slice().sort(function (a, b) { return ((+b.goals || 0) * 2 + (+b.assists || 0) + (+b.rating || 0)) - ((+a.goals || 0) * 2 + (+a.assists || 0) + (+a.rating || 0)); })[0] || null;
    var inForm = fit.filter(function (p) { return +p.rating > 0 && +p.apps >= 2; }).sort(function (a, b) { return b.rating - a.rating; }).slice(0, 3);
    var rec = lastMeetingRec(d, g), oppMen = [];
    if (rec) { var mh = rec.mineHome != null ? rec.mineHome : rec.home === d.club; oppMen = ((mh ? rec.aMen : rec.hMen) || []).filter(function (m) { return m && m.name; }).slice().sort(function (a, b) { return (+b.rating || 0) - (+a.rating || 0); }).slice(0, 3); }
    var oppStar = oppMen[0] || null;
    var opp = g.opp, us = d.club || '우리 팀', where = g.home ? '홈' : '원정';
    var winP = odds ? Math.round(odds.win * 100) : null;
    // headline by tone
    var H = {
      calm: [us + ', ' + opp + ' 상대로 ' + (winP != null && winP >= 50 ? '승점 3점 사냥' : '시험대'), '“' + shortName(star && star.name) + '이 열쇠” ' + opp + '전 D-1'],
      hope: ['새 시즌의 막이 오른다', us + ', 첫 단추는 ' + opp],
      drama: ['마지막 90분, 모든 것이 걸렸다', us + ' 운명의 날'],
      taunt: [opp + '? 이번엔 우리 차례다', '도시의 주인을 가리는 밤'],
      glory: ['트로피까지 단 한 경기', us + ', 역사의 문 앞에 서다'],
      grand: ['유럽의 밤이 밝는다', us + ', 대륙 무대에서 ' + opp + '와 격돌'],
      grim: [ed === 'crisis' ? '더는 물러설 곳이 없다' : '생존을 건 한 판', us + ', 벼랑 끝 ' + opp + '전'],
      party: [((+s.winRun) || 3) + '연승, 멈출 생각이 없다', us + ' 질주의 다음 희생양은 ' + opp]
    };
    var headline = pickR(rnd, H[E.tone] || H.calm);
    try { var PLv = Y.mods.plot && Y.mods.plot.voice ? Y.mods.plot.voice(d, g) : null; if (PLv && PLv.paper && E.tone !== 'glory' && E.tone !== 'drama') headline = PLv.paper; } catch (e) { }   // plot-v1: 오늘의 줄거리 1번이 1면 헤드라인
    var sub = (me ? me.pos + '위 ' + us : us) + ' vs ' + (op ? op.pos + '위 ' + opp : opp) + ' · ' + where + ' · ' + Y.md(g.date) + (g.comp ? ' · ' + g.comp : '');
    var lead = (function () {
      var bits = [];
      if (me && op) { var gap = (+me.points || 0) - (+op.points || 0); bits.push('두 팀의 승점 차는 ' + Math.abs(gap) + '점' + (gap > 0 ? ', 우리가 앞서 있다.' : gap < 0 ? ', 상대가 앞서 있다.' : ', 똑같다.')); }
      if (winP != null) bits.push('야고비 계산으로 승리 확률은 ' + winP + '%.');
      if (ed === 'derby' && rivalOf(d)) { var R = rivalOf(d); bits.push('라이벌전 통산 ' + R.won + '승 ' + R.drawn + '무 ' + R.lost + '패.'); }
      if (hurt.length) bits.push('부상 ' + hurt.length + '명이 빠진다.');
      return bits.join(' ');
    })();
    // milestones on the line (career apps for this club, season goals)
    var miles = [];
    squad.forEach(function (p) {
      var c = careerApps(d, p);
      if (c) [50, 100, 150, 200, 250, 300].forEach(function (m) { if (c.apps === m - 1) miles.push({ p: p, t: '구단 통산 ' + m + '번째 경기' }); });
      if (c) [10, 25, 50, 75, 100].forEach(function (m) { if (c.goals === m - 1 && !p.keeper) miles.push({ p: p, t: '구단 통산 ' + m + '호 골까지 1골' }); });
      [5, 10, 15, 20, 25, 30].forEach(function (m) { if ((+p.goals || 0) === m - 1) miles.push({ p: p, t: '시즌 ' + m + '호 골까지 1골' }); });
    });
    miles = miles.slice(0, 4);
    // the predicted XI: the game's current line-up, without the injured
    var xi = (d.lineup || []).filter(function (x) { return x && x.name; }).slice(0, 11).map(function (x) { return { name: x.name, id: x.id, pos: x.pos, raw: x.raw, line: x.line, index: x.index, out: hurt.indexOf(x.name) >= 0 }; });
    // opponent read: numbers they show in the table and in our last meeting
    var oppInfo = null;
    if (op || rec) {
      var pl = op ? Math.max(1, +op.played || 0) : 1, weak = [], strong = [];
      if (op && +op.played > 0) {   // opp-zero-v1 (블랙번 8/13 ㊿: 0경기 웨스트 브롬 = '수비가 단단해요 · 경기당 실점 0.0' and '골이 잘 안 나와요 · 0.0'): no games, no per-game read
        var gfp = (+op.gf || 0) / pl, gap2 = (+op.ga || 0) / pl;
        if (gap2 >= 1.5) weak.push('수비가 흔들려요 · 경기당 실점 ' + gap2.toFixed(1));
        if (gfp <= 1) weak.push('골이 잘 안 나와요 · 경기당 득점 ' + gfp.toFixed(1));
        if (gfp >= 2) strong.push('공격력이 강해요 · 경기당 득점 ' + gfp.toFixed(1));
        if (gap2 <= 0.8) strong.push('수비가 단단해요 · 경기당 실점 ' + gap2.toFixed(1));
        var lf = String(op.form || '').slice(-3); if (/LL/.test(lf)) weak.push('최근 흐름이 나빠요 (' + lf.replace(/W/g, '승').replace(/L/g, '패').replace(/D/g, '무') + ')');
        if (/WWW/.test(String(op.form || '').slice(-3))) strong.push('최근 3연승 중');
        // opp-rank-v1 (블랙번 3/9: 6위 울브스도 강점·약점이 둘 다 '뚜렷하지 않아요'): where they stand in the league's attack and defence
        // tables, so a side near the middle of the fixed lines still shows what it is best and worst at
        try {
          var T = (d.table || []).filter(function (r) { return r && +r.played > 0; }), n = T.length;
          if (n >= 8 && +op.played >= 4) {
            var rk = function (f, asc) { var v = f(op); return 1 + T.filter(function (r) { return asc ? f(r) < v : f(r) > v; }).length; };
            var fG = function (r) { return (+r.gf || 0) / Math.max(1, +r.played); }, fA = function (r) { return (+r.ga || 0) / Math.max(1, +r.played); };
            var aR = rk(fG, false), dR = rk(fA, true), avgG = T.reduce(function (t, r) { return t + fG(r); }, 0) / n;
            if (gfp < 2 && aR <= Math.max(4, Math.round(n / 5))) strong.push('리그 득점 ' + aR + '위 · 경기당 ' + gfp.toFixed(1) + '골 (평균 ' + avgG.toFixed(1) + ')');
            if (gap2 > 0.8 && dR <= Math.max(4, Math.round(n / 5))) strong.push('리그 최소 실점 ' + dR + '위 · 경기당 ' + gap2.toFixed(1));
            if (gap2 < 1.5 && dR > n - Math.max(4, Math.round(n / 5))) weak.push('실점 많은 쪽 ' + (n + 1 - dR) + '번째 · 경기당 ' + gap2.toFixed(1));
            if (gfp > 1 && aR > n - Math.max(4, Math.round(n / 5))) weak.push('득점 적은 쪽 ' + (n + 1 - aR) + '번째 · 경기당 ' + gfp.toFixed(1));
            if (!strong.length || !weak.length) { var gB = aR <= dR; if (!strong.length) strong.push((gB ? '공격이 더 나아요 · 리그 득점 ' + aR + '위' : '수비가 더 나아요 · 리그 최소 실점 ' + dR + '위')); if (!weak.length) weak.push((gB ? '수비가 상대적 약점 · 최소 실점 ' + dR + '위' : '공격이 상대적 약점 · 리그 득점 ' + aR + '위')); }
          }
        } catch (eR) { }
      }
      if (rec) {
        var mh2 = rec.mineHome != null ? rec.mineHome : rec.home === d.club, S2 = (mh2 ? rec.aStats : rec.hStats) || {};
        if (+S2.TotalPossession >= 55) strong.push('지난 맞대결 점유율 ' + S2.TotalPossession + '%');
        if (+S2.TotalPossession && +S2.TotalPossession <= 42) weak.push('지난 맞대결 점유율 ' + S2.TotalPossession + '% · 공을 내줘요');
      }
      // opp-more-v1 (season-end list A5: '강점 · 뚜렷하지 않아요' early in a season or for a cup side from another league): what they did
      // against us before — the last meeting's xG, shots and corners (set pieces), then every meeting in the record — and an early-season line
      if (!strong.length) {
        try {
          if (rec) { var S3 = (mh2 ? rec.aStats : rec.hStats) || {}, xg3 = +S3.ExpectedGoals, sh3 = +S3.Shots || +S3.TotalShots || 0, co3 = +S3.Corners || 0;
            if (xg3 >= 1.2) strong.push('지난 맞대결 xG ' + xg3.toFixed(2) + ' · 기회를 꽤 만들었어요');
            if (co3 >= 5) strong.push('세트피스 주의 · 지난 맞대결 코너킥 ' + co3 + '개');
            if (sh3 >= 12 && strong.length < 2) strong.push('지난 맞대결 슈팅 ' + sh3 + '개'); }
          if (strong.length < 2 && g && g.opp && Y.recordMatches) { var H3 = (Y.recordMatches(d) || []).filter(function (m) { return m && m.opp === g.opp && m.ga != null && !/친선|friendly/i.test(m.comp || ''); });
            var ga3 = H3.reduce(function (t, m) { return t + (+m.ga || 0); }, 0); if (H3.length >= 2 && ga3 / H3.length >= 1.4) strong.push('우리 상대로 경기당 ' + (ga3 / H3.length).toFixed(1) + '골 (' + H3.length + '경기)'); }
          if (!strong.length && op && +op.played > 0 && +op.played < 4) strong.push('시즌 초반 ' + op.played + '경기 · 경기당 ' + gfp.toFixed(1) + '골 (아직 표본이 적어요)');
          if (!strong.length && !op) strong.push('다른 리그 팀이라 순위표 기록이 없어요 · 주의할 선수를 보세요');
          if (!strong.length && op && !(+op.played > 0)) strong.push('아직 리그 경기가 없어요 · 주의할 선수를 보세요');   // opp-zero-v1
        } catch (eM) { }
      }
      oppInfo = { row: op, strong: strong.slice(0, 3), weak: weak.slice(0, 3), men: oppMen, rec: rec };
    }
    // table around both teams
    var around = [];
    if (me) { var all = rows(d), ids = {}; [me, op].forEach(function (r) { if (!r) return; for (var k = r.pos - 2; k <= r.pos; k++) if (all[k]) ids[k] = 1; }); around = Object.keys(ids).map(Number).sort(function (a, b) { return a - b; }).map(function (k) { return all[k]; }).slice(0, 7); }
    // pundits (the season game keeps their calls and the score table)
    var pst = null; try { pst = Y.pundGameTick(d); } catch (e) { pst = null; }
    var calls = pst && pst.open && pst.open[gid(g)] || [];
    var guest = guestOf(d, g, ed);
    var takes = calls.map(function (c) {
      var p = Y.PUNDITS[c.who] || {}, w = c.gf > c.ga, l = c.gf < c.ga;
      var lines = [
        [w ? '수비 라인이 버티면 이긴다. 근데 버틸까?' : '난 늘 말했다. 이 팀 수비는 아직 멀었다.', '세트피스 하나가 승부를 가른다.'],
        ['숫자는 거짓말을 안 한다. 중원 싸움에서 갈린다.', (op ? op.pos + '위' : '상대') + '의 압박 강도를 보면 답이 나온다.'],
        [w ? '공격진이 오늘 터진다. 확신한다.' : '공격수들이 해 줘야 한다.', shortName(star && star.name) + ' 발끝을 봐라.'],
        ['오늘 썸네일은 이미 정했다 ㅋㅋ', w ? '역대급 경기 각' : '이 스코어 맞히면 구독 이벤트 간다'],
        ['비기면 다들 행복하잖아요?', '골키퍼들이 주인공이 되는 밤']
      ][c.who] || ['좋은 경기를 기대한다.'];
      return { who: c.who, name: p.name, icon: p.icon, role: p.role, gf: c.gf, ga: c.ga, res: w ? 'w' : l ? 'l' : 'd', line: pickR(rnd, lines) };
    });
    if (guest && calls.length) {
      var gx = odds ? odds.xg : 1.3, ga2 = odds ? odds.xga : 1.2;
      var gc = guest.bias === 'home' ? [Math.round(gx + 0.6), Math.round(ga2)] : guest.bias === 'tight' ? [Math.round(Math.min(gx, 1.4)), Math.round(Math.min(ga2, 1.2))] : [Math.round(gx + 0.3), Math.round(ga2 + 0.3)];
      takes.push({ who: 'g', name: guest.name, icon: guest.icon, role: guest.role, gf: Math.max(0, gc[0]), ga: Math.max(0, gc[1]), res: gc[0] > gc[1] ? 'w' : gc[0] < gc[1] ? 'l' : 'd', line: guest.line, guest: true });
    }
    var board = pst ? [0, 1, 2, 3, 4].map(function (i) { return { i: i, pts: pst.table[i] || 0, ex: pst.exact[i] || 0 }; }).sort(function (a, b) { return b.pts - a.pts || b.ex - a.ex; }) : [];
    // fans
    var fans = fanVoices(d, g, ed, rnd, star, winP);
    // short items: the game's own news lines and the transfer window
    var briefs = (d.news || []).slice(0, 3).map(function (n) { return { k: n.kicker || '단신', t: n.title || '', x: n.text || '' }; });
    var crowd = g.home && d.crowd && d.crowd.average ? '예상 관중 약 ' + Math.round(d.crowd.average / 1000) + '천 명' : (g.home ? '홈 경기' : '원정 · 원정석 매진 예상');
    return { g: g, ed: ed, E: E, headline: headline, sub: sub, lead: lead, star: star, oppStar: oppStar, inForm: inForm, hurt: d.injuries || [], miles: miles, xi: xi, formation: (Y.formLabel ? Y.formLabel(d.formation, d.lineup) : d.formation) || '',
      odds: odds, winP: winP, oppInfo: oppInfo, around: around, me: me, op: op, takes: takes, board: board, fans: fans, briefs: briefs, crowd: crowd, rival: ed === 'derby' ? rivalOf(d) : null, meetings: g.meetings || [] };
  }
  // A guest in the studio for the big nights (invented people).
  function guestOf(d, g, ed) {
    if (ed === 'derby') return { name: '빌리 오스본', icon: '🏟️', role: '구단 레전드 · 더비 게스트', bias: 'home', line: '더비는 폼이 아니라 심장으로 하는 거다. 우리가 이긴다.' };
    if (ed === 'euro') return { name: '안토니오 레갈리', icon: '🌍', role: '유럽 대회 전문 해설', bias: 'tight', line: '유럽에선 실수 하나가 탈락이다. 한 골 싸움.' };
    if (ed === 'cupfinal' || ed === 'semi' || Y.compTier(g.comp || '') === 'cup') return { name: '로니 피치', icon: '🏆', role: '컵 대회 전문가', bias: 'open', line: '컵은 이변의 무대. 먼저 넣는 팀이 웃는다.' };
    if (ed === 'survival' || ed === 'crisis') return { name: '그레이엄 스톤', icon: '🧱', role: '잔류 전문 전직 감독', bias: 'tight', line: '예쁘게 이길 필요 없다. 승점이면 된다.' };
    if (ed === 'title') return { name: '마커스 레인', icon: '👑', role: '우승 경험 7회 전 주장', bias: 'home', line: '우승은 마지막 몇 경기에서 멘탈로 결정된다.' };
    return null;
  }
  function fanVoices(d, g, ed, rnd, star, winP) {
    var opp = g.opp, s = shortName(star && star.name), mood = (d.fans && d.fans.mood) || 50;
    var pool = {
      hope: ['내일 ' + opp + '전 직관 간다!!', s + ' 오늘도 한 골 부탁해', '이 분위기면 무조건 이긴다'],
      worry: ['수비 라인 너무 불안한데…', '부상자 복귀 언제야', opp + ' 상대로 비기기만 해도 다행'],
      taunt: [opp + ' 팬들 내일 조용해질 듯', '더비는 이기는 게 전부다', '내일 시내 술집은 우리 차지'],
      grim: ['이번에도 지면 진짜 끝이다', '선수들 제발 정신 차려', '그래도 끝까지 응원한다'],
      party: ['연승 몇 개까지 가냐 ㅋㅋ', '요즘 축구 볼 맛 난다', '감독님 재계약 해 주세요']
    };
    var keys = ed === 'derby' ? ['taunt', 'taunt', 'hope', 'worry'] : ed === 'crisis' || ed === 'survival' ? ['grim', 'grim', 'worry', 'hope'] : ed === 'party' ? ['party', 'party', 'hope', 'hope'] : (winP != null && winP < 35) || mood < 40 ? ['worry', 'worry', 'hope', 'hope'] : ['hope', 'hope', 'worry', 'hope'];
    var handles = ['@원정석3열', '@시즌권17년차', '@새벽축구러', '@유스덕후', '@전술노트', '@북쪽스탠드'], hs = Math.floor(rnd() * 6), left = {};
    Object.keys(pool).forEach(function (k) { left[k] = pool[k].slice().sort(function () { return rnd() - 0.5; }); });
    return keys.map(function (k, i) { if (!left[k].length) k = 'hope'; if (!left[k].length) k = 'worry'; var t = left[k].shift() || ''; return { h: handles[(hs + i) % 6], t: t, k: k, likes: 20 + Math.floor(rnd() * 900) }; }).filter(function (f) { return f.t; });
  }

  // ── Drawing ──
  function manCard(m, side, g, op) {
    if (!m && g) return '<div class="np-man ' + side + ' team">' + Y.clubLogo(g.logo != null ? g.logo : op && op.logo) + '<b>' + esc(g.opp) + '</b><small>' + (op ? '경기당 ' + ((+op.gf || 0) / Math.max(1, +op.played || 0)).toFixed(1) + '골 · 맞대결 기록이 쌓이면 선수가 나와요' : '맞대결 기록이 쌓이면 선수가 나와요') + '</small></div>';
    if (!m) return '<div class="np-man ' + side + ' none"><b>?</b><small>기록 없음</small></div>';
    return '<div class="np-man ' + side + '">' + (m.id != null ? Y.faceHtml(m.id, m.name, 'np-face') : '<i class="np-face nf">' + esc(shortName(m.name).slice(0, 1)) + '</i>') + '<b>' + esc(Y.cleanName(m.name)) + '</b><small>'
      + (m.goals != null && m.apps != null ? (m.goals || 0) + '골 ' + (m.assists || 0) + '도움 · 평점 ' + (+m.rating ? (+m.rating).toFixed(2) : '-') : '지난 맞대결 평점 ' + (+m.rating ? (+m.rating).toFixed(1) : '-')) + '</small></div>';
  }
  // ── v5.18 layout helpers: a real pitch, a form graph, the table's what-ifs ──
  function posSide(pos) { var p = String(pos || '').toUpperCase(); if (/^(L|ML|DL|AML|WBL)|L$/.test(p) && !/^CL/.test(p)) return 'L'; if (/^(R|MR|DR|AMR|WBR)|R$/.test(p)) return 'R'; return 'C'; }
  function pitchHtml(P, d) {
    if (!P.xi.length) return '<p class="np-dim">게임에 정해진 선발이 아직 없어요.</p>';
    var sq = {}; (d.squad || []).forEach(function (p) { if (p && p.name) sq[p.name] = p; });
    var lines = {}; P.xi.forEach(function (x, i) { x.i = i; (lines[x.line] = lines[x.line] || []).push(x); });
    var keys = Object.keys(lines).map(Number).sort(function (a, b) { return a - b; }), n = keys.length;
    var out = '';
    function emit(x, left, top) {
        var p = sq[x.name] || {}, gA = (+p.goals || 0), aA = (+p.assists || 0), r = +p.rating || 0;
        out += '<div class="np-pp' + (x.out ? ' out' : '') + '" style="left:' + left.toFixed(1) + '%;top:' + top.toFixed(1) + '%" data-pid="' + esc(x.name) + '" title="' + esc(Y.cleanName(x.name) + ' · ' + (x.pos || '') + (r ? ' · 평점 ' + r.toFixed(2) : '') + (gA || aA ? ' · ' + gA + '골 ' + aA + '도움' : '') + (x.out ? ' · 부상' : '')) + '">'
          + Y.faceHtml(x.id != null ? x.id : p.id, x.name, 'np-pf', 'me') + (r ? '<i class="np-pr">' + r.toFixed(1) + '</i>' : '') + (gA ? '<i class="np-pg">⚽' + gA + '</i>' : '')
          + '<b>' + esc(shortName(x.name)) + '</b><small>' + esc(x.pos || '') + '</small></div>';
    }
    // v5.21: the same placement as every other 야고비 pitch (FM's own sides, lopsided shapes kept). Old layout below as fallback.
    var XR = null; try { XR = Y.xiLayout ? Y.xiLayout(P.xi, function (x) { return x; }) : null; } catch (e) { XR = null; }
    if (XR && XR.length) {
      var nR = XR.length; keys = [];
      XR.forEach(function (row, ri) { var top0 = nR > 1 ? 9 + ri * (82 / (nR - 1)) : 50; lines['r' + ri] = row.map(function (q) { return [q.it, q.x, top0 + (q.deep ? 6 : 0)]; }); keys.push('r' + ri); });
    }
    keys.forEach(function (k, li) {
      if (XR && XR.length) { lines[k].forEach(function (q) { emit(q[0], q[1], q[2]); }); return; }
      var row = lines[k], top = n > 1 ? 91 - li * (82 / (n - 1)) : 50;
      var L = row.filter(function (x) { return posSide(x.pos) === 'L'; }), R = row.filter(function (x) { return posSide(x.pos) === 'R'; }), C = row.filter(function (x) { return posSide(x.pos) === 'C'; });
      C.sort(function (a, b) { return b.i - a.i; });
      var place = [];
      L.forEach(function (x, j) { place.push([x, 12 + j * 8]); }); R.forEach(function (x, j) { place.push([x, 88 - j * 8]); });
      var lo = L.length ? 32 : 22, hi = R.length ? 68 : 78;
      C.forEach(function (x, j) { place.push([x, C.length === 1 ? 50 : lo + (hi - lo) * j / (C.length - 1)]); });
      place.forEach(function (q) { emit(q[0], q[1], top); });
    });
    return '<div class="np-pitch"><i class="np-pbox t"></i><i class="np-pbox b"></i><i class="np-pmid"></i>' + out + '</div>';
  }
  // Last six results as a little bar chart: goals for up, against down, xG dots from Yagobi's own match archive.
  function formGraph(d) {
    var R = (d.recent || []).slice(0, 6).reverse(); if (!R.length) return '<p class="np-dim">경기 기록이 쌓이면 나와요.</p>';
    var arch = {}; try { (Y.mcStore(d).list || []).forEach(function (m) { if (m && m.date) arch[String(m.date).slice(0, 10)] = m; }); } catch (e) { }
    var mx = Math.max(3, Math.max.apply(null, R.map(function (m) { return Math.max(+m.gf || 0, +m.ga || 0); })));
    return '<div class="np-fg">' + R.map(function (m) {
      var a = arch[String(m.date || '').slice(0, 10)], xg = null, xga = null;
      if (a) { var mh = a.mineHome != null ? a.mineHome : a.home === d.club, S1 = (mh ? a.hStats : a.aStats) || {}, S2 = (mh ? a.aStats : a.hStats) || {}; if (S1.ExpectedGoals != null) xg = +S1.ExpectedGoals; if (S2.ExpectedGoals != null) xga = +S2.ExpectedGoals; }
      var res = String(m.res || '').toLowerCase();
      return '<div class="np-fgc ' + res + '" title="' + esc(Y.md(m.date) + ' ' + (m.home ? '홈 ' : '원정 ') + m.opp + ' ' + m.gf + '-' + m.ga + (xg != null ? ' · xG ' + xg.toFixed(2) + ' : ' + (xga || 0).toFixed(2) : '')) + '">'
        + '<div class="up"><i style="height:' + ((+m.gf || 0) / mx * 100).toFixed(0) + '%"></i>' + (xg != null ? '<u style="bottom:' + Math.min(100, xg / mx * 100).toFixed(0) + '%"></u>' : '') + '</div>'
        + '<em>' + (m.gf != null ? m.gf + '-' + m.ga : '') + '</em>'
        + '<div class="dn"><i style="height:' + ((+m.ga || 0) / mx * 100).toFixed(0) + '%"></i>' + (xga != null ? '<u style="top:' + Math.min(100, xga / mx * 100).toFixed(0) + '%"></u>' : '') + '</div>'
        + '<small>' + esc(shortName(m.opp || '').slice(0, 5)) + '</small></div>';
    }).join('') + '</div>';
  }
  // Where the table would put us after a win, a draw and a loss (both teams' points move when it is a league game).
  function whatIf(d, g) {
    var T = rows(d); if (!T.length || !g.league) return null;
    var me = meRow(d); if (!me) return null;
    var res = {};
    [['W', 3, 0], ['D', 1, 1], ['L', 0, 3]].forEach(function (k) {
      var pts = T.map(function (r) { return { t: r.team, mine: r.mine, p: (+r.points || 0) + (r.mine ? k[1] : r.team === g.opp ? k[2] : 0), gd: +r.gd || 0 }; });
      pts.sort(function (a, b) { return b.p - a.p || (b.mine ? 1 : 0) - (a.mine ? 1 : 0) || b.gd - a.gd; });
      for (var i = 0; i < pts.length; i++) if (pts[i].mine) { res[k[0]] = i + 1; break; }
    });
    return res;
  }
  function oppRanks(d, op) {
    var T = rows(d).filter(function (r) { return +r.played; }); if (!op || !+op.played) return {};
    var rk = function (f, desc) { var xs = T.map(function (r) { return { t: r.team, v: f(r) }; }).sort(function (a, b) { return desc ? b.v - a.v : a.v - b.v; }); for (var i = 0; i < xs.length; i++) if (xs[i].t === op.team) return i + 1; return null; };
    return { att: rk(function (r) { return r.gf / r.played; }, true), def: rk(function (r) { return r.ga / r.played; }, false), n: T.length };
  }
  function cmpBars(me, op, home) {
    if (!me || !op || !+me.played || !+op.played) return '';
    var fp = function (f) { f = String(f || '').slice(-5); return (f.match(/W/g) || []).length * 3 + (f.match(/D/g) || []).length; };
    var L = [['경기당 득점', me.gf / me.played, op.gf / op.played, 0, 2], ['경기당 실점', me.ga / me.played, op.ga / op.played, 1, 2], ['경기당 승점', me.points / me.played, op.points / op.played, 0, 2], ['최근 5경기 승점', fp(me.form), fp(op.form), 0, 0], ['승률', me.won / me.played * 100, op.won / op.played * 100, 0, 0, '%']];
    return '<div class="np-cmp"><div class="np-cmph"><b>우리</b><span></span><b>' + esc(op.team) + '</b></div>' + L.map(function (l) {
      var a = l[1], b = l[2], tot = (a + b) || 1, better = l[3] ? a < b : a > b, worse = l[3] ? a > b : a < b, f = function (v) { return (+v).toFixed(l[4]) + (l[5] || ''); };
      return '<div class="np-cl"><b class="' + (better ? 'w' : '') + '">' + f(a) + '</b><span>' + l[0] + '</span><b class="' + (worse ? 'w' : '') + '">' + f(b) + '</b><div class="np-cb"><i style="width:' + (a / tot * 100).toFixed(0) + '%"></i></div></div>';
    }).join('') + '</div>';
  }
  function oppTips(d, g, op, ranks) {
    var t = [], form = String(op && op.form || '').slice(-5).split('').filter(Boolean), run = 0, k = form[form.length - 1];
    for (var i = form.length - 1; i >= 0 && form[i] === k; i--) run++;
    if (ranks.att && ranks.att <= 3) t.push(['⚠️', '리그 득점 ' + ranks.att + '위 공격력 — 수비 집중']);
    if (ranks.def && ranks.def <= 3) t.push(['🧱', '최소 실점 ' + ranks.def + '위 — 인내심 있게 두드려야']);
    if (ranks.def && ranks.n && ranks.def >= ranks.n - 3) t.push(['🎯', '실점이 많은 팀 — 적극적으로 나가 볼 만']);
    if (run >= 3 && k === 'W') t.push(['🔥', run + '연승 중']); if (run >= 3 && k === 'L') t.push(['🥶', run + '연패 중 — 기회']);
    return t;
  }
  function oppMenAll(d, g) {
    var L = (Y.mcStore(d).list || []).filter(function (r) { return r && (r.home === g.opp || r.away === g.opp); }), by = {};
    L.forEach(function (r) { var mh = r.mineHome != null ? r.mineHome : r.home === d.club; ((mh ? r.aMen : r.hMen) || []).forEach(function (m) { if (!m || !m.name) return; var b = by[m.name] = by[m.name] || { name: m.name, id: m.id, n: 0, r: 0, g: 0, a: 0, xg: 0 }; b.n++; b.r += +m.rating || 0; b.g += +m.goals || 0; b.a += +m.assists || 0; b.xg += +m.xg || 0; if (m.id != null) b.id = m.id; }); });
    return Object.keys(by).map(function (k) { var b = by[k]; b.avg = b.n ? b.r / b.n : 0; return b; }).sort(function (a, b) { return (b.g * 2 + b.a + b.avg) - (a.g * 2 + a.a + a.avg); }).slice(0, 4);
  }
  function meetAll(d, g) {
    var seen = {}, out = [];
    (Y.mcStore(d).list || []).filter(function (r) { return r && r.done !== false && (r.home === g.opp || r.away === g.opp) && r.hs != null; }).forEach(function (r) {
      var mh = r.mineHome != null ? r.mineHome : r.home === d.club, gf = +(mh ? r.hs : r['as']), ga = +(mh ? r['as'] : r.hs), S1 = (mh ? r.hStats : r.aStats) || {}, S2 = (mh ? r.aStats : r.hStats) || {};
      var k = String(r.date || '').slice(0, 10); seen[k] = 1;
      out.push({ date: r.date, home: mh, gf: gf, ga: ga, res: gf > ga ? 'w' : gf < ga ? 'l' : 'd', xg: S1.ExpectedGoals, xga: S2.ExpectedGoals, comp: r.comp });
    });
    (g.meetings || []).forEach(function (m) { if (!seen[String(m.date || '').slice(0, 10)]) out.push({ date: m.date, home: m.home, gf: m.gf, ga: m.ga, res: String(m.res || '').toLowerCase() }); });
    return out.sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
  }
  function weatherNow(d) { var w = d.extras && d.extras.weather; w = Array.isArray(w) ? w[w.length - 1] : null; return w && w.label ? w : null; }
  function html(d) {
    var P = build(d); if (!P) return '';
    var g = P.g, E = P.E, oi = P.oppInfo, o = P.odds, wx = weatherNow(d), sq = {}; (d.squad || []).forEach(function (p) { if (p && p.name) sq[p.name] = p; });
    var mast = '<div class="np-mast"><span class="np-tag">' + esc(E.tag) + '</span><b>' + esc(E.name) + '</b><span>' + esc(Y.md(d.gameDate)) + ' · 내일 ' + (g.home ? '홈' : '원정') + ' ' + esc(g.opp) + '전' + (wx ? ' · ' + wx.icon + ' ' + esc(wx.label) : '') + '</span></div>';
    // the odds box: who wins, the likeliest scores, xG, and the reader's own vote
    var v = myVote(d, g), pc = o ? [Math.round(o.win * 100), Math.round(o.draw * 100), Math.round(o.loss * 100)] : null;
    var ODDS = '<div class="np-box np-odds"><h4>🎲 승부 예측 <small>야고비 계산</small></h4>'
      + (o ? '<div class="np-ob"><i class="w" style="width:' + pc[0] + '%">' + pc[0] + '%</i><i class="d" style="width:' + pc[1] + '%">' + pc[1] + '%</i><i class="l" style="width:' + pc[2] + '%">' + pc[2] + '%</i></div>'
        + '<div class="np-onums"><span><small>예상 스코어</small><b>' + esc(o.score) + '</b></span><span><small>예상 xG</small><b>' + o.xg.toFixed(2) + ' : ' + o.xga.toFixed(2) + '</b></span><span><small>3골 이상</small><b>' + Math.round(o.over * 100) + '%</b></span><span><small>무실점</small><b>' + Math.round(o.cleanA * 100) + '%</b></span></div>'
        + '<div class="np-oscores">' + o.scores.slice(0, 5).map(function (s) { return '<span title="' + Math.round(s.p * 100) + '%">' + s.a + '-' + s.b + '<small>' + Math.round(s.p * 100) + '%</small></span>'; }).join('') + '</div>'
        : '<p class="np-dim">리그 기록이 더 쌓이면 확률이 나와요.</p>')
      + '<div class="np-vbtn">' + [['W', '승'], ['D', '무'], ['L', '패']].map(function (x) { return '<button type="button" data-npvote="' + x[0] + '" class="' + (v === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div><p class="np-dim">' + (v ? '내 예상이 저장됐어요. 경기 후 칼럼에서 맞혔는지 알려줘요.' : '내 예상을 눌러 두면 경기 후 칼럼에서 맞혔는지 알려줘요.') + '</p></div>';
    var oMen = oppMenAll(d, g), oKey = oMen[0] ? { name: oMen[0].name, id: oMen[0].id, rating: oMen[0].avg, goals: oMen[0].g } : P.oppStar;
    var VS = '<div class="np-box"><h4>⚔️ 핵심 맞대결</h4><div class="np-vs">' + manCard(P.star, 'us') + '<em>VS</em>' + manCard(oKey, 'them', g, P.op) + '</div>'
      + (P.star ? '<div class="np-vsn">' + [['골', P.star.goals], ['도움', P.star.assists], ['평점', +P.star.rating ? (+P.star.rating).toFixed(2) : null], ['출전', P.star.apps]].filter(function (x) { return x[1] != null; }).map(function (x) { return '<span><b>' + x[1] + '</b>' + x[0] + '</span>'; }).join('') + '</div>' : '') + '</div>';
    var MILES = '<div class="np-box"><h4>🎯 걸린 기록</h4>' + (P.miles.length ? '<div class="np-ml">' + P.miles.map(function (m) { return '<div data-pid="' + esc(m.p.name) + '">' + Y.faceHtml(m.p.id, m.p.name, 'np-mf', 'me') + '<span><b>' + esc(Y.cleanName(m.p.name)) + '</b>' + esc(m.t) + '</span></div>'; }).join('') + '</div>' : '<p class="np-dim">이번 경기에 걸린 기록은 없어요.</p>')
      + '<div class="np-facts">' + [g.comp ? ['🏆', g.comp] : null, ['🏟️', P.crowd], wx ? [wx.icon, '이번 달 ' + wx.label + (wx.record ? ' · 이 날씨에 ' + wx.record : '')] : null, P.me && +P.me.played > 0 ? ['📍', '지금 ' + P.me.pos + '위 · 승점 ' + P.me.points] /* pv-pre-v1 */ : null].filter(Boolean).map(function (x) { return '<span>' + x[0] + ' ' + esc(x[1]) + '</span>'; }).join('') + '</div></div>';
    var FORM = '<div class="np-box"><h4>📈 최근 6경기 <small>막대 = 골 · 점 = xG</small></h4>' + formGraph(d)
      + '<h5>🔥 요즘 폼</h5>' + (P.inForm.length ? '<div class="np-hot">' + P.inForm.map(function (p) { return '<div data-pid="' + esc(p.name) + '">' + Y.faceHtml(p.id, p.name, 'np-mf', 'me') + '<span><b>' + esc(shortName(p.name)) + '</b><small>' + (+p.goals || 0) + '골 ' + (+p.assists || 0) + '도움</small></span><i class="np-badge ' + Y.rtClass(p.rating) + '">' + (+p.rating).toFixed(2) + '</i></div>'; }).join('') + '</div>' : '<p class="np-dim">기록이 더 쌓이면 나와요.</p>')
      + '<h5>🩹 부상 · 결장 <small>' + P.hurt.length + '명</small></h5>' + (P.hurt.length ? '<div class="np-inj">' + P.hurt.slice(0, 5).map(function (x) { var p = sq[x.player] || {}; return '<div data-pid="' + esc(x.player) + '">' + Y.faceHtml(p.id, x.player, 'np-mf', 'me') + '<span><b>' + esc(shortName(x.player)) + '</b><small>' + esc(x.what || '') + '</small></span><em>' + esc(x.duration || '') + '</em></div>'; }).join('') + '</div>' : '<p class="np-dim">빠지는 선수 없이 완전체.</p>') + '</div>';
    var XI = '<div class="np-box np-xibox"><h4>📋 예상 선발 <small>' + esc(P.formation) + ' · 게임에 지금 정해진 선발</small></h4>' + pitchHtml(P, d) + '</div>';
    var FANS = '<div class="np-box np-fans"><h4>💬 경기 전 팬 반응</h4><div class="np-fcols">' + P.fans.map(function (f) { return '<p class="' + f.k + '"><b>' + esc(f.h) + '</b> ' + esc(f.t) + ' <small>♥ ' + f.likes + '</small></p>'; }).join('') + '</div>'
      + (P.briefs.length ? '<div class="np-briefs">' + P.briefs.map(function (b) { return '<span><em>' + esc(b.k) + '</em>' + esc(b.t) + '</span>'; }).join('') + '</div>' : '') + '</div>';
    var left = '<section class="np-page np-l">' + mast
      + '<h1 class="np-h1">' + esc(P.headline) + '</h1><p class="np-sub">' + esc(P.sub) + '</p><p class="np-lead">' + esc(P.lead) + '</p>'
      + '<div class="np-g3">' + ODDS + VS + MILES + '</div>'
      + '<div class="np-g2">' + XI + FORM + '</div>'
      + FANS
      + '<p class="np-foot">가상 신문 · 게임 화면에 보이는 정보로만 만들어요 · 선수를 누르면 정보가 열려요</p></section>';
    // ── page 2: the opponent, the head-to-head, the table and the studio ──
    var op = P.op, rk = oppRanks(d, op), tips = op ? oppTips(d, g, op, rk) : [];
    var OPP = '<div class="np-box np-opp"><h4>🔍 상대 분석</h4>' + (op ? '<div class="np-ohead">' + Y.clubLogo(op.logo != null ? op.logo : g.logo) + '<div><b>' + esc(g.opp) + '</b><span>' + op.pos + '위 / ' + rows(d).length + ' · 승점 ' + op.points + ' · ' + op.won + '승 ' + op.drawn + '무 ' + op.lost + '패</span></div>' + formChips(op.form) + '</div>'
      + '<div class="np-tiles"><span><small>경기당 득점</small><b>' + (op.gf / Math.max(1, op.played)).toFixed(2) + '</b><em>' + (rk.att ? '리그 ' + rk.att + '위' : '') + '</em></span><span><small>경기당 실점</small><b>' + (op.ga / Math.max(1, op.played)).toFixed(2) + '</b><em>' + (rk.def ? '적은 순 ' + rk.def + '위' : '') + '</em></span><span><small>득실차</small><b>' + ((+op.gd || 0) > 0 ? '+' : '') + (+op.gd || 0) + '</b><em>' + op.gf + '득 ' + op.ga + '실</em></span></div>' : '<p class="np-dim">리그 밖 상대라 순위표 정보가 없어요.</p>')
      + (oi ? '<div class="np-sw"><div><h5>강점</h5>' + (oi.strong.length ? oi.strong.map(function (x) { return '<p>▲ ' + esc(x) + '</p>'; }).join('') : '<p class="np-dim">뚜렷한 강점이 없어요</p>') + '</div><div><h5>약점</h5>' + (oi.weak.length ? oi.weak.map(function (x) { return '<p>▼ ' + esc(x) + '</p>'; }).join('') : '<p class="np-dim">뚜렷한 약점이 없어요</p>') + '</div></div>' : '')
      + (tips.length ? '<ul class="np-tips">' + tips.slice(0, 3).map(function (t) { return '<li><span>' + t[0] + '</span>' + esc(t[1]) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
    var CMP = '<div class="np-box"><h4>⚖️ 우리 vs ' + esc(g.opp) + ' <small>이번 시즌 리그</small></h4>' + (cmpBars(P.me, op, g.home) || '<p class="np-dim">두 팀 모두 리그 기록이 있어야 비교돼요.</p>')
      + (d.ai && d.ai.nextMatch && d.ai.nextMatch.text && (!d.ai.nextMatch.about || d.ai.nextMatch.about === g.opp) ? '<div class="np-aipv"><span class="ai-badge sm">AI</span><b>' + esc(d.ai.nextMatch.title || 'AI 프리뷰') + '</b><p>' + esc(d.ai.nextMatch.text) + '</p></div>' : '') + '</div>';
    var AIP = ''; try { AIP = Y.mods.ai && Y.mods.ai.preview ? Y.mods.ai.preview(d, g, P) : ''; } catch (e) { AIP = ''; }
    var meets = meetAll(d, g), mw = meets.filter(function (m) { return m.res === 'w'; }).length, md = meets.filter(function (m) { return m.res === 'd'; }).length, ml = meets.filter(function (m) { return m.res === 'l'; }).length;
    var H2H = '<div class="np-box"><h4>📜 ' + (P.rival ? '라이벌전 역사' : '맞대결 기록') + '</h4>'
      + (P.rival ? '<div class="np-h2s"><span class="w"><b>' + P.rival.won + '</b>승</span><span class="d"><b>' + P.rival.drawn + '</b>무</span><span class="l"><b>' + P.rival.lost + '</b>패</span><em>' + esc(P.rival.subtitle || '더비') + ' 통산 · ' + P.rival.gf + '득 ' + P.rival.ga + '실</em></div>'
        : meets.length ? '<div class="np-h2s"><span class="w"><b>' + mw + '</b>승</span><span class="d"><b>' + md + '</b>무</span><span class="l"><b>' + ml + '</b>패</span><em>야고비가 본 경기</em></div>' : '')
      + (meets.length ? '<div class="np-h2l">' + meets.slice(0, 5).map(function (m) { return '<div class="' + m.res + '"><i>' + ({ w: '승', d: '무', l: '패' }[m.res] || '–') + '</i><span>' + esc(Y.md(m.date)) + ' · ' + (m.home ? '홈' : '원정') + '</span><b>' + m.gf + '-' + m.ga + '</b><small>' + (m.xg != null ? 'xG ' + (+m.xg).toFixed(2) + ':' + (+m.xga || 0).toFixed(2) : '') + '</small></div>'; }).join('') + '</div>'
        : (P.rival ? (P.rival.games || []).slice(0, 4).map(function (x) { var a = String(x).split('|'); return '<p class="np-mt ' + String(a[1] || '').toLowerCase() + '">' + esc(a[0]) + '</p>'; }).join('') : '<p class="np-dim">이번이 첫 맞대결이에요.</p>')) + '</div>';
    var side = (d.recent || []).filter(function (m) { return !!m.home === !!g.home && m.res; }), sw = side.filter(function (m) { return m.res === 'W'; }).length, sd = side.filter(function (m) { return m.res === 'D'; }).length, sl = side.filter(function (m) { return m.res === 'L'; }).length;
    var sgf = side.reduce(function (a, m) { return a + (+m.gf || 0); }, 0), sga = side.reduce(function (a, m) { return a + (+m.ga || 0); }, 0);
    H2H = H2H.slice(0, -6) + (side.length ? '<h5>' + (g.home ? '🏠 우리 홈' : '🚌 우리 원정') + ' 성적 <small>최근 ' + side.length + '경기</small></h5><div class="np-h2s"><span class="w"><b>' + sw + '</b>승</span><span class="d"><b>' + sd + '</b>무</span><span class="l"><b>' + sl + '</b>패</span><em>' + sgf + '득 ' + sga + '실 · ' + side.slice(0, 5).map(function (m) { return m.gf + '-' + m.ga; }).join(', ') + '</em></div>' : '')
      + (!oMen.length ? '<p class="np-dim">👀 상대 선수 기록은 한 번 붙어 보면 쌓여요.</p>' : '') + '</div>';
    var WATCH = !oMen.length ? '' : '<div class="np-box"><h4>👀 주의할 선수 <small>맞대결 기록</small></h4>' + (oMen.length ? '<div class="np-wl">' + oMen.map(function (m) { return '<div>' + (m.id != null ? Y.faceHtml(m.id, m.name, 'np-mf') : '<i class="np-mf nf">' + esc(shortName(m.name).slice(0, 1)) + '</i>') + '<span><b>' + esc(Y.cleanName(m.name)) + '</b><small>' + m.n + '경기' + (m.g ? ' · ⚽' + m.g : '') + (m.a ? ' · 🅰️' + m.a : '') + (m.xg ? ' · xG ' + m.xg.toFixed(2) : '') + '</small></span><i class="np-badge ' + Y.rtClass(m.avg) + '">' + m.avg.toFixed(1) + '</i></div>'; }).join('') + '</div>' : '<p class="np-dim">한 번 붙어 보면 상대 선수 기록이 쌓여요.</p>') + '</div>';
    var wi = whatIf(d, g);
    var TBL = '<div class="np-box"><h4>📊 순위표 주변</h4>' + (P.around.length ? '<table class="np-tbl"><tr class="hd"><td>#</td><td>팀</td><td>득실</td><td>최근 5</td><td>승점</td></tr>' + P.around.map(function (r) { return '<tr class="' + (r.mine ? 'me' : r.team === g.opp ? 'op' : '') + '"><td>' + r.pos + '</td><td>' + Y.clubLogo(r.logo) + esc(r.team) + '</td><td>' + ((+r.gd || 0) > 0 ? '+' : '') + (+r.gd || 0) + '</td><td>' + formChips(r.form) + '</td><td><b>' + r.points + '</b></td></tr>'; }).join('') + '</table>' : '<p class="np-dim">순위표가 아직 없어요.</p>')
      + (wi && Y.sameOut && Y.sameOut(d, [wi.W, wi.D, wi.L]) ? (function () { var so = Y.sameOut(d, [wi.W + '위', wi.D + '위', wi.L + '위']); return '<div class="np-wi one"><span>결과와 상관없이 <b>' + esc(so.v) + (so.sure ? ' · ' + esc(so.sure) : '') + '</b></span></div>'; })()   // same-out-v1
      : wi ? '<div class="np-wi"><span class="w">이기면 <b>' + wi.W + '위</b></span><span class="d">비기면 <b>' + wi.D + '위</b></span><span class="l">지면 <b>' + wi.L + '위</b></span></div>' : '') + '</div>';
    var PUND = P.takes.length ? '<div class="np-box np-pund"><h4>🎙️ 전문가 예상 <small>정확한 스코어 3점 · 승무패 1점</small></h4><div class="np-tk">' + P.takes.map(function (t) { return '<div class="np-take ' + t.res + (t.guest ? ' guest' : '') + '"><i>' + t.icon + '</i><div><b>' + esc(t.name) + (t.guest ? ' <em>게스트</em>' : '') + '</b><small>' + esc(t.line) + '</small></div><strong>' + t.gf + '-' + t.ga + '</strong></div>'; }).join('') + '</div>'
      + (P.board.length && P.board[0].pts > 0 ? '<div class="np-board"><span class="np-bh">시즌 순위</span>' + P.board.slice(0, 5).map(function (b, k) { var p = Y.PUNDITS[b.i]; return '<span class="' + (k === 0 ? 'lead' : '') + '"><i>' + (k + 1) + '</i>' + p.icon + ' ' + esc(p.name) + '<b>' + b.pts + '점</b></span>'; }).join('') + '</div>' : '') + '</div>' : '';
    var right = '<section class="np-page np-r"><div class="np-mast sm"><b>' + esc(E.name) + '</b><span>2면 · 상대 분석 · 프리뷰</span></div>'
      + '<div class="np-g2">' + OPP + CMP + '</div>' + (AIP ? '<div class="np-box np-aibox"><h4>🤖 AI 프리뷰 기사</h4>' + AIP + '</div>' : '')
      + '<div class="' + (WATCH ? 'np-g3' : 'np-g2 np-g2b') + '">' + H2H + WATCH + TBL + '</div>' + PUND + '</section>';
    return '<div class="np-spread v2 ' + E.cls + '" data-np="' + esc(gid(g)) + '">' + left + '<i class="np-fold"></i>' + right + '</div>';
  }
  function voteKey(d) { return Y.saveKey(d, 'npvote'); }
  function myVote(d, g) { var v = Y.loadJson(voteKey(d), {}) || {}; return v[gid(g)] || null; }

  function open(d) {
    d = d || Y.state.data; if (!d) return;
    var h = ''; try { h = html(d); } catch (e) { Y.diag('paper', e); h = ''; }
    if (!h) { Y.toast('📰', '신문이 아직 없어요', '다음 경기가 잡히면 경기 전날 나와요.'); return; }
    var old = document.querySelector('.np-ov'); if (old) old.remove();
    var ov = Y.el('<div class="tw-ov np-ov"><div class="np-wrap"><button type="button" class="tw-x" aria-label="닫기">✕</button>' + h + '</div></div>').firstChild;
    document.body.appendChild(ov);
    var g = nextGame(d), seen = Y.loadJson(Y.saveKey(d, 'npseen'), {}) || {}; if (g) { seen[gid(g)] = 1; Y.saveJson(Y.saveKey(d, 'npseen'), seen); }
    var close = function () { ov.classList.add('out'); setTimeout(function () { ov.remove(); }, 260); document.removeEventListener('keydown', onKey); }, onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    ov.addEventListener('click', function (e) {
      var b = e.target.closest('[data-npvote]');
      if (b) { var v = Y.loadJson(voteKey(d), {}) || {}; v[gid(g)] = b.getAttribute('data-npvote'); Y.saveJson(voteKey(d), v); ov.querySelectorAll('[data-npvote]').forEach(function (x) { x.classList.toggle('on', x === b); }); var p = b.closest('.np-box').querySelector('.np-vbtn + .np-dim'); if (p) p.textContent = '내 예상이 저장됐어요. 경기 후 칼럼에서 맞혔는지 알려줘요.'; return; }
      if (e.target === ov || e.target.closest('.tw-x')) close();
    });
  }

  // ── Arrival alerts: the paper the day before, the column after the match ──
  var NP_ONCE = {};   // qa523c-v1: once per session too (a save that did not stick toasted on every read)
  function tick(d) {
    if (!d || !d.club) return;
    var g = nextGame(d), K = Y.saveKey(d, 'npalert'), A = Y.loadJson(K, {}) || {}, ch = false;
    document.body.classList.toggle('derby-week', !!(g && isDerby(d, g) && daysTo(d, g) != null && daysTo(d, g) >= 0 && daysTo(d, g) <= 7));
    if (g) { try { archive(d, g); } catch (e) { } }   // next major: 🗞 지난 호
    if (g) { var dt = daysTo(d, g); if (dt != null && dt >= 0 && dt <= 1 && !A['p' + gid(g)] && !NP_ONCE['p' + gid(g)]) { A['p' + gid(g)] = 1; NP_ONCE['p' + gid(g)] = 1; /* qa523c-v1 */ ch = true; if (Y.popOn('paper')) toastOpen('📰', EDITIONS[editionOf(d, g)].tag + ' 도착', '내일 ' + g.opp + '전 · 눌러서 신문 펼치기', function () { open(d); }); } }
    var last = (d.recent || [])[0];
    if (last && last.date && !A['c' + last.date + '|' + last.opp] && !NP_ONCE['c' + last.date + '|' + last.opp]) {
      var first = !A.init; A['c' + last.date + '|' + last.opp] = 1; NP_ONCE['c' + last.date + '|' + last.opp] = 1; ch = true;   // qa523c-v1
      if (!first && Y.popOn('paper')) {
        var v = (Y.loadJson(voteKey(d), {}) || {})[last.date + '|' + last.opp], hit = v ? (v === last.res ? ' · 내 예상 적중 🎯' : ' · 내 예상은 빗나감') : '';
        toastOpen('✍️', '칼럼 도착', last.opp + '전 ' + last.gf + '-' + last.ga + hit + ' · 누가 맞혔는지 확인', function () { Y.go('story'); });
      }
    }
    if (!A.init) { A.init = 1; ch = true; }
    if (ch) Y.saveJson(K, A);
  }
  // next major 🗞 지난 호: the front page of each edition, kept once per game (from 2 days before kick-off), last 150.
  function archive(d, g) {
    var dt = daysTo(d, g); if (dt == null || dt < 0 || dt > 2 || !Y.careerKey) return;
    var id = gid(g); if (archive.done === id || /[?&](mini|overlay)=1/.test(location.search)) return; archive.done = id;   // once per game per window, even when the save fails (a full store)
    var K = Y.careerKey(d, 'paperarc'), A = Y.loadJson(K, null) || {}; A.list = A.list || [];
    if (A.list.some(function (x) { return x.id === id; })) return;
    var P = build(d); if (!P) return; var E = EDITIONS[P.ed] || EDITIONS.regular;
    A.list.push({ id: id, date: g.date, opp: g.opp, ed: P.ed, tag: E.tag, name: E.name, hl: String(P.headline || '').slice(0, 80), sub: String(P.sub || '').slice(0, 120), season: d.season || '' });
    if (A.list.length > 150) A.list = A.list.slice(-150);
    Y.saveJson(K, A);
  }
  function toastOpen(icon, title, text, fn) {
    var t = Y.el('<div class="np-toast" role="button" tabindex="0"><i>' + icon + '</i><div><b>' + esc(title) + '</b><span>' + esc(text) + '</span></div><button type="button" class="np-tx" aria-label="닫기">✕</button></div>').firstChild;
    var tk9 = icon + title + '|' + text, bx9 = (Y.toastStack && Y.toastStack()) || document.body; t.setAttribute('data-tk', tk9); [].slice.call(bx9.querySelectorAll('.np-toast')).forEach(function (o) { if (o.getAttribute('data-tk') === tk9) o.remove(); });   // qa523c-v1
    bx9.appendChild(t); try { Y.playTone('up'); } catch (e) { }
    var gone = function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 300); };
    t.addEventListener('click', function (e) { if (!e.target.closest('.np-tx')) fn(); gone(); });
    setTimeout(gone, 15000);
  }
  // Who called the last match right, for the column.
  function columnLine(d) {
    var st = Y.loadJson(Y.pgKey(d), null), L = st && st.last; if (!L) return '';
    var hit = L.calls.filter(function (c) { return c.gf === L.gf && c.ga === L.ga; }), near = L.calls.filter(function (c) { var r = c.gf > c.ga ? 'W' : c.gf < c.ga ? 'L' : 'D', m = L.gf > L.ga ? 'W' : L.gf < L.ga ? 'L' : 'D'; return r === m && !(c.gf === L.gf && c.ga === L.ga); });
    var nm = function (a) { return a.map(function (c) { return Y.PUNDITS[c.who].icon + ' ' + Y.PUNDITS[c.who].name; }).join(', '); };
    return '<div class="np-colhit"><b>🎙️ 해설진 채점 · ' + esc(L.opp) + '전 ' + L.gf + '-' + L.ga + '</b><span>' + (hit.length ? '🎯 정확히 맞힘: ' + esc(nm(hit)) + ' (+3)' : '정확히 맞힌 사람 없음') + (near.length ? ' · 승무패 적중: ' + esc(nm(near)) + ' (+1)' : '') + '</span></div>';
  }
  // ⑧ The opponent card under the next-match card: the same reading as the paper's 2nd page, in the app's look.
  function oppCard(d, g) {
    var P = build(d, g); if (!P) return '';
    var oi = P.oppInfo, g = P.g;
    if (!oi) return '<p class="oc-empty">상대 정보가 아직 없어요. 순위표나 맞대결 기록이 생기면 채워져요.</p>';
    var row = oi.row;
    return '<div class="oc">'
      + (row ? '<div class="oc-top"><span class="oc-pos"><b>' + row.pos + '위</b>승점 ' + row.points + '</span>' + formChips(row.form) + '<span class="oc-n"><b>' + ((+row.gf || 0) / Math.max(1, +row.played || 0)).toFixed(1) + '</b>경기당 득점</span><span class="oc-n"><b>' + ((+row.ga || 0) / Math.max(1, +row.played || 0)).toFixed(1) + '</b>경기당 실점</span></div>' : '')
      + '<div class="oc-sw"><div class="good"><h5>강점</h5>' + (oi.strong.length ? oi.strong.map(function (x) { return '<p>▲ ' + esc(x) + '</p>'; }).join('') : '<p class="oc-dim">뚜렷하지 않아요</p>') + '</div><div class="bad"><h5>약점</h5>' + (oi.weak.length ? oi.weak.map(function (x) { return '<p>▼ ' + esc(x) + '</p>'; }).join('') : '<p class="oc-dim">뚜렷하지 않아요</p>') + '</div></div>'
      + (oi.men.length ? '<div class="oc-men"><h5>주의할 선수</h5>' + oi.men.map(function (m) { return '<span><b>' + esc(Y.cleanName(m.name)) + '</b><i class="oc-rt ' + Y.rtClass(m.rating) + '">' + (+m.rating ? (+m.rating).toFixed(1) : '-') + '</i></span>'; }).join('') + '</div>' : '')   // opp-row-v2: no empty '주의할 선수 3' block
      + '<p class="oc-foot">게임 화면에 보이는 순위표와 지난 맞대결 기록으로만 봐요 · 상대 포메이션은 게임이 미리 보여주지 않아서 빼요 · <button type="button" class="linkish" data-npopen="1">📰 신문으로 크게 보기</button></p></div>';
  }
  Y.mods.paper = { oppCard: oppCard, open: open, tick: tick, html: html, build: build, editionOf: editionOf, isDerby: isDerby, columnLine: columnLine, EDITIONS: EDITIONS };
})();
