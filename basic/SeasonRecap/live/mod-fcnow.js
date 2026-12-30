/* mod-fcnow.js — chat-now-v1 (jacob 12-28 card '여섯 가지 전부'; from his own recording of the Roma match, 5-0 in a second leg)
   The fan chat knows how big the lead is. Lines here only come when the match says so:
     1  the margin: three and five goals, ahead or behind, by half and at half-time; and which everyday lines no longer fit (fits)
     2  the competition and the two legs put together (the first leg is read from the played matches, never guessed)
     3  the other fans in our room know the score and the aggregate; ours answer them
     4  our goal in the season's numbers: a round number reached or near, the pair behind it, the assists
   No advice, no blame, no match statistics: feelings only. mod-fanchat.js picks from pool() with the career's own rotation; tick() starts the small talks.
   Runs in the window that leads the chat. Per career: 'yagobi.fcnow.<save>' = [talk ids said lately]. */
(function () {
  var Y = window.YG; if (!Y || Y.fcNow) return;
  var N1 = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function last(n) { var p = String(n || '').trim().split(/\s+/); return p[p.length - 1] || ''; }
  function num(v) { return v != null && v !== '' && isFinite(+v) && +v >= 0; }
  function data() { return (Y.state && Y.state.data) || {}; }

  // {lk} goals between the sides · {uk} our goals in words · {agg} both legs, ours first · {gk} the gap over both legs · {tk} our goals over both legs · {l1} the first leg, ours first
  // {s} {c} {o} {p} are the engine's own
  var L = {
    // ① ahead by three or four
    w3: ['{lk} 골 차면 숨 좀 쉬어도 되지', '오늘은 물 마실 시간이 있네', '이 점수면 화장실 다녀와도 됨', '손톱 안 물어뜯는 경기 오랜만', '심장 쉬는 날이다 오늘', '오늘은 등 붙이고 본다', '{s} 사진 찍어 뒀다', '이런 날만 있으면 오래 살겠다', '점수판만 봐도 배부르다', '이 점수에도 저렇게 뛰는 거 봐라', '더 넣어도 아무도 안 말린다', '골마다 과자 하나씩 먹는 중', '옆방까지 웃음소리 들릴 듯', '표정 관리가 안 된다 ㅋㅋ', '나 오늘 왜 이렇게 말이 많냐', '{s} 이거 저장한다', '한 골 더 보고 싶은 건 욕심인가', '편하게 보는 날도 있어야지', '커피 식는 것도 몰랐다', '오늘 일찍 켠 사람이 승자', '이 점수 보려고 기다렸다', '기분 좋아서 방 청소까지 했다', '이런 경기는 누구랑 봐도 즐겁다', '오늘 저녁은 뭘 먹어도 맛있다', '눈이 편하다 오늘'],
    // ahead by five and more
    w5: ['이거 녹화 맞지?', '치킨 시켰는데 오기 전에 끝남', '이 점수에 자리 뜨는 사람 없지', '세다가 까먹었다 지금 몇 골', '점수판 고장 난 줄', '오늘 벤치도 다 뛰어 보자', '내일 하루 종일 이 얘기만 할 듯', '이런 날은 캡처가 남는 거다', '골 세리머니 종류 떨어지겠다', '친구한테 점수 보냈더니 안 믿음', '박수 치다 손이 빨개졌다', '하이라이트 길겠다 오늘', '안 본 사람은 후회한다', '{uk} 골이라니 눈 비볐다', '밥 안 먹어도 배부름', '웃다가 배 아프다', '방금 온 사람은 {s} 보고 놀란다', '점수판이 제일 바쁜 날', '{s} 배경화면으로 쓴다', '이쯤 되면 축제지', '골 모음집이 한 경기에서 나오네', '나중에 이 경기 봤다고 자랑한다', '손가락으로 세기 힘들어진다', '골 소리에 고양이 도망갔다', '이런 점수는 두고두고 본다', '오늘 채팅은 웃음밖에 없네'],
    w3a: ['전반에 {uk} 골 이거 실화냐', '전반인데 벌써 {s}', '아직 전반이라는 게 더 웃김 ㅋㅋ', '전반만 봤는데 한 경기 본 느낌', '전반부터 이러면 후반은 뭐 하냐', '앉자마자 골 잔치네', '전반도 안 끝났는데 {uk} 골', '늦게 켠 사람은 다 놓쳤다'],
    wHT: ['후반은 소화시키면서 본다', '쉬는 시간에 점수판 또 봤다 {s}', '이런 하프타임은 길어도 됨', '전반 골 다시 돌려 보는 중', '라면 물 올리러 가도 마음 편하네', '후반은 덤이다', '전반 {uk} 골 아직도 안 믿김', '하프타임에 이렇게 웃는 거 오랜만', '전반 골 순서대로 말해 볼 사람', '후반에도 이 표정으로 만나자', '쉬는 시간이 아깝다 더 보자'],
    wEnd: ['끝나는 게 아쉬운 경기네', '휘슬 천천히 불어도 됨', '이렇게 편한 막판 오랜만', '남은 시간은 덤이다', '시계 안 보고 있는 거 나뿐이냐', '막판에 하품해도 되는 날', '더 보고 싶다 끝내지 마라', '오늘은 추가 시간도 반갑다', '벌써 다시 보기 찾는 중', '마지막까지 다 같이 노래 부르자', '이대로 {s} 끝나도 만족'],
    wGoal: ['또 들어갔다 ㅋㅋㅋ', '이제 세는 것도 일이다', '{uk} 골째다!!', '소리 지르다 목 나갔다', '옆집에 사과하러 간다', '박수 칠 힘도 없다 ㅋㅋ', '방금 앉았는데 또 일어났다', '골 넣는 소리가 질리질 않네', '누가 좀 말려 봐 ㅋㅋㅋ', '{s} 됐다 {s}', '치킨 한 입에 한 골씩이네', '아까 골 얘기도 안 끝났는데'],
    wConc: ['한 골쯤은 괜찮다', '그래도 {s}다 걱정 없다', '아직 {lk} 골 차다', '무실점은 아쉽네 그래도 {s}', '하나 준 걸로 치자', '이 점수면 웃어넘긴다', '아 무실점 보고 싶었는데', '저쪽도 하나는 넣어야지 뭐', '다시 하나 넣으면 되지', '기분은 그대로다 {s}'],
    wFT: ['{s} 오늘은 이 숫자만 기억한다', '골 다 외우고 자야겠다', '이런 경기 또 언제 보냐', '{uk} 골 다 본 사람 부럽지', '오늘 잠은 다 잤다 ㅋㅋ', '내일까지 웃고 있을 듯', '다시 보기 세 번은 본다', '점수 자랑하러 간다', '오늘 온 사람 전부 복 받았다', '끝났는데 아무도 안 나가네 ㅋㅋ'],
    // behind by three or four
    l3: ['오늘은 응원 소리로 버틴다', '이런 날도 같이 보는 거지', '점수는 안 보고 공만 본다', '한 골만 넣자 그거면 웃는다', '나가는 사람 없네 고맙다', '물 한 잔 마시고 왔다', '힘든 날 옆에 있는 게 팬이지', '{s}… 눈 감고 응원한다', '그래도 끝까지 본다', '박수 칠 장면 하나만 보자', '지금 응원하는 사람이 진짜다', '여기서 골 넣으면 나 운다', '이 방이라도 따뜻해서 다행', '치킨은 그래도 맛있네', '한숨 한 번 쉬고 다시 앉았다', '오늘은 서로 토닥이는 날', '한 골이라도 같이 보고 가자', '유니폼은 안 벗는다', '이런 날도 응원가는 부른다', '아직 휘슬 안 불었다'],
    l5: ['오늘 점수는 잊고 응원만 하자', '{s} 이건 꿈이라고 하자', '이쯤 되니 웃음이 나온다 ㅠㅋㅋ', '나중에 이런 날도 있었다고 하자', '여기 남은 사람들 최고다', '내일도 해는 뜬다', '한 골만 넣어 주면 춤춘다', '점수판 좀 가려 줘', '끝까지 본 사람끼리 기억하자', '다음 경기 얘기나 하자', '선수들도 힘들다 박수 쳐 주자', '팬은 이런 날 티가 난다', '오늘 본 건 우리끼리 비밀', '그래도 이 팀이 좋다', '이런 날 뒤에 이기면 더 좋더라', '말없이 어깨동무 하는 날'],
    lFT: ['고생했다 다들 오늘은 푹 쉬자', '이런 날도 지나간다', '다음 경기에 또 온다', '끝까지 본 우리도 대단하다', '오늘은 하이라이트 안 본다', '그래도 다음 주에 여기서 보자', '{s} 잊고 자자', '선수들도 고개 들자'],
    // ② two legs
    a3: ['합계로 {gk} 골 차다', '합계 {agg} 괜찮아 괜찮아', '두 경기 합치면 {agg}', '두 경기에 {tk} 골 넣었네', '합계로 봐도 편하다', '합계 {agg} 이건 크다', '1차전까지 더하면 더 좋다', '합계 점수 보고 웃는 중', '180분 중에 제일 편한 시간', '두 경기 다 본 보람 있다'],
    aNext: ['벌써 다음 상대 찾아보는 중', '다음 상대 누가 될까', '다음 라운드 날짜 보고 있다', '다음 상대 누구든 와라', '대진표 켜 놓고 보는 중'],
    aT1: ['1차전 {l1} 때 떨던 거 기억나냐', '1차전 {l1} 땐 이럴 줄 몰랐다', '1차전 {l1} 보고 걱정한 나 반성', '1차전 {l1} 때랑 딴 경기다'],
    a1: ['합계로 {gk} 골 앞선다', '합계 {agg} 아직은 조마조마', '합계 {agg} 이 차이 꼭 안고 가자', '두 경기로 보면 우리가 앞', '합계 보고 마음 조금 놓음', '합계 {agg} 계산 맞지?', '1차전 {l1} 다시 떠올리는 중'],
    a0: ['합계 {agg} 딱 붙었다', '합계로 비기는 중 떨린다', '한 골에 두 경기가 달렸다', '두 경기째 이렇게 팽팽하냐', '합계 {agg} 손에 땀 난다', '이러다 연장 보는 거 아니지'],
    aL: ['합계로 {gk} 골 모자라다', '합계 {agg} 아직 안 끝났다', '1차전 {l1} 이 자꾸 생각난다', '합계 뒤집으면 전설이다', '두 경기짜리 역전 보고 싶다', '합계 {agg} 그래도 믿는다', '한 골씩 따라가면 된다'],
    cl: ['챔스 노래 오늘 몇 번 듣냐', '이 대회 밤은 공기가 다르다', '챔스 날은 하루가 길다', '챔스 노래만 나오면 소름이다', '챔스 보는 날은 일찍 씻는다', '이 무대에서 보니까 더 좋다', '챔스 날은 채팅도 빨라진다', '별 달린 공만 봐도 설렌다', '챔스는 켜는 순간부터 떨린다', '이 노래 알람으로 쓰는 사람?'],
    eu: ['유럽 대항전은 공기가 다르다', '유럽 무대에서 보니 더 좋다', '유럽 대항전 날은 하루가 길다', '유럽 원정 온 기분으로 본다', '이 대회도 끝까지 가 보자', '유럽 대항전 노래도 좋더라'],
    cup: ['컵 대회는 이 맛이지', '컵 대회 날은 더 떨린다', '컵 들고 찍은 사진 보고 싶다', '이 컵도 끝까지 가 보자', '컵 경기는 채팅도 뜨겁다', '컵 대회 진열장 자리 비워 둠'],
    // ③ the other fans, by our lead
    r5: ['나 왜 아직 안 나갔지', '인정한다 오늘은 {c}', '그만 넣어도 돼 진짜로', '한 골만 넣고 나가고 싶다', '{s} 우리 방엔 못 들어가겠다', '우리 방보다 여기가 덜 아프다', '여기 있으면 덜 외로울 줄 알았다', '오늘은 {c} 구경하러 온 걸로', '점수판 우리 쪽만 꺼 줘', '{c} 팬들 부럽다 오늘은', '이제 골 소리 나면 웃음 나옴', '아무도 나 못 봤지?', '끝까지 보면 상 줘라 나한테', '유니폼 뒤집어 입었다'],
    r3: ['오늘 {c} 왜 이렇게 잘하냐', '채널 돌리려다 여기 왔다', '조용히 보고 있었는데 힘들다', '여기 분위기 좋네 부럽다', '한 골만 돌려주면 안 되냐', '우리 방은 지금 아무 말 없음', '{lk} 골 차면 좀 많긴 하다', '그래도 끝까지는 본다', '한숨 쉬러 놀러 왔다', '{o} 팬인데 여기 앉아도 됨?', '{c} 인정 근데 좀 살살', '치킨만 축내는 중'],
    rBus: ['원정 버스 시동 걸어 놨다', '원정 버스 자리 맡아 놨다', '집에 가는 길이 멀겠다', '원정석 노래 소리 줄었다'],
    rAgg: ['합계는 보지 말자 우리', '합계 계산하다 폰 껐다', '1차전 다시 하면 안 되냐', '합계 얘기는 하지 말아 줘'],
    rGoal: ['한 골!! 이거면 됐다', '드디어 우리도 넣었다', '이 골은 액자에 건다', '이제 당당하게 앉아 있는다', '봤냐 우리도 넣는다', '{lk} 골만 더 넣으면 되네', '이 골 보려고 버텼다'],
    rGoalBus: ['버스 시동 다시 껐다', '원정석 노래 다시 나온다'],
    r_3: ['오늘은 우리 날인가 보다', '미안 오늘 우리가 좀 하네', '너무 조용해서 인사하고 간다', '{c} 팬분들 힘내세요', '오늘 우리 방은 잔치다', '우리도 이런 날이 다 오네', '이 점수 우리도 놀라는 중', '{c} 팬분들 매너 좋으시네', '다음엔 살살 부탁드려요 ㅋㅋ', '점수판 사진 좀 찍고 갈게요'],
    rFT: ['다들 재밌게 보셨죠 저는 갑니다', '오늘 {c} 인정합니다', '다음엔 우리가 웃는다', '저는 조용히 나가 볼게요', '유니폼 접어 넣는 중'],
    rFTw: ['오늘은 우리가 웃고 갑니다', '좋은 경기였어요 힘내세요', '다음에 또 놀러 올게요', '{c} 팬분들 고생하셨어요']
  };
  // small talks: [id, [[speaker, text, answers speaker n]]]; 'r' = a fan of the other club
  var T = {
    w5: [['a1', [[0, '여기서 만족 못 하는 사람 손'], [1, '손', 0], [2, '나도 손 ㅋㅋ', 0]]], ['a2', [[0, '지금 몇 골인지 세 줄 사람'], [1, '{uk} 골 손가락 접었다', 0], [2, '{uk} 골 두 번 세어 봄 ㅋㅋ', 1]]], ['a3', [[0, '이거 꿈 아니지 꼬집어 줘'], [1, '꼬집었다 아프지?', 0], [0, '아프다 진짜네 ㅋㅋㅋ']]], ['a4', [[0, '오늘 골 중에 뭐가 제일 좋았어'], [1, '난 첫 골', 0], [2, '난 다음에 나올 골', 0], [1, '욕심 봐라 ㅋㅋ', 2]]], ['a5', [[0, '이 점수인데 끄는 사람 있음?'], [1, '이걸 왜 꺼 ㅋㅋ', 0], [2, '치킨 식어도 본다', 0]]], ['a6', [[0, '아까 불안하다던 사람 어디 갔냐'], [1, '…여기 있습니다', 0], [2, 'ㅋㅋㅋ 봐줄게', 1]]]],
    w3: [['b1', [[0, '오늘 왜 이렇게 편하지'], [1, '{lk} 골 차라서 그렇다', 0], [0, '아 그렇네 ㅋㅋ']]], ['b2', [[0, '나 이제 소파에 누워도 되냐'], [1, '{s}면 누워도 됨', 0], [2, '난 이미 누웠음', 0]]], ['b3', [[0, '골 넣을 때마다 한 잔씩 하는 중'], [1, '물이지?', 0], [0, '물이다 배부르다 ㅋㅋ']]], ['b4', [[0, '이런 날은 누구한테 자랑하냐'], [1, '여기다 하면 된다', 0], [2, '우리끼리 자랑하자 ㅋㅋ', 0]]], ['b5', [[0, '이 점수 보고도 긴장하는 사람?'], [1, '나 원래 끝나야 웃음', 0], [2, '병이다 그거 ㅋㅋ', 1]]]],
    l: [['c1', [[0, '아직 여기 있는 사람 손'], [1, '손', 0], [2, '나도 있다', 0], [0, '든든하다 다들']]], ['c2', [[0, '오늘 끝까지 볼 거야?'], [1, '당연하지 우리 팀인데', 0], [2, '한 골은 보고 간다', 0]]], ['c3', [[0, '다들 마음은 괜찮냐'], [1, '여기 있으니까 좀 낫다', 0], [0, '나도 그렇다']]], ['c4', [[0, '이런 날엔 뭐 먹어야 하냐'], [1, '단 거 먹어라', 0], [2, '난 라면 두 개 끓였다', 0]]]],
    agg: [['d1', [[0, '벌써 다음 상대 찾아보는 중'], [1, '아직 이르다 ㅋㅋ', 0], [0, '합계 {agg}인데 봐도 되지']]], ['d2', [[0, '합계가 지금 몇 대 몇이야?'], [1, '{agg} 우리가 앞', 0], [0, '계산 안 해도 되네 ㅋㅋ']]], ['d3', [[0, '1차전 본 사람 있냐'], [1, '{l1} 다 봤지', 0], [2, '두 경기 다 본 사람이 승자', 1]]]],
    aggL: [['e1', [[0, '합계로 몇 골 넣어야 돼?'], [1, '{gk} 골이면 똑같아진다', 0], [0, '하나씩 가자']]], ['e2', [[0, '1차전 {l1} 이 이렇게 크냐'], [1, '그래서 두 번 하는 거지', 0], [2, '아직 시간 있다', 0]]]],
    r5: [['f1', [['r', '나 왜 아직 안 나갔지'], [0, '의리 인정합니다', 'r'], [1, '물이라도 드세요 ㅋㅋ', 'r']]], ['f2', [['r', '여기 {o} 팬 나만 있냐'], [0, '오늘은 우리가 잘해 드릴게요', 'r'], ['r', '고맙다 근데 그만 넣어라', 0]]], ['f3', [['r', '{lk} 골만 더 넣으면 되네'], [0, '저 긍정은 배우자', 'r'], [1, 'ㅋㅋㅋ 멋있다 진짜', 'r']]], ['f4', [['r', '저 이제 자러 갑니다'], [0, '조심히 가세요 ㅋㅋ', 'r'], [1, '다음에 또 봐요', 'r']]]],
    rBus: [['g1', [['r', '원정 버스 시동 걸어 놨다'], [0, '조심히 가세요 ㅋㅋ', 'r'], [1, '휴게소 우동 맛있어요', 'r']]]],
    rGoal: [['h1', [['r', '한 골!! 이거면 됐다'], [0, '축하합니다 진심으로 ㅋㅋ', 'r'], [1, '저 긍정은 배우자', 'r']]], ['h2', [['r', '봤냐 우리도 넣는다'], [0, '봤습니다 인정 ㅋㅋ', 'r'], ['r', '이제 {lk} 골 남았다', 0]]], ['h3', [['r', '이 골 보려고 버텼다'], [0, '버틴 보람 있네요', 'r'], [1, '그 마음 안다', 'r']]]],
    rGoalBus: [['i1', [['r', '버스 시동 다시 껐다'], [0, '기름 아끼셨네 ㅋㅋ', 'r'], [1, '더 보고 가세요', 'r']]]]
  };

  // ---- what is true now ----
  var M = null, ST = null, FA = null;
  function day(C) { if (!M || M.id !== C.id) M = { id: C.id, at: 0, n: 0, us: null, ts: null, said: {}, w: [], ss: 0 }; return M; }
  function clean(n) { return String(n || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  // the first leg, from the matches already played: same competition, same opponent, at most 40 days earlier. Nothing found = nothing said.
  function leg1(d, m, mh, two) {
    if (!two) return null; var opp = clean(mh ? m.away : m.home), day0 = String(m.date || '').slice(0, 10), t = Date.parse(day0); if (!opp || !(t > 0)) return null;
    var g = (d.recent || []).filter(function (x) { if (!x || clean(x.opp) !== opp || x.comp !== m.comp || !num(x.gf) || !num(x.ga)) return false; var n = (t - Date.parse(String(x.date || '').slice(0, 10))) / 864e5; return n > 0 && n <= 40; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; })[0];
    return g ? { f: +g.gf, a: +g.ga } : null;
  }
  function facts(C) {
    var s = C.snap || {}, d = data(), m = (d.liveMatch || {}).match || {}, B = C.prev && C.prev.bf, k = [C.id, s.us, s.ts, s.min, s.paused ? 1 : 0, C.over ? 1 : 0, B && B.two ? 1 : 0].join('|');
    if (FA && FA.k === k && FA.d === d) return FA;
    var o = { k: k, d: d, ok: !!s.scoreOK && !C.so && !s.so, lead: (s.us || 0) - (s.ts || 0), us: s.us || 0, min: s.min || 0, comp: String(m.comp || '') }, day0 = String(m.date || '').slice(0, 10), opp = clean(s.mh ? m.away : m.home);
    var nx = (d.next || []).filter(function (g) { return g && g.leg2 && String(g.date || '').slice(0, 10) === day0 && clean(g.opp) === opp; })[0], st = String(m.stage || '');
    var l1 = m.home && C.id === [m.date, m.home, m.away].join('|') ? leg1(d, m, !!s.mh, !!(m.leg2 || nx || (B && B.two) || /2\s*차전|(?:2nd|second) leg/i.test(st))) : null;
    if (l1) { o.l1 = l1; o.af = l1.f + o.us; o.aa = l1.a + (s.ts || 0); o.gap = o.af - o.aa; o.agg = o.af + '-' + o.aa; }
    o.fin = /(^|[^가-힣])결승|\bfinal\b/i.test(st) && !/준|quarter|semi/i.test(st); o.home = !!s.mh; o.neutral = !!(B && B.neutral);
    o.half = C.over ? 'ft' : C.seen && C.seen.half && s.paused && o.min >= 44 && o.min <= 47 ? 'ht' : !(C.seen && C.seen.half) && o.min <= 47 ? 'a' : o.min >= 76 ? 'end' : 'b';
    o.kind = /챔피언스|champions/i.test(o.comp) ? 'cl' : /유로파|컨퍼런스|europa|conference/i.test(o.comp) ? 'eu' : s.cup ? 'cup' : '';
    o.ko = !!l1 || o.kind === 'cup' || !!o.kind && /\d+\s*강|결승|플레이\s*오프|play[ -]?off|round of|final/i.test(st) && !/조별|리그 페이즈|group|league phase/i.test(st);
    return (FA = o);
  }
  function say(F, t) {
    var V = { lk: N1[Math.abs(F.lead)], uk: N1[F.us], agg: F.agg || '', gk: F.l1 ? N1[Math.abs(F.gap)] : '', tk: F.l1 ? N1[F.af] : '', l1: F.l1 ? F.l1.f + '-' + F.l1.a : '' }, bad = 0;
    var out = String(t).replace(/\{(lk|uk|agg|gk|tk|l1)\}/g, function (_, k) { if (!V[k]) bad = 1; return V[k] || ''; }); return bad ? '' : out;
  }
  function book() { var o = []; for (var i = 0; i < arguments.length; i++) if (arguments[i]) o = o.concat(L[arguments[i]]); return o; }
  // the lines this moment allows, or null. rival = a fan of the other club speaks
  function pool(sit, C, rival) {
    var F = facts(C), g = F.lead, idle = /^idle/.test(sit), p = 0, o = null, D = null, now = Date.now(); if (!F.ok) return null;
    if (rival) {
      if (/^ft/.test(sit)) { if (g >= 3) { p = 0.8; o = L.rFT; } else if (g <= -3) { p = 0.7; o = L.rFTw; } }
      else if (idle || sit === 'goal' && g >= 3) { if (g >= 3) { p = 0.95; o = book(g >= 5 ? 'r5' : 'r3', F.home && !F.neutral && F.min >= 60 && 'rBus', F.l1 && F.gap >= 3 && 'rAgg'); } else if (g <= -3) { p = 0.8; o = L.r_3; } }
    } else if (sit === 'goal') { if (g >= 4) { p = 0.24; o = L.wGoal; } }
    else if (/^ft/.test(sit)) { if (g >= 3) { p = 0.3; o = L.wFT; } else if (g <= -3) { p = 0.4; o = L.lFT; } }
    else if (sit === 'half') { if (g >= 3) { p = 0.45; o = L.wHT; } else if (g <= -3) { p = 0.4; o = L.l3; } }
    else if (idle) {
      D = day(C); D.pick = ''; var r = Math.random();
      if (F.l1 && r < 0.3 && now > (D.agAt || 0)) { p = 1; D.pick = 'ag'; o = F.gap >= 3 ? book('a3', !F.fin && F.min >= 45 && 'aNext', g >= 2 && F.l1.f - F.l1.a <= 1 && 'aT1') : F.gap > 0 ? L.a1 : F.gap === 0 ? (F.min >= 50 ? L.a0 : null) : L.aL; if (F.gap === 0 && g === 0 && F.min < 50) o = null; }
      else if (F.kind && r > 0.95 && now > (D.kdAt || 0)) { p = 1; D.pick = 'kd'; o = L[F.kind]; }
      else if (g >= 3) { p = 0.36; o = book(g >= 5 ? 'w5' : 'w3', F.half === 'a' && 'w3a', F.half === 'ht' && 'wHT', F.half === 'end' && 'wEnd'); }
      else if (g <= -3) { p = 0.42; o = L[g <= -5 ? 'l5' : 'l3']; }
    }
    if (!o || Math.random() > p) return null; o = o.filter(function (t) { return say(F, t) && !(C.recent || []).some(function (r) { return r === t; }); });
    if (o.length && D) { if (D.pick === 'ag') D.agAt = now + 40000; if (D.pick === 'kd') D.kdAt = now + 150000; }   // both legs and the competition come up now and then, not in every line
    return o.length ? o : null;
  }

  // ---- an everyday line that this margin has made silly ----
  var W3 = /[1한]\s*골(?:은)? (?:무조건|믿|만 넣|만 들어|이면)|무조건 넣는다|초반만 넘기|시작이 제일 신경|제발 넣|긴장|앞서도|앞서는데도|시간이 너무 느|국룰|멸망전|예감은|급해졌|심장아|버텨|버티자|이제 흐름|흐름 (?:왔|바뀌)|골 언제|언제 넣|공격 어디|골이 안 나|작정하고 나왔|내려앉았|잠그|잠가|불안|떨린다|떨려|떨리|손에 땀|조마조마|동점|따라잡|한 방이면|지킬 수|지키자|이대로만 끝|제발 끝|승점 (?:냄새|1점)|한 골 차/,
    W5 = /방심|아직 몰라|아직 모른|끝까지 집중|집중하자|한 골 더 필요|쐐기/,
    L3 = /이제 흐름|흐름 왔|한 골이면 (?:된다|원점|동점)|이길 수 있|이긴다|역전 (?:가자|각)|여유|압도|편하게 본다|이대로 (?:가자|끝)|지키자|한 골 차/,
    R3 = /더 잘함|왜 이렇게 조용|가즈아|폼 미쳤|쉽게|승점|가져간|분위기 좋|분위기 최고|할 만한데|뚫린|긴장한|날카롭|든든|괜찮은|우리 (?:거|날)|이긴|이겼|통했|잘하네 우리|한 골이면/;
  function fits(tx, C, rival) {
    if (!C) return true; var F = facts(C), g = F.lead; tx = String(tx || ''); if (F.ko && /승점|순위|리그 우승|강등/.test(tx)) return false;   // a cup tie gives no points
    if (C.over || !F.ok || Math.abs(g) < 3) return true;
    if (rival) return g < 3 || !R3.test(tx);
    if (g >= 3) { if (F.l1 && F.gap < 2) return true; return !W3.test(tx) && !(g >= 5 && W5.test(tx)); }   // over two legs it may still be tight
    return !L3.test(tx);
  }

  // ---- the small talks ----
  function store(C) { var fk = C && C.ctx && C.ctx.fk, k = 'yagobi.fcnow.' + (fk ? String(fk).slice(15) : '_'); if (ST && ST.k === k) return ST; var o = null; try { o = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { } ST = { k: k, u: Array.isArray(o) ? o : [] }; return ST; }
  function talk(C, A, keys, ms, F) {
    var D = day(C), S = store(C), c = []; keys.forEach(function (k) { (T[k] || []).forEach(function (t) { if (!D.said[t[0]] && t[1].every(function (st) { return say(F, st[1]); })) c.push(t); }); }); if (!c.length) return false;
    c.sort(function (a, b) { return S.u.indexOf(a[0]) - S.u.indexOf(b[0]); }); var old = S.u.indexOf(c[0][0]); c = c.filter(function (t) { return old < 0 ? S.u.indexOf(t[0]) < 0 : t === c[0]; }); var t = rnd(c), W = {}, at = ms || 0, ok = true;
    t[1].forEach(function (st) { if (W[st[0]]) return; var w = null; for (var i = 0; i < 6 && !w; i++) { w = A.pick(st[0] === 'r' ? 'rival' : i % 2 ? 'crowd' : rnd(['jjin', 'live', 'joke', 'crowd'])); if (w && (st[0] !== 'r' && w.per === 'rival' || Object.keys(W).some(function (k) { return W[k] === w; }))) w = null; } if (w) W[st[0]] = w; else ok = false; });
    if (!ok) return false; D.said[t[0]] = 1; S.u = S.u.filter(function (x) { return x !== t[0]; }); S.u.push(t[0]); if (S.u.length > 60) S.u.shift(); try { localStorage.setItem(S.k, JSON.stringify(S.u)); } catch (e) { }
    t[1].forEach(function (st, i) { if (i) at += ri(2300, 3700); A.say(W[st[0]], say(F, st[1]), at, st[2] != null && W[st[2]] ? W[st[2]].nick : undefined); }); return true;
  }
  // ④ our goal in the season's numbers. Only with the scorer known and his record at hand; gs = the season's goals with today's
  function season(C) {
    var s = C.snap || {}, d = data(), o = [], g = s.g, n = +s.gs || 0; if (!s.scorerOK || !s.gsOK || !g || n < 1) return o;
    var full = s.t3Scorer, sq = (d.squad || []).filter(function (p) { return p && p.name === full; })[0], me = (s.men || []).filter(function (p) { return p && p.name === full; })[0], today = +(me && me.goals) || 1;
    var next = n < 10 ? 10 : n < 50 ? Math.ceil((n + 1) / 10) * 10 : Math.ceil((n + 1) / 25) * 25, left = next - n;
    if (n >= 10 && n % 10 === 0) o.push([3, ['{g} 시즌 {n}골 채웠다!!', '드디어 시즌 {n}골이다', '{n}골 {g} 진짜 해냈네', '시즌 {n}호 이건 박수다']]);
    else if (n >= 8 && left <= 3) o.push([3, ['{x}골까지 {lf} 개 남음', '{lf} 개만 더 넣으면 {x}골', '{g} {x}골 보인다 보여', '{x}골까지 {lf} 골 같이 세자']]);
    if (n >= 5 && n % 10) o.push([1.4, ['이걸로 시즌 {n}호골이다', '{g} 시즌 {n}호 적립', '{g} 벌써 {n}골이네', '시즌 {n}호골 직접 봤다']]);
    if (n === 1 && sq && +sq.apps >= 8) o.push([3, ['{g} 시즌 첫 골이다!!', '{g} 이 골 기다렸다', '{g} 첫 골 내가 다 기쁘네', '{g} 드디어 터졌다 시즌 첫 골']]);
    var ast = s.a, af = null; if (ast) { var am = (s.men || []).filter(function (p) { return p && last(p.name) === ast; }); if (am.length === 1) { var as = (d.squad || []).filter(function (p) { return p && p.name === am[0].name; })[0]; if (as) af = { g: (+as.goals || 0) + (+am[0].goals || 0), a: (+as.assists || 0) + (+am[0].assists || 0), t: +am[0].assists || 0 }; } }
    if (af && af.g + n >= 25 && af.g >= 6) { var sum = af.g + n, r10 = Math.floor(sum / 10) * 10; o.push([2, sum === r10 ? ['둘이 합쳐 시즌 ' + r10 + '골이다', g + ' ' + ast + ' 합쳐서 ' + r10 + '골'] : ['둘이 합쳐 시즌 ' + r10 + '골 넘었네', g + ' ' + ast + ' 합쳐서 ' + sum + '골', '이 둘 시즌 합계가 ' + sum + '골']]); }
    if (af && af.t > 0 && af.a >= 5) o.push([1.4, [ast + ' 시즌 ' + af.a + '도움째', ast + ' 도움이 벌써 ' + af.a + '개', '도움 ' + af.a + '개 ' + ast + '한테도 박수']]);
    return o.map(function (e) { return [e[0], e[1].map(function (t) { return t.replace(/\{g\}/g, g).replace(/\{n\}/g, n).replace(/\{x\}/g, next).replace(/\{lf\}/g, N1[left] || left); })]; }).concat(n >= 20 && today === 1 ? [[0.8, null]] : []);
  }
  function seasonSay(C, A) {
    var c = season(C), D = day(C); if (!c.length) return false; c.sort(function (a, b) { return b[0] * (0.6 + Math.random()) - a[0] * (0.6 + Math.random()); });
    var t0 = ri(500, 1500), k = 0; c.slice(0, 2).forEach(function (e) {
      if (!e[1]) { if (D.ss) return; D.ss = 1; var w1 = A.pick('jjin'), w2 = A.pick('joke', w1 && w1.nick); if (w1 && w2 && w1 !== w2) { A.say(w1, '시즌 초에 욕한 사람 나와', t0 + k * 2600); A.say(w2, '…저요 죄송합니다', t0 + k * 2600 + 2600, w1.nick); } return; }
      var u = store(C).u, L1 = e[1].slice().sort(function () { return Math.random() - 0.5; }), w = A.pick(k ? 'crowd' : rnd(['stat', 'jjin', 'old'])) || A.pick('jjin'); if (w && L1.length) A.say(w, L1[0], t0 + (k++) * ri(2300, 3400)); }); return k > 0; }

  // called from the chat's own clock, a few times a minute. goalA(slot) = the same api, tied to that goal: a cancelled goal takes its lines with it
  function tick(C, A, goalA) {
    if (C.over || C.so || !C.snap || !C.ctx) return; var F = facts(C), D = day(C), now = Date.now(), s = C.snap; if (!F.ok) return;
    if (D.us == null) { D.us = s.us; D.ts = s.ts; D.at = now + 40000; return; }
    if (s.us < D.us) { D.us = s.us; D.g = null; } if (s.ts < D.ts) D.ts = s.ts;
    if (s.us > D.us) { D.g = { n: s.us, at: now }; D.us = s.us; }
    if (s.ts > D.ts) { D.ts = s.ts; if (F.lead >= 2) D.c = { n: s.ts, at: now + 5500 }; }
    if (D.g) { if (now - D.g.at > 75000) D.g = null; else if (now - D.g.at > 7000 && s.scorerOK) { var ga = goalA('us' + D.g.n); if (ga && seasonSay(C, ga)) D.at = Math.max(D.at, now + 25000); D.g = null; } }
    if (D.c && now >= D.c.at) { var ca = goalA('them' + D.c.n), c0 = D.c; D.c = null; if (ca && now - c0.at < 40000 && F.lead >= 2) {
      var t1 = 400, b1 = F.home && !F.neutral && F.min >= 60; if (F.lead >= 3 && A.rival() && talk(C, ca, b1 && Math.random() < 0.4 ? ['rGoalBus'] : ['rGoal'], 1200, F)) t1 = 9500;
      var P = L.wConc.map(function (t) { return say(F, t); }).filter(Boolean).sort(function () { return Math.random() - 0.5; }); [0, 1].forEach(function (i) { var w = A.pick(i ? 'crowd' : 'jjin'); if (w && P[i]) ca.say(w, P[i], t1 + i * 2600); }); D.at = now + 60000; } return; }
    if (now < D.at || now < (C.bigTo || 0) || D.n >= 6 || (C.q || []).filter(function (j) { return j.at <= now + 3000; }).length > 3) return;
    var g = F.lead, ks = []; if (g >= 5) ks.push('w5'); if (g >= 3) ks.push('w3'); if (g <= -3) ks.push('l'); if (F.l1 && F.gap >= 3 && !F.fin && F.min >= 30) ks.push('agg'); if (F.l1 && F.gap < 0 && F.gap >= -4 && F.min <= 80) ks.push('aggL');
    if (A.rival() && g >= 4) { ks.push('r5'); if (F.home && !F.neutral && F.min >= 60) ks.push('rBus'); } if (!ks.length) { D.at = now + 15000; return; }
    ks.sort(function () { return Math.random() - 0.5; }); D.at = now + (talk(C, A, ks.slice(0, 2), 300, F) ? (D.n++, ri(70000, 110000)) : 20000);
  }
  Y.fcNow = { pool: pool, say: function (C, t) { return say(facts(C), t); }, fits: fits, tick: tick, facts: facts, season: season, _L: L, _T: T, _day: function () { return M; }, _talk: talk };
})();
