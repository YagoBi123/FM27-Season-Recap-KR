/* mod-fcreal.js — chat-real-v1 (jacob 12-24 '채팅 - 더 리얼리스틱하고 더욱더 여러 상황에맞는이야기들', card '여덟 가지 전부')
   The fan chat talks like a room of people, and about more than the ball. Only the words change; the window stays as it is.
     가  ① fans answer each other (2–4 turns)   ② a late comer asks the score and gets the real one, food, a typo put right, 'back in a minute'
         ③ habits and what happened in this room last match   ④ small talk when nothing has happened for a long while
     나  ⑤ a signing of the last three weeks (market.arrivals)   ⑥ the last meeting with today's opponent (recent)
         ⑦ the next fixture (next)   ⑧ the crowd at home, the trip away (crowd, home or away)
   Every line that states a fact is only said when the record says so: the score from the chat's own snapshot, names from the records.
   No weather (no record) and nothing about the opponent's transfers (no record). Nobody blames our players or tells the manager what to do.
   Runs in the window that leads the chat. Per career: 'yagobi.fcreal.<save>' = { n, u: {thread id: match no.}, brb: {nick, id} }. */
(function () {
  var Y = window.YG; if (!Y || Y.fcReal) return;
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function last(n) { var p = String(n || '').trim().split(/\s+/); return p[p.length - 1] || ''; }
  var ST = null, M = null, MAX = 16;
  function store(C) { var fk = C && C.ctx && C.ctx.fk, k = 'yagobi.fcreal.' + (fk ? String(fk).slice(15) : '_'); if (ST && ST.k === k) return ST.o; var o = null; try { o = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { }
    if (!o || typeof o !== 'object') o = { n: 0, u: {}, brb: null }; if (!o.u) o.u = {}; ST = { k: k, o: o }; return o; }
  function save() { if (!ST) return; var u = ST.o.u, n = ST.o.n; Object.keys(u).forEach(function (k) { if (n - u[k] > 12) delete u[k]; });
    try { if (Y.saveJson) Y.saveJson(ST.k, ST.o); else localStorage.setItem(ST.k, JSON.stringify(ST.o)); } catch (e) { } }
  function day(C) { if (!M || M.id !== C.id) { M = { id: C.id, n: 0, at: Date.now() + ri(20000, 40000), k: {}, sc: null, scAt: 0, scMin: 0, brb: null, end: 0, h2: 0 }; var o = store(C); if (o.id !== C.id) { o.id = C.id; o.n = (o.n || 0) + 1; } } return M; }
  function data() { return (Y.state && Y.state.data) || {}; }
  function gdate(d) { return String(d.gameDate || d.today || '').slice(0, 10); }
  function days(a, b) { var x = Date.parse(String(a).slice(0, 10)), y = Date.parse(String(b).slice(0, 10)); return isNaN(x) || isNaN(y) ? null : Math.round((y - x) / 86400000); }
  function scorers(C) { try { var d = data(), S = Y.state.mcS || (Y.mcStore && Y.mcStore(d)), ev = (S && S.live && S.live.id === C.id && S.live.ev) || [], mh = !!(C.snap && C.snap.mh);
    return ev.filter(function (e) { return e && e.k === 'goal' && !!e.home === mh && e.who && !e.og; }).map(function (e) { return last(e.who); }); } catch (e) { return []; } }
  function opp(C) { var m = (data().liveMatch || {}).match || {}, s = C.snap || {}; return String(s.mh ? m.away : m.home || ''); }

  // ---- the records behind 나 ----
  function newMan(d) { var t = gdate(d), A = (d.market && d.market.arrivals) || [], sq = d.squad || [], hit = null;
    A.forEach(function (a) { if (!a || !a.player || !a.date) return; var n = days(a.date, t); if (n == null || n < 0 || n > 21) return; if (!sq.some(function (p) { return p && p.name === a.player; })) return; if (!hit || a.date > hit.date) hit = a; });
    return hit; }
  function lastMeet(d, C) { var o = opp(C), t = String((((d.liveMatch || {}).match) || {}).date || gdate(d)).slice(0, 10); if (!o) return null;
    return (d.recent || []).filter(function (g) { return g && g.opp === o && /^[WDL]$/.test(g.res || '') && String(g.date || '').slice(0, 10) < t; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; })[0] || null; }
  function nextGame(d, C) { var t = String((((d.liveMatch || {}).match) || {}).date || gdate(d)).slice(0, 10);
    var g = (d.next || []).filter(function (x) { return x && x.opp && String(x.date || '').slice(0, 10) > t; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; })[0]; if (!g) return null;
    return { o: g.opp, home: g.home === true, away: g.home === false, in: days(t, g.date) }; }
  function fullHome(d) { var c = d.crowd || {}; return c.last > 0 && c.best > 0 && c.last >= c.best * 0.95 && (c.homeGames || 0) >= 3; }

  // ---- the book. A thread = [id, steps]; a step = [speaker 0–3, text, answers speaker n]. Speakers are different people. ----
  var T = {
    talk: [
      ['t1', [[0, '다들 오늘 누가 넣을 것 같아?'], [1, '난 {p} 한 표', 0], [2, '나도 {p}', 1], [0, '{p} 인기 많네 ㅋㅋ']]],
      ['t2', [[0, '홈 유니폼이 예쁘냐 원정이 예쁘냐'], [1, '무조건 홈이지', 0], [2, '난 원정에 한 표', 0], [1, '이 방은 취향이 반반이네']]],
      ['t3', [[0, '직관이 낫냐 집에서 보는 게 낫냐'], [1, '직관은 소리가 다름', 0], [2, '집은 다시보기가 되잖아', 1], [0, '결론: 둘 다 하면 됨 ㅋㅋ']]],
      ['t4', [[0, '우리 응원가 중에 뭐가 제일 좋아?'], [1, '골 넣고 부르는 그거', 0], [2, '난 입장할 때 노래', 0], [1, '둘 다 오늘 부르자']]],
      ['t5', [[0, '{p} 유니폼 살까 고민 중'], [1, '사 오늘 사', 0], [2, '난 이미 샀음 ㅋㅋ', 0], [0, '…결제하고 옴']]],
      ['t6', [[0, '이 방 사람들 응원 몇 년 차야?'], [1, '난 올해 처음', 0], [2, '어릴 때부터 봄', 0], [1, '선배님들 많네 ㅋㅋ', 2]]],
      ['t7', [[0, '오늘 {p} 표정이 좋다'], [1, '나도 그렇게 봄', 0], [2, '표정까지 보고 있어 ㅋㅋ', 0]]],
      ['t8', [[0, '축구는 보는 게 더 힘든 듯'], [1, '뛰는 사람이 들으면 웃겠다', 0], [0, '내 심장도 90분 뛴다고'], [2, 'ㅋㅋㅋ 인정', 0]]],
      ['t9', [[0, '{o} 팬들도 지금 채팅하고 있겠지'], [1, '거긴 분위기 어떨까', 0], [2, '우리 방이 더 재밌을걸', 1]]],
      ['t10', [[0, '경기 날은 하루가 왜 이렇게 길지'], [1, '난 아침부터 이것만 기다림', 0], [2, '일이 손에 안 잡히는 날', 0]]],
      ['t11', [[0, '우리 팀 응원한 거 후회한 적 있음?'], [1, '속 쓰린 날은 있어도 후회는 없지', 0], [2, '이미 못 빠져나감 ㅋㅋ', 0], [0, '다 같은 마음이네']]],
      ['t12', [[0, '다들 골 들어가면 뭐 해?'], [1, '일단 소리 지름', 0], [2, '난 채팅창에 ㅋ만 침', 0], [1, '그건 나도 ㅋㅋㅋ', 2]]],
      ['t13', [[0, '경기 볼 때 자리 정해져 있는 사람?'], [1, '소파 왼쪽 끝 고정', 0], [2, '난 서서 봄 앉으면 불안함', 0], [0, '다들 자기만의 방식이 있네']]],
      ['t14', [[0, '{p} 같은 선수가 우리 팀이라 다행'], [1, '그건 진짜 그래', 0], [2, '오래오래 같이 가자', 0]]]
    ],
    late: [
      ['l1', [[0, '방금 옴 지금 몇 대 몇?'], [1, '{sc}', 0], [0, '{th}']]],
      ['l2', [[0, '늦었다 ㅠ 지금 어떻게 됐어?'], [1, '{sc}', 0], [2, '어서 와 자리 남았어', 0]]],
      ['l3', [[0, '퇴근하고 이제 켰다 스코어 좀'], [1, '{sc}', 0], [0, '{th}']]],
      ['l4', [[0, '뭐 놓친 거 있어? 방금 들어옴'], [1, '{sc}', 0], [2, '지금부터 보면 됨', 0]]],
      ['l5', [[0, '지금 들어온 사람 손'], [1, '나도 방금 옴', 0], [2, '{sc}', 1], [1, '고마워 ㅋㅋ', 2]]],
      ['l6', [[0, '씻고 왔더니 벌써 시작했네'], [1, '{sc}', 0], [0, '{th}']]]
    ],
    food: [
      ['f1', [[0, '치킨 왔다 먹으면서 본다'], [1, '이 시간에 치킨은 반칙이지', 0], [2, '부럽다 난 물만 마심', 0]]],
      ['f2', [[0, '라면 끓이러 가야 하는데 못 일어나겠다'], [1, '지금 가면 꼭 뭔 일 생김', 0], [0, '그래서 못 가는 중 ㅋㅋ']]],
      ['f3', [[0, '다들 뭐 먹으면서 봐?'], [1, '맥주 한 캔', 0], [2, '귤 까먹는 중', 0], [0, '난 과자 벌써 다 먹음']]],
      ['f4', [[0, '배달이 하필 지금 옴'], [1, '뛰어 갔다 와', 0], [0, '다녀옴 놓친 거 없지?'], [1, '없어 ㅋㅋ', 0]]],
      ['f5', [[0, '커피 식는 줄도 모르고 봤네'], [1, '난 아예 타 놓고 잊음', 0]]]
    ],
    typo: [
      ['y1', [[0, '오늘 진짜 재밌닫'], [0, '재밌다*'], [1, 'ㅋㅋㅋ 손이 떨렸나', 0]]],
      ['y2', [[0, '우리 팀 화이틴'], [0, '화이팅*'], [1, '화이틴도 좋은데 ㅋㅋ', 0]]],
      ['y3', [[0, '심장이 넘 뚜니다'], [0, '뜁니다*'], [1, '많이 긴장했네 ㅋㅋㅋ', 0]]],
      ['y4', [[0, '끝까지 가즈'], [0, '가자*'], [1, '가즈도 느낌 있다', 0]]],
      ['y5', [[0, '오늘 응워 간다'], [0, '응원*'], [1, '급하게 치셨네 ㅋㅋ', 0]]]
    ],
    brb: [
      ['b1', [[0, '잠깐 설거지하고 옴 골 넣지 마'], [1, '그러면 꼭 들어가던데', 0]]],
      ['b2', [[0, '화장실 좀 다녀올게'], [1, '네가 가면 뭔 일 나던데 ㅋㅋ', 0]]],
      ['b3', [[0, '전화 와서 잠깐 나갔다 옴'], [1, '빨리 와 놓치면 아깝다', 0]]],
      ['b4', [[0, '빨래 좀 널고 올게 3분만'], [1, '그 3분이 제일 위험함', 0]]]
    ],
    jinx: [
      ['j1', [[0, '오늘도 같은 양말 신고 왔다'], [1, '그 양말 몇 경기째야 ㅋㅋ', 0], [0, '이기는 동안은 안 바꾼다']], 'run'],
      ['j2', [[0, '지난번이랑 같은 자리에서 보는 중'], [1, '이긴 자리는 지켜야지', 0]], 'run'],
      ['j3', [[0, '이긴 날 먹은 거 오늘도 똑같이 먹음'], [1, '징크스에 진심이네 ㅋㅋ', 0], [0, '효과 있으니까 계속함']], 'run'],
      ['j4', [[0, '지난번에 {b} 없을 때 골 났잖아'], [1, 'ㅋㅋㅋ 그거 기억난다', 0], [2, '{b} 오늘도 부탁한다', 0]], 'brb'],
      ['j5', [[0, '나는 골 장면 때 눈 감는 버릇 있음'], [1, '그럼 골을 언제 봐 ㅋㅋ', 0], [0, '다시보기로 봄']]],
      ['j6', [[0, '경기 날엔 꼭 같은 머플러 맴'], [1, '난 같은 모자', 0], [2, '다들 하나씩은 있구나', 0]]]
    ],
    lull: [
      ['q1', [[0, '오늘 경기 좀 조용하네'], [1, '이런 날이 한 방에 갈리더라', 0], [2, '그 한 방이 우리 거면 좋겠다', 1]]],
      ['q2', [[0, '다들 오늘 어디서 봐?'], [1, '집 소파. 이불까지 덮음', 0], [2, '난 지하철에서 폰으로', 0], [1, '내릴 역 지나치지 마 ㅋㅋ', 2]]],
      ['q3', [[0, '골이 안 나오니까 손톱만 뜯는 중'], [1, '난 다리 떠는 중', 0], [2, '다들 건강 챙겨 ㅋㅋ', 0]]],
      ['q4', [[0, '조용할 때 물 한 잔씩 마셔'], [1, '이 방 챙겨주는 사람 있네', 0]]],
      ['q5', [[0, '한참 조용하다 한 골만 나와라'], [1, '기다린 만큼 더 좋을 거야', 0]]],
      ['q6', [[0, '이럴 때 채팅이라도 있어서 다행'], [1, '혼자 봤으면 더 떨렸을 듯', 0], [2, '같이 보니까 버틴다', 0]]],
      ['q7', [[0, '{clk}'], [1, '{clk2}', 0]], 'night'],
      ['q8', [[0, '골 나오면 깨워줘'], [1, '자지 말고 봐 ㅋㅋ', 0], [0, '눈은 뜨고 있음']]]
    ],
    xfer: [
      ['x1', [[0, '{n} 온 지 얼마 안 됐지'], [1, '{c}에서 왔잖아', 0], [2, '빨리 적응하면 좋겠다', 0]]],
      ['x2', [[0, '이적 시장 소식 보는 재미가 있었다'], [1, '{n} 왔을 때 좋았음', 0], [2, '유니폼 입은 사진 저장함', 1]]],
      ['x3', [[0, '{n} 응원가 벌써 만들어야 하나'], [1, '이름이 입에 잘 붙어', 0], [2, '첫 골 넣으면 바로 만들자', 0]]],
      ['x4', [[0, '새로 온 {n} 기대하는 사람'], [1, '손 ㅋㅋ', 0], [2, '{c} 때부터 봤는데 좋은 선수야', 0]]],
      ['x5', [[0, '{n} 오고 나서 방 분위기 좋아짐'], [1, '새 얼굴은 늘 설레지', 0]]]
    ],
    h2L: [
      ['hL1', [[0, '지난번 {o}전 기억나냐'], [1, '그날 집 가는 길 진짜 길었다', 0], [2, '오늘은 갚아주는 날이다', 0]]],
      ['hL2', [[0, '{o}한테 진 거 아직 안 잊었다'], [1, '나도. 오늘 돌려주자', 0]]],
      ['hL3', [[0, '지난 {o}전 진 날 잠을 못 잤음'], [1, '오늘은 푹 자게 해 주라', 0], [2, '나도 그날 생각남', 0]]],
      ['hL4', [[0, '{o}전은 지난번 일 때문에 더 떨림'], [1, '그래서 더 이기고 싶다', 0]]]
    ],
    h2W: [
      ['hW1', [[0, '지난번에 {o} 이겼잖아'], [1, '그날 기억 좋다', 0], [2, '그래도 방심은 금물', 0]]],
      ['hW2', [[0, '지난번 {o} 이긴 기억에 든든'], [1, '오늘도 그 기분 내자', 0]]],
      ['hW3', [[0, '지난 {o}전 본 사람?'], [1, '그날 이겨서 종일 기분 좋았지', 0], [2, '오늘도 그렇게 끝나길', 1]]]
    ],
    h2D: [
      ['hD1', [[0, '지난번 {o}전은 비겼지'], [1, '오늘은 결판 내자', 0]]],
      ['hD2', [[0, '{o}랑은 지난번에 승부를 못 냈잖아'], [1, '그래서 오늘이 더 궁금함', 0], [2, '이번엔 우리가 웃자', 0]]]
    ],
    h2G: [   // we score against a side that beat us last time
      ['hG1', [[0, '이거지!! 지난번 빚 갚는다'], [1, '그날 생각나서 더 좋다', 0]]],
      ['hG2', [[0, '지난번엔 우리가 울었는데'], [1, '오늘은 다르다', 0]]]
    ],
    h2F: [   // full time win after losing the last meeting
      ['hF1', [[0, '지난번 {o}전 패배 오늘 갚았다'], [1, '이제 그 경기 잊을 수 있다', 0], [2, '난 못 잊음. 그래도 좋다 ㅋㅋ', 1]]],
      ['hF2', [[0, '{o}한테 설욕 성공'], [1, '기다린 보람 있다', 0]]]
    ],
    next: [
      ['n1', [[0, '다음이 {w} {no} {ha}이네'], [1, '{tight}', 0], [2, '다음 경기 방에서 또 봐', 0]]],
      ['n2', [[0, '다음 상대가 {no}지?'], [1, '맞아 {ha}', 0], [2, '{tight}', 1]]],
      ['n3', [[0, '{no}전도 같이 보자'], [1, '당연하지 {w}이잖아', 0]]],
      ['n4', [[0, '벌써 다음 {no}전 생각하는 사람'], [1, '나 ㅋㅋ', 0], [2, '{ha2}', 0]]]
    ],
    home: [
      ['c1', [[0, '요즘 홈 관중 진짜 많다'], [1, '지난 홈경기도 거의 꽉 찼잖아', 0], [2, '표 구하기 힘들어졌어', 0]], 'full'],
      ['c2', [[0, '홈에서 듣는 응원 소리가 최고'], [1, '중계로도 다 들림', 0]]],
      ['c3', [[0, '오늘 직관 간 사람 있어?'], [1, '나 지금 현장 ㅋㅋ', 0], [2, '부럽다 소리 질러 줘', 1]]],
      ['c4', [[0, '중계 화면에 우리 깃발 잡혔다'], [1, '저 깃발 내 옆자리 형 거임 ㅋㅋ', 0]]],
      ['c5', [[0, '다음 홈경기는 나도 간다'], [1, '같이 가자 자리 맡아 둘게', 0]]]
    ],
    away: [
      ['a1', [[0, '원정 간 사람들 대단하다'], [1, '나 지금 원정석 ㅋㅋ', 0], [2, '조심히 다녀와', 1]]],
      ['a2', [[0, '원정석 소리가 여기까지 들림'], [1, '수는 적어도 목소리는 안 짐', 0]]],
      ['a3', [[0, '{o} 원정 가 본 사람?'], [1, '가는 길이 좀 멀었어', 0], [2, '그래도 가면 재밌지', 1]]],
      ['a4', [[0, '원정 버스 탄 사람들 화이팅'], [1, '돌아오는 길은 웃으면서 오자', 0]]]
    ]
  };

  function pickT(C, kind, ok) { var o = store(C), L = T[kind].filter(function (t) { return !ok || ok(t); }); if (!L.length) return null;
    L = L.map(function (t) { return [o.u[t[0]] || 0, Math.random(), t]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); return L[0][2]; }
  function people(A, n, first) { var W = [], per = [first || 'jjin', 'crowd', 'jjin', 'crowd', 'old', 'joke'], i = 0, g = 0;
    while (W.length < n && g++ < 14) { var w = A.pick(per[i++ % per.length]) || A.pick('jjin'); if (w && !w.staff && w.per !== 'rival' && w.per !== 'troll' && W.indexOf(w) < 0) W.push(w); } return W.length >= n ? W : null; }
  function fits(w, tx, re) { return tx.length + String(w.nick || '').length * 0.85 + (re ? String(re).length * 0.7 + 2 : 0) <= 40; }
  // says one thread; false when a word is missing or a line would not fit in the chat row
  function run(C, A, kind, t, V, first, t0) {
    var steps = t[1], n = 0; steps.forEach(function (s) { n = Math.max(n, s[0] + 1); });
    var W = (V && V.W) || people(A, n, first); if (!W) return false;
    var out = [], bad = 0;
    steps.forEach(function (s) { var tx = s[1].replace(/\{(\w+)\}/g, function (m, k) { var v = V && V[k]; if (v == null || v === '') bad = 1; return v; }), w = W[s[0]], re = s[2] != null ? W[s[2]].nick : '';
      if (re && !fits(w, tx, re)) re = ''; if (!fits(w, tx, '')) bad = 1; out.push([w, tx, re]); });
    if (bad) return false;
    var at = t0 || 0; out.forEach(function (x, i) { if (i) at += ri(2400, 4600); A.say(x[0], x[1], at, x[2]); });
    var o = store(C), D = day(C); o.u[t[0]] = o.n; D.n++; D.k[kind] = (D.k[kind] || 0) + 1; D.at = Date.now() + at + ri(38000, 70000); D.W = W; save(); return true;
  }
  function scoreWord(s) { var u = s.us || 0, t = s.ts || 0; return u === t ? (u ? u + '-' + t + ' 비기는 중' : '아직 0-0이야') : u > t ? u + '-' + t + ' 이기는 중' : u + '-' + t + ' 지는 중 ㅠ'; }
  function star(C) { var sc = scorers(C); if (sc.length) return sc[sc.length - 1]; var R = ((C.snap && C.snap.men) || []).filter(function (p) { return p && p.name && p.rating >= 6.8 && !p._gone; }); return R.length ? last(rnd(R).name) : ''; }
  function wins(d) { var n = 0, R = (d.recent || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }); for (var i = 0; i < R.length && R[i].res === 'W'; i++) n++; return n; }

  function tick(C, FC, A) {
    var D = day(C), s = C.snap || {}, now = Date.now(), d = data(), min = s.min || 0, o = store(C);
    if (C.over || C.so || !s.scoreOK || C.spW) return;
    var sc = (s.us || 0) + '-' + (s.ts || 0);
    if (D.sc == null) { D.sc = sc; D.us = s.us || 0; D.scMin = min; }
    if (D.sc !== sc) {   // a goal: the room has its own lines for it; ours wait, and two small things follow from it
      var ours = (s.us || 0) > D.us; D.sc = sc; D.us = s.us || 0; D.scAt = now; D.scMin = min; D.at = Math.max(D.at, now + ri(30000, 45000));
      if (ours && D.brb && now - D.brb.at < 240000 && !D.brb.hit) { D.brb.hit = 1; var w = D.brb.w, f = A.pick('jjin', w.nick);
        if (f && fits(f, 'ㅋㅋㅋ 진짜 들어갔어', '')) A.say(f, rnd(['ㅋㅋㅋ 진짜 들어갔어', w.nick + ' 오늘 돌아오지 마', '이 방 징크스 무섭다']), ri(14000, 18000));
        A.say(w, rnd(['뭐야 나 없을 때 넣었어?', '돌아오니까 골이 나 있네', '내가 자리 비운 덕이다 ㅋㅋ']), ri(26000, 32000)); o.brb = { nick: w.nick, id: C.id }; save(); }
      if (ours && !D.h2 && D.meet && D.meet.res === 'L') { D.h2 = 1; var tg = pickT(C, 'h2G'); if (tg) run(C, A, 'h2G', tg, { o: D.oShort }, 'old', ri(15000, 20000)); }
      return;
    }
    if (D.n >= MAX || now < D.at || now - D.scAt < 30000 || min < 2 || min > 88 || (C.bigTo && C.bigTo > now)) return;
    if (!D.init) { D.init = 1; D.meet = lastMeet(d, C); D.oShort = (A.os && A.os()) || opp(C); D.man = newMan(d); D.nx = nextGame(d, C); }
    var k = D.k, C1 = [], p = star(C), calm = min - D.scMin;
    function add(w, kind, fn) { if (w > 0) C1.push([w, kind, fn]); }
    // 나: what the records allow, early in the match first
    if (D.meet && !k.h2 && min <= 20) add(9, 'h2', function () { var kk = 'h2' + D.meet.res, t = pickT(C, kk); return t && run(C, A, kk, t, { o: D.oShort }, 'old'); });
    if (D.man && (k.xfer || 0) < 1 && min >= 8) add(4, 'xfer', function () { var t = pickT(C, 'xfer'); return t && run(C, A, 'xfer', t, { n: last(D.man.player), c: D.man.club }, 'xfer'); });
    if ((k.place || 0) < 1 && min >= 12) add(3, 'place', function () { var kk = s.mh ? 'home' : 'away', full = s.mh && fullHome(d), t = pickT(C, kk, function (x) { return x[2] !== 'full' || full; }); return t && run(C, A, kk, t, { o: D.oShort }, 'live'); });
    if (D.nx && !k.next && min >= 75 && (s.us || 0) - (s.ts || 0) >= 2) add(4, 'next', function () { return sayNext(C, A, D.nx); });
    // 가
    if ((k.talk || 0) < 4) add(5, 'talk', function () { var t = pickT(C, 'talk', function (x) { return p && !(x[0] === 't1' && Y.fcGoalMan && !Y.fcGoalMan(s, p)) || x[1].every(function (st) { return st[1].indexOf('{p}') < 0; }); }); return t && run(C, A, 'talk', t, { p: p, o: D.oShort }); });
    if ((k.late || 0) < 2 && min >= 10 && min <= 80) add(3, 'late', function () { var t = pickT(C, 'late'), sn = scorers(C); return t && run(C, A, 'late', t, { sc: scoreWord(s), th: (s.us || 0) > (s.ts || 0) ? (sn.length ? '오 ' + sn[sn.length - 1] + ' 골 놓쳤네 ㅠ' : '오 좋은데?') : (s.us || 0) < (s.ts || 0) ? '아직 시간 있다 가자' : '딱 맞춰 왔네' }, 'newb'); });
    if (!k.food && min >= 15) add(2, 'food', function () { var t = pickT(C, 'food'); return t && run(C, A, 'food', t, null, 'joke'); });
    if (!k.typo && min >= 5) add(1.5, 'typo', function () { var t = pickT(C, 'typo'); return t && run(C, A, 'typo', t); });
    if (!k.brb && min >= 20 && min <= 75) add(2, 'brb', function () { var t = pickT(C, 'brb'); if (!t || !run(C, A, 'brb', t)) return false; D.brb = { w: D.W[0], at: Date.now() }; return true; });
    if (!k.jinx && min <= 60) add(2.5, 'jinx', function () { var run2 = wins(d) >= 2, b = o.brb && o.brb.id !== C.id && A.byNick(o.brb.nick) ? o.brb.nick : '';
      var t = pickT(C, 'jinx', function (x) { return x[2] === 'run' ? run2 : x[2] === 'brb' ? !!b : true; }); if (!t) return false; var ok = run(C, A, 'jinx', t, { b: b }, 'old'); if (ok && t[2] === 'brb') { o.brb = null; save(); } return ok; });
    if (calm >= 20 && min >= 22 && min <= 85 && (k.lull || 0) < 3) add(8, 'lull', function () { var h = new Date().getHours(), night = h >= 0 && h < 5, t = pickT(C, 'lull', function (x) { return x[2] !== 'night' || night; });
      return t && run(C, A, 'lull', t, { clk: '이 시간까지 안 자고 보는 사람 손', clk2: '나 ㅋㅋ 내일 일찍 일어나야 하는데' }); });
    if (!C1.length) { D.at = now + 30000; return; }
    var tot = 0; C1.forEach(function (c) { tot += c[0]; }); var q = Math.random() * tot, pick = C1[0];
    for (var i = 0; i < C1.length; i++) { q -= C1[i][0]; if (q <= 0) { pick = C1[i]; break; } }
    var ok = false; try { ok = pick[2](); } catch (e) { if (Y.diag) Y.diag('fcreal', e); }
    if (pick[1] === 'h2') k.h2 = 1; if (pick[1] === 'place') k.place = 1; if (pick[1] === 'next' && ok) k.next = 1;
    if (!ok) D.at = now + 12000;
  }
  function sayNext(C, A, nx, t0) {
    var w = nx.in === 1 ? '내일' : nx.in === 2 ? '이틀 뒤' : nx.in === 3 ? '사흘 뒤' : nx.in > 3 && nx.in <= 8 ? '다음 주' : '', ha = nx.home ? '홈' : nx.away ? '원정' : '';
    var V = { no: nx.o, w: w, ha: ha, tight: nx.in != null && nx.in <= 3 ? '쉴 틈이 없네' : nx.home ? '홈이라 좋다' : '그때도 같이 보자', ha2: nx.home ? '홈이니까 직접 갈까 고민 중' : nx.away ? '원정이라 집에서 본다' : '그날도 여기서 보자' };
    var t = pickT(C, 'next', function (x) { return x[1].every(function (st) { return (w || st[1].indexOf('{w}') < 0) && (ha || st[1].indexOf('{ha}') < 0); }); });
    return !!t && run(C, A, 'next', t, V, 'jjin', t0);
  }
  // full time: the last meeting is settled, then the room looks at the next fixture
  function end(C, FC, kind, A) {
    var D = day(C); if (D.end) return; D.end = 1; var d = data(), t0 = ri(9000, 12000);
    try { if (!D.init) { D.meet = lastMeet(d, C); D.oShort = (A.os && A.os()) || opp(C); D.nx = nextGame(d, C); }
      if (kind === 'ftW' && D.meet && D.meet.res === 'L') { var t = pickT(C, 'h2F'); if (t && run(C, A, 'h2F', t, { o: D.oShort }, 'old', t0)) t0 += ri(11000, 14000); }
      if (D.nx && !D.k.next) sayNext(C, A, D.nx, t0); } catch (e) { if (Y.diag) Y.diag('fcreal', e); }
    save();
  }
  Y.fcReal = { tick: tick, end: end, _book: T, _day: function () { return M; }, _store: function (C) { return store(C); }, _rec: { newMan: newMan, lastMeet: lastMeet, nextGame: nextGame, fullHome: fullHome }, _score: scoreWord };
})();
