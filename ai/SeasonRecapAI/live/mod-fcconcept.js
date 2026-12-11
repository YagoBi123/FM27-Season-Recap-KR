/* mod-fcconcept.js — 팬 채팅 컨셉 (jacob 12-11 03:40 KST, card "다섯 가지 전부"; 05:21 KST "이미 정해진 것 이번에 들어가는 거"):
   "방송 플랫폼마다 채팅 올라오는 거나 말하는 게 다 다른데 · 컨셉 다르게". 채팅 설정 › 채팅 컨셉:
     ① 스트리머 방 (기본, 이 파일 없이 그대로) ② 글로벌 라이브 ③ 축구 갤러리 ④ 응원석 ⑤ 전술 분석실
   Each concept brings its own nicknames, its own lines per moment, a look for the line (gallery: ip + 추천 수), its own pace and
   a few banners (응원석: 응원단장 콜 · 분석실: 숫자 카드). Generic names only (no platform names or logos), nothing toxic.
   Loaded lazily, only when a concept other than ① is picked (YG.loadMod('fcconcept')).
   fv rule (jacob "10경기 기준 50% 언더"): a concept line is used only when it was not said in this career's last 10 matches, so the
   concept lines never add repeats; when they run out the usual lines fill in. Lines: ≤ 22 characters with a 6-letter name, no
   score / minute / venue assumed unless the moment says it (W/D/L lists, goal, conceded …). */
(function () {
  var Y = window.YG; if (!Y || Y.fcConcept) return;
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function rint(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function hs(s) { var h = 0; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h; }

  var BOOK = {
    global: {
      kick: ['Lets go {c}!!', 'Here we go!!', 'COME ON {c}', '새벽인데 보러 옴 ㅎㅎ', 'Watching from Seoul', 'Hello from Madrid 👋', 'Good luck {c}!', 'vamos {c}', '시차 이겨내고 출석', 'Lets gooo', 'Ready for this one', 'Greetings from Lagos', 'fingers crossed 🤞', 'Allez {c}!', '해외에서 응원 중'],
      idle: ['nice passing', 'solid shape today', 'Anyone from Busan?', 'hi from Toronto', 'great atmosphere', 'love this team', 'come on lads', 'keep the ball', 'patience lads', 'good tempo', '여기 새벽 3시임', '해외에서 보는 중', 'stream is smooth', 'midfield battle', 'enjoying this', 'Hi from Sydney 🇦🇺', 'Up the {c}', 'Who else from Korea?', '오늘 채팅 국적 다양하네', 'greetings from Lima', 'just woke up for this', 'great energy today', 'come onnn', 'This is fun to watch', 'keep pushing', 'press them!', 'subscribed for this', '영어 채팅 많네 ㅎㅎ', 'Learning Korean here', 'ㅋㅋ means lol right?', '화이팅 = fighting!', 'love from Osaka', 'Berlin checking in', 'Lunch break watch', 'big crowd today', 'what a stadium', 'focus lads', 'stay calm', 'we need this', 'believe!', 'cheering from Paris', 'Vietnam fans here 🇻🇳', 'Mexico watching 🇲🇽', 'Nigeria in the house', '반가워요 다들', 'nice build up', 'keep it tight', 'wide play please', 'more shots pls', 'good vibes only', 'come on boys', 'Brazil says hi 🇧🇷', 'Cairo watching', 'from Manila 🇵🇭', 'night shift watch', 'my first match here', 'chat is so fast lol', 'Korean chat is wild', '다들 어디서 봐요?', 'London rain, still in', 'NYC morning coffee ☕', 'Jakarta in the chat', 'Dubai checking in', 'Istanbul here 👋', 'hola desde Lima', 'saludos de Bogotá', 'ciao from Milan', 'Tokyo night owl 🦉', 'Hanoi fan club', 'Auckland, 5am', 'smart football', 'good shape off ball', 'mentality looks good', 'nice and calm', 'play it wide', 'shoot more!', 'keep it simple', 'trust the process', 'so much quality', 'I love this league', 'football is life', 'what a pitch', 'crowd is loud', 'tempo up please', 'careful at the back', 'move it quicker'],
      idleW: ['we are on top', 'keep it up lads', 'loving this', 'dominant', 'this is our day', '이대로만 가자', 'stay focused', 'dont sit back', 'great stuff', 'party in Seoul', 'cruising', 'class today', 'more please', 'enjoy this one'],
      idleD: ['need a goal', 'what a game so far', 'so tense', 'so tight', 'one chance needed', 'come on, push', 'anything can happen', '균형 깨자', 'nervy stuff', 'we can win this', 'keep believing', 'one moment of magic', 'break them down', 'level game'],
      idleL: ['keep believing', 'heads up lads', 'we go again', 'come back time', '아직 몰라', 'never give up', 'stay together', 'one goal changes it', 'we fight on', 'show some fight', 'dont panic', 'still believe'],
      goal: ['GOAL!!!', 'GOOOAL', 'WHAT A FINISH', '{g}!!! 🔥', 'get in!!', 'YES {g}', 'scenes!!', 'take a bow {g}', 'Gooool', 'unbelievable', '{g} you beauty', '골!! 새벽에 소리 지름', 'neighbours woke up', 'Golazo!', 'YESSS', 'clinical', 'from Seoul with love ❤', 'BUUUT!', 'GOL GOL GOL', '{g} 최고', 'cant believe it', 'brilliant', 'ICE COLD {g}', 'what a moment', 'LETS GOOO', 'screaming in Osaka', 'goal! 🎉🎉'],
      conc: ['nooo', 'unlucky', 'heads up', 'come on lads', 'wake up', 'ugh', 'respond now', '아쉽다', 'we go again', 'not ideal', 'regroup', 'stay calm', 'react!', 'its fine, we go', 'hmm', 'shake it off'],
      halfW: ['good half', 'happy at half time', 'more of the same', '전반 좋았다', 'great 45', 'keep it up after', 'tea time, all good ☕'],
      halfD: ['even game so far', 'need more after break', 'tight half', '후반 기대', 'tea time ☕', 'still all to play for'],
      halfL: ['need a reaction', 'big talk needed', 'we can turn it', '후반 반전 가자', 'tea time, regroup', 'fix it at the break'],
      half2: ['second half, go!', 'here we go again', '후반 시작!', 'back on', 'lets finish strong', 'come on, 2nd half'],
      lateW: ['hold on!!', 'see it out', 'nearly there', '조금만 버텨', 'clock please', 'keep calm lads'],
      lateD: ['one chance!!', 'last push', 'go for it', '마지막 한 방', 'all in', 'nervous now'],
      lateL: ['come on, push!', 'everyone forward', 'last chance', 'never give up', '아직 끝 아냐', 'believe'],
      ftW: ['WE WON', 'great win', 'what a result', '승리!! 잘 자요 🌙', 'good night from Seoul', 'love this team', 'job done', 'three points!', 'see you next week', 'proud of the lads'],
      ftD: ['a point is a point', 'fair result', 'okay result', '아쉽지만 승점 1', 'we move on', 'next one'],
      ftL: ['tough one', 'we go again', 'heads up lads', '다음엔 이기자', 'unlucky today', 'still proud'],
      sub: ['fresh legs', 'good change', 'sub time', 'lets see this', 'new energy', '교체 좋다'],
      yelU: ['careful now', 'stay calm', 'keep your head'], yelT: ['yellow for them', 'fair card'],
      redU: ['oh no, red', 'down to 10', 'we can survive'], redT: ['red for them!', 'man advantage!', 'use it now'],
      bigU: ['SO CLOSE', 'how was that not in', '아깝다', 'unlucky!', 'next one goes in'], bigT: ['phew', 'that was close', '살았다', 'wake up at the back']
    },
    gall: {
      kick: ['경기 시작 ㄱㄱ', '오늘 몇 대 몇 예상함?', '선발 보고 왔다', '경기 시작 기념 개추', '오늘 갤 터지겠네', '다들 자리 잡았냐', '실시간 달린다', '킥오프 인증', '오늘은 3점 각?', '갤 출석 체크', '오늘 경기 글 여기서'],
      idle: ['이거 ㄹㅇ임?', 'ㅇㅈ', 'ㄹㅇㅋㅋ', '3줄 요약 좀', '갤러들 다 어디 감', '개추 누르고 감', '분석글 올라오나', '눈팅하다 처음 씀', '흐름 나쁘지 않음', '중원 싸움 볼 만함', '오늘 경기 템포 괜찮네', '갤 분위기 무엇', '실시간 갤 달리는 중', '반박 시 니 말 맞음', '다들 진정하고 보자', '오늘 선발 의외임', '감독 전술 흥미롭네', '전술 글 쓴 사람 나와봐', '이 팀 요즘 폼 어떰?', '고닉들 다 모였네', '유동 많네 오늘', '야간 갤러들 반갑', '이 정도면 볼 만함', '경기력 평타 이상', '짤 만드는 중', '오늘 MOM 누구 줌', '데이터로 보면 어떰', '중계 화질 ㄱㅊ', '갤 서버 버티냐', '퇴근하고 바로 접속', '라인 높이 흥미롭다', '이거 짤 각이다', '오늘 패스 템포 좋음', '내 예상 맞을까', '경기 끝나고 분석글 씀', '다들 몇 점 예상함', 'ㅇㅇ 동의', '그건 아닌 듯', '반박 들어간다', '팩트만 말하자', '이건 인정', '개추 박음', '비추 왜 누름 ㅋㅋ', '이 글 개념글 가나', '저장했다', '첫 줄 공감', '요약 감사', '정리 깔끔하네', '세 줄 요약 ㄱ', '중원 압박 좋다', '측면 공략 각', '세트피스 기대', '빌드업 차분함', '전환 속도 괜찮음', '오늘 경기 수준 높네', '갤 글 리젠 미쳤다', '오늘 눈팅러 많네', '새로고침 무한 반복', '정독 중', '이 갤 텐션 좋다', '뉴비 질문 받아줌', '경기 보며 글 정리 중', '흐름 분석 ㄱ', '개념글 각 잡는 중', '경기 끝나면 평점 글', '추천 누르고 봄', '갤에 짤 올라옴', '여기 분위기 좋다', '오늘 몇 명 접속함', '유동인데 한마디만', '정리글 기다림'],
      idleW: ['이 흐름 좋다 ㄹㅇ', '오늘 경기력 인정', '갤 분위기 축제', '이대로만 가자', '개추 각', '오늘은 칭찬 글 쓴다', '오늘 경기 평점 높게', '이게 우리 팀이지'],
      idleD: ['한 골 싸움 각', '양 팀 다 신중함', '오늘은 평화롭네', '이거 명경기 될 듯', '팽팽하다 ㄹㅇ', '누가 먼저 넣냐', '균형 깨면 이김', '세트피스로 끝날 듯', '갤 조용해짐', '이거 결정력 싸움'],
      idleL: ['침착하게 보자', '반등 각 나온다', '한 골이면 분위기 바뀜', '갤러들 멘탈 잡아', '포기 ㄴㄴ', '아직 모른다 ㄹㅇ', '반전 글 쓰고 싶다'],
      goal: ['골!!!!', '{g} 개추', '{g} 폼 미쳤다', '방금 골 짤 누가 따줘', '이건 개념글 간다', '갤 터졌다', 'ㄹㅇ 미쳤다', '{g} 갤주 등극', '골 장면 저장', '와 이걸 넣네', '이 맛에 갤 한다', '{g} 오늘 MOM', '골 인증', '개추 박고 간다', '방금 거 ㄹㅇ 예술', '{g} 그저 빛', '{c} 갤 축제', '이건 인정할 수밖에', '갤 리젠 폭발', '{g} 짤 저장함'],
      conc: ['아...', '하 실점', '멘탈 잡자', '아쉽다 ㄹㅇ', '다시 간다', '분석글 대기', '빨리 만회하자', '갤 조용해졌다', '정신 차리자', '실점 짤은 ㄴㄴ', '이건 털고 가자'],
      halfW: ['전반 요약: 잘함', '전반 평점 높게 준다', '후반도 이대로', '전반 개추', '하프타임 분석글 씀'],
      halfD: ['전반 요약: 팽팽', '후반에 승부 남', '전반 평타', '하프타임 3줄 요약 ㄱ', '후반 교체 기대'],
      halfL: ['전반 요약: 아쉬움', '후반 반등 가자', '전술 수정 각', '후반 교체 나올 듯', '후반에 갤 살리자'],
      half2: ['후반 시작', '후반 달린다', '후반 갤 오픈', '후반 기대됨', '다들 복귀했냐'],
      lateW: ['조금만 버티자', '잠그자', '끝까지 집중', '승리 글 준비', '시계 빨리 가라'],
      lateD: ['마지막 한 방', '결승골 누가 넣냐', '극장골 각', '집중!!', '1점이라도 챙기자'],
      lateL: ['극장골 가자', '마지막까지 본다', '한 골만', '포기 ㄴㄴ', '끝까지 달린다'],
      ftW: ['승리 인증', '오늘 개념글 확정', '이겼다 ㄹㅇ', '승리 기념 개추', '분석글 쓰러 감', '오늘 MOM 투표 ㄱ', '갤 축제다', '잘 자라 갤러들'],
      ftD: ['무승부 인정', '승점 1 챙김', '아쉽지만 ㄱㅊ', '다음 경기 기대', '경기 총평 씀'],
      ftL: ['다음 경기 보자', '총평 내일 씀', '그래도 응원함', '다음엔 이기자', '멘탈 회복하자'],
      sub: ['교체 타이밍 ㅇㅈ', '교체 개추', '이 교체 어떰?', '새 다리 투입', '교체로 흐름 바뀔 듯'],
      yelU: ['카드 조심', '흥분 ㄴㄴ'], yelT: ['경고 나왔네', '카드 인정'],
      redU: ['퇴장... 버티자', '10명이서 간다'], redT: ['상대 퇴장!', '수적 우위 살리자'],
      bigU: ['아깝다 ㄹㅇ', '다음엔 들어간다'], bigT: ['살았다', '휴', '방금 위험했다', '수비 집중']
    },
    away: {
      kick: ['다 같이 일어나!!', '목 풀었지?', '깃발 올려!!', '응원가 시작!', '북 준비 완료', '오늘도 끝까지 서서', '{c} 가자!!', '박수 준비!', '오늘 응원석 꽉 찼다', '첫 곡부터 크게!', '{CH}'],
      idle: ['둥 둥 둥둥둥', '짝 짝 짝짝짝', '{c}! {c}!', '더 크게!!', '목 쉬어도 간다', '다 같이!!', '응원가 한 번 더', '깃발 흔들어!', '박수!!', '노래 멈추지 마', '오~ {c} 오~', '우리가 {c}다!', '응원석 하나 되자', '목소리 더!!', '북 소리 맞춰!', '머플러 돌려!!', '손뼉 맞춰라', '오른쪽 블록 더 크게', '왼쪽도 따라와!', '앉지 마 다들!', '목 축이고 다시!', '선수들 들리게!', '노래로 밀어 주자', '한 번 더 처음부터', '콜 리더 따라와!', '목 다 나갔다 ㅋㅋ', '응원가 2절 간다', '박자 맞춰!', '깃발 높이!', '우리 노래 들려라', '분위기 살리자!', '응원석 텐션 최고', '심장이 북소리다', '오늘 응원 역대급', '하나 둘 셋 {c}!', '다 같이 점프!', '목청 아끼지 마', '이 노래 좋아', '목 쉰 사람 손 ✋', '끝까지 노래한다', '응원석 불 켜라!', '어깨동무!!', '박수 세 번!', '{CH}', '머플러 들어!', '노래 크게 한 번 더', '여기 소리 제일 커', '북 리듬 좋다', '응원석 꽉 찼어', '다 같이 손 들어!', '응원가 새 곡 간다', '오늘 목 아끼면 반칙', '뒤쪽도 일어나!', '목소리 모아!', '응원 릴레이 간다'],
      idleW: ['이 분위기 그대로!!', '승리의 노래 준비', '응원석 축제다', '더 크게 즐기자', '오늘 우리가 주인공', '노래 멈추지 마!!'],
      idleD: ['한 골만 불러오자!', '목소리로 밀어!', '더 크게 응원!!', '골 부르는 노래!', '응원으로 깨자', '선수들한테 힘 줘!'],
      idleL: ['고개 들어 노래해', '응원은 안 멈춘다', '선수들 힘 실어 줘', '더 크게 버텨!!', '지금이 응원할 때', '우리가 끌고 간다!'],
      goal: ['골!!!! 다 같이!!', '{g}! {g}!!', '응원석 폭발!!', '머플러 돌려!!!', '{g} 이름 불러!!', '골 노래 시작!!', '깃발 흔들어!!!', '목 터져도 좋다!', '이 맛에 응원 온다', '{CH}', '서로 껴안아!!', '골!! 북 더 세게!', '{c} 골!!!', '최고다 {g}!!', '세리머니 따라 해!', '응원석 들썩!!'],
      conc: ['괜찮아 노래해!', '응원 멈추지 마', '고개 들어 {c}!', '다시 노래 시작!', '더 크게 응원!!', '선수들 힘내!!', '우리가 있다!', '박수 쳐 줘!!', '노래로 버텨!'],
      halfW: ['전반 최고였다!', '목 축이고 후반도!', '하프타임 노래 한 곡', '후반도 이대로!'],
      halfD: ['후반 더 크게!', '목 축이고 다시', '하프타임 응원 연습', '후반에 골 부르자'],
      halfL: ['후반은 우리가 민다', '응원 더 크게 간다', '고개 들고 후반!', '선수들 기 살려!'],
      half2: ['후반 시작!! 일어나!', '다시 노래!!', '후반 첫 곡 크게!', '자리 비우지 마!'],
      lateW: ['끝까지 노래해!!', '승리 노래 준비!', '다 같이 버텨!!', '휘슬까지 박수!'],
      lateD: ['마지막 한 골!!', '골 불러오자!!', '목 터지게!!', '끝까지 밀어!!'],
      lateL: ['끝까지 응원!!', '포기는 없다!!', '마지막까지 노래', '골 하나 불러!!'],
      ftW: ['승리의 노래!!', '선수들 박수!!', '오늘 응원 최고', '목 다 나갔다 행복', '다음 경기도 간다', '{c} 승리!!'],
      ftD: ['선수들 수고했다!', '박수 보내 주자', '다음엔 이긴다', '그래도 노래한다'],
      ftL: ['고개 들어 박수!', '다음 경기 또 온다', '응원은 계속된다', '선수들 수고했다'],
      sub: ['새 선수 박수!!', '이름 불러 줘!', '교체 선수 환영!', '힘 실어 주자!'],
      yelU: ['흥분하지 마!', '침착하게!'], yelT: ['경고!', '카드 맞지!'],
      redU: ['10명이어도 노래!', '더 크게 버텨!'], redT: ['수적 우위다!!', '지금 몰아쳐!'],
      bigU: ['아아아 아깝다!!', '다음엔 들어간다!', '계속 노래해!'], bigT: ['휴 살았다!', '수비 박수!', '집중해 {c}!']
    },
    tac: {
      kick: ['오늘 상대 라인 높이부터', '초반 압박 강도 체크', '상대 빌드업 패턴 주목', '우리 전형 어떻게 나올까', '측면 수적 우위 볼 만함', '오늘은 전환 속도가 관건', '세트피스 준비 기대됨', '중원 숫자 싸움 보자'],
      idle: ['하프스페이스 활용 좋다', '라인 간격 잘 유지 중', '상대 압박 트리거 보임', '후방 빌드업 안정적', '오버랩 타이밍 좋음', '세컨볼 회수율 체크', '전환 시 첫 패스 중요', '상대 블록이 내려앉음', '중원 2대1 상황 많음', '역습 대비 잔류 인원 OK', '풀백 위치가 높다', '롱볼 비중 늘어남', '압박 회피 패스 좋다', '박스 안 숫자 부족', '포켓 공간 비어 있다', '센터백 전진 패스 좋음', '상대 수비 간격 벌어짐', '측면 전환 템포 굿', '수비 라인 컨트롤 OK', '공간 침투 타이밍 체크', '빌드업 각도 다양함', '중앙 밀집 수비 상대', '압박 강도 조절 중', '점유보다 위치가 중요', '슈팅 각 만드는 중', '상대 전방 압박 약함', '라인 사이 공 받기 좋다', '측면 1대1 노려 볼 만', '세트피스 높이 우위', '빌드업 실수 줄어듦', '홀딩 위치가 좋다', '박스 근처 패스 정확', '수비 전환 속도 OK', '상대 측면 커버 늦음', '컴팩트하게 유지 중', '공 받은 뒤 첫 동작 좋다', '전진 패스 시도 늘림', '중원 장악 시도 중', '하프라인 압박 효과', '숫자는 거짓말 안 함', 'xG 흐름 보면서 보자', '슈팅 질이 중요하다', '상대 수비 간격 체크', '인버티드 풀백 움직임', '3자 패스 연결 좋다', '스위칭 플레이 굿', '전방 압박 회수 위치', '수비형 미드 커버 OK', '상대 측면 수비 약함', '역할 분담 깔끔', '볼 순환 속도 체크', '공 없는 움직임 좋다', '롱볼 세컨드 대비 OK', '라인 사이 간격 촘촘', '빌드업 탈압박 성공률'],
      idleW: ['리드 상황 운영 좋다', '전술 지시 잘 먹힘', '템포 조절 잘하는 중', '역습 대비 완벽', '라인 유지가 관건', '점유로 시간 쓰는 중', '구조가 안정적이다'],
      idleD: ['균형 깨는 한 수 필요', '측면 과부하 시도 각', '세트피스가 열쇠 될 듯', '교체로 변화 줄 타이밍', '상대 약한 쪽 공략하자', '중원 숫자 하나 더'],
      idleL: ['라인 올릴 타이밍', '공격 숫자 늘려야 함', '측면 크로스 늘리자', '중원 압박 강화 필요', '한 골이면 구도 바뀜', '빌드업 속도 올리자'],
      goal: ['{g} 마무리 깔끔', '득점 장면 복기 각', '이 골로 구도 바뀐다', '{g} 결정력 인정', '{g} 위치 선정 교과서', '빌드업 마무리 깔끔', '이 골은 전술의 승리', '공간 활용 완벽', '{g} 마무리 침착'],
      conc: ['실점 후 첫 5분 중요', '구조 다시 정비하자', '측면 커버 재정비 필요', '실점 장면 복기하자', '수비 블록 다시 세우자', '박스 안 마크 확인 필요'],
      halfW: ['전반 전술 적중', '후반도 같은 구조로', '전반 압박 효율 좋음', '후반엔 템포 조절'],
      halfD: ['후반엔 변화 필요', '측면 공략 늘려 보자', '교체 카드 고민 시점', '후반 첫 10분 중요'],
      halfL: ['후반 구조 변화 필요', '전방 압박 올려 보자', '교체로 숫자 바꾸기', '측면 크로스 늘리자'],
      half2: ['후반 전형 변화 체크', '후반 첫 압박 주목', '교체 효과 보자', '후반 템포 체크'],
      lateW: ['잠그기 운영 들어감', '라인 내리고 역습', '시간 관리 중요', '세트피스 수비 집중'],
      lateD: ['마지막 승부수 타이밍', '측면 크로스 올인', '세트피스 한 방', '공격 숫자 하나 더'],
      lateL: ['총공세 구조로 전환', '센터백도 올라가자', '크로스 빈도 올리자', '박스 안 숫자 늘리기'],
      ftW: ['전술 승리 인정', '데이터도 우리 편', '운영 완벽했다', '오늘 경기 분석 각', '압박 효율 좋았다'],
      ftD: ['결정력이 갈랐다', '구조는 나쁘지 않았다', '보완점 정리해 두자', '데이터상 아쉬운 결과'],
      ftL: ['복기할 장면 많다', '전환 수비 보완 필요', '구조 다시 짜 보자', '데이터로 원인 찾자'],
      sub: ['교체로 전형 변화 예상', '활동량 보강 교체', '측면 속도 보강', '교체 타이밍 적절'],
      yelU: ['카드 관리 필요', '경고 받은 선수 주의'], yelT: ['상대 경고, 1대1 공략'],
      redU: ['10명 블록 재정비', '한 명 적어도 간격 유지'], redT: ['수적 우위 활용', '측면 넓게 쓰자'],
      bigU: ['찬스 질은 좋았다', 'xG 높은 찬스였다', '침투는 완벽했다'], bigT: ['수비 간격 체크', '위험 지역 허용', '전환 수비 집중']
    }
  };

  // ── nicknames: the look of each place (generic, made up) ──
  var GN = ['Jack', 'Tom', 'Rachel', 'Hyun', 'Mateo', 'Lucas', 'Sofia', 'Yuki', 'Kenji', 'Ana', 'Omar', 'Liam', 'Chloe', 'Diego', 'Noah', 'Emma', 'Ravi', 'Lena', 'Marco', 'Aisha', 'Pedro', 'Mia', 'Sam', 'Nina'],
    GC = ['Leeds', 'Busan', 'Seoul', 'Madrid', 'Lagos', 'Osaka', 'Toronto', 'Sydney', 'Lima', 'Berlin', 'Paris', 'Cairo', 'Manila', 'Milan', 'Hanoi', 'Dubai'],
    GK = ['민지', '지훈', '서연', '도윤', '하은', '준서'],
    GL = ['브갤러', '눈팅10년', '갤주후보', '개추요정', '분석글장인', '새벽갤러', '야간근무갤러', '축알못갤러', '정리글러', '3줄요약러', '글삭장인', '퇴근갤러', '점심갤러', '경기갤러', '반박장인', '짤장인', '평점글러', '눈팅러', '첫글러', '새벽유동', '개념글러', '정주행갤러', '스탯갤러', '응원갤러', '분석갤러', '중립갤러', '현장갤러', '중계갤러', '단골갤러', '나는유동'],
    AW = ['B석3열', '북치는형', '깃발맨', '응원가장인', '콜리더', '머플러맨', '서포터즈', '게이트7', 'N블록', '목쉰사람', '응원석붙박이', '드럼라인', '깃발부대', '응원가작곡', '목캔디필수', '박수부대', '시즌권10년', '북채', '어깨동무', '머플러수집가', '콜담당', '응원석막내', '응원석고참', '스탠딩석', '첫줄사수', '노래방장', '현수막팀', '원정러', '응원버스', '점프담당'],
    TC = ['하프스페이스', '라인컨트롤', 'xG연구소', '역습교과서', '포백장인', '전환속도', '압박트리거', '빌드업노트', '세컨볼', '박스투박스', '전술노트', '데이터눈팅', '스카우팅북', '빌드업연구', '압박지도', '공간분석', '라인브레이커', '트랜지션', '중원설계', '롤분석가', '세트피스랩', '숫자로보는축구', '포지셔널', '게겐노트', '하이프레스', '블록수비', '박스점유', '측면과부하', '전술복기', '피치맵'];
  function nick(cc, per, ctx) {
    var c = (ctx && ctx.cs) || '';
    if (cc === 'global') { var r = Math.random(); return r < 0.3 ? rnd(GN) + ' ' + rnd(['K', 'M', 'J', 'P', 'R']) : r < 0.6 ? rnd(GN) + '_' + rnd(GC) : r < 0.8 ? rnd(GK) + ' ' + rnd(GC) : rnd(GN).toLowerCase() + rint(1, 99); }
    if (cc === 'gall') return Math.random() < 0.65 ? 'ㅇㅇ' : rnd(GL) + (Math.random() < 0.4 ? rint(1, 99) : '');
    if (cc === 'away') { var a = rnd(AW); return a === 'B석3열' ? rnd(['A', 'B', 'C', 'E']) + '석' + rint(1, 30) + '열' : a === 'N블록' ? rint(101, 128) + '블록' : a === '게이트7' ? '게이트' + rint(1, 12) : a === '서포터즈' ? '서포터즈' + rint(1, 99) : a + (Math.random() < 0.3 ? rint(1, 9) : ''); }
    if (cc === 'tac') return rnd(TC) + (Math.random() < 0.3 ? rint(1, 99) : '');
    return null;
  }
  // gallery: anonymous ip in grey + 추천 수 on some lines (inline styles: the overlay window draws the same html without this file)
  function deco(cc, x, html) {
    if (cc !== 'gall' || !x || !x.who || x.who.staff) return html;
    var w = x.who, h = hs(w.nick + '|' + (x.id || 0));
    if (!w.ip) w.ip = '(' + rint(100, 223) + '.' + rint(100, 255) + ')';   // one per chatter, so the many ㅇㅇ are told apart
    if (w.nick === 'ㅇㅇ') html = html.replace(/(<b class="fc-n[^>]*>ㅇㅇ<\/b>)/, '$1<i style="font-style:normal;opacity:.55;font-size:.86em;margin-left:3px">' + w.ip + '</i>');
    if (h % 5 < 2) html = html.replace(/<\/div>$/, '<i style="font-style:normal;float:right;opacity:.6;font-size:.82em;margin-left:6px">추 ' + (1 + h % 37) + '</i></div>');
    return html;
  }
  // banners: 응원석 = the capo's call (kick-off, a goal, the last ten minutes, now and then), 분석실 = a numbers card after a goal / at the break
  var CHANT = ['📣 응원단장 · ♪ {c}! {c}! {c}! ♪', '📣 응원단장 · 다 같이 일어나!', '📣 응원단장 · 박수 세 번 시작!', '📣 응원단장 · 응원가 처음부터!', '📣 응원단장 · 머플러 들어!', '📣 응원단장 · 목소리 하나로!'],
    CH_GOAL = ['♪ 오오오 {c} 오오오 ♪', '📣 응원단장 · {g}! {g}! {g}!', '♪ 골 노래 다 같이 ♪'],
    CH_LATE = ['📣 응원단장 · 남은 시간 다 같이 서서!', '📣 응원단장 · 끝까지 노래!'];
  function extra(cc, sit, x, C, sys) {
    try { var now = Date.now(), big = /^(goal|conc|half|kick|late)$/.test(sit); if (!big && now - (C.ccBan || 0) < 90000) return; var sys0 = sys; sys = function (k, t, xx, d) { C.ccBan = now; sys0(k, t, xx, d); };
      if (cc === 'away') {
        if (sit === 'goal') sys('cc-ch', rnd(CH_GOAL), x, 4500);
        else if (sit === 'kick' || (sit === 'half2') || (/^idle/.test(sit) && Math.random() < 0.03)) sys('cc-ch', rnd(CHANT), x, 2500);
        else if (sit === 'late') sys('cc-ch', rnd(CH_LATE), x, 2500);
      } else if (cc === 'tac') {
        if (/^(goal|conc|half)$/.test(sit) || (/^idle/.test(sit) && Math.random() < 0.04)) sys('cc-st', '📊 슈팅 {sh}–{osh} · xG {xg}–{oxg} · 점유 {poss}%', x, sit === 'half' ? 1500 : 6000);
      }
    } catch (e) { }
  }
  var PACE = { global: 1, gall: 1.3, away: 0.85, tac: 1.4 }, SHARE = { global: 0.4, gall: 0.45, away: 0.45, tac: 0.45 };
  function side(C) { var s = (C && C.snap) || {}, g = (s.us || 0) - (s.ts || 0); return g > 0 ? 'W' : g < 0 ? 'L' : 'D'; }
  function pool(cc, sit, C) {
    var B = BOOK[cc]; if (!B) return null; var sd = side(C);
    if (/^idle/.test(sit)) return (B.idle || []).concat(sit === 'idle0' ? [] : B['idle' + (sit === 'idleW' ? 'W' : sit === 'idleL' ? 'L' : sit === 'idleD' ? 'D' : sd)] || []);
    if (sit === 'half' || sit === 'late') return B[sit + sd] || null;
    if (sit === 'hiR' || sit === 'loR') return null;
    return B[sit] || null;
  }
  Y.fcConcept = { ids: ['global', 'gall', 'away', 'tac'], nick: nick, pool: pool, deco: deco, extra: extra, pace: function (cc) { return PACE[cc] || 1; }, share: function (cc) { return SHARE[cc] || 0; }, _book: BOOK };
})();
