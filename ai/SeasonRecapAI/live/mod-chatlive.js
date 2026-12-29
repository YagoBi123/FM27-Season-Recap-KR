/* 💬 경기 방 · chatlive-v1 (jacob 12-05 "다양성이나 리얼리스틱하게"): loaded when a match starts, never at app start.
   Fan chat: each person types the same way all match (habits), lines built from what this match really showed
   (shots, xG, ratings, earlier chances, live table), @replies to each other and "told you so" follow-ups.
   비서: recalls what she said earlier, explains FM's player signals (body language, stamina, cards) in plain words,
   and a 3-line summary after the final whistle. Numbers only from FM's own match data (no hidden attributes). */
(function () {
  var Y = window.YG; if (!Y || Y.chatLive) return;
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function chance(p) { return Math.random() < p; }
  function last(n) { var p = String(n || '').trim().split(/\s+/); return p[p.length - 1] || ''; }
  function hash(s) { var h = 7; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function f2(v) { return v == null || isNaN(v) ? null : (+v).toFixed(2); }
  function josa(w, a, b) { var c = String(w || '').charCodeAt(String(w || '').length - 1); return w + (c >= 0xAC00 && c <= 0xD7A3 ? ((c - 0xAC00) % 28 ? a : b) : b); }

  // ── A. habits: a nick always types one way (from the nick itself, so a regular keeps it across matches) ──
  var HAB = ['kk', 'nosp', 'dots', 'tilde', 'excl', 'plain', 'cho', 'slang', 'emo', 'plain', 'kk', 'slang'];
  var SLANG = [[/너무/g, '넘'], [/그냥/g, '걍'], [/진짜/g, '찐'], [/뭐야/g, '머야'], [/무슨/g, '먼'], [/근데/g, 'ㄱㄷ'], [/어떡해/g, '어캄'], [/모르겠/g, '모르겟'], [/했다/g, '햇다'], [/있다/g, '잇다']];
  function hab(h, who, md) {
    if (!h || !who || h.indexOf('<') >= 0 || who.staff || /^(press|caster|bj|mgr)$/.test(who.per) || /^[\[ㅋㅎ]/.test(h) || h.length <= 3) return null;
    var k = who.hab || (who.hab = HAB[hash(who.nick) % HAB.length]), end = /[ㅋㅠㅎ?!~.]$/.test(h), r = Math.random(); md = md == null ? 50 : md;
    if (r < 0.15) return null;   // now and then the old mixed way
    if (k === 'kk') return end ? h : h + (chance(0.3) ? '' : ' ') + 'ㅋ'.repeat(2 + (hash(who.nick) % 4));
    if (k === 'nosp') return h.length <= 18 ? h.replace(/ /g, '') : h;
    if (k === 'dots') return end || md >= 62 ? h : h + '..';   // a sigh, never on a big moment
    if (k === 'tilde') return end ? h : h + '~';
    if (k === 'excl') return /[?ㅋㅠ]$/.test(h) ? h : h.replace(/!*$/, '') + (chance(0.5) ? '!!' : '!!!');
    if (k === 'cho') return chance(0.45) && !/^(ㄹㅇ|ㅇㅇ|ㅇㅈ)/.test(h) ? rnd(['ㄹㅇ ', 'ㅇㅇ ', 'ㄹㅇㅋㅋ ']) + h : chance(0.3) && !end ? h + ' ㄷㄷ' : h;
    if (k === 'slang') { SLANG.forEach(function (s) { h = h.replace(s[0], s[1]); }); return h; }
    if (k === 'emo') { return end ? h : h + ' ' + rnd(md >= 62 ? ['🔥', '👏', '😆'] : md < 42 ? ['😭', '🙏', '😩'] : ['👀', '😬']); }
    return h;   // plain: a calm writer
  }

  // ── B. what this match showed ──
  var M = { id: null, mo: [], claim: [], said: {}, hotTo: 0 };
  function reset(C) { if (M.id !== C.id) M = { id: C.id, mo: [], claim: [], said: {}, hotTo: 0 }; }
  var HOT = /^(kick|goal|conc|bigU|bigT|redU|redT|half|half2|ftW|ftD|ftL|pen)/;
  function note(sit, x, C) {
    reset(C); var s = C.snap || {}; if (HOT.test(sit) || (sit === 'late' && Math.abs((s.us || 0) - (s.ts || 0)) <= 1)) { M.hotTo = Date.now() + 180000; C.hotTo = M.hotTo; }   // fold-calm-v1 (jacob 12-07 "막 왔다갔다"): the chat stayed open 45 s after a big moment, so it kept opening and folding; now it folds only after 3 quiet minutes
    if (/^(goal|conc|bigU|bigT|redU|redT)$/.test(sit)) M.mo.push({ k: sit, t: s.min || 0, p: (x && (x.g || x.p)) || (sit === 'goal' ? s.g : '') || '' });
    if (sit === 'goal' || sit === 'conc') follow(sit, C);
  }
  // A previous xG chance on the same side, not a count of missed shots or fans' guesses.
  function beforeGoal(C,k) {
    if (!C || C.spW || !C.snap || !C.snap.scoreOK || C.id!==M.id) return false;
    var j=M.mo.length-1, e=M.mo[j];
    if (!e || e.k!==k || !(e.t>0) || C.snap.min-e.t>2 || e.t>C.snap.min) return false;
    for (--j;j>=0;j--) {
      var p=M.mo[j];
      if (!(p.t>0) || p.t>=e.t || e.t-p.t>6 || /^(goal|conc)$/.test(p.k)) break;
      if (p.k===(k==='goal'?'bigU':'bigT')) return true;
    }
    return false;
  }
  function lgMatch(C) { try { return /리그/.test(String(C.econ.parts[1][2] || '')); } catch (e) { return false; } }
  function pick(L) { L = L.filter(function (t) { return t && !M.said[t] && t.length <= 21; }); if (!L.length) return null; var t = rnd(L); M.said[t] = 1; return t; }
  function line(sit, C) {
    if (!C || C.spW || !C.snap || !C.snap.scoreOK || C.snap.so) return null;
    reset(C); var s = C.snap || {}, cs = C.ctx.cs, o = C.ctx.os, mn = s.min || 0, L = [], dU = (s.us || 0) - (s.ts || 0);
    var best = s.best && s.best.rating >= 7.4 ? s.best : null, lows = (s.men || []).filter(function (p) { return p.rating != null && p.rating <= 6.1; }), low = mn >= 30 && lows.length ? lows[0] : null;
    var lm = M.mo.filter(function (m) { return mn - m.t >= 4; }), lb = lm.filter(function (m) { return m.k === 'bigU'; }).pop(), lt = lm.filter(function (m) { return m.k === 'bigT'; }).pop(), lc = lm.filter(function (m) { return m.k === 'conc'; }).pop();
    var xg = f2(s.xg), oxg = f2(s.oxg);
    if (/^idle/.test(sit)) {
      if (s.shOK && s.oshOK && s.sh - s.osh >= 4 && dU <= 0) L.push('슈팅 ' + s.sh + ':' + s.osh + '인데 아쉽다', '우리 슈팅 벌써 ' + s.sh + '개');
      if (s.oshOK && s.osh === 0 && mn >= 15) L.push('상대 슈팅 아직 없네');
      if (s.poss >= 60 && s.poss <= 100) L.push('점유율 ' + Math.round(s.poss) + '% 공 우리 거', '공은 우리가 다 갖고 있음'); else if (s.poss != null && s.poss <= 40) L.push('점유율 ' + Math.round(s.poss) + '%… 공 좀 잡자');
      if (xg && oxg && s.xg - s.oxg >= 0.8 && dU <= 0) L.push('기대득점은 우리가 앞서는데');
      if (xg && oxg && s.oxg - s.xg >= 0.8 && dU >= 0) L.push('상대 xG가 더 높긴 하네');
      if (best) L.push(last(best.name) + ' 평점 ' + (+best.rating).toFixed(1) + ' ㄷㄷ', '오늘 ' + last(best.name) + ' 날아다님');
      if (low) L.push(last(low.name) + ' 오늘 좀 안 풀리네', last(low.name) + ' 평점 ' + (+low.rating).toFixed(1) + '… 힘내');
      if (lb && lb.t>0) L.push(lb.t + '분 ' + (lb.p ? last(lb.p) + ' ' : '') + '그거 들어갔어야', '아까 ' + lb.t + '분 찬스 아직 생각남');
      if (lt && lt.t>0) L.push(lt.t + '분 장면 심장 철렁했어');
      if (lc && lc.t>0 && dU < 0) L.push(lc.t + '분 실점 다시 봐도 화남');
      if (lgMatch(C) && s.livePos && mn >= 20) L.push('실시간 순위 ' + s.livePos + '위네');
      if (mn >= 40 && mn <= 45 && /first.?half|^1h$|^전반/i.test(s.per)) L.push('하프타임 전에 하나만', '전반 끝나기 전에 제발');
      if (mn >= 58 && mn <= 72 && dU <= 0) L.push('후반 흐름이 궁금하네');
      if (mn >= 83 && dU === 0) L.push('지금 골 나오면 진짜 크다');
      if (mn >= 83 && dU === 1) L.push('1골 차 제일 무섭다', '시계 왜 이렇게 느림');
    } else if (sit === 'goal') {
      if (s.scorerOK && s.g) L.push('{g} 이름 부를 맛 난다');
      if (dU === 1) L.push('우리가 앞선다!');
      if (dU === 0) L.push('동점!!! 다시 시작', '따라잡았다!!');
    } else if (sit === 'conc') {
      if (s.oshOK && s.osh > 0 && s.osh <= 3) L.push('상대 슈팅 ' + s.osh + '개에 실점이라니');
      if (dU > 0) L.push('아직 ' + s.us + '-' + s.ts + ' 이기고 있다', '진정 아직 앞서 있음');
      if (lt) L.push('아까부터 불안하더니');
    } else if (sit === 'bigU') {
      var n = M.mo.filter(function (m) { return m.k === 'bigU'; }).length;
      if (n >= 2) L.push('이번 기회도 아깝다');
      if (s.shOK && s.sh >= 8 && dU <= 0) L.push('슈팅 ' + s.sh + '개째… 하나만');
    } else if (sit === 'bigT') {
      if (lt) L.push('상대 찬스 또 나왔네');
    } else if (sit === 'half') {
      if (s.shOK && s.oshOK) L.push('전반 슈팅 ' + s.sh + ':' + s.osh); if (s.poss != null && s.poss <= 100) L.push('전반 점유 ' + Math.round(s.poss) + '%'); if (xg && oxg) L.push('전반 xG ' + xg + ':' + oxg);
      if (best) L.push('내 전반 MVP는 ' + last(best.name));
    }
    return pick(L);
  }

  // ── C. @replies and "told you so" ──
  var WORRY = /불안|무섭|위험|조심|제발|걱정|쫄|ㅠ|큰일|뚫/, HYPE = /이긴다|간다|가즈아|미쳤|끝났다|압살|쉽다|레전드|여유/, BLAME = /왜 저|빼|교체 좀|못하|답답|감독 뭐/;
  function plain(h) { return String(h || '').replace(/<[^>]*>/g, '').trim(); }
  function heard(msg, C) {
    try { reset(C); var t = plain(msg.html), w = msg.who; if (!w || w.staff || w.per === 'mom' || w.per === 'rival') return; var s = C.snap || {};
      var k = WORRY.test(t) ? 'worry' : HYPE.test(t) ? 'hype' : null; if (!k) return;
      M.claim.push({ w: w, k: k, t: s.min || 0, at: Date.now() }); if (M.claim.length > 12) M.claim.shift(); } catch (e) { }
  }
  function follow(sit, C) {
    var s = C.snap || {}, now = Date.now(), c = M.claim.filter(function (x) { return (s.min || 0) - x.t <= 15 && now - x.at > 20000 && !x.done; });
    var hit = c.filter(function (x) { return sit === 'conc' ? x.k === 'worry' || x.k === 'hype' : x.k === 'worry'; }).pop(); if (!hit) return;
    hit.done = 1; var tx = sit === 'conc' ? (hit.k === 'worry' ? rnd(['거봐 불안하댔지', '내 말 맞잖아 ㅠ', '이럴 줄 알았다']) : rnd(['설레발 친 내 잘못임', '내가 입 털어서 그럼 ㅠ'])) : rnd(['괜히 쫄았네 ㅋㅋ', '불안하다던 거 취소', '역시 믿어야 했다']);
    C.q.push({ at: now + 3200 + Math.random() * 2500, who: hit.w, tpl: tx, x: {}, sit: sit === 'conc' ? 'conc' : 'goal' }); C.q.sort(function (a, b) { return a.at - b.at; });
  }
  // coach-fan-v1 · These prompts are tied to known tips, never inferred from chat text.
  // Use the room's career-wide pickFresh history for both halves of the conversation.
  var ASKS = {
    halfshots: [
      '후반 슈팅은 좀 어때?', '후반엔 찬스가 좋았나?', '후반 xG는 얼마야?', '후반에 잘 만든 슛 있어?',
      '후반만 보면 기회 좀 났어?', '후반 슛은 위협적이었나?', '후반 슈팅 질은 어떤 편?', '후반 찬스 괜찮았어?',
      '슈팅은 느는데 찬스도 좋아졌나?', '후반에 골 넣을 만했나?', '후반 기회는 어느 정도야?', '후반 xG만 볼 수 있나?',
      '후반 슈팅 수랑 xG는?', '후반만 보면 잘 쐈어?', '후반엔 슛이 좀 날카롭나?', '후반 기회 좋았던 거 맞아?',
      '후반 슛만 따지면 어때?', '후반에 찬스 많이 났나?', '후반 기대 득점은 어때?', '후반 슈팅은 실속 있나?'
    ],
    blocked: [
      '수비에 막힌 슛 많아?', '우리 슛 몇 개나 막혔지?', '수비에 막힌 슛은 몇 개야?', '슛이 수비에 자꾸 걸리나?',
      '슈팅 길이 많이 막혔어?', '수비 맞은 슛 몇 개야?', '우리 슛이 수비에 걸려?', '슛할 때 앞이 막혀 있나?',
      '수비 블록이 많은 편이야?', '우리 슛 자꾸 걸리는 거야?', '슛이 수비를 못 뚫나?', '수비가 몇 번이나 막았지?',
      '슛 길이 잘 안 열리나?', '상대 블록 몇 개나 돼?', '슛이 자꾸 수비 맞지 않아?', '수비에 걸린 게 몇 번이지?',
      '슛을 수비가 다 읽나?', '상대 수비가 잘 막고 있나?', '막힌 슛 비중이 큰가?', '우리 슈팅 자주 차단돼?'
    ],
    long: [
      '우리 중거리 몇 개야?', '멀리서 너무 자주 차나?', '중거리 비중이 높아?', '우리 슛 거리 좀 먼가?',
      '먼 데서 몇 번이나 찼지?', '중거리 많이 나온 편이야?', '슛이 좀 멀다 싶지 않아?', '중거리 슛 자주 때리나?',
      '우리 중거리 많지 않아?', '중거리 비율이 어때?', '우리 슛은 주로 멀리서야?', '멀리서 꽤 많이 쐈나?',
      '중거리 슛이 몇 번이지?', '우리 너무 멀리서 때려?', '슛 거리가 먼 편인가?', '중거리가 절반은 되나?',
      '멀리서 차는 게 많아?', '오늘 중거리 몇 번 나왔어?', '중거리가 얼마나 돼?', '우리 슛 좀 멀지 않나?'
    ],
    aim: [
      '우리 유효 슈팅 몇 개야?', '골문 안으로는 몇 번 갔지?', '유효 슛 비중이 어때?', '우리 슛 정확도 괜찮아?',
      '슈팅한 만큼 유효 슛 나와?', '유효 슈팅은 좀 쌓였나?', '골문으로 간 슛이 적어?', '오늘 유효 슛 몇 번이지?',
      '유효 슈팅 비율 낮아?', '골문 쪽으로 잘 차고 있나?', '우리 유효 슛은 얼마나 돼?', '유효 슈팅이 적은 편인가?',
      '유효 슛이 몇 개나 됐지?', '우리 슛 좀 부정확한가?', '슈팅 수에 비해 유효 슛은?', '제대로 간 슛은 몇 개야?',
      '우리 슛 골문으로 잘 가?', '유효 슈팅 많이 부족해?', '유효 슛으로 보면 어때?', '유효 슈팅 기록 좀 볼까?'
    ],
    farshots: [
      '슈팅은 많은데 xG는?', '우리 xG 지금 몇이야?', '우리 슛은 실속 있나?', '찬스의 질은 괜찮은가?',
      '기대 득점도 꽤 쌓였어?', '슈팅 수만큼 xG도 나와?', '찬스가 좀 아쉬운 편인가?', '우리 쏜 만큼 위협적이야?',
      '슈팅한 거 치고 xG 낮아?', '우리 xG 합치면 얼마야?', '슛 하나하나 질은 어때?', '우리 슛들 위협적이었나?',
      '진짜 골 넣을 만했어?', '슛에 비해 찬스는 어때?', '기회가 잘 나고 있는 건가?', '우리 슈팅 내용은 괜찮아?',
      '오늘 슛은 질도 좋은 편?', '기대 득점은 좀 나왔나?', '슈팅 수랑 xG 같이 보면?', '슛은 꽤 쐈는데 찬스는?'
    ]
  };
  var REACTIONS = {
    quality: [
      '아 슈팅 수만 봤네', '그럼 한 번 더 주자', '좀 더 좋은 자리 만들자', '아 그래서 덜 위협적이구나',
      '일단 찬스부터 만들자', '좋은 기회 하나만 더', '공 한 번 더 돌려 보자', '슛 숫자에 속을 뻔',
      '생각보다 찬스가 약했네', '아 나도 이제 알겠다', '그러면 좀 더 만들어야지', '쏜 만큼은 아니었네',
      '좋은 슛 하나가 필요하네', '그럼 급하게 찰 건 없네', '이래서 xG도 보는구나', '한 번 더 내주면 좋겠다',
      '숫자 보니까 이해되네', '다음엔 더 좋은 찬스 보자', '아 슛만 많았구나', '기회부터 제대로 만들자'
    ],
    blocked: [
      '아 수비에 걸린 거구나', '그럼 옆으로 한 번 빼자', '슛 길 열고 차야겠네', '상대 수비 꽤 잘 막네',
      '공 한 번 돌려야겠다', '아 그래서 막혔구나', '한 박자 늦춰도 되겠네', '다음엔 옆에 보자',
      '그럼 수비부터 끌어내자', '막힌 게 많긴 하네', '아 공간이 좀 필요하네', '한 번 더 주면 뚫릴 듯',
      '좌우로 좀 벌려 보자', '수비 피해서 차 보자', '그러면 패스 한 번 더', '앞에 막히면 돌리자',
      '수비가 발 잘 대네', '아 슛 길이 문제구나', '다음엔 각 좀 만들자', '비어 있는 쪽 찾아보자'
    ],
    long: [
      '아 멀리서 많이 찼네', '그럼 좀 더 들어가자', '한 번 더 주고 차자', '다음엔 가까이서 보자',
      '거리 좀 좁혀야겠다', '그럼 안쪽 먼저 보자', '아 중거리가 많긴 하네', '이제 박스 안까지 가 보자',
      '너무 멀면 주고 가자', '한 번 더 좁히고 쏘자', '그 정도면 멀긴 하다', '이젠 가까이 붙어 보자',
      '먼 데선 패스부터 보자', '아 그래서 말한 거구나', '안쪽에 한 번 찔러 주자', '다음엔 더 들어가서 차자',
      '좀 더 가까이 가도 되겠다', '중거리 비중이 꽤 되네', '슛보다 패스 한 번 더', '박스 안에서 한 번만'
    ],
    aim: [
      '골문 안으로 하나만 가자', '유효 슛이 아쉽긴 하네', '그럼 다음엔 정확하게', '한 번만 침착하게 차자',
      '아 골문 쪽이 적었구나', '슈팅 수만 보면 안 되네', '일단 골대 안으로 가자', '그러면 각부터 만들자',
      '다음 슛은 골문으로', '침착하게 하나만 넣자', '아 좀 더 정확해야겠네', '이번엔 힘 빼고 차 보자',
      '그럼 좋은 자리부터 찾자', '유효 슈팅 하나 더 가자', '아 숫자 보니까 알겠네', '자 이번엔 골문 보자',
      '한 번만 잘 맞아 보자', '골문 보고 차자 얘들아', '정확도가 아쉽네 진짜', '다음엔 제대로 가 보자'
    ]
  };
  function question(topic, fresh) {
    return Object.prototype.hasOwnProperty.call(ASKS, topic) ? fresh(ASKS[topic]) : '';
  }
  function talk(C, q, fresh) {
    if (q) {
      // One actual question row and a confirmed coach feed, never free chat or an echo.
      var msg = C.msgs.slice(-30).find(function (m) { return m.qa === 1 && m.id === q.row; });
      if (!msg || !msg.who || msg.who.nick !== q.nick || msg.who.mutedTill > Date.now() ||
          C.msgs.slice(-2).some(function (m) { return m.who === msg.who; })) return null;
      var fd = Y.loadJson('yagobi.cofeed', null), r = fd && fd.ev && fd.ev.reply;
      if (!q.seq || !r || fd.id !== C.id || fd.seq !== q.seq || r.id !== C.id || r.row !== q.row ||
          r.topic !== q.topic || r.turn !== q.turn || r.sec !== q.sec) return null;
      var pool = REACTIONS[q.topic === 'halfshots' || q.topic === 'farshots' ? 'quality' : q.topic];
      return Array.isArray(pool) ? { at: Date.now(), who: msg.who, tpl: fresh(pool), x: {}, sit: 'idle', echo: 1, qa: 2 } : null;
    }
    reset(C); var s = C.snap || {}, mm = C.msgs.slice(-8).filter(function (m) { return m.who && m.html && !m.who.staff && m.who.per !== 'mom' && m.who.per !== 'rival' && String(m.who.nick || '').length <= 10 && Date.now() - (m.at || 0) < 40000 && !m.rep && !m.qa; });
    var tg = mm.pop(); if (!tg) return null; var t = plain(tg.html), dU = (s.us || 0) - (s.ts || 0), at = '@' + tg.who.nick + ' ', L = [];
    if (WORRY.test(t)) { if (s.sh > s.osh + 2) L.push(at + '슈팅 ' + s.sh + ':' + s.osh + '임 진정'); if (dU > 0) L.push(at + '이기고 있잖아 ㅋㅋ'); L.push(at + '나도 불안함 ㅠ', at + '괜찮아 믿자'); }
    else if (HYPE.test(t)) { L.push(at + '설레발 금지 ㅋㅋ', at + 'ㄹㅇ 오늘 된다'); if (dU <= 0) L.push(at + '아직 ' + s.us + '-' + s.ts + '임 ㅋㅋ'); }
    else if (BLAME.test(t)) { if (s.best) L.push(at + last(s.best.name) + ' 평점 ' + (+s.best.rating).toFixed(1) + '임'); L.push(at + '그 정도는 아님', at + '222'); }
    else if (/\?$/.test(t)) L.push(at + '몰라 ㅋㅋ', at + '나도 궁금', at + '그거 나도 물어보려 했는데');
    else return null;
    var who = null, R = C.roster.filter(function (r) { return !r.staff && r !== tg.who && r.per !== 'mom' && r.per !== 'rival' && !(r.mutedTill > Date.now()); }); if (R.length) who = rnd(R); if (!who) return null;
    L = L.filter(function (x) { return x.length <= 22 && !M.said[x]; }); if (!L.length) return null; var tx = rnd(L); M.said[tx] = 1;
    tg.rep = 1; return { at: Date.now(), who: who, tpl: tx, x: {}, sit: 'idle', echo: 1 };
  }

  // ── E. 비서: memory, FM's signals, after the whistle ──
  var BAD = /긴장|불안|초조|좌절|실망|화남|분노|지침|자만|무기력|낙담|Nervous|Frustrat|Angry|Complacent|Lacking|Subdued|Tired/i, GOOD = /의욕|자신|집중|단호|열정|Motivat|Confident|Focused|Fired/i;
  var BODY = [
    [/긴장|불안|초조|Nervous/i, '긴장한 모습이에요', '다음 플레이에 눈이 가네요'],
    [/좌절|실망|낙담|Frustrat|Subdued/i, '풀이 죽어 보여요', '표정이 풀리는지 볼게요'],
    [/화남|분노|Angry/i, '감정이 올라온 모습이에요', '다음 경합이 신경 쓰이네요'],
    [/자만|Complacent/i, '조금 느슨해 보여요', '집중력이 돌아오는지 볼게요'],
    [/지침|무기력|Lacking|Tired/i, '기운이 떨어져 보여요', '움직임을 지켜볼게요']
  ];
  function coTick(d, m, mh, cur, min, us, ts) {
    var ev = Y.said7 && Y.said7.coach7(d, m, mh, cur);
    if (ev) return ev;
    var men = (mh ? m.hMen : m.aMen) || []; cur.clBody = cur.clBody || {}; cur.clAt = cur.clAt == null ? -99 : cur.clAt;
    // 비서②: FM's own body-language word for one of ours turned bad → observation only (once a man, 15 minutes apart)
    if (min - cur.clAt >= 15) for (var i = 0; i < men.length; i++) { var p = men[i]; if (!p || !p.body || p.red || cur.clBody[p.name]) continue; var b = BODY.filter(function (x) { return x[0].test(p.body); })[0];
      if (b) { cur.clBody[p.name] = 1; cur.clAt = min; return { k: 'fmsig', cls: 'bad', title: 'FM 신호', raw: 1, text: Y.esc(last(p.name)) + ' 선수가 ' + b[1] + '. ' + b[2] + '.' }; } }
    // E: a warning that came true / advice that worked, said once each
    var pr = (cur.log || []).filter(function (l) { return l.k === 'press'; })[0], pm = pr ? parseInt(pr.when, 10) : NaN;
    if (pr && !isNaN(pm) && cur.clPm !== pm) { cur.clPm = pm; cur.clTs0 = ts; cur.clPress = 0; }   // a new warning: remember the score then
    if (cur.clPm != null && ts > cur.clTs0) cur.clPress = 1;   // it came true (the conceded line says so)
    if (cur.clPm != null && !cur.clPress && min - cur.clPm >= 10 && min - cur.clPm <= 25) { cur.clPress = 1; cur.clAt = min; return { k: 'recall', cls: 'good', title: '아까 그 흐름', raw: 1, text: cur.clPm + '분에 걱정한 상대 흐름, 실점 없이 넘겼어요. 잘 버텼어요.' }; }
    return null;
  }
  function coRecall(ev, cur, min) {
    if (Y.said7 && Y.said7.recall7(ev, cur)) return null;
    var gm = parseInt(ev.when, 10); if (isNaN(gm)) gm = min; min = gm;   // the goal's own minute (a held-back goal is told a few seconds late)
    var lg = (cur.log || []).filter(function (l) { return l !== ev; }), pr = lg.filter(function (l) { return l.k === 'press'; })[0], pm = pr ? parseInt(pr.when, 10) : NaN;
    if (ev.k === 'conceded' && pr && !isNaN(pm) && pm <= min && min - pm <= 12 && !cur.clC) { cur.clC = 1; return '아까 ' + pm + '분에 걱정한 그 흐름이었어요.'; }
    var tp = lg.filter(function (l) { return /^(push|chase|chase2|sterile|blocked|red-them)/.test(String(l.k || '')) || /공격|측면|급하게|밀어/.test(String(l.title || '')); })[0], tm = tp ? parseInt(tp.when, 10) : NaN;
    if ((ev.k === 'goal' || ev.k === 'lead2') && tp && !isNaN(tm) && tm <= min && min - tm <= 20 && !cur.clG) { cur.clG = 1; return tm + '분에 짚었던 흐름도 다시 볼 만해요.'; }
    return null;
  }
  function post3(d, m, mh, us, ts) {
    var st = function (h, k) { var s = h ? m.hStats : m.aStats; return s && s[k] != null && !isNaN(s[k]) ? +s[k] : null; };
    var men = ((mh ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.rating != null; }).sort(function (a, b) { return b.rating - a.rating; });
    var xg = st(mh, 'ExpectedGoals'), ox = st(!mh, 'ExpectedGoals'), sh = st(mh, 'TotalShots') || 0, osh = st(!mh, 'TotalShots') || 0, sot = st(mh, 'ShotsOnTarget'), ps = st(mh, 'PassCompletionPercentage'), po = st(mh, 'TotalPossession');
    var good = men[0] ? last(men[0].name) + ' 평점 ' + men[0].rating.toFixed(1) + (men[0].goals ? ' · ' + men[0].goals + '골' : '') : null;
    if (ts === 0) good = '클린시트' + (good ? ' · ' + good : ''); else if (xg != null && ox != null && xg - ox >= 0.6) good = 'xG ' + xg.toFixed(2) + ':' + ox.toFixed(2) + ' 기회는 우리가 더 만듦';
    var bad = null; if (xg != null && us < xg - 0.8) bad = 'xG ' + xg.toFixed(2) + '인데 ' + us + '골, 마무리가 아쉬움'; else if (ox != null && ox - (xg || 0) >= 0.6) bad = '상대 xG ' + ox.toFixed(2) + ', 너무 많이 내줌'; else if (osh > sh + 4) bad = '슈팅 ' + sh + ':' + osh + ', 밀렸어요'; else if (po != null && po < 40) bad = '점유율 ' + Math.round(po) + '%, 공을 못 지켰어요'; else if (ps != null && ps < 75) bad = '패스 성공률 ' + Math.round(ps) + '%'; else if (sot != null && sh >= 8 && sot <= 2) bad = '슈팅 ' + sh + '개 중 유효 ' + sot + '개';
    var tired = ((mh ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.cond != null && p.cond <= 62 && !p.red; }).sort(function (a, b) { return a.cond - b.cond; })[0], yel = ((mh ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.yellow; }).length;
    var next = tired ? last(tired.name) + ' 체력 ' + tired.cond + '% · 다음 경기는 쉬게' : yel >= 3 ? '경고 ' + yel + '장 · 거친 태클 줄이기' : bad && /마무리/.test(bad) ? '마무리 훈련 한 번' : bad && /내줌|밀렸/.test(bad) ? '수비 라인 한 칸 내려 보기' : '이 선발 그대로 한 번 더';
    if (!good && !bad) return null;
    return { good: good, bad: bad || '크게 아쉬운 숫자는 없었어요', next: next };
  }
  function post3Html(p, esc) { return p ? '<ul class="co-p3"><li>👍 ' + esc(p.good || '') + '</li><li>👎 ' + esc(p.bad) + '</li><li>➡️ ' + esc(p.next) + '</li></ul>' : ''; }

  try { var st = document.createElement('style'); st.textContent = '.co-p3{list-style:none;margin:6px 0 0;padding:6px 10px;border-radius:8px;background:rgba(255,255,255,.05);display:grid;gap:3px;font-size:12.5px;line-height:1.45}.co-p3 li{margin:0}'; document.head.appendChild(st); } catch (e) { }
  Y.chatLive = { beforeGoal: beforeGoal, hab: hab, note: note, line: line, heard: heard, question: question, talk: talk, coTick: coTick, coRecall: coRecall, post3: post3, post3Html: post3Html, _M: function () { return M; } };
  // mytone-v1 · fill the gaps in coVary's 10-match memory. Keep the same observations and all figures.
  Y.chatLive.coach7 = function (d, m, mh, cur) { return Y.said7 && Y.said7.coach7(d, m, mh, cur); };
  Y.chatLive.retract7 = function (id) { if (Y.said7) Y.said7.retract7(id); };
  Y.chatLive.coAlt = [
    // say-more-v1: the 수다쟁이 number lines had one or two wordings each and came back every match (fv_test B10s)
    [/^점유율은 반반이에요\.$/, ['공은 양 팀이 비슷하게 갖고 있어요.', '점유율은 어느 쪽도 못 가져왔어요.', '공 가진 시간은 거의 똑같아요.', '점유율 싸움은 팽팽해요.', '점유율로는 우열이 안 갈려요.', '서로 공을 주고받는 경기예요.', '점유율은 딱 반씩 나눠 가졌어요.', '공을 쥔 시간은 서로 비슷해요.', '점유율 차이는 거의 없어요.']],
    [/^중원 싸움에서 갈려요\.$/, ['가운데를 먼저 잡는 쪽이 유리해요.', '미드필더 싸움이 중요해요.', '중앙에서 한 명만 더 붙어 줘도 달라져요.', '허리에서 공을 끊는 게 먼저예요.', '가운데에서 세컨드 볼을 챙겨야 해요.', '중원을 누르는 팀이 흐름을 가져가요.', '중앙에서 버텨 주는 게 중요해요.'], 1],
    [/^점유율은 우리가 가져왔어요\.$/, ['공은 우리가 더 오래 갖고 있어요.', '점유율은 확실히 우리 쪽이에요.', '공은 거의 우리 발에 있어요.', '점유율 싸움은 우리가 이기고 있어요.', '경기는 우리가 공을 쥐고 풀어 가요.', '공을 갖는 건 우리가 더 잘해요.']],
    [/^이제 찌르기만 하면 돼요\.$/, ['이제 마지막 패스 하나가 필요해요.', '뒤로만 돌리지 말고 앞으로 넣어 봐요.', '박스 안으로 한 번 더 넣어 봐요.', '이제 슈팅까지 이어 가면 돼요.', '수비 사이로 넣는 패스가 필요해요.'], 1],
    [/^점유율은 내줬지만, 역습은 우리가 더 무서워요\.$/, ['공은 상대가 더 갖고 있어요, 우리는 역습을 노려요.', '점유율은 상대 쪽이에요, 뺏으면 바로 앞으로 가요.', '공은 내줘도 돼요, 뒤 공간만 노려 봐요.', '상대가 공을 오래 갖네요, 역습 한 번을 기다려요.', '점유율은 밀려요, 대신 공을 뺏은 순간이 기회예요.', '상대가 공을 돌리고 있어요, 끊으면 빠르게 나가요.']],
    [/^기대 득점은 우리가 앞서요\.$|^좋은 기회는 우리가 더 만들고 있어요\.$/, ['기회의 질은 우리가 더 좋아요.', '기대 득점은 우리 쪽이 높아요.', '득점에 가까운 장면은 우리가 더 많아요.', '골이 될 만한 기회는 우리 쪽이에요.', '기대 득점만 보면 우리가 위예요.', '위험한 장면은 우리가 더 만들었어요.', '찬스 숫자보다 찬스 질이 좋아요, 우리가 앞서요.']],
    [/^서두르지만 않으면 골은 와요\.$|^기대 득점대로면 곧 들어가요\.$/, ['지금처럼 두드리면 돼요.', '이 정도 기회면 하나는 들어가요.', '같은 자리에서 한 번 더 노려요.', '마무리만 침착하면 돼요.', '이 방법 그대로 이어 가요.', '슈팅 자리는 지금이 딱 좋아요.', '조금만 더 밀어 봐요.'], 1],
    [/^기대 득점은 상대가 앞서요\.$|^상대 기회가 더 좋아요\.$/, ['위험한 장면은 상대가 더 만들었어요.', '기대 득점은 상대 쪽이 높아요.', '골에 가까운 건 지금 상대예요.', '상대 슈팅 자리가 더 좋아요.', '기회의 질은 상대가 위예요.', '좋은 자리를 상대에게 내주고 있어요.']],
    [/^박스 안 마크 다시 챙기죠\.$|^기대 득점이 벌어지기 전에 정리해야 해요\.$/, ['박스 앞부터 막아야 해요.', '수비 간격을 먼저 좁혀요.', '슈팅 자리를 내주지 말아야 해요.', '우리 박스 안 숫자를 늘려요.', '크로스 올리기 전에 붙어야 해요.', '더 벌어지기 전에 막아야 해요.'], 1],
    [/^기대 득점은 팽팽해요\.$/, ['기대 득점은 양 팀이 비슷해요.', '기회의 질은 서로 비슷해요.', '기대 득점 차이가 거의 없어요.', '어느 쪽도 기회에서 앞서지 못했어요.', '기대 득점은 거의 똑같아요.', '양 팀 기회가 비슷비슷해요.']],
    [/^한 번의 기회가 갈라요\.$/, ['먼저 넣는 쪽이 크게 앞서요.', '좋은 기회 하나가 중요해요.', '다음 기회는 꼭 살려야 해요.', '결정력에서 차이가 날 거예요.', '실수 하나를 조심해야 해요.'], 1],
    [/^패스가 정말 잘 돌아요\.$/, ['패스가 거의 안 끊겨요.', '패스가 착착 맞아요.', '공이 매끄럽게 돌아요.', '서로 주고받는 게 정확해요.', '패스 성공률이 아주 좋아요.']],
    [/^패스가 자꾸 끊겨요\.$/, ['패스가 잘 안 이어져요.', '패스 실수가 많아요.', '공을 너무 쉽게 뺏겨요.', '패스가 받는 선수까지 못 가요.', '패스 성공률이 낮아요.']],
    [/^조금 더 짧게, 쉽게 줘도 돼요\.$/, ['가까운 선수부터 찾아요.', '무리한 패스는 잠깐 쉬어요.', '쉬운 패스로 리듬부터 찾아요.', '받는 선수가 한 발 더 다가가야 해요.'], 1],
    [/^패스는 나쁘지 않아요\.$/, ['패스는 무난하게 돌아요.', '패스 성공률은 괜찮아요.', '공은 그럭저럭 잘 돌아요.', '패스는 평소만큼 돼요.', '패스 연결은 큰 문제 없어요.']],
    [/^앞으로 가는 패스만 조금 더 넣어 보죠\.$/, ['이제 앞쪽으로 더 보내 봐요.', '옆으로만 돌리지 말고 앞을 봐요.', '공격수 발밑으로 더 넣어 봐요.', '한 번에 앞으로 가는 패스가 필요해요.'], 1],
    [/^(.+?)[은는] 오늘 (\d+골|\d+도움|\d+골 \d+도움)이에요\.$/, ['$1, 오늘 기록이 $2이에요.', '오늘 $1 기록은 $2이에요.', '$1, 벌써 $2 기록했어요.', '$1, 오늘 $2 올렸어요.', '지금까지 $1 $2이에요.', '기록지에 $1 $2 적혔어요.']],
    [/^오늘 경기의 주인공이에요\.$/, ['오늘은 이 선수의 날이에요.', '오늘 가장 믿을 만한 선수예요.', '오늘 공격은 여기서 풀려요.', '오늘 제일 눈에 띄어요.', '이 활약은 칭찬해 줘야 해요.', '공을 더 보내 줘도 되겠어요.'], 1],
    [/^오늘 (.+?) 진짜 미쳤어요\.$/, ['$1, 오늘 정말 대단해요.', '오늘 $1 막을 사람이 없어요.', '$1, 오늘 제대로 터졌어요.', '오늘 $1 몸이 정말 가벼워요.', '$1, 오늘 뭘 해도 돼요.', '오늘은 $1 덕을 크게 보네요.', '$1, 오늘 활약이 놀라워요.']],
    [/^(1골|1도움)째예요\.$/, ['오늘 $1 기록했어요.', '오늘 기록은 $1이에요.', '지금까지 $1이에요.', '오늘 $1 올렸어요.', '기록지에 $1 적혔어요.']],   // '혼자서', '벌써' only from the second on
    [/^(\d+골|\d+도움)째예요\.$/, ['벌써 $1 기록했어요.', '오늘 기록은 $1이에요.', '지금까지 $1이에요.', '혼자서 $1 올렸어요.', '이 경기에서만 $1이에요.', '기록지에 $1 적혔어요.']],
    [/^골대 근처까지는 잘 가요\.$|^슈팅은 많은데 유효가 적어요\.$|^슈팅이 자꾸 빗나가요\.$/, ['슈팅이 골문 안으로 잘 안 가요.', '슈팅 수에 비해 유효 슈팅이 적어요.', '차는 건 많은데 골키퍼까지 안 가요.', '마지막 슈팅이 아직 거칠어요.']],
    [/^상대 유효 슈팅이 많아요\.$/, ['상대 슈팅이 자꾸 골문 안으로 와요.', '우리 골키퍼가 바빠요.', '유효 슈팅을 너무 많이 내줬어요.', '골문으로 오는 슈팅이 많아요.']],
    [/^박스 앞에서 한 발 먼저 막아 주죠\.$/, ['슈팅 전에 몸으로 막아야 해요.', '박스 앞을 비우지 말아요.', '차기 전에 붙어야 해요.', '중거리 슈팅 자리부터 막아요.'], 1],
    [/^xG ([\d.]+) : ([\d.]+)$/, ['기대 득점 $1 대 $2.', '우리 xG $1, 상대 $2.', 'xG $1 대 $2.', 'xG 비교, $1-$2.', '기대 득점 $1-$2.', 'xG 우리 $1 · 상대 $2.', '현재 xG $1-$2.', '지금 기대 득점 $1 대 $2.', '기대 득점, 우리 $1 상대 $2.', 'xG 기록 $1-$2.']],
    [/^점유 (\d+)%$/, ['점유율 $1%.', '공 점유 $1%.', '우리 점유 $1%.', '현재 점유 $1%.', '공은 $1% 우리 쪽.', '지금 점유율 $1%.', '우리 점유율 $1%.', '점유율 현재 $1%.', '점유 $1% 유지.', '볼 점유율 $1%.']],
    [/^(.+) (\d+골|\d+도움)$/, ['$1 오늘 $2.', '$1, 벌써 $2.', '$1 $2 기록.', '오늘 $1 $2.', '$1, 현재 $2.', '$1 활약, $2.', '$1 기록 $2.', '지금 $1 $2.', '$1 이 경기 $2.', '지금까지 $1 $2.']],
    [/^추가 시간\.$/, ['추가 시간 진입.', '이제 추가 시간.', '정규 시간 끝.', '마지막 몇 분.', '90분 끝.', '추가 시간 시작.', '남은 건 추가 시간.', '곧 종료.', '정규 시간 다 감.', '이제 몇 분뿐.']],
    [/^막판\.$/, ['경기 막판.', '끝나 갈 시간.', '거의 끝.', '마지막 구간.']],
    [/^홈\.$/, ['홈 경기.', '안방.', '우리 구장.', '홈 이점.']],
    [/^원정\.$/, ['원정 경기.', '상대 구장.', '원정길.']],
    [/^(\d+)분 동안 슈팅 (\d+)-(\d+)(, xG [\d.]+-[\d.]+)?\.$/, [
      '첫 $1분 슈팅은 $2 대 $3$4.', '지금까지 $1분, 슈팅 수 $2-$3$4.', '$1분 현재 슈팅은 우리가 $2개, 상대가 $3개$4.',
      '초반 $1분 동안 슈팅 수는 $2 대 $3$4.', '슈팅 $2-$3$4, 시작한 지 $1분이에요.', '$1분째예요, 양 팀 슈팅은 $2 대 $3$4.',
      '경기 시작 $1분 경과, 슈팅 기록은 $2-$3$4.', '$1분까지 우리 슈팅 $2개에 상대 슈팅 $3개$4.', '슈팅 수부터 보면 $1분까지 $2 대 $3$4.']],
    [/^(\d+)분인데 선수들 체력이 다 넉넉해요\(가장 낮은 선수가 (\d+)%\)\.$/, [
      '$1분인데 체력이 제일 낮아도 $2%예요.', '$1분, 우리 선수들 체력은 전부 $2% 이상이에요.', '가장 지친 선수도 아직 체력이 $2%예요($1분).',
      '$1분 현재 팀에서 체력이 가장 낮은 선수가 $2%예요.', '체력에 여유가 있어요($1분 기준 최저 $2%).', '다들 아직 뛸 만해요, $1분에 최저 체력이 $2%예요.',
      '$1분까지 체력 $2% 아래로 내려간 선수는 없어요.', '$1분, 체력은 여유롭네요(제일 낮은 수치가 $2%).', '체력을 보세요, $1분에도 최저 $2%예요.']],
    [/^끝까지 밀어붙여도 돼요\.$/, ['지금부터 더 몰아쳐도 돼요.', '끝날 때까지 힘을 써도 되겠어요.', '남은 시간도 계속 밀어붙여 봐요.', '더 밀어붙일 힘이 있어요.'], 1],
    [/^먹히면 (\d+)위로 내려가요\.$/, ['실점하면 $1위가 돼요.', '한 골 내주면 $1위로 떨어져요.', '다음 실점은 $1위로 이어져요.', '여기서 내주면 $1위예요.', '한 골 허용하면 $1위로 밀려요.', '우리 골문이 열리면 $1위까지 내려가요.', '상대가 넣으면 $1위로 떨어져요.']],
    [/^넣어도 (\d+)위 그대로예요\.$/, ['한 골 더 넣어도 $1위예요.', '득점해도 $1위는 그대로예요.', '지금 넣어도 순위는 $1위예요.', '한 골로는 $1위에서 안 바뀌어요.', '우리가 득점해도 $1위에 머물러요.', '넣는 쪽은 변동 없이 $1위예요.', '득점해도 순위는 지금처럼 $1위예요.']],
    [/^한 골 넣으면 (\d+)위예요\.$/, ['득점하면 $1위로 가요.', '여기서 넣으면 $1위예요.', '한 골이면 $1위로 올라가요.']],
    [/^먹혀도 (\d+)위는 지켜요\.$/, ['실점하더라도 $1위예요.', '한 골 내줘도 $1위는 그대로예요.', '상대가 넣어도 우린 $1위예요.']],
    [/^(\d+)분, 한 골 앞서 있어요\.$/, ['$1분 현재 한 골 차 리드예요.', '지금 $1분, 한 골 앞서요.', '한 골 차로 앞선 채 $1분이에요.', '$1분이에요, 우리가 한 골 위예요.']],
    [/^(\d+)분, 한 골 뒤지고 있어요\.$/, ['$1분 현재 한 골 차 열세예요.', '$1분이에요, 우리가 한 골 뒤져요.', '한 골 차로 밀린 채 $1분이에요.']],
    [/^이 경기 잡으면 선두와 승점 (\d+)점 차예요\.$/, ['이기면 선두와의 차이는 승점 $1점이에요.', '오늘 이기면 선두까지 승점 $1점이에요.', '승리하면 선두와 승점 차가 $1점으로 줄어요.', '선두와 승점 $1점 차까지 좁히려면 이 경기를 잡아야 해요.', '이 경기를 따내면 선두보다 승점 $1점 모자라요.']],
    [/^우승 경쟁에 낄 수 있어요\.$/, ['우승도 바라볼 만해요.', '우리도 선두 경쟁을 할 수 있어요.', '우승권에 다가갈 수 있어요.'], 1],
    [/^다른 경기가 지금대로 끝나면, 이기면 (\d+)위예요\.$/, ['다른 구장 결과가 그대로면 우린 승리할 때 $1위예요.', '다른 경기 그대로, 우리가 이기면 $1위예요.', '이기면 $1위예요(다른 구장에 변동이 없을 때).', '다른 구장 점수가 유지되면 승리 시 $1위예요.', '다른 경기가 이대로라면 승리하면 $1위예요.']],
    [/^선두가 눈앞이에요\.$/, ['선두가 가까워져요.', '이제 선두도 보여요.', '선두에 바짝 다가서요.'], 1],
    [/^지금 점수대로면 우리는 (\d+)위로 마쳐요\.$/, ['현재 점수가 유지되면 $1위예요.', '이 스코어면 우리는 $1위로 끝나요.', '지금 그대로면 최종 순위는 $1위예요.', '점수에 변화가 없으면 $1위로 마무리해요.']],
    [/^이대로 끝나면 (\d+)위예요\.$/, ['지금 끝나면 $1위예요.', '이대로라면 우리 팀은 $1위예요.', '지금 결과대로라면 $1위네요.', '현재 결과를 반영하면 $1위예요.']],
    [/^순위표 보기 좋네요\.$/, ['좋은 순위예요.', '순위표가 보기 좋아요.'], 1],
    [/^순위표에서 바로 옆 팀이에요\(우리 (\d+)위, 상대 (\d+)위\)\.$/, ['우리가 $1위, 상대가 $2위로 순위가 가까워요.', '순위가 비슷한 팀이에요(우리 $1위, 상대 $2위).', '우리 $1위, 상대 $2위라 순위 경쟁이 치열해요.']],
    [/^오늘 결과가 승점 6점짜리나 다름없어요\.$/, ['오늘은 승점 6점이 걸린 셈이에요.', '흔히 말하는 승점 6점짜리 승부예요.'], 1]
  ];
})();
