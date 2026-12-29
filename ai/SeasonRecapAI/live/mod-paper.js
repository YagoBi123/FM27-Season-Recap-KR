/* Yagobi v5.17 — 📰 the pre-match newspaper (out the day before a match) and the post-match column alert.
   Everything here is built from what the game shows: the table, our squad, the fixtures, past meetings
   from our own match archive. Pundits, fans and editors are invented; no real people or media brands. */
(function(){
'use strict';
function fmtPos642(p){return window.YG.fm642 ? window.YG.fm642(p):p;}
var Y = window.YG;if(!Y)return;
var esc = Y.esc;
  // ── Editions: the paper changes its name, colours and tone with the match ──
  var EDITIONS ={
regular:{name:'야고비 스포츠',tag:'경기 전날판',cls:'ed-regular',tone:'calm'},
opening:{name:'야고비 스포츠',tag:'개막 특집호',cls:'ed-opening',tone:'hope'},
finalday:{name:'야고비 스포츠',tag:'최종전 특집호',cls:'ed-finalday',tone:'drama'},
derby:{name:'더비 데일리',tag:'더비 특별판',cls:'ed-derby',tone:'taunt'},
cupfinal:{name:'골든 에디션',tag:'결승 특별판',cls:'ed-final',tone:'glory' },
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
  // paper-day-v1 (레이턴 PC: the window that opens ON the match day said '경기 전날판 · 내일 … 전'): the words follow the days left
  function dayWord(d, g) { var dt = daysTo(d, g); return dt === 0 ? '오늘' : dt === 1 || dt == null ? '내일' : Y.md(g.date); }
  function tagOf(E, d, g) { return E.tag === '경기 전날판' && daysTo(d, g) === 0 ? '경기 당일판' : E.tag; }
  // a man who cannot play (injury list, ban, illness, international duty: the list the match-day check reads) holds no '걸린 기록' line
  function outNames(d) { var o = {}; try { (d.injuries || []).forEach(function (x) { if (x && x.player) o[Y.cleanName(x.player)] = 1; }); (d.squad || []).forEach(function (p) { if (p && p.name && (p.injured || p.suspended)) o[Y.cleanName(p.name)] = 1; });
    var X = Y.sched, INT = X && X.intlOf ? X.intlOf(d) || {} : {}, AM = X && X.amOf ? X.amOf(d) || {} : {}; Object.keys(INT).forEach(function (k) { o[Y.cleanName(k)] = 1; }); Object.keys(AM).forEach(function (k) { var a = AM[k] || {}; if (a.sus || a.ill || a.intl) o[Y.cleanName(k)] = 1; }); } catch (e) { } return o; }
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
  // derby-real-v1 (PC 12-20: Birmingham v QPR called 라이벌전/더비): the rival card is the side met most, so only 6+ meetings count as a derby
  function isDerby(d, g) { var r = rivalOf(d); return !!(r && g && (+r.played || 0) >= 6 && (r.team === g.opp || Y.cleanName(r.team) === Y.cleanName(g.opp))); }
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
      calm: [us + ', ' + opp + ' 상대로 ' + (winP != null && winP >= 50 ? '승점 3점 사냥' : '시험대'), '“' + shortName(star && star.name) + '이 열쇠” ' + opp + '전 ' + (daysTo(d, g) === 0 ? 'D-DAY' : 'D-1')],
      hope: ['새 시즌의 막이 오른다', us + ', 첫 단추는 ' + opp],
      drama: ['마지막 90분, 모든 것이 걸렸다', us + ' 운명의 날'],
      taunt: [opp + '? 이번엔 우리 차례다', '도시의 주인을 가리는 밤'],
      glory: ['트로피까지 단 한 경기', us + ', 역사의 문 앞에 서다'],
      grand: ['유럽의 밤이 밝는다', us + ', 대륙 무대에서 ' + opp + '와 격돌'],
      grim: [ed === 'crisis' ? '더는 물러설 곳이 없다' : '생존을 건 한 판', us + ', 벼랑 끝 ' + opp + '전'],
      party: [((+s.winRun) || 3) + '연승, 멈출 생각이 없다', us + ' 질주의 다음 희생양은 ' + opp]
    };
    var headline = pickR(rnd, H[E.tone] || H.calm);
    try { var PLv = Y.mods.plot && Y.mods.plot.voice ? Y.mods.plot.voice(d, g) : null; if (PLv && PLv.paper && E.tone !== 'glory' && E.tone !== 'drama') headline = PLv.paper; } catch (e) { }
    try { var SGp = Y.mods.saga ? Y.mods.saga.line(d, 'paper', g) : ''; if (SGp && E.tone !== 'glory' && E.tone !== 'drama') headline = SGp; } catch (e) { }   // saga-v1: 이어지는 이야기를 신문이 맡은 날   // plot-v1: 오늘의 줄거리 1번이 1면 헤드라인
    var sub = (me?.played ? me.pos + '위 ' + us : us) + ' vs ' + (op?.played ? op.pos + '위 ' + opp : opp) + ' · ' + where + ' · ' + Y.md(g.date) + (g.comp ? ' · ' + g.comp : '');
    var lead = (function () {
      var bits = [];
      if (me && op) { var gap = (+me.points || 0) - (+op.points || 0); bits.push('두 팀의 승점 차는 ' + Math.abs(gap) + '점' + (gap > 0 ? ', 우리가 앞서 있다.' : gap < 0 ? ', 상대가 앞서 있다.' : ', 똑같다.')); }
      if (ed === 'derby' && rivalOf(d)) { var R = rivalOf(d); bits.push('라이벌전 통산 ' + R.won + '승 ' + R.drawn + '무 ' + R.lost + '패.'); }
      if (hurt.length) bits.push('부상 ' + hurt.length + '명이 빠진다.');
      return bits.join(' ');
    })();
    // milestones on the line (career apps for this club, season goals)
    var miles = [], outN = outNames(d);
    squad.forEach(function (p) {
      if (outN[Y.cleanName(p.name)]) return;
      var c = careerApps(d, p);
      if (c) [50, 100, 150, 200, 250, 300].forEach(function (m) { if (c.apps === m - 1) miles.push({ p: p, t: '구단 통산 ' + m + '번째 경기' }); });
      if (c) [10, 25, 50, 75, 100].forEach(function (m) { if (c.goals === m - 1 && !p.keeper) miles.push({ p: p, t: '구단 통산 ' + m + '호 골까지 1골' }); });
      [5, 10, 15, 20, 25, 30].forEach(function (m) { if ((+p.goals || 0) === m - 1) miles.push({ p: p, t: '시즌 ' + m + '호 골까지 1골' }); });
    });
    miles = miles.slice(0, 4);
    // the predicted XI: the game's current line-up, without the injured
    var XN = Y.xiNow(d), xi = (XN.lineup || []).filter(function (x) { return x && x.name; }).slice(0, 11).map(function (x) { return { name: x.name, id: x.id, pos: x.pos, raw: x.raw, line: x.line, index: x.index, out: !!x.away || hurt.indexOf(x.name) >= 0 }; });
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
            if (gfp > 1 && gfp < 2 && aR <= Math.max(4, Math.round(n / 5))) strong.push('리그 득점 ' + aR + '위 · 경기당 ' + gfp.toFixed(1) + '골 (평균 ' + avgG.toFixed(1) + ')');   // sw-one-v1 (PC 230): the same number is never both a strength and a weakness
            if (gap2 > 0.8 && gap2 < 1.5 && dR <= Math.max(4, Math.round(n / 5))) strong.push('리그 최소 실점 ' + dR + '위 · 경기당 ' + gap2.toFixed(1));
            if (gap2 > 0.8 && gap2 < 1.5 && dR > n - Math.max(4, Math.round(n / 5))) weak.push('실점 많은 쪽 ' + (n + 1 - dR) + '번째 · 경기당 ' + gap2.toFixed(1));
            if (gfp > 1 && gfp < 2 && aR > n - Math.max(4, Math.round(n / 5))) weak.push('득점 적은 쪽 ' + (n + 1 - aR) + '번째 · 경기당 ' + gfp.toFixed(1));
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
          if (!strong.length && op && +op.played > 0 && +op.played < 4) strong.push('시즌 초반 ' + op.played + '경기 · 경기당 ' + gfp.toFixed(1) + '골 (아직 본 경기가 적어요)');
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
    return { g: g, ed: ed, E: E, headline: headline, sub: sub, lead: lead, star: star, oppStar: oppStar, inForm: inForm, hurt: d.injuries || [], miles: miles, xi: xi, xiSay: XN.xiSay, formation: Y.formNow(XN) || '',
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
      hope: [dayWord(d, g) + ' ' + opp + '전 직관 간다!!', s + ' 오늘도 한 골 부탁해', '이 분위기면 무조건 이긴다'],
      worry: ['수비 라인 너무 불안한데…', '부상자 복귀 언제야', opp + ' 상대로 비기기만 해도 다행'],
      taunt: [opp + ' 팬들 ' + dayWord(d, g) + ' 조용해질 듯', '더비는 이기는 게 전부다', dayWord(d, g) + ' 시내 술집은 우리 차지'],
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
          + '<b>' + esc(shortName(x.name)) + '</b><small>' + esc(fmtPos642(x.pos) || '') + '</small></div>';
    }
    // v5.21: the same placement as every other 야고비 pitch (FM's own sides, lopsided shapes kept). Old layout below as fallback.
    var PH = 0, XR = null; try { XR = Y.xiLayout ? Y.xiLayout(P.xi, function (x) { return x; }) : null; } catch (e) { XR = null; }
    if (XR && XR.length) {
      var nR = XR.length; keys = [];
      // np-xi-tall-v1 (jacob 12-11 '선발 포메 세로 길이 좀 늘리자 겹쳐서 안 보이는 부분이 많다'): the pitch grows with the number of rows
      //   (≥ 76 px a row) and the top/bottom rows keep the whole card (face + badges + name + position) inside the frame
      //   a row with a deeper player (lone DM under a CM) gets an extra 0.6 row of room below it, so he never sits on the back line
      var U = [], u = 0; XR.forEach(function (row, ri) { U.push(u); var dpR = row.some(function (q) { return q.deep; }); u += (ri < nR - 1 ? 1 : 0) + (dpR && ri < nR - 1 ? .6 : 0); });
      PH = Math.max(420, 84 + u * 78); var pT = 44 / PH * 100, pB = 40 / PH * 100, uH = u > 0 ? (100 - pT - pB) / u : 0;
      XR.forEach(function (row, ri) { var top0 = nR > 1 ? pT + U[ri] * uH : 50; lines['r' + ri] = row.map(function (q) { return [q.it, q.x, top0 + (q.deep ? .6 * uH : 0)]; }); keys.push('r' + ri); });
    }
    keys.forEach(function (k, li) {
      if (XR && XR.length) { lines[k].forEach(function (q) { emit(q[0], q[1], q[2]); }); return; }
      if (!PH) PH = Math.max(420, 36 + n * 78); var fT = 44 / PH * 100, fB = 40 / PH * 100;
      var row = lines[k], top = n > 1 ? (100 - fB) - li * ((100 - fT - fB) / (n - 1)) : 50;
      var L = row.filter(function (x) { return posSide(x.pos) === 'L'; }), R = row.filter(function (x) { return posSide(x.pos) === 'R'; }), C = row.filter(function (x) { return posSide(x.pos) === 'C'; });
      C.sort(function (a, b) { return b.i - a.i; });
      var place = [];
      L.forEach(function (x, j) { place.push([x, 12 + j * 8]); }); R.forEach(function (x, j) { place.push([x, 88 - j * 8]); });
      var lo = L.length ? 32 : 22, hi = R.length ? 68 : 78;
      C.forEach(function (x, j) { place.push([x, C.length === 1 ? 50 : lo + (hi - lo) * j / (C.length - 1)]); });
      place.forEach(function (q) { emit(q[0], q[1], top); });
    });
    return '<div class="np-pitch"' + (PH ? ' style="height:' + PH + 'px"' : '') + '><i class="np-pbox t"></i><i class="np-pbox b"></i><i class="np-pmid"></i>' + out + '</div>';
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
  // np-v3 (jacob 12-11 "너무 어지럽다 읽기"): one reading order per page — headline → lede → a key strip → two calm columns.
  //   1면: 승부 예측 · 예상 스코어 · 순위 띠 / 예상 선발 | '알아 둘 것' 한 목록 (맞대결 · 요즘 폼 · 결장 · 걸린 기록)
  //   2면: 상대 분석 | 우리 vs 상대 / 순위표 | 맞대결 · 홈 성적 / 최근 6경기 | 전문가 예상 / 팬 반응 · 단신 (접힘)
  //   한 가지 머리 모양(이모지 없음), 줄 모양 하나(얼굴 · 이름 · 설명 · 오른쪽 숫자), 본문 14px 이상, 작은 % 줄 없음.
  function wiLine(wi, d) {
    if (!wi) return '';
    var so = null; try { so = Y.sameOut ? Y.sameOut(d, [wi.W + '위', wi.D + '위', wi.L + '위']) : (wi.W === wi.D && wi.D === wi.L ? { v: wi.W + '위' } : null); } catch (e) { so = null; }   // same-out-v1 helper (6 thread)
    if (so) return '<div class="np3-wi one"><b>' + esc(so.v) + '</b><span>결과와 상관없이' + (so.sure ? ' · ' + esc(so.sure) : '') + '</span></div>';
    return '<div class="np3-wi">' + [['W', '이기면'], ['D', '비기면'], ['L', '지면']].map(function (k) { return '<span class="' + k[0].toLowerCase() + '"><small>' + k[1] + '</small><b>' + wi[k[0]] + '위</b></span>'; }).join('') + '</div>';
  }
  function row3(face, name, detail, val, cls, pid) {
    return '<div class="np3-r' + (cls ? ' ' + cls : '') + '"' + (pid ? ' data-pid="' + esc(pid) + '"' : '') + '>' + face + '<span><b>' + name + '</b>' + (detail ? '<small>' + detail + '</small>' : '') + '</span>' + (val != null && val !== '' ? '<em>' + val + '</em>' : '') + '</div>';
  }
  function faceOf(m, own) { return m && m.id != null ? Y.faceHtml(m.id, m.name, 'np-mf', own ? 'me' : undefined) : '<i class="np-mf nf">' + esc(shortName(m && m.name || '?').slice(0, 1)) + '</i>'; }
  function box3(t, small, body, cls) { return '<section class="np3-box' + (cls ? ' ' + cls : '') + '"><h4>' + esc(t) + (small ? ' <small>' + esc(small) + '</small>' : '') + '</h4>' + body + '</section>'; }
  function html(d) {
    var P = build(d); if (!P) return '';
    var g = P.g, E = P.E, oi = P.oppInfo, o = P.odds, wx = weatherNow(d), sq = {}; (d.squad || []).forEach(function (p) { if (p && p.name) sq[p.name] = p; });
    css3();
    var mast = '<div class="np-mast"><span class="np-tag">' + esc(tagOf(E, d, g)) + '</span><b>' + esc(E.name) + '</b><span>' + esc(Y.md(d.gameDate)) + ' · ' + dayWord(d, g) + ' ' + (g.home ? '홈' : '원정') + ' ' + esc(g.opp) + '전' + (wx ? ' · ' + wx.icon + ' ' + esc(wx.label) : '') + '</span></div>';
    var v = myVote(d, g), wi = whatIf(d, g);
    // ── the key strip: three answers a reader wants first ──
    var K1 = '<div class="np3-k"><small>경기 장소</small><b>' + (g.home ? '홈' : '원정') + '</b><span class="np3-kx">' + esc(g.comp || '') + '</span></div>';
    var K2 = '<div class="np3-k"><small>예상 스코어</small>' + (o ? '<b>' + esc(o.score) + '</b><span class="np3-kx">xG ' + o.xg.toFixed(2) + ' : ' + o.xga.toFixed(2) + '</span>' : '<b>–</b>') + '<div class="np-vbtn np3-vote"><span>내 예상</span>' + [['W', '승'], ['D', '무'], ['L', '패']].map(function (x) { return '<button type="button" data-npvote="' + x[0] + '" class="' + (v === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div></div>';
    var K3 = '<div class="np3-k"><small>' + (wi ? '경기 뒤 순위' : '지금') + '</small>' + (wi ? wiLine(wi, d) : P.me && +P.me.played ? '<b>' + P.me.pos + '<i>위</i></b><span class="np3-kx">승점 ' + P.me.points + '</span>' : '<b>–</b>') + (wi && P.me ? '<span class="np3-kx">지금 ' + P.me.pos + '위 · 승점 ' + P.me.points + '</span>' : '') + '</div>';
    var KEY = '<div class="np3-key">' + K1 + K2 + K3 + '</div>';
    // ── '알아 둘 것': one list, one row shape ──
    var oMen = oppMenAll(d, g), oKey = oMen[0] ? { name: oMen[0].name, id: oMen[0].id, rating: oMen[0].avg, goals: oMen[0].g, n: oMen[0].n } : P.oppStar;
    var L = [];
    var vs = [];
    if (P.star) vs.push(row3(faceOf(P.star, 1), esc(Y.cleanName(P.star.name)), (+P.star.goals || 0) + '골 ' + (+P.star.assists || 0) + '도움 · ' + (+P.star.apps || 0) + '경기', +P.star.rating ? (+P.star.rating).toFixed(2) : '', 'us', P.star.name));
    if (oKey) vs.push(row3(faceOf(oKey), esc(Y.cleanName(oKey.name)), esc(g.opp) + (oKey.n ? ' · 맞대결 ' + oKey.n + '경기' : '') + (oKey.goals ? ' · ' + oKey.goals + '골' : ''), +oKey.rating ? (+oKey.rating).toFixed(1) : '', 'them'));
    if (vs.length) L.push('<h5>핵심 맞대결</h5>' + vs.join(''));
    if (P.inForm.length) L.push('<h5>요즘 폼 <small>평점</small></h5>' + P.inForm.slice(0, 3).map(function (p) { return row3(faceOf(p, 1), esc(shortName(p.name)), (+p.goals || 0) + '골 ' + (+p.assists || 0) + '도움', '<i class="np-badge ' + Y.rtClass(p.rating) + '">' + (+p.rating).toFixed(2) + '</i>', '', p.name); }).join(''));
    L.push('<h5>부상 · 결장 <small>' + P.hurt.length + '명</small></h5>' + (P.hurt.length ? P.hurt.slice(0, 3).map(function (x) { var p = sq[x.player] || { name: x.player }; return row3(faceOf(p, 1), esc(shortName(x.player)), esc(x.what || ''), esc(x.duration || ''), 'hurt', x.player); }).join('') + (P.hurt.length > 3 ? '<p class="np3-more1">그 밖에 ' + P.hurt.slice(3).map(function (x) { return esc(shortName(x.player)); }).join(', ') + '</p>' : '') : '<p class="np3-dim">빠지는 선수 없이 완전체</p>'));
    if (P.miles.length) L.push('<h5>걸린 기록</h5>' + P.miles.slice(0, 3).map(function (m) { return row3(faceOf(m.p, 1), esc(shortName(m.p.name)), esc(m.t), '', 'np3-mile', m.p.name); }).join(''));
    var facts = [g.comp || '', P.crowd || '', wx && wx.record ? '이 날씨에 ' + wx.record : ''].filter(Boolean);
    var KNOW = box3('알아 둘 것', '', L.join(''), 'np3-know');
    var XI = box3('예상 선발', P.formation + ' · ' + (P.xiSay || '자주 쓴 선발'), pitchHtml(P, d), 'np3-xi');
    var left = '<section class="np-page np-l np3">' + mast
      + '<h1 class="np-h1">' + esc(P.headline) + '</h1><p class="np-sub">' + esc(P.sub) + '</p><p class="np-lead np3-lead">' + esc(P.lead) + '</p>'
      + KEY + '<div class="np3-cols">' + XI + KNOW + '</div>'
      + '<p class="np3-facts">' + facts.map(esc).join(' · ') + '</p>'
      + '<p class="np-foot">가상 신문 · 게임 화면에 보이는 정보로만 만들어요 · 선수를 누르면 정보가 열려요</p></section>';
    // ── page 2 ──
    var op = P.op, rk = oppRanks(d, op), tips = op ? oppTips(d, g, op, rk) : [];
    var OPP = box3('상대 분석', op?.played ? op.pos + '위 / ' + rows(d).length : '', (op ? '<div class="np3-oh">' + Y.clubLogo(op.logo != null ? op.logo : g.logo) + '<b>' + esc(g.opp) + '</b><span>' + op.won + '승 ' + op.drawn + '무 ' + op.lost + '패 · 승점 ' + op.points + '</span>' + formChips(op.form) + '</div>'
      + '<div class="np3-tiles"><span><b>' + (op.gf / Math.max(1, op.played)).toFixed(2) + '</b><small>경기당 득점' + (rk.att ? ' · ' + rk.att + '위' : '') + '</small></span><span><b>' + (op.ga / Math.max(1, op.played)).toFixed(2) + '</b><small>경기당 실점' + (rk.def ? ' · 적은 순 ' + rk.def + '위' : '') + '</small></span><span><b>' + ((+op.gd || 0) > 0 ? '+' : '') + (+op.gd || 0) + '</b><small>득실차</small></span></div>' : '<p class="np3-dim">리그 밖 상대라 순위표 정보가 없어요.</p>')
      + (oi && (oi.strong.length || oi.weak.length) ? '<div class="np3-sw">' + (oi.strong.length ? oi.strong.slice(0, 2).map(function (x) { return '<p class="s"><i>강점</i>' + esc(x) + '</p>'; }).join('') : '<p class="s"><i>강점</i>뚜렷한 강점 없음</p>') + (oi.weak.length ? oi.weak.slice(0, 2).map(function (x) { return '<p class="k"><i>약점</i>' + esc(x) + '</p>'; }).join('') : '<p class="k"><i>약점</i>뚜렷한 약점 없음</p>') + '</div>' : '')
      + (tips.length ? '<p class="np3-tip">' + esc(tips[0][1]) + '</p>' : ''));
    var CMP = box3('우리 vs ' + g.opp, '이번 시즌 리그', (cmpBars(P.me, op, g.home) || '<p class="np3-dim">두 팀 모두 리그 기록이 있어야 비교돼요.</p>')
      + (d.ai && d.ai.nextMatch && d.ai.nextMatch.text && (!d.ai.nextMatch.about || d.ai.nextMatch.about === g.opp || (Y.aiFor && Y.aiFor(d, 'next') && ((d.next || [])[0] || {}).opp === g.opp)) ? '<div class="np-aipv"><span class="ai-badge sm">AI</span><b>' + esc(d.ai.nextMatch.title || 'AI 프리뷰') + '</b><p>' + esc(d.ai.nextMatch.text) + '</p></div>' : ''));
    var AIP = ''; try { AIP = Y.mods.ai && Y.mods.ai.preview ? Y.mods.ai.preview(d, g, P) : ''; } catch (e) { AIP = ''; }
    var meets = meetAll(d, g), mw = meets.filter(function (m) { return m.res === 'w'; }).length, md = meets.filter(function (m) { return m.res === 'd'; }).length, ml = meets.filter(function (m) { return m.res === 'l'; }).length;
    var wdl = function (w, dd, l, note) { return '<div class="np3-wdl"><span class="w"><b>' + w + '</b>승</span><span class="d"><b>' + dd + '</b>무</span><span class="l"><b>' + l + '</b>패</span>' + (note ? '<em>' + note + '</em>' : '') + '</div>'; };
    var side = (d.recent || []).filter(function (m) { return !!m.home === !!g.home && m.res; }), sw = side.filter(function (m) { return m.res === 'W'; }).length, sd = side.filter(function (m) { return m.res === 'D'; }).length, sl = side.filter(function (m) { return m.res === 'L'; }).length;
    var sgf = side.reduce(function (a, m) { return a + (+m.gf || 0); }, 0), sga = side.reduce(function (a, m) { return a + (+m.ga || 0); }, 0);
    var H2H = box3(P.rival ? '라이벌전 역사' : '맞대결 기록', P.rival ? (P.rival.subtitle || '더비') + ' 통산' : meets.length ? '야고비가 본 경기' : '',
      (P.rival ? wdl(P.rival.won, P.rival.drawn, P.rival.lost, P.rival.gf + '득 ' + P.rival.ga + '실') : meets.length ? wdl(mw, md, ml) : '<p class="np3-dim">이번이 첫 맞대결이에요.</p>')
      + (meets.length ? '<div class="np3-ml">' + meets.slice(0, 4).map(function (m) { return '<div class="' + m.res + '"><i>' + ({ w: '승', d: '무', l: '패' }[m.res] || '–') + '</i><span>' + esc(Y.md(m.date)) + ' · ' + (m.home ? '홈' : '원정') + '</span><b>' + m.gf + '-' + m.ga + '</b></div>'; }).join('') + '</div>' : '')
      + (side.length ? '<h5>' + (g.home ? '우리 홈' : '우리 원정') + ' 성적 <small>최근 ' + side.length + '경기 · ' + sgf + '득 ' + sga + '실</small></h5>' + wdl(sw, sd, sl) : '')
      + (oMen.length ? '<h5>주의할 선수 <small>맞대결 평점</small></h5>' + oMen.slice(0, 3).map(function (m) { return row3(faceOf(m), esc(Y.cleanName(m.name)), m.n + '경기' + (m.g ? ' · ' + m.g + '골' : '') + (m.a ? ' · ' + m.a + '도움' : ''), '<i class="np-badge ' + Y.rtClass(m.avg) + '">' + m.avg.toFixed(1) + '</i>'); }).join('') : ''));
    var TBL = box3('순위표 주변', '', (P.around.length ? '<table class="np-tbl np3-tbl"><tr class="hd"><td>#</td><td>팀</td><td>득실</td><td>최근 5</td><td>승점</td></tr>' + P.around.map(function (r) { return '<tr class="' + (r.mine ? 'me' : r.team === g.opp ? 'op' : '') + '"><td>' + r.pos + '</td><td>' + Y.clubLogo(r.logo) + esc(r.team) + '</td><td>' + ((+r.gd || 0) > 0 ? '+' : '') + (+r.gd || 0) + '</td><td>' + formChips(r.form) + '</td><td><b>' + r.points + '</b></td></tr>'; }).join('') + '</table>' : '<p class="np3-dim">순위표가 아직 없어요.</p>'));
    try { var lgM = Y.mods.lgbook, lgS = lgM && lgM.full(d, g.opp); if (lgS) H2H = H2H.replace(/(<\/h4>|<\/header>)/, '$1<p class="np3-lg">' + esc(lgS) + '</p>'); } catch (e) { }   // lgbook-v1
    var FORM = box3('최근 6경기', '막대 = 골 · 점 = xG', formGraph(d));
    var PUND = P.takes.length ? box3('전문가 예상', '정확한 스코어 3점 · 승무패 1점', P.takes.map(function (t) { return '<div class="np3-tk ' + t.res + (t.guest ? ' guest' : '') + '"><span><b>' + esc(t.name) + (t.guest ? ' <em>게스트</em>' : '') + '</b><small>' + esc(t.line) + '</small></span><strong>' + t.gf + '-' + t.ga + '</strong></div>'; }).join('')
      + (P.board.length && P.board[0].pts > 0 ? '<p class="np3-board">시즌 1위 ' + esc(Y.PUNDITS[P.board[0].i].name) + ' ' + P.board[0].pts + '점' + P.board.slice(1, 3).map(function (b) { return ' · ' + esc(Y.PUNDITS[b.i].name) + ' ' + b.pts + '점'; }).join('') + '</p>' : '')) : '';
    var MORE = (P.fans.length || P.briefs.length) ? '<details class="np3-fold"><summary>팬 반응 · 단신 <small>' + (P.fans.length + P.briefs.length) + '개</small></summary><div class="np3-fans">' + P.fans.map(function (f) { return '<p><b>' + esc(f.h) + '</b> ' + esc(f.t) + ' <small>♥ ' + f.likes + '</small></p>'; }).join('') + P.briefs.map(function (b) { return '<p><b>' + esc(b.k) + '</b> ' + esc(b.t) + '</p>'; }).join('') + '</div></details>' : '';
    var right = '<section class="np-page np-r np3"><div class="np-mast sm"><b>' + esc(E.name) + '</b><span>2면 · 상대 분석 · 프리뷰</span></div>'
      + '<div class="np3-cols">' + OPP + CMP + '</div>'
      + (AIP ? box3('AI 프리뷰 기사', '', AIP, 'np3-ai') : '')
      + '<div class="np3-cols">' + TBL + H2H + '</div>'
      + '<div class="np3-cols">' + FORM + PUND + '</div>' + MORE + '</section>';
    return '<div class="np-spread v2 v3 ' + E.cls + '" data-np="' + esc(gid(g)) + '">' + left + '<i class="np-fold"></i>' + right + '</div>';
  }
  function css3() {
    if (document.getElementById('np3css')) return;
    var st = document.createElement('style'); st.id = 'np3css';
    st.textContent = [
      '.np-spread.v3{--np3-l:rgba(0,0,0,.16);--np3-l2:rgba(0,0,0,.09)}.np-spread.v3.ed-euro{--np-dim:#b4c0dc;--np3-l:rgba(255,255,255,.22);--np3-l2:rgba(255,255,255,.12)}.np3-xi .np-pr,.np3-xi .np-pg,.np3-xi .np-pitch small{font-size:11px!important}.np-spread.v3.ed-euro .np-pp b{color:#14203a}.np-spread.v3.ed-euro .np-pp .np-pg{color:#14203a}.np-spread.v3.ed-euro .np3-tk span b em{color:#14203a}',
      '.np-spread.v3 .np3{font-family:system-ui,"Pretendard",sans-serif;font-size:14px;line-height:1.5}',
      '.np-spread.v3 .np3-lead{font-size:16px;line-height:1.65;margin-bottom:14px}',
      '.np3-key{display:grid;grid-template-columns:1.2fr 1fr 1fr;border-top:2px solid var(--np-ink);border-bottom:1px solid var(--np-rule);margin:0 0 16px}',
      '.np3-k{padding:10px 14px 12px;display:flex;flex-direction:column;gap:3px;min-width:0}.np3-k+.np3-k{border-left:1px solid var(--np3-l)}',
      '.np3-k>small{font-size:12px;font-weight:700;color:var(--np-dim);letter-spacing:.02em}',
      '.np3-k>b{font:900 40px/1 Georgia,"Yagobi Paper Serif",serif;color:var(--np-ink);letter-spacing:-.02em}.np3-k>b i{font-style:normal;font-size:20px;margin-left:2px}',
      '.np3-kx{font-size:13px;color:var(--np-dim)}',
      '.np3-bar{display:flex;height:8px;border-radius:2px;overflow:hidden;margin-top:6px;background:var(--np3-l2)}.np3-bar i{display:block}.np3-bar .w{background:var(--uic5_11_1, #2e7d4f)}.np3-bar .d{background:var(--uin30, #b9ad8c)}.np3-bar .l{background:var(--uic1_10_2, #b3261e)}',
      '.np3-bl{display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;color:var(--np-dim)}',
      '.np3-vote{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:auto;padding-top:8px}.np3-vote>span{flex:0 0 100%;font-size:12.5px;color:var(--np-dim);white-space:nowrap}.np3-vote button{min-width:38px;padding:4px 8px;font-size:13px}',
      '.np3-wi{display:flex;gap:10px;margin-top:2px;white-space:nowrap}.np3-wi span{display:flex;flex-direction:column}.np3-wi small{font-size:12px;color:var(--np-dim)}.np3-wi b{font:900 26px/1.05 Georgia,"Yagobi Paper Serif",serif}.np3-wi .w b{color:var(--uic5_11_1, #2e7d4f)}.np3-wi .l b{color:var(--uic1_10_2, #b3261e)}',
      '.np3-wi.one{flex-direction:column;gap:0}.np3-wi.one b{font-size:40px}.np3-wi.one span{font-size:13px;color:var(--np-dim)}',
      '.np3-cols{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-bottom:14px;align-items:start}',
      '.np3-box h4{margin:0 0 8px;padding-bottom:5px;border-bottom:1px solid var(--np-ink);font-size:14px;font-weight:800;letter-spacing:.01em;color:var(--np-ink)}.np3-box h4 small{font-weight:600;font-size:12px;color:var(--np-dim);margin-left:4px}',
      '.np3-box h5{margin:12px 0 4px;font-size:12.5px;font-weight:800;color:var(--np-acc)}.np3-box h5:first-of-type{margin-top:0}.np3-box h5 small{font-weight:600;color:var(--np-dim);margin-left:4px}',
      '.np3-r{display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:10px;align-items:center;padding:5px 0;border-bottom:1px solid var(--np3-l2);cursor:default}.np3-r[data-pid]{cursor:pointer}',
      '.np3-r .np-mf{width:30px;height:30px}.np3-r span{min-width:0}.np3-r span b{display:block;font-size:14.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.np3-r span small{display:block;font-size:12.5px;color:var(--np-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.np3-r>em{font-style:normal;font-weight:800;font-size:14px;white-space:nowrap}.np3-r.hurt>em{color:var(--uic1_10_2, #b3261e);font-size:13px}.np3-r.them span b{color:var(--np-dim)}',
      '.np3-lg{margin:0 0 8px;font-size:14px;line-height:1.45;font-weight:600}.np3-dim{color:var(--np-dim);font-size:13px;margin:4px 0}.np3-more1{font-size:12.5px;color:var(--np-dim);margin:4px 0 0}',
      '.np3-xi .np-xi{max-width:100%}',
      '.np3-facts{font-size:12.5px;color:var(--np-dim);margin:2px 0 0;border-top:1px solid var(--np3-l);padding-top:6px}',
      '.np3-oh{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}.np3-oh b{font-size:17px;font-weight:900}.np3-oh span{font-size:13px;color:var(--np-dim)}.np3-oh .np-form{margin-left:auto}',
      '.np3-tiles{display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid var(--np3-l);border-bottom:1px solid var(--np3-l);margin-bottom:8px}.np3-tiles span{padding:6px 8px;display:flex;flex-direction:column}.np3-tiles span+span{border-left:1px solid var(--np3-l)}.np3-tiles b{font:900 24px/1.1 Georgia,"Yagobi Paper Serif",serif}.np3-tiles small{font-size:12px;color:var(--np-dim)}',
      '.np3-sw p{margin:3px 0;font-size:13.5px}.np3-sw i{font-style:normal;font-size:11.5px;font-weight:800;padding:0 6px;border-radius:2px;margin-right:6px;color:#fff}.np3-sw .s i{background:var(--uic5_11_1, #2e7d4f)}.np3-sw .k i{background:var(--uic1_10_2, #b3261e)}',
      '.np3-tip{font-size:13px;margin:6px 0 0;color:var(--np-ink);font-weight:700}',
      '.np3-wdl{display:flex;align-items:baseline;gap:14px;margin:2px 0 6px}.np3-wdl span{font-size:13px;color:var(--np-dim)}.np3-wdl b{font:900 24px Georgia,"Yagobi Paper Serif",serif;color:var(--np-ink);margin-right:2px}.np3-wdl .w b{color:var(--uic5_11_1, #2e7d4f)}.np3-wdl .l b{color:var(--uic1_10_2, #b3261e)}.np3-wdl em{font-style:normal;font-size:12.5px;color:var(--np-dim);margin-left:auto}',
      '.np3-ml div{display:grid;grid-template-columns:24px 1fr auto;gap:8px;align-items:center;padding:3px 0;font-size:13.5px;border-bottom:1px solid var(--np3-l2)}.np3-ml i{font-style:normal;font-size:11.5px;font-weight:800;text-align:center;color:#fff;border-radius:2px;background:var(--uin24, #8a8170)}.np3-ml .w i{background:var(--uic5_11_1, #2e7d4f)}.np3-ml .l i{background:var(--uic1_10_2, #b3261e)}.np3-ml b{font-variant-numeric:tabular-nums}',
      '.np3-tbl{width:100%;font-size:13.5px}.np3-tbl td{padding:5px 4px;font-variant-numeric:tabular-nums}.np3-tbl td:nth-child(3),.np3-tbl td:nth-child(5){text-align:right}.np3-tbl td:nth-child(4){text-align:center}',
      '.np3-tk{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:5px 0;border-bottom:1px solid var(--np3-l2)}.np3-tk span b{display:block;font-size:14px;font-weight:800}.np3-tk span b em{font-style:normal;font-size:11px;background:var(--np-acc);color:#fff;padding:0 5px;border-radius:2px;margin-left:4px}.np3-tk span small{display:block;font-size:12.5px;color:var(--np-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.np3-tk strong{font:900 20px Georgia,"Yagobi Paper Serif",serif;font-variant-numeric:tabular-nums}',
      '.np3-board{font-size:12.5px;color:var(--np-dim);margin:6px 0 0}',
      '.np3-fold{border-top:1px solid var(--np-ink);padding-top:6px}.np3-fold summary{cursor:pointer;font-size:14px;font-weight:800;color:var(--np-ink)}.np3-fold summary small{font-weight:600;color:var(--np-dim);margin-left:4px}.np3-fans{columns:2;column-gap:18px;margin-top:6px}.np3-fans p{margin:0 0 6px;font-size:13.5px;break-inside:avoid}.np3-fans b{color:var(--np-acc)}.np3-fans small{color:var(--np-dim)}',
      '@media (max-width:1400px){.np3-tbl td:nth-child(4),.np3-tbl tr.hd td:nth-child(4){display:none}.np3-k{padding:10px 10px 12px}}',
      '@media (max-width:1100px){.np3-cols{grid-template-columns:1fr}.np3-key{grid-template-columns:1fr 1fr}.np3-key .np3-k:first-child{grid-column:1/-1;border-bottom:1px solid var(--np3-l)}.np3-key .np3-k:nth-child(2){border-left:0}.np3-fans{columns:1}}'
    ].join('');
    document.head.appendChild(st);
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
      if (b) { var v = Y.loadJson(voteKey(d), {}) || {}; v[gid(g)] = b.getAttribute('data-npvote'); Y.saveJson(voteKey(d), v); ov.querySelectorAll('[data-npvote]').forEach(function (x) { x.classList.toggle('on', x === b); }); var bx = b.closest('.np-box'), p = bx && bx.querySelector('.np-vbtn + .np-dim'); if (p) p.textContent = '내 예상이 저장됐어요. 경기 후 칼럼에서 맞혔는지 알려줘요.'; return; }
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
    if (g) { var dt = daysTo(d, g); if (dt != null && dt >= 0 && dt <= 1 && !A['p' + gid(g)] && !NP_ONCE['p' + gid(g)]) { A['p' + gid(g)] = 1; NP_ONCE['p' + gid(g)] = 1; /* qa523c-v1 */ ch = true; if (Y.popOn('paper')) toastOpen('📰', tagOf(EDITIONS[editionOf(d, g)], d, g) + ' 도착', dayWord(d, g) + ' ' + g.opp + '전 · 눌러서 신문 펼치기', function () { open(Y.state.data || d); }, { game: gid(g), preview: true }); } }
    var last = (d.recent || [])[0];
    if (last && last.date && !A['c' + last.date + '|' + last.opp] && !NP_ONCE['c' + last.date + '|' + last.opp]) {
      var first = !A.init; A['c' + last.date + '|' + last.opp] = 1; NP_ONCE['c' + last.date + '|' + last.opp] = 1; ch = true;   // qa523c-v1
      if (!first && Y.popOn('paper')) {
        var v = (Y.loadJson(voteKey(d), {}) || {})[last.date + '|' + last.opp], hit = v ? (v === last.res ? ' · 내 예상 적중 🎯' : ' · 내 예상은 빗나감') : '';
        toastOpen('✍️', '칼럼 도착', last.opp + '전 ' + last.gf + '-' + last.ga + hit + ' · 누가 맞혔는지 확인', function () { Y.go('story'); }, { game: gid(last) });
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
    A.list.push({ id: id, date: g.date, opp: g.opp, ed: P.ed, tag: tagOf(E, d, g), name: E.name, hl: String(P.headline || '').slice(0, 80), sub: String(P.sub || '').slice(0, 120), season: d.season || '' });
    if (A.list.length > 150) A.list = A.list.slice(-150);
    Y.saveJson(K, A);
  }
  function toastOpen(icon, title, text, fn, item, replay) {
    if (!replay && item && Y.miniHold && Y.miniHold(icon, title, text, 'story', {
      id: (item.preview ? 'p' : 'c') + item.game,
      valid: function (d) {
        if (!Y.popOn('paper')) return false;
        if (!item.preview) return gid((d.recent || [])[0]) === item.game;
        var g = nextGame(d), dt = daysTo(d, g), last = (d.recent || [])[0];
        return gid(last) !== item.game && gid(g) === item.game && dt != null && dt >= 0 && dt <= 1 &&
          !(Y.loadJson(Y.saveKey(d, 'npseen'), {}) || {})[item.game];
      },
      show: function () { toastOpen(icon, title, text, fn, item, true); }
    })) return;

    var t = Y.el('<div class="np-toast" role="button" tabindex="0"><i>' + icon + '</i><div><b>' + esc(title) + '</b><span>' + esc(text) + '</span></div><button type="button" class="np-tx" aria-label="닫기">✕</button></div>').firstChild;
    var tk9 = icon + title + '|' + text, bx9 = (Y.toastStack && Y.toastStack()) || document.body; t.setAttribute('data-tk', tk9); [].slice.call(bx9.querySelectorAll('.np-toast')).forEach(function (o) { if (o.getAttribute('data-tk') === tk9) o.remove(); });   // qa523c-v1
    if (replay) t.__noted = true;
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
  function formWords(f) {   // nm-form-v1 (GPT idea 7): '1승 4무' reads faster than five small grey chips
    f = String(f || '').replace(/[^WDL]/g, '').slice(-5); if (!f) return '';
    var c = function (k) { return (f.match(new RegExp(k, 'g')) || []).length; }, w = c('W'), dr = c('D'), l = c('L');
    return '<span class="oc-n"><b>' + [w ? w + '승' : '', dr ? dr + '무' : '', l ? l + '패' : ''].filter(Boolean).join(' ') + '</b>최근 ' + f.length + '경기</span>';
  }
  function oppCard(d, g) {
    var P = build(d, g); if (!P) return '';
    var oi = P.oppInfo, g = P.g;
    if (!oi) return '<p class="oc-empty">상대 정보가 아직 없어요. 순위표나 맞대결 기록이 생기면 채워져요.</p>';
    var row = oi.row;
    return '<div class="oc">'
      + (row && +row.played===0 ? '<div class="oc-top"><b>개막 전</b></div>' : row ? '<div class="oc-top"><span class="oc-pos"><b>' + row.pos + '위</b>승점 ' + row.points + '</span>' + formWords(row.form) + '<span class="oc-n"><b>' + ((+row.gf || 0) / Math.max(1, +row.played || 0)).toFixed(1) + '</b>경기당 득점</span><span class="oc-n"><b>' + ((+row.ga || 0) / Math.max(1, +row.played || 0)).toFixed(1) + '</b>경기당 실점</span></div>' : '')
      + '<div class="oc-sw"><div class="good"><h5>강점</h5>' + (oi.strong.length ? oi.strong.map(function (x) { return '<p>▲ ' + esc(x) + '</p>'; }).join('') : '<p class="oc-none">⚖️ 뚜렷한 강점 없음</p>') + '</div><div class="bad"><h5>약점</h5>' + (oi.weak.length ? oi.weak.map(function (x) { return '<p>▼ ' + esc(x) + '</p>'; }).join('') : '<p class="oc-none">🛡️ 뚜렷한 약점 없음</p>') + '</div></div>'
      + (oi.men.length ? '<div class="oc-men"><h5>주의할 선수</h5>' + oi.men.map(function (m) { return '<span><b>' + esc(Y.cleanName(m.name)) + '</b><i class="oc-rt ' + Y.rtClass(m.rating) + '">' + (+m.rating ? (+m.rating).toFixed(1) : '-') + '</i></span>'; }).join('') + '</div>' : '')
      + '<p class="oc-foot">게임 화면에 보이는 순위표와 지난 맞대결 기록으로만 봐요 · 상대 포메이션은 게임이 미리 보여주지 않아서 빼요 · <button type="button" class="linkish" data-npopen="1">📰 신문으로 크게 보기</button></p></div>';
  }
  Y.mods.paper = { oppCard: oppCard, open: open, tick: tick, html: html, build: build, editionOf: editionOf, isDerby: isDerby, columnLine: columnLine, EDITIONS: EDITIONS };
})();
