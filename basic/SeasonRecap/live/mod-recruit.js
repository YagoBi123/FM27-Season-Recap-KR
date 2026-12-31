/* Yagobi v5.20 — 🧑‍💼 비서 추천 (AI 영입 추천), the scouting screen's second tab.
   The manager says in words what player he wants; the 비서 turns it into the search engine's chips (mod-search.js,
   the same S.scQ as 🔑 키워드로 찾기, so the AI's 말로 찾기 lands here too), reads FM's own search result deeper on
   request (② · /api/scout/deep · up to 300 rows, read only, its own time limit, never during a match) and recommends
   a TOP 5 with reasons from the visible values only (no CA/PA, no hidden attributes).
   ① (실험 기능 'scf', default off): the same conditions put into FM's search screen. Until the FM events are learned on
   the PC it only answers "notready" and the page keeps the guide of what to type into FM. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc, S = Y.state;

  function M$(n) { n = +n || 0; if (Y.money) return Y.money(n); return n >= 1e6 ? '£' + (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n > 0 ? '£' + Math.round(n / 1e3) + 'K' : '£0'; }
  var VALUES = [0, 1e6, 3e6, 5e6, 10e6, 20e6, 40e6], WAGES = [0, 5e3, 10e3, 20e3, 40e3, 80e3];
  function up(list, v) { v = +v || 0; if (!v) return 0; for (var i = 1; i < list.length; i++) if (list[i] >= v) return list[i]; return list[list.length - 1]; }

  // ── words → conditions (no AI needed; the AI edition's 말로 찾기 box sits above for freer sentences) ──
  var POS_WORDS = [
    ['GK', /골키퍼|키퍼|골리|\bgk\b/i],
    ['FB', /풀백|윙백|측면 ?수비|레프트 ?백|라이트 ?백|\b[lr]b\b|\bwb[lr]?\b/i],
    ['DM', /수비형 ?미드|홀딩|6번|\bdm\b|\bcdm\b/i],
    ['AM', /공격형 ?미드|10번|\bcam\b|\bamc\b/i],
    ['W', /윙어|측면 ?공격|윙(?!백)|\b[lr]w\b|\bam[lr]\b/i],
    ['CM', /중앙 ?미드|미드필더|중미|8번|\bcm\b|\bmc\b/i],
    ['CB', /센터 ?백|중앙 ?수비|수비수|\bcb\b|\bdc\b/i],
    ['ST', /스트라이커|공격수|원톱|9번|골잡이|\bst\b|\bcf\b/i]
  ];
  var STYLE = [
    [/빠른|빠르|스피드|주력|발 ?빠/, { W: 'w_speedstar', ST: 'st_speed', CB: 'cb_fast', FB: 'fb_speed', AM: 'am_presser', CM: 'cm_engine', DM: 'dm_press', GK: 'gk_sweeper' }],
    [/드리블|돌파|개인기/, { W: 'w_dribbler', ST: 'st_dribbler', FB: 'fb_dribbler', CM: 'cm_carrier', AM: 'am_magician', CB: 'cb_carrier', DM: 'dm_pivot' }],
    [/공중볼|헤더|헤딩|제공권/, { ST: 'st_aerial', CB: 'cb_aerial', FB: 'fb_aerial', DM: 'dm_aerial', GK: 'gk_aerial', CM: 'dm_aerial' }],
    [/결정력|마무리|득점|골을? ?잘|골잡이|피니셔|원샷/, { ST: 'st_poacher', W: 'w_inside', AM: 'am_shadow', CM: 'cm_late' }],
    [/패스|플레이메이커|조율|시야|창의/, { CM: 'cm_maestro', DM: 'dm_regista', AM: 'am_creator', W: 'w_creator', FB: 'fb_playmaker', CB: 'cb_builder', ST: 'st_false9', GK: 'gk_distributor' }],
    [/크로스/, { W: 'w_crosser', FB: 'fb_crosser' }],
    [/수비 ?잘|수비력|태클|대인|철벽/, { CB: 'cb_wall', FB: 'fb_defensive', DM: 'dm_anchor', CM: 'cm_ballwinner', W: 'w_tracker' }],
    [/압박|활동량|많이 ?뛰/, { ST: 'st_presser', AM: 'am_presser', CM: 'cm_engine', W: 'w_tracker', DM: 'dm_press', FB: 'fb_engine' }],
    [/중거리/, { ST: 'st_longshot', AM: 'am_shooter', CM: 'cm_shooter', W: 'w_curler' }],
    [/타깃|타겟|포스트 ?플레이|등지/, { ST: 'st_target' }],
    [/연계/, { ST: 'st_linkup', AM: 'am_false10' }],
    [/오버래핑/, { FB: 'fb_overlap' }],
    [/인버티드/, { FB: 'fb_inverted', W: 'w_inside' }],
    [/선방|반사 ?신경/, { GK: 'gk_shot' }],
    [/스위퍼/, { GK: 'gk_sweeper', CB: 'cb_sweeper' }],
    [/빌드업/, { GK: 'gk_distributor', CB: 'cb_builder', DM: 'dm_pivot' }],
    [/탈압박/, { CM: 'cm_press_resist', DM: 'dm_pivot', AM: 'am_false10' }],
    [/체력|지치지/, 'any_engine'], [/피지컬|몸싸움|힘 ?좋|힘이 ?센/, 'any_beast'], [/멘탈|강심장|침착/, 'any_ice'],
    [/리더|주장|캡틴/, 'any_captain'], [/투지|근성/, 'any_fighter'], [/축구 ?지능|영리|똑똑/, 'any_smart'],
    [/세트 ?피스|프리킥/, 'any_setpiece'], [/민첩/, 'any_agile'], [/팀 ?플레이/, 'any_team']
  ];
  var CONDW = [
    [/원석|10대|1[0-9] ?(세|살)/, 'u19', 'm'], [/유망주/, 'u21', 'm'], [/젊은|어린/, 'u23', 'm'],
    [/전성기|한창/, 'prime', 'm'], [/베테랑|노장|경험 ?많/, 'veteran', 'm'],
    [/성장|포텐|잠재/, 'grow', 'p'], [/가성비|싼|저렴|헐값/, 'bargain', 'p'],
    [/예산 ?(안|내|에 ?맞)|돈 ?없/, 'budget', 'm'], [/주급 ?(여유|안|부담)/, 'wageok', 'm'],
    [/계약 ?(만료|끝나|얼마 ?안|임박)/, 'expiring', 'm'], [/자유 ?계약|사전 ?계약|공짜|이적료 ?없/, 'free', 'm'],
    [/검증|실전/, 'proven', 'p'], [/평점 ?(좋|높)/, 'rated', 'p'], [/주전급/, 'regular', 'p'], [/출전 ?(못|적)|벤치|기회 ?못/, 'lowmin', 'p'],
    [/키 ?(큰|크)|장신/, 'tall', 'p'], [/작은|단신/, 'short', 'p'], [/같은 ?리그|우리 ?리그/, 'samelg', 'p'],
    [/자국|우리 ?나라|국내 ?선수/, 'local', 'p'], [/홈그로운/, 'hg', 'm']
  ];
  function Q() {
    var q = S.scQ;
    if (!q) q = S.scQ = { pos: 'ST', t: {}, c: {}, vmax: 0, wmax: 0, nat: '', scope: 'list', rank: false };
    return q;
  }
  function weakest(d) {
    try { var sl = (Y.scSlots(d) || []).slice().sort(function (a, b) { return a.score - b.score; }); return sl[0] ? sl[0].group || null : null; } catch (e) { return null; }
  }
  function parse(d, text) {
    var t = String(text || '').trim(), q = Q(), notes = [], must = /꼭|반드시|무조건|필수/.test(t), pos = null;
    if (!t) return null;
    for (var i = 0; i < POS_WORDS.length && !pos; i++) if (POS_WORDS[i][1].test(t)) pos = POS_WORDS[i][0];
    if (!pos) { pos = weakest(d) || q.pos || 'ST'; notes.push('포지션을 말하지 않아서 보강 1순위 자리 ' + (Y.SC_GKO[pos] || pos) + '로 찾았어요'); }
    var tr = {}, c = {}, ok = {}; (Y.SC_TRAITS || []).forEach(function (x) { if (x[2] === pos || x[2] === 'ALL') ok[x[0]] = x; });
    STYLE.forEach(function (s) { if (!s[0].test(t)) return; var id = typeof s[1] === 'string' ? s[1] : s[1][pos]; if (id && ok[id]) tr[id] = must ? 'm' : 'p'; });
    (Y.SC_TRAITS || []).forEach(function (x) { if (ok[x[0]] && t.indexOf(x[1]) >= 0) tr[x[0]] = must ? 'm' : 'p'; });
    CONDW.forEach(function (w) { if (w[0].test(t)) c[w[1]] = w[2]; });
    var age = t.match(/(\d{2})\s*(세|살)\s*(이하|미만|아래|까지)/);
    if (age) { var a = +age[1]; delete c.u19; delete c.u21; delete c.u23; if (a <= 19) c.u19 = 'm'; else if (a <= 21) c.u21 = 'm'; else if (a <= 23) c.u23 = 'm'; else notes.push('나이 조건은 19·21·23세 이하만 걸러요'); }
    if (c.u19) { delete c.u21; delete c.u23; } else if (c.u21) delete c.u23;
    var vmax = 0, wmax = 0, re = /(£|￡)?\s*(\d+(?:\.\d+)?)\s*(m|백만|k|천|만)\s*(파운드)?/ig, m;
    while ((m = re.exec(t))) {
      var n = +m[2] * ({ m: 1e6, '백만': 1e6, k: 1e3, '천': 1e3, '만': 1e4 }[m[3].toLowerCase()] || 1), before = t.slice(Math.max(0, m.index - 6), m.index);
      if (/주급/.test(before) || /^\s*\/\s*주|주급/.test(t.slice(re.lastIndex, re.lastIndex + 4))) wmax = n; else vmax = n;
    }
    q.pos = pos; q.t = tr; q.c = c; q.vmax = up(VALUES, vmax); q.wmax = up(WAGES, wmax); q.nat = '';
    S.rcText = t; S.rcNotes = notes; S.scMore = false;
    return q;
  }

  // ── ② the deep read of FM's search ──
  // rc-poll-v1 (GPT 개선안 batch 1, 12-09): one status request at a time, the next one only after the answer is handled.
  // Every request carries the job number it was made for (gen); an answer for an older job, another save or after a newer
  // press is dropped, so a slow '읽는 중' never lands on top of '완료' and the 완료 toast comes once. Away from the tab the
  // polls slow down (5 s) and still end with the job; coming back asks for the latest state at once. While waiting, the
  // status comes without the player list (?lite=1; an older core just sends it anyway) and the list is fetched once per result.
  var poll = null, gen = 0, inflight = 0, flying = false, askedAt = 0;
  // flying: any status GET still out (also one made for an older job): the next poll waits for it, so FM's web server never
  // has more than one of ours queued, whatever was pressed
  function api(method, lite) {
    var st = method !== 'POST'; if (st) flying = true;
    return fetch('/api/scout/deep' + (method === 'POST' ? '?n=250' : lite ? '?lite=1' : ''), method === 'POST' ? { method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json' } } : { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
      .then(function (j) { if (st) flying = false; return j; });
  }
  function saveId() { var d = S.data; return d && Y.careerKey ? Y.careerKey(d, 'rc') : ''; }
  // the last press, per save, so a finished list that was asked for in another save (the core keeps one list) is not taken
  function lastAsk() { try { var o = JSON.parse(localStorage.getItem('yagobi.rc.ask') || 'null'); return o && o.k ? o : null; } catch (e) { return null; } }
  function foreign(j) { var o = lastAsk(), me = saveId(); return !!(o && me && o.k !== me && j.at >= o.t - 2000); }
  function take(j) {
    if (!j) return '';
    var keep = S.rcDeep || {}, fresh = j.state === 'done' && j.at && (!S.scDeep || S.scDeep.at !== j.at);
    if (fresh && foreign(j)) { S.rcDeep = { state: 'idle' }; return ''; }
    if (fresh && !j.players) { S.rcDeep = { auto: keep.auto, state: 'reading', read: j.read, total: j.total, limit: j.limit }; return 'list'; }
    S.rcDeep = { auto: keep.auto, state: j.state, why: j.why, at: j.at, size: j.size, read: j.read, total: j.total, secs: j.secs, limit: j.limit, date: j.date };
    if (fresh) {
      S.scDeep = { at: j.at, date: j.date, owner: saveId(), players: j.players || [], total: j.total, read: j.read, took: askedAt ? Math.max(0, (Date.now() - askedAt) / 1000) : null };
      S.scM = null;
      if (askedAt) Y.toast('📥', 'FM 검색 결과를 읽었어요', (j.read || 0) + '명' + (j.total ? ' / FM 검색 ' + j.total + '명' : '') + ' · 비서가 다시 골랐어요', 'info');
      askedAt = 0;
    } else if (j.state === 'fail' && askedAt && keep.state !== 'fail') { askedAt = 0; Y.toast('⏱', '이번에는 못 읽었어요', why(j.why), 'warn'); }
    return '';
  }
  function onTab() { return S.view === 'scout' && S.scTab === 'rec'; }
  function redraw() { try { if (onTab() && S.data) Y.renderScout(S.data); } catch (e) { } }
  function stop() { if (poll) { clearTimeout(poll); poll = null; } }
  function busy() { var st = (S.rcDeep || {}).state; return st === 'wait' || st === 'reading'; }
  function watch(now) {
    if (poll || inflight === gen) return; var my = gen, n = 0;
    (function next(ms) {
      poll = setTimeout(function () {
        poll = null; if (my !== gen) return;
        if (flying) { next(300); return; }
        inflight = my;
        api('GET', true).then(function (j) {
          if (inflight === my) inflight = 0; if (my !== gen) return;
          if (take(j) === 'list') { inflight = my; return api('GET').then(function (j2) { if (inflight === my) inflight = 0; if (my !== gen) return; take(j2); if (busy() && ++n <= 160) next(1500); redraw(); }); }
          if (!onTab()) S.rcIn = 0;
          if (j && busy() && ++n <= 160) next(onTab() ? 1500 : 5000);
          redraw();
        });
      }, ms);
    })(now ? 0 : 1500);
  }
  function ask(auto) {
    var my = ++gen; stop(); askedAt = Date.now(); S.rcAutoAt = Date.now(); S.rcDeepFp = S.rcFpNow || S.rcDeepFp; S.rcDeep = { state: 'wait', auto: !!auto };
    try { localStorage.setItem('yagobi.rc.ask', JSON.stringify({ k: saveId(), t: Date.now() })); } catch (e) { }
    redraw();
    api('POST').then(function (j) { if (my !== gen) return; take(j); if (S.rcDeep) S.rcDeep.auto = !!auto; watch(); redraw(); });
  }
  // every draw of the tab: a save switch drops the old save's job; coming back to the tab while a job runs asks for the
  // latest state at once (S.rcIn is cleared by a poll that finds the tab closed); a job whose polls ran out starts them again
  function resetSearch() {
    gen++; stop(); askedAt = 0; S.rcDeep = null; S.rcDeepFp = ''; S.rcFpNow = ''; S.rcAutoAt = 0; S.rcSeen = 0;
    fpC={L:null,v:''};
  }
  function leaveScout() {
    resetSearch();
    S.rcOwner=''; S.rcIn=0;
  }
  function tab0(d) {
    var me = saveId(), enter = !S.rcIn; S.rcIn = 1;
    if (S.rcOwner !== me) {
      if (S.rcOwner) resetSearch();
      S.rcOwner = me;
    }
    if (!S.rcSeen) { S.rcSeen = 1; var my = gen; inflight = my; api('GET', true).then(function (j) { if (inflight === my) inflight = 0; if (my !== gen || !j || !j.state || j.state === 'idle') return; if (take(j) === 'list' || busy()) watch(true); redraw(); }); }
    else if (busy() && !poll && inflight !== gen) watch(true);
    else if (enter && busy() && poll) { stop(); watch(true); }
  }
  // v5.20: what FM's search shows now (the light read, up to 60 rows). When it changed since the last deep read and the
  // 비서 추천 tab is open, the deep read starts by itself: search in FM, come back, the TOP 5 is already there.
  // rc-fp-v1: every row in FM's order with its score inputs (id, value range, scout grade, visible attributes) — not only
  // the first 6 ids. Match stats are left out so a new match day alone does not start a read. Kept per list object.
  var fpC = { L: null, v: '' };
  function fpOf(d) {
    var L = d.scoutSearch || []; if (!L.length) return ''; if (fpC.L === L) return fpC.v;
    var h = 2166136261;
    function add(s) { s = String(s); for (var k = 0; k < s.length; k++) { h ^= s.charCodeAt(k); h = Math.imul(h, 16777619); } }
    for (var i = 0; i < L.length; i++) {
      var p = L[i] || {}, a = p.attrs || {}, ks = Object.keys(a).sort();
      add((p.id || p.name || '') + '|' + (p.valueMin || '') + '~' + (p.valueMax || '') + '|' + (p.ovr == null ? '' : p.ovr) + '|' + (p.rec || '') + '|');
      for (var k = 0; k < ks.length; k++) add(ks[k] + a[ks[k]] + ',');
      add(';');
    }
    fpC = { L: L, v: L.length + ':' + (h >>> 0).toString(36) };
    return fpC.v;
  }
  function autoRead(d) {
    var fp = fpOf(d), R = S.rcDeep || {}, live = d.liveMatch && d.liveMatch.match && d.liveMatch.match.live && !d.liveMatch.match.done;
    S.rcFpNow = fp;
    if (!fp || fp === S.rcDeepFp || live || R.state === 'wait' || R.state === 'reading' || Date.now() - (S.rcAutoAt || 0) < 30000) return;
    try { if (localStorage.getItem('yagobi.rc.auto') === '0') return; } catch (e) { }
    const request=gen;
    setTimeout(function () { if (request===gen) ask(true); }, 0);
  }
  function copyGuide(d) {
    var t = fmGuide(d, Q()).map(function (g) { return g[0] + ': ' + g[1]; }).join('\n');
    try { navigator.clipboard.writeText(t).then(function () { Y.toast('📋', 'FM 검색 조건을 복사했어요', 'FM 선수 검색 화면에서 보면서 넣으세요', 'info'); }, function () { }); } catch (e) { }
  }
  function why(w) { return w === 'timeout' ? 'FM이 시간 안에 답하지 않아 멈췄어요 · FM 검색 조건을 좁혀 다시 해 보세요' : w === 'busy' ? 'FM이 바빠서(경기·진행 중) 멈췄어요 · 잠시 뒤 다시 눌러 주세요' : w === 'empty' ? 'FM 선수 검색 화면이 비어 있어요 · FM에서 선수 검색을 한 번 열어 주세요' : w === 'stale' ? '10분 동안 FM이 한가해지지 않아 요청을 접었어요' : '읽는 중 문제가 생겼어요 · 다시 눌러 주세요'; }

  // ── ① 실험: put the conditions into FM's search (status only until the FM events are learned) ──
  function filterSend(d) {
    var q = Q(), done = false; S.rcFilter = { state: 'sending' }; redraw();
    var t = setTimeout(function () { if (done) return; done = true; S.rcFilter = { state: 'timeout' }; redraw(); }, 8000);
    fetch('/api/scout/filter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ experimental: true, pos: q.pos, conds: q.c, vmax: q.vmax, wmax: q.wmax }) })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
      .then(function (j) { if (done) return; done = true; clearTimeout(t); S.rcFilter = j || { state: 'fail' }; redraw(); });
  }

  // ── the tab ──
  var FM_POS = { GK: '골키퍼 (GK)', CB: '수비수 중앙 (DC)', FB: '수비수·윙백 측면 (DL/DR · WBL/WBR)', DM: '수비형 미드필더 (DM)', CM: '미드필더 중앙 (MC)', AM: '공격형 미드필더 중앙 (AMC)', W: '공격형 미드필더 측면 (AML/AMR)', ST: '공격수 (ST)' };
  function fmGuide(d, q) {
    var mk = d.market || {}, c = q.c || {}, L = [['포지션', FM_POS[q.pos] || q.pos]];
    if (c.u19) L.push(['나이', '19세 이하']); else if (c.u21) L.push(['나이', '21세 이하']); else if (c.u23) L.push(['나이', '23세 이하']); else if (c.prime) L.push(['나이', '24~29세']); else if (c.veteran) L.push(['나이', '30세 이상']);
    if (q.vmax) L.push(['이적 가치', M$(q.vmax) + ' 이하']); else if (c.budget && +mk.transferBudgetRaw) L.push(['이적 가치', M$(+mk.transferBudgetRaw) + ' 이하 (남은 예산)']);
    if (q.wmax) L.push(['주급', M$(q.wmax) + ' 이하']); else if (c.wageok && +mk.wageLeftRaw) L.push(['주급', M$(+mk.wageLeftRaw) + ' 이하 (주급 여유)']);
    if (c.free) L.push(['계약 만료', '6개월 이내']); else if (c.expiring) L.push(['계약 만료', '12개월 이내']);
    if (c.samelg && d.division) L.push(['리그', d.division]);
    if (c.tall) L.push(['키', '185cm 이상']); else if (c.short) L.push(['키', '175cm 이하']);
    return L;
  }
  function chipsOf(q) {
    var out = [['pos', '📍 ' + (Y.SC_GKO[q.pos] || q.pos), 'm']], T = {}, C = {};
    (Y.SC_TRAITS || []).forEach(function (x) { T[x[0]] = x[1]; }); ((Y.mods.search && Y.mods.search.CONDS) || []).forEach(function (x) { C[x[0]] = x[1]; });
    Object.keys(q.t || {}).forEach(function (k) { if (T[k]) out.push(['t:' + k, '⚡ ' + T[k], q.t[k]]); });
    Object.keys(q.c || {}).forEach(function (k) { if (C[k]) out.push(['c:' + k, C[k].replace(/ \(.*\)/, ''), q.c[k]]); });
    if (q.vmax) out.push(['v', '💰 몸값 ' + M$(q.vmax) + ' 이하', 'm']);
    if (q.wmax) out.push(['w', '💵 주급 ' + M$(q.wmax) + ' 이하', 'm']);
    if (q.nat) out.push(['n', '🏳 ' + q.nat, 'm']);
    return out;
  }
  var EX = ['빠른 윙어, 23세 이하, 예산 안에서', '공중볼 강한 센터백, 베테랑도 괜찮아', '계약 끝나가는 골잡이', '패스 좋은 수비형 미드, 몸값 5M 이하'];
  function askCard(d, q) {
    var ch = chipsOf(q), coach = (function () { try { return Y.coachName(); } catch (e) { return '비서'; } })();
    return '<div class="card ra-ask"><h3>🧑‍💼 ' + esc(coach) + '에게 물어보기<small>말로 적으면 조건 칩으로 바꿔서 골라 드려요</small></h3>'
      + '<div class="ra-in"><input type="text" maxlength="120" data-rcq placeholder="예) 빠르고 젊은 윙어, 예산 안에서" value="' + esc(S.rcText || '') + '"><button type="button" class="aip-go" data-rcgo>🔎 추천받기</button></div>'
      + '<div class="ra-ex">' + EX.map(function (e) { return '<button type="button" class="ghost" data-rcex="' + esc(e) + '">' + esc(e) + '</button>'; }).join('') + '</div>'
      + (function () { try { return Y.mods.ai && Y.mods.ai.searchBox ? '<div class="ra-ai">' + Y.mods.ai.searchBox(d) + '</div>' : ''; } catch (e) { return ''; } })()
      + '<h4 class="sc-h4">이해한 조건<small>× 로 빼고, 🔑 조건으로 찾기에서 더 고칠 수 있어요</small></h4><div class="ra-chips">' + ch.map(function (c) { return '<span class="ra-chip ' + (c[2] === 'm' ? 'm' : 'p') + '"><i>' + (c[2] === 'm' ? '필수' : '선호') + '</i>' + esc(c[1]) + (c[0] === 'pos' ? '' : '<button type="button" data-rcx="' + esc(c[0]) + '" aria-label="빼기">×</button>') + '</span>'; }).join('')
      + '<button type="button" class="ghost ra-edit" data-sctab="kw">🔑 자세히 고치기</button></div>'
      + ((S.rcNotes || []).length ? '<p class="ra-note">' + S.rcNotes.map(esc).join(' · ') + '</p>' : '') + '</div>';
  }
  function readCard(d, M, q) {
    var R = S.rcDeep || {}, D = S.scDeep, st = R.state || 'idle', live = d.liveMatch && d.liveMatch.match && d.liveMatch.match.live && !d.liveMatch.match.done;
    var nSearch = (d.scoutSearch || []).length, busy = st === 'wait' || st === 'reading';
    var line = busy ? (st === 'wait' ? (R.auto ? '🔄 FM 검색이 바뀌어서 자동으로 읽어요 · ' : '⏳ ') + 'FM이 한가해지면 바로 읽어요' + (live ? ' · 경기가 끝난 뒤에' : '') : (R.auto ? '🔄 FM 검색이 바뀌어서 자동으로 ' : '📥 ') + '읽는 중… ' + Math.round(R.secs || 0) + '초 / 최대 ' + (R.limit || 45) + '초')
      : st === 'fail' ? '⚠ ' + why(R.why) : D ? '✅ ' + Y.ymd(D.date) + ' 기준 · ' + D.read + '명 읽음' + (D.took ? ' · ' + Math.max(1, Math.round(D.took)) + '초 걸림' : '') : '아직 깊게 읽지 않았어요 · 지금은 FM 검색 앞 ' + nSearch + '명만 봐요';
    var guide = fmGuide(d, q), lab = Y.labOn && Y.labOn('scf'), F = S.rcFilter;
    var kp = function (v, l) { return '<div><b>' + v + '</b><small>' + l + '</small></div>'; };
    return '<div class="card ra-read"><h3>🧭 찾는 범위 넓히기<small>FM이 전체 선수 중에서 찾고, 야고비는 그 결과를 읽어요</small></h3>'
      + '<div class="ra-kp">' + kp(M.list.length, '후보 풀') + kp(nSearch, '🔍 평소 읽기') + kp(D ? D.read : '–', '깊게 읽음') + kp(D && D.total ? D.total : '–', 'FM 검색 결과') + '</div>'
      + '<p class="ra-st ' + (st === 'fail' ? 'bad' : busy ? 'busy' : D ? 'ok' : '') + '">' + line + (busy && st === 'reading' ? '<u class="ra-bar"><u style="width:' + Math.min(100, Math.round((R.secs || 0) / (R.limit || 45) * 100)) + '%"></u></u>' : '') + '</p>'
      + '<ol class="ra-steps"><li><b>FM에서 선수 검색 화면 열기</b><small>FM 메뉴 › 영입 › 선수 검색 (선수 데이터베이스)</small></li>'
      + '<li><b>아래 조건을 넣고 검색</b><small>FM이 전체 선수 중에서 걸러 줘요 · 정렬은 이적 가치나 평점 순 추천</small><button type="button" class="ghost ra-copy" data-rccopy>📋 조건 복사</button><ol class="ra-guide">' + guide.map(function (g) { return '<li><span>' + esc(g[0]) + '</span><b>' + esc(g[1]) + '</b></li>'; }).join('') + '</ol></li>'
      + '<li><b>야고비로 돌아오면 끝</b><small>FM 검색이 바뀐 걸 알아채고 앞에서부터 250명을 자동으로 읽어 다시 골라요 · 아래 버튼은 다시 읽을 때만</small></li></ol>'
      + '<button type="button" class="ra-pull" data-rcpull' + (busy ? ' disabled' : '') + '>' + (busy ? '읽는 중…' : D ? '🔄 다시 읽기 (최대 250명)' : '📥 FM 검색 결과 깊게 읽기 (최대 250명)') + '</button>'

      + (lab ? '<div class="ra-lab"><button type="button" class="ghost" data-rcfill' + (F && F.state === 'sending' ? ' disabled' : '') + '>🧪 이 조건을 FM 검색에 넣기</button><small>' + (!F ? '실험 기능 · 응답이 없으면 8초 뒤 멈춰요' : F.state === 'sending' ? 'FM에 보내는 중…' : F.state === 'notready' ? '아직 이 FM 버전의 검색 화면 조작을 배우는 중이에요 · 위 조건을 FM에 직접 넣어 주세요' : F.state === 'timeout' ? 'FM이 8초 안에 답하지 않아 멈췄어요 · 직접 넣어 주세요' : F.state === 'queued' ? 'FM에 넣었어요 · 결과를 읽으려면 위 버튼' : '보내지 못했어요 · 직접 넣어 주세요') + '</small></div>'
        : '<p class="ra-labn">⚙ 설정 › 🧪 실험 기능에서 <b>조건을 FM 검색에 자동으로 넣기</b>를 켤 수 있어요 (기본 꺼짐)</p>')
      + '<p class="ra-safe">읽기만 해요 · FM의 검색·명단은 바꾸지 않아요 · 숨은 능력치는 읽지 않아요 · 경기 중에는 기다렸다 읽어요</p></div>';
  }
  function say(d, q, rows, n) {
    var p = Y.SC_GKO[q.pos] || q.pos, top = rows[0];
    if (!n) return p + ' 후보가 아직 없어요. FM에서 ' + p + ' 포지션으로 선수 검색을 한 뒤 <b>FM 검색 결과 깊게 읽기</b>를 눌러 주세요.';
    if (!top) return p + ' 후보 ' + n + '명을 다 봤는데 조건에 딱 맞는 선수가 없어요. <b>필수</b> 조건을 하나 빼 볼까요?';
    var w = top.why.filter(function (x) { return x[0] === 't'; }).slice(0, 2).map(function (x) { return x[1].replace(/ \d+$/, ''); });
    return 'FM 화면에 나온 ' + p + ' 후보 <b>' + n + '명</b>을 살펴봤고 조건에 맞는 선수는 <b>' + rows.length + '명</b>이에요. 1순위는 <b>' + esc(top.pl.name) + '</b>' + (top.pl.age ? ' (' + top.pl.age + '세' + (top.pl.club ? ', ' + esc(top.pl.club) : '') + ')' : '') + (w.length ? ' · 돋보이는 점: ' + esc(w.join(', ')) : '') + '.'
      + '';
  }
  function stats(pl) {
    var r = pl.raw, m = pl.months;
    return [['몸값', Y.scMoneyText(pl)], ['주급', r.wageText || (pl.wage ? M$(pl.wage) + '/주' : '–')], ['계약', m == null ? '–' : m <= 0 ? '만료' : m + '개월'], ['평점', pl.rating ? Y.num(pl.rating, 2) + (pl.minutes ? ' · ' + pl.minutes + '분' : '') : '기록 없음']].filter(function (x) { return x[1] && x[1] !== '–'; }); // v5.20: FM does not show every value for every player: no dashes, the box goes
  }
  // rc-blk-v1 (PC 베네치아 12-09: 비서 추천 1순위 = '매각 불가' Simeone): men we cannot buy or use soon go after the rest, like the scouting tab
  function blk(pl) { return !!(Y.scBlocked && Y.scBlocked(pl)); }
  function blkLast(rows) { var a = [], z = []; rows.forEach(function (r) { (blk(r.pl) ? z : a).push(r); }); return a.concat(z); }
  function topCard(d, r, i, board, cmp) {
    var pl = r.pl, b = board[pl.key], inCmp = cmp.indexOf(pl.key) >= 0, rec = pl.raw.rec || pl.raw.scoutBest;
    return '<div class="ra-top sq-row" data-scp="' + esc(pl.key) + '"><div class="ra-hd"><b class="ra-no">' + (i + 1) + '</b>' + Y.scFace(pl, 'face big') + '<div class="sc-who"><b>' + esc(pl.name) + (pl.clubId != null ? Y.clubLogo(pl.clubId) : '') + (Y.scSrcBadges && pl.src ? Y.scSrcBadges(pl) : '') + '</b><small>' + Y.scSub(pl) + '</small></div>'
      + '<div class="sc-tot">' + (Y.scGradeHtml ? Y.scGradeHtml(r.score, null, null, pl) : '<b>' + Math.round(r.score) + '</b>') + '<small>' + esc(Y.scVerdict(r.score)[0]) + '</small></div></div>'
      + (blk(pl) ? '<p class="ra-blk">🚫 지금은 데려오기 어려워요 · ' + (Y.scNoSale && Y.scNoSale(pl) ? '매각 불가' : '한 달 넘는 부상') + '</p>' : '')
      + '<span class="sq-why">' + r.why.slice(0, 5).map(function (w) { return '<em class="' + w[0] + '">' + (w[0] === 'c' ? '✓ ' : '') + esc(w[1]) + '</em>'; }).join('') + r.miss.slice(0, 1).map(function (m) { return '<em class="x">✗ ' + esc(m) + '</em>'; }).join('') + '</span>'
      + '<div class="ra-sts">' + stats(pl).map(function (s) { return '<div><small>' + s[0] + '</small><b>' + esc(s[1]) + '</b></div>'; }).join('') + '</div>'
      + (rec ? '<p class="ra-scout">🔭 FM 스카우트: ' + esc(rec) + '</p>' : '')
      + '<div class="sq-act"><button type="button" class="' + (inCmp ? 'on' : '') + '" data-sqcmp="' + esc(pl.key) + '" title="비교">⚖️</button><button type="button" class="' + (b && b.st !== 'watch' ? 'on' : '') + '" data-sqboard="' + esc(pl.key) + '" title="영입 보드">📋</button></div></div>';
  }
  var SRCN = [['list', '📋', '영입 명단', '#f59e0b'], ['scouted', '🔭', '스카우트 보고', '#22c55e'], ['focus', '🎯', '스카우트 집중', '#e879f9'], ['search', '🔍', 'FM 검색 결과', '#38bdf8']];
  function scope(d, M2, q, n) {
    var c = {}, pos = Y.SC_GKO[q.pos] || q.pos, D = S.scDeep;
    M2.list.forEach(function (x) { if (x.groups.indexOf(q.pos) < 0) return; Object.keys(x.src || {}).forEach(function (k) { c[k] = (c[k] || 0) + 1; }); });
    var sum = SRCN.reduce(function (t, s) { return t + (c[s[0]] || 0); }, 0) || 1;
    return '<div class="ra-scope"><div class="ra-sc-h"><b>🔎 지금 찾은 범위</b><span>' + esc(pos) + ' <strong>' + n + '</strong>명</span><em>FM의 모든 선수가 아니라, FM 화면에 나온 선수 중에서 골라요</em><button type="button" class="ghost" data-rchelp>ⓘ 어디서 찾나요?</button></div>'
      + '<div class="ra-sc-bar">' + SRCN.map(function (s) { var v = c[s[0]] || 0; return v ? '<i style="flex:' + v + ';background:' + s[3] + '" title="' + esc(s[2] + ' ' + v + '명') + '"></i>' : ''; }).join('') + (n ? '' : '<i class="none"></i>') + '</div>'
      + '<div class="ra-sc-leg">' + SRCN.map(function (s) { var v = c[s[0]] || 0; return '<span class="' + (v ? '' : 'z') + '"><i style="background:' + s[3] + '"></i>' + s[1] + ' ' + s[2] + ' <b>' + v + '</b>' + (s[0] === 'search' && D ? ' <small>(FM 검색 ' + (D.total || '?') + '명 중 ' + D.read + '명 읽음)</small>' : '') + '</span>'; }).join('') + '</div></div>';
  }
  function narrow(d, q, rows, n) {
    if (n >= 25 && rows.length >= 5) return '';
    var pos = Y.SC_GKO[q.pos] || q.pos, D = S.scDeep;
    return '<div class="ra-narrow"><b>⚠ 범위가 좁아요</b><p>' + esc(pos) + ' 후보를 <b>' + n + '명</b>만 보고 있어서 좋은 선수를 놓칠 수 있어요. ' + (D ? 'FM 검색 조건을 ' + esc(pos) + '에 맞게 바꾸고 다시 읽어 보세요.' : 'FM에서 ' + esc(pos) + ' 포지션으로 선수 검색을 하고 결과를 읽으면 수백 명 중에서 골라요.') + '</p>'
      + '<div><button type="button" class="ra-pull sm" data-rcpull>📥 FM 검색 결과 읽기</button><button type="button" class="ghost" data-rcsteps>🧭 방법 보기</button></div></div>';
  }
  function help() {
    return '<div class="ra-help"><button type="button" class="ra-hx" data-rchelp aria-label="닫기">✕</button><h4>ⓘ 비서는 어디서 선수를 찾나요?</h4>'
      + '<ul><li><b>FM 화면에 이미 나온 선수만 봐요.</b> 📋 영입 명단 (최대 200명) · 🔭 스카우트 보고 (40명) · 🎯 스카우트 집중 추천 (60명) · 🔍 FM 선수 검색 결과 (평소 앞 60명, <em>깊게 읽기</em>로 250명)</li>'
      + '<li><b>왜 FM 전체를 다 보지 않나요?</b> FM 선수는 수만 명이라 한꺼번에 읽으면 게임이 멈출 수 있어요. 그래서 넓게 찾는 건 FM 선수 검색에 맡기고, 야고비는 그 결과를 읽어서 골라요.</li>'
      + '<li><b>잘 쓰는 법:</b> FM 선수 검색에 포지션·나이·이적 가치를 먼저 걸고, 정렬을 이적 가치나 평점 순으로 두면 앞쪽 250명 안에 좋은 후보가 거의 다 들어와요. 조건을 바꿨으면 <em>다시 읽기</em>를 눌러 주세요.</li>'
      + '<li><b>점수는 보이는 정보로만:</b> FM에 보이는 능력치·기록·몸값만 써요. 스카우트가 아직 모르는 선수는 정보가 적어 점수가 낮게 나올 수 있어요. 숨은 능력치는 쓰지 않아요.</li></ul></div>';
  }
  function tutOn() { try { return localStorage.getItem('yagobi.rc.tut') !== '1'; } catch (e) { return false; } }
  function tut() {
    return '<div class="ra-tut"><div class="ra-tut-h"><b>👋 비서 추천은 이렇게 써요</b><small>FM 전체가 아니라 FM이 찾아 준 선수 중에서 골라요</small></div><div class="ra-tut-s">'
      + [['1', '💬 말로 물어보기', '"빠른 윙어, 23세 이하, 예산 안" 처럼 적으면 조건 칩이 돼요'], ['2', '🔍 FM에서 검색', '비서가 알려 준 조건을 FM 선수 검색에 넣고 검색해요 · 그래야 수백 명 중에서 골라요'], ['3', '↩ 야고비로 돌아오기', 'FM 검색이 바뀐 걸 알아채고 <b>자동으로 읽어서</b> TOP 5를 다시 골라요 · 누를 버튼 없어요'], ['4', '🏅 TOP 5 확인', '이유와 몸값·계약을 보고 ⚖️ 비교나 📋 영입 보드로 보내요']].map(function (x) { return '<div><i>' + x[0] + '</i><b>' + x[1] + '</b><small>' + x[2] + '</small></div>'; }).join('')
      + '</div><div class="ra-tut-f"><button type="button" class="ghost" data-rchelp>ⓘ 자세히</button><button type="button" class="aip-go" data-rctut>알겠어요</button></div></div>';
  }
  function tab(d, M) {
    var SQ = Y.mods.search;
    if (!SQ) { Y.loadMod('search', function () { redraw(); }); return '<div class="card"><p class="empty">비서가 검색 엔진을 준비하는 중이에요…</p></div>'; }
    tab0(d);
    var q = Q();
    autoRead(d);
    // every source except the 📼 old records (their values can be weeks old), whatever the 출처 bar says
    var M2 = {}; for (var k in M) M2[k] = M[k];
    M2.list = (M.pool || []).filter(function (x) { return !(x.src && x.src.mem && Object.keys(x.src).length === 1); });
    var rows = blkLast(SQ.run(d, M2, q)), n = M2.list.filter(function (x) { return x.groups.indexOf(q.pos) >= 0; }).length;
    var st = S.scS || Y.scStore(d), board = st.board || {}, cmp = S.scCmp || [], more = S.scMore, rest = rows.slice(5, more ? 40 : 15);
    var right = '<div class="card ra-res"><h3>🏅 비서 추천 TOP 5<small>' + rows.length + ' / ' + n + '명 · 보이는 능력치와 기록으로만</small></h3>'
      + scope(d, M2, q, n) + (S.rcHelp ? help() : '') + narrow(d, q, rows, n)
      + '<p class="ra-say">' + say(d, q, rows, n) + '</p>'
      + (rows.length ? '<div class="ra-tops">' + rows.slice(0, 5).map(function (r, i) { return topCard(d, r, i, board, cmp); }).join('') + '</div>' : '')
      + (rest.length ? '<h4 class="sc-h4">그다음 후보<small>' + (rows.length - 5) + '명</small></h4><div class="ra-rest">' + rest.map(function (r, i) { var pl = r.pl; return '<div class="sc-row kw sq-row" data-scp="' + esc(pl.key) + '"><b class="sc-no">' + (i + 6) + '</b>' + Y.scFace(pl, 'face') + '<div class="sc-who"><b>' + esc(pl.name) + '</b><small>' + Y.scSub(pl) + '</small></div><span class="sq-why">' + r.why.slice(0, 2).map(function (w) { return '<em class="' + w[0] + '">' + esc(w[1]) + '</em>'; }).join('') + '</span><div class="sc-num"><small>' + (Y.scMoneyText(pl) === '–' ? '' : esc(Y.scMoneyText(pl))) + '</small></div><div class="sc-tot">' + (Y.scGradeHtml ? Y.scGradeHtml(r.score, null, null, pl) : '<b>' + Math.round(r.score) + '</b>') + '</div></div>'; }).join('')
        + (rows.length > 15 ? '<button type="button" class="ghost sc-moreb" data-scmore>' + (more ? '접기 ▴' : '더보기 ▾ (' + Math.min(25, rows.length - 15) + '명)') + '</button>' : '') + '</div>' : '')
      + '</div>';
    return '<div class="ra-wrap">' + (tutOn() ? tut() : '') + '<div class="cols sc-cols ra-cols"><div class="stack">' + askCard(d, q) + readCard(d, M2, q) + '</div><div class="stack">' + right + '</div></div></div>';
  }

  function inRec(e) { var v = document.getElementById('view-scout'); return v && e.target.closest && v.contains(e.target) && e.target.closest('.ra-wrap'); }
  function go(text) { var d = S.data; if (!d) return; if (parse(d, text)) { S.rcAsked = 1; redraw(); } }
  document.addEventListener('click', function (e) {
    if (!inRec(e) || !S.data) return;
    var b, q = Q();
    if (e.target.closest('[data-rcgo]')) { var inp = document.querySelector('[data-rcq]'); go(inp && inp.value); return; }
    if ((b = e.target.closest('[data-rcex]'))) { go(b.getAttribute('data-rcex')); return; }
    if (e.target.closest('[data-rcpull]')) { ask(); return; }
    if (e.target.closest('[data-rccopy]')) { copyGuide(S.data); return; }
    if (e.target.closest('[data-rchelp]')) { S.rcHelp = !S.rcHelp; redraw(); return; }
    if (e.target.closest('[data-rctut]')) { try { localStorage.setItem('yagobi.rc.tut', '1'); } catch (x) { } redraw(); return; }
    if (e.target.closest('[data-rcsteps]')) { var rd = document.querySelector('.ra-read'); if (rd) { rd.scrollIntoView({ behavior: 'smooth', block: 'start' }); rd.classList.add('ra-flash'); setTimeout(function () { rd.classList.remove('ra-flash'); }, 1600); } return; }
    if (e.target.closest('[data-rcfill]')) { filterSend(S.data); return; }
    if ((b = e.target.closest('[data-rcx]'))) {
      var k = b.getAttribute('data-rcx');
      if (k.indexOf('t:') === 0) delete q.t[k.slice(2)]; else if (k.indexOf('c:') === 0) delete q.c[k.slice(2)]; else if (k === 'v') q.vmax = 0; else if (k === 'w') q.wmax = 0; else if (k === 'n') q.nat = '';
      redraw(); return;
    }
  }, true);
  // Korean input: the Enter that ends a syllable comes as a composing keydown, so it is caught on keyup (as in 말로 찾기).
  var ime = false;
  document.addEventListener('keydown', function (e) { if (!(e.target && e.target.hasAttribute && e.target.hasAttribute('data-rcq'))) return; if (e.isComposing || e.keyCode === 229) { ime = true; return; } ime = false; if (e.key === 'Enter') { e.preventDefault(); go(e.target.value); } }, true);
  document.addEventListener('keyup', function (e) { if (!ime || e.key !== 'Enter' || !(e.target && e.target.hasAttribute && e.target.hasAttribute('data-rcq'))) return; ime = false; go(e.target.value); }, true);

  Y.mods.recruit = { leaveScout, _t: { fpOf: fpOf, autoRead: autoRead, watch: watch, ask: ask, tab0: tab0 }, tab: tab, parse: parse, fmGuide: fmGuide, ask: ask };
  // v5.20: 🎯 영입 센터 (mod-xfer.js, 이적시장 hub) hooks: its "비서에게 물어보기" slot opens this tab for that hole, and the
  // deep read's best fits for a hole come in as extra rows (🤖 tag there). It loads this module when it opens.
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-rcopen]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var q = Q(); q.pos = b.getAttribute('data-rcopen') || q.pos; q.t = {}; q.c = {}; q.vmax = 0; q.wmax = 0; q.nat = ''; S.rcText = ''; S.rcNotes = [];
    S.scTab = 'rec'; S.scMore = false; try { Y.go('scout'); } catch (x) { }
  }, true);
  Y.xferAI = { button: function (d, h) {
    var nm = (Y.SC_GKO && Y.SC_GKO[h.group]) || h.k;
    return '<span>🧑‍💼 <b>비서에게 물어보기</b> · ' + esc(nm) + ' 조건을 말로 적으면 FM 검색 결과(최대 250명)에서 골라요 <small>FM 화면에 나온 선수 중에서</small></span><button type="button" class="ghost" data-rcopen="' + esc(h.group || '') + '">비서 추천 열기 ›</button>';
  } };
  var xferHooked = false;
  function hookXfer() {
    if (xferHooked || !Y.xfer || !Y.xfer.addSource) return;
    xferHooked = true;
    Y.xfer.addSource(function (d, h) {
      var SQ = Y.mods.search; if (!S.scDeep || !SQ || !h || !h.group) return [];
      var M = Y.scModel(d), M2 = {}; for (var k in M) M2[k] = M[k];
      M2.list = (M.pool || []).filter(function (x) { return x.src && x.src.search; });
      return SQ.run(d, M2, { pos: h.group, t: {}, c: {}, vmax: 0, wmax: 0, nat: '' }).filter(function (r) { return !blk(r.pl); }).slice(0, 2).map(function (r) {
        return { pl: r.pl, ev: { total: r.score }, ai: '비서가 FM 검색 결과에서 고름' + (r.why.length ? ' · ' + r.why.slice(0, 2).map(function (w) { return w[1]; }).join(', ') : '') };
      });
    });
  }
  hookXfer(); if (!xferHooked) { var tries = 0, iv = setInterval(function () { hookXfer(); if (xferHooked || ++tries > 30) clearInterval(iv); }, 2000); }
  if (!Y.mods.search) Y.loadMod('search');
})();
