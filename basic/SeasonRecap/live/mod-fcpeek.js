/* mod-fcpeek.js — chat-peek-v1 (jacob 12-24, card '상대 팬 채팅방 엿보기')
   About nine seconds after our goal the chat over the game (and the chat tab) looks into the other club's fan chat for about 20 seconds, then comes back.
     - the box stays as it is, only its lines change; a strip on top says whose room it is
     - at most three times a match, never twice within six match minutes, never after a goal against us, in a shoot-out or after full time
     - our own room waits meanwhile (its lines are moved back, none is lost); a goal against us or a goal taken back ends the look at once
   The lines say only what the score, the minute, home/away and the scorer tell. The rows live in C.peek and never enter our room (C.msgs), its saved state or its counts.
   Loaded by mod-fanchat.js at our first goal. Per career: 'yagobi.fcpeek.<save>' = the lines said lately, so the same one waits its turn. */
(function () {
  var Y = window.YG; if (!Y || Y.fcPeek) return;
  var WAIT = 9000, DUR = 20000, GAP = 6, MAX = 3, KEEP = 320;
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function last(n) { var p = String(n || '').trim().split(/\s+/); return p[p.length - 1] || ''; }
  // {o} their club · {c} our club · {g} our scorer · {s} the score, theirs first
  var L = {
    // what they were writing before the goal, by the score then (from their side)
    bUp: ['오늘 느낌 좋다', '이대로만 가자', '한 골 더 넣고 편하게 보자', '이기고 있으니까 치킨 맛있다', '오늘은 편하게 보네', '이 점수 지키기만 해', '벌써 기분 좋음 ㅋㅋ', '다음 골도 우리가 넣자', '이런 날도 있어야지', '리드하고 있으니 여유롭다', '지금 채팅방 분위기 최고네', '이 맛에 본다', '오늘 저녁은 고기다', '한 골 더 나오면 치킨 쏜다', '리드 지키는 법 좀 배웠나 보다', '이대로 끝나라 제발', '오늘 우리 팀 맞음? ㅋㅋ', '승점 냄새 난다'],
    bLv: ['슬슬 우리가 넣을 때 됐다', '한 골 싸움이네', '느낌상 우리가 먼저 넣는다', '지금 분위기 괜찮은데?', '한 골만 넣자 제발', '이러다 한 방 나온다', '비겨도 나쁘진 않은데', '집중하자 집중', '오늘 왠지 이길 것 같음', '아직 모른다 이 경기', '한 골이면 될 듯', '먼저 넣는 쪽이 이기겠다', '조금만 더 밀어붙이자', '왜 이렇게 떨리지', '지금이 넣을 타이밍인데', '느낌 온다 느낌 와', '한 골만 나오면 소리 지를 준비 끝', '조용히 한 방 노리자'],
    bDn: ['하나 들어가면 모른다', '아직 시간 있다', '여기서 더 먹으면 안 된다', '일단 한 골만 따라가자', '천천히 하자 천천히', '분위기만 바꾸면 되는데', '일단 하나만 넣어 보자', '포기하긴 이르지', '다음 골이 중요하다', '여기서부터 시작이다', '동점만 만들어 보자', '하나만 들어가면 분위기 바뀐다', '아직 접을 때 아니다', '힘내라 진짜', '이럴 때일수록 응원하자', '한숨만 나온다 근데 본다', '하나 넣고 다시 얘기하자', '오늘 역전하면 전설이다'],
    bAny: ['치킨 언제 와', '오늘 몇 명이나 보고 있음?', '나 방금 들어왔는데 어때', '라면 물 올리고 옴', '중계 안 밀리는 사람?', '오늘 유니폼 입고 보는 중', '다들 어디서 봄?', '화장실 갔다 와도 됨?', '나만 화면 느림?', '과자 다 먹었다', '맥주 한 캔 땄음', '오늘 채팅 왜 이렇게 조용해', '엄마가 소리 줄이래', '내일 출근인데 보고 있다', '친구들이랑 보는 중', '방금 온 사람 손', '이거 보려고 일찍 퇴근함', '이불 속에서 보는 중', '고양이가 화면 가림', '커피 두 잔째', '다들 저녁은 먹었나', '오늘도 여기 있는 사람들 반갑다'],
    // the first seconds
    hit: ['아…', '아 진짜', '아니 이걸 먹네', '방금 뭐임', '아 왜 하필 지금', '잠깐 눈 뗐는데 먹혔네', '화장실 간 사이에 먹음?', '아 치킨 떨어뜨렸다', '골 들어간 거 맞음?', '제발 취소돼라', '깃발 안 올라감?', '하…', 'ㅠㅠㅠㅠ', '소리 끔', '아 싫다 진짜', '방금 안 본 걸로 하자', '심장 내려앉음', '이게 들어가네', '어?', '어어 하다가 먹었네', '아니 잠깐만', '방금 뭐가 지나갔냐', '말하자마자 먹네', '누가 설레발쳤냐', '채팅 치다가 못 봤다', '아 물 쏟았다', '리모컨 어디 갔냐', '다시 보기 안 볼래', '한숨만 나온다', '왜 나 볼 때만 먹냐', '내가 봐서 그런가', '잠깐 안 볼게', '이건 꿈이다', '아이고…', '또 이런다 또', '순간 정적 뭐냐 ㅋㅋ', '말이 안 나온다', '눈 감았다 뜨니 골', '아 방금까지 좋았는데', '골 소리 옆집에서 먼저 들림'],
    // the score after it, from their side
    lv: ['다 잡았는데 따라잡혔네', '리드가 사라졌다', '이러면 다시 시작이네', '아 이기고 있었는데', '방금까지 웃고 있었는데', '왜 꼭 쉽게 못 가냐', '{s} 됐네 하…', '다시 넣으면 되지 뭐', '비기면 진 기분일 듯', '원점이네 원점', '이제부터 진짜 시작이다', '리드는 왜 늘 짧냐', '괜찮아 다시 앞서면 돼', '아까 그 여유 어디 갔냐', '동점이 제일 떨린다', '다시 처음부터 하자'],
    up: ['그래도 아직 이기고 있다', '쫓아온다 쫓아와', '괜히 불안해지네', '한 골 차 무섭다 진짜', '이거 지킬 수 있는 거지?', '갑자기 손에 땀 난다', '편하게 볼 팔자가 아니네', '한 골만 더 넣고 쉬자', '이제 진짜 집중해야 된다', '아직 우리가 앞이다 진정해', '시계 빨리 가라 제발', '쉽게 가는 날이 없네', '하나 더 넣어야 안심되겠다', '다음 골은 우리 거다'],
    upBig: ['그래도 아직 여유 있다', '한 골쯤은 줄 수 있지', '이 점수면 괜찮아', '집중력 떨어진 듯', '설마 따라오진 않겠지', '그래 하나쯤은 뭐', '다시 하나 넣으면 된다', '표정 관리 중', '그래도 이기는 중이다', '방심은 하지 말자'],
    dn1: ['한 골 차면 아직 모른다', '한 골 정도는 따라간다', '이제 우리가 쫓아가야 하네', '바로 하나 넣어 주면 안 되냐', '아직 한 골 차다 진정해', '{c} 오늘 왜 이렇게 잘해', '한 골이면 원점이다', '딱 한 골이다 한 골', '아직 끝난 거 아니다', '바로 갚아 주자', '얼른 하나 돌려주자', '분위기 넘어가면 안 되는데', '여기서 무너지지만 말자', '{c} 기세 좋네 인정', '금방 따라간다고 믿는다'],
    dn2: ['두 골 차는 좀 크다', '이걸 언제 따라가', '일단 하나부터 넣자', '채널 돌릴까 말까', '그래도 끝까지는 본다', '{s} 이 점수 실화냐', '저녁이나 먹으러 간다', '오늘은 날이 아닌가 봐', '하나 넣고 나서 생각하자', '채팅 치는 것도 힘 빠진다', '{c} 오늘 뭐 먹고 왔냐', '그래도 두 골이면 해 볼 만해', '응원은 계속한다', '마음 비우고 본다', '한 골이라도 보고 자자'],
    dn3: ['점수판 그만 보여 줘', '나 먼저 잔다', '이제 그냥 웃음 나옴 ㅋㅋ', '채널 돌린다…', '{s}… 내일 어떻게 출근하냐', '오늘 경기 안 본 걸로 하자', '치킨이나 먹자', '다음 경기 보러 가자', '이제 결과는 안 본다', '{c} 그만 넣어도 돼 진짜', '눈 감고 듣기만 한다', '오늘 채팅방이 제일 재밌다', '한 골만 넣어 줘 그거면 돼', '다음 경기 예고나 보자', '그래도 유니폼은 예쁘다'],
    dn5: ['몇 골인지 이제 안 센다', '{s}… 숫자 맞냐 이거', '오늘 우리 방 주제는 저녁 메뉴다', '이 정도면 {c} 응원가 외우겠다', '점수판에 자리가 모자라겠다', '아무 말이나 하자 축구 빼고', '우리 골키퍼 물 좀 갖다줘라', '한 골 넣으면 우승한 것처럼 울 거다', '알람 맞춰 놓고 잔다 깨우지 마', '오늘 일은 다 같이 잊자', '내일 회사에 {c} 팬 있는데 어떡하냐', '이 와중에 채팅은 재밌네 ㅋㅋ'],
    agg: ['합계는 보지 말자 우리', '합계 계산하다 폰 껐다', '1차전 다시 하면 안 되냐', '두 경기 합치니까 더 아프다', '1차전 때 넣어 뒀어야 했는데', '다음 라운드 일정 지웠다'],
    // the clock
    late: ['이 시간에 먹으면 어떡해', '시간도 없는데 하필', '몇 분 남았냐', '심장에 안 좋다 이 경기', '끝나기 직전에 이러기냐', '시계 좀 빨리 가라', '다 와서 이러네', '휘슬 언제 불어', '손톱 다 물어뜯었다', '왜 꼭 막판이냐', '이 시간대가 제일 무서워'],
    lateDn: ['아직 안 끝났다 올라가자', '마지막 하나만 제발', '골키퍼도 올라가야 하나', '추가 시간 많이 줘라', '한 번은 온다 기회', '끝날 때까지 자리 지킨다'],
    early: ['아직 시작인데 벌써?', '자리 앉자마자 먹네', '시간은 많다 괜찮아', '아직 몸도 안 풀렸는데', '시작부터 이러면 길다', '이제 막 켰는데 뭐야'],
    // where they are
    home: ['우리 홈인데 왜 저쪽이 더 시끄럽냐', '홈에서 이러면 안 되지', '원정석만 신났네', '{c} 원정 팬들 목소리 크다 진짜', '홈 관중석 갑자기 조용해짐', '우리 구장인데 원정 온 기분', '우리 관중석 표정 봐', '홈 팬들 힘내라', '경기장 간 친구 말이 없다', '홈에서는 다를 줄 알았지', '매점 줄 서다가 골 먹은 사람 손'],
    away: ['원정이라 더 힘드네', '{c} 홈 함성 장난 아니다', '원정 간 사람들 힘내라', '저 구장 소리 왜 이렇게 커', '원정석 친구한테 답이 없다', '집에 오는 길 멀겠다', '원정 버스 분위기 어떡하냐', '{c} 홈이 만만치 않네', '원정 간 형님들 고생이다', '먼 길 갔는데 이러기냐', '남의 집에서 이기기 어렵다'],
    // the scorer (known, not an own goal or a penalty)
    man: ['{g} 저 선수 누가 막기로 했음?', '{g} 이름 외워 버렸다', '{g} 우리 팀 오면 안 되나', '{g} 오늘 컨디션 좋아 보이더라', '저 {g} 좀 붙어 있어 줘', '{g} 또 넣을까 봐 무섭다', '{g}한테 공이 가면 안 됐는데', '{g} 오늘 꿈에 나올 듯', '{g} 누군지 검색해 봄', '아 {g} 진짜 얄밉다 ㅋㅋ', '{g} 인정한다 인정해'],
    man2: ['{g} 또 너냐', '{g} 오늘 혼자 다 넣네', '{g} 공 좀 그만 줘', '아니 {g} 두 번은 너무하잖아', '{g} 이제 이름만 들어도 무섭다', '{g} 오늘 우리한테 왜 이래', '{g} 좀 쉬어도 돼 진짜'],
    og: ['우리가 넣은 거야?', '자책골이라니 너무하다', '저건 운이 없었다', '하필 저렇게 들어가냐', '누구 탓도 못 하겠다', '다음에 잘하면 되지'],
    pen: ['페널티킥은 어쩔 수 없다', '막을 줄 알았는데', '방향은 맞힌 거 같은데 아깝다', '페널티킥 휘슬 불 때부터 불안했다', '그래도 끝까지 봤다', '페널티킥은 늘 떨린다'],
    // the last line or two
    bye: ['우리 방에 {c} 팬 있는 거 아니지?', '방금 누가 들어온 것 같은데', '여기 조용한 거 저쪽이 보면 웃겠다', '{c} 채팅방은 지금 난리겠지', '저쪽 방은 신났겠네', '일단 물 한 잔 마시고 온다', '잠깐 바람 쐬고 온다', '저쪽 채팅방 구경 가 볼까', '다들 어디 갔어 대답 좀', '{c} 팬 숨어 있으면 나와라 ㅋㅋ', '채팅방에 모기 소리 들린다', '조용하니까 더 슬프다']
  };
  // our own room afterwards
  var BACK = ['방금 저쪽 방 봤냐 ㅋㅋ', '저기 완전 조용해졌던데 ㅋㅋ', '저쪽 방 분위기 봤음?', '우리 방이 훨씬 따뜻하다', '저쪽 치킨 식었겠다 ㅋㅋ', '구경 잘했다 우리 방이 최고', '저기 있다가 들킬 뻔 ㅋㅋ', '저쪽도 한숨 쉬는 건 똑같네', '남의 방 구경 꿀잼 ㅋㅋ', '다시 우리 방 왔다 가자!!'];
  var BACK_UP = ['저쪽 아직 여유 있더라 하나 더 가자', '저기 슬슬 불안해하던데?', '저쪽 방 웃음 멈추게 해 주자'];   // they still lead

  var ST = null, D = null;
  function store(C) { var fk = C.ctx && C.ctx.fk, k = 'yagobi.fcpeek.' + (fk ? String(fk).slice(15) : '_'); if (ST && ST.k === k) return ST; var o = null; try { o = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { } ST = { k: k, u: Array.isArray(o) ? o : [] }; return ST; }
  function day(C) { if (!D || D.id !== C.id) { var u = {}; D = { id: C.id, n: C.seen && C.seen.peekN || 0, m: C.seen && C.seen.peekM != null ? C.seen.peekM : -99, who: null, used: u }; } return D; }
  // n lines of a pool: never twice in a match, the ones said longest ago first (a little shuffled)
  function take(C, key, n, v) {
    var u = store(C).u, d = day(C), a = (L[key] || BACK).map(function (t) { return { t: t, i: u.indexOf(t), r: Math.random() }; }).filter(function (x) { return !d.used[x.t] && !/\{(\w+)\}/g.test(x.t.replace(/\{(\w+)\}/g, function (m, k) { return v[k] ? '' : m; })); });
    a.sort(function (x, y) { return (x.i < 0 ? -1 : x.i) - (y.i < 0 ? -1 : y.i) || x.r - y.r; });
    return a.slice(0, n).map(function (x) { d.used[x.t] = 1; if (x.i >= 0) u.splice(u.indexOf(x.t), 1); u.push(x.t); return x.t.replace(/\{(\w+)\}/g, function (m, k) { return v[k]; }); });
  }
  function save(C) { var s = store(C); if (s.u.length > KEEP) s.u.splice(0, s.u.length - KEEP); try { localStorage.setItem(s.k, JSON.stringify(s.u)); } catch (e) { } }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // our goals of this match with their names, as the match store has them
  function goals(C) { try { var d = (Y.state && Y.state.data) || {}, S = Y.state.mcS || (Y.mcStore && Y.mcStore(d)), ev = (S && S.live && S.live.id === C.id && S.live.ev) || [], mh = !!(C.snap && C.snap.mh); return ev.filter(function (e) { return e && e.k === 'goal' && !!e.home === mh; }); } catch (e) { return []; } }

  // a cup final or a semi-final may be on neutral ground
  function neutral() { try { var d = (Y.state && Y.state.data) || {}, m = (d.liveMatch && d.liveMatch.match) || {}, st = String(m.stage || ''); if (!st) (d.next || []).concat(d.recent || []).forEach(function (g) { if (g && g.date && g.date === m.date) st = String(g.stage || st); }); return /결승|4강|final/i.test(st) && !/준준|quarter/i.test(st); } catch (e) { return false; } }

  // the talk: before the goal, the goal, after it (all from the score now: us = ours, ts = theirs)
  function script(C, us, ts) {
    var s = C.snap || {}, lead = ts - us, was = lead + 1, G = goals(C), g = G.length === us ? G[us - 1] : null, nm = g && g.who && !g.og ? last(g.who) : '', min = s.min || 0;
    var v = { o: C.ctx.os, c: C.ctx.cs, g: nm, s: ts + '-' + us }, get = function (k, n) { return take(C, k, n, v); };
    var before = shuffle(get(was > 0 ? 'bUp' : was < 0 ? 'bDn' : 'bLv', 4).concat(get('bAny', 2)));
    var hit = get('hit', 4), st = lead >= 2 ? 'upBig' : lead === 1 ? 'up' : lead === 0 ? 'lv' : lead === -1 ? 'dn1' : lead === -2 ? 'dn2' : lead > -5 ? 'dn3' : 'dn5', mid = get(st, 3);   // chat-now-v1: five and more has its own words
    if (Y.fcNow) try { var F2 = Y.fcNow.facts(C); if (F2.l1 && F2.gap >= 3) mid = mid.concat(get('agg', 1)); } catch (e) { }
    if (g && g.og) mid = mid.concat(get('og', 2)); else if (g && g.pen) mid = mid.concat(get('pen', 1)); else if (nm) mid = mid.concat(get(G.filter(function (e) { return e.who === g.who && !e.og; }).length >= 2 ? 'man2' : 'man', 1));
    if (min >= 80) mid = mid.concat(get('late', 1), lead < 0 ? get('lateDn', 1) : []); else if (min > 0 && min <= 10) mid = mid.concat(get('early', 1));
    mid = shuffle(mid.concat(neutral() ? [] : get(s.mh ? 'away' : 'home', 1)));   // s.mh: we are the home side
    return { before: before, after: hit.concat(mid), bye: get('bye', 1) };
  }

  // our goal: plan a look. gx = { gn, rid }
  function goal(C, gx, A) {
    var d = day(C), s = C.snap || {}, m = s.min || 0; if (C.over || C.so || C.rep || !C.ctx || !C.ctx.os || !C.ctx.cs) return false;
    if (d.n >= MAX || m - d.m < GAP || (C.peek && C.peek.on)) return false;
    C.peek = { on: 0, at: Date.now() + WAIT, rid: gx && gx.rid, gn: gx && gx.gn, min: m }; return true;
  }
  function open(C, A, now) {
    var P = C.peek, d = day(C), s = C.snap || {}, us = s.us || 0, ts = s.ts || 0, T = script(C, us, ts);
    if (!d.who) { var used = {}; d.who = []; for (var i = 0; i < 9; i++) { var nk = A.nick(used); for (var t0 = 0; t0 < 12 && !s.mh && /^원정석/.test(nk); t0++) nk = A.nick(used); d.who.push({ nick: nk, per: 'rival', sub: 0 }); } }   // at home they do not sit in the away end
    P.on = 1; P.id = d.n + 1; P.o = C.ctx.os; P.k = 0; P.rows = []; P.w = null; P.end = now + DUR; P.q = [];
    T.before.forEach(function (t, i) { add(C, P, t, now - 60000 + i * 1000); });
    P.rows.push({ sys: 'mod', html: '<span class="fc-pkg">' + A.esc(P.o) + ' 실점 · ' + ts + '-' + us + '</span>', at: now - 1000, t: P.min, id: ++P.k, rid: P.rid });
    T.after.splice(0, 2).forEach(function (t) { add(C, P, t, now); });
    var n = T.after.length, step = (DUR - 5200) / Math.max(1, n); T.after.forEach(function (t, i) { P.q.push({ at: now + 1100 + Math.round(step * (i + Math.random() * 0.5)), t: t }); });
    T.bye.forEach(function (t, i) { P.q.push({ at: now + DUR - 3400 + i * 1300, t: t }); });
    d.n++; d.m = s.min || 0; if (C.seen) { C.seen.peekN = d.n; C.seen.peekM = d.m; }
    save(C);
    function add(C2, P2, t, at) { row(C2, P2, t, at); }
  }
  function row(C, P, t, at) { var d = day(C), w = rnd(d.who.filter(function (x) { return P.rows.slice(-4).every(function (r) { return r.who !== x; }); })) || d.who[0]; P.rows.push({ who: w, html: P.esc ? P.esc(t) : t, at: at, t: P.min, id: ++P.k, rid: P.rid }); }
  // back in our room: what waited comes out one after another, not all at once
  function close(C, A, now, cut) {
    var P = C.peek; C.peek = null; var k = 0, late = C.q.filter(function (j) { return j.at < now && j.sys !== 'goal' && j.sys !== 'conc'; });
    // peek-news-v1: the news lines that waited (other results, YagoBet, posts) go first and at once; behind the fans' lines they were still waiting at the final whistle and were dropped
    late.filter(function (j) { return j.sys; }).forEach(function (j) { j.at = now; });
    late.filter(function (j) { return !j.sys; }).forEach(function (j) { j.at = now + 300 + 450 * k++; });
    C.q.sort(function (x, y) { return x.at - y.at; });
    C.nextIdle = Math.max(C.nextIdle || 0, now + 1500);
    if (!cut) { var s = C.snap || {}, up = (s.ts || 0) > (s.us || 0), v = { c: C.ctx.cs, o: C.ctx.os }; L.back = BACK; L.backUp = BACK_UP; var a = take(C, 'back', 1, v); if (up) a = take(C, 'backUp', 1, v).concat(a); else a = a.concat(take(C, 'back', 1, v));
      A.back(a, P.rid); save(C); }
    A.show();
  }
  // every beat of the room; true = the room waits
  function step(C, A, now) {
    var P = C.peek; if (!P) return false; P.esc = A.esc;
    var over = C.over || C.so, cut = over || P.dip || !A.on() || !A.live(P.rid) || C.q.some(function (j) { return j.at <= now && (j.sys === 'conc' || j.sys === 'goal' && (j.x && j.x.gn) !== P.gn); });
    if (!P.on) {
      if (cut) { C.peek = null; return false; } if (now < P.at) return false;
      if (C.spW || (C.snap && (C.snap.us || 0) !== P.gn) || now > P.at + 20000) { if (now > P.at + 20000 || !C.spW) C.peek = null; return false; }
      open(C, A, now); A.show(); return true;
    }
    if (cut || now >= P.end) { close(C, A, now, cut); return false; }
    var out = 0; while (P.q.length && P.q[0].at <= now) { row(C, P, P.q.shift().t, now); out = 1; } if (out) A.show();
    return true;
  }
  Y.fcPeek = { goal: goal, step: step, _L: L, _BACK: BACK, _BACK_UP: BACK_UP, _script: script, _day: function (C) { return day(C); }, _reset: function () { D = null; ST = null; } };
})();
