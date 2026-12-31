/* mod-fcmen.js — chat-men-v1 (jacob 12-28 02:30 KST '과거에있던 선수들이야기하는것도 넣으면좋겠다 · 여러가지버전으로 · 우승했을때 xx도있었으면 좋았을텐데 · 우리팀에 누가있어서 다행이다 · 모든버전')
   The fans talk about our players, the ones who left and the ones we have.
     left     missing him, his numbers with us, the cups he won here, how he does now, was it right to let him go, meeting him as an opponent,
              the man of today next to him, a cup he should have been here for, a goal that looks like his
     present  glad we have him, never leave, a signing that worked, the young one, the old hand, the keeper, after a goal, in a bad match, with a cup
   Every name and number comes from Yagobi's own record (YG.lgAll: seasons, goals, cups, where he is now); no record = no talk. Nobody is run down.
   A talk = steps 'speaker text' split by |, a later speaker answers speaker 0 (or @n). Runs in the window that leads the chat.
   Per career: 'yagobi.fcmen.<save>' = { t: [talks said lately], m: [men talked about lately] }. */
(function () {
  var Y = window.YG; if (!Y || Y.fcMen) return;
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function last(n) { var p = String(n || '').trim().replace(/\s+(?:Jr|Sr|II|III)\.?$/i, '').split(/\s+/); return p[p.length - 1] || ''; }
  function clean(n) { return String(n || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  function data() { return (Y.state && Y.state.data) || {}; }
  function yr(s) { var m = String(s || '').match(/\d{4}/); return m ? +m[0] : null; }
  function grp(ps) { ps = String(ps || '').toUpperCase(); return /GK|골키퍼/.test(ps) ? 'G' : /^(ST|CF|LW|RW|SS|LF|RF|FW|AMR|AML)|공격수|스트라이커|윙어/.test(ps) ? 'F' : /^(CB|LB|RB|LWB|RWB|SW|D |DC|DL|DR|WB)|수비수|풀백|센터백/.test(ps) ? 'D' : ps ? 'M' : ''; }

  // {x} the man · {y} a second one · {g} our scorer · {G} {A} {N} his goals, assists, games with us · {S} his last season here · {ago} how long ago · {T} a cup he won with us · {K} seasons here
  // {to} where he went · {c} his club now · {ng} {na} his goals and games there · {fee} what we got · {left} goals to his total · {o} the other club · {ag} age · {sg} season goals · {sa} season assists · {r} today's rating
  // {x|이|가} = the name with the particle that fits
  var T = {
    // ── the ones who left ──
    miss: ['0갑자기 {x} 보고 싶다|1나도 가끔 생각남|2유니폼 아직 있다', '0{x} 뛰던 때 본 사람?|1{ago} 얘기네|2그때도 재밌었지', '0오늘 같은 날 {x} 생각난다|1{x} 좋았지', '0{x} 응원가 아직 기억함|1나도 자동으로 나옴 ㅋㅋ', '0아직도 {x} 유니폼 입고 본다|1그건 못 버리지|0평생 간다 이거', '0{x} 지금 뭐 하고 있을까|1우리 경기 보고 있으면 좋겠다', '0{x} 처음 왔을 때 기억나냐|1엊그제 같은데 벌써 {ago}|2시간 빠르다', '0{x} 떠난 날 채팅방 조용했지|1나 그날 하루 종일 멍했음', '0방 정리하다 {x} 사진 나옴|1버리지 마라|0액자에 넣었다', '0{x} 이름만 들어도 반갑다|1우리 식구였으니까', '0{x} 다시 보고 싶은 사람 손|1손|2나도 손', '0{x} 그 뛰던 모습 그립다|1다시 보기로 가끔 본다', '0옛날 선수 중에 누가 제일 그립냐|1난 {x}|2{x} 인정', '0{x} 이 방에 숨어 있는 거 아니지|1있으면 손들어 주세요 ㅋㅋ', '0꿈에 {x} 나왔다|1뭐라고 하던데|0오늘 이긴다고 함'],
    num: ['0{x} 우리 팀에서 몇 골 넣었지|1{G}골|2많이도 넣었다', '0{x} {N}경기나 뛰었네 우리 팀에서|1그만큼 정들었지', '0{x} {G}골 다 본 사람 있음?|1반은 봤다|2난 다 봄 자랑이다', '0기록 보다가 {x} {G}골에서 멈춤|1대단했지 진짜', '0{x} 우리랑 {K2}시즌 있었네|1한 시절이었다', '0퀴즈. {x} 우리 팀 경기 수는?|1{N}경기|0정답 찐팬 인정', '0{x} 도움도 {A2}개나 했더라|1골만 기억했는데 미안하다'],
    two: ['0{x} {y} 같이 있던 시절 기억나냐|1그때 유니폼도 예뻤지|2둘 다 보고 싶다', '0추억의 선수 한 명씩 대 보자|1{x}|2{y}', '0{x} 파야 {y} 파야|1난 {x}|2{y}지 무슨 소리', '0떠난 선수로 팀 짜면 누구 넣냐|1{x} 먼저|2{y}도 넣어 줘'],
    cupWas: ['0{T} 들 때 {x} 있었지|1그날 사진 아직 있다', '0{x} 하면 {T} 아니냐|1그 장면 평생 본다', '0{T} 멤버 누구 기억남?|1{x}|2{x} 빼면 섭섭하지', '0{x|이|가} 컵 들고 웃던 거 생각난다|1{T} 때지|2나도 울었다 그날'],
    nowHot: ['0{x} 요즘 {c}에서 잘하더라|1{na}경기 {ng}골이래|2잘 지내니 다행이다', '0{c} 경기 켰더니 {x} 있더라|1여전히 잘하지?|0응 괜히 뿌듯함', '0{x} 잘 나간다며 거기서|1우리가 키웠다 ㅋㅋ', '0{x} {c}에서 또 넣었더라|1벌써 {ng}골이네|2배 아프면서 좋다', '0{x} 잘하는 거 보면 기분 묘함|1그래도 응원한다 난'],
    nowOk: ['0{x} 지금 어디 있지?|1{c}|0아 맞다 잘 지내겠지', '0{x} {c} 유니폼 아직 어색함|1난 평생 어색할 듯', '0가끔 {c} 결과도 본다|1{x} 때문이지?|0들켰네 ㅋㅋ', '0{x|은|는} 거기서도 웃고 있으려나|1{c} 팬들이 잘해 주길', '0{c} 경기 볼 때 {x}만 본다|1나도 그럼 ㅋㅋ'],
    nowQuiet: ['0{x} 요즘 소식 아는 사람|1못 들었는데|2어디서든 잘 지내면 됐다', '0{x} 소식 궁금하다|1나도 가끔 찾아봄', '0{x} 우리 구장 한번 놀러 오면 좋겠다|1오면 기립 박수다'],
    sold: ['0{x} 보낸 거 지금 생각하면 어때|1아깝긴 하지|2그때는 맞았다고 본다', '0{x} {fee}에 갔지 그때|1나쁘지 않은 돈이었다|2돈으로 못 사는 게 있다', '0{x} 안 갔으면 어땠을까|1지금도 주전이었을 듯|2모르는 거다 그건', '0{x} {to} 간다고 했을 때 표정|1나 밥 먹다 숟가락 놓음', '0{x} 보내고 후회한 사람 솔직히 손|1손…|2난 웃으면서 보냈다', '0{fee}랑 {x} 중에 고르라면?|1{x}|2난 {fee} 미안하다', '0{x} 이적 얘기 나오면 꼭 싸운다|1난 보낸 거 찬성이었음|2난 반대였음|0또 시작이네 ㅋㅋ'],
    free: ['0{x} 그냥 보낸 거 아직도 마음에 걸림|1웃으면서 헤어졌으면 됐다', '0{x} 공짜로 간 거 맞지?|1응|2돈보다 정이 아깝다', '0{x} 계약 끝나고 갔을 때 서운했다|1{x}도 서운했을 거다'],
    hotSold: ['0{x} 거기서 저렇게 잘할 줄이야|1난 알고 있었음|2아까는 몰랐다며 ㅋㅋ', '0{x} 보낸 거 살짝 배 아프다|1{na}경기 {ng}골이래|0더 아프다'],
    meet: ['0{x} 저쪽에 있네 기분 묘하다|1우리한테 {N}경기 뛰어 준 선수다', '0{x} 반갑긴 한데 오늘은 적이다|1끝나고 안아 주자', '0{x} 우리 응원가 들으면 멈칫할 듯|1더 크게 부르자 ㅋㅋ', '0{x} 공 잡을 때마다 심장 이상함|1박수 칠 뻔했다 방금', '0{x|이|가} 우리 골문 보는 거 어색하다|1우리 편일 땐 든든했는데', '0{x} 나오면 박수 칠 거야?|1한 번은 친다|2끝나고 친다 난'],
    meetNo: ['0{x} 지금 {o}에 있지 않나?|1맞다 우리 팀이었지|2이따 인사나 하면 좋겠다', '0{o} 하면 {x} 생각난다|1그 팀 결과는 꼭 확인함'],
    vs: ['0{x} 지난번에 우리 상대로 넣었지|1그날은 진짜 얄미웠다|2오늘은 참아 주라', '0{x} 우리 만나면 잘하더라|1친정이라 그런가 ㅋㅋ'],
    chase: ['0{g} {left}골만 더 넣으면 {x} 넘는다|1{x} {G}골이었나|2역사 쓰는 중이네', '0{x} {G}골 기록 {g|이|가} 다 따라왔다|1{left}골 남았다'],
    like: ['0방금 골 {x} 보는 줄|1나도 그 생각 함', '0{g} 골 넣는 거 보니 {x} 생각난다|1우리 공격수는 다 잘 넣어', '0{x} 다음은 {g}다|1이름값 하네 진짜', '0{x} 골 세리머니도 좋았는데|1{g} 것도 좋다', '0{x} 자리 비었다고 걱정했는데|1{g} 있어서 됐다'],
    heir: ['0{x} 떠나고 걱정 많았는데|1{y} 있어서 다행이다|2{y} 고맙다', '0{x} 전성기랑 {y} 지금이랑 누구?|1난 {x}|2지금은 {y}지', '0{y} 보면 {x} 처음 왔을 때 같다|1눈빛이 비슷해', '0{x} 자리 이제 {y} 거다|1잘 채웠다 진짜', '0{x} {y} 같이 뛰는 거 보고 싶다|1상상만 해도 좋다', '0{x} 그리워하던 나 어디 갔냐|1{y} 보느라 바쁘지 ㅋㅋ'],
    needF: ['0{x} 있었으면 하나 넣었을까|1그 생각 나도 했다|2오늘 있는 애들 믿자', '0이럴 때 {x} 한 방이 그립다|1{G}골 넣던 {x}…', '0{x} 이런 날 꼭 넣어 줬는데|1오늘은 누가 해 줄까'],
    needB: ['0{x} 뒤에 있을 때 든든했는데|1지금 애들도 크는 중이다', '0이런 날은 {x} 생각난다|1{x} 몸 날리던 거 기억나'],
    // a cup without him
    title: ['0{x}도 있었으면 좋았을 텐데|1나도 그 생각 했다|2어디선가 보고 있을 거다', '0이 컵 {x}도 같이 들었어야 했는데|1{x} 몫까지 들자', '0{x} 지금 이거 보고 있을까|1보고 웃고 있을 듯|2울고 있을지도 ㅋㅋ', '0{x} 이 컵 보고 싶다고 했겠지|1{N}경기 뛴 사람인데 자격 있다', '0우승하니까 {x} 생각난다|1여기까지 온 데 {x} 몫도 있다', '0{x} 메달 하나 보내 주자|1찬성|2나도 찬성 ㅋㅋ', '0{x|이|가} 있던 시절엔 꿈이었는데|1그 꿈 오늘 이뤘다', '0{x} {y} 다 같이 있었으면|1오늘은 옛날 선수들 이름도 부르자', '0{x} 이름 한 번 부르고 가자|1{x}!!|2{x}!!!', '0{x}한테 전화하고 싶다 우승했다고|1번호는 있고?|0없지 ㅋㅋ', '0떠난 선수 중에 오늘 누가 제일 생각나?|1난 {x}|2{x} 한 표 더', '0{x} 유니폼 입고 우승 봤다|1{x}도 같이 우승한 거다', '0여기까지 {x} {G}골도 있었다|1벽돌 하나씩 쌓은 거지', '0축하 파티에 {x}도 불러 줘라|1{c}에서 오려면 멀겠는데|0그래도 불러 ㅋㅋ'],
    title2: ['0{T} 때 {x} 있었는데 오늘은 없네|1컵 볼 때마다 생각난다', '0{x} 가고 나서 또 우승했다|1{x}도 기뻐할 거다'],
    // ── the ones we have ──
    glad: ['0우리 팀에 {x|이|가} 있어서 다행이다|1진짜 다행이다|2다른 팀이면 무서웠다', '0{x} 우리 편인 게 제일 좋다|1상대였으면 채널 돌렸다', '0{x} 없는 우리 팀 상상해 봄|1하지 마라 무섭다', '0{x} 볼 때마다 고맙다|1나만 그런 거 아니었네', '0{x|은|는} 우리 거다 아무도 못 줘|1번호표 뽑고 줄 서라 그래', '0{x} 같은 선수 어디 가서 못 구한다|1있을 때 잘해 주자', '0{x} 우리 팀 온 날이 생일이다|1해마다 케이크 산다 ㅋㅋ', '0오늘도 {x} 있어서 마음 편하다|1이름만 봐도 든든함', '0{x} 어디 가지 마라 진짜|1재계약서 내가 들고 간다', '0{x} 하나로 한 주가 즐겁다|1경기 날만 기다린다', '0친구가 {x} 부럽다더라|1부러워하라 그래 ㅋㅋ', '0{x} 유니폼 두 벌 샀다|1하나는 빨래용이지?|0보관용이다', '0아침에 눈 떴는데 {x} 우리 선수더라|1매일 좋은 아침이네 ㅋㅋ', '0{x} 우리 팀인 거 당연하게 생각하지 말자|1맞다 복이다', '0{x} 보려고 채널 틀었다|1나도 반은 {x} 때문', '0꼬마 팬이 {x} 이름 달고 왔더라|1그 마음 안다', '0{x} 데리고 있는 우리가 승자|1오늘 말 잘하네'],
    gGoal: ['0{x} 있어서 다행이다 진짜|1{x} 없었으면 어쩔 뻔', '0우리한테 {x|이|가} 있다니까|1봤지 다들', '0{x} 우리 선수 맞지? 확인 좀|1우리 선수다 마음 놔라', '0시즌 {sg}골 넣는 {x|이|가} 우리 편|1복 받았다 우리', '0{x|은|는} 우리가 필요할 때 넣는다|1그래서 {x|을|를} 좋아함'],
    gGK: ['0{x} 있어서 뒤가 편하다|1골대에 자물쇠 달았네', '0우리 골문에 {x} 있는 거 다행|1오늘도 {x} 덕에 잔다', '0{x} 손에 자석 있는 거 아님?|1우리 자석이다 ㅋㅋ'],
    gOld: ['0{x} 벌써 우리 팀 {K}시즌째다|1같이 늙어 간다|2고맙다 {x}', '0{x} {N}경기 동안 우리 편이었다|1이런 선수가 전설 되는 거다', '0{x} 끝까지 우리 팀에 있으면 좋겠다|1마지막 경기도 여기서 하자', '0{K}시즌 내내 {x} 있어서 다행|1안 질리는 이름이다'],
    gYoung: ['0{x} 이제 {ag}살이다|1말이 되냐 ㅋㅋ|2우리 앞날 밝다', '0{x} 우리 팀에서 크는 거 다행|110년 볼 생각에 신난다', '0{ag}살 {x} 보는 맛에 산다|1조카 보는 기분'],
    gNew: ['0{x} 데려온 거 올해 제일 잘한 일|1처음 왔을 땐 반신반의했다|2나도 사과한다', '0{x} 온 지 얼마 안 됐는데 우리 사람|1원래 있던 선수 같다', '0{x} 안 데려왔으면 어쩔 뻔|1생각도 하기 싫다', '0{fee} 주고 {x} 데려온 거 싸다|1지금 보니 거저다'],
    gDown: ['0그래도 우리한테 {x} 있다|1{x} 믿고 본다', '0{x} 뛰는 거 보면 포기를 못 하겠다|1{x|이|가} 안 놓는데 우리가 왜 놔', '0{x} 고개 안 숙이는 거 봐라|1저래서 좋아한다', '0힘들 때 {x} 있는 게 어디냐|1맞다 같이 버티자', '0질 때도 {x} 있어서 다행이다|1한 명이라도 웃게 해 주네'],
    gDay: ['0{x} 오늘 평점 {r} 봤냐|1우리 선수라 다행이다', '0오늘 {x} 없었으면 큰일 났다|1혼자 두 명 몫 한다', '0오늘은 {x} 보는 날이네|1눈을 못 떼겠다'],
    gWin: ['0오늘도 {x} 있어서 다행이었다|1고생했다 {x}', '0{x} 우리 팀에 오래오래 있어라|1서명 운동 하자 ㅋㅋ', '0{x} 덕에 오늘 밥이 맛있겠다|1두 그릇 먹어라', '0{x} 우리 선수라 고맙다 오늘도|1나도 한마디. 고맙다 {x}', '0{x} 이름 부르면서 자야겠다|1좋은 꿈 꾸겠네'],
    gTitle: ['0{x} 있어서 우승했다|1한 명만 뽑으라면 나도 {x}', '0{x|이|가} 우리 팀이라 정말 다행이다|1오늘은 울어도 된다', '0이 컵 {x}한테 먼저 줘라|1들 자격 있다', '0{x} {sg}골 없었으면 여기 없다|1맞다 다 기억한다', '0{x} 우리 팀에 와 줘서 고맙다|1이 말 하려고 끝까지 남았다', '0{x} 없는 우승은 상상이 안 된다|1다 같이 했지만 {x|은|는} 특별해', '0올해 우리 팀에 {x} 있었다는 거|1손주한테 말해 줄 거다'],
    gPair: ['0{x} {y} 둘 다 우리 팀인 거 실화냐|1한 명만 있어도 복인데', '0{x} {y} 중에 한 명만 고르라면|1못 고른다|2나도 못 고름 ㅋㅋ'],
    gLoan: ['0{x} 임대인 거 자꾸 까먹는다|1그냥 우리 선수 하자|2눌러앉아라 {x}']
  };

  // ---- who there is ----
  var M = null, ST = null;
  function store(C) { var fk = C && C.ctx && C.ctx.fk, k = 'yagobi.fcmen.' + (fk ? String(fk).slice(15) : '_'); if (ST && ST.k === k) return ST.o; var o = null; try { o = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { } if (!o || !Array.isArray(o.t) || !Array.isArray(o.m)) o = { t: [], m: [] }; ST = { k: k, o: o }; return o; }
  function save() { try { localStorage.setItem(ST.k, JSON.stringify(ST.o)); } catch (e) { } }
  function push(L, v, n) { var i = L.indexOf(v); if (i >= 0) L.splice(i, 1); L.push(v); if (L.length > n) L.splice(0, L.length - n); }
  // read once a match: the club's players of all recorded seasons. ex = left us for good after 15 games or 5 goals here
  function people(d) {
    var all = []; try { all = (Y.lgAll && Y.lgAll(d)) || []; } catch (e) { all = []; } var sq = {}, lastN = {}, now = yr(d.season);
    (d.squad || []).forEach(function (p) { if (p && p.name) { sq[clean(p.name)] = p; lastN[clean(last(p.name))] = (lastN[clean(last(p.name))] || 0) + 1; } });
    var ex = [], cur = {}, seen = {};
    all.forEach(function (p) {
      if (!p || !p.n || !/[A-Za-z가-힣À-ɏ]/.test(p.n)) return; if (sq[clean(p.n)] || p.cur) { cur[clean(p.n)] = p; return; }
      var g = p.gone, y = yr(p.last); if (g && g.loan || !(p.apps >= 15 || p.goals >= 5) || !y || !now) return;   // on loan elsewhere is still ours
      var nm = last(p.n), k = clean(nm); if (lastN[k] || seen[k]) nm = String(p.n).trim(); if (nm.length > 12 || seen[clean(nm)]) return; seen[k] = seen[clean(nm)] = 1;
      var n = g && g.now || {}, a = now - y, club = n.c || '', own = !(p.pre && p.pre[p.last]);
      var o = { full: p.n, x: nm, N: p.apps, G: p.goals, A: p.xa >= p.apps ? p.assists : 0, K: p.seasons.length, K2: p.seasons.length >= 2 ? p.seasons.length : 0, A2: p.xa >= p.apps && p.assists >= 10 ? p.assists : 0, S: p.last, ago: a <= 0 ? '이번 시즌' : a === 1 ? '지난 시즌' : a === 2 ? '두 시즌 전' : a === 3 ? '세 시즌 전' : String(p.last).slice(0, 4) + '년 무렵', gp: grp(p.pos), T: '', to: g && g.to || '', c: club, own: own, score: p.score,
        fee: g && !g.free && g.fee ? String(g.fee) : '', free: !!(g && g.free), left: g && g.date ? 1 : 0, na: +n.a || 0, ng: +n.g || 0, r: +n.r || 0, vs: 0 };
      var t = (p.trophies || []).filter(function (t) { return t && t.t && t.t.length <= 11 && !/^트로피/.test(t.t); }); if (t.length) o.T = t[t.length - 1].t; ex.push(o);
    });
    return { ex: ex.sort(function (a, b) { return b.score - a.score; }).slice(0, 40), cur: cur, sq: sq, any: lastN };
  }
  function day(C) { if (!M || M.id !== C.id) { M = { id: C.id, at: 0, n: 0, said: {}, men: {}, us: null, P: null, k: {} }; } if (!M.P && Y.lgAll) { var d = data(); if (d.squad && d.squad.length) M.P = people(d); } return M; }
  function present(C, D) {   // our men on the pitch now with today's and the season's numbers
    var s = C.snap || {}, d = data(), arr = {}; ((d.market || {}).arrivals || []).forEach(function (a) { if (a && a.player) arr[clean(a.player)] = a; });
    return (s.men || []).filter(function (m) { return m && m.name && !m._gone && !(m.off > 0) && !m.red; }).map(function (m) { var k = clean(m.name), q = D.P.sq[k] || {}, h = D.P.cur[k], a = arr[k], nm = last(m.name); if (D.P.any[clean(nm)] > 1) nm = String(m.name).trim();
      return { full: m.name, x: nm, gp: grp(m.pos || q.pos), gd: +m.goals || 0, ad: +m.assists || 0, r: m.rating > 0 ? +(+m.rating).toFixed(1) : 0, sg: (+q.goals || 0) + (+m.goals || 0), sa: +q.assists || 0, apps: +q.apps || 0, ag: +q.age || 0, N: h ? h.apps : 0, tg: h ? h.goals + (+m.goals || 0) : 0, K: h ? h.seasons.length : 0, loan: !!q.loanedIn, nw: a && !a.loan ? 1 : 0, fee: a && a.fee && !a.free && a.amount > 0 ? String(a.fee) : '', avg: +q.rating || 0 }; }).filter(function (m) { return m.x.length <= 12; });
  }
  function fill(t, V) { var bad = 0, o = String(t).replace(/\{(\w+)(?:\|([^|}]+)\|([^|}]+))?\}/g, function (_, k, a, b) { var v = V[k]; if (v == null || v === '' || v === 0) { bad = 1; return ''; } v = String(v); return a ? (Y.jos ? Y.jos(v, a, b) : v + b) : v; }); return bad ? '' : o; }

  // pick a talk of one of the kinds that this man (V) can fill, the one said longest ago first
  function pick(C, D, kinds, V) {
    var u = store(C).t, L = []; kinds.forEach(function (k) { (T[k] || []).forEach(function (t, i) { var id = k + i; if (D.said[id]) return; var st = t.split('|').reduce(function (o, p) { if (/^\d/.test(p)) o.push(p); else o[o.length - 1] += '|' + p; return o; }, []), out = [], ok = true;
      st.forEach(function (p) { var m = /^(\d)([\s\S]*?)(?:@(\d))?$/.exec(p), x = fill(m[2], V); if (!x || x.length > 25) ok = false; out.push([+m[1], x, m[3] != null ? +m[3] : +m[1] ? 0 : null]); }); if (ok) L.push({ id: id, s: out, i: u.indexOf(id) }); }); });
    if (!L.length) return null; L.sort(function (a, b) { return a.i - b.i; }); var fresh = L.filter(function (x) { return x.i < 0; }); return rnd(fresh.length ? fresh : L.slice(0, Math.max(1, Math.ceil(L.length / 4))));
  }
  function run(C, A, kinds, V, ms) {
    var D = day(C), t = pick(C, D, kinds, V); if (!t) return false; var W = {}, at = ms || 0, ok = true, used = [];
    t.s.forEach(function (st) { if (W[st[0]]) return; var w = null; for (var i = 0; i < 7 && !w; i++) { w = A.pick(rnd(st[0] ? ['jjin', 'crowd', 'joke', 'live'] : ['old', 'jjin', 'crowd', 'xfer'])); if (w && (w.per === 'rival' || used.indexOf(w) >= 0)) w = null; } if (w) { W[st[0]] = w; used.push(w); } else ok = false; });
    if (!ok) return false; D.said[t.id] = 1; D.men[clean(V.full)] = 1; var S = store(C); push(S.t, t.id, 130); push(S.m, clean(V.full), 24); save();
    t.s.forEach(function (st, i) { if (i) at += ri(2300, 3800); A.say(W[st[0]], st[1], at, st[2] != null && W[st[2]] ? W[st[2]].nick : undefined, { n: V.full, k: kinds[0], x: V.S ? 1 : 0 }); }); return true;
  }
  // a man of the list: not one of today's talks, the ones talked about longest ago first, the bigger names more often
  function man(C, L, f) {
    var D = day(C), m = store(C).m; L = L.filter(function (p) { return !D.men[clean(p.full)] && (!f || f(p)); }); if (!L.length) return null;
    var W = L.map(function (p, i) { var k = m.indexOf(clean(p.full)); return (k < 0 ? 4 : Math.max(0.2, (m.length - k) / 8)) * (1 + 2 / (1 + i / 3)); }), tot = W.reduce(function (a, b) { return a + b; }, 0), q = Math.random() * tot; for (var i = 0; i < L.length; i++) { q -= W[i]; if (q <= 0) return L[i]; } return L[0];
  }
  function mix(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }
  function them(C, p) { return ((C.snap || {}).them || []).some(function (m) { return m && clean(m.name) === clean(p.full) && !m._gone; }); }

  function exTalk(C, A, D, ms) {   // someone who left
    var d = data(), s = C.snap, min = s.min || 0, os = String(((d.liveMatch || {}).match || {})[s.mh ? 'away' : 'home'] || ''), lead = (s.us || 0) - (s.ts || 0), E = D.P.ex, V;
    if (!E.length) return false;
    if (!D.k.meet && min >= 3) { var th = E.filter(function (p) { return p.c && clean(p.c) === clean(os); })[0]; D.k.meet = 1; if (th) { var on = them(C, th); if (run(C, A, on ? ['meet'] : ['meetNo'], mix(th, { o: A.os() }), ms)) return true; } }
    if (!D.k.need && min >= 65 && lead < 0) { V = man(C, E, s.us === 0 ? function (p) { return p.gp === 'F' && p.G >= 10; } : function (p) { return p.gp === 'D' || p.gp === 'G'; }); D.k.need = 1; if (V && run(C, A, s.us === 0 ? ['needF'] : ['needB'], V, ms)) return true; }
    V = man(C, E); if (!V) return false; var here = present(C, D), ks = ['miss'], y = null;
    if (V.N >= 40 || V.G >= 15) ks.push('num'); if (V.T) ks.push('cupWas');
    if (V.c) ks.push(V.na >= 5 && V.r >= 7.1 && V.ng >= 2 ? 'nowHot' : 'nowOk'); else if (V.own && V.left) ks.push('nowQuiet');
    if (V.own && V.to && V.left) { ks.push(V.free ? 'free' : 'sold'); if (V.na >= 5 && V.r >= 7.2 && V.ng >= 3) ks.push('hotSold'); }
    if (V.gp) y = man(C, here, function (p) { return p.gp === V.gp && !p.loan && p.avg >= 6.9; }); if (y) ks.push('heir');
    var y2 = null; if (!y) { y2 = man(C, E, function (p) { return p !== V && Math.abs((yr(p.S) || 0) - (yr(V.S) || 0)) <= 1; }); if (y2) ks.push('two'); }
    var K = rnd(ks.filter(function (k) { return D.k.lastEx !== k; }).concat([])) || 'miss'; D.k.lastEx = K;
    return run(C, A, [K], mix(V, { y: (y || y2 || {}).x || '' }), ms) || run(C, A, ['miss'], V, ms);
  }
  function nowTalk(C, A, D, ms) {   // someone we have
    var s = C.snap, lead = (s.us || 0) - (s.ts || 0), L = present(C, D).filter(function (p) { return p.r === 0 || p.r >= 6.5; }).sort(function (a, b) { return b.r + b.gd - a.r - a.gd; }), V, c = []; if (!L.length) return false;
    var add = function (k, f) { var v = man(C, L, f); if (v) c.push([k, v]); };
    if (lead < 0) add('gDown', function (p) { return p.r >= 6.8; });
    add('glad', function (p) { return p.r >= 7 || p.avg >= 7; }); add('gDay', function (p) { return p.r >= 7.8 && s.min >= 30; });
    if (s.ts === 0 && s.min >= 35) add('gGK', function (p) { return p.gp === 'G'; });
    add('gOld', function (p) { return p.K >= 4 && p.N >= 80; }); add('gYoung', function (p) { return p.ag > 0 && p.ag <= 20 && p.r >= 6.8; }); add('gNew', function (p) { return p.nw && p.apps >= 6 && (p.avg >= 6.95 || p.gd); }); add('gLoan', function (p) { return p.loan && p.r >= 7; });
    var a = man(C, L, function (p) { return p.r >= 7.2; }), b = a && man(C, L, function (p) { return p !== a && p.r >= 7.2; }); if (b) c.push(['gPair', mix(a, { y: b.x })]);
    c = c.filter(function (x) { return D.k.lastNow !== x[0]; }); if (!c.length) return false; V = rnd(c); D.k.lastNow = V[0]; return run(C, A, [V[0]], V[1], ms);
  }
  // our goal: a man of ours, or the one it reminds us of. api = tied to that goal
  function goal(C, A, D) {
    var s = C.snap, G = present(C, D).filter(function (p) { return s.t3Scorer && clean(p.full) === clean(s.t3Scorer); })[0]; if (!G) return false; var E = D.P.ex, V;
    if (!D.k.chase && !G.loan) { V = E.filter(function (p) { return p.G >= 12 && p.G > G.tg && p.G - G.tg <= 5; }).sort(function (a, b) { return a.G - b.G; })[0]; if (V && Math.random() < 0.6) { D.k.chase = 1; if (run(C, A, ['chase'], mix(V, { g: G.x, left: V.G - G.tg + 1 }), 400)) return true; } }
    if (G.gp === 'F' && Math.random() < 0.4) { V = man(C, E, function (p) { return p.gp === 'F' && p.G >= 10; }); if (V && run(C, A, ['like'], mix(V, { g: G.x }), 400)) return true; }
    return run(C, A, ['gGoal'], mix(G, G.sg < 8 ? { sg: '' } : {}), 400);
  }

  // called from the chat's own clock while the match runs. goalA(slot): the api tied to that goal
  function tick(C, A, goalA) {
    if (C.over || C.so || C.rep || !C.snap || !C.ctx || !C.snap.scoreOK) return; var D = day(C), s = C.snap, now = Date.now(); if (!D.P) return;
    if (D.us == null) { D.us = s.us; D.at = now + ri(50000, 90000); D.m = -9; return; } if (s.us < D.us) { D.us = s.us; D.g = null; }
    if (s.us > D.us) { D.us = s.us; if ((D.k.goals || 0) < 2) D.g = { n: s.us, at: now }; }
    if (D.g) { if (now - D.g.at > 80000) D.g = null; else if (now - D.g.at > 17000 && s.scorerOK) { var ga = goalA('us' + D.g.n); D.g = null; if (ga && Math.random() < 0.7 && goal(C, ga, D)) { D.k.goals = (D.k.goals || 0) + 1; D.at = now + 60000; D.m = s.min; } } return; }
    if (now < D.at || now < (C.bigTo || 0) || D.n >= 6 || (s.min || 0) - D.m < 7 || (C.q || []).filter(function (j) { return j.at <= now + 4000; }).length > (now - D.at > 25000 ? 8 : 3)) return;   // a busy room (5-0) still gets its talk, a little later
    var ex = D.k.turn == null ? Math.random() < 0.5 : D.k.turn, ok = ex ? exTalk(C, A, D, 300) || nowTalk(C, A, D, 300) : nowTalk(C, A, D, 300) || exTalk(C, A, D, 300); D.k.turn = !ex;
    if (ok) { D.n++; D.m = s.min || 0; D.at = now + ri(60000, 100000); } else D.at = now + 25000;
  }
  // full time (kind ftW ftD ftL) and a cup or the league won (cup = 1): three talks while the room is still celebrating
  function end(C, A, kind, cup) {
    var D = day(C); if (!D.P || D.k[cup ? 'cup' : 'end']) return 0; D.k[cup ? 'cup' : 'end'] = 1; var L = present(C, D).sort(function (a, b) { return b.sg * 2 + b.avg + b.r - a.sg * 2 - a.avg - a.r; }), V, V2, n = 0;
    if (cup) { D.men = {};
      V = man(C, D.P.ex); V2 = V && man(C, D.P.ex, function (p) { return p !== V; });
      if (V && run(C, A, ['title'], mix(V, { y: V2 ? V2.x : '' }), 9000)) n++;
      if (L[0] && run(C, A, ['gTitle'], mix(L[0], L[0].sg < 8 ? { sg: '' } : {}), 23000)) n++;
      V = man(C, D.P.ex); if (V && run(C, A, V.T ? ['title', 'title2'] : ['title'], V, 37000)) n++; return n; }
    if (kind === 'ftW' && Math.random() < 0.75) { V = man(C, L.slice(0, 4), function (p) { return p.r >= 7.2; }); if (V && run(C, A, ['gWin'], V, ri(12000, 16000))) n++; } return n;
  }
  Y.fcMen = { tick: tick, end: end, _T: T, _day: day, _people: people, _pick: pick, _ex: exTalk, _now: nowTalk, _goal: goal, _fill: fill };
})();
