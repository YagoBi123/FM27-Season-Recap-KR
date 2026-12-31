/* mod-oltoon.js — toon-two-v1 (jacob 12-11 "만평도 업그레이드해줘")
 * FM Sports Daily's 6면 editorial cartoon: one pen-and-ink drawing per situation (29 drawings, original, made for 야고비;
 * each lives in its own mod-oltart-<key>.js and is fetched only when that cartoon is shown), a headline, a match tag
 * stamped on the drawing (score, minute, run, gap …) and a two-line punchline. No AI needed; with AI on, the person's
 * AI caption (app.js toonAiMaybe) replaces the built-in one.
 * No repeats: M.toon (kept in the column memory, per career) remembers every gag and headline it used and the last
 * situations; a gag comes back only after every other gag of its situation was used, a drawing is not shown twice in a
 * row while another situation fits, and a match keeps the cartoon it got first. Pure engine (pick) + html; no storage.
 */
(function () {
  'use strict';
  function jo(w, a, b) { var t = String(w == null ? '' : w), c = t.charCodeAt(t.length - 1); if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 ? a : b; if (/\d$/.test(t)) return /[013678]$/.test(t) ? a : b; return /[aeiouyAEIOUY]$/.test(t) ? b : a; }
  function fill(t, V) { return String(t).replace(/\{(\w+)(?::([^}]+))?\}/g, function (m, k, pair) { var v = V[k]; if (v == null || v === '') return ''; if (!pair) return String(v); var ab = pair.split('/'); return v + jo(v, ab[0], ab[1]); }); }
  function has(t, V) { var ok = true; String(t).replace(/\{(\w+)/g, function (m, k) { if (V[k] == null || V[k] === '' || (typeof V[k] === 'number' && isNaN(V[k]))) ok = false; }); return ok; }
  function hash(s) { s = String(s); var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // [priority, headlines, tag (stamped on the drawing), gags 'A|B']
  var S = {
    comeback: [95, ['뒤집기 한 판', '구덩이 탈출기', '후반전의 사나이들'], '{sc} 역전승', [
      '하프타임에 무슨 말을 하셨길래요?|아무 말도 안 했습니다. 표정만 보여 줬죠.',
      '지고 있을 때 무슨 생각 하셨어요?|후반전이 45분이나 남았다는 생각이요.',
      '{opp} 팬들은 벌써 집에 가던데요.|주차장에서 결과 듣고 다시 돌아오려다 말았답니다.',
      '심장에 안 좋은 축구네요.|심장 내과랑 스폰서 계약을 알아보는 중입니다.',
      '구덩이에서 어떻게 빠져나왔어요?|밧줄은 제가 당겼고, 기어 나온 건 선수들입니다.',
      '전반만 보면 강등권 팀이었어요.|그래서 후반만 방송해 달라고 했잖아요.',
      '역전승 비결이 뭡니까?|먼저 지고 있어야 합니다. 그건 자신 있어요.',
      '{who} 골 들어갈 때 뭐 하셨어요?|벤치 지붕에 머리를 박았습니다. 아직 얼얼해요.',
      '라커룸 문짝이 부서졌다던데요.|수리비는 {opp} 앞으로 청구하겠습니다.',
      '{sc}. 숫자만 보면 쉬운 경기 같네요.|숫자는 원래 거짓말을 잘합니다.']],
    late: [94, ['버저비터', '마지막 1분', '시계는 우리 편'], '{min}′ 결승골', [
      '시계 보셨어요?|아뇨, 골망만 봤습니다.',
      '{min}분 골, 계획된 겁니까?|물론이죠. 89분 동안 상대를 방심시켰습니다.',
      '{opp} 감독이 시계를 고소하겠답니다.|시계는 우리 편이 아니라 공평했을 뿐입니다.',
      '90분 내내 뭐 하셨어요?|마지막 1분을 준비했죠.',
      '관중석 심박수 측정기가 다 터졌대요.|다음 홈경기부터 구급차를 한 대 더 부르겠습니다.',
      '추가 시간이 몇 분이었죠?|딱 필요한 만큼이었습니다.',
      '경기 끝나기 전에 나간 팬들은요?|하이라이트로 보시면 됩니다. 아마 평생 돌려 보실 겁니다.',
      '{who} 선수가 그 골 넣고 뭐래요?|‘이제 집에 가도 돼요?’ 하더군요.',
      '막판 골은 운 아닙니까?|운도 90분 버틴 팀한테 옵니다.',
      '감독님은 끝까지 담담하시던데요.|손은 등 뒤에서 덜덜 떨고 있었습니다.']],
    lateLoss: [90, ['마지막 1분', '쏟아진 커피', '휘슬은 아직이었다'], '{lmin}′ 실점', [
      '90분까지는 잘했습니다.|경기는 {lmin}분까지 합니다.',
      '커피를 쏟으셨던데요.|커피가 제일 먼저 상황 파악을 했죠.',
      '마지막 휘슬 전까지 축하하지 말라고 했잖아요.|축하는 안 했어요. 숨만 돌렸죠.',
      '다 잡은 물고기였는데요.|어항 뚜껑을 안 닫았네요.',
      '추가 시간에 왜 수비를 안 바꿨어요?|바꾸려고 일어났는데 이미 들어갔더라고요.',
      '시계를 좀 빨리 가게 할 순 없었나요?|심판이 배터리를 새 걸로 갈아 왔더군요.',
      '{opp} 원정석은 지금도 노래 중이래요.|버스 출발할 때까지 부르라고 하세요. 우린 기억할 겁니다.',
      '오늘 경기를 한 줄로 요약하면요?|85분짜리 축구, 5분짜리 악몽.',
      '선수들한테 뭐라고 하셨어요?|시계 읽는 법부터 다시 가르치겠다고요.']],
    hat: [92, ['해트트릭', '공은 내 거', '세 번 두드린 문'], '{who} 해트트릭', [
      '{who} 씨, 공 가져가세요.|벌써 사인 받아서 옆구리에 꼈습니다.',
      '해트트릭 다음 목표는요?|네 골이요. 부르는 이름은 없던데 제가 지을게요.',
      '상대 골키퍼한테 한마디 하신다면요?|…오늘 밤은 조용히 두는 게 예의 같습니다.',
      '{who}의 축구화는 어떻게 하죠?|경매에 내놓으면 이적료가 나올지도 모릅니다.',
      '세 골이면 혼자 이긴 거 아닌가요?|나머지 열 명은 공 배달을 했습니다.',
      '{who} 선수 기분은 어떻대요?|공을 끌어안고 안 놓아서 장비 담당이 울고 있어요.',
      '골키퍼가 머리를 감싸 쥐고 있던데요.|세 번 부딪쳤으니 그럴 만하죠.',
      '해트트릭 공은 집 어디에 둔대요?|침대 옆이요. 가족 말로는 그 공이 자리를 더 차지한답니다.',
      '오늘 {who:을/를} 막을 방법이 있었을까요?|경기장에 안 들여보내는 것 말고는요.']],
    red: [82, ['열 명의 사나이', '빨간 그림자', '한 명 모자란 날'], '10명으로 버틴 날', [
      '한 명 빠졌는데 더 많이 뛴 것 같던데요?|원래 사람은 모자랄 때 더 뜁니다.',
      '열 명으로 버틴 비결이요?|열한 명 몫으로 뛰는 거죠. 월급은 열 명 몫이지만.',
      '퇴장당한 선수에게 한마디 하신다면요?|벌금 고지서가 제 말보다 먼저 도착할 겁니다.',
      '주심 카드가 오늘 유난히 크더군요.|그림자까지 우리 진영에 드리웠죠.',
      '수건 쓰고 나간 선수, 울던가요?|아뇨, 샤워를 일찍 해서 좋아하던데요.',
      '그 선수, 다음 경기에 못 나오죠?|덕분에 명단 짜기가 한결 쉬워졌습니다.',
      '어깨동무하고 서 있던 장면이 좋던데요.|작전이 아니라 서로 못 도망가게 한 겁니다.',
      '판정에 불만 있으세요?|있죠. 근데 벌금은 더 싫습니다.',
      '수적 열세는 어떻게 준비했어요?|훈련 때 한 명씩 빼고 해 봤습니다. 빠진 선수들이 제일 좋아하더군요.']],
    rout: [78, ['점수판 사정', '번호판이 모자라', '골 잔치'], '{sc}', [
      '다음 숫자판도 미리 꺼내 놓을까요?|꺼내 두세요. 근데 오늘 다 써서 남은 게 없어요.',
      '점수판 담당자가 땀을 비 오듯 흘리던데요.|야근 수당은 구단이 냅니다. 기쁜 마음으로.',
      '{gf}골이요? 훈련 때도 이렇게는 안 넣던데요.|훈련 상대가 우리 수비라서 그래요.',
      '{opp} 골키퍼는 오늘 공을 몇 번 주웠나요?|{gf}번이요. 허리가 괜찮은지 걱정됩니다.',
      '이게 축구 점수예요, 배구 점수예요?|농구 점수가 될 뻔했는데 참았습니다.',
      '이렇게 크게 이기면 다음 경기가 걱정되지 않나요?|걱정은 다음 경기 전날 하겠습니다. 오늘은 퇴근이요.',
      '{sc}, 상대에 대한 예의는요?|예의 바르게 {gf}번만 넣었습니다.',
      '골이 너무 많아서 기사 쓰기가 힘들어요.|골 장면만 써도 지면 두 장입니다.',
      '하프타임에 그만하자고 하셨다던데요.|아무도 안 들었어요. 저도 안 들었고요.',
      '슈팅 {sh}개에 골 {gf}개네요.|나머지 슈팅은 관중 서비스였습니다.']],
    thrash: [80, ['구멍 난 체', '수비 실종 사건', '긴 밤'], '{sc}', [
      '수비 라인은 어디 갔죠?|실종 신고 했습니다. 목격자를 찾습니다.',
      '{ga}실점… 체에 물 붓는 줄 알았네요.|체가 더 많이 막았을걸요.',
      '오늘 경기 영상 분석은요?|분석 말고 바로 삭제합시다.',
      '골키퍼에게 한마디 하신다면요?|…오늘은 아무 말 안 하겠습니다. 저도 할 말이 없어요.',
      '{opp} 팬들이 고맙다고 꽃을 보냈대요.|받아서 수비수들 자리에 놓아 주세요.',
      '수비수들이 다 누워 있던데요.|제일 안전한 자세라고 판단한 것 같습니다.',
      '하프타임 지시는 뭐였어요?|‘공이 오면 피하지 마라’였는데 다들 반대로 들었습니다.',
      '{sc}, 해명하실 게 있나요?|해명은 다음 경기에서 하겠습니다. 말로는 안 될 것 같아서요.',
      '이 점수, 기억하실 겁니까?|벽에 붙여 둘 겁니다. 훈련장 입구에.',
      '팬들께 사과하실 건가요?|사과는 했고, 환불은 회계 담당이 울면서 거절했습니다.']],
    nil: [70, ['버스 주차', '0과 0 사이', '골대 앞 주차장'], '0–0', [
      '{opp:이/가} 골문 앞에 버스를 세웠다고요?|주차비라도 받을 걸 그랬습니다.',
      '0-0은 공평하잖아요.|지루함도 공평하게 나눴죠.',
      '골 장면 하이라이트 주세요.|…광고 나갑니다.',
      '관중석에서 코 고는 소리가 들렸다는 제보입니다.|그분이 오늘 MVP입니다. 끝까지 자리를 지켰어요.',
      '버스 창문으로 상대 선수들이 웃던데요.|다음엔 우리도 견인차를 끌고 갑니다.',
      '슈팅 {sh}개에 골이 없어요.|골대가 오늘 휴무였답니다.',
      '무득점 무실점, 만족하세요?|반만요. 어느 반인지는 기자님이 고르세요.',
      '공격수가 머리를 긁적이던데요.|버스 운전면허가 없어서 그래요.',
      '90분 동안 뭐가 제일 아까웠나요?|입장료요. 팬들 거.']],
    upset: [84, ['거인 사냥', '새총 한 방', '순위표는 경기 전까지만'], '{oppPos}위 격파', [
      '{oppPos}위 팀을 잡았어요.|순위표는 경기 전에만 읽는 겁니다.',
      '새총 하나로 거인을 눕혔네요.|새총 값은 구단 예산으로 처리했습니다.',
      '{opp} 원정 꽃다발 준비하신 분?|우리가 받아 왔어요. 꽃은 그쪽이 샀고요.',
      '전력 차이가 컸는데요.|그래서 서로 몰랐던 겁니다. 우리가 얼마나 귀찮은지.',
      '이변이라고 써도 될까요?|쓰세요. 다음엔 이변이 아니게 만들 테니.',
      '{opp} 선수들이 하늘만 보던데요.|누워 있으면 하늘밖에 안 보이죠.',
      '경기 전 작전은 뭐였어요?|작은 팀답게 귀찮게 굴자, 끝.',
      '이제 상대들이 경계하겠는데요.|경계해 봤자 우리 키는 안 커집니다.',
      '관중석이 얼어붙었던데요.|녹을 때까지 기다려 주는 건 예의가 아니라서 바로 나왔습니다.']],
    slip: [80, ['바나나 껍질', '발밑 조심', '방심의 값'], '{oppPos}위에 덜미', [
      '{opp:에게/에게}요?|바나나 껍질은 늘 작은 데 있습니다.',
      '순위표 보고 방심했다는 말, 맞습니까?|순위표를 너무 열심히 봐서 발밑을 못 봤죠.',
      '이건 기록에서 지울 수 없나요?|못 지웁니다. 저도 물어봤어요.',
      '{opp} 라커룸에선 노래가 아직 안 끝났대요.|가사는 우리 수비 이야기일 겁니다.',
      '넘어지는 모습이 꽤 우아하던데요.|코트가 날려서 그래요. 비싼 코트입니다.',
      '이번 패배, 이유가 뭘까요?|공이 둥글어서요. 그리고 우리가 못해서요.',
      '상대를 얕봤다는 비판이 있습니다.|얕본 게 아니라 너무 높이 봤죠. 그래서 발밑이 안 보였고요.',
      '다음 경기 각오는요?|바닥부터 보고 걷겠습니다.',
      '구단주 반응은요?|바나나를 구내식당 메뉴에서 뺐답니다.']],
    wall: [62, ['벽돌 수비', '0의 미학', '공사 완료'], '{sc} 무실점', [
      '{sc}. 화려하진 않네요.|화려한 건 벽지고, 우리는 벽입니다.',
      '오늘의 MVP는요?|벽돌 쌓은 분들입니다. 미장까지 완벽했어요.',
      '골은 조금, 실점은 0.|가계부로 치면 흑자입니다.',
      '공격수들이 수비수한테 밥 사야겠어요.|벌써 예약했대요. 수비수들이 고른 집으로.',
      '{opp} 공격수가 허리에 손 올리고 서 있던데요.|벽돌 하나 빼 달라는 요청은 거절했습니다.',
      '무실점 비결이 뭡니까?|안전모 쓰고 일하면 안 다칩니다.',
      '슈팅을 {osh}개나 맞았는데요.|벽은 맞으라고 있는 겁니다.',
      '지루했다는 팬도 있어요.|벽 구경은 원래 지루합니다. 대신 무너지지 않죠.',
      '클린시트 기념으로 뭘 할 겁니까?|벽에 한 줄 새기죠. 아, 칠은 하지 마세요.']],
    away: [50, ['원정 기념품', '남의 집에서 3점', '돌아오는 버스'], '원정 {sc} 승', [
      '원정에서 승점 3점이네요.|기념품으로 챙겼습니다. 세관도 통과했어요.',
      '{opp} 홈 팬들이 조용해지던데요.|그 소리가 제일 듣기 좋습니다.',
      '돌아오는 버스 분위기는요?|올 때보다 가볍습니다. 짐은 더 많은데요.',
      '원정 응원단에게 한마디?|휴게소 간식은 감독이 쏩니다. 한 번만요.',
      '남의 집에서 이래도 됩니까?|초대받아 갔는데 빈손으로 오면 예의가 아니죠.',
      '상자 안에 뭐가 들었어요?|승점 3점이요. 생각보다 무겁더라고요.',
      '{opp} 원정 승리, 오랜만이죠?|기억 안 나면 처음이라고 씁시다.',
      '원정 체질이신가 봐요.|집에선 설거지를 시켜서요.',
      '{who} 선수가 골 넣고 원정석으로 달려갔죠.|거기가 제일 시끄러워서 방향 잡기가 쉬웠답니다.']],
    homeLoss: [56, ['빈 의자', '비 오는 홈', '손님이 이긴 날'], '홈 {sc} 패', [
      '홈에서 이러면 팬들이 표값 환불해 달래요.|환불 창구는 비 오는 날만 엽니다. 오늘처럼.',
      '우리 집에서 손님이 밥까지 먹고 갔네요.|설거지는 우리가 해야 합니다.',
      '{opp} 원정석만 신났던 하루였어요.|우리 관중석은 오늘 기도실이었습니다.',
      '끝까지 남은 팬이 있던데요.|그분께 시즌권을 한 장 더 드리고 싶습니다. 사과의 뜻으로.',
      '홈 이점은 어디 갔나요?|오늘은 손님한테 빌려줬습니다. 반납 기한은 다음 홈경기.',
      '빈 의자가 많았어요.|경기 끝나고는 더 많았죠.',
      '비까지 왔네요.|하늘도 눈치는 있습니다.',
      '팬들에게 한마디 하신다면요?|다음 홈경기엔 우산 말고 승점을 드리겠습니다.',
      '홈 성적이 걱정입니다.|집이 너무 편했나 봅니다.']],
    wildDraw: [68, ['불꽃놀이', '골, 골, 또 골', '둘 다 어지러운 날'], '{sc}', [
      '{sc}? 수비 훈련은 다음 주로 미뤘나요?|다음 달로요.',
      '지루할 틈이 없었죠.|심장도 쉴 틈이 없었고요.',
      '무승부인데 왜 이렇게 피곤하죠?|넣고 먹고 또 넣고 먹으면 그렇습니다.',
      '골키퍼 두 명이 다 어지러워하던데요.|둘 다 상을 받아야 합니다. 생존상.',
      '관중은 만족, 수비 코치는요?|불면증이요.',
      '불꽃놀이는 누가 준비했어요?|양 팀 수비수들이 합작했습니다.',
      '이긴 거예요, 진 거예요?|둘 다 했습니다. 번갈아 가면서.',
      '다음 경기도 이렇게 하실 건가요?|팬들은 좋아하고, 저는 머리가 빠집니다.',
      '골이 {tot}개나 나왔어요.|입장료 대비 최고의 경기였죠. 승점 대비는 모르겠고요.']],
    top: [72, ['꼭대기 자리', '정상의 바람', '깃발은 꽂았다'], '리그 1위', [
      '자리 좀 바꿔 주면 안 됩니까?|줄 서세요. 맨 뒤가 어딘지는 저도 모릅니다.',
      '꼭대기는 바람이 세죠?|그래도 경치가 좋습니다. 아래가 다 보여요.',
      '1위 소감은요?|내려가기 싫다는 거요.',
      '{club} 팬들이 순위표 캡처를 프로필 사진으로 바꿨대요.|매주 새로 찍으라고 하세요.',
      '다른 감독들이 바짝 쫓아오던데요.|발밑에서 손가락이 보이긴 합니다.',
      '우승 얘기, 해도 됩니까?|아직 금지어입니다. 깃발만 꽂았어요.',
      '1위 팀의 부담은요?|내려가는 길에 비하면 아무것도 아닙니다.',
      '지금 순위표를 액자에 넣으실 건가요?|5월에 넣겠습니다. 지금 넣으면 부정 탑니다.',
      '정상에서 할 일은요?|버티기. 그리고 아래 보지 않기.']],
    race: [60, ['선두 추격', '언덕 너머 1위', '쌍안경 속 선두'], '선두와 {n}점', [
      '1위까지 승점 {n}점이요.|쌍안경 없이도 보입니다. 멋있어서 쓰는 거예요.',
      '선두 팀 경기 결과 보시나요?|안 보는 척하면서 다 봅니다. 하이라이트도요.',
      '우승 경쟁이요?|그 단어는 아직 금지입니다. 따라가기만 할게요.',
      '{leader} 쪽에서 자꾸 뒤를 돌아보던데요.|돌아보면 느려지는 법이죠.',
      '승점 {n}점 차, 뒤집을 수 있나요?|달리기는 결승선에서 세는 겁니다.',
      '숨이 차 보이시던데요.|앞 사람도 숨 찹니다. 소리만 안 낼 뿐이에요.',
      '2위는 첫 번째 패자라는 말도 있죠.|그 말 한 사람, 순위표에 없더군요.',
      '쫓는 입장이 편한가요?|편하진 않은데 재밌습니다. 쫓기는 쪽은 재미없거든요.',
      '지름길은 없나요?|있으면 벌써 탔죠. 이 길이 제일 짧습니다.']],
    drown: [74, ['구조 요청', '물 새는 배', '절벽 위의 이사회'], '{pos}위', [
      '구조 요청은 하셨어요?|튜브는 이미 왔는데 손이 안 닿네요.',
      '{pos}위… 이사회 전화벨이 무섭죠?|벨소리를 응원가로 바꿨습니다. 덜 무섭더라고요.',
      '강등권이요?|잠깐 들른 겁니다. 짐은 안 풀었어요.',
      '아래를 보지 마세요.|위가 너무 멀어서 아래밖에 안 보입니다.',
      '이사진이 절벽 위에서 지켜보던데요.|구명조끼는 안 던져 주시더군요.',
      '배에 물이 차는데요.|축구화로 퍼내고 있습니다. 생각보다 잘 퍼져요.',
      '잔류 가능합니까?|배는 아직 떠 있습니다. 반쯤.',
      '팬들이 걱정이 많아요.|저도 많습니다. 그래서 한배를 탔다고 하는 거죠.',
      '다음 경기가 중요하겠네요.|요즘은 모든 경기가 결승전입니다. 상금은 없고요.']],
    streak: [68, ['고공 행진', '연료는 아직', '착륙은 나중에'], '{n}연승', [
      '어디까지 가는 거죠?|모릅니다. 연료는 아직 남았대요.',
      '{n}연승이요?|이제 지는 법을 까먹었습니다. 다시 배울 생각 없어요.',
      '이 흐름, 병에 담아 팔고 싶네요.|뚜껑 열면 날아갑니다. 조심하세요.',
      '감독님은 왜 매달려 계세요?|선수들이 너무 빨라서요. 모자는 포기했습니다.',
      '다음 상대도 긴장하겠네요.|벌써 비행 금지 구역을 신청했답니다.',
      '연승 중에 제일 무서운 건요?|착륙이요.',
      '{n}경기째 이겼어요. 비결은요?|같은 양말을 안 빨고 있습니다. 농담입니다. 아마도.',
      '선수들 표정이 너무 밝은데요.|고도가 높아서 그래요. 산소가 모자라면 웃음이 납니다.',
      '이 기록, 언제 끝날까요?|끝나는 날 기사로 써 주세요. 그 전엔 쓰지 마시고요.']],
    slump: [66, ['오늘의 날씨', '우리 벤치만 비', '뒤집힌 우산'], '최근 3경기 {l3}패', [
      '예보에는 분명 맑음이었는데요.|우리 벤치 위만 빼고요.',
      '우산은 챙기셨네요.|승점은 못 챙겼습니다. 우산도 뒤집혔고요.',
      '비 그치면 무지개 뜹니다.|언제요? 날짜를 알려 주세요.',
      '상대 벤치는 일광욕 중이던데요.|선크림이라도 빌려 달라고 할까 봅니다.',
      '최근 경기 하이라이트는요?|흑백으로 틀어 주세요. 그게 맞는 분위기입니다.',
      '팬 게시판 보셨어요?|오늘은 안 봅니다. 내일도요.',
      '부진 탈출 방법은요?|구름을 남의 머리 위로 옮기는 법을 연구 중입니다.',
      '분위기 반전 카드가 있나요?|있으면 벌써 꺼냈죠. 지금은 우산뿐입니다.',
      '선수단 사기는요?|젖었습니다. 말리는 중이에요.']],
    unbeaten: [64, ['무패의 방패', '금 간 방패', '아직 안 깨졌다'], '{n}경기 무패', [
      '{n}경기 무패예요.|방패에 금은 갔는데 아직 안 깨졌습니다.',
      '진 게 언제였더라?|기억 안 나는 게 좋은 겁니다.',
      '무패 행진의 비결은요?|다 같이 방패 뒤에 숨는 거요. 저도 숨어요.',
      '공이 방패에 막 튕기던데요.|그래서 방패 값은 안 아깝습니다.',
      '무승부도 꽤 있었죠.|지지 않았으니 됐습니다. 이기면 더 좋고요.',
      '언젠가는 질 텐데요.|그날 기사는 미리 써 두지 마세요.',
      '상대 팀들이 연구하겠는데요.|방패는 연구가 어렵습니다. 앞에서 보면 그냥 철판이거든요.',
      '{n}경기째 안 진 거, 선수들도 압니까?|말 안 했습니다. 알면 긴장해요.']],
    drought: [70, ['골 가뭄', '거미줄 친 골대', '기우제'], '{n}경기 무득점', [
      '골이 오고 있습니까?|오고 있습니다. 아주 천천히요.',
      '{n}경기째 무득점… 골대가 이사 갔나요?|거미가 먼저 입주했더군요.',
      '공격수가 망원경을 들고 있던데요.|골대를 찾고 있습니다. 거의 보인대요.',
      '감독님은 왜 골대에 물을 주세요?|뭐라도 자라겠죠. 골이든 거미줄이든.',
      '슈팅 연습을 늘린다면서요.|이번엔 눈 뜨고 차라고 했습니다.',
      '팬들이 골 세리머니를 잊었대요.|저희도 따로 연습해야 합니다.',
      '득점 가뭄, 언제 끝날까요?|비 오는 날이요. 기우제 지내는 중입니다.',
      '공격진 교체 생각은요?|골대 교체를 먼저 알아봤는데 규정상 안 된답니다.',
      '무득점 기간에 뭐가 제일 힘드세요?|기자회견이요. 할 말이 없거든요.']],
    injury: [65, ['의무실 만원', '얼음팩이 모자라', '한 손으로 세는 명단'], '부상 {n}명', [
      '의무실이 1군보다 붐비네요.|의무실끼리 자체 청백전 하자는 얘기도 나왔습니다.',
      '부상자 {n}명이요?|물리치료사가 연봉 인상을 요구하네요. 들어줄 겁니다.',
      '이번 주 훈련 출석은요?|병원에서 부릅니다.',
      '다음 경기 명단이요?|일단 걸을 수 있는 선수부터 세고 있습니다.',
      '손가락으로 뭘 세고 계셨어요?|멀쩡한 선수요. 한 손이면 충분하더군요.',
      '얼음팩이 모자란다면서요.|편의점 얼음까지 동났습니다.',
      '부상 원인이 뭡니까?|빡빡한 일정이요. 그리고 운. 운이 더 큽니다.',
      '복귀 시점은요?|의사는 2주, 선수는 내일, 저는 그 중간을 믿습니다.']],
    busy: [56, ['빡빡한 달력', '달력 눈사태', '쉬는 날은 버스에서'], '8일에 {n}경기', [
      '{n}경기가 8일 안에요?|선수들이 달력을 숨겼습니다. 저도 하나 숨겼고요.',
      '로테이션은요?|돌릴 선수부터 찾고 있습니다.',
      '이번 주 휴식일은요?|버스 안입니다. 창가 자리가 침대예요.',
      '달력이 쏟아지던데요.|한 장 넘기면 경기, 또 넘기면 경기입니다.',
      '선수들이 서서 자던데요.|말 같은 체력이라고 칭찬했더니 말처럼 자더군요.',
      '일정이 너무 빡빡하지 않나요?|빡빡한 건 일정이고, 우리는 그냥 바쁜 겁니다.',
      '이번 주 목표는요?|살아남기. 승점은 그다음입니다.']],
    window: [44, ['이적 시장', '전화벨 교향곡', '창문 너머 계약서'], '이적 시장 열림', [
      '이적 시장 열렸어요.|충전기부터 사 오세요. 열 개요.',
      '에이전트 전화가 오면요?|일단 회의 중이라고 하세요. 실제로 회의 중입니다. 에이전트랑.',
      '스카우트 보고서가 탑을 쌓았네요.|맨 아래 건 지난 시즌 겁니다.',
      '예산은요?|…다음 질문 주세요.',
      '창문으로 계약서 내미는 분은 누구예요?|문이 잠겨서 창문으로 오시더군요.',
      '영입 계획이 있습니까?|있습니다. 계획만큼은 리그 1위입니다.',
      '전화가 몇 통이나 왔어요?|세다가 포기했습니다. 벨소리가 꿈에 나와요.',
      '누굴 데려오실 건가요?|마감 1분 전에 정해집니다. 늘 그랬듯이.']],
    cup: [58, ['컵 대회', '진열장의 빈자리', '저 멀리 트로피'], '컵 대회 {sc} 승', [
      '컵 대회는 다른 얘기라죠.|그 얘기를 우리 얘기로 만들면 됩니다.',
      '다음 라운드 추첨, 바라는 상대는요?|아무나요. 대신 홈으로.',
      '트로피 진열장 청소 좀 해 둘까요?|아직 이릅니다. 먼지 터는 시늉만 하세요.',
      '선수들이 저 멀리 트로피를 보던데요.|보이는 데까지 가 보는 거죠. 길이 좀 꼬불꼬불합니다.',
      '컵 대회 로테이션은요?|젊은 선수들이 자리 하나씩 훔치는 날입니다.',
      '리그보다 컵이 중요해요?|둘 다 중요합니다. 진열장엔 컵이 더 잘 보이죠.',
      '진열장에 빈자리가 있던데요.|비워 둔 지 꽤 됐습니다. 이번엔 채워 봐야죠.',
      '결승까지 몇 경기 남았죠?|세지 않습니다. 세면 떨려요.']],
    draw: [40, ['공평한 저울', '승점 1점', '반찬만 있는 밥상'], '{sc} 무승부', [
      '이기지도 지지도 않았네요.|그 기술만큼은 완벽하게 익혔습니다.',
      '승점 1점이요.|반찬은 있는데 밥이 없네요.',
      '무승부, 공평한가요?|서로 공평하게 아쉬운 거죠.',
      '{opp}전 {sc}.|저울이 오늘은 정직했네요.',
      '두 감독이 똑같이 어깨를 으쓱하던데요.|상대도 같은 생각이었을 겁니다. ‘이 정도면 됐지, 뭐.’',
      '비겼는데 표정이 애매하세요.|이긴 것도 진 것도 아니니 표정도 중간입니다.',
      '승점 1점의 가치는요?|5월에 계산하겠습니다. 그때 1점이 금일 수도 있죠.',
      '아쉬운 장면이 있었나요?|있죠. 상대도 똑같이 있었을 겁니다. 그래서 무승부예요.',
      '슈팅은 {sh}대 {osh}였어요.|저울은 숫자를 안 봅니다. 골만 보죠.']],
    win: [30, ['승리의 마이크', '짧은 기자회견', '차 한 잔의 여유'], '{opp}전 {sc} 승', [
      '오늘 승리 소감은요?|내일 훈련 시간을 늦춰 주겠다는 거요.',
      '{opp} 상대로 승점 3점이네요.|오늘 밤은 잠이 잘 올 것 같습니다.',
      '이긴 날은 기자회견이 짧죠.|차 한 잔 마실 시간은 있습니다.',
      '{sc}. 어떻게 쓸까요?|깔끔했다고 써 주세요. 진땀은 빼고요.',
      '다리를 책상에 올리셨네요.|이긴 날만 허락되는 자세입니다.',
      '{star} 선수 칭찬 좀 해 주세요.|칭찬은 월요일에 합니다. 오늘 하면 화요일에 늘어지거든요.',
      '오늘 승리의 비결은요?|상대보다 골을 많이 넣었습니다. 생각보다 간단하죠.',
      '기자들이 바쁘게 받아 적던데요.|별말 안 했는데요. 이긴 날엔 다 명언으로 들리나 봅니다.',
      '다음 경기도 자신 있으세요?|자신은 있습니다. 차는 식었지만요.',
      '선수들한테 무슨 말 했어요?|고맙다고요. 그리고 일찍 자라고요. 둘 중 하나는 들을 겁니다.',
      '{who} 골 장면, 계획대로였나요?|계획은 늘 있습니다. 공이 따라 주는 날이 드물 뿐이죠.',
      '오늘 경기에 점수를 매긴다면요?|만점은 아닙니다. 만점은 다음 경기 몫으로 남겨 뒀어요.']],
    loss: [30, ['긴 기자회견', '늦은 밤 마이크', '빈 물잔'], '{opp}전 {sc} 패', [
      '진 날은 기자회견이 길죠.|물도 한 잔 다 마셨습니다.',
      '{opp}전 패배, 오늘 밤은요?|일찍 자겠습니다. 잠이 오면요.',
      '영상 분석실 불은요?|오늘은 늦게 꺼집니다. 아마 안 꺼질지도요.',
      '지는 것도 배우는 거죠.|수업료가 너무 비쌉니다.',
      '마이크가 많네요.|이긴 날엔 이 반도 안 옵니다.',
      '패인이 뭐라고 보세요?|골이 모자랐습니다. 상대보다 하나 이상이요.',
      '팬들에게 한마디 하신다면요?|죄송합니다. 다음 주엔 덜 죄송하게 하겠습니다.',
      '넥타이가 풀렸던데요.|숨쉬기라도 편해야죠.',
      '선수 탓인가요, 전술 탓인가요?|둘 다 제 탓입니다. 그게 감독 월급의 절반이에요.',
      '판정은 어떻게 보셨어요?|말하면 벌금이고, 안 하면 속병입니다. 속병을 고르겠습니다.',
      '다음 경기까지 뭘 바꾸실 건가요?|표정부터요. 나머지는 훈련장에서.',
      '오늘 패배를 한 문장으로요?|할 말이 많은데 한 문장이면 다행이네요.']],
    calm: [10, ['감독실 풍경', '커피 일곱 잔째', '전술판 앞에서'], '{pos}위', [
      '{pos}위라….|그래프는 올라가는데 제 흰머리도 같이 올라갑니다.',
      '감독님, 커피 여섯 잔째입니다.|일곱 잔째부터 전술이 보입니다.',
      '오늘은 조용한 날이에요.|그런 날이 제일 무섭죠.',
      '전술판 화살표가 너무 많은데요.|그중 하나는 맞을 겁니다.',
      '천장 보면서 무슨 생각 하세요?|다음 주 선발 명단이요. 천장에 써 있으면 좋겠네요.',
      '퇴근 안 하세요?|영상 한 번만 더 보고요. 이 말, 세 번째입니다.']]
  };
  var KEYS = Object.keys(S);

  // V: the values a gag can use. X = app.js toonFacts (on, x) when given; c = mod-outlets colCtx.
  function vals(c, X) {
    var x = (X && X.x) || {}, t = c.table || {}, us = (c.goals || []).filter(function (g) { return g.us; }), them = (c.goals || []).filter(function (g) { return !g.us; });
    var by = {}; us.forEach(function (g) { if (!g.og && g.n) by[g.n] = (by[g.n] || 0) + 1; });
    var who = x.who || Object.keys(by).sort(function (a, b) { return by[b] - by[a]; })[0] || null, st = c.st || {};
    var last = us.length ? us[us.length - 1] : null, lastT = them.length ? them[them.length - 1] : null;
    var l3 = (c.recent || []).slice(0, 3).filter(function (g) { return g.res === 'L'; }).length;
    return { opp: c.opp, club: c.club, gf: c.gf, ga: c.ga, sc: c.gf + '-' + c.ga, tot: (c.gf || 0) + (c.ga || 0), who: who, star: c.star && c.star.n,
      min: last && !isNaN(last.m) ? last.m : null, lmin: lastT && !isNaN(lastT.m) ? lastT.m : null,
      sh: st.sh, osh: st.osh, pos: t.pos || x.pos || null, oppPos: c.oppPos || x.oppPos || null, leader: t.leader || null, l3: l3 || null,
      nRun: x.nRun || c.winRun || null, nUnb: x.nUnb || c.unb || null, nDry: x.nDry || null, nInj: x.nInj || null, nBusy: x.nBusy || null, nGap: x.nGap != null ? x.nGap : (t.gap != null ? Math.abs(t.gap) : null) };
  }
  var NK = { race: 'nGap', streak: 'nRun', unbeaten: 'nUnb', drought: 'nDry', injury: 'nInj', busy: 'nBusy' };
  // situations on for this match (app.js flags when given, else the basics from c)
  function sits(c, X) {
    var on = {}; if (X && X.on) Object.keys(X.on).forEach(function (k) { if (S[k]) on[k] = 1; });
    else { var d = c.gf - c.ga; on[c.res === 'W' ? 'win' : c.res === 'L' ? 'loss' : 'draw'] = 1; if (d >= 3) on.rout = 1; if (d <= -3) on.thrash = 1; if (!c.gf && !c.ga) on.nil = 1; if (c.res === 'W' && !c.ga && d <= 2) on.wall = 1; if (c.res === 'W' && !c.home) on.away = 1; if (c.res === 'L' && c.home) on.homeLoss = 1; if (c.res === 'D' && c.gf >= 2) on.wildDraw = 1; if ((c.winRun || 0) >= 3) on.streak = 1; on.calm = 1; }
    return Object.keys(on);
  }

  function mem(M) { M.toon = M.toon || {}; var T = M.toon; T.n = T.n || 0; T.used = T.used || {}; T.last = T.last || []; T.done = T.done || {}; T.dk = T.dk || []; return T; }
  // least recently used among those whose slots are filled; never-used first
  function lru(T, ns, list, V, salt) {
    var ok = []; list.forEach(function (t, i) { if (has(t, V)) ok.push(i); }); if (!ok.length) return -1;
    var best = [], old = Infinity; ok.forEach(function (i) { var u = T.used[ns + i]; u = u == null ? -1 : u; if (u < old) { old = u; best = [i]; } else if (u === old) best.push(i); });
    return best[hash(salt + ns) % best.length];
  }
  function pick(c, X, M) {
    var T = mem(M || {}), id = String(c.id || ''); if (T.done[id] && S[T.done[id].s]) { if (!T.done[id].k) T.done[id].k = T.done[id].s; return T.done[id]; }   // toon-miss-v1: an issue kept by an older build may lack k → drawing key = situation
    var V = vals(c, X), on = sits(c, X);
    var sc = function (k) { var i = T.last.indexOf(k); return S[k][0] - (i === 0 ? 60 : i === 1 ? 30 : i >= 2 && i < 5 ? 12 : 0) + (hash(id + k) % 10); };
    on.sort(function (a, b) { return sc(b) - sc(a); });
    var s = on[0] || 'calm', E = S[s]; V.n = NK[s] ? V[NK[s]] : null;
    var gi = lru(T, s + ':g', E[3], V, id); if (gi < 0) { s = 'calm'; E = S.calm; gi = lru(T, 'calm:g', E[3], V, id); if (gi < 0) gi = 2; }
    var ti = lru(T, s + ':t', E[1], {}, id), ab = fill(E[3][gi], V).split('|'), tag = has(E[2], V) ? fill(E[2], V) : (V.opp ? V.opp + '전 ' + V.sc : '');
    T.n++; T.used[s + ':g' + gi] = T.n; T.used[s + ':t' + ti] = T.n; T.last.unshift(s); T.last = T.last.slice(0, 8);
    var out = { s: s, k: s, title: E[1][ti], tag: tag, a: ab[0], b: ab[1] || '' };
    T.done[id] = out; T.dk.push(id); while (T.dk.length > 24) delete T.done[T.dk.shift()];
    return out;
  }
  // has this match got its cartoon already? (back issues never draw a new one)
  function seen(c, M) { var T = (M && M.toon) || null; return T && T.done ? T.done[String(c.id || '')] || null : null; }

  // ── the drawings: mod-oltart-<key>.js sets YG.oltart[key] = data URL. Fetched when the cartoon is on screen. ──
  var ART = (typeof window !== 'undefined') ? (window.YG = window.YG || {}, window.YG.oltart = window.YG.oltart || {}) : {};
  function paint() {
    if (typeof document === 'undefined') return;
    var ims = document.querySelectorAll('img.ol-timg[data-k]:not([src])'); if (!ims.length) return;
    Array.prototype.forEach.call(ims, function (im) {
      var k = im.getAttribute('data-k'), set = function () { if (ART[k]) { im.src = ART[k]; im.parentNode.classList.add('on'); } };
      if (ART[k]) return set(); if (!im.getAttribute('data-w')) { im.setAttribute('data-w', '1'); setTimeout(function () { if (!im.getAttribute('src') && im.parentNode) im.parentNode.classList.add('no'); }, 6000); }   // toon-miss-v1: a drawing that never arrives leaves the caption only, not an empty frame
      var L = window.YG && window.YG.loadMod; if (L) L('oltart-' + k.replace(/[A-Z]/g, function (m) { return '-' + m.toLowerCase(); }), set);   // toon-route-v1 (Fable FIX-T): LiveServer serves only ^/mod-[a-z0-9-]+\.js$, so 'homeLoss' lives in mod-oltart-home-loss.js
    });
  }
  // ai: { text, title } from the person's AI, or null
  function html(t, o) {
    o = o || {}; var ai = o.ai && o.ai.text ? o.ai : null, title = ai && ai.title ? ai.title : t.title, src = ART[t.k];
    var cap = ai ? '<p class="ol-tcap ol-tai">' + esc(ai.text) + '</p>' : '<p class="ol-tcap"><span>“' + esc(t.a) + '”</span>' + (t.b ? '<b>“' + esc(t.b) + '”</b>' : '') + '</p>';
    if (typeof setTimeout !== 'undefined' && !src) [0, 400, 1500, 4000].forEach(function (ms) { setTimeout(paint, ms); });   // toon-miss-v1: also when the page lands in the DOM a moment later
    return '<div class="ol-toon2"><div class="ol-tkick">오늘의 만평' + (ai ? ' · <i>AI</i>' : '') + '</div><h3>' + esc(title) + '</h3>'
      + '<figure class="ol-tfig' + (src ? ' on' : '') + '"><img class="ol-timg" data-k="' + esc(t.k) + '" alt="만평: ' + esc(title) + '"' + (src ? ' src="' + src + '"' : '') + '>' + (t.tag ? '<span class="ol-ttag">' + esc(t.tag) + '</span>' : '') + '</figure>'
      + cap + '<small class="ol-tby">글·그림 오세필 화백' + (o.when ? ' · ' + esc(o.when) : '') + '</small></div>';
  }

  // The full paper, including page six, opens with this module.
  // Its CSS stays out of the homepage and result preview. Only outlets.css()
  // adds the existing ol-css style element, at the original cascade position.
  // paper-latin-v1: the Korean fonts have no ć or š, so the browser drew c and a loose accent. Those letters come from Windows' own fonts first
  var SER = "YgLatinSer,'Batang','Noto Serif KR',serif", SAN = "YgLatin,Pretendard,'Malgun Gothic',sans-serif";
  var HED = "YgLatinSer,'Yagobi Paper Serif','Batang','Noto Serif KR',serif", TAB = "YgLatin,'Anton','Black Han Sans'," + "Pretendard,'Malgun Gothic',sans-serif";
  var CSS = [
    '@font-face{font-family:YgLatinSer;src:local("Georgia");unicode-range:U+00C0-00D6,U+00D8-00F6,U+00F8-024F,U+1E00-1EFF}@font-face{font-family:YgLatinSer;font-weight:700 900;src:local("Georgia Bold"),local("Georgia-Bold");unicode-range:U+00C0-00D6,U+00D8-00F6,U+00F8-024F,U+1E00-1EFF}',
    // yn: the redrawn paper (paper-new-v1). Its own classes, so the texture and colour rules of the themes leave the page alone
    ".jg-tabs{display:flex;flex-wrap:wrap;align-items:center;gap:6px;max-width:1920px;margin:0 auto 12px;font:700 15px/1.3 " + SAN + "}.jg-tabs button{border:1px solid var(--line,#4a4f58);background:var(--panel,#1f2227);color:var(--ink,#ececec);border-radius:6px;padding:9px 16px;font:inherit;cursor:pointer}.jg-tabs button.on{background:#fbfaf6;border-color:#fbfaf6;color:#1b1b1b}.jg-tabs button:focus-visible{outline:3px solid #6fbbff;outline-offset:2px}.jg-tabs .md{margin-left:auto}",
    ".jg-sp{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;max-width:1920px;margin:0 auto;align-items:stretch}.jg-sp.one{grid-template-columns:minmax(0,1000px);justify-content:center}",
    ".jg{container:jg/inline-size;min-width:0;background:#fbfaf6;color:#1b1b1b;padding:26px 36px 20px;font:500 17px/1.8 " + SAN + ";word-break:keep-all;overflow-wrap:break-word;font-variant-numeric:tabular-nums;text-align:left;display:flex;flex-direction:column}.jg *{box-sizing:border-box}.jg :is(h1,h2,h3,h4,p,ul,figure,blockquote,table){margin:0;padding:0;border:0;background:none;color:inherit;text-transform:none;text-shadow:none;letter-spacing:normal}.jg :is(h1,h2,h3,h4)::before{display:none}.jg ul{list-style:none}.jg i{font-style:normal}.jg img.logo{width:22px;height:22px;object-fit:contain;vertical-align:-5px}",
    ".jg-mast{display:grid;grid-template-columns:1fr auto 1fr;align-items:end;gap:12px;border-bottom:3px solid #1b1b1b;padding-bottom:9px;font-size:14px;line-height:1.4;color:#555}.jg-mast>span:last-child{text-align:right}.jg .jg-mast h1{font:900 38px/1 " + HED + ";letter-spacing:-.02em;color:#1b1b1b}.jg-mast.s{border-bottom-width:2px}.jg-mast.s b{font:900 20px/1.1 " + HED + ";color:#1b1b1b}.jg .ol-scrapb{font-size:13px;color:#444}",
    ".jg-rib{display:flex;align-items:center;gap:12px;margin-top:12px;padding:8px 14px;background:#a3231d;color:#fff;font-size:16px;line-height:1.4;font-weight:700}.jg-rib b{font:900 21px/1.2 " + HED + "}.jg-rib.xmono{background:#1b1b1b}.jg-rib.xgold{background:#e8b923;color:#1b1b1b}",
    ".jg .jg-kick{color:#a3231d;font-weight:800;font-size:15px;line-height:1.4;margin:18px 0 8px}.jg .jg-h1{font:900 52px/1.18 " + HED + ";letter-spacing:-.045em;text-wrap:balance}.jg .jg-dek{font-size:20px;line-height:1.5;color:#444;margin-top:12px}",
    ".jg .jg-pho{margin:20px 0 0}.jg-pho .im{position:relative;overflow:hidden;background:#17382a;aspect-ratio:2/1}.jg-pho .im>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.jg-pho.mono .im>img{filter:grayscale(1) contrast(1.08)}.jg-pho figcaption{display:flex;gap:8px;font-size:14px;line-height:1.5;color:#555;padding-top:7px}.jg-pho figcaption i{color:#767063}.jg-pho figcaption span{margin-left:auto}",
    ".jg-score{position:absolute;left:0;right:0;bottom:0;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:2px 24px;padding:64px 26px 18px;color:#fff;background:linear-gradient(transparent,rgba(8,14,11,.82) 46%,rgba(8,14,11,.94))}.jg-score .t{display:flex;align-items:center;gap:12px;font-size:23px;line-height:1.25;font-weight:700;min-width:0}.jg-score .t:not(:first-child){flex-direction:row-reverse;text-align:right}.jg .jg-score img.logo{width:52px;height:52px;flex:none}.jg-score i.logo{display:none}.jg-score strong{font-size:68px;line-height:1;font-weight:800;letter-spacing:-.01em;color:#fff}.jg-score strong i{padding:0 12px;opacity:.75;position:relative;top:-.06em}.jg-score small{display:flex;flex-wrap:wrap;gap:0 14px;font-size:15px;line-height:1.5;font-weight:600;color:#e6ece8}.jg-score small:last-child{justify-content:flex-end}",
    ".jg .jg-by{font-size:14.5px;line-height:1.4;color:#666;margin:16px 0 0;padding-bottom:12px;border-bottom:1px solid #d6d2c6}.jg-by b{color:#1b1b1b;font-weight:800}.jg .jg-lead{font-size:20px;line-height:1.7;font-weight:700;margin:16px 0 18px}.jg-txt{columns:2;column-gap:36px;column-rule:1px solid #dcd8cc}.jg .jg-txt p{font-size:17px;line-height:1.82;color:#262626;margin-bottom:15px;orphans:3;widows:3}.jg-note{font-size:15px;color:#666}.jg .jg-note{margin-top:14px}.jg .ol-iform{gap:8px}.jg .ol-iform span{padding:10px 4px;border-color:var(--ln)}.jg .ol-iform small{font-size:14px;line-height:1.5;color:#555}",
    ".jg-man{break-inside:avoid;display:grid;grid-template-columns:96px 1fr auto;align-items:end;gap:0 14px;margin:4px 0 20px;border-top:3px solid #a3231d;background:#f0ece0}.jg-man .jg-face{width:96px;height:104px;background:#ddd6c4}.jg-man>div{align-self:center;line-height:1.35}.jg-man small{display:block;font-size:14px;color:#666}.jg-man>div b{font:900 25px/1.25 " + HED + ";letter-spacing:-.03em}.jg-man>div span{display:block;font-size:14px;color:#555}.jg-man em{align-self:center;font-style:normal;font-size:42px;line-height:1;font-weight:800;color:#a3231d;padding-right:16px}.jg-man ul{grid-column:1/-1;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;border-top:1px solid #d6d2c6}.jg-man li{padding:9px 12px;font-size:14.5px;line-height:1.4;color:#555}.jg-man li+li{border-left:1px solid #d6d2c6}.jg-man li b{font-size:19px;color:#1b1b1b;font-weight:800;margin-right:4px}",
    ".jg-face{display:block;overflow:hidden;position:relative}.jg-face img.face,.jg-face .face{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 10%;border-radius:0;border:0;background:none;box-shadow:none}.jg-face [hidden]{display:none}.jg-face svg{width:100%;height:100%;display:block}",
    ".jg .jg-h{font-size:21px;line-height:1.35;font-weight:800;border-top:2px solid #1b1b1b;padding-top:10px;margin:26px 0 10px;letter-spacing:-.02em}.jg-h small{font-size:14px;font-weight:500;color:#666;margin-left:9px;letter-spacing:0}.jg-two{display:grid;grid-template-columns:1fr 1fr;gap:34px}.jg-two.one{grid-template-columns:1fr}.jg-two .jg-h,.jg-cols>div>.jg-h:first-child{border-top:0;margin-top:14px}",
    ".jg-vs{display:flex;justify-content:space-between;gap:12px;font-size:16px;line-height:1.4;font-weight:700;color:#555;padding-bottom:8px;border-bottom:1px solid #d6d2c6}.jg-vs .us{color:#a3231d}.jg-vs img.logo{margin:0 6px}.jg-bar{display:grid;grid-template-columns:64px 1fr 64px;align-items:baseline;padding:12px 0 0;line-height:1.3}.jg-bar>b{font-size:21px;font-weight:800;color:#555}.jg-bar>b.us{color:#a3231d}.jg-bar>b:nth-of-type(2){text-align:right}.jg-bar>span{text-align:center;font-size:15.5px;font-weight:600;color:#444}.jg-bar>i{grid-column:1/-1;display:flex;gap:3px;height:8px;margin-top:7px}.jg-bar u{background:#bdb8aa}.jg-bar u.us{background:#a3231d}",
    ".jg .jg-pit{position:relative;background:repeating-linear-gradient(#1f5138 0 52px,#235a3f 52px 104px);padding:16px 8px 12px}.jg-pit>svg{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:#fff;stroke-opacity:.3;stroke-width:.4}.jg-pit>div{position:relative;display:grid;grid-template-columns:repeat(40,minmax(0,1fr));gap:12px 0}.jg-pit>div>div{display:grid;justify-items:center;line-height:1.25;min-width:0}.jg-pit .jg-face{width:46px;height:46px;border-radius:50%;background:#e9e4d6}.jg-pit em{font-style:normal;margin-top:-9px;position:relative;background:#f4f1e6;color:#1b1b1b;font-size:14px;font-weight:800;line-height:19px;padding:0 6px;border-radius:3px}.jg-pit .mom em{background:#ffd54a}.jg-pit .lo em{background:#f0b3a8}.jg-pit b{color:#fff;font-size:14px;font-weight:700;margin-top:2px;max-width:100%;overflow-wrap:anywhere;text-align:center}",
    ".jg table{width:100%;border-collapse:collapse}.jg-rate td{padding:5px 0!important;font-size:16px!important;border-bottom:1px solid #e2ded2!important;vertical-align:middle;line-height:1.35}.jg-rate .f{width:54px}.jg-rate .jg-face{width:42px;height:42px;background:#ece7da;border-radius:50%}.jg-rate .n{width:172px}.jg-rate .n b{font-size:17px;font-weight:800}.jg-rate .n i{font-size:14px;color:#555}.jg-rate .n small{display:block;font-size:14px;color:#666}.jg-rate .r{width:62px;font-size:22px!important;font-weight:800}.jg-rate .hi .r,.jg-rate .mom .r{color:#a3231d}.jg-rate .lo .r{color:#6a645b}.jg-rate .l{color:#333;padding-left:18px!important}.jg-rate .mom td{background:#f3eee0}.jg .jg-rate tr>.f{padding-left:4px!important}.jg-rate .h td{font-size:15px!important;font-weight:800;padding:16px 0 6px!important;border-bottom:2px solid #1b1b1b!important}",
    ".jg-next{background:#17382a;color:#fff;padding:18px 26px 20px;margin-top:18px}.jg .jg-next .k{font-size:15px;font-weight:800;color:#ffd54a;line-height:1.4}.jg-next .m{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:20px;margin:10px 0 14px}.jg-next .t{display:grid;justify-items:center;gap:5px;line-height:1.35}.jg .jg-next .t img.logo{width:66px;height:66px}.jg-next .t b{font:900 27px/1.2 " + HED + ";letter-spacing:-.03em;text-align:center}.jg-next .t small{font-size:15px;color:#cfe0d6}.jg-next .w{text-align:center;line-height:1.4}.jg-next .w b{display:block;font-size:24px;font-weight:800}.jg-next .w span{font-size:15px;color:#cfe0d6}.jg .jg-next .mt{text-align:center;font-size:16px;color:#cfe0d6}.jg-next .mt b{color:#fff}.jg-next .j-pv{border-top:1px solid #35584a;margin-top:14px;padding-top:12px}.jg-next .j-pv b{font-size:18px}.jg .jg-next .j-pv p{font-size:16px;line-height:1.7;color:#e6ece8}",
    ".jg-form{display:inline-flex;gap:3px}.jg-form i{width:23px;height:23px;display:grid;place-items:center;font-size:13px;font-weight:800;background:#6d6a60;color:#fff;border-radius:2px;line-height:1}.jg-form .rW{background:#2e7d55}.jg-form .rL{background:#b3362d}.jg-next .cl{display:flex;flex-wrap:wrap;gap:10px 0;border-top:1px solid #35584a;margin-top:14px;padding-top:12px;text-align:center;line-height:1.35}.jg-next .cl>span{font-size:15px;font-weight:700;text-align:left;color:#fff;white-space:nowrap;padding-right:10px}.jg-next .cl>div{flex:1 1 90px;min-width:0}.jg-next .cl b{display:block;font-size:22px;font-weight:800}.jg-next .cl small{display:block;font-size:14px;font-weight:500;color:#cfe0d6}",
    ".jg-cols{display:grid;grid-template-columns:1fr 1fr;gap:0 36px}.jg-cols.w{grid-template-columns:1.2fr 1fr}.jg-rum article{padding:11px 0;border-bottom:1px solid #e2ded2}.jg-rum article:first-child{padding-top:0}.jg-rum small{font-size:14px;font-weight:800;color:#a3231d;line-height:1.3;display:block}.jg .jg-rum h4{font-size:18px;line-height:1.45;font-weight:800;letter-spacing:-.02em}.jg .jg-rum p{font-size:16px;line-height:1.7;color:#333}.jg-deal td{padding:7px 8px 7px 0!important;font-size:15.5px!important;line-height:1.45;border-bottom:1px solid #e2ded2!important}.jg-deal td:first-child{color:#666;width:46px;font-size:14px}.jg-deal td:last-child{text-align:right;padding-right:0!important;font-weight:700;white-space:nowrap}",
    ".jg-lg th{font-size:14px!important;font-weight:600;color:#666;background:none!important;padding:0 7px 5px!important;text-align:right}.jg-lg td{font-size:16px!important;line-height:1.4;padding:6.5px 7px!important;border-bottom:1px solid #e2ded2!important;text-align:right}.jg-lg td:first-child{width:32px;color:#666}.jg-lg td:nth-child(2){text-align:left}.jg-lg img.logo{margin-right:8px}.jg-lg .us td{background:#a3231d!important;color:#fff!important;font-weight:700}.jg-inj li{display:grid;grid-template-columns:38px auto 1fr auto;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid #e2ded2;font-size:16px;line-height:1.4}.jg-inj .jg-face{width:36px;height:36px;border-radius:50%;background:#ece7da}.jg-inj span{color:#555}.jg-inj em{font-style:normal;font-weight:700}.jg-brf li{padding:7px 0;border-bottom:1px solid #e2ded2;font-size:16px;line-height:1.55;color:#444}.jg-brf b{color:#1b1b1b;margin-right:5px}",
    ".jg-deb{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:16px}.jg-deb>div{border-top:4px solid #2e7d55;padding-top:8px;line-height:1.4}.jg-deb>.n{border-color:#a3231d}.jg-deb b{display:block;font-size:16px;font-weight:800}.jg-deb small{font-size:14px;color:#2e6b4a;font-weight:700}.jg-deb .n small{color:#a3231d}.jg .jg-deb p{font-size:16px;line-height:1.65;color:#333;margin-top:4px}.jg-gra{display:grid;grid-template-columns:repeat(4,1fr);margin-top:18px;border-block:1px solid #d6d2c6}.jg-gra>div{display:flex;align-items:center;gap:12px;padding:10px 0;line-height:1.35}.jg-gra b{font:900 32px/1 " + HED + ";color:#17382a}.jg-gra span{font-size:15px;font-weight:700}.jg-gra small{display:block;font-size:14px;font-weight:500;color:#666}.jg .jg-say p{font-size:16.5px;padding:7px 0;border-bottom:1px solid #e2ded2}",
    ".jg .jg-col h2{font:900 40px/1.22 " + HED + ";letter-spacing:-.045em;text-wrap:balance}.jg-col .jg-txt{margin-top:16px}.jg .jg-col blockquote{break-inside:avoid;border-top:3px solid #a3231d;border-bottom:1px solid #d6d2c6;padding:13px 0;margin:3px 0 18px;font:700 23px/1.5 " + HED + ";letter-spacing:-.03em}",
    ".jg-let>div{padding:10px 0;border-bottom:1px solid #e2ded2;font-size:16px;line-height:1.65}.jg-let>div:first-child{padding-top:0}.jg-let b{font-size:14px;color:#555}.jg-let em{display:block;font-style:normal;font-size:15px;color:#a3231d}.jg .jg-chant p{font:700 18px/1.6 " + HED + "}.jg .ol-toon2{padding:0;border:0;background:none;margin:0}.jg .ol-toon2 .ol-tkick{display:none}.jg .ol-toon2 h3{font:900 23px/1.3 " + HED + ";margin:0 0 8px;color:#1b1b1b}.jg .ol-toon2 .ol-tcap{font-size:17px;line-height:1.65;padding:10px 0 0;background:none;border:0;color:#1b1b1b}.jg .ol-toon2 .ol-tby{font-size:14px;color:#666}",
    ".jg-play{display:grid;grid-template-columns:1fr 1fr;gap:16px 36px}.jg .fn-b{border:0;background:none;padding:0;box-shadow:none;color:#1b1b1b;border-radius:0;font:500 16px/1.6 " + SAN + "}.jg .fn-b h5{font:800 17px/1.4 " + SAN + ";margin:0 0 8px;color:#1b1b1b}.jg .fn-b h5 small{font-size:14px;font-weight:500;color:#666}.jg .fn-quiz p{color:#1b1b1b;font-size:16.5px;font-weight:700;margin:4px 0 7px}.jg .fn-quiz button{border:1.5px solid #1b1b1b;border-radius:4px;background:none;color:#1b1b1b;font:600 15.5px/1.4 " + SAN + ";padding:7px 14px;margin:0 7px 10px 0;cursor:pointer}.jg .fn-quiz button.ok{background:#2e6b4a;border-color:#2e6b4a;color:#fff}.jg .fn-quiz button.no{background:#a3231d;border-color:#a3231d;color:#fff}.jg .fn-quiz button.off{border-color:#c9c3b3;color:#666}.jg .fn-alb>div{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.jg .fn-alb>div>span{display:grid;justify-items:center;align-content:center;min-height:92px;border:1.5px dashed #b4ae9e;color:#6d675b;font-size:15px;border-radius:0;background:none;overflow:hidden}.jg .fn-alb>div>span.got{border:0;background:#ece7da;color:#1b1b1b;align-content:end}.jg .fn-alb>div>span.got{transform:none;padding:0}.jg .fn-alb .jg-face{width:100%;height:72px;min-height:0;border:0;display:block}.jg .fn-alb b{font-size:14px;line-height:1.6}.jg .fn-ad{border-block:2px solid #e8b923;padding:10px 0;margin-bottom:16px}",
    ".jg-more{margin-top:18px;border-top:1px solid #d6d2c6;font-size:16px}.jg-more summary{cursor:pointer;padding:10px 0;font-weight:700}.jg-foot{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 16px;margin-top:auto;padding-top:22px;font-size:14px;line-height:1.4;color:#6d675b}.jg{--paper:#fbfaf6;--inkprint:#1b1b1b;--subprint:#666;--redprint:#a3231d;--ruleprint:#d6d2c6;--newsfont:" + SAN + ";--readfont:" + SAN + "}.jg .jg-pp .card.aicolumn,.jg .ol-pp .card.aicolumn{padding:0!important;border:0!important;background:none!important}.jg .ol-pp .card.aicolumn h3{font:900 23px/1.4 " + HED + "!important;color:#1b1b1b!important;background:none!important;border:0!important;padding:0!important}.jg .ol-pp blockquote{border-left:3px solid #a3231d;padding:4px 14px;margin:10px 0;font:700 18px/1.6 " + HED + "}.jg .ofplus.ofin{margin:24px 0 0}",
    "@container jg (max-width:640px){.jg .jg-h1{font-size:36px}.jg-txt{columns:1}.jg-two,.jg-cols,.jg-cols.w,.jg-play{grid-template-columns:minmax(0,1fr)}.jg-deb{grid-auto-flow:row;grid-auto-columns:auto;grid-template-columns:repeat(3,1fr)}.jg-gra{grid-template-columns:1fr 1fr}.jg-score .t{font-size:18px}.jg .jg-score img.logo{width:38px;height:38px}.jg-score strong{font-size:48px}}",
    ".jg-oth{max-width:1920px;margin:12px auto 0}.jg-oth>div{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.jg-oth button{text-align:left;border:0;border-top:4px solid var(--oc,#999);border-radius:0;background:#fbfaf6;color:#1b1b1b;padding:10px 14px 12px;cursor:pointer;min-width:0}.jg-oth button:hover{background:#fff}.jg-oth button:focus-visible{outline:3px solid #6fbbff;outline-offset:2px}.jg-oth i{display:block;font:700 14px/1.4 " + SAN + ";color:#666}.jg-oth span{display:block;font:900 19px/1.4 " + HED + ";letter-spacing:-.03em}",
    ".jg{--ac:#a3231d;--ln:#e2ded2}.jg-top{display:grid;grid-template-columns:1fr auto;gap:0 14px;align-items:end;padding-bottom:9px;border-bottom:3px solid var(--ac);font-size:14px;line-height:1.4;color:#555}.jg-top>b{grid-row:span 2;font:900 31px/1.1 " + HED + ";letter-spacing:-.03em;color:var(--ac)}.jg-top>span{text-align:right}.jg .jg-kick{color:var(--ac)}.jg-txt.one{columns:1}.jg-txt.one>p{max-width:42em}.jg .j-pic{position:relative;aspect-ratio:3/1;overflow:hidden;background:#333;margin-top:16px}.jg .j-pic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.jg-top+.jg-h{border-top:0;margin-top:14px}",
    ".jg-gs{display:flex;justify-content:space-between;gap:12px;align-items:baseline;border-block:1px solid var(--ln)!important;padding:11px 0!important;margin-top:22px!important;font-size:16px;line-height:1.4}.jg-gs+.jg-gs{border-top:0!important;margin-top:0!important}.jg-gs b{font-size:19px;font-weight:800}.jg-poll>div{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:2px 12px;padding:7px 0;line-height:1.35;font-size:16.5px}.jg-poll>div>b:first-child{grid-column:1/3}.jg-poll [data-olvote]{cursor:pointer}.jg-poll [data-olvote]:hover b{text-decoration:underline}.jg-poll .mine b{color:var(--ac)}.jg-poll u{text-decoration:none}.jg-poll .jg-face{width:44px;height:44px;grid-row:span 2;border-radius:50%;background:#ece7da}.jg-poll em{font-style:normal;font-weight:800}.jg-poll i{grid-column:2/-1;height:8px;background:var(--ln)}.jg-poll>div>b:first-child~i{grid-column:1/-1}.jg-poll i u{display:block;height:100%;background:var(--ac)}",
    ".jg .jg-q p{padding:9px 0;border-bottom:1px solid var(--ln);font-size:17px;line-height:1.6}.jg .jg-q p:first-child{padding-top:0}.jg-q small{display:block;font-size:14px;color:#666}.jg-spat b{font:900 22px/1.4 " + HED + ";letter-spacing:-.03em}.jg .jg-spat p{font-size:16px;color:#444}.jg-brf.kv li{display:flex;justify-content:space-between;gap:12px;color:#444}.jg-brf.kv b{margin:0;text-align:right}.jg-again{display:grid;grid-template-columns:52px auto 1fr;gap:0 14px;align-items:center;line-height:1.4}.jg-again .jg-face{width:52px;height:52px;border-radius:50%;background:#ddd;grid-row:span 2}.jg-again b{font-size:18px}.jg-again>span{font-weight:800;color:var(--ac)}.jg .jg-again p{grid-column:2/-1;font-size:16px}",
    // Daily Whistle: red-top
    ".jg-whistle{background:#fff;--ac:#d3141c;--ln:#e4e4e4}.jg-whistle .jg-top{margin:-26px -36px 0;padding:14px 36px 12px;background:#d3141c;color:#fff;border:0}.jg-whistle .jg-top>b{font:400 40px/1.05 " + TAB + ";color:#fff}.jg-whistle .jg-top .ol-scrapb{color:#fff;border-color:#fff}.jg-whistle .j-hero{position:relative;margin:0 -36px;aspect-ratio:16/10;background:#111;overflow:hidden}.jg-whistle .j-hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.jg-whistle .j-hero>div{position:absolute;inset:auto 0 0;padding:90px 36px 22px;background:linear-gradient(transparent,rgba(0,0,0,.88) 62%)}.jg .j-hero p{color:#fff;font-size:16px;font-weight:700}.jg .j-hero h2{font:400 92px/1.05 " + TAB + ";letter-spacing:-.02em;color:#fff}.jg .j-hero h2 span{color:#ffe11a}.jg-whistle .j-strip{display:flex;align-items:center;justify-content:center;gap:14px;margin:0 -36px;padding:11px 36px;background:#111;color:#fff;font-size:18px;font-weight:700;line-height:1.3}.jg .j-strip b{font-size:32px;font-weight:900}.jg .j-strip img.logo{width:34px;height:34px}.jg-whistle .jg-lead{font-size:24px;line-height:1.5;font-weight:800;letter-spacing:-.03em}",
    ".jg .j-hz{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:14px;margin-top:14px}.jg .j-hz>div{display:grid;grid-template-columns:112px 1fr auto;grid-template-rows:auto auto 1fr;gap:0 14px;background:#d3141c;color:#fff;line-height:1.35;padding-right:16px}.jg .j-hz .z{background:#2c2f34}.jg .j-hz .jg-face{grid-row:1/4;width:112px;height:124px;background:rgba(255,255,255,.16)}.jg .j-hz small{font-size:15px;font-weight:700;padding-top:14px}.jg .j-hz b{grid-column:2;font:400 27px/1.2 " + TAB + "}.jg .j-hz em{grid-column:3;grid-row:1/3;font-style:normal;font-size:36px;font-weight:900;align-self:end;line-height:1}.jg .j-hz p{grid-column:2/-1;font-size:15.5px;margin-top:5px}",
    // Sunday Locker Room
    ".jg-locker{background:#fbf3f4;--ac:#8f1d46;--ln:#ead8dd}.jg-locker .j-lead{display:grid;grid-template-columns:1fr auto;gap:26px;align-items:end}.jg-locker .j-lead figure{margin:0;width:190px}.jg-locker .j-lead .jg-face{height:190px;background:#ecd6dc}.jg-locker figcaption{background:#8f1d46;color:#fff;font-size:15px;font-weight:700;line-height:1.3;padding:7px 10px;text-align:center}.jg-locker .jg-by{border:0}.jg-locker .jg-txt{border-top:1px solid #d9bcc5;padding-top:16px}.jg .j-mood{display:grid;grid-template-columns:1fr 1fr;gap:0 36px}.jg .j-mood>div{display:grid;grid-template-columns:38px 1fr auto;gap:12px;align-items:center;padding:6px 0;border-bottom:1px solid var(--ln);font-size:16px;line-height:1.35}.jg .j-mood .jg-face{width:38px;height:38px;border-radius:50%;background:#ecd6dc}.jg .j-mood span{font-size:15px;font-weight:700;color:#5d5559}.jg .j-mood .m6,.jg .j-mood .m5{color:#1f6a45}.jg .j-mood .m2,.jg .j-mood .m1,.jg .j-mood .m0{color:#a3231d}.jg .j-plate{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-top:18px}.jg .j-plate>div{line-height:1.35;border-bottom:3px solid #8f1d46;padding-bottom:10px}.jg .j-plate .jg-face{width:100%;aspect-ratio:1;background:#ecd6dc;margin-bottom:9px}.jg .j-plate small,.jg .j-plate b,.jg .j-plate>div>span:last-child{display:block}.jg .j-plate small{font-size:14px;color:#8f1d46;font-weight:700}.jg .j-plate b{font:900 21px/1.3 " + HED + "}.jg .j-plate>div>span:last-child{font-size:15px;color:#555}",
    // Offside TV: a dark video page
    ".jg-offside{background:#131417;color:#f1f1f1;--ac:#ff5b50;--ln:#35373d}.jg .j-ch{display:flex;align-items:center;gap:10px;font-size:15px;line-height:1.4;color:#b9bcc4;padding-bottom:14px}.jg .j-ch i{display:grid;place-items:center;width:38px;height:27px;background:#e22a20;border-radius:7px;color:#fff;font-size:13px}.jg .j-ch b{font-size:21px;font-weight:800;color:#fff}.jg-offside .ol-scrapb{margin-left:auto;color:#ddd;border-color:#777}.jg .j-thumb{position:relative;aspect-ratio:16/9;background:#333;overflow:hidden}.jg .j-thumb>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:saturate(1.3) contrast(1.08)}.jg .j-thumb::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.66),transparent 72%)}.jg .j-thumb .jg-face{position:absolute;right:4%;bottom:0;width:36%;aspect-ratio:1;z-index:1}.jg .j-thumb h3{position:absolute;z-index:2;left:30px;bottom:34px;font:400 78px/1.12 " + TAB + ";letter-spacing:-.01em;color:#fff;-webkit-text-stroke:10px #000;paint-order:stroke fill}.jg .j-thumb h3 span{color:#ffe11a}.jg .j-thumb em{position:absolute;z-index:2;right:12px;bottom:12px;background:rgba(0,0,0,.85);color:#fff;font-style:normal;font-size:15px;font-weight:700;line-height:1;padding:5px 7px;border-radius:4px}",
    ".jg-offside h2{font:800 25px/1.4 " + SAN + ";letter-spacing:-.03em;margin-top:15px}.jg .j-meta{font-size:15px;color:#b9bcc4;line-height:1.5}.jg .j-fc{background:#fff;color:#1b1b1b;border-radius:10px;padding:16px 20px;margin-top:20px}.jg .j-fc h3{font-size:19px;font-weight:800;line-height:1.4;padding-bottom:8px}.jg .j-fc h3 small{display:block;font-size:14px;font-weight:500;color:#666}.jg .j-fc>div{display:grid;grid-template-columns:62px 1fr;gap:14px;align-items:start;border-top:1px solid #e4e4e4;padding:11px 0}.jg .j-fc em{font-style:normal;font-size:15px;font-weight:800;line-height:1;text-align:center;padding:8px 0;border-radius:4px;background:#1f6a45;color:#fff}.jg .j-fc .hm em{background:#f2c230;color:#1b1b1b}.jg .j-fc .no em{background:#c22f24}.jg .j-fc p{font-size:16px;line-height:1.55;color:#444}.jg .j-fc p b{display:block;font-size:17px;color:#1b1b1b}.jg .j-fc .j-ac{display:flex;justify-content:space-between;align-items:baseline;border-top:2px solid #1b1b1b;padding-top:10px;color:#1b1b1b;font-weight:700}.jg .j-fc .j-ac b{display:inline;font-size:28px;font-weight:900}",
    ".jg-offside .jg-h{border-color:#55585f}.jg-offside :is(.jg-h small,.jg-foot){color:#b0b3bb}.jg .j-cm>div{display:grid;grid-template-columns:40px 1fr;gap:12px;padding:9px 0}.jg .j-cm i{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;color:#fff;font-weight:800;font-size:16px}.jg .j-cm p{font-size:16.5px;line-height:1.5}.jg .j-cm small{display:block;font-size:14px;color:#b0b3bb}.jg .j-lc p{font-size:15.5px;line-height:1.5;padding:5px 8px}.jg .j-lc em{display:inline-block;min-width:40px;font-style:normal;color:#b0b3bb}.jg .j-lc b{color:#b0b3bb;font-weight:600;margin-right:4px}.jg .j-lc .g{background:#2b3a2f;color:#c9f3d6;font-weight:700}.jg .j-pv>div{display:grid;grid-template-columns:116px 1fr;gap:12px;align-items:center;padding:7px 0}.jg .j-pv img{width:116px;aspect-ratio:16/9;object-fit:cover;border-radius:6px;display:block}.jg .j-pv b{display:block;font-size:16px;line-height:1.4}.jg .j-pv small{font-size:14px;color:#b0b3bb}",
    // Inside Pitch
    ".jg-pitch{background:#f7f8fa;--ac:#1f4f82;--ln:#dfe3e8}.jg-pitch .jg-top>b{font:900 28px/1.1 " + SAN + ";letter-spacing:-.04em}.jg-pitch .jg-h1{font-family:" + SAN + ";font-size:46px}.jg-pitch .jg-by{border-color:var(--ln)}.jg-pitch .jg-txt{column-rule-color:var(--ln);margin-top:20px}.jg .j-xg{display:grid;grid-template-columns:1fr 1fr;gap:0 20px;margin-top:20px;line-height:1.2}.jg .j-xg>div:nth-child(2){text-align:right}.jg .j-xg b{display:block;font-size:68px;font-weight:800;letter-spacing:-.05em;line-height:1;color:#5f6973}.jg .j-xg .us b{color:#1f4f82}.jg .j-xg span{font-size:16px;font-weight:600;color:#444}.jg .j-xg i{grid-column:1/-1;height:12px;background:#b6bfc9;margin-top:12px}.jg .j-xg u{display:block;height:100%;background:#1f4f82;border-right:3px solid #f7f8fa}.jg .j-px>div{display:grid;grid-template-columns:36px 92px 1fr 42px 34px;gap:10px;align-items:center;padding:5px 0;font-size:15.5px;line-height:1.3}.jg .j-px .jg-face{width:36px;height:36px;border-radius:50%;background:#dfe3e8}.jg .j-px b{overflow-wrap:anywhere}.jg .j-px i{height:12px;background:#e6eaef}.jg .j-px u{display:block;height:100%;background:#1f4f82}.jg .j-px em{font-style:normal;text-align:right;font-weight:700}.jg .j-px>div>span:last-child{color:#c22f24;font-size:15px}.jg .j-ln>div{display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid var(--ln);padding:8px 0;line-height:1.3;font-size:16px}.jg .j-ln small{font-size:14px;color:#666;margin-left:8px}.jg .j-ln b{font-size:26px;font-weight:800}",
    ".jg .j-pt th{font-size:14px!important;font-weight:600;color:#555!important;background:none;text-align:right;padding:0 6px 6px!important;border-bottom:2px solid #1b1b1b!important;white-space:nowrap}.jg .j-pt td{font-size:16px!important;line-height:1.4;text-align:right;padding:7px 6px!important;border-bottom:1px solid var(--ln)!important}.jg .j-pt td:first-child{text-align:left;font-weight:700}.jg .j-pt td i{color:#6b737c}.jg .j-pt .b{background:#dbe7f3;font-weight:800;color:#163c64}.jg .j-fl{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:10px}.jg .j-fl>div{display:grid;grid-template-rows:20px 48px 48px 20px auto;justify-items:center;line-height:1.3;font-size:15px}.jg .j-fl i{width:70%;background:#1f4f82;align-self:end;grid-row:2}.jg .j-fl i.a{background:#b6bfc9;align-self:start;grid-row:3;border-top:1px solid #555;box-sizing:content-box}.jg .j-fl b{grid-row:1}.jg .j-fl b.a{grid-row:4;color:#666}.jg .j-fl small{grid-row:5;font-size:14px;color:#555;text-align:center}",
    // The Chronicle
    ".jg-chron{background:#fdfaf1;--ac:var(--olc,#8a1f26);--ln:#e6dec9}.jg-chron .j-mast{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:18px;margin:-26px -36px 0;padding:18px 36px;background:var(--ac);color:#fff;font-size:14px;line-height:1.5;text-align:left}.jg-chron .j-mast img.logo{width:66px;height:66px}.jg-chron .j-mast h1{font:900 40px/1.15 " + HED + ";letter-spacing:-.04em;color:#fff}.jg-chron .j-mast small{font-size:15px;color:#fff}.jg-chron .j-mast>span{text-align:right}.jg-chron .j-mast .ol-scrapb{color:#fff;border-color:#fff}.jg-chron .j-pic{margin:0 -36px}.jg-chron .j-body{display:grid;grid-template-columns:1fr 210px;gap:32px;margin-top:18px}.jg-chron aside{border-top:4px solid var(--ac);line-height:1.4;align-self:start}.jg-chron aside .jg-face{width:100%;aspect-ratio:1;background:#eee5cf;margin-bottom:10px}.jg-chron aside small{font-size:14px;color:var(--ac);font-weight:700;display:block}.jg-chron aside b{font:900 26px/1.25 " + HED + "}.jg-chron aside p{font-size:16px;line-height:1.55;color:#444}.jg .j-why{margin:0;padding:0 0 0 24px;font-size:17px}.jg .j-why li{padding:6px 0 6px 4px;line-height:1.5}.jg .j-why li::marker{font-weight:800;color:var(--ac)}.jg .j-rv{display:grid;grid-template-columns:repeat(4,1fr);text-align:center;font-size:15px;line-height:1.3;color:#555}.jg .j-rv b{display:block;font-size:30px;font-weight:800;color:#1b1b1b}.jg .j-rvv{font-size:16px;text-align:center;padding:8px 0!important}",
    // The Terrace: a fan paper, photocopied black and white with one yellow
    ".jg-terrace{background:#fff;--ac:#1b1b1b;--ln:#cfcfcf}.jg-terrace .j-mast{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;font-size:14.5px;line-height:1.5;color:#444;text-align:right}.jg-terrace .j-mast h1{font:400 48px/1 " + TAB + ";background:#1b1b1b;color:#fff;padding:12px 18px 13px;transform:rotate(-1.4deg)}.jg-terrace .j-pic img{filter:grayscale(1) contrast(1.25)}.jg-terrace .j-pic{aspect-ratio:2.4/1}.jg-terrace .jg-h1{font:400 50px/1.15 " + TAB + ";letter-spacing:-.01em;margin-top:20px}.jg .j-log{margin-top:18px;border-top:3px solid #1b1b1b}.jg .j-log>div{display:grid;grid-template-columns:120px 1fr;gap:14px;padding:12px 0;border-bottom:1px solid #1b1b1b;line-height:1.6}.jg .j-log b{font-size:17px;font-weight:900}.jg .j-log p{font-size:17px;line-height:1.6}.jg .j-log .g{background:#ffe24a;margin:0 -12px;padding:12px}.jg .j-note{background:#ffe24a;padding:16px 22px;margin-top:24px}.jg .j-note h3{font:400 22px/1.4 " + TAB + "}.jg .j-note p{font-size:17px;line-height:1.65}.jg .j-note p+p{border-top:1px solid rgba(0,0,0,.25);padding-top:7px;margin-top:7px}.jg .j-song{background:#1b1b1b;color:#fff;padding:22px 28px;margin-top:18px;text-align:center}.jg .j-song small{font-size:15px;color:#ffe24a;font-weight:700}.jg .j-song p{font:400 28px/1.5 " + TAB + "}",
    "@container jg (max-width:640px){.jg .j-hero h2{font-size:52px}.jg .j-hz,.jg .j-mood,.jg-chron .j-body{grid-auto-flow:row;grid-template-columns:minmax(0,1fr)}.jg .j-plate{grid-template-columns:1fr 1fr}.jg .j-thumb h3{font-size:44px}.jg-chron aside{max-width:210px}.jg .j-log>div{grid-template-columns:84px 1fr}.jg-pitch .jg-h1,.jg-terrace .jg-h1{font-size:34px}.jg .j-xg b{font-size:48px}}",
    ".jg .ol-sorry{margin:16px 0 0;font-size:14px;line-height:1.5;border:1px solid var(--ln);padding:9px 12px;color:#444;background:none}.jg .ol-sorry b{background:none;color:var(--ac);padding:0;margin-right:6px;font-size:14px}",
    ".jg>.ol-sorry{order:1}.jg>.jg-foot{order:2}.jg .j-old{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;padding-top:4px}.jg .j-old figure>div{position:relative;aspect-ratio:4/3;overflow:hidden;background:#222}.jg .j-old img{width:100%;height:100%;object-fit:cover;display:block}.jg .j-old b{position:absolute;inset:auto 0 0;padding:30px 12px 10px;font:400 23px/1.2 " + TAB + ";color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.85))}.jg .j-old figcaption{font-size:14.5px;color:#555;padding-top:5px}",
    "@container olv (max-width:1000px){.jg-sp{grid-template-columns:minmax(0,1fr)}}.jg th{color:#555!important}.jg-rate td{white-space:normal!important}@container jg (max-width:640px){.jg-rate .n{width:150px}.jg-rate .r{width:44px}.jg-rate .l{font-size:15px!important;padding-left:12px!important}.jg .j-pt :is(td,th){padding-inline:3px!important}}.jg .fn-alb>div>span.got b{font-size:14px}.jg .fn-stamp i{font-size:13px;color:#6d675b}.jg .fn-stamp i.on{color:#a3231d;border-color:#a3231d}.jg .fn-b :is(small,.fn-res){font-size:14px}",
    // /yn css
    '.ol-view{max-width:1320px;margin:0 auto}.ol-view.jg-v{max-width:1920px}',
    '.ol-vhead{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:10px 14px;border-radius:12px;background:var(--panel,var(--card,var(--uin10, #1b1f27)));color:var(--ink,inherit);border:1px solid var(--line,transparent);margin-bottom:10px}.ol-vhead>b{font-size:17px}.ol-vhead>small{color:var(--muted,var(--uin28, #9aa0a6));font-size:12px}',
    '.ol-dates{display:flex;gap:4px;flex-wrap:wrap;margin-left:auto}.ol-dates button,.ol-mode button{font:800 12px ' + SAN + ';padding:4px 8px;border-radius:7px;border:1px solid var(--line,var(--uin14, #333a45));background:transparent;color:inherit;cursor:pointer}.ol-dates button.on,.ol-mode button.on{background:var(--uin37, #ebe2cd);color:var(--uin9, #1c1a17);border-color:var(--uin37, #ebe2cd)}.ol-dates i{font-style:normal;font-size:10.5px;opacity:.75}.ol-dates i.rW{color:var(--uic5_14_2, #22c55e)}.ol-dates i.rL{color:var(--uic1_13_2, #ef4444)}.ol-dates button.on i.rW{color:var(--uic5_11_1, #15803d)}.ol-dates button.on i.rL{color:var(--uic1_10_2, #b91c1c)}.ol-mode{display:flex;gap:4px}',
    '.ol-ordb{font:800 12px ' + SAN + ';padding:4px 8px;border-radius:7px;border:1px solid var(--line,var(--uin14, #333a45));background:transparent;color:inherit;cursor:pointer}.ol-ordb.on{background:var(--uic3_16_1, #f0b429);color:var(--uin9, #1c1a17);border-color:var(--uic3_16_1, #f0b429)}.ol-card.drg,.ol-ord .drg{opacity:.35}.ol-row,.ol-ord .l{user-select:none;-webkit-user-select:none}.ol-dragging,.ol-dragging *{cursor:grabbing!important}',
    '.ol-ord{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:-4px 0 10px;padding:8px 10px;border:1px solid var(--line,var(--uin14, #333a45));border-radius:9px;font:700 12px ' + SAN + '}.ol-ord>b{font-weight:900}.ol-ord>small{opacity:.65;font-weight:600}.ol-ord .l{display:flex;flex-wrap:wrap;gap:5px;flex-basis:100%}.ol-ord .l span{display:inline-flex;align-items:center;gap:4px;padding:3px 4px 3px 8px;border-radius:7px;background:var(--uin37, #ebe2cd);color:var(--uin9, #1c1a17);cursor:grab;white-space:nowrap}.ol-ord .l em{font-style:normal;font-weight:900;color:var(--uic2_11_1, #b45309)}.ol-ord .l button{border:0;background:rgba(0,0,0,.08);border-radius:5px;width:20px;height:20px;cursor:pointer;font-size:10px;color:var(--uin9, #1c1a17)}.ol-ord .l button:disabled{opacity:.25;cursor:default}.ol-ord>button{font:800 12px ' + SAN + ';padding:4px 10px;border-radius:7px;border:1px solid var(--line,var(--uin14, #333a45));background:transparent;color:inherit;cursor:pointer}.ol-ord>button.ok{background:var(--uin37, #ebe2cd);color:var(--uin9, #1c1a17);border-color:var(--uin37, #ebe2cd)}',
    '.ol-v{cursor:pointer;border-radius:4px}.ol-v:hover{background:rgba(var(--uin24r, 127, 127, 127), .12)}.ol-v.mine{outline:2px solid var(--uic3_16_1, #f0b429);outline-offset:1px}.ol-mv{text-decoration:none;font:800 10.5px ' + SAN + ';background:var(--uic3_16_1, #f0b429);color:var(--uin9, #1c1a17);border-radius:4px;padding:0 4px;margin-left:4px;white-space:nowrap}',
    '.ol-spat{margin-top:12px;background:rgba(0,0,0,.05);padding:10px 12px;border-top:3px double currentColor}.ol-spat small{display:block;font:800 11px ' + SAN + ';letter-spacing:.08em;opacity:.7}.ol-spat q{display:block;font:800 17px/1.35 ' + SER + ';margin:4px 0 2px}.ol-spat cite{font:700 12px ' + SAN + ';font-style:normal;opacity:.75}.ol-spat p{font:700 13.5px/1.5 ' + SAN + ';margin:6px 0 0!important}.ol-in-offside .ol-spat{background:rgba(255,255,255,.06)}',
    '.ol-scrapb{margin-left:8px;font:800 10.5px ' + SAN + ';padding:1px 7px;border-radius:9px;border:1px solid currentColor;background:transparent;color:inherit;cursor:pointer;letter-spacing:0}.ol-scrapb.on{background:var(--uic3_16_1, #f0b429);color:var(--uin9, #1c1a17);border-color:var(--uic3_16_1, #f0b429)}',
    '.ol-xb{position:absolute;top:-7px;right:8px;text-decoration:none;font:900 10px/16px ' + SAN + ';background:var(--uic1_11_2, #c8102e);color:#fff;border-radius:4px;padding:0 5px;box-shadow:0 1px 2px rgba(0,0,0,.4)}',
    // the kiosk, the scrapbook, the calendar
    '.jc{container-type:inline-size;display:flex;flex-direction:column;aspect-ratio:3/4;overflow:hidden;background:#fbfaf6;color:#1b1b1b;text-align:left;position:relative;word-break:keep-all;box-shadow:0 8px 18px rgba(0,0,0,.45)}.jc .cm{font:900 max(12.5px,8.6cqw)/1.2 ' + HED + ';font-style:normal;letter-spacing:-.02em;padding:4.5cqw 5cqw 3cqw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jc .ci{position:relative;flex:1;min-height:0;overflow:hidden;background:#222;margin:0 5cqw}.jc .ci img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.jc>b{font:900 max(12.5px,8.4cqw)/1.28 ' + HED + ';letter-spacing:-.03em;padding:3.6cqw 5cqw 5cqw;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.jc u{position:absolute;left:0;bottom:0;background:#111;color:#fff;font:800 max(12px,5.4cqw)/1.5 ' + SAN + ';text-decoration:none;padding:.5cqw 3cqw}',
    '.jc-daily .cm{color:#a3231d}.jc-whistle{background:#111;color:#fff}.jc-whistle .cm{font:400 11cqw/1.2 ' + TAB + ';letter-spacing:0;background:#d3141a}.jc-whistle .ci,.jc-offside .ci,.jc-chron .ci{margin:0}.jc-whistle>b,.jc-offside>b{position:absolute;inset:auto 0 0;padding-top:22cqw;font:400 13.5cqw/1.12 ' + TAB + ';letter-spacing:0;color:#ffe21a;background:linear-gradient(transparent,rgba(0,0,0,.9) 60%)}.jc-locker{background:#fdf3f3}.jc-locker .cm{color:#8a1741}.jc-offside{background:#121317;color:#fff}.jc-offside .cm{font:800 7.6cqw/1.4 ' + SAN + '}.jc-offside>b{color:#fff;font-size:11.5cqw}.jc u.pl{inset:0;margin:auto;width:20cqw;height:14cqw;top:-14cqw;border-radius:4cqw;background:#e32a23;display:grid;place-items:center;font-size:8cqw;line-height:1;padding:0}.jc-pitch{background:#f7f9fc}.jc-pitch .cm{color:#1d4c82;font-family:' + SAN + '}.jc-pitch>b{font-family:' + SAN + ';font-weight:800}.jc-chron{background:#fdfaf1}.jc-chron .cm{background:var(--olc,#8a1f26);color:#fff}.jc-terrace{background:#fff}.jc-terrace .cm{font:400 9.5cqw/1.3 ' + TAB + ';background:#1b1b1b;color:#fff;align-self:flex-start;margin:4cqw 5cqw 3cqw;padding:1.2cqw 4cqw;rotate:-1.5deg}.jc-terrace .ci img{filter:grayscale(1)}.jc-terrace>b{font:400 9.4cqw/1.25 ' + TAB + ';letter-spacing:0}.k2-old .jc>b{-webkit-line-clamp:2}.jc-board{background:#10261d;color:#eef6f1}.jc-board .cm{color:#7fe0a8;font-family:' + SAN + '}.jc-board>b{font-family:' + SAN + ';font-weight:800;margin-bottom:auto}.jc-board em{font:600 max(12px,5.4cqw)/1.4 ' + SAN + ';font-style:normal;background:rgba(255,255,255,.09);margin:0 5cqw 2.4cqw;padding:2.4cqw 3.4cqw}',
    '.ol-k2{position:relative;border-radius:14px;overflow:hidden;padding:44px 26px 0;color:#f3efe6;background:linear-gradient(#141a26,#17140f 46%,#12100c)}.ol-k2 .awn{position:absolute;left:0;right:0;top:0;height:24px;background:repeating-linear-gradient(90deg,#b91c1c 0 46px,#f3ece0 46px 92px);box-shadow:0 6px 12px rgba(0,0,0,.45)}.k2-sign{text-align:center}.k2-sign b{display:block;font:900 30px/1.3 ' + HED + ';letter-spacing:.06em;color:#f6cf4a}.k2-sign small{display:block;font:600 15px/1.5 ' + SAN + ';color:#f3efe6}.k2-say{margin:6px 0 22px;text-align:center;font:500 15px/1.6 ' + SAN + ';color:#cfc7b8}.k2-x{display:block;font:900 14px/1.7 ' + SAN + ';font-style:normal;color:#111;background:#ffd814;padding:0 12px;margin:0 auto 6px;width:max-content;max-width:100%}.ol-k2.xgold .awn{background:repeating-linear-gradient(90deg,#e0a800 0 46px,#fff3c4 46px 92px)}.ol-k2.xmono{filter:grayscale(1)}.ol-k2.xmono .k2-x{background:#fff}.ol-k2.xderby .awn{background:repeating-linear-gradient(90deg,#8f1d18 0 46px,#1d3f8f 46px 92px)}',
    '.k2-covers{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:22px}.k2-covers button,.k2-old button{border:0;padding:0;margin:0;background:none;color:inherit;cursor:pointer;text-align:left;min-width:0}.k2-covers .jc,.k2-old .jc{transition:transform .2s}.k2-covers button:hover .jc,.k2-old button:hover .jc{transform:translateY(-6px)}.k2-covers button:focus-visible,.k2-old button:focus-visible{outline:3px solid #f6cf4a;outline-offset:3px}.k2-side{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:26px;margin:30px 0 22px;border-top:1px solid #4a4336;padding-top:16px}@container olv (max-width:900px){.k2-covers{grid-template-columns:repeat(2,minmax(0,1fr))}.k2-side{grid-template-columns:minmax(0,1fr)}}.k2-bd h5{display:flex;justify-content:space-between;align-items:center;margin:0 0 8px;font:800 18px/1.5 ' + SAN + ';color:#f6cf4a}.k2-bd h5 button{border:1px solid #6d6350;background:transparent;color:#f3efe6;font:600 14px/1.4 ' + SAN + ';padding:4px 12px;border-radius:6px;cursor:pointer}.k2-bd p{margin:0;display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid #37322a;font:500 15px/1.5 ' + SAN + ';color:#f3efe6}.k2-bd p.e{display:block;border:0;color:#cfc7b8}.k2-old{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.k2-old small{display:block;font:500 13.5px/1.4 ' + SAN + ';color:#cfc7b8;margin-top:7px}.k2-tick{margin:0 -26px;background:#0b0a08;padding:10px 26px;display:flex;flex-wrap:wrap;gap:4px 28px;font:700 15px/1.5 ' + SAN + ';color:#f2b21c}',
    '.ol-book{margin:0 0 14px;padding:16px 18px;border:1px solid var(--line,var(--uin14, #333a45));border-radius:10px}.ol-book .bh{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px}.ol-book .bh b{font:900 18px ' + SAN + '}.ol-book .bh small{font:500 14px ' + SAN + ';opacity:.8;flex:1;min-width:200px}.ol-book button{font:700 14px/1.4 ' + SAN + ';padding:4px 11px;border-radius:7px;border:1px solid var(--line,var(--uin14, #333a45));background:transparent;color:inherit;cursor:pointer}.ol-book button.on{background:var(--uic3_16_1, #f0b429);color:var(--uin9, #1c1a17);border-color:var(--uic3_16_1, #f0b429)}.ol-book :is(.g,.cal-g){display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:20px 16px}.ol-book .it{min-width:0;display:flex;flex-direction:column;position:relative}.ol-book .it.best .jc{outline:4px solid var(--uic3_16_1, #f0b429)}.ol-book .it>button.op{display:block;padding:0;border:0;border-radius:0;width:100%}.ol-book .it small{font:500 14px/1.4 ' + SAN + ';margin:9px 0 6px;opacity:.85}.ol-book .it>span:last-child{display:flex;gap:6px;align-items:center;margin-top:auto}.ol-book .it i.no{font:500 13px/1.4 ' + SAN + ';font-style:normal;opacity:.7}.ol-book :is(.e,.empty){font:500 15px ' + SAN + ';opacity:.8;margin:4px 0}.cal-m{margin-top:14px}.cal-m h5{font:800 17px ' + SAN + ';margin:0 0 10px;padding-bottom:6px;border-bottom:1px solid var(--line,var(--uin14, #333a45))}',
    '.ol-pitch header b.en{font:400 32px ' + TAB + ';letter-spacing:.02em}',
    '#view-story .ol-warning{color:var(--acc-t,var(--acc));text-align:left;white-space:normal;overflow-wrap:anywhere;margin:0 0 8px} .ol-reading .ol-options{margin:12px 0 4px}',
    '@media(max-width:760px){.ol-reading .ol-row{display:flex;overflow-x:auto;padding:3px;scroll-snap-type:x proximity}.ol-reading .ol-card{flex:0 0 152px;scroll-snap-align:start}}',
    '.ol-row{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:8px;margin-bottom:12px}',
    '.ol-card{container-type:inline-size;position:relative;border-radius:9px;padding:7px 9px 6px;background:var(--uin37, #ebe2cd);color:var(--uin9, #1c1a17);cursor:pointer;border:2px solid transparent;display:flex;flex-direction:column;gap:3px;min-height:92px;transition:transform .12s}.ol-card:hover{transform:translateY(-2px)}.ol-card.cur{border-color:var(--uic3_16_1, #f0b429);box-shadow:0 0 0 2px rgba(var(--uic3_16_1r, 240, 180, 41), .35)}.ol-card.off{opacity:.45}',
    '.ol-card .nm{font:900 12.5px ' + SAN + ';display:flex;gap:4px;align-items:center;white-space:nowrap;overflow:hidden}.ol-card .nm i{font-style:normal}.ol-card .nm .t{font:inherit;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ol-card .nm u{flex:none}.ol-card .nm u{text-decoration:none;margin-left:auto;font-size:10px;background:var(--uin9, #1c1a17);color:var(--uic3_16_1, #f0b429);padding:0 5px;border-radius:3px}',
    '.ol-card .hl{font:800 12.5px/1.3 ' + SAN + ';display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.ol-card .ft{margin-top:auto;display:flex;gap:4px;align-items:center;font:700 10.5px ' + SAN + ';color:var(--uin20, #6b6151)}.ol-card .ft span{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ol-card .ft button{border:1px solid var(--uin30, #b9ab8c);background:transparent;border-radius:4px;font:900 11px ' + SAN + ';width:20px;height:18px;padding:0;cursor:pointer;color:var(--uin9, #1c1a17)}',
    '.ol-c-board{background:var(--uin10, #20252b);color:var(--uin38, #e8f2e0);box-shadow:inset 0 0 0 1px #8fd16a55}.ol-c-board .nm b,.ol-c-board .nm i{color:var(--uic5_16_1, #8fd16a)}.ol-c-board .ft,.ol-c-board .ft button{color:var(--uic5_16_0, #a9c79a);border-color:var(--uic5_11_1, #5d7f4c)}.ol-n-board{background:var(--uin10, #20252b);color:var(--uin38, #e8f2e0)}.ol-n-board .mh{color:var(--uic5_16_1, #8fd16a);font-family:Anton,sans-serif;letter-spacing:.04em}' +
    '.ol-c-daily .nm{font-family:' + SER + '}.ol-c-whistle{background:var(--uic1_11_2, #c8241c);color:#fff}.ol-c-whistle .ft,.ol-c-whistle .ft button{color:var(--uin37, #ffe1dc);border-color:var(--uic1_16_1, #ff9a8f)}.ol-c-locker{background:var(--uin9, #2a1520);color:#fff}.ol-c-locker .nm{color:var(--uic0_15_2, #ff7fb1)}.ol-c-locker .ft,.ol-c-locker .ft button{color:var(--uin33, #d9b8c6);border-color:var(--uic0_8_0, #6b3a52)}.ol-c-offside{background:var(--uin8, #121417);color:#fff}.ol-c-offside .nm{color:var(--uic3_18_2, #ffd400)}.ol-c-offside .ft,.ol-c-offside .ft button{color:var(--uin28, #9aa0a6);border-color:var(--uin15, #3a3f47)}.ol-c-chron .nm{color:var(--uic1_11_2, #c8102e)}.ol-c-terrace{background:var(--uin38, #f2efe8)}',
    // newsprint sheet
    '.ol-sheet{container:olp/inline-size;position:relative;margin:6px auto 0;padding:24px 32px 26px;color:var(--uin10, #24211c);background-color:var(--uin37, #ebe2cd);background-image:linear-gradient(180deg,transparent 49.2%,rgba(var(--uin13r, 70, 50, 20), .10) 49.7%,rgba(255,255,255,.35) 50.1%,transparent 50.8%),linear-gradient(90deg,rgba(var(--uin16r, 90, 70, 40), .10),transparent 4%,transparent 96%,rgba(var(--uin16r, 90, 70, 40), .12)),radial-gradient(ellipse at 30% 20%,rgba(255,255,255,.35),transparent 60%);box-shadow:0 2px 0 var(--uin34, #d9ccb0),0 3px 0 var(--uin32, #cbbd9e),0 4px 0 var(--uin34, #d9ccb0),0 22px 50px rgba(0,0,0,.5);clip-path:polygon(0 .3%,12% 0,31% .25%,55% 0,78% .2%,100% 0,99.85% 25%,100% 52%,99.8% 78%,100% 100%,70% 99.75%,44% 100%,20% 99.8%,0 100%,.15% 70%,0 40%);font-family:' + SAN + '}',
    '.ol-sheet::after{content:"";position:absolute;right:0;bottom:0;width:40px;height:40px;background:linear-gradient(135deg,transparent 50%,var(--uin33, #d3c5a6) 50%,var(--uin37, #f1e9d6) 70%,var(--uin32, #c9b994))}',
    '.ol-sheet h1,.ol-sheet h2,.ol-sheet h5{display:block;color:inherit;margin:0;padding:0;border:0;background:none;text-transform:none}.ol-sheet h1::before,.ol-sheet h2::before,.ol-sheet h5::before{display:none}.ol-sheet h2,.ol-sheet h1,.ol-sheet b,.ol-sheet p{text-shadow:0 0 .6px rgba(var(--uin9r, 30, 25, 15), .4)}.ol-sheet p{margin:0}.ol-sheet img{display:inline-block}',
    '.ol-folio{display:flex;justify-content:space-between;font:700 10.5px ' + SER + ';color:var(--uin18, #5a5144);letter-spacing:.08em;border-bottom:1px solid var(--uin25, #8f8571);padding-bottom:3px;margin-bottom:8px}',
    '.ol-foot{display:flex;flex-wrap:wrap;gap:4px 14px;justify-content:space-between;margin-top:14px;padding-top:6px;border-top:1px solid var(--uin30, #b9ab8c);font:600 11px ' + SAN + ';color:var(--uin22, #7a705f)}',
    '.ol-ini{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;color:#fff;font:900 13px ' + SER + ';flex:none}',
    '.ol-mir{display:grid;grid-template-columns:44px 1fr 74px 1fr 44px;align-items:center;gap:6px;margin:4px 0;font:800 12.5px ' + SAN + '}.ol-mir span{text-align:center;color:var(--uin18, #5a5144);font-size:11.5px}.ol-mir i{height:8px;display:block}.ol-mir i.l{justify-self:end;background:var(--uic9_9_1, #2b4f9e)}.ol-mir i.r{background:var(--uic1_10_1, #a8322a)}.ol-mir b:last-child{text-align:right}',
    '.ol-note{color:var(--uin20, #6b6151);font:600 13px ' + SAN + '}',
    // daily (broadsheet)
    '.ol-ear{border-top:3px solid var(--uin11, #2a261f);padding-top:5px;font-family:' + SER + '}.ol-ear small{display:block;font:900 10.5px ' + SAN + ';color:var(--uic1_8_1, #8a1c1c);letter-spacing:.1em}.ol-ear b{display:block;font-size:19px;font-weight:900}.ol-ear span{font-size:11.5px;color:var(--uin18, #5a5144)}.ol-ear.r{text-align:right}',
    '.ol-dl{margin-top:5px;font:700 11.5px ' + SAN + ';color:var(--uin15, #4a4338);letter-spacing:.06em}.ol-dl i{font-style:normal;color:var(--uic1_8_1, #8a1c1c);margin:0 7px}',
    '.ol-secbar{display:flex;align-items:center;gap:12px;margin:6px 0 14px;border-bottom:3px double var(--uin11, #2a261f);padding-bottom:6px;font:800 12.5px ' + SAN + '}.ol-secbar b{background:var(--uin11, #2a261f);color:var(--uin37, #efe7d6);letter-spacing:.08em;padding:3px 10px;text-shadow:none}.ol-secbar span{color:var(--uin18, #5a5144)}.ol-secbar em{margin-left:auto;font-style:normal;font-weight:900}',
    '.ol-by{display:flex;gap:9px;align-items:center;padding:7px 0;border-top:1px solid var(--uin30, #b9ab8c);font:600 13px ' + SAN + ';color:var(--uin15, #4a4338)}.ol-by b{color:var(--uin10, #23201b)}',
    '.ol-cap{font:500 12.5px ' + SER + ';color:var(--uin15, #4a4338);padding:6px 0 8px;border-bottom:1px solid var(--uin30, #b9ab8c)}.ol-cap b{color:var(--uic1_8_1, #8a1c1c);margin-right:4px}.ol-cap i{font:700 10.5px ' + SAN + ';font-style:normal;color:var(--uin22, #7a705f);margin-left:6px}',
    '.ol-kv{display:flex;justify-content:space-between;font:700 12.5px ' + SAN + ';padding:3px 0;border-bottom:1px dotted var(--uin30, #b9ab8c)}.ol-kv span{color:var(--uin18, #5a5144)}',
    '.ol-sm{margin-top:6px!important;font:800 12.5px ' + SAN + '}',
    /* xi-box-v2 */ '.ol-xi{margin-top:12px;padding-top:8px;border-top:2px solid currentColor}.ol-xi .shp6{display:flex;flex-direction:column;gap:6px}.ol-xi .mxg-h{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 8px}.ol-xi .mxg-h b{font-size:13px;font-weight:900}.ol-xi .mxg-h small{font-size:11.5px;opacity:.75;white-space:nowrap}.ol-xi .mx-pitch{height:330px!important;min-height:0;border-radius:4px}.ol-xi .mx-p{width:60px;transform:translate(-50%,-50%);gap:2px}.ol-xi .mx-p .mx-f{width:auto;height:auto;margin:0}.ol-xi .mx-p .mx-f .face,.ol-xi .mx-p .mx-f .initials,.ol-xi .mx-p .mx-f img{display:none}.ol-xi .mx-p .mx-r{position:static;transform:none;display:inline-block;font-size:11.5px;padding:2px 6px;white-space:nowrap}.ol-xi .mx-p .mx-r.t-o{background:var(--uin18, #475569)}.ol-xi .mx-p .mx-t{max-width:60px;padding:1px 3px}.ol-xi .mx-p .mx-t b{display:block;max-width:56px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px}.ol-xi .mx-p .mx-t small{display:none}.ol-xi .mx-p .mx-pos{display:none}.ol-xi .mx-p .mx-t{background:rgba(var(--uin6r, 10, 14, 12), .62);border-radius:3px}.ol-xi .mx-p .mx-t b{color:#fff}.ol-xi .mxg-h{display:block!important}.ol-xi .mxg-h b,.ol-xi .mxg-h small{display:block!important;white-space:normal!important}.ol-xi .mx-p[data-on]::after{content:\'↺ \' attr(data-on);font-size:10.5px;font-weight:700;color:#fff;line-height:1;text-shadow:0 1px 2px rgba(0,0,0,.7);white-space:nowrap}',
    /* rate-one-v1: rating numbers never break onto two lines (PC serif is wider than the mock's) */ '.ol-rate em,.ol-cb11 span b,.ol-irt td:first-child b,.ol-hz p b,.ol-wstar b{white-space:nowrap}.ol-cb11 span b{flex:none}',
    // whistle (red-top back page)
    '.ol-wdek{display:inline-block;background:var(--uic3_17_2, #f0d23a);color:var(--uin9, #1c1a17);font:400 21px ' + TAB + ';padding:3px 12px;text-shadow:none!important}',
    '.ol-wby{font:900 11.5px ' + SAN + '!important;color:var(--uic1_11_2, #d0201a);letter-spacing:.06em;margin-bottom:4px!important}',
    // locker
    // offside (a screen, not paper)
    // pitch (data)
    '.ol-pitch header{display:flex;align-items:baseline;gap:14px;border-bottom:1px solid var(--uin11, #2a261f);padding-bottom:10px}.ol-pitch header b{font:900 32px ' + SAN + ';letter-spacing:-.05em}.ol-pitch header>span{font:700 12px ' + SAN + ';color:var(--uin20, #6b6151)}.ol-pitch nav{margin-left:auto;display:flex;gap:16px;font:800 13px ' + SAN + ';color:var(--uin18, #5a5144)}.ol-pitch nav .on{color:var(--uin9, #1c1a17);box-shadow:inset 0 -2px var(--uic1_13_2, #e2561c)}',
    '.ol-pg{display:grid;grid-template-columns:minmax(0,1fr) 350px;gap:26px;margin-top:14px}.ol-pitch .k{font:900 12px ' + SAN + ';color:var(--uic1_13_2, #e2561c);letter-spacing:.04em}.ol-pitch h2{font:900 40px/1.14 ' + SAN + ';letter-spacing:-.05em;margin:6px 0 10px}.ol-pitch .st{font:500 17px/1.55 ' + SER + ';color:var(--uin14, #3d372e);margin-bottom:10px!important}',
    '.ol-pitch .cap{font:600 11px ' + SAN + ';color:var(--uin22, #7a705f);margin-bottom:10px!important}',
    '.ol-pitch .tx{font:500 15px/1.72 ' + SER + ';color:var(--uin10, #23201b)}.ol-pitch .ol-mir i.l{background:var(--uic1_13_2, #e2561c)}.ol-pitch .ol-mir i.r{background:var(--uic9_9_1, #2b4f9e)}',
    '.ol-pitch .nums{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.ol-pitch .nums div{border:1px solid var(--uin30, #b9ab8c);padding:8px 10px}.ol-pitch .nums small{display:block;font:800 11px ' + SAN + ';color:var(--uin20, #6b6151)}.ol-pitch .nums b{font:900 21px ' + SAN + ';letter-spacing:-.03em}.ol-pitch .nums em{display:block;font:800 11.5px ' + SAN + ';font-style:normal;color:var(--uic1_13_2, #e2561c)}',
    '.ol-pitch .top3{margin-top:12px;border-top:3px solid var(--uin9, #1c1a17);padding-top:8px}.ol-pitch .top3 h5{font:900 13px ' + SAN + ';margin-bottom:4px}.ol-pitch .top3 div{display:flex;align-items:center;gap:10px;padding:5px 0;border-bottom:1px solid var(--uin32, #cdbf9f)}.ol-pitch .top3 img{width:30px}.ol-pitch .top3 span{flex:1;font:900 14px ' + SAN + '}.ol-pitch .top3 small{display:block;font:600 11.5px ' + SAN + ';color:var(--uin20, #6b6151)}.ol-pitch .top3 em{font-style:normal;background:var(--uin9, #1c1a17);color:#fff;font:900 14px ' + SAN + ';padding:2px 8px}',
    // chronicle (club programme)
    '',
    '.ol-hbody{column-count:2;column-gap:22px;column-rule:1px solid var(--uin32, #cdbf9f);margin-top:10px}.ol-hbody p{font:500 15px/1.66 ' + SER + ';margin:0 0 9px!important;text-align:left;word-break:normal;overflow-wrap:anywhere}',
    // terrace (zine)
    '.ol-trec{margin-top:14px;border-top:3px solid var(--uin9, #1a1a1a);padding-top:8px}.ol-trec h5{font:900 15px ' + SAN + ';margin-bottom:2px}.ol-trec p{padding:5px 0;border-bottom:1px dashed var(--uin25, #888);font:700 13.5px ' + SAN + '}.ol-trec p::before{content:"✎ "}',
    // rack (pull-out: transform/opacity only)
    '.ol-fun{margin:18px 0 20px;border-top:4px solid var(--uin9, #1c1a17);padding-top:10px}.fn-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;margin-top:8px}.fn-b{min-width:0;border:2px solid #111;background:#fbf6ea;padding:11px 13px;color:#111}.fn-b h5{margin:0 0 8px;font:900 17px ' + SER + ';color:#111}.fn-b h5 small{font:600 11.5px ' + SAN + ';color:#555;margin-left:6px}.fn-res{display:block;margin-top:8px;font:700 12.5px ' + SAN + ';color:#8f2a22}',
    '.fn-quiz{background:#111;color:#fff}.fn-quiz h5{color:#ffd814}.fn-quiz h5 small{color:#cfc7b4}.fn-quiz p{margin:8px 0 5px;font:800 14px ' + SAN + ';color:#ffd814}.fn-quiz div{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.fn-quiz button{border:2px solid #fff;background:#111;color:#fff;font:800 13.5px ' + SAN + ';padding:7px 4px;cursor:pointer;min-width:0}.fn-quiz button:hover{background:#333}.fn-quiz button.ok{background:#1f8a55;border-color:#7fe0a8}.fn-quiz button.no{background:#8f2a22;border-color:#ff9a8f}.fn-quiz button.off{opacity:.55}.fn-quiz .fn-res{color:#ffd814}',
    '.fn-v{position:relative;display:flex;align-items:center;gap:10px;width:100%;margin:0 0 7px;border:2px solid #111;background:#fff;padding:5px 10px;cursor:pointer;overflow:hidden;color:#111}.fn-v i{position:absolute;left:0;top:0;bottom:0;background:#ffe14a;z-index:0}.fn-v img{position:relative;z-index:1;width:30px;height:30px;object-fit:contain}.fn-v b{position:relative;z-index:1;font:800 15px ' + SER + ';flex:1;text-align:left}.fn-v em{position:relative;z-index:1;font:800 14px ' + SAN + ';font-style:normal}.fn-v.mine{box-shadow:4px 4px 0 #111}',
    '.fn-alb>div{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.fn-alb span{aspect-ratio:3/4;display:grid;place-items:center;border:2px dashed #a79a80;color:#a79a80;font:700 14px ' + SAN + ';border-radius:8px;min-width:0}.fn-alb span.got{border:2px solid #111;background:linear-gradient(135deg,#b9f5c8,#ffe9a8 35%,#ffb3d9 65%,#a8d8ff);box-shadow:3px 3px 0 #111;align-content:center;gap:2px;padding:4px}.fn-alb span.got img{width:62%}.fn-alb span.got b{font:800 11.5px ' + SAN + ';color:#111;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fn-alb span.new{rotate:-3deg;outline:3px solid #c8241c}',
    '.fn-stamp>div{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px}.fn-stamp i{aspect-ratio:1;display:grid;place-items:center;border:2px dashed #a79a80;border-radius:50%;font:700 11px ' + SAN + ';font-style:normal;color:#a79a80}.fn-stamp i.on{border:3px solid #c8241c;color:#c8241c;rotate:-8deg;font-weight:900}.fn-stamp.gold{background:#fff3c4}.fn-luck{background:#241a3d;color:#fff;border-color:#241a3d}.fn-luck h5{color:#ffd814}.fn-luck p{margin:4px 0;font:600 14px/1.55 ' + SAN + '}.fn-luck small{font:500 11.5px ' + SAN + ';color:#b9add6}',
    '.fn-puz details{margin:0 0 8px}.fn-puz summary{list-style:none;cursor:pointer;font:600 13.5px/1.5 ' + SAN + ';color:#111}.fn-puz summary::-webkit-details-marker{display:none}.fn-puz details[open] summary .fn-w{display:none}.fn-w{display:flex;flex-wrap:wrap;gap:3px;margin-top:5px}.fn-w i{width:25px;height:27px;display:grid;place-items:center;border:2px solid #111;background:#fff;font:900 14px ' + SER + ';font-style:normal;color:#111}.fn-w i.b{background:#ffe14a}.fn-puz details[open] .fn-w i{background:#c9f0d6}.fn-riv p{margin:3px 0;font:600 13.5px/1.5 ' + SAN + ';color:#111}.fn-riv p b{font-family:' + SER + ';font-size:15px}.fn-riv small{display:block;margin-top:6px;font:600 12px ' + SAN + ';color:#8f2a22}.fn-ad{background:#fde6e0;border-style:double;border-width:5px;text-align:center;align-content:center}.fn-ad small{display:block;font:700 10.5px ' + SAN + ';color:#8f2a22;letter-spacing:.1em}.fn-ad b{display:block;font:900 19px/1.3 ' + SER + ';margin:4px 0;color:#111}.fn-ad span{display:block;font:600 12.5px ' + SAN + ';color:#444}',
    // narrow windows
    '@container (max-width:1100px){.ol-row{grid-template-columns:repeat(4,minmax(0,1fr))}}',
    '.ol-view{container:olv/inline-size}',
    /* spread-side-v1 (jacob 12-12: 1면·2면이 위아래로 나옴): v6's body.v6 .pp-box-ov{width:min(1040px)} capped the paper popup below the 1180px spread breakpoint, so the pages always stacked;
       the paper popup gets its own width back, and between 900 and 1180px the two pages stay side by side, slightly scaled like a real spread */
    'body.v6 .ol-ppov .pp-box-ov{width:min(1360px,100%)}',
    '.ol-in{--a:var(--uic1_8_1, #8b1a1a);--hf:' + HED + ';--rule:var(--uin9, #1c1a17);font-family:' + SAN + '}.ol-in-whistle{--a:var(--uic1_11_2, #d7261e);--hf:' + TAB + '}.ol-in-locker{--a:var(--uic0_10_2, #b0124f);--hf:' + TAB + '}.ol-in-offside{--a:var(--uic3_17_2, #facc15);--hf:' + SAN + ';--rule:var(--uin12, #2a2e35);color:var(--uin37, #e8eaed)}.ol-in-pitch{--a:var(--uic1_13_2, #e2561c);--hf:' + SAN + '}.ol-in-chron{--a:var(--olc,var(--uic1_11_2, #c8102e));--hf:' + HED + '}.ol-in-terrace{--a:var(--uin9, #1a1a1a);--hf:' + TAB + '}',
    '.ol-ih{display:flex;align-items:baseline;gap:8px;margin:14px 0 6px;border-top:3px solid var(--rule);padding-top:6px}.ol-ih b{font:900 15px ' + SAN + '}.ol-ih small{font:700 11.5px ' + SAN + ';color:var(--uin22, #7a705f)}',
    '.ol-ikick{font:900 12px ' + SAN + ';color:var(--a);letter-spacing:.06em;border-bottom:2px solid var(--a);display:inline-block;padding-bottom:2px}.ol-iby{font:700 12px ' + SAN + ';color:var(--uin18, #5a5144);border-top:1px solid var(--uin30, #b9ab8c);border-bottom:1px solid var(--uin30, #b9ab8c);padding:5px 0;margin-bottom:8px}',
    '.ol-ip{font:500 15px/1.78 ' + SER + ';margin:0 0 12px!important;max-width:42em;word-break:keep-all;overflow-wrap:anywhere}',
    '.ol-igl>div{display:grid;grid-template-columns:44px minmax(0,1fr) auto 44px;gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid var(--uin32, #cdbf9f);font:800 13.5px ' + SAN + '}.ol-igl em{font-style:normal;font-weight:900;color:var(--a)}.ol-igl span{font-size:12px;color:var(--uin18, #5a5144)}.ol-igl i{font-style:normal;text-align:right;font-weight:900}.ol-igl .th b{color:var(--uin18, #5a5144)}',
    '.ol-it{width:100%;border-collapse:collapse;font:700 13px ' + SAN + '}.ol-it th{font:800 11px ' + SAN + ';color:var(--uin22, #7a705f);text-align:left;padding:4px 6px;border-bottom:2px solid var(--rule);background:none}.ol-it td{padding:4px 6px;border:0;border-bottom:1px solid var(--uin32, #cdbf9f);background:none;color:inherit;vertical-align:top}.ol-it tr.us td{background:var(--a);color:#fff}.ol-it td:last-child,.ol-it th:last-child{text-align:right}',
    '.ol-icols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px}.ol-icol{border-left:1px solid var(--uin30, #b9ab8c);padding-left:14px;margin-top:14px}.ol-icolhd{display:flex;justify-content:space-between;align-items:baseline;border-top:3px solid var(--rule);padding-top:6px;margin-bottom:6px}.ol-icolhd span{font:800 22px ' + HED + '}.ol-icolhd b{font:800 12px ' + SAN + ';color:var(--a)}.ol-icol p{font:500 14.5px/1.7 ' + SER + ';margin:0 0 8px!important}',
    '.ol-iform{display:flex;gap:4px}.ol-iform span{flex:1;text-align:center;border:1px solid var(--uin30, #b9ab8c);padding:4px 2px}.ol-iform b{display:block;font:900 15px ' + SAN + '}.ol-iform .rW b{color:var(--uic5_10_1, #2f7a3a)}.ol-iform .rL b{color:var(--uic1_10_1, #a8322a)}.ol-iform small{font:700 10px/1.25 ' + SAN + ';color:var(--uin18, #5a5144)}',
    '.ol-ilist>div{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;gap:8px;padding:5px 0;border-bottom:1px solid var(--uin32, #cdbf9f);font:700 13px ' + SAN + '}.ol-ilist span{color:var(--uin18, #5a5144)}.ol-ilist em{font-style:normal;font-weight:900;color:var(--a)}',
    '.ol-in-offside h5{font:900 14px ' + SAN + ';color:#fff;margin-bottom:8px}.ol-in-offside h5 small{color:var(--uin28, #9aa0a6);font-size:11px;margin-left:6px}',
    '.ol-pjump{font:800 12.5px ' + SAN + ';margin-top:10px!important;border-top:3px solid var(--uin9, #1c1a17);padding-top:6px}.ol-pjump b{color:var(--uic1_13_2, #e2561c)}.ol-pgrp{margin-top:12px}.ol-pgrp h5{font:900 13px ' + SAN + ';border-top:3px solid var(--uin9, #1c1a17);padding-top:6px;margin-bottom:6px}.ol-pgrp>div{display:grid;grid-template-columns:70px minmax(0,1fr) 40px 34px;gap:8px;align-items:center;font:800 12.5px ' + SAN + ';margin:4px 0}.ol-pgrp i{height:12px;background:var(--uic1_13_2, #e2561c);display:block}.ol-pgrp b{text-align:right}.ol-pgrp small{color:var(--uin22, #7a705f);font-size:11px}',
    '.ol-pgol h5{font:900 13px ' + SAN + ';border-top:3px solid var(--uin9, #1c1a17);padding-top:6px;margin:12px 0 6px}',
    '.ol-pgol>div{display:grid;grid-template-columns:80px minmax(0,1fr) 26px;gap:6px;align-items:center;font:800 12.5px ' + SAN + ';margin:3px 0}.ol-pgol i{height:10px;background:var(--uic1_13_2, #e2561c);display:block}.ol-pgol b{text-align:right}',
    '.ol-ads{display:grid;grid-template-columns:1.3fr 1fr;grid-auto-rows:minmax(110px,auto);gap:8px}.ol-ads .ad{border:2px solid var(--uin9, #1c1a17);padding:10px 12px;position:relative;background:var(--uin40, #fffdf5);color:var(--uin9, #1c1a17)}.ol-ads .a0{grid-row:span 2;background:var(--uin9, #1c1a17);color:#fff}.ol-ads .a0 b{color:var(--uic3_18_2, #ffd400)}.ol-ads small{position:absolute;right:8px;top:6px;font:800 9.5px ' + SAN + ';opacity:.6}.ol-ads b{display:block;font:900 22px/1.15 var(--hf)}.ol-ads .a0 b{font-size:30px}.ol-ads p{font:800 14px/1.35 ' + SAN + ';margin:6px 0!important}.ol-ads span{font:600 11.5px ' + SAN + ';opacity:.75}',
    '.ol-in-offside .ol-ads .ad{background:var(--uin10, #1d2025);color:var(--uin37, #e8eaed);border-color:var(--uin12, #2a2e35)}.ol-in-offside .ol-ads .a0{background:var(--uic3_17_2, #facc15);color:var(--uin7, #111)}.ol-in-offside .ol-ads .a0 b{color:var(--uin7, #111)}',
    '@container olp (max-width:600px){.ol-icols{grid-template-columns:minmax(0,1fr)}.ol-icol{border-left:0;padding-left:0}.ol-ads{grid-template-columns:1fr}.ol-ads .a0{grid-row:auto}}',
    /* ol-css-brace-v1: the 880px and 600px container blocks were never closed, so every rule after them only worked on narrow pages */ '@media (max-width:1200px){.ol-row{grid-template-columns:repeat(4,minmax(0,1fr))}}@container olp (max-width:880px){.ol-grid,.ol-pg{grid-template-columns:1fr}.ol-wside{display:grid;grid-template-columns:1fr 1fr;column-gap:14px}.ol-wside>div{min-width:0}.ol-bur{right:auto;left:18px;top:18px}.ol-wpuff b{font-size:15px}.ol-lead{border-right:0;padding-right:0}.ol-body{column-count:2}.ol-wmain,.ol-kmain,.ol-omain,.ol-hmain,.ol-tmain{grid-template-columns:minmax(0,1fr)}.ol-wrow{grid-template-columns:1fr 200px}.ol-wrate{grid-column:1/-1}.ol-kgs,.ol-ocm .g{grid-template-columns:1fr 1fr}.ol-whistle h2{font-size:70px}.ol-locker h2{font-size:48px}.ol-mast{grid-template-columns:130px 1fr 130px}.ol-title h1{font-size:36px}}',
    '@container (max-width:175px){.ol-card .nm{white-space:normal;line-height:1.25}.ol-card .nm i{display:none}.ol-card .ft span{display:none}.ol-card .ft{justify-content:flex-end}}',
    '@media (max-width:760px){.ol-row{grid-template-columns:repeat(2,minmax(0,1fr))}.ol-sheet{padding:16px 14px}}@container olp (max-width:600px){.ol-hbody{column-count:1}.ol-ear{display:none}}',
    /* ps-one-v1: 오늘 신문 = the daily spread (paper mode, popup, 6면) + 가판대 upgrades ①–④ */
    '.ch6-pp.olp{grid-template-columns:minmax(0,1fr)}.ch6-pp.olp>.ch6-rail{position:static;flex-direction:row;flex-wrap:wrap}.ch6-pp.olp>.ch6-rail>*{flex:1 1 240px}.ol-ph{min-width:0}',
    '.ol-phd{gap:6px 10px;padding:6px 10px}.ol-phd .ol-dates{margin-left:auto}.ol-phd .ol-dates small{font:700 11px ' + SAN + ';opacity:.65;align-self:center;margin-right:2px}.ol-go{white-space:nowrap}',
    '.ol-ppov .pp-box-ov{width:min(1360px,100%);max-height:calc(100vh - 24px);padding:10px 12px 14px;background:var(--panel,#121a26);border:1px solid var(--line,#333a45);border-radius:14px}.ol-ppov .tw-x{top:8px;right:8px;background:rgba(0,0,0,.55);color:#fff}.ol-ppov .ol-phd{padding-right:52px}',
    '.ol-kpi{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;margin-bottom:6px}.ol-kpi>div{background:rgba(var(--uin11r, 42, 38, 31), .07);border-radius:6px;padding:6px 8px;min-width:0}.ol-kpi b{display:block;font:900 20px/1.1 var(--hf,' + SER + ');color:var(--uin9, #1c1a17)}.ol-kpi span{display:block;font:700 11px ' + SAN + ';color:var(--uin18, #5a5144);margin-top:2px}',
    '.ol-frm{display:flex;align-items:center;gap:3px;margin:2px 0 6px}.ol-frm i{font:900 11px/22px ' + SAN + ';font-style:normal;width:22px;text-align:center;border-radius:4px;color:#fff;background:var(--uin24, #8a8170)}.ol-frm i.rW{background:var(--uic5_10_1, #1f7a3a)}.ol-frm i.rL{background:var(--uic1_10_2, #b3261e)}.ol-frm small{font:700 11px ' + SAN + ';color:var(--uin18, #5a5144);margin-left:6px}',
    '.ch6-pp.olp .ch6-go{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.ch6-pp.olp .ch6-go>*{margin:0!important}@media (max-width:1100px){.ch6-pp.olp .ch6-go{grid-template-columns:repeat(2,minmax(0,1fr))}}',
    '.ol-golink{border:0;background:none;padding:0;font:inherit;color:var(--a,var(--uic1_8_1, #8b1a1a));text-decoration:underline;cursor:pointer}',
    '.ol-sorry{margin-top:10px;padding:6px 10px;border:1px dashed var(--uin20, #6b6151);font:600 12px/1.5 ' + SAN + ';color:var(--uin13, #3c342a)}.ol-sorry b{background:var(--uin9, #1c1a17);color:#fff;padding:0 6px;margin-right:6px}',
    '@container olp (max-width:600px){.ol-kpi{grid-template-columns:1fr 1fr}}',
    '.ol-sheet .ol-ppcol .pp-cols{display:block;column-count:1}.ol-sheet .ol-ppcol .pp-body{column-count:2;column-gap:22px;column-rule:1px solid #cdbf9f}.ol-sheet .ol-ppcol .pp-body blockquote{break-inside:avoid}@container olp (max-width:600px){.ol-sheet .ol-ppcol .pp-body{column-count:1}}'+
    '.ol-sheet .ol-pp .card.aicolumn{background:var(--uin38, #f6f0e1)!important;color:var(--uin10, #24211c)!important;border:1px solid var(--uin32, #cdbf9f)!important;box-shadow:none!important;margin:0}.ol-sheet .ol-pp .card.aicolumn h3{color:var(--uin9, #1c1a17)!important;background:none!important;border:0!important;box-shadow:none!important;padding-left:0!important;padding-right:0!important;font-family:' + SER + '}.ol-sheet .ol-pp .card.aicolumn h3 small{color:var(--uin20, #6b6151);margin-left:8px;font:600 12px ' + SAN + '}.ol-sheet .ol-pp .card.aicolumn p,.ol-sheet .ol-pp .card.aicolumn blockquote{color:var(--uin11, #2b241c)}.ol-sheet .ol-pp .ai-piece{margin-bottom:12px}.ol-sheet .ol-pp .ai-piece>span{color:var(--a,var(--uic1_8_1, #8b1a1a))!important;font:800 11.5px ' + SAN + ';opacity:1}.ol-sheet .ol-pp .ai-piece>em{color:var(--uic3_9_1, #6b4e00)!important;font:800 12px ' + SAN + ';font-style:normal}.ol-sheet .ol-pp .ai-piece>b{color:var(--uin9, #1c1a17)}.ol-sheet .ol-pp .ai-piece>p{color:var(--uin11, #2b241c)}.ol-pp .ai-piece>p{font-size:15px;line-height:1.78;max-width:40em;margin:0 0 .85em;word-break:keep-all;overflow-wrap:anywhere}.ol-pp .ai-piece>p:last-of-type{margin-bottom:0}.ol-pp .ai-piece>b{max-width:40em}.ol-sheet .ol-pp.paper{background:none;border:0;box-shadow:none;padding:0;margin:0 0 10px;zoom:1;color:#24211c}.ol-sheet .ol-pp.paper p{font-size:14px}.ol-sheet .ol-pp.paper h2{font-family:' + SER + '}.ol-sheet .ol-pp .pp-mast{display:none}',
    '.ol-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px}.ol-two>.ol-pp+.ol-pp{border-left:1px solid var(--uin30, #b9ab8c);padding-left:14px}@container olp (max-width:600px){.ol-two{grid-template-columns:1fr}.ol-two>.ol-pp+.ol-pp{border-left:0;padding-left:0}}',
    '.ol-chant{margin:10px 0;padding:10px 14px;background:var(--uin9, #1c1a17);color:var(--uin38, #f3eee2);border-radius:6px}.ol-chant small{display:block;font:900 11px ' + SAN + ';color:var(--uic3_16_1, #f0b429);margin-bottom:4px}.ol-chant small i{font-style:normal;opacity:.7;margin-left:6px}.ol-chant p{margin:0!important;font:600 14px/1.6 ' + SER + ';color:var(--uin38, #f3eee2)!important}',
    '.ol-scene{margin:14px 0 4px;padding:12px 14px;border-radius:12px;background:var(--panel,var(--uin10, #1b1f27));color:var(--ink,var(--uin37, #e8eaed));border:1px solid var(--line,var(--uin14, #333a45))}.ol-scene h4{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:0 0 8px}.ol-scene h4 b{font:900 15px ' + SAN + '}.ol-scene h4 small{font:600 12px ' + SAN + ';opacity:.7}',
    ':where(.ol-scene>div>p),:where(.ol-oth>div>button){background:var(--uin37, #ebe2cd);color:var(--uin9, #1c1a17)}.ol-scene>div{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.ol-scene p:first-child{grid-column:1/-1}@media(max-width:900px){.ol-scene>div{grid-template-columns:1fr}}.ol-scene p{margin:0;padding:7px 10px;border-radius:7px;min-width:0}.ol-scene p i{display:block;font:900 12px ' + SAN + ';font-style:normal;letter-spacing:.06em;opacity:.8}.ol-scene p span{display:block;font:700 13px/1.4 ' + SAN + '}',
    '.ol-pb .pb-l{display:grid;gap:4px;max-width:900px}:where(.ol-pb .pb-l>div){background:var(--uin37, #ebe2cd);color:var(--uin9, #1c1a17)}.ol-pb .pb-l>div{display:grid;grid-template-columns:24px minmax(0,1.3fr) minmax(80px,1fr) auto auto;align-items:center;gap:10px;padding:5px 10px;border-radius:7px}.ol-pb .pb-l em{font:900 14px ' + SAN + ';font-style:normal}.ol-pb .pb-l b{font:800 13px ' + SAN + ';min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ol-pb .pb-l b small{font-weight:600;opacity:.75}',
    '.ol-pb .bar{height:8px;border-radius:4px;background:rgba(0,0,0,.18);overflow:hidden}.ol-pb .bar i{display:block;height:100%;background:currentColor;opacity:.8}.ol-pb strong{font:900 13px ' + SAN + ';white-space:nowrap}.ol-pb .pb-l small{font:700 11px ' + SAN + ';opacity:.75;white-space:nowrap}.ol-pb .pb-l{max-width:900px}.ol-pb .pb-l>div.last{outline:2px dashed currentColor;outline-offset:-2px}.ol-pb .pb-f,.ol-book .empty{font:600 12px ' + SAN + ';opacity:.75;margin:6px 0 0}',
    '.ol-bt{display:flex;gap:4px}.ol-bt button.on{background:var(--uin37, #ebe2cd);color:var(--uin9, #1c1a17);border-color:var(--uin37, #ebe2cd)}',
    // col-one-v1: the 1면 report with subheads, its jump to 2면, the 5면 column; fable-608 fixes
    '.ol-pq2{break-inside:avoid;margin:10px 0 6px;padding:10px 12px;border-left:4px solid var(--a,var(--uic1_8_1, #8b1a1a));background:var(--uin37, #efe5cf);font:700 15.5px/1.5 ' + SER + ';color:var(--uin9, #1c1a17)}.ol-pq2 cite{display:block;margin-top:4px;font:700 11.5px ' + SAN + ';font-style:normal;color:var(--uin20, #6b6151)}',
    '.ol-col6{min-width:0}.ol-col6 .ol-ck{display:inline-block;font:900 11px ' + SAN + ';letter-spacing:.1em;color:var(--uin37, #efe7d6);background:var(--uin9, #1c1a17);padding:3px 8px}',
    '.ol-col6 h2{margin:8px 0 4px;font:900 27px/1.25 ' + SER + ';color:var(--uin9, #1c1a17);word-break:keep-all}',
    '.ol-col6 .ol-cdek{margin:0 0 10px;font:600 15.5px/1.5 ' + SER + ';font-style:italic;color:var(--uin15, #4a4033)}',
    '.ol-c5x{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin:14px 0 4px}.ol-c5x>div{border:1px solid var(--uin9, #1c1a17);border-top-width:3px;padding:9px 11px;background:rgba(255,255,255,.35);min-width:0}.ol-c5x small{display:block;font:700 11px ' + SAN + ';letter-spacing:.04em;color:var(--uin12, #8f2a22);margin-bottom:3px}.ol-c5x b{display:block;font:700 15px/1.4 ' + SER + ';color:var(--uin9, #1c1a17)}.ol-c5x span{display:block;font:500 12px/1.5 ' + SAN + ';color:var(--uin15, #4a4036);margin-top:3px}.ol-c5t{display:block;height:7px;background:rgba(0,0,0,.12);margin:6px 0 2px}.ol-c5t em{display:block;height:100%;background:linear-gradient(90deg,#3b6ea5,#d9a441,#b3372b)}',
    '.ol-col6 .ol-cby{display:flex;align-items:center;gap:8px;margin:0 0 12px;padding-bottom:8px;border-bottom:2px solid var(--uin9, #1c1a17);font:600 12.5px ' + SAN + ';color:var(--uin15, #4a4033)}.ol-col6 .ol-cby b{color:var(--uin9, #1c1a17);margin-right:4px}',
    '.ol-cbody{columns:2 230px;column-gap:24px;column-rule:1px solid var(--uin34, #d9ccae)}',
    '.ol-cbody p{margin:0 0 10px;font:500 15px/1.75 ' + SER + ';color:var(--uin10, #24211c);word-break:keep-all}',
    '.ol-col6 .ol-cst{margin:-4px 0 10px;font:800 12.5px ' + SAN + ';color:var(--uin9, #1c1a17);letter-spacing:.02em}',
    '.ofplus.ofin{margin:0 0 6px;max-width:none;color:inherit}.ofplus.ofin .p3d{max-width:none;padding:0 4px;background:transparent}.ofplus.ofin .of-warn{margin:6px 0 0}',
    '.ol-lg6{margin-top:16px;padding-top:4px;border-top:3px double var(--uin9, #1c1a17)}.ol-lg6 .ol-it{font-size:13px}',
    '.ol-cbody p.ol-dc::first-letter{float:left;font:900 46px/.9 ' + SER + ';margin:4px 6px 0 0;color:var(--a,var(--uic1_8_1, #8b1a1a))}',
    '.ol-cpull{break-inside:avoid;margin:6px 0 14px;padding:10px 0;border-top:3px solid var(--uin9, #1c1a17);border-bottom:1px solid var(--uin9, #1c1a17);font:800 19px/1.4 ' + SER + ';color:var(--uin9, #1c1a17);text-align:center}',
    '.ol-col6 .ol-cnote{margin:6px 0 0;font:500 11.5px/1.5 ' + SAN + ';color:var(--uin22, #7a6d57)}',
    '.ol-nbox{display:grid;gap:0;margin:0 0 14px}.ol-nbox p{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:0;padding:6px 0;border-bottom:1px solid var(--uin34, #d9ccae);font:600 13.5px ' + SAN + ';color:var(--uin15, #4a4033)}.ol-nbox b{color:var(--uin9, #1c1a17);font-weight:800}.ol-nbox small{color:var(--uin22, #7a6d57);font-weight:600}',
    '.ol-nfm{display:inline-flex;gap:3px}.ol-nfm i{display:inline-grid;place-items:center;width:20px;height:20px;font:800 11px ' + SAN + ';font-style:normal;color:#fff;background:var(--uin24, #8a8172)}.ol-nfm i.rW{background:var(--uic5_10_1, #2f7a43)}.ol-nfm i.rL{background:var(--uic1_10_1, #a8322a)}',
    '.ol-sheet .ol-pp .card.aicolumn h3{background:none!important;background-image:none!important;color:var(--uin9, #1c1a17)!important;border:0!important;box-shadow:none!important;padding:0 0 6px!important;margin:0 0 8px!important;font:900 19px/1.35 ' + SER + '!important;text-shadow:none!important}.ol-sheet .ol-pp .card.aicolumn h3::before,.ol-sheet .ol-pp .card.aicolumn h3::after{display:none!important}.ol-sheet .ol-pp .card.aicolumn h3 small{display:block;margin:2px 0 0!important;color:var(--uin20, #6b6151)!important}',
    '.ol-two.ol-two6{grid-template-columns:minmax(0,3fr) minmax(0,2fr)}@container olp (max-width:760px){.ol-two.ol-two6{grid-template-columns:1fr}}',
    '.ol-toon2 .ol-tkick{font:800 11px ' + SAN + ';letter-spacing:.14em;color:var(--a,var(--uic1_8_1, #8b1a1a));text-transform:uppercase}.ol-toon2 .ol-tkick i{font-style:normal;padding:0 5px;border:1px solid currentColor;border-radius:3px;font-size:10px;letter-spacing:0}',
    '.ol-toon2 h3{margin:2px 0 8px;font:900 22px/1.25 ' + SER + ';color:var(--uin9, #1c1a17)}',
    '.ol-tfig{position:relative;margin:0;aspect-ratio:560/313;background:var(--uin37, #efe6d2) repeating-linear-gradient(135deg,transparent 0 9px,rgba(var(--uin13r, 60, 48, 30), .05) 9px 10px);border:2px solid var(--uin9, #1c1a17);box-shadow:3px 3px 0 rgba(var(--uin9r, 28, 26, 23), .18);overflow:hidden}',
    '.ol-tfig img{display:block;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .25s}.ol-tfig.on img{opacity:1}.ol-tfig.no{display:none}',
    '.ol-ttag{position:absolute;left:10px;top:10px;max-width:60%;padding:4px 9px 3px;background:var(--uin39, #fbf6ea);border:1.5px solid var(--uin9, #1c1a17);box-shadow:2px 2px 0 var(--uic1_8_1, #8b1a1a);font:800 13px/1.2 ' + SER + ';color:var(--uin9, #1c1a17);transform:rotate(-2deg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ol-tcap{margin:10px 2px 4px;font:600 15px/1.55 ' + SER + ';color:var(--uin11, #2a241b);text-align:center}.ol-tcap span{display:block;color:var(--uin17, #5a4e3c)}.ol-tcap b{display:block;margin-top:2px;font-weight:900;color:var(--uin9, #1c1a17)}.ol-tcap.ol-tai{font-weight:700}',
    '.ol-tby{display:block;text-align:right;font:500 11px ' + SAN + ';color:var(--uin22, #7a6d57)}',
    // One readable page for the six-page Daily. All rules stay inside .ol-read.
    "@media (min-width:1500px){}",
    ".jg .ofplus.ofin,.jg .ofplus.ofin :is(.p3d,.p3lg){background:none;padding:0;color:var(--inkprint);margin:0;font-size:17px}",
    ".jg .ofplus.ofin .p3d-body{display:block;padding:16px 0 8px}",
    ".jg .ofplus.ofin .p3d-body aside{border:none;padding:0}",
    ".jg .ofplus.ofin .p3d-body figure{margin:20px auto 8px;width:min(100%,490px)}",
    ".jg .ofplus.ofin .p3d-body figcaption{font:500 13px/1.5 var(--readfont);color:var(--subprint)}",
    ".jg .ofplus.ofin .p3d-mast{padding-top:2px;font-size:13px}",
    ".jg .ofplus.ofin .p3d-label{font-size:14px;color:var(--redprint)}",
    ".jg .ofplus.ofin .p3lg header{margin:24px 0 12px;border:0;border-top:2px solid var(--inkprint);padding:10px 0 0}",
    ".jg .ofplus.ofin .p3lg header b,.jg .ofplus.ofin .p3lg h3{font:900 19px/1.4 var(--readfont);color:var(--inkprint)}",
    ".jg .ofplus.ofin .p3lg-grid{padding:0}",
    ".jg .ofplus.ofin :is(.of-links,.p3-brief,.p3-ai,.of-alert){background:none;padding:12px 0;font-size:14px;color:var(--subprint);border:0}",
    ".jg .ofplus.ofin .of-links b{color:var(--inkprint)}",
    ".jg .ofplus.ofin .s2-btn{font-size:14px;background:none;border:1px solid #a19783;color:var(--redprint);padding:5px 8px}",
    ".jg .ofplus.ofin .s2-btn:hover{background:#fff9e9}",
    "@media (min-width:1500px){}",
    // news-cols-v1 (jacob 12-22 '기사들을 세로로 길게 빼지말고 1면 2면 신문처럼' + '오늘의 숫자 옆에 작게'): 1·2면 use the width in newspaper columns,
    // 오늘의 숫자 · 포메이션 sit in a small rail on the right. Same words, only placement changes.
    "@container olv (min-width:980px){"
    + ".ol-view.ol-read .ol-with-numbers .ol-numbers{font-size:14px;line-height:1.4}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-nfacts :is(h3,h4){font-size:15.5px;padding-bottom:4px}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-nfacts h4{margin-top:10px}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-nrow{padding:3px 0;gap:2px 6px}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-nform{gap:3px}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-nform i{width:20px;font-size:12.5px;line-height:20px}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-nbody.with-pitch{display:block}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-xi{margin-top:12px}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-xi .mxg-h b{font-size:14px}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-field{min-height:250px;padding:18px 2px 8px;grid-auto-rows:minmax(36px,auto);row-gap:3px}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-field .mx-p .mx-r{font-size:12px;line-height:15px;padding:0 5px}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-field .mx-p .mx-t{padding:1px 2px}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-field .mx-p .mx-t{max-width:none;justify-self:center}.ol-view.ol-read .ol-with-numbers .ol-numbers .ol-field .mx-p .mx-t b{font-size:12px;line-height:1.2;white-space:nowrap;overflow-wrap:normal;letter-spacing:-.02em}}",
    ".ol-buys2{columns:2;column-gap:30px}.ol-buys2>*{break-inside:avoid}",
    "@container olv (min-width:1500px){.ol-pb .pb-l{max-width:none;grid-template-columns:1fr 1fr;column-gap:16px}}",
    "body.v6 .ol-ppov .pp-box-ov.ol-wide2,.ol-ppov .pp-box-ov.ol-wide2{width:min(1960px,100%)}",
  ].join('\n');

  var api = { pick: pick, seen: seen, html: html, paint: paint, keys: KEYS, S: S, version: 'toon-two-v1' };
  if (typeof window !== 'undefined') { window.YG.mods = window.YG.mods || {}; api.paperCSS = CSS; window.YG.mods.oltoon = api; }
  if (typeof module !== 'undefined') module.exports = api;
})();
