// GENERATED from dev/ui642/mod-fclines.source.js by dev/ui642/build.cjs
(function(){
  const syllables={"7":"리","8":"가","#":"다","$":"이","&":"기","'":"자","*":"오","+":"지",",":"늘",";":"한","<":"는",">":"어","@":"하","B":"고","E":"중","I":"면","J":"아","K":"보","L":"반","Q":"골","U":"도","W":"수","Y":"시","Z":"들","^":"에","_":"나","`":"라","b":"서","d":"경","e":"대","f":"좋","i":"은","j":"스","k":"니","l":"음","q":"전","r":"로","t":"장","u":"만","w":"공","y":"원","z":"네"};
  function unpackLines(s){return s.replace(/[!-~]/g,c=>syllables[c]||c).split('|');}
/* 💬 팬 채팅 대사 책 · fv-gen-v1/v2 (FM코리아 '진짜 내 팀 중계 채팅 재밌음 · 다만 똑같은 내용들이 매경기마다 반복';
   jacob 12-11 "최소 2~3경기는 겹치는 게 50% 넘지 않게 · 정말 최소 기준", "5경기 기준이랑 10경기 기준도").
   Loaded when a match starts (with chatlive), never at app start. mod-fanchat.js mixes these lines into the everyday voices'
   pools; fv-mem-v1 there lets lines take turns over the career's last 10 matches.
   Lines are split by what is true right now: the score (W = ahead, D = level, L = behind), home or away, and whether the
   voice is watching at home ('~' lines: only 찐팬 · 시청자). Lines built from this match and season (opponent, last meeting,
   run of results, league table, top scorer, today's men) change by themselves from match to match.
   Tokens as in mod-fanchat.js: {c} {o} {s} (our score-their score) {m} {g} {a} {p} {sh} {osh} {poss} {xg} {oxg}. */
(function () {
  var Y = window.YG; if (!Y || Y.fcLines) return;
  function jo(w, a, b) { w = String(w || ''); var c = w.charCodeAt(w.length - 1); return w + (c >= 0xAC00 && c <= 0xD7A3 ? ((c - 0xAC00) % 28 ? a : b) : b); }
  function last(n) { var p = String(n || '').trim().split(/\s+/); return p[p.length - 1] || ''; }
  function hs(s) { var h = 0; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }

  // ── the everyday fans (찐팬 · 시청자 · 직관러 · 해외팬 · 올드팬 · 응원단장 · 유스덕후) ──
  var FAN = {
    kick: unpackLines("' 8K'B|*,i 느낌 f#|Y작부터 집E|휘슬 불었#|*,U 응y 왔습k#|$번 d& E요@#|*, `인업 마l^ 듦|초L &싸움 E요해|킥*프!! 8'|*, 승점 3 챙&'|선발 Kk까 &e됨|{o} 잡으러 간#|{o}q Y작!|{o} 상er *, 몇 Q?|*, {o} uu치 않#|d& q부터 떨렸l|*, 끝까+ 본#|응y 준비 완료|$번 주 제일 &#린 d&|*,i 깔끔@게 $&'|초L^ ; Q 넣B 8'|*, 분위& 심상치 않l|첫 10분 집E@'|선발 명단 괜찮#|*, 벤치U 든든|*,i #르#|~'7 잡B 앉았#|~알림 뜨'마' 옴|~Y작 q^ 물 ; 잔 함|~퇴근@B 딱 맞춰 옴|~*, 일찍 씻B e&함"),
    idle: unpackLines("*, 패j 템포 괜찮#|Ey 싸움 팽팽@z|측I 계속 열린#|세컨볼 싸움 E요해|빌드업 차분@게|압박 타$밍 K'|상e 왼쪽$ 약해 K임|크rj 각 _온#|코너킥 좀 더 따내'|E거7 ; 번 때려봐|; 번u 뚫7I 된#|역습 조심|세트피j 노려K'|*, 심판 무난@#|파울 좀 많z|저쪽 감독 소7 +르< E|박j 안^ 숫'8 모'`|패j ; 번u 더|슈팅 J끼+ 마|q환$ 빠르#|양쪽 # 조심j럽z|*, d& 템포 빠르#|체력 안배 E인8|뒷w간 노려`|*프사$드 트랩 K소|채팅창 *, 활발함|방금 Z>왔<데 >때요?|*, 첫 채팅입k#|$ 팀 K< 맛^ 산#|주말 내내 $것u &#림|심t 건강^ 안 fi 팀|유k폼 입B K< E|징크j +키< E|앉i '7 안 바꿈 ㅋㅋ|>제 Q 넣< 꿈 꿨l|#l $적Yt &e됨|Y즌 길# 천천히|{o} W비 생각K# 단단|{o} 역습 무섭#|{o} *, 작정@B _왔z|{o} 키퍼 *, f#|{o} 10번 조심해야 함|{c} 응y합k#|{c} 화$팅|순위표 매일 봄|승점 @_@_ 소E|$번 Y즌 목표 달성 8능?|*, MOM 누구 줄까|{m}분인데 벌써 $렇게|Y간 빨7 간#|부상u 없으I 됨|#치+u 말'|감독님 팔짱 끼B K< E|코치진 메모 열심히 함|*, 교체 언제 할까|후L^ 승부 볼 듯|침착@게 8'|흥분@+ 말'|w 소유 E요@#|롱볼 너무 많i데|짧게 짧게 8'|풀백 올`8< 타$밍 봐|센터백 빌드업 차분|미드필더 간격 좁히'|w격W B립됐#|측I W비 뒤 조심|프7킥 키커 누구+|코너 W비 집E|*, 잔디 미끄러워 K임|#Z 침착@게 K'|$ d& @$`$트 몇 분짜7?|E계 해설 *, 괜찮z|관E 소7 f#|*, 바람 많$ 부_|패j 미j 줄$'|터치 @_8 J쉽z|볼 받< 위치 f#|W비 `인 정7@'|; 번 흔ZI 열린#|침투 타$밍 K'|w격 숫' @_ 더|키퍼;테 백패j 무섭#|8운데r 좁혀b 막'|사$드 체인+ ; 번|q방 압박 버티z|상e 미드필더 거칠#|카드 관7 @'|w 뺏&I 바r 압박|역습 _갈 때 숫' 맞추'|세컨볼 줍< 거 E요|측I 1e1 붙여K'|크rjK# 컷백|박j 앞 w간 비었#|W비형 미드 위치 f#|Q키퍼 킥 길#|jr인 빨7 @'|*, 심판 휘슬 빠르z|>드밴티+ 잘 준#|Y간 체크해K'|*, d& 템포 느7#|패j 줄 곳$ 없z|w간 uZ>주< 움직임 f#|*, d& 재밌#|긴t 놓+ 말'|$런 d&< 실W 싸움|{c} 팬Z *, 많$ 왔z|응y8 Z린#|E계 화I fz|q광판 Y간 K< E|감독님 +Y 많$ @z|벤치 몸 푸< 선W 있#|교체 준비@< 듯|물 마Y< 타임|선WZ e화 많$ @z|주t 완t 멋있#|*, y정 응yU 크#|날씨 fJb d&@& f겠#|*, w 잘 굴러8z|E앙 미드 터치 f#|W비 커버 빠르#|*, 득점 _올 것 같l|세트피j 디'인 궁금|프7킥 &회 왔#|코너킥 짧게 @z|$번엔 길게 8z|저 선W Y야 넓#|w +키< 힘 f#|Le q환 f#|헤더 d합 $겼#|태클 깔끔|커버 Z>8< 거 K소|~치킨 Y켰#|~맥주 ; 캔 땄#|~$불 덮B K< E|~회사^b 몰래 봄|~#Z *, 뭐 먹으Ib 봄?|~소파^ 누워b K< E|~동생$랑 같$ K< E|~폰으r K< E|~$>폰 끼B K< E|~방 불 끄B 집E 모드|~`I @_ 끓임|~커피 ; 잔 함"),
    idleUp: unpackLines("*, 실W8 적z|w격 q개 깔끔@#|W비 `인 단단함|선WZ *, 표정 f#|벤치 분위& fJ K임|{c} *, &세 f#|{c} 축구 *, 볼 u@#|$ 감독 축구 fJ|패j 잘 돈#|방금 탈압박 예술|키퍼 빌드업 fl|측I W비 *버래핑 f#|*, 평점 높게 _올 듯|@$`$트 각 _올 듯|우7 팀 요즘 재밌#|선WZ *, 몸 8볍#"),
    idleH: unpackLines("홈 팬Z 목소7 크#|y정석 조용해졌#|{o} y정 팬 많$ 왔z|홈^b< +I 안 된#|*, 홈 관E 꽉 찼#|홈 응y 힘내'"),
    idleA: unpackLines("y정$` 쉽+ 않#|y정석 응y Z린#|상e 홈 관E Y끄럽#|y정 승점 귀@#|y정 팬Z e단@#|y정^b $&I 두 배"),
    idle0: unpackLines("J직 탐색q$z|초L$` 조심j럽#|br 간 K< E|첫 슈팅 누8 먼저?|초L 압박 f#|J직 몸 푸< E|선제Q$ E요@#|초L 10분 잘 버티'|킥*프부터 w 잘 돈#|첫 코너 따냈#|J직 0-0 괜찮J|먼저 넣< 쪽$ $긴#|*, d& 길게 K'|초L 실W 조심|첫 터치 #Z 괜찮z|{o} 생각K# `인 높z|{o} 초L부터 밀B *z|천천히 풀>8'|초L 분위& 괜찮#"),
    idleW: unpackLines("$ 7드 +키'|; Q 더 넣으I 편@#|여유 갖B 8'|쐐&Q 8'|앞bk까 마l$ 편함|흐름 넘겨주+ 마|실점u 안 @I 됨|$eru 끝_`|추8Q 각 K인#|*, 승점 3 냄새 남|w 돌7Ib Y간 쓰'|뒤 조심@B 역습|방심 금+|+금처럼u @'|7드 잡으k까 편@#|순위 올`8< 소7|$&< d& K< 맛|{s} 그er 8'|{o} $제 급해졌#|{o} `인 올`온# 뒷w간|+키< 것U 실력|집E력 유+@'|실점@I 꼬인# 조심|*, $&I &분 최B|{m}분 7드 E 굿|역qu 당@+ 말'|마l 놓&엔 $르#|*, 표정 관7 안 됨 ㅋㅋ|앞bB 있으k 차분히|{o} $제 몰J친# 조심|역습 ; 번$I 끝난#|7드 +키Ib ; 방|$&B 있을 때 더 집E|*, 결과 f겠#|$ 분위& 그er"),
    idleD: unpackLines("; Q$I 된#|균형 깨'|J직 Y간 있#|찬j @_u *I|조급해@+ 말'|br 팽팽@#|+금 흐름 _쁘+ 않l|승부< 후L$#|무승부< 싫#|; 방$ 필요해|세트피j @_u|{s} +루@# ; Q|{o} W비 틈 K인#|{o}U +금 노린# 조심|먼저 넣< 쪽$ 8져감|w격WZ 힘내`|슈팅 좀 더 때7'|패ju @+ 말B 슛|측I^b 뚫>K'|E앙 너무 막혀 있#|교체 카드 쓸 타$밍?|*, 승부 >렵#|무승부U _쁘진 않i데|$길 W 있< d&#|J깝게 안 Z>8z|{m}분인데 J직 동점|동점$I J쉽#|; Q 싸움$#|실W@< 쪽$ 진#|밸런j 잘 맞< d&"),
    idleL: unpackLines("J직 안 끝났#|포& 금+|천천히 따`8'|실점i 잊'|흐름 #Y 8져*'|`인 올7'|w격 숫' ,7'|분위& 바꿔야 함|교체r 흔Z>K'|{o};테 +I 안 된#|{o} *, 운 fz|{o} W비 +치< E|선WZ 힘내`|응y 더 크게|역q 드`마 8'|+B 있>U 응y;#|*, 꼬였# 그래U|침착@게 ; Q씩|$er 끝_I 너무 J쉽#|마+막까+ 본#|답답@+u 믿<#|w격 q개 빨7 @'|측I부터 흔Z'|세트피jr`U ; Q|{o} $제 Y간 끈#|B개 숙$+ 말'|; 번u Z>8I 분위& 바뀐#|b두르+ 말B ; Q"),
    goal: unpackLines("Q!!!!|Z>갔#!!|와 미쳤#|{g} 해냈#|{g} 사랑;#|{g} $름 외쳐|{g} *, 주인w|$게 축구+|소7 질렀#|방금 Q 뭐임|마무7 깔끔|패j 줄 때 알J봤#|{a} 패j 미쳤#|{a} U움 f았#|키퍼 손U 못 씀|{s}!!!|{m}분 Q!!|{o} 키퍼 얼l|{o} W비 무너졌#|드디> Z>갔#|&#7던 Q|$ 맛^ 본#|심t 뛴#|{g} 세7머k f#|팀 q체8 달려간#|벤치 # 뛰쳐_옴|감독님U 주먹 쥠|E계 #Y K여줘|느린 화I으r 또 K'|@$`$트 확정|{g} 몇 호Q$+?|{g} 폼 올`왔#|침착@게 넣z|집E력 e박|팀 Q$# 팀 Q|연습; er _왔#|분위& 탔#|$제 Y작$#|{c} {c} {c}!!|와 소름|{g}!! {g}!!|$ Q *래 &억남|Q 냄새 _더k|{g} 믿B 있었#|역Y {g}|{g} 클래j|Q 넣B 표정 봐|$런 Q$ KB 싶었#|{g} *, 날$#"),
    conc: unpackLines("J...|먹혔#|왜 저& 비> 있었+|W비 집E|실점i 잊'|#Y @'|{o};테 먹혔z|{m}분 실점 J프#|키퍼 탓 J님|저건 막& 힘Z#|마크 놓쳤#|`인 무너졌#|세트피j W비 연습 좀|괜찮J J직 Y간 있>|B개 Z'|바r 따`8'|실점 후 5분 조심|{s} J직 모른#|@필 +금|집E력 떨>졌#|W비 숫' 모'랐#|*프사$드 J님?|$러I 꼬$<데|;숨 _온#|괜찮# 괜찮#|바r 갚J주'|실점 빨7 털'|$건 상e8 잘했#|; 번 실W^ 먹히z|W비 #Y 정7|#l w격^ 갚'"),
    half: unpackLines("qL 끝|qL 총평 해K'|후L$ 진짜#|qL {s} 마무7|@프타임 물 마YB 옴|qL MOMi 누구?|감독님 `커룸 연설 &e|후L 교체 있을까|qL 슈팅 몇 개였+|후L Y작 q^ 응y ; 번|qL^ 체력 많$ 썼#|잠깐 j트레칭|~@프타임 화t실 #녀옴|~간식 7필함"),
    halfW: unpackLines("qL 괜찮았#|$er 후LU|앞선 채r 끝_b #행|후L^ ; Q 더|qL d&력 f았#|{o} qL^ 힘Z었을 듯"),
    halfD: unpackLines("후L^ 승부 K'|qLi 팽팽했#|후L엔 ; Q 넣'|{o} qL^ 잘 버텼z|후L^ 몰J치'"),
    halfL: unpackLines("qL J쉬웠#|후L^ 바꿔야 함|후L^ 뒤집'|`커룸^b 정신 차7'|qLi 잊'|후L 45분 남았#"),
    half2: unpackLines("후L Y작|후L 8'|#Y 집E|후L 첫 5분 E요|후LU 응y 갑k#|45분 남았#|후L 킥*프!|`커룸^b 무슨 말 했을까|~'7 #Y 앉l"),
    half2W: unpackLines("후LU $er|7드 +키Ib 8'|후L엔 쐐&Q"),
    half2D: unpackLines("후Li 우7 Y간|후L^ 승부 K'|후L엔 ; Q"),
    half2L: unpackLines("후L^ 뒤집'|후L엔 달`야 ;#|따`8' 후L"),
    late: unpackLines("집E!!|끝까+|추8Y간 몇 분?|심t 쫄깃|손톱 # 물>뜯l|못 K겠#|&U E|{m}분$#|마+막 5분 집E|Y계u KB 있l|*, 진짜 길#|~눈 감B 듣< E"),
    lateW: unpackLines("버텨`|$er 끝내'|휘슬 불>줘|Y간 끌'|w +키'|마+막까+ W비|조금u 더 버티'|제발 그er"),
    lateD: unpackLines("마+막 w격|세트피j @_u|`j트 찬j|; Qu 제발|$&' 끝까+|비&& J쉽#"),
    lateL: unpackLines("; Qu|마+막 w격 8'|키퍼까+ 올`8_?|`j트 찬j|포& 금+|세트피j @_u|제발 ; 번u"),
    bigU: unpackLines("J 그걸!!|J깝# 진짜|Z>간 줄 알았#|키퍼 손^ 걸렸z|; 뼘 차$|#l엔 Z>간#|찬j 계속 온#|각U8 없었#|슈팅 f았#|머7 감싸쥠|{o} 키퍼 *, 왜 저래|Q 냄새 난#|조금u 낮았으I|J쉽# J쉬워|#l 거 Z>간#"),
    bigT: unpackLines("살았#|휴...|키퍼 B마워|심t 떨>질 뻔|W비 집E@'|방금 위험했#|저걸 막z|{o} 날렸# ㅋㅋ|운 f았#|; 번 더 *I 위험|`인 정7@'|키퍼 *, 미쳤#|식i땀 났#"),
    sub: unpackLines("교체 Z>간#|{p} Z>온#|{p} 해결해줘|교체 타$밍 f#|신선; #7 필요했#|{p} &e;#|fi 교체|교체r 분위& 바꾸'|{p} *, ; 건 해`|$ 교체 찬성|감독님 승부W|벤치 'y 든든|{p} 몸 풀더k Z>8z"),
    hiR: unpackLines("{p} *, f#|{p} 평점 잘 _*겠#|{p} *, MOM 각|{p} 클래j K여줌|{p} *, +치+U 않z|{p} 박W|{p} 폼 미쳤l|{p} 재계약 해줘|{p} 없으I >쩔 뻔"),
    loR: unpackLines("{p} *, 좀 무겁#|{p} 힘내`|{p} *, 안 풀7z|{p} #l엔 잘@겠+|{p} & 살려주'"),
    ftW: unpackLines("$겼#!!|승점 3 챙김|*, d& 최B|WB했# 선WZ|{s} 승7!|{o} 잡았#|*, MOM 투표@'|순위표 확인@러 간#|감독님 최B|$ 맛^ 응y;#|#l d&U $렇게|선WZ 박W 받을 u함|{c} 승7!!|d&력U 결과U 굿|*, 완벽했#|~&분 f게 잔#|~@$`$트 #Y K러 감|~내일 출근 8볍#|~$긴 날i 잠$ 안 옴"),
    ftD: unpackLines("비겼z|승점 1|J쉽#|그래U 안 진 게 >디|#l엔 $&'|{s} 무승부|찬j 놓친 게 J쉽#|무승부U 승점$#|*,i 여&까+|끝까+ 잘 싸웠#|마무7u 됐으I"),
    ftL: unpackLines("졌#...|WB했> 선WZ|#l d& $&'|*,i 잊'|{o};테 졌z|{s} 패배|분석@B #Y|B개 숙$+ 마|그래U 응y;#|*, 꼬였#|$런 날U 있#|#l엔 갚J주'|Y즌 길#|~잠 안 *겠#|~@$`$트 안 볼래"),
    yelU: unpackLines("카드 조심|$제 조심해야 함|dB @_ 받l|심판 엄격@z"), yelT: unpackLines("{o} dB|저건 dB+|{o} 거칠#"),
    redU: unpackLines("퇴t$`k|10명으r 버텨야 함|$제 더 뛰'|W적 열세 힘내`"), redT: unpackLines("{o} 퇴t!|W적 우위 살7'|; 명 많# 8'"),
    domU: unpackLines("w 우78 # 8짐|계속 두드린#|@프코트 게임 E|{o} '& 진영^ 갇힘|언젠8 Z>간#"),
    domT: unpackLines("w을 못 잡z|계속 밀린#|버티< E|{o};테 주U권 넘>감|역습 ; 방 노7'")
  };
  // ── voices with their own way of talking ──
  var TONE = {
    joke: { idle: unpackLines("`I 불>b #Y 끓임|B양$8 7모컨 밟l|$ d& K# 택배 놓침|엄마8 축구 그u K래|내 주식K# $ 팀$ 낫#|방금 화t실 갔# 왔<데 뭐 놓침?|내 FM 감독 커7>K# 낫#|심판 *, 안d 두B 옴|채팅 빨`b 못 따`감|우7 집 강J+U 봄|응y@# 목 쉼"),
      goal: unpackLines("소7 질러b $웃$ 벽 침|B양$ 놀`b 숨l|방금 의'^b 떨>짐"), conc: ['리모컨 던질 뻔'], ftW: ['오늘 야식은 승리의 맛'], ftL: ['오늘 야식은 쓰다'] },
    doom: { idle: unpackLines("불안@# 불안해|$러# ; Q 먹<#|f을 때 조심해야 함|저번^U $랬#8|느낌$ 좀 쎄@#|방심@< 순간 끝"),
      goal: unpackLines("f긴 ;데 J직 몰`|; Qr< 불안"), idleW: ['역전당하는 꿈 꿨음'], ftW: ['이긴 거 맞지?'] },
    stat: { idle: unpackLines("슈팅 W< {sh} e {osh}|점유율 {poss}%|xG {xg} e {oxg}|{pos}위 승점 계산 E|*, 슈팅 {sh}개째|상e 슈팅 {osh}개|&e득점 {xg} 찍힘|{m}분 &준 점유 {poss}%|$ 페$jI 슈팅 더 _옴|*, &록 꼼꼼히 K< E"), goal: ['이번 시즌 득점 하나 추가'], ftL: ['기록 다시 봐야겠다'] },
    tac: { idle: unpackLines("풀백 높$ f#|미드 간격 좁히'|@프j페$j 비었#|q방 압박 조금u 더|롱볼K# 짧게|측I 2e1 노7'|W비형 미드 위치 fl"),
      conc: ['라인 간격 벌어졌다', '세컨볼 대비 부족'], half: unpackLines("후L엔 측I w략|q형 바꿀 타$밍") },
    newb: { idle: unpackLines("저 노란 옷 입i 사람 심판?|왜 w을 뒤r 줘요?|$ 팀 몇 위예요?|jr인i 누8 던져요?|저 선W $름$ 뭐예요?"),
      goal: unpackLines("방금 Z>간 거죠??|Q$# Q!!") },
    caster: { idle: unpackLines("Ey 싸움$ 치열합k#|양 팀 모두 신E합k#|측I w략$ 계속됩k#|{o}의 역습$ 날카롭습k#|{m}분 +_B 있습k#|{c} #Y w격 q개합k#|w$ #Y Ey으r 갑k#|양 팀 숨 B르& Z>갑k#"), half2: unpackLines("후L Y작됐습k#|' 후L 갑k#"),
      goal: unpackLines("{g}! Q입k#!|{m}분 Q입k#!"), half: ['전반전 종료입니다'], ftW: ['{c}의 승리로 끝납니다'] },
    fmer: { idle: unpackLines("FM$었으I +금 q술 바꿈|$거 FM 매치엔진 그 tI|훈련 강U 낮췄_|팀 토크 잘 먹혔_ 봄"),
      goal: unpackLines("FM @$`$트 각|$ d& 따r 저t해야 함") },
    xfer: { idle: unpackLines("{o} 10번 영입@'|겨울^ W비 K강 필요|재계약 소식 언제?"), ftW: ['이 멤버 지키자'] },
    prophet: { idle: ['코너킥에서 골 나올 듯'], kick: ['오늘 2-1 예상'] },
    old: { idle: unpackLines("옛날 생각 _z|예q 홈구t 그립#|$ 팀 20년 봤#|그때 그 Y절 같#"), goal: unpackLines("$런 Q *랜u$#"), ftW: ['오래 응원한 보람'] },
    live: { idle: unpackLines("응y석 +금 난7|여& 노래 # 같$ 부름|q광판 점W KB 있l|j탠드 진동 느껴짐|d&t 매점 줄 김"), goal: unpackLines("옆 사람$랑 @$파$브|d&t Z썩") },
    // 상대 팬 (rival): our goal = their pain, our concede = their joy; teasing without insults
    rival: { kick: unpackLines("{o} 응y 왔습k#|*,i 우78 $긴#|{c} *, 쉽+ 않을걸|{o} 팬 출석|승점 3i 우7 거"),
      idle: unpackLines("{o} *, 잘 버티z|{c} 별거 없z|우7 쪽 응y Z7냐|{o} *, W비 단단|{c} w격 무뎌 K임|여& {o} 팬 좀 있>요|{o} 역습 ; 방$I 됨|우7 미드 *, f#|{c} 키퍼 바쁘겠z|*, {o} 분위& fl|조용히 응y E ㅋㅋ|{o} 10번 K러 옴"),
      goal: unpackLines("J 저걸 넣z|$건 인정|J직 안 끝났#|; Q 갖B 그러냐|{o} 정신 차7'"),
      conc: unpackLines("{o} Q!!|봤냐 ㅋㅋ|{OCH}!!|$게 {o} 축구|분위& 넘>왔#"),
      ftW: unpackLines("인정합k# 잘했z|*,i 졌# ㅠ|#l엔 안 진#"), ftL: unpackLines("{o} 승7!!|잘 먹B 갑k#|*, e성w"), ftD: ['승점 1 가져갑니다', '비긴 게 어디야'] },
    // 분탕 (troll): only in 보통·매운맛 (mod-fanchat drops harsh lines in 순한맛)
    troll: { idle: unpackLines("*,U 노잼각|$ d& 끝까+ K< 사람?|_u 졸림?|패ju 돌7z ㅋㅋ|슈팅 좀 해` ㅋㅋ|*, w격 >디 감|$ 팀 y래 $럼?|해설$ 더 재밌l|Q 언제 _옴?|잠 깨< tI @_u"), goal: unpackLines("소 뒷걸l질 Q ㅋㅋ|$걸 Z>8z ㅋㅋ|운빨 Q 인정"),
      conc: unpackLines("예상했# ㅋㅋ|역Y_ ㅋㅋ|*, 쉽+ 않z ㅋㅋ"), ftW: ['오늘은 봐준다'], ftL: ['예상 적중 ㅋㅋ'] },
    abroad: { idle: unpackLines("Y차 적응 포&|해외^b K< E|여& +금 J침$#|출근 q^ K< E"), goal: ['새벽에 소리 지름 죄송'] }
  };
  // fv-gen-v3 (jacob 12-11 "10경기 기준 50% 언더는 가야해 · 최소 기준"): about twice the lines, merged into FAN / TONE
  var MORE = {
    idle: unpackLines("*, wW 간격 괜찮#|상e 압박 피@< 거 f#|; 번 템포 죽$'|볼 소유 Y간 길게|$번 w격 &e|fi 위치^b 프7킥|페널티박j 근처 조심|상e W비 `인 높#|롱패j ; 번 노려볼 u|w간 K$I 바r 슛|Ey^b ; 번u 끊'|j위칭 플레$ f#|$번엔 왼쪽으r|*른쪽 계속 두드린#|w격 루트 #양@#|W비 q환 빨`졌#|d합^b 밀7+ 말'|방금 커버 f았#|; 박' 빨7 주'|받< 사람 움직임 f#|패j 길$ 조절 fz|Q키퍼 위치 높#|흐름 K' 흐름|$번 d& 재밌게 흘러간#|w @_^ 집E|상e 코너 막J내'|역습 막< 파울 f았#|압박 풀려B @z|사$드`인 근처 싸움|@프`인 넘>8< 속U|q방^b w 잡J줘야 함|타겟맨 ; 번 써K'|컷백 w간 있#|$번 세트피j &e|W비 ; 명 더 붙'|상e 측I 빠르#|L칙 유U 잘;#|태클 타$밍 f#|$ Y간e 집E|*, 심판 판정 일관적|볼K$ 빠르z ㅋㅋ|w$ *, 잘 튄#|q술 변화 있을까|벤치 +Y Z>간#|주t 소7 +르< E|w격진 호흡 f#|$번 w격 마무7u|상e W비 숫' 많#|;쪽으r 몰B Ler|키패j @_u|박j 침투 f#|*, E거7 각 _온#|왼발 슈팅 각 K인#|상e 실W 노7'|w 뺏으I 바r 앞으r|압박 강U 올`갔#|`인 끌>올렸#|Q키퍼 *, 바쁘#|물 마YB #Y|jr인 길게 던+z|선WZ 소통 잘;#|wE볼 # 따낸#|*, 측I 크rj 많#|$번 tI J깝#|방향 q환 f#|침착@게 돌7z|*, q진 패j 많#|뒤r 돌7< 것U q략|$번엔 짧게 8<구_|{o} *, 거칠#|{o} W비 `인 내려감|{o} w격W 빠르#|{o} 미드필더 f#|{o} 세트피j 조심|{o} *, 집E력 fz|{c} *, 측I f#|{c} q방 압박 괜찮#|{c} *, 패j 잘 돈#|{c} w격 숫' 많#|~과' 뜯었#|~물 떠옴|~불 끄B 몰입|~동생$ 옆^b Y끄러움|~창문 열B K< E|~밥 먹으Ib K< E"),
    idleW: unpackLines("앞b< 날i Y간$ 느7#|W비 블록 단단|Ey t악 E|W비 조율 잘 되z|; Qu 더 8'|$길 때 더 조심|7드 잡B 여유 있z|*, 결과 &e된#|승7 냄새 솔솔|조금u 더 집E|$er 끝_I f겠#|상e8 올`온# 역습 각|w 돌7Ib Y간|마+막까+ 7드 +키'|쐐& 넣' 쐐&|앞bk까 응yU 신난#|W비 집E 유+|7드 상황 침착@게|역qi 없#|+키Ib 노7'|$ 흐름 f#|앞b<데U w격적$z|*,i 웃으Ib 잔#|d& 잘 풀린#|실Wu 안 @I 된#"),
    idleD: unpackLines("; Q$ 그립#|J직 결판 안 났#|먼저 넣' 먼저|*, 승부 길#|$번 찬j^ 넣'|동점^b 침착@게|Q @_I 분위& 바뀜|상eU 노7B 있#|무승부r 끝_I J쉬움|; 방 있# 우7|집E력 싸움$#|Q 냄새 _<데|교체r 승부 K'|세트피j^b @_u|E거7 ; 방 8'|측I 크rjr 노7'|팽팽; 게 더 떨린#|*, d& 쫄깃@#|조금u 더 밀>붙$'|; Q 차 싸움 될 듯|동점 깨< 사람 누구?|*, 영웅 _와`|결승Q 주인w &#림"),
    idleL: unpackLines("끝까+ 응y;#|; Q 따`8'|J직 할 W 있#|조급@+ 말B @_씩|w격 템포 올7'|응y 소7 더 크게|$er< 못 끝낸#|Lq &e;#|교체 카드 &e|실점 잊B #Y|$번 w격 집E|분위& 바꿀 ; 방|*, 쉽+ 않z|그래U 믿<#|끝날 때까+ 끝난 게 Jk#|Q @_I 바뀐#|세트피j 노7'|상e +친# 조금u|우7 팀 저력 K여줘|버티Ib ; 방|흐름 8져*'"),
    idle0: unpackLines("몸싸움 치열@#|초L부터 템포 빠르#|초L 점유 우7 쪽|첫 슈팅 &#림|*, Y작 f#|br `인 높#|초L 집E f#|처l부터 압박@z|첫 찬j 언제 *_|초L 실W 없$ 8'|선WZ 몸 8볍#|초L 분위& 탐색"),
    goal: unpackLines("넣었# 넣었#|와 진짜 Z>갔#|$거+ $거야|&#렸# $ Q|드디> 터졌#|{g} B마워|{g} 최B#|Q tI #Y KB 싶#|$ Qr 분위& 탔#|선WZ # 같$ 뛰>감|감독님 웃<#|벤치 축제|관E석 난7|{s} 됐#!!|{m}분^ 터졌#|{a} >Y f았#|*, $ Q @_r 행복|심t$ 쿵|Q 세7머k 봤냐|{g} *, 최B 평점 각|와 키퍼 못 막<#|침착함 미쳤#|$ Q 잊+ 못함|팀$ u든 Q$#|Q!! Q!! Q!!"),
    conc: unpackLines("J 그걸 주z|실점 J깝#|바r L격@'|W비 정비@B 8'|실점해U 괜찮J|J직 끝난 거 J님|*, W비 좀 흔Z린#|상e ; 번^ 넣z|$건 상e8 잘 찼#|#Y 집E@'|B개 숙$+ 마|J쉬운 실점"),
    half: unpackLines("qL 45분 금방 갔#|@프타임 분석 Z>간#|qL d&력 몇 점?|후L &e된#|감독님 무슨 말 할까|잠깐 쉬'"),
    halfW: unpackLines("qL 결과 u족|앞선 채r @프타임|후LU $렇게u|qL W비 f았#|7드 잡B 쉰#|fi qL$었#"),
    halfD: unpackLines("qLi 팽팽; 균형|후L^ 승부 갈린#|qL J쉬움 남<#|후L^ 터+'|qL 잘 버텼#|후Li 우7 거"),
    halfL: unpackLines("후L^ 달`져야 ;#|`커룸 분위& 걱정|후L 교체 &e|qLi 상e8 f았#|후L Y작부터 몰J치'|J직 45분"),
    half2: unpackLines("후L 휘슬|#Y 8K'|후L 첫 w격 &e|후L엔 몰J치'|' 후Lq|후L 집E!"),
    half2W: unpackLines("7드 +키며 후L|후L 실점u 조심|후L^U ; Q"), half2D: unpackLines("후L^ 결판|후L 먼저 넣'|후Li 달`야 ;#"), half2L: unpackLines("후L엔 뒤집'|후L 첫 Q$ E요"),
    late: unpackLines("Y간 얼마_ 남았+|막판 집E|숨 막힌#|마+막까+ 응y|끝까+ 간#|손^ 땀|긴t된# 진짜|$제 정말 막바+"),
    lateW: unpackLines("몇 분u 버티'|w *래 갖B 있'|휘슬 제발|실점u 안 @I 된#|마+막 W비 집E|버텨 버텨"),
    lateD: unpackLines("결승Q 8'|마+막^ ; 방|J직 &회 있#|세트피j ; 번u|극tQ 8'"),
    lateL: unpackLines("; Q 8'|극tQ 제발|마+막 ; 번|끝까+ w격|포&@+ 마"),
    bigU: unpackLines("와 J깝#|Z>8` 했<데|Q키퍼 선방 인정|Qe 위r 살짝|; 끗 차$|$건 넣었>야|#l엔 꼭|거의 Z>갈 뻔|슈팅 각U f았<데|키퍼 손 끝^ 걸림|J쉬움 그 '체|찬j 계속 u든#|Q Z>갈 것 같#|와 심t 철렁|$번엔 Z>갈 줄|타$밍 f았<데|W비 몸 맞B _감|J 진짜 J깝#|J깝# #l 거|;숨 _온#"),
    bigT: unpackLines("막았#!!|W비 B맙#|휴 #행|위험했# 진짜|집E@' W비|살았# 진짜|키퍼 선방 굿|J찔했#|{o} 찬j 날렸z|`인 #Y 맞추'|$거 먹혔으I 큰일|심t 멎< 줄|W비 몸 날렸#|#행$# 휴"),
    sub: unpackLines("교체 카드 _왔#|{p} 화$팅|{p} K여줘`|교체 Z>갔으k 분위& 바꾸'|fi 타$밍 교체|{p} 첫 터치 &e|체력 fi 선W Z>온#|{p} &#렸#|교체r 흐름 바꾸'|{p} *, 일 내`|$ 교체 효과 볼 듯|신선; 바람"),
    hiR: unpackLines("{p} *, 날카롭#|{p} 평점 높겠#|{p} *, 주인w|{p} 정말 잘;#|{p} 클래j #르#|{p} *, # ;#|{p} 계속 뛰>#님|{p} 볼 터치 f#|{p} *, +치+ 않z|{p} 칭찬해|{p} *, 최B"),
    loR: unpackLines("{p} #l tI &e|{p} *, 쉽+ 않z|{p} '신감 갖'|{p} ; 번u K여줘|{p} 응y;#|{p} 몸 무거워 K임|{p} J직 Y간 있#|{p} 7듬 찾'"),
    ftW: unpackLines("승7!!|*, $겼#|fi d&였#|선WZ B생했#|승점 3 확K|&분 최B|#l d&U 8'|*, MOM 누구냐|응y K람 있#|감독님 q술 f았#|팀 분위& 최B|$&< d& 최B"),
    ftD: unpackLines("승점 1 챙김|무승부 J쉽#|그래U 승점|#l엔 승7|팽팽; d&였#|결과 받JZ$'|_쁘+ 않았#"),
    ftL: unpackLines("패배 J쉽#|#l엔 $긴#|그래U WB했#|*,i 운$ 없었#|#l d& &e|B개 Z' 선WZ|재정비@'|응yi 계속")
  };
  var TMORE = {
    tac: { idle: unpackLines("측I W적 우위 uZ'|`인 간격 좁혀`|빌드업 3백 q환|풀백 안쪽으r 좁히'|상e 6번 w간 노려`|*버r드 Le편 열린#|q방 3명 압박 트7거 f#|@프j페$j 침투 계속|역습 e비 2명 남&'|세트피j +역 방> 조심|측I 윙> 넓게 b야 함|롱볼 세컨볼 위치 잡'") },
    stat: { idle: unpackLines("*, &록 괜찮#|평점 상위권 우7 쪽|패j 성w률 궁금|슈팅 정확U 올려야 함|찬j e비 득점 K'|&록상 팽팽|숫'r KI 비슷") },
    fmer: { idle: unpackLines("$ tI FM^b 많$ 봄|선W 컨디션 J$콘 궁금|팀 토크 #Y 해야 함|q술 익숙U 올`왔_|FM @$`$트 모드 각|세$브 '주 @< E") },
    xfer: { idle: unpackLines("저 선W Yt8치 *를 듯|$적Yt 때 K강 필요|임e 선W 잘@z|유j 콜업 @'|재계약 우선순위|{o} 저 선W 탐난#") },
    caster: { idle: unpackLines("측I으r q개합k#|Ey^b 볼 #툼|#Y w격 Y작합k#|W비 `인 정비합k#|프7킥 &회입k#|양 팀 치열합k#") },
    newb: { idle: unpackLines("*프사$드 J직 헷갈림|코너킥i 왜 줘요?|dB 두 번$I 퇴t$죠?|저 선W 포+션 뭐예요?|연tqU 있>요?|교체< 몇 명까+?") },
    doom: { idle: unpackLines("$러# 꼭 사B 남|불안감 MAX|; 번i 먹힐 것 같#|*,따` 쎄@#|fi 일엔 꼭 e88") },
    prophet: { idle: unpackLines("#l Qi 우7|세트피j^b 터진#|교체 선W8 넣<#|막판^ ; Q _온#") },
    rival: { idle: unpackLines("우7 팬U 여& 있#|{o} *, &세 f#|{c} W비 뚫린#|{o} 역습 조심해`|*,i 우7 날|{o} w격 날카롭#|응y석 목소7 크#") },
    troll: { idle: unpackLines("*, d& 몇 점짜7?|해설 목소7 fz ㅋㅋ|@품 _온#|Q @_u K여줘|E계 화질 왜 $럼") },
    press: { idle: unpackLines("[현t] 관E석 분위& 뜨겁#|[속K] {c} w격 강U 올림|[현t] 양 팀 신dq|[분석] Ey 싸움 팽팽|[현t] y정석 응y 계속|[속K] {o} 벤치 분주") }
  };
  var TMORE2 = {
    rival: { idle: unpackLines("{o} *, 할 u@#|여& {o} 팬 ; 명 추8|우7 키퍼 *, 든든|*, 승점 8져간#|{o} 미드 패j f#|{c} *, 긴t; 듯?|우7 W비 *, 괜찮#|{o} *, 집E력 fl|양 팀 # 쉽+ 않z|{o} 화$팅|응y ++ 않<#|*, {o} 날$#|{c} 측I 조심해야겠#|우7 감독 q술 통;#|d& 재밌z 솔직히|{o} 팬Z e단"),
      goal: unpackLines("J $걸 주z|실점 인정|J직 Y간 있#|{o} #Y 8'|$건 잘 찼#|W비 J쉽#|괜찮J {o}"),
      conc: unpackLines("Z>갔#!!|{o} 득점!|*, 우7 날|봤+? ㅋㅋ|{o}!! {o}!!|분위& 우7 쪽"),
      bigU: unpackLines("휴 살았#|우7 키퍼 최B|안 Z>8 ㅋㅋ|W비 잘했#"), bigT: unpackLines("J깝# 그걸|#l엔 Z>간#|거의 넣었<데"),
      sub: unpackLines("교체해U 소용없# ㅋ|누8 Z>와U 막<#"), half2: unpackLines("후LU 우78 간#|후L {o} 화$팅"), late: unpackLines("끝까+ 간# {o}|마+막까+ 응y") },
    troll: { idle: unpackLines("*, d& 재밌냐?|채팅$ d&K# 재밌l|$ 정UI 졸림|#Z 진+@z ㅋㅋ|E계 끊김 _u?|w 좀 앞으r|*,i 뭔8 J쉽#|슈팅 W 실화냐|Q _*I 깨워줘"), bigU: [], half2: ['후반엔 골 좀'], },
    joke: { idle: unpackLines("`I 물 넘침|K#8 국 # 식l|엄마 몰래 K< E|휴e폰 배터7 5%|$ d& 끝_I 잔# 진짜|내일 +각 각|J까 산 과' # 먹l|집E@느` 숨 참l|7모컨 >디 갔+|옆집U 축구 K< 듯"), bigU: unpackLines("과' 떨>뜨림|소7 질러b B양$ 깸"), bigT: ['심장 약 먹어야 함'] },
    doom: { idle: unpackLines("$러# 꼭 먹힌#|불길; 예감|*, 운$ 없을 듯|너무 조용해b 무섭#|fi 흐름 *래 안 감|방심@I 큰일"),
      bigT: unpackLines("봐 내8 뭐랬>|#l엔 먹힌#"), late: ['막판 실점 각', '불안해서 못 보겠다'] },
    newb: { idle: unpackLines("저 깃발 든 사람i요?|추8Y간i 누8 정해요?|왜 #Z 소7 질러요?|저건 파울$^요?|Q키퍼< 손 써U 돼요?|@프타임 몇 분$^요?"),
      bigU: ['방금 거의 골이었죠?'], sub: ['교체된 선수는 다시 못 나와요?'] },
    prophet: { idle: unpackLines("코너^b Q 각|*, 무승부< 없#|#l 슈팅 Z>간#|교체 Z>8I 바r Q"), late: ['극장골 나온다'] },
    caster: { idle: unpackLines("볼 점유를 $>갑k#|측I 돌파 YU합k#|W비 집E력$ f습k#|d&8 팽팽합k#|잠Y 숨을 B릅k#|역습 &회입k#"),
      bigU: unpackLines("J J깝습k#!|Q키퍼 선방입k#!"), bigT: ['위기를 넘깁니다'], sub: ['교체가 이뤄집니다'], late: ['얼마 남지 않았습니다'] },
    press: { idle: unpackLines("[현t] 홈 관E 응y 계속|[분석] 측I w략 ,>남|[속K] 양 팀 신dq 격화|[현t] 벤치 분주|[분석] 점유율 싸움") }
  };
  var MORE2 = {
    kick: unpackLines("*, d& &e u빵|' 휘슬 울렸#|처l부터 몰J치'|선WZ 입t 멋있었#|*, 분위& f#|킥*프 8즈J|*,i 승7 각|#Z 집E!|*, 상e 쉽+ 않을 듯|{o} *, 꼭 잡'|*, `인업 균형 f#|초L &세 E요|*, 몇 Q 넣을까|응y Y작!|*, fi 일 생길 듯|*, d& 놓치I 안 됨|$번 d& 결과 E요|d& Y작 q부터 설렘|' 집E해b K'|{c} *,U 8'"),
    goal: unpackLines("미쳤# 진짜|Q$# Q|와JJJ|$걸 넣z|{g} e박|{g} e단@#|{g} *, 해결사|{g} 믿었#|{g} 사랑해|$ Q &#렸#|심t 터진#|박W 쳤#|*, 최B의 순간|{m}분 Q &억@'|Q 넣< 순간 소름|와 $건 작품|팀 모두 B생했#|$ 분위& f#|$제 흐름 왔#|{a} U움 B마워|{a} Y야 f#|관E석 폭발|벤치U 일>났#|; Q 더 8'|*, 터+< 날|w격진 칭찬해|Q tI 저t|{g} $름 불러줘|{g} *, 컨디션 최B|{g} 날았#|$ Q @$`$트 1번|#Y 봐U f#|역Y 우7 팀|Q 소7 Z7냐|{c} Q!!|{s}!! 8'!!|{g} 세7머k 멋있#|와 진짜 넣었z|&분 째진#|$ 맛$+|*, w격 살J있#|f았>!!|Z>갔# 진짜|{g} 잘했# 잘했>|{g} *, 몇 Q째?|Q망 흔Z렸#|와 소7 질렀#|분위& 완q 넘>왔#|{g} 클래j|{g}!!!!|{g} 최B!!|드디> Q$#|$런 Q f#|팀플레$ Q|{c} w격 미쳤#|심t 뛴# 진짜"),
    conc: unpackLines("J$B|실점$z|J쉽# 진짜|집E력 잠깐 놓쳤#|$건 #Y K& 싫#|괜찮J #Y|W비 ; 번 미끄러졌#|빨7 털'|L격 Z>8'|실점 후 바r 집E|$제부터 진짜"),
    bigU: unpackLines("와 $걸 놓치z|Z>갔>야 했<데|Q키퍼 슈퍼세$브|J깝# J까워|#l엔 넣<#|거의 Q|찬j f았#|저건 넣' 제발|;숨 푹|Qe 앞^b J쉽#|마무7u 됐으I|J 안 Z>8z|조금u 옆$었으I|와 키퍼 손|$번엔 J쉽#|J 탄식 _옴|J깝# ㅠㅠ|찬j 계속 온# fJ|#l 슈팅 &e|거의 Z>간 줄|*, Q 냄새 난#|J 진짜 ; 끗|J쉬운 슈팅|슛 각 f았<데|J*"),
    bigT: unpackLines("식겁했#|막았# #행|휴 큰일 날 뻔|키퍼 덕분^ 살았#|W비 B마워|방금 tI 무섭#|정신 차7'|`인 정7 #Y|위험; tI|살았# 살았>|#l엔 안 된#|집E@' 집E|키퍼 선방 박W|휴 J찔|#행$# 진짜|십년감W|W비 #Y 정비|상e 찬j 날렸#|키퍼 L사신d 굿|숨 멈췄#"),
    half: unpackLines("qL 끝났#|@프타임!|qL 정7 해K'|qL 몇 점 주냐|후L &e해본#|물 ; 잔|감독님 +Y 궁금|qL 7뷰 타임|@프타임 j탯 K'|qL MVP 투표|후L엔 뭐8 바뀔까|@프타임 짧#|후L^ 교체 있겠+|qL 금방 갔#"),
    halfW: unpackLines("qL 앞선 채r 끝|fi qL|후LU $er 8'|7드 +키' 후L|qL u족j럽#|앞bk까 마l 편함"),
    halfD: unpackLines("후L 승부|qL 팽팽했#|후L^ 터+길|후L 먼저 넣'|qL 무난했#"),
    halfL: unpackLines("qL J쉬움|후L^ Lq|후L 각성 &e|qLi 잊' $제|후L 뒤집'|`커룸 분위& 바꿔`"),
    half2: unpackLines("후Lq Y작!|후L 8' 8'|#Y Y작$#|후LU 응y|후L 첫 tI 집E|후L &e된#|후L 45분|' 후L 휘슬|후L 분위& K'|후L^ 승부 갈린#|후L 집E력 E요|후L 교체 있_|후L 첫 w격|#Y 집E 모드|후L Y작했#"),
    half2W: unpackLines("후LU +키'|7드 유+|후L 추8Q 8'"), half2D: ['후반 결판'], half2L: unpackLines("후L L격|후L 추격 8'"),
    sub: unpackLines("교체 Z>온#|{p} Z>왔#|{p} &e해본#|{p} ; 건 해줘|{p} Z>8b 흔Z>|교체 f#|$ 교체 &#렸#|교체r Lq|{p} *, &회#|{p} 증명해`|체력 fi #7 투입|교체 카드 잘 썼#|{p} 화$팅!!|{p} 첫 tI &e|교체 효과 K'|감독님 판단 믿<#|{p} *, 주인w 해`|$ 타$밍 f#|교체 투입!|{p} 몸 풀었#"),
    late: unpackLines("막판$#|끝$ K인#|마+막 집E|추8Y간 &#림|심t 떨린#|마+막까+ K'|Y간 흐른#|끝까+ 집E력|마+막 tIZ|숨죽$B 본#|진짜 막판|끝까+ 응y 간#"),
    lateW: unpackLines("끝까+ 버티'|몇 분u 더|승7 눈앞|w +켜`|Y간 잘 쓰'|실점 조심 진짜|마+막 W비|버티I $긴#"),
    lateD: unpackLines("결승Q 주인w _와`|마+막 찬j 잡'|극tQ 8즈J|; Qu 넣'|$길 W 있#"),
    lateL: unpackLines("u회Q 제발|마+막 w격 집E|; 번u Z>8`|끝까+ ; Q 8'|끝까+ 따`8'")
  };
  Object.keys(MORE2).forEach(function (k) { FAN[k] = (FAN[k] || []).concat(MORE2[k]); });
  Object.keys(TMORE2).forEach(function (p) { TONE[p] = TONE[p] || {}; Object.keys(TMORE2[p]).forEach(function (k) { TONE[p][k] = (TONE[p][k] || []).concat(TMORE2[p][k]); }); });
  // voices that also take the everyday fans' reaction to a moment (not idle talk, not home viewing); the opposing fan keeps only its own
  var SHARE = /^(tac|stat|fmer|xfer|joke|doom|newb|prophet|troll)$/, SHARE_SIT = /^(kick|goal|conc|bigU|bigT|sub|hiR|loR|half|half2|late|ftW|ftD|ftL|yelU|yelT|redU|redT)$/, SHARE_IDLE = /^(tac|stat|fmer|xfer)$/;
  Object.keys(MORE).forEach(function (k) { FAN[k] = (FAN[k] || []).concat(MORE[k]); });
  Object.keys(TMORE).forEach(function (p) { TONE[p] = TONE[p] || {}; Object.keys(TMORE[p]).forEach(function (k) { TONE[p][k] = (TONE[p][k] || []).concat(TMORE[p][k]); }); });
  // fv-gen-v4: more idle talk so long matches (about 250 lines) also stay fresh across 10 matches
  var MORE3 = {'idle': unpackLines("*, d& K< 맛 있#|채팅 #Z 열정적|~*, Y청' 많z|처l 온 분Z 환영|~*, 방송 화질 굿|~E계 소7 f#|~해설 *, 차분@#|#Z 응y 열심히|*, d& 몇 명 봄?|여& 단QZ # 왔z|*랜u^ 채팅 침|*,i 끝까+ 본#|$ d& 놓칠 W 없+|d& KIb 응y8 흥얼|*, 유k폼 새r 삼|머플러 두르B K< E|응y U구 챙김|~*, 직관 못 8b J쉽|#l 홈d& 직관 간#|Y즌권 산 K람|$ 팀 응y; + 10년|작년K# 확실히 f#|요즘 d&력 올`옴|감독 *B 달`졌#|선W 영입 잘했#|유j 출신 많Jb f#|주t 7더십 f#|베테랑Z 든든@#|>린 선WZ 성t E|요즘 팀 분위& fl|+난 d& @$`$트 봄|#l d& 상e >디+|$번 달 일정 빡빡|주E d& 있>b r테 각|체력 관7 E요@#|부상' 빨7 돌J와`|$번 Y즌 목표<?|컵 e회U 욕심난#|순위표 매일 새rB침|승점 계산 E|#른 d& 결과 궁금|$ 팀 응y@I 심t 튼튼|팬Z # 같i 마l|같$ 응y해b f#|여& 채팅 분위& f#|#Z 매너 fz|*, 명d& 예감|d& 끝_B 7뷰 K'|*, &록 남겨야+|선WZ $름 # 외움|*, 관E 몇 명$+|~응y 소7 E계rU Z림|북소7 f#|응y8 _온#|j탠드 꽉 찼z|y정석U 꽤 찼#|d&t 조명 멋있#|바람$ d& 변W|$번 w격 템포 f았#|방금 y터치 패j 깔끔|W비 뒷w간 ; 번 노려봐|윙> 안쪽으r 좁혀 Z>온#|풀백 *버래핑 타$밍 f#|미드필더 ; 명 더 내려온#|센터백 q진 패j 과감@#|키퍼8 짧게 빌드업;#|상e 압박 ; 번 벗겨냈#|측I^b 2e1 해K'|상e W비 간격 벌>졌#|+금 w간 넓#|볼 운L 잘;#|드7블 ; 번 Yy@#|크rj 타$밍 조금 늦었#|첫 터치8 E요@#|Le편 비었# q환|짧i 패jr 풀>간#|w 잃B 바r 되찾았#|압박 피@< 패j f#|Ey^b 숫' 싸움 $긴#|상e 미드 압박 강@#|측I W비 ; 명 부족|역습 때 숫' 맞췄#|`인 컨트롤 잘;#|W비 커버 Z>8< 속U|fi 위치 선정|; 번^ 찔러주< 패j|뒤r 돌7B #Y Y작|템포 조절 E|상e8 내려앉았#|상e8 `인을 올렸#|w간 침투 움직임 f#|받으러 내려*< 움직임|등+B 버티< 힘 f#|몸싸움^b 안 밀린#|측I 깊숙$ Z>갔#|컷백 각 f았#|박j 근처 슈팅 각|W비8 잘 붙었#|슈팅 블록 f#|파울r 끊었#|영7; 파울|선WZ 숨 B르< E|감독님 손짓 많#|코치8 메모 건넨#|벤치^b +Y Z>온#|주t$ `인 정7;#|키퍼8 소7친#|W비진 e화 많#|w격진 br 위치 바꾼#|*른쪽으r 쏠렸#|왼쪽$ *, 살J있#|E앙 돌파 YU|롱볼 ; 번 넘긴#|; 번 더 흔Z>K'|천천히 &회 엿본#|w 점유 길게 8져간#|; 템포 쉬>8'|d& 흐름 잔잔@#|양쪽 # 조심j럽#|br 실W &#린#|Ey 싸움 계속|d합 많i d&|*, 몸싸움 많z|상e 거칠게 _온#|우7U 안 밀린#|템포 #Y 올`간#|w 빠르게 돈#|측I q환 빠르#|; 번 더 패j|너무 J끼+ 말B 슛|슈팅 각 uZ'|페널티박j 침투|박j 안 숫' ,7'|세컨볼 e& 위치 f#|역습 차단 f#|상e 역습 늦췄#|W비 복귀 빠르#|qy W비 8담|qy w격 8담|+금 `인 높#|상e 뒷w간 넓#|j루패j 각 K인#|침투 타$밍u 맞으I|~야식 B민 E|~물 ; 잔 마YB 옴|~엄마8 밥 먹으래|~씻B 와b #Y 봄|~불 끄B 큰 화I으r|~노트북으r K< E|~태블릿 세워놓B 봄|~+@철^b K< E|~버j^b 몰래 봄|~회사 점심Y간^ 봄|~W업 Y간^ 몰래 ㅋㅋ|~과제 @Ib K< E|~빨래 개Ib 봄|~설거+@B 옴|~J& 재우B 봄|~강J+ 산책 미룸|~룸메랑 같$ 봄|~친구Z$랑 단톡@Ib 봄|~피' Y킴|~떡볶$ 먹으Ib 봄|~콜` ; 잔|~J$j크림 꺼냄|~귤 까먹< E|~과' ; 봉+ 비움|~$>폰 ;쪽u 끼B 봄|~볼륨 키움|~소7 줄$B 채팅u 봄|~새벽인데 안 잠|~내일 출근인데 끝까+ 봄|~주말$` 여유롭게|$ 팀 d&< , 쫄깃@#|*, d& 템포 마l^ 듦|선WZ 집E력 fJ K임|$런 d& fJ|축구< 역Y `$브r|채팅 K< 재미U 있#|#Z *, 컨디션 >때요|응y@< 맛$ 있#|*, 같i 날 축구 K< 거 행복|; 주 버틴 K람|$거 K려B 일 빨7 끝냄|d& Y간 맞춰 퇴근|$ 팀 덕분^ 주말$ 즐겁#|축구 없< 주말 상상 불8|#l d&U 같$ 봐요|여& 채팅방 단Q 됨|*,U 출석 체크|매 d& 챙겨 K< E|$번 Y즌 ; d&U 안 놓침|Y즌 끝_I 허q할 듯|감독 인터뷰 &e된#|d& 끝_B &'회견 K'|*, d& 평점 몇 점 줄까|MOM 후K 벌써 정함|베j트 일레븐 궁금|선발 `인업 잘 짰#|감독 q술 $해됨|*, 포메$션 괜찮#|선W &용 f#|벤치 멤버U f#|j쿼드 깊$ 생겼#|주qZ 체력 괜찮_|r테$션 필요할 듯|#l 주 d& 많#|$번 달 승점 쌓'|상위권 싸움 치열|@위권U 박빙|7그 판U 재밌#|올 Y즌 7그 W준 높#|#른 팀ZU # 비슷|; d& ; d&8 결승|승점 3 무게 #르#|홈^b 강해야 ;#|y정^b 승점 따야 ;#|*, 상e q력 괜찮#|{o} 요즘 폼 >때?|{o} 감독 누구였+|{o} 키 큰 선W 많#|{o} W비W 빠르#|{o} 미드 볼 잘 찬#|{o} w격 q개 단순@#|{o} 역습 ; 방 있#|{o} 응y단 열정적|{o} *, 집E했z|{o} 상er *, 꼭|{c} 축구 색깔 f#|{c} *, w격 #양@#|{c} W비 조직 f#|{c} 선WZ 투+ f#|{c} 팬$` 행복|{c} 응y Y작; 거 후회 없l|{c} *, @_ 된 느낌|{c} 미드필드 *, f#|{c} 측I *, 살J있#|{c} 압박 *, 빡세#|여&b ; 방$I|+금 $ 흐름 유+|*, d& 길게 느껴짐|d& 흐름 바뀔 W 있#|분위& 탈 때 몰J쳐야|흐름 놓치+ 말'|+금 집E력 E요|; 번 실W8 크#|작i 플레$ @_@_|선WZ 열심히 뛴#|#Z 투+ 넘친#|*, d& W준 높#|w #루< 거 부드럽#|패j 정확U fz|슈팅 J끼< 느낌|과감@게 때려U 돼|*, 크rj 질 f#|좌우 균형 f#|밸런j 맞< d&|상e q술 e응 잘;#|감독님 표정 진+|벤치 #Z 일>bb 봄|*, 심판 진행 매끄럽#|판정 무난@z|치열@+u 깔끔|K< 재미 있< d&|양 팀 # w격적$#|양 팀 # 신E@#|*, 몇 e 몇 예상?|결과 예측 해K'|#Z j코> 예상 몇?|축구< 모른#|wi 둥글# 진짜|끝까+ 봐야 안#|$ 맛^ 축구 본#|*, d& &억^ 남을 듯|_E^ #Y 볼 d&|d& 끝_I 7플레$ 각|@$`$트 몇 개 _올까"), 'idleW': unpackLines("$&B 있으k 채팅U 밝#|앞b< d& 최B|7드 +키< 것U 실력|상e8 조급해졌#|$er 8I 승점 3|앞bU 방심 금+|*, $길 것 같#|d& 주U권 우7|상e8 w격 숫' ,렸#|뒷w간 생긴# 역습 각|천천히 w 돌7'|Y간i 우7 편|$&< 날i # 예뻐 K임|*, 선WZ # 잘해|7드 잡B 여유롭#|; Qu 더 넣으I 끝|쐐&Q _*I 퇴근|W비 집E 끝까+|우7 쪽 흐름 f#|d& 운영 노련@#|상e +쳐 K인#|*,i 웃< 날|앞bk까 응y 더 신난#|Q 차$ 벌7'"), 'idleD': unpackLines("동점 상황 긴t된#|; Q 싸움|$제 누8 먼저 넣냐|찬j @_u *I 끝|결승Q 누8 넣을까|*, 영웅 _올 때|팽팽@# 진짜|+금 무승부 J쉽#|$길 W 있# 우7|w격 ; 번 더|Q키퍼 바쁘게 @'|역습 조심@Ib w격|세트피j8 답일 듯|Q 냄새 슬슬|분위& 우7 쪽으r|조금u 더 밀'|균형 깨< ; 방|; Q$I 분위& 바뀐#|침착@게 &회 K'|$ 균형 누8 깨냐|팽팽해b 더 재밌#|결정력 ; 번 K여주'|$런 d& ; 방^ 갈림|양 팀 # 신E@z|여&b ; 발 더|먼저 넣< 팀$ 웃<#|Q문 앞 집E|*, 승점 꼭 챙&'|조금u 더 날카롭게|&회 *I 무조건|$ 긴t감 f#|; 끗 차$ 승부|우78 먼저 간#|세트피jr 깨'|마무7u 되I 된#|b두르+ 말B 차분히|$ d& 8져*'|팽팽할 때 집E|&회< 온#|*,i 우7 날$#"), 'idleL': unpackLines("따`갈 W 있#|+B 있>U 응y|; Q씩 차근차근|`인 좀 올7'|측I w략@'|슈팅 더 때려|Q문 두드7'|분위& Lq 필요|교체r 흔Z'|J직 포& 안 함|응y 소7 더|*, 쉽+ 않#|; Q$I 몰`|세트피j 집E|w 빼앗으I 바r 앞으r|L격 Y작@'|차분@게 따`8'"), 'conc': unpackLines("괜찮# #Y 8'|B개 Z>|털B #Y|여&b 무너+I 안 됨|침착@게 #Y Y작|응y 더 크게!|; 번 맞았#B 끝 J님|#Y 우7 흐름으r|박W 쳐주' #Y|정신 차7B 8'|J쉽# 그래U 간#"), 'sub': unpackLines("쌩쌩; 선W Z>간#|Z>간 선W 화$팅|흐름 바꾸< 교체|벤치 카드 썼#|교체 타$밍 괜찮#|Z>8'마' K여줘"), 'loR': unpackLines("J직 K여줄 거 많#|& 살려주'|; 번u 터+I 된#|응y@' #Z|'신감 찾'")}, TMORE3 = {'rival': {'idle': unpackLines("{o} 팬Z 왔>요|*,i 우78 웃<#|{c} 생각K# 괜찮z|우7 팀 *, 집E력 f#|{o} 감독 q술 괜찮#|여&bU 응y합k#|{o} 미드필더 빛난#|*, d& 재밌z 진짜|{o} 팬 여& 또 있l|양 팀 # 잘;#|*, w정@게 8'|{o} *, 승점 챙긴#|우7 W비 믿<#|{o} 역습 &e|{o} 화$팅!!|*, fi d& @'|{o} 팬 여& 출석|*, {o} 유k폼 입B 봄|{c} 팬Z 안녕@세요 ㅎㅎ|{o}U *, 준비 많$ 함|{o} 미드필더 *, 바쁘#|{o} 감독 표정 진+함|{o} 쪽 흐름U 괜찮i데|우7 {o} *, 집E 잘 함|{o} 팬i 끝까+ 봅k#|{c} *, 좀 @<데?|{o} 쪽 벤치 분주@#|{o} 팬 채팅 ,>_< E|{c} 응y 소7 인정|{o} W비 `인 잘 맞춘#|{o} *, 몸 8벼워 K임|{o} 세트피j @_u|{o} 팬인데 재밌게 K< E|{c} 미드 압박 fz|{o} 키퍼 *, 믿<#|{o} 측I ; 번 뚫'|여&U {o} 팬 있>요 ㅎ|{o} *, 패j 잘 돈#|{o} 화$팅 ; 번 외침|{c} 팬분Z 매너 fz|{o} 쪽 응y8 Z7냐")}, 'troll': {'idle': unpackLines("*, 채팅 왜 $렇게 진+|Q _*I 알려줘|`I 끓일 Y간 있겠#|그냥 # 같$ 졸'|채팅$ 본편|해설님 힘내세요|광B 언제 _옴|d&K# 닉z임 구d$ 재밌l|#Z 너무 진심인데 ㅋㅋ|w$ 왜 '꾸 뒤r 감|J +루해 ㅋㅋ 그래U 봄|*, d& 뭔8 묘@#|$ 채팅방 텐션 무엇|난 그냥 구d 왔l ㅋㅋ|w$ 왔# 갔# ;#|*, 해설 누구임 ㅋㅋ|_u 간식 먹으Ib 봄?|$ d& 명d& 될까?|느긋@게 K< E|채팅 속U 실화냐|J무 말 e잔치 ㄱㄱ|*, w 동그랗# ㅋㅋ|*, 잔디 색 fz|그래b +금 몇 분임|채팅 읽#8 d& 놓침|진+; 분석 _*I 웃김|저 w _;테 와` ㅋㅋ|광B _*I 깨워줘|#Z 감독 빙의함 ㅋㅋ|*, MVP< 채팅방|분석8Z 출동했# ㅋㅋ|*, d& t르8 뭐임|채팅 ; 줄 남&B 감|저& w 굴러간#~|훈W e회 열렸z ㅋㅋ|난 결과u 볼게 ㅋ|박W 치< 척 👏|*, 관E 몇 명임?|채팅창 운동회 @< E")}, 'joke': {'idle': unpackLines("B양$8 화I 막l|택배 왔<데 안 _감|치킨 무 @_ 남l|발 저려b 일>남|컵`I 물 맞추& 실패|@품 세 번째|7모컨 소파 사$^ 빠짐|화t실 참< E|냉tB 세 번 열었#|모& ; 마7랑 싸우< E|베개 끌>안B 봄|목 ,>_< E|채팅 치# 손8락 쥐남|와$파$ 끊길까 봐 불안|치킨 Y켰<데 언제 옴|강J+U 같$ K< E|축구 KIb #$>트 실패|$ d& K려B 칼퇴함|옆집U 소7 +름 ㅋㅋ|콜` 뚜껑 따< 소7 났#|팝콘 # 먹었#|폰 배터7 15% 남l|엄마 $거 E요; d&야|과제 미루B K< E|발8락으r 응y E|소파랑 ; 몸 됨|*, 운세 축구 e박$랬l|$>폰 ; 쪽 잃>버림|`I 물 올렸#|회식 빠+B 봄 ㅋㅋ|커피 세 잔째|잠옷 입B 응y E|유k폼 세탁 안 함 (징크j)|*, 양말 짝짝$ 신l|택배 &사님 문 앞$래|J$j크림 녹< E|$ 의' *, 명당")}, 'newb': {'idle': unpackLines("저 선W< 몇 번$^요?|저 사람i 코치예요?|왜 갑'& 멈춰요?|저건 무슨 L칙$^요?|선WZ 몇 명 뛰>요?|저 줄i 무슨 줄$^요?|w 밖으r _8I 누8 차요?|Qe 크& # 같J요?|저 팀$ 우7 팀$죠?|응yi >떻게 해요?|감독i >디 있>요?|주t 완ti 왜 차요?|저 사람$ 주t인8요?|*프사$드 J직U 헷갈림|왜 #Z 뒤r 패j해요?|저 노란 옷i 누구예요?|감독i 왜 b 있>요?|교체< 몇 명까+ 돼요?|$거 몇 분 d&예요?|저 숫'< 등번호죠?|점유율$ 뭐예요?|xG8 뭔+ JY< 분?")}, 'caster': {'idle': unpackLines("w격권을 8져갑k#|Ey^b w$ *갑k#|좌측으r q개합k#|우측 측I w략입k#|W비 `인$ 올`섭k#|천천히 w을 돌립k#|압박$ 강해집k#|양 팀 신E; 운영입k#|d& 흐름$ 빨`집k#|#Y w격을 노립k#|볼 #툼$ 치열합k#|w간을 찾B 있습k#|관EZ 응y$ $>집k#|흐름을 +켜봐야겠습k#|벤치U 바빠집k#|d&t 분위& 뜨겁습k#|치열; Ey 싸움입k#|양 팀 집E력 f습k#|측I을 노7< 모습입k#|빌드업$ 차분합k#")}, 'press': {'idle': unpackLines("[현t] 감독 +Y $>짐|[분석] 측I 싸움 치열|[현t] 관E 응y 계속|[현t] 벤치 몸 푸< 선W|[분석] 볼 점유 d쟁|[현t] y정 팬 응y 열&|[분석] 압박 강U 높l|[현t] d&t 분위& 후끈|[분석] 세트피j 준비 E|[현t] 양 팀 신dq|[분석] Ey 주U권 싸움|[현t] y정 응y석 L응|[분석] `인 간격 촘촘|[분석] 측I q환 잦#|[현t] 관E 박W 터짐|[속K] d& 템포 변화|[분석] 2선 침투 YU|[현t] 주t 동료 독려|[분석] 세컨볼 d합 치열|[현t] 응y8 #Y Y작|[분석] 빌드업 dr 변화|[현t] 감독 터치`인까+ _옴|[분석] 압박 강U 조절|[현t] 볼K$ 바쁘#|[분석] 롱볼 비E 증8|[현t] d&t 함성 커짐|[분석] @프j페$j w략|[분석] W비 블록 정비|[현t] &'석U 집E 모드|[분석] 크rj YU ,>남|[현t] j카우트 #W 관q|[분석] q방 압박 Y작점 변화|[현t] 관E석 파U타&|[분석] 역습 e비 `인 유+|[현t] 코치진 메모 E|[분석] 볼 소유 Y간 길>짐")}, 'doom': {'idle': unpackLines("$ 평화8 불안@#|곧 뭔8 터질 듯|조용할 때8 위험@#|마l의 준비 E|안 fi 예감|; 번i 위& 온#|&e@I 실망;#|불안해b 손 떨림|$런 때8 제일 무b움|; 번 실WI 끝$#|J직 마l 못 놓<#|괜히 불안; 건 _뿐?|역습 ; 방 조심|세트피j8 무섭#|$런 d& 꼭 꼬$더`|축구< 모른# 진짜|심t$ 쫄깃@#|끝날 때까+ 못 믿l|느낌$ 묘@게 안 fl|$럴 때 집E력 E요|방심 금+ 방심 금+|손^ 땀 난#|안 fi 예감i 왜 맞냐|눈 감B Z을까|; 번 흔Z7I 무섭#|J무것U t담 못 함|&U@< E 🙏|내 예감 틀려` 제발|신d 쓰여b 밥 못 먹l|맘 편히 볼 날 *냐")}, 'old': {'idle': unpackLines("옛날 유k폼 꺼내 입l|그때 주t 생각난#|우7 때< 롱볼$었+|J버+랑 K던 팀|`디* E계 Y절 생각|*래 봐U 질7+ 않z|예q 레q드 그립#|세월 참 빠르#")}, 'live': {'idle': unpackLines("여& 소7 엄청 크#|옆 '7 J저씨 열정적|응y석 # 일>남|d&t 바람 차#|q광판 7플레$ _옴|매점 #녀왔#|여& Y야 f#|응y8 # 같$ 부름")}, 'abroad': {'idle': unpackLines("해외^b 응y E|여& +금 새벽|Y차 때문^ 졸림|해외 E계 화질 f#|멀7bU 응y합k#|해외 팬 모여`")}, 'capo': {'idle': unpackLines("# 같$ 박W!|응y8 갑k#|목소7 더 크게!|# 같$ 일>_요!|우7 노래 부르'|7듬 맞춰b!")}, 'youth': {'idle': unpackLines("유j 애Z 언제 데뷔?|J카데미 출신 화$팅|유j 7그 결과 f더`|>린 선W &용 f#|유j 키운 K람")}, 'prophet': {'idle': unpackLines("*, Q 몇 개 _온#|곧 변W @_ _온#|교체8 열쇠#|*, 결과 맞춘#")}};
  Object.keys(MORE3).forEach(function (k) { FAN[k] = (FAN[k] || []).concat(MORE3[k]); });
  Object.keys(TMORE3).forEach(function (p) { TONE[p] = TONE[p] || {}; Object.keys(TMORE3[p]).forEach(function (k) { TONE[p][k] = (TONE[p][k] || []).concat(TMORE3[p][k]); }); });
  var CORE = /^(jjin|crowd)$/, FANP = /^(jjin|crowd|live|abroad|old|capo|youth)$/;

  // ── lines from this match and season ──
  function ctxLines(C) {
    var o = { idle: [], kick: [], idleW: [], idleL: [], idleD: [], ftW: [], ftL: [], ftD: [] }, d = (Y.state && Y.state.data) || {}, os = (C.ctx && C.ctx.os) || '상대';
    try {
      var rec = (d.recent || []).filter(function (r) { return r && r.res && !/친선|friendl/i.test(String(r.comp || '')); });
      var met = rec.filter(function (r) { var n = String(r.opp || ''); return n && (n === os || n.indexOf(os) >= 0 || os.indexOf(n) >= 0); })[0];
      if (met && met.gf != null) { var sc = met.gf + '-' + met.ga;
        if (met.res === 'W') o.kick.push('지난번엔 ' + os + ' ' + sc + (/[036]$/.test(sc) ? '으로' : '로') + ' 잡았지', os + '전 좋은 기억 있다'), o.idle.push('지난번처럼만 하자', os + ' 또 잡자');
        else if (met.res === 'L') o.kick.push('지난번 ' + sc + ' 복수전', os + '한테 빚 갚자'), o.idle.push('지난번 패배 잊지 마', '오늘은 복수다');
        else o.kick.push('지난번엔 ' + sc + ' 비김', '오늘은 결판 내자'); }
      var w = 0, l = 0, u = 0, i; for (i = 0; i < rec.length && rec[i].res === 'W'; i++) w++; for (i = 0; i < rec.length && rec[i].res === 'L'; i++) l++; for (i = 0; i < rec.length && rec[i].res !== 'L'; i++) u++;
      if (w >= 2) o.kick.push(w + '연승 중이다', (w + 1) + '연승 가자'), o.idleW.push((w + 1) + '연승 보인다'), o.ftW.push((w + 1) + '연승!!', '연승 계속 간다');
      else if (l >= 2) o.kick.push(l + '연패 끊자', '오늘은 연패 탈출'), o.idleL.push('연패는 여기서 끝내자'), o.ftW.push('연패 탈출!!', '드디어 끊었다'), o.ftL.push((l + 1) + '연패... 힘내자');
      else if (u >= 4) o.kick.push(u + '경기 무패 중', '무패 이어가자'), o.ftD.push('무패는 이어간다', (u + 1) + '경기 무패');
      if (rec[0] && rec[0].res === 'L' && l < 2) o.kick.push('지난 경기 패배 털자'); if (rec[0] && rec[0].res === 'W' && w < 2) o.kick.push('지난 경기 기세 그대로');
      // the league table: league games only, from the 5th game on; zones from FM's own table
      var lm = d.liveMatch && d.liveMatch.match, lg = true; try { if (Y.mcLeagueMatch && lm) lg = !!Y.mcLeagueMatch(d, lm); } catch (e) { }
      var T = d.table || [], me = T.filter(function (r) { return r.mine; })[0], st = d.status || {};
      if (lg && me && me.pos && (me.played || st.played || 0) >= 5) { var up = T.filter(function (r) { return r.pos === me.pos - 1; })[0], dn = T.filter(function (r) { return r.pos === me.pos + 1; })[0];
        if (up && up.points != null && up.points - me.points <= 3) o.idleW.push(last(up.team) + ' 따라잡는다', '이기면 ' + last(up.team) + ' 위협'), o.ftW.push(last(up.team) + ' 바짝 추격');
        if (dn && dn.points != null && me.points - dn.points <= 2) o.idleL.push(last(dn.team) + '한테 쫓긴다'), o.idleD.push('비기면 ' + last(dn.team) + '한테 따라잡힘');
        if (me.pos === 1) o.idle.push('1위 팀답게 가자', '선두 지키자'), o.ftW.push('선두 굳히기'); else if (me.zone && me.zone !== 'down' && me.pos <= 4) o.idle.push('상위권 지키자', me.pos + '위 자리 굳히자');
        else if (me.zone === 'down') o.idle.push('강등권 탈출하자', '승점 하나가 귀하다'), o.ftW.push('강등권 탈출 보인다'); else o.idle.push('순위 치고 올라가자');
        if (st.remaining != null && st.remaining <= 6) o.idle.push('시즌 막바지 승점 귀함'); }
      if ((st.played || 0) <= 4 && (st.played || 0) >= 1) o.kick.push('시즌 초반 기세 중요');
      // the season's top scorer: only if he plays today
      var men = (C.snap && C.snap.men) || [], on = function (n) { return men.some(function (p) { return p && p.name === n; }); };
      var sq = (d.squad || []).filter(function (p) { return p && p.name && +p.goals > 0; }).sort(function (a, b) { return b.goals - a.goals; })[0];
      if (sq && on(sq.name)) { var nm = last(sq.name); o.idle.push(nm + ' 시즌 ' + sq.goals + '골째', nm + ' 오늘도 넣자', nm + '한테 공 줘'); o.kick.push(nm + ' 오늘 몇 골?'); }
      if (C.bm && C.bm.label) o.kick.push('오늘 ' + C.bm.label + '!', C.bm.label + ' 지면 안 됨'), o.ftW.push(C.bm.label + ' 승리!!');
    } catch (e) { }
    return o;
  }
  // today's men, by FM's own ratings (rebuilt every 10 game minutes): two remarks each, chosen per match
  var PL_HI = unpackLines("{n} *, 많$ 뛴#|{n} 볼 잘 +킨#|{n} *, 몸 8볍#|{n} *, 클래j 있#|{n} 패j 깔끔|{n} *, 집E력 f#|{n} *, 믿l직|{n} 컨디션 fJ K임"),
    PL_LO = unpackLines("{n} 힘내`|{n} J직 ; 방 있#|{n} & 살려주'|{n} 조금u 더|{n} 7듬 찾'");
  function menLines(C) { var o = [], men = (C.snap && C.snap.men) || [];
    men.forEach(function (p) { if (!p || !p.name || p.rating == null || !(p.rating > 0)) return; var n = last(p.name); if (n.length < 2) return; var L = p.rating >= 7.1 ? PL_HI : p.rating <= 6.4 && !(+p.goals) ? PL_LO : null; if (!L) return; var h = hs(n + '|' + C.id);
      o.push(L[h % L.length].replace('{n}', n), L[(h + 3) % L.length].replace('{n}', n)); });
    return o; }

  // ── drip-v1 (jacob 12-12 "재미있는거나 개소리도 넣고 · 펨코나 디시 더 학습해서 드립도"): community-board tone, written fresh
  //    (style only, nothing copied). '~' = home-viewer lines (찐팬 · 시청자). No swearing, no slurs, no real people, no betting talk,
  //    no blaming our players or the manager, no gloating when we lose. State pools (DST) are added only when the moment is true. ──
  var DRIP = {
    kick: unpackLines("킥*프 인증@B 간#|*, $&I 내일 출근길 8벼움|선발 KB 일단 개추|*,i 느낌$ 왔# (매번 옴)|d& Y작 q 손 씻B 옴|' *,U W명 깎으러 왔#|~치킨 주문 완료 d& Y작|~$불 속^b 응y E|~`I 물 올7B 왔#|*, 첫 Q 누8 넣을+ 감 옴|*, 채팅 몇 명 *_ K'|$ 팀 K려B 약속 취소함|*, +I ; 주8 날J감|응y@< 팀 B른 내 잘못"),
    idle: unpackLines("~치킨 Y켰<데 Q _I b비j 주_|~엄마8 밥 먹으래b 5분u 더 외치< E|~내일 출근인데 연t 8I 퇴사함|~B양$8 키K드 밟lㅁㄴㅇㄹ|~축구 KIb #$>트 E (과' 두 봉+째)|~채팅 치#8 Q 놓치< 사람 = _|~_u 화I 멈췄냐|~옆^b 동생$ 누8 $&냐B 물>봄|~방금 Z>옴 3줄 요약 좀|~7모컨 >디 갔냐|~발 저려b '세 바꿈 징크j 깨질 듯|~야식 B민 E 피' vs 족발|~$ d& 끝_I 잔# (거짓말)|~씻B 올게 Q 넣+ 마|~화t실 8I Q Z>8< 법칙|~택배 왔<데 문 열러 못 감|$ 팀 K#8 머7숱 L 날J감|여& {c} 팬 몇 명임? 손 ✋|3줄 요약: w 굴러감 / 배B픔|눈팅u @#8 처l 씀|$ 채팅 *, 왜 $렇게 웃&냐|L박 Y k 말$ 맞l|갤 출석 Ut 쾅|방금 패j 각U 실화냐|저 tI 느린 화I으r KB 싶#|해설 *, 텐션 fz|$ 팀 d&u KI Y간 순삭|*, d& @$`$트 각 _온#|Ey 싸움 *, 레슬링임|w 굴러8< 소7u Z>U 행복|심tJ *, @루u 버텨줘|$ 정UI 축구8 Jk` 심7q|잔디 깎으신 분 *, 숨i MOM|q술 판 #Y KB 싶#|jr인 @_^U 소7 +름|코너킥 &e감 MAX|d& E^ 순위표 새rB침 10번째|응y 티셔츠 안 빨았l 징크j|_ *, 앉i '7^b ; 발짝U 안 움직임|$ 채팅방 분위& fJb 계속 옴|*, w 차< 소7 유난히 f#|패j ; 번^ 감탄 세 번|$ 팀i K< 맛$ 있l"),
    idleW: unpackLines("$게 축구+ ㄹㅇ|*, d&력 실화냐|$er 쭉 8I 개념글 간#|*, 채팅 평화 그 '체|앞bk까 과' 맛U #름|$ 맛^ 응y@< 거+|*,i 칭찬u 쓴#|$&B 있으k Y간$ 너무 느림|*, 우7 팀 폼 미쳤#|방심 금+ 근데 행복함|*, 밤 꿀잠 예약|심t e신 입꼬78 문제"),
    idleD: unpackLines("; Q 싸움 각 ㄹㅇ|누8 먼저 넣냐 $거|심t 쫄깃 모드|팽팽해b 과' 못 먹겠l|$런 d&< 세트피jr 끝남|두 팀 # 신E 그 '체|균형 깨< 사람$ *, 영웅|Q @_u 주세요 축구의 신$여|$거 명d& 될 각|계속 간 K< E"),
    idleL: unpackLines("괜찮J J직 Y간 많J ('&최I E)|$ 팀 응yi W련$#|화I 끄려#8 7모컨 내려놓l|; Q$I 분위& 바뀐# 진짜r|역q승 각 잡< E (J무U 안 믿l)|_ 징크jr '7 바꿨l $제 Z>간#|$게 # 극적인 역q 빌드업임|L등 각 _온# ㄹㅇ|포& ㄴㄴ J직 모름|멘탈 잡B 끝까+ 본#|*, +I 내일 일 안 함 (y래U 안 함)"),
    goal: unpackLines("{g} $ 사람 *, 각성했#|{g} 모르< 사$인데 방금 안을 뻔|~소7 질러b 옆집^b 벽 침|Q tI 7플레$ 10번 돌려봄|{g} 연봉 올려줘` 당t|~$거 K려B *, 야근 안 함|방금 Q 짤 누8 좀 따줘|심tJ 버텨`|{g} *, 발^ '석 달았l|넣을 줄 알았l (거짓말)|개념글 박제 각|갤 터졌#!!!|와 $걸 넣z ㄹㅇ|{g} *, MOM 확정|~B양$ 놀`b U망감|~과' # 쏟l 행복함|Q Z>8< 순간 Y간 멈춤|$ 맛^ 축구 K< 거+|{g} $름 외치# 목 쉼|와 소름 돋았#|$ Qi 액' 각"),
    conc: unpackLines("J... 괜찮J 괜찮J|방금 건 못 본 걸r 함|멘탈 잡' J직 Y간 있#|; Q 먹었#B 안 죽l|$ 팀 쉽게 8< 법$ 없+|실점 tI #YK& 금+|빨7 털B 8'|$게 # 역q 빌드업"),
    concD: unpackLines("$ 팀i 꼭 쉽게 8< 법$ 없l|#Y y점… 괜찮J 또 넣으I 됨|방금 7드 >디 감|0.5초 행복했#|j토7 쓰< E인 듯"),
    bigU: unpackLines("J 그걸!!!! JJJ|Z>간 줄 알B 일>났# 앉l|방금 거 넣었으I 개념글|저게 안 Z>8z|; 뼘u 안쪽$었으I|J 머7 감싸 쥠"),
    bigT: unpackLines("방금 심t 바닥 찍l|살았# 진짜 살았#|방금 거 진짜 철렁했#|방금 거 못 봤l 눈 감았l|W명 1년 깎임"),
    sub: unpackLines("{p} Z>온# 분위& 바꿔줘|교체 카드 _왔# $제 간#|{p} 몸 풀B Z>옴 &e됨"),
    half: unpackLines("@프타임 화t실 e&열 Y작|~물 마YB 과' 7필@B 옴|qL 3줄 요약 누8 좀|@프타임 분석글 쓰< 사람 있냐|후L^ # K여줄 듯"),
    halfW: unpackLines("qL 박W 짝짝짝|qL 평점 9점 준#|후LU $eru 제발"), halfD: unpackLines("qL 그럭저럭|후L^ 결판 난#"), halfL: unpackLines("후L엔 #르# 믿<#|`커룸^b &합 Z>갔을 듯"),
    late: unpackLines("손톱 남i 거 없l|심t 쫄깃 최종 단계|못 K겠# 근데 봄"),
    lateW: unpackLines("Y계야 빨7 8`|버텨 버텨 버텨|휘슬 제발 불>줘"), lateD: unpackLines("극tQ @_u 주세요|마+막 ; 방 제발"), lateL: unpackLines("극tQ 각 잡'|마+막까+ 믿<#"),
    ftW: unpackLines("*, 밤i 잠 안 온#|@$`$트 K러 간# #Z WB|~승7 &념 야식 Y킴|$겼# 갤 축제 ㄱㄱ|*, d& 개념글 각|내일 출근U 웃으Ib 함|{c} *, 최B였#|역Y 우7 팀$+"),
    ftD: unpackLines("무승부I 뭐 승점 1$ >디냐|비겼+u 재밌었l|#l엔 결판 낸#|*,i 사$f게 1점씩"),
    ftL: unpackLines("$ 팀 응y@< 내8 e단함|#l d&< $긴# $건 확실함|*,i 일찍 '< 날|그래U 끝까+ 본 _ 칭찬함|졌+u #l d& 또 온#|*, 일i 내일의 _^게 맡김")
  };
  // state pools: only while the moment is true (s = C.snap)
  DRIP.idleUp = unpackLines("여& #Z 말 잘;# ㅋㅋ|채팅창 속U 무엇 ㅋㅋ|상e 팬Z +금 표정 궁금|우7 팀 *, 왜 $렇게 귀엽냐|*, d& 평점 미7 9점 줌|J $거 ㄹㅇ 명d& 각인데|*, d&< _E^ 레q드 된#");   // drip-v1b: only when not behind (FAN.idleUp)
  var DST = {
    lead2: unpackLines("$ 정UI 상e 버j Y동 걸었#|*, j코> 실화냐|$제 과' 마l 편히 먹<#|*,i 칭찬 글u 올`온#"),
    cs70: unpackLines("W비 K소 철벽 그 '체|*, W비 개념글 간#|무실점 각 K인# +키'"),
    sh0: unpackLines("첫 슈팅i 언제 _*_ 목 빠짐|슈팅 ; 번u 때려K' 제발|슈팅 0개인데 왜 재밌+"),
    possD: unpackLines("점유율u KI 우승팀|wi 우78 # 갖B 있<데…|점유율r $&< d&I f겠#"),
    nil60: unpackLines("0e0인데 손^ 땀i 왜 남|$러# 0e0 각인데|누8 먼저 넣냐 눈치 게임|양 팀 # Q J끼< E"),
    gkHot: unpackLines("상e 키퍼 *, 인생d& @< E|저 키퍼 *, 벽$냐|슈팅i 많i데 왜 안 Z>8"),
    stop: unpackLines("추8Y간 우7;테u 길게 느껴+< 거 J님?|추8Y간 몇 분$냐 제발|$제 진짜 마+막")
  };
  function dripFlags(C) { var s = C.snap || {}, m = s.min || 0, d = (s.us || 0) - (s.ts || 0), o = [];
    if (d >= 2) o.push('lead2'); if (!s.ts && m >= 70 && d > 0) o.push('cs70'); if (!s.sh && m >= 30 && d <= 0 && (s.osh > 0 || s.poss != null)) o.push('sh0');
    if (s.poss != null && s.poss >= 60 && d === 0 && m >= 35) o.push('possD'); if (!s.us && !s.ts && m >= 60) o.push('nil60');
    if ((s.sh || 0) >= 9 && !s.us && m >= 40) o.push('gkHot'); if (m >= 90) o.push('stop'); return o; }
  Object.keys(DRIP).forEach(function (k) { FAN[k] = (FAN[k] || []).concat(DRIP[k]); });
  var DRIP2 = {
    kick: unpackLines("*, 승7 &y 개추 박B Y작|*, d& 채팅 +분 내8 먹<#|선발 명단 납득 완료|휘슬 소7 Z으k까 살 것 같#|~불 끄B d&t 모드 ON"),
    idle: unpackLines("~방금 엄마8 몇 e 몇$냐B 물>봄|~맥주 e신 콜` 마Y< E|~$>폰 ;쪽 빠진 것U 모르B 봄|~^>컨 끄I +< 징크j|~배달 &사님 Q tI 때 *+ 마세요|~강J+8 TV 앞 막B 있l|~침e^b K#8 앉Jb 봄 진+해짐|~폰 배터7 12% 버텨`|~회사^b 몰래 K< E 쉿|~동z 치킨집 *, e목일 듯|$ 채팅방 드립 W준 무엇|*, 개념글 후K 벌써 3개|저 선W 축구화 색 $쁘#|심판 *, 휘슬 J끼< 날인8|저 tI 슬r우r 3번 KB 싶#|방금 터치 부드러운 거 실화|$ d& 끝_B #YK& 각|*, 응y 함성 t난 J님|w @_^ #Z 숨 참< E|d& K#8 손^ 땀 남|$ 팀 팬 @려I 심t$ 두 개 필요|눈 깜빡$I 뭔8 일>남|방금 그 패j ASMR|$ tI 짤 각|*, d& 드`마급|#Z 침착… _u 안 침착|*,U 축구8 날 살린#|패j 줄 때마# 숨 참l|방금 드7블 KB 일>남|$ d& 끝_I 목 쉬> 있을 듯|응y팀 있#< 게 $렇게 피곤함|w 뺏&I _U 같$ 뛰< &분"),
    idleW: unpackLines("앞bB 있으k 드립U 잘 _옴|$ 흐름 그er 박제@'|*,i 채팅 치< 손U 8벼움|상e 감독 +금 표정 상상 E|$ 7드< 소E히 +키'|*, 우7 팀 K< 맛 미쳤l"),
    idleD: unpackLines("양 팀 # 계산& 두드7< E|결승Q 넣< 사람 *, 주인w|눈 깜빡@I Q 날 듯|균형$ 너무 완벽해b 무b움|; 방$I 끝_< d&"),
    idleL: unpackLines("괜찮J 우7 팀i 늦게 발동 걸림|+< E^U 채팅 *< 우78 진짜 팬|여&b 뒤집으I 평생 우려먹<#|J직 &적 쓸 Y간 충분함|; Qu 8' @_u"),
    goal: unpackLines("{g} 방금 건 교과b^ 실>야 함|와 _ +금 소7 +르< E|Q!!!! 채팅 # 터짐|{g} *, 밥 내8 산#|$ Q @_r 일주일 버틴#|방금 그 슈팅 각U 무엇|{g} *,부터 내 최애|$게 Z>8z!!|심t 터질 뻔 근데 fl|~$웃집^b 박W 소7 Z림"),
    conc: unpackLines("방금 건 잊' #l w격|실점i 했+u 응yi 계속|J직 ;참 남았#|; 번 흔Z렸을 뿐"),
    bigU: unpackLines("방금 거 Z>갔으I 내8 울었l|J까워b 쿠션 던짐|Q키퍼 *, 왜 저렇게 잘함|J깝# #l 건 Z>간#"),
    bigT: unpackLines("방금 숨 멎었# 돌J옴|휴 #행$# 진짜|키퍼 *, 업>줘야 함|방금 그거 Z>갔으I 큰일"),
    half: unpackLines("qL 끝 #Z 물 마셔|@프타임 동안 심t 진정 E|qL @$`$트 벌써 KB 옴"),
    ftW: unpackLines("*, d& 평생 &억함|$겼으k #YK& 3번 각|승7 인증@B 잔#|*, 채팅 #Z WB 많았l"),
    ftD: unpackLines("승점 1 ZB 집^ 간#|#l d&엔 3점 8져*'|*, 심t 운동i 확실히 함"),
    ftL: unpackLines("*, 일i 잊B #l d& K'|그래U 우7 팀$ fl|$번 주< #l d&u &#린#|#l엔 웃으Ib 채팅 친#")
  };
  Object.keys(DRIP2).forEach(function (k) { FAN[k] = (FAN[k] || []).concat(DRIP2[k]); });

  var CACHE = { id: null, m: {}, cx: null, ml: null, mk: -1 };
  function sideOf(C) { var s = C.snap || {}, g = (s.us || 0) - (s.ts || 0); return g > 0 ? 'W' : g < 0 ? 'L' : 'D'; }
  function pool(per, sit, C) {
    if (!C) return null;
    // Keep fcLines.pool available to callers after the two books have arrived.
    if (Y.fcPhase && Y.fcPhase.has(sit)) return Y.fcPhase.pool(per, sit, C);
    if (CACHE.id !== C.id) CACHE = { id: C.id, m: {}, cx: ctxLines(C), ml: null, mk: -1 };
    var idle = /^idle/.test(sit), core = CORE.test(per), fan = FANP.test(per), T = TONE[per]; if (!fan && !T && !SHARE.test(per)) return null;
    var sd = sideOf(C), home = !(C.snap && C.snap.mh === false), mk = Math.floor(((C.snap && C.snap.min) || 0) / 10);
    if (idle && CACHE.mk !== mk) { CACHE.ml = menLines(C); CACHE.mk = mk; CACHE.m = {}; }
    var fl = (idle || sit === 'late') ? dripFlags(C) : [];   // drip-v1 state pools
    var k = per + '|' + sit + '|' + sd + (home ? 'h' : 'a') + fl.join(','); if (CACHE.m[k]) return CACHE.m[k];
    var a = [];
    if (fan) { var cx = CACHE.cx || {};
      a = a.concat(FAN[sit] || []);
      if (/^(half|half2|late)$/.test(sit)) a = a.concat(FAN[sit + sd] || []);
      if (idle) { if (sit !== 'idle') a = a.concat(FAN.idle); if (sit === 'idleW' || sit === 'idleD' || sit === 'idle0') a = a.concat(FAN.idleUp); a = a.concat(home ? FAN.idleH : FAN.idleA, cx.idle || [], CACHE.ml || []); }
      a = a.concat(cx[sit] || []);
      if (sit === 'conc' && sd === 'D') a = a.concat(FAN.concD || []);
      fl.forEach(function (f) { if (f === 'stop' ? sit === 'late' : idle) a = a.concat(DST[f] || []); });
      if (sd === 'L') a = a.filter(function (t) { return t.indexOf('ㅋㅋ') < 0; });   // drip-v1b: no ㅋㅋ while we are behind
      a = a.filter(function (t) { return core || t.charAt(0) !== '~'; }).map(function (t) { return t.charAt(0) === '~' ? t.slice(1) : t; }); }
    if (T) { a = a.concat(T[sit] || []); if (idle && sit !== 'idle') a = a.concat(T.idle || []); }
    if (!fan && SHARE.test(per) && (SHARE_SIT.test(sit) || (idle && SHARE_IDLE.test(per)))) { var sh = (FAN[sit] || []).concat(/^(half|half2|late)$/.test(sit) ? FAN[sit + sd] || [] : [], idle ? FAN.idle : []); a = a.concat(sh.filter(function (t) { return t.charAt(0) !== '~'; })); }
    return (CACHE.m[k] = a);
  }
  // Separate from the free-form conc voices (rival, troll, AI). Recompute time only when a line appears.
  function concede(beat, gap, left) {
    if (!beat) return unpackLines("J… 저게 Z>8z|; 끗$ J쉽#|J$B J까워 ㅠ|J… 숨 멎< 줄|$ ; Q$ J프#|J 진짜 J쉽#");
    if (beat === 1) {
      if (left == null) return unpackLines("괜찮J B개 Z'|#Y 집E@'|; 호흡 쉬B 8'");
      if (!left) return unpackLines("휘슬 불 때까+ 8'|마+막 w까+ 집E!|끝까+ 같$ 뛰'|J직 휘슬 안 불었>");
      if (left <= 5) return ['남은 ' + left + '분 집중하자', '마지막 ' + left + '분 힘내자', left + '분이면 기회는 와'];
      return ['괜찮아 아직 ' + left + '분', '아직 ' + left + '분 남았다', left + '분이면 충분해', '남은 ' + left + '분 다시 가자'];
    }
    if (gap > 0) return unpackLines("J직 우78 앞b|7드 +켜내'|#Z 침착@게 +키'|W비 ; 번 더 집E!");
    if (!gap) return unpackLines("#Y ; Q 8'|동점$야 B개 Z>|우7 ; 번u 더!|#Y 우7 차례#");
    return unpackLines("; Q부터 따`8'|#Y 응y@' 얘ZJ|끝까+ 포& 말'|#Y 힘내b ; Q!|우7U 할 W 있>");
  }
  Y.fcLines = { concede: concede, pool: pool, _fan: FAN, _tone: TONE, _ctx: ctxLines, _men: menLines, _dst: DST, _flags: dripFlags };
})();

/* fv-more-v1 (jacob 12-20 "채팅 대사 필요하면 더 추가"): lines written for the 7.x chat renewal, added to the same pools
   (nothing removed; same tokens). Only lines are taken from 7; the chat's look and behaviour stay as in 6.0.40. */
(function () {
  var L = window.YG && window.YG.fcLines; if (!L || L._more1) return; L._more1 = 1;
  var A = {"_fan":{"kick":unpackLines("*,i 꼭 $&'|벤치^b 누8 _올+U &e됨"),"idle":unpackLines("상e 왼쪽i 좀 열7려_|크rj ; 번 올려 볼 u;데|*,i 판정 얘& 안 _왔으I|괜히 파울 주+ 말'|저쪽 감독 속 좀 타겠<데|Q문 앞^ ; 명 더 갔으I|속U 좀 올려 볼까|W비 뒤 노릴 때 *프사$드 조심|#Z KB 있+?|{o}^b 누8 제일 무b움?|*, 최B 선W 누8 될까|_u 팔짱 끼B K_ ㅋㅋ|_U q술 메모 좀 해 볼까|발밑 조심@'|앞^ ; 명u 더 붙'|Le쪽으r ; 번u 돌려 줘|괜히 dB 받+ 말'|흘러_온 w 먼저 잡'|키퍼8 길게 차 줄까?|휘슬 불릴 때까진 뛰'|흐름 안 끊겼으I f겠#|+금 몇 분$+?|천천히 풀>U 돼|{c} 팬Z #Z >디b 봐?|감독님i 무슨 생각일까|벤치^b 누8 먼저 _올까|_ 물 ; 잔u 마YB 옴|*, 날씨< 괜찮_?|프7킥 ; 번 얻었으I|코너킥 짧게 해 K< 건 >때?|Le쪽으r 돌7< 거 f#"),"idleH":["홈 팬들 목소리 더 내자"],"idleA":unpackLines("y정^b $&I &쁨U 두 배"),"idle0":["기선 잡게 먼저 넣자"],"idleW":["오늘 승리 냄새 난다"],"halfD":unpackLines("qL엔 둘 # 안 밀렸z|후L엔 먼저 앞bB 싶#|점W< 같i데 #Z >땠>?|후L^ 누8 ; Q 더 넣_|무승부r 쉬러 8z"),"halfL":unpackLines("쉬< 동안 마l #잡'|qL 밀린 건 후L^ 갚'|후L엔 ; Q씩 따`붙'|J쉬운 qLi 여&까+|후L 추격q^ 힘 좀 내'|#Z 쉬B 정신 차7'"),"half2D":unpackLines("+금부터 ; Q 싸움|후L^ 균형부터 깨'|후L^ 웃을 팀i 우7|J직 승부< LL$야|점W< 같JU $젠 #르#|여&b부터 앞b K'"),"half2L":unpackLines("후L^ 쫓J갈 W 있+|후L엔 ; Q씩 따`8'|+금부터 Lq &e;#|밀렸>U #Y 출발|후L$ 있으k 희망U 있#|; Q u회부터 @'|여&b부터 #Y 따`붙'|후L엔 &회 더 많$ uZ'|추격할 땐 초L$ E요해|뒤+B 있>U 급해+진 말'"),"lateD":unpackLines("$er 비&긴 J쉽#|여&b ; Q 넣으I 난7 난#|동점$` Y간$ 더 J깝z|>떻게든 ; Qu 더 8'|J직 승부 볼 W 있#"),"lateL":unpackLines("+금 ; Q$ 절실해|; Q$`U 더 따`8'|u회할 &회 ; 번u *I f겠#|점W 차 생각 말B 일단 ; Q|밀7B 있>U 끝까+ 본#"),"ftW":unpackLines("승7 챙겼#|승7r 마무7"),"ftD":unpackLines("승부를 못 8렸z|비겼>U B생했+|비긴 d& 복&@러 감|그래U 끝까+ 봤#|$er 무승부`k|#l엔 ; Qu 더|무승부 여운$ &z|#l엔 꼭 $&B 말'")},"_tone":{"joke":{"goal":unpackLines("환호@# 마우j 날렸z|와 $ Q^ 졸l$ U망감|ZB 있던 귤 실종됨|박W 치느` 게임 패드 놓침"),"conc":unpackLines("치킨 ZB 얼l 됐#|실점^ 입맛U 실종|일단 먹던 건 내려놓'|화I 잘못 켰_ 확인 E|과'8 갑'& 싱거워짐|방금 내 표정i 편집 좀"),"ftW":unpackLines("&분 fJb 분7W거U 8능|승7 축@ 케$크< 빵으r e체|*,i 설거+U 춤추Ib 함|잠 안 *k 내일 알람 두 개|우승; 줄 알겠z 내 표정|+금 웃#8 광e J픔"),"ftL":unpackLines("입맛 잃었<데 배B픈 건 뭐+|배달 앱U 조용히 닫<#|축구;테 위r받으러 왔<데|패배 복&< 꿈^b 할게|*,i 담요랑 L성회|웃긴 짤$_ 좀 찾으러 감"),"bigU":unpackLines("Q 쓰려# 백j페$j 꾹|내 점프u 높았#|Q$`B K낸 거 취소함|벌떡 일>난 김^ 물 좀|wK# 내8 멀7 튀> 올랐z"),"bigT":unpackLines("심t$ 잠깐 집 _갔# 옴|내 비명^ 폰 잠금 풀림|W명 연t할 간식 구함|@마터I 7모컨 물>뜯을 뻔|휴 $불 뒤^b _왔#|방금 &절; 척함|쫄Jb 과' 두 봉+ 뜯l")},"doom":{"idle":unpackLines("$ Y간e^ , 떨7더`"),"goal":unpackLines("환호@#8 j코>부터 #Y 봄|J &쁘긴 ;데 손$ 떨려|잠깐u 웃B #Y 긴t해야+|왜 넣B _I 더 겁_냐|Q 봤<데U 못 쉬겠l"),"idleW":unpackLines("+금$ 제일 위험; 거 알+|앞bk까 Y계8 멈췄_|$ 7드 절e 못 놓<#|_;텐 $ 점WU J슬J슬해|$&B 있으k 눈을 못 떼겠z|휘슬 울릴 때까+ 조용히 있을래"),"ftW":unpackLines("끝났>? 그럼 $제 웃>U 돼?|#Y Kk까 진짜 승7z|d& 종료 글' KB 겨우 안심함|결과 KBb야 >깨^ 힘$ 풀림|$렇게 &쁜데 왜 녹초8 됐+|*,i 악몽i 안 꾸겠#"),"bigT":unpackLines("일단 손부터 좀 펴'|저렇게 ; 번 더 *I 큰일임|+금U 8슴$ 덜컥거려|_쁜 예감 진짜인 줄 알았#|방금i 눈을 못 뜨겠더`"),"late":unpackLines("막판^ 꼭 무슨 일$ 생&더`|_ $제 채팅u 볼게|$ Y간$ 제일 싫>|손 떨려b 점W 확인U >려움|종료 휘슬 q엔 절e 못 믿l")},"stat":{"goal":unpackLines("우7 득점 @_ 더 &록|+금 점W {s} 메모했#|$번 Qi >느 위치^b _왔+?|$ Q 넣B &e 득점i 얼마야?|+금 득점 Y간U &록해 둬야+|#l^ 득점 분포^ $ QU 넣'|Q Z>8I 일단 &록부터 본#"),"ftL":unpackLines("실점 Y간e부터 복&해 K'|진 d& &록U 남겨야 비교@+|슈팅 차$8 결과^ 얼마_ 컸을까|&회 e비 득점부터 비교해야+|양쪽 W비 &록 좀 KB 싶z|결과8 쓰7k 숫' K&U >렵#")},"tac":{"conc":unpackLines("W비 사$8 벌>진 건8?|세컨볼 e비< >땠+?|그 q^ w >디b 놓쳤+?|w 8진 선W;테 붙을 W 있었_|w간 허용; +점부터 K'|실점 직q^ 커버8 8능했을까|누8 먼저 L응할 W 있었+?"),"half":unpackLines("qL^ w 돌린 방향부터 K'|후L엔 좀 더 좁게 갈까|W비 q환 속U< >떻게 봤>?|후L엔 >느 쪽으r 압박할까|세트피j 배치U 바꿔 볼 u해")},"newb":{"idle":unpackLines("Q`인을 # 넘>야 Q$죠?|Q킥i 언제 @< 거예요?"),"goal":unpackLines("$럴 때 # 같$ 일>_요?|방금 넣i 선W K통 >디b 뛰>요?|Q 세7머k< 매번 달`요?|Q 넣으I >느 팀$ 먼저 차요?|저런 tIi 몇 번씩 KB 싶z요"),"bigU":unpackLines("J $런 게 찬j`< 거죠?|저 tI ; 번 더 볼 W 있>요?|저u Z>간 줄 알았>요?|#Z 방금처럼 J쉬우I 뭐래요?|#l엔 넣을 W 있겠죠?|저런 &회 '주 와요?"),"sub":unpackLines("교체U &록^ 남J요?|방금 Z>간 선W 잘해요?|같i '7끼7u 바꿔요?|교체 선WU 평점 생겨요?|선W 여러 명 같$ 바꿀 W 있>요?|교체할 때 d&8 잠깐 멈추죠?")},"caster":{"idle":unpackLines("Ey^b 누8 주U권을 잡을까요|양 팀 #l 선택을 K겠습k#|측I을 활용할 여+8 있을까요|역습을 노릴 &회8 올까요|q방 움직임을 눈여겨KY죠|Ey 배치를 살펴K겠습k#|+금부터 체력U E요@죠|>느 쪽으r q개할까요|측I^b &회8 날까요|W비 집E력$ E요합k#|Ey^ 주목해 KY죠|#l 움직임을 &#립k#|역습U d계해야겠죠"),"half2":unpackLines("$제 진영을 바꿔 Y작합k#|후L 초L^ 주목해 KY죠|후L^< 누8 웃게 될까요|두 팀 #Y 맞섭k#|' $제 후L 휘슬입k#"),"goal":unpackLines("w$ Q`인을 넘었습k#!|득점의 주인wi {g}!|Q$ _옵k#! {c}입k#!|Q문을 열>젖힙k#!|' $ 순간^ ; Q 추8합k#!"),"half":unpackLines("$제 @프타임으r 갑k#|qL을 $렇게 마무7합k#|qLq 휘슬$ 울립k#|두 팀 잠Y 숨을 B르겠습k#|qL &록U ;번 KY죠|잠Y 후 후Lq$ $>집k#"),"ftW":["승리를 알리는 종료 휘슬입니다","이 경기 잡아내는 {c}입니다","오늘은 {c|가} 웃습니다","마지막에 웃는 팀은 {c}입니다","승리의 순간을 맞는 {c}입니다","이렇게 승부가 결정됩니다!"],"bigU":unpackLines("&회< 있었+u 득점i 없습k#|마무78 J쉽z요|Q까+ $>+진 않z요|; Q을 &e할 u했죠|&회< 여&b 끝$ 납k#|J쉬움을 남긴 w격입k#"),"bigT":unpackLines("위험했던 tI을 벗>납k#|실점i I; {c}입k#|상erb< J쉽겠z요|; Q을 내줄 뻔했습k#|J찔했던 순간$ +_갑k#|&회를 살7+ 못; {o}입k#"),"sub":["선수 교체로 변화를 줍니다","벤치에서 교체 카드를 꺼냅니다","이제 {p|가} 들어옵니다","새 얼굴을 투입하는 {c}입니다","교체 효과가 기대됩니다","교체 후 움직임을 살펴보시죠"],"late":unpackLines("d&8 끝을 향해 갑k#|종료 직q까+ 변화8 있을까요|Y간 싸움U E요합k#|막판 흐름을 +켜K겠습k#|끝까+ 집E해야 할 때죠|남i Y간$ 길+ 않습k#")},"fmer":{"idle":unpackLines("개인 +침U 구d@B 싶#|W석 코치`I 뭐`B 할까|매치 엔진 카메` 뭐 쓰세요?"),"goal":unpackLines("내 세$브^bU $런 Q 좀|J $ tI 2Dr ; 번 더 K'|Q 칭찬 누르B 싶#|$ 맛^ q체 d&r 봅k#|Q #Y K& 배속 낮춰야겠#")},"xfer":{"idle":unpackLines("{o}^ 영입할 선W 없_|#l^ W비 K강i >떨까|임e K낼 u; 선W 있>?|_ 같으I $적료K# 주급부터 봄|왼발 잘 쓰< 선W @_ 더 >때|w짜 영입U 찾JKB 싶#"),"ftW":unpackLines("$&k 재계약 먼저 @B 싶z|#l $적Yt까+ $er 8'|$긴 날엔 누구 팔&8 더 J까워|재계약 소식까+ Z으I 딱인데|$겼>U K강할 '7 있_요?|#른 팀^b 눈독 Z$I >쩌냐")},"prophet":{"idle":unpackLines("#l &회< 우7 쪽^ 올 것 같J|_< 막판^ 승부 난#B 본#|#li W비W8 주인w일 느낌|난 Le편^b &회 날 것 같#|#l 슈팅 Y간 맞혀 볼까|$번엔 내 촉$ 맞았으I"),"kick":unpackLines("*,i qL^ 결정 날 것 같J|선제Qi 우7`B 적> 둔#|; Q 차 승부 예상합k#|#Z 예상 점W 올려 봐|*,i 왠+ 무실점 느낌|_< #득점^ ; 표"),"late":unpackLines("끝_& 직q^ &회 ; 번 온#|막판 승부< 세트피j^ ; 표|+금 끄I 후회할 느낌|J직 내 예상 바꿀 생각 없l|마+막^ 영웅$ _올 듯|#l ; 번$ 승부처일+U")},"old":{"idle":unpackLines("예q엔 결과를 신문으r 봤+|낡i 머플러 J직U 쓰B 있z|세월$ 8U 응y8< &억_"),"goal":unpackLines("저런 순간i 잊히질 않+|w Z>8< 맛i 예_ +금$_|$ _$^U 벌떡 일>_게 되z|KB 또 봐U &분 f을 Q$군|내8 # >깨^ 힘$ Z>8z|허허 저 Q 참 Yy@구먼"),"ftW":unpackLines("$ 맛^ 매번 Y간 맞춰 앉<#z|옛 친구Z;테 q화 좀 돌려야+|참 B맙z $렇게 웃게 해 주k|*, 저녁엔 승7 얘&뿐$겠>|몇 년을 봐U 승7< f구먼|애Z;테 $긴 d& K여 줘야+")},"live":{"idle":unpackLines("응y석 8B 싶#|여&bU 응y8 따` 부름|q광판 글씨 잘 K$_?|j탠드^b 같$ KB 싶z|d&t 매점 8I 뭐 먹>?|직관 8I 첫 줄$ _을까|옛날 직관 사진 꺼내 K< E"),"goal":unpackLines("d&t^ 있었으I 난7 났겠#|j카프 돌7# 목 _갈 뻔|Q$`B 외치느` 숨$ 차#|# 같$ 뛰B 싶i 순간$야|응y8 첫 소절부터 #Y 간#|저 Q$I 목 쉬>U f#")},"rival":{"kick":unpackLines("우7U 승7 &y합k#|{o} 팬 친구Z$랑 같$ 왔>요|첫 Qi {o} 부탁;#"),"idle":unpackLines("여& {o} 팬Z &분 >때요|{o} K러 왔l|*,i 우78 웃'"),"goal":unpackLines("저 Qi J프#|난 &뻐할 W8 없z|$쪽i 말문$ 막힙k#|J직 휘슬 안 불었#"),"ftW":unpackLines("{o} #l엔 꼭 갚J 주'|패배< J프+u 같$ 봐b f았>요|승7 축@@B 저흰 먼저 갑k#|$쪽U 졌+u B생했>요"),"ftL":unpackLines("$겼으k $제 맘 놓B 갑k#|우7 승7 축@해요|#l e결U &e할게요|*,i {o} 팬인 게 '랑j럽#"),"ftD":unpackLines("승부< #l d&r|우7U J쉬운 건 똑같J요|비겼으k 악W@B 갑Y#|*,i 둘 # 웃& >렵z요|양쪽 팬Z #Z WB요|비긴 걸r br 놀7진 맙Y#"),"bigU":unpackLines("제발 $런 &회 더 주+ 말'|우7 심tU 좀 +켜 줘|안 Z>8b 진짜 #행|우7 팬Z # 놀랐겠#|{o} 긴t 풀+ 말'"),"bigT":unpackLines("난 {o} Q인 줄 알았l|방금 소7 +른 사람 _뿐임?|우7U 저거 잡았>야+|저건 우7 쪽$ 더 J쉽+"),"sub":unpackLines("저쪽 교체< 좀 긴t된#|{o} 벤치U B민되겠z|우7U 준비; 카드 있겠+?|교체; 쪽 집E해b 막'|새r Z>온 선W 요주의"),"half2":unpackLines("후L^ {o} Q K러 왔l|#Y Le편 팀 응y Y작|후L^U 우7 목소7 내'|우7U 후L엔 좀 더 뛰'|{o} 팬Z 후L 출석합k#"),"late":unpackLines("막판i $쪽U 떨려요|끝_& q^ 우7 ; Qu|저쪽U 떨7죠? 저U 그래요|$제 {o} 응yu @B 갑k#|우7U 휘슬 불 때까+ 본#")},"troll":{"goal":unpackLines("$게 Z>8z ㅋㅋ|드디> 내 말$ 틀렸z|$런 건 매번 해 줘야+|칭찬 ; 번$ 그렇게 >렵#|$ Qr 당분간i 참<#"),"ftW":unpackLines("$&k까 # 용b되< 거 봐|+적@던 글 일단 +웠#|승7^ 할 말$ 싹 사`짐|$겼으k #l^U 믿> 본#|욕심 좀 내b #l^U $겨 봐|내8 조용; 날i $긴 날임"),"ftL":unpackLines("Lq 좀 &e했더k|진 d&^ f았던 점 찾& >렵z|내일U $ d& 얘&@겠구_|또 믿B 본 내8 문제+|>디부터 얘&@I 되냐|*,i 총평 생략;#"),"half2":unpackLines("후Li 좀 신_게 8'|$제`U 내 말 틀7게 해 봐|잠 깨게 후L엔 ; 건 해 줘|후L KB 평8;#|후L &e해U 되냐|후L K러 온 K람 좀 있길")},"abroad":{"idle":unpackLines("여&bU 유k폼 입B KB 있>요|여&U 응y 모임 있으I f겠#|$번 E계 Y간i 맞추& 쉬웠#"),"goal":unpackLines("여&U Q$^요 #Z 봤죠?|Y간 맞춰 일>난 K람 있#|+구 Le편까+ Q 소식 q합k#|$ Qi 여& 친구Z;테U K여줄래|옆집^ 축구 K< 거 Z켰을 듯|멀7b 혼' 점프했#")},"press":{"idle":unpackLines("[d& E] 현재 {S}|[d& E] {m}분입k#|[&록] 슈팅 {sh} e {osh}|[점유율] {c} {poss}%|[#l tI] 함께 KY죠")}}};
  function put(dst, src) { for (var k in src) { var v = src[k]; if (Array.isArray(v)) { if (Array.isArray(dst[k])) Array.prototype.push.apply(dst[k], v); } else if (dst[k] && typeof dst[k] === 'object') put(dst[k], v); } }
  put(L._fan, A._fan); put(L._tone, A._tone);
})();
})();
