/* mod-fcevt.js — 팬 이벤트 (dp-v1, jacob 12-11 15:47 KST "B D E 넣고" · 15:40 "채팅 리액션 · 상호작용해서 · 채팅 종류 더 늘리고").
   Loaded by mod-fanchat.js when a match starts (never at app start). Four new kinds of chat, each one picked up again later in the match,
   so the fans answer each other ("↳@닉" lines):
   · 골 공약     a fan promises a gift if a named player scores → the goal: others call it in, the fan pays (gold line); no goal: teasing at full time
   · 예측 편     two fans take sides before kick-off (승 vs 무·패) → every goal the side it helps teases the other; full time: one gloats, one concedes
   · 후원 릴레이  a big gift: a troll mocks it, the room answers the troll; a "이기면 한 번 더" gift is called in after a win and paid again
   · 감독 예측 내기 the manager's 🎯 pick splits two fans (맞힌다 / 틀린다) → after the settle the loser pays a forfeit line
   · 🏆 예측 리그  at kick-off the table leader shows off a score guess; after the settle the room reacts to a change of place
   Lines are short (one chat line with the "↳@닉" mark) and each list takes turns over matches (yagobi.fcevt.r) so a line is not heard again soon. */
(function () {
  var Y = window.YG; if (!Y || Y.fcEvt) return;
  var P = {
    plgSet: ['{p} 골 넣으면 쏜다 진짜로', '{p} 오늘 골이면 후원 간다', '{p} 득점 시 치킨값 쏩니다', '공약: {p} 골 = 후원', '{p} 넣으면 내가 쏜다 ㅋㅋ', '{p} 골 나오면 지갑 연다', '{p} 한 골이면 바로 쏨', '오늘 {p} 골에 쏜다 건다', '{p} 골 터지면 후원 약속', '{p} 골 기원 공약 겁니다'],
    plgRe: ['말했다 캡처함', '박제 완료 ㅋㅋ', '공약 들었습니다', '증인 여기 있음', '이거 꼭 지켜라 ㅋㅋ', '스샷 찍었다', '오 공약 좋다', '{p} 들었냐 ㅋㅋ'],
    plgCall: ['공약 공약 공약!!', '{p} 넣었다 쏘세요 ㅋㅋ', '약속 지킬 시간', '지갑 여세요 ㅋㅋㅋ', '공약 이행 기다립니다', '{p} 골! 공약 ㄱㄱ', '박제해둔 거 있다 ㅋㅋ', '이제 쏘셔야죠'],
    plgPay: ['약속은 지킨다 {p} 사랑해', '공약 이행합니다 ㅋㅋ', '{p} 골 기념 약속대로!', '말했으면 쏴야지', '{p} 고맙다 지갑 털림', '공약 지킵니다!!', '{p} 넣으면 쏜다 했지', '약속대로 {p} 골 후원'],
    plgPraise: ['상남자 인정', '공약 지키는 사람 멋짐', '이게 진짜 팬이지', 'ㄹㅇ 약속 지켰다', '다음 공약도 기대함', '형님 멋있다'],
    plgMiss: ['{p} 골 없었네 ㅋㅋ', '공약 날아갔다 ㅋㅋㅋ', '지갑 지켰네요 ㅋㅋ', '{p}가 지갑 살려줌', '다행이라고 생각하죠?', '공약 실패 ㅋㅋ', '오늘은 운 좋으셨네', '{p} 오늘 침묵 ㅋㅋ'],
    plgMissRe: ['다음 경기에 또 건다', '{p} 다음엔 넣어라', '진짜 쏘고 싶었음 ㅠ', '지갑은 살았는데 슬프다', '다음엔 꼭 넣어줘', '공약은 이월합니다'],
    sideB: ['무승부 팀 모여라', '오늘 무승부 본다', '{o} 생각보다 세다', '나는 비김에 건다', '오늘 쉽지 않을 듯', '지난번처럼 비긴다', '무승부 각이다', '{o} 무시하면 안 됨', '오늘 1점이면 다행', '이번엔 {o} 쪽이 유리'],
    sideA: ['승 팀이 다수임 ㅋㅋ', '무승부?? 소수파네', '우리가 이긴다 걱정 마', '나는 승에 올인', '비관론자 등장 ㅋㅋ', '오늘 이긴다 보장함', '끝나고 얘기하자', '승 팀 기다린다 ㅋㅋ', '그래 끝나고 보자', '반대로 간다 ㅋㅋ'],
    sideUp: ['무승부 팀 어디 감?', '비긴다며?? ㅋㅋㅋ', '승 팀 웃는다 ㅋㅋ', '아까 뭐라 했더라', '말이 없어졌네 ㅋㅋ', '이래도 무승부?', '조용해졌다 ㅋㅋㅋ', '비관론 박살', '역시 승이지', '봤냐 ㅋㅋㅋ'],
    sideDn: ['무승부 팀 웃는다 ㅋㅋ', '거봐 쉽지 않다니까', '승 팀 조용하네?', '내 말 맞지?', '아직 안 끝났다', '보장한다며 ㅋㅋ', '이래서 비관함', '승 팀 어디 감 ㅋㅋ', '현실을 봐라', '말했잖아 ㅋㅋ'],
    sideWin: ['내가 맞았다 ㅋㅋ', '끝나고 얘기하자 했지', '편 가르기는 내 승', '내 편이 이겼다', '다음에도 내 편 서라', '말한 대로 됐지?', '오늘 판은 내 거', '아까 한 말 기억함'],
    sideLossB: ['…진 건 아쉽다', '이런 건 안 맞고 싶었는데', '다음 경기는 꼭 이기자', '오늘은 웃을 수가 없음', '그래도 끝까지 응원함'],
    sideLossA: ['인정… 오늘은 졌다', '내 편이 틀렸네', '다음 경기는 이긴다', '할 말 없다 오늘은', '그래도 응원은 계속', '다음엔 맞힌다 진짜'],
    sideLose: ['…인정합니다', '내가 졌다 ㅋㅋ', '다음엔 맞힌다', '할 말 없음', '오늘은 졌다 인정', '내 감이 틀렸네', '조용히 있겠습니다', '오늘만 봐준다'],
    betY: ['감독님이 맞힌다에 한 표', '나는 감독님 믿는다', '이번엔 맞힐 듯', '감독님 촉 믿어봄', '맞힌다 쪽에 선다', '감독 예측 찬성', '오늘 감 좋아 보임', '맞힌다 진짜로'],
    betN: ['나는 틀린다에 건다', '이번엔 빗나간다 ㅋㅋ', '틀리면 웃어줄게', '감독님 이번엔 아님', '반대로 간다 ㅋㅋ', '빗나간다 장담함', '틀린다 쪽 ㅋㅋ', '이번엔 감 없다'],
    betLose: ['…닉 바꿉니다', '내가 졌다 인정', '벌칙으로 조용히 함', '다음엔 맞힌다', '오늘은 졌다', '감독님 죄송합니다', '반성합니다 ㅋㅋ', '할 말이 없네'],
    betWin: ['내기는 내가 이김 ㅋㅋ', '닉 바꾸는 거 봐야지', '약속 지켜라 ㅋㅋ', '감독님 예측 내기 승', '벌칙 수행하세요', '내기 정산 ㅋㅋ', '감독님 덕에 이김', '이 내기 내가 가져감'],
    trollDon: ['돈으로 응원하네 ㅋㅋ', '후원하면 이기냐 ㅋㅋ', '돈 자랑 ㅋㅋㅋ', '부럽다 부러워 ㅋㅋ', '그 돈으로 선수 사라', '지갑 응원 ㅋㅋ', '후원 무쓸모 ㅋㅋ', '나는 마음으로 응원함'],
    trollRe: ['넌 0원 응원 중이고?', 'ㅋㅋㅋ 팩트 맞음', '부러우면 쏴라', '마음 응원도 0원임', '질투 ㅋㅋㅋ', '조용히 해라 ㅋㅋ', '너나 응원해 ㅋㅋ', '배 아프냐 ㅋㅋ', '분탕 컷 해주세요', '말은 공짜지 ㅋㅋ'],
    promCall: ['약속 기억하시죠 ㅋㅋ', '이겼습니다 한 번 더!', '쏘신다고 했죠?', '박제해둔 거 있음 ㅋㅋ', '약속 이행 기다림', '이겼다 약속!!'],
    promPay: ['약속 지킵니다 승리 축하!!', '이겼으니 한 번 더!', '말했으면 쏜다 ㅋㅋ', '승리 기념 한 번 더', '약속대로 쏩니다!!', '오늘 최고였다 한 번 더'],
    relSet: ['오늘 이기면 한 번 더 쏜다', '오늘 이기면 또 쏩니다 ㅋㅋ', '오늘 이기면 두 번 쏜다 약속', '오늘 이기면 한 번 더 간다!!', '오늘 이기면 바로 또 쏨', '오늘 이기면 지갑 또 연다'],
    btAsk: ['감독님 오늘 예측 거시죠? 내기 준비 됨', '감독님 픽 나오면 바로 편 가릅니다', '오늘 감독님 예측 맞히나 내기 ㄱ?', '감독님 예측 기다리는 중 ㅋㅋ', '감독님 오늘 픽 뭐예요 내기 걸게'],
    plLead: ['1위의 예측 {sc} ㅋㅋ', '리그 1위 예측은 {sc}', '나 {sc} 간다 따라와', '1위가 말한다 {sc}', '오늘도 {sc} 적중 간다', '{sc} 찍었다 ㅋㅋ', '1위 지킨다 {sc}', '감독님 {sc} 따라 하세요'],
    plReply: ['감독님이 뒤집는다', '1위 오늘 내려온다', '오늘은 감독님 차례', '그 예측 빗나간다', '1위 자리 위험함', '감독님 따라잡자', '오만하다 ㅋㅋ', '오늘 순위 바뀐다'],
    plUp: ['1위 뺏겼네요 ㅋㅋㅋ', '순위 바뀌었다 ㅋㅋ', '감독님 올라간다', '예측 리그 판도 변화', '이제 감독님이 위', '역전이다 ㅋㅋ'],
    plTopRe: ['다음 경기에 찾아옴', '잠깐 빌려준 거임', '다음엔 내가 맞힌다', '1위 돌려받는다', '방심했다 ㅋㅋ', '두고 보자']
  };
  // each list takes turns: the lines used in the last matches wait (kept per list, at most 6 or all but two)
  var RK = 'yagobi.fcevt.r', R = null;
  var SAID = { id: '', t: {} };   // one text once per match across all lists
  function line(k, x) {
    var L = P[k]; if (!L) return ''; if (!R) R = Y.loadJson(RK, {}) || {}; var used = R[k] || [], keep = Math.min(6, L.length - 2);
    var ok = []; for (var i = 0; i < L.length; i++) if (used.indexOf(i) < 0 && !SAID.t[L[i]]) ok.push(i); if (!ok.length) for (var j = 0; j < L.length; j++) if (!SAID.t[L[j]]) ok.push(j); var ix = ok.length ? ok[Math.floor(Math.random() * ok.length)] : Math.floor(Math.random() * L.length);
    used = used.filter(function (n) { return n !== ix; }); used.push(ix); while (used.length > keep) used.shift(); R[k] = used; try { Y.saveJson(RK, R); } catch (e) { }
    SAID.t[L[ix]] = 1;
    return L[ix].replace(/\{(\w+)\}/g, function (m, t) { return x && x[t] != null ? String(x[t]) : ''; });
  }
  function E(A) { var C = A.C(); if (!C) return null; if (SAID.id !== C.id) SAID = { id: C.id, t: {} }; return (C.evd = C.evd || {}); }
  function scorer(A, s, d) {   // a starter who scores: the top scorers on the pitch now
    var sq = ((d && d.squad) || []).filter(function (p) { return p && p.name && p.goals > 0 && Y.fcGoalMan && Y.fcGoalMan(s, p, true) > 0; }).sort(function (a, b) { return (b.goals || 0) - (a.goals || 0); }).slice(0, 3);
    var p = sq.length ? sq[Math.floor(Math.random() * sq.length)] : null; return p ? A.last(p.name) : '';
  }
  // 🎙 팬 이벤트 정하기 (coin shop r3 one-use, 6.0.9): YG.fcHas('evt') names the kind the manager bought for this match; that one starts
  // for sure (no dice), and YG.fcUse('evt') spends it only once it really started — a kind that can't open today waits for the next match
  var EVN = { plg: '골 공약', side: '예측 편 가르기', relay: '후원 릴레이', bt: '감독 예측 내기' };
  function fx() { try { return Y.fcHas ? String(Y.fcHas('evt') || '') : ''; } catch (e) { return ''; } }
  function fxUse(A, k) { try { if (Y.fcUse && Y.fcUse('evt') === k) A.sys('🎙 감독님이 고른 팬 이벤트 · ' + EVN[k], 4000); } catch (e) { } }
  // FM's goal list comes a moment after the score, so the last name in it can still be the goal before. The pledge is judged on
  // goal n's own scorer once the list has caught up (45 s at most, a goal taken back ends the wait); full time looks once more.
  function plgWait(A, e, n, t0) {
    var C = A.C(), s = C && C.snap, g = e.plg; if (!s || C.evd !== e || !g || g.done || C.over || s.us < n && Date.now() - t0 > 12000) return;
    var w = s.gw;
    if (w && w.length === s.us && w.length >= n) { if (w[n - 1] === g.p) plgHit(A, e); if (w[n - 1]) return; }
    if (Date.now() - t0 < 45000) setTimeout(function () { try { plgWait(A, e, n, t0); } catch (x) { Y.diag('fcevt', x); } }, 1500);
  }
  function plgHit(A, e) {
    var g = e.plg; g.done = 1; var w = A.byNick(g.n), c = A.pick('crowd', g.n);
    if (c) A.say(c, line('plgCall', { p: g.p }), 5000, g.n);
    if (w) { if (g.bd && A.plgEnd && A.plgEnd(1)) A.say(w, line('plgPay', { p: g.p }), 9000); else A.don(w, line('plgPay', { p: g.p }), 9000); }   /* dqbd-v1: with the gauge, everyone pays at once (one line), no second gift */
    var r = A.pick('jjin', g.n); if (r && w) A.say(r, line('plgPraise'), 13500, g.n);
  }
  function plgIn(A, s, p) { return (s.gw || []).indexOf(p) >= 0 || (s.men || []).some(function (m) { return m && +m.goals > 0 && A.last(m.name) === p; }); }
  var RUN = {
    kick: function (A, s, d) {
      var e = E(A); if (!e || e.k) return; e.k = 1; var F = fx(); e.fx = F;
      var p = scorer(A, s, d), w = p && !A.C()?.missionActive && A.don0() && (F === 'plg' || A.chance(0.6)) ? A.pick('jjin') : null;
      if (w) { e.plg = { n: w.nick, p: p }; A.say(w, line('plgSet', { p: p }), 6500); if (A.plgOpen) { var cid0 = A.C() && A.C().id, pg0 = e.plg; setTimeout(function () { try { if (e.plg === pg0 && !pg0.done && A.C() && !A.C().missionActive && A.C().id === cid0) pg0.bd = A.plgOpen(w, p) ? 1 : 0; } catch (x) { } }, 6600); }   /* dqbd-v1: the pledge opens the 골 공약 gauge other fans join */ var r = A.chance(0.65) ? A.pick('crowd', w.nick) : null; if (r) A.say(r, line('plgRe', { p: p }), 9500, w.nick); if (F === 'plg') fxUse(A, F); }
      if (F === 'relay' && A.don0()) { var rw = A.pick('jjin'); if (rw) { e.rlF = 1; A.don(rw, line('relSet'), 11000, true); fxUse(A, F); } }
      if (F === 'bt' && A.pred()) { e.btF = 1; var ba = A.pick('crowd'); if (ba) A.say(ba, line('btAsk'), 12500); }
      if (F && F !== 'side' && !(F === 'plg' ? e.plg : F === 'relay' ? e.rlF : F === 'bt' ? e.btF : 1)) A.sys('🎙 고른 팬 이벤트 (' + EVN[F] + ')는 오늘 못 열었어요 · 다음 경기로 넘겨요', 5000);   // Fable: say it, don't wait silently
      if (A.poll() && (F === 'side' || A.chance(0.6))) { var b = A.pick(A.chance(0.5) ? 'doom' : 'troll') || A.pick('old'), a = b ? A.pick('jjin', b.nick) : null;
        if (a && b && a.nick !== b.nick) { e.sd = { a: a.nick, b: b.nick, n: 0, m: 0 }; A.say(b, line('sideB', { o: A.os() }), 14500); A.say(a, line('sideA', { o: A.os() }), 18000, b.nick); if (F === 'side') fxUse(A, F); } }
      if (F === 'side' && !e.sd) A.sys('🎙 고른 팬 이벤트 (' + EVN[F] + ')는 오늘 못 열었어요 · 다음 경기로 넘겨요', 5000);
      var lg = A.league(); if (lg && lg.L.n > 0) { var rk = lg.rank, me = rk.filter(function (x) { return x.me; })[0], top = rk[0], sec = rk[1];
        A.sys('🏆 예측 리그 · 감독님 ' + me.rank + '위' + (top.me ? (sec ? ' (2위와 ' + (top.p - sec.p) + '점 차)' : '') : ' (1위 ' + top.n + '와 ' + (top.p - me.p) + '점 차)'), 22000);
        var ld = top.me ? null : A.byNick(top.n), g = ld && lg.L.cur && lg.L.cur.g[top.n];
        if (ld && g) { A.say(ld, line('plLead', { sc: g[0] + '-' + g[1] }), 25000); var rr = A.pick('jjin', ld.nick); if (rr) A.say(rr, line('plReply'), 28500, ld.nick); } }
    },
    goalUs: function (A, s, n) {
      var e = E(A); if (!e) return;
      if (e.plg && !e.plg.done) plgWait(A, e, n || s.us, Date.now());
      if (e.sd && e.sd.n < 2 && s.us > s.ts && A.chance(0.75)) { var a = A.byNick(e.sd.a); if (a) { e.sd.n++; A.say(a, line('sideUp'), 7500, e.sd.b); } }
    },
    goalThem: function (A, s) {
      var e = E(A); if (!e) return;
      if (e.sd && e.sd.m < 2 && (!s || s.us <= s.ts) && A.chance(0.75)) { var b = A.byNick(e.sd.b); if (b) { e.sd.m++; A.say(b, line('sideDn'), 7500, e.sd.a); } }
    },
    end: function (A, s, k) {
      var e = E(A); if (!e || e.end) return; e.end = 1;
      if (e.btF && !e.bt) A.sys('🎙 감독 예측 내기는 오늘 못 열었어요 · 다음 경기로 넘겨요', 3000);
      if (e.plg && !e.plg.done && plgIn(A, s, e.plg.p)) plgHit(A, e);
      if (e.plg && !e.plg.done) { try { if (e.plg.bd && A.plgEnd) A.plgEnd(0); } catch (x) { } var c = A.pick('troll') || A.pick('crowd', e.plg.n), w = A.byNick(e.plg.n); if (c) { A.say(c, line('plgMiss', { p: e.plg.p }), 7000, e.plg.n); if (w) A.say(w, line('plgMissRe', { p: e.plg.p }), 10500, c.nick); } }
      if (e.sd) { var aw = k === 'ftW', W = A.byNick(aw ? e.sd.a : e.sd.b), L = A.byNick(aw ? e.sd.b : e.sd.a);
        if (k === 'ftL') { if (W) A.say(W, line('sideLossB'), 12500); if (L) A.say(L, line('sideLossA'), 15500); }   /* a loss: nobody gloats */
        else if (W && L) { A.say(W, line('sideWin'), 12500, L.nick); A.say(L, line('sideLose'), 15500); } }
      if (e.prom && k === 'ftW') { var pc = A.pick('crowd', e.prom), pw = A.byNick(e.prom); if (pc && pw) { A.say(pc, line('promCall'), 18500, e.prom); A.don(pw, line('promPay'), 22000, true); } }
    },
    bet: function (A) {
      var e = E(A); if (!e || e.bt || !(e.btF || A.chance(0.75))) return; var y = A.pick('jjin'), n = y ? A.pick('troll') || A.pick('crowd', y.nick) : null;
      if (y && n && y.nick !== n.nick) { e.bt = { y: y.nick, n: n.nick }; A.say(y, line('betY'), 5000); A.say(n, line('betN'), 7500, y.nick); if (e.btF) fxUse(A, 'bt'); }
    },
    betDone: function (A, hit) {
      var e = E(A); if (!e || !e.bt || e.btd) return; e.btd = 1; var W = A.byNick(hit ? e.bt.y : e.bt.n), L = A.byNick(hit ? e.bt.n : e.bt.y);
      if (W && L) { A.say(W, line('betWin'), 8000, L.nick); A.say(L, line('betLose'), 11000); }
    },
    bigDon: function (A, j) {
      var e = E(A); if (!e || (e.td || 0) >= 2 || !(e.rlF && !e.td || A.chance(0.55))) return; var t = A.pick('troll'); if (!t || (j.who && t.nick === j.who.nick)) return; e.td = (e.td || 0) + 1;
      A.say(t, line('trollDon'), 4500); var r1 = A.pick('jjin', t.nick); if (r1) A.say(r1, line('trollRe'), 6500, t.nick); var r2 = A.chance(0.6) ? A.pick('crowd', t.nick) : null; if (r2 && (!r1 || r2.nick !== r1.nick)) A.say(r2, line('trollRe'), 8200, t.nick);
    },
    plEnd: function (A, R0) {
      if (!R0 || !R0.bet) return;
      if (R0.r1 < R0.r0) { A.sys('🏆 예측 리그 · ' + (R0.mp === 3 ? '스코어 적중 +3' : '+' + R0.mp) + ' → ' + R0.r1 + '위' + (R0.r1 === 1 ? '!' : ''), 6500);
        if (R0.r1 === 1 && R0.top) { var c = A.pick('crowd', R0.top), tw = A.byNick(R0.top); if (c) A.say(c, line('plUp'), 9000, R0.top); if (tw) A.say(tw, line('plTopRe'), 12000); } }
      else if (R0.mp > 0) A.sys('🏆 예측 리그 +' + R0.mp + '점 · 지금 ' + R0.r1 + '위', 6500);
    }
  };
  Y.fcEvt = { run: function (k, A, a, b) { var f = RUN[k]; if (f) f(A, a, b); }, P: P, line: line };
})();
