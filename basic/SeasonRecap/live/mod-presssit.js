// press-sit-v1 (jacob 12-24 picked 회견 A): questions that fit what really happened. Twelve situations, three wordings each with their own answers.
// Loaded only when a press conference is written. A situation counts only when the stored record proves it; the rarer one is asked first.
(function () {
  'use strict';
  var Y = window.YG = window.YG || {}; Y.mods = Y.mods || {};
  // tone, answer pairs in the order they are shown
  var A = function (h, b, x, xt, j) { return [['humble', h], ['bold', b], [x, xt], ['joke', j]]; };
  var Q = {
    // ── before a match
    win: ['연승', function (v) { return [
      [v.n + '연승입니다. 언제까지 이어질 거라고 보십니까?', A('다음 한 경기만 봅니다', '질 이유를 찾지 못했습니다', 'provoke', '멈춰 세울 팀이 있으면 나와 보라고 하죠', '징크스가 무서우니 숫자는 세지 말아 주세요')],
      [v.n + '경기를 내리 이겼습니다. 선수들이 들뜨지는 않았습니까?', A('훈련장에서는 아무도 연승 얘기를 하지 않습니다', '들떠도 됩니다. 그만큼 잘하고 있습니다', 'dodge', '선수단 분위기는 안에서 챙기겠습니다', '들뜬 건 저 하나입니다')],
      ['지금 ' + v.n + '연승, 무엇이 달라진 겁니까?', A('특별한 건 없습니다. 하던 걸 계속했을 뿐입니다', '우리 축구가 자리를 잡았습니다', 'dodge', '비결은 시즌이 끝나면 말씀드리죠', '제 넥타이입니다. 바꾸지 않고 있습니다')]]; }],
    lose: ['연패', function (v) { return [
      [v.n + '연패입니다. 선수들이 자신감을 잃은 것 아닙니까?', A('자신감을 돌려주는 게 제 일입니다', '훈련을 보시면 그런 말 못 하실 겁니다', 'dodge', '선수들 이야기는 안에서 하겠습니다', '저는 아직 거울을 볼 만합니다')],
      ['최근 ' + v.n + '경기를 모두 졌습니다. 무엇부터 바꾸실 겁니까?', A('저부터 바꾸겠습니다. 준비가 부족했습니다', '바꿀 건 결과뿐입니다. 방향은 맞습니다', 'dodge', '경기 당일에 보시면 압니다', '일단 버스 자리부터 바꿔 보려고요')],
      ['팬들은 ' + v.n + '연패를 어떻게 받아들여야 합니까?', A('화내셔도 됩니다. 제가 다 듣겠습니다', '이번 경기에서 끝냅니다', 'provoke', '좋을 때만 팬인 분들은 잠시 쉬셔도 됩니다', '저도 뉴스는 잠시 끄고 지냅니다')]]; }],
    derby: ['더비', function (v) { return [
      [v.dn + '입니다. 이 경기의 무게를 선수들도 알고 있습니까?', A('모르는 선수는 없습니다. 차분하게 준비했습니다', '이 경기를 위해 뛰는 선수들입니다', 'provoke', '무게를 느낄 쪽은 상대입니다', '무게는 제 어깨가 가장 잘 압니다')],
      [v.o + '전은 승점 3점 그 이상이라고들 합니다. 동의하십니까?', A('팬들께 그렇다면 저희에게도 그렇습니다', '네. 그래서 반드시 가져오겠습니다', 'dodge', '순위표에는 똑같이 3점입니다', '이기면 6점쯤 주셔도 됩니다')],
      [v.last || '더비를 앞두고 도시가 조용하지 않습니다. 감독님은 잠을 잘 주무십니까?', A('상대를 존중하면서, 우리 경기를 하겠습니다', '이번에는 우리가 웃습니다', 'provoke', '잠을 설칠 쪽은 저쪽 벤치죠', '커피를 줄이라는 말을 들었습니다')]]; }],
    down: ['강등권', function (v) { return [
      ['지난 경기 뒤 ' + v.from + '위에서 ' + v.to + '위로 내려와 강등권에 들었습니다. 선수들에게 뭐라고 하셨습니까?', A('순위표는 제 책임이라고 했습니다', '이번 경기로 다시 올라간다고 했습니다', 'dodge', '라커룸 이야기는 라커룸에 두겠습니다', '순위표를 거꾸로 걸어 두자고 했습니다')],
      ['강등권에서 맞는 경기입니다. 접근 방식이 달라집니까?', A('더 단순하게, 더 열심히 뛰겠습니다', '달라지지 않습니다. 이기러 나갑니다', 'provoke', '강등을 걱정할 팀은 따로 있습니다', '기도 시간을 조금 늘렸습니다')],
      [v.to + '위, 숫자로 보니 어떠십니까?', A('아픕니다. 핑계 대지 않겠습니다', '이 순위에서 시즌을 마치지 않습니다', 'dodge', '남은 경기가 ' + v.left + '경기입니다. 그것만 봅니다', '안경을 바꿔 봐도 같더군요')]]; }],
    unb: ['무패', function (v) { return [
      [v.n + '경기째 지지 않고 있습니다. 이 팀의 힘은 무엇입니까?', A('끝까지 함께 뛰는 것, 그것뿐입니다', '지는 법을 잊은 것 같습니다', 'provoke', '상대들이 답을 못 찾고 있죠', '운동화 끈을 잘 묶습니다')],
      [v.n + '경기 무패인데 비긴 경기도 있습니다. 만족하십니까?', A('비긴 경기에서 더 많이 배웠습니다', '이제는 이기는 경기로 채우겠습니다', 'dodge', '평가는 시즌이 끝나고 하시죠', '지지 않으면 잠은 잘 옵니다')],
      ['무패가 길어질수록 부담도 커지지 않습니까?', A('부담은 제가 지고, 선수들은 뛰기만 하면 됩니다', '부담은 우리를 만나는 팀의 몫입니다', 'dodge', '기록은 의식하지 않습니다', '부담보다 기자님들 질문이 늘었습니다')]]; }],
    // ── after a match
    winner: ['오늘의 골', function (v) { return [
      [v.t + '분, ' + v.p + '의 결승골이었습니다. 어떻게 보셨습니까?', A('그 골을 만든 건 열한 명 모두입니다', '큰 순간에 강한 선수입니다', 'provoke', '상대는 그 장면을 몇 번이고 돌려 보겠죠', '저도 모르게 물병을 찼습니다')],
      [v.p + '의 골이 승부를 갈랐습니다. 경기 전에 따로 하신 말씀이 있습니까?', A('늘 하던 대로 하라고 했습니다', '오늘은 네가 끝낼 거라고 했습니다', 'dodge', '둘만의 이야기로 남겨 두겠습니다', '골 넣으면 저녁을 사겠다고 했습니다. 큰일이네요')],
      ['한 골 차 승부, ' + v.t + '분 ' + v.p + '의 골이 없었다면 어땠을까요?', A('비겼을 겁니다. 그래서 더 고맙습니다', '다른 누군가가 넣었을 겁니다', 'dodge', '만약은 이야기하지 않습니다', '지금보다 말수가 적었겠죠')]]; }],
    hat: ['해트트릭', function (v) { return [
      [v.p + ' 선수가 혼자 ' + v.n + '골을 넣었습니다. 이런 날을 예상하셨습니까?', A('동료들이 좋은 공을 줬습니다. 본인도 알 겁니다', '능력은 처음부터 알고 있었습니다', 'provoke', '막을 방법이 있었다면 상대가 했겠죠', '공을 집에 가져간다길래 허락했습니다')],
      [v.n + '골을 넣은 ' + v.p + ', 이제 상대 수비가 더 붙을 텐데요?', A('그럼 다른 선수에게 자리가 납니다. 팀으로 풀겠습니다', '세 명이 붙어도 넣을 선수입니다', 'dodge', '대책은 다음 경기에서 보시죠', '붙는 수비수가 불쌍합니다')],
      ['해트트릭을 한 ' + v.p + '에게 가장 먼저 뭐라고 하셨습니까?', A('고생했다고, 내일 훈련에 늦지 말라고 했습니다', '다음 경기에서도 똑같이 하라고 했습니다', 'dodge', '그건 본인에게 물어보시죠', '네 번째는 왜 안 넣었냐고 물었습니다')]]; }],
    first: ['첫 골', function (v) { return [
      ['새로 온 ' + v.p + '의 첫 골이 나왔습니다. 기다리셨습니까?', A('본인이 가장 기다렸을 겁니다. 축하해 주고 싶습니다', '한 번 터졌으니 이제 계속 나옵니다', 'provoke', '의심하던 분들은 다 어디 가셨습니까?', '이제 식당에서 줄을 안 서도 되겠네요')],
      [v.p + '의 첫 골, 적응은 끝났다고 봐도 됩니까?', A('아직 배우는 중입니다. 천천히 보겠습니다', '끝났습니다. 이제 시작입니다', 'dodge', '한 골로 판단하지는 않겠습니다', '동네 길은 아직 헤맵니다')],
      ['첫 골을 넣은 ' + v.p + '에게 동료들이 달려갔습니다. 팀 분위기를 말해 주는 장면입니까?', A('좋은 동료들이 있어서 가능한 일입니다', '이 팀은 이미 하나입니다', 'dodge', '분위기는 결과가 만드는 겁니다', '제일 늦게 달려간 건 접니다')]]; }],
    sub: ['교체 적중', function (v) { return [
      [v.on + '분에 넣은 ' + v.p + '이(가) ' + v.did + '. 노리신 겁니까?', A('준비하고 있던 선수가 잘한 겁니다', '네. 그 장면을 그리고 넣었습니다', 'dodge', '의도는 다음 상대가 궁금해하겠죠', '솔직히 저도 놀랐습니다')],
      ['교체로 들어간 ' + v.p + '이(가) 결과를 만들었습니다. 다음엔 선발입니까?', A('훈련을 보고 정하겠습니다. 문은 열려 있습니다', '그럴 자격을 보여 줬습니다', 'dodge', '명단은 경기 날 확인하시죠', '벤치에서 나오는 게 더 무섭다고 하네요')],
      ['오늘 교체는 성공이었습니다. 벤치의 힘이라고 봐도 됩니까?', A('뛰지 못한 선수들도 칭찬받아야 합니다', '우리 벤치는 다른 팀 선발입니다', 'provoke', '상대 벤치에는 그런 카드가 없더군요', '오늘 하루는 천재 감독이라고 불러 주십시오')]]; }],
    dwin: ['더비 승리', function (v) { return [
      [v.dn + ' 승리입니다. 팬들에게 한 말씀 해 주시죠.', A('오늘 밤은 팬들의 것입니다. 고맙습니다', '이 도시의 주인이 누군지 보여 드렸습니다', 'provoke', '저쪽은 당분간 조용하겠네요', '내일 출근길이 즐거우실 겁니다')],
      [v.o + '를 상대로 이겼습니다. 다른 승리와 느낌이 다릅니까?', A('승점은 같지만, 웃는 얼굴이 더 많이 보입니다', '다릅니다. 이런 경기를 이기려고 감독을 합니다', 'dodge', '다음 경기를 준비해야 합니다', '목이 쉬어서 길게는 말씀 못 드립니다')],
      ['더비에서 이긴 비결을 하나만 꼽는다면요?', A('한 발 더 뛴 선수들입니다', '우리가 더 좋은 팀입니다', 'provoke', '상대가 이름값만 믿더군요', '상대보다 일찍 밥을 먹었습니다')]]; }],
    up: ['순위 상승', function (v) { return [
      ['이 승리로 ' + v.from + '위에서 ' + v.to + '위가 됐습니다. 목표를 다시 잡으십니까?', A('순위는 매주 바뀝니다. 목표는 그대로입니다', '위에 있는 이름들을 하나씩 지우겠습니다', 'dodge', '목표는 안에서만 이야기합니다', '순위표는 이미 사진으로 찍어 뒀습니다')],
      ['순위표에서 ' + (v.from - v.to) + '계단을 올라섰습니다. 이 자리가 우리 자리라고 보십니까?', A('지키는 게 더 어렵습니다. 더 준비하겠습니다', '아직 아닙니다. 더 위입니다', 'dodge', '시즌이 끝날 때 답하겠습니다', '올라오니 공기가 좋네요')],
      [v.to + '위까지 왔습니다. 위 팀들이 신경 쓰일 만하지 않습니까?', A('저희는 저희 경기만 봅니다', '신경 쓰셔야 할 겁니다', 'provoke', '벌써 뒤를 돌아보고 있던데요', '저는 높은 곳을 조금 무서워합니다')]]; }],
    turn: ['역전패', function (v) { return [
      ['먼저 앞섰는데 결과가 뒤집혔습니다. 어디서 흐름이 넘어갔습니까?', A('앞선 뒤에 물러섰습니다. 제 판단이 늦었습니다', '한순간이었습니다. 경기 전체는 우리 것이었습니다', 'dodge', '영상을 보고 정리하겠습니다', '전광판이 고장 난 줄 알았습니다')],
      [v.t + '분에 동점을 내준 뒤 무너졌습니다. 정신력 문제입니까?', A('선수들 탓이 아닙니다. 제가 막았어야 합니다', '정신력을 의심할 선수들이 아닙니다', 'provoke', '그 장면의 판정부터 다시 보시죠', '제 정신력은 확실히 무너졌습니다')],
      ['앞서던 경기를 놓쳤습니다. 팬들에게 뭐라고 설명하시겠습니까?', A('설명할 말이 없습니다. 죄송합니다', '이 패배가 우리를 더 강하게 만들 겁니다', 'dodge', '말보다 다음 경기로 답하겠습니다', '저도 누가 설명 좀 해 줬으면 합니다')]]; }]
  };
  var REP = { win: 3, lose: 1, derby: 5, down: 4, unb: 4, winner: 4, hat: 0, first: 2, sub: 0, dwin: 5, up: 4, turn: 1 };   // which paper asks
  // the general questions that would ask the same thing again
  var SAME = { derby: /^라이벌/, dwin: /^라이벌/, down: /^강등권/, lose: /최근 부진/, turn: /패배의 원인|경기가 넘어갔/ };
  function num(x) { return x == null || x === '' || !isFinite(+x) ? null : +x; }
  function run(L, ok) { var n = 0; while (L[n] && ok(L[n])) n++; return n; }
  function wdl(L) { var w = 0, d = 0, l = 0; L.forEach(function (m) { if (m.res === 'W') w++; else if (m.res === 'L') l++; else d++; }); return w + '승 ' + d + '무 ' + l + '패'; }
  function josa(t) { return t.replace(/([^\s]+)이\(가\)/g, function (x, w) { return Y.jos ? Y.jos(w, '이', '가') : w + '이'; }).replace(/([^\s]+)를 상대로/, function (x, w) { return (Y.jos ? Y.jos(w, '을', '를') : w + '를') + ' 상대로'; }); }
  function found(d, kind, ctx, H) {
    var out = [], add = function (w, k, v, f) { out.push({ w: w, k: k, v: v, f: f.filter(function (x) { return x && x[0] != null && x[0] !== ''; }) }); };
    var day = function (x) { return String(x || '').slice(0, 10); }, o = ctx.opp, on = day(ctx.date);
    var log = H.log.filter(function (m) { return m && m.date && (!m.club || m.club === d.club) && !H.friendly(m.comp) && day(m.date) < on; }).sort(function (a, b) { return day(b.date).localeCompare(day(a.date)); });
    var met = log.filter(function (m) { return m.opp === o; }), rv = null; try { rv = H.rival(d, o); } catch (e) { }
    var real = rv && rv.tier !== 'area', dn = real ? (rv.name || o + '전') : '';
    // league place after each round: used only when the chart, the table and the last result all tell the same story
    var R = ((d.chart || {}).rounds || []).filter(function (r) { return r && num(r.pos) > 0; }), a = R[R.length - 1], b = R[R.length - 2], me = (d.table || []).filter(function (t) { return t.mine; })[0];
    var fresh = a && b && me && +me.pos === +a.pos && +me.played === +a.round && +b.round === +a.round - 1, down = (d.table || []).filter(function (t) { return t.zone === 'down' && num(t.pos); }).map(function (t) { return +t.pos; }), line = down.length ? Math.min.apply(null, down) : 0;
    if (line && (d.table || []).some(function (t) { return +t.pos > line && t.zone !== 'down'; })) line = 0;   // every place under the line is a drop place, or the zones are not whole
    if (kind === 'pre') {
      var w = run(log, function (m) { return m.res === 'W'; }), l = run(log, function (m) { return m.res === 'L'; }), u = run(log, function (m) { return m.res !== 'L'; }), L = log[0];
      var gf = function (n) { return log.slice(0, n).reduce(function (t, m) { return t + (+m.gf || 0); }, 0); }, ga = function (n) { return log.slice(0, n).reduce(function (t, m) { return t + (+m.ga || 0); }, 0); };
      if (real) { var x = met[0]; add(90, 'derby', { o: o, dn: dn, fm: rv.tier !== 'derby', last: x && x.res === 'L' ? '지난 맞대결은 ' + x.gf + '-' + x.ga + ' 패배였습니다. 갚아 줄 준비가 됐습니까?' : x && x.res === 'W' ? '지난 맞대결은 ' + x.gf + '-' + x.ga + ' 승리였습니다. 이번에도 자신 있습니까?' : '' },
        [met.length ? [wdl(met), '지금까지 맞대결'] : null, x ? [x.gf + '-' + x.ga, '지난 맞대결'] : null]); }
      if (fresh && line && +a.pos >= line && +b.pos < line && L && L.res === a.res) { var safe = (d.table || []).filter(function (t) { return +t.pos === line - 1; })[0], left = num((d.status || {}).remaining);
        add(80, 'down', { from: +b.pos, to: +a.pos, left: left != null ? left : Math.max(0, (+d.chart.length || 0) - a.round) }, [[a.pos + '위', '지금 순위'], safe ? [Math.max(0, +safe.points - +me.points) + '점', '잔류권까지'] : null, [me.points + '점', me.played + '경기']]); }
      if (u >= 6 && (u - 6) % 3 === 0 && w < u) add(75, 'unb', { n: u }, [[u + '경기', '무패'], [wdl(log.slice(0, u)), '그동안'], [ga(u) + '실점', '그동안']]);
      if (l >= 2) add(70, 'lose', { n: l }, [[l + '연패', '지금'], [gf(l) + '골', '그동안 득점'], [ga(l) + '실점', '그동안']]);
      if (w === 3 || w === 5 || w > 5 && w % 2 === 1) add(60, 'win', { n: w }, [[w + '연승', '지금'], [gf(w) + '골', '그동안 득점'], [ga(w) + '실점', '그동안']]);
      return out;
    }
    var g = H.games.filter(function (x) { return x.id === ctx.id; })[0]; if (!g) return out;
    var rec = H.recs.filter(function (r) { var h = r && (r.mineHome != null ? !!r.mineHome : r.home === d.club); return r && day(r.date) === day(g.date) && (h ? r.away : r.home) === g.opp; })[0], h = rec && (rec.mineHome != null ? !!rec.mineHome : rec.home === d.club);
    var ps = g.multi ? [] : g.ps || [], sq = {}; (d.squad || []).forEach(function (p) { sq[H.clean(p.name)] = p; });
    var ev = ((rec && rec.ev) || []).filter(function (e) { return e && (e.k === 'goal' || e.k === 'og') && num(e.t) != null; }).sort(function (p, q) { return p.t - q.t; });
    var ours = ev.filter(function (e) { return !!e.home === h; }), their = ev.filter(function (e) { return !!e.home !== h; }), told = ev.length > 0 && ours.length === +g.gf && their.length === +g.ga;
    var last = function (n) { return H.last(H.clean(n)); }, season = function (n) { var p = sq[H.clean(n)]; return p && +p.goals > 0 ? [p.goals + '골', '이번 시즌'] : null; };
    var late = function (n) { var a3 = H.games.slice(0, 3).filter(function (x) { return !x.multi; }), c = a3.reduce(function (t, x) { var p = (x.ps || []).filter(function (q) { return q.n === H.clean(n); })[0]; return t + (p ? +p.g || 0 : 0); }, 0); return a3.length === 3 && c > 1 ? [c + '골', '최근 3경기'] : null; };
    var hat = ps.filter(function (p) { return +p.g >= 3; })[0]; if (hat) add(100, 'hat', { p: last(hat.n), n: +hat.g, who: hat.n }, [[hat.g + '골', '오늘'], season(hat.n), hat.r ? [(+hat.r).toFixed(1), '오늘 평점'] : null]);
    if (told && g.res === 'L' && ev.length && !!ev[0].home === h) { var eq = 0, us = 0, th = 0; ev.some(function (e) { if (!!e.home === h) us++; else th++; if (us === th) { eq = Math.round(e.t); return true; } return false; }); if (eq) add(90, 'turn', { t: eq }, [[Math.round(ev[0].t) + '′', '먼저 넣은 골'], [eq + '′', '동점 실점'], [g.gf + '-' + g.ga, '마지막 점수']]); }
    if (real && g.res === 'W') { var all = met.concat([{ res: 'W' }]); add(85, 'dwin', { o: o || g.opp, dn: dn, fm: rv.tier !== 'derby' }, [[wdl(all), '지금까지 맞대결'], [g.gf + '-' + g.ga, '오늘']]); }
    var men = ((rec && (h ? rec.hMen : rec.aMen)) || []), sub = g.res === 'W' ? men.filter(function (m, i) { return i >= 11 && m && num(m.on) > 0 && (+m.goals > 0 || +m.assists > 0); }).sort(function (p, q) { return (+q.goals || 0) - (+p.goals || 0); })[0] : null;
    if (sub) add(80, 'sub', { p: last(sub.name), on: Math.round(sub.on), who: H.clean(sub.name), did: +sub.goals > 0 ? '골을 넣었습니다' : '골을 도왔습니다' }, [[Math.round(sub.on) + '′', '교체 투입'], +sub.goals > 0 ? [sub.goals + '골', '오늘'] : [sub.assists + '도움', '오늘'], season(sub.name)]);
    var fresh1 = ps.filter(function (p) { var s = sq[H.clean(p.n)]; return +p.g > 0 && s && +s.goals === +p.g && ((d.market || {}).arrivals || []).some(function (t) { return t && H.clean(t.player) === H.clean(p.n); }); })[0];
    if (fresh1) add(78, 'first', { p: last(fresh1.n), who: fresh1.n }, [[(sq[H.clean(fresh1.n)].apps || 1) + '경기 만에', '이번 시즌 첫 골'], fresh1.r ? [(+fresh1.r).toFixed(1), '오늘 평점'] : null]);
    if (fresh && g.league !== false && g.res === 'W' && a.res === 'W' && +b.pos - +a.pos >= 2) add(70, 'up', { from: +b.pos, to: +a.pos }, [[b.pos + '위에서 ' + a.pos + '위로', '순위'], [me.points + '점', me.played + '경기']]);
    var win = told && g.res === 'W' && g.gf - g.ga === 1 && ours[+g.ga]; if (win && win.who && !win.og && win.k === 'goal') add(60, 'winner', { p: last(win.who), t: Math.round(win.t), who: H.clean(win.who) }, [[Math.round(win.t) + '′', '결승골'], season(win.who), late(win.who)]);
    return out;
  }
  // qs: the general questions already chosen. At most two situations go in front, one general question always stays.
  function mix(d, kind, ctx, qs, H) {
    var S = found(d, kind, ctx, H).sort(function (a, b) { return b.w - a.w; }), men = {}, pick = [];
    S.forEach(function (s) { if (pick.length > 1 || s.v.who && men[s.v.who]) return; if (s.v.who) men[s.v.who] = 1; pick.push(s); });   // one man, one question
    if (!pick.length) return qs;
    var made = pick.map(function (s) {
      var T = Q[s.k], L = T[1](s.v), asked = H.past.filter(function (q) { return q.sit && q.sit.k === s.k; }).length, c = L[asked % L.length];   // the next wording each time
      var plain = function (t) { return s.v.fm ? t.replace('더비를', '라이벌전을').replace('더비', '라이벌전') : t; };   // a rival FM names is not always a local derby
      return { q: josa(plain(c[0])), o: c[1].map(function (x) { return { t: x[1], tone: x[0] }; }), pick: -1, rep: REP[s.k], sit: { k: s.k, t: plain(T[0]), f: s.f.slice(0, 3) } };
    });
    var rest = qs.filter(function (q) { return !pick.some(function (s) { return SAME[s.k] && SAME[s.k].test(q.q) || s.v.who && q.q.indexOf(H.last(s.v.who)) === 0; }); });
    return made.concat((rest.length ? rest : qs).slice(-(3 - made.length)));
  }
  Y.mods.presssit = { mix: mix, Q: Q };
})();
