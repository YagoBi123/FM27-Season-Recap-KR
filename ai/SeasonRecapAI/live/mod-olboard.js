/* mod-olboard.js — board-one-v1 (jacob 12-11 "신문 하나 빼고 인터넷 커뮤니티같이 넣을까 · 에펨이랑 디시 학습해서 오마쥬하자" → card "빼지 말고 8곳으로")
 * 가판대's 8th outlet: Back of the Net, a fan community board for the person's club. An homage to Korean football
 * communities (post tags, [댓글수], 추천·비추, a best-of board, BEST comments, ㄴ replies, fixed nicknames next to
 * anonymous ㅇㅇ(81.2) posters, the pinned 경기 후 스레드, the lone pessimist) — own name, own colours, own layout.
 * No AI needed. No swearing, no hate, no abuse of real people; players are judged on the match only.
 * No repeats: M.board (kept in the column memory, per career) remembers every title/comment it used; a line comes
 * back only after the rest of its pool was used, and a match keeps the board it got first (only indices are kept).
 * Pure engine (build) + html + a click handler for tabs, opening a post and the person's own 추천/비추.
 */
(function () {
  'use strict';
  function jo(w, a, b) { var t = String(w == null ? '' : w), c = t.charCodeAt(t.length - 1); if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 ? a : b; if (/\d$/.test(t)) return /[013678]$/.test(t) ? a : b; return /(?:[lmn]|ng|[^aeiou][aeiou](?:tt?|ck|p))$/i.test(t) ? a : b; }
  function ro(w) { var t = String(w == null ? '' : w), c = t.charCodeAt(t.length - 1); if (c >= 0xAC00 && c <= 0xD7A3) { var j = (c - 0xAC00) % 28; return !j || j === 8 ? '로' : '으로'; } if (/\d$/.test(t)) return /[036]$/.test(t) ? '으로' : '로'; return /(?:[mn]|ng|[^aeiou][aeiou](?:tt?|ck|p))$/i.test(t) ? '으로' : '로'; }
  function P(w, pair) { if (pair === '로/으로' || pair === '으로/로') return ro(w); var ab = pair.split('/'); return jo(w, ab[0], ab[1]); }
  function fill(t, V) { return String(t).replace(/\{(\w+)(?::([^}]+))?\}/g, function (m, k, pair) { var v = V[k]; if (v == null || v === '') return ''; return pair ? v + P(v, pair) : String(v); }); }
  function has(t, V) { var ok = true; String(t).replace(/\{(\w+)/g, function (m, k) { if (V[k] == null || V[k] === '' || (typeof V[k] === 'number' && isNaN(V[k]))) ok = false; }); return ok; }
  function hash(s) { s = String(s); var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function n1(x) { return x == null || isNaN(x) ? null : (Math.round(x * 10) / 10).toFixed(1); }

  // ── posts: 'flags|title|body (¶ = new line)|comment pools|drawing' (flags: all must hold; !x = must not) ──
  var T = {
    경기: [
      'W|{opp} 잡았다 ㅋㅋㅋㅋ|{sc}. 오늘은 그냥 즐기자¶할 말은 많은데 일단 ㅋㅋㅋ만 치고 감|W,meta',
      'W|경기 끝나고 3줄 요약 해봄|1. {opp}전 {sc} 승¶2. {star} 오늘 미쳤음¶3. 다음 경기도 이 느낌 그대로|W,star',
      'W|오늘 경기 이 맛에 본다|90분 내내 웃으면서 본 거 오랜만¶하이라이트 벌써 두 번 돌려봄|W,meta',
      'W+away|원정 {sc} 승 보고 옴|원정에서 이기는 맛이 제일 좋음¶{opp} 홈 관중 조용해지는 순간 짜릿했다|W,go',
      'W+away|원정 승점 3 챙기는 팀 = 강팀|원정에서 이렇게 이기는 거 몇 년 만이냐¶짐 싸서 집에 가는 길이 가볍다|W,go',
      'W+clean|클린시트 무슨 일이냐|{sc}에 무실점.¶{gk} 오늘 손에 본드 붙이고 나온 줄|gk,W',
      'W+clean|무실점 승리는 맛이 다르다|실점 없는 경기가 제일 편하게 보임¶수비진 오늘 다 칭찬해|gk,W',
      'W+bigw|{gf}골 실화냐|스코어 보고 내가 잘못 본 줄¶{opp} 팬들한테 좀 미안할 정도|bigW,W',
      'W+bigw|오늘 골 세다가 손가락 모자람|{sc}.¶이런 날은 1년에 몇 번 없다|bigW,meta',
      'W+late|{min}분 골 보고 소리 지름|아랫집에서 올라올 뻔¶이래서 끝까지 봐야 됨|late,W',
      'W+late|중간에 끈 사람 손 ㅋㅋㅋ|{min}분에 다 뒤집혔다¶나는 끝까지 봤다 (자랑)|late,meta',
      'W+comeback|역전승은 못 참지|지고 있을 때 끈 사람 손 들어 봐¶나는 안 껐음 ㅋㅋ|late,W',
      'W+comeback|먼저 먹고 뒤집은 거 실화냐|실점하고 표정 굳었는데¶경기 끝나니까 웃고 있음|late,W',
      'W+streak|{run}연승 중인데 아무도 안 놀라는 거 실화냐|이제 이기는 게 당연한 팀이 됐다¶작년 생각하면 눈물 남|streak,old',
      'W+streak|{run}연승. 이 기분 오래 가자|연승 중엔 경기 날이 기다려짐¶다들 징크스 지키고 있지?|streak,W',
      'W+star|오늘 MOM {star} 아니면 누구임|평점 {sr}.¶볼 잡을 때마다 뭔가 일어남|star,W',
      'W+star|{star} 폼 미쳤다|오늘 {star:이/가} 다 했다고 봐도 됨¶이 선수 우리 팀인 거 감사하자|star,buy',
      'W+hat|{who} 해트트릭 미쳤다|공 집에 가져가라 ㅋㅋ¶오늘 하이라이트 = {who} 하이라이트|star,bigW',
      'W+shless|슈팅 {sh}개로 이긴 거 효율 무엇|{opp}{opp:은/는} {osh}개 때리고 졌음¶축구는 넣는 팀이 이긴다|tac,W',
      'W+shmore|오늘 슈팅 {sh}대{osh} ㄷㄷ|그냥 반코트 경기였음¶골이 더 들어갔어야 했는데 이긴 걸로 만족|tac,W',
      'W+upset|{oppPos}위 팀 상대로 이긴 거 맞냐|솔직히 비기기만 해도 감사했는데¶오늘 우리 진짜 강팀 같았다|W,meta',
      'W+top|1위 지켰다|승점 {pts}.¶이 순위표 캡처 안 한 사람 없지?|top,W',
      'W+sub|교체 카드 적중 ㄷㄷ|{sub} 들어오고 경기가 바뀜¶감독님 오늘 수 읽었다|tac,W',
      'W+kid|{kid} {kage}살 맞냐|평점 {kr}.¶이 나이에 이렇게 하면 나중에 어떻게 되는 거임|kid',
      'W+xgless|xG로 보면 오늘 좀 운 좋았음|{xg} 대 {oxg}.¶이긴 건 이긴 거지만 고칠 건 고치자|tac,neg',
      'W+xgmore|xG {xg} 대 {oxg} 보고 옴|숫자상으로도 우리가 앞섰다¶운 아니고 실력이었음|tac,W',
      'D|{sc} 무승부. 다들 어떰?|이긴 것 같기도 하고 진 것 같기도 하고¶승점 1이면 일단 ㅇㅋ?|D',
      'D|비긴 경기 정리.txt|좋았던 거: 안 졌음¶아쉬운 거: 못 이겼음¶끝|D,meta',
      'D+nil|0-0 90분 순삭은 아니었다|솔직히 중간에 졸았음¶그래도 실점 없는 건 칭찬|nil',
      'D+latel|{lmin}분 동점골 먹은 거 아직도 안 믿김|다 이긴 경기였는데¶오늘 잠 다 잤다|lateL,D',
      'D+wild|{sc} 이거 축구 맞냐|롤러코스터 타고 방금 내림¶심장 약한 사람은 다시보기 금지|D,meta',
      'D+shmore|슈팅 {sh}개 때리고 비긴 거 실화?|골대 앞에서 왜 다들 수줍어함¶결정력만 있었으면|tac,D',
      'D+away|원정 무승부면 선방한 거 아님?|{opp} 원정 원래 어려움¶승점 1 들고 집에 가자|D,go',
      'L|{opp}전 {sc}. 할 말 없음|오늘은 그냥 조용히 잘게¶다음 경기에서 보자|L',
      'L|오늘 경기 복기해봄 (긴 글 주의)|실점 장면 다시 보니까 한 번 흐름 넘어간 게 컸음¶다음 경기에서 고치면 된다|L,tac',
      'L+bigl|{ga}실점은 좀…|오늘 수비 어디 감¶보다가 채널 돌림|bigL,L',
      'L+home|홈에서 이렇게 지면 어떡함|관중석 분위기 싸했다¶직관 간 사람들 고생함|L,go',
      'L+latel|{lmin}분 실점 보고 리모컨 던질 뻔|버티면 승점이었는데¶마지막 집중력 문제 같음|lateL,L',
      'L+shmore|슈팅 {sh}개 때리고 진 거 억울하다|축구는 왜 이럴까¶경기력은 나쁘지 않았음|tac,pos',
      'L+slump|요즘 흐름 진짜 걱정된다|최근 3경기 {l3}패.¶분위기 반전할 방법 없냐|slump',
      'L+low|오늘 {low} 폼 왜 그럼|평점 {lr}.¶컨디션 문제인가|low',
      'L+slip|{oppPos}위한테 지는 건 좀 아니지|순위 차이 생각하면 아쉬움¶방심한 듯|L,neg',
      'L+top|1위 팀도 질 수 있다 (정신승리)|그래도 아직 1위임¶맨 위는 여전히 우리다|top,pos',
      'L+drown|강등권 진짜 무섭다|{pos}위.¶이제 매 경기가 결승전|drown,L',
      'gkgood|{gk} 오늘 선방쇼 봤냐|평점 {gkr}.¶골키퍼가 이 정도면 반은 먹고 들어감|gk',
      'possup|점유율 {poss}% 찍었다|공은 우리가 다 가지고 놀았음¶근데 그게 다는 아니라는 거|tac',
      'home+att|오늘 관중 {att}명이었다네|숫자로 보니까 더 실감남¶다음 홈경기도 가득 채우자|go,W'
    ],
    짤: [
      'W|오늘자 우리 팀 요약.jpg|설명 필요 없음|W,meta|win',
      'W|이긴 날 단톡방 상황.jpg|알림 999+|W,meta|win',
      'W+streak|{run}연승 기념 짤 투척|이 짤 연승 끝날 때까지 매 경기 올림|streak|streak',
      'W+late|{min}분 그 순간.gif|몇 번을 봐도 안 질림|late|late',
      'W+comeback|역전 순간 내 거실.jpg|이불 날아감|late|comeback',
      'W+bigw|{gf}골 넣은 날 감독님 표정|웃음 참는 중|bigW|rout',
      'W+clean|오늘 우리 골문.jpg|자물쇠 걸어 둠|gk|wall',
      'W+away|원정 승리 후 버스 안.jpg|노래 부르면서 옴|go|away',
      'W+upset|오늘 경기 예상 vs 결과.jpg|예상: 무승부면 감사¶결과: 이김|W|upset',
      'L|오늘 경기 보고 난 내 표정.jpg|할 말을 잃음|L|loss',
      'L+bigl|스코어 보고 굳은 사람.jpg|나임|bigL|thrash',
      'L+home|홈경기 끝나고 집 가는 길.jpg|발걸음이 무겁다|L|homeLoss',
      'L+latel|마지막 5분 나.gif|막판 실점 보고 무너짐|lateL|lateLoss',
      'L+slump|요즘 내 응원 상태.jpg|그래도 안 놓음|slump|slump',
      'D|무승부 보고 난 팬들 상태.jpg|애매함 그 자체|D|draw',
      'D+nil|0-0 경기 시청 후기.jpg|졸다 깨다 반복|nil|nil',
      'D+wild|{sc} 경기 본 내 심장.jpg|아직도 뜀|D|wildDraw',
      'top|순위표 캡처 박제함|언제 또 볼지 모르니까|top|top',
      'race|선두 추격 중인 우리 팀.jpg|{gap}점 차 거의 다 옴|race|race',
      'drown|강등권 탈출 작전 회의.jpg|작전명: 일단 이기자|drown|drown',
      'inj|의무실 앞에 줄 선 우리 선수들.jpg|빨리 나아라|inj|injury',
      'arr|새로 온 {arr} 첫 훈련 상상도|적응 화이팅|arr|window',
      'any|감독님 오늘 표정 모음|희로애락 다 있음|meta|calm'
    ],
    뇌피셜: [
      'top+proj|이 페이스면 승점 {proj} 찍음 (계산해봄)|경기당 {ppg}점으로 시즌 끝까지 가면 이렇게 나옴¶계산 틀렸으면 지적 ㄱ|pred,top',
      'W|감독 재계약 각이다|이사회 표정 보면 앎¶계약서 프린트 중이라 카더라 (뇌피셜)|pred',
      'next|단독) 다음 경기 선발 맞혀 봄|{star} 선발 확정 (내 머릿속에서)¶틀리면 머리 박음|pred,next',
      'arr|{arr} 다음 경기 선발 각?|훈련 영상 보니까 폼 좋아 보이던데 (안 봄)|arr,pred',
      'L|이번 주 훈련 강도 두 배 될 듯|감독 표정이 그랬음¶선수들 이번 주 고생 좀 하겠네|pred,L',
      'streak|이 연승 언제까지 갈까 투표 ㄱ|난 {run2}연승까지 본다¶댓글로 숫자 하나씩|pred,streak',
      'race|선두랑 {gap}점 차, 뒤집힌다 이거|{leader} 남은 일정 보니까 빡셈¶한 달 안에 1위 간다 (뇌피셜)|race,pred',
      'drown|잔류 마지노선 계산해봤다|남은 경기 절반만 이기면 산다¶근데 그게 어렵지|drown,pred',
      'kid|{kid} 빅클럽 링크 뜨기 전에 재계약하자|이 폼이면 스카우트들 줄 섬¶진짜 지켜야 함|kid,buy',
      'star|{star} 이번 시즌 올해의 선수 각|오늘 평점 {sr}.¶이대로만 가면 무조건|star,pred',
      'next|다음 경기 스코어 맞히기 ㄱ|{next}전 2-1 승 걸고 감¶맞히면 골망 보내 줘|pred,next',
      'D|다음 경기 무조건 이긴다. 이유는 없음|느낌이 그래¶댓글로 스코어 맞히기 ㄱ|pred,D',
      'slump|징크스 하나씩 털어놓자|나 이긴 날 입은 티 안 빨고 있음 (미안)¶다들 뭐 하냐|pred,slump'
    ],
    질문: [
      'next|{next}전 선발 누구 넣어야 됨?|다들 생각하는 베스트 11 좀¶나는 {star} 중심으로 감|next,tac',
      'inj|{inj} 언제 복귀함?|{injw}{injw:이/가}라던데 {injd}면 언제쯤이냐|inj',
      'any|직관 처음 가는데 꿀팁 좀|원정석이랑 홈석 분위기 차이 큼?¶응원가 미리 외워 가야 함?|go',
      'low|{low} 계속 써야 됨?|오늘 평점 {lr}.¶대체자 있으면 추천 좀|low',
      'L|전술 바꿔야 되는 거 아님?|포메이션 바꾸면 나아질까¶전술 잘 아는 사람들 의견 좀|tac,L',
      'arr|{arr} 어떤 선수임?|{arrfrom}에서 왔다는데 아는 사람?|arr',
      'any|이번 시즌 유니폼 살 만함?|등번호 누구 걸로 할지 고민 중¶추천 받음|meta,star',
      'next+naway|{next} 원정 같이 갈 사람?|기차표 알아보는 중¶혼자 가긴 좀 그렇다|go,next',
      'top|1위 팀 팬은 어떤 마음으로 봐야 됨?|처음이라 적응 안 됨 ㅋㅋ¶불안한 게 정상임?|top,old',
      'any|경기 다시보기 어디서 봄?|오늘 놓쳐서 하이라이트라도 보고 싶음|meta',
      'D|오늘 무승부 몇 점짜리임?|10점 만점에 5점? 6점?¶다들 점수 좀|D'
    ],
    이적: [
      'any|겨울에 {needpos} 하나만 사자|지금 스쿼드면 부상 하나 나면 끝¶예산 {budget}이면 하나는 되지 않음?|buy',
      'arr|{arr} 영입 평가 중간 점검|{fee} 주고 데려왔는데¶지금까지는 괜찮은 듯|arr,buy',
      'any|이적 루머 정리.txt (전부 뇌피셜)|1. 우리 {star} 노리는 팀 있다 카더라¶2. 근데 안 팔 듯¶3. 출처: 내 꿈|buy,pred',
      'inj|{inj} 빠진 동안 임대라도 데려오자|{injd} 비면 스쿼드 구멍 큼|inj,buy',
      'star|{star} 지키자. 무조건|오늘 같은 경기 보면 다른 팀들이 가만있겠냐¶재계약 소식 좀|star,buy',
      'kid|유스에서 올릴 애 없냐|{kid} 보니까 유스 믿어볼 만함|kid',
      'L|지금 스쿼드로 버틸 수 있냐|뎁스가 너무 얇다¶보강 없으면 겨울이 걱정|buy,L'
    ],
    일반: [
      'any|오늘 경기 직관 후기|날씨 좋고 응원 좋았음¶다음엔 친구 데려간다|go',
      'W|이 팀 응원한 지 10년 넘은 사람 손|좋은 날 나쁜 날 다 봤지만¶오늘은 좋은 날로 기억할 듯|old,W',
      'W|월요일 출근이 가볍다|회사에서 축구 얘기 먼저 꺼낼 예정¶다들 좋은 한 주 보내셈|W,meta',
      'L|오늘은 축구 얘기 금지|딴 얘기 하자. 점심 뭐 먹었냐|L,meta',
      'W+high|솔직히 {pos}위는 아직 의미 없다|시즌은 길다¶들뜨기엔 이르다고 봄|neg',
      'L|그래도 응원은 한다|지는 날도 우리 팀¶다음 홈경기 간다|pos,L',
      'fansup|요즘 게시판 분위기 최고네|다들 들떠 있는 거 보기 좋다¶이럴 때일수록 차분하게 ㅋㅋ|meta,W',
      'fansdown|게시판 너무 어둡다|다들 힘내라¶우리가 안 믿으면 누가 믿냐|pos',
      'D|무승부 = 승점 1. 끝|분석 금지. 오늘은 그냥 잠|D,meta',
      'next|다음 상대 {next} 어떤 팀임?|{npos}위던데¶상대해 본 사람 정보 좀|next',
      'W+away|원정 다녀온 사람? 분위기 어땠냐|중계로 봐도 원정석 소리 다 들렸음|go',
      'any|{club} 응원가 중에 제일 좋은 거 뭐임|난 골 넣고 나오는 그거¶제목은 모름|meta,old',
      'nil|0-0 보는 법 터득함|기대 안 하면 실망도 없다¶오늘도 득도함|nil,meta',
      'W+high|이 순위 너무 익숙해지면 안 됨|높이 있을수록 겸손하게¶근데 기분은 좋다 ㅋㅋ|neg,top'
    ]
  };
  // the pinned post-match thread
  var PIN = ['📌 {opp}전 경기 후 스레드 · {resk} {sc}', '{md} {ha} {opp}전 {sc}.¶{goalline}¶경기 얘기는 여기서 자유롭게. 선 넘는 글은 운영봇이 치웁니다.'];

  // ── comments by pool ──
  var C = {
    W: ['ㅋㅋㅋㅋㅋ 오늘 같은 날만 있었으면', 'W:이 맛에 축구 본다 ㄹㅇ', '오늘은 다 같이 행복하자', '이긴 날은 하이라이트 세 번 봄', '단톡방 난리 났다', '내일 출근 안 힘들 듯', '이기니까 야식이 더 맛있음', '오늘 경기는 저장해 둠', '승점 3 개꿀', '경기 끝나고 응원가 계속 흥얼거리는 중', '이긴 날 게시판은 새로고침이 즐겁다', '오늘은 다들 착해 보임 ㅋㅋ', '이런 경기만 하면 시즌권 값 한다', '자기 전에 한 번 더 보고 잔다'],
    D: ['승점 1 감사합니다…', '이긴 것도 진 것도 아닌 이 기분', '비겼는데 왜 진 기분이냐', '원정이면 나쁘지 않지', '다음 경기 이기면 됨', '중간에 졸았다 깸', '무승부는 다음 경기 보고 평가하자', '애매하다 애매해', '승점 1이 나중에 크게 돌아올 수도', '본전은 했다'],
    L: ['오늘은 조용히 퇴장', '다음 경기 보자', '하… 할 말은 많지만 참는다', '진 날 게시판 오는 거 아닌데', '진 경기는 빨리 잊자', '오늘 하이라이트는 안 볼 거임', '패배도 시즌의 일부다 (정신승리)', '이럴 때 우리끼리 싸우지 말자', '울면서 잠', '한 경기 졌다고 끝나는 거 아님'],
    streak: ['{run}연승은 진짜 오랜만이다', '연승 끊기지 마라 제발', '이 기세 그대로 가자', '연승 중엔 징크스 지켜야 함. 나 오늘도 같은 양말', '연승 숫자 세는 재미로 산다'],
    top: ['1위 캡처 ㄱ', '순위표 맨 위에 우리 팀 있는 거 어색함 ㅋㅋ', '아직 초반이다 (근데 기분은 좋음)', '이 순위 시즌 끝까지만', '1위 팀 팬 된 기분 최고'],
    slump: ['분위기 반전은 한 경기면 됨', '요즘 경기 보는 게 좀 힘들다', '그래도 믿는다', '훈련장 분위기 궁금하다', '이럴 때 이겨야 진짜 팀이다'],
    star: ['{star} 오늘 진짜 미쳤음', '{star} 없었으면 어쩔 뻔', '{star} 재계약 소식 언제 나옴', '{star} 유니폼 사러 간다', '평점 {sr} 납득', '{star} 볼 잡으면 일단 기대됨'],
    low: ['{low} 오늘은 좀 아쉬웠다', '{low}도 사람이다. 다음 경기 보자', '컨디션 안 좋아 보이긴 했음', '비난 말고 다음 경기 기다려 보자', '{low} 쉬게 해 주는 것도 방법'],
    kid: ['{kid} 성장 속도 무엇', '{kid} 무조건 지켜야 한다', '유스 출신이 잘하면 더 기분 좋음', '{kage}살에 저러면 반칙 아님?', '{kid} 이름 외워 둬라'],
    inj: ['{inj} 빨리 돌아와라', '{injd}면 생각보다 길다', '의무팀 화이팅', '부상만 없었으면…', '복귀하면 바로 선발 각'],
    arr: ['{arr} 적응만 하면 무조건 터짐', '{fee} 값 하는 중?', '{arr} 첫 골 언제 나오냐', '새로 온 선수는 시간 좀 주자'],
    next: ['{next}전이 진짜 시험이다', '{next}전 직관 간다', '{next} 상대 전적 어땠더라', '다음 경기도 이 라인업 그대로 가자', '{next}전 이기면 분위기 확 산다'],
    tac: ['점유율보다 중요한 건 결정력', 'W:중원 싸움에서 이겼음', 'WD:측면 공격 잘 먹혔다', 'LD:수비가 너무 뒤로 물러서 있었음', '전술 얘기 시작하면 밤샘 각 ㅋㅋ', '기록지 보면 답 나온다', 'W:교체 타이밍 좋았다'],
    gk: ['{gk} 선방 아니었으면 끝났다', '골키퍼 폼 미쳤음', '{gk} 평점 {gkr} 납득', '오늘 골키퍼한테 밥 사 줘야 함'],
    late: ['{min}분 그 순간 소리 질렀다', '끝까지 본 사람만 아는 기쁨', '중간에 끈 사람 손 ㅋㅋ', '그 골 들어갈 때 소름 돋음'],
    lateL: ['{lmin}분은 너무하잖아', '마지막 5분만 버텼으면', '막판 집중력 문제다', '추가시간이 원수'],
    bigW: ['스코어 보고 두 번 확인함', '이런 날 흔치 않다', '골 너무 많아서 셀 수가 없음 ㅋㅋ', '오늘 득실차 장사 제대로 함'],
    bigL: ['실점 세다가 포기함', '오늘은 기억에서 지우자', '이런 날도 있다… 있으면 안 되지만', '수비진 오늘 단체로 휴가 감'],
    nil: ['0-0도 축구다', '심심했지만 무실점', '골은 다음 경기에', '졸다가 봐서 기억이 없음'],
    drown: ['잔류 싸움은 지금부터', '잔류만 하자', '매 경기가 결승전이다', '남은 경기 일정 보니까 더 무섭다'],
    race: ['{leader} 바짝 따라붙자', '승점 {gap}점이면 금방이다', '선두 경기 결과도 같이 보게 됨'],
    pred: ['말한 대로 되면 박제한다', '이거 맞으면 골망 가자', '예언 틀리면 머리 박는 거 맞지?', '뇌피셜 치고는 그럴듯함', '출처: 꿈 ㅋㅋ', '지난번 예언 맞힌 사람이다 이 사람'],
    buy: ['예산 생각하면 쉽지 않을 듯', '살 거면 빨리 사자', '이적시장 열리면 또 새로고침 지옥', '스카우트팀 일 좀 해라 ㅋㅋ', '파는 것보다 지키는 게 먼저'],
    go: ['직관 부럽다', '원정석 응원 소리 중계에서도 다 들림', '다음엔 나도 간다', '직관 승률 어떻게 됨?', '경기장 가면 확실히 다르긴 함'],
    old: ['오래 본 사람만 아는 감동', '예전 생각하면 지금이 꿈 같다', '이 팀 응원하면서 별일 다 본다'],
    meta: ['3줄 요약 좀', '글 잘 썼네 추천', '이건 골망 가야 함', '박제 완료', '출근길에 보다가 웃음 참음', '자려다가 다시 옴', 'ㄹㅇㅋㅋ', 'ㅇㅈ', '인정하는 부분', '이 글 다음 주에 다시 보자', 'W:작성자 오늘 기분 좋아 보임 ㅋㅋ', '글 보고 하이라이트 다시 봄', '제목 보고 들어왔다가 웃고 감'],
    neg: ['아직 시즌 초반이다', 'W:들뜨면 꼭 미끄러지더라', '솔직히 경기력은 별로였음', 'W:오늘은 운이 좀 따랐다고 봄', '다음 경기 지면 다 소용없음'],
    pos: ['그래도 경기력은 괜찮았음', '한 경기 졌다고 끝 아니다', '다음 경기 이기면 다 잊힘', '오늘 배운 게 더 많다고 본다']
  };
  // the pinned 경기 후 스레드: lines about this match ('W:' / 'L:' / 'D:' / 'WD:' / 'LD:' = only after that result)
  var TH = ['오늘 MOM 투표 ㄱ. 난 {star}', 'W:{g1} {g1m}분 골 다시 봐도 좋다', 'W:선제골 들어가고 나서 편하게 봄', '하프타임에 불안했던 사람 나만?', 'W:경기 전엔 솔직히 질 줄 알았다', 'L:경기 전엔 이길 줄 알았다', '중계 화질은 별로였는데 경기는 끝까지 봤다',
    '경기 끝나고 선수들 인사하러 온 거 좋았음', 'W:{opp} 팬들 조용해진 거 들림?', '다음 경기도 여기서 보자', 'W:후반에 좀 밀렸는데 잘 버텼다', 'L:후반에 한 번 흐름 넘어간 게 컸다', 'D:끝나고 나니까 승점 1이 소중하다', 'WD:무실점은 칭찬해야 함', '오늘 주심은 무난했던 듯', 'W:중계진도 오늘 신났더라',
    '{star} 평점 {sr} 실화냐', '라인업 보고 걱정했는데', '{next}전도 이 스레드에서 만나자', 'L:다음 경기는 꼭 이기자', 'W:오늘 같은 경기면 매주 직관 간다', 'D:마지막 10분이 제일 길었다', '관중석 분위기 중계로도 느껴졌다', '스레드 새로고침하면서 봄 ㅋㅋ'];
  function strip(s) { return String(s).replace(/^(W|L|D|WD|LD):/, ''); }
  function thOk(s, c) { var m = /^(W|L|D|WD|LD):/.exec(s); if (!m) return true; if (m[1] === 'WD') return c.res !== 'L' && !c.ga; if (m[1] === 'LD') return c.res !== 'W'; return m[1] === c.res; }
  var RE = { neg: ['W:ㄴ 오늘은 좀 즐기자 ㅋㅋ', 'ㄴ 비관론 금지', 'ㄴ 그건 맞는 말이긴 함', 'ㄴ 이 형 또 왔네 ㅋㅋ', 'WD:ㄴ 그래도 승점은 승점이다', 'W:ㄴ 이긴 날까지 그러기냐', 'ㄴ 틀린 말은 아닌데 오늘은 봐줘', 'ㄴ 김빠지게 왜 그래 ㅋㅋ', 'ㄴ 신중한 건 좋음', 'ㄴ 이 형 매번 이럼'], pos: ['ㄴ 긍정왕 ㅋㅋ', 'ㄴ 이 형 멘탈 배우고 싶다', 'ㄴ 맞다 아직 길다', 'ㄴ 그래 그렇게 생각하자', 'ㄴ 이런 댓글이 필요했다', 'ㄴ 그래 다음 경기 보자', 'ㄴ 위로 받고 갑니다', 'ㄴ 이 형 진짜 찐팬이네', 'ㄴ 덕분에 좀 낫다'], any: ['ㄴ ㅇㅈ', 'ㄴ 222', 'ㄴ 내 말이 그 말', 'ㄴ ㅋㅋㅋ 나도'] };

  // board-one-v1 · more lines (sim: titles of the last 3 matches overlap ≤15%)
  T.경기 = T.경기.concat([
    'W|오늘 경기 평점 매겨 봄 (주관 100%)|{star} {sr} 인정¶나머지도 오늘은 다 7점 이상 주고 싶다|star,W',
    'W|{opp}전 끝. 다들 수고했다|선수들도 우리도 수고함¶오늘은 푹 자자|W,meta',
    'W|승리 버프로 오늘 야근 버틴다|퇴근길에 하이라이트 볼 생각에 웃음 남|W,meta',
    'W|이겼으니까 하는 말인데 전반은 좀 불안했다|후반에 정신 차린 게 컸음¶다음엔 처음부터 잘하자|tac,W',
    'W|오늘 경기 한 줄 평 남기고 가라|나부터: 이기는 법을 아는 팀|W,meta',
    'W+star|{star} 오늘 몇 km 뛰었냐|화면에 계속 나옴 ㅋㅋ|star,W',
    'W|오늘 같은 경기는 다시보기 각|처음부터 끝까지 다시 볼 예정¶광고 빼고 다 봄|W,meta',
    'W+home|홈 팬들 앞에서 이기는 맛|경기장 나오는데 다들 웃고 있었다|go,W',
    'W+home|홈에서는 안 진다 (이번 경기 기준)|오늘 응원 소리 진짜 컸음|go,W',
    'W+away|원정 팬들 오늘 고생했다|멀리까지 간 보람 있었네¶다음 원정도 간다|go,W',
    'W+clean+gkgood|{gk} 오늘 손에 뭐 발랐냐|막을 거 다 막음¶무실점은 골키퍼 몫이 반|gk,W',
    'W+clean|수비진 오늘 평점 다 8점 줘야 함|뚫릴 데가 없었다|tac,W',
    'W+bigw|{gf}골 차 승리 = 득실차 장사|순위 싸움에서 이게 나중에 크다¶오늘 다 쓸어 담음|bigW,tac',
    'W+bigw|{opp} 팬 게시판 가 봤는데 조용하더라|오늘은 우리가 주인공|bigW,meta',
    'W+late|{min}분까지 손에 땀 쥐고 봄|이런 경기가 제일 기억에 남는다|late,W',
    'W+streak|연승 숫자 세는 게 일상이 됐다|{run}연승.¶다음 경기도 숫자 하나 더 올리자|streak,W',
    'W+streak|이 팀 지금 지는 법을 까먹은 듯|{run}경기 연속 승리¶제발 기억하지 마라|streak,meta',
    'W+top|1위 팀 팬 된 기분 아직 적응 안 됨|순위표 볼 때마다 확인함¶진짜 우리 맞냐|top,old',
    'W+race|선두 추격 계속된다|{leader}{leader:과/와} {gap}점 차.¶이 페이스면 따라잡는다|race,W',
    'W+drown|강등권 탈출 신호탄?|{pos}위지만 오늘은 희망 봤다¶이런 경기 몇 번만 더|drown,W',
    'W+star|{star} 오늘 혼자 다 했다고 해도 됨|패스, 슈팅, 수비 다 함¶이 선수 몸값 오르겠다|star,buy',
    'W+hat|{who} 오늘 해트트릭 공 들고 퇴근|세 골 다 각이 미쳤음|star,W',
    'W+kid|{kid} 이름 외워라|{kage}살인데 경기 지배함¶유스가 이렇게 잘 크면 행복하다|kid,old',
    'W+sub|교체로 들어온 {sub:이/가} 판 바꿈|벤치 뎁스 무시하면 안 됨¶감독 용병술 인정|tac,W',
    'W+upset|오늘 이긴 거 진짜 크다|상대가 {oppPos}위였는데¶이제 우리도 무서운 팀|W,top',
    'W+gkgood|{gk} 아니었으면 오늘 몰랐다|평점 {gkr}.¶골키퍼 MOM 줘라|gk,W',
    'D|비겼다. 평가는 각자|나는 아쉬운 쪽¶다들 어떻게 봄?|D,tac',
    'D|무승부인데 경기력은 괜찮았음|운이 조금만 따랐으면¶다음 경기 기대해 봄|D,pos',
    'D|오늘 같은 무승부가 제일 피곤하다|90분 내내 긴장했는데 결과는 반반|D,meta',
    'D|승점 1이라도 챙긴 게 어디냐|지는 것보단 낫다¶다음 경기 이기면 된다|D,pos',
    'D+home|홈에서 비긴 건 좀 아쉽다|홈이면 이겨야 하는 경기였음|D,go',
    'D+nil|오늘 하이라이트는 3분이면 충분함|골이 없으니까 ㅋㅋ¶그래도 수비는 좋았다|nil,meta',
    'D+nil+gkgood|0-0 경기 최우수 선수는 골키퍼|{gk} 덕분에 승점 1|nil,gk',
    'D+wild|비겼는데 골은 {tot}개 ㅋㅋ|팝콘 경기 인정¶보는 사람은 재밌었다|D,meta',
    'D+latel|막판 동점골 먹고 멍하게 앉아 있음|이겼다고 생각했는데¶축구 진짜 모른다|lateL,D',
    'D+top|1위인데 비겼다. 괜찮냐?|선두 지키는 게 중요¶승점 1도 소중하다|top,D',
    'L|진 날 게시판 오는 사람 = 찐팬|다들 고생했다¶다음 경기에서 보자|L,old',
    'L|오늘 경기 패인 짧게 정리|1. 기회는 있었다¶2. 마무리가 안 됐다¶3. 다음엔 다를 거다|tac,L',
    'L|패배 인정. 다음 경기 이기자|변명할 거 없는 날¶털고 가자|L,pos',
    'L|{opp}한테 지는 건 진짜 싫다|이 상대만 만나면 이상하게 꼬임|L,meta',
    'L|오늘 선발 명단 좀 의외였음|평소랑 다르게 나왔던데¶이유가 있겠지|tac,L',
    'L+next|지금 제일 중요한 건 다음 경기|연패만은 막자|L,next',
    'L+away|원정에서 진 건 홈에서 갚자|원정은 원래 어렵다|L,go',
    'L+bigl|오늘 경기는 없던 걸로 하자|기억에서 삭제함¶다음 경기 기다린다|bigL,meta',
    'L+top|1위 팀 패배 후기|이 기분 오랜만이네¶다시 시작하자|top,L',
    'L+slump|연패 끊을 방법 같이 생각해 보자|라인업 바꾸기? 전술 바꾸기?¶다들 의견 줘|slump,tac',
    'L+drown|이 순위에서 질 때마다 심장이 내려앉는다|{pos}위.¶다음 경기는 무조건 이기자|drown,L',
    'L+low|{low} 오늘 많이 힘들어 보였다|평점 {lr}.¶쉬게 해 주는 것도 방법|low,pos',
    'L+latel|추가시간 실점은 진짜 반칙이다|{lmin}분.¶그 시간만 버텼으면|lateL,L',
    'possup|공은 우리가 더 오래 가졌다|점유율 {poss}%.¶다음엔 골로 바꾸자|tac',
    'shmore|오늘 슈팅 수만 보면 우리 경기|{sh}대{osh}.¶마무리만 조금 더|tac',
    'next|다음 {next}전 미리 보기 (팬 시점)|{npos}위 팀.¶우리가 할 것만 하면 된다|next,tac',
    'any|라인업 발표 때 다들 뭐 생각했음?|나는 걱정 반 기대 반이었음|tac,meta',
    'any|오늘 경기 몇 점짜리였냐|10점 만점 기준으로 다들 한 줄씩|meta,tac'
  ]);
  T.짤 = T.짤.concat([
    'W|경기 끝나고 거실 상황.jpg|가족들이 나 이상하게 봄|W,meta|win',
    'W+star|오늘 {star} 느낌.jpg|거의 이랬다|star|win',
    'W+top|순위표 맨 위 확대 짤|확대해도 우리 팀 맞음|top|top',
    'D|비긴 날 감독 인터뷰 표정|말을 아끼는 중|D|draw',
    'L|패배 후 단톡방 상황.jpg|읽고 아무도 답 안 함|L|loss',
    'L|진 날 내 방 분위기.jpg|불 끄고 누움|L|loss',
    'any|경기장 가는 길.jpg|날씨 좋았음|go|calm',
    'W+clean|오늘 상대 공격수 시점.jpg|골대가 안 보임|gk|wall',
    'streak|연승 중 징크스 모음.jpg|같은 양말, 같은 자리, 같은 야식|streak|streak',
    'next|다음 상대 {next} 분석.jpg|분석 끝 (안 함)|next|calm'
  ]);
  T.뇌피셜 = T.뇌피셜.concat([
    'W|이 멤버 그대로 시즌 끝까지 가면 된다|부상만 조심하자¶진짜 이 조합 좋음|tac,pred',
    'pos|올 시즌 최종 순위 예상 ㄱ|지금 {pos}위인데¶난 이것보다 높게 본다|pred,top',
    'W+star|다음 이적시장에 우리 선수 노리는 팀 생긴다|{star} 링크 무조건 뜸 (뇌피셜)|pred,buy',
    'L|경질설? 아직 이르다|한두 경기로 판단하지 말자|pred,pos',
    'scorer|이번 시즌 득점왕 우리 팀에서 나온다|{who2} 시즌 {who2g}골.¶이 페이스면 가능 (뇌피셜)|pred,star',
    'next|{next}전 선발 예상해 봄|{star} 무조건 나오고¶나머지는 감독 마음|pred,next',
    'D|무승부 다음 경기는 이긴다는 징크스 있음|방금 만듦|pred,D',
    'top|1위 유지 확률 계산해 봤다|대충 60%? (근거 없음)|pred,top'
  ]);
  T.질문 = T.질문.concat([
    'any|경기장 근처 맛집 있냐|원정 팬인데 추천 좀¶경기 전에 먹고 가려고|go,meta',
    'any|응원가 가사 아는 사람?|후렴만 알아서 맨날 웅얼거림|meta,old',
    'any|선수들 등번호 바뀐 거 있음?|유니폼 사기 전에 확인하려고|meta,buy',
    'W+star|오늘 MOM 공식 발표 누구임?|난 {star}{star:이/가} 받았을 것 같은데|star,meta',
    'L|다음 경기 라인업 바꿔야 할 자리?|한 군데만 꼽자면 어디|tac,next',
    'next|{next}전 티켓 아직 있냐|매진됐을까 봐 걱정|go,next',
    'any|이 팀 처음 응원하는데 뭐부터 알면 됨?|선수 이름부터 외우는 중|old,meta',
    'inj|{inj} 부상 심한 거임?|{injw}{injw:이/가}면 좀 걸리는 거 아님?|inj'
  ]);
  T.이적 = T.이적.concat([
    'any|이번 이적시장 우리 팀 최대 과제|{needpos} 보강이 1순위라고 봄|buy,tac',
    'star|팔면 안 되는 선수 TOP 3|1. {star}¶2, 3번은 댓글로|buy,star',
    'any|임대로 쓸 만한 선수 데려오자|돈 없으면 임대가 답|buy',
    'arr|{arr} 영입 잘한 거 맞지?|{arrfrom}에서 데려왔는데 아직은 반반|arr',
    'W|지금 스쿼드 건드리지 말자|이기고 있을 때는 그대로 가는 거|buy,pos'
  ]);
  T.일반 = T.일반.concat([
    'any|이번 시즌 제일 기억에 남는 경기|아직 시즌 중이지만 하나 꼽자면|old,meta',
    'W|이긴 기념 야식 인증|치킨 두 마리 시킴|W,meta',
    'L|진 날은 산책이 답|한 바퀴 돌고 오니까 좀 낫다|L,pos',
    'any|이 팀 응원하게 된 계기 하나씩 풀어 보자|난 동네 팀이라서|old,meta',
    'any|축구 보면서 생긴 습관|골 들어가면 일단 일어남|meta,go',
    'top|1위 팀 팬으로서 지켜야 할 매너|겸손하게. 근데 자랑은 조금만|top,meta',
    'drown|다들 아직 포기 안 했지?|아직 경기 많이 남았다|drown,pos',
    'streak|연승 때마다 하는 거 있냐|나는 같은 자리에서 봄|streak,meta',
    'D|비긴 날 기분 = 미지근한 커피|마실 수는 있는데 맛은 없음|D,meta',
    'next|주말 경기 일정 다들 맞춰 놨냐|약속 다 미룸|meta,next',
    'W+away|원정 갔다 온 사람 인증 좀|부럽다 진짜|go,W'
  ]);
  [['W', ['오늘 같은 날 게시판 오는 맛', '이겼으니 된 거다', '경기 끝나고 바로 하이라이트 찾음', '오늘 MVP는 응원한 우리', '이 팀 오늘 진짜 잘했다', '이기니까 다 예뻐 보임', '오늘은 불만 없음', '역시 믿고 보는 우리 팀', '내일 회사에서 자랑해야지', '이 기분 일주일 간다', '경기 내용도 좋았다', '선수들 표정 밝더라', '이기면 장땡', '오늘 응원 보람 있다', '오늘은 칭찬만 하자', '승점 3 소중히 챙김', '오늘 경기 보고 팬 됐다는 친구 생김', '이런 날 위해 응원하는 거지']],
   ['D', ['아쉽지만 지지는 않았다', '반타작', '경기력은 나쁘지 않았음', '다음엔 이기자', '이 승점 1이 나중에 효자 될 수도', '오늘은 무난했다', '끝나고 한숨 한 번 쉼', '무승부도 나름의 맛이 있다', '골 결정력만 좀', '비긴 건 비긴 거']],
   ['L', ['내일 회사 가기 싫다', '다음 경기 응원 더 크게 하자', '이런 날도 있는 거다', '선수들도 속상하겠지', '그래도 끝까지 뛴 건 인정', '오늘은 빨리 자는 게 답', '다음 경기는 다를 거다', '감독도 답 찾을 거다', '패배는 쓰다', '한 경기 한 경기 가자', '응원은 계속된다']],
   ['meta', ['글 잘 읽었다', '제목 공감', '이 글 저장', '이건 공감 100', 'W:방금 들어왔는데 분위기 좋네', '이 사람 글은 믿고 본다', '추천 박고 감', '댓글 보러 들어옴', 'WD:오늘 게시판 재밌다', '작성자 센스 무엇', '글 길어서 3줄만 읽음 ㅋㅋ', '격하게 공감', '이 시간에 다들 안 자냐 ㅋㅋ', '나만 그렇게 생각한 게 아니었네', '정리 잘했네', '이거 보고 다시보기 틀었다', '나도 같은 생각', '다음 경기 때 또 보자']],
   ['streak', ['연승 기간엔 월요일도 좋다', '어디까지 가나 보자', '이 기세면 두 자릿수도?', '연승 깨지면 내 양말 탓']], ['top', ['1위 자리 오래 지키자', '순위표 볼 맛 난다', '위에서 내려다보는 기분', '아직 갈 길 멀다 (웃으면서)']],
   ['slump', ['바닥 찍으면 올라간다', '한 번만 이기면 풀린다', '선수들 자신감부터 찾자']], ['star', ['{star} 이번 시즌 최고 선수 아님?', '{star} 오늘 평점 더 줘도 됨', '{star} 보러 경기장 간다', '{star:은/는} 클래스가 다르다']],
   ['low', ['{low}도 언젠간 터진다', '응원하자 우리 선수다']], ['kid', ['{kid} 출전 시간 더 주자', '{kid} 보는 맛에 산다']], ['inj', ['{inj} 없는 동안 누가 메우냐', '부상 소식 들을 때마다 철렁']],
   ['arr', ['{arr} 오늘 나올 줄 알았는데', '{arr} 유니폼 벌써 샀다']], ['next', ['{next}전 이기면 분위기 최고조', '{next}전 일정 언제였지', '다음 경기도 이렇게만']],
   ['tac', ['WD:압박 타이밍 좋았다', 'WD:빌드업 훨씬 깔끔해짐', '세트피스 연습 좀 더', 'WD:수비 간격 좋았음']], ['gk', ['{gk} 반사신경 무엇', '골키퍼 장갑 바꿨냐 ㅋㅋ']],
   ['late', ['역시 축구는 끝까지', '그 골 하나로 일주일 버틴다']], ['lateL', ['시계 좀 빨리 가지', '마지막 휘슬 직전이 제일 무섭다']], ['bigW', ['오늘은 골 잔치', '이 스코어 캡처 필수']], ['bigL', ['오늘은 빨리 잊자', '다음 경기는 무조건 반등']],
   ['nil', ['그래도 지지 않았다', '0-0은 수비의 승리']], ['drown', ['한 경기씩 살아남자', '잔류하면 우승한 것처럼 놀 거다']], ['race', ['선두 미끄러지면 바로 간다', '따라가는 재미가 있다']],
   ['pred', ['이번엔 맞을 것 같은데', '틀려도 재밌으면 됨', '근거는 없지만 동의']], ['buy', ['파는 건 반대', '보강은 필요하긴 함', '돈이 문제지']], ['go', ['직관 가면 목 다 쉼', '경기장 맛집 추천 받습니다', '원정 버스 같이 타자', '직관은 사랑이다']],
   ['old', ['오래 본 팬들 다 울겠다', '그때 생각하면 지금이 꿈', '이 팀이랑 같이 늙는 중']], ['neg', ['W:한 경기 잘했다고 다 된 건 아님', 'W:상대가 약했던 것도 있다', 'W:설레발은 금지']], ['pos', ['괜찮다 아직 많이 남았다', '이럴 때 응원해야 팬이지', '다음 경기가 기대된다']]
  ].forEach(function (x) { C[x[0]] = C[x[0]].concat(x[1]); });
  TH = TH.concat(['오늘 경기 보고 다들 무슨 생각 함?', 'W:이길 줄 알았다는 사람 손', '하이라이트 올라오면 링크 좀', 'W:3점 챙겼으니 됐다', 'D:1점이라도 챙겼다', 'L:오늘은 짧게 하고 자자', '전반 끝났을 때 다들 뭐 했냐', 'W:끝나고 응원가 다 같이 부른 거 좋았음', '교체 타이밍 어땠음?',
    '라인업 나왔을 때부터 느낌 왔다', 'W:{g1} 골 장면 각도 미쳤다', '오늘 볼 점유 어땠음?', 'L:실점 장면은 다시 안 본다', 'D:비긴 거 치곤 재밌었다', '퇴근하고 바로 틀었는데 시작 휘슬 들음', '다음 경기 일정 누가 정리 좀', 'W:스레드 분위기 최고', '오늘 관중석 꽉 찼더라', '끝까지 본 사람 손']);

  // nicknames: [name, what they like to write]
  var NICK = [['원정석지박령', 'go'], ['시즌권12년차', 'old'], ['전술충', 'tac'], ['짤줍는사람', 'zz'], ['장바구니', 'buy'], ['비관론자', 'neg'], ['유스만본다', 'kid'], ['통계요정', 'tac'], ['직관러', 'go'], ['새벽에FM켬', 'pred'], ['라인업장인', 'tac'], ['이적시장중독', 'buy'], ['박제단', 'zz'], ['3층K석', 'go'], ['매점줄서는중', 'any'], ['긍정왕', 'pos'], ['골키퍼사랑', 'gk'], ['예언가(자칭)', 'pred'], ['하이라이트3회차', 'any'], ['응원가반주', 'old']];
  var CAT = ['경기', '경기', '경기', '짤', '짤', '뇌피셜', '질문', '이적', '일반', '일반'];

  // ── values for the slots ──
  function vals(c, X, B) {
    X = X || {}; B = B || {}; var x = X.x || {}, t = c.table || {}, st = c.st || {}, us = (c.goals || []).filter(function (g) { return g.us; }), them = (c.goals || []).filter(function (g) { return !g.us; });
    var by = {}; us.forEach(function (g) { if (!g.og && g.n) by[g.n] = (by[g.n] || 0) + 1; }); var who = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; })[0] || null;
    var last = us.length ? us[us.length - 1] : null, lastT = them.length ? them[them.length - 1] : null, l3 = (c.recent || []).slice(0, 3).filter(function (g) { return g.res === 'L'; }).length;
    var inj = (B.inj || [])[0] || null, arr = (B.arr || [])[0] || null, total = t.size ? (t.size - 1) * 2 : null;
    var V = { opp: c.opp, club: c.club, sc: c.gf + '-' + c.ga, gf: c.gf, ga: c.ga, md: c.md, ha: c.home ? '홈' : '원정', resk: c.res === 'W' ? '승' : c.res === 'L' ? '패' : '무',
      who: by[who] >= 3 ? who : null, star: c.star && c.star.n, sr: c.star ? n1(c.star.r) : null, low: c.worst && c.worst.r < 6.4 ? c.worst.n : null, lr: c.worst ? n1(c.worst.r) : null,
      gk: c.gk && c.gk.r >= 7.4 ? c.gk.n : null, gkr: c.gk ? n1(c.gk.r) : null, kid: c.kid && c.kid.n, kage: c.kid && c.kid.age, kr: c.kid ? n1(c.kid.r) : null, sub: c.sub && c.sub.n,
      min: last && !isNaN(last.m) ? last.m : null, lmin: lastT && !isNaN(lastT.m) ? lastT.m : null, sh: st.sh, osh: st.osh, xg: st.xg != null ? (+st.xg).toFixed(2) : null, oxg: st.oxg != null ? (+st.oxg).toFixed(2) : null, poss: st.pos,
      att: c.att ? String(c.att).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : null, pos: t.pos || x.pos || null, pts: t.pts, gap: t.gap != null ? Math.abs(t.gap) : null, leader: t.leader || null,
      ppg: t.played ? (t.pts / t.played).toFixed(1) : null, proj: t.played >= 4 && total ? Math.round(t.pts / t.played * total) : null, oppPos: c.oppPos || null,
      run: c.winRun || null, run2: c.winRun ? c.winRun + 3 : null, l3: l3 || null, next: c.next && c.next.opp, npos: c.next && c.next.pos, inj: inj && inj.n, injw: inj && inj.what, injd: inj && inj.dur,
      arr: arr && arr.n, arrfrom: arr && arr.from, fee: arr && arr.fee, budget: B.budget || null, needpos: c.ga >= 2 || (t.ga && t.played && t.ga / t.played > 1.4) ? '센터백' : '스트라이커' };
    var gl = us.filter(function (g) { return !g.og && g.n; }).map(function (g) { return g.n + (isNaN(g.m) ? '' : ' ' + g.m + '′'); });
    var fg = us.filter(function (g) { return !g.og && g.n; })[0]; if (fg) { V.g1 = fg.n; V.g1m = isNaN(fg.m) ? null : fg.m; }
    V.tot = (c.gf || 0) + (c.ga || 0); var top = (c.scorers || []).slice().sort(function (a, b) { return (b.season || 0) - (a.season || 0); })[0]; if (top && top.season >= 4) { V.who2 = top.n; V.who2g = top.season; }
    V.goalline = gl.length ? '골: ' + gl.join(', ') : c.gf ? '' : '우리 골은 없었다.';
    return V;
  }
  function flags(c, X, B, V) {
    var on = {}, d = c.gf - c.ga, st = c.st || {}, t = c.table || {}, xo = (X && X.on) || {};
    on[c.res] = 1; on.any = 1; if (c.home) on.home = 1; else on.away = 1; if (c.res === 'W' && !c.ga) on.clean = 1; if (d >= 3) on.bigw = 1; if (d <= -3) on.bigl = 1; if (!c.gf && !c.ga) on.nil = 1;
    if (c.res === 'D' && c.gf >= 2) on.wild = 1; if (xo.late || (c.res === 'W' && V.min >= 85 && d === 1)) on.late = 1; if (xo.comeback) on.comeback = 1; if (xo.lateLoss || (c.res !== 'W' && V.lmin >= 85)) on.latel = 1;
    if ((c.winRun || 0) >= 3) on.streak = 1; if (V.l3 >= 2) on.slump = 1; if (t.pos === 1) on.top = 1; if (t.pos > 1 && t.pos <= 4 && V.gap != null && V.gap <= 4) on.race = 1; if (t.pos && t.size && t.pos > t.size - 3) on.drown = 1;
    if (t.pos && t.pos <= 4) on.high = 1; if (V.who) on.hat = 1; if (V.star && c.star.r >= 7.6) on.star = 1; if (V.low) on.low = 1; if (V.kid) on.kid = 1; if (V.sub) on.sub = 1; if (V.gk) on.gkgood = 1;
    if (st.sh != null && st.osh != null) { if (st.sh >= st.osh + 5) on.shmore = 1; if (st.sh + 3 <= st.osh) on.shless = 1; }
    if (st.xg != null && st.oxg != null) { if (st.xg - st.oxg >= 0.6) on.xgmore = 1; if (st.oxg - st.xg >= 0.4) on.xgless = 1; } if (st.pos >= 60) on.possup = 1;
    if (xo.upset || (c.res === 'W' && V.oppPos && t.pos && V.oppPos <= t.pos - 6)) on.upset = 1; if (xo.slip || (c.res === 'L' && V.oppPos && t.pos && V.oppPos >= t.pos + 8)) on.slip = 1;
    if (V.next) { on.next = 1; if (c.next && !c.next.home) on.naway = 1; } if (V.inj) on.inj = 1; if (V.arr) on.arr = 1; if (V.att && c.home) on.att = 1; if (V.proj) on.proj = 1; if (V.pos) on.pos = 1; if (V.who2) on.scorer = 1;
    var m = B && B.mood; if (m != null) { if (m >= 65) on.fansup = 1; if (m <= 35) on.fansdown = 1; }
    return on;
  }
  function okF(spec, on) { return spec.split('+').every(function (k) { return k.charAt(0) === '!' ? !on[k.slice(1)] : !!on[k]; }); }

  // ── memory ──
  function mem(M) { M.board = M.board || {}; var Bm = M.board; Bm.n = Bm.n || 0; Bm.used = Bm.used || {}; Bm.done = Bm.done || {}; Bm.dk = Bm.dk || []; Bm.hist = Bm.hist || []; return Bm; }
  function lru(Bm, ns, list, ok, salt) {
    var best = [], old = Infinity; list.forEach(function (x, i) { if (!ok(x, i)) return; var u = Bm.used[ns + i]; u = u == null ? -1 : u; if (u < old) { old = u; best = [i]; } else if (u === old) best.push(i); });
    return best.length ? best[hash(salt + ns) % best.length] : -1;
  }
  function use(Bm, ns, i) { Bm.used[ns + i] = ++Bm.n; }

  // build: the board for one match. c = mod-outlets colCtx, X = app.js toonFacts ({on, x}) or null, B = {inj, arr, budget, mood, label, trends}
  function build(c, X, B, M) {
    var Bm = mem(M || {}), id = String(c.id || ''), V = vals(c, X, B), on = flags(c, X, B, V);
    var spec = Bm.done[id];
    if (!spec) {
      var used = {}, posts = [], tp = {};   // tp: one post per topic (no two goalkeeper posts in one board)
      CAT.forEach(function (cat, ci) {
        var L = T[cat], i = lru(Bm, 'p' + cat, L, function (s, k) { var a = s.split('|'); var t0 = a[3].split(',')[0]; return !used[cat + k] && !(tp[t0] && /^(gk|star|kid|low|inj|arr)$/.test(t0)) && okF(a[0], on) && has(a[1] + a[2], V); }, id + ci);
        if (i < 0) return; used[cat + i] = 1; tp[L[i].split('|')[3].split(',')[0]] = 1; use(Bm, 'p' + cat, i); posts.push([cat, i]);
      });
      // comments for each post: two from its own pools, two from the result, one community line; a reply under a contrarian
      // only the comments people see first (the likely 골망글) mark the memory; the rest pick fresh lines without using them up
      var rk = posts.map(function (p, pi) { return [pi, rankOf(id, pi, p[0], T[p[0]][p[1]].split('|')[3].split(','), c.res)]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3).map(function (x) { return x[0]; }), bu = {};
      posts.forEach(function (p, pi) {
        var a = T[p[0]][p[1]].split('|'), pools = a[3].split(','), res = c.res, cm = [], mark = rk.indexOf(pi) >= 0, take = function (pool) { var L = C[pool]; if (!L) return; var k = lru(Bm, 'c' + pool, L, function (s, j) { return has(s, V) && thOk(s, c) && !bu[pool + j]; }, id + pi + pool + cm.length); if (k < 0) return; if (mark) use(Bm, 'c' + pool, k); bu[pool + k] = 1; cm.push([pool, k]); };
        take(pools[0]); take(pools[1] || res); take(res); take('meta'); if (hash(id + pi) % 3) take(pools[0]);
        var con = res === 'L' ? 'pos' : 'neg'; if ((p[0] === '경기' || p[0] === '짤') && pools.indexOf('neg') < 0 && pools.indexOf('pos') < 0 && hash(id + 'c' + pi) % 2) { take(con); var rl = RE[con], rq = lru(Bm, 'r' + con, rl, function (s, j) { return thOk(s, c) && !bu['^' + con + j]; }, id + pi); if (rq >= 0) { bu['^' + con + rq] = 1; use(Bm, 'r' + con, rq); cm.push(['^' + con, rq]); } }
        p.push(cm);
      });
      var th = []; for (var q = 0; q < 6; q++) { var ti = lru(Bm, 'th', TH, function (s, j) { return th.indexOf(j) < 0 && has(s, V) && thOk(s, c); }, id + 'th' + q); if (ti < 0) break; use(Bm, 'th', ti); th.push(ti); }
      spec = Bm.done[id] = { p: posts, th: th }; Bm.dk.push(id); while (Bm.dk.length > 10) delete Bm.done[Bm.dk.shift()];
    }
    var bd = render(c, V, on, B, spec, id);
    if (!spec.h && bd.top) { spec.h = 1; Bm.hist = Bm.hist.filter(function (h) { return h.id !== id; }); Bm.hist.unshift({ id: id, md: c.md, opp: c.opp, t: bd.top.t, up: bd.top.up }); Bm.hist = Bm.hist.slice(0, 8); }
    bd.hist = Bm.hist.filter(function (h) { return h.id !== id; });
    return bd;
  }
  var HOT = { star: 1, late: 1, streak: 1, bigW: 1, top: 1, kid: 1, gk: 1, pred: 0.5 };
  function rankOf(id, pi, cat, pools, res) { if (pools[0] === 'neg') return -1; var h = hash(id + 'p' + pi); return ((h % 34) + (HOT[pools[0]] ? 46 * HOT[pools[0]] : 0) + (cat === '짤' ? 22 : 0) + (pools[0] === res ? 10 : 0)) * (res === 'L' && cat !== '짤' ? 0.8 : 1.2); }
  // numbers and texts (deterministic for a match)
  function render(c, V, on, B, spec, id) {
    var mood = B && B.mood != null ? B.mood : c.res === 'W' ? 70 : c.res === 'L' ? 35 : 50, mf = 0.6 + mood / 100;
    var nickOf = function (kind, salt) { var h = hash(id + salt); if (h % 10 < 3) return 'ㅇㅇ(' + (60 + h % 160) + '.' + (1 + (h >>> 8) % 250) + ')'; var L = kind === 'any' ? NICK.filter(function (n) { return n[1] !== 'neg' && n[1] !== 'pos'; }) : NICK.filter(function (n) { return n[1] === kind; }); if (!L.length || (h % 3 === 0 && kind !== 'neg' && kind !== 'pos')) L = NICK.filter(function (n) { return n[1] !== 'neg' && n[1] !== 'pos'; }); return L[(h >>> 4) % L.length][0]; };
    var posts = spec.p.map(function (p, pi) {
      var a = T[p[0]][p[1]].split('|'), pools = a[3].split(','), h = hash(id + 'p' + pi), neg = pools[0] === 'neg';
      var up = neg ? 6 + h % 12 : Math.round(rankOf(id, pi, p[0], pools, c.res) * mf), dn = neg ? 18 + h % 20 : Math.min(h % 9, Math.floor(up / 3));
      var w = nickOf(pools[0] === 'neg' ? 'neg' : pools[0] === 'pred' ? 'pred' : pools[0] === 'buy' ? 'buy' : pools[0] === 'tac' ? 'tac' : pools[0] === 'go' ? 'go' : p[0] === '짤' ? 'zz' : pools[0], 'w' + pi);
      var cms = p[2].map(function (q, qi) {
        var re = q[0].charAt(0) === '^', txt = re ? strip(RE[q[0].slice(1)][q[1]]) : fill(strip(C[q[0]][q[1]]), V), hh = hash(id + pi + 'c' + qi), cneg = q[0] === 'neg' || q[0] === 'pos';
        return { t: txt, w: nickOf(cneg ? q[0] : q[0] === 'tac' ? 'tac' : 'any', 'c' + pi + qi), re: re, up: cneg ? hh % 6 : 2 + hh % Math.max(8, Math.round(up * 0.45)), dn: cneg ? 8 + hh % 18 : hh % 5 === 0 ? 1 + hh % 3 : 0 };
      });
      cms.forEach(function (x, i) { if (x.re && i) { x.under = i - 1; } });
      return { k: 'p' + pi, cat: p[0], t: fill(a[1], V), b: fill(a[2], V).split('¶'), art: a[4] || '', w: w, up: up, dn: dn, cm: cms.length + Math.round(up * 0.35) + h % 9, view: 120 + up * 14 + h % 400, min: 0, cms: cms, neg: neg };
    });
    // newest first: a post's age in minutes after full time
    posts.forEach(function (p, i) { p.min = 4 + i * 6 + hash(id + 'm' + i) % 5; });
    var gm = posts.filter(function (p) { return p.up >= 50; }).sort(function (a, b) { return b.up - a.up; });
    if (!gm.length && posts.length) { var mx = posts.filter(function (p) { return !p.neg; }).sort(function (a, b) { return b.up - a.up; })[0] || posts[0]; mx.up = 50 + hash(id + 'gm') % 24; gm = [mx]; }
    gm.slice(3).forEach(function (p) { p.up = 31 + hash(id + p.k) % 18; }); gm = gm.slice(0, 3);   // three 골망글 a match at most, like a real best-of board
    gm.forEach(function (p) { p.hot = 1; });
    var pin = { k: 'pin', cat: '공지', pin: 1, t: fill(PIN[0], V), b: fill(PIN[1], V).split('¶').filter(Boolean), w: '운영봇', up: 0, dn: 0, cm: 120 + Math.round(mood * 4) + hash(id + 'pin') % 90, view: 3000 + hash(id + 'v') % 2500, min: 62,
      cms: (spec.th || []).map(function (q, i) { var hh = hash(id + 'th' + i); return { t: fill(strip(TH[q]), V), w: nickOf('any', 'th' + i), up: 6 + hh % 40, dn: hh % 7 === 0 ? 1 + hh % 4 : 0 }; }) };
    var pc = posts.filter(function (p) { return !p.neg; }).length, poz = c.res === 'L' ? Math.round(30 + mood / 5) : c.res === 'D' ? Math.round(45 + mood / 6) : Math.round(58 + mood / 5);
    return { id: id, V: V, posts: [pin].concat(posts), top: gm[0] || null, mood: { label: (B && B.label) || (poz >= 65 ? '들뜸' : poz >= 45 ? '반반' : '침울'), poz: Math.min(95, poz), trends: (B && B.trends) || [] }, newN: posts.length * 3 + 10 + hash(id + 'n') % 30, live: 300 + Math.round(mood * 12) + hash(id + 'l') % 400, past: (c.recent || []).slice(1, 4).map(function (g, i) { return { md: g.md || '', opp: g.opp, sc: g.gf + '–' + g.ga, ha: g.home ? '' : '원정 ', n: 140 + hash(id + g.opp + i) % 420 }; }) };
  }

  // ── screen ──
  var VLS = 'yagobi.outlets.bdvote', CUR = {}, TAB = {}, OPEN = {};
  function votes() { try { return JSON.parse(localStorage.getItem(VLS) || '{}') || {}; } catch (e) { return {}; } }
  function ago(m) { return m < 60 ? m + '분' : Math.floor(m / 60) + '시간'; }
  var TABS = [['all', '전체글'], ['hot', '⚽ 골망글'], ['경기', '경기'], ['짤', '짤'], ['talk', '뇌피셜·질문'], ['이적', '이적']];
  var TC = { 공지: '#c0392b', 경기: '#2e7d4f', 짤: '#7a4bc2', 뇌피셜: '#b26b00', 질문: '#2a6f97', 일반: '#5f6368', 이적: '#8a5a2b' };
  function listOf(bd, tab) { var P = bd.posts; if (tab === 'hot') return P.filter(function (p) { return p.hot; }).sort(function (a, b) { return b.up - a.up; }); if (tab === 'talk') return P.filter(function (p) { return p.cat === '뇌피셜' || p.cat === '질문'; }); if (tab === 'all') return P; return P.filter(function (p) { return p.cat === tab || p.pin; }); }
  function artImg(k, title) { var A = (typeof window !== 'undefined' && window.YG && window.YG.oltart) || {}; return '<figure class="bd-zz' + (A[k] ? ' on' : '') + '"><img class="ol-timg" data-k="' + esc(k) + '" alt="' + esc(title) + '"' + (A[k] ? ' src="' + A[k] + '"' : '') + '></figure>'; }
  function postHtml(bd, p, o) {
    var vv = votes()[bd.id + '|' + p.k] || 0, up = p.up + (vv > 0 ? 1 : 0), dn = p.dn + (vv < 0 ? 1 : 0), cms = p.cms.slice().sort(function (a, b) { return (b.up - b.dn) - (a.up - a.dn); });
    var best = cms.filter(function (x) { return !x.re && x.up >= 12; }).slice(0, 2), rest = p.cms.filter(function (x) { return best.indexOf(x) < 0; });
    var cm1 = function (x, b) { return '<div class="bd-cm' + (x.re ? ' re' : '') + '">' + (b ? '<span class="bd-best">BEST</span>' : '') + '<b>' + esc(x.w) + '</b><p>' + esc(x.t) + '</p><span class="bd-cv">👍 ' + x.up + (x.dn ? ' · 👎 ' + x.dn : '') + '</span></div>'; };
    return '<div class="bd-post"><div class="bd-ph">[' + esc(p.cat) + ']' + (p.hot ? ' · ⚽ 골망글' : '') + '</div><h3>' + esc(p.t) + '</h3><div class="bd-meta">' + esc(p.w) + ' · ' + (o.latest ? ago(p.min) + ' 전' : esc(bd.V.md) + ' 경기 뒤') + ' · 조회 ' + p.view.toLocaleString('en-US') + ' · 댓글 ' + p.cm + '</div>'
      + '<div class="bd-tx">' + p.b.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + (p.art ? artImg(p.art, p.t) : '') + '</div>'
      + (p.pin ? '' : '<div class="bd-vote"><button type="button" data-bdv="1" data-bdp="' + p.k + '" class="' + (vv > 0 ? 'on' : '') + '">👍 추천<b>' + up + '</b></button><button type="button" data-bdv="-1" data-bdp="' + p.k + '" class="dn' + (vv < 0 ? ' on' : '') + '">👎 비추<b>' + dn + '</b></button></div>')
      + '<div class="bd-cms"><div class="bd-cmh">댓글 ' + p.cm + ' · 추천순 몇 개</div>' + best.map(function (x) { return cm1(x, 1); }).join('') + rest.map(function (x) { return cm1(x, 0); }).join('') + '</div></div>';
  }
  function html(bd, o) {
    o = o || {}; css(); CUR[bd.id] = { bd: bd, o: o };
    var tab = TAB[bd.id] || 'all', L = listOf(bd, tab), open = OPEN[bd.id] || (bd.top ? bd.top.k : 'pin'), op = bd.posts.filter(function (p) { return p.k === open; })[0] || bd.posts[0];
    var row = function (p) { return '<tr class="' + (p.pin ? 'pin' : '') + (p.k === op.k ? ' on' : '') + '" data-bdopen="' + p.k + '"><td><span class="bd-tg" style="--c:' + (TC[p.cat] || '#5f6368') + '">' + esc(p.cat) + '</span></td><td class="ti">' + (p.hot ? '<i class="h">⚽</i>' : '') + (p.art ? '<i>🖼</i>' : '') + esc(p.t) + ' <em>[' + p.cm + ']</em></td><td class="w">' + esc(p.w) + '</td><td class="n">' + (o.latest ? ago(p.min) : '') + '</td><td class="n u">' + (p.pin ? '' : p.up) + '</td></tr>'; };
    var hist = bd.posts.filter(function (p) { return p.hot; }).map(function (p) { return { md: bd.V.md, opp: bd.V.opp, t: p.t, up: p.up, cur: 1, k: p.k }; }).concat(bd.hist || []).sort(function (a, b) { return b.up - a.up; }).slice(0, 5);
    var side = '<div class="bd-side"><div class="bd-sh">최근 골망글 TOP 5</div><ol>' + hist.map(function (h) { return '<li' + (h.cur ? ' class="cur" data-bdopen="' + h.k + '"' : '') + '><span>' + esc(h.t) + '</span><small>' + esc(h.md) + ' ' + esc(h.opp) + '전</small><em>추천 ' + h.up + '</em></li>'; }).join('') + '</ol>'
      + (bd.past.length ? '<div class="bd-sh">지난 경기 스레드</div><ul>' + bd.past.map(function (g) { return '<li><span>' + esc(g.md) + ' ' + esc(g.ha + g.opp) + ' ' + g.sc + '</span><em>댓글 ' + g.n + '</em></li>'; }).join('') + '</ul>' : '')
      + '<div class="bd-sh">게시판 분위기</div><div class="bd-mood"><b>' + esc(bd.mood.label) + '</b>긍정 글 ' + bd.mood.poz + '%' + (bd.mood.trends.length ? ' · ' + bd.mood.trends.slice(0, 3).map(function (t) { return '#' + esc(t); }).join(' ') : '') + '</div></div>';
    return '<div class="bd" data-bdid="' + esc(bd.id) + '"><div class="bd-top"><b>Back of the <i>Net</i></b><span>' + esc(bd.V.club) + ' 게시판 · ' + (o.latest ? '오늘 새 글 ' + bd.newN + ' · 지금 보는 사람 ' + bd.live.toLocaleString('en-US') : esc(bd.V.md) + ' ' + esc(bd.V.opp) + '전 날의 게시판') + '</span><small>가상 커뮤니티 · 경기 기록으로 지은 글이에요</small></div>'
      + '<div class="bd-tabs">' + TABS.map(function (t) { var n = listOf(bd, t[0]).length; return '<button type="button" data-bdtab="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + (t[0] === 'hot' ? ' ' + n : '') + '</button>'; }).join('') + '</div>'
      + '<div class="bd-body"><div class="bd-l"><table><thead><tr><td>말머리</td><td>제목</td><td>글쓴이</td><td class="n">' + (o.latest ? '시간' : '') + '</td><td class="n">추천</td></tr></thead><tbody>' + L.map(row).join('') + '</tbody></table>' + side
      + '<div class="bd-foot">⚽ 골망글 = 추천 50개를 넘긴 글 · 추천·비추는 글마다 한 번 누를 수 있어요 · 욕설·비하 없는 게시판이에요</div></div>'
      + postHtml(bd, op, o) + '</div></div>';
  }
  function paint() { var T2 = typeof window !== 'undefined' && window.YG && window.YG.mods && window.YG.mods.oltoon; if (T2 && T2.paint) T2.paint(); }
  function redraw(host) { var id = host.getAttribute('data-bdid'), cur = CUR[id]; if (!cur) return; var tmp = document.createElement('div'); tmp.innerHTML = html(cur.bd, cur.o); host.parentNode.replaceChild(tmp.firstChild, host); paint(); }
  if (typeof document !== 'undefined') document.addEventListener('click', function (e) {
    var t = e.target, host = t && t.closest && t.closest('.bd[data-bdid]'); if (!host) return; var id = host.getAttribute('data-bdid'), b;
    if ((b = t.closest('[data-bdtab]'))) { TAB[id] = b.getAttribute('data-bdtab'); var L = listOf(CUR[id].bd, TAB[id]); if (L.length && !L.some(function (p) { return p.k === OPEN[id]; })) OPEN[id] = (L.filter(function (p) { return !p.pin; })[0] || L[0]).k; redraw(host); return; }
    if ((b = t.closest('[data-bdopen]'))) { OPEN[id] = b.getAttribute('data-bdopen'); redraw(host); var po = document.querySelector('.bd[data-bdid="' + id.replace(/"/g, '\\"') + '"] .bd-post'); if (po && po.getBoundingClientRect().top < 0) po.scrollIntoView({ block: 'start' }); return; }
    if ((b = t.closest('[data-bdv]'))) { var v = votes(), k = id + '|' + b.getAttribute('data-bdp'), n = +b.getAttribute('data-bdv'); if (v[k] === n) delete v[k]; else v[k] = n; var ks = Object.keys(v); while (ks.length > 300) delete v[ks.shift()]; try { localStorage.setItem(VLS, JSON.stringify(v)); } catch (x) { } redraw(host); }
  });
  var CSSON = false;
  function css() {
    if (CSSON || typeof document === 'undefined') return; CSSON = true; var s = document.createElement('style'); s.id = 'ol-board-css';
    s.textContent = '.bd{container-type:inline-size;background:#f6f6f3;color:#1d1f22;border-radius:6px;overflow:hidden;box-shadow:0 6px 24px #0007;font:14px/1.5 "Pretendard","Malgun Gothic",system-ui,sans-serif}'
      + '.bd-top{background:#23292f;color:#fff;display:flex;align-items:baseline;gap:14px;padding:10px 16px;flex-wrap:wrap}.bd-top b{font:800 19px/1.2 "Anton","Arial Narrow",sans-serif;letter-spacing:.03em}.bd-top b i{font-style:normal;color:#8fd16a}.bd-top span{font-size:12.5px;color:#c4ccd3}.bd-top small{margin-left:auto;font-size:11.5px;color:#9aa4ad}'
      + '.bd-tabs{display:flex;gap:2px;padding:0 12px;background:#e9ebe6;border-bottom:2px solid #2e7d4f;overflow-x:auto}.bd-tabs button{font:700 13px/1 inherit;font-family:inherit;padding:9px 13px;border:0;background:none;color:#444;cursor:pointer;white-space:nowrap;border-radius:5px 5px 0 0}.bd-tabs button.on{background:#2e7d4f;color:#fff}.bd-tabs button:hover:not(.on){background:#dfe3da}'
      + '.bd-body{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr)}.bd-l{min-width:0}'
      + '.bd table{width:100%;border-collapse:collapse;font-size:13px;table-layout:fixed}.bd td{padding:7px 6px;border-bottom:1px solid #e2e3de;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bd thead td{background:#eef0ea;color:#666;font-size:11.5px;font-weight:700;padding:5px 8px}'
      + '.bd td:nth-child(1){width:64px}.bd td:nth-child(3){width:104px}.bd td:nth-child(4){width:58px}.bd td:nth-child(5){width:44px}.bd tbody tr{cursor:pointer}.bd tbody tr:hover td{background:#eef4ea}.bd tr.on td{background:#e3efdc}.bd tr.pin td{background:#fff4f2;font-weight:700}'
      + '.bd-tg{border:1px solid var(--c);color:var(--c);border-radius:4px;padding:0 5px;font-size:11px;font-weight:800}.bd .ti i{font-style:normal;margin-right:3px}.bd .ti i.h{color:#2e7d4f}.bd .ti em{color:#c0392b;font-style:normal;font-weight:800;font-size:12px}.bd .w{color:#555;font-size:12px}.bd .n{color:#888;font-size:12px;text-align:right}.bd .u{color:#2e7d4f;font-weight:800}'
      + '.bd-side{padding:8px 14px 4px;font-size:13px}.bd-sh{font-weight:900;font-size:12.5px;border-bottom:2px solid #23292f;padding:8px 0 5px}.bd-side ol,.bd-side ul{margin:4px 0 6px;padding-left:20px}.bd-side li{padding:4px 0;border-bottom:1px dashed #ddd;display:flex;gap:6px;align-items:baseline}.bd-side li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bd-side li small{color:#888;font-size:11px;white-space:nowrap}.bd-side li.cur span{font-weight:800}.bd-side li.cur{cursor:pointer}.bd-side em{font-style:normal;color:#2e7d4f;font-weight:800;font-size:11.5px;white-space:nowrap}'
      + '.bd-mood{padding:6px 0 8px;color:#444}.bd-mood b{background:#2e7d4f;color:#fff;border-radius:4px;padding:1px 6px;margin-right:6px}.bd-foot{font-size:11px;color:#7a8086;padding:8px 14px;background:#eef0ea}'
      + '.bd-post{border-left:1px solid #dcded8;padding:14px 18px;background:#fff;min-width:0}.bd-ph{font-size:12px;color:#2e7d4f;font-weight:800}.bd-post h3{font-size:19px;line-height:1.35;margin:4px 0 6px;color:#1d1f22}.bd-meta{font-size:12px;color:#777;border-bottom:1px solid #e6e6e2;padding-bottom:8px}'
      + '.bd-tx p{font-size:14px;line-height:1.7;margin:8px 0}.bd-zz{margin:8px 0 0;aspect-ratio:560/250;background:#eee;border:1px solid #ddd;border-radius:4px;overflow:hidden}.bd-zz img{width:100%;height:100%;object-fit:cover;object-position:50% 40%;display:block;opacity:0;transition:opacity .25s}.bd-zz.on img{opacity:1}'
      + '.bd-vote{display:flex;justify-content:center;gap:10px;margin:12px 0}.bd-vote button{border:2px solid #2e7d4f;border-radius:8px;padding:5px 18px;font:800 13px/1.3 inherit;font-family:inherit;color:#2e7d4f;background:#fff;cursor:pointer;min-width:84px}.bd-vote button b{display:block;font-size:18px}.bd-vote button.dn{border-color:#aaa;color:#777}.bd-vote button.on{background:#2e7d4f;color:#fff}.bd-vote button.dn.on{background:#777;color:#fff}'
      + '.bd-cms{border-top:2px solid #23292f}.bd-cmh{font-size:12.5px;font-weight:800;padding:7px 0}.bd-cm{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:1px 8px;align-items:baseline;padding:6px 4px;border-bottom:1px solid #eee;font-size:13px}.bd-cm b{font-size:12px;color:#333;grid-column:1/3}.bd-cm .bd-best+b{grid-column:2/3}.bd-cm p{margin:0;grid-column:1/3}.bd-cv{font-size:11.5px;color:#777;grid-row:1/3;grid-column:3;white-space:nowrap}.bd-cm.re{padding-left:26px;background:#fafaf7}'
      + '.bd-best{background:#c0392b;color:#fff;font-size:10px;font-weight:900;border-radius:3px;padding:1px 4px;align-self:center}'
      + '@container (max-width:860px){.bd-body{grid-template-columns:minmax(0,1fr)}.bd-post{border-left:0;border-top:2px solid #23292f}.bd td:nth-child(3){width:92px}.bd-top small{margin-left:0}}';
    document.head.appendChild(s);
  }
  var api = { build: build, html: html, vals: vals, flags: flags, T: T, C: C, version: 'board-one-v1' };
  if (typeof window !== 'undefined') { window.YG = window.YG || {}; window.YG.mods = window.YG.mods || {}; window.YG.mods.olboard = api; }
  if (typeof module !== 'undefined') module.exports = api;
})();
