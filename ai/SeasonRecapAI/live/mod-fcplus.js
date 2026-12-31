/* mod-fcplus.js — 팬 채팅 6.0.9 (jacob 12-11 21:00 KST "채팅도 더 업글" · 시안 카드 "①②③ + ④ (추천)").
   Loaded by mod-fanchat.js when a match starts (never at app start, never in the overlay window). Everything shows inside the chat
   (no pop-up, no sound, no coins):
   ① YagoBet 실시간 반응  YG.fcBet(kind, data) — 'upset' 이변 경보 줄 · 'cashout' 조기 정산 줄 · 'hit' 적중 인증 블록, and the fans answer
   ② 내가 누르는 투표     the half-time (and ~65') poll is a box in the chat: buttons, bars that fill, my vote marked, a result line later
   ③ 다른 경기 속보 줄    fc-around-v1's 📡 line becomes a green news row with the place this score gives us ("이대로면 우리 3위 ▲1")
   ④ 응원가 떼창          a chant is one row whose "× N" counts up while the room joins, instead of N lines of the same words
   Rows are chat rows (msg.sys 'px', msg.px = the state); mod-fanchat draws them through YG.fcPlus.row, also for the overlay.
   pin-v1 (jacob 12-11 21:41 KST '채팅에 저러면 너무 정신없나? 따로 빼거나'): 투표 · 속보 · YagoBet are not chat lines but ONE fixed slot
   on top of the chat (newest first; an open poll comes back after 12 s), like the pinned poll of a streaming site. 응원가 stays a chat line.
   Every list takes turns over matches (yagobi.fcplus.r) and a text is said once per match. */
(function () {
  var Y = window.YG; if (!Y || Y.fcPlus) return;
  var P = {
    // ① YagoBet
    upRe: ['{w} 믿었는데 ㅋㅋㅋ', '{l} 오늘 미쳤네', '이변이다 이변', '아 내 슬립…', '{l} 홈에선 무섭다니까', '이래서 축구가 어렵다', '배당 높은 데는 이유가 있음', '{w} 정신 차려라', '아직 시간 있다 뒤집어', '슬립 찢을 준비 중', '내 거도 저거 들어있음 ㅠ', '{l} 사랑합니다 (배당 탄 사람)', '이변 경보 울리네 ㄷㄷ', '{w} 왜 그래 오늘', '경기장 분위기 뒤집혔겠다', '배당표가 거짓말했다', '오늘 이변의 날인가', '{w} 팬들 멘붕이겠다', '{l} 쪽 배당 먹은 사람?', '아직 끝난 거 아님'],
    cashRe: ['현명한 선택 인정', '정산하자마자 골 들어가는 거 국룰 ㄷㄷ', '챙길 때 챙겨야지', '욕심 안 부리는 게 고수', '아 끝까지 가보지 ㅋㅋ', '이게 맞다 남는 게 남는 거', '쫄보 아니고 전략임', '나였으면 끝까지 감 ㅋㅋ', '안전 운전 ㅋㅋ', '확정 수익 좋다', '적당히 먹고 빠지기 ㅋㅋ', '정산 타이밍 좋았다', '이건 잘했다 진짜', '저 배당이면 정산 각'],
    hitRe: ['레시피 공유 좀 ㅋㅋ', '감독님 촉 미쳤다', '이 정도면 점쟁이', '다음 슬립 따라 갑니다', '와 다 맞혔네 ㄷㄷ', '오늘 운 다 쓰셨다', '부럽다 진짜', '인증 박제 완료', '감독님 존경합니다', '이거 실화냐', '다음엔 나도 끼워줘요', '축구 보는 눈이 다르다', '적중 박제 ㅋㅋ', '오늘 감독님 운 좋네', '다음 슬립 공개 좀', '돈 냄새 난다 ㅋㅋ'],
    // ② 투표
    pvSay: ['{o} 간다', '{o} ㄱㄱ', '나는 {o} 쪽', '{o} 찍음', '당연히 {o}', '{o} 한 표', '고민 없이 {o}', '{o} 믿는다', '{o} 가자', '{o} 눌렀다', '나도 {o}', '{o} 말고는 없음', '{o} 무조건', '{o} 찍고 기도 중', '{o} 갑니다', '내 픽은 {o}', '{o} 아니면 이상함', '{o} 쪽에 걸어봄', '{o} 느낌 온다', '촉으로 {o}', '{o} 확신함', '오늘은 {o} 각', '{o} 쪽이 맞을 듯', '{o} 누름 ㅋㅋ', '{o} 콜', '일단 {o}', '{o} 밀어줍니다', '{o}에 표 던짐', '{o} 쪽 손', '흐름 보면 {o}', '{o} 쪽에 한 표 보탬', '이번엔 {o}로 간다', '{o} 찍고 팝콘 가져옴', '망설이다 {o}', '{o} 말고 뭐가 있음', '{o} 쪽 줄 섰다', '감으로 {o}', '{o} 누르고 기다린다', '오늘 분위기는 {o}', '{o}에 올인', '친구도 {o}래', '{o} 한 표 더'],
    pvWin: ['맞혔다 ㅋㅋ', '내 표가 맞았네', '투표 적중 ㅋㅋㅋ', '역시 내 감', '거봐 내가 뭐랬어', '이번 투표는 내 거', '감 좋다 오늘', '내 촉 살아있네', '투표 장인 ㅋㅋ', '맞힐 줄 알았다', '이거 맞힌 사람 손', '역시 흐름 읽었다', '내 표 일했다', '투표 맞혀서 기분 좋다', '오늘 촉 좋다 진짜', '이 맛에 투표한다', '내 표 헛되지 않았다', '맞혔으니 한마디 한다 ㅋㅋ', '적중 캡처해 둔다', '투표 연승 간다', '봤지 내 표'],
    pvLose: ['틀린 사람 어디감 ㅋㅋ', '아 반대로 눌렀다', '다음 투표는 맞힌다', '투표 망했다 ㅋㅋ', '내 감 오늘 별로네', '이건 몰랐지', '반대쪽 눌렀다 ㅠ', '투표는 투표일 뿐', '내 표 어디 감', '촉이 죽었다', '다음엔 반대로 누름', '이번 건 억울하다', '내 표 미안하다', '투표는 졌지만 경기는 본다', '촉 수리 맡겨야겠다', '다음 투표로 만회한다', '틀려도 재밌다 ㅋㅋ', '오늘 투표는 쉬어 갈걸', '반대쪽 사람들 축하', '내 감 어디 갔냐'],
    // ③ 다른 경기
    osUp: ['{n}위 보인다', '순위 올라간다 ㄷㄷ', '{n}위 냄새 난다', '다른 경기장도 도와주네', '우리만 지키면 됨 집중', '이대로만 가자', '오늘 순위표 기대된다', '다른 경기장 땡큐', '순위표 새로고침 중', '오늘 판 좋다', '이대로 끝나라', '남은 시간 집중', '순위표 볼 맛 난다', '오늘 다른 경기장 소식 좋다', '{n}위 자리 탐난다', '순위 오르는 소리 들린다', '이대로 휘슬 불어라', '오늘 계산기 안 두드려도 되겠다'],
    osDn: ['{n}위로 밀리면 안 됨', '다른 데도 이기네 긴장', '우리도 넣어야 됨', '쉽게 안 놔주네', '순위 싸움 빡세다', '남 신경 쓰지 말고 우리 거 하자', '경쟁 팀들 왜 다 이김', '순위 내려가면 안 돼', '우리가 이기면 됨', '저 팀 오늘 기세 좋네', '긴장 좀 해야겠다', '다른 경기장 소식 안 들을래', '순위표 잠깐 덮어 둔다', '오늘 다들 잘하네 긴장된다', '우리 경기에 집중하자', '{n}위는 싫다 버티자', '순위는 끝나고 보자'],
    // ④ 응원가 (original chants only)
    ch: ['{cs}! {cs}! 짝짝 짝짝짝', '오오오 {cs} 오오오', '가자 {cs} 끝까지 가자', '우리는 {cs} 하나다', '일어나라 {cs}!', '라라라 {cs} 라라라', '{cs} 승리를 노래하자', '골 골 골 {cs}!', '여기는 {cs}의 밤', '심장이 뛴다 {cs}', '{cs} 앞으로! 앞으로!', '목이 터져라 {cs}', '{cs} 깃발을 올려라', '오늘 밤은 {cs}', '모두 일어나 {cs}', '박수 세 번 {cs}!', '{cs} 하나 되어', '끝까지 노래해 {cs}', '{cs} 노래 불러라 더 크게', '함께 가자 {cs} 끝까지', '{cs}! 짝짝짝 {cs}! 짝짝짝', '우리가 왔다 {cs}', '자랑스러운 {cs}', '{cs} 이름으로 하나 된다', '발 굴러라 {cs}', '오늘도 노래한다 {cs}', '{cs} 사랑한다 영원히', '머플러 높이 {cs}'],
    pl: ['{p}! {p}! 골 넣어줘~', '오오오 {p} 오오오', '우리의 {p}!', '{p}에게 공을 줘라', '{p} 한 방 보여줘', '{p} 이름을 외쳐라', '달려라 {p}!', '{p} 오늘 너의 날', '{p} 슛 때려!', '{p}! 한 번 더!', '{p}! {p}! {p}!', '{p} 우리가 뒤에 있다', '{p} 이름 크게 불러라', '{p} 오늘도 고맙다', '박수 쳐라 {p}에게', '{p} 끝까지 함께 간다', '{p} 최고다 {p} 최고다', '오오 {p} 우리의 자랑'],
    chase: ['아직 안 끝났다 {cs}!', '한 골! 한 골! 한 골!', '포기는 없다 {cs}', '끝까지 밀어붙여라', '마지막까지 {cs}!', '들어간다 들어간다!', '시간은 우리 편이다', '아직 기회 있다 {cs}', '마지막 공격 간다', '목소리 더 크게!', '{cs} 할 수 있다 할 수 있다', '끝날 때까지 노래한다', '한 번만 더 {cs}', '포기하지 마 {cs}', '골문 열릴 때까지 간다', '우리가 밀어 준다 {cs}'],
    hold: ['지켜라 {cs}! 지켜라!', '버텨라 버텨라 끝까지', '휘슬까지 함께 간다', '{cs} 벽을 세워라', '조금만 더 {cs}!', '승점 세 개 지키자', '한 발 더 뛰어라', '끝까지 집중 {cs}', '이 점수 지켜내자', '휘슬 불어라 제발', '{cs} 조금만 더 버텨라', '끝까지 같이 뛴다', '이 리드 우리가 지킨다', '한마음으로 {cs}', '남은 시간 목이 쉬어라', '{cs} 집으로 승점 들고 가자'],
    goal: ['오오오 {g}! 오오오', '{g}! {g}! {g}!', '골이다 {cs}! 노래하자', '{cs} 골! 골! 골!', '오늘의 영웅 {g}!', '{g} 사랑한다!', '오늘 밤 주인공 {g}', '골! 골! {cs}!', '{g} 이름 외쳐라', '{g} 최고다!', '{g} 덕분에 뛴다 심장이', '노래하자 {g}의 골', '{cs} 만세! {g} 만세!', '이 골을 노래하자 {cs}', '{g}! 우리의 {g}!']
  };
  var RK = 'yagobi.fcplus.r', R = null, SAID = { id: '', t: {} };
  function line(k, x) {
    var L = P[k]; if (!L) return ''; if (!R) R = Y.loadJson(RK, {}) || {}; var used = R[k] || [], keep = Math.max(1, L.length - Math.max(3, Math.ceil(L.length * 0.35))), ok = [];
    for (var i = 0; i < L.length; i++) if (used.indexOf(i) < 0 && !SAID.t[L[i]]) ok.push(i);
    if (!ok.length) for (var j = 0; j < L.length; j++) if (!SAID.t[L[j]]) ok.push(j);
    var ix = ok.length ? ok[Math.floor(Math.random() * ok.length)] : Math.floor(Math.random() * L.length);
    used = used.filter(function (n) { return n !== ix; }); used.push(ix); while (used.length > keep) used.shift(); R[k] = used; try { Y.saveJson(RK, R); } catch (e) { }
    SAID.t[L[ix]] = 1;
    return L[ix].replace(/\{(\w+)\}/g, function (m, t) { return x && x[t] != null ? String(x[t]) : ''; });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function E(A) { var C = A.C(); if (!C) return null; if (SAID.id !== C.id) SAID = { id: C.id, t: {} }; return (C.pxd = C.pxd || { ch: 0, chM: -99, up: 0, pv: [] }); }
  function rint(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function says(A, k, x, n, ms, gap) { var used = []; for (var i = 0; i < n; i++) { var w = A.pick(i % 2 ? 'crowd' : 'jjin'); if (!w || used.indexOf(w) >= 0) continue; used.push(w); var t = line(k, x); if (t) A.say(w, t, (ms || 1500) + i * (gap || rint(1300, 2400))); } }
  function pct(a, t) { return t ? Math.round(a * 100 / t) : 0; }
  function num(n) { return Math.round(n).toLocaleString('ko-KR'); }
  function cut(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function cutT(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1).replace(/\s+$/, '') + '…' : s; }

  // ── rows ──
  function row(x, ov) {
    var p = x.px || {}, c = p.c || 'news', h;
    if (ov && p.pin) {   // pin-v1: on the game screen the slot is one line (two at most, poll-pin-v1), so it sits under a pinned 비서 card without pushing the chat away
      var t1 = p.tx || '';
      if (c === 'hit') t1 = '🎯 YagoBet 적중 · ' + p.v;
      if (c === 'poll') { var tt = p.v.reduce(function (a, b) { return a + b; }, 0), q = p.k === 'join' ? p.jn + ' · ' + p.jp + ' 골' : String(p.q).replace(/^감독 투표 · /, '');
        t1 = p.res != null && p.k === 'join' ? joinRes(p) : p.res != null ? '✅ ' + q + ' ' + (p.res >= 0 ? p.o[p.res] + ' · 맞힌 사람 ' + pct(p.v[p.res], tt) + '%' : 'MOM ' + (p.why || '다른 선수')) : '📊 ' + q + ' ' + p.o.map(function (o, i) { return (p.me === i ? '✓' : '') + cutT(p.a && p.a[i] && String(p.a[i]).length < String(o).length ? p.a[i] : o, 8) + ' ' + pct(p.v[i], tt) + '%'; }).slice(0, 3).join(' · '); }   // poll-pin-v1 (jacob 12-12 '짤린당'): the shorter of the option and the crowd's word (골 안 나와요 → 무득점), long names cut, so the line fits
      if (c === 'poll' && p.nt && p.res == null) t1 = '📊 ' + p.nt;
      if (c === 'poll' && p.res == null && p.open) {   // ov-vote-v1 (jacob 12-22 '저런 투표 저기서도 누를수없나'): over the game each option is a small button; only those spots take the click (app.js ov:hot), the rest still goes to FM
        var tv = p.v.reduce(function (a, b) { return a + b; }, 0), qv = p.k === 'join' ? p.jn + ' · ' + p.jp + ' 골' : String(p.q).replace(/^감독 투표 · /, '');   /* narrow-v1: the short form of a regular's promise */
        return '<div class="fc-m sys px pxone pxc-poll"><span class="fc-t">📊 ' + esc(qv) + p.o.slice(0, 3).map(function (o, i) { var me = p.me === i; return ' <u data-ovpv="' + x.id + ':' + i + '" style="text-decoration:none;cursor:pointer;display:inline-block;border:1px solid ' + (me ? '#f5b83d' : 'rgba(255,255,255,.34)') + ';background:' + (me ? 'rgba(245,184,61,.22)' : 'rgba(255,255,255,.07)') + ';border-radius:9px;padding:0 7px;margin-left:3px">' + (me ? '✓' : '') + esc(cutT(p.a && p.a[i] && String(p.a[i]).length < String(o).length ? p.a[i] : o, 8)) + ' ' + pct(p.v[i], tv) + '%</u>'; }).join('') + '</span></div>'; }
      return '<div class="fc-m sys px pxone pxc-' + c + '"><span class="fc-t">' + esc(t1) + '</span></div>'; }
    if (c === 'poll') h = pollHtml(x, ov);
    else if (c === 'ch') { var n = chN(p); h = '<span class="fc-t">' + (p.mine ? '🎵 <u>우리 응원가</u> ' : '♪ ') + esc(p.tx) + '</span><small class="pxn">× ' + num(n) + '</small>'; }
    else if (c === 'hit') h = '<span class="pxh-t">🎯 YagoBet 적중 인증 · ' + esc(p.who || '감독') + '</span><span class="pxh-v">' + esc(p.v) + '</span>' + (p.s ? '<span class="pxh-s">' + esc(p.s) + '</span>' : '');
    else h = '<span class="fc-t">' + esc(p.tx) + '</span>';
    return '<div class="fc-m sys px pxc-' + c + (c === 'ch' && p.mine ? ' pxmine' : '') + '">' + h + '</div>';
  }
  function chN(p) { var f = Math.min(1, Math.max(0, (Date.now() - (p.t0 || 0)) / (p.dur || 7000))); return Math.round(p.n0 + (p.n1 - p.n0) * (1 - Math.pow(1 - f, 2))); }
  function pollHtml(x, ov) {
    var p = x.px, tot = p.v.reduce(function (a, b) { return a + b; }, 0);
    var o = p.o.map(function (lab, i) { var w = pct(p.v[i], tot), cls = 'pxo' + (p.me === i ? ' me' : '') + (p.res === i ? ' win' : ''), inner = '<i style="width:' + w + '%"></i><span>' + (p.res === i ? '✅ ' : p.me === i ? '✓ ' : '') + esc(lab) + '</span><em>' + w + '%</em>';
      return p.open && !ov ? '<button type="button" class="' + cls + '" data-fcpv="' + x.id + ':' + i + '">' + inner + '</button>' : '<div class="' + cls + '">' + inner + '</div>'; }).join('');
    if (p.res != null && p.k === 'join') return '<div class="pxq">🧣 ' + esc(p.q) + '</div>' + o + '<div class="pxf pxr">' + esc(joinRes(p)) + '</div>';
    if (p.res != null) { var me = p.me >= 0 ? (p.me === p.res ? ' · 나도 맞힘 🎉' : ' · 나는 빗나감') : '';
      return '<div class="pxq">📊 ' + esc(p.q) + '</div>' + o + '<div class="pxf pxr">✅ ' + (p.res >= 0 ? '결과 ' + esc(p.o[p.res]) + ' · 맞힌 사람 ' + pct(p.v[p.res], tot) + '%' : 'MOM은 ' + esc(p.why || '다른 선수') + ' · 아무도 못 맞혔어요') + me + '</div>'; }
    var f = num(tot) + '명 참여 · ' + (p.nt ? p.nt : p.open ? (ov ? '매치센터 채팅에서 누를 수 있어요' : (p.me >= 0 ? '내 표 들어갔어요 · ' : '누르면 내 표도 들어가요 · ') + p.cl + '분까지') : '마감 · 결과 기다리는 중');
    return '<div class="pxq">📊 ' + esc(p.q) + '</div>' + o + '<div class="pxf">' + f + '</div>';
  }
  function joinRes(p) { return p.res === 0 ? '✅ ' + p.jp + ' 골 · ' + p.jn + '님' + (p.me === 0 ? '과 감독' : '') + ' 예언 적중' : '⌛ ' + p.jn + '님 예언은 다음 경기로' + (p.me === 1 ? ' · 감독 판단이 맞았어요' : ''); }
  function repaint(A, x) {
    if (x.px && x.px.pin) { A.pin(); A.feed(); return; }
    try { var h = row(x).replace('class="fc-m', 'data-mid="' + (x.id || 0) + '" class="fc-m fcs');
      [].forEach.call(document.querySelectorAll('.fc-rows [data-mid="' + (x.id || 0) + '"]'), function (el) { el.outerHTML = h; }); } catch (e) { }
    A.feed();
  }
  var PIN_S = { news: 20, warn: 20, cash: 15, hit: 30 };
  function pinB(A, px, plain, ms) { px.pin = 1; px.ps = Date.now() + (ms || 0); px.pu = px.c === 'poll' ? 9e15 : px.ps + (PIN_S[px.c] || 20) * 1000; A.blk(px, plain, ms); setTimeout(function () { A.pin(); }, (ms || 0) + 50); }
  function find(A, pid) { var C = A.C(); if (!C) return null; for (var i = C.msgs.length - 1; i >= 0; i--) if (C.msgs[i].px && C.msgs[i].px.id === pid) return C.msgs[i]; return null; }

  // ── ② 투표 ──
  var PK = {   // kind: question, options (cs / os = the two clubs), the crowd's word for each option
    f2h: function (cs, os) { return { q: '감독 투표 · 후반 첫 골은?', o: [cs, os, '골 안 나와요'], a: [cs, os, '무득점'] }; },
    res: function (cs, os) { return { q: '감독 투표 · 최종 결과는?', o: [cs + ' 승', '무승부', os + ' 승'], a: ['승', '무', '패'] }; },
    g2h: function () { return { q: '감독 투표 · 후반에 골 몇 개?', o: ['0개', '1개', '2개 이상'], a: ['0골', '1골', '2골 이상'] }; },
    mom: function (cs, os, s) { var R = (s.men || []).filter(function (p) { return p && p.name && p.rating != null; }).sort(function (a, b) { return b.rating - a.rating; }).slice(0, 3); if (R.length < 2) return null;
      var o = R.map(function (p) { return Y.lastName ? Y.lastName(p.name) : String(p.name).split(' ').pop(); }); return { q: '감독 투표 · 오늘 MOM은?', o: o, a: o, nm: R.map(function (p) { return p.name; }) }; },
    nx: function (cs) { return { q: '감독 투표 · 남은 시간 ' + cs + ' 골 나온다?', o: ['나온다', '안 나온다'], a: ['골 나온다', '안 나온다'] }; },
    // chat-now-v1: a big lead asks how far it goes, not whether it holds
    tot: function (cs, os, s) { var u = s.us || 0; return { q: '감독 투표 · 오늘 몇 골까지 간다?', o: [u + '골', (u + 1) + '골', (u + 2) + '골 이상'], a: [u + '골', (u + 1) + '골', (u + 2) + '골 이상'] }; },
    hold: function () { return { q: '감독 투표 · 이대로 지킬 수 있다?', o: ['지킨다', '한 골 먹는다'], a: ['지킨다', '한 골 먹는다'] }; }
  };
  function pollOpen(A, s, when) {
    var e = E(A), mg = when === 'mgr'; if (!e || (mg ? (e.mp || 0) >= 2 : e.pv.length >= 2)) return false; var C = A.C(), cs = A.cs(), os = A.os(), lead = (s.us || 0) - (s.ts || 0);
    if (mg && (!C || (s.min || 0) >= 86 || C.msgs.some(function (x) { return x.px && x.px.c === 'poll' && x.px.open; }))) return false;   // chat-play-v1: the manager opens one (two a match, never over an open one)
    var ks = mg ? ((s.min || 0) >= 30 ? ['mom'] : []).concat(lead >= 1 ? ['hold', 'nx', 'res'] : ['nx', 'res']) : when === 'ht' ? ['f2h', 'res', 'g2h', 'mom'] : lead >= 1 ? ['hold', 'nx'] : ['nx', 'res'];
    if (lead >= 3) ks = (mg && (s.min || 0) >= 30 ? ['mom'] : []).concat(when === 'ht' ? ['tot', 'g2h', 'mom'] : ['tot']); else if (lead <= -3) ks = when === 'ht' ? ['f2h', 'g2h', 'mom'] : ['nx'];   // chat-now-v1: nobody asks who wins at 5-0
    ks = ks.filter(function (k) { return k === 'tot' || e.pv.indexOf(k) < 0; }); if (!R) R = Y.loadJson(RK, {}) || {}; var lru = R.pvk || [];
    if (!mg) ks.sort(function (a, b) { return lru.indexOf(a) - lru.indexOf(b); }); var k = null, def = null;
    for (var i = 0; i < ks.length && !def; i++) { def = PK[ks[i]](cs, os, s); k = def ? ks[i] : null; } if (!def || (A.ask && !A.ask(when))) return false;
    lru = lru.filter(function (x) { return x !== k; }); lru.push(k); R.pvk = lru.slice(-4); try { Y.saveJson(RK, R); } catch (er) { }
    e.pv.push(k); if (mg) { e.mp = (e.mp || 0) + 1; def.q = String(def.q).replace('감독 투표', '감독이 연 투표'); }
    // how the room leans: the favourite option by the score and the mood, never more than 72%
    var mood = A.mood(), sp = def.o.map(function () { return 0.6 + Math.random() * 0.8; });
    if (k === 'f2h' || k === 'res') sp[0] *= 1.4 + (mood - 50) / 80 + lead * 0.25; if (k === 'nx') sp[0] *= 1.2 + (mood - 50) / 90; if (k === 'hold') sp[0] *= 1.5 + lead * 0.3; if (k === 'g2h') sp[1] *= 1.3; if (k === 'tot') sp[(s.min || 0) >= 75 ? 0 : 1] *= 1.7;
    var st = sp.reduce(function (a, b) { return a + b; }, 0); sp = sp.map(function (v) { return Math.min(0.72, v / st); });
    var n = Math.max(40, Math.min(2400, Math.round(A.viewers() * (0.02 + Math.random() * 0.03)))), id = 'pv' + Date.now();
    var px = { c: 'poll', id: id, k: k, q: def.q, o: def.o, a: def.a, nm: def.nm || null, v: def.o.map(function () { return 0; }), sp: sp, n: n, me: -1, open: true, t0: Date.now(), cl: Math.min(89, (s.min || 0) + (when === 'ht' ? 10 : 7)), res: null,
      g0: (s.us || 0) + (s.ts || 0), u0: s.us || 0, t0s: s.ts || 0 };
    pinB(A, px, '📊 ' + def.q + ' · ' + def.o.join(' / '), 600);
    var top = 0; sp.forEach(function (v, i) { if (v > sp[top]) top = i; });
    for (var j = 0; j < rint(3, 5); j++) { var w = A.pick(j % 2 ? 'crowd' : 'jjin'); if (!w) continue; var oi = Math.random() < 0.6 ? top : rint(0, def.o.length - 1), t = line('pvSay', { o: def.a[oi] }); if (t) A.say(w, t, 2500 + j * rint(1200, 2200)); }
    return true;
  }
  function pollTick(A, s) {
    var C = A.C(); if (!C) return; var now = Date.now();
    C.msgs.forEach(function (x) { var p = x.px; if (!p || p.c !== 'poll') return; var ch = false;
      if (p.open) { var f = Math.min(1, (now - p.t0) / 90000), tg = Math.round(p.n * (1 - Math.pow(1 - f, 2)));
        var cur = p.v.reduce(function (a, b) { return a + b; }, 0) - (p.me >= 0 ? 1 : 0); if (tg > cur) { for (var i = cur; i < tg; i++) { var r = Math.random(), acc = 0, oi = p.sp.length - 1; for (var k = 0; k < p.sp.length; k++) { acc += p.sp[k] / p.sp.reduce(function (a, b) { return a + b; }, 0); if (r < acc) { oi = k; break; } } p.v[oi]++; } ch = true; }
        if (p.k === 'tot' && p.nt && now < p.nu && (s.us || 0) < p.ng) { p.nt = ''; ch = true; }
        if ((s.min || 0) >= p.cl && !s.paused) { p.open = false; p.pu = now + 8000; ch = true; } }
      if (ch && (!p.pa || now - p.pa > 1500 || !p.open)) { p.pa = now; repaint(A, x); } });
  }
  // sys-v1 ②: a regular's promise of a goal, with a spot for the manager to join ('나도'). No coins; the record stays with the regular.
  function joinOpen(A, s, d) {
    var C = A.C(), e = E(A); if (!C || !e || e.jn || !d || !d.nick || !d.p || (A.ask && !A.ask('join'))) return false; e.jn = 1;
    var n = Math.max(40, Math.min(1800, Math.round(A.viewers() * (0.015 + Math.random() * 0.02)))), sp0 = 0.5 + Math.random() * 0.2;
    var px = { c: 'poll', id: 'jn' + Date.now(), k: 'join', q: d.nick + '님 예언 · 오늘 ' + d.p + ' 골', o: ['나도 건다', '난 안 건다'], a: ['나도', '글쎄'], nm: null, jp: d.p, jn: d.nick, v: [0, 0], sp: [sp0, 1 - sp0], n: n, me: -1, open: true, t0: Date.now(), cl: Math.min(89, (s.min || 0) + 10), res: null, g0: (s.us || 0) + (s.ts || 0), u0: s.us || 0, t0s: s.ts || 0 };
    pinB(A, px, '🧣 ' + px.q, 600); return true;
  }
  function joinHit(A, g) {   // the named scorer of our goal
    var C = A && A.C(); if (!C || !g) return; C.msgs.forEach(function (x) { var p = x.px; if (!p || p.c !== 'poll' || p.k !== 'join' || p.res != null || p.jp !== g) return; done(A, x, 0, '', 2500); });
  }
  function done(A, x, r, why, dl) { var p = x.px; p.open = false; p.res = r; p.why = why;
    setTimeout(function () { p.ps = Date.now(); p.pu = p.ps + 30000; repaint(A, x); }, dl);   // the box comes back on top with the answer
    try { if (Y.fcSys && p.me >= 0) Y.fcSys.pollDone(A, p, p.me === r, dl); } catch (er) { } }
  // chat-now-v1: our goal while '몇 골까지 간다' runs: the vote closes and the pin says who is smiling for 15 s (a goal taken back clears it)
  function totGoal(A, x, s) { var p = x.px, n = (s.us || 0) - p.u0, i = Math.min(2, n), tt = p.v.reduce(function (a, b) { return a + b; }, 0); if (n < 1) return;
    p.nt = '지금 ' + s.us + '골 · ' + p.o[i] + '에 건 ' + pct(p.v[i], tt) + '%가 웃는 중'; p.ng = s.us; p.nu = Date.now() + 2500 + 15000; p.open = false;
    setTimeout(function () { if (p.res != null) return; p.ps = Date.now(); p.pu = p.ps + 15000; repaint(A, x); }, 2500); }
  function pollResolve(A, s, ev) {   // ev: 'us' | 'them' (a goal) or 'end'
    var C = A.C(); if (!C) return; var lead = (s.us || 0) - (s.ts || 0);
    C.msgs.forEach(function (x) { var p = x.px; if (!p || p.c !== 'poll' || p.res != null) return; var r = null, why = '';
      if (p.k === 'tot' && ev === 'us') { totGoal(A, x, s); return; }
      if (p.k === 'tot' && ev === 'end') r = Math.max(0, Math.min(2, (s.us || 0) - p.u0));
      if (p.k === 'f2h' && (s.min || 0) >= 46 && ev !== 'end') r = ev === 'us' ? 0 : 1;
      else if (p.k === 'f2h' && ev === 'end') r = (s.us || 0) + (s.ts || 0) > p.g0 ? null : 2;
      else if (p.k === 'nx' && ev === 'us') r = 0; else if (p.k === 'nx' && ev === 'end') r = 1;
      else if (p.k === 'hold' && ev === 'them') r = 1; else if (p.k === 'hold' && ev === 'end') r = 0;
      else if (ev === 'end' && p.k === 'res') r = lead > 0 ? 0 : lead < 0 ? 2 : 1;
      else if (ev === 'end' && p.k === 'g2h') { var g = (s.us || 0) + (s.ts || 0) - p.g0; r = g <= 0 ? 0 : g === 1 ? 1 : 2; }
      else if (ev === 'end' && p.k === 'mom') { var b = s.best && s.best.name; r = p.nm ? p.nm.indexOf(b) : -1; if (r < 0) { r = -1; why = (b ? (Y.lastName ? Y.lastName(b) : b) : ''); } }
      if (p.k === 'join') { if (ev === 'end') done(A, x, 1, '', 9000); return; }
      if (r == null) return;
      var dl = ev === 'end' ? 9000 : 2500; done(A, x, r, why, dl);
      var w1 = A.pick('jjin'), w2 = A.pick('crowd'); if (w1) A.say(w1, line('pvWin'), (ev === 'end' ? 9000 : 2500) + 1800); if (w2 && w2 !== w1 && Math.random() < 0.6) A.say(w2, line('pvLose'), (ev === 'end' ? 9000 : 2500) + 3600);
    });
  }
  // a click on an option (main window only; the overlay shows the bars)
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-fcpv]') : null; if (!t) return; e.preventDefault();
    vote(String(t.getAttribute('data-fcpv')));
  });
  // one vote, changeable until the poll closes (a second press moves it)
  function vote(key) {
    var A = Y.fcPlus && Y.fcPlus.A, C = A && A.C(); if (!C) return; var sp = String(key).split(':'), mid = +sp[0], oi = +sp[1];
    var x = C.msgs.filter(function (m) { return m.id === mid; })[0], p = x && x.px; if (!p || p.c !== 'poll' || !p.open || !(oi >= 0 && oi < p.o.length) || p.me === oi) return;
    if (p.me >= 0) p.v[p.me] = Math.max(0, p.v[p.me] - 1); p.me = oi; p.v[oi]++; repaint(A, x);
  }
  // ov-vote-v1: a press on an option in the chat over the game arrives here from the overlay window
  window.addEventListener('storage', function (e) { if (!e || e.key !== 'yagobi.ovvote' || !e.newValue) return; try { var o = JSON.parse(e.newValue); if (o && o.v && Date.now() - (o.at || 0) < 8000) vote(o.v); } catch (er) { } });

  // ── ④ 응원가 ──
  function chant(A, s, kind, x, ms) {
    var e = E(A); if (!e || e.ch >= 4 || (s.min || 0) - e.chM < 6) return false; var tx = line(kind, x); if (!tx) return false;
    var mine = false; if (!e.mine && Y.fcUse) { e.mine = 1; try { mine = !!Y.fcUse('chant'); } catch (er) { } }   // 🛍 코인샵 '🎵 응원가 한 곡': the first chant of the next match is ours
    e.ch++; e.chM = s.min || 0; var v = A.viewers(), n1 = Math.max(12, Math.min(900, Math.round(v * (0.004 + Math.random() * 0.008) * (kind === 'goal' || kind === 'chase' ? 1.6 : 1) * (mine ? 1.8 : 1))));
    var px = { c: 'ch', tx: tx, n0: rint(3, 7), n1: n1, t0: Date.now() + (ms || 0), dur: rint(6000, 9000), mine: mine ? 1 : undefined };
    A.blk(px, '♪ ' + tx, ms || 0); e.live = Date.now() + (ms || 0) + px.dur + 600; return true;
  }
  function chantTick(A) {   // a chant's × N counts up for a few seconds (only while one is rising)
    var e = E(A), C = A.C(); if (!e || !C || !e.live || Date.now() > e.live + 400) return; var now = Date.now();
    C.msgs.slice(-12).forEach(function (x) { if (x.px && x.px.c === 'ch' && now >= x.px.t0 && now - x.px.t0 < x.px.dur + 500) repaint(A, x); });
  }
  function topScorer(s, d) { var on = {}; (s.men || []).forEach(function (p) { if (p && p.name && !(p.off > 0)) on[p.name] = 1; });
    var q = ((d && d.squad) || []).filter(function (p) { return p && on[p.name] && (p.goals || 0) > 0; }).sort(function (a, b) { return (b.goals || 0) - (a.goals || 0); })[0];
    return q ? (Y.lastName ? Y.lastName(q.name) : q.name) : ''; }

  // ── ① YagoBet (fired by the YagoBet side; it leaves its own chat lines out while this is here) ──
  function bet(kind, d0) {
    var A = Y.fcPlus.A, C = A && A.C(); if (!C || C.rep || !C.snap) return false; var e = E(A); d0 = d0 || {};   // false = not shown here: YagoBet keeps its own lines
    if (kind === 'upset') { if (e.up >= 3) return true; e.up++;
      var hs = +d0.hs || 0, as = +d0['as'] || 0, home = d0.home || '', away = d0.away || '', lead = hs === as ? null : hs > as ? home : away, lost = lead === home ? away : home;
      var tx = '📢 이변 경보 · ' + home + ' ' + hs + '-' + as + ' ' + away + (d0.min ? ' (' + d0.min + '\')' : '') + (d0.legNo ? ' · 내 YagoBet ' + d0.legNo + '번째 경기' : ' · 내 YagoBet 경기');
      pinB(A, { c: 'warn', tx: tx }, tx, 300); says(A, 'upRe', { w: cut(lost || home, 10), l: cut(lead || away, 10) }, rint(1, 2), 1800); return true; }
    if (kind === 'cashout') { var tx2 = '💸 조기 정산 · ×' + (+d0.odds || 1).toFixed(2).replace(/0$/, '') + '에서 멈췄어요' + (d0.coins ? ' (+' + num(d0.coins) + ' Y)' : '');
      pinB(A, { c: 'cash', tx: tx2 }, tx2, 300); says(A, 'cashRe', {}, rint(1, 2), 1800); return true; }
    if (kind === 'hit') { var legs = +d0.legs || (d0.picks || []).length || 1, v = (legs > 1 ? legs + '경기 다 맞힘' : '적중') + ' ×' + (+d0.odds || 1).toFixed(2).replace(/0$/, '') + (d0.coins ? ' · +' + num(d0.coins) + ' Y' : '');
      var sl = (d0.picks || []).slice(0, 4).map(function (x) { return String(x); }).join(' · ');
      pinB(A, { c: 'hit', who: A.nick(), v: v, s: cut(sl, 60) }, '🎯 YagoBet 적중 인증 · ' + v, 400); says(A, 'hitRe', {}, rint(2, 3), 1800); return true; }
    return false;
  }

  // the one block in the slot now: the newest live one; an open poll takes the slot back 12 s after something else
  function pinNow(C) { if (!C) return null; var now = Date.now(), best = null, poll = null;
    for (var i = C.msgs.length - 1; i >= 0 && i >= C.msgs.length - 120; i--) { var x = C.msgs[i], p = x.px; if (!p || !p.pin || !(p.pu > now) || !(p.ps <= now)) continue; if (!best || p.ps > best.px.ps) best = x; if (p.c === 'poll' && p.open && !poll) poll = x; }
    if (poll && best && best !== poll && now - best.px.ps > 12000) return poll; return best; }

  // ── 경기 성격 (mt-v1, jacob 12-11 23:50 KST 'ㅇㅇ' to A+C): lines only these matches get. k kick · i middle · u our goal · t their goal · W/D/L full time
  var MT = {
    six: { k: ['오늘은 승점 6점짜리 경기', '{o} 잡으면 순위 싸움 유리', '바로 위아래 팀이랑 붙는 날', '이 경기는 꼭 잡아야 함', '순위 맞대결이다', '{o}만큼은 이겨야 됨', '오늘 결과가 순위 가른다', '승점 차 좁은 팀끼리 맞대결', '오늘 결과로 판 갈린다', '경쟁 팀 직접 잡는 날', '{o} 상대로 승점 따야 함', '이건 그냥 한 경기가 아님', '오늘 지면 순위표 보기 싫어진다', '{o}전은 달력에 표시해 뒀다', '순위표에서 바로 옆 팀이다', '오늘은 평소보다 떨린다', '{o}전은 시즌 끝까지 기억난다', '이 경기 기다리느라 한 주가 길었다', '승점 싸움 한복판이다', '{o} 잡는 날이면 좋겠다'],
      i: ['순위 생각하면 손에 땀 난다', '이 경기 비기면 애매하다', '{o}도 필사적이네', '서로 물러설 데가 없음', '승점 3 꼭 가져오자', '순위표 계속 새로고침 중', '오늘은 내용보다 결과', '{o} 쪽도 긴장한 듯', '실수 하나가 크다 오늘', '집중력 싸움이다', '한 골의 무게가 다르다 오늘', '{o} 표정도 굳어 있다', '이런 경기는 보는 사람도 힘들다', '순위표 생각하면 숨 막힌다', '오늘은 화장실도 못 가겠다', '끝날 때까지 마음 못 놓는다', '{o}전은 늘 이렇게 팽팽하다', '오늘 결과 한 주 기분 정한다'],
      u: ['승점 6점짜리에서 골!!', '이게 순위 싸움 골이지', '{o} 따돌린다', '순위 싸움 한 발 앞선다', '경쟁 팀 상대로 넣었다', '이 골 진짜 크다', '이 골은 승점 그 이상이다', '{o} 상대로 터졌다 소리 질러', '순위표가 움직인다 이 골로', '경쟁 팀 앞에서 넣는 골 최고다', '오늘 골은 두 배로 기쁘다'],
      t: ['경쟁 팀한테 먹으면 아프다', '이건 두 배로 쓰리다', '{o}한테 밀리면 안 돼', '순위 지키자 집중', '순위 내려갈 위기', '여기서 무너지면 안 됨', '{o}한테 내준 골이라 더 쓰리다', '순위표 생각나서 속 쓰리다', '아직 따라갈 시간 있다', '경쟁 팀 골은 유난히 아프다', '고개 들자 아직 안 끝났다'],
      W: ['경쟁 팀 잡았다!!', '승점 6점짜리 승리', '순위표 보러 간다', '{o} 따돌렸다', '오늘 승점 진짜 달다', '이런 경기 이기는 게 진짜'],
      D: ['비긴 건 아쉽지만 안 진 게 어디', '승점 차 그대로 유지', '승점 하나씩 나눠 가졌네', '본전은 했다'],
      L: ['경쟁 팀한테 지면 두 배로 아프다', '순위 싸움 졌다 ㅠ', '{o}한테 밀렸네', '다음 경기에서 바로 만회하자', '오늘은 쓰리다 진짜'] },
    fin: { k: ['큰 경기다 오늘은 다 쏟자', '트로피까지 얼마 안 남았다', '오늘 이기면 역사', '이런 날 보려고 응원했지', '긴장돼서 손 떨림', '큰 무대 체질 보여주자', '오늘은 무조건 우리 날', '{cs} 트로피 들자', '토너먼트는 기세다', '한 경기로 끝나는 승부'],
      i: ['토너먼트는 한 골 싸움', '실수 하나면 끝이다', '버티면 기회 온다', '이런 경기는 멘탈이다', '아직 아무것도 안 끝났다', '큰 경기라 조심스럽네'],
      u: ['트로피에 한 발 더!!', '결정적인 골 나왔다', '큰 무대 골 미쳤다', '이 골 평생 기억함', '역사 쓰는 중'],
      t: ['아직 안 끝났다 토너먼트', '멘탈 잡자', '큰 경기는 뒤집힐 수 있음', '포기하면 안 됨'],
      W: ['해냈다!!!', '이 순간 오래 기억하자', '{cs} 역사에 남는 날', '울컥한다 진짜', '큰 경기 이겼다', '이 맛에 응원한다'],
      D: ['아직 승부 안 끝났다', '심장 쫄깃하네', '끝까지 가보자'],
      L: ['너무 아쉽다 여기까지', '그래도 여기까지 온 게 대단', '다음에 또 도전하자', '고개 들자 {cs}', '오늘은 아프다'] },
    last: { k: ['리그 마지막 경기다', '리그 마지막 응원 간다', '유종의 미 거두자', '벌써 마지막이네', '마지막 경기 웃으면서 끝내자', '리그 마무리 잘하자', '마지막까지 함께'],
      i: ['리그 생각보다 빨리 갔다', '이번 시즌 명장면 많았지', '마지막이라 그런지 아쉽다', '내년엔 더 위로 가자', '시즌 정리하는 기분', '끝까지 한 골 더'],
      u: ['마지막 경기 골 좋다', '시즌 마무리 골!', '유종의 미 보인다', '이렇게 끝내야지'],
      t: ['마지막까지 쉽지 않네', '끝까지 집중하자', '마지막 경기 지면 찝찝함'],
      W: ['리그 승리로 마무리!', '수고했다 올 리그', '다음 시즌도 함께 간다', '깔끔하게 끝냈다', '감독님 시즌 고생하셨어요'],
      D: ['무승부로 리그 마무리', '리그 수고했습니다', '다음 시즌 더 강해지자'],
      L: ['마지막이 좀 아쉽네', '그래도 시즌 수고 많았다', '다음 시즌엔 웃으면서 끝내자'] },
    rev: { k: ['지난번 진 거 갚아줄 차례', '오늘은 복수전', '{o}한테 빚 있다', '지난 맞대결 기억함', '이번엔 다르다 보여주자', '설욕하자 오늘'],
      u: ['복수 시작이다', '지난번 빚 갚는 중', '이거지, 설욕 가자'],
      W: ['복수 성공!!', '빚 갚았다 ㅋㅋ', '지난번 패배 씻었다', '이번엔 우리가 웃었다'],
      D: ['복수는 다음 기회에', '그래도 지진 않았다', '반은 갚았다'],
      L: ['또 졌네…', '{o} 우리 천적인가', '다음엔 꼭 갚는다', '이 팀만 만나면 왜 이래'] },
    mile: { k: ['이 방에서 같이 본 {n}번째 경기', '채팅방 {n}경기째 ㅋㅋ', '{n}경기 기념 승리 가자', '같이 본 지 벌써 {n}경기', '{n}경기째 출석 중'],
      W: ['{n}경기 기념 승리!', '{n}경기째 기념 승리 ㅋㅋ', '기념 경기 깔끔하게 이겼다'],
      D: ['{n}경기째는 무승부 ㅋㅋ', '기념 경기 아쉽네'],
      L: ['기념 경기인데 아쉽다', '{n}경기째 이런 날도 있지'] }
  };
  Object.keys(MT).forEach(function (k) { Object.keys(MT[k]).forEach(function (s0) { P['mt_' + k + '_' + s0] = MT[k][s0]; }); });
  function cl(n) { try { return Y.cleanName ? Y.cleanName(n || '') : String(n || ''); } catch (e) { return String(n || ''); } }
  // what kind of match this is (read once a match): a primary kind for most lines, plus a milestone / revenge note
  function mtRead(A, s, d) {
    var e = E(A); if (!e || e.mt) return e && e.mt; d = d || (Y.state && Y.state.data); var o = { main: '', rev: null, mile: 0, six: null, lg: false };
    try { var m = d && d.liveMatch && d.liveMatch.match; if (!m) return null; e.mt = o; var mh = m.mineHome != null ? !!m.mineHome : m.home === d.club, opp = cl(mh ? m.away : m.home);
      o.lg = !!(Y.mcLeagueMatch && Y.mcLeagueMatch(d, m)); o.m = m; o.mh = mh;
      var bm = null; try { bm = Y.bigMatch ? Y.bigMatch(d) : null; } catch (er) { }
      var T = d.table || [], me = T.filter(function (r) { return r.mine; })[0], or = T.filter(function (r) { return cl(r.team) === opp; })[0], st = d.status || {};
      if (o.lg && me && or && (st.played || 0) >= 5 && Math.abs((+me.pos || 0) - (+or.pos || 0)) <= 3 && Math.abs((+me.points || 0) - (+or.points || 0)) <= 3) o.six = { pos: +or.pos, gap: (+or.points || 0) - (+me.points || 0) };
      var fin = bm && bm.kind === 'final', last = o.lg && st.remaining === 1;   // remaining counts this match too
      o.main = fin ? 'fin' : last ? 'last' : o.six ? 'six' : '';
      var g = (d.next || []).concat(d.recent || []).filter(function (x) { return x && cl(x.opp) === opp; })[0], mt0 = g && (g.meetings || []).slice().sort(function (a, b) { return String(b.date || '') < String(a.date || '') ? -1 : 1; })[0];   // newest meeting
      if (mt0 && mt0.res === 'L' && String(mt0.date || '') < String(m.date || d.gameDate || '9')) o.rev = { gf: mt0.gf, ga: mt0.ga };
      if (Y.recordMatches && !/친선|friendl/i.test(String(m.comp || ''))) { var R = Y.recordMatches(d) || [], day = String(m.date || '').slice(0, 10), done = R.some(function (r) { return r && String(r.date || '').slice(0, 10) === day && cl(r.opp) === opp; }), n = R.length + (done ? 0 : 1);
        if (n >= 50 && (n % 50 === 0)) o.mile = n; }
    } catch (er) { }
    return o;
  }
  function mtSay(A, kind, sit, x, n, ms) { if (!kind || !MT[kind] || !MT[kind][sit]) return; var used = []; for (var i = 0; i < n; i++) { var w = A.pick(i % 2 ? 'crowd' : 'jjin'); if (w && used.indexOf(w) < 0) { used.push(w); var t = line('mt_' + kind + '_' + sit, x); if (t) A.say(w, t, ms + i * rint(2500, 5000)); } } }
  // C: what this match does to our place (league only): kick-off = 이기면 · 비기면 · 지면, after a goal = 지금 이대로면 + one more goal either way
  function stake(A, o, s, d, why) {
    d = d || (Y.state && Y.state.data); if (!o || !o.lg || !Y.flPlace || !d) return; var us = s.us || 0, ts = s.ts || 0, F = function (a, b) { try { var r = Y.flPlace(d, o.m, o.mh, a, b); return r && r.pos ? r.pos : 0; } catch (e) { return 0; } };
    var head = o.main === 'six' ? '⚖️ 승점 6점짜리' : o.main === 'last' ? '🏁 리그 최종전' : '⚖️ 순위 싸움', tx = '';
    if (why === 'kick') { var w = F(1, 0), dr = F(0, 0), l = F(0, 1); if (!w || !l) return; tx = head + ' · ' + (w === dr && dr === l ? '어떻게 끝나도 ' + w + '위' : w === dr ? '이기거나 비기면 ' + w + '위 · 지면 ' + l + '위' : dr === l ? '이기면 ' + w + '위 · 비기거나 지면 ' + l + '위' : '이기면 ' + w + '위 · 비기면 ' + dr + '위 · 지면 ' + l + '위'); }
    else { var c = F(us, ts), mx = Math.max(us, ts), tie = F(mx, mx), a = F(us + 1, ts), b = F(us, ts + 1); if (!c) return;   // after a goal: no head (the overlay slot is one line)
      tx = '⚖️ ' + us + '-' + ts + ' 이대로면 ' + c + '위' + (us === ts + 1 ? (tie && tie !== c ? ' · 동점 되면 ' + tie + '위' : '') : us === ts ? (a && a !== c ? ' · 넣으면 ' + a + '위' : '') + (b && b !== c ? ' · 먹으면 ' + b + '위' : '') : ts === us + 1 ? (tie && tie !== c ? ' · 동점 만들면 ' + tie + '위' : '') : ''); }
    pinB(A, { c: 'news', tx: tx }, tx, why === 'kick' ? 3500 : 2500);
  }
  function mtKick(A, s, d) {
    var e = E(A), o = mtRead(A, s, d); if (!o || e.mtk) return; e.mtk = 1; var x = { o: A.os(), cs: A.cs(), n: o.mile };
    if (o.main) mtSay(A, o.main, 'k', x, 3, 12000);
    if (o.rev) mtSay(A, 'rev', 'k', x, 1, 26000); if (o.mile) mtSay(A, 'mile', 'k', x, 1, 32000);
    var note = o.rev ? '🔁 복수전 · 지난 맞대결 ' + o.rev.gf + '-' + o.rev.ga + ' 패' : o.mile ? '🎖 감독 ' + o.mile + '번째 경기' : '';
    if (note) pinB(A, { c: 'news', tx: note }, note, 3000);
    if (o.main === 'six' || o.main === 'last') setTimeout(function () { try { stake(A, o, s, d, 'kick'); } catch (er) { } }, note ? 9000 : 0);
  }
  function mtGoal(A, s, d, side) { var e = E(A), o = e && (e.mt || mtRead(A, s, d)); if (!o) return; e.mg = e.mg || { u: 0, t: 0 };
    var lead = (s.us || 0) - (s.ts || 0), fits = side === 'u' ? lead <= 1 : lead <= 1 && lead >= -1;   // no '따돌린다' at 1-3, no '위기' at 3-1
    if (o.main && fits && e.mg[side] < 2) { e.mg[side]++; mtSay(A, o.main, side, { o: A.os(), cs: A.cs() }, 1, 7000); } else if (side === 'u' && o.rev && !e.mgr) { e.mgr = 1; mtSay(A, 'rev', 'u', { o: A.os() }, 1, 7000); }
    if (o.main === 'six' || o.main === 'last') stake(A, o, s, d, 'goal'); }
  // ── the room calls in here ──
  var RUN = {
    join: function (A, s, d) { return joinOpen(A, s, d); }, joinHit: function (A, g) { joinHit(A, g); },
    kick: function (A, s, d) { var e = E(A); if (!e || e.k) return; e.k = 1; try { if ((s.min || 0) <= 10) mtKick(A, s, d); else mtRead(A, s, d); } catch (er) { } var own = false; try { own = !!(Y.fcHas && Y.fcHas('chant')); } catch (er) { } if (own || Math.random() < 0.45) chant(A, s, 'ch', { cs: A.cs() }, rint(20000, 40000)); },
    tick: function (A, s, d) { var e = E(A); if (!e) return; pollTick(A, s); chantTick(A); A.pin();
      var lead = (s.us || 0) - (s.ts || 0), m = s.min || 0, o = e.mt || mtRead(A, s, d);
      if (o && o.main && !s.paused) { if (!e.mi1 && m >= 25 && m <= 38) { e.mi1 = 1; mtSay(A, o.main, 'i', { o: A.os(), cs: A.cs() }, 1, 500); } if (!e.mi2 && m >= 60 && m <= 75) { e.mi2 = 1; mtSay(A, o.main, 'i', { o: A.os(), cs: A.cs() }, 1, 500); } }
      if (!e.p65 && m >= 63 && m <= 72 && !s.paused) { e.p65 = 1; if (Math.random() < 0.75) pollOpen(A, s, '65'); }
      if (!e.late && m >= 80 && m <= 88) { if (lead === 0 || lead === -1) { e.late = 1; chant(A, s, 'chase', { cs: A.cs() }, 1500); } else if (lead >= 1 && m >= 84) { e.late = 1; chant(A, s, 'hold', { cs: A.cs() }, 1500); } } },
    poll: function (A, s) { return pollOpen(A, s, 'ht'); },
    mpoll: function (A, s) { return pollOpen(A, s, 'mgr'); }, mchant: function (A, s, p) { return p ? chant(A, s, 'pl', { cs: A.cs(), p: p }, 900) : false; },   // chat-play-v1
    big: function (A, s, d) { if (Math.random() < 0.5) { var p = topScorer(s, d); chant(A, s, p && Math.random() < 0.6 ? 'pl' : 'ch', { cs: A.cs(), p: p }, 2500); } },
    goalUs: function (A, s, d) { pollResolve(A, s, 'us'); mtGoal(A, s, d, 'u'); if (Math.random() < 0.4) { var g = s.scorerOK && s.g || ''; chant(A, s, 'goal', { cs: A.cs(), g: g || A.cs() }, 14000); } },
    goalThem: function (A, s, d) { pollResolve(A, s, 'them'); mtGoal(A, s, d, 't'); },
    end: function (A, s, k) { pollResolve(A, s, 'end'); var e = E(A), o = e && e.mt; if (!o) return; var r = k === 'ftW' ? 'W' : k === 'ftL' ? 'L' : 'D', x = { o: A.os(), cs: A.cs(), n: o.mile };
      if (o.main) mtSay(A, o.main, r, x, 2, 20000); if (o.rev) mtSay(A, 'rev', r, x, 1, 27000); if (o.mile) mtSay(A, 'mile', r, x, 1, 31000); },
    os: function (A, o) {   // ③ another ground: fanchat passes the score and the place this match's score gives
      var pl = null; try { pl = Y.flPlace && Y.mcLeagueMatch(o.d, o.m) ? Y.flPlace(o.d, o.m, o.mh, o.us, o.ts) : null; } catch (e) { pl = null; }
      var mn = parseInt(String(o.time || ''), 10), tx = '⚡ 다른 경기 · ' + o.home + ' ' + o.h + '-' + o.a + ' ' + o.away + (mn > 0 && mn <= 130 ? ' (' + mn + '\')' : '');
      if (pl && pl.pos) tx += pl.pos === 1 ? ' · 이대로면 우리가 1위!' : ' · 이대로면 우리 ' + pl.pos + '위' + (pl.mv > 0 ? ' ▲' + pl.mv : pl.mv < 0 ? ' ▼' + (-pl.mv) : '');
      pinB(A, { c: 'news', tx: tx }, tx, 400);
      if (pl && pl.pos && pl.mv) { var w = A.pick('jjin'); if (w) A.say(w, line(pl.mv > 0 ? 'osUp' : 'osDn', { n: pl.pos }), 6500); }
      return true; }
  };
  Y.fcPlus = { A: null, row: row, P: P, line: line, pinNow: pinNow, _chant: function (A, s0, k, x) { return chant(A, s0, k, x, 0); }, _poll: function (A, s0, w) { return pollOpen(A, s0, w); }, _new: function (id) { SAID = { id: id, t: {} }; }, _mt: function (A, s0, d) { var e = E(A); if (e) { e.mt = null; e.mtk = 0; } return mtRead(A, s0, d); }, _kick: function (A, s0, d) { mtKick(A, s0, d); }, _stake: function (A, s0, d, w) { stake(A, E(A).mt, s0, d, w); }, MT: MT,
    run: function (k, A, a, b) { Y.fcPlus.A = A; var f = RUN[k]; return f ? f(A, a, b) : false; } };
  Y.fcBet = function (kind, data) { try { return bet(kind, data); } catch (e) { try { Y.diag('fcplus', e); } catch (e2) { } return false; } };
})();
