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
    pvSay: ['{o} 간다', '{o} ㄱㄱ', '나는 {o} 쪽', '{o} 찍음', '당연히 {o}', '{o} 한 표', '고민 없이 {o}', '{o} 믿는다', '{o} 가자', '{o} 눌렀다', '나도 {o}', '{o} 말고는 없음', '{o} 무조건', '{o} 찍고 기도 중', '{o} 갑니다', '내 픽은 {o}', '{o} 아니면 이상함', '{o} 쪽에 걸어봄', '{o} 느낌 온다', '촉으로 {o}', '{o} 확신함', '오늘은 {o} 각', '{o} 쪽이 맞을 듯', '{o} 누름 ㅋㅋ', '{o} 콜', '일단 {o}', '{o} 밀어줍니다', '{o}에 표 던짐', '{o} 쪽 손', '흐름 보면 {o}'],
    pvWin: ['맞혔다 ㅋㅋ', '내 표가 맞았네', '투표 적중 ㅋㅋㅋ', '역시 내 감', '거봐 내가 뭐랬어', '이번 투표는 내 거', '감 좋다 오늘', '내 촉 살아있네', '투표 장인 ㅋㅋ', '맞힐 줄 알았다', '이거 맞힌 사람 손', '역시 흐름 읽었다', '내 표 일했다'],
    pvLose: ['틀린 사람 어디감 ㅋㅋ', '아 반대로 눌렀다', '다음 투표는 맞힌다', '투표 망했다 ㅋㅋ', '내 감 오늘 별로네', '이건 몰랐지', '반대쪽 눌렀다 ㅠ', '투표는 투표일 뿐', '내 표 어디 감', '촉이 죽었다', '다음엔 반대로 누름', '이번 건 억울하다'],
    // ③ 다른 경기
    osUp: ['{n}위 보인다', '순위 올라간다 ㄷㄷ', '{n}위 냄새 난다', '다른 경기장도 도와주네', '우리만 지키면 됨 집중', '이대로만 가자', '오늘 순위표 기대된다', '다른 경기장 땡큐', '순위표 새로고침 중', '오늘 판 좋다', '이대로 끝나라', '남은 시간 집중'],
    osDn: ['{n}위로 밀리면 안 됨', '다른 데도 이기네 긴장', '우리도 넣어야 됨', '쉽게 안 놔주네', '순위 싸움 빡세다', '남 신경 쓰지 말고 우리 거 하자', '경쟁 팀들 왜 다 이김', '순위 내려가면 안 돼', '우리가 이기면 됨', '저 팀 오늘 기세 좋네', '긴장 좀 해야겠다'],
    // ④ 응원가 (original chants only)
    ch: ['{cs}! {cs}! 짝짝 짝짝짝', '오오오 {cs} 오오오', '가자 {cs} 끝까지 가자', '우리는 {cs} 하나다', '일어나라 {cs}!', '라라라 {cs} 라라라', '{cs} 승리를 노래하자', '골 골 골 {cs}!', '여기는 {cs}의 밤', '심장이 뛴다 {cs}', '{cs} 앞으로! 앞으로!', '목이 터져라 {cs}', '{cs} 깃발을 올려라', '오늘 밤은 {cs}', '모두 일어나 {cs}', '박수 세 번 {cs}!', '{cs} 하나 되어', '끝까지 노래해 {cs}'],
    pl: ['{p}! {p}! 골 넣어줘~', '오오오 {p} 오오오', '우리의 {p}!', '{p}에게 공을 줘라', '{p} 한 방 보여줘', '{p} 이름을 외쳐라', '달려라 {p}!', '{p} 오늘 너의 날', '{p} 슛 때려!', '{p}! 한 번 더!'],
    chase: ['아직 안 끝났다 {cs}!', '한 골! 한 골! 한 골!', '포기는 없다 {cs}', '끝까지 밀어붙여라', '마지막까지 {cs}!', '들어간다 들어간다!', '시간은 우리 편이다', '아직 기회 있다 {cs}', '마지막 공격 간다', '목소리 더 크게!'],
    hold: ['지켜라 {cs}! 지켜라!', '버텨라 버텨라 끝까지', '휘슬까지 함께 간다', '{cs} 벽을 세워라', '조금만 더 {cs}!', '승점 세 개 지키자', '한 발 더 뛰어라', '끝까지 집중 {cs}', '이 점수 지켜내자', '휘슬 불어라 제발'],
    goal: ['오오오 {g}! 오오오', '{g}! {g}! {g}!', '골이다 {cs}! 노래하자', '{cs} 골! 골! 골!', '오늘의 영웅 {g}!', '{g} 사랑한다!', '오늘 밤 주인공 {g}', '골! 골! {cs}!', '{g} 이름 외쳐라']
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

  // ── rows ──
  function row(x, ov) {
    var p = x.px || {}, c = p.c || 'news', h;
    if (ov && p.pin) {   // pin-v1: on the game screen the slot is ONE line, so it sits under a pinned 비서 card without pushing the chat away
      var t1 = p.tx || '';
      if (c === 'hit') t1 = '🎯 YagoBet 적중 · ' + p.v;
      if (c === 'poll') { var tt = p.v.reduce(function (a, b) { return a + b; }, 0), q = String(p.q).replace(/^감독 투표 · /, '');
        t1 = p.res != null ? '✅ ' + q + ' ' + (p.res >= 0 ? p.o[p.res] + ' · 맞힌 사람 ' + pct(p.v[p.res], tt) + '%' : 'MOM ' + (p.why || '다른 선수')) : '📊 ' + q + ' ' + p.o.map(function (o, i) { return (p.me === i ? '✓' : '') + o + ' ' + pct(p.v[i], tt) + '%'; }).slice(0, 3).join(' · '); }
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
    if (p.res != null) { var me = p.me >= 0 ? (p.me === p.res ? ' · 나도 맞힘 🎉' : ' · 나는 빗나감') : '';
      return '<div class="pxq">📊 ' + esc(p.q) + '</div>' + o + '<div class="pxf pxr">✅ ' + (p.res >= 0 ? '결과 ' + esc(p.o[p.res]) + ' · 맞힌 사람 ' + pct(p.v[p.res], tot) + '%' : 'MOM은 ' + esc(p.why || '다른 선수') + ' · 아무도 못 맞혔어요') + me + '</div>'; }
    var f = num(tot) + '명 참여 · ' + (p.open ? (ov ? '매치센터 채팅에서 누를 수 있어요' : (p.me >= 0 ? '내 표 들어갔어요 · ' : '누르면 내 표도 들어가요 · ') + p.cl + '분까지') : '마감 · 결과 기다리는 중');
    return '<div class="pxq">📊 ' + esc(p.q) + '</div>' + o + '<div class="pxf">' + f + '</div>';
  }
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
    hold: function () { return { q: '감독 투표 · 이대로 지킬 수 있다?', o: ['지킨다', '한 골 먹는다'], a: ['지킨다', '한 골 먹는다'] }; }
  };
  function pollOpen(A, s, when) {
    var e = E(A); if (!e || e.pv.length >= 2) return false; var C = A.C(), cs = A.cs(), os = A.os(), lead = (s.us || 0) - (s.ts || 0);
    var ks = when === 'ht' ? ['f2h', 'res', 'g2h', 'mom'] : lead >= 1 ? ['hold', 'nx'] : ['nx', 'res'];
    ks = ks.filter(function (k) { return e.pv.indexOf(k) < 0; }); if (!R) R = Y.loadJson(RK, {}) || {}; var lru = R.pvk || [];
    ks.sort(function (a, b) { return lru.indexOf(a) - lru.indexOf(b); }); var k = null, def = null;
    for (var i = 0; i < ks.length && !def; i++) { def = PK[ks[i]](cs, os, s); k = def ? ks[i] : null; } if (!def) return false;
    lru = lru.filter(function (x) { return x !== k; }); lru.push(k); R.pvk = lru.slice(-4); try { Y.saveJson(RK, R); } catch (er) { }
    e.pv.push(k);
    // how the room leans: the favourite option by the score and the mood, never more than 72%
    var mood = A.mood(), sp = def.o.map(function () { return 0.6 + Math.random() * 0.8; });
    if (k === 'f2h' || k === 'res') sp[0] *= 1.4 + (mood - 50) / 80 + lead * 0.25; if (k === 'nx') sp[0] *= 1.2 + (mood - 50) / 90; if (k === 'hold') sp[0] *= 1.5 + lead * 0.3; if (k === 'g2h') sp[1] *= 1.3;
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
        if ((s.min || 0) >= p.cl && !s.paused) { p.open = false; p.pu = now + 8000; ch = true; } }
      if (ch && (!p.pa || now - p.pa > 1500 || !p.open)) { p.pa = now; repaint(A, x); } });
  }
  function pollResolve(A, s, ev) {   // ev: 'us' | 'them' (a goal) or 'end'
    var C = A.C(); if (!C) return; var lead = (s.us || 0) - (s.ts || 0);
    C.msgs.forEach(function (x) { var p = x.px; if (!p || p.c !== 'poll' || p.res != null) return; var r = null, why = '';
      if (p.k === 'f2h' && (s.min || 0) >= 46 && ev !== 'end') r = ev === 'us' ? 0 : 1;
      else if (p.k === 'f2h' && ev === 'end') r = (s.us || 0) + (s.ts || 0) > p.g0 ? null : 2;
      else if (p.k === 'nx' && ev === 'us') r = 0; else if (p.k === 'nx' && ev === 'end') r = 1;
      else if (p.k === 'hold' && ev === 'them') r = 1; else if (p.k === 'hold' && ev === 'end') r = 0;
      else if (ev === 'end' && p.k === 'res') r = lead > 0 ? 0 : lead < 0 ? 2 : 1;
      else if (ev === 'end' && p.k === 'g2h') { var g = (s.us || 0) + (s.ts || 0) - p.g0; r = g <= 0 ? 0 : g === 1 ? 1 : 2; }
      else if (ev === 'end' && p.k === 'mom') { var b = s.best && s.best.name; r = p.nm ? p.nm.indexOf(b) : -1; if (r < 0) { r = -1; why = (b ? (Y.lastName ? Y.lastName(b) : b) : ''); } }
      if (r == null) return;
      p.open = false; p.res = r; p.why = why; var dl = ev === 'end' ? 9000 : 2500;
      setTimeout(function () { p.ps = Date.now(); p.pu = p.ps + 30000; repaint(A, x); }, dl);   // the box comes back on top with the answer
      var w1 = A.pick('jjin'), w2 = A.pick('crowd'); if (w1) A.say(w1, line('pvWin'), (ev === 'end' ? 9000 : 2500) + 1800); if (w2 && w2 !== w1 && Math.random() < 0.6) A.say(w2, line('pvLose'), (ev === 'end' ? 9000 : 2500) + 3600);
    });
  }
  // a click on an option (main window only; the overlay shows the bars)
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-fcpv]') : null; if (!t) return; e.preventDefault();
    var A = Y.fcPlus && Y.fcPlus.A, C = A && A.C(); if (!C) return; var sp = String(t.getAttribute('data-fcpv')).split(':'), mid = +sp[0], oi = +sp[1];
    var x = C.msgs.filter(function (m) { return m.id === mid; })[0], p = x && x.px; if (!p || p.c !== 'poll' || !p.open || !(oi >= 0 && oi < p.o.length)) return;
    if (p.me >= 0) p.v[p.me] = Math.max(0, p.v[p.me] - 1); p.me = oi; p.v[oi]++; repaint(A, x);
  });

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
  // ── the room calls in here ──
  var RUN = {
    kick: function (A, s, d) { var e = E(A); if (!e || e.k) return; e.k = 1; var own = false; try { own = !!(Y.fcHas && Y.fcHas('chant')); } catch (er) { } if (own || Math.random() < 0.45) chant(A, s, 'ch', { cs: A.cs() }, rint(20000, 40000)); },
    tick: function (A, s, d) { var e = E(A); if (!e) return; pollTick(A, s); chantTick(A); A.pin();
      var lead = (s.us || 0) - (s.ts || 0), m = s.min || 0;
      if (!e.p65 && m >= 63 && m <= 72 && !s.paused) { e.p65 = 1; if (Math.random() < 0.75) pollOpen(A, s, '65'); }
      if (!e.late && m >= 80 && m <= 88) { if (lead === 0 || lead === -1) { e.late = 1; chant(A, s, 'chase', { cs: A.cs() }, 1500); } else if (lead >= 1 && m >= 84) { e.late = 1; chant(A, s, 'hold', { cs: A.cs() }, 1500); } } },
    poll: function (A, s) { return pollOpen(A, s, 'ht'); },
    big: function (A, s, d) { if (Math.random() < 0.5) { var p = topScorer(s, d); chant(A, s, p && Math.random() < 0.6 ? 'pl' : 'ch', { cs: A.cs(), p: p }, 2500); } },
    goalUs: function (A, s, d) { pollResolve(A, s, 'us'); if (Math.random() < 0.4) { var g = s.g || ''; chant(A, s, 'goal', { cs: A.cs(), g: g || A.cs() }, 14000); } },
    goalThem: function (A, s) { pollResolve(A, s, 'them'); },
    end: function (A, s) { pollResolve(A, s, 'end'); },
    os: function (A, o) {   // ③ another ground: fanchat passes the score and the place this match's score gives
      var pl = null; try { pl = Y.flPlace && Y.mcLeagueMatch(o.d, o.m) ? Y.flPlace(o.d, o.m, o.mh, o.us, o.ts) : null; } catch (e) { pl = null; }
      var mn = parseInt(String(o.time || ''), 10), tx = '⚡ 다른 경기 · ' + o.home + ' ' + o.h + '-' + o.a + ' ' + o.away + (mn > 0 && mn <= 130 ? ' (' + mn + '\')' : '');
      if (pl && pl.pos) tx += pl.pos === 1 ? ' · 이대로면 우리가 1위!' : ' · 이대로면 우리 ' + pl.pos + '위' + (pl.mv > 0 ? ' ▲' + pl.mv : pl.mv < 0 ? ' ▼' + (-pl.mv) : '');
      pinB(A, { c: 'news', tx: tx }, tx, 400);
      if (pl && pl.pos && pl.mv) { var w = A.pick('jjin'); if (w) A.say(w, line(pl.mv > 0 ? 'osUp' : 'osDn', { n: pl.pos }), 6500); }
      return true; }
  };
  Y.fcPlus = { A: null, row: row, P: P, line: line, pinNow: pinNow, _chant: function (A, s0, k, x) { return chant(A, s0, k, x, 0); }, _poll: function (A, s0, w) { return pollOpen(A, s0, w); }, _new: function (id) { SAID = { id: id, t: {} }; },
    run: function (k, A, a, b) { Y.fcPlus.A = A; var f = RUN[k]; return f ? f(A, a, b) : false; } };
  Y.fcBet = function (kind, data) { try { return bet(kind, data); } catch (e) { try { Y.diag('fcplus', e); } catch (e2) { } return false; } };
})();
