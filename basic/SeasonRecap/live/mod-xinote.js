/* Yagobi — 베스트 11 선수 평 (mod-xinote.js, xi-note-v1, jacob 12-23 "시즌결산에는 베스트11 2-3줄 평도 있음 좋겠오" ·
   "Mvp나 특별한 선수들은 좀더 길게" · "선수 사진(능력치랑 스텟나오는) 보여주고 거기 밑에 글")
   One place writes the note for a best-XI player; every recap look (기본, 깔끔 화이트, 데이터 그래픽) and the share pages read it.
     YG.xiNote(S, player)      → plain text, 2–3 sentences (4–6 for a special player), no HTML
     YG.xiNoteInfo(S, player)  → { tag, long, lines[], text }   tag: '시즌 MVP' | '득점왕' | '도움왕' | '올해의 발견' | ''
     YG.mods.xinote.cards(S, players) → HTML: a card per player (face, six abilities, season line) with the note under it
   Rules: only this player's own records of this season (goals, assists, rating, minutes, months, awards, filed match goals,
   detailed stats, how he came). A sentence appears only when its record exists; nothing is guessed. The player's own name is
   never put in front of a particle, the card already carries it. Same player + same records → same text. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.mods || Y.mods.xinote) return;
  var MEMO = { k: '', v: null };
  var cn = function (s) { return Y.cleanName ? Y.cleanName(s || '') : String(s || ''); };
  var num = function (v) { return typeof v === 'number' && isFinite(v); };
  var r2 = function (v) { return (+v).toFixed(2); };
  function seed(t) { var h = 7; t = String(t); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 99991; return h; }
  function frac(x) { return x >= .45 ? '절반 가까이' : x >= .3 ? '3분의 1' : x >= .22 ? '4분의 1' : x >= .17 ? '5분의 1' : ''; }
  function grp(p) { var s = String(p.pos || '').toUpperCase(); return p.keeper || /GK/.test(s) ? 'G' : /^(D|WB|SW)|[^A]?[DL]B|CB/.test(s) ? 'D' : /ST|CF|^F|AM[LR]?|^[LR]W|^W/.test(s) && !/DM|^M[CLR]?$/.test(s) ? 'A' : 'M'; }

  // everything the notes of one season need, worked out once per data state
  function ctx(S) {
    var k = [S.club, S.season, S.gameDate, (S.status || {}).played, (S.squad || []).length].join('|');
    if (MEMO.k === k && MEMO.v) return MEMO.v;
    var sq = (S.squad || []).filter(function (p) { return p && p.name; }), st = S.status || {};
    var maxApps = Math.max.apply(null, sq.map(function (p) { return p.apps || 0; }).concat([0])), played = Math.min(+st.played || maxApps, maxApps || +st.played || 0);   // matches a squad player could have played
    // team goals = its matches' goals (own goals by the other side count), like the in-FM note; the players' sum when no match list was read
    var tg = Math.max(sq.reduce(function (t, p) { return t + (p.goals || 0); }, 0), ((S.records || {}).comps || []).reduce(function (t, c) { return t + ((c && +c.gf) || 0); }, 0));
    var reg = sq.filter(function (p) { return (p.apps || 0) >= Math.max(3, played * .3) && p.rating > 0; });
    var by = function (f, L) { return (L || sq).slice().sort(function (a, b) { return (f(b) || 0) - (f(a) || 0); }); };
    var C = { S: S, sq: sq, played: played, tg: tg,
      topG: by(function (p) { return p.goals; })[0], topA: by(function (p) { return p.assists; })[0],
      topR: by(function (p) { return p.rating; }, reg)[0], topM: by(function (p) { return p.minutes; })[0],
      months: {}, aw: {}, det: {}, goals: {}, inn: {} };
    C.disc = by(function (p) { return p.rating; }, reg.filter(function (p) { return p.age && p.age <= 21 && (p.apps || 0) >= played * .4 && p.rating >= 6.9 && p !== C.topR; }))[0];   // one discovery a season
    (S.months || []).forEach(function (m) { ((m && m.players) || []).forEach(function (r) { if (!r || !r.name) return; (C.months[cn(r.name)] = C.months[cn(r.name)] || []).push({ m: String(m.month || '').slice(5, 7), apps: r.apps || 0, g: r.goals || 0, a: r.assists || 0, r: +r.rating || 0 }); }); });
    (S.awards || []).concat(S.clubAwards || []).forEach(function (a) { if (a && a.winner) (C.aw[cn(a.winner)] = C.aw[cn(a.winner)] || []).push(a); });
    ((S.stats && S.stats.players) || []).forEach(function (r) { if (r && r.name && r.s) C.det[cn(r.name)] = r.s; });
    ((S.market && S.market.arrivals) || []).forEach(function (a) { if (a && a.player) C.inn[cn(a.player)] = a; });
    // filed match goals of this season: who scored when, with whom, and what the goal was worth
    var L = []; try { L = ((Y.mcStore && Y.mcStore(S)) || {}).list || []; } catch (e) { L = []; }
    L.filter(function (m) { return m && m.done && Array.isArray(m.ev) && (!m.season || m.season === S.season); }).forEach(function (m) {
      var us = m.mineHome ? m.hs : m.as, th = m.mineHome ? m.as : m.hs, opp = m.mineHome ? m.away : m.home, per = {};
      m.ev.forEach(function (e) { if (!e || e.k !== 'goal' || !!e.home !== !!m.mineHome || !e.who) return;
        var n = cn(e.who), G = C.goals[n] = C.goals[n] || { n: 0, late: 0, win: 0, multi: [], mates: {}, fed: {} };
        G.n++; if (e.t >= 80) G.late++; per[n] = (per[n] || 0) + 1;
        if (e.ast && cn(e.ast) !== n) { G.mates[cn(e.ast)] = (G.mates[cn(e.ast)] || 0) + 1; var F = C.goals[cn(e.ast)] = C.goals[cn(e.ast)] || { n: 0, late: 0, win: 0, multi: [], mates: {}, fed: {} }; F.fed[n] = (F.fed[n] || 0) + 1; } });
      Object.keys(per).forEach(function (n) { var G = C.goals[n];
        if (num(us) && num(th) && us - th >= 0 && us - th < per[n]) G.win++;          // without his goals the points change
        if (per[n] >= 2) G.multi.push({ n: per[n], opp: opp, d: String(m.date || '').slice(5, 10).replace('-', '.') }); });
    });
    MEMO.k = k; MEMO.v = C; return C;
  }

  function grow(S, p) { try { return !S._rvArchived && Y.seasonGrowth ? Y.seasonGrowth(S, p) : null; } catch (e) { return null; } }
  var AKO = { Eccentricity: '기행', TendencyToPunch: '펀칭 성향', PenaltyTaking: '페널티킥' };
  function ako(k) { var t = Y.attrKo ? Y.attrKo(k) : k; return t === k && AKO[k] ? AKO[k] : t; }
  function write(S, p, used) {
    var C = ctx(S), n = cn(p.name), g = grp(p), sd = seed(n + '|' + S.season), pick = function (L, salt) { return L[(sd + (salt || 0) * 13) % L.length]; };
    var G = p.goals || 0, A = p.assists || 0, apps = p.apps || 0, R = +p.rating || 0, F = [], add = function (w, t, k) { if (t) F.push({ w: w, v: Array.isArray(t) ? t : [t], k: k || '' }); };
    // who is special
    var mvpAw = (C.aw[n] || []).some(function (a) { return /MVP|올해의 선수/.test(a.name || ''); });
    var tag = mvpAw || (!((S.clubAwards || []).some(function (a) { return /MVP/.test(a.name || ''); })) && (S.seasonMvp ? cn(S.seasonMvp) === n : C.topR === p)) ? '시즌 MVP'
      : C.topG === p && G >= 5 ? '득점왕' : C.topA === p && A >= 5 ? '도움왕'
      : C.disc === p ? '올해의 발견' : '';
    // opening line for the special ones
    if (tag === '시즌 MVP' && C.topR !== p) add(100, apps + '경기 평균 평점 ' + r2(R) + '. 이번 시즌 이 팀의 MVP예요.');
    else if (tag === '시즌 MVP') add(100, pick(['이번 시즌 팀에서 가장 꾸준히 잘한 선수예요. ' + apps + '경기를 뛰는 동안 평균 평점이 ' + r2(R) + '로 누구보다 높았어요.', apps + '경기 평균 평점 ' + r2(R) + '. 한 해를 통틀어 이 팀의 첫 번째 이름이었어요.']));
    if (tag === '득점왕') add(100, pick(['팀 최다 득점자예요. ' + apps + '경기에서 ' + G + '골을 넣었어요.', '골이 필요할 때 가장 먼저 찾은 선수예요. ' + G + '골로 팀 내 1위에 올랐어요.']));
    if (tag === '도움왕') add(100, pick(['동료의 골을 가장 많이 만들어 준 선수예요. 도움 ' + A + '개로 팀 내 1위예요.', '도움 ' + A + '개, 팀에서 가장 많아요. 마지막 패스는 대개 이 선수 몫이었어요.']));
    if (tag === '올해의 발견') add(100, pick([p.age + '세에 ' + apps + '경기를 뛰며 주전 자리를 잡았어요. 평점(' + r2(R) + ')은 나이를 잊게 하는 숫자예요.', '아직 ' + p.age + '세인데 벌써 ' + apps + '경기예요. 올해 이 팀이 얻은 가장 큰 수확 가운데 하나예요.']));
    // output by role
    var share = C.tg ? G / C.tg : 0, fr = frac(share);
    if (g !== 'G' && G >= 3 && fr && tag !== '득점왕') add(70, '팀 골의 ' + fr + '이 이 선수 발에서 나왔어요(' + G + '골).');
    else if (tag === '득점왕' && fr) add(72, '팀이 넣은 ' + C.tg + '골 가운데 ' + fr + '을 혼자 책임졌어요.');
    if (g !== 'G' && G >= 3 && A >= 3 && tag !== '득점왕' && tag !== '도움왕') add(66, pick(['넣는 일과 만드는 일을 다 했어요. ' + G + '골에 도움 ' + A + '개예요.', G + '골과 도움 ' + A + '개, 공격 포인트가 ' + (G + A) + '개예요.']));
    else if (g === 'D' && G + A >= 3) add(60, ['수비수인데 공격 포인트가 ' + (G + A) + '개(' + G + '골 ' + A + '도움)나 돼요.', '막는 일만 하지 않았어요. ' + G + '골 ' + A + '도움으로 공격도 거들었어요.', '뒤에서 올라와 만든 공격 포인트가 ' + (G + A) + '개예요(' + G + '골 ' + A + '도움).'], 'defpts');
    else if (g !== 'G' && A >= 4 && tag !== '도움왕') add(58, '도움 ' + A + '개로 동료들의 골을 거들었어요.');
    else if (g === 'A' && G > 0 && G < 3 && apps >= 8) add(30, apps + '경기 ' + G + '골로 골 수는 아쉬웠지만, 평점(' + r2(R) + ')이 말하듯 경기 안에서 한 일이 많았어요.');
    // filed goals: decisive, late, braces, partners
    var gl = C.goals[n];
    if (gl) {
      if (gl.win >= 2) add(80, pick(['이 선수의 골이 없었다면 결과가 달라졌을 경기가 ' + gl.win + '번이에요.', '승점을 직접 가져온 골이 ' + gl.win + '경기에서 나왔어요.']));
      else if (gl.win === 1) add(55, '이 선수의 골로 승점이 바뀐 경기도 한 번 있었어요.');
      var mm = gl.multi.slice().sort(function (a, b) { return b.n - a.n; })[0];
      if (mm) add(mm.n >= 3 ? 85 : 62, mm.n >= 3 ? mm.d + ' ' + mm.opp + '전 ' + mm.n + '골은 시즌에서 가장 빛난 하루였어요.' : (gl.multi.length > 1 ? '한 경기 두 골 이상이 ' + gl.multi.length + '번, ' : '') + mm.d + ' ' + mm.opp + '전에서는 혼자 ' + mm.n + '골을 넣었어요.');
      if (gl.late >= 2) add(64, '80분 뒤에 넣은 골이 ' + gl.late + '개예요. 경기 막판에 강했어요.');
      var mate = Object.keys(gl.mates).sort(function (a, b) { return gl.mates[b] - gl.mates[a]; })[0], fed = Object.keys(gl.fed).sort(function (a, b) { return gl.fed[b] - gl.fed[a]; })[0];
      if (mate && gl.mates[mate] >= 2) add(52, '가장 자주 공을 받은 짝은 ' + mate + '(' + gl.mates[mate] + '골 합작)예요.');
      else if (fed && gl.fed[fed] >= 2) add(52, '가장 자주 골을 만들어 준 동료는 ' + fed + '(' + gl.fed[fed] + '골)예요.');
    }
    // detailed stats by role
    var s = C.det[n];
    if (s) {
      if (g === 'G') { if (num(s.cs) && s.cs >= 2) add(75, '무실점 경기가 ' + s.cs + '번이에요.' + (num(s.svp) && s.svp > 0 ? ' 선방률은 ' + Math.round(s.svp) + '%예요.' : '')); else if (num(s.svp) && s.svp > 0) add(60, '유효 슈팅의 ' + Math.round(s.svp) + '%를 막아 냈어요.'); if (num(s.xgp) && s.xgp >= 1) add(57, '기대 실점보다 ' + s.xgp.toFixed(1) + '골을 덜 내줬어요. 골키퍼가 따낸 승점이 있다는 뜻이에요.'); }
      if (g === 'D') { if (num(s.int) && num(s.tkc) && s.int + s.tkc >= 20) add(56, '가로채기 ' + s.int + '번, 태클 성공 ' + s.tkc + '번으로 상대 공격을 먼저 끊었어요.'); if (num(s.hdc) && s.hdc >= 20) add(50, '공중볼을 ' + s.hdc + '번 따냈어요.'); }
      if (g === 'M') { if (num(s.kp) && s.kp >= 10) add(56, '슈팅으로 이어진 패스가 ' + s.kp + '개예요. 공격이 이 선수를 거쳐 갔어요.'); if (num(s.pcp) && s.pcp >= 88 && num(s.pa) && s.pa >= 200) add(48, '패스 성공률 ' + Math.round(s.pcp) + '%로 공을 잃는 일이 드물었어요.'); if (num(s.int) && num(s.tkc) && s.int + s.tkc >= 25) add(50, '태클과 가로채기를 합쳐 ' + (s.int + s.tkc) + '번, 중원의 궂은일도 맡았어요.'); }
      if (g === 'A' || g === 'M') { if (num(s.xg) && s.xg >= 2 && G - s.xg >= 1.5) add(63, '기대 득점은 ' + s.xg.toFixed(1) + '골인데 ' + G + '골을 넣었어요. 어려운 기회를 골로 바꿨다는 뜻이에요.'); else if (num(s.xg) && s.xg - G >= 2.5 && G >= 2) add(45, '기대 득점(' + s.xg.toFixed(1) + ')보다 골이 적었어요. 기회는 충분히 만들었으니 다음 시즌 숫자는 더 오를 수 있어요.'); if (num(s.drb) && s.drb >= 25) add(44, '드리블 돌파를 ' + s.drb + '번 성공했어요.'); }
    }
    // months: best month, first half against second half
    var M = (C.months[n] || []).filter(function (x) { return x.apps > 0; });
    if (M.length >= 4) {
      var h = Math.floor(M.length / 2), avg = function (L) { var a = 0, w = 0; L.forEach(function (x) { if (x.r > 0) { a += x.r * x.apps; w += x.apps; } }); return w ? a / w : 0; }, r1 = avg(M.slice(0, h)), r2h = avg(M.slice(h));
      if (r1 && r2h && r2h - r1 >= .25) add(68, ['후반기에 더 좋아졌어요. 평점이 전반기 ' + r2(r1) + '에서 후반기 ' + r2(r2h) + '로 올랐어요.', '시즌이 갈수록 살아났어요(평점 ' + r2(r1) + ' → ' + r2(r2h) + ').', '봄이 되자 다른 선수가 됐어요. 전반기 평점 ' + r2(r1) + ', 후반기 ' + r2(r2h) + '.'], 'rise');
      else if (r1 && r2h && r1 - r2h >= .25) add(61, ['전반기(평점 ' + r2(r1) + ')가 후반기(' + r2(r2h) + ')보다 좋았어요. 후반기에 다시 끌어올리는 것이 숙제예요.', '출발이 가장 좋았던 선수예요. 다만 평점이 ' + r2(r1) + '에서 ' + r2(r2h) + '로 내려온 후반기는 아쉬워요.'], 'fall');
      else if (r1 && r2h && Math.abs(r1 - r2h) < .1 && R >= 7) add(40, ['전반기와 후반기 평점이 거의 같아요(' + r2(r1) + ', ' + r2(r2h) + '). 기복이 없었어요.', '8월에도 4월에도 같은 선수였어요(전반기 ' + r2(r1) + ', 후반기 ' + r2(r2h) + ').'], 'even');
    }
    var bm = M.filter(function (x) { return x.apps >= 2; }).sort(function (a, b) { return (b.g * 2 + b.a + b.r) - (a.g * 2 + a.a + a.r); })[0];
    if (bm && M.length >= 2 && (bm.g >= 3 || bm.g + bm.a >= 4)) add(59, +bm.m + '월이 가장 뜨거웠어요. 그달에만 ' + (bm.g ? bm.g + '골' : '') + (bm.g && bm.a ? ' ' : '') + (bm.a ? bm.a + '도움' : '') + '이에요.');
    else if (bm && M.length >= 3 && bm.r >= 7.6 && g !== 'A') add(42, [+bm.m + '월 평점은 ' + r2(bm.r) + '까지 올라갔어요.', '가장 좋았던 달은 ' + +bm.m + '월이에요(평점 ' + r2(bm.r) + ').'], 'peak');
    // awards, minutes, arrival, age
    var ever = false;
    var aws = (C.aw[n] || []).filter(function (a) { return !/MVP/.test(a.name || '') || tag !== '시즌 MVP'; });
    if (aws.length) { var names = aws.map(function (a) { return a.name; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }); add(74, names.length === 1 && aws.length > 1 ? '‘' + names[0] + '’ 수상이 ' + aws.length + '번이에요.' : '받은 상: ' + names.slice(0, 3).join(', ') + '.'); }
    if (C.topM === p && p.minutes > 0 && C.played >= 5) add(54, '팀에서 가장 오래 뛰었어요(' + Math.round(p.minutes).toLocaleString('ko-KR') + '분).');
    // appearances count every competition, C.played only the league: no 'n of m' here
    else if (apps >= C.played * .9 && C.played >= 8 && (ever = true)) add(46, [apps + '경기에 나섰어요. 감독이 거의 매번 이름을 적었어요.', apps + '경기, 거의 모든 경기에 이름을 올렸어요.', apps + '경기 출전, 명단에서 이름이 빠진 날을 찾기가 더 어려워요.'], 'ever');
    else if (apps && apps < C.played * .5 && R >= 7.2) add(47, ['출전은 ' + apps + '경기로 많지 않았지만 나올 때마다 평점 ' + r2(R) + '만큼 해 줬어요.', apps + '경기만 뛰고도 베스트 11에 들었어요. 나온 경기의 평점(' + r2(R) + ')이 그만큼 높았어요.'], 'few');
    var inn = C.inn[n] || (p.joinedMid ? {} : null);
    if (inn) add(65, inn.loan ? '임대로 온 선수가 베스트 11에 들었어요.' : inn.amount > 0 && inn.fee ? '이번 시즌에 ' + inn.fee + '에 데려온 선수예요. 첫해에 바로 베스트 11에 들어 값을 했어요.' : '이번 시즌에 새로 온 선수인데 첫해부터 베스트 11이에요.');
    if (p.age >= 32 && R >= 7) add(49, p.age + '세에도 평점 ' + r2(R) + '. 나이는 숫자일 뿐이었어요.');
    else if (p.age && p.age <= 21 && tag !== '올해의 발견') add(49, ['아직 ' + p.age + '세예요. 다음 시즌이 더 기대되는 이유예요.', p.age + '세, 이 팀에서 보낼 시간이 아직 많이 남았어요.', '나이는 ' + p.age + '세. 올해가 끝이 아니라 시작에 가까워요.'], 'young');
    if (tag !== '시즌 MVP' && C.topR !== p && R > 0) { var rk = C.sq.filter(function (q) { return q.rating > R && (q.apps || 0) >= Math.max(3, C.played * .3); }).length + 1; if (rk === 2 || rk === 3) add(51, ['평균 평점 ' + r2(R) + ', 팀에서 ' + rk + '번째로 높은 숫자예요.', '꾸준함으로 보면 팀에서 ' + rk + '번째예요(평균 평점 ' + r2(R) + ').'], 'rank'); }
    // fallback so no card is empty
    if (p.starts > 0 && apps > 0 && !ever) add(20, p.starts >= apps ? ['나선 ' + apps + '경기 모두 선발이었어요.'] : [apps + '경기 가운데 ' + p.starts + '번을 선발로 나섰어요.', '선발로 ' + p.starts + '번, 교체로 ' + (apps - p.starts) + '번 나섰어요.'], 'starts');
    // growth of the visible attributes over the season (the same reading as 시즌 성장 리포트)
    var gw = grow(S, p);
    if (gw && gw.sum >= 3 && gw.ups[0]) add(57, ['시즌 동안 눈에 보이게 자랐어요. 능력치 합이 ' + gw.sum + ' 올랐고, 가장 많이 오른 것은 ' + ako(gw.ups[0][0]) + '(+' + gw.ups[0][1] + ')예요.', '훈련장에서도 한 해를 잘 보냈어요. 능력치 합이 ' + gw.sum + ' 올랐어요(' + ako(gw.ups[0][0]) + ' +' + gw.ups[0][1] + ' 등).'], 'grow');
    else if (gw && gw.sum <= -3 && gw.downs[0]) add(43, ['능력치 합은 ' + Math.abs(gw.sum) + ' 내려갔어요(' + ako(gw.downs[0][0]) + ' ' + gw.downs[0][1] + ' 등). 그런데도 경기에서는 티가 나지 않았어요.'], 'shrink');
    add(10, apps ? [apps + '경기 평균 평점 ' + r2(R) + '로 베스트 11 자리를 지켰어요.', '평균 평점 ' + r2(R) + ', 자리를 맡기기에 충분한 한 해였어요.', '눈에 띄는 숫자는 적어도 평점 ' + r2(R) + '로 제 몫을 했어요.'] : ['기록이 더 쌓이면 평이 채워져요.'], 'base');
    F.sort(function (a, b) { return b.w - a.w; });
    // a frame that the players before this one already used is said in its next wording, or left out once the wordings run out
    var max = tag ? 5 : 3, lines = [], left = [];
    F.forEach(function (x) { if (lines.length >= max || (x.k === 'base' && lines.length >= 2) || (x.k === 'starts' && lines.length >= 2)) return;
      if (!x.k) { lines.push(x.v[sd % x.v.length]); return; }
      var n = used ? (used[x.k] || 0) : 0; if (n < x.v.length) { lines.push(x.v[n]); if (used) used[x.k] = n + 1; } else left.push(x); });
    left.forEach(function (x) { if (lines.length < 2) lines.push(x.v[(used[x.k] || 0) % x.v.length]); });
    return { tag: tag, long: !!tag, lines: lines, text: lines.join(' ') };
  }
  function tagRank(t) { var i = ['시즌 MVP', '득점왕', '도움왕', '올해의 발견'].indexOf(t); return i < 0 ? 9 : i; }
  // the eleven are written together, the special ones first, so no two cards open the same way; anyone else is written alone
  function info(S, p) {
    if (!S || !p || !p.name) return { tag: '', long: false, lines: [], text: '' };
    var C = ctx(S), n = cn(p.name);
    if (!C.plan) { C.plan = {}; var xi = []; try { var H = window.YG_YG ? window.YG_YG() : null; ((H && H.bestXi ? H.bestXi(S) : Y.bestXi ? Y.bestXi(S) : []) || []).forEach(function (sl) { if (sl && sl.best && sl.best.name) xi.push(sl.best); }); } catch (e) { xi = []; }
      var used = {}; xi.map(function (q, i) { return { q: q, i: i, r: tagRank(write(S, q, null).tag) }; }).sort(function (a, b) { return a.r - b.r || (b.q.rating || 0) - (a.q.rating || 0) || a.i - b.i; })
        .forEach(function (o) { C.plan[cn(o.q.name)] = write(S, o.q, used); }); }
    return C.plan[n] || write(S, p, null);
  }

  // the card (special players get the same card, only larger and with the longer note): face, six abilities, this season's line, and the note under it (the look of a season write-up post, drawn from the save)
  // merit: the grade row of this player from the recap's own grading ({grade, score, reasons[]}); the stamp shows that and nothing else,
  // so the card and 선수 기록 can never disagree. Without it the card simply has no stamp.
  var GRP = [['기술', ['Corners', 'Crossing', 'Dribbling', 'Finishing', 'FirstTouch', 'FreeKicks', 'Heading', 'LongShots', 'LongThrows', 'Marking', 'Passing', 'PenaltyTaking', 'Tackling', 'Technique']],
    ['정신', ['Aggression', 'Anticipation', 'Bravery', 'Composure', 'Concentration', 'Decisions', 'Determination', 'Flair', 'Leadership', 'Movement', 'Positioning', 'Teamwork', 'Vision', 'WorkRate']],
    ['신체', ['Acceleration', 'Agility', 'Balance', 'JumpingReach', 'NaturalFitness', 'Pace', 'Stamina', 'Strength']]];
  var GK = ['AerialReach', 'CommandOfArea', 'Communication', 'Eccentricity', 'Handling', 'Kicking', 'OneOnOnes', 'Reflexes', 'RushingOut', 'TendencyToPunch', 'Throwing'];
  // 왜 이 등급: two short lines in plain words from the grading's own parts ({label,value,max}): the part that earned the most of
  // its points and the one that earned the least. Nothing is recomputed, so it can never disagree with the grade.
  var WHY = { '평점': ['평균 평점이 높아요', '평균 평점이 조금 아쉬워요'], '포지션 순위': ['같은 자리 선수들보다 평점이 높아요', '같은 자리 선수들보다 평점이 낮아요'],
    '개인 기록': ['자리에 맞는 세부 기록이 팀에서 손꼽혀요', '자리에 맞는 세부 기록은 더 올릴 수 있어요'], '출전 시간': ['뛴 시간이 많아요', '뛴 시간에서는 점수를 덜 받았어요'],
    '팀 성적': ['팀 성적이 좋았어요', '팀 성적에서는 점수를 덜 받았어요'], '득점 보너스': ['골을 많이 넣어 점수를 더 받았어요', ''], '개인 수상': ['상을 받아 점수를 더 받았어요', ''] };
  function whyLines(merit) {
    if (!merit || !merit.grade) return [];
    var P = (merit.parts || []).filter(function (x) { return x && WHY[x.label] && num(x.value) && x.max > 0; }).map(function (x) { return { l: x.label, v: x.value, m: x.max, r: x.value / x.max }; });
    var pts = function (x) { return ' (' + Math.round(x.v) + '/' + Math.round(x.m) + ')'; };
    if (!P.length) return (merit.reasons || []).slice(0, 2).map(function (t) { var a = String(t).split(/\s{2,}/), b = (a[1] || a[0]).split(' · '); return (a[1] ? a[0] + ': ' : '') + b[b.length - 1]; });
    var core = P.filter(function (x) { return WHY[x.l][1]; }), top = P.filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.r - a.r; })[0], low = core.slice().sort(function (a, b) { return a.r - b.r; })[0], out = [];
    if (top) out.push('＋ ' + WHY[top.l][0] + pts(top));
    if (low && low !== top) out.push(low.r >= .8 ? '＋ 나머지 항목도 고르게 높아요' : '－ ' + WHY[low.l][1] + pts(low));
    return out;
  }
  // merit: the grade row of this player from the recap's own grading ({grade, score, reasons[]}); the stamp shows that and nothing else,
  // so the card and 선수 기록 can never disagree. Without it the card simply has no stamp.
  function card(S, p, role, merit) {
    var E = Y.esc || function (t) { return String(t); }, I = info(S, p), nm = cn(p.name);
    var names = (Y.statNames || {})[p.keeper ? 'keeper' : 'field'] || [], st = Array.isArray(p.stats) ? p.stats : [];
    var face = ''; try { face = Y.faceHtml ? Y.faceHtml(p.id, p.name, 'xn-face') : ''; } catch (e) { face = ''; }
    var gw = grow(S, p);
    var abil = st.length === 6 ? '<div class="xn-ab">' + st.map(function (v, i) { return '<span><em>' + E(names[i] || '') + '</em><i><u style="width:' + Math.max(4, Math.min(100, v)) + '%"></u></i><b>' + Math.round(v) + '</b></span>'; }).join('') + '</div>' : '';
    var cell = function (l, v) { return '<span><b>' + v + '</b><em>' + l + '</em></span>'; };
    var line = '<div class="xn-st">' + cell('출전', p.apps || 0) + (p.keeper ? '' : cell('골', p.goals || 0) + cell('도움', p.assists || 0)) + cell('평점', p.rating > 0 ? r2(p.rating) : '—') + cell('출전 시간', p.minutes > 0 ? Math.round(p.minutes).toLocaleString('ko-KR') + '분' : '—') + '</div>';
    var chip = gw && gw.sum ? '<u class="xn-gw ' + (gw.sum > 0 ? 'up' : 'dn') + '" title="이번 시즌 보이는 능력치 합의 변화">' + (gw.sum > 0 ? '▲' : '▼') + Math.abs(gw.sum) + '</u>' : '';
    var why = merit && merit.grade ? whyLines(merit).map(function (t) { return '<span' + (t[0] === '－' ? ' class="dn"' : '') + '>' + E(t) + '</span>'; }).join('') : '';
    return '<article class="xn-card' + (I.long ? ' xn-long' : '') + '"' + (p.id != null ? ' data-pid="' + E(p.id) + '"' : '') + '>'
      + '<header>' + face + '<div><small>' + E([role || p.pos || '', p.age ? p.age + '세' : '', p.number ? '#' + p.number : ''].filter(Boolean).join(' · ')) + '</small><h4>' + E(nm) + chip + '</h4>' + (I.tag ? '<mark>' + E(I.tag) + '</mark>' : '') + '</div>'
      + (merit && merit.grade && num(merit.score) ? '<div class="xn-gr" data-band="' + E(String(merit.grade)[0]) + '"><b>' + E(merit.grade) + '</b><em>' + Math.round(merit.score) + '점</em></div>' : '') + '</header>'
      + abil + line + '<p>' + I.lines.map(E).join(' ') + '</p>'
      + (why ? '<footer><b>왜 ' + E(merit.grade) + '?</b>' + why + '</footer>' : '') + '</article>';
  }
  function cards(S, players) {
    var L = (players || []).filter(function (x) { return x && x.p && x.p.name; });
    var rank = function (x) { return tagRank(info(S, x.p).tag); };
    L = L.map(function (x, i) { return { x: x, i: i, r: rank(x) }; }).sort(function (a, b) { return a.r - b.r || a.i - b.i; }).map(function (o) { return o.x; });   // the special ones lead, MVP first
    var big = L.filter(function (x) { return info(S, x.p).long; }), rest = L.filter(function (x) { return !info(S, x.p).long; }), draw = function (x) { return card(S, x.p, x.role, x.merit); };
    return (big.length ? '<div class="xn-grid xn-top">' + big.map(draw).join('') + '</div>' : '') + '<div class="xn-grid xn-rest" style="--xn-k:' + (rest.length <= 4 ? Math.max(1, rest.length) : Math.ceil(rest.length / Math.ceil(rest.length / 4))) + '">' + rest.map(draw).join('') + '</div>';
  }
  if (!document.getElementById('xinote-css')) { var css = document.createElement('style'); css.id = 'xinote-css'; css.textContent =
    '.xn-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:12px;align-items:stretch}.xn-grid.xn-top{grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:12px}'
    + '.xn-grid.xn-rest{display:flex;flex-wrap:wrap}.xn-rest>.xn-card{flex:1 1 calc(100%/var(--xn-k,4) - 12px);min-width:min(100%,292px)}'
    + '.xn-card{display:flex;flex-direction:column;gap:9px;padding:13px 15px 14px;border:1px solid var(--da-edge,rgba(255,255,255,.12));border-radius:9px;background:var(--da-box,rgba(255,255,255,.03));min-width:0}'
    + '.xn-card.xn-long{border-color:color-mix(in srgb,var(--da-gold,#f3c35b) 55%,transparent);background:linear-gradient(135deg,color-mix(in srgb,var(--da-gold,#f3c35b) 9%,transparent),transparent 55%),var(--da-box,rgba(255,255,255,.03))}'
    + '.xn-card header{display:flex;align-items:center;gap:12px;min-width:0}.xn-card header>div{min-width:0}'
    + '.xn-card .xn-face,.xn-card header>img,.xn-card header>span:first-child{flex:none;width:58px;height:58px;border-radius:50%;overflow:hidden;object-fit:cover}'
    + '.xn-card.xn-long .xn-face{width:76px;height:76px}'
    + '.xn-card header>div:nth-of-type(1){flex:1}.xn-gr{flex:none;display:grid;place-items:center;align-content:center;width:62px;height:62px;border-radius:50%;--b:#9aa3b2;color:var(--b);border:3px double var(--b);transform:rotate(-8deg);line-height:1}'
    + '.xn-gr[data-band=S]{--b:#f3c35b}.xn-gr[data-band=A]{--b:#5fd0a8}.xn-gr[data-band=B]{--b:#6fb1ff}.xn-gr[data-band=D],.xn-gr[data-band=F]{--b:#f08a7a}'
    + '.xn-gr b{font-size:1.55em;font-weight:900}.xn-gr em{font-style:normal;font-size:.72em;font-weight:700;margin-top:2px}.xn-long .xn-gr{width:76px;height:76px}.xn-long .xn-gr b{font-size:1.95em}'
    + '.xn-card footer{padding-top:8px;border-top:1px dashed var(--da-edge,rgba(128,128,128,.3));color:var(--da-dim,#9aa3b2);font-size:.9em}.xn-card footer b{color:inherit;font-weight:800}'
    + '.xn-card small{display:block;color:var(--da-dim,#9aa3b2);font-size:.82em}.xn-card h4{margin:1px 0 0;font-size:1.18em;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.xn-card.xn-long h4{font-size:1.4em}.xn-card mark{display:inline-block;margin-top:3px;padding:1px 9px;border-radius:99px;background:var(--da-gold,#f3c35b);color:#1b1404;font-weight:800;font-size:.8em}'
    + '.xn-ab{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px 16px}.xn-long .xn-ab{grid-template-columns:repeat(3,minmax(0,1fr))}'
    + '.xn-ab span{display:grid;grid-template-columns:4.6em minmax(0,1fr) 1.8em;align-items:center;gap:6px;font-size:.86em}.xn-ab em{font-style:normal;color:var(--da-dim,#9aa3b2);white-space:nowrap}'
    + '.xn-ab i{height:5px;border-radius:3px;background:rgba(128,128,128,.22);overflow:hidden}.xn-ab u{display:block;height:100%;background:var(--da-gold,#f3c35b)}.xn-ab b{text-align:right;font-variant-numeric:tabular-nums}'
    + '.xn-st{display:flex;gap:6px}.xn-st span{flex:1;min-width:0;padding:5px 4px;border-radius:6px;background:rgba(128,128,128,.1);text-align:center}.xn-st span:last-child{flex:1.35}.xn-st b{display:block;font-size:1em;letter-spacing:-.01em;font-variant-numeric:tabular-nums;white-space:nowrap}.xn-st em{font-style:normal;color:var(--da-dim,#9aa3b2);font-size:.76em}'
    + '.xn-gw{margin-left:8px;text-decoration:none;font-size:.62em;font-weight:800;vertical-align:middle}.xn-gw.up{color:#5fd0a8}.xn-gw.dn{color:#f08a7a}'
    + '.xn-card footer span{display:block}.xn-card footer span.dn{color:#f08a7a}'
    + '[data-theme=light] .xn-gw.up{color:#0f7a55}[data-theme=light] .xn-gw.dn,[data-theme=light] .xn-card footer span.dn{color:#b93a2a}[data-theme=light] .xn-gr[data-band=S]{--b:#a06a00}[data-theme=light] .xn-gr[data-band=A]{--b:#0f7a55}[data-theme=light] .xn-gr[data-band=B]{--b:#1f5fb8}[data-theme=light] .xn-gr[data-band=D],[data-theme=light] .xn-gr[data-band=F]{--b:#b93a2a}.xn-card footer b{margin-right:6px}'
    + '.xn-card p{margin:0;line-height:1.62;text-wrap:pretty}.xn-card.xn-long p{font-size:1.04em}'
    + '@media(max-width:1500px){.xn-grid.xn-top{grid-template-columns:minmax(0,1fr)}}@media(max-width:900px){.xn-long .xn-ab{grid-template-columns:repeat(2,minmax(0,1fr))}}';
    document.head.appendChild(css); }
  Y.mods.xinote = { why: whyLines, info: info, text: function (S, p) { return info(S, p).text; }, cards: cards, card: card };
  Y.xiNoteInfo = info; Y.xiNote = function (S, p) { return info(S, p).text; };
})();
