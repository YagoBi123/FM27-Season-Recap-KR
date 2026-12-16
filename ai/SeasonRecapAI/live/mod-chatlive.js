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
  function lgMatch(C) { try { return /리그/.test(String(C.econ.parts[1][2] || '')); } catch (e) { return false; } }
  function pick(L) { L = L.filter(function (t) { return t && !M.said[t] && t.length <= 21; }); if (!L.length) return null; var t = rnd(L); M.said[t] = 1; return t; }
  function line(sit, C) {
    reset(C); var s = C.snap || {}, cs = C.ctx.cs, o = C.ctx.os, mn = s.min || 0, L = [], dU = (s.us || 0) - (s.ts || 0);
    var best = s.best && s.best.rating >= 7.4 ? s.best : null, lows = (s.men || []).filter(function (p) { return p.rating != null && p.rating <= 6.1; }), low = mn >= 30 && lows.length ? lows[0] : null;
    var lm = M.mo.filter(function (m) { return mn - m.t >= 4; }), lb = lm.filter(function (m) { return m.k === 'bigU'; }).pop(), lt = lm.filter(function (m) { return m.k === 'bigT'; }).pop(), lc = lm.filter(function (m) { return m.k === 'conc'; }).pop();
    var xg = f2(s.xg), oxg = f2(s.oxg);
    if (/^idle/.test(sit)) {
      if (s.sh - s.osh >= 4 && dU <= 0) L.push('슈팅 ' + s.sh + ':' + s.osh + '인데 왜 안 들어가', '슈팅 ' + s.sh + '개면 하나는 넣자');
      if (s.osh === 0 && mn >= 15) L.push(o + ' 슈팅 0개 ㅋㅋ', o + ' 공 구경만 함 ㅋㅋ');
      if (s.poss >= 60) L.push('점유율 ' + Math.round(s.poss) + '% 공 우리 거', '공은 우리가 다 갖고 있음'); else if (s.poss != null && s.poss <= 40) L.push('점유율 ' + Math.round(s.poss) + '%… 공 좀 잡자');
      if (xg && s.xg - (s.oxg || 0) >= 0.8 && dU <= 0) L.push('xG ' + xg + '인데 이게 맞냐', '기대득점 ' + xg + ' 실화냐');
      if (oxg && s.oxg - (s.xg || 0) >= 0.8 && dU >= 0) L.push('xG로 보면 우리 지고 있음', '키퍼 아니었으면 끝났다');
      if (best) L.push(last(best.name) + ' 평점 ' + best.rating.toFixed(1) + ' ㄷㄷ', '오늘 ' + last(best.name) + ' 날아다님');
      if (low) L.push(last(low.name) + ' 오늘 좀 안 풀리네', last(low.name) + ' 평점 ' + low.rating.toFixed(1) + '… 힘내');
      if (lb) L.push(lb.t + '분 ' + (lb.p ? last(lb.p) + ' ' : '') + '그거 들어갔어야', '아까 ' + lb.t + '분 찬스 아직 생각남');
      if (lt) L.push(lt.t + '분에 키퍼 아니었으면 ㅋㅋ', lt.t + '분 장면 심장 멎을 뻔');
      if (lc && dU < 0) L.push(lc.t + '분 실점 다시 봐도 화남');
      if (lgMatch(C) && s.pos && mn >= 20) L.push('지금 이대로면 ' + s.pos + '위', '실시간 순위 ' + s.pos + '위 ㄷㄷ');
      if (mn >= 40 && mn <= 45) L.push('하프타임 전에 하나만', '전반 끝나기 전에 제발');
      if (mn >= 58 && mn <= 72 && dU <= 0) L.push('교체 카드 언제 씀', '이제 바꿀 때 됐다');
      if (mn >= 83 && dU === 0) L.push('비기면 승점 1… 아쉽다', '한 골이면 끝나는데');
      if (mn >= 83 && dU === 1) L.push('1골 차 제일 무섭다', '시계 왜 이렇게 느림');
    } else if (sit === 'goal') {
      L.push('{g} 시즌 {gs}호골!', '{g} 오늘 해결사네');   // {g}/{gs}: filled when the line shows (FM names the scorer a moment later)
      if (dU === 1 && s.ts > 0) L.push('역전이다!!!');
      if (dU === 0) L.push('동점!!! 다시 시작', '따라잡았다!!');
    } else if (sit === 'conc') {
      if (s.osh <= 3) L.push(o + ' 슈팅 ' + s.osh + '개에 실점이라니', '슈팅 몇 개 없었는데');
      if (dU > 0) L.push('아직 ' + s.us + '-' + s.ts + ' 이기고 있다', '진정 아직 앞서 있음');
      if (lt) L.push('아까부터 불안하더니');
    } else if (sit === 'bigU') {
      var pp = s.p ? last(s.p) : '', n = M.mo.filter(function (m) { return m.k === 'bigU'; }).length;
      if (n >= 2) L.push('오늘 큰 찬스 ' + n + '번째 놓침', '골대가 작아 보이냐');
      if (s.sh >= 8 && dU <= 0) L.push('슈팅 ' + s.sh + '개째… 하나만');
    } else if (sit === 'bigT') {
      var nt = M.mo.filter(function (m) { return m.k === 'bigT'; }).length; if (nt >= 2) L.push(o + ' 큰 찬스 ' + nt + '번째', '오늘 키퍼가 다 함');
    } else if (sit === 'half') {
      L.push('전반 슈팅 ' + s.sh + ':' + s.osh); if (s.poss != null) L.push('전반 점유 ' + Math.round(s.poss) + '%'); if (xg) L.push('전반 xG ' + xg + ':' + (oxg || '0.00'));
      if (best) L.push('전반 MVP ' + last(best.name));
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
  function talk(C) {
    reset(C); var s = C.snap || {}, mm = C.msgs.slice(-8).filter(function (m) { return m.who && m.html && !m.who.staff && m.who.per !== 'mom' && m.who.per !== 'rival' && String(m.who.nick || '').length <= 10 && Date.now() - (m.at || 0) < 40000 && !m.rep; });
    var tg = mm.pop(); if (!tg) return null; var t = plain(tg.html), dU = (s.us || 0) - (s.ts || 0), at = '@' + tg.who.nick + ' ', L = [];
    if (WORRY.test(t)) { if (s.sh > s.osh + 2) L.push(at + '슈팅 ' + s.sh + ':' + s.osh + '임 진정'); if (dU > 0) L.push(at + '이기고 있잖아 ㅋㅋ'); L.push(at + '나도 불안함 ㅠ', at + '괜찮아 믿자'); }
    else if (HYPE.test(t)) { L.push(at + '설레발 금지 ㅋㅋ', at + 'ㄹㅇ 오늘 된다'); if (dU <= 0) L.push(at + '아직 ' + s.us + '-' + s.ts + '임 ㅋㅋ'); }
    else if (BLAME.test(t)) { if (s.best) L.push(at + last(s.best.name) + ' 평점 ' + s.best.rating.toFixed(1) + '임'); L.push(at + '그 정도는 아님', at + '222'); }
    else if (/\?$/.test(t)) L.push(at + '몰라 ㅋㅋ', at + '나도 궁금', at + '그거 나도 물어보려 했는데');
    else return null;
    var who = null, R = C.roster.filter(function (r) { return !r.staff && r !== tg.who && r.per !== 'mom' && r.per !== 'rival' && !(r.mutedTill > Date.now()); }); if (R.length) who = rnd(R); if (!who) return null;
    L = L.filter(function (x) { return x.length <= 22 && !M.said[x]; }); if (!L.length) return null; var tx = rnd(L); M.said[tx] = 1;
    tg.rep = 1; return { at: Date.now(), who: who, tpl: tx, x: {}, sit: 'idle', echo: 1 };
  }

  // ── E. 비서: memory, FM's signals, after the whistle ──
  var BAD = /긴장|불안|초조|좌절|실망|화남|분노|지침|자만|무기력|낙담|Nervous|Frustrat|Angry|Complacent|Lacking|Subdued|Tired/i, GOOD = /의욕|자신|집중|단호|열정|Motivat|Confident|Focused|Fired/i;
  var BODY = [[/긴장|불안|초조|Nervous/i, '긴장했다는 뜻이에요', '공을 쉽게 주게 FM 터치라인에서 \'침착하게\'를 눌러 보세요'], [/좌절|실망|낙담|Frustrat|Subdued/i, '풀이 죽었다는 뜻이에요', '하프타임에 \'격려\'가 안전해요'], [/화남|분노|Angry/i, '흥분했다는 뜻이에요', '카드 위험이 있어요, 거친 태클을 줄이게 해 주세요'], [/자만|Complacent/i, '방심하고 있다는 뜻이에요', '\'더 집중해\' 한마디가 필요해요'], [/지침|무기력|Lacking|Tired/i, '힘이 빠졌다는 뜻이에요', '교체를 생각할 때예요']];
  function coTick(d, m, mh, cur, min, us, ts) {
    var men = (mh ? m.hMen : m.aMen) || []; cur.clBody = cur.clBody || {}; cur.clAt = cur.clAt == null ? -99 : cur.clAt;
    // 비서②: FM's own body-language word for one of ours turned bad → what it means + what to do (once a man, 15 minutes apart)
    if (min - cur.clAt >= 15) for (var i = 0; i < men.length; i++) { var p = men[i]; if (!p || !p.body || p.red || cur.clBody[p.name]) continue; var b = BODY.filter(function (x) { return x[0].test(p.body); })[0];
      if (b) { cur.clBody[p.name] = 1; cur.clAt = min; return { k: 'fmsig', cls: 'bad', title: 'FM 신호', raw: 1, text: last(p.name) + ' 몸짓 「' + p.body + '」, ' + b[1] + '. ' + b[2] + '.' }; } }
    // E: a warning that came true / advice that worked, said once each
    var pr = (cur.log || []).filter(function (l) { return l.k === 'press'; })[0], pm = pr ? parseInt(pr.when, 10) : NaN;
    if (pr && !isNaN(pm) && cur.clPm !== pm) { cur.clPm = pm; cur.clTs0 = ts; cur.clPress = 0; }   // a new warning: remember the score then
    if (cur.clPm != null && ts > cur.clTs0) cur.clPress = 1;   // it came true (the conceded line says so)
    if (cur.clPm != null && !cur.clPress && min - cur.clPm >= 10 && min - cur.clPm <= 25) { cur.clPress = 1; cur.clAt = min; return { k: 'recall', cls: 'good', title: '아까 그 흐름', raw: 1, text: cur.clPm + '분에 걱정한 상대 흐름, 실점 없이 넘겼어요. 잘 버텼어요.' }; }
    return null;
  }
  function coRecall(ev, cur, min) {
    var gm = parseInt(ev.when, 10); if (isNaN(gm)) gm = min; min = gm;   // the goal's own minute (a held-back goal is told a few seconds late)
    var lg = (cur.log || []).filter(function (l) { return l !== ev; }), pr = lg.filter(function (l) { return l.k === 'press'; })[0], pm = pr ? parseInt(pr.when, 10) : NaN;
    if (ev.k === 'conceded' && pr && !isNaN(pm) && pm <= min && min - pm <= 12 && !cur.clC) { cur.clC = 1; return '아까 ' + pm + '분에 걱정한 그 흐름이었어요.'; }
    var tp = lg.filter(function (l) { return /^(push|chase|chase2|sterile|blocked|red-them)/.test(String(l.k || '')) || /공격|측면|급하게|밀어/.test(String(l.title || '')); })[0], tm = tp ? parseInt(tp.when, 10) : NaN;
    if ((ev.k === 'goal' || ev.k === 'lead2') && tp && !isNaN(tm) && tm <= min && min - tm <= 20 && !cur.clG) { cur.clG = 1; return tm + '분에 말한 대로 밀어붙인 게 통했어요.'; }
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
  Y.chatLive = { hab: hab, note: note, line: line, heard: heard, talk: talk, coTick: coTick, coRecall: coRecall, post3: post3, post3Html: post3Html, _M: function () { return M; } };
  // mytone-v1 · fill the gaps in coVary's 10-match memory. Keep the same observations and all figures.
  Y.chatLive.coAlt = [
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
