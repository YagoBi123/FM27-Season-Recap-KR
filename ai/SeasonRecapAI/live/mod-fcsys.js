/* mod-fcsys.js — 팬과 감독 사이 (sys-v1 · jacob 12-22 "채팅도 시스템 더 업글" + "구독이나 후원 시스템도" + "추천하는대로").
   How the chat works, not how it looks. Loaded with the other match books (mod-fanchat.js matchBooks); everything here runs
   from hooks the chat already has, no timer of its own.
     ② a regular's goal promise the manager can join (the poll box of mod-fcplus.js, kind 'join')
     ③ polls the manager got right in a row
     ④ the season table of the regulars (채팅 › 단골 tab)
     ⑤ the first minute remembers the last match and the last meeting
     ⑥ one card at full time: the loudest moment, polls, promises kept, gifts
     ⑦ gifts promised on a goal or a win wait in the gift strip and go off when it happens
     ⑧ gift words that know what happened today
     ⑨ a regular's subscription anniversary (the badge steps are in mod-fanchat.js nickHtml)
     ① ⑩ the manager's reaction (three spots in the head of the chat over the game) and a heart on a gift chip
   No coins are made or spent here. Facts only: our named scorers, the score when FM confirmed it, the fan club record.
   Per career: 'yagobi.fcsys.<save>' = { mem: last 8 matches, st/best: poll run, mh: promises joined and kept, pn/ph: polls. } */
(function () {
  var Y = window.YG; if (!Y || Y.fcSys) return;
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function chance(p) { return Math.random() < p; }
  function last(n) { var p = String(n || '').trim().split(/\s+/); return p[p.length - 1] || ''; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var ST = null, M = null;
  function store(C) { var fk = C && C.ctx && C.ctx.fk, k = 'yagobi.fcsys.' + (fk ? String(fk).slice(15) : '_'); if (ST && ST.k === k) return ST.o; var o = null; try { o = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { }
    if (!o || !o.mem) o = { mem: [], st: 0, best: 0, mh: 0, pn: 0, ph: 0 }; ST = { k: k, o: o }; return o; }
  function save() { if (!ST) return; try { if (Y.saveJson) Y.saveJson(ST.k, ST.o); else localStorage.setItem(ST.k, JSON.stringify(ST.o)); } catch (e) { } }
  function day(C) { if (!M || M.id !== C.id) M = { id: C.id, kick: 0, sc: 0, pl: [], said: {}, rx: 0, rxAt: 0, hot: null, ph: 0, pn: 0, kept: 0, hearts: 0, subs: 0, end: 0 }; return M; }
  function scorers(C) { try { var d = (Y.state && Y.state.data) || {}, S = Y.state.mcS || (Y.mcStore && Y.mcStore(d)), ev = (S && S.live && S.live.id === C.id && S.live.ev) || [], mh = !!(C.snap && C.snap.mh);
    return ev.filter(function (e) { return e && e.k === 'goal' && !!e.home === mh && e.who && !e.og; }).map(function (e) { return { p: last(e.who), m: +e.min || +e.m || 0 }; }); } catch (e) { return []; } }
  function once(t) { if (!t || t.length > 26 || M.said[t]) return null; M.said[t] = 1; return t; }
  function regs(C) { return (C.roster || []).filter(function (w) { return w && w.reg && !w.staff; }); }
  function onPitch(C, p) { return ((C.snap && C.snap.men) || []).some(function (m) { return m && m.name && last(m.name) === p && !m._gone; }); }

  // bet-man-v1: the regular whose favourite may well score: a midfielder or forward first, then a defender, never the keeper
  function betFan(C, FC, R, ok) {
    var L = R.map(function (w) { var f = FC.fans[w.nick]; return { w: w, k: f && f.fav && onPitch(C, f.fav) && (!ok || ok(f)) ? (Y.fcGoalMan ? Y.fcGoalMan(C.snap, f.fav) : 0) : 0 }; });
    return (L.filter(function (x) { return x.k === 2; })[0] || L.filter(function (x) { return x.k === 1; })[0] || {}).w;
  }

  // ── ⑤ ⑦ ⑨ ②: the first minutes ──
  function kick(C, FC, A) {
    var D = day(C); if (D.kick) return; D.kick = 1; var o = store(C), R = regs(C).sort(function () { return Math.random() - 0.5; }), opp = (C.ctx && C.ctx.os) || '', t = 9000, used = {};
    function take() { for (var i = 0; i < R.length; i++) if (!used[R[i].nick]) { used[R[i].nick] = 1; return R[i]; } return null; }
    // ⑤ what the room saw last time
    var prev = o.mem.length ? o.mem[o.mem.length - 1] : null, vs = null; for (var i = o.mem.length - 1; i >= 0; i--) if (o.mem[i].o === opp && o.mem[i].id !== C.id) { vs = o.mem[i]; break; }
    if (prev && prev.id === C.id) prev = null;
    var lines = [];
    if (vs && vs !== prev && vs.g) lines.push(rnd(vs.late ? ['지난번 ' + opp + '전 ' + vs.g + ' 막판 골 생생', opp + '전 하면 ' + vs.g + ' 막판 골이지'] : vs.r === 'W' ? ['지난번 ' + opp + '전 ' + vs.g + ' 골 기억난다', opp + ' 상대로 ' + vs.g + ' 골 또 보자'] : ['지난번 ' + opp + '전 ' + vs.g + ' 골은 좋았지']));
    else if (vs && vs !== prev) lines.push(rnd(vs.r === 'W' ? ['지난번 ' + opp + '전도 여기서 같이 봤다', opp + ' 지난번엔 우리가 웃었지'] : vs.r === 'L' ? ['지난번 ' + opp + '전은 잊고 오늘 보자', opp + '전 지난번 기억은 접어 둔다'] : ['지난번 ' + opp + '전은 비겼었지 아마']));
    if (prev && prev.g && prev.r === 'W') lines.push(rnd(['지난 경기 ' + prev.g + ' 골 아직 생생', '지난 경기 채팅 터졌었지 ㅋㅋ', '지난 경기 ' + prev.g + ' 골 또 보고 싶다']));
    else if (prev && prev.r === 'L') lines.push(rnd(['지난 경기는 잊었다 오늘 가자', '지난 경기 끝까지 같이 봤다']));
    if (prev && prev.hot) lines.push('지난 경기 ' + prev.hot + '분 그 장면 기억함');
    if (o.mh >= 1 && prev && prev.jn) lines.push('지난번 감독님이랑 같이 맞혔다');
    lines.slice(0, 3).forEach(function (tx) { var w = prev && prev.jn && /감독님이랑/.test(tx) ? (R.filter(function (r) { return r.nick === prev.jn; })[0] || take()) : take(); tx = once(tx); if (w && tx) { used[w.nick] = 1; A.say(w, tx, t); t += 2600; } });
    // ⑨ a subscription that reaches a round month today (the room says so once, with one chip in the strip)
    var an = R.filter(function (w) { var f = FC.fans[w.nick]; return f && w.sub && [3, 6, 12, 24, 36].indexOf(w.sub) >= 0 && f.an !== w.sub; })[0];
    if (an) { FC.fans[an.nick].an = an.sub; D.subs++; A.chip({ nick: an.nick, sub: an.sub, wait: '오늘로 ' + an.sub + '개월', ms: 45000 }); var a1 = once(an.sub >= 12 ? '오늘로 ' + an.sub + '개월 됐다 같이 가자' : an.sub + '개월째 같이 본다'); if (a1) A.say(an, a1, t); var pal = take(); if (pal && pal !== an) A.say(pal, rnd([an.nick + '님 ' + an.sub + '개월 축하', an.nick + '님 오래 봅시다']), t + 2400); t += 5000; }
    // ⑦ gifts promised on a goal / on a win
    if (A.donOn() && !C.missionActive) {
      var pw = betFan(C, FC, R);
      if (pw && chance(0.8)) { used[pw.nick] = 1; var p1 = FC.fans[pw.nick].fav, a = A.amt(false); D.pl.push({ k: 'g', p: p1, nick: pw.nick, am: a, cid: A.chip({ nick: pw.nick, wait: p1 + ' 골이면 🪙' + A.won(a), ms: 3 * 3600000 }) }); var s1 = once(p1 + ' 골 넣으면 쏜다'); if (s1) A.say(pw, s1, t); t += 2600; }
      var ww = take(); if (ww && chance(0.6)) { var a2 = A.amt(true); D.pl.push({ k: 'w', nick: ww.nick, am: a2, cid: A.chip({ nick: ww.nick, wait: '이기면 🪙' + A.won(a2), ms: 3 * 3600000 }) }); var s2 = once('오늘 이기면 크게 쏜다'); if (s2) A.say(ww, s2, t); t += 2600; }
    }
    // ② the promise the manager can join: the regular who made today's claim (mod-fcregs.js), else one whose favourite plays
    var cl = R.filter(function (w) { var f = FC.fans[w.nick]; return f && f.cl && f.cl.id === C.id && onPitch(C, f.cl.p) && Y.fcGoalMan && Y.fcGoalMan(C.snap, f.cl.p) > 0; })[0];
    if (!cl) { cl = betFan(C, FC, R, function (f) { return !(f.cl && f.cl.id === C.id); }); if (cl) { var fc0 = FC.fans[cl.nick], s3 = once('오늘 ' + fc0.fav + ' 한 골 넣는다'); if (s3) { fc0.cl = { id: C.id, p: fc0.fav }; A.say(cl, s3, t); t += 2600; } else cl = null; } }
    if (cl) { D.join = { nick: cl.nick, p: FC.fans[cl.nick].cl.p }; A.join(D.join, t + 2000); }
    save();
  }
  // every burst of lines passes here: cheap, and it is where a newly named scorer is noticed
  function tick(C, FC, A) {
    var D = day(C), s = C.snap || {}, now = Date.now(); if (now - (D.at || 0) < 2500) return; D.at = now; if (C.over && D.end) return; if (!D.kick && !C.over && (s.min || 0) < 20) kick(C, FC, A);
    var sc = scorers(C); if (sc.length <= D.sc) return; var fresh = sc.slice(D.sc); D.sc = sc.length;
    fresh.forEach(function (g) {
      A.joinHit(g.p);
      D.pl.forEach(function (pl) { if (pl.k !== 'g' || pl.done || pl.p !== g.p) return; pl.done = 1; D.kept++; A.unchip(pl.cid); var w = A.byNick(pl.nick); if (w) A.don(w, pl.am, rnd(['약속 지킨다 ' + g.p + ' 골 기념', g.p + ' 골 약속한 거 쏩니다', '말한 대로 ' + g.p + ' 골에 쏜다']), 3500); var w2 = A.pick('crowd', pl.nick); if (w2) A.say(w2, rnd(['약속 지키는 ' + pl.nick + '님 ㅋㅋ', pl.nick + '님 약속 지켰다']), 7000); });
      regs(C).forEach(function (w) { var f = FC.fans[w.nick]; if (!f || f.fav !== g.p || !Y.fcRegs) return; var r = null; try { r = Y.fcRegs.line('goal', C, { g: g.p }, w, f, false); } catch (e) { } if (!r) return; A.say(w, r.t, 5200 + Math.random() * 2500); if (r.re) { var w3 = A.pick('crowd', w.nick); if (w3) A.say(w3, r.re[0] + r.re[1], 9500); } });
    });
  }
  function hot(C, n, label) { var D = day(C); if (!D.hot || n > D.hot.n) D.hot = { n: n, m: (C.snap && C.snap.min) || 0, t: label || '' }; }

  // ── ⑥ full time: keep the memory, settle the promises, one card ──
  function end(C, FC, k, A) {
    var D = day(C); if (D.end) return ''; D.end = 1; var o = store(C), s = C.snap || {}, sc = scorers(C), known = s.scoreOK && sc.length === (s.us || 0), r = k === 'ftW' ? 'W' : k === 'ftL' ? 'L' : 'D';
    D.pl.forEach(function (pl) { if (pl.done) return; A.unchip(pl.cid); if (pl.k === 'w' && r === 'W') { pl.done = 1; D.kept++; var w = A.byNick(pl.nick); if (w) A.don(w, pl.am, rnd(['이기면 쏜다고 했지 약속', '승리 약속 지킵니다', '이겼으니 약속대로 쏜다']), 6500, true); } });
    var lastG = known && sc.length ? sc[sc.length - 1] : null, jn = null;
    (C.msgs || []).forEach(function (x) { var p = x.px; if (p && p.c === 'poll' && p.k === 'join' && p.res === 0 && p.me === 0) jn = p.jn; });
    if (jn) { o.mh = (o.mh || 0) + 1; var f = FC.fans[jn]; if (f) f.jm = (f.jm || 0) + 1; }
    var id0 = o.mem.map(function (m) { return m.id; }).indexOf(C.id); if (id0 >= 0) o.mem.splice(id0, 1);
    o.mem.push({ id: C.id, o: (C.ctx && C.ctx.os) || '', r: r, g: lastG ? lastG.p : '', late: lastG && lastG.m >= 85 && r === 'W' ? 1 : 0, hot: D.hot && D.hot.m ? D.hot.m : 0, jn: jn || '' }); o.mem = o.mem.slice(-8); save();
    var hits = Object.keys(FC.fans).filter(function (n) { var f2 = FC.fans[n]; return f2.reg && f2.cr && f2.cr.id === C.id && f2.cr.hit; });
    var L = [];
    if (D.hot && D.hot.n >= 20) L.push('🔥 가장 뜨거웠던 순간 <b>' + D.hot.m + '′' + (D.hot.t ? ' ' + esc(D.hot.t) : '') + '</b> · 환호 ' + D.hot.n + '줄');
    if (D.pn) L.push('📊 투표 ' + D.pn + '번 중 감독 <b>' + D.ph + '번 적중</b>' + (o.st >= 2 ? ' · ' + o.st + '연속' : ''));
    if (hits.length) L.push('🧣 예언 적중 <b>' + esc(hits[0]) + '</b>' + (hits.length > 1 ? ' 외 ' + (hits.length - 1) + '명' : '') + (jn ? ' · 감독도 함께' : ''));
    var sum = C.dqSum || 0; if (sum || D.kept) L.push('💛 오늘 후원 <b>🪙 ' + A.won(sum) + '</b>' + (D.kept ? ' · 지킨 약속 ' + D.kept + '개' : '') + (D.hearts ? ' · 감독 하트 ' + D.hearts + '번' : ''));
    if (L.length < 2) return '';
    return '<div class="cc-sum"><div class="cc-mh">🗒 오늘 채팅 한 장</div>' + L.map(function (l) { return '<div class="cc-sl">' + l + '</div>'; }).join('') + '</div>';
  }

  // ── ③ polls in a row ──
  function pollDone(A, p, hit, dl) {
    var C = A.C(); if (!C) return; var D = day(C), o = store(C); D.pn++; o.pn = (o.pn || 0) + 1;
    if (hit) { D.ph++; o.ph = (o.ph || 0) + 1; o.st = (o.st || 0) + 1; o.best = Math.max(o.best || 0, o.st); } else o.st = 0; save();
    if (p.k === 'join') { if (hit && p.res === 0) { var w0 = A.byNick ? A.byNick(p.jn) : null; if (w0) A.say(w0, rnd(['감독님 우리 둘이 맞혔어요', '감독님이랑 같이 맞혔다 ㄷㄷ', '감독님 촉도 좋으시네']), (dl || 0) + 2600); } return; }
    if (hit && o.st >= 2) { A.sys('🎯 감독 ' + o.st + '연속 적중' + (o.st === o.best && o.st >= 3 ? ' · 최고 기록' : ''), (dl || 0) + 900); var w = A.pick('jjin'), w2 = A.pick('crowd', w && w.nick);
      if (w) A.say(w, rnd(['감독님 촉 뭐야 ㅋㅋ', '감독 ' + o.st + '연속이면 실력이다', '감독님 따라 찍을걸']), (dl || 0) + 2600); if (w2 && o.st >= 3) A.say(w2, rnd(['다음 투표는 감독님 따라간다', '감독님 로또도 찍어 주세요']), (dl || 0) + 4400); }
    else if (hit && chance(0.5)) { var w3 = A.pick('jjin'); if (w3) A.say(w3, rnd(['감독님도 맞혔네', '감독님 표 적중']), (dl || 0) + 2600); }
  }

  // ── ⑧ gift words that know today ──
  function donText(sit, C) {
    var D = day(C), s = C.snap || {}, sc = scorers(C), mn = s.min || 0, t = null; if (!chance(0.55)) return null;
    var cnt = {}; sc.forEach(function (g) { cnt[g.p] = (cnt[g.p] || 0) + 1; }); var lastG = sc.length ? sc[sc.length - 1].p : '';
    var best = ((s.men || []).filter(function (m) { return m && m.name && m.rating >= 7.8 && !m._gone; }).sort(function (a, b) { return b.rating - a.rating; })[0] || {}).name;
    if (sit === 'goal' && lastG && s.scorerOK && last(s.g) === lastG) t = cnt[lastG] >= 3 ? lastG + ' 해트트릭 기념!!' : cnt[lastG] === 2 ? lastG + ' 오늘 두 골째 기념' : null;
    else if (/^ft/.test(sit) && lastG && sit === 'ftW') t = rnd(['오늘 골 넣은 ' + lastG + '에게', lastG + ' 골 덕에 웃고 간다']);
    else if (sit === 'half' && sc.length && s.scoreOK && (s.us || 0) > (s.ts || 0)) t = '전반 ' + lastG + ' 골 값입니다';
    else if (/^idle/.test(sit) && best && mn >= 30) t = rnd([last(best) + ' 오늘 보는 맛 값', last(best) + ' 오늘 제일 눈에 띈다']);
    else if (/^idle/.test(sit) && lastG && mn >= 20) t = rnd(['아까 ' + lastG + ' 골 다시 생각나서', lastG + ' 골 뒤늦게 기념']);
    if (!t || D.said['d' + t]) return null; D.said['d' + t] = 1; return t;
  }

  // ── ① ⑩ the manager's own signs ──
  var RX = { clap: ['👏', ['감독님 박수 치셨다', '감독님도 박수 ㅋㅋ', '감독 박수 나왔다']], fire: ['🔥', ['감독님 불 눌렀다 ㅋㅋㅋ', '감독도 지금 신났네', '감독님이랑 같이 본다 오늘']], grr: ['😤', ['감독님도 답답하신가 봄', '감독님 표정 보인다 ㅋㅋ', '감독님 마음 = 내 마음']] };
  function react(C, k, A) {
    var D = day(C), r = RX[k], now = Date.now(); if (!r || C.over || D.rx >= 8 || now - D.rxAt < 20000) return false; D.rx++; D.rxAt = now;
    A.sys(r[0] + ' 감독이 반응했어요', 0); var w = A.pick('jjin') || A.pick('crowd') || regs(C)[0], w2 = A.pick('crowd', w && w.nick), t1 = rnd(r[1].filter(function (t) { return !M.said[t]; }).concat(D.rx > 3 ? ['감독님 오늘 채팅 열심히 보시네'] : []));
    if (w && t1) { M.said[t1] = 1; A.say(w, t1, 1500); } if (w2 && chance(0.6)) A.say(w2, rnd(['이 맛에 본방 본다', '감독님 보고 계신다 ㄷㄷ', '감독님 반응 귀하다']), 3300); return true;
  }
  function heart(C, FC, item, A) {
    var D = day(C); if (!item || item.hrt || item.wait || D.hearts >= 6) return false; item.hrt = 1; D.hearts++; var f = FC.fans[item.nick]; if (f) f.hrt = C.id;
    var w = A.byNick(item.nick), w2 = A.pick('crowd', item.nick); if (w) A.say(w, rnd(['감독님 하트 받았다 ㄷㄷ', '감독님이 고마워하셨다', '하트 받음 오늘 잠 다 잤다']), 1200); if (w2 && chance(0.6)) A.say(w2, rnd(['나도 받고 싶다 ㅋㅋ', '감독님 팬서비스 좋네']), 3000); return true;
  }

  // ── ④ the season table of the regulars ──
  function table(C, FC) {
    var o = store(C), rows = Object.keys((FC && FC.fans) || {}).filter(function (n) { return FC.fans[n].reg; }).map(function (n) { var f = FC.fans[n]; return { n: n, g: f.n || 0, h: f.ch || 0, fav: f.fav || '–', j: f.jm || 0, s: f.sub || 0 }; }).sort(function (a, b) { return b.h - a.h || b.g - a.g; });
    if (!rows.length) return '<p class="fc-empty">단골 팬은 첫 경기가 시작되면 정해져요</p>';
    return '<div class="fc-rgt"><div class="fc-rgme">감독 · 투표 ' + (o.pn || 0) + '번 중 <b>' + (o.ph || 0) + '번 적중</b>' + (o.best >= 2 ? ' · 최고 ' + o.best + '연속' : '') + ' · 단골과 함께 맞힌 예언 <b>' + (o.mh || 0) + '번</b></div>'
      + '<div class="fc-rgr hd"><i></i><span>단골</span><em title="같이 본 경기">경기</em><em title="예언 적중">적중</em><em>최애</em><em>구독</em></div>'
      + rows.map(function (r, i) { return '<div class="fc-rgr"><i>' + (i + 1) + '</i><span>' + esc(r.n) + (r.j ? ' <u title="감독과 함께 맞힌 예언">🤝' + r.j + '</u>' : '') + '</span><em>' + r.g + '</em><em>' + (r.h ? '<b>' + r.h + '</b>' : '–') + '</em><em>' + esc(r.fav) + '</em><em>' + (r.s ? r.s + '개월' : '–') + '</em></div>'; }).join('') + '</div>';
  }
  Y.fcSys = { tick: tick, end: end, hot: hot, pollDone: pollDone, donText: donText, react: react, heart: heart, table: table, _day: function () { return M; }, _store: function (C) { return store(C); } };
})();
