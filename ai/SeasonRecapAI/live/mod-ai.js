/* Yagobi v5.18 — 🤖 AI 편집국: when the person's own AI is connected, the pieces that read better written fresh
   (the newspaper's four pages, the analyst's word after a match, a career-book chapter, the war-room memo, a legend's
   story, the dressing-room report, the search box that understands a sentence…) are written by that AI.
   Without it, or before it has written, every screen keeps its built-in writing.
   Every request is a "piece": the page gives the task and the JSON shape, the mod adds the rules and the team.
   The server answers one request at a time, so the pieces wait in a queue here. Answers are copied into this PC's
   Yagobi store (careerKey 'aipc') so they outlive the season file. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  var Q = [], ST = null, BUSY = null, RETRY = null, BUILD = {}, LABEL = {}, CTX = {}, ONDONE = {};
  // ai-wait-v1 (6.1 pack ②): the last job sent per piece and why it failed, so its bar can offer the fix that fits
  var SENT = {}, FAIL = {};
  var FIX = { timeout: '⌛ 시간 초과로 못 썼어요', auth: '🔑 AI 로그인이 풀렸어요 · AI_연결_도우미.cmd로 다시 로그인해 주세요', limit: '🚦 AI 사용 한도에 걸렸어요 · 조금 뒤 다시 눌러 주세요', notfound: '🔍 AI 도구를 못 찾았어요 · 방금 설치했다면 게임을 껐다 켜지 않고 ↻ 다시를 눌러 보세요' };
  function noteFail(s) { var k = s && s.askFailed, c = s && s.askErrorCode; if (!k || !/^piece:/.test(k) || !FIX[c]) return; var id = k.slice(6); FAIL[id] = { c: c, j: SENT[id] || null }; }

  // ── store ──
  function skey(d) { return Y.careerKey(d, 'aipc'); }
  var MEMO = { k: null, v: null };
  window.addEventListener('storage', function (e) { if (e.key === MEMO.k) MEMO.v = null; });
  function store(d) { var k = skey(d); if (MEMO.k !== k || !MEMO.v) { MEMO.k = k; MEMO.v = Y.loadJson(k, {}) || {}; } return MEMO.v; }
  function keep(d, id, a) {
    if (!a || !a.data) return null;
    var o = null; try { o = JSON.parse(a.data); } catch (e) { o = null; }
    if (!o || typeof o !== 'object' || !Object.keys(o).length) return null;
    if (/^fan(room|say)$/.test(family(id))) return { o: o, at: a.at, en: a.engine, t: Date.now() };   // fan-room-v1: the room keeps what it uses itself
    var s = store(d); if (s[id] && s[id].raw === a.data) return withObj(s[id]);
    s[id] = { at: a.at || '', en: a.engine || '', t: Date.now(), raw: a.data }; // the text only: parsed again when read
    PARSED[a.data] = o;
    MEMO.k = skey(d); MEMO.v = s;
    Y.saveJson(MEMO.k, s); // paid AI text is a record, never a quota victim
    return withObj(s[id]);
  }
  var PARSED = {};
  function withObj(e) { if (!e || !e.raw) return null; var o = PARSED[e.raw]; if (!o) { try { o = JSON.parse(e.raw); } catch (x) { o = null; } if (o) PARSED[e.raw] = o; } return o ? { o: o, at: e.at, en: e.en, t: e.t } : null; }
  function get(d, id) {
    if (!d || !id) return null;
    var s = withObj(store(d)[id]); if (s) return s;
    var a = ST && ST.answers && ST.answers['piece:' + id];
    return a ? keep(d, id, a) : null;
  }
  function on(d) { return !!(d && Y.aiOn(d) && ST && ST.pieces); }
  function sees(d) { return on(d) && ST.sees === true; }   // …and it reads pictures
  function can(d) { return on(d) && ST.ready !== false; }   // an AI is really connected on this PC
  function family(id) { return String(id || '').split('.')[0]; }
  function queuedAt(id) { for (var i = 0; i < Q.length; i++) if (Q[i].id === id) return i; return -1; }
  function writing(id) { return !!(ST && ST.asking === 'piece:' + id); }

  // ── queue ──
  function ask(d, id, task, text, label, eligible, img) {
    if (!d || !id || !task || !text) return;
    if (writing(id) || queuedAt(id) >= 0) return;
    var LV = Y.aiLevel ? Y.aiLevel(d).lv : 'normal';   // v5.24 AI 강도
    if (LV === 'rich' && !/^(wt20|look|mytab|fanroom|fansay)[.]/.test(id)) task += '\n[강도: 풍부하게] 진짜 언론·커뮤니티가 쓴 것처럼 생생하게. 장면·말투·숫자를 살리고, 뻔한 표현과 이전 글에서 쓴 표현은 피하고, 읽는 사람이 "오" 할 만한 디테일을 하나 넣어.';
    Q.push({ id: id, eligible: eligible, task: task, text: String(text).slice(0, 11500), label: label || LABEL[family(id)] || 'AI 글', image: img || undefined });
    paint(); pump();
  }
  // The season notebook (mod-memo.js) the paper, the 비서 and the fan chat read. '' while it is not loaded: nothing waits for it for ever.
  function memo(d, n) { try { return Y.mods.memo && Y.mods.recq ? Y.mods.memo.lines(d, n) : ''; } catch (e) { Y.diag('ai.memo', e); return ''; } }
  function memos(d) { var s = store(d), o = {}, t = {}; Object.keys(s).forEach(function (k) { var m = /^paper\.(\d{4}-\d\d-\d\d)/.exec(k), e = m && withObj(s[k]); if (e && str(e.o.memo) && !(t[m[1]] > (e.t || 0))) { o[m[1]] = str(e.o.memo); t[m[1]] = e.t || 0; } }); return o; }
  function want(d, id) {
    if (family(id) === 'paper' && !Y.mods.memo) { var go = function () { want2(d, id); }; Y.loadMod('recq', function () { Y.loadMod('memo', go, go); }, go); return; }
    want2(d, id);
  }
  function want2(d, id) {
    var c = CTX[id], b = c && c.build ? function () { return c.build(d); } : BUILD[family(id)]; if (!b) return;
    var r = null; try { r = b(d, id); } catch (e) { Y.diag('ai.build ' + id, e); r = null; }
    if (!r) { Y.toast('🤖', 'AI에게 줄 자료가 아직 없어요', '경기를 조금 더 치른 뒤 다시 눌러 주세요.'); return; }
    noteRun(d, id);   // run-sig-v1
    ask(d, id, r.task, r.text, r.label || (c && c.what));
  }
  var INFLIGHT = false;
  // v5.19.5: one failure stops the waiting pieces too. With a missing or wrong AI key every queued piece
  // (the auto-written paper is several) failed in turn and each showed its own "AI 요청 실패"; the same
  // message also stays quiet for a while.
  var LASTFAIL = { t: 0, m: '' };
  function failed(title, msg) {
    var left = Q.length; Q.length = 0; paint();
    var now = Date.now(); if (msg === LASTFAIL.m && now - LASTFAIL.t < 120000) return;
    LASTFAIL = { t: now, m: msg };
    Y.toast('⚠️', title, msg + (left > 0 ? ' · 기다리던 AI 글 ' + left + '개도 멈췄어요' : '') + ' · AI 카드의 🛠️ 문제 해결을 눌러 보세요');
  }
  function pump() {
    if (RETRY) { clearTimeout(RETRY); RETRY = null; }
    if (!Q.length || BUSY) return;
    if (ST && ST.asking) return; // another request is running (a diary, the coach chat…): the status will call us again
    while (Q.length && Q[0].eligible && !Q[0].eligible()) Q.shift();
    if (!Q.length) return;
    var j = Q[0]; BUSY = 'piece:' + j.id; INFLIGHT = true; if (!/^(wt20|fanroom|fansay)$/.test(family(j.id))) SENT[j.id] = j; delete FAIL[j.id]; // v5.18.0: a status poll that lands before the server took the request must not count as done
    fetch('/api/ai/ask', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'piece', id: j.id, task: j.task, text: j.text, timeout: j.wait, image: j.image }) })
      .then(function (r) { return r.json(); })
      .then(function (s) {
        INFLIGHT = false;
        if (!s) throw new Error('no answer');
        if (s.asking === 'piece:' + j.id) { if (Q[0] === j) Q.shift(); }
        else if (!s.asking && s.askError) { if (Q[0] === j) Q.shift(); BUSY = null; noteFail(s); failed('AI 요청 실패', s.askError); }
        else if (family(j.id) === 'wt20') { if(Q[0]===j)Q.shift();BUSY=null; } else { BUSY = null; RETRY = setTimeout(pump, 6000); } // busy with something else: try again soon
        Y.aiFeed(s);
      })
      .catch(function () { INFLIGHT = false; BUSY = null;
        if (family(j.id) === 'wt20') { if(Q[0]===j)Q.shift();if(Q.length)pump();return; }
        RETRY = setTimeout(pump, 8000); });
  }
  function onStatus(d, s) {
    if (!s) return '';
    var was = ST && ST.asking; ST = s;
    d = Y.state.data || d;
    // Copy every finished piece into the store (they also stay in the season's file on the PC).
    if (d && s.answers) Object.keys(s.answers).forEach(function (k) { if (/^piece:/.test(k)) { var a = s.answers[k]; if (a && a.data && (store(d)[k.slice(6)] || {}).raw !== a.data) keep(d, k.slice(6), a); } });
    if (BUSY && !INFLIGHT && s.asking !== BUSY) {
      var id = BUSY.slice(6), a = s.answers && s.answers[BUSY]; BUSY = null;
      var kept = a && a.data && d ? keep(d, id, a) : null;
      if (kept && ONDONE[family(id)]) { try { ONDONE[family(id)](d, id, kept.o); } catch (e) { Y.diag('ai.done ' + id, e); } }
      if (kept) { noteRun(d, id); refreshBlocks(d, id); }
      if (kept && ONDONE[family(id)]) { }
      else if (kept) { Y.toast('🤖', ((CTX[id] && CTX[id].what) || LABEL[family(id)] || 'AI 글') + ' 도착', DONE[family(id)] || '화면에서 확인해 보세요.'); try { Y.playTone('up'); } catch (e) { } try { Y.rerender(); } catch (e) { } }
      else if (s.askError) { noteFail(s); failed('AI가 쓰지 못했어요', s.askError); }
    } else if (was && !s.asking && /^piece:/.test(was)) { try { Y.rerender(); } catch (e) { } }
    var studio = Y.mods.clubstudio;
    if (studio) studio.status(d, s);
    paint();
    if (!s.asking) pump();
    return '';
  }

  // ── the bar each AI piece shows: written / waiting / writing / ask ──
  function bar(d, id, opt) {
    if (!on(d)) return '';
    opt = opt || {};
    var p = get(d, id), qi = queuedAt(id), w = writing(id) || BUSY === 'piece:' + id;
    return '<div class="aip-bar' + (p ? ' got' : '') + (opt.cls ? ' ' + opt.cls : '') + '" data-aipbar="' + esc(id) + '" data-aipwhat="' + esc(opt.what || '') + '">' + barInner(d, id, opt, p, qi, w) + '</div>';
  }
  function barInner(d, id, opt, p, qi, w) {
    var what = opt.what || LABEL[family(id)] || 'AI 글';
    var f = !w && qi < 0 ? FAIL[id] : null;
    if (f) {   // ai-wait-v1: the reason in words, and for a time-out one button that waits longer this once
      var fb = f.c === 'timeout' && f.j ? '<button type="button" class="aip-go" data-aipwait="' + esc(id) + '" title="이번 한 번만 10분까지 기다려요. 설정은 그대로예요.">⏱ 더 기다리며 다시</button>' : '';
      return '<span class="ai-badge sm">AI</span><span class="aip-st wait">' + esc(FIX[f.c]) + '</span>' + (fb || '<button type="button" class="aip-go again" data-aipgo="' + esc(id) + '">↻ 다시</button>');
    }
    var state = w ? '<span class="aip-st run">✍️ AI가 쓰는 중… ' + ((ST && ST.askSeconds) || 0) + '초 <span class="ai-dots"><i></i><i></i><i></i></span></span>'
      : qi >= 0 ? '<span class="aip-st wait">⏳ 순서 기다리는 중' + (qi > 0 ? ' (앞에 ' + qi + '개)' : '') + '</span>'
      : p ? '<span class="aip-st ok" title="' + esc('내 PC의 AI가 쓴 글' + (p.en ? ' · ' + p.en : '') + (p.at ? ' · 게임 날짜 ' + Y.ymd(p.at) : '')) + '">' + esc(what) + (p.at ? ' <small>' + esc(Y.ymd(p.at)) + '</small>' : '') + '</span>'
      : '<span class="aip-st none">' + esc(opt.empty || '지금은 기본 글이에요. AI가 새로 써 줄 수 있어요.') + '</span>';
    var btn = w || qi >= 0 ? '' : '<button type="button" class="aip-go' + (p ? ' again' : '') + '" data-aipgo="' + esc(id) + '" title="' + esc(opt.tip || '내 PC에 연결된 AI가 지금 상황에 맞춰 새로 써요. 1~2분쯤 걸리고 AI 사용량이 조금 늘어요.') + '">' + (p ? '↻ 다시' : '🤖 ' + esc(opt.go || 'AI로 쓰기')) + '</button>';
    return '<span class="ai-badge sm">AI</span>' + state + btn;
  }
  function paint() {
    var d = Y.state.data; if (!d) return;
    var els = document.querySelectorAll('[data-aipbar]');
    for (var i = 0; i < els.length; i++) {
      var id = els[i].getAttribute('data-aipbar'), p = get(d, id), qi = queuedAt(id), w = writing(id) || BUSY === 'piece:' + id;
      var opt = { what: els[i].getAttribute('data-aipwhat') || '' }, c = CTX[id]; if (c) { opt.go = c.go; opt.empty = c.empty; opt.tip = c.tip; }
      var html = barInner(d, id, opt, p, qi, w);
      if (els[i].innerHTML !== html) els[i].innerHTML = html;
    }
  }
  document.addEventListener('click', function (e) {
    var wb = e.target.closest && e.target.closest('[data-aipwait]');
    if (wb) { e.preventDefault(); e.stopPropagation(); var wid = wb.getAttribute('data-aipwait'), fj = FAIL[wid] && FAIL[wid].j; delete FAIL[wid]; if (fj && queuedAt(wid) < 0 && !writing(wid)) { Q.unshift({ id: fj.id, eligible: null, task: fj.task, text: fj.text, label: fj.label, image: fj.image, wait: 600 }); } paint(); pump(); return; }
    var b = e.target.closest && e.target.closest('[data-aipgo]'); if (!b) return;
    if (FAIL[b.getAttribute('data-aipgo')]) delete FAIL[b.getAttribute('data-aipgo')];
    e.preventDefault(); e.stopPropagation();
    var d = Y.state.data; if (!d) return;
    want(d, b.getAttribute('data-aipgo'));
  }, true);

  // ── shared bits ──
  function clip(s, n) { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function str(x) { return typeof x === 'string' ? x.trim() : x == null ? '' : String(x); }
  function L(s) { return Y.lastName ? Y.lastName(s) : s; }
  function months(d, date) { var a = Date.parse(d.gameDate || ''), b = Date.parse(date || ''); return a && b ? Math.round((b - a) / (30.4 * 86400000)) : null; }
  function res(g) { return g.gf > g.ga ? '승' : g.gf < g.ga ? '패' : '무'; }
  function sq(d) { return (d.squad || []).filter(function (p) { return p && p.name; }); }
  // The team in lines the AI can use: standing, form, top of the table, the men who matter.
  function teamLines(d, opt) {
    opt = opt || {};
    var out = [], s = d.status || {};
    out.push('- 오늘: ' + (d.gameDate || '') + ' · ' + (d.club || '') + ' · ' + (d.division || '') + ' · ' + (d.season || '') + ' 시즌');
    if (s.played) out.push('- 리그 ' + s.position + '위/' + (s.size || '') + '팀 · ' + s.played + '경기 ' + s.won + '승 ' + s.drawn + '무 ' + s.lost + '패 · 승점 ' + s.points + ' · 득점 ' + (s.goalsFor || 0) + ' 실점 ' + (s.goalsAgainst || 0) + ' · 최근 흐름(오래된→최근) ' + (s.form || '') + (s.winRun ? ' · ' + s.winRun + '연승 중' : '') + (s.leader ? ' · 선두 ' + s.leader + (s.gap != null ? ' (승점 차 ' + Math.abs(s.gap) + ')' : '') : ''));
    if (d.media) out.push('- 시즌 전 언론 예상: ' + d.media + '위');
    if (d.leagueObjective) out.push('- 이사회 목표: ' + d.leagueObjective);
    if (opt.table !== false && (d.table || []).length) {
      var t = d.table, mi = 0; t.forEach(function (x, i) { if (x.mine) mi = i; });
      var pick = t.slice(0, 4).concat(t.slice(Math.max(0, mi - 2), mi + 3)).filter(function (x, i, a) { return a.indexOf(x) === i; });
      out.push('- 순위표 일부: ' + pick.map(function (x) { return (x.pos || (t.indexOf(x) + 1)) + '위 ' + x.team + ' ' + x.points + '점' + (x.mine ? '(우리)' : ''); }).join(', '));
    }
    return out;
  }
  function lastGame(d) { return (d.recent || [])[0] || null; }
  function gameLine(g) { return g ? g.date + ' ' + (g.home ? '홈' : '원정') + ' vs ' + g.opp + ' ' + (g.gf != null ? g.gf + '-' + g.ga + ' (' + res(g) + ')' : '') + ' · ' + (g.comp || '') + (g.stage ? ' ' + g.stage : '') : ''; }
  function rateLines(d) {
    var mr = null; try { mr = Y.matchReview(d); } catch (e) { mr = null; }
    if (!mr) return { mr: null, lines: [] };
    return { mr: mr, lines: mr.rows.map(function (q) { var x = q.x; return '- ' + x.n + ' (' + (Y.posName(x.pos) || x.pos || '') + ') 평점 ' + (+x.r).toFixed(1) + ' 등급 ' + q.grade + (x.m ? ' ' + x.m + '분' : '') + (x.g ? ' ' + x.g + '골' : '') + (x.a ? ' ' + x.a + '도움' : '') + (q.tr === 'up' ? ' 최근 상승세' : q.tr === 'dn' ? ' 최근 하락세' : '') + (q.sN ? ' 시즌 S등급 ' + q.sN + '번' : ''); }) };
  }
  function topMen(d, n) {
    var played = (d.status || {}).played || 0;
    return sq(d).filter(function (p) { return (p.apps || 0) >= Math.max(2, played * 0.25); }).sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); }).slice(0, n || 8)
      .map(function (p) { return '- ' + p.name + ' (' + (Y.posName(p.pos) || p.pos || '') + ', ' + p.age + '세) ' + (p.apps || 0) + '경기 ' + (p.goals || 0) + '골 ' + (p.assists || 0) + '도움 평점 ' + (p.rating ? (+p.rating).toFixed(2) : '-') + (p.injured ? ' · 부상 중' : ''); });
  }
  var JSON_ONLY = '\n출력은 아래 모양의 JSON 하나만. 키 이름은 그대로, 값은 한국어로.\n';

  // ══ 📰 the newspaper: four pages written for this edition (after each match) ══
  LABEL.paper = '이번 호 신문';
  var DONE = { paper: '신문 1면 칼럼 · 스튜디오 · 루머 · 평점 · 독자 편지를 새로 실었어요.' };
  // rb-paper-v1: a match replayed after a reload (no save) with another score gets its own piece; an older piece
  // without the score in its id is kept only when its text carries this score (so the 0-1 column never sits over a 1-2).
  // run-sig-v1 (PC 12-24: WHU-BIR replayed after a reload, 1-2 both times: 3면 and 5면 kept the first run's article, 'Millar는 골을 넣어 7.2',
  //   beside today's Iwata 70′): two runs of a day can end alike. The minutes of the goals are noted when a piece is asked for; when the match on
  //   record has other minutes the piece belongs to the other run and this one gets its own id. No note or half a record: as before.
  function runSig(d, base, a, b) {
    var day = (String(base).match(/\d{4}-\d{2}-\d{2}/) || [])[0], n = (+a || 0) + (+b || 0); if (!day || !n || !Y.mcStore) return '';
    try { var r = Y.mcStore(d).list.filter(function (x) { return x && String(x.date || '').slice(0, 10) === day; })[0];
      if (!r || +r.hs + +r['as'] !== n) return '';
      var m = String(r.scorers || '').split(';').map(function (s) { return (s.match(/\d+(?=\s*['′]?\s*(?:\+|\(|,|$))/g) || []).join(','); }), k = m.join(',').split(',').filter(Boolean).length;
      return k === n ? hash(m.join(';')) : ''; /* short: the host keeps 60 letters of an id */ } catch (e) { return ''; }
  }
  function sigs(d) { return Y.loadJson(Y.careerKey(d, 'aipc.run'), {}) || {}; }
  function noteRun(d, id) {
    var m = /^((?:paper|analysis)\..+)\.(\d+)-(\d+)(?:\.r.+)?$/.exec(String(id || '')); if (!m) return;
    var g = runSig(d, m[1], m[2], m[3]); if (!g) return;
    var o = sigs(d); if (o[id]) return; o[id] = g;
    var ks = Object.keys(o); if (ks.length > 40) delete o[ks[0]];
    Y.saveJson(Y.careerKey(d, 'aipc.run'), o);
  }
  function scId(d, base, a, b) {
    var id = scId0(d, base, a, b), g = a == null || b == null ? '' : runSig(d, base, a, b); if (!g || id === base) return id;
    var was = sigs(d)[id]; return was && was !== g ? id + '.r' + g : id;
  }
  function scId0(d, base, a, b) {
    if (a == null || b == null) return base;
    var id = base + '.' + a + '-' + b, s = store(d);
    if (s[id] || (ST && ST.answers && ST.answers['piece:' + id])) return id;
    var o = s[base], r = o && String(o.raw || '');
    // sc-first-v1 (PC 6.0.8 O11: the 만평 caption said '1대 2' after a replay that ended 0-1, because a reader's letter happened to say '0-1'):
    //   an old piece without the score in its key is taken only when the FIRST score it writes is this game's score
    var m1 = r ? /(\d{1,2})\s*(?:-|–|:|대)\s*(\d{1,2})/.exec(r) : null;
    return m1 && ((+m1[1] === +a && +m1[2] === +b) || (+m1[1] === +b && +m1[2] === +a)) ? base : id;
  }
  function paperId(d) { var g = lastGame(d); return g ? scId(d, 'paper.' + g.date + '.' + String(g.opp || '').replace(/[^\w가-힣]/g, '').slice(0, 12), g.gf, g.ga) : 'paper.' + String(d.gameDate || '').slice(0, 10); }
  function paperOf(d) { var p = get(d, paperId(d)); return p && p.o ? p : null; }
  BUILD.paper = function (d) {
    var s = d.status || {}; if (!s.played) return null;
    var g = lastGame(d), nx = (d.next || [])[0], rl = rateLines(d), P = Y.PUNDITS || [];
    var text = teamLines(d);
    if (g) text.push('- 직전 경기: ' + gameLine(g));
    (d.recent || []).slice(1, 5).forEach(function (x) { text.push('- 그 전 경기: ' + gameLine(x)); });
    if (nx) text.push('- 다음 경기: ' + nx.date + ' ' + (nx.home ? '홈' : '원정') + ' vs ' + nx.opp + ' · ' + (nx.comp || '') + ((nx.meetings || [])[0] ? ' · 지난 맞대결 ' + nx.meetings[0].gf + '-' + nx.meetings[0].ga : ''));
    if (rl.lines.length) { text.push('[직전 경기 우리 선수 평점]'); text = text.concat(rl.lines); }
    text.push('[시즌 주요 선수]'); text = text.concat(topMen(d, 8));
    var con = sq(d).filter(function (p) { var m = months(d, p.contract); return m != null && m > 0 && m <= 12 && (p.apps || 0) >= 3; }).slice(0, 3);
    if (con.length) text.push('- 계약이 1년 안에 끝나는 주전: ' + con.map(function (p) { return p.name + ' (' + p.contract + ')'; }).join(', '));
    var kids = sq(d).filter(function (p) { return p.age && p.age <= 21 && (p.apps || 0) >= 3; }).slice(0, 3);
    if (kids.length) text.push('- 21세 이하로 뛰는 선수: ' + kids.map(function (p) { return p.name + ' ' + p.age + '세 평점 ' + (p.rating ? (+p.rating).toFixed(2) : '-'); }).join(', '));
    var sad = sq(d).filter(function (p) { return /Poor|Very Poor|Abysmal|나쁨/i.test(p.morale || ''); }).slice(0, 2);
    if (sad.length) text.push('- 사기가 낮은 선수: ' + sad.map(function (p) { return p.name; }).join(', '));
    try { var wk = (Y.dkUrgent || Y.dkCheck)(d).rows.slice().sort(function (a, b) { return a.score - b.score; })[0]; if (wk && wk.lv !== 'good') text.push('- 스쿼드에서 가장 얇은 자리: ' + (Y.DK_KO[wk.k] || wk.k)); } catch (e) { }
    var m = d.market || {}; if (m.transferBudget) text.push('- 남은 이적 예산: ' + m.transferBudget);
    (m.arrivals || []).slice(0, 3).forEach(function (a) { text.push('- 최근 영입: ' + a.player + ' (' + (a.club || '') + '에서, ' + (a.loan ? '임대' : a.free ? '자유 이적' : a.fee || '') + ')'); });
    (m.departures || []).slice(0, 2).forEach(function (a) { text.push('- 최근 이적: ' + a.player + ' → ' + (a.club || '')); });
    /* qa522-v1: all injured, not 3 */
    (d.injuries || []).slice(0, 10).forEach(function (x) { if (x && x.player) text.push('- 부상: ' + x.player + (x.what ? ' (' + x.what + (x.duration ? ', ' + x.duration : '') + ')' : '')); });
    text.push('[스튜디오 출연진] ' + P.map(function (p, i) { return i + '=' + p.name + '(' + p.role + ')'; }).join(', '));
    var mm = memo(d, 12); if (mm) text.push(mm);
    var MEMO1 = '시즌 수첩에 남길 이 경기 한 줄 (40자 안팎, 시즌 이야기로 남을 것 하나만, ~했다)';
    var LV = Y.aiLevel ? Y.aiLevel(d).lv : 'normal';
    if (LV === 'lite') return { task: '스포츠 신문 "FM 스포츠 데일리"의 이번 호 1면 칼럼과 4면 평점 한 줄 평만 짧게 써.\n'
      + '1면 칼럼: 직전 경기를 두고 주장 하나만 세워 쓰는 2~3문단(질문, 주장과 숫자 근거, 다음 경기). 자료에 없는 장면은 지어내지 마. thesis는 주장 한 문장.\n'
      + '4면 평점 한 줄 평: [직전 경기 우리 선수 평점]의 선수마다 한 줄(20~40자). name은 자료의 이름 그대로.' + JSON_ONLY
      + '{ "column": { "kicker": "칼럼 머리말 짧게", "title": "제목", "thesis": "주장 한 문장", "lead": "첫 문단", "paragraphs": ["둘째 문단"], "quote": "", "closing": "마지막 한 줄" },\n  "ratings": [ { "name": "선수 이름", "line": "한 줄 평" } ],\n  "memo": "' + MEMO1 + '" }', text: text.join('\n'), label: '이번 호 신문 (가볍게)' };
    if (LV === 'rich') { // the last edition, so this one can follow it up like a running story
      var me = paperId(d), st0 = store(d), prev = Object.keys(st0).filter(function (k) { return /^paper\./.test(k) && k !== me; }).sort(function (a, b) { return (st0[b].t || 0) - (st0[a].t || 0); })[0], po = prev ? withObj(st0[prev]) : null;
      if (po && po.o) { var pc = po.o.column || {}; text.push('[지난 호] 1면 제목: ' + clip(str(pc.title), 60) + (arr(po.o.rumors).length ? ' · 루머: ' + arr(po.o.rumors).slice(0, 3).map(function (r) { return clip(str(r && r.head), 40); }).join(' / ') : '')); }
    }
    var task = '스포츠 신문 "FM 스포츠 데일리"의 이번 호(직전 경기 다음 날)를 만들어. 네 면이 있어.' + (mm ? ' [시즌 수첩]에 이번 경기와 이어지는 일이 있으면 칼럼이나 편지 한 곳에서 자연스럽게 되짚어.' : '') + '\n'
      + '1면 칼럼: 축구 칼럼니스트가 직전 경기를 두고 쓰는 칼럼. 주장은 하나만 세우고 끝까지 그 주장만 밀어. 순서는 (1) 직전 경기에서 출발하는 질문 (2) 내 주장 (3) 자료의 숫자·이름으로 근거 (4) 반대 의견을 인정하고 답하기 (5) 다음 경기에서 무엇을 보면 되는지로 맺기. 문단은 앞 문단을 받아서 이어지게. 자료에 없는 장면·대화·날씨·관중 반응은 지어내지 마. 숫자는 자료 그대로. "답은 숫자 안에 있다" 같은 아무 경기에나 붙는 말, 같은 말 반복, 감탄만 하는 문장은 빼. thesis는 주장 한 문장(부제). 5문단, 문단마다 3~5문장.\n'
      + '2면 스튜디오: [스튜디오 출연진] 중 4명이 이 팀 얘기를 한 마디씩(각 1~2문장). 사람마다 성격이 뚜렷하게(독설, 전술 분석, 공격수 편, 유튜버, 유쾌한 진행). who는 출연진 번호.\n'
      + '3면 루머: 자료에 근거한 그럴듯한 가상 소문 3~4개(재계약·관심·영입·불만·예산 같은 것). 확정된 이적처럼 쓰지 말고 "~라는 얘기가 돈다" 식으로. rel은 신뢰도 1~3.\n'
      + '4면 평점 한 줄 평: [직전 경기 우리 선수 평점]의 선수마다 기자의 한 줄 평(20~45자, 재치 있게, 평점과 맞게). name은 자료의 이름 그대로.\n'
      + '4면 독자 편지: 가상 팬 3명의 짧은 투고(1~3문장, 웃기거나 뭉클하게)와 편집자 한마디(없으면 빈 문자열).'
      + (LV === 'rich' ? '\n[지난 호]가 있으면 이어지는 후속 보도처럼: 지난 루머가 어떻게 됐는지 한 줄, 칼럼은 지난 호와 다른 각도로.' : '')
      + JSON_ONLY
      + '{ "column": { "kicker": "칼럼 머리말 짧게", "title": "제목", "thesis": "주장 한 문장", "lead": "첫 문단", "paragraphs": ["둘째 문단", "…"], "quote": "감독이 했을 법한 한마디(가상)", "closing": "마지막 한 줄" },\n'
      + '  "studio": [ { "who": 0, "text": "…" } ],\n'
      + '  "rumors": [ { "tag": "재계약|관심|영입|불만|예산|기타 중 하나", "head": "제목", "body": "본문 1~2문장", "rel": 2 } ],\n'
      + '  "ratings": [ { "name": "선수 이름", "line": "한 줄 평" } ],\n'
      + '  "letters": [ { "nick": "독자 별명", "text": "편지", "reply": "편집자 한마디" } ],\n  "memo": "' + MEMO1 + '" }';
    return { task: task, text: text.join('\n'), label: '이번 호 신문' };
  };
  function aiTag() { return ' <span class="aip-tag" title="내 PC에 연결된 AI가 이번 호를 위해 쓴 글">AI</span>'; }
  function paperBar(d) { if (!on(d) || !(d.status || {}).played) return ''; return bar(d, paperId(d), { what: '이번 호', go: 'AI 기자에게 이번 호 맡기기', empty: '이번 호는 기본 기사예요. AI 기자가 칼럼 · 스튜디오 · 루머 · 평점 · 독자 편지를 새로 쓸 수 있어요.' }); }
  function paperCol(d, x) {
    if (!on(d)) return ''; var p = paperOf(d); if (!p) return '';
    var c = p.o.column; if (!c || !(c.lead || arr(c.paragraphs).length)) return '';
    var s = d.status || {}, club = d.club || '우리 팀', facts = (x && x.facts) || [];
    var paras = arr(c.paragraphs).map(str).filter(Boolean).slice(0, 6);
    return '<div class="pp-mast"><b>FM 스포츠 데일리</b><span>' + esc(Y.ymd(d.gameDate)) + ' · ' + esc(d.season || '') + ' 시즌</span></div>'
      + '<span class="pp-kick">' + esc(clip(str(c.kicker) || '칼럼 · ' + (d.division || ''), 30)) + '</span><h2>' + esc(clip(str(c.title), 60)) + aiTag() + '</h2>'
      + '<p class="pp-sub">' + s.played + '경기 ' + s.won + '승 ' + s.drawn + '무 ' + s.lost + '패 · 승점 ' + s.points + ' · ' + (s.goalsFor || 0) + '득점 ' + (s.goalsAgainst || 0) + '실점</p>'
      + '<div class="pp-by">글 · AI 칼럼니스트 (FM 스포츠 데일리)</div>'
      + '<div class="pp-cols"><div class="pp-body">' + (c.lead ? '<p class="pp-lead">' + esc(str(c.lead)) + '</p>' : '')
      + paras.map(function (t, n) { return '<p>' + esc(t) + '</p>' + (n === 0 && c.quote ? '<blockquote>“' + esc(clip(str(c.quote), 120)) + '”<cite>— 감독 (가상 코멘트)</cite></blockquote>' : ''); }).join('')
      + (!paras.length && c.quote ? '<blockquote>“' + esc(clip(str(c.quote), 120)) + '”<cite>— 감독 (가상 코멘트)</cite></blockquote>' : '')
      + (c.closing ? '<p class="pp-end">' + esc(str(c.closing)) + '</p>' : '')
      + '</div><aside class="pp-box"><h4>숫자로 보는 ' + esc(club) + '</h4>' + facts.map(function (f) { return '<div><span>' + esc(f[0]) + '</span><b>' + esc(f[1]) + '</b></div>'; }).join('') + '</aside></div>';
  }
  function paperStudio(d, extra) {
    if (!on(d)) return ''; var p = paperOf(d); if (!p) return '';
    var P = Y.PUNDITS || [], used = {}, list = arr(p.o.studio).filter(function (x) { var w = +x.who; if (!(w >= 0 && w < P.length) || used[w] || !str(x.text)) return false; used[w] = 1; return true; }).slice(0, 4);
    if (list.length < 2) return '';
    var more = ''; try { more = typeof extra === 'function' ? extra() : ''; } catch (e) { more = ''; }
    return '<div class="pp-studio"><h5 class="pp-h">스튜디오 한마디 <small>(가상 해설진 · 이번 호 AI가 쓴 글)</small>' + aiTag() + '</h5>' + list.map(function (x) {
      var c = P[+x.who];
      return '<div class="pp-pundit"><span class="pp-pic">' + c.icon + '</span><div><b>' + esc(c.name) + ' <em>' + esc(c.role) + '</em></b><p>“' + esc(clip(str(x.text), 260)) + '”</p></div></div>';
    }).join('') + more + '</div>';
  }
  function paperRumors(d) {
    if (!on(d)) return ''; var p = paperOf(d); if (!p) return '';
    var list = arr(p.o.rumors).filter(function (x) { return x && str(x.head) && str(x.body); }).slice(0, 4); if (!list.length) return '';
    var stars = function (n) { n = Math.max(1, Math.min(3, Math.round(+n || 1))); return '<i class="rel" title="신뢰도">' + '★★★'.slice(0, n) + '<u>' + '★★★'.slice(n) + '</u></i>'; };
    return '<h5 class="pp-h">🕵️ 루머 밀 <small>AI가 기록을 바탕으로 지어낸 가상 소문 · 실제 게임 진행과 무관</small>' + aiTag() + '</h5><div class="pp-rumors">' + list.map(function (x) {
      return '<div><span>' + esc(clip(str(x.tag) || '소문', 6)) + '</span><b>' + esc(clip(str(x.head), 50)) + '</b><p>' + esc(clip(str(x.body), 200)) + '</p><em>신뢰도 ' + stars(x.rel) + '</em></div>';
    }).join('') + '</div>';
  }
  function paperRateLines(d, mr) {
    if (!on(d) || !mr) return null; var p = paperOf(d); if (!p) return null;
    var out = {}, n = 0, names = mr.rows.map(function (q) { return q.x.n; });
    arr(p.o.ratings).forEach(function (x) {
      var nm = str(x && x.name), ln = str(x && x.line); if (!nm || !ln) return;
      var hit = names.filter(function (k) { return k === nm || Y.cleanName(k) === Y.cleanName(nm) || L(k) === L(nm); })[0];
      if (hit && !out[hit]) { out[hit] = clip(ln, 70); n++; }
    });
    return n >= Math.min(3, names.length) ? out : null;
  }
  function paperLetters(d) {
    if (!on(d)) return ''; var p = paperOf(d); if (!p) return '';
    var list = arr(p.o.letters).filter(function (x) { return x && str(x.text); }).slice(0, 3); if (!list.length) return '';
    return '<h5 class="pp-h">✉️ 독자의 소리 <small>가상 독자 투고 · AI가 쓴 글</small>' + aiTag() + '</h5><div class="pp-letters">' + list.map(function (x) {
      return '<div><p>“' + esc(clip(str(x.text), 220)) + '”</p><b>— ' + esc(clip(str(x.nick) || '익명 독자', 20)) + '</b>' + (str(x.reply) ? '<em>편집자: ' + esc(clip(str(x.reply), 100)) + '</em>' : '') + '</div>';
    }).join('') + '</div>';
  }

  // ── after a match: the edition writes itself when the person turned "자동으로 쓰기" on ──
  function tick(d) {
    if (!on(d) || !(Y.aiFeat ? Y.aiFeat('paper', d) : Y.aiAuto())) return '';
    var g = lastGame(d); if (!g || !(d.status || {}).played) return '';
    var ak = Y.careerKey(d, 'aipc.auto'), last = ''; try { last = localStorage.getItem(ak) || ''; } catch (e) { }
    var id = paperId(d); if (last === id) return '';
    // Only for a match of the last few days (not when an old save is opened for the first time).
    var age = (Date.parse(d.gameDate || '') - Date.parse(g.date || '')) / 86400000; if (!(age >= 0 && age <= 4)) return '';
    try { localStorage.setItem(ak, id); } catch (e) { }
    if (get(d, id)) return '';
    want(d, id);
    return '';
  }

  // ── a generic block: the bar, and the AI's writing under it when there is some ──
  function paras(t) { return String(t || '').split(/\n\s*\n|\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  // The first paragraph shows; the rest opens on a click (no wall of text on the screen).
  function body(ps, keep) {
    ps = ps.filter(Boolean); keep = keep || 1;
    var head = ps.slice(0, keep).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join(''), rest = ps.slice(keep);
    return head + (rest.length ? '<details class="aip-more"><summary>더 읽기 · ' + rest.length + '문단</summary>' + rest.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</details>' : '');
  }
  // "Name: what to do" lines get the player's face when the name is one of ours.
  function facePoints(d, pts) {
    var S = sq(d);
    return '<div class="aip-fp">' + arr(pts).map(str).filter(Boolean).slice(0, 6).map(function (t) {
      var m = t.match(/^([^:：]{2,40})[:：]\s*(.+)$/), who = m ? m[1].trim() : '', pl = who ? S.filter(function (p) { return p.name === who || Y.cleanName(p.name) === Y.cleanName(who) || L(p.name) === L(who); })[0] : null;
      return '<div class="aip-fpi"' + (pl ? ' data-pid="' + esc(pl.name) + '"' : '') + '>' + (pl ? Y.faceHtml(pl.id, pl.name, 'face xs', 'me') : '<i class="aip-dot"></i>') + '<span>' + (pl ? '<b>' + esc(L(pl.name)) + '</b>' + esc(clip(m[2], 120)) : esc(clip(t, 150))) + '</span></div>';
    }).join('') + '</div>';
  }
  function generic(o) {
    if (!o) return '';
    var ps = arr(o.paragraphs).length ? arr(o.paragraphs).map(str) : paras(o.text);
    return (o.title ? '<h4>' + esc(clip(str(o.title), 80)) + '</h4>' : '')
      + (arr(o.points).length ? facePoints(Y.state.data || {}, o.points) : '')
      + body(ps.slice(0, 6), arr(o.points).length ? 1 : 2);
  }
  function block(d, id, opt) {
    if (!on(d)) return '';
    CTX[id] = opt;
    var p = get(d, id), body = '';
    if (p) { try { body = opt.render ? opt.render(p.o, p) : generic(p.o); } catch (e) { Y.diag('ai.render ' + id, e); body = ''; } }
    return '<div class="aip-blk ' + (opt.cls || '') + '" data-aipid="' + esc(id) + '">' + bar(d, id, opt) + (body ? '<div class="aip-out">' + body + '</div>' : '') + '</div>';
  }
  // Blocks drawn outside the screens (pop-ups) are swapped in place when their piece arrives.
  function refreshBlocks(d, id) {
    var els = document.querySelectorAll('[data-aipid]');
    for (var i = 0; i < els.length; i++) { if (els[i].getAttribute('data-aipid') !== id || !CTX[id]) continue; var t = document.createElement('div'); t.innerHTML = block(d, id, CTX[id]); if (t.firstChild) els[i].replaceWith(t.firstChild); }
  }
  function boxFacts(box) {
    if (!box) return '';
    var out = [], q = function (sel) { return Array.prototype.slice.call(box.querySelectorAll(sel)); };
    q('.lgp-head h2, .lgp-head p').forEach(function (e) { out.push(e.textContent.trim()); });
    q('.lgp-nums span').forEach(function (e) { out.push(e.textContent.trim()); });
    q('h4').forEach(function (h) { out.push('[' + h.textContent.trim() + ']'); var n = h.nextElementSibling; while (n && n.tagName !== 'H4') { if (n.querySelectorAll) { var rows = n.querySelectorAll('tr'); if (rows.length) Array.prototype.forEach.call(rows, function (tr) { out.push('- ' + Array.prototype.map.call(tr.children, function (c) { return c.textContent.trim(); }).join(' | ')); }); else if (n.textContent.trim()) out.push('- ' + n.textContent.replace(/\s+/g, ' ').trim()); } n = n.nextElementSibling; } });
    return out.join('\n');
  }
  function hash(t) { var h = 0; t = String(t || ''); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 1000003; return h.toString(36); }
  var GEN = '{ "title": "한 줄 제목", "text": "본문 (문단 사이는 빈 줄)", "points": ["…"] }';

  // ══ 🔬 the analyst after a match (지난 경기 기록 → 분석실) ══
  function analysis(d, r, X) {
    if (!on(d) || !r) return '';
    var id = scId(d, 'analysis.' + String(r.date || '').slice(0, 10) + '.' + hash((r.home || '') + (r.away || '')), r.hs, r['as']);
    return block(d, id, { what: '분석관 총평', go: 'AI 분석관 총평 받기', empty: '숫자 아래에 AI 분석관이 무엇이 승부를 갈랐는지, 다음 경기에 무엇을 바꿀지 써 줄 수 있어요.', cls: 'an-ai',
      build: function () {
        var h = r.mineHome != null ? !!r.mineHome : r.home === d.club, us = +(h ? r.hs : r['as']) || 0, th = +(h ? r['as'] : r.hs) || 0, opp = h ? r.away : r.home;
        var T = ['- 경기: ' + (r.date || '') + ' ' + (h ? '홈' : '원정') + ' vs ' + opp + ' ' + us + '-' + th + ' · ' + (r.comp || '') + (r.stage ? ' ' + r.stage : '')];
        if (r.scorers) T.push('- 득점: ' + r.scorers);
        var ks = { TotalPossession: '점유율 %', TotalShots: '슈팅', ShotsOnTarget: '유효 슈팅', ExpectedGoals: 'xG', PassCompletionPercentage: '패스 성공률 %', ChancesCreated: '만든 기회', Corners: '코너킥', FoulsMade: '파울', TackleCompleted: '태클 성공' };
        var hs = h ? r.hStats : r.aStats, as2 = h ? r.aStats : r.hStats;
        if (hs || as2) T.push('- 팀 기록 (우리 / 상대): ' + Object.keys(ks).filter(function (k) { return (hs && hs[k] != null) || (as2 && as2[k] != null); }).map(function (k) { return ks[k] + ' ' + (hs && hs[k] != null ? hs[k] : '-') + ' / ' + (as2 && as2[k] != null ? as2[k] : '-'); }).join(', '));
        (X && X.F || []).forEach(function (f) { T.push('- 승부 요인(' + ({ good: '좋음', bad: '나쁨', warn: '주의' }[f[0]] || '') + '): ' + f[2] + ' · ' + f[3]); });
        ((X && X.V && X.V.rows) || []).forEach(function (v) { T.push('- 시즌 평균 비교: ' + v.k[1] + ' ' + (+v.me).toFixed(v.k[3]) + ' (평균 ' + (+v.avg).toFixed(v.k[3]) + ')'); });
        if (X && X.P) T.push('- 15분 구간 xG (우리:상대): ' + X.P.map(function (p) { return p.a + '-' + p.b + '분 ' + p.ux.toFixed(2) + ':' + p.tx.toFixed(2); }).join(', '));
        if (X && X.H && X.H.length) T.push('- 지난 맞대결: ' + X.H.map(function (x) { return x.us + '-' + x.th; }).join(', '));
        var men = (h ? r.hMen : r.aMen) || [];
        if (men.length) { T.push('[우리 선수 경기 기록]'); men.slice(0, 16).forEach(function (m) { T.push('- ' + m.name + ' 평점 ' + (m.rating != null ? m.rating : '-') + (m.goals ? ' ' + m.goals + '골' : '') + (m.assists ? ' ' + m.assists + '도움' : '') + (m.shots != null ? ' 슈팅 ' + m.shots : '') + (m.keyPasses ? ' 키패스 ' + m.keyPasses : '') + (m.passes ? ' 패스 ' + (m.passesOk || 0) + '/' + m.passes : '') + (m.tackles ? ' 태클 ' + m.tackles : '') + (m.lost ? ' 볼 뺏김 ' + m.lost : '') + (m.km ? ' ' + m.km + 'km' : '') + (m.yellow ? ' 경고' : '') + (m.red ? ' 퇴장' : '')); }); }
        var nx = (d.next || [])[0]; if (nx) T.push('- 다음 경기: ' + nx.date + ' ' + (nx.home ? '홈' : '원정') + ' vs ' + nx.opp + ' · ' + (nx.comp || ''));
        return { task: '이 팀 전력분석관으로서 방금 끝난 경기를 감독에게 보고해. 무엇이 승부를 갈랐는지 숫자로 짚고, 잘된 점과 고칠 점, 눈에 띈 선수 2~3명(이름과 기록), 다음 경기 전에 할 일을 정리해. 기록에 없는 장면(특정 골 장면 묘사 등)은 지어내지 마. 2~3문단, 짧고 단단하게.' + JSON_ONLY + '{ "title": "한 줄 판정", "grade": "A+|A|B|C|D 중 하나 (경기력 평가)", "text": "보고 본문 (문단 사이는 빈 줄)", "good": ["잘된 점 2~3개"], "fix": ["고칠 점 2~3개"], "next": ["다음 경기 전에 할 일 2~3개"] }', text: T.join('\n') };
      },
      render: function (o) {
        var li = function (xs, cls, ic) { xs = arr(xs).map(str).filter(Boolean).slice(0, 4); return xs.length ? '<div class="aip-col ' + cls + '"><b>' + ic + '</b><ul>' + xs.map(function (t) { return '<li>' + esc(clip(t, 140)) + '</li>'; }).join('') + '</ul></div>' : ''; };
        return '<div class="aip-an-h">' + (o.grade ? '<span class="aip-grade g' + esc(String(o.grade).charAt(0)) + '">' + esc(clip(str(o.grade), 3)) + '</span>' : '') + '<h4>' + esc(clip(str(o.title) || '분석관 총평', 80)) + '</h4></div>'
          + '<div class="aip-cols">' + li(o.good, 'good', '👍 잘된 점') + li(o.fix, 'fix', '🔧 고칠 점') + li(o.next, 'next', '📋 다음 경기 전에') + '</div>'
          + body(paras(o.text).slice(0, 4), 1);
      } });
  }

  // ══ 📰 the pre-match paper's preview article (경기 전날판 2면) ══
  function preview(d, g, P) {
    if (!on(d) || !g || !P) return '';
    var id = 'preview.' + String(g.date || '').slice(0, 10) + '.' + hash(g.opp);
    return block(d, id, { what: 'AI 프리뷰 기사', go: 'AI 기자에게 프리뷰 기사 받기', empty: 'AI 기자가 이 신문의 숫자로 내일 경기 프리뷰 기사와 승부 포인트 3개를 써 줄 수 있어요.', cls: 'np-ai',
      build: function () {
        var T = teamLines(d, { table: false }), o = P.odds;
        T.push('- 다음 경기: ' + g.date + ' ' + (g.home ? '홈' : '원정') + ' vs ' + g.opp + ' · ' + (g.comp || '') + ' · 신문 판: ' + (P.E && P.E.tag || ''));
        if (P.me) T.push('- 우리: ' + P.me.pos + '위 승점 ' + P.me.points + ' (' + P.me.won + '승 ' + P.me.drawn + '무 ' + P.me.lost + '패, ' + P.me.gf + '득 ' + P.me.ga + '실, 최근 ' + (P.me.form || '') + ')');
        if (P.op) T.push('- 상대: ' + P.op.pos + '위 승점 ' + P.op.points + ' (' + P.op.won + '승 ' + P.op.drawn + '무 ' + P.op.lost + '패, ' + P.op.gf + '득 ' + P.op.ga + '실, 최근 ' + (P.op.form || '') + ')');
        if (o) T.push('- 야고비 확률: 승 ' + Math.round(o.win * 100) + '% 무 ' + Math.round(o.draw * 100) + '% 패 ' + Math.round(o.loss * 100) + '% · 예상 스코어 ' + o.score + ' · 예상 xG ' + o.xg.toFixed(2) + ':' + o.xga.toFixed(2));
        (P.meetings || []).forEach(function (m) { T.push('- 이번 시즌 맞대결: ' + m.date + ' ' + (m.home ? '홈' : '원정') + ' ' + m.gf + '-' + m.ga); });
        if (P.star) T.push('- 우리 에이스: ' + P.star.name + ' ' + (P.star.goals || 0) + '골 ' + (P.star.assists || 0) + '도움 평점 ' + (P.star.rating || '-'));
        (P.inForm || []).forEach(function (p) { T.push('- 요즘 폼: ' + p.name + ' 평점 ' + p.rating); });
        (P.hurt || []).forEach(function (x) { T.push('- 부상: ' + x.player + ' ' + (x.what || '') + ' ' + (x.duration || '')); });
        (P.miles || []).forEach(function (m) { T.push('- 걸린 기록: ' + m.p.name + ' ' + m.t); });
        if (P.xi && P.xi.length) T.push('- 예상 선발(' + (P.formation || '') + '): ' + P.xi.map(function (x) { return x.name + '(' + (x.pos || '') + ')'; }).join(', '));
        if (P.oppInfo) { P.oppInfo.strong.forEach(function (x) { T.push('- 상대 강점: ' + x); }); P.oppInfo.weak.forEach(function (x) { T.push('- 상대 약점: ' + x); }); }
        return { task: '스포츠 신문 기자로서 내일 경기 프리뷰 기사를 써. 자료의 숫자로 두 팀 흐름, 승부를 가를 포인트, 주목할 선수를 짚어. 자료에 없는 사실(상대 선수 이름, 감독 발언, 전술 지시)은 지어내지 마. 2~3문단, 신문 문체.' + JSON_ONLY + '{ "title": "기사 제목", "kicker": "제목 위 짧은 머리말", "text": "본문 (문단 사이는 빈 줄)", "keys": ["승부 포인트 3개"], "points": ["주목할 우리 선수 2~3명: \\"선수 이름: 이유\\" 형식"], "call": "기자의 예상 스코어 (예: 2-1)" }', text: T.join('\n') };
      },
      render: function (o) {
        var keys = arr(o.keys).map(str).filter(Boolean).slice(0, 3);
        return (o.kicker ? '<small class="np-aik">' + esc(clip(str(o.kicker), 40)) + '</small>' : '') + '<h3 class="np-aih">' + esc(clip(str(o.title) || '프리뷰', 90)) + (o.call ? ' <em>기자 예상 ' + esc(clip(str(o.call), 7)) + '</em>' : '') + '</h3>'
          + (keys.length ? '<ol class="np-aikeys">' + keys.map(function (t) { return '<li>' + esc(clip(t, 120)) + '</li>'; }).join('') + '</ol>' : '')
          + (arr(o.points).length ? facePoints(d, o.points) : '') + body(paras(o.text).slice(0, 4), 2);
      } });
  }

  // ══ 💬 비서와 대화 v2: free questions through the queue; the question picks the data drawers the coach reads ══
  var VIEWS = { now: '📊 현황', game: '⚽ 경기 중', predict: '🔮 예측', story: '📰 스토리', squad: '👥 스쿼드', youth: '🌱 유소년', training: '🏋️ 훈련', lab: '📊 Data Lab', scout: '🔭 스카우팅', desk: '🧑‍💼 영입 데스크', tactic: '🧠 전술 연구실', market: '💼 이적시장', stats: '📈 기록실', matches: '🗂️ 지난 경기 기록', records: '🏆 기록·수상', ach: '🏅 업적', trophy: '🏆 트로피룸' };
  function n1(v, k) { return v == null || v === '' || !isFinite(+v) ? '-' : (+v).toFixed(k == null ? 1 : k); }
  var DRAWERS = [
    ['squad', '선수단', /선수|누구|폼|평점|사기|컨디션|체력|계약|주전|후보|벤치|로테|포지션|공격수|수비수|미드|골키퍼|키퍼|에이스|부진|잘하|못하|기용|선발|교체|훈련|능력|성장|팔|방출/, function (d) {
      var L = ['[선수단 전체] 이름 | 포지션 | 나이 | 출전(선발) | 골 | 도움 | 평점 | 사기 | 계약 끝 | 주급 | 부상'];
      sq(d).forEach(function (p) { L.push('- ' + p.name + ' | ' + (Y.posName(p.pos) || p.pos || '') + ' | ' + (p.age || '') + ' | ' + (p.apps || 0) + '(' + (p.starts || 0) + ') | ' + (p.goals || 0) + ' | ' + (p.assists || 0) + ' | ' + n1(p.rating, 2) + ' | ' + (p.morale || '-') + ' | ' + (p.contract || '-') + ' | ' + (p.wageText || p.wage || '-') + (p.injured ? ' | 부상' : '')); });
      return L;
    }],
    ['attrs', '선수 능력치', /능력치|스탯|속도|패스|슈팅|기술|피지컬|키|헤더|드리블|성장|잠재|어떤 선수|장단점|강점|약점/, function (d, q) {
      var hit = sq(d).filter(function (p) { return q.indexOf(L(p.name)) >= 0 || q.indexOf(Y.cleanName(p.name)) >= 0; }).slice(0, 4);
      if (!hit.length) return [];
      return ['[보이는 능력치 (1~20)]'].concat(hit.map(function (p) { var a = p.attrs || {}; return '- ' + p.name + ': ' + Object.keys(a).slice(0, 40).map(function (k) { return k + ' ' + a[k]; }).join(', '); }));
    }],
    ['table', '순위표', /순위|우승|강등|승격|플레이오프|몇 위|승점|리그|경쟁|목표|가능|시즌/, function (d) {
      var s = d.status || {}, L = ['[리그 순위표] ' + (d.division || '') + ' · 남은 경기 ' + (s.remaining != null ? s.remaining : '-') + (d.leagueObjective ? ' · 이사회 목표: ' + d.leagueObjective : '')];
      (d.table || []).forEach(function (r) { L.push('- ' + r.pos + '위 ' + r.team + (r.mine ? ' (우리)' : '') + ' ' + r.played + '경기 ' + r.won + '승 ' + r.drawn + '무 ' + r.lost + '패 ' + r.gf + '득 ' + r.ga + '실 승점 ' + r.points + ' 최근 ' + (r.form || '') + (r.zone ? ' [' + r.zone + ']' : '')); });
      return L;
    }],
    ['fixtures', '일정', /다음|일정|경기|상대|맞대결|언제|며칠|원정|홈|컵|대회/, function (d) {
      var L = ['[다음 경기들]'];
      (d.next || []).slice(0, 6).forEach(function (g) { var o = (d.table || []).filter(function (r) { return r.team === g.opp; })[0]; L.push('- ' + g.date + ' ' + (g.home ? '홈' : '원정') + ' vs ' + g.opp + ' (' + (g.comp || '') + ')' + (o ? ' 상대 ' + o.pos + '위 승점 ' + o.points + ' 최근 ' + (o.form || '') + ' ' + o.gf + '득 ' + o.ga + '실' : '') + ((g.meetings || []).length ? ' 이번 시즌 맞대결 ' + g.meetings.map(function (m) { return (m.home ? '홈 ' : '원정 ') + m.gf + '-' + m.ga; }).join(', ') : '')); });
      try { var g0 = (d.next || [])[0], o0 = g0 && Y.matchOdds(Y.strengths(d), Y.myTeamName(d), g0.opp, g0.home); if (o0) L.push('- 다음 경기 야고비 확률: 승 ' + Math.round(o0.win * 100) + '% 무 ' + Math.round(o0.draw * 100) + '% 패 ' + Math.round(o0.loss * 100) + '%, 예상 스코어 ' + o0.score); } catch (e) { }
      return L;
    }],
    ['matches', '지난 경기', /지난|어제|저번|경기력|xG|슈팅|점유|분석|왜 졌|왜 이겼|패배|승리|실점|득점|골/, function (d) {
      var L = ['[최근 경기 기록 (야고비 기록실)]'], list = []; try { list = (Y.mcStore(d).list || []).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); }).slice(0, 5); } catch (e) { }
      list.forEach(function (r) {
        var h = r.mineHome != null ? !!r.mineHome : r.home === d.club, S1 = (h ? r.hStats : r.aStats) || {}, S2 = (h ? r.aStats : r.hStats) || {}, men = ((h ? r.hMen : r.aMen) || []).slice().sort(function (a, b) { return (+b.rating || 0) - (+a.rating || 0); });
        L.push('- ' + r.date + ' ' + (h ? '홈' : '원정') + ' vs ' + (h ? r.away : r.home) + ' ' + (h ? r.hs : r['as']) + '-' + (h ? r['as'] : r.hs) + (S1.ExpectedGoals != null ? ' xG ' + S1.ExpectedGoals + ':' + (S2.ExpectedGoals != null ? S2.ExpectedGoals : '-') : '') + (S1.TotalPossession != null ? ' 점유 ' + S1.TotalPossession + '%' : '') + (S1.TotalShots != null ? ' 슈팅 ' + S1.TotalShots + ':' + (S2.TotalShots || '-') : '') + (r.scorers ? ' 득점 ' + r.scorers : '') + (men.length ? ' · 평점 상위 ' + men.slice(0, 3).map(function (m) { return m.name + ' ' + m.rating; }).join(', ') + ' · 하위 ' + men.slice(-2).map(function (m) { return m.name + ' ' + m.rating; }).join(', ') : ''));
      });
      if (!list.length) (d.recent || []).slice(0, 6).forEach(function (m) { L.push('- ' + m.date + ' ' + (m.home ? '홈' : '원정') + ' vs ' + m.opp + ' ' + m.gf + '-' + m.ga); });
      return L;
    }],
    ['live', '지금 경기', /지금|현재|교체|전술|하프|후반|전반|레드|퇴장|경고|어떻게 해|바꿔/, function (d) {
      var m = d.liveMatch && d.liveMatch.match; if (!m || !m.live) return [];
      var h = m.mineHome != null ? !!m.mineHome : m.home === d.club, S1 = (h ? m.hStats : m.aStats) || {}, S2 = (h ? m.aStats : m.hStats) || {};
      var L = ['[지금 진행 중인 경기] ' + (m.time || '') + ' ' + (h ? '홈' : '원정') + ' vs ' + (h ? m.away : m.home) + ' ' + (h ? m.hs : m['as']) + '-' + (h ? m['as'] : m.hs) + ' · 팀 기록(우리/상대): ' + Object.keys(S1).map(function (k) { return k + ' ' + S1[k] + '/' + (S2[k] != null ? S2[k] : '-'); }).join(', ')];
      ((h ? m.hMen : m.aMen) || []).forEach(function (x) { L.push('- 우리 ' + x.name + ' 평점 ' + (x.rating != null ? x.rating : '-') + (x.cond != null ? ' 체력 ' + x.cond + '%' : '') + (x.goals ? ' ' + x.goals + '골' : '') + (x.yellow ? ' 경고' : '') + (x.red ? ' 퇴장' : '')); });
      // ht-ai-v1 (버밍엄 셰필드전 0-3: 하프타임 체크 '한 단계 공격적으로' vs 비서 채팅 '균형형으로'): the chat gets the same advice the screen shows
      try { var HC = Y.mods.htcheck && Y.mods.htcheck.build ? Y.mods.htcheck.build(d, m, h) : null; if (HC && HC.tips && HC.tips.length) { L.push('[야고비 화면의 하프타임 전술 체크 조언 · 이것과 반대 방향으로 말하지 말 것]'); HC.tips.forEach(function (x) { L.push('- ' + x.h + ': ' + x.p); }); } } catch (e) { }
      return L;
    }],
    ['market', '이적·예산', /이적|영입|예산|돈|주급|재정|팔|매각|임대|스카우트|후보|보강|계약/, function (d) {
      var m = d.market || {}, L = ['[이적·재정] 남은 이적 예산 ' + (m.transferBudget || '-') + ' · 주급 ' + (m.wages || '-') + ' / 예산 ' + (m.wageBudget || '-') + ' · 남은 주급 여유 ' + (m.wageLeft || '-') + ' · 이번 시즌 들어온 선수 ' + (m.arrivals || []).length + '명 나간 선수 ' + (m.departures || []).length + '명'];
      var sc = Array.isArray(d.scouting) ? d.scouting : [];
      sc.slice(0, 12).forEach(function (p) { L.push('- 영입 후보: ' + p.name + ' (' + (p.group || p.pos || '') + ', ' + (p.age || '') + '세, ' + (p.club || '') + ') ' + (p.apps || 0) + '경기 ' + (p.goals || 0) + '골 평점 ' + n1(p.rating, 2) + ' 몸값 ' + (p.valueMin || '?') + '~' + (p.valueMax || '?') + ' 주급 ' + (p.wageText || '-') + ' 계약 ' + (p.contract || '-')); });
      return L;
    }],
    ['youth', '유소년', /유소년|유스|어린|신인|U21|U18|인테이크|유망주|데뷔/, function (d) {
      var y = d.youth || {}, L = ['[유소년] ' + (y.previewTitle || '') + ' · 인테이크까지 ' + (y.intakeDays != null ? y.intakeDays + '일' : '-')];
      (y.players || []).slice(0, 12).forEach(function (p) { L.push('- ' + p.name + ' (' + (p.group || p.pos || '') + ', ' + (p.age || '') + '세) ' + (p.apps || 0) + '경기 ' + (p.goals || 0) + '골 평점 ' + n1(p.rating, 2) + (p.team ? ' ' + p.team : '')); });
      return L;
    }],
    ['people', '분위기·부상', /분위기|사기|불만|약속|라커|부상|다친|아픈|면담|칭찬/, function (d) {
      var L = ['[라커룸·부상]'];
      (d.injuries || []).forEach(function (i) { L.push('- 부상: ' + i.player + ' ' + (i.what || '') + ' ' + (i.duration || '')); });
      (d.issues || []).forEach(function (i) { L.push('- 불만: ' + (i.player || '') + ' ' + (i.text || '')); });
      (d.promises || []).forEach(function (p) { L.push('- 약속: ' + (p.player || '') + ' ' + (p.title || '') + (p.daysLeft != null ? ' ' + p.daysLeft + '일 남음' : '')); });
      return L;
    }]
  ];
  function chatPick(q) {
    var on2 = DRAWERS.filter(function (x) { return x[2].test(q); }).map(function (x) { return x[0]; });
    ['squad', 'fixtures'].forEach(function (k) { if (on2.indexOf(k) < 0) on2.push(k); }); // the coach always knows his players and the next games
    return on2;
  }
  // look-v1 (jacob 12-24 "1"): a question about results or records first gets a short plan from the AI ("which records do you
  // need"), 야고비 counts them itself (mod-recq.js), and the answer is written from those lines. Other questions stay one request.
  var LOOK = {}, LOOKQ = /기록|통계|비교|(못 ?)?이긴 (경기|날|때)|(진|비긴|못 이긴) (경기|날|때)|승률|차이|(몇|최근|첫|처음) ?\d* ?(경기|골|점|승|번|분)|없(을|었을|이) ?(때|뛴|이긴)?|있(을|었을) ?때|같이 (뛰|나|선발)|함께 (뛰|나|선발)|나란히|선제|먼저 (넣|실점|골)|(전반|후반|막판|마지막 \d+ ?분).{0,12}(골|실점|득점|어때|약|강)|(홈|원정)(에서|이랑|과|경기).{0,16}(어때|약|강|성적|승|졌|이겼|못)|지난 ?시즌|작년|시즌 ?초|상대로|맞대결|상대 ?전적|교체로|역전|한 골 차|연승|연패|무실점|나아졌|늘었|줄었/;
  function look(d, id, q, hist, who, extra) {
    if (!can(d) || !LOOKQ.test(q)) return false;
    LOOK[id] = { q: q, hist: hist, who: who, extra: extra };
    Y.loadMod('recq', function () {
      var j = LOOK[id], R = Y.mods.recq; if (!j) return;
      if (!R || !R.rows(d).length) { delete LOOK[id]; answer(d, id, q, hist, who, extra); return; }
      ask(d, 'look.' + id.slice(5), '감독의 마지막 질문에 답하려면 어떤 경기 기록을 세어 봐야 하는지만 정해. 답은 쓰지 말고 숫자도 세지 마(야고비가 세서 돌려줘). 비교하는 질문이면 비교할 두 쪽을 각각 하나씩, 아니면 하나만. 최대 3개. 아래 조건으로 셀 수 없거나 경기 기록이 필요 없는 질문이면 queries를 빈 배열로. 이름은 자료의 철자 그대로 써.\n출력은 JSON 하나만.\n{ "queries": [' + R.shape(d).replace(/\n/, '] }\n'),
        '[지난 대화]\n' + (hist || '(없음)') + '\n[오늘] ' + d.gameDate + '\n[우리 선수] ' + sq(d).map(function (p) { return p.name; }).join(', ') + '\n[상대 팀] ' + R.rows(d).map(function (x) { return x.opp; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(', ') + '\n[감독의 질문]\n' + q, '비서가 볼 기록 고르기');
      try { Y.ccDraw(); } catch (e) { }
    });
    return true;
  }
  LABEL.look = '비서가 볼 기록 고르기';
  ONDONE.look = function (d, lid, o) {
    var id = 'chat.' + lid.slice(5), j = LOOK[id], R = Y.mods.recq; if (!j) return; delete LOOK[id];
    var got = arr(o.queries).slice(0, 3).map(function (q) { try { return R.run(d, q); } catch (e) { Y.diag('ai.look', e); return null; } }).filter(Boolean);
    if (got.length) R.keep(d, id, got);
    answer(d, id, j.q, j.hist, j.who, j.extra, got.length ? got.map(function (g) { return R.lines(g).join('\n').slice(0, 2400); }).join('\n') : '');
    try { Y.ccDraw(); } catch (e) { }
  };
  function chat(d, id, q, hist, who, extra, shot) {
    if (!on(d)) return false;
    if (shot) return answer(d, id, q, hist, who, extra, '', shot);
    return look(d, id, q, hist, who, extra) || answer(d, id, q, hist, who, extra);
  }
  // The meeting before this match (mod-prebrief.js): the chat must not contradict what was agreed there.
  function weekText(d) {
    var g = (d.next || [])[0], p = g && get(d, weekId(g)); if (!p) return '';
    return '[감독과 본 경기 전 회의 · ' + g.opp + '전] ' + ['top', 'opp', 'xi', 'train', 'market'].map(function (k) { return str(p.o[k]); }).filter(Boolean).join(' ') + '\n';
  }
  function weekId(g) { return 'week.' + String(g.date || '').replace(/\D/g, '') + '.' + hash(g.opp || ''); }
  function answer(d, id, q, hist, who, extra, found, shot) {
    var keys = chatPick(q), parts = [], used = [];
    DRAWERS.forEach(function (x) { if (keys.indexOf(x[0]) < 0) return; var L2 = []; try { L2 = x[3](d, q) || []; } catch (e) { L2 = []; } if (L2.length > 1 || (L2.length && x[0] === 'live')) { parts.push(L2.join('\n')); used.push(x[1]); } });
    if (memo(d, 1)) used.push('시즌 수첩');
    if (found) used.unshift('세어 본 경기 기록');
    var text = '[비서] 이름: ' + who.name + ' · 말투: ' + who.tone + '\n[지난 대화]\n' + (hist || '(없음)') + '\n' + (found ? '[찾은 기록 (야고비가 전부 센 것)]\n' + found + '\n' : '') + weekText(d) + (memo(d, 14) ? memo(d, 14) + '\n' : '') + (extra ? '[더 아는 것]\n' + extra + '\n' : '') + parts.join('\n') + '\n[감독의 질문]\n' + q;
    if (text.length > 11400) text = text.slice(0, 11000) + '\n…(자료가 길어 뒤는 줄였어요)\n[감독의 질문]\n' + q;
    var task = '너는 감독의 전속 비서이자 오른팔이야(구단 스태프가 아니라 감독을 따라 클럽을 옮겨 다니는 개인 비서). 감독이 사무실에서 말을 걸었어. [지난 대화]를 이어서 마지막 질문에 비서로서 직접 대답해. 자료의 이름과 숫자를 근거로 구체적으로 짚고, 의견을 물으면 분명하게 네 의견을 말해. 자료에 없는 건 모른다고 하고 지어내지 마. [비서]의 말투를 끝까지 지켜. 감독 생각이 자료와 안 맞으면 근거를 들어 정중하게 반대해도 돼(무조건 맞장구치지 마). [비서가 기억하는 것]이 있으면 지켜. 감독이 앞으로 기억해 달라고 하거나 방침을 정하면 remember에 한 줄로 적어. 감독이 영입 보드 추가·선수 비교·화면 열기를 부탁하면 actions에 넣어(실제 실행은 감독이 버튼을 눌러야 돼). 대답은 2~6문장(필요하면 짧은 목록). 선수·팀 이름은 자료에 적힌 철자 그대로 써.'
      + JSON_ONLY + '{ "text": "비서의 대답 (문단 사이는 빈 줄)", "points": ["바로 할 일이 있으면 1~3개, 없으면 빈 배열"], "players": ["대답에 나온 우리 선수 이름 (자료 철자 그대로)"], "teams": ["대답에 나온 팀 이름"], "follow": ["감독이 이어서 물어볼 만한 짧은 질문 2~3개"], "open": "관련 화면 하나: ' + Object.keys(VIEWS).join('|') + ' 또는 빈 문자열", "remember": "기억할 방침 한 줄 또는 빈 문자열", "actions": [{ "do": "shortlist|compare", "names": ["선수 이름"] }], "mood": "좋음|보통|걱정 (비서의 기분)" }';
    if (found) task = task.replace('대답은 2~6문장', '[찾은 기록]이 있으면 그 숫자를 근거로 첫 문장에서 바로 결론을 말하고, 그 숫자를 만든 이유까지 짚어. 숫자는 적힌 그대로 쓰고 새로 계산하지 마. 표는 화면에 따로 나오니 숫자를 줄줄이 옮기지 마. 경기 수가 적거나 조건이 달라서 단정하기 어려우면 그렇게 말해. 대답은 2~6문장');
    if (shot) {   // shot-v1: a pasted FM screen
      used.unshift('붙여 넣은 화면');
      task = task.replace('대답은 2~6문장', '감독이 FM 화면을 찍어 함께 보냈어. 그림에 또렷이 보이는 글자와 숫자만 읽고, 흐리거나 안 보이는 값은 빼. 읽은 값은 read에 그대로 적고 대답도 그 값으로 해. 우리 선수와 견줄 만하면 vs에 우리 선수 이름 하나를 적어. 대답은 2~6문장')
        .replace('"mood":', '"read": { "name": "화면 속 선수나 팀 이름", "values": [{ "k": "능력치면 FM 영어 이름 붙여쓰기 (Pace, Acceleration, WorkRate…), 아니면 빈 문자열", "name": "화면에 적힌 이름", "v": "값" }] }, "vs": "견줄 우리 선수 이름 또는 빈 문자열", "mood":');
    }
    ask(d, id, task, text, '비서 대답', null, shot);
    CHATSRC[id] = used;
    return true;
  }
  function chatActs(o) { return arr(o && o.actions).filter(function (a) { return a && (a.do === 'shortlist' || a.do === 'compare') && arr(a.names).length; }).map(function (a) { return { do: a.do, names: arr(a.names).map(str).filter(Boolean).slice(0, 4) }; }).slice(0, 2); }
  // Runs a request the coach wrote down, when the manager presses its button: Yagobi's own boards only, never the game.
  function chatDo(d, o, k) {
    var a = chatActs(o)[k]; if (!a) return;
    var M = null; try { M = Y.scModel(d); } catch (e) { M = null; }
    var all = M ? (M.all || M.pool || M.list || []) : [];
    var find = function (n) { return all.filter(function (x) { var nm = x.name || (x.pl && x.pl.name) || ''; return nm === n || Y.cleanName(nm) === Y.cleanName(n) || L(nm) === L(n); })[0]; };
    var hits = a.names.map(find).filter(Boolean), miss = a.names.filter(function (n) { return !find(n); });
    if (a.do === 'shortlist') {
      if (!hits.length) { Y.toast('📋', '영입 후보에서 못 찾았어요', miss.join(', ') + ' · 스카우팅 목록에 있는 선수만 넣을 수 있어요.'); return; }
      var St = Y.scStore(d); hits.forEach(function (x) { if (!St.board[x.key]) St.board[x.key] = { st: 'scout', pr: 1, name: x.name || (x.pl && x.pl.name) || '', t: d.gameDate }; }); Y.scSave(d, St);
      try { Y.state.scS = St; Y.state.scM = null; } catch (e) { }
      Y.toast('📋', '영입 보드에 넣었어요', hits.map(function (x) { return L(x.name || x.pl.name); }).join(', ') + ' → 스카우팅 단계' + (miss.length ? ' · 못 찾음: ' + miss.join(', ') : ''));
    } else {
      if (hits.length < 1) { Y.toast('⚖️', '비교할 선수를 못 찾았어요', miss.join(', ')); return; }
      Y.state.scCmp = hits.map(function (x) { return x.key; }).slice(0, 4); Y.state.scTab = 'cmp';
      var ov = document.querySelector('.cc-ov'); if (ov) ov.remove();
      Y.go('scout');
    }
  }
  var CHATSRC = {};
  ONDONE.chat = function () { try { Y.ccSync && Y.ccSync(); } catch (e) { } };
  function chatState(id) {
    var lk = 'look.' + String(id).slice(5);
    if (LOOK[id]) return writing(lk) || BUSY === 'piece:' + lk || !Y.mods.recq ? 'look' : queuedAt(lk) >= 0 ? 'queued' : '';
    return writing(id) || BUSY === 'piece:' + id ? 'writing' : queuedAt(id) >= 0 ? 'queued' : '';
  }
  // The answer bubble: player/team names become links, faces for the players named, follow-up questions and the screen to open.
  function chatHtml(d, o, id) {
    if (!o) return '';
    var S = sq(d), T = (d.table || []).map(function (r) { return r.team; }), nx = (d.next || [])[0];
    var pl = arr(o.players).map(str).map(function (n) { return S.filter(function (p) { return p.name === n || Y.cleanName(p.name) === Y.cleanName(n) || L(p.name) === L(n); })[0]; }).filter(Boolean);
    S.forEach(function (p) { if (pl.indexOf(p) < 0 && String(o.text || '').indexOf(p.name) >= 0) pl.push(p); });
    var link = function (t) {
      var h = esc(t), marks = [];
      pl.forEach(function (p) { [p.name, L(p.name)].forEach(function (nm) { if (nm && nm.length > 2 && h.indexOf(esc(nm)) >= 0 && marks.indexOf(nm) < 0) { marks.push(nm); h = h.split(esc(nm)).join('\u0001' + marks.length + '\u0002'); } }); });
      h = h.replace(/\u0001(\d+)\u0002/g, function (_, k) { var nm = marks[+k - 1], p = pl.filter(function (x) { return x.name === nm || L(x.name) === nm; })[0]; return '<a class="cc-ln" data-pid="' + esc(p ? p.name : nm) + '">' + esc(nm) + '</a>'; });
      T.forEach(function (tm) { if (tm && tm.length > 1 && h.indexOf(esc(tm)) >= 0 && tm !== d.club) h = h.split(esc(tm)).join('<a class="cc-ln tm" data-ccteam="' + esc(tm) + '">' + esc(tm) + '</a>'); });
      return h;
    };
    var ps = paras(o.text), pts = arr(o.points).map(str).filter(Boolean).slice(0, 3), fol = arr(o.follow).map(str).filter(Boolean).slice(0, 3), op = VIEWS[str(o.open)] ? str(o.open) : '';
    var src = CHATSRC[id] || [], acts = chatActs(o);
    var seen = Y.mods.recq ? Y.mods.recq.shown(d, id) : '';
    if (!Y.mods.recq && Y.loadJson(Y.careerKey(d, 'aipc.look'), null)) Y.loadMod('recq', function () { try { Y.ccDraw(); } catch (e) { } });
    if (o.read) { if (Y.mods.shot) seen += Y.mods.shot.seen(d, o, id); else Y.loadMod('shot', function () { try { Y.ccDraw(); } catch (e) { } }); }
    return ps.map(function (t) { return '<p>' + link(t) + '</p>'; }).join('') + seen
      + (pts.length ? '<ul class="cc-pts">' + pts.map(function (t) { return '<li>' + link(t) + '</li>'; }).join('') + '</ul>' : '')
      + (pl.length ? '<div class="cc-faces">' + pl.slice(0, 6).map(function (p) { return '<span data-pid="' + esc(p.name) + '" title="' + esc(Y.cleanName(p.name) + ' · ' + (p.pos || '') + ' · ' + (p.apps || 0) + '경기 ' + (p.goals || 0) + '골 · 평점 ' + n1(p.rating, 2)) + '">' + Y.faceHtml(p.id, p.name, 'face xs', 'me') + '<b>' + esc(L(p.name)) + '</b><i>' + n1(p.rating, 1) + '</i></span>'; }).join('') + '</div>' : '')
      + (fol.length || op ? '<div class="cc-next">' + (op ? '<button type="button" class="cc-go" data-ccgo="' + op + '">' + VIEWS[op] + ' 열기 ›</button>' : '') + fol.map(function (t) { return '<button type="button" class="cc-fq" data-ccq="' + esc(clip(t, 80)) + '">' + esc(clip(t, 60)) + '</button>'; }).join('') + '</div>' : '')
      + (acts.length ? '<div class="cc-acts">' + acts.map(function (a, k) { return '<button type="button" class="cc-act" data-ccact="' + esc(id) + '|' + k + '">' + (a.do === 'compare' ? '⚖️ 비교하기: ' : '📋 영입 보드에 넣기: ') + esc(a.names.map(function (n) { return L(n); }).join(', ')) + '</button>'; }).join('') + '</div>' : '')
      + (str(o.remember) ? '<small class="cc-memo">📌 기억해 둘게요: ' + esc(clip(str(o.remember), 120)) + '</small>' : '')
      + (src.length ? '<small class="cc-src">🔎 참고: ' + esc(src.join(' · ')) + '</small>' : '');
  }

  // ══ 📚 a chapter of the career book (one per season) ══
  function bookChapter(d, r) {
    if (!on(d) || !r || !r.x) return '';
    var id = 'book.' + String(r.x.season || '').replace(/[^\d]/g, '') + '.' + hash(r.x.club || '');
    var p = get(d, id);
    CTX[id] = { what: '이 장의 이야기', go: 'AI 작가에게 이 장 맡기기', tip: 'AI 작가가 이 시즌을 책의 한 장처럼 써요.', build: function () {
      var c = r.c || {}, T = ['- 시즌: ' + r.x.season + ' · 구단 ' + (r.x.club || '') + (r.div ? ' · ' + r.div : '') + (r.cur ? ' · 아직 진행 중인 시즌' : '')];
      if (r.pos) T.push('- 순위: ' + r.pos + '위' + (r.teams ? ' / ' + r.teams + '팀' : '') + (r.cur ? ' (지금)' : ' (최종)'));
      if (r.w != null) T.push('- 리그 성적: ' + r.w + '승 ' + (r.dr || 0) + '무 ' + (r.l || 0) + '패' + (r.gf != null ? ', 득점 ' + r.gf + ' 실점 ' + (r.ga || 0) : '') + (r.pts != null ? ', 승점 ' + r.pts : ''));
      if (r.cs && r.cs.outcome) T.push('- 결과: ' + r.cs.outcome);
      if (r.tro.length) T.push('- 트로피: ' + r.tro.join(', '));
      if (c.top) T.push('- 득점 1위: ' + c.top.n + ' ' + c.top.g + '골');
      if (c.mvp) T.push('- 시즌 MVP: ' + c.mvp.n);
      if (c.buy) T.push('- 최고의 영입: ' + c.buy.n + (c.buy.fee ? ' (' + c.buy.fee + ')' : ''));
      (c.aw || []).slice(0, 2).forEach(function (a) { T.push('- 감독상: ' + a); });
      if (r.h) T.push('- 한 줄 요약: ' + r.h[1]);
      return { task: '감독 커리어를 담은 책의 한 장을 써. 이 시즌 하나만. 3인칭 논픽션 책처럼(“그해 여름, 감독은 …”), 담담하지만 읽고 싶게. 자료에 있는 순위·선수·트로피만 쓰고 없는 경기 장면은 지어내지 마. 2문단, 합쳐서 250~400자.' + JSON_ONLY + '{ "title": "장 제목", "text": "본문 2문단 (문단 사이는 빈 줄)", "line": "책 여백에 적힌 한 줄 인용" }', text: T.join('\n') };
    } };
    var bar0 = bar(d, id, { what: '이 장의 이야기', cls: 'mini', go: 'AI 작가', empty: 'AI 작가가 이 시즌을 한 장으로 써 줄 수 있어요.' });
    if (!p) return { story: '', bar: bar0 };
    var o = p.o;
    return { story: (o.title ? '<b class="bk-ait">' + esc(clip(str(o.title), 50)) + aiTag() + '</b>' : '') + paras(o.text).slice(0, 3).map(function (t) { return '<span class="bk-aip">' + esc(t) + '</span>'; }).join('') + (o.line ? '<em class="bk-ail">“' + esc(clip(str(o.line), 90)) + '”</em>' : ''), bar: bar0 };
  }

  // ══ 🗺️ the war-room memo (이적 작전실) ══
  function warroom(d, X) {
    if (!on(d)) return '';
    var L = X && X.L, id = 'warroom.' + (L && L.w ? hash(L.w.name + L.w.to) : 'off') + '.' + String(d.gameDate || '').slice(0, 7);
    return block(d, id, { what: '단장 보좌 메모', go: 'AI 단장 보좌에게 메모 받기', empty: 'AI 단장 보좌가 예산 · 급한 자리 · 영입 보드를 보고 이번 이적시장 작전을 써 줄 수 있어요.', cls: 'wr-ai',
      build: function () {
        var T = teamLines(d, { table: false }), mk = d.market || {};
        if (L && L.w) T.push('- 이적시장: ' + (L.w.name || '') + ' · 마감 ' + (L.w.to || '') + (L.days != null ? ' (D-' + L.days + ')' : ''));
        T.push('- 남은 이적 예산 ' + (mk.transferBudget || '-') + ' · 주급 여유 ' + (mk.wageLeft || '-') + '/주');
        (X && X.needs || []).forEach(function (n) { T.push('- 약한 자리: ' + n.pos + ' (' + n.lv + ')' + (n.top.length ? ' · 후보 ' + n.top.join(', ') : '')); });
        (X && X.board || []).forEach(function (b) { T.push('- 영입 보드: ' + b); });
        T.push('[주요 선수]'); T = T.concat(topMen(d, 10));
        var con = sq(d).filter(function (p) { var m = months(d, p.contract); return m != null && m >= 0 && m <= 12; }).slice(0, 5);
        if (con.length) T.push('- 계약 1년 이내: ' + con.map(function (p) { return p.name + ' (' + p.age + '세, ' + p.contract + ')'; }).join(', '));
        var low = sq(d).filter(function (p) { return (p.minutes || 0) < 200 && p.age >= 23; }).slice(0, 4);
        if (low.length) T.push('- 거의 못 뛴 23세 이상: ' + low.map(function (p) { return p.name; }).join(', '));
        return { task: '이 팀 단장 보좌로서 감독에게 이적시장 작전 메모를 써. 예산과 주급 여유 안에서 무엇을 먼저 사고 무엇을 팔지, 영입 보드 후보 중 누구를 서두를지, 계약 문제는 어떻게 할지. 숫자를 짚고 우선순위를 분명하게. 몸값·이적료를 지어내지 마.' + JSON_ONLY + '{ "title": "메모 제목", "text": "메모 본문 2문단 (문단 사이는 빈 줄)", "buy": ["살 것: 자리와 이유"], "sell": ["정리할 것: 이름과 이유"], "watch": ["놓치지 말 것"] }', text: T.join('\n') };
      },
      render: function (o) {
        var li = function (xs, cls, ic) { xs = arr(xs).map(str).filter(Boolean).slice(0, 4); return xs.length ? '<div class="aip-col ' + cls + '"><b>' + ic + '</b><ul>' + xs.map(function (t) { return '<li>' + esc(clip(t, 140)) + '</li>'; }).join('') + '</ul></div>' : ''; };
        return '<h4>' + esc(clip(str(o.title) || '작전 메모', 80)) + '</h4>'
          + '<div class="aip-cols">' + li(o.buy, 'good', '🛒 살 것') + li(o.sell, 'fix', '📤 정리할 것') + li(o.watch, 'next', '👀 놓치지 말 것') + '</div>'
          + body(paras(o.text).slice(0, 3), 1);
      } });
  }

  // ══ 🫂 the dressing-room report (라커룸 분위기 지도) ══
  function mood(d, B, S) {
    if (!on(d) || !B) return '';
    var id = 'mood.' + String(d.gameDate || '').slice(0, 10).replace(/-\d\d$/, '') + '.' + (Math.floor(+String(d.gameDate || '').slice(8, 10) / 8));
    return block(d, id, { what: '라커룸 보고', go: Y.coachName() + '에게 라커룸 보고 받기', empty: '비서가 선수단 분위기를 보고 누구와 언제 이야기할지 보고할 수 있어요.', cls: 'rm-ai',
      build: function () {
        var LV = ['아주 나쁨', '나쁨', '보통', '좋음', '아주 좋음', '최고'];
        var T = teamLines(d, { table: false });
        if (B.avg != null) T.push('- 선수단 평균 사기: ' + B.avg.toFixed(1) + ' / 5' + (B.prevAvg != null ? ' (지난주 ' + B.prevAvg.toFixed(1) + ')' : ''));
        B.list.filter(function (x) { return x.lv != null; }).sort(function (a, b) { return a.lv - b.lv; }).slice(0, 14).forEach(function (x) {
          T.push('- ' + x.p.name + ' (' + (Y.posName(x.p.pos) || x.p.pos || '') + ', ' + x.p.age + '세): 사기 ' + (x.p.morale || LV[x.lv] || x.lv) + ' · 출전 비중 ' + Math.round(x.share * 100) + '%' + (x.dl ? ' · 지난주보다 ' + (x.dl > 0 ? '+' : '') + x.dl : '') + (x.iss ? ' · 불만: ' + (x.iss.text || '') + (x.iss.agree ? ' (동조 ' + x.iss.agree + '명)' : '') : '') + (x.pr ? ' · 약속: ' + (x.pr.title || '') + (x.pr.daysLeft != null ? ' ' + x.pr.daysLeft + '일 남음' : '') : '') + (x.mo != null && x.mo <= 12 ? ' · 계약 ' + x.mo + '개월' : '') + (x.inj ? ' · 부상' : ''));
        });
        (S || []).forEach(function (s) { T.push('- 신호: ' + String(s[2]).replace(/<[^>]+>/g, '') + ' — ' + s[3]); });
        var nx = (d.next || [])[0]; if (nx) T.push('- 다음 경기: ' + nx.date + ' vs ' + nx.opp);
        return { task: '너는 이 팀의 비서 ' + Y.coachName() + '이야. 감독에게 라커룸 분위기를 보고해. 지금 공기가 어떤지, 먼저 챙길 선수와 이유, 감독이 할 일(면담·칭찬·출전 기회·재계약 이야기 같은 것)을 구체적으로. 사람 냄새 나게, 하지만 자료에 없는 사건은 지어내지 마.' + JSON_ONLY + '{ "title": "한 줄 보고", "text": "보고 2문단 (문단 사이는 빈 줄)", "points": ["선수 이름: 할 일" 3~5개] }', text: T.join('\n') };
      } });
  }

  // ══ 🏛️ a legend's story and a departed player's news (레전드관) ══
  function legendStory(d, info) {
    if (!on(d) || !info || !info.name) return '';
    var id = 'legend.' + hash(info.name + (info.club || ''));
    return block(d, id, { what: '선수 이야기', go: 'AI가 이 선수 이야기 쓰기', empty: 'AI가 이 선수가 우리 팀에서 보낸 시간을 짧은 이야기로 써 줄 수 있어요.', cls: 'lg-ai',
      build: function () { if (!info.facts && info.box) info.facts = boxFacts(info.box); return { task: '구단 박물관의 선수 소개 글을 써. 이 선수가 우리 팀에서 어떤 존재였는지, 기록(경기·골·도움·평점·시즌)으로 뒷받침해서. ' + (info.gone ? '지금은 팀을 떠났으니 마지막에 근황(자료에 있을 때만) 한 줄.' : '') + ' 자료에 없는 장면은 지어내지 마. 2문단, 250~400자.' + JSON_ONLY + '{ "title": "선수에게 붙일 별명이나 제목", "text": "본문 2문단 (문단 사이는 빈 줄)", "points": ["기억할 숫자나 순간 2~3개"] }', text: String(info.facts || '').slice(0, 6000) }; } });
  }

  // ══ 🔎 search in words (키워드로 찾기) ══
  var SEARCH_WAIT = null;
  function searchBox(d) {
    if (!on(d)) return '';
    var q = SEARCH_WAIT ? (Y.state.aiSearchText || '') : (Y.state.aiSearchText || ''), busy = SEARCH_WAIT && (writing(SEARCH_WAIT) || queuedAt(SEARCH_WAIT) >= 0 || BUSY === 'piece:' + SEARCH_WAIT);
    return '<div class="aip-sq"><span class="ai-badge sm">AI</span><input type="text" maxlength="120" data-aisq placeholder="말로 찾기: 예) 빠르고 젊은 왼발 윙어, 예산 안에서" value="' + esc(q) + '"' + (busy ? ' disabled' : '') + '><button type="button" class="aip-go" data-aisqgo' + (busy ? ' disabled' : '') + '>' + (busy ? '✍️ 찾는 중…' : '🔎 찾기') + '</button></div>' + (!busy && Y.state.aiSearchSay ? '<p class="aip-say">🤖 AI가 이해한 조건: ' + esc(Y.state.aiSearchSay) + '</p>' : '');
  }
  function searchAsk(d, text) {
    text = clip(text, 120); if (!text) return;
    var M = null; try { M = Y.scModel(d); } catch (e) { M = null; }
    var traits = (Y.SC_TRAITS || []).map(function (t) { return t[0] + '=' + t[1] + '(' + t[2] + ')'; }).join(', ');
    var conds = (Y.mods.search && Y.mods.search.CONDS || []).map(function (c) { return c[0] + '=' + c[1]; }).join(', ');
    var pos = (Y.SC_POSN || []).filter(function (p) { return p[0] !== 'ALL'; }).map(function (p) { return p[0] + '=' + p[1]; }).join(', ');
    var id = 'search.' + hash(text);
    Y.state.aiSearchText = text; SEARCH_WAIT = id;
    if (get(d, id)) { applySearch(d, get(d, id).o); return; }
    ask(d, id, '감독이 찾는 선수를 말로 적었어. 이걸 야고비 검색 조건으로 바꿔. 아래 목록의 id만 써. pos는 포지션 하나. traits·conds의 값은 "p"(있으면 좋음) 또는 "m"(꼭 있어야 함). 감독이 "꼭", "반드시"라고 한 것만 m. 몸값·주급 상한은 파운드 숫자(없으면 0).'
      + '\n[포지션] ' + pos + '\n[플레이 스타일 traits] ' + traits + '\n[조건 conds] ' + conds + JSON_ONLY
      + '{ "pos": "ST", "traits": { "id": "p" }, "conds": { "id": "m" }, "vmax": 0, "wmax": 0, "say": "어떻게 이해했는지 한 줄" }',
      '[감독의 말] ' + text + (M ? '\n- 영입 명단 ' + M.list.length + '명' : ''), '말로 찾기');
    try { Y.rerender(); } catch (e) { }
  }
  function applySearch(d, o) {
    var q = Y.state.scQ; if (!q || !o) return;
    var okPos = (Y.SC_POSN || []).map(function (p) { return p[0]; }), okT = {}, okC = {};
    (Y.SC_TRAITS || []).forEach(function (t) { okT[t[0]] = 1; }); ((Y.mods.search && Y.mods.search.CONDS) || []).forEach(function (c) { okC[c[0]] = 1; });
    if (o.pos && okPos.indexOf(o.pos) >= 0 && o.pos !== 'ALL') q.pos = o.pos;
    q.t = {}; q.c = {};
    Object.keys(o.traits || {}).forEach(function (k) { if (okT[k]) q.t[k] = o.traits[k] === 'm' ? 'm' : 'p'; });
    Object.keys(o.conds || {}).forEach(function (k) { if (okC[k]) q.c[k] = o.conds[k] === 'm' ? 'm' : 'p'; });
    var V = [0, 1e6, 3e6, 5e6, 10e6, 20e6, 40e6], Wg = [0, 5e3, 10e3, 20e3, 40e3, 80e3], up = function (list, v) { v = +v || 0; if (!v) return 0; for (var i = 1; i < list.length; i++) if (list[i] >= v) return list[i]; return list[list.length - 1]; };
    q.vmax = up(V, o.vmax); q.wmax = up(Wg, o.wmax);
    SEARCH_WAIT = null; Y.state.aiSearchSay = str(o.say);
    Y.toast('🔎', '말로 찾기 적용', clip(str(o.say) || '조건을 칩으로 바꿨어요', 80));
    try { Y.rerender(); } catch (e) { }
  }
  ONDONE.search = function (d, id, o) { if (SEARCH_WAIT === id) applySearch(d, o); };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-aisqgo]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var inp = document.querySelector('[data-aisq]'), d = Y.state.data; if (!inp || !d) return;
    searchAsk(d, inp.value);
  }, true);
  // Korean input: the Enter that ends a syllable comes as a composing keydown (key "Process"), so it is caught on keyup.
  var sqIme = false;
  document.addEventListener('keydown', function (e) { if (!(e.target && e.target.hasAttribute && e.target.hasAttribute('data-aisq'))) return; if (e.isComposing || e.keyCode === 229) { sqIme = true; return; } sqIme = false; if (e.key === 'Enter') { e.preventDefault(); var d = Y.state.data; if (d) searchAsk(d, e.target.value); } }, true);
  document.addEventListener('keyup', function (e) { if (!sqIme || e.key !== 'Enter' || !(e.target && e.target.hasAttribute && e.target.hasAttribute('data-aisq'))) return; sqIme = false; var d = Y.state.data; if (d) searchAsk(d, e.target.value); }, true);

  Y.mods.ai = { worldIdle: function(){return !!ST&&!ST.asking&&!BUSY&&!Q.length&&!INFLIGHT;}, preview: preview, chat: chat, chatDo: chatDo, chatHtml: chatHtml, chatState: chatState, VIEWS: VIEWS,
    analysis: analysis, bookChapter: bookChapter, warroom: warroom, mood: mood, legendStory: legendStory, searchBox: searchBox, block: block, generic: generic,
    onDone: ONDONE, onStatus: function (s) { return onStatus(Y.state.data, s); }, tick: tick, ask: ask, want: want, get: get, bar: bar, on: on, can: can, sees: sees, weekId: weekId, memo: memo, memos: memos, paperTitle: function (d) { var p = paperOf(d); return p && p.o.column ? str(p.o.column.title) : ''; }, BUILD: BUILD, LABEL: LABEL, DONE: DONE,
    teamLines: teamLines, topMen: topMen, rateLines: rateLines, clip: clip, tag: aiTag,
    paperColumn: function (d) { var p = paperOf(d), c = p && p.o && p.o.column, g = lastGame(d); if (!c || !g) return null; var ps = [str(c.lead)].concat(arr(c.paragraphs).map(str), [str(c.closing)]).filter(function (t) { return t && t.length > 20; }); if (ps.length < 3) return null; return { title: clip(str(c.title), 60), kick: clip(str(c.kicker), 30), dek: clip(str(c.thesis), 90), paras: ps.slice(0, 7), opp: g.opp, gf: g.gf, ga: g.ga }; },   // col-ai-v1
    _runId: paperId, _noteRun: noteRun,   // run-sig-v1 (aip_test)
    paperPiece: function (d) { var p = paperOf(d), c = p && p.o && p.o.column; if (!c || !(c.lead || arr(c.paragraphs).length)) return null; return { title: str(c.title), text: [str(c.lead)].concat(arr(c.paragraphs).map(str)).filter(Boolean).join('\n\n'), about: (lastGame(d) || {}).opp || '', piece: 1 }; },   // ai-paper-v2
    paperBar: paperBar, paperCol: paperCol, paperStudio: paperStudio, paperRumors: paperRumors, paperRateLines: paperRateLines, paperLetters: paperLetters,
  };
})();
