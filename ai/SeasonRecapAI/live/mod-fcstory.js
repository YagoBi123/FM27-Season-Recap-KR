/* mod-fcstory.js — 경기를 아는 채팅 (story-v1 · jacob 12-22 카드 "A 먼저, 다음에 C" · "채팅은 지금형식이좋아").
   Loaded by mod-fanchat.js with the other match books (never at app start, nothing drawn, no timers). The chat window, its rows and
   its pace stay as they are; only what a few of the lines say changes. Every moment keeps its short shouts first (① 터짐), then
   some lines tell what happened (② 이야기: who, how, what it means) and a few minutes later, and again at full time, the room
   brings the moment back up (③ 여운). The module remembers the day's events (goals, conceded goals, big chances, subs, reds).
   Rules: facts only from what Yagobi already reads for this match (score, minute, scorer, assist, incident kind, FM ratings,
   stamina, live table) and from a small memory of this career's last matches kept here (who scored, how it ended).
   No raw stat read-outs (xG, possession: the 정보판 shows those), no advice to the manager (the 비서 does that), no blame on our
   players or the manager, no line longer than one chat row. A wording is said once a match and takes turns over the last 10 matches. */
(function () {
  var Y = window.YG; if (!Y || Y.fcStory) return;
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function chance(p) { return Math.random() < p; }
  function last(n) { var p = String(n || '').trim().split(/\s+/); return p[p.length - 1] || ''; }
  function hasB(w) { var c = String(w || '').charCodeAt(String(w || '').length - 1); if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 > 0; return /[0136780lmnrLMNR]$/.test(String(w || '')); }
  var JO = { '이': ['이', '가'], '은': ['은', '는'], '을': ['을', '를'], '과': ['과', '와'], '으로': ['으로', '로'] };
  function hs(t) { var h = 5381; t = String(t); for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  var MAXLEN = 26, KEEP = 10;

  // ── the day's events ──
  var M = null;
  function fresh(C) { return { id: C.id, goals: [], conc: [], bigU: [], bigT: [], subs: [], redU: null, redT: null, used: {}, said: {}, ref: {}, echo: [], n: 0, ftDone: 0, saved: 0 }; }
  function reset(C) { if (!M || M.id !== C.id) M = fresh(C); return M; }
  function data() { try { return (Y.data && Y.data()) || (Y.state && Y.state.data) || {}; } catch (e) { return {}; } }
  function liveM(C) { var d = data(), m = d.liveMatch && d.liveMatch.match; return m && C && C.id === [m.date, m.home, m.away].join('|') ? m : null; }
  function note(sit, x, C, kindOf) {
    reset(C); var s = C.snap || {}, t = +((x && x.m) != null ? x.m : s.min) || 0; x = x || {};
    // added-1h-v1 (PC 12-24 번리전 45+2' goal: '후반 시작하자마자 골', '47분에 넣었다'): the minute counts on in first-half added time. Until the second
    // half has begun, 46-59 is still the first half: 45 for every line that says a minute.
    if (t > 45 && t < 60 && firstHalf(C)) t = 45;
    if (sit === 'goal') { var n = +x.gn || s.us || 0; if (!n || M.goals.some(function (g) { return g.n === n; })) return;
      var ts = s.ts || 0, was = M.conc.length ? 1 : 0;
      M.goals.push({ n: n, t: t, us: n, ts: ts, kind: n - ts === 1 && n > 1 && ts > 0 && behindBefore(n, ts) ? 'turn' : n === ts ? 'eq' : n - ts === 1 && ts === 0 && n === 1 ? 'open' : n - ts === 1 ? 'lead' : n > ts ? 'more' : 'back', osh: s.oshOK ? s.osh : null, was: was, kf: kindOf || null, who0: x.g ? last(x.g) : '' });
      M.echo.push({ k: 'goal', n: n, due: t + 7 + Math.floor(Math.random() * 5) });
    } else if (sit === 'conc') { var c = +x.gn || s.ts || 0; if (!c || M.conc.some(function (g) { return g.n === c; })) return;
      M.conc.push({ n: c, t: t, us: s.us || 0, ts: c }); M.echo = M.echo.filter(function (e) { return e.k !== 'goal'; });   // a conceded goal ends the afterglow of ours
    } else if (sit === 'bigU') M.bigU.push(t); else if (sit === 'bigT') M.bigT.push(t);
    else if (sit === 'sub' && x.p) { if (!M.subs.some(function (u) { return u.p === x.p; })) { M.subs.push({ p: x.p, t: t }); M.echo.push({ k: 'sub', p: x.p, due: t + 14 }); } }
    else if (sit === 'redU') M.redU = { t: t, p: x.p || '' }; else if (sit === 'redT') M.redT = { t: t, p: x.p || '' };
  }
  function firstHalf(C) {
    var m = liveM(C), per = String(m && m.period || '');
    if (/^\s*45\s*\+/.test(String(m && m.time || '')) || /first|^1|half[ _-]?time|^HT$|전반/i.test(per)) return true;
    if (!/extra|penalt|shoot|연장/i.test(per) && /second|^2|후반/i.test(per)) return false;
    return !(C.seen && C.seen.half2);
  }
  function behindBefore(n, ts) { return M.conc.some(function (c) { return c.ts > c.us; }); }
  // a goal the referee took back (mod-fanchat cancelGoal): forget it
  function cancel(ours, n, C) { if (!M || !C || M.id !== C.id) return; if (ours) { M.goals = M.goals.filter(function (g) { return g.n !== n; }); M.echo = M.echo.filter(function (e) { return !(e.k === 'goal' && e.n === n); }); } else M.conc = M.conc.filter(function (g) { return g.n !== n; }); }
  // who scored our n-th goal (the game names him a few seconds after the goal), the assist and the kind of goal
  function who(C, g) {
    if (g.who) return g; var s = C.snap || {}, m = liveM(C);
    try { var d = data(), S = Y.mcStore && (Y.state.mcS || Y.mcStore(d)), ev = (S && S.live && S.live.id === C.id && S.live.ev) || [], mh = !!s.mh;
      var ours = ev.filter(function (e) { return e && e.k === 'goal' && !!e.home === mh; });
      if (ours.length === (s.us || 0) && ours[g.n - 1] && ours[g.n - 1].who) { var e = ours[g.n - 1]; if (e.og) { g.og = 1; g.ast = ''; return g; } g.who = last(e.who); g.full = e.who; g.ast = e.ast ? last(e.ast) : '';
        if (g.kf && m) { var inc = ((mh ? m.hInc : m.aInc) || []).filter(function (i) { return i && i.p === e.who; }).map(function (i) { return g.kf(i.type); }).filter(function (k) { return /^(goal|pkGoal|long|head|free)$/.test(k); }); var nth = ours.slice(0, g.n).filter(function (o) { return o.who === e.who; }).length; g.type = inc[nth - 1] || ''; }
        var men = s.men || [], pm = men.filter(function (p) { return p && p.name === e.who; })[0]; if (pm) { g.sub = !!(pm._cameOn || pm._came); var q = pm._sq || {}; g.age = +q.age || 0; g.mid = !!q.joinedMid; g.sea = (+q.goals || 0) + (+pm.goals || 0); }
        g.cnt = ours.slice(0, g.n).filter(function (o) { return o.who === e.who; }).length; }
    } catch (e2) { }
    if (!g.who && g.who0) return { n: g.n, t: g.t, us: g.us, ts: g.ts, kind: g.kind, who: g.who0, cnt: 0, ast: '', full: '' };
    return g;
  }

  // ── this career's last matches: who scored, how it ended (a few hundred bytes per save) ──
  var ST = null;
  function stKey(C) { var k = C && C.ctx && C.ctx.fk; return 'yagobi.fcstory.' + (k ? String(k).slice(15) : '_'); }
  function store(C) { var k = stKey(C); if (ST && ST.k === k) return ST.o; var o = null; try { o = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { } if (!o || typeof o.n !== 'number' || !o.h || !o.ids || !o.mt) o = { n: 0, ids: {}, h: {}, mt: [] };
    ST = { k: k, o: o }; return o; }
  function save() { if (!ST) return; try { if (Y.saveJson) Y.saveJson(ST.k, ST.o); else localStorage.setItem(ST.k, JSON.stringify(ST.o)); } catch (e) { } }
  function matchNo(C) { var o = store(C); if (!o.ids[C.id]) { o.n++; o.ids[C.id] = o.n; Object.keys(o.ids).sort(function (a, b) { return o.ids[b] - o.ids[a]; }).slice(12).forEach(function (x) { delete o.ids[x]; }); Object.keys(o.h).forEach(function (x) { if (o.h[x] < o.n - KEEP) delete o.h[x]; }); } return o.ids[C.id]; }
  function age(C, t) { var o = store(C), n = matchNo(C), v = o.h[hs(t)]; return v == null ? 99 : n - v; }
  function mark(C, t) { var o = store(C); o.h[hs(t)] = matchNo(C); }
  // matches in a row (before today) in which this man scored
  function streak(C, full) { var mt = store(C).mt.filter(function (r) { return r.id !== C.id; }), k = 0; for (var i = mt.length - 1; i >= 0; i--) { if ((mt[i].g || []).indexOf(full) >= 0) k++; else break; } return k; }
  function keep(C, res) { if (!M || M.saved) return; M.saved = 1; var o = store(C); o.mt = o.mt.filter(function (r) { return r.id !== C.id; });
    o.mt.push({ id: C.id, r: res, g: M.goals.map(function (g) { return who(C, g).full || ''; }).filter(Boolean), cb: res === 'W' && M.conc.some(function (c) { return c.ts > c.us; }) ? 1 : 0 }); if (o.mt.length > 8) o.mt = o.mt.slice(-8); save(); }

  // ── wording: [fact key, wordings…]; tokens {x} and {x|이} (이/가 · 은/는 · 을/를 · 과/와 · 으로/로) ──
  function fillT(t, V) { return t.replace(/\{(\w+)(?:\|([가-힣]+))?\}/g, function (_, k, j) { var w = V[k] == null ? '{?}' : String(V[k]);   /* a value we do not have: the wording is dropped in choose() */ if (!j) return w; var J = JO[j] || [j, j]; return w + (hasB(w) ? J[0] : J[1]); }); }
  function choose(C, F, V, top) {
    var cand = []; F.forEach(function (f) { if (!f || (M.used[f[0]] || 0) >= (f.cap || 1)) return; var ws = f.slice(1).map(function (t) { return { t: t, s: fillT(t, V) }; }).filter(function (w) { return w.s.length <= MAXLEN && !M.said[w.s] && !M.said[w.t.replace(/\{p\d\}/, '{p}')] && !/\{|undefined|NaN/.test(w.s) && !/(^| )(이|가|은|는|을|를) /.test(w.s); }); if (ws.length) cand.push({ k: f[0], ws: ws, e: f.e }); });
    if (!cand.length) return null; var c = rnd(cand.slice(0, top || 3)), best = -1, pool = [];
    c.ws.forEach(function (w) { var a = Math.min(KEEP + 1, age(C, w.t)); if (a > best) { best = a; pool = [w]; } else if (a === best) pool.push(w); });
    var w = rnd(pool); M.used[c.k] = (M.used[c.k] || 0) + 1; if (c.e) M.ref[c.e] = (M.ref[c.e] || 0) + 1; M.said[w.s] = 1; M.said[w.t.replace(/\{p\d\}/, '{p}')] = 1; mark(C, w.t); M.n++; if (M.n % 6 === 0) save(); return w.s;
  }

  // one moment is not brought up again and again: at most twice while the match runs, once more at full time
  function add(F, ek, f, ft) { if ((M.ref[ek] || 0) >= (ft ? 3 : 2)) return; f.e = ek; F.push(f); }
  // a fact that may come back n times in a match, each time in other words
  function cp(n, f) { f.cap = n; return f; }
  function onPitch(C) { return ((C.snap && C.snap.men) || []).filter(function (p) { return p && p.name && !p._gone && p.rating > 0; }); }
  function gk(C) { var men = (C.snap && C.snap.men) || [], k = men.filter(function (p) { return p && p._ps === 'GK' && !p._gone && p.rating >= 7.3; })[0]; return k ? last(k.name) : ''; }
  function lastGoal() { return M.goals[M.goals.length - 1] || null; }
  function prevBig(t, arr) { return arr.filter(function (b) { return b > 0 && b < t - 1; }).pop() || 0; }

  // ② 이야기 and ③ 여운 for one moment; null = say the usual line
  function line(sit, C, x, i, rep) {
    if (!C || !C.snap || !C.snap.scoreOK || C.snap.so || C.spW) return null; reset(C);
    var s = C.snap, mn = s.min || 0, o = (C.ctx && C.ctx.os) || '상대', dU = (s.us || 0) - (s.ts || 0), V = { o: o, mn: mn, left: mn <= 88 ? 90 - mn : null   /* added time and extra time: no 'n분 남았다' */ }, F = [], sn = C.seen || {};
    var idle = /^idle/.test(sit);
    // saga-v1: the story that runs over many matches, when the chat has it this time (mod-saga.js wrote the lines before kick-off); one of them per call, each said once
    if ((sit === 'kick' && i > 0 || idle && mn <= 40) && chance(sit === 'kick' ? 0.35 : 0.2)) { var sg = saga(C).filter(function (z) { return z.v === 'chat'; })[0]; if (sg && !(sg.t === 'dry' && M.goals.length)) { var sl = choose(C, sg.said.chat.map(function (t, k) { return ['saga' + k, t]; }), V, 4); if (sl) return sl; } }
    if (sit === 'goal') {
      if (!rep && i < 2) return null; if (!chance(0.85)) return null;
      var g0 = M.goals.filter(function (g) { return g.n === (+(x && x.gn) || s.us); })[0]; if (!g0 || (g0.sn || 0) >= 5) return null; var g = who(C, g0);
      V.t = g.t; V.g = g.who || ''; V.a = g.ast && g.ast !== g.who ? g.ast : ''; var lc = M.conc[M.conc.length - 1], pb = prevBig(g.t, M.bigU); V.tc = lc ? lc.t : 0; V.nc = lc ? Math.max(1, g.t - lc.t) : 0; V.tb = pb; V.d = g.us - g.ts; V.cnt = g.cnt; V.sea = g.sea; V.age = g.age;
      if (g.kind === 'turn') F.push(['turn', '끌려가다 뒤집었다', '이걸 뒤집네 진짜', '{tc}분 실점 이걸로 지웠다', '지고 있던 경기 맞냐', '뒤집는 맛 이거지', '{tc}분엔 한숨 쉬었는데 지금은 웃는다', '역전이다 자리에서 일어났다']);
      if (g.kind === 'eq' && V.tc) F.push(['eq', '{tc}분 실점 {nc}분 만에 갚았다', '{nc}분 만에 다시 원점', '실점하고 {nc}분 만에 동점', '{nc}분 만에 따라붙었다', '{tc}분 실점은 이제 없던 일', '동점골이 이렇게 빨리 나오네']);
      if (g.kind === 'open') F.push(['open', '{t}분 선제골 크다', '먼저 넣으니까 마음 편하다', '{o} 상대로 먼저 넣었다', '{t}분에 먼저 웃는다', '선제골 넣은 날은 느낌이 좋다', '{o}전 첫 골은 우리 거']);
      if (g.kind === 'more') F.push(['more', '{d}골 차 이제 숨 쉰다', '{t}분에 쐐기 박았다', '{d}골 차면 편하게 본다', '{d}골 차 어깨 펴고 본다', '{t}분 이 골로 한숨 돌렸다', '{o} 상대로 {d}골 차 기분 좋다']);
      if (g.kind === 'back') F.push(['back', '한 골 따라갔다 {left}분 남음', '아직 {left}분 있다 하나 더', '{t}분 만회골 분위기 온다', '{t}분 추격골 이제 시작이다', '한 골 넣으니까 나도 힘이 난다', '따라가는 골 나왔다 포기 없다']);
      if (g.kind === 'lead' && V.tc) F.push(['lead', '{tc}분에 따라잡혔는데 다시 앞선다', '다시 리드 잡았다', '{tc}분 동점은 잠깐이었다', '다시 앞서 간다 이 맛이다', '리드 되찾았다 {t}분']);
      // fcmore-v1: more moments, all from the minute, the score and the goals already noted
      if (V.g && g.cnt === 3) F.push(['hat', '{g} 해트트릭이다', '{g} 오늘 세 골 실화냐', '{g} 공 챙겨 가라 오늘', '세 번째도 {g} 미쳤다']);
      var pg0 = M.goals.filter(function (q) { return q.n < g0.n; }).pop(); if (pg0 && g.t - pg0.t <= 6 && g.t > pg0.t) { V.q = g.t - pg0.t; F.push(['quick', '{q}분 만에 또 넣었다', '연속 골이다 정신없다', '숨 돌릴 틈도 없이 또 골', '{q}분 사이 두 골 뭐냐']); }
      if (g.kind === 'open' && g.t <= 8) F.push(['gearly', '{t}분 만에 넣었다 자리 앉기도 전에', '시작하자마자 골이다', '{t}분 골 늦게 온 사람 못 봤겠다', '초반부터 터진다 오늘']);
      if (g.t >= 41 && g.t <= 45) F.push(['gb4', '하프타임 직전 골 제일 좋다', '전반 끝나기 전에 넣었다', '{t}분 골 들고 쉬러 간다']);
      if (g.t >= 46 && g.t <= 50 && !firstHalf(C)) {
        V.ht = g.t - 45;
        F.push(['gaht', '후반 시작하자마자 골', '쉬는 시간에 잠깐 나갔으면 놓칠 뻔', '후반 {ht}분 만에 터졌다', '하프타임에 뭘 먹었길래']);
      }
      if (g.t >= 85 && V.d === 1) F.push(['glate', '{t}분 극장골이다', '이 시간에 골이라니 소름', '{t}분 골 목 다 쉬었다', '막판에 이런 골 반칙이다', '{t}분 이래서 끝까지 본다']);
      if (V.d >= 3) F.push(['rout', '{d}골 차 오늘 잔칫날이다', '{o} 상대로 {d}골 차 꿈이냐', '골 잔치다 계속 가자', '오늘 하이라이트 길겠다']);
      if (V.g && g.cnt === 2) F.push(['multi', '{g} 오늘만 두 골', '{g} 멀티골 ㄷㄷ', '{g|이} 또 넣었다 오늘 두 번째', '{g} 두 번째 골 오늘 날이다', '{g} 한 경기 두 골 실화냐', '{g} 오늘 골문이 크게 보이나 봐']);
      var sd = g.full && g.cnt === 1 && saga(C).filter(function (z) { return z.t === 'dry' && z.p === (Y.cleanName ? Y.cleanName(g.full) : g.full); })[0]; if (sd) { V.sn = sd.n + 1; F.length = 0; F.push(cp(3, ['sagaend', '{g} {sn}경기 만에 터졌다', '{g} 드디어 넣었다', '기다린 보람 있다 {g}', '{g} 그동안 마음고생 많았지', '{sn}경기 만이다 {g} 울어도 된다'])); }   // saga-v1: the day it ends
      if (V.g && V.a && !sd) F.push(['ast', '{a} 패스가 다 했다', '{a|이} 만들고 {g|이} 넣고', '{a} 도움도 박수 쳐 줘라', '{a|과} {g} 호흡 좋다', '{a} 그 패스 다시 보고 싶다', '{a} 발끝에서 시작됐다', '{a} 시야 미쳤다', '{g} 골 절반은 {a} 거다']);
      if (pb && mn - pb <= 50) add(F, 'b' + pb, ['pay', '{tb}분에 놓친 거 이걸로 갚았다', '{tb}분 그거 아쉬웠는데 결국 넣네', '{tb}분 찬스 놓치고 속상했는데', '{tb}분 아쉬움 이제 털었다', '{tb}분엔 머리 감쌌는데 이번엔 넣었다']);
      if (V.g && g.type === 'head') F.push(['type', '{g} 머리로 넣었다', '{g} 헤더 타이밍 봐라', '{g} 높이가 다르다', '헤더 골은 언제 봐도 시원하다', '{g} 머리에 정확히 맞았다']);
      if (V.g && g.type === 'free') F.push(['type', '{g} 프리킥 그대로 꽂았다', '프리킥을 저렇게 차네', '{g} 프리킥 궤적 봤냐', '프리킥 골 오랜만에 본다', '{g} 킥 감각 살아 있다']);
      if (V.g && g.type === 'long') F.push(['type', '{g} 중거리 미쳤다', '저 거리에서 저게 들어가네', '{g} 저걸 때릴 생각을 하네', '중거리 골은 반칙이다 너무 멋있다', '{g} 슛 소리 여기까지 들린다']);
      if (V.g && g.type === 'pkGoal') F.push(['type', '{g} PK 침착했다', 'PK인데 내가 더 떨림', '{g} PK 찰 때 숨 참았다', 'PK 넣는 것도 실력이다', '{g} 믿고 봤다']);
      if (V.g && g.sub) F.push(['sub', '교체로 들어온 {g|이} 해냈다', '{g} 넣으려고 들어왔네', '교체 카드가 골이 됐다', '{g} 들어오자마자 보여 준다', '벤치에서 나온 골 더 짜릿하다', '{g} 몸 풀 때부터 느낌 왔다']);
      if (V.g && g.full) { var k = streak(C, g.full); V.k = k + 1; if (k >= 1 && g.cnt === 1) F.push(['streak', '{g} {k}경기 연속 골', '{g} 요즘 매 경기 넣는다', '{g} {k}경기째 골 맛 본다', '{g} 연속 골 안 끊긴다', '{g} {k}경기째 넣는 중 무섭다', '{g} 골 감 식을 줄 모른다']); }
      if (V.g && g.sea >= 3 && g.cnt === 1 && s.gsOK) F.push(['sea', '{g} 시즌 {sea}호', '{g} 벌써 시즌 {sea}골째', '{g} {sea}호 골 축하한다', '{g} 시즌 {sea}골 쌓인다', '{sea}번째 골도 {g}답다']);
      if (V.g && g.age && g.age <= 20) F.push(['age', '{g} 아직 {age}살이다', '{age}살이 저걸 넣네', '{age}살 {g} 겁이 없다', '{g} {age}살에 이런 골을', '{age}살 맞냐 침착한 거 봐']);
      if (V.g && g.mid) F.push(['mid', '{g} 데려오길 잘했다', '{g} 영입 잘했네 진짜', '{g} 온 뒤로 팀이 달라 보인다', '{g} 우리 팀 와 줘서 고맙다']);
      if (s.livePos && lg(C) && mn >= 20) { V.pos = s.livePos; F.push(['pos', '이대로 끝나면 {pos}위', '지금 이대로면 {pos}위다', '{pos}위 자리 보인다', '이 골로 {pos}위까지 올라간다']); }
      if (g.og) F.push(cp(5, ['ogus', '상대 자책골이다 고맙게 받자', '저쪽이 넣어 줬네 ㅋㅋ', '자책골도 똑같은 한 골', '우리가 몰아붙이니까 나온 거다', '{t}분 자책골 잘 받았다', '운도 우리 편이다 오늘', '{o} 수비가 급했다', '들어갔으면 됐다 누가 넣든']));   // og-side-v1
      if (V.g) F.push(cp(3, ['gname', '{g} 해줄 줄 알았다', '{g} 골 감 살아 있네', '{t}분 {g} 골 저장', '역시 {g} 이럴 때 넣는다', '{g} 오늘 뭔가 할 줄 알았다', '{g} 이름 크게 불러 줘라', '{g} 세리머니 다시 보여 줘', '{t}분은 {g}의 시간']));
      F.push(cp(2, ['gopp', '{o} 골문 드디어 열었다', '{o} 수비 무너뜨렸다', '{o} 상대로 {t}분에 넣었다', '{t}분 이 골 오래 기억한다', '{o}전 골 장면 다시 보자']));
      var gl = choose(C, F, V, 6); if (gl) g0.sn = (g0.sn || 0) + 1; return gl;
    }
    if (sit === 'conc') {
      var c0 = M.conc[M.conc.length - 1]; if (!c0) return null; V.t = c0.t; var lg0 = M.goals[M.goals.length - 1], bt = prevBig(c0.t, M.bigT); V.tt = bt;
      if (lg0 && c0.us === c0.ts) { V.n = Math.max(1, c0.t - lg0.t); F.push(['lost', '{n}분 지킨 리드였는데', '{n}분 동안 잘 버텼는데 아깝다', '{n}분 버틴 게 아깝다', '리드가 {n}분에서 끝났다 아쉽다', '{n}분 동안 좋았는데']); }
      if (bt && c0.t - bt <= 20) F.push(['warn', '{tt}분에도 위험했는데 결국', '{tt}분 장면 넘기고 안심했는데', '{tt}분에 한 번 넘겼는데 두 번은 안 됐다', '{tt}분부터 불안하긴 했다']);
      if (c0.ts === 1 && c0.t >= 60) F.push(['cs', '{t}분까지 잘 막았는데', '무실점이 {t}분에서 끝났다', '{t}분까지 버틴 수비 아깝다', '오늘 첫 실점이 {t}분에 나왔다']);
      var pc0 = M.conc.filter(function (q) { return q.n < c0.n; }).pop();   // fcmore-v1
      if (pc0 && c0.t - pc0.t <= 6 && c0.t > pc0.t) F.push(['cquick', '연달아 실점 잠깐 숨 고르자', '몇 분 사이 두 골은 아프다', '정신 차리고 다시 가자']);
      if (c0.t <= 8 && c0.ts === 1) F.push(['cearly', '{t}분 실점 아직 시간 많다', '시작하자마자 한 방 맞았다', '초반 실점 괜찮다 이제 시작']);
      if (c0.t >= 41 && c0.t <= 45) F.push(['cb4', '하프타임 직전 실점 아쉽다', '전반 끝나기 전에 이건 아깝다', '쉬는 시간에 털고 나오자']);
      if (c0.t >= 46 && c0.t <= 50 && !firstHalf(C)) F.push(['caht', '후반 시작하자마자 실점이라니', '후반 초반에 한 방 맞았다', '후반 아직 길다 괜찮다']);
      if (c0.t >= 85 && c0.ts >= c0.us) F.push(['clate', '{t}분에 이건 너무 아프다', '막판 실점 할 말이 없다', '이 시간 실점 가슴 아프다', '끝까지 응원한다 그래도']);
      if (dU < 0 && mn <= 80) F.push(['time', '{left}분이면 충분히 따라간다', '아직 {left}분 남았다 고개 들자', '{left}분 남았다 아직 모른다', '{left}분이면 두 골도 넣는다', '남은 {left}분 믿고 본다']);
      if (c0.us === c0.ts) F.push(cp(2, ['cdraw', '다시 원점 {left}분 남았다', '{t}분에 동점 됐다 아직 괜찮다', '동점이면 다시 하면 된다', '동점 됐다 여기서부터 다시', '{t}분 동점 허용 아쉽지만 괜찮다']));
      F.push(cp(2, ['copp', '{o} 한 방이 있었네', '{o} 이번 건 잘 찼다 인정', '{t}분 이 장면은 잊자', '{o} 골은 여기까지만', '{t}분 실점 털고 다시 가자']));
      return choose(C, F, V, 5);
    }
    if (sit === 'bigU') {
      if (!rep && i < 1) return null; if (!chance(0.75)) return null; var nb = M.bigU.length, p2 = prevBig(mn, M.bigU); V.n = nb; V.tb = p2;
      if (nb >= 2 && p2) add(F, 'b' + p2, ['again', '{tb}분에 이어 또 아깝다', '{tb}분 것도 그렇고 오늘 문이 좁다', '큰 찬스만 오늘 {n}번째', '{tb}분도 지금도 한 끗 차이', '오늘 {n}번째 아쉬움이다']);
      if (nb === 1) F.push(['first', '{mn}분 이 장면 기억해 둔다', '이건 나중에 생각날 장면', '{mn}분 이건 들어갔어야 했다', '이 장면 자기 전에 생각난다', '{mn}분 탄식이 절로 나왔다', '방금 건 진짜 종이 한 장 차이']);
      if (dU < 0) F.push(['need', '이런 게 들어가야 따라간다', '지고 있을 땐 이게 들어가야', '이런 찬스 하나만 살리면 된다', '따라가려면 이런 게 들어가야 하는데']);
      if (dU === 0 && mn >= 70) F.push(['need', '{mn}분에 이 찬스는 너무 아깝다', '{mn}분 이게 결승골이었어야', '이 시간에 이 찬스 아쉬워 죽겠다']);
      F.push(cp(2, ['uopp', '{mn}분 이게 안 들어가네', '{o} 골문 오늘 좁다', '{mn}분 장면 다시 보고 싶다', '{o} 가슴 쓸어내렸겠다', '{mn}분 골인 줄 알고 일어났다']));
      return choose(C, F, V, 5);
    }
    if (sit === 'bigT') {
      if (!rep && i < 1) return null; if (!chance(0.75)) return null; var nt = M.bigT.length, p3 = prevBig(mn, M.bigT), kp = gk(C); V.tt = p3; V.gk = kp;
      if (nt >= 2 && p3 && mn - p3 <= 12) { V.n = mn - p3; F.push(['wave', '{n}분 사이 두 번째 위기', '{tt}분에 이어 또 흔들린다', '연달아 위험하다 정신 차리자', '{tt}분도 지금도 가슴 철렁']); }
      if (kp) F.push(['gk', '{gk} 없었으면 벌써 먹었다', '{gk} 오늘 몇 개째 막는 거냐', '{gk} 덕에 산다 오늘', '{gk} 한 번 더 외쳐 보자', '{gk} 오늘 벽이다', '{gk} 이름 한 번 외치자']);
      if (dU === 1) F.push(['hold', '한 골 차라 심장 떨어지는 줄', '이 한 골 꼭 지키자', '한 골 차에 이런 장면은 반칙이다', '리드 날아가는 줄 알았다']);
      F.push(cp(2, ['topp', '{o} 이번 건 진짜 위험했다', '{mn}분 가슴 쓸어내렸다', '{mn}분 장면 심장 철렁했어', '{o} 이런 거 한 번씩 무섭다', '{mn}분 그건 들어간 줄 알았다']));
      return choose(C, F, V, 5);
    }
    if (sit === 'sub') {
      if (!x || !x.p || !chance(0.6)) return null; V.p = x.p; var men = s.men || [], pm = men.filter(function (p) { return p && last(p.name) === x.p; })[0], q = (pm && pm._sq) || {}; V.age = +q.age || 0; V.sea = +q.goals || 0;
      if (V.sea >= 5) F.push(['sgoal', '{p} 들어온다 한 방 기대', '시즌 {sea}골 {p} 나온다', '{p} 골 냄새 맡으러 들어온다', '{p} 들어오면 뭔가 생긴다']);
      if (V.age && V.age <= 19) F.push(['sage', '{p} {age}살 기회 왔다', '{age}살 {p} 보여 줘라', '{age}살 {p} 떨지 말고 해라', '{p} 오늘 이름 알리자']);
      if (mn < 55 && mn > 5 && !s.paused) F.push(['early', '{mn}분 교체면 빠르네', '교체를 {mn}분에 쓴다', '{mn}분에 벌써 교체 카드', '이른 교체다 {mn}분']);
      if (mn >= 78 && dU > 0) F.push(['lock', '{p} 넣고 잠그러 가나', '{p} 남은 시간 잘 지켜 줘', '{p} 들어와서 뒤를 채운다', '{p} 남은 시간 든든하게']);
      if (mn >= 70 && dU < 0) {
        var card = ['card', '{p} 이름 보니까 또 기대하게 되네', '{p} 들어가서 뭐라도 해 줘', '{p} 나왔다 같이 힘내자'];
        var match = liveM(C);
        // Only FM's own remaining count, with exactly one identified arrival in this minute.
        if (match && match.qsSubs === 0 && pm && +pm.on === mn && pm.off == null && !pm.red && !pm.gone &&
            men.filter(function (p) { return p && (+p.on === mn || last(p.name) === x.p); }).length === 1)
          card.push('{p} 마지막 카드다', '{p} 오늘 마지막 교체다');
        F.push(card);
      }
      if (mn >= 70 && dU === 0) F.push(['card', '{p} 한 방만 부탁한다', '{p} 들어가서 결판 내자', '{p} 들어왔다 분위기 바꾸자', '{p} 발끝에 걸어 본다']);
      return choose(C, F, V, 3);
    }
    if (sit === 'redU' || sit === 'redT') {
      if (!rep && i < 2) return null; if (!chance(0.5)) return null;
      if (sit === 'redU') F.push(['red', '{left}분을 10명으로 버텨야 한다', '10명으로 {left}분 길다', '남은 {left}분 한 발 더 뛰자', '한 명 적어도 {left}분 버틴다', '10명이어도 포기는 없다']);
      else F.push(['red', '{left}분 동안 한 명 많다', '수적 우위 {left}분 살리자', '{o} 10명 이제 몰아치자', '한 명 많을 때 넣어야 한다', '{o} 한 명 빠졌다 지금이다']);
      return choose(C, F, V, 3);
    }
    if (sit === 'half') {
      if (i < 1 || !chance(0.75)) return null; var hg = lastGoal(), hc = M.conc[M.conc.length - 1]; V.n = M.bigU.length; V.us = s.us || 0;
      if (hg) { var h1 = who(C, hg); V.g = h1.who || ''; V.t = hg.t; if (V.g && V.us === 1 && M.goals.length === 1) F.push(['hgoal', '전반은 {g} 골이 다 했다', dU > 0 ? '{t}분 {g} 골로 앞선 전반' : '{t}분 {g} 골이 기억난다', '전반 하이라이트는 {t}분 {g}', dU > 0 ? '{g} 골 덕에 편한 하프타임' : '{g} 후반에도 한 번 더']); }
      if (hc && dU < 0) { V.tc = hc.t; add(F, 'c' + hc.t, ['hconc', '{tc}분 실점만 아니었으면', '{tc}분 그 장면만 빼면 괜찮았다', '전반 옥에 티는 {tc}분', '{tc}분 빼고는 할 만했다']); }
      if (!s.us && !s.ts && !M.goals.length && !M.conc.length && M.bigU.length + M.bigT.length <= 1) F.push(['hquiet', '전반은 탐색전이었다', '전반은 서로 조심만 했네', '전반은 간만 봤다', '전반은 조용히 지나갔다', '후반에 진짜가 나온다']);
      if (M.bigU.length >= 2 && !s.us && !M.goals.length) F.push(['hbig', '큰 찬스 {n}번에 0골은 아쉽다', '전반에 넣을 건 넣었어야', '찬스 {n}번이 계속 눈에 밟힌다', '전반에 하나만 들어갔어도']);
      var kh = gk(C); if (kh && M.bigT.length >= 2) { V.gk = kh; F.push(['hgk', '전반은 {gk|이} 지켰다', '내 전반 최고는 {gk}', '{gk} 덕에 무사히 전반 끝', '전반 박수는 {gk}에게']); }
      var hb = onPitch(C).sort(function (a, b) { return b.rating - a.rating; })[0]; if (hb && hb.rating >= 7.2) { V.p = last(hb.name); F.push(cp(2, ['hbest', '전반은 {p|이} 제일 좋았다', '{p} 전반 내내 잘 보였다', '후반에도 {p} 믿는다', '내 전반 MVP는 {p}', '전반 내 눈엔 {p}만 보였다', '{p} 전반 몸이 가볍더라', '{p} 후반에도 이대로만'])); }
      F.push(cp(2, dU > 0 ? ['hsc', '{o} 상대로 앞선 채 전반 끝', '이대로 후반 45분만 가자', '전반은 우리가 가져왔다', '앞서서 쉬는 하프타임 좋다', '전반 스코어 마음에 든다', '후반도 이 분위기로 가자'] : dU < 0 ? ['hsc', dU === -1 ? '한 골이면 다시 원점이다' : '후반엔 한 골부터 따라가자', '{o} 후반엔 꼭 잡자', '후반 첫 골만 우리 거였으면', '전반은 잊고 후반 보자', '후반에 분위기 바꾸자', '아직 절반 남았다 괜찮다'] : ['hsc', '후반에 승부 보자', '{o}전 후반이 진짜다', '동점으로 후반 간다', '전반 끝 점수는 똑같네', '후반 첫 골 누구 거일까', '하프타임 물 마시고 다시 집중']));
      return choose(C, F, V, 5);
    }
    if (sit === 'half2') {
      if (!chance(0.6)) return null;
      F.push(cp(3, dU > 0 ? ['h2', '후반도 {o} 눌러 주자', '후반 45분 이대로만', '{o} 후반에 나올 거다 버티자', '후반에 하나 더 보고 싶다', '후반 시작 이 흐름 그대로', '후반에도 웃으면서 보자'] : dU < 0 ? ['h2', '후반 45분에 뒤집자', '{o} 후반엔 뚫는다', '후반 첫 골이 우리 거면 된다', '45분 남았다 고개 들자', '후반은 우리 시간이다', '후반 시작한다 다시 응원 간다'] : ['h2', '후반에 {o} 골문 열자', '후반 첫 골이 중요하다', '{o}전 후반 시작', '45분 안에 하나만 넣자', '후반 시작 이제 승부다', '후반엔 누가 먼저 웃나']));
      return choose(C, F, V, 3);
    }
    if (sit === 'late') {
      if (!chance(0.75)) return null; var lg1 = lastGoal(); if (lg1) { var l1 = who(C, lg1); V.g = l1.who || ''; V.t = lg1.t; }
      if (dU === 1 && lg1 && V.g) F.push(['lhold', '{t}분 {g} 골 끝까지 지키자', '{g} 골 헛되게 하지 말자', '{g} 골이 결승골 되게 하자', '{t}분 골 값지게 만들자']);
      if (dU === -1) F.push(['lchase', '{left}분 안에 하나만 제발', '남은 {left}분 다 쏟자', '{left}분 기적 한 번만', '남은 {left}분 눈 못 뗀다']);
      if (M.redU && dU >= 0) F.push(['lten', '10명으로 여기까지 왔다', '10명인데 잘 버틴다', '10명으로 버틴 것만도 대단하다', '한 명 없이 끝까지 간다']);
      if (dU === 0 && M.bigU.length >= 2) { V.n = M.bigU.length; F.push(['lbig', '찬스 {n}번 놓친 게 계속 걸린다', '찬스 {n}번이 자꾸 생각난다', '놓친 {n}번 중 하나만 들어갔어도']); }
      F.push(cp(4, dU >= 2 ? ['lst', '{left}분 남았다 승점 3점 보인다', '{o}전 이제 거의 다 왔다', '남은 {left}분 편하게 본다', '{left}분만 더 즐기자'] : dU === 1 ? ['lst', '{left}분만 버티자 제발', '남은 {left}분이 제일 길다', '{o} 막판에 올라온다 조심', '{left}분 시계가 안 간다', '한 골 차 {left}분 심장 아프다'] : dU === 0 ? ['lst', '{left}분 남았다 한 골 승부', '{o}전 막판 한 방만', '남은 {left}분에 갈린다', '{left}분 안에 누가 넣냐'] : ['lst', '{left}분이면 아직 모른다', '남은 {left}분 끝까지 본다', '{o} 시간 끌기 시작하겠네', '{left}분 한 번만 더 가자']));
      return choose(C, F, V, 5);
    }
    if (/^ft[WDL]$/.test(sit)) {
      keep(C, sit.charAt(2)); if (i < 1 || !chance(0.85)) return null; V.us = s.us || 0; V.ts = s.ts || 0;
      var win = null; M.goals.forEach(function (g) { if (g.us - g.ts === 1 && !M.conc.some(function (c) { return c.t > g.t && c.us <= c.ts; })) win = win || g; });
      var bs = s.best && s.best.rating >= 7.5 ? last(s.best.name) : ''; V.best = bs; var fb = M.bigU[M.bigU.length - 1] || 0, fc = M.conc[M.conc.length - 1], fg = lastGoal(); V.tb = fb;
      if (sit === 'ftW') {
        if (win) { var w1 = who(C, win); V.t = win.t; V.g = w1.who || ''; F.push(['dec', '오늘은 {t}분이 갈랐다', '{t}분 그 골이 결승골', V.g ? '{g} {t}분 골이 승점 3점' : '{t}분 골이 승점 3점']); }
        if (M.conc.some(function (c) { return c.ts > c.us; })) F.push(['cb', '끌려가다 뒤집은 경기 오래 간다', '지고 있다가 이긴 게 제일 맛있다', '역전승은 두 배로 기쁘다', '오늘 경기 한 편의 영화였다']);
        if (!M.conc.length && (s.ts || 0) === 0) F.push(['cs', '무실점까지 완벽한 날', '한 골도 안 줬다 오늘', '실점 0 깔끔하다', '무실점 승리 제일 좋아한다']);
        if (M.redU) F.push(['ten', '10명으로 이걸 이겼다', '한 명 없이 지켜 냈다', '한 명 적은데 이긴 날 잊지 못한다']);
        if ((s.us || 0) - (s.ts || 0) >= 3) F.push(['fbig', '오늘은 완승이다', '{us}대{ts} 스코어 액자에 건다', '이런 대승 오랜만에 본다', '오늘 경기 두 번 본다']);   // fcmore-v1
        if (win && win.t >= 85) F.push(['flate', '{t}분 극장골 평생 간다', '막판에 이긴 경기 제일 짜릿하다', '끝까지 본 보람 있다']);
        if ((s.us || 0) + (s.ts || 0) >= 5) F.push(['fmany', '골 많이 난 경기 재밌었다', '오늘 골 구경 실컷 했다']);
        if (bs) F.push(cp(2, ['mom', '오늘 내 MOM은 {best}', '{best} 오늘 최고였다', '{best} 덕에 이겼다', '{best} 오늘 이름값 했다', '{best} 박수 한 번 더']));
        F.push(cp(3, ['fopp', '{o} 잡았다 승점 3점', '{o}전 승리 기분 좋다', '{us}대{ts} 승리 저장', '{o} 상대로 {us}골 넣었다', '{o}전 이긴 날 잠 잘 온다']));
      } else if (sit === 'ftD') {
        if (fg && fg.kind === 'eq') { V.t = fg.t; F.push(['deq', '{t}분 동점골 아니었으면 졌다', '{t}분 골로 승점 1점 건졌다', '{t}분 골이 오늘을 살렸다', '{t}분 동점골 고맙다']); }
        if (fc && fc.us === fc.ts) { V.tc = fc.t; add(F, 'c' + fc.t, ['dlost', '{tc}분 실점이 두고두고 아깝다', '{tc}분만 넘겼으면 이겼다', '{tc}분이 자꾸 생각난다', '{tc}분 전으로 돌아가고 싶다'], 1); }
        if (fb) add(F, 'b' + fb, ['dbig', '{tb}분 찬스가 계속 생각난다', '{tb}분 그게 들어갔으면 이겼다', '{tb}분이 오늘의 갈림길이었다', '{tb}분 그 장면 꿈에 나오겠다'], 1);
        if (!(s.us || 0) && !(s.ts || 0)) F.push(['f00', '0대0인데 지루하진 않았다', '골은 없어도 긴장은 있었다', '무실점은 챙겼다']);   // fcmore-v1
        if ((s.us || 0) >= 2) F.push(['fmany', '{us}대{ts} 난타전이었다', '골은 많이 났는데 비겼네']);
        if (M.redU) F.push(['ten', '10명으로 비긴 건 잘한 거다', '10명으로 승점 챙겼다 박수', '한 명 없이 비긴 건 값지다']);
        if (bs) F.push(['mom', '그래도 {best|은} 좋았다', '오늘 내 MOM은 {best}', '{best} 덕에 볼 맛 났다', '오늘 수확은 {best}']);
        F.push(cp(3, ['fopp', '{o}전 승점 1점 챙겼다', '{us}대{ts} 아쉽지만 받아들인다', '{o} 상대로 지진 않았다', '{o}전은 다음에 끝내자']));
      } else {
        if (fb) add(F, 'b' + fb, ['lbig', '{tb}분 그게 들어갔으면 달랐다', '{tb}분 찬스가 제일 아깝다', '{tb}분이 계속 아쉽다', '{tb}분 찬스 하나가 갈랐다'], 1);
        if (fc) { V.tc = fc.t; add(F, 'c' + fc.t, ['lconc', '{tc}분 실점이 컸다', '{tc}분 전까지는 괜찮았는데', '{tc}분부터 꼬였다 아쉽다', '{tc}분 실점 뒤로 어려웠다'], 1); }
        if ((s.ts || 0) - (s.us || 0) === 1) F.push(['fl1', '한 골 차라 더 아쉽다', '딱 한 골이 모자랐다', '한 끗 차이였다 다음엔 이긴다']);   // fcmore-v1
        if (fg) { var f1 = who(C, fg); V.g = f1.who || ''; V.t = fg.t; if (V.g) F.push(['lgoal', '{g} 골은 건졌다', '{t}분 {g} 골만 기억한다', '{g} 골은 오늘의 위안', '{t}분 {g} 골은 좋았다']); }
        F.push(cp(3, ['fopp', '{o} 오늘은 잘하더라 인정', '{o}전은 다음에 갚자', '{us}대{ts} 오늘은 여기까지', '{o}전 진 건 빨리 잊자']));
      }
      return choose(C, F, V, 6);
    }
    if (sit === 'kick') {
      if (i < 2 || !chance(0.6)) return null; var mt = store(C).mt.filter(function (r) { return r.id !== C.id; }), lm = mt[mt.length - 1], men2 = s.men || [];
      if (lm && lm.g && lm.g.length) { var pg = lm.g.filter(function (n) { return men2.some(function (p) { return p && p.name === n; }); })[0]; if (pg) { V.g = last(pg); V.k = streak(C, pg) + 1;
        if (V.k >= 3) F.push(['kstreak', '{g} 오늘도 넣으면 {k}경기 연속', '{g} 연속 골 이어 가자', '{g} 연속 골 오늘도 본다', '{g} {k}경기째 도전이다']); else F.push(['klast', '{g} 지난 경기 골 감 그대로', '지난 경기 넣은 {g} 오늘도 믿는다', '{g} 지난번처럼 한 번 더', '{g} 지난 경기 골 아직 생생하다', '{g} 오늘도 골 냄새 난다']); } }
      if (lm && lm.cb) F.push(['kcb', '지난 경기 역전승 기운 그대로', '지난번처럼 끝까지 가 보자', '지난 역전승 아직도 짜릿하다', '지난 경기 그 기세로 가자']);
      F.push(cp(3, ['kopp', '오늘 {o} 잡자', '{o}전 기다렸다', '{o} 상대로 승점 3점 가자', '{o}전 시작한다 집중', '오늘 {o} 어떻게 나오나 보자', '{o}전 첫 골은 우리가', '{o}전 느낌 좋다 오늘', '{o} 만나는 날 기다렸다', '{o}전 킥오프 심장 뛴다', '{o} 상대로 재밌는 경기 보자']));
      if (C.ctx && C.ctx.cs) { V.cs = C.ctx.cs; F.push(['kus', '{cs} 오늘도 가 보자', '{cs} 믿고 본다 오늘도', '{cs} 응원하러 왔다', '오늘도 {cs} 편이다', '{cs} 경기 날이 제일 좋다', '{cs} 보려고 일찍 왔다', '{cs} 오늘 웃게 해 줘', '{cs} 경기는 못 참지']); }
      return choose(C, F, V, 5);
    }
    if (idle) {
      // ③ 여운: a moment comes back once, some minutes later
      var e = M.echo.filter(function (q) { return mn >= q.due && mn - q.due <= 12; })[0];
      if (e && chance(0.5)) { M.echo = M.echo.filter(function (q) { return q !== e; });
        if (e.k === 'goal') { var eg = M.goals.filter(function (g) { return g.n === e.n; })[0]; if (!eg) return null; var e1 = who(C, eg); V.t = eg.t; V.g = e1.who || ''; V.a = e1.ast && e1.ast !== e1.who ? e1.ast : ''; V.n = mn - eg.t;
          if (eg.osh != null && s.oshOK && s.osh === eg.osh && dU > 0) F.push(['e-shut', '{o} {t}분 뒤로 슛이 없네', '{t}분 골 뒤로 {o} 조용하다', '{t}분 골 뒤로 {o} 잠잠하다', '아까 그 골 뒤로 상대 슛은 없네']);
          if (V.g) F.push(['e-goal', '아까 {g} 골 아직도 여운 있다', '{t}분 {g} 골 다시 보고 싶다', '{g} 골 장면 계속 생각남', '다음 골도 {g} 거였으면', '오늘 날짜 옆에 {g} 골이라고 써 둠', '{g} 골 생각에 아직 웃는 중']);
          if (V.a) F.push(['e-ast', '아까 {a} 패스 다시 봐도 좋다', '{a} 그 패스 계속 생각남', '{a} 패스 아직 눈에 선하다', '{a} 그 패스 오늘의 장면']);
          if (dU === 1) F.push(['e-hold', '{t}분 골 {n}분째 지키는 중', '{t}분에 넣고 {n}분 버텼다', '{t}분 골 아직 살아 있다', '{n}분째 리드 지킨다 좋다']);
          return choose(C, F, V, 4); }
        if (e.k === 'sub') { var sm = (s.men || []).filter(function (p) { return p && last(p.name) === e.p; })[0]; V.p = e.p; if (sm && sm.rating >= 7.2) F.push(['e-sub', '{p} 들어오고 달라졌다', '{p} 교체 잘 들어갔네', '{p} 넣은 게 통했다', '{p} 들어온 뒤로 활기 돈다', '{p} 교체 효과 보인다']); return choose(C, F, V, 2); }
        return null; }
      if (!chance(0.5)) return null;
      var lg2 = lastGoal(), evs = M.goals.map(function (g) { return g.t; }).concat(M.conc.map(function (c) { return c.t; }), M.bigU, M.bigT), lastEv = evs.length ? Math.max.apply(null, evs) : 0;
      V.d = dU; V.us = s.us || 0; V.ts = s.ts || 0; var on = onPitch(C).sort(function (a, b) { return b.rating - a.rating; }), h1left = 45 - mn;
      var ld = M.goals.filter(function (g) { return g.kind === 'open' || g.kind === 'lead' || g.kind === 'turn'; }).pop();   // lead-since-v1: the goal that took the lead, not the last one
      if (ld && dU >= 1 && mn - ld.t >= 15) { V.t = ld.t; V.n = mn - ld.t; F.push(['i-lead', '{t}분부터 {n}분째 앞서는 중', '리드 잡은 지 {n}분 됐다', '{n}분째 웃으면서 본다', '앞선 지 {n}분 기분 좋다']); }
      if (mn >= 25 && mn - lastEv >= 22 && !s.paused) { V.n = mn - lastEv; F.push(['i-quiet', '{n}분째 큰 장면이 없네', '조용한 지 {n}분 됐다', '{n}분째 잔잔하다 한 방 기다린다', '조용한 {n}분 폭풍 전야 같다', '{n}분 동안 숨 고르는 중']); }
      if (M.redU && mn - M.redU.t >= 10 && dU >= 0) { V.n = mn - M.redU.t; F.push(['i-ten', '10명으로 {n}분째 버틴다', '한 명 없이 {n}분 대단하다', '10명으로 {n}분 박수 친다']); }
      var tired = mn >= 62 ? on.filter(function (p) { return p.cond != null && p.cond <= 58 && p._ps !== 'GK'; })[0] : null; if (tired) { V.pt = last(tired.name); F.push(['i-tired', '{pt} 다리 무거워 보인다', '{pt} 많이 뛰었다 오늘', '{pt} 끝까지 힘내라', '{pt} 오늘 진짜 다 쏟는다']); }
      var pb2 = M.bigU[M.bigU.length - 1]; if (pb2 && dU <= 0 && mn - pb2 >= 12 && mn - pb2 <= 40) { V.tb = pb2; add(F, 'b' + pb2, ['i-big', '{tb}분 찬스가 아직 아른거린다', '{tb}분 그 장면 자꾸 떠오른다', '{tb}분 생각하면 아직 아쉽다', '{tb}분 찬스 잊히지가 않네', '{tb}분 그게 들어갔으면 지금 편했다', '아직도 {tb}분에 머물러 있다 나는']); }
      // how the score feels right now
      if (dU === 1 && mn >= 55) F.push(cp(3, ['i-w1', '한 골 차 {left}분 떨린다', '{o} 한 방만 조심하면 된다', '한 골 더 넣어야 마음 놓는다', '{left}분 남았는데 한 골 차다', '이 한 골 차 끝까지 가자']));
      if (dU === 1 && mn < 55) F.push(cp(2, ['i-w1a', '한 골로는 아직 모른다', '{o} 상대로 한 골 더 가자', '앞서니까 보기 편하다', '한 골 차 방심은 없다', '이 리드 소중하게 보자']));
      if (dU >= 2) F.push(cp(3, ['i-w2', '{d}골 차라 편하게 본다', '{o} 상대로 {d}골 차 실화냐', '{us}대{ts} 스코어 보기 좋다', '오늘은 걱정 없이 본다', '{d}골 차 이 맛에 본다']));
      if (dU === 0 && s.us > 0) F.push(cp(3, ['i-d1', '{us}대{us} 다음 골이 진짜다', '{o}전 다음 골이 갈린다', '동점인데 분위기는 모르겠다', '다음 골 우리가 넣자 제발', '팽팽하다 숨 막힌다', '동점이라 더 재밌다', '다음 골 넣는 쪽이 웃는다', '{o|과} 한 치 양보 없다']));
      if (dU === 0 && !s.us && mn >= 25) F.push(cp(3, ['i-d0', '{mn}분째 0대0 누가 먼저 넣냐', '{o} 골문 언제 열리냐', '{mn}분인데 아직 0대0', '첫 골 나올 때까지 못 일어나겠다', '0대0인데 눈을 못 떼겠다']));
      if (dU === -1) F.push(cp(3, ['i-l1', '한 골이면 원점이다', '{left}분 남았다 한 골만', '{o} 상대로 이대로 못 끝낸다', '한 골 차는 금방이다', '아직 {left}분 있다 믿는다']));
      if (dU <= -2) F.push(cp(2, ['i-l2', '한 골부터 넣고 보자', '{left}분 끝까지 본다 나는', '하나만 넣으면 분위기 온다', '하나 넣으면 달라진다 믿는다', '끝날 때까지 응원한다']));
      // the men who stand out today (no numbers: the 정보판 shows those)
      if (mn >= 20) on.slice(0, 3).forEach(function (p, ix) { if (p.rating < 7.3) return; V['p' + ix] = last(p.name); var q = '{p' + ix + '}';
        F.push(cp(2, ['i-p' + ix, q + ' 오늘 몸 가볍다', q + ' 오늘 제일 잘 보인다', '오늘은 ' + q + ' 보는 맛', q + ' 오늘 뭘 해도 된다', q + ' 공 잡으면 기대된다', q + ' 요즘 폼 좋다 진짜', q + ' 오늘 평점 높겠다', q + ' 오늘 경기 지배한다', q + ' 없으면 어쩔 뻔했냐', q + ' 이름 불러 주자'])); });
      if (lg2) { var sg = who(C, lg2); if (sg.who && on.some(function (p) { return last(p.name) === sg.who; })) { V.g = sg.who; F.push(cp(2, ['i-sc', '{g} 하나 더 넣을 기세', '{g} 오늘 멀티골 가자', '{g} 골 넣고 더 살아났다', '{g} 한 골 더 보고 싶다', '{g} 오늘 발끝 뜨겁다'])); } }
      var kg = gk(C); if (kg && M.bigT.length) { V.gk = kg; F.push(cp(2, ['i-gk', '{gk} 오늘 든든하다', '{gk} 있어서 마음 놓인다', '뒤에 {gk} 있으니까 괜찮다', '{gk} 오늘 눈빛이 다르다', '{gk} 믿고 본다'])); }
      var yg = on.filter(function (p) { var a = +(p._sq && p._sq.age) || 0; return a && a <= 19; })[0]; if (yg) { V.py = last(yg.name); V.age = +yg._sq.age; F.push(cp(2, ['i-yg', '{py} {age}살인데 침착하다', '{age}살 {py} 잘 뛴다', '{py} 크는 게 보인다', '{py} 이런 경기 뛰는 게 크다'])); }
      var sb = M.subs.filter(function (u) { return mn - u.t >= 6 && mn - u.t <= 25; })[0]; if (sb) { V.ps = sb.p; F.push(['i-sub' + sb.p, '{ps} 들어온 뒤 어떤지 보자', '{ps} 들어와서 열심히 뛴다', '{ps} 한 건 해 줘라']); }
      // chances and the back line
      if (M.bigU.length >= 2 && dU <= 0) { V.nb = M.bigU.length; F.push(cp(2, ['i-nb', '찬스 {nb}번인데 한 골이 안 난다', '찬스는 오는데 마무리가 아쉽다', '{nb}번 두드렸다 곧 열린다', '{nb}번 문 두드렸다 열려라', '찬스 {nb}번 이제 들어갈 때 됐다'])); }
      if (M.bigT.length >= 2 && !M.conc.length) { V.nt = M.bigT.length; F.push(cp(2, ['i-nt', '위기 {nt}번 다 넘겼다', '{nt}번 넘겼으니 이제 우리 차례', '{nt}번 막았다 수비 박수', '위기 {nt}번 넘기고 웃는다'])); }
      if (!s.ts && mn >= 55) F.push(cp(2, ['i-cs', '{mn}분째 무실점 이대로 가자', '오늘 수비 한 번도 안 뚫렸다', '무실점으로 끝내 보자', '{o} 아직 골이 없다 좋다']));
      if (dU > 0 && mn >= 30) F.push(cp(2, ['i-of', '앞서는데 왜 내가 더 조용해지냐', '{o}전 이대로 갔으면 좋겠다', '이기고 있어도 손에 힘 들어감', '앞서니까 자꾸 시계 보게 돼', '여기서 한 골 더 보고 싶다']));
      if (M.conc.length && dU < 0) { var rc = M.conc[M.conc.length - 1]; if (mn - rc.t >= 6) { V.tc = rc.t; add(F, 'c' + rc.t, ['i-conc', '{tc}분 전까지는 좋았는데', '{tc}분 그 장면만 아니었으면', '{tc}분만 아니었으면 웃고 있다', '{tc}분이 자꾸 걸린다']); } }
      if (s.livePos && lg(C) && mn >= 30) { V.pos = s.livePos; F.push(['i-pos', '이대로 끝나면 {pos}위', '지금 이대로면 {pos}위다', '{pos}위 자리 보인다', '이 골로 {pos}위까지 올라간다']); }
      // the clock
      if (h1left >= 2 && h1left <= 8 && !sn.half) { V.h = h1left; F.push(cp(2, dU > 0 ? ['i-ht', '전반 {h}분 남았다 이대로 들어가자', '전반 끝까지 집중', '전반 남은 {h}분 잘 넘기자', '이대로 하프타임 가면 좋겠다'] : ['i-ht', '전반 끝나기 전에 하나만', '전반 {h}분 남았다 한 번만 더', '하프타임 전에 한 번만 더', '전반 {h}분 남았다 기회 온다', '전반 안에 분위기 바꾸자'])); }
      if (mn >= 46 && mn <= 52 && sn.half2) F.push(dU > 0 ? ['i-2h', '후반 시작 5분 조심하자', '후반 초반만 넘기면 된다', '후반 초반 집중해서 보자', '후반 시작 숨 고르고 간다'] : ['i-2h', '후반 초반에 몰아치자', '후반 시작부터 달려 보자', '후반 시작부터 뜨겁다', '후반 첫 장면 기대된다']);
      if (mn >= 60 && mn <= 68 && V.left) F.push(['i-60', '{left}분 남았다 이제부터가 진짜', '{mn}분 슬슬 교체 나올 시간', '{mn}분 여기서부터 승부다', '남은 {left}분 눈 크게 뜬다']);
      return choose(C, F, V, 99);
    }
    return null;
  }
  // saga-v1: the stories of this match (careerKey 'saga'), read once a match
  function saga(C) { if (M.sg) return M.sg; M.sg = []; try { var m = liveM(C), U = window.YG_COH(), S = U.loadJson(U.careerKey(data(), 'saga'), null); if (m && S && S.g && S.g.slice(0, 10) === String(m.date || '').slice(0, 10) && [m.home, m.away].some(function (t) { return S.g.slice(11) === U.cleanName(t); })) {
      const d = data(), v = U.loadJson(U.careerKey(d,'oneq'), null), q = v && v.q;
      const held = q && (!q.club || q.club === d.club) && q.date + '|' + U.cleanName(q.opp) === S.g;
      M.sg = (S.on || []).filter(x => !x.done && !(held && (x.p && U.cleanName(x.p) === U.cleanName(q.name || '') || x.o && U.cleanName(x.o) === U.cleanName(q.opp))));
    } } catch (e) { } return M.sg; }
  function lg(C) { try { var d = data(), m = liveM(C); return !!(m && Y.mcLeagueMatch && Y.mcLeagueMatch(d, m)); } catch (e) { return false; } }

  // cast-v1b ⑦: the three moments of the first half, oldest first: [[minute, kind, text]…]
  function recap(C) {
    if (!M || !C || M.id !== C.id) return []; var L = [];
    M.goals.forEach(function (g) { var w = who(C, g); L.push([g.t, 'g', (w.who ? w.who + ' ' : w.og ? '상대 자책 ' : '') + (g.kind === 'open' ? '선제골' : g.kind === 'eq' ? '동점골' : g.kind === 'turn' ? '역전골' : '골') + (w.ast && w.ast !== w.who ? ' · 도움 ' + w.ast : ''), 3]); });
    M.conc.forEach(function (c) { L.push([c.t, 'c', '실점 · ' + c.us + '-' + c.ts, 3]); });
    M.bigU.forEach(function (t) { L.push([t, 'b', '큰 찬스 놓침', 1]); }); M.bigT.forEach(function (t) { L.push([t, 'b', '위기 넘김', 1]); });
    if (M.redU) L.push([M.redU.t, 'r', '우리 퇴장', 2]); if (M.redT) L.push([M.redT.t, 'r', '상대 퇴장', 2]);
    L = L.filter(function (e) { return e[0] > 0 && e[0] <= 50; }).sort(function (a, b) { return b[3] - a[3] || a[0] - b[0]; });
    var all = L.filter(function (e) { return e[3] === 3; }).length;   // recap-all-v1: every goal of the half (three of five were shown), other moments only fill up to three
    L = L.slice(0, Math.min(8, Math.max(3, all))).sort(function (a, b) { return a[0] - b[0]; });
    return L;
  }
  Y.fcStory = { note: note, line: line, cancel: cancel, recap: recap, _M: function () { return M; }, _store: function (C) { return store(C); }, _save: save };
})();
