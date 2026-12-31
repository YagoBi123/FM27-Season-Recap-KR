/* mod-fcjoin.js — chat-join-v1 (jacob 12-30 card '시안 전부'): the manager joins in from the chat over the game.
     mash  골 연타       6 s after our goal: press as often as you can, the shout grows; today's and the season's best stay
     q     질문          one or two questions a match from a fan, three answers; the answer is checked or remembered next match
     pick  한 줄 고르기   ❤️ · 답하기 · 📌 on one of the last three fans; he remembers it next match
     mic   마이크        a regular reads the match for a minute, only with numbers on the board; 계속해요 / 마이크 회수
     quiz  하프타임 퀴즈  one question from our own records, the manager against the chat, a tally for the season (no coins)
     type  직접 쓰기      one line of his own (needs an exe with window.__ovType); fans answer, through his AI where one is connected
   Runs in the window that leads the chat. The row reads 'yagobi.fcjoin'; a press comes back as 'yagobi.ovplay' { k: 'j:…' }.
   Per career: 'yagobi.fcjoin.<save>' = { best, sea, pal: {n, w}, say: {t, k}, qw, ql, qs, used: [] }. No coins, nothing is sent to FM. */
(function () {
  var Y = window.YG; if (!Y || Y.fcJoin) return;
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function last(n) { var p = String(n || '').trim().replace(/\s+(?:Jr|Sr|II|III)\.?$/i, '').split(/\s+/); return p[p.length - 1] || ''; }
  function data() { return (Y.state && Y.state.data) || {}; }
  function j(v, a, b) { return Y.jos ? Y.jos(v, a, b) : v + b; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[k]; a[k] = t; } return a; }
  var ST = null, M = null;
  // Both windows can lead. Reuse the parsed record only while the career, season
  // and saved text still agree (including a restore in this same window).
  function store(C) {
    var fk = C && C.ctx && C.ctx.fk, k = 'yagobi.fcjoin.' + (fk ? String(fk).slice(15) : '_');
    var se = String(data().season || ''), raw, o;
    try {
      raw = Y.records?.get ? Y.records.get(k) : localStorage.getItem(k);
      if (ST && ST.k === k && ST.raw === raw && (!se || ST.o.sea === se)) return ST.o;
      o = JSON.parse(raw || 'null');
    } catch (e) { }
    if (!o || typeof o !== 'object' || Array.isArray(o)) o = {};
    if (!se && o.sea) se = o.sea;   // an overlay waiting for its data is not a new season
    if (o.sea !== se) { o.sea = se; o.best = o.qw = o.ql = 0; delete o.room; }
    if (!Array.isArray(o.used)) o.used = [];
    ST = { k: k, o: o, raw: raw }; return o;
  }
  function save() {
    if (!ST) return;
    try {
      var text = JSON.stringify(ST.o);
      if (!Y.saveJson) localStorage.setItem(ST.k, text);
      else if (Y.saveJson(ST.k, ST.o) === false) return;
      ST.raw = text;
    } catch (e) { }
  }
  // Retain just this match. A late VAR decision can undo even a finished burst
  // without losing a smaller record in this match or a record from an earlier one.
  function day(C) {
    var o = store(C), r = o.room;
    if (!r || r.id !== C.id || !r.goals) r = o.room = { id: C.id, before: o.best || 0, goals: {} };
    if (!M || M.room !== r) {
      var c = r.cur || null;
      M = { id: C.id, room: r, us: c?.m === 'mash' ? c.g : null, cur: c, best: Math.max(0, ...Object.values(r.goals)),
        nq: 0, qAt: Date.now() + ri(150000, 260000), mic: 0, pick: 0, type: 0, typeAt: 0, quiz: r.quiz || 0, kick: 0, sig: '', ans: null };
    }
    return M;
  }
  function busy(C) {
    var r = store(C).room;
    return r?.id === C.id && (M?.room === r ? M.cur : r.cur)?.m || '';
  }
  function keep(D) { D.room.cur = D.cur; save(); }
  function put(C, D) { var c = D.cur, o = D.off ? { off: 1 } : { m: c ? c.m : '', until: c ? c.until : 0, d: c ? c.d : null, mic: D.mic < 2 && !c ? 1 : 0, pick: D.pick < 6 && !c ? 1 : 0, type: D.type < 12 ? 1 : 0, wait: D.typeAt };
    var sig = JSON.stringify(o) + Math.floor(Date.now() / 60000); if (sig === D.sig) return; D.sig = sig; o.id = C.id; o.at = Date.now(); try { if (Y.saveJson) Y.saveJson('yagobi.fcjoin', o); else localStorage.setItem('yagobi.fcjoin', JSON.stringify(o)); } catch (e) { } }
  function open(C, D, m, ms, d) { D.cur = { m: m, until: Date.now() + ms, d: d || null }; put(C, D); }
  function close(C, D) { D.cur = null; if (D.room.cur) keep(D); put(C, D); }
  function lines(A, L, n, ms, not) { var P = shuffle(L), used = not ? [not] : [], at = ms || 1100; for (var i = 0; i < n && i < P.length; i++) { var w = null; for (var q = 0; q < 6 && !w; q++) { w = A.pick(rnd(['crowd', 'jjin', 'joke', 'live'])); if (w && used.indexOf(w.nick) >= 0) w = null; } if (!w) return; used.push(w.nick); A.say(w, P[i], at); at += ri(700, 1700); } }
  function men(C) { return ((C.snap || {}).men || []).filter(function (p) { return p && p.name && !p._gone && !(p.off > 0) && !p.red && last(p.name).length <= 9; }); }

  // ---- 골 연타 ----
  function mashText(n) { return '고' + '오'.repeat(Math.min(7, Math.floor(n / 8))) + '올' + 'ㄹ'.repeat(Math.min(9, 1 + Math.floor(n / 4))) + '!'.repeat(Math.min(3, Math.floor(n / 14))); }
  function cancel(C, g) {
    var D = day(C), r = D.room;
    if (D.us === g) D.us--;
    var counted = r.goals[g];
    if (counted) {
      delete r.goals[g];
      D.best = Math.max(0, ...Object.values(r.goals));
      ST.o.best = Math.max(r.before, D.best);
    }
    if (D.cur?.m === 'mash' && D.cur.g === g) close(C, D);
    else if (counted) save();
  }
  function mashEnd(C, D, goalA) {
    var c = D.cur, n = c.d.n || 0, ga = goalA('us' + c.g), had = c.d.best, top = n > had;
    close(C, D); if (!n || !ga) return;   // a goal taken back takes its count with it
    ga.me(mashText(n));
    lines(ga, ['감독님 ' + n + '번 누르셨다 ㅋㅋㅋ', '감독님도 소리 질렀다', '손가락 괜찮으세요 ㅋㅋ', '감독님 텐션 뭐야 ㅋㅋㅋ', '같이 질렀다', '감독님 목 쉬겠다'].concat(top && had ? ['시즌 최고 기록이다 ' + n + '번', '지난 ' + had + '번 넘었다 ㄷㄷ'] : []), top && had ? 3 : 2, 900); }

  // ---- 팬 질문. [id, 물음, 답 셋, 답마다 팬 반응] : 'who' answers are players of today ----
  function questions(C) { var s = C.snap, l = (s.us || 0) - (s.ts || 0), P = shuffle(men(C).filter(function (p) { return !/GK|골키퍼/i.test(String(p._ps || p.pos || '')); })).slice(0, 3).map(function (p) { return last(p.name); }), Q = [];
    if (P.length === 3 && P[0] !== P[1] && P[1] !== P[2] && P[0] !== P[2] && (s.min || 0) < 75) Q.push(['who', '감독님 다음 골 누가 넣어요?', P, null], ['who2', '감독님 오늘 제일 믿는 선수는요?', P, null]);
    Q.push(['num', '감독님 등번호 고르면 몇 번이요?', ['7번', '9번', '10번'], ['역시 멋을 아시네', '공격수 하셨어야', '에이스 번호네 ㄷㄷ']], ['snack', '감독님 경기 날 뭐 드세요?', ['커피만 마신다', '밥 든든히', '긴장해서 못 먹음'], ['카페인으로 버티시는구나', '역시 밥심이지', '저희도 못 먹어요 ㅠㅠ']], ['song', '감독님 우리 응원가 다 아세요?', ['다 외웠다', '후렴만 안다', '알려 줘'], ['진짜 팬이시네 ㄷㄷ', 'ㅋㅋㅋ 솔직하시다', '오늘 가르쳐 드릴게요']], ['luck', '감독님도 징크스 있어요?', ['같은 넥타이', '왼발부터 입장', '그런 거 없다'], ['넥타이 못 바꾸시겠네 ㅋㅋ', '저도 왼발부터요!!', '실력으로 하시는구나']], ['cele', '골 넣으면 감독님은 뭐 하세요?', ['뛰어나간다', '코치를 안는다', '안 웃는 척'], ['카메라에 다 잡혀요 ㅋㅋ', '코치님 갈비뼈 조심', 'ㅋㅋㅋ 다 티 나요']], ['fan', '저희 채팅 진짜 보세요?', ['다 보고 있다', '골 때만 본다', '몰래 본다'], ['헐 맞춤법 조심해야지', '골 때 제일 시끄러운데 ㅋㅋ', '들켰다 ㅋㅋㅋ']]);
    if (l >= 0) Q.push(['night', '감독님 이기면 오늘 뭐 해요?', ['바로 잔다', '경기 다시 본다', '맛있는 거 먹는다'], ['푹 쉬세요 감독님', '와 진짜 감독님이시네', '저희도 불러 주세요 ㅋㅋ']]); if (l < 0) Q.push(['calm', '감독님 지금 심장 몇이에요?', ['차분하다', '많이 뛴다', '안 재 봤다'], ['저희만 난리였네', '저희랑 똑같네요 ㅠㅠ', '재면 큰일 나요 ㅋㅋ']]); return Q; }
  function ask(C, D, A) { var o = store(C), Q = questions(C), F = Q.filter(function (q) { return o.used.indexOf(q[0]) < 0; }), q = rnd(F.length ? F : Q.slice(0, 3)), w = A.pick('jjin') || A.pick('crowd'); if (!w) return; if (A.countAsk) A.countAsk(); o.used.push(q[0]); if (o.used.length > 7) o.used.splice(0, o.used.length - 7); save(); D.nq++; D.qAt = Date.now() + ri(900000, 1300000);
    A.say(w, q[1], 200); open(C, D, 'q', 26000, { t: q[1].replace(/^감독님 /, ''), a: q[2], n: w.nick }); D.cur.q = q; D.cur.w = w; }
  function answer(C, D, A, i) { var c = D.cur, a = c.q[2][i]; if (a == null) return false; var o = store(C); close(C, D); A.me(a); D.ans = { id: c.q[0], a: a, w: c.w.nick, us: C.snap.us || 0 };
    if (/^who/.test(c.q[0])) { A.say(c.w, rnd(['{p} 저장했습니다', '{p} 믿어 볼게요', '오 {p} 저도요', '감독님이 {p} 찍었다']).replace('{p}', a), 1300); lines(A, [a + ' 부담되겠다 ㅋㅋ', a + ' 듣고 있지?', a + ' 가자!!', '감독님 눈은 정확하지'], 2, 2500, c.w.nick); }
    else { A.say(c.w, c.q[3][i], 1400); lines(A, ['ㅋㅋㅋㅋ', '감독님 답 빠르시다', '감독님 귀여우시네 ㅋㅋ', '오 몰랐던 사실', '메모했다'], 1, 2900, c.w.nick); }
    o.say = { t: a, k: c.q[0], w: c.w.nick, m: C.id }; save(); return true; }

  // ---- 한 줄 고르기 ----
  function pickRows(C) { var out = []; for (var i = (C.msgs || []).length - 1; i >= 0 && out.length < 3; i--) { var m = C.msgs[i]; if (!m.who || m.who.staff || m.sys || m.don || m.sub || m.dq || m.who.per === 'rival' || out.some(function (o) { return o.w === m.who; })) continue; var t = String(m.html).replace(/<[^>]*>/g, '').replace(/&\w+;|&#\d+;/g, '').trim(); if (t.length < 2) continue; out.push({ w: m.who, m: m, t: t }); } return out; }
  function pickAct(C, D, A, k, i) { var c = D.cur, r = c && c.rows && c.rows[i], o = store(C); if (!r) return false;
    if (k === 'p') { open(C, D, 'pick2', 9000, { n: r.w.nick, t: r.t.slice(0, 24) }); D.cur.rows = [r]; return true; } D.pick++; close(C, D); o.pal = { n: r.w.nick, w: k, m: C.id }; save();
    if (k === 'h') { A.wave('❤️ 감독님이 ' + r.w.nick + '님 말을 좋아합니다', 200); A.say(r.w, rnd(['헐 감독님이 저를요?', '감독님 하트 받았다!!!', '캡처했다 진짜', '오늘 잠 못 잔다', '엄마 나 하트 받았어']), 1500); lines(A, ['부럽다', '나도 하트 주세요', r.w.nick + '님 축하해요 ㅋㅋ', '와 성덕'], 2, 2600, r.w.nick); }
    else if (k === 'r') { A.me('@' + r.w.nick + ' ' + (/\?$/.test(r.t) ? rnd(['좋은 질문이다', '끝나고 알려 줄게']) : /제발|한 골|떨|ㅠ|하나만/.test(r.t) ? rnd(['같이 기다려 보자', '나도 같은 마음이다']) : rnd(['잘 보고 있다', '고맙다 오늘도', '그 말 마음에 든다']))); A.say(r.w, rnd(['감독님이 답장을 ㅠㅠ', '저 지금 손 떨려요', '가문의 영광입니다', '감독님 사랑합니다!!']), 1500); lines(A, ['답장 실화냐', '나도 불러 주세요', 'ㄷㄷㄷ 답장'], 1, 2800, r.w.nick); }
    else { A.sys('📌 ' + r.w.nick + ' · ' + r.t.slice(0, 26), 200); A.say(r.w, rnd(['제 말이 고정됐어요??', '평생 고정해 주세요', '이거 액자 해야지']), 1500); lines(A, ['고정 축하 ㅋㅋㅋ', '명언 인정', '나도 고정 가고 싶다'], 2, 2600, r.w.nick); } return true; }

  // ---- 마이크 ----
  function micLines(C) { var s = C.snap || {}, L = [], us = C.ctx.cs, os = C.ctx.os, g = (s.us || 0) - (s.ts || 0), b = s.best;
    if (s.min) L.push('지금 ' + s.min + '분 지나고 있습니다', '전광판 시계는 ' + s.min + '분입니다'); L.push('점수는 ' + (s.us || 0) + ' 대 ' + (s.ts || 0) + (g > 0 ? ' 우리가 앞섭니다' : g < 0 ? ' 아직 포기 못 합니다' : ' 팽팽합니다'));
    if (s.shOK && s.oshOK) L.push('슈팅은 우리 ' + s.sh + '개, 상대 ' + s.osh + '개'); if (s.poss > 0 && s.poss < 100) L.push('공은 우리가 ' + Math.round(s.poss) + '퍼센트 갖고 있습니다'); if (b && b.rating) L.push('지금 제일 빛나는 건 ' + last(b.name) + '입니다', last(b.name) + ' 평점 ' + (+b.rating).toFixed(1) + '입니다'); if (s.g && s.scorerOK) L.push('아까 ' + s.g + ' 골 장면 아직도 떨립니다');
    L.push('저 지금 목소리 떨리는 거 들리시죠', '제 인생 첫 중계입니다', '아 물 한 모금만 마실게요'); return L.filter(function (t) { return t.length <= 27; }); }
  function micStart(C, D, A) { var w = shuffle((C.roster || []).filter(function (r) { return r.reg && !r.staff; }))[0] || A.pick('jjin'); if (!w) return false; D.mic++; open(C, D, 'mic', 62000, { n: w.nick }); D.cur.w = w; D.cur.next = Date.now() + 7000; D.cur.said = {}; A.me(w.nick + '님 마이크 받으세요'); A.sys('🎤 ' + w.nick + '님이 1분 동안 중계합니다', 600); A.say(w, '🎤 네?! 제가요? 아아 마이크 테스트', 1700); lines(A, ['ㅋㅋㅋㅋㅋ 떨고 있다', '목소리 좋은데?', '오 데뷔다', '잘한다 잘한다'], 2, 3600, w.nick); return true; }
  function micStep(C, D, A, now) { var c = D.cur; if (now < c.next || c.until - now < 4000) return; c.next = now + ri(8000, 10500); var L = micLines(C).filter(function (t) { return !c.said[t.replace(/\d+/g, '')]; }); if (!L.length) return; var t = rnd(L); c.said[t.replace(/\d+/g, '')] = 1; A.say(c.w, '🎤 ' + t, 0); }
  function micEnd(C, D, A, cut) { var w = D.cur.w; close(C, D); A.say(w, cut ? rnd(['🎤 벌써요? ㅋㅋㅋ 넘깁니다', '🎤 아 이제 재밌어지는데']) : rnd(['🎤 이상 저였습니다 감사합니다', '🎤 1분이 이렇게 길 줄이야']), 300); lines(A, cut ? ['ㅋㅋㅋㅋ 마이크 뺏김', '수고했어 ㅋㅋ', '감독님 단호하시다'] : ['짝짝짝', '잘했다 진짜', '다음에 또 해 줘', '해설위원 데뷔 축하'], 2, 1500, w.nick); }

  // ---- 하프타임 퀴즈: only what Yagobi's own record says ----
  function quizQ(C) { var d = data(), L = [], R = (d.recent || []).filter(function (g) { return g && g.opp && g.gf != null && g.ga != null; }), sq = (d.squad || []).filter(function (p) { return p && p.name; }), all = []; try { all = (Y.lgAll && Y.lgAll(d)) || []; } catch (e) { }
    function near(n) { return [n, n + ri(1, 3), n > 3 ? n - ri(1, 3) : n + ri(4, 6)]; }
    function names(P, key, q, id) { P = P.filter(function (p) { return last(p.n || p.name).length <= 10; }).sort(function (a, b) { return (+b[key] || 0) - (+a[key] || 0); }); if (P.length < 4 || !(+P[0][key] > +P[1][key])) return; var a = last(P[0].n || P[0].name), o = P.slice(1, 5).map(function (p) { return last(p.n || p.name); }).filter(function (x, i, l) { return x !== a && l.indexOf(x) === i; }); if (o.length >= 2) L.push([id, q, a, shuffle(o).slice(0, 2)]); }
    names(sq, 'goals', '이번 시즌 우리 팀 최다 골은?', 'sg'); names(sq, 'assists', '이번 시즌 우리 팀 최다 도움은?', 'sa'); if (all.length >= 6 && all.some(function (p) { return p.seasons && p.seasons.length > 1; })) { names(all, 'goals', '우리 기록에서 통산 골 1위는?', 'tg'); names(all, 'apps', '우리 기록에서 최다 출장은?', 'ta'); }
    if (R.length >= 5) { var g = R[0], w = R.slice(0, 5).filter(function (x) { return +x.gf > +x.ga; }).length; if (String(g.opp).length <= 10) L.push(['lg', '지난 ' + g.opp + '전 우리 몇 골 넣었지?', String(+g.gf), [String(+g.gf + 1), +g.gf > 0 ? String(+g.gf - 1) : '2']]); L.push(['w5', '최근 다섯 경기 몇 번 이겼지?', w + '번', shuffle([0, 1, 2, 3, 4, 5].filter(function (x) { return x !== w && Math.abs(x - w) <= 2; })).slice(0, 2).map(function (x) { return x + '번'; })]); }
    all.filter(function (p) { return p.gone && !p.gone.loan && p.goals >= 15 && last(p.n).length <= 10; }).slice(0, 8).forEach(function (p) { var n = near(p.goals); L.push(['x' + p.n, j(last(p.n), '이', '가') + ' 우리 팀에서 넣은 골은?', n[0] + '골', [n[1] + '골', n[2] + '골']]); }); return L; }
  function quizStart(C, D, A) { var o = store(C), L = quizQ(C), F = L.filter(function (q) { return o.used.indexOf('z' + q[0]) < 0; }), q = rnd(F.length ? F : L); if (!q) { D.quiz = 3; return; } if (A.countAsk) A.countAsk(); o.used.push('z' + q[0]); if (o.used.length > 12) o.used.splice(0, o.used.length - 12); var a = shuffle([q[2]].concat(q[3])); D.room.quiz = D.quiz = 2; open(C, D, 'quiz', 600000, { t: q[1], a: a, wait: 1, key: Date.now() }); D.cur.right = a.indexOf(q[2]); keep(D); }
  function quizSeen(C, D, A) { var c = D.cur; if (!c || c.m !== 'quiz' || !c.d.wait) return false; c.d.wait = 0; c.until = Date.now() + 20000; var n = 40 + ri(0, 160), r = 0.34 + Math.random() * 0.4, v = [0, 0, 0]; v[c.right] = Math.round(n * r); var l = n - v[c.right], x = [0, 1, 2].filter(function (i) { return i !== c.right; }); v[x[0]] = Math.round(l * (0.3 + Math.random() * 0.4)); v[x[1]] = l - v[x[0]]; c.v = v; keep(D); A.sys('❓ 하프타임 퀴즈 · ' + c.d.t, 100); lines(A, ['아 이거 아는데', '찍는다', '감독님은 아시겠지', '검색 금지!!', '1번 같은데', '기억이 안 나 ㅋㅋ'], 2, 2600); put(C, D); return true; }
  function quizEnd(C, D, A, i) {
    var c = D.cur, o = store(C), a = c.d.a[c.right];
    // An unseen quiz can expire or be closed before the chat has voted.
    if (i == null || !c.v) { close(C, D); if (!c.d.wait) A.sys('❓ 정답은 ' + a, 100); return; }
    var me = i === c.right, t = c.v.indexOf(Math.max.apply(null, c.v)), ch = t === c.right, tot = c.v[0] + c.v[1] + c.v[2];
    if (me && !ch) o.qw = (o.qw || 0) + 1; else if (!me && ch) o.ql = (o.ql || 0) + 1; open(C, D, 'res', 8000, { t: '정답 ' + a, s: me ? '맞혔어요' : '아쉬워요', w: o.qw || 0, l: o.ql || 0 }); keep(D); A.me(c.d.a[i]); A.sys('❓ 정답 ' + a + ' · 채팅 ' + Math.round(c.v[c.right] / tot * 100) + '%가 맞힘 · 감독 ' + (o.qw || 0) + ' 대 채팅 ' + (o.ql || 0), 1200); lines(A, me ? (ch ? ['감독님도 우리도 정답', '이건 다 알지', '쉬웠다 ㅋㅋ'] : ['감독님만 아셨네 ㄷㄷ', '역시 감독님', '우리가 졌다 ㅋㅋㅋ']) : ch ? ['우리가 이겼다!!!', '감독님 그걸 모르세요? ㅋㅋㅋ', '오늘은 팬들 승'] : ['아무도 모름 ㅋㅋㅋㅋ', '다 같이 틀렸다', '공부하고 옵시다'], 3, 2600); }

  // ---- 직접 쓰기 ----
  var SAY = { q: ['저요!!', 'ㅇㅇ 맞아요', '저는 찬성이요', '감독님이 물어보셨다', '음 어려운데요 ㅋㅋ'], thx: ['우리가 더 고맙죠', '감독님 최고', '이 맛에 응원한다', '감동이다 ㅠㅠ'], go: ['가자!!!', '갑시다!!', '감독님 믿습니다', '소리 질러!!'], name: ['{p} 듣고 있나', '{p} 파이팅', '감독님이 {p} 부르셨다', '{p} 가자!!'], laugh: ['ㅋㅋㅋㅋㅋ', '감독님 웃기시네 ㅋㅋ', '아 배 아파'], sad: ['괜찮아요 감독님', '저희가 있잖아요', '같이 버팁시다'], any: ['감독님 등장 ㄷㄷ', '감독님이다!!', '네 감독님!', '캡처했다', '오늘 텐션 좋으시네', '감독님 말씀 접수'] };
  function sayKind(t) { return /[?？]\s*$/.test(t) ? 'q' : /고맙|감사|고마/.test(t) ? 'thx' : /ㅋㅋ|ㅎㅎ/.test(t) ? 'laugh' : /가자|이기|할 수|파이팅|화이팅|가즈아|한 골/.test(t) ? 'go' : /미안|아쉽|ㅠ|힘들|졌/.test(t) ? 'sad' : 'any'; }
  function typed(C, D, A, tx) { tx = String(tx || '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, 40); if (!tx || Date.now() < D.typeAt || D.type >= 12) return false; D.type++; D.typeAt = Date.now() + 8000; A.me(tx); A.hype(0.12); var p = men(C).map(function (m) { return last(m.name); }).filter(function (n) { return n.length > 1 && tx.indexOf(n) >= 0; })[0], k = sayKind(tx), L = SAY[k].concat(p ? SAY.name.map(function (t) { return t.replace('{p}', p); }) : []), mid = C.id;
    var self = function (n, ms) { lines(A, L.concat(L.length < 5 ? SAY.any : []), n, ms); }; if (!A.ai || !A.ai(tx, function (o) { if (!C || C.id !== mid || C.over) return; if (o && o.length) o.slice(0, 3).forEach(function (t, i) { var w = A.pick(i % 2 ? 'crowd' : 'jjin'); if (w) A.say(w, t, 200 + i * ri(900, 1500)); }); else self(2, 300); })) self(3, 1100); else self(1, 1100); put(C, D); return true; }

  // ---- presses and the clock ----
  function act(C, k, A, at) {
    var D = day(C), p = String(k).split(':'), c = D.cur;
    if (!at && (D.off || C.over || C.so)) return false;
    if (/^(mash|seen|z)$/.test(p[1])) {
      if (!c || (at || Date.now()) > c.until || (p[3] && +p[3] !== (c.m === 'mash' ? c.until : c.d?.key))) return false;
    }
    if (p[1] === 'mash') {
      if (c.m !== 'mash' || C.prev?.fanGoals?.['us' + c.g]?.cut) return false;
      var n = Math.min(90, Math.floor(+p[2] || 0));
      if (n > (c.d.n || 0)) {
        c.d.n = D.room.goals[c.g] = n;
        c.d.start = c.d.start || +p[4] || Date.now();
        D.best = Math.max(D.best, n);
        ST.o.best = Math.max(ST.o.best || 0, n);
        keep(D);   // cumulative batches from the overlay, not one write per click
      }
      return true;
    }
    if (p[1] === 'a') return c && c.m === 'q' ? answer(C, D, A, +p[2]) : false;
    if (p[1] === 'seen') return quizSeen(C, D, A);
    if (p[1] === 'z') { if (c.m !== 'quiz' || !/^[012]$/.test(p[2])) return false; if (c.d.wait && (!p[3] || !quizSeen(C, D, A))) return false; quizEnd(C, D, A, +p[2]); return true; }
    if (p[1] === 'pick') { if (c || D.pick >= 6) return false; var R = pickRows(C); if (!R.length) return false; open(C, D, 'pick', 9000, { r: R.map(function (r) { return [r.w.nick, r.t.slice(0, 24)]; }) }); D.cur.rows = R; return true; }
    if (/^[phrn]$/.test(p[1])) return c && /^pick/.test(c.m) ? pickAct(C, D, A, p[1], +p[2] || 0) : false;
    if (p[1] === 'mic') { if (c || D.mic >= 2) return false; return micStart(C, D, A); }
    if (p[1] === 'more') { if (!c || c.m !== 'mic' || c.more) return false; c.more = 1; c.until += 30000; c.d = { n: c.d.n, more: 1 }; A.me('계속해요'); A.say(c.w, '🎤 감독님이 더 하래요!!', 1200); put(C, D); return true; }
    if (p[1] === 'cut') { if (!c || c.m !== 'mic') return false; micEnd(C, D, A, 1); return true; }
    if (p[1] === 'x') { if (!c) return false; if (c.m === 'quiz') quizEnd(C, D, A, null); else close(C, D); return true; }
    if (p[1] === 'say') return typed(C, D, A, p.slice(2).join(':')); return false; }
  function tick(C, A, goalA) {
    var D = day(C), s = C.snap, now = Date.now(), c = D.cur, end = C.over || C.so;
    // A press can land between leaders. Only replay the last command for the
    // exact burst or quiz, never a previous goal, a typed line or an old vote.
    if (c && (c.m === 'mash' || c.m === 'quiz') && (!D.last || now - D.last > 1800 || end)) {
      try {
        var cmd = JSON.parse(localStorage.getItem('yagobi.ovplay'));
        if (cmd && cmd.at <= now && now - cmd.at < 8000 && /^j:(mash|seen|z):\d+:\d+/.test(cmd.k)) act(C, cmd.k, A, cmd.at);
      } catch (e) { }
    }
    D.last = now;
    if (!end && !s?.scoreOK) return;
    // A brief dip can recover. The confirmed cut, or the final score, is decisive.
    if (end || (D.us != null && s.us < D.us) || D.rev !== (C.prev?.varRev || 0)) {
      Object.keys(D.room.goals).forEach(function (k) {
        var g = C.prev?.fanGoals?.['us' + k];
        if (g?.cut || (s?.scoreOK && +k > s.us && (end || !g))) cancel(C, +k);
      });
    }
    D.rev = C.prev?.varRev || 0;
    if (end) { if (!D.off) { D.off = 1; close(C, D); } return; }
    D.off = 0; c = D.cur;
    if (D.us == null) D.us = s.us;
    if (s.us < D.us) { D.us = s.us; if (c && c.m === 'mash') { close(C, D); c = null; } }
    if (s.us > D.us) { var gr = C.prev && C.prev.fanGoals && C.prev.fanGoals['us' + s.us]; if (gr && !gr.row && !gr.cut) { D.gw = D.gw || now; if (now - D.gw < 9000) return; } D.gw = 0; if (gr?.cut) return; D.us = s.us; if (gr?.dip) return;   // after the goal's own row, never before it
      if (c && c.m === 'mic') c.until += 9000; else { D.cur = null; open(C, D, 'mash', 9500, { best: store(C).best || 0 }); D.cur.g = s.us; keep(D); } return; }
    if (c && now > c.until) { if (c.m === 'mash') mashEnd(C, D, goalA); else if (c.m === 'mic') micEnd(C, D, A, 0); else if (c.m === 'quiz') quizEnd(C, D, A, null); else close(C, D); return; }
    if (c && c.m === 'mic') return micStep(C, D, A, now);
    if (c) return put(C, D); var ht = C.seen && C.seen.half, busy = now < (C.bigTo || 0) || now < (C.hush || 0);
    if (!D.kick && (s.min || 0) >= 1 && (s.min || 0) < 20) { D.kick = 1; memory(C, D, A); }
    if (!D.quiz && ht && (s.min || 0) >= 44 && (s.min || 0) <= 56 && !busy) { if (!A.ask || A.ask('bar')) quizStart(C, D, A); else put(C, D); return; }
    if (D.nq < 2 && now > D.qAt && !busy && !s.paused && (s.min || 0) >= 8 && (s.min || 0) <= 82 && (!A.ask || A.ask('bar'))) { ask(C, D, A); return; } put(C, D);
  }
  // the fan he spoke to and what he answered come back once in the next match
  function memory(C, D, A) { var o = store(C), t = 26000; if (o.pal && o.pal.m !== C.id && !o.pal.told) { var w = A.byNick(o.pal.n); if (w) { o.pal.told = 1; A.say(w, rnd(o.pal.w === 'h' ? ['지난번에 감독님 하트 받은 사람입니다', '하트 받은 뒤로 매일 옵니다'] : o.pal.w === 'r' ? ['지난번 답장 액자에 넣었습니다', '감독님 저 기억하세요? 답장 받은 사람'] : ['지난번에 고정됐던 그 사람입니다', '고정 한 번 더 노려 봅니다']), t); t += 11000; } }
    if (o.say && o.say.m !== C.id && !o.say.told && Math.random() < 0.8) { o.say.told = 1; var L = { num: '감독님 지난번에 ' + o.say.t + ' 고르셨죠', snack: '감독님 오늘은 뭐 좀 드셨어요?', song: '감독님 응원가 연습하셨어요? ㅋㅋ', luck: '감독님 오늘도 징크스 챙기셨죠', cele: '오늘도 감독님 세리머니 기대합니다', fan: '감독님 오늘도 보고 계시죠?', night: '감독님 지난번엔 잘 쉬셨어요?', calm: '감독님 오늘 심장은 괜찮으세요?' }, x = /^who/.test(o.say.k) ? '지난번 감독님 픽 ' + o.say.t + ' 기억합니다' : L[o.say.k], v = A.byNick(o.say.w) || A.pick('jjin'); if (x && v) A.say(v, x, t); } save(); }
  // our goal: the player the manager named
  function goal(C, A, who) { var D = day(C), a = D.ans; if (!a || a.hit || !/^who/.test(a.id) || !who || last(who) !== a.a) return false; a.hit = 1; var w = A.byNick(a.w) || A.pick('jjin'); if (w) A.say(w, rnd(['감독님이 {p} 찍으셨잖아 ㄷㄷ', '감독님 {p} 맞히셨다!!!', '{p} 감독님 말대로 됐다']).replace('{p}', a.a), 300); lines(A, ['감독님 예언자세요?', 'ㄷㄷㄷ 소름', '감독님 로또 번호 좀'], 2, 1500, a.w); return true; }
  Y.fcJoin = { act: act, tick: tick, cancel: cancel, busy: busy, goal: goal, mashText: mashText, _quiz: quizQ, _q: questions, _day: day, _store: store, _kind: sayKind };
})();
