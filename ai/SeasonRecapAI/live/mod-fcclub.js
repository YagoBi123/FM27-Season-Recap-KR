// Shop, skins and YagoBet also serve non-match pages. The chat owns the shared wallet.
(function (Y) {
  'use strict';
  if (!Y) return;
  Y.installFcClub = function (host, club) {
  const { Y, noPay, repOn, esc, QUIET, POT_K, ECON_K, QX, ACH_CUT,
      RETIRE, RET2_IT, RET_WAVES, cfg, rint, shortName, last, hasB, CUR,
      wonN, wonT, won, SHOP_ALL, shopShared, fcSync, fcLoad, shMerge, fcSave,
      shopMode, tierOf, pickChatter, sys, fcLog, IS_OV, leadNow, coinEvent, coinPick,
      feed, paint, tierFor, econComp, econCalc, econScale, econPW, CH_MS, chFmt,
      chBump, econSettle, SH_UI, shop, shWallet, potAdd, potCur, potPay, potDue,
      shCat, shItem, shOwn, shEq, shTitle, shEmoHtml, stSide, shPerMatch, evGo,
      ACH_T, ACH, ACH_H, ACH_X, achHidden, cardAdd, cardHtml, cardsStrip, resSync,
      achSt, achAdd, achVal, achLevel, achFmt, titleList, titleTick, achCheck, achHtml,
      shExt, fcV520, needStyles } = host;
  Object.assign(club, { shReqOk, shReqTxt, shApply, shSound, shGoal, shEntry, predInfo, predOpen, predHtml,
      predPlace, predCancel, predRefund, predSettle, dpRes, dpScore, ybFloor, predOffRefund, ttMine,
      ttHtml, ttPick, ttPlace, ttTick, ybpHtml, ttKey, ttCoVal, ttSig, ttCashOut,
      ttSeaEnd, ybSeen, ybDoor, ybHome, ybLink, ybRecHtml, ttReceipt, plRank, plKick,
      plCan, plHtml, shDraw, lvSettled, wtMirror });
  // Preserve the CSS cascade even when shopx and other extensions load first.
  Y.fcStylePositions = [];
  function markStylePosition() {
    if (!document.createComment) return;
    var marker = document.createComment('fan styles');
    document.head.appendChild(marker);
    Y.fcStylePositions.push(marker);
  }
  markStylePosition();
  // Shop catalogue and inventory.
  var SHOP = [
    { cat: 'chat', name: '💬 채팅창 테마', items: [['base', '기본', 0], ['glass', '다크 글래스', 300000], ['neon', '네온 사인', 600000], ['crt', '레트로 CRT', 600000], ['club', '클럽 컬러', 1500000], ['gold', '골드 VIP', 2800000], ['aurora', '오로라', 6000000], ['holo', '홀로그램', 14000000], ['diamond', '다이아몬드', 110000000], ['paper', '신문지', 400000], ['mint', '민트 소다', 450000], ['sunset', '노을', 1000000], ['pixel', '픽셀 아케이드', 1200000], ['ice', '아이스', 1800000], ['stadium', '전광판', 3000000], ['royal', '로열 퍼플', 5000000], ['matrix', '매트릭스', 11000000]] },
    { cat: 'title', name: '🎖 감독 칭호', note: '채팅 아래에 붙고, 팬들이 이 칭호로 불러요 · 🎟 한정은 조건을 채운 날에만 살 수 있어요', items: [['base', '감독', 0, '🧢'], ['tactic', '전술 장인', 300000, '🧠'], ['escape', '강등 탈출 장인', 300000, '🧯'], ['youth', '유스 아버지', 300000, '🌱'], ['wall', '짠물 수비 장인', 400000, '🧱'], ['promo', '승격 청부사', 600000, '🚀'], ['roman', '낭만 축구', 900000, '🎻'], ['prof', '교수님', 1800000, '🎓'], ['iron', '강철 멘탈', 2200000, '🛡'], ['magic', '마법사', 2800000, '🪄'], ['giant', '거인 사냥꾼', 4000000, '🗡'], ['king', '우승 청부사', 9000000, '🏆'], ['legend', '명장', 55000000, '🌟'], ['goat', '살아있는 전설', 120000000, '🐐'], ['final', '결승의 사나이', 2500000, '🏆', 'final'], ['euro', '유럽의 밤', 1800000, '🌍', 'euro'], ['loyal', '50경기 동행', 1200000, '🤝', 'm50'], ['hype', '흥행 보증수표', 3000000, '💸', 'bigday'], ['veteran', '3시즌 베테랑', 6000000, '🎖️', 's3']] },
    { cat: 'goal', name: '⚽ GOAL 연출', items: [['base', '기본', 0], ['fire', '불꽃', 500000], ['slash', '사선 슬래시', 700000], ['neon', '사이버 네온', 900000], ['pixel', '8비트', 900000], ['flash', '카메라 플래시', 1000000], ['bolt', '번개', 2200000], ['scarf', '머플러 웨이브', 3000000], ['sakura', '벚꽃', 3500000], ['fwork', '불꽃놀이', 4000000], ['cards', '카드섹션', 5000000], ['space', '우주', 13000000], ['gold', '황금 트로피', 14000000], ['dragon', '드래곤', 60000000], ['phoenix', '황금 불사조', 130000000]] },
    { cat: 'horn', name: '📯 골 사운드', note: '우리 골이 들어가면 울려요 (소리 설정을 따라요)', items: [['base', '없음', 0], ['horn', '경적', 350000], ['crowd', '함성', 900000], ['fanfare', '8비트 팡파르', 1200000], ['bells', '승리의 종', 3500000], ['orch', '오케스트라', 15000000]] },
    { cat: 'emote', name: '😆 응원 이모티콘', note: '산 팩은 팬들이 채팅에서 써요', multi: true, items: [['cheer', '응원 팩', 300000, ['🔥 가즈아', '📣 함성', '🧣 머플러']], ['boss', '감독 팩', 400000, ['🧠 수읽기', '🎯 교체 적중', '🧯 강등 탈출']], ['meme', '밈 팩', 600000, ['🍿 팝콘각', '🛌 침대축구', '🚌 버스 주차']], ['local', '동네 사랑 팩', 1500000, ['🏟 우리 동네', '🍺 펍 응원', '🚂 원정 열차']], ['record', '기록 팩', 3500000, ['📈 연승', '🧤 클린시트', '🎩 해트트릭']], ['legend', '레전드 팩', 50000000, ['🐐 GOAT', '👑 왕조', '🌟 전설']]] },
    { cat: 'mascot', name: '🧸 마스코트 스티커', note: '채팅창 모서리에 앉아 있어요', items: [['base', '없음', 0], ['lion', '사자', 300000, '🦁'], ['wolf', '늑대', 300000, '🐺'], ['eagle', '독수리', 400000, '🦅'], ['bear', '곰', 400000, '🐻'], ['fox', '여우', 600000, '🦊'], ['tiger', '호랑이', 1500000, '🐯'], ['shark', '상어', 2200000, '🦈'], ['unicorn', '유니콘', 12000000, '🦄'], ['dragon', '용', 85000000, '🐉']] },
    { cat: 'entry', name: '🚪 팬 입장 효과', note: '💚💜👑 팬이 경기에서 처음 채팅할 때', items: [['base', '없음', 0], ['spark', '반짝 입장', 900000], ['vip', 'VIP 레드카펫', 4000000], ['royal', '로열 팡파르', 20000000]] },
    { cat: 'sb', name: '📺 스코어보드 프레임', items: [['base', '기본', 0], ['carbon', '카본', 400000], ['gold', '골드 프레임', 900000], ['neon', '네온 테두리', 900000], ['ruby', '루비', 2800000], ['sapphire', '사파이어', 2800000], ['holo', '홀로그램', 9000000], ['diamond', '레전드 다이아', 115000000]] },
    { cat: 'bg', name: '🌌 경기 화면 배경', items: [['base', '기본', 0], ['night', '경기장 야경', 900000], ['rain', '비 오는 날', 1500000], ['snow', '눈 오는 날', 1500000], ['aurora', '오로라', 7000000], ['home', '홈 구장 불빛', 16000000], ['galaxy', '은하수', 95000000]] },
    { cat: 'pitch', name: '🏟 2D 피치', items: [['base', '기본', 0], ['check', '체크 잔디', 400000], ['night', '야간 조명', 1000000], ['chalk', '레트로 칠판', 1500000], ['rain', '빗속 경기', 2200000], ['snow', '설원', 2200000], ['sunset', '석양', 4000000], ['gold', '금빛 잔디', 75000000]] },
    { cat: 'rt', name: '⭐ 평점 배지 색', items: [['base', '기본', 0], ['pastel', '파스텔', 350000], ['neon', '네온', 500000], ['mono', '블랙 & 골드', 900000], ['heat', '열화상', 900000], ['metal', '메탈', 2200000], ['aurora', '오로라', 5500000]] },
    { cat: 'crown', name: '👑 MVP 왕관', note: '지금 평점 1등 선수에게', items: [['base', '없음', 0], ['on', '왕관', 1200000, '👑'], ['fire', '불꽃 왕관', 4000000, '🔥'], ['diamond', '다이아 왕관', 18000000, '💎']] },
    { cat: 'flow', name: '📈 경기 흐름 그래프', items: [['base', '기본', 0], ['mono', '모노', 300000], ['neon', '네온 라인', 500000], ['sunset', '선셋', 500000], ['ice', '아이스', 500000], ['rainbow', '무지개', 2800000], ['laser', '레이저', 11000000]] },
    { cat: 'alert', name: '🪙 Y코인 알림 효과', note: '소리는 아래에서 끌 수 있어요', items: [['base', '기본 (소리 없음)', 0], ['pop', '폭죽 팡', 400000], ['retro', '8비트 띠링', 600000], ['super', '슈퍼챗 골드', 1200000], ['fireworks', '불꽃놀이', 3500000], ['rocket', '우주선', 9000000], ['goldrain', '황금 비', 65000000]] },
    { cat: 'cap', name: '🗨️ 비서 자막', note: '경기 중 FM 화면 위 비서 말풍선', items: [['base', '말풍선', 0], ['dark', '다크 말풍선', 300000], ['chat', '메신저', 600000], ['comic', '만화', 1000000], ['cast', '방송 패널', 2200000], ['neon', '네온', 4000000], ['gold', '골드 VIP', 12000000], ['holo', '홀로그램', 50000000],
      ['mint', '민트', 300000], ['pink', '핑크', 300000], ['lav', '라벤더', 300000], ['sky', '하늘', 300000], ['paper', '신문', 400000], ['sticky', '포스트잇', 400000], ['hand', '손글씨 노트', 500000], ['chalk', '칠판', 500000],
      ['glass', '글래스', 600000], ['wood', '나무', 600000], ['carbon', '카본', 900000], ['marble', '대리석', 1200000], ['team', '팀 컬러', 800000], ['team2', '팀 컬러 라인', 1200000],
      ['pixel', '8비트 픽셀', 900000], ['retro', '레트로', 900000], ['lcd', '계산기 LCD', 1000000], ['crt', 'CRT 모니터', 1200000], ['term', '해커 터미널', 1500000],
      ['ticker', '중계 자막', 1000000], ['card', '옐로카드', 1000000], ['pitch', '잔디', 1200000], ['var', 'VAR', 2000000],
      ['sakura', '벚꽃 봄', 1500000], ['summer', '여름 바다', 1500000], ['autumn', '가을 단풍', 1500000], ['winter', '겨울 눈', 1500000], ['spooky', '할로윈', 1800000], ['xmas', '크리스마스', 2000000, '', 'dec'], ['boxing', '박싱데이', 2500000, '', 'boxing'],
      ['ruby', '루비', 4000000], ['sapph', '사파이어', 4000000], ['emer', '에메랄드', 4000000], ['fire', '불꽃', 5500000], ['ice', '얼음', 5500000], ['galaxy', '은하수', 7500000], ['rainbow', '무지개', 14000000], ['diamond', '다이아몬드', 70000000]] },
    { cat: 'frame', name: '🖼️ 비서 사진 액자', note: '비서 자막과 비서 설정에 보이는 사진 테두리', items: [['base', '없음', 0, '⬜'], ['scarf', '응원 머플러', 400000, '🧣'], ['neon', '네온', 600000, '💡'], ['laurel', '월계관', 1200000, '🌿'], ['trophy', '우승 트로피', 3000000, '🏆', 'trophy']] },
    { cat: 'gpack', name: '⚽ 골 특수 대사', note: '골이 터지면 비서가 특별한 대사로 외쳐요', multi: true, items: [['gpack', '골 특수 대사 팩', 500000, '⚽']] },
    { cat: 'speech', name: '📣 라커룸 연설 팩', note: '하프타임 팝업의 팀 토크 대사 묶음이에요. 사면 그 말투로 연설할 수 있어요 (효과는 FM 팀 토크와 같아요)', multi: true, items: [['thunder', '헤어드라이어', 900000, '⚡'], ['eyebrow', '눈썹 하나', 1200000, '🤨'], ['metal', '헤비메탈', 1200000, '🤘'], ['special', '스페셜 원', 2000000, '😏'], ['professor', '교수님', 1100000, '🎓'], ['genius', '15번 패스', 2000000, '🧠'], ['warrior', '한 경기씩', 1100000, '⚔️'], ['loco', '엘 로코', 1200000, '📓'], ['warhorse', '승격 장인', 900000, '🐴'], ['mentor', '다정한 멘토', 600000, '🧑‍🏫'], ['bigbro', '동네 큰형', 700000, '🤜'], ['mz', 'MZ 감독', 800000, '😎'], ['sage', '노장의 한마디', 1000000, '🧙']] },
    { cat: 'voice', name: '🗣️ 비서 말투 팩', note: '사면 비서 설정의 말투에서 고를 수 있고, 장착하면 바로 그 말투로 말해요', items: [['base', '지금 말투 그대로', 0], ['caster', '🎙️ 해설위원', 1500000, '🎙️'], ['busan', '🌊 부산 사투리', 1800000, '🌊'], ['butler', '🎩 집사', 2200000, '🎩'], ['idol', '🎤 아이돌 매니저', 2500000, '🎤'], ['cold', '🧊 냉철한 분석가', 3500000, '🧊'], ['sage', '🧙 축구 도사', 6000000, '🧙']] },
    { cat: 'nick', name: '✨ 팬 닉네임 효과', note: '팬클럽 이상(💚 💜 👑) 팬들의 닉네임이 빛나요', items: [['base', '기본', 0], ['glow', '은은한 빛', 450000], ['gold', '황금 글씨', 1200000], ['fire', '불꽃', 2000000], ['ice', '얼음', 2000000], ['rainbow', '무지개', 5000000], ['galaxy', '은하수', 13000000]] },
    { cat: 'flag', name: '🚩 응원 걸개', note: '채팅창 맨 위에 걸리는 우리 팬들의 걸개', items: [['base', '없음', 0], ['love', '천 걸개 · 우리 팀 사랑해', 300000, '{c} 사랑해'], ['never', '천 걸개 · 끝까지 함께', 500000, '끝까지 함께'], ['twelve', 'LED · 우리가 12번째 선수', 1000000, '우리가 12번째 선수'], ['home', 'LED · 여기는 우리 팀의 홈', 1600000, '여기는 {c}의 홈'], ['forever', '불꽃 · 우리 팀 FOREVER', 4000000, '{c} FOREVER'], ['legend', '황금 · 전설은 계속된다', 12000000, '전설은 계속된다']] },
    { cat: 'boost', name: '📈 시청자 부스트', note: '시청자 수가 늘어나요 (빅매치면 더). 화면 연출만, 수입은 그대로', items: [['base', '없음', 0], ['hot', '🔥 화제의 경기', 900000, 1.15], ['trend', '📈 실시간 인기', 3500000, 1.35], ['mega', '🚀 역대급 동접', 16000000, 1.7]] },
    { cat: 'gear', name: '🎥 방송 장비', note: '살수록 경기마다 들어오는 돈이 늘어요 (모두 모으면 +32%)', multi: true, items: [['mic', '방송 마이크 +3%', 900000, 3], ['cam', '4K 카메라 +5%', 2800000, 5], ['light', '조명 세트 +6%', 5500000, 6], ['studio', '전용 스튜디오 +8%', 16000000, 8], ['drone', '드론 중계 +10%', 75000000, 10]] }
  ];
  club.SHOP = SHOP;
  function priceCurve(p) { if (!p) return 0; var v = p <= 25000000 ? p * 0.45 : 25000000 * 0.45 + (p - 25000000) * 0.08; return v < 1000000 ? Math.round(v / 10000) * 10000 : Math.round(v / 100000) * 100000; }
  SHOP.forEach(function (g) { g.items.forEach(function (it) { if (it[2]) it[2] = priceCurve(it[2]); }); });
  var WIDGET_CATS = ['sbst', 'mom', 'q15', 'bmi'];
  [{ cat: 'sbst', name: '🖥️ 스코어보드 스타일', note: '경기 화면 스코어보드 모양 · 희귀 이상은 움직이고, 골이 들어가면 그 모양만의 골 연출이 나와요 (3D 경기 화면 위 골 팝업도 같은 모양)', items: [['base', '프리미엄 글래스 (기본)', 0, '🪟'], ['minimal', '미니멀 라이트', 900, '⚪'], ['gloss', '글로시 밴드', 1200, '📺'], ['slim', '슬림 바', 1200, '➖'], ['split', '스플릿 듀얼', 1500, '🌗'], ['flat', '플랫 미니멀', 2000, '🟦'], ['bcast', '방송국 B', 6000, '📡'], ['arcade', '레트로 아케이드', 7000, '👾'], ['neon', '네온 사인', 8000, '🌃'], ['led', '전광판 LED', 9000, '💡'], ['glitch', '네온 글리치', 9000, '📺'], ['sakura', '벚꽃', 9500, '🌸'], ['synth', '신스웨이브 선셋', 10500, '🌅'], ['chrome', '크롬 메탈', 18000, '🪩'], ['ice', '아이스', 20000, '🧊'], ['flame', '불꽃', 22000, '🔥'], ['scarf', '머플러 웨이브', 24000, '🧣'], ['storm', '번개 폭풍', 26000, '⚡'], ['holo', '홀로그램', 30000, '🔮'], ['night', '나이트 스타디움', 34000, '🏟️'], ['aurora', '오로라', 60000, '🌌'], ['gold', '순금 트로피', 80000, '🏆'], ['galaxy', '은하 소용돌이', 90000, '🌀'], ['champ', '챔피언 퍼레이드', 105000, '🎊'], ['cosmic', '우주', 200000, '🪐'], ['phoenix', '황금 불사조', 280000, '🕊️'], ['dragon', '드래곤', 350000, '🐉']] },
   { cat: 'mom', name: '🌊 모멘텀 게이지', note: '경기 흐름 게이지 모양', items: [['base', '기본', 0, '〰️'], ['wave', '파도', 1500, '🌊'], ['fire', '불길', 4000, '🔥'], ['pulse', '심전도', 6000, '💓'], ['lava', '용암', 15000, '🌋'], ['aurora', '오로라', 28000, '🌌'], ['thunder', '천둥 번개', 70000, '⚡']] },
   { cat: 'q15', name: '⏱️ 15분 패널', note: '15분마다 나오는 구간 정리 패널', items: [['base', '기본', 0, '⏱️'], ['card', '카드형', 1500, '🃏'], ['glass', '유리', 3500, '🧊'], ['paper', '스포츠 신문', 6000, '📰'], ['neon', '네온', 12000, '🌃'], ['film', '필름 릴', 25000, '🎞️']] },
   { cat: 'bmi', name: '🔥 빅매치 인트로', note: '더비 · 결승 같은 빅 매치 날 시작 연출', items: [['base', '기본', 0, '🎬'], ['smoke', '홍염 연기', 5000, '💨'], ['tifo', '대형 티포', 12000, '🚩'], ['fireworks', '불꽃놀이', 30000, '🎆'], ['drone', '드론 라이트쇼', 90000, '🛸'], ['stadium', '스타디움 레이저쇼', 220000, '🏟️']] }
  ].forEach(function (g) { g.items.forEach(function (it) { it[2] = it[2] * 100; }); var at = -1; SHOP.forEach(function (x, k) { if (x.cat === 'flow') at = k; }); SHOP.splice(at >= 0 ? at + 1 : SHOP.length, 0, g); });
  [{ cat: 'cframe', name: '🎴 카드 테두리', note: '카드 앨범 · 시즌 덱의 선수 카드 둘레 빛 (카드 등급 색은 그대로)', items: [['base', '없음', 0, '🎴'], ['silver', '실버 라인', 2000, '🥈'], ['holo', '홀로그램', 6000, '🌈'], ['neon', '네온', 6000, '💡'], ['gold', '24K 골드', 18000, '🥇'], ['galaxy', '은하수', 45000, '🌌']] },
   { cat: 'dbg', name: '🃏 덱 배경', note: '시즌 덱 화면 뒤 배경', items: [['base', '기본', 0, '🃏'], ['grass', '잔디', 1800, '🌱'], ['tunnel', '선수 입장 터널', 5000, '🚇'], ['night', '경기장 야경', 8000, '🏟️'], ['tifo', '대형 티포', 20000, '🚩'], ['gold', '황금 전당', 60000, '🏛️']] }
  ].forEach(function (g) { g.items.forEach(function (it) { it[2] = it[2] * 100; }); WIDGET_CATS.push(g.cat); SHOP.push(g); });
  var SHOP_MORE = {
    chat: [['chalk', '전술 칠판', 1500], ['cotton', '솜사탕', 1800], ['night', '한밤 블루', 2200], ['carbon', '카본 파이버', 5500], ['retro', '80s 레트로', 8000], ['lava', '용암', 22000], ['storm', '번개 폭풍', 30000], ['champ', '챔피언 골드', 85000], ['cosmos', '코스믹', 260000]],
    nick: [['mint', '민트', 1200], ['pink', '핑크', 1200], ['neon', '네온 사인', 6000], ['glitch', '글리치', 20000], ['crown', '금관', 75000], ['plasma', '플라즈마', 180000]],
    alert: [['bubble', '말풍선', 1500], ['ticket', '경기 티켓', 2400], ['neon', '네온', 7000], ['confetti', '꽃가루 폭탄', 24000], ['trophy', '우승 퍼레이드', 90000], ['meteor', '유성우', 240000]],
    rt: [['mint', '민트', 1200], ['street', '흑백 스트리트', 1600], ['candy', '캔디', 6000], ['pulse', '펄스', 18000], ['gem', '보석', 60000]],
    flow: [['forest', '숲', 1200], ['royal', '로열', 2000], ['candy', '캔디', 4500], ['plasma', '플라즈마 흐름', 20000]],
    pitch: [['stripe', '넓은 줄무늬', 1500], ['dry', '한여름 잔디', 2000], ['retro', '픽셀 잔디', 6000], ['neon', '네온 그리드', 25000], ['aurora', '오로라 필드', 95000]],
    bg: [['dusk', '해질녘', 2000], ['fog', '안개 낀 밤', 7000], ['flares', '홍염 응원', 28000], ['tifo', '대형 카드섹션', 80000], ['nebula', '성운 폭풍', 220000]],
    crown: [['laurel', '월계관', 5000, '🌿'], ['star', '별 왕관', 16000, '⭐'], ['thunder', '번개 왕관', 55000, '⚡'], ['cosmic', '은하 왕관', 150000, '🪐']],
    mascot: [['penguin', '펭귄', 1400, '🐧'], ['frog', '개구리', 1400, '🐸'], ['hamster', '햄스터', 1600, '🐹'], ['panda', '판다', 2000, '🐼'], ['owl', '부엉이', 2400, '🦉'], ['octopus', '문어', 5500, '🐙'], ['dino', '공룡', 8000, '🦖'], ['robot', '로봇', 22000, '🤖'], ['alien', '외계인', 60000, '👽'], ['tbird', '썬더버드', 200000, '🦅']],
    emote: [['weather', '날씨 팩', 1800, ['☔ 빗속 투혼', '❄️ 설원 축구', '☀️ 땡볕 경기']], ['derby', '더비 팩', 4000, ['⚔️ 더비 데이', '📢 원정석 함성', '🔥 라이벌 격파']], ['tactic', '전술 팩', 6000, ['🧩 압박 성공', '🎯 역습 한 방', '🧱 두 줄 수비']], ['drama', '드라마 팩', 20000, ['😱 극장골', '🫣 VAR 확인 중', '🥹 눈물의 세리머니']]],
    horn: [['airhorn', '에어혼', 1800], ['drum', '응원 북', 6000], ['choir', '관중 합창', 24000], ['anthem', '승리의 행진', 160000]],
    entry: [['wave', '손 흔들며 입장', 1500], ['confetti', '꽃가루 입장', 7000], ['neon', '네온 사인 입장', 24000], ['legend', '레전드 입장', 150000]],
    flag: [['scarf', '머플러 걸개 · 우린 {c}', 2000, '우린 {c}'], ['neon', '네온 · 오늘도 이긴다', 6000, '오늘도 이긴다'], ['holo', '홀로그램 · {c} 가즈아', 26000, '{c} 가즈아'], ['tifo', '초대형 티포 · 우리는 {c}', 130000, '우리는 {c}']],
    cframe: [['ruby', '루비', 4500, '❤️'], ['fire', '불꽃', 22000, '🔥'], ['prism', '프리즘', 140000, '💠']],
    dbg: [['chalk', '전술 칠판', 2200, '📋'], ['rain', '빗속 경기장', 7500, '🌧️'], ['aurora', '오로라 밤하늘', 32000, '🌌']]
  };
  var FLAG_ST = { base: 'none', love: 'cloth', never: 'cloth', twelve: 'led', home: 'led', forever: 'fire', legend: 'gold', scarf: 'scarf', neon: 'neon', holo: 'holo', tifo: 'tifo' };
  Object.keys(SHOP_MORE).forEach(function (c) { var g = null; SHOP.forEach(function (x) { if (x.cat === c) g = x; }); if (!g) return; SHOP_MORE[c].forEach(function (it) { if (g.items.some(function (o) { return o[0] === it[0]; })) return; var x = it.slice(); x[2] = x[2] * 100; g.items.push(x); }); });
  function entTxt(e, badge, nick) {
    var b = '<b>' + esc(nick) + '</b>';
    return e === 'myst' ? '🌌 하늘이 열립니다… ' + badge + ' ' + b + '님 강림!! 🌠' : e === 'legend' ? '🌟 전설이 왔다 ' + badge + ' ' + b + '님 입장! 관중석 전체 기립 👏👏' : e === 'royal' ? '🎺 ' + badge + ' ' + b + '님 입장! 모두 기립!' : e === 'neon' ? '💡 ' + badge + ' ' + b + ' 님 입장' : e === 'vip' ? '🟥 VIP ' + badge + ' ' + b + '님이 레드카펫을 밟고 입장'
      : e === 'confetti' ? '🎊 ' + badge + ' ' + b + '님 입장! 꽃가루 뿌려요' : e === 'wave' ? '👋 ' + badge + ' ' + b + '님이 손 흔들며 입장' : '✨ ' + badge + ' ' + b + '님 입장';
  }
  var SECRET = {
    chat: ['myst', '영원의 밤'], nick: ['myst', '신의 이름'], alert: ['myst', '초신성'], rt: ['myst', '크리스탈 프리즘'], flow: ['myst', '블랙홀'],
    pitch: ['myst', '천상의 구장'], bg: ['myst', '별이 쏟아지는 밤'], crown: ['myst', '창조주의 왕관', '🌌'], mascot: ['myst', '황금 용', '🐲'],
    emote: ['myst', '전설의 순간 팩', ['🌌 신의 한 수', '🏟️ 기적의 밤', '👑 왕조 개막']], horn: ['myst', '스타디움 대합창'], entry: ['myst', '신의 강림'],
    flag: ['myst', '은하 티포 · {c}는 영원하다', '{c}는 영원하다'], cframe: ['myst', '오라', '✴️'], dbg: ['myst', '명예의 전당', '🌟'], title: ['myst', '초월자', '🌠'],
    sbst: ['eclipse', '개기일식', '🌑'], goal: ['eclipse', '개기일식', '🌑']
  };
  FLAG_ST.myst = 'cosmic';
  Object.keys(SECRET).forEach(function (c) { var g = null; SHOP.forEach(function (x) { if (x.cat === c) g = x; }); if (!g || g.items.some(function (o) { return o[0] === SECRET[c][0]; })) return;
    var top = 0; g.items.forEach(function (o) { if (+o[2] > top) top = +o[2]; }); var x = SECRET[c].slice(); x.splice(2, 0, Math.max(25000000, Math.round(top * 1.6 / 1000000) * 1000000)); g.items.push(x); });
  function shSecret(c, id) { return !!(SECRET[c] && SECRET[c][0] === id); }
  function shSecTop(c) { var g = null, top = null; SHOP.forEach(function (x) { if (x.cat === c) g = x; }); if (g) g.items.forEach(function (o) { if (!shSecret(c, o[0]) && (!top || +o[2] > +top[2])) top = o; }); return top; }
  function shSecOpen(c) { var t = shSecTop(c); return shOwn(c, SECRET[c][0]) || !!(t && shOwn(c, t[0])); }
  var SETS = [['neon', '🌃 네온 세트', { chat: 'neon', goal: 'neon', sb: 'neon', pitch: 'night', rt: 'neon', flow: 'neon', alert: 'super', bg: 'night', sbst: 'neon' }], ['retro', '📼 레트로 세트', { chat: 'crt', goal: 'pixel', sb: 'carbon', pitch: 'chalk', rt: 'mono', flow: 'mono', alert: 'retro', horn: 'fanfare', sbst: 'arcade' }],
    ['winter', '❄️ 겨울 세트', { chat: 'glass', pitch: 'snow', bg: 'snow', flow: 'ice', rt: 'pastel', sb: 'sapphire', sbst: 'ice', cap: 'winter' }], ['legend', '🐐 레전드 세트', { chat: 'diamond', goal: 'phoenix', sb: 'diamond', pitch: 'gold', rt: 'aurora', flow: 'laser', alert: 'goldrain', bg: 'galaxy', crown: 'diamond', horn: 'orch', sbst: 'phoenix' }]];
  var REQ = { dec: '12월에만 (게임 날짜나 실제 날짜)', boxing: '12월 20일 ~ 1월 3일에만', trophy: '우승 트로피를 든 뒤', final: '결승전 날에만', euro: '유럽 대회 경기 날에만', m50: '정산 50경기를 채우면', bigday: '한 경기 수입 1,000 Y코인 이상을 찍은 뒤', s3: '3시즌 동안 함께하면' };
  function shReqOk(r) {
    if (!r) return true; var s = shop() || {}, d = Y.state && Y.state.data, m = d && d.liveMatch && d.liveMatch.match, lg = s.log || [];
    if (/^trk:/.test(r)) { try { return !!(Y.track && Y.track.sellable(r)); } catch (e) { return false; } } // ideasTrack
    if (/^sea:/.test(r)) return +r.slice(4) === seaYY();   // sea-ed-v1: that season only
    if (/^(dex|engr):/.test(r)) return shExt('reqOk', r) === true;   // v522x: 도감 칭호 · 각인 (unlocked by mod-shopx.js)
    if (r === 'final') return !!(m && m.live && /결승/.test(String(m.stage || '')) && !/준결승/.test(String(m.stage || '')));
    if (r === 'euro') return !!(m && m.live && /챔피언스|유로파|컨퍼런스|Champions|Europa|Conference/i.test(String(m.comp || '')));
    if (r === 'm50') return lg.length >= 50 || Object.keys(s.sea || {}).length > 1 && lg.length >= 40;
    if (r === 'bigday') return lg.some(function (x) { return !x.pot && (x.total || 0) >= 1000000; });
    if (r === 's3') return Object.keys(s.sea || {}).length >= 3;
    var gd = String((d && d.gameDate) || ''), gm = +gd.slice(5, 7), gdd = +gd.slice(8, 10), rn = new Date(), rm = rn.getMonth() + 1, rd = rn.getDate();
    var inWin = function (m, dd, m1, d1, m2, d2) { var v = m * 100 + dd, a = m1 * 100 + d1, b = m2 * 100 + d2; return a <= b ? v >= a && v <= b : v >= a || v <= b; };
    if (r === 'dec') return gm === 12 || rm === 12;   // game date or real date in December
    if (r === 'boxing') return inWin(gm, gdd, 12, 20, 1, 3) || inWin(rm, rd, 12, 20, 1, 3);
    if (r === 'trophy') return (s.cards || []).some(function (c) { return c.kind === 'fin'; }) || ((d && d.careerSeasons) || []).some(function (x) { return x && (x.trophies && x.trophies.length || x.trophy || x.won); });
    return false;
  }
  function shReqTxt(r) { if (/^sea:/.test(r)) return seaLab(r.slice(4)) + ' 시즌에만'; if (/^(dex|engr):/.test(r)) return shExt('reqTxt', r) || '조건을 채운 뒤'; /* v522x */ if (/^trk:/.test(r)) { try { return Y.track.reqTxt(r); } catch (e) { return '시즌 트랙 보상 · 그 시즌이 끝난 뒤'; } } /* ideasTrack */ return r === 'bigday' ? '한 경기 수입 ' + won(600000) + ' 이상을 찍은 뒤' : REQ[r] || ''; }
  var VOICE_LAST = null;
  var SK_CLS = [], SK_OBS = null;
  function skWatch() { if (SK_OBS || typeof MutationObserver !== 'function' || !document.body) return; SK_OBS = new MutationObserver(function () { var b = document.body, miss = SK_CLS.filter(function (k) { return !b.classList.contains(k); }); if (miss.length) miss.forEach(function (k) { b.classList.add(k); }); }); SK_OBS.observe(document.body, { attributes: true, attributeFilter: ['class'] }); }
  function lastSet() { var s = shop(); var L = s && s.last; if (!L) return null; if (L.extra == null && Date.now() - L.at > 60000) { L.extra = Math.max(0, Math.round((s.earned - L.e0 - L.base - L.rb - L.gk) / 1000) * 1000); fcSave(true); } return L; }
  function settleHtml(L) { var s = shop(), ex = L.extra != null ? L.extra : Math.max(0, s.earned - L.e0 - L.base - L.rb - L.gk), tot = L.base + L.rb + L.gk + ex, R = { w: ['🏆', '승리'], d: ['🤝', '무승부'], l: ['😞', '패배'] }[L.res];
    var row = function (a, b, c) { return '<div class="yst-r"><span>' + a + '</span><b>' + (b ? '+' + won(b) : '<small>' + (c || '없음') + '</small>') + '</b></div>'; };
    return '<div class="yst-c"><div class="yst-h"><small>지난 경기 정산</small><b>' + R[0] + ' ' + stLine(L) + '</b></div>'
      + row('💰 경기 수입 (후원 포함)', L.base) + row(L.res === 'l' ? '결과 보너스' : R[0] + ' ' + R[1] + ' 보너스', L.rb, '졌으니 없어요') + (L.gk ? row('🗡️ 자이언트 킬링 · 👑 빅6', L.gk) : '') + row('🏅 업적 · 감독 · 예측 · 비서', ex, '이번엔 없어요') + (function () { try { var day = String(L.id || '').split('|')[0].slice(0, 10), b = (s.betLog || []).filter(function (x) { return x.day === day && x.opp === L.opp; })[0]; return b && b.pick !== b.res ? '<div class="yst-r"><span>🎯 예측 실패 <small>(걸 때 지갑에서 빠졌어요)</small></span><b style="color:#f87171">−' + won(b.amt) + '</b></div>' : ''; } catch (e) { return ''; } })() /* ycl-v1 */
      + setColl(L) + shExt('piggy', L, tot)   // v522x 🐷 골 저금통
      + '<div class="yst-t"><span>이번 경기 합계</span><b>+' + won(tot) + '</b></div><div class="yst-w">지갑 ' + won(shWallet()) + (L.chn ? ' · 🔔 구독자 ' + L.chn.toLocaleString('ko-KR') + (L.chd ? ' <b class="' + (L.chd > 0 ? 'up' : 'dn') + '">(' + (L.chd > 0 ? '+' : '') + L.chd.toLocaleString('ko-KR') + ')</b>' : '') : '') + '</div>'
      + '<div class="yst-b"><button type="button" class="primary" data-ystshop="1"><i class="ycn"></i> Y코인 상점 열기</button><button type="button" class="ghost" data-ystx="1">닫기</button></div></div>'; }
  function setColl(L) {
    try {
      var s = shop(), A = s.ach || {}, day = String(L.id || '').split('|')[0].slice(0, 10), t0 = L.at - 4 * 3600000, t1 = L.at + 20 * 60000, inW = function (t) { return t > 0 && t >= t0 && t <= t1; }, ach = [];
      ACH.forEach(function (a) { for (var t = 1; t <= 5; t++) if (inW((A.got || {})[a[0] + '.' + t])) ach.push(a[1] + ' ' + a[2] + ' ' + ACH_T[t][1]); });
      ACH_H.concat(ACH_X).forEach(function (h) { if (inW((A.hid || {})[h[0]])) ach.push(h[1] + ' ' + h[2]); });
      var fc = (s.cards || []).filter(function (c) { return c.day === day; }).map(function (c) { return c.icon + ' ' + c.title; });
      var pc = []; try { var ci = Y.collect && Y.collect(day); pc = ((ci && ci.cards) || []).map(function (c) { return c.icon + ' ' + c.who + ' · ' + c.name; }); } catch (e) { }
      var cards = fc.concat(pc); if (!ach.length && !cards.length) return '';
      var chips = function (L2) { return L2.slice(0, 4).map(function (x) { return '<i>' + esc(x) + '</i>'; }).join('') + (L2.length > 4 ? '<i>+' + (L2.length - 4) + '</i>' : ''); };
      return '<div class="yst-col">' + (ach.length ? '<div><span>🏅 새 업적 <b>' + ach.length + '</b></span>' + chips(ach) + '</div>' : '') + (cards.length ? '<div><span>🎴 새 카드 <b>' + cards.length + '</b></span>' + chips(cards) + '</div>' : '')
        + '<button type="button" class="yst-go" data-ystx="1" data-hub="' + (cards.length ? 'cards' : 'yach') + '">🎁 컬렉션에서 보기 ›</button></div>';
    } catch (e) { return ''; }
  }
  function stLine(L) { var q = String(L.sc || '').split('-'); return stHome(L) === false && q.length === 2 ? esc(L.opp || '') + ' ' + esc(q[1] + '-' + q[0]) + ' ' + esc(L.cs || '') : esc(L.cs || '') + ' ' + esc(L.sc || '') + ' ' + esc(L.opp || ''); }
  function stOther(L, d) { if (!L || !d || !d.club) return false; if (L.club) return L.club !== d.club; var q = String(L.id || '').split('|'); return q.length >= 3 && q[1] !== d.club && q[2] !== d.club; }
  function stHome(L) { if (typeof L.home === 'boolean') return L.home; try { var q = String(L.id || '').split('|'), cl = L.club || (Y.state.data || {}).club || ''; return q.length >= 3 ? stSide(q, cl, L.opp) : null; } catch (e) { return null; } }
  var SEEN_K = 'yagobi.settleseen';
  function stKey(L) { return L ? String(L.id || '') + '@' + (L.at || 0) : ''; }
  function stIds(o) { return o && Array.isArray(o.ids) ? o.ids : []; }
  function stSeen(L) { try { var o = Y.loadJson(SEEN_K, null); return !!(o && (o.k === stKey(L) || (L && L.id && stIds(o).indexOf(String(L.id)) >= 0))); } catch (e) { return false; } }
  function stMark(L, closed) { try { var o = Y.loadJson(SEEN_K, null) || {}, ids = stIds(o); if (o.k !== stKey(L)) o = { k: stKey(L) }; o.shown = 1; if (closed) o.closed = 1; if (L && L.id && ids.indexOf(String(L.id)) < 0) ids.push(String(L.id)); o.ids = ids.slice(-30); Y.saveJson(SEEN_K, o); } catch (e) { } }
  function stClosed(L) { try { var o = Y.loadJson(SEEN_K, null); return !!(o && ((o.k === stKey(L) && o.closed) || (o.k !== stKey(L) && L && L.id && stIds(o).indexOf(String(L.id)) >= 0))); } catch (e) { return false; } }
  var ST_WAIT = 0, HOLD0 = 0, HOLD_ID = '';
  Y.pmSettleWaiting = function () { try { if (repOn()) return false; /* replay-v2 */ var L = lastSet(); return !!(L && !stOther(L, Y.state && Y.state.data) && (!stSeen(L) || (ST_WAIT && !stClosed(L))) && Date.now() - L.at < 6 * 3600000 && !document.getElementById('ysk-settle')); } catch (e) { return false; } };
  Y.pmSettleHold = function () { try {   // true while this match's settlement is on its way or waiting to be shown
    if (QUIET || !cfg().on) return false;   /* yc-quiet-v1: no 정산 card is coming, so the result card must not wait for it */ if (document.getElementById('ysk-settle') || Y.pmSettleWaiting()) return true;
    var d = Y.state && Y.state.data, m = d && d.liveMatch && d.liveMatch.match; if (!m || !(m.done || (m.live && (Y.mcMinute ? Y.mcMinute(m) || 0 : 0) >= 90))) { HOLD0 = 0; return false; }
    var id = [m.date, m.home, m.away].join('|'); fcFresh(); var L = lastSet(); if (L && L.id === id) return false;
    if (HOLD_ID !== id) { HOLD_ID = id; HOLD0 = Date.now(); } return Date.now() - HOLD0 < 40000; } catch (e) { return false; } };
  Y.pmSettleDrop = function (gd, late) { try {   // rb-q-v1: the 정산 of a match after FM's date (dropped by loading an older save) is not shown
    var sh = shop(), L = sh && sh.last; if (!L || !L.id || !(late ? late(String(L.id).slice(0, 10)) : String(L.id).slice(0, 10) > gd)) return; ST_WAIT = 0; L.pend = 0; L.wait = 0; if (!stClosed(L)) stMark(L, 1); var el = document.getElementById('ysk-settle'); if (el) el.remove(); } catch (e) { } };
  Y.pmSettleGo = function () { try { if (Y.pmSettleWaiting()) setShow(true); } catch (e) { } };
  function settleBar(el) { el = el || document.getElementById('ysk-settle'); if (!el) return; var q = Y.pmWaiting ? Y.pmWaiting() : 0, b = el.querySelector('.pm-bar'); if (!q && !b) return;   // pm-count-v1: live count
    if (!b) { var c0 = el.querySelector('.yst-c') || el.firstElementChild || el; b = document.createElement('div'); b.className = 'pm-bar'; c0.insertBefore(b, c0.firstChild);
      b.onclick = function (e) { var a = e.target.closest('.pm-all'), n = e.target.closest('.pm-next'); if (!a && !n) return; e.stopPropagation(); if (a && Y.pmClear) Y.pmClear(); Y.pmBase = a ? 0 : (Y.pmN ? Y.pmN() : 0) + 1; setShow(false); }; }
    var n0 = (Y.pmN ? Y.pmN() : 0) + 1, h = '<span>경기 뒤 소식 <b>' + n0 + '</b> / ' + (q + n0) + '</span>'   /* pm-sum-v1: after the card pack */ + (q ? '<button type="button" class="pm-next">다음 ›</button><button type="button" class="pm-all">모두 닫기</button>' : '<button type="button" class="pm-next">닫기</button>');
    if (b.__h !== h) { b.innerHTML = h; b.__h = h; } }
  function setPush(L) { var s = shop(), ex = L.extra != null ? L.extra : Math.max(0, s.earned - L.e0 - L.base - L.rb - L.gk), tot = L.base + L.rb + L.gk + ex, R = { w: '🏆 승리', d: '🤝 무승부', l: '😞 패배' }[L.res] || '';
    var ch = []; if (L.base) ch.push('💰 수입 <b>+' + won(L.base) + '</b>'); if (L.rb) ch.push(R.split(' ')[0] + ' 보너스 <b>+' + won(L.rb) + '</b>'); if (L.gk) ch.push('🗡️ <b>+' + won(L.gk) + '</b>'); if (ex) ch.push('🏅 업적·예측 <b>+' + won(ex) + '</b>');
    var sk = stKey(L); if (setPush.k === sk) return; setPush.k = sk;   // settle-one-v1: the same 정산 never queued twice (FM's talk screen after FT)
    stMark(L, false); L.seen = 1; fcSave(true);
    Y.pmPush({ kind: 'settle', opp: String(L.opp || ''), tot: won(tot), chips: ch, line: R + ' ' + stLine(L) + ' · 지갑 ' + won(shWallet()), html: settleHtml(L), done: function () { stMark(L, true); } }); }
  function setShow(on) { if (on) needStyles(); var el = document.getElementById('ysk-settle'), L = lastSet(); if (on && L && repOn() && host.FC && host.FC.rep && L.id === host.FC.rep.id) on = false;   /* replay-v2: not the first play's card again */
    if (!on || !L) { if (el) { el.remove(); if (L) stMark(L, true); if (Y.pmWaiting && Y.pmWaiting() && !Y.pmBase) Y.pmBase = (Y.pmN ? Y.pmN() : 0) + 1; } return; } stMark(L, false); /* pm-flow-v2 */ if (!el) { el = document.createElement('div'); el.id = 'ysk-settle'; document.body.appendChild(el); } el.innerHTML = settleHtml(L);
    settleBar(el); L.seen = 1; fcSave(true); }
  var FRESH_AT = 0;
  function fcFresh() { var now = Date.now(); if (now - FRESH_AT < 3000 || !host.FC || !host.FC_KEY) return; FRESH_AT = now;
    try { var sh = shopShared(), o = Y.loadJson(sh ? SHOP_ALL : host.FC_KEY, null), sl = o && (sh ? o : o.shop) && (sh ? o : o.shop).last, cl = host.FC.shop && host.FC.shop.last;
      if (sl && sl.at && (!cl || sl.at > (cl.at || 0))) fcLoad(Y.state && Y.state.data); } catch (e) { } }
  if (!IS_OV) setInterval(function () { try {
    var d = Y.state && Y.state.data, m = d && d.liveMatch && d.liveMatch.match, ft = !!(m && (m.done || (host.C && host.C.over && host.C.settled))), el = document.getElementById('ysk-settle');
    if (m && m.live && !ft) return; fcSync(d); if (QUIET) potPay(); if (Date.now() - host.RS_AT > 30000) { host.RS_AT = Date.now(); resSync(d); }   /* fc-runs-v1 */ fcFresh(); try { if (host.C && host.C.over && !host.C.settled && !host.C.lost && host.C.snap && host.C.snap.min >= 85) { if (!host.C.netAt) host.C.netAt = Date.now(); else if (!host.C.netDone && Date.now() - host.C.netAt > 30000) { host.C.netDone = 1; FRESH_AT = 0; fcFresh(); if (host.C && !host.C.settled) { fcLog('settle: safety net ' + host.C.id + ' (lead ' + (host.LEAD ? 'here' : 'other') + ')'); if (host.C.pso && host.C.snap && !host.C.snap.pso) host.C.snap.pso = host.C.pso; econSettle(host.C.snap); fcSave(true); } } } } catch (e) { Y.diag('fanchat', e); }     try { settleBar(); } catch (e) { } var L = lastSet(); if (!L) return; if (stOther(L, d)) { if (el) el.remove(); return; }   // wallet-v3: never another club (st-club-v2: also when the 정산 kept no club name)'s result
    var talk = !!(m && m.live && m.overview === 'False' && m.highlight === 'False' && m.playing === 'False');
    if (talk) { if (el) { el.remove(); ST_WAIT = 1; } return; }
    if (QUIET) return;   // yc-quiet-v1: no 정산 pop-up (🧾 in the shop still opens the last one)
    if ((!stSeen(L) || (ST_WAIT && !stClosed(L))) && Date.now() - L.at < 6 * 3600000 && !el && !host.SH_OPEN && !document.hidden && !document.querySelector('.celebrate,.tw-ov:not(.mon-ov)')) { if (Y.pmHome && !Y.pmHome()) { L.pend = 1; return; } ST_WAIT = 0; L.wait = 0; L.pend = 0; if (Y.pmStyle && Y.pmPush && Y.pmStyle() === 'sum') setPush(L); else setShow(true); }
  } catch (e) { } }, 1500);
  document.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('[data-yclog]'); if (!b) return; e.preventDefault(); Y.loadMod('ycoinlog', function () { try { Y.mods.ycoinlog.open(); } catch (er) { } }); });
  document.addEventListener('click', function (e) { var t = e.target && e.target.closest ? e.target.closest('[data-ystshop],[data-ystx],[data-ystopen]') : null; if (!t) return; if (t.hasAttribute('data-ystopen')) { setShow(true); return; } setShow(false); if (t.hasAttribute('data-ystshop')) { SH_UI.cat = 'all'; shOpen(true); } });
  // Worn items and overlay synchronisation.
  function shApply() {
    var b = document.body; if (!b || !host.FC) return;
    var keep = (b.className || '').split(/\s+/).filter(function (k) { return k && (k.indexOf('ysk-') !== 0 || k.indexOf('ysk-ovset-') === 0 || IS_OV && /^ysk-(ovchat|ovnick|ovtop|ovgoal|ovpred|ovbadge|cap|lv[23])-/.test(k)); });
    ['chat', 'goal', 'sb', 'pitch', 'rt', 'flow', 'alert', 'bg', 'mascot', 'nick', 'boost', 'dth', 'ltb', 'engr', 'album', 'ccase', 'paper', 'troom'].concat(WIDGET_CATS).forEach(function (c) { var v = shEq(c); if (v && v !== 'base') { keep.push('ysk-' + c + '-' + v); if (SH_NEW[c]) shNewCss(); } });
    seaSync(); var ovp = [], LVX = (shop() || {}).x3 && shop().x3.lv || {}; OVP_CATS.concat(OVP_X).forEach(function (c) { var v = shEq(c); if (v && v !== 'base') { var ov = OVP_CATS.indexOf(c) >= 0; keep.push('ysk-' + c + '-' + v); if (ov) ovp.push(c + '-' + v);
      if (seaId(v)) { keep.push('ysk-' + c + '-sea'); if (ov) ovp.push(c + '-sea'); }   // sea-ed-v1
      var lv = !host.SH_PRE && LV_CATS.indexOf(c) >= 0 && shOwn(c, v) ? +LVX[c + '.' + v] || 0 : 0; if (lv >= 2) { keep.push('ysk-lv' + lv + '-' + c); if (ov) ovp.push('lv' + lv + '-' + c); } } });   // ovlv-v1 부품 다듬기
    if (/^(press|l3)$/.test(shEq('cap') || '')) ovp.push('cap-' + shEq('cap'));   // ov-parts-v1
    if (keep.some(function (k) { return /^ysk-/.test(k); })) needStyles();
    if (keep.some(function (k) { return SH4[k.slice(4)]; })) sh4Css();   // shop-new-20: lazy v6-shop4.css, only while a round-4 look is worn
    if (ovp.length || OVP_X.some(function (c) { var v = shEq(c); return v && v !== 'base'; })) { ovpCss(); try { if (YG.ovClubVars) YG.ovClubVars(1); } catch (e) { } }
    if (keep.some(function (k) { return /^ysk-q15-(?!base$)/.test(k); }) && !document.getElementById('q15Css')) { try { var lq = document.createElement('link'); lq.id = 'q15Css'; lq.rel = 'stylesheet'; lq.href = '/v6-q15.css?b=' + encodeURIComponent(window.BUILD_TAG || ''); document.head.appendChild(lq); } catch (e) { } }   // q15-v2: lazy, only while a 15분 패널 look is worn
    if (!IS_OV) { try { var ovs = ovp.join(' '); if ((localStorage.getItem('yagobi.ovparts') || '') !== ovs) localStorage.setItem('yagobi.ovparts', ovs); } catch (e) { } x3Mirror(); }
    var cr = shEq('crown'); if (cr && cr !== 'base') { keep.push('ysk-crown'); keep.push('ysk-crown-' + cr); }
    var fl = shEq('flag'), fit = fl && fl !== 'base' ? shItem('flag', fl) : null, FS = FLAG_ST;
    if (fit) keep.push('ysk-flag-' + (FS[fl] || 'cloth'));
    try { var cs0 = (host.C && host.C.ctx && host.C.ctx.cs) || (Y.myTeamName && Y.state && Y.state.data ? Y.myTeamName(Y.state.data) : '') || '우리 팀'; document.documentElement.style.setProperty('--ysk-flag', fit ? JSON.stringify(String(fit[3]).replace(/\{c\}/g, cs0)) : '""'); } catch (e) { }
    keep = keep.filter(function (k, i) { return keep.indexOf(k) === i; });   // ov-parts-v1: an overlay page keeps its synced part classes and the loop adds them again
    var nc = keep.join(' '); if (b.className !== nc) { b.className = nc; try { window.dispatchEvent(new CustomEvent('yagobi:skins')); } catch (e) { } } shCrown(); shMascot();
    SK_CLS = keep.filter(function (k) { return k.indexOf('ysk-') === 0 && k.indexOf('ysk-ovset-') !== 0; }); skWatch();
    // 🗣️ 말투 팩: the 비서 settings unlock what was bought; wearing one sets the 비서's tone once
    if (!IS_OV) { try { var sv = shop() || {}, tones = Object.keys(sv.own || {}).filter(function (k) { return k.indexOf('voice.') === 0; }).map(function (k) { return k.slice(6); }), tj = JSON.stringify(tones); if (localStorage.getItem('yagobi.tones') !== tj) localStorage.setItem('yagobi.tones', tj);
      var ve = (sv.eq && sv.eq.voice) || 'base'; if (VOICE_LAST == null) VOICE_LAST = ve; else if (ve !== VOICE_LAST) { VOICE_LAST = ve; if (ve !== 'base') { var cc = JSON.parse(localStorage.getItem('yagobi.coach') || '{}'); cc.tone = ve; localStorage.setItem('yagobi.coach', JSON.stringify(cc)); } } } catch (e) { } }
    // 🗨️ the 비서 caption is its own window: it reads this key every second (the preview shows there too)
    if (!IS_OV) { try { var cs = shEq('cap') || 'base'; if (localStorage.getItem('yagobi.capskin') !== cs) localStorage.setItem('yagobi.capskin', cs); } catch (e) { } }
    // 📺 중계 세트 (ovset-v1): the overlay pages read this key and wear body class ysk-ovset-<id> ('' = none)
    if (!IS_OV) { try { var ov0 = shEq('ovset'); ov0 = ov0 && ov0 !== 'base' ? ov0 : ''; if ((localStorage.getItem('yagobi.ovset') || '') !== ov0) localStorage.setItem('yagobi.ovset', ov0); } catch (e) { } }
    // 🖼️ 비서 액자 and ⚽ 골 대사 (read by the 비서 side; a try-on shows there too)
    if (!IS_OV) { try { var fr0 = shEq('frame') || 'base'; if (localStorage.getItem('yagobi.coframe') !== fr0) localStorage.setItem('yagobi.coframe', fr0);
      var gp = shOwn('gpack', 'gpack') || (host.SH_PRE && host.SH_PRE.gpack === 'gpack') ? '1' : '0'; if (localStorage.getItem('yagobi.gpack') !== gp) localStorage.setItem('yagobi.gpack', gp);
      // 🎧 말투 팩 맛보기: trying a locked pack once lends it for 3 matches
      var pv = host.SH_PRE && host.SH_PRE.voice, sv2 = shop(); if (pv && pv !== 'base' && sv2 && !shOwn('voice', pv)) { sv2.tried = sv2.tried || {}; if (!sv2.tried[pv]) { sv2.tried[pv] = Date.now(); localStorage.setItem('yagobi.tonetrial', JSON.stringify({ tone: pv, left: 3 })); fcSave(true); } } } catch (e) { } }
  }
  function shMascot() { var v = shEq('mascot'), it = v && v !== 'base' ? shItem('mascot', v) : null; document.documentElement.style.setProperty('--ysk-masc', it ? '"' + it[3] + '"' : '""'); }
  var CROWN_OBS = null;
  function shCrown() {
    var on = document.body.classList.contains('ysk-crown');
    var rows = document.querySelectorAll('.mtc-live.full .mtc-c-men .mtc-man'), best = null, bv = -1;
    [].forEach.call(rows, function (r) { var t = r.querySelector('.rt'), v = t ? parseFloat(t.textContent) : NaN; if (!isNaN(v) && v > bv && !r.classList.contains('off')) { bv = v; best = r; } });
    [].forEach.call(rows, function (r) { var want = on && r === best; if (r.classList.contains('ysk-mvp') !== want) r.classList.toggle('ysk-mvp', want); });
    if (on && !CROWN_OBS && window.MutationObserver) { var q = 0; CROWN_OBS = new MutationObserver(function () { if (q) return; q = 1; Promise.resolve().then(function () { q = 0; shCrown(); }); }); CROWN_OBS.observe(document.body, { childList: true, subtree: true, characterData: true }); }
    if (!on && CROWN_OBS) { CROWN_OBS.disconnect(); CROWN_OBS = null; }
  }
  var ACX = null;
  function shSound(kind) {
    var s = shop(); if (!s || !s.snd || !kind || kind === 'base') return; if (Y.muted && Y.muted(/^h-/.test(kind) ? 'goal' : 'alert')) return;   // mute-all-v1
    try {
      ACX = ACX || new (window.AudioContext || window.webkitAudioContext)(); if (ACX.state === 'suspended') ACX.resume();
      var t0 = ACX.currentTime + 0.02, out = ACX.createGain(); out.gain.value = 0.13; out.connect(ACX.destination);
      var tone = function (f, at, dur, type, f2, vol) { var o = ACX.createOscillator(), g = ACX.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, at); if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + dur); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol || 1, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); o.connect(g); g.connect(out); o.start(at); o.stop(at + dur + 0.05); };
      var noise = function (at, dur, vol, hp) { var n = ACX.createBufferSource(), buf = ACX.createBuffer(1, Math.floor(ACX.sampleRate * dur), ACX.sampleRate), dt = buf.getChannelData(0); for (var i = 0; i < dt.length; i++) dt[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / dt.length); var g = ACX.createGain(); g.gain.value = vol || 0.6; var f = ACX.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = hp || 900; f.Q.value = 0.6; n.buffer = buf; n.connect(f); f.connect(g); g.connect(out); n.start(at); };
      if (kind === 'pop') { noise(t0, 0.15, 0.8, 2500); tone(500, t0 + 0.05, 0.25, 'triangle', 1400); tone(1200, t0 + 0.18, 0.2, 'sine', 1800); }
      else if (kind === 'super') { tone(1318, t0, 0.35); tone(1760, t0 + 0.12, 0.45); tone(2637, t0 + 0.24, 0.6); }
      else if (kind === 'retro') { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, t0 + i * 0.075, 0.12, 'square'); }); }
      else if (kind === 'fireworks') { [0, 0.25, 0.45].forEach(function (d0) { tone(300, t0 + d0, 0.22, 'sine', 1500, 0.5); noise(t0 + d0 + 0.22, 0.35, 0.9, 1800); }); }
      else if (kind === 'rocket') { tone(120, t0, 0.9, 'sawtooth', 900, 0.35); noise(t0, 0.9, 0.4, 600); tone(1568, t0 + 0.85, 0.5, 'sine'); }
      else if (kind === 'goldrain') { for (var k = 0; k < 9; k++) tone(1800 + Math.random() * 1600, t0 + k * 0.07, 0.25, 'sine', null, 0.5); tone(784, t0 + 0.7, 0.6, 'triangle'); tone(1175, t0 + 0.7, 0.6, 'triangle'); }
      else if (kind === 'h-horn') { tone(233, t0, 0.9, 'sawtooth', null, 0.5); tone(294, t0, 0.9, 'sawtooth', null, 0.4); }
      else if (kind === 'h-crowd') { noise(t0, 2.2, 1, 700); noise(t0 + 0.1, 2.0, 0.7, 1500); }
      else if (kind === 'h-fanfare') { [[523, 0], [523, 0.12], [523, 0.24], [784, 0.36], [659, 0.6], [784, 0.72], [1047, 0.9]].forEach(function (n) { tone(n[0], t0 + n[1], 0.18, 'square', null, 0.6); }); }
      else if (kind === 'h-bells') { [1047, 1319, 1568, 2093].forEach(function (f, i) { tone(f, t0 + i * 0.18, 1.2, 'sine', null, 0.7); tone(f * 2.01, t0 + i * 0.18, 0.6, 'sine', null, 0.2); }); }
      else if (kind === 'h-orch') { [[262, 330, 392], [349, 440, 523], [392, 494, 587], [523, 659, 784]].forEach(function (ch, i) { ch.forEach(function (f) { tone(f, t0 + i * 0.32, i === 3 ? 1.4 : 0.34, 'triangle', null, 0.45); tone(f / 2, t0 + i * 0.32, i === 3 ? 1.4 : 0.34, 'sawtooth', null, 0.12); }); }); }
      else if (kind === 'myst') { tone(60, t0, 1.2, 'sine', 30, 1); noise(t0, 0.3, 1, 4000); for (var z = 0; z < 16; z++) tone(800 + z * 220, t0 + 0.15 + z * 0.045, 0.5, 'sine', null, 0.3); [523, 659, 784, 1047, 1319].forEach(function (f) { tone(f, t0 + 0.9, 2.0, 'triangle', null, 0.3); tone(f * 1.005, t0 + 0.9, 2.0, 'sine', null, 0.2); }); }
      else if (kind === 'h-myst') { noise(t0, 3.2, 1, 700); noise(t0 + 0.2, 3.0, 0.7, 1600); [[392, 494, 587, 784], [440, 554, 659, 880], [523, 659, 784, 1047]].forEach(function (ch, i) { ch.forEach(function (f) { tone(f, t0 + i * 0.7, i === 2 ? 2.2 : 0.75, 'triangle', null, 0.3); tone(f / 2, t0 + i * 0.7, i === 2 ? 2.2 : 0.75, 'sawtooth', null, 0.1); }); }); [0, 0.35, 0.7, 1.05, 1.4].forEach(function (d0) { tone(75, t0 + d0, 0.3, 'sine', 38, 1); }); for (var z2 = 0; z2 < 3; z2++) { tone(300, t0 + 1.6 + z2 * 0.35, 0.22, 'sine', 1500, 0.4); noise(t0 + 1.82 + z2 * 0.35, 0.4, 0.8, 1800); } }
      else if (kind === 'bubble') { tone(880, t0, 0.12, 'sine', 1320, 0.7); tone(1320, t0 + 0.1, 0.18, 'sine', null, 0.5); }
      else if (kind === 'ticket') { tone(1046, t0, 0.15, 'triangle'); tone(1568, t0 + 0.13, 0.3, 'triangle'); }
      else if (kind === 'neon') { [659, 880, 1175, 1760].forEach(function (f, i) { tone(f, t0 + i * 0.06, 0.18, 'sawtooth', null, 0.35); }); }
      else if (kind === 'confetti') { noise(t0, 0.18, 0.9, 3000); [784, 988, 1175, 1568].forEach(function (f, i) { tone(f, t0 + 0.1 + i * 0.05, 0.25, 'triangle', null, 0.5); }); noise(t0 + 0.3, 0.6, 0.4, 5000); }
      else if (kind === 'trophy') { [[523, 0], [659, 0.15], [784, 0.3], [1047, 0.45]].forEach(function (n) { tone(n[0], t0 + n[1], 0.3, 'square', null, 0.4); tone(n[0] / 2, t0 + n[1], 0.3, 'triangle', null, 0.4); }); [1047, 1319, 1568].forEach(function (f) { tone(f, t0 + 0.65, 1.1, 'triangle', null, 0.4); }); noise(t0 + 0.6, 1.4, 0.5, 900); }
      else if (kind === 'meteor') { noise(t0, 1.1, 0.7, 400); tone(2400, t0, 1.0, 'sine', 300, 0.35); for (var q = 0; q < 12; q++) tone(1400 + q * 160, t0 + 0.9 + q * 0.06, 0.4, 'sine', null, 0.35); tone(523, t0 + 1.0, 1.4, 'triangle', null, 0.5); tone(784, t0 + 1.0, 1.4, 'triangle', null, 0.4); }
      else if (kind === 'h-airhorn') { tone(415, t0, 0.35, 'sawtooth', null, 0.6); tone(415, t0 + 0.45, 0.35, 'sawtooth', null, 0.6); tone(415, t0 + 0.9, 0.8, 'sawtooth', null, 0.6); }
      else if (kind === 'h-drum') { [0, 0.22, 0.44, 0.88, 1.1, 1.32].forEach(function (d0, i) { tone(i % 3 === 2 ? 70 : 95, t0 + d0, 0.22, 'sine', 45, 1); noise(t0 + d0, 0.08, 0.5, 200); }); noise(t0 + 1.5, 1.2, 0.8, 800); }
      else if (kind === 'h-choir') { [[392, 494, 587], [440, 523, 659], [494, 587, 740], [587, 740, 880]].forEach(function (ch, i) { ch.forEach(function (f) { tone(f, t0 + i * 0.45, 0.5, 'triangle', null, 0.3); tone(f * 1.003, t0 + i * 0.45, 0.5, 'sine', null, 0.25); }); }); noise(t0, 2.0, 0.55, 700); }
      else if (kind === 'h-anthem') { [[392, 0], [392, 0.2], [523, 0.4], [659, 0.8], [523, 1.0], [784, 1.2], [1047, 1.6]].forEach(function (n) { tone(n[0], t0 + n[1], 0.36, 'square', null, 0.35); tone(n[0] / 2, t0 + n[1], 0.36, 'sawtooth', null, 0.15); }); [[523, 659, 784, 1047]].forEach(function (ch) { ch.forEach(function (f) { tone(f, t0 + 2.0, 1.6, 'triangle', null, 0.35); }); }); noise(t0 + 1.9, 2.4, 0.9, 700); noise(t0 + 2.0, 2.2, 0.6, 1500); [0, 0.3].forEach(function (d0) { tone(80, t0 + 2.0 + d0, 0.3, 'sine', 40, 1); }); }
    } catch (e) { }
  }
  function shGoal() { var h = shEq('horn'); if (h && h !== 'base') shSound('h-' + h); }
  var VOICE_SAMPLE = { caster: '자, 전반 끝났습니다! 점유율 57%, 경기를 쥐고 있어요. 이대로 밀어붙이면 됩니다.', busan: '감독님, 전반 괜찮았다 아이가. 쫌만 더 밀어보이소.', butler: '감독님, 전반은 무난히 마무리되었습니다. 후반 준비를 도와드리겠습니다.', idol: '감독님 전반 너무 잘했어요! 팬들 반응 대박이에요 ✨', cold: '전반 xG 1.16 대 0.60. 경기 내용은 우리 쪽이 확실히 앞섭니다.', sage: '공은 둥글고 흐름은 돌아온다. 서두르지 마라, 후반은 우리 것이다.' };
  var SH_DEMO = { alert: '▶ 알림 띄워 보기', goal: '▶ 골 장면 보기', entry: '▶ 입장 보기', emote: '▶ 채팅에 써 보기', horn: '▶ 다시 듣기', sbst: '🔊 골 소리 듣기' };
  function shDemo(c, id) {
    var now = Date.now(), it = shItem(c, id);
    if (c === 'horn') { shSound('h-' + id); return; }
    if (c === 'goal') {
      var m = Y.state && Y.state.data && Y.state.data.liveMatch && Y.state.data.liveMatch.match; if (!m || !m.live) return false;
      var G = Y.state.sbxG || (Y.state.sbxG = {}), gk = String(m.home) + '|' + String(m.away) + '|' + String(m.date || ''), o = G[gk] || (G[gk] = { h: +m.hs || 0, a: +m['as'] || 0 });
      o.side = 'h'; o.until = now + 6000; shGoal(); if (Y.rerender) Y.rerender(); setTimeout(function () { if (Y.rerender) Y.rerender(); }, 6200); return true;
    }
    if (!host.C) return false;
    var w = pickChatter('jjin') || pickChatter('crowd'); if (!w) return false;
    if (c === 'alert') { var don = Math.max(1000, Math.round(30000 * econScale() / 1000) * 1000); host.C.alq = host.C.alq || []; host.C.alq.unshift({ who: w, don: don, html: '미리보기 알림이에요 (진짜로 들어온 코인 아님)', at: now, demo: 1 }); host.C.alShown = -1; }
    else if (c === 'entry') { var t = entTxt(id, '💜 열혈팬', w.nick); host.C.msgs.push({ sys: 'ent ent-' + id, html: t, at: now, t: host.C.snap ? host.C.snap.min : 0, id: host.C.mid = (host.C.mid || 0) + 1 }); }
    else if (c === 'emote' && it) { [].concat(it[3]).slice(0, 2).forEach(function (e, k) { var ww = k ? (pickChatter('crowd') || w) : w; host.C.msgs.push({ who: ww, html: (k ? 'ㅋㅋㅋ' : '가자') + shEmoHtml(e), at: now, t: host.C.snap ? host.C.snap.min : 0, id: host.C.mid = (host.C.mid || 0) + 1 }); }); }
    else return false;
    feed(); paint(); return true;
  }
  function shEntry(w) {
    var e = shEq('entry'); if (!e || e === 'base' || !w || w.staff || !host.C) return; var tr = tierOf(w); if (!tr) return;
    host.C.entered = host.C.entered || {}; if (host.C.entered[w.nick]) return; host.C.entered[w.nick] = 1;
    var t = entTxt(e, tr[0] + (e === 'royal' || e === 'legend' || e === 'myst' ? ' ' + tr[1] : ''), w.nick);
    host.C.msgs.push({ sys: 'ent ent-' + e, html: t, at: Date.now(), t: host.C.snap ? host.C.snap.min : 0, id: host.C.mid = (host.C.mid || 0) + 1 });
  }
  function shBuy(c, id) {
    var s = shop(), it = shItem(c, id), pr = shPrice(c, id); if (!s || !it || shOwn(c, id)) return false; if (shSecret(c, id) && !shSecOpen(c)) return false; if (shWallet() < pr) return false; if (it[4] && !shReqOk(it[4])) return false;
    s.spent += pr; s.own[c + '.' + id] = 1; s.paid = s.paid || {}; s.paid[c + '.' + id] = [pr, Date.now()]; /* v522x refund */ if (!shCat(c).multi) s.eq[c] = id; if (s.wish) delete s.wish[c + '.' + id]; s.rev = Date.now(); fcSave(true); return true;   // shop-tidy-v2b: every buy path marks the shop newer
  }
  function shSetPrice(st) { var p = 0; Object.keys(st[2]).forEach(function (c) { if (!shOwn(c, st[2][c])) p += shItem(c, st[2][c])[2]; }); return Math.round(p * 0.8 / 1000) * 1000; }
  function shWait(price) { var need = price - shWallet(); if (need <= 0) return ''; var n = Math.ceil(need / shPerMatch()); return n <= 1 ? '다음 경기면 살 수 있어요' : n < 50 ? '약 ' + n + '경기 뒤' : '약 ' + (Math.round(n / 50 * 10) / 10) + '시즌 뒤'; }
  var PRED_L = { w: '승', d: '무', l: '패' };
  function predInfo() {
    var d = Y.state && Y.state.data, m = d && d.liveMatch && d.liveMatch.match; if (!d || !m || !host.C) return null;
    var K = econComp(m.comp, m.stage); if (K.f <= 0.3) return { fr: 1 };
    var T = d.table || [], me = T.filter(function (r) { return r.mine; })[0], oppN = String(host.C.ctx.os || ''), op = T.filter(function (r) { return !r.mine && (r.team === m.home || r.team === m.away || shortName(r.team) === oppN); })[0];
    var size = T.length || 20, diff = me && op ? op.pos - me.pos : 0, home = me ? (m.home === me.team || shortName(m.home) === host.C.ctx.cs) : true;
    var pW = Math.max(0.12, Math.min(0.78, 0.40 + (home ? 0.06 : -0.04) + diff / size * 0.4)), pD = Math.max(0.16, 0.28 - Math.abs(pW - 0.42) * 0.2), pL = Math.max(0.08, 1 - pW - pD);
    var od = function (p) { return Math.max(1.15, Math.round(0.97 / p * 20) / 20); }; host.C.pW = pW; host.C.home = home;
    var big = K.rlab ? K.rlab : K.f >= 1.4 ? K.lab : me && op && Math.abs(op.pos - me.pos) <= 3 && K.f === 1 ? '순위 라이벌 (' + op.pos + '위)' : host.C.econ && host.C.econ.parts && host.C.econ.parts.some(function (p) { return p && p[0] === '시즌 막판'; }) ? '시즌 막판' : '';
    var cap = QUIET ? ybCap() : Math.max(20000, Math.round(shPerMatch() * (big ? 1 : 0.5) / 1000) * 1000);   // yb-nolimit-v1: half the wallet
    if (!host.C.poll) { var a = pW * 100 + 14 + rint(-5, 5), b = pD * 100 + rint(-3, 3), c = Math.max(3, pL * 100 - 10 + rint(-4, 4)), t = a + b + c; host.C.poll = { w: Math.round(a / t * 100), d: Math.round(b / t * 100) }; host.C.poll.l = 100 - host.C.poll.w - host.C.poll.d; }
    return { o: { w: od(pW), d: od(pD), l: Math.min(1.6, od(pL)) }, big: big, cap: cap, capL: QUIET ? Math.max(Math.min(10000, cap), Math.round(cap * 0.25 / 1000) * 1000) : Math.max(10000, Math.round(cap * 0.25 / 1000) * 1000), poll: host.C.poll };
  }
  function predOpen() { if (!cfg().pred || noPay() || (host.C && host.C.rep)) return false;     return !!(host.C && !host.C.over && host.C.snap && (host.C.snap.min || 0) <= 10 && !host.C.snap.us && !host.C.snap.ts); }
  function predBet() { var s = shop(); return s && s.bet && host.C && s.bet.id === host.C.id ? s.bet : null; }
  function predHtml() { if (QUIET) return dpHtml();
    var P = predInfo(); if (!P) return ''; if (P.fr) return '<div class="fc-pred off">🎯 친선 경기는 승부 예측이 없어요</div>';
    var b = predBet(), open = predOpen(), U = host.C.pp || (host.C.pp = { pick: '', amt: 0 }), cap = Math.min(U.pick === 'l' ? P.capL : P.cap, shWallet());
    var hd = '<div class="fp-hd"><b>🎯 승부 예측</b>' + (P.big ? '<em class="fp-big">🔥 ' + esc(P.big) + ' · 한도 2배</em>' : '') + '<small>' + (open ? '10분까지 (골 나면 마감)' : '마감') + '</small></div>';
    var opts = '<div class="fp-opts">' + ['w', 'd', 'l'].map(function (k) { var on = b ? b.pick === k : U.pick === k; return '<button type="button" class="fp-o' + (on ? ' on' : '') + '" data-fcpred="' + k + '"' + (b || !open ? ' disabled' : '') + '><b>' + esc(k === 'w' ? host.C.ctx.cs + ' 승' : k === 'd' ? '무승부' : host.C.ctx.os + ' 승') + '</b><em>×' + P.o[k].toFixed(2) + '</em><small>팬 ' + P.poll[k] + '%</small><u style="width:' + P.poll[k] + '%"></u></button>'; }).join('') + '</div>';
    if (b) return '<div class="fc-pred">' + hd + opts + '<div class="fp-my">내 예측 <b>' + PRED_L[b.pick] + '</b> · ' + won(b.amt) + ' → 맞히면 <em>' + won(Math.round(b.amt * b.odds / 1000) * 1000) + '</em>' + (open ? '<button type="button" class="ghost" data-fcbetx="1">취소</button>' : '') + '</div></div>';
    if (!open) return '<div class="fc-pred">' + hd + opts + '</div>';
    var chips = [0.25, 0.5, 1].map(function (f) { var v = Math.max(1000, Math.floor(cap * f / 1000) * 1000); return '<button type="button" class="fp-a' + (U.amt === v ? ' on' : '') + '" data-fcamt="' + v + '"' + (cap < 100 ? ' disabled' : '') + '>' + won(v) + '</button>'; }).join('');
    var ok = U.pick && U.amt > 0 && U.amt <= cap;
    return '<div class="fc-pred">' + hd + opts + '<div class="fp-am"><span>걸 금액 <small>한도 ' + won(U.pick === 'l' ? P.capL : P.cap) + (U.pick === 'l' ? ' · 상대 승은 1/4, 배당 최대 ×1.6' : '') + '</small></span><div>' + chips + '</div></div><button type="button" class="primary fp-go" data-fcbet="1"' + (ok ? '' : ' disabled') + '>' + (ok ? PRED_L[U.pick] + '에 ' + won(U.amt) + ' 걸기' : '결과와 금액을 골라 주세요') + '</button></div>';
  }
  function predPlace() {
    var s = shop(), P = predInfo(), U = host.C && host.C.pp; if (!s || !P || P.fr || !U || !U.pick || !predOpen() || predBet()) return;
    var amt = Math.min(U.amt, U.pick === 'l' ? P.capL : P.cap, shWallet()); if (amt < 100 && !(QUIET && U.sc)) return; if (amt < 100) amt = 0;
    s.spent += amt; s.bet = { id: host.C.id, pick: U.pick, amt: amt, odds: P.o[U.pick], at: Date.now(), sc: QUIET && U.sc ? U.sc.slice() : undefined }; s.rev = Date.now(); fcSave(true);
    if (QUIET) { dpPlaced(U, amt, P); return; }
    var n = host.C.ctx.cs, big = amt >= P.cap * 0.9;
    var lines = U.pick === 'w' ? ['감독님 ' + n + ' 승에 걸었다 ㅋㅋ', '감독이 자기 팀에 거는 거 국룰', '믿습니다 감독님', big ? '한도 꽉 채웠네 ㄷㄷ' : '소신 배팅 ㅋㅋ'] : U.pick === 'd' ? ['무승부?? 감독님 현실주의자네', 'ㅋㅋㅋ 무에 거는 감독', '실리 축구 가나'] : ['감독님 상대 승에 걸었어 ㅋㅋㅋㅋ', '이거 승부조작 아님? ㅋㅋ', '보험 들었네 ㅋㅋㅋ', '감독이 지는 데 건다고??'];
    lines.forEach(function (tx, i) { var w = pickChatter(i === 1 && U.pick === 'l' ? 'troll' : i % 2 ? 'crowd' : 'jjin') || pickChatter('crowd'); if (w) host.C.q.push({ at: Date.now() + 600 + i * rint(500, 1100), who: w, tpl: tx, x: {}, echo: 1 }); });
    host.C.q.sort(function (a, b) { return a.at - b.at; });
  }
  function predCancel() { var s = shop(), b = predBet(); if (!b || !predOpen()) return; s.spent = Math.max(0, s.spent - b.amt); delete s.bet; s.rev = Date.now(); fcSave(true); }
  function predRefund() { var s = shop(); if (s && s.bet && host.C && s.bet.id !== host.C.id) { s.spent = Math.max(0, s.spent - s.bet.amt); delete s.bet; s.rev = Date.now(); fcSave(true); } }
  function predSettle(sn) {
    if (noPay()) return;
    if (QUIET) { dpSettle(sn); return; }
    var s = shop(), b = predBet(); if (!b) return; var res = sn.us > sn.ts ? 'w' : sn.us < sn.ts ? 'l' : 'd', st = achSt();
    s.betLog = s.betLog || []; s.betLog.unshift({ day: String(host.C.id || '').split('|')[0].slice(0, 10), opp: host.C.ctx.os, pick: b.pick, amt: b.amt, odds: b.odds, res: res }); if (s.betLog.length > 20) s.betLog.length = 20; delete s.bet; s.rev = Date.now();
    if (res !== b.pick) coinPick('승부 예측',PRED_L[b.pick],b.amt,b.amt,false,'result/'+host.C.id,-1);
    if (res === b.pick) { var pay = Math.round(b.amt * b.odds / 1000) * 1000; s.earned += pay; coinPick('승부 예측',PRED_L[b.pick],b.amt,pay,true,'result/'+host.C.id,-1); st.predRun = (st.predRun || 0) + 1; achAdd('predw', 1); if (st.predRun >= 3) achHidden('oracle');
      sys('mod', '🎯 예측 적중! ' + PRED_L[b.pick] + ' ×' + b.odds.toFixed(2) + ' · +' + won(pay), { raw: 1 }, 3000);
      ['예측 적중 ㄷㄷ', '감독님 촉 미쳤다', '돗자리 까세요 ㅋㅋ', '역시 감독님'].forEach(function (tx, i) { var w = pickChatter(i % 2 ? 'crowd' : 'jjin'); if (w) host.C.q.push({ at: Date.now() + 4000 + i * 900, who: w, tpl: tx, x: {}, echo: 1 }); }); }
    else { st.predRun = 0; sys('mod', '🎯 예측 실패 · ' + PRED_L[b.pick] + '에 건 ' + won(b.amt) + '은 날아갔어요', { raw: 1 }, 3000);
      ['ㅋㅋㅋ 예측 실패', '감독님 코인 증발 ㅋㅋㅋ', '다음엔 맞히실 거예요', '베팅은 하는 거 아님 ㅋㅋ'].forEach(function (tx, i) { var w = pickChatter(i === 1 ? 'troll' : 'crowd') || pickChatter('crowd'); if (w) host.C.q.push({ at: Date.now() + 4000 + i * 900, who: w, tpl: tx, x: {}, echo: 1 }); }); }
    host.C.q.sort(function (a, c) { return a.at - c.at; });
  }
  function dpRes(sc) { return sc[0] > sc[1] ? 'w' : sc[0] < sc[1] ? 'l' : 'd'; }
  function dpScore(k) { var U = host.C.pp || (host.C.pp = { pick: '', amt: 0 }), sc = U.sc ? U.sc.slice() : [0, 0];
    var i = k.charAt(0) === 'u' ? 0 : 1; if (k !== 'set') sc[i] = Math.max(0, Math.min(9, sc[i] + (k.charAt(1) === '+' ? 1 : -1))); U.sc = sc; U.pick = dpRes(sc); }
  function dpHtml() {
    var P = predInfo(); if (!P) return ''; if (P.fr) return '<div class="fc-pred off">🎯 친선 경기는 승부 예측이 없어요</div>';
    if (!cfg().pred) return '<div class="fc-pred off">🎯 승부 예측·YagoBet은 꺼져 있어요 (⚙ 설정에서 켜요)</div>';
    if (host.C.rep || noPay()) return '<div class="fc-pred off">🎯 ' + (host.C.rep || repOn() ? '다시 하는 경기는' : '지난 세이브 보기에서는') + ' 승부 예측이 없어요</div>';
    var b = predBet(), open = predOpen(), U = host.C.pp || (host.C.pp = { pick: '', amt: 0 }), cap = Math.min(U.pick === 'l' ? P.capL : P.cap, shWallet()), L = plGet(), rk = L ? plRank(L) : null, me = rk ? rk.filter(function (r) { return r.me; })[0] : null;
    var hd = '<div class="fp-hd"><b>🎯 승부 예측</b>' + (P.big ? '<em class="fp-big">🔥 ' + esc(P.big) + '</em>' : '') + (me && L.n ? '<em class="fp-big pl">🏆 리그 ' + me.rank + '위</em>' : '') + '<small>' + (open ? '10분까지 (골 나면 마감)' : '마감') + '</small></div>';
    var opts = '<div class="fp-opts">' + ['w', 'd', 'l'].map(function (k) { var on = b ? b.pick === k : U.pick === k; return '<button type="button" class="fp-o' + (on ? ' on' : '') + '" data-fcpred="' + k + '"' + (b || !open ? ' disabled' : '') + '><b>' + esc(k === 'w' ? host.C.ctx.cs + ' 승' : k === 'd' ? '무승부' : host.C.ctx.os + ' 승') + '</b><em>×' + P.o[k].toFixed(2) + '</em><small>팬 ' + P.poll[k] + '%</small><u style="width:' + P.poll[k] + '%"></u></button>'; }).join('') + '</div>';
    var scv = b ? b.sc : U.sc, dis = b || !open ? ' disabled' : '';
    var scr = '<div class="fp-sc"><span>스코어 <small>맞히면 리그 3점 · 승부차기는 무승부</small></span><div><button type="button" data-fcsc="u-"' + dis + '>−</button><b>' + (scv ? scv[0] : '–') + '</b><button type="button" data-fcsc="u+"' + dis + '>+</button><i>:</i><button type="button" data-fcsc="t-"' + dis + '>−</button><b>' + (scv ? scv[1] : '–') + '</b><button type="button" data-fcsc="t+"' + dis + '>+</button></div></div>';
    if (b) return '<div class="fc-pred">' + hd + opts + scr + '<div class="fp-my">내 예측 <b>' + PRED_L[b.pick] + (b.sc ? ' ' + b.sc[0] + '-' + b.sc[1] : '') + '</b> · ' + (b.amt ? won(b.amt) + ' → 맞히면 <em>+' + won(Math.round(b.amt * (b.odds - 1) / 1000) * 1000) + '</em>' : '코인 없이') + (open ? '<button type="button" class="ghost" data-fcbetx="1">취소</button>' : '') + '</div></div>';
    if (!open) return '<div class="fc-pred">' + hd + opts + scr + '</div>';
    var chips = '<button type="button" class="fp-a' + (!U.amt ? ' on' : '') + '" data-fcamt="0">안 걸기</button>' + [0.25, 0.5, 1].map(function (f) { return Math.max(1000, Math.floor(cap * f / 1000) * 1000); }).filter(function (v, i, a) { return a.indexOf(v) === i; }).map(function (v) { return '<button type="button" class="fp-a' + (U.amt === v ? ' on' : '') + '" data-fcamt="' + v + '"' + (cap < 1000 ? ' disabled' : '') + '>' + won(v) + '</button>'; }).join('');
    var ok = U.pick && (U.amt > 0 ? U.amt <= cap : !!U.sc);
    return '<div class="fc-pred">' + hd + opts + scr + '<div class="fp-am"><span>걸 금액 <small>보유 ' + won(shWallet()) + ' · 딴 코인은 바로 지갑으로</small></span><div>' + chips + '</div></div><button type="button" class="primary fp-go" data-fcbet="1"' + (ok ? '' : ' disabled') + '>' + (ok ? (U.amt > 0 ? PRED_L[U.pick] + (U.sc ? ' ' + U.sc[0] + '-' + U.sc[1] : '') + '에 ' + won(U.amt) + ' 걸기' : PRED_L[U.pick] + ' ' + U.sc[0] + '-' + U.sc[1] + ' 예측하기 (코인 없이)') : U.pick && !U.amt ? '코인 없이 하려면 스코어를 골라 주세요' : '결과와 금액을 골라 주세요') + '</button></div>';
  }
  function dpPlaced(U, amt, P) {
    var n = host.C.ctx.cs, big = amt >= P.cap * 0.9, sc = U.sc ? ' ' + U.sc[0] + '-' + U.sc[1] : ''; var said = U.pick + sc; if (host.C.dpSaid === said) return; var chg = !!host.C.dpSaid; host.C.dpSaid = said;
    sys('mod', (chg ? '🎯 예측 변경: ' : '🎯 감독님 예측: ') + esc(PRED_L[U.pick] === '승' ? n + sc + ' 승' : PRED_L[U.pick] === '무' ? '무승부' + sc : host.C.ctx.os + sc + ' 승'), { raw: 1 }, 400);
    if (chg) return;   /* a changed bet gets one corrected line; the fans already reacted once */
    var lines = U.pick === 'w' ? ['감독님 ' + n + ' 승 골랐다 ㅋㅋ', '감독이 자기 팀 고르는 거 국룰', big ? '오늘 크게 걸었네 ㄷㄷ' : '믿습니다 감독님'] : U.pick === 'd' ? ['무승부?? 현실주의자네', 'ㅋㅋㅋ 무 고르는 감독', '실리 축구 가나'] : ['감독님 상대 승 골랐어 ㅋㅋㅋ', '보험 들었네 ㅋㅋㅋ', '감독이 진다고 본다고??'];
    lines.forEach(function (tx, i) { var w = pickChatter(i === 1 && U.pick === 'l' ? 'troll' : i % 2 ? 'crowd' : 'jjin') || pickChatter('crowd'); if (w) host.C.q.push({ at: Date.now() + 1400 + i * rint(600, 1200), who: w, tpl: tx, x: {}, echo: 1 }); });
    evGo('bet', U.pick); host.C.q.sort(function (a, b) { return a.at - b.at; });
  }
  function dpSettle(sn) {
    try { var YX1 = Y.mods && Y.mods.ybx; if (YX1 && host.C && !host.C.rep) YX1.settle(sn); } catch (e) { Y.diag('ybx', e); }   // yb-up-v1: 한 경기 조합 · 다음 골 · 스코어 6 (our game)
    var s = shop(), b = predBet(), res = dpRes([sn.us, sn.ts]), st = achSt();   /* one rule for the bet and the league: the score (90분 + 연장), a shoot-out is a draw */
    if (!cfg().pred && !b) { fcSave(true); return; }   // off-v1b/c: switched off → no league point; a bet kept after its window still settles
    if (cfg().pred) try { plSettle(sn, b); } catch (e) { Y.diag('fanchat', e); }
    if (!s || !b) { fcSave(true); return; }
    var hit = res === b.pick, exact = !!(b.sc && b.sc[0] === sn.us && b.sc[1] === sn.ts);
    s.betLog = s.betLog || []; s.betLog.unshift({ day: String(host.C.id || '').split('|')[0].slice(0, 10), opp: host.C.ctx.os, pick: b.pick, amt: b.amt, odds: b.odds, res: res, sc: b.sc, fs: [sn.us, sn.ts], q: 1 }); if (s.betLog.length > 20) s.betLog.length = 20; delete s.bet; s.rev = Date.now();
    var pw = hit && b.amt ? Math.round(Math.round(b.amt * (b.odds - 1) / 1000) * 1000 / POT_K) : 0; try { if (s.last && s.last.id === host.C.id) s.last.pr = { h: hit ? 1 : 0, x: exact ? 1 : 0, w: pw }; } catch (e) { }   // mr-coin-v1
    if (hit && b.amt) { s.spent = Math.max(0, s.spent - b.amt); ybPay(s, Math.round(pw * POT_K)); }   // yb-nolimit-v1: to the wallet (pr.w keeps the old jar unit for the result line)
    coinPick('승부 예측',PRED_L[b.pick],b.amt,hit?Math.round(pw*POT_K):b.amt,hit,'result/'+host.C.id,-1);
    if (!cfg().pred) { fcSave(true); return; }   // off-v1c (Fable r2): a kept bet settles its coins quietly when switched off
    if (hit) {   /* the stake comes back; the winnings wait in the jar (half of it is paid, so it holds twice the winnings) */
      if (st) { st.predRun = (st.predRun || 0) + 1; achAdd('predw', 1); if (st.predRun >= 3) achHidden('oracle'); }
      sys('mod', '🎯 예측 적중' + (exact ? '! 스코어까지 맞혔어요' : '') + (b.amt ? ' · 딴 코인은 지갑으로' : ''), { raw: 1 }, 3000);
      (exact ? ['스코어까지?? 돗자리 까세요', '감독님 촉 미쳤다', '이건 진짜 예언이다 ㄷㄷ'] : ['예측 적중 ㄷㄷ', '역시 감독님', '감독님 보는 눈 있네']).forEach(function (tx, i) { var w = pickChatter(i % 2 ? 'crowd' : 'jjin'); if (w) host.C.q.push({ at: Date.now() + 4200 + i * 900, who: w, tpl: tx, x: {}, echo: 1 }); }); }
    else { if (st) st.predRun = 0; sys('mod', '🎯 예측 빗나감' + (b.amt ? ' · 건 코인은 날아갔어요' : ''), { raw: 1 }, 3000);
      ['ㅋㅋㅋ 예측 빗나감', '다음엔 맞히실 거예요', '축구는 모르는 거지'].forEach(function (tx, i) { var w = pickChatter(i === 0 ? 'troll' : 'crowd') || pickChatter('crowd'); if (w) host.C.q.push({ at: Date.now() + 4200 + i * 900, who: w, tpl: tx, x: {}, echo: 1 }); }); }
    evGo('betDone', hit); host.C.q.sort(function (a, c) { return a.at - c.at; }); fcSave(true);
  }
  var TT_MAX = 4, TT_ODD = 1e9, TT_SEA = 1e15, TT_K = '|';
  function ybCap() { var w = shWallet(); return Math.min(w, Math.max(300000, Math.floor(w * 0.5 / 1000) * 1000)); }
  function ybNice(v) { var u = v < 100000 ? 10000 : v < 1000000 ? 50000 : 100000; return Math.floor(v / u) * u; }
  function ybCapTx() { var w = shWallet(); return w < 1000 ? '코인이 없어요' : w < 600000 ? '한 장은 ' + won(ybCap()) + '까지' : '한 장은 보유의 절반까지'; }
  function ybChips() { var c = ybCap(), w = shWallet(), L = [10000, ybNice(w * 0.1), ybNice(w * 0.25), c].filter(function (v, i, a) { return v >= 1000 && v <= c && a.indexOf(v) === i; }); return L.sort(function (a, b) { return a - b; }); }
  var YB_FL = 300000, YB_LOW = 300000;
  function ybAnyOpen(s) { var B = s.ybB, N = s.ybN, any = function (m, f) { return !!(m && typeof m === 'object' && Object.keys(m).some(function (k) { return m[k] && f(m[k]); })); };   // Fable: every career's slip, also before mod-ybx loads
    return any(B, function (x) { return !x.done; }) || any(N, function () { return true; }); }
  function ybFloor(d) { if (!host.FC || (host.TIMER && !host.LEAD) || IS_OV && !host.LEAD || noPay() || !QUIET) return; var s = shop(); if (!s) return;
    if ((s.toto && !s.toto.done) || s.bet || ybAnyOpen(s)) return;   // an open slip may still pay
    var day = ttDay(), w = shWallet(); if (!day || s.ybFl === day || w >= YB_LOW) return;
    var add = YB_FL - w; s.earned += add; s.ybFl = day; s.ybFlN = (s.ybFlN || 0) + 1; s.rev = Date.now(); fcSave(true);
    try { if (Y.onNote) Y.onNote('🎁', 'YagoBet 기본 코인', '지갑이 거의 비어서 ' + wonN(YB_FL) + ' ' + CUR.name + '까지 채웠어요 · 게임 속 하루에 한 번, 비어 있을 때만 와요', ''); } catch (e) { } }
  Y.fcFloor = function () { try { ybFloor(Y.state && Y.state.data); } catch (e) { } return Math.round(shWallet() / CUR.per); };
  function ybPay(s, v) { if (!s || !(v > 0)) return; s.earned += v; s.ybE = (s.ybE || 0) + v; }
  function ttGames(d) {
    var T = (d && d.table) || [], R = {}; T.forEach(function (r) { if (r && r.team) R[r.team] = r; });
    var G = ((d && d.liveMatch && d.liveMatch.scores) || []).filter(function (x) { return x && !x.mine && x.home && x.away && x.live && !x.done && R[x.home] && R[x.away]; }).slice(0, 6).map(function (x) {
      var h = R[x.home], a = R[x.away], gl = (+x.hs || 0) + (+x['as'] || 0);
      var tm = String(x.time || '').trim(), mn = /^\d{1,3}(\+\d+)?['′]?$/.test(tm) ? parseInt(tm, 10) : 0; if (!ttGames.lg) { ttGames.lg = 1; try { fcLog('toto: time format ' + JSON.stringify(tm)); } catch (e) { } }   /* only a game clock like 12' counts; a kick-off time ('15:00') is unknown → our own 10' gate */   /* a game that has run past 12' or has a goal can't be picked */
      return { key: x.home + TT_K + x.away, h: x.home, a: x.away, hp: h.pos, ap: a.pos, o: ttOdd3(h, a), gl: gl, mn: mn, shut: gl > 0 || mn > 12, sc: (x.hs == null || x.hs === '' ? '' : (+x.hs || 0) + '-' + (+x['as'] || 0)) };
    });
    return ybDeco(G, String(d && d.liveMatch && d.liveMatch.match && d.liveMatch.match.date || ttDay()).slice(0, 10));
  }
  function ttOdd3(h, a) { var pg = function (r) { return r.played ? r.points / r.played : 0; }, g = (pg(h) - pg(a)) * 0.9 + 0.25 + ((a.pos || 0) - (h.pos || 0)) * 0.01;
    var ph = 1 / (1 + Math.exp(-1.5 * g)) * 0.76, pd = 0.28 - 0.04 * Math.min(1, Math.abs(g)), pa = Math.max(0.08, 1 - ph - pd); ph = 1 - pd - pa;
    var od = function (p) { return Math.max(1.1, Math.round(0.92 / p * 100) / 100); }; return [od(ph), od(pd), od(pa)]; }
  function predOffRefund() {
    if (typeof shMerge === 'function') shMerge(); var s = shop(); if (!s) return; var back = 0, kept = 0;

    var win = !!(host.C && !host.C.over && host.C.snap && (host.C.snap.min || 0) <= 10 && !host.C.snap.us && !host.C.snap.ts);
    if (s.bet) { if (win) { back += s.bet.amt || 0; s.spent = Math.max(0, s.spent - (s.bet.amt || 0)); delete s.bet; } else kept = 1; }
    var T = s.toto; if (T && !T.done) { if ((win || ybpCanX(Y.state && Y.state.data, T)) && !T.legs.some(function (l) { return l.r || /[1-9]/.test(l.sc || ''); })) { if (!T.free) { back += T.amt || 0; s.spent = Math.max(0, s.spent - (T.amt || 0)); } T.done = 1; T.res = 'x'; T.win = 0; if (T.free) ttFreeBack(s, T); ttLogPut(s, T); } else kept = 1; }   // a free slip gives its week back
    try { var YX4 = Y.mods && Y.mods.ybx; if (YX4) { var xb = YX4.off(win); back += xb.back || 0; if (xb.kept) kept = 1; } } catch (e) { }   // yb-up-v1: 조합 · 다음 골
    if (host.C) { host.C.pp = null; host.C.tp = null; }
    s.rev = Date.now(); fcSave(true); ybpFlag();
    if (host.C && !host.C.over && (back || !host.C.offSaid)) { host.C.offSaid = 1; sys('mod', '🎯 승부 예측·YagoBet을 껐어요' + (back ? ' · 건 ' + won(back) + ' 다 돌려받았어요' : '') + (kept ? ' · 이미 마감된 건 끝까지 그대로 정산돼요' : ''), { raw: 1 }, 0); }   // off-v1b: flipping it again says nothing new
  }
  function ttCur() { var s = shop(); return s && s.toto || null; }
  Y.fcToto = function () { return ttCur(); };
  function ttMine() { var T = ttCur(); return T && host.C && T.id === host.C.id && T.res !== 'x' ? T : null; }
  function ttOpen() { var T = ttCur(); return !!(QUIET && cfg().pred && host.C && !host.C.over && !host.C.rep && !repOn() && host.C.snap && (host.C.snap.min || 0) <= 10 && !ttMine() && !(T && !T.done)); }
  function ttOdds(legs) { var o = 1; legs.forEach(function (l) { if (l.r !== 'v') o *= l.o; }); return Math.min(TT_ODD, Math.round(o * 100) / 100); }
  function ttSeaLeft() { return TT_SEA; }
  function ttHtml() {
    var d = Y.state && Y.state.data, T = ttMine(); if (!QUIET || !host.C || !d || !cfg().pred) return '';
    var hd = function (t) { return '<div class="fpt-hd"><b class="ybet" title="YagoBet · Y코인으로 다른 경기 결과 맞히기 (진짜 돈 아님)">Yago<span>Bet</span></b><small>다른 경기 맞히기 · ' + t + '</small></div>'; }, LB = ['홈승', '무', '원정승'];
    if (T) {
      var nmT = ttNm(T.legs.reduce(function (o, l) { return o.concat([l.h, l.a]); }, []));
      var rows = T.legs.map(function (l) { var st = l.r === 'w' ? '✅' : l.r === 'l' ? '❌' : l.r === 'v' ? '➖' : T.done ? '⏹' : '⏳'; return '<div class="fpt-sl"><span>' + st + ' ' + nmT(l.h) + ' <i>' + (l.sc || 'vs') + '</i> ' + nmT(l.a) + ' · <b>' + LB[l.k] + '</b></span><em>×' + l.o.toFixed(2) + '</em></div>'; }).join('');
      var res = T.done ? (T.res === 'w' ? '적중! +' + won(T.win) : T.res === 'c' ? '💸 조기 정산 · ' + won(T.co) + ' 받음 (건 ' + won(T.amt) + ')' + (T.win ? ' · +' + won(T.win) : '') : T.res === 'v' ? (T.free ? '결과를 못 읽었어요' : '결과를 못 읽어 돌려받았어요') : '빗나감') : '진행 중 · 맞히면 +' + won(Math.min(Math.round(T.amt * (T.odds - 1) / 1000) * 1000, ttSeaLeft(shop(), T.sea)));
      var cv = T.done ? 0 : ttCoVal(T), arm = host.C.coArm && Date.now() - host.C.coArm < 6000, nl = !T.done && !T.free && ((host.TIMER && !host.LEAD) || IS_OV && !host.LEAD);
      var co = cv ? '<button type="button" class="fpt-co' + (arm ? ' arm' : '') + '" data-fctco="1" title="조기 정산 · 지금 배당만큼 받고 끝내요 · 남은 경기는 더 안 봐요">' + (arm ? (host.C.coChg ? '점수가 바뀌어 값이 달라졌어요 · ' : '한 번 더 누르면 조기 정산 · ') + won(cv) + ' 받기' : '💸 조기 정산 · 지금 ' + won(cv) + ' 받기 <small>(건 ' + won(T.amt) + (cv > T.amt ? ' · +' + won(cv - T.amt) : '') + ')</small>') + '</button>' : '';
      return '<div class="fpt-box">' + hd((T.pre ? '🗓 미리 건 장 · ' : '') + T.legs.length + '경기 · ×' + T.odds.toFixed(2) + ' · ' + (T.free ? '🎁 무료 ' : '') + won(T.amt)) + rows + '<div class="fpt-res' + (T.done && T.res === 'w' ? ' hit' : '') + '">' + res + '</div>' + co + (nl ? '<div class="fpt-nl">💸 조기 정산은 야고비 창의 팬 채팅에서 할 수 있어요</div>' : '') + (T.done && T.res === 'w' ? '<button type="button" class="fpt-rc" data-fctrc="' + esc(ttKey(T)) + '">🧾 영수증 이미지로 저장</button>' : '') + '</div>';
    }
    var G = ttGames(d), open = ttOpen(), T1 = ttCur();
    if (T1 && !T1.done && G.length) return '<div class="fpt-box">' + hd('미리 건 장이 아직 진행 중이에요 · 매치센터에서 볼 수 있어요') + '</div>';
    if (!G.length) return host.C.snap && (host.C.snap.min || 0) <= 10 && !((d.liveMatch && d.liveMatch.scores) || []).length && Y.mcLeagueMatch && Y.mcLeagueMatch(d, d.liveMatch && d.liveMatch.match) ? '<div class="fpt-box">' + hd('같은 날 다른 경기를 못 읽었어요 · 설정 › 경기 중 성능 › 실시간 순위표·다른 경기를 켜 주세요') + '</div>' : '';
    if (!open) return '';   // Fable: nothing to show once it's shut
    var U = host.C.tp || (host.C.tp = { p: {}, amt: 0 }); Object.keys(U.p).forEach(function (k) { if (!G.some(function (g) { return g.key === k && !g.shut; })) delete U.p[k]; }); var keys = Object.keys(U.p), legs = [];
    G.forEach(function (g) { if (keys.indexOf(g.key) >= 0) legs.push({ o: g.o[U.p[g.key]] }); });
    var list = G.map(function (g) { var pk = U.p[g.key], full = keys.length >= TT_MAX && pk == null, dis = g.shut || full;
      return '<div class="fpt-fx' + (dis ? ' dim' : '') + '"><span class="fpt-t">' + ybTagH(g) + esc(shortName(g.h)) + '<em>' + (g.hp ? g.hp + '위' : '') + '</em> <i>vs</i> ' + esc(shortName(g.a)) + '<em>' + (g.ap ? g.ap + '위' : '') + '</em>' + (g.gl ? ' <i>' + g.sc + ' 골 나서 마감</i>' : g.shut ? ' <i>' + g.mn + '분 지나 마감</i>' : ybPopH(g)) + '</span><span class="fpt-oc">' + g.o.map(function (o, k) { return '<button type="button" class="' + (pk === k ? 'on' : '') + '" data-fctp="' + esc(g.key) + '#' + k + '"' + (dis && pk !== k ? ' disabled' : '') + '>' + LB[k] + ybMark(g, k) + '</button>'; }).join('') + '</span></div>'; }).join('');
    var s = shop(), cap = ybCap(), od = ttOdds(legs), left = s ? ttSeaLeft(s) : 0, fok = s && ttFreeOk(s); if (U.free && !fok) { U.free = 0; U.amt = 0; } var ok = legs.length >= 2 && U.amt > 0 && (U.free || U.amt <= cap) && s && ttSeaLeft(s) > 0;
    var chips = (fok ? '<button type="button" class="fp-a fpt-fr' + (U.free ? ' on' : '') + '" data-fcta="free" title="' + (ttFreeWk(s) ? '일주일(게임 날짜)에 한 장' : '🛟 하나 빗나가도 · 4경기 중 하나만 틀려서 받은 장') + ' · 코인을 안 써요">' + (ttFreeWk(s) ? '🎁' : '🛟') + ' 무료 ' + won(TT_FREE) + (ybFxN(s) > (ttFreeWk(s) ? 0 : 1) ? ' <small>+' + (ybFxN(s) - (ttFreeWk(s) ? 0 : 1)) + '</small>' : '') + '</button>' : '') + ybChips().map(function (v) { return '<button type="button" class="fp-a' + (U.amt === v && !U.free ? ' on' : '') + '" data-fcta="' + v + '">' + (v === cap ? '최대 ' : '') + won(v) + '</button>'; }).join('');
    return '<div class="fpt-box">' + hd('같은 날 ' + G.length + '경기 중 2~' + Math.min(TT_MAX, G.length) + '개 · 전부 맞혀야 당첨 · 10분까지') + list
      + '<div class="fpt-tot"><span>' + legs.length + '경기 합친 배당' + (od >= TT_ODD ? ' <small>(최대 · 더 담아도 같아요)</small>' : '') + '</span><b>×' + od.toFixed(2) + '</b></div>'
      + '<div class="fp-am"><span>걸 금액 <small>보유 ' + won(shWallet()) + ' · ' + ybCapTx() + '</small></span><div>' + chips + '</div></div>'
      + '<button type="button" class="primary fp-go" data-fctgo="1"' + (ok ? '' : ' disabled') + '>' + (ok ? '🎫 ' + (U.free ? '🎁 무료 한 장 ' : won(U.amt) + ' ') + '걸기 · 맞히면 +' + won(Math.min(Math.round(U.amt * (od - 1) / 1000) * 1000, left)) : legs.length < 2 ? '2경기 이상 골라 주세요' : s && !ttSeaLeft(s) ? '이번 시즌 YagoBet 상금을 다 받았어요' : '금액을 골라 주세요') + '</button></div>';
  }
  function ttPick(v) { if (!ttOpen()) return; var i = v.lastIndexOf('#'), key = v.slice(0, i), k = +v.slice(i + 1), U = host.C.tp || (host.C.tp = { p: {}, amt: 0 }), G = ttGames(Y.state && Y.state.data); Object.keys(U.p).forEach(function (q) { if (!G.some(function (g) { return g.key === q && !g.shut; })) delete U.p[q]; }); if (!G.some(function (g) { return g.key === key && !g.shut; })) return; if (U.p[key] === k) delete U.p[key]; else if (U.p[key] != null || Object.keys(U.p).length < TT_MAX) U.p[key] = k; }
  function ttPlace() {
    shMerge(); var d = Y.state && Y.state.data, s = shop(), U = host.C && host.C.tp; if (!s || !U || !ttOpen() || !ttSeaLeft(s)) return;
    var G = ttGames(d), legs = []; G.forEach(function (g) { var k = U.p[g.key]; if (k != null && !g.shut) { var l = { h: g.h, a: g.a, k: k, o: g.o[k], r: null, sc: '' }; if (g.bo === k) l.b = 1; legs.push(l); } });
    var fr = !!(U.free && ttFreeOk(s)), amt = fr ? TT_FREE : Math.min(U.amt, ybCap()); if (legs.length < 2 || legs.length > TT_MAX || amt < 1000) return;
    if (!fr) s.spent += amt; s.rev = Date.now(); s.toto = { id: host.C.id, sea: potCur(), legs: legs, amt: amt, odds: ttOdds(legs), at: Date.now(), done: 0 }; if (fr) ttFreeTake(s, s.toto); host.C.tp = null; fcSave(true); ybpFlag();
    sys('mod', '🎫 감독님 YagoBet ' + (fr ? '🎁 무료 한 장 · ' : '') + legs.length + '경기 · ×' + s.toto.odds.toFixed(2), { raw: 1 }, 300);
    var f = pickChatter('jjin'), n = 2 + rint(0, 2), fo = Math.round(Math.pow(2.1, n) * 10) / 10, t = f ? pickChatter('troll') || pickChatter('crowd', f.nick) : null;
    if (f) host.C.q.push({ at: Date.now() + 1800, who: f, tpl: ['나도 ' + n + '경기 ×' + fo + ' 간다 ㅋㅋ', n + '폴더 박았다 ×' + fo, '감독님 따라 ' + n + '경기 담음'][rint(0, 2)], x: {}, echo: 1 });
    if (t && f && t.nick !== f.nick) host.C.q.push({ at: Date.now() + 4200, who: t, tpl: ['YagoBet은 원래 하나씩 꼭 터짐 ㅋㅋ', '그거 다 맞으면 내가 닉 바꿈', '배당 보니까 욕심이네 ㅋㅋ'][rint(0, 2)], x: {}, echo: 1, re: f.nick });
    host.C.q.sort(function (a, b) { return a.at - b.at; });
  }
  function ttTick(d) {
    if (!host.FC) { var pf = null; try { pf = localStorage.getItem(ybpFk()); } catch (e) { } if (!pf) return; try { fcSync(d); } catch (e) { } if (!host.FC) return; }   // 🗓 a slip still open after our match: settle it from the round list outside a match too
    if ((host.TIMER && !host.LEAD) || IS_OV && !host.LEAD) return; var T0 = ttCur(); if (!T0 || T0.done) { ybpFlag(); return; } shMerge(); var T = ttCur(); if (!T || T.done) { ybpFlag(); return; }
    var adopt = ybpAdopt(T);   // 🗓 a pre-round slip: our match has started → it is this match's slip now
    if (host.C && host.C.id === T.id && host.C.rep) return;   // a replay of the slip's own match: its scores don't count
    var S = (d && d.liveMatch && d.liveMatch.scores) || [], here = host.C && host.C.id === T.id && !host.C.rep, ch = 0;
    T.legs.forEach(function (l) { if (l.r) return; var x = S.filter(function (y) { return y && y.home === l.h && y.away === l.a; })[0]; if (!x) return;
      l.mn = ttMin(x.time);
      if (x.hs != null && x.hs !== '') { var sc = (+x.hs || 0) + '-' + (+x['as'] || 0); if (sc !== l.sc) { l.sc = sc; ch = 1; if (here && !x.done) ttUpset(T, l); } }
      if (x.done) { var h = +x.hs || 0, a = +x['as'] || 0, rk = h > a ? 0 : h === a ? 1 : 2; l.r = rk === l.k ? 'w' : 'l'; ch = 1;
        if (here) { var live = T.legs.filter(function (q) { return q.r !== 'l'; }).length; sys('mod', '📡 ' + esc(shortName(l.h)) + ' ' + l.sc + ' ' + esc(shortName(l.a)) + ' 끝 · 🎫 ' + (l.r === 'w' ? '✅ ' + T.legs.filter(function (q) { return q.r === 'w'; }).length + '/' + T.legs.length : '❌ 빗나감'), { raw: 1 }, 600); } } });
    try { if (ybpSettle(d, T)) ch = 1; } catch (e) { }   // 🗓 results from FM's round list (also the games FM drops from the live list after our whistle)
    var lost = T.legs.some(function (l) { return l.r === 'l'; }), open = T.legs.some(function (l) { return !l.r; });
    if (open && !lost && host.C && host.C.id !== T.id && !ybpPend(T)) { T.legs.forEach(function (l) { if (!l.r) l.r = 'v'; }); open = false; }   // a new match: what was never read counts ×1
    if (lost || !open) { ttFinish(T, lost, here); if (!here) ybpNote(T); ybpFlag(); } else if (ch || adopt) { shop().rev = Date.now(); fcSave(true); }
  }
  function ttFinish(T, lost, here) {
    var s = shop(); if (!s || T.done) return; T.done = 1; T.odds = ttOdds(T.legs); T.hits = T.legs.filter(function (l) { return l.r === 'w'; }).length;
    if (lost) { T.res = 'l'; T.win = 0; if (!T.free && T.legs.length >= 4 && T.hits === T.legs.length - 1) { T.fx = 1; ybFxAdd(s, 1); } }   // 🛟 하나 빗나가도
    else if (!T.hits) { T.res = 'v'; T.win = 0; if (!T.free) s.spent = Math.max(0, s.spent - T.amt); }
    else { T.res = 'w'; var od = T.odds, w = Math.round(T.amt * (od - 1) / 1000) * 1000; T.win = w; if (!T.free) s.spent = Math.max(0, s.spent - T.amt); s.ttW = s.ttW || {}; s.ttW[T.sea] = (s.ttW[T.sea] || 0) + w; ybPay(s, w); try { achAdd('predw', 1); } catch (e) { } }
    ttLogPut(s, T);   // tt-log-v1: newest first, ≤100 (the 액자 picker reads the wins)
    s.rev = Date.now(); ttAfter(s, T); fcSave(true);
    if (!here || !cfg().pred) return;
    if (T.res === 'w') { sys('mod', '🎫 YagoBet 적중! ' + T.legs.length + '경기 다 맞혔어요 · 지갑에 들어왔어요', { raw: 1 }, 1500); var LB0 = ['홈승', '무', '원정승'], shown = false;
      try { shown = !!(Y.fcBet && Y.fcBet('hit', { legs: T.legs.length, odds: T.odds, coins: Math.round(T.win / CUR.per), picks: T.legs.map(function (l) { return shortName(l.h) + '–' + shortName(l.a) + ' ' + LB0[l.k]; }) })); } catch (e) { }   // fcp-v1 draws the 적중 인증 block + the room's answers
      if (!shown) ['YagoBet 적중 ㄷㄷㄷ', '감독님 이거 실화?', '나는 하나 터졌는데 ㅠ'].forEach(function (tx, i) { var w = pickChatter(i % 2 ? 'crowd' : 'jjin'); if (w) host.C.q.push({ at: Date.now() + 3200 + i * 1000, who: w, tpl: tx, x: {}, echo: 1 }); }); }
    else if (T.res === 'l') { var bad = T.legs.filter(function (l) { return l.r === 'l'; })[0]; sys('mod', '🎫 YagoBet 빗나감 · ' + esc(shortName(bad.h)) + '–' + esc(shortName(bad.a)) + ' ' + bad.sc, { raw: 1 }, 1500); var tr = pickChatter('troll') || pickChatter('crowd'); if (tr) host.C.q.push({ at: Date.now() + 3600, who: tr, tpl: ['YagoBet은 원래 하나씩 터짐 ㅋㅋ', '그럴 줄 알았다 ㅋㅋ', '하나 빗나갔네 ㅋㅋ'][rint(0, 2)], x: {}, echo: 1 }); }
    host.C.q.sort(function (a, b) { return a.at - b.at; });
  }
  var YBP = { p: {}, amt: 0, free: 0 }, YBP_K = 'yagobi.ybpend';
  function ybpDay(x) { var t = Date.parse(String(x || '').slice(0, 10)); return t > 0 ? t : 0; }
  function rfAll(d) {   // FM lists a round only around now: a small cache keeps the results the slip still needs (±40 days)
    if (!d) return {}; var k = 'yagobi.roundfx.' + ((Y.careerKey && Y.careerKey(d, 'roundfx')) || '_');
    if (rfAll.k === k && rfAll.src === d.roundFx && rfAll.m) return rfAll.m;
    var M = rfAll.k === k && rfAll.m ? rfAll.m : ((Y.loadJson(k, null) || {}).m || {}), ch = 0, now = ybpDay(ttDay());   // Fable: the parsed cache stays in memory, only the new list is merged
    if (d.roundFx && d.roundFx.length && now) { var inL = {}; d.roundFx.forEach(function (x) { if (x && x.d) inL[String(x.d).slice(0, 10) + TT_K + x.h + TT_K + x.a] = 1; });
      Object.keys(M).forEach(function (q) { if (!M[q].r && ybpDay(M[q].d) >= now && !inL[q]) { delete M[q]; ch = 1; } }); }   // Fable: a game FM moved to another day leaves no old row behind
    (d.roundFx || []).forEach(function (x) { if (!x || !x.h || !x.a || !x.d) return; var key = String(x.d).slice(0, 10) + TT_K + x.h + TT_K + x.a, p = M[key];
      if (!p || !!p.lv !== !!x.lv || (x.r && (!p.r || p.hs !== x.hs || p['as'] !== x['as']))) { M[key] = { d: String(x.d).slice(0, 10), h: x.h, a: x.a, r: !!x.r }; if (x.lv && !x.r) M[key].lv = 1; if (x.r) { M[key].hs = +x.hs || 0; M[key]['as'] = +x['as'] || 0; } ch = 1; } });
    if (ch) { if (now) Object.keys(M).forEach(function (q) { if (Math.abs(ybpDay(M[q].d) - now) > 40 * 864e5) { delete M[q]; } }); try { Y.saveJson(k, { m: M }); } catch (e) { } }
    rfAll.k = k; rfAll.src = d.roundFx; rfAll.m = M; return M; }
  function ybpNext(d) { var t = ybpDay(ttDay()); if (!t) return null; var nx = ((d && d.next) || []).filter(function (n) { return n && n.date; })[0]; if (!nx || !nx.league) return null;
    var nd = ybpDay(nx.date); return nd >= t && nd - t <= 7 * 864e5 ? nx : null; }
  function ybpLive(d) { var m = d && d.liveMatch && d.liveMatch.match; return !!(m && m.live); }
  function ybpGames(d) { var nx = ybpNext(d); if (!nx) return []; var T = d.table || [], R = {}; T.forEach(function (r) { if (r && r.team) R[r.team] = r; });
    var me = function (n) { return n === d.club || (R[n] && R[n].mine); }, nd = ybpDay(nx.date), td = ybpDay(ttDay()), M = rfAll(d), on = {};
    (((d.liveMatch && d.liveMatch.scores) || [])).forEach(function (x) { if (x && x.home) on[x.home + TT_K + x.away] = 1; });   // Fable: anything FM lists as playing is shut

    return Object.keys(M).map(function (k) { return M[k]; }).filter(function (x) { var xd = ybpDay(x.d); return !x.r && !x.lv && !on[x.h + TT_K + x.a] && R[x.h] && R[x.a] && !me(x.h) && !me(x.a) && (xd > td || (xd === td && nd === td)) && Math.abs(xd - nd) <= 1.5 * 864e5; })
      .sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : (R[a.h].pos || 0) - (R[b.h].pos || 0); }).slice(0, 8)
      .map(function (x) { var h = R[x.h], a = R[x.a]; return { key: x.h + TT_K + x.a, d: x.d, h: x.h, a: x.a, hp: h.pos, ap: a.pos, o: ttOdd3(h, a) }; }); }
  function ybpGamesD(d) { var nx = ybpNext(d); return ybDeco(ybpGames(d), nx ? nx.date : ''); }
  function ybDeco(G, rk) { try { var X = Y.mods && Y.mods.ybx; return X && X.deco ? X.deco(G, rk) : G; } catch (e) { return G; } }
  function ybMark(g, k) { var b = g.bo === k ? '<s>' + g.o0.toFixed(2) + '</s>' : '', a = g.ar && g.ar[k] ? (g.ar[k] > 0 ? '<i class="yb-up">▲</i>' : '<i class="yb-dn">▼</i>') : ''; return b + '<b>' + g.o[k].toFixed(2) + '</b>' + a; }
  function ybTagH(g) { return (g.bo != null ? '<span class="yb-boost" title="이번 라운드 부스트 · 배당 ×1.2">🚀 <small>×1.2</small></span>' : ''); }
  function ybPopH(g) { if (!g.pop) return ''; var k = g.pop.indexOf(Math.max.apply(null, g.pop)); return '<em class="yb-pop">팬 ' + g.pop[k] + '% ' + LBY[k] + '</em>'; }
  function ybpOpen(d) { var nx = ybpNext(d); return !!(QUIET && cfg().pred && nx && !ybpLive(d) && !noPay()); }
  function ybpPend(T) { return !!(T && !T.done && /^pre\|/.test(String(T.id))); }
  function ybpFk() { return YBP_K + '.' + ttCk(); }
  function ybpFlag() { try { var T = ttCur(); if (T && !T.done) localStorage.setItem(ybpFk(), String(T.id)); else localStorage.removeItem(ybpFk()); } catch (e) { } }
  function ybpPlace() {
    var d = Y.state && Y.state.data; fcSync(d); shMerge(); var s = shop(), nx = ybpNext(d); if (!s || !nx || !ybpOpen(d) || !ttSeaLeft(s)) return;
    var T0 = ttCur(); if (T0 && !T0.done) return;   // one open slip at a time
    var legs = []; ybpGamesD(d).forEach(function (g) { var k = YBP.p[g.key]; if (k != null) { var l = { h: g.h, a: g.a, k: k, o: g.o[k], r: null, sc: '', d: g.d }; if (g.bo === k) l.b = 1; legs.push(l); } });
    if (YBP.free && !ttFreeOk(s)) { YBP.free = 0; YBP.amt = 0; return; }   // Fable: never turn a free pick into a paid one
    var fr = !!YBP.free, amt = fr ? TT_FREE : Math.min(YBP.amt, ybCap()); if (legs.length < 2 || legs.length > TT_MAX || amt < 1000) return;
    if (!fr) s.spent += amt; s.toto = { id: 'pre|' + nx.date, pre: nx.date, sea: potCur(), legs: legs, amt: amt, odds: ttOdds(legs), at: Date.now(), done: 0 };
    if (fr) ttFreeTake(s, s.toto);
    YBP = { p: {}, amt: 0, free: 0 }; s.rev = Date.now(); fcSave(true); ybpFlag(); }
  function ybpCanX(d, T) { var nx = ybpNext(d), td = ybpDay(ttDay()), M = rfAll(d), hot = function (l) { var y = M[String(l.d || T.pre).slice(0, 10) + TT_K + l.h + TT_K + l.a]; return !!(y && (y.r || y.lv)); }; return !!(ybpPend(T) && !T.legs.some(hot) && !ybpLive(d) && nx && nx.date === T.pre && td && T.legs.every(function (l) { var ld = ybpDay(l.d || T.pre); return !l.r && !l.sc && (ld > td || (ld === td && ybpDay(T.pre) === td)); })); }
  function ybpCancel() { var d = Y.state && Y.state.data; fcSync(d); shMerge(); var s = shop(), T = ttCur(); if (!s || !ybpCanX(d, T)) return;
    if (T.free) ttFreeBack(s, T); else s.spent = Math.max(0, s.spent - (T.amt || 0)); T.done = 1; T.res = 'x'; T.win = 0; s.rev = Date.now(); fcSave(true); ybpFlag(); }
  function ybpAdopt(T) { if (!ybpPend(T) || !host.C || host.C.rep || host.C.over || !host.C.id) return false; if (Math.abs(ybpDay(host.C.id.slice(0, 10)) - ybpDay(T.pre)) > 864e5 / 2) return false; T.id = host.C.id; return true; }
  function ybpSettle(d, T) { var M = rfAll(d), ch = 0, td = ybpDay(ttDay()), base = T.pre || String(T.id).slice(0, 10);
    T.legs.forEach(function (l) { if (l.r) return; var ld = ybpDay(l.d || base); if (!ld) return; var x = null;
      Object.keys(M).forEach(function (k) { var y = M[k]; if (y.r && y.h === l.h && y.a === l.a && Math.abs(ybpDay(y.d) - ld) <= 3 * 864e5) x = y; });
      if (x) { l.sc = x.hs + '-' + x['as']; var rk = x.hs > x['as'] ? 0 : x.hs === x['as'] ? 1 : 2; l.r = rk === l.k ? 'w' : 'l'; ch = 1; }
      else if (l.d && td && td - ld > 5 * 864e5) { l.r = 'v'; ch = 1; } });
    return ch; }
  function ybpNote(T) { if (!T || !T.done || !/^[wlv]$/.test(T.res)) return; try { if (!Y.onNote) return;
    var L = T.legs.map(function (l) { return (l.r === 'w' ? '✅' : l.r === 'l' ? '❌' : '➖') + ' ' + l.h + ' ' + (l.sc || 'vs') + ' ' + l.a; }).join(' · ');   // full names: two '맨체스터' would read the same
    Y.onNote('🎫', T.res === 'w' ? 'YagoBet 적중! +' + Math.round(T.win / CUR.per).toLocaleString('ko-KR') + ' ' + CUR.name : T.res === 'l' ? 'YagoBet 빗나감' + (T.fx ? ' · 🛟 무료 한 장 받았어요' : '') : 'YagoBet 결과를 못 읽었어요' + (T.free ? '' : ' · 건 코인은 돌려받았어요'), L, ''); } catch (e) { } }
  function ttNm(names) { var by = {}; names.forEach(function (n) { var k = shortName(n); (by[k] = by[k] || {})[n] = 1; }); return function (n) { var k = shortName(n); return esc(Object.keys(by[k] || {}).length > 1 ? n : k); }; }
  function ybpHtml(d) { needStyles();
    if (!QUIET || !d || noPay()) return ''; var s = shop(), T = s && s.toto, LB = LBY, nx = ybpNext(d); if (!cfg().pred && !(T && T.pre && !T.done)) return '';   // Fable: an open slip stays visible with 예측 off
    var hd = function (t) { return '<div class="fpt-hd"><b class="ybet" title="YagoBet · Y코인으로 다른 경기 결과 맞히기 (진짜 돈 아님)">Yago<span>Bet</span></b><small>' + t + '</small></div>'; };
    var nm = ttNm(((T && T.legs) || []).reduce(function (o, l) { return o.concat([l.h, l.a]); }, []));
    var row = function (l, done) { var st = l.r === 'w' ? '✅' : l.r === 'l' ? '❌' : l.r === 'v' ? '➖' : done ? '⏹' : '⏳'; return '<div class="fpt-sl"><span>' + st + ' ' + nm(l.h) + ' <i>' + (l.sc || 'vs') + '</i> ' + nm(l.a) + ' · <b>' + LB[l.k] + '</b></span><em>×' + l.o.toFixed(2) + '</em></div>'; };
    var G0 = nx && ybpOpen(d) ? ybpGamesD(d) : [], many0 = {}; G0.forEach(function (g) { many0[g.d] = 1; }); many0 = Object.keys(many0).length > 1;
    if (T && T.pre && (!T.done || (T.res !== 'x' && ybpDay(ttDay()) - ybpDay(T.pre) <= 3 * 864e5 && (G0.length < 2 || T.pre === nx.date)))) {   // the slip I placed (its result stays a few days, until the next round can be picked)
      var pend = ybpPend(T), cx = ybpCanX(d, T);
      var res = T.done ? (T.res === 'w' ? '적중! +' + won(T.win) : T.res === 'c' ? '💸 조기 정산 · ' + won(T.co) + ' 받음' : T.res === 'v' ? '결과를 못 읽었어요' + (T.free ? '' : ' · 건 코인은 돌려받았어요') : '빗나감')
        : pend && nx && nx.date === T.pre ? '우리 경기가 시작되면 팬 채팅에서 점수가 같이 나와요' + (cx ? '' : ' · 경기 날이 시작돼 취소는 끝났어요') : '진행 중 · 다른 경기 결과를 기다려요';
      return '<div class="card gmd-c ybp"><div class="fpt-box">' + hd('미리 건 장 · ' + T.legs.length + '경기 · ×' + T.odds.toFixed(2) + ' · ' + (T.free ? '🎁 무료 ' : '') + won(T.amt) + (T.done ? '' : ' · 맞히면 +' + won(Math.min(Math.round(T.amt * (T.odds - 1) / 1000) * 1000, ttSeaLeft(s, T.sea))))) + T.legs.map(function (l) { return row(l, T.done); }).join('')
        + '<div class="fpt-res' + (T.done && T.res === 'w' ? ' hit' : '') + '">' + res + '</div>' + (cx ? '<button type="button" class="fpt-x" data-ybpx="1">취소 · 킥오프 전이라 ' + (T.free ? '무료 한 장도 돌아와요' : won(T.amt) + ' 다 돌려받아요') + '</button>' : '') + '</div></div>';
    }
    if (!nx || !ybpOpen(d)) return ''; var G = G0; if (G.length < 2) return '';
    if (T && !T.done) return '<div class="card gmd-c ybp"><div class="fpt-box">' + hd('이번 라운드 미리 걸기 · 지금 진행 중인 장이 끝나면 걸 수 있어요') + '</div></div>';
    Object.keys(YBP.p).forEach(function (k) { if (!G.some(function (g) { return g.key === k; })) delete YBP.p[k]; }); var keys = Object.keys(YBP.p), legs = [];
    G.forEach(function (g) { if (YBP.p[g.key] != null) legs.push({ o: g.o[YBP.p[g.key]] }); });
    var days = {}; G.forEach(function (g) { days[g.d] = 1; }); var many = Object.keys(days).length > 1, WD = '일월화수목금토', dd = function (x) { var p = String(x).split('-'), w = new Date(+p[0], +p[1] - 1, +p[2]).getDay(); return +p[1] + '/' + +p[2] + ' (' + WD[w] + ')'; }, nm2 = ttNm(G.reduce(function (o, g) { return o.concat([g.h, g.a]); }, [])), lastD = '';
    var list = G.map(function (g) { var pk = YBP.p[g.key], full = keys.length >= TT_MAX && pk == null, dh = many && g.d !== lastD ? '<div class="ybp-day">' + dd(g.d) + '</div>' : ''; lastD = g.d;   // Fable: one date line a day
      return dh + '<div class="fpt-fx' + (full ? ' dim' : '') + '"><span class="fpt-t">' + ybTagH(g) + nm2(g.h) + '<em>' + (g.hp ? g.hp + '위' : '') + '</em> <i>vs</i> ' + nm2(g.a) + '<em>' + (g.ap ? g.ap + '위' : '') + '</em>' + ybPopH(g) + '</span><span class="fpt-oc">' + g.o.map(function (o, k) { return '<button type="button" class="' + (pk === k ? 'on' : '') + '" data-ybpp="' + esc(g.key) + '#' + k + '"' + (full ? ' disabled' : '') + '>' + LB[k] + ybMark(g, k) + '</button>'; }).join('') + '</span></div>'; }).join('');
    var cap = ybCap(), od = ttOdds(legs), left = s ? ttSeaLeft(s) : 0, fok = s && ttFreeOk(s); if (YBP.free && !fok) { YBP.free = 0; YBP.amt = 0; }
    var ok = legs.length >= 2 && YBP.amt > 0 && (YBP.free || YBP.amt <= cap) && left > 0;
    var chips = (fok ? '<button type="button" class="fp-a fpt-fr' + (YBP.free ? ' on' : '') + '" data-ybpa="free" title="' + (ttFreeWk(s) ? '일주일(게임 날짜)에 한 장' : '🛟 하나 빗나가도 · 4경기 중 하나만 틀려서 받은 장') + ' · 코인을 안 써요">' + (ttFreeWk(s) ? '🎁' : '🛟') + ' 무료 ' + won(TT_FREE) + (ybFxN(s) > (ttFreeWk(s) ? 0 : 1) ? ' <small>+' + (ybFxN(s) - (ttFreeWk(s) ? 0 : 1)) + '</small>' : '') + '</button>' : '') + ybChips().map(function (v) { return '<button type="button" class="fp-a' + (YBP.amt === v && !YBP.free ? ' on' : '') + '" data-ybpa="' + v + '">' + (v === cap ? '최대 ' : '') + won(v) + '</button>'; }).join('');
    return '<div class="card gmd-c ybp"><div class="fpt-box">' + hd('이번 라운드 미리 걸기 · ' + G.length + '경기 중 2~' + Math.min(TT_MAX, G.length) + '개 · 우리 경기 킥오프 전까지') + '<div class="fpt-ls">' + list + '</div>'
      + (legs.length >= 2 ? '<div class="fpt-tot"><span>' + legs.length + '경기 합친 배당' + (od >= TT_ODD ? ' <small>(최대 · 더 담아도 같아요)</small>' : '') + '</span><b>×' + od.toFixed(2) + '</b></div>' : '<div class="fpt-tot"><span>2경기 이상 고르면 배당이 곱해져요</span></div>')
      + '<div class="fp-am"><span>걸 금액 <small>보유 ' + won(shWallet()) + ' · ' + ybCapTx() + ' · ' + (many0 ? '고른 경기 날이 되기 전까지' : '킥오프 전까지') + ' 취소할 수 있어요</small></span><div>' + chips + '</div></div>'
      + '<button type="button" class="primary fp-go" data-ybpgo="1"' + (ok ? '' : ' disabled') + '>' + (ok ? '🎫 ' + (YBP.free ? '🎁 무료 한 장 ' : won(YBP.amt) + ' ') + '미리 걸기 · 맞히면 +' + won(Math.min(Math.round(YBP.amt * (od - 1) / 1000) * 1000, left)) : legs.length < 2 ? '경기를 골라 주세요' : !left ? '이번 시즌 YagoBet 상금을 다 받았어요' : '금액을 골라 주세요') + '</button></div></div>';
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-ybpp],[data-ybpa],[data-ybpgo],[data-ybpx]') : null; if (!t || t.disabled) return; e.preventDefault();
    try { fcSync(Y.state && Y.state.data); } catch (er) { }
    if (t.hasAttribute('data-ybpp')) { var v = t.getAttribute('data-ybpp'), i = v.lastIndexOf('#'), key = v.slice(0, i), k = +v.slice(i + 1); if (YBP.p[key] === k) delete YBP.p[key]; else if (YBP.p[key] != null || Object.keys(YBP.p).length < TT_MAX) YBP.p[key] = k; }
    else if (t.hasAttribute('data-ybpa')) { var av = t.getAttribute('data-ybpa'); YBP.free = av === 'free' ? 1 : 0; YBP.amt = av === 'free' ? TT_FREE : +av; }
    else if (t.hasAttribute('data-ybpgo')) ybpPlace();
    else if (t.hasAttribute('data-ybpx')) ybpCancel();
    var box = t.closest('.ybp'); if (box) { var h = ''; try { h = ybpHtml(Y.state && Y.state.data); } catch (er) { } var w = document.createElement('div'); w.innerHTML = h; if (w.firstChild) box.replaceWith(w.firstChild); else box.remove(); }
  }, true);
  // YagoBet tickets.
  var TT_FREE = 10000, TT_CO = 0.85, LBY = ['홈승', '무', '원정승'];
  club.TT_FREE = TT_FREE;
  function ttKey(q) { return String(q.id) + '|' + (q.at || 0); }
  function ttLogPut(s, T) { try { var LG = s.ttLog = s.ttLog || [], lid = ttKey(T); if (LG.some(function (q) { return q && ttKey(q) === lid; })) return;
      var e = { id: T.id, sea: T.sea, at: T.at || 0, n: T.legs.length, legs: T.legs.map(function (l) { return { h: l.h, a: l.a, k: l.k, o: l.o, r: l.r, sc: l.sc }; }), odds: T.odds, amt: T.amt, win: T.win || 0, res: T.res };
      if (T.free) e.free = 1; if (T.co) e.co = T.co; LG.unshift(e); if (LG.length > 100) LG.length = 100; } catch (e2) { } }
  function ttLost(q) { return q.free ? 0 : q.res === 'l' ? q.amt || 0 : q.res === 'c' ? Math.max(0, (q.amt || 0) - (q.co || 0)) : 0; }
  function ttSea(s, sea) { var o = { sea: sea, slips: 0, hits: 0, staked: 0, won: 0, net: 0, best: 0 }; ((s && s.ttLog) || []).forEach(function (q) { if (!q || q.sea !== sea || !/^[wlc]$/.test(q.res)) return;
      o.slips++; if (q.res === 'w') { o.hits++; o.best = Math.max(o.best, q.odds || 0); } if (!q.free) o.staked += q.amt || 0; o.won += q.win || 0; o.net += (q.win || 0) - ttLost(q); });
    ['staked', 'won', 'net'].forEach(function (k) { o[k] = Math.round(o[k] / CUR.per); }); return o; }
  function ttDay() { var d = (Y.state && Y.state.data) || {}; return String(d.gameDate || d.date || '').slice(0, 10); }
  function ttCk() { try { var d = Y.state && Y.state.data; return d && Y.careerKey ? String(Y.careerKey(d, 'ttfree') || '_') : '_'; } catch (e) { return '_'; } }
  function ttFreeGet(s) { var F = s.ttFree; return F && typeof F === 'object' ? F[ttCk()] || '' : ''; }
  function ttFreeSet(s, v) { if (!s.ttFree || typeof s.ttFree !== 'object') s.ttFree = {}; if (v) s.ttFree[ttCk()] = v; else delete s.ttFree[ttCk()]; }
  function ybFxN(s) { var F = s && s.ybFx; return F && typeof F === 'object' ? +F[ttCk()] || 0 : 0; }
  function ybFxAdd(s, n) { if (!s.ybFx || typeof s.ybFx !== 'object') s.ybFx = {}; var k = ttCk(), v = (+s.ybFx[k] || 0) + n; if (v > 0) s.ybFx[k] = Math.min(3, v); else delete s.ybFx[k]; }
  function ttFreeOk(s) { return ttFreeWk(s) || ybFxN(s) > 0; }
  function ttFreeTake(s, T) { T.free = 1; if (ttFreeWk(s)) { T.fdo = ttFreeGet(s); ttFreeSet(s, T.fd = ttDay()); } else { T.fv = 1; ybFxAdd(s, -1); } }
  function ttFreeBack(s, T) { if (T.fv) ybFxAdd(s, 1); else ttFreeSet(s, T.fdo || ''); }
  function ttFreeWk(s) { var t = ttDay(); if (!t) return false; var f = ttFreeGet(s); if (!f) return true; var a = Date.parse(f), b = Date.parse(t); return !(a > 0 && b > 0) || b - a >= 7 * 864e5 || b < a - 30 * 864e5; }
  function ttMin(t) { var m = /^(\d{1,3})(\+\d+)?['′]?$/.exec(String(t == null ? '' : t).trim()); return m ? +m[1] : 0; }
  function ttLegP(l, mn) { var p0 = Math.min(0.95, 0.92 / l.o), t = Math.max(0, Math.min(1, (mn || 0) / 90)); if (!l.sc) return p0;
    var q = l.sc.split('-'), h = +q[0] || 0, a = +q[1] || 0, rk = h > a ? 0 : h === a ? 1 : 2, df = Math.abs(h - a);
    if (rk === l.k) return Math.min(0.97, p0 + (1 - p0) * t * (l.k === 1 ? 0.7 : df >= 2 ? 0.95 : 0.8));   // it is happening now
    if (!df) return p0 * Math.pow(1 - t, 1.5);   // level, I picked a winner: time running out (Fable: 0-0 at 88' is near 0)
    return Math.max(0.02, p0 * (1 - t) * (l.k === 1 ? (df >= 2 ? 0.3 : 0.75) : df >= 2 ? 0.35 : 0.6)); }
  function ttCoVal(T) { if (!T || T.done || T.free || !host.C || host.C.id !== T.id || host.C.rep || noPay()) return 0; if (T.legs.some(function (l) { return l.r === 'l'; })) return 0;
    if ((host.TIMER && !host.LEAD) || IS_OV && !host.LEAD) return 0;   // Fable: only the window that keeps the jar pays into it
    var our = (host.C.snap && host.C.snap.min) || 0; if (our < 15 || our > 80 || host.C.over) return 0; if (!T.legs.some(function (l) { return l.r || l.sc; })) return 0;
    var v = T.amt; T.legs.forEach(function (l) { if (l.r === 'w') v *= l.o; else if (!l.r) v *= ttLegP(l, l.mn || our) * l.o; });
    var s = shop(); v = Math.min(v * TT_CO, T.amt * T.odds * 0.95); v = Math.round(v / 1000) * 1000; return v >= 1000 ? v : 0; }
  function ttSig(T) { return T ? T.legs.map(function (l) { return (l.r || '') + l.sc; }).join(',') : ''; }
  function ttCashOut() { shMerge(); try { ttTick(Y.state && Y.state.data); } catch (e) { } var s = shop(), T = ttMine(), v = ttCoVal(T); if (!s || !T || !v) return;
    if (host.C.coSig !== ttSig(T)) { host.C.coArm = Date.now(); host.C.coSig = ttSig(T); host.C.coChg = 1; setTimeout(paint, 6100); return; }   // Fable: a goal since the first press → show the new value, press again
    T.done = 1; T.res = 'c'; T.co = v; T.odds = ttOdds(T.legs); T.hits = T.legs.filter(function (l) { return l.r === 'w'; }).length;
    var back = Math.min(v, T.amt), w = Math.max(0, v - T.amt); s.spent = Math.max(0, s.spent - back); T.win = w;
    if (w) { s.ttW = s.ttW || {}; s.ttW[T.sea] = (s.ttW[T.sea] || 0) + w; ybPay(s, w); }
    ttLogPut(s, T); s.rev = Date.now(); ttAfter(s, T); fcSave(true); ybpFlag();
    var shown = false; try { shown = !!(Y.fcBet && Y.fcBet('cashout', { odds: Math.round(v / T.amt * 100) / 100, coins: Math.round(v / CUR.per) })); } catch (e) { }
    if (!shown) sys('mod', '💸 YagoBet 조기 정산 · ' + won(v) + (w ? ' · +' + won(w) : ''), { raw: 1 }, 300); }
  function ttUpset(T, l) { if (l.up || l.k === 1 || !(l.o <= 2.2) || !l.sc) return; var q = l.sc.split('-'), h = +q[0] || 0, a = +q[1] || 0; if (!(l.k === 0 ? a > h : h > a)) return; l.up = 1;
    var shown = false; try { shown = !!(Y.fcBet && Y.fcBet('upset', { home: shortName(l.h), away: shortName(l.a), hs: h, as: a, min: l.mn || 0, legNo: T.legs.indexOf(l) + 1 })); } catch (e) { }
    if (!shown) sys('mod', '📢 이변 · ' + esc(shortName(l.h)) + ' ' + l.sc + ' ' + esc(shortName(l.a)) + ' · 내 YagoBet ' + (T.legs.indexOf(l) + 1) + '번째 경기', { raw: 1 }, 400); }
  function ttAfter(s, T) { try { window.dispatchEvent(new CustomEvent('yagobi:ybet', { detail: { id: ttKey(T), res: T.res } })); } catch (e) { }
    if (noPay() || T.res === 'x' || T.res === 'v') return; var st = s.ttSt = s.ttSt || { run: 0, hits: 0, best: 0 };
    if (T.res !== 'w') { st.run = 0; return; } st.run++; st.hits++;
    try { if (st.hits === 1) achHidden('ybFirst'); if (T.odds >= 8) achHidden('ybBig'); if (st.run === 3) achHidden('ybRun'); if (st.hits > 1 && T.odds > st.best) achHidden('ybRec'); } catch (e) { }
    st.best = Math.max(st.best || 0, T.odds || 0); }
  function ttSeaEnd(sh, k) { var o = ttSea(sh, k); if (!o.slips) return; sh.ttSE = sh.ttSE || {}; if (sh.ttSE[k]) return; sh.ttSE[k] = 1;
    if (o.slips >= 5 && o.net > 0) try { achHidden('ybPlus'); } catch (e) { }
    try { if (Y.onNote) Y.onNote('🎫', 'YagoBet ' + k + ' 시즌', o.slips + '장 중 ' + o.hits + '장 적중 · 손익 ' + (o.net > 0 ? '+' : '') + o.net.toLocaleString('ko-KR') + ' ' + CUR.name + (o.best ? ' · 최고 ×' + o.best.toFixed(2) : '')); } catch (e) { } }
  function ybKey(d) { var g = d && (d.next || [])[0]; return g && g.date ? String(g.date).slice(0, 10) : ''; }
  function ybSeen(d) { var k = ybKey(d); if (k) try { localStorage.setItem('yagobi.ybseen', k); } catch (e) { } ybDoor(d); }
  function ybOpenN() { var s = shop(), k = ttCk(), n = 0; if (!s) return 0; if (s.toto && !s.toto.done && s.toto.res !== 'x' && s.toto.res !== 'v') n++; var B = s.ybB && s.ybB[k]; if (B && !B.done) n++; if (s.ybN && s.ybN[k]) n++; return n; }
  function ybDoor(d) {
    var st = document.querySelector('.top .state'), b = document.getElementById('ybDoor'); if (!st) return;
    if (!QUIET || !cfg().pred || noPay()) { if (b) b.hidden = true; return; }
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'ybDoor'; b.className = 'ghost yb-door'; b.setAttribute('data-ybgo', '1'); b.innerHTML = '🎫<span>YagoBet</span><i class="ybd-dot" hidden></i><b class="ybd-n" hidden></b>';
      var at = document.getElementById('yqBell'); if (!at || at.parentNode !== st) { at = null; ['coachOn', 'pinBtn', 'miniOn', 'refresh', 'winBtns'].some(function (id) { var x = document.getElementById(id); if (x && x.parentNode === st) { at = x; return true; } return false; }); } st.insertBefore(b, at); }   // never right of ─ ☐ ✕ (bell-ins-v2)
    b.hidden = false; var n = ybOpenN(), k = ybKey(d), seen = ''; try { seen = localStorage.getItem('yagobi.ybseen') || ''; } catch (e) { }
    var nx = d && (d.next || [])[0], dot = !!(k && seen !== k && nx && nx.league && !n);
    var ne = b.querySelector('.ybd-n'), de = b.querySelector('.ybd-dot'); ne.hidden = !n; ne.textContent = n; de.hidden = !dot;
    b.title = 'YagoBet · 우리 경기 · 다른 경기 · 스코어 6 · 기록' + (n ? ' · 진행 중 ' + n + '장' : '') + (dot ? ' · 새로 걸 수 있는 경기가 있어요' : ''); }
  Y.ybGo = function () { var d = Y.state && Y.state.data, lm = d && d.liveMatch && d.liveMatch.match; ybSeen(d); var live = !!(lm && lm.live && !lm.done && host.C && !host.C.over && !host.C.rep);   // Fable: the full-time screen is not 'live'
    if (!live) { try { Y.state.gxView = 'yb'; Y.state.gxFor = '*'; } catch (e) { } }
    var g = document.querySelector('[data-go="game"]'); if (g) g.click(); try { if (Y.rerender) Y.rerender(); } catch (e) { }
    if (live) { setTimeout(function () { var t = document.querySelector('.dk-ltab [data-lcol2="chat"]:not(.on)'); if (t) t.click(); setTimeout(function () { var f = document.querySelector('.card.fc [data-fctab="don"]'); if (f) f.click(); }, 200); }, 200); return; }
    setTimeout(function () { var v = document.getElementById('view-game'); if (!v) return; try { if (Y.state.gxFor === '*') { Y.state.gxView = ''; Y.state.gxFor = ''; } } catch (e) { }
      if (!v.querySelector('[data-gx="yb"]')) {
        var w = v.querySelector(':scope > .ybfb'); if (!w) { w = document.createElement('div'); w.className = 'ybfb'; v.insertBefore(w, v.firstChild); }
        w.innerHTML = '<div class="ybfb-h"><span class="wm-yb">Yago<i>Bet</i></span><b>우리 경기 · 다른 경기 · 스코어 6 · 기록</b><button type="button" class="ghost" data-ybfbx="1">닫기 ✕</button></div><div class="gx-v gx-yb">' + ybHome(d) + '</div>'; }
      var to = v.querySelector('.ybfb') || v.querySelector('.gx-seg'); if (to && to.scrollIntoView) to.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 150); };
  document.addEventListener('click', function (e) { var t = e.target && e.target.closest ? e.target.closest('[data-ybfbx]') : null; if (!t) return; var w = t.closest('.ybfb'); if (w) w.remove(); });
  document.addEventListener('click', function (e) { var t = e.target && e.target.closest ? e.target.closest('[data-ybgo]') : null; if (!t) return; e.preventDefault(); Y.ybGo(); });
  function ybCardW(h) { return h ? '<div class="card gmd-c ybq ybr">' + h + '</div>' : ''; }
  function ybHome(d) { needStyles();
    fcSync(d); ybSeen(d);
    if (!cfg().pred) return '<div class="gx-col"><div class="card gmd-c ybq"><h4>🎫 YagoBet이 꺼져 있어요</h4><p class="note">팬 채팅 ⚙ › 승부 예측·YagoBet에서 켤 수 있어요.</p></div></div>';
    var X = Y.mods && Y.mods.ybx; if (!X) { try { Y.loadMod('ybx', function () { try { if (Y.rerender) Y.rerender(); } catch (e) { } }); } catch (e) { } return '<div class="gx-col"><div class="card gmd-c ybq"><p class="note">YagoBet 불러오는 중…</p></div></div>'; }
    var c1 = X.bCard(d) || '<div class="card gmd-c ybq"><h4>🧩 우리 경기</h4><p class="note">다음 리그 경기가 잡히면 여기서 걸어요 (컵 · 친선은 빼요).</p></div>';
    var c2 = ybpHtml(d) + X.s6Card(d), c3 = ybCardW(ybRecHtml()) + ybCardW(X.recHtml ? X.recHtml() : '');
    return '<div class="gx-col">' + c1 + '</div><div class="gx-col">' + (c2 || '<div class="card gmd-c ybq"><p class="note">이번 라운드 다른 경기가 아직 안 보여요.</p></div>') + '</div><div class="gx-col">' + (c3 || '<div class="card gmd-c ybq"><h4>📒 내 기록</h4><p class="note">한 장이라도 끝나면 적중 · 손익이 여기 모여요.</p></div>') + '</div>'; }
  function ybLink(d) { if (!QUIET || !cfg().pred || noPay()) return ''; var n = ybOpenN();
    return '<div class="card gmd-c ybq ybl"><button type="button" class="ybl-b" data-ybgo="1"><span class="wm-yb">Yago<i>Bet</i></span><span>우리 경기 · 다른 경기 · 스코어 6' + (n ? ' · <b>진행 중 ' + n + '장</b>' : '') + '</span><em>열기 →</em></button></div>'; }
  Y.fcYbNext = function (g) {
    try { var d = Y.state && Y.state.data; if (!QUIET || !cfg().pred || !g || !g.date) return ''; var day = String(g.date).slice(0, 10), s = shop(), bits = [], X = Y.mods && Y.mods.ybx;
      var sb = function (ic, t, res, win, o) { return '<span class="yr-' + res + '">' + ic + ' ' + esc(t) + (o ? ' <small>×' + (+o).toFixed(2) + '</small>' : '') + ' · ' + (res === 'w' ? '<b>적중 +' + won(win) + '</b>' : res === 'v' ? '돌려받음' : res === 'o' ? '정산 중' : '빗나감') + '</span>'; };
      if (X && X.resFor) X.resFor(g).forEach(function (r) { bits.push(sb(r.ic, r.t, r.res, r.win, r.o)); });
      var T = s && s.toto; if (T && T.res !== 'x' && String(T.id || '').replace(/^pre\|/, '').slice(0, 10) === day) bits.push(sb('🗓', '다른 경기 ' + (T.legs || []).length + '개' + (T.done && T.res === 'l' ? ' · ' + (T.hits || 0) + '/' + (T.legs || []).length : ''), T.done ? T.res : 'o', T.win || 0, T.odds));
      var nx = d && (d.next || [])[0], door = !noPay() && nx && nx.league ? '<button type="button" class="ghost" data-ybgo="1">' + (bits.length ? '다음 라운드 배당 열렸어요 →' : '다음 경기 YagoBet 보기 →') + '</button>' : '';
      if (!bits.length && !door) return '';
      return '<div class="mr-ybn' + (bits.length ? '' : ' ybn0') + '"><span class="wm-yb">Yago<i>Bet</i></span>' + (bits.length ? '<span class="ybr-l">' + bits.join('') + '</span>' : '') + door + '</div>'; } catch (e) { return ''; } };
  function ybRecHtml() { if (!cfg().pred) return ''; var s = shop(), L = (s && s.ttLog || []).filter(function (q) { return q && /^[wlc]$/.test(q.res); }); if (!L.length) return '';
    if (L.length < 3) return '';   // Fable: an almost empty card after one slip only crowds the tab
    var S = ttSea(s, potCur()), lw = 0, ll = 0, run = 0, best = 0, tm = {}, net = 0;
    for (var i = 0; i < L.length && (L[i].res === 'w'); i++) run++;
    L.forEach(function (q) { net += (q.win || 0) - ttLost(q); if (q.res === 'w') best = Math.max(best, q.odds || 0); (q.legs || []).forEach(function (l) { if (l.r === 'w') lw++; else if (l.r === 'l') ll++; if (l.k === 1 || (l.r !== 'w' && l.r !== 'l')) return; var n = l.k === 0 ? l.h : l.a, x = tm[n] = tm[n] || [0, 0]; x[l.r === 'w' ? 0 : 1]++; }); });
    var tk = Object.keys(tm), bt = tk.filter(function (n) { return tm[n][0] >= 2; }).sort(function (a, b) { return tm[b][0] - tm[a][0] || tm[a][1] - tm[b][1]; })[0], wt = tk.filter(function (n) { return tm[n][1] >= 2; }).sort(function (a, b) { return tm[b][1] - tm[a][1] || tm[a][0] - tm[b][0]; })[0];
    var hits = L.filter(function (q) { return q.res === 'w'; }).length, sg = function (v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString('ko-KR'); }, nc = Math.round(net / CUR.per);
    var dots = L.slice(0, 10).map(function (q) { return '<i class="yb-d ' + q.res + '" title="' + esc(q.n + '경기 ×' + (q.odds || 1).toFixed(2) + ' · ' + (q.res === 'w' ? '적중' : q.res === 'c' ? '조기 정산' : '빗나감')) + '"></i>'; }).join('');
    var past = host.C && host.C.ybAll ? Object.keys(L.reduce(function (o, q) { o[q.sea] = 1; return o; }, {})).filter(function (k) { return k !== S.sea; }).slice(0, 6).map(function (k) { var o = ttSea(s, k); return '<div class="yb-r"><span>' + esc(k) + '</span><b>' + o.hits + '/' + o.slips + ' · ' + sg(o.net) + '</b></div>'; }).join('') : '';
    return '<div class="yb-box"><div class="fpl-hd"><b>📒 YagoBet 내 기록</b><small>' + esc(S.sea) + ' · ' + S.hits + '/' + S.slips + '장 적중 · 손익 ' + sg(S.net) + '</small></div>'
      + '<div class="yb-k"><span>커리어 적중<b>' + hits + '/' + L.length + '</b></span><span>경기 적중률<b>' + (lw + ll ? Math.round(lw / (lw + ll) * 100) : 0) + '%</b></span><span>커리어 손익<b class="' + (nc >= 0 ? 'p' : 'm') + '">' + sg(nc) + '</b></span><span>최고<b>' + (best ? '×' + best.toFixed(2) : '–') + '</b></span>' + (run >= 2 ? '<span>연속<b>' + run + '</b></span>' : '') + '</div>'
      + '<div class="yb-l"><small>최근 ' + Math.min(10, L.length) + '장</small>' + dots + '<small class="yb-lg"><i class="yb-d w"></i>적중 <i class="yb-d c"></i>조기 정산 <i class="yb-d"></i>빗나감</small></div>'
      + (bt || wt ? '<div class="yb-t">' + (bt ? '<span>믿을 팀 <b>' + esc(shortName(bt)) + '</b> ' + tm[bt][0] + '승</span>' : '') + (wt ? '<span>발등 찍은 팀 <b>' + esc(shortName(wt)) + '</b> ' + tm[wt][1] + '번</span>' : '') + '</div>' : '')
      + (L.some(function (q) { return q.sea !== S.sea; }) ? '<button type="button" class="yb-more" data-fcybk="1">' + (host.C && host.C.ybAll ? '지난 시즌 접기' : '지난 시즌 보기') + '</button>' + past : '') + '</div>'; }
  function ttReceipt(key) { try { var s = shop(), q = ((s && s.ttLog) || []).filter(function (x) { return x && ttKey(x) === key; })[0] || ((s && s.ttPin) || {})[key]; if (!q) return;
      var W = 640, rows = q.legs || [], H = 266 + rows.length * 58, cv = document.createElement('canvas'), k = 2; cv.width = W * k; cv.height = H * k; var g = cv.getContext('2d'); g.scale(k, k);
      g.fillStyle = '#f7f3e8'; g.fillRect(0, 0, W, H); g.fillStyle = '#c9c2b0'; var F = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
      for (var z = 0; z < W; z += 16) { g.beginPath(); g.moveTo(z, H); g.lineTo(z + 8, H - 8); g.lineTo(z + 16, H); g.fill(); }
      g.fillStyle = '#1b1b1b'; g.font = 'italic 900 34px ' + F; g.fillText('Yago', 32, 58); var wd = g.measureText('Yago').width; g.fillStyle = '#1f9d55'; g.fillText('Bet', 32 + wd, 58);
      g.fillStyle = '#555'; g.font = '600 15px ' + F; g.fillText('적중 영수증 · ' + String(q.id || '').split('|')[0].slice(0, 10) + ' · ' + (q.sea || ''), 32, 86);
      g.strokeStyle = '#999'; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(32, 104); g.lineTo(W - 32, 104); g.stroke();
      rows.forEach(function (l, i) { var y = 140 + i * 58; g.fillStyle = '#1b1b1b'; g.font = '700 19px ' + F; g.fillText((l.r === 'w' ? '✓ ' : l.r === 'v' ? '– ' : '✗ ') + shortName(l.h) + '  ' + (l.sc || '') + '  ' + shortName(l.a), 32, y);
        g.fillStyle = '#555'; g.font = '600 15px ' + F; g.fillText(LBY[l.k] + ' 맞히기', 52, y + 22); g.textAlign = 'right'; g.fillStyle = '#1b1b1b'; g.font = '800 19px ' + F; g.fillText('×' + (+l.o || 1).toFixed(2), W - 32, y); g.textAlign = 'left'; });
      var y0 = 140 + rows.length * 58; g.beginPath(); g.moveTo(32, y0 - 10); g.lineTo(W - 32, y0 - 10); g.stroke(); g.setLineDash([]);
      g.font = '800 22px ' + F; g.fillText(rows.length + '경기 합친 배당' + ((+q.odds || 0) >= TT_ODD ? ' (최대)' : ''), 32, y0 + 24); g.textAlign = 'right'; g.fillText('×' + (+q.odds || 1).toFixed(2), W - 32, y0 + 24);
      g.fillStyle = '#1f9d55'; g.font = '900 28px ' + F; g.fillText('🏺 +' + Math.round((q.win || 0) / CUR.per).toLocaleString('ko-KR') + ' ' + CUR.name, W - 32, y0 + 66); g.textAlign = 'left';
      g.fillStyle = '#777'; g.font = '600 13px ' + F; g.fillText((q.free ? '무료 한 장 · ' : '건 ' + Math.round((q.amt || 0) / CUR.per).toLocaleString('ko-KR') + ' ' + CUR.name + ' · ') + '야고비 가상 코인 (진짜 돈 아님)', 32, y0 + 100);
      var a = document.createElement('a'); a.download = 'YagoBet-' + String(q.id || '').split('|')[0].slice(0, 10) + '.png'; a.href = cv.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove(); } catch (e) { Y.diag('fanchat', e); } }
  Y.ybet = {
    season: function (d, sea) { var s = fcEnsure() && shop(); return ttSea(s, sea || potCur()); },
    log: function () { var s = fcEnsure() && shop(); return ((s && s.ttLog) || []).map(function (q) { return JSON.parse(JSON.stringify(q)); }); },
    slip: function (d, id) { var s = fcEnsure() && shop(); if (!s || !id) return null; id = String(id); var q = (s.ttLog || []).filter(function (x) { return x && (ttKey(x) === id || String(x.id) === id); })[0] || (s.ttPin || {})[id]; return q ? JSON.parse(JSON.stringify(q)) : null; },
    pin: function (id) { var s = fcEnsure() && shop(); if (!s || noPay()) return false; var q = Y.ybet.slip(null, id); if (!q) return false; var P = s.ttPin = s.ttPin || {}, k = ttKey(q); P[k] = q; var ks = Object.keys(P); if (ks.length > 12) ks.sort(function (a, b) { return (P[a].at || 0) - (P[b].at || 0); }).slice(0, ks.length - 12).forEach(function (x) { delete P[x]; }); s.rev = Date.now(); fcSave(true); return true; }
  };
  var PL_N = 8, PL_KIND = ['낙관파', '현실파', '비관파'];
  function plSea() { return potCur(); }
  function plGet() { if (!host.FC) return null; var sea = plSea(); if (sea === '시즌' && host.FC.pl) return host.FC.pl;   /* no season name yet: keep the league as it is */ if (!host.FC.pl || host.FC.pl.sea !== sea) { var O = host.FC.pl; if (O && O.n > 0) { try { var rk = plRank(O), me = rk.filter(function (r) { return r.me; })[0]; host.FC.plPast = (host.FC.plPast || []).concat([{ sea: O.sea, rank: me.rank, of: rk.length, p: me.p, n: O.n, top: rk[0].n }]).slice(-10); if (me.rank === 1 && me.g > 0) host.FC.plCard = { t: O.sea + ' 예측 리그 1위 · ' + me.p + '점', q: '팬 ' + (rk.length - 1) + '명을 이겼어요' }; } catch (e) { } }   /* season over: first place gets the 올해의 예언자 card */
      host.FC.pl = { sea: sea, m: {}, me: { g: 0, sc: 0, rs: 0, p: 0 }, ids: [], n: 0 }; fcSave(true); } return host.FC.pl; }
  function plHash(n) { var h = 0; n = String(n); for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) | 0; return Math.abs(h); }
  function plFill(L) { var ks = Object.keys(L.m); if (ks.length >= PL_N || !host.C) return; var have = {}; ks.forEach(function (k) { have[k] = 1; });
    var cand = Object.keys((host.FC && host.FC.fans) || {}).filter(function (k) { var f = host.FC.fans[k]; return f && !have[k] && host.C.roster.some(function (w) { return w.nick === k && !w.staff && w.per !== 'rival' && w.per !== 'troll'; }); }).sort(function (a, b) { return (host.FC.fans[b].xp || 0) - (host.FC.fans[a].xp || 0); });
    host.C.roster.forEach(function (w) { if (!w.staff && !w.cc && /^(jjin|stat|old|crowd|prophet|tac|capo)$/.test(w.per) && !have[w.nick] && cand.indexOf(w.nick) < 0) cand.push(w.nick); });
    for (var i = 0; i < cand.length && Object.keys(L.m).length < PL_N; i++) L.m[cand[i]] = { g: 0, sc: 0, rs: 0, p: 0, k: plHash(cand[i]) % 3 }; }
  function plGuess(k, pW) { var r = function () { return (Math.random() - 0.5) * 1.3; }, cl = function (v) { return Math.max(0, Math.min(4, Math.round(v))); };
    return [cl(1.25 + (pW - 0.42) * 2.4 + [0.6, 0, -0.5][k] + r()), cl(1.0 - (pW - 0.42) * 1.8 + [-0.4, 0, 0.5][k] + r())]; }
  function plRank(L) { var rows = [{ n: '감독 (나)', me: 1, g: L.me.g, sc: L.me.sc, rs: L.me.rs, p: L.me.p }].concat(Object.keys(L.m).map(function (k) { var x = L.m[k]; return { n: k, g: x.g, sc: x.sc, rs: x.rs, p: x.p, k: x.k }; }));
    rows.sort(function (a, b) { return b.p - a.p || b.sc - a.sc || b.rs - a.rs || (b.me ? 1 : 0) - (a.me ? 1 : 0); }); rows.forEach(function (r, i) { r.rank = i ? (r.p === rows[i - 1].p && r.sc === rows[i - 1].sc && r.rs === rows[i - 1].rs ? rows[i - 1].rank : i + 1) : 1; }); return rows; }
  function plKick() { var L = plGet(); if (!L || !host.C || host.C.rep) return null; plFill(L); if (host.FC.plCard) { var pc = host.FC.plCard; host.FC.plCard = null; try { cardAdd('oracle', '🏆', '올해의 예언자', pc.t, pc.q); } catch (e) { } }   /* the season-end card waits for the next match (cardAdd needs one) */ if (!L.cur || L.cur.id !== host.C.id) { var pW = econPW(), g = {}; Object.keys(L.m).forEach(function (k) { g[k] = plGuess(L.m[k].k, pW); }); L.cur = { id: host.C.id, g: g }; fcSave(true); } return L; }
  function plCan() { if (!cfg().pred || !host.C || host.C.rep || noPay()) return false; try { var P = predInfo(); return !!(P && !P.fr); } catch (e) { return false; } }
  function plSettle(sn, b) { var L = plGet(); if (!L || !plCan() || !L.cur || L.cur.id !== host.C.id || L.ids.indexOf(host.C.id) >= 0 || host.C.rep) return; L.ids.push(host.C.id); if (L.ids.length > 80) L.ids.shift();
    var before = plRank(L), res = dpRes([sn.us, sn.ts]), pts = function (g) { return !g ? 0 : g[0] === sn.us && g[1] === sn.ts ? 3 : dpRes(g) === res ? 1 : 0; };
    Object.keys(L.cur.g).forEach(function (k) { var x = L.m[k]; if (!x) return; var p = pts(L.cur.g[k]); x.g++; x.p += p; if (p === 3) x.sc++; else if (p === 1) x.rs++; });
    var mp = 0; if (b) { mp = b.sc ? pts(b.sc) : b.pick === res ? 1 : 0; L.me.g++; L.me.p += mp; if (mp === 3) L.me.sc++; else if (mp === 1) L.me.rs++; }
    L.n = (L.n || 0) + 1; var after = plRank(L), r0 = before.filter(function (r) { return r.me; })[0], r1 = after.filter(function (r) { return r.me; })[0];
    host.C.plRes = { mp: mp, bet: !!b, r0: r0.rank, r1: r1.rank, top: after[0].me ? (after[1] || {}).n : after[0].n, topMe: after[0].me ? 1 : 0, gap: after[0].p - r1.p }; evGo('plEnd', host.C.plRes); }
  function plHtml() { if (!cfg().pred) return ''; var L = plGet(); if (!L) return ''; plFill(L); var rk = plRank(L); if (!rk.length) return '';
    var gs = L.cur && host.C && L.cur.id === host.C.id ? L.cur.g : null, today = gs ? Object.keys(gs).slice(0, 3).map(function (k) { return '<span>' + esc(k) + ' <b>' + gs[k][0] + '-' + gs[k][1] + '</b></span>'; }).join('') : '';
    var show = rk.slice(0, 6), mine = rk.filter(function (r) { return r.me; })[0]; if (mine && show.indexOf(mine) < 0) show.push(mine); if (!(L.n > 0)) return '<div class="fpl-box"><div class="fpl-hd"><b>🏆 예측 리그</b><small>' + esc(L.sea) + ' · 스코어 3점 · 결과 1점</small></div>' + (today ? '<div class="fpl-today"><i>오늘 팬 예측</i>' + today + '</div>' : '') + '<p class="fpl-empty">첫 경기가 끝나면 순위가 생겨요. 감독님과 단골 팬 ' + Object.keys(L.m).length + '명이 시즌 내내 겨뤄요.</p></div>';
    return '<div class="fpl-box"><div class="fpl-hd"><b>🏆 예측 리그</b><small>' + esc(L.sea) + ' · 스코어 3점 · 결과 1점 · ' + (L.n || 0) + '경기</small></div>'
      + (today ? '<div class="fpl-today"><i>오늘 팬 예측</i>' + today + '</div>' : '')
      + '<table class="fpl-tbl"><tr><th>#</th><th>이름</th><th>경기</th><th>스코어</th><th>결과</th><th>점수</th></tr>' + show.map(function (r) { return '<tr' + (r.me ? ' class="fpl-me"' : '') + '><td>' + r.rank + '</td><td class="fpl-nm">' + esc(r.n) + (r.k != null ? ' <small>' + PL_KIND[r.k] + '</small>' : '') + '</td><td>' + r.g + '</td><td>' + r.sc + '</td><td>' + r.rs + '</td><td class="fpl-pts">' + r.p + '</td></tr>'; }).join('') + '</table></div>'; }
  Y.fcCoinLine = function (g) {
    try { if (!QUIET || !g || !g.date) return ''; var s = shop(), L = s && s.last; if (!L || !L.id || L.rp || String(L.id).split('|')[0].slice(0, 10) !== String(g.date).slice(0, 10) || (g.gf != null && L.sc && L.sc !== g.gf + '-' + g.ga)) return '';
      var TW = s.toto && s.toto.id === L.id && s.toto.res === 'w' ? s.toto.win || 0 : 0, v2 = L.v === 2, add = Math.round(((v2 ? (L.pa || 0) : 0) + (L.pr && L.pr.w || 0) * POT_K + TW) / 1000) * 1000, jar = Math.round((L.pa || 0) * (v2 ? 0.5 : 1) * POT_K / 1000) * 1000, bits = [];   // coin-bal-v1: match pay now + the jar's season bonus · yb-nolimit-v1: 예측 · YagoBet wins went to the wallet too
      var CF = cfg();
      if (L.dq && CF.don) bits.push('<span' + (L.dqs ? ' title="경기 보너스 안에 들어 있어요"' : '') + '>🪙 후원 <b>' + (L.dqc || L.dq) + '번</b>' + (L.dqs ? ' · 🪙 ' + wonN(L.dqs) : '') + '</span>'); if (L.dqk && CF.don) bits.push('<span class="mrc-k">👑 후원왕 <b>' + esc(L.dqk) + '</b></span>'); if (L.dqp && CF.don) bits.push('<span>🎯 공약 달성</span>');
      // yb-res-v1: the YagoBet slip moved into its own line above (Y.fcYbNext)
      if (L.pr && CF.pred) bits.push('<span>🎯 ' + (L.pr.h ? '<b>' + (L.pr.x ? '스코어 적중' : '예측 적중') + '</b>' : '예측 빗나감') + '</span>');
      if (add > 0) bits.push('<span class="mrc-pay" title="지갑에 바로 들어왔어요">💰 <b>+' + won(add) + '</b></span>'); if (jar > 0) bits.push('<span class="mrc-jar" title="시즌이 끝나면 보너스로 지갑에 들어와요">🏺 +' + won(jar) + '<i class="mrc-s">시즌 끝에 받아요 · 모인 ' + wonN(potDue()) + '</i></span>');
      return bits.length ? '<div class="mr-coin">' + bits.join('') + '</div>' : '';
    } catch (e) { return ''; }
  };
  Y.fcPredLeague = function () { try { var L = plGet(); if (!L || !(L.n > 0)) return null; var rk = plRank(L), me = rk.filter(function (r) { return r.me; })[0], s = shop(), bl = (s && s.betLog || []).filter(function (x) { return x && x.q; }); return { sea: L.sea, n: L.n, rank: me.rank, of: rk.length, p: me.p, sc: me.sc, rs: me.rs, g: me.g, top: rk[0].n, bets: bl.length, hits: bl.filter(function (x) { return x.pick === x.res; }).length }; } catch (e) { return null; } };
  function shSbst(id) { return '<span class="sh-sbst k-' + String(id || 'base').replace(/[^a-z0-9]/g, '') + '"><i class="t h">HOM</i><b class="d h">2</b><em></em><b class="d a">1</b><i class="t a">AWY</i><u></u></span>'; }
  function shCapAv(fr) { var av = ''; try { av = Y.coachAv('') || ''; } catch (e) { } if (!av) return '<i></i>'; return '<span class="shfr cofr-' + (/^[a-z0-9]{2,12}$/.test(fr || '') ? fr : 'base') + '">' + av + '</span>'; }
  function shSample(c, id, it) {
    if (SH4[c + '-' + id] || c === 'tl') sh4Css();   // shop-new-20
    if (c === 'engr') return shExt('sample', id) || '<span class="sh-big">🏆</span>';   // v522x
    if (c === 'sbst') return shSbst(id);
    if (c === 'dth' || c === 'ltb') { var im = shImg(c, id); return '<span class="sh-dthp"' + (im ? ' style="background-image:url(' + im + ')"' : '') + '></span>'; }   // shop-img-v1
    if (c === 'title' || c === 'mascot' || WIDGET_CATS.indexOf(c) >= 0) return '<span class="sh-big">' + (it[3] || '·') + '</span>';
    if (c === 'emote') return '<span class="sh-emos">' + it[3].map(shEmoHtml).join('') + '</span>';
    if (c === 'gear') return '<span class="sh-big">' + { mic: '🎙', cam: '📹', light: '💡', studio: '🏢', drone: '🚁' }[id] + '</span>';
    if (c === 'horn') return '<span class="sh-big">' + ({ base: '🔇', horn: '📯', crowd: '🙌', fanfare: '🎺', bells: '🔔', orch: '🎻', airhorn: '📢', drum: '🥁', choir: '🎶', anthem: '🎖️', myst: '🌌' }[id] || '🔊') + '</span>';
    if (c === 'entry') return '<span class="sh-ent ent-' + id + '">' + (id === 'base' ? '—' : { royal: '🎺 회장님 입장!', vip: '🟥 VIP 입장', wave: '👋 손 흔들며 입장', confetti: '🎊 꽃가루 입장', neon: '💡 네온 입장', legend: '🌟 전설이 왔다', myst: '🌌 신의 강림' }[id] || '✨ 입장') + '</span>';
    if (c === 'crown') return '<span class="sh-crs ysk-crown-' + id + '"><b>9.1</b></span>';
    if (c === 'rt') return '<span class="sh-rts ysk-rt-' + id + '"><b class="hi">8.2</b><b class="mid">7.1</b><b class="lo">6.5</b><b class="bad">5.8</b></span>';
    if (c === 'flow') return '<span class="sh-flow ysk-flow-' + id + '"><svg viewBox="0 0 100 36" preserveAspectRatio="none"><path class="ln us" d="M0 26 C 15 22, 22 6, 35 12 S 55 30, 68 14 S 88 4, 100 10"/><path class="ln them" d="M0 30 C 20 32, 40 26, 60 31 S 85 28, 100 30"/></svg></span>';
    if (c === 'pitch') return '<span class="sh-pitch ysk-pitch-' + id + '"><i></i><i></i><i></i><i></i><u></u></span>';
    if (c === 'goal') return '<span class="sh-goal ysk-goal-' + id + '"><b>GOAL</b></span>';
    if (c === 'sb') return '<span class="sh-sb ysk-sb-' + id + '"><b>2</b><i>:</i><b>1</b></span>';
    if (c === 'alert') return '<span class="sh-al ysk-alert-' + id + '"><i>🎁</i><b>' + won(1000000) + '</b></span>';
    if (c === 'nick') return '<span class="sh-nk ysk-nick-' + id + '"><b class="fc-n t-club">💚 찐팬37</b></span>';
    if (c === 'flag') { var FS2 = FLAG_ST; return '<span class="sh-fl ysk-flag-' + FS2[id] + '"><b>' + (it[3] ? esc(String(it[3]).replace(/\{c\}/g, '우리 팀')) : '—') + '</b></span>'; }
    if (c === 'voice' || c === 'speech' || c === 'frame' || c === 'gpack') return '<span class="sh-big">' + (it[3] || '🗣️') + '</span>';
    if (c === 'boost') return '<span class="sh-big">' + { base: '👁', hot: '🔥', trend: '📈', mega: '🚀' }[id] + '</span>';
    if (c === 'cap') return '<span class="sh-cap sk-' + id + '"><i></i><span><b>비서</b><em>앞서가요!</em></span></span>';
    if (c === 'bg') return '<span class="sh-bg ysk-bg-' + id + '"><i></i></span>';
    if (c === 'album') return '<span class="sh-alb ysk-album-' + id + '"><span class="ap"></span><span class="ap"></span><span class="ap"></span><span class="ap"></span></span>';   // shop-new-v1
    if (c === 'ccase') return '<span class="sh-ccs ysk-ccase-' + id + '"><i class="cc"><b class="cd">8.1</b></i></span>';
    if (c === 'paper') return '<span class="sh-ppr ysk-paper-' + id + '"><span class="mp-tz"><span class="mp-th"><i class="mh"></i><i class="ln"></i><i class="ln"></i></span><b>1면</b></span></span>';
    if (c === 'troom') return '<span class="sh-trm ysk-troom-' + id + '"><span class="cabinet"><i>🏆</i><u class="cab-board"></u></span></span>';
    if (OVP_CATS.indexOf(c) >= 0 || OVP_X.indexOf(c) >= 0) { ovpCss(); var K = ' class="ysk-' + c + '-' + id + (seaId(id) ? ' ysk-' + c + '-sea' : '') + '"', W = function (h) { return '<span class="ovpv"><span' + K + '>' + h + '</span></span>'; };   // ov-parts-v1 previews (Bradford sample)
      if (c === 'ovchat') return W('<span class="ov-fan"' + (id === 'crest' && Y.state && Y.state.data && Y.state.data.hasCrest ? ' style="--ovp-crest:url(/img/crest)"' : '') + '><span class="ovf-h"><b>팬 채팅</b></span><span class="fc-m"><b class="fc-n">bfd_1903</b><span class="fc-t">스완 오늘 날았다</span></span><span class="fc-m"><b class="fc-n">밸리퍼레이드</b><span class="fc-t">1-0 지키자</span></span></span>');
      if (c === 'ovnick') return W('<span class="ov-fan"><span class="fc-m"><b class="fc-n">bfd_1903</b><span class="fc-t">가자!</span></span><span class="fc-m"><i class="fc-bd me">감독</i><b class="fc-n st-me">감독님</b> <span class="fc-t">교체 준비해</span></span></span>');
      if (c === 'ovtop') return W('<span class="gs gt gbc"><span class="gt-tab"><s>TABLE</s><b>순위</b></span><span class="gt-mid"><span class="gt-k">리그 투</span><span class="gt-v">4위 ▲2</span></span></span>');
      if (c === 'ovgoal') return W('<span class="gs gl tc" style="--gc:#7a1f2b"><span class="min">34\'</span><span class="tx">⚽ 스완 1–0</span></span>');
      if (c === 'ovpred') return W('<span class="fc-pred"><span class="fp-hd"><b>🎯 승부 예측</b><small>10분까지</small></span><span class="fp-opts"><span class="fp-o on"><b>BFD 승</b><em>×1.80</em></span><span class="fp-o"><b>무</b><em>×3.40</em></span><span class="fp-o"><b>PET 승</b><em>×4.10</em></span></span></span>');
      if (c === 'ovbadge') return W('<span class="fpl-tbl"><span class="tr"><span class="fpl-nm">1 bfd_1903</span><span class="fpl-pts">41</span></span><span class="tr fpl-me"><span class="fpl-nm">2 감독님</span><span class="fpl-pts">38</span></span></span>');
      if (c === 'cback') return W('<span class="yflip-back">YAGOBI</span>');
      if (c === 'cpack') return W('<span class="packpop"><span class="pack-box"><span class="cb-kicker">🎴 새 카드 팩 · 3장</span></span></span>');
      if (c === 'nplate') return id === 'base' ? '<span class="sh-big">🏷</span>' : W('<span class="ynp-plate"><b>브래드포드 감독</b><small>2번째 시즌</small></span>');
      if (c === 'jar') return W('<span class="sh-inc-a"><small>🏁 시즌 끝 보너스</small><b>약 1,240 Y</b></span>'); }
    if (c === 'ovset' && id === 'base') return '<span class="sh-big">📺</span>';
    if (c === 'ovset' && id !== 'base') { var oi = shImg('ovset', id); if (oi) return '<span class="sh-dthp sh-ovp" style="background-image:url(' + oi + ')"></span>'; }
    if (c === 'ovset') return '<span class="sh-ovs ovs-' + id + '"><u>LIVE</u><b>팬 채팅</b><i></i><i></i><em>71\' GOAL</em></span>';   // ovset-v1 small static preview
    return '<span class="sh-chat ysk-chat-' + id + '"><i></i><i></i><i></i></span>';
  }
  function shIncome() {
    if (QUIET) { var qs = shop(), qw = shWallet(), qd = potDue(), ql = ((qs && qs.log) || []).filter(function (x) { return x && (x.pot || x.total); })[0];
      return '<div class="sh-inc"><div class="sh-inc-w"><small>내 ' + CUR.name + '</small><b><i class="ycn"></i>' + wonN(qw) + '</b><em>경기마다 지갑에 바로 들어와요</em></div><div class="sh-inc-a"><small>🏁 시즌 끝 보너스</small><b>' + (qd ? '약 ' + won(qd) : '–') + '</b><em>경기 수입의 25%가 쌓여 시즌이 끝나면 들어와요</em></div>'
        + '<div class="sh-inc-c"><span>' + (ql ? '최근 <b>' + won(ql.total) + '</b><small>' + esc(ql.comp || '') + '</small>' : '아직 받은 보상이 없어요') + ' <button type="button" class="ghost yst-o" data-yclog="1">📒 기록</button></span></div></div>'; }
    var s = shop(), d = Y.state && Y.state.data, m = d && d.liveMatch && d.liveMatch.match, E = host.C && host.C.econ;
    if (!E && d) { try { var nx = (d.next || [])[0]; E = econCalc(d, nx ? { comp: nx.comp, stage: nx.stage } : null); } catch (e) { } }
    var last = (s.log || [])[0], sea = String((d && d.season) || '').slice(0, 9), seaT = s.sea && s.sea[sea] || 0;
    var parts = E ? E.parts.map(function (p) { return '<span title="' + esc(p[2]) + '">' + esc(p[0]) + ' <b>×' + (Math.round(p[1] * 100) / 100) + '</b></span>'; }).join('') : '';
    var wl = shWallet();
    return '<div class="sh-inc"><div class="sh-inc-w"><small>내 ' + CUR.name + '</small><b><i class="ycn"></i>' + wonN(wl) + '</b><em>' + (wl < shPerMatch() ? '한 경기면 ' + won(Math.round(shPerMatch() / 1000) * 1000) + ' 더 들어와요' : '쓸 수 있어요') + '</em></div><div class="sh-inc-a"><small>' + (m && m.live ? '오늘 경기 기본 수입' : '다음 경기 기본 수입') + '</small><b>' + (E ? won(E.T) : '–') + '</b><em title="승리 보너스: 어려운 경기일수록 많이 (최대 +27%) · 자이언트 킬링: 선발 몸값 2·3·5배 차이면 +10·20·35% · 빅6 격파 +10% (더블이면 +10% 더) · 무승부: 약할수록 많이 (최대 +13%) · 패배: 보너스 없음">승 ×1.05 + 보너스 · 무 + 보너스 · 패 ×0.85 · 골마다 +5% ⓘ</em></div>'
      + '<div class="sh-inc-b">' + parts + '</div>'
      + '<div class="sh-inc-c"><span>지난 경기 <b>' + (last ? won(last.total) : '–') + '</b>' + (last ? '<small>' + esc(last.opp || '') + ' ' + esc(last.sc || '') + (last.qr ? ' · ⚡ 즉결이라 30%' : '') + '</small>' : '') + (s.last ? ' <button type="button" class="ghost yst-o" data-ystopen="1">🧾 정산 보기</button>' : '') + ' <button type="button" class="ghost yst-o" data-yclog="1">📒 기록</button>' /* ycl-v1 */ + '</span><span>이번 시즌 <b>' + won(seaT) + '</b></span><span>경기당 평균 <b>' + won(Math.round(shPerMatch() / 1000) * 1000) + '</b></span></div></div>';
  }
  function shDeal() {
    var d = Y.state && Y.state.data, day = String((d && (d.gameDate || d.date)) || new Date().toISOString().slice(0, 10)), ck = ''; try { ck = Y.careerKey ? String(Y.careerKey(d) || '') : ''; } catch (e) { }
    if (shDeal.k === day + ck && shDeal.v !== undefined && !(shDeal.v && shOwn(shDeal.v.c, shDeal.v.id) && !shDeal.v.kept)) return shDeal.v;
    if (shDeal.k === day + ck && shDeal.v) { shDeal.v.kept = 1; return shDeal.v; }   // bought today: it stays today's deal (shown as owned)
    var L = []; SHOP.forEach(function (g) { if (g.cat === 'boost' || g.cat === 'gear' || g.cat === 'big' || SH_HIDE[g.cat]) return; g.items.forEach(function (it) { if (it[2] && it[2] <= 25000000 && !it[4] && !shSecret(g.cat, it[0]) && !SH_HIDE_IT[g.cat + '.' + it[0]]) L.push([g.cat, it[0]]); }); });
    var h = 0, str = day + '|' + ck; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    var v = null; for (var j = 0; j < L.length; j++) { var x = L[(h + j * 7) % L.length]; if (!shOwn(x[0], x[1])) { v = { c: x[0], id: x[1], day: day }; break; } }
    shDeal.k = day + ck; shDeal.v = v; return v;
  }
  function shPrice(c, id) { var it = shItem(c, id); if (!it) return 0; var dl = shDeal(); return dl && dl.c === c && dl.id === id ? Math.round(it[2] * 0.8 / 1000) * 1000 : it[2]; }
  function shCard(g, it) {
    if (shSecret(g.cat, it[0]) && !shSecOpen(g.cat)) { var tp = shSecTop(g.cat); return '<div class="sh-it t-x sh-lock" title="이 카테고리 최고 등급을 가지면 정체가 드러나요"><i class="sh-tier">✦ 비밀</i><span class="sh-qm"><b>?</b></span><b>???</b><em class="shp no">??? Y</em><small class="wt lk">🔒 ' + (tp ? esc(tp[1]) + (hasB(tp[1]) ? '을' : '를') : '최고 등급을') + ' 사면 열려요</small></div>'; }
    var rv = shSecret(g.cat, it[0]) && shop() && !(shop().secSeen || {})[g.cat] && !shOwn(g.cat, it[0]); if (rv) { shop().secSeen = shop().secSeen || {}; shop().secSeen[g.cat] = 1; try { fcSave(true); } catch (e) { } }
    var s = shop(), c = g.cat, id = it[0], k = c + '.' + id, own = shOwn(c, id), w = shWallet(), tr = shSecret(g.cat, it[0]) ? ['✦ 비밀', 'x'] : tierFor(it[2]), dp = shPrice(c, id), deal = dp !== it[2];
    it = it.slice(); it[2] = dp;
    var eqReal = g.multi ? own : (s.eq[c] || 'base') === id, pre = host.SH_PRE && host.SH_PRE[c] === id, wish = s.wish && s.wish[k];

    // not owned = price (and how much is missing, short, so it never clips)
    var wearing = !g.multi && eqReal;
    var st = g.multi ? (own ? '<em class="ok">✓ 가짐</em>' : '<em class="shp' + (w < it[2] ? ' no' : '') + '">' + won(it[2]) + '</em>')
      : wearing ? '<em class="sh-act wr">' + (id === 'base' ? '기본' : '벗기') + '</em>' : own ? '<em class="sh-act">입기</em>' : '<em class="shp' + (w < it[2] ? ' no' : '') + '">' + won(it[2]) + '</em>';
    var lim = !!it[4], lock = lim && !own && !shReqOk(it[4]);
    var wait = lock ? '<small class="wt lk">🔒 ' + shReqTxt(it[4]) + '</small>' : !own && w < it[2] ? '<small class="wt">' + (QUIET ? wonN(it[2] - w) + ' 더' : shWait(it[2])) + '</small>' : '';
    return '<button type="button" class="sh-it t-' + tr[1] + (rv ? ' sh-reveal' : '') + (wearing ? ' on wear' : '') + (pre ? ' pre' : '') + (own ? ' own' : '') + (own && !wearing && id !== 'base' && it[2] ? ' mine' : '') + '" data-shit="' + k + '">'
      + (wearing ? '<i class="sh-band">✓ 입는 중</i>' : own && id !== 'base' && it[2] ? '<i class="sh-rib">보유</i>' : '')
      + (it[2] ? '<i class="sh-tier">' + (lim ? '🎟 한정 · ' : '') + tr[0] + '</i>' : '') + (!own && it[2] ? '<i class="sh-wish' + (wish ? ' on' : '') + '" data-shwish="' + k + '" title="찜하기">' + (wish ? '♥' : '♡') + '</i>' : '')
      + (deal && !own ? '<i class="sh-deal">🏷 오늘 -20%</i>' : '') + shSample(c, id, it) + '<b>' + esc(it[1]) + '</b>' + (deal && !own ? '<s class="sh-was">' + won(shItem(c, id)[2]) + '</s>' : '') + st + wait + shExt('badge', c, id) + '</button>';   // shoplv: 무게 칸 · Lv
  }
  var SH_HIDE = { speech: 1, pitch: 1, sb: 1, nick: 1, boost: 1, mom: 1, cframe: 1 };
  Object.keys(RETIRE).forEach(function (c) { SH_HIDE[c] = 1; });
  if (!shCat('ovset')) { var gOv = { cat: 'ovset', name: '📺 중계 세트', note: '경기 중 오버레이(팬 채팅 · 위쪽 정보창 · 비서 카드)가 한 번에 바뀌어요 · 평소엔 조용, 골 순간에만 한 번',
      items: [['base', '기본', 0, '📺'], ['terrace', '🧣 테라스', 11000, '🧣'], ['paper', '📰 1면 헤드라인', 11000, '📰'], ['day', '⛅ 토요일 3시', 11000, '⛅'], ['night', '🌙 심야 중계석', 34000, '🌙'], ['chalk', '📋 작전판', 34000, '📋'], ['hall', '🏛 명예의 전당', 90000, '🏛'], ['led', '📟 전광판', 90000, '📟']] };
    gOv.items.forEach(function (it) { it[2] = it[2] * 100; }); var iEm = SHOP.indexOf(shCat('emote')); if (iEm >= 0) SHOP.splice(iEm, 0, gOv); else SHOP.push(gOv); }
  [{ cat: 'album', name: '📒 앨범 표지', note: '카드 › 이번 시즌 앨범의 바탕과 테두리가 바뀌어요', items: [['base', '기본', 0, '📒'], ['cream', '빈티지 스티커북', 250, '📜'], ['leather', '가죽 바인더', 600, '🟫'], ['carbon', '카본 바인더', 2400, '⬛'], ['gold', '골드 에디션', 8000, '🟨']] },
   { cat: 'ccase', name: '🗃 카드 케이스', note: '앨범 · 스페셜 카드가 케이스에 담겨 보여요 · 카드 자체는 그대로', items: [['base', '기본', 0, '🃏'], ['toploader', '탑로더', 200, '▫️'], ['slab', '그레이딩 슬랩', 900, '🔲'], ['wood', '원목 액자', 2200, '🪵'], ['onyx', '블랙 오닉스', 7500, '◼️']] },
   { cat: 'paper', name: '📰 신문 지면', note: '매치센터의 오늘 신문 1면 미리보기 지면이 바뀌어요', items: [['base', '크림 조간', 0, '📰'], ['tab', '타블로이드', 220, '🗞'], ['pink', '연어빛 경제면', 800, '📈'], ['eve', '흑백 석간', 1800, '🌆'], ['sport', '스포츠 특보', 3000, '⚡']] },
   { cat: 'troom', name: '🏆 트로피룸 진열대', note: '기록실 › 트로피룸 진열장의 벽 · 선반 · 조명이 바뀌어요', items: [['base', '원목 진열장', 0, '🪵'], ['marble', '대리석 홀', 900, '🏛'], ['glass', '유리 진열장', 2000, '🔷'], ['navy', '클럽 박물관', 3200, '🎖'], ['night', '심야 스포트라이트', 9000, '🔦']] }
  ].forEach(function (g) { if (shCat(g.cat)) return; g.items.forEach(function (it) { it[2] = it[2] * 1000; }); SHOP.push(g); });
  var OVP_CATS = ['ovchat', 'ovnick', 'ovtop', 'ovgoal', 'ovpred', 'ovbadge'], OVP_X = ['cback', 'cpack', 'nplate', 'jar'];
  [{ cat: 'ovchat', name: '💬 채팅 창 틀', note: '경기 화면 위 팬 채팅의 틀과 바탕 · ● 0 (늘 정지) · 글자 크기와 줄 수는 그대로', items: [['base', '기본', 0, '💬'], ['glass', '유리 패널', 220, '🔲'], ['led', 'LED 광고판', 900, '📟'], ['booth', '중계석 나무', 2400, '🪵'], ['prog', '매치데이 프로그램', 7000, '📜'], ['crest', '우리 팀 로고 워터마크', 1100, '🛡']] },   // ov-crest-v1 (jacob 12-11 '여기 뒤에 팀 로고'): FM's own crest, very faint, behind the chat; any 중계 세트 keeps its look
   { cat: 'ovnick', name: '🏷 내 닉 스타일', note: '팬 채팅에 내가 직접 쓴 줄의 배지와 닉 · ● 0 · 팬 닉은 그대로 (팬 채팅 설정 › 나도 채팅 쓰기)', items: [['base', '기본', 0, '🏷'], ['init', '이니셜 배지', 180, '🔴'], ['arm', '주장 완장', 700, '🟨'], ['ink', '서명 잉크', 1800, '✒️'], ['gold', '금 각인', 5500, '🟡']] },
   { cat: 'ovtop', name: '📊 상단 창 카드', note: '경기 화면 위쪽 정보창 카드(숫자 · 순위 · 기억)의 모양 · ● 0 · 점수판 스킨과는 따로', items: [['base', '기본', 0, '📊'], ['bug', '스코어 버그', 300, '⬛'], ['ticket', '입장권', 900, '🎟'], ['board', '전술 칠판', 2200, '📋'], ['dot', '도트 전광판', 6000, '🟧']] },
   { cat: 'ovgoal', name: '⚽ 오버레이 골 순간', note: '우리 골 때만 위쪽 골 띠와 채팅 골 줄에 한 번 · ● 골 순간 1.5초만, 그 외엔 0 · 가볍게 모드면 꺼짐', items: [['base', '기본', 0, '⚽'], ['net', '골망 출렁', 400, '🥅'], ['flood', '조명 번쩍', 1200, '💡'], ['mosaic', '관중 카드섹션', 3000, '🟥'], ['smoke', '연막 기둥', 9000, '🟠']] },
   { cat: 'ovpred', name: '🔮 예측 티켓', note: '승부 예측 카드의 모양 · ● 0 · 거는 방법과 코인은 그대로', items: [['base', '기본', 0, '🔮'], ['ticket', '경기표', 220, '🎫'], ['note', '손글씨 노트', 700, '📝'], ['dot', '도트 전광판', 2200, '🟧'], ['vip', '금박 VIP석', 7000, '🎖']] },
   { cat: 'ovbadge', name: '🏅 예측 리그 배지', note: '팬 예측 리그 표에서 내 이름 옆 배지 · ● 0', items: [['base', '없음', 0, '🏅'], ['tag', '예측러 태그', 150, '🏷'], ['shield', '방패 휘장', 600, '🛡'], ['medal', '은메달', 1700, '🥈'], ['crown', '예언자 왕관', 5500, '👑']] },
   { cat: 'cback', name: '🎴 카드 뒷면', note: '팩에서 뒤집기 전 카드 뒷면 + 카드 뒷면 기록 칸 · ● 0', items: [['base', '기본', 0, '🎴'], ['wine', '와인 줄무늬', 200, '🟥'], ['ledger', '빈티지 기록지', 650, '📜'], ['carbon', '카본', 2400, '⬛'], ['foil', '홀로 포일', 7500, '🌈']] },
   { cat: 'cpack', name: '📦 카드 팩 포장', note: '새 카드가 담겨 오는 상자 · ● 0', items: [['base', '기본', 0, '📦'], ['kraft', '크라프트 봉투', 250, '🟫'], ['foilp', '은박 팩', 800, '⬜'], ['tin', '틴 케이스', 1800, '🥫'], ['vault', '금고 상자', 6500, '🔐']] },
   { cat: 'nplate', name: '🏷 감독 명패', note: '기록실 › 트로피룸 진열장 아래 내 명패 (칭호 · 몇 번째 시즌) · ● 0', items: [['base', '없음', 0, '🏷'], ['brass', '황동 명패', 180, '🟨'], ['wood', '원목 명패', 900, '🪵'], ['marble', '대리석 명패', 1600, '🏛'], ['gold', '금장 명패', 5000, '🟡']] },
   { cat: 'jar', name: '🫙 시즌 저금통', note: '상점 위 "시즌 항아리" 칸의 모양 (시즌 끝 보너스가 모여요) · ● 0', items: [['base', '기본', 0, '🫙'], ['glass', '유리병', 150, '🫙'], ['tin', '깡통', 500, '🥫'], ['ceramic', '도자기 항아리', 1500, '🏺'], ['gold', '황금 항아리', 5500, '🟡']] }
  ].forEach(function (g) { if (shCat(g.cat)) return; g.items.forEach(function (it) { it[2] = it[2] * 1000; }); SHOP.push(g); });
  (function () { var g = shCat('cap'); if (!g) return; [['press', '기자회견 백보드', 900000, '🎤'], ['l3', '방송 하단 자막 2단', 7500000, '📺']].forEach(function (it) { if (!g.items.some(function (x) { return x[0] === it[0]; })) g.items.push(it); }); })();
  var SEA_ED = [['ovchat', '채팅 창 틀', 900, '💬'], ['ovtop', '상단 창 카드', 900, '📊'], ['ovpred', 'YagoBet 슬립', 800, '🎰'], ['cback', '카드 뒷면', 600, '🎴'], ['nplate', '감독 명패', 1400, '🏷'], ['ovgoal', '골 순간', 2000, '⚽']];
  function seaYY() { var m = /^(?:19|20)(\d\d)/.exec(String(((Y.state && Y.state.data) || {}).season || '')); return m ? +m[1] : 0; }
  function seaLab(yy) { var n = (+yy + 1) % 100; return yy + '/' + (n < 10 ? '0' : '') + n; }
  function seaId(id) { return /^s\d\d$/.test(id || ''); }
  function seaSync() { var yy = seaYY(), s = host.FC && host.FC.shop, want = {}; if (yy) want[yy] = 1; if (s && s.own) Object.keys(s.own).forEach(function (k) { var m = /^[a-z]+\.s(\d\d)$/.exec(k); if (m && s.own[k]) want[m[1]] = 1; });
    Object.keys(want).forEach(function (y) { SEA_ED.forEach(function (e) { var g = shCat(e[0]), id = 's' + y; if (g && !g.items.some(function (x) { return x[0] === id; })) g.items.push([id, seaLab(y) + ' ' + e[1], e[2] * 1000, e[3], 'sea:' + y]); }); }); }
  function seaOwnN(yy) { return SEA_ED.filter(function (e) { return shOwn(e[0], 's' + yy); }).length; }
  [{ cat: 'big', name: '🏆 큰 목표', multi: true, note: '몇 시즌 모아서 사는 것 · 한 번 사면 영구', items: [['base', '없음', 0, '🏆'], ['stand', '우리 응원석 이름', 12000, '🧣'], ['poster', '시즌 결산 극장판 표지', 15000, '🎞'], ['statue', '레전드 동상', 18000, '🗿'], ['museum', '클럽 박물관 한 칸', 30000, '🏛']] }]
    .forEach(function (g) { if (shCat(g.cat)) return; g.items.forEach(function (it) { it[2] = it[2] * 1000; }); SHOP.push(g); });
  var USE = { paper: [300, '📰', '신문 1면 특별판', '다음 경기 매치센터 오늘 신문 1면 띠가 금테 특별판으로'], evt: [250, '🎙', '팬 이벤트 정하기', '다음 경기 팬 채팅 이벤트 하나를 내가 골라요 · 다음 경기에 못 열리면 그다음 경기로 넘어가요'], chant: [200, '🎵', '응원가 한 곡', '다음 경기 팬 채팅에서 처음 다 같이 부르는 응원가가 금색 "우리 응원가" 줄로'],
    rem: [1500, '🎴', '카드 리마스터', '카드 1장을 /25 크롬 판으로 (기록은 그대로)'], gold: [800, '🏅', '업적 금박 각인', '이룬 업적 하나를 금색 메달로'], frame: [500, '🧾', '적중 슬립 액자', 'YagoBet 맞힌 슬립 1장을 기록실 트로피룸에 걸기'] };
  var USE_READY = { chant: 1, evt: 1 };
  var LV_CATS = ['ovchat', 'ovtop', 'ovpred', 'ovnick', 'nplate', 'cback'];
  function x3() { var s = shop(); if (!s) return null; var X = s.x3 = s.x3 || {}; X.q = X.q || {}; X.done = X.done || {}; X.tg = X.tg || {}; X.lv = X.lv || {}; X.log = X.log || []; X.inc = X.inc || {}; return X; }
  function x3Ck() { try { var d = Y.state && Y.state.data; return d ? String(Y.careerKey(d, 'sh3') || '') : ''; } catch (e) { return ''; } }
  function x3Tg() { var X = x3(); if (!X) return {}; var k = x3Ck() || '_'; return X.tg[k] = X.tg[k] || {}; }
  function x3Log(k, pr, nm) { var X = x3(); X.log.unshift({ k: k, pr: pr, at: Date.now(), nm: nm }); if (X.log.length > 40) X.log.length = 40; }
  function x3Spend(k, raw, nm) { try { shMerge(); } catch (e) { } var s = shop(); if (!s || !(raw > 0) || shWallet() < raw) return false; s.spent += raw; x3Log(k, raw, nm); s.rev = Date.now(); return true; }
  function x3Mk(mk) { if (mk) return String(mk); if (host.C && host.C.id) return String(host.C.id); return ''; }
  function fcHas(kind, mk) { try { if (!fcEnsure()) return kind === 'evt' ? '' : false; var X = x3(), q = X.q[kind], dn = X.done[kind], k = x3Mk(mk);
      if (dn && k && dn.mk === k) return kind === 'evt' ? dn.v || '' : true; if (q) return kind === 'evt' ? q.v || '' : true; return kind === 'evt' ? '' : false; } catch (e) { return kind === 'evt' ? '' : false; } }
  function fcUse(kind, mk) { try { if (!fcEnsure() || noPay()) return kind === 'evt' ? '' : false; try { shMerge(); } catch (e) { } var X = x3(), q = X.q[kind], dn = X.done[kind], k = x3Mk(mk);
      if (dn && k && dn.mk === k) return kind === 'evt' ? dn.v || '' : true; if (!q || !k) return kind === 'evt' ? '' : false;
      X.done[kind] = { mk: k, at: Date.now(), v: q.v || '' }; delete X.q[kind]; x3Log('use.' + kind, 0, USE[kind] ? USE[kind][2] + ' 사용' : kind); shop().rev = Date.now(); fcSave(true); x3Mirror(); return kind === 'evt' ? q.v || '' : true; } catch (e) { return kind === 'evt' ? '' : false; } }
  window.YG = window.YG || {};
  YG.fcHas = fcHas;
  YG.fcUse = fcUse;
  function x3Mirror() { if (IS_OV) return; try { var X = x3(); if (!X) return; var T = x3Tg(), yy = seaYY(), o = {};
      if (shOwn('big', 'stand') && T.stand) o.stand = T.stand; if (shOwn('big', 'poster')) o.poster = 1; if (shOwn('big', 'statue') && T.statue) o.statue = T.statue; if (shOwn('big', 'museum')) o.museum = 1;
      if (T.rem && T.rem.length) o.rem = T.rem.slice(0, 60); if (T.gold && T.gold.length) o.gold = T.gold.slice(0, 60); if (T.frame && T.frame.length) o.frame = T.frame.slice(0, 12);
      var pl = []; for (var y = 20; y <= 60; y++) if (seaOwnN(y) === SEA_ED.length) pl.push(seaLab(y)); if (pl.length) o.pl = pl;
      if (X.q.paper) o.paperQ = 1; if (X.done.paper) o.paperMk = X.done.paper.mk;
      var v = JSON.stringify(o); if ((localStorage.getItem('yagobi.sh3') || '{}') !== v) { if (v === '{}') localStorage.removeItem('yagobi.sh3'); else localStorage.setItem('yagobi.sh3', v); } } catch (e) { } }
  function ovpCss() { if (document.getElementById('ovpCss')) return; var l = document.createElement('link'); l.id = 'ovpCss'; l.rel = 'stylesheet'; l.href = '/v6-ovparts.css?b=' + encodeURIComponent(window.BUILD_TAG || ''); document.head.appendChild(l); }
  var SH_HIDE_IT = {};
  (function (o) { Object.keys(o).forEach(function (c) { o[c].split(' ').forEach(function (id) { SH_HIDE_IT[c + '.' + id] = 1; }); }); })({ chat: 'glass club aurora holo diamond mint sunset ice royal cotton night storm lava', bg: 'night rain dusk fog', flow: 'candy royal', q15: 'card glass',
    rt: 'pastel mint neon pulse', sbst: 'slim flat bcast holo', alert: 'pop', mascot: 'bear fox penguin frog hamster owl octopus dino robot alien tbird',
    cap: 'mint pink lav sky wood marble team2 retro sapph emer carbon glass paper dark chat var ice', dbg: 'grass night chalk rain tunnel' });
  Object.keys(RET2_IT).forEach(function (k) { SH_HIDE_IT[k] = 1; });
  SETS.forEach(function (st) { Object.keys(st[2]).forEach(function (c) { if (SH_HIDE[c] || SH_HIDE_IT[c + '.' + st[2][c]]) delete st[2][c]; }); });
  function shOwnAny(c) { var s = shop(); return !!(s && s.own && Object.keys(s.own).some(function (k) { return k.indexOf(c + '.') === 0 && s.own[k] && k !== c + '.base'; })); }
  function shHid(c) { return c === 'title' || c === 'big' || !!SH_HIDE[c] && !shOwnAny(c); }
  function shHidIt(c, id) { return !!SH_HIDE_IT[c + '.' + id] && !shOwn(c, id); }
  var SH_GRP = [['all', '✨ 전체'], ['match', '⚽ 경기 화면', ['sbst', 'engr', 'goal', 'horn', 'rt', 'crown', 'flow', 'q15', 'tl', 'bmi', 'bg', 'sb', 'pitch', 'mom']], ['ov', '📺 중계 · 팬 채팅', ['ovset', 'ovchat', 'ovnick', 'ovtop', 'ovgoal', 'ovpred', 'ovbadge', 'emote', 'chat', 'flag', 'mascot', 'entry', 'nick', 'alert', 'boost', 'title']],
    ['coach', '🗣️ 비서', ['cap', 'frame', 'voice', 'gpack', 'speech']], ['dash', '🏟️ 홈 · 기록', ['dth', 'ltb', 'paper', 'troom', 'nplate']], ['col', '🎴 클럽하우스', ['album', 'ccase', 'cback', 'cpack', 'jar', 'dbg', 'cframe']], ['gear', '🎥 방송 장비', ['gear']], ['mine', '👕 내 옷장']];
  function shGroups() { var used = {}; SH_GRP.forEach(function (x) { (x[2] || []).forEach(function (c) { used[c] = 1; }); });
    var G = SH_GRP.map(function (x) { return x[2] ? [x[0], x[1], x[2].filter(function (c) { return shCat(c) && !shHid(c); })] : x; }).filter(function (x) { return !x[2] || x[2].length; });
    var rest = SHOP.map(function (g) { return g.cat; }).filter(function (c) { return !used[c] && !shHid(c); }); if (rest.length) G.splice(G.length - 1, 0, ['etc', '🧩 더 보기', rest]); return G; }
  (function () {
    if (!shCat('dth')) { var g = { cat: 'dth', name: '🏟️ 대시보드 테마', note: '첫 화면 순위판 · 트로피 · TOP3 카드가 컨셉에 맞게 모양이 바뀌어요', items: [['base', '기본', 0], ['derby', '더비 데이', 30000, '🧣'], ['stadium', '스타디움 나이트', 85000, '🏟️'], ['galaxy', '은하 원정', 220000, '🌌']] };
      g.items.forEach(function (it) { it[2] = it[2] * 100; }); SHOP.push(g); }
    if (IS_OV || document.getElementById('ysk-dth')) return; var c = "body.ysw-dth .card.today{position:relative;isolation:isolate} body.ysw-dth .card.today .td-goal{position:relative;overflow:hidden} body.ysw-dth .card.today .td-goal>*{position:relative;z-index:1} body.ysk-dth-stadium .card.today{background:linear-gradient(180deg,#071226 0%,#0b1a33 55%,#0d2a1a 100%)!important;border-color:rgba(147,197,253,.35)!important} body.ysk-dth-stadium .card.today .td-goal::before{content:\"\";position:absolute;inset:0;z-index:0;pointer-events:none; background:radial-gradient(ellipse 30% 60% at 12% -10%,rgba(255,255,240,.28),transparent 70%),radial-gradient(ellipse 30% 60% at 88% -10%,rgba(255,255,240,.22),transparent 70%), linear-gradient(180deg,transparent 72%,rgba(34,120,60,.35) 72%,rgba(20,80,40,.5)),repeating-linear-gradient(90deg,rgba(255,255,255,.04) 0 2px,transparent 2px 9px) 0 70%/100% 22% no-repeat} body.ysk-dth-stadium .card.today .tg-bar{height:46px!important;gap:5px!important;align-items:flex-end;margin:8px 0 6px!important;border-bottom:2px solid rgba(147,197,253,.25)} body.ysk-dth-stadium .card.today .tg-bar i{flex:1;height:100%;background:none!important;border-radius:0;overflow:visible} body.ysk-dth-stadium .card.today .tg-bar i::before{content:\"\";position:absolute;left:50%;bottom:0;width:2px;height:62%;margin-left:-1px;background:linear-gradient(180deg,#64748b,#334155)} body.ysk-dth-stadium .card.today .tg-bar i::after{content:\"\";position:absolute;left:50%;top:4px;width:10px;height:7px;margin-left:-5px;border-radius:2px;background:#1e293b;border:1px solid #475569;transition:.3s} body.ysk-dth-stadium .card.today .tg-bar i.z-champion::after{background:#fde68a;box-shadow:0 0 8px #fbbf24,0 0 16px rgba(251,191,36,.6);border-color:#fde68a} body.ysk-dth-stadium .card.today .tg-bar i.z-europe::after,body.ysk-dth-stadium .card.today .tg-bar i.z-up::after{background:#bfdbfe;box-shadow:0 0 7px #60a5fa;border-color:#bfdbfe} body.ysk-dth-stadium .card.today .tg-bar i.z-europe2::after,body.ysk-dth-stadium .card.today .tg-bar i.z-europe3::after,body.ysk-dth-stadium .card.today .tg-bar i.z-playoff::after{background:#bbf7d0;box-shadow:0 0 7px #22c55e;border-color:#bbf7d0} body.ysk-dth-stadium .card.today .tg-bar i.z-down::after{background:#fecaca;box-shadow:0 0 7px #ef4444;border-color:#fecaca} body.ysk-dth-stadium .card.today .tg-bar i.me{transform:none!important;outline:0!important;z-index:2} body.ysk-dth-stadium .card.today .tg-bar i.me::after{width:16px;height:10px;margin-left:-8px;top:0;background:#fff;box-shadow:0 0 10px #fff,0 0 24px #fde68a,0 0 40px rgba(253,230,138,.8);border-color:#fff} body.ysk-dth-stadium .card.today .tg-bar i.me::before{width:3px;height:70%;background:linear-gradient(180deg,#e2e8f0,#64748b)} body.ysk-dth-stadium .card.today .tg-bar i.me{background:linear-gradient(180deg,transparent 10px,rgba(255,250,220,.0) 10px)!important} body.ysk-dth-stadium .card.today .tg-bar i.me>*{display:none} body.ysk-dth-stadium .card.today .tg-bar::after{content:\"\";position:absolute} body.ysk-dth-stadium .card.today .tg-main{position:relative} body.ysk-dth-stadium .card.today .tg-bar i.me{filter:drop-shadow(0 0 0 transparent)} body.ysk-dth-stadium .card.today .tg-bar i.me{--beam:1} body.ysk-dth-stadium .card.today .tg-bar i.me span{display:none} body.ysk-dth-stadium .card.today .tg-bar i.me{background:conic-gradient(from 160deg at 50% 8px,transparent 0deg,rgba(255,250,220,.55) 14deg,rgba(255,250,220,.55) 26deg,transparent 40deg) 50% 0/600% 100% no-repeat!important;animation:stBeam 2.6s ease-in-out infinite alternate} @keyframes stBeam{from{opacity:.75}to{opacity:1}} @keyframes dsBlink{50%{opacity:.35}} body.ysk-dth-stadium .card.today .tg-pic{position:relative;border-radius:50%;background:radial-gradient(circle at 50% 90%,rgba(253,230,138,.35),transparent 60%)} body.ysk-dth-stadium .card.today .tg-pic::after{content:\"\";position:absolute;inset:0;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.85) 50%,transparent 65%);background-size:300% 100%;mix-blend-mode:overlay;animation:stGlint 3s ease-in-out infinite;-webkit-mask:radial-gradient(circle,#000 55%,transparent 70%)} @keyframes stGlint{0%,60%{background-position:120% 0}100%{background-position:-120% 0}} body.ysk-dth-stadium .card.today .tg-form b{border-radius:3px!important;font-family:ui-monospace,Menlo,monospace!important;background:#0a0f0a!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)} body.ysk-dth-stadium .card.today .tg-form b.W{color:#4ade80!important;text-shadow:0 0 6px #22c55e} body.ysk-dth-stadium .card.today .tg-form b.L{color:#f87171!important;text-shadow:0 0 6px #ef4444} body.ysk-dth-stadium .card.today .tg-form b.D{color:#fde68a!important;text-shadow:0 0 6px #eab308} body.ysk-dth-stadium .card.today .tg-top>b{color:#fff;text-shadow:0 0 14px rgba(255,255,255,.55)} body.ysk-dth-stadium .card.today .t3-lead{background:linear-gradient(180deg,#0d1b33,#08111f)!important;border:1px solid rgba(147,197,253,.4)!important;box-shadow:inset 0 0 18px rgba(59,130,246,.25)} body.ysk-dth-stadium .card.today .t3-big{font-family:ui-monospace,Menlo,monospace;color:#fde68a!important;text-shadow:0 0 10px #f59e0b} body.ysk-dth-galaxy .card.today{background:radial-gradient(ellipse at 20% 120%,rgba(124,58,237,.35),transparent 55%),radial-gradient(ellipse at 90% -20%,rgba(37,99,235,.3),transparent 50%),#05040d!important;border-color:rgba(167,139,250,.45)!important} body.ysk-dth-galaxy .card.today::before{content:\"\";position:absolute;inset:0;z-index:0;pointer-events:none;opacity:.22;background:radial-gradient(circle,#fff 0 1px,transparent 1.5px) 0 0/31px 31px,radial-gradient(circle,#c4b5fd 0 1px,transparent 1.6px) 13px 17px/47px 47px,radial-gradient(circle,#fde68a 0 .8px,transparent 1.4px) 7px 3px/67px 59px} body.ysk-dth-galaxy .card.today>*{position:relative;z-index:1} @keyframes gxDrift{to{background-position:310px 0,-470px 0,230px 0}} body.ysk-dth-galaxy .card.today .tg-bar{height:40px!important;gap:0!important;align-items:center;margin:6px 0 4px!important;background:linear-gradient(90deg,rgba(196,181,253,.0),rgba(196,181,253,.35) 8%,rgba(196,181,253,.35) 92%,transparent) 0 50%/100% 1px no-repeat} body.ysk-dth-galaxy .card.today .tg-bar i{flex:1;height:100%;background:none!important;overflow:visible} body.ysk-dth-galaxy .card.today .tg-bar i::after{content:\"\";position:absolute;left:50%;top:50%;width:5px;height:5px;margin:-2.5px;border-radius:50%;background:#94a3b8;box-shadow:0 0 4px rgba(255,255,255,.5);transform:translateY(var(--gy,0))} body.ysk-dth-galaxy .card.today .tg-bar i:nth-child(4n+1){--gy:-9px}body.ysk-dth-galaxy .card.today .tg-bar i:nth-child(4n+2){--gy:-3px}body.ysk-dth-galaxy .card.today .tg-bar i:nth-child(4n+3){--gy:8px}body.ysk-dth-galaxy .card.today .tg-bar i:nth-child(4n){--gy:3px} body.ysk-dth-galaxy .card.today .tg-bar i.z-champion::after{width:11px;height:11px;margin:-5.5px;background:#fde68a;box-shadow:0 0 10px #fbbf24,0 0 22px rgba(251,191,36,.7);clip-path:polygon(50% 0,61% 38%,100% 50%,61% 62%,50% 100%,39% 62%,0 50%,39% 38%)} body.ysk-dth-galaxy .card.today .tg-bar i.z-europe::after,body.ysk-dth-galaxy .card.today .tg-bar i.z-up::after{background:#93c5fd;box-shadow:0 0 8px #3b82f6} body.ysk-dth-galaxy .card.today .tg-bar i.z-europe2::after,body.ysk-dth-galaxy .card.today .tg-bar i.z-europe3::after{background:#99f6e4;box-shadow:0 0 8px #14b8a6} body.ysk-dth-galaxy .card.today .tg-bar i.z-down::after{background:#fda4af;box-shadow:0 0 10px #e11d48} @keyframes gxPulse{50%{transform:translateY(var(--gy,0)) scale(1.6);opacity:.6}} body.ysk-dth-galaxy .card.today .tg-bar i.me{transform:none!important;outline:0!important;z-index:3} body.ysk-dth-galaxy .card.today .tg-bar i.me::after{width:15px;height:15px;margin:-7.5px;background:radial-gradient(circle at 35% 35%,#fff,#a78bfa 45%,#4c1d95);box-shadow:0 0 12px #a78bfa,0 0 26px rgba(167,139,250,.8)} body.ysk-dth-galaxy .card.today .tg-bar i.me::before{content:\"\";position:absolute;left:50%;top:50%;width:30px;height:11px;margin:-5.5px -15px;border-radius:50%;border:1.5px solid rgba(253,230,138,.85);transform:translateY(var(--gy,0)) rotate(-18deg);box-shadow:0 0 8px rgba(253,230,138,.6)} @keyframes gxRing{from{transform:translateY(var(--gy,0)) rotate(-18deg) rotateX(0)}to{transform:translateY(var(--gy,0)) rotate(342deg)}} body.ysk-dth-galaxy .card.today .tg-pic{position:relative} body.ysk-dth-galaxy .card.today .tg-pic img{filter:grayscale(1) brightness(1.8) drop-shadow(0 0 6px #a78bfa) drop-shadow(0 0 14px #7c3aed)!important} body.ysk-dth-galaxy .card.today .tg-pic::before{content:\"✦\";position:absolute;left:50%;top:50%;margin:-7px;font-size:14px;color:#fde68a;text-shadow:0 0 8px #fbbf24;transform:translate(26px,-22px);animation:gxTw 8s ease-in-out infinite} body.ysk-dth-galaxy .card.today .tg-pic::after{content:\"✧\";position:absolute;left:50%;top:50%;margin:-6px;font-size:11px;color:#c4b5fd;text-shadow:0 0 8px #a78bfa;transform:translate(-28px,18px);opacity:.7} @keyframes gxTw{50%{opacity:.45}} body.ysk-dth-galaxy .card.today .tg-top>b{background:linear-gradient(180deg,#fff,#c4b5fd);-webkit-background-clip:text;background-clip:text;color:transparent!important;filter:drop-shadow(0 0 8px rgba(167,139,250,.7))} body.ysk-dth-galaxy .card.today .tg-form b{border-radius:50%!important;background:transparent!important;border:1.5px solid currentColor!important} body.ysk-dth-galaxy .card.today .tg-form b.W{color:#86efac!important}body.ysk-dth-galaxy .card.today .tg-form b.L{color:#fda4af!important} body.ysk-dth-galaxy .card.today .t3-lead{background:radial-gradient(ellipse at 0 50%,rgba(124,58,237,.35),transparent 70%),#0b0820!important;border:1px solid rgba(167,139,250,.45)!important} body.ysk-dth-galaxy .card.today .t3-lead .face{box-shadow:0 0 0 2px #a78bfa,0 0 14px #7c3aed;border-radius:50%} body.ysk-dth-derby .card.today{background:repeating-linear-gradient(135deg,rgba(220,38,38,.07) 0 26px,transparent 26px 52px),linear-gradient(180deg,#1a0709,#120608)!important;border-color:rgba(248,113,113,.5)!important} body.ysk-dth-derby .card.today .tg-bar{height:24px!important;gap:0!important;margin:10px 18px 8px!important;border-radius:3px;position:relative;filter:drop-shadow(0 4px 6px rgba(0,0,0,.5))} body.ysk-dth-derby .card.today .tg-bar::before,body.ysk-dth-derby .card.today .tg-bar::after{content:\"\";position:absolute;top:0;bottom:0;width:16px;background:repeating-linear-gradient(180deg,#f8fafc 0 2px,transparent 2px 4px);-webkit-mask:linear-gradient(90deg,#000,transparent)} body.ysk-dth-derby .card.today .tg-bar::before{left:-16px;transform:scaleX(-1)}body.ysk-dth-derby .card.today .tg-bar::after{right:-16px} body.ysk-dth-derby .card.today .tg-bar i{border-radius:0!important;background:repeating-linear-gradient(90deg,rgba(0,0,0,.18) 0 2px,transparent 2px 4px),linear-gradient(180deg,#7f1d1d,#b91c1c 30%,#fff 30% 42%,#b91c1c 42% 58%,#fff 58% 70%,#b91c1c 70%,#7f1d1d)!important} body.ysk-dth-derby .card.today .tg-bar i:nth-child(odd){background:repeating-linear-gradient(90deg,rgba(0,0,0,.18) 0 2px,transparent 2px 4px),linear-gradient(180deg,#111827,#1f2937 30%,#fff 30% 42%,#1f2937 42% 58%,#fff 58% 70%,#1f2937 70%,#111827)!important} body.ysk-dth-derby .card.today .tg-bar i.z-down{filter:saturate(.4) brightness(.7)} body.ysk-dth-derby .card.today .tg-bar i.z-champion{box-shadow:inset 0 0 0 2px #fbbf24} body.ysk-dth-derby .card.today .tg-bar i.me{transform:none!important;outline:0!important;z-index:3;overflow:visible} body.ysk-dth-derby .card.today .tg-bar i.me::after{content:\"★\";position:absolute;left:50%;top:-16px;width:22px;height:22px;margin-left:-11px;border-radius:50%;display:grid;place-items:center;font-size:12px;color:#7f1d1d;background:radial-gradient(circle at 35% 30%,#fff7d6,#fbbf24 55%,#b45309);box-shadow:0 2px 6px rgba(0,0,0,.6),0 0 0 2px #7f1d1d} @keyframes dbBounce{from{transform:translateY(0)}to{transform:translateY(-6px)}} body.ysk-dth-derby .card.today .tg-pic{position:relative} body.ysk-dth-derby .card.today .tg-pic::after{content:\"\";position:absolute;left:4px;right:4px;top:52%;height:9px;border-radius:2px;background:repeating-linear-gradient(90deg,#b91c1c 0 6px,#fff 6px 9px);transform:rotate(-8deg);box-shadow:0 2px 4px rgba(0,0,0,.5)} body.ysk-dth-derby .card.today .td-goal::before{content:\"\";position:absolute;inset:0;z-index:0;pointer-events:none;background:radial-gradient(circle,#ef4444 0 2px,transparent 2.5px) 0 0/37px 41px,radial-gradient(circle,#fff 0 1.6px,transparent 2px) 11px 7px/29px 33px,radial-gradient(circle,#fbbf24 0 1.6px,transparent 2px) 21px 15px/43px 31px;opacity:0;animation:dbConf 2.6s ease-out 1} @keyframes dbConf{0%{opacity:.55;background-position:0 -60px,11px -40px,21px -80px}70%{opacity:.4}100%{opacity:0;background-position:0 260px,11px 280px,21px 220px}} body.ysk-dth-derby .card.today .tg-top>b{color:#fff;text-shadow:3px 3px 0 #b91c1c} body.ysk-dth-derby .card.today .tg-form b{border-radius:2px!important;transform:skewX(-10deg)} body.ysk-dth-derby .card.today .t3-lead{position:relative;background:linear-gradient(90deg,#fff7ed,#fde68a)!important;color:#3b0a0a!important;border:0!important;border-radius:8px!important;-webkit-mask:radial-gradient(circle 7px at 0 50%,transparent 6.5px,#000 7px) left/51% 100% no-repeat,radial-gradient(circle 7px at 100% 50%,transparent 6.5px,#000 7px) right/51% 100% no-repeat} body.ysk-dth-derby .card.today .t3-lead::after{content:\"\";position:absolute;top:6px;bottom:6px;right:62px;border-left:2px dashed rgba(127,29,29,.45)} body.ysk-dth-derby .card.today .t3-lead .t3-nm,body.ysk-dth-derby .card.today .t3-lead .t3-sb,body.ysk-dth-derby .card.today .t3-lead .t3-big{color:#7f1d1d!important} body.ysk-dth-derby .card.today .t3-lead .t3-big{font-family:ui-monospace,Menlo,monospace;font-weight:900;min-width:50px;margin-right:6px;text-align:center}";
    var smp = c.replace(/body\.ysk-dth-(\w+) \.card\.today/g, '.sh-dth.dth-$1').replace(/body\.ysw-dth \.card\.today/g, '.sh-dth');
    var st = document.createElement('style'); st.id = 'ysk-dth'; st.textContent = c + smp + '.sh-dth{display:block!important;position:relative;isolation:isolate;width:330px;height:118px;padding:10px 14px;border-radius:12px;background:var(--uin9, #121a26);overflow:hidden;text-align:left;border:1px solid rgba(255,255,255,.08)}.sh-dth .td-goal{display:block;height:100%;padding:0!important;border:0!important}.sh-dth .tg-body{display:flex;gap:12px;align-items:center}.sh-dth .tg-main{flex:1;min-width:0}.sh-dth .tg-top{display:flex;align-items:baseline;gap:8px}.sh-dth .tg-top>b{font-size:26px;font-weight:900;color:#fff}.sh-dth .tg-top>b i{font-style:normal;font-size:13px}.sh-dth .tg-top>span{font-size:12px;font-weight:800;color:var(--uin35, #cbd5e1)}.sh-dth .tg-pic i{display:block!important}.sh-dth .tg-form{margin-left:auto;display:flex;gap:2px}.sh-dth .tg-form b{font-size:9px;padding:1px 3px;border-radius:3px;color:#fff}.sh-dth .tg-form b.W{background:var(--uic5_13_2, #16a34a)}.sh-dth .tg-form b.L{background:var(--uic1_12_2, #dc2626)}'
      + '.sh-dthp{display:block!important;width:100%;aspect-ratio:440/157;border-radius:8px;background-size:cover;background-position:left top;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}#ysk-shop .sd-big>.sd-fake:has(.sh-dthp){width:330px;transform:none}#ysk-shop .sd-big>.sd-fake .sh-dthp{width:330px;height:118px;border-radius:10px}';
    document.head.appendChild(st);
    // 🎉 2026-12-03 (jacob "은하/더비 어지러워"): at rest the themes stay still; the big moment plays only when the rank changes
    var ev = document.createElement('style'); ev.id = 'ysk-dthev'; ev.textContent = 'body.ysk-dth-derby .card.today.dth-ev .td-goal::before{animation:dbConfE 2.6s ease-out 1}@keyframes dbConfE{0%{opacity:.6;background-position:0 -60px,11px -40px,21px -80px}70%{opacity:.45}100%{opacity:0;background-position:0 260px,11px 280px,21px 220px}}'
      + 'body.ysk-dth-derby .card.today.dth-ev .tg-bar i.me::after{animation:dbHop .5s cubic-bezier(.3,1.6,.5,1) 3 alternate}@keyframes dbHop{to{transform:translateY(-7px)}}'
      + 'body.ysk-dth-galaxy .card.today.dth-ev .tg-bar i.me::before{animation:gxSpinE 1.6s cubic-bezier(.2,.8,.3,1) 1}@keyframes gxSpinE{from{transform:translateY(var(--gy,0)) rotate(-378deg) scale(1.6)}to{transform:translateY(var(--gy,0)) rotate(-18deg)}}'
      + 'body.ysk-dth-galaxy .card.today.dth-ev::after{content:"";position:absolute;z-index:2;pointer-events:none;left:-10%;top:18%;width:160px;height:2px;border-radius:2px;background:linear-gradient(90deg,transparent,#fff);box-shadow:0 0 10px #c4b5fd;animation:gxShoot 1.4s ease-out 1 both}@keyframes gxShoot{from{transform:translateX(0) rotate(8deg);opacity:1}to{transform:translateX(560px) rotate(8deg);opacity:0}}'
      + 'body.ysk-dth-stadium .card.today.dth-ev .tg-bar i.me,body.ysk-dth-stadium .card.today.dth-ev .tg-pic{animation:stFlash 1.4s ease-out 1}@keyframes stFlash{0%{filter:brightness(2.4)}100%{filter:none}}';
    ev.textContent += 'body.ysk-dth-stadium .card.today.dth-ev .td-flow,body.ysk-dth-stadium .card.today.dth-ev .td-wxr .cur{animation:stFlash 1.4s ease-out 1}body.ysk-dth-galaxy .card.today.dth-ev .tf-svg circle:last-of-type{animation:gxSpinE 1.6s ease-out 1;transform-box:fill-box;transform-origin:center}body.ysk-dth-derby .card.today.dth-ev .tf-svg path{animation:dbHop .5s ease-out 2 alternate}';
    ev.textContent += ev.textContent.replace(/dth-ev/g, 'dth-ev2').replace(/(dbConfE|dbHop|gxSpinE|gxShoot|stFlash)/g, '$1B');   // two names so a class swap restarts it and nothing replays when it ends
    document.head.appendChild(ev);
    var rp = document.createElement('style'); rp.id = 'ysk-dthr'; rp.textContent = "body.ysk-dth-stadium .card.today .ts-c{position:relative;overflow:hidden;background:radial-gradient(ellipse 60% 70% at 8% -10%,rgba(255,250,220,.16),transparent 60%),radial-gradient(ellipse 60% 70% at 92% -10%,rgba(255,250,220,.16),transparent 60%),linear-gradient(180deg,#0b1630,#0a1222 62%,#0c3b23 62%,#0f4a2b 100%)!important;border:1px solid rgba(148,163,184,.18)!important}body.ysk-dth-stadium .card.today .ts-c::before{content:\"\";position:absolute;left:0;right:0;top:62%;bottom:0;pointer-events:none;background:repeating-linear-gradient(90deg,rgba(255,255,255,.05) 0 24px,transparent 24px 48px)}body.ysk-dth-stadium .card.today .ts-c>*{position:relative}body.ysk-dth-stadium .card.today .ts-c>b{font-family:ui-monospace,Menlo,monospace;letter-spacing:.06em;color:#fef3c7!important;text-shadow:0 0 8px rgba(251,191,36,.45)}body.ysk-dth-stadium .card.today .tsb.last svg{filter:drop-shadow(0 0 5px rgba(255,250,220,.55))}body.ysk-dth-stadium .card.today .ts-l{color:#cbd5e1!important}body.ysk-dth-stadium .card.today .td-wxr .km,body.ysk-dth-stadium .card.today .td-wxr .kg{background:radial-gradient(circle,rgba(251,191,36,.10) 0 .8px,transparent 1.2px) 0 0/4px 4px,#05070c!important;border:1px solid #1f2937!important;border-radius:6px!important;box-shadow:inset 0 0 0 2px #0b0f17}body.ysk-dth-stadium .card.today .td-wxr em,body.ysk-dth-stadium .card.today .td-wxr b{font-family:ui-monospace,Menlo,monospace!important;color:#fbbf24!important;text-shadow:0 0 6px rgba(251,191,36,.7)}body.ysk-dth-stadium .card.today .td-wxr .cur{border-color:#fbbf24!important;box-shadow:0 0 0 1px #fbbf24,0 0 14px rgba(251,191,36,.35)}body.ysk-dth-stadium .card.today .td-flow{background:radial-gradient(circle,rgba(251,191,36,.08) 0 .8px,transparent 1.2px) 0 0/4px 4px,#05070c!important;border-radius:10px;box-shadow:inset 0 0 0 1px #1f2937,inset 0 0 0 4px #0b0f17}body.ysk-dth-stadium .card.today .tf-svg path{stroke:#fbbf24!important;filter:drop-shadow(0 0 3px rgba(251,191,36,.8))}body.ysk-dth-stadium .card.today .tf-svg circle{stroke:#05070c;stroke-width:1}body.ysk-dth-stadium .card.today .tf-svg rect{fill:rgba(34,197,94,.10)!important}body.ysk-dth-stadium .card.today .tf-ax,body.ysk-dth-stadium .card.today .tf-k b{font-family:ui-monospace,Menlo,monospace;fill:#fbbf24!important;color:#fbbf24!important}body.ysk-dth-galaxy .card.today .ts-c{position:relative;overflow:hidden;background:radial-gradient(ellipse 140% 60% at 50% 150%,rgba(167,139,250,.55) 0 40%,rgba(76,29,149,.35) 48%,transparent 62%),radial-gradient(circle,rgba(255,255,255,.5) 0 .7px,transparent 1.2px) 0 0/37px 29px,#070616!important;border:1px solid rgba(167,139,250,.22)!important;border-radius:14px!important}body.ysk-dth-galaxy .card.today .ts-c>b{color:#ede9fe!important}body.ysk-dth-galaxy .card.today .tsb svg line{stroke:#c4b5fd!important}body.ysk-dth-galaxy .card.today .tsb.last svg{filter:drop-shadow(0 0 6px rgba(196,181,253,.8))}body.ysk-dth-galaxy .card.today .td-wxr .km,body.ysk-dth-galaxy .card.today .td-wxr .kg{background:transparent!important;border:0!important}body.ysk-dth-galaxy .card.today .td-wxr i{position:relative;display:grid!important;place-items:center;width:34px;height:34px;margin:0 auto 2px;border-radius:50%;background:radial-gradient(circle at 32% 30%,#c4b5fd,#4c1d95 70%,#1e1036);box-shadow:inset -4px -4px 8px rgba(0,0,0,.5),0 0 10px rgba(167,139,250,.35)}body.ysk-dth-galaxy .card.today .td-wxr .kg i{background:radial-gradient(circle at 32% 30%,#fde68a,#d97706 70%,#451a03);box-shadow:inset -4px -4px 8px rgba(0,0,0,.5),0 0 12px rgba(251,191,36,.45)}body.ysk-dth-galaxy .card.today .td-wxr i::after{content:\"\";position:absolute;left:-7px;right:-7px;top:50%;height:8px;margin-top:-4px;border-radius:50%;border:1.5px solid rgba(237,233,254,.55);transform:rotate(-16deg);pointer-events:none}body.ysk-dth-galaxy .card.today .td-wxr .cur i{outline:2px solid #fde68a;outline-offset:3px}body.ysk-dth-galaxy .card.today .td-flow{background:radial-gradient(circle,rgba(255,255,255,.35) 0 .6px,transparent 1px) 0 0/23px 19px,#070616!important;border-radius:12px}body.ysk-dth-galaxy .card.today .tf-svg path{stroke:rgba(237,233,254,.7)!important;stroke-width:1.2!important;stroke-dasharray:3 3}body.ysk-dth-galaxy .card.today .tf-svg circle{r:3.2px;fill:#fff!important;filter:drop-shadow(0 0 3px #c4b5fd)}body.ysk-dth-galaxy .card.today .tf-svg rect{fill:rgba(167,139,250,.10)!important}body.ysk-dth-derby .card.today .ts-c{position:relative;overflow:hidden;background:repeating-linear-gradient(180deg,transparent 0 13px,rgba(0,0,0,.25) 13px 15px),linear-gradient(180deg,#3b0a0a,#1c0606)!important;border:1px solid rgba(239,68,68,.25)!important}body.ysk-dth-derby .card.today .ts-c>b{display:inline-block!important;width:auto!important;align-self:flex-start;padding:1px 10px;border-radius:2px;color:#fff!important;background:repeating-linear-gradient(90deg,#b91c1c 0 14px,#991b1b 14px 28px);box-shadow:0 2px 0 #fff,0 -2px 0 #fff,0 3px 6px rgba(0,0,0,.5);transform:rotate(-1.2deg)}body.ysk-dth-derby .card.today .ts-l{color:#fecaca!important}body.ysk-dth-derby .card.today .td-wxr .km,body.ysk-dth-derby .card.today .td-wxr .kg{background:linear-gradient(180deg,#fff7ed,#fde68a)!important;border:0!important;border-radius:6px!important;-webkit-mask:radial-gradient(circle 5px at 50% 0,transparent 4.5px,#000 5px) top/100% 51% no-repeat,radial-gradient(circle 5px at 50% 100%,transparent 4.5px,#000 5px) bottom/100% 51% no-repeat}body.ysk-dth-derby .card.today .td-wxr em,body.ysk-dth-derby .card.today .td-wxr b{color:#7f1d1d!important;font-family:ui-monospace,Menlo,monospace!important}body.ysk-dth-derby .card.today .td-wxr .cur{box-shadow:inset 0 0 0 2px #b91c1c!important}body.ysk-dth-derby .card.today .td-flow{background:radial-gradient(ellipse at 30% 20%,rgba(255,255,255,.06),transparent 60%),#16261c!important;border-radius:8px;box-shadow:inset 0 0 0 5px #5b3a1e,inset 0 0 0 6px #3b2513}body.ysk-dth-derby .card.today .tf-svg path{stroke:#f1f5f9!important;stroke-width:1.8!important;opacity:.85;stroke-dasharray:6 2.5}body.ysk-dth-derby .card.today .tf-svg circle{fill:none!important;stroke:#f1f5f9;stroke-width:1.4}body.ysk-dth-derby .card.today .tf-svg rect{fill:rgba(255,255,255,.05)!important}body.ysk-dth-derby .card.today .tf-ax{fill:#e2e8f0!important}"; document.head.appendChild(rp);   // 🎨 오른쪽 판도 테마 장면으로 (jacob "오른쪽에 있는 애들도?")
    var rk = null; setInterval(function () {
      if (!/ysk-dth-/.test(document.body.className)) return; var b = document.querySelector('.card.today .tg-top b'), t = b ? b.textContent : null;
      if (t && rk && t !== rk) { var c2 = b.closest('.card.today'), k2 = c2.classList.contains('dth-ev') ? 'dth-ev2' : 'dth-ev'; c2.classList.remove('dth-ev', 'dth-ev2'); c2.classList.add(k2); }
      if (t) rk = t;
    }, 2500);
  })();
  var SH_SEL = null;
  (function () {
    if (!shCat('ltb')) { var g = { cat: 'ltb', name: '📊 리그 순위표', note: '첫 화면 리그 순위표가 컨셉에 맞게 모양이 바뀌어요 · 순위가 바뀌면 우리 팀 줄에 연출', items: [['base', '기본', 0], ['paper', '조간 스포츠면', 2500, '📰'], ['tv', '중계 그래픽', 9000, '📺'], ['led', '전광판 LED', 30000, '🟨'], ['castle', '계단 성채', 85000, '🏰'], ['olymp', '올림푸스', 200000, '⚡'], ['myst', '왕조의 연대기', 320000, '📜']] };
      g.items.forEach(function (it) { it[2] = it[2] * 100; }); SHOP.push(g); SECRET.ltb = ['myst', '왕조의 연대기', '📜']; }
    if (IS_OV || document.getElementById('ysk-ltb')) return; var st = document.createElement('style'); st.id = 'ysk-ltb'; st.textContent = "body.ysk-ltb-paper .card.ltable{background:linear-gradient(180deg,#f4ecd8,#ebe1c6)!important;color:#1f1a10!important;border:0!important;box-shadow:0 10px 30px rgba(0,0,0,.45),inset 0 0 60px rgba(120,90,30,.18)!important}body.ysk-ltb-paper .card.ltable .lg-head{border-bottom:3px double #1f1a10;padding-bottom:6px}body.ysk-ltb-paper .card.ltable .lg-head b,body.ysk-ltb-paper .card.ltable .lg-head span,body.ysk-ltb-paper .card.ltable .lg-me b,body.ysk-ltb-paper .card.ltable td,body.ysk-ltb-paper .card.ltable th{color:#1f1a10!important;font-family:\"Nanum Myeongjo\",\"Noto Serif KR\",Georgia,serif}body.ysk-ltb-paper .card.ltable .lg-head b{font-size:20px;letter-spacing:.02em}body.ysk-ltb-paper .card.ltable .lg-logo{filter:grayscale(1) contrast(1.3)}body.ysk-ltb-paper .card.ltable .team img{filter:grayscale(1) contrast(1.2)}body.ysk-ltb-paper .card.ltable th{border-bottom:1.5px solid #1f1a10!important;font-weight:800}body.ysk-ltb-paper .card.ltable td{border-bottom:1px dotted rgba(31,26,16,.35)!important;background:none!important}body.ysk-ltb-paper .card.ltable td.dim{color:#6b5d3e!important}body.ysk-ltb-paper .card.ltable tr.mine td{background:linear-gradient(transparent 18%,rgba(250,204,21,.65) 18% 82%,transparent 82%)!important;color:#000!important}body.ysk-ltb-paper .card.ltable td.zone[class*=\"z-\"]{box-shadow:inset 3px 0 0 #1f1a10!important;opacity:.7}body.ysk-ltb-paper .card.ltable td.zone.z-down{box-shadow:inset 3px 0 0 #b91c1c!important;opacity:1}body.ysk-ltb-paper .card.ltable .lg-me b{color:#b91c1c!important;font-weight:900}body.ysk-ltb-paper .card.ltable p,body.ysk-ltb-paper .card.ltable .lg-leg,body.ysk-ltb-paper .card.ltable small{color:#4a3f28!important}body.ysk-ltb-tv .card.ltable{background:linear-gradient(180deg,#0b1430,#0a0f1f)!important;border:0!important;border-radius:4px!important;overflow:hidden}body.ysk-ltb-tv .card.ltable .lg-head{margin:-14px -14px 8px;padding:12px 18px 12px 22px;background:linear-gradient(100deg,var(--acc,#e5484d) 0 62%,#fff 62% 63%,#13204a 63%);clip-path:polygon(0 0,100% 0,100% 100%,3% 100%)}body.ysk-ltb-tv .card.ltable .lg-head b,body.ysk-ltb-tv .card.ltable .lg-head span{color:#fff!important;text-transform:uppercase;letter-spacing:.04em}body.ysk-ltb-tv .card.ltable .lg-me b{color:#fde68a!important}body.ysk-ltb-tv .card.ltable th{color:#93c5fd!important;font-size:10.5px;letter-spacing:.08em}body.ysk-ltb-tv .card.ltable tbody tr:nth-child(odd) td{background:rgba(255,255,255,.035)}body.ysk-ltb-tv .card.ltable td.pos{color:#fff;background:#13204a!important;clip-path:polygon(0 0,100% 0,80% 100%,0 100%)}body.ysk-ltb-tv .card.ltable td.pts{background:#fff!important;color:#0b1430!important;clip-path:polygon(15% 0,100% 0,100% 100%,0 100%);text-align:center}body.ysk-ltb-tv .card.ltable tr.mine td{background:linear-gradient(90deg,rgba(var(--acc-rgb,229,72,77),.85),rgba(var(--acc-rgb,229,72,77),.55))!important;color:#fff!important}body.ysk-ltb-tv .card.ltable tr.mine td.pts{background:#fde68a!important;color:#1b1406!important}body.ysk-ltb-tv .card.ltable tr.mine td:first-child{box-shadow:inset 6px 0 0 #fde68a!important}body.ysk-ltb-led .card.ltable{background:radial-gradient(circle,rgba(251,191,36,.07) 0 .8px,transparent 1.2px) 0 0/4px 4px,#04060a!important;border:2px solid #1f2937!important;box-shadow:inset 0 0 0 4px #0b0f17,0 10px 30px rgba(0,0,0,.6)!important}body.ysk-ltb-led .card.ltable td,body.ysk-ltb-led .card.ltable th,body.ysk-ltb-led .card.ltable .lg-head b,body.ysk-ltb-led .card.ltable .lg-me b{font-family:ui-monospace,\"D2Coding\",Menlo,monospace!important;color:#fbbf24!important;text-shadow:0 0 5px rgba(251,191,36,.65)}body.ysk-ltb-led .card.ltable .team .tn{color:#fde68a!important}body.ysk-ltb-led .card.ltable td.dim{color:#a16207!important;text-shadow:none}body.ysk-ltb-led .card.ltable th{color:#92400e!important;text-shadow:none}body.ysk-ltb-led .card.ltable td{border-bottom:1px solid rgba(251,191,36,.08)!important;background:none!important}body.ysk-ltb-led .card.ltable td.zone[class*=\"z-\"]{box-shadow:none!important;position:relative}body.ysk-ltb-led .card.ltable td.zone[class*=\"z-\"]::after{content:\"\";position:absolute;left:0;top:50%;width:6px;height:6px;margin-top:-3px;border-radius:50%;background:currentColor;box-shadow:0 0 6px currentColor}body.ysk-ltb-led .card.ltable tr.mine td{background:#fbbf24!important;color:#04060a!important;text-shadow:none!important}body.ysk-ltb-led .card.ltable tr.mine td *,body.ysk-ltb-led .card.ltable tr.mine .team .tn{color:#04060a!important;text-shadow:none!important}body.ysk-ltb-led .card.ltable .lg-logo,body.ysk-ltb-led .card.ltable .team img{filter:sepia(1) saturate(3) hue-rotate(-15deg) brightness(.95)}body.ysk-ltb-castle .card.ltable{background:linear-gradient(180deg,#1d1a24,#120f18)!important;border:1px solid rgba(214,180,106,.3)!important}body.ysk-ltb-castle .card.ltable .lg-head{border-bottom:0;padding-bottom:14px;background:linear-gradient(#2a2531,#2a2531) 0 100%/100% 8px no-repeat;-webkit-mask:linear-gradient(#000 0 0) top/100% calc(100% - 8px) no-repeat,repeating-linear-gradient(90deg,#000 0 18px,transparent 18px 28px) bottom/100% 8px no-repeat}body.ysk-ltb-castle .card.ltable .lg-head b{color:#f3e2b3!important;font-family:\"Nanum Myeongjo\",Georgia,serif;letter-spacing:.06em}body.ysk-ltb-castle .card.ltable tbody tr td{background:repeating-linear-gradient(90deg,transparent 0 46px,rgba(0,0,0,.35) 46px 48px),linear-gradient(180deg,#3a3442,#2a2531)!important;border-bottom:3px solid #17141c!important;color:#ece4d2}body.ysk-ltb-castle .card.ltable tbody tr td:nth-child(2){box-shadow:inset 3px 0 0 rgba(255,255,255,.06)}body.ysk-ltb-castle .card.ltable tbody tr:first-child td{background:linear-gradient(180deg,#d6b46a,#8a6a2a)!important;color:#1b1406!important}body.ysk-ltb-castle .card.ltable tbody tr:first-child td.pos::before{content:\"👑\";position:absolute;margin:-14px 0 0 -6px;font-size:12px}body.ysk-ltb-castle .card.ltable tbody tr:first-child td.pos{position:relative}body.ysk-ltb-castle .card.ltable tbody tr:has(td.z-down) td{background:linear-gradient(180deg,#3a2224,#1f1214)!important;color:#fca5a5}body.ysk-ltb-castle .card.ltable tbody tr:has(td.z-down) td:nth-child(3){background:linear-gradient(100deg,#3a2224 0 70%,#0a0607 70.5% 71.5%,#3a2224 72%)!important}body.ysk-ltb-castle .card.ltable tr.mine td{background:linear-gradient(180deg,rgba(var(--acc-rgb,229,72,77),.9),rgba(var(--acc-rgb,229,72,77),.6))!important;color:#fff!important}body.ysk-ltb-castle .card.ltable tr.mine .team .tn::after{content:\"🚩\";margin-left:4px}body.ysk-ltb-castle .card.ltable td.zone[class*=\"z-\"]{box-shadow:inset 4px 0 0 currentColor!important}body.ysk-ltb-olymp .card.ltable{position:relative;overflow:hidden;background:linear-gradient(180deg,#dbeafe 0,#93c5fd 9%,#1e293b 30%,#111827 70%,#3b0d06 92%,#7c1d06)!important;border:1px solid rgba(253,230,138,.45)!important}body.ysk-ltb-olymp .card.ltable::before{content:\"\";position:absolute;left:0;right:0;top:0;height:120px;pointer-events:none;background:radial-gradient(ellipse 30% 40% at 15% 100%,#fff,transparent 70%),radial-gradient(ellipse 35% 45% at 50% 110%,#f8fafc,transparent 70%),radial-gradient(ellipse 30% 40% at 85% 100%,#fff,transparent 70%);opacity:.55}body.ysk-ltb-olymp .card.ltable::after{content:\"\";position:absolute;left:0;right:0;bottom:0;height:90px;pointer-events:none;background:radial-gradient(ellipse 20% 50% at 20% 120%,#f97316,transparent 70%),radial-gradient(ellipse 25% 60% at 65% 130%,#ef4444,transparent 70%);opacity:.55}body.ysk-ltb-olymp .card.ltable>*{position:relative;z-index:1}body.ysk-ltb-olymp .card.ltable .lg-head b,body.ysk-ltb-olymp .card.ltable .lg-head span{color:#0f172a!important;text-shadow:0 1px 0 rgba(255,255,255,.6)}body.ysk-ltb-olymp .card.ltable .lg-me b{color:#b45309!important}body.ysk-ltb-olymp .card.ltable th{color:#1e293b!important}body.ysk-ltb-olymp .card.ltable td{background:rgba(15,23,42,.55)!important;color:#f1f5f9!important;border-bottom:1px solid rgba(255,255,255,.06)!important}body.ysk-ltb-olymp .card.ltable tbody tr:has(td.z-champion) td{background:linear-gradient(90deg,rgba(253,230,138,.95),rgba(253,230,138,.55))!important;color:#422006!important}body.ysk-ltb-olymp .card.ltable tbody tr:has(td.z-champion) td:nth-child(3)::after{content:\" ⚡\";color:#b45309}body.ysk-ltb-olymp .card.ltable tbody tr:has(td.z-down) td{background:rgba(69,10,10,.72)!important;color:#fecaca!important}body.ysk-ltb-olymp .card.ltable tr.mine td{background:rgba(var(--acc-rgb,229,72,77),.8)!important;color:#fff!important;box-shadow:0 0 0 1px rgba(253,230,138,.7)}body.ysk-ltb-olymp .card.ltable.ltb-ev::before{animation:ltbBolt .9s ease-out 1}@keyframes ltbBolt{0%,20%,40%{opacity:1;filter:brightness(3)}10%,30%{opacity:.2}100%{opacity:.55;filter:none}}body.ysk-ltb-myst .card.ltable{background:radial-gradient(ellipse at 30% 20%,rgba(255,255,255,.12),transparent 50%),repeating-linear-gradient(115deg,rgba(255,255,255,.03) 0 3px,transparent 3px 19px),linear-gradient(160deg,#eeecea,#d6d3d1 50%,#b5aea8)!important;border:3px solid #b8860b!important;box-shadow:inset 0 0 0 2px #fde68a,0 14px 40px rgba(0,0,0,.6)!important}body.ysk-ltb-myst .card.ltable td,body.ysk-ltb-myst .card.ltable th,body.ysk-ltb-myst .card.ltable .lg-head b,body.ysk-ltb-myst .card.ltable .lg-head span{color:#292524!important;font-family:\"Nanum Myeongjo\",Georgia,serif!important;text-shadow:0 1px 0 rgba(255,255,255,.55),0 -1px 0 rgba(0,0,0,.25)}body.ysk-ltb-myst .card.ltable td{background:none!important;border-bottom:1px solid rgba(41,37,36,.18)!important}body.ysk-ltb-myst .card.ltable td.pos{color:#7c5a10!important}body.ysk-ltb-myst .card.ltable tr.mine td{background:linear-gradient(90deg,#292524,#44403c,#292524)!important;color:#fde68a!important;text-shadow:none!important}body.ysk-ltb-myst .card.ltable tr.mine .tn{background:linear-gradient(90deg,#fde68a,#fff7d6,#f5c542);-webkit-background-clip:text;background-clip:text;color:transparent!important;text-shadow:none!important;font-weight:900}body.ysk-ltb-myst .card.ltable .lg-me b{color:#7c5a10!important}body.ysk-ltb-myst .card.ltable.ltb-ev tr.mine td{animation:ltbGild 1.4s ease-out 1}@keyframes ltbGild{0%{filter:brightness(1.8)}100%{filter:none}}body.ysw-ltb .card.ltable.ltb-ev tr.mine td{animation:ltbLift .9s cubic-bezier(.2,1.4,.4,1) 1}@keyframes ltbLift{0%{transform:translateY(6px);filter:brightness(1.6)}100%{transform:none;filter:none}}body.ysw-ltb .card.ltable td:nth-child(3){white-space:nowrap}"; document.head.appendChild(st);
    var rk = null; setInterval(function () { if (!/ysk-ltb-/.test(document.body.className)) return; var t = document.querySelector('.card.ltable tr.mine td.pos'), v = t ? t.textContent : null;
      if (v && rk && v !== rk) { var c = t.closest('.card.ltable'); c.classList.remove('ltb-ev'); void c.offsetWidth; c.classList.add('ltb-ev'); setTimeout(function () { c.classList.remove('ltb-ev'); }, 1600); } if (v) rk = v; }, 2500);
  })();
  var SH4 = {}, SH4_TXT = {}, SH4_CATS = { tl: ['⏱ 타임라인 아이콘', '경기 타임라인 · 경기 기록의 골 · 카드 · 교체 아이콘 모양 · ● 0'] };
  'sbst flip|플립 숫자판|2600|🔢|점수가 반으로 나뉜 넘김판 숫자로|0;sbst wood|옛 구장 나무판|2200|🪵|나무판에 흰 페인트 숫자|0;sbst dial|시계판|3400|🕰|점수가 둥근 시계판 안에, 금빛 테두리|0;sbst tape|테이프 수기판|900|📼|테이프 위에 마커 글씨|0;tl stamp|도장|900|🔴|골 · 카드 · 교체가 도장 아이콘|0;tl line|선 아이콘|700|〰️|얇은 선 아이콘|0;tl pixel|픽셀|800|👾|8비트 아이콘|0;tl gold|금박|1600|🥇|금박 아이콘|0;goal kop|관중 카드섹션|2400|🟥|관중석 색판이 한 줄씩 뒤집혀요|골 1.2초;goal extra|호외 도장|1800|🗞|골 띠가 신문 호외로, 분 칸에 호외 도장 (FM 위 GOAL 창은 카드섹션 모양)|골 0.8초;goal chalk|분필 낙서|1200|✏️|매치센터 골 띠가 칠판이 되고 분필로 밑줄 (FM 위 GOAL 창은 기본 모양)|골 1초;goal tunnel|조명 터널|3200|💡|골 띠에 조명이 터널처럼 지나가요 (FM 위 GOAL 창은 사선 모양)|골 1.2초;ovchat scarf|머플러|1400|🧣|머플러 줄무늬 테두리|0;ovchat slate2|칠판|1100|🟩|칠판 바탕에 분필 닉|0;ovchat radio|라디오|1600|📻|라디오 패널|0;ovchat kit|홈 줄무늬|1200|👕|우리 팀 색 줄무늬|0;ovtop flip2|플립|1800|🔢|숫자 넘김판|0;ovtop pennant|페넌트|1400|🚩|삼각기 모양|0;ovtop slate3|슬레이트|1100|🪨|석판|0;ovtop scarf2|머플러|1300|🧣|머플러 줄|0'.split(';').forEach(function (row) { var a = row.split('|'), ci = a[0].split(' '), c = ci[0], id = ci[1];
    var g = shCat(c); if (!g && SH4_CATS[c]) { g = { cat: c, name: SH4_CATS[c][0], note: SH4_CATS[c][1], items: [['base', '기본', 0, '⏱']] }; var iq = SHOP.indexOf(shCat('q15')); if (iq >= 0) SHOP.splice(iq + 1, 0, g); else SHOP.push(g); WIDGET_CATS.push(c); }
    if (!g || g.items.some(function (x) { return x[0] === id; })) return;
    var it = [id, a[1], (+a[2] || 0) * 1000, a[3]]; if (c === 'emote') it[3] = a[4].split(' · '); if (c === 'title') it.push('ach'); g.items.push(it); SH4[c + '-' + id] = 1; SH4_TXT[c + '.' + id] = a[4] + (a[5] && a[5] !== '0' ? ' · 움직임: ' + a[5] + '만 한 번' : ' · 움직임 없음 (fps 0)'); });
  function sh4Css() { if (document.getElementById('sh4Css')) return; var l = document.createElement('link'); l.id = 'sh4Css'; l.rel = 'stylesheet'; l.href = '/v6-shop4.css?b=' + encodeURIComponent(window.BUILD_TAG || ''); document.head.appendChild(l); }
  var LTB_IMG = {}, DTH_IMG = {};
  function shImg(c, id) { var I = window.YG && YG.shopImg; if (!I) { if (!shImg.asked && Y.loadMod) { shImg.asked = 1; Y.loadMod('shopimg', function () { try { if (host.SH_OPEN) shDraw(); } catch (e) { } }); } return ''; } var T = I[c] || {}; return T[id] || T.base || ''; }
  var DTH_TXT = { 'dth.derby': '순위 막대가 니트 응원 머플러가 되고, 우리 순위에 배지가 꽂혀 통통 튀어요. 트로피엔 머플러가 감기고 꽃가루가 내려요. TOP3는 경기 티켓이 돼요.', 'dth.stadium': '순위 막대가 투광 조명탑 줄이 돼요. 우리 순위 조명에서 빛줄기가 쏟아지고, 강등권 조명은 깜빡여요. 트로피에 금빛이 스치고, 최근 폼은 전광판 숫자, TOP3는 전광판 소개 패널이 돼요.', 'dth.galaxy': '순위 막대가 굽이치는 별자리 길이 돼요. 1위는 금빛 별, 우리 팀은 고리가 도는 행성이에요. 트로피는 별빛 컵이 되고 위성 별이 그 둘레를 돌아요. 화면 전체에 별이 흘러요.' };
  var TIER_TXT = { c: '깔끔한 단색 디자인이에요.', r: '질감과 그라데이션이 들어간 디자인이에요.', e: '한 가지 움직임이 들어가요.', l: '여러 겹으로 움직이고 빛이 나요.', m: '화면 하나가 통째로 쇼가 돼요.', x: '이 종류에서 하나뿐인 비밀 등급이에요.', b: '처음부터 쓰는 기본 디자인이에요.' };
  function shTags(c, id, it, tr) {
    var t = [shCat(c).name.replace(/^(\S+)\s.*$/, '$1') + ' ' + shCat(c).name.replace(/^\S+\s/, '')];
    if (/[elmx]/.test(tr[1])) t.push('✨ 애니메이션'); if (/^(goal|sb|sbst|alert|horn|entry)$/.test(c)) t.push('⚽ 경기 장면에 반응'); if (c === 'chat' || c === 'nick' || c === 'mascot' || c === 'emote' || c === 'flag') t.push('💬 팬 채팅에 보여요');
    if (it[4]) t.push('🎟 한정'); if (SETS.some(function (st) { return st[2][c] === id; })) t.push('🎁 세트 포함'); return t;
  }
  function sdChat() {   // the chat skin on a small real chat card (the skin rules aim at .mtc-live.full .card.fc)
    var r = function (t, n, x) { return '<div class="fc-m"><b class="fc-n t-' + t + '">' + n + '</b> <span class="fc-t">' + x + '</span></div>'; };
    return '<div class="mtc-live full ysk-stg sd-live"><div class="card fc"><div class="fc-hd"><span class="fc-live"><u></u>LIVE</span><b class="fc-ttl">매치데이 채팅</b></div><div class="fc-body"><div class="fc-list"><div class="fc-rows">' + r('club', '💚 찐팬37', '가즈아!!') + r('fan', '전술오타쿠', '압박 미쳤다') + r('vip', '💜 하이라인', '이대로 끝내자') + '</div></div></div></div></div>';
  }
  function shSideHtml() {
    var s = shop(), w = shWallet(), sel = host.SH_PRE && !host.SH_PRE.__set && Object.keys(host.SH_PRE).length === 1 ? [Object.keys(host.SH_PRE)[0], host.SH_PRE[Object.keys(host.SH_PRE)[0]]] : SH_SEL;
    var road = (function () { var c = host.FC && host.FC.ch; if (!c) return ''; var n = c.ms || 0, nx = CH_MS[n], pv = n ? CH_MS[n - 1][0] : 0, pc = nx ? Math.max(3, Math.min(100, Math.round((c.subs - pv) / (nx[0] - pv) * 100))) : 100;
      return '<div class="sd-road"><h6>🔔 구독자 로드맵 <small>지금 ' + chFmt(c.subs) + '명 · 경기 수입 ×' + (Math.round((1 + 0.14 * n) * 100) / 100) + '</small></h6><u><i style="width:' + pc + '%"></i></u><div>'
        + CH_MS.slice(Math.max(0, n - 1), Math.max(0, n - 1) + 4).map(function (m, k) { var i = Math.max(0, n - 1) + k, done = i < n; return '<span class="' + (done ? 'ok' : '') + '">' + (done ? '✓ ' : '🔒 ') + chFmt(m[0]) + '명<small>+' + won(m[1] * 100) + ' · 수입 +14%</small></span>'; }).join('') + '</div></div>'; })();
    if (host.SH_PRE && host.SH_PRE.__set) sel = null;
    if (!sel || !shItem(sel[0], sel[1])) {
      var setH = host.SH_PRE && host.SH_PRE.__set ? (function () { var st = SETS.filter(function (x) { return x[0] === host.SH_PRE.__set; })[0], p = shSetPrice(st); return '<div class="sd-pv"><h6>▶ 세트 입어보기</h6><div class="sd-big sd-set">' + Object.keys(st[2]).map(function (c) { var it = shItem(c, st[2][c]); return it ? '<span>' + shSample(c, st[2][c], it) + '<small>' + esc(it[1]) + '</small></span>' : ''; }).join('') + '</div><div class="sd-act"><button type="button" class="ghost" data-shpeek="1">🖥 경기 화면에서 보기</button></div></div><div class="sd-nm"><b>' + st[1] + '</b><i class="sd-t t-l">세트</i></div><p class="sd-ds">' + Object.keys(st[2]).length + '개를 한 번에, 따로 사는 것보다 20% 싸요.</p><div class="sd-buy"><button type="button" class="ghost" data-shundo="1">되돌리기</button><button type="button" class="primary" data-shbuy="set.' + st[0] + '"' + (p && p <= w ? '' : ' disabled') + '>' + (!p ? '모두 가짐' : p <= w ? won(p) + ' 사기' : won(p) + ' 사기 (' + won(p - w).replace(/^.*?<\/i>/, '') + ' 부족)') + '</button></div>'; })() : '';
      return setH || ('<div class="sd-home sd-hint"><h6>👆 아이템을 눌러 보세요</h6><p>여기서 크게 보고, 입어 보고, 살 수 있어요. 잔액은 위쪽 <b><i class="ycn"></i>' + wonN(w) + '</b></p></div>' + shIncome() + (function () { var eqs = []; try { SHOP.forEach(function (g) { if (g.multi) return; var id = (s.eq || {})[g.cat]; if (!id || id === 'base') return; var it = shItem(g.cat, id); if (it) eqs.push('<span class="sd-eqc">' + esc(g.name.split(' ')[0]) + ' ' + esc(it[1]) + '</span>'); }); } catch (e) { eqs = []; } return '<div class="sd-eq"><h6>👕 지금 입은 것 <small>' + eqs.length + '</small></h6>' + shExt('meter') + (eqs.length ? '<div class="sd-eqs">' + eqs.join('') + '</div>' : '<p>아직 모두 기본 차림이에요. 마음에 드는 걸 눌러 입어 보세요.</p>') + '</div>'; })()) + road;
    }
    var c = sel[0], id = sel[1], g = shCat(c), it = shItem(c, id), own = shOwn(c, id), lockS = shSecret(c, id) && !shSecOpen(c), tr = !it[2] ? ['기본', 'b'] : shSecret(c, id) ? ['✦ 비밀', 'x'] : tierFor(it[2]), pr = shPrice(c, id), wish = s.wish && s.wish[c + '.' + id], eq = g.multi ? own : (s.eq[c] || 'base') === id;
    if (lockS) return '<div class="sd-home"><h6>✦ 비밀 아이템</h6><p>이 종류에서 가장 비싼 아이템을 가지면 정체가 드러나요.</p></div>' + road;
    var st = SETS.filter(function (x) { return x[2][c] === id; })[0], dm = SH_DEMO[c] ? '<button type="button" class="ghost" data-shdemo="' + c + '.' + id + '">' + SH_DEMO[c] + '</button>' : '';
    var lock = it[4] && !own && !shReqOk(it[4]);
    var buy = own ? (g.multi ? '<button type="button" class="primary" disabled>✓ 가지고 있어요</button>' : eq ? '<button type="button" class="primary" disabled>✓ 입는 중</button>' + (id !== 'base' ? '<button type="button" class="ghost sd-off" data-shit="' + c + '.base">벗기</button>' : '') : '<button type="button" class="primary" data-shit="' + c + '.' + id + '">입기</button>')
      : lock ? '<button type="button" class="primary" disabled>🔒 ' + shReqTxt(it[4]) + ' 살 수 있어요</button>' : '<button type="button" class="primary" data-shbuy="' + c + '.' + id + '"' + (pr <= w ? '' : ' disabled') + '>' + won(pr) + ' 사기' + (pr > w ? ' <small>(' + wonN(pr - w) + ' 부족)</small>' : '') + '</button>';
    return '<div class="sd-pv"><h6>▶ 입어보기 · ' + esc(g.name.replace(/^\S+\s/, '')) + '</h6><div class="sd-big t-' + tr[1] + '">' + (c === 'chat' ? sdChat() : '<div class="sh-it sd-fake t-' + tr[1] + '">' + shSample(c, id, it) + '</div>') + '</div><div class="sd-act">' + dm + '<button type="button" class="ghost" data-shpeek="1"' + (host.SH_PRE && host.SH_PRE[c] === id ? '' : ' data-shtry="' + c + '.' + id + '"') + '>' + (c === 'dth' || c === 'ltb' ? '🖥 대시보드에서 보기' : '🖥 경기 화면에서 보기') + '</button></div></div>'
      + '<div class="sd-nm"><b>' + esc(it[1]) + '</b><i class="sd-t t-' + tr[1] + '">' + tr[0] + '</i></div>'
      + '<p class="sd-ds">' + (c === 'voice' && VOICE_SAMPLE[id] ? '🗨️ ' + esc(VOICE_SAMPLE[id]) : (DTH_TXT[c + '.' + id] || SH4_TXT[c + '.' + id] || (g.note ? esc(g.note) + ' · ' : '') + TIER_TXT[tr[1]])) + '</p>'
      + '<div class="sd-tags">' + shTags(c, id, it, tr).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' + shExt('detail', c, id)   // shoplv: 무게 · 내 PC · 레벨
      + '<div class="sd-buy">' + (own ? '' : '<button type="button" class="ghost' + (wish ? ' on' : '') + '" data-shwish="' + c + '.' + id + '">' + (wish ? '💗 찜함' : '🤍 찜하기') + '</button>') + buy + '</div>'
      + (own ? shExt('refund', c, id) : '')   // v522x ↩ 50% 환불
      + shExt('lvp', c, id)   // shoplv: 🎚 스킨 레벨
      + (!own && pr > w ? '<p class="sd-wt">' + shWait(pr) + '</p>' : '')
      + (st ? (function () { var sp = shSetPrice(st), full = Object.keys(st[2]).reduce(function (a, cc) { var x = shItem(cc, st[2][cc]); return a + (x && !shOwn(cc, st[2][cc]) ? x[2] : 0); }, 0); return '<div class="sd-set2"><h6>🎁 ' + st[1] + (sp ? ' <s>' + wonN(full) + '</s> ' + won(sp) + ' (-20%)' : ' · 모두 가짐') + '</h6><div>' + Object.keys(st[2]).slice(0, 8).map(function (cc) { var x = shItem(cc, st[2][cc]); return x ? '<span' + (shOwn(cc, st[2][cc]) ? ' class="ok"' : '') + '>' + esc(x[1]) + '</span>' : ''; }).join('') + '</div><button type="button" class="ghost" data-shset="' + st[0] + '">세트로 입어 보기</button></div>'; })() : '')
      + road;
  }
  function shWornHtml() {
    var s = shop(); if (!s) return ''; var L = [];
    SH_GRP.forEach(function (x) { (x[2] || []).forEach(function (c) { var g = shCat(c); if (!g || g.multi || shHid(c) || c === 'title') return; var id = (s.eq || {})[c] || 'base', it = shOwn(c, id) ? shItem(c, id) : null, on = it && id !== 'base';
      L.push('<button type="button" class="sh-slot' + (on ? ' on' : '') + (SH_UI.cat === c ? ' sel' : '') + '" data-shcat="' + c + '" title="' + esc(g.name) + '"><small>' + esc(g.name.replace(/^\S+\s/, '')) + '</small><b>' + (on ? esc(it[1]) : (it && it[1]) || '기본') + '</b></button>'); }); });
    var n = L.filter(function (h) { return h.indexOf('sh-slot on') >= 0; }).length;
    return '<div class="sh-worn"><div class="sh-wh"><b>👕 지금 입은 것</b><small>' + n + ' / ' + L.length + '칸 · 칸을 누르면 그 종류만 보여요</small></div><div class="sh-slots">' + L.join('') + '</div></div>';
  }
  var SH_NEW = { album: 1, ccase: 1, paper: 1, troom: 1 };
  function shNewCss() { if (IS_OV || document.getElementById('ysk-new1')) return; var st = document.createElement('style'); st.id = 'ysk-new1'; st.textContent = [
    '.sh-ppr .mp-tz{display:flex;align-items:center;gap:8px;width:118px;height:52px;padding:6px 8px;border-radius:7px;background:var(--uin38, #f3eee2);color:var(--uin9, #1f1a14);font-size:10.5px}.sh-ppr .mp-th{display:block;width:34px;height:38px;background:var(--uin39, #fffaf0);border:1px solid var(--uin32, #c9bfa8);padding:3px;transform:rotate(-2deg)}.sh-ppr .mp-th i{display:block;font-style:normal}.sh-ppr .mh{height:5px;background:var(--uin9, #1f1a14)}.sh-ppr .mp-tz b{font-size:10.5px;font-weight:800;white-space:nowrap}.sh-ppr .ln{height:2px;background:var(--uin34, #d7cfbd);margin-top:4px}',
    '.sh-trm .cabinet{position:relative;display:grid;place-items:center;width:96px;height:56px;margin:0;padding:0 0 8px;border:3px solid var(--uin9, #2a1a0e);border-radius:8px;background:linear-gradient(180deg,var(--uin13, #4a2d17),var(--uin9, #24150a))!important;box-shadow:none!important;overflow:hidden}.sh-trm i{font-style:normal;font-size:22px}.sh-trm .cab-board{position:absolute;left:0;right:0;bottom:6px;height:5px;margin:0;display:block;background:linear-gradient(180deg,var(--uic2_10_1, #8a5a2b),var(--uin11, #3b230d));text-decoration:none}',
    'body.ysk-album-cream #view-cards .cd-stk,.sh-alb.ysk-album-cream{background:#efe6cf;border-radius:12px;box-shadow:inset 0 0 0 1px #cbbd98,inset 0 0 40px rgba(120,90,40,.18)}',
    'body.ysk-album-leather #view-cards .cd-stk,.sh-alb.ysk-album-leather{background:radial-gradient(ellipse at 30% 0%,rgba(255,220,170,.12),transparent 60%),linear-gradient(180deg,#5a3520,#3b2214);border-radius:12px;box-shadow:inset 0 0 0 2px #2a170c,inset 0 0 0 5px rgba(214,170,110,.35)}',
    'body.ysk-album-carbon #view-cards .cd-stk,.sh-alb.ysk-album-carbon{background:repeating-linear-gradient(45deg,#16181c 0 4px,#1e2126 4px 8px);border-radius:12px;box-shadow:inset 0 0 0 1px #3a3f47,inset 0 1px 0 rgba(255,255,255,.08)}',
    'body.ysk-album-gold #view-cards .cd-stk,.sh-alb.ysk-album-gold{background:linear-gradient(180deg,#1a1408,#0f0b04);border-radius:12px;box-shadow:inset 0 0 0 1px #8a6a1f,inset 0 0 0 4px #0f0b04,inset 0 0 0 5px #d4af37}',
    'body.ysw-album #view-cards .cd-stk{padding:16px 14px}body.ysk-album-cream #view-cards .cd-stk .cd-slot > i{color:#6b5a3a}',
    '.sh-alb{display:grid;grid-template-columns:repeat(4,22px);gap:6px;padding:10px 12px;border-radius:8px;background:var(--uin9,#161b24)}.sh-alb .ap{display:block;height:30px;border-radius:3px;background:linear-gradient(160deg,var(--uin28, #94a3b8),var(--uin18, #475569));box-shadow:0 0 0 2px var(--uin39, #f8fafc)}',
    'body.ysk-ccase-toploader #view-cards .cd-album .cd-slot,.sh-ccs.ysk-ccase-toploader .cc{background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.35),0 6px 14px rgba(0,0,0,.35)}',
    'body.ysk-ccase-slab #view-cards .cd-album .cd-slot,.sh-ccs.ysk-ccase-slab .cc{background:linear-gradient(180deg,rgba(226,232,240,.22) 0 22px,rgba(226,232,240,.07) 22px);box-shadow:inset 0 0 0 2px rgba(226,232,240,.45),0 8px 16px rgba(0,0,0,.45)}',
    'body.ysk-ccase-wood #view-cards .cd-album .cd-slot,.sh-ccs.ysk-ccase-wood .cc{background:linear-gradient(180deg,#8a5a30,#5b3a1c);box-shadow:inset 0 0 0 2px #3a2412,inset 0 0 0 7px #7a4f2a,0 8px 16px rgba(0,0,0,.5)}',
    'body.ysk-ccase-onyx #view-cards .cd-album .cd-slot,.sh-ccs.ysk-ccase-onyx .cc{background:#07080a;box-shadow:inset 0 0 0 1px #c9a227,0 8px 18px rgba(0,0,0,.6)}',
    'body.ysw-ccase #view-cards .cd-album .cd-slot{padding:4px 7px 9px;border-radius:10px}body.ysw-ccase #view-cards .cd-stk .cd-slot > .ycard:not(.empty){transform:none}body.ysk-ccase-wood #view-cards .cd-album .cd-slot > i,body.ysk-ccase-onyx #view-cards .cd-album .cd-slot > i{color:#f1e7d0}',
    '.sh-ccs{display:grid;place-items:center;width:64px;height:60px}.sh-ccs .cc{display:grid;place-items:center;width:42px;height:56px;border-radius:6px;font-style:normal}.sh-ccs .cd{display:grid;place-items:end center;width:30px;height:42px;padding-bottom:3px;border-radius:4px;background:linear-gradient(160deg,var(--uic3_17_2, #facc15),var(--uic2_11_1, #b45309));font-size:9px;color:var(--uin9, #1c1917)}',
    'body.ysk-paper-tab .mp-tz,.ysk-paper-tab .mp-tz{background:#fbfbf8;color:#111}body.ysk-paper-tab .mp-tz .mp-th .mh,.ysk-paper-tab .mp-tz .mp-th .mh{background:#d71920;color:#fff;border:0;padding:2px 0}',
    'body.ysk-paper-pink .mp-tz,.ysk-paper-pink .mp-tz{background:#f6dcc8;color:#2b1a12}body.ysk-paper-pink .mp-tz .mp-th,.ysk-paper-pink .mp-tz .mp-th{background:#fbe6d6;border-color:#d9b7a0}',
    'body.ysk-paper-eve .mp-tz,.ysk-paper-eve .mp-tz{background:#e9e9e6;color:#0b0b0b;filter:grayscale(1)}body.ysk-paper-eve .mp-tz .mp-th .mh,.ysk-paper-eve .mp-tz .mp-th .mh{font-style:italic;letter-spacing:.14em}',
    'body.ysk-paper-sport .mp-tz,.ysk-paper-sport .mp-tz{background:#ffd60a;color:#0b0b0b}body.ysk-paper-sport .mp-tz .mp-th .mh,.ysk-paper-sport .mp-tz .mp-th .mh{background:#0b0b0b;color:#ffd60a;border:0;padding:2px 0}body.ysk-paper-sport .mp-tz b{font-weight:900}',
    'body.ysk-troom-marble .cabinet,.ysk-troom-marble .cabinet{border-color:#d9d4cc;background:radial-gradient(ellipse 60% 40% at 50% 0%,rgba(255,255,255,.35),transparent 70%),linear-gradient(115deg,rgba(255,255,255,.0) 40%,rgba(160,150,140,.18) 42%,rgba(255,255,255,0) 46%),linear-gradient(180deg,#e9e5df,#bdb6ac)!important}body.ysk-troom-marble .cab-board,.ysk-troom-marble .cab-board{background:linear-gradient(180deg,#f4f1ec,#a39b90)!important}body.ysk-troom-marble .cab-slot.vacant .cab-tro img{filter:brightness(.5)!important;opacity:.55}body.ysk-troom-marble .cab-sign{background:#2b2b2b!important;color:#f4f1ec}',
    'body.ysk-troom-glass .cabinet,.ysk-troom-glass .cabinet{border-color:#64748b;background:radial-gradient(ellipse 60% 40% at 50% 0%,rgba(186,230,253,.25),transparent 70%),linear-gradient(180deg,#1e293b,#0f172a)!important}body.ysk-troom-glass .cab-board,.ysk-troom-glass .cab-board{background:linear-gradient(180deg,rgba(186,230,253,.55),rgba(148,163,184,.25))!important;box-shadow:0 6px 14px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.6)}body.ysk-troom-glass .cab-sign{background:#e2e8f0!important;color:#0f172a}',
    'body.ysk-troom-navy .cabinet,.ysk-troom-navy .cabinet{border-color:#1e1b4b;background:radial-gradient(ellipse 60% 40% at 50% 0%,rgba(250,204,21,.16),transparent 70%),repeating-linear-gradient(90deg,rgba(255,255,255,.025) 0 2px,transparent 2px 6px),linear-gradient(180deg,#1e2a5a,#0d1430)!important}body.ysk-troom-navy .cab-board,.ysk-troom-navy .cab-board{background:linear-gradient(180deg,#d4af37,#7a5c12)!important}',
    'body.ysk-troom-night .cabinet,.ysk-troom-night .cabinet{border-color:#000;background:linear-gradient(180deg,#07080b,#020203)!important}body.ysk-troom-night .cab-lights i::after{width:150px;height:200px;background:radial-gradient(ellipse 40% 70% at 50% 0%,rgba(255,250,235,.38),rgba(255,250,235,.06) 60%,transparent 75%)!important}body.ysk-troom-night .cab-board,.ysk-troom-night .cab-board{background:linear-gradient(180deg,#2a2a2e,#0b0b0d)!important}'
  ].join(''); (document.head || document.documentElement).appendChild(st); }
  function shMarkCss() {
    if (document.getElementById('sh-mark-css')) return; var st = document.createElement('style'); st.id = 'sh-mark-css';
    st.textContent = '.sh-worn{padding:8px 14px 10px;border-bottom:1px solid var(--uin13,#2a3346)}.sh-wh{display:flex;align-items:baseline;gap:8px;margin-bottom:6px}.sh-wh b{font-size:13px;font-weight:900}.sh-wh small{font-size:11.5px;color:var(--muted,var(--uin27, #8b94a7))}'
      + '.sh-slots{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:6px}'
      + '.sh-slot{position:relative;text-align:left;min-width:0;padding:5px 22px 6px 8px;border-radius:8px;border:1px solid var(--uin13,#2a3346);background:var(--uin9,#161c27);color:inherit;font:inherit;cursor:pointer}'
      + '.sh-slot small{display:block;font-size:10.5px;font-weight:700;color:var(--muted,var(--uin25, #7f899c));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sh-slot b{display:block;font-size:12px;font-weight:800;color:var(--muted,var(--uin27, #8b94a7));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.sh-slot.on{border-color:var(--uic3_12_1, #a67c12);background:linear-gradient(180deg,rgba(var(--uic3_16_1r, 244, 178, 35), .16),rgba(var(--uic3_16_1r, 244, 178, 35), .03))}.sh-slot.on b{color:var(--uic3_18_1, #ffd166)}.sh-slot.on::after{content:"✓";position:absolute;right:6px;top:6px;width:14px;height:14px;border-radius:50%;background:var(--uic3_16_1, #f4b223);color:var(--uin7, #14110a);font-size:10px;font-weight:900;display:flex;align-items:center;justify-content:center}'
      + '.sh-slot.sel{box-shadow:0 0 0 2px var(--uic8_15_1, #6cb6ff)}.sh-slot:hover{border-color:var(--uin18, #4a5874)}'
      + '.sh-grps button{display:inline-flex;flex-direction:column;align-items:flex-start;gap:1px;line-height:1.2}.sh-grps button small{display:block;margin:0;font-size:10.5px}'
      + '.sh-grps button small em{font-style:normal;color:var(--uic5_17_1, #5ee59a)}.sh-grps button small u{text-decoration:none;color:var(--uic3_16_1, #f4b223)}'
      + '.sh-it.wear{border:2px solid var(--uic3_16_1, #f4b223)!important;box-shadow:0 0 0 3px rgba(var(--uic3_16_1r, 244, 178, 35), .18)!important;padding-top:28px}.sh-it .sh-band{position:absolute;left:0;right:0;top:0;height:20px;border-radius:10px 10px 0 0;background:var(--uic3_16_1, #f4b223);color:var(--uin7, #14110a);font-style:normal;font-size:11px;font-weight:900;display:flex;align-items:center;justify-content:center;z-index:2}'
      + '.sh-it.wear .sh-tier{top:24px}.sh-it.mine{border-color:var(--uic5_11_1, #2f8a5a)}.sh-it{overflow:hidden}.sh-it .sh-rib{position:absolute;right:-28px;top:10px;transform:rotate(38deg);background:var(--uic5_13_1, #1fa463);color:#fff;font-style:normal;font-size:10px;font-weight:900;padding:1px 30px;z-index:2;box-shadow:0 1px 4px rgba(0,0,0,.4);pointer-events:none}'
      + '.sh-it em.sh-act{font-style:normal;font-size:11.5px;font-weight:900;padding:2px 10px;border-radius:7px;border:1px solid var(--uic5_11_1, #2f8a5a);color:var(--uic5_17_1, #5ee59a);background:rgba(var(--uic5_13_1r, 31, 164, 99), .12)}.sh-it em.sh-act.wr{border-color:var(--uic3_11_1, #8a6a12);color:var(--uic3_16_1, #f4b223);background:rgba(var(--uic3_16_1r, 244, 178, 35), .1)}'
      + '.sh-it small.wt{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.sh-ret{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.sh-ret button{margin-left:auto}'
      + '.sd-buy .sd-off{margin-left:6px}.sh-mydex{margin-top:14px}'
      // ovset-v1 previews (static, colour cues of each set)
      + '.sh-ovs{display:grid;grid-template-columns:auto 1fr;gap:3px 6px;align-items:center;width:100%;max-width:170px;height:62px;padding:6px 8px;border-radius:7px;text-align:left;background:var(--uin10, #14202c);border:1px solid var(--uin16, #3a4a5e);color:var(--uin37, #dfe6f2);font-size:10px;box-sizing:border-box}'
      + '.sh-ovs u{text-decoration:none;font-size:8.5px;font-weight:900;padding:0 4px;border-radius:3px;background:var(--uic1_12_2, #d33);color:#fff}.sh-ovs b{font-size:10px;font-weight:900}.sh-ovs i{grid-column:1/3;height:4px;border-radius:2px;background:currentColor;opacity:.35}.sh-ovs i+i{width:70%}.sh-ovs em{grid-column:1/3;font-style:normal;font-size:9.5px;font-weight:900;padding:1px 5px;border-radius:3px;background:rgba(255,255,255,.1)}'
      + '.ovs-night{background:linear-gradient(180deg,var(--uin9, #0c1a33),var(--uin8, #09142a));border-color:var(--uic9_11_1, #3f74c9);color:var(--uin37, #dfeaff)}.ovs-night em{background:var(--uic9_7_1, #1c3a6e);color:var(--uic8_16_1, #7fd0ff)}'
      + '.ovs-hall{background:var(--uin8, #1a120a);border-color:var(--uic3_13_1, #b8892c);color:var(--uin37, #f3e3c2)}.ovs-hall u{background:none;border:1px solid var(--uic3_13_1, #b8892c);color:var(--uic3_16_1, #e6c06a)}.ovs-hall em{background:var(--uin12, #3a2a10);color:var(--uic3_16_1, #e6c06a)}'
      + '.ovs-terrace{background:var(--uic0_5_0, #3a0f22) repeating-linear-gradient(135deg,transparent 0 8px,rgba(var(--uic3_16_1r, 244, 178, 35), .1) 8px 16px);border-color:var(--uic3_16_1, #f4b223);color:#fff}.ovs-terrace u{background:var(--uic3_16_1, #f4b223);color:var(--uic0_5_0, #3a0f22)}.ovs-terrace em{background:var(--uic3_16_1, #f4b223);color:var(--uic0_5_0, #3a0f22)}'
      + '.ovs-paper{background:var(--uin38, #f1ead8);border-color:var(--uin22, #7d6c4e);color:var(--uin9, #1d1a14)}.ovs-paper u{background:var(--uin9, #1d1a14)}.ovs-paper em{background:var(--uin9, #1d1a14);color:var(--uin38, #f1ead8);font-family:Georgia,serif}'
      + '.ovs-chalk{background:var(--uin12, #173226);border-color:var(--uic5_15_0, #9fbf9a);color:var(--uin38, #e8f2e4)}.ovs-chalk em{background:none;border:1px dashed var(--uin38, #e8f2e4)}'
      + '.ovs-led{background:var(--uin5, #050505);border-color:var(--uic3_16_2, #ffb000);color:var(--uic3_16_2, #ffb000);font-family:monospace}.ovs-led u{background:var(--uic3_16_2, #ffb000);color:#000}.ovs-led em{background:var(--uin10, #2a1c00);letter-spacing:.08em}'
      + '.ovs-day{background:var(--uin38, #eef3f8);border-color:var(--uin30, #9fb3c8);color:var(--uin11, #1d2a38)}.ovs-day em{background:var(--uic3_18_1, #ffd166);color:var(--uin11, #1d2a38)}';
    document.head.appendChild(st);
  }
  function shopHtml() {
    var s = shop(); if (!s) return ''; seaSync();
    var w = shWallet(), U = SH_UI, q = U.q.trim().toLowerCase(), look = U.top === 'look' || !(Y.shop.__ext && Y.shop.__ext.tab);   // shop3 not loaded (yet / failed): the plain shelves still work
    if (U.cat === 'dex') U.cat = 'mine';   // shop-mark-v1: 도감 lives inside 👕 내 옷장
    if (U.cat === 'ach' && s.ach) s.ach.fresh = 0; var achN = (s.ach && s.ach.fresh) || 0; shMarkCss(); shNewCss();
    // 🗂 v3 (jacob 2026-12-03 "팝업 가운데 · 가로 메뉴 위에"): groups on one row, that group's kinds on a second row
    var GR = shGroups(), cg = U.cat === 'all' || U.cat === 'ach' || U.cat === 'mine' ? U.cat : U.cat.indexOf('g:') === 0 ? U.cat.slice(2) : (GR.filter(function (x) { return x[2] && x[2].indexOf(U.cat) >= 0; })[0] || ['all'])[0];
    var cnt = function (c) { var g = shCat(c); return g ? [g.items.filter(function (it) { return it[2] && shOwn(c, it[0]); }).length, g.items.filter(function (it) { return it[2] && !shHidIt(c, it[0]); }).length, !g.multi && (s.eq[c] || 'base') !== 'base' && shOwn(c, s.eq[c]) ? 1 : 0] : [0, 0, 0]; };
    var allC = SHOP.filter(function (g) { return !shHid(g.cat); }).reduce(function (a, g) { var k = cnt(g.cat); return [a[0] + k[0], a[1] + k[1], a[2] + k[2]]; }, [0, 0, 0]);
    var tl = function (t) { return '<small><em>보유 ' + t[0] + '</em> · <u>입음 ' + t[2] + '</u>' + (t[1] ? ' / ' + t[1] : '') + '</small>'; };
    var cats = '<div class="sh-cats"><div class="sh-grps">' + GR.map(function (x) { var t = x[2] ? x[2].reduce(function (a, c) { var k = cnt(c); return [a[0] + k[0], a[1] + k[1], a[2] + k[2]]; }, [0, 0, 0]) : x[0] === 'all' ? allC : null;
        return '<button type="button" data-shcat="' + (x[0] === 'all' || x[0] === 'ach' || x[0] === 'mine' ? x[0] : 'g:' + x[0]) + '" class="' + (cg === x[0] ? 'on' : '') + (x[0] === 'mine' ? ' mine-b' : '') + '">' + x[1] + (x[0] === 'mine' ? '<small>가진 것만 ' + allC[0] + '</small>' : t ? tl(t) : '') + '</button>'; }).join('') + '</div></div>';
    var jump = (function () { var G = GR.filter(function (x) { return x[0] === cg; })[0]; if (!G || !G[2] || G[2].length < 2) return ''; return '<div class="sh-subs">' + G[2].map(function (c) { var k = cnt(c); return '<button type="button" data-shcat="' + c + '" class="' + (U.cat === c ? 'on' : '') + '">' + shCat(c).name + '<small>' + k[0] + '/' + k[1] + '</small></button>'; }).join('') + (U.cat.indexOf('g:') !== 0 ? '<button type="button" data-shcat="g:' + G[0] + '">모두 보기</button>' : '') + '</div>'; })();
    if (U.cat === 'mine') { if (U.prevCat !== 'mine') { U.fil = 'own'; U.mineF = 1; } } else if (U.mineF || U.prevCat === 'mine') { U.mineF = 0; if (U.fil === 'own') U.fil = 'all'; }
    U.prevCat = U.cat;
    var fil = '<div class="sh-tools"><div class="sh-seg">' + [['all', '전체'], ['not', '안 가진 것'], ['can', '살 수 있음'], ['wish', '♥ 찜'], ['anim', '✨ 움직이는 것만'], ['lite', '⚡ 가벼운 것만'], ['own', '가진 것']].map(function (f) { return '<button type="button" data-shfil="' + f[0] + '" class="' + (U.fil === f[0] ? 'on' : '') + '">' + f[1] + '</button>'; }).join('') + '</div>'
      + '<div class="sh-seg">' + [['cat', '종류별'], ['price', '싼 순'], ['tier', '비싼 순']].map(function (f) { return '<button type="button" data-shsort="' + f[0] + '" class="' + (U.sort === f[0] ? 'on' : '') + '">' + f[1] + '</button>'; }).join('') + '</div>'
      + '<input type="search" class="sh-q" data-shq="1" placeholder="🔍 이름 찾기" value="' + esc(U.q) + '"></div>';
    var ok = function (g, it) { var own = shOwn(g.cat, it[0]); if (!own && SH_HIDE_IT[g.cat + '.' + it[0]]) return false; if (U.fil === 'own' && !own) return false; if (U.fil === 'not' && own) return false; if (U.fil === 'anim' && (it[2] || 0) <= 1130000) return false; if (U.fil === 'lite' && +shExt('wt', g.cat, it[0]) >= 3) return false; if (U.fil === 'can' && (own || it[2] > w)) return false; if (U.fil === 'wish' && !(s.wish && s.wish[g.cat + '.' + it[0]])) return false; if (shSecret(g.cat, it[0]) && !shSecOpen(g.cat) && (q || U.fil === 'can')) return false; if (q && String(it[1]).toLowerCase().indexOf(q) < 0 && g.name.toLowerCase().indexOf(q) < 0) return false; if (U.fil !== 'all' && !it[2]) return false; return true; };
    var inG = U.cat.indexOf('g:') === 0 ? (GR.filter(function (x) { return x[0] === U.cat.slice(2); })[0] || [0, 0, []])[2] : null;
    var groups = SHOP.filter(function (g) { return !shHid(g.cat) && (U.cat === 'all' || U.cat === 'mine' || U.cat === g.cat || (inG && inG.indexOf(g.cat) >= 0)); }), body;
    if (U.sort === 'cat') body = groups.map(function (g) { var its = g.items.filter(function (it) { return ok(g, it); }); if (!its.length) return '';
      return '<section class="sh-g" data-shsec="' + g.cat + '"><h5>' + g.name + (g.note ? '<small>' + g.note + '</small>' : '') + '</h5><div class="sh-items">' + its.map(function (it) { return shCard(g, it); }).join('') + '</div></section>'; }).join('');
    else { var all = []; groups.forEach(function (g) { g.items.forEach(function (it) { if (it[2] && ok(g, it)) all.push([g, it]); }); }); all.sort(function (a, b) { return U.sort === 'price' ? a[1][2] - b[1][2] : b[1][2] - a[1][2]; });
      body = all.length ? '<section class="sh-g"><div class="sh-items">' + all.map(function (x) { return shCard(x[0], x[1]); }).join('') + '</div></section>' : ''; }
    var dealH = '';
    if (U.cat === 'ach') body = achHtml();
    else if (U.cat === 'mine') body = (body || '<p class="sh-none">아직 산 게 없어요. 기본 차림으로 입고 있어요.</p>') + '<section class="sh-g sh-mydex"><h5>📖 상점 도감 <small>모은 종류 · 칭호</small></h5>' + (shExt('dex') || '<p class="sh-none">도감을 불러오는 중이에요.</p>') + '</section>';   // v522x 도감 → 내 옷장
    else if (U.cat === 'all' && !q && U.fil === 'all' && U.sort === 'cat') { var dl = shDeal(), dg = dl && shCat(dl.c), di = dl && shItem(dl.c, dl.id);
      if (di) dealH = '<section class="sh-g sh-dealbox"><h5>🏷 오늘의 할인 <small>게임 날짜가 바뀌면 다른 아이템으로 바뀌어요</small></h5><div class="sh-dealrow">' + shCard(dg, di) + '<div class="sh-dealtx"><b>' + esc(dg.name) + ' · ' + esc(di[1]) + '</b><span><s>' + won(di[2]) + '</s> → <em>' + won(shPrice(dl.c, dl.id)) + '</em></span><small>' + (shOwn(dl.c, dl.id) ? '✓ 오늘 할인으로 샀어요' : '오늘만 20% 싸게 살 수 있어요') + '</small></div></div></section>'; }
    if (!body) body = '<p class="sh-none">' + (U.fil === 'wish' ? '찜한 게 없어요. 카드 오른쪽 위 ♡를 눌러 보세요.' : U.fil === 'own' ? '아직 산 게 없어요.' : '조건에 맞는 게 없어요.') + '</p>';
    var sets = U.cat === 'all' && U.fil === 'all' && !q ? '<div class="sh-sets">' + SETS.map(function (st) { var p = shSetPrice(st), all = Object.keys(st[2]).every(function (c) { return (s.eq[c] || 'base') === st[2][c]; });
      return '<button type="button" class="sh-set st-' + st[0] + (all ? ' on' : '') + '" data-shset="' + st[0] + '"><b>' + st[1] + '</b><small>' + (all ? '✓ 장착 중' : p ? won(p) + '</small><small>' + Object.keys(st[2]).length + '개 · -20%' + (p > w ? ' · ' + shWait(p).replace(' 뒤', '') : '') : '모두 가짐 · 한 번에 장착') + '</small></button>'; }).join('') + '</div>' : '';
    var pre = host.SH_PRE && Object.keys(host.SH_PRE).length ? (function () {
      var ks = Object.keys(host.SH_PRE), one = ks.length === 1 ? shItem(ks[0], host.SH_PRE[ks[0]]) : null, price = one ? shPrice(ks[0], host.SH_PRE[ks[0]]) : host.SH_PRE.__set ? shSetPrice(SETS.filter(function (x) { return x[0] === host.SH_PRE.__set; })[0]) : 0, ok2 = w >= price;
      var nm = one ? shCat(ks[0]).name.replace(/^\S+\s/, '') + ' · ' + one[1] : host.SH_PRE.__set ? SETS.filter(function (x) { return x[0] === host.SH_PRE.__set; })[0][1] : '';
      var dm = one && SH_DEMO[ks[0]] ? '<button type="button" class="ghost" data-shdemo="' + ks[0] + '.' + host.SH_PRE[ks[0]] + '">' + SH_DEMO[ks[0]] + '</button>' : '', vs = one && ks[0] === 'voice' && VOICE_SAMPLE[host.SH_PRE.voice] ? '<em class="sh-vs">🗨️ ' + esc(VOICE_SAMPLE[host.SH_PRE.voice]) + (shop().tried && shop().tried[host.SH_PRE.voice] ? '' : '') + '<br>🎧 처음 입어 보면 3경기 동안 무료로 써 볼 수 있어요</em>' : '';
      return '<div class="sh-buy"><span>👀 미리 보는 중 <b>' + esc(nm) + '</b>' + vs + '</span><div><button type="button" class="primary" data-shbuy="' + (one ? ks[0] + '.' + host.SH_PRE[ks[0]] : 'set.' + host.SH_PRE.__set) + '"' + (ok2 && !(one && one[4] && !shReqOk(one[4])) ? '' : ' disabled') + '>' + (one && one[4] && !shReqOk(one[4]) ? '🔒 ' + shReqTxt(one[4]) + ' 살 수 있어요' : ok2 ? won(price) + ' 사기' : won(price - w) + ' 모자라요 · ' + shWait(price)) + '</button>' + dm + '<button type="button" class="ghost" data-shpeek="1">🖥 경기 화면에서 보기</button><button type="button" class="ghost" data-shundo="1">되돌리기</button></div></div>'; })() : '';
    var x3b = look ? '' : (shExt('tab', U.top) || '<p class="sh-none">불러오는 중이에요…</p>');
    return '<div class="sh-hd sh-hd3"><b><i class="ycn"></i> 상점</b>' + (shExt('money') || '<span class="sh-money"><b>' + wonN(w) + ' Y</b></span>') + '<button type="button" class="sh-x" data-shside="1" title="상점을 반대쪽으로 옮기기">⇄</button><button type="button" class="sh-x" data-shclose="1" aria-label="닫기">✕</button></div>'
      + (s.gift && !s.ret1 ? '<p class="sh-gift">🎉 상점이 커졌어요! 선물로 <b>' + won(s.gift) + '</b>을 넣어 뒀어요.</p>' : '')
      + RET_WAVES.map(function (w) { var r = s[w[0]]; return r && r.n && !r.seen ? '<p class="sh-gift sh-ret">🧹 ' + esc(r.why || w[3]) + ' <b>' + r.n + '개</b>를 정리' + (r.v > 0 ? '하고 산 값 그대로 <b>' + won(r.v) + '</b>을 돌려드렸어요' : '했어요 · 같은 모양은 그대로 쓸 수 있어요') + (r.names && r.names.length ? ' <small>(' + r.names.map(esc).join(' · ') + (r.n > r.names.length ? ' 외' : '') + ')</small>' : '') + (r.mg ? ' <small>· 똑같은 모양은 남은 하나로 그대로 입혀 뒀어요</small>' : '') + ' <button type="button" class="ghost" data-shretok="' + w[0] + '">확인</button></p>' : ''; }).join('')
      + '<div class="sh-main">' + shExt('goal3') + shExt('worn3') + shExt('tabs3') + (look ? cats + shExt('looks') : '') + '<div class="sh-split"><div class="sh-right">' + (look ? fil + jump : '') + '<div class="sh-body">' + (!look ? x3b : (dealH || sets ? '<div class="sh-top' + (dealH ? ' hasd' : '') + '">' + dealH + sets + '</div>' : '') + body) + '</div></div><aside class="sh-side">' + shSideHtml() + '</aside></div></div>'
      + '<div class="sh-ft"><label><input type="checkbox" data-shsnd="1"' + (s.snd ? ' checked' : '') + '> 🔊 골 사운드 · 효과음</label><label title="켜면 산 것과 Y코인이 모든 세이브(새 세이브 포함)에서 같이 쓰여요. 끄면 이 세이브만의 상점이 돼요."><input type="checkbox" data-shall="1"' + (shopShared() ? ' checked' : '') + '> 🔗 모든 세이브에서 같이 쓰기</label><span>모은 ' + CUR.name + ' ' + won(s.earned) + ' · 쓴 것 ' + won(s.spent) + ' · 가상 화폐, 진짜 돈 아님</span></div>';
  }
  var STG_ZONE = { chat: 'chat', nick: 'chat', mascot: 'chat', flag: 'chat', emote: 'chat', entry: 'chat', alert: 'chat', title: 'chat', boost: 'chat', horn: 'chat',
    sb: 'sb', sbst: 'sb', engr: 'sb', goal: 'pitch', pitch: 'pitch', bg: 'bg', rt: 'men', crown: 'men', flow: 'flow', mom: 'wid', q15: 'wid', bmi: 'wid', cframe: 'wid', dbg: 'wid',
    cap: 'cap', voice: 'cap', speech: 'cap', frame: 'cap', gpack: 'cap', gear: 'wid' };
  var STG_KEEP = null, STG_REAL = null;
  var STG_SEL = { chat: '.card.fc', sb: '.mtc-sb', flow: '.mtc-flowrow', men: '.mtc-c-men', wid: '.mtc-flowrow', pitch: '.mtc-sb', bg: '' };
  function stgPost(sg) {
    var R = STG_REAL, box = sg && sg.querySelector('.stg-real'); if (!R || !box) return;
    var fc = box.querySelector('.card.fc'); if (fc) { var t = document.createElement('div'); t.innerHTML = R.chat; var nc = t.firstChild; nc.classList.remove('stg-on'); var tg = nc.querySelector('.stg-tag'); if (tg) tg.remove(); fc.parentNode.replaceChild(nc, fc); }
    var sb = box.querySelector('.mtc-sb'); if (sb) sb.insertAdjacentHTML('beforeend', R.goal);
    var q = R.zone && STG_SEL[R.zone], el = q ? box.querySelector(q) : null;
    if (el) { el.classList.add('stg-on'); el.style.position = el.style.position || 'relative'; el.insertAdjacentHTML('afterbegin', '<em class="stg-tag">👀 ' + esc(R.tag) + '</em>'); setTimeout(function () { try { el.scrollIntoView({ block: 'center' }); } catch (e) { } }, 30); }
  }
  function stgBA() { if (STG_KEEP) { host.SH_PRE = STG_KEEP; STG_KEEP = null; } else if (host.SH_PRE) { STG_KEEP = host.SH_PRE; host.SH_PRE = null; } shApply(); var sg = document.getElementById('ysk-stage'); if (sg) { sg.innerHTML = '<div class="stg-box">' + stgHtml() + '</div>'; stgPost(sg); } }
  function stgLive() { var e = document.querySelector('.mtc-live.full:not(.ysk-stg) .card.fc'); if (!e || !e.offsetWidth || e.closest('.view:not(.on)')) return false; var r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }
  function stgHtml() {
    var SP = host.SH_PRE || STG_KEEP;
    var ks = SP ? Object.keys(SP).filter(function (k) { return k !== '__set'; }) : [], one = ks.length === 1 ? ks[0] : '', set = SP && SP.__set;
    var it = one ? shItem(one, SP[one]) : null, nm = set ? SETS.filter(function (x) { return x[0] === set; })[0][1] : it ? it[1] : '';
    var zone = one ? STG_ZONE[one] || 'chat' : '', on = function (z) { return set ? ' stg-on' : zone === z ? ' stg-on' : ''; };
    var tag = function (z) { return !set && zone === z ? '<em class="stg-tag">👀 ' + esc(shCat(one).name.replace(/^\S+\s/, '')) + '</em>' : ''; };
    var cs = (host.C && host.C.ctx && host.C.ctx.cs) || (Y.myTeamName && Y.state && Y.state.data ? Y.myTeamName(Y.state.data) : '') || '우리 팀', os = '상대 팀';
    var n = function (tier, nick) { return '<b class="fc-n t-' + tier + '" style="color:hsl(' + (nick.length * 47 % 360) + ' 72% 66%)">' + ({ club: '💚 ', vip: '💜 ', king: '👑 ' }[tier] || '') + esc(nick) + '</b>'; };
    var row = function (tier, nick, t) { return '<div class="fc-m">' + n(tier, nick) + ' <span class="fc-t">' + t + '</span></div>'; };
    var em = shEq('emote'), emI = em && em !== 'base' ? shItem('emote', em) : null, en = shEq('entry'), ttl = shTitle();
    var rows = [row('fan', '킥오프알림', '시작부터 분위기 좋네'), row('vip', '홈석시즌권', '오늘 이기면 3연승'), row('fan', '축구는과학', '오늘 경기력 좋다'), row('club', '레이턴사랑37', '가즈아!!! ' + esc(cs) + ' 최고'),
      en && en !== 'base' ? '<div class="fc-m sys ent ent-' + en + '"><span class="fc-t">' + entTxt(en, '💜 열혈팬', '푸른물결') + '</span></div>' : row('vip', '푸른물결', '입장 완료 ㅋㅋ'),
      row('fan', '전술오타쿠', '압박 타이밍 미쳤다'), emI ? '<div class="fc-m">' + n('club', '응원단장') + ' <span class="fc-t">가자' + shEmoHtml([].concat(emI[3])[0]) + '</span></div>' : row('club', '응원단장', '한 골 더!'),
      '<div class="fc-m don"><div class="fc-dh">🎁 ' + n('king', '골든부츠') + ' <em>' + won(30000) + '</em></div><span class="fc-t">감독님 오늘 전술 최고예요</span></div>',
      row('vip', '하이라인', '이대로 끝내자'), row('fan', '원정석직관러', '여기 목 터지게 응원 중'), row('club', '수비형미드', '수비 라인 좋다'), row('fan', '오늘도출근', 'ㅋㅋㅋ 몰래 보는 중'), '<div class="fc-m">' + '<i class="fc-bd me">' + (ttl ? ttl.icon + ' ' + esc(ttl.name) : '감독') + '</i><b class="fc-n st-me">감독</b> <span class="fc-t">집중하자, 아직 안 끝났어</span></div>'];
    var al = shEq('alert'), alH = '<div class="fc-al don yt3 stg-al"><i class="ycn ybig"></i><div><small>💛 골드 후원</small><b>골든부츠</b><em>' + won(30000) + '</em><span>' + (al && al !== 'base' ? '알림 효과 미리보기' : '후원 알림은 이렇게 떠요') + '</span></div></div>';
    var bo = shEq('boost'), bi = bo && bo !== 'base' ? shItem('boost', bo) : null;
    var chat = '<div class="card fc stg-chat' + on('chat') + '">' + tag('chat') + '<div class="fc-hd"><span class="fc-live"><u></u>LIVE</span><b class="fc-ttl">매치데이 채팅</b><span class="fc-vw">👁 ' + (bi ? Math.round(12400 * (+bi[3] || 1)).toLocaleString('ko-KR') : '12,400') + '</span>' + (bi ? '<span class="fc-bo">' + esc(bi[1].split(' ')[0]) + '</span>' : '') + '</div>'
      + '<div class="fc-tabs"><button type="button" class="on">채팅</button><button type="button">' + CUR.name + '</button><button type="button">명장면</button></div>'
      + '<div class="fc-body">' + alH + '<div class="fc-list"><div class="fc-rows">' + rows.join('') + '</div></div></div></div>';
    var sbs = shEq('sbst'), sb = (shCat('sbst') && sbs && sbs !== 'base') ? shSample('sbst', sbs, shItem('sbst', sbs) || []) : shSample('sb', shEq('sb') || 'base', []);
    var men = [['9', '스트라이커', '8.6', 'hi', 1], ['10', '플레이메이커', '7.9', 'hi'], ['8', '미드필더', '7.1', 'mid'], ['4', '센터백', '6.6', 'lo'], ['2', '풀백', '5.9', 'bad']].map(function (p) {
      return '<div class="mtc-man stg-man' + (p[4] ? ' ysk-mvp' : '') + '"><i>' + p[0] + '</i><b>' + p[1] + '</b><span class="rt ' + p[3] + '">' + p[2] + '</span></div>'; }).join('');
    var wid = ['mom', 'q15', 'bmi', 'cframe', 'dbg'].filter(function (c) { return shCat(c); }).map(function (c) { var v = shEq(c), w2 = v && v !== 'base' ? shItem(c, v) : null;
      return '<span class="stg-w' + (one === c ? ' stg-on' : '') + '"><u>' + (w2 ? w2[3] || '✨' : '·') + '</u><small>' + esc(shCat(c).name.replace(/^\S+\s/, '')) + '</small><b>' + (w2 ? esc(w2[1]) : '기본') + '</b></span>'; }).join('');
    var vs = one === 'voice' && VOICE_SAMPLE[SP.voice] ? VOICE_SAMPLE[SP.voice] : one && it && (one === 'speech' || one === 'gpack' || one === 'frame') ? it[1] + ' · 비서가 이 경기에서 이렇게 말해요' : '앞서가요! 이대로 끝까지 밀어붙여요';
    var cap = '<div class="stg-cap' + on('cap') + '">' + tag('cap') + shSample('cap', shEq('cap') || 'base', []).replace('<i></i>', shCapAv(one === 'frame' ? SP.frame : shEq('frame'))).replace('<em>앞서가요!</em>', '<em>' + esc(vs) + '</em>') + '</div>';
    var dk = one && SH_DEMO[one] ? one + '.' + SP[one] : '', price = one ? shPrice(one, SP[one]) : set ? shSetPrice(SETS.filter(function (x) { return x[0] === set; })[0]) : 0, w = shWallet(), own = one && shOwn(one, SP[one]);
    // 2026-12-03 (jacob "이 화면은 뭐야? 우리 경기 중 화면엔 저런 거 없어"): the stage now copies the real screens.
    // ① 야고비 경기 중 화면 (view-game): scoreboard band with the 비서 card, 경기 흐름, then chat | 2D 피치 + 전술 조정 | 지금 평점.
    // ② FM 경기 화면 위: what floats over FM's 3D match (비서 자막 + 숫자 줄 + 팬 채팅 at top left, the goal pop-up in the middle).
    var fmv = !set && (zone === 'cap' || one === 'goal'), mode = fmv ? 'fm' : 'yg';
    var bar = '<div class="stg-bar"><span>👀 미리보기 · <b>' + esc(nm) + '</b><small>' + (fmv ? '🎮 FM 경기 화면 위에 이렇게 떠요 (예시)' : '🖥 야고비 「경기 중」 화면에서 이렇게 보여요 (예시)') + '</small></span><div>'
      + (dk ? '<button type="button" class="ghost" data-shdemo="' + dk + '">' + SH_DEMO[one] + '</button>' : '')
      + (own ? '' : '<button type="button" class="primary" data-shbuy="' + (one ? one + '.' + SP[one] : 'set.' + set) + '"' + (w >= price ? '' : ' disabled') + '>' + (w >= price ? won(price) + ' 사기' : won(price - w) + ' 모자라요') + '</button>')
      + (Y.mcPreview && !fmv ? '<button type="button" class="ghost stg-ba' + (STG_KEEP ? ' on' : '') + '" data-shba="1" title="지금 모습과 입은 모습을 번갈아 봐요">' + (STG_KEEP ? '◀ 지금 모습 (눌러서 입은 모습)' : '▶ 입은 모습 (눌러서 지금 모습)') + '</button>' : '')
      + (!fmv ? shExt('stgbar', one, one ? SP[one] : '') : '') + '<button type="button" class="ghost" data-shback="1">🛍 상점으로</button><button type="button" class="ghost" data-shundo="1">되돌리기</button></div></div>';
    var goal = '<div class="stg-goal">' + shSample('goal', shEq('goal') || 'base', []) + '</div>';
    if (mode === 'fm') {
      var ovFan = ['<b style="color:#f59e0b">킥오프알림</b> 시작부터 분위기 좋네', '<b style="color:#a78bfa">홈석시즌권</b> 오늘 이기면 3연승', '<b style="color:#34d399">레이턴사랑37</b> 가즈아!!!', '<b style="color:#60a5fa">전술오타쿠</b> 압박 타이밍 미쳤다', '<b style="color:#f472b6">하이라인</b> 이대로 끝내자'].map(function (t) { return '<p>' + t + '</p>'; }).join('');
      return bar + '<div class="ysk-stg stg-fm">' + '<div class="stg-3d"><i></i></div>'
        + '<div class="stg-ovp"><div class="stg-cap' + on('cap') + '">' + tag('cap') + shSample('cap', shEq('cap') || 'base', []).replace('<i></i>', shCapAv(one === 'frame' ? SP.frame : shEq('frame'))).replace('<em>앞서가요!</em>', '<em>' + esc(vs) + '</em>') + '</div>'
        + '<div class="stg-ovs"><span>● 71\'</span><span>점유율 <b>57</b> · 43</span><span>슈팅 <b>12</b> · 7</span><span>xG <b>1.84</b> · 0.92</span></div>'
        + '<div class="stg-ovf"><h6>● 팬 채팅 <small>👁 12,400</small></h6>' + ovFan + '</div></div>'
        + '<div class="stg-fmsb"><span class="stg-tm">' + esc(cs) + '</span>' + sb + '<span class="stg-tm">' + os + '</span></div>'
        + '<div class="stg-fmgoal' + on('pitch') + '">' + (one === 'goal' ? tag('pitch') : '') + goal + '</div>'
        + '<p class="stg-note">FM 3D 경기 화면 위에 야고비가 띄우는 것들이에요. 채팅창 · 평점 같은 다른 꾸미기는 야고비 「경기 중」 화면에서 보여요.</p></div>';
    }

    var real = ''; try { real = Y.mcPreview && Y.state && Y.state.data ? Y.mcPreview(Y.state.data) : ''; } catch (e) { real = ''; }
    if (real) { STG_REAL = { chat: chat, goal: goal, zone: set ? '' : zone, tag: one ? shCat(one).name.replace(/^\S+\s/, '') : '' }; return bar.replace('(예시)', '(최근 경기로 보여 줘요)') + '<div class="ysk-stg stg-real">' + real + '</div>'; }
    STG_REAL = null;
    var chips = ['🔒 수비를 잠가라', '⚡ 더 급하게', '🔥 강하게 압박', '🎯 길게 차', '🧱 뒤에서부터 빌드업', '🔁 윙 위치 바꾸기'].map(function (t) { return '<span>' + t + '</span>'; }).join('');
    return bar + '<div class="mtc-live full ysk-stg stg-yg">' + '<div class="stg-bgw' + on('bg') + '">' + shSample('bg', shEq('bg') || 'base', []) + '</div>' + tag('bg')
      + '<div class="stg-band"><div class="stg-sb' + on('sb') + '">' + tag('sb') + '<span class="stg-tm">' + esc(cs) + '</span>' + sb + '<span class="stg-tm">' + os + '</span></div>'
      + '<div class="stg-co"><b>🧢 비서 <small>71\'</small></b><p>' + esc(vs) + '</p></div></div>'
      + '<div class="stg-flow' + on('flow') + '">' + tag('flow') + '<h6>📈 경기 흐름</h6>' + shSample('flow', shEq('flow') || 'base', []) + '</div>'
      + '<div class="stg-cols">' + chat
      + '<div class="stg-mid"><div class="stg-pitch stg-nopitch' + on('pitch') + '">' + tag('pitch') + goal + '</div></div>'
      + '<div class="stg-side"><div class="stg-men' + on('men') + '">' + tag('men') + '<h6>⭐ 지금 평점 <i>● LIVE 71\'</i></h6>' + men + '</div>'
      + (wid ? '<div class="stg-wid' + on('wid') + '">' + tag('wid') + wid + '</div>' : '') + '</div></div></div>';
  }
  function stgPitch() {   // the same field the 2D pitch draws (mod-pitch.js linesSvg), so the pitch skins land on it
    var l = ''; for (var i = 0; i < 10; i++) l += '<rect x="' + (i * 105) + '" y="0" width="105" height="680" class="ypt-stripe' + (i % 2 ? ' o' : '') + '"/>';
    l += '<g class="ypt-ln"><rect x="2" y="2" width="1046" height="676"/><line x1="525" y1="2" x2="525" y2="678"/><circle cx="525" cy="340" r="91.5"/><circle cx="525" cy="340" r="4" class="dot"/><rect x="2" y="138.4" width="165" height="403.2"/><rect x="2" y="248.4" width="55" height="183.2"/><path d="M165,266.9 A91.5,91.5 0 0 1 165,413.1"/><rect x="883" y="138.4" width="165" height="403.2"/><rect x="993" y="248.4" width="55" height="183.2"/><path d="M885,266.9 A91.5,91.5 0 0 0 885,413.1"/></g>';
    var dots = [[6, 50, 1], [22, 22, 1], [20, 42, 1], [20, 60, 1], [22, 80, 1], [40, 35, 1], [42, 62, 1], [55, 50, 1], [66, 25, 1], [70, 72, 1], [78, 48, 1], [94, 50, 0], [80, 30, 0], [76, 58, 0], [84, 68, 0], [64, 40, 0], [62, 60, 0], [58, 78, 0], [50, 22, 0], [46, 48, 0], [36, 70, 0], [30, 50, 0]];
    return '<div class="ypt-field stg-field"><svg class="ypt-lines" viewBox="0 0 1050 680" preserveAspectRatio="none" aria-hidden="true">' + l + '</svg>' + dots.map(function (d) { return '<i class="stg-dot' + (d[2] ? ' us' : '') + '" style="left:' + d[0] + '%;top:' + d[1] + '%"></i>'; }).join('') + '<i class="stg-ball" style="left:73%;top:45%"></i></div>';
  }
  function stgDemo(c, id) {
    var st = document.getElementById('ysk-stage'); if (!st) return false;
    if (c === 'horn') { shSound('h-' + id); return true; }
    if (c === 'alert') { var a = st.querySelector('.stg-al'); if (a) { a.classList.remove('stg-al'); void a.offsetWidth; a.style.animation = 'none'; void a.offsetWidth; a.style.animation = ''; } try { shSound(id); } catch (e) { } setTimeout(function () { var a2 = st.querySelector('.fc-al'); if (a2) a2.classList.add('stg-al'); }, 6500); return true; }
    if (c === 'goal') { var g = st.querySelector('.stg-goal'); if (g) { g.classList.remove('go'); void g.offsetWidth; g.classList.add('go'); var mc = g.closest('.mtc-live.full'); if (mc) { mc.classList.add('ysk-goalnow'); clearTimeout(mc._ygn); mc._ygn = setTimeout(function () { mc.classList.remove('ysk-goalnow'); }, 2600); } } return true; }
    var rows = st.querySelector('.fc-rows'); if (!rows) return false;
    if (c === 'entry') rows.insertAdjacentHTML('beforeend', '<div class="fc-m sys ent ent-' + id + ' fcnew"><span class="fc-t">' + entTxt(id, '👑 VIP', '골든부츠') + '</span></div>');
    else if (c === 'emote') { var it = shItem(c, id); if (!it) return false; [].concat(it[3]).forEach(function (e, k) { rows.insertAdjacentHTML('beforeend', '<div class="fc-m fcnew"><b class="fc-n t-club">💚 ' + ['응원단장', '레이턴사랑37', '하이라인'][k % 3] + '</b> <span class="fc-t">' + (k ? 'ㅋㅋㅋ' : '가자') + shEmoHtml(e) + '</span></div>'); }); }
    else return false;
    while (rows.children.length > 9) rows.removeChild(rows.firstChild); return true;
  }
  function shDraw() {
    var el = document.getElementById('ysk-shop'), pk = document.getElementById('ysk-peek');
    var sg = document.getElementById('ysk-stage');
    var bgx = document.getElementById('ysk-shopbg');
    if (!host.SH_OPEN) { if (el) el.remove(); if (pk) pk.remove(); if (sg) sg.remove(); if (bgx) bgx.remove(); return; }
    if (host.SH_PEEK && bgx) bgx.remove();
    var dthOnly = host.SH_PRE && (host.SH_PRE.dth || host.SH_PRE.ltb) && Object.keys(host.SH_PRE).length === 1;
    if (host.SH_PEEK && dthOnly && !shDraw.went) { shDraw.went = 1; try { var nv = document.querySelector('[data-view="now"]'); if (nv && !document.querySelector('.card.today')) nv.click(); } catch (e) { } if (host.SH_PRE.ltb) setTimeout(function () { try { var lt = document.querySelector('.card.ltable'); if (lt) lt.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { } }, 250); }
    if (!host.SH_PEEK) shDraw.went = 0;
    if (host.SH_PEEK && host.SH_PRE && !dthOnly && !stgLive()) {
      if (el) el.style.display = 'none'; if (pk) pk.remove();
      if (!sg) { sg = document.createElement('div'); sg.id = 'ysk-stage'; document.body.appendChild(sg); }
      var fresh = sg.getAttribute('data-k') !== JSON.stringify(host.SH_PRE); sg.setAttribute('data-k', JSON.stringify(host.SH_PRE)); sg.innerHTML = '<div class="stg-box">' + stgHtml() + '</div>'; stgPost(sg); if (fresh && host.SH_PRE.goal && Object.keys(host.SH_PRE).length === 1) setTimeout(function () { stgDemo('goal', host.SH_PRE.goal); }, 250); return;
    }
    if (sg) sg.remove();
    if (host.SH_PEEK && !host.SH_PRE && !stgLive()) host.SH_PEEK = false;
    if (host.SH_PEEK) {
      if (el) el.style.display = 'none';
      if (!pk) { pk = document.createElement('div'); pk.id = 'ysk-peek'; document.body.appendChild(pk); }
      var ks = host.SH_PRE ? Object.keys(host.SH_PRE).filter(function (k) { return k !== '__set'; }) : [], nm = host.SH_PRE && host.SH_PRE.__set ? SETS.filter(function (x) { return x[0] === host.SH_PRE.__set; })[0][1] : ks.length ? shItem(ks[0], host.SH_PRE[ks[0]])[1] : '';
      var dk = ks.length === 1 && SH_DEMO[ks[0]] ? ks[0] + '.' + host.SH_PRE[ks[0]] : '';
      pk.innerHTML = '<span>👀 <b>' + esc(nm) + '</b> 미리 보는 중</span>' + (dk ? '<button type="button" class="ghost" data-shdemo="' + dk + '">' + SH_DEMO[ks[0]] + '</button>' : '') + '<button type="button" class="primary" data-shback="1">🛍 상점으로</button><button type="button" class="ghost" data-shundo="1">되돌리기</button>'; return;
    }
    if (pk) pk.remove();
    var bg0 = document.getElementById('ysk-shopbg'); if (!bg0) { bg0 = document.createElement('div'); bg0.id = 'ysk-shopbg'; bg0.setAttribute('data-shclose', '1'); document.body.appendChild(bg0); }
    if (!el) { el = document.createElement('div'); el.id = 'ysk-shop'; document.body.appendChild(el); }
    el.style.display = ''; el.classList.toggle('left', !!shDraw.left); el.classList.toggle('s3look', SH_UI.top === 'look');
    var sc = el.querySelector('.sh-body'), top = sc ? sc.scrollTop : 0, qf = document.activeElement && document.activeElement.hasAttribute && (document.activeElement.hasAttribute('data-shq') ? '[data-shq]' : document.activeElement.hasAttribute('data-s3name') ? '[data-s3name]' : '');
    el.innerHTML = shopHtml(); var sc2 = el.querySelector('.sh-body'); if (sc2) sc2.scrollTop = top;
    if (qf) { var qi = el.querySelector(qf); if (qi) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); } }
  }
  function shOpen(on) { if (on) needStyles(); if (on && !IS_OV) try { if (window.YG && YG.loadMod) { YG.loadMod('shoplv'); YG.loadMod('shop3', function () { if (host.SH_OPEN) shDraw(); }); } } catch (e) { } if (!on && host.FC && host.FC.shop && host.FC.shop.gift) { host.FC.shop.gift = 0; fcSave(true); } host.SH_OPEN = on; host.SH_PEEK = false; STG_KEEP = null; if (!on) host.SH_PRE = null; if (on) { try { achCheck(); } catch (e) { } } shApply(); shDraw(); }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-shtop],[data-shwall],[data-fcshop],[data-shretok],[data-shwish],[data-shit],[data-shbuy],[data-shundo],[data-shclose],[data-shset],[data-shside],[data-shcat],[data-shfil],[data-shsort],[data-shpeek],[data-shback],[data-shdemo],[data-shba]') : null; if (!t) return;
    e.preventDefault();
    // another window may be running the room (and saving the fan club): start from what is stored
    if (host.C && host.TIMER && (!leadNow() || host.C.syncAt)) { try { if (Y.state && Y.state.data) fcLoad(Y.state.data); } catch (er) { } }
    var s = shop(); if (!s) return;
    if (t.matches('[data-shwish],[data-shbuy],[data-shit]')) s.rev = Date.now();   // the shop's choices changed here
    if (t.hasAttribute('data-fcshop')) { shOpen(!host.SH_OPEN); return; }
    if (t.hasAttribute('data-shclose')) { shOpen(false); return; }
    if (t.hasAttribute('data-shside')) { shDraw.left = !shDraw.left; shDraw(); return; }
    if (t.hasAttribute('data-shpeek')) { var tk = t.getAttribute('data-shtry'); if (tk) { var tp2 = tk.split('.'); host.SH_PRE = {}; host.SH_PRE[tp2[0]] = tp2[1]; shApply(); } host.SH_PEEK = true; shDraw(); return; }
    if (t.hasAttribute('data-shback')) { host.SH_PEEK = false; shDraw(); return; }
    if (t.hasAttribute('data-shba')) { stgBA(); return; }
    if (STG_KEEP && (t.hasAttribute('data-shback') || t.hasAttribute('data-shundo') || t.hasAttribute('data-shbuy') || t.hasAttribute('data-shdemo'))) { host.SH_PRE = STG_KEEP; STG_KEEP = null; shApply(); }
    if (t.hasAttribute('data-shdemo')) { var dk2 = t.getAttribute('data-shdemo').split('.'); if (dk2[0] === 'sbst') { try { if (Y.goalSound) Y.goalSound(dk2[1]); } catch (e) { } return; } if (document.getElementById('ysk-stage') && stgDemo(dk2[0], dk2[1])) return; if (!host.SH_PEEK && host.SH_PRE && !stgLive() && dk2[0] !== 'horn') { host.SH_PEEK = true; shDraw(); setTimeout(function () { stgDemo(dk2[0], dk2[1]); }, 120); return; } if (shDemo(dk2[0], dk2[1]) && dk2[0] !== 'horn' && !host.SH_PEEK) { host.SH_PEEK = true; shDraw(); } return; }
    if (t.hasAttribute('data-shtop')) { var tp = t.getAttribute('data-shtop'); if (tp === 'mine') { SH_UI.top = 'look'; SH_UI.cat = 'mine'; } else { SH_UI.top = tp; if (tp === 'look' && SH_UI.cat === 'mine') SH_UI.cat = 'all'; } var b1 = document.querySelector('#ysk-shop .sh-body'); if (b1) b1.scrollTop = 0; shDraw(); return; }   // shop-top-v1
    if (t.hasAttribute('data-shwall')) { SH_UI.wornAll = !SH_UI.wornAll; shDraw(); return; }
    if (t.hasAttribute('data-shcat')) { SH_UI.top = 'look'; SH_UI.cat = t.getAttribute('data-shcat'); var b0 = document.querySelector('#ysk-shop .sh-body'); if (b0) b0.scrollTop = 0; shDraw(); return; }
    if (t.hasAttribute('data-shfil')) { SH_UI.fil = t.getAttribute('data-shfil'); shDraw(); return; }
    if (t.hasAttribute('data-shsort')) { SH_UI.sort = t.getAttribute('data-shsort'); shDraw(); return; }
    if (t.hasAttribute('data-shwish')) { var wk = t.getAttribute('data-shwish'); s.wish = s.wish || {}; if (s.wish[wk]) delete s.wish[wk]; else s.wish[wk] = 1; fcSave(true); shDraw(); return; }
    if (t.hasAttribute('data-shretok')) { var rk = t.getAttribute('data-shretok'); rk = /^ret\d$/.test(rk) ? rk : 'ret1'; if (s[rk]) s[rk].seen = 1; fcSave(true); shDraw(); return; }
    if (t.hasAttribute('data-shundo')) { host.SH_PRE = null; host.SH_PEEK = false; shApply(); shDraw(); return; }
    if (t.hasAttribute('data-shset')) {
      var st = SETS.filter(function (x) { return x[0] === t.getAttribute('data-shset'); })[0]; if (!st) return; var p = shSetPrice(st);
      if (!p) { Object.keys(st[2]).forEach(function (c) { s.eq[c] = st[2][c]; }); fcSave(true); host.SH_PRE = null; shApply(); shDraw(); return; }
      host.SH_PRE = { __set: st[0] }; Object.keys(st[2]).forEach(function (c) { host.SH_PRE[c] = st[2][c]; }); shApply(); shDraw(); return;
    }
    var k = (t.getAttribute('data-shit') || t.getAttribute('data-shbuy') || '').split('.'), c = k[0], id = k[1];
    if (t.hasAttribute('data-shit') && c !== 'set') SH_SEL = [c, id];
    if (t.hasAttribute('data-shbuy') && c === 'set') { var st2 = SETS.filter(function (x) { return x[0] === id; })[0], p2 = shSetPrice(st2); if (p2 > shWallet()) return; s.spent += p2; var nb2 = Object.keys(st2[2]).filter(function (cc) { return !shOwn(cc, st2[2][cc]); }), at2 = Date.now(); s.paid = s.paid || {}; Object.keys(st2[2]).forEach(function (cc) { if (nb2.indexOf(cc) >= 0) s.paid[cc + '.' + st2[2][cc]] = [Math.round(p2 / Math.max(1, nb2.length)), at2, st2[0]]; s.own[cc + '.' + st2[2][cc]] = 1; s.eq[cc] = st2[2][cc]; });   /* v522x refund: a set comes back whole */ fcSave(true); host.SH_PRE = null; shApply(); shDraw(); shSound(s.eq.alert); return; }
    var g = shCat(c); if (!g) return;
    if (t.hasAttribute('data-shbuy')) { if (shBuy(c, id)) { host.SH_PRE = null; try { achCheck(); } catch (e) { } if (c === 'alert') shSound(id); if (c === 'horn') shSound('h-' + id); } shApply(); shDraw(); return; }
    if (g.multi) { host.SH_PRE = shOwn(c, id) ? null : (function () { var o = {}; o[c] = id; return o; })(); shDraw(); return; }
    if (shOwn(c, id)) { s.eq[c] = id; fcSave(true); host.SH_PRE = null; if (c === 'alert') shSound(id); if (c === 'horn') shSound('h-' + id); }
    else { host.SH_PRE = {}; host.SH_PRE[c] = id; if (c === 'alert') shSound(id); if (c === 'horn') shSound('h-' + id); }
    shApply(); shDraw();
  });
  document.addEventListener('input', function (e) { var t = e.target; if (!t || !t.hasAttribute || !t.hasAttribute('data-shq')) return; SH_UI.q = t.value; clearTimeout(shDraw.qt); shDraw.qt = setTimeout(shDraw, 160); });
  document.addEventListener('change', function (e) { var t = e.target; if (t && t.hasAttribute && t.hasAttribute('data-shall')) { shopMode(!!t.checked); return; } if (!t || !t.hasAttribute || !t.hasAttribute('data-shsnd')) return; var s = shop(); if (s) { s.rev = Date.now(); s.snd = !!t.checked; fcSave(true); if (s.snd) shSound(s.eq.alert || 'super'); } });
  document.addEventListener('keydown', function (e) { if (host.SH_OPEN && e.key === 'Escape') { if (host.SH_PEEK) { host.SH_PEEK = false; shDraw(); } else shOpen(false); } });
  markStylePosition();
  if (!IS_OV) (function () {
    var K = 'aside .side-tools #shopBtn.ysb';
    var css = K + '{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:flex-start;gap:11px;height:66px;padding:8px 14px;border-radius:12px;border:1px solid var(--uic3_18_1, #ffd76a);color:var(--uic3_19_0, #fff3c4);text-align:left;'
      + 'background:radial-gradient(ellipse at 18% 50%,rgba(255,215,106,.35),transparent 55%),linear-gradient(135deg,#4a3508 0%,#1d1503 52%,#3d2c06 100%);box-shadow:inset 0 0 0 1px rgba(255,240,190,.18),inset 0 -10px 18px rgba(0,0,0,.35),0 4px 16px rgba(255,190,40,.22);transition:filter .15s,transform .15s}'
      + K + ':hover{filter:brightness(1.15);transform:translateY(-1px)}'
      + K + ' .ysb-c{flex:none;width:42px;height:42px;margin:0;filter:drop-shadow(0 0 8px rgba(var(--uic3_17_1r, 255, 200, 60), .7)) drop-shadow(0 2px 2px rgba(0,0,0,.5));animation:ysbSpin 5s ease-in-out infinite}'
      + K + ' .ysb-t{display:flex;flex-direction:column;gap:3px;min-width:0;position:relative;z-index:1}'
      + K + ' .ysb-t b{font-size:15px;font-weight:900;letter-spacing:.02em;white-space:nowrap;background:linear-gradient(180deg,var(--uin39, #fffbe6),var(--uic3_18_1, #ffd76a) 60%,var(--uic3_15_1, #e0a52a));-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 1px 0 rgba(0,0,0,.5))}'
      + K + ' .ysb-t em{font-style:normal;font-size:12px;font-weight:700;color:var(--uic3_19_1, #ffe9a8);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + K + ' .ysb-t em small{font-size:10px;color:var(--uic3_15_1, #c9a54a);margin-left:4px;font-weight:600}'
      + K + ' .ysb-sh{position:absolute;inset:0;pointer-events:none;background:linear-gradient(110deg,transparent 40%,rgba(var(--uin39r, 255, 250, 220), .38) 50%,transparent 60%);background-size:260% 100%;animation:ysbShine 3.6s ease-in-out infinite}'
      + K + ' .ysb-sp{position:absolute;right:12px;top:50%;width:46px;height:46px;margin-top:-23px;pointer-events:none;opacity:.9;background:radial-gradient(circle,#fff 0 1.4px,transparent 2px) 6px 8px/22px 18px,radial-gradient(circle,var(--uic3_19_1, #ffe9a8) 0 1px,transparent 1.6px) 0 0/15px 13px;animation:ysbTw 2.4s ease-in-out infinite alternate}'
      + '@keyframes ysbSpin{0%,70%,100%{transform:rotateY(0)}85%{transform:rotateY(180deg)}}@keyframes ysbShine{0%{background-position:130% 0}60%,100%{background-position:-30% 0}}@keyframes ysbTw{to{opacity:.25;transform:scale(1.15)}}'
      + '@media (max-width:1150px){' + K + '{height:48px;width:44px;padding:0;justify-content:center}' + K + ' .ysb-t,' + K + ' .ysb-sp{display:none}' + K + ' .ysb-c{width:30px;height:30px}}'
      + '@media (prefers-reduced-motion:reduce){' + K + ' .ysb-c,' + K + ' .ysb-sh,' + K + ' .ysb-sp{animation:none}}';
    var st = document.createElement('style'); st.id = 'ysk-sbtn'; st.textContent = css; document.head.appendChild(st);
    function draw() {
      var b = document.getElementById('shopBtn'); if (!b) return;
      if (!b.querySelector('.ysb-c')) { b.classList.add('ysb'); b.innerHTML = '<i class="ycn ysb-c"></i><span class="ysb-t"><b>Y코인 상점</b><em class="ysb-w"></em></span><u class="ysb-sp"></u><u class="ysb-sh"></u>'; }
      var h = '꾸미기 · 자막 · 스코어보드';
      try { fcSync(); if (host.FC) h = wonN(shWallet()) + '<small>Y 보유</small>'; } catch (e) { }
      var e = b.querySelector('.ysb-w'); if (e && e.innerHTML !== h) e.innerHTML = h;
    }
    draw(); setInterval(draw, 2500);
  })();
  markStylePosition();
  window.yagobiCoins = {
    add: function (y, why) { if (noPay() || QUIET) return false; var s = shop(); var amt = Math.max(0, Math.min(200000, Math.round(shPerMatch() * 0.05), Math.round(+y || 0) * 100)); amt = Math.round(amt / CUR.per) * CUR.per; y = amt / CUR.per; if (!s || !y) return false; if (host.C) { host.C.advN = (host.C.advN || 0) + 1; if (host.C.advN > 2) return false; }
      if (host.C) { host.C.alq = host.C.alq || []; host.C.alq.push({ ach: { icon: '📋', name: String(why || '비서 조언 적중'), t: 2, lab: '📋 비서 보너스', pay: amt, txt: '비서 말을 따라서 잘 풀렸어요' }, at: Date.now() }); feed(); } return y; },
    wallet: function () { return Math.round(shWallet() / CUR.per); }
  };
  // Public shop API.
  Y.shop = {
    owns: function (key) { try { fcSync(); } catch (e) { } var p = String(key || '').split(':'); return shOwn(p[0], p[1]); },
    open: function (key) { try { fcSync(); } catch (e) { } var p = String(key || '').split(':'); SH_UI.cat = shCat(p[0]) ? p[0] : 'all'; SH_UI.top = /^(sea|use|big)$/.test(p[0]) ? p[0] : shCat(p[0]) && p[0] !== 'big' ? 'look' : p[0] === 'big' ? 'big' : SH_UI.top || 'sea'; if (SH_UI.cat === 'big') SH_UI.cat = 'all'; SH_UI.fil = 'all'; SH_UI.q = ''; shOpen(true); if (p[1] && shItem(p[0], p[1]) && !shOwn(p[0], p[1]) && !(shSecret(p[0], p[1]) && !shSecOpen(p[0]))) { host.SH_PRE = {}; host.SH_PRE[p[0]] = p[1]; shApply(); shDraw(); } },
    add: function (cat, list) { var g = shCat(cat); if (!g || !list) return; (list || []).forEach(function (x) { if (!x || !x[0] || shItem(cat, x[0])) return; g.items.push([String(x[0]), String(x[1] || x[0]), priceCurve(Math.max(300000, Math.round((+x[2] || 5000) * 100))), x[3] || '📣']); }); if (host.SH_OPEN) shDraw(); },
    wallet: function () { try { fcSync(); } catch (e) { } return Math.round(shWallet() / CUR.per); },   // wallet-v4
    settle: function () { try { fcSync(); } catch (e) { } setShow(true); },
    eq: function (cat) { var v = shEq(cat); return v && v !== 'base' ? v : ''; }   // worn or being tried on; body also gets ysk-<cat>-<id> and a 'yagobi:skins' event
  };
  function fcEnsure() { try { fcSync(); } catch (e) { } try { return !!shop(); } catch (e) { return false; } }
  function cardPut(kind, icon, title, sub) { var s = shop(); if (!s) return; if (host.C) return cardAdd(kind, icon, title, sub); s.cards = s.cards || [];
    var c = { no: (s.cardN = (s.cardN || 0) + 1), kind: kind, icon: icon, title: title, sub: sub || '', quote: '', opp: '', sc: '', min: 0, day: String((Y.state && Y.state.data && Y.state.data.gameDate) || '').slice(0, 10), lines: [] };
    s.cards.unshift(c); if (s.cards.length > 80) s.cards.length = 80; achAdd('card', 1); fcSave(true); }
  Y.shop.__x = { sh4: SH4, quiet: QUIET, econK: ECON_K, retire: RETIRE, potAdd: potAdd, potPay: potPay, demo: shDemo, shop: shop, cat: shCat, item: shItem, own: shOwn, eq: shEq, apply: shApply, draw: shDraw, save: function () { fcSave(true); }, ensure: fcEnsure, won: won, wonN: wonN, wallet: shWallet, perMatch: shPerMatch, price: shPrice, tier: tierFor, secret: shSecret, secOpen: shSecOpen, sets: SETS, SHOP: SHOP, SECRET: SECRET, CUR: CUR, ui: SH_UI, sample: shSample, isOpen: function () { return host.SH_OPEN; }, ov: IS_OV, reqOk: shReqOk, wait: shWait, econ: econCalc, noPay: noPay, hide: SH_HIDE, hideIt: SH_HIDE_IT, paid: function () { return (host.FC && host.FC.paid) || {}; }, ba: function () { stgBA(); }, kept: function () { return !!STG_KEEP; }, pre: function (o) { STG_KEEP = null; host.SH_PRE = o; shApply(); shDraw(); }, peek: function (on) { host.SH_PEEK = !!on; shDraw(); } };
  try { if (window.YG && YG.loadMod) YG.loadMod('shopx'); } catch (e) { }
  Y.ybx_ = { coinEvent:coinEvent, shop: shop, wallet: shWallet, cap: ybCap, chips: ybChips, pay: ybPay, save: function () { fcSave(true); }, merge: function () { try { shMerge(); } catch (e) { } }, C: function () { return host.C; }, sys: function (t, dl) { if (host.C) sys('mod', t, { raw: 1 }, dl || 0); }, won: won, wonN: wonN, cfg: cfg, noPay: noPay, lead: function () { return !((host.TIMER && !host.LEAD) || (IS_OV && !host.LEAD)); }, short: shortName, last: last, nm: ttNm, odd3: ttOdd3, next: ybpNext, nextAny: function (d) { return ((d && d.next) || [])[0] || null; }, games: ybpGames, live: ybpLive, rf: rfAll, dayN: ybpDay, day: ttDay, sea: potCur, cur: CUR, plFans: function () { var L = plGet(); return L && L.m ? Object.keys(L.m) : []; }, bet: function (k, x) { try { return Y.fcBet && Y.fcBet(k, x); } catch (e) { } }, paint: function () { try { paint(); } catch (e) { } }, sync: function () { try { fcSync(); } catch (e) { } }, ck: ttCk, capTx: ybCapTx };
  try { if (QUIET && window.YG && YG.loadMod) YG.loadMod('ybx'); } catch (e) { }
  Y.shop.__x3 = { x3: x3, tg: x3Tg, ck: x3Ck, spend: x3Spend, log: x3Log, USE: USE, SEA: SEA_ED, yy: seaYY, lab: seaLab, mirror: x3Mirror, LV: LV_CATS, buy: shBuy, potDue: potDue, potCur: potCur, has: fcHas, ovp: function () { return OVP_CATS.slice(); }, grp: SH_GRP, hid: shHid, wornHtml: function () { return shWornHtml(); }, potK: POT_K, ready: USE_READY, sync: function () { if (host.C && host.TIMER && (!leadNow() || host.C.syncAt)) { try { if (Y.state && Y.state.data) fcLoad(Y.state.data); } catch (er) { } } try { shMerge(); } catch (e) { } } };
  Y.shop.hist = function () { var s = fcEnsure() && shop(); if (!s) return null; var P = s.paid || {}, buys = Object.keys(P).filter(function (k) { return P[k] && P[k][0] > 0 && P[k][1]; }).sort(function (a, b) { return P[b][1] - P[a][1]; }).slice(0, 10).map(function (k) { var q = k.split('.'), it = shItem(q[0], q.slice(1).join('.')), g = shCat(q[0]); return { at: P[k][1], pr: P[k][0], nm: (g ? String(g.name || '').replace(/^\S+\s+/, '') + ' · ' : '') + (it ? it[1] : q.slice(1).join('.')) }; });   // ycl-v1
    if (s.x3 && s.x3.log) { buys = buys.concat(s.x3.log.filter(function (x) { return x && x.pr > 0; }).map(function (x) { return { at: x.at, pr: x.pr, nm: x.nm }; })).sort(function (a, b) { return b.at - a.at; }).slice(0, 10); }   // 코인샵 3차: 한 번 쓰기 · 다듬기 · 큰 목표 고르기
    return { log: (s.log || []).slice(0, 10), bets: (s.betLog || []).slice(0, 20), ybet: (s.ttLog || []).slice(0, 10), ybS: ttSea(s, potCur()), buys: buys, earned: s.earned || 0, spent: s.spent || 0, wallet: shWallet(), per: CUR.per }; };
  function lvLoad() { try { if (window.YG && YG.loadMod) YG.loadMod('shoplv'); } catch (e) { } }
  function lvNeed() { try { var s = shop(), E = s && s.eq; return !!E && Object.keys(E).some(function (k) { return E[k] && E[k] !== 'base'; }); } catch (e) { return false; } }
  function lvSettled(sc, info) { var X = Y.shop && Y.shop.__ext; if (X && X.settled) { shExt('settled', sc, info); return; } if (IS_OV || !lvNeed() || !(window.YG && YG.loadMod)) return; try { YG.loadMod('shoplv', function () { shExt('settled', sc, info); }); } catch (e) { } }
  if (!IS_OV) setTimeout(function () { if (!lvNeed()) return; if (window.requestIdleCallback) requestIdleCallback(lvLoad, { timeout: 10000 }); else lvLoad(); }, 20000);
  Y.shop.catalog = function () { return SHOP.map(function (g) { var m = String(g.name || '').match(/^(\S+)\s+(.*)$/); return { cat: g.cat, icon: m ? m[1] : '🛍', name: m ? m[2] : g.name, items: (g.items || []).map(function (i) { return { id: i[0], name: i[1], price: Math.round((+i[2] || 0) / CUR.per), own: shOwn(g.cat, i[0]) }; }) }; }); };
  Y.shop.grant = function (n, why) { var s = fcEnsure() && shop(); if (!s || !(n > 0) || noPay()) return 0;   /* replay-v2 */ var raw = Math.round(n * CUR.per); if (QUIET && /카드 레벨업|올해의 순간/.test(why || '')) { potAdd(s, potCur(), Math.round(raw / POT_K)); fcSave(true); return n; }   /* album-v1: card coins wait for the season record reward */ s.earned = (s.earned || 0) + raw; s.xtra = s.xtra || {}; s.xtra[why || '보너스'] = (s.xtra[why || '보너스'] || 0) + raw; fcSave(true); return n; };
  Y.shop.perMatch = function () { try { fcEnsure(); return Math.round(shPerMatch() / CUR.per); } catch (e) { return 0; } };
  Y.shop.addReq = function (cat, list) { var g = shCat(cat); if (!g || !list) return; list.forEach(function (x) { if (!x || !x[0] || shItem(cat, x[0])) return; g.items.push([String(x[0]), String(x[1]), Math.round((+x[2] || 0) * CUR.per), x[3], x[4]]); if (cat === 'flag' && x[5]) FLAG_ST[x[0]] = x[5]; }); if (host.SH_OPEN) shDraw(); };
  Y.shop.give = function (cat, id) { var s = fcEnsure() && shop(); if (!s || !shItem(cat, id) || shOwn(cat, id)) return false; s.own[cat + '.' + id] = 1; fcSave(true); try { shApply(); } catch (e) { } if (host.SH_OPEN) shDraw(); return true; };
  Y.shop.owns = function (cat, id) { try { fcEnsure(); return shOwn(cat, id); } catch (e) { return false; } };
  Y.shop.sndSet = function (v) { try { var s = fcEnsure() && shop(); if (s) { s.rev = Date.now(); s.snd = !!v; fcSave(true); } } catch (e) { } };
  Y.shop.sndOn = function () { try { var s = fcEnsure() && shop(); return !!(s && s.snd); } catch (e) { return false; } };
  Y.shop.achPage = function () { needStyles(); if (!fcEnsure()) return '<p class="empty">Y코인 업적을 읽는 중이에요.</p>'; try { fcV520(); achCheck(); } catch (e) { } return achHtml(); };
  Y.shop.stamps = function (sea) { try { var s = fcEnsure() && shop(), H = s && s.ach && s.ach.hm; return H ? (H[String(sea || '').slice(0, 9)] || []).slice() : []; } catch (e) { return []; } };
  Y.shop.titles = function () { try { if (!fcEnsure()) return []; titleTick(); return titleList(); } catch (e) { return []; } };
  Y.shop.wearTitle = function (id) { var s = fcEnsure() && shop(); if (!s || !shItem('title', id) || !shOwn('title', id)) return false; s.eq = s.eq || {}; s.eq.title = id; s.rev = Date.now(); fcSave(true); try { shApply(); } catch (e) { } wtMirror(); return true; };
  function wtMirror() { try { var d = Y.state && Y.state.data, s = shop(); if (!d || !s || IS_OV) return; var id = (s.eq || {}).title || 'base', it = shItem('title', id), k = 'yagobi.wtitle.' + (d.career || d.club || ''), o = Y.loadJson(k, null) || {};
    if (o.id === id && o.name === (it ? it[1] : '')) return; Y.saveJson(k, { id: id, name: it ? it[1] : '', icon: it ? it[3] : '' }); } catch (e) { } }
  Y.shop.achFresh = function () { try { var s = fcEnsure() && shop(); return s && s.ach ? s.ach.fresh || 0 : 0; } catch (e) { return 0; } };
  Y.shop.nextAch = function () { if (!fcEnsure()) return null; var best = null;
    ACH.forEach(function (a) { if (ACH_CUT[a[0]] || QUIET && QX[a[0]]) return; var lv = achLevel(a); if (lv >= 5) return; var m = a[0] === 'coin' ? 100 : 1, v = achVal(a[0]), nx = a[4][lv] * m, pv = lv ? a[4][lv - 1] * m : 0, p = (v - pv) / Math.max(1, nx - pv);
      if (!best || p > best.p) best = { p: p, icon: a[1], name: a[2], tier: ACH_T[lv + 1][0], left: a[0] === 'coin' ? wonT(nx - v) : achFmt(a, Math.max(1, Math.ceil((nx - v) / m))) }; });
    return best; };
  Y.shop.cardsPage = function () { needStyles(); if (!fcEnsure()) return ''; var L = shop().cards || []; if (!L.length) return cardsStrip(); return '<div class="fcd-grid">' + L.map(function (c) { return cardHtml(c); }).join('') + '</div>'; };
  Y.shop.hidden = function (k) { if (fcEnsure()) achHidden(k); };
  Y.shop.trophy = function (name, comp) { if (!fcEnsure()) return; var s = shop(); s.trc = s.trc || {}; var key = String(comp || '') + '|' + name; if (s.trc[key]) return; s.trc[key] = Date.now(); cardPut('leg', '🏆', String(name || '우승') + ' 우승', String(comp || '') + ' · 트로피룸에 진열'); achHidden('trophy'); try { if (typeof chBump === 'function') chBump(15, '우승'); } catch (e) { } fcSave(true); };
  markStylePosition();
  };
})(window.YG);
