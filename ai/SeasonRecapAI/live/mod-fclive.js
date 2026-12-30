/* mod-fclive.js — chat-live-v1 (jacob 12-30 card '시안 전부' + '골취나 승부차기 하나하나 연장이나 모든 상황에맙게 · 1차전 2차전도 · 우승이나 선수 기록이나 과거나 이미 나간선수나')
   The room talks like people:
     A  shouts        the first lines of a moment are one or two words that come almost together; the longer words follow
     B  short talk    a third of the quiet lines are a word or two; one person says one thought in two lines; an earlier word comes back after a goal
     C  the moment    a goal taken back, every kick of a shoot-out, extra time, the first and the second leg, a title, a player's round numbers,
                      a goal against us by a man who used to be ours
     D  emoticons     at most 8 a match, never two on the screen at a time (art: mod-fcemo.js; our own players: mod-fcman.js)
   A line = plain text; facts only from the match and Yagobi's records, nothing known = nothing said. Runs in the window that leads the chat. */
(function () {
  var Y = window.YG; if (!Y || Y.fcLive) return;
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function last(n) { var p = String(n || '').trim().replace(/\s+(?:Jr|Sr|II|III)\.?$/i, '').split(/\s+/); return p[p.length - 1] || ''; }
  function clean(n) { return String(n || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  function raw(t) { return String(t || '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); }   // the engine hands some names over already escaped
  function data() { return Y.state?.data || {}; }
  function num(v) { return v != null && v !== '' && isFinite(+v); }
  // {g} scorer · {o} the other club · {k} kicker · {gk} our keeper · {ps} shoot-out score · {n} a number · {x} a player · {agg} both legs · {l1} first leg · {x|이|가} = with the particle that fits
  function fill(t, V) { var bad = 0, o = String(t).replace(/\{(\w+)(?:\|([^|}]+)\|([^|}]+))?\}/g, function (_, k, a, b) { var v = (V || {})[k]; if (v == null || v === '') { bad = 1; return ''; } v = String(v); return a ? (Y.jos ? Y.jos(v, a, b) : v + b) : v; }); return bad ? '' : o; }

  // ---- A. shouts ----
  var S = {
    goal: ['골!!', '골', '고오올', '골ㄹㄹㄹㄹ', '골ㄹㄹㄹ!!', '와', '와아아', '미쳤다', 'ㅁㅊ', '이거지', '들어갔다', '소름', 'ㄷㄷㄷ', '크', '그렇지', 'ㅋㅋㅋㅋㅋ', '으아아아', '나이스', '넣었어', '갔다아아', '우와', '{g}!!', '{g} {g}', '역시 {g}', '진짜?', '대박'],
    eq: ['동점!!', '따라왔다', '살았다', '원점!!'], turn: ['역전!!!', '뒤집었다', '이게 되네'], more: ['또?', '또 넣어 ㅋㅋ', '한 골 더!!', '그만 ㅋㅋㅋ', '몇 골이야'],
    conc: ['아', '아...', '아아', '헐', '하...', '아이고', '안 돼', 'ㅠㅠ', '에이', '아쉽다', '뭐야', '흠...', '아 진짜', '하필'],
    redU: ['헐', '퇴장?', '어?', '아...', '잠깐만', '안 돼'], redT: ['퇴장!', '어?', '오', 'ㄷㄷ', '한 명 갔다', '헐'],
    bigU: ['아!!', '아까워', '아아아', '으악', '와 저게', '아 진짜', '들어간 줄', '골인 줄'], bigT: ['휴', '살았다', '심장', 'ㄷㄷ', '어우', '와 위험', '십년감수'],
    kick: ['ㄱㄱ', '가자', '시작!!', '왔다', '가즈아', '출첵', '두근두근'], half: ['벌써 끝?', '전반 끝', '숨 좀 쉬자', '물 마시고 옴'], half2: ['ㄱㄱ', '후반 가자', '왔다 왔다', '자리 앉음'],
    late: ['제발', '떨린다', '시계 좀 봐', '심장 아파', '끝까지'],
    ftW: ['이겼다!!', '끝!!', '이겼다아아', '승리!!', 'ㅋㅋㅋㅋㅋ', '수고했다', '최고다'], ftD: ['끝났네', '아쉽다', '수고했다', '1점...', '휴'], ftL: ['하...', '끝났네', '아...', 'ㅠㅠ', '수고했다'],
    cup: ['우승!!!', '우승이다아아', '챔피언!!', 'ㅠㅠㅠㅠ', '진짜 우승이야', '눈물 난다', '컵 들자!!', '우리가 해냈다']
  };
  var MO = { goal: 7, conc: 3, redU: 2, redT: 2, bigU: 2, bigT: 2, kick: 2, half: 1, half2: 2, late: 1, ftW: 4, ftD: 2, ftL: 2 };
  // quiet minutes: a word or two, by how it stands
  var Q = {
    any: ['ㅎㅎ', '흠', '오', '좋다', '가자', 'ㄱㄱ', '나이스', '괜찮아', '천천히', '집중', '오 방금', '음...', '커피 한 잔', '여기 있음', '보는 중', 'ㅇㅇ'],
    up: ['편안', '좋아 좋아', '이대로', '한 골 더', '굿', '행복하다', '기분 좋네', '든든'], down: ['제발', '한 골만', '아직이야', '할 수 있다', '하나만', '기다린다', '간절', '가자 좀'], level: ['한 골만', '떨린다', '팽팽', '언제 나와', '조마조마', '하나만 넣자'],
    calm: ['졸리다', '하품 나옴', '눈 감긴다'], hunch: ['느낌 온다', '지금 온다', '이번에 온다']
  };
  var ECHO = ['ㄹㅇ', 'ㅇㅈ', 'ㅋㅋㅋ', '2222', 'ㅇㅇ', '나도', '그니까', '맞아', 'ㅋㅋㅋㅋ', '진짜로'];

  // ---- C. the moment. A talk = steps 'speaker text' split by |; the same speaker twice = one thought in two lines ----
  var T = {
    split: { any: ['0근데|0오늘 다들 몸 가벼워 보인다', '0아 잠깐|0물 떠 옴 뭐 없었지?|1없었어', '0나만 그런가|0시간 빨리 간다', '0있잖아|0나 오늘 연차 냄|1ㅋㅋㅋ 잘했다', '0아 맞다|0오늘 유니폼 안 입었네|1빨리 입고 와', '0솔직히|0지금 심장 좀 뛴다|1나만 뛰는 줄', '0와|0응원 소리 뭐냐', '0어제부터|0이 경기만 기다렸다|1나도', '0엄마가 자꾸 말 시킴|0지금은 안 되는데|1ㅋㅋㅋㅋ', '0손에 땀 난다|0아직 시작인데 ㅋㅋ', '0소리 켰다|0역시 켜고 봐야 돼|1이웃 조심 ㅋㅋ', '0잠깐 딴 데 봤는데|0별일 없었지?|1응 아직'],
      up: ['0이대로|0딱 이대로만', '0아 행복하다|0월요일이 안 무섭다|1그건 무섭지 ㅋㅋ', '0이기고 있는데|0왜 내가 떨리냐|1원래 그래'], down: ['0아직 모른다|0진짜 모른다', '0한 골이면 돼|0한 골이면 분위기 바뀐다|1맞아', '0끄려다가|0못 끄겠다|1잘 생각했다'], level: ['0한 골이면 되는데|0그 한 골이 안 나오네', '0골 냄새 난다|0진짜로|1어디서 ㅋㅋ'] },
    came: ['0소리 질러서 깼는데|0뭐야 무슨 일이야|1골이야', '0화장실 갔다 왔는데|0설마|1넣었다 ㅋㅋㅋ|0아...', '0잠깐 나갔다 왔더니|0왜 다들 소리 지름|1골', '0아 물 뜨러 간 사이에|0또 나만 못 봤네|1ㅋㅋㅋㅋ'],
    woke: ['1아까 졸리다던 사람|0깼다|1ㅋㅋㅋㅋ', '1{n0} 아직 자냐|0완전 깼다 ㅋㅋ', '1이제 안 졸리지?|0잠이 다 달아남'],
    hunch: ['1아까 느낌 온다던 사람 누구냐|0나 ㅋㅋ|1인정', '1{n0} 느낌 진짜 왔네|0말했잖아', '0내가 온다고 했지|1ㄷㄷ 인정'],
    // our goal taken back / theirs
    cutU: ['0나 소리 질렀는데|0이웃 다 깨웠는데|1ㅋㅋㅋ ㅠㅠ', '0방금 안 들어간 걸로 하재|1하...', '0{g} 다시 넣어 주면 되지|1그래 다시 가자', '0세리머니 다 했는데|1그건 남겨 두자', '0골 취소는 진짜|0적응이 안 된다|1평생 안 됨', '0벌써 가족한테 말했는데|1다시 말해 ㅋㅋㅋ', '0심장 돌려줘라|1내 것도'],
    cutU2: ['0오늘만 두 번째 취소야|1이건 너무하다 ㅠㅠ', '0또 취소야?|0하루에 두 번은 처음 본다'],
    cutUl: ['0이 시간에 취소라니|0손 떨린다', '0끝난 줄 알았는데|0아니네|1아직 시간 있어'],
    cutUe: ['0동점인 줄 알았는데 ㅠㅠ|1다시 넣으면 돼', '0따라잡은 줄 알았다|0하...'],
    cutT: ['0취소다!!|0살았다|1휴...', '0조용히 있길 잘했다|1나 벌써 이불 덮었는데', '0화면 끄려고 했는데|0다시 켰다|1ㅋㅋㅋㅋ', '0비디오 판독 사랑한다|1오늘만 ㅋㅋ', '0숨 다시 쉰다|1나도', '0한 골 번 기분이다|1진짜로'],
    cutTl: ['0이 시간에 취소 ㅠㅠ|0울 뻔했다', '0끝난 줄 알았어|0살았다 진짜'],
    // extra time
    et0: ['0연장 간다|0내일 출근 어떡하지|1내일은 내일이지', '0연장이다|0화장실 지금 갔다 와|1ㅋㅋㅋ 뛰어', '030분 더|0심장 버텨 줘', '0연장까지 왔네|0여기까지 왔으면 이기자|1가자'],
    et2: ['0연장 후반이다|0이제 15분', '0다리 풀린 거 보인다|0그래도 뛴다|1대단하다', '015분만 더 버티자|1나도 버틴다'],
    etP: ['0승부차기 가는 거 아니야?|0나 그거 못 본다|1나도 ㅠㅠ', '0승부차기 냄새 난다|1말하지 마 ㅋㅋ', '0제발 그 전에 끝내자|1한 골만'],
    etGU: ['0연장 골이야 연장 골!!|1미쳤다 진짜', '0이 시간에 넣는다고?|0눈물 난다', '0{g} 이 시간에 힘이 남아 있어?|1나는 앉아서도 힘든데 ㅋㅋ'],
    etGT: ['0연장에 먹혔네|0아 이건 아프다|1아직 시간 있어', '0여기서...|1끝난 거 아니야'],
    // the shoot-out: before a kick that can end it, after a kick
    pWin: ['넣으면 끝이다', '이거 넣으면 이긴다', '제발 제발 제발', '하나만!! 하나만!!', '못 보겠다', '이거 하나다', '눈 감고 있을게'], pStop: ['막으면 이긴다', '{gk} 하나만 막자', '{gk} 제발', '이거 막으면 끝이다', '막아 줘 진짜', '한 번만 막자'],
    pNeed: ['꼭 넣어야 된다', '이건 넣어야 돼', '제발 들어가라', '손이 떨린다', '넣자 넣자 넣자'], pLast: ['막아야 산다', '{gk} 여기서 하나', '아직 안 끝났다', '제발 막아 줘', '기적 한 번만'],
    k1U: ['첫 번째 넣었다', '첫 키커 성공', '시작 좋다'], k1M: ['첫 키커부터...', '괜찮아 아직 많이 남았어', '이제 시작이야'], kIn: ['넣었다!!', '들어갔다', '좋아!!', '휴', '{k}!!', '잘 찼다', '하나 했다'], kOut: ['아...', '아 진짜', '안 돼', '괜찮아 괜찮아', '{k} 고개 들어', 'ㅠㅠ'],
    kSave: ['막았다!!!', '막았어!!!!', '{gk}!!!', '와아아아', '미쳤다 {gk}', '소름'], kSave2: ['또 막았어!!', '{gk} 두 개째야', '{gk} 오늘 벽이다', '두 번 막았다 ㄷㄷ'], kMissT: ['안 들어갔다!!', '상대 놓쳤다', '왔다 왔다', '기회다', '휴 살았다'], kInT: ['넣네...', '음', '다음', '아직이야', '아 잘 차네'],
    kUp: ['우리가 앞선다', '{ps} 앞섰다', '이대로만 가자'], kDn: ['{ps} 밀린다', '아직 남았어', '하나만 막으면 돼'], kLv: ['{ps} 똑같다', '다시 원점', '심장 터진다'], kSD: ['이제 한 명씩이다', '서든데스 못 보겠다', '몇 번째 키커야 이제'],
    // two legs
    l1k: ['0오늘은 1차전|0두 번 하니까 숨 돌리면서 보자|1그게 되냐 ㅋㅋ', '01차전이 더 떨린다|1난 2차전이 더', '01차전부터 웃고 가자|1가자', '0오늘이 끝이 아니야|02차전도 있다|1심장 두 개 필요함'],
    l1W: ['01차전 잡았다|0이제 반 왔다|12차전까지 떨리겠네', '01차전 {sc}|0이거 들고 2차전 간다|1좋다', '0웃으면서 2차전 기다린다|1며칠을 어떻게 기다려'],
    l1D: ['01차전은 비겼네|0결판은 2차전이다', '0똑같이 2차전 가는 거네|1벌써 떨린다'],
    l1L: ['01차전일 뿐이야|0아직 한 번 남았다|1맞아 2차전 있다', '01차전 {sc}|02차전에 뒤집으면 전설이다|1믿는다'],
    agU: ['0합계로 뒤집었다!!|1{agg} 맞지?|0맞아 우리가 앞이야', '0잠깐 계산 좀|0합계 {agg}|0우리가 앞이다!!'], agE: ['0합계 {agg}|0똑같아졌다!!|1심장 터진다', '0합계로 동점이야|1이제부터 시작'],
    agD: ['0합계로 밀리네|0{agg}|1한 골이면 된다', '0합계로 한 골 뒤야|1다시 넣으면 돼'],
    l2W: ['0합계 {agg}|0올라갔다!!!|1두 경기 고생했다', '0두 경기 다 봤다|0내가 다 뛴 기분|1ㅋㅋㅋ 올라갔다', '01차전부터 길었다|0드디어 올라간다'], l2W0: ['0오늘은 졌는데|0올라간다 ㅋㅋㅋ|1합계가 {agg}', '0지고도 웃는 날이 있네|1{agg} 올라갔잖아'],
    l2L: ['0합계 {agg}|0여기까지네|1고생했다 다들', '0두 경기 다 봤는데|0아쉽다 진짜|1다음에 또 오자'], l2L0: ['0오늘은 이겼는데|0합계가...|1그래도 끝까지 잘했다', '0이기고도 우는 날이네|1{agg} 아깝다'],
    // a final and a title
    fin: ['0결승이다|0결승이라고|1알아 나도 떨려', '0오늘 이기면 우승|0말만 해도 손이 떨린다', '0결승 보려고 휴가 냈다|1잘했다 ㅋㅋ'],
    finL: ['0컵이 보인다|0말하지 말까|1말하지 마 ㅋㅋㅋ', '0조금만 더|0조금만|1숨을 못 쉬겠다', '0컵 생각 하지 말아야지|0벌써 했다 ㅋㅋ', '0우승이라고 치고 싶은데|0아직 참는 중|1끝나고 같이 치자'],
    ttl: ['0우승이다|0진짜 우승이야|1나 울어', '0이거 보려고|0그동안 다 봤다|1나도 ㅠㅠ', '0오늘 날짜 적어 둔다|1평생 안 까먹지', '0컵 드는 거 보고 잔다|1잠이 오겠냐 ㅋㅋㅋ', '0우리 팀이|0우승을 했다고|1몇 번을 말해 ㅋㅋ|0백 번 말할 거야', '0옆집 미안합니다|0오늘은 봐주세요|1ㅋㅋㅋㅋ'],
    ttlL: ['0결승에서 지는 게|0제일 아프다|1여기까지 온 것도 대단해', '0은메달 못 보겠다|1그래도 고개 들자', '0다음 결승은 우리 거다|1꼭'],
    // round numbers of our men
    app: ['0{x} 오늘 {n}경기째래|1벌써 그렇게 됐어?|2축하한다', '0{x|이|가} 우리 옷 입고 {n}번째다|1세월 빠르다', '0오늘 {x} {n}경기|0박수 한 번 치고 시작하자|1👏👏👏'],
    mil: ['0{g} 우리 팀에서 {n}번째 골!!|1벌써 {n}골이라니', '0{g} {n}호 골이다|0우리 팀 통산으로|1대단하다 진짜', '0방금 그거|0{g} 통산 {n}골이야|1역사네'], sea: ['0{g} 이번 시즌 {n}번째 골|1{n}골 채웠다', '0{g} 시즌 {n}골 찍었다|1몇 골까지 갈까'],
    one: ['0{g} 우리 팀 첫 골!!!|1드디어 터졌다', '0{g} 첫 골이다|0표정 봐|1내가 다 기쁘다'],
    // a man who left scores against us
    exG: ['0하필 {x}|0우리 팀에 있던 {x}|1아 진짜 하필', '0{x}한테 먹혔네|1그래서 더 슬퍼', '0{x} 잘하는 거 알고 있었지|0오늘은 좀 살살 하지|1ㅠㅠ'],
    exS: ['0{x} 우리 구장 오랜만이겠다|1박수는 쳐 주자', '0{x} 상대로 만나니까 이상하다|1아직 우리 선수 같아'],
    // the past
    rev: ['0지난번에 졌던 {o}|0오늘 갚았다!!|1속이 다 시원', '0{o}한테 진 날 기억하냐|0오늘로 지웠다|1나도 지웠다'],
    big: ['0{n}골 차로 이긴 게 얼마 만이냐|1캡처해 둔다', '0이번 시즌 제일 크게 이겼다|1맞지? 최고 기록이지']
  };

  var M = null;
  function day(C) { var P = C.prev || (C.prev = {}); if (!M || M.id !== C.id) M = { id: C.id, at: Date.now() + ri(45000, 80000), n: 0, k: {}, us: null, ts: null }; P.lv = P.lv || { emo: 0, emoAt: -99, emoT: 0, cu: 0, ct: 0 }; M.p = P.lv; return M; }
  function lead(C) { var s = C.snap || {}; return s.scoreOK === false ? 0 : (s.us || 0) - (s.ts || 0); }
  function facts(C) { try { return Y.fcNow?.facts(C) ?? null; } catch (e) { return null; } }

  // the first words of a moment. i = place in the burst. '' = the usual longer line
  function shout(sit, per, i, C, x, A) {
    var k = MO[sit]; if (!k || i >= k && !(sit === 'goal' && Math.random() < 0.3) || /^(mom|rival|troll|bj|mgr|press|caster)$/.test(per) || C.so) return '';
    if (/^(big|late|half)/.test(sit) && Math.random() < 0.35) return '';
    var g = lead(C), pool = S[sit].slice(), s = C.snap || {}; if (sit === 'goal') { if (g === 0) pool = pool.concat(S.eq, S.eq); else if (g === 1 && s.ts > 0 && C.prev?.lv?.bh) pool = pool.concat(S.turn, S.turn); else if (g >= 3) pool = pool.concat(S.more); }
    var V = { g: raw((x && x.g) || (s.scorerOK && s.g)) }; if (V.g && /[A-Za-z]/.test(V.g) && V.g.length > 9) V.g = '';
    pool = pool.map(t => fill(t,V)).filter(Boolean); const recent = A.now(), u = pool.filter(t => !recent.includes(t)); return rnd(u.length ? u : pool);
  }
  // a quiet minute: a word or two for a third of the lines
  function quiet(sit, per, C, A) {
    if (!/^idle/.test(sit) || /^(mom|rival|troll|bj|mgr|press|caster)$/.test(per) || Math.random() > 0.36) return '';
    var g = lead(C), s = C.snap || {}, D = day(C), min = s.min || 0; if (D.cAt && Date.now() - D.cAt < 45000) return ''; var pool = (g < 0 ? Q.any.filter(function (t) { return !/ㅎㅎ|좋다|나이스|커피/.test(t); }) : Q.any).concat(g > 0 ? Q.up : g < 0 ? Q.down : min > 12 ? Q.level : []), sp = '';
    if (min >= 14 && min <= 80 && Math.abs(g) < 3) { if (!D.p.sl && !s.us && !s.ts && Math.random() < 0.1) sp = 'calm'; else if (!D.p.hu && Math.random() < 0.06) sp = 'hunch'; }
    if (sp) return { t: rnd(Q[sp]), mark: sp };
    var u = A.now(), f = pool.filter(t => !u.includes(t)); return { t: A.fresh(f.length ? f : pool) };
  }
  function marked(C, who, m) { var D = day(C); if (who && m) D.p[m === 'calm' ? 'sl' : 'hu'] = { w: who.nick, m: (C.snap || {}).min || 0 }; }

  function steps(t) { return String(t).split('|').reduce(function (o, p) { if (/^\d/.test(p)) o.push([+p[0], p.slice(1)]); else o[o.length - 1][1] += '|' + p; return o; }, []); }
  // one talk of a kind, the one said longest ago first. W0 = who speaks as speaker 0
  function talk(C, A, kind, V, ms, W0) {
    var pool = Array.isArray(kind) ? kind : T[kind], L = pool.filter(function (t) { return steps(t).every(function (st) { var x = fill(st[1], V); return x && x.length <= 27; }); }); if (!L.length) return false;
    var t = A.fresh(L), W = {}, used = [], at = ms || 0, prev = null; if (W0) { W[0] = W0; used.push(W0); }
    var st = steps(t), ok = st.every(function (q) { if (W[q[0]]) return true; for (var i = 0; i < 8; i++) { var w = A.pick(rnd(['jjin', 'crowd', 'joke', 'live', 'old'])); if (w && used.indexOf(w) < 0 && w.per !== 'rival') { W[q[0]] = w; used.push(w); return true; } } return false; }); if (!ok) return false;
    st.forEach(function (q, i) { var tx = fill(q[1], V); if (i) at += (prev === q[0] ? ri(700, 1300) : ri(1500, 2600)) + tx.length * 25; prev = q[0]; A.say(W[q[0]], tx, at, i && prev !== st[0][0] && Math.random() < 0.3 ? W[st[0][0]].nick : undefined); }); return true;
  }
  function burstOf(C, A, pool, V, n, ms, gap) {   // n people, one short word each, almost together
    var L = pool.map(function (t) { return fill(t, V); }).filter(function (t) { return t && t.length <= 24; }), used = [], at = ms || 0; for (var i = 0; i < n && L.length; i++) { var w = null; for (var j = 0; j < 8 && !w; j++) { w = A.pick(rnd(['crowd', 'jjin', 'live', 'joke', 'old'])); if (w && used.indexOf(w) >= 0) w = null; } if (!w) return; used.push(w); var t = A.fresh(L); L.splice(L.indexOf(t), 1); A.sh(w, t, at); at += ri((gap || 260) * 0.6, (gap || 260) * 1.5); } }

  function conc(C, A) { day(C).cAt = Date.now(); burstOf(C, A, S.conc, {}, 4, 3450, 330); }

  // ---- a goal taken back (called by the engine right after its own row) ----
  function cancel(C, A, ours, us, ts, g) {
    g = raw(g); var D = day(C), p = D.p, min = (C.snap || {}).min || 0, n = ours ? ++p.cu : ++p.ct, late = min >= 80; D.us = us; D.ts = ts; D.g = null; D.at = Date.now() + 40000;
    burstOf(C, A, ours ? ['아', '아...', '취소?', '왜', '아니', '잠깐', '하...', '안 돼', 'ㅠㅠ', '뭐야'] : ['취소!!', '휴', '살았다', '오오오', '감사합니다', 'ㅋㅋㅋㅋ', '숨 쉰다', '와'], {}, 5, 900, 280);
    talk(C, A, ours ? (n >= 2 ? 'cutU2' : late ? 'cutUl' : us + 1 === ts ? 'cutUe' : 'cutU') : late ? 'cutTl' : 'cutT', { g: g }, 3600);
    if (n === 1 && Math.random() < 0.6) talk(C, A, ours ? 'cutU' : 'cutT', { g: g }, 9500);
  }

  // ---- the shoot-out, kick by kick. K = { mine, hit, save, k, gk, u, t, a, b, first, saves } after the kick; done(u,t,a,b) from the engine ----
  function kick(C, A, K, done) {
    var V = { k: K.k && K.k.length <= 9 ? K.k : '', gk: K.gk && K.gk.length <= 9 ? K.gk : '', ps: K.u + '-' + K.t }, over = done(K.u, K.t, K.a, K.b); if (over) return;
    burstOf(C, A, K.mine ? (K.hit ? T.kIn : T.kOut) : K.hit ? T.kInT : K.save ? T.kSave.concat(K.saves >= 2 ? T.kSave2.concat(T.kSave2) : []) : T.kMissT, V, K.save ? 5 : K.mine || !K.hit ? 4 : 2, 350, 240);
    var n = K.a + K.b, P = K.mine && K.a === 1 ? (K.hit ? T.k1U : T.k1M) : K.a >= 5 && K.b >= 5 && K.a === K.b ? T.kSD : K.a === K.b && n >= 4 ? (K.u > K.t ? T.kUp : K.u < K.t ? T.kDn : T.kLv) : null; if (P) burstOf(C, A, P, V, 1, 1900);
    var mine = !K.first ? null : K.a === K.b ? K.first === 'U' : K.a < K.b; if (mine == null) return;
    var W = mine ? (done(K.u + 1, K.t, K.a + 1, K.b) ? 'pWin' : done(K.u, K.t, K.a + 1, K.b) ? 'pNeed' : '') : done(K.u, K.t, K.a, K.b + 1) && K.u > K.t ? 'pStop' : done(K.u, K.t + 1, K.a, K.b + 1) ? 'pLast' : '';
    if (W) burstOf(C, A, T[W], V, 3, 3000, 900);
  }

  // ---- facts of a goal: one talk each, the rarest first ----
  function men(C) { try { return Y.fcMen?._day(C)?.P || null; } catch (e) { return null; } }
  var RN = [25, 50, 75, 100, 125, 150, 200, 250, 300], SN = [10, 15, 20, 25, 30, 35, 40, 50];
  function goalFact(C, A, D, ours) {
    var s = C.snap, P = men(C), F = facts(C) || {}, et = A.phase() === 'et';
    if (!ours) {
      var ex = P && theirScorer(C), E = ex && P.ex.find(p => clean(p.full) === clean(ex)); if (E) return talk(C, A, 'exG', E, 300);
      if (et) return talk(C, A, 'etGT', {}, 300); if (F.l1 && F.gap === -1) return talk(C, A, 'agD', F, 300); return false; }
    var nm = s.scorerOK && s.t3Scorer || '', g = nm ? last(nm) : '', h = P && nm && P.cur[clean(nm)], q = P && nm && P.sq[clean(nm)], me = nm && s.men?.find(m => m.name === nm), tg = h && me ? (+h.goals || 0) + (+me.goals || 0) : 0, sg = q && me && num(q.goals) ? (+q.goals || 0) + (+me.goals || 0) : 0;
    if (g.length > 10) g = ''; if (nm && Y.fcJoin && Y.fcJoin.goal(C, A, nm)) return true;   // the player the manager named
    if (et && Math.random() < 0.8) return talk(C, A, 'etGU', { g: g }, 300);
    if (F.l1 && F.gap === 1 && F.lead >= 1) return talk(C, A, 'agU', F, 300); if (F.l1 && F.gap === 0) return talk(C, A, 'agE', F, 300);
    if (g && RN.indexOf(tg) >= 0) return talk(C, A, 'mil', { g: g, n: tg }, 300); if (g && tg === 1 && h && h.apps >= 3 && !q.loanedIn) return talk(C, A, 'one', { g: g }, 300);
    if (g && SN.indexOf(sg) >= 0) return talk(C, A, 'sea', { g: g, n: sg }, 300);
    var p = D.p, who, nk = p.sl && !p.slD ? 'woke' : p.hu && !p.huD && (s.min || 0) - p.hu.m <= 12 ? 'hunch' : ''; if (nk) { who = A.byNick((nk === 'woke' ? p.sl : p.hu).w); p[nk === 'woke' ? 'slD' : 'huD'] = 1; if (who) return talk(C, A, nk, { n0: who.nick }, 300, who); }
    if (!D.k.came && Math.random() < 0.45) { D.k.came = 1; return talk(C, A, 'came', {}, 1500); } return false;
  }
  function theirScorer(C) { try { var d = data(), S0 = Y.state.mcS || Y.mcStore?.(d), ev = (S0?.live?.id === C.id && S0.live.ev) || [], L = ev.filter(function (e) { return e && e.k === 'goal' && !!e.home !== !!C.snap.mh; }); return L.length === (C.snap.ts || 0) && L.length && !L[L.length - 1].og ? L[L.length - 1].who || '' : ''; } catch (e) { return ''; } }

  function gdays(a, b) { var x = Date.parse(String(a).slice(0, 10)), y = Date.parse(String(b).slice(0, 10)); return isNaN(x) || isNaN(y) ? null : Math.round((y - x) / 864e5); }
  function lm(C) { var m = data().liveMatch?.match || {}; return m.home && C.id === [m.date, m.home, m.away].join('|') ? m : null; }
  // the first of two legs: FM's own list already has the second game (same cup, same club, other ground, soon)
  function firstLeg(C) { var m = lm(C), s = C.snap || {}; if (!m) return false; if (/1\s*차전|(?:1st|first) leg/i.test(String(m.stage || ''))) return true; var o = clean(s.mh ? m.away : m.home), d = data(); return (d.next || []).some(function (g) { if (!g || !g.leg2 || clean(g.opp) !== o || g.comp && m.comp && g.comp !== m.comp) return false; var n = gdays(m.date, g.date); return n > 0 && n <= 40; }); }
  function isFinal(C) { const B=C.prev?.bf; return !B?.first&&!B?.two&&(B?.cup==='final'||facts(C)?.fin); }

  // the chat's own clock, about once a second while the match runs
  function tick(C, A, goalA) {
    if (C.over || C.rep || !C.snap) return; var D = day(C); watch(C, D); var s = C.snap, now = Date.now(), min = s.min || 0, g = lead(C), ph = A.phase(), k = D.k, p = D.p;
    if (C.so || ph === 'pk') return; if (!s.scoreOK) return;
    if (g < 0) p.bh = 1; if (g <= 0) D.up = 0; else if (!D.up) D.up = now; else if (now - D.up > 30000) p.bh = 0;   // 역전 is said only for the goal that turned it
    if (D.us == null) { D.us = s.us; D.ts = s.ts; } if (s.us < D.us) { D.us = s.us; if (D.g && D.g.o) D.g = null; } if (s.ts < D.ts) { D.ts = s.ts; if (D.g && !D.g.o) D.g = null; }   // a goal in doubt: nothing more is said of it
    if (s.us > D.us) { D.us = s.us; D.g = { o: 1, n: s.us, at: now }; } else if (s.ts > D.ts) { D.ts = s.ts; D.g = { o: 0, n: s.ts, at: now }; }
    if (D.g) { var a = now - D.g.at; if (a > 45000) D.g = null; else if (a > 9000 && (!D.g.o || s.scorerOK || a > 20000)) { var G = D.g, ga = goalA((G.o ? 'us' : 'them') + G.n); D.g = null; if (ga && goalFact(C, ga, D, !!G.o)) D.at = now + 60000; } return; }
    if (ph === 'et') { if (!k.et0) { k.et0 = 1; if (min <= 97) { talk(C, A, 'et0', {}, 1500); D.at = now + 45000; return; } } if (!k.et2 && min >= 105 && min < 113 && !s.paused) { k.et2 = 1; talk(C, A, 'et2', {}, 1200); D.at = now + 45000; return; } if (!k.etP && min >= 114 && (C.prev?.bf?.gap ?? g) === 0) { k.etP = 1; talk(C, A, 'etP', {}, 600); return; } }
    if (isFinal(C)) { if (!k.fin && min >= 1 && min < 20) { k.fin = 1; talk(C, A, 'fin', {}, 9000); D.at = now + 60000; return; } if (!k.finL && g > 0 && min >= 82) { k.finL = 1; talk(C, A, 'finL', {}, 800); D.at = now + 45000; return; } }
    if (now < D.at || now < (C.bigTo || 0) || (C.q || []).filter(j => j.at <= now + 3000).length > 3) return;
    if (!k.l1 && min >= 2 && min < 25) { k.l1 = 1; if (firstLeg(C)) { talk(C, A, 'l1k', {}, 300); D.at = now + 70000; return; } }
    if (!k.app && min >= 3 && min < 35) { k.app = 1; var P = men(C); if (P) { var m = s.men?.find(x => { var h = x && x.name && P.cur[clean(x.name)]; return h && !(x.on > 0) && [50, 100, 150, 200, 250, 300, 400, 500].indexOf((+h.apps || 0) + 1) >= 0 && last(x.name).length <= 10; }); if (m && talk(C, A, 'app', { x: last(m.name), n: (+P.cur[clean(m.name)].apps || 0) + 1 }, 300)) { D.at = now + 70000; return; } } }
    if (D.n >= 5 || s.paused) return; D.n++; D.at = now + ri(150000, 240000); talk(C, A, T.split.any.concat(g > 0 ? T.split.up : g < 0 ? T.split.down : min > 15 ? T.split.level : []), {}, 200);
  }
  // full time: two legs, a lost final, a debt paid, the biggest win of the season
  function end(C, A, kind) {
    var D = day(C); if (D.k.end || C.so) return; D.k.end = 1; var s = C.snap || {}, F = facts(C) || {}, m = lm(C), V = { sc: s.us + '-' + s.ts, agg: F.agg }, d = data();
    if (F.l1 && F.gap) return talk(C, A, F.gap > 0 ? (kind === 'ftL' ? 'l2W0' : 'l2W') : kind === 'ftW' ? 'l2L0' : 'l2L', V, 9000);
    if (!F.l1 && firstLeg(C)) return talk(C, A, kind === 'ftW' ? 'l1W' : kind === 'ftL' ? 'l1L' : 'l1D', V, 9000);
    if (kind === 'ftL' && isFinal(C)) return talk(C, A, 'ttlL', {}, 9000);
    if (kind !== 'ftW' || !m) return; var o = s.mh ? m.away : m.home, t = String(m.date || '').slice(0, 10), R = (d.recent || []).filter(function (x) { return x && String(x.date || '').slice(0, 10) < t && num(x.gf) && num(x.ga); }), w = s.us - s.ts;
    if (w >= 4 && R.length >= 8 && R.every(function (x) { return x.gf - x.ga < w; })) return talk(C, A, 'big', { n: w }, 11000);
    var L = R.filter(function (x) { return clean(x.opp) === clean(o); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; })[0]; if (L && L.gf < L.ga && !Y.fcReal) talk(C, A, 'rev', { o: A.os() }, 11000);
  }
  function title(C, A) { var D = day(C); if (D.k.ttl) return; D.k.ttl = 1; burstOf(C, A, S.cup, {}, 7, 1500, 330); talk(C, A, 'ttl', {}, 6500); talk(C, A, 'ttl', {}, 17500); talk(C, A, 'ttl', {}, 30500); }

  // ---- D. emoticons: which one fits this line ('' = none) ----
  // every fan has one family he likes (duck, man, cat, lettering); with none of it for this feeling he takes another
  var EMO = {
    goal: ['goal', 'roar', 'run', 'jam', 'gaja', 'pang'], conc: ['hing', 'ohno', 'stare', 'melt'], redU: ['dd', 'ohno', 'melt', 'stare'], redT: ['dd', 'smirk', 'snack'], bigU: ['ohno', 'melt', 'stare'], bigT: ['dd', 'melt', 'stare'],
    late: ['dd', 'hing', 'stare', 'gaja'], ftW: ['love', 'jam', 'roar', 'pang'], ftL: ['hing', 'ohno', 'melt'], ftD: ['melt', 'stare'], kick: ['gaja', 'run', 'jam', 'roar'], half: ['snack'], idleW: ['smirk', 'jam', 'snack', 'love'], idleL: ['hing', 'stare', 'gaja'], idleD: ['snack', 'stare'], idle0: ['snack', 'stare', 'gaja'],
    lol: ['kkk', 'pang'], pray: ['hing', 'stare'], shock: ['dd', 'stare', 'ohno'], cry: ['hing', 'ohno'], sleep: ['nap', 'melt'] };
  // Decide the first key before requesting the artwork. The test compares
  // all four preference lists against the drawing module.
  const families = { duck: ['hing', 'run', 'melt', 'love'], man: ['pang', 'smirk', 'roar', 'ohno'], cat: ['jam', 'stare', 'nap', 'snack'], txt: ['goal', 'kkk', 'dd', 'gaja'] };
  function likes(n) { var h = 7; n = String(n || ''); for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0; return ['duck', 'man', 'cat', 'txt'][h % 4]; }
  // chat-man-v1: one of our own men as the emoticon (mod-fcman.js), only when it is known who it was. w = { n: name, k: kind of talk, x: he left us }
  var MEN = { gGoal: 'goal', gDay: 'king', gWin: 'king', gTitle: 'king', glad: 'heart', gGK: 'heart', gOld: 'heart', gYoung: 'back', gNew: 'back', gLoan: 'heart', gPair: 'heart', gDown: 'back' };
  function watch(C, D) {   // a shot of one man, a save of our keeper
    var s = C.snap, n = Date.now(), O = D.mw || {}, N = {}, up = [], sv = ''; (s.men || []).forEach(function (m) { if (!m || !m.name) return; var a = N[m.name] = [num(m.shots) ? +m.shots : null, num(m.saves) ? +m.saves : null, +m.goals || 0], b = O[m.name]; if (!b) return; if (a[0] != null && b[0] != null && a[0] > b[0]) up.push(a[2] > b[2] ? '' : m.name); if (a[1] != null && b[1] != null && a[1] > b[1]) sv = m.name; });
    D.mw = N; if (up.length) D.shot = up.length === 1 && up[0] ? { n: up[0], at: n } : null; if (sv) D.save = { n: sv, at: n };
    if (Y.fcMan) { if (!D.warm || n - D.warm > 3000) { D.warm = n; Y.fcMan.warm(s.men); } } else if (Y.loadMod && !D.ask) { D.ask = 1; try { Y.loadMod('fcman'); } catch (e) { } } }
  function manEmo(C, D, sit, w) {
    if (!w || !Y.fcMan) return ''; var s = C.snap || {}, n = Date.now(), L = s.men || [], r = '', p = ''; function at(x) { return L.filter(function (m) { return m && m.name === x; })[0]; }
    if (w.n) { p = w.x ? 'bye' : MEN[w.k]; return p && Math.random() < 0.7 ? Y.fcMan.key(w.n, p, !!w.x, at(w.n)) : ''; }
    if (sit === 'goal' && s.scorerOK && s.t3Scorer) { r = s.t3Scorer; p = !s.mh && Math.random() < 0.35 ? 'shh' : 'goal'; } else if (sit === 'bigU' && D.shot && n - D.shot.at < 15000) { r = D.shot.n; p = 'miss'; } else if (sit === 'bigT' && D.save && n - D.save.at < 15000) { r = D.save.n; p = 'save'; } else if (sit === 'ftW' && s.best && s.best.rating >= 7.3) { r = s.best.name; p = 'king'; }
    return r && Math.random() < 0.6 ? Y.fcMan.key(r, p, false, at(r)) : '';
  }
  function emo(C, sit, tx, who, w) {
    if (!who || /^(rival|troll|mom|press|caster)$/.test(who.per) || who.staff || C.so) return ''; var D = day(C), p = D.p, big = /^(goal|conc|red|ft|late)/.test(sit || ''), k = '', L;
    if (p.emo >= 8 || (C.total || 0) - p.emoAt < 26 || tx.length > (w && w.n ? 16 : 13)) return ''; var gap = Date.now() - p.emoT;
    if (gap > 15000) { var me = manEmo(C, D, sit, w); if (me && me !== p.emoK) { p.emo++; p.emoAt = C.total || 0; p.emoT = Date.now(); p.emoK = me; return me; }
      if (!me && w && Y.fcMan && sit === 'goal' && !(C.snap || {}).scorerOK && Math.random() < 0.7) return ''; }   // the scorer's name comes a few seconds after the goal: mostly wait for it
    if (gap < (big ? 40000 : 150000) || !big && p.emo >= 5) return '';   // the last three are kept for a goal or the end
    if (/졸리|하품|눈 감/.test(tx)) k = 'sleep'; else if (/ㅋㅋㅋ/.test(tx) && !/^(conc|ftL|redU|bigU)$/.test(sit)) k = 'lol'; else if (/제발|하나만|한 골만/.test(tx)) k = 'pray'; else if (/ㄷㄷ|헐/.test(tx)) k = 'shock'; else if (/ㅠㅠ/.test(tx) && !/^(goal|ftW)$/.test(sit)) k = 'cry'; else if (EMO[sit] && Math.random() < (big ? 0.5 : 0.12)) k = sit;
    L = (EMO[k] || []).filter(e => e !== p.emoK); if (!L.length) return ''; var F = families[likes(who.nick)], M1 = L.filter(e => F.includes(e));
    k = rnd(M1.length ? M1 : L); p.emo++; p.emoAt = C.total || 0; p.emoT = Date.now(); p.emoK = k; return k;
  }
  Y.fcLive = { shout: shout, quiet: quiet, marked: marked, echo: function (A) { return rnd(ECHO); }, conc: conc, cancel: cancel, kick: kick, tick: tick, end: end, title: title, emo: emo, _E: EMO, _likes: likes, _S: S, _T: T, _Q: Q, _talk: talk, _steps: steps, _fill: fill, _day: day, _first: firstLeg, _watch: watch };
})();
