/* mod-fcplay.js — chat-play-v1 (jacob 12-23 '여기 내가 더 클릭하거나 글쓰거나해서 상호작용하게할수있나 재미있게', card 'A와 C 먼저')
   The manager plays in the fan chat with one press (no typing, nothing is sent to FM, no coins):
     A  say buttons: four lines that fit the match now; a praised player gets the whole chat chanting his name
     C  a poll opened by the manager (mod-fcplus.js 'mpoll', two a match) and one pledge a match, settled at full time by facts
        (the result, a clean sheet, one more goal); the regulars bring it up in the first minute of the next match
   Runs in the window that leads the chat. What the row may show is written to 'yagobi.fcplay'; a press comes back as 'yagobi.ovplay'
   (mod-chatsay.js draws the row in the chat over the game). Per career: 'yagobi.fcplay.<save>' = { id, pl: {t, kept}, pr, np, nk }. */
(function () {
  var Y = window.YG; if (!Y || Y.fcPlay) return;
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function last(n) { var p = String(n || '').trim().split(/\s+/); return p[p.length - 1] || ''; }
  var ST = null, M = null, GAP = 15000, MAX = 12;
  function store(C) { var fk = C && C.ctx && C.ctx.fk, k = 'yagobi.fcplay.' + (fk ? String(fk).slice(15) : '_'); if (ST && ST.k === k) return ST.o; var o = null; try { o = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { }
    if (!o || typeof o !== 'object') o = { id: '', pl: null, pr: '', np: 0, nk: 0 }; ST = { k: k, o: o }; return o; }
  function save() { if (!ST) return; try { if (Y.saveJson) Y.saveJson(ST.k, ST.o); else localStorage.setItem(ST.k, JSON.stringify(ST.o)); } catch (e) { } }
  function day(C) { if (!M || M.id !== C.id) M = { id: C.id, n: 0, at: 0, said: {}, pl: null, pr: '', mp: 0, kick: 0, end: 0, sig: '' }; return M; }
  function scorers(C) { try { var d = (Y.state && Y.state.data) || {}, S = Y.state.mcS || (Y.mcStore && Y.mcStore(d)), ev = (S && S.live && S.live.id === C.id && S.live.ev) || [], mh = !!(C.snap && C.snap.mh);
    return ev.filter(function (e) { return e && e.k === 'goal' && !!e.home === mh && e.who && !e.og; }).map(function (e) { return last(e.who); }); } catch (e) { return []; } }
  // who a praise goes to: our latest named scorer, else the best rating on the pitch (6.8 and up), else nobody
  function star(C) { var sc = scorers(C); if (sc.length) return sc[sc.length - 1];
    var R = ((C.snap && C.snap.men) || []).filter(function (p) { return p && p.name && p.rating >= 6.8 && !p._gone; }).sort(function (a, b) { return b.rating - a.rating; }); return R.length ? last(R[0].name) : ''; }
  function lead(C) { var s = C.snap || {}; return s.scoreOK ? (s.us || 0) - (s.ts || 0) : null; }
  function s0(C) { return C.snap || {}; }
  function buttons(C) {
    var p = star(C), l = lead(C), B = [];
    if (p) B.push({ k: 'pr', t: p + ' 잘했다', s: p, i: '👏' });   // t = what the manager says, s = the short word on the button
    B.push({ k: 'go', t: l == null ? '끝까지 가자' : l > 0 ? '한 골 더 가자' : l === 0 ? '한 골만 넣자' : '아직 안 끝났다', s: l == null ? '끝까지!' : l > 0 ? '한 골 더!' : l === 0 ? '한 골만!' : '안 끝났다', i: '🔥' });
    // chat-now-v1: a big lead or a hard day has its own words
    if (l >= 3) { B[B.length - 1] = { k: 'go', t: '봐주지 말자', s: '더 넣자', i: '🔥' }; B.push((s0(C).min || 0) < 80 ? { k: 'be', t: '벤치도 다 뛰어 보자', s: '벤치도!', i: '👟' } : { k: 'be', t: '오늘을 즐기자', s: '즐기자', i: '🎉' }); }
    else if (l != null && l <= -3) { B[B.length - 1] = { k: 'go', t: '한 골이라도 넣고 가자', s: '한 골만!', i: '🔥' }; B.push({ k: 'fo', t: '고개 들자', s: '고개 들자', i: '💪' }); }
    else B.push({ k: 'fo', t: '끝까지 집중하자', s: '집중하자', i: '🧘' }); B.push({ k: 'th', t: '응원 고맙습니다', s: '고마워요', i: '🙏' });
    return B;
  }
  var RE = {
    pr: ['감독님이 직접 칭찬 ㄷㄷ', '{p} 오늘 주인공 맞다', '{p} 듣고 있나 감독님 칭찬이다', '감독님 칭찬 받으면 더 뛴다', '{p} 이름 한 번 더 외치자', '감독님 눈에도 {p} 보인다'],
    goU: ['감독님도 한 골 더 원하신다', '한 골 더 가자!!', '감독님 욕심 좋다 ㅋㅋ', '한 골 더 보고 싶다'],
    goB: ['감독님 욕심 끝이 없다 ㅋㅋ', '봐주지 말자 접수', '감독님 오늘 무섭다 ㅋㅋㅋ', '더 넣으라는 말이지 이거', '감독님도 아직 배고프시네', '상대 팀 못 듣게 해라 ㅋㅋ'],
    be: ['감독님 말씀에 벤치가 일어났다', '후보 선수들 몸 푸는 거 봐', '오늘은 다 같이 뛰는 날', '벤치 표정 밝아졌다', '교체 선수 이름도 불러 주자', '벤치도 골 맛 보자'],
    beE: ['감독님도 웃고 계시네', '즐기라는 말씀 접수', '오늘은 노래 부르며 끝내자', '감독님이 즐기라면 즐겨야지'],
    goX: ['한 골 넣으면 이 방 뒤집어진다', '감독님이랑 끝까지 본다', '한 골 보고 가자 진짜', '그 한 골 같이 기다린다'],
    foX: ['고개 들었다', '감독님 말에 울컥했다', '선수들도 들었으면 좋겠다', '우리도 고개 들자'],
    goD: ['감독님 말대로 한 골만', '한 골이면 된다 가자', '한 골만 들어가면 된다'],
    goL: ['감독님이 안 끝났다잖아', '끝까지 간다', '감독님 믿고 끝까지 본다'],
    go: ['끝까지 가자', '감독님이랑 끝까지 본다'],
    fo: ['집중 집중', '감독님 말씀대로 끝까지', '채팅도 집중 모드 ㅋㅋ', '마지막까지 본다'],
    th: ['감독님이 고맙대 ㅠㅠ', '우리가 더 고맙죠', '이 맛에 응원한다', '감독님 팬서비스 최고', '오늘 응원한 보람 있다'],
    poll: ['감독님이 직접 투표 열었다', '감독님 투표는 참여해야지', '투표 ㄱㄱ'],
    pl: ['공약 캡처했다 감독님', '기억합니다 감독님', '감독님 공약 나왔다 ㄷㄷ', '지키면 박수 칩니다', '공약 저장 완료'],
    kept: ['공약 지키는 감독님 ㄷㄷ', '말한 대로 됐다 인정', '감독님 약속은 믿을 만하다', '공약 지켰다 박수'],
    miss: ['공약은 다음에 꼭 ㅋㅋ', '다음 경기에 다시 걸어 주세요', '공약 캡처해 둔 사람 손 ㅋㅋ', '다음엔 지키는 걸로 ㅋㅋ'],
    memK: ['지난 경기 공약 지키셨죠 감독님 인정', '지난번 공약 지키신 거 기억해요', '공약 지키는 감독님 오늘도 믿는다'],
    memM: ['지난 공약은 아쉬웠지만 오늘 다시 가요', '감독님 오늘은 공약 지켜 주실 거죠 ㅋㅋ', '지난 공약 기억하고 있어요 감독님 ㅋㅋ'],
    memP: ['지난 경기에 감독님이 {p} 칭찬하셨는데 오늘도 기대', '{p} 지난번에 감독님 칭찬 받았지', '감독님이 칭찬한 {p} 오늘도 보자']
  };
  function fans(C, A, key, x, n, ms) {
    var D = day(C), pool = (RE[key] || []).filter(function (t) { return !D.said[key + t]; }), not = '';
    for (var i = 0; i < n && pool.length; i++) { var t = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], w = A.pick(i % 2 ? 'crowd' : 'jjin', not) || A.pick('crowd', not); if (!w) continue; not = w.nick; D.said[key + t] = 1;
      A.say(w, t.replace(/\{p\}/g, (x && x.p) || ''), (ms || 1300) + i * (1400 + Math.random() * 1200)); }
  }
  function openPoll(C) { return (C.msgs || []).some(function (x) { return x.px && x.px.c === 'poll' && x.px.open; }); }
  // what the pledge would be now: only something full time can check
  function pledge(C) { var s = C.snap || {}, l = lead(C); if (l == null || l <= 0) return { k: 'w', t: '오늘 꼭 이긴다' }; if (!(s.ts > 0)) return { k: 'cs', t: '무실점으로 끝낸다' }; return { k: 'g', t: '한 골 더 넣는다', u0: s.us || 0 }; }

  function act(C, FC, k, A) {
    var D = day(C), s = C.snap || {}, now = Date.now(); if (C.over || C.so || D.end) return false;
    if (now - D.at < GAP || D.n >= MAX) return false;
    if (k === 'poll') { if (!A.canPoll || D.mp >= 2 || openPoll(C) || !A.poll()) return false; D.mp++; D.n++; D.at = now; A.me('투표 하나 열게요'); fans(C, A, 'poll', null, 1, 4200); put(C, A); return true; }
    if (k === 'pl') { if (D.pl || (s.min || 0) >= 80) return false; var p0 = pledge(C); D.pl = { k: p0.k, t: p0.t, u0: p0.u0 || 0, m: s.min || 0 }; D.n++; D.at = now;
      A.me('공약 겁니다. ' + p0.t); A.sys('🤝 감독 공약 · ' + p0.t, 700); fans(C, A, 'pl', null, 3, 1800); A.hype(0.15); put(C, A); return true; }
    var b = buttons(C).filter(function (x) { return x.k === k; })[0]; if (!b) return false; D.n++; D.at = now; A.me(b.t + (k === 'pr' ? '!' : ''));
    if (k === 'pr') { var p = star(C); D.pr = p; if (!A.chant(p)) A.wave('👏 ' + p + '! ' + p + '! × ' + (24 + Math.floor(Math.random() * 40)), 1100); fans(C, A, 'pr', { p: p }, 3, 1900); A.hype(0.2); }
    else if (k === 'go') { var l = lead(C); fans(C, A, l == null ? 'go' : l >= 3 ? 'goB' : l <= -3 ? 'goX' : l > 0 ? 'goU' : l === 0 ? 'goD' : 'goL', null, 2); A.hype(0.12); }
    else { fans(C, A, k === 'be' && (s0(C).min || 0) >= 80 ? 'beE' : k === 'fo' && lead(C) <= -3 && lead(C) != null ? 'foX' : k, null, 2); A.hype(0.08); }
    put(C, A); return true;
  }
  // the row of the chat over the game reads this; written only when something in it changed (and once a minute as a sign of life)
  function put(C, A) {
    var D = day(C), s = C.snap || {}, off = !!(C.over || C.so || D.end), o = off ? { off: 1 } : { b: buttons(C), poll: A.canPoll && D.mp < 2 && (s.min || 0) < 86 && !openPoll(C) ? 1 : 0, pl: D.pl ? D.pl.t : '', plOk: !D.pl && (s.min || 0) < 80 ? 1 : 0, cd: D.at + GAP, left: MAX - D.n };
    var sig = JSON.stringify(o) + Math.floor(Date.now() / 60000); if (sig === D.sig) return; D.sig = sig; o.id = C.id; o.at = Date.now();
    try { if (Y.saveJson) Y.saveJson('yagobi.fcplay', o); else localStorage.setItem('yagobi.fcplay', JSON.stringify(o)); } catch (e) { }
  }
  // the first minute: last match's pledge and the praised player come back once
  function kick(C, FC, A) {
    var D = day(C); if (D.kick) return; D.kick = 1; var o = store(C); if (!o.id || o.id === C.id) return;
    var regs = (C.roster || []).filter(function (w) { return w && w.reg && !w.staff; }), w1 = regs.length ? rnd(regs) : A.pick('jjin'), t = 15000;
    if (o.pl && !o.pl.told && w1) { o.pl.told = 1; A.say(w1, rnd(o.pl.kept ? RE.memK : RE.memM), t); t += 9000; }
    if (o.pr && !o.prTold && ((C.snap && C.snap.men) || []).some(function (m) { return m && m.name && last(m.name) === o.pr; })) { o.prTold = 1; var w2 = A.pick('jjin', w1 && w1.nick) || A.pick('crowd', w1 && w1.nick); if (w2) A.say(w2, rnd(RE.memP).replace(/\{p\}/g, o.pr), t); }
    save();
  }
  function tick(C, FC, A) { var D = day(C), s = C.snap || {}; if (!D.kick && !C.over && (s.min || 0) < 20) kick(C, FC, A); put(C, A); }
  function end(C, FC, k, A) {
    var D = day(C); if (D.end) return; var s = C.snap || {}, o = store(C), r = k === 'ftW' ? 'W' : k === 'ftL' ? 'L' : 'D', pl = D.pl;
    if (pl) { var kept = pl.k === 'w' ? r === 'W' : pl.k === 'cs' ? !!s.scoreOK && !(s.ts > 0) : !!s.scoreOK && (s.us || 0) > pl.u0;
      A.sys('🤝 감독 공약 “' + pl.t + '” · ' + (kept ? '지켰어요 ✓' : '이번엔 못 지켰어요'), 8000); fans(C, A, kept ? 'kept' : 'miss', null, 2, 9800);
      o.pl = { t: pl.t, kept: kept ? 1 : 0 }; o.np = (o.np || 0) + 1; if (kept) o.nk = (o.nk || 0) + 1; } else o.pl = null;
    o.pr = D.pr || ''; o.prTold = 0; o.id = C.id; save(); D.end = 1; put(C, A);
  }
  Y.fcPlay = { act: act, tick: tick, end: end, _buttons: buttons, _pledge: pledge, _day: function () { return M; }, _store: function (C) { return store(C); } };
})();
