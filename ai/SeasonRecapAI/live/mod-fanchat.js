/* Yagobi v5.18 — 💬 팬 채팅: a streaming-style chat of our supporters while our match is live.
   Twelve kinds of viewers, each with its own voice: 찐팬, 분탕, 상대 팬, 훈수 전술가, 비관러, 스탯충, 뉴비,
   올드팬, 선수 가족, 드립러, 예언가, and the 🛡️ 채팅 매니저 who mutes the trolls. They react to what the game shows
   (goals with scorer and assist, cards, subs, big chances, possession, ratings, half-time, the final whistle,
   the table) and chat about nothing in the quiet spells. Donations and subscriptions come in too (play money).
   All lines are written for Yagobi; with the person's own AI connected, the AI adds fresh lines for each match.
   Settings (speed, trolls, rival fans, donations, off) live in this browser only: localStorage 'yagobi.fanchat'. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;

  // ── settings ──
  var CFG_KEY = 'yagobi.fanchat';
  function cfg() { var c = Y.loadJson(CFG_KEY, null) || {}; return { on: c.on !== false, ov: c.ov !== false, me: c.me === true, nick: String(c.nick || '감독').slice(0, 14), ovn: [5, 10, 16].indexOf(+c.ovn) >= 0 ? +c.ovn : 10, speed: c.speed || 'mid', troll: c.troll !== false, rival: c.rival !== false, don: c.don !== false }; }
  function setCfg(k, v) { var c = Y.loadJson(CFG_KEY, null) || {}; c[k] = v; Y.saveJson(CFG_KEY, c); }

  // ── helpers ──
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function rint(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function chance(p) { return Math.random() < p; }
  function shortName(n) {
    n = String(n || '').trim(); if (!n) return '';
    var w = n.split(/\s+/), drop = /^(FC|AFC|CF|SC|시티|유나이티드|타운|로버스|애슬레틱|원더러스|앨비언|호트스퍼|카운티|아가일|빌라|노스엔드|웬즈데이)$/;
    if (w.length > 1 && drop.test(w[w.length - 1])) w.pop();
    var s = w.join(' '); return s.length > 6 ? w[0] : s;
  }
  function last(n) { return Y.lastName ? Y.lastName(n) : String(n || '').split(' ').pop(); }
  function hue(s) { var h = 0; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; }
  function chips(word, cls) { return '<span class="fc-ch ' + (cls || '') + '">' + Array.prototype.map.call(String(word), function (c) { return c === ' ' ? '' : '<i>' + esc(c) + '</i>'; }).join('') + '</span>'; }
  function hasB(w) { w = String(w || ''); var c = w.charCodeAt(w.length - 1); return c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 !== 0 : /([lmn]|ng|[013678])$/i.test(w); }
  // {o|가} → 밀월이 / 찰턴이…: the particle that fits the word's last sound
  var JOS = { '가': ['이', '가'], '이': ['이', '가'], '를': ['을', '를'], '을': ['을', '를'], '는': ['은', '는'], '은': ['은', '는'], '와': ['과', '와'], '과': ['과', '와'], '아': ['아', '야'], '이도': ['이도', '도'], '이랑': ['이랑', '랑'] };
  function won(n) { return n.toLocaleString('ko-KR') + '원'; }

  // ── who is watching ──
  // [key, label, emoji, how often they speak (weight), roster size]
  var PER = {
    jjin: ['찐팬', '💚', 10, 9], troll: ['분탕', '😈', 3, 3], rival: ['상대 팬', '🆚', 3, 4], tac: ['훈수 전술가', '📋', 3, 2], doom: ['비관러', '🌧️', 2, 2],
    stat: ['스탯충', '📊', 2, 2], newb: ['뉴비', '🔰', 2, 2], old: ['올드팬', '👴', 2, 2], mom: ['선수 가족', '💞', 0.6, 1], joke: ['드립러', '🤡', 3, 3], prophet: ['예언가', '🔮', 1, 1], crowd: ['시청자', '👀', 9, 14]
  };
  var ADJ = ['새벽의', '야근하는', '배고픈', '졸린', '행복한', '반차쓴', '직관가는', '소심한', '월급날', '출근길', '퇴근한', '자취하는', '방구석', '주말의', '기숙사', '편의점', '동네', '전설의', '조용한', '눈물의', '수요일의', '비오는날', '잠못드는', '용감한'];
  var NOUN = ['수달', '감자', '두부', '펭귄', '너구리', '붕어빵', '호떡', '고양이', '라면', '김밥', '곰돌이', '다람쥐', '만두', '오리', '햄스터', '고구마', '떡볶이', '도토리', '부엉이', '계란말이', '식빵', '젤리', '해달', '참새'];
  var NICK = {
    troll: ['어차피짐', '팩트폭격기', '감독나가', '중립기어', '관종1호', '아무말대잔치', '반대로말함', '훈수의신', '심판편', '구경만함', '채팅창지배자', '노잼판독기'],
    tac: ['전술노트', '하프스페이스', '라인컨트롤', '게겐프레싱', '점유율신봉자', 'xG연구소', '포백장인', '전방압박러', '역습교과서'],
    stat: ['숫자는정직해', '기록실장', '데이터수집가', '평점계산기', '스탯마스터', '엑셀장인'],
    newb: ['축구입문3일차', '오프사이드뭐임', '룰공부중', '첫경기시청', '친구따라옴', '규칙모름'],
    joke: ['치킨시킴', '라면물올림', '회사몰래봄', '과제미루는중', '야식러', '방구석해설', '리모컨어디감', '이불밖은위험'],
    prophet: ['예언의신', '점쟁이문어', '적중률87퍼', '스코어예측러', '미래에서옴'],
    doom: ['어차피강등', '한숨장인', '기대안함', '불안감MAX', '현실주의자', '마음의준비']
  };
  // Handles as people really pick them: romanised ids with numbers, Korean nicknames, gallery-style names.
  var ROM = ['minjun', 'jiho', 'seojun', 'dohyun', 'hyunwoo', 'junho', 'taeyang', 'sungmin', 'yuna', 'jiwoo', 'kim', 'park', 'lee', 'choi', 'jung', 'ppang', 'gomdori', 'soccer', 'footy', 'goal', 'kick', 'striker', 'keeper', 'ultra', 'blue', 'red', 'night', 'mango', 'potato', 'tiger', 'wolf', 'zzang', 'hoho', 'qwer', 'asdf', 'dragon', 'king', 'lucky', 'sky', 'moon'];
  var COMM = ['축잘알지망생', '새벽축구러', '퇴근후축구', '방구석감독', '에펨30년차', '축알못', '공차는직장인', '풋살왕', '익명의팬', '조기축구에이스', '중계찾아삼만리', '눈팅만함', '반차내고봄', '야간자율축구', '주말리그MVP', '침대축구반대', '낭만축구', '딸깍골러', '도파민중독', '책없쾌', '알람끄고봄', '자취3년차', '쉬었음청년', '고구마싫어', '사이다주세요', '1일1경기', '하이라이트만봄', '공은둥글다'];
  function romId() { var a = rnd(ROM), r = Math.random(); return r < 0.3 ? a + rint(10, 99) : r < 0.5 ? a + '_' + rnd(ROM) : r < 0.7 ? a + rint(1990, 2009) % 100 + rnd(['', 'kr', 'fc', '_']) : r < 0.85 ? rnd(ROM) + a + rint(1, 9) : a + '0' + rint(101, 1231); }
  function nickFor(per, ctx, used) {
    var n, tries = 0;
    do {
      var c = ctx.cs, o = ctx.os, r = Math.random();
      if (per === 'rival' && r < 0.6) n = rnd([o + '찐팬', o + '원정대', o + '팬' + rint(1, 99), 'go_' + rnd(ROM), o + '최고', '원정석' + rint(1, 30) + '열', o + '만세']);
      else if (per === 'mom') n = ctx.momOf ? last(ctx.momOf) + rnd(['엄마', '누나', '맘', '이모']) + (chance(0.5) ? rint(1, 9) : '') : romId();
      else if (per === 'old' && r < 0.5) n = rnd([ctx.y0 + '부터' + c, c + '할배', '그시절' + c, c + '원년']) + (chance(0.3) ? rint(1, 9) : '');
      else if (per === 'jjin' && r < 0.3) n = rnd([c + '바라기', c + '평생', '오늘도' + c, c + '사랑', c + '의심장', c + '팬']) + rint(1, 99);
      else if (per === 'troll' && r < 0.4) n = rnd(['중립기어', '팩트폭격기', '감독나가', '아무말', 'ㅇㅇ', '노잼판독기', '경질요정']) + rint(1, 999);
      else if (r < 0.42) n = romId();
      else if (r < 0.72) n = rnd(ADJ) + rnd(NOUN) + (chance(0.45) ? rint(1, 99) : '');
      else n = rnd(COMM) + (chance(0.5) ? rint(1, 99) : '');
      tries++;
    } while (used[n] && tries < 12);
    used[n] = 1; return n;
  }

  // ── lines ──
  // Tokens: {c} our club, {o} the opponent, {s} our score (us-them), {m} minute, {g} scorer, {a} assist,
  // {p} the player this moment is about, {pos} league place, {f} formation, {xg} {oxg} expected goals,
  // {CH} our club in chant blocks, {GZ} 가즈아 blocks, {OCH} the opponent in chant blocks, {mom} the family's player.
  var L = {
    jjin: {
      kick: ['{CH} {GZ}', '오늘 무조건 이긴다!!', '{o|는} 오늘 우리 밥이다 ㅋㅋ', '선발 보니까 오늘 느낌 좋다', '시작한다!! {GZ}', '심장 터질 것 같아', '{c} 사랑한다!!!', '다들 목 풀었지? {CH}'],
      goal: ['{GZ} {GZ}', '{g}!!!!!!!!', '{g} 미쳤다 진짜', '{CH} {CH}', '들어갔다아아아아', '{s}!!! 소리 질러', '와 {g} 내 최애', '이 맛에 {c} 응원한다', '{a} 패스 뭐냐 ㄷㄷ', '오늘 {g} 날이다', '{g} 사랑해 결혼해줘', '방금 집에서 소리 질러서 옆집에서 벽 침'],
      conc: ['괜찮아 괜찮아', '아직 시간 많다', '{c} 할 수 있다', '고개 들어!!', '한 골 먹었다고 안 죽어', '따라가자 {GZ}', '이제부터 진짜다', '응원 더 크게!!'],
      yelU: ['아 저건 카드 아닌데', '{p} 조심하자 ㅠ', '심판 눈 어디 감'], yelT: ['카드 잘 줬다', '{o} 거칠다 거칠어'], redT: ['나가라~~ 나가라~~', '수적 우위다 {GZ}', '이제 우리가 몰아친다'], redU: ['아 퇴장 ㅠㅠㅠ', '10명이어도 할 수 있다', '버티자 제발'],
      sub: ['{p} 들어왔다!! 해결해줘', '{p} 교체 좋다', '{p} 기다렸다'], half: ['전반 수고했다', '후반에 더 몰아치자', '화장실 다녀올 사람 지금', '하프타임 치킨 도착'], half2: ['후반 시작!! {GZ}', '후반전 간다 {CH}'],
      late: ['제발 제발 제발', '조금만 버텨!!', '{CH} 끝까지!!', '심장 아프다'], bigU: ['아아아아 그걸', '골대 맞았나?? 아 ㅠ', '아깝다 진짜', '다음엔 들어간다'], bigT: ['휴 살았다', '키퍼 신이다', '심장 떨어질 뻔'],
      domU: ['오늘 공 우리가 다 갖고 논다', '패스 돌리는 거 봐라 ㄷㄷ'], domT: ['공 좀 잡자 ㅠ', '너무 내려앉았다'],
      hiR: ['{p} 오늘 미쳤다 평점 봐', '{p} 경기 최우수 각', 'MOM {p}'], loR: ['{p} 힘내라!!', '{p} 오늘 좀 안 풀리네 그래도 믿는다'],
      ftW: ['이겼다!!!!!!', '{CH} {CH} {CH}', '오늘 잠 못 잔다', '{s} 승리!! 하이라이트 10번 본다', '이게 {c}다'], ftD: ['비긴 것도 나쁘지 않다', '승점 1점 소중해', '다음엔 이긴다'], ftL: ['다음에 이기면 돼', '그래도 끝까지 응원한다', '고개 들어 {c}'],
      idleW: ['이대로만 가자', '오늘 경기 너무 재밌다', '{c} 폼 미쳤다', '{p} 오늘 잘한다', '추가골 가자 {GZ}', '이기는 맛에 산다'],
      idleD: ['한 골만 넣자', '{CH} 힘내라', '조금만 더 올라가자', '찬스 온다 온다', '{p} 해결해줘'],
      idleL: ['아직 안 끝났다', '역전 가자 {GZ}', '포기 안 한다', '한 골만 들어가면 분위기 바뀐다'],
      idle0: ['오늘 분위기 좋다', '시작한다!! {GZ}', '{CH}', '긴장된다', '선발 보스 ㅋㅋ']
    },
    troll: {
      kick: ['어차피 짐 ㅋㅋ', '오늘 {o|가} 3대0 이김', '감독 오늘 경질각', '선발 누가 짰냐 ㅋㅋㅋ', '{c} 팬들 오늘 울 준비 됨?'],
      goal: ['운빨 ㅋㅋ', '저건 오프사이드임 ㅋㅋ', '{g} 소 뒷걸음질 치다 쥐 잡음', '어차피 역전당함', '한 골 넣고 난리네'],
      conc: ['ㅋㅋㅋㅋㅋㅋㅋ', '내가 뭐랬음', '감독 나가', '수비 뭐함 ㅋㅋ', '{s} 실화냐', '이게 {c} 클래스'],
      yelU: ['{p} 퇴장 가자 ㅋㅋ'], redU: ['ㅋㅋㅋ 10명 됐네', '오늘 망함 확정'], sub: ['교체 왜 함? ㅋㅋ', '{p} 넣는다고 달라짐?'],
      late: ['이제 먹힐 타이밍', '시간 끄는 거 보소'], bigU: ['그걸 못 넣냐 ㅋㅋㅋ', '우리 할머니가 차도 넣음'],
      loR: ['{p} 오늘 왜 저럼 ㅋㅋ', '{p} 벤치 보내라', '{p} 은퇴 추천'], ftW: ['상대가 못해서 이긴 거임', '다음 경기 두고 보자'], ftL: ['ㅋㅋㅋㅋ 내 말 맞지', '감독 경질 투표 ㄱㄱ'], ftD: ['비긴 거 = 진 거'],
      idle: ['노잼 경기 ㅋㅋ', '이거 보는 사람 있음?', '{c} 오늘 플랜 없음', '나 {o} 팬인데 ㅋㅋ', '감독 전술 뭐냐 ㅋㅋㅋ', '{p} 오늘 존재감 0', '채팅창 왜 이렇게 조용함 ㅋㅋ', '중립인데 {o} 응원함']
    },
    rival: {
      kick: ['{OCH} 가즈아', '{o} 오늘 승점 3점 챙겨간다', '원정 왔다 ㅋㅋ 안녕 {c}', '{c} 오늘 각오해라'],
      goal: ['아 저건 수비 실수지', '운으로 한 골 ㅋ', '아직 시간 많다 {o}', '{g} 저건 우리 키퍼가 실수한 거'],
      conc: ['{OCH} {OCH}', '{o} 골!!! ㅋㅋㅋㅋ', '수비 구멍 숭숭 ㅋㅋ', '{c} 팬들 조용해졌네?', '이게 클래스 차이'],
      yelT: ['아 심판 편파판정', '저게 왜 카드야'], redT: ['심판 매수했냐'], redU: ['잘 가라~ ㅋㅋ'],
      bigT: ['아 그걸 막냐', '다음엔 들어간다'], bigU: ['ㅋㅋ 헛발질'], domT: ['{o} 점유율 봐라 ㅋㅋ', '공은 우리가 갖고 논다'],
      ftW: ['상대가 운이 좋았네', '다음엔 우리 홈에서 보자'], ftL: ['{OCH} 승리 ㅋㅋㅋ', '잘 놀다 갑니다~', '{c} 팬분들 수고 ㅋㅋ'], ftD: ['원정에서 승점 1 챙김'],
      idle: ['{o|가} 오늘 더 잘함', '{c} 팬들 오늘 왜 이렇게 조용해', '여기가 {c} 방송이야? ㅋㅋ', '{OCH} 가즈아', '오늘 우리 키퍼 폼 미쳤음', '원정석 분위기 좋다']
    },
    tac: {
      kick: ['오늘 {f} 들고 나왔네', '{o} 상대로는 측면 공략이 답', '라인 높게 서야 이긴다', '첫 15분 압박 강도 보자'],
      goal: ['방금 전환 속도 봤음? 그게 답임', '하프스페이스 침투 정석', '{a} 패스 각도 교과서', '역시 측면 오버래핑이 먹힌다', '세컨볼 싸움 이겨서 나온 골'],
      conc: ['풀백 뒷공간 계속 털린다', '라인 간격 너무 벌어짐', '수미 위치 잘못 잡음', '저건 압박 타이밍 미스', '지금 바로 전술 바꿔야 함'],
      sub: ['{p} 투입은 맞는 수', '교체 타이밍 좋다', '이제 4-3-3으로 바꿔야 함'], half: ['후반엔 템포 올려야 함', '포메이션 바꾸자 이대로면 힘듦', '전반 xG {xg} 대 {oxg}. 내용은 괜찮음', '측면 수비 보완 필수'],
      late: ['지금은 지키는 게 맞다', '롱볼로 시간 써야 함'], bigU: ['찬스 질은 좋았음 마무리만', '방금 xG 높은 찬스였는데'], bigT: ['뒷공간 또 열림 ㄷㄷ', '중앙 커버 늦었다'],
      domU: ['점유율 {poss}% 지배 중', '빌드업 깔끔하다'], domT: ['너무 내려섰다 라인 올려', '중원 숫자 싸움 밀림'],
      loR: ['{p} 포지션이 안 맞음', '{p} 역할 바꿔줘야 함'], ftW: ['전술 승리', '감독 오늘 수 잘 읽었다'], ftL: ['전술 패배. 측면 대응이 없었음', '다음엔 압박 라인 낮추자'], ftD: ['내용은 괜찮았음'],
      idle: ['지금 xG {xg} 대 {oxg}', '{p} 위치 좀 더 올려야 함', '수비 라인 너무 내려옴', '측면 전환 더 빨리', '오프더볼 움직임 좋다', '세트피스 하나면 된다', '{f}에서 중앙이 비어 보임', '전방 압박 강도 좋다']
    },
    doom: {
      kick: ['오늘도 지겠지 뭐', '기대 안 함', '불안하다 불안해'], goal: ['좋긴 한데 곧 먹힐 듯', '이러다 역전당하는 게 우리 팀', '아직 기뻐하기 이르다'],
      conc: ['그럼 그렇지', '내 예상 적중', '오늘 몇 골 먹을까', '이번 시즌 힘들다'], redU: ['끝났다'], late: ['이제 먹힐 시간', '심장 약한 사람은 끄세요'],
      bigT: ['다음엔 들어간다 진짜'], ftW: ['이겼네…? 믿기지 않는다', '다음 경기는 지겠지'], ftL: ['그럼 그렇지', '{pos}위면 아직 괜찮… 아니다'], ftD: ['비긴 게 어디야'],
      idle: ['불안하다', '한 골이면 무너진다', '왜 이렇게 불안하지', '시계가 안 가', '이러다 먹히는 게 국룰', '{pos}위 유지하려면 이겨야 하는데']
    },
    stat: {
      kick: ['최근 폼 {form}', '현재 {pos}위. 오늘 이기면 순위 변동 있음', '{o} 상대 기대 득점 비교 들어갑니다'],
      goal: ['{g} 시즌 {gs}호골', '{s}. 슈팅 {sh}개 중 {s1}골', '{a} 오늘 어시 기록', 'xG {xg}에서 {us1}골. 효율 좋다'], conc: ['상대 xG {oxg}. 실점은 예상 범위', '오늘 유효 슈팅 허용 너무 많음'],
      half: ['전반 기록: 슈팅 {sh} 대 {osh}, 점유 {poss}%', 'xG {xg} 대 {oxg}'], hiR: ['{p} 평점 {r}. 오늘 팀 최고', '{p} 평점 {r} 찍었다'], loR: ['{p} 평점 {r}. 팀 최저', '{p} 평점 {r}… 숫자는 거짓말 안 함'],
      ftW: ['승점 3. 순위 계산 들어갑니다', '오늘 xG {xg} 대 {oxg}. 이길 만했다'], ftL: ['xG {xg} 대 {oxg}. 결과만 보면 안 됨'], ftD: ['xG {xg} 대 {oxg}. 무승부가 맞는 경기'],
      idle: ['현재 점유율 {poss}%', '슈팅 {sh} 대 {osh}', 'xG {xg} 대 {oxg}', '{p} 평점 {r}', '지금 순위 {pos}위']
    },
    newb: {
      kick: ['저 축구 처음 보는데 우리 팀 어디에요?', '오늘 이기면 1등인가요?', '친구가 같이 보자고 해서 왔어요'], goal: ['와 이거 골이에요??', '골 넣으면 1점인가요?', '{g} 이 사람 잘하는 사람이에요?', '방금 뭐가 지나간 거예요?'],
      conc: ['어 우리가 먹은 거예요?', '저건 왜 골이에요?'], yelU: ['노란 카드 2번이면 어떻게 돼요?'], redT: ['빨간 카드는 퇴장이죠?'], half: ['이제 끝난 거예요?', '전반이 몇 분이에요?'],
      sub: ['교체는 몇 번까지 돼요?'], ftW: ['이긴 거죠?? 축구 재밌다', '다음 경기도 볼래요'], ftL: ['진 거예요…? ㅠ'], ftD: ['비기면 승점 몇 점이에요?'],
      idle: ['오프사이드가 뭐에요?', '저 노란 옷은 심판이에요?', '우리 팀 몇 등이에요?', '{p} 이 선수 이름 멋있다', '점유율은 높으면 좋은 거죠?', 'xG가 뭐에요?', '축구 한 경기 몇 분이에요?']
    },
    old: {
      kick: ['{y0}년부터 봤는데 오늘 같은 날은 이겨야 한다', '옛날 {c}였으면 벌써 2골 넣었다', '이 경기장 공기 냄새가 그립다'], goal: ['이런 골 보려고 {y0}년부터 응원했다', '옛날 우리 에이스 생각나네', '{g}, 저 친구 물건이다', '그 시절 감성 돌아왔다'],
      conc: ['옛날엔 이렇게 안 먹혔는데', '요즘 애들은 수비를 안 해'], half: ['예전엔 하프타임에 고기 굽고 그랬다'], ftW: ['오늘 술 한 잔 한다', '그 시절이 돌아오는구나'], ftL: ['오래 보다 보면 이런 날도 있다', '내가 {c|를} {yy}년째 보지만 오늘은 아프다'],
      idle: ['{y0}년에 처음 경기장 갔을 때가 생각난다', '{c|는} 원래 후반에 강했지', '요즘 축구는 너무 빠르다', '옛날 등번호 유니폼 아직 있다', '{yy}년째 이 팀 본다']
    },
    mom: {
      kick: ['우리 {mom} 화이팅 ❤', '{mom|아} 밥은 먹고 뛰니', '{mom} 오늘 다치지 마 ㅠㅠ'], goal: ['어머 어머 {mom}!!!', '우리 {mom} 최고야 ❤❤', '다들 {mom} 칭찬해주세요'],
      conc: ['{mom|아} 괜찮아 ❤'], yelU: ['심판님 우리 {mom} 착한 애예요'], loR: ['우리 {mom} 욕하지 마세요 ㅠㅠ', '{mom|이도} 열심히 하고 있어요'], hiR: ['봤죠? 우리 {mom} ❤'],
      sub: ['{mom|아} 수고했어 ❤'], ftW: ['{mom|아} 오늘 맛있는 거 해줄게', '다들 우리 {mom} 응원해줘서 고마워요'], ftL: ['{mom|아} 집에 와서 푹 자'], ftD: ['{mom|가} 다치지만 않으면 돼요'],
      idle: ['우리 {mom} 몇 번이에요? 화면에 잘 안 보여', '{mom} 오늘 머리 자른 거 보셨어요?', '{mom|아} 물 마셔', '다들 {mom} 예쁘게 봐주세요']
    },
    joke: {
      kick: ['치킨 시켰다', '라면 물 올렸다 1분만', '회사인데 몰래 보는 중 ㅋㅋ', '과제 미루고 왔다'], goal: ['치킨 오기 전에 골 ㅋㅋ', '방금 라면 국물 엎음', '부장님 지나가는데 소리 지를 뻔', '골 기념 야식 하나 더'],
      conc: ['라면 불었다', '실점 보고 체함', '이거 보고 과제 해야겠다'], half: ['화장실 런', '야식 2차 주문', '하프타임 = 냉장고 타임'], late: ['손톱 다 깨물었다', '심장아 버텨'],
      ftW: ['오늘 꿀잠 확정', '치킨이 더 맛있어짐'], ftL: ['치킨이 맛이 없어졌다', '내일 출근하기 싫다'], ftD: ['라면이나 하나 더'],
      idle: ['배고프다', '내일 월요일인 거 실화냐', '고양이가 키보드 밟음 ㄴㅇㄹ', '엄마가 그만 보래', '이 경기 끝나면 잔다 진짜', '리모컨 어디 갔지', '편의점 다녀옴', '라면 vs 치킨']
    },
    prophet: {
      kick: ['예언: 오늘 {pa}-{pb}', '내 예측 적중률 아시죠? {pa}-{pb}', '오늘은 {pp|가} 골 넣는다'], goal: ['봤지? 예언 적중 ㅋㅋ', '내가 {g} 골 넣는다 했지'],
      conc: ['예언 수정… 아직 괜찮다'], ftW: ['예언 성공 ㅋㅋ 다음 경기도 맡겨라'], ftL: ['예언은 틀릴 때도 있는 법'], ftD: ['반은 맞혔다'],
      idle: ['곧 골 나온다. 5분 안에', '다음 골은 {c} 거다', '느낌이 온다', '예언: 후반에 터진다']
    }
  };

  // More voices in today's chat style (community and streaming habits: ㅋㅋ, 초성, 2222, 밈). Merged into L.
  var L2 = {
    crowd: {
      kick: ['ㅎㅇㅎㅇ', '시작했다', '오늘 몇 대 몇 봄?', '방금 들어옴 뭐임', '1빠', '자리 잡았다', '선발 ㄱㅊ?', '킥오프 ㄱㄱ', '오늘 도파민 터지는 경기 원함'],
      goal: ['ㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋ', '와', 'ㅁㅊ', '미쳤다', '???????', 'ㄷㄷㄷㄷ', '가자!!!!!', '골!!!', '이게 들어가네', '딸깍 ㅋㅋㅋ', '도파민 풀충전', '와 소름', '레전드', '이 맛에 축구 봄', '방금 거 몇 번 돌려봄', '오늘 미쳤네', '{g} 폼 미쳤다', '킹갓{g}', '사이다 ㅠㅠ'],
      conc: ['아', '?', '아 ㅋㅋ', '하...', '실화냐', '아니 ㅋㅋㅋㅋ', '수비 어디감', '고구마 100개', '아 진짜', '방금 뭐임', '나락 가는 소리 들림', 'ㅠㅠㅠㅠ', '멘탈 나감', '그럴 수 있어 그럴 수 있어'],
      yelU: ['ㅋㅋ 카드', '이건 줄 만함', '심판 오늘 카드 많이 주네'], yelT: ['ㅋㅋ 옐로', '잘 줬다'], redU: ['아 퇴장 ㅋㅋㅋ', '나락', '아...'], redT: ['ㅋㅋㅋㅋㅋ 퇴장', '수적 우위 가자', '잘 가요~'],
      sub: ['교체 ㅇㅋ', '이제 바꾸네', '드디어'], half: ['ㅎㅌ', '화장실 ㄱ', '후반 기대', '전반 총평: ㅋㅋ', '하프타임 광고 스킵하고 싶다'], half2: ['후반 ㄱㄱ', '자 이제 진짜'],
      late: ['손에 땀남', '제발', '심장 멈출 듯', '시간 왜 안 감', '추가시간 몇 분임?', '아 떨려'], bigU: ['아아아아아', '그걸??', '아 ㅋㅋㅋ 그걸 못 넣네', '골대 ㅠ', '아 개아깝'], bigT: ['살았다', '휴', '키퍼 월클', '심장 철렁'],
      domU: ['오늘 공 우리가 다 가짐', '패스 잘 돈다'], domT: ['공을 못 잡네', '버스 세웠냐'], hiR: ['{p} 오늘 날아다님', '{p} 국대 가자'], loR: ['{p} 오늘 왜 저럼', '{p} 무슨 일 있음?', '{p} 컨디션 안 좋아 보임'],
      ftW: ['이겼다', 'ㅋㅋㅋㅋㅋ 개꿀', '꿀잠 확정', '오늘 경기 맛도리', '책없쾌 그 자체', 'GG', '수고하셨습니다~', '하이라이트 보러 감'], ftD: ['무ㅋㅋ', 'GG', '애매하다', '승점 1 ㅇㅋ'], ftL: ['졌네', '하...', 'GG', '나 잔다', '오늘은 L 가져갑니다'],
      idle: ['ㅋㅋㅋ', 'ㄹㅇ', 'ㅇㅈ', '2222', '?', '오늘 채팅 왜케 빠름', '중계 렉 걸림?', '나만 끊김?', '방금 뭐였음', '이 경기 재밌네', '공은 둥글다', '축구 몰라요', '오늘 공 잘 굴러간다', '퇴근하고 바로 켬', '알람 끄고 봄', '심판 오늘 좀 이상함', '저 선수 누구임?', '와 관중 많다', '야식 고민 중']
    },
    jjin: { goal: ['{g} 폼 미쳤다', '킹갓제너럴 {g}', '{g} 재계약 당장', '{g} 발롱 각', '딸깍 골 ㅋㅋㅋ', '이게 {c} 축구다'], idleW: ['오늘 낭만 있다', '경기력 맛도리'], ftW: ['중꺾마!!', '{c} 축구 낭만 있다'] },
    troll: { goal: ['날먹골 ㅋㅋ', '스탯 패딩 ㅋㅋ', '딸깍골 인정 못함'], conc: ['나락 ㅋㅋㅋ', '오늘 L 확정', '경질 각 ㅋㅋ', '수비 뇌절'], idle: ['노잼', '감독 경질 투표 1표', '이게 축구냐 ㅋㅋ', '{p} 팔아라', '반박시 니 말 맞음'] },
    tac: { idle: ['지금 침대축구 들어가면 안 됨', '킥앤러시는 답 아님', '{p} 하프스페이스 계속 노려야 함'], conc: ['이건 시스템 문제임 반박 안 받음'] },
    doom: { idle: ['나락 감지 센서 울림', '불안 불안', '이러다 멸망전 간다'], goal: ['좋은데 불안함 ㅋㅋ'] },
    newb: { idle: ['침대축구가 뭐예요?', '딸깍골이 뭐예요?', '2222가 무슨 뜻이에요?'] },
    joke: { idle: ['나 쉬었음 청년인데 축구는 열심히 봄', '야식 뭐 먹지 추천 좀', '왁뿌볼 주무르면서 보는 중', '하품 나옴 라을라'], goal: ['소리 질러서 고양이 도망감'] }
  };
  Object.keys(L2).forEach(function (per) { L[per] = L[per] || {}; Object.keys(L2[per]).forEach(function (sit) { L[per][sit] = (L[per][sit] || []).concat(L2[per][sit]); }); });
  // The chat manager (always there) and donation lines.
  // The stream's own people (jacob: the manager and the BJ chat now and then). They carry badges, like on a real stream.
  var STAFF = {
    // jacob: the BJ is a member of our club's PR team streaming the match: on our side, plugs the club, and cracks bad jokes.
    bj: {
      kick: ['안녕하세요 {c} 홍보팀입니다!! 오늘도 공식 채널에서 같이 봐요', '홍보팀 막내 출근했습니다 ㅋㅋ 킥오프!!', '팀장님이 오늘 시청자 적으면 야근이래요 여러분 ㅠㅠ 채팅 부탁', '킥오프!! 오늘 {o}전 채팅 화력 보여줍시다'],
      goal: ['들어갔다!!!!!! {g}!!!!!', '{g} 골!!! 이거 유니폼 또 품절각이다 ㅋㅋㅋ', '홍보팀 지금 하이라이트 편집 들어갑니다!!!', '저 방금 소리 질러서 옆 사무실에서 항의 들어옴 ㅋㅋㅋ', '소리 질러!!!!! {s}!!!', '와 여러분 방금 거 보셨어요?? 이거 썸네일이다 ㅋㅋ'],
      conc: ['아... 이 장면은 하이라이트에서 편집하겠습니다', '괜찮아요 여러분 아직 시간 있어요', '저 지금 공식 채널이라 욕을 못 해요 ㅠㅠ', '채팅창 진정하세요 ㅋㅋㅋ 아직 안 끝났어요', '하... 홍보팀 SNS 문구 다시 써야겠다'],
      half: ['전반 끝! 그 사이에 구단 스토어 한 번 들러주세요 ㅋㅋ (진심)', '전반 어떻게 보셨어요? 채팅으로 평점 ㄱㄱ', '하프타임이니까 홍보팀도 물 한 잔 마실게요', '후반엔 무조건 넣는다 저는 믿습니다 (홍보팀 공식 입장)'],
      late: ['심장 떨려서 못 보겠어요 ㅋㅋㅋ 홍보팀도 산재 되나요', '여러분 조금만 버텨봅시다!!', '팀장님 지금 제 뒤에서 서서 보세요 ㄷㄷ'],
      ftW: ['이겼다!!!!! 여러분 수고하셨어요!!', '승리!! 홍보팀 오늘 퇴근 못 함 ㅎㅎ 행복한 야근', '{s} 승리!! 하이라이트 곧 올립니다 구독 ㄱㄱ', '오늘 SNS 업로드 각 나왔다 ㅋㅋㅋ'],
      ftD: ['무승부네요 ㅎ 승점 1점도 소중합니다 (공식 입장)', '아쉽지만 다음 경기 기대해봅시다'],
      ftL: ['오늘은 졌네요... 홍보팀도 오늘은 조용히 퇴근하겠습니다', '다음 경기에서 꼭 갚아줍시다', '끝까지 봐주셔서 감사해요. 하이라이트는... 내일 올릴게요'],
      idle: ['채팅 다 보고 있어요 ㅋㅋ', '오늘 시청자분들 많네요 팀장님 보고 계세요?', '{p} 오늘 어때요 여러분?', '구독 안 하신 분들 구독 부탁드려요 ㅎㅎ', '여러분 오늘 스코어 예상 한번 해보세요'],
      joke: ['{p} 오늘 너무 잘 뛰어서 홍보팀 카메라가 못 따라가요 ㅋㅋ', '여러분 축구공이 왜 집에 못 가는지 아세요? 맨날 차여서요 ㅋㅋㅋ', '감독님이 아까 제 노트 보시더니 "이거 전술이야 낙서야" 하셨어요', '골키퍼가 소개팅 잘하는 이유 아세요? 잘 막... 아 이건 아니다', '방금 팀장님이 채팅 보고 웃으셨어요. 입사하고 처음 봄', '홍보팀 3년차, 드디어 선수들 얼굴 구분 가능해졌습니다', '{p} 오늘 머리 스타일 바꿨대요. 홍보팀 단독 입수 ㅋㅋ', '{o} 버스 아까 봤는데 다들 기죽어 있었음 (아님)', '저 오늘 점심 구단 식당에서 {p}랑 같은 반찬 먹음. 그래서 오늘 잘하는 듯', '심판님 저희 구단 굿즈 하나 드릴까요? (농담입니다 진짜로)'],
      promo: ['📢 새 홈 유니폼 구단 스토어에서 판매 중! (제 실적 걸려 있어요)', '📢 다음 홈경기 예매 오픈했어요 여러분 ㅎㅎ', '📢 구단 SNS 팔로우 부탁드려요. 팀장님이 숫자만 봐요', '📢 경기 끝나고 라커룸 영상 올라갑니다! 구독 꼭', '📢 시즌권 아직 안 사신 분? 저랑 눈 마주치지 마세요 ㅋㅋ', '📢 {p} 응원 머플러 재입고! 저도 하나 샀어요'],
      thank: ['{n}님 {amt} 감사합니다!!', '{n}님 후원 감사해요 ㅠㅠ 구단에서 사인볼 드려야 하는데', '와 {n}님 {amt}!! 감사합니다!!', '{n}님 감사합니다~ 메시지 잘 읽었어요'],
      gift: ['{n}님 구독권 선물 감사합니다!!', '와 {n}님 통 크시다 ㅋㅋ 홍보팀 스카우트하고 싶네'],
      read: ['ㅋㅋㅋ {n}님 말 맞아요', '{n}님 ㅋㅋㅋ 그건 공식 채널에서 대답 못 해요', 'ㅇㅈ합니다 {n}님', '{n}님 반가워요~']
    },
    // jacob ("사람들 반응하게"): the chat answers the PR guy's jokes and plugs.
    bjre: {
      joke: ['ㅋㅋㅋㅋㅋㅋ', '노잼', 'ㅋㅋㅋ 아재개그 실화냐', '홍보팀 드립 수준 ㄷㄷ', '웃겨서 웃는 거 아님', '이걸 웃으라고 ㅋㅋㅋ', '아 개웃기네 ㅋㅋㅋ', '드립 컷', '팀장님 이분 월급 깎아주세요', 'ㄹㅇㅋㅋ', '2222 노잼', '아니 근데 웃김 ㅋㅋ', '홍보팀 드립 공장 가동', 'ㅋㅋㅋ 퇴사각'],
      promo: ['홍보팀 일해라 ㅋㅋ', '광고 스킵 어케 함', '이 와중에 영업 ㅋㅋㅋ', '유니폼 이미 삼', '굿즈 사면 이기나요?', '홍보 멈춰 ㅋㅋ', '실적 채워드립니다 ㅋㅋ', '시즌권 있음 ㅇㅇ', '광고 보고 결제함 ㅋㅋ', '영업 잘하네 ㅋㅋㅋ', '홍보팀 실적 압박 ㄷㄷ'],
      any: ['홍보팀 ㅋㅋㅋ', 'ㅋㅋㅋ 공식 채널 맞음?', 'BJ 텐션 좋다', 'ㅋㅋ 오늘 컨디션 좋네']
    },
    mgr: {
      kick: ['📌 욕설·도배·분탕은 바로 채금입니다', '📌 상대 팬분들도 환영해요. 매너 채팅 부탁드려요'],
      greet: ['{n}님 어서오세요~', '{n}님 반가워요 ㅎㅎ', '{n}님 오랜만이에요!'],
      ban: ['{n}님 30초 채금입니다 ㅋㅋ', '{n}님 경고 1회입니다', '{n}님 도배 그만요~ 채금'],
      poll: ['📊 투표! 후반 첫 골 누가? 1번 우리 2번 {o}', '📊 투표! 오늘 MOM은? 1번 {p} 2번 {a}', '📊 투표! 최종 스코어 1번 이긴다 2번 비긴다'],
      notice: ['📌 하이라이트는 경기 끝나고 올라갑니다', '📌 채팅 속도 빠르면 슬로우 걸려요', '📌 스포 금지! 다른 경기 결과 얘기는 자제요']
    }
  };
  var MODL = {
    goal: ['⚽ {m}\' {g} 골! {s}', '⚽ 골!! {s} ({m}\')'], conc: ['😣 {m}\' 실점… {s}', '{o} 득점 · {s}'], redU: ['🟥 {p} 퇴장'], redT: ['🟥 상대 {p} 퇴장!'],
    half: ['⏸ 전반 종료 · {s}'], half2: ['▶ 후반 시작!'], ftW: ['🏁 경기 종료 · {s} 승리!'], ftD: ['🏁 경기 종료 · {s} 무승부'], ftL: ['🏁 경기 종료 · {s} 패배'],
    slow: ['🐢 채팅 폭주! 슬로우 모드 10초', '🐢 채팅이 너무 빨라요. 잠깐 천천히!'], ban: ['🔇 {n}님 30초 채팅 금지 (분탕)', '🔇 {n}님 퇴장 조치 (도배)', '🔇 {n}님 경고 1회 (선 넘음)'],
    rule: ['📌 상대 팬도 환영해요. 욕설·도배는 채팅 금지!', '📌 오늘의 매치데이 채팅에 오신 걸 환영합니다'], join: ['📺 {m}분부터 채팅에 들어왔어요']
  };
  var DON = {
    kick: ['오늘 이기면 한 번 더 쏩니다', '응원 화력 지원!', '{c} 승리 기원', '선수들 화이팅!!'],
    goal: ['{g} 골 기념!!!', '골 넣으면 쏜다고 했지 ㅋㅋ', '치킨값 보탭니다', '{g} 사랑해요', '이 골은 못 참지'],
    conc: ['이거 먹고 힘내라', '아직 안 끝났다 화이팅', '역전 기원금'], half: ['후반 화이팅 기원', '하프타임 간식비'],
    ftW: ['승리 축하합니다!!', '오늘 MVP {p}에게', '역시 {c}'], ftL: ['다음 경기 응원합니다', '수고했다 선수들아'], ftD: ['승점 1점도 소중해요'],
    idle: ['그냥 쏘고 싶었음', '채팅창 분위기 좋네요', '{p} 응원합니다', '채팅창 분위기 최고라 쏨']
  };
  // How many lines each moment pulls out, and who is in the crowd for it.
  var BURST = { kick: [7, 10], goal: [12, 18], conc: [8, 12], yelU: [2, 4], yelT: [2, 3], redU: [5, 8], redT: [5, 8], sub: [2, 3], half: [6, 9], half2: [3, 5], late: [4, 6],
    bigU: [3, 6], bigT: [3, 5], domU: [2, 3], domT: [2, 3], hiR: [2, 4], loR: [3, 5], ftW: [12, 16], ftD: [7, 10], ftL: [9, 12] };
  var WHO = {
    goal: { jjin: 10, troll: 1.5, rival: 1.5, tac: 1.5, stat: 1.2, newb: 1, old: 1, mom: 1, joke: 1.2, prophet: 0.8, doom: 0.8, crowd: 7 },
    conc: { jjin: 4, troll: 3, rival: 4, tac: 2, doom: 2, stat: 1, newb: 1, old: 1, mom: 0.5, joke: 1, crowd: 5 },
    ftW: { jjin: 9, troll: 1, rival: 1.5, tac: 1.5, stat: 1.2, newb: 1, old: 1.2, mom: 1, joke: 1, prophet: 0.6, doom: 0.8, crowd: 5 },
    ftL: { jjin: 3, troll: 3, rival: 4, tac: 2, doom: 2, stat: 1, old: 1.2, mom: 0.8, joke: 1, newb: 0.6, prophet: 0.5, crowd: 5 }
  };

  // ── one match's chat ──
  var C = null, TIMER = null;
  // ── regulars across matches (jacob: heavy fans stand out): a fan club kept per career in this browser ──
  // careerKey 'fanclub' = { fans: { nick: { per, don, sub, n, xp } }, bj, mgr }. Levels from activity + donations;
  // badges: 👑 회장 (the top donor), 💜 열혈팬 (10만원+), 💚 팬클럽 (1만원+), ⭐/💎 subscription months, Lv chip.
  var FC = null, FC_KEY = null, FC_DIRTY = 0;
  function fcLoad(d) { FC_KEY = Y.careerKey(d, 'fanclub'); FC = Y.loadJson(FC_KEY, null) || {}; FC.fans = FC.fans || {}; return FC; }
  function fcSave(force) { if (!FC || !FC_KEY) return; if (!force && Date.now() - FC_DIRTY < 15000) return; FC_DIRTY = Date.now();
    var ks = Object.keys(FC.fans); if (ks.length > 160) ks.sort(function (a, b) { return (FC.fans[a].xp || 0) - (FC.fans[b].xp || 0); }).slice(0, ks.length - 160).forEach(function (k) { delete FC.fans[k]; });
    Y.saveJson(FC_KEY, FC); }
  function fanOf(w) { if (!FC || !w || w.staff || w.per === 'rival' || w.per === 'mom') return null; var f = FC.fans[w.nick]; if (!f) f = FC.fans[w.nick] = { per: w.per, don: 0, sub: w.sub || 0, n: 0, xp: 0 }; return f; }
  function lvOf(f) { return f ? Math.min(99, 1 + Math.floor(Math.sqrt((f.xp || 0) / 3))) : 1; }
  function topDonor() { if (!FC) return null; var b = null, bv = 0; Object.keys(FC.fans).forEach(function (k) { var v = FC.fans[k].don || 0; if (v > bv) { bv = v; b = k; } }); return bv >= 30000 ? b : null; }
  function tierOf(w) { var f = FC && FC.fans[w.nick]; if (!f) return null; if (C && C.top === w.nick) return ['👑', '회장', 'king']; if (f.don >= 100000) return ['💜', '열혈팬', 'hot']; if (f.don >= 10000) return ['💚', '팬클럽', 'club']; return null; }
  function newChat(d, m, mh, again) {
    var us = mh ? m.home : m.away, opp = mh ? m.away : m.home;
    var ctx = { cs: shortName(Y.myTeamName ? Y.myTeamName(d) : d.club) || shortName(us) || '우리', os: shortName(opp) || '상대', y0: 0 };
    var cs = (d.careerSeasons || []).map(function (s) { return parseInt(String(s.season || s.year || s.name || '').slice(0, 4), 10); }).filter(function (x) { return x > 1900; });
    var yNow = parseInt(String(d.gameDate || d.season || '2027').slice(0, 4), 10) || 2027;
    ctx.y0 = Math.min.apply(null, cs.length ? cs.concat([yNow - rint(8, 30)]) : [yNow - rint(8, 30)]); ctx.yy = yNow - ctx.y0;
    // the family's player: a young man of ours in today's eleven, or anyone in it
    var men = (mh ? m.hMen : m.aMen) || [], ages = {}; (d.squad || []).forEach(function (p) { ages[p.name] = p.age; });
    var young = men.slice(0, 11).filter(function (p) { return p.name && (ages[p.name] || 30) <= 23; });
    ctx.momOf = (young.length ? rnd(young) : men.length ? rnd(men.slice(0, 11)) : null); ctx.momOf = ctx.momOf && ctx.momOf.name;
    var used = {}, roster = [], F = fcLoad(d); try { shop(); shApply(); } catch (e) { }
    Object.keys(PER).forEach(function (k) {
      // most of the crowd are regulars who come back (the keenest first), the rest are new faces
      var regs = k === 'rival' || k === 'mom' ? [] : Object.keys(F.fans).filter(function (n) { return F.fans[n].per === k; }).sort(function (a, b) { return (F.fans[b].xp + F.fans[b].don / 500) - (F.fans[a].xp + F.fans[a].don / 500); });
      for (var i = 0; i < PER[k][3]; i++) {
        var reg = regs.length && chance(0.7) ? regs.splice(i < 2 ? 0 : rint(0, regs.length - 1), 1)[0] : null;
        if (reg && !used[reg]) { used[reg] = 1; var f = F.fans[reg]; if (f.sub && chance(0.3)) f.sub++; roster.push({ per: k, nick: reg, sub: f.sub || 0, w: f.xp > 60 || f.don > 20000 ? 3 : 1 }); }
        else roster.push({ per: k, nick: nickFor(k, ctx, used), sub: (k === 'jjin' || k === 'old') && chance(0.4) || chance(0.1) ? rint(1, 12) : 0, w: chance(0.25) ? 3 : 1 });
      }
    });
    if (!again) roster.forEach(function (w) { var f = fanOf(w); if (f) { f.n++; f.xp += 5; f.sub = Math.max(f.sub || 0, w.sub || 0); } });
    if (!F.bjPR) { F.bjPR = 1; F.bj = rnd([ctx.cs + ' 홍보팀', ctx.cs + '공식TV', '홍보팀막내_' + ctx.cs, ctx.cs + ' 미디어팀']); } // the club's PR man (jacob)
    F.mgr = F.mgr || rnd(['매니저_' + rnd(ROM), '채팅지킴이', '방송매니저' + rint(1, 9), rnd(ROM) + '_mgr']);
    roster.push({ per: 'bj', nick: F.bj, sub: 0, w: 0, staff: 'bj' });
    roster.push({ per: 'mgr', nick: F.mgr, sub: 0, w: 0, staff: 'mgr' });
    fcSave(true);
    var vb = (d.crowd && d.crowd.average) ? Math.round(d.crowd.average / 12) : 900; vb = Math.max(180, Math.min(9000, vb));
    return { id: Y.matchId ? Y.matchId(m) : [m.date, m.home, m.away].join('|'), ctx: ctx, roster: roster, msgs: [], q: [], dons: [], hl: [], banned: 0, total: 0,
      prev: null, seen: {}, top: topDonor(), mood: 55, hype: 0, vBase: vb, viewers: vb, nextIdle: Date.now() + 2500, tab: 'chat', aiId: null, recent: [] };
  }
  function pickChatter(per) { var now = Date.now(), r = C.roster.filter(function (x) { return x.per === per && !(x.mutedTill > now); }); if (!r.length) return null; var t = 0; r.forEach(function (x) { t += x.w || 1; }); var q = Math.random() * t; for (var i = 0; i < r.length; i++) { q -= r[i].w || 1; if (q <= 0) return r[i]; } return r[0]; }
  function pickPer(sit) {
    var c = cfg(), w = WHO[sit] || null, keys = Object.keys(PER), tot = 0, ws = keys.map(function (k) {
      var v = w ? (w[k] || 0) : PER[k][2]; if (k === 'troll' && !c.troll) v = 0; if (k === 'rival' && !c.rival) v = 0; if (k === 'mom' && !C.ctx.momOf) v = 0;
      if (v && !poolFor(k, sit)) v = 0;
      tot += v; return v;
    });
    if (!tot) return 'jjin';
    var r = Math.random() * tot; for (var i = 0; i < keys.length; i++) { r -= ws[i]; if (r <= 0) return keys[i]; }
    return 'jjin';
  }
  function aiPool(per, sit) { var A = C && C.ai; if (!A || !A[per]) return null; var p = A[per][sit] || (/^idle/.test(sit) ? A[per].idle : null); return p && p.length ? p : null; }
  function poolFor(per, sit) {
    var P = L[per] || {}, p = P[sit]; if (!p && /^idle/.test(sit)) p = P[sit] || P.idle || P.idleD;
    var a = aiPool(per, sit); if (a && (!p || chance(0.5))) return a;
    return p && p.length ? p : null;
  }
  // Fill a line's tokens with what the game says right now (looked up when the line is shown, so a scorer
  // the game names a few seconds after the goal still makes it in).
  function fill(tpl, x) {
    var s = C.snap || {}, cx = C.ctx;
    var V = { c: cx.cs, o: cx.os, s: x.sc || (s.us + '-' + s.ts), m: x.m != null ? x.m : s.min, g: x.g || s.g || cx.cs, a: x.a || s.a || '', p: x.p || s.p || cx.cs, pos: s.pos || '?', f: s.f || '4-2-3-1',
      xg: s.xg != null ? s.xg.toFixed(2) : '0.00', oxg: s.oxg != null ? s.oxg.toFixed(2) : '0.00', poss: s.poss != null ? Math.round(s.poss) : 50, sh: s.sh || 0, osh: s.osh || 0,
      r: x.r != null ? x.r.toFixed(1) : (s.pr != null ? s.pr.toFixed(1) : '-'), gs: x.gs || s.gs || 1, s1: s.us, us1: s.us, y0: cx.y0, yy: cx.yy, form: s.form || '-',
      mom: cx.momOf ? last(cx.momOf) : '', pa: C.pred ? C.pred[0] : 2, pb: C.pred ? C.pred[1] : 1, pp: C.predP || cx.cs, n: x.n || '', amt: x.amt || '', T: shTitle() ? shTitle().name : '감독' };
    var out = esc(String(tpl)).replace(/\{(GZ|CH|OCH)\}/g, function (_, k) { return '\u0001' + k + '\u0001'; });
    out = out.replace(/\{(\w+)\|([가-힣]+)\}/g, function (_, k, j) { var w = V[k] != null ? String(V[k]) : '', J = JOS[j] || [j, j]; return esc(w) + (hasB(w) ? J[0] : J[1]); });
    out = out.replace(/\{(\w+)\}/g, function (_, k) { return V[k] != null && V[k] !== '' ? esc(String(V[k])) : (k === 'a' ? esc(V.g) : ''); });
    return out.replace(/\u0001(GZ|CH|OCH)\u0001/g, function (_, k) { return k === 'GZ' ? chips('가즈아', 'gz') : k === 'CH' ? chips(cx.cs, 'cl') : chips(cx.os, 'op'); });
  }
  // Put lines in the queue: n chatters for one moment, spread over a few seconds.
  function burst(sit, x, n, spread) {
    var momOnce = 0, t = Date.now(), c = cfg(), sp = c.speed === 'slow' ? 1.6 : c.speed === 'fast' ? 0.6 : 1;
    for (var i = 0; i < n; i++) {
      var per = pickPer(sit), pool = poolFor(per, sit) || poolFor(per, 'idle'); if (!pool) continue;
      var who = pickChatter(per); if (!who) continue;
      if (per === 'mom') { if (momOnce) continue; momOnce = 1; }
      // the family only cheers or worries about their own boy
      if (per === 'mom' && /^(goal|hiR|loR|yelU|sub)$/.test(sit) && C.ctx.momOf) { var mine = last(C.ctx.momOf); if ((sit === 'goal' ? (x && x.g) || (C.snap && C.snap.g) : x && x.p) !== mine) continue; }
      var R = C.recent, fresh = pool.filter(function (l) { return R.indexOf(l) < 0; }), tpl = rnd(fresh.length ? fresh : pool); R.push(tpl); if (R.length > 14) R.shift();
      C.q.push({ at: t + (spread ? Math.round((i / n) * spread * sp + Math.random() * 900) : i * 700), who: who, tpl: tpl, x: x || {}, sit: sit });
    }
    C.q.sort(function (a, b) { return a.at - b.at; });
  }
  function staffSay(who, key, x, delay) { var w = C.roster.filter(function (r) { return r.staff === who; })[0], L0 = STAFF[who][key]; if (!w || !L0) return; var at = Date.now() + (delay || 0); C.q.push({ at: at, who: w, tpl: rnd(L0), x: x || {}, staff: 1 });
    // fans answer the BJ: always after a joke or a plug, now and then after anything else
    if (who === 'bj') { var RE = STAFF.bjre, k = key === 'joke' || key === 'promo' ? key : null, n = k ? rint(2, 4) : chance(0.18) ? 1 : 0;
      for (var i = 0; i < n; i++) { var f = someone(); if (f) C.q.push({ at: at + rint(1100, 2200) + i * rint(500, 1200), who: f, tpl: rnd(k && chance(0.85) ? RE[k] : RE.any), x: {} }); } }
    C.q.sort(function (a, b) { return a.at - b.at; }); }
  function someone() { var r = C.roster.filter(function (x) { return !x.staff && x.per !== 'mom'; }); return r.length ? rnd(r) : null; }
  function sys(kind, tpl, x, delay) { C.q.push({ at: Date.now() + (delay || 0), sys: kind, tpl: tpl, x: x || {} }); C.q.sort(function (a, b) { return a.at - b.at; }); }
  function donate(sit, x, delay, big) {
    if (!cfg().don) return; var pool = DON[sit] || DON.idle, who = pickChatter(chance(0.8) ? 'jjin' : rnd(['joke', 'old', 'stat', 'crowd'])); if (!who) return;
    if (FC && chance(0.5)) { var bigs = C.roster.filter(function (w) { return tierOf(w); }); if (bigs.length) who = rnd(bigs); }
    var tr = tierOf(who), amt = big || (tr && chance(0.35)) ? rnd([30000, 50000, 100000]) : rnd([1000, 1000, 2000, 3000, 5000, 5000, 10000, 10000, 20000]);
    C.q.push({ at: Date.now() + (delay || 0), don: amt, who: who, tpl: rnd(pool), x: x || {} }); C.q.sort(function (a, b) { return a.at - b.at; });
  }
  function highlight(icon, title) { C.hl.unshift({ m: C.snap ? C.snap.min : 0, icon: icon, title: title, best: '' }); if (C.hl.length > 20) C.hl.pop(); }

  // ── reading the match ──
  function snapOf(d, m, mh) {
    var st = function (home, k) { var s = home ? m.hStats : m.aStats; return s && s[k] != null && !isNaN(s[k]) ? +s[k] : null; };
    var men = (mh ? m.hMen : m.aMen) || [], them = (mh ? m.aMen : m.hMen) || [];
    var me = (d.table || []).filter(function (r) { return r.mine; })[0], live = (d.liveMatch && d.liveMatch.table || []).filter(function (r) { return r.mine; })[0];
    var rated = men.filter(function (p) { return p.rating != null && p.rating > 0; }), best = rated.slice().sort(function (a, b) { return b.rating - a.rating; })[0];
    var S = Y.mcStore ? (Y.state.mcS || Y.mcStore(d)) : null, ev = S && S.live && S.live.ev || [], lg = ev.filter(function (e) { return e.k === 'goal' && !!e.home === !!mh; }).pop();
    var gsq = lg && lg.who ? (d.squad || []).filter(function (p) { return p.name === lg.who; })[0] : null, gm = lg && lg.who ? men.filter(function (p) { return p.name === lg.who; })[0] : null;
    var rp = rated.length ? rnd(rated) : null;
    return { min: Y.mcMinute ? (Y.mcMinute(m) || 0) : 0, us: +(mh ? m.hs : m['as']) || 0, ts: +(mh ? m['as'] : m.hs) || 0,
      xg: st(mh, 'ExpectedGoals'), oxg: st(!mh, 'ExpectedGoals'), poss: st(mh, 'TotalPossession'), sh: st(mh, 'TotalShots') || 0, osh: st(!mh, 'TotalShots') || 0,
      pos: (live && live.pos) || (me && me.pos) || (d.status && d.status.position), f: d.formation || '', form: String((d.status || {}).form || '').slice(-5),
      men: men, them: them, best: best, g: lg && lg.who ? last(lg.who) : '', a: lg && lg.ast ? last(lg.ast) : '', gs: ((gsq && gsq.goals) || 0) + ((gm && gm.goals) || 1),
      p: rp ? last(rp.name) : '', pr: rp ? rp.rating : null, paused: m.overview === 'True' || m.playing === 'False', done: !!m.done };
  }
  function tick(d) {
    var c = cfg(), m = d && d.liveMatch && d.liveMatch.match;
    if (!m || !m.live) { aiPre(d); if (C && !C.over && C.prev) finish(); return; }
    if (!c.on) return;
    var mh = m.mineHome != null ? !!m.mineHome : m.home === d.club, id = [m.date, m.home, m.away].join('|');
    if (!C || C.id !== id) { var R = stLoad(id); C = newChat(d, m, mh, !!R); C.id = id; if (R) stApply(R); aiAsk(d, m, mh); }
    aiLoad(d);
    var s = C.snap = snapOf(d, m, mh), P = C.prev;
    if (!P) {
      C.prev = { us: s.us, ts: s.ts, xg: s.xg || 0, oxg: s.oxg || 0, cards: cardSet(s), on: onSet(s), min: s.min, ck: m.time, ckAt: Date.now() };
      var pr = predict(d, s); C.pred = pr; C.predP = s.men.length ? last(rnd(s.men.slice(0, 11)).name) : C.ctx.cs;
      if (s.min > 5) s.men.forEach(function (p) { if (p.rating >= 8) C.seen['hi' + p.name] = 1; if (p.rating <= 6.0) C.seen['lo' + p.name] = 1; });
      if (s.min >= 80) C.seen.late = 1; if (s.min >= 50) { C.seen.half = C.seen.half2 = 1; }
      staffSay('mgr', 'kick', {}, 300); if (s.min <= 5) staffSay('bj', 'kick', {}, 2500);
      if (s.min <= 5) { burst('kick', {}, rint(BURST.kick[0], BURST.kick[1]), 9000); donate('kick', {}, 4000); }
      else { sys('mod', MODL.join[0], {}, 400); burst(s.us > s.ts ? 'idleW' : s.us < s.ts ? 'idleL' : 'idleD', {}, 4, 5000); }
      ensureTimer(); return;
    }
    var now = Date.now(), lead = s.us - s.ts;
    // clock that stands still after 90' = the match is over (as the coach reads it)
    if (P.ck !== m.time) { P.ck = m.time; P.ckAt = now; }
    if (!C.over && (s.done || (s.min >= 90 && now - P.ckAt > 20000))) { end(s); }
    if (C.over) { P.us = s.us; P.ts = s.ts; return; }
    if (s.us > P.us) {
      for (var g = 0; g < s.us - P.us; g++) {
        C.mood = Math.min(100, C.mood + 22); C.hype = Math.min(1, C.hype + 0.6);
        var gx = { m: s.min, sc: (P.us + g + 1) + '-' + s.ts }; sys('goal', rnd(MODL.goal), gx, 1800); burst('goal', gx, rint(BURST.goal[0], BURST.goal[1]), 11000);
        if (chance(0.7)) donate('goal', {}, rint(3000, 8000), chance(0.15)); if (chance(0.35)) donate('goal', {}, rint(8000, 14000));
        if (chance(0.4)) sys('mod', rnd(MODL.slow), {}, 6000);
        if (chance(0.3)) { var gw = pickChatter('jjin'); if (gw) C.q.push({ at: Date.now() + rint(9000, 15000), subMsg: 1, gift: rnd([5, 10, 20]), who: gw, tpl: '', x: {} }); }
        staffSay('bj', 'goal', gx, 2600); if (chance(0.25)) staffSay('bj', 'joke', gx, 9000);
        highlight('⚽', '골! ' + s.us + '-' + s.ts);
      }
    }
    if (s.ts > P.ts) {
      C.mood = Math.max(0, C.mood - 22); C.hype = Math.min(1, C.hype + 0.35);
      var cx2 = { m: s.min }; sys('conc', rnd(MODL.conc), cx2, 1500); burst('conc', cx2, rint(BURST.conc[0], BURST.conc[1]), 9000); if (chance(0.3)) donate('conc', {}, 7000);
      if (chance(0.6)) staffSay('bj', 'conc', cx2, 3500);
      highlight('😣', '실점 ' + s.us + '-' + s.ts);
    }
    // cards and subs
    var cs = cardSet(s);
    Object.keys(cs).forEach(function (k) {
      if (P.cards[k]) return; var o = cs[k], key = (o.ours ? 'U' : 'T');
      if (o.red) { sys('mod', rnd(o.ours ? MODL.redU : MODL.redT), { p: last(o.name) }, 600); burst('red' + key, { p: last(o.name) }, rint(5, 8), 6000); C.mood += o.ours ? -12 : 10; highlight('🟥', (o.ours ? '' : '상대 ') + last(o.name) + ' 퇴장'); }
      else burst('yel' + key, { p: last(o.name) }, rint(2, 3), 3000);
    });
    P.cards = cs;
    var on = onSet(s); Object.keys(on).forEach(function (k) { if (!P.on[k] && s.min > 1) burst('sub', { p: last(k) }, rint(2, 3), 4000); }); P.on = on;
    // big chances (expected goals jump without a goal)
    var dx = (s.xg || 0) - P.xg, dox = (s.oxg || 0) - P.oxg;
    if (dx >= 0.3 && s.us === P.us) { burst('bigU', {}, rint(3, 6), 5000); C.hype = Math.min(1, C.hype + 0.2); }
    if (dox >= 0.3 && s.ts === P.ts) { burst('bigT', {}, rint(3, 5), 5000); C.mood = Math.max(0, C.mood - 4); }
    P.xg = s.xg || 0; P.oxg = s.oxg || 0;
    // half-time, second half, the last ten minutes
    if (!C.seen.half && s.min >= 45 && s.min <= 52 && s.paused) { C.seen.half = 1; sys('mod', MODL.half[0], {}, 0); if (chance(0.6)) staffSay('bj', 'promo', {}, 17000); burst('half', {}, rint(6, 9), 14000); donate('half', {}, 6000); staffSay('bj', 'half', {}, 1500); poll(4000); }
    if (C.seen.half && !C.seen.half2 && s.min >= 46 && !s.paused) { C.seen.half2 = 1; C.q = C.q.filter(function (j) { return j.sit !== 'half'; }); sys('mod', MODL.half2[0], {}, 0); burst('half2', {}, rint(3, 5), 5000); }
    if (!C.seen.late && s.min >= 80 && Math.abs(lead) <= 1) { C.seen.late = 1; burst('late', {}, rint(4, 6), 8000); if (chance(0.6)) staffSay('bj', 'late', {}, 3000); }
    if (s.poss != null && s.min >= 20) {
      var half = s.min > 45 ? 2 : 1;
      if (s.poss >= 62 && !C.seen['domU' + half]) { C.seen['domU' + half] = 1; burst('domU', {}, rint(2, 3), 4000); }
      if (s.poss <= 38 && !C.seen['domT' + half]) { C.seen['domT' + half] = 1; burst('domT', {}, rint(2, 3), 4000); }
    }
    // ratings: a big day and a bad day, once each per player
    s.men.forEach(function (p) {
      if (p.rating == null || !p.name || s.min < 25) return;
      if (p.rating >= 8 && !C.seen['hi' + p.name]) { C.seen['hi' + p.name] = 1; burst('hiR', { p: last(p.name), r: p.rating }, rint(2, 4), 5000); }
      if (p.rating <= 6.0 && s.min >= 35 && !C.seen['lo' + p.name]) { C.seen['lo' + p.name] = 1; var x = { p: last(p.name), r: p.rating }; burst('loR', x, rint(3, 5), 6000); if (C.ctx.momOf === p.name) { var mw = pickChatter('mom'); if (mw) C.q.push({ at: Date.now() + 5000, who: mw, tpl: rnd(L.mom.loR), x: x }); } }
    });
    // the crowd drifts back to what the score says
    var target = Math.max(5, Math.min(95, 55 + lead * 16 + ((s.xg || 0) - (s.oxg || 0)) * 6));
    C.mood += (target - C.mood) * 0.03; C.hype *= 0.985;
    P.us = s.us; P.ts = s.ts; P.min = s.min;
    ensureTimer();
  }
  function cardSet(s) { var o = {}; s.men.forEach(function (p) { if (p.yellow || p.red) o[p.name + (p.red ? '#r' : '')] = { name: p.name, red: !!p.red, ours: true }; }); s.them.forEach(function (p) { if (p.yellow || p.red) o['t:' + p.name + (p.red ? '#r' : '')] = { name: p.name, red: !!p.red, ours: false }; }); return o; }
  function onSet(s) { var o = {}; s.men.forEach(function (p) { if (p.on != null && p.on > 0 && p.name) o[p.name] = 1; }); return o; }
  function predict(d, s) { var a = rint(1, 3), b = rint(0, 2); if (b >= a && chance(0.6)) b = a - 1; return [a, Math.max(0, b)]; }
  // a manager's poll, and the chat votes
  function poll(delay) {
    var s = C.snap || {}, R = (s.men || []).filter(function (p) { return p.rating != null; }).sort(function (a, b) { return b.rating - a.rating; });
    var w = C.roster.filter(function (r) { return r.staff === 'mgr'; })[0], P0 = STAFF.mgr.poll.filter(function (t) { return R.length >= 2 || t.indexOf('MOM') < 0; });
    if (w) C.q.push({ at: Date.now() + delay, who: w, tpl: rnd(P0), x: { p: R[0] ? last(R[0].name) : '', a: R[1] ? last(R[1].name) : '' }, staff: 1 });
    for (var i = 0; i < rint(4, 7); i++) { var w = someone(); if (w) C.q.push({ at: Date.now() + delay + 1500 + i * rint(400, 1100), who: w, tpl: rnd(['1', '2', '1번', '2번 ㄱ', '1111', '2222', '무조건 1', '2 ㅋㅋ']), x: {} }); }
    C.q.sort(function (a, b) { return a.at - b.at; });
  }
  function end(s) {
    C.over = true; var k = s.us > s.ts ? 'ftW' : s.us < s.ts ? 'ftL' : 'ftD';
    C.mood = k === 'ftW' ? 96 : k === 'ftL' ? 12 : 50;
    sys('mod', rnd(MODL[k]), {}, 0); burst(k, { p: s.best ? last(s.best.name) : '' }, rint(BURST[k][0], BURST[k][1]), 16000);
    donate(k, { p: s.best ? last(s.best.name) : '' }, 5000, k === 'ftW' && chance(0.4)); if (k === 'ftW') donate(k, { p: s.best ? last(s.best.name) : '' }, 10000);
    staffSay('bj', k, {}, 2000);
    highlight('🏁', '경기 종료 ' + s.us + '-' + s.ts); setTimeout(function () { fcSave(true); }, 30000);
  }
  function finish() { if (C) C.over = true; fcSave(true); stSave(true); }
  // jacob ("채팅이 리셋하는 경우들이 있다"): Yagobi reloads its page now and then (F5, an update). The match's chat is
  // kept in the browser and picked up again, so the same people carry on instead of a fresh room "joining at 70'".
  var ST_KEY = 'yagobi.fcstate', ST_AT = 0;
  function stSave(force) {
    if (!C || !C.prev) return; var now = Date.now(); if (!force && now - ST_AT < 2500) return; ST_AT = now;
    var R = C.roster.map(function (w) { return { per: w.per, nick: w.nick, sub: w.sub || 0, w: w.w || 1, staff: w.staff || undefined, mutedTill: w.mutedTill || undefined }; }), ix = {};
    C.roster.forEach(function (w, i) { ix[w.nick + '|' + (w.staff || '')] = i; });
    try { Y.saveJson(ST_KEY, { id: C.id, at: now, roster: R, msgs: C.msgs.slice(-60).map(function (x) { var o = { html: x.html, at: x.at, t: x.t, id: x.id }; if (x.sys) o.sys = x.sys; if (x.who) o.w = ix[x.who.nick + '|' + (x.who.staff || '')]; return o; }),
      dons: C.dons, hl: C.hl, banned: C.banned, total: C.total, prev: C.prev, seen: C.seen, mood: C.mood, hype: C.hype, viewers: C.viewers, vBase: C.vBase, pred: C.pred, predP: C.predP, mid: C.mid || 0, over: !!C.over, ctx: { momOf: C.ctx.momOf } }); } catch (e) { }
  }
  function stLoad(id) { var R = Y.loadJson(ST_KEY, null); return R && R.id === id && Date.now() - (R.at || 0) < 30 * 60000 && R.roster && R.roster.length ? R : null; }
  function stApply(R) {
    C.roster = R.roster; C.msgs = (R.msgs || []).map(function (o) { var x = { html: o.html, at: o.at, t: o.t, id: o.id }; if (o.sys) x.sys = o.sys; if (o.w != null && R.roster[o.w]) x.who = R.roster[o.w]; return x; }).filter(function (x) { return x.sys || x.who; });
    ['dons', 'hl', 'banned', 'total', 'prev', 'seen', 'mood', 'hype', 'viewers', 'vBase', 'pred', 'predP', 'mid', 'over'].forEach(function (k) { if (R[k] != null) C[k] = R[k]; });
    if (C.prev) C.prev.ckAt = Date.now(); if (R.ctx && R.ctx.momOf) C.ctx.momOf = R.ctx.momOf; C.restored = 1;
  }

  // ── the clock that lets lines out one by one ──
  // jacob ("FM 틀어놓고 작은 화면으로 다른 거 하니까 없어진다"): a hidden or minimised Yagobi window has its timers slowed to
  // once a minute by the browser, and the chat on the game screen dried up. The beat comes from a worker, which is not slowed.
  function ensureTimer() {
    if (TIMER) return;
    try { var src = 'setInterval(function(){postMessage(0)},350)', wk = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); wk.onmessage = function () { try { pump(); } catch (e) { } }; TIMER = { w: wk }; }
    catch (e) { TIMER = { i: setInterval(pump, 350) }; }
  }
  function stopTimer() { if (!TIMER) return; try { if (TIMER.w) TIMER.w.terminate(); else clearInterval(TIMER.i); } catch (e) { } TIMER = null; }
  function pump() {
    if (!C) return;
    var now = Date.now(), c = cfg(), out = 0;
    if (!c.on) { C.q = []; return; }
    while (C.q.length && C.q[0].at <= now && out < 4) { emit(C.q.shift()); out++; }
    // quiet spells: someone always has something to say
    if (!C.over && now >= C.nextIdle && C.q.length < 3 && C.snap) {
      var s = C.snap, sit = s.min < 12 && s.us === 0 && s.ts === 0 ? 'idle0' : s.us > s.ts ? 'idleW' : s.us < s.ts ? 'idleL' : 'idleD';
      if (now - (C.staffAt || 0) > rint(40000, 80000)) { C.staffAt = now; var r0 = Math.random(), lastW = C.msgs.slice(-4).filter(function (m) { return m.who && !m.who.staff; }).pop();
        if (r0 < 0.4) staffSay('bj', chance(0.4) ? 'joke' : chance(0.45) ? 'promo' : 'idle', {}, 0); else if (r0 < 0.65 && lastW) staffSay('bj', 'read', { n: lastW.who.nick }, 600); else if (r0 < 0.85) { var nw = someone(); if (nw) staffSay('mgr', 'greet', { n: nw.nick }, 0); } else if (s.min > 10 && s.min < 80 && !C.seen.poll2) { C.seen.poll2 = 1; poll(0); } else staffSay('mgr', 'notice', {}, 0); }
      else if (chance(0.05) && cfg().don) donate('idle', {}, 0);
      else if (chance(0.04)) { var sw = pickChatter('jjin'); if (sw) C.q.push({ at: now, subMsg: chance(0.3) ? 1 : rint(2, 36), who: sw, tpl: '', x: {} }); }
      else if (shTitle() && chance(0.07)) { var tw = someone(); if (tw) C.q.push({ at: now, who: tw, tpl: rnd(SH_TL), x: {} }); }
      else burst(sit, {}, 1, 0);
      var base = c.speed === 'slow' ? [5500, 9500] : c.speed === 'fast' ? [900, 2200] : [2200, 4800];
      C.nextIdle = now + rint(base[0], base[1]) * (s.paused && !C.seen.half ? 1.8 : 1) * (1 - C.hype * 0.45);
    }
    if (C.over && !C.q.length && now - (C.overAt || (C.overAt = now)) > 60000) { stopTimer(); }
    // viewers wander, jump with the excitement
    var tgt = C.vBase * (1 + C.hype * 0.8 + (C.mood - 50) / 400); C.viewers += (tgt - C.viewers) * 0.08 + (Math.random() - 0.5) * C.vBase * 0.01;
    var al = alertNow(), alk = al ? al.at : 0; if (alk !== C.alShown) { C.alShown = alk; out = 1; feed(); }
    if (out) { paint(); stSave(); } else if (Math.random() < 0.1) paintHead();
  }
  function emit(j) {
    var msg;
    if (j.sys) msg = { sys: j.sys, html: fill(j.tpl, j.x) };
    else if (j.don || j.subMsg) {   // jacob: donations and subscriptions are not chat lines: a stream-style alert pops up instead
      var al = j.don ? { who: j.who, don: j.don, html: fill(j.tpl, j.x) } : { who: j.who, sub: j.subMsg, gift: j.gift || 0 };
      if (j.don) { var shp = shop(); if (shp) shp.earned += j.don; } var fd = fanOf(j.who); if (fd && j.don) { fd.don += j.don; fd.xp += Math.round(j.don / 1000) * 3; C.top = topDonor(); fcSave(true); } if (fd && j.subMsg) { fd.sub = Math.max(fd.sub || 0, j.subMsg); fcSave(true); }
      if (j.don) { C.dons.unshift({ who: j.who.nick, amt: j.don, html: al.html, m: C.snap ? C.snap.min : 0 }); if (C.dons.length > 40) C.dons.pop(); }
      al.at = Date.now(); C.alq = C.alq || []; C.alq.push(al); feed();
      if (j.don && (j.don >= 10000 || chance(0.55))) staffSay('bj', 'thank', { n: j.who.nick, amt: won(j.don) }, 1500 + C.alq.length * AL_MS); else if (j.gift) staffSay('bj', 'gift', { n: j.who.nick }, 1500 + C.alq.length * AL_MS);
      return;
    }
    else {
      if (j.who.mutedTill && j.who.mutedTill > Date.now()) return;
      msg = { who: j.who, html: j.staff ? fill(j.tpl, j.x) : typed(fill(j.tpl, j.x), j.who) };
      var EM = shEmotes(); if (EM.length && !j.staff && j.who.per !== 'rival' && chance(C.hype > 0.5 ? 0.3 : 0.1)) msg.html += shEmoHtml(rnd(EM));   // 🛍 the club emotes the manager bought
      // someone agrees: 2222, ㄹㅇ, ㅇㅈ
      if (chance(0.1) && !j.echo && !j.staff) { var e2 = pickChatter('crowd'); if (e2 && e2 !== j.who) C.q.push({ at: Date.now() + rint(700, 2200), who: e2, tpl: rnd(['2222', 'ㄹㅇㅋㅋ', 'ㅇㅈ', 'ㄹㅇ', '이건 인정', '22', 'ㅋㅋㅋㅋ 공감']), x: {}, echo: 1 }); }
      // a troll may be muted by the manager a moment later, and the crowd enjoys it
      if (j.who.per === 'troll' && chance(0.22)) { var w = j.who; setTimeout(function () { if (!C) return; w.mutedTill = Date.now() + 30000; C.banned++; staffSay('mgr', 'ban', { n: w.nick }, 0); var f = pickChatter('jjin'); if (f && chance(0.7)) C.q.push({ at: Date.now() + 1200, who: f, tpl: rnd(['ㅋㅋㅋㅋ 분탕 컷', '매니저님 일 잘하신다', '잘 가라 ㅋㅋ', '속이 다 시원']), x: {} }); paint(); }, rint(1200, 2600)); }
      // the family stands up for their boy
      if (j.who.per === 'troll' && C.ctx.momOf && j.x && j.x.p === last(C.ctx.momOf)) { var mw = pickChatter('mom'); if (mw) C.q.push({ at: Date.now() + 2500, who: mw, tpl: rnd(L.mom.loR), x: j.x }); }
    }
    var fo = msg.who && fanOf(msg.who); if (fo) { fo.xp += 1; fcSave(); }
    msg.t = C.snap ? C.snap.min : 0; msg.at = Date.now(); msg.id = C.mid = (C.mid || 0) + 1; C.msgs.push(msg); feed(); C.total++; if (C.msgs.length > 120) C.msgs.splice(0, C.msgs.length - 120);
    if (C.hl[0] && !C.hl[0].best && msg.who && msg.who.per === 'jjin' && msg.html) C.hl[0].best = msg.html;
  }

  // The panel over the game (another window) shows the newest lines: written here, read there.
  var FEED_AT = 0;
  var AL_MS = 7000;
  function alertNow() {
    if (!C || !C.alq || !C.alq.length) return null; var now = Date.now(), a = C.alq[0];
    if (!a.shown) { a.shown = now; shSound(shEq('alert')); } if (now - a.shown > AL_MS) { C.alq.shift(); if (C.alq[0]) { C.alq[0].shown = now; shSound(shEq('alert')); } return C.alq[0] || null; }
    return a;
  }
  function alertHtml(a) {
    if (!a) return '';
    var dl = ' style="animation-delay:-' + Math.max(0, Date.now() - (a.shown || Date.now())) + 'ms"';
    if (a.don) return '<div class="fc-al don' + (a.don >= 30000 ? ' big' : '') + '"' + dl + '><i>🎁</i><div><b>' + esc(a.who.nick) + '</b><em>' + won(a.don) + ' 후원!</em><span>' + a.html + '</span></div></div>';
    return '<div class="fc-al sub"' + dl + '><i>' + (a.gift ? '🎉' : '⭐') + '</i><div><b>' + esc(a.who.nick) + '</b><em>' + (a.gift ? '구독권 ' + a.gift + '개 선물!' : a.sub === 1 ? '구독 시작!' : a.sub + '개월째 구독!') + '</em><span>' + (a.gift ? '채팅창에 구독권을 뿌렸어요' : a.sub === 1 ? '새 구독자 환영해요' : '오래 함께해 줘서 고마워요') + '</span></div></div>';
  }
  function feed() {
    if (!C || !cfg().ov) return; var now = Date.now(); if (now - FEED_AT < 600) { if (!feed.t) feed.t = setTimeout(function () { feed.t = null; feed(); }, 650); return; } FEED_AT = now;
    var ml = moodLabel(C.mood);
    try { Y.saveJson('yagobi.fcfeed', { id: C.id, at: now, viewers: Math.round(C.viewers).toLocaleString('ko-KR'), mood: ml[0] + ' ' + ml[1], al: (function () { var a = alertNow(); return a ? { html: alertHtml(a), until: a.shown + AL_MS } : null; })(), rows: C.msgs.slice(-18).map(function (x) { var h = msgHtml(x).replace(/ data-mctip="[^"]*"/g, ''); return { at: x.at || now, html: now - (x.at || 0) > 600 ? h.replace('class="fc-m', 'class="fc-m fcs') : h }; }) }); } catch (e) { }
  }
  // keep the panel alive in quiet spells (it hides a feed older than 20 s)
  setInterval(function () { if (C && !C.over) feed(); }, 8000);
  // How people really type: a ㅋㅋ tail, a stretched end, an emoji, sometimes no space or a lone reaction.
  function typed(h, who) {
    if (!h || h.indexOf('fc-ch') >= 0) return h;
    var r = Math.random(), plain = !/[ㅋㅠ?!]$/.test(h);
    if (plain && r < 0.14) h += ' ' + rnd(['ㅋㅋ', 'ㅋㅋㅋ', 'ㅋㅋㅋㅋㅋ', 'ㅎㅎ']);
    else if (plain && r < 0.2) h += rnd(['!!', '!!!', '??', ' ㅠ', ' ㅠㅠ']);
    else if (r < 0.26) h += ' ' + rnd(['🔥', '😭', '🤣', '👍', '⚽', '😱', '🙏', '👀']);
    else if (r < 0.29 && /[가-힣]$/.test(h)) { var lc = h.slice(-1), vow = (lc.charCodeAt(0) - 0xAC00) % 588 / 28 | 0, V = '아애야얘어에여예오와왜외요우워웨위유으의이'.charAt(vow) || '아'; h += V + V; }
    return h;
  }
  // ── drawing ──
  function nickHtml(w) {
    var col = 'hsl(' + hue(w.nick) + ' 72% 66%)';
    if (w.staff) return '<i class="fc-bd ' + w.staff + '">' + (w.staff === 'bj' ? 'BJ' : w.staff === 'me' ? (shTitle() ? shTitle().icon + ' ' + esc(shTitle().name) : '감독') : '매니저') + '</i><b class="fc-n st-' + w.staff + '">' + esc(w.nick) + '</b>';
    var tr = tierOf(w), f = FC && FC.fans[w.nick], lv = f ? lvOf(f) : 0;
    var badge = (tr ? '<i class="fc-tier ' + tr[2] + '">' + tr[0] + '</i>' : '') + (w.sub ? '<i class="fc-bd sb">' + (w.sub >= 36 ? '💎' : '⭐') + '</i>' : '') + (lv >= 5 ? '<i class="fc-lv l' + (lv >= 40 ? 4 : lv >= 20 ? 3 : lv >= 10 ? 2 : 1) + '">' + lv + '</i>' : '');
    var tip = f && (tr || w.sub || lv >= 5) && Y.scTip ? ' data-mctip="' + Y.scTip((tr ? tr[0] + ' ' : '') + w.nick, [tr ? tr[1] : null, 'Lv.' + lv, f.don ? '누적 후원 ' + won(f.don) : null, w.sub ? '구독 ' + w.sub + '개월' : null, '함께한 경기 ' + f.n].filter(Boolean).join(' · ')) + '"' : '';
    return badge + '<b class="fc-n' + (tr ? ' t-' + tr[2] : '') + '" style="--nc:' + col + '"' + tip + '>' + esc(w.nick) + '</b>';
  }
  function msgHtml(x) {
    if (x.sys) return '<div class="fc-m sys ' + x.sys + '"><span class="fc-t">' + x.html + '</span></div>';
    if (x.don) return '<div class="fc-m don' + (x.don >= 30000 ? ' big' : '') + '"><div class="fc-dh">🎁 ' + nickHtml(x.who) + ' <em>' + won(x.don) + ' 후원</em></div><span class="fc-t">' + x.html + '</span></div>';
    if (x.sub) return '<div class="fc-m subm">⭐ ' + nickHtml(x.who) + ' <span class="fc-t">님이 ' + x.sub + '개월째 구독 중!</span></div>';
    return '<div class="fc-m' + (x.who.mutedTill && x.who.mutedTill > Date.now() ? ' muted' : '') + '">' + nickHtml(x.who) + ' <span class="fc-t">' + x.html + '</span></div>';
  }
  function moodLabel(v) { return v >= 80 ? ['🔥', '열광'] : v >= 62 ? ['😆', '신남'] : v >= 42 ? ['😬', '긴장'] : v >= 22 ? ['😩', '한숨'] : ['🤬', '폭발 직전']; }
  function bodyHtml() {
    if (C.tab === 'don') {
      var tot = C.dons.reduce(function (t, x) { return t + x.amt; }, 0), top = {}; C.dons.forEach(function (x) { top[x.who] = (top[x.who] || 0) + x.amt; });
      var rank = Object.keys(top).sort(function (a, b) { return top[b] - top[a]; }).slice(0, 3);
      var all = FC ? Object.keys(FC.fans).filter(function (k) { return FC.fans[k].don > 0; }).sort(function (a, b) { return FC.fans[b].don - FC.fans[a].don; }).slice(0, 5) : [];
      var board = all.length ? '<div class="fc-club"><h5>🏆 우리 팬클럽 누적 후원 순위</h5>' + all.map(function (k, i) { var f = FC.fans[k], tr = tierOf({ nick: k }); return '<div class="fc-cl"><i>' + (i + 1) + '</i><span>' + (tr ? tr[0] + ' ' : '') + '<b>' + esc(k) + '</b> <small>Lv.' + lvOf(f) + ' · ' + f.n + '경기</small></span><u>' + won(f.don) + '</u></div>'; }).join('') + '</div>' : '';
      return '<div class="fc-don">' + board + '<div class="fc-dsum"><span>오늘 후원</span><b>' + won(tot) + '</b><small>' + C.dons.length + '건</small></div>'
        + (rank.length ? '<div class="fc-drank">' + rank.map(function (n, i) { return '<span><i>' + ['🥇', '🥈', '🥉'][i] + '</i>' + esc(n) + ' <b>' + won(top[n]) + '</b></span>'; }).join('') + '</div>' : '')
        + (C.dons.length ? C.dons.map(function (x) { return '<div class="fc-dl"><em>' + x.m + '\'</em><b>' + esc(x.who) + '</b><u>' + won(x.amt) + '</u><span>' + x.html + '</span></div>'; }).join('') : '<p class="fc-empty">아직 후원이 없어요. 골이 터지면 들어와요 🎁</p>') + '</div>';
    }
    if (C.tab === 'hl') {
      return '<div class="fc-hl">' + (C.hl.length ? C.hl.map(function (h) { return '<div class="fc-hi"><em>' + h.m + '\'</em><i>' + h.icon + '</i><div><b>' + esc(h.title) + '</b>' + (h.best ? '<span>' + h.best + '</span>' : '') + '</div></div>'; }).join('') : '<p class="fc-empty">골 · 퇴장 같은 장면이 나오면 채팅 반응과 함께 여기 모여요.</p>') + '</div>';
    }
    // jacob ("채팅 올라가는 것도 이상해"): oldest first inside a bottom-pinned box; paint() only appends the new lines
    // and slides the stack up, so nothing already on screen is redrawn, moved or animated again.
    return '<div class="fc-alw">' + alertHtml(alertNow()) + '</div><div class="fc-list"><div class="fc-rows">' + C.msgs.slice(-60).map(rowHtml).join('') + '</div></div>';
  }
  function rowHtml(x) { return msgHtml(x).replace('class="fc-m', 'data-mid="' + (x.id || 0) + '" class="fc-m fcs'); }
  function headHtml() {
    var ml = moodLabel(C.mood), v = Math.max(1, Math.round(C.viewers));
    return '<span class="fc-live"><u></u>LIVE</span><b class="fc-ttl">매치데이 채팅</b><span class="fc-vw" data-mctip="' + (Y.scTip ? Y.scTip('👁 시청자', '골이나 큰 장면이 나오면 몰려와요') : '') + '">👁 ' + v.toLocaleString('ko-KR') + '</span>'
      + '<span class="fc-md" data-mctip="' + (Y.scTip ? Y.scTip(ml[0] + ' 팬 분위기 ' + Math.round(C.mood), '스코어 · 경기 흐름 · 큰 장면에 따라 움직여요') : '') + '"><i style="width:' + Math.round(C.mood) + '%"></i><em>' + ml[0] + ' ' + ml[1] + '</em></span>';
  }
  function panel(d) {
    var c = cfg();
    if (!c.on) return '<div class="card fc off"><div class="fc-hd"><b class="fc-ttl">💬 매치데이 채팅</b><button type="button" class="ghost fc-onb" data-fcset="on" data-fcval="1">켜기</button></div></div>';
    var m = d && d.liveMatch && d.liveMatch.match; if (!m || !m.live) return '';
    if (!C) { try { tick(d); } catch (e) { Y.diag('fanchat', e); } }
    if (!C) return '';
    var tabs = [['chat', '채팅'], ['don', '후원(가상)'], ['hl', '명장면']];
    return '<div class="card fc" data-fc="1"><div class="fc-hd">' + headHtml() + '<button type="button" class="fc-gear" data-fcgear="1" aria-label="채팅 설정">⚙</button></div>'
      + '<div class="fc-tabs">' + tabs.map(function (t) { return '<button type="button" data-fctab="' + t[0] + '" class="' + (C.tab === t[0] ? 'on' : '') + '">' + t[1] + (t[0] === 'don' && C.dons.length ? ' <small>' + C.dons.length + '</small>' : '') + '</button>'; }).join('') + '<button type="button" class="fc-shopb" data-fcshop="1" title="팬들의 가상 후원금으로 이 경기 화면 꾸미기">🛍 꾸미기 <b>' + won(shWallet()) + '</b></button></div>'
      + '<div class="fc-body">' + (function () { var lb = C.tab === 'chat' && document.querySelector('[data-fc] .fc-body .fc-rows') ? document.querySelector('[data-fc] .fc-body') : null; return lb ? lb.innerHTML : bodyHtml(); })() + '</div>' + setHtml()
      + (c.me ? '<form class="fc-in" data-fcform="1" autocomplete="off"><i class="fc-bd me">' + (shTitle() ? shTitle().icon + ' ' + esc(shTitle().name) : '감독') + '</i><input data-fcin="1" maxlength="80" placeholder="' + esc(c.nick) + '(으)로 채팅 · Enter"><button type="submit">전송</button></form>' : '')
      + '<div class="fc-ft"><span>내 팀 <b>' + esc(C.ctx.cs) + '</b>' + (shTitle() ? ' <i class="fc-ttl2" title="꾸미기 상점에서 고른 감독 칭호">' + shTitle().icon + ' ' + esc(shTitle().name) + '</i>' : '') + '</span><span>💬 ' + C.total + '</span>' + (C.banned ? '<span>🔇 ' + C.banned + '</span>' : '') + (C.ai ? '<span class="fc-ai" data-mctip="' + (Y.scTip ? Y.scTip('🤖 AI 대사', '연결한 AI가 이번 경기용 대사를 더 써 줬어요') : '') + '">🤖 AI</span>' : '') + '</div></div>';
  }
  function setHtml() {
    if (!C.setOpen) return '';
    var c = cfg(), seg = function (k, opts) { return '<div class="fc-seg">' + opts.map(function (o) { return '<button type="button" data-fcset="' + k + '" data-fcval="' + o[0] + '" class="' + (String(c[k]) === String(o[0]) ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>'; };
    return '<div class="fc-set"><label>채팅 속도</label>' + seg('speed', [['slow', '느긋'], ['mid', '보통'], ['fast', '폭주']])
      + '<label>분탕</label>' + seg('troll', [[true, '있음'], [false, '없음']]) + '<label>상대 팬</label>' + seg('rival', [[true, '있음'], [false, '없음']])
      + '<label>후원</label>' + seg('don', [[true, '있음'], [false, '없음']]) + '<label>경기 화면 위</label>' + seg('ov', [[true, '보기'], [false, '안 보기']]) + '<label>내 채팅</label>' + seg('me', [[true, '켜기'], [false, '끄기']]) + '<label>게임 화면 위 채팅</label>' + (function () { var o = Y.loadJson('yagobi.overlay', {}) || {}, a = o.top === 'any'; return '<div class="fc-seg"><button type="button" data-fctop="game" class="' + (a ? '' : 'on') + '">게임 볼 때만</button><button type="button" data-fctop="any" class="' + (a ? 'on' : '') + '">다른 창 쓸 때도</button></div>'; })() + '<label>위 화면 줄 수</label>' + seg('ovn', [[5, '5줄'], [10, '10줄'], [16, '16줄']]) + '<button type="button" class="ghost fc-offb" data-fcset="on" data-fcval="0">채팅 끄기</button></div>';
  }
  function paint() {
    var boxes = document.querySelectorAll('[data-fc]'); if (!boxes.length || !C) return;
    [].forEach.call(boxes, function (b) {
      var body = b.querySelector('.fc-body'); if (body && !paintChat(body)) body.innerHTML = bodyHtml();
      var h = b.querySelector('.fc-hd'); if (h) { var g = h.querySelector('.fc-gear'); h.innerHTML = headHtml(); if (g) h.appendChild(g); }
      var ft = b.querySelector('.fc-ft span:nth-child(2)'); if (ft) ft.textContent = '💬 ' + C.total;
    });
  }
  function paintChat(body) {
    if (C.tab !== 'chat') return false;
    var rows = body.querySelector('.fc-rows'), list = body.querySelector('.fc-list'), alw = body.querySelector('.fc-alw'); if (!rows || !list || !alw) return false;
    var a = alertNow(), ak = a ? String(a.at) : ''; if (alw.getAttribute('data-alk') !== ak) { alw.setAttribute('data-alk', ak); alw.innerHTML = alertHtml(a); }
    var lastEl = rows.lastElementChild, last = lastEl ? +lastEl.getAttribute('data-mid') || 0 : 0;
    var add = C.msgs.filter(function (x) { return (x.id || 0) > last; }); if (!add.length) return true;
    if (add.length > 40 || (last && !C.msgs.some(function (x) { return x.id === last; }) && C.msgs.length && C.msgs[0].id > last + 60)) { rows.innerHTML = C.msgs.slice(-60).map(rowHtml).join(''); return true; }
    var h0 = rows.offsetHeight, up = list.scrollTop < -4;
    rows.insertAdjacentHTML('beforeend', add.map(function (x) { return rowHtml(x).replace('class="fc-m fcs', 'class="fc-m fcnew'); }).join(''));
    while (rows.children.length > 60) rows.removeChild(rows.firstElementChild);
    var dh = rows.offsetHeight - h0;
    if (!up && dh > 0 && dh < 400) { rows.style.transition = 'none'; rows.style.transform = 'translateY(' + dh + 'px)'; void rows.offsetHeight; rows.style.transition = 'transform .24s cubic-bezier(.2,.7,.3,1)'; rows.style.transform = ''; clearTimeout(paintChat.t); paintChat.t = setTimeout(function () { rows.style.transition = ''; [].forEach.call(rows.querySelectorAll('.fcnew'), function (r) { r.className = r.className.replace('fcnew', 'fcs'); }); }, 400); }
    return true;
  }
  function paintHead() { [].forEach.call(document.querySelectorAll('[data-fc] .fc-hd'), function (h) { var g = h.querySelector('.fc-gear'); h.innerHTML = headHtml(); if (g) h.appendChild(g); }); }
  function redraw() { if (Y.rerender) Y.rerender(); setTimeout(paint, 30); }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-fctab],[data-fcset],[data-fcgear],[data-fctop]') : null; if (!t) return;
    e.preventDefault();
    if (t.hasAttribute('data-fctop')) { var o = Y.loadJson('yagobi.overlay', {}) || {}; o.top = t.getAttribute('data-fctop'); Y.saveJson('yagobi.overlay', o); redraw(); return; }
    if (t.hasAttribute('data-fctab')) { if (C) C.tab = t.getAttribute('data-fctab'); [].forEach.call(document.querySelectorAll('[data-fctab]'), function (b) { b.classList.toggle('on', b.getAttribute('data-fctab') === (C && C.tab)); }); paint(); return; }
    if (t.hasAttribute('data-fcgear')) { if (C) C.setOpen = !C.setOpen; redraw(); return; }
    var k = t.getAttribute('data-fcset'), v = t.getAttribute('data-fcval'); setCfg(k, k === 'speed' ? v : k === 'ovn' ? +v : v === 'true' || v === '1'); if (k === 'me' && v === 'true') setTimeout(function () { var i = document.querySelector('[data-fcin]'); if (i) i.focus(); }, 80);
    if (k === 'on' && v === '1') { C = null; try { tick(Y.state.data); } catch (er) { } }
    redraw();
  }, true);

  // ── the manager (the person) types in the chat: off by default (jacob wondered if it breaks the immersion) ──
  var MEREACT = {
    first: ['헐 감독님 등판 ㄷㄷㄷ', '감독님이다!!!', '실화냐 감독님 채팅 치심 ㅋㅋㅋ', '캡처했다 ㅋㅋㅋ', '감독님 사랑해요', '와 진짜 감독님?', '감독님 오늘 전술 좋아요 👍'],
    q: ['ㅇㅇ 맞아요', '그쵸 감독님', '감독님 질문 ㄷㄷ', '{p} 믿어보죠', '저는 찬성'],
    sub: ['교체 ㄱㄱ', '감독님 결단 ㄷㄷ', '{p} 빼주세요 ㅋㅋ', '교체 타이밍 지금이죠'],
    hype: ['{GZ}', '{CH}', '감독님 믿습니다!!', '가자!!!!', '감독님이 하라면 한다'],
    any: ['감독님 말씀 ㅇㅈ', 'ㅋㅋㅋㅋ 감독님', '감독님 오늘 텐션 좋으시네', '감독님 채팅 칠 시간에 작전 ㅋㅋㅋ', '2222', '감독님 화이팅', 'ㄹㅇ', '명언 나왔다'],
    troll: ['감독 사칭 아님? ㅋㅋ', '채팅 칠 시간에 전술이나 짜셈 ㅋㅋ', '감독님 경질 전에 한마디 ㅋㅋ']
  };
  function userSay(text) {
    if (!C || !text) return; var c = cfg(), now = Date.now();
    var me = C.roster.filter(function (r) { return r.staff === 'me'; })[0]; if (!me) { me = { per: 'me', nick: c.nick, staff: 'me', w: 0 }; C.roster.push(me); } me.nick = c.nick;
    C.msgs.push({ who: me, html: esc(text), at: now, t: C.snap ? C.snap.min : 0, id: C.mid = (C.mid || 0) + 1 }); C.total++; feed(); paint();
    var first = !C.meSaid; C.meSaid = (C.meSaid || 0) + 1;
    var kind = /[?？]$/.test(text) ? 'q' : /교체|바꿔|빼|넣어/.test(text) ? 'sub' : /가즈아|화이팅|파이팅|이기|가자|할 수 있/.test(text) ? 'hype' : 'any';
    var men = (C.snap && C.snap.men) || [], said = men.filter(function (p) { return p.name && text.indexOf(last(p.name)) >= 0; })[0], xp = said ? { p: last(said.name) } : {};
    var n = first ? rint(5, 8) : rint(2, 4);
    for (var i = 0; i < n; i++) { var w = someone(); if (!w) continue; var pool = w.per === 'troll' && chance(0.6) ? MEREACT.troll : first && i < 4 ? MEREACT.first : chance(0.7) ? MEREACT[kind] : MEREACT.any; C.q.push({ at: now + rint(900, 1800) + i * rint(500, 1300), who: w, tpl: rnd(pool), x: xp }); }
    if (first) { C.q.push({ at: now + 1800, who: C.roster.filter(function (r) { return r.staff === 'bj'; })[0], tpl: rnd(['와 감독님 오셨어요?? 여러분 인사 ㄱㄱ', '감독님 반갑습니다!! ㅋㅋㅋ 오늘 꼭 이겨주세요', '감독님 등판!! 채팅창 난리 났다 ㅋㅋ']), x: {}, staff: 1 }); }
    else if (chance(0.35)) staffSay('bj', 'read', { n: c.nick }, rint(2500, 4500));
    C.q.sort(function (a, b) { return a.at - b.at; }); C.hype = Math.min(1, C.hype + (first ? 0.4 : 0.1)); ensureTimer();
  }
  document.addEventListener('submit', function (e) {
    var f = e.target && e.target.closest ? e.target.closest('[data-fcform]') : null; if (!f) return; e.preventDefault();
    var i = f.querySelector('[data-fcin]'), t = i ? String(i.value || '').trim().slice(0, 80) : ''; if (!t) return; i.value = ''; userSay(t); i.focus();
  }, true);

  // ── the person's own AI: fresh lines for this match (asked once, before or at kick-off) ──
  var SITS_AI = ['kick', 'goal', 'conc', 'half', 'late', 'ftW', 'ftL', 'idle'];
  function aiApi(d) { var A = Y.mods && Y.mods.ai; return A && A.on && A.on(d) ? A : null; }
  function aiKey(date) { return 'fanchat.' + String(date || '').replace(/[^0-9a-z-]/gi, ''); }
  function aiTask(opp, home, cs) {
    return '축구 경기 생중계를 보는 팬 채팅창의 짧은 채팅 대사를 써. 오늘 우리 팀은 ' + cs + ', 상대는 ' + opp + ' (' + (home ? '홈' : '원정') + ').\n'
      + '채팅하는 사람 종류: jjin(찐팬, 무조건 응원), troll(분탕, 장난스럽게 반대로 말하고 놀림. 욕설·혐오·비하 절대 금지), rival(상대 팀 팬), tac(훈수 두는 전술가), doom(비관러), stat(숫자 좋아함), newb(축구 뉴비, 엉뚱한 질문), old(오래된 올드팬), joke(야식·회사 드립러).\n'
      + '상황: kick(경기 시작), goal(우리 골), conc(우리 실점), half(하프타임), late(막판 접전), ftW(승리 종료), ftL(패배 종료), idle(평소 잡담).\n'
      + '규칙: 한 줄은 2~25자, 실제 인터넷 생방송 채팅처럼 짧고 구어체로(ㅋㅋ, ㄷㄷ, ㅠ 같은 표현 OK). 실존 인물 이름·욕설·정치·혐오 표현 금지. {g}는 득점자, {s}는 점수, {o}는 상대 팀, {c}는 우리 팀 자리표시자로 쓸 수 있어.\n'
      + 'JSON만 답해: {"lines":{"jjin":{"kick":[..],"goal":[..],"conc":[..],"half":[..],"late":[..],"ftW":[..],"ftL":[..],"idle":[..]},"troll":{..},"rival":{..},"tac":{..},"doom":{..},"stat":{..},"newb":{..},"old":{..},"joke":{..}}} 각 칸 3~6줄.';
  }
  function aiAsk(d, m, mh) {
    var A = aiApi(d); if (!A || !d.gameDate) return; var id = aiKey(d.gameDate); C.aiId = id;
    if (A.get(d, id)) return;
    var opp = mh ? m.away : m.home; A.ask(d, id, aiTask(opp, mh, C.ctx.cs), '[오늘 경기] ' + (m.home || '') + ' vs ' + (m.away || '') + ' · ' + (m.comp || '') + '\n[우리 순위] ' + ((d.status || {}).position || '?') + '위 · 최근 ' + ((d.status || {}).form || ''), '💬 팬 채팅 대사');
  }
  // The day before (or the day of) a match, ask early so the lines are ready at kick-off.
  function aiPre(d) {
    var A = aiApi(d), nx = d && (d.next || [])[0]; if (!A || !nx || !nx.date || !d.gameDate || !cfg().on) return;
    var dd = Math.round((Date.parse(nx.date) - Date.parse(d.gameDate)) / 864e5); if (!(dd >= 0 && dd <= 1)) return;
    var id = aiKey(nx.date); if (A.get(d, id)) return;
    A.ask(d, id, aiTask(nx.opp, !!nx.home, shortName(Y.myTeamName ? Y.myTeamName(d) : d.club)), '[다음 경기] ' + nx.date + ' vs ' + nx.opp + ' · ' + (nx.comp || ''), '💬 팬 채팅 대사');
  }
  function aiLoad(d) {
    if (C.ai || !C.aiId) return; var A = aiApi(d); if (!A) return; var g = A.get(d, C.aiId); if (!g || !g.o || !g.o.lines) return;
    var out = {}, n = 0; Object.keys(g.o.lines).forEach(function (per) { if (!PER[per]) return; var P = g.o.lines[per] || {}; out[per] = {};
      SITS_AI.forEach(function (sit) { var a = (Array.isArray(P[sit]) ? P[sit] : []).map(function (t) { return String(t || '').trim(); }).filter(function (t) { return t.length >= 2 && t.length <= 60; }).slice(0, 8); if (a.length) { out[per][sit] = a; n += a.length; } }); });
    if (n >= 10) C.ai = out;
  }

  // ── look ──
  var CSS = '.fc{display:flex;flex-direction:column;padding:0;overflow:hidden;margin:0 0 12px}'
    + '.fc-hd{display:flex;align-items:center;gap:8px;padding:9px 12px;border-bottom:1px solid var(--line);background:linear-gradient(90deg,rgba(var(--acc-rgb),.14),transparent)}'
    + '.fc-live{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:900;color:#fff;background:#e5484d;border-radius:5px;padding:1px 7px;letter-spacing:.04em}.fc-live u{width:6px;height:6px;border-radius:50%;background:#fff;animation:pulse 1.2s infinite}'
    + '.fc-ttl{font-size:13.5px;font-weight:800;white-space:nowrap}.fc-vw{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap}'
    + '.fc-md{flex:1;min-width:70px;position:relative;height:18px;border-radius:9px;background:var(--soft);overflow:hidden}.fc-md i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#e5604f,#f0b23c 45%,#3fbf7f);opacity:.55;transition:width .8s}.fc-md em{position:relative;display:block;text-align:center;font-style:normal;font-size:11px;font-weight:800;line-height:18px}'
    + '.fc-gear{border:0;background:none;color:var(--muted);font-size:15px;padding:0 2px}.fc-gear:hover{color:var(--ink)}'
    + '.fc-tabs{display:flex;gap:2px;padding:6px 10px 0;border-bottom:1px solid var(--hair)}.fc-tabs button{border:0;background:none;color:var(--muted);font-size:12.5px;font-weight:700;padding:5px 10px 6px;border-bottom:2px solid transparent}.fc-tabs button.on{color:var(--ink);border-color:var(--acc)}.fc-tabs small{font-size:10.5px;background:rgba(var(--acc-rgb),.25);border-radius:8px;padding:0 5px;margin-left:2px}'
    + '.fc-body{height:420px;overflow:hidden;position:relative}.fc-rows{display:flex;flex-direction:column;gap:3px;will-change:transform}.fc-m.fcnew{animation:fcFade .3s ease-out}@keyframes fcFade{from{opacity:0}to{opacity:1}}.fc-list{height:100%;display:flex;flex-direction:column-reverse;padding:8px 12px;overflow-y:auto;scrollbar-width:thin;-webkit-mask-image:linear-gradient(to bottom,transparent,#000 40px)}'
    + '.fc-m{font-size:13px;line-height:1.45;word-break:break-word;animation:fcIn .25s ease-out}.fc-m.fcs{animation:none}.fc-m .fc-n{color:var(--nc);font-weight:800;margin-right:2px;cursor:default}.fc-m.muted .fc-t{text-decoration:line-through;opacity:.45}'
    + '.fc-bd{font-style:normal;font-size:10.5px;margin-right:3px}.fc-bd.rv{background:rgba(96,165,250,.18);color:#93c5fd;border-radius:4px;padding:0 4px;font-weight:800}'
    + '.fc-m.sys{font-size:12px;font-weight:700;color:var(--muted);background:var(--soft);border-radius:7px;padding:3px 8px}.fc-m.sys.goal{color:#fff;background:linear-gradient(90deg,rgba(var(--acc-rgb),.85),rgba(var(--acc-rgb),.35));font-size:13px}.fc-m.sys.conc{background:rgba(229,96,79,.18);color:#ffb4a8}'
    + '.fc-m.don{border:1px solid rgba(240,178,60,.45);background:linear-gradient(90deg,rgba(240,178,60,.16),rgba(240,178,60,.04));border-radius:8px;padding:5px 9px}.fc-m.don.big{border-color:#c084fc;background:linear-gradient(90deg,rgba(192,132,252,.25),rgba(240,178,60,.12));box-shadow:0 0 12px rgba(192,132,252,.25)}.fc-dh em{font-style:normal;font-weight:900;color:#fbbf24}.fc-m.don .fc-t{display:block;font-weight:600}'
    + '.fc-m.subm{font-size:12px;color:var(--muted)}'
    + '.fc-ch{display:inline-flex;gap:2px;vertical-align:-2px}.fc-ch i{font-style:normal;display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 2px;border-radius:5px;font-weight:900;font-size:12.5px;border:2px solid currentColor;background:rgba(255,255,255,.06)}.fc-ch.gz{color:#ff5a6a}.fc-ch.cl{color:var(--acc)}.fc-ch.op{color:#60a5fa}'
    + '.fc-ft{display:flex;gap:12px;align-items:center;padding:6px 12px;border-top:1px solid var(--hair);font-size:11.5px;color:var(--muted)}.fc-ft b{color:var(--ink)}.fc-ai{margin-left:auto;color:var(--acc)}'
    + '.fc-don,.fc-hl{height:100%;overflow-y:auto;padding:10px 12px;display:grid;align-content:start;gap:6px}.fc-dsum{display:flex;align-items:baseline;gap:8px;padding:8px 10px;border-radius:9px;background:rgba(240,178,60,.12)}.fc-dsum b{font-size:20px;color:#fbbf24}.fc-dsum small{color:var(--muted)}'
    + '.fc-drank{display:flex;flex-wrap:wrap;gap:6px}.fc-drank span{font-size:12px;background:var(--soft);border-radius:7px;padding:2px 8px}.fc-drank b{color:#fbbf24}'
    + '.fc-dl{display:grid;grid-template-columns:30px auto auto 1fr;gap:6px;align-items:baseline;font-size:12.5px}.fc-dl em,.fc-hi em{font-style:normal;color:var(--faint);font-variant-numeric:tabular-nums}.fc-dl u{text-decoration:none;color:#fbbf24;font-weight:800}.fc-dl span{color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.fc-hi{display:grid;grid-template-columns:30px 22px 1fr;gap:6px;padding:7px 8px;border-radius:9px;background:var(--soft)}.fc-hi b{display:block;font-size:13px}.fc-hi span{display:block;font-size:12px;color:var(--muted)}'
    + '.fc-empty{color:var(--muted);font-size:12.5px;text-align:center;margin:30px 10px}'
    + '.fc-set{display:grid;grid-template-columns:auto 1fr;gap:6px 10px;align-items:center;padding:10px 12px;border-top:1px solid var(--hair);background:var(--soft);font-size:12px}.fc-set label{color:var(--muted);font-weight:700}.fc-seg{display:flex;gap:4px}.fc-seg button{flex:1;border:1px solid var(--line);background:var(--panel);border-radius:7px;padding:3px 6px;font-size:12px}.fc-seg button.on{background:rgba(var(--acc-rgb),.22);border-color:var(--acc);font-weight:800}.fc-offb{grid-column:1/-1}'
    + '.fc.off .fc-hd{border:0}.fc-onb{margin-left:auto}'
    + '.fc-body{position:relative}.fc-al{position:absolute;z-index:2;top:8px;left:10px;right:10px;display:flex;gap:10px;align-items:center;padding:9px 12px;border-radius:11px;background:linear-gradient(135deg,#2a1f08,#1b1406);border:1px solid rgba(251,191,36,.6);box-shadow:0 8px 24px rgba(0,0,0,.45),0 0 18px rgba(251,191,36,.18);animation:fcAl 7s ease both}.fc-al>i{font-style:normal;font-size:26px}.fc-al b{display:block;font-size:13px;color:#fde68a}.fc-al em{display:block;font-style:normal;font-weight:900;font-size:16px;color:#fbbf24}.fc-al span{display:block;font-size:12.5px;color:#f3f4f6}'
    + '.fc-al.big{border-color:#c084fc;background:linear-gradient(135deg,#2b1640,#1a1206);box-shadow:0 8px 24px rgba(0,0,0,.45),0 0 24px rgba(192,132,252,.35)}.fc-al.sub{border-color:rgba(96,165,250,.6);background:linear-gradient(135deg,#0f1d33,#0b1220)}.fc-al.sub em{color:#93c5fd}.fc-al.sub b{color:#dbeafe}'
    + '@keyframes fcAl{0%{opacity:0;transform:translateX(40px)}6%{opacity:1;transform:none}90%{opacity:1;transform:none}100%{opacity:0;transform:translateX(40px)}}'
    + '.fc-bd.bj,.fc-bd.mgr{display:inline-block;font-size:10px;font-weight:900;border-radius:4px;padding:0 5px;margin-right:4px;line-height:16px;vertical-align:1px}.fc-bd.bj{background:#e5484d;color:#fff}.fc-bd.mgr{background:#2f9e6e;color:#fff}.fc-n.st-bj{color:#ff8a8f!important}.fc-n.st-mgr{color:#5fd4a0!important}'
    + '.fc-bd.me{display:inline-block;font-size:10px;font-weight:900;border-radius:4px;padding:0 5px;margin-right:4px;line-height:16px;vertical-align:1px;background:linear-gradient(90deg,#f2ad3d,#ffd479);color:#1a1407}.fc-n.st-me{color:#ffd479!important}'
    + '.fc-in{display:flex;align-items:center;gap:6px;padding:7px 10px;border-top:1px solid var(--hair);background:var(--soft)}.fc-in input{flex:1;min-width:0;border:1px solid var(--line);background:var(--panel);color:var(--ink);border-radius:8px;padding:6px 10px;font:inherit;font-size:13px}.fc-in input:focus{outline:none;border-color:var(--acc)}.fc-in button{border:0;border-radius:8px;padding:6px 12px;font-weight:800;font-size:12.5px;background:var(--acc);color:var(--on-acc)}.fc-in .fc-bd.me{flex:none}'
    + '.fc-tier{font-style:normal;font-size:12px;margin-right:2px}.fc-n.t-king{text-shadow:0 0 8px rgba(251,191,36,.7)}.fc-n.t-hot{text-shadow:0 0 6px rgba(192,132,252,.6)}'
    + '.fc-lv{display:inline-block;font-style:normal;font-size:9.5px;font-weight:900;min-width:17px;text-align:center;line-height:14px;border-radius:7px;padding:0 4px;margin-right:4px;vertical-align:1px;color:#0b101a;background:#9aa8bc}.fc-lv.l2{background:#4ade80}.fc-lv.l3{background:#60a5fa}.fc-lv.l4{background:linear-gradient(90deg,#c084fc,#fbbf24)}'
    + '.fc-club{padding:0 0 4px;border-bottom:1px solid var(--hair);margin-bottom:4px}.fc-club h5{margin:0 0 6px;font-size:12px;color:var(--muted)}.fc-cl{display:grid;grid-template-columns:18px 1fr auto;gap:6px;align-items:center;font-size:12.5px;padding:3px 0}.fc-cl i{font-style:normal;color:var(--faint);font-weight:800}.fc-cl small{color:var(--faint)}.fc-cl u{text-decoration:none;color:#fbbf24;font-weight:800}'
    + '@keyframes fcIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}'
    + 'html[data-theme="light"] .fc-m.sys.conc{color:#a81600}html[data-theme="light"] .fc-bd.rv{color:#1d4ed8}html[data-theme="light"] .fc-m .fc-n{filter:brightness(.62) saturate(1.3)}';
  (function () { if (document.getElementById('fc-css')) return; var st = document.createElement('style'); st.id = 'fc-css'; st.textContent = CSS; document.head.appendChild(st); })();

  // ══ 🛍 꾸미기 상점 (jacob 2026-12-02): the fans' made-up donations become points that dress up the 경기 중 screen,
  // and only that screen (every rule is scoped to .mtc-live.full, so the rest of Yagobi and the overlay stay as they are).
  // Kept per career in the fan club store: FC.shop = { earned, spent, own: { id: 1 }, eq: { cat: id }, snd }.
  // Nothing here is real money; the prices are only to make saving up feel like something.
  var SHOP = [
    { cat: 'chat', name: '💬 채팅창 테마', items: [['base', '기본', 0], ['glass', '다크 글래스', 30000], ['neon', '네온 사인', 60000], ['crt', '레트로 CRT', 60000], ['gold', '골드 VIP', 150000]] },
    { cat: 'title', name: '🎖 감독 칭호', note: '채팅 위에 붙고, 팬들이 이 칭호로 불러요', items: [['base', '감독', 0, '🧢'], ['tactic', '전술 장인', 40000, '🧠'], ['escape', '강등 탈출 장인', 40000, '🧯'], ['youth', '유스 아버지', 40000, '🌱'], ['promo', '승격 청부사', 60000, '🚀'], ['wall', '짠물 수비 장인', 60000, '🧱'], ['roman', '낭만 축구', 80000, '🎻'], ['prof', '교수님', 120000, '🎓']] },
    { cat: 'goal', name: '⚽ GOAL 연출', items: [['base', '기본', 0], ['fire', '불꽃', 50000], ['neon', '사이버 네온', 70000], ['gold', '황금 트로피', 100000], ['pixel', '8비트', 70000]] },
    { cat: 'emote', name: '😆 응원 이모티콘', note: '산 팩은 팬들이 채팅에서 써요', multi: true, items: [['cheer', '응원 팩', 30000, ['🔥 가즈아', '📣 함성', '🧣 머플러']], ['boss', '감독 팩', 40000, ['🧠 수읽기', '🎯 교체 적중', '🧯 강등 탈출']], ['meme', '밈 팩', 50000, ['🍿 팝콘각', '🛌 침대축구', '🚌 버스 주차']]] },
    { cat: 'sb', name: '📺 스코어보드 프레임', items: [['base', '기본', 0], ['gold', '골드 프레임', 60000], ['neon', '네온 테두리', 60000], ['carbon', '카본', 50000], ['holo', '홀로그램', 120000]] },
    { cat: 'pitch', name: '🏟 2D 피치', items: [['base', '기본', 0], ['check', '체크 잔디', 40000], ['night', '야간 조명', 70000], ['chalk', '레트로 칠판', 90000]] },
    { cat: 'rt', name: '⭐ 평점 배지 색', items: [['base', '기본', 0], ['neon', '네온', 40000], ['pastel', '파스텔', 40000], ['mono', '블랙 & 골드', 60000], ['heat', '열화상', 60000]] },
    { cat: 'crown', name: '👑 MVP 왕관', note: '지금 평점 1등 선수에게 왕관과 빛', toggle: true, items: [['on', 'MVP 왕관', 80000]] },
    { cat: 'flow', name: '📈 경기 흐름 그래프', items: [['base', '기본', 0], ['neon', '네온 라인', 40000], ['sunset', '선셋', 40000], ['ice', '아이스', 40000], ['mono', '모노', 30000]] },
    { cat: 'alert', name: '🎁 후원 알림 효과', note: '소리는 아래에서 끌 수 있어요', items: [['base', '기본 (소리 없음)', 0], ['pop', '폭죽 팡', 40000], ['super', '슈퍼챗 골드', 80000], ['retro', '8비트 띠링', 50000]] }
  ];
  var SETS = [['neon', '🌃 네온 세트', { chat: 'neon', goal: 'neon', sb: 'neon', pitch: 'night', rt: 'neon', flow: 'neon', alert: 'super' }], ['retro', '📼 레트로 세트', { chat: 'crt', goal: 'pixel', sb: 'carbon', pitch: 'chalk', rt: 'mono', flow: 'mono', alert: 'retro' }]];
  var SH_OPEN = false, SH_PRE = null;   // the drawer, and what is being tried on (not bought)
  function shop() {
    if (!FC) return null; var s = FC.shop;
    if (!s) { var sum = 0; Object.keys(FC.fans || {}).forEach(function (n) { sum += FC.fans[n].don || 0; }); s = FC.shop = { earned: sum + 50000, spent: 0, own: {}, eq: {}, snd: true, gift: 50000 }; fcSave(true); }
    return s;
  }
  function shWallet() { var s = shop(); return s ? Math.max(0, s.earned - s.spent) : 0; }
  function shCat(c) { return SHOP.filter(function (x) { return x.cat === c; })[0]; }
  function shItem(c, id) { var g = shCat(c); return g && g.items.filter(function (i) { return i[0] === id; })[0]; }
  function shOwn(c, id) { var s = shop(); return !!(s && (id === 'base' || s.own[c + '.' + id])); }
  function shEq(c) { var s = shop(); if (SH_PRE && SH_PRE[c] != null) return SH_PRE[c]; return s && s.eq[c] || (shCat(c).toggle || shCat(c).multi ? '' : 'base'); }
  function shTitle() { var t = shEq('title'); if (!t || t === 'base') return null; var it = shItem('title', t); return it ? { icon: it[3], name: it[1] } : null; }
  function shEmotes() { var s = shop(); if (!s) return []; var out = []; shCat('emote').items.forEach(function (it) { if (s.own['emote.' + it[0]]) out = out.concat(it[3]); }); return out; }
  function shEmoHtml(e) { var p = String(e).split(' '); return '<i class="fc-emo"><u>' + p[0] + '</u>' + esc((C && C.ctx ? C.ctx.cs : '') + ' ' + (p.slice(1).join(' '))) + '</i>'; }
  // the skins are classes on <body>; the rules only match inside the 경기 중 screen
  function shApply() {
    var b = document.body; if (!b || !FC) return;
    var keep = (b.className || '').split(/\s+/).filter(function (k) { return k && k.indexOf('ysk-') !== 0; });
    ['chat', 'goal', 'sb', 'pitch', 'rt', 'flow', 'alert'].forEach(function (c) { var v = shEq(c); if (v && v !== 'base') keep.push('ysk-' + c + '-' + v); });
    if (shEq('crown') === 'on') keep.push('ysk-crown');
    b.className = keep.join(' '); shCrown();
  }
  // 👑 the top live rating among our men (the list is redrawn by the app, so the mark is put back after each redraw)
  var CROWN_OBS = null;
  function shCrown() {
    var on = document.body.classList.contains('ysk-crown');
    var rows = document.querySelectorAll('.mtc-live.full .mtc-c-men .mtc-man'), best = null, bv = -1;
    [].forEach.call(rows, function (r) { var t = r.querySelector('.rt'), v = t ? parseFloat(t.textContent) : NaN; if (!isNaN(v) && v > bv && !r.classList.contains('off')) { bv = v; best = r; } });
    [].forEach.call(rows, function (r) { var want = on && r === best; if (r.classList.contains('ysk-mvp') !== want) r.classList.toggle('ysk-mvp', want); });
    if (on && !CROWN_OBS && window.MutationObserver) { var q = 0; CROWN_OBS = new MutationObserver(function () { if (q) return; q = 1; Promise.resolve().then(function () { q = 0; shCrown(); }); }); CROWN_OBS.observe(document.body, { childList: true, subtree: true, characterData: true }); }
    if (!on && CROWN_OBS) { CROWN_OBS.disconnect(); CROWN_OBS = null; }
  }
  // 🔊 the alert sounds are made on the spot (no sound files)
  var ACX = null;
  function shSound(kind) {
    var s = shop(); if (!s || !s.snd || !kind || kind === 'base') return;
    try {
      ACX = ACX || new (window.AudioContext || window.webkitAudioContext)(); if (ACX.state === 'suspended') ACX.resume();
      var t0 = ACX.currentTime + 0.02, out = ACX.createGain(); out.gain.value = 0.13; out.connect(ACX.destination);
      var tone = function (f, at, dur, type, f2) { var o = ACX.createOscillator(), g = ACX.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, at); if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + dur); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(1, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); o.connect(g); g.connect(out); o.start(at); o.stop(at + dur + 0.05); };
      if (kind === 'pop') { var n = ACX.createBufferSource(), buf = ACX.createBuffer(1, ACX.sampleRate * 0.15, ACX.sampleRate), dt = buf.getChannelData(0); for (var i = 0; i < dt.length; i++) dt[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / dt.length, 3); n.buffer = buf; n.connect(out); n.start(t0); tone(500, t0 + 0.05, 0.25, 'triangle', 1400); tone(1200, t0 + 0.18, 0.2, 'sine', 1800); }
      else if (kind === 'super') { tone(1318, t0, 0.35); tone(1760, t0 + 0.12, 0.45); tone(2637, t0 + 0.24, 0.6); }
      else if (kind === 'retro') { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, t0 + i * 0.075, 0.12, 'square'); }); }
    } catch (e) { }
  }
  function shBuy(c, id) {
    var s = shop(), it = shItem(c, id); if (!s || !it || shOwn(c, id)) return false; if (shWallet() < it[2]) return false;
    s.spent += it[2]; s.own[c + '.' + id] = 1; if (!shCat(c).multi) s.eq[c] = id; fcSave(true); return true;
  }
  function shSetPrice(st) { var p = 0; Object.keys(st[2]).forEach(function (c) { if (!shOwn(c, st[2][c])) p += shItem(c, st[2][c])[2]; }); return Math.round(p * 0.8 / 1000) * 1000; }
  // small samples on each card
  function shSample(c, id, it) {
    if (c === 'title') return '<span class="sh-ttl">' + it[3] + '</span>';
    if (c === 'emote') return '<span class="sh-emos">' + it[3].map(shEmoHtml).join('') + '</span>';
    if (c === 'crown') return '<span class="sh-crs"><b>9.1</b></span>';
    if (c === 'rt') return '<span class="sh-rts ysk-rt-' + id + '"><b class="hi">8.2</b><b class="mid">7.1</b><b class="lo">6.5</b><b class="bad">5.8</b></span>';
    if (c === 'flow') return '<span class="sh-flow ysk-flow-' + id + '"><svg viewBox="0 0 100 36" preserveAspectRatio="none"><path class="ln us" d="M0 26 C 15 22, 22 6, 35 12 S 55 30, 68 14 S 88 4, 100 10"/><path class="ln them" d="M0 30 C 20 32, 40 26, 60 31 S 85 28, 100 30"/></svg></span>';
    if (c === 'pitch') return '<span class="sh-pitch ysk-pitch-' + id + '"><i></i><i></i><i></i><i></i><u></u></span>';
    if (c === 'goal') return '<span class="sh-goal ysk-goal-' + id + '"><b>GOAL</b></span>';
    if (c === 'sb') return '<span class="sh-sb ysk-sb-' + id + '"><b>2</b><i>:</i><b>1</b></span>';
    if (c === 'alert') return '<span class="sh-al ysk-alert-' + id + '"><i>🎁</i><b>10,000원</b></span>';
    return '<span class="sh-chat ysk-chat-' + id + '"><i></i><i></i><i></i></span>';
  }
  function shopHtml() {
    var s = shop(); if (!s) return '';
    var w = shWallet();
    var sets = SETS.map(function (st) { var p = shSetPrice(st), all = Object.keys(st[2]).every(function (c) { return shEq(c) === st[2][c]; });
      return '<button type="button" class="sh-set' + (all ? ' on' : '') + '" data-shset="' + st[0] + '"><b>' + st[1] + '</b><small>' + (all ? '장착 중' : p ? won(p) + ' · 20% 할인' : '모두 가짐 · 한 번에 장착') + '</small></button>'; }).join('');
    var body = SHOP.map(function (g) {
      return '<section class="sh-g"><h5>' + g.name + (g.note ? '<small>' + g.note + '</small>' : '') + '</h5><div class="sh-items">' + g.items.map(function (it) {
        var id = it[0], own = shOwn(g.cat, id), eq = g.multi ? own : shEq(g.cat) === id, real = g.multi ? own : (s.eq[g.cat] || (g.toggle ? '' : 'base')) === id;
        var st = g.multi ? (own ? '<em class="ok">가짐</em>' : '<em>' + won(it[2]) + '</em>') : real ? '<em class="ok">장착 중</em>' : own ? '<em>장착</em>' : '<em class="' + (w < it[2] ? 'no' : '') + '">' + won(it[2]) + '</em>';
        return '<button type="button" class="sh-it' + (eq ? ' on' : '') + (own ? ' own' : '') + '" data-shit="' + g.cat + '.' + id + '">' + shSample(g.cat, id, it) + '<b>' + esc(it[1]) + '</b>' + st + '</button>';
      }).join('') + '</div></section>';
    }).join('');
    var pre = SH_PRE && Object.keys(SH_PRE).length ? (function () { var c = Object.keys(SH_PRE)[0], id = SH_PRE[c], it = shItem(c, id); if (!it || shOwn(c, id)) return ''; var ok = w >= it[2];
      return '<div class="sh-buy"><span>👀 미리 보는 중: <b>' + esc(shCat(c).name.replace(/^\S+\s/, '')) + ' · ' + esc(it[1]) + '</b></span><button type="button" class="primary" data-shbuy="' + c + '.' + id + '"' + (ok ? '' : ' disabled') + '>' + (ok ? won(it[2]) + ' 사기' : '후원금이 ' + won(it[2] - w) + ' 모자라요') + '</button><button type="button" class="ghost" data-shundo="1">되돌리기</button></div>'; })() : '';
    return '<div class="sh-hd"><b>🛍 꾸미기 상점</b><span class="sh-w" title="팬들이 보낸 가상 후원금이에요. 실제 돈이 아니에요.">🎁 ' + won(w) + '</span><button type="button" class="sh-x" data-shside="1" title="상점을 반대쪽으로 옮기기 (가려진 곳 미리 보기)">⇄</button><button type="button" class="sh-x" data-shclose="1" aria-label="닫기">✕</button></div>'
      + '<p class="sh-sub">팬들이 보낸 가상 후원금으로 이 경기 화면을 꾸며요. 눌러서 바로 미리 보고, 마음에 들면 사요.' + (s.gift ? ' 처음 열어서 <b>' + won(s.gift) + '</b>을 받았어요.' : '') + '</p>'
      + pre + '<div class="sh-sets">' + sets + '</div><div class="sh-body">' + body + '</div>'
      + '<div class="sh-ft"><label><input type="checkbox" data-shsnd="1"' + (s.snd ? ' checked' : '') + '> 후원 알림 소리</label><span>누적 후원 ' + won(s.earned) + ' · 쓴 돈 ' + won(s.spent) + '</span></div>';
  }
  function shDraw() {
    var el = document.getElementById('ysk-shop');
    if (!SH_OPEN) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'ysk-shop'; document.body.appendChild(el); } el.classList.toggle('left', !!shDraw.left);
    var sc = el.querySelector('.sh-body'), top = sc ? sc.scrollTop : 0;
    el.innerHTML = shopHtml(); var sc2 = el.querySelector('.sh-body'); if (sc2) sc2.scrollTop = top;
    if (FC && FC.shop && FC.shop.gift) { FC.shop.gift = 0; fcSave(true); }
  }
  function shOpen(on) { SH_OPEN = on; if (!on) SH_PRE = null; shApply(); shDraw(); }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-fcshop],[data-shit],[data-shbuy],[data-shundo],[data-shclose],[data-shset],[data-shside]') : null; if (!t) return;
    e.preventDefault(); var s = shop(); if (!s) return;
    if (t.hasAttribute('data-fcshop')) { shOpen(!SH_OPEN); return; }
    if (t.hasAttribute('data-shclose')) { shOpen(false); return; }
    if (t.hasAttribute('data-shside')) { shDraw.left = !shDraw.left; shDraw(); return; }
    if (t.hasAttribute('data-shundo')) { SH_PRE = null; shApply(); shDraw(); return; }
    if (t.hasAttribute('data-shset')) {
      var st = SETS.filter(function (x) { return x[0] === t.getAttribute('data-shset'); })[0], p = shSetPrice(st); if (!st) return;
      if (p > shWallet()) { SH_PRE = {}; Object.keys(st[2]).forEach(function (c) { SH_PRE[c] = st[2][c]; }); shApply(); shDraw(); var b0 = document.querySelector('#ysk-shop .sh-sets'); if (b0) b0.insertAdjacentHTML('afterend', '<p class="sh-warn">세트를 미리 보는 중이에요. 후원금이 ' + won(p - shWallet()) + ' 모자라요.</p>'); return; }
      s.spent += p; Object.keys(st[2]).forEach(function (c) { s.own[c + '.' + st[2][c]] = 1; s.eq[c] = st[2][c]; }); fcSave(true); SH_PRE = null; shApply(); shDraw(); shSound(s.eq.alert); return;
    }
    var k = (t.getAttribute('data-shit') || t.getAttribute('data-shbuy') || '').split('.'), c = k[0], id = k[1], g = shCat(c); if (!g) return;
    if (t.hasAttribute('data-shbuy')) { if (shBuy(c, id)) { SH_PRE = null; if (c === 'alert') shSound(id); } shApply(); shDraw(); return; }
    if (g.multi) { if (!shOwn(c, id) && shBuy(c, id)) { } shDraw(); return; }
    if (shOwn(c, id)) { s.eq[c] = g.toggle && s.eq[c] === id ? '' : id; fcSave(true); SH_PRE = null; if (c === 'alert') shSound(id); }
    else { SH_PRE = {}; SH_PRE[c] = id; if (c === 'alert') { var o = s.snd; shSound(id); } }
    shApply(); shDraw();
  });
  document.addEventListener('change', function (e) { var t = e.target; if (!t || !t.hasAttribute || !t.hasAttribute('data-shsnd')) return; var s = shop(); if (s) { s.snd = !!t.checked; fcSave(true); if (s.snd) shSound(s.eq.alert || 'super'); } });
  document.addEventListener('keydown', function (e) { if (SH_OPEN && e.key === 'Escape') shOpen(false); });
  var SH_TL = ['{T}님 오늘도 믿습니다', '역시 {T} ㅋㅋ', '{T} 별명 찰떡이네 ㅋㅋㅋ', '{T} 감독님 교체 타이밍 미쳤다', '오늘 {T} 모드 들어갔다', '{T}님 사랑해요'];

  var SH_CSS = ''
    // the drawer
    + '#ysk-shop{position:fixed;top:0;right:0;bottom:0;width:min(460px,100vw);z-index:9000;display:flex;flex-direction:column;background:var(--panel,#121826);color:var(--ink,#e8edf5);border-left:1px solid var(--line,#2a3346);box-shadow:-18px 0 48px rgba(0,0,0,.45);animation:shIn .22s ease-out}'
    + '#ysk-shop.left{right:auto;left:0;border-left:0;border-right:1px solid var(--line,#2a3346);box-shadow:18px 0 48px rgba(0,0,0,.45)}@keyframes shIn{from{transform:translateX(30px);opacity:0}to{transform:none;opacity:1}}'
    + '.sh-hd{display:flex;align-items:center;gap:10px;padding:14px 16px 8px}.sh-hd>b{font-size:17px;font-weight:900}.sh-w{margin-left:auto;font-weight:900;font-size:14px;padding:4px 10px;border-radius:999px;background:linear-gradient(90deg,#2a1f08,#3a2a0a);color:#fde68a;border:1px solid rgba(251,191,36,.5)}'
    + '.sh-x{border:0;background:transparent;color:var(--muted,#8a94a8);font-size:16px;cursor:pointer;padding:4px 6px}.sh-sub{margin:0 16px 8px;font-size:12px;color:var(--muted,#8a94a8);line-height:1.45}.sh-sub b{color:#fde68a}'
    + '.sh-sets{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 16px 10px}.sh-set{display:grid;gap:2px;text-align:left;padding:9px 12px;border-radius:11px;border:1px solid var(--line,#2a3346);background:var(--soft,#1a2233);color:inherit;cursor:pointer}.sh-set b{font-size:13.5px}.sh-set small{font-size:11px;color:var(--muted,#8a94a8)}.sh-set.on{border-color:#fbbf24;box-shadow:0 0 0 1px #fbbf24 inset}'
    + '.sh-set[data-shset=neon]{background:linear-gradient(135deg,#1a0f2e,#0b1d2e)}.sh-set[data-shset=retro]{background:linear-gradient(135deg,#1c1a12,#0f1a12)}'
    + '.sh-buy{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 16px 10px;padding:9px 12px;border-radius:11px;background:rgba(96,165,250,.1);border:1px solid rgba(96,165,250,.35);font-size:12.5px}.sh-buy span{flex:1 1 100%}.sh-buy button{font-size:12.5px;padding:5px 12px;border-radius:8px;cursor:pointer}.sh-buy button[disabled]{opacity:.6;cursor:default}'
    + '.sh-warn{margin:-4px 16px 10px;font-size:12px;color:#fca5a5}'
    + '.sh-body{flex:1;overflow-y:auto;padding:0 16px 10px;scrollbar-width:thin}.sh-g{margin:0 0 12px}.sh-g h5{display:flex;align-items:baseline;gap:8px;margin:6px 0 7px;font-size:13px}.sh-g h5 small{font-size:11px;font-weight:500;color:var(--muted,#8a94a8)}'
    + '.sh-items{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}'
    + '.sh-it{display:grid;justify-items:center;gap:4px;padding:8px 6px 7px;border-radius:10px;border:1px solid var(--line,#2a3346);background:var(--soft,#1a2233);color:inherit;cursor:pointer;min-width:0;font:inherit}.sh-it:hover{border-color:#60a5fa}.sh-it.on{border-color:#fbbf24;box-shadow:0 0 0 1px #fbbf24 inset}'
    + '.sh-it>b{font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.sh-it em{font-style:normal;font-size:11px;font-weight:800;color:#fde68a}.sh-it em.ok{color:#4ade80}.sh-it em.no{color:var(--muted,#8a94a8)}.sh-it.own em:not(.ok){color:#93c5fd}'
    + '.sh-ft{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 16px;border-top:1px solid var(--hair,#222a3a);font-size:12px;color:var(--muted,#8a94a8)}.sh-ft label{display:flex;align-items:center;gap:6px;color:var(--ink,#e8edf5);cursor:pointer}'
    // samples
    + '.sh-it>span{display:flex;align-items:center;justify-content:center;width:100%;height:38px;border-radius:7px;overflow:hidden}'
    + '.sh-chat{flex-direction:column;align-items:stretch!important;gap:3px;padding:5px 7px;background:#0f1522;border:1px solid #2a3346}.sh-chat i{display:block;height:4px;border-radius:2px;background:#3a4660}.sh-chat i:nth-child(2){width:70%}.sh-chat i:nth-child(3){width:85%}'
    + '.sh-chat.ysk-chat-glass{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.22);backdrop-filter:blur(4px)}.sh-chat.ysk-chat-neon{background:#0d0a1c;border-color:#ff3dbd;box-shadow:0 0 8px #ff3dbd,inset 0 0 8px rgba(0,229,255,.4)}.sh-chat.ysk-chat-neon i{background:#00e5ff}'
    + '.sh-chat.ysk-chat-crt{background:#041208 repeating-linear-gradient(0deg,rgba(0,0,0,.35) 0 1px,transparent 1px 3px);border-color:#1f7a3a}.sh-chat.ysk-chat-crt i{background:#39ff7a}.sh-chat.ysk-chat-gold{background:linear-gradient(135deg,#2a1f08,#120d04);border-color:#fbbf24;box-shadow:inset 0 0 10px rgba(251,191,36,.35)}.sh-chat.ysk-chat-gold i{background:#fbbf24}'
    + '.sh-ttl{font-size:22px;padding:0 4px;background:rgba(251,191,36,.12);color:#fde68a}.sh-emos{flex-direction:column;gap:1px;font-size:10px}.sh-emos .fc-emo{font-size:9.5px;padding:0 4px;margin:0}'
    + '.sh-crs b{position:relative;padding:2px 9px;border-radius:7px;background:#1d9152;color:#fff;font-weight:900;font-size:13px;box-shadow:0 0 0 2px #fbbf24,0 0 12px rgba(251,191,36,.7)}.sh-crs b::after{content:"👑";position:absolute;top:-12px;left:50%;transform:translateX(-50%) rotate(-8deg);font-size:12px}'
    + '.sh-rts{gap:3px}.sh-rts b{font-size:10.5px;font-weight:900;padding:2px 4px;border-radius:5px;color:#fff}.sh-rts b.hi{background:#1d9152}.sh-rts b.mid{background:#5c8f2e}.sh-rts b.lo{background:#b7791f}.sh-rts b.bad{background:#c0392b}'
    + '.sh-flow{background:#0f1522}.sh-flow svg{width:100%;height:100%}.sh-flow .ln{fill:none;stroke-width:2.2;vector-effect:non-scaling-stroke}.sh-flow .ln.us{stroke:var(--acc,#e5484d)}.sh-flow .ln.them{stroke:#94a3b8}'
    + '.sh-pitch{position:relative;display:grid!important;grid-template-columns:repeat(4,1fr);background:#2f7a3e}.sh-pitch i:nth-child(odd){background:#2b7139}.sh-pitch u{position:absolute;inset:4px;border:1.5px solid rgba(255,255,255,.75);border-radius:2px}.sh-pitch u::after{content:"";position:absolute;left:50%;top:0;bottom:0;border-left:1.5px solid rgba(255,255,255,.75)}'
    + '.sh-goal b{font-size:17px;font-weight:900;font-style:italic;letter-spacing:.05em}.sh-goal{background:linear-gradient(105deg,#c0262d,#5a0f13);color:#fff}'
    + '.sh-sb{gap:4px;background:#141b2b;border:1px solid #2a3346;font-weight:900;font-size:16px;color:#fff}.sh-sb i{font-style:normal;opacity:.6}'
    + '.sh-al{gap:5px;background:linear-gradient(135deg,#2a1f08,#1b1406);border:1px solid rgba(251,191,36,.6);font-size:11.5px;color:#fde68a}.sh-al i{font-style:normal}'
    // chat emotes and the manager title
    + '.fc-emo{display:inline-flex;align-items:center;gap:3px;font-style:normal;font-size:11.5px;font-weight:800;padding:1px 7px 1px 4px;margin-left:4px;border-radius:999px;background:linear-gradient(90deg,rgba(251,191,36,.2),rgba(229,72,77,.2));border:1px solid rgba(251,191,36,.45);color:#fde68a;vertical-align:1px;white-space:nowrap}.fc-emo u{text-decoration:none;font-size:13px}'
    + '.fc-ttl2{display:inline-flex;align-items:center;gap:3px;font-size:11px;font-weight:900;padding:1px 8px;border-radius:999px;background:rgba(251,191,36,.14);color:#fde68a;border:1px solid rgba(251,191,36,.4);white-space:nowrap}'
    + '.fc-shopb{margin-left:auto;display:inline-flex;align-items:center;gap:5px;border:1px solid rgba(251,191,36,.45);background:rgba(251,191,36,.1);color:#fde68a;border-radius:999px;padding:2px 10px;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer;white-space:nowrap}.fc-shopb:hover{background:rgba(251,191,36,.2)}'
    // ── skins, only on the 경기 중 screen (L = .mtc-live.full) ──
    + (function () { var L = '.mtc-live.full', r = '';
      // chat window
      r += 'body.ysk-chat-glass ' + L + ' .card.fc{background:rgba(255,255,255,.045);border-color:rgba(255,255,255,.18);backdrop-filter:blur(8px);box-shadow:0 10px 30px rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.08)}';
      r += 'body.ysk-chat-neon ' + L + ' .card.fc{background:linear-gradient(180deg,#0d0a1c,#0a0f1c);border:1px solid #ff3dbd;box-shadow:0 0 14px rgba(255,61,189,.55),0 0 34px rgba(0,229,255,.18),inset 0 0 18px rgba(0,229,255,.08)}body.ysk-chat-neon ' + L + ' .card.fc .fc-ttl{color:#ff7ad9;text-shadow:0 0 8px #ff3dbd}body.ysk-chat-neon ' + L + ' .card.fc .fc-tabs button.on{color:#00e5ff;box-shadow:inset 0 -2px 0 #00e5ff}';
      r += 'body.ysk-chat-crt ' + L + ' .card.fc{background:#041208;border-color:#1f7a3a;box-shadow:inset 0 0 40px rgba(57,255,122,.08)}body.ysk-chat-crt ' + L + ' .card.fc .fc-body{background:repeating-linear-gradient(0deg,rgba(0,0,0,.28) 0 1px,transparent 1px 3px)}body.ysk-chat-crt ' + L + ' .card.fc .fc-t{color:#b9ffcf;font-family:ui-monospace,Consolas,monospace;text-shadow:0 0 4px rgba(57,255,122,.45)}body.ysk-chat-crt ' + L + ' .card.fc .fc-ttl{color:#39ff7a;font-family:ui-monospace,Consolas,monospace}';
      r += 'body.ysk-chat-gold ' + L + ' .card.fc{background:linear-gradient(160deg,#21180a,#0f0c06 60%);border:1px solid #fbbf24;box-shadow:0 0 0 1px rgba(251,191,36,.25) inset,0 0 24px rgba(251,191,36,.18)}body.ysk-chat-gold ' + L + ' .card.fc .fc-ttl{background:linear-gradient(90deg,#fde68a,#f59e0b);-webkit-background-clip:text;background-clip:text;color:transparent}';
      // GOAL
      r += 'body.ysk-goal-fire ' + L + ' .sbx-gl{background:radial-gradient(ellipse at 50% 120%,#ffd23f 0,#ff7a00 35%,#c21500 70%,#3a0500 100%)!important}body.ysk-goal-fire ' + L + ' .sbx-gl b{color:#fff5cc;text-shadow:0 0 18px #ff9a00,0 0 40px #ff3b00,0 4px 0 #7a1500}body.ysk-goal-fire ' + L + ' .sbx-gl::after{content:"";position:absolute;inset:0;background:radial-gradient(circle,rgba(255,210,63,.9) 0 2px,transparent 3px) 0 0/34px 34px;animation:yskEmb 1.2s linear infinite;opacity:.6}';
      r += 'body.ysk-goal-neon ' + L + ' .sbx-gl{background:linear-gradient(105deg,#0a0420,#120a3a 50%,#03202a)!important}body.ysk-goal-neon ' + L + ' .sbx-gl::before{background:repeating-linear-gradient(90deg,rgba(0,229,255,.15) 0 1px,transparent 1px 22px),repeating-linear-gradient(0deg,rgba(255,61,189,.12) 0 1px,transparent 1px 22px)!important}body.ysk-goal-neon ' + L + ' .sbx-gl b{color:#fff;-webkit-text-stroke:2px #ff3dbd;text-shadow:0 0 10px #ff3dbd,0 0 28px #00e5ff,0 0 60px #00e5ff}';
      r += 'body.ysk-goal-gold ' + L + ' .sbx-gl{background:radial-gradient(ellipse at 50% 40%,#5a3f08,#1a1204 75%)!important}body.ysk-goal-gold ' + L + ' .sbx-gl b{background:linear-gradient(180deg,#fff7d1,#fbbf24 45%,#b45309);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 #5a3500) drop-shadow(0 0 18px rgba(251,191,36,.7))}body.ysk-goal-gold ' + L + ' .sbx-gl::after{content:"🏆";position:absolute;left:12%;top:50%;transform:translateY(-50%);font-size:58px;animation:sbxPop .6s .1s both}body.ysk-goal-gold ' + L + ' .sbx-gl::before{inset:-250% -20%!important;background:repeating-conic-gradient(from 0deg at 50% 50%,rgba(251,191,36,.2) 0 7deg,transparent 7deg 20deg)!important;animation:yskSpin 8s linear infinite!important}';
      r += 'body.ysk-goal-pixel ' + L + ' .sbx-gl{background:#1d2b53!important;image-rendering:pixelated}body.ysk-goal-pixel ' + L + ' .sbx-gl::before{background:repeating-linear-gradient(0deg,#1d2b53 0 8px,#243466 8px 16px)!important;animation:none!important}body.ysk-goal-pixel ' + L + ' .sbx-gl b{font-family:ui-monospace,Consolas,monospace;font-style:normal;color:#ffec27;text-shadow:4px 4px 0 #ff004d,8px 8px 0 #000;letter-spacing:.12em;animation:yskBlink .5s steps(2) 4}';
      // scoreboard frame
      r += 'body.ysk-sb-gold ' + L + ' .mtc-sb{box-shadow:0 0 0 2px #fbbf24,0 0 0 5px rgba(251,191,36,.25),0 0 26px rgba(251,191,36,.35)!important}';
      r += 'body.ysk-sb-neon ' + L + ' .mtc-sb{box-shadow:0 0 0 2px #00e5ff,0 0 16px rgba(0,229,255,.7),0 0 38px rgba(255,61,189,.45)!important;animation:yskNeon 2.4s ease-in-out infinite}';
      r += 'body.ysk-sb-carbon ' + L + ' .mtc-sb{box-shadow:0 0 0 3px #1b1d22,0 0 0 4px #3a3e48,0 10px 26px rgba(0,0,0,.5)!important}body.ysk-sb-carbon ' + L + ' .mtc-sb::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:0;opacity:.22;background:repeating-linear-gradient(45deg,#000 0 3px,#2a2d35 3px 6px)}';
      r += 'body.ysk-sb-holo ' + L + ' .mtc-sb{box-shadow:0 0 0 2px rgba(255,255,255,.55),0 0 24px rgba(160,120,255,.45)!important}body.ysk-sb-holo ' + L + ' .mtc-sb::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:6;mix-blend-mode:overlay;background:linear-gradient(115deg,transparent 20%,rgba(255,0,170,.35) 35%,rgba(0,229,255,.35) 50%,rgba(255,240,0,.3) 65%,transparent 80%) 0 0/250% 100%;animation:yskHolo 4s linear infinite}';
      // 2D pitch
      r += 'body.ysk-pitch-check ' + L + ' .ypt-stripe{fill:#2f7a3e}body.ysk-pitch-check ' + L + ' .ypt-stripe.o{fill:#2f7a3e}body.ysk-pitch-check ' + L + ' .ypt-field{background:repeating-conic-gradient(#2c733a 0 25%,#33844a 0 50%) 0 0/12.5% 20%}body.ysk-pitch-check ' + L + ' .ypt-stripe{fill-opacity:0}';
      r += 'body.ysk-pitch-night ' + L + ' .ypt-stripe{fill:#163d22}body.ysk-pitch-night ' + L + ' .ypt-stripe.o{fill:#123519}body.ysk-pitch-night ' + L + ' .ypt-ln{stroke:rgba(230,255,240,.85)}body.ysk-pitch-night ' + L + ' .ypt-field{position:relative}body.ysk-pitch-night ' + L + ' .ypt-field::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:3;background:radial-gradient(circle at 0 0,rgba(255,255,220,.35),transparent 38%),radial-gradient(circle at 100% 0,rgba(255,255,220,.35),transparent 38%),radial-gradient(circle at 0 100%,rgba(255,255,220,.22),transparent 34%),radial-gradient(circle at 100% 100%,rgba(255,255,220,.22),transparent 34%);mix-blend-mode:screen}';
      r += 'body.ysk-pitch-chalk ' + L + ' .ypt-stripe,body.ysk-pitch-chalk ' + L + ' .ypt-stripe.o{fill:#263a32}body.ysk-pitch-chalk ' + L + ' .ypt-ln{stroke:rgba(240,240,230,.8);stroke-dasharray:7 3}body.ysk-pitch-chalk ' + L + ' .ypt-field{filter:saturate(.7) contrast(1.05);box-shadow:inset 0 0 0 6px #6b4a2b,0 6px 18px rgba(0,0,0,.3)!important}';
      // ratings
      var RT = { neon: ['#00d68f', '#7cff4f', '#ffb020', '#ff3d6e', '#06120c'], pastel: ['#7dd3a8', '#b8d98a', '#f5c98a', '#f2a1a1', '#1d2430'], mono: ['#fbbf24', '#e5e7eb', '#6b7280', '#1f2937', null], heat: ['#ff2d00', '#ff8a00', '#ffd000', '#3b82f6', '#160b05'] };
      Object.keys(RT).forEach(function (k) { var c = RT[k], ink = c[4] || '#111', sel = function (cls) { return 'body.ysk-rt-' + k + ' ' + L + ' .mtc-man .rt.' + cls + ',.sh-rts.ysk-rt-' + k + ' b.' + cls; };
        r += sel('hi') + '{background:' + c[0] + ';color:' + ink + (k === 'neon' ? ';box-shadow:0 0 8px ' + c[0] : '') + '}' + sel('mid') + '{background:' + c[1] + ';color:' + ink + '}' + sel('lo') + '{background:' + c[2] + ';color:' + (k === 'mono' ? '#fff' : ink) + '}' + sel('bad') + '{background:' + c[3] + ';color:' + (k === 'heat' || k === 'mono' ? '#fff' : ink) + '}'; });
      r += 'body.ysk-rt-mono ' + L + ' .mtc-man .rt.hi,.sh-rts.ysk-rt-mono b.hi{color:#1a1205;box-shadow:inset 0 0 0 1px #fff3}';
      // MVP crown
      r += 'body.ysk-crown ' + L + ' .mtc-man.ysk-mvp{background:linear-gradient(90deg,rgba(251,191,36,.16),transparent 70%);box-shadow:inset 3px 0 0 #fbbf24}body.ysk-crown ' + L + ' .mtc-man.ysk-mvp .rt{position:relative;overflow:visible;box-shadow:0 0 0 2px #fbbf24,0 0 12px rgba(251,191,36,.7)}body.ysk-crown ' + L + ' .mtc-man.ysk-mvp .rt::after{content:"👑";position:absolute;top:-14px;left:50%;transform:translateX(-50%) rotate(-8deg);font-size:15px;line-height:1;z-index:2;animation:yskBob 1.8s ease-in-out infinite}';
      // match-flow charts
      var FL = { neon: ['#ff3dbd', '#00e5ff', 1], sunset: ['#ff7a18', '#7c3aed', 0], ice: ['#38bdf8', '#e0f2fe', 0], mono: ['#f3f4f6', '#6b7280', 0] };
      Object.keys(FL).forEach(function (k) { var c = FL[k], P = function (s) { return 'body.ysk-flow-' + k + ' ' + L + ' ' + s + ',.sh-flow.ysk-flow-' + k + ' ' + s; };
        r += P('.ln.us') + '{stroke:' + c[0] + (c[2] ? ';filter:drop-shadow(0 0 3px ' + c[0] + ')' : '') + '}' + P('.ln.them') + '{stroke:' + c[1] + (c[2] ? ';filter:drop-shadow(0 0 3px ' + c[1] + ')' : '') + '}'
          + 'body.ysk-flow-' + k + ' ' + L + ' .su0,body.ysk-flow-' + k + ' ' + L + ' .su1{stop-color:' + c[0] + '}body.ysk-flow-' + k + ' ' + L + ' .st0,body.ysk-flow-' + k + ' ' + L + ' .st1{stop-color:' + c[1] + '}'
          + 'body.ysk-flow-' + k + ' ' + L + ' .mpc-c .up i{background:' + c[0] + '}body.ysk-flow-' + k + ' ' + L + ' .mpc-c .dn i{background:' + c[1] + '}body.ysk-flow-' + k + ' ' + L + ' .mxg-h .us,body.ysk-flow-' + k + ' ' + L + ' .mfl-side .us{color:' + c[0] + '}'; });
      r += 'body.ysk-flow-sunset ' + L + ' .mpc-c .up i{background:linear-gradient(0deg,#ff7a18,#ffd23f)}body.ysk-flow-neon ' + L + ' .mfl-plot{background-image:linear-gradient(rgba(0,229,255,.05) 1px,transparent 1px);background-size:100% 20%}';
      // donation alert in the chat card
      r += 'body.ysk-alert-pop ' + L + ' .fc-al{overflow:visible}body.ysk-alert-pop ' + L + ' .fc-al::after,.sh-al.ysk-alert-pop::after{content:"🎉";position:absolute;right:10px;top:-14px;font-size:22px;animation:yskPop .7s ease-out both}body.ysk-alert-pop ' + L + ' .fc-al::before{content:"";position:absolute;inset:-6px;pointer-events:none;background:radial-gradient(circle,#fbbf24 0 2px,transparent 3px) 0 0/22px 22px,radial-gradient(circle,#e5484d 0 2px,transparent 3px) 11px 11px/22px 22px;animation:yskConf 1.4s ease-out both}';
      r += 'body.ysk-alert-super ' + L + ' .fc-al{background:linear-gradient(135deg,#f59e0b,#b45309)!important;border-color:#fde68a!important;color:#1a1205;box-shadow:0 8px 24px rgba(0,0,0,.45),0 0 28px rgba(251,191,36,.55)!important}body.ysk-alert-super ' + L + ' .fc-al b,body.ysk-alert-super ' + L + ' .fc-al em,body.ysk-alert-super ' + L + ' .fc-al span{color:#1a1205!important}.sh-al.ysk-alert-super{background:linear-gradient(135deg,#f59e0b,#b45309);color:#1a1205}';
      r += 'body.ysk-alert-retro ' + L + ' .fc-al{background:#1d2b53!important;border:2px solid #ffec27!important;border-radius:0!important;box-shadow:4px 4px 0 #ff004d!important;font-family:ui-monospace,Consolas,monospace}body.ysk-alert-retro ' + L + ' .fc-al em{color:#ffec27!important}.sh-al.ysk-alert-retro{background:#1d2b53;border:2px solid #ffec27;border-radius:0;color:#ffec27;font-family:ui-monospace,Consolas,monospace}';
      // samples share the classes: pitch / goal / sb previews
      r += '.sh-pitch.ysk-pitch-check{background:repeating-conic-gradient(#2c733a 0 25%,#33844a 0 50%) 0 0/25% 50%}.sh-pitch.ysk-pitch-check i{background:transparent!important}.sh-pitch.ysk-pitch-night{background:#163d22;box-shadow:inset 8px 6px 14px rgba(255,255,220,.35),inset -8px 6px 14px rgba(255,255,220,.35)}.sh-pitch.ysk-pitch-night i:nth-child(odd){background:#123519}.sh-pitch.ysk-pitch-chalk{background:#263a32;box-shadow:inset 0 0 0 3px #6b4a2b}.sh-pitch.ysk-pitch-chalk i{background:transparent!important}.sh-pitch.ysk-pitch-chalk u,.sh-pitch.ysk-pitch-chalk u::after{border-style:dashed}';
      r += '.sh-goal.ysk-goal-fire{background:radial-gradient(ellipse at 50% 120%,#ffd23f,#ff7a00 35%,#c21500 70%,#3a0500)}.sh-goal.ysk-goal-fire b{text-shadow:0 0 8px #ff9a00}.sh-goal.ysk-goal-neon{background:#0a0420}.sh-goal.ysk-goal-neon b{-webkit-text-stroke:1px #ff3dbd;text-shadow:0 0 6px #ff3dbd,0 0 14px #00e5ff}.sh-goal.ysk-goal-gold{background:#2a1d05}.sh-goal.ysk-goal-gold b{background:linear-gradient(180deg,#fff7d1,#fbbf24 45%,#b45309);-webkit-background-clip:text;background-clip:text;color:transparent}.sh-goal.ysk-goal-pixel{background:#1d2b53}.sh-goal.ysk-goal-pixel b{font-family:ui-monospace,Consolas,monospace;font-style:normal;color:#ffec27;text-shadow:2px 2px 0 #ff004d}';
      r += '.sh-sb.ysk-sb-gold{box-shadow:inset 0 0 0 2px #fbbf24}.sh-sb.ysk-sb-neon{box-shadow:inset 0 0 0 2px #00e5ff,inset 0 0 10px #ff3dbd}.sh-sb.ysk-sb-carbon{background:repeating-linear-gradient(45deg,#111 0 3px,#24272e 3px 6px);border-color:#3a3e48}.sh-sb.ysk-sb-holo{background:linear-gradient(115deg,#1a1630,#3b1d4a 35%,#0f3a4a 60%,#3a3510)}';
      return r; })()
    + '@keyframes yskEmb{from{background-position:0 34px}to{background-position:0 -34px}}@keyframes yskSpin{to{transform:rotate(360deg)}}@keyframes yskBlink{50%{opacity:.35}}@keyframes yskNeon{50%{box-shadow:0 0 0 2px #ff3dbd,0 0 20px rgba(255,61,189,.7),0 0 40px rgba(0,229,255,.45)}}'
    + '@keyframes yskHolo{to{background-position:-250% 0}}@keyframes yskBob{50%{transform:translateX(-50%) translateY(-2px) rotate(6deg)}}@keyframes yskPop{0%{transform:scale(.2) rotate(-30deg);opacity:0}60%{transform:scale(1.3) rotate(10deg);opacity:1}100%{transform:scale(1)}}@keyframes yskConf{0%{opacity:0;transform:scale(.6)}30%{opacity:1}100%{opacity:0;transform:scale(1.25) translateY(-10px)}}';
  (function () { if (document.getElementById('ysk-css')) return; var st = document.createElement('style'); st.id = 'ysk-css'; st.textContent = SH_CSS; document.head.appendChild(st); })();

  Y.mods.fanchat = { tick: function (d) { try { tick(d); } catch (e) { Y.diag('fanchat', e); } }, panel: panel, cfg: cfg,
    _debug: function () { return C; }, _shop: function () { return shop(); }, _apply: function () { shApply(); }, _reset: function () { if (C) { fcSave(true); } C = null; } };
})();
