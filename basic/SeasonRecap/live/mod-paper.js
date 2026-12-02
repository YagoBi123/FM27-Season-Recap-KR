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
  function oppRow(d, g) { return rows(d).filter(function (r) { return r.team === g.opp; })[0] || null; }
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
  function build(d) {
    var g = nextGame(d); if (!g) return null;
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
    var xi = (d.lineup || []).filter(function (x) { return x && x.name; }).slice(0, 11).map(function (x) { return { name: x.name, id: x.id, pos: x.pos, line: x.line, out: hurt.indexOf(x.name) >= 0 }; });
    // opponent read: numbers they show in the table and in our last meeting
    var oppInfo = null;
    if (op || rec) {
      var pl = op ? Math.max(1, +op.played || 0) : 1, weak = [], strong = [];
      if (op) {
        var gfp = (+op.gf || 0) / pl, gap2 = (+op.ga || 0) / pl;
        if (gap2 >= 1.5) weak.push('수비가 흔들려요 · 경기당 실점 ' + gap2.toFixed(1));
        if (gfp <= 1) weak.push('골이 잘 안 나와요 · 경기당 득점 ' + gfp.toFixed(1));
        if (gfp >= 2) strong.push('공격력이 강해요 · 경기당 득점 ' + gfp.toFixed(1));
        if (gap2 <= 0.8) strong.push('수비가 단단해요 · 경기당 실점 ' + gap2.toFixed(1));
        var lf = String(op.form || '').slice(-3); if (/LL/.test(lf)) weak.push('최근 흐름이 나빠요 (' + lf.replace(/W/g, '승').replace(/L/g, '패').replace(/D/g, '무') + ')');
        if (/WWW/.test(String(op.form || '').slice(-3))) strong.push('최근 3연승 중');
      }
      if (rec) {
        var mh2 = rec.mineHome != null ? rec.mineHome : rec.home === d.club, S2 = (mh2 ? rec.aStats : rec.hStats) || {};
        if (+S2.TotalPossession >= 55) strong.push('지난 맞대결 점유율 ' + S2.TotalPossession + '%');
        if (+S2.TotalPossession && +S2.TotalPossession <= 42) weak.push('지난 맞대결 점유율 ' + S2.TotalPossession + '% · 공을 내줘요');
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
    return { g: g, ed: ed, E: E, headline: headline, sub: sub, lead: lead, star: star, oppStar: oppStar, inForm: inForm, hurt: d.injuries || [], miles: miles, xi: xi, formation: d.formation || '',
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
  function xiHtml(P) {
    if (!P.xi.length) return '<p class="np-dim">게임에 정해진 선발이 아직 없어요.</p>';
    var lines = {}; P.xi.forEach(function (x) { (lines[x.line] = lines[x.line] || []).push(x); });
    return '<div class="np-xi">' + Object.keys(lines).sort(function (a, b) { return b - a; }).map(function (k) { return '<div>' + lines[k].map(function (x) { return '<span class="' + (x.out ? 'out' : '') + '" title="' + esc(x.pos || '') + '">' + esc(shortName(x.name)) + '</span>'; }).join('') + '</div>'; }).join('') + '</div>';
  }
  function manCard(m, side, g, op) {
    if (!m && g) return '<div class="np-man ' + side + ' team">' + Y.clubLogo(g.logo != null ? g.logo : op && op.logo) + '<b>' + esc(g.opp) + '</b><small>' + (op ? '경기당 ' + ((+op.gf || 0) / Math.max(1, +op.played || 0)).toFixed(1) + '골 · 맞대결 기록이 쌓이면 선수가 나와요' : '맞대결 기록이 쌓이면 선수가 나와요') + '</small></div>';
    if (!m) return '<div class="np-man ' + side + ' none"><b>?</b><small>기록 없음</small></div>';
    return '<div class="np-man ' + side + '">' + (m.id != null ? Y.faceHtml(m.id, m.name, 'np-face') : '<i class="np-face nf">' + esc(shortName(m.name).slice(0, 1)) + '</i>') + '<b>' + esc(Y.cleanName(m.name)) + '</b><small>'
      + (m.goals != null && m.apps != null ? (m.goals || 0) + '골 ' + (m.assists || 0) + '도움 · 평점 ' + (+m.rating ? (+m.rating).toFixed(2) : '-') : '지난 맞대결 평점 ' + (+m.rating ? (+m.rating).toFixed(1) : '-')) + '</small></div>';
  }
  function html(d) {
    var P = build(d); if (!P) return '';
    var g = P.g, E = P.E, oi = P.oppInfo;
    var mast = '<div class="np-mast"><span class="np-tag">' + esc(E.tag) + '</span><b>' + esc(E.name) + '</b><span>' + esc(Y.md(d.gameDate)) + ' · 내일 ' + (g.home ? '홈' : '원정') + ' ' + esc(g.opp) + '전</span></div>';
    var VOTE = (function () { var v = myVote(d, g); var o = P.odds; var pc = o ? [Math.round(o.win * 100), Math.round(o.draw * 100), Math.round(o.loss * 100)] : null;
      return '<div class="np-box np-vote"><h4>🗳️ 팬 예상 투표</h4><div class="np-vbtn">' + [['W', '승'], ['D', '무'], ['L', '패']].map(function (x, i) { return '<button type="button" data-npvote="' + x[0] + '" class="' + (v === x[0] ? 'on' : '') + '">' + x[1] + (pc ? '<small>' + pc[i] + '%</small>' : '') + '</button>'; }).join('') + '</div><p class="np-dim">' + (v ? '내 예상이 저장됐어요. 경기 후 칼럼에서 맞혔는지 알려줘요.' : '누르면 내 예상이 저장돼요. 퍼센트는 야고비 계산이에요.') + '</p></div>'; })();
    var FANS = '<div class="np-box np-fans"><h4>💬 경기 전 팬 반응</h4>' + P.fans.map(function (f) { return '<p class="' + f.k + '"><b>' + esc(f.h) + '</b> ' + esc(f.t) + ' <small>♥ ' + f.likes + '</small></p>'; }).join('') + '</div>';
    var left = '<section class="np-page np-l">' + mast
      + '<h1 class="np-h1">' + esc(P.headline) + '</h1><p class="np-sub">' + esc(P.sub) + '</p><p class="np-lead">' + esc(P.lead) + '</p>'
      + '<div class="np-cols">'
      + '<div class="np-box"><h4>⚔️ 핵심 맞대결</h4><div class="np-vs">' + manCard(P.star, 'us') + '<em>VS</em>' + manCard(P.oppStar, 'them', g, P.op) + '</div></div>'
      + '<div class="np-box"><h4>📋 예상 선발 <small>' + esc(P.formation) + '</small></h4>' + xiHtml(P) + '</div>'
      + '<div class="np-box"><h4>🔥 요즘 폼</h4>' + (P.inForm.length ? '<ol class="np-list">' + P.inForm.map(function (p) { return '<li><b>' + esc(Y.cleanName(p.name)) + '</b><span class="np-badge ' + Y.rtClass(p.rating) + '">' + (+p.rating).toFixed(2) + '</span></li>'; }).join('') + '</ol>' : '<p class="np-dim">기록이 더 쌓이면 나와요.</p>') + '</div>'
      + '<div class="np-box"><h4>🩹 부상 · 결장</h4>' + (P.hurt.length ? '<ul class="np-list">' + P.hurt.slice(0, 5).map(function (x) { return '<li><b>' + esc(Y.cleanName(x.player)) + '</b><span>' + esc(x.what || '') + ' · ' + esc(x.duration || '') + '</span></li>'; }).join('') + '</ul>' : '<p class="np-dim">빠지는 선수 없이 완전체.</p>') + '</div>'
      + (P.miles.length ? '<div class="np-box np-wide"><h4>🎯 걸린 기록</h4><div class="np-miles">' + P.miles.map(function (m) { return '<span><b>' + esc(Y.cleanName(m.p.name)) + '</b> ' + esc(m.t) + '</span>'; }).join('') + '</div></div>' : '')
      + '</div>'
      + (P.briefs.length ? '<div class="np-briefs">' + P.briefs.map(function (b) { return '<span><em>' + esc(b.k) + '</em>' + esc(b.t) + '</span>'; }).join('') + '</div>' : '')
      + '<div class="np-cols np-lfoot">' + VOTE + FANS + '</div>'
      + '<p class="np-foot">' + esc(P.crowd) + ' · 가상 신문 · 게임 화면에 보이는 정보로만 만들어요</p></section>';
    var oppBox = '<div class="np-box np-opp"><h4>🔍 상대 분석 · ' + esc(g.opp) + '</h4>' + (oi ? (oi.row ? '<div class="np-oprow"><span><b>' + oi.row.pos + '위</b> · 승점 ' + oi.row.points + '</span>' + formChips(oi.row.form) + '<span>득 ' + oi.row.gf + ' · 실 ' + oi.row.ga + '</span></div>' : '')
      + '<div class="np-sw"><div><h5>강점</h5>' + (oi.strong.length ? oi.strong.map(function (x) { return '<p>▲ ' + esc(x) + '</p>'; }).join('') : '<p class="np-dim">뚜렷한 강점이 안 보여요</p>') + '</div><div><h5>약점</h5>' + (oi.weak.length ? oi.weak.map(function (x) { return '<p>▼ ' + esc(x) + '</p>'; }).join('') : '<p class="np-dim">뚜렷한 약점이 안 보여요</p>') + '</div></div>'
      + (oi.men.length ? '<h5>주의할 선수 <small>지난 맞대결 평점</small></h5><div class="np-watch">' + oi.men.map(function (m) { return '<span><b>' + esc(Y.cleanName(m.name)) + '</b><i class="np-badge ' + Y.rtClass(m.rating) + '">' + (+m.rating ? (+m.rating).toFixed(1) : '-') + '</i>' + ((+m.goals) ? ' ⚽' + m.goals : '') + '</span>'; }).join('') + '</div>' : '<p class="np-dim">맞대결 기록이 쌓이면 주의할 선수가 나와요.</p>')
      : '<p class="np-dim">상대 정보가 아직 없어요.</p>') + '</div>';
    var h2h = '<div class="np-box"><h4>📜 ' + (P.rival ? '라이벌전 역사' : '지난 맞대결') + '</h4>'
      + (P.rival ? '<p class="np-rv"><b>' + esc(P.rival.subtitle || '더비') + '</b> 통산 ' + P.rival.won + '승 ' + P.rival.drawn + '무 ' + P.rival.lost + '패 · ' + P.rival.gf + '득 ' + P.rival.ga + '실</p>' + (P.rival.games || []).slice(0, 3).map(function (x) { var a = String(x).split('|'); return '<p class="np-mt ' + String(a[1] || '').toLowerCase() + '">' + esc(a[0]) + '</p>'; }).join('') : '')
      + (!P.rival ? (P.meetings.length ? P.meetings.slice(0, 4).map(function (m) { return '<p class="np-mt ' + String(m.res || '').toLowerCase() + '">' + esc(Y.md(m.date)) + ' · ' + (m.home ? '홈' : '원정') + ' · <b>' + m.gf + '-' + m.ga + '</b></p>'; }).join('') : '<p class="np-dim">이번 시즌 첫 맞대결이에요.</p>') : '') + '</div>';
    var tbl = P.around.length ? '<div class="np-box"><h4>📊 순위표 주변</h4><table class="np-tbl">' + P.around.map(function (r) { return '<tr class="' + (r.mine ? 'me' : r.team === g.opp ? 'op' : '') + '"><td>' + r.pos + '</td><td>' + esc(r.team) + '</td><td>' + formChips(r.form) + '</td><td><b>' + r.points + '</b></td></tr>'; }).join('') + '</table></div>' : '';
    var pund = P.takes.length ? '<div class="np-box np-pund"><h4>🎙️ 전문가 예상 <small>정확한 스코어 3점 · 승무패 1점</small></h4>' + P.takes.map(function (t) { return '<div class="np-take ' + t.res + (t.guest ? ' guest' : '') + '"><i>' + t.icon + '</i><div><b>' + esc(t.name) + (t.guest ? ' <em>게스트</em>' : '') + '</b><small>' + esc(t.line) + '</small></div><strong>' + t.gf + '-' + t.ga + '</strong></div>'; }).join('')
      + (P.board.length && P.board[0].pts > 0 ? '<div class="np-board">' + P.board.slice(0, 5).map(function (b, k) { var p = Y.PUNDITS[b.i]; return '<span class="' + (k === 0 ? 'lead' : '') + '">' + (k + 1) + '. ' + p.icon + ' ' + esc(p.name) + ' <b>' + b.pts + '점</b></span>'; }).join('') + '</div>' : '') + '</div>' : '';
    var right = '<section class="np-page np-r"><div class="np-mast sm"><b>' + esc(E.name) + '</b><span>2면 · 분석</span></div><div class="np-cols">' + oppBox + h2h + tbl + pund + '</div></section>';
    return '<div class="np-spread ' + E.cls + '" data-np="' + esc(gid(g)) + '">' + left + '<i class="np-fold"></i>' + right + '</div>';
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
      if (b) { var v = Y.loadJson(voteKey(d), {}) || {}; v[gid(g)] = b.getAttribute('data-npvote'); Y.saveJson(voteKey(d), v); ov.querySelectorAll('[data-npvote]').forEach(function (x) { x.classList.toggle('on', x === b); }); var p = b.closest('.np-vote').querySelector('.np-dim'); if (p) p.textContent = '내 예상이 저장됐어요. 경기 후 칼럼에서 맞혔는지 알려줘요.'; return; }
      if (e.target === ov || e.target.closest('.tw-x')) close();
    });
  }

  // ── Arrival alerts: the paper the day before, the column after the match ──
  function tick(d) {
    if (!d || !d.club) return;
    var g = nextGame(d), K = Y.saveKey(d, 'npalert'), A = Y.loadJson(K, {}) || {}, ch = false;
    document.body.classList.toggle('derby-week', !!(g && isDerby(d, g) && daysTo(d, g) != null && daysTo(d, g) >= 0 && daysTo(d, g) <= 7));
    if (g) { var dt = daysTo(d, g); if (dt != null && dt >= 0 && dt <= 1 && !A['p' + gid(g)]) { A['p' + gid(g)] = 1; ch = true; if (Y.popOn('paper')) toastOpen('📰', EDITIONS[editionOf(d, g)].tag + ' 도착', '내일 ' + g.opp + '전 · 눌러서 신문 펼치기', function () { open(d); }); } }
    var last = (d.recent || [])[0];
    if (last && last.date && !A['c' + last.date + '|' + last.opp]) {
      var first = !A.init; A['c' + last.date + '|' + last.opp] = 1; ch = true;
      if (!first && Y.popOn('paper')) {
        var v = (Y.loadJson(voteKey(d), {}) || {})[last.date + '|' + last.opp], hit = v ? (v === last.res ? ' · 내 예상 적중 🎯' : ' · 내 예상은 빗나감') : '';
        toastOpen('✍️', '칼럼 도착', last.opp + '전 ' + last.gf + '-' + last.ga + hit + ' · 누가 맞혔는지 확인', function () { Y.go('story'); });
      }
    }
    if (!A.init) { A.init = 1; ch = true; }
    if (ch) Y.saveJson(K, A);
  }
  function toastOpen(icon, title, text, fn) {
    var t = Y.el('<div class="np-toast" role="button" tabindex="0"><i>' + icon + '</i><div><b>' + esc(title) + '</b><span>' + esc(text) + '</span></div><button type="button" class="np-tx" aria-label="닫기">✕</button></div>').firstChild;
    ((Y.toastStack && Y.toastStack()) || document.body).appendChild(t); try { Y.playTone('up'); } catch (e) { }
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
  function oppCard(d) {
    var P = build(d); if (!P) return '';
    var oi = P.oppInfo, g = P.g;
    if (!oi) return '<p class="oc-empty">상대 정보가 아직 없어요. 순위표나 맞대결 기록이 생기면 채워져요.</p>';
    var row = oi.row;
    return '<div class="oc">'
      + (row ? '<div class="oc-top"><span class="oc-pos"><b>' + row.pos + '위</b>승점 ' + row.points + '</span>' + formChips(row.form) + '<span class="oc-n"><b>' + ((+row.gf || 0) / Math.max(1, +row.played || 0)).toFixed(1) + '</b>경기당 득점</span><span class="oc-n"><b>' + ((+row.ga || 0) / Math.max(1, +row.played || 0)).toFixed(1) + '</b>경기당 실점</span></div>' : '')
      + '<div class="oc-sw"><div class="good"><h5>강점</h5>' + (oi.strong.length ? oi.strong.map(function (x) { return '<p>▲ ' + esc(x) + '</p>'; }).join('') : '<p class="oc-dim">뚜렷하지 않아요</p>') + '</div><div class="bad"><h5>약점</h5>' + (oi.weak.length ? oi.weak.map(function (x) { return '<p>▼ ' + esc(x) + '</p>'; }).join('') : '<p class="oc-dim">뚜렷하지 않아요</p>') + '</div></div>'
      + '<div class="oc-men"><h5>주의할 선수 3</h5>' + (oi.men.length ? oi.men.map(function (m) { return '<span><b>' + esc(Y.cleanName(m.name)) + '</b><i class="oc-rt ' + Y.rtClass(m.rating) + '">' + (+m.rating ? (+m.rating).toFixed(1) : '-') + '</i></span>'; }).join('') : '<span class="oc-dim">맞대결 기록이 쌓이면 나와요</span>') + '</div>'
      + '<p class="oc-foot">게임 화면에 보이는 순위표와 지난 맞대결 기록으로만 봐요 · 상대 포메이션은 게임이 미리 보여주지 않아서 빼요 · <button type="button" class="linkish" data-npopen="1">📰 신문으로 크게 보기</button></p></div>';
  }
  Y.mods.paper = { oppCard: oppCard, open: open, tick: tick, html: html, build: build, editionOf: editionOf, isDerby: isDerby, columnLine: columnLine, EDITIONS: EDITIONS };
})();
