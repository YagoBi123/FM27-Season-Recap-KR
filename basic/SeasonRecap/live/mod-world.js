/* 야고비 6 — world-v1 🌍 전체 선수 훑기 (영입 AI, jacob 12-09 "스카우팅은 전체선수들 검색하는건가" → "오늘 밤까지 넣어").
   One strip on the scouting room (추천 순위 · 후보 풀). On the manager's press, the DLL walks the leagues FM has loaded
   (our league, our country's leagues, then - if asked - the top leagues of our continent), a few teams at a time, and keeps
   at most 1,000 candidates (/api/scout/world). Only values every FM screen shows anybody (age, position, club, season numbers,
   contract end, FM's value range); never attributes or hidden values; never during a match; read only towards FM.
   The DLL's freeze guard makes the chunks smaller when FM stutters and stops the walk when it keeps stuttering.
   The kept candidates join the scouting pool as the 🌍 source (app.js scModel), so 오늘의 답 · 추천 순위 · 비서 추천 ·
   다음 시즌 준비판 '추천 보기' all use them. They are kept per career (careerKey 'scworld', compact rows) so a restart of
   FM or 야고비 does not lose them. This module is loaded only when the scouting room is open. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc, S = Y.state;
  var W = { j: null, poll: null, got: 0, getAt: 0, plAt: 0, plKept: -1, err: 0, askAt: 0 };

  // world-cid-v1 (Fable #3): every call names our career; the DLL drops a walk of another save, and an answer for another
  // career is never saved or shown here.
  function api(q, post) {
    var c = ''; try { c = S.data ? key(S.data) : ''; } catch (e) { }
    if (c && !/(^|&)c=/.test(q || '')) q = (q ? q + '&' : '') + 'c=' + encodeURIComponent(c);
    return fetch('/api/scout/world' + (q ? '?' + q : ''), post ? { method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json' } } : { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { return mine(j); }).catch(function () { return null; });
  }
  function mine(j) { try { if (j && j.c && S.data && j.c !== key(S.data)) return null; } catch (e) { } return j; }
  function running(j) { return !!j && (j.state === 'list' || j.state === 'scan' || j.state === 'pause'); }
  function key(d) { return Y.careerKey(d, 'scworld'); }
  function scope() { try { return localStorage.getItem('yagobi.world.scope') === 'cont' ? 'cont' : 'nation'; } catch (e) { return 'nation'; } }
  function live(d) { return !!(d && d.liveMatch && d.liveMatch.match && d.liveMatch.match.live && !d.liveMatch.match.done); }

  // compact rows for the career store: [id, name, age, pos, club, clubId, nation, apps, starts, goals, assists, rating, minutes,
  // contract, valueMin, valueMax, inj, lvl, lg, wage]
  function pack(p) { return [p.id || null, p.name, p.age || 0, p.pos || '', p.club || '', p.clubId || null, p.nation || '', p.apps || 0, p.starts == null ? null : p.starts, p.goals || 0, p.assists || 0, p.rating || 0, p.minutes || 0, p.contract || null, p.valueMin || null, p.valueMax || null, p.inj ? 1 : 0, p.lvl == null ? null : p.lvl, p.lg || '', p.wage == null ? null : p.wage]; }
  // world-attr-v1: a man whose attributes FM shows (masking off) keeps them, one letter each (1–20 → A–T) in the order of 'ak'
  var SK = ['sv', 'svp', 'xgp', 'hda', 'hdc', 'tka', 'tkc', 'int', 'prog', 'kp', 'pwon'];
  function packA(p, ak) { if (!p.attrs) return null; var s = '', n = 0; ak.forEach(function (k) { var v = p.attrs[k]; if (v >= 1 && v <= 20) { s += String.fromCharCode(64 + Math.round(v)); n++; } else s += '_'; }); return n >= 8 ? s : null; }
  function save(d, j, players) {
    var list = (players || []).filter(function (p) { return p && p.name; }).slice(0, 1000), ak = [], seen = {};
    list.forEach(function (p) { if (p.attrs) Object.keys(p.attrs).forEach(function (k) { if (!seen[k]) { seen[k] = 1; ak.push(k); } }); });
    // sl-all-v1 · stats-probe-v1: r[21] = on one of our 영입 명단, r[22] = visible season numbers in SK order (only when there are any)
    var rows = list.map(function (p) { var r = pack(p); r.push(ak.length ? packA(p, ak) : null); var st = p.st ? SK.map(function (k) { return p.st[k] == null ? null : p.st[k]; }) : null; if (p.sl || st) { r.push(p.sl ? 1 : 0); if (st) r.push(st); } return r; });
    try { Y.saveJson(key(d), { v: 1, at: j.at || Date.now(), st: j.started || 0, date: (j.state === 'done' && d.gameDate) || j.date || d.gameDate || null,   /* wd-date-v1 (PC: a resumed walk kept its first day) */ n: j.leagues || 0, seen: j.seen || 0, scope: j.scope || 'nation', done: j.state === 'done' ? 1 : 0, ak: ak.length ? ak : undefined, p: rows }); } catch (e) { }
    S.scWorld = null; S.scM = null;   // app.js scWorldRows reads the store again
  }
  function fetchPlayers(d) {
    W.plAt = Date.now();
    return api('players=1').then(function (j) {
      if (!j || !j.players) return;
      W.j = j; W.plKept = j.kept;
      if (!j.players.length && (Y.scWorldRows(d) || []).length) return;   // a restarted 야고비 has nothing in memory yet: keep the stored list
      var meta = Y.scWorldMeta ? Y.scWorldMeta(d) : null;
      if (running(j) && meta && meta.kept && meta.st !== j.started) { redraw(false); return; }   // a new walk: the old list stays until it ends
      save(d, j, j.players);
      redraw(true);
    });
  }
  function redraw(full) {
    try {
      if (S.view !== 'scout' || !S.data) return;
      if (full) { Y.renderScout(S.data); return; }
      var el = document.querySelector('.wd-strip'); if (!el) return;
      var t = document.createElement('div'); t.innerHTML = strip(S.data); if (t.firstChild) el.replaceWith(t.firstChild);
    } catch (e) { }
  }
  // Ask the DLL how far it is: every 3 s while the walk runs and the scouting room is open; the players every 25 s while
  // new ones come in (the ranking fills as it goes) and once at the end.
  function tick() {
    var d = S.data; if (!d || S.view !== 'scout') { stopPoll(); return; }
    W.getAt = Date.now();
    api('').then(function (j) {
      if (!j) { if (++W.err > 5) stopPoll(); return; }
      W.err = 0; var was = W.j; W.j = j;
      var stored = Y.scWorldMeta ? Y.scWorldMeta(d) : null;
      if ((j.state === 'done' || j.state === 'stop') && j.kept > 0 && (!stored || stored.at !== j.at || stored.kept !== j.kept) && W.plKept !== j.kept) {
        fetchPlayers(d);
        if (was && running(was) && j.state === 'done') Y.toast('🌍', '전체 선수를 다 훑었어요', '리그 ' + j.leagues + '개 · ' + j.seen + '명 중 후보 ' + j.kept + '명이 추천에 들어갔어요', 'info');
      } else if (running(j) && j.kept > 0 && j.kept !== W.plKept && Date.now() - W.plAt > 25000) fetchPlayers(d);
      if (!running(j)) stopPoll();
      redraw(false);
    });
  }
  function startPoll() { if (W.poll) return; W.poll = setInterval(tick, 3000); }
  function stopPoll() { if (W.poll) { clearInterval(W.poll); W.poll = null; } }

  function go(d) {
    if (live(d)) return;
    W.askAt = Date.now();
    var maxAge = 34;
    api('go=1&scope=' + scope() + '&age=' + maxAge + '&c=' + encodeURIComponent(key(d)), true).then(function (j) { if (j) W.j = j; redraw(false); startPoll(); });
  }
  function stop() { api('stop=1', true).then(function (j) { if (j) W.j = j; redraw(false); tick(); }); }

  function pct(j) { return Math.max(0, Math.min(100, Math.round(j.pct || 0))); }
  function why(w) { return w === 'slow' ? 'FM이 느려져서 스스로 멈췄어요 (멈춤 지킴이)' : w === 'user' ? '멈췄어요' : w === 'noleague' ? 'FM에서 리그 목록을 못 읽었어요' : w === 'match' ? '경기 중이라 쉬는 중이에요' : w === 'busy' ? 'FM이 날짜를 진행 중이라 쉬는 중이에요' : w === 'away' ? '야고비 창이 열려 있을 때만 읽어요' : w === 'nowatch' ? '경기 감지가 꺼져 있어서 쉬는 중이에요 (경기 중엔 읽지 않으려고)' : '읽다가 문제가 생겼어요'; }
  function scopeSel(j) {
    var sc = scope();
    return '<span class="seg small wd-scope" role="group" aria-label="훑을 범위"><button type="button" data-wdscope="nation" class="' + (sc === 'nation' ? 'on' : '') + '">우리 나라 리그</button><button type="button" data-wdscope="cont" class="' + (sc === 'cont' ? 'on' : '') + '">+ 대륙 주요 리그</button></span>';
  }
  var TIP = '<b>🌍 전체 선수 훑기</b><br>FM에 있는 리그를 팀 몇 개씩 나눠 읽어서, 영입 명단·스카우트 보고에 없는 선수도 추천에 넣어요.<br>· 우리 리그 → 우리 나라 리그 → (고르면) 같은 대륙 주요 리그 순서<br>· 나이·포지션·소속·이번 시즌 기록·계약·FM 몸값 범위만 봐요. 능력치는 스카우트한 선수만 써요<br>· 경기 중·날짜 진행 중엔 쉬고, FM이 느려지면 더 천천히 읽다가 계속 느리면 스스로 멈춰요<br>· 후보는 점수 순으로 최대 1,000명만 남겨요';

  // wd-filter-v1: narrow the 🌍 men in the ranking by age, nationality or league (영입 명단 men always stay)
  function filt(d) {
    var rows = Y.scWorldAll ? Y.scWorldAll(d) : null; if (!rows || !rows.length) return '';
    var f = (Y.scWorldF && Y.scWorldF()) || {}, cnt = function (k) { var o = {}; rows.forEach(function (r) { if (r[k]) o[r[k]] = (o[r[k]] || 0) + 1; }); return Object.keys(o).sort(function (a, b) { return o[b] - o[a] || (a < b ? -1 : 1); }).slice(0, 40).map(function (x) { return [x, o[x]]; }); };
    var sel = function (k, label, opts) { return '<select data-wdf="' + k + '" aria-label="' + label + '"><option value="">' + label + ': 전체</option>' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(f[k] || '') === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
    var on = f.age || f.nat || f.lg;
    return '<div class="wd-f"><span class="wd-fl">🌍 후보 좁히기</span>' + sel('age', '나이', [[21, '21세 이하'], [24, '24세 이하'], [28, '28세 이하']])
      + sel('nat', '국적', cnt('nation').map(function (x) { return [x[0], x[0] + ' (' + x[1] + ')']; })) + sel('lg', '리그', cnt('lg').map(function (x) { return [x[0], x[0] + ' (' + x[1] + ')']; }))
      + (on ? '<button type="button" class="ghost sm" data-wdf-clear>모두 보기</button>' : '') + '</div>';
  }
  document.addEventListener('change', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-wdf]') : null; if (!t || !S.data) return;
    var f = (Y.scWorldF && Y.scWorldF()) || {}, k = t.getAttribute('data-wdf'), v = t.value; if (v) f[k] = k === 'age' ? +v : v; else delete f[k];
    try { localStorage.setItem('yagobi.world.f', JSON.stringify(f)); } catch (er) { } S.scM = null; Y.renderScout ? Y.renderScout(S.data) : Y.render && Y.render();
  });
  document.addEventListener('click', function (e) {
    if (!e.target || !e.target.closest || !e.target.closest('[data-wdf-clear]') || !S.data) return;
    try { localStorage.removeItem('yagobi.world.f'); } catch (er) { } S.scM = null; Y.renderScout ? Y.renderScout(S.data) : Y.render && Y.render();
  });
  // sl-all-v1: FM's own 영입 명단 dropdown, as a count (PC probe7: '27명 (모든 명단)' read as if all lists held 27)
  function slSum(d) { var L = d && d.shortlists; if (!L || L.length < 2) return ''; var n = 0; L.forEach(function (x) { var m = /(\d[\d,]*)/.exec(String(x[1] || '')); if (m) n += +m[1].replace(/,/g, ''); }); return ' · 영입 명단 ' + L.length + '개' + (n ? ' (' + n + '명)' : ''); }
  function strip(d) {
    var j = W.j, meta = Y.scWorldMeta ? Y.scWorldMeta(d) : null, isLive = live(d), h;
    var info = '<span class="wd-i" tabindex="0" data-mctip="' + esc('<div class="mct"><div class="mct-b"><p class="a">' + TIP + '</p></div></div>') + '">ⓘ</span>';
    if (j && running(j)) {
      var p = pct(j), paused = j.state === 'pause' || isLive;
      h = '<div class="wd-top"><b>🌍 전체 선수 훑는 중</b> <span class="wd-p">' + p + '%</span>' + info
        + '<button type="button" class="ghost wd-btn" data-wdstop>멈추기</button></div>'
        + '<div class="wd-bar" role="progressbar" aria-valuenow="' + p + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + p + '%"></i></div>'
        + '<p class="wd-sub">' + (isLive ? '⏸ 경기 중이에요 · 경기 끝나면 이어서 읽어요' : paused ? '⏸ ' + esc(why(j.why)) + ' · FM이 한가해지면 이어서 읽어요' : j.state === 'list' || !j.leagues ? '리그 목록을 읽는 중…' : (j.cur ? '지금: <b>' + esc(j.cur) + '</b> · ' : '') + '리그 ' + (j.leaguesDone || 0) + '/' + (j.leagues || 0) + ' · 본 선수 ' + (j.seen || 0) + '명 · 후보 ' + (j.kept || 0) + '명') + '</p>';
    } else if (j && (j.state === 'stop' || j.state === 'fail') && j.why !== 'user') {
      h = '<div class="wd-top"><b>🌍 ' + esc(why(j.why)) + '</b>' + info + '<button type="button" class="wd-btn" data-wdgo' + (isLive ? ' disabled' : '') + '>' + (j.why === 'slow' ? '천천히 이어서' : '다시 시도') + '</button></div>'
        + '<p class="wd-sub">' + (j.kept ? '여기까지 찾은 후보 ' + j.kept + '명은 추천에 들어가 있어요 · ' : '') + (j.why === 'slow' ? '경기 화면이 아닐 때, FM을 잠시 멈춰 둔 채로 이어서 하면 좋아요' : '잠시 뒤 다시 눌러 주세요') + '</p>';
    } else if (meta && meta.kept) {
      var old = meta.age != null && meta.age > 30, cont = !meta.done && j && j.started && j.started === meta.st && j.state === 'stop';
      h = '<div class="wd-top"><b>🌍 전체 선수 ' + (meta.done ? '' : '일부 ') + '반영 중</b> <span class="wd-m">' + esc(meta.date ? Y.ymd(meta.date) : '') + ' 기준 · 리그 ' + meta.n + '개 · 후보 ' + meta.kept + '명' + (meta.att ? ' · 능력치 보이는 선수 ' + meta.att + '명' : '') + (meta.sl ? ' · 이 중 📋 영입 명단 선수 ' + meta.sl + '명' : '') + slSum(d) + '</span>' + info
        + '<span class="wd-r">' + scopeSel(j) + '<button type="button" class="' + (old ? '' : 'ghost ') + 'wd-btn" data-wdgo' + (isLive ? ' disabled' : '') + '>' + (isLive ? '경기 끝나고' : cont ? '이어서 훑기' : '다시 훑기') + '</button></span></div>'
        + (old ? '<p class="wd-sub warn">훑은 지 ' + meta.age + '일 지났어요 · 이적·기록이 바뀌었을 수 있어요</p>' : '') + filt(d);
    } else {
      h = '<div class="wd-top"><b>🌍 전체 선수에서도 찾기</b>' + info + '<span class="wd-r">' + scopeSel(j) + '<button type="button" class="wd-btn" data-wdgo' + (isLive ? ' disabled' : '') + '>' + (isLive ? '경기 끝나고' : '훑기 시작') + '</button></span></div>'
        + '<p class="wd-sub">지금 추천은 FM에서 본 선수(영입 명단·검색·스카우트 보고) 안에서만 골라요. 누르면 FM의 리그를 나눠 읽어 다른 선수도 넣어요 · 몇 분 걸려요</p>';
    }
    return '<div class="wd-strip' + (j && running(j) ? ' run' : '') + '">' + h + '</div>';
  }

  function bar(d) {
    try {
      // one look at the DLL when the room opens (at most every 5 s); polling only while a walk runs
      if (Date.now() - W.getAt > 5000) { W.getAt = Date.now(); api('').then(function (j) { if (!j) return; var had = W.j; W.j = j; if (running(j)) startPoll(); var meta = Y.scWorldMeta(d); if ((j.state === 'done' || j.state === 'stop') && j.kept > 0 && (!meta || meta.at !== j.at)) fetchPlayers(d); else if (!had || had.state !== j.state) redraw(false); }); }
      return strip(d);
    } catch (e) { return ''; }
  }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-wdgo],[data-wdstop],[data-wdscope]') : null; if (!t || !S.data) return;
    if (t.hasAttribute('data-wdgo')) { if (!t.disabled) go(S.data); }
    else if (t.hasAttribute('data-wdstop')) stop();
    else { try { localStorage.setItem('yagobi.world.scope', t.getAttribute('data-wdscope')); } catch (e2) { } redraw(false); }
  });

  // sc-dump-v1 (PC 적중률 시험, jacob 12-09 "추천 5개 중 2-3은 맞아야"): Ctrl+Alt+Shift+D on the scouting room copies the ranking
  // (every spot × 지금 주전감 · 미래 유망주 · 되팔기용, top 10, score parts) to the clipboard as JSON, for the CA/PA answer key.
  // A test tool only: nothing is shown, nothing is sent anywhere, no hidden values (the CA/PA is added by hand from FM's editor).
  function dump(d, n) {
    // sc-dump-v2 (PC 12-09: the dump said 4-2-2-2 while the screen used '내 전술 3-4-3', and its order was scRank's, not the screen's):
    // the spots and the order are exactly the rank tab's; 'basis' is the formation the screen scores by, 'fmForm' FM's own.
    var fo = Y.scFormOf ? Y.scFormOf(d) : null, pitch = [].map.call(document.querySelectorAll('#view-scout .sc-slot[data-scslot]'), function (b) { return b.getAttribute('data-scslot'); });
    var out = { v: 2, at: new Date().toISOString(), date: d.gameDate || null, club: d.club || null, basis: fo, basisName: (document.querySelector('#view-scout [data-scform] option:checked') || {}).textContent || null, fmForm: d.formation || null, pitch: pitch, stages: [], rows: [] };
    var r1 = function (v) { return v == null ? null : Math.round(v * 10) / 10; };
    Y.scSlots(d).forEach(function (s) {
      var st = (s.st || []).map(function (p) { return p.name; }), sn = Y.scSlotName ? String(Y.scSlotName(d, s.k)).replace(/<[^>]+>/g, '') : s.k;
      ['now', 'future', 'resale'].forEach(function (pu) {
        // sc-dump-v3 (GPT 6차 ①): loss per stage — ranked (spot + next door) → shown order (not old / over budget) → TOP 5 on screen
        var rk = Y.scRank(d, s, pu) || [], so = Y.scShownOrder ? Y.scShownOrder(d, rk, pu) : rk;
        out.stages.push({ slot: s.k, purpose: pu, ranked: rk.length, main: so.length, wb: so.filter(function (x) { return x.ev.wb; }).length, attrs: so.filter(function (x) { return !x.ev.wb; }).length, world: so.filter(function (x) { return x.pl.src && x.pl.src.world; }).length, near: so.filter(function (x) { return (x.ev.flags || []).some(function (f) { return f[0] === 'near'; }); }).length,
          // snapshot (GPT 6차 C): FM ids of the starter, of every eligible man (→ age) and of the five on screen, for the offline grader
          starter: (s.st || [])[0] ? (s.st[0].id || (s.st[0].raw && s.st[0].raw.id) || null) : null, starterName: (s.st || [])[0] ? s.st[0].name : null,
          elig: (function () { var o = {}; so.forEach(function (x) { var id = x.pl.raw && x.pl.raw.id; if (id) o[id] = x.pl.age || null; }); return o; })(),
          ord: so.slice(0, 40).map(function (x) { return x.pl.raw && x.pl.raw.id || null; }), sc: so.slice(0, 40).map(function (x) { return [Math.round((x.ev.total || 0) * 10) / 10, x.ev.fit == null ? null : Math.round(x.ev.fit * 10) / 10, x.up == null ? null : Math.round(x.up * 10) / 10, x.ev.wb ? 1 : 0]; }),
          top5: Y.scTop5 ? Y.scTop5(so, pu, s).map(function (x) { return x.pl.raw && x.pl.raw.id || null; }) : so.slice(0, 5).map(function (x) { return x.pl.raw && x.pl.raw.id || null; }) });
        so.slice(0, n || 10).forEach(function (x, i) {
          var p = x.pl, e = x.ev, c = e.comps || {};
          out.rows.push({ slot: s.k, slotName: sn, group: s.group, purpose: pu, rank: i + 1, name: p.name, id: p.raw && p.raw.id || null, age: p.age || null, club: p.raw && p.raw.club || p.club || null, lg: p.lg || null, lvl: p.lvl == null ? null : r1(p.lvl),
            wb: e.wb ? 1 : 0, total: r1(e.total), pre: r1(e.pre), fit: r1(e.fit), comps: { fit: r1(c.fit), perf: r1(c.perf), grow: r1(c.grow), val: r1(c.val), safe: r1(c.safe) }, up: x.up, vs: x.vs ? x.vs.name : null, starters: st,
            src: Object.keys(p.src || {}), rec: p.raw && p.raw.rec || null, stars: p.raw && p.raw.stars || null, best: p.raw && p.raw.scoutBest || null, worst: p.raw && p.raw.scoutWorst || null, attrAvg: Y.scAttrAvg ? r1(Y.scAttrAvg(p)) : null, vsFit: x.vs && x.up != null && e.fit != null ? r1(e.fit - x.up) : null, value: p.value == null ? null : p.value, minutes: p.minutes || 0, rating: p.rating == null ? null : p.rating, near: (e.flags || []).some(function (f) { return f[0] === 'near'; }) ? 1 : 0, world: p.src && p.src.world ? 1 : 0, CA: null, PA: null });
        });
      });
    });
    return out;
  }
  // sc-replay-v1 (dev): Ctrl+Alt+Shift+R copies a replay pack = the raw /api/live answer + every yagobi.* browser store, so the cloud
  // can run the same page on the same data and score any tuning against an offline answer key (nothing is sent anywhere).
  document.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey && e.altKey && e.shiftKey && (e.key === 'R' || e.key === 'r')) || S.view !== 'scout' || !S.data) return;
    e.preventDefault();
    fetch('/api/live', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (live) {
      var ls = {}, n = 0; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^yagobi/.test(k)) { var v = localStorage.getItem(k); if (v && v.length < 3e6) { ls[k] = v; n += v.length; } } }
      var t = JSON.stringify({ v: 1, at: new Date().toISOString(), live: live, ls: ls, dump: dump(S.data, 10) });
      return navigator.clipboard.writeText(t).then(function () { Y.toast('📦', '재현 묶음을 복사했어요', '시험용 · ' + Math.round(t.length / 1024) + ' KB', 'info'); });
    }).catch(function (er) { Y.toast('📦', '복사하지 못했어요', String(er).slice(0, 80), 'info'); });
  });
  document.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey && e.altKey && e.shiftKey && (e.key === 'D' || e.key === 'd')) || S.view !== 'scout' || !S.data) return;
    e.preventDefault();
    try { var t = JSON.stringify(dump(S.data)); navigator.clipboard.writeText(t).then(function () { Y.toast('📋', '추천 순위를 복사했어요', '시험용 · ' + Math.round(t.length / 1024) + ' KB', 'info'); }, function () { Y.toast('📋', '복사하지 못했어요', '야고비 창을 한 번 누른 뒤 다시 눌러 주세요', 'info'); }); } catch (er) { }
  });

  Y.mods.world = { bar: bar, _t: { strip: strip, pack: pack, W: W, dump: dump } };
})();
