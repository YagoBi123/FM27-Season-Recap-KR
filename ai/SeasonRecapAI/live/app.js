/* Yagobi — dashboard for the running FM27 season. Data comes from the season review mod
   on this PC (/api/live); nothing leaves the computer. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var state = { data: null, version: -1, mode: null, view: null, userChose: false, fails: 0, lastOk: 0, reportVersion: -1,
    squad: { filter: 'all', q: '', sort: 'apps', asc: false }, updateShown: false };

  // ── helpers ────────────────────────────────────────────────
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(n, d) { return n == null || isNaN(n) ? '–' : Number(n).toLocaleString('ko-KR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function md(s) { if (!s) return ''; var p = s.split('-'); return p.length === 3 ? (+p[1]) + '.' + (+p[2]) : s; }
  function ymd(s) { if (!s) return ''; var p = s.split('-'); return p.length === 3 ? p[0] + '.' + (+p[1]) + '.' + (+p[2]) : s; }
  function ago(iso) {
    var t = Date.parse(iso); if (!t) return '';
    var s = Math.max(0, Math.round((Date.now() - t) / 1000));
    return s < 60 ? s + '초 전' : s < 3600 ? Math.round(s / 60) + '분 전' : Math.round(s / 3600) + '시간 전';
  }
  function api(path, opts) {
    return fetch(path, Object.assign({ cache: 'no-store' }, opts || {})).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  // Redraw a view only when its content changed: each refresh would otherwise restart the
  // animations and reload the pictures (the trophy cabinet flickered every few seconds).
  function setView(v, html) { if (v._yagobiHtml === html && v.firstChild && v.firstChild === v._yagobiFirst) return; v.innerHTML = html; v._yagobiHtml = html; v._yagobiFirst = v.firstChild; try { balanceCols(v); } catch (e) { } }
  // Side-by-side card columns: when one column ends far above the other, cards from the bottom of the long one
  // move under the short one, so no half of the screen stays empty. The first card of a column never moves.
  function balanceCols(v) {
    if (!v || !v.offsetParent) return;
    [].forEach.call(v.querySelectorAll('.cols'), function (cols) {
      if (/\b(eq|diarycols|predtop)\b/.test(cols.className)) return;
      var stacks = [].filter.call(cols.querySelectorAll('.stack'), function (st) { return st.closest('.cols') === cols; });
      if (stacks.length < 2) return;
      for (var guard = 0; guard < 40; guard++) {
        var colsBy = {}, keys = [];
        stacks.forEach(function (st) { var r = st.getBoundingClientRect(), k = Math.round(r.left / 8); if (!colsBy[k]) { colsBy[k] = { top: r.top, bottom: r.bottom, stacks: [] }; keys.push(k); } colsBy[k].stacks.push(st); colsBy[k].bottom = Math.max(colsBy[k].bottom, r.bottom); colsBy[k].top = Math.min(colsBy[k].top, r.top); });
        if (keys.length < 2) return;
        var list = keys.map(function (k) { return colsBy[k]; }), tall = list[0], short = list[0];
        list.forEach(function (c) { if (c.bottom > tall.bottom) tall = c; if (c.bottom < short.bottom) short = c; });
        if (tall === short) return;
        var from = tall.stacks[tall.stacks.length - 1], card = from.lastElementChild;
        if (!card || (from.children.length < 2 && tall.stacks.length < 2)) return;
        var h = card.getBoundingClientRect().height + 14;
        if (short.bottom + h >= tall.bottom - 30) return;
        short.stacks[short.stacks.length - 1].appendChild(card);
      }
    });
  }
  var balanceTimer = null;
  function balanceSoon(ms) { clearTimeout(balanceTimer); balanceTimer = setTimeout(function () { try { var v = document.querySelector('.view.on'); if (v) balanceCols(v); } catch (e) { } }, ms || 60); }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d; }

  // ── Problem reports ───────────────────────────────────────
  // The last steps (screens opened, data received) and errors stay in memory; script errors also go
  // to the mod's event log, and "🧰 문제 보고" puts everything in a zip on the desktop.
  var diagTrail = [], diagErrors = [], diagSent = {};
  function diagNote(text) { var t = new Date(); diagTrail.push(('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2) + ':' + ('0' + t.getSeconds()).slice(-2) + ' ' + text); if (diagTrail.length > 80) diagTrail.shift(); }
  function diagError(where, err) {
    var text = where + ': ' + String((err && (err.stack || err.message)) || err || '?').slice(0, 1200);
    diagNote('[오류] ' + text.split('\n')[0]);
    diagErrors.push(text); if (diagErrors.length > 20) diagErrors.shift();
    var key = text.slice(0, 160); diagSent[key] = (diagSent[key] || 0) + 1;
    if (diagSent[key] > 3) return; // the same error over and over: three times is enough
    try { fetch('/api/log', { method: 'POST', cache: 'no-store', body: '[' + (state.view || state.mode || '-') + '] ' + text }).catch(function () { }); } catch (e) { }
  }
  window.addEventListener('error', function (e) { diagError('스크립트', e.error || (e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno + ':' + e.colno)); });
  window.addEventListener('unhandledrejection', function (e) { var r = e.reason; if (r && /^(Failed to fetch|NetworkError|Load failed|\d{3})$/.test(String(r.message || r))) return; diagError('비동기', r); });

  // The club colour, brightened when it is too dark to read on the dark page.
  function setAccent(hex) {
    if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return;
    var r = parseInt(hex.substr(1, 2), 16) / 255, g = parseInt(hex.substr(3, 2), 16) / 255, b = parseInt(hex.substr(5, 2), 16) / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, h = 0;
    if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360; var s = max ? d / max : 0;
    if (s < 0.18 || max < 0.12) { apply(232, 232, 236); return; }
    var sat = Math.min(0.75, Math.max(0.45, s));
    function rgb(sv) { var c = sv, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = 1 - c, rr, gg, bb;
      if (h < 60) { rr = c; gg = x; bb = 0; } else if (h < 120) { rr = x; gg = c; bb = 0; } else if (h < 180) { rr = 0; gg = c; bb = x; }
      else if (h < 240) { rr = 0; gg = x; bb = c; } else if (h < 300) { rr = x; gg = 0; bb = c; } else { rr = c; gg = 0; bb = x; }
      return [Math.round((rr + m) * 255), Math.round((gg + m) * 255), Math.round((bb + m) * 255)]; }
    function lum(c) { var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); }
    var c = rgb(sat); while (sat > 0.2 && lum(c) < 0.28) { sat -= 0.05; c = rgb(sat); }
    apply(c[0], c[1], c[2]);
    function apply(R, G, B) {
      var root = document.documentElement.style;
      root.setProperty('--acc', 'rgb(' + R + ',' + G + ',' + B + ')');
      root.setProperty('--acc-rgb', R + ',' + G + ',' + B);
      root.setProperty('--on-acc', lum([R, G, B]) > 0.18 ? '#14100a' : '#ffffff');
      try { themeAccent(); } catch (e) { }
    }
  }

  // ── connection ─────────────────────────────────────────────
  function setLive(kind) {
    var dot = $('liveDot'), text = $('liveText');
    dot.className = 'live-dot ' + kind;
    var d = state.data;
    if (kind === 'on') text.innerHTML = 'FM27 연결됨' + (d && d.updated ? ' <small>· ' + esc(ago(d.updated)) + ' 갱신</small>' : '');
    else if (kind === 'off') text.textContent = '연결 끊김';
    else text.textContent = '연결 중';
    document.body.classList.toggle('stale', kind === 'off' && !!d);
  }

  function overlay(show, title, text) {
    $('overlay').hidden = !show;
    if (title) $('overlayTitle').textContent = title;
    if (text) $('overlayText').textContent = text;
  }

  function poll() {
    api('/api/version').then(function (v) {
      state.fails = 0; state.lastOk = Date.now();
      setLive('on');
      if (v.html != null) state.htmlVersion = v.html;
      // Load when the server's version moves (stats and the live match add to the data without a new snapshot number).
      if (v.version > 0 && v.version !== state.seenVersion) { state.seenVersion = v.version; return load(); }
      if (!state.data) overlay(true, '시즌 데이터를 읽고 있어요', '게임에서 커리어를 불러왔다면 잠시만 기다려 주세요. 게임 날짜가 바뀔 때마다 자동으로 갱신돼요.');
    }).catch(function () {
      state.fails++;
      setLive(state.fails > 1 ? 'off' : 'wait');
      if (!state.data) overlay(true, 'FM27에 연결하고 있어요', 'FM27을 켜고 커리어를 불러오면 자동으로 연결돼요. (시즌 결산 모드 v4.6 이상)');
      else if (state.fails > 1) overlay(false);
    }).then(function () { setTimeout(poll, 3000); });
  }

  function load() {
    return api('/api/live').then(function (d) {
      if (!d || !d.version) return;
      var first = !state.data, phaseChanged = state.data && state.data.phase !== d.phase;
      tidy(d);
      var prev = state.data;
      if (!state.wnAsked) { state.wnAsked = true; setTimeout(function () { try { whatsNewTick(0); } catch (e) { } }, 2500); }
      setTimeout(function () { bigMatchTick(d, 0); }, 6000);
      try { document.body.classList.toggle('has-crest', !!d.hasCrest); } catch (e) { }
      state.data = d; state.version = d.version; diagNote('데이터 v' + d.version + (d.gameDate ? ' · ' + d.gameDate : '') + (d.phase ? ' · ' + d.phase : ''));
      try { recordOdds(d); } catch (e) { }
      try { perfTick(d); } catch (e) { diagNote('perf ' + e); }
      try { announce(prev, d); } catch (e) { }
      try { youthMatchReport(prev, d); } catch (e) { }
      try { recordMatches(d); } catch (e) { }
      try { if (prev && d.youth) { var yn = {}; (d.youth.players || []).forEach(function (p) { yn[p.name] = 1; }); var was = {}; (prev.injuries || []).forEach(function (i) { was[i.player] = 1; });
        var ik = 'yagobi.yinj.' + (d.career || d.club || '') + '|' + (d.season || ''), cnt = loadJson(ik, {}), ch = false;
        (d.injuries || []).forEach(function (i) { if (yn[i.player] && !was[i.player]) { cnt[i.player] = (cnt[i.player] || 0) + 1; ch = true; } }); if (ch) saveJson(ik, cnt); } } catch (e) { }
      try { intakeCountdown(prev, d); checkIntake(d, false); } catch (e) { }
      try { checkWindows(d); } catch (e) { }
      try { checkChallenge(d); } catch (e) { }
      try { checkRewind(d); } catch (e) { }
      try { v52Tick(d); } catch (e) { }
      try { checkYagobiAch(d, !prev); } catch (e) { }
      try { recordDiary(prev, d); } catch (e) { }
      try { checkNewTrophies(d, !prev); } catch (e) { }
      try { checkReminders(d); } catch (e) { }
      if (!prev && aiOn(d)) aiFetch('GET', '/api/ai');
      overlay(false); setLive('on');
      if (state.refreshWait && d.updated && d.updated !== state.refreshWait) refreshDone(true);
      render(first, phaseChanged);
    });
  }

  // Names and positions as people read them: no stray marks after names (the game adds some),
  // FM position codes (DCL, AMC, STC) as the usual short ones (CB, CAM, ST).
  function cleanName(n) { return n == null ? n : String(n).replace(/[\u00B4\u02B9-\u02BC\u2018\u2019`'\s]+$/, ''); }
  var posMap = { GK: 'GK', DL: 'LB', DR: 'RB', DC: 'CB', DCL: 'CB', DCR: 'CB', WBL: 'LWB', WBR: 'RWB', DM: 'CDM', DMC: 'CDM', DMCL: 'CDM', DMCR: 'CDM',
    ML: 'LM', MR: 'RM', MC: 'CM', MCL: 'CM', MCR: 'CM', AML: 'LW', AMR: 'RW', AMC: 'CAM', AMCL: 'CAM', AMCR: 'CAM', ST: 'ST', STC: 'ST', STCL: 'ST', STCR: 'ST' };
  function posName(code) { if (!code) return code; var k = String(code).toUpperCase().replace(/\s+/g, ''); return posMap[k] || code; }
  // ── Any formation on a pitch ───────────────────────────────
  // Rows come from the game's line (GK 0, defence 1, DM/wing-back 2, midfield 3, AM 4, striker 5) or, when it is
  // missing, from the position. Across the pitch each player sits by side (L -2 … R +2) so a back five, a diamond,
  // wing-backs or a lone holding player all keep their real places, and nobody overlaps.
  var LINE_OF = { GK: 0, CB: 1, LB: 1, RB: 1, SW: 1, LWB: 2, RWB: 2, CDM: 2, DM: 2, CM: 3, LM: 3, RM: 3, CAM: 4, LW: 4, RW: 4, ST: 5, CF: 5 };
  function slotLine(s) {
    var l = s && s.line;
    // A sweeper plays behind the centre-backs: a little row of his own, not a fifth man squeezed into the back line.
    if (/^(SW|DSW)$/i.test(String(posName(s && s.pos) || ''))) return 0.5;
    if (typeof l === 'number' && l >= 0 && l <= 5) return l;
    var p = String(posName(s && s.pos) || '').toUpperCase();
    return LINE_OF[p] != null ? LINE_OF[p] : 3;
  }
  function posSide(raw) {
    var c = String(raw || '').toUpperCase().replace(/\s+/g, '');
    if (/^(D|ST|M|AM|DM)(CL|LC)$/.test(c)) return -1;
    if (/^(D|ST|M|AM|DM)(CR|RC)$/.test(c)) return 1;
    if (/^(D|WB|DM|M|AM|ST)L$/.test(c)) return -2;
    if (/^(D|WB|DM|M|AM|ST)R$/.test(c)) return 2;
    var p = String(posName(c) || c);
    if (/^L/.test(p)) return -2;
    if (/^R/.test(p)) return 2;
    return 0;
  }
  // Game sides are kept as "index" (-2…2); older or mock data has 0…10 there, so then the position decides.
  function sidesOf(slots) {
    var idx = slots.map(function (s) { return s && (s.side != null ? s.side : s.index); });
    var game = idx.length && idx.every(function (v) { return typeof v === 'number' && v >= -2 && v <= 2; }) && idx.some(function (v) { return v !== 0; });
    return slots.map(function (s, i) { return game ? idx[i] : posSide(s && (s.raw || s.pos)); });
  }
  // items: anything; slotOf(item) gives {pos, line, index|side}. Returns rows front to back: [{x, deep, it, s}].
  function xiLayout(items, slotOf) {
    var slots = items.map(slotOf), sides = sidesOf(slots), lines = {};
    items.forEach(function (it, i) { var ln = slotLine(slots[i]); (lines[ln] = lines[ln] || []).push({ it: it, s: slots[i], side: sides[i], order: i }); });
    var rows = Object.keys(lines).map(Number).sort(function (a, b) { return b - a; }).map(function (ln) { var r = lines[ln]; r.line = ln; return r; });
    // A lone holding player behind a lone central midfielder reads as a double pivot (4-2-3-1), not two thin lines.
    var mid = /^(CDM|DM|CM)$/;
    for (var r = 0; r + 1 < rows.length; r++) {
      var a = rows[r], b = rows[r + 1];
      if (a.length === 1 && b.length === 1 && b.line !== 0 && mid.test(posName(a[0].s.pos) || '') && mid.test(posName(b[0].s.pos) || '')) {
        b[0].deep = true; b[0].x = 36; a[0].x = 64;
        var m = [b[0], a[0]]; m.merged = true; rows.splice(r, 2, m);
      }
    }
    rows.forEach(function (row) {
      if (row.merged) return;
      row.forEach(function (p) { p.x = 50 + p.side * 19; });
      // Same side twice (two "CB" with no game side): spread them evenly around that spot, in lineup order.
      var groups = {};
      row.forEach(function (p) { (groups[p.x] = groups[p.x] || []).push(p); });
      Object.keys(groups).forEach(function (k) {
        var g = groups[k]; if (g.length < 2) return;
        g.sort(function (p, q) { return p.order - q.order; });
        g.forEach(function (p, i) { p.x = +k + (i - (g.length - 1) / 2) * 19; });
      });
      row.sort(function (p, q) { return p.x - q.x || p.order - q.order; });
      for (var i = 1; i < row.length; i++) if (row[i].x - row[i - 1].x < 17) row[i].x = row[i - 1].x + 17;
      var lo = row[0].x, hi = row[row.length - 1].x;
      if (hi - lo > 82) row.forEach(function (p) { p.x = 9 + (p.x - lo) * 82 / (hi - lo); });
      else if (hi > 91) row.forEach(function (p) { p.x -= hi - 91; });
      else if (lo < 9) row.forEach(function (p) { p.x += 9 - lo; });
      // A row that only sits off to one side by accident of spreading (two centre-backs) is re-centred.
      if (row.every(function (p) { return p.side === row[0].side; }) && row[0].side === 0) {
        var mean = row.reduce(function (t, p) { return t + p.x; }, 0) / row.length;
        row.forEach(function (p) { p.x += 50 - mean; });
      }
    });
    return rows;
  }
  function xiStyle(p) { return ' style="left:' + p.x.toFixed(1) + '%"'; }
  function tidy(d) {
    if (d.stats && d.stats.club && d.club && d.stats.club !== d.club) delete d.stats; // left over from another save
    (d.squad || []).forEach(function (p) { p.name = cleanName(p.name); p.pos = posName(p.pos); });
    (d.lineup || []).forEach(function (x) { x.name = cleanName(x.name); if (x.raw == null) x.raw = x.pos; x.pos = posName(x.pos); });
    (d.injuries || []).forEach(function (i) { i.player = cleanName(i.player); });
    (d.clubAwards || []).forEach(function (a) { a.winner = cleanName(a.winner); });
    (d.awards || []).forEach(function (a) { a.winner = cleanName(a.winner); });
    if (d.stats) { (d.stats.players || []).forEach(function (p) { p.name = cleanName(p.name); }); (d.stats.league || []).forEach(function (b) { b.rows.forEach(function (r) { r.name = cleanName(r.name); r.pos = posName(r.pos); }); }); }
    if (d.market) (d.market.arrivals || []).concat(d.market.departures || []).forEach(function (t) { t.player = cleanName(t.player); });
  }

  // ── layout: modes and views ────────────────────────────────
  function defaultMode(d) { return d.phase === 'review' ? 'report' : 'live'; }
  function defaultView(d) { return d.phase === 'preseason' ? 'squad' : 'now'; }

  function setMode(mode, byUser) {
    state.mode = mode; if (byUser) state.userChose = true;
    [].forEach.call(document.querySelectorAll('.mode'), function (b) { b.classList.toggle('on', b.getAttribute('data-mode') === mode); });
    $('subs').hidden = mode !== 'live';
    document.body.classList.toggle('reportmode', mode === 'report');
    if (mode === 'report') { showView('report'); loadReport(false); }
    else showView(state.view && state.view !== 'report' ? state.view : defaultView(state.data || {}));
  }

  // Back (mouse back button, Alt+←): the screen seen before, not the "waiting for FM27" page. Each change of
  // screen is a history entry; under the first one sits a guard entry, so going back at the start stays here.
  // With a popup open, back closes the popup first.
  var navLast = '', navRestoring = false;
  function navRemember(view) {
    try {
      if (navRestoring || !window.history || !history.pushState) return;
      var key = (view === 'report' ? 'report' : 'live') + '|' + view;
      if (key === navLast) return;
      if (!navLast) history.replaceState({ y: 1, guard: 1 }, '');
      navLast = key;
      history.pushState({ y: 1, mode: view === 'report' ? 'report' : 'live', view: view }, '');
    } catch (e) { }
  }
  window.addEventListener('popstate', function (e) {
    try {
      var st = e.state, cur = navLast.split('|');
      var stay = function () { try { history.pushState({ y: 1, mode: cur[0] || 'live', view: cur[1] || state.view }, ''); } catch (er) { } };
      var pop = document.querySelector('.tw-ov, .pp-ov, .wn-ov, .bm-ov, .celebrate');
      var x = pop ? pop.querySelector('.tw-x, .cb-x, .bmp-x, .wn-x') : null;
      if (x) { x.click(); stay(); return; }
      if (!st || !st.y || st.guard || !st.view) { stay(); return; }
      navRestoring = true;
      try {
        navLast = st.mode + '|' + st.view;
        if (st.mode === 'report') setMode('report', true);
        else { if (state.mode !== 'live') setMode('live', true); state.userChose = true; showView(st.view); }
      } finally { navRestoring = false; }
    } catch (er) { navRestoring = false; }
  });
  function showView(view) {
    if (view !== state.view) diagNote('화면 ' + view);
    navRemember(view);
    if (view !== 'report') state.view = view;
    if (view === 'trophy') { var tv = $('view-trophy'); if (tv) { tv.classList.remove('intro'); void tv.offsetWidth; tv.classList.add('intro'); clearTimeout(state.introTimer); state.introTimer = setTimeout(function () { tv.classList.remove('intro'); }, 3000); } }
    if (view === 'trophy' && state.data) { var shown = state.data; clearTimeout(state.trophyTimer); state.trophyTimer = setTimeout(function () { try { if (state.view === 'trophy' && state.mode === 'live') markTrophiesSeen(shown); } catch (e) { } }, 4000); }
    [].forEach.call(document.querySelectorAll('.view'), function (v) { v.classList.toggle('on', v.id === 'view-' + view); });
    try { var bv = $('view-' + view); if (bv) balanceCols(bv); setTimeout(function () { try { if (state.view === view) balanceCols($('view-' + view)); } catch (e) { } }, 1200); } catch (e) { }
    [].forEach.call(document.querySelectorAll('.sub'), function (b) { b.classList.toggle('on', b.getAttribute('data-view') === view); });
  }

  // Inside Yagobi the report may use the whole width (its own page keeps a reading width).
  function widenReport() {
    try {
      var doc = $('reportFrame').contentDocument;
      if (!doc || !doc.head || doc.getElementById('yagobi-embed')) return;
      var st = doc.createElement('style'); st.id = 'yagobi-embed';
      st.textContent = '.wrap{width:calc(100% - 40px)!important;max-width:1760px!important}.page{padding-top:16px!important}';
      doc.head.appendChild(st);
    } catch (e) { /* another origin or not ready: the report keeps its own width */ }
  }

  function loadReport(force) {
    var frame = $('reportFrame');
    if (!frame.onload) frame.onload = widenReport;
    if (force || state.reportVersion < 0 || frame.getAttribute('src') === 'about:blank') {
      var rv = state.htmlVersion != null ? state.htmlVersion : state.version;
      frame.setAttribute('src', '/report?v=' + rv);
      state.reportVersion = rv;
      $('reportReload').hidden = true;
    } else if (state.reportVersion !== (state.htmlVersion != null ? state.htmlVersion : state.version)) $('reportReload').hidden = false;
  }

  function render(first, phaseChanged) {
    var d = state.data;
    setAccent(d.color);
    $('club').textContent = d.club || 'Yagobi';
    $('sub').textContent = [d.season, d.division, leagueNation(d)].filter(Boolean).join(' · ');
    $('gameDate').hidden = !d.gameDate; $('gameDate').textContent = ymd(d.gameDate);
    if (!state.upd) $('modVersion').textContent = d.mod ? '시즌 결산 모드 v' + d.mod : '';
    var crest = $('crest');
    crest.onerror = function () { crest.hidden = true; };
    if (d.hasCrest) { var src = '/img/crest?v=' + encodeURIComponent(d.club || ''); if (crest.getAttribute('src') !== src) { crest.hidden = false; crest.src = src; } } else crest.hidden = true;

    var banner = $('banner');
    if (d.phase === 'review') {
      banner.hidden = false;
      banner.innerHTML = '<div><b>🏁 시즌 종료</b><span>' + esc(d.season || '') + ' 시즌 결산이 준비됐어요.</span><button type="button" id="toReport">결산 보기</button></div>';
      $('toReport').onclick = function () { setMode('report', true); };
    } else banner.hidden = true;

    // One tab failing on unusual data never blanks the others.
    [['now', renderNow, '현황을'], ['predict', renderPredict, '예측을'], ['squad', renderSquad, '스쿼드를'], ['stats', renderStatsRoom, '선수 기록을'],
      ['records', renderRecords, '기록을'], ['market', renderMarket, '이적 정보를'], ['ach', renderAch, '업적을'], ['story', renderStory, '스토리를'], ['diary', renderDiary, '다이어리를'], ['trophy', renderTrophy, '트로피룸을'], ['youth', renderYouth, '유소년 정보를'], ['cards', renderCards, '카드를'], ['fans', renderFans, '팬 투표를'], ['club', renderClub, '클럽하우스를'], ['desk', renderDesk, '영입 데스크를']].forEach(function (t) {
      // A note being typed is not wiped by new data: that tab is drawn again next time.
      var typing = document.activeElement && /input|textarea/i.test(document.activeElement.tagName) && document.activeElement.value && $('view-' + t[0]).contains(document.activeElement);
      if (typing) return;
      try { t[1](d); balanceCols($('view-' + t[0])); }
      catch (e) {
        $('view-' + t[0]).innerHTML = '<div class="card"><p class="empty">' + t[2] + ' 그리지 못했어요. 잠시 뒤 자동으로 다시 시도해요.</p></div>';
        if (window.console) console.error('Yagobi', t[0], e);
        diagError('화면 ' + t[0], e);
      }
    });
    if (!$('drawer').hidden && state.player) { try { openPlayer(state.player); } catch (e) { closePlayer(); } }
    if (isMini) { try { renderMini(d); } catch (e) { } }
    if (first || (phaseChanged && !state.userChose)) setMode(defaultMode(d), false);
    else if (state.mode === 'report') loadReport(false);
  }

  // ── Now ────────────────────────────────────────────────────
  // Continental places by their real short names where the league's continent is known (UCL / UEL / UECL in Europe,
  // ACLE / ACL2 in Asia …); otherwise the neutral "대륙 대회 1·2·3".
  var ZONE_CONT = [
    [/잉글랜드|스코틀랜드|웨일스|북아일랜드|아일랜드|스페인|독일|이탈리아|프랑스|네덜란드|포르투갈|벨기에|튀르키예|터키|그리스|오스트리아|스위스|덴마크|스웨덴|노르웨이|핀란드|아이슬란드|폴란드|체코|슬로바키아|헝가리|루마니아|불가리아|세르비아|크로아티아|슬로베니아|보스니아|몬테네그로|마케도니아|알바니아|코소보|우크라이나|러시아|벨라루스|이스라엘|키프로스|몰타|룩셈부르크|라트비아|리투아니아|에스토니아|조지아|아르메니아|아제르바이잔|카자흐스탄|몰도바|안도라|산마리노|지브롤터|페로|리히텐슈타인|England|Scotland|Wales|Ireland|Spain|Germany|Italy|France|Netherlands|Portugal|Belgium|Türkiye|Turkey|Greece|Austria|Switzerland|Denmark|Sweden|Norway|Poland|Czech|Croatia|Serbia|Ukraine|Russia/i, ['UCL', 'UEL', 'UECL']],
    [/대한민국|한국|일본|중국|호주|오스트레일리아|사우디|카타르|아랍에미리트|이란|이라크|우즈베키스탄|태국|베트남|말레이시아|인도네시아|인도|싱가포르|홍콩|요르단|바레인|쿠웨이트|오만|Korea|Japan|China|Australia|Saudi|Qatar|Emirates|Iran|Thailand|Vietnam|India/i, ['ACLE', 'ACL2', 'ACGL']],
    [/브라질|아르헨티나|우루과이|칠레|콜롬비아|페루|에콰도르|파라과이|볼리비아|베네수엘라|Brazil|Argentina|Uruguay|Chile|Colombia|Peru|Ecuador|Paraguay|Bolivia|Venezuela/i, ['리베르타도레스', '수다메리카나', '대륙 대회 3']],
    [/미국|캐나다|멕시코|코스타리카|온두라스|파나마|자메이카|United States|USA|Canada|Mexico/i, ['챔피언스컵', '리그스컵', '대륙 대회 3']],
    [/이집트|모로코|튀니지|알제리|남아프리카|나이지리아|가나|세네갈|카메룬|코트디부아르|Egypt|Morocco|Tunisia|Algeria|South Africa|Nigeria|Ghana/i, ['CAF CL', 'CAF CC', '대륙 대회 3']]
  ];
  function zoneConts() { var n = ''; try { n = state.data ? leagueNation(state.data) || '' : ''; } catch (e) { n = ''; } for (var i = 0; i < ZONE_CONT.length; i++) if (n && ZONE_CONT[i][0].test(n)) return ZONE_CONT[i][1]; return ['대륙 대회', '대륙 대회 2', '대륙 대회 3']; }
  function zoneLabel(z) { var c = zoneConts(); return { champion: '우승', europe: c[0], europe2: c[1], europe3: c[2], up: '승격', playoff: '플레이오프', down: '강등' }[z] || ''; }

  function renderNow(d) {
    var s = d.status || {}, v = $('view-now');
    var mineRow = (d.table || []).filter(function (r) { return r.mine; })[0];
    var gapLabel = s.position === 1 ? '2위와 차이' : '선두와 차이';
    var gapValue = s.gap == null ? '–' : (s.gap > 0 ? '+' : '') + s.gap;
    // When we lead, compare with second place (from the table, so the name and points are right).
    var second = s.position === 1 ? (d.table || []).filter(function (r) { return !r.mine && r.pos === 2; })[0] : null;
    if (second && second.points != null && s.points != null) gapValue = '+' + (s.points - second.points);
    var gapSub = s.position === 1 ? (second ? esc(second.team) + '보다 앞서요' : s.leader ? esc(s.leader) + '보다 앞서요' : '') : s.leader ? esc(s.leader) : '';
    var form = (s.form || '').slice(-5).split('').map(function (c) { return '<b class="' + c + '">' + { W: '승', D: '무', L: '패' }[c] + '</b>'; }).join('');
    var run = s.winRun >= 2 ? s.winRun + '연승 중' : s.unbeatenRun >= 3 ? s.unbeatenRun + '경기 무패' : '';
    var mk = d.market || {}, hasMoney = mk.transferBudget != null || mk.wageBudget != null || mk.wages != null;
    var moneyKpi = hasMoney ? '<div class="kpi kpi-money" data-go="market" title="눌러서 이적시장 보기"><span>이적 · 주급 예산</span><strong class="num">' + esc(mk.transferBudget != null ? mk.transferBudget : '–') + '</strong><em>주급 ' + (mk.wageLeft ? (mk.wageLeftRaw < 0 ? '<b class="dn">초과 ' + esc(mk.wageLeft.replace(/^-/, '')) + '</b>' : '여유 ' + esc(mk.wageLeft)) : esc(mk.wages || '–') + (mk.wageBudget ? ' / ' + esc(mk.wageBudget) : '')) + '</em></div>' : '';
    var html = '<div class="kpis' + (hasMoney ? ' k7' : '') + '">'
      + kpi('리그 순위', s.position ? s.position + '<small style="font-size:15px;color:var(--muted)"> / ' + (s.size || '–') + '</small>' : '–', mineRow && mineRow.zone ? zoneLabel(mineRow.zone) + ' 권' : (d.division || ''), mineRow && mineRow.zone ? 'zone-' + mineRow.zone : '')
      + kpi('승점', num(s.points), s.played + '경기 · ' + s.won + '승 ' + s.drawn + '무 ' + s.lost + '패')
      + kpi('경기당 승점', s.played ? num(s.ppg, 2) : '–', '득점 ' + num(s.goalsFor) + ' · 실점 ' + num(s.goalsAgainst))
      + kpi('시즌 페이스', s.pace != null ? '약 ' + num(s.pace) + '점' : '–', s.remaining != null ? '남은 리그 ' + s.remaining + '경기' : '')
      + kpi(gapLabel, gapValue === '–' ? gapValue : gapValue + '<small style="font-size:15px;color:var(--muted)">점</small>', gapSub)
      + safeCard(function () { return targetKpi(d); })
      + moneyKpi + '</div>';
    var aiNote = safeCard(function () { return aiPreviewNote(d); }), pvCard = (d.next || []).length ? safeCard(function () { return previewCard(d, d.next[0], strengths(d), 'compact'); }) : '', briefHtml = safeCard(function () { return briefCard(d, pvCard); }), pvInBrief = !!pvCard && briefHtml.indexOf('bf-ai') >= 0;
    html = safeCard(function () { return todayCard(d); }) + safeCard(function () { return liveMatchCard(d); }) + safeCard(function () { return deadlineCard(d); }) + html + briefHtml + safeCard(function () { return bigMatchCard(d); });

    html += '<div class="cols now3"><div class="stack">' + safeCard(function () { return tableCard(d); }) + safeCard(function () { return predWidget(d); }) + safeCard(function () { return milestonesCard(d); }) + '</div><div class="now-side"><div class="stack">'
      + (pvInBrief ? safeCard(function () { return monthCard(d); }) : safeCard(function () { return previewCard(d, (d.next || [])[0], strengths(d), 'compact'); })) + '<div class="card"><h3>시즌 흐름<small>선: 순위 · 면: 누적 승점</small></h3>' + safeCard(function () { return chartSvg(d.chart, true); }) + '</div>' + '<div class="card sides-c"><h3>홈 요새 · 원정 군단</h3>' + safeCard(function () { return sidesHtml(d.sides); }) + '</div>' + '</div><div class="stack">' + safeCard(function () { return scoutCard(d); }) + aiNote + safeCard(function () { return punditGameCard(d); }) + safeCard(function () { return pressNowCard(d); }) + safeCard(function () { return totwNowCard(d); }) + safeCard(function () { return fvNowCard(d); }) + safeCard(function () { return cardsNowCard(d); }) + safeCard(function () { return moneyCard(d); }) + safeCard(function () { return roomBrief(d); }) + safeCard(function () { return notesCard(d); }) + safeCard(function () { return insightsCard(d); }) + (pvInBrief ? '' : safeCard(function () { return monthCard(d); })) + safeCard(function () { return achFeedCard(d, false); })
      + ((d.cupRuns || []).length ? '' : safeCard(function () { return cupsCard(d); })) + '</div></div></div>'
      + safeCard(function () { return cupRunsHtml(d); });
    setView(v, html);
    [].forEach.call(v.querySelectorAll('#predTabs button'), function (b) { b.onclick = function () { state.predTab = b.getAttribute('data-t'); renderNow(state.data); }; });
    var all = $('predAll'); if (all) all.onclick = function () { state.userChose = true; showView('predict'); window.scrollTo(0, 0); };
  }

  // "Next target": points to the nearest better zone (or the place above), and the cushion to what lies below.
  function targetKpi(d) {
    var T = (d.table || []).filter(function (r) { return r.pos && r.points != null; }).sort(function (a, b) { return a.pos - b.pos; }), me = T.filter(function (r) { return r.mine; })[0];
    if (!me) return kpi('다음 목표', '–', '');
    var small = function (t) { return '<small style="font-size:15px;color:var(--muted)">' + t + '</small>'; };
    var above = T.filter(function (r) { return r.pos < me.pos && (r.zone || '') !== (me.zone || '') && r.zone && r.zone !== 'down'; }).pop() || T.filter(function (r) { return r.pos === me.pos - 1; })[0];
    var below = T.filter(function (r) { return r.pos > me.pos && (r.zone || '') !== (me.zone || ''); })[0], down = T.filter(function (r) { return r.zone === 'down' && r.pos > me.pos; })[0];
    var sub = me.zone === 'down' ? (function () { var safe = T.filter(function (r) { return r.zone !== 'down'; }).pop(); return safe ? '잔류권 ' + safe.pos + '위와 ' + (safe.points - me.points) + '점 차' : ''; })()
      : below && me.zone ? zoneLabel(me.zone) + ' 밖 ' + below.pos + '위와 +' + (me.points - below.points) + '점' : down ? '강등권과 +' + (me.points - down.points) + '점' : '';
    // In the drop zone: the headline is the gap to safety. Near it (within 6 points, or closer to it than to the next target): the cushion.
    if (me.zone === 'down') { var safe = T.filter(function (r) { return r.zone !== 'down'; }).pop(); if (safe) return kpi('잔류 (' + safe.pos + '위)까지', Math.max(0, safe.points - me.points) + small('점'), '지금 강등권 · ' + esc(safe.team || ''), 'zone-down'); }
    if (down && !me.zone) { var cush = me.points - down.points, up = above ? above.points - me.points : 99; if (cush <= 6 || cush < up) return kpi('강등권과 차이', '+' + cush + small('점'), down.pos + '위 ' + esc(down.team || '') + (above && above.zone ? ' · ' + zoneLabel(above.zone) + '까지 ' + up + '점' : ''), cush <= 3 ? 'zone-down' : ''); }
    if (!above) return kpi('선두 유지', below ? '+' + (me.points - T[1].points) + small('점') : '–', '2위 ' + esc((T[1] || {}).team || '') + '와의 차이');
    var gap = above.points - me.points, name = above.zone && above.zone !== me.zone ? zoneLabel(above.zone) + ' (' + above.pos + '위)' : above.pos + '위';
    return kpi(name + '까지', (gap <= 0 ? '동률' : gap + small('점')), sub || esc(above.team || ''));
  }
  function kpi(label, value, sub, cls) {
    return '<div class="kpi ' + (cls || '') + '"><span>' + esc(label) + '</span><strong class="num">' + value + '</strong><em>' + (sub || '') + '</em></div>';
  }

  function tableCard(d) {
    var rows = d.table || [];
    if (!rows.length) return '<div class="card"><h3>리그 순위표</h3><p class="empty">순위표를 아직 읽지 못했어요.</p></div>';
    var zones = {}, nextOpp = ((d.next || []).filter(function (g) { return g.league; })[0] || {}).opp, anyForm = false;
    var body = rows.map(function (r) {
      if (r.zone) zones[r.zone] = 1;
      var f = (r.form || '').split(''); if (f.length) anyForm = true;
      var boxes = '';
      for (var i = 0; i < 5; i++) {
        var c = f[f.length - 5 + i];
        boxes += c ? '<b class="fb ' + c + (i === 4 ? ' last' : '') + '">' + { W: '승', D: '무', L: '패' }[c] + '</b>' : '<b class="fb none" title="아직 기록 전 — Yagobi를 켠 뒤 경기부터 모여요"></b>';
      }
      var logo = r.logo != null ? '<img src="/img/club/' + r.logo + '" alt="" onerror="this.style.visibility=\'hidden\'">' : '<i class="nologo"></i>';
      return '<tr class="' + (r.mine ? 'mine' : '') + '"><td class="zone ' + (r.zone ? 'z-' + r.zone : '') + '"></td><td class="num pos">' + (r.pos || '') + '</td>'
        + '<td><span class="team">' + logo + '<span class="tn">' + esc(r.team) + '</span>' + (r.team === nextOpp ? '<span class="nx-tag">다음 상대</span>' : '') + '</span></td>'
        + '<td class="r num">' + r.played + '</td><td class="r num">' + r.won + '</td><td class="r num">' + r.drawn + '</td><td class="r num">' + r.lost + '</td>'
        + '<td class="r num dim">' + (r.gf != null ? r.gf + '-' + r.ga : '') + '</td><td class="r num">' + (r.gd > 0 ? '+' : '') + r.gd + '</td>'
        + '<td class="r num pts">' + (r.points == null ? '' : r.points) + '</td><td class="formcol"><span class="fbs">' + boxes + '</span></td></tr>';
    }).join('');
    var legend = Object.keys(zones).map(function (z) { return '<span><i class="dot z-' + z + '"></i>' + zoneLabel(z) + '</span>'; }).join('');
    return '<div class="card ltable">' + leagueHead(d) + '<div style="overflow:auto"><table><thead><tr><th></th><th>#</th><th>팀</th>'
      + '<th class="r">경기</th><th class="r">승</th><th class="r">무</th><th class="r">패</th><th class="r">+/-</th><th class="r">득실</th><th class="r">승점</th><th class="formcol">최근 5경기' + (d.formAllComps ? ' <small>(전체 대회)</small>' : '') + '</th></tr></thead><tbody>'
      + body + '</tbody></table></div>' + '<div class="zlegend">' + legend + '</div>'
      + (anyForm && rows.some(function (r) { return !r.mine && (r.form || '').length < Math.min(5, r.played || 0); }) ? '<p class="note">ℹ️ 게임 순위표는 다른 팀의 승·무·패 합계만 알려 줘서, 다른 팀 최근 경기는 Yagobi를 켠 뒤부터 라운드마다 모아 채워요. 몇 라운드 지나면 5칸이 다 차요. (우리 팀은 경기 기록에서 바로 가져와요)</p>' : '') + '</div>';
  }

  // League name, logo and country above the table.
  var leagueNations = [
    [/premier league|프리미어 ?리그/i, '잉글랜드'], [/championship|챔피언십/i, '잉글랜드'], [/efl league|리그 ?원|리그 ?투|national league|내셔널 ?리그/i, '잉글랜드'],
    [/la ?liga|라 ?리가|laliga/i, '스페인'], [/serie [ab]|세리에/i, '이탈리아'], [/bundesliga|분데스리가/i, '독일'],
    [/ligue [12]|리그 ?앙|리그 ?되/i, '프랑스'], [/eredivisie|에레디비시/i, '네덜란드'], [/liga portugal|프리메이라|리가 ?포르투갈/i, '포르투갈'],
    [/scottish|스코티시|스코틀랜드/i, '스코틀랜드'], [/s[üu]per lig|쉬페르/i, '튀르키예'], [/k ?league|k리그/i, '대한민국'],
    [/j1|j\.? ?league|j리그/i, '일본'], [/major league soccer|^mls/i, '미국'], [/jupiler|pro league|주필러/i, '벨기에'], [/saudi|사우디/i, '사우디아라비아']];
  function leagueNation(d) {
    if (d.nation) return d.nation;
    for (var i = 0; i < leagueNations.length; i++) if (leagueNations[i][0].test(d.division || '')) return leagueNations[i][1];
    return '';
  }
  function leagueHead(d) {
    var logo = d.hasLeagueLogo ? '<img class="lg-logo" src="/img/league" alt="" onerror="this.outerHTML=\'<span class=lg-logo>🏆</span>\'">' : '<span class="lg-logo">🏆</span>';
    var nation = leagueNation(d), mine = (d.table || []).filter(function (r) { return r.mine; })[0];
    return '<div class="lg-head">' + logo + '<div><b>' + esc(d.division || '리그') + '</b><span>' + esc([nation, d.season].filter(Boolean).join(' · ')) + '</span>' + (d.leagueObjective ? '<span class="lg-obj">목표 · ' + esc(d.leagueObjective) + '</span>' : '') + '</div>'
      + (mine ? '<div class="lg-me"><span>우리 순위</span><b>' + mine.pos + '위</b></div>' : '') + '</div>';
  }

  function gamesCard(title, games, played) {
    games = games || [];
    var body = games.length ? games.map(function (g) {
      var right = played
        ? '<span class="score ' + g.res + '">' + g.gf + '-' + g.ga + (g.penWin ? ' (승부차기 승)' : g.penLoss ? ' (승부차기 패)' : '') + '</span>'
        : (function () { var df = g.league ? difficulty(state.data, g.opp) : null; return '<span class="gright">' + (df ? '<span class="fdr f' + df + '" title="상대 순위로 본 난이도 (1 쉬움 · 5 어려움)">난이도 ' + df + '</span>' : '') + '<span class="pill">' + esc(g.stage || (g.league ? '리그' : '컵')) + '</span></span>'; })();
      return '<div class="game"><span class="when">' + md(g.date) + '</span><div class="vs"><b><span class="ha ' + (g.home ? 'h' : '') + '">' + (g.home ? '홈' : '원정') + '</span>'
        + (g.logo != null ? '<img class="glogo" src="/img/club/' + g.logo + '" alt="" onerror="this.remove()">' : '') + esc(g.opp) + '</b><span>' + esc(g.comp || '') + (played && g.stage ? ' · ' + esc(g.stage) : '') + '</span></div>' + right + '</div>';
    }).join('') : '<p class="empty">' + (played ? '아직 치른 경기가 없어요.' : '남은 일정이 없어요.') + '</p>';
    return '<div class="card"><h3>' + esc(title) + '</h3><div class="games">' + body + '</div></div>';
  }

  function cupsCard(d) {
    var cups = d.cups || [];
    if (!cups.length) return '';
    return '<div class="card"><h3>컵 대회</h3><div class="cups">' + cups.map(function (c) {
      var o = c.winner ? '우승' : c.outcome || '진행 중';
      var cls = c.winner ? 'gold' : /탈락|Out|elendi/.test(o) ? 'bad' : /진출|Through|yüksel|진행/.test(o) ? 'good' : '';
      return '<div class="cup"><span>' + esc(c.name) + '</span><span class="pill ' + cls + '">' + esc(o) + '</span></div>';
    }).join('') + '</div></div>';
  }

  function sidesHtml(sides) {
    sides = sides || [];
    if (!sides.length) return '<p class="empty">홈·원정 경기가 쌓이면 나와요.</p>';
    return '<div class="sides">' + sides.map(function (s) {
      var ladder = (s.levels || []).map(function (_, i) { return '<i class="' + (!s.locked && i <= s.level ? 'on' : '') + '"></i>'; }).join('');
      return '<div class="side"><span class="t">' + esc(s.title) + '</span><div class="g">' + esc(s.icon || '') + ' ' + esc(s.locked ? '등급 준비 중' : s.grade) + '</div>'
        + '<div class="ladder">' + ladder + '</div><div class="d">' + esc(s.detail || '') + '</div>' + (s.next ? '<div class="d" style="margin-top:4px">' + esc(s.next) + '</div>' : '') + '</div>';
    }).join('') + '</div>';
  }

  function chartSvg(c, small) {
    if (!c || !c.rounds || c.rounds.length < 2) return '<p class="empty">리그 2경기를 치르면 그래프가 나와요.</p>';
    var W = small ? 440 : 760, H = small ? 190 : 230, L = small ? 26 : 34, R = 12, T = 12, B = 26, n = Math.max(c.length || 0, c.rounds.length), teams = Math.max(2, c.teams || 20);
    var maxPts = Math.max(3, n * 3 * 0.75, c.rounds[c.rounds.length - 1].points);
    function x(r) { return L + (r - 0.5) * ((W - L - R) / n); }
    function yPos(p) { return T + (p - 1) / (teams - 1) * (H - T - B); }
    function yPts(p) { return H - B - p / maxPts * (H - T - B); }
    var grid = '', i;
    [1, Math.round(teams / 4), Math.round(teams / 2), Math.round(teams * 3 / 4), teams].forEach(function (p) {
      grid += '<line class="grid-line" x1="' + L + '" x2="' + (W - R) + '" y1="' + yPos(p) + '" y2="' + yPos(p) + '"/><text x="' + (L - 6) + '" y="' + (yPos(p) + 4) + '" text-anchor="end">' + p + '</text>';
    });
    var step = small ? (n <= 12 ? 2 : 5) : n <= 12 ? 1 : n <= 24 ? 2 : 5, axis = '';
    for (i = 1; i <= n; i++) if (i === 1 || i === n || i % step === 0) axis += '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + i + '</text>';
    var area = 'M' + x(c.rounds[0].round) + ' ' + (H - B);
    c.rounds.forEach(function (r) { area += ' L' + x(r.round) + ' ' + yPts(r.points); });
    area += ' L' + x(c.rounds[c.rounds.length - 1].round) + ' ' + (H - B) + ' Z';
    var line = '', dots = '', open = false;
    c.rounds.forEach(function (r) {
      if (r.pos == null) { open = false; return; }
      line += (open ? ' L' : ' M') + x(r.round) + ' ' + yPos(r.pos); open = true;
      dots += '<circle cx="' + x(r.round) + '" cy="' + yPos(r.pos) + '" r="3.4" fill="' + ({ W: 'var(--win)', D: 'var(--draw)', L: 'var(--loss)' }[r.res] || 'var(--draw)') + '"><title>' + r.round + 'R · ' + r.pos + '위 · 승점 ' + r.points + '</title></circle>';
    });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="시즌 흐름">' + grid + '<path class="pts" d="' + area + '"/>'
      + (line ? '<path class="pos" d="' + line.trim() + '"/>' : '') + dots + axis + '</svg>';
  }

  // ── Squad ──────────────────────────────────────────────────
  var columns = [
    { k: 'name', t: '선수' }, { k: 'pos', t: '포지션' }, { k: 'age', t: '나이', r: 1 }, { k: 'apps', t: '출전', r: 1 }, { k: 'starts', t: '선발', r: 1 },
    { k: 'goals', t: '골', r: 1 }, { k: 'assists', t: '도움', r: 1 }, { k: 'gpa', t: '공격P/경기', r: 1 }, { k: 'rating', t: '평점', r: 1 },
    { k: 'minutes', t: '출전 시간', r: 1 }, { k: 'card', t: '카드', r: 1 }, { k: 'contract', t: '계약 만료' }];

  function contractClass(c, gameDate) {
    if (!c || !gameDate) return '';
    var days = (Date.parse(c) - Date.parse(gameDate)) / 86400000;
    return days < 0 ? '' : days <= 183 ? 'exp soon' : days <= 365 ? 'exp' : '';
  }

  function renderSquad(d) {
    var v = $('view-squad'), q = state.squad;
    var players = (d.squad || []).map(function (p) { var o = Object.assign({}, p); o.gpa = p.apps ? (p.goals + p.assists) / p.apps : 0; return o; });
    var hurt = players.filter(function (p) { return p.injured; }).length;
    var expiring = players.filter(function (p) { return contractClass(p.contract, d.gameDate); }).length;
    var u21 = players.filter(function (p) { return p.age && p.age <= 21; }).length;
    var ages = players.filter(function (p) { return p.age; });
    var avgAge = ages.length ? ages.reduce(function (a, p) { return a + p.age; }, 0) / ages.length : 0;
    var list = players.filter(function (p) {
      if (q.filter === 'injured' && !p.injured) return false;
      if (q.filter === 'contract' && !contractClass(p.contract, d.gameDate)) return false;
      if (q.filter === 'u21' && !(p.age && p.age <= 21)) return false;
      if (q.filter === 'regular' && !(p.starts >= 1)) return false;
      return !q.q || (p.name || '').toLowerCase().indexOf(q.q.toLowerCase()) >= 0;
    });
    list.sort(function (a, b) {
      var x = a[q.sort], y = b[q.sort];
      if (q.sort === 'name' || q.sort === 'pos' || q.sort === 'contract') { x = x || '~'; y = y || '~'; return q.asc ? String(x).localeCompare(String(y), 'ko') : String(y).localeCompare(String(x), 'ko'); }
      x = x == null ? -1 : x; y = y == null ? -1 : y; return q.asc ? x - y : y - x;
    });
    var head = '<div class="kpis">' + kpi('스쿼드', players.length + '명', 'U21 ' + u21 + '명') + kpi('평균 나이', avgAge ? num(avgAge, 1) + '세' : '–', '')
      + kpi('부상', hurt + '명', hurt ? '스쿼드 화면에서 확인' : '모두 출전 가능') + kpi('계약 1년 이내', expiring + '명', expiring ? '재계약 검토' : '')
      + kpi('팀 평균 평점', (function () { var m = 0, w = 0; players.forEach(function (p) { if (p.rating > 0 && p.minutes) { m += p.rating * p.minutes; w += p.minutes; } }); return w ? rtChip(m / w) : '–'; })(), '출전 시간 가중 평균')
      + kpi('선발 기용', players.filter(function (p) { return p.starts >= 1; }).length + '명', '한 번이라도 선발 출전') + '</div>';
    var tools = '<div class="toolbar"><div class="seg" id="squadFilter">' + [['all', '전체'], ['regular', '선발 출전'], ['injured', '부상'], ['contract', '계약 1년 이내'], ['u21', 'U21']].map(function (f) {
      return '<button type="button" data-f="' + f[0] + '" class="' + (q.filter === f[0] ? 'on' : '') + '">' + f[1] + '</button>'; }).join('') + '</div>'
      + '<span class="hint">선수를 누르면 상세 정보</span><button type="button" class="ghost" data-export="squad">⬇ CSV</button><input class="search" id="squadSearch" type="search" placeholder="선수 이름 검색" value="' + esc(q.q) + '"></div>';
    var thead = '<tr>' + columns.map(function (c) { return '<th data-k="' + c.k + '" class="' + (c.r ? 'r ' : '') + (q.sort === c.k ? 'sorted' + (q.asc ? ' asc' : '') : '') + '">' + c.t + '</th>'; }).join('') + '</tr>';
    var rows = list.map(function (p) {
      var initials = (p.name || '?').split(' ').map(function (w) { return w.charAt(0); }).join('').slice(0, 2);
      var face = p.id != null ? '<img class="face" loading="lazy" src="/img/face/' + p.id + '" alt="" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="initials" hidden>' + esc(initials) + '</span>' : '<span class="initials">' + esc(initials) + '</span>';
      var rt = rtChip(p.rating);
      return '<tr class="click" data-pid="' + esc(p.name) + '"><td><span class="player">' + face + '<span>' + esc(p.name) + (p.injured ? '<span class="tag inj">부상</span>' : '') + (p.joinedMid ? '<span class="tag new">시즌 중 합류</span>' : '') + '</span></span></td>'
        + '<td>' + esc(p.pos || '–') + '</td><td class="r num">' + (p.age || '–') + '</td><td class="r num">' + p.apps + '</td><td class="r num">' + p.starts + '</td>'
        + '<td class="r num">' + p.goals + '</td><td class="r num">' + p.assists + '</td><td class="r num">' + (p.apps ? num(p.gpa, 2) : '–') + '</td><td class="r">' + rt + '</td>'
        + '<td class="r num">' + num(p.minutes) + '</td><td class="r">' + (p.card ? '<span class="ovr">' + p.card + '</span>' : '–') + '</td>'
        + '<td class="' + contractClass(p.contract, d.gameDate) + '">' + (p.contract ? ymd(p.contract) : '–') + '</td></tr>';
    }).join('');
    v.innerHTML = head + '<div class="cols pitch-cols">' + pitchHtml(d) + leadersHtml(players, ['rating', 'goals', 'assists']) + '</div>' + safeCard(function () { return roomCard(d); }) + tools + '<div class="squad-wrap"><table class="squad"><thead>' + thead + '</thead><tbody>' + (rows || '<tr><td colspan="12" class="empty">조건에 맞는 선수가 없어요.</td></tr>') + '</tbody></table></div>'
      + (d.injuries && d.injuries.length ? '<div class="card" style="margin-top:14px"><h3>부상자 명단</h3><div class="games">' + d.injuries.map(function (i) {
        return '<div class="game"><span class="when">부상</span><div class="vs"><b>' + esc(i.player) + '</b><span>' + esc(i.what || '') + '</span></div><span class="pill bad">' + esc(i.duration || (i.days ? i.days + '일' : '')) + '</span></div>'; }).join('') + '</div></div>' : '');
    [].forEach.call(v.querySelectorAll('#pitchMode button'), function (b) { b.onclick = function () { state.pitchMode = b.getAttribute('data-m'); renderSquad(state.data); }; });
    [].forEach.call(v.querySelectorAll('#squadFilter button'), function (b) { b.onclick = function () { q.filter = b.getAttribute('data-f'); renderSquad(state.data); }; });
    var search = $('squadSearch');
    search.oninput = function () { q.q = search.value; var pos = search.selectionStart; renderSquad(state.data); var s2 = $('squadSearch'); s2.focus(); try { s2.setSelectionRange(pos, pos); } catch (e) { } };
    [].forEach.call(v.querySelectorAll('th[data-k]'), function (th) { th.onclick = function () { var k = th.getAttribute('data-k'); if (q.sort === k) q.asc = !q.asc; else { q.sort = k; q.asc = k === 'name' || k === 'pos' || k === 'contract'; } renderSquad(state.data); }; });
  }

  // ── Achievements ───────────────────────────────────────────
  function renderAch(d) {
    var a = d.achievements, v = $('view-ach');
    if (!a) { v.innerHTML = '<div class="card"><p class="empty">업적 정보가 아직 없어요.</p></div><div style="margin-top:14px">' + safeCard(function () { return yAchCard(d); }) + '</div>'; return; }
    var feed = achFeedCard(d, true);
    var pct = a.codexTotal ? Math.round(a.codexEarned * 100 / a.codexTotal) : 0;
    var html = '<div class="ach-head"><div class="card"><h3>이번 시즌 업적</h3><div style="font-size:24px;font-weight:900">' + esc(a.score || (a.earned.length + '개')) + '</div>'
      + '<p class="empty" style="padding:4px 0 10px">' + esc(a.rank || '') + '</p><div style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--muted)"><span>도감 달성률</span><b style="color:var(--ink)">' + a.codexEarned + ' / ' + a.codexTotal + ' · ' + pct + '%</b></div>'
      + '<div class="bar" style="margin-top:6px"><i style="width:' + pct + '%"></i></div></div>'
      + '<div class="card"><h3>분류별 달성</h3><div class="cats">' + (a.categories || []).map(function (c) {
        var p = c.total ? Math.round(c.earned * 100 / c.total) : 0;
        return '<div class="cat"><div><span>' + esc(c.label) + '</span><b>' + c.earned + '/' + c.total + '</b></div><div class="bar"><i style="width:' + p + '%"></i></div></div>'; }).join('') + '</div></div></div>';
    html += '<div class="card"><h3>이번 시즌 달성<small>' + a.earned.length + '개</small></h3>' + (a.earned.length ? '<div class="badges">' + a.earned.map(function (b) {
      var next = b.next ? '<div class="nx">' + esc(b.next) + (b.progress != null ? '<div class="bar"><i style="width:' + Math.round(b.progress * 100) + '%"></i></div>' : '') + '</div>' : '';
      return '<div class="badge ' + esc(b.tier) + '"><span class="c">' + esc(b.category || '') + '</span><b>' + esc(b.name) + (b.first ? '<span class="first">첫 달성</span>' : '') + '</b><p>' + esc(b.detail || '') + '</p>' + next + '</div>';
    }).join('') + '</div>' : '<p class="empty">아직 달성한 업적이 없어요. 시즌 중에는 끝까지 잃지 않는 업적만 먼저 나와요.</p>') + '</div>';
    if (a.near && a.near.length) html += '<div class="card" style="margin-top:14px"><h3>조금만 더!</h3><div class="near">' + a.near.map(function (n) {
      var pc = Math.round((n.progress || 0) * 100);
      return '<div><span><b>' + esc(n.name) + '</b><span>' + esc(n.detail || '') + '</span></span><div class="nbar"><div class="bar"><i style="width:' + pc + '%"></i></div><b>' + pc + '%</b></div></div>'; }).join('') + '</div></div>';
    var side = d.level || d.missions;
    // Row 1: level beside "what to go for next"; row 2: recent achievements beside the season missions.
    var recs = (a.near || []).map(function (n) { return { n: n.name, t: n.detail || '', p: n.progress || 0 }; })
      .concat((a.earned || []).filter(function (b) { return b.next && b.progress != null; }).map(function (b) { return { n: b.name, t: b.next, p: b.progress, up: true }; }))
      .sort(function (x, y) { return y.p - x.p; }).slice(0, 4);
    var recCard = '<div class="card ach-rec"><h3>🎯 추천 목표<small>지금 가장 가까운 것부터</small></h3>'
      + (d.level && d.level.next ? '<div class="ar-lv">⬆️ <b>' + esc(d.level.next) + '</b></div>' : '')
      + (recs.length ? recs.map(function (r) { var pc = Math.max(0, Math.min(100, Math.round(r.p * 100))); return '<div class="ar-row"><span><b>' + esc(r.n) + (r.up ? ' <i>다음 등급</i>' : '') + '</b><small>' + esc(r.t) + '</small></span><div class="bar"><i style="width:' + pc + '%"></i></div><em>' + pc + '%</em></div>'; }).join('')
        : '<p class="empty">가까운 업적이 생기면 여기에 나와요. 아래 <b>챌린지</b>에서 직접 목표를 골라 볼 수도 있어요.</p>')
      + '</div>';
    var top = '<div class="cols eq even" style="margin-bottom:14px">' + safeCard(function () { return levelCard(d, false); }) + recCard + '</div>'
      + '<div class="cols eq even" style="margin-bottom:14px">' + (feed ? feed.replace('achfeed wide', 'achfeed') : safeCard(function () { return milestonesCard(d); })) + safeCard(function () { return missionsCard(d); }) + '</div>';
    v.innerHTML = (side ? top : (feed ? feed.replace('class="card achfeed wide"', 'class="card achfeed wide" style="margin-bottom:14px"') : '')) + html
      + '<div style="margin-top:14px">' + safeCard(function () { return challengeCard(d); }) + '</div>'
      + '<div style="margin-top:14px">' + safeCard(function () { return yAchCard(d); }) + '</div>';
  }

  // ── Ratings (club-app style colour scale) ──────────────────
  function rtClass(r) { return r >= 9 ? 'r9' : r >= 8 ? 'r8' : r >= 7 ? 'r7' : r >= 6.5 ? 'r65' : r >= 6 ? 'r6' : 'r0'; }
  // The one rating scale used everywhere (Sofascore-style): red < 6, orange 6, yellow 6.5, green 7, teal 8, blue 9.
  function rtText(r, dp) { return r > 0 ? '<b class="rtt ' + rtClass(r) + '">' + num(r, dp == null ? 2 : dp) + '</b>' : '–'; }
  function rtChip(r, big) { return r > 0 ? '<span class="rt ' + rtClass(r) + (big ? ' big' : '') + '">' + num(r, 2) + '</span>' : '–'; }
  // A face, or when the game has none: the club logo if one is given, else initials (own-club areas show the crest via CSS).
  function faceHtml(id, name, cls, logo) {
    var initials = (name || '?').split(' ').map(function (w) { return w.charAt(0); }).join('').slice(0, 2), c = cls || 'face';
    var fb = function (hid) { if (logo === 'me') logo = state.data && state.data.hasCrest ? 'me' : null;
      return logo != null ? '<img class="' + c + ' flogo" loading="lazy" src="' + (logo === 'me' ? '/img/crest' : '/img/club/' + logo) + '" alt="" onerror="this.style.visibility=\'hidden\'"' + (hid ? ' hidden' : '') + '>' : '<span class="initials ' + (cls || '') + '"' + (hid ? ' hidden' : '') + '>' + esc(initials) + '</span>'; };
    return id != null ? '<img class="' + c + '" loading="lazy" src="/img/face/' + id + '" alt="" onerror="this.hidden=true;this.nextElementSibling.hidden=false">' + fb(true) : fb(false);
  }
  function clubLogo(id) { return id != null ? '<img class="logo" src="/img/club/' + id + '" alt="" onerror="this.style.visibility=\'hidden\'">' : '<i class="logo"></i>'; }

  // ── Prediction model ───────────────────────────────────────
  // Each team's scoring and conceding pace (pulled toward the league average early in the
  // season) gives Poisson goal rates; the rest of the season is played many times.
  function strengths(d) {
    var rows = (d.table || []).filter(function (r) { return r.team; });
    var games = 0, goals = 0;
    rows.forEach(function (r) { games += r.played; goals += r.gf || 0; });
    if (rows.length < 4 || games < rows.length) return null;
    var avg = Math.max(0.6, goals / games), K = 6, map = {};
    rows.forEach(function (r) {
      map[r.team] = { att: ((r.gf || 0) + avg * K) / (r.played + K) / avg, def: ((r.ga || 0) + avg * K) / (r.played + K) / avg };
    });
    return { avg: avg, map: map, rows: rows };
  }
  function poissonTable(l) { var p = [], f = Math.exp(-l), i; for (i = 0; i <= 10; i++) { p.push(f); f = f * l / (i + 1); } return p; }
  function matchOdds(st, a, b, aHome) {
    var A = st.map[a], B = st.map[b];
    if (!A || !B) return null;
    var la = st.avg * A.att * B.def * (aHome ? 1.12 : 0.9), lb = st.avg * B.att * A.def * (aHome ? 0.9 : 1.12);
    var pa = poissonTable(la), pb = poissonTable(lb), w = 0, dr = 0, l = 0, best = [0, 0, 0], i, j, grid = [], over = 0, btts = 0;
    for (i = 0; i <= 10; i++) for (j = 0; j <= 10; j++) {
      var p = pa[i] * pb[j];
      if (i > j) w += p; else if (i === j) dr += p; else l += p;
      if (p > best[2]) best = [i, j, p];
      if (i + j >= 3) over += p;
      if (i > 0 && j > 0) btts += p;
      if (i <= 5 && j <= 5) grid.push([i, j, p]);
    }
    var t = w + dr + l;
    grid.sort(function (x, y) { return y[2] - x[2]; });
    return { win: w / t, draw: dr / t, loss: l / t, score: best[0] + '-' + best[1], xg: la, xga: lb,
      scores: grid.slice(0, 6).map(function (g) { return { a: g[0], b: g[1], p: g[2] / t }; }),
      over: over / t, btts: btts / t, cleanA: pb[0], cleanB: pa[0], attA: A.att, defA: A.def, attB: B.att, defB: B.def };
  }
  function poisson(l) { var L = Math.exp(-l), k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; }
  function simulate(d, runs) {
    var st = strengths(d);
    if (!st) return null;
    var rows = st.rows, n = rows.length, mine = rows.filter(function (r) { return r.mine; })[0];
    var total = (d.chart && d.chart.length) || (mine ? mine.played + ((d.status && d.status.remaining) || 0) : (n - 1) * 2);
    var counts = rows.map(function () { var a = []; for (var i = 0; i < n; i++) a.push(0); return a; });
    var ptsSum = rows.map(function () { return 0; }), placePts = rows.map(function () { return 0; });
    var left = rows.map(function (r) { return Math.max(0, total - r.played); });
    if (left.every(function (x) { return x === 0; })) return null;
    // Win/draw chances and expected goal difference for every pairing, worked out once
    // (exact Poisson sums); each simulated game is then a single random draw.
    var pw = [], pd = [], gdx = [];
    for (var a = 0; a < n; a++) {
      pw.push([]); pd.push([]); gdx.push([]);
      for (var b = 0; b < n; b++) {
        if (a === b) { pw[a].push(null); pd[a].push(null); gdx[a].push(null); continue; }
        var A = st.map[rows[a].team], B = st.map[rows[b].team], w2 = [], d2 = [], g2 = [];
        [1.12, 0.9].forEach(function (adv) {
          var la = st.avg * A.att * B.def * adv, lb = st.avg * B.att * A.def * (adv > 1 ? 0.9 : 1.12);
          var qa = poissonTable(la), qb = poissonTable(lb), w = 0, dr = 0, tot = 0;
          for (var x = 0; x <= 10; x++) for (var y = 0; y <= 10; y++) { var pr = qa[x] * qb[y]; tot += pr; if (x > y) w += pr; else if (x === y) dr += pr; }
          w2.push(w / tot); d2.push(dr / tot); g2.push(la - lb);
        });
        pw[a].push(w2); pd[a].push(d2); gdx[a].push(g2);
      }
    }
    // Flat tables and reused arrays: no allocation inside the loop.
    var W = new Float64Array(n * n * 2), D = new Float64Array(n * n * 2), G = new Float64Array(n * n * 2);
    for (var a2 = 0; a2 < n; a2++) for (var b2 = 0; b2 < n; b2++) for (var h2 = 0; h2 < 2; h2++) {
      if (a2 === b2) continue;
      var k2 = (a2 * n + b2) * 2 + h2; W[k2] = pw[a2][b2][h2]; D[k2] = W[k2] + pd[a2][b2][h2]; G[k2] = gdx[a2][b2][h2];
    }
    var pts = new Float64Array(n), gd = new Float64Array(n), tie = new Float64Array(n), order = [], base = rows.map(function (r) { return r.points || 0; }), baseGd = rows.map(function (r) { return r.gd; });
    for (var i0 = 0; i0 < n; i0++) order.push(i0);
    var cmp = function (x, y) { return pts[y] - pts[x] || gd[y] - gd[x] || tie[y] - tie[x]; }, span = (n - 1) * 2;
    for (var run = 0; run < runs; run++) {
      for (var t = 0; t < n; t++) {
        var p0 = base[t], g0 = baseGd[t], row0 = t * n * 2;
        for (var g = 0; g < left[t]; g++) {
          var r2 = Math.floor(Math.random() * span), o = r2 >> 1; if (o >= t) o++;
          var k = row0 + o * 2 + (r2 & 1), u = Math.random();
          // Only this team's side of the game counts: the opponent plays its own games in its own loop.
          p0 += u < W[k] ? 3 : u < D[k] ? 1 : 0;
          g0 += G[k];
        }
        pts[t] = p0; gd[t] = g0; tie[t] = Math.random();
      }
      order.sort(cmp);
      for (var place = 0; place < n; place++) { var team = order[place]; counts[team][place]++; ptsSum[team] += pts[team]; placePts[place] += pts[team]; }
    }
    var cutoffs = placePts.map(function (x) { return x / runs; });
    var zoneAt = rows.map(function (r) { return r.zone || ''; }); // zones follow the table position
    var cut = zoneCuts(zoneAt);
    return rows.map(function (r, i) {
      var probs = counts[i].map(function (c) { return c / runs; }), zones = {};
      Object.keys(cut).forEach(function (z) {
        var c = cut[z], sum = 0;
        probs.forEach(function (p, place) { if (c.down ? place >= c.from : place <= c.to) sum += p; });
        zones[z] = sum;
      });
      var likely = 0; probs.forEach(function (p, place) { if (p > probs[likely]) likely = place; });
      return { team: r.team, logo: r.logo, mine: r.mine, pos: r.pos, points: r.points, probs: probs, zones: zones, exp: ptsSum[i] / runs, likely: likely + 1, left: left[i], cutoffs: cutoffs };
    });
  }
  // Points the last team inside each target usually finishes on, and what we still need.
  function targetsCard(d, me, cuts) {
    if (!me || !me.cutoffs) return '';
    var targets = [];
    if (cuts.champion) targets.push(['🏆 우승', cuts.champion.to]);
    ['up', 'europe', 'europe2', 'europe3', 'playoff'].forEach(function (z) { if (cuts[z]) targets.push([zoneLabel(z) + ' (' + (cuts[z].to + 1) + '위)', cuts[z].to]); });
    if (cuts.down && cuts.down.from > 0) targets.push(['🛟 잔류 (' + cuts.down.from + '위)', cuts.down.from - 1]);
    if (!targets.length) return '';
    var have = me.points || 0, left = me.left || 0;
    return '<div class="card"><h3>목표별 필요 승점<small>시뮬레이션 평균 커트라인 · 남은 ' + left + '경기</small></h3><div class="tg">' + targets.map(function (t) {
      var line = Math.round(me.cutoffs[t[1]]), need = Math.max(0, line - have), per = left ? need / left : 0;
      var cls = need === 0 ? 'done' : per > 2.4 || need > left * 3 ? 'hard' : per > 1.8 ? 'mid' : 'ok';
      var say = need === 0 ? '지금 승점으로 충분' : need > left * 3 ? '남은 경기를 다 이겨도 어려워요' : '경기당 ' + num(per, 2) + '점 (' + Math.ceil(need / 3) + '승 정도)';
      return '<div class="tgr ' + cls + '"><span>' + esc(t[0]) + '</span><b>' + line + '점</b><em>' + (need ? '+' + need + '점 필요' : '확보 페이스') + '</em><small>' + say + '</small></div>';
    }).join('') + '</div></div>';
  }

  // Where each zone starts and ends in the table (0-based). Upper zones count "this place or better".
  function zoneCuts(zoneAt) {
    var cut = {};
    zoneAt.forEach(function (z, place) {
      if (!z) return;
      if (!cut[z]) cut[z] = { from: place, to: place, down: z === 'down' };
      cut[z].to = place;
    });
    return cut;
  }
  function zoneHead(z, c) {
    if (!c) return zoneLabel(z);
    if (z === 'champion') return '우승';
    if (c.down) return zoneLabel(z) + '<small>' + (c.from + 1) + '위 이하</small>';
    return zoneLabel(z) + '<small>' + (c.to + 1) + '위 이내</small>';
  }
  // One simulation per data version, shared by the 현황 card and the 예측 tab.
  function getSim(d) {
    // Only a changed table changes the forecast (a stats read alone does not).
    var key = (d.table || []).map(function (r) { return r.team + ':' + r.played + ':' + r.points + ':' + r.gf + ':' + r.ga; }).join('|') + '#' + ((d.chart && d.chart.length) || '');
    if (state.simKey === key) return state.sim;
    var n = (d.table || []).length || 20, games = (d.chart && d.chart.length) || (n - 1) * 2;
    var runs = 10000;
    try { state.sim = simulate(d, runs); } catch (e) { state.sim = null; }
    state.simRuns = runs;
    state.simKey = key;
    return state.sim;
  }

  // Compact predictions card (match-centre style): positions 1-4 or the season's outcomes.
  function predWidget(d) {
    var sim = getSim(d);
    if (!sim) return '';
    var tab = state.predTab || 'pos', n = sim.length;
    var order = sim.slice().sort(function (a, b) { return b.exp - a.exp; });
    var rows = order.slice(0, 8), mine = order.filter(function (r) { return r.mine; })[0];
    if (mine && rows.indexOf(mine) < 0) rows.push(mine);
    var cuts = zoneCuts((d.table || []).map(function (r) { return r.zone || ''; }));
    var cols;
    if (tab === 'pos') {
      // the four places that matter most for us: the top four, or the four around our likely finish
      var start = mine && mine.likely > 4 ? Math.min(n - 4, Math.max(1, mine.likely - 1)) : 1;
      cols = [0, 1, 2, 3].map(function (i) { var place = start + i; return { t: place + '위', v: function (r) { return r.probs[place - 1] || 0; } }; });
    } else {
      cols = [];
      if (cuts.champion) cols.push({ t: '우승', v: function (r) { return r.zones.champion || 0; } });
      ['up', 'europe', 'playoff'].forEach(function (z) { if (cuts[z]) cols.push({ t: zoneLabel(z) + '<small>' + (cuts[z].to + 1) + '위 이내</small>', v: function (r) { return r.zones[z] || 0; } }); });
      if (cuts.down) cols.push({ t: '강등', v: function (r) { return r.zones.down || 0; }, bad: true });
    }
    var body = rows.map(function (r, i) {
      var logo = r.logo != null ? '<img src="/img/club/' + r.logo + '" alt="" onerror="this.style.visibility=\'hidden\'">' : '<i class="nologo"></i>';
      return '<tr class="' + (r.mine ? 'mine' : '') + '"><td class="num rk">' + (order.indexOf(r) + 1) + '</td><td><span class="team">' + logo + '<span class="tn">' + esc(r.team) + '</span></span></td>'
        + cols.map(function (c) { var p = c.v(r); return '<td class="pc' + (c.bad ? ' bad' : '') + '" style="--a:' + Math.min(1, Math.sqrt(p)).toFixed(3) + '">' + (p < 0.0005 ? '–' : (p * 100).toFixed(2) + '%') + '</td>'; }).join('') + '</tr>';
    }).join('');
    return '<div class="card predw"><div class="pw-head"><h3>시즌 예측</h3><div class="seg small pill-seg" id="predTabs"><button type="button" data-t="pos" class="' + (tab === 'pos' ? 'on' : '') + '">순위 확률</button><button type="button" data-t="out" class="' + (tab === 'out' ? 'on' : '') + '">결과 확률</button></div></div>'
      + '<table><thead><tr><th>#</th><th>팀</th>' + cols.map(function (c) { return '<th class="pc-h">' + c.t + '</th>'; }).join('') + '</tr></thead><tbody>' + body + '</tbody></table>'
      + '<button type="button" class="pw-all" id="predAll">전체 예측 →</button></div>';
  }

  function simLabel() { var r = state.simRuns || 10000; return r >= 10000 ? '1만 번' : num(r) + '번'; }

  function pct(p) { return p >= 0.995 ? '99%+' : p > 0 && p < 0.005 ? '<1%' : Math.round(p * 100) + '%'; }

  // Every finishing position with its chance, and the chance of finishing at least that high.
  function probTableCard(d, me) {
    if (!me || !me.probs) return '';
    var cum = 0, mx = Math.max.apply(null, me.probs), n = me.probs.length;
    var q = function (lo, hi) { var t = 0; for (var i = lo - 1; i < hi && i < n; i++) t += me.probs[i]; return t; };
    var chips = [['🏆 우승', q(1, 1)], ['4위 이내', q(1, 4)], ['상위 절반', q(1, Math.floor(n / 2))], ['하위 절반', q(Math.floor(n / 2) + 1, n)], ['최하위 3팀', q(n - 2, n)]];
    var rows = me.probs.map(function (p, i) {
      cum += p; var z = (d.table[i] || {}).zone;
      return p < 0.001 && cum > 0.999 ? '' : p < 0.001 && cum < 0.001 ? '' : '<tr class="' + (i + 1 === me.likely ? 'likely' : '') + (i + 1 === me.pos ? ' now' : '') + '"><td><b>' + (i + 1) + '위</b>' + (i + 1 === me.pos ? ' <i>지금</i>' : '') + (i + 1 === me.likely ? ' <i class="lk">유력</i>' : '') + '</td><td class="pt-bar"><div><i class="' + (z ? 'zf-' + z : '') + '" style="width:' + Math.max(1, Math.round(p * 100 / mx)) + '%"></i></div></td><td class="r"><b>' + pct(p) + '</b></td><td class="r">' + pct(Math.min(1, cum)) + '</td></tr>';
    }).join('');
    return '<div class="card"><h3>📊 순위별 확률표<small>' + simLabel() + ' 시뮬레이션 · "이내"는 그 순위 이상으로 마칠 확률</small></h3><div class="pt-chips">' + chips.map(function (c) { return '<div><span>' + c[0] + '</span><b>' + pct(c[1]) + '</b></div>'; }).join('') + '</div>'
      + '<table class="ptable"><thead><tr><th>최종 순위</th><th></th><th class="r">확률</th><th class="r">이내</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function renderPredict(d) {
    var v = $('view-predict');
    var sim = getSim(d);
    var st = strengths(d), html = '';
    var next = (d.next || [])[0];
    // Season outlook and the finishing-place table on the left; the next match and the rest on the right.
    var matchSide = fixtureOdds(d, st);
    html += '<div class="cols"><div class="stack">';
    if (!sim) {
      v.innerHTML = html + matchSide + '</div><div class="stack"><div class="card"><h3>최종 순위 예측</h3><p class="empty">리그 경기가 조금 더 쌓이면 예측이 나와요. (각 팀 1경기 이상, 남은 경기가 있어야 해요)</p></div></div></div>';
      return;
    }
    var me = sim.filter(function (r) { return r.mine; })[0];
    var zonesSeen = {}; (d.table || []).forEach(function (r) { if (r.zone) zonesSeen[r.zone] = 1; });
    var zoneKeys = ['champion', 'up', 'europe', 'europe2', 'europe3', 'playoff', 'down'].filter(function (z) { return zonesSeen[z]; });
    var cuts = zoneCuts((d.table || []).map(function (r) { return r.zone || ''; }));
    var meCard = '<div class="card"><h3>우리 팀 시즌 전망<small>남은 시즌 ' + simLabel() + ' 시뮬레이션</small></h3>';
    if (me) {
      meCard += '<div class="outlook"><div class="big"><span>가장 유력한 순위</span><strong>' + me.likely + '위</strong><em>예상 승점 ' + num(me.exp, 0) + '점 · 지금 ' + (me.pos || '–') + '위</em></div><div class="zbars">'
        + zoneKeys.map(function (z) { var p = me.zones[z] || 0; return '<div class="zb"><span><i class="z-' + z + '"></i>' + zoneHead(z, cuts[z]) + '</span><div class="bar"><i class="zf-' + z + '" style="width:' + Math.round(p * 100) + '%"></i></div><b>' + pct(p) + '</b></div>'; }).join('')
        + (d.media ? '<div class="zb media"><span>📰 시즌 전 언론 예상</span><div></div><b>' + d.media + '위</b></div>' : '') + '</div></div>'
        + '<div class="dist">' + me.probs.map(function (p, i) { var h = Math.max(2, Math.round(p * 100 / Math.max.apply(null, me.probs) * 64)); return '<div title="' + (i + 1) + '위 ' + pct(p) + '"><i class="' + ((d.table[i] || {}).zone ? 'zf-' + d.table[i].zone : 'zf-none') + '" style="height:' + h + 'px"></i><span>' + (i + 1) + '</span></div>'; }).join('') + '</div>'
        + '<p class="note">막대: 순위별 확률. 색은 그 순위의 진출·강등 구역이에요.</p>';
    } else meCard += '<p class="empty">순위표에서 우리 팀을 찾지 못했어요.</p>';
    var outlookSide = meCard + '</div>' + safeCard(function () { return probTableCard(d, me); });

    var n = sim.length, head = '<tr><th>#</th><th>팀</th><th class="r">승점</th><th class="r">예상</th>' + zoneKeys.map(function (z) { return '<th class="r zh">' + zoneHead(z, cuts[z]) + '</th>'; }).join('')
      + '<th class="grid-h">최종 순위 확률 (1–' + n + '위)</th></tr>';
    var body = sim.map(function (r) {
      var grid = r.probs.map(function (p, i) { var a = Math.min(1, p * 2.2); return '<i title="' + (i + 1) + '위 ' + pct(p) + '" style="background:rgba(var(--acc-rgb),' + a.toFixed(3) + ')">' + (p >= 0.1 ? Math.round(p * 100) : '') + '</i>'; }).join('');
      return '<tr class="' + (r.mine ? 'mine' : '') + '"><td class="num">' + (r.pos || '') + '</td><td><span class="team">' + (r.logo != null ? '<img src="/img/club/' + r.logo + '" alt="" onerror="this.style.visibility=\'hidden\'">' : '') + esc(r.team) + '</span></td>'
        + '<td class="r num">' + (r.points == null ? '' : r.points) + '</td><td class="r num"><b>' + num(r.exp, 0) + '</b></td>'
        + zoneKeys.map(function (z) { var p = r.zones[z] || 0; return '<td class="r num ' + (p >= 0.5 ? 'hi' : p < 0.01 ? 'lo' : '') + '">' + (p < 0.005 ? '–' : pct(p)) + '</td>'; }).join('')
        + '<td><div class="pgrid" style="grid-template-columns:repeat(' + n + ',1fr)">' + grid + '</div></td></tr>';
    }).join('');
    var finalCard = '<div class="card"><h3>최종 순위 예측<small>남은 경기를 ' + simLabel() + ' 시뮬레이션 · 칸 안 숫자는 10% 이상</small></h3><div style="overflow:auto"><table class="predict"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>'
      + '<p class="note">각 팀의 득점·실점 페이스로 계산해요. 시즌 초반엔 리그 평균 쪽으로 보정하고, 실제 남은 대진표·부상·이적은 반영하지 않아요.</p></div>';
    // Top: our outlook beside the full finishing table. Below: the next match beside targets and trends.
    html = '<div class="cols predtop"><div class="stack">' + outlookSide + '</div><div class="stack">' + finalCard + '</div></div>'
      + '<div class="cols" style="margin-top:14px"><div class="stack">' + matchSide + '</div><div class="stack">' + targetsCard(d, me, cuts) + safeCard(function () { return oddsChartCard(d); }) + safeCard(function () { return predTrendCard(d); }) + '</div></div>';
    setView(v, html);
  }

  // Match preview: date, both sides, win probability and this season's meetings.
  function previewCard(d, g, st, wide) {
    if (!g) return '<div class="card"><h3>다음 경기</h3><p class="empty">남은 일정이 없어요.</p></div>';
    var odds = st && d.club ? matchOdds(st, myTeamName(d), g.opp, g.home) : null;
    var oppRow = (d.table || []).filter(function (r) { return r.team === g.opp; })[0];
    var meRow = (d.table || []).filter(function (r) { return r.mine; })[0];
    function side(name, logo, row, isMe) {
      return '<div class="pv-side">' + (isMe ? (d.hasCrest ? '<img class="pv-logo" src="/img/crest" alt="" onerror="this.style.visibility=\'hidden\'">' : '<i class="pv-logo"></i>') : (logo != null ? '<img class="pv-logo" src="/img/club/' + logo + '" alt="" onerror="this.style.visibility=\'hidden\'">' : '<i class="pv-logo"></i>'))
        + '<b>' + esc(name) + '</b><span>' + (row ? row.pos + '위 · 승점 ' + row.points : '') + '</span></div>';
    }
    var oppLogo = g.logo != null ? g.logo : oppRow && oppRow.logo;
    var home = g.home, left = home ? side(d.club, null, meRow, true) : side(g.opp, oppLogo, oppRow, false);
    var right = home ? side(g.opp, oppLogo, oppRow, false) : side(d.club, null, meRow, true);
    var oddsHtml = '';
    if (odds) {
      var hw = home ? odds.win : odds.loss, aw = home ? odds.loss : odds.win;
      oddsHtml = '<div class="odds"><div class="obar' + (home ? '' : ' away') + '"><i class="o-h" style="width:' + (hw * 100).toFixed(1) + '%"></i><i class="o-d" style="width:' + (odds.draw * 100).toFixed(1) + '%"></i><i class="o-a" style="width:' + (aw * 100).toFixed(1) + '%"></i></div>'
        + '<div class="olab"><span><b>' + pct(hw) + '</b> ' + (home ? '우리 승' : '상대 승') + '</span><span><b>' + pct(odds.draw) + '</b> 무승부</span><span><b>' + pct(aw) + '</b> ' + (home ? '상대 승' : '우리 승') + '</span></div>'
        + '<div class="omore">가장 유력한 스코어 <b>' + (home ? odds.score : odds.score.split('-').reverse().join('-')) + '</b> · 예상 득점 우리 ' + num(odds.xg, 1) + ' / 상대 ' + num(odds.xga, 1) + '</div>'
        + oddsDetail(odds, home) + '</div>';
    } else oddsHtml = '<p class="note" style="text-align:center">' + (g.league ? '순위표 정보가 더 쌓이면 승부 예측이 나와요.' : '리그 밖 상대라 승부 예측은 리그 경기만 보여드려요.') + '</p>';
    var cmp = '';
    if (meRow && oppRow && meRow.played && oppRow.played) {
      var lines = [['경기당 득점', meRow.gf / meRow.played, oppRow.gf / oppRow.played, false], ['경기당 실점', meRow.ga / meRow.played, oppRow.ga / oppRow.played, true],
        ['경기당 승점', meRow.points / meRow.played, oppRow.points / oppRow.played, false]];
      var fp = function (f) { return f ? (f.match(/W/g) || []).length * 3 + (f.match(/D/g) || []).length : null; };
      if (meRow.form && oppRow.form && meRow.form.length >= 3 && oppRow.form.length >= 3) lines.push(['최근 폼 (승점)', fp(meRow.form.slice(-5)), fp(oppRow.form.slice(-5)), false, 0]);
      lines.push(['득실차', meRow.gf - meRow.ga, oppRow.gf - oppRow.ga, false, 0]);
      lines.push(['승률', meRow.won / meRow.played * 100, oppRow.won / oppRow.played * 100, false, 0, '%']);
      cmp = '<div class="cmp">' + lines.map(function (l) {
        var a = l[1], b = l[2], better = l[3] ? a < b : a > b, worse = l[3] ? a > b : a < b, dec = l[4] === 0 ? 0 : 2;
        // Bars share by size (negative goal differences are shifted so both stay visible).
        var shift = Math.min(a, b) < 0 ? -Math.min(a, b) + 1 : 0, tot = (a + shift) + (b + shift) || 1;
        var left = home ? a : b, right = home ? b : a, lw = ((home ? a : b) + shift) / tot * 100;
        var unit = l[5] || '', fmt = function (v) { return (l[0] === '득실차' && v > 0 ? '+' : '') + num(v, dec) + unit; };
        var leftWin = home ? better : worse, rightWin = home ? worse : better;
        var gap = Math.abs(a - b), say = gap < (dec ? 0.05 : 0.5) ? '비슷해요' : (better ? '우리가 ' : '상대가 ') + (l[3] ? '덜 먹어요' : '앞서요') + ' (' + (dec ? num(gap, 2) : Math.round(gap)) + unit + ' 차이)';
        return '<div class="cl"><b class="' + (leftWin ? 'w' : '') + '">' + fmt(left) + '</b><span>' + l[0] + '<small class="' + (gap < (dec ? 0.05 : 0.5) ? '' : better ? 'good' : 'bad') + '">' + say + '</small></span><b class="' + (rightWin ? 'w' : '') + '">' + fmt(right) + '</b>'
          + '<div class="cb"><i class="' + (home ? 'me' : 'op') + '" style="width:' + lw.toFixed(1) + '%"></i><i class="' + (home ? 'op' : 'me') + '"></i></div></div>';
      }).join('') + '</div>';
      var mf = (meRow.form || '').slice(-5), of = (oppRow.form || '').slice(-5), wdl = function (f) { return (f.match(/W/g) || []).length + '승 ' + (f.match(/D/g) || []).length + '무 ' + (f.match(/L/g) || []).length + '패'; };
      cmp += '<p class="cmp-note">' + (mf.length >= 3 && of.length >= 3 ? '최근 5경기: 우리 ' + wdl(mf) + ' · 상대 ' + wdl(of) + '. ' : '') + '순위 차이 ' + Math.abs(meRow.pos - oppRow.pos) + '계단 (' + (meRow.pos < oppRow.pos ? '우리가 위' : '상대가 위') + ').</p>';
    }
    var meet = (g.meetings || []).map(function (m) { return '<span class="meet ' + m.res + '">' + md(m.date) + ' ' + (m.home ? '홈' : '원정') + ' <b>' + m.gf + '-' + m.ga + '</b></span>'; }).join('');
    return '<div class="card preview' + (wide === 'compact' ? ' compact' : wide === 'mid' ? ' mid' : '') + '"><h3>다음 경기 프리뷰<small>' + esc(g.comp || '') + (g.stage ? ' · ' + esc(g.stage) : '') + '</small></h3>'
      + '<div class="pv"><span class="pv-when">' + ymd(g.date) + '<em>' + (home ? '홈 경기' : '원정 경기') + '</em></span>' + left + '<span class="pv-vs">VS</span>' + right + '</div>' + oddsHtml
      + cmp + '<div class="h2h"><span>이번 시즌 맞대결</span>' + (meet || '<em>아직 없음</em>') + '</div>'
      + (function () { var ex = exAtClub(d, g.opp); return ex.length ? '<div class="exmatch">🔁 <b>친정 매치</b> — 상대 팀에 우리 유스 출신 ' + ex.map(function (t) { return '<b>' + esc(t.name) + '</b>'; }).join(', ') + '이(가) 있어요. 제자에게 한 수 가르쳐 줄 시간!</div>' : ''; })() + '</div>';
  }
  // Where the chances come from: likely scores, goal markets and the strength behind them.
  function oddsDetail(o, home) {
    var sc = (o.scores || []).map(function (x) { var t = home ? x.a + '-' + x.b : x.b + '-' + x.a, c = x.a > x.b ? 'W' : x.a === x.b ? 'D' : 'L';
      return '<span class="osc ' + c + '"><b>' + t + '</b>' + pct(x.p) + '</span>'; }).join('');
    var mk = [['2.5골 이상 (3골+)', o.over], ['양 팀 모두 득점', o.btts], ['우리 무실점', o.cleanA], ['상대 무실점', o.cleanB]].map(function (m) {
      return '<div class="omk"><span>' + m[0] + '</span><i><i style="width:' + (m[1] * 100).toFixed(1) + '%"></i></i><b>' + pct(m[1]) + '</b></div>'; }).join('');
    var idx = function (v) { return Math.round(v * 100); };
    var power = '<div class="opow"><div><span>우리 공격력</span><b>' + idx(o.attA) + '</b><em>vs</em><b>' + idx(o.defB) + '</b><span>상대 수비 (실점 지수)</span></div>'
      + '<div><span>상대 공격력</span><b>' + idx(o.attB) + '</b><em>vs</em><b>' + idx(o.defA) + '</b><span>우리 수비 (실점 지수)</span></div>'
      + '<p>리그 평균 = 100 · 공격력은 높을수록, 실점 지수는 낮을수록 좋아요. ' + (home ? '홈 이점(+12%)' : '원정 불리(−10%)') + '까지 넣어 예상 득점을 만들고, 그걸로 모든 스코어 확률을 계산해요.</p></div>';
    return '<details class="odetail"><summary>확률 자세히 보기 ▾</summary><h4>나올 법한 스코어 TOP 6</h4><div class="oscs">' + sc + '</div><h4>골 관련 확률</h4><div class="omks">' + mk + '</div><h4>이 확률이 나온 이유</h4>' + power + '</details>';
  }
  // The coming games with our win / draw / loss chances (league opponents only).
  function fixtureOdds(d, st) {
    var games = (d.next || []).slice(1, 7);
    if (!games.length) return '';
    var me = myTeamName(d);
    return '<div class="card"><h3>이후 일정 승부 예측<small>순위표에 있는 상대만 계산</small></h3><div class="fx">' + games.map(function (g) {
      var o = st ? matchOdds(st, me, g.opp, g.home) : null, row = (d.table || []).filter(function (r) { return r.team === g.opp; })[0];
      var right = o ? '<div class="fxo"><div class="obar"><i class="o-h" style="width:' + (o.win * 100).toFixed(1) + '%"></i><i class="o-d" style="width:' + (o.draw * 100).toFixed(1) + '%"></i><i class="o-a" style="width:' + (o.loss * 100).toFixed(1) + '%"></i></div><span>승 <b>' + pct(o.win) + '</b> · 무 ' + pct(o.draw) + ' · 패 ' + pct(o.loss) + '</span></div>'
        : '<span class="pill">' + esc(g.stage || '컵') + '</span>';
      return '<div class="fxr"><span class="when">' + md(g.date) + '</span><span class="ha ' + (g.home ? 'h' : '') + '">' + (g.home ? '홈' : '원정') + '</span><span class="fxn">' + (g.logo != null ? '<img class="glogo" src="/img/club/' + g.logo + '" alt="" onerror="this.remove()">' : '') + '<b>' + esc(g.opp) + '</b><em>' + (row ? row.pos + '위' : esc(g.comp || '')) + '</em></span>' + right + '</div>';
    }).join('') + '</div><p class="note">막대: 우리 승(클럽 색) · 무승부 · 패</p></div>';
  }
  // A card that fails is left out instead of taking the page with it.
  function safeCard(make) {
    try { return make() || ''; } catch (e) { if (window.console) console.error('Yagobi card', e); return ''; }
  }

  // ── Cups we are in: objective, status and the whole run ─────
  function cupRunsHtml(d) {
    var runs = d.cupRuns || [];
    if (!runs.length) return '';
    var nation = leagueNation(d);
    return '<div class="sec-title" style="margin-top:18px">참가 중인 대회<small>' + runs.length + '개 컵 대회</small></div><div class="cupgrid c' + Math.min(runs.length, 3) + '">' + runs.map(function (r) {
      var logo = r.hasLogo ? '<img class="cg-logo" src="/img/comp/' + encodeURIComponent(r.name) + '" alt="" onerror="this.outerHTML=\'<span class=cg-logo>🏆</span>\'">' : '<span class="cg-logo">🏆</span>';
      var status;
      if (r.status === 'winner') status = '<span class="cg-st win">🏆 우승!</span>';
      else if (r.status === 'out') status = '<span class="cg-st out">✕ ' + (r.outBy ? (r.outLogo != null ? '<img class="glogo" src="/img/club/' + r.outLogo + '" alt="" onerror="this.remove()">' : '') + esc(r.outBy) + '에 ' : '') + esc(r.outStage || '') + ' ' + esc(r.outScore || '') + ' 패배로 탈락</span>';
      else if (r.next) status = '<span class="cg-st alive">✓ ' + esc(r.next.stage || '다음 경기') + ' 진행 중</span>';
      else status = '<span class="cg-st alive">✓ ' + esc(r.outcome || '진행 중') + '</span>';
      var games = r.games.map(function (g) {
        return '<div class="cg-g"><span class="cg-stage">' + esc(g.stage || '') + '</span><span class="cg-opp"><span class="ha ' + (g.home ? 'h' : '') + '">' + (g.home ? '홈' : '원정') + '</span>' + (g.logo != null ? '<img class="glogo" src="/img/club/' + g.logo + '" alt="" onerror="this.remove()">' : '') + esc(g.opp) + '</span>'
          + '<span class="score ' + g.res + '">' + g.gf + '-' + g.ga + (g.penWin ? ' PK승' : g.penLoss ? ' PK패' : '') + '</span></div>';
      }).join('');
      var next = r.next ? '<div class="cg-g next"><span class="cg-stage">' + esc(r.next.stage || '다음') + '</span><span class="cg-opp"><span class="ha ' + (r.next.home ? 'h' : '') + '">' + (r.next.home ? '홈' : '원정') + '</span>' + (r.next.logo != null ? '<img class="glogo" src="/img/club/' + r.next.logo + '" alt="" onerror="this.remove()">' : '') + esc(r.next.opp) + '</span><span class="pill">' + md(r.next.date) + '</span></div>' : '';
      var region = /uefa|챔피언스|유로파|컨퍼런스|champions|europa|conference/i.test(r.name) ? '유럽' : /클럽 월드컵|club world/i.test(r.name) ? '세계' : /afc|아시아/i.test(r.name) ? '아시아' : nation;
      return '<div class="card cupcard ' + (r.status || '') + '"><div class="cg-head">' + logo + '<div><b>' + esc(r.name) + '</b><span>' + esc(region || '') + '</span></div></div>'
        + '<div class="cg-rows"><div><span>목표</span><b>' + esc(r.objective || '–') + '</b></div><div><span>상태</span>' + status + '</div></div>'
        + '<div class="cg-games">' + (games || '<p class="empty">아직 치른 경기가 없어요.</p>') + next + '</div></div>';
    }).join('') + '</div>';
  }

  // ── Insights (Opta-facts style): short sentences built from what was read ──
  function insightsCard(d) {
    var facts = [], s = d.status || {}, table = (d.table || []).filter(function (t) { return t.team && t.played; });
    var me = table.filter(function (t) { return t.mine; })[0];
    var form = (s.form || '').slice(-5);
    if (form.length >= 3) {
      var w = (form.match(/W/g) || []).length, dr = (form.match(/D/g) || []).length, l = (form.match(/L/g) || []).length;
      facts.push(['📈', '최근 ' + form.length + '경기 <b>' + w + '승 ' + dr + '무 ' + l + '패</b> · 승점 ' + (w * 3 + dr) + '점' + (s.ppg ? ' (시즌 평균 경기당 ' + num(s.ppg, 2) + ')' : '')]);
    }
    var lossRun = 0; for (var i = (s.form || '').length - 1; i >= 0 && s.form[i] === 'L'; i--) lossRun++;
    if (s.winRun >= 3) facts.push(['🔥', '리그 <b>' + s.winRun + '연승</b> 중이에요.']);
    else if (s.unbeatenRun >= 4) facts.push(['🛡️', '리그 <b>' + s.unbeatenRun + '경기 무패</b> 행진 중이에요.']);
    else if (lossRun >= 2) facts.push(['⚠️', '리그 <b>' + lossRun + '연패</b>… 분위기 반전이 필요해요.']);
    if (me && table.length >= 6) {
      var att = table.slice().sort(function (a, b) { return b.gf - a.gf; }).indexOf(me) + 1, def = table.slice().sort(function (a, b) { return a.ga - b.ga; }).indexOf(me) + 1;
      if (att <= 3) facts.push(['⚽', '리그 득점 <b>' + att + '위</b> (' + me.gf + '골) — 리그에서 손꼽히는 공격력이에요.']);
      if (def <= 3) facts.push(['🧱', '리그 최소 실점 <b>' + def + '위</b> (' + me.ga + '실점) — 단단한 수비예요.']);
      if (att >= table.length - 2) facts.push(['🎯', '득점이 리그 하위권(' + att + '위)이에요. 공격 보강을 고민해 볼 때예요.']);
      if (def >= table.length - 2) facts.push(['🚨', '실점이 리그 하위권(' + def + '위)이에요.']);
    }
    var squad = d.squad || [], top = squad.slice().sort(function (a, b) { return b.goals - a.goals; })[0];
    if (top && top.goals >= 3 && s.goalsFor) facts.push(['👟', esc(top.name) + '가 팀 리그 득점의 <b>' + Math.round(top.goals * 100 / Math.max(top.goals, s.goalsFor)) + '%</b>를 책임지고 있어요 (' + top.goals + '골).']);
    var r = d.records;
    if (r && r.home && r.away && r.home.played >= 3 && r.away.played >= 3) {
      var hp = (r.home.won * 3 + r.home.drawn) / r.home.played, ap = (r.away.won * 3 + r.away.drawn) / r.away.played;
      if (Math.abs(hp - ap) >= 0.5) facts.push([hp > ap ? '🏟️' : '✈️', (hp > ap ? '홈' : '원정') + '에서 훨씬 강해요: 경기당 승점 홈 <b>' + num(hp, 2) + '</b> · 원정 <b>' + num(ap, 2) + '</b>']);
    }
    if (d.stats && d.stats.players) {
      var xg = 0, goals = 0, best = null;
      d.stats.players.forEach(function (p) {
        var sq = squad.filter(function (x) { return x.name === p.name || (p.id != null && x.id === p.id); })[0];
        if (p.s && p.s.xg != null && sq) { xg += p.s.xg; goals += sq.goals; var diff = sq.goals - p.s.xg; if (!best || diff > best.diff) best = { name: sq.name, diff: diff }; }
      });
      if (xg > 1) facts.push(['📊', '팀 득점이 기대 득점(xG ' + num(xg, 1) + ')보다 <b>' + (goals - xg >= 0 ? '+' : '') + num(goals - xg, 1) + '</b> — ' + (goals - xg >= 1 ? '결정력이 좋아요.' : goals - xg <= -1 ? '찬스를 더 살려야 해요.' : '기대만큼 넣고 있어요.')]);
      if (best && best.diff >= 1.5) facts.push(['💎', esc(best.name) + '는 xG보다 <b>+' + num(best.diff, 1) + '골</b> 더 넣었어요. 팀 최고의 해결사.']);
    }
    var sim = getSim(d), mine = sim && sim.filter(function (x) { return x.mine; })[0];
    if (mine) {
      var cuts = zoneCuts((d.table || []).map(function (t) { return t.zone || ''; }));
      var target = cuts.europe ? [zoneLabel('europe'), mine.zones.europe] : cuts.up ? ['승격', mine.zones.up] : null;
      if (mine.zones.champion >= 0.05) facts.push(['🏆', '시뮬레이션 우승 확률 <b>' + pct(mine.zones.champion) + '</b>']);
      if (target && target[1] != null) facts.push(['🧮', target[0] + ' 진출 확률 <b>' + pct(target[1]) + '</b> · 가장 유력한 순위 ' + mine.likely + '위']);
      if (mine.zones.down >= 0.05) facts.push(['🛟', '강등 확률 <b>' + pct(mine.zones.down) + '</b> — 잔류 싸움 중이에요.']);
    }
    var next = (d.next || [])[0], opp = next && (d.table || []).filter(function (t) { return t.team === next.opp; })[0];
    if (opp && opp.form && opp.form.length >= 3) {
      var ow = (opp.form.match(/W/g) || []).length;
      facts.push(['🔎', '다음 상대 ' + esc(opp.team) + '의 최근 ' + opp.form.length + '경기: <b>' + ow + '승</b>' + (ow === 0 ? ' — 기회예요!' : ow >= 4 ? ' — 기세가 좋아요.' : '')]);
    }
    if (!facts.length) return '';
    return '<div class="card insights"><h3>Yagobi 인사이트<small>경기가 쌓일수록 늘어나요</small></h3><ul>' + facts.slice(0, 7).map(function (f) { return '<li><span>' + f[0] + '</span><p>' + f[1] + '</p></li>'; }).join('') + '</ul></div>';
  }

  // Fixture difficulty from the opponent's table position (1 easy … 5 hard).
  function difficulty(d, opp) {
    var table = d.table || [], row = table.filter(function (t) { return t.team === opp; })[0];
    if (!row || !row.pos || table.length < 4) return null;
    var f = (row.pos - 1) / (table.length - 1);
    return f < 0.2 ? 5 : f < 0.4 ? 4 : f < 0.6 ? 3 : f < 0.8 ? 2 : 1;
  }

  function myTeamName(d) { var r = (d.table || []).filter(function (x) { return x.mine; })[0]; return r ? r.team : d.club; }

  // ── Season leaders (top three per stat) ────────────────────
  var leaderBoards = [
    { k: 'rating', t: '최고 평점', v: function (p) { return p.apps >= 3 ? p.rating : -1; }, f: function (v, i) { return i === 0 ? rtChip(v) : '<b>' + num(v, 2) + '</b>'; } },
    { k: 'goals', t: '득점 순위', v: function (p) { return p.goals; }, f: function (v, i) { return i === 0 ? '<span class="lp g">' + v + '</span>' : '<b>' + v + '</b>'; } },
    { k: 'assists', t: '도움 순위', v: function (p) { return p.assists; }, f: function (v, i) { return i === 0 ? '<span class="lp a">' + v + '</span>' : '<b>' + v + '</b>'; } },
    { k: 'ga', t: '공격포인트', v: function (p) { return p.goals + p.assists; }, f: function (v, i) { return i === 0 ? '<span class="lp g">' + v + '</span>' : '<b>' + v + '</b>'; } },
    { k: 'p90', t: '90분당 공격포인트', v: function (p) { return p.minutes >= 270 ? (p.goals + p.assists) * 90 / p.minutes : -1; }, f: function (v, i) { return i === 0 ? '<span class="lp g">' + num(v, 2) + '</span>' : '<b>' + num(v, 2) + '</b>'; } },
    { k: 'mins', t: '출전 시간', v: function (p) { return p.minutes; }, f: function (v, i) { return i === 0 ? '<span class="lp m">' + num(v) + "'" + '</span>' : '<b>' + num(v) + "'" + '</b>'; } }];
  // Leader cards: top three, and the full top ten behind "모두".
  function leadersHtml(players, keys) {
    var boards = leaderBoards.filter(function (b) { return !keys || keys.indexOf(b.k) >= 0; });
    return '<div class="leaders' + (keys ? ' l' + keys.length : '') + '">' + boards.map(function (b) {
      var all = players.filter(function (p) { return b.v(p) > 0; }).sort(function (x, y) { return b.v(y) - b.v(x); });
      var open = state.leadOpen === b.k, list = all.slice(0, open ? 10 : 3);
      return '<div class="card lead"><h4>' + b.t + '</h4>' + (list.length ? list.map(function (p, i) {
        return '<div class="lrow" data-pid="' + esc(p.name) + '">' + faceHtml(p.id, p.name) + '<span class="who"><b>' + esc(p.name) + '</b><em>' + esc([p.pos, p.age ? p.age + '세' : ''].filter(Boolean).join(' · ')) + '</em></span>' + b.f(b.v(p), i) + '</div>';
      }).join('') : '<p class="empty">기록 없음</p>') + (all.length > 3 ? '<button type="button" class="lead-all" data-lead="' + b.k + '">' + (open ? '접기' : '모두') + '</button>' : '') + '</div>';
    }).join('') + '</div>';
  }

  // ── Best XI pitch ──────────────────────────────────────────
  var defaultShape = [[0, 'GK'], [1, 'RB'], [1, 'CB'], [1, 'CB'], [1, 'LB'], [3, 'CM'], [3, 'CM'], [3, 'CM'], [5, 'RW'], [5, 'ST'], [5, 'LW']];
  function bestXi(d) {
    var slots = (d.lineup && d.lineup.length === 11 ? d.lineup.map(function (x) { return { line: x.line, pos: x.pos, index: x.index, name: x.name, id: x.id }; })
      : defaultShape.map(function (x, i) { return { line: x[0], pos: x[1], index: i }; }));
    var pool = (d.squad || []).filter(function (p) { return p.apps >= 3 && p.rating > 0; }).sort(function (a, b) { return b.rating - a.rating; });
    var used = {};
    function pick(test) { for (var i = 0; i < pool.length; i++) if (!used[pool[i].name] && test(pool[i])) { used[pool[i].name] = 1; return pool[i]; } return null; }
    var order = slots.slice().sort(function (a, b) { return (a.line === 0 ? -1 : 0) - (b.line === 0 ? -1 : 0); });
    order.forEach(function (sl) { sl.best = pick(function (p) { return p.pos === sl.pos; }); });
    order.forEach(function (sl) { if (!sl.best) sl.best = pick(function (p) { return p.line === sl.line && sl.line >= 0; }); });
    order.forEach(function (sl) { if (!sl.best) sl.best = pick(function (p) { return sl.line === 0 ? p.keeper : !p.keeper; }); });
    return slots;
  }
  function pitchHtml(d) {
    var mode = state.pitchMode || 'best', slots = bestXi(d), byName = {};
    (d.squad || []).forEach(function (p) { byName[p.name] = p; });
    var top = 0; slots.forEach(function (sl) { var p = mode === 'best' ? sl.best : byName[sl.name]; if (p && p.rating > top) top = p.rating; });
    var rows = xiLayout(slots, function (sl) { return sl; }).map(function (row) {
      var out = row.map(function (x) { return { p: mode === 'best' ? x.it.best : byName[x.it.name] || (x.it.name ? { name: x.it.name, id: x.it.id, rating: 0 } : null), slot: x.it, x: x.x, deep: x.deep }; });
      out.merged = row.merged; return out;
    });
    var shape = rows.slice(0, -1).map(function (x) { return x.length; }).reverse().join('-');
    var gameShape = d.formation || '4-3-3';
    // The game's own name for the shape first ("4-2-3-1 DM Wide"); counted rows only when it has none.
    var shown = d.formation ? gameShape : rows.length > 2 && rows[rows.length - 1].length === 1 && shape.split('-').reduce(function (t, n) { return t + +n; }, 0) === 10 ? shape : gameShape;
    var rowsHtml = rows.map(function (row) {
      return '<div class="prow xy' + (row.merged ? ' stagger' : '') + '">' + row.map(function (x) {
        var p = x.p;
        if (!p) return '<div class="pp empty' + (x.deep ? ' deep' : '') + '"' + xiStyle(x) + '><span class="pf"><span class="initials">?</span></span><b>' + esc(x.slot.pos || '') + '</b></div>';
        var last = (p.name || '').split(' '); last = last[last.length - 1];
        var star = p.rating > 0 && p.rating === top;
        return '<div class="pp' + (x.deep ? ' deep' : '') + '"' + xiStyle(x) + ' data-pid="' + esc(p.name) + '"><span class="pf">' + faceHtml(p.id, p.name) + (p.rating > 0 ? '<span class="prt ' + (star ? 'star' : rtClass(p.rating)) + '">' + num(p.rating, 1) + (star ? ' ★' : '') + '</span>' : '') + '</span><b>' + esc(last) + '</b><em>' + esc(x.slot.pos || p.pos || '') + '</em></div>';
      }).join('') + '</div>';
    }).join('');
    var tabs = '<div class="seg small" id="pitchMode"><button type="button" data-m="best" class="' + (mode === 'best' ? 'on' : '') + '">시즌 베스트 11</button>' + (d.lineup ? '<button type="button" data-m="main" class="' + (mode === 'main' ? 'on' : '') + '">주 선발 라인업</button>' : '') + '</div>';
    return '<div class="card pitch-card"><h3>' + (mode === 'best' ? '시즌 베스트 11' : '가장 많이 쓴 선발') + '<small>' + esc(shown) + (mode === 'best' ? ' · 시즌 평점 기준 (3경기 이상)' : '') + '</small></h3>' + tabs
      + '<div class="pitch"><i class="pl-half"></i><i class="pl-circle"></i><i class="pl-box pl-top"></i><i class="pl-box pl-bottom"></i>' + rowsHtml + '</div></div>';
  }

  // ── Player detail drawer ───────────────────────────────────
  var statNames = { field: ['속도', '슈팅', '패스', '드리블', '수비', '피지컬'], keeper: ['다이빙', '핸들링', '킥', '반응', '스피드', '위치 선정'] };
  function radarSvg(stats, avg, labels) {
    var S = 260, c = S / 2, R = 92, i, pts = function (vals) {
      return vals.map(function (v, k) { var a = -Math.PI / 2 + k * Math.PI / 3, r = R * Math.max(0, Math.min(99, v)) / 99; return (c + r * Math.cos(a)).toFixed(1) + ',' + (c + r * Math.sin(a)).toFixed(1); }).join(' ');
    };
    var rings = '';
    for (i = 1; i <= 4; i++) rings += '<polygon class="ring" points="' + pts([1, 1, 1, 1, 1, 1].map(function () { return 99 * i / 4; })) + '"/>';
    var spokes = '', text = '';
    for (i = 0; i < 6; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 3, x = c + (R + 22) * Math.cos(a), y = c + (R + 22) * Math.sin(a);
      spokes += '<line class="ring" x1="' + c + '" y1="' + c + '" x2="' + (c + R * Math.cos(a)).toFixed(1) + '" y2="' + (c + R * Math.sin(a)).toFixed(1) + '"/>';
      text += '<text x="' + x.toFixed(1) + '" y="' + (y - 2).toFixed(1) + '" text-anchor="middle">' + labels[i] + '</text><text class="v" x="' + x.toFixed(1) + '" y="' + (y + 13).toFixed(1) + '" text-anchor="middle">' + stats[i] + '</text>';
    }
    return '<svg class="radar" viewBox="-20 -6 ' + (S + 40) + ' ' + (S + 12) + '">' + rings + spokes + (avg ? '<polygon class="avg" points="' + pts(avg) + '"/>' : '') + '<polygon class="me" points="' + pts(stats) + '"/>' + text + '</svg>';
  }
  // Where a player stands inside the squad (percentile bars), and his season match by match.
  function pctBars(d, p) {
    var pool = (d.squad || []).filter(function (x) { return x.apps >= 3 && !!x.keeper === !!p.keeper; });
    if (pool.length < 4 || !(p.apps >= 3)) return '';
    var per90 = function (x, v) { return x.minutes >= 180 ? v * 90 / x.minutes : 0; };
    var M = p.keeper ? [['평점', function (x) { return x.rating || 0; }, 2], ['출전 시간', function (x) { return x.minutes || 0; }, 0], ['출전 경기', function (x) { return x.apps || 0; }, 0]]
      : [['평점', function (x) { return x.rating || 0; }, 2], ['골', function (x) { return x.goals || 0; }, 0], ['도움', function (x) { return x.assists || 0; }, 0], ['90분당 공격P', function (x) { return per90(x, (x.goals || 0) + (x.assists || 0)); }, 2], ['출전 시간', function (x) { return x.minutes || 0; }, 0]];
    var rows = M.map(function (m) {
      var v = m[1](p), below = pool.filter(function (x) { return m[1](x) < v; }).length, same = pool.filter(function (x) { return m[1](x) === v; }).length;
      var pc = Math.round((below + (same - 1) / 2) * 100 / Math.max(1, pool.length - 1)); pc = Math.max(1, Math.min(99, pc));
      var rank = pool.filter(function (x) { return m[1](x) > v; }).length + 1, cls = pc >= 80 ? 'hi' : pc >= 50 ? 'mid' : pc >= 25 ? 'lo' : 'bad';
      return '<div class="pb-row"><span>' + m[0] + '</span><div class="pb-bar"><i class="' + cls + '" style="width:' + pc + '%"></i></div><b>' + num(v, m[2]) + '</b><em>' + (rank === 1 ? '👑 1위' : pc >= 50 ? '상위 ' + Math.max(1, 100 - pc) + '%' : '하위 ' + Math.max(1, pc) + '%') + '</em></div>';
    }).join('');
    return '<div class="pd-sec"><h3>팀 내 위치<small>' + (p.keeper ? '골키퍼' : '필드 선수') + ' ' + pool.length + '명 중 · 막대가 길수록 상위</small></h3><div class="pb">' + rows + '</div></div>';
  }
  function matchLogBox(d, p) {
    var n = cleanName(p.name), games = perfAll(d).games.filter(function (g) { return !g.multi; }).map(function (g) { var x = g.ps.filter(function (y) { return y.n === n; })[0]; return x ? { g: g, x: x } : null; }).filter(Boolean).slice(0, 20).reverse();
    if (!games.length) return '<div class="pd-sec"><h3>경기별 기록 · 평점 추이</h3><p class="empty">Yagobi를 켜 둔 채로 경기를 치르면 경기마다 기록이 쌓여요.</p></div>';
    var W = 320, H = 96, rated = games.filter(function (r) { return r.x.r; }), svg = '';
    if (rated.length >= 2) {
      var px = function (i) { return 14 + i * (W - 28) / (rated.length - 1); }, py = function (r) { return 8 + (10 - Math.max(5, Math.min(10, r))) * (H - 16) / 5; };
      var avg = rated.reduce(function (t, r) { return t + r.x.r; }, 0) / rated.length;
      svg = '<svg class="rt-trend" viewBox="0 0 ' + W + ' ' + H + '"><line class="g7" x1="0" x2="' + W + '" y1="' + py(7).toFixed(1) + '" y2="' + py(7).toFixed(1) + '"/><line class="avg" x1="0" x2="' + W + '" y1="' + py(avg).toFixed(1) + '" y2="' + py(avg).toFixed(1) + '"/>'
        + '<polyline points="' + rated.map(function (r, i) { return px(i).toFixed(1) + ',' + py(r.x.r).toFixed(1); }).join(' ') + '"/>'
        + rated.map(function (r, i) { return '<circle class="' + rtClass(r.x.r) + '" cx="' + px(i).toFixed(1) + '" cy="' + py(r.x.r).toFixed(1) + '" r="' + (r.x.g ? 5 : 3.5) + '"><title>' + esc(r.g.opp) + ' ' + r.g.gf + '-' + r.g.ga + ' · 평점 ' + num(r.x.r, 1) + '</title></circle>'; }).join('') + '</svg>'
        + '<p class="rt-key">최근 ' + rated.length + '경기 평균 ' + num(avg, 2) + ' · 점선 7.0 · 큰 점은 골 넣은 경기</p>';
    }
    var rows = games.slice().reverse().slice(0, 10).map(function (r) { return '<div class="ml-row ' + r.g.res + '"><span>' + esc((r.g.date || '').slice(5).replace('-', '.')) + '</span><b>' + (r.g.home ? '🏠' : '✈️') + ' ' + esc(r.g.opp) + ' <i>' + r.g.gf + '-' + r.g.ga + '</i></b><em>' + r.x.m + '분' + (r.x.g ? ' · ⚽' + r.x.g : '') + (r.x.a ? ' · 🎯' + r.x.a : '') + '</em>' + (r.x.r ? rtChip(r.x.r) : '<span class="rt">–</span>') + '</div>'; }).join('');
    return '<div class="pd-sec"><h3>경기별 기록 · 평점 추이<small>최근 ' + games.length + '경기</small></h3>' + svg + '<div class="ml">' + rows + '</div></div>';
  }
  // Career tab: cards, shirt numbers, how he arrived, the fans' votes.
  function careerBox(d, p) {
    var n = cleanName(p.name), html = '';
    var S = cardsAll(d), mine = S.list.filter(function (c) { return c.n === n && c.club === d.club; }).sort(function (a, b) { return CARD_T[b.t].rar - CARD_T[a.t].rar || b.ovr - a.ovr; });
    var C = (shirtsAll(d).clubs || {})[d.club] || {}, seas = {}, nums = [];
    Object.keys(C).forEach(function (k) { C[k].forEach(function (h) { if (h.n !== n) return; nums.push(k); Object.keys(h.seas || {}).forEach(function (s0) { seas[s0] = { num: k, a: h.seas[s0].a, g: h.seas[s0].g, s: h.seas[s0].s }; }); }); });
    var ks = Object.keys(seas).sort();
    html += '<div class="pd-sec"><h3>시즌별 기록<small>Yagobi가 기록한 시즌</small></h3>' + (ks.length ? '<div class="ml">' + ks.reverse().map(function (k) { var e = seas[k]; return '<div class="ml-row"><span>' + esc(k) + '</span><b>등번호 ' + e.num + '번</b><em>' + e.a + '경기 · ' + e.g + '골 · ' + e.s + '도움</em><span></span></div>'; }).join('') + '</div>' : '<p class="empty">등번호를 읽으면 시즌마다 기록이 쌓여요.</p>') + '</div>';
    var L = loadJson(dkLedgerKey(d), { list: [] }).list.filter(function (x) { return x.n === n && x.club === d.club; })[0], V = votesAll(d), mom = 0;
    Object.keys(V.mom).forEach(function (k) { if (V.mom[k].club === d.club && V.mom[k].win === n) mom++; });
    var cell = function (a, b) { return '<div><span>' + a + '</span><b>' + b + '</b></div>'; };
    html += '<div class="pd-sec"><h3>이 클럽에서</h3><div class="pd-grid">' + cell('합류', L ? esc((L.date || L.sea || '').slice(0, 7).replace('-', '.')) : '기록 전부터') + cell('이적료', L ? esc(L.loan ? '임대' : L.free || !L.amount ? '자유 이적' : L.fee) : '–') + cell('영입 판정', L ? DK_V[dkVerdict(L).key][0] : '–')
      + cell('팬 MOM', mom + '회') + cell('모은 카드', mine.length + '장') + cell('거친 등번호', nums.length ? nums.join(' → ') + '번' : '–') + '</div></div>';
    html += '<div class="pd-sec"><h3>이 선수의 카드<small>' + mine.length + '장 · 귀한 순</small></h3>' + (mine.length ? '<div class="cd-pcards">' + mine.slice(0, 10).map(function (c) { return cardHtml(c, S, { small: true }); }).join('') + (mine.length > 10 ? '<span class="cd-plus">+' + (mine.length - 10) + '</span>' : '') + '</div>' : '<p class="empty">경기에 나서면 카드가 생겨요.</p>') + '</div>';
    return html;
  }
  document.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-pdtab]') : null; if (b && state.player) { state.pdTab = b.getAttribute('data-pdtab'); try { openPlayer(state.player); } catch (er) { } } });
  function openPlayer(name) {
    var d = state.data, players = d.squad || [], p = players.filter(function (x) { return x.name === name; })[0];
    if (!p) return;
    var same = players.filter(function (x) { return x.stats && !!x.keeper === !!p.keeper; });
    var avg = same.length >= 3 ? [0, 1, 2, 3, 4, 5].map(function (k) { return Math.round(same.reduce(function (a, x) { return a + x.stats[k]; }, 0) / same.length); }) : null;
    var rated = players.filter(function (x) { return x.apps >= 3 && x.rating > 0; }).sort(function (a, b) { return b.rating - a.rating; });
    var rank = rated.indexOf(p) + 1;
    var m = p.minutes || 0;
    function cell(label, value) { return '<div><span>' + label + '</span><b>' + value + '</b></div>'; }
    var html = '<button class="ghost close" id="drawerClose" type="button" aria-label="닫기">✕</button>'
      + '<div class="pd-head">' + faceHtml(p.id, p.name, 'pd-face', 'me') + '<div><h2>' + esc(p.name) + '</h2><p>' + [p.number != null ? '#' + p.number : '', p.pos || '', p.age ? p.age + '세' : ''].filter(Boolean).map(esc).join(' · ')
      + (p.injured ? ' <span class="tag inj">부상</span>' : '') + '</p></div><div class="pd-rt">' + rtChip(p.rating, true) + '<span>' + (rank ? '팀 내 평점 ' + rank + '위' : '평균 평점') + '</span></div></div>';
    var sec = { profile: '', match: '', stats: '', career: '' };
    if (p.stats) sec.profile += '<div class="pd-sec"><h3>능력치 개요' + (p.card ? '<small>카드 OVR ' + p.card + '</small>' : '') + '</h3>' + radarSvg(p.stats, avg, p.keeper ? statNames.keeper : statNames.field)
      + '<div class="pd-legend"><span><i class="me"></i>' + esc(p.name) + '</span>' + (avg ? '<span><i class="avg"></i>팀 ' + (p.keeper ? '골키퍼' : '필드 선수') + ' 평균</span>' : '') + '</div></div>';
    else sec.profile += '<div class="pd-sec"><h3>능력치 개요</h3><p class="empty">이 선수의 능력치를 읽지 못했어요. (스카우팅이 덜 된 선수일 수 있어요)</p></div>';
    sec.profile += '<div class="pd-sec"><h3>계약</h3><div class="pd-grid">' + cell('계약 만료', p.contract ? '<em class="' + contractClass(p.contract, d.gameDate) + '">' + ymd(p.contract) + '</em>' : '–')
      + cell('주급', p.wageText ? esc(p.wageText) : p.wage ? '£' + num(p.wage) : '–') + cell('시즌 중 합류', p.joinedMid ? '예' : '아니요') + '</div></div>';
    sec.stats += '<div class="pd-sec"><h3>이번 시즌</h3><div class="pd-grid">' + cell('출전', p.apps + '경기') + cell('선발', p.starts + '경기') + cell('출전 시간', num(m) + '분')
      + cell('골', p.goals) + cell('도움', p.assists) + cell('공격포인트', p.goals + p.assists)
      + cell('90분당 골', m >= 90 ? num(p.goals * 90 / m, 2) : '–') + cell('90분당 공격P', m >= 90 ? num((p.goals + p.assists) * 90 / m, 2) : '–') + cell('득점당 시간', p.goals ? num(m / p.goals) + '분' : '–') + '</div></div>';
    try { sec.stats += pctBars(d, p); } catch (e) { }
    try { sec.stats += optaBox(d, p.name); } catch (e) { }
    try { sec.match = matchLogBox(d, p); } catch (e) { }
    try { sec.career = careerBox(d, p); } catch (e) { }
    var tabs = [['profile', '👤 프로필'], ['match', '📅 경기'], ['stats', '📊 스탯'], ['career', '🏅 커리어']], cur = sec[state.pdTab] != null ? state.pdTab : 'profile';
    html += '<div class="seg pd-tabs">' + tabs.map(function (t) { return '<button type="button" data-pdtab="' + t[0] + '" class="' + (cur === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' + (sec[cur] || '<div class="pd-sec"><p class="empty">아직 보여 줄 내용이 없어요.</p></div>');
    $('drawerCard').innerHTML = html;
    $('drawer').hidden = false;
    $('drawerClose').onclick = closePlayer;
  }
  function closePlayer() { $('drawer').hidden = true; }

  // ── Transfers & contracts ──────────────────────────────────
  function renderMarket(d) {
    var v = $('view-market'), m = d.market, players = d.squad || [];
    var html = '';
    var expiring = players.filter(function (p) { return contractClass(p.contract, d.gameDate); }).length;
    var ages = players.filter(function (p) { return p.age; }), avgAge = ages.length ? ages.reduce(function (a, p) { return a + p.age; }, 0) / ages.length : 0;
    var wagePct = m && m.wagesRaw && m.budgetRaw ? m.wagesRaw / m.budgetRaw : null;
    html += '<div class="kpis">'
      + kpi('이적료 지출', m && m.paid ? esc(m.paid) : '–', m ? (m.arrivals || []).length + '명 영입' : '')
      + kpi('이적료 수입', m && m.received ? esc(m.received) : '–', m ? (m.departures || []).length + '명 방출' : '')
      + kpi('순지출', m && m.net ? esc(m.net) : '–', m && m.netRaw != null ? (m.netRaw > 0 ? '쓴 돈이 더 많아요' : m.netRaw < 0 ? '번 돈이 더 많아요' : '수지 균형') : '', m && m.netRaw < 0 ? 'good' : '')
      + '<div class="kpi"><span>주급 총액</span><strong class="num">' + (m && m.wages ? esc(m.wages) : '–') + '</strong><em>' + (m && m.wageBudget ? '예산 ' + esc(m.wageBudget) : '') + '</em>' + (wagePct != null ? '<div class="bar' + (wagePct > 1 ? ' over' : '') + '" style="margin-top:6px"><i style="width:' + Math.min(100, Math.round(wagePct * 100)) + '%"></i></div>' : '') + '</div>'
      + kpi('평균 나이', avgAge ? num(avgAge, 1) + '세' : '–', '스쿼드 ' + players.length + '명')
      + kpi('계약 1년 이내', expiring + '명', expiring ? '재계약 또는 매각 검토' : '급한 계약 없음', expiring ? 'warn' : '') + '</div>';
    function dealList(title, deals, incoming, total) {
      deals = deals || [];
      var paidN = deals.filter(function (t) { return !t.loan && !t.free; }).length, loanN = deals.filter(function (t) { return t.loan; }).length, freeN = deals.filter(function (t) { return t.free; }).length;
      var foot = deals.length ? '<div class="deal-sum"><span><b>합계</b>' + ['이적료 ' + paidN + '건', loanN ? '임대 ' + loanN + '건' : '', freeN ? '자유 이적 ' + freeN + '건' : ''].filter(Boolean).join(' · ') + '</span>'
        + '<b class="sum">' + (total ? esc(total) : '이적료 없음') + '</b></div>' : '';
      return '<div class="card deal-card"><h3>' + title + '<small>' + deals.length + '건</small></h3>' + (deals.length ? '<div class="deals">' + deals.map(function (t) {
        var fee = t.loan ? '<span class="pill">임대</span>' : t.free ? '<span class="pill good">자유 이적</span>' : '<span class="pill gold">' + esc(t.fee || '') + '</span>';
        return '<div class="deal"><span class="player">' + faceHtml(t.id, t.player) + '<span><b>' + esc(t.player) + '</b><em>' + md(t.date) + '</em></span></span><span class="club">' + (incoming ? '← ' : '→ ') + clubLogo(t.clubId) + esc(t.club || '') + '</span>' + fee + '</div>';
      }).join('') + '</div>' : '<p class="empty">이번 시즌 ' + (incoming ? '영입' : '방출') + '이 없어요.</p>') + foot + '</div>';
    }
    html = safeCard(function () { return transferRoomTop(d); }) + html;
    html += '<div class="cols eq even">' + dealList('영입', m && m.arrivals, true, m && m.arrivalsTotal) + dealList('방출', m && m.departures, false, m && m.departuresTotal) + '</div>';
    html += '<div style="margin-top:14px">' + safeCard(function () { return windowCard(d); }) + '</div>';
    html += '<div style="margin-top:14px">' + safeCard(function () { return signingReportCard(d); }) + '</div>';

    // Age profile
    var buckets = [['U21', 0, 21], ['22–24', 22, 24], ['25–29', 25, 29], ['30+', 30, 99]];
    var maxB = 1, agesHtml = buckets.map(function (b) { var list = players.filter(function (p) { return p.age >= b[1] && p.age <= b[2]; }); maxB = Math.max(maxB, list.length); return { b: b, list: list }; }).map(function (x) {
      return '<div class="agerow"><span class="al">' + x.b[0] + '</span><div class="agebar"><i style="width:' + Math.round(x.list.length * 100 / maxB) + '%"></i><b>' + x.list.length + '명</b></div><span class="names">' + x.list.sort(function (a, c) { return c.minutes - a.minutes; }).slice(0, 6).map(function (p) { return esc(p.name); }).join(', ') + (x.list.length > 6 ? ' 외 ' + (x.list.length - 6) + '명' : '') + '</span></div>';
    }).join('');
    // Contract timeline, grouped by the year a contract ends
    var byYear = {};
    players.forEach(function (p) { var y = p.contract ? p.contract.slice(0, 4) : '정보 없음'; (byYear[y] = byYear[y] || []).push(p); });
    var years = Object.keys(byYear).sort();
    var timeline = years.map(function (y) {
      var list = byYear[y].sort(function (a, b) { return (a.contract || '').localeCompare(b.contract || ''); });
      return '<div class="tl"><div class="ty"><b>' + (y === '정보 없음' ? y : y + '년') + '</b><span>' + list.length + '명</span></div><div class="chips">' + list.map(function (p) {
        return '<button type="button" class="chip ' + contractClass(p.contract, d.gameDate) + '" data-pid="' + esc(p.name) + '">' + esc(p.name) + (p.age ? '<em>' + p.age + '</em>' : '') + '</button>'; }).join('') + '</div></div>';
    }).join('');
    // Wage ladder
    var paid = players.filter(function (p) { return p.wage; }).sort(function (a, b) { return b.wage - a.wage; }).slice(0, 8), wagesHtml = '';
    if (paid.length) {
      var topWage = paid[0].wage;
      wagesHtml = '<div class="card"><h3>주급 순위<small>상위 ' + paid.length + '명</small></h3><div class="wages">' + paid.map(function (p, i) {
        return '<div class="wrow" data-pid="' + esc(p.name) + '"><span class="lr">' + (i + 1) + '</span><span class="player">' + faceHtml(p.id, p.name) + '<span>' + esc(p.name) + '</span></span><div class="agebar"><i style="width:' + Math.max(3, Math.round(p.wage * 100 / topWage)) + '%"></i></div><b>' + esc(p.wageText || '£' + num(p.wage)) + '</b></div>';
      }).join('') + '</div></div>';
    }
    html += '<div class="cols even" style="margin-top:14px"><div class="stack"><div class="card"><h3>나이 구성<small>평균 ' + (avgAge ? num(avgAge, 1) + '세' : '–') + '</small></h3>' + agesHtml + '</div>' + wagesHtml + '</div>'
      + '<div class="card"><h3>계약 만료 타임라인<small>주황 1년 이내 · 빨강 6개월 이내</small></h3>' + (timeline || '<p class="empty">계약 정보를 읽지 못했어요.</p>') + '</div></div>';
    html += '<div style="margin-top:14px">' + safeCard(function () { return decisionsCard(d); }) + '</div><div style="margin-top:14px">' + safeCard(function () { return leagueWindowCard(d); }) + '</div>';
    setView(v, html);
  }

  // ── Records & awards ───────────────────────────────────────
  function renderRecords(d) {
    var v = $('view-records'), r = d.records, html = '';
    function gameLine(g) { return g ? (g.home ? '홈 ' : '원정 ') + esc(g.opp) + ' <b>' + g.gf + '-' + g.ga + '</b>' : '–'; }
    if (r) {
      html += '<div class="kpis">' + kpi('최다 연승', r.longestWin + '연승', '모든 대회') + kpi('최장 무패', r.longestUnbeaten + '경기', '모든 대회')
        + kpi('클린시트', r.cleanSheets + '경기', '무실점 경기') + kpi('무득점', r.failedToScore + '경기', '골을 못 넣은 경기')
        + kpi('최대 승리', r.biggestWin ? r.biggestWin.gf + '-' + r.biggestWin.ga : '–', r.biggestWin ? esc(r.biggestWin.opp) + ' · ' + md(r.biggestWin.date) : '', 'good')
        + kpi('최다 점수차 패배', r.heaviestDefeat ? r.heaviestDefeat.gf + '-' + r.heaviestDefeat.ga : '–', r.heaviestDefeat ? esc(r.heaviestDefeat.opp) + ' · ' + md(r.heaviestDefeat.date) : '없음', r.heaviestDefeat ? 'bad' : '') + '</div>';
      var rows = (r.comps || []).concat([{ name: '홈 경기', sep: true }, r.home, r.away].filter(Boolean));
      html += '<div class="card"><h3>대회별 팀 기록<small>이번 시즌 공식 경기</small></h3><div style="overflow:auto"><table class="recs"><thead><tr><th>대회</th><th class="r">경기</th><th class="r">승</th><th class="r">무</th><th class="r">패</th><th class="r">득점</th><th class="r">실점</th><th class="r">득실</th><th class="r">클린시트</th><th>승률</th></tr></thead><tbody>'
        + rows.filter(function (c) { return !c.sep; }).map(function (c) {
          var name = c.name === 'home' ? '홈 경기 (전체)' : c.name === 'away' ? '원정 경기 (전체)' : c.name, rate = c.played ? c.won / c.played : 0;
          return '<tr class="' + (c.name === 'home' ? 'split' : '') + '"><td><b>' + esc(name) + '</b>' + (c.league ? ' <span class="pill">리그</span>' : '') + '</td><td class="r num">' + c.played + '</td><td class="r num">' + c.won + '</td><td class="r num">' + c.drawn + '</td><td class="r num">' + c.lost
            + '</td><td class="r num">' + c.gf + '</td><td class="r num">' + c.ga + '</td><td class="r num">' + (c.gf - c.ga > 0 ? '+' : '') + (c.gf - c.ga) + '</td><td class="r num">' + c.cleanSheets
            + '</td><td class="rate"><div class="bar"><i style="width:' + Math.round(rate * 100) + '%"></i></div><b>' + Math.round(rate * 100) + '%</b></td></tr>';
        }).join('') + '</tbody></table></div></div>';
    }
    // League-wide team records from the table
    var table = (d.table || []).filter(function (t) { return t.team && t.played; });
    if (table.length >= 4) {
      var boards = [
        ['최다 득점', function (t) { return t.gf; }, false, '골'], ['최소 실점', function (t) { return t.ga; }, true, '실점'],
        ['최다 승리', function (t) { return t.won; }, false, '승'], ['최소 패배', function (t) { return t.lost; }, true, '패'],
        ['득실차', function (t) { return t.gd; }, false, ''], ['경기당 득점', function (t) { return t.played ? t.gf / t.played : 0; }, false, '']];
      html += '<div class="card" style="margin-top:14px"><h3>리그 팀 기록<small>' + esc(d.division || '') + ' · 우리 팀 순위 표시</small></h3><div class="tboards">' + boards.map(function (b) {
        var sorted = table.slice().sort(function (x, y) { return b[2] ? b[1](x) - b[1](y) : b[1](y) - b[1](x); });
        var mine = 0; sorted.forEach(function (t, i) { if (t.mine) mine = i + 1; });
        var fmt = function (t) { var val = b[1](t); return (b[0] === '득실차' && val > 0 ? '+' : '') + (b[0] === '경기당 득점' ? num(val, 2) : val) + b[3]; };
        return '<div class="tb"><h4>' + b[0] + (mine ? '<em class="' + (mine <= 3 ? 'top' : '') + '">우리 ' + mine + '위</em>' : '') + '</h4>' + sorted.slice(0, 3).map(function (t, i) {
          return '<div class="lrow' + (t.mine ? ' me' : '') + (i === 0 ? ' first' : '') + '"><span class="lr">' + (i + 1) + '</span><span class="team">' + (t.logo != null ? '<img src="/img/club/' + t.logo + '" alt="" onerror="this.style.visibility=\'hidden\'">' : '') + esc(t.team) + '</span><b>' + fmt(t) + '</b></div>';
        }).join('') + '</div>';
      }).join('') + '</div></div>';
    }
    html += '<div class="sec-title">우리 팀 선수 기록<small>선수를 누르면 상세 정보</small></div>' + leadersHtml(d.squad || [])
      + '<p class="note">다른 팀 선수까지 포함한 리그 전체 순위는 <b>기록실 → 리그 TOP</b>에서 볼 수 있어요.</p>';
    html += monthTimeline(d);
    // Awards
    var aw = d.awards || [], club = d.clubAwards || [];
    var ids = {}; (d.squad || []).forEach(function (p) { ids[p.name] = p.id; });
    html += '<div class="cols eq" style="margin-top:14px"><div class="card"><h3>공식 수상<small>게임 속 수상 · ' + aw.length + '건</small></h3>' + (aw.length ? '<div class="awards">' + aw.map(function (a) {
      return '<div class="award"><span class="trophy">🏆</span><div><b>' + esc(a.name) + '</b><span>' + esc([a.winner, a.detail].filter(Boolean).join(' · ')) + '</span></div><em>' + (a.date ? ymd(a.date) : esc(a.category || '')) + '</em></div>';
    }).join('') + '</div>' : '<p class="empty">이번 시즌 받은 공식 상이 아직 없어요. 이달의 선수·감독 같은 상을 받으면 여기에 쌓여요.</p>') + '</div>'
      + '<div class="card"><h3>팀 내 시상<small>시즌 기록으로 뽑은 상</small></h3>' + (club.length ? '<div class="awards">' + club.map(function (a) {
        var id = ids[a.winner];
        return '<div class="award"' + (id != null || ids.hasOwnProperty(a.winner) ? ' data-pid="' + esc(a.winner) + '"' : '') + '><span class="trophy">' + esc(a.icon || '🏅') + '</span><div><b>' + esc(a.name) + '</b><span>' + esc(a.winner || '') + (a.detail ? ' · ' + esc(a.detail) : '') + '</span></div>' + (id != null ? faceHtml(id, a.winner) : '') + '</div>';
      }).join('') + '</div>' : '<p class="empty">경기가 쌓이면 팀 내 시상이 나와요.</p>') + '</div></div>';
    var extra = safeCard(function () { return rivalDiaryCard(d); }) + safeCard(function () { return seasonsCard(d); }) + safeCard(function () { return crowdCard(d); });
    if (extra) html += '<div class="cols v5cols">' + extra + '</div>';
    html += safeCard(function () { return h2hCard(d); });
    v.innerHTML = html || '<div class="card"><p class="empty">경기 기록이 쌓이면 나와요.</p></div>';
  }

  // ── Stats room (Opta-style): our players and the league's leaders ──
  var statCats = [
    { k: 'att', t: '공격', lead: ['xg', 'shots', 'gmx'], cols: [
      { k: 'mins', t: '출전', f: 'int', raw: 1 }, { k: 'goals', t: '골', sq: 1 }, { k: 'xg', t: 'xG', d: 2 }, { k: 'npxg', t: 'npxG', d: 2 },
      { k: 'gmx', t: '골-xG', d: 2, calc: function (p) { return p.s.xg != null ? p.goals - p.s.xg : null; }, sign: 1, noPer: 1 },
      { k: 'shots', t: '슈팅' }, { k: 'sot', t: '유효슈팅' },
      { k: 'sotp', t: '유효슈팅률', pct: 1, calc: function (p) { return p.s.shots ? p.s.sot / p.s.shots * 100 : null; } },
      { k: 'conv', t: '결정력', pct: 1, calc: function (p) { return p.s.shots ? p.goals / p.s.shots * 100 : null; } },
      { k: 'xgs', t: 'xG/슈팅', d: 2, noPer: 1, calc: function (p) { return p.s.shots && p.s.xg != null ? p.s.xg / p.s.shots : null; } }] },
    { k: 'cre', t: '패스·창의성', lead: ['xa', 'kp', 'prog'], cols: [
      { k: 'mins', t: '출전', f: 'int', raw: 1 }, { k: 'assists', t: '도움', sq: 1 }, { k: 'xa', t: 'xA', d: 2 },
      { k: 'amx', t: '도움-xA', d: 2, sign: 1, noPer: 1, calc: function (p) { return p.s.xa != null ? p.assists - p.s.xa : null; } },
      { k: 'kp', t: '키패스' }, { k: 'cc', t: '찬스 메이킹' }, { k: 'pa', t: '패스 시도' }, { k: 'pcp', t: '패스 성공률', pct: 1, norm: 1 },
      { k: 'prog', t: '전진 패스' }, { k: 'crc', t: '크로스 성공' }, { k: 'drb', t: '드리블' }] },
    { k: 'def', t: '수비', lead: ['tkc', 'int', 'pwon'], cols: [
      { k: 'mins', t: '출전', f: 'int', raw: 1 }, { k: 'tka', t: '태클 시도' }, { k: 'tkc', t: '태클 성공' },
      { k: 'tkp', t: '태클 성공률', pct: 1, calc: function (p) { return p.s.tka ? p.s.tkc / p.s.tka * 100 : null; } },
      { k: 'ktk', t: '키 태클' }, { k: 'int', t: '인터셉트' }, { k: 'pwon', t: '볼 획득' }, { k: 'blk', t: '블록' }, { k: 'clr', t: '클리어' },
      { k: 'hdp', t: '공중볼 승률', pct: 1, calc: function (p) { return p.s.hda ? p.s.hdc / p.s.hda * 100 : null; } }, { k: 'err', t: '실점 실수' }] },
    { k: 'gk', t: '골키퍼', keepers: 1, lead: ['sv', 'svp', 'xgp'], cols: [
      { k: 'mins', t: '출전', f: 'int', raw: 1 }, { k: 'cs', t: '클린시트' }, { k: 'sv', t: '선방' }, { k: 'svp', t: '선방률', pct: 1, norm: 1 },
      { k: 'xgp', t: 'xG 방어', d: 2, sign: 1 }, { k: 'psv', t: 'PK 선방' }, { k: 'err', t: '실점 실수' }] },
    { k: 'act', t: '활동량·규율', lead: ['dist', 'spr90', 'fld'], cols: [
      { k: 'mins', t: '출전', f: 'int', raw: 1 }, { k: 'dist', t: '뛴 거리', km: 1 }, { k: 'spr90', t: '90분당 스프린트', d: 1, noPer: 1 },
      { k: 'plost', t: '볼 손실' }, { k: 'fls', t: '파울' }, { k: 'fld', t: '피파울' }, { k: 'off', t: '오프사이드' }, { k: 'yc', t: '경고' }, { k: 'rc', t: '퇴장' }] }];

  function statRows(d) {
    var st = d.stats; if (!st || !st.players) return [];
    var byName = {}, byId = {};
    (d.squad || []).forEach(function (p) { byName[p.name] = p; if (p.id != null) byId[p.id] = p; });
    return st.players.map(function (sp) {
      var sq = (sp.id != null && byId[sp.id]) || byName[sp.name] || {};
      return { name: sq.name || sp.name, id: sp.id != null ? sp.id : sq.id, pos: sq.pos, age: sq.age, keeper: sq.keeper, mins: sq.minutes || 0,
        goals: sq.goals || 0, assists: sq.assists || 0, apps: sq.apps || 0, s: sp.s || {} };
    }).filter(function (r) { return r.mins > 0 || r.apps > 0; });
  }
  function statValue(r, c, per90) {
    var v;
    if (c.k === 'mins') v = r.mins;
    else if (c.calc) v = c.calc(r);
    else if (c.sq) v = r[c.k];
    else v = r.s[c.k];
    if (v == null || isNaN(v)) return null;
    if (c.norm && v <= 1.0001) v = v * 100;
    if (c.km && v > 500) v = v / 1000;
    if (per90 && !c.pct && !c.noPer && !c.raw) v = r.mins >= 90 ? v * 90 / r.mins : null;
    return v;
  }
  function statText(v, c, per90) {
    if (v == null) return '–';
    if (c.pct) return num(Math.min(100, v), 0) + '%';
    if (c.k === 'mins') return num(v) + "'";
    var dec = c.d != null ? c.d : (per90 ? 2 : (c.km ? 1 : 0));
    return (c.sign && v > 0 ? '+' : '') + num(v, dec) + (c.km ? 'km' : '');
  }

  function renderStatsRoom(d) {
    var v = $('view-stats'), q = state.statsQ || (state.statsQ = { side: 'team', cat: 'att', per90: false, sort: 'xg', asc: false });
    var head = '<div class="toolbar"><div class="seg" id="statsSide"><button type="button" data-s="team" class="' + (q.side === 'team' ? 'on' : '') + '">우리 팀 선수</button><button type="button" data-s="league" class="' + (q.side === 'league' ? 'on' : '') + '">리그 TOP</button></div>'
      + '<span class="hint">' + (d.stats && d.stats.date ? '기록 기준 ' + ymd(d.stats.date) + ' · 게임 날짜로 일주일마다 새로 읽어요' : '') + '</span></div>';
    if (!d.stats) {
      v.innerHTML = head + '<div class="card"><p class="empty">선수 기록을 게임에서 읽는 중이에요. Yagobi를 켜 두면 1분 안에 나와요. (↻ 지금 갱신을 누르면 바로 다시 읽어요)</p></div>';
      wireStats(v); return;
    }
    if (q.side === 'league') { v.innerHTML = head + leagueBoards(d); wireStats(v); return; }

    var cat = statCats.filter(function (c) { return c.k === q.cat; })[0] || statCats[0];
    var rows = statRows(d).filter(function (r) { return cat.keepers ? r.keeper || r.s.sv > 0 : true; });
    if (!cat.cols.some(function (c) { return c.k === q.sort; })) { q.sort = cat.cols[2] ? cat.cols[2].k : 'mins'; q.asc = false; }
    var sortCol = cat.cols.filter(function (c) { return c.k === q.sort; })[0];
    rows.sort(function (a, b) {
      var x = statValue(a, sortCol, q.per90), y = statValue(b, sortCol, q.per90);
      x = x == null ? -1e9 : x; y = y == null ? -1e9 : y; return q.asc ? x - y : y - x;
    });
    var tools = '<div class="toolbar"><div class="seg" id="statsCat">' + statCats.map(function (c) { return '<button type="button" data-c="' + c.k + '" class="' + (q.cat === c.k ? 'on' : '') + '">' + c.t + '</button>'; }).join('') + '</div>'
      + '<button type="button" class="ghost" data-export="stats" style="margin-left:auto">⬇ CSV</button><div class="seg small" id="statsPer"><button type="button" data-p="0" class="' + (!q.per90 ? 'on' : '') + '">시즌 합계</button><button type="button" data-p="1" class="' + (q.per90 ? 'on' : '') + '">90분당</button></div></div>';
    // three leader cards for the category's headline stats
    var picks = (cat.lead || []).map(function (k) { return cat.cols.filter(function (c) { return c.k === k; })[0]; }).filter(Boolean);
    var cards = '<div class="leaders">' + picks.map(function (c) {
      var list = rows.filter(function (r) { var x = statValue(r, c, q.per90); return x != null && (q.per90 ? r.mins >= 270 : true) && (c.sign ? true : x > 0); })
        .sort(function (a, b) { return statValue(b, c, q.per90) - statValue(a, c, q.per90); });
      var open = state.leadOpen === 'st-' + c.k, top = list.slice(0, open ? 10 : 3);
      return '<div class="card lead"><h4>' + c.t + (q.per90 && !c.pct && !c.noPer ? ' <small>90분당</small>' : '') + '</h4>' + (top.length ? top.map(function (r, i) {
        var txt = statText(statValue(r, c, q.per90), c, q.per90);
        return '<div class="lrow" data-pid="' + esc(r.name) + '">' + faceHtml(r.id, r.name) + '<span class="who"><b>' + esc(r.name) + '</b><em>' + esc([r.pos, r.age ? r.age + '세' : ''].filter(Boolean).join(' · ')) + '</em></span>'
          + (i === 0 ? '<span class="lp g">' + txt + '</span>' : '<b>' + txt + '</b>') + '</div>';
      }).join('') : '<p class="empty">기록 없음</p>') + (list.length > 3 ? '<button type="button" class="lead-all" data-lead="st-' + c.k + '">' + (open ? '접기' : '모두') + '</button>' : '') + '</div>';
    }).join('') + '</div>';
    var thead = '<tr><th>선수</th>' + cat.cols.map(function (c) { return '<th class="r' + (q.sort === c.k ? ' sorted' + (q.asc ? ' asc' : '') : '') + '" data-sk="' + c.k + '">' + c.t + '</th>'; }).join('') + '</tr>';
    // colour each column's best values (top three) like stats sites do
    var best = {};
    cat.cols.forEach(function (c) {
      if (c.k === 'mins') return;
      var vals = rows.map(function (r) { return statValue(r, c, q.per90); }).filter(function (x) { return x != null; }).sort(function (a, b) { return b - a; });
      best[c.k] = vals.length >= 4 ? vals[2] : Infinity;
    });
    var body = rows.map(function (r) {
      return '<tr class="click" data-pid="' + esc(r.name) + '"><td><span class="player">' + faceHtml(r.id, r.name) + '<span>' + esc(r.name) + '<em class="pmeta">' + esc(r.pos || '') + '</em></span></span></td>'
        + cat.cols.map(function (c) { var x = statValue(r, c, q.per90); return '<td class="r num' + (x != null && x >= best[c.k] && x > 0 ? ' topv' : '') + '">' + statText(x, c, q.per90) + '</td>'; }).join('') + '</tr>';
    }).join('');
    v.innerHTML = head + tools + cards + '<div class="squad-wrap"><table class="squad stats"><thead>' + thead + '</thead><tbody>' + (body || '<tr><td class="empty" colspan="12">이 분류에 해당하는 선수가 없어요.</td></tr>') + '</tbody></table></div>'
      + '<p class="note">' + (q.per90 ? '90분당 기록은 270분 이상 뛴 선수만 리더 카드에 나와요. ' : '') + 'xG·xA는 게임이 계산한 기대 득점·기대 도움이에요. 초록 글씨는 그 항목 팀 내 TOP 3.</p>';
    wireStats(v);
  }

  function leagueBoards(d) {
    var boards = (d.stats && d.stats.league) || [];
    if (!boards.length) return '<div class="card"><p class="empty">이 리그의 선수 통계를 게임에서 받지 못했어요. 게임에서 리그 → 선수 통계 화면을 한 번 열어 두면 도움이 될 수 있어요.</p></div>';
    return '<div class="leaders">' + boards.map(function (b) {
      var open = state.leadOpen === 'lg-' + b.type, rows = b.rows.slice(0, open ? 10 : 3), mineIn = b.rows.filter(function (r) { return r.mine; }).length;
      return '<div class="card lead"><h4>' + esc(b.title) + (mineIn ? '<small class="mine-n">우리 ' + mineIn + '명</small>' : '') + '</h4>' + rows.map(function (r, i) {
        var val = r.text || (r.value != null ? num(r.value, r.value % 1 ? 2 : 0) : '');
        return '<div class="lrow lg' + (r.mine ? ' me' : '') + '" data-lp="' + esc(r.name) + '" data-lt="' + esc(r.team || '') + '">' + faceHtml(r.id, r.name, null, r.mine ? null : r.logo) + '<span class="who"><b>' + esc(r.name) + '</b><em>' + (r.logo != null ? '<img class="glogo" src="/img/club/' + r.logo + '" alt="" onerror="this.remove()">' : '') + esc(r.team || '') + '</em></span>'
          + (i === 0 ? '<span class="lp ' + (r.mine ? 'a' : 'g') + '">' + esc(val) + '</span>' : '<b>' + esc(val) + '</b>') + '</div>';
      }).join('') + (b.rows.length > 3 ? '<button type="button" class="lead-all" data-lead="lg-' + b.type + '">' + (open ? '접기' : '모두') + '</button>' : '') + '</div>';
    }).join('') + '</div><p class="note">항목 이름과 숫자는 게임의 리그 통계 화면 그대로예요. 우리 선수는 강조돼요.</p>';
  }

  function wireStats(v) {
    var q = state.statsQ;
    [].forEach.call(v.querySelectorAll('#statsSide button'), function (b) { b.onclick = function () { q.side = b.getAttribute('data-s'); renderStatsRoom(state.data); }; });
    [].forEach.call(v.querySelectorAll('#statsCat button'), function (b) { b.onclick = function () { q.cat = b.getAttribute('data-c'); renderStatsRoom(state.data); }; });
    [].forEach.call(v.querySelectorAll('#statsPer button'), function (b) { b.onclick = function () { q.per90 = b.getAttribute('data-p') === '1'; renderStatsRoom(state.data); }; });
    [].forEach.call(v.querySelectorAll('th[data-sk]'), function (th) { th.onclick = function () { var k = th.getAttribute('data-sk'); if (q.sort === k) q.asc = !q.asc; else { q.sort = k; q.asc = false; } renderStatsRoom(state.data); }; });
  }

  // Opta box in the player panel: per-90 numbers and where they rank in the squad.
  function optaBox(d, name) {
    var rows = statRows(d), me = rows.filter(function (r) { return r.name === name; })[0];
    if (!me) return '';
    var keeper = me.keeper || me.s.sv > 0;
    var keys = keeper ? [['sv', '선방', 0], ['svp', '선방률', 1], ['xgp', 'xG 방어', 0], ['cs', '클린시트', 0], ['pcp', '패스 성공률', 1]]
      : [['xg', 'xG', 0], ['shots', '슈팅', 0], ['kp', '키패스', 0], ['xa', 'xA', 0], ['pcp', '패스 성공률', 1], ['prog', '전진 패스', 0], ['drb', '드리블', 0], ['tkc', '태클 성공', 0], ['int', '인터셉트', 0], ['pwon', '볼 획득', 0]];
    var pool = rows.filter(function (r) { return r.mins >= 270 && (keeper ? r.keeper || r.s.sv > 0 : !(r.keeper || r.s.sv > 0)); });
    var lines = keys.map(function (k) {
      var col = { k: k[0], pct: k[2] === 1, norm: k[2] === 1 };
      var mine = statValue(me, col, !col.pct);
      if (mine == null) return '';
      var vals = pool.map(function (r) { return statValue(r, col, !col.pct); }).filter(function (x) { return x != null; });
      var below = vals.filter(function (x) { return x < mine; }).length, pctile = vals.length > 1 ? Math.round(below / (vals.length - 1) * 100) : null;
      var cls = pctile == null ? '' : pctile >= 80 ? 'hi' : pctile >= 50 ? 'mid' : 'lo';
      return '<div class="pr"><span>' + k[1] + (col.pct ? '' : ' <em>/90</em>') + '</span><b>' + statText(mine, col, !col.pct) + '</b><div class="prb ' + cls + '"><i style="width:' + (pctile == null ? 0 : Math.max(4, pctile)) + '%"></i></div><small>' + (pctile == null ? '' : pctile) + '</small></div>';
    }).join('');
    if (!lines) return '';
    return '<div class="pd-sec"><h3>Opta 스타일 기록<small>막대: 팀 내 백분위 (270분 이상)</small></h3><div class="prs">' + lines + '</div></div>';
  }

  // ── Player of the month ────────────────────────────────────
  var monthNames = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];
  function monthLabel(m) { var p = (m.month || '').split('-'); return p.length === 2 ? monthNames[(+p[1]) - 1] : m.month; }
  function monthMvp(m) {
    var list = (m.players || []).filter(function (p) { return p.rating; });
    var min = list.some(function (p) { return p.apps >= 2; }) ? 2 : 1;
    list = list.filter(function (p) { return p.apps >= min; });
    list.sort(function (a, b) { return b.rating - a.rating || (b.goals + b.assists) - (a.goals + a.assists); });
    return list[0] || null;
  }
  function monthTop(m, key) { var l = (m.players || []).filter(function (p) { return p[key] > 0; }).sort(function (a, b) { return b[key] - a[key]; }); return l[0] || null; }
  function partialNote(m) {
    var from = (m.from || '').split('-');
    return from.length === 3 && +from[2] > 3 ? (+from[1]) + '월 ' + (+from[2]) + '일부터' : '';
  }
  function monthCard(d) {
    var months = d.months || [];
    if (!months.length) return '';
    var m = months[0], mvp = monthMvp(m);
    if (!mvp) return '';
    var g = monthTop(m, 'goals'), a = monthTop(m, 'assists'), note = partialNote(m);
    var prev = months[1] && monthMvp(months[1]);
    return '<div class="card motm"><h3>' + (m.current ? '이달의 선수' : monthLabel(m) + '의 선수') + '<small>' + monthLabel(m) + (m.current ? ' (진행 중)' : '') + (note ? ' · ' + note : '') + '</small></h3>'
      + '<div class="motm-main" data-pid="' + esc(cleanName(mvp.name)) + '">' + faceHtml(mvp.id, cleanName(mvp.name), 'motm-face') + '<div><b>' + esc(cleanName(mvp.name)) + '</b><span>' + mvp.apps + '경기 · ' + mvp.goals + '골 ' + mvp.assists + '도움 · ' + num(mvp.minutes) + '분</span></div>' + rtChip(mvp.rating, true) + '</div>'
      + '<div class="motm-side">' + (g ? '<span>⚽ 이달 최다 골 <b>' + esc(cleanName(g.name)) + ' ' + g.goals + '골</b></span>' : '') + (a ? '<span>🅰️ 이달 최다 도움 <b>' + esc(cleanName(a.name)) + ' ' + a.assists + '개</b></span>' : '')
      + (prev ? '<span>지난달(' + monthLabel(months[1]) + ') MVP <b>' + esc(cleanName(prev.name)) + ' ' + num(prev.rating, 2) + '</b></span>' : '') + '</div></div>';
  }
  function monthTimeline(d) {
    var months = d.months || [];
    if (!months.length) return '';
    return '<div class="card" style="margin-top:14px"><h3>월별 MVP<small>Yagobi가 매달 첫 기록부터 모아요 · 최근 4개월</small></h3><div class="mtl">' + months.map(function (m) {
      var mvp = monthMvp(m), g = monthTop(m, 'goals'), note = partialNote(m);
      return '<div class="mtl-i">' + '<div class="mtl-m">' + monthLabel(m) + (m.current ? '<em>진행 중</em>' : '') + (note ? '<small>' + note + '</small>' : '') + '</div>'
        + (mvp ? '<div class="mtl-p" data-pid="' + esc(cleanName(mvp.name)) + '">' + faceHtml(mvp.id, cleanName(mvp.name)) + '<span><b>' + esc(cleanName(mvp.name)) + '</b><em>' + mvp.apps + '경기 · ' + mvp.goals + '골 ' + mvp.assists + '도움</em></span>' + rtChip(mvp.rating) + '</div>' : '<p class="empty">기록 부족</p>')
        + (g ? '<div class="mtl-g">⚽ ' + esc(cleanName(g.name)) + ' ' + g.goals + '골</div>' : '') + '</div>';
    }).join('') + '</div></div>';
  }

  // ── League player card (from 리그 TOP) ─────────────────────
  function openLeaguePlayer(name, team) {
    var d = state.data, boards = (d.stats && d.stats.league) || [], hits = [], who = null;
    boards.forEach(function (b) {
      b.rows.forEach(function (r, i) { if (r.name === name && r.team === team) { hits.push({ title: b.title, rank: i + 1, text: r.text || (r.value != null ? num(r.value, r.value % 1 ? 2 : 0) : '') }); who = who || r; } });
    });
    if (!who) return;
    var html = '<button class="ghost close" id="drawerClose" type="button" aria-label="닫기">✕</button>'
      + '<div class="pd-head">' + faceHtml(who.id, who.name, 'pd-face', who.mine ? null : who.logo) + '<div><h2>' + esc(who.name) + '</h2><p>' + (who.logo != null ? '<img class="glogo" src="/img/club/' + who.logo + '" alt="" onerror="this.remove()">' : '') + esc(who.team || '') + (who.pos ? ' · ' + esc(who.pos) : '') + '</p></div></div>'
      + '<div class="pd-sec"><h3>리그 순위에 든 기록<small>' + hits.length + '개 부문</small></h3><div class="lp-list">' + hits.map(function (h) {
        return '<div class="lp-row"><span class="lp-rank r' + Math.min(h.rank, 4) + '">' + h.rank + '위</span><b>' + esc(h.title) + '</b><em>' + esc(h.text) + '</em></div>'; }).join('') + '</div></div>'
      + (who.mine ? '' : '<p class="note">다른 팀 선수는 리그 TOP 10에 든 기록만 보여요.</p>');
    $('drawerCard').innerHTML = html; $('drawer').hidden = false; $('drawerClose').onclick = closePlayer;
  }

  // ── Toasts: a new result or a new achievement while the window is open ──
  // Which screen a notice is about (from its words), so clicking it goes there.
  function toastView(title, text) {
    var t = (title || '') + ' ' + (text || '');
    if (/저장했어요|실패|이미지를 만들지/.test(t)) return null;
    if (/다이어리/.test(t)) return 'diary';
    if (/유스|유소년|인테이크/.test(t)) return 'youth';
    if (/트로피/.test(t)) return 'trophy';
    if (/스토리|기사|인터뷰|칼럼/.test(t)) return 'story';
    if (/이적|영입/.test(t)) return 'market';
    if (/업적/.test(t)) return 'ach';
    if (/순위|경기|노트|메모|약속|브리핑/.test(t)) return 'now';
    return null;
  }
  function toast(icon, title, text, view) {
    if (!toastOn(view)) return;
    var box = $('toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
    var go = view === false ? null : view || toastView(title, text);
    if (go && !$('view-' + go)) go = null;
    var t = document.createElement('div'); t.className = 'toast' + (go ? ' go' : '');
    t.innerHTML = '<span class="ti">' + icon + '</span><div><b>' + esc(title) + '</b><p>' + esc(text) + '</p>' + (go ? '<em class="tgo">눌러서 바로 보기 →</em>' : '') + '</div><button type="button" aria-label="닫기">✕</button>';
    t.querySelector('button').onclick = function (e) { e.stopPropagation(); t.remove(); };
    if (go) t.onclick = function () {
      t.remove();
      if (state.mode !== 'live') setMode('live', true);
      state.userChose = true; showView(go); window.scrollTo(0, 0);
    };
    box.appendChild(t);
    // Notices stay until ✕ is pressed; only the oldest goes when too many pile up.
    while (box.children.length > 6) box.removeChild(box.firstChild);
  }
  function announce(prev, d) {
    if (!prev) return;
    var a = (prev.recent || [])[0], b = (d.recent || [])[0];
    var playing = d.liveMatch && (d.liveMatch.scores || []).some(function (x) { return x.mine && x.live && !x.done; });
    // Shown once per match, remembered on disk: a read that came back without the latest match (or a
    // restart) must not bring an old match back as "just ended".
    var lastKey = saveKey(d, 'lastmatch'), lastShown = loadJson(lastKey, null), bId = b ? b.date + '|' + b.opp : null;
    var freshMatch = b && !playing && (a || lastShown) && (!a || a.date !== b.date || a.opp !== b.opp) && bId !== lastShown && (!a || !a.date || !b.date || b.date >= a.date)
      && (!lastShown || !b.date || b.date >= String(lastShown).split('|')[0]);
    if (b && !playing && !lastShown) saveJson(lastKey, bId);
    if (freshMatch) {
      saveJson(lastKey, bId);
      try { if (aiOn(d) && aiAuto()) { aiWrite(true); toast('✍️', 'AI가 경기 기사를 쓰는 중', '다 쓰면 알려 드릴게요.', 'story'); } } catch (e) { }
      try { matchCard(prev, d, b); }
      catch (e) {
        var res = { W: '승리', D: '무승부', L: '패배' }[b.res] || '';
        toast(b.res === 'W' ? '🎉' : b.res === 'L' ? '😞' : '🤝', '경기 종료 · ' + res, (b.home ? '홈 ' : '원정 ') + b.opp + ' ' + b.gf + '-' + b.ga + (b.comp ? ' (' + b.comp + ')' : ''), 'now');
      }
    }
    // Achievements: each one celebrated once, remembered on disk for the season. A read that briefly
    // came back without them (or a restart) used to bring every old one back as new.
    var shownKey = saveKey(d, 'achshown'), shown = loadJson(shownKey, null), now = (d.achievements && d.achievements.earned) || [];
    var had = {}; ((prev.achievements && prev.achievements.earned) || []).forEach(function (x) { had[x.name + '|' + x.tier] = 1; });
    if (!shown) { shown = {}; Object.keys(had).forEach(function (k) { shown[k] = 1; }); }
    var fresh = now.filter(function (x) { return !shown[x.name + '|' + x.tier]; });
    // Many at once after a read that had none: not just earned, only not seen before; noted quietly.
    var burst = fresh.length > 2 && !Object.keys(had).length;
    fresh.forEach(function (x) {
      shown[x.name + '|' + x.tier] = 1;
      if (burst || had[x.name + '|' + x.tier]) return;
      rememberAch(d, x);
      if (achPopOn()) celebrate(x);
    });
    saveJson(shownKey, shown);
    // A new first-team signing or sale: a notice that opens the article in the paper (each one once).
    try {
      var trKey = saveKey(d, 'trseen'), trSeen = loadJson(trKey, null), trFirst = !trSeen; trSeen = trSeen || {};
      recentTransfers(d).forEach(function (e) {
        var id = (e.inbound ? 'in|' : 'out|') + e.x.player + '|' + e.x.date;
        if (trSeen[id]) return; trSeen[id] = 1;
        if (trFirst || e.days > 3) return;
        var who = cleanName(e.x.player);
        var dl = null; try { dl = deadlineOf(d); } catch (er) { }
        toast(dl ? '🚨' : '📰', (dl ? '데드라인 데이 속보 · ' : '') + (e.inbound ? (e.x.loan ? '임대 영입 · ' : '오피셜 · 영입 · ') + who : (e.x.loan ? '임대 이적 · ' : '오피셜 · 이적 · ') + who),
          (e.inbound ? e.x.club + '에서 합류' : ro(e.x.club) + ' 떠남') + (e.x.loan ? '' : e.x.free || !e.x.amount ? ' · 자유 이적' : ' · ' + e.x.fee) + ' — 스토리 신문에서 기사 보기', 'story');
      });
      saveJson(trKey, trSeen);
    } catch (e) { }
    var matchShown = freshMatch;
    if (!matchShown && prev.status && d.status && prev.status.position && d.status.position && prev.status.position !== d.status.position)
      toast(d.status.position < prev.status.position ? '⬆️' : '⬇️', '리그 순위 ' + d.status.position + '위', (d.status.position < prev.status.position ? prev.status.position - d.status.position + '계단 올랐어요' : d.status.position - prev.status.position + '계단 내려갔어요') + ' (' + prev.status.position + '위 → ' + d.status.position + '위)', 'now');
  }

  // ── Achievement unlocks: a celebration card and a feed that survives restarts ──
  var tierInfo = { legend: ['전설', '#b58cff', '💜'], gold: ['금', '#e8c547', '🥇'], silver: ['은', '#c4cdd8', '🥈'], bronze: ['동', '#d08a52', '🥉'] };
  function feedKey(d) { return saveKey(d, 'achfeed'); }
  function achFeed(d) {
    try {
      var v = localStorage.getItem(feedKey(d)) || localStorage.getItem('yagobi.achfeed.' + (d.club || '') + '|' + (d.season || ''));
      return JSON.parse(v || '[]');
    } catch (e) { return []; }
  }
  function rememberAch(d, x) {
    try {
      var list = achFeed(d).filter(function (f) { return !(f.name === x.name && f.tier === x.tier); });
      list.unshift({ name: x.name, tier: x.tier, detail: x.detail, category: x.category, date: d.gameDate, first: x.first });
      localStorage.setItem(feedKey(d), JSON.stringify(list.slice(0, 30)));
      diaryAdd(d, { id: 'a:' + x.name + ':' + (x.tier || ''), kind: 'ach', icon: '🏅', title: '업적 달성 · ' + x.name, text: [x.category, x.detail].filter(Boolean).join(' · ') });
    } catch (e) { }
  }
  // What pops up is a matter of taste: every kind of popup and alert can be switched off (records keep counting).
  var POP_KINDS = [
    ['match', '⚽', '경기 결과 팝업', '경기가 끝나면 결과·순위 변화·팬 MOM 투표 카드'],
    ['ach', '🏅', '업적 팝업', '업적을 달성하면 뜨는 카드 (업적은 계속 기록돼요)'],
    ['pack', '🎴', '카드 팩 팝업', '새 카드가 나오면 뜨는 팩 (꺼도 카드 탭에서 열 수 있어요)'],
    ['window', '💼', '이적시장 결산 팝업', '이적시장이 닫히면 뜨는 성적표'],
    ['rewind', '⏪', '시즌 리와인드 팝업', '시즌이 끝나면 뜨는 스토리'],
    ['review', '📖', '시즌 결산 팝업', '시즌이 끝나면 뜨는 결산 안내'],
    ['trophy', '🏆', '트로피 팝업', '우승하면 뜨는 축하 카드'],
    ['challenge', '🎯', '챌린지 완료 팝업', '챌린지를 달성하면 뜨는 카드'],
    ['whatsnew', '🆕', '패치 노트 팝업', '새 버전을 설치하면 한 번 뜨는 패치 내용'],
    ['bigmatch', '🔥', '빅매치 특집 팝업', '더비 · 상위권 맞대결 · 결승전 전에 한 번 (꺼도 현황에 띠로 남아요)']
  ];
  var TOAST_KINDS = [
    ['toast', '🔔', '작은 알림 전체', '오른쪽 아래에 잠깐 뜨는 알림 모두'],
    ['t-market', '💸', '이적 소식 알림', '영입·방출·이적시장 뉴스'],
    ['t-cards', '🃏', '카드 알림', '카드 진화·새 카드 안내'],
    ['t-club', '🎙️', '클럽하우스 알림', '기자회견 결과·등번호 소식'],
    ['t-fans', '🗳️', '팬 투표 알림', '스코어 적중 같은 투표 소식']
  ];
  // Patch notes: one short card, shown once after an update. Rewrite WHATSNEW for each release (new id).
  // Patch notes with pictures: one card per change (a cropped screen with the changed part outlined), shown once
  // after an update. Rewrite WHATSNEW and WN_IMG for each release (new id).
  var WN_IMG = {
    paper: "data:image/webp;base64,UklGRkpBAABXRUJQVlA4ID5BAADwEgGdASqAAmgBPqlQokymJKOipRMrAMAVCWdu+D0UvtJp2OQDrwP/LyRUfd5ex/xuH3bZ9Eeej/SerDzBf7n0QvMB/LP916tvo23jT/AeoB0tH91yYjzb/fvUF4Rfef75+QXpn+P/P/4f81fXHyX9af9x6F/yj7c/sv7p5+/7P+7+Kfxh/vP8P7Av5b/P/9r/d/Xt+Y/7HaxaB/tf+j/lvYF9hvrP/U/xni1f3X+Z9RP0H+0f8H/Kfk59gH8x/rX/K/wHtN/qvBh+4/7n2Av5x/av/H/kf9b8Lf9h/7P9r+b/t3/Sf9V/8/9Z8Bn9H/wHWx9H392SZIh4ZCR/AfplAp8VlPNxgQUGhXXudkiVKmfkRv/0EbBqplUkCWE165vfeTXuBEgi70cyGN9Vg1DtiYS++I+FuWwah2xMJffEN/uXSB3iDNQxMvNHcYiUgdzQE0Irp1Ih2+AcJ59PIQ0B2JH15JJQeicEQ1q0KyK0BjPgaPO1H/HQunbmvfD1rbGhYCicogAXLGrc/vASya4sMowa9PrMyI1nisEGq0Sbh1cbzEKyCvGD8SvRAB8O6GYRxULS4J7p6F0CLbgWKvSGI7+REHKLtwLFXoQ0Pyu0dkZbtDh2ehSVLt1ejiyrcGeLyyCruXGI0Ktfig+YYHaNdUeoA1gI2BqqYl9uggWyXRfMQpHGEUKztvVVVVVVVVVVVVVTaAj88aTfg5a9I+M8W95qlwlfRxWK4pvbjKmfEGwWYstw1ywiPMx84tyqIfcvqrOvOLctg1BK65c9dc61JvLzUuBhecLIXMfrZjuBr1aO1P7kCPkBxA9mIs9wnWpOxYke1DZ6xSIjAYXvZot5RtEJNTxSBbG8VEJQRgQbjTsL8A2ScDci+fIf06z1gQuePZsJIYJlQEzsYUhNonVHmJkXhruyZLBQUC0CMUwS8fJgK5TMhrgWMEUg/SpsYEwugNHKRCzM753lEyxl4zJA+Fnr45RnAtg3lP1u/95nZp7W40YOgeOmbup5d3YE8RIITw7wOB3R+OPKBXJzE6819ibFVNLEJm7upbrWESLmyU5RQnf4L1e73w/szViUI5L5RmAGVbMn9kr3TtJ7CV8Fi54PSieQq1xeVZ5jbYNjpqHVYdofeoX1ZeL8Zt2siS6XNNqjzbX8dIgUG5ckHWN9QLqOOPPPGyuBsK2SU/ydn4hWJZHO4J+5jRX79MQXWECCrFLD31i5hxdCQJulYPfKnnI2zAWpnmnQA4wyQ2gtr4eRCcutUdRGXho/YwlgTBmUEo6Gl9nVPGLXo66vnHhqX1PrqAgsz4M2ExA+diJh2c//NcVgJOef+qn0mR7xEnlhcWJ0CAFauW0mmFsEUWDWGd3Z0gPrGkm2DZbMo41HbDhI0tKfM9nbpm+EQ8rcHHDEWLB7EhQw6Uyda5isayZIa5hEAo1xUH5or6axJDYFB7V2li6OgVKHsPaLOFf0q62e0fJYi98cvPYnXt2YPjkAFP+RqSkXvUbLQYEwzkIKBM2VQn6nzUIG5r5BNhvN3LcSuxr169eqc4yME2Q5UTalqRsuXVmQqze2pZYMX5DvMguLIKBJw8B+eSGwgYW/WsEE55YQceq9zOKwBHWzsyj8K1GbR9fCI6jU0rskhnja5rlO3K7HzdVze8Vs76HcYg8pdB8JCoQX/MurmbtBZc4gyEEHmlEPlT0pOener7IFvrP3vNacErn+kcKG/FRHA1/0ElLCtat9mhwo8BPjJvv5IYkVdMeeYmtT3IgEMgLmLfEFxZtRSNWqqwpBLL7aBM1QUZWoHB0Ht2KFO6VRRkhLXIz8qhZ+UPwL5HawFSQGxJZfULFXfHz/FC4dGBX0Us0H0SeVPTeKqp26Lecp9dy+VZXmS2l3hNijY1pgpNGmh949fQEJN23ae4OSnZCfdkuYn5OMZD9W6nwpqKrkiLRBrf0NZmiIeUZf8XlfHKItd4mQYMk6B2soq8Z5lACfSSKRGjRPJQBImZ6KVmJjSMKgi/w25D1ZBR6940kssRKjIbu5F93MUTNGIOo5g4urM39cBdtw/42Wn/npEgAKqoUztaMKWwArOg1Il+JLfrQ7lWWK4T+MfXPe8M3xBbMUg0p0B0lzZEo1KKTZVD0KgRG6vVEyDxY1q8ec93m3jB+EU5jdGAIOePs+mMSjaZBDNW4fhMof7EC+u3vsMRt+kcUXmh56IJK4Qbz/IgfKohnp3X60JPH1/QQbvuNQyRQnVqmNpyDinyOVQtnQrhntkxnBKYgPQor8jX1XeqpsEtyUPZ2lpLtgtgT62W0SHL/4gZVs2DF4aOZK2fIWioREqNa1mVIv1s1CJe3zJDSrPFvvN6BD8DeS9kQ8TKTgtr9ofLbFWtuFkR/urXZhC5ObvSIeXGTtr3atkZObWuAveiiOOR7qze3ZArFg0/0ZJGo9dzlC4HR55qlqR4PuYIPey4xg37xx+DP+lJsMg6Sy6GbuZMjtOMKOiHuLdhr5J4zr01PBodYUsow6CKKe9qD6nlB6YeUI4cnFYLuAttvAZdiPT7k5gt6isVtd2cPddDB2RfC4/j2wmP40sT7UYCRnPQBbI4o2X9/WKM2wsm7q3sZwiG5CKMcebgoaAyYFD0QGZAUudfU9yCIkppnipQetW8xA+ODVkmlTZMShuSb/rykNH5pcBdRMF9Sqs20ar510o4LQumcIkBkdYx8wFI3LBtcF3jhL+VO9LMf9R1lXtgAvNWN57l9QeeifVjlOG9jH08pEtyyTMPNxyQd+qqU+PZN3z4YAmn/txtFCYYtC/XTcHMaww4lwjIG0hM8hArreTDP1sMb8LmPuX1VnXnFuVREqNc/sVpAyZThQpXEq1u7Y87hjQVLFYJFlQoOr1Lq/xvVsyJZd5TvErJWt14W0qGIQ+5fVWdecW5VZHqi9Ah9y+q6CejbcqiH3L6qzrzi3LLgA/soBfFKA3GR8bhBNh54TOpXwko0ZhqzO78YN8mV/h6eXGnkr3CXis1dy28WHza4681FGnf5EsW4dg8E1pFr6ZgSuAiXjcyuUvKEFPwzNFhAZMShIAmYzNySqmQOcBfwTf8qYiOQdBndGNa7/GAhaXAExxCdUF+zPeX01wL3Qx6rRGDfsmPHXqP5BX+NtXBmjiNCo5kPJ23epQ/Ss2YcuO+zsyzWYC5S5wL5lQ3F8M6h8f3709oNJEzBLPsvy2zBntJgHzZf/LjKq6mezSPZzURr7Xf0qHUzox2BQes3Y1WCDoSPMgJCVJqmMJSGBRPUOjs7qwBlR65jvxqbH6LZd7pz8e6MuZAj4tBoBdl5ch9SF/l2NMuShratf3d28Ie3l8gqQboT3lVx+enZE11SlJ8UtdLGzF/yWw/R4RDfyuu+gQKmv8NlBr39b9za9rUqjaI0Z0gGW9L6m9clOtBNnvnpKfrrFutehbrq2DGkAYqrLgCAaqqM4sbdIbXoCc+C8EbrqDz/vgVHSe+4gO90WVmfsJ9T/+/4W73tbNe9WDCFd8OEobPrc4pj3RY1kb9OLCZfSSAGOzrhma+56Nsm4sohZ0EwTIfL2iOiXiQpDRB3jSRzfsoOq1sfOaVSKEwwRgAxk8xIdLuv/SHrWnyBrHGUk30RHQs/J90lfkvoPf07mUr/21WOFD7F4cOZOXdeIyjp2qeScw5xJOz33t0ju/nAQO1eXaGyt+97IEBDvD521RgLbBdtO/k7+K78pggePL6zu1kYz9V/+7NrliGhcGG6izm3EGceDYDfyFmBfG77d8DiEytJcOzP/lSgvtgDknspybMgZkPY+OK4ISM1fFrnN4hprcZ6ujeMxFRTV5bSEwlIKsfFqPF2kbHNmwlwdu4+gjjVgJmoz0FWDln1069RfQpM14xBQPA1Cv7oaWkoiBC6+eZRedPS8TqUU2HjM87SCxhABQlH2eECl1IOGX+9xxopOdk3rTOqtG5HRmEPNnq34iqXVusKEcfSgIzF0mwwvcnkO6UjP92VcGdv1ALGlHC3d5YxBHe4iD905EMccExaPTAx4IXyboRavuLz7s1/6pizwsiMMHLzFKCBVz5A9+UM0IXdxX00Yby/hT2WpMPcNQyPKidulVPnIJBdCaCifTKJI4UnUvUUUwZ9NSdTLuppqfBiMuR3PFaF2W8aTynZFyJf75Edn86iq+Fp+SFLJKD9uEz357lpM+VRtWNL3R/CYRHzfwlzjrHICHcUGn43Ul/sASU1z3mMEIfGnikvxFjDHCgYhCxeeaTD9ZUmuKKGK4AAArfez+lVi9IVyN1tTJqWg0/0MstonnAV8W039NONZMPKPdU4eAZvClikL7yvzPL03/DkJiiceArLcxkPfmyAAYJpR4Q7g/L1GNc6csyqmrmGveB/usdsiFAyKhW0kTXnWgSJLVNN2ib+eWrEnfgE1T7EUUr9F2sCJfmOkqixnkCGB8N5/RKp5kVpfrPhC59/C4N+QhhlN4xMz8iB3uFyYrwRsLkTW88qoacdVO4LY0vt9NzdoznJ3rFNjl+3ph2rJu8tJa7+SalppBMq+QhSho+txa6j+AMxCLcKHYPmn9H+tpU8LlH7nBcKeP3YeqP6VehwlZVQO9ca/d5DuFTVaVO9SGchKcvPQubNnvTiFpsOcUEBnKpkVVNGunJDtBOlDk5uiffLKV9Pugf6FPkXTaGuqlJGdfjPXhxNPR6SjYEGB3UInnEbXvjNJuzJaT14gRY+an4Wsn26hVLUdgzQ9am0ioML5w+1/DimKu+5BtpmTt+IWUfVkSE9KDyJmBFZEPs6Bud0RRNJ+TufiqTtLImDPiUmJ6ZHWNS7+f6WGG5u/4iKV8a29C8g31zDsX4xC4zmm4eB+b0K5nkCj+QRfQN2C3DR2O2wB3zRaNoutcJgA4fFjo9S+J1CgTviE7kb/WqR70ZkCI0teqftZaGQQU3lTA4aOPcCzp+cjiERX6y/MjgBiLtrobSWApyDdsnARbBmbQfUT2WAcL3MG8qpQEsjsAluo+HKCwuJDX7sjWPfTyBS1HQtjrN/+Xxl3X7EQ9bFhzZEvuhRZaWz3fLk9waXeaQX6QL8+z1WanO/gAFpFGFG1v5tcZYlhbcn69kPQBKFZgTUHLdFCZS57LO2vVgJ1/RxGg/earJx0oovTcvFIExZ74pJR/xOdDLrtlHibnGXPZZ3TLwzN9D+r6YuhnfShWhf1WlzZJK8TFFws0T8cKZuRXvzB0VvkNGeh622lKmLaGQZAfe0JoZ0Zj9I0QitPrXnX5iyQRmwT2s91AU9HRqadWauc80Wwq5Qt17sgBPPaLSAzBwRE/1hh9EZjRLar43DW1oNumk/VE1wigbXhOemdKzZncFyRCkYaj6YWWSZbYBOJYsOBvDALkVQmrSrG9+JFrKNrC2S5Ph1HFSh36KzOpKIA8Rjy5Xe2ObsglM+NBmwWjaYgovjigl+AQn0Cg4n/nDBoVT/SiIPvDCVv7H2owjRQq8B4aYg9924X2J8P6QooULtihPtEvRx/GuKAwiZWlK1FWkKMEb6cpdukfjEX4pWWmmPq1ZARzv/JTanhZ/Sypv1OJ5Zs8sCaWM9/WLgEYl3POeZ6kbNGTuWcGRWuVrrUxQ9p3kOn6BnYf6hqB1uVlTF/pBwcyEpjPBwcYYWkx8AD58Lo0t9bad731Y7pBaXYAAzPZh3dlO+50XfroUsIU9GgkzSWz6J7shTTdh9NmnTIJJzPBzVaj8NsNicIOfwtQlAGw+maUekPAygHtinh9cccB9wXk8ZonZGLqNQrwuNtkvTR55Byg80k7oCAnmOvFe8eJQLV7bj/8B76xzfXZVpQsXGAWDCHlSc9u8MKRnotQteXbQjiI6ycMqtPMch1WwI7sKko+VF6/h05/BW+TldoQP8LRIK1cqVM+5WOImrHOmgZQeXUjvGSwnhEhe9C6m1R7RKdKLqeFN6YklqaI85u9wYwLGz+5/QfO1a6HlpzTBJFGoxW7U9SpWJSicvxgvWXSB40HsdpqMEyUAwpVeeISlobzoietKzJ2YVluz51MIpGgvqEK8kmLfvDgYQglnI05uY1dQAJ34EPnfLfiC8gTby9wIFJ0qaLrCiAA70wOKZPQHBgPUSTcojY3Q2dFidGi5KRzQverIdk8wBQDtj5oWWqhb91B6hSe7R+tGupwTf2Qg302eJyTbWmN86wUYa9kiR07UooGylcUnN6QOszHB/zE7avlif5QIVKLPyXMZ67E0gChpdg6vLHvL4r9F//gV96JAwaDas8Sb8QkCj72e3RNJuUsg146bJ8Rlx0VvjRlGmedxlFizDu3GFDTcKfkF8Sotw4tFkIA/riit3hZe1U+Yf6U34ClzJN4DNpKgCi9Xm+mR4Lv0xti7474gqackb9NVKKq7B6SeEpvKzOEsFCMgiMcYyl49kh1JdzcR9Bw6YbIio6gbw8YfDRVcKX5fsUST3i6S18t7uCJYcSlvtVJkDz9eH4rkNVO0igsIdvGxkdWzpGxiv+h76rQGLcCPjD2fFg/slPktJgt6qfu7/WyAJ9LH1Wl/0Ap80ZsnIeQuncgQS8DmukwyA4NvhpCZ0qj8c51tgCWjdy5G6ITwXfo8M1C+Ub8zD4sbaJA+/iLYjL7D+hZZOkc3vLJu4t5b5Z8ALr30umAXg3WB9G+3S+lYWx8L3uGGSs9h8ccbph+FgqILnFlqGRqoSoC4h8ztG7+OXpce/IaHfGlAMpE2BwvALPrETvPA58NaSLr4gcrmECpzVBnjHyoWMhr2kVP2Vx907Oq/daiBAN4On8GXGd53ZrCPJ5e5J7h5Abglpe99OcbmsDQQc3+r3YYLVNwskGZpoUz9QhhHtIXvzlb4v563h7sMw7bMNXJEcAHdTA1RFaWVghBlKrzGZQYMKYIQPz0hZrl5foweKZ2fObSdMae/xfvqVZQZ4Z5n3xOGPIjX7p8Pae0boqTLOgoXDzc0yz3jDn7GFKZQXaQVwXV2rpO1EwJuEYbn3a//2X/h6/r+u2m5MelqDvpDgBEnlLqjSqYiecImDUldpeVfy+80SvlRv52zOzteufLR1JLI4PVAYnOkMXsIm8kH5y1NxW5nydzqF977ZdCRyoPlU5QkWWaxQhm0eaa/iPsVnXuKYI09nEFys9ieSYzV/k9ucUYGofxhwLJpU/5C2tZSKIZdUOeBu5awEuGO9XYQtN0T9Xxr7Qvyx0crqrhnN72BuRfpmbrxM+q2OjPKmkGFQhSofqS14JpTHqebB4sADGYqPAdWOnZseb+hiOuSgqwuUMNZX4/HhSkSztQnRDvWvuC7YEyYc2+oMjnHo26gHBCV/l/2DsdXjD294tIxX/jq8q2EYL/ZT1DBvp1MTnv2yk/l5wx2qCfyaN05sh3v7spm5cQSM2dDGeqk+TtozpsEjpT+j3D9LgxLRoqW64rBOIr2rQsPqe/yFlQ6DNrLnEOCmzx6M94Yt34x7jK5XGBAik5dFO0Z/JlRT8UOr9Yu/fvsZVlchfq3qjEenCCl+nK0C2e2ha+WICodHXExUnApplMfMGxq8H6YebYadzfJTiK+u6Rj97Ith/QYCzY5DB+oNh7MBbK1avkm3MjVY/CPE+AgFZgrMld2ME24Mm1DMG/sP4CrvffjfJ4hdbIEQz4L/YBMmIWDhZZIA78OfFGUv2Ha9YPH/yWlFUeiP49rwV16nkfWajp+ft5BP6tj+5iq3tai/pbrh+p59+J13ImzfZzS+7P+CfSF5W8fNIL8N9lHdcoKthRV6MiBecpt4hZqD4Spznviffgoi336lukVRcrqpEy/wAtTz5gqWZOadaOThJZuH2H3gPEnMsDAylJFItdonvUvi2XWCb84J8H5klo9isvIOrC9+Mjsb9rdTdJtA9NQ+4IYj2xhKAZrhQEol8Qwu5IPc/tjCcENwNmfSJC5Ty0fHHySl62Kk0RFPWR3wDXr34cl0xQJKPCgPZ43SRzNpOK0dpiGS3yOBFN1GWOBBegIJrBvWGqNRWfImMekn2cPHG/5SB08zfYUszkldK9EG3U1RNTUbs3qitkdVWiCyGak9AZ5jXY4MfNhsE05jyNcLfW1sef9/ECxg+jEPdSgqkQbWQn3JQ8wZHS+fczfttpkhGUGZWMACIoYQdFYSBU0+1iHl6CYMhxR9us46Euxdd+KS6lWz+t06733jQuUMzaO8SIts6qsx7v+GJFE6NMpa/Bo5zBMnNJc6T+akvov35tw+V1R1pagipiVcWGf1feQLjPxPSjr6nEXvNm5W7oFoyIaYOQtp2m5e0NBi/3MlHIwC8izmec4T277kDTHWGzIFHAi0EGtwtsEC1dSADgaQ5QrGczb1FKrQAxgCGAxeTqIbwad6dVZ3keV12fCOYxRrfosnW+RlCExGZNgbeYf4kbwLlY0ah7ay/J0BXl0zwcHw02qg3/vrBPTio5+HBHDCQ3g66r+BxwxjRq5H8xTH2f8X9OdbyM3IKzHM5XjdIL8dDo7aQQ36ymkvC6gcYKKPX+s8ehIoHItRMsrm1jAnOnBRcowwx7EqtVaOkW3n+NsLVxx8tRpJmfxmbdeGFpHApS2qOJRITI/hExp/+h0TvZb3/EMVJpkZA++Wc41ISxewBVIgLxujdu7GTWWP7W+Ortfp2FLJG/MbyTW2t1FGuFLMguflpuFrh3/zWTAUx4sCvs78jysc82cUj6QdYtq8f3JG6q3gDGdH2nwoWqQH0ugoatAMdQA7cYC/gzq4vkd2PRshVw52qYnUc9f+7ImW7xmYtTlaLEMgz+fCJqa0IVT2FUnzoCFBOjl7OA4Pxjy8gZMoYVnRSURmwLllQxDc4MPp6xMMImDlNykBw+Em47DlU118VcVPgHKKG2HQ/vAIugxuXUcMSKXMY/wc+qzeygxaBy8ydyHeMecorAnGXH4XGXepGtMBATMopdyA0Il9jh1j2Dvjj4KhDOCde2620a6E870Kd0fhsj/1/+KkaHV6JZC1AvDGyC+zcx9ZWjKR5MIlRY6EBu7sikLoHUA7T3X7pYUQQ3ScnoQsIXmvU5kI03LsDF9bMniMMQzB+wA0rb/DoTWCvbcluGiC/xXUL0VxAnlLfsxv5A6g2EViuzNbUrDGHzfMY+0lUSuMVA4MhtlHgqa7dVVNowAo0CWjDz21IgP7auMMZlAqzOykAnyHlBQAo7seYxwf9sek60+geibEiD6tkpuUGHdA5CMj25PTUVMwQf5+n3/LpTHbMFKhtWTn5ajtnDKKAUtwaip/ez45z3Lmcr6DXcubfbjm8tRZpl4WtwaPO9IEWjssJ2gY0qDmBratiPA2/rmi9vg51xrlslQDA1gO7e8gRrKdp0CZtScrsdjFLAzPXZBttLrKjHUgjfbVvXu1mLp0WwU6bkK3FVQWOfnOk+VJEEQDjRWjToDlOi3sCc9KQ+joDEL+ki/GRNz6hU1Jh4gOV5XXEJVsSl/gp4+xZf0woytOaNZys55vL1Endqe516n5+R8ztRQOGT9eV/u0KIUYBs+Q4cCUQqUWmFZoztXKg1HHROLRI1sbFSaFGiFXjnckXiCHWt6S5fb2Xdk3IkW/EI93WlS+nEhej2ZmnkvGiNR4R7wHMb/lXzvMlmY71rb2MpJiIGtzmxUB1iWBs8EmT+Med18976T+UZQeAbyDG7NdlNoYo8Yv/hzkcPVKbNFg5gwr81eAprShJd8t4AFpajP6DjDd+AAooGZi0Jx9Hjg3guwDBKPKNsUw+W50iUpk72zAP5AygrbKxHOPsuwbuvvWSEe170NL8CQjM1Fwcl5t04x6hA/qFJT+EDydWXDrP6LwUqRUvBiTSwL//Kp7j4czmbmlkEs6pY23BzI3uGT/mQFeFTOv0n5Fx3c6pFaJu/0mUCjLLy5O2f0bq5FP65WTnt7ZncSBn5dAukgXcZpIlroXkHGBOSy7jmXglO7SY/wLfCX6R4/kLncJJaaLFtDqi9caZSfR6TAWXGLNvXHOzwcPzVLWYub6VA0zJSBQgyFqLXsG0xSgmqVSUgUyoc03FWPTD7XtrejwpXem9PI0uTF8hwl9EWVRjZZxu9byz3JOHbfHCczc+fPWK25i9KGM1weC3etujt/hOCD98xOYT3lSxAtBvTampv+0BJjxFRAgHfkW2UODRjel/Xhcgq/I0oawQpuGzYoXQrh2d3D/rovinOxstMMGgHzmvewqNsoml+k6IWjxl1eRZpTF1VbLMzAswRqxM9yXaSr9X9DzJ1jnlpY4Cj9VLWRJPxEIb98M/M77f7hFSYpuh9mq0PnCfLzfQ/hvj0whjTI8kn5759QBO/QNV1FdH/q+YVNmxi+tB2PFKM3lB3w9HWogyFsPlKU01AjYhk2rjqRjoZ/ymwPkrpgQuzN5huYQwi7Sy1r/oo/aeV3zmYJpgNGbw2YAqleDErgM7R0p+r6FBHnBRKtkZri0Kfr9njEtuseoYNp+A6F3DMXJDYryTLCiRSXZuHzJghubFXK+dF3Pman9So6HvcgvWTRAfhpl9uuWtF8eZ1Fs7G35ywVtkriwwJXHldrRBPccmFoK+nXP869Pk3WkcUqAfw8AdvwGwnlq2R2BLzz/y98e3tEsDiZqWo8rk5kv4n7oYZlOHpCH/mo5Og6FtA/bBf2SV81d4IYdRgHhIfVSo/vejP7+G6PBSb+GNpy9dpYO3YvkZyf67fGz2um1+aRUFjb/IkMkd2zsVKp6P+dxa07Fxw0xkS/jvjDm63eVQ0BAdeO+9gRkmeVX40OyrE4Q951gY04W+vegOEGAGkocl6JJcl0CSRBlJPRS0FKmHviHzeGzScPv319MTl2xyV5uxhJvLCYMPUsvetBq+yjiUSPJdc2u7D+YzloPp9loq6un1uMQo6+4ZAqpAeXqdDUT8rNnKBTS04aEzidJQNXHiROeoIr5xzOohzVf9ELgZX/ETIWXTNgEZWPThmMLkvOmrj1A+WpAIiwC3tR7nyI9rh830zplIUH11as+SIV7jpvOuis4ztAtlC8PLRieuRTdeKTKeRAONaYo8KvNkcOeOZOHg20qPgkNdPYojC/D+wgr6u2ktAqJnhijA/KxRfkogO/+X75TBxzPwpBomvTr2cRjBPG43rbreHEwpf5PJf12K4HXp2r4gAKb6rZc65BhXEpF6Q6eIBuYrRTp534AVkN/20TfgWvktHpE+SFh3R5ZnJg0UfCQlddsnGC+NJNU/9Z3r53jY3Ukh5JMtmbLX09X3i3ORgEbh+5IH+3Fc0fIF3jdofr3th1Z9krM8MbIyIWc5WG6CBd8fRACZ6+T5n8//HBJ/+shS4fhoroZ/1K9pJ7mudzwnmynACqxM48pnMI1a98W9VcLe3lWENqb9SL7WhhkyXqGcIMqjQdEgpPIu9hTAEVgn/7HawDSmAoqqjWQiKX7qSun0oW0EaqF9jgnTfQyhMleXb2x9cPrQXzDQgsH9y2NOblKE8NSH8007+0j61yY2FjdLMUOJj0HhBSW9l5N7GgFzPcCJCPfeAJT8SdXEgqthSODSdjKfEt30PDaR0lvgUcCroLAXVAsQimv0FfrZfpasc64qg1Zda0Vyk8qR2bkHjXIHtQFoppbz4/msgV/8Gz7KF/jfh8qdDuhsiHokSW8RmICAqJ16ZVhT8d6AkDkBDFukTyER02X2oq9mE8G3kEH6yDBnafWJeKTmlN/o+1k+Cp4nPANOgaNmoCjvY8Vy+LohIJ/2RgoaoXSl76qRBFiUP839EmWZP0oFa/YEU2PVXYobBIaT5GeJSZxX4rYUNnPjfS4LtdmkDVELIhXfWyFZIpVtMHaCPdCwq/X1Or8gq4f8ktQ+KdSsXSmZEswbEj+queP1ORoVX2QtQVgK5wj05mYttWKJ+xNNppb1lyuhhH+qict2PEddgJCkqtRANBXE+5aLb2Y+uAtFMLLeL8NCSO+9tg6jnrc3Yos1jZiI+NE833cSxfZUWvZJ6HsIS3kd/rTCFj1qaWGqDe51eNNNEE+dld0QCIwQi2ZFJ5q13DoeMwEvSAoJip1pAgol/AdAqROWVNcHBVmT+xNpHbhCksmsbI8gAIx3jdWyWdvvd/NtYPquUDA9sDCL8WhWeGiKkjzhKAB/qOzeDRlYkTPXo6sQDv9k36YyriE3DCF05YJB1pgj1Y0QL6/eerWk9qGmZ71M7aAyIZ6xRa83YNTUSCmt+zJed6dnOg9AbTqCykCbXzxQxDaKRMIXYfaeF2zbX4uOz5NAPlMMExfafYM3DdkP3NBxXG94pxLHigrt7PIVRtp4F/Z8lMk204LKyMU3l4JuUGGOofKw0f0vq3Z5ID77p7Fdqti4z1fX7LuFMR114xFOBZM6sKbWGk8XNkp7ZGhzBm4lRNbi46np288K2TwwlMwhJyVqM3SBRY3fpkcCXtHcw2uNy2n7oKU/cMgNvxc9zLgCn6wQdiw4bltpCw+5o8IsNYOjMz3lzoblLxckGrIGV3Y1Mtw5rd1PoR+9vjwzWBao1Xd187DeeCYEUsUIVxCfbOAJl5gzLib/lvLRkXMGi3zVaTe3Z9sVOEoxzo1zjzyLi/9rux0EjdEPf9taHst8bs/eRuBaHmeT6bW9Zq078CHS60dh6/f/tssc/RkbckZX6uZKlB04Ymg1DLegWJgmWduK5CpV+HuSdU6OpbUJCnj0ai3sTzNqf/wXXvL3/rRX3L9aYAvZrKP2i74ne2X/h+zyV/S1LBV7el56q8cWZS0vHGDwH9GrGOHIf8UeHRMfewzGPUm6UkbxBDnPB4LTbaau/wZl2N5aJFbgfGGqgyWnaEm7Ap+39h83fFjoVyCauROY8xqpq0xaD+KfimHpX7xoj3TmXGmEJ0giJwAqxrpPJ3D7RP3HdCl/sbLJet/yuAQxLQIrakzjhhUuoeapLKci66NU+JAb071lh7hCPvP7o7bNWwy684arVclN/TXhhOZ45tb4XIt/+Eg2+saVC557M3BIou7JM68Zn+gJi8bmeNctg4URIfbyj/0HwPKHNAWbOCj2UDx70LU9/vAMYqP8Xlls0tCKt00Wv7/8VTgOe77E8KBo0hj+obD8iVxsA6Q9gQm5UvX1fq0y8v2cf4dKeipqmVhnhTOya7YuT54EkttrFV5bGcu3/90rsnic/9XMmYvAnkqLPWTGZ9vAhpvw1m6iedK1NLqd1JN+nVcahV02tsWrJbonAA8WF3lwRiaT81kAOmhcQFK/j0YFNk5lCYNrHDe4GxjFnPwejRkFy6UjBUF2q4sEW5qJmQL2yrcEwFZj8o248K3rZX1aFqz9Z6AXbxLNEokgc3SSzNh0u9JGwtPxo4A02F3r6LqSPAVbIsJekbXfSZTPLhbIWkn3lJcBqsMljcIwe5M2goS9UovbNcAFfxQsp9AiiQ/Q82MUNk6ie1Sy4E2et17wJa1xYW1iBc1jcCMsoYhS3G95Cv3VJjAyowTYiKVpLED58Roo5x8kcqzww5WZa/591BzR68d+E1DDEM78sS5bxmEx/PusDSaC98Q1B6vmWZMRCvf/OB+eNDvufkHCZI0yYoFNj87oD2GTxfmJiByFsDZCZcHRG5jwmIl4+RF+rGzlu8Kzr1qT899TfjyaNkm0dpXq2GZDaZJZHP7CXBTu0fHle2PsQYaeVhKnHBFKXszjBsvRhXFLE5MlivfFWsyOdywO0uAnRJeJ4v2NN+c9OfKtoRHeK8ZPhs0meENOfmADsR4pj8YidbmlhAEQ2cXKqUMNgeEWhWTdSyKxJ6cKqNK07XlD9eOoCSIuzvz+i1oDJaBR777iExJaEPoO1z40S7vapUcCJAgshFJ/hpP1i4KGUwQpXg9sdoXn7Xv3+Mn31pFQULjdisa58pK5TW2TEKprXeFfjlccamO4RahfSdSiKgQHdxz+v9c48Bw1CvLF2626v5gYs4uT4iyQeABUWIFuMN30KnxkEJmJ2jdkLPSSzjskbnY0RPSI0zFxe4MGbTmGRyDroeBG7lxIgqnnGuDgxBvDdvyJ2wwrEmUlGXTRRNhlXUARZ/KvTKTomsqugvawO84aby00oYDH1SXZHyvkzlQtpLcIh6aa+toFI+7xaGIrGySc47djR+sPHuGuCoCs8TfyZlGcZ/uLgWaONIfGzCmLzeYkkqcQ3Qq1OYJ1pnWuyy6msVZId3yptPs3oelj6cotKDac374eBnWWJyFkqSfzzOVApWo0AE3OE8NLT8lDpV6kcU3nj7Dn5Y611YXH21RUc1mihECJP508QDBM+MJK1C3QYJy4PZxOp+JLGgqOhQQv798JUQDoDsDS2imgBqdf9OsbOvurGakbjH+sCrquMMOeKpcW3WXnorlwl7Md7CmkA3C/ArMhV9lgA0cEOQ0MrBhB45Idpaxyt5cqCfjMxp9R5seHdPd2dghBaeBqW4DIomtWjFRSdHLMCwuOs2aEJm5zNBv4AUcwQp8nfn0bb/igivUWxjkl3ULKPlEiaoxCvjU4CO5J0q+uK/AzFMPCLvyWdg5JGE4JbrDXvWJ6edH2PZ3cQpQXICQtQ7f/HkASalMEbVg+mhXTHij/Aj7l1+ASuEUQXzpO/VbWAeYAUJ0K+7seysWdsPbF8BNJGAT5lDt/ktMF2No7/KxbJ6pH8fqzKOApZq03fizr+Quxesd1unc/dlgQzAG1BuMQvKyuTxF8IqBelbbiZ5MGiz/MWTbti9kP+YI+YXGmujx5xcXNtKxhR0KJd+nbwas/ncDgAM7VA3sqLAgXxBtsVexJTJvlZ0apoI8LDvgitLzkuWU/BKVOPNhHviKn+OAyDtYTX0Y3qmAHBAFIqIkNj8RiK7eiMDzpo+qSp8QVAVCnN+sSNN25Cw/SMlm5n9uwJLZ8d5OBAnJh+oaqgSDt3+jR+gQHJZ82TQqX3vBPPvltG5UFtxH0kXTVfC3ALmNChmAN6IwTfgKEDuINyJ09r8KiQtYzepsN68eHelb+p7MMu4L6h9v97uU3abNsiJPRH19FxrhWOv6+Ykp+rcuUNfQJuTgsh+lDVE45KL15FJVol+Pptnz0QHMA00sIKohxypAIAGKLTWD32aVdaJT889NBH2tAR7NfjlgMmpfidfkSLBacxyeW4eSJfU+dTeO1YL3Yjm2EFZrmCncFzi6wNl9g+8WXLMD63hdxKEXIjp9wcA4lne3flygskkw0AlPTgFZueinsagNf5QXEQwdwzkjLfrDK6TTydfTKC5ikPIucvkCAFH7DEFY9TISao6CRFhOxZ/spstxIgOOM2CC5nu/NTgwCLLzwx3cV64vQidu7rHxfVELeQ3wzREvX/gPsNPtx3o77dEh8IyhSvhtMp/FYERwn9JBJQSmvIeP9+NWUT3mO35RIuq9xg1S3sYXhaTi9aMpyAPcJ49/YdinVJmuNE5tluiJjvWm+5jblF9LKIAaV6kcPyV5QxkFoi8TNGf1yfxszjQqjRsumcXFCUFVtllAn8fU/e3w12/WOEnorkU4fKmt3NyoXBIE4ikxfd8rc9K0Q1SLC7Tn0wQAHxo3b/LK5LyMoPK6hZXhWL05OjZ6qYsMOiqssL8tRN9QAkLrDnusOPFJkw4jOkwKB9At/vz85LPchCnnUhQMxDmNlLCGf/yLrK9FRvhqh6Jja/pvakd99kWJb2fPhkUBHEGSKdAb2P9oJ+4ADhgwwHWdkUqjOhHKDOtMFEyDHddTUpbX8JkQLF+rIMbO8J9K/pEcXcOVZl8DUhDtVj1UCRvkZbsCVqDquv1VNQUQeiANcPZKtjy2xRO7/yWdpBbOEpqT78S9Ko9u5t5AaGZR0hBXwquG3ZDNlev0iQxrqho2ty9FvGctdUoShtI060NSDwi3jlB8o4OQfD8PJQnv/nRkgpmEy0CU2+EeGplAETHExXO7sPxghnGWfXpP+bE6/ApybR6ruXYfYKz72QfgOqQqG6iLxhy+S51OSFdHDLAfN0LxgQ/0jIBVkmsZkM+l5bGAK/EOMGir9LyHvuYt9oLlRxRPE+S6QN0sZ6KTrwQplc3zYYEM0LXZ3MA0FAD5wc02GdKEsbUOvQbrQIgA7OwJdHJ+yQvSUI+2f3oJjJD9/6J8ZhscF/ZExHThyPWr+uL578oRa8MLJ5+cHdlhFnz1jb8xIb1cV7DJ89sXmVQO0NfWvblJKg66VsC6IGh0r/jmk00P5a3B8BaeGV4Pz/2kW4DdoJ2DAieAOVccU2/x5sqXNMlHONWveQsvnoWl83j1pNCS+fZeknv2D1n6l77c3Y+jMfXO2syW+Lcx8o//owiKwRL1ZdbXLJar3zalCvmuiXfUAQ6GcyMTMj5gs5BCy8C/Qu83DFMRmCbXcjJLuDaAZ2lm6oLa2EeREmzQK/PxFiNM53qgxYQiO3gx1zhuAJ0qdT72TguQccf6GQdADmjjHinEQiEsc/MaWR0n4clkji5jOdTMy5w2z+czp/GCwT5X60q0x/6NlzAT/65OEs21CfCVuoakKi5Sa8C/Rre49LcrrkQ0k5XrvpBJ6UbtutZ9GoUtI4xkjmzhZx8xxcR1HYS4BYm+JrBBe3cIRh3ZwMXxy7Ww4KxjQ6AGTQCRkELkB66XUtPz8F4W5s/ZA15doYu2yjTPXjcVzJuInPaKIw9QYKApw8NUdeV1IJbg5NIyNsii7PRLX0BaLKDcS2+RqHk/p6JBt3uFhcK8TwAgp7x+r138i7na6kFQRPoXJtNNCIQdo1AvdEkEbFyJHfTVLkJEFB2JDmcWddPv/pLhR635/gi+D8ZxKWWloTtn/VaVaEkwvKbo2CMwKmZ16xNMjWDIaMZf5OChnYU38k/TraPHOWXwP73ocr2+iSJVu6t5+RydnoCaXiQCKMpq6XcKxxWxDHOfNhc1ijYoLwUkBDbQuPiGi8Agbf89mgsHwTPSciKNBguPBOQkNeBxF3+IjKr8qbvPxE2zMaV1/fNJJu8KIJff3yYQ161SLxmRKbXNxhVHSu2d0TLl6Bhu7lo4K2ByzzPvs6L913gK6j3zxKCJ2jckfqr/VKsQdHrgCi1WOM8Zs9AdPtZmdIOJDDNxIDxYl3h9XUoc7SPSM04i4eee8ashegLnBeyHUvF+1yO4NW0/UHs/Mh+fyMEKYfj41lApy7nOJ9OyQ2saWgMlpaxBPma+kH7MvGigmUU6HSp6fO1L7MxcwZr5dDbz/ejqFbcOV0uwgLHeNVQrWRE4vwy9i/a0DO/qAVbn0VSm2OyAbAtMdEIH04f5P4K+Fu058umvlMpkcufHIoET6Unsmlj4eTFSqAZ9U1tai6oilmDhiaL1bxsrQy9XZj5RM1VuQIzztlnQskEbklB+IjVzDPhQMzCLY4eJUzWqmcXVqiCWAAFIeTTY3tCz+a/UuUNkXKHw+9sNi8H2S56SCLp5r+LWXiqNZbB/ziIqisZpnbc8uUMWwUW5RWQPS3YdAX+bYrP5kKY4JzJZZDwuMLfrqiWLgJ4ygBD9BdkWz8Ur+sAFk6ZZqNEIDstlIIb5T/TKLXIGqf04ZDKzp9sbQwwjpnJ4VuvAPtHO25N4Z/BZUuBgDKR5gqEV91Lox39WGrvdk/q2ZCqf/ttW6leBYtZEUXAPFMDeviSHoRtcr4l1mSB7RIb6w+qszgq2NcSxv0m67Z4KcQQQhX5WPpQMulBxXXlPMdazNtjWsiicLULcpBaX6D2uwQqrNWUsvoy0oiWc/F+13pHl6qiRGclxWepbwdJGXvFEJ+SqCub+3eeuJcedIHNBDYoKenjaA6ozxEraS52jft351tA91bfAzIaJdlpeWVuwdWoGC36vn1tzU9cf18IClS38AwCCD5L51grCci9+t8OZfNbBNBQDYrIu8rttsqwm2CYLZPt32dgdkILJv6nu0bndggUVnBFQ1dmv7x+Si89G2d7ltCCU/Nf6ZAg/Di0KL/FI0MC056sW0pJ/Hy8tYm/5bPdbldjjWbgRCL7qYNfYIALmqi+GEe/rq13u0ZGyXfKjQMurbLcZaPUatONn39pSW5G+7wtI471iAUwFg4tNYnoxWk+ftCROLu84r95cXrux2eeWB7LgyyX1AJYyZBsf9mrVN25jBDw43RhacbGM76O7cFO1wZOJ+LDGC5P1GpeO/5NmhpKCGi4Smu3vElVA4hCJio9y7NL6+oSAthFZJF0i1Vplmb7lLvgHIIsphp6XgUGBG54wryDnpXWVZcDc7mSoewnTGHl4onNBjLTKR+AkxzZSHR8VBPN+b+uQq3dnYtc9UkH4Icndx5gThz4k8HhX0VWk52cqE0LA8xLsl0/kvUZ1EeDPC4/hprRP3IWQv9G2qpqzJLYSJR36hk2aHzyF3Uk9y7wHlcMxpFF/M7ho6F7+e+O/oWIsdjuRUjzKSEXznbHu9HP0d3sXNi07apXpYpT/6+APH5AeNpxPWttga/L6BhfUxR0/hLwIUJRpcKtCD57y9rX0GzlT5GIJURe4uzpGdvzh0ZmJhXGISazsQiU8ncylojmGUJGvuq1UMHOsNp0M6tCKWC93o5EGc7Ee8wuq19Fgu+4gJ0Nb38bLsyIKv7s/OSmLwddtqSgh0r6ggdgfm1L7aUrFo7qUWSg1K/t2ZekwOkyeGqcYF0lnzZ8pL/VzaK0/ujzMASOVG70iWjCbyWZm3xdUh1Pl5O4bianYFmidSCJE89MLBFA6c3lD5i6zfm1KnimbklRAVHZ+v4RoZ5EnMi+VXsE+1WYnxE3uIAKA2ir7miA1KrUn69qUxFDjvKu1B63x48NJ32Se98u5fL6s1LxJaeiyPMuhoo6epKeFp7BIxTeTMYL/pL6loYN93rJfrEUJgD23U4HnDYCsOtx9OBIvh67pKbvEPQezfYw2iL2EKqsbi0BtRTjTyw+e9FoHJhjW2Asf8uFqsXqikipqF8Cje4CLWPwwHqokPbW7ZaF57dP+l5+xktRNWDdhbwRyJEVBRiBP2qqmzPed8be2kbefTXnpR7u68584IUtaSmYeyHj1Rod0DODR73kN8Wk1kOkcCPl1G+CKFyhrlH8SjCJ1I324sn1+l1rxoThk2oAodG4SoyO2cotEd516aHkqnGDMB+UOe99MLBogNXeZSJo+X4oy+LWARHnLTzmcFDikfm9JGPMsomHzCtUa9+o18RzKm+bbpPMSSUHUJhwq9I303vmSDjB3IsaZO4r9a2yG6HKPbnZzzBvZfKIbA1WNMq6kIyeGw80GsceNspVfXTndyY4opm2DH72vzjD6IT29FMpFE9/smvF5Yh/EV3VnmcAdPGKEBZyX6iyWwL03lbC3L7tHYlcY3gndJhGd52VOZDinalvu8G4HsAGS4fhliA23DVzHfYNWgBgpF5iMVe5ShtktSycM8UrBB+320xW84Y4ehu5XbdbmSHwc7lsBlSMCQR3UGwjzjBZ8IM48TAbpA6jwj4iPLEqw9ZlBy1BE/whGH7bZgnWF5JkBAPgAsipUlQ+zATiaXTlPxEqJivbeP1xYoxW7UragqyrdBSa8IkFEBtfLVfeKG+uyugxVF9RRY2ucDBuFu6srM35j9yfYskdhcPR4vT+MaYap+4Bt9qzQzWzlkfNEQFUUuSaAGr4B95SaOxl9ufQeXZBzL8ETT4woi/zLzdhy0BNQvMof3WERU/5dNmer8cqFRfZcJ+BEFyP09Z0HsHPrOplGTkRI4YLoylxVdO0EWrVM2MrUW/MmMSx8c1FYyPItz41gVG4tNtyrkyjvHYUL5C9TwpGvJzf8Coo1uEl22YNRg1EqBqbrcPXlOYuxTg+YJePt2kygKFfiEPZUwJcARY5uEVwCHctxsBIW5RmUN8c5lwW/LuePMeCIl4o7x9O2TMYc/t05QUSwhGoXpRfY9olny6F2mJtjSza7r+BbgQVvJinhfHqld/HXxokVxmqfB16fZUMlXSOuRpUkt6mEoa1FiRUfQ6m/PVYdh1dokpL+8aC71jB10vop+pN/WPNJFVmaolyOkTcjhgd9j4GMxiuw8jcFijb5IxUWUXWjdPkv8l9sq/kHlqqy4/miOrkDw4rzr5FuHumOOnNblY+PKxpi/St/BS8FNPS/J1apRILCaQPQHxl3wLH/Hm7VFACgBw6aO6gQLKgzJO/j6kLWhWgGy/5NI1YAo+xY9ltTt0rwMzSiUqWW4zBwvxtbPEAZilywzcZWz5y6cgN2WK5RnlqxTH0eXgBGmH+q0U96FHuiWjyLGOZ4xwtQ8RspWg2Coj5IsA+5Ku5wgT9AR2zHXJS+4s4M4W6hk/cvqB7++7/1vzkOHOk7F0uO04H1AoEBoVOVDz2stWtWQoimx+47AN7hs9UZFcO7Ydd+UwVOYn44M5tQyEgG8ge3hjpXDJR/WpgVOjZcLOjbwfCOEGl13KIl1wJ4oRYGYxw4KV44FSG/C998jH/UdUIdFYfo0CABH35p5HFeqsyoASFLNnhPpXuABTtyyG/LYpzTyVEqGxA86dQ9IeGAykuFBrf6Xc5BMA223IO+r0JTwbEDIoIvfOUzkCEU41fY8igsJGjXQoAPdpUSJGONpnKN+9wKV5ZXlrRO5EEiVEZ6XkExvarNlpNZlzg6+8Bas3x49trplLAeEGYlRgKTRoBVxHoikUY698wXlTaPAjMVSwA8ym79++qDLyl9HvtNAROzuK+jZXFGcjxUdIU/pNj6yvr9FOYIH6+4OzEFgb/GRT6FKh0UTmueHwX4UlM7XCZ7YDuD7O+eNqDMRvntPszdCte2KlgvBaIC6SOMdo99LtXxHAUQ/eZeQv08rN2TnksUrFJmOt1+IdbwFPF4+arbquiKLJurIC9AQKE45bVIK4E1euyFO2Ggd16FzRsnkrIrTXVDg4h24yHHo77N4beLz4uRsuQcifpxJ/RyEGenXnjnU2Y21L388OYNPRpHbYWJOXfr8XDoPT5Lq6pr9ksCzScQIxzqqL1yFQuFHxZwMohmdo39tswvVZY+tRrr38fBiPwa9Bp1jp4mSluvZ9ItYWwdpbDHYZlcZW36aOajU9/XxGWN591pdgi4YIKwLriaXXZxnOn13xDpGY15F1xjYYeyN3UAFzFToh0kpx5UacG6R/Di8N7g75SMs4b3+Mdb3/o3WyqvYzJF7xW4jzQWYGOT3FnI72VJh1JzexRfTBgvkwaFQEGFfufhhrM+XKVzhgCQUHo5D98pxhUgRpJmN4zTCBW1Tz30dxiqZOXshTPuZoeh0CXm5dKjxtWje6p+FZHsYJktvE5uBljfmYOdYZuif3VU8o3PhoiO027bfO+TSJGm7BKexVYA8L78VpAZlegBexy2iveDuSYU6HjXILar75+4ELhD4hZRb4WPQKu1xRcgCsNh/gazb4Eg35VNAI5ouC6qwcl9qX5rFzpKfrrgSMy/lln51TZvb9PCyiMoEdzCX0yIMj84mzOzf6qbrd50zJrx8CxLxFCNJWnmXddRJLLNg74+3mZEfVCiqYc7GdSJCkhEe2guBsUZs36ctmADvWb/owl8gZGlpL3qCII6di877hCWO5QSmgDizNy1Z252K/rISaUxCP0ZO/swS262MbylcbSWTbLqgo/MgTc1sRuJuPNzYC1tvbAAAZq+gGyucarhCe8ECZbpMtqi7eq+qBGZyz+vLlZAjk8otJFoXPxaNHVefC5LGakszNSVMqyCGsDJdtGYNjTsErWdFfjpBR+gQ2mgNjkXl6w0OlVRQxXmONl3kvhvZTPARwOXoQEhLcx+VQ43cjsFR0/F11lr27f7/NLIhPcoGvc5rx4pSQW0w+XTpFg9u76Aw/TECYAdwIYF3vNooC3gnU1zs3rgDRqyqcDqAqwTHl2wOyeBna42CTBd51xVESEdGR8EwMs4d+xfFzKmsCjrxwZ5vYQ/Aitr6SIAwk6BvegrVW86YIrPRDv7VzDxp2utNu/G63LC9hQLPWOeXhTKB7h3PmYn96VWj6QHKmLCsF54MvI7Q+3dr531Y6WlGcRt0sO+yWXiKQgj6uip55dGdRhLNQh/D2vPInO9a2hNOaaTwxCs1S+k86pT1uLnDUoBrSgCRZsy/N50rbxVFBtJc4L8m02f3i4QF999OG6VHEyMg7WXStJsiX56t1zmsw2r2Y/M8Cq2QZOHQYC0QD4472mvFumltdUPDbHRtKENDMWyLW7KD64aEvLtH1MPxrfXL9oz8gxdtG+jRX1RAOOrkGCgFwHILaK6R6KmBA4ijGBsaAAA4WZkwfGJuGtKcBmQXcuoutpl/iZt5ZTE5GQx15teYld734D9iDRqQAaQy1ZE6nBQEF+RL/N7zjaavleWCpCfqok2DcvEcMZauxpSfuIEBK/Fhxkp2GD3b83EbM01znqGgAAaUWcArAgAbcQAA",
    cards: "data:image/webp;base64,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",
    age: "data:image/webp;base64,UklGRi47AABXRUJQVlA4ICI7AADQEAGdASqAAmgBPrFSpE2nJKujI5F7SXAWCWNu7mBzulOb/+fy68pp/i7It7j+5c091TNEeV87ec3/PfsH7pf1R7Av62/rJ63P6we6b9wvUH/SP9V6u3+q/br3Of3L1AP8L/p+sz/dj2Bf47/2vTq/dP4V/7b/3vSh/+vZw9L/1f/zf9f9f/iN+P+3r05/IPoH85/d/8T+wHuT5M+vf/m9D/5f91/3H98/yHp3/yf8n4l/Fj/T9QX8r/on63eSP9lu661H/degL69fVv+z/kPFn/vv7x6j/qH+C/5v+U+AH+Z/2P/k/3/2q/3Xg+/gP9t+1XwB/zz+7//X/Q+7L/d//H/Yf571E/V//w/2HwGf0P/BdcD0oCpmtEQfbx8wq47piyRevNZN2gC/If+/84upDzWoGP5DK3bWjstD84upDzcWX32S/g9TlBuCKm+6p1uGjR5ilHKqzrzTrV+xdJmxJjQJr+Jp46ASTSjLSCGhVKoyn8hBYEiRoLW0xxfoehT62iAythx4S9koApmwf+FIb63RRg6Ig4lwQWYos3OK23RkwzG8JIzRTdUYcsiWlkc969kD4Uyux/YACtsDN1IebrnFmC0nkJmGsmhuYGXIuMMrWLx2OVmjZqRazrzi4e/BQ9TguvhtE5ckrOz7HpamFfQk0YwkBsVBBdeMm0r4VGp14Bxl0UpyFGXe9ce4I55ZvygKRWBvX+bwSjiyzhZVkHp1sNlyrOq8UOIHfvAsSqte1ywOaLRwKP4e7t8c4bBe3yj6CfW4s2yS1kQbUvRKJtmz9i9N62iPnsw+Drzdp7IbJ+u0LkzMujcHkCesG/KVJVlasj8KEgX1CqoaVMmQM49KOEQNOLx8T+HzGoTECuBD+jdQ5n3Ykqd2qY54vczlDMtFdHm8M6vIC6Aq1DlYYeBjOB9kBpPG/5p8etLu4PldoEeTfmSMxDhhAgSHDCBAgSGECQ4YQIECQwgQJDhhAgSHDCBAj5EuBMnrqoWef3A2OEzequB90b+2TyP2CqOtOLuKBuUmCFlRZ+E34G1TFrOtglp24gKJ+8JKTMMdA7BvKX/hKwJsPCsKd0lEEV81cv5s83cV+4FKGFzFonsrPPtAiXGwNT52HZo1Z6BrNFvOS3g3HSpAhmtAa5DeWyMK4XQS0G2dA33333333338L0b85WGv3cv70+0R2WZEt4z75/EyREaHytJTm4qLhtRVSQer7/RmGJrsgY+VJG+nWj6dj44Eo/FCIPGzRoXU+2LKYSE0r3OYiTd6+owLKzT61qCLwnic3Uh5rRE1YtrB5EkgGn+MqjcT2LY9+M4a1YNRCyx2tzgJbxkzSa3bL+qJELO21oK/7IpHmtESRreVPL3FDFuJQeQYRqeQWab2D78iH6mcj9X68dj3ue9xaUrgcx9BTQr7eC2D0itKLYSQd3mAwWM6CHMfQV1jJBlT7kHNv3DV0lm9ow/U4C0rO46aO9NA9SRa/YBCnieukj0IG7VKRBpZXHVYL4rcx6wEQd5p99NnVj2mh5Jj3ue9wr3vkwBoKKF7Q/5ISJCZSkKVwRfJkhr/goBq5ZxKpCtuP3S1JVs5ESoiwHqsgyFeuMymTg391Ia3TRz9LSc2Z29Sx+V5KqLMVbTDeXjpdlO9z3ue9zdlO8pdlLspdubsp3ubtzdlLtzbtpqj7DTgFGHnMG5khwXTPjT4rnkY45SLd3pCf0v94rK1HMEq4nsMNxiI8eelK27duvbt27du3bt27du3bt23C7PT5GHT/5DFSHm6vE5qJWRluvqUVhPS0byz2KMblXU0Igd0FQ1RYZVLiGGN6HaXPekqbdt4dwr4/OTvPfMr1DkD/Un9Iq9w1+gK8MgHWWvNiVzppYrmk28h6PxiIBSv8pmDR2sBFkjg/O83xTshOxITxWHh02oveqtQEWgm4Q47NWQHQvo07xgSgQqFYfi/BVxgKson9TAGS5cGDgyVYZNvFZ7YO4YAyAZv3xk2EnOhjaUdkHOCPAicYtrKSMCsNURkrzWA4kec4mpHKxp8xCU6+o+wqrJJ3CRf4DxDwAjpY4kuK8WeQegaY8kI/bPOv4O/C+E7565UwqL8qCi+rM7RsnH3MLUw4PSwAU9zqrEg1ztmfhaQYHv8nGANK7QQ4ovqzO7fv6CfQmv9Va+DrrNwXhEzZdQIzQxjxCS32dC8HAUkDEqGaswTD+C0rUerShz01nXmpwTmzGsZ+HH/P7bULZMyRqBgYZllg5S1Ydzpb/zzRIA08oeM30JcdKk5mnrzPFJVaVaVQqaTIea0OBeqyxjzBT+0AVggT44JVfgkv4QvyzutIhw8NEwCy05VIJ1VfwN7WK/g0uCsZVajpZVYLff6HkGZiwxyYUYAhrvAGBdNGDNpgEPhEOQ9w8CUZNGdmux2MULjK3MXpXCiNkU86FasiUL+kA37RHTKEVv0Ebs4tvQ89oUt3FGtBjVWdS6TU+jqaO0zh9Ou9JGvVz+4BDeeuo5WAca/jqdH7i/+wO3qhom8lJYG5p3b4urSuDgeR+Gq25TOlj7zb/siLrzi5aQgg9/G+r6Dto/TLOcGiN1zdEjdp9KKfnp7l29shDJ3ygitKaDStorCJzB5fl9BUVQQdPYbtdgB6k9X0gg4bfaGROPqql5Lg9j8B75B7kEHU2yeMU1+MkWTznHFVMK8J7Npcqbw+gJGSelQs09KfKCD3cuPc976clx2nzhqjxhtxEgNv/GRznRu3krh1mKMBsnmpD5xRgCvb4nW7ARriivBKKuwUt6slQ9bczjUSHk/lMotr54FacF8jbrF2yH8EDWPfwQK0DRW1wUAuin0faSOsvipi92jJ7UJBxeJf0j9Bf4JeEZIJMoVLuIGKXb54Q7ZrXeDFDzydtnbeq0QzXrJeVkzIjklRySSpEiOSSSRJFI81mAAAP78hbYEx8HVJr9/fNdSokakHrPVXHNiITGKCz1DtX/GYL7UfLQ2sMdX8kLd4S9mDFc995XSEZ0YfzvcMMGwWSwV9e61c5vT4ItViXHlLnNTwZ9dDC5h5OIDpAK+sEOsggggNg677nyZgpKbczkZL4wiW3pUVBbEWGBMBHHeYUsk9r2AA/uitfrT3fhw05dMY1lyRf8FGbBOcQVizrx9BC0TT/d4j93Yc1qxPCK7DhrSApVTTaTWsRV9EZTELqcqbbVjycFKnN1SqAqpGOVE59tiljgIhhXUdFEvBPMEfp5RJPCmdBlIXDaCvY9vNFVpx06RXAvhFievs09uiNMF9QC72lnniEiSZkkraHoKNC7HHUta8gsp2FUVRRDCz42dqvXJDf4q7h4HLn63a1q8kPiJsJKCyTPA9LMSteZKizBipHK+GNlvtb3DxoJn++jEuCvsgt4joTRRd/31umRQed8UzZ3vrF3wPjEiPd/NqD8VTREjSrA+W53nzSu+yH/f2XsnG+rD1OzqfjgAboDCGNKgnElUfdUrCyKOJRyPXnhrgF2Lfl3YiITFh0nmfQ7Nvp5a9PR5kr4YXoUXMIo579W/1mfJvlNy2Gp+Tj8XUM6yWj+8jVByyEOKva+EEdKo99DDYXuMBaEHWveK8jI86Yw8Hp//ptCLrOJhZ99kB2a3vrXaMDiOumW7Wf4jBfj0lLqsvVUDchHCKlLieh9mKFbUX6jVKN/oFz3TU286yeyO8ybDh+qMRCzvMDxldxufrPEBLHfpIr0Hb/covXNR2SRJ7rodVumE6qH4FhbEAMNUhE9kVLfZIbD2ENXoGa3egqjsSDQWSf9KP5ZcThgmIeIm3uFVx436Bm1XlOBTmKOr+RhBsjSQOKnfr3BtxgjSz2LfWG9/8eGoRQofrFWlSXQdU4y65aszqthgJrkQKKhY+Wd5cej9gvbqKE5COYkTiZfwElu4FCnpjSwe8XESEGlCbLk1jONVE+TX/ctTWMSO00trHYZzMjPvHNCBjsEkPCLAySxcW1Y9PAT8wkUbu6KBgLHahEAsnSVhDqVog4ZMhXP4v5jaYgXVxP2HY47hI/5yGN1ddDdgKfFPpU2ralBKez9yJmTSCJ4CK8+wA4pLyRfBAdRHtFXpFs9quGmvcwzUxo20hY0vGbulOaYD4bFUQaS4gwgbX153qwg7/uSGk461V+/ev8xP7hX1cTMo9lr4zERn4sXNPGBnongyWLOLbdZWywpY+7NX1uDXSP4HJSY/ePSSIaHMG7KsGWTEUjxiAKtch7nrJYcDMjGRKNAmcH08eWsigp5nYgxZ6dSSQSlTPSVzlqI3YBtk+2vq4vqR28eQUsVi1Vr2KYedaHYdSDSP0amxKEIBZQ2IbRJ0C3iZsdJkwsvIY3hrEm4jmThU5Et18/Bzm+naDF6XYvIsJU+mHnljOnibzfmjgl5Mh6rsdoW0YcWwleuRbDOCstRitKR3kixkSpotxsGPARza3EOkfFMLey19QW72Cx+n5kMW9yRcj84XqWIWOEOuTDw70Yq3CH2sVHIKz1D66eAfKTeGaSh85hmBRs91oCwgVUEbbAyqCsQYcNXEQSw5dllkN7lbsJbnNoJZ5o7Xhq+NYLWEIDWJtbL6qvtUaPgn8PsFDNyVPv7Euo9lpfWdr/py4qLJzbcy63+/7b5yDxy0A+PWVbK4gOroyEwBoCYOuEI8ToJqkLakq5i4JHbzqhhS6AGX8VVZ1P2/lFerT2b79RfvMJOPA9EGqsoVxnnCa54LvXPJgcs7EVkbCjtSBBWZWbGqosJRg7pZFDFxs508tDjUlocD9H22ZPdw02qqIZl+LWcHOdkVNpxQ8WEXDu85YtKhs+OHxDat4VZvsDSNB4FT8ENxL0jwEZyzeKrr3VzSHecQfLdtf+hhNlnUIgDtCjEPh8mSvcPQq4PCbOTqtx0sFmQ3GvtAuvvx9s9spL1Gn3PlM6F9K3zd9W19Knm+uznAcX1CyisgqUIdpdRjI0WPrCKnk6h2aP5YjTcd4vA36zHET2Bk+tMbEmD1h1/O6SWKNfM2ulpPcyTrbQcnDdDreF8lfZfyxQkx7b0GLigF/5wRdtHjNwSw9NH8+YLsEz5nccBFdELsU8ysA0j089qDx4TdB6elZeig3IoI09IRCMwUslapeWy/j6PMNDS0mpK0owmwvwMvnW2edJJB/doG+nXMPXmQQ9UQLEOAl5R2aqTiQlGBOzQRGaQX1R3JNwQ1+slTM1UHIsvsbuqm50ik8KR9Q4sprNlQ3lkhBzZ4nbhSsIwqn8xzyKGG155I6hJZvVNWHMG6mWkaUtcnG2udkmeUFRuwCEIFxNhRxi30gOZwbgO+F8THvG44G6ma2EeE9Yqk5sY7JCK1+KPd9MZjnubVAdRoyjuHKvzftWq+fSy/3lyN25Qs6SylW2Sb5ZKT2a7xnwH/C9+KxWVAuWhiov7FBlimNj1t0mOOlxHWec0nsjiJj49Qboy09DaUeQh6lzU8CQtESUGoEiCIm7sCwk8onDWqljhqMQW6I6YSdQargLY/0Sq3uSP/hCY9N7sO1qZS9b6s5G67OQgwzBYE3e7McGWysfgArSsbsT1qPs27qmpPjhXxj5NbJJVZBc6ewrmuo66F5PN56O13z0/RteO92OzmiYmKFZPXwJxR/T1jT1IESuyQznJwu3XBxty9PCBUOhQ7g/vtlpTbkks1sUx5V9ulmUFeUHx7CBcVBigeH8/dIrRVyhPW1uqgnTvFf9KspP6ywfR8DgXlZi0eEo2Po96NSYaYT789xzFWgrq8fx0yhJmzaaOhbvVHZ1z7WME+3SECcKh+RhyfdWcBOzcpWgSmz20X7QGA+q2LCllUSc9eg5nC8ZcCsoXjQGVMFZumuRN8hEbUe43Gz0rpmW6y+iwNDEdvo6Yt9ER0xXxLHYh9Dg3g/pyLTjw/y0Yp/YAvhR7vyb4eqmFkTQNjWOMZ2vIOechtloloioJtGasCfac5y8rBfj9X14F+M3is7zXzqTKi3IxQMMxbJYxqgD6J9jN+TP4Q/ZW44QEGo5q83h/AkYovjhVnLMvDI6Wl59BfY65YSYdPnMMcQdX40jmmeqGUGSfVDQdRjHG7rOzWdaKBnkak7NUnFsG5/q2x3mXR8XC+14aYZMMwSfjuJVLI1COakH0mvy7JF+PYa2KBXHMbz++HwyzuNbJ049HxpAACwcmAsfKHd3HfDfWzWfymV8LUn1uLOa5LtBIfYV/rP4ReQj5JymJzwi8sClZKHnlxyQ6XtA6lv8bIFKosSu5IFOJN17QwU4P63xNs3eaO/i/FGAmwXzD4DbKSVsNXkpziBxfc/DjMid1pdPBCP5C6IeZ9MG1Tr/KcXvCBjhdoLK9M/DawUNaWYUmu+v7zgP/rrvHGwSM/qEKWnfjltdDTi0Hwf707mp6m9P+ENcjdHm8beeKrzj2u5SQsGTC64qAhRAIXiWAyBcyRazY6RwOwARlH3619p23T/X+b+b5mX3wNoKKxu+viB+BeI8feMWP9qAy2EQvyd1COzzDC06zorfTU87YfrFmCpFKMS+I+NBvAAm+BLKgNlXWSWhlEKBsY7oqNSaYew2AcJIEni0m0daESV6Ue9VOnc15oMimeQewBYcuehmH/g77jharr1tbCEbWDRxxK4tuVAnVxMfk6qQkuv3CnP/Bf/VXTUZlvhIeVdq67y2oNe6TQXhVTUwkze4rdIAiY5DOekLS8DPQqUNucEVfRUak1tQzNZgEyI2JeSDZ45yWOlI48AAT/1qt8SQtuAoRAAQaGz9nXOWqCFp0jDdEGuRB9CGJ4TtM3ojnmRJtHscYnDSoO6IhOGBQLkIJmh182Oo/qZMHH68HA3Omi/vVJlukXcMsXt9YSiUVhQw/JBMT+26ikPy/EknSEnZcQO/XbATzO6S5ULzPlm7nzjwllYu3cZf07dWoO+4XMfs/iD0/x1Q3g5wk0sq1mHULwAJzCiLdgi4h0GAdJjSuRKbYgs7KeKZpoSCT+Fz/Hhj9uYL6zDKNK5vVxHac2sBk0h/gHu6SuWFSs+uGa8iKALSlIoQ2ZEzDP/FBh3TeyzOXwP1fQkfo+otPO70xKgAl5bwgU+v/E0AZfz7GBTVeqy6lPjRbp0SkTaBtDJjb5/f9RPv9V14w0SX6WZ8kOKzAvPHBDrF2WGHikyQ/7yfQnQKjteZn/jcC2z6ARngg2uf8TUU5R4vyBXhvO5/2ss9TiNW945vCMc4jGN/TNoErzSMSZE1RSX+50DJLZRsHj6Qca3MZRmsEvVNTKFkKaQdZV+YY1eFLiItX8alpfi1tyMgo2UwNLjwUk/gQgNSrQhcq7M8LFe9qevA1/lKTRLj2VTQ3/8oGSczPqERUABG249ZuiZg+tru23OPd9oJ+nPw/71an+iN66p0S9TggAjrXoiyb6j2mI0vJqZhkt0lwGpLJK1FIJY/mD2KX4f5JvdLTTJt8ehgxajfFI/n/n93X4k958KpbgoGNEdtEJnDZtHdx4bKp10549h08AZmQ1eoC9uSjg0O9GzGv8ht331uKEF1v5aCPtfnZqVVlENU7hh7KLeX+11wH4zMsZE9HJ88OP/2DFZ6ZWzk+OEAHQ0FE+V+88ltIxNJlcuP7tDnq+A6461JzIKR8yRuanpA1SOmdBTv67AF7pSeugc0rCo+W7QKacQQTkcYjwx9DXT4v0Fy/cWPdN+RY8Y1PEEp8IzpvEtqyoNHAch9DYJuW7k/jkXYh7lwSST1QXOPi0cqAF0n+8rDpmh0cfEGiuTQ7Fk5aoKTd7yJEX+zF9gEwXbCwmWAhxvrbqVkBAdq/kk0mfLPxn/8+D5yOP93BRMosINRee2S3Fgy8iacOFTWMwNS+rcjmlnqIy7HsdF8au4E9xBM5+MqBr/TDnd40nDtp1RTFcRGpeybd3IVDG6MuVz8ZhHoyDVxyz2RmFYPgazmhiS+OtfXCFPDe3aPoEtxyVE+23N0PzCTZn2MyVqsLSbv3ZI5R0830ZABhhuL27OA24NQAeyDN5pI0mLrEzztBSfURzKinjY9B5KSuRuOgTvpjM1oKft/ZBaZp4MBpy/k8i2jh0mxaMwEKO3Vj60lOK3DetZ8A7N2cbd6L0qqSEpFFBW9MDh0+VkOg0cUAU5hpIGEMp0uQ1whHT3eCPMYMsX6O0rC8j1gI56FfO+2sMIVdKzXdoYI+TolTzwhIMkLSaB76U93MqAopU4KHhF9+jqYCajFgDZrKJpakYIyBE057lx62v+2d3WrfOXjdghn/D98t46IBwgJm0tdGiucuB87wDunvxg6ndtLI55IoR0+E+8/Cy1izQamatxMTwviaAsx7jIK+t4ZXbl4dgiCGHvPBqbSjC8IkDD/DZkdm50fQt6D6DGRFz8iW45bnym/BhpyxDgSgj8TJ3IZgD5dB/ra/M31Z2w8QrW+lGn3qCnkwdB52zB+J9dl5J09jMxk4eUrVXxUbqY4u5Sl1dKmbdd+HIpJdiFLTat0ey8Li+ocV1OAHvUXxgf2Aj7wgeysY+hbrb9yyMKzYbQUmCnLJTokwwQ7DCODm/Q9RaBZP4TS+kSfdpTY1l/M/wzKUeZ5pXmhWcXUz6LqaYivx4dTMQ5O15qCWx6+ymLrbSwWGmMVOpaLTt0A4Hb1dZj3TzvTgMO5rT+vrWkhfsUIe5vVschj1zDIxhvlX5qRwCp/r3yP3radisUfUE7fOVYlcuaQuPHweoGNcY58wUCjysZoHP3WSvVkdw1BvHxR863tiBMUvKPnJ0m3jN9Pss4X/ahGssR2HRME9qqGIhQdz6gAAPoVBqXO2K5A4eN5v0BEsDTwi9hIhJ3zw6Ykok4hdUgJM+4h2Uff3PmrZ7uwxd4zU+nCdItar75LWS52aNTx5JLT6F0R0RE1y1QfQbGqKuQ7YsDFpvMd+rSGocL9OPXd0UcLs8+4sYXNOZKX1AQTPw0UC2ysSpexPEN7MOAX3oDdjT48xL+x16Swxh9FzzZHhJBSSWV6uiLjd+YPYy8hSQXs1ZvbWizF5ew2c5s3VKSkVSW/Grp+/n+YnOybhJaPOAej2ikQR048iVL1XOFDiDxer322KlSwqF4+JkxWp6YykaEY4BsYzwPYn7mYmLbPWvCsR8qVEhPsjS293x7Ox44fpwcJvESP5b8pt3ldLoDfsro7olBKsP5yQpx8ivsBtJD6gjk+sGwmn7emBREUTIyGev+DSgxzDsZ4YavJqaRVw6B6u48y7gpvRmHBdGw0nIKQ12ZwoZn7pkJ1WrmUrlTukdur0pN5z+TiyMQhLHs7ghKn4bfXkTAWZRQOA/iimUUS9IBC5fBvKU9lpwkcAArmC/x74mjNcLokW4DxuYg6veD/d2tNMK1rF8VTpo3YE2nTG+vGeuVuFi8FVnDLkWDTUieyU/yZYQnWkZRfDZQtJi/6aDGOjIfhuov418z3WvEggU5axUG59vDLTmXZN0QB06fQDOzEGZa+2NECxDaKJkiUAJGaKAbjcOxtTav0mdkP2l4IqXf7Pj9gNf8Nb5/J0i7FGc+eVN/RcHYui/hSwh7V+SNIhf4ynYfqd0jjZ5E3hCFK4ESu0LVmwBg7dvq5M3j1PNOgechuc+V9PI7jCsNoAv+WokqDiN/17q4t8bGSPOOkHwMY23FSHLXw8grKhfNMumL+0hL7c9DTAAABuYBgnldxWasplo0jGwTWT3jjyROXk6AC2sUcYXJlFvW5ylIGJ7+12Uz70oCigkSYGxi0b3+kjKC+AaDU1inBPOpVhJC+YK+LpSuMjDk924R/hRRdgaqK1rEbTLisGW0GGbLuzqF1DbSmC0zz8ytntMGbZe6u4sgYKYtrra1ztck081v1EbaDYwOmfB46dDp1UW/w+6qR0YK5WrfWKmAA0Vj4yIamoizJk4Rv2CzvHo9cLSRCLKjpyRIIJ6Gvu8F2GJgLpN7uWRxke+W5nf3UYAAAAcMDLYMj/RrF4f5HrkY4Uke1Ka4KS5ZF0WbJP2VX875pcHOgaHu/tAsi+3N6fB7wyuD+sdS1HYtdkxLpUT/DVEtOfIULvTM2pyItrA7t9SNYiJoqhfy22qbb70fwgMuvhJVxcpj+aWlL7x43Mzk6QE1QIePWgLnGBMP4TbVpHYHWB1182+YgpHW2MPGz3D9hHUi54nR1drPK1JhDpf9Xl3dK/5QfsqQAX6eYeV+uG0QLQiWGo3TV/LFBZvwnSq/0syCGOADW8R324r1ebE6I9ixFY6WGYoCfBaHMlYq9KvKwBj0gtI6+C9/JFEmjCLb3XD4i3LBGMEiv+p2UFSRnKvmqAyPmho+Sp3U90C8StLayWwxFBR+bD6a0IimMQsYVN5/37tQVW1gmL4lnP/iShUB8pIOS4iGL6QuKDq1sbVQHk2VKHLjHva8/wY4yoAPhDtmj+Qvye/5ycAEBb9rlUZauBiyFf1p1vzMviAlfLyfID+XOED/9X7sGW4pf6Dt/oOUxAHYM40XNMsnfuY8mLlG5KbF0PBhd+LJdpN3PD8rzuSlJTVluWysTbLcXk1zQRwjzWFBfFHFXDoklgPoUWUxn0pVTp4FkeJPcTpNohKh4elZZO0FOXfsZdCe97X8mSuul3Yzl2rdp1gYLKGKNPlLC5yW6FKe0dcCls3m7zMDQNgPqlJlV2c/0AaRIpkRLAIiujeNMVl/76IVOLRq4Kzxh1dhf7qNtavhK8MnI6g1Ys1CRHuv6HJSGjM+XtJn6bAeOMmm9VO3SYaUQpEZy28DNIbVkj81pnHN0Dia1l+/8dPt7qrtAvMe1SV5U0npYaBJ5vgVL0bmbhA4Rgm4QoTXeJP7oGEUueCTMX6fhL3FsxiEB4f5Vm0fTFO8cN1YSrRIu7ZkngZHVLYTqmbQj2bbuXtWaG0y4CZckGkHj/1SSKvqemdcdT4LxXYHsfnafYjPxuJpFOKAsLTsaX3jFDUuOPtOiAN1iApo/4TctSrPBi6TZ2z8SMIiv8N2CRlUas//mH6/jPcB7U3He+l3DEQ51h0uMNJ+ZeMGeB3Zo+1Ci55pUqRehMBCEkJe2dbXyulbYoWyPOwCLTb9tG2NynlTeTMkd1Mn+ZhCe9zmeryV3RPVC5CbJwB46p9NoeMVYPUMx4hkTDunI0i0VZKhQRIt5jAtGyIkIE+DvoSUsQucmDrUEwkEUhxT0TZwSYFyA581SWLyTPsVweeFrFNHoTovzRZQbn0pah6LdC7yPMgRSzZijCpmDF8EufIvS52Ah6NIiwWLR4OEvs282uX3lvb16wlIWLFO3FVAVz/htIQx3d62heWBDvFYwz/Z72Leex1uABTt4HFmnfOLZKhmPOyqX9cSa+JyvEoo7ll3k+ocK9bLS6LGLqIfoHuA6h+79R1V7hHKy/jLcRJKsUwkUWof2ypzRa/Iw/w250wqA4a5+oNZ7Jw0z/mELMwvuGYR4cnlYggoSzegCtb9Ps6TWqsg8Hkmq0FtbbxKDuQRirRuZurZ7dWGwzt5F3wrKHU3nqpo4hI5HQRlwYk1faJokfHLdG9zyWpLNua7AVw4a9oT63EpizJVFwVZaQBbE4z1eQvg5/AhbIH63BW+EvI7Wj04T6usqpWa87iyuFrjQAwR6jUDzz5r86ANDbAYEZDIGxHpp7TNoHrj0RKP7PLlsepygYvtcbDhsGEClgXlY61Bc4yFPQkWDCwjmk9BXms8KwM75a5cHLoHHpJas0hAiC+g1vwyGIAVJAuCb5pSNKGpSMpHIyz4NgwEeD6QWfq3Pv/hEhT8mb7hHm00rn7oEUQGgAAAAAAAAB0zxb7aOYFA+u8PJrG/18H76bwHUB93jZPhvbNpq6zqXwFKs3955B3ETk+U/fNPitBLLiROCS2lW65it+knhcxeWXV9g5JMFe05valmCeKcbh5uHJluB0XVyyQy/G8rdJUwVXnEsb2WzdUDl0MY8GVDvEnCHMhDtgHKhI0k05kbpTyYgFeebhVA0Bdr69pJjhpbeq/Ch0+ssgCw7f0szVNWRMvxRU1lAYU/R31PSAayTLy8OeoL1QKa0SrOT4GhhjhGljzb3+oY2P+R90fI1A+DIYkRGOYjuQZse57XH2HhZ6eEWTb9mO1o1KLAYv+9+7hpUFDHqu0oA/JyfwDOPieuIFHw22clv5rlpxLErSHMpReySTRWY6GI0nlQ42shIlRCWS8hnrd/dknpNnprbuVx/4ahPISHDXs1/pYHhRSdrDAfxtfqDNgep1SxuNGPenrtGhgQOShmv6R91x/IVjUqYLBkQYvwGHoh6KLfkHv8hqr94yN5hqRNHQVbOAQ6hul2O3wMpfEUKM6YdNwJNsnD/j+0KM6beHZSJKhSzK31hr0cPO5uwfFqZZZQ/WQlRpF5ZloebhtfDalzB/wdslhWnSSKBvxLNwStWc9gzrFO36cQvrAzweXR2uBjyx3Ar+Xe2hLjE9LGNqVcwBLJBqr+jGyI/Ppj5SofZoQV0/tpNWaHE6/xEfOL1m9uXmgT09MyUJFd6z1eMyrBuYNFMq/lytHJNCjf6WkhwRFbkk4sKP7WZkEcNQbfgpF4QZJbYrWgcsMmNv8wPU6mUmoY4A4SoIBaIKF9bHJFZaSr42IrhrbfumoFOGm1ugdtI9BQfPXvFwgpggRJg/VDtpFroByd1JeSR2X2U52y8PuvCqjZXNPlSujJAYqs3qNOvsyVUaAQhFkjNyte+TQTPj6w3ii+qAbA8Wt+6jwXbQx5ebfGjg2z/8Stm7RIO4IBjNrJvcsTtmg4NictirPRCJh2sbcLL2ywmISA0KSQzjaU9ULbD/I+JEc8H6E8rn+LViuNDbv8IkUUeLtDIkzUANxjaudAeK3fo7awTQpWdkA5FUOKiC51CzLwXAoJr8q/VoUMYQukZJKH3jIvT6uKMfuXzOyM5P0P6DpFhQN7FBoaPtBTi8QDdvBbbwnzBIdJVGpCi3lyqjdxJkRZUB8hI5DQFcRk77njiyHLiDmM1dQ3c9iHPW0DkhRY1XmFATpMyzJU1FUaSXWvlSVDq9vU+PEFVkEtJzO3Zm02iOp3tM79zCTJGIzHlcdz4DQ01TnE7ORrssmPtrgpoBZvynrf+GHvQgjalV5FWt88FtdA06xA2Uj5Y1cjhnmKLkQbzYS11nzXBxGPsAhgETXZtB7ViV+1/op4XLaf06HFTJszr6fuQ/HeRNiVBPWqw5NvnwpAqICHAwg1iHU+tyvY7OtF1X9IGZV2KkuWXZHZHC8qLksNC9h8+BCKyuGHrlqMnwkiR9LrszeI4qL8x3k0ZWCGlgSZyNn4ETCIQMCiZ3p2DdvkGh//GTrt//jJ4r82lGtftQEaVoYhKihXvF9YIvO3SewXMkybSvTpq5kHDrV7+Ub3dZiPAJTCG4b1563yuApf9diffORBkZLpPpqXN3sCeRZDIv9wVY7z1sH88Lo4QTtBmQ7wB0xF1Q1Fcw6ckQOzgeD9hgX8P6auYxxtGsl6JTXdYImshfce1ZRQKnAl3i+X2bQA/BDg/oUijV8+ynuu/ag09enVMwKqclthowAAAVjhirbSaLDaxtRTqi7vinn20FKUmv3Xdtp4dhrzu0nYKivz/dEJxnCnEcxW7E9AG9udMlYmSHlElPhZGdjFWxVtGxkU6dtE6lwCpv0YJffHU0SPzkLqZzRSGQcASQVch3DjaCDCsNGKTAFacQeZ2XMa5uO1ve7Y+y6uAhKXqMd9vLTru6fJil+IUT5wX/m6zGLqMaJ/aBK8fcj4FQ+46uKVAMzqS/TXUQ4ddM6dq9nSTNhoYT8CfEX5WjFVyO74SpUVaJY0kLYq97OjfHJwATDvPIxtfshcB/eeofScgrb6Hf2Erv/SS3dtaluB0E/3bDCbTkrGjnb11Vol8OvjjBIs/ekb7Sdvrrc7DXub0d5pxvRVfhmSN4H98i5Xc2CnMLDuY4y8sYADSMQO5LNM1vtI9oGEl4QR/1uLOcbIbov0zLT5icHnkcJGfqmwxSVmIrXHA2iZkMKsEHrVavq8AgHakcgZhqcwIg7cD6fND+jTQo1bvhOd2qDE49TD0XoKFIaQUXr76KFUYk0QLqhbidWG5HykkyyN90WamlDCzvOl1KQj54G7j4LK5RuoXbCDW8ZqilngzlQrw9M/ruG2+qk8EK1BAsJlv+IUnaTULuC1alK3ElRWLvPQRyGt2o8re+BVYkmcxQTvDxyo3D2fOAl6eTGZRgQ64P2izVKGc/qozVLEjhayPE6X70+vcCtfU7+qiuRaXJFbeiuWv8THDrnyOVJE8j1Eaw/3Lc/DNXoPRKg6bHTgcjLPuNMt7Lb9t98zgfiYmKnnbk3Hxi2Y2JAYqjhTRKnusflmiPx4GuT9YtQAjX4itFaeC+eXRgq/EwSFfsha9Bza936k//JjqMho4wxtzW0bNd9zH8L10t95jF4yjgxTu33n+6yZcMGpdJsY/6QXN/rvuWzRIIwFMrw44dhlccTgvWSDaD1Re5XfRO2NM956j8sRguxSQgiGfH3gnOMuY1F3CjaLTVR9Ab4/1e+xHqfjoxq3KzCgHnNC2boN3I5nSob+di7BpS8shwzsLSipDqBfI2y/YFgYcDzro1X/1oonlsvxIY1ayFxQ90DotSZ4iTcMjvrhgw+AAaW3xjISfDwEZsFSyKIX9TL4FGqVJwpPWq2neBN3k43B6aS5AKg3gVbzkPfX+KDa0vKovhGt/6HwxUhpcfF7JrswX2749dFNRDN4I7UnhcuA3+DwZLmdYUGSYMvXLXRkrw+7NUFc6dsEUcl4Z5f9Ouu1JfaI9ak3pf7kW7I/2SPIcOgi5OBfRgPfZX2Jkq3lhmE6D5KsgkhNZFeQPqI2U4dVGTNo5L/p11wLC20LK3lUxEBUZYzXSBsJCO4G6gteoUjEq94OHHca4ssXejBs8KEkvWx07hiG00FkRXYBv0/SOViEhj4rUSzNKIf7oWE8NQUiHMHN8pjxV7MeFPYYOao1/SeNxPl55Xqmtv0mhUAkEEMmXwAOBVuLz3OAvVdOB9HS5m7yRc9sOqxxFJ+KmsPm3B7hdtbOFOI5dKdG88XllU0e2u72VDW2g4Q8kqQfd7lwbKrZ0uOcpEsfhkI9jHAFZn3nVK1ynlwtLyLHY7eAKn3gP+ehHeItBI1GPuNfKCidmwbmvzI1slYSgG2/SunFWF1rujmQFhXUqJxjmeJT1uCnRYgVx4QLD6tRlc/0Tez7LW398Vr7tFjPiJzKRxuRUkBwLYB0/SEMMPyvw/vN2U1kQlScZjaVYI+ARbJvMdb89TYzJ8x4JUfohzvX70bwurkGNdjv2kaCxDgU4zSSrkQLU2D0a8VkNtJY6G9WrAk2X9/Nd2ptG94PGhawo2OcERFz8P2ils9LHLjlQyYV95Owhd6OkTTLTkJrGy6TVpN2BVqESAWjIoaSPuMqBFg/BpKK/k48NKu4CPWdI6tILh9m+stQ5zcfYTzz+CiIJX7FQMHU+/Lmp3vNHWRPM+H0CloNeubbLwRQTFihETfuvUmWfc1MeXri4ofSP9WFlNOl9F5tuEepv8U6P5uX7Emuln0HVCvh3FZioKEQ6uVohP+oEt2k0TnfHl3x7iQmy1nRyatRb0p9r71Ds9Hhdu5zros/yx590BNEGRRK9rzLLmKsCScWLowWB+iReiu4+c/G0mv4JqSFYpUgcoLJgxzOYvThiOvoYJixsncAEokrCU1lD887g0U47ODzueu4VUU3lo8rM839kdnVyAbvGXbtOCDULmykKn13tax0oCS9NwFpuBii0C0H0oK8Yma5OhZvYZa7mDoHQpLqeu0e1ib2mZFsVzWwGecrx5w3Vu8qOt5mGt9QOBJaZhJlcij2d/5eTK7WZTPqRHO4mkXgN7nkd1JnPAH/lOJhR8khK4epqsqcrf3/TRJU3H2rfHY7tB1XcQ1CDWRSnNX5yexlss7T+JDfn3vH9umcJYfXOTTo10UM22f9PWEjXKUBQ2LA1DljXubjkF/P1Nxb73zvL+bD8kKgrh/zhy0k/Q0Ye6af6UB/x1cbhXO7w9YmiYXj8yRCsWbp2nac3H1XG5ABtmTUm8MmHnGNK1FbGSpZzVpZHCTiUYUGMklBiVf8Dvav9+kEdT5TQzJSJO0BXOeRi4QQJS9F8IEv8OHF+usCSFsYgfzhgKEWLEgY0C15XKM/2bboDxRS9ZshTHbUC132v7RSC695Tl33hSWhkNpsDJzx0SPvPKI3TrCIppi6HIesjvMh6MSC0NgpwA0Jkf+w2IJ/UFis7vJdWq2/juuONV2K1qgxfb/JB13MQ5l9Xs1V40bM0D/sSnO9Tb68rCwYm2Ed7ruHKS0XqfBk5hNBo5LYxQ0f4SHyawwtkGMKB6DE8DwBV3l+B4Ns7USTlq17fRdUA5vmC4Ne7eMkEdgHkBqEh5ZcrsBiFoY68yt2D19PlDrUYoV9mPeNUktqYHNw5VxdL+AlYH4/tfhyOUATeBmPYPBtuFm83fXEo96QPgtF8JipAW5T9+OlDzB7lkOc13qYRKnNMfLy+7d1pmhXHA96J0vQf52bhKY6WZnD7Q4onLNAAzr5q4NDiZtX5KVomafQfmN6szWqx8SPCq0sYdeYlstKedCGktL/ls6z1Ae4QrAuv4DYP2nUYtkZmVIGHdB7/bCRMtLxeX1DQdLgafIY6hdmcI7rT0dp+FFxJwVrfHXd4hFVPrRc9km4mqbgmd00JRGv7Li1kqTptKW4rFG8AUn9bi8ynYy5X0qCdUxia/2o/UAa0KxPjYzKxEMUgTbmRFVu41ccybtmewPiT/sqrW4wZogmqktld54KH+f4nu3MYihN64sJnQbhazHXzMxxqJ79ssnETYmWs8+99XjBDm/dKOjEbQhfdFu1hzeCst85KpL7P45sUTgbQtjaROx5z1uf57pQ8D63OA9D9y25ptu99j8WViyl9dyUYLUKjXPsGk8EkmxArBvwJsl1BWxa/mfX0zrI+cQp/dXkS+3I2slq74fSIK5ES5A70C3iJvg9jRwuuuzdLah+eCwL7FKUu8SbX8Qf57ovN2sniTEbTrDIXjcPFD+PDBa1n7MtTnSkXTVpPiBVBWE6FDMqB03zknGVgEcOe7EU1DonmbUjnxiJd0i5+3KUwT//I7R5Lw+auX32q9qgzCX0/DkspQSzjmvx/NVf6oKpJQ5WqoCSOU3yl8dsKIp34TIxvfsYnbXjThFaSFhwj7Js7ZPqBK9wCd7UQ8Q2hkiqrc4m1AQDnvKTGsQKQhj7BOQ2f1DbSesLyeh+IAp3Nk3h4W2uCe14ola683nQGbcS4PLWEOGCdp/l8f/N8nQWg6m+hj6PN07FRIeBanpDI4wybLaDoxb1Sp9tRl+7XyHrpAYx1U+ff0/anzwN321sfAQQYuriWrD9M+PO9/6UyoC4BYYUK86ZZYdjRBkV8xh0RGnL+xDeo/1uA1m+9cglbqkPFw3Z0K4H5L5dqVCOZ7Cv2CHVD462snGt8ca/LtDhaD4o5aRQEoqRFvyc0qgj/KuFO28L8zZUld5ItmQmn6lgn595COjNEfJf1px/KlIFh/2n/wYT4xfpPI/XOdqm4eXJoP0FqQWfQH54UcmojUNjUDmVH1UkFw7lutLV2CCxqiLqhaickdWG0pGVKbcVavmiWrMe2jr7aG+Dmy1EfwjrqsETGUEX/0W4catIE4uCWjfp+3c951Jduxo5ARyA8HxikHp4UEVlgeUmhBiLvrrnE7lDgCraY+A3j4Xf5ga1KKrFzA1Lj/GnO0Zm2voD5hbCESIM0Tv+zEjchw/EvVBuIbaTbMT19iLO/ImgHsZOHNB1yFNhOjYRlahqmeVLMFC4jNS86LBZrdbNaq6Q8UT6O7H3LPqNDIa0D3nJoYfrxOkcBIOG+RsA3kZK9NMYbEEYebZF6Cz7avExpR9T5GYQos5OgtKQJ+EoNYJQtOkiagAjj6nwSD32raR/1x5ptfkR5M869ycC7GCoZdyoDN8hhdpSh9XD8CZVa53hNcB2HyUqnJ0mZLxTkL4xtPicz3UEHnb6/AyISX7AYaoT8CpY/XY4f7kprlU/OP55j3JmWiA1hpySudBKPL/qNUDNq8z4BZzxQ4wr4sIhY/dIQk1U9jicB4N8qacq5lKysykDVw9mnf1TKGSrvWIAfVj2kvqaRzjurRK4eU398hhr0FOszSgxgyRH86LcKGxyXurBev3VtM1YYFvkep1JWK0jscUZeuQNYLabh81NnYRL23F4BPTg4Hnt9ixYe8+GQ/SETcxzYfIxP/h9OORaqxVh6QP36VmcRFG3wbykrW1ZcuQg3B1pjSXiFOvozGN8kUoz9NOrUg87ss2697NyjjcuGmUuoczb25iA057X9Ik6GwSoMso+X+PhrJth+KlSyoPZrcNvkvHtsNQxipva7W5gsGc1N5jt0vPJ+c8I63qxu7wAcp6zbXsjNv6EHNe2WybtAzfehnbn0Vy3j7QCgfsnb6kh8G6xhfYy5xbMjPFc2n5N7ieBIx2b1TBG7iHUfJBuLPW/uAAAXodWOcJhnsuIRDzsyUPXMTyRkLrtftY8nHODi+tTdqMqBRlNZNwD5RgS4db7rYAYS8+8iMq+I0QNdwrdK/AeywEf5kD2O4J7gSPmnVMwlCEzqwpWrChSRPL+R1oVvuz8xlikQfvb6kAP47HOnma8GQ9uYg/T4N3/J2SbTEpXJBfWW+pFEqAeAJlZIrK9cUqHkf8sTi1PThpQjBWjEja4NeIAOeEcszIU4tUfxZrY2JVs/8p9eExhU7BByQWYdE1/wWdiiWS3xCL81NSn5BGjVqPiBHBiJ+JUkpTpIINs7hbweY69ztVFuSIf3vewyY2p9oAFFW2N+RDW1VjLKXJmv4ElTH1oEX3yAnivnGrb/VfrnVMVsNacSov/wgxq9OejdiUU69AeOMQwsrrocdq+JxWAeqN6RqVjxzm2dG7ovxd7jEK/9Vao+jHIIvIpJFrs7aKawKOGoFt4mn13DiYgCHqx0qY36S3Cd/lfU0ShcAkeHcgi+2wp9ifthVfXfwJHh2xocQyfikCEqtIBoqsq7sWnhHMHuNfe52FgtyXJUJnxd9I/vLtgjBiopkLJYklaoiD/kWgbAj8OYBL2v2z06c8JV45+cKQ30rMG2ewru4Fv5mh4+SwO8MOTRlGtb4PjFhU+1D76iLK0iPnEOtSOnpx4kuSVEb/3QiZxdpMMN5dxaT4plkWZ30HXtT1VYxetLTYkeAm04Qk4Mg98Bva/r5stZGQQ+POCCOTzk7xG52+ZPRLpO/7BZNastJwYqPLe9BG7rmHsFt7G/P45lbVBJjkz5x+LLaXQ5G8tGpv9Efq4C6HmO4adZagTJh0eIKY5ZSZsghvAM2ye/eOTCPZBHegIQLcl9fq91EISlDQMxap7Ddsw97SCn0n4Ac4KRs/pkv4z5R5S+bdisgu7oqoyZWOam/Rb4CAuw0LEGPeeAOUT43Ox7po91GSioSxRCyeU2XerXp708h7K2FI00cnLBqIYoCR+/hnOXxg8HT95+WKQ4LHuYhvqIStESZkAp8IajxxwVaneo1dZwcK/As7SiucB2CkYMDT6NzDR1BkA0njA7d1K1CyuemxYgnuBl4AbeuMRoPigJsdxQUL8yKWiVn5jJzub2IPQGAyROaVbCLmcDmVN+eKXHTUKQQSyHE+g5kv0R9cQIByN8YvHbTDmpUyBRaZTtXjdIxtVlMWAzZdx1Ecyer0Bu6DN+kqHevxMpyF/tHUFMMryQkLzAm87+8spJpY9PT4kAUFRPuB4AuHLW1g5AnEPadWpXyfFQ9OqNP5FCAC77L8i31NfmBzcAsFKbvTZ2q/wpZBM9yaAZeHuA+DN9wUSzGZa6k9qwBD54hTuHHgfv2w4kHdaBxFbBeZvY8JQ3V960ow9f8ZjAuC087ooQtb4APDXoawmniVMq88qd10fbZ2LTs5EZCzzT9zDB3Jb72fnqLa1Ve6DgmMeArtrAAV9wSyiGYLK1Q0HDU9hXBe+UUE3Ep33iMZS0q6cs+AyRcEqkpqNa973yv1knxd2f+3JtrCR5AAj+wEQJQq2bq83n6c9qyn2L6iFB14kzJ48cAPQwYzYOsWeBUR+RqEhPNihHDbuurgTgdVpq3rpY2fiFtiRoLleXAnEMjY7Jt1RRzV7R0UdZV4SZ38XybH4z66DYWrRhLuZT7V2G+uy8tuKBP3l/oZlsHr6XZW4w7XyS5oQOlPBM7KnZUC+iFrhgiP7J9z2lNGWzDZf+hwgt+2rTDmTv0+AAAAAAAAAAA=",
    fans: "data:image/webp;base64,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",
    bmpop: "data:image/webp;base64,UklGRo4jAABXRUJQVlA4IIIjAABwvQCdASqAAmgBPrFWpE6nJKOvo3IpYfAWCWVu++P2C9jVS/RbJf6L+q+w3dH8ni6/Upno9Cv5x9gf9Y+lJ5g/2t9WT/e+qb/PeoB/Ov9L1oH7jewz5dH7j/Cv/av/D6Zmqhee/9R3Cf6fxN8onujQkzf+k/2fmr/NPwJ/R/xPo9/xvC35Eahf5d/SvO7+c/5Hbi6f/v/QF9pPt/e2/8P+Q9RfsH/4fcB/nX91/5Prz/xvBo/B/8n2A/5x/i/Vf/yP/h/sfQZ9cewd+xYmz91Tu3fJsKoU33PO4p5Ag+0N7eRVV/YxtfNT9DyRF/Hks5T+YNnaubGM4r4IaL+yDeNZJeEzGdcBOHv+VIQ7irlFhwbfK51iaxFzoirUoeXqCvn0zkuSPpnJLHqRU2pEkvkXyL5Ff3M78dB/+IZSM1F4+WuT9dZlp+Y1XzrrCRUVaZnFXsqGYJlIhCpHaarSr3EVQno9YijQdl6qK+PXeTUvtFKCng9ggRAtGhRB4uB8yrNR8vF2RhaT8VSC7QLJDTAYIEzFq13oV/q/rJO06zOdzTyrmAR3tToXcr4orjZ+m9MtTr+LayOx4u155KE8QYxGxAYgMPS5CjXrDBHlO2/oenms0tKdUqUn6Z4ZTCnH4wMQhIkmlVQl+K1M59uKtNYcN/Mlho7Kt8e4PNqB3nWKQ3TgACQss3VRxYHLTH5LF8UeVkR3yEH4RMomre740gRUBOJS/qAQZYN1dyEMFYA7rzFfCs9q++9MxJ4hFxfY+m1FHRMPVYKkUC3K9lVyjk5CAH5ZuVIaqguNRAzq73hqAb3cuY/2X9RznXULy6g9JdlKWM622MemPOYMZkzD7XgrYlJaY0+eVWYMfdGfVhUKdMV5J61MuSw7LlfdiwiPgF0vLfP5cb7aW81ugPHmJr+tc12rtA6l/u4hcigME4yOGea+omRcZwr2TEPOLnymGI8ySbL3zko6Rl2H3VpSBcqPUI7D6xfBN7V3ktRM5BvUCvE9+LFf9nqfvcRrL+AwOiNkpQ3fiCAmM4xBnMx3FIkKMtdgd+zgFPk9Mn9ripdrvJBFZy31ZHfc+1zy2k3Z5+1+qAwymDmcTZ47aYUw5jgQ5rENH5P3nE08dznKT0fFLa+hb80/Irv5VHZO3g2X6sAyq7/JDp3s4mjOOD5QOG/qsO6MDgq5kRoErdwhZ+yVY6t3/JZORsdw+dtZLh8+RG9BX5cxmYzMZmMzGZR/+hpVoqzxAqtElWJZQWgL+be1Eszqilhkl4O79wXVR+DPZs7tVvdoQ+ukbFeQwoJLLwlxkTRMr8mwRkCozyC0oX7RHHwwdTwzVYm3U++ebmn4gZFATT43ks9iDp44fcwUfI1jlEiyvJDIF4lu8516tmlTvPQ3XgbhmssNHt4bgIm+vopuf7a+vYKNwAUW8Jhyc7gtvEER1Y1YOf1aOirxFxhbFH2yDva1OcW/iQ8mcvRIe+fxwsrTdeXnTMOde0sRwD+q8mwsrT29g5Ms7l0l9+6fvNG09Kh5Vq/YA+7JHXb7Ez5uanSUxW0l7Xxbe4CaqAiixc3BSSbeZaHFgpgQE79tGfbmugqsIpi9TSswKZ1aOzufoyHpvmRlKhdKO6hF0mBof6a6fH6fPLLkRsBQ3ZupWQdTcoYFJsvFpBhOtng+r3fctXJ4AA7UDP8PjBWlikdqF43hZ/Tq8OAUAt3Nkl52igV1gdztnhdrsOIVvaV6nAJdKpwBTLM9GBw3swpbWFkSXFIEWhUwzWVIPJaGahmspB27jlz/AEcmm28EG1qNOyQTHb4dn/T0ZUkaEviAaXF5oGOvgP/7o33bhOwWhFD90IZ2NFyIVpc/hkba09VpGFRNUq79uXw5XRm+QQ259nJrmHqXrDK5Vww3gS0KmGayoy5feK9oAwTAEZaN8O5LvOQ5AO4/wHktCphmsqQeS0KCtJjmiJ+QzxVm1t2M1ile1P2w3AgrMlvyI7owOG/mSw4b+ZLDhv5Yx1sTmha/LyENf5pa3fJsLKqv7IPJaFTDNjTHAgAA/svi8Sd5L6IQKUt3Zm5ctncB2r6ZxwQ4E4+5JQHabElgqh4gg01GliCKBxLKEUFTKtvo5QkeSe0/vUQaZS6XHxLBS98g6eAPz7wLsHBg/WJtp3v7wWzX5olAkdlAv7M8giHCFH63DvCSDB4oRjVB0VBW0otp9zz6A/CV0rPqXj9LxECaDUUbSpEKYq41UPdCpzaUyeDvTtyXvTcsN2N/xlUO9oGWf59wf6qlYW4UYYQjJv3QG8ldkMSyow19NoxoSy9ZNPd4QKVeUF2EktMO6tQw9gPqjj4qcxjo/sDlFQdIqxs+QIJPX8syKf+ZbZBzDn2M4g/5xJrc9bRgatN/Ws5Mgqw1xYaHsI74e0dzoSsjgmm7jP2j3YRDNildWAff4nExVfmlkwR3P+J0Sabs5F+2Trx9b7qmwPp4lCdDGzhT2q0MxwN5l8XssjHFOda/nxTQt7Il6dvd+/UU+KBbrF4AV4vDfIRiPVyV+ip57pQN/AkWrjF1hwIIwwaBK5mpm0WrKDLlkXR+t/3cGNbXQPgaM9hoD6g01vJm7Tf1P+m6OzHyDJ+7MQYfwWys5Y26ewcbX8dRxSgv06SEbSTNYw3q96FHzAQZJfsS7f9A1RmyrbIt1Tp7M3byJUO0fw/KMSOtqOU9+kPy9ujsKcPdu5GOzpfB3KyriQimY9TPQYGpseWyqNcA7KphMnvrAY1f6cuHp9oghbA3L2oD842QwKmwX7jcpipVErZMfMEHvL7wGWVwsbVDUi4TTZskgPbyfOkbYpr5bQdqcPKD861LN5WeCcauhRNCMOoENzpSD8z8y2qFj05zCbOEtbrJoX5JwZ2CxikBYcKRZ+vJPNQT2nSRme/iFwFKvKez3Zpgc90xM/JiMRR2I+XyYnQSiDc1qdmwTNXNHZ4UQKwrJQDGIxJ/12NVZgyTEATE350k+LbBvH0MGWlRslQ0uAKnDyE75SPK0TN32wjIjsEpWuuh2NW3kP3H4VKcvUziCG4TEvDo8D3OvCHYF8QQElJR3+OYw6HfRWcqPJ90FALDFzopGU1EpMso0AxlMy13HMGajntTLappi3UOADT8L9SWZSv9nBR/tvcK2XxSYzDWDTrLrAhA5DYImaGhe8hQ1QcbhPsAG3XPBIB8iF1IcbbrGVn3MOSFhPDZ+oCEW/eQ8ULiBZe6zzSEYF3JnfXgIhnbTFf4js7WCJOFCAiGNgMpjXsN/UhW+PNq7gAQdIY93u5xbne71xyv3D6EKTvWElhwFVLxgqN34naoDBl/6THNdeOja2X4yB0kxSBjw0bAdPtGDdt8q2giRrG6n3mBNuiwQa8jJ+jV5woL4k8ISvjwHWYA+hu89fX9UlmNuoFVixXi6c3w9DAlK3R+79khxG9CRKGEXLI6B431YdfPb3ujTEjNBkX9R9WmW22hWAg7AUtNEdaYK8XBzVGOoIXoUex/lksTueqcNfWxP869Zx/nSc8YnGnzpwcC62Wkhau7H2KleoHPldHdGbCxnoUtmRQW4px8mJJexc3X/f6cr5xhDXh83oKkZa+KGak5ll5LXBt6sCZl2i2dujhK6PfxZkB0+/pnPY8bN/VjNz3gDK0PksOL/ROJVe0/skTKAyLNDuAcDjigepgEIoEkdDtG5Jbd9qVTqlFAbLGlQGjQutqPWoORamyPKkBmDp94x0h+HzzO71GGvokiyrs82Lji0g1j3QAvob9f8Z3wa26O/gWpTKdXUriv2vqGafxtzRlE6lC3VcYDl3122NOwarBtK2DCNgBDt6nyIQudRxO9+hIZFOdkqYS1ATzzGkxwRdUx8tqH3VCbnWBaRw7EJzRQsDP/MorSzPFmV/WdTe9eVJzHQ9HDavEcTn/I/7pcxPvG4BXlmAD9dgerqZMAjidwPk9fnB5NOV9YOT8M//+DGGAQ3oBWSXYq6dvr7xhigzwuoArDVg4KoJWE52PMQexJr6TVZM4wDNOIwvH43uS0rDKBiVtDlCCxigYTdKSqHQ/XOZwOyZXIYOajrXMZAewnsvdb8suTUNRAAQk78/2f2uPHbBhxH0XSvKmJkH4tQw2KxXYMa4WBVBluHv1FkfRw1h3krK1FIN4NEF7RtwOZSV84kcSAfokm3YqxAK6i17cSVo1wMGP3a01VGe6SxGSAx5XwJRgglyPGWO7H/Nf4dKeNsfc/Qx/5gxidwnyFesAZ2qRb9doc8oHzp/pgUGUSK8vvn5rZh0v+t8m1IGK/1L7ZgZJFKOMu00elkQr3L+NvN8VrQRXKYd4A8hSafAImC0+5gjwMLh5C9iCK7geqIQWmzjkIpnQLInT7VcBeckQSGcZDYk96Zjwlk9UPygcJJKRcc5MBK4tW2+Jy127CBXFuNy/GAzw1erPSqEdpa+H+Eb56E+EahmYMFoO6ZbzxPuaFy4Bl0N1p6d8D2PcKCcJcWaWBNsqxiPOnQjfP/ysTirPN1nb8q2zPZ7X5sLn3743sSC/gcYMHVIWoAUh0+H02lgecHdLa9qG+fPcbySyb5sV1ru6AKl87ojN2O4XIEOBlR1H3RrbxdORtfcrAUpeGVCsyD/z3K19cx2tjQkmw0ZX/hUMtAVo53wypazkLNxZtY+uWWjj2TSAayeK3vYTZp7xhi4v/NVHTi2/nFierAaSY86lU3tkis75MVo2xLWIcUg3n9S4XiZ97e/48ksB/XuDuJ2MXEOCcxCWeQTpwKAZRi/wif4p4OoyqEqyH14PwF5vt5Khr7kxrjy9JgKVVDTlu3exvarOOjg5FpE4zAYkBhnDDhz8sWgBolXsq9yFGOIzvJBeCKI4ykiS7IqUmbNSF8UrGJqheuyBGxUQ7c9Kk+9gofmgoBCWI2NXWfcdBz1MPHeD8jVy3DvWts/6o4DA1C3vrucKFYmMSp+w9XQGwljtC+VlZxYCKTI/mk+GA6J5KxzlscOxZMRmVUu6uMZOmhonAV5SITVPr1p/Db9haYXF/hdCj/phbqboJF3vBmicTeOC8t9tobtfwVx6cVUKd82bHSIJYDBAh81eJ9Gwflh+ZfMG2f2zJTFLih28uPBBzT/qLiX5w6kjwk8ORW28OTZ4H6OWvPpoLNM0Xsy5k78D9p7hra15So3YYV12v9lhKX+N3ZC1sl595oK6USGIZYm/Q0Jh7Xvaeubk40exp816FGJxoZsafIM6IJjf1jehrua8HXeoNjafQUYjX2Hhnxy/oul7swmiQldFaxNwQdTuoQKe9//jijhzrhw16+iFruhQRhgc3gJPkWTzy2rpZizBKXL8mhg2HJXlaDtQyYj/E+m4ShO6qMacqaqbuDAnQ3eiWyAzY8vCHqxxUY5Mtw+FKrE/micpMDq8CRNu5emKaNgyqYAAHL4tiqkj/s8hU0KlgSmUxB2GRv5RK5tohul0lINBKVa3a3clmyeYpofKiu15TFhw5E/ZqH8SJ8IHSGno0/41KXgDLf5jaGuh76O29SW7b6v1vxpbaCRLPmuIDH4jTH2gBqrgwtyU/9zzU0gCTh4v95tun7OhHYc/v4mOYN68bTQjMUw1BZPCQVPmyESyE0vt/4Q7uklinZn4as+lyX2PxL82cNxLTkCBoY/8MOwv6XuN0mnWtjKdDnCTL2CDHPg8ZVe2/LEvnryBpy4KGGDRvPbffEnp+rlKkgOBmgvAWwebGXWRsEWHan880BM9FZI1LrmrS0yrPkkV9879ORZ/7+jbQ64ov/1pvjLvD4DLz+3S6ACYCZXSTKyyybv8dhgEpf3aJPZKkhnGkWEHQj5QkAC+mt0G6Kvqmv7mSunJE8ovQn2GtlZRj3CIjNxsyKSmdcvI7W2y1bsdx/qm/lTYP1bkh3vGzLEahgmY9Irz426+aZ/hYxyc7si12ZookbHD4Rbe+mNvfNgg4NsmHcxbHtYQY/OjWnmEOQP5boxBPIdSA3noZjBmvho1n2DCLVhbLX185OHJC4Lq/A+6xe1m4mDfTtL/4QMPSkWE8cZPEQln2OVTIcwLVSHsIVKA6+N/kuJPCULK2Fmwvf/6CdBk9UKXJQAgUqO47fZ+2/0mWe49+dPIPVCRfDYuHVRNRGTHR9ig698Dn+vzarfMsUbVZn4XtenB7WAVy0riGSBJlfrvgjTJEAM6ZvpHfuDF0+x7qKmhOTnUjdT/G+Y3YCy9Hw/aXwK2Ia6S61isRmviCKV9MFxCPhwCP5M+16bY4E/JrsQbDVngSxFBm491wJ5wkYSXv0G6OGNvODhtILNpYZ2xmHoBNqP8OEQAK00oKcgn/B12Wj0LGBohOgM+/R86bcYvhY3AuLnDxbSOXEOp7NRGp7l8vgH3TAugIDcvInb7fVx+uADTFUb6ThY2+4+x4GriQLmj5lH3emOsmof9TL6qaYnOfgUxL9BBFk9/IsZrtlC/5hbqgaIPx1rdb83dS4DGTfU0Mrh/b4wslxKm0pFTkqEF0ZVOGGXeRaiejBQE/8Byu4jdKTcBZC6qy1tR566kln0jZFgYu/6KPV9kxJHHxsf7Qt+DAHbbxEjEXxBZI+yhK+0TFo2GTKQOh8efR/5c5pN3ebSLxQXKdWI+eAkq+WrYhGl0JwtUn7cnK8sRT8K08o0UA2o/S3U+D43nvkuO/+TSjjIwDZ1GKUXItBRbic2CqlLMLVsxUFBirWjb8TzLEUC5qxASVMMMrSCs2Qyqzh7+YgtsMBvxp1KJV4cdfWUMt4aNbrQBzTrr7XwM2LdQ2LaE1Du5Pt9Xk0lnxrDmNFCygTlX0+7SUCBjt62lmsJxVXlOHs6x48YUlh9KmlcyelS25moT3Rv7u7H7ECUmYNin3FA3+5Sx0j8nLbSTOms1X3rQA9HtiaIBvjI0pYbiCRRYeNZMo40ZI7OeRObkb7xH5eTcwyOVd0lCHit5DMaMXDfJUvpW3Us4NUzuZenc70mITQUs2I2Q8MVSNJs35h3lTs8MI2R6k3aeQttvtKQIIyW1Eu+dkjED4NFb4ECScqxTM1mxLV3/p9MBqq7/X58jbcwNpx/zlNc179HREIafFOTLmoOVdpkKBYmWxgBIbAPmdicuaxVILDTYgJrratqZ/Uo6aKg3vLWH3UzPkuV1MooE24gL2ZWTsiOXEti+ifF18RQkWF3Eb1xvWGTz7jb0/+dd2DpLiM8aANsD0owOklOHJ9DbpETTT0mnH/yjdOq6u+deXCO6ZTvZuh2ChHewZrN9jD/++70634wiDHffHStydDuC8umL7XN/yW+7s87/cGmEE5AGee2szcqrPjPyXl8sFzR7A9iyzeIcGvG93k1c6IevLo4ewBmizZv10YeqBwZuX4c6eqkY7rFtOb4NZAN5LHVFAxWmd+f/8tRb09a6mdV3Jvbw+kEZEykkzN8sYdWnN0bpdEsYzOfApxkrsf+F2baOXHg18c2iRgtULQHIpdTkdSDNgSBZlxfznZ/LVFkfFM8dV/M7c2zyNfpBEl/EkJaXQs0Nrsc0WBYKfL5xiN8AfqsxrYCxMATAcNsjQC0oAN2iWJAgT2w8tPyl+0qSvAQH4cOovwh5RVix++ZY3WGvxJbfzd0mli16CsX0fM/4XzcZghabRPA4izmRjVpygXW4ffNqH5r1joIzff9raxIuYCDM7ggs4BP5ccHoOgTKc9eC212bP8eUk+2+WtWYq0L9VglUpg9okxnCGATOdLaX3oSNxCu4wewVOEpuX1Hgm0sFkakZi3cApP97AdkF6RyPyCVBd5aXdQ7ISxVs/SwSuPELPQ6pV0sAZjafi89nFH9J2ekcHqQPW7N6VLXoLx/BZokCvnqY3jhaloVt2vAFuvVFEmFIxKPcEq+3PzZIrZuEAFPGtOgzg57Vew9mBAmAUKB/UK9Sxicyr5+sIllW3fvVTocCNI+AdMWa/dzuQjLDG3mBTaSBxGwIOnVrDS+9z6aF6knZMvSaqvtzg1lE5cLvMjvoO+H/n02ivhKJJ62boKv0j6wLM+4JICiREF/qdv+xdsQBjY8b/zqm5S4I1UvztsOfh7F+J0YV0zw0gStiGikodOsgPLDcxDfgbWo59lSouxhWckh/BGVu0RffeKVwesUAXZPL9EZZEC++EuvtKA6akds7SJ9uXTuoun2SYuuAGcIFGe2iG6iOZd9moHQwS2wSVlMoC2BuS90AA+sMzL2ma4pvfidFgyVWqf/OCFFHxJJndsTm7bZf5SRxBE/8MFHhoq14AAKTVRy/bRBudo/aZ4hj2n/Gc2W4KjQiqkaZr4WIvyx2PWTGfW7/Htj2Qbo8m2io8YbvdLQh5M+SsXotZuT9M6vg1Gv1BRil2PmTNbbU18k14Ocxt9RXg29+ewNS1gOjOZE71k/FFfY4X508y/zGjdZBvGwJ+jU9XIQZ5NjkpEmuw5Zo8uoxi5I5dZkwuNZNZdCx6T2ySMBmYLWOOUo0UAHQcvwovVW9tmN11Kht3chJBiF3DExYMB/ZAYdbWKSM5VcJHIqR5j5Cx8ry+BmB3J74b5tNjkpw80qPmSI0zzzm5w4Uq4vNeTdCNagn0IoUPxyGqCs3/AYIN7RFLPJT9Y0vHTKh0X3N4XSsAEGeVUuiS+PuOwgmFqGCJkXtlg54HUqQzh0Pu7fghIKLGb2SU3rbBqJvteY/GQ5+GrBoG1n18TzoI/dzwXO8Qy1bZQy+Xl08Xao9bO/Z+479o4SFKlJaUt0f0/S6+C2R8vWCDN1a5hCX7iteVFgCf4xGrFhpTRAvkQt/9txqE/29UIHaeGzGtYg2r51dgG+xSHV4Qj00I9+DmqKorqkevdB2F6LzK/G0fUA/1+oiDvJ7qPimpGxyQCqajQDvYCQ/Y/KSkqaxMUMO2woVX6R7N0yFeqw6zTItTLmk/QpgMcT6L4ozwyc0jyxz1+5XNukiHtkHN9tNHWAfO/Z14SDwJKbsT0dHQzQVZ1+QNx9LU0hXDxzpGP38pvZPGgrF3sjXXeT19vLXH4a9UBIEkJgBoqKoojHZhUamQx1IWECV9QNqr+6WRUh93/5l2Odtw/yK78sMLEmHpSmFkZQQ99zB7RgEHEAaHOWCJH0/lKUgLnU2ttByiJYDGHzvoY1+VlUb/337IKZjXYli8gv1KeUfaVy8gFpUm7WnEtBdoUb/gFgUwQXcYHMRi2QlI+3M5h/HDs4vapxAc5bMngncKufLlcSD8GMJherDvSKxxE5A8HVWOVD+YmD983hF108JNVcbgfrk2D1G05YNpGlphJqDuIxuaQgyA1q42OV+/OSE5dU6jjRVuopKrhgGRtZ43q3T/j2Gryo+kKhdsutAV+NG83F7vCztIQTAtDdKBa0f6d2LnmYSd/YXCVhy+4iTsvepxVPD25/HGZqg0SaMZmGQH0asuWHRpK0dgrcGv9P2s/g77uu5G9rTg6HEdBOm0LhS5E8HUYM8Relo8X/wF4qtTIg+Oe8RzzjxeSLFawXAV6gZbPwoxQmIoh/IW5popNSWnR4/TZ1/nzYMI13CB0BBPfhVP1vGNkpuTvaOU04zWQY/tP34Sy9GQRggYhvIOktSXU3naQgoJW1nmdVQpDAch/VPwCVzfkyaK8sfSdoSbBsV5ftfbyeCELncOTuKC0qON27wg0KKT7i1rlUGe+uRuYSdz92RH5DT3UkC1n0X+ekG34GYLBAsKDPFyskcFGcf6JxE3JsROI2wSgrFNArVwk0Z2Dbo+meYdW0lUEnPit6R7mm8q5nxeCJx/m1mCy9F2LmiLw0IcfB+s9d9gR6PJvpFDLVLg+52jOjJq0FQzL4TT69JEPk2mOcY+0xO6Vo1iu21Np3wcQBX+JiVKu16jrpRqhJODVt8CYSNgdDaQ11HAacEOu+wfVqJhqO/2rQcuPxX8ujBjPIyXoHWxt8dKhokSbN9aWLYeZoNzYEhAfiEBtDtTf+Nux/vLyBT03dtkhdYh7YKRY/kfn4nzzFDCUGgzlUhvMpVXy8qvzt/5EX+KRSYX6iWyHtHgkfYyQZWnDXLxJ//n8jNYo7HBQs4eegxY17Q5geRwRfknwPNcfVcBVi2PTqm8EAtD1YEp90dR7DM5+TKf8b5pBIZRcp8B8mBfnk6OaWO6c4BK5az3jnUb8bo0B2AP5mpJY8Z83IcJjOxFacfuipiMjcfHku5ff8BHjS0kv+laxEebHC691HBIkQ8IJwGc6E2Ean7robjAoTRBzLJ+EquIKmdz86kG5ezutDf0IitM9QYDw6MT0tWQ2v+BG/gJbq3YyeOVq9t6iJvAKvCsSobpSpDT4iPlXUMn5xUdsyany//X/3D0cwEso7/ml7/dpoQ5SPoSUOlCoX1gX8Hm1ljfcXDOm/r1F1C890iSsPfVYPr1Cj/hJh4l27Z4aWWqANutK+mUZO6RVE/w9/30CWaoVHGDZRDlJH/DRb2tevX7WK/1/vhNL0ChtfRKcwXVLsIeM7LNeG1nbzXjcmruLx/weUr+el7ZHZbRN9v/a5l/5L3WJCGIwAB/ekW8qdlo62NHGaWH8ipEMgAT9sDSomGAAA1MfSwACAmopwNWJRiIQAAAAAABfRaAMyKsIVZwe6Nvkhnj2Zjlzz+EiT1xrVnrIuXCOK5HIvIQH/dYBl6uQxpNB3mk7w/UvB0EuqAAo1scFtr7Fqtg4mrHhmxVeWI3P7BD5OuXWUE/ixPESswcOxeS30gkAGGNDsrxsK6/F9D+ctz9m6O2viQngym8YuyMx+rUm8MyimUa63IP18RBvieU6UTPAEwNOoKYK0ILhXuW1CF7IPacMAvZ2iP0CymqbtQeRbKzi26TkBPvSHXBGsFynp0ivIrQZeoiDgUxA8lPJMXXk9BmhbBXisLAMd3gBT+z4vNHADNSIrqM6tStk6vPMWErM3oo2XvKkJCFpuk/UpqutICkNmAK63JEXe7B5efRr5xprVrIkX9whcFjP9Fqm9CfZVqE0tH1z5aEZJRJj1h1cZSAepmtWcFkjXbZRDMUBjF8qFwbxfYT1zmhY3IBcvTcbNd7TMvGE6q7rxQNX+zaUCVgrcNTzdcyqoSS7ZA5b2hBjtvfNlSsQOVa8Kj2y4SuYs9yN3Oe4feQqRglLUWGFdbnu+AxBcLXG9pDSN8Dwa1436P+OpWlgCQ97iIZ8G5UNgNrWXAxmhID7dCbrDQo7OYeruVAZvptXaeOq+v9x3cJ31C1TVC1d4nNB7aGE7pVjU3SX4u/8tdwHhuAQNWE+UZNFpGR6NncEB0Zd0bhMsPtoUhPf7+qRri09sDqEhnUm7ZiVQTHnp8Qpp0h+QTB8s+0l1Beu9h4NJjfIS+lZzAdLcVTIS6uk89G/S4pG7x96Bf8cnxaBgDTRjodNsqrZ4zxkDTT7odj3zrJJb0OLBd6vhGx7pEmPuavZmIU06TZ84IDFMGknGRoWHKPyPoUpUeabr0xgXGNORi9jLmIbjXgCIJpowD64syEscbaX45PsRF56A7fc74U9PD78Gx4AY0z7nrrWx4SVA5bGL8S3stmLSctlNAKY26nUiOvU9J3I8UWLMgyTMmjDgS/IwgZtW3g5qZs1lBS7rHuuI2bnKc+AQd8zdngLn5dH0xY3Bd5ZG0UzfcowCXpx7o25JrpZnL9vDbo1p1V1oTnFC5Z/6nlYmSE1v28e25sDF1Hp6P/MnskTcdTd6HGI9986RAepcnUE76ISN5nilKv607dqmVWUeXYvsio+yH5Cq7Irc56ONHq3YAAAOKl5CfWiLxSxzDOhDBhqCPRrhNYER6HnL/uz2jwSmEFFkZJ92rO3KGXBYbgsjLBhM/vKG2nl7beHTcZXWAnBCzyOmByVcDLYr1gXLGM/M9QOOJUCPQfd7rAP6kh49BDI3Dco7b+iZ63myl5f1TsIHPrgTcpUJd+8U3slaeAPmtHN1CbH41q8JvFUDuKTtEEthIkRABicAAAA3w+JRf71wmKnDjbPMLJnwvil495whIM9oht0M2b91WwVS95zxI2w13CJkw1/8gmOGM7jmOOSrryNqiBTAeRJP/bIZSuPjnWV1wQaJHom065WiIjU4jR+VzeGE0FCrBq+90mmjn1CQoJ5W2uSQmh/MkJofzJCaHtrFB8maTmTttTXpHcvnYwdXJ3bFVSTsrmVY2tFnE8stTkikqPn2VwKIRcXrdbDP0+AAA=",
    brief: "data:image/webp;base64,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",
    target: "data:image/webp;base64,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"
  };
  var WHATSNEW = { id: '5.8.13', title: '뒤로가기 · FM27 없이 업데이트 · 신문 4면 · 카드 새 단장', fixes: '뒤로가기(마우스 뒤로 버튼 · Alt+←)를 누르면 직전에 보던 화면으로 · 스튜디오 해설진 이름 통일 · 지어낸 기자·칼럼니스트는 외국 이름으로 · FM27을 켜지 않아도 Yagobi 대기 화면에서 업데이트', items: [
    ["paper", "신문이 4면으로 · 경기마다 다른 1면", "선수 등급(A+~F)과 한 줄 평 · 만평 · 독자의 소리 · 루머 밀 · 경기 결과 창에도 한 줄 평", "story", ""],
    ["cards", "카드: 별 등급 · 영어 능력치 · 패러디 11종", "★1~★5와 💎 전설 · 오른쪽 위에 설명 · 마우스를 올리면 얻은 이유", "cards", ""],
    ["fans", "팬 투표 → 팬 광장", "SNS 타임라인과 분위기가 이쪽으로 이사 왔어요", "fans", ""],
    ["age", "나이 분포도 + 세대교체 체크", "30대 주전의 후계자가 있는지 한 줄로", "desk", ""],
    ["bmpop", "빅매치 특집 팝업", "더비 · 상위권 맞대결 전에 한 번 · 현황에는 얇은 띠로", "now", ""],
    ["brief", "브리핑이 읽기 쉽게", "급한 줄은 빨간 · 노란 띠, 라커룸 · 과부하 · 계약 임박", "now", ""]
  ] };
  function whatsNewSeen() { try { return localStorage.getItem('yagobi.whatsnew') === WHATSNEW.id; } catch (e) { return true; } }
  function openWhatsNew() {
    var old = document.querySelector('.wn-ov'); if (old) old.remove();
    var ver = state.data && state.data.mod ? 'v' + state.data.mod : '';
    var ov = el('<div class="tw-ov wn-ov"><div class="tw-box wn-box"><button type="button" class="tw-x" aria-label="닫기">✕</button>'
      + '<div class="wn-head"><span>PATCH NOTES' + (ver ? ' · ' + esc(ver) : '') + '</span><b>' + esc(WHATSNEW.title) + '</b></div>'
      + '<div class="wn-grid">' + WHATSNEW.items.map(function (x, i) { return '<button type="button" class="wn-card" data-wngo="' + x[3] + '" data-wntab="' + x[4] + '"><span class="wn-pic">' + (WN_IMG[x[0]] ? '<img alt="" src="' + WN_IMG[x[0]] + '">' : '') + '<i>' + (i + 1) + '</i></span><b>' + esc(x[1]) + '</b><small>' + esc(x[2]) + '</small></button>'; }).join('') + '</div>'
      + (WHATSNEW.fixes ? '<p class="wn-fix"><b>🛠️ 고친 점</b> ' + esc(WHATSNEW.fixes) + '</p>' : '')
      + '<div class="wn-nav"><small>빨간 테두리가 바뀐 곳이에요 · 그림을 누르면 그 화면으로 이동해요</small><button type="button" class="primary" data-wnok="1">확인</button></div></div></div>').firstChild;
    document.body.appendChild(ov);
    var close = function () { try { localStorage.setItem('yagobi.whatsnew', WHATSNEW.id); } catch (e) { } ov.remove(); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape' || e.key === 'Enter') close(); };
    document.addEventListener('keydown', onKey);
    ov.onclick = function (e) {
      if (e.target === ov || e.target.closest('.tw-x') || e.target.closest('[data-wnok]')) return close();
      var b = e.target.closest('[data-wngo]'); if (!b) return;
      var go = b.getAttribute('data-wngo'), tab = b.getAttribute('data-wntab'); close();
      try { if (go === 'desk' && tab) state.dkTab = tab; state.userChose = true; showView(go); if (go === 'desk' && state.data) renderDesk(state.data); window.scrollTo(0, 0); } catch (er) { }
    };
  }
  // Waits until no other popup is on screen. Automated browser tests skip it so it cannot cover what they click.
  function whatsNewTick(tries) {
    if (whatsNewSeen() || !popOn('whatsnew') || (navigator.webdriver && !/[?&]wn=1/.test(location.search))) return;
    if (document.querySelector('.tw-ov, .celebrate, .modal.on, .diag-ov')) { if ((tries || 0) < 40) setTimeout(function () { whatsNewTick((tries || 0) + 1); }, 3000); return; }
    openWhatsNew();
  }
  function popOn(k) { if (k === 'ach') return achPopOn(); try { return localStorage.getItem('yagobi.pop.' + k) !== 'off'; } catch (e) { return true; } }
  function toastOn(view) {
    if (view === false) return true;
    if (!popOn('toast')) return false;
    var m = { market: 't-market', cards: 't-cards', club: 't-club', fans: 't-fans' }[view];
    return m ? popOn(m) : true;
  }
  function openNotiSettings() {
    var old = document.querySelector('.ns-ov'); if (old) old.remove();
    var row = function (x) { var on = popOn(x[0]); return '<label class="ns-row"><span class="ns-ic">' + x[1] + '</span><span><b>' + x[2] + '</b><small>' + x[3] + '</small></span><input type="checkbox" data-nskey="' + x[0] + '"' + (on ? ' checked' : '') + '><i class="ns-sw"></i></label>'; };
    var ov = el('<div class="tw-ov ns-ov"><div class="tw-box ns-box"><button type="button" class="tw-x" aria-label="닫기">✕</button><span class="cb-kicker">⚙️ 설정</span><h2>화면과 알림</h2>'
      + '<h3>화면 테마</h3><div class="ns-themes">' + [['dark', '🌙', '다크', '기본 · 남색 톤'], ['black', '⚫', '블랙', '완전한 검정'], ['light', '☀️', '화이트', '밝은 화면']].map(function (x) { return '<button type="button" data-nstheme="' + x[0] + '" class="' + (themeNow() === x[0] ? 'on' : '') + '"><i class="ns-sw-' + x[0] + '"></i><b>' + x[1] + ' ' + x[2] + '</b><small>' + x[3] + '</small></button>'; }).join('') + '</div>'
      + '<h3>글자 크기</h3><div class="seg ns-zoom">' + [90, 100, 110, 120, 130].map(function (z) { return '<button type="button" data-nszoom="' + z + '" class="' + (zoomNow() === z ? 'on' : '') + '">' + z + '%</button>'; }).join('') + '</div>'
      + '<h3>글꼴 <small class="ns-fh">이 PC에 깔려 있는 글꼴만 고를 수 있어요</small></h3><div class="ns-fonts">' + FONTS.map(function (f) { var ok = !f[2] || fontHas(f[2]); return '<button type="button" data-nsfont="' + f[0] + '" class="' + (fontNow() === f[0] ? 'on' : '') + (ok ? '' : ' na') + '"' + (ok ? '' : ' disabled title="이 PC에 없는 글꼴이에요"') + ' style="font-family:' + (f[2] ? "'" + f[2] + "'," : '') + 'inherit"><b>' + f[1] + '</b><small>' + (ok ? '가나다 Aa 123' : 'PC에 없음') + '</small></button>'; }).join('') + '</div>'
      + '<div class="ns-fcustom"><input type="text" maxlength="40" placeholder="다른 글꼴 이름 직접 입력 (예: 나눔바른고딕)" value="' + esc(fontNow().indexOf('custom:') === 0 ? fontNow().slice(7) : '') + '"><button type="button" class="ghost" data-nsfontset="1">적용</button><span class="ns-fmsg"></span></div>'
      + '<p class="ns-tip">아래 알림은 꺼도 기록·업적·카드가 계속 쌓여요. 해당 탭에 가면 언제든 볼 수 있어요.</p>'
      + '<h3>큰 팝업</h3>' + POP_KINDS.map(row).join('') + '<h3>작은 알림</h3>' + TOAST_KINDS.map(row).join('')
      + '<div class="sum-acts"><button type="button" class="ghost" data-nsall="on">모두 켜기</button><button type="button" class="ghost" data-nsall="off">모두 끄기</button><button type="button" class="ghost" data-nswn="1">🆕 패치 노트 다시 보기</button></div></div></div>').firstChild;
    document.body.appendChild(ov);
    var set = function (k, on) { try { if (k === 'ach') localStorage.setItem('yagobi.achpop', on ? 'on' : 'off'); else localStorage.setItem('yagobi.pop.' + k, on ? 'on' : 'off'); } catch (e) { } if (k === 'ach') achPopButton(); };
    var close = function () { ov.remove(); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    ov.addEventListener('change', function (e) { var k = e.target.getAttribute && e.target.getAttribute('data-nskey'); if (k) set(k, e.target.checked); });
    ov.onclick = function (e) {
      if (e.target === ov || e.target.closest('.tw-x')) return close();
      var th = e.target.closest('[data-nstheme]'), zm = e.target.closest('[data-nszoom]');
      if (th || zm) {
        try { if (th) localStorage.setItem('yagobi.theme', th.getAttribute('data-nstheme')); else localStorage.setItem('yagobi.zoom', zm.getAttribute('data-nszoom')); } catch (er) { }
        applyLook();
        [].forEach.call(ov.querySelectorAll(th ? '[data-nstheme]' : '[data-nszoom]'), function (b0) { b0.classList.toggle('on', b0 === (th || zm)); });
        try { render(false, false); } catch (er) { }
        return;
      }
      var fb = e.target.closest('[data-nsfont]'), fs = e.target.closest('[data-nsfontset]');
      if (fb || fs) {
        var val = fb ? fb.getAttribute('data-nsfont') : '', msg = ov.querySelector('.ns-fmsg');
        if (fs) { var nm0 = fontClean(ov.querySelector('.ns-fcustom input').value); if (!nm0) { if (msg) msg.textContent = '글꼴 이름을 적어 주세요.'; return; } if (!fontHas(nm0)) { if (msg) msg.textContent = '“' + nm0 + '” 글꼴을 이 PC에서 찾지 못했어요. 이름을 확인해 주세요.'; return; } val = 'custom:' + nm0; if (msg) msg.textContent = '적용했어요.'; }
        else if (msg) msg.textContent = '';
        try { localStorage.setItem('yagobi.font', val); } catch (er) { }
        applyLook();
        [].forEach.call(ov.querySelectorAll('[data-nsfont]'), function (b0) { b0.classList.toggle('on', b0.getAttribute('data-nsfont') === val); });
        try { render(false, false); } catch (er) { }
        return;
      }
      if (e.target.closest('[data-nswn]')) { close(); return openWhatsNew(); }
      var a = e.target.closest('[data-nsall]'); if (!a) return;
      var on = a.getAttribute('data-nsall') === 'on';
      [].forEach.call(ov.querySelectorAll('[data-nskey]'), function (c) { c.checked = on; set(c.getAttribute('data-nskey'), on); });
    };
  }
  // Themes (dark / black / light) and text size. On a light page the club colour is darkened for text.
  function themeNow() { try { var t = localStorage.getItem('yagobi.theme'); return t === 'black' || t === 'light' ? t : 'dark'; } catch (e) { return 'dark'; } }
  function zoomNow() { try { var z = +localStorage.getItem('yagobi.zoom'); return z >= 90 && z <= 130 ? z : 100; } catch (e) { return 100; } }
  function themeAccent() {
    var root = document.documentElement, st = root.style;
    if (themeNow() !== 'light') { st.removeProperty('--acc-t'); return; }
    var c = (getComputedStyle(root).getPropertyValue('--acc-rgb') || '242,173,61').split(',').map(function (v) { return +v || 0; });
    var L = function (x) { var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(x[0]) + 0.7152 * f(x[1]) + 0.0722 * f(x[2]); };
    for (var i = 0; i < 30 && 1.05 / (L(c) + 0.05) < 5.6; i++) c = c.map(function (v) { return Math.round(v * 0.9); });
    st.setProperty('--acc-t', 'rgb(' + c.join(',') + ')');
  }
  // Fonts: only ones already on this PC (nothing is downloaded). The usual stack always follows, so a missing
  // font or glyph falls back to the default instead of breaking the page.
  var FONTS = [['', '기본', ''], ['malgun', '맑은 고딕', 'Malgun Gothic'], ['pretendard', 'Pretendard', 'Pretendard'], ['nanum', '나눔고딕', 'NanumGothic'], ['nanumsq', '나눔스퀘어', 'NanumSquare'], ['noto', 'Noto Sans KR', 'Noto Sans KR'], ['gulim', '굴림', 'Gulim'], ['dotum', '돋움', 'Dotum'], ['batang', '바탕 (명조)', 'Batang']];
  var FONT_BASE = '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif';
  function fontClean(n) { return String(n || '').replace(/["'`;:{}<>\\()\/]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40); }
  function fontNow() { try { var f = localStorage.getItem('yagobi.font') || ''; if (f.indexOf('custom:') === 0) return fontClean(f.slice(7)) ? 'custom:' + fontClean(f.slice(7)) : ''; return FONTS.some(function (x) { return x[0] === f; }) ? f : ''; } catch (e) { return ''; } }
  function fontFamilyNow() { var f = fontNow(); if (!f) return ''; if (f.indexOf('custom:') === 0) return f.slice(7); var x = FONTS.filter(function (y) { return y[0] === f; })[0]; return x ? x[2] : ''; }
  // Is the font really on this PC? Text set in it is measured against two fallbacks; if both widths match the
  // fallbacks exactly, the browser never used it.
  function fontHas(name) {
    try {
      var c = fontHas.c || (fontHas.c = document.createElement('canvas').getContext('2d')), t = '가나다라마바사 Yagobi 0123456789 한글 Wg';
      var w = function (f) { c.font = '32px ' + f; return c.measureText(t).width; };
      return ['monospace', 'serif', 'sans-serif'].some(function (b) { return Math.abs(w('"' + name + '", ' + b) - w(b)) > 0.01; });
    } catch (e) { return true; }
  }
  function applyLook() {
    var ff = fontFamilyNow(); try { document.body.style.fontFamily = ff && fontHas(ff) ? '"' + ff + '", ' + FONT_BASE : ''; document.body.classList.toggle('font-custom', !!(ff && fontHas(ff))); } catch (e) { }
    var t = themeNow(), root = document.documentElement;
    if (t === 'dark') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', t);
    var z = zoomNow(); document.body.style.zoom = z === 100 ? '' : (z / 100);
    zoomNarrow();
    themeAccent();
  }
  // Larger text leaves less room than the window width suggests: below about 1250 real pixels the columns stack.
  function zoomNarrow() { try { var z = zoomNow(); document.body.classList.toggle('zoom-narrow', z > 100 && window.innerWidth / (z / 100) < 1250); } catch (e) { } }
  try { applyLook(); } catch (e) { }
  var celebrateQueue = [], celebrating = false;
  // Unlocks that arrive together (after a match, several at once) wait a moment and come as one card.
  var celebrateTimer = null;
  function celebrate(x) {
    celebrateQueue.push(x);
    if (celebrating) return;
    clearTimeout(celebrateTimer); celebrateTimer = setTimeout(function () { if (!celebrating) nextCelebration(); }, 400);
  }
  function nextCelebration() {
    var x = celebrateQueue.shift();
    if (!x) { celebrating = false; return; }
    celebrating = true;
    if (x.custom) { document.body.appendChild(x.custom); return; }
    var group = [x];
    // A notice with its own page (a window report, the season rewind) stays on its own card.
    if (!x.onGo) while (celebrateQueue.length && !celebrateQueue[0].custom && !celebrateQueue[0].onGo) group.push(celebrateQueue.shift());
    if (group.length > 1) { celebrateMany(group); return; }
    playTone('ach');
    var t = tierInfo[x.tier] || ['', 'var(--acc)', '🏅'];
    var go = x.view || (x.cicon === '🏆' ? 'trophy' : 'ach'); if (!$('view-' + go)) go = null;
    var box = document.createElement('div'); box.className = 'celebrate';
    box.innerHTML = '<div class="cb-card" style="--tc:' + t[1] + '"><button type="button" class="cb-x" aria-label="닫기" title="닫기">✕</button><div class="cb-burst"></div><div class="cb-medal">' + (x.cicon || t[2]) + '</div><span class="cb-kicker">' + (x.kicker || ('업적 달성' + (t[0] ? ' · ' + t[0] : ''))) + (x.first ? ' · 첫 달성!' : '') + '</span>'
      + '<h2>' + esc(x.name) + '</h2><p>' + esc(x.detail || '') + '</p>' + (x.category ? '<em>' + esc(x.category) + '</em>' : '') + (go ? '<button type="button" class="cb-go">' + esc(x.goLabel || '바로 보기') + ' →</button>' : '') + '</div>';
    var close = function () { if (!box.parentNode) return; box.classList.add('out'); setTimeout(function () { box.remove(); nextCelebration(); }, 350); };
    box.onclick = function (e) {
      // Stays on screen until ✕ (or 바로 보기) is pressed.
      if (go && e.target.closest('.cb-go')) { if (state.mode !== 'live') setMode('live', true); state.userChose = true; showView(go); window.scrollTo(0, 0); close(); if (x.onGo) { try { x.onGo(); } catch (er) { } } }
      else if (e.target.closest('.cb-x')) close();
    };
    document.body.appendChild(box);
  }
  // Several unlocks on one page: the list, the best medal on top, one ✕.
  function celebrateMany(list) {
    playTone('ach');
    var order = ['legend', 'gold', 'silver', 'bronze'];
    list.sort(function (a, b) { var i = order.indexOf(a.tier), j = order.indexOf(b.tier); return (i < 0 ? 9 : i) - (j < 0 ? 9 : j); });
    var top = tierInfo[list[0].tier] || ['', 'var(--acc)', '🏅'];
    var youth = list.every(function (x) { return x.view === 'youth'; }), trophy = list.some(function (x) { return x.cicon === '🏆'; });
    var go = youth ? 'youth' : trophy && list.every(function (x) { return x.cicon === '🏆'; }) ? 'trophy' : 'ach'; if (!$('view-' + go)) go = null;
    var count = {}; list.forEach(function (x) { var k = (tierInfo[x.tier] || ['기타'])[0] || '기타'; count[k] = (count[k] || 0) + 1; });
    var box = document.createElement('div'); box.className = 'celebrate';
    box.innerHTML = '<div class="cb-card cb-many" style="--tc:' + top[1] + '"><button type="button" class="cb-x" aria-label="닫기" title="닫기">✕</button><div class="cb-burst"></div><div class="cb-medal">' + (list[0].cicon || top[2]) + '</div>'
      + '<span class="cb-kicker">업적 ' + list.length + '개 달성!</span><h2>' + esc(Object.keys(count).map(function (k) { return k + ' ' + count[k]; }).join(' · ')) + '</h2>'
      + '<div class="cb-list">' + list.map(function (x) { var t = tierInfo[x.tier] || ['', 'var(--acc)', '🏅']; return '<div class="cb-row" style="--tc:' + t[1] + '"><span>' + (x.cicon || t[2]) + '</span><div><b>' + esc(x.name) + (x.first ? ' <i>첫 달성</i>' : '') + '</b>' + (x.detail ? '<small>' + esc(x.detail) + '</small>' : '') + '</div>' + (x.category ? '<em>' + esc(x.category) + '</em>' : '') + '</div>'; }).join('') + '</div>'
      + (go ? '<button type="button" class="cb-go">' + (go === 'youth' ? '유소년 탭에서 보기' : go === 'trophy' ? '트로피룸에서 보기' : '업적 탭에서 보기') + ' →</button>' : '') + '</div>';
    var close = function () { if (!box.parentNode) return; box.classList.add('out'); setTimeout(function () { box.remove(); nextCelebration(); }, 350); };
    box.onclick = function (e) {
      if (go && e.target.closest('.cb-go')) { if (state.mode !== 'live') setMode('live', true); state.userChose = true; showView(go); window.scrollTo(0, 0); close(); }
      else if (e.target.closest('.cb-x')) close();
    };
    document.body.appendChild(box);
  }
  function achFeedCard(d, wide) {
    var list = achFeed(d);
    if (!list.length) return '';
    return '<div class="card achfeed' + (wide ? ' wide' : '') + '"><h3>최근 달성한 업적<small>Yagobi가 켜져 있을 때 모아요</small></h3><div class="af-list">' + list.slice(0, wide ? 8 : 5).map(function (f) {
      var t = tierInfo[f.tier] || ['', 'var(--acc)', '🏅'];
      return '<div class="af" style="--tc:' + t[1] + '"><span class="af-m">' + t[2] + '</span><div><b>' + esc(f.name) + (f.first ? ' <i>첫 달성</i>' : '') + '</b><span>' + esc(f.detail || '') + '</span></div><em>' + (f.date ? ymd(f.date) : '') + '</em></div>';
    }).join('') + '</div></div>';
  }

  // ── CSV export of the table on screen ──────────────────────
  function downloadCsv(name, rows) {
    var text = '\ufeff' + rows.map(function (r) { return r.map(function (c) { c = c == null ? '' : String(c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function tableToCsv(table) {
    return [].map.call(table.querySelectorAll('tr'), function (tr) {
      var name = tr.getAttribute('data-pid');
      return [].map.call(tr.querySelectorAll('th,td'), function (c, i) {
        if (i === 0 && name) return name; // the player cell also holds initials and tags
        return c.innerText.replace(/\s+/g, ' ').trim();
      });
    });
  }
  function exportView(view) {
    var v = $('view-' + view), table = v && v.querySelector('table.squad, table.predict, table.recs');
    if (!table) return;
    var d = state.data, stamp = (d.gameDate || '').replace(/-/g, '');
    downloadCsv('Yagobi_' + (d.club || 'club') + '_' + view + '_' + stamp + '.csv', tableToCsv(table));
  }

  // ── Mini window ────────────────────────────────────────────
  var isMini = /[?&]mini=1/.test(location.search);
  function hostMessage(text) { try { if (window.chrome && window.chrome.webview) { window.chrome.webview.postMessage(text); return true; } } catch (e) { } return false; }
  // Two small sizes: the very small strip ("tiny") and the mini card; the full window is the third.
  function miniSize() { try { return localStorage.getItem('yagobi.miniSize') === 'tiny' ? 'tiny' : 'card'; } catch (e) { return 'card'; } }
  function toggleMini(on) {
    if (hostMessage(on ? (miniSize() === 'tiny' ? 'mini:tiny' : 'mini:on') : 'mini:off')) return;
    if (on) window.open('/?mini=1', 'yagobiMini', 'width=380,height=620');
    else window.close();
  }
  // Mini mode (v5.0): what it shows follows the moment — before a match, during it, right after it, or any other day.
  function miniPhase(d) {
    var lm = d.liveMatch;
    if (lm && ((lm.scores || []).some(function (x) { return x.mine && x.live && !x.done; }) || ((lm.table || []).length && !(lm.scores || []).some(function (x) { return x.mine && x.done; })))) return 'live';
    var last = (d.recent || [])[0], next = (d.next || [])[0], today = d.gameDate;
    if (last && today && last.date && addDays(last.date, 1) >= today) return 'post';
    if (next && today && next.date && addDays(today, 3) >= next.date) return 'pre';
    return 'normal';
  }
  function miniOpacity() { var v = 100; try { v = parseInt(localStorage.getItem('yagobi.miniOpacity') || '100', 10) || 100; } catch (e) { } return v; }
  function renderTiny(d, v) {
    var s = d.status || {}, next = (d.next || [])[0], last = (d.recent || [])[0], phase = state.miniPhase || miniPhase(d);
    var hasHost = !!(window.chrome && window.chrome.webview);
    var form = (s.form || '').slice(-5).split('').filter(Boolean).map(function (c) { return '<i class="td ' + c + '"></i>'; }).join('');
    var main = '', sub = '';
    if (phase === 'live' && d.liveMatch) {
      var ms = (d.liveMatch.scores || []).filter(function (x) { return x.mine; })[0], lme = (d.liveMatch.table || []).filter(function (r) { return r.mine; })[0];
      main = ms ? '<b class="t-score">' + esc(ms.hs || '0') + '-' + esc(ms['as'] || '0') + '</b><span>' + esc(ms.home === d.club ? ms.away : ms.home) + '</span><em class="live">● ' + esc(ms.time || '') + '</em>' : '<b>경기 중</b>';
      sub = lme ? '지금 끝나면 <b>' + lme.pos + '위</b>' + (s.position && lme.pos !== s.position ? (lme.pos < s.position ? ' <span class="up">▲' + (s.position - lme.pos) + '</span>' : ' <span class="down">▼' + (lme.pos - s.position) + '</span>') : '') : '';
    } else if (phase === 'post' && last) {
      main = '<b class="t-res ' + last.res + '">' + ({ W: '승', D: '무', L: '패' }[last.res] || '') + '</b><b class="t-score">' + last.gf + '-' + last.ga + '</b><span>' + esc(last.opp) + '</span>';
      sub = (s.position ? '<b>' + s.position + '위</b> · ' : '') + num(s.points) + '점' + (next ? ' · 다음 ' + md(next.date) + ' ' + esc(next.opp) : '');
    } else if (next) {
      var odds = matchOdds(strengths(d) || { map: {} }, myTeamName(d), next.opp, next.home);
      var dd = d.gameDate && next.date ? Math.round((Date.parse(next.date) - Date.parse(d.gameDate)) / 86400000) : null;
      main = '<em class="t-d">' + (dd === 0 ? '오늘' : dd != null ? 'D-' + dd : md(next.date)) + '</em><span>' + (next.home ? '홈 ' : '원정 ') + '<b>' + esc(next.opp) + '</b></span>' + (odds ? '<em>승 ' + pct(odds.win) + '</em>' : '');
      sub = (s.position ? '<b>' + s.position + '위</b> · ' : '') + num(s.points) + '점 · ' + (s.position === 1 ? '2위와 ' : '선두와 ') + (s.gap == null ? '–' : (s.gap > 0 ? '+' : '') + s.gap);
    } else { main = '<b>' + (s.position || '–') + '위</b><span>' + num(s.points) + '점</span>'; }
    v.innerHTML = '<div class="tiny"><div class="t-top">' + (d.hasCrest ? '<img src="/img/crest" alt="" onerror="this.remove()">' : '') + '<b class="t-club">' + esc(d.club || '') + '</b><span class="t-form">' + form + '</span>'
      + '<button type="button" id="miniSize" title="조금 크게 (정보 더 보기)">▢</button>' + (hasHost ? '<button type="button" id="miniOp" title="투명도">◐</button>' : '') + '<button type="button" id="miniBack" title="큰 화면">⤢</button></div>'
      + '<div class="t-main">' + main + '</div>' + (sub ? '<div class="t-sub">' + sub + '</div>' : '') + '</div>';
  }
  function renderMini(d) {
    var v = $('view-mini'); if (!v) return;
    document.body.classList.toggle('tinymode', miniSize() === 'tiny');
    if (miniSize() === 'tiny') { renderTiny(d, v); miniWire(d); return; }
    var s = d.status || {}, next = (d.next || [])[0], last = (d.recent || [])[0];
    var phase = state.miniPhase || miniPhase(d);
    var tags = { live: ['🔴', '경기 중'], pre: ['⏳', '경기 전'], post: ['🏁', '경기 직후'], normal: ['📊', '현황'] };
    var hasHost = !!(window.chrome && window.chrome.webview);
    var dday = function (date) { if (!d.gameDate || !date) return ''; var n = Math.round((Date.parse(date) - Date.parse(d.gameDate)) / 86400000); return n <= 0 ? '오늘' : 'D-' + n; };
    var formDots = (s.form || '').slice(-5).split('').filter(Boolean).map(function (c) { return '<i class="td ' + c + '"></i>'; }).join('');
    // One line of where we stand (instead of three big boxes).
    var head = '<div class="mini-head2">' + (d.hasCrest ? '<img src="/img/crest" alt="" onerror="this.remove()">' : '') + '<div class="mh-t"><b>' + esc(d.club || '') + '</b><span>' + esc(ymd(d.gameDate)) + '</span></div>'
      + '<span class="mini-tag ' + phase + '" id="miniPhase" title="상황에 맞게 자동으로 바뀌어요 (눌러서 다른 화면)">' + tags[phase][0] + ' ' + tags[phase][1] + '</span>'
      + '<div class="mh-btn"><button type="button" id="miniSize" title="제일 작게">▁</button>' + (hasHost ? '<button type="button" id="miniOp" title="투명도 ' + miniOpacity() + '%">◐</button>' : '') + '<button type="button" id="miniBack" title="큰 화면">⤢</button></div></div>'
      + '<div class="mini-line"><b>' + (s.position || '–') + '위</b><span>' + num(s.points) + '점</span><span>' + (s.position === 1 ? '2위와 ' : '선두와 ') + (s.gap == null ? '–' : (s.gap > 0 ? '+' : '') + s.gap) + '</span><span class="t-form">' + formDots + '</span></div>';
    var hero = '';
    if (phase === 'live' && d.liveMatch) {
      var lm = d.liveMatch, ms = (lm.scores || []).filter(function (x) { return x.mine; })[0], lme = (lm.table || []).filter(function (r) { return r.mine; })[0];
      hero = (ms ? '<div class="mini-score"><span class="h">' + esc(ms.home) + '</span><b>' + esc(ms.hs || '0') + ' - ' + esc(ms['as'] || '0') + '</b><span class="a">' + esc(ms.away) + '</span><em>● ' + esc(ms.time || '') + (lme ? ' · 지금 끝나면 ' + lme.pos + '위' + (s.position && lme.pos !== s.position ? (lme.pos < s.position ? ' ▲' + (s.position - lme.pos) : ' ▼' + (lme.pos - s.position)) : '') : '') + '</em></div>' : '')
        + ((lm.scores || []).filter(function (x) { return !x.mine; }).length ? '<div class="mini-sec"><h4>다른 경기</h4><div class="mini-scores">' + lm.scores.filter(function (x) { return !x.mine; }).slice(0, 5).map(function (x) {
          return '<div class="' + (x.live ? 'live' : '') + '"><span>' + esc(x.home) + '</span><b>' + (x.hs != null && x.hs !== '' ? esc(x.hs) + '-' + esc(x['as']) : 'vs') + '</b><span>' + esc(x.away) + '</span><em>' + esc(x.time || '') + '</em></div>'; }).join('') + '</div></div>' : '');
    } else if (phase === 'post' && last) {
      var yl = yTracks(d).filter(function (x) { return x.t.last && last.date && x.t.last.D >= last.date && !x.t.left; });
      hero = '<div class="mini-result res-' + last.res + '"><span class="lbl">' + ({ W: '승리', D: '무승부', L: '패배' }[last.res] || '') + ' · ' + md(last.date) + (last.comp ? ' · ' + esc(last.comp) : '') + '</span><div><b>' + esc(d.club || '') + '</b><strong>' + last.gf + ' - ' + last.ga + '</strong><b>' + esc(last.opp) + '</b></div></div>'
        + (yl.length ? '<div class="mini-youth"><span class="lbl">🌱 유망주 리포트</span>' + yl.slice(0, 3).map(function (x) { var l = x.t.last; return '<div><b>' + esc(x.t.name) + '</b><em>' + l.Minutes + '분' + (l.Rating ? ' · ' + num(l.Rating, 1) : '') + (l.Goals ? ' · ⚽' + l.Goals : '') + (l.Assists ? ' · 🅰' + l.Assists : '') + '</em></div>'; }).join('') + '</div>' : '');
    } else if (next) {
      var odds = matchOdds(strengths(d) || { map: {} }, myTeamName(d), next.opp, next.home), oppRow = (d.table || []).filter(function (r) { return r.team === next.opp; })[0];
      var meet = (next.meetings || []).map(function (m) { return (m.home ? '홈 ' : '원정 ') + m.gf + '-' + m.ga; }).join(', ');
      var ex = exAtClub(d, next.opp);
      hero = '<div class="mini-hero"><span class="lbl"><b class="dd">' + dday(next.date) + '</b> ' + md(next.date) + ' · ' + (next.home ? '홈' : '원정') + (next.comp ? ' · ' + esc(next.comp) : '') + (next.stage ? ' ' + esc(next.stage) : '') + '</span>'
        + '<div class="mh-opp">' + (next.logo != null ? '<img src="/img/club/' + next.logo + '" alt="" onerror="this.remove()">' : '') + '<b>' + esc(next.opp) + '</b>' + (oppRow ? '<small>' + oppRow.pos + '위 · ' + oppRow.points + '점</small>' : '') + '</div>'
        + (odds ? '<div class="obar"><i class="o-h" style="width:' + (odds.win * 100).toFixed(1) + '%"></i><i class="o-d" style="width:' + (odds.draw * 100).toFixed(1) + '%"></i><i class="o-a" style="width:' + (odds.loss * 100).toFixed(1) + '%"></i></div><div class="olab"><span><b>' + pct(odds.win) + '</b> 승</span><span><b>' + pct(odds.draw) + '</b> 무</span><span><b>' + pct(odds.loss) + '</b> 패</span></div>'
          : '<div class="mini-sub">리그 밖 상대라 승률 예측은 없어요</div>')
        + (oppRow && oppRow.form ? '<div class="mini-sub">상대 최근: ' + oppRow.form.slice(-5).replace(/W/g, '승').replace(/D/g, '무').replace(/L/g, '패').split('').join(' ') + '</div>' : '')
        + (meet ? '<div class="mini-sub">이번 시즌 맞대결: ' + esc(meet) + '</div>' : '')
        + (ex.length ? '<div class="mini-sub ex">🔁 친정 매치 — ' + ex.map(function (t) { return esc(t.name); }).join(', ') + '</div>' : '') + '</div>';
    }
    // The next games after the one above.
    var upcoming = (d.next || []).slice(phase === 'pre' || phase === 'normal' ? 1 : 0, (phase === 'pre' || phase === 'normal' ? 1 : 0) + 3);
    var sched = upcoming.length ? '<div class="mini-sec"><h4>다음 일정</h4>' + upcoming.map(function (g) { return '<div class="mrow"><em>' + dday(g.date) + '</em><span>' + md(g.date) + '</span><b>' + (g.home ? '' : '@ ') + esc(g.opp) + '</b><small>' + esc(g.comp || '') + '</small></div>'; }).join('') + '</div>' : '';
    // Recent results with the score.
    var recent = (d.recent || []).slice(0, phase === 'post' ? 4 : 3);
    if (phase === 'post') recent = recent.slice(1);
    var res = recent.length ? '<div class="mini-sec"><h4>최근 결과</h4>' + recent.map(function (g) { return '<div class="mrow"><i class="rb ' + g.res + '">' + ({ W: '승', D: '무', L: '패' }[g.res] || '') + '</i><span>' + md(g.date) + '</span><b>' + (g.home ? '' : '@ ') + esc(g.opp) + '</b><small>' + g.gf + '-' + g.ga + '</small></div>'; }).join('') + '</div>' : '';
    // The table around us (live table during a match).
    var rows = phase === 'live' && d.liveMatch && (d.liveMatch.table || []).length ? d.liveMatch.table : (d.table || []);
    var mi = -1; rows.forEach(function (r, k) { if (r.mine) mi = k; });
    var tbl = mi >= 0 ? '<div class="mini-sec"><h4>' + (phase === 'live' ? '실시간 순위' : '순위') + '</h4>' + rows.slice(Math.max(0, Math.min(mi - 2, rows.length - 5)), Math.max(0, Math.min(mi - 2, rows.length - 5)) + 5).map(function (r) {
      var me = rows[mi], diff = r.mine ? '' : (r.points - me.points > 0 ? '+' : '') + (r.points - me.points);
      return '<div class="mrow t' + (r.mine ? ' me' : '') + '"><em>' + r.pos + '</em>' + (r.arrow ? '<i class="arr ' + r.arrow + '">' + (r.arrow === 'up' ? '▲' : '▼') + '</i>' : '') + '<b>' + esc(r.team) + '</b><small>' + r.points + '점' + (diff ? ' (' + diff + ')' : '') + '</small></div>';
    }).join('') + '</div>' : '';
    // Things to look at: promises running out, unhappy players, injuries, contracts.
    var todo = [];
    (d.promises || []).filter(function (p) { return p.ongoing && p.daysLeft != null && p.daysLeft <= 14; }).slice(0, 2).forEach(function (p) { todo.push('🤝 약속 ' + p.daysLeft + '일 남음 · ' + (p.target || p.title || '')); });
    if (d.issuePlayers) todo.push('😠 불만 있는 선수 ' + d.issuePlayers + '명');
    if ((d.injuries || []).length) todo.push('🩹 부상 ' + d.injuries.length + '명 · ' + d.injuries.slice(0, 2).map(function (i) { return (i.player || '').split(' ').slice(-1)[0]; }).join(', '));
    var exp = (d.squad || []).filter(function (p) { return /soon/.test(contractClass(p.contract, d.gameDate)); });
    if (exp.length) todo.push('📝 계약 6개월 이내 ' + exp.length + '명');
    var todoHtml = todo.length ? '<div class="mini-sec todo"><h4>체크할 것</h4>' + todo.map(function (t) { return '<div class="mrow">' + esc(t) + '</div>'; }).join('') + '</div>' : '';
    v.innerHTML = head + hero + (phase === 'live' ? tbl + todoHtml : sched + tbl + res + todoHtml);
    miniWire(d);
  }
  function miniWire(d) {
    $('miniBack').onclick = function () { toggleMini(false); };
    var sz = $('miniSize');
    if (sz) sz.onclick = function () {
      var next = miniSize() === 'tiny' ? 'card' : 'tiny';
      try { localStorage.setItem('yagobi.miniSize', next); } catch (e) { }
      hostMessage(next === 'tiny' ? 'mini:tiny' : 'mini:on'); renderMini(state.data);
    };
    // The tag cycles auto → before → during → after → usual (a pick is kept until the next "auto").
    if ($('miniPhase')) $('miniPhase').onclick = function () {
      var order = [null, 'pre', 'live', 'post', 'normal'], i = order.indexOf(state.miniPhase || null);
      state.miniPhase = order[(i + 1) % order.length];
      if (state.miniPhase === 'live' && !d.liveMatch) state.miniPhase = 'post';
      renderMini(state.data);
    };
    var op = $('miniOp');
    if (op) op.onclick = function () {
      var steps = [100, 85, 70, 55], cur = miniOpacity(), nxt = steps[(steps.indexOf(cur) + 1) % steps.length] || 100;
      try { localStorage.setItem('yagobi.miniOpacity', String(nxt)); } catch (e) { }
      hostMessage('opacity:' + nxt); renderMini(state.data);
    };
  }

  // ── Update dialog ──────────────────────────────────────────
  // Version box: this version, the newest on GitHub, when it was checked, and a "check now" button.
  function agoText(iso) {
    if (!iso) return '';
    var s = (Date.now() - Date.parse(iso)) / 1000;
    return s < 60 ? '방금' : s < 3600 ? Math.floor(s / 60) + '분 전' : s < 86400 ? Math.floor(s / 3600) + '시간 전' : Math.floor(s / 86400) + '일 전';
  }
  function renderVersion(u) {
    state.upd = u;
    var pill = $('verPill'), foot = $('modVersion');
    var status = u.checking ? '<span class="vs wait">확인 중…</span>'
      : u.available ? '<span class="vs new">⬆ 새 버전 v' + esc(u.latest) + '</span>'
      : u.checkError ? '<span class="vs bad">' + esc(u.checkError) + '</span>'
      : u.checkedAt ? '<span class="vs ok">✓ 최신 버전</span>' : '<span class="vs wait">아직 확인 전</span>';
    pill.hidden = false;
    pill.className = 'verpill ' + (u.available ? 'new' : u.checkError ? 'bad' : 'ok');
    pill.innerHTML = 'v' + esc(u.current || '') + (u.available ? ' → <b>v' + esc(u.latest) + '</b>' : u.checking ? ' · 확인 중' : u.checkedAt ? ' · 최신' : '');
    pill.title = u.available ? '새 버전을 설치하려면 누르세요' : '눌러서 지금 업데이트 확인';
    foot.innerHTML = '시즌 결산 모드 ' + esc(u.edition || '') + ' <b>v' + esc(u.current || '') + '</b> · ' + status
      + (u.checkedAt ? ' <em>(마지막 확인 ' + agoText(u.checkedAt) + ')</em>' : '')
      + ' <button type="button" class="ghost tiny" id="verCheck"' + (u.checking ? ' disabled' : '') + '>업데이트 확인</button>'
      + (u.available ? ' <button type="button" class="ghost tiny acc" id="verInstall">설치</button>' : '');
    $('verCheck').onclick = function () { askUpdateCheck(true); };
    if ($('verInstall')) $('verInstall').onclick = function () { showUpdate(u); };
  }
  function askUpdateCheck(byUser) {
    if (byUser && state.upd) renderVersion(Object.assign({}, state.upd, { checking: true }));
    api('/api/update/check', { method: 'POST' }).then(renderVersion).catch(function () { });
    // the answer from GitHub takes a moment
    [2500, 6000, 15000].forEach(function (ms) { setTimeout(checkUpdate, ms); });
  }

  function checkUpdate() {
    api('/api/update').then(function (u) {
      try { renderVersion(u); } catch (e) { }
      var chip = $('updateChip');
      if (u.available && !chip) {
        chip = document.createElement('button'); chip.id = 'updateChip'; chip.type = 'button'; chip.className = 'ghost';
        chip.style.borderColor = 'rgba(var(--acc-rgb),.8)'; chip.textContent = '⬆ 새 버전 ' + u.latest;
        chip.onclick = function () { showUpdate(u); };
        $('refresh').parentNode.insertBefore(chip, $('refresh'));
      }
      var dismissed = null; try { dismissed = localStorage.getItem('motta.update.later'); } catch (e) { }
      if (u.available && !state.updateShown && dismissed !== u.latest) { state.updateShown = true; showUpdate(u); }
    }).catch(function () { });
  }

  function updateNotesOf(text) {
    var lines = (text || '').split(/\r?\n/).filter(function (l) { return /^\s*[-*]\s+/.test(l); })
      .map(function (l) { return l.replace(/^\s*[-*]\s+/, '').replace(/\*\*|`/g, ''); });
    return lines.slice(0, 8);
  }

  function showUpdate(u) {
    var box = $('updateBox');
    if (!box) { box = document.createElement('div'); box.id = 'updateBox'; box.className = 'overlay'; document.body.appendChild(box); }
    var notes = updateNotesOf(u.notes).map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('');
    var mb = u.size ? ' · ' + (u.size / 1048576).toFixed(1) + ' MB' : '';
    box.hidden = false;
    box.innerHTML = '<div class="overlay-card" style="text-align:left;width:min(520px,92vw)"><h2 style="margin-top:0">새 버전 ' + esc(u.latest) + '</h2>'
      + '<p style="color:var(--ink);font-weight:700">지금 버전 ' + esc(u.current) + ' → ' + esc(u.latest) + mb + '</p>'
      + (notes ? '<ul style="margin:10px 0;padding-left:18px;line-height:1.6">' + notes + '</ul>' : '')
      + '<p style="font-size:13px">설치를 누르면 내려받아 준비해요. Yagobi 화면은 바로 바뀌고, 모드 본체는 FM27을 끄면 자동으로 설치돼요.</p>'
      + '<p id="updateStatus" style="margin-top:10px;font-weight:800;color:var(--acc)"></p>'
      + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px"><button class="ghost" id="updateLater" type="button">나중에</button>'
      + '<button class="ghost" id="updateGo" type="button" style="background:var(--acc);color:var(--on-acc);border-color:var(--acc)">설치</button></div></div>';
    $('updateLater').onclick = function () { box.hidden = true; try { localStorage.setItem('motta.update.later', u.latest); } catch (e) { } };
    $('updateGo').onclick = function () {
      $('updateGo').disabled = true;
      api('/api/update/install', { method: 'POST' }).then(watchUpdate).catch(function () { $('updateStatus').textContent = '설치를 시작하지 못했어요. 게임과 연결을 확인해 주세요.'; $('updateGo').disabled = false; });
    };
    if (u.state && u.state !== 'idle') watchUpdate(u);
  }

  function watchUpdate(u) {
    var st = $('updateStatus'), go = $('updateGo');
    if (!st) return;
    if (u.state === 'downloading') { st.textContent = '내려받는 중 ' + (u.progress || 0) + '%'; go.disabled = true; }
    else if (u.state === 'preparing') { st.textContent = '설치 준비 중…'; go.disabled = true; }
    else if (u.state === 'waiting') {
      st.innerHTML = '준비 완료! 설치 창이 열렸어요. <b>FM27을 끄면 자동으로 설치</b>돼요.'; go.disabled = true; go.textContent = '대기 중';
      return;
    }
    else if (u.state === 'error') { st.textContent = u.message || '업데이트를 받지 못했어요.'; go.disabled = false; return; }
    else if (u.message) { st.textContent = u.message; go.disabled = false; return; }
    setTimeout(function () { api('/api/update').then(watchUpdate).catch(function () { setTimeout(function () { watchUpdate(u); }, 1500); }); }, 700);
  }

  // ══ v4.11: money card, transfer room, story view, match cards, odds history, Yagobi achievements ══

  // Notes kept per save (career + club + season), so two saves never mix.
  function saveKey(d, what) { return 'yagobi.' + what + '.' + (d.career ? d.career + '|' : '') + (d.club || '') + '|' + (d.season || ''); }
  function loadJson(key, fallback) { try { var v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; } catch (e) { return fallback; } }
  function saveJson(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { } }
  function pctText(p) { return p == null ? '–' : p >= 0.995 ? '99%+' : p > 0 && p < 0.005 ? '1% 미만' : Math.round(p * 100) + '%'; }
  function bar(p, cls) { return '<div class="bar ' + (cls || '') + '"><i style="width:' + Math.max(0, Math.min(100, Math.round((p || 0) * 100))) + '%"></i></div>'; }

  // ── Sound (off by default; tiny tones made in the page, no files) ──
  var audioCtx = null;
  function soundOn() { try { return localStorage.getItem('yagobi.sound') === 'on'; } catch (e) { return false; } }
  function playTone(kind) {
    if (!soundOn()) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      var notes = { ach: [659, 784, 988, 1319], win: [523, 659, 784], draw: [440, 440], loss: [392, 330], up: [587, 880] }[kind] || [660];
      notes.forEach(function (f, i) {
        var o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime + i * 0.12;
        o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + 0.25);
      });
    } catch (e) { }
  }
  // "💾 백업": every Yagobi record of this PC (notes, achievements, challenges, window reports, diaries)
  // to one file, and back. The records live only in Yagobi's browser storage, so a new PC or a wiped
  // Yagobi folder would lose them without this.
  function yagobiKeys() { var out = []; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('yagobi.') === 0) out.push(k); } } catch (e) { } return out.sort(); }
  function openBackup() {
    var old = document.querySelector('.diag-ov'); if (old) old.remove();
    var keys = yagobiKeys(), size = 0; keys.forEach(function (k) { size += (localStorage.getItem(k) || '').length; });
    var ov = el('<div class="diag-ov"><div class="diag-box" role="dialog" aria-label="기록 백업"><button type="button" class="diag-x" aria-label="닫기">✕</button>'
      + '<h2>💾 Yagobi 기록 백업</h2><p class="diag-lead">유스 메모, 업적, 챌린지, 이적시장 결산, 다이어리, 라이벌 일지는 이 PC의 Yagobi 안에만 저장돼요. 파일로 백업해 두면 PC를 바꾸거나 다시 설치해도 그대로 되살릴 수 있어요.</p>'
      + '<ol class="diag-steps"><li><b>백업 파일 만들기</b><span>지금 기록 ' + keys.length + '개 (' + Math.max(1, Math.round(size / 1024)) + ' KB)를 파일 하나로 내려받아요.</span><button type="button" class="diag-go" id="bkSave">💾 백업 파일 저장</button><em class="diag-out" id="bkOut"></em></li>'
      + '<li><b>백업에서 되살리기</b><span>저장해 둔 .json 파일을 고르면 기록을 합쳐서 되살려요. 같은 기록은 파일 쪽으로 바뀌어요.</span><label class="diag-go ghost bk-file">📂 백업 파일 열기<input type="file" id="bkLoad" accept=".json,application/json" hidden></label><em class="diag-out" id="bkIn"></em></li></ol>'
      + '<p class="diag-note">🔒 파일에는 Yagobi 기록만 들어가요(세이브 파일·계정 정보 없음).</p></div></div>').firstChild;
    document.body.appendChild(ov);
    var close = function () { ov.remove(); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    ov.querySelector('.diag-x').onclick = close;
    ov.onclick = function (e) { if (e.target === ov) close(); };
    $('bkSave').onclick = function () {
      var data = { app: 'Yagobi', version: 1, saved: new Date().toISOString(), club: (state.data && state.data.club) || '', items: {} };
      yagobiKeys().forEach(function (k) { data.items[k] = localStorage.getItem(k); });
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
      var t = new Date(); a.download = 'Yagobi_백업_' + t.getFullYear() + ('0' + (t.getMonth() + 1)).slice(-2) + ('0' + t.getDate()).slice(-2) + '.json';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      $('bkOut').className = 'diag-out ok'; $('bkOut').textContent = '✅ 다운로드 폴더에 ' + a.download + ' 파일을 저장했어요.';
    };
    $('bkLoad').onchange = function () {
      var f = this.files && this.files[0], out = $('bkIn'); if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var data = JSON.parse(rd.result);
          if (!data || data.app !== 'Yagobi' || !data.items) throw new Error('not a Yagobi backup');
          var n = 0; Object.keys(data.items).forEach(function (k) { if (k.indexOf('yagobi.') === 0 && typeof data.items[k] === 'string') { localStorage.setItem(k, data.items[k]); n++; } });
          out.className = 'diag-out ok'; out.textContent = '✅ 기록 ' + n + '개를 되살렸어요. 잠시 뒤 화면을 새로 불러와요.';
          setTimeout(function () { location.reload(); }, 1500);
        } catch (e) { out.className = 'diag-out bad'; out.textContent = 'Yagobi 백업 파일이 아니거나 손상됐어요.'; }
      };
      rd.readAsText(f, 'utf-8');
    };
  }

  // "🧰 문제 보고": what to do when something breaks, and the zip with the logs.
  function diagPage() {
    var size = 0, keys = 0;
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^yagobi/.test(k)) { keys++; size += (localStorage.getItem(k) || '').length; } } } catch (e) { }
    var d = state.data || {};
    return ['[Yagobi 화면 정보]',
      '브라우저: ' + navigator.userAgent,
      '창 크기: ' + window.innerWidth + '×' + window.innerHeight + ' · 배율 ' + (window.devicePixelRatio || 1) + (isMini ? ' · 미니 모드' : ''),
      '지금 화면: ' + (state.mode || '-') + ' / ' + (state.view || '-') + (state.youthTab ? ' / 유소년 ' + state.youthTab : ''),
      '데이터: v' + (d.version || 0) + ' · 게임 날짜 ' + (d.gameDate || '-') + ' · 단계 ' + (d.phase || '-') + ' · 갱신 ' + (d.updated || '-'),
      '팀: ' + ((d.club && (d.club.name || d.club)) || d.team || '-'),
      '저장된 Yagobi 기록: ' + keys + '개 · ' + Math.round(size / 1024) + ' KB',
      '', '[최근 오류]'].concat(diagErrors.length ? diagErrors : ['(없음)']).concat(['', '[최근 동작]']).concat(diagTrail).join('\n');
  }
  function openDiag() {
    var old = document.querySelector('.diag-ov'); if (old) old.remove();
    var issue = 'https://github.com/YagoBi123/FM27-Season-Recap-KR/issues/new?template=bug_report.yml';
    var ov = el('<div class="diag-ov"><div class="diag-box" role="dialog" aria-label="문제 보고"><button type="button" class="diag-x" aria-label="닫기">✕</button>'
      + '<h2>🧰 문제 보고</h2><p class="diag-lead">오류가 나거나 화면이 이상하면 <b>기록 묶음</b>을 만들어 제보해 주세요. 어디서 문제가 났는지 바로 찾을 수 있어 고치는 게 훨씬 빨라져요.</p>'
      + '<ol class="diag-steps">'
      + '<li><b>기록 묶음 만들기</b><span>모드·Yagobi·설치 기록과 PC 정보를 zip 하나로 묶어 <b>바탕화면</b>에 저장해요.</span><button type="button" class="diag-go" id="diagMake">📦 기록 묶음 만들기</button><em class="diag-out" id="diagOut"></em></li>'
      + '<li><b>GitHub에 제보하기</b><span>열리는 양식에 무슨 일이 있었는지 적고, 만든 zip과 화면 캡처를 끌어다 놓아 주세요.</span><button type="button" class="diag-go ghost" id="diagIssue">🐞 GitHub 오류 제보 열기</button></li>'
      + '<li><b>아이디어 · 불편한 점 보내기</b><span>오류가 아니어도 좋아요. 넣고 싶은 기능이나 불편한 점을 적어 주세요.</span><button type="button" class="diag-go ghost" id="diagIdea">💡 기능 제안 열기</button><button type="button" class="diag-go ghost" id="diagList">📋 제보 목록 보기</button></li>'
      + '</ol>'
      + '<p class="diag-note">🔒 세이브 파일·계정·비밀번호는 들어가지 않아요. PC 사용자 이름은 가려져요.<br>🎮 게임이 꺼져 있으면 묶음을 만들 수 없어요. 그럴 땐 게임 폴더의 <code>BepInEx\\SeasonRecap-logs</code> 폴더와 <code>BepInEx\\LogOutput.log</code>를 올려 주세요.</p>'
      + '</div></div>').firstChild;
    document.body.appendChild(ov);
    var close = function () { ov.remove(); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    ov.querySelector('.diag-x').onclick = close;
    ov.onclick = function (e) { if (e.target === ov) close(); };
    var ver = ''; try { ver = (state.data && state.data.mod && (state.data.mod.version || state.data.mod)) || ''; if (typeof ver !== 'string') ver = ''; } catch (e) { }
    var info = '\n\n---\nYagobi ' + ver + ' · 테마 ' + themeNow() + ' · 글자 ' + zoomNow() + '% · 화면 ' + window.innerWidth + 'x' + window.innerHeight + ' · 보던 탭 ' + (state.view || '');
    $('diagIssue').onclick = function () { window.open(issue, '_blank'); };
    $('diagIdea').onclick = function () { window.open('https://github.com/YagoBi123/FM27-Season-Recap-KR/issues/new?labels=enhancement&title=' + encodeURIComponent('[제안] ') + '&body=' + encodeURIComponent('어떤 기능이 있으면 좋을까요? / 무엇이 불편했나요?\n\n' + info), '_blank'); };
    $('diagList').onclick = function () { window.open('https://github.com/YagoBi123/FM27-Season-Recap-KR/issues', '_blank'); };
    $('diagMake').onclick = function () {
      var b = $('diagMake'), out = $('diagOut');
      b.disabled = true; b.textContent = '⏳ 만드는 중…'; out.className = 'diag-out'; out.textContent = '';
      api('/api/diag/bundle', { method: 'POST', body: diagPage() }).then(function (r) {
        if (!r || !r.ok) throw new Error('fail');
        out.className = 'diag-out ok'; out.innerHTML = '✅ 바탕화면에 <b>' + esc(r.name) + '</b> 파일을 만들었어요. 폴더가 열렸을 거예요.';
        b.textContent = '📦 다시 만들기'; b.disabled = false;
      }).catch(function (e) {
        out.className = 'diag-out bad';
        out.textContent = String(e && e.message) === '404' ? '이 기능은 모드를 최신으로 업데이트하면 쓸 수 있어요.' : '만들지 못했어요. 게임이 켜져 있는지 확인하고 다시 눌러 주세요.';
        b.textContent = '📦 기록 묶음 만들기'; b.disabled = false;
      });
    };
  }

  // Yagobi's own achievement pop-ups (separate from the in-game toast switch in the report window).
  function achPopOn() { try { return localStorage.getItem('yagobi.achpop') !== 'off'; } catch (e) { return true; } }
  function achPopButton() {
    var b = $('achPopBtn'); if (!b) return;
    b.innerHTML = achPopOn() ? '<i>🏅</i><span>업적 알림 켜짐</span>' : '<i>🚫</i><span>업적 알림 꺼짐</span>';
    b.title = 'Yagobi 업적 팝업 ' + (achPopOn() ? '끄기' : '켜기') + ' (게임 안 결산 창의 업적 알림과 따로 설정돼요)';
    b.classList.toggle('on', achPopOn());
  }
  function soundButton() {
    var b = $('soundBtn'); if (!b) return;
    b.innerHTML = soundOn() ? '<i>🔔</i><span>효과음 켜짐</span>' : '<i>🔕</i><span>효과음 꺼짐</span>';
    b.title = soundOn() ? '효과음 끄기' : '효과음 켜기';
    b.classList.toggle('on', soundOn());
  }

  // ── Money card on the first page (small) ──────────────────
  function moneyCard(d) {
    var m = d.market;
    if (!m || (m.transferBudget == null && m.wageBudget == null && m.wages == null)) return '';
    var rows = '';
    if (m.transferBudget != null) {
      var used = m.transferBudgetStartRaw > 0 && m.transferBudgetRaw != null ? 1 - m.transferBudgetRaw / m.transferBudgetStartRaw : null;
      rows += '<div class="mc-row"><span>이적 예산</span><b>' + esc(m.transferBudget) + '</b>' + (used != null && used >= 0 ? bar(1 - used) + '<em>시작 ' + esc(m.transferBudgetStart) + ' 중 남은 금액</em>' : '') + '</div>';
    }
    if (m.wageBudget != null || m.wages != null) {
      var wp = m.wagesRaw && m.budgetRaw ? m.wagesRaw / m.budgetRaw : null;
      rows += '<div class="mc-row"><span>주급 예산</span><b>' + esc(m.wages || '–') + '<small> / ' + esc(m.wageBudget || '–') + '</small></b>' + (wp != null ? bar(wp, wp > 1 ? 'over' : '') : '')
        + '<em>' + (m.wageLeft ? (m.wageLeftRaw < 0 ? '예산 초과 ' + esc(m.wageLeft.replace(/^-/, '')) : '남은 주급 ' + esc(m.wageLeft)) : wp != null ? '사용 ' + Math.round(wp * 100) + '%' : '') + '</em></div>';
    }
    var soon = (d.squad || []).filter(function (p) { return contractClass(p.contract, d.gameDate) === 'exp soon'; });
    var chips = [];
    if (soon.length) chips.push('<span class="mc-chip warn">계약 6개월 이내 ' + soon.length + '명</span>');
    if (m.loansOut) chips.push('<span class="mc-chip">임대 보낸 선수 ' + m.loansOut + '명</span>');
    var lastIn = (m.arrivals || []).slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); })[0];
    if (lastIn) chips.push('<span class="mc-chip good">최근 영입 · ' + esc(lastIn.player) + '</span>');
    if (m.policy) chips.push('<span class="mc-chip">' + esc(m.policy) + '</span>');
    return '<div class="card moneycard"><h3>예산 · 이적<small><button type="button" class="linkbtn" data-goto="market">이적시장 자세히 →</button></small></h3>' + rows
      + (chips.length ? '<div class="mc-chips">' + chips.join('') + '</div>' : '') + '</div>';
  }

  // ── Transfer room: budgets, the league's window, deals to think about ──
  function transferRoomTop(d) {
    var m = d.market || {}, html = '';
    var used = m.transferBudgetStartRaw > 0 && m.transferBudgetRaw != null ? Math.max(0, 1 - m.transferBudgetRaw / m.transferBudgetStartRaw) : null;
    var wp = m.wagesRaw && m.budgetRaw ? m.wagesRaw / m.budgetRaw : null;
    if (m.transferBudget == null && m.wageBudget == null) return '';
    html += '<div class="card budgets"><h3>이적 예산 · 주급 예산<small>게임 클럽 재정 화면 기준</small></h3><div class="bud-grid">'
      + '<div class="bud"><span>남은 이적 예산</span><strong>' + esc(m.transferBudget || '–') + '</strong>' + (used != null ? bar(1 - used) + '<em>시작 예산 ' + esc(m.transferBudgetStart || '–') + ' · ' + Math.round(used * 100) + '% 사용</em>' : '<em>' + (m.transferBudgetStart ? '시작 예산 ' + esc(m.transferBudgetStart) : '') + '</em>') + '</div>'
      + '<div class="bud"><span>주급 사용</span><strong>' + esc(m.wages || '–') + '<small> / ' + esc(m.wageBudget || '–') + '</small></strong>' + (wp != null ? bar(wp, wp > 1 ? 'over' : '') : '')
      + '<em>' + (m.wageLeft ? (m.wageLeftRaw < 0 ? '예산을 ' + esc(m.wageLeft.replace(/^-/, '')) + ' 넘었어요' : '주급 여유 ' + esc(m.wageLeft)) : '') + '</em></div>'
      + '<div class="bud"><span>다음 시즌 예산</span><strong>' + esc(m.transferBudgetNext || '–') + '</strong><em>' + (m.wageBudgetNext ? '주급 예산 ' + esc(m.wageBudgetNext) : '시즌이 바뀌면 이사회가 다시 정해요') + '</em></div>'
      + '<div class="bud"><span>이적 정책</span><strong class="sm">' + esc(m.policy || '–') + '</strong><em>' + (m.spend ? '이번 시즌 이적 지출 ' + esc(m.spend) : '') + (m.loansOut ? (m.spend ? ' · ' : '') + '임대 보낸 선수 ' + m.loansOut + '명' : '') + '</em></div>'
      + '</div></div>';
    return html;
  }

  function moneyNum(text) {
    if (text == null) return null;
    var s = String(text).replace(/,/g, ''), mm = s.match(/-?\d+(\.\d+)?/);
    if (!mm) return null;
    var v = parseFloat(mm[0]);
    if (/억/.test(s)) v *= 1e8; else if (/만/.test(s)) v *= 1e4; else if (/b|bn|십억/i.test(s)) v *= 1e9; else if (/m/i.test(s)) v *= 1e6; else if (/k|천/i.test(s)) v *= 1e3;
    return v;
  }
  function leagueWindowCard(d) {
    var list = (d.stats && d.stats.transfers) || [];
    if (!list.length) return '<div class="card"><h3>리그 이적시장</h3><p class="empty">리그 전체 이적 정보는 주 1회 기록 읽기 때 함께 모아요. 잠시 뒤 다시 확인해 주세요.</p></div>';
    var rows = list.map(function (c) { var o = Object.assign({}, c); o.sp = c.spentRaw != null ? c.spentRaw : moneyNum(c.spent) || 0; o.rc = c.receivedRaw != null ? c.receivedRaw : moneyNum(c.received) || 0; return o; });
    var key = state.ltSort || 'sp';
    rows.sort(function (a, b) { return key === 'net' ? (b.sp - b.rc) - (a.sp - a.rc) : key === 'rc' ? b.rc - a.rc : key === 'in' ? (b.inCount || 0) - (a.inCount || 0) : b.sp - a.sp; });
    var max = Math.max.apply(null, rows.map(function (r) { return Math.max(r.sp, r.rc, 1); }));
    var head = [['sp', '지출 순'], ['rc', '수입 순'], ['net', '순지출 순'], ['in', '영입 수 순']].map(function (s) { return '<button type="button" class="' + (key === s[0] ? 'on' : '') + '" data-ltsort="' + s[0] + '">' + s[1] + '</button>'; }).join('');
    var body = rows.map(function (r, i) {
      return '<tr class="' + (r.mine ? 'mine' : '') + '"><td class="num pos">' + (i + 1) + '</td><td><span class="team">' + (r.logo != null ? '<img src="/img/club/' + r.logo + '" alt="" onerror="this.style.visibility=\'hidden\'">' : '<i class="nologo"></i>') + '<span class="tn">' + esc(r.team) + '</span></span></td>'
        + '<td class="r num">' + (r.inCount != null ? r.inCount : '–') + '</td><td class="moneycol"><div class="mbar in"><i style="width:' + Math.round(r.sp * 100 / max) + '%"></i></div><b>' + esc(r.spent || '–') + '</b></td>'
        + '<td class="r num">' + (r.outCount != null ? r.outCount : '–') + '</td><td class="moneycol"><div class="mbar out"><i style="width:' + Math.round(r.rc * 100 / max) + '%"></i></div><b>' + esc(r.received || '–') + '</b></td>'
        + '<td class="r num ' + (r.sp - r.rc > 0 ? 'neg' : 'posv') + '">' + esc(r.net || '–') + '</td>'
        + '<td class="topdeal">' + (r.topSigning ? '<b>' + esc(cleanName(r.topSigning)) + '</b><em>' + esc(r.topSigningFee || '') + '</em>' : '<em>–</em>') + '</td></tr>';
    }).join('');
    var tops = list.filter(function (c) { return c.topSigning; }).map(function (c) { return { who: cleanName(c.topSigning), team: c.team, logo: c.logo, fee: c.topSigningFee, v: c.topSigningRaw != null ? c.topSigningRaw : moneyNum(c.topSigningFee) || 0, mine: c.mine }; })
      .sort(function (a, b) { return b.v - a.v; }).slice(0, 5);
    var sales = list.filter(function (c) { return c.topSale; }).map(function (c) { return { who: cleanName(c.topSale), team: c.team, logo: c.logo, fee: c.topSaleFee, v: c.topSaleRaw != null ? c.topSaleRaw : moneyNum(c.topSaleFee) || 0, mine: c.mine }; })
      .sort(function (a, b) { return b.v - a.v; }).slice(0, 5);
    function topList(title, xs, verb) {
      if (!xs.length) return '';
      return '<div class="card"><h3>' + title + '</h3><div class="toplist">' + xs.map(function (x, i) {
        return '<div class="tl-row' + (x.mine ? ' mine' : '') + '"><span class="lr">' + (i + 1) + '</span><span class="player"><b>' + esc(x.who) + '</b><em>' + clubLogo(x.logo) + esc(x.team) + ' ' + verb + '</em></span><span class="pill gold">' + esc(x.fee || '') + '</span></div>';
      }).join('') + '</div></div>';
    }
    return '<div class="card ltable lwindow"><h3>리그 이적시장<small>이번 이적 기간 · 클럽별</small></h3><div class="segs">' + head + '</div><div style="overflow:auto"><table><thead><tr><th>#</th><th>팀</th><th class="r">영입</th><th>지출</th><th class="r">방출</th><th>수입</th><th class="r">순지출</th><th>최고 영입</th></tr></thead><tbody>'
      + body + '</tbody></table></div></div><div class="cols even" style="margin-top:14px">' + topList('리그 최고 영입 TOP 5', tops, '영입') + topList('리그 최고 판매 TOP 5', sales, '판매') + '</div>';
  }

  function decisionsCard(d) {
    var players = (d.squad || []).filter(function (p) { return contractClass(p.contract, d.gameDate); });
    if (!players.length) return '';
    players.sort(function (a, b) { return (a.contract || '').localeCompare(b.contract || ''); });
    return '<div class="card"><h3>계약 결정이 필요한 선수<small>재계약 · 매각 · 자유계약 방출 후보</small></h3><div class="decide">' + players.slice(0, 12).map(function (p) {
      var days = Math.round((Date.parse(p.contract) - Date.parse(d.gameDate)) / 86400000);
      var hint = p.age >= 31 ? '노장 · 1년 연장 또는 정리' : p.starts >= 10 || (p.rating >= 7 && p.apps >= 8) ? '핵심 자원 · 재계약 추천' : p.apps <= 3 ? '출전 적음 · 매각/방출 검토' : '로테이션 · 조건 보고 결정';
      return '<div class="dc-row" data-pid="' + esc(p.name) + '"><span class="player">' + faceHtml(p.id, p.name) + '<span><b>' + esc(p.name) + '</b><em>' + esc(p.pos || '') + (p.age ? ' · ' + p.age + '세' : '') + ' · ' + p.apps + '경기</em></span></span>'
        + '<span class="dc-left ' + (days <= 183 ? 'soon' : '') + '">' + (days > 0 ? 'D-' + days : '만료') + '</span><span class="dc-hint">' + hint + '</span></div>';
    }).join('') + '</div></div>';
  }

  // ── Odds history: one point per league game, kept per save ──
  function recordOdds(d) {
    var sim = getSim(d); if (!sim) return;
    var me = sim.filter(function (r) { return r.mine; })[0]; if (!me || !d.status) return;
    var key = saveKey(d, 'odds'), list = loadJson(key, []);
    var p = d.status.played || 0;
    var point = { p: p, date: d.gameDate, pos: d.status.position, likely: me.likely, exp: Math.round(me.exp * 10) / 10, z: {} };
    Object.keys(me.zones || {}).forEach(function (z) { point.z[z] = Math.round((me.zones[z] || 0) * 1000) / 1000; });
    list = list.filter(function (x) { return x.p !== p; }); list.push(point); list.sort(function (a, b) { return a.p - b.p; });
    saveJson(key, list.slice(-80));
  }
  function oddsHistory(d) { return loadJson(saveKey(d, 'odds'), []); }
  var zoneColors = { champion: '#e8c547', up: '#36c98a', europe: '#4f8dff', europe2: '#8c6cff', europe3: '#2bb5b0', playoff: '#f0a040', down: '#ff5a5a' };
  function oddsChartCard(d) {
    var h = oddsHistory(d);
    var head = '<div class="card"><h3>시즌 전망 변화<small>경기마다 남은 시즌을 다시 시뮬레이션한 확률</small></h3>';
    if (h.length < 2) return head + '<p class="empty">Yagobi를 켜 둔 채 리그 경기가 2경기 이상 지나면 그래프가 그려져요.</p></div>';
    var zones = {}; h.forEach(function (x) { Object.keys(x.z || {}).forEach(function (z) { if (x.z[z] > 0.001) zones[z] = 1; }); });
    var keys = ['champion', 'up', 'europe', 'europe2', 'europe3', 'playoff', 'down'].filter(function (z) { return zones[z]; });
    var W = 760, H = 220, L = 38, R = 14, T = 12, B = 26, p0 = h[0].p, p1 = h[h.length - 1].p, span = Math.max(1, p1 - p0);
    function x(p) { return L + (p - p0) / span * (W - L - R); }
    function y(v) { return T + (1 - v) * (H - T - B); }
    var grid = [0, 0.25, 0.5, 0.75, 1].map(function (v) { return '<line class="grid-line" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (L - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + Math.round(v * 100) + '%</text>'; }).join('');
    var axis = h.filter(function (_, i) { return i === 0 || i === h.length - 1 || i % Math.max(1, Math.round(h.length / 8)) === 0; }).map(function (pt) { return '<text x="' + x(pt.p) + '" y="' + (H - 8) + '" text-anchor="middle">' + pt.p + '경기</text>'; }).join('');
    var lines = keys.map(function (z) {
      var path = h.map(function (pt, i) { return (i ? 'L' : 'M') + x(pt.p).toFixed(1) + ' ' + y((pt.z && pt.z[z]) || 0).toFixed(1); }).join(' ');
      var last = h[h.length - 1];
      return '<path d="' + path + '" fill="none" stroke="' + zoneColors[z] + '" stroke-width="2.6" stroke-linejoin="round"/><circle cx="' + x(last.p) + '" cy="' + y((last.z && last.z[z]) || 0) + '" r="4" fill="' + zoneColors[z] + '"><title>' + zoneLabel(z) + ' ' + pctText(last.z[z]) + '</title></circle>';
    }).join('');
    var first = h[0], last = h[h.length - 1];
    var legend = keys.map(function (z) {
      var a = (first.z && first.z[z]) || 0, b = (last.z && last.z[z]) || 0, diff = Math.round((b - a) * 100);
      return '<span class="og"><i style="background:' + zoneColors[z] + '"></i>' + zoneLabel(z) + ' <b>' + pctText(b) + '</b>' + (diff ? '<em class="' + ((diff > 0) !== (z === 'down') ? 'up' : 'dn') + '">' + (diff > 0 ? '▲' : '▼') + Math.abs(diff) + '%p</em>' : '') + '</span>';
    }).join('');
    return head + '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="시즌 전망 변화">' + grid + lines + axis + '</svg><div class="odds-legend">' + legend
      + '<span class="og muted">예상 최종 순위 ' + first.likely + '위 → <b>' + last.likely + '위</b></span></div></div>';
  }

  // ── After a match: a result card with the table move and the change in the odds ──
  // The fans' man-of-the-match vote right on the result card.
  function fvMatchHtml(d, g) {
    try { votesTick(d); var e = votesAll(d).mom[(d.club || '') + '|' + g.date + '|' + g.opp]; return e && !e.pick && !e.closed ? '<div class="fv-block fv-pop">' + fvBlock(e, 'mom') + '</div>' : ''; } catch (er) { return ''; }
  }
  function matchCard(prev, d, g) {
    if (!popOn('match')) return;
    var res = { W: '승리', D: '무승부', L: '패배' }[g.res] || '';
    var before = prev.status && prev.status.position, after = d.status && d.status.position;
    var h = oddsHistory(d), a = h.length > 1 ? h[h.length - 2] : null, b = h.length ? h[h.length - 1] : null;
    var odds = '';
    if (a && b && b.p === (d.status && d.status.played)) {
      odds = ['champion', 'up', 'europe', 'playoff', 'down'].filter(function (z) { return (a.z[z] || 0) > 0.004 || (b.z[z] || 0) > 0.004; }).slice(0, 3).map(function (z) {
        var diff = Math.round(((b.z[z] || 0) - (a.z[z] || 0)) * 100), good = (diff > 0) !== (z === 'down');
        return '<div class="mr-odd"><span>' + zoneLabel(z) + ' 확률</span><b>' + pctText(a.z[z]) + ' → ' + pctText(b.z[z]) + '</b>' + (diff ? '<em class="' + (good ? 'up' : 'dn') + '">' + (diff > 0 ? '▲' : '▼') + Math.abs(diff) + '%p</em>' : '<em>변화 없음</em>') + '</div>';
      }).join('');
    }
    var move = before && after && g.league ? (after < before ? '<span class="up">▲ ' + (before - after) + '계단 상승</span>' : after > before ? '<span class="dn">▼ ' + (after - before) + '계단 하락</span>' : '<span>순위 유지</span>') : '';
    var box = document.createElement('div'); box.className = 'celebrate matchres';
    box.innerHTML = '<div class="cb-card mrcard res-' + g.res + '"><button type="button" class="cb-x" aria-label="닫기" title="닫기">✕</button><span class="cb-kicker">경기 종료 · ' + esc(g.comp || '') + (g.stage ? ' · ' + esc(g.stage) : '') + '</span>'
      + '<div class="mr-score"><div class="mr-team">' + (d.hasCrest ? '<img src="/img/crest?v=' + encodeURIComponent(d.club || '') + '" alt="" onerror="this.remove()">' : '') + '<b>' + esc(d.club || '') + '</b></div><div class="mr-num">' + (g.gf != null ? g.gf : '–') + ' - ' + (g.ga != null ? g.ga : '–') + '<small>' + res + (g.penWin ? ' (승부차기)' : g.penLoss ? ' (승부차기)' : '') + '</small></div><div class="mr-team">' + (g.logo != null ? '<img src="/img/club/' + g.logo + '" alt="" onerror="this.remove()">' : '') + '<b>' + esc(g.opp || '') + '</b></div></div>'
      + (after && g.league ? '<div class="mr-pos">리그 <b>' + after + '위</b> ' + move + '</div>' : '')
      + (odds ? '<div class="mr-odds">' + odds + '</div>' : '') + matchReviewMini(d, g) + fvMatchHtml(d, g) + '<button type="button" class="cb-go mr-paper">📰 경기 후 신문 보기</button></div>';
    var close = function () { if (!box.parentNode) return; box.classList.add('out'); setTimeout(function () { box.remove(); nextCelebration(); }, 350); };
    box.onclick = function (e) { if (e.target.closest('.cb-x')) close(); else if (e.target.closest('.mr-revall')) { close(); state.books = state.books || {}; state.books.paper = 3; openPaper(state.data || d); } else if (e.target.closest('.mr-paper')) { close(); openPaper(state.data || d); } };
    celebrateQueue.unshift({ custom: box, close: close });
    if (!celebrating) nextCelebration();
    playTone(g.res === 'W' ? 'win' : g.res === 'L' ? 'loss' : 'draw');
  }

  // ── v5.0: youth, live match, dressing room, crowd, seasons side by side ──
  var ATTR_KO = { Reflexes: '반사신경', Handling: '핸들링', OneOnOnes: '1대1', CommandOfArea: '공중볼 장악', AerialReach: '공중볼 범위', Kicking: '킥', Throwing: '던지기',
    Agility: '민첩성', Decisions: '판단력', Composure: '침착성', Tackling: '태클', Marking: '대인 마크', Positioning: '위치 선정', Heading: '헤더', JumpingReach: '점프력',
    Strength: '몸싸움', Anticipation: '예측력', Pace: '속력', Passing: '패스', Acceleration: '가속력', Stamina: '지구력', Crossing: '크로스', Dribbling: '드리블',
    WorkRate: '활동량', Vision: '시야', Technique: '기술', FirstTouch: '퍼스트 터치', Finishing: '골 결정력', Movement: '오프 더 볼', LongShots: '중거리 슛',
    Aggression: '적극성', Bravery: '용감성', Teamwork: '팀워크', Flair: '창의성', Concentration: '집중력', Determination: '투지', Leadership: '리더십', Balance: '균형',
    NaturalFitness: '체력', Penalties: '페널티킥', Corners: '코너킥', FreeKicks: '프리킥', LongThrows: '롱 스로인', Punching: '펀칭', Communication: '의사소통', RushingOut: '뛰쳐나오기' };
  var ARCH_KO = { sweeper: ['스위퍼 키퍼', '발밑이 좋고 뒷공간까지 커버하는 키퍼'], shotstopper: ['선방형 키퍼', '반사신경으로 골문을 지키는 키퍼'], aerial: ['공중 장악형 키퍼', '크로스와 세트피스를 잡아내는 키퍼'],
    ballplaying: ['빌드업 센터백', '뒤에서 패스로 공격을 시작하는 수비수'], stopper: ['파이터형 스토퍼', '몸싸움과 헤더로 막아서는 수비수'], cover: ['커버형 센터백', '빠른 발과 예측으로 뒷공간을 지우는 수비수'],
    attacking: ['공격형 풀백', '측면을 끝까지 오르내리는 풀백'], inverted: ['인버티드 풀백', '안쪽으로 들어와 패스를 돌리는 풀백'], defensive: ['수비형 풀백', '측면 수비부터 확실한 풀백'],
    anchor: ['앵커', '포백 앞을 지키는 수비형 미드필더'], deeplying: ['딥라잉 플레이메이커', '아래에서 경기를 조율하는 미드필더'], ballwinner: ['볼 위닝 미드필더', '압박하고 공을 빼앗는 미드필더'],
    boxtobox: ['박스 투 박스', '공수 양쪽 박스를 오가는 미드필더'], mezzala: ['메짤라', '하프 스페이스로 파고드는 미드필더'], regista: ['레지스타', '패스로 템포를 만드는 미드필더'],
    playmaker: ['공격형 플레이메이커', '마지막 패스를 만드는 10번'], shadow: ['섀도 스트라이커', '2선에서 침투해 골을 넣는 선수'],
    insideforward: ['인사이드 포워드', '안으로 파고들어 직접 득점하는 윙어'], classic: ['정통 윙어', '터치라인을 타고 크로스를 올리는 윙어'], creative: ['창의형 윙어', '측면에서 패스로 기회를 만드는 윙어'],
    poacher: ['박스 안 골잡이', '마무리 하나로 승부하는 스트라이커'], target: ['타깃맨', '높이와 힘으로 버티는 스트라이커'], pace: ['침투형 스트라이커', '스피드로 뒷공간을 파는 스트라이커'], falsenine: ['폴스 나인', '내려와서 연결하는 스트라이커'] };
  var GROUP_KO = { GK: '골키퍼', CB: '센터백', FB: '풀백', DM: '수비형 미드', CM: '중앙 미드', AM: '공격형 미드', W: '윙어', ST: '스트라이커' };
  var PATH_KO = { onloan: ['임대 중', 'loan'], starter: ['1군 주전감', 'top'], keep: ['1군에서 계속 기용', 'top'], loan: ['임대 추천', 'loan'], youth: ['유스팀에서 성장', 'youth'],
    rotation: ['1군 로테이션', 'mid'], promote: ['1군 승격 추천', 'top'], develop: ['유스팀에서 육성', 'youth'], train: ['1군 훈련 합류', 'mid'], release: ['방출 검토', 'bad'] };
  function attrKo(n) { return ATTR_KO[n] || n; }
  function gapText(g) { return (g > 0 ? '+' : '') + g; }
  function youthReason(p) {
    var r = p.loanRating != null ? num(p.loanRating, 2) : '', b = p.blocker ? esc(p.blocker) : '1군 주전';
    switch (p.reason) {
      case 'loangood': return '임대지에서 평균 평점 ' + r + '로 잘하고 있어요. 돌아오면 1군 경쟁을 시켜 볼 만해요.';
      case 'loanpoor': return '임대지 평점 ' + r + '로 고전 중이에요. 수준이 맞는 팀으로 바꾸는 것도 방법이에요.';
      case 'loanok': return '임대지에서 무난하게 뛰고 있어요 (평점 ' + r + '). 시즌 끝까지 지켜봐요.';
      case 'loanearly': return '임대 초반이라 아직 판단하기 일러요. 경기 수가 쌓이면 다시 봐요.';
      case 'level': return b + '와(과) 능력 차이 ' + gapText(p.gap) + ' — 지금 바로 1군에서 경쟁할 수준이에요.';
      case 'minutes': return '이미 팀 출전 시간의 ' + (p.share || 0) + '%를 뛰고 있어요. 지금처럼 꾸준히 기용해요.';
      case 'nominutes': return b + '와(과) 차이(' + gapText(p.gap) + ')가 커서 벤치보다 임대로 경기를 뛰는 게 성장에 좋아요.';
      case 'young': return '아직 ' + p.age + '세예요. 유스팀에서 매주 뛰면서 크는 게 가장 좋아요.';
      case 'close': return b + '와(과) 차이 ' + gapText(p.gap) + '. 1군 훈련과 컵 대회로 기회를 주며 키워요.';
      case 'experience': return '유스는 졸업할 나이예요. 성인 무대 임대로 경험을 쌓을 때예요 (주전과 차이 ' + gapText(p.gap) + ').';
      case 'far': return '1군 수준과 차이(' + gapText(p.gap) + ')가 커요. 성장이 더디면 정리도 생각해 봐요.';
    }
    return '';
  }
  function youthFace(p) {
    var initials = (p.name || '?').split(' ').map(function (w) { return w.charAt(0); }).join('').slice(0, 2);
    return p.id != null ? '<img class="face" loading="lazy" src="/img/face/' + p.id + '" alt="" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="initials" hidden>' + esc(initials) + '</span>' : '<span class="initials">' + esc(initials) + '</span>';
  }
  function youthCard(p) {
    var arch = ARCH_KO[p.arch] || [p.role || '', ''], path = PATH_KO[p.path] || [p.path || '', 'mid'];
    var delta = p.prev != null ? p.ovr - p.prev : null, grow = p.first != null ? p.ovr - p.first : null;
    var where = p.onLoan ? '임대 · ' + esc(p.loanClub || '') : p.firstTeam ? '1군' : esc(p.team || '유스');
    var chips = function (list, cls) { return (list || []).map(function (a) { return '<span class="ychip ' + cls + '">' + esc(attrKo(a.name)) + ' <b>' + a.value + '</b></span>'; }).join(''); };
    var stats = p.onLoan && p.loanApps ? '임대지 ' + p.loanApps + '경기' + (p.loanRating ? ' · 평점 ' + num(p.loanRating, 2) : '')
      : p.apps ? p.apps + '경기 · ' + p.goals + '골 ' + p.assists + '도움' + (p.rating ? ' · 평점 ' + num(p.rating, 2) : '') : '이번 시즌 출전 기록 없음';
    return '<div class="ytile g-' + esc(p.grade || 'D') + '">'
      + '<div class="yt-top"><span class="player">' + youthFace(p) + '<span><b>' + esc(p.name) + '</b><small>' + p.age + '세 · ' + esc(p.pos || GROUP_KO[p.group] || '') + ' · ' + where + (p.homeGrown ? ' · ' + esc(p.homeGrown) : '') + '</small></span></span>'
      + '<span class="yt-grade" title="보이는 능력치 + 남은 성장 시간으로 매긴 등급">' + esc(p.grade || '–') + '</span></div>'
      + '<div class="yt-ovr"><span class="ovr">' + p.ovr + '</span>' + (delta != null && delta !== 0 ? '<em class="' + (delta > 0 ? 'up' : 'down') + '">' + (delta > 0 ? '▲' : '▼') + Math.abs(delta) + ' <small>지난 시즌 대비</small></em>' : '')
      + (grow != null && grow > 0 ? '<em class="up">입단 후 +' + grow + '</em>' : '') + '</div>'
      + '<div class="yt-arch"><b>' + esc(arch[0]) + '</b><span>' + esc(arch[1]) + '</span>' + ((p.comps || []).length ? '<p>👀 크면 <b>' + p.comps.map(esc).join('</b>, <b>') + '</b> 같은 타입</p>' : '') + '</div>'
      + ((p.strengths || []).length ? '<div class="yt-row"><span class="yrl">장점</span>' + chips(p.strengths, 'good') + '</div>' : '')
      + ((p.weaknesses || []).length ? '<div class="yt-row"><span class="yrl">약점</span>' + chips(p.weaknesses, 'bad') + '</div>' : '')
      + ((p.focus || []).length ? '<div class="yt-row"><span class="yrl">훈련</span><em>' + p.focus.map(attrKo).map(esc).join(' · ') + ' 위주로 키우기</em></div>' : '')
      + '<div class="yt-path p-' + path[1] + '"><b>' + esc(path[0]) + '</b><p>' + youthReason(p) + '</p></div>'
      + '<div class="yt-foot">' + stats + (p.cohort ? ' · ' + esc(p.cohort) + ' 입단' : '') + '</div></div>';
  }
  // ── Youth room (v5.0.1): overview, cards, successors, intakes, loans, academy review, growth notes ──
  var YTABS = [['room', '🏫 육성실'], ['cards', '🃏 선수 카드'], ['succ', '🧩 전술별 후계자'], ['scout', '🔍 스카우트 비교'], ['class', '🎓 입단 동기'], ['loan', '✈️ 임대 성적표'], ['games', '🏟️ 유스 경기'], ['review', '🏁 아카데미 결산'], ['hall', '🏛️ 명예의 전당']];
  var SLOT_GROUP = { GK: 'GK', CB: 'CB', LCB: 'CB', RCB: 'CB', SW: 'CB', LB: 'FB', RB: 'FB', LWB: 'FB', RWB: 'FB', CDM: 'DM', DM: 'DM', LDM: 'DM', RDM: 'DM',
    CM: 'CM', LCM: 'CM', RCM: 'CM', CAM: 'AM', AM: 'AM', LAM: 'W', RAM: 'W', LM: 'W', RM: 'W', LW: 'W', RW: 'W', ST: 'ST', CF: 'ST', LS: 'ST', RS: 'ST' };
  var SLOT_KO = { GK: '골키퍼', CB: '센터백', LB: '왼쪽 풀백', RB: '오른쪽 풀백', LWB: '왼쪽 윙백', RWB: '오른쪽 윙백', CDM: '수비형 미드', DM: '수비형 미드', CM: '중앙 미드',
    CAM: '공격형 미드', AM: '공격형 미드', LM: '왼쪽 미드', RM: '오른쪽 미드', LW: '왼쪽 윙어', RW: '오른쪽 윙어', ST: '스트라이커', CF: '센터 포워드' };
  var ARCH_PARTS = { sweeper: ['Kicking', 'OneOnOnes', 'Acceleration', 'Passing', 'Composure'], shotstopper: ['Reflexes', 'Handling', 'OneOnOnes', 'Agility'], aerial: ['AerialReach', 'CommandOfArea', 'JumpingReach', 'Handling'],
    ballplaying: ['Passing', 'Composure', 'Vision', 'Technique', 'FirstTouch'], stopper: ['Tackling', 'Aggression', 'Strength', 'Heading', 'JumpingReach'], cover: ['Pace', 'Acceleration', 'Anticipation', 'Positioning', 'Marking'],
    attacking: ['Crossing', 'Stamina', 'Pace', 'Dribbling', 'Acceleration'], inverted: ['Passing', 'Decisions', 'Technique', 'Composure', 'Vision'], defensive: ['Tackling', 'Marking', 'Positioning', 'Anticipation', 'Strength'],
    anchor: ['Positioning', 'Anticipation', 'Tackling', 'Strength', 'Marking'], deeplying: ['Passing', 'Vision', 'Composure', 'Technique', 'Decisions'], ballwinner: ['Tackling', 'Aggression', 'Stamina', 'WorkRate', 'Acceleration'],
    boxtobox: ['Stamina', 'WorkRate', 'Passing', 'Finishing', 'Strength'], mezzala: ['Dribbling', 'Technique', 'Passing', 'Movement', 'Agility'], regista: ['Passing', 'Vision', 'Technique', 'Decisions', 'Composure'],
    playmaker: ['Vision', 'Passing', 'Technique', 'FirstTouch', 'Decisions'], shadow: ['Movement', 'Finishing', 'Composure', 'Anticipation', 'Acceleration'],
    insideforward: ['Dribbling', 'Finishing', 'Acceleration', 'Technique', 'Agility'], classic: ['Crossing', 'Pace', 'Dribbling', 'Stamina', 'Acceleration'], creative: ['Passing', 'Vision', 'Technique', 'Dribbling', 'FirstTouch'],
    poacher: ['Finishing', 'Movement', 'Composure', 'Anticipation'], target: ['Heading', 'Strength', 'JumpingReach', 'Finishing'], pace: ['Pace', 'Acceleration', 'Finishing', 'Dribbling'], falsenine: ['Passing', 'Vision', 'Technique', 'Dribbling', 'FirstTouch'] };
  // The attributes a slot asks for first (an inside forward "WFD" → finishing and movement; a winger "W" → dribbling, pace, crossing).
  var SLOT_PARTS = { W: ['Dribbling', 'Acceleration', 'Crossing', 'Pace', 'Technique'], WFD: ['Finishing', 'Movement', 'Dribbling', 'Acceleration', 'Composure'], IF: ['Finishing', 'Movement', 'Dribbling', 'Acceleration', 'Composure'],
    ST: ['Finishing', 'Movement', 'Composure', 'Anticipation', 'Pace'], AM: ['Vision', 'Passing', 'Technique', 'FirstTouch', 'Decisions'], CM: ['Passing', 'Stamina', 'WorkRate', 'Decisions', 'Technique'],
    DM: ['Positioning', 'Tackling', 'Anticipation', 'Passing', 'Strength'], FB: ['Pace', 'Stamina', 'Crossing', 'Tackling', 'Positioning'], CB: ['Tackling', 'Marking', 'Positioning', 'Heading', 'Strength'], GK: ['Reflexes', 'Handling', 'OneOnOnes', 'CommandOfArea', 'Kicking'] };
  function yStoreKey(d) { return 'yagobi.youthroom.' + (d.career ? d.career + '|' : '') + (d.club || ''); }
  function yStore(d) { var s = loadJson(yStoreKey(d), null) || {}; ['star', 'goal', 'note', 'memo', 'loan', 'next', 'why', 'line'].forEach(function (k) { if (!s[k] || typeof s[k] !== 'object') s[k] = {}; }); return s; }
  function ySave(d, s) { saveJson(yStoreKey(d), s); }
  function yKey(p) { return p.id != null ? 'id:' + p.id : 'name:' + p.name; }
  function yStage(p) { return p.onLoan ? ['임대', 'loan'] : p.firstTeam ? ['1군', 'first'] : [yTeamShort(p.team) || '유스', /21|23/.test(p.team || '') ? 'u21' : 'u18']; }
  function yGoal(st, p) { var g = st.goal[yKey(p)]; return g > 0 ? g : p.firstTeam ? 900 : 300; }
  function yMinutes(p) { return p.onLoan ? null : p.firstTeam ? (p.mins || 0) : null; }
  // "2028-10-03" → "2028.10", "~2028/29" → "2028/29 시즌(기록 전)".
  function yWhen(s, long) { if (!s) return ''; if (s.charAt(0) === '~') return s.slice(1) + (long ? ' 시즌 (Yagobi 기록 전)' : ' 시즌'); var p = s.split('-'); return p[0] + '.' + p[1] + (long && p[2] ? '.' + (+p[2]) : ''); }
  function teamKo(t) { return t === 'first' ? '1군' : t === 'loan' ? '임대' : t === 'youth' ? '유스팀' : t || ''; }
  function addDays(s, n) { try { var t = new Date(s + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); } catch (e) { return ''; } }

  // ── v5.2: every followed player (prospects, graduates, intakes), one entry per name ──
  function yTracks(d) {
    var y = d.youth || {}, out = [], seen = {};
    var add = function (t, p) { if (!t || !t.name || seen[t.name]) return; seen[t.name] = 1; out.push({ t: t, p: p || null }); };
    (y.players || []).forEach(function (p) { if (p.track) add(p.track, p); });
    (y.alumni || []).forEach(function (t) { add(t); });
    (y.cohorts || []).forEach(function (c) { (c.members || []).forEach(function (t) { add(t); }); });
    return out;
  }
  function classOf(season) { var m = /(\d{4})\/(\d{2})/.exec(season || ''); return m ? '20' + m[2] : /(\d{4})/.test(season || '') ? RegExp.$1 : season; }
  // Former academy players at a club (for "against our own" moments).
  function exAtClub(d, club) { return yTracks(d).filter(function (x) { return x.t.left && x.t.leftTo && club && x.t.leftTo === club; }).map(function (x) { return x.t; }); }

  // ── 🔍 스카우트 비교 ──
  function youthScoutTab(d) {
    var y = d.youth, scouts = (y.scouts || []), groups = {};
    scouts.forEach(function (s) { if (s.group) groups[s.group] = 1; });
    (y.players || []).forEach(function (p) { if (p.group) groups[p.group] = groups[p.group] || 0; });
    var gs = Object.keys(groups).filter(function (g) { return groups[g]; });
    if (!scouts.length) return '<div class="card"><h3>🔍 스카우트 비교</h3><p class="empty">게임의 <b>쇼트리스트</b>를 아직 읽지 못했어요. 게임에서 영입 후보를 쇼트리스트에 넣어 두면, 같은 포지션의 우리 유망주와 한 표에서 비교해 드려요.</p><p class="note">쇼트리스트를 넣었는데도 비어 있으면, Ctrl+F11(Shift+결산 단축키)로 프로브를 만들어 보내 주세요. 게임마다 쇼트리스트 위치가 달라 확인이 필요할 수 있어요.</p></div>';
    var g = state.youthScoutGroup && groups[state.youthScoutGroup] ? state.youthScoutGroup : gs[0];
    var rowsS = scouts.filter(function (s) { return s.group === g; }), rowsY = (y.players || []).filter(function (p) { return p.group === g; }).sort(function (a, b) { return b.ovr - a.ovr; }).slice(0, 6);
    var keys = (SLOT_PARTS[g] || []).slice(0, 5);
    var bestOf = {}; keys.forEach(function (k) { bestOf[k] = Math.max.apply(null, rowsS.concat(rowsY).map(function (r) { return (r.attrs || {})[k] || 0; }).concat([0])); });
    var row = function (r, mine) {
      return '<tr class="' + (mine ? 'mine' : '') + '"' + (mine ? ' data-ynote="' + esc(yKey(r)) + '"' : '') + '><td><span class="player">' + faceHtml(r.id, r.name) + '<span><b>' + esc(r.name) + '</b><small>' + (mine ? '우리 유망주 · ' + esc(yStage(r)[0]) : esc(r.club || '') + (r.nation ? ' · ' + esc(r.nation) : '')) + '</small></span></span></td>'
        + '<td class="r num">' + (r.age || '–') + '</td><td>' + esc((ARCH_KO[r.arch] || [''])[0]) + '</td><td class="r">' + (r.ovr != null ? '<span class="ovr">' + r.ovr + '</span>' : '<span class="muted">스카우트 필요</span>') + '</td>'
        + keys.map(function (k) { var v = (r.attrs || {})[k]; return '<td class="r num' + (v != null && v === bestOf[k] && v > 0 ? ' ybest' : '') + '">' + (v != null ? v : '–') + '</td>'; }).join('') + '</tr>';
    };
    var bestY = rowsY[0], bestS = rowsS.filter(function (s) { return s.ovr != null; }).sort(function (a, b) { return b.ovr - a.ovr; })[0];
    var verdict = bestY && bestS ? (bestY.ovr >= bestS.ovr ? '💡 우리 ' + esc(bestY.name) + '(' + bestY.ovr + ')가 영입 후보 ' + esc(bestS.name) + '(' + bestS.ovr + ')보다 이미 높아요 — 돈 쓰기 전에 기회부터!'
      : bestY.score >= (bestS.ovr || 0) && bestY.age <= 19 ? '💡 지금은 ' + esc(bestS.name) + '가 앞서지만, ' + esc(bestY.name) + '(' + bestY.age + '세)는 성장 여지를 더하면 비슷해요. 단기 임대 영입 + 유망주 육성도 방법이에요.'
      : '💡 ' + esc(bestS.name) + '가 ' + (bestS.ovr - bestY.ovr) + ' 앞서요. 이 자리는 영입이 빠른 길이에요.') : '';
    return '<div class="card yscout"><h3>🔍 스카우트 비교<small>게임 쇼트리스트 ' + scouts.length + '명 · 같은 포지션의 우리 유망주와 한 표에서</small></h3>'
      + '<div class="seg small" id="youthScoutGroup">' + gs.map(function (x) { return '<button type="button" data-ysg="' + x + '" class="' + (x === g ? 'on' : '') + '">' + esc(GROUP_KO[x] || x) + '</button>'; }).join('') + '</div>'
      + (verdict ? '<p class="succ-verdict">' + verdict + '</p>' : '')
      + '<div style="overflow:auto"><table class="ytable"><thead><tr><th>선수</th><th class="r">나이</th><th>타입</th><th class="r">능력</th>' + keys.map(function (k) { return '<th class="r">' + esc(attrKo(k)) + '</th>'; }).join('') + '</tr></thead><tbody>'
      + rowsS.map(function (r) { return row(r, false); }).join('') + rowsY.map(function (r) { return row(r, true); }).join('') + '</tbody></table></div>'
      + '<p class="note">영입 후보 능력치는 스카우트가 본 만큼만 보여요(–는 아직 모르는 값). 칸마다 가장 높은 값이 강조돼요.</p></div>';
  }

  // ── 🏛️ 명예의 전당 ──
  function youthHallTab(d) {
    var y = d.youth, al = (y.alumni || []).slice();
    var left = yTracks(d).filter(function (x) { return x.t.left; }).map(function (x) { return x.t; });
    if (!al.length && !left.length) return '<div class="card"><p class="empty">아직 1군에 데뷔한 유스 출신이 없어요. 첫 졸업생이 나오면 이곳에 이름이 걸려요.</p></div>';
    al.sort(function (a, b) { return b.apps - a.apps; });
    var badges = function (t) { return (t.captain ? '<span class="hb cap">© 주장</span>' : '') + (t.caps || t.intDebut ? '<span class="hb intl">🌍 ' + esc(t.caps || '국가대표') + '</span>' : '') + (t.hattrick ? '<span class="hb ht">⚽x3 해트트릭</span>' : '') + (t.returns ? '<span class="hb back">🔁 복귀</span>' : ''); };
    var hero = al[0];
    var html = hero ? '<div class="card hall-hero"><div class="hh-face">' + faceHtml(hero.id, hero.name, 'face huge') + '</div><div><span class="yh-kick">🏛️ 감독 커리어 · 배출한 유스 1호</span><h2>' + esc(hero.name) + '</h2><p>' + esc(hero.cohort ? 'Class of ' + classOf(hero.cohort) : '') + (hero.debutAge ? ' · ' + hero.debutAge + '세 데뷔' : '') + '</p><div class="hh-stats"><b>' + hero.apps + '</b><span>경기</span><b>' + hero.goals + '</b><span>골</span><b>' + hero.assists + '</b><span>도움</span></div><div>' + badges(hero) + '</div></div></div>' : '';
    html += '<div class="card"><h3>🏛️ 배출한 유스 명예의 전당<small>' + al.length + '명 · Yagobi가 본 1군 기록 합계</small></h3><div style="overflow:auto"><table class="ytable"><thead><tr><th>#</th><th>선수</th><th>기수</th><th class="r">경기</th><th class="r">골</th><th class="r">도움</th><th>지금</th><th>훈장</th></tr></thead><tbody>'
      + al.map(function (t, i) { return '<tr><td class="num">' + (i + 1) + '</td><td><span class="player">' + faceHtml(t.id, t.name) + '<b>' + esc(t.name) + '</b></span></td><td>' + esc(t.cohort ? 'Class of ' + classOf(t.cohort) : '') + '</td><td class="r num">' + t.apps + '</td><td class="r num">' + t.goals + '</td><td class="r num">' + t.assists + '</td><td>' + (t.left ? '떠남 → ' + esc(t.leftTo || '?') + (t.leftFee ? ' <small>(' + esc(t.leftFee) + ')</small>' : '') : t.team === 'loan' ? '임대 중' : '1군') + '</td><td>' + badges(t) + '</td></tr>'; }).join('')
      + '</tbody></table></div></div>';
    if (left.length) html += '<div class="card ylist"><h3>👋 떠난 아이들<small>어디로 갔는지 · 다음에 적으로 만나면 알려 드려요</small></h3>' + left.map(function (t) { return '<div class="yl"><span class="player">' + faceHtml(t.id, t.name) + '<b>' + esc(t.name) + '</b></span><em>' + esc(t.leftTo || '행선지 모름') + (t.leftFee ? ' · ' + esc(t.leftFee) : '') + ' · ' + esc(yWhen(t.left)) + '</em></div>'; }).join('') + '</div>';
    return html;
  }

  // The latest match of our young players (a separate notice from the match result).
  function youthMatchReport(prev, d) {
    if (!prev || !d.youth) return;
    var before = {}; yTracks(prev).forEach(function (x) { if (x.t.last) before[x.t.name] = x.t.last.D + '|' + x.t.last.Minutes; });
    var lines = [];
    yTracks(d).forEach(function (x) {
      var l = x.t.last; if (!l || x.t.left) return;
      if (before[x.t.name] === l.D + '|' + l.Minutes) return;
      if (before[x.t.name] === undefined && l.D !== d.gameDate) return;
      var last = (x.t.name || '').split(' ').slice(-1)[0];
      lines.push(last + ' ' + (l.Games > 1 ? l.Games + '경기 ' : '') + l.Minutes + '분' + (l.Rating ? ' · 평점 ' + num(l.Rating, 1) : '') + (l.Goals ? ' · ' + l.Goals + '골' : '') + (l.Assists ? ' · ' + l.Assists + '도움' : '') + (l.Start ? ' (선발)' : ''));
    });
    if (lines.length) { toast('🌱', '유망주 리포트', lines.slice(0, 4).join('\n') + (lines.length > 4 ? '\n외 ' + (lines.length - 4) + '명' : ''), 'youth'); var t = document.querySelector('#toasts .toast:last-child'); if (t) t.classList.add('ytoast'); }
  }
  function youthLastCard(d) {
    var rows = yTracks(d).filter(function (x) { return x.t.last && !x.t.left; }).sort(function (a, b) { return String(b.t.last.D).localeCompare(String(a.t.last.D)); });
    if (!rows.length) return '';
    var lastDay = rows[0].t.last.D; rows = rows.filter(function (x) { return x.t.last.D === lastDay; });
    return '<div class="card ylist"><h3>🌱 지난 경기 유망주<small>' + ymd(lastDay) + '</small></h3>' + rows.slice(0, 6).map(function (x) { var l = x.t.last; return '<div class="yl"><span class="player">' + faceHtml(x.t.id, x.t.name) + '<b>' + esc(x.t.name) + '</b></span><em>' + l.Minutes + '분' + (l.Rating ? ' · ' + num(l.Rating, 1) : '') + (l.Goals ? ' · ⚽' + l.Goals : '') + (l.Assists ? ' · 🅰' + l.Assists : '') + '</em></div>'; }).join('') + '</div>';
  }

  // ── v5.0: intake day, youth matches, sell-or-keep, rival diary, transfer card ──
  // Players who came in at this season's intake (seen first lately, in a youth team, a real date).
  function intakeNew(d) {
    var y = d.youth || {}, today = d.gameDate;
    return (y.players || []).filter(function (p) {
      var t = p.track || {}; if (!t.joined || t.joined.charAt(0) === '~' || p.firstTeam || p.onLoan) return false;
      return today && addDays(t.joined, 60) >= today && p.age <= 17;
    }).sort(function (a, b) { return a.score - b.score; });
  }
  function intakeKey(d) { return 'yagobi.intakeShown.' + (d.career || d.club || '') + '|' + (d.season || ''); }
  function checkIntake(d, quiet) {
    var list = intakeNew(d); if (list.length < 3) return;
    var seen = null; try { seen = localStorage.getItem(intakeKey(d)); } catch (e) { }
    if (seen) return;
    try { localStorage.setItem(intakeKey(d), '1'); } catch (e) { }
    if (!quiet && !isMini) showIntake(d);
  }
  // The intake day show: an opening screen, cards turned one by one (the best last, with a bigger effect
  // for S and A grades), then the class summary with a name, a first impression and an image to share.
  function showIntake(d) {
    var list = intakeNew(d); if (!list.length) return;
    var st = yStore(d), season = d.season || '', y = d.youth || {};
    var prevClass = ((y.cohorts || []).filter(function (c) { return c.season !== season; }).sort(function (a, b) { return String(b.season).localeCompare(String(a.season)); })[0]) || null;
    var box = document.createElement('div'); box.className = 'intake-ov stage-intro';
    var opened = 0;
    var cards = list.map(function (p, i) {
      var arch = ARCH_KO[p.arch] || ['', ''];
      return '<div class="ik-card g-' + esc(p.grade) + '" data-i="' + i + '"><div class="ik-inner"><div class="ik-back"><span>' + (i + 1) + '</span><i>?</i></div><div class="ik-front"><span class="ik-grade">' + esc(p.grade) + '</span><div class="ik-face">' + youthFace(p) + '</div><b>' + esc(p.name) + '</b><small>' + p.age + '세 · ' + esc(GROUP_KO[p.group] || p.pos || '') + '</small><em>' + esc(arch[0]) + '</em><span class="ik-ovr">' + p.ovr + '</span>'
        + ((p.comps || []).length ? '<p>👀 ' + esc(p.comps[0]) + ' 타입</p>' : '') + '</div></div></div>';
    }).join('');
    var gradeN = function (g) { return list.filter(function (p) { return p.grade === g; }).length; };
    var best = list[list.length - 1];
    var pos = {}; list.forEach(function (p) { var k = { GK: '골키퍼', CB: '수비', FB: '수비', DM: '미드', CM: '미드', AM: '미드', W: '공격', ST: '공격' }[p.group] || '기타'; pos[k] = (pos[k] || 0) + 1; });
    var avg = Math.round(list.reduce(function (a, p) { return a + p.ovr; }, 0) / list.length);
    var verdict = gradeN('S') >= 2 ? ['🌟 역대급 기수', 'gold'] : gradeN('S') === 1 ? ['💎 원석 발견', 'gold'] : gradeN('A') >= 2 ? ['👍 쏠쏠한 기수', 'green'] : gradeN('A') === 1 ? ['🙂 한 명은 건졌다', 'green'] : ['😐 조용한 기수', 'grey'];
    box.innerHTML = '<div class="ik-panel">'
      + '<button type="button" class="cb-x ik-x" aria-label="닫기">✕</button>'
      // 1) the opening
      + '<div class="ik-intro">' + (d.hasCrest ? '<img class="ik-crest" src="/img/crest" alt="" onerror="this.remove()">' : '') + '<span class="ik-kick">🎉 유스 인테이크 데이 · ' + esc(ymd(d.gameDate)) + '</span><h1>Class of ' + esc(classOf(season)) + '</h1>'
      + '<p class="ik-lead">' + esc(d.club || '') + ' 유스에 <b>' + list.length + '명</b>의 새 얼굴이 들어왔어요.</p>'
      + (y.previewTitle || y.previewText ? '<blockquote>📋 유소년 총괄 보고: ' + esc([y.previewTitle, y.previewText].filter(Boolean).join(' — ')) + '</blockquote>' : '')
      + '<button type="button" class="primary ik-start">카드 열어 보기 ▶</button></div>'
      // 2) the cards
      + '<div class="ik-reveal"><div class="ik-top"><span class="ik-kick">Class of ' + esc(classOf(season)) + '</span><b class="ik-count">0 / ' + list.length + ' 공개</b><button type="button" class="ghost" id="ikAll">모두 열기</button></div>'
      + '<p class="ik-tip">카드를 눌러 한 명씩 열어 보세요. 가장 기대되는 선수는 마지막에 있어요.</p><div class="ik-grid">' + cards + '</div>'
      + '<button type="button" class="primary ik-sum-btn" hidden>기수 정리 보기 ▶</button></div>'
      // 3) the summary
      + '<div class="ik-summary"><span class="ik-kick">Class of ' + esc(classOf(season)) + ' 정리</span><h2 class="ik-verdict ' + verdict[1] + '">' + verdict[0] + '</h2>'
      + '<div class="ik-stats"><div><b>' + list.length + '</b><span>입단</span></div><div><b>' + avg + '</b><span>평균 능력</span>' + (prevClass && prevClass.members && prevClass.members.length ? '<em>' + (function () { var pa = Math.round(prevClass.members.reduce(function (a, m) { return a + (m.firstOvr || m.ovr || 0); }, 0) / prevClass.members.length); var df = avg - pa; return '지난 기수 ' + pa + (df ? ' (' + (df > 0 ? '+' : '') + df + ')' : ''); })() + '</em>' : '') + '</div>'
      + '<div><b>' + ['S', 'A', 'B', 'C', 'D'].map(function (g) { var n = gradeN(g); return n ? '<i class="ygrade g-' + g + '">' + g + '</i>' + n : ''; }).join(' ') + '</b><span>등급</span></div>'
      + '<div><b>' + Object.keys(pos).map(function (k) { return k + ' ' + pos[k]; }).join(' · ') + '</b><span>포지션</span></div></div>'
      + (best ? '<div class="ik-best">' + youthFace(best) + '<div><span>⭐ 올해의 원석</span><b>' + esc(best.name) + '</b><em>' + esc(GROUP_KO[best.group] || '') + ' · ' + esc((ARCH_KO[best.arch] || [''])[0]) + ' · ' + esc(best.grade) + '등급' + ((best.comps || []).length ? ' · 크면 ' + esc(best.comps.join(', ')) + ' 타입' : '') + '</em></div></div>' : '')
      + '<div class="ik-form"><label>기수 이름 <input type="text" id="ikName" maxlength="24" placeholder="예: 황금 세대, 92 키즈" value="' + esc(((st.className || {})[season]) || '') + '"></label>'
      + '<label>첫인상 한 줄 <input type="text" id="ikNote" maxlength="60" placeholder="예: 골키퍼 하나는 확실히 건졌다" value="' + esc(((st.classNote || {})[season]) || '') + '"></label></div>'
      + '<div class="ik-actions"><button type="button" class="ghost" id="ikImg">📷 기수 카드 저장</button><button type="button" class="primary" id="ikSave">저장하고 닫기</button></div>'
      + '<p class="note">등급은 지금 보이는 능력치와 나이로만 매겨요(숨겨진 잠재력은 보지 않아요). 유소년 총괄 보고와 코치 리포트도 같이 보세요.</p></div>'
      + '</div>';
    var stage = function (s) { box.className = 'intake-ov stage-' + s; };
    var open = function (c) {
      if (c.classList.contains('open')) return;
      c.classList.add('open'); opened++;
      var g = (c.className.match(/g-([SABCD])/) || [])[1];
      if (g === 'S') { c.classList.add('boom'); playTone('ach'); } else if (g === 'A') { c.classList.add('glow'); playTone('up'); } else playTone('draw');
      box.querySelector('.ik-count').textContent = opened + ' / ' + list.length + ' 공개';
      if (opened === list.length) box.querySelector('.ik-sum-btn').hidden = false;
    };
    var save = function () {
      var s2 = yStore(d); s2.className = s2.className || {}; s2.classNote = s2.classNote || {};
      s2.className[season] = $('ikName').value.trim().slice(0, 24); s2.classNote[season] = $('ikNote').value.trim().slice(0, 60); ySave(d, s2);
      try { diaryAdd(d, { id: 'intake:' + season, kind: 'note', icon: '🎉', title: 'Class of ' + classOf(season) + ' 인테이크 · ' + list.length + '명' + (s2.className[season] ? ' “' + s2.className[season] + '”' : ''), text: (best ? '올해의 원석 ' + best.name + ' (' + best.grade + '등급)' : '') + (s2.classNote[season] ? ' · ' + s2.classNote[season] : '') }); } catch (e) { }
    };
    box.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('.ik-start')) { stage('reveal'); return; }
      var c = t.closest('.ik-card'); if (c) { open(c); return; }
      if (t.closest('#ikAll')) { [].forEach.call(box.querySelectorAll('.ik-card:not(.open)'), function (x, i) { setTimeout(function () { open(x); }, i * 260); }); return; }
      if (t.closest('.ik-sum-btn')) { stage('summary'); return; }
      if (t.closest('#ikImg')) { save(); intakeImage(d, list, best, verdict); return; }
      if (t.closest('#ikSave')) { save(); box.remove(); rerenderYouth(); return; }
      if (t.closest('.ik-x')) box.remove();
    });
    document.body.appendChild(box);
  }
  // The class as one picture for the community.
  function intakeImage(d, list, best, verdict) {
    var st = yStore(d), season = d.season || '', nm = (st.className || {})[season] || '', note = (st.classNote || {})[season] || '';
    var W = 1200, H = 675, c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'), acc = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || '#e8c547';
    var font = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif', gc = { S: '#f4c542', A: '#4ade80', B: '#60a5fa', C: '#a1a1aa', D: '#52525b' };
    var g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0d1117'); g.addColorStop(1, '#22293a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = acc; x.fillRect(0, 0, 12, H);
    x.fillStyle = '#9aa4b2'; x.font = '600 22px ' + font; x.fillText('유스 인테이크 · ' + (d.club || '') + ' · ' + ymd(d.gameDate), 60, 62);
    x.fillStyle = '#fff'; x.font = '900 56px ' + font; x.fillText('Class of ' + classOf(season) + (nm ? '  “' + nm + '”' : ''), 60, 128);
    x.fillStyle = verdict[1] === 'gold' ? '#f4c542' : verdict[1] === 'green' ? '#4ade80' : '#cbd5e1'; x.font = '800 28px ' + font; x.fillText(verdict[0] + (note ? '  ·  ' + note : ''), 60, 172);
    var shown = list.slice().reverse().slice(0, 10);
    shown.forEach(function (p, i) {
      var col = i % 5, row = Math.floor(i / 5), bx = 60 + col * 220, by = 210 + row * 200;
      x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(bx, by, 200, 180);
      x.fillStyle = gc[p.grade] || '#888'; x.fillRect(bx, by, 200, 6);
      x.beginPath(); x.arc(bx + 168, by + 38, 22, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#111'; x.font = '900 24px ' + font; x.textAlign = 'center'; x.fillText(p.grade, bx + 168, by + 47); x.textAlign = 'left';
      x.fillStyle = '#fff'; x.font = '900 34px ' + font; x.fillText(String(p.ovr), bx + 16, by + 52);
      x.font = '800 21px ' + font; x.fillText((p.name || '').slice(0, 14), bx + 16, by + 100);
      x.fillStyle = '#9aa4b2'; x.font = '600 17px ' + font; x.fillText(p.age + '세 · ' + (GROUP_KO[p.group] || ''), bx + 16, by + 128);
      x.fillText(((ARCH_KO[p.arch] || [''])[0]).slice(0, 12), bx + 16, by + 154);
    });
    x.fillStyle = '#6b7685'; x.font = '600 20px ' + font; x.fillText('Yagobi · FM27 시즌 결산 모드 · 등급은 보이는 능력치와 나이 기준', 60, 650);
    c.toBlob(function (blob) {
      if (!blob) return;
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Yagobi_ClassOf' + classOf(season) + '.png';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      toast('📷', '기수 카드를 저장했어요', '다운로드 폴더를 확인해 주세요.', false);
    }, 'image/png');
  }
  // A week before: a reminder that the intake is near.
  function intakeCountdown(prev, d) {
    var y = d.youth; if (!y || y.intakeDays == null || !prev || !prev.youth || prev.youth.intakeDays == null) return;
    [7, 1].forEach(function (n) { if (prev.youth.intakeDays > n && y.intakeDays <= n && y.intakeDays > 0) toast('🌱', '유스 인테이크 ' + (n === 1 ? '내일!' : n + '일 전'), (y.previewTitle || '올해 유스 후보들이 곧 들어와요.'), 'youth'); });
  }
  function intakeCard(d) {
    var list = intakeNew(d); if (!list.length) return '';
    var st = yStore(d), nm = (st.className || {})[d.season || ''];
    return '<div class="card ylist intake-card"><h3>🎉 이번 인테이크 ' + list.length + '명<small>' + (nm ? '“' + esc(nm) + '”' : 'Class of ' + esc(classOf(d.season))) + '</small></h3>'
      + list.slice().reverse().slice(0, 5).map(function (p) { return '<div class="yl" data-ynote="' + esc(yKey(p)) + '"><span class="player">' + youthFace(p) + '<b>' + esc(p.name) + '</b></span><em><span class="ygrade g-' + esc(p.grade) + '">' + esc(p.grade) + '</span></em></div>'; }).join('')
      + '<button type="button" class="link" id="ikReplay">카드 다시 열어 보기 ›</button></div>';
  }

  // ── 🏟️ 유스 경기 ──
  function youthMatchesTab(d) {
    var ms = (d.youth.matches || []);
    if (!ms.length) return '<div class="card"><p class="empty">유스팀 경기 기록을 아직 읽지 못했어요. 유스팀이 경기를 치르면 다음 갱신 때 채워져요. (게임이 유스팀 일정을 주지 않는 리그도 있어요)</p></div>';
    var teams = []; ms.forEach(function (m) { if (teams.indexOf(m.team) < 0) teams.push(m.team); });
    var html = '<div class="ym-teams">' + teams.map(function (t) {
      var g = ms.filter(function (m) { return m.team === t; }), w = g.filter(function (m) { return m.res === 'W'; }).length, dr = g.filter(function (m) { return m.res === 'D'; }).length, l = g.length - w - dr;
      var gf = g.reduce(function (a, m) { return a + m.gf; }, 0), ga = g.reduce(function (a, m) { return a + m.ga; }, 0);
      var comps = {}; g.forEach(function (m) { var c = m.comp || '기타'; (comps[c] = comps[c] || { n: 0, w: 0, d: 0, l: 0, last: m }); comps[c].n++; comps[c][m.res === 'W' ? 'w' : m.res === 'D' ? 'd' : 'l']++; });
      var compRows = Object.keys(comps).map(function (c) { var x = comps[c], cup = /컵|cup|trophy|트로피/i.test(c); return '<div class="mrow"><b>' + (cup ? '🏆 ' : '') + esc(c) + '</b><small>' + x.n + '경기 ' + x.w + '승 ' + x.d + '무 ' + x.l + '패' + (cup && x.last && x.last.stage ? ' · 최근 ' + esc(x.last.stage) : '') + '</small></div>'; }).join('');
      var form = g.slice(0, 5).map(function (m) { return '<b class="fb ' + m.res + '">' + { W: '승', D: '무', L: '패' }[m.res] + '</b>'; }).join('');
      return '<div class="card ym-team"><h3>' + esc(yTeamShort(t)) + '<small>' + g.length + '경기</small></h3><div class="ym-sum"><div><b>' + w + '-' + dr + '-' + l + '</b><span>승-무-패</span></div><div><b>' + gf + ':' + ga + '</b><span>득실</span></div><div><b>' + (g.length ? Math.round(100 * w / g.length) : 0) + '%</b><span>승률</span></div><div class="form">' + form + '</div></div>' + compRows + '</div>';
    }).join('') + '</div>';
    var scorers = (d.youth.players || []).filter(function (p) { return !p.firstTeam && !p.onLoan && (p.goals || p.assists); }).sort(function (a, b) { return (b.goals - a.goals) || (b.assists - a.assists); }).slice(0, 8);
    html += '<div class="cols even"><div class="card"><h3>최근 유스 경기<small>최근 15경기</small></h3>' + ms.slice(0, 15).map(function (m) {
      return '<div class="mrow"><i class="rb ' + m.res + '">' + { W: '승', D: '무', L: '패' }[m.res] + '</i><span>' + md(m.date) + '</span><b>' + esc(yTeamShort(m.team)) + ' ' + (m.home ? 'vs' : '@') + ' ' + esc(m.opp) + '</b><small>' + m.gf + '-' + m.ga + ' · ' + esc(m.comp || '') + '</small></div>'; }).join('') + '</div>'
      + '<div class="card"><h3>유스팀 득점·도움<small>유스팀 선수 시즌 기록</small></h3>' + (scorers.length ? scorers.map(function (p, i) { return '<div class="mrow" data-ynote="' + esc(yKey(p)) + '"><em>' + (i + 1) + '</em>' + youthFace(p) + '<b>' + esc(p.name) + '</b><small>' + p.goals + '골 ' + p.assists + '도움 · ' + p.apps + '경기 · ' + esc(yStage(p)[0]) + '</small></div>'; }).join('') : '<p class="empty">아직 기록이 없어요.</p>') + '</div></div>';
    return html;
  }

  // ── 팔까 키울까? (a guide from what the game shows; not the hidden potential) ──
  function sellOrKeep(d, p) {
    var tr = p.track || {}, pts = 0, why = [];
    var r = succReady(p, null), rate = null;
    var from = tr.joined && tr.joined.charAt(0) !== '~' ? tr.joined : (tr.history && tr.history[0] ? tr.history[0].M + '-01' : null);
    if (p.first != null && from && d.gameDate) { var mo = (Date.parse(d.gameDate) - Date.parse(from)) / (30.4 * 86400000); if (mo >= 2) rate = (p.ovr - p.first) / mo; }
    if (rate != null) { if (rate >= 0.6) { pts += 2; why.push(['+', '성장 속도가 빨라요 (한 달에 약 +' + num(rate, 1) + ')']); } else if (rate <= 0.1) { pts -= 2; why.push(['-', '처음 본 뒤 능력이 거의 그대로예요']); } else why.push(['=', '꾸준히 크고 있어요']); }
    if (p.age <= 18) { pts += 1; why.push(['+', p.age + '세 — 클 시간이 많아요']); } else if (p.age >= 21) { pts -= 1; why.push(['-', p.age + '세 — 남은 성장 시간이 짧아요']); }
    if (p.gap != null) { if (p.gap >= -3) { pts += 2; why.push(['+', '이미 1군 주전 수준에 가까워요 (차이 ' + gapText(p.gap) + ')']); } else if (p.gap <= -12) { pts -= 1; why.push(['-', '1군 수준과 차이가 커요 (' + gapText(p.gap) + ')']); } }
    if (p.firstTeam && (p.share || 0) >= 25) { pts += 1; why.push(['+', '1군 출전 시간 ' + p.share + '% — 이미 전력이에요']); }
    if (p.grade === 'S' || p.grade === 'A') { pts += p.grade === 'S' ? 2 : 1; why.push(['+', p.grade + '등급 (보이는 능력+나이 기준)']); } else if (p.grade === 'D') { pts -= 1; why.push(['-', 'D등급']); }
    if (p.homeGrown && /클럽|club/i.test(p.homeGrown)) why.push(['=', '클럽 육성 선수 — 팔면 홈그로운 쿼터에 영향이 있을 수 있어요']);
    if (p.contract && contractClass(p.contract, d.gameDate)) why.push(['!', '계약이 1년 안에 끝나요 — 키울 거면 재계약부터']);
    if (p.value) why.push(['=', '스카우트 시세: ' + p.value]);
    var verdict = pts >= 3 ? ['키우기', 'keep', '팔지 말고 키우는 쪽을 추천해요.'] : pts >= 1 ? ['조건 보고 결정', 'mid', '좋은 제안(시세 이상)이 오면 고민해 볼 만해요.'] : ['판매 고려', 'sell', '좋은 제안이 오면 파는 것도 방법이에요.'];
    return { verdict: verdict, why: why };
  }
  function sellOrKeepCard(d, p) {
    var x = sellOrKeep(d, p);
    return '<div class="card sok"><h3>🤔 팔까, 키울까?<small>참고용 판단</small></h3><div class="sok-v ' + x.verdict[1] + '"><b>' + x.verdict[0] + '</b><span>' + x.verdict[2] + '</span></div>'
      + '<ul>' + x.why.map(function (w) { return '<li class="w' + ({ '+': 'p', '-': 'm', '!': 'w' }[w[0]] || 'n') + '">' + esc(w[1]) + '</li>'; }).join('') + '</ul>'
      + '<p class="sok-warn">⚠️ 이건 숨겨진 잠재력(포텐셜)을 보고 하는 말이 아니에요. 지금 보이는 능력치, 나이, Yagobi가 지켜본 성장 속도, 출전 시간, 계약만으로 본 단순 추천이에요. 게임 속 코치·스카우트 리포트(잠재력 별)도 꼭 같이 보세요.</p></div>';
  }

  // ── Rival diary: every meeting of the career, kept in this browser ──
  function matchLogKey(d) { return 'yagobi.matchlog.' + (d.career || d.club || ''); }
  function recordMatches(d) {
    var key = matchLogKey(d), log = loadJson(key, []), have = {}, changed = false;
    log.forEach(function (m) { have[m.date + '|' + m.opp] = 1; });
    (d.recent || []).forEach(function (g) {
      if (!g.date || !g.opp || have[g.date + '|' + g.opp]) return;
      log.push({ date: g.date, opp: g.opp, gf: g.gf, ga: g.ga, res: g.res, home: !!g.home, comp: g.comp || '', club: d.club || '', season: d.season || '' }); have[g.date + '|' + g.opp] = 1; changed = true;
    });
    if (changed) { log.sort(function (a, b) { return a.date.localeCompare(b.date); }); if (log.length > 900) log = log.slice(-900); saveJson(key, log); }
    return log;
  }
  function rivalDiaryCard(d) {
    var log = recordMatches(d);
    if (log.length < 4) return '<div class="card rdiary"><h3>📓 라이벌 일지<small>커리어 전체</small></h3><p class="empty">Yagobi가 본 경기가 쌓이면(4경기 이상) 더비, 천적, 단골 먹잇감과의 역대 전적이 여기에 정리돼요. 시즌이 바뀌어도, 클럽을 옮겨도 계속 쌓여요.</p></div>';
    var by = {}; log.forEach(function (m) { (by[m.opp] = by[m.opp] || []).push(m); });
    var derby = d.extras && d.extras.rival && d.extras.rival.team;
    var teams = Object.keys(by);
    var stat = function (t) { var g = by[t] || [], w = 0, dr = 0, l = 0, gf = 0, ga = 0; g.forEach(function (m) { if (m.res === 'W') w++; else if (m.res === 'L') l++; else dr++; gf += m.gf; ga += m.ga; }); return { t: t, g: g, w: w, d: dr, l: l, gf: gf, ga: ga }; };
    var all = teams.map(stat);
    var most = all.slice().sort(function (a, b) { return b.g.length - a.g.length; })[0];
    var nemesis = all.filter(function (x) { return x.g.length >= 2 && x.l > x.w; }).sort(function (a, b) { return (b.l - b.w) - (a.l - a.w); })[0];
    var prey = all.filter(function (x) { return x.g.length >= 2 && x.w > x.l; }).sort(function (a, b) { return (b.w - b.l) - (a.w - a.l); })[0];
    var picks = [];
    if (derby && by[derby]) picks.push(['⚔️ 더비', stat(derby)]);
    if (nemesis && nemesis.t !== derby) picks.push(['😈 천적', nemesis]);
    if (prey && prey.t !== derby) picks.push(['🍖 단골 먹잇감', prey]);
    if (most && most.g.length >= 2 && picks.every(function (p) { return p[1].t !== most.t; })) picks.push(['🔁 가장 많이 만난 팀', most]);
    if (!picks.length) return '';
    var sel = picks.filter(function (p) { return p[1].t === state.rivalPick; })[0] || picks[0], x = sel[1];
    var tot = Math.max(1, x.g.length), next = (d.next || []).filter(function (g) { return g.opp === x.t; })[0];
    var best = x.g.slice().sort(function (a, b) { return (b.gf - b.ga) - (a.gf - a.ga); })[0], worst = x.g.slice().sort(function (a, b) { return (a.gf - a.ga) - (b.gf - b.ga); })[0];
    var streak = 0, sres = null; x.g.slice().reverse().forEach(function (m) { if (sres === null) { sres = m.res; streak = 1; } else if (m.res === sres && streak > 0) streak++; else streak = -Math.abs(streak); });
    streak = Math.abs(streak);
    return '<div class="card rdiary"><h3>📓 라이벌 일지<small>커리어 전체 · Yagobi가 본 경기부터 쌓여요</small></h3>'
      + '<div class="seg small" id="rivalPick">' + picks.map(function (p) { return '<button type="button" data-rival="' + esc(p[1].t) + '" class="' + (p === sel ? 'on' : '') + '">' + p[0] + '</button>'; }).join('') + '</div>'
      + '<div class="rd-head">' + teamLogo(d, x.t, 'tlogo big') + '<div><b>vs ' + esc(x.t) + '</b><span>' + x.g.length + '경기 ' + x.w + '승 ' + x.d + '무 ' + x.l + '패 · ' + x.gf + '득 ' + x.ga + '실</span></div>'
      + (next ? '<em class="rd-next">다음 맞대결 ' + md(next.date) + (d.gameDate ? ' · D-' + Math.max(0, Math.round((Date.parse(next.date) - Date.parse(d.gameDate)) / 86400000)) : '') + '</em>' : '') + '</div>'
      + '<div class="rv-bar"><i class="w" style="width:' + (x.w * 100 / tot) + '%"></i><i class="d" style="width:' + (x.d * 100 / tot) + '%"></i><i class="l" style="width:' + (x.l * 100 / tot) + '%"></i></div>'
      + '<div class="rd-facts">' + (best && best.gf > best.ga ? '<span>🏆 최고의 날: ' + md(best.date) + ' ' + best.gf + '-' + best.ga + '</span>' : '') + (worst && worst.gf < worst.ga ? '<span>💀 악몽: ' + md(worst.date) + ' ' + worst.gf + '-' + worst.ga + '</span>' : '') + (streak >= 2 && sres ? '<span>' + (sres === 'W' ? '🔥 ' + streak + '연승 중' : sres === 'L' ? '🥶 ' + streak + '연패 중' : '🤝 ' + streak + '연속 무') + '</span>' : '') + '</div>'
      + '<div class="rd-games">' + x.g.slice().reverse().slice(0, 8).map(function (m) { return '<div class="mrow"><i class="rb ' + m.res + '">' + { W: '승', D: '무', L: '패' }[m.res] + '</i><span>' + ymd(m.date) + '</span><b>' + (m.home ? '홈' : '원정') + ' ' + m.gf + '-' + m.ga + '</b><small>' + esc(m.comp || '') + (m.club && m.club !== d.club ? ' · ' + esc(m.club) + ' 시절' : '') + '</small></div>'; }).join('') + '</div></div>';
  }
  function derbyWins(d) {
    var derby = d.extras && d.extras.rival && d.extras.rival.team; if (!derby) return 0;
    var g = loadJson(matchLogKey(d), []).filter(function (m) { return m.opp === derby; }), n = 0;
    for (var i = g.length - 1; i >= 0 && g[i].res === 'W'; i--) n++;
    return n;
  }

  // ── Transfer window card (an image to share) ──
  function marketImage(d) {
    var rows = gradeSignings(d), m = d.market || {};
    var W = 1200, H = 675, c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'), acc = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || '#e8c547';
    var font = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
    var g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0d1117'); g.addColorStop(1, '#1b2230'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = acc; x.fillRect(0, 0, 12, H);
    x.fillStyle = '#9aa4b2'; x.font = '600 24px ' + font; x.fillText((d.season || '') + ' · ' + (d.club || ''), 60, 70);
    x.fillStyle = '#fff'; x.font = '900 48px ' + font; x.fillText('이적 시장 결산', 60, 128);
    [['영입 지출', m.paid || '–'], ['판매 수입', m.received || '–'], ['이적 수지', m.net || '–'], ['영입 / 방출', (m.arrivals || []).length + ' / ' + (m.departures || []).length]].forEach(function (b, i) {
      var bx = 60 + i * 275; x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(bx, 160, 255, 100);
      x.fillStyle = '#9aa4b2'; x.font = '600 20px ' + font; x.fillText(b[0], bx + 18, 193); x.fillStyle = '#fff'; x.font = '900 32px ' + font; x.fillText(String(b[1]).slice(0, 14), bx + 18, 238);
    });
    var order = rows.filter(function (r) { return r.key !== 'gone'; }).sort(function (a, b) { return (b.score == null ? -9 : b.score) - (a.score == null ? -9 : a.score); }).slice(0, 8);
    order.forEach(function (r, i) {
      var col = i % 2, row = Math.floor(i / 2), bx = 60 + col * 550, by = 300 + row * 78, gi = gradeInfo[r.key] || ['', '', ''];
      x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(bx, by, 530, 66);
      x.fillStyle = '#fff'; x.font = '800 24px ' + font; x.fillText((gi[0] + ' ' + (r.t.player || '')).slice(0, 26), bx + 16, by + 30);
      x.fillStyle = '#9aa4b2'; x.font = '600 18px ' + font; x.fillText((gi[1] || '') + ' · ' + (r.t.loan ? '임대' : r.t.fee || '자유 이적') + (r.p ? ' · ' + r.p.apps + '경기' + (r.p.rating ? ' 평점 ' + r.p.rating.toFixed(2) : '') : ''), bx + 16, by + 56);
    });
    x.fillStyle = '#6b7685'; x.font = '600 20px ' + font; x.fillText((d.gameDate ? ymd(d.gameDate) + ' 기준 · ' : '') + 'Yagobi · FM27 시즌 결산 모드', 60, 650);
    c.toBlob(function (blob) {
      if (!blob) { toast('⚠️', '이미지를 만들지 못했어요', '잠시 뒤 다시 눌러 주세요.', false); return; }
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Yagobi_이적시장_' + (d.club || '') + '_' + (d.season || '').replace('/', '-') + '.png';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      toast('📷', '이적 시장 결산 카드를 저장했어요', '다운로드 폴더를 확인해 주세요.', false);
    }, 'image/png');
  }
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest || !state.data) return;
    if (t.closest('#ikReplay')) { showIntake(state.data); return; }
    var rv = t.closest('[data-rival]'); if (rv) { state.rivalPick = rv.getAttribute('data-rival'); renderRecords(state.data); return; }
    if (t.closest('#marketCard')) { marketImage(state.data); return; }
  });

  function renderYouth(d) {
    var v = $('view-youth'); if (!v) return;
    var y = d.youth;
    if (!y) { setView(v, '<div class="card"><h3>유소년</h3><p class="empty">유소년 정보를 아직 읽지 못했어요. 게임에서 하루가 지나면 채워져요.</p></div>'); return; }
    var tab = state.youthTab || 'room';
    var head = '<div class="ytabs">' + YTABS.map(function (t) { return '<button type="button" data-ytab="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
    var body = '';
    try {
      body = tab === 'cards' ? youthCardsTab(d) : tab === 'succ' ? youthSuccTab(d) : tab === 'class' ? youthClassTab(d) : tab === 'loan' ? youthLoanTab(d) : tab === 'review' ? youthReviewTab(d) : tab === 'scout' ? youthScoutTab(d) : tab === 'hall' ? youthHallTab(d) : tab === 'games' ? youthMatchesTab(d) : youthRoomTab(d);
    } catch (e) { body = '<div class="card"><p class="empty">이 화면을 그리지 못했어요. 잠시 뒤 다시 시도해요.</p></div>'; if (window.console) console.error('Yagobi youth', e); diagError('유소년 ' + (state.youthTab || ''), e); }
    var typing = document.activeElement && /input|textarea/i.test(document.activeElement.tagName) && v.contains(document.activeElement);
    if (typing) return;
    setView(v, head + body + (state.youthNote ? youthNote(d, state.youthNote) : ''));
  }
  // Young players who already play for the first team (a share of the minutes, ten games or five starts):
  // they are kept apart from the prospects still being developed.
  function yEstablished(p) { return p.firstTeam && !p.onLoan && ((p.share || 0) >= 25 || (p.apps || 0) >= 10 || (p.starts || 0) >= 5); }
  // "레이턴 오리엔트 U21" → "U21".
  function yTeamShort(t) { var d = state.data || {}; if (!t) return t; var x = d.club && t.indexOf(d.club) === 0 ? t.slice(d.club.length).trim() : t; return x || t; }
  function yFind(d, key) { return ((d.youth && d.youth.players) || []).filter(function (p) { return yKey(p) === key; })[0]; }

  // ── 육성실 ──
  function youthRoomTab(d) {
    var y = d.youth, all = y.players || [], st = yStore(d), q = state.youthQ || (state.youthQ = { f: 'all' });
    var regulars = all.filter(yEstablished), list = all.filter(function (p) { return !yEstablished(p); });
    var stars = all.filter(function (p) { return st.star[yKey(p)]; });
    var chance = list.filter(function (p) { return /starter|promote|train|rotation|keep/.test(p.path || ''); });
    var loans = list.filter(function (p) { return p.onLoan; });
    var risers = list.filter(function (p) { return p.first != null && p.ovr - p.first > 0; }).sort(function (a, b) { return (b.ovr - b.first) - (a.ovr - a.first); });
    var expiring = list.filter(function (p) { return p.contract && contractClass(p.contract, d.gameDate); });
    var html = '<div class="yroom-kpis">'
      + ykpi('⭐ 집중 육성', stars.length + '명', stars.length ? '별표한 선수' : '명단에서 ☆를 눌러 추가')
      + ykpi('🔥 1군 영건', regulars.length + '명', '이미 1군에서 뛰는 어린 선수')
      + ykpi('🚀 1군 기회 후보', chance.length + '명', '승격·1군 훈련 추천 (육성 중)')
      + ykpi('✈️ 임대 추적', loans.length + '명', loans.length ? '임대 성적표에서 확인' : '임대 보낸 선수 없음')
      + ykpi('🌱 유스 인테이크', y.intakeDays != null ? (y.intakeDays <= 0 ? '오늘' : 'D-' + y.intakeDays) : '–', y.candidates ? '후보 ' + y.candidates + '명' : '')
      + '</div>';
    var teams = []; list.forEach(function (p) { var s = yStage(p)[0]; if (teams.indexOf(s) < 0 && s !== '1군' && s !== '임대') teams.push(s); });
    teams.sort();
    var seg = [['all', '전체'], ['star', '⭐ 집중']].concat(teams.map(function (t) { return ['t:' + t, t]; })).concat([['first', '1군'], ['loan', '임대']]);
    var shown = list.filter(function (p) {
      if (q.f === 'star') return st.star[yKey(p)]; if (q.f === 'first') return p.firstTeam && !p.onLoan; if (q.f === 'loan') return p.onLoan;
      if (q.f.indexOf('t:') === 0) return yStage(p)[0] === q.f.slice(2); return true;
    }).sort(function (a, b) { return (st.star[yKey(b)] ? 1 : 0) - (st.star[yKey(a)] ? 1 : 0) || b.score - a.score; });
    var rows = shown.map(function (p) {
      var k = yKey(p), sg = yStage(p), path = PATH_KO[p.path] || [p.path || '', 'mid'], grow = p.first != null ? p.ovr - p.first : null;
      return '<tr class="click" data-ynote="' + esc(k) + '"><td><button type="button" class="ystar' + (st.star[k] ? ' on' : '') + '" data-ystar="' + esc(k) + '" title="집중 육성">' + (st.star[k] ? '★' : '☆') + '</button></td>'
        + '<td><span class="player">' + youthFace(p) + '<span><b>' + esc(p.name) + '</b><small>' + p.age + '세 · ' + esc((ARCH_KO[p.arch] || [''])[0]) + '</small></span></span></td>'
        + '<td>' + esc(p.pos || GROUP_KO[p.group] || '') + '</td><td><span class="ybadge s-' + sg[1] + '">' + esc(sg[0]) + '</span></td>'
        + '<td class="r"><span class="ovr-cell"><span class="ovr">' + p.ovr + '</span><em class="up">' + (grow ? '+' + grow : '') + '</em></span></td><td class="c"><span class="ygrade g-' + esc(p.grade) + '">' + esc(p.grade) + '</span></td>'
        + '<td><span class="ynext p-' + path[1] + (st.next[k] ? ' mine' : '') + '">' + esc(st.next[k] || path[0]) + '</span></td></tr>';
    }).join('');
    var hero = stars[0] || list.filter(function (p) { return !p.onLoan; })[0] || list[0] || regulars[0];
    var heroHtml = '';
    if (hero) {
      var goal = yGoal(st, hero), mins = yMinutes(hero), arch = ARCH_KO[hero.arch] || ['', ''];
      heroHtml = '<div class="card yhero"><div class="yh-face">' + faceHtml(hero.id, hero.name, 'face big') + '</div><span class="yh-kick">' + (st.star[yKey(hero)] ? '⭐ 집중 육성' : '이번 시즌 핵심 유망주') + '</span><h2>' + esc(hero.name) + '</h2>'
        + '<p>' + hero.age + '세 · ' + esc(hero.pos || GROUP_KO[hero.group] || '') + ' · ' + esc(arch[0]) + ' · ' + esc(yStage(hero)[0]) + '</p>'
        + (mins != null ? '<div class="yh-goal"><span>시즌 목표 · 1군 공식전 ' + num(goal) + '분</span><b>' + num(mins) + '분 <small>(' + Math.round(100 * mins / goal) + '%)</small></b><i class="pbar"><i style="width:' + Math.min(100, Math.round(100 * mins / goal)) + '%"></i></i></div>'
          : '<div class="yh-goal"><span>지금 자리</span><b>' + esc(yStage(hero)[0]) + (hero.onLoan && hero.loanClub ? ' · ' + esc(hero.loanClub) : '') + '</b></div>')
        + '<button type="button" class="yh-open" data-ynote="' + esc(yKey(hero)) + '">성장 노트 열기 ›</button></div>';
    }
    if (y.previewTitle || y.previewText) html += '<div class="card yintake"><h3>🌱 유스 인테이크 미리보기<small>' + (y.intakeDays != null ? (y.intakeDays <= 0 ? '오늘 들어와요' : y.intakeDays + '일 남음') : '') + '</small></h3>'
      + (y.previewTitle ? '<b>' + esc(y.previewTitle) + '</b>' : '') + (y.previewText ? '<p>' + esc(y.previewText) + '</p>' : '') + (y.previewStatus ? '<em>' + esc(y.previewStatus) + '</em>' : '') + '</div>';
    var regHtml = regulars.length ? '<div class="card yregulars"><h3>🔥 1군 영건<small>어리지만 이미 1군에서 뛰는 선수 · 육성 명단과 따로 봐요</small></h3><div class="yreg-grid">' + regulars.sort(function (a, b) { return (b.mins || 0) - (a.mins || 0); }).map(function (p) {
      return '<div class="yreg" data-ynote="' + esc(yKey(p)) + '">' + youthFace(p) + '<div><b>' + esc(p.name) + '</b><small>' + p.age + '세 · ' + esc(p.pos || GROUP_KO[p.group] || '') + ' · 능력 ' + p.ovr + '</small></div>'
        + '<span><b>' + (p.share || 0) + '%</b><small>출전 비중</small></span><span><b>' + (p.apps || 0) + '</b><small>경기</small></span><span><b>' + (p.goals || 0) + '/' + (p.assists || 0) + '</b><small>골/도움</small></span><span><b>' + (p.rating ? num(p.rating, 2) : '–') + '</b><small>평점</small></span></div>';
    }).join('') + '</div></div>' : '';
    html += regHtml + '<div class="yroom-cols"><div class="card yroster"><h3>육성 중인 유망주 ' + list.length + '명<small>줄을 누르면 성장 노트(다음 결정 적기) · ☆로 집중 육성</small></h3><div class="seg small" id="youthFilter">' + seg.map(function (f) { return '<button type="button" data-f="' + esc(f[0]) + '" class="' + (q.f === f[0] ? 'on' : '') + '">' + esc(f[1]) + '</button>'; }).join('') + '</div>'
      + '<div style="overflow:auto"><table class="ytable"><thead><tr><th></th><th>선수</th><th>포지션</th><th>육성 단계</th><th class="r">능력</th><th class="c">등급</th><th>다음 결정</th></tr></thead><tbody>'
      + (rows || '<tr><td colspan="7" class="empty">조건에 맞는 선수가 없어요.</td></tr>') + '</tbody></table></div></div>'
      + '<div class="stack">' + intakeCard(d) + heroHtml + youthLastCard(d)
      + (risers.length ? '<div class="card ylist"><h3>📈 성장 TOP<small>Yagobi가 처음 본 뒤</small></h3>' + risers.slice(0, 5).map(function (p) { return '<div class="yl" data-ynote="' + esc(yKey(p)) + '"><span class="player">' + youthFace(p) + '<b>' + esc(p.name) + '</b></span><em class="up">+' + (p.ovr - p.first) + '</em></div>'; }).join('') + '</div>' : '')
      + (expiring.length ? '<div class="card ylist warn"><h3>📝 계약 1년 이내<small>재계약 검토</small></h3>' + expiring.slice(0, 5).map(function (p) { return '<div class="yl" data-ynote="' + esc(yKey(p)) + '"><span class="player">' + youthFace(p) + '<b>' + esc(p.name) + '</b></span><em>' + ymd(p.contract) + '</em></div>'; }).join('') + '</div>' : '')
      + '</div></div>';
    return html;
  }
  function ykpi(label, value, sub) { return '<div class="ykpi"><span>' + label + '</span><b>' + value + '</b><em>' + esc(sub || '') + '</em></div>'; }

  // ── 선수 카드 ──
  function youthCardsTab(d) {
    var list = (d.youth.players || []), q = state.youthCards || (state.youthCards = { f: 'all' });
    var shown = list.filter(function (p) { return q.f === 'top' ? p.grade === 'S' || p.grade === 'A' : q.f === 'first' ? p.firstTeam && !p.onLoan : q.f === 'loan' ? p.onLoan : q.f === 'youth' ? !p.firstTeam && !p.onLoan : true; });
    return '<div class="toolbar"><div class="seg" id="youthCardFilter">' + [['all', '전체'], ['top', 'S·A 등급'], ['first', '1군'], ['youth', '유스팀'], ['loan', '임대 중']].map(function (f) { return '<button type="button" data-f="' + f[0] + '" class="' + (q.f === f[0] ? 'on' : '') + '">' + f[1] + '</button>'; }).join('') + '</div>'
      + '<span class="hint">등급·성장 방향은 보이는 능력치와 나이로만 판단해요 (숨겨진 잠재력은 읽지 않아요)</span></div>'
      + (function () {
        if (!shown.length) return '<div class="card"><p class="empty">조건에 맞는 선수가 없어요.</p></div>';
        var card = function (p) { return youthCard(p).replace('<div class="ytile', '<div data-ynote="' + esc(yKey(p)) + '" class="click ytile'); };
        var reg = shown.filter(yEstablished), dev = shown.filter(function (p) { return !yEstablished(p); });
        return (reg.length ? '<h3 class="ysec">🔥 1군 영건 <small>' + reg.length + '명 · 이미 1군에서 뛰는 어린 선수</small></h3><div class="ygrid">' + reg.map(card).join('') + '</div>' : '')
          + (dev.length ? '<h3 class="ysec">🌱 육성 중인 유망주 <small>' + dev.length + '명</small></h3><div class="ygrid">' + dev.map(card).join('') + '</div>' : '');
      })();
  }

  // ── 전술별 후계자 ──
  // Readiness of a prospect for a slot: his level against the starter's, and when he may get there at his pace.
  function succReady(cand, starterOvr) {
    var gap = starterOvr != null ? starterOvr - cand.ovr : null, tr = cand.track || {}, eta = null, rate = null;
    var from = tr.joined && tr.joined.charAt(0) !== '~' ? tr.joined : (tr.history && tr.history[0] && tr.history[0].M ? tr.history[0].M + '-01' : null);
    if (cand.first != null && from && state.data && state.data.gameDate) {
      var months = (Date.parse(state.data.gameDate) - Date.parse(from)) / (30.4 * 86400000);
      if (months >= 2 && cand.ovr > cand.first) rate = (cand.ovr - cand.first) / months;
    }
    if (gap != null && gap > 0 && rate) eta = Math.max(1, Math.round(gap / rate));
    var level = gap == null ? 'none' : gap <= 0 ? 'ready' : gap <= 3 ? 'near' : gap <= 7 ? 'soon' : 'far';
    var pctv = starterOvr ? Math.max(0, Math.min(100, Math.round(100 * cand.ovr / starterOvr))) : null;
    return { gap: gap, eta: eta, rate: rate, level: level, pct: pctv };
  }
  var READY_KO = { ready: ['지금 준비됨', '#22c55e'], near: ['거의 다 왔어요', '#86efac'], soon: ['1~2시즌 더', '#f59e0b'], far: ['아직 멀어요', '#f87171'], none: ['후계자 없음', '#6b7280'] };

  function youthSuccTab(d) {
    var slots = (d.lineup && d.lineup.length ? d.lineup : bestXi(d).map(function (s) { return { name: s.name, id: s.id, pos: s.pos, line: s.line, index: s.index }; }));
    if (!slots.length) return '<div class="card"><p class="empty">선발 라인업 기록이 쌓이면 후계자를 보여 드려요.</p></div>';
    var sel = state.youthSlot != null && slots[state.youthSlot] ? state.youthSlot : slots.findIndex(function (s) { return SLOT_GROUP[(s.pos || '').toUpperCase()] === 'W'; });
    if (sel < 0) sel = slots.length - 1;
    var y = d.youth, lines = {}, squadBy = {};
    (d.squad || []).forEach(function (p) { squadBy[p.name] = p; });
    slots.forEach(function (s, i) { (lines[s.line] = lines[s.line] || []).push({ s: s, i: i }); });
    var starterOf = function (s) { var g = SLOT_GROUP[(s.pos || '').toUpperCase()]; return (y.starters || []).filter(function (x) { return x.name === s.name; })[0] || null; };
    var ovrOf = function (s) { var st = starterOf(s); return st ? st.ovr : (squadBy[s.name] && squadBy[s.name].card) || null; };
    var succOf = function (s) {
      var g = SLOT_GROUP[(s.pos || '').toUpperCase()]; if (!g) return [];
      return (y.players || []).filter(function (p) { return p.group === g && p.name !== s.name; }).sort(function (a, b) { return b.score - a.score; });
    };
    var stats = { ready: 0, near: 0, soon: 0, far: 0, none: 0 };
    var rows = xiLayout(slots.map(function (s, i) { return { s: s, i: i }; }), function (x) { return x.s; }).map(function (row) {
      var ordered = row.map(function (c) { return { s: c.it.s, i: c.it.i, x: c.x, deep: c.deep }; });
      return '<div class="srow xy' + (row.merged ? ' merged' : '') + '">' + ordered.map(function (x) {
        var list = succOf(x.s), code = (x.s.pos || '?').toUpperCase(), so = ovrOf(x.s);
        var best = list.map(function (p) { return succReady(p, so); }).sort(function (a, b) { return (a.gap == null ? 99 : a.gap) - (b.gap == null ? 99 : b.gap); })[0];
        var lv = best ? best.level : 'none'; stats[lv]++;
        var sq = squadBy[x.s.name], old = sq && (sq.age >= 30 || contractClass(sq.contract, d.gameDate));
        var last = (x.s.name || '').split(' ').slice(-1)[0];
        return '<button type="button" class="sdot lv-' + lv + (x.i === sel ? ' on' : '') + (x.deep ? ' deep' : '') + '"' + xiStyle(x) + ' data-yslot="' + x.i + '" title="' + esc(x.s.name || '') + ' · ' + READY_KO[lv][0] + '"><b>' + esc(code) + '</b>' + (list.length ? '<i>' + list.length + '</i>' : '') + (old ? '<u title="주전 나이·계약 주의">!</u>' : '') + '<span class="sname">' + esc(last) + '</span></button>';
      }).join('') + '</div>';
    }).join('');
    var legend = '<div class="slegend">' + ['ready', 'near', 'soon', 'far', 'none'].map(function (k) { return '<span><i style="background:' + READY_KO[k][1] + '"></i>' + READY_KO[k][0] + ' ' + stats[k] + '</span>'; }).join('') + '<span><u>!</u> 주전 30세+ 또는 계약 1년 이내</span></div>';

    var s = slots[sel], code = (s.pos || '').toUpperCase(), g = SLOT_GROUP[code], succ = succOf(s), so = ovrOf(s), starter = starterOf(s), sq = squadBy[s.name];
    var pickKey = state.youthSuccPick && state.youthSuccPick.slot === sel ? state.youthSuccPick.key : null;
    var cand = succ.filter(function (p) { return yKey(p) === pickKey; })[0] || succ[0];
    var right = '<div class="succ-side"><h3 class="succ-title">' + esc(SLOT_KO[code] || code) + ' · ' + esc(code) + '</h3>';
    var warn = [];
    if (sq && sq.age >= 30) warn.push(sq.age + '세 — 세대교체를 준비할 나이');
    if (sq && contractClass(sq.contract, d.gameDate)) warn.push('계약 ' + ymd(sq.contract) + ' 만료');
    right += '<div class="succ-card main"><div class="sc-face">' + faceHtml(s.id, s.name, 'face big') + '</div><div><span class="ybadge s-first">1군 주전</span><b>' + esc(s.name || '–') + '</b><em>' + (sq ? sq.age + '세 · ' : '') + (so != null ? '능력 ' + so : '') + (sq && sq.rating ? ' · 평점 ' + num(sq.rating, 2) : '') + '</em>'
      + (warn.length ? '<div class="succ-warn">⚠️ ' + warn.map(esc).join(' · ') + '</div>' : '') + '</div></div>';
    if (cand) {
      // Every candidate as a row: readiness bar, gap, and when he may be ready at his pace.
      right += '<div class="succ-list">' + succ.slice(0, 4).map(function (p) {
        var r = succReady(p, so), on = p === cand;
        return '<button type="button" class="succ-row' + (on ? ' on' : '') + '" data-ysucc="' + esc(yKey(p)) + '" data-yslotn="' + sel + '"><span class="player">' + youthFace(p) + '<span><b>' + esc(p.name) + '</b><small>' + p.age + '세 · ' + esc(yStage(p)[0]) + ' · ' + esc((ARCH_KO[p.arch] || [''])[0]) + ' · ' + esc(p.grade) + '등급</small></span></span>'
          + '<span class="sr-bar"><i style="width:' + (r.pct != null ? r.pct : 0) + '%;background:' + READY_KO[r.level][1] + '"></i></span>'
          + '<span class="sr-txt"><b style="color:' + READY_KO[r.level][1] + '">' + READY_KO[r.level][0] + '</b><small>' + (r.gap == null ? '' : r.gap <= 0 ? '주전보다 ' + (-r.gap) + ' 높음' : '주전과 ' + r.gap + ' 차이') + (r.eta ? ' · 이 속도면 약 ' + r.eta + '개월' : '') + '</small></span></button>';
      }).join('') + '</div>';
      var have = (starter && starter.attrs) || cand.attrs || {};
      var want = (SLOT_PARTS[code] || ARCH_PARTS[cand.arch] || SLOT_PARTS[g] || []).concat(Object.keys(have));
      var keys = want.filter(function (k, i) { return want.indexOf(k) === i && (have[k] != null || (cand.attrs || {})[k] != null); }).slice(0, 6);
      var A = function (k) { return starter && starter.attrs ? starter.attrs[k] : null; }, B = function (k) { return cand.attrs ? cand.attrs[k] : null; };
      var hist = (cand.track && cand.track.history) || [], h0 = hist.length ? hist[0].A || {} : {};
      var diffs = keys.map(function (k) { return A(k) != null && B(k) != null ? A(k) - B(k) : null; }).filter(function (x) { return x != null; });
      var close = diffs.filter(function (x) { return x <= 1; }).length, far = diffs.filter(function (x) { return x >= 3; }).length;
      var cmpRows = keys.map(function (k) {
        var a = A(k), b = B(k), grew = b != null && h0[k] != null ? b - h0[k] : null, w = a ? Math.min(100, Math.round(100 * (b || 0) / Math.max(a, b || 0, 1))) : 0;
        return '<tr><td>' + esc(attrKo(k)) + '</td><td class="r num">' + (a != null ? a : '–') + '</td><td class="sc-barcell"><span class="sc-bar"><i style="width:' + w + '%" class="' + (b != null && a != null ? (b >= a ? 'up' : a - b <= 2 ? 'close' : 'down') : '') + '"></i></span></td><td class="r num ' + (b != null && a != null ? (b >= a ? 'up' : a - b <= 2 ? 'close' : 'down') : '') + '">' + (b != null ? b : '–') + (grew > 0 ? '<small class="up"> ↑' + grew + '</small>' : '') + '</td></tr>';
      }).join('');
      var nm = (cand.name || '').split(' ').slice(-1)[0];
      if (!(starter && starter.attrs)) cmpRows = keys.map(function (k) { var b = B(k), grew = b != null && h0[k] != null ? b - h0[k] : null; return '<tr><td>' + esc(attrKo(k)) + '</td><td class="r num muted">?</td><td></td><td class="r num">' + (b != null ? b : '–') + (grew > 0 ? '<small class="up"> ↑' + grew + '</small>' : '') + '</td></tr>'; }).join('');
      if (cmpRows) right += '<table class="succ-cmp"><thead><tr><th>' + esc(code) + ' 핵심 능력치</th><th class="r">주전</th><th></th><th class="r">' + esc(nm) + ' <small>(↑처음 본 뒤)</small></th></tr></thead><tbody>' + cmpRows + '</tbody></table>';
      var farK = keys.filter(function (k) { return A(k) != null && B(k) != null && A(k) - B(k) >= 3; }).map(attrKo);
      var closeK = keys.filter(function (k) { return A(k) != null && B(k) != null && A(k) - B(k) <= 1; }).map(attrKo);
      if (diffs.length) {
        var verdict = far === 0 ? '이 자리 핵심 능력치가 주전과 거의 같아요 — 선발 경쟁을 붙여 볼 때예요.'
          : close >= 2 ? closeK.join('·') + '는 주전과 1 차이 이내지만 ' + farK.join('·') + '는 3 이상 차이예요. 컵 경기 후반에 장점 위주 역할부터 맡겨 볼 만해요.'
          : farK.join('·') + ' 차이가 커요(3 이상). 지금은 유스·임대에서 키울 때예요.';
        right += '<p class="succ-verdict">💡 ' + esc(nm) + ': ' + esc(verdict) + (farK.length ? ' 훈련은 <b>' + esc(farK.slice(0, 2).join('·')) + '</b> 위주로.' : '') + '</p>';
      }
      var nextText = succNext(cand);
      if (far > 0 && /starter|keep/.test(cand.path || '')) nextText = '컵·로테이션 경기 선발로 ' + (farK[0] || '부족한 능력치') + ' 보완 여부 확인';
      right += '<div class="succ-next"><span>다음 기회</span><b>' + esc(nextText) + '</b></div>'
        + '<div class="succ-more"><button type="button" class="link" data-ynote="' + esc(yKey(cand)) + '">' + esc(cand.name) + ' 성장 노트 열기 ›</button></div>';
    } else right += '<div class="card"><p class="empty">이 자리에 키우고 있는 유망주가 없어요. 🔍 스카우트 비교에서 영입 후보를 보거나, 다음 인테이크를 기다려 보세요.</p></div>';
    right += '</div>';
    return '<div class="card"><h3>🧩 전술별 후계자<small>' + esc(d.formation || '') + ' · 자리를 누르면 주전과 후계자를 비교해요 · 색: 후계자 준비도 · 숫자: 후보 수</small></h3><div class="succ-wrap"><div><div class="spitch"><i class="pl-half"></i><i class="pl-circle"></i>' + rows + '</div>' + legend + '</div>' + right + '</div></div>';
  }
  function succNext(p) {
    if (p.onLoan) return p.reason === 'loangood' ? '임대 복귀 후 1군 경쟁 투입 검토' : '임대지에서 꾸준히 출전시키기';
    return { starter: '바로 선발 경쟁 — 리그 경기 선발 기회 주기', keep: '지금처럼 꾸준히 출전', promote: '1군으로 올려 컵 경기부터 기회 주기', train: '1군 훈련 합류 + 컵 경기 후반 교체 투입 검토',
      rotation: '컵 경기·로테이션 경기에 선발 기회', loan: '출전 많은 팀으로 임대 보내기', youth: '유스팀 주전으로 매주 뛰게 하기', develop: '유스팀에서 꾸준히 출전하며 성장', release: '성장 속도를 보고 정리 검토' }[p.path] || '지켜보기';
  }

  // ── 입단 동기 ──
  function youthClassTab(d) {
    var cs = (d.youth.cohorts || []).slice().sort(function (a, b) { return String(a.season).localeCompare(String(b.season)); });
    if (!cs.length) return '<div class="card"><p class="empty">유스 기수 기록은 Yagobi가 유스팀 선수(17세 이하)를 처음 본 시즌부터 쌓여요. 다음 인테이크 뒤에 첫 기수가 생겨요.</p></div>';
    var sel = cs.filter(function (c) { return c.season === state.youthClass; })[0] || cs[cs.length - 1];
    var members = sel.members || [];
    var events = [];
    members.forEach(function (m) {
      var last = (m.name || '').split(' ').slice(-1)[0];
      if (m.joined && m.joined.charAt(0) !== '~') events.push([m.joined, last + ' 합류']);
      (m.teams || []).forEach(function (t) { if (t.D) events.push([t.D, last + ' ' + (t.T === 'first' ? '1군 합류' : t.T === 'loan' ? '임대 출발' : teamKo(t.T) + ' 합류')]); });
      if (m.firstApp) events.push([m.firstApp, last + ' 1군 데뷔' + (m.firstApp.charAt(0) === '~' ? '' : '')]);
      if (m.firstGoal) events.push([m.firstGoal, last + ' 1군 첫 골']);
    });
    events = events.filter(function (e) { return e[0]; }).sort(function (a, b) { return a[0].replace('~', '').localeCompare(b[0].replace('~', '')); });
    var seen = {}; events = events.filter(function (e) { var k = e[0] + e[1]; if (seen[k]) return false; seen[k] = 1; return true; }).slice(-8);
    var cards = members.map(function (m) {
      var p = yFind(d, m.id != null ? 'id:' + m.id : 'name:' + m.name), stage = p ? yStage(p)[0] : teamKo(m.team) || '떠남';
      var mk = m.id != null ? 'id:' + m.id : 'name:' + m.name, photo = yPhoto(mk, m.id), st2 = yStore(d);
      return '<div class="ccard' + (p ? '' : ' gone') + '"><div class="cc-face"' + (p ? ' data-ynote="' + esc(yKey(p)) + '"' : '') + '>' + (photo ? '<img class="face big" src="' + photo + '" alt=""><span class="cc-then">입단 당시</span>' : faceHtml(m.id, m.name, 'face big')) + '</div><b>' + esc(m.name) + '</b><span>' + esc(m.group ? (GROUP_KO[m.group] || m.group) : '') + ' / ' + esc(stage) + '</span>'
        + (m.ovr != null ? '<em>능력 ' + (m.firstOvr != null ? m.firstOvr + ' → ' : '') + m.ovr + (m.firstOvr != null && m.ovr > m.firstOvr ? ' <i class="up">+' + (m.ovr - m.firstOvr) + '</i>' : '') + '</em>' : '')
        + '<input class="cc-line" type="text" maxlength="40" data-yline="' + esc(mk) + '" placeholder="한 줄 평 남기기" value="' + esc(st2.line[mk] || '') + '"></div>';
    }).join('');
    setTimeout(function () { members.forEach(function (m) { if (m.id != null) yCapture('id:' + m.id, m.id); }); }, 50);
    var firstDebut = members.filter(function (m) { return m.firstApp; }).sort(function (a, b) { return a.firstApp.replace('~', '').localeCompare(b.firstApp.replace('~', '')); })[0];
    var bestNow = members.filter(function (m) { return m.ovr != null; }).sort(function (a, b) { return b.ovr - a.ovr; })[0];
    var facts = (firstDebut ? '<span>🥇 가장 먼저 데뷔: <b>' + esc(firstDebut.name) + '</b> (' + esc(yWhen(firstDebut.firstApp)) + ')</span>' : '') + (bestNow ? '<span>👑 지금 최고: <b>' + esc(bestNow.name) + '</b> (능력 ' + bestNow.ovr + ')</span>' : '');
    var golden = (sel.debuts || 0) >= 3;
    return '<div class="card yclass' + (golden ? ' golden' : '') + '"><div class="yt-head"><div><h3>🎓 Class of ' + esc(classOf(sel.season)) + (golden ? ' <span class="classof">🏆 황금 세대</span>' : '') + '</h3><p>' + esc(sel.season) + (sel.guess ? ' (추정)' : '') + ' 기수 · 추적 선수 ' + sel.count + '명 · 지금 1군 ' + sel.inFirstTeam + '명 · 1군 데뷔 ' + sel.debuts + '명</p></div>'
      + '<div class="seg small" id="youthClass">' + cs.map(function (c) { return '<button type="button" data-yclass="' + esc(c.season) + '" class="' + (c === sel ? 'on' : '') + '">' + ((c.debuts || 0) >= 3 ? '🏆 ' : '') + 'Class of ' + esc(classOf(c.season)) + '</button>'; }).join('') + '</div></div>'
      + (facts ? '<div class="yt-facts">' + facts + '</div>' : '') + '<div class="ccards">' + (cards || '<p class="empty">선수 정보가 없어요.</p>') + '</div>'
      + (sel.guess ? '<p class="note">ℹ️ 이 기수는 Yagobi를 처음 켰을 때 이미 유스팀에 있던 선수들이라, 나이로 입단 시즌을 추정했어요(16세 = 그 시즌 입단). 앞으로 들어오는 인테이크는 실제 입단 시즌으로 기록돼요.</p>' : '')
      + '<h4 class="yt-sub">이 기수의 발자취</h4>' + (events.length ? '<div class="ytl">' + events.map(function (e) { return '<div class="ytl-e"><i></i><b>' + esc(yWhen(e[0])) + '</b><span>' + esc(e[1]) + '</span></div>'; }).join('') + '</div>'
        : '<p class="yr-msnote">U21 합류, 1군 데뷔, 임대, 첫 골 같은 이동과 순간이 생기면 여기에 시간순으로 쌓여요. 기록은 시즌이 바뀌어도 계속 남아요.</p>')
      + '</div>' + cohortTable(cs);
  }
  function cohortTable(cs) {
    return '<div class="card ycohort"><h3>기수별 성장 기록<small>키우는 맛</small></h3><div style="overflow:auto"><table><thead><tr><th>기수</th><th class="r">인원</th><th class="r">지금 1군</th><th class="r">1군 데뷔</th><th>최고 유망주</th><th class="r">평균 성장</th></tr></thead><tbody>'
      + cs.map(function (c) { return '<tr><td>' + ((c.debuts || 0) >= 3 ? '🏆 ' : '') + 'Class of ' + esc(classOf(c.season)) + ' <small class="muted">' + esc(c.season) + '</small></td><td class="r num">' + c.count + '</td><td class="r num">' + c.inFirstTeam + '</td><td class="r num">' + c.debuts + '</td><td>' + esc(c.best || '') + (c.bestOvr ? ' <span class="ovr sm">' + c.bestOvr + '</span>' : '') + '</td><td class="r num ' + (c.growth > 0 ? 'up' : '') + '">' + (c.growth > 0 ? '+' : '') + c.growth + '</td></tr>'; }).join('')
      + '</tbody></table></div></div>';
  }

  // ── 임대 성적표 ──
  function youthLoanTab(d) {
    var loans = (d.youth.players || []).filter(function (p) { return p.onLoan; }), st = yStore(d);
    if (!loans.length) return '<div class="card"><p class="empty">지금 임대 가 있는 유망주가 없어요. 선수 카드에서 \'임대 추천\'이 뜬 선수를 임대 보내면 여기서 따라가요.</p></div>';
    var sel = loans.filter(function (p) { return yKey(p) === state.youthLoan; })[0] || loans[0];
    // All loans in one table (sorted by worry: no games or a poor rating first); the chosen one in detail below.
    var roleOf = function (p) { var a = p.loanApps || 0; return a >= 10 ? '주전급' : a >= 4 ? '로테이션' : '벤치'; };
    var worry = function (p) { return !(p.loanApps > 0) ? 0 : p.loanRating && p.loanRating < 6.6 ? 1 : p.loanRating >= 7 ? 3 : 2; };
    var decKo = { keep: '임대 유지', check: '재점검', 'return': '복귀 검토' };
    var pick = loans.length > 1 ? '<div class="card yloans"><h3>✈️ 임대 간 유망주 ' + loans.length + '명<small>줄을 누르면 아래에 자세히 · 걱정되는 선수부터</small></h3><div style="overflow:auto"><table class="ytable"><thead><tr><th>선수</th><th>임대 구단</th><th class="r">경기</th><th class="r">골/도움</th><th class="r">평점</th><th>기대 → 지금</th><th>감독 판단</th><th>다음 점검</th></tr></thead><tbody>'
      + loans.slice().sort(function (a, b) { return worry(a) - worry(b); }).map(function (p) {
        var k = yKey(p), w = st.why[k] || {}, dc = st.loan[k] || {}, lg = (p.track && p.track.loans) || [], last = lg[lg.length - 1] || {};
        var flag = worry(p) === 0 ? '<span class="lflag bad">출전 없음</span>' : worry(p) === 1 ? '<span class="lflag warn">고전</span>' : worry(p) === 3 ? '<span class="lflag good">활약</span>' : '';
        return '<tr class="click' + (p === sel ? ' sel' : '') + '" data-yloan="' + esc(k) + '"><td><span class="player">' + youthFace(p) + '<span><b>' + esc(p.name) + '</b><small>' + p.age + '세 · ' + esc(GROUP_KO[p.group] || '') + '</small></span></span> ' + flag + '</td>'
          + '<td>' + esc(p.loanClub || '') + '</td><td class="r num">' + (p.loanApps || 0) + '</td><td class="r num">' + (last.Goals || 0) + ' / ' + (last.Assists || 0) + '</td><td class="r num">' + (p.loanRating ? num(p.loanRating, 2) : '–') + '</td>'
          + '<td>' + esc(w.role || '미정') + ' → ' + roleOf(p) + '</td><td>' + esc(decKo[dc.c] || '–') + '</td><td>' + (dc.d ? md(addDays(dc.d, 14)) : '–') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>' : '';
    var tr = sel.track || {}, log = tr.loans || [], dec = st.loan[yKey(sel)] || {};
    var checks = [], prevApps = 0;
    log.forEach(function (l) { if (l.Club !== sel.loanClub && sel.loanClub) return; var a = l.Apps || 0; checks.push({ d: l.D, apps: a, delta: checks.length ? a - prevApps : null, rating: l.Rating, goals: l.Goals || 0, assists: l.Assists || 0 }); prevApps = a; });
    checks = checks.slice(-4);
    var hist = tr.history || [], growth = null;
    if (hist.length >= 2) { var f = hist[0].A || {}, l2 = hist[hist.length - 1].A || {}; growth = Object.keys(l2).reduce(function (t, k) { return t + (f[k] != null ? l2[k] - f[k] : 0); }, 0); }
    var r = sel.loanRating, apps = sel.loanApps || 0;
    var reasons = [];
    reasons.push(apps ? '임대지 ' + apps + '경기 출전' + (r ? ', 평균 평점 ' + num(r, 2) + (r >= 7 ? ' — 기대 이상으로 잘하고 있어요' : r < 6.6 ? ' — 고전 중이에요' : ' — 무난해요') : '') : '아직 임대지 출전 기록이 없어요 — 출전 약속이 지켜지는지 확인이 필요해요');
    if (checks.length >= 2) { var lastDelta = checks[checks.length - 1].delta; reasons.push('최근 점검 사이 ' + lastDelta + '경기 더 뛰었어요' + (lastDelta === 0 ? ' — 출전이 멈췄어요' : '')); }
    if (growth != null) reasons.push('핵심 능력치 합계 ' + (growth > 0 ? '+' : '') + growth + ' (처음 본 뒤)');
    var auto = !apps || (r && r < 6.6) ? 'check' : r >= 7 && apps >= 10 ? 'return' : 'keep';
    var choice = dec.c || auto;
    var next = dec.d ? addDays(dec.d, 14) : d.gameDate ? addDays(d.gameDate, 14) : '';
    var role = apps >= 10 ? '주전급' : apps >= 4 ? '로테이션' : '벤치';
    var why = st.why[yKey(sel)] || {}, roles = ['주전', '로테이션', '백업'];
    var met = why.role ? (why.role === '주전' ? role === '주전급' : why.role === '로테이션' ? role !== '벤치' : true) : null;
    if (why.role) reasons.unshift('기대 역할 \'' + why.role + '\' → 지금은 ' + role + (met ? ' (기대대로)' : ' (기대에 못 미침)'));
    var clubs = {}; (log || []).forEach(function (l) { clubs[l.Club] = l; });
    var past = Object.keys(clubs).filter(function (c) { return c !== sel.loanClub; });
    return pick + '<div class="card yloan"><div class="yl-photo">' + faceHtml(sel.id, sel.name, 'face huge') + '</div><div class="yl-main"><h2>' + esc(sel.name) + '</h2><p>' + sel.age + '세 · ' + esc(GROUP_KO[sel.group] || sel.pos || '') + ' · ' + esc(sel.loanClub || '') + '</p>'
      + '<div class="yl-why-set" data-ykey="' + esc(yKey(sel)) + '"><label>보낸 이유 <input type="text" maxlength="60" data-ywhy="reason" value="' + esc(why.reason || '') + '" placeholder="예: 주전 경험을 쌓으려고"></label>'
      + '<label>기대 역할 ' + roles.map(function (x) { return '<button type="button" data-ywhyrole="' + x + '" class="' + (why.role === x ? 'on' : '') + '">' + x + '</button>'; }).join('') + '</label></div>'
      + '<div class="yl-kpis"><div><span>기대 역할</span><b class="' + (met === false ? 'down' : met ? 'up' : '') + '">' + esc(why.role || '미정') + '</b></div><div><span>지금 역할 (출전 기준)</span><b>' + role + '</b></div><div><span>임대지 기록</span><b>' + apps + '경기 ' + (log.length ? (log[log.length - 1].Goals || 0) + '골 ' + (log[log.length - 1].Assists || 0) + '도움' : '') + '</b></div><div><span>평균 평점</span><b>' + (r ? num(r, 2) : '–') + '</b></div></div>'
      + (checks.length ? '<h4>점검별 출전 기록<small>Yagobi가 볼 때마다 기록</small></h4><div class="yl-checks">' + checks.map(function (c) { return '<div><span>' + ymd(c.d) + '</span><b>' + c.apps + '경기</b><em class="' + (c.delta == null ? '' : c.delta > 0 ? 'up' : 'down') + '">' + (c.delta == null ? '첫 기록' : c.delta > 0 ? '+' + c.delta : '변화 없음') + '</em><i class="pbar"><i style="width:' + Math.min(100, c.apps * 4) + '%"></i></i></div>'; }).join('') + '</div>' : '')
      + '<h4>감독 판단</h4><div class="yl-dec" data-ykey="' + esc(yKey(sel)) + '">' + [['keep', '임대 유지'], ['check', '출전 상황 재점검'], ['return', '복귀 검토']].map(function (o) { return '<button type="button" data-ydec="' + o[0] + '" class="' + (choice === o[0] ? 'on' : '') + '">' + (choice === o[0] ? '◉ ' : '○ ') + o[1] + '</button>'; }).join('') + (dec.c ? '' : '<small>Yagobi 추천 (누르면 저장)</small>') + '</div>'
      + '<div class="yl-why"><span>판단 근거</span><ul>' + reasons.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><div class="yl-nextchk"><span>다음 점검</span><b>' + (next ? md(next) : '–') + '</b></div></div>'
      + (past.length ? '<h4>예전 임대 구단</h4><div class="yl-past">' + past.map(function (c) { var l = clubs[c]; return '<span><b>' + esc(c) + '</b> ' + (l.Apps || 0) + '경기 ' + (l.Goals || 0) + '골' + (l.Rating ? ' · 평점 ' + num(l.Rating, 2) : '') + '</span>'; }).join('') + '</div>' : '')
      + '<p class="note">게임은 임대지 경기별 출전 시간을 따로 알려 주지 않아서, Yagobi가 볼 때마다 출전 수를 기록해 변화를 보여 줘요. 실제 임대 조건(기대 역할)은 게임의 선수 화면에서 확인하세요.</p></div></div>';
  }

  // ── 아카데미 시즌 결산 ──
  function youthReviewTab(d) {
    var list = (d.youth.players || []).filter(function (p) { return p.firstTeam && !p.onLoan; }), st = yStore(d);
    if (!list.length) return '<div class="card"><p class="empty">이번 시즌 1군에서 뛴 21세 이하 선수가 아직 없어요. 1군 데뷔를 시키면 여기에 아카데미 결산 카드가 생겨요.</p></div>';
    list.sort(function (a, b) { return (b.mins || 0) - (a.mins || 0); });
    var sel = list.filter(function (p) { return yKey(p) === state.youthReview; })[0] || list[0];
    var tr = sel.track || {}, goal = yGoal(st, sel), mins = sel.mins || 0, rate = Math.round(100 * mins / goal);
    var debut = tr.debut === d.season || (tr.firstApp && tr.firstApp.indexOf(String(d.season)) >= 0);
    var ms = [['📅', '첫 출전', tr.firstApp], ['👕', '첫 선발', tr.firstStart], ['⚽', '첫 골', tr.firstGoal], ['🤝', '첫 도움', tr.firstAssist]].filter(function (m) { return m[2]; });
    var maxMin = Math.max.apply(null, list.map(function (p) { return p.mins || 0; }).concat([1]));
    var pick = '<div class="card yr-list"><h3>1군에서 뛴 유망주<small>출전 시간 순</small></h3>' + list.slice(0, 12).map(function (p) {
      var g = yGoal(st, p), done = (p.mins || 0) >= g;
      return '<button type="button" class="yr-li' + (p === sel ? ' on' : '') + '" data-yreview="' + esc(yKey(p)) + '"><span class="player">' + youthFace(p) + '<span><b>' + esc(p.name) + '</b><small>' + p.age + '세 · ' + esc(GROUP_KO[p.group] || '') + (p.track && p.track.debut === d.season ? ' · 데뷔 시즌' : '') + '</small></span></span>'
        + '<span class="yr-bar"><i style="width:' + Math.round(100 * (p.mins || 0) / maxMin) + '%"></i></span><em class="' + (done ? 'up' : '') + '">' + num(p.mins || 0) + '분' + (done ? ' ✓' : '') + '</em></button>';
    }).join('') + '</div>';
    return '<div class="yr-cols">' + pick + '<div class="card yreview"><div class="yr-top"><div><span class="yr-kick">' + esc(d.season || '') + ' · ' + esc(d.club || '') + '</span><h3 class="yr-title">아카데미 시즌 결산</h3>'
      + '<h2>' + esc(sel.name) + '</h2>' + (debut ? '<span class="yr-tag">1군 데뷔 시즌</span>' : '<span class="yr-tag alt">' + sel.age + '세 · ' + esc(GROUP_KO[sel.group] || '') + '</span>') + '<div class="yr-min">공식전 <b>' + num(mins) + '분</b></div></div>'
      + '<div class="yr-face">' + faceHtml(sel.id, sel.name, 'face huge') + '</div></div>'
      + (ms.length ? '<div class="yr-ms">' + ms.map(function (m) { return '<div><i>' + m[0] + '</i><b>' + esc(yWhen(m[2])) + '</b><span>' + m[1] + '</span></div>'; }).join('') + '</div>' : '<p class="yr-msnote">📅 첫 출전·첫 선발·첫 골·첫 도움 날짜는 Yagobi가 켜져 있을 때 생긴 순간부터 여기에 쌓여요.</p>')
      + '<div class="yr-goal"><div><span>목표</span><b>' + num(goal) + '분</b><button type="button" class="link" data-ygoal="' + esc(yKey(sel)) + '">목표 바꾸기</button></div><div><span>실제</span><b>' + num(mins) + '분</b></div><div><span>달성률</span><b class="' + (rate >= 100 ? 'up' : '') + '">' + rate + '%</b></div>'
      + '<button type="button" class="primary" data-yrcard="' + esc(yKey(sel)) + '">⬇ 결산 카드 저장</button></div>'
      + '<div class="yr-stats">' + [['경기', sel.apps],  ['골', sel.goals], ['도움', sel.assists], ['평점', sel.rating ? rtText(sel.rating) : '–'], ['능력', sel.ovr + (sel.first != null && sel.ovr > sel.first ? ' (+' + (sel.ovr - sel.first) + ')' : '')]].concat(sel.starts != null ? [['선발', sel.starts]] : []).map(function (x) { return '<div><span>' + x[0] + '</span><b>' + x[1] + '</b></div>'; }).join('') + '</div></div></div>';
  }
  function youthReviewImage(d, p) {
    var st = yStore(d), tr = p.track || {}, goal = yGoal(st, p), mins = p.mins || 0;
    var W = 1200, H = 675, c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'), acc = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || '#e8c547';
    var font = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
    function draw(face) {
      var g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0d1117'); g.addColorStop(1, '#1b2230'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = acc; x.globalAlpha = 0.18; x.beginPath(); x.arc(W - 200, 200, 330, 0, Math.PI * 2); x.fill(); x.globalAlpha = 1; x.fillRect(0, 0, 12, H);
      if (face) { try { x.drawImage(face, W - 400, 60, 300, 300); } catch (e) { } }
      x.fillStyle = '#9aa4b2'; x.font = '600 24px ' + font; x.fillText((d.season || '') + ' · ' + (d.club || ''), 60, 80);
      x.fillStyle = '#fff'; x.font = '900 46px ' + font; x.fillText('아카데미 시즌 결산', 60, 140);
      x.fillStyle = acc; x.fillRect(60, 158, 150, 6);
      x.fillStyle = '#fff'; x.font = '900 72px ' + font; x.fillText(p.name || '', 60, 260);
      x.fillStyle = '#d0d6df'; x.font = '800 40px ' + font; x.fillText('공식전 ' + mins.toLocaleString() + '분', 60, 320);
      var ms = [['첫 출전', tr.firstApp], ['첫 선발', tr.firstStart], ['첫 골', tr.firstGoal], ['첫 도움', tr.firstAssist]].filter(function (m) { return m[1]; });
      ms.forEach(function (m, i) { var mx = 60 + i * 270; x.fillStyle = acc; x.beginPath(); x.arc(mx + 10, 400, 10, 0, Math.PI * 2); x.fill(); x.fillStyle = '#fff'; x.font = '800 30px ' + font; x.fillText(yWhen(m[1]), mx + 32, 410); x.fillStyle = '#9aa4b2'; x.font = '600 22px ' + font; x.fillText(m[0], mx + 32, 442); });
      [['목표', goal.toLocaleString() + '분'], ['실제', mins.toLocaleString() + '분'], ['달성률', Math.round(100 * mins / goal) + '%'], ['경기 · 골 · 도움', p.apps + ' · ' + p.goals + ' · ' + p.assists]].forEach(function (b, i) {
        var bx = 60 + i * 275; x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(bx, 490, 255, 110);
        x.fillStyle = '#9aa4b2'; x.font = '600 22px ' + font; x.fillText(b[0], bx + 20, 525); x.fillStyle = i === 2 && mins >= goal ? '#4ade80' : '#fff'; x.font = '900 40px ' + font; x.fillText(b[1], bx + 20, 578);
      });
      x.fillStyle = '#6b7685'; x.font = '600 20px ' + font; x.fillText((d.gameDate ? ymd(d.gameDate) + ' 기준 · ' : '') + 'Yagobi · FM27 시즌 결산 모드', 60, 650);
      c.toBlob(function (blob) {
        if (!blob) { toast('⚠️', '이미지를 만들지 못했어요', '잠시 뒤 다시 눌러 주세요.'); return; }
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Yagobi_아카데미_' + (p.name || '') + '.png';
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        toast('📷', '아카데미 결산 카드를 저장했어요', '다운로드 폴더를 확인해 주세요.', false);
      }, 'image/png');
    }
    if (p.id != null) { var img = new Image(); img.onload = function () { draw(img); }; img.onerror = function () { draw(null); }; img.src = '/img/face/' + p.id; } else draw(null);
  }

  // ── 선수 성장 노트 (overlay) ──
  function youthNote(d, key) {
    var p = yFind(d, key); if (!p) return '';
    var st = yStore(d), tr = p.track || {}, hist = tr.history || [], arch = ARCH_KO[p.arch] || ['', ''], goal = yGoal(st, p), mins = yMinutes(p);
    var first = hist.length ? hist[0] : null, last = hist.length ? hist[hist.length - 1] : null;
    var keys = (p.focus || []).concat(Object.keys(p.attrs || {}).sort(function (a, b) { return (p.attrs[b] || 0) - (p.attrs[a] || 0); })).filter(function (k, i, all) { return all.indexOf(k) === i; }).slice(0, 6);
    var mLabel = function (s) { if (!s || !s.M) return ''; var q = s.M.split('-'); return q[0].slice(2) + '.' + (+q[1]) + '월'; };
    keys = keys.filter(function (k) { return (p.attrs && p.attrs[k] != null) || (first && first.A && first.A[k] != null); });
    var trows = keys.map(function (k) {
      var a = first && first.A ? first.A[k] : null, b = p.attrs ? p.attrs[k] : last && last.A ? last.A[k] : null, ch = a != null && b != null ? b - a : null;
      return '<tr><td>' + esc(attrKo(k)) + ((p.focus || []).indexOf(k) >= 0 ? ' <i class="yfocus">훈련</i>' : '') + '</td><td class="r num">' + (a != null ? a : '–') + '</td><td class="r num">' + (b != null ? b : '–') + '</td><td class="r num ' + (ch > 0 ? 'up' : ch < 0 ? 'down' : '') + '">' + (ch == null ? '' : ch > 0 ? '+' + ch : ch === 0 ? '—' : ch) + '</td></tr>';
    }).join('');
    // Average of the group's attributes, month by month.
    var spark = '';
    if (hist.length >= 2) {
      var pts = hist.map(function (h) { var vs = Object.keys(h.A || {}).map(function (k) { return h.A[k]; }); return vs.length ? vs.reduce(function (t, v) { return t + v; }, 0) / vs.length : 0; });
      var lo = Math.min.apply(null, pts) - 0.5, hi = Math.max.apply(null, pts) + 0.5, Wd = 320, Hd = 70;
      var xy = pts.map(function (v, i) { return [10 + i * (Wd - 20) / (pts.length - 1), Hd - 10 - (v - lo) / (hi - lo || 1) * (Hd - 20)]; });
      spark = '<svg class="yspark" viewBox="0 0 ' + Wd + ' ' + Hd + '"><polyline points="' + xy.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '" fill="none" stroke="var(--acc)" stroke-width="2.5"/>' + xy.map(function (q) { return '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="3" fill="var(--acc)"/>'; }).join('') + '</svg><small>역할 능력치 평균 · ' + mLabel(first) + ' → ' + mLabel(last) + '</small>';
    }
    var memos = (st.memo[key] || []).slice().reverse();
    var path = PATH_KO[p.path] || [p.path || '', 'mid'];
    return '<div class="ynote-wrap" id="ynote"><div class="ynote"><button type="button" class="yn-x" data-ynote-close="1" aria-label="닫기">✕</button>'
      + '<div class="yn-head"><div class="yn-face">' + faceHtml(p.id, p.name, 'face huge') + '</div><div><span class="yn-kick">선수 성장 노트</span><h2>' + esc(p.name) + '</h2><p>' + p.age + '세 · ' + esc(yStage(p)[0]) + ' · ' + esc(p.pos || GROUP_KO[p.group] || '') + ' · ' + esc(arch[0]) + '</p>'
      + '<div class="yn-tags"><span class="ygrade g-' + esc(p.grade) + '">' + esc(p.grade) + '</span><span class="ovr">' + p.ovr + '</span>' + ((p.comps || []).length ? '<span>👀 ' + p.comps.map(esc).join(' · ') + ' 타입</span>' : '') + '</div></div></div>'
      + '<div class="yn-cols"><div class="card"><h3>역할 핵심 능력치<small>' + (first ? mLabel(first) + ' → 지금' : '기록이 쌓이면 변화가 보여요') + '</small></h3><table class="ytable"><thead><tr><th>항목</th><th class="r">' + (first ? mLabel(first) : '처음') + '</th><th class="r">지금</th><th class="r">변화</th></tr></thead><tbody>' + trows + '</tbody></table>' + spark + '</div>'
      + '<div class="card yn-side"><h4>육성 목표</h4>' + (mins != null ? '<b>1군 공식전 ' + num(goal) + '분</b><div class="yn-prog"><i class="pbar"><i style="width:' + Math.min(100, Math.round(100 * mins / goal)) + '%"></i></i><span>' + num(mins) + ' / ' + num(goal) + '분</span></div>' : '<b>' + esc(path[0]) + '</b>')
      + '<div class="yn-goalset"><input type="number" min="0" step="90" id="ynGoal" value="' + goal + '" data-ykey="' + esc(key) + '"><button type="button" data-ygoalsave="' + esc(key) + '">목표 저장</button></div>'
      + '<h4>다음 결정</h4><input type="text" id="ynNext" maxlength="40" data-ykey="' + esc(key) + '" value="' + esc(st.next[key] || '') + '" placeholder="' + esc(succNext(p)) + '">'
      + '<h4>개인 훈련</h4><b>' + ((p.focus || []).map(attrKo).map(esc).join(' · ') || '–') + '</b>'
      + '<h4>추천 진로</h4><b class="p-' + path[1] + '">' + esc(path[0]) + '</b><p>' + youthReason(p) + '</p>'
      + '<h4>코치 노트</h4><textarea id="ynNote" data-ykey="' + esc(key) + '" placeholder="예: 다음 컵 경기에서 교체 기회 검토">' + esc(st.note[key] || '') + '</textarea><small class="yn-saved">입력하면 자동 저장돼요</small></div></div>'
      + sellOrKeepCard(d, p)
      + '<div class="card yn-memo"><h3>감독 메모<small>게임 날짜와 함께 남겨요</small></h3><div class="yn-memo-add"><input type="text" id="ynMemo" data-ykey="' + esc(key) + '" placeholder="예: 컵 명단 후보로 등록" maxlength="120"><button type="button" data-ymemo="' + esc(key) + '">추가</button></div>'
      + (memos.length ? memos.map(function (m, i) { return '<div class="yn-m"><b>' + esc(md(m.d) || '') + '</b><span>' + esc(m.t) + '</span><button type="button" class="link" data-ymemodel="' + esc(key) + '" data-i="' + (memos.length - 1 - i) + '">삭제</button></div>'; }).join('') : '<p class="empty">아직 메모가 없어요.</p>')
      + '</div>' + (tr.teams && tr.teams.length ? '<div class="card"><h3>발자취</h3><div class="ytl">' + [['입단', tr.joined]].concat(tr.teams.filter(function (t) { return t.D; }).map(function (t) { return [teamKo(t.T) + (t.T === 'loan' ? ' 출발' : ' 합류'), t.D]; }))
        .concat([['1군 첫 출전', tr.firstApp], ['첫 선발', tr.firstStart], ['첫 골', tr.firstGoal], ['첫 도움', tr.firstAssist]]).filter(function (e) { return e[1]; })
        .sort(function (a, b) { return a[1].replace('~', '').localeCompare(b[1].replace('~', '')); }).map(function (e) { return '<div class="ytl-e"><i></i><b>' + esc(yWhen(e[1])) + '</b><span>' + esc(e[0]) + '</span></div>'; }).join('') + '</div></div>' : '')
      + '</div></div>';
  }
  // The face as it looked when the intake was first shown (kept small in the browser).
  function yPhoto(k) { try { return localStorage.getItem('yagobi.yphoto.' + k); } catch (e) { return null; } }
  function yCapture(k, id) {
    if (yPhoto(k)) return;
    var img = new Image();
    img.onload = function () {
      try {
        var c = document.createElement('canvas'); c.width = 96; c.height = 96; c.getContext('2d').drawImage(img, 0, 0, 96, 96);
        var keys = []; for (var i = 0; i < localStorage.length; i++) { var n = localStorage.key(i); if (n && n.indexOf('yagobi.yphoto.') === 0) keys.push(n); }
        if (keys.length >= 120) return;
        localStorage.setItem('yagobi.yphoto.' + k, c.toDataURL('image/jpeg', 0.8));
      } catch (e) { }
    };
    img.src = '/img/face/' + id;
  }
  // A redraw the person asked for (a click, Esc): typing focus is let go so the screen really updates.
  function rerenderYouth() {
    var a = document.activeElement, v = $('view-youth');
    if (a && v && v.contains(a) && a.blur) a.blur();
    if (state.data) renderYouth(state.data);
  }
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest || !state.data) return;
    var d = state.data, el;
    if ((el = t.closest('[data-ytab]'))) { state.youthTab = el.getAttribute('data-ytab'); rerenderYouth(); return; }
    if ((el = t.closest('[data-ystar]'))) { e.stopPropagation(); var s = yStore(d), k = el.getAttribute('data-ystar'); if (s.star[k]) delete s.star[k]; else s.star[k] = 1; ySave(d, s); rerenderYouth(); return; }
    if ((el = t.closest('[data-ynote-close]')) || t.id === 'ynote') { state.youthNote = null; rerenderYouth(); return; }
    if ((el = t.closest('[data-ygoalsave]'))) { var s2 = yStore(d), inp = $('ynGoal'), gv = inp ? parseInt(inp.value, 10) : 0; if (gv > 0) { s2.goal[el.getAttribute('data-ygoalsave')] = gv; ySave(d, s2); toast('🎯', '육성 목표를 저장했어요', gv + '분', false); } rerenderYouth(); return; }
    if ((el = t.closest('[data-ygoal]'))) { state.youthNote = el.getAttribute('data-ygoal'); rerenderYouth(); return; }
    if ((el = t.closest('[data-ymemo]'))) { var s3 = yStore(d), k3 = el.getAttribute('data-ymemo'), mi = $('ynMemo'), txt = mi ? mi.value.trim() : ''; if (txt) { (s3.memo[k3] = s3.memo[k3] || []).push({ d: d.gameDate || '', t: txt }); if (s3.memo[k3].length > 40) s3.memo[k3].shift(); ySave(d, s3); mi.value = ''; mi.blur(); } rerenderYouth(); return; }
    if ((el = t.closest('[data-ymemodel]'))) { var s4 = yStore(d), k4 = el.getAttribute('data-ymemodel'); (s4.memo[k4] || []).splice(+el.getAttribute('data-i'), 1); ySave(d, s4); rerenderYouth(); return; }
    if ((el = t.closest('[data-ydec]'))) { var s5 = yStore(d), box = el.closest('[data-ykey]'); s5.loan[box.getAttribute('data-ykey')] = { c: el.getAttribute('data-ydec'), d: d.gameDate || '' }; ySave(d, s5); rerenderYouth(); return; }
    if ((el = t.closest('[data-ywhyrole]'))) { var s6 = yStore(d), k6 = el.closest('[data-ykey]').getAttribute('data-ykey'), w = s6.why[k6] || {}; w.role = w.role === el.getAttribute('data-ywhyrole') ? null : el.getAttribute('data-ywhyrole'); s6.why[k6] = w; ySave(d, s6); rerenderYouth(); return; }
    if ((el = t.closest('[data-ysucc]'))) { state.youthSuccPick = { slot: +el.getAttribute('data-yslotn'), key: el.getAttribute('data-ysucc') }; rerenderYouth(); return; }
    if ((el = t.closest('[data-yslot]'))) { state.youthSlot = +el.getAttribute('data-yslot'); rerenderYouth(); return; }
    if ((el = t.closest('[data-ysg]'))) { state.youthScoutGroup = el.getAttribute('data-ysg'); rerenderYouth(); return; }
    if ((el = t.closest('[data-yclass]'))) { state.youthClass = el.getAttribute('data-yclass'); rerenderYouth(); return; }
    if ((el = t.closest('[data-yloan]'))) { state.youthLoan = el.getAttribute('data-yloan'); rerenderYouth(); return; }
    if ((el = t.closest('[data-yreview]'))) { state.youthReview = el.getAttribute('data-yreview'); rerenderYouth(); return; }
    if ((el = t.closest('[data-yrcard]'))) { var pp = yFind(d, el.getAttribute('data-yrcard')); if (pp) youthReviewImage(d, pp); return; }
    if ((el = t.closest('#youthFilter [data-f]'))) { (state.youthQ = state.youthQ || {}).f = el.getAttribute('data-f'); rerenderYouth(); return; }
    if ((el = t.closest('#youthCardFilter [data-f]'))) { (state.youthCards = state.youthCards || {}).f = el.getAttribute('data-f'); rerenderYouth(); return; }
    if ((el = t.closest('[data-ynote]')) && $('view-youth').contains(el)) { state.youthNote = el.getAttribute('data-ynote'); rerenderYouth(); return; }
  });
  document.addEventListener('input', function (e) {
    var t = e.target, d = state.data; if (!t || !d) return;
    if (t.id === 'ynNote') { var s = yStore(d); s.note[t.getAttribute('data-ykey')] = t.value.slice(0, 600); ySave(d, s); }
    if (t.id === 'ynNext') { var s1 = yStore(d), k1 = t.getAttribute('data-ykey'); if (t.value.trim()) s1.next[k1] = t.value.slice(0, 40); else delete s1.next[k1]; ySave(d, s1); }
    if (t.hasAttribute && t.hasAttribute('data-yline')) { var s2 = yStore(d); s2.line[t.getAttribute('data-yline')] = t.value.slice(0, 40); ySave(d, s2); }
    if (t.getAttribute && t.getAttribute('data-ywhy') === 'reason') { var s3 = yStore(d), k3 = t.closest('[data-ykey]').getAttribute('data-ykey'); s3.why[k3] = Object.assign(s3.why[k3] || {}, { reason: t.value.slice(0, 60) }); ySave(d, s3); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && state.youthNote) { state.youthNote = null; rerenderYouth(); }
    if (e.key === 'Enter' && e.target && e.target.id === 'ynMemo') { var b = document.querySelector('[data-ymemo]'); if (b) b.click(); }
  });

  // Live table and other scores while a match is on (fresh only).
  function liveMatchCard(d) {
    var m = d.liveMatch; if (!m || (!(m.table || []).length && !(m.scores || []).length)) return '';
    var rows = (m.table || []).map(function (r) {
      var logo = r.logo != null ? '<img src="/img/club/' + r.logo + '" alt="" onerror="this.style.visibility=\'hidden\'">' : '<i class="nologo"></i>';
      return '<tr class="' + (r.mine ? 'mine' : '') + '"><td class="num pos">' + r.pos + '</td><td class="arr ' + (r.arrow || '') + '">' + (r.arrow === 'up' ? '▲' : r.arrow === 'down' ? '▼' : '') + '</td><td><span class="team">' + logo + '<span class="tn">' + esc(r.team) + '</span></span></td>'
        + '<td class="r num">' + r.played + '</td><td class="r num">' + ((r.gf - r.ga) > 0 ? '+' : '') + (r.gf - r.ga) + '</td><td class="r num pts">' + r.points + '</td></tr>';
    }).join('');
    var scores = (m.scores || []).map(function (s) {
      return '<div class="lm-score' + (s.mine ? ' mine' : '') + (s.live ? ' live' : '') + '"><span class="h">' + esc(s.home) + '</span><b>' + (s.hs != null && s.hs !== '' ? esc(s.hs) + ' - ' + esc(s['as']) : 'vs') + '</b><span class="a">' + esc(s.away) + '</span><em>' + (s.live ? '● ' : '') + esc(s.time || (s.done ? '종료' : '')) + '</em></div>';
    }).join('');
    return '<div class="card livematch"><h3><span class="lm-dot"></span>경기 중 실시간 순위<small>20초마다 갱신 · ' + esc(m.division || '') + '</small></h3><div class="lm-cols">'
      + (rows ? '<div class="lm-table"><table><thead><tr><th>#</th><th></th><th>팀</th><th class="r">경기</th><th class="r">득실</th><th class="r">승점</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '')
      + (scores ? '<div class="lm-scores"><h4>다른 경기</h4>' + scores + '</div>' : '') + '</div></div>';
  }

  // Promises and the dressing room.
  function moraleLevel(t) {
    t = (t || '').toLowerCase();
    if (/superb|매우 좋|최상|최고/.test(t)) return 5;
    if (/very good|아주 좋/.test(t)) return 4;
    if (/good|좋/.test(t)) return 3;
    if (/okay|ok|보통|괜찮/.test(t)) return 2;
    if (/abysmal|very poor|최악|매우 나/.test(t)) return 0;
    if (/poor|나쁨|낮/.test(t)) return 1;
    return null;
  }
  function promisesHtml(list, compact) {
    return (list || []).filter(function (p) { return !compact || p.ongoing; }).slice(0, compact ? 3 : 20).map(function (p) {
      var warn = p.ongoing && p.daysLeft != null && p.daysLeft <= 30;
      return '<div class="prom' + (warn ? ' warn' : '') + (p.ongoing ? '' : ' done') + '"><div><b>' + esc(p.title || '약속') + (p.target ? ' · ' + esc(p.target) : '') + '</b>' + (!compact && p.text ? '<p>' + esc(p.text) + '</p>' : '') + '</div>'
        + '<em>' + (p.ongoing ? (p.daysLeft != null ? (warn ? '⚠️ ' : '') + p.daysLeft + '일 남음' : esc(p.status || '진행 중')) : esc(p.status || '끝남')) + '</em>'
        + (p.pct != null && p.ongoing ? '<i class="pbar"><i style="width:' + Math.max(0, Math.min(100, p.pct)) + '%"></i></i>' : '') + '</div>';
    }).join('');
  }
  function roomBrief(d) {
    var ongoing = (d.promises || []).filter(function (p) { return p.ongoing; }), n = d.issuePlayers || (d.issues || []).length;
    if (!ongoing.length && !n) return '';
    return '<div class="card roombrief" data-go="squad"><h3>🤝 약속 · 라커룸<small>눌러서 자세히</small></h3>' + promisesHtml(d.promises, true)
      + (n ? '<p class="rb-issue">😠 불만 있는 선수 <b>' + n + '명</b></p>' : '<p class="rb-ok">😊 라커룸 분위기 좋음</p>') + '</div>';
  }
  function roomCard(d) {
    var squad = d.squad || [], levels = [0, 0, 0, 0, 0, 0], known = 0, low = [];
    squad.forEach(function (p) { var l = moraleLevel(p.morale); if (l == null) return; levels[l]++; known++; if (l <= 1) low.push(p); });
    var prom = (d.promises || []), issues = d.issues || [];
    if (!prom.length && !issues.length && !known) return '';
    var names = ['최악', '나쁨', '보통', '좋음', '아주 좋음', '최상'], cls = ['b0', 'b1', 'b2', 'b3', 'b4', 'b5'];
    var bar = known ? '<div class="morale-bar">' + levels.map(function (c, i) { return c ? '<i class="' + cls[i] + '" style="flex:' + c + '" title="' + names[i] + ' ' + c + '명">' + c + '</i>' : ''; }).join('') + '</div><div class="morale-legend">' + names.map(function (n, i) { return levels[i] ? '<span><i class="' + cls[i] + '"></i>' + n + ' ' + levels[i] + '</span>' : ''; }).join('') + '</div>' : '';
    return '<div class="card room"><h3>🤝 라커룸<small>사기 · 약속 · 불만</small></h3>'
      + (bar ? '<h4>선수단 사기</h4>' + bar + (low.length ? '<p class="note">기분이 안 좋은 선수: ' + low.slice(0, 6).map(function (p) { return '<b>' + esc(p.name) + '</b>'; }).join(', ') + '</p>' : '') : '')
      + (prom.length ? '<h4>선수에게 한 약속</h4><div class="proms">' + promisesHtml(prom, false) + '</div>' : '')
      + (issues.length ? '<h4>불만 · 이슈' + (d.issuePlayers ? ' <small>(' + d.issuePlayers + '명)</small>' : '') + '</h4><div class="issues">' + issues.map(function (i) {
        return '<div class="issue lv' + (i.level || 0) + '"><b>' + esc(i.player || '') + '</b><p>' + esc(i.text || '') + '</p>' + (i.severity ? '<em>' + esc(i.severity) + '</em>' : '') + (i.agree || i.disagree ? '<small>동조 ' + (i.agree || 0) + ' · 반대 ' + (i.disagree || 0) + '</small>' : '') + '</div>';
      }).join('') + '</div>' : (prom.length || bar ? '<p class="rb-ok">😊 지금은 불만 있는 선수가 없어요.</p>' : ''))
      + '</div>';
  }

  // Home crowd.
  function crowdCard(d) {
    var c = d.crowd; if (!c) return '';
    var fill = c.average && c.expected ? Math.round(100 * c.average / c.expected) : null;
    return '<div class="card crowd"><h3>🏟️ 홈 관중<small>' + (c.homeGames ? '홈 ' + c.homeGames + '경기' : '') + '</small></h3><div class="cr-grid">'
      + '<div><span>평균 관중</span><b class="num">' + (c.average != null ? num(c.average) : '–') + '</b>' + (fill != null ? '<em>예상 대비 ' + fill + '%</em>' : '') + '</div>'
      + (c.best ? '<div><span>최다 관중</span><b class="num">' + num(c.best) + '</b><em>' + esc(c.bestOpp || '') + (c.bestDate ? ' · ' + ymd(c.bestDate) : '') + '</em></div>' : '')
      + (c.last ? '<div><span>최근 홈경기</span><b class="num">' + num(c.last) + '</b></div>' : '')
      + (c.expected ? '<div><span>예상 관중</span><b class="num">' + num(c.expected) + '</b></div>' : '') + '</div></div>';
  }

  // Seasons side by side.
  function seasonsCard(d) {
    var ls = d.seasonLines || []; if (ls.length < 2) return '';
    var maxPts = Math.max.apply(null, ls.map(function (l) { return l.points || 0; }).concat([1]));
    var best = ls.reduce(function (b, l) { return l.points != null && (!b || l.points > b.points) ? l : b; }, null);
    return '<div class="card seasons"><h3>📅 시즌 비교<small>커리어 ' + ls.length + '시즌 · 막대: 승점</small></h3><div class="sl-list">' + ls.map(function (l) {
      var gd = l.gf != null && l.ga != null ? l.gf - l.ga : null;
      return '<div class="sl' + (l.current ? ' cur' : '') + (l === best ? ' best' : '') + '"><span class="sl-s">' + esc(l.season) + (l.current ? ' <i>진행 중</i>' : '') + '</span><span class="sl-c">' + esc(l.club || '') + '<small>' + esc(l.division || '') + '</small></span>'
        + '<span class="sl-pos">' + (l.pos ? l.pos + '위' : '–') + (l.teams ? '<small>/' + l.teams + '</small>' : '') + '</span>'
        + '<span class="sl-bar"><i style="width:' + Math.round(100 * (l.points || 0) / maxPts) + '%"></i><b>' + (l.points != null ? l.points + '점' : '') + '</b></span>'
        + '<span class="sl-wdl">' + (l.played ? l.won + '승 ' + l.drawn + '무 ' + l.lost + '패' : '') + (gd != null ? ' · ' + (gd > 0 ? '+' : '') + gd : '') + '</span></div>';
    }).join('') + '</div></div>';
  }

  // ── Yagobi's own achievements (from what the dashboard sees; some are hidden until earned) ──
  var yAch = [
    { id: 'giant', name: '자이언트 킬링', tier: 'gold', cat: '이변', how: '리그 순위가 8계단 이상 높은 팀을 이기기', test: function (d) {
      var table = d.table || [], me = (table.filter(function (r) { return r.mine; })[0] || {}).pos;
      return me && (d.recent || []).some(function (g) { var o = table.filter(function (r) { return r.team === g.opp; })[0]; return g.res === 'W' && o && o.pos && me - o.pos >= 8; }); } },
    { id: 'wall', name: '철벽', tier: 'silver', cat: '수비', how: '5경기 연속 무실점', test: function (d) { var r = (d.recent || []).slice(0, 5); return r.length === 5 && r.every(function (g) { return g.ga === 0; }); } },
    { id: 'fortress', name: '홈 요새', tier: 'gold', cat: '홈·원정', how: '홈 10경기 이상 무패', test: function (d) { var h = d.records && d.records.home; return h && h.played >= 10 && h.lost === 0; } },
    { id: 'roadwarrior', name: '원정 깡패', tier: 'gold', cat: '홈·원정', how: '원정 8경기 이상 승률 70% 이상', test: function (d) { var a = d.records && d.records.away; return a && a.played >= 8 && a.won / a.played >= 0.7; } },
    { id: 'summit', name: '정상에 서다', tier: 'silver', cat: '순위', how: '시즌 중 리그 1위에 오르기', test: function (d) { return (d.status && d.status.position === 1 && d.status.played >= 3) || ((d.chart && d.chart.rounds) || []).some(function (r) { return r.pos === 1 && r.round >= 3; }); } },
    { id: 'goalfest', name: '공격 축구', tier: 'silver', cat: '공격', how: '리그 10경기 이상, 경기당 2.5골 이상', test: function (d) { var s = d.status; return s && s.played >= 10 && s.goalsFor / s.played >= 2.5; } },
    { id: 'clean20', name: '무실점 장인', tier: 'gold', cat: '수비', how: '시즌 무실점 20경기', test: function (d) { return d.records && d.records.cleanSheets >= 20; } },
    { id: 'escape', name: '강등권 대탈출', tier: 'legend', cat: '순위', how: '시즌 후반 강등권에 있다가 잔류', test: function (d) {
      if (!d.seasonComplete) return false;
      var cuts = zoneCuts((d.table || []).map(function (r) { return r.zone || ''; })), c = cuts.down; if (!c) return false;
      var rounds = (d.chart && d.chart.rounds) || [], half = (d.chart && d.chart.length || rounds.length) / 2, fin = d.status && d.status.position;
      return fin && fin < c.from + 1 && rounds.some(function (r) { return r.round >= half && r.pos >= c.from + 1; }); } },
    { id: 'beatmedia', name: '예상 뒤집기', tier: 'gold', cat: '순위', how: '언론 예상보다 5계단 이상 높게 마무리', test: function (d) { return d.seasonComplete && d.media && d.status && d.status.position && d.media - d.status.position >= 5; } },
    { id: 'profit', name: '흑자 경영의 기적', tier: 'gold', cat: '경영', how: '이적 수지 흑자 + 상위 1/3로 마무리', test: function (d) { return d.seasonComplete && d.market && d.market.netRaw < 0 && d.status && d.status.position <= Math.ceil((d.status.size || 20) / 3); } },
    { id: 'double', name: '더블', tier: 'gold', cat: '트로피', how: '한 시즌 2개 대회 우승', test: function (d) { return trophiesThisSeason(d) >= 2; } },
    { id: 'treble', name: '트레블', tier: 'legend', cat: '트로피', hidden: true, how: '한 시즌 3개 대회 우승', test: function (d) { return trophiesThisSeason(d) >= 3; } },
    { id: 'invincible', name: '무패 우승', tier: 'legend', cat: '트로피', hidden: true, how: '리그를 한 번도 지지 않고 우승', test: function (d) { return d.seasonComplete && d.status && d.status.position === 1 && d.status.lost === 0 && d.status.played >= 10; } },
    { id: 'five', name: '골 폭죽', tier: 'silver', cat: '공격', hidden: true, how: '한 경기 5골 이상', test: function (d) { return (d.recent || []).some(function (g) { return g.gf >= 5; }); } },
    { id: 'tenwins', name: '멈추지 않는 기관차', tier: 'legend', cat: '연속', hidden: true, how: '10연승', test: function (d) { return d.status && d.status.winRun >= 10 || d.records && d.records.longestWin >= 10; } },
    { id: 'ydebut', name: '유스 데뷔', tier: 'silver', cat: '유소년', how: '유스 출신 선수가 1군 데뷔', test: function (d) { return d.youth && d.youth.debuts >= 1; } },
    { id: 'ygem', name: '원석 발견', tier: 'gold', cat: '유소년', how: 'S등급 유망주 보유', test: function (d) { return d.youth && (d.youth.players || []).some(function (p) { return p.grade === 'S'; }); } },
    { id: 'yloan', name: '임대 성공', tier: 'silver', cat: '유소년', how: '임대 보낸 유망주가 5경기 이상 평점 7.0 이상', test: function (d) { return d.youth && (d.youth.players || []).some(function (p) { return p.onLoan && p.reason === 'loangood'; }); } },
    { id: 'yteen', name: '10대 주전', tier: 'gold', cat: '유소년', how: '19세 이하 선수가 팀 출전 시간 50% 이상', test: function (d) { return d.youth && (d.youth.players || []).some(function (p) { return p.firstTeam && !p.onLoan && p.age <= 19 && (p.share || 0) >= 50; }); } },
    { id: 'yscorer', name: '유스 골잡이', tier: 'gold', cat: '유소년', how: '21세 이하 선수가 시즌 10골', test: function (d) { return d.youth && (d.youth.players || []).some(function (p) { return p.firstTeam && p.goals >= 10; }); } },
    { id: 'ygrow', name: '폭풍 성장', tier: 'silver', cat: '유소년', how: '유망주 능력치가 처음 본 뒤 +10', test: function (d) { return d.youth && (d.youth.players || []).some(function (p) { return p.first != null && p.ovr - p.first >= 10; }); } },
    { id: 'yclass', name: '황금 세대', tier: 'legend', cat: '유소년', hidden: true, how: '한 기수에서 3명 이상 1군에 자리 잡기', test: function (d) { return d.youth && (d.youth.cohorts || []).some(function (c) { return c.inFirstTeam >= 3; }); } },
    { id: 'yacademy', name: '유스 사관학교', tier: 'legend', cat: '유소년', hidden: true, how: '21세 이하 1군 선수 5명 이상이 출전 시간 25% 이상', test: function (d) { return d.youth && (d.youth.players || []).filter(function (p) { return p.firstTeam && !p.onLoan && (p.share || 0) >= 25; }).length >= 5; } },
    { id: 'yfirstgoal', name: '유스의 첫 골', tier: 'silver', cat: '유소년', how: '21세 이하 선수가 1군 공식전 첫 골', test: function (d) { return d.youth && (d.youth.players || []).some(function (p) { return p.firstTeam && p.track && p.track.firstGoal; }); } },
    { id: 'ysuccessor', name: '세대교체', tier: 'gold', cat: '유소년', how: '21세 이하 선수가 주 선발 라인업에 자리 잡기', test: function (d) { var n = {}; (d.lineup || []).forEach(function (s) { n[s.name] = 1; }); return d.youth && (d.youth.players || []).some(function (p) { return p.firstTeam && n[p.name]; }); } },
    { id: 'yloangrad', name: '임대 졸업생', tier: 'silver', cat: '유소년', how: '임대를 다녀온 유망주가 1군에서 다시 뛰기', test: function (d) { return d.youth && (d.youth.players || []).some(function (p) { return p.firstTeam && !p.onLoan && p.apps > 0 && p.track && (p.track.teams || []).some(function (t) { return t.T === 'loan'; }); }); } },
    { id: 'ygoalmet', name: '약속 달성', tier: 'gold', cat: '유소년', how: '성장 노트의 출전 시간 목표를 채우기', test: function (d) { if (!d.youth) return false; var st = yStore(d); return (d.youth.players || []).some(function (p) { return p.firstTeam && !p.onLoan && (st.goal[yKey(p)] > 0) && (p.mins || 0) >= st.goal[yKey(p)]; }); } },
    { id: 'yhomegrown', name: '성골 유스', tier: 'legend', cat: '유소년', hidden: true, how: 'Yagobi가 유스팀에서 처음 본 선수가 주 선발 라인업에', test: function (d) { var n = {}; (d.lineup || []).forEach(function (s) { n[s.name] = 1; }); return d.youth && (d.youth.cohorts || []).some(function (c) { return (c.members || []).some(function (m) { return n[m.name]; }); }); } },
    // v5.2 youth: the proud ones…
    { id: 'yhattrick', name: '유스의 해트트릭', tier: 'gold', cat: '유소년', how: '유스 출신 선수가 1군 경기 해트트릭', test: function (d) { return yTracks(d).some(function (x) { return x.t.hattrick; }); } },
    { id: 'ycaptain', name: '유스 출신 주장', tier: 'legend', cat: '유소년', how: '유스에서 키운 선수가 주장 완장을 차기', test: function (d) { var y = d.youth || {}; return yTracks(d).some(function (x) { return x.t.captain || (y.captain && x.t.name === y.captain && x.t.debut); }); } },
    { id: 'ythree', name: '3기수 연속 데뷔', tier: 'legend', cat: '유소년', how: '세 기수 연속으로 1군 데뷔 선수 배출', test: function (d) { var cs = ((d.youth && d.youth.cohorts) || []).slice().sort(function (a, b) { return String(a.season).localeCompare(String(b.season)); }), run = 0, best = 0; cs.forEach(function (c) { run = c.debuts > 0 ? run + 1 : 0; best = Math.max(best, run); }); return best >= 3; } },
    { id: 'ysold', name: '유스로 번 돈', tier: 'gold', cat: '유소년', how: '유스 출신 선수를 이적료를 받고 팔기', test: function (d) { return yTracks(d).some(function (x) { return x.t.leftFeeRaw > 0; }); } },
    { id: 'yloan3', name: '임대 3번 끝에 주전', tier: 'gold', cat: '유소년', how: '세 구단 이상 임대를 다녀온 선수가 주 선발 라인업에', test: function (d) { var n = {}; (d.lineup || []).forEach(function (s) { n[s.name] = 1; }); return yTracks(d).some(function (x) { return (x.t.loanClubs || 0) >= 3 && n[x.t.name]; }); } },
    { id: 'yintl', name: '유스 출신 국가대표', tier: 'legend', cat: '유소년', how: '키운 선수가 국가대표로 데뷔', test: function (d) { return yTracks(d).some(function (x) { return x.t.intDebut || x.t.caps; }); } },
    { id: 'yclassof', name: 'Class of 황금 기수', tier: 'legend', cat: '유소년', hidden: true, how: '한 기수에서 1군 데뷔 4명 이상 — 우리만의 Class of \'92', test: function (d) { return ((d.youth && d.youth.cohorts) || []).some(function (c) { return c.debuts >= 4; }); } },
    { id: 'yoneclub', name: '원클럽맨의 탄생', tier: 'legend', cat: '유소년', hidden: true, how: '유스 출신 선수가 1군 100경기', test: function (d) { return yTracks(d).some(function (x) { return !x.t.left && x.t.apps >= 100; }); } },
    { id: 'ydebutgoal', name: '데뷔전 데뷔골', tier: 'gold', cat: '유소년', how: '1군 데뷔전에서 바로 골', test: function (d) { return yTracks(d).some(function (x) { return x.t.firstApp && x.t.firstApp.charAt(0) !== '~' && x.t.firstApp === x.t.firstGoal; }); } },
    { id: 'y17debut', name: '열일곱의 데뷔', tier: 'silver', cat: '유소년', how: '17세 이하 선수를 1군에 데뷔시키기', test: function (d) { return yTracks(d).some(function (x) { return x.t.debutAge && x.t.debutAge <= 17; }); } },
    { id: 'yfivexi', name: '유스 다섯 명 선발', tier: 'legend', cat: '유소년', how: '주 선발 라인업에 유스 출신 5명 이상', test: function (d) { var n = {}; yTracks(d).forEach(function (x) { if (x.t.debut || x.t.cohort) n[x.t.name] = 1; }); return (d.lineup || []).filter(function (s) { return n[s.name]; }).length >= 5; } },
    { id: 'yteenking', name: '10대 득점왕', tier: 'gold', cat: '유소년', how: '19세 이하 선수가 팀 최다 득점자(5골 이상)', test: function (d) { var sq = (d.squad || []).slice().sort(function (a, b) { return b.goals - a.goals; }); return sq[0] && sq[0].age <= 19 && sq[0].goals >= 5; } },
    { id: 'ybig', name: '대박 매각', tier: 'legend', cat: '유소년', hidden: true, how: '유스 출신 선수를 3,000만 이상 이적료에 팔기', test: function (d) { return yTracks(d).some(function (x) { return x.t.leftFeeRaw >= 30000000; }); } },
    // …and the painful ones.
    { id: 'yrunaway', name: '집 나간 원석', tier: 'silver', cat: '유소년 · 웃픈', how: '애지중지 키운 S·A급 유망주가 팀을 떠남', test: function (d) { return yTracks(d).some(function (x) { return x.t.left && x.t.bestScore >= 77; }); } },
    { id: 'yprodigal', name: '돌아온 탕아', tier: 'gold', cat: '유소년 · 웃픈', how: '떠났던 유스 출신이 다시 우리 팀으로', test: function (d) { return yTracks(d).some(function (x) { return x.t.returns > 0; }); } },
    { id: 'yfoe', name: '적이 된 제자', tier: 'silver', cat: '유소년 · 웃픈', how: '우리 유스 출신이 뛰는 팀과 맞붙기', test: function (d) { return (d.recent || []).some(function (g) { return exAtClub(d, g.opp).some(function (t) { return !t.left || !g.date || g.date >= t.left; }); }); } },
    { id: 'ystab', name: '친정에 비수', tier: 'silver', cat: '유소년 · 웃픈', hidden: true, how: '우리 유스 출신이 있는 팀에게 지기', test: function (d) { return (d.recent || []).some(function (g) { return g.res === 'L' && exAtClub(d, g.opp).some(function (t) { return !g.date || g.date >= t.left; }); }); } },
    { id: 'yblackhole', name: '임대 블랙홀', tier: 'silver', cat: '유소년 · 웃픈', how: '임대 보낸 유망주가 한 달 넘게 한 경기도 못 뜀', test: function (d) { return ((d.youth && d.youth.players) || []).some(function (p) { var l = (p.track && p.track.loans) || []; return p.onLoan && !(p.loanApps > 0) && l.length && d.gameDate && l[0].D && addDays(l[0].D, 30) <= d.gameDate; }); } },
    { id: 'y1min', name: '1분 데뷔', tier: 'silver', cat: '유소년 · 웃픈', how: '데뷔전 출전 시간 5분 이하 (그래도 데뷔는 데뷔)', test: function (d) { return yTracks(d).some(function (x) { var l = x.t.last; return l && x.t.firstApp === l.D && l.Games === 1 && l.Minutes <= 5; }); } },
    { id: 'yforever', name: '만년 유망주', tier: 'silver', cat: '유소년 · 웃픈', how: '21세가 넘도록 유스팀에 있는 C·D등급 선수', test: function (d) { return ((d.youth && d.youth.players) || []).some(function (p) { return !p.firstTeam && !p.onLoan && p.age >= 21 && /C|D/.test(p.grade || ''); }); } },
    { id: 'ysulk', name: '삐진 유망주', tier: 'silver', cat: '유소년 · 웃픈', how: '유망주가 라커룸 불만 명단에 오름', test: function (d) { var n = {}; ((d.youth && d.youth.players) || []).forEach(function (p) { n[p.name] = 1; }); return (d.issues || []).some(function (i) { return n[i.player]; }); } },
    // v5.0 more: youth pride, the painful ones, and the whole career.
    { id: 'yintakeboom', name: '인테이크 대박', tier: 'legend', cat: '유소년', how: '한 인테이크에서 S등급 2명', test: function (d) { return intakeNew(d).filter(function (p) { return p.grade === 'S'; }).length >= 2; } },
    { id: 'yintakeday', name: '첫 인테이크 데이', tier: 'bronze', cat: '유소년', how: 'Yagobi와 함께 유스 인테이크를 맞이하기', test: function (d) { return intakeNew(d).length >= 3; } },
    { id: 'ytopscorer', name: '유스 출신 득점왕', tier: 'legend', cat: '유소년', hidden: true, how: '유스 출신 선수가 리그 득점 1위 (시즌 종료 시)', test: function (d) { if (!d.seasonComplete) return false; var b = ((d.stats && d.stats.league) || []).filter(function (x) { return x.type === 'goals' || /골|득점|goal/i.test(x.title || x.name || ''); })[0], top = b && b.rows && b.rows[0]; return !!top && yTracks(d).some(function (x) { return (x.t.debut || x.t.cohort) && x.t.name === top.name; }); } },
    { id: 'ymvp', name: '유스 출신 MVP', tier: 'legend', cat: '유소년', how: '유스 출신 선수가 시즌 MVP (시즌 종료 시)', test: function (d) { var m = d.extras && d.extras.mvp && d.extras.mvp[0]; return d.seasonComplete && !!m && yTracks(d).some(function (x) { return (x.t.debut || x.t.cohort) && x.t.name === cleanName(m.name); }); } },
    { id: 'ykidcaptain', name: '꼬마 주장', tier: 'gold', cat: '유소년', how: '21세 이하 선수가 주장', test: function (d) { var c = d.youth && d.youth.captain; return !!c && (d.squad || []).some(function (p) { return p.name === c && p.age <= 21; }); } },
    { id: 'yfiveyears', name: '5년 개근', tier: 'gold', cat: '유소년', how: '유스 출신 선수가 5시즌 1군 출전', test: function (d) { return yTracks(d).some(function (x) { return (x.t.seasons || 0) >= 5; }); } },
    { id: 'yderbyhero', name: '유스 더비 영웅', tier: 'gold', cat: '유소년', how: '더비에서 유스 출신 선수가 골', test: function (d) { var rv = d.extras && d.extras.rival && d.extras.rival.team, g = (d.recent || [])[0]; return !!rv && !!g && g.opp === rv && yTracks(d).some(function (x) { return x.t.last && x.t.last.D >= g.date && x.t.last.Goals > 0 && (x.t.debut || x.t.cohort); }); } },
    { id: 'yglass', name: '유리 원석', tier: 'silver', cat: '유소년 · 웃픈', how: '유망주가 한 시즌에 세 번 다침', test: function (d) { var c = loadJson('yagobi.yinj.' + (d.career || d.club || '') + '|' + (d.season || ''), {}); return Object.keys(c).some(function (k) { return c[k] >= 3; }); } },
    { id: 'ycheap', name: '역대급 헐값 매각', tier: 'silver', cat: '유소년 · 웃픈', hidden: true, how: 'S·A급 유망주를 100만도 안 되는 돈에 (또는 공짜로) 보내기', test: function (d) { return yTracks(d).some(function (x) { return x.t.left && x.t.bestScore >= 77 && !(x.t.leftFeeRaw >= 1000000); }); } },
    { id: 'ynomad', name: '임대 미아', tier: 'silver', cat: '유소년 · 웃픈', how: '한 유망주가 임대로 세 구단을 떠돌기', test: function (d) { return yTracks(d).some(function (x) { return (x.t.loanClubs || 0) >= 3; }); } },
    { id: 'derbyking', name: '더비 킹', tier: 'gold', cat: '라이벌', how: '더비 3연승', test: function (d) { return derbyWins(d) >= 3; } },
    { id: 'firsttrophy', name: '무관 탈출', tier: 'gold', cat: '트로피', how: '감독 커리어 첫 트로피', test: function (d) { return (d.trophyTotal || 0) >= 1; } },
    { id: 'tenyears', name: '10년 근속', tier: 'legend', cat: '커리어', hidden: true, how: '한 클럽에서 10시즌', test: function (d) { var n = (d.seasonLines || []).filter(function (l) { return l.club === d.club; }).length; return n >= 10; } },
    { id: 'century', name: '승점 100', tier: 'legend', cat: '순위', hidden: true, how: '리그 승점 100점', test: function (d) { return d.status && d.status.points >= 100; } },
    // v5.2: results-only achievements (matches Yagobi saw this season, the league chart, the season lines).
    { id: 'ironwall', name: '철벽', tier: 'gold', cat: '수비', how: '5경기 연속 무실점 (모든 대회)', test: function (d) { return bestRun(seasonGames(d), function (m) { return m.ga === 0; }) >= 5; } },
    { id: 'awaybully', name: '원정 깡패', tier: 'gold', cat: '홈·원정', how: '원정 5연승 (모든 대회)', test: function (d) { return bestRun(seasonGames(d).filter(function (m) { return !m.home; }), function (m) { return m.res === 'W'; }) >= 5; } },
    { id: 'nemesis', name: '천적', tier: 'silver', cat: '라이벌', how: '같은 상대에게 5연승 (커리어 전체)', test: function (d) { var by = {}; recordMatches(d).forEach(function (m) { (by[m.opp] = by[m.opp] || []).push(m); }); return Object.keys(by).some(function (k) { return bestRun(by[k], function (m) { return m.res === 'W'; }) >= 5; }); } },
    { id: 'goals100', name: '100골 시즌', tier: 'legend', cat: '공격', how: '한 시즌 모든 대회 100골', test: function (d) { var g = 0; seasonGames(d).forEach(function (m) { g += m.gf || 0; }); return Math.max(g, (d.status && d.status.goalsFor) || 0) >= 100; } },
    { id: 'younguns', name: '영건즈', tier: 'gold', cat: '스쿼드', how: '출전 시간 기준 평균 나이 23세 이하로 리그 상위 4분의 1', test: function (d) { var st = d.status || {}, mins = 0, sum = 0; (d.squad || []).forEach(function (p) { if (p.minutes > 0 && p.age) { mins += p.minutes; sum += p.age * p.minutes; } }); return st.played >= 10 && mins > 0 && sum / mins <= 23 && st.position && st.size && st.position <= Math.max(1, Math.ceil(st.size / 4)); } },
    { id: 'bargain', name: '가성비 감독', tier: 'gold', cat: '경영', how: '이적 순지출 0 이하로 시즌을 상위 5분의 1로 마침', test: function (d) { var st = d.status || {}, net = d.market && d.market.netRaw; return d.seasonComplete && net != null && net <= 0 && st.position && st.size && st.position <= Math.max(1, Math.ceil(st.size / 5)); } },
    { id: 'staysup', name: '승격 후 잔류', tier: 'silver', cat: '순위', how: '승격한 첫 시즌에 잔류 성공', test: function (d) { var cs = d.careerSeasons || [], st = d.status || {}; var prev = cs.filter(function (c) { return c.season !== d.season; }).slice(-1)[0]; return d.seasonComplete && prev && prev.club === d.club && /승격/.test(prev.outcome || '') && st.position && st.size && st.position <= st.size - 3; } },
    { id: 'centurion', name: '센추리온', tier: 'gold', cat: '커리어', how: '감독 통산 리그 100승', test: function (d) { var w = 0, cur = false; (d.seasonLines || []).forEach(function (l) { w += l.won || 0; if (l.season === d.season && l.club === d.club) cur = true; }); if (!cur) w += (d.status && d.status.won) || 0; return w >= 100; } },
    { id: 'onenil', name: '1-0 장인', tier: 'silver', cat: '웃픈', how: '한 시즌 1-0 승리 5번', test: function (d) { return seasonGames(d).filter(function (m) { return m.res === 'W' && m.gf === 1 && m.ga === 0; }).length >= 5; } },
    { id: 'drawhoard', name: '무승부 수집가', tier: 'bronze', cat: '웃픈', how: '리그 3경기 연속 무승부', test: function (d) { return bestRun(leagueRes(d), function (r) { return r === 'D'; }) >= 3; } },
    { id: 'coaster', name: '롤러코스터', tier: 'silver', cat: '웃픈', how: '리그 3연승 바로 뒤에 3연패', test: function (d) { var r = leagueRes(d).join(''); return /WWWLLL/.test(r); } },
    { id: 'fallen', name: '디펜딩 챔피언의 몰락', tier: 'silver', cat: '웃픈', hidden: true, how: '리그 우승 다음 시즌에 강등권 (10경기 이상)', test: function (d) { var st = d.status || {}, prev = (d.seasonLines || []).filter(function (l) { return l.season !== d.season; }).slice(-1)[0]; return prev && prev.club === d.club && prev.pos === 1 && st.played >= 10 && st.size && st.position > st.size - 3; } },
    { id: 'slump', name: '슬럼프', tier: 'bronze', cat: '웃픈', how: '리그 7경기 연속 무승', test: function (d) { return bestRun(leagueRes(d), function (r) { return r !== 'W'; }) >= 7; } },
    { id: 'flop', name: '돈값 못한 영입', tier: 'bronze', cat: '웃픈', how: '그 시즌 최고 이적료 영입이 10경기도 못 뛰고 시즌 종료', test: function (d) { if (!d.seasonComplete) return false; var top = ((d.market && d.market.arrivals) || []).filter(function (a) { return !a.loan && a.amount > 0; }).sort(function (a, b) { return b.amount - a.amount; })[0]; if (!top) return false; var p = (d.squad || []).filter(function (s) { return (top.id != null && s.id === top.id) || s.name === top.player; })[0]; return !!p && (p.apps || 0) < 10; } },
  ];
  // Achievements from the saved window reports and the challenges.
  // Votes in the window reports that the player's later form proved right.
  function votesRight(d) {
    var perf = {}, n = 0; try { gradeSignings(d).forEach(function (x) { perf[cleanName(x.t.player)] = x.key; }); } catch (e) { return 0; }
    twAll(d).forEach(function (r) {
      if (!r.closedAt || (Date.parse(d.gameDate || '') - Date.parse(r.closedAt)) / 86400000 < 30) return;
      Object.keys(r.votes || {}).forEach(function (name) { var v = r.votes[name], now = perf[name]; if (!v || !now) return; if ((v === 'up' && /jackpot|hit|value|good|fine/.test(now)) || (v === 'down' && /flop|bust|disaster|meh/.test(now))) n++; });
    });
    return n;
  }
  function twAll(d) { var all = savedWindows(d); return Object.keys(all).map(function (k) { return all[k]; }); }
  function twBuys(d) { var out = []; twAll(d).forEach(function (r) { (r.buys || []).forEach(function (b) { out.push(b); }); }); return out; }
  yAch.push(
    { id: 'twgod', name: '협상의 신', tier: 'gold', cat: '이적시장', how: '한 이적시장에서 3명 이상 영입, 모두 헐값·가성비·공짜', test: function (d) { return twAll(d).some(function (r) { var b = r.buys || []; return b.length >= 3 && b.every(function (x) { return /steal|bargain|free/.test(x.key); }); }); } },
    { id: 'twgrade', name: '이적시장의 신', tier: 'legend', cat: '이적시장', hidden: true, how: '이적시장 결산 S등급', test: function (d) { return twAll(d).some(function (r) { return r.grade && r.grade[0] === 'S'; }); } },
    { id: 'twtrader', name: '장사꾼', tier: 'silver', cat: '이적시장', how: '몸값의 1.5배 이상 받고 선수 판매', test: function (d) { return twAll(d).some(function (r) { return (r.sells || []).some(function (x) { return x.key === 'cashin'; }); }); } },
    { id: 'twspree', name: '폭풍 영입', tier: 'silver', cat: '이적시장', how: '한 이적시장에서 6명 이상 영입', test: function (d) { return twAll(d).some(function (r) { return (r.buys || []).length >= 6; }); } },
    { id: 'twreverse', name: '반전의 주인공', tier: 'gold', cat: '이적시장', how: '"비싸게 샀다"던 영입이 대박·성공으로 평가 반전', test: function (d) { return twBuys(d).some(function (b) { return b.rev === 'up'; }); } },
    { id: 'twripoff', name: '바가지 피해자', tier: 'bronze', cat: '이적시장 · 웃픈', how: '몸값의 1.6배 넘게 주고 영입 (사기당했다)', test: function (d) { return twBuys(d).some(function (b) { return b.key === 'ripoff'; }); } },
    { id: 'twbust', name: '먹튀 확정', tier: 'bronze', cat: '이적시장 · 웃픈', how: '싸게 잘 샀다던 영입이 폭망으로 판정', test: function (d) { return twBuys(d).some(function (b) { return b.rev === 'down'; }); } },
    { id: 'twpanic', name: '패닉 바이', tier: 'bronze', cat: '이적시장 · 웃픈', how: '마감 이틀 전 이후에 비싸게 영입', test: function (d) { return twAll(d).some(function (r) { return (r.buys || []).some(function (b) { return /pricey|ripoff/.test(b.key) && b.date && r.to && (Date.parse(r.to) - Date.parse(b.date)) / 86400000 <= 2; }); }); } },
    { id: 'twfire', name: '파이어 세일', tier: 'bronze', cat: '이적시장 · 웃픈', how: '한 이적시장에서 4명 이상을 헐값 매각·자유 이적으로 보냄', test: function (d) { return twAll(d).some(function (r) { return (r.sells || []).filter(function (x) { return x.key === 'cheap' || x.key === 'free'; }).length >= 4; }); } },
    { id: 'giantwake', name: '잠자던 거인', tier: 'gold', cat: '커리어', how: '한 클럽에서 승격 2번', test: function (d) { var by = {}; (d.careerSeasons || []).forEach(function (c) { if (/승격/.test(c.outcome || '')) by[c.club] = (by[c.club] || 0) + 1; }); return Object.keys(by).some(function (k) { return by[k] >= 2; }); } },
    { id: 'twoleagues', name: '펜타곤의 첫 꼭짓점', tier: 'gold', cat: '커리어', how: '서로 다른 두 리그에서 우승', test: function (d) { var w = {}; (d.seasonLines || []).forEach(function (l) { if (l.pos === 1 && (l.season !== d.season || d.seasonComplete)) w[l.division] = 1; }); return Object.keys(w).length >= 2; } },
    { id: 'rebuild', name: '명문 재건', tier: 'legend', cat: '순위', hidden: true, how: '강등권 예상 팀으로 리그 6위 안에 시즌 마감', test: function (d) { var st = d.status || {}; return d.seasonComplete && d.media && st.size && d.media > st.size - 3 && st.position <= 6; } },
    { id: 'lastday', name: '바뀐 엔딩', tier: 'gold', cat: '순위', hidden: true, how: '마지막 라운드에서 순위가 바뀌어 우승', test: function (d) { var r = ((d.chart && d.chart.rounds) || []).filter(function (x) { return x.pos; }); return d.seasonComplete && r.length >= 2 && r[r.length - 1].pos === 1 && r[r.length - 2].pos > 1; } },
    { id: 'lastdaysad', name: '마지막 날의 악몽', tier: 'bronze', cat: '웃픈', hidden: true, how: '마지막 라운드에서 강등권으로 떨어짐', test: function (d) { var st = d.status || {}, r = ((d.chart && d.chart.rounds) || []).filter(function (x) { return x.pos; }), cut = (st.size || 20) - 3; return d.seasonComplete && r.length >= 2 && r[r.length - 1].pos > cut && r[r.length - 2].pos <= cut; } },
    { id: 'defgoals', name: '골 넣는 수비진', tier: 'silver', cat: '웃픈', how: '수비수가 팀 최다 득점자 (5골 이상)', test: function (d) { var top = (d.squad || []).slice().sort(function (a, b) { return b.goals - a.goals; })[0]; return !!top && top.goals >= 5 && /^(D|CB|LB|RB|WB|LWB|RWB|DC|DL|DR)/.test(String(posName(top.pos) || top.pos || '')); } },
    { id: 'nilnil', name: '0-0 지옥', tier: 'bronze', cat: '웃픈', how: '한 시즌 0-0 무승부 5번', test: function (d) { return seasonGames(d).filter(function (m) { return m.gf === 0 && m.ga === 0; }).length >= 5; } },
    { id: 'punchbag', name: '동네북', tier: 'bronze', cat: '웃픈', how: '같은 상대에게 3연패 (커리어 전체)', test: function (d) { var by = {}; recordMatches(d).forEach(function (m) { (by[m.opp] = by[m.opp] || []).push(m); }); return Object.keys(by).some(function (k) { return bestRun(by[k], function (m) { return m.res === 'L'; }) >= 3; }); } },
    { id: 'comeback', name: '기사회생', tier: 'silver', cat: '웃픈', how: '리그 6경기 무승 뒤 바로 3연승 (경질설 잠재우기)', test: function (d) { return /[DL]{6}WWW/.test(leagueRes(d).join('')); } },
    { id: 'rewinder', name: '추억 여행', tier: 'bronze', cat: '스토리', how: '시즌 리와인드를 끝까지 보기', test: function (d) { return !!loadJson('yagobi.rewound.' + (d.career || d.club || ''), null); } },
    { id: 'localhero', name: '동네 영웅', tier: 'gold', cat: '스쿼드', how: '시즌 출전 시간의 80% 이상을 자국 선수로 채우고 시즌 완주', test: function (d) { var sh = localShare(d); return !!d.seasonComplete && sh != null && sh >= 80; } },
    { id: 'foreignlegion', name: '외인 군단', tier: 'bronze', cat: '스쿼드 · 웃픈', how: '자국 선수 출전 시간 15% 미만 (10경기 이상)', test: function (d) { var sh = localShare(d); return sh != null && sh < 15 && (d.status || {}).played >= 10; } },
    { id: 'prophet', name: '선견지명', tier: 'gold', cat: '이적시장', how: '이적시장 결산의 👍/👎 예측 3번 적중', test: function (d) { return votesRight(d) >= 3; } },
    { id: 'chone', name: '챌린저', tier: 'gold', cat: '챌린지', how: 'Yagobi 챌린지 하나 완료', test: function (d) { return (chState(d).done || []).length >= 1; } },
    { id: 'chthree', name: '챌린지 마스터', tier: 'legend', cat: '챌린지', hidden: true, how: 'Yagobi 챌린지 3개 완료', test: function (d) { return (chState(d).done || []).length >= 3; } }
  );
  // This season's matches as Yagobi saw them (all competitions, oldest first).
  function seasonGames(d) { return recordMatches(d).filter(function (m) { return m.club === (d.club || '') && m.season === (d.season || ''); }); }
  // The league results in order (W/D/L), from the season chart: complete even on days Yagobi was closed.
  function leagueRes(d) { return ((d.chart && d.chart.rounds) || []).map(function (r) { return r.res; }).filter(function (r) { return r === 'W' || r === 'D' || r === 'L'; }); }
  function bestRun(list, ok) { var best = 0, run = 0; list.forEach(function (x) { run = ok(x) ? run + 1 : 0; if (run > best) best = run; }); return best; }
  function trophiesThisSeason(d) {
    var n = (d.cupRuns || []).filter(function (c) { return c.status === 'winner'; }).length;
    if (d.seasonComplete && d.status && d.status.position === 1) n++;
    return n;
  }
  // Yagobi achievements belong to the career (the save): kept across seasons and club moves.
  // Earlier builds kept them per season and club; those are merged in once.
  function yAchKey(d) { return 'yagobi.yachc.' + (d.career || d.club || ''); }
  function yEarned(d) {
    var key = yAchKey(d), got = loadJson(key, null);
    if (got) return got;
    got = {};
    try {
      var prefix = 'yagobi.yach.' + (d.career ? d.career + '|' : '');
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(prefix) === 0 && (d.career || k.indexOf('yagobi.yach.' + (d.club || '') + '|') === 0)) { var old = loadJson(k, {}); Object.keys(old).forEach(function (id) { if (!got[id]) got[id] = old[id]; }); }
      }
    } catch (e) { }
    saveJson(key, got);
    return got;
  }
  function checkYagobiAch(d, quiet) {
    var got = yEarned(d), changed = false;
    yAch.forEach(function (a) {
      if (got[a.id]) return;
      var ok = false; try { ok = !!a.test(d); } catch (e) { ok = false; }
      if (!ok) return;
      got[a.id] = d.gameDate || true; changed = true;
      if (!quiet) {
        var x = { name: a.name, tier: a.tier, detail: a.how, category: 'Yagobi 업적 · ' + a.cat, first: false, view: a.cat.indexOf('유소년') === 0 ? 'youth' : 'ach' };
        rememberAch(d, x); if (achPopOn()) celebrate(x);
      }
    });
    if (changed) saveJson(yAchKey(d), got);
  }
  function yAchCard(d) {
    var got = yEarned(d), n = Object.keys(got).length;
    return '<div class="card yach"><h3>Yagobi 업적<small>' + n + ' / ' + yAch.length + ' · 숨겨진 업적은 달성하면 공개</small></h3><div class="badges">' + yAch.map(function (a) {
      var on = !!got[a.id], hide = a.hidden && !on;
      return '<div class="badge ' + (on ? a.tier : 'locked') + '"><span class="c">' + esc(a.cat) + (on && typeof got[a.id] === 'string' ? ' · ' + ymd(got[a.id]) : '') + '</span><b>' + (hide ? '???' : esc(a.name)) + '</b><p>' + (hide ? '숨겨진 업적이에요. 조건은 달성하면 공개돼요.' : esc(a.how)) + '</p></div>';
    }).join('') + '</div></div>';
  }

  // ── Manager level and season missions (from the season report) ──
  function levelCard(d, compact) {
    var l = d.level; if (!l) return '';
    var ladder = (l.ladder || []).map(function (t, i) { return '<span class="' + (i < l.reached ? 'on' : '') + '">' + esc(t) + '</span>'; }).join('');
    return '<div class="card lvcard"><div class="lv-top"><div class="lv-badge"><small>Lv.</small>' + l.level + '</div><div class="lv-main"><span class="lv-kick">감독 레벨</span><b>' + esc(l.title || '') + '</b>'
      + (l.specialty ? '<em>' + esc(l.specialty) + '</em>' : '') + bar(l.progress) + '<span class="lv-xp">' + esc(l.xp || '') + (l.next ? ' · ' + esc(l.next) : '') + '</span></div></div>'
      + (l.levelUp ? '<div class="lv-up">🎉 ' + esc(l.levelUp) + '</div>' : '')
      + (!compact && (l.parts || []).length ? '<div class="lv-parts">' + l.parts.map(function (p) { return '<span>' + esc(p) + '</span>'; }).join('') + '</div>' : '')
      + (!compact && ladder ? '<div class="lv-ladder">' + ladder + '</div>' : '') + '</div>';
  }
  function missionsCard(d) {
    var ms = d.missions || []; if (!ms.length) return '';
    var done = ms.filter(function (m) { return m.state > 0; }).length;
    return '<div class="card missions"><h3>시즌 미션<small>' + done + ' / ' + ms.length + ' 달성</small></h3><div class="ms-list">' + ms.map(function (m) {
      var cls = m.state > 0 ? 'ok' : m.state < 0 ? 'no' : 'go';
      var medal = /전설|legend/i.test(m.goal || '') ? '💜' : /금|gold/i.test(m.goal || '') ? '🥇' : /은|silver/i.test(m.goal || '') ? '🥈' : /동|bronze/i.test(m.goal || '') ? '🥉' : '🎯';
      return '<div class="ms ' + cls + '"><span class="ms-ic" title="' + (m.state > 0 ? '달성' : m.state < 0 ? '실패' : '진행 중 · 목표 ' + esc(m.goal || '')) + '">' + (m.state > 0 ? '✓' : m.state < 0 ? '✗' : medal) + '</span><div><b>' + esc(m.name) + '</b><span>' + esc([m.goal, m.status].filter(Boolean).join(' · ')) + '</span>' + (m.how ? '<em>' + esc(m.how) + '</em>' : '') + '</div></div>';
    }).join('') + '</div></div>';
  }

  // ── Milestones: what is about to happen ──
  function milestonesCard(d) {
    var items = [], steps = [5, 10, 15, 20, 25, 30, 40, 50];
    function nextStep(v, list) { for (var i = 0; i < list.length; i++) if (list[i] > v) return list[i]; return null; }
    (d.squad || []).forEach(function (p) {
      var g = nextStep(p.goals, steps); if (g && p.goals > 0 && g - p.goals <= 2) items.push({ w: g - p.goals, t: '<b>' + esc(p.name) + '</b> 시즌 ' + g + '골까지 <em>' + (g - p.goals) + '골</em>', id: p.id, n: p.name });
      var a = nextStep(p.assists, steps); if (a && p.assists > 0 && a - p.assists <= 1) items.push({ w: a - p.assists + 0.5, t: '<b>' + esc(p.name) + '</b> 시즌 ' + a + '도움까지 <em>' + (a - p.assists) + '개</em>', id: p.id, n: p.name });
      var ap = nextStep(p.apps, [10, 20, 30, 40, 50, 60]); if (ap && p.apps > 0 && ap - p.apps <= 1) items.push({ w: 1.5, t: '<b>' + esc(p.name) + '</b> 시즌 ' + ap + '경기 출전까지 <em>' + (ap - p.apps) + '경기</em>', id: p.id, n: p.name });
    });
    var s = d.status || {};
    if (s.goalsFor != null) { var tg = nextStep(s.goalsFor, [25, 50, 75, 100, 125]); if (tg && tg - s.goalsFor <= 4) items.push({ w: 0.8, t: '팀 리그 <b>' + tg + '골</b>까지 <em>' + (tg - s.goalsFor) + '골</em>' }); }
    if (s.points != null) { var tp = nextStep(s.points, [40, 50, 60, 70, 80, 90, 100]); if (tp && tp - s.points <= 3 && s.remaining) items.push({ w: 0.7, t: '리그 승점 <b>' + tp + '점</b>까지 <em>' + (tp - s.points) + '점</em>' }); }
    if (s.winRun >= 2) items.push({ w: 0.6, t: '<b>' + s.winRun + '연승</b> 중 · 다음 경기 이기면 ' + (s.winRun + 1) + '연승' });
    if (s.unbeatenRun >= 4) items.push({ w: 0.9, t: '<b>' + s.unbeatenRun + '경기 무패</b> 진행 중' });
    if (!items.length) return '';
    items.sort(function (a, b) { return a.w - b.w; });
    return '<div class="card"><h3>이정표 카운트다운<small>곧 나올 기록</small></h3><div class="miles">' + items.slice(0, 7).map(function (x) {
      return '<div class="mile"' + (x.n ? ' data-pid="' + esc(x.n) + '"' : '') + '>' + (x.n ? faceHtml(x.id, x.n) : '<span class="initials">🎯</span>') + '<span>' + x.t + '</span></div>';
    }).join('') + '</div></div>';
  }

  // ── Story view: the paper, fans, rival, MVP race, styles, trophy room ──
  // Korean particle after a name: 이/가, 은/는, 을/를 (by the last letter's final consonant). Latin names by
  // how they are read in Korean: -l/-m/-n/-ng end on a consonant (Bale 베일, Adam 애덤), -r/-er do not (Weber 베버).
  function jos(w, a, b) { var c = (w || '').charCodeAt((w || '').length - 1); var has = c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 !== 0 : /([lmn]|ng|[013678])$/i.test(w || ''); return (w || '') + (has ? a : b); }
  // 으로/로 after a name: 로 after a vowel or ㄹ, 으로 after any other final consonant (셀틱으로, 리즈로, 바르셀로나로).
  function ro(w) { w = w || ''; var c = w.charCodeAt(w.length - 1); var f = c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 : /([mn]|ng|[0368])$/i.test(w) ? 1 : 0; return w + (f && f !== 8 ? '으로' : '로'); }
  // Studio pundits: invented characters (not real people), each with a voice — the hard-to-please
  // ex-defender, the calm tactician, the ex-striker who loves a forward.
  // Invented people get foreign names: a Korean name in an English league reads oddly. An AI-written reporter or
  // columnist with a Korean-style name (two to four Hangul syllables, no space) is shown under a fixed foreign one.
  var FAKE_NAMES = ['톰 하퍼', '루카 베네티', '올리버 그랜트', '마르코 리날디', '에밀 요한손', '다니엘 코스타', '제임스 휘트모어', '피터 반더미어', '앙투안 르블랑', '세바스티안 크루거', '닉 캘러핸', '라파엘 모레노', '헬렌 매커보이', '소피아 린드', '클라라 뒤발', '이사벨 마르케스'];
  function fakeName(n) { n = String(n || '').trim(); return /^[가-힣]{2,4}$/.test(n) ? FAKE_NAMES[seedOf(n) % FAKE_NAMES.length] : n; }
  var PUNDITS = [
    { name: '마틴 크레인', role: '전 국가대표 센터백 · 독설 담당', icon: '🌶️' },
    { name: '토마스 벨', role: '전 미드필더 · 전술 분석', icon: '🧠' },
    { name: '레오 파딘', role: '전 스트라이커 · 공격수 편', icon: '⚡' },
    { name: '킥킥TV 잭', role: '구독자 120만 축구 유튜버', icon: '📱' },
    { name: '데이브 머튼', role: '전 골키퍼 · 유쾌한 진행자', icon: '🧤' },
  ];
  function punditTakes(d, pick) {
    var s = d.status || {}, r = d.records || {}, club = d.club || '이 팀', form = s.form || '', sq = d.squad || [];
    var lossRun = 0; for (var i = form.length - 1; i >= 0 && form[i] === 'L'; i--) lossRun++;
    var lg = (d.table || []).filter(function (x) { return x.played; }), mine = (d.table || []).filter(function (x) { return x.mine; })[0] || {};
    var avgGa = lg.length ? lg.reduce(function (t, x) { return t + x.ga / x.played; }, 0) / lg.length : null, myGa = mine.played ? mine.ga / mine.played : null;
    var top = sq.slice().sort(function (a, b) { return b.goals - a.goals; })[0], share = top && s.goalsFor ? top.goals / s.goalsFor : 0, tn = top ? cleanName(top.name) : '';
    var crane, bell, leo;
    // The hard one: finds the problem even in a good week.
    crane = s.winRun >= 3 ? pick(['연승? 좋죠. 근데 상대 명단 보셨어요? 진짜 시험은 이제부터입니다.', s.winRun + '연승 했다고 우승 퍼레이드 준비하는 팬들, 제발 진정하세요.', '이기고는 있는데 수비 라인 간격은 여전히 엉망이에요. 운이 다할 때를 조심해야죠.'], 31)
      : lossRun >= 2 ? pick(['지금 이 팀엔 리더가 없어요. 실점하면 다들 고개부터 숙입니다.', lossRun + '연패요? 라커룸에서 누가 소리 좀 질러야 할 때예요.', '전술 문제 아니에요. 태도 문제예요. 뛰는 양부터 다시 보세요.'], 32)
      : avgGa != null && myGa != null && myGa > avgGa + 0.2 ? pick(['경기당 ' + num(myGa, 1) + '골 먹는 팀이 위를 본다고요? 수비부터 사 오세요.', '세트피스 수비 보면 한숨만 나옵니다. 저 시절엔 저렇게 안 했어요.'], 33)
      : pick(['나쁘지 않아요. 근데 "나쁘지 않다"로는 아무것도 못 얻습니다.', '숫자는 괜찮은데, 큰 경기에서 보여 준 게 뭐가 있죠?', club + ', 아직 저는 안 믿습니다. 증명해 보세요.'], 34);
    // The calm analyst: one reason, explained.
    bell = r.home && r.away && r.home.played && r.away.played && Math.abs((r.home.won * 3 + r.home.drawn) / r.home.played - (r.away.won * 3 + r.away.drawn) / r.away.played) >= 0.6
      ? '홈과 원정 승점 차이가 꽤 큽니다. ' + ((r.home.won * 3 + r.home.drawn) / r.home.played > (r.away.won * 3 + r.away.drawn) / r.away.played ? '원정에서 라인을 너무 내리는 게 보여요.' : '홈에서 오히려 조급해 보입니다.')
      : s.unbeatenRun >= 5 ? s.unbeatenRun + '경기 무패의 비결은 간격 유지예요. 수비와 미드필드 사이가 정말 촘촘합니다.'
      : pick(['전환 속도가 좋아졌어요. 공을 뺏고 세 번 안에 슈팅까지 가는 장면이 늘었습니다.', '빌드업에서 한 명이 더 내려와 주는 게 효과를 보고 있어요.', '측면 의존도가 높아요. 중앙에서 한 번 더 찔러 줄 선수가 필요합니다.'], 35);
    // The ex-striker: talks about the goals.
    leo = top && top.goals && share >= 0.4 ? pick([tn + ' 없으면 이 팀 골 어디서 나와요? 진지하게 걱정됩니다.', '팀 골의 ' + Math.round(share * 100) + '%가 ' + tn + '예요. 스트라이커로서 부럽고, 감독으로서 무섭죠.'], 36)
      : top && top.goals >= 10 ? pick([tn + ', 박스 안 움직임이 진짜 클래스예요. 저 나이 때 저보다 낫네요.', '시즌 ' + top.goals + '골! ' + tn + '는 이미 이 리그 수비수들 악몽입니다.'], 37)
      : (s.goalsFor || 0) / Math.max(1, s.played || 1) < 1.1 ? pick(['골이 너무 안 나와요. 스트라이커한테 공이 안 가는 게 문제예요.', '찬스 만드는 건 되는데 마무리가… 슈팅 연습 좀 더 하세요.'], 38)
      : pick(['공격은 재밌어요. 보는 맛이 있는 팀입니다.', '득점 루트가 다양해진 게 제일 반가워요.'], 39);
    // The influencer: hype, memes, the comment section.
    var kid = null; try { kid = yTracks(d).filter(function (x) { return x.p && x.p.firstTeam && (x.p.mins || 0) > 0; }).sort(function (a, b) { return (b.p.mins || 0) - (a.p.mins || 0); })[0]; } catch (e) { kid = null; }
    var haru = s.winRun >= 3 ? pick(['여러분 이거 실화입니까?? ' + club + ' ' + s.winRun + '연승, 썸네일 이미 만들었습니다 🔥', '라이브 댓글창이 "우승각"으로 도배됐어요. 저도 살짝 믿기 시작함 ㅋㅋ'], 41)
      : lossRun >= 2 ? pick(['오늘 라이브 댓글창 폭발했어요… 감독님 해명 영상 기다립니다 😇', lossRun + '연패 기념 "이 팀 왜 이럴까" 분석 영상 올라갑니다. 조회수는 늘 이럴 때 나와요'], 42)
      : kid ? pick([kid.p.age + '세 ' + cleanName(kid.p.name) + ' 하이라이트 조회수 터졌어요. 다음 영상 주인공 확정!', '요즘 구독자들 질문 1위: "' + cleanName(kid.p.name) + ' 진짜 크나요?" 제 대답은… 영상에서!'], 43)
      : pick(['구독자분들 반응 딱 반반이에요. 다음 경기 보고 "찐"인지 판단합시다', '이 팀 경기는 편집할 장면이 많아서 좋아요. 지루할 틈이 없음 ㅋㅋ'], 44);
    // The ex-keeper host: light, about the goalmouth.
    var dave = (r.cleanSheets || 0) >= 5 ? pick(['무실점 ' + r.cleanSheets + '경기요? 골키퍼 출신으로서 장갑 벗고 박수 칩니다 👏', '골키퍼가 심심한 팀은 좋은 팀이에요. 요즘 이 팀 골키퍼는 하품 중일걸요'], 45)
      : (s.goalsAgainst || 0) / Math.max(1, s.played || 1) >= 1.6 ? pick(['골키퍼한테 커피라도 사 줘야 해요. 저렇게 많이 막아도 이렇게 먹는다니까요', '저였으면 벌써 수비수들한테 소리 질렀습니다. 아, 그래서 제가 은퇴했나?'], 46)
      : pick(['오늘의 결론: 축구는 골 넣는 쪽이 이깁니다. 네, 저 진행자 맞아요 😄', '분석은 토마스가 하고요, 저는 그냥 즐기겠습니다. 재밌는 팀이에요!'], 47);
    return [[PUNDITS[0], crane], [PUNDITS[1], bell], [PUNDITS[2], leo], [PUNDITS[3], haru], [PUNDITS[4], dave]];
  }
  // The studio page beyond the quotes: today's debate with a show of hands, a report card, the panel's score calls.
  function studioExtra(d, pick, cast) {
    var s = d.status || {}, club = d.club || '이 팀', sq = d.squad || [], pos = s.position, size = s.size || 20, media = d.media, out = '';
    if (!s.played) return '';
    var top = sq.slice().sort(function (x, y) { return (y.goals || 0) - (x.goals || 0); })[0], share = top && s.goalsFor ? Math.round((top.goals || 0) * 100 / s.goalsFor) : 0;
    var stage = s.remaining != null ? s.played / Math.max(1, s.played + s.remaining) : 0.5, form = s.form || '';
    var f5 = form.slice(-5), fp = (f5.match(/W/g) || []).length * 3 + (f5.match(/D/g) || []).length;
    // Topic and how strongly the numbers back "yes" (0..1); each panellist leans on that plus their own temper.
    var topic, lean;
    if (pos && pos > size - 3) { topic = jos(club, '은', '는') + ' 강등을 피할 수 있을까?'; lean = fp >= 7 ? 0.65 : 0.35; }
    else if (share >= 40 && top) { topic = cleanName(top.name) + ' 의존도, 이대로 괜찮은가?'; lean = 0.35; }
    else if (media && pos && media - pos >= 5) { topic = club + '의 돌풍, 시즌 끝까지 갈까?'; lean = fp >= 9 ? 0.7 : 0.5; }
    else if (media && pos && pos - media >= 5) { topic = '지금 감독에게 시간을 더 줘야 할까?'; lean = fp >= 7 ? 0.65 : 0.4; }
    else if (pos && pos <= 4 && stage >= 0.4) { topic = jos(club, '은', '는') + ' 끝까지 ' + (pos === 1 ? '1위를 지킬' : '4위 안에 남을') + ' 수 있을까?'; lean = fp >= 9 ? 0.7 : 0.5; }
    else { topic = '지금 ' + (pos || '?') + '위, 실력일까 운일까?'; lean = 0.5; }
    var temper = [-0.3, 0, 0.2, 0.05, 0.25], yesL = ['숫자가 그렇게 말합니다. 인정할 건 인정해야죠.', '데이터로 보면 그렇습니다. 표본도 충분해요.', '당연하죠! 요즘 이 팀은 보는 맛이 있어요.', '구독자 투표도 그쪽이 우세였어요.', '저는 낙관론자라서요. 네, 그렇게 봅니다.'],
      noL = ['아직 멀었습니다. 저는 안 믿어요.', '판단하기엔 이릅니다. 몇 경기 더 봐야 해요.', '글쎄요, 저는 더 보여 줘야 믿겠습니다.', '댓글은 반반인데, 저는 반대에 한 표요.', '에이, 김칫국은 천천히 마십시다.'];
    var votes = cast.map(function (c, i) { var k = i % 5, yes = lean + temper[k] + (pick([-0.12, 0, 0.12], 60 + i)) >= 0.5; return { c: c, yes: yes, t: yes ? yesL[k] : noL[k] }; });
    var ny = votes.filter(function (v) { return v.yes; }).length;
    out += '<h5 class="pp-h">🔥 오늘의 논쟁</h5><div class="pp-debate"><b class="pp-topic">“' + esc(topic) + '”</b><div class="pp-votes">' + votes.map(function (v) {
      return '<div class="' + (v.yes ? 'y' : 'n') + '"><i>' + (v.yes ? '⭕' : '❌') + '</i><span><b>' + esc(v.c.name) + '</b>' + esc(v.t) + '</span></div>'; }).join('')
      + '</div><p class="pp-verdict">스튜디오 판정 <b>' + (ny > votes.length - ny ? '그렇다' : ny < votes.length - ny ? '아니다' : '팽팽') + '</b> · ⭕ ' + ny + ' : ❌ ' + (votes.length - ny) + '</p></div>';
    // Report card from the table: attack, defence, form, against expectations.
    var lg = (d.table || []).filter(function (x) { return x.played; }), me = lg.filter(function (x) { return x.mine; })[0];
    var gr = function (rank, n) { var q = n > 1 ? (rank - 1) / (n - 1) : 0.5; return q <= 0.1 ? 'A+' : q <= 0.25 ? 'A' : q <= 0.45 ? 'B' : q <= 0.65 ? 'C' : q <= 0.85 ? 'D' : 'F'; };
    if (me && lg.length >= 6) {
      var gfR = 1 + lg.filter(function (x) { return x.gf / x.played > me.gf / me.played; }).length, gaR = 1 + lg.filter(function (x) { return x.ga / x.played < me.ga / me.played; }).length;
      var cards = [['공격', gr(gfR, lg.length), '득점 리그 ' + gfR + '위'], ['수비', gr(gaR, lg.length), '실점 적은 순 ' + gaR + '위'],
        ['최근 흐름', f5.length >= 3 ? (fp >= 13 ? 'A+' : fp >= 10 ? 'A' : fp >= 7 ? 'B' : fp >= 5 ? 'C' : fp >= 3 ? 'D' : 'F') : '–', f5.length ? '최근 ' + f5.length + '경기 승점 ' + fp : '경기 전'],
        ['기대 대비', media && pos ? (media - pos >= 6 ? 'A+' : media - pos >= 3 ? 'A' : media - pos >= 0 ? 'B' : media - pos >= -3 ? 'C' : media - pos >= -6 ? 'D' : 'F') : '–', media && pos ? '예상 ' + media + '위 → 지금 ' + pos + '위' : '시즌 전 예상 없음']];
      out += '<h5 class="pp-h">📝 스튜디오 채점표</h5><div class="pp-grades">' + cards.map(function (c) { return '<div class="g' + c[1].charAt(0) + '"><span>' + c[0] + '</span><b>' + c[1] + '</b><small>' + esc(c[2]) + '</small></div>'; }).join('') + '</div>';
    }
    // Score calls for the next match (the prediction game's panel).
    try {
      var st = loadJson(pgKey(d), null), g = (d.next || [])[0], calls = st && g ? st.open[g.date + '|' + g.opp] : null;
      if (calls && calls.length) out += '<h5 class="pp-h">🔮 다음 경기 예상 스코어 <small>' + (g.home ? '홈 ' : '원정 ') + esc(g.opp) + '</small></h5><div class="pp-calls">' + calls.map(function (c) { var pp = PUNDITS[c.who]; return '<div class="' + (c.gf > c.ga ? 'w' : c.gf < c.ga ? 'l' : 'd') + '"><i>' + pp.icon + '</i><b>' + c.gf + '-' + c.ga + '</b><small>' + esc(pp.name) + '</small></div>'; }).join('') + '</div>';
    } catch (e) { }
    try { out += paperPundTableHtml(d); } catch (e) { }
    out += '<p class="pp-signoff">' + pick(['진행자: “오늘 스튜디오는 여기까지입니다. 다음 경기가 끝나면 다시 모이겠습니다.”', '진행자: “의견이 갈리네요. 답은 결국 다음 경기가 알려 주겠죠. 시청해 주셔서 고맙습니다.”', '진행자: “말은 여기까지, 이제 공이 말할 차례입니다. 다음 방송에서 뵙겠습니다.”'], 61) + '</p>';
    return out;
  }
  function punditHtml(d, pick) {
    // AI edition: the AI's own studio panel (invented pundits) when it has written one.
    var ai = null; try { ai = aiOn(d) && d.ai.pundits && d.ai.pundits.length ? d.ai.pundits : null; } catch (e) { ai = null; }
    if (ai) {
      // The AI writes the lines; the people are the studio's own cast, the same names as in the score calls,
      // the pundits' table and the SNS feed (the AI's order: the hard one, the analyst, the striker, the host).
      var castAi = [PUNDITS[0], PUNDITS[1], PUNDITS[2], PUNDITS[4], PUNDITS[3]];
      return '<div class="pp-studio"><h5 class="pp-h">스튜디오 한마디 <small>(가상 해설진 · AI가 쓴 글)</small></h5>' + ai.slice(0, 4).map(function (x, i) {
        var c = castAi[i];
        return '<div class="pp-pundit"><span class="pp-pic">' + c.icon + '</span><div><b>' + esc(c.name) + ' <em>' + esc(c.role) + '</em></b><p>“' + esc(x.text || '') + '”</p></div></div>';
      }).join('') + (function () { try { return studioExtra(d, pick, PUNDITS); } catch (e) { return ''; } })() + '</div>';
    }
    var takes = punditTakes(d, pick);
    // The hard one always, and two of the other four (a different pair on different days).
    var a = pick([1, 2, 3, 4], 40), b = [1, 2, 3, 4].filter(function (x) { return x !== a; })[pick([0, 1, 2], 48)];
    var pair = [takes[0], takes[a], takes[b]];
    return '<div class="pp-studio"><h5 class="pp-h">스튜디오 한마디 <small>(가상 해설진)</small></h5>' + pair.map(function (t) {
      return '<div class="pp-pundit"><span class="pp-pic">' + t[0].icon + '</span><div><b>' + esc(t[0].name) + ' <em>' + esc(t[0].role) + '</em></b><p>“' + esc(t[1]) + '”</p></div></div>';
    }).join('') + (function () { try { return studioExtra(d, pick, PUNDITS); } catch (e) { return ''; } })() + '</div>';
  }
  // One line on a deal from the studio (the window report).
  function punditOnDeal(key, name) {
    var h = 0; for (var i = 0; i < (name || '').length; i++) h = (h * 31 + name.charCodeAt(i)) % 9973;
    var lines = {
      steal: [['마틴 크레인', '솔직히 이 가격이면 제가 협상 테이블에 앉아도 사인했겠어요.'], ['토마스 벨', '가격 대비 효율로는 이번 이적시장 최고 수준입니다.'], ['킥킥TV 잭', '이건 "이적시장 꿀딜 TOP10" 1위 각입니다 🔥']],
      bargain: [['토마스 벨', '적은 돈으로 필요한 자리를 정확히 메웠어요.'], ['레오 파딘', '이런 영입이 시즌 끝에 효자 노릇 합니다.']],
      fair: [['토마스 벨', '시세대로 샀어요. 이제 활약만 남았죠.'], ['마틴 크레인', '평범한 거래예요. 평범하게 끝나지 않길 바랍니다.']],
      pricey: [['마틴 크레인', '이 돈이면 저 선수 두 명은 샀어요. 누가 협상했는지 궁금하네요.'], ['레오 파딘', '비싸게 샀으면 그만큼 골로 갚아야죠. 부담 클 겁니다.']],
      ripoff: [['마틴 크레인', '이건 영입이 아니라 기부예요. 상대 구단 오늘 파티합니다.'], ['토마스 벨', '몸값의 두 배 가까이… 데이터로는 설명이 안 되는 거래예요.'], ['킥킥TV 잭', '댓글창 반응: "단장 계정 해킹당함?" ㅋㅋㅋ'], ['데이브 머튼', '이 정도면 영수증을 액자에 걸어 둬야 해요. 교훈으로요.']],
      free: [['레오 파딘', '공짜로 데려와서 한 시즌만 잘해도 남는 장사죠.'], ['토마스 벨', '자유 계약 시장을 잘 활용한 사례예요.'], ['데이브 머튼', '공짜보다 좋은 건 없죠. 제 은퇴 선물도 공짜였으면…']],
      loan: [['토마스 벨', '부담 없이 써 보고 판단할 수 있는 좋은 방법이에요.']],
      cashin: [['마틴 크레인', '이 가격에 팔았다고요? 사는 쪽 단장은 오늘 잠 못 잘 겁니다.'], ['토마스 벨', '팔아야 할 타이밍을 정확히 잡았어요.']],
      good: [['토마스 벨', '서운하겠지만 숫자로 보면 잘 판 거래예요.']],
      cheap: [['마틴 크레인', '이걸 이 돈에 넘겨요? 몇 달 뒤에 땅을 칠 겁니다.'], ['레오 파딘', '저 선수 다른 팀 가서 터지면 어쩌려고 그래요.'], ['킥킥TV 잭', '"헐값 매각 후 친정 상대로 골" 영상, 미리 제목 지어 둡니다']],
    };
    var list = lines[key]; if (!list) return '';
    var x = list[h % list.length];
    return '<p class="tw-pundit">🎙️ <b>' + esc(x[0]) + '</b> “' + esc(x[1]) + '”</p>';
  }
  // The paper during the season: a real column, written like a person would — a headline by the story of the
  // moment, a lede, then short sections (the run of form, the last match, the people, the worries, the road
  // ahead) and a closing line. Wording varies by day and club, but stays the same on every refresh of one day.
  function columnHtml(d) {
    var s = d.status || {}; if (!s.played) return '';
    var club = d.club || '우리 팀', pos = s.position, size = s.size || 20, media = d.media, r = d.records || {}, sq = d.squad || [];
    var nm = function (n) { return cleanName(n) || ''; };
    var seed = 0, key = (d.gameDate || '') + club; for (var k = 0; k < key.length; k++) seed = (seed * 31 + key.charCodeAt(k)) % 100003;
    var pick = function (list, salt) { return list[(seed + (salt || 0) * 7) % list.length]; };
    var form = s.form || '', lossRun = 0, winless = 0;
    for (var i = form.length - 1; i >= 0 && form[i] === 'L'; i--) lossRun++;
    for (var j = form.length - 1; j >= 0 && form[j] !== 'W'; j--) winless++;
    var mineRow = (d.table || []).filter(function (x) { return x.mine; })[0] || {};
    var lg = (d.table || []).filter(function (x) { return x.played; });
    var rounds = ((d.chart && d.chart.rounds) || []).filter(function (x) { return x.pos; });
    var was = rounds.length > 5 ? rounds[rounds.length - 6].pos : null, best = rounds.length ? Math.min.apply(null, rounds.map(function (x) { return x.pos; })) : null;
    var down = size - 3;
    // Headline
    var head = s.winRun >= 3 ? pick([s.winRun + '연승 질주! ' + jos(club, '은', '는') + ' 어디까지 올라가나', '멈출 줄 모르는 ' + club + ', 벌써 ' + s.winRun + '연승', club + ' ' + s.winRun + '연승… 이 팀, 진짜일지도 모른다'], 1)
      : lossRun >= 3 ? pick([lossRun + '연패의 늪… ' + club + ', 지금 필요한 건 한 방', club + ', ' + lossRun + '연패에 빠지다 — 반등의 열쇠는 어디에', '흔들리는 ' + club + ', ' + lossRun + '연패의 무게'], 2)
      : pos === 1 ? pick(['선두 ' + club + ', 독주 체제 굳히나', '맨 꼭대기의 ' + club + ', 이제 지켜야 하는 자리', jos(club, '이', '가') + ' 1위다. 그런데 아직 아무도 믿지 않는다'], 3)
      : media && pos && media - pos >= 5 ? pick(['개막 전 ' + media + '위 예상, 지금은 ' + pos + '위 — ' + club + '의 반란은 진짜다', '아무도 기대하지 않았던 ' + club + ', ' + pos + '위의 반란', media + '위 후보라더니… ' + jos(club, '이', '가') + ' 판을 흔든다'], 4)
      : media && pos && pos - media >= 5 ? pick(['기대는 ' + media + '위, 현실은 ' + pos + '위… ' + club + '에 무슨 일이?', club + ', 예상보다 ' + (pos - media) + '계단 아래에서 헤매다', '이러려고 시즌을 시작한 게 아니다 — ' + club + '의 ' + pos + '위'], 5)
      : mineRow.zone === 'down' || (pos && pos > down) ? pick(['강등권 ' + pos + '위, ' + club + '의 생존 시계가 돌아간다', club + ', 이제부터는 생존 싸움이다', '벼랑 끝 ' + club + ', 남은 ' + (s.remaining || 0) + '경기가 전부다'], 6)
      : winless >= 5 ? club + ', ' + winless + '경기째 승리가 없다'
      : was && was - pos >= 4 ? pick([was + '위에서 ' + pos + '위로, 조용히 치고 올라온 ' + club, club + '의 상승세, ' + (was - pos) + '계단을 뛰어오르다'], 7)
      : pick([pos + '위 ' + club + ', 숫자로 본 시즌 중간 점검', club + '의 시즌, 지금 어디쯤 와 있나', pos + '위라는 숫자가 말해 주는 것들'], 8);
    // The column reads as one piece, in a columnist's voice: long and short sentences mixed, clauses joined
    // (…는데, …지만, …고), questions and asides, so that it does not end every sentence the same way.
    var over = media && pos && media - pos >= 5, under = media && pos && pos - media >= 5, danger = mineRow.zone === 'down' || (pos && pos > down);
    var stage = s.remaining != null && s.played ? s.played / (s.played + s.remaining) : 0.5;
    var hook = s.winRun >= 3 ? pick(['솔직히 말해 시즌 전에는 이 팀 이야기를 이렇게 자주 쓰게 될 줄 몰랐다.', '요즘 ' + club + ' 경기를 보러 가는 길은 발걸음부터 가볍다. 이기는 팀을 보는 일이 즐겁지 않을 리가 있나.'], 9)
      : lossRun >= 3 ? pick(['이번 주 칼럼은 좀처럼 첫 문장이 써지지 않았다. 좋은 이야기만 쓸 수 있다면 얼마나 좋을까.', '지는 팀에 대해 쓰는 건 늘 어렵지만, 그래도 지금이야말로 써야 할 때라고 생각했다.'], 9)
      : over ? pick(['개막 전에 적어 둔 예상표를 다시 꺼내 봤더니 ' + club + ' 옆에 ' + media + '위라고 적혀 있었다. 틀려도 이렇게 틀릴 수가 있나 싶다.', '고백하자면, 시즌 전 ' + jos(club, '을', '를') + ' ' + media + '위 후보로 꼽은 사람 중에는 나도 있었다. 지금 와서 보면 꽤 민망한 예상이다.'], 9)
      : under ? pick(['기대가 크면 실망도 크다고들 하는데, 요즘 ' + club + ' 팬들만큼 그 말을 실감하는 사람들이 또 있을까.', '시즌 전 ' + club + '에 걸었던 기대를 떠올려 보면, 지금의 순위표는 아무리 봐도 낯설다.'], 9)
      : pos === 1 ? pick(['1위 팀에 대한 글은 늘 조심스럽다. 칭찬하면 꼭 그다음 주에 진다는, 이 바닥의 오랜 징크스 때문이다.', '맨 위에 있는 팀에 대해서는 사실 덧붙일 말이 많지 않다. 순위표가 이미 할 말을 다 해 버렸으니까.'], 9)
      : danger ? pick(['순위표를 아래에서부터 읽는 버릇이 생긴 팬들이 있는데, 요즘 ' + club + ' 팬들이 딱 그렇다.', '강등권이라는 말은 쓰는 사람도 읽는 사람도 불편하지만, 그렇다고 피해 갈 수 있는 단어도 아니다.'], 9)
      : pick(['시즌이 어느덧 ' + (stage > 0.66 ? '막바지로 향하고 있다' : stage > 0.33 ? '반환점을 돌고 있다' : '초반을 지나고 있다') + '. 이쯤에서 ' + club + '의 현재를 한번 짚어 보고 싶었다.', '매주 순위표를 들여다보지만 가끔은 한 발 물러서야 보이는 것들이 있고, 오늘은 그런 눈으로 ' + jos(club, '을', '를') + ' 보려 한다.'], 9);
    var gapAbs = s.gap != null ? Math.abs(s.gap) : null;
    var ledeRest = ' 지금 ' + jos(club, '은', '는') + ' ' + (d.division || '리그') + ' ' + pos + '위. ' + s.played + '경기에서 승점 ' + s.points + '점을 쌓았고, 경기당 ' + num(s.ppg, 2) + '점인 이 속도라면 시즌이 끝날 무렵 ' + num(s.pace) + '점 안팎에 닿게 된다.'
      + (s.leader && s.leader !== club && gapAbs != null ? ' 선두 ' + jos(s.leader, '과', '와') + '의 거리는 ' + gapAbs + '점' + (gapAbs <= 3 ? '인데, 한 경기면 뒤집힐 수도 있는 차이다.' : gapAbs <= 8 ? '으로, 멀긴 해도 아예 안 보이는 거리는 아니다.' : '이라 지금은 위를 쳐다보기보다 자리를 지키는 쪽이 현실적이겠다.') : '');
    var parts = []; // paragraphs, in reading order
    // The run of form, with home and away woven in
    var flow = [];
    if (form.length >= 3) {
      var fw = (form.match(/W/g) || []).length, fl = (form.match(/L/g) || []).length, rec = fw + '승 ' + (form.length - fw - fl) + '무 ' + fl + '패';
      if (s.winRun >= 3) flow.push('최근 ' + form.length + '경기에서 ' + rec + pick(['. 이기는 법을 아는 팀이 됐다는 게 경기마다 느껴지고, 선수들 표정에서도 자신감이 묻어난다.', '를 거뒀는데, 이길 때마다 팀이 한 뼘씩 자라는 게 눈에 보일 정도다.', '. 요즘 라커룸 분위기가 어떨지는 굳이 물어볼 필요도 없지 않을까.'], 10));
      else if (lossRun >= 2) flow.push('최근 ' + form.length + '경기 성적은 ' + rec + pick(['. 결과가 따라오지 않으니 선수들 표정도 눈에 띄게 굳어 간다.', '로, 작은 실수 하나가 곧바로 실점이 되는 전형적인 악순환에 빠져 있다.', '인데, 지금은 좋은 내용보다 어떻게든 결과 하나가 더 급해 보인다.'], 11));
      else if (s.unbeatenRun >= 5) flow.push('최근 ' + form.length + '경기에서 ' + rec + '를 기록했고, 지지 않은 지는 벌써 ' + s.unbeatenRun + '경기째다. 화려하지는 않아도 쉽게 무너지지 않는 팀, 긴 시즌에서는 오히려 이런 팀이 더 무섭다.');
      else flow.push('최근 ' + form.length + '경기 성적은 ' + rec + pick(['. 좋은 날과 나쁜 날이 번갈아 찾아오다 보니 꾸준함은 아직 숙제로 남았다.', '로, 이기고 지기를 반복하면서도 용케 자리는 지키고 있다.', '인데, 한 번 치고 나갈 계기가 필요해 보이는 시점이기도 하다.'], 12));
    }
    if (was && pos && Math.abs(was - pos) >= 3) flow.push('다섯 라운드 전만 해도 ' + was + '위였으니 그 사이 ' + (was > pos ? (was - pos) + '계단을 올라선 셈인데, 이 정도면 우연이라고 하기는 어렵다.' : (pos - was) + '계단을 미끄러진 셈이라 마음이 편할 리 없다.'));
    else if (best && pos && pos - best >= 3 && !(s.winRun >= 3)) flow.push('한때 ' + best + '위까지 올랐던 팀이라는 걸 기억한다면, 그때의 기세를 되찾을 수 있느냐가 남은 시즌의 관건이 아닐까 싶다.');
    var h = r.home, a = r.away;
    if (h && a && h.played && a.played) {
      var hp = (h.won * 3 + h.drawn) / h.played, ap = (a.won * 3 + a.drawn) / a.played, ha = '홈 ' + h.won + '승 ' + h.drawn + '무 ' + h.lost + '패, 원정 ' + a.won + '승 ' + a.drawn + '무 ' + a.lost + '패';
      flow.push(hp - ap >= 0.6 ? pick(['다만 안방과 바깥의 온도 차는 짚고 넘어가야겠다(' + ha + '). 홈 관중 앞에서는 전혀 다른 팀이 되는데, 문제는 늘 버스를 타고 나갈 때 생긴다.', '성적표를 뜯어 보면 홈에 꽤 많이 기대고 있어서(' + ha + '), 원정 승점이 따라와 주지 않으면 다음 단계는 쉽지 않아 보인다.'], 16)
        : ap - hp >= 0.4 ? pick(['재미있게도 이 팀은 원정에서 더 강하다(' + ha + '). 홈 팬들로서는 조금 서운할 법도 한 숫자다.', '희한한 건 짐을 싸서 나가면 오히려 더 잘한다는 점인데(' + ha + '), 홈에서의 부담을 어떻게 덜어 주느냐가 감독의 숙제겠다.'], 17)
        : pick(['장소를 가리지 않는다는 것도 이 팀의 장점으로 꼽을 만하다(' + ha + ').', '홈과 원정의 차이가 거의 없다는 점도 눈에 띄는데(' + ha + '), 어디서든 비슷한 경기를 한다는 건 생각보다 큰 미덕이다.'], 18));
    }
    if (flow.length) parts.push(flow.join(' '));
    // The last match, told as an example
    var last = (d.recent || [])[0];
    if (last) {
      var margin = Math.abs((last.gf || 0) - (last.ga || 0)), where = md(last.date) + ' ' + (last.home ? '홈에서' : '원정에서'), sc = last.gf + '-' + last.ga;
      var lt = last.res === 'W' ? (margin >= 3 ? where + ' ' + jos(last.opp, '을', '를') + ' ' + sc + '로 완전히 눌러 버린 지난 경기는 따로 설명이 필요 없다. 처음부터 끝까지 일방적이었고, 점수는 오히려 덜 났다고 느껴질 정도였으니까.'
          : margin === 1 ? '지난 경기도 그랬다. ' + where + ' ' + jos(last.opp, '을', '를') + ' ' + sc + '로 잡았는데, 한 골 차라 마지막 휘슬이 울릴 때까지 누구도 자리에서 일어나지 못했다.'
          : where + ' ' + jos(last.opp, '을', '를') + ' ' + sc + '로 꺾은 지난 경기는 내용으로 보나 결과로 보나 흠잡을 데가 없었다.')
        : last.res === 'L' ? (margin >= 3 ? where + ' ' + last.opp + '에 ' + sc + '로 무너진 지난 경기는 솔직히 떠올리기도 싫을 것이다. 이런 날은 분석보다 빨리 잊는 편이 낫다.'
          : margin === 1 ? where + ' ' + last.opp + '에 ' + sc + '로 진 지난 경기는 한 골 차였기에 아쉬움이 더 길게 남는다. 내용만 보면 질 경기는 아니었는데 말이다.'
          : where + ' ' + last.opp + '에 ' + sc + '로 졌고, 승점을 하나도 챙기지 못한 채 돌아서야 했다는 게 뼈아프다.')
        : where + ' ' + jos(last.opp, '과', '와') + ' ' + sc + '로 비긴 지난 경기는 ' + pick(['이 팀의 지금을 그대로 보여 준다. 지지는 않았지만, 그렇다고 이긴 것도 아니니까.', '보는 사람에 따라 평가가 갈릴 텐데, 승점 1점을 얻었다고 할 수도 있고 2점을 잃었다고 할 수도 있겠다.'], 15);
      parts.push(lt);
    }
    // The people
    var top = sq.slice().sort(function (x, y) { return y.goals - x.goals; })[0];
    var star = sq.filter(function (p) { return p.apps >= 5 && p.rating; }).sort(function (x, y) { return y.rating - x.rating; })[0];
    var maker = sq.slice().sort(function (x, y) { return y.assists - x.assists; })[0];
    var kid = yTracks(d).filter(function (x) { return x.p && x.p.firstTeam && !x.p.onLoan && (x.p.mins || 0) > 0; }).sort(function (x, y) { return (y.p.mins || 0) - (x.p.mins || 0); })[0];
    // A different angle after every match, so the front page is not the same headline all season: the season's
    // story, then the last match, then a person, then the numbers. Long winning or losing runs keep the front page.
    var cnt = 0; try { cnt = seasonGames(d).length || s.played; } catch (e) { cnt = s.played; }
    var ang = cnt % 4, lastSc = last ? last.gf + '-' + last.ga : '';
    if (!(s.winRun >= 3) && !(lossRun >= 3)) {
      if (ang === 1 && last) {
        var mg = Math.abs((last.gf || 0) - (last.ga || 0));
        head = last.res === 'W' ? (mg >= 3 ? pick([club + ', ' + last.opp + ' 상대로 ' + lastSc + ' 대승', lastSc + '! ' + jos(last.opp, '을', '를') + ' 무너뜨린 ' + club], 30) : pick([club + ', ' + jos(last.opp, '을', '를') + ' ' + lastSc + '로 잡고 승점 3점', '한 골이면 충분했다 — ' + club + ' ' + lastSc + ' ' + last.opp, last.opp + '전 ' + lastSc + ', ' + jos(club, '이', '가') + ' 챙긴 것은 승점만이 아니다'], 31))
          : last.res === 'L' ? pick([club + ', ' + last.opp + '에 ' + lastSc + ' 패배… 무엇이 문제였나', last.opp + '전 ' + lastSc + ', ' + jos(club, '이', '가') + ' 놓친 것들'], 32)
          : pick([club + ' ' + lastSc + ' ' + last.opp + ', 승점 1점의 의미', '비긴 ' + club + ', 얻은 1점인가 잃은 2점인가'], 33);
        hook = last.res === 'W' ? pick(['경기가 끝나고 한참 뒤에도 관중석은 쉽게 비지 않았다. 이긴 날의 경기장은 늘 그렇다.', '지난 경기 이야기부터 하지 않을 수 없다. 이번 칼럼은 사실상 그 90분이 다 써 준 셈이다.'], 34)
          : last.res === 'L' ? pick(['지난 경기가 끝난 뒤 기자석은 유난히 조용했다. 다들 무슨 말부터 써야 할지 고르고 있었을 것이다.', '진 경기를 다시 돌려 보는 건 유쾌한 일이 아니지만, 이번에는 그럴 필요가 있었다.'], 35)
          : pick(['무승부는 쓰기가 제일 어렵다. 칭찬하자니 모자라고, 꾸짖자니 지지는 않았으니까.', '지난 경기를 두고 한참 고민했다. 잘한 경기였을까, 놓친 경기였을까.'], 36);
      } else if (ang === 2 && (top && top.goals >= 3 || star)) {
        var hero = top && top.goals >= 3 ? top : star, hn = lastName(hero.name);
        head = hero === top ? pick([hn + ', ' + club + '의 골은 이 선수에게서 시작된다', '시즌 ' + top.goals + '골 ' + hn + ', ' + jos(club, '이', '가') + ' 믿는 이름', club + '의 ' + pos + '위, 그 중심에 ' + hn], 37) : pick(['평점 ' + num(star.rating, 2) + ', 조용히 팀을 이끄는 ' + hn, club + '에서 가장 꾸준한 이름, ' + hn], 38);
        hook = pick(['이번 주에는 팀보다 한 사람 이야기를 먼저 하고 싶다. ' + hn + ' 얘기다.', '팀 성적을 설명하는 방법은 여러 가지가 있지만, 가장 빠른 길은 ' + hn + '의 이름을 꺼내는 것이다.'], 39);
      } else if (ang === 3) {
        var gpg = s.played ? s.goalsFor / s.played : 0, cpg = s.played ? s.goalsAgainst / s.played : 0;
        head = gpg >= 2 ? pick(['경기당 ' + num(gpg, 2) + '골, ' + club + '의 공격은 진짜다', s.goalsFor + '골을 넣은 팀 — ' + jos(club, '을', '를') + ' 숫자로 읽다'], 40) : cpg <= 1 ? pick(['경기당 ' + num(cpg, 2) + '실점, ' + jos(club, '을', '를') + ' 버티게 하는 힘', club + '의 ' + pos + '위는 수비에서 나온다'], 41) : pick([s.played + '경기 승점 ' + s.points + '점, ' + club + '의 성적표를 뜯어보다', club + ', 숫자가 말해 주는 것과 말해 주지 않는 것'], 42);
        hook = pick(['이번에는 감상 대신 숫자부터 꺼내 놓으려 한다. 숫자는 가끔 눈보다 정직하다.', '경기장에서 받은 인상과 기록지가 다를 때가 있다. 그래서 이번 주에는 기록지를 먼저 폈다.'], 43);
      }
    }
    var lede = hook + ledeRest;
    var who = [], hasMaker = maker && maker.assists >= 3 && (!top || maker.name !== top.name);
    if (top && top.goals) {
      var share = s.goalsFor ? Math.round(top.goals * 100 / s.goalsFor) : 0;
      who.push(pick(['선수 이야기를 하자면 ' + jos(nm(top.name), '을', '를') + ' 빼놓을 수 없는데, 벌써 ' + top.goals + '골을 넣었', '사람 이야기를 꺼내면 역시 ' + nm(top.name) + '부터다. 시즌 ' + top.goals + '골로 팀에서 가장 많이 넣었', '공격의 한가운데에는 언제나 ' + jos(nm(top.name), '이', '가') + ' 있다. 그의 발에서만 ' + top.goals + '골이 나왔'], 19)
        + (hasMaker ? '고 그 뒤에서 ' + jos(nm(maker.name), '이', '가') + ' 도움 ' + maker.assists + '개로 판을 깔아 줬다.' : '다.')
        + (share >= 40 ? ' 팀 득점의 ' + share + '%가 한 사람에게서 나온다는 건 든든한 일이면서, 그가 막히는 날에는 답이 없다는 뜻이기도 하다.' : ''));
    } else if (hasMaker) who.push('기회를 만드는 건 ' + nm(maker.name) + '의 몫으로, 도움만 ' + maker.assists + '개다.');
    if (star && (!top || star.name !== top.name) && (!maker || star.name !== maker.name)) who.push(pick(['한 시즌 내내 가장 꾸준했던 선수를 한 명만 꼽으라면 나는 ' + jos(nm(star.name), '을', '를') + ' 고르겠다(평균 평점 ' + num(star.rating, 2) + ').', '눈에는 덜 띄어도 평점으로 따지면 ' + jos(nm(star.name), '이', '가') + ' 팀에서 가장 높은데(' + num(star.rating, 2) + '), 이런 선수가 있는 팀은 쉽게 흔들리지 않는다.'], 20));
    else if (star && top && star.name === top.name) who.push('평균 평점 ' + num(star.rating, 2) + ' 역시 팀 최고이니, 지금 이 팀의 얼굴이 누구인지는 분명하다.');
    if (kid) who.push(pick(['개인적으로 가장 반가운 이름은 ' + kid.p.age + '세 ' + nm(kid.p.name) + '. 유스에서 올라와 벌써 ' + num(kid.p.mins) + '분을 뛰었는데, 이런 선수가 자라는 걸 지켜보는 게 이 일의 즐거움 아니겠나.', '여기에 ' + kid.p.age + '세 ' + nm(kid.p.name) + '까지 더해야 한다. 유스 출신으로 이미 ' + num(kid.p.mins) + '분을 소화했으니, 이 팀의 내일은 생각보다 가까이 와 있다.'], 21));
    var lsh = localShare(d);
    if (lsh != null && (s.played || 0) >= 5) who.push(lsh >= 70 ? '출전 시간의 ' + Math.round(lsh) + '%를 ' + (d.nation || '자국') + ' 선수가 책임진다는 점도 요즘 축구에서는 드문 풍경이다.' : lsh < 25 ? '출전 시간의 ' + Math.round(100 - lsh) + '%가 외국인 선수 몫이니, 다국적 군단이라는 별명이 과장만은 아니다.' : '');
    who = who.filter(Boolean);
    if (who.length) parts.push(who.join(' '));
    // The other side of the story
    var worry = [];
    var avgGa = lg.length ? lg.reduce(function (t, x) { return t + x.ga / x.played; }, 0) / lg.length : null;
    var avgGf = lg.length ? lg.reduce(function (t, x) { return t + x.gf / x.played; }, 0) / lg.length : null;
    var myGa = mineRow.played ? mineRow.ga / mineRow.played : null, myGf = mineRow.played ? mineRow.gf / mineRow.played : null;
    if (avgGa != null && myGa != null && myGa > avgGa + 0.2) worry.push('가장 마음에 걸리는 건 수비인데, 경기당 ' + num(myGa, 2) + '골을 내주는 건 리그 평균(' + num(avgGa, 2) + ')보다 분명히 많다.');
    if (avgGf != null && myGf != null && myGf < avgGf - 0.3) worry.push((worry.length ? '골도 넉넉하지 않아서, ' : '무엇보다 골이 부족해서, ') + '경기당 ' + num(myGf, 2) + '골로는 이기는 경기를 만들기가 쉽지 않다.');
    if ((r.failedToScore || 0) >= 4) worry.push('한 골도 넣지 못하고 끝난 경기가 벌써 ' + r.failedToScore + '번이라는 것도 그냥 넘길 숫자는 아니다.');
    if ((d.injuries || []).length >= 3) worry.push('부상자가 ' + d.injuries.length + '명이나 되는 지금, 로테이션은 말 그대로 시험대에 올랐다.');
    else if ((d.injuries || []).length) { var inj = d.injuries[0]; worry.push(jos(nm(inj.player), '이', '가') + ' ' + (inj.what ? inj.what + ' 때문에 ' : '부상으로 ') + (inj.duration || '한동안') + (worry.length ? ' 빠지는 것까지 겹쳤다.' : ' 자리를 비운다는 소식은 아무래도 아쉽다.')); }
    var solid = avgGa != null && myGa != null && myGa < avgGa - 0.3 ? '경기당 ' + num(myGa, 2) + '실점으로 리그 평균(' + num(avgGa, 2) + ')을 한참 밑도는 데다' + ((r.cleanSheets || 0) >= 3 ? ' 무실점 경기도 ' + r.cleanSheets + '번이나 된다' : ' 좀처럼 무너지지 않는다') : null;
    if (worry.length) parts.push(pick(['물론 걱정이 없는 건 아니다. ', '좋은 이야기만 늘어놓을 수는 없겠다. ', '다만 짚고 넘어가야 할 대목도 있다. '], 28) + worry.join(' ') + (solid ? ' 그나마 뒷문이 든든하다는 게 위안인데, ' + solid + '.' : ''));
    else if (solid) parts.push(pick(['수비 이야기를 빼면 공평하지 않을 것이다. ', '사실 이 팀의 진짜 힘은 뒤쪽에 있다. '], 28) + solid + '. 공격이 안 풀리는 날에도 승점을 챙겨 올 수 있는 이유가 여기에 있다.');
    // The road ahead
    var road = [];
    var nx = (d.next || []).slice(0, 3).map(function (g) { var t = (d.table || []).filter(function (x) { return x.team === g.opp; })[0]; return { g: g, pos: t ? t.pos : null }; });
    if (nx.length) {
      var known = nx.filter(function (x) { return x.pos; }), avg = known.length ? known.reduce(function (t, x) { return t + x.pos; }, 0) / known.length : null;
      road.push('앞으로의 일정도 살펴보자. ' + nx.map(function (x) { return x.g.opp + (x.pos ? '(' + x.pos + '위)' : ''); }).join(', ') + ' 순으로 이어지는데, ' + (avg == null ? '어느 하나 쉬운 상대는 없다.' : avg <= 6 ? '말 그대로 죽음의 일정이라 할 만하다.' : avg >= 14 ? '승점을 쓸어 담아야 하는 구간이라는 건 선수들이 더 잘 알 것이다.' : '여기서 얼마나 버티느냐에 따라 최종 순위가 갈릴 가능성이 크다.'));
      var first = nx[0].g, met = (first.meetings || [])[0];
      if (met) road.push('첫 상대 ' + jos(first.opp, '과', '와') + '는 ' + md(met.date) + '에 만나 ' + met.gf + '-' + met.ga + (met.res === 'W' ? '로 이긴 기억이 있으니, 같은 그림을 한 번 더 그릴 수 있을지 지켜볼 일이다.' : met.res === 'L' ? '로 졌던 터라 이번은 빚을 갚을 기회이기도 하다.' : '로 비겼는데, 이번만큼은 승부를 내야 하지 않을까.'));
    }
    var sim = getSim(d), mine = sim && sim.filter(function (x) { return x.mine; })[0];
    if (mine) road.push('참고로 Yagobi가 남은 ' + (s.remaining || 0) + '경기를 1만 번 돌려 봤더니 가장 자주 나온 결말은 ' + mine.likely + '위, 승점 ' + num(mine.exp, 0) + '점쯤이었다. 물론 축구가 계산대로 흘러간 적이 얼마나 있었나 싶지만.');
    if (road.length) parts.push(road.join(' '));
    // Closing
    var close = s.winRun >= 3 ? pick(['지금 이 팀을 막을 팀이 있을까. 적어도 이번 주에는 없어 보인다.', '좋을 때일수록 조심하라고들 하지만, 그래도 지금만큼은 조금 즐겨도 되지 않을까.'], 22)
      : lossRun >= 2 ? pick(['바닥을 찍었다면 이제 올라갈 일만 남았다. 그걸 증명하는 건 결국 다음 경기다.', '위기는 팀의 진짜 얼굴을 보여 준다는데, ' + club + '의 얼굴이 어떤지는 곧 알게 될 것이다.'], 23)
      : pick(['숫자는 어디까지나 숫자일 뿐, 증명은 결국 그라운드에서 해야 한다.', '시즌은 길다. 그런데 이상하게도 늘 생각보다 빨리 끝난다.', '아직 쓰이지 않은 페이지가 더 많이 남았다. 다음 주에 이어서 쓰겠다.'], 24);
    parts.push(close);
    var quote = s.winRun >= 3 ? pick(['좋은 흐름이지만 들뜨면 안 됩니다. 다음 경기만 봅니다.', '선수들이 서로를 믿고 있어요. 그게 제일 큽니다.'], 25)
      : lossRun >= 2 ? pick(['결과가 안 나올 때일수록 우리가 하던 걸 믿어야 합니다.', '책임은 제게 있습니다. 선수들은 할 만큼 하고 있어요.'], 26)
      : media && pos && media - pos >= 5 ? '아무도 우리를 기대하지 않았죠. 그게 오히려 힘이 됐습니다.'
      : pick(['아직 아무것도 끝나지 않았습니다. 매 경기가 결승이라는 생각으로 갑니다.', '순위표는 시즌 끝에 보겠습니다. 지금은 다음 경기뿐이에요.'], 27);
    var biggest = r.biggestWin;
    var gfRank = 1 + lg.filter(function (x) { return x.gf > (mineRow.gf || 0); }).length, gaRank = 1 + lg.filter(function (x) { return x.ga < (mineRow.ga || 0); }).length;
    var hPts = h && h.played ? h.won * 3 + h.drawn : null, aPts = a && a.played ? a.won * 3 + a.drawn : null;
    var facts = [['득점', (s.goalsFor || 0) + '골 (리그 ' + gfRank + '위)'], ['실점', (s.goalsAgainst || 0) + '골 (리그 ' + gaRank + '위 수비)']]
      .concat(form ? [['최근 흐름', form.split('').map(function (c) { return { W: '승', D: '무', L: '패' }[c] || c; }).join(' ')]] : [])
      .concat(hPts != null && aPts != null ? [['홈 / 원정 승점', hPts + '점 / ' + aPts + '점']] : [])
      .concat([['클린시트', (r.cleanSheets || 0) + '경기'], ['최다 연승', (r.longestWin || 0) + '연승']])
      .concat(top && top.goals ? [['팀 최다 득점', nm(top.name) + ' ' + top.goals + '골']] : [])
      .concat(best ? [['시즌 최고 순위', best + '위']] : [])
      .concat(biggest ? [['최고의 날', (biggest.home ? '홈 ' : '원정 ') + biggest.opp + ' ' + biggest.gf + '-' + biggest.ga]] : [])
      .concat(r.heaviestDefeat ? [['잊고 싶은 날', (r.heaviestDefeat.home ? '홈 ' : '원정 ') + r.heaviestDefeat.opp + ' ' + r.heaviestDefeat.gf + '-' + r.heaviestDefeat.ga]] : []);
    return '<div class="pp-mast"><b>FM 스포츠 데일리</b><span>' + esc(ymd(d.gameDate)) + ' · ' + esc(d.season || '') + ' 시즌</span></div>'
      + '<span class="pp-kick">칼럼 · ' + esc(d.division || '') + '</span><h2>' + esc(head) + '</h2>'
      + '<p class="pp-sub">' + s.played + '경기 ' + s.won + '승 ' + s.drawn + '무 ' + s.lost + '패 · 승점 ' + s.points + ' · ' + (s.goalsFor || 0) + '득점 ' + (s.goalsAgainst || 0) + '실점</p>'
      + '<div class="pp-by">글 · 야고비 (FM 스포츠 데일리 칼럼니스트)</div>'
      + '<div class="pp-cols"><div class="pp-body"><p class="pp-lead">' + esc(lede) + '</p>'
      + parts.map(function (x, n) { return '<p' + (n === parts.length - 1 ? ' class="pp-end"' : '') + '>' + esc(x) + '</p>' + (n === 1 && parts.length > 3 ? '<blockquote>“' + esc(quote) + '”<cite>— 감독 (가상 코멘트)</cite></blockquote>' : ''); }).join('')
      + (parts.length <= 3 ? '<blockquote>“' + esc(quote) + '”<cite>— 감독 (가상 코멘트)</cite></blockquote>' : '')
      + '</div><aside class="pp-box"><h4>숫자로 보는 ' + esc(club) + '</h4>' + facts.map(function (f) { return '<div><span>' + esc(f[0]) + '</span><b>' + esc(f[1]) + '</b></div>'; }).join('') + '</aside></div>';
  }
  // Transfer news in the paper: each first-team signing or sale of the last three weeks gets a short article
  // (an announcement headline, the fee in context, where the player fits or what the sale means).
  function recentTransfers(d) {
    var m = d.market || {}, today = Date.parse(d.gameDate || ''), list = [];
    if (!today) return list;
    var add = function (x, inbound) {
      var t = Date.parse(x.date || ''); if (!t || !x.player) return;
      var days = Math.round((today - t) / 86400000); if (days < 0 || days > 21) return;
      list.push({ x: x, inbound: inbound, days: days, t: t });
    };
    (m.arrivals || []).forEach(function (x) { add(x, true); });
    (m.departures || []).forEach(function (x) { add(x, false); });
    return list.sort(function (a, b) { return b.t - a.t; }).slice(0, 3);
  }
  function transferNewsHtml(d) {
    var list = recentTransfers(d); if (!list.length) return '';
    var club = d.club || '우리 팀', m = d.market || {}, sq = d.squad || [];
    var nm = function (n) { return cleanName(n) || ''; };
    var seed = 0, key = (d.gameDate || '') + club; for (var k = 0; k < key.length; k++) seed = (seed * 31 + key.charCodeAt(k)) % 100003;
    var pick = function (arr, salt) { return arr[(seed + salt * 7) % arr.length]; };
    var maxIn = Math.max.apply(null, [0].concat((m.arrivals || []).filter(function (a) { return !a.loan; }).map(function (a) { return a.amount || 0; })));
    var maxOut = Math.max.apply(null, [0].concat((m.departures || []).filter(function (a) { return !a.loan; }).map(function (a) { return a.amount || 0; })));
    var when = function (days) { return days === 0 ? '오늘' : days === 1 ? '어제' : days + '일 전'; };
    var GROUP = { GK: '골키퍼', LB: '수비', RB: '수비', CB: '수비', LWB: '수비', RWB: '수비', CDM: '미드필드', CM: '미드필드', LM: '미드필드', RM: '미드필드', CAM: '공격', LW: '공격', RW: '공격', ST: '공격' };
    var arts = list.map(function (e, i) {
      var x = e.x, name = nm(x.player), fee = x.loan ? '임대' : x.free || !x.amount ? '자유 이적' : x.fee;
      var head, body = [];
      if (e.inbound) {
        var p = sq.filter(function (q) { return (x.id != null && q.id === x.id) || nm(q.name) === name; })[0];
        var pos = p && posName(p.pos), group = pos && GROUP[pos];
        head = x.loan ? pick([club + ', ' + jos(name, '을', '를') + ' 임대로 품다', name + ' 임대 합류… ' + club + ' 즉시 전력 보강'], i)
          : x.free || !x.amount ? pick([club + ', ' + name + ' 자유 계약으로 영입', '공짜 영입? ' + jos(name, '이', '가') + ' ' + club + ' 유니폼을 입는다'], i)
          : x.amount >= maxIn && x.amount > 0 ? pick([club + ', ' + x.fee + ' 들여 ' + name + ' 영입 — 이번 시즌 최고액', '이적료 ' + x.fee + '! ' + jos(club, '이', '가') + ' ' + jos(name, '을', '를') + ' 데려왔다'], i)
          : pick([club + ', ' + x.club + '에서 ' + name + ' 영입', name + ', ' + x.fee + '에 ' + club + ' 합류'], i);
        body.push(jos(club, '이', '가') + ' ' + when(e.days) + ' ' + x.club + '에서 ' + jos(name, '을', '를') + ' ' + (x.loan ? '임대로 데려왔다.' : x.free || !x.amount ? '자유 계약으로 영입했다.' : '이적료 ' + x.fee + '에 영입했다.'));
        if (p) {
          var same = group ? sq.filter(function (q) { return q !== p && GROUP[posName(q.pos)] === group; }).length : 0;
          body.push(p.age + '세 ' + (pos || '') + '. ' + (p.age <= 21 ? '미래를 보고 데려온 영입이다.' : p.age >= 30 ? '경험으로 당장 힘을 보탤 베테랑이다.' : '전성기에 접어든 나이다.')
            + (group ? ' ' + group + ' 자원은 이제 ' + (same + 1) + '명. ' + (same <= 3 ? '얇던 자리가 한결 두꺼워졌다.' : '주전 경쟁이 한층 뜨거워진다.') : ''));
          if (p.apps) body.push('벌써 ' + p.apps + '경기에 나섰다' + (p.goals ? '(' + p.goals + '골)' : '') + (p.rating ? ', 평균 평점 ' + num(p.rating, 2) + '.' : '.'));
        }
        if (!x.loan && x.amount && maxIn && x.amount < maxIn) body.push('이번 시즌 최고 이적료(' + ((m.arrivals || []).filter(function (a) { return a.amount === maxIn; })[0] || {}).fee + ')에는 못 미치지만, 팬들의 기대는 작지 않다.');
      } else {
        head = x.loan ? pick([name + ', ' + ro(x.club) + ' 임대 — 경험 쌓으러 떠난다', club + ', ' + jos(name, '을', '를') + ' ' + x.club + '에 임대'], i)
          : x.free || !x.amount ? pick([name + ', 자유 계약으로 ' + jos(club, '을', '를') + ' 떠나다', '작별 인사… ' + name + ' ' + x.club + '행'], i)
          : x.amount >= maxOut && x.amount > 0 ? pick([club + ', ' + jos(name, '을', '를') + ' ' + x.fee + '에 매각 — 이번 시즌 최고 수익', name + ' ' + x.club + '행, 이적료 ' + x.fee], i)
          : pick([name + ', ' + ro(x.club) + ' 이적', club + ', ' + jos(name, '을', '를') + ' ' + x.fee + '에 ' + ro(x.club) + ' 보내다'], i);
        body.push(jos(club, '이', '가') + ' ' + when(e.days) + ' ' + jos(name, '을', '를') + ' ' + ro(x.club) + ' ' + (x.loan ? '임대 보냈다.' : x.free || !x.amount ? '떠나보냈다. 이적료는 없다.' : x.fee + '에 팔았다.'));
        if (!x.loan && x.amount) body.push(pick(['이 돈이 다음 영입의 씨앗이 될지 지켜볼 일이다.', '구단 금고엔 반가운 소식이다.', '아쉬움과 실리 사이, 구단은 실리를 택했다.'], i + 3));
        if (x.loan) body.push('돌아올 때는 한층 성장한 모습이길 기대한다.');
        else body.push(pick(['함께한 시간에 박수를 보낸다.', '팬들의 반응은 엇갈린다.', '빈자리를 누가 채울지가 다음 관심사다.'], i + 5));
      }
      return '<article class="pp-tr' + (e.inbound ? ' in' : ' out') + '"><span class="pp-kick">' + (e.inbound ? (x.loan ? '임대 영입' : '오피셜 · 영입') : (x.loan ? '임대 이적' : '오피셜 · 이적')) + ' · ' + esc(fee || '') + '</span><h3>' + esc(head) + '</h3><p>' + esc(body.join(' ')) + '</p></article>';
    });
    return '<div class="pp-trs"><h4>이적 소식</h4>' + arts.join('') + '</div>';
  }
  // The paper in a window of its own (after a match: the result card's "신문 보기").
  function openPaper(d) {
    var html = ''; try { html = paperCard(d); } catch (e) { html = ''; }
    if (!html) { if (state.mode !== 'live') setMode('live', true); state.userChose = true; showView('story'); return; }
    var old = document.querySelector('.pp-ov'); if (old) old.remove();
    var ov = el('<div class="tw-ov pp-ov"><div class="tw-box pp-box-ov"><button type="button" class="tw-x" aria-label="닫기">✕</button>' + html + '</div></div>').firstChild;
    document.body.appendChild(ov);
    var close = function () { ov.remove(); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    ov.onclick = function (e) { if (e.target === ov || e.target.closest('.tw-x')) close(); };
  }
  // ── The paper's back pages: player ratings with a line each, a one-panel cartoon, readers' letters, the
  // rumour mill and the pundits' league table. All invented and labelled so; wording is fixed for a given day.
  function paperSeed(d) { return seedOf((d.gameDate || '') + (d.club || '')); }
  function rateGrade(r) { r = Math.round(r * 10) / 10; return r >= 8.5 ? 'A+' : r >= 7.8 ? 'A' : r >= 7.3 ? 'B+' : r >= 7 ? 'B' : r >= 6.7 ? 'C+' : r >= 6.4 ? 'C' : r >= 6 ? 'D' : 'F'; }
  // Every rated player of one match with a letter grade and a one-line verdict (same words on every refresh).
  function matchReview(d, date) {
    var gm = null; try { gm = perfAll(d).games.filter(function (g) { return !g.multi && g.date && (!date || g.date === date); })[0]; } catch (e) { gm = null; }
    if (!gm || !gm.ps || gm.ps.length < 5) return null;
    var sd = seedOf(gm.date + gm.opp), used = {}, pk = function (list, salt) { for (var i = 0; i < list.length; i++) { var t = list[(sd + salt * 7 + i) % list.length]; if (!used[t]) { used[t] = 1; return t; } } return list[(sd + salt) % list.length]; };
    var clean = gm.ga === 0, rows = gm.ps.filter(function (x) { return x.r; }).sort(function (a, b) { return b.r - a.r; });
    var line = function (x, i) {
      var grp = cardGroupOf(x.pos), s0 = i + 1;
      if (x.g >= 3) return pk(['해트트릭. 경기 공은 집에 가져가도 된다.', '세 골. 상대 수비는 오늘 밤 잠을 설친다.'], s0);
      if (x.g >= 1 && x.m > 0 && x.m <= 30) return pk(['짧게 뛰고 굵게 남겼다.', '들어오자마자 일을 냈다. 선발 명단이 고민될 듯.'], s0);
      if (x.r >= 9) return pk(['오늘은 혼자 다른 종목을 하고 있었다.', '평점 10점이 모자라 보인 하루.', '경기를 사실상 혼자 끝냈다.'], s0);
      if (x.g >= 2) return pk(['두 골. 골문 앞에서는 망설임이 없었다.', '멀티골로 스코어보드를 직접 썼다.'], s0);
      if (grp === 'G' && clean && x.r >= 7) return pk(['실점 0. 골키퍼에게 그 이상의 칭찬은 없다.', '장갑이 깨끗한 채로 퇴근했다.'], s0);
      if (grp === 'G' && gm.ga >= 3) return pk(['공을 골문에서 세 번 넘게 꺼냈다. 혼자만의 잘못은 아니다.', '바쁜 하루였고, 좋은 의미는 아니었다.'], s0);
      if (x.r >= 8.3) return pk(['경기장에서 제일 바빴고 제일 정확했다.', '공이 필요한 곳에 늘 먼저 가 있었다.', '오늘 경기의 기준점.'], s0);
      if (x.g === 1) return pk(['골로 할 말을 대신했다.', '한 번의 기회를 놓치지 않았다.', '득점 하나로 평점을 챙겼다.'], s0);
      if (x.a >= 1) return pk(['마지막 패스가 좋았다.', '남 좋은 일을 제일 잘했다.', '도움 하나, 기여는 그 이상.'], s0);
      if (x.r >= 7.5) return pk(['제 몫 이상을 했다.', '믿고 맡길 만했다.', '조용히 팀을 받쳤다.', '실수가 거의 없었다.'], s0);
      if (x.r >= 7) return pk(['무난했다. 흠잡을 데는 없었다.', '맡은 일은 다 했다.', '튀지는 않았지만 필요한 자리에 있었다.', '평균은 했다.'], s0);
      if (x.r >= 6.5) return pk(['있는 듯 없는 듯한 하루.', '평범했다. 더 보여 줄 수 있는 선수다.', '기억에 남는 장면이 적었다.', '공을 만진 횟수에 비해 한 일이 적었다.'], s0);
      if (x.r >= 6) return pk(['오늘은 공이 발에 잘 안 붙었다.', '뭔가 해 보려 했지만 뜻대로 되지 않았다.', '몸이 무거워 보였다.'], s0);
      return pk(['잊고 싶은 90분.', '영상 분석 시간에 이름이 자주 불릴 듯.', '오늘은 쉬는 편이 나았을지도.'], s0);
    };
    return { gm: gm, rows: rows.map(function (x, i) { return { x: x, grade: rateGrade(x.r), line: line(x, i) }; }) };
  }
  function paperRatingsHtml(d) {
    var mr = matchReview(d); if (!mr) return '';
    var gm = mr.gm;
    return '<h5 class="pp-h">📋 선수 평점표 <small>' + esc(md(gm.date)) + ' ' + (gm.home ? '홈 ' : '원정 ') + esc(gm.opp) + ' ' + gm.gf + '-' + gm.ga + ' · 기자의 한 줄 평 (가상) · 등급 A+ ~ F</small></h5><div class="pp-rate">' + mr.rows.map(function (q, i) { var x = q.x;
      return '<div' + (i === 0 ? ' class="best"' : '') + '><b class="r ' + rtClass(x.r) + '">' + q.grade + '<small>' + num(x.r, 1) + '</small></b><span><b>' + esc(lastName(x.n)) + '</b><em>' + esc(posName(x.pos) || '') + (x.m && x.m < 90 ? ' · ' + x.m + '분' : '') + (x.g ? ' · ⚽' + (x.g > 1 ? '×' + x.g : '') : '') + (x.a ? ' · 🅰' + (x.a > 1 ? '×' + x.a : '') : '') + '</em></span><p>' + esc(q.line) + '</p></div>'; }).join('') + '</div>';
  }
  // The short version for the result card: the best three and the worst one.
  function matchReviewMini(d, g) {
    var mr = null; try { mr = matchReview(d, g.date); } catch (e) { mr = null; }
    if (!mr || mr.rows.length < 5) return '';
    var n3 = Math.min(3, Math.floor(mr.rows.length / 2)), good = mr.rows.slice(0, n3), bad = mr.rows.slice(-n3).reverse();
    var row = function (q) { return '<div><b class="g g' + q.grade.charAt(0) + '">' + q.grade + '</b><span><b>' + esc(lastName(q.x.n)) + ' <em>' + num(q.x.r, 1) + '</em></b><p>' + esc(q.line) + '</p></span></div>'; };
    return '<div class="mr-rev"><div class="mr-revc"><div><h4>👍 잘한 선수</h4>' + good.map(row).join('') + '</div><div><h4>👎 아쉬운 선수</h4>' + bad.map(row).join('') + '</div></div><button type="button" class="mr-revall">전체 ' + mr.rows.length + '명 평점표 보기 →</button></div>';
  }
  function paperCartoonHtml(d) {
    var s = d.status || {}, g = (d.recent || [])[0], form = (s.form || '').slice(-3), pos = s.position, size = s.size || 20, ink = '#2a241b';
    var man = function (x, y, sc) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + (sc || 1) + ')" fill="none" stroke="' + ink + '" stroke-width="2.4" stroke-linecap="round"><circle cx="0" cy="-30" r="7" fill="#f3eee2"/><path d="M0 -23 V0 M0 -16 L-10 -6 M0 -16 L10 -6 M0 0 L-8 16 M0 0 L8 16"/></g>'; };
    var ball = function (x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#f3eee2" stroke="' + ink + '" stroke-width="2"/><path d="M' + (x - r * 0.4) + ' ' + (y - r * 0.2) + ' l' + r * 0.4 + ' -' + r * 0.4 + ' l' + r * 0.4 + ' ' + r * 0.4 + ' l-' + r * 0.2 + ' ' + r * 0.5 + ' h-' + r * 0.4 + 'z" fill="' + ink + '"/>'; };
    var scene, cap, ttl;
    if (pos && pos > size - 3) { ttl = '구조 요청';
      scene = '<path d="M0 120 q20 -10 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" fill="none" stroke="' + ink + '" stroke-width="2"/><path d="M60 118 l14 -34 h70 l14 34z" fill="#d9cfb8" stroke="' + ink + '" stroke-width="2.4" transform="rotate(8 110 100)"/>' + man(104, 82, 0.8) + '<circle cx="232" cy="70" r="20" fill="none" stroke="#b3261e" stroke-width="8"/><path d="M212 70 h-48" stroke="' + ink + '" stroke-width="2" stroke-dasharray="5 4"/>' + man(268, 96, 0.9);
      cap = '“튜브는 던졌습니다. 헤엄은 직접 치셔야 해요.”'; }
    else if (g && g.gf - g.ga >= 3) { ttl = '점수판 사정';
      scene = '<rect x="70" y="24" width="180" height="70" rx="6" fill="#2a241b"/><text x="160" y="72" text-anchor="middle" font-size="38" font-weight="900" fill="#f3eee2" font-family="Georgia,serif">' + g.gf + ' : ' + g.ga + '</text><path d="M100 94 v40 M220 94 v40" stroke="' + ink + '" stroke-width="3"/>' + man(46, 128, 0.9) + '<rect x="24" y="80" width="26" height="20" fill="#f3eee2" stroke="' + ink + '" stroke-width="2"/><text x="37" y="96" text-anchor="middle" font-size="15" font-weight="900" fill="' + ink + '">' + (g.gf + 1) + '</text>';
      cap = '“다음 숫자판도 미리 꺼내 놓을까요?”'; }
    else if (pos === 1) { ttl = '꼭대기 자리';
      scene = '<path d="M150 136 L170 30 M190 136 L170 30 M156 104 h28 M161 76 h18 M165 52 h10" stroke="' + ink + '" stroke-width="2.6" fill="none"/>' + man(170, 26, 0.8) + '<path d="M158 -22 l5 9 l7 -11 l7 11 l5 -9 v14 h-24z" fill="#c9a106" stroke="' + ink + '" stroke-width="1.6" transform="translate(0 6)"/>' + man(104, 124, 0.85) + man(238, 124, 0.85) + man(72, 128, 0.7);
      cap = '“자리 좀 바꿔 주면 안 됩니까?” “줄 서세요.”'; }
    else if ((form.match(/W/g) || []).length === 3 || (s.winRun || 0) >= 3) { ttl = '고공 행진';
      scene = '<path d="M40 130 Q150 120 250 40" fill="none" stroke="' + ink + '" stroke-width="2" stroke-dasharray="6 5"/><g transform="translate(250 40) rotate(38)"><path d="M0 -28 q14 16 10 44 h-20 q-4 -28 10 -44z" fill="#f3eee2" stroke="' + ink + '" stroke-width="2.4"/><path d="M-10 10 l-10 12 h10z M10 10 l10 12 h-10z" fill="#b3261e" stroke="' + ink + '" stroke-width="1.6"/><path d="M-5 18 q5 16 10 0" fill="#c9a106" stroke="' + ink + '" stroke-width="1.6"/></g>' + man(70, 128, 0.9) + man(104, 130, 0.8);
      cap = '“어디까지 가는 거죠?” “모릅니다. 연료는 아직 남았대요.”'; }
    else if ((form.match(/L/g) || []).length >= 2) { ttl = '오늘의 날씨';
      scene = '<path d="M110 50 q-22 0 -22 -18 q0 -18 22 -16 q8 -18 30 -12 q22 -8 30 14 q22 0 20 18 q-2 14 -20 14z" fill="#d9cfb8" stroke="' + ink + '" stroke-width="2.4"/><path d="M118 62 l-6 16 M140 62 l-6 16 M162 62 l-6 16 M184 62 l-6 16 M128 86 l-6 16 M172 86 l-6 16" stroke="' + ink + '" stroke-width="2"/><rect x="96" y="124" width="110" height="8" fill="' + ink + '"/>' + man(150, 120, 0.9) + '<path d="M150 74 v22 M126 76 q24 -22 48 0z" fill="#b3261e" stroke="' + ink + '" stroke-width="2"/>';
      cap = '“예보에는 분명 맑음이라고 했는데요…”'; }
    else if (g && g.res === 'D') { ttl = '공평한 저울';
      scene = '<path d="M160 30 v96 M130 126 h60 M90 46 h140" stroke="' + ink + '" stroke-width="3" fill="none"/><path d="M90 46 l-20 40 h40z M230 46 l-20 40 h40z" fill="none" stroke="' + ink + '" stroke-width="2"/><path d="M68 86 q22 16 44 0 M208 86 q22 16 44 0" fill="#d9cfb8" stroke="' + ink + '" stroke-width="2.2"/>' + ball(90, 78, 9) + ball(230, 78, 9);
      cap = '“이기지도 지지도 않는 법만큼은 완벽하게 익혔습니다.”'; }
    else { ttl = '감독실 풍경';
      scene = '<rect x="170" y="30" width="100" height="64" fill="#f3eee2" stroke="' + ink + '" stroke-width="2.4"/><path d="M180 80 l18 -22 l16 12 l20 -30 l26 18" fill="none" stroke="#b3261e" stroke-width="2.6"/><rect x="60" y="100" width="90" height="8" fill="' + ink + '"/><path d="M70 108 v26 M140 108 v26" stroke="' + ink + '" stroke-width="3"/>' + man(104, 86, 0.9) + ball(134, 92, 8);
      cap = pos ? '“' + pos + '위라… 그래프는 올라가는데 내 흰머리도 같이 올라가네.”' : '“그래프는 올라가는데 내 흰머리도 같이 올라가네.”'; }
    return '<h5 class="pp-h">✏️ 오늘의 만평 <small>' + esc(ttl) + '</small></h5><div class="pp-toon"><svg viewBox="0 0 320 150" role="img" aria-label="만평: ' + esc(ttl) + '"><rect x="1" y="1" width="318" height="148" fill="none" stroke="' + ink + '" stroke-width="2"/>' + scene + '</svg><p>' + esc(cap) + '</p></div>';
  }
  function paperLettersHtml(d) {
    var s = d.status || {}, club = d.club || '우리 팀', sd = paperSeed(d), pick = pickBy(sd), form = (s.form || '').slice(-5), w5 = (form.match(/W/g) || []).length, l5 = (form.match(/L/g) || []).length;
    var top = (d.squad || []).slice().sort(function (x, y) { return (y.goals || 0) - (x.goals || 0); })[0], tn = top && top.goals ? lastName(top.name) : '', kid = (d.squad || []).filter(function (p) { return p.age && p.age <= 19 && (p.minutes || 0) > 300; }).sort(function (x, y) { return (y.minutes || 0) - (x.minutes || 0); })[0];
    var away = d.records && d.records.away, home = d.records && d.records.home, pool = [];
    if (w5 >= 4) pool.push(['시즌권 20년 차', '요즘은 월요일 출근길이 가볍습니다. 회사 사람들이 먼저 축구 얘기를 꺼내요. 이런 날이 올 줄은 몰랐습니다.', '저희도 요즘 마감이 즐겁습니다.']);
    if (l5 >= 3) pool.push(['속 타는 아버지', '아들에게 ' + club + ' 유니폼을 사 준 걸 요즘 조금 미안하게 생각합니다. 그래도 팀은 바꾸는 게 아니라고 가르쳤습니다.', '유니폼은 오래 입을수록 값어치가 생깁니다. 조금만 더요.']);
    if (s.position && d.media && d.media - s.position >= 5) pool.push(['동네 내기왕', '시즌 전에 ' + d.media + '위 한다고 쓴 귀사 기사, 오려서 냉장고에 붙여 놨습니다. 해명 기다립니다.', '저희 냉장고에도 붙어 있습니다. 반성 중입니다.']);
    if (s.position && d.media && s.position - d.media >= 5) pool.push(['실망한 회원', '시즌 전 기대가 컸던 만큼 지금 순위표를 보기가 힘듭니다. 감독님 인터뷰 말고 경기력으로 듣고 싶습니다.', '']);
    if (tn) pool.push(['9번 유니폼 주인', tn + ' 이름을 등에 새기길 잘했습니다. 다만 다른 선수들도 골문이 어디 있는지 알았으면 좋겠습니다.', '']);
    if (kid) pool.push(['유스 경기 단골', jos(lastName(kid.name), '은', '는') + ' 유스팀 때부터 지켜봤습니다. ' + kid.age + '살이 저렇게 뛰는데 저는 그 나이에 뭘 했나 싶습니다.', '저희도 같은 생각을 하며 기사를 씁니다.']);
    if (away && home && away.played >= 4 && away.won / away.played > home.won / Math.max(1, home.played) + 0.15) pool.push(['홈 경기만 가는 사람', '원정에서는 그렇게 잘하면서 왜 제가 가는 홈 경기만 비기는 겁니까. 제가 안 가는 게 답인가요?', '구단 관계자의 답: “한 번만 쉬어 보시죠.”']);
    pool.push(['매점 단골', '경기 내용은 차치하고, 하프타임 매점 줄이 전반전보다 깁니다. 핫도그 사다가 후반 첫 골을 놓쳤습니다.', '']);
    pool.push(['라디오 중계 애청자', '해설진이 “괜찮은 시도였어요”라고 하면 저는 골이 안 들어갔다는 뜻으로 알아듣습니다. 이제 익숙합니다.', '']);
    pool.push(['원정 버스 3호차', '원정 버스에서 부른 응원가가 경기장에서보다 컸습니다. 다음에는 경기장에서도 그만큼 부릅시다.', '']);
    var sit = pool.slice(0, pool.length - 3), gen = pool.slice(-3), out = [];
    for (var i = 0; i < sit.length && out.length < 2; i++) out.push(sit[(sd + i) % sit.length]);
    for (var j = 0; out.length < 3; j++) out.push(gen[(sd + j) % 3]);
    return '<h5 class="pp-h">✉️ 독자의 소리 <small>가상 독자 투고</small></h5><div class="pp-letters">' + out.map(function (x) { return '<div><p>“' + esc(x[1]) + '”</p><b>— ' + esc(x[0]) + '</b>' + (x[2] ? '<em>편집자: ' + esc(x[2]) + '</em>' : '') + '</div>'; }).join('') + '</div>';
  }
  function paperRumorsHtml(d) {
    var sq = d.squad || [], club = d.club || '우리 팀', sd = paperSeed(d), out = [], maxM = Math.max.apply(null, sq.map(function (p) { return p.minutes || 0; }).concat([1]));
    var bigger = (d.table || []).filter(function (t) { return !t.mine; }).slice(0, 8).map(function (t) { return t.team; }), suitor = function (salt) { return bigger.length ? bigger[(sd + salt * 13) % bigger.length] : '빅클럽'; };
    var stars = function (n) { return '<i class="rel" title="신뢰도">' + '★★★'.slice(0, n) + '<u>' + '★★★'.slice(n) + '</u></i>'; };
    var add = function (tag, head, body, rel) { out.push('<div><span>' + tag + '</span><b>' + esc(head) + '</b><p>' + esc(body) + '</p><em>신뢰도 ' + stars(rel) + '</em></div>'); };
    var con = sq.filter(function (p) { var mo = p.contract ? dkMonths(d, p.contract) : null; return mo != null && mo > 0 && mo <= 12 && (p.minutes || 0) >= maxM * 0.4; }).sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); })[0];
    if (con) add('재계약', lastName(con.name) + ' 재계약 협상, 아직 제자리', '계약이 ' + ymd(con.contract) + '에 끝나는 ' + lastName(con.name) + '의 재계약이 늦어지고 있다. ' + suitor(1) + ' 쪽에서 상황을 지켜본다는 얘기가 돈다.', 2);
    var kid = sq.filter(function (p) { return p.age && p.age <= 21 && (p.rating || 0) >= 7.1 && (p.minutes || 0) >= maxM * 0.3; }).sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); })[0];
    if (kid) add('관심', '스카우트들의 수첩에 오른 이름, ' + lastName(kid.name), kid.age + '세에 평점 ' + num(kid.rating, 2) + '. 최근 경기 관중석에 ' + suitor(2) + ' 스카우트가 앉아 있었다는 목격담이 있다. 구단은 “팔 생각 없다”는 입장.', 1 + (sd % 2));
    try { var weak = dkCheck(d).rows.slice().sort(function (a, b) { return a.score - b.score; })[0]; if (weak && weak.lv !== 'good') add('영입', '다음 이적시장 1순위는 ' + (DK_KO[weak.k] || weak.k), '구단 내부에서는 ' + (DK_KO[weak.k] || weak.k) + ' 자리를 가장 먼저 보강해야 한다는 의견이 많다. 스카우트팀이 후보 명단을 추리는 중이라고 한다.', 2 + (weak.lv === 'bad' ? 1 : 0)); } catch (e) { }
    var sad = sq.filter(function (p) { return /Poor|Very Poor|Abysmal|나쁨|매우 나쁨/i.test(p.morale || '') || ((d.issues || []).some(function (i) { return i.player === p.name; })); }).sort(function (a, b) { return (a.minutes || 0) - (b.minutes || 0); })[0];
    if (sad) add('불만', lastName(sad.name) + ', 출전 시간에 불만?', '라커룸에서 ' + lastName(sad.name) + '의 표정이 어둡다는 얘기가 나온다. 에이전트가 임대나 이적을 알아본다는 소문도 있지만 확인된 건 없다.', 1);
    var m = d.market || {}; if (m.transferBudget && m.transferBudgetRaw > 0) add('예산', '남은 이적 예산 ' + m.transferBudget, '구단 금고에는 아직 ' + m.transferBudget + '가 남아 있다. 깜짝 영입이 나와도 이상하지 않은 금액이다.', 3);
    if (!out.length) return '';
    return '<h5 class="pp-h">🕵️ 루머 밀 <small>기록을 바탕으로 지어낸 가상 소문 · 실제 게임 진행과 무관</small></h5><div class="pp-rumors">' + out.slice(0, 4).join('') + '</div>';
  }
  function paperPundTableHtml(d) {
    var st = loadJson(pgKey(d), null); if (!st || !st.table) return '';
    var rows = PUNDITS.map(function (p, i) { return { p: p, pt: st.table[i] || 0, ex: (st.exact || [])[i] || 0 }; }).sort(function (a, b) { return b.pt - a.pt || b.ex - a.ex; });
    if (!rows[0].pt) return '';
    var mx = Math.max(1, rows[0].pt);
    return '<h5 class="pp-h">📊 해설진 적중 순위 <small>스코어 정확히 3점 · 승무패만 1점</small></h5><div class="pp-ptab">' + rows.map(function (r, i) { return '<div' + (i === 0 ? ' class="best"' : '') + '><i>' + (['🥇', '🥈', '🥉'][i] || (i + 1)) + '</i><b>' + r.p.icon + ' ' + esc(r.p.name) + '</b><span class="bar"><u style="width:' + Math.round(r.pt * 100 / mx) + '%"></u></span><em>' + r.pt + '점' + (r.ex ? ' · 정확 ' + r.ex + '번' : '') + '</em></div>'; }).join('')
      + '</div><p class="pp-ptn">' + esc(jos(rows[0].p.name, '이', '가')) + ' 선두. ' + (rows[rows.length - 1].pt < rows[0].pt ? '꼴찌 ' + esc(jos(rows[rows.length - 1].p.name, '은', '는')) + ' “축구는 숫자가 아니다”라고 해명했다.' : '아직은 다들 비슷하다.') + '</p>';
  }
  function paperCard(d) {
    var p = d.paper, news = d.news || [];
    if (!d.seasonComplete && d.status && d.status.played) {
      var col = ''; try { col = columnHtml(d); } catch (e) { col = ''; }
      var trn = ''; try { trn = transferNewsHtml(d); } catch (e) { trn = ''; }
      var sd = 0, sk = (d.gameDate || '') + (d.club || ''); for (var q = 0; q < sk.length; q++) sd = (sd * 31 + sk.charCodeAt(q)) % 100003;
      var studio = ''; try { studio = punditHtml(d, function (list, salt) { return list[(sd + (salt || 0) * 7) % list.length]; }); } catch (e) { studio = ''; }
      var newsHtml = news.length ? '<div class="pp-news">' + news.map(function (n) { return '<div><span>' + esc(n.kicker || '') + '</span><b>' + esc(String(n.title || '').replace(/\u00B4/g, '')) + '</b><p>' + esc(String(n.text || '').replace(/\u00B4/g, '')) + '</p></div>'; }).join('') + '</div>' : '';
      var mast = '<div class="pp-mast"><b>FM 스포츠 데일리</b><span>' + esc(ymd(d.gameDate)) + ' · ' + esc(d.season || '') + ' 시즌</span></div>';
      var sf = function (f) { try { return f(d) || ''; } catch (e) { return ''; } };
      var rum = sf(paperRumorsHtml), back = sf(paperRatingsHtml), toon = sf(paperCartoonHtml), let0 = sf(paperLettersHtml);
      var p4 = back || toon || let0 ? mast + back + '<div class="pp-two">' + '<div>' + toon + '</div><div>' + let0 + '</div></div>' : '';
      if (col) return '<div class="card paper">' + bookHtml('paper', [{ tab: '1면 · 칼럼', html: col }, { tab: '2면 · 스튜디오', html: studio ? mast + studio : '' }, { tab: '3면 · 이적·루머', html: trn || newsHtml || rum ? mast + trn + rum + newsHtml : '' }, { tab: '4면 · 평점·만평·독자', html: p4 }]) + '</div>';
    }
    // Off-season too (the summer window): the transfer articles alone make a paper.
    var trOnly = ''; try { trOnly = transferNewsHtml(d); } catch (e) { trOnly = ''; }
    if (!p && !news.length && !trOnly) return '';
    var html = '<div class="card paper">';
    if (!p && trOnly) html += '<div class="pp-mast"><b>FM 스포츠 데일리</b><span>' + esc(ymd(d.gameDate)) + (d.season ? ' · ' + esc(d.season) + ' 시즌' : '') + '</span></div>';
    if (p) html += '<div class="pp-mast"><b>' + esc(p.masthead || 'YAGOBI SPORTS') + '</b><span>' + esc(p.edition || ymd(d.gameDate)) + '</span></div>'
      + (p.kicker ? '<span class="pp-kick">' + esc(p.kicker) + '</span>' : '') + '<h2>' + esc(p.headline) + '</h2>' + (p.subhead ? '<p class="pp-sub">' + esc(p.subhead) + '</p>' : '')
      + (p.lead ? '<p class="pp-lead">' + esc(p.lead) + '</p>' : '') + (p.body || []).slice(0, 2).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('')
      + (p.quote ? '<blockquote>“' + esc(p.quote) + '”' + (p.quoteBy ? '<cite>— ' + esc(String(p.quoteBy).replace(/^[—\-\s]+/, '')) + '</cite>' : '') + '</blockquote>' : '');
    html += trOnly;
    if (news.length) html += '<div class="pp-news">' + news.map(function (n) { return '<div><span>' + esc(n.kicker || '') + '</span><b>' + esc(String(n.title || '').replace(/\u00B4/g, '')) + '</b><p>' + esc(String(n.text || '').replace(/\u00B4/g, '')) + '</p></div>'; }).join('') + '</div>';
    return html + '</div>';
  }
  function moodCard(d) {
    var f = d.fans, b = d.board, s = d.supporters;
    if (!f && !b && !s) return '';
    var html = '<div class="card moodcard"><h3>분위기<small>이사회 · 팬</small></h3>';
    if (f) {
      var mood = Math.max(0, Math.min(100, f.mood || 0));
      html += '<div class="mood-gauge"><div class="mg-bar"><i style="left:' + mood + '%"></i></div><div class="mg-lab"><span>😡</span><b>' + esc(f.label || '') + ' · ' + mood + '</b><span>🥰</span></div><p>' + esc(f.text || '') + '</p>'
        + ((f.trends || []).length ? '<div class="trends">' + f.trends.map(function (t) { return '<span>#' + esc(String(t).replace(/^#/, '')) + '</span>'; }).join('') + '</div>' : '')
        + ((f.posts || []).length ? '<div class="posts">' + f.posts.map(function (t) { return '<p>💬 ' + esc(t) + '</p>'; }).join('') + '</div>' : '') + '</div>';
    }
    function conf(title, c) {
      if (!c) return '';
      return '<div class="conf"><b>' + title + '</b>' + [['전체', c.overall], ['경기', c.matches], ['스쿼드', c.squad], ['이적', c.transfers]].filter(function (x) { return x[1]; })
        .map(function (x) { return '<div><span>' + x[0] + '</span><em>' + esc(x[1]) + '</em></div>'; }).join('') + '</div>';
    }
    return html + '<div class="confs">' + conf('🏛 이사회', b) + conf('📣 서포터', s) + '</div></div>';
  }
  function rivalCard(d) {
    var r = d.extras && d.extras.rival; if (!r) return '';
    var games = (r.games || []).map(function (g) { var p = g.split('|'); return '<div class="rv-g rv-' + ({ W: 'W', D: 'D', L: 'L' }[p[1]] || 'D') + '"><b>' + ({ W: '승', D: '무', L: '패' }[p[1]] || '') + '</b><span>' + esc(p[0]) + '</span></div>'; }).join('');
    var tot = Math.max(1, r.won + r.drawn + r.lost);
    return '<div class="card rival"><h3>' + esc(r.title || '라이벌') + '<small>' + esc(r.subtitle || '') + '</small></h3><div class="rv-head"><b>' + teamLogo(d, r.team, 'tlogo big') + 'vs ' + esc(r.team) + '</b><span>' + r.played + '경기 ' + r.won + '승 ' + r.drawn + '무 ' + r.lost + '패 · ' + r.gf + '득 ' + r.ga + '실</span></div>'
      + '<div class="rv-bar"><i class="w" style="width:' + (r.won * 100 / tot) + '%"></i><i class="d" style="width:' + (r.drawn * 100 / tot) + '%"></i><i class="l" style="width:' + (r.lost * 100 / tot) + '%"></i></div>'
      + (r.verdict ? '<p class="rv-v">' + esc(r.verdict) + '</p>' : '') + (games ? '<div class="rv-games">' + games + '</div>' : '') + '</div>';
  }
  function mvpCard(d) {
    var x = d.extras; if (!x || !x.mvp) return '';
    var max = Math.max.apply(null, x.mvp.map(function (c) { return c.share || 1; }));
    return '<div class="card"><h3>' + esc(x.mvpTitle || '시즌 MVP 레이스') + '<small>지금까지 기록 기준</small></h3><div class="mvp">' + x.mvp.map(function (c, i) {
      return '<div class="mv' + (i === 0 ? ' top1' : '') + '" data-pid="' + esc(cleanName(c.name)) + '"><span class="lr">' + (i + 1) + '</span><b class="mv-n">' + faceByName(d, c.name, 'face xs') + esc(cleanName(c.name)) + '<em>' + esc(posName(c.pos) || '') + '</em></b><div class="agebar"><i style="width:' + Math.round((c.share || 0) * 100 / max) + '%"></i></div><span class="num">' + (c.share || 0) + '%</span></div>';
    }).join('') + '</div></div>';
  }
  function stocksCard(d) {
    var x = d.extras; if (!x || !x.stocks) return '';
    return '<div class="card"><h3>선수 주가<small>영입가 대비 지금 가치</small></h3><div class="stocks">' + x.stocks.map(function (s) {
      var up = s.change >= 0;
      return '<div class="stk" data-pid="' + esc(cleanName(s.name)) + '"><b class="mv-n">' + faceByName(d, s.name, 'face xs') + esc(cleanName(s.name)) + '</b><span>' + esc(s.buy || '') + ' → ' + esc(s.now || '') + '</span><em class="' + (up ? 'up' : 'dn') + '">' + (up ? '▲' : '▼') + Math.abs(Math.round(s.change)) + '%</em>' + (s.grade ? '<i>' + esc(s.grade) + '</i>' : '') + '</div>';
    }).join('') + '</div></div>';
  }
  function personaCard(title, p) {
    if (!p) return '';
    return '<div class="card persona"><h3>' + title + '</h3><div class="ps-head">' + (p.code ? '<span class="ps-code">' + esc(p.code) + '</span>' : '') + '<div><b>' + esc(p.name) + '</b>' + (p.kicker ? '<em>' + esc(p.kicker) + '</em>' : '') + '</div></div>'
      + (p.text ? '<p>' + esc(p.text) + '</p>' : '') + (p.axes || []).map(function (a) {
        var v = Math.max(0, Math.min(1, a.value > 1 ? a.value / 100 : a.value));
        return '<div class="axis"><span class="' + (!a.rightWins ? 'on' : '') + '">' + esc(a.left) + '</span><div class="ax-bar"><i style="left:' + Math.round(v * 100) + '%"></i></div><span class="' + (a.rightWins ? 'on' : '') + '">' + esc(a.right) + '</span></div>';
      }).join('') + '</div>';
  }
  function weatherCard(d) {
    var x = d.extras; if (!x || !x.weather) return '';
    return '<div class="card"><h3>시즌 날씨<small>' + esc(x.weatherHeadline || '월별 성적을 날씨로') + '</small></h3><div class="wx">' + x.weather.map(function (w) {
      return '<div class="wxm l' + w.level + '"><span>' + esc(w.month) + '</span><i>' + esc(w.icon || '') + '</i><b>' + esc(w.temp || '') + '</b><em>' + esc(w.record || w.label || '') + '</em></div>';
    }).join('') + '</div></div>';
  }
  function jinxCard(d) {
    var x = d.extras; if (!x || (!x.jinx && !x.big)) return '';
    var html = '<div class="card"><h3>징크스 · 명경기</h3>';
    if (x.jinx) html += '<ul class="jinx">' + x.jinx.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
    if (x.big) html += '<div class="bigm">' + x.big.map(function (m) { return '<div class="' + (m.win ? 'big-W' : 'big-L') + '"><span>' + esc(m.label || '') + '</span><b>' + esc(m.opp || '') + ' ' + esc(m.score || '') + '</b><em>' + esc(m.meta || '') + '</em></div>'; }).join('') + '</div>';
    return html + '</div>';
  }
  function trophyCard(d) {
    var t = d.trophies || [];
    var html = '<div class="card trophyroom"><h3>트로피 진열장<small><button type="button" class="linkbtn" data-goto="trophy">트로피룸 열기 →</button></small></h3>';
    if (!t.length) return html + '<p class="empty">아직 진열된 트로피가 없어요. 첫 우승을 기다려요! 🏆</p></div>';
    return html + '<div class="shelves">' + t.map(function (s) {
      return '<div class="shelf"><img class="shelf-logo" src="/img/comp/' + encodeURIComponent(s.name) + '" alt="" onload="this.parentNode.classList.add(\'has-logo\')" onerror="this.remove()"><div class="cups-row">' + s.seasons.map(function (y) { return '<span class="cupicon" title="' + esc(y) + '">🏆<em>' + esc(String(y).replace(/^20/, "'")) + '</em></span>'; }).join('') + '</div><b>' + esc(s.name) + '</b><span>' + s.seasons.length + '회</span></div>';
    }).join('') + '</div></div>';
  }
  function renderStory(d) {
    var v = $('view-story');
    function sc(f) { return safeCard(f); }
    var left = [sc(function () { return paperCard(d); }), sc(function () { return aiInterviewCard(d); }), sc(function () { return aiColumnCard(d); }), rivalCard(d)].filter(Boolean).join('');
    var right = [sc(function () { return aiNewsCard(d); }), sc(function () { return seasonReviewCard(d); }), sc(function () { return albumCard(d); }), personaCard('팀 컬러', d.extras && d.extras.style), weatherCard(d), personaCard('감독 유형', d.extras && d.extras.manager), sc(function () { return aiDocuCard(d); }), sc(function () { return aiRivalCard(d); }), milestonesCard(d), mvpCard(d), stocksCard(d), trophyCard(d), jinxCard(d)].filter(Boolean).join('');
    v.innerHTML = '<div class="story-bar"><div><b>스토리</b><span>시즌 결산의 이야기들을 지금 시점으로 · 날짜가 바뀌면 갱신돼요</span></div><button type="button" class="ghost" id="rewindBtn">📸 시즌 리와인드</button><button type="button" class="ghost" id="shareCard">📷 자랑 카드 저장</button></div>'
      + safeCard(function () { return aiControlCard(d); }) + '<div class="cols even"><div class="stack">' + (left || '<div class="card"><p class="empty">시즌이 조금 진행되면 기사와 팬 반응이 나와요.</p></div>') + '</div><div class="stack">' + right + '</div></div>';
    var b = $('shareCard'); if (b) b.onclick = function () { shareImage(d); };
  }


  // ══ v5.1: transfer window report, challenges, season rewind ══════════════════════════════

  // Money as the game writes it ("£12.5M", "€800K", "12억 5,000만"): a number to compare two amounts
  // written the same way (a fee and a value range). Null when it cannot be read.
  function parseMoney(text) {
    if (text == null) return null;
    var s = String(text).replace(/\s+/g, '');
    var unitK = { '억': 1e8, '만': 1e4, '천': 1e3 };
    var norm = function (n) {
      if (n.indexOf(',') >= 0 && n.indexOf('.') >= 0) return parseFloat(n.replace(/,/g, ''));
      if (/^\d{1,3}(,\d{3})+$/.test(n)) return parseFloat(n.replace(/,/g, ''));
      return parseFloat(n.replace(',', '.'));
    };
    if (/[억만천]/.test(s)) {
      var total = 0, m, re = /([0-9][0-9.,]*)([억만천])/g, any = false;
      while ((m = re.exec(s))) { total += norm(m[1]) * unitK[m[2]]; any = true; }
      var rest = s.replace(/[0-9][0-9.,]*[억만천]/g, '').match(/[0-9][0-9.,]*/);
      if (rest) total += norm(rest[0]);
      return any && total > 0 ? total : null;
    }
    var x = s.match(/([0-9][0-9.,]*)([KkMmBb])?/);
    if (!x) return null;
    var v = norm(x[1]); if (isNaN(v)) return null;
    var mul = { k: 1e3, m: 1e6, b: 1e9 }[(x[2] || '').toLowerCase()] || 1;
    return v * mul;
  }
  function valueMid(minText, maxText) {
    var a = parseMoney(minText), b = parseMoney(maxText);
    if (a && b) return (a + b) / 2;
    return a || b || null;
  }

  // What each player was worth while he was ours (a sold player is no longer in the squad).
  function valMemKey(d) { return 'yagobi.valmem.' + (d.career || d.club || ''); }
  function rememberValues(d) {
    var key = valMemKey(d), mem = loadJson(key, {}), n = 0;
    (d.squad || []).forEach(function (p) {
      if (!p.name || (!p.valueMin && !p.valueMax)) return;
      var nm = cleanName(p.name), was = mem[nm];
      if (!was || was.min !== p.valueMin || was.max !== p.valueMax) { mem[nm] = { min: p.valueMin || null, max: p.valueMax || null, date: d.gameDate || '' }; n++; }
    });
    if (!n) return mem;
    var names = Object.keys(mem);
    if (names.length > 500) names.sort(function (a, b) { return (mem[a].date || '').localeCompare(mem[b].date || ''); }).slice(0, names.length - 500).forEach(function (k) { delete mem[k]; });
    saveJson(key, mem);
    return mem;
  }

  // Transfer windows by date: summer to 2 September, winter to 3 February (most European leagues;
  // a league that closes on another day is reported a little early or late).
  function windowsAround(d) {
    var y = parseInt((d.gameDate || '').slice(0, 4), 10); if (!y) return [];
    var list = [];
    [y - 1, y].forEach(function (yr) {
      list.push({ id: yr + '-W', name: yr + ' 겨울', from: yr + '-01-01', to: yr + '-02-03' });
      list.push({ id: yr + '-S', name: yr + ' 여름', from: yr + '-06-01', to: yr + '-09-02' });
    });
    return list;
  }
  function openWindow(d) { var g = d.gameDate || ''; return windowsAround(d).filter(function (w) { return g >= w.from && g <= w.to; })[0] || null; }
  function dealsIn(d, w) {
    var m = d.market || {}, inW = function (t) { return t.date && t.date >= w.from && t.date <= w.to; };
    return { buys: (m.arrivals || []).filter(function (t) { return t.player && inW(t); }), sells: (m.departures || []).filter(function (t) { return t.player && inW(t); }) };
  }
  var BUY_V = {
    steal: ['💎', '헐값 영입', 5, 'good'], bargain: ['🎯', '가성비 딜', 4, 'good'], fair: ['🤝', '적정가', 3, 'even'],
    pricey: ['💸', '비싸게 샀다', 1.5, 'meh'], ripoff: ['🚨', '사기당했다', 0, 'bad'], free: ['🎁', '공짜 영입', 3.5, 'good'],
    loan: ['🔁', '임대', 3, 'even'], unknown: ['❔', '몸값 정보 없음', null, 'even'],
  };
  var SELL_V = {
    cashin: ['🤑', '장사 성공', 5, 'good'], good: ['👍', '잘 팔았다', 4, 'good'], fair: ['🤝', '제값 받음', 3, 'even'],
    cheap: ['😢', '헐값 매각', 1, 'bad'], free: ['👋', '자유 이적', 2, 'meh'], loan: ['🔁', '임대 보냄', null, 'even'], unknown: ['❔', '몸값 정보 없음', null, 'even'],
  };
  var FAN_LINES = {
    steal: ['이 가격에 이 선수를?? 단장님 사랑합니다', '상대 구단 단장 지금 잠 못 잔다', '이건 거의 도둑질 수준'],
    bargain: ['가성비 미쳤다', '이 정도면 잘 산 거 맞지?', '조용히 알찬 영입 ㅇㅈ'],
    fair: ['딱 적당한 가격', '나쁘지 않은 영입', '이제 실력으로 보여 줘'],
    pricey: ['좀 비싸게 주고 산 것 같은데…', '이 돈이면 다른 선수도 있었잖아', '기대치가 높아졌다, 잘해야 할 텐데'],
    ripoff: ['영수증 아직 있나요?', '상대 구단 오늘 회식한다', '협상 누가 했냐 진짜…'],
    free: ['공짜면 무조건 이득', '자유 계약 줍줍 성공', '이적료 0원의 행복'],
    loan: ['일단 써 보고 판단하자', '임대 효과 기대해 본다'],
    unknown: ['일단 지켜보자', '첫 경기 보고 판단합니다'],
    cashin: ['그 선수 이 가격에 팔았다고? 장사꾼이네', '지금 파는 게 정답이었다', '금고가 두둑해졌다'],
    good: ['아쉽지만 잘 판 듯', '보낼 때 보내야지'],
    sfair: ['제값은 받았다', '고마웠다, 잘 가'],
    cheap: ['이 가격에 보낸다고?!', '헐값에 넘긴 거 두고두고 후회할 듯', '단장 나와!'],
    sfree: ['계약 끝나서 그냥 보냈네…', '공짜로 내주다니 아쉽다'],
  };
  function lineFor(key, name) { var list = FAN_LINES[key] || FAN_LINES.unknown, h = 0; for (var i = 0; i < (name || '').length; i++) h = (h * 31 + name.charCodeAt(i)) % 9973; return list[h % list.length]; }
  function judgeBuy(d, t, mem) {
    var p = (d.squad || []).filter(function (q) { return (t.id != null && q.id === t.id) || cleanName(q.name) === cleanName(t.player); })[0];
    var vm = p ? valueMid(p.valueMin, p.valueMax) : null, valueText = p ? (p.valueMin && p.valueMax && p.valueMin !== p.valueMax ? p.valueMin + ' – ' + p.valueMax : p.valueMax || p.valueMin) : null;
    if (!vm && mem && mem[cleanName(t.player)]) { var w = mem[cleanName(t.player)]; vm = valueMid(w.min, w.max); valueText = w.min && w.max && w.min !== w.max ? w.min + ' – ' + w.max : w.max || w.min; }
    var fee = parseMoney(t.fee), key, ratio = null;
    if (t.loan) key = 'loan';
    else if (t.free || !(t.amount > 0)) key = 'free';
    else if (!vm || !fee) key = 'unknown';
    else { ratio = fee / vm; key = ratio <= 0.6 ? 'steal' : ratio <= 0.88 ? 'bargain' : ratio <= 1.2 ? 'fair' : ratio <= 1.6 ? 'pricey' : 'ripoff'; }
    return { name: cleanName(t.player), id: t.id, club: t.club, fee: t.fee, date: t.date, key: key, ratio: ratio, value: valueText, age: p ? p.age : null, pos: p ? posName(p.pos) : null };
  }
  function judgeSell(d, t, mem) {
    var w = mem[cleanName(t.player)], vm = w ? valueMid(w.min, w.max) : null, fee = parseMoney(t.fee), key, ratio = null;
    if (t.loan) key = 'loan';
    else if (t.free || !(t.amount > 0)) key = 'free';
    else if (!vm || !fee) key = 'unknown';
    else { ratio = fee / vm; key = ratio >= 1.5 ? 'cashin' : ratio >= 1.1 ? 'good' : ratio >= 0.8 ? 'fair' : 'cheap'; }
    return { name: cleanName(t.player), club: t.club, fee: t.fee, date: t.date, key: key, ratio: ratio, value: w ? (w.min && w.max && w.min !== w.max ? w.min + ' – ' + w.max : w.max || w.min) : null };
  }
  function windowGrade(buys, sells) {
    var sc = buys.map(function (b) { return BUY_V[b.key][2]; }).concat(sells.map(function (s) { return SELL_V[s.key][2]; })).filter(function (x) { return x != null; });
    if (!sc.length) return ['?', '평가 보류', '몸값 정보가 있는 거래가 없어요.'];
    var avg = sc.reduce(function (a, x) { return a + x; }, 0) / sc.length;
    return avg >= 4.3 ? ['S', '이적시장의 신', '이 단장, 다른 구단이 탐낸다'] : avg >= 3.6 ? ['A', '협상의 달인', '돈을 아주 잘 썼어요'] : avg >= 2.9 ? ['B', '무난한 장사', '큰 실수 없이 알차게'] : avg >= 2.2 ? ['C', '반반 장사', '잘한 거래와 아쉬운 거래가 섞였어요'] : avg >= 1.4 ? ['D', '영수증 확인 필요', '비싸게 사고 싸게 판 거래가 많아요'] : ['F', '이적시장 흑역사', '이사회가 면담을 요청했어요…'];
  }
  function buildWindowReport(d, w, mem) {
    var deals = dealsIn(d, w);
    var buys = deals.buys.map(function (t) { return judgeBuy(d, t, mem); }), sells = deals.sells.map(function (t) { return judgeSell(d, t, mem); });
    var perf = {}; try { gradeSignings(d).forEach(function (g) { perf[cleanName(g.t.player)] = g.key; }); } catch (e) { }
    buys.forEach(function (b) { b.perf0 = perf[b.name] || 'wait'; });
    var spent = 0, got = 0; deals.buys.forEach(function (t) { if (!t.loan && t.amount > 0) spent += t.amount; }); deals.sells.forEach(function (t) { if (!t.loan && t.amount > 0) got += t.amount; });
    return { id: w.id, name: w.name, from: w.from, to: w.to, closedAt: d.gameDate, club: d.club, season: d.season, buys: buys, sells: sells, grade: windowGrade(buys, sells), spent: spent, got: got, board: d.board && d.board.transfers || null };
  }
  function windowsKey(d) { return 'yagobi.windows.' + (d.career || d.club || ''); }
  function savedWindows(d) { return loadJson(windowsKey(d), {}); }

  // On each read: the window that just closed (within 30 days) gets its report once, with a pop-up; later,
  // a signing judged one way at the deadline that turned out the other way gets a notice once.
  function checkWindows(d) {
    var mem = rememberValues(d), all = savedWindows(d), changed = false, g = d.gameDate || '';
    windowsAround(d).forEach(function (w) {
      if (all[w.id] || g <= w.to) return;
      var days = (Date.parse(g) - Date.parse(w.to)) / 86400000; if (!(days >= 0 && days <= 30)) return;
      var r = buildWindowReport(d, w, mem); if (!r.buys.length && !r.sells.length) return;
      all[w.id] = r; changed = true;
      if (popOn('window')) windowPopup(d, r);
    });
    // Second opinions: the deadline verdict against how the player is doing now.
    var perf = {}; try { gradeSignings(d).forEach(function (x) { perf[cleanName(x.t.player)] = x.key; }); } catch (e) { }
    Object.keys(all).forEach(function (id) {
      // A second opinion needs time: a month after the deadline at the earliest.
      if (!all[id].closedAt || (Date.parse(g) - Date.parse(all[id].closedAt)) / 86400000 < 30) return;
      (all[id].buys || []).forEach(function (b) {
        var now = perf[b.name]; if (!now || now === 'wait' || now === 'gone' || b.rev) return;
        if (b.perf0 && b.perf0 === now) return; // the same verdict as at the deadline: nothing new
        var wasBad = b.key === 'pricey' || b.key === 'ripoff', wasGood = b.key === 'steal' || b.key === 'bargain' || b.key === 'fair' || b.key === 'free';
        if (wasBad && /jackpot|hit|value/.test(now)) { b.rev = 'up'; b.revAt = g; changed = true; toast('🔄', '평가 반전 · ' + b.name, '마감 때는 "' + BUY_V[b.key][1] + '"였는데, 지금은 "' + gradeInfo[now][1] + '"! 비싸게 산 게 아니었어요.', 'market'); }
        else if (wasGood && /bust|disaster/.test(now)) { b.rev = 'down'; b.revAt = g; changed = true; toast('📉', '먹튀 판정 · ' + b.name, '마감 때는 "' + BUY_V[b.key][1] + '"였는데, 지금은 "' + gradeInfo[now][1] + '"… 싸게 산 게 아니었어요.', 'market'); }
      });
    });
    if (changed) saveJson(windowsKey(d), all);
  }

  function windowCard(d) {
    var all = savedWindows(d), ids = Object.keys(all).sort().reverse(), open = openWindow(d);
    if (!ids.length && !open) return '';
    var rows = ids.slice(0, 6).map(function (id) {
      var r = all[id], rev = (r.buys || []).filter(function (b) { return b.rev; }).length;
      return '<button type="button" class="tw-row" data-twopen="' + esc(id) + '"><span class="tw-g g' + esc(r.grade[0]) + '">' + esc(r.grade[0]) + '</span><span><b>' + esc(r.name) + ' 이적시장</b><small>' + esc(r.club || '') + ' · 영입 ' + r.buys.length + ' · 방출 ' + r.sells.length + ' · ' + esc(r.grade[1]) + (rev ? ' · 🔄 평가 변화 ' + rev : '') + '</small></span><em>보기 →</em></button>';
    }).join('');
    var live = open ? '<button type="button" class="tw-row live" data-twopen="live"><span class="tw-g">⏳</span><span><b>' + esc(open.name) + ' 이적시장 (진행 중)</b><small>' + md(open.to) + ' 마감 예정 · 지금까지의 거래로 미리 보기</small></span><em>미리 보기 →</em></button>' : '';
    return '<div class="card twcard"><h3>📋 이적시장 결산<small>마감하면 알림과 함께 자동으로 정리돼요</small></h3><div class="tw-list">' + live + rows + '</div></div>';
  }

  function openWindowReport(d, id) {
    var mem = loadJson(valMemKey(d), {}), all = savedWindows(d), r;
    if (id === 'live') { var w = openWindow(d); if (!w) return; r = buildWindowReport(d, w, mem); r.live = true; }
    else r = all[id];
    if (!r) return;
    r.votes = r.votes || {};
    var perf = {}; try { gradeSignings(d).forEach(function (x) { perf[cleanName(x.t.player)] = x.key; }); } catch (e) { }
    var fresh = r.live || !r.closedAt || (Date.parse(d.gameDate || '') - Date.parse(r.closedAt)) / 86400000 < 30;
    var old = document.querySelector('.tw-ov'); if (old) old.remove();
    var M = function (n) { return n >= 1e6 ? '£' + (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n >= 1e3 ? '£' + Math.round(n / 1e3) + 'K' : '£' + n; };
    var seed = 0; (r.id + (r.club || '')).split('').forEach(function (c) { seed = (seed * 31 + c.charCodeAt(0)) % 9973; });
    var pick = function (list, salt) { return list[(seed + salt * 7) % list.length]; };
    // Best and worst deal of the window (by the price verdict).
    var scored = r.buys.map(function (b) { return { x: b, buy: true, s: BUY_V[b.key][2] }; }).concat(r.sells.map(function (x) { return { x: x, buy: false, s: SELL_V[x.key][2] }; })).filter(function (z) { return z.s != null; });
    scored.sort(function (a, b) { return b.s - a.s; });
    var best = scored[0], worst = scored.length > 1 ? scored[scored.length - 1] : null;
    if (worst && best && worst.s >= 3) worst = null; // no bad deal: no "worst"
    var goods = scored.filter(function (z) { return z.s >= 4; }).length, bads = scored.filter(function (z) { return z.s <= 1.5; }).length;
    var mood = goods > bads + 1 ? ['😍', '대만족', 88] : bads > goods + 1 ? ['😡', '부글부글', 18] : goods || bads ? ['🤔', '반신반의', 52] : ['😐', '조용', 50];
    var bestName = best ? best.x.name : '';
    var headline = r.grade[0] === 'S' || r.grade[0] === 'A' ? pick([bestName + ' ' + (best && best.buy ? '영입' : '매각') + '이 빛났다 — 단장, 이번엔 이겼다', '돈 냄새 맡는 단장, ' + r.name + ' 이적시장을 접수하다'], 1)
      : r.grade[0] === 'D' || r.grade[0] === 'F' ? pick(['영수증을 다시 보자 — ' + r.name + ' 이적시장의 씁쓸한 장부', (worst ? worst.x.name + ' 거래가 발목을 잡았다' : '비싸게 사고 싸게 팔았다')], 2)
      : pick(['잘한 것도, 아쉬운 것도 — ' + r.name + ' 이적시장 성적표', '평가는 시즌이 끝나 봐야 — 반반의 ' + r.name + ' 이적시장'], 3);
    var fanNicks = ['북쪽스탠드', '시즌권17년차', '전술충', '유스덕후', '주말직관러', '이적시장중독'];
    var fanPosts = [];
    scored.slice(0, 3).forEach(function (z, i) { var k = z.buy ? z.x.key : (z.x.key === 'fair' ? 'sfair' : z.x.key === 'free' ? 'sfree' : z.x.key); fanPosts.push([fanNicks[(seed + i) % fanNicks.length], z.x.name + ' — ' + lineFor(k, z.x.name)]); });
    if (worst && fanPosts.length < 4) fanPosts.push([fanNicks[(seed + 4) % fanNicks.length], worst.x.name + ' — ' + lineFor(worst.buy ? worst.x.key : 'cheap', worst.x.name + 'w')]);
    var studio = [
      ['마틴 크레인', '🌶️', r.grade[0] === 'S' || r.grade[0] === 'A' ? '인정할 건 인정하죠. 이번 이적시장은 잘했어요. …다음엔 어떻게 망칠지 지켜보겠습니다.' : bads ? '돈을 이렇게 쓰는 걸 보면 제가 단장실에 들어가고 싶어요.' : '무난했어요. 무난함으로 우승하는 팀은 없지만요.'],
      ['킥킥TV 잭', '📱', best ? '이번 창 하이라이트는 무조건 ' + best.x.name + '! 영상 제목 벌써 정했어요 🔥' : '조용한 이적시장… 이럴 때 영상 소재가 없어요 ㅠㅠ'],
      ['토마스 벨', '🧠', r.buys.length >= 4 ? '영입이 많으면 조직력이 흔들려요. 첫 두 달이 고비입니다.' : r.sells.length > r.buys.length ? '판 만큼 채웠는지가 관건이에요. 스쿼드 깊이를 확인해야 합니다.' : '필요한 자리만 정확히 건드린 이적시장이었어요.'],
    ];
    var vote = function (name) {
      if (r.live) return '';
      var v = r.votes[name];
      return '<div class="tw-vote" data-twv="' + esc(r.id) + '|' + esc(name) + '"><span>내 생각은?</span><button type="button" class="' + (v === 'up' ? 'on' : '') + '" data-v="up">👍 잘했다</button><button type="button" class="' + (v === 'down' ? 'on' : '') + '" data-v="down">👎 별로</button></div>';
    };
    var verdictOfVote = function (name) {
      var v = r.votes[name], now = perf[name]; if (!v || fresh || !now || now === 'wait' || now === 'gone') return '';
      var good = /jackpot|hit|value|good|fine/.test(now), bad = /flop|bust|disaster|meh/.test(now);
      if (!good && !bad) return '';
      var hit = (v === 'up' && good) || (v === 'down' && bad);
      return '<span class="tw-guess ' + (hit ? 'ok' : 'no') + '">' + (v === 'up' ? '👍' : '👎') + ' 내 예측 ' + (hit ? '적중!' : '빗나감') + '</span>';
    };
    var buyRow = function (b) {
      var v = BUY_V[b.key] || BUY_V.unknown, now = perf[b.name], bar = b.ratio ? Math.max(6, Math.min(100, Math.round(b.ratio * 50))) : 0;
      var later = now && now !== 'wait' && gradeInfo[now] ? '<div class="tw-later' + (b.rev ? ' ' + b.rev : '') + '">' + (fresh ? '지금까지 활약: ' : '지금 다시 보면: ') + gradeInfo[now][0] + ' <b>' + gradeInfo[now][1] + '</b>' + (b.rev === 'up' ? ' · 🔄 평가 반전!' : b.rev === 'down' ? ' · 📉 먹튀 판정' : '') + verdictOfVote(b.name) + '</div>' : '';
      return '<div class="tw-deal ' + v[3] + '">' + faceByName(d, b.name, 'face sm') + '<div class="tw-main"><b>' + esc(b.name) + '</b><small>' + esc([b.age ? b.age + '세' : '', b.pos || '', b.club ? b.club + '에서' : '', md(b.date)].filter(Boolean).join(' · ')) + '</small>'
        + (b.ratio ? '<div class="tw-vs"><span>이적료 <b>' + esc(b.fee) + '</b></span><span>몸값 ' + esc(b.value || '?') + '</span></div><div class="tw-bar"><i data-w="' + bar + '"></i><s title="몸값과 같은 가격"></s></div><em class="tw-ratio">몸값의 ' + Math.round(b.ratio * 100) + '%에 영입</em>' : '<div class="tw-vs"><span>' + esc(b.fee || v[1]) + '</span>' + (b.value ? '<span>몸값 ' + esc(b.value) + '</span>' : '') + '</div>')
        + '<p class="tw-fan">💬 “' + esc(lineFor(b.key, b.name)) + '”</p>' + punditOnDeal(b.key, b.name) + later + vote(b.name) + '</div><span class="tw-chip">' + v[0] + ' ' + v[1] + '</span></div>';
    };
    var sellRow = function (s) {
      var v = SELL_V[s.key] || SELL_V.unknown, fk = s.key === 'fair' ? 'sfair' : s.key === 'free' ? 'sfree' : s.key, bar = s.ratio ? Math.max(6, Math.min(100, Math.round(s.ratio * 50))) : 0;
      return '<div class="tw-deal ' + v[3] + '"><span class="initials">' + esc((s.name || '?').split(' ').map(function (x) { return x[0]; }).join('').slice(0, 2)) + '</span><div class="tw-main"><b>' + esc(s.name) + '</b><small>' + esc([s.club ? (s.key === 'loan' ? s.club + '에 임대' : ro(s.club)) : '', md(s.date)].filter(Boolean).join(' · ')) + '</small>'
        + '<div class="tw-vs"><span>' + (s.ratio ? '이적료 <b>' + esc(s.fee) + '</b>' : esc(s.fee || v[1])) + '</span>' + (s.value ? '<span>우리 팀 시절 몸값 ' + esc(s.value) + '</span>' : '') + '</div>'
        + (s.ratio ? '<div class="tw-bar"><i data-w="' + bar + '"></i><s></s></div><em class="tw-ratio">몸값의 ' + Math.round(s.ratio * 100) + '%에 매각</em>' : '') + '<p class="tw-fan">💬 “' + esc(lineFor(fk, s.name)) + '”</p>' + punditOnDeal(s.key, s.name) + vote(s.name) + '</div><span class="tw-chip">' + v[0] + ' ' + v[1] + '</span></div>';
    };
    var spot = function (z, label, cls) {
      if (!z) return '';
      var v = z.buy ? BUY_V[z.x.key] : SELL_V[z.x.key];
      return '<div class="tw-spot ' + cls + '"><span class="tw-spot-k">' + label + '</span>' + (z.buy ? faceByName(d, z.x.name, 'face') : '<span class="initials">' + esc(z.x.name.slice(0, 1)) + '</span>') + '<b>' + esc(z.x.name) + '</b><small>' + (z.buy ? '영입 · ' : '방출 · ') + esc(z.x.fee || v[1]) + (z.x.ratio ? ' (몸값의 ' + Math.round(z.x.ratio * 100) + '%)' : '') + '</small><em>' + v[0] + ' ' + v[1] + '</em></div>';
    };
    var ov = el('<div class="tw-ov"><div class="tw-box tw-v2" role="dialog" aria-label="이적시장 결산"><button type="button" class="tw-x" aria-label="닫기">✕</button>'
      + '<div class="tw-hero g' + esc(r.grade[0]) + 'h">'
      + '<div class="tw-stamp g' + esc(r.grade[0]) + '"><small>단장 평가</small><b>' + esc(r.grade[0]) + '</b></div>'
      + '<div class="tw-hero-t"><span class="tw-kick">' + (r.live ? '⏳ 진행 중 · 미리 보기' : '📋 이적시장 결산') + ' · ' + esc(r.club || '') + '</span><h2>' + esc(headline) + '</h2><p><b>' + esc(r.grade[1]) + '</b> — ' + esc(r.grade[2]) + '</p></div></div>'
      + '<div class="tw-kpis"><div><span>📥 영입</span><b>' + r.buys.length + '명</b><em>' + (r.spent ? M(r.spent) : '이적료 없음') + '</em></div><div><span>📤 방출</span><b>' + r.sells.length + '명</b><em>' + (r.got ? M(r.got) : '이적료 없음') + '</em></div>'
      + '<div><span>💰 순지출</span><b>' + (r.spent - r.got > 0 ? M(r.spent - r.got) : r.spent - r.got < 0 ? '+' + M(r.got - r.spent) : '0') + '</b><em>' + (r.spent - r.got < 0 ? '흑자 이적시장' : r.board ? '이사회: ' + esc(r.board) : '') + '</em></div>'
      + '<div><span>📣 팬 반응</span><b>' + mood[0] + ' ' + mood[1] + '</b><div class="tw-meter"><i data-w="' + mood[2] + '"></i></div></div></div>'
      + '<div class="tw-spots four">' + extremesHtml(d, r, 'tw-spot', true) + '</div>'
      + '<div class="tw-cols"><div class="tw-feed"><h4>📱 팬 게시판</h4>' + fanPosts.map(function (f, i) { return '<div class="tw-post"><b>' + esc(f[0]) + '</b><p>' + esc(f[1]) + '</p><span>♥ ' + (40 + ((seed * (i + 3)) % 260)) + '</span></div>'; }).join('') + '</div>'
      + '<div class="tw-feed"><h4>🎙️ 스튜디오 <small>(가상 해설진)</small></h4>' + studio.map(function (x) { return '<div class="tw-post studio"><b>' + x[1] + ' ' + esc(x[0]) + '</b><p>“' + esc(x[2]) + '”</p></div>'; }).join('') + '</div></div>'
      + (r.buys.length ? '<h4>📥 영입 · 잘 샀을까?</h4>' + r.buys.map(buyRow).join('') : '')
      + (r.sells.length ? '<h4>📤 방출 · 잘 팔았을까?</h4>' + r.sells.map(sellRow).join('') : '')
      + '<p class="tw-note">몸값은 게임이 보여 주는 예상 시세(최소~최대)의 가운데 값이에요. 막대의 흰 선이 몸값과 같은 가격이고, 막대가 짧을수록 싸게 산 거예요. 👍/👎로 내 생각을 남겨 두면, 한 달 뒤 실제 활약과 맞춰 볼 수 있어요.</p>'
      + '</div></div>').firstChild;
    document.body.appendChild(ov);
    // The bars grow in after the window opens.
    setTimeout(function () { [].forEach.call(ov.querySelectorAll('[data-w]'), function (i) { i.style.width = i.getAttribute('data-w') + '%'; }); }, 60);
    var close = function () { ov.remove(); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    ov.onclick = function (e) {
      var vb = e.target.closest && e.target.closest('.tw-vote button');
      if (vb) {
        var box = vb.parentNode, key = box.getAttribute('data-twv').split('|'), store = savedWindows(d), rep = store[key[0]];
        if (rep) { rep.votes = rep.votes || {}; rep.votes[key[1]] = rep.votes[key[1]] === vb.getAttribute('data-v') ? undefined : vb.getAttribute('data-v'); r.votes = rep.votes; saveJson(windowsKey(d), store); }
        [].forEach.call(box.querySelectorAll('button'), function (x) { x.classList.toggle('on', r.votes[key[1]] === x.getAttribute('data-v')); });
        return;
      }
      if (e.target === ov || e.target.closest('.tw-x')) close();
    };
  }

  // ── Challenges: a long-term goal chosen in Yagobi, tracked on every read ──
  // Share of the squad's minutes played by players of the club's own country (null without nationality data).
  function localShare(d) {
    var home = d.nation, mins = 0, local = 0, known = 0;
    if (!home) return null;
    (d.squad || []).forEach(function (p) { var m = p.minutes || 0; mins += m; if (p.nation) { known++; if (p.nation === home) local += m; } });
    return known && mins ? local * 100 / mins : null;
  }
  var CHALLENGES = [
    { id: 'youthonly', icon: '🌱', name: '유스 온리', how: '한 시즌 리그 출전 시간의 40% 이상을 우리 유스 출신으로 채우고 시즌 완주', check: function (d) {
      var mins = 0, ym = 0; (d.squad || []).forEach(function (p) { mins += p.minutes || 0; });
      yTracks(d).forEach(function (x) { if (x.p && x.p.firstTeam && !x.p.onLoan) ym += x.p.mins || 0; });
      var share = mins ? ym * 100 / mins : 0;
      return { pct: Math.min(100, share * 2.5), text: '유스 출신 출전 시간 ' + Math.round(share) + '% (목표 40%)', done: !!d.seasonComplete && share >= 40 };
    } },
    { id: 'zero', icon: '🚀', name: '제로 투 히어로', how: '도전 시작 뒤 승격 2번 + 리그 우승 1번', check: function (d, base) {
      var cs = (d.careerSeasons || []).filter(function (c) { return c.season > base.season || (c.season === base.season && d.seasonComplete); });
      var promo = cs.filter(function (c) { return /승격/.test(c.outcome || ''); }).length;
      var titles = (d.seasonLines || []).filter(function (l) { return l.season >= base.season && l.pos === 1 && (l.season !== d.season || d.seasonComplete); }).length;
      return { pct: Math.round((Math.min(promo, 2) + Math.min(titles, 1)) * 100 / 3), text: '승격 ' + promo + '/2 · 리그 우승 ' + titles + '/1', done: promo >= 2 && titles >= 1 };
    } },
    { id: 'giant', icon: '🦁', name: '슬리핑 자이언츠', how: '강등권·하위권 예상 팀으로 리그 4위 안에 시즌 마감', check: function (d, base) {
      var s = d.status || {}, size = s.size || 20, pos = s.position || size;
      var best = (d.seasonLines || []).filter(function (l) { return l.season > base.season && l.club === base.club; }).reduce(function (a, l) { return Math.min(a, l.pos || 99); }, 99);
      var done = best <= 4 || (d.seasonComplete && d.club === base.club && pos <= 4);
      return { pct: done ? 100 : Math.max(0, Math.min(99, Math.round((size - pos) * 100 / Math.max(1, size - 4)))), text: '시작 때 예상 ' + (base.media || '?') + '위 → 지금 ' + pos + '위 (목표 4위 안)' + (base.media && base.media <= 8 ? ' · 원래 상위권 예상 팀이라 쉬운 편이에요' : ''), done: done };
    } },
    { id: 'invincible', icon: '🛡️', name: '무패 우승', how: '리그에서 한 번도 지지 않고 우승', check: function (d) {
      var s = d.status || {}, total = Math.max(1, ((s.size || 20) - 1) * 2), alive = (s.lost || 0) === 0;
      return { pct: alive ? Math.round((s.played || 0) * 100 / total) : 0, text: alive ? (s.played || 0) + '경기 무패 진행 중 · ' + (s.position || '?') + '위' : '이번 시즌은 ' + s.lost + '패 — 다음 시즌에 다시 도전', done: !!d.seasonComplete && alive && s.position === 1 };
    } },
    { id: 'moneyball', icon: '🧮', name: '머니볼', how: '이적 순지출 0 이하로, 개막 전 예상보다 3계단 이상 높게 시즌 마감', check: function (d) {
      var s = d.status || {}, net = d.market && d.market.netRaw, media = d.media, pos = s.position;
      var okNet = net == null || net <= 0, gap = media && pos ? media - pos : 0;
      return { pct: Math.round(((okNet ? 50 : 0) + Math.max(0, Math.min(50, gap * 50 / 3)))), text: '순지출 ' + (d.market && d.market.net || '0') + (okNet ? ' ✓' : ' ✗') + ' · 예상 ' + (media || '?') + '위 → 지금 ' + (pos || '?') + '위', done: !!d.seasonComplete && okNet && gap >= 3 };
    } },
    { id: 'hunter', icon: '🗺️', name: '리그 사냥꾼', how: '서로 다른 리그 3곳에서 우승 (펜타곤 챌린지의 시작)', check: function (d, base) {
      var won = {}; (d.seasonLines || []).forEach(function (l) { if (l.season >= base.season && l.pos === 1 && (l.season !== d.season || d.seasonComplete)) won[l.division] = 1; });
      var n = Object.keys(won).length;
      return { pct: Math.round(Math.min(n, 3) * 100 / 3), text: '우승한 리그 ' + n + '/3' + (n ? ' · ' + Object.keys(won).join(', ') : ''), done: n >= 3 };
    } },
    { id: 'localboys', icon: '🏡', name: '로컬 보이즈', how: '한 시즌 출전 시간의 70% 이상을 자국 선수로 채우고 리그 절반 위에서 마감', check: function (d) {
      var sh = localShare(d), s = d.status || {}, half = Math.ceil((s.size || 20) / 2);
      if (sh == null) return { pct: 0, text: '선수 국적 정보가 아직 없어요 (모드 업데이트 후 다음 갱신부터)', done: false };
      return { pct: Math.round(Math.min(sh / 70, 1) * 70 + (s.position && s.position <= half ? 30 : 0)), text: (d.nation || '자국') + ' 선수 출전 시간 ' + Math.round(sh) + '% (목표 70%) · 지금 ' + (s.position || '?') + '위 (목표 ' + half + '위 안)', done: !!d.seasonComplete && sh >= 70 && s.position <= half };
    } },
    { id: 'dynasty', icon: '👑', name: '왕조', how: '같은 클럽으로 리그 3연패', check: function (d) {
      var lines = (d.seasonLines || []).filter(function (l) { return l.club === d.club && (l.season !== d.season || d.seasonComplete); }), run = 0, best = 0;
      lines.forEach(function (l) { run = l.pos === 1 ? run + 1 : 0; best = Math.max(best, run); });
      return { pct: Math.round(Math.min(run, 3) * 100 / 3), text: '지금 리그 ' + run + '연패 중 (최고 ' + best + '연패)', done: best >= 3 };
    } },
  ];
  function chKey(d) { return 'yagobi.challenge.' + (d.career || d.club || ''); }
  function chState(d) { return loadJson(chKey(d), { active: null, done: [] }); }
  function challengeCard(d) {
    var st = chState(d), act = st.active && CHALLENGES.filter(function (c) { return c.id === st.active.id; })[0];
    var doneIds = (st.done || []).map(function (x) { return x.id; });
    var head = '<div class="card chcard"><h3>🎯 챌린지<small>골라 두면 Yagobi가 계속 진행 상황을 체크해요 · 완료 ' + doneIds.length + '/' + CHALLENGES.length + '</small></h3>';
    if (act) {
      var pr = { pct: 0, text: '' }; try { pr = act.check(d, st.active) || pr; } catch (e) { }
      return head + '<div class="ch-active"><span class="ch-ic">' + act.icon + '</span><div><b>' + esc(act.name) + '</b><small>' + esc(act.how) + '</small><div class="bar"><i style="width:' + Math.max(2, Math.min(100, pr.pct || 0)) + '%"></i></div><em>' + esc(pr.text || '') + ' · ' + ymd(st.active.date) + '부터 도전 중</em></div><button type="button" class="ghost" data-chdrop="1">포기</button></div></div>';
    }
    return head + '<p class="empty" style="padding:2px 0 10px">하나를 골라 커리어 목표로 삼아 보세요. 달성하면 축하 알림과 업적이 나와요.</p><div class="ch-list">' + CHALLENGES.map(function (c) {
      var done = doneIds.indexOf(c.id) >= 0;
      return '<button type="button" class="ch-pick' + (done ? ' done' : '') + '" data-chpick="' + c.id + '"><span>' + c.icon + '</span><b>' + esc(c.name) + (done ? ' ✓' : '') + '</b><small>' + esc(c.how) + '</small></button>';
    }).join('') + '</div></div>';
  }
  function checkChallenge(d) {
    var st = chState(d); if (!st.active) return;
    var c = CHALLENGES.filter(function (x) { return x.id === st.active.id; })[0]; if (!c) return;
    var pr = null; try { pr = c.check(d, st.active); } catch (e) { pr = null; }
    if (!pr || !pr.done) return;
    st.done = (st.done || []).concat([{ id: c.id, date: d.gameDate, club: d.club }]); st.active = null; saveJson(chKey(d), st);
    if (popOn('challenge')) celebrate({ kicker: '챌린지 완료!', cicon: c.icon, name: c.name, tier: 'legend', detail: c.how, category: 'Yagobi 챌린지', view: 'ach' });
  }
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest || !state.data) return;
    var b;
    if ((b = t.closest('[data-chpick]'))) {
      var d = state.data, id = b.getAttribute('data-chpick');
      saveJson(chKey(d), { active: { id: id, date: d.gameDate, season: d.season, club: d.club, division: d.division, media: d.media }, done: chState(d).done || [] });
      toast('🎯', '챌린지 시작', (CHALLENGES.filter(function (c) { return c.id === id; })[0] || {}).name + ' — 업적 화면에서 진행 상황을 볼 수 있어요.', 'ach'); renderAch(d); return;
    }
    if ((b = t.closest('[data-chdrop]'))) {
      // Two presses: a stray click does not throw away a long challenge.
      if (!b.getAttribute('data-sure')) { b.setAttribute('data-sure', '1'); b.textContent = '한 번 더 누르면 포기'; setTimeout(function () { if (b.isConnected) { b.removeAttribute('data-sure'); b.textContent = '포기'; } }, 3000); return; }
      var st = chState(state.data); st.active = null; saveJson(chKey(state.data), st); renderAch(state.data); return;
    }
    if ((b = t.closest('[data-twopen]'))) { openWindowReport(state.data, b.getAttribute('data-twopen')); return; }
    if (t.closest('#rewindBtn')) { openRewind(state.data); return; }
  });

  // ── Season rewind: the season as a story (any time; offered once when the season ends) ──
  // Story-style: progress bars on top, tap the right half (or →) for the next, auto-play.
  function rewindSlides(d) {
    var s = d.status || {}, r = d.records || {}, sq = d.squad || [], club = d.club || '우리 팀', out = [];
    var done = !!d.seasonComplete, size = s.size || 20;
    var cnt = function (n, suf) { return '<b class="rw-num" data-count="' + (n || 0) + '">0</b>' + (suf ? '<span class="rw-suf">' + suf + '</span>' : ''); };
    var crest = d.hasCrest ? '<img class="rw-crest" src="/img/crest?v=' + encodeURIComponent(club) + '" alt="" onerror="this.remove()">' : '';
    out.push(['c1', '<div class="rw-cover">' + crest + '<span class="rw-kick">' + esc(d.season || '') + ' 시즌 ' + (done ? '리와인드' : '중간 리와인드') + '</span><h2>' + esc(club) + '</h2><div class="rw-pos">' + cnt(s.position || 0) + '<span>위</span></div><p>' + esc(d.division || '') + ' · ' + size + '팀 중</p>'
      + '<div class="rw-wdl"><span class="w">' + (s.won || 0) + '승</span><span class="d">' + (s.drawn || 0) + '무</span><span class="l">' + (s.lost || 0) + '패</span></div></div>']);
    out.push(['c2', '<span class="rw-kick">숫자로 본 시즌</span><h3>' + (s.played || 0) + '경기의 기록</h3><div class="rw-grid">'
      + '<div>' + cnt(s.points) + '<small>승점</small></div><div>' + cnt(s.goalsFor) + '<small>득점</small></div><div>' + cnt(s.goalsAgainst) + '<small>실점</small></div>'
      + '<div>' + cnt(r.cleanSheets) + '<small>무실점 경기</small></div><div>' + cnt(r.longestWin) + '<small>최다 연승</small></div><div>' + cnt(r.longestUnbeaten) + '<small>최다 무패</small></div></div>']);
    var rounds = ((d.chart && d.chart.rounds) || []).filter(function (x) { return x.pos; });
    if (rounds.length >= 3) {
      var W = 560, H = 230, pts = rounds.map(function (x, i) { return [24 + i * (W - 48) / Math.max(1, rounds.length - 1), 16 + (x.pos - 1) * (H - 32) / Math.max(1, size - 1)]; });
      var best = Math.min.apply(null, rounds.map(function (x) { return x.pos; })), worst = Math.max.apply(null, rounds.map(function (x) { return x.pos; }));
      var bi = rounds.map(function (x) { return x.pos; }).indexOf(best);
      var path = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
      out.push(['c3', '<span class="rw-kick">순위 그래프</span><h3>' + (worst - best >= 5 ? '롤러코스터 같았던 ' : worst - best <= 2 ? '흔들림 없던 ' : '오르락내리락한 ') + rounds.length + '라운드</h3>'
        + '<svg viewBox="0 0 ' + W + ' ' + H + '" class="rw-chart"><line x1="24" x2="' + (W - 24) + '" y1="16" y2="16" class="rw-top"/><polyline class="rw-line" fill="none" points="' + path + '"/>'
        + '<circle cx="' + pts[bi][0].toFixed(1) + '" cy="' + pts[bi][1].toFixed(1) + '" r="7" class="rw-best"/><circle cx="' + pts[pts.length - 1][0].toFixed(1) + '" cy="' + pts[pts.length - 1][1].toFixed(1) + '" r="8" class="rw-now"/></svg>'
        + '<p>최고 <b>' + best + '위</b> (' + rounds[bi].round + '라운드) · 최저 <b>' + worst + '위</b> · 지금 <b>' + (s.position || '?') + '위</b></p>']);
    }
    var games = []; try { games = seasonGames(d).filter(function (m) { return m.res === 'W'; }).sort(function (a, b) { return (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf; }).slice(0, 3); } catch (e) { games = []; }
    var bw = r.biggestWin, hd = r.heaviestDefeat;
    if (games.length >= 2) out.push(['c4', '<span class="rw-kick">명장면 TOP ' + games.length + '</span><h3>이 경기들은 잊지 말자</h3><div class="rw-top3">' + games.map(function (g, i) { return '<div><span class="rw-rank">' + (i + 1) + '</span><b>' + (g.home ? '홈 ' : '원정 ') + esc(g.opp) + '</b><em>' + g.gf + '-' + g.ga + '</em><small>' + ymd(g.date) + (g.comp ? ' · ' + esc(g.comp) : '') + '</small></div>'; }).join('') + '</div>']);
    if (bw || hd) out.push(['c5', '<span class="rw-kick">최고의 날 · 최악의 날</span><h3>천국과 지옥</h3><div class="rw-two">' + (bw ? '<div class="good"><span>🥳</span><b>' + (bw.home ? '홈 ' : '원정 ') + esc(bw.opp) + '</b><em>' + bw.gf + '-' + bw.ga + '</em><small>' + ymd(bw.date) + '</small></div>' : '') + (hd ? '<div class="bad"><span>😱</span><b>' + (hd.home ? '홈 ' : '원정 ') + esc(hd.opp) + '</b><em>' + hd.gf + '-' + hd.ga + '</em><small>' + ymd(hd.date) + '</small></div>' : '') + '</div>']);
    var top = sq.slice().sort(function (a, b) { return b.goals - a.goals; })[0], maker = sq.slice().sort(function (a, b) { return b.assists - a.assists; })[0];
    var mvp = sq.filter(function (p) { return p.apps >= Math.max(5, (s.played || 0) / 3) && p.rating; }).sort(function (a, b) { return b.rating - a.rating; })[0];
    var person = function (p, label, big, cls) { return p ? '<div class="rw-p ' + (cls || '') + '">' + faceHtml(p.id, cleanName(p.name), 'face lg') + '<span>' + label + '</span><b>' + esc(cleanName(p.name)) + '</b><em>' + big + '</em></div>' : ''; };
    if (mvp) out.push(['c6', '<span class="rw-kick">시즌 MVP</span>' + person(mvp, '평균 평점', num(mvp.rating, 2), 'hero') + '<p>' + mvp.apps + '경기 · ' + (mvp.goals || 0) + '골 · ' + (mvp.assists || 0) + '도움</p>']);
    if (top && top.goals) out.push(['c7', '<span class="rw-kick">공격 포인트 왕</span><div class="rw-people">' + person(top, '⚽ 득점왕', top.goals + '골') + person(maker && maker.assists && maker.name !== top.name ? maker : null, '🎯 도움왕', maker ? maker.assists + '도움' : '') + '</div>']);
    var g = []; try { g = gradeSignings(d).filter(function (x) { return x.key !== 'wait' && x.key !== 'gone'; }).sort(function (a, b) { return b.score - a.score; }); } catch (e) { }
    if (g.length) { var hit = g[0], miss = g.length > 1 ? g[g.length - 1] : null; out.push(['c8', '<span class="rw-kick">이적시장 돌아보기</span><h3>' + esc((d.market && d.market.net) ? '순지출 ' + d.market.net : '이적시장') + '</h3><div class="rw-two"><div class="good"><span>' + gradeInfo[hit.key][0] + '</span><b>' + esc(cleanName(hit.t.player)) + '</b><small>최고의 영입 · ' + esc(gradeInfo[hit.key][1]) + '</small></div>' + (miss && miss.score <= 2 && miss.score < hit.score ? '<div class="bad"><span>' + gradeInfo[miss.key][0] + '</span><b>' + esc(cleanName(miss.t.player)) + '</b><small>아쉬운 영입 · ' + esc(gradeInfo[miss.key][1]) + '</small></div>' : '') + '</div>']); }
    var kids = yTracks(d).filter(function (x) { return x.p && x.p.firstTeam && (x.p.mins || 0) > 0; }).sort(function (a, b) { return (b.p.mins || 0) - (a.p.mins || 0); }).slice(0, 3);
    if (kids.length) out.push(['c9', '<span class="rw-kick">🌱 유스가 해냈다</span><h3>우리가 키운 얼굴들</h3><div class="rw-people">' + kids.map(function (x) { return '<div class="rw-p">' + youthFace(x.p) + '<span>' + x.p.age + '세</span><b>' + esc(cleanName(x.p.name)) + '</b><em>' + num(x.p.mins) + '분</em></div>'; }).join('') + '</div>']);
    try {
      var log = recordMatches(d), by = {}; log.forEach(function (m) { (by[m.opp] = by[m.opp] || []).push(m); });
      var foes = Object.keys(by).map(function (k) { var x = by[k], w = 0, l = 0; x.forEach(function (m) { if (m.res === 'W') w++; else if (m.res === 'L') l++; }); return { t: k, n: x.length, w: w, l: l }; });
      var prey = foes.filter(function (x) { return x.n >= 2 && x.w > x.l; }).sort(function (a, b) { return (b.w - b.l) - (a.w - a.l); })[0], nem = foes.filter(function (x) { return x.n >= 2 && x.l > x.w; }).sort(function (a, b) { return (b.l - b.w) - (a.l - a.w); })[0];
      if (prey || nem) out.push(['c10', '<span class="rw-kick">📓 라이벌 일지</span><h3>단골손님과 천적</h3><div class="rw-two">' + (prey ? '<div class="good"><span>🍖</span><b>' + esc(prey.t) + '</b><small>단골 먹잇감 · ' + prey.w + '승 ' + (prey.n - prey.w - prey.l) + '무 ' + prey.l + '패</small></div>' : '') + (nem ? '<div class="bad"><span>👹</span><b>' + esc(nem.t) + '</b><small>천적 · ' + nem.w + '승 ' + (nem.n - nem.w - nem.l) + '무 ' + nem.l + '패</small></div>' : '') + '</div>']);
    } catch (e) { }
    var ach = (d.achievements && d.achievements.earned) || [];
    if (ach.length) out.push(['c11', '<span class="rw-kick">🏅 이번 시즌 업적</span><h3>' + cnt(ach.length, '개 달성') + '</h3><div class="rw-ach">' + ach.slice(0, 10).map(function (a) { var t = tierInfo[a.tier] || ['', '', '🏅']; return '<span>' + t[2] + ' ' + esc(a.name) + '</span>'; }).join('') + '</div>']);
    try {
      var takes = punditTakes(d, function (list, salt) { return list[(salt * 7 + (s.points || 0)) % list.length]; });
      out.push(['c12', '<span class="rw-kick">🎙️ 스튜디오 총평 (가상 해설진)</span><div class="rw-quotes">' + [takes[0], takes[3], takes[1]].map(function (t) { return '<div><b>' + t[0].icon + ' ' + esc(t[0].name) + '</b><p>“' + esc(t[1]) + '”</p></div>'; }).join('') + '</div>']);
    } catch (e) { }
    var line = done ? (s.position === 1 ? '챔피언의 시즌. 이 순간을 오래 기억하자.' : s.position && s.position > size - 3 ? '아픈 시즌이었다. 그래도 이야기는 계속된다.' : '고생 많았다. 다음 시즌은 더 높이.') : '아직 끝나지 않았다. 남은 경기에서 이야기를 더 쓰자.';
    var ch = null; try { var cs = chState(d); ch = cs.active && CHALLENGES.filter(function (c) { return c.id === cs.active.id; })[0]; } catch (e) { }
    out.push(['c1', '<div class="rw-cover"><span class="rw-kick">THE END' + (done ? '' : ' (아직은)') + '</span><h2>' + esc(line) + '</h2>' + (ch ? '<p>🎯 진행 중인 챌린지: <b>' + esc(ch.name) + '</b></p>' : '') + '<p>📷 스토리 탭의 "자랑 카드 저장"으로 시즌을 이미지로 남길 수 있어요.</p></div>']);
    return out;
  }
  function openRewind(d) {
    if (!d) return;
    var slides = rewindSlides(d), i = 0, timer = null, auto = true;
    var old = document.querySelector('.rw-ov'); if (old) old.remove();
    var ov = el('<div class="rw-ov"><div class="rw-box"><div class="rw-bars">' + slides.map(function () { return '<i><b></b></i>'; }).join('') + '</div>'
      + '<button type="button" class="tw-x rw-x" aria-label="닫기">✕</button><button type="button" class="rw-auto" title="자동 넘김">⏸</button><div class="rw-slide"></div>'
      + '<div class="rw-nav"><button type="button" class="ghost rw-prev">← 이전</button><span class="rw-count"></span><button type="button" class="rw-next">다음 →</button></div></div></div>').firstChild;
    document.body.appendChild(ov);
    var countUp = function () {
      [].forEach.call(ov.querySelectorAll('.rw-num'), function (n) {
        var to = parseFloat(n.getAttribute('data-count')) || 0, t0 = performance.now();
        var step = function (t) { var k = Math.min(1, (t - t0) / 900); n.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1 && n.isConnected) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      });
    };
    var show = function () {
      var box = ov.querySelector('.rw-box'); box.className = 'rw-box rw-' + slides[i][0];
      var sl = ov.querySelector('.rw-slide'); sl.innerHTML = slides[i][1]; sl.style.animation = 'none'; void sl.offsetWidth; sl.style.animation = '';
      [].forEach.call(ov.querySelectorAll('.rw-bars i'), function (b, k) { b.className = k < i ? 'done' : k === i ? 'now' + (auto ? ' run' : '') : ''; });
      ov.querySelector('.rw-prev').disabled = i === 0;
      ov.querySelector('.rw-next').textContent = i === slides.length - 1 ? '끝 ✓' : '다음 →';
      ov.querySelector('.rw-count').textContent = (i + 1) + ' / ' + slides.length;
      countUp();
      clearTimeout(timer); if (auto && i < slides.length - 1) timer = setTimeout(next, 6500);
    };
    var close = function () { clearTimeout(timer); ov.remove(); document.removeEventListener('keydown', onKey); };
    var next = function () { if (i < slides.length - 1) { i++; show(); } else { saveJson('yagobi.rewound.' + (d.career || d.club || ''), d.gameDate || true); close(); } };
    var prev = function () { if (i > 0) { i--; show(); } };
    var onKey = function (e) { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); next(); } else if (e.key === 'ArrowLeft') prev(); };
    document.addEventListener('keydown', onKey);
    ov.onclick = function (e) {
      if (e.target === ov || e.target.closest('.rw-x')) close();
      else if (e.target.closest('.rw-auto')) { auto = !auto; e.target.closest('.rw-auto').textContent = auto ? '⏸' : '▶'; show(); }
      else if (e.target.closest('.rw-next')) next();
      else if (e.target.closest('.rw-prev')) prev();
      else if (e.target.closest('.rw-slide')) { var b = ov.querySelector('.rw-slide').getBoundingClientRect(); if (e.clientX < b.left + b.width / 3) prev(); else next(); }
    };
    show();
  }
  // Pop-up cards: a picture-like summary first, the full page one click away.
  function summaryCard(opts) {
    var box = document.createElement('div'); box.className = 'celebrate';
    box.innerHTML = '<div class="sum-card ' + (opts.cls || '') + '"><button type="button" class="cb-x" aria-label="닫기" title="닫기">✕</button>' + opts.html
      + '<div class="sum-acts"><button type="button" class="cb-go sum-go">' + esc(opts.go || '자세히 보기') + ' →</button></div></div>';
    var close = function () { if (!box.parentNode) return; box.classList.add('out'); setTimeout(function () { box.remove(); nextCelebration(); }, 350); };
    box.onclick = function (e) { if (e.target.closest('.cb-x')) close(); else if (e.target.closest('.sum-go')) { close(); try { opts.onGo(); } catch (er) { } } };
    playTone('ach');
    celebrateQueue.push({ custom: box, close: close });
    if (!celebrating) nextCelebration();
  }
  // Best and worst of one side (signings or sales): the worst only when it is really worse.
  function dealExtremes(list, V) {
    var sc = (list || []).map(function (x) { return { x: x, s: V[x.key] ? V[x.key][2] : null }; }).filter(function (z) { return z.s != null; }).sort(function (a, b) { return b.s - a.s; });
    if (!sc.length) return { none: !(list || []).length, best: null, worst: null };
    var worst = sc.length > 1 && sc[sc.length - 1].s < sc[0].s && sc[sc.length - 1].s < 3 ? sc[sc.length - 1] : null;
    return { best: sc[0], worst: worst, single: sc.length === 1 };
  }
  // Four boxes: signings best/worst, sales best/worst ("없음" where there is nothing to show).
  function extremesHtml(d, r, cls, big) {
    var box = function (z, label, kind, buy, ex) {
      var V = buy ? BUY_V : SELL_V;
      if (!z) {
        var why = ex.none ? (buy ? '이번 이적시장 영입 없음' : '이번 이적시장 방출 없음') : ex.best === null ? '몸값 정보가 없어 평가 보류' : kind === 'worst' ? (ex.single ? '1건뿐이라 비교 없음' : '아쉬운 거래 없음 👍') : '–';
        return '<div class="' + cls + ' empty ' + kind + '"><span>' + label + '</span><b>' + why + '</b></div>';
      }
      var v = V[z.x.key];
      return '<div class="' + cls + ' ' + kind + '"><span>' + label + '</span>' + (big ? (buy ? faceByName(d, z.x.name, 'face') : '<span class="initials">' + esc(z.x.name.slice(0, 1)) + '</span>') : '') + '<b>' + esc(z.x.name) + '</b>' + (big ? '<small>' + esc(z.x.fee || v[1]) + (z.x.ratio ? ' (몸값의 ' + Math.round(z.x.ratio * 100) + '%)' : '') + '</small>' : '') + '<em>' + v[0] + ' ' + v[1] + '</em></div>';
    };
    var b = dealExtremes(r.buys, BUY_V), s = dealExtremes(r.sells, SELL_V);
    return box(b.best, '📥 영입 베스트', 'best', true, b) + box(b.worst, '📥 영입 워스트', 'worst', true, b) + box(s.best, '📤 방출 베스트', 'best', false, s) + box(s.worst, '📤 방출 워스트', 'worst', false, s);
  }
  function windowPopup(d, r) {
    var scored = r.buys.map(function (b) { return { x: b, buy: true, s: BUY_V[b.key][2] }; }).concat(r.sells.map(function (x) { return { x: x, buy: false, s: SELL_V[x.key][2] }; })).filter(function (z) { return z.s != null; }).sort(function (a, b) { return b.s - a.s; });
    var best = scored[0], worst = scored.length > 1 && scored[scored.length - 1].s < 3 ? scored[scored.length - 1] : null;
    var M = function (n) { return n >= 1e6 ? '£' + (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n >= 1e3 ? '£' + Math.round(n / 1e3) + 'K' : '£' + n; };
    var chip = function (z, label) { if (!z) return ''; var v = z.buy ? BUY_V[z.x.key] : SELL_V[z.x.key]; return '<div class="sum-deal"><span>' + label + '</span><b>' + esc(z.x.name) + '</b><em>' + v[0] + ' ' + v[1] + '</em></div>'; };
    summaryCard({ cls: 'tw-sum', go: '결산 자세히 보기', onGo: function () { openWindowReport(state.data || d, r.id); },
      html: '<div class="sum-top"><div class="tw-stamp g' + esc(r.grade[0]) + '"><small>단장 평가</small><b>' + esc(r.grade[0]) + '</b></div><div><span class="cb-kicker">📋 이적시장 마감</span><h2>' + esc(r.name) + ' 이적시장 결산</h2><p>' + esc(r.grade[1]) + ' — ' + esc(r.grade[2]) + '</p></div></div>'
        + '<div class="sum-kpis"><div><b>' + r.buys.length + '</b><span>영입</span></div><div><b>' + r.sells.length + '</b><span>방출</span></div><div><b>' + (r.spent ? M(r.spent) : '0') + '</b><span>지출</span></div><div><b>' + (r.got ? M(r.got) : '0') + '</b><span>수입</span></div></div>'
        + '<div class="sum-deals four">' + extremesHtml(d, r, 'sum-deal', false) + '</div>' });
  }
  function rewindPopup(d) {
    var s = d.status || {}, sq = d.squad || [], top = sq.slice().sort(function (a, b) { return b.goals - a.goals; })[0];
    summaryCard({ cls: 'rw-sum', go: '시즌 리와인드 보기', onGo: function () { openRewind(state.data || d); },
      html: '<span class="cb-kicker">📸 시즌 종료</span><h2>' + esc(d.season || '') + ' 시즌 리와인드</h2><div class="sum-big"><b>' + (s.position || '?') + '</b><span>위</span></div><p>' + esc(d.club || '') + ' · ' + esc(d.division || '') + '</p>'
        + '<div class="sum-kpis"><div><b>' + (s.points || 0) + '</b><span>승점</span></div><div><b>' + (s.won || 0) + '-' + (s.drawn || 0) + '-' + (s.lost || 0) + '</b><span>승-무-패</span></div><div><b>' + (s.goalsFor || 0) + '</b><span>득점</span></div><div><b>' + (top && top.goals ? esc(cleanName(top.name).split(' ').slice(-1)[0]) + ' ' + top.goals : '–') + '</b><span>득점왕</span></div></div>' });
  }
  function checkRewind(d) {
    if (!d.seasonComplete) return;
    var key = saveKey(d, 'rewind'); if (loadJson(key, null)) return;
    saveJson(key, d.gameDate || true);
    if (popOn('rewind')) rewindPopup(d);
  }


  // ══ v5.2: deadline day, social feed, pundit predictions, big-match special, weekly diary, album, museum ══
  function seedOf(t) { var h = 0; t = String(t || ''); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 99991; return h; }
  function pickBy(seed) { return function (list, salt) { return list[(seed + (salt || 0) * 7) % list.length]; }; }
  function careerKey(d, what) { return 'yagobi.' + what + '.' + (d.career || d.club || ''); }
  function lastName(n) { n = cleanName(n || ''); var p = n.split(' '); return p[p.length - 1] || n; }

  // ── 1. Deadline day: the last three days of a window ──
  function deadlineOf(d) {
    var g = d.gameDate || ''; if (!g) return null;
    var w = windowsAround(d).filter(function (x) { return g >= x.from && g <= x.to; })[0]; if (!w) return null;
    var left = Math.round((Date.parse(w.to) - Date.parse(g)) / 86400000);
    return left >= 0 && left <= 2 ? { w: w, left: left } : null;
  }
  function deadlineCard(d) {
    var dl = deadlineOf(d); if (!dl) return '';
    var deals = dealsIn(d, dl.w), all = deals.buys.map(function (t) { return { t: t, inb: true }; }).concat(deals.sells.map(function (t) { return { t: t, inb: false }; }))
      .sort(function (a, b) { return (b.t.date || '').localeCompare(a.t.date || ''); });
    var label = dl.left === 0 ? 'D-DAY · 오늘 밤 문이 닫혀요' : 'D-' + dl.left + ' · ' + md(dl.w.to) + ' 마감';
    return '<div class="card dlcard"><div class="dl-top"><span class="dl-live">⏰ 데드라인 데이</span><b>' + esc(dl.w.name) + ' 이적시장 ' + label + '</b><button type="button" class="ghost" data-twopen="live">지금까지 결산 미리 보기 →</button></div>'
      + '<div class="dl-ticker">' + (all.length ? all.slice(0, 6).map(function (x) { return '<span class="' + (x.inb ? 'in' : 'out') + '">' + (x.inb ? '📥 ' : '📤 ') + esc(cleanName(x.t.player)) + ' · ' + esc(x.t.loan ? '임대' : x.t.free || !x.t.amount ? '자유 이적' : x.t.fee || '') + '</span>'; }).join('') : '<span>아직 이번 이적시장 거래가 없어요. 마지막 날 깜짝 영입이 나올까요?</span>') + '</div>'
      + '<p class="dl-note">마감 전까지 새 이적이 생기면 🚨 속보 알림이 와요.</p></div>';
  }

  // ── 6. Pundit prediction game: five invented pundits call every match, a table keeps score ──
  function pgKey(d) { return saveKey(d, 'pundgame'); }
  function punditCalls(d, g) {
    var st = strengths(d) || { map: {} }, o = null; try { o = matchOdds(st, myTeamName(d), g.opp, g.home); } catch (e) { o = null; }
    var xg = o ? o.xg : 1.3, xa = o ? o.xga : 1.2, sd = seedOf(g.date + g.opp);
    var r = function (v) { return Math.max(0, Math.round(v)); };
    var noise = function (k) { return ((sd >> k) % 3) - 1; };
    var calls = [
      [r(xg - 0.6), r(xa + 0.3)],                                  // crane: expects the worst
      [r(xg), r(xa)],                                              // bell: by the numbers
      [r(xg + 0.7), r(xa)],                                        // leo: goals for us
      [r(xg + 1 + Math.max(0, noise(2))), r(xa + 0.8)],            // haru: wild score
      [r((xg + xa) / 2), r((xg + xa) / 2)],                        // dave: loves a draw
    ];
    return calls.map(function (c, i) { return { who: i, gf: c[0], ga: c[1] }; });
  }
  function pundGameTick(d) {
    var key = pgKey(d), st = loadJson(key, { open: {}, table: [0, 0, 0, 0, 0], exact: [0, 0, 0, 0, 0], last: null }), changed = false;
    var g = (d.next || [])[0];
    if (g && g.date && g.opp) { var id = g.date + '|' + g.opp; if (!st.open[id]) { st.open[id] = punditCalls(d, g); changed = true; } }
    (d.recent || []).forEach(function (m) {
      var id = m.date + '|' + m.opp, calls = st.open[id]; if (!calls) return;
      calls.forEach(function (c) {
        var res = c.gf > c.ga ? 'W' : c.gf < c.ga ? 'L' : 'D';
        if (c.gf === m.gf && c.ga === m.ga) { st.table[c.who] += 3; st.exact[c.who]++; } else if (res === m.res) st.table[c.who] += 1;
      });
      st.last = { id: id, opp: m.opp, gf: m.gf, ga: m.ga, calls: calls }; delete st.open[id]; changed = true;
    });
    if (changed) saveJson(key, st);
    return st;
  }
  function punditGameCard(d) {
    var st = loadJson(pgKey(d), null), g = (d.next || [])[0]; if (!st || (!g && !st.last)) return '';
    var calls = g ? st.open[g.date + '|' + g.opp] : null;
    var order = [0, 1, 2, 3, 4].sort(function (a, b) { return st.table[b] - st.table[a] || st.exact[b] - st.exact[a]; });
    var res = function (c) { return c.gf > c.ga ? 'w' : c.gf < c.ga ? 'l' : 'd'; };
    return '<div class="card pgcard"><h3>🎙️ 해설진 예측 게임<small>가상 해설진 · 정확히 맞히면 3점, 승무패만 맞히면 1점</small></h3>'
      + (calls ? '<div class="pg-next"><span>다음 경기 · ' + (g.home ? '홈 ' : '원정 ') + esc(g.opp) + ' · ' + md(g.date) + '</span><div class="pg-calls">' + calls.map(function (c) { var p = PUNDITS[c.who]; return '<div class="pg-call ' + res(c) + '"><i>' + p.icon + '</i><b>' + c.gf + '-' + c.ga + '</b><small>' + esc(p.name) + '</small></div>'; }).join('') + '</div></div>' : '')
      + (st.last ? '<p class="pg-last">지난 경기 ' + esc(st.last.opp) + ' <b>' + st.last.gf + '-' + st.last.ga + '</b> · ' + (function () { var hit = st.last.calls.filter(function (c) { return c.gf === st.last.gf && c.ga === st.last.ga; }).map(function (c) { return PUNDITS[c.who].name; }); return hit.length ? '🎯 정확히 맞힌 사람: ' + esc(hit.join(', ')) : '정확히 맞힌 사람은 없었어요'; })() + '</p>' : '')
      + '<div class="pg-table">' + order.map(function (i, k) { var p = PUNDITS[i]; return '<div class="' + (k === 0 && st.table[i] > 0 ? 'lead' : '') + '"><span>' + (k + 1) + '</span><b>' + p.icon + ' ' + esc(p.name) + '</b><em>' + st.table[i] + '점</em><small>정확 ' + st.exact[i] + '</small></div>'; }).join('') + '</div></div>';
  }

  // ── 5. Big-match special, with how the forecast moved ──
  function bigMatchOf(d) {
    var g = (d.next || [])[0]; if (!g) return null;
    var derby = d.extras && d.extras.rival && d.extras.rival.team, row = (d.table || []).filter(function (r) { return r.team === g.opp; })[0];
    var final = /결승|final|Final/.test(g.comp || '') && !/준결승|semi/i.test(g.comp || '');
    var kind = g.opp === derby ? ['⚔️', '더비 매치'] : final ? ['🏆', '결승전'] : row && row.pos <= 4 && d.status && d.status.position <= 6 ? ['🔥', '상위권 맞대결'] : row && row.pos === 1 ? ['👑', '선두와의 대결'] : null;
    if (!kind) return null;
    var days = Math.round((Date.parse(g.date) - Date.parse(d.gameDate || g.date)) / 86400000);
    return days >= 0 && days <= 7 ? { g: g, kind: kind, days: days, row: row } : null;
  }
  function predTrendSvg(d, W, H) {
    var h = oddsHistory(d).filter(function (x) { return x.likely && x.pos; }); if (h.length < 2) return '';
    var n = (d.status && d.status.size) || 20, p0 = h[0].p, p1 = h[h.length - 1].p, span = Math.max(1, p1 - p0);
    var x = function (p) { return 30 + (p - p0) / span * (W - 44); }, y = function (v) { return 10 + (v - 1) / Math.max(1, n - 1) * (H - 30); };
    var line = function (k) { return h.map(function (pt, i) { return (i ? 'L' : 'M') + x(pt.p).toFixed(1) + ' ' + y(pt[k]).toFixed(1); }).join(' '); };
    var ticks = [1, Math.ceil(n / 2), n].map(function (v) { return '<text x="22" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '위</text>'; }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="pt-svg">' + ticks + '<path d="' + line('pos') + '" class="pt-now"/><path d="' + line('likely') + '" class="pt-pred"/>'
      + '<text x="' + (W - 10) + '" y="' + (H - 4) + '" text-anchor="end">' + p1 + '경기</text><text x="30" y="' + (H - 4) + '">' + p0 + '경기</text></svg>';
  }
  function predTrendCard(d) {
    var h = oddsHistory(d).filter(function (x) { return x.likely; });
    var head = '<div class="card ptcard"><h3>📉 예측 순위 변화<small>그날그날 시뮬레이션한 "가장 유력한 최종 순위" vs 실제 순위</small></h3>';
    if (h.length < 2) return head + '<p class="empty">Yagobi를 켜 둔 채 리그 경기가 2경기 이상 지나면 그려져요.</p></div>';
    var a = h[0], b = h[h.length - 1], moved = a.likely - b.likely;
    return head + predTrendSvg(d, 640, 200) + '<div class="pt-leg"><span class="pred">예측 최종 순위</span><span class="now">실제 순위</span></div>'
      + '<p class="pt-say">' + (moved > 0 ? '시즌 초반 예측 ' + a.likely + '위 → 지금 예측 ' + b.likely + '위. 기대치를 ' + moved + '계단 끌어올렸어요.' : moved < 0 ? '시즌 초반 예측 ' + a.likely + '위 → 지금 예측 ' + b.likely + '위. 기대치가 ' + (-moved) + '계단 내려갔어요.' : '예측 최종 순위가 ' + b.likely + '위에서 흔들림 없이 유지되고 있어요.') + '</p></div>';
  }
  // Big-match special: a popup once per match (and whenever the band on 현황 is clicked).
  function openBigMatch(d) {
    var bm = bigMatchOf(d); if (!bm) return;
    var old = document.querySelector('.bm-ov'); if (old) old.remove();
    var g = bm.g, log = []; try { log = recordMatches(d).filter(function (m) { return m.opp === g.opp; }); } catch (e) { }
    var w = log.filter(function (m) { return m.res === 'W'; }).length, l = log.filter(function (m) { return m.res === 'L'; }).length, dr = log.length - w - l;
    var last = log[log.length - 1] || ((g.meetings || [])[0] ? g.meetings[0] : null);
    var o = null; try { o = matchOdds(strengths(d) || { map: {} }, myTeamName(d), g.opp, g.home); } catch (e) { }
    var calls = []; try { calls = punditCalls(d, g); } catch (e) { }
    var me = (d.table || []).filter(function (r) { return r.mine; })[0], lg = g.logo != null ? g.logo : (bm.row && bm.row.logo != null ? bm.row.logo : logoByTeam(d, g.opp));
    var side = function (name, img, row) { return '<div class="bmp-side">' + img + '<b>' + esc(name) + '</b><small>' + (row ? row.pos + '위 · 승점 ' + row.points : '&nbsp;') + '</small></div>'; };
    var mine = side(d.club || '', d.hasCrest ? '<img src="/img/crest" alt="" onerror="this.style.visibility=\'hidden\'">' : '<i></i>', me), opp = side(g.opp, lg != null ? '<img src="/img/club/' + lg + '" alt="" onerror="this.style.visibility=\'hidden\'">' : '<i></i>', bm.row);
    var trend = ''; try { trend = predTrendSvg(d, 640, 150) || ''; } catch (e) { trend = ''; }
    var ov = el('<div class="tw-ov bm-ov"><div class="tw-box bmp-box"><button type="button" class="tw-x" aria-label="닫기">✕</button>'
      + '<div class="bmp-head"><span class="bm-kind">' + bm.kind[0] + ' ' + bm.kind[1] + ' 특집</span><div class="bmp-vs">' + (g.home ? mine : opp) + '<div class="bmp-when"><b>' + (bm.days === 0 ? '오늘' : 'D-' + bm.days) + '</b><small>' + esc(g.comp || '') + ' · ' + (g.home ? '홈' : '원정') + ' · ' + md(g.date) + '</small></div>' + (g.home ? opp : mine) + '</div></div>'
      + '<div class="bmp-body"><div class="bm-grid"><div><span>역대 전적 (Yagobi 기록)</span><b>' + (log.length ? w + '승 ' + dr + '무 ' + l + '패' : '첫 만남') + '</b>' + (last ? '<small>지난 맞대결 ' + last.gf + '-' + last.ga + ' (' + ymd(last.date) + ')</small>' : '') + '</div>'
      + (o ? '<div><span>승리 확률</span><b>' + Math.round(o.win * 100) + '%</b><small>무 ' + Math.round(o.draw * 100) + '% · 패 ' + Math.round(o.loss * 100) + '% · 유력 ' + esc(o.score) + '</small></div>' : '')
      + (calls.length ? '<div><span>해설진 예측</span><b class="bmp-calls">' + calls.map(function (c) { return '<i>' + PUNDITS[c.who].icon + c.gf + '-' + c.ga + '</i>'; }).join('') + '</b></div>' : '') + '</div>'
      + (trend ? '<div class="bmp-trend"><span>이 경기 전까지 예측 최종 순위 흐름</span><div>' + trend + '</div></div>' : '')
      + '<div class="wn-nav"><small>빅매치 전에 한 번만 떠요 · "⚙️ 설정 · 테마"에서 끌 수 있어요</small><button type="button" class="primary" data-bmok="1">확인</button></div></div></div></div>').firstChild;
    document.body.appendChild(ov);
    var close = function () { ov.remove(); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape' || e.key === 'Enter') close(); };
    document.addEventListener('keydown', onKey);
    ov.onclick = function (e) { if (e.target === ov || e.target.closest('.tw-x') || e.target.closest('[data-bmok]')) close(); };
  }
  function bigMatchTick(d, tries) {
    try {
      var bm = bigMatchOf(d); if (!bm || !popOn('bigmatch') || (navigator.webdriver && !/[?&]bm=1/.test(location.search))) return;
      var key = 'yagobi.bm.' + (d.club || '') + '|' + bm.g.date + '|' + bm.g.opp;
      if (localStorage.getItem(key)) return;
      if (document.querySelector('.tw-ov, .celebrate, .modal.on, .diag-ov')) { if ((tries || 0) < 40) setTimeout(function () { bigMatchTick(state.data || d, (tries || 0) + 1); }, 3000); return; }
      localStorage.setItem(key, '1'); openBigMatch(d);
    } catch (e) { }
  }
  function bigMatchCard(d) {
    var bm = bigMatchOf(d); if (!bm) return '';
    var g = bm.g, log = []; try { log = recordMatches(d).filter(function (m) { return m.opp === g.opp; }); } catch (e) { }
    var w = log.filter(function (m) { return m.res === 'W'; }).length, l = log.filter(function (m) { return m.res === 'L'; }).length, dr = log.length - w - l;
    var last = log[log.length - 1] || ((g.meetings || [])[0] ? { date: g.meetings[0].date, gf: g.meetings[0].gf, ga: g.meetings[0].ga, res: g.meetings[0].res } : null);
    var st = strengths(d) || { map: {} }, o = null; try { o = matchOdds(st, myTeamName(d), g.opp, g.home); } catch (e) { }
    var calls = punditCalls(d, g);
    return '<div class="card bmcard slim" data-bmopen="1" title="눌러서 빅매치 특집 보기"><div class="bm-l"><div class="bm-head"><span class="bm-kind">' + bm.kind[0] + ' ' + bm.kind[1] + ' 특집</span><span class="bm-d">' + (bm.days === 0 ? '오늘' : 'D-' + bm.days) + '</span></div>'
      + '<h2>' + esc(d.club || '') + ' vs ' + esc(g.opp) + '</h2><p class="bm-sub">' + esc(g.comp || '') + ' · ' + (g.home ? '홈' : '원정') + ' · ' + md(g.date) + (bm.row ? ' · 상대 ' + bm.row.pos + '위' : '') + '</p></div>'
      + '<div class="bm-grid"><div><span>역대 전적 (Yagobi 기록)</span><b>' + (log.length ? w + '승 ' + dr + '무 ' + l + '패' : '첫 만남') + '</b>' + (last ? '<small>지난 맞대결 ' + last.gf + '-' + last.ga + ' (' + ymd(last.date) + ')</small>' : '') + '</div>'
      + (o ? '<div><span>승리 확률</span><b>' + Math.round(o.win * 100) + '%</b><small>무 ' + Math.round(o.draw * 100) + '% · 패 ' + Math.round(o.loss * 100) + '% · 유력 ' + esc(o.score) + '</small></div>' : '')
      + '<div><span>해설진 예측</span><b>' + calls.map(function (c) { return PUNDITS[c.who].icon + c.gf + '-' + c.ga; }).join(' ') + '</b><small>독설가 · 분석가 · 공격수 · 유튜버 · 진행자</small></div></div>'
      + (predTrendSvg(d, 640, 150) ? '<div class="bm-trend"><span>예측 최종 순위 흐름</span>' + predTrendSvg(d, 640, 150) + '</div>' : '') + '</div>';
  }

  // ── 2. Social feed: after every match a timeline of posts; the manager can post too ──
  function snsKey(d2) { return saveKey(d2, 'snsfeed'); }
  function feedTick(d) {
    var g = (d.recent || [])[0]; if (!g || !g.date) return;
    var key = snsKey(d), f = loadJson(key, { last: null, posts: [], mine: {} }), id = g.date + '|' + g.opp;
    if (f.last === id) return;
    f.last = id;
    var pick = pickBy(seedOf(id)), club = d.club || '우리 팀', res = g.res, sc = g.gf + '-' + g.ga, top = null;
    try { top = (d.squad || []).slice().sort(function (a, b) { return b.goals - a.goals; })[0]; } catch (e) { }
    var add = function (who, icon, role, text, likes) { f.posts.push({ id: id + '|' + f.posts.length, date: g.date, who: who, icon: icon, role: role, text: text, likes: likes, match: id }); };
    var gm0 = null, hero = '', mom = '', goat = '';
    try { gm0 = perfAll(d).games.filter(function (x) { return !x.multi && x.date === g.date; })[0]; if (gm0) { var ps0 = gm0.ps.slice(); var sc0 = ps0.filter(function (x) { return x.g; }).sort(function (a2, b2) { return b2.g - a2.g; })[0]; hero = sc0 ? lastName(sc0.n) : ''; var rs0 = ps0.filter(function (x) { return x.r && x.m >= 45; }).sort(function (a2, b2) { return b2.r - a2.r; }); mom = rs0[0] ? lastName(rs0[0].n) : ''; goat = rs0.length > 3 && rs0[rs0.length - 1].r <= 6.2 ? lastName(rs0[rs0.length - 1].n) : ''; } } catch (e) { }
    var diff = g.gf - g.ga, big = diff >= 3, hammered = diff <= -3, clean = g.ga === 0 && res !== 'L', nilnil = g.gf === 0 && g.ga === 0, st0 = d.status || {}, run = st0.winRun || 0;
    var rv0 = d.extras && d.extras.rival && d.extras.rival.team, derby = rv0 && rv0 === g.opp, star = hero || mom || (top ? lastName(top.name) : '우리 9번');
    add(club + ' 공식', '📢', '공식 계정', 'FT | ' + club + ' ' + sc + ' ' + g.opp + (res === 'W' ? pick([' ✅ 승점 3점!', ' ✅ 오늘 밤은 푹 주무세요.', ' ✅ 관리자도 소리 질렀습니다.'], 20) : res === 'D' ? pick([' 🤝 승점 1점', ' 🤝 …다음 경기 일정 안내드립니다.'], 21) : pick([' — 다음 경기에서 반드시.', ' — 관리자 오늘 조기 퇴근합니다.', ' — (댓글 기능이 잠시 꺼졌습니다)'], 22)), 900 + seedOf(id) % 4000);
    add(pick(['북쪽스탠드', '시즌권17년차', '주말직관러', '원정버스타는사람', '직관승률0프로', '아빠따라입덕'], 1), '🙋', '팬',
      derby && res === 'W' ? pick(['더비 이긴 날은 월요일 출근도 즐겁다', '오늘부터 이 동네는 ' + club + ' 색이다', '상대 팬 친구한테 전화 30통 거는 중 ㅋㅋ'], 2)
      : big ? pick([sc + ' 실화냐 ㅋㅋ 골 넣다 지쳐서 끝난 경기', '오늘 직관 간 사람이 승자. 나다.', '이 정도면 상대 골키퍼한테 사과해야 됨'], 2)
      : res === 'W' && diff === 1 ? pick(['이겼는데 왜 수명이 줄어든 기분이지', '마지막 10분은 눈 감고 봤다', '1골 차 승리는 심장에 해롭다. 그래도 3점!'], 2)
      : res === 'W' ? pick(['이게 우리 팀이지!! 오늘 밤 잠 다 잤다', '원정 간 보람 있다 ㅠㅠ 최고', '오늘 저녁은 치킨이다'], 2)
      : hammered ? pick(['버스비 환불해 줘라', '전반 끝나고 집에 간 사람이 승자', '오늘 경기 본 내 90분 돌려줘'], 3)
      : res === 'L' ? pick(['오늘 경기는 그냥 잊자… 아니 못 잊겠다', '감독님 교체 타이밍 진짜 왜 그래요', '괜찮아 축구는 원래 이런 거야 (안 괜찮음)'], 3)
      : nilnil ? pick(['0-0… 90분 동안 명상하고 왔습니다', '골대가 오늘 제일 잘했다'], 4) : pick(['이길 수 있었는데 아쉽다', '승점 1점이라도 감사합니다…', '무승부 장인 인정'], 4), 40 + seedOf(id + 'a') % 900);
    add('킥킥TV 잭', '📱', '축구 유튜버', res === 'W' ? pick(['오늘 하이라이트 영상 조회수 미쳤습니다 🔥 ' + club + ' 폼 진짜예요', '라이브 동접 신기록! 다들 ' + club + ' 보러 오셨네요 ㅋㅋ', '썸네일은 ' + star + ' 얼굴로 갑니다. 제목: "이 선수, 진짜입니다"'], 5) : res === 'L' ? pick(['오늘 영상 제목: "' + club + ', 무슨 일이야?" 😇', '댓글창 분위기 심상치 않네요… 해명 영상 각', '리액션 영상 찍다가 카메라 껐습니다'], 6) : pick(['무난했어요. 무난하면 조회수가 안 나와요 ㅠ', '이 경기 하이라이트는 30초면 충분할 듯'], 7), 300 + seedOf(id + 'h') % 3000);
    add('마틴 크레인', '🌶️', '해설가 (가상)', big ? '대승이네요. 그래도 실점 장면은 영상 다시 보세요.' : res === 'W' && clean ? '무실점은 칭찬합니다. 딱 거기까지만 칭찬합니다.' : res === 'W' ? '이겼으니 됐다? 경기 내용은 반성해야 합니다.' : hammered ? '오늘은 전술 얘기를 할 수가 없어요. 전술이 안 보였으니까요.' : res === 'L' ? '변명할 거리가 없어요. 오늘은 그냥 졌습니다.' : '비긴 게 아니라 이길 경기를 놓친 거예요.', 120 + seedOf(id + 'c') % 800);
    add(g.opp + ' 팬', '😤', '상대 팀 팬', res === 'W' ? pick(['심판이 오늘 ' + club + ' 편이었음', '다음엔 우리 홈에서 보자', '인정… 오늘은 너네가 잘했다', star + ' 우리 팀 올 생각 없냐'], 8) : res === 'L' ? pick([club + ' 별거 없네 ㅋㅋ', '오늘은 우리 날!', '다음에도 잘 부탁해 😏', '승점 자판기 감사합니다'], 9) : pick(['무승부면 우리가 이긴 걸로 치자', '다음엔 끝장 보자'], 10), 20 + seedOf(id + 'r') % 400);
    if (hero && res !== 'L') add(hero + ' 팬클럽', '⭐', '선수 팬', pick([hero + ' 오늘도 넣었다!! 우리 에이스', hero + ' 없으면 이 팀 없다 진짜', '오늘부로 ' + hero + ' 유니폼 주문했습니다', hero + ' 재계약 안 해 주면 구단 앞에 드러눕는다'], 11), 200 + seedOf(id + 't') % 1500);
    else if (top && top.goals && res === 'W') add(lastName(top.name) + ' 팬클럽', '⭐', '선수 팬', pick([lastName(top.name) + ' 시즌 ' + top.goals + '골!! 우리 에이스', lastName(top.name) + ' 없으면 이 팀 없다 진짜'], 11), 200 + seedOf(id + 't') % 1500);
    // The extras: one or two of these per match, picked by what actually happened.
    var extra0 = [];
    if (res === 'W' && run >= 3) extra0.push(['축구밈저장소', '🐸', '밈 계정', pick([run + '연승 중인 ' + club + ' 팬들 특: 갑자기 말이 많아짐', '"우승 얘기는 아직 이르다" ← ' + run + '연승 팀 팬이 제일 많이 하는 거짓말'], 12)]);
    if (hammered) extra0.push(['축구밈저장소', '🐸', '밈 계정', pick(['[속보] ' + club + ' 수비진, 오늘 경기 관중으로 집계', club + ' 팬 근황: 리모컨을 찾는 중'], 13)]);
    if (goat && res !== 'W') extra0.push(['전술충', '🤓', '전술 덕후', goat + ' 히트맵 봤는데… 그냥 산책 경로던데요']);
    if (mom && res === 'W') extra0.push(['전술충', '🤓', '전술 덕후', pick([mom + '의 오프 더 볼 움직임, 저만 봤나요? 3분짜리 분석 스레드 갑니다 🧵', '오늘 승부처는 ' + mom + ' 위치 조정이었음. 반박 안 받음'], 14)]);
    if (nilnil) extra0.push(['VAR실 직원 (가상)', '📺', '풍자 계정', '오늘은 볼 게 없어서 저희도 일찍 퇴근했습니다']);
    if (res === 'L' && diff === -1) extra0.push(['VAR실 직원 (가상)', '📺', '풍자 계정', pick(['그 장면이요? 저희 커피 타러 갔을 때였어요', '화면이 잠깐 안 나왔습니다. 진짜로요.'], 15)]);
    if (big) extra0.push(['동네치킨 ' + club + '점', '🍗', '가상 스폰서', '약속대로 오늘 ' + g.gf + '골 기념 ' + g.gf + '천 원 할인! (사장님 울고 계심)']);
    if (res === 'W' && hero) extra0.push(['파브리지오 루머노', '🕵️', '이적 기자 (가상)', pick(['들리는 얘기: 빅클럽 스카우트가 오늘 ' + hero + '을(를) 보러 왔다. Here we… 아직 아님.', hero + ' 관련 문의 전화가 오늘만 세 통. 구단은 "판매 불가" 입장.'], 16)]);
    if (res === 'L' && run === 0 && (st0.unbeatenRun || 0) === 0) extra0.push(['파브리지오 루머노', '🕵️', '이적 기자 (가상)', '감독 거취 관련해서는… 아직 아무 전화도 안 왔습니다. 아직은요.']);
    if (derby) extra0.push(['동네 이발소 사장님', '💈', '지역 주민', res === 'W' ? '오늘 ' + club + ' 유니폼 입고 오면 커트 반값' : res === 'L' ? '오늘은 축구 얘기 금지입니다' : '더비 비기면 손님들이 제일 말이 많아요']);
    if (clean && res === 'W') extra0.push(['골키퍼 장갑 (가상)', '🧤', '사물 계정', '오늘 한 일: 없음. 최고의 하루.']);
    var pk0 = seedOf(id + 'x');
    extra0.sort(function (a2, b2) { return (seedOf(a2[0] + id) % 97) - (seedOf(b2[0] + id) % 97); }).slice(0, 2).forEach(function (e, i) { add(e[0], e[1], e[2], e[3], 150 + (pk0 + i * 977) % 4200); });
    if (f.posts.length > 160) f.posts = f.posts.slice(-160);
    saveJson(key, f);
  }
  var MGR_POSTS = {
    humble: ['선수들이 정말 잘해 줬습니다. 팬 여러분 감사합니다 🙏', '오늘의 공은 선수들에게. 다음 경기도 함께해 주세요.'],
    proud: ['이게 우리 축구입니다. 아직 끝이 아닙니다 💪', '우리를 의심한 사람들, 지켜보세요.'],
    troll: ['오늘 ' + '상대 팬분들 조용하시네요 🤫', '다음 상대도 긴장하는 게 좋을 겁니다 😏'],
  };
  function managerPost(d, tone) {
    var key = snsKey(d), f = loadJson(key, { last: null, posts: [], mine: {} }), g = (d.recent || [])[0]; if (!g) return;
    var id = g.date + '|' + g.opp; if (f.mine[id]) return;
    var pick = pickBy(seedOf(id + tone)), res = g.res;
    f.mine[id] = tone;
    f.posts.push({ id: id + '|m', date: g.date, who: '감독 (나)', icon: '🧑‍💼', role: '감독', text: pick(MGR_POSTS[tone]).replace('상대 팬분들', g.opp + ' 팬분들'), likes: tone === 'troll' ? (res === 'W' ? 5200 : 300) : res === 'W' ? 3100 : 900, mine: true, match: id });
    var react = tone === 'troll' ? (res === 'W' ? ['ㅋㅋㅋㅋ 감독님 SNS 장인', '이 맛에 응원한다 🔥', '상대 팬들 댓글 다 막혔음 ㅋㅋ'] : ['지고 나서 도발은 좀…', '감독님 계정 비번 바꾸세요', '기자들이 벌써 캡처함 😇'])
      : tone === 'proud' ? (res === 'L' ? ['말보다 결과로 보여 주세요', '자신감은 좋은데 오늘은…'] : ['캡처했습니다. 시즌 끝에 다시 봅시다', '이 감독 믿는다'])
      : ['역시 우리 감독님 인성 👍', '겸손한 감독 최고', '선수들 기 살려 주는 거 좋다'];
    react.slice(0, 2).forEach(function (t, i) { f.posts.push({ id: id + '|mr' + i, date: g.date, who: ['팬_' + (seedOf(t) % 900), '현지기자 (가상)'][i], icon: i ? '📰' : '💬', role: i ? '기자' : '팬', text: i && tone === 'troll' ? '감독의 SNS 발언이 ' + (res === 'W' ? '화제가 되고 있다.' : '논란이 되고 있다.') : t, likes: 50 + seedOf(t) % 500, match: id }); });
    saveJson(key, f);
  }
  function feedCard(d) {
    var f = loadJson(snsKey(d), null); if (!f || !f.posts.length) return '';
    var g = (d.recent || [])[0], id = g ? g.date + '|' + g.opp : null, posted = id && f.mine && f.mine[id];
    var list = f.posts.slice(-12).reverse();
    return '<div class="card snscard"><h3>📱 SNS 타임라인<small>경기마다 쌓여요 · 등장인물은 모두 가상</small></h3>'
      + (g && !posted ? '<div class="sns-me"><span>✍️ 감독 SNS에 한마디 올리기 (' + esc(g.opp) + '전 ' + g.gf + '-' + g.ga + ')</span><div><button type="button" data-mpost="humble">🙏 겸손</button><button type="button" data-mpost="proud">💪 자신감</button><button type="button" data-mpost="troll">😏 도발</button></div></div>' : '')
      + '<div class="sns-list">' + list.map(function (p) { return '<div class="sns-post' + (p.mine ? ' mine' : '') + '"><span class="sns-av">' + p.icon + '</span><div><b>' + esc(p.who) + ' <em>' + esc(p.role || '') + ' · ' + md(p.date) + '</em></b><p>' + esc(p.text) + '</p><small>♥ ' + num(p.likes) + '</small></div></div>'; }).join('') + '</div></div>';
  }

  // ── 4. Weekly manager's diary (first person, written from the week's results) ──
  function weekOf(iso) { var t = Date.parse(iso); if (!t) return null; var d0 = new Date(t), day = (d0.getUTCDay() + 6) % 7; d0.setUTCDate(d0.getUTCDate() - day); return d0.toISOString().slice(0, 10); }
  function diaryWeekTick(d) {
    var key = saveKey(d, 'weekdiary'), st = loadJson(key, null), wk = weekOf(d.gameDate); if (!wk) return;
    if (!st) { saveJson(key, { week: wk, pos: d.status && d.status.position }); return; }
    if (st.week === wk) return;
    var games = []; try { games = recordMatches(d).filter(function (m) { return m.date >= st.week && m.date < wk; }); } catch (e) { }
    var pos = d.status && d.status.position, pick = pickBy(seedOf(st.week + (d.club || '')));
    if (games.length) {
      var w = games.filter(function (m) { return m.res === 'W'; }).length, l = games.filter(function (m) { return m.res === 'L'; }).length;
      var lines = games.map(function (m) { return m.opp + '전 ' + m.gf + '-' + m.ga; }).join(', ');
      var mood = w === games.length ? pick(['완벽한 한 주였다. 선수들에게 맥주 한 잔씩 사 주고 싶다.', '이번 주는 모든 게 맞아떨어졌다. 이 느낌을 잊지 말자.'], 1)
        : l === games.length ? pick(['잠이 안 오는 한 주였다. 내가 놓친 게 뭘까.', '라커룸이 조용했다. 내일 훈련에서 분위기를 바꿔야 한다.'], 2)
        : pick(['좋은 것도 나쁜 것도 있었던 한 주. 기복을 줄이는 게 숙제다.', '한 걸음 나아가고 반걸음 물러선 느낌이다.'], 3);
      var move = st.pos && pos ? (pos < st.pos ? ' 순위는 ' + st.pos + '위에서 ' + pos + '위로 올랐다.' : pos > st.pos ? ' 순위는 ' + st.pos + '위에서 ' + pos + '위로 밀렸다.' : ' 순위는 ' + pos + '위 그대로.') : '';
      try { diaryAdd(d, { id: 'week:' + st.week, kind: 'note', icon: '📝', title: '감독 일기 · ' + ymd(st.week) + ' 주', text: '이번 주 ' + lines + '.' + move + ' ' + mood, date: d.gameDate }); } catch (e) { }
    }
    saveJson(key, { week: wk, pos: pos });
  }

  // ── 7. Season album: moments kept as picture cards ──
  function albumKey(d) { return careerKey(d, 'album'); }
  function albumAdd(d, m) {
    var a = loadJson(albumKey(d), []); if (a.some(function (x) { return x.id === m.id; })) return;
    m.date = m.date || d.gameDate || ''; m.season = d.season || ''; m.club = d.club || ''; a.push(m); if (a.length > 80) a = a.slice(-80); saveJson(albumKey(d), a);
  }
  function albumTick(d) {
    var g = (d.recent || [])[0], s = d.status || {};
    if (g && g.res === 'W' && g.gf - g.ga >= 3) albumAdd(d, { id: 'big:' + g.date + g.opp, icon: '💥', tone: 'green', title: g.opp + '전 ' + g.gf + '-' + g.ga + ' 대승', text: (g.home ? '홈' : '원정') + '에서 터진 골 잔치', date: g.date });
    if (s.winRun >= 5) albumAdd(d, { id: 'run:' + d.season + ':' + Math.floor(s.winRun / 5), icon: '🔥', tone: 'orange', title: s.winRun + '연승 질주', text: '멈출 수 없는 흐름' });
    (d.cupRuns || []).forEach(function (c) { if (c.status === 'winner') albumAdd(d, { id: 'cup:' + d.season + ':' + c.name, icon: '🏆', tone: 'gold', title: c.name + ' 우승!', text: '트로피를 들어 올린 날' }); });
    if (d.seasonComplete && s.position === 1) albumAdd(d, { id: 'lg:' + d.season, icon: '👑', tone: 'gold', title: (d.division || '리그') + ' 우승', text: d.season + ' 시즌 챔피언' });
    if (d.seasonComplete && s.position) albumAdd(d, { id: 'end:' + d.season, icon: '🏁', tone: 'blue', title: d.season + ' 시즌 ' + s.position + '위', text: '승점 ' + (s.points || 0) + ' · ' + (s.won || 0) + '승 ' + (s.drawn || 0) + '무 ' + (s.lost || 0) + '패' });
    ((d.achievements && d.achievements.earned) || []).forEach(function (x) { if (x.tier === 'legend' || x.tier === 'gold') albumAdd(d, { id: 'ach:' + d.season + ':' + x.name, icon: x.tier === 'legend' ? '💜' : '🥇', tone: x.tier === 'legend' ? 'purple' : 'gold', title: x.name, text: x.detail || '업적 달성' }); });
    try { yTracks(d).forEach(function (x) { if (x.t.debut && x.p && x.p.firstTeam) albumAdd(d, { id: 'deb:' + x.t.name, icon: '🌱', tone: 'green', title: cleanName(x.t.name) + ' 1군 데뷔', text: '우리가 키운 선수가 첫발을 뗐다', date: x.t.debut }); }); } catch (e) { }
  }
  function albumCard(d) {
    var a = loadJson(albumKey(d), []); if (!a.length) return '';
    var list = a.slice().sort(function (x, y) { return (y.date || '').localeCompare(x.date || ''); });
    return '<div class="card albumcard"><h3>📸 시즌 앨범<small>Yagobi가 모은 순간 ' + a.length + '장 · 커리어 전체</small></h3><div class="al-grid">' + list.slice(0, 12).map(function (m) {
      return '<div class="al-photo t-' + esc(m.tone || 'blue') + '"><span class="al-ic">' + m.icon + '</span><b>' + esc(m.title) + '</b><small>' + esc(m.text || '') + '</small><em>' + ymd(m.date) + (m.club && m.club !== d.club ? ' · ' + esc(m.club) : '') + '</em></div>';
    }).join('') + '</div></div>';
  }

  // ── 3. Club museum: each finished season's best XI, and the club's legends by appearances ──
  function museumKey(d) { return careerKey(d, 'museum'); }
  function museumTick(d) {
    if (!d.seasonComplete) return;
    var mu = loadJson(museumKey(d), { seasons: [], caps: {} });
    var sid = (d.club || '') + '|' + (d.season || ''); if (mu.seasons.some(function (x) { return x.id === sid; })) return;
    var sq = (d.squad || []).filter(function (p) { return p.apps >= 8; }), pick = function (line, n) { return sq.filter(function (p) { return p.line === line || (line === 0 && p.keeper); }).sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); }).slice(0, n); };
    var chosen = pick(0, 1).concat(pick(1, 4), pick(2, 3), pick(3, 3));
    // Short of a full eleven (few appearances, unknown lines): the best-rated others fill it.
    (d.squad || []).filter(function (p) { return p.apps >= 1 && chosen.indexOf(p) < 0; }).sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); }).forEach(function (p) { if (chosen.length < 11) chosen.push(p); });
    var xi = chosen.map(function (p) { return { n: cleanName(p.name), id: p.id, r: p.rating, pos: posName(p.pos) }; });
    // The season's best eleven in the formation used most, when it is known: the same team the review shows.
    var form = d.formation || '';
    try { var sx = seasonXI(d); if (sx && sx.xi.filter(function (x) { return x.p; }).length >= 11) { xi = sx.xi.slice().sort(function (a, b) { return slotLine(a) - slotLine(b) || (a.side || 0) - (b.side || 0); }).map(function (x) { return { n: cleanName(x.p.name), id: x.p.id, r: x.p.rating, pos: x.pos, line: x.line, side: x.side }; }); form = sx.formation; } } catch (e) { }
    var top = (d.squad || []).slice().sort(function (a, b) { return b.goals - a.goals; })[0];
    mu.seasons.push({ id: sid, season: d.season, club: d.club, pos: d.status && d.status.position, xi: xi, form: form, top: top && top.goals ? cleanName(top.name) + ' ' + top.goals + '골' : '' });
    (d.squad || []).forEach(function (p) { var k = (d.club || '') + '|' + cleanName(p.name); var c = mu.caps[k] || { n: cleanName(p.name), club: d.club, apps: 0, goals: 0, num: null, id: p.id }; c.apps += p.apps || 0; c.goals += p.goals || 0; c.num = p.number || c.num; c.id = p.id || c.id; mu.caps[k] = c; });
    saveJson(museumKey(d), mu);
  }
  function museumCard(d) {
    var mu = loadJson(museumKey(d), null);
    var head = '<div class="card museum"><h3>🏛️ 클럽 박물관<small>시즌이 끝날 때마다 베스트 11과 레전드가 기록돼요</small></h3>';
    if (!mu || !mu.seasons.length) return head + '<p class="empty">첫 시즌이 끝나면 그 시즌의 베스트 11이 전시돼요. 100경기를 넘긴 선수는 레전드관에, 200경기를 넘기면 영구결번 후보에 올라가요.</p></div>';
    var legends = Object.keys(mu.caps).map(function (k) { return mu.caps[k]; }).filter(function (c) { return c.club === d.club && c.apps >= 100; }).sort(function (a, b) { return b.apps - a.apps; });
    var last = mu.seasons.filter(function (s) { return s.club === d.club; }).slice(-3).reverse();
    return head + '<div class="mu-seasons">' + last.map(function (s) {
      // Each season on its own little pitch, in the shape that season was played (older entries: from positions).
      var rows = xiLayout(s.xi, function (p) { return { pos: p.pos, line: p.line, side: p.side }; });
      var pitch = '<div class="mu-pitch"><i class="pl-half"></i><i class="pl-circle"></i>' + rows.map(function (row) {
        return '<div class="mu-row' + (row.merged ? ' stagger' : '') + '">' + row.map(function (c) { var p = c.it; return '<span class="mu-pl' + (c.deep ? ' deep' : '') + '"' + xiStyle(c) + ' title="' + esc(p.n) + (p.r ? ' · 평점 ' + num(p.r, 2) : '') + '">' + faceHtml(p.id, p.n, 'face') + '<b>' + esc(lastName(p.n)) + '</b><i>' + esc(p.pos || '') + '</i></span>'; }).join('') + '</div>';
      }).join('') + '</div>';
      return '<div class="mu-xi"><b>' + esc(s.season) + ' 베스트 11' + (s.pos ? ' · ' + s.pos + '위' : '') + (s.form ? '<em>' + esc(s.form) + '</em>' : '') + '</b>' + pitch + (s.top ? '<small>⚽ 득점왕 ' + esc(s.top) + '</small>' : '') + '</div>';
    }).join('') + '</div>'
      + '<h4 class="mu-h">🌟 레전드관 <small>클럽 100경기 이상 (Yagobi가 기록한 시즌 기준)</small></h4>'
      + (legends.length ? '<div class="mu-leg">' + legends.slice(0, 10).map(function (c) { return '<div class="' + (c.apps >= 200 ? 'retire' : '') + '">' + (c.num ? '<i>' + c.num + '</i>' : '') + '<b>' + esc(c.n) + '</b><small>' + c.apps + '경기 · ' + c.goals + '골' + (c.apps >= 200 && c.num ? ' · 영구결번 후보' : '') + '</small></div>'; }).join('') + '</div>' : '<p class="empty">아직 100경기를 넘긴 선수가 없어요.</p>') + '</div>';
  }

  // One call per read.
  // ══ v5.4: each match player by player, a card collection and the fans' vote ══
  // The game gives season totals only. Kept after every match, the difference between two reads is that match:
  // who played, minutes, goals, assists and the match rating (season average × games, before and after).
  function perfKey(d) { return saveKey(d, 'perf'); }
  function perfAll(d) { return loadJson(perfKey(d), { snap: null, last: null, games: [] }); }
  function perfTick(d) {
    var g = (d.recent || [])[0], squad = d.squad || []; if (!g || !squad.length) return;
    var id = g.date + '|' + g.opp, P = perfAll(d), now = {};
    squad.forEach(function (p) { now[cleanName(p.name)] = { a: p.apps || 0, g: p.goals || 0, s: p.assists || 0, m: p.minutes || 0, r: p.rating || 0, id: p.id, pos: posName(p.pos), age: p.age, k: !!p.keeper }; });
    if (!P.last || !P.snap) { P.last = id; P.snap = now; saveJson(perfKey(d), P); return; }
    if (P.last === id) { P.snap = now; saveJson(perfKey(d), P); return; }
    if (g.date && String(P.last).split('|')[0] > g.date) return; // an older read: nothing new
    var ps = [], multi = false;
    Object.keys(now).forEach(function (n) {
      var c = now[n], o = P.snap[n] || { a: 0, g: 0, s: 0, m: 0, r: 0 }, da = c.a - o.a;
      if (da <= 0) return;
      if (da > 1) multi = true;
      var r = da === 1 && c.r ? (c.r * c.a - (o.r || 0) * o.a) : 0;
      ps.push({ n: n, id: c.id, pos: c.pos, age: c.age, k: c.k, deb: !o.a ? 1 : 0, g: Math.max(0, c.g - o.g), a: Math.max(0, c.s - o.s), m: Math.max(0, c.m - o.m), r: r > 0 ? Math.max(3, Math.min(10, Math.round(r * 100) / 100)) : 0 });
    });
    P.games.unshift({ id: id, date: g.date, opp: g.opp, res: g.res, gf: g.gf, ga: g.ga, home: g.home, comp: g.comp, league: g.league, multi: multi, ps: ps });
    P.games = P.games.slice(0, 80); P.last = id; P.snap = now;
    saveJson(perfKey(d), P);
  }

  // ── Cards: collected like stickers and trading cards, earned by playing ──
  // Rarity like a trading-card set; types like the special items of football card games.
  var RAR = [null, ['아주 쉬움', '★'], ['쉬움', '★★'], ['보통', '★★★'], ['어려움', '★★★★'], ['아주 어려움', '★★★★★'], ['전설', '💎']];
  var CARD_T = {
    base: { ko: '기본 카드', g: '시즌 세트', rar: 1, icon: '🎴', boost: 0, how: '시즌에 한 경기라도 뛴 선수 모두' },
    join: { ko: '원스 투 워치', g: '시즌 세트', rar: 2, icon: '✈️', boost: 0, how: '시즌 중 새로 합류한 선수. 스페셜 카드를 받을 때마다 숫자가 같이 올라요 (최대 +5)' },
    future: { ko: '퓨처 스타', g: '시즌 세트', rar: 3, icon: '🌱', boost: 0, how: '19세 이하 선수의 첫 출전. 출전이 쌓이면 🌱→🌿→🌳 3단계로 진화해요' },
    motm: { ko: '경기 MOM', g: '경기', rar: 2, icon: '⭐', boost: 1, how: '한 경기 팀 최고 평점 (7.5 이상)' },
    gna: { ko: '골 + 도움', g: '경기', rar: 2, icon: '🎯', boost: 1, how: '한 경기에서 골과 도움을 모두 기록' },
    firstgoal: { ko: '시즌 첫 골', g: '경기', rar: 2, icon: '🎉', boost: 1, how: '그 시즌 첫 골을 넣은 경기' },
    inform: { ko: '인폼', g: '경기', rar: 3, icon: '🖤', boost: 2, how: '한 경기 평점 8.3 이상 또는 2골 이상. 시즌에 또 받으면 +3, +4로 올라가요' },
    maestro: { ko: '플레이메이커', g: '경기', rar: 3, icon: '🪄', boost: 2, how: '한 경기 도움 2개 이상' },
    wall: { ko: '철벽', g: '경기', rar: 3, icon: '🧱', boost: 2, how: '무실점 승리에서 평점 7.6 이상인 수비수' },
    saves: { ko: '선방쇼', g: '경기', rar: 3, icon: '🧤', boost: 2, how: '골키퍼 평점 8.0 이상' },
    supersub: { ko: '슈퍼 서브', g: '경기', rar: 3, icon: '⏱️', boost: 2, how: '30분 이하 뛰고 골' },
    teen: { ko: '10대 골잡이', g: '경기', rar: 3, icon: '🍼', boost: 2, how: '19세 이하 선수의 골' },
    veteran: { ko: '노장의 품격', g: '경기', rar: 3, icon: '🧓', boost: 2, how: '33세 이상 선수 평점 7.5 이상' },
    rout: { ko: '대승의 주역', g: '경기', rar: 3, icon: '💥', boost: 2, how: '4골 차 이상 대승에서 팀 최고 평점' },
    hat: { ko: '해트트릭', g: '경기', rar: 4, icon: '🎩', boost: 5, how: '한 경기 3골' },
    poker: { ko: '포트트릭', g: '경기', rar: 5, icon: '🃏', boost: 7, how: '한 경기 4골 이상', hidden: true },
    giant: { ko: '거인 사냥 모먼트', g: '경기', rar: 4, icon: '⚡', boost: 4, how: '순위가 8계단 이상 높은 팀을 이긴 경기에서 골' },
    derby: { ko: '더비 영웅', g: '경기', rar: 4, icon: '🔥', boost: 4, how: '라이벌전 승리에서 골' },
    shame: { ko: '흑역사', g: '경기', rar: 2, icon: '🫣', boost: -3, how: '패배한 경기에서 평점 5.8 이하… 앨범엔 남아요 ㅋㅋ', hidden: true },
    potm: { ko: '이달의 선수', g: '월간·시즌', rar: 4, icon: '📅', boost: 3, how: '한 달 동안 팀 최고 평점 (2경기 이상)' },
    fan: { ko: '팬 픽', g: '월간·시즌', rar: 3, icon: '🗳️', boost: 3, how: '팬 투표로 이달의 선수나 시즌 어워드에 뽑힘' },
    fanhero: { ko: '팬들의 영웅', g: '월간·시즌', rar: 4, icon: '💖', boost: 4, how: '한 시즌 팬 MOM 투표 3번 1위' },
    record: { ko: '레코드 브레이커', g: '월간·시즌', rar: 4, icon: '📈', boost: 4, how: '시즌 10·20·30골 또는 10·20도움' },
    iron: { ko: '철강왕', g: '월간·시즌', rar: 4, icon: '🦾', boost: 3, how: '시즌이 끝날 때 팀 최다 출전 시간' },
    breakout: { ko: '브레이크아웃', g: '월간·시즌', rar: 4, icon: '🚀', boost: 4, how: '지난 시즌보다 평점이 0.4 이상 오른 주전 (시즌 종료)' },
    mvp: { ko: '시즌 MVP', g: '월간·시즌', rar: 5, icon: '👑', boost: 6, how: '시즌 결산의 MVP' },
    boot: { ko: '골든 부트', g: '월간·시즌', rar: 5, icon: '👟', boost: 5, how: '시즌 팀 득점왕 (5골 이상)' },
    tots: { ko: '팀 오브 더 시즌', g: '월간·시즌', rar: 5, icon: '💠', boost: 6, how: '시즌 베스트 11' },
    flash: { ko: '플래시백', g: '월간·시즌', rar: 5, icon: '⏪', boost: 0, how: '평점 7.3 이상 · 15경기 이상 뛴 커리어 하이 시즌' },
    champ: { ko: '챔피언', g: '월간·시즌', rar: 5, icon: '🏆', boost: 3, how: '트로피를 든 시즌, 10경기 이상 뛴 선수' },
    bye: { ko: '작별', g: '클럽 역사', rar: 3, icon: '👋', boost: 0, how: '카드를 가진 선수가 팀을 떠날 때' },
    caps50: { ko: '50경기 기념', g: '클럽 역사', rar: 3, icon: '🎖️', boost: 2, how: '클럽 50경기 (Yagobi가 기록한 시즌 기준)' },
    hero: { ko: '클럽 히어로', g: '클럽 역사', rar: 5, icon: '🦸', boost: 5, how: '클럽 100경기 (Yagobi가 기록한 시즌 기준)' },
    icon: { ko: '아이콘', g: '클럽 역사', rar: 6, icon: '💎', boost: 8, how: '클럽 200경기 (Yagobi가 기록한 시즌 기준)', hidden: true },
    goals50: { ko: '클럽 50골', g: '클럽 역사', rar: 5, icon: '🥅', boost: 5, how: '클럽 통산 50골 (Yagobi 기록 기준)' },
    debut: { ko: '클럽 데뷔전', g: '경기', rar: 2, icon: '🆕', boost: 0, how: '이 클럽에서의 첫 출전' },
    debutgoal: { ko: '데뷔골', g: '경기', rar: 4, icon: '🎊', boost: 3, how: '클럽 데뷔전에서 골' },
    winner: { ko: '결승골', g: '경기', rar: 3, icon: '🎯', boost: 2, how: '1-0 승리의 유일한 골' },
    keeper0: { ko: '무실점 수호신', g: '경기', rar: 2, icon: '🧱', boost: 1, how: '무실점 경기를 지킨 골키퍼' },
    cup: { ko: '컵 대회 영웅', g: '경기', rar: 3, icon: '🏺', boost: 2, how: '컵 대회 승리에서 골' },
    europe: { ko: '유럽의 밤', g: '경기', rar: 4, icon: '🌍', boost: 3, how: '유럽 대회(챔스·유로파·컨퍼런스)에서 골' },
    assist3: { ko: '어시스트 해트트릭', g: '경기', rar: 4, icon: '🎁', boost: 5, how: '한 경기 도움 3개 이상', hidden: true },
    perfect: { ko: '퍼펙트 게임', g: '경기', rar: 5, icon: '💯', boost: 7, how: '한 경기 평점 9.5 이상', hidden: true },
    streak3: { ko: '골 행진', g: '경기', rar: 3, icon: '🔥', boost: 2, how: '3경기 연속 골 (Yagobi가 본 경기 기준)' },
    revival: { ko: '부활', g: '경기', rar: 3, icon: '🌅', boost: 3, how: '흑역사 카드를 받은 다음 경기에서 평점 7.5 이상', hidden: true },
    lastday: { ko: '최종전의 주인공', g: '경기', rar: 3, icon: '🎬', boost: 2, how: '시즌 최종전에서 팀 최고 평점' },
    totw: { ko: '이주의 팀', g: '이주의 팀·등번호', rar: 2, icon: '📰', boost: 1, how: '한 주가 끝나면 그 주의 베스트 11에 선정' },
    potw: { ko: '이주의 선수', g: '이주의 팀·등번호', rar: 3, icon: '🌟', boost: 3, how: '그 주 평균 평점 1위 (2경기 이상이면 더 귀해요)' },
    totw5: { ko: '이주의 팀 단골', g: '이주의 팀·등번호', rar: 4, icon: '📚', boost: 4, how: '한 시즌 이주의 팀 5번 선정' },
    heir: { ko: '번호 승계', g: '이주의 팀·등번호', rar: 3, icon: '👕', boost: 2, how: '1·7·9·10번처럼 상징적인 등번호를 새로 단 선수' },
    numlegend: { ko: '번호의 전설', g: '이주의 팀·등번호', rar: 4, icon: '🏛️', boost: 4, how: '그 등번호 역대 최다 득점자가 됨 (Yagobi 기록 기준)' },
    newnum: { ko: '새 번호, 새 출발', g: '이주의 팀·등번호', rar: 2, icon: '🔁', boost: 1, how: '등번호를 바꾼 선수' },
    oneclub: { ko: '원클럽맨', g: '클럽 역사', rar: 5, icon: '❤️', boost: 5, how: '이 클럽에서 4시즌 이상 (Yagobi 기록 기준)' },
    homecoming: { ko: '친정 복귀', g: '클럽 역사', rar: 4, icon: '🏡', boost: 3, how: '작별 카드를 받았던 선수가 다시 돌아옴', hidden: true },
    brace: { ko: '멀티골', g: '경기', rar: 2, icon: '✌️', boost: 1, how: '한 경기 2골' },
    joker: { ko: '조커', g: '경기', rar: 3, icon: '🃏', boost: 2, how: '45분 이하 뛰고 평점 7.5 이상' },
    iron90: { ko: '철의 90분', g: '경기', rar: 2, icon: '⏱️', boost: 1, how: '5경기 연속 풀타임 (Yagobi가 본 경기 기준)' },
    away: { ko: '원정의 사나이', g: '경기', rar: 2, icon: '🧳', boost: 1, how: '원정 승리에서 골' },
    solace: { ko: '유일한 위안', g: '경기', rar: 3, icon: '🕯️', boost: 2, how: '3골 차 이상 패배에서도 평점 7.0 이상' },
    thriller: { ko: '난타전의 사나이', g: '경기', rar: 3, icon: '🎢', boost: 2, how: '6골 이상 나온 경기에서 골' },
    giantwall: { ko: '거인 앞의 벽', g: '경기', rar: 3, icon: '🛡️', boost: 2, how: '4위 이내 팀 상대로 지지 않은 경기에서 평점 7.5 이상 수비수·골키퍼' },
    oldgoal: { ko: '불혹의 골', g: '경기', rar: 4, icon: '🍷', boost: 3, how: '35세 이상 선수의 골', hidden: true },
    steady5: { ko: '꾸준함의 미학', g: '경기', rar: 3, icon: '📏', boost: 2, how: '5경기 연속 평점 7.0 이상' },
    machine5: { ko: '골 기계', g: '경기', rar: 5, icon: '🤖', boost: 6, how: '5경기 연속 골', hidden: true },
    astreak: { ko: '도움 행진', g: '경기', rar: 3, icon: '🎀', boost: 2, how: '3경기 연속 도움' },
    closer: { ko: '해결사', g: '경기', rar: 4, icon: '🦸', boost: 3, how: '한 시즌 경기 MOM 카드 3장' },
    derby2: { ko: '더비 지배자', g: '경기', rar: 5, icon: '👹', boost: 6, how: '라이벌전 승리에서 2골 이상', hidden: true },
    boxing: { ko: '박싱데이', g: '경기', rar: 4, icon: '🎁', boost: 3, how: '12월 26일 경기에서 골' },
    newyear: { ko: '새해 첫 골', g: '경기', rar: 3, icon: '🎆', boost: 2, how: '1월 1~3일 경기에서 골' },
    opener: { ko: '개막 축포', g: '경기', rar: 3, icon: '🎇', boost: 2, how: '시즌 첫 리그 경기에서 골' },
    youngstar: { ko: '영플레이어', g: '월간·시즌', rar: 4, icon: '🌠', boost: 4, how: '시즌이 끝날 때 21세 이하 최고 평점 (10경기 이상)' },
    glove: { ko: '골든 글러브', g: '월간·시즌', rar: 5, icon: '🧤', boost: 5, how: '팀 무실점 10경기 이상 시즌의 주전 골키퍼' },
    assistking: { ko: '도움왕', g: '월간·시즌', rar: 5, icon: '🎁', boost: 5, how: '시즌 팀 도움 1위 (5도움 이상)' },
    present: { ko: '개근상', g: '월간·시즌', rar: 4, icon: '📋', boost: 3, how: '리그 전 경기 출전으로 시즌 마감' },
    survivor: { ko: '잔류 영웅', g: '월간·시즌', rar: 4, icon: '🛟', boost: 4, how: '강등권 바로 위에서 시즌을 마친 팀의 최고 평점 선수' },
    invincible: { ko: '무패 우승', g: '월간·시즌', rar: 6, icon: '🗿', boost: 9, how: '리그를 한 번도 지지 않고 마친 시즌', hidden: true },
    bigsign: { ko: '구단 빅사이닝', g: '이적', rar: 4, icon: '💰', boost: 3, how: '그 시즌 가장 비싸게 데려온 선수' },
    freebie: { ko: '자유 이적의 기적', g: '이적', rar: 4, icon: '🆓', boost: 4, how: '이적료 없이 데려와 평점 7.0 이상 · 10경기 이상' },
    loanstar: { ko: '임대 스타', g: '이적', rar: 3, icon: '🔄', boost: 2, how: '임대로 와서 평점 7.0 이상 · 10경기 이상' },
    academy: { ko: '아카데미 졸업', g: '유스', rar: 3, icon: '🎓', boost: 2, how: '21세 이하 유스 출신이 시즌 10경기 이상 출전' },
    wonderkid: { ko: '원더키드', g: '유스', rar: 5, icon: '💫', boost: 6, how: '19세 이하 선수가 평점 7.2 이상 · 10경기 이상' },
    anthem: { ko: '응원가의 주인공', g: '팬', rar: 5, icon: '🎶', boost: 5, how: '한 시즌 팬 MOM 투표 5번 1위' },
    prophecy: { ko: '감독의 예언', g: '팬', rar: 4, icon: '🔮', boost: 3, how: '기자회견에서 칭찬한 선수가 다음 경기 MOM', hidden: true },
    defgoal: { ko: '골 넣는 수비수', g: '경기', rar: 3, icon: '🗼', boost: 2, how: '수비수의 골' },
    gkassist: { ko: '골키퍼의 어시스트', g: '경기', rar: 5, icon: '🦶', boost: 5, how: '골키퍼가 도움 기록', hidden: true },
    gkgoal: { ko: '골 넣는 골키퍼', g: '경기', rar: 6, icon: '🦄', boost: 9, how: '골키퍼가 골 기록', hidden: true },
    freeride: { ko: '묻어가기', g: '경기', rar: 2, icon: '🛋️', boost: -1, how: '4골 차 이상 대승인데 혼자 평점 6.3 이하 ㅋㅋ', hidden: true },
    thirteen: { ko: '13번의 반란', g: '경기', rar: 3, icon: '🐈‍⬛', boost: 2, how: '등번호 13번 선수의 골', hidden: true },
    fortress3: { ko: '철옹성', g: '경기', rar: 4, icon: '🏰', boost: 4, how: '골키퍼가 3경기 연속 무실점' },
    engine5: { ko: '연승의 엔진', g: '경기', rar: 4, icon: '🚂', boost: 4, how: '팀 5연승째 경기의 팀 최고 평점' },
    summit: { ko: '선두 탈환', g: '경기', rar: 4, icon: '🏔️', boost: 4, how: '팀이 1위로 올라선 경기의 팀 최고 평점' },
    comeback: { ko: '부상 복귀', g: '경기', rar: 3, icon: '🩹', boost: 2, how: '부상에서 돌아온 뒤 평점 7.0 이상' },
    youngest: { ko: '최연소 득점', g: '경기', rar: 5, icon: '👶', boost: 5, how: '18세 이하 · 클럽 최연소 득점 기록 경신 (Yagobi 기록 기준)', hidden: true },
    g5: { ko: '5골 클럽', g: '시즌 세트', rar: 2, icon: '🖐️', boost: 1, how: '시즌 5골' },
    a5: { ko: '5도움 클럽', g: '시즌 세트', rar: 2, icon: '🤝', boost: 1, how: '시즌 5도움' },
    tenten: { ko: '10-10 클럽', g: '월간·시즌', rar: 5, icon: '🔟', boost: 6, how: '한 시즌 10골 10도움' },
    min1000: { ko: '1000분 돌파', g: '시즌 세트', rar: 2, icon: '⏲️', boost: 1, how: '시즌 출전 1000분' },
    min2500: { ko: '2500분의 사나이', g: '시즌 세트', rar: 3, icon: '🔋', boost: 2, how: '시즌 출전 2500분' },
    starter25: { ko: '붙박이 주전', g: '시즌 세트', rar: 3, icon: '📌', boost: 2, how: '시즌 선발 25경기' },
    true9: { ko: '정통 9번', g: '이주의 팀·등번호', rar: 4, icon: '9️⃣', boost: 4, how: '등번호 9번이 시즌 10골' },
    monthgoal: { ko: '이달의 골잡이', g: '월간·시즌', rar: 3, icon: '🗓️', boost: 2, how: '한 달 팀 최다 득점 (3골 이상)' },
    halfmvp: { ko: '전반기 MVP', g: '월간·시즌', rar: 4, icon: '🌗', boost: 4, how: '시즌 절반 시점의 팀 최고 평점' },
    renew: { ko: '재계약', g: '이적', rar: 3, icon: '✍️', boost: 2, how: '계약을 연장한 선수' },
    topwage: { ko: '구단 최고 대우', g: '이적', rar: 3, icon: '💎', boost: 2, how: '팀 내 최고 주급' },
    assassin: { ko: '동안의 암살자', g: '축구계 패러디', rar: 5, icon: '🗡️', boost: 6, how: '교체로 30분 이하 뛰고 2골 이상 — 솔샤르처럼' },
    everywhere: { ko: '어디에나 있는 남자', g: '축구계 패러디', rar: 4, icon: '🌍', boost: 4, how: '골·도움 없이 평점 8.0 이상인 미드필더 — 캉테처럼' },
    poacher: { ko: '주워 먹기의 달인', g: '축구계 패러디', rar: 3, icon: '🦊', boost: 2, how: '평점 6.6 이하인데 골은 넣음 — 인자기처럼' },
    alien: { ko: '외계인', g: '축구계 패러디', rar: 5, icon: '👽', boost: 6, how: '한 경기 골 + 도움 2개 + 평점 9.0 이상 — 호나우지뉴처럼' },
    fantasista: { ko: '판타지스타', g: '축구계 패러디', rar: 4, icon: '🎨', boost: 4, how: '등번호 10번이 한 경기 골과 도움 — 바조처럼' },
    seven: { ko: '7번의 계보', g: '축구계 패러디', rar: 4, icon: '7️⃣', boost: 4, how: '등번호 7번이 한 경기 2골 이상' },
    lionking: { ko: '사자왕', g: '축구계 패러디', rar: 4, icon: '🦁', boost: 4, how: '33세 이상 선수의 한 경기 2골 — 즐라탄처럼' },
    wailwall: { ko: '통곡의 벽', g: '축구계 패러디', rar: 4, icon: '🚧', boost: 4, how: '무실점 경기에서 평점 8.3 이상인 수비수 — 반 다이크처럼' },
    spider: { ko: '거미손', g: '축구계 패러디', rar: 5, icon: '🕷️', boost: 6, how: '무실점 경기에서 골키퍼 평점 9.0 이상 — 야신처럼' },
    midstriker: { ko: '미들라이커', g: '축구계 패러디', rar: 4, icon: '🏹', boost: 4, how: '미드필더가 시즌 10골 — 램파드처럼' },
    twohearts: { ko: '두 개의 심장', g: '축구계 패러디', rar: 4, icon: '🫀', boost: 4, how: '미드필더가 시즌 3000분 출전 — 박지성처럼' },
    benchwarm: { ko: '벤치의 수호자', g: '월간·시즌', rar: 2, icon: '🪑', boost: -2, how: '시즌 내내 한 경기도 못 뛰고 마감 ㅠㅠ', hidden: true }
  };
  // Card art: each kind of card gets its own picture behind the player (drawn here, so it works offline).
  var CARD_ART = (function () {
    var rays = ''; for (var i = 0; i < 18; i++) { var a = i * 20 * Math.PI / 180; rays += '<path d="M50 50 L' + (50 + 80 * Math.cos(a - 0.09)).toFixed(1) + ' ' + (50 + 80 * Math.sin(a - 0.09)).toFixed(1) + ' L' + (50 + 80 * Math.cos(a + 0.09)).toFixed(1) + ' ' + (50 + 80 * Math.sin(a + 0.09)).toFixed(1) + 'Z"/>'; }
    var star = function (x, y, r) { var p = ''; for (var k = 0; k < 10; k++) { var rr = k % 2 ? r * 0.45 : r, an = -Math.PI / 2 + k * Math.PI / 5; p += (k ? 'L' : 'M') + (x + rr * Math.cos(an)).toFixed(1) + ' ' + (y + rr * Math.sin(an)).toFixed(1); } return '<path d="' + p + 'Z"/>'; };
    var dots = function (seed, n, f) { var o = '', s = seed; for (var k = 0; k < n; k++) { s = (s * 9301 + 49297) % 233280; var x = s / 233280 * 100; s = (s * 9301 + 49297) % 233280; var y = s / 233280 * 140; o += f(x, y, k); } return o; };
    return {
      rays: rays,
      stars: star(20, 22, 9) + star(80, 30, 6) + star(70, 110, 10) + star(18, 100, 5) + star(50, 12, 4) + star(88, 78, 4),
      flame: '<path d="M50 135 C20 120 18 90 34 70 C36 86 44 90 46 84 C40 64 52 44 66 30 C62 50 74 58 78 72 C90 96 80 124 50 135Z"/><path d="M50 135 C36 126 36 108 46 98 C48 108 54 110 56 104 C64 114 66 128 50 135Z" opacity=".6"/>',
      bolt: '<path d="M58 4 L22 78 L46 78 L36 136 L80 52 L54 52 L70 4Z"/>',
      crown: '<path d="M12 96 L20 40 L38 66 L50 28 L62 66 L80 40 L88 96Z"/><rect x="12" y="102" width="76" height="12" rx="3"/><circle cx="20" cy="36" r="5"/><circle cx="50" cy="24" r="5"/><circle cx="80" cy="36" r="5"/>',
      trophy: '<path d="M30 20 H70 V48 C70 64 60 74 50 74 C40 74 30 64 30 48Z"/><path d="M30 26 H16 C16 44 24 52 32 52" fill="none" stroke="currentColor" stroke-width="5"/><path d="M70 26 H84 C84 44 76 52 68 52" fill="none" stroke="currentColor" stroke-width="5"/><rect x="45" y="74" width="10" height="20"/><rect x="32" y="94" width="36" height="10" rx="2"/><rect x="26" y="104" width="48" height="8" rx="2"/>',
      shield: '<path d="M50 10 L86 24 V62 C86 92 68 114 50 126 C32 114 14 92 14 62 V24Z"/><path d="M50 26 L72 35 V62 C72 82 62 98 50 106Z" opacity=".5"/>',
      ball: '<circle cx="50" cy="70" r="44" fill="none" stroke="currentColor" stroke-width="5"/><path d="M50 50 L66 62 L60 82 L40 82 L34 62Z"/><path d="M50 50 V30 M66 62 L84 54 M60 82 L70 100 M40 82 L30 100 M34 62 L16 54" stroke="currentColor" stroke-width="4"/>',
      glove: '<path d="M30 130 V80 L22 50 C20 42 30 40 32 48 L38 66 V30 C38 22 48 22 48 30 V60 V22 C48 14 58 14 58 22 V60 V28 C58 20 68 20 68 28 V64 V40 C68 32 78 32 78 40 V90 C78 108 70 118 70 130Z"/>',
      laurel: (function () { var o = ''; for (var k = 0; k < 7; k++) { var y = 120 - k * 14; o += '<ellipse cx="' + (26 + k * 1.5) + '" cy="' + y + '" rx="10" ry="5" transform="rotate(-35 ' + (26 + k * 1.5) + ' ' + y + ')"/><ellipse cx="' + (74 - k * 1.5) + '" cy="' + y + '" rx="10" ry="5" transform="rotate(35 ' + (74 - k * 1.5) + ' ' + y + ')"/>'; } return o + '<path d="M30 132 C18 100 20 50 40 22 M70 132 C82 100 80 50 60 22" fill="none" stroke="currentColor" stroke-width="3"/>'; })(),
      confetti: dots(7, 26, function (x, y, k) { return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (3 + k % 4) + '" height="' + (7 - k % 3) + '" transform="rotate(' + (k * 37 % 180) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>'; }),
      rocket: '<path d="M50 6 C66 20 70 44 66 78 H34 C30 44 34 20 50 6Z"/><circle cx="50" cy="44" r="8" opacity=".4"/><path d="M34 62 L20 86 L36 80Z M66 62 L80 86 L64 80Z"/><path d="M40 82 L50 120 L60 82Z" opacity=".6"/>',
      heart: '<path d="M50 120 C10 90 6 58 22 42 C36 28 50 38 50 52 C50 38 64 28 78 42 C94 58 90 90 50 120Z"/>',
      net: (function () { var o = ''; for (var k = 0; k <= 10; k++) o += '<path d="M' + (k * 10) + ' 0 V140 M0 ' + (k * 14) + ' H100" stroke="currentColor" stroke-width="1.5"/>'; return o; })(),
      sprout: '<path d="M50 136 V70" stroke="currentColor" stroke-width="6"/><path d="M50 80 C24 80 14 60 16 40 C38 40 50 56 50 80Z"/><path d="M50 70 C72 70 86 50 84 26 C60 26 50 46 50 70Z"/>',
      snow: dots(3, 12, function (x, y) { return '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" stroke="currentColor" stroke-width="1.6"><path d="M-6 0 H6 M0 -6 V6 M-4 -4 L4 4 M-4 4 L4 -4"/></g>'; }),
      paper: '<rect x="14" y="16" width="72" height="104" rx="4" fill="none" stroke="currentColor" stroke-width="4"/><rect x="22" y="26" width="56" height="12"/><path d="M22 48 H78 M22 58 H78 M22 68 H60 M22 78 H78 M22 88 H70 M22 98 H78 M22 108 H54" stroke="currentColor" stroke-width="3"/>',
      rain: '<path d="M20 50 C20 36 32 30 42 34 C46 22 66 20 72 34 C84 32 92 42 88 52 Z"/>' + dots(11, 14, function (x, y) { return '<path d="M' + x.toFixed(1) + ' ' + (60 + y / 2).toFixed(1) + ' l-3 8" stroke="currentColor" stroke-width="2.5"/>'; }),
      shirt: '<path d="M32 14 L14 26 L4 52 L20 58 L24 46 V128 H76 V46 L80 58 L96 52 L86 26 L68 14 C64 22 36 22 32 14Z"/>',
      plane: '<path d="M8 74 L92 40 C98 38 100 46 94 48 L60 62 L50 100 L42 102 L46 66 L24 74 L18 86 L12 86 L14 72Z"/>',
      gem: '<path d="M26 24 H74 L94 50 L50 124 L6 50Z"/><path d="M6 50 H94 M26 24 L40 50 L50 124 L60 50 L74 24 M40 50 L50 24 L60 50" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="2"/>',
      target: '<circle cx="50" cy="70" r="42" fill="none" stroke="currentColor" stroke-width="7"/><circle cx="50" cy="70" r="26" fill="none" stroke="currentColor" stroke-width="7"/><circle cx="50" cy="70" r="10"/>',
      calendar: '<rect x="12" y="26" width="76" height="90" rx="6" fill="none" stroke="currentColor" stroke-width="5"/><rect x="12" y="26" width="76" height="20"/><path d="M30 16 V34 M70 16 V34" stroke="currentColor" stroke-width="6"/>' + star(50, 82, 18),
      hourglass: '<path d="M24 10 H76 V24 C76 46 56 56 56 70 C56 84 76 94 76 116 V130 H24 V116 C24 94 44 84 44 70 C44 56 24 46 24 24Z"/>',
      wave: '<path d="M0 90 C20 74 30 106 50 90 C70 74 80 106 100 90 V140 H0Z"/><path d="M0 70 C20 54 30 86 50 70 C70 54 80 86 100 70" fill="none" stroke="currentColor" stroke-width="4"/>',
      skull: '<path d="M50 20 C26 20 16 38 18 58 C19 70 26 76 30 78 V96 H70 V78 C74 76 81 70 82 58 C84 38 74 20 50 20Z"/><circle cx="38" cy="58" r="8" fill="rgba(0,0,0,.35)"/><circle cx="62" cy="58" r="8" fill="rgba(0,0,0,.35)"/>',
      globe: '<circle cx="50" cy="70" r="44" fill="none" stroke="currentColor" stroke-width="5"/><ellipse cx="50" cy="70" rx="20" ry="44" fill="none" stroke="currentColor" stroke-width="4"/><path d="M6 70 H94 M14 46 H86 M14 94 H86" stroke="currentColor" stroke-width="4"/>',
      swords: '<path d="M16 16 L84 112 M84 16 L16 112" stroke="currentColor" stroke-width="9" stroke-linecap="round"/><path d="M24 98 L38 112 M76 98 L62 112" stroke="currentColor" stroke-width="7"/>',
      boot: '<path d="M30 14 H54 V70 C70 74 92 80 94 96 V108 H10 V96 C14 90 26 88 30 80Z"/><path d="M14 116 h8 M34 116 h8 M54 116 h8 M74 116 h8" stroke="currentColor" stroke-width="5"/>'
    };
  })();
  var ART_OF = {
    base: 'net', join: 'plane', future: 'sprout', motm: 'stars', gna: 'target', firstgoal: 'confetti', inform: 'bolt', maestro: 'target', wall: 'shield', saves: 'glove', supersub: 'hourglass', teen: 'sprout', veteran: 'laurel',
    rout: 'flame', hat: 'stars', poker: 'gem', giant: 'bolt', derby: 'swords', shame: 'rain', potm: 'calendar', fan: 'heart', fanhero: 'heart', record: 'rocket', iron: 'shield', breakout: 'rocket', mvp: 'crown', boot: 'boot',
    tots: 'rays', flash: 'hourglass', champ: 'trophy', bye: 'plane', caps50: 'laurel', hero: 'rays', icon: 'gem', goals50: 'ball', debut: 'confetti', debutgoal: 'confetti', winner: 'target', keeper0: 'glove', cup: 'trophy',
    europe: 'globe', assist3: 'target', perfect: 'rays', streak3: 'flame', revival: 'rays', lastday: 'paper', totw: 'paper', potw: 'stars', totw5: 'paper', heir: 'shirt', numlegend: 'shirt'
  };
  ART_OF.newnum = 'shirt'; ART_OF.oneclub = 'heart'; ART_OF.homecoming = 'plane'; ART_OF.brace = 'stars'; ART_OF.joker = 'hourglass'; ART_OF.iron90 = 'shield'; ART_OF.away = 'plane'; ART_OF.solace = 'rain';
  ART_OF.thriller = 'flame'; ART_OF.giantwall = 'shield'; ART_OF.oldgoal = 'laurel'; ART_OF.steady5 = 'net'; ART_OF.machine5 = 'bolt'; ART_OF.astreak = 'target'; ART_OF.closer = 'crown'; ART_OF.derby2 = 'skull'; ART_OF.boxing = 'snow';
  ART_OF.newyear = 'confetti'; ART_OF.opener = 'confetti'; ART_OF.youngstar = 'stars'; ART_OF.glove = 'glove'; ART_OF.assistking = 'target'; ART_OF.present = 'calendar'; ART_OF.survivor = 'wave'; ART_OF.invincible = 'crown';
  ART_OF.bigsign = 'gem'; ART_OF.freebie = 'confetti'; ART_OF.loanstar = 'plane'; ART_OF.academy = 'sprout'; ART_OF.wonderkid = 'rocket'; ART_OF.anthem = 'heart'; ART_OF.prophecy = 'globe';
  ART_OF.defgoal = 'ball'; ART_OF.gkassist = 'boot'; ART_OF.gkgoal = 'gem'; ART_OF.freeride = 'wave'; ART_OF.thirteen = 'skull'; ART_OF.fortress3 = 'shield'; ART_OF.engine5 = 'rocket'; ART_OF.summit = 'crown'; ART_OF.comeback = 'rays';
  ART_OF.youngest = 'sprout'; ART_OF.g5 = 'ball'; ART_OF.a5 = 'target'; ART_OF.tenten = 'stars'; ART_OF.min1000 = 'hourglass'; ART_OF.min2500 = 'hourglass'; ART_OF.starter25 = 'calendar'; ART_OF.true9 = 'shirt'; ART_OF.monthgoal = 'calendar';
  ART_OF.assassin = 'skull'; ART_OF.everywhere = 'globe'; ART_OF.poacher = 'ball'; ART_OF.alien = 'stars'; ART_OF.fantasista = 'shirt'; ART_OF.seven = 'shirt'; ART_OF.lionking = 'crown'; ART_OF.wailwall = 'shield'; ART_OF.spider = 'glove'; ART_OF.midstriker = 'target'; ART_OF.twohearts = 'heart';
  ART_OF.halfmvp = 'laurel'; ART_OF.renew = 'paper'; ART_OF.topwage = 'gem'; ART_OF.benchwarm = 'rain';
  var CARD_ORDER = Object.keys(CARD_T);
  function cardsKey(d) { return careerKey(d, 'cards'); }
  function cardsAll(d) { return loadJson(cardsKey(d), { list: [], seen: {}, packs: [], rt: {} }); }
  function cardBase(p) {
    if (p.card) return Math.max(40, Math.min(95, p.card));
    if (p.stats && p.stats.length) return Math.round(p.stats.reduce(function (t, v) { return t + v; }, 0) / p.stats.length);
    return 60;
  }
  function cardGroupOf(pos) { pos = posName(pos) || ''; return /GK/.test(pos) ? 'G' : /CB|LB|RB|WB|SW/.test(pos) ? 'D' : /CDM|DM|CM|LM|RM|CAM/.test(pos) ? 'M' : 'A'; }
  var CARD_TYPE_KO = { G: ['🧤', '수문장'], D: ['🛡️', '수비'], M: ['⚡', '중원'], A: ['🔥', '공격'] };
  var CARD_MOVES = { field: ['번개 질주', '캐논 슛', '킬 패스', '마법 드리블', '철벽 태클', '탱크 돌파'], keeper: ['슈퍼 세이브', '안전한 손', '롱 킥', '동물적 반사', '스위핑', '완벽한 자리'] };
  function cardGive(d, S, p, t, key, note, extra) {
    if (S.seen[key]) return null;
    var T = CARD_T[t]; if (!T || !p) return null;
    var name = cleanName(p.name || p.n), base = cardBase(p), boost = T.boost;
    if (extra && extra.boost != null) boost = extra.boost;
    var mine = S.list.filter(function (c) { return c.n === name && c.club === d.club; });
    var c = { k: key, t: t, n: name, id: p.id, pos: posName(p.pos) || '', club: d.club || '', sea: d.season || '', date: d.gameDate || '', ovr: Math.max(30, Math.min(99, base + boost)),
      st: (p.stats || []).map(function (v) { return Math.max(1, Math.min(99, v + Math.max(-5, boost))); }), kp: !!p.keeper, note: note || '', ed1: !mine.length,
      ser: T.rar >= 4 ? (1 + seedOf(key) % (T.rar >= 5 ? 25 : 99)) + '/' + (T.rar >= 5 ? 25 : 99) : '' };
    // A shiny now and then, as in the card games: same card, rarer print.
    if (T.rar >= 2 && T.rar <= 5 && seedOf(key + 'shiny') % 37 === 0) c.shiny = 1;
    if (extra) Object.keys(extra).forEach(function (x) { if (x !== 'boost') c[x] = extra[x]; });
    S.seen[key] = 1; S.list.push(c);
    return c;
  }
  function cardsTick(d, noPop) {
    var squad = d.squad || []; if (!squad.length || !d.club) return;
    var S = loadJson(cardsKey(d), null), first = !S; if (!S) S = { list: [], seen: {}, packs: [], rt: {} };
    S.rt = S.rt || {};
    var club = d.club, sea = d.season || '', pre = club + '|' + sea + '|', made = [], by = {};
    squad.forEach(function (p) { by[cleanName(p.name)] = p; });
    var add = function (c) { if (c) made.push(c); };
    var tbl = {}, mePos = null; (d.table || []).forEach(function (t) { tbl[t.team] = t.pos; if (t.mine) mePos = t.pos; });
    var rival = d.extras && d.extras.rival && d.extras.rival.team;
    // The season set
    squad.forEach(function (p) {
      var n = cleanName(p.name); if (!(p.apps >= 1)) return;
      add(cardGive(d, S, p, 'base', 'base|' + pre + n));
      if (p.joinedMid) add(cardGive(d, S, p, 'join', 'join|' + pre + n, '시즌 중 합류'));
      if (p.age && p.age <= 19) add(cardGive(d, S, p, 'future', 'future|' + club + '|' + n, p.age + '세 첫 출전', { stage: 1 }));
      if (p.goals >= 1) add(cardGive(d, S, p, 'firstgoal', 'fg|' + pre + n, sea + ' 시즌 첫 골'));
      [10, 20, 30].forEach(function (x) { if (p.goals >= x) add(cardGive(d, S, p, 'record', 'rg' + x + '|' + pre + n, '시즌 ' + x + '골 돌파', { boost: 3 + x / 10 })); });
      [10, 20].forEach(function (x) { if (p.assists >= x) add(cardGive(d, S, p, 'record', 'ra' + x + '|' + pre + n, '시즌 ' + x + '도움 돌파', { boost: 3 + x / 10 })); });
      if (p.goals >= 5) add(cardGive(d, S, p, 'g5', 'g5|' + pre + n, sea + ' 5골 돌파'));
      if (p.assists >= 5) add(cardGive(d, S, p, 'a5', 'a5|' + pre + n, sea + ' 5도움 돌파'));
      if (p.goals >= 10 && p.assists >= 10) add(cardGive(d, S, p, 'tenten', 'tt|' + pre + n, sea + ' ' + p.goals + '골 ' + p.assists + '도움'));
      if (p.minutes >= 1000) add(cardGive(d, S, p, 'min1000', 'm1|' + pre + n, sea + ' 1000분 돌파'));
      if (p.minutes >= 2500) add(cardGive(d, S, p, 'min2500', 'm2|' + pre + n, sea + ' 2500분 돌파'));
      if (cardGroupOf(p.pos) === 'M' && p.goals >= 10) add(cardGive(d, S, p, 'midstriker', 'ms|' + pre + n, '미드필더 · ' + sea + ' ' + p.goals + '골'));
      if (cardGroupOf(p.pos) === 'M' && p.minutes >= 3000) add(cardGive(d, S, p, 'twohearts', 'th2|' + pre + n, sea + ' ' + p.minutes + '분 출전'));
      if (p.starts >= 25) add(cardGive(d, S, p, 'starter25', 's25|' + pre + n, sea + ' 선발 ' + p.starts + '경기'));
      if (p.number === 9 && p.goals >= 10) add(cardGive(d, S, p, 'true9', 't9|' + pre + n, '9번 · ' + p.goals + '골'));
      S.ct = S.ct || {}; S.inj = S.inj || {}; S.back = S.back || {};
      var ck = club + '|' + n, oldC = S.ct[ck];
      if (p.contract && oldC && String(p.contract).slice(0, 10) > String(oldC).slice(0, 10)) add(cardGive(d, S, p, 'renew', 'rn|' + ck + '|' + String(p.contract).slice(0, 10), ymd(p.contract) + '까지 재계약'));
      if (p.contract) S.ct[ck] = p.contract;
      if (S.inj[ck] && !p.injured) S.back[ck] = 1;
      if (p.injured) S.inj[ck] = 1; else delete S.inj[ck];
      var motms = S.list.filter(function (c) { return c.t === 'motm' && c.n === n && c.sea === sea && c.club === club; }).length;
      if (motms >= 3) add(cardGive(d, S, p, 'closer', 'cl|' + pre + n, sea + ' 경기 MOM ' + motms + '번'));
      if (p.age && p.age <= 19 && p.rating >= 7.2 && p.apps >= 10) add(cardGive(d, S, p, 'wonderkid', 'wk|' + pre + n, p.age + '세 · 평점 ' + num(p.rating, 2) + ' · ' + p.apps + '경기'));
      if (p.age && p.age <= 21 && p.apps >= 10 && S.list.some(function (c) { return c.t === 'future' && c.n === n && c.club === club; })) add(cardGive(d, S, p, 'academy', 'ac|' + pre + n, p.age + '세 · ' + p.apps + '경기 · 우리가 키운 선수'));
      var byeC = S.list.filter(function (c) { return c.t === 'bye' && c.n === n && c.club === club; })[0];
      if (byeC && (byeC.date || '') < (d.gameDate || '')) add(cardGive(d, S, p, 'homecoming', 'hc|' + club + '|' + n + '|' + sea, '다시 돌아온 ' + lastName(n)));
    });
    // Match by match
    var games = perfAll(d).games.slice().reverse();
    var arrived = {}; ((d.market && d.market.arrivals) || []).forEach(function (t) { arrived[cleanName(t.player)] = 1; });
    games.forEach(function (gm, gi) {
      var gk = 'g|' + pre + gm.id; if (S.seen[gk]) return; S.seen[gk] = 1;
      if (gm.multi || first) return;
      var vs = (gm.home ? '홈 ' : '원정 ') + gm.opp + ' ' + gm.gf + '-' + gm.ga, ok = gm.ps.filter(function (x) { return by[x.n]; });
      var top = ok.filter(function (x) { return x.r && x.m >= 45; }).sort(function (a, b) { return b.r - a.r; })[0];
      if (top && top.r >= 7.5) add(cardGive(d, S, by[top.n], 'motm', 'motm|' + pre + gm.id, vs + ' · 평점 ' + num(top.r, 1)));
      if (top && gm.res === 'W' && [1, 2, 3, 4].every(function (k0) { return games[gi - k0] && games[gi - k0].res === 'W'; })) add(cardGive(d, S, by[top.n], 'engine5', 'en|' + pre + gm.id, '5연승째 · ' + vs));
      S.pos = S.pos || {};
      if (top && gi === games.length - 1 && d.status && d.status.position === 1 && S.pos[pre] > 1) add(cardGive(d, S, by[top.n], 'summit', 'sm|' + pre + gm.id, '1위 등극 · ' + vs));
      if (top && gm.res === 'W' && gm.gf - gm.ga >= 4) add(cardGive(d, S, by[top.n], 'rout', 'rout|' + pre + gm.id, vs + ' 대승의 주역'));
      ok.forEach(function (x) {
        var p = by[x.n], k = '|' + pre + gm.id + '|' + x.n, grp = cardGroupOf(x.pos);
        if (x.r >= 8.3 || x.g >= 2) {
          var n0 = S.list.filter(function (c) { return c.t === 'inform' && c.n === x.n && c.sea === sea && c.club === club; }).length;
          add(cardGive(d, S, p, 'inform', 'if' + k, vs + (x.g >= 2 ? ' · ' + x.g + '골' : '') + (x.r ? ' · 평점 ' + num(x.r, 1) : ''), { boost: 2 + Math.min(2, n0) }));
        }
        if (x.g >= 4) add(cardGive(d, S, p, 'poker', 'pk' + k, vs + ' · ' + x.g + '골'));
        else if (x.g >= 3) add(cardGive(d, S, p, 'hat', 'hat' + k, vs + ' · 해트트릭'));
        if (x.g >= 1 && x.a >= 1) add(cardGive(d, S, p, 'gna', 'gna' + k, vs + ' · ' + x.g + '골 ' + x.a + '도움'));
        if (x.a >= 2) add(cardGive(d, S, p, 'maestro', 'ma' + k, vs + ' · ' + x.a + '도움'));
        if (gm.res === 'W' && gm.ga === 0 && grp === 'D' && x.r >= 7.6) add(cardGive(d, S, p, 'wall', 'wl' + k, vs + ' 무실점 · 평점 ' + num(x.r, 1)));
        if (grp === 'G' && x.r >= 8) add(cardGive(d, S, p, 'saves', 'sv' + k, vs + ' · 평점 ' + num(x.r, 1)));
        if (x.g >= 1 && x.m > 0 && x.m <= 30) add(cardGive(d, S, p, 'supersub', 'ss' + k, vs + ' · ' + x.m + '분 만에 골'));
        if (x.g >= 1 && x.age && x.age <= 19) add(cardGive(d, S, p, 'teen', 'tn' + k, x.age + '세 · ' + vs));
        if (x.age >= 33 && x.r >= 7.5) add(cardGive(d, S, p, 'veteran', 'vt' + k, x.age + '세 · ' + vs + ' · 평점 ' + num(x.r, 1)));
        if (x.g >= 1 && gm.res === 'W' && tbl[gm.opp] && mePos && mePos - tbl[gm.opp] >= 8) add(cardGive(d, S, p, 'giant', 'gi' + k, vs + ' (' + tbl[gm.opp] + '위 격파)'));
        if (x.g >= 1 && gm.res === 'W' && rival && gm.opp === rival) add(cardGive(d, S, p, 'derby', 'db' + k, vs + ' 더비 승리'));
        var euro = /챔피언스|유로파|컨퍼런스|Champions|Europa|Conference/i.test(gm.comp || ''), prev1 = games[gi - 1], prev2 = games[gi - 2];
        var inG = function (g0) { return g0 && !g0.multi ? g0.ps.filter(function (y) { return y.n === x.n; })[0] : null; };
        var isNew = p.joinedMid || arrived[x.n] || (p.age && p.age <= 19 && !S.list.some(function (c) { return c.n === x.n && c.club === club && c.sea !== sea; }));
        if (x.deb && isNew) { add(cardGive(d, S, p, 'debut', 'dbt|' + club + '|' + x.n, vs + ' · 클럽 데뷔전')); if (x.g >= 1) add(cardGive(d, S, p, 'debutgoal', 'dbg|' + club + '|' + x.n, vs + ' · 데뷔전 골')); }
        if (gm.res === 'W' && gm.gf === 1 && gm.ga === 0 && x.g === 1) add(cardGive(d, S, p, 'winner', 'win' + k, vs + ' · 결승골'));
        if (grp === 'G' && gm.ga === 0 && x.m >= 60) add(cardGive(d, S, p, 'keeper0', 'k0' + k, vs + ' · 무실점'));
        if (x.g >= 1 && euro) add(cardGive(d, S, p, 'europe', 'eu' + k, (gm.comp || '유럽 대회') + ' · ' + vs));
        else if (x.g >= 1 && gm.res === 'W' && gm.league === false) add(cardGive(d, S, p, 'cup', 'cup' + k, (gm.comp || '컵 대회') + ' · ' + vs));
        if (x.a >= 3) add(cardGive(d, S, p, 'assist3', 'a3' + k, vs + ' · ' + x.a + '도움'));
        if (x.r >= 9.5) add(cardGive(d, S, p, 'perfect', 'pf' + k, vs + ' · 평점 ' + num(x.r, 1)));
        var y1 = inG(prev1), y2 = inG(prev2);
        var back = function (k) { return inG(games[gi - k]); }, chain = function (n, f) { for (var k = 1; k < n; k++) { var y = back(k); if (!y || !f(y)) return false; } return true; };
        var derbyWin = gm.res === 'W' && rival && gm.opp === rival, md = (gm.date || '').slice(5);
        if (x.g >= 1 && grp === 'D') add(cardGive(d, S, p, 'defgoal', 'dg' + k, vs + ' · 수비수의 골'));
        if (grp === 'G' && x.a >= 1) add(cardGive(d, S, p, 'gkassist', 'ga' + k, vs + ' · 골키퍼 도움'));
        if (grp === 'G' && x.g >= 1) add(cardGive(d, S, p, 'gkgoal', 'gg' + k, vs + ' · 골키퍼의 골!'));
        if (gm.res === 'W' && gm.gf - gm.ga >= 4 && x.r && x.r <= 6.3 && x.m >= 45) add(cardGive(d, S, p, 'freeride', 'fr0' + k, vs + ' 대승인데 평점 ' + num(x.r, 1)));
        if (x.g >= 1 && p.number === 13) add(cardGive(d, S, p, 'thirteen', 'th13' + k, '13번의 골 · ' + vs));
        if (grp === 'G' && gm.ga === 0 && games[gi - 1] && games[gi - 2] && games[gi - 1].ga === 0 && games[gi - 2].ga === 0 && chain(3, function () { return true; })) add(cardGive(d, S, p, 'fortress3', 'f3|' + pre + x.n + '|' + gm.id, '3경기 연속 무실점 · ' + vs));
        if (S.back && S.back[club + '|' + x.n]) { if (x.r >= 7) add(cardGive(d, S, p, 'comeback', 'cb' + k, '부상 복귀 · ' + vs + ' · 평점 ' + num(x.r, 1))); delete S.back[club + '|' + x.n]; }
        if (x.g >= 1 && x.age && x.age <= 18) { S.yg = S.yg || {}; if (!S.yg[club] || x.age < S.yg[club]) { if (S.yg[club]) add(cardGive(d, S, p, 'youngest', 'yg' + k, x.age + '세 · 클럽 최연소 득점 · ' + vs)); S.yg[club] = x.age; } }
        if (x.g >= 2 && x.m > 0 && x.m <= 30) add(cardGive(d, S, p, 'assassin', 'as' + k, vs + ' · ' + x.m + '분 뛰고 ' + x.g + '골'));
        if (grp === 'M' && !x.g && !x.a && x.r >= 8 && x.m >= 80) add(cardGive(d, S, p, 'everywhere', 'ev' + k, vs + ' · 골·도움 없이 평점 ' + num(x.r, 1)));
        if (x.g >= 1 && x.r && x.r <= 6.6) add(cardGive(d, S, p, 'poacher', 'po' + k, vs + ' · 평점 ' + num(x.r, 1) + '인데 골'));
        if (x.g >= 1 && x.a >= 2 && x.r >= 9) add(cardGive(d, S, p, 'alien', 'al' + k, vs + ' · ' + x.g + '골 ' + x.a + '도움 · 평점 ' + num(x.r, 1)));
        if (p.number === 10 && x.g >= 1 && x.a >= 1) add(cardGive(d, S, p, 'fantasista', 'fa' + k, '10번 · ' + vs + ' · ' + x.g + '골 ' + x.a + '도움'));
        if (p.number === 7 && x.g >= 2) add(cardGive(d, S, p, 'seven', 'sv7' + k, '7번 · ' + vs + ' · ' + x.g + '골'));
        if (x.age >= 33 && x.g >= 2) add(cardGive(d, S, p, 'lionking', 'lk' + k, x.age + '세 · ' + vs + ' · ' + x.g + '골'));
        if (grp === 'D' && gm.ga === 0 && x.r >= 8.3) add(cardGive(d, S, p, 'wailwall', 'ww' + k, vs + ' 무실점 · 평점 ' + num(x.r, 1)));
        if (grp === 'G' && gm.ga === 0 && x.r >= 9) add(cardGive(d, S, p, 'spider', 'sp' + k, vs + ' 무실점 · 평점 ' + num(x.r, 1)));
        if (x.g === 2) add(cardGive(d, S, p, 'brace', 'br' + k, vs + ' · 2골'));
        if (x.m > 0 && x.m <= 45 && x.r >= 7.5) add(cardGive(d, S, p, 'joker', 'jk' + k, x.m + '분 출전 · 평점 ' + num(x.r, 1) + ' · ' + vs));
        if (x.m >= 90 && chain(5, function (y) { return y.m >= 90; })) add(cardGive(d, S, p, 'iron90', 'i90|' + pre + x.n + '|' + Math.floor(gi / 5), '5경기 연속 풀타임 · ' + vs));
        if (x.g >= 1 && !gm.home && gm.res === 'W') add(cardGive(d, S, p, 'away', 'aw' + k, vs + ' · 원정 승리 골'));
        if (gm.res === 'L' && gm.ga - gm.gf >= 3 && x.r >= 7) add(cardGive(d, S, p, 'solace', 'so' + k, vs + ' · 그래도 평점 ' + num(x.r, 1)));
        if (x.g >= 1 && gm.gf + gm.ga >= 6) add(cardGive(d, S, p, 'thriller', 'th' + k, vs + ' 난타전'));
        if ((grp === 'D' || grp === 'G') && gm.res !== 'L' && tbl[gm.opp] && tbl[gm.opp] <= 4 && x.r >= 7.5) add(cardGive(d, S, p, 'giantwall', 'gw' + k, tbl[gm.opp] + '위 ' + gm.opp + ' 상대 · 평점 ' + num(x.r, 1)));
        if (x.g >= 1 && x.age >= 35) add(cardGive(d, S, p, 'oldgoal', 'og' + k, x.age + '세의 골 · ' + vs));
        if (x.r >= 7 && chain(5, function (y) { return y.r >= 7; })) add(cardGive(d, S, p, 'steady5', 'sd|' + pre + x.n + '|' + Math.floor(gi / 5), '5경기 연속 평점 7.0+ · ' + vs));
        if (x.g >= 1 && chain(5, function (y) { return y.g >= 1; })) add(cardGive(d, S, p, 'machine5', 'm5|' + pre + x.n + '|' + gm.id, '5경기 연속 골 · ' + vs));
        if (x.a >= 1 && chain(3, function (y) { return y.a >= 1; })) add(cardGive(d, S, p, 'astreak', 'as|' + pre + x.n + '|' + gm.id, '3경기 연속 도움 · ' + vs));
        if (x.g >= 2 && derbyWin) add(cardGive(d, S, p, 'derby2', 'd2' + k, vs + ' 더비 ' + x.g + '골'));
        if (x.g >= 1 && md === '12-26') add(cardGive(d, S, p, 'boxing', 'bx' + k, '박싱데이 · ' + vs));
        if (x.g >= 1 && /^01-0[1-3]$/.test(md)) add(cardGive(d, S, p, 'newyear', 'ny' + k, (gm.date || '').slice(0, 4) + ' 새해 첫 골 · ' + vs));
        if (x.g >= 1 && gm.league !== false && ((d.status && d.status.played) || 99) <= 3 && !games.slice(0, gi).some(function (g0) { return g0.league !== false; })) add(cardGive(d, S, p, 'opener', 'op|' + pre + x.n, sea + ' 개막전 골 · ' + vs));
        if (x.g >= 1 && y1 && y1.g >= 1 && y2 && y2.g >= 1) add(cardGive(d, S, p, 'streak3', 'st3' + k, '3경기 연속 골 · ' + vs));
        if (y1 && prev1.res === 'L' && y1.r && y1.r <= 5.8 && x.r >= 7.5) add(cardGive(d, S, p, 'revival', 'rv' + k, '평점 ' + num(y1.r, 1) + ' → ' + num(x.r, 1) + ' · ' + vs));
        if (gm.res === 'L' && x.r && x.r <= 5.8 && x.m >= 45) add(cardGive(d, S, p, 'shame', 'sh' + k, vs + ' · 평점 ' + num(x.r, 1) + ' (잊고 싶은 날)'));
      });
    });
    // Month and fans
    if (d.status && d.status.position) { S.pos = S.pos || {}; S.pos[pre] = d.status.position; }
    var st1 = d.status || {}, tot1 = (st1.played || 0) + (st1.remaining || 0);
    if (tot1 >= 20 && st1.played >= tot1 / 2) { var hm = squad.filter(function (p) { return p.apps >= st1.played / 3 && p.rating; }).sort(function (a0, b0) { return b0.rating - a0.rating; })[0]; if (hm && !first) add(cardGive(d, S, hm, 'halfmvp', 'hm|' + pre, sea + ' 전반기 · 평점 ' + num(hm.rating, 2))); else if (hm) S.seen['hm|' + pre] = 1; }
    var tw0 = squad.filter(function (p) { return p.wage > 0; }).sort(function (a0, b0) { return b0.wage - a0.wage; })[0];
    if (tw0) add(cardGive(d, S, tw0, 'topwage', 'tw0|' + pre, sea + ' 팀 내 최고 주급' + (tw0.wageText ? ' · ' + tw0.wageText : '')));
    if (d.seasonComplete) squad.forEach(function (p) { if (!(p.apps >= 1) && p.age >= 20) add(cardGive(d, S, p, 'benchwarm', 'bw|' + pre + cleanName(p.name), sea + ' 0경기')); });
    (d.months || []).forEach(function (mo) { if (mo.current || !mo.month) return; var tg = (mo.players || []).filter(function (x) { return x.goals >= 3; }).sort(function (a0, b0) { return b0.goals - a0.goals; })[0]; if (tg && by[cleanName(tg.name)]) add(cardGive(d, S, by[cleanName(tg.name)], 'monthgoal', 'mg|' + club + '|' + mo.month, mo.month.replace('-', '년 ') + '월 · ' + tg.goals + '골')); });
    (d.months || []).forEach(function (mo) {
      if (mo.current || !mo.month) return;
      var best = (mo.players || []).filter(function (x) { return x.apps >= 2 && x.rating; }).sort(function (a, b) { return b.rating - a.rating; })[0];
      if (best && by[cleanName(best.name)]) add(cardGive(d, S, by[cleanName(best.name)], 'potm', 'potm|' + club + '|' + mo.month, mo.month.replace('-', '년 ') + '월 · 평점 ' + num(best.rating, 2)));
    });
    try {
      var V = votesAll(d);
      fvResolved(V).forEach(function (e) { if (e.win && by[e.win] && (e.kind === 'potm' || e.kind === 'award')) add(cardGive(d, S, by[e.win], 'fan', 'fan|' + club + '|' + e.kind + '|' + e.id, e.title + ' 팬 투표 1위')); });
      var wins = {}; Object.keys(V.mom).forEach(function (k) { var e = V.mom[k]; if (e.sea === sea && e.club === club && e.win) wins[e.win] = (wins[e.win] || 0) + 1; });
      Object.keys(wins).forEach(function (n) { if (wins[n] >= 3 && by[n]) add(cardGive(d, S, by[n], 'fanhero', 'fh|' + pre + n, sea + ' 팬 MOM ' + wins[n] + '회')); });
      Object.keys(wins).forEach(function (n) { if (wins[n] >= 5 && by[n]) add(cardGive(d, S, by[n], 'anthem', 'an|' + pre + n, sea + ' 팬 MOM ' + wins[n] + '회 · 응원가가 생겼어요')); });
    } catch (e) { }
    // Club history (appearances kept by the museum, plus this season)
    try {
      var mu = loadJson(museumKey(d), { caps: {} });
      squad.forEach(function (p) {
        var n = cleanName(p.name), c = (mu.caps || {})[club + '|' + n], tot = (c ? c.apps : 0) + (d.seasonComplete ? 0 : p.apps || 0);
        if (tot >= 50) add(cardGive(d, S, p, 'caps50', 'c50|' + club + '|' + n, '클럽 ' + tot + '경기'));
        if (tot >= 100) add(cardGive(d, S, p, 'hero', 'hero|' + club + '|' + n, '클럽 ' + tot + '경기'));
        var gl = (c ? c.goals : 0) + (d.seasonComplete ? 0 : p.goals || 0);
        if (gl >= 50) add(cardGive(d, S, p, 'goals50', 'g50|' + club + '|' + n, '클럽 통산 ' + gl + '골'));
        if (tot >= 200) add(cardGive(d, S, p, 'icon', 'icon|' + club + '|' + n, '클럽 ' + tot + '경기 · 영구결번 후보'));
      });
    } catch (e) { }
    // Transfers that turned out well (or cost the most)
    try {
      var arr = ((d.market && d.market.arrivals) || []).filter(function (t) { return by[cleanName(t.player)]; });
      var big = arr.filter(function (t) { return (t.amount || 0) > 0; }).sort(function (a0, b0) { return b0.amount - a0.amount; })[0];
      if (big) add(cardGive(d, S, by[cleanName(big.player)], 'bigsign', 'bs|' + pre, sea + ' 최고 이적료 · ' + (big.fee || '') + (big.club ? ' · ' + big.club + '에서' : '')));
      arr.forEach(function (t) { var p = by[cleanName(t.player)]; if (!(p.apps >= 10 && p.rating >= 7)) return;
        if (t.free) add(cardGive(d, S, p, 'freebie', 'fr|' + pre + cleanName(t.player), '자유 이적 · 평점 ' + num(p.rating, 2)));
        if (t.loan) add(cardGive(d, S, p, 'loanstar', 'ln|' + pre + cleanName(t.player), (t.club ? t.club + '에서 ' : '') + '임대 · 평점 ' + num(p.rating, 2))); });
    } catch (e) { }
    try {
      var SH0 = shirtsAll(d), C0 = (SH0.clubs || {})[club] || {}, seasOf = {};
      Object.keys(C0).forEach(function (num0) { C0[num0].forEach(function (h) { Object.keys(h.seas || {}).forEach(function (s0) { (seasOf[h.n] = seasOf[h.n] || {})[s0] = 1; }); if (h.moved && by[h.n]) add(cardGive(d, S, by[h.n], 'newnum', 'nn|' + club + '|' + h.n + '|' + h.moved, num0 + '번 → ' + h.moved + '번')); }); });
      Object.keys(seasOf).forEach(function (n) { var c = Object.keys(seasOf[n]).length; if (c >= 4 && by[n]) add(cardGive(d, S, by[n], 'oneclub', 'oc|' + club + '|' + n, '이 클럽 ' + c + '시즌째')); });
    } catch (e) { }
    try {
      var Pp = pressAll(d), Pg = perfAll(d).games;
      Pp.list.forEach(function (e) { if (!e.star || !e.done || e.club !== club) return; var g = Pg.filter(function (x) { return x.id === e.gid && !x.multi; })[0]; if (!g) return; var tp = g.ps.filter(function (x) { return x.r; }).sort(function (a0, b0) { return b0.r - a0.r; })[0]; if (tp && tp.n === e.star && by[tp.n]) add(cardGive(d, S, by[tp.n], 'prophecy', 'pr|' + e.id, '회견에서 언급 → ' + g.opp + '전 MOM (평점 ' + num(tp.r, 1) + ')')); });
    } catch (e) { }
    // The team of the week, and shirt numbers
    try {
      var tw = {};
      weeksAll(d).filter(function (w) { return w.done; }).forEach(function (w) {
        w.xi.forEach(function (x) { if (!x.p || !by[x.p.n]) return; tw[x.p.n] = (tw[x.p.n] || 0) + 1; add(cardGive(d, S, by[x.p.n], 'totw', 'tw|' + pre + w.wk + '|' + x.p.n, w.label + ' 이주의 팀 · 평점 ' + num(x.p.r, 2))); });
        if (w.potw && by[w.potw.n]) add(cardGive(d, S, by[w.potw.n], 'potw', 'pw|' + pre + w.wk, w.label + ' 이주의 선수 · 평점 ' + num(w.potw.r, 2) + (w.potw.c >= 2 ? ' (' + w.potw.c + '경기)' : ''), { boost: w.potw.c >= 2 ? 4 : 3 }));
      });
      Object.keys(tw).forEach(function (n) { if (tw[n] >= 5) add(cardGive(d, S, by[n], 'totw5', 'tw5|' + pre + n, sea + ' 이주의 팀 ' + tw[n] + '번 선정')); });
    } catch (e) { }
    try {
      var SH = shirtsAll(d), cn = (SH.clubs || {})[club] || {};
      Object.keys(cn).forEach(function (num0) {
        var hs = cn[num0], cur = hs[hs.length - 1]; if (!cur || !by[cur.n]) return;
        if (hs.length > 1 && /^(1|7|9|10)$/.test(num0)) add(cardGive(d, S, by[cur.n], 'heir', 'heir|' + club + '|' + num0 + '|' + cur.n, num0 + '번 승계 · 이전 주인 ' + lastName(hs[hs.length - 2].n)));
        var top = hs.slice().sort(function (a, b) { return shGoals(b) - shGoals(a); })[0];
        if (hs.length > 1 && top === cur && shGoals(cur) >= 10) add(cardGive(d, S, by[cur.n], 'numlegend', 'nl|' + club + '|' + num0 + '|' + cur.n, num0 + '번 역대 최다 득점 · ' + shGoals(cur) + '골'));
      });
    } catch (e) { }
    // Leaving: a last card for those the album already knows
    ((d.market && d.market.departures) || []).forEach(function (t) {
      var n = cleanName(t.player), had = S.list.filter(function (c) { return c.n === n && c.club === club; });
      if (!had.length) return;
      var last = had[had.length - 1];
      add(cardGive(d, S, { name: n, id: last.id, pos: last.pos, card: last.ovr - (CARD_T[last.t].boost || 0), stats: last.st, keeper: last.kp }, 'bye', 'bye|' + club + '|' + n + '|' + (t.date || sea), (t.club ? ro(t.club) + ' 떠남' : '팀을 떠남') + (t.fee ? ' · ' + t.fee : '')));
    });
    // Season end
    if (d.seasonComplete) {
      try { var xi = seasonXI(d); if (xi) xi.xi.forEach(function (x) { if (x.p) add(cardGive(d, S, x.p, 'tots', 'tots|' + pre + cleanName(x.p.name), sea + ' 시즌 베스트 11 · ' + x.pos)); }); } catch (e) { }
      var regs = squad.filter(function (p) { return p.apps >= Math.max(5, ((d.status && d.status.played) || 0) / 4) && p.rating; });
      var mvp = regs.slice().sort(function (a, b) { return (b.rating + (b.goals + b.assists) * 0.02) - (a.rating + (a.goals + a.assists) * 0.02); })[0];
      if (mvp) add(cardGive(d, S, mvp, 'mvp', 'mvp|' + pre, sea + ' 시즌 MVP · 평점 ' + num(mvp.rating, 2)));
      var sc = squad.slice().sort(function (a, b) { return b.goals - a.goals; })[0];
      if (sc && sc.goals >= 5) add(cardGive(d, S, sc, 'boot', 'boot|' + pre, sea + ' 팀 득점왕 · ' + sc.goals + '골'));
      var ir = squad.slice().sort(function (a, b) { return (b.minutes || 0) - (a.minutes || 0); })[0];
      if (ir && ir.minutes) add(cardGive(d, S, ir, 'iron', 'iron|' + pre, sea + ' 최다 출전 ' + num(ir.minutes) + '분'));
      squad.forEach(function (p) {
        var n = cleanName(p.name);
        if (p.rating >= 7.3 && p.apps >= 15) add(cardGive(d, S, p, 'flash', 'fl|' + pre + n, sea + ' · 평점 ' + num(p.rating, 2) + ' · ' + p.apps + '경기', { boost: Math.max(3, Math.min(10, Math.round((p.rating - 6.5) * 8))) }));
        var was = S.rt[club + '|' + n];
        if (was && p.apps >= 12 && p.rating && p.rating - was.r >= 0.4 && was.sea !== sea) add(cardGive(d, S, p, 'breakout', 'bo|' + pre + n, '평점 ' + num(was.r, 2) + ' → ' + num(p.rating, 2)));
      });
      var st0 = d.status || {}, rr = d.records || {}, size0 = st0.size || 20;
      var yg = squad.filter(function (p) { return p.age && p.age <= 21 && p.apps >= 10 && p.rating; }).sort(function (a0, b0) { return b0.rating - a0.rating; })[0];
      if (yg) add(cardGive(d, S, yg, 'youngstar', 'ys|' + pre, sea + ' 영플레이어 · ' + yg.age + '세 · 평점 ' + num(yg.rating, 2)));
      if ((rr.cleanSheets || 0) >= 10) { var gk = squad.filter(function (p) { return p.keeper; }).sort(function (a0, b0) { return (b0.minutes || 0) - (a0.minutes || 0); })[0]; if (gk) add(cardGive(d, S, gk, 'glove', 'gl|' + pre, sea + ' 팀 무실점 ' + rr.cleanSheets + '경기')); }
      var ak = squad.slice().sort(function (a0, b0) { return (b0.assists || 0) - (a0.assists || 0); })[0]; if (ak && ak.assists >= 5) add(cardGive(d, S, ak, 'assistking', 'ak|' + pre, sea + ' 팀 도움왕 · ' + ak.assists + '도움'));
      squad.forEach(function (p) { if (st0.played >= 10 && p.apps >= st0.played) add(cardGive(d, S, p, 'present', 'pr0|' + pre + cleanName(p.name), sea + ' 리그 ' + st0.played + '경기 개근')); });
      if (st0.position && st0.position === size0 - 3) { var sv = squad.filter(function (p) { return p.apps >= 10 && p.rating; }).sort(function (a0, b0) { return b0.rating - a0.rating; })[0]; if (sv) add(cardGive(d, S, sv, 'survivor', 'sv|' + pre, sea + ' ' + st0.position + '위 잔류 · 평점 ' + num(sv.rating, 2))); }
      if (st0.played >= 20 && st0.lost === 0) squad.forEach(function (p) { if (p.apps >= 10) add(cardGive(d, S, p, 'invincible', 'inv|' + pre + cleanName(p.name), sea + ' ' + st0.played + '경기 무패')); });
      var lastG = perfAll(d).games[0];
      if (lastG && !lastG.multi) { var lt = lastG.ps.filter(function (x) { return x.r && by[x.n]; }).sort(function (a, b) { return b.r - a.r; })[0]; if (lt) add(cardGive(d, S, by[lt.n], 'lastday', 'ld|' + pre, '최종전 ' + lastG.opp + ' ' + lastG.gf + '-' + lastG.ga + ' · 평점 ' + num(lt.r, 1))); }
      if (trophiesThisSeason(d)) squad.forEach(function (p) { if (p.apps >= 10) add(cardGive(d, S, p, 'champ', 'ch|' + pre + cleanName(p.name), sea + ' 트로피 ' + trophiesThisSeason(d) + '개')); });
      squad.forEach(function (p) { if (p.apps >= 12 && p.rating) S.rt[club + '|' + cleanName(p.name)] = { r: p.rating, sea: sea }; });
    }
    // Future stars grow: 🌱 → 🌿 → 🌳
    var grown = [];
    S.list.forEach(function (c) {
      if (c.t !== 'future' || c.club !== club) return;
      var p = by[c.n]; if (!p) return;
      var st = p.apps >= 20 && p.rating >= 7 ? 3 : p.apps >= 8 ? 2 : 1;
      if (st > (c.stage || 1)) { c.ovr = Math.min(99, c.ovr + 3 * (st - (c.stage || 1))); c.stage = st; c.note = c.note.split(' · 진화')[0] + ' · 진화 ' + st + '단계 (' + sea + ')'; grown.push(c); }
    });
    if (S.list.length > 1500) S.list = S.list.slice(-1500);
    var fresh = made.filter(function (c) { return CARD_T[c.t].rar >= 2 || c.shiny; });
    if (!first) S.packs = (S.packs || []).concat(fresh.map(function (c) { return c.k; })).slice(-40);
    saveJson(cardsKey(d), S);
    if (first && made.length) toast('🎴', '카드 앨범이 열렸어요', made.length + '장의 카드가 들어갔어요. 경기에서 활약하면 스페셜 카드가 나와요!', 'cards');
    if (!first) grown.forEach(function (c) { toast(c.stage === 3 ? '🌳' : '🌿', '퓨처 스타 진화! · ' + lastName(c.n), (c.stage === 3 ? '최종 진화' : '2단계 진화') + ' · 카드 숫자 ' + c.ovr, 'cards'); });
    if (!first && noPop && fresh.length) toast('🎴', '새 카드 ' + fresh.length + '장', fresh.map(function (c) { return CARD_T[c.t].ko + ' · ' + lastName(c.n); }).slice(0, 3).join(', ') + ' — 카드 탭에서 팩을 열 수 있어요', 'cards');
    else if (!first && fresh.length) packPopup(d);
  }
  function cardShow(c, S) {
    // Ones to Watch rise with every special card the player earns after joining.
    if (c.t === 'join' && S) { var up = S.list.filter(function (x) { return x.n === c.n && x.club === c.club && x.sea === c.sea && CARD_T[x.t].rar >= 2 && x.t !== 'join' && x.t !== 'shame' && x.date >= c.date; }).length; return Math.min(99, c.ovr + Math.min(5, up)); }
    return c.ovr;
  }
  function cardHtml(c, S, opt) {
    var T = CARD_T[c.t] || CARD_T.base, rar = T.rar, grp = cardGroupOf(c.pos), ty = CARD_TYPE_KO[grp];
    var tier = c.t === 'base' ? (c.ovr >= 75 ? 'gold' : c.ovr >= 65 ? 'silver' : 'bronze') : '';
    var lab = c.kp ? ['DIV', 'HAN', 'KIC', 'REF', 'SPD', 'POS'] : ['PAC', 'SHO', 'PAS', 'DRI', 'DEF', 'PHY'];
    var starRow = rar >= 6 ? '<div class="yc-stars dia">💎 전설</div>' : '<div class="yc-stars">' + '★★★★★'.slice(0, rar) + '<i>' + '★★★★★'.slice(rar) + '</i></div>';
    var stats = (c.st || []).length === 6 ? '<div class="yc-st">' + c.st.map(function (v, i) { return '<span><b>' + v + '</b><i>' + lab[i] + '</i></span>'; }).join('') + '</div>' : '<div class="yc-st none">능력치 미확인</div>';
    var stage = c.t === 'future' ? '<i class="yc-stage">' + ['🌱', '🌿', '🌳'][(c.stage || 1) - 1] + '</i>' : '';
    return '<div class="ycard r' + rar + ' t-' + c.t + (tier ? ' ' + tier : '') + (c.shiny ? ' shiny' : '') + (opt && opt.small ? ' sm' : '') + '" data-ycard="' + esc(c.k) + '" title="' + esc(T.ko + ' · ' + c.n + '\n얻은 이유: ' + (c.note || T.how || '') + '\n조건: ' + (T.how || '') + '\n얻기 어려운 정도: ' + RAR[rar][1] + ' ' + RAR[rar][0] + (c.date ? '\n받은 날: ' + ymd(c.date) : '')) + '">'
      + '<svg class="yc-art" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + (CARD_ART[ART_OF[c.t] || 'net'] || '') + '</svg>'
      + '<div class="yc-top"><b class="yc-ovr">' + cardShow(c, S) + '</b><span class="yc-pos">' + esc(c.pos || '') + '</span><i class="yc-ty" title="' + ty[1] + '">' + ty[0] + '</i>' + stage + '</div>'
      + '<div class="yc-face">' + faceHtml(c.id, c.n, 'face') + (c.ed1 ? '<i class="yc-ed1">1st</i>' : '') + '</div>'
      + '<i class="yc-medal">' + T.icon + '</i><div class="yc-plate"><div class="yc-name">' + esc(lastName(c.n)) + '</div><div class="yc-kind">' + esc(T.ko) + (c.shiny ? ' ✨' : '') + '</div>' + starRow + '</div>' + stats
      + '<div class="yc-foot"><span>' + RAR[rar][1] + '</span><span>' + esc(c.sea || '') + '</span>' + (c.ser ? '<span>#' + c.ser + '</span>' : '') + '</div></div>';
  }
  // A pack after a match: cards face down, turned one by one.
  function packPopup(d) {
    if (state.packOpen || !popOn('pack')) return;
    var S = cardsAll(d), keys = (S.packs || []).slice(), all = {}; S.list.forEach(function (c) { all[c.k] = c; });
    var cards = keys.map(function (k) { return all[k]; }).filter(Boolean); if (!cards.length) return;
    S.packs = []; saveJson(cardsKey(d), S);
    var shown = cards.slice(0, 10), top = Math.max.apply(null, cards.map(function (c) { return CARD_T[c.t].rar + (c.shiny ? 1 : 0); }));
    state.packOpen = true;
    var box = document.createElement('div'); box.className = 'celebrate packpop';
    box.innerHTML = '<div class="pack-box r' + Math.min(6, top) + '"><button type="button" class="cb-x" aria-label="닫기">✕</button><span class="cb-kicker">🎴 새 카드 팩</span><h2>' + cards.length + '장의 카드가 나왔어요</h2><p class="pack-tip">카드를 눌러 한 장씩 뒤집어 보세요' + (top >= 4 ? ' · ✨ 빛나는 카드가 있어요!' : '') + '</p>'
      + '<div class="pack-row">' + shown.map(function (c) { var r = CARD_T[c.t].rar; return '<div class="yflip g' + Math.min(6, r + (c.shiny ? 1 : 0)) + '"><div class="yflip-in"><div class="yflip-back"><span>🎴</span><b>YAGOBI</b><small>' + esc(d.season || '') + '</small></div><div class="yflip-face">' + cardHtml(c, S) + '</div></div></div>'; }).join('') + '</div>'
      + (cards.length > shown.length ? '<p class="pack-tip">+ ' + (cards.length - shown.length) + '장은 앨범에서 볼 수 있어요</p>' : '')
      + '<div class="sum-acts"><button type="button" class="ghost pack-all">모두 뒤집기</button><button type="button" class="cb-go pack-go">앨범 보기 →</button></div></div>';
    var close = function () { if (!box.parentNode) return; state.packOpen = false; box.classList.add('out'); setTimeout(function () { box.remove(); nextCelebration(); }, 350); };
    box.onclick = function (e) {
      var f = e.target.closest('.yflip');
      if (f && !f.classList.contains('open')) { f.classList.add('open'); if (/g[4-6]/.test(f.className)) playTone('ach'); return; }
      if (f && f.classList.contains('open')) return;
      if (e.target.closest('.pack-all')) { [].forEach.call(box.querySelectorAll('.yflip'), function (x, i) { setTimeout(function () { x.classList.add('open'); }, i * 140); }); return; }
      if (e.target.closest('.pack-go')) { close(); if (state.mode !== 'live') setMode('live', true); state.userChose = true; showView('cards'); window.scrollTo(0, 0); return; }
      if (e.target.closest('.cb-x')) close();
    };
    playTone('ach');
    celebrateQueue.push({ custom: box, close: close });
    if (!celebrating) nextCelebration();
  }
  function openCard(d, k) {
    var S = cardsAll(d), c = S.list.filter(function (x) { return x.k === k; })[0]; if (!c) return;
    var T = CARD_T[c.t], grp = cardGroupOf(c.pos), mv = c.st && c.st.length === 6 ? (c.kp ? CARD_MOVES.keeper : CARD_MOVES.field)[c.st.indexOf(Math.max.apply(null, c.st))] : '';
    var same = S.list.filter(function (x) { return x.n === c.n && x.club === c.club; });
    var old = document.querySelector('.yc-ov'); if (old) old.remove();
    var ov = el('<div class="tw-ov yc-ov"><div class="tw-box yc-box"><button type="button" class="tw-x" aria-label="닫기">✕</button><div class="yc-big">' + cardHtml(c, S) + '</div><div class="yc-back">'
      + '<span class="cb-kicker">' + T.icon + ' ' + esc(T.ko) + ' · ' + RAR[T.rar][0] + ' ' + RAR[T.rar][1] + (c.shiny ? ' · ✨ 샤이니' : '') + '</span><h2>' + esc(c.n) + '</h2>'
      + '<p class="yc-note">' + esc(c.note || T.how) + '</p>'
      + '<div class="yc-facts"><div><span>타입</span><b>' + CARD_TYPE_KO[grp][0] + ' ' + CARD_TYPE_KO[grp][1] + '</b></div>' + (mv ? '<div><span>필살기</span><b>' + mv + '</b></div>' : '') + '<div><span>시즌</span><b>' + esc(c.sea) + '</b></div><div><span>받은 날</span><b>' + esc(ymd(c.date) || '–') + '</b></div>'
      + (c.ser ? '<div><span>한정 번호</span><b>#' + c.ser + '</b></div>' : '') + (c.ed1 ? '<div><span>에디션</span><b>1st · 이 선수 첫 카드</b></div>' : '') + '<div><span>이 선수 카드</span><b>' + same.length + '장</b></div></div>'
      + '<p class="yc-how">얻는 법: ' + esc(T.how) + '</p></div></div></div>').firstChild;
    document.body.appendChild(ov);
    var close = function () { ov.remove(); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    ov.onclick = function (e) { if (e.target === ov || e.target.closest('.tw-x')) close(); };
  }
  function renderCards(d) {
    var v = $('view-cards'); if (!v) return;
    var S = cardsAll(d), club = d.club, sea = d.season, tab = state.cardTab || 'album';
    var mine = S.list.filter(function (c) { return c.club === club; }), seaCards = mine.filter(function (c) { return c.sea === sea; });
    var cnt = function (f) { return mine.filter(f).length; };
    var best = function (n) { return seaCards.filter(function (c) { return c.n === n; }).sort(function (a, b) { return CARD_T[b.t].rar - CARD_T[a.t].rar || b.ovr - a.ovr; })[0]; };
    var players = (d.squad || []).filter(function (p) { return p.apps >= 1; }).sort(function (a, b) { return ['G', 'D', 'M', 'A'].indexOf(cardGroupOf(a.pos)) - ['G', 'D', 'M', 'A'].indexOf(cardGroupOf(b.pos)) || (b.apps - a.apps); });
    var spec = players.filter(function (p) { return seaCards.some(function (c) { return c.n === cleanName(p.name) && CARD_T[c.t].rar >= 2 && c.t !== 'shame'; }); }).length;
    var types = {}; mine.forEach(function (c) { types[c.t] = 1; });
    var html = '<div class="kpis cd-kpis">' + kpi('모은 카드', num(mine.length) + '<small style="font-size:14px;color:var(--muted)">장</small>', '이번 시즌 ' + seaCards.length + '장')
      + kpi('스페셜 세트', spec + ' / ' + players.length, '이번 시즌 스페셜 카드를 받은 선수') + kpi('레어 이상', num(cnt(function (c) { return CARD_T[c.t].rar >= 3; })), '★ 이상')
      + kpi('도감', Object.keys(types).length + ' / ' + CARD_ORDER.length, '모은 카드 종류') + kpi('샤이니 ✨', num(cnt(function (c) { return c.shiny; })), '37장 중 1장꼴로 나와요') + '</div>';
    if ((S.packs || []).length) html += '<button type="button" class="cd-pack" data-cdpack="1">🎁 열지 않은 카드 팩 · ' + S.packs.length + '장 — 눌러서 열기</button>';
    html += '<div class="seg cd-tabs">' + [['album', '📒 이번 시즌 앨범'], ['special', '✨ 스페셜 카드'], ['players', '👥 선수별'], ['dex', '📖 카드 도감']].map(function (x) { return '<button type="button" data-cdtab="' + x[0] + '" class="' + (tab === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
    html = html.replace(/<div class="seg cd-tabs">([\s\S]*)$/, '<div class="cd-top"><div class="seg cd-tabs">$1') + '<div class="cd-legend"><div><b>얻기 어려운 정도</b><span><i class="st">★</i>아주 쉬움</span><span><i class="st">★★★</i>보통</span><span><i class="st">★★★★★</i>아주 어려움</span><span><i class="dia">💎</i>전설</span></div><div><b>능력치</b><span><i>PAC</i>속도</span><span><i>SHO</i>슈팅</span><span><i>PAS</i>패스</span><span><i>DRI</i>드리블</span><span><i>DEF</i>수비</span><span><i>PHY</i>피지컬</span></div><div><b>골키퍼</b><span><i>DIV</i>다이빙</span><span><i>HAN</i>핸들링</span><span><i>KIC</i>킥</span><span><i>REF</i>반사신경</span><span><i>SPD</i>스피드</span><span><i>POS</i>위치 선정</span></div></div></div>';
    if (tab === 'album') {
      html += '<div class="card"><h3>📒 ' + esc(sea || '') + ' ' + esc(club || '') + ' 세트<small>선수마다 이번 시즌 가장 귀한 카드가 꽂혀요 · 빈칸은 아직 출전 전</small></h3><div class="cd-album">'
        + players.map(function (p, i) { var c = best(cleanName(p.name)); return '<div class="cd-slot"><i>' + ('00' + (i + 1)).slice(-3) + '</i>' + (c ? cardHtml(c, S, { small: true }) : '<div class="ycard empty sm"><span>?</span><b>' + esc(lastName(p.name)) + '</b></div>') + '</div>'; }).join('')
        + (d.squad || []).filter(function (p) { return !(p.apps >= 1); }).slice(0, 8).map(function (p) { return '<div class="cd-slot"><i>–</i><div class="ycard empty sm"><span>?</span><b>' + esc(lastName(p.name)) + '</b><small>출전 전</small></div></div>'; }).join('') + '</div></div>';
    } else if (tab === 'special') {
      var rf = state.cardRar || 2, more = state.cardMore || 48;
      var list = mine.filter(function (c) { return CARD_T[c.t].rar >= rf || (rf === 2 && c.shiny); }).sort(function (a, b) { return (b.date || '').localeCompare(a.date || '') || CARD_T[b.t].rar - CARD_T[a.t].rar; });
      html += '<div class="card"><h3>✨ 스페셜 카드<small>' + list.length + '장 · 최근 받은 순</small></h3><div class="seg small cd-rar">' + [[2, '★2 이상'], [3, '★3 이상'], [4, '★4 이상'], [5, '★5 이상'], [6, '💎 전설']].map(function (x) { return '<button type="button" data-cdrar="' + x[0] + '" class="' + (rf === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>'
        + (list.length ? '<div class="cd-grid">' + list.slice(0, more).map(function (c) { return cardHtml(c, S); }).join('') + '</div>' + (list.length > more ? '<button type="button" class="ghost cd-more">더 보기 (' + (list.length - more) + '장 더)</button>' : '') : '<p class="empty">경기에서 활약하면 스페셜 카드가 나와요. 경기 MOM, 인폼, 해트트릭…</p>') + '</div>';
    } else if (tab === 'players') {
      var byP = {}; mine.forEach(function (c) { (byP[c.n] = byP[c.n] || []).push(c); });
      var rows = Object.keys(byP).map(function (n) { var l = byP[n]; return { n: n, l: l, sc: l.reduce(function (t, c) { return t + Math.pow(2, CARD_T[c.t].rar); }, 0) }; }).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 20);
      html += '<div class="card"><h3>👥 선수별 컬렉션<small>귀한 카드가 많을수록 위로 · 상위 20명</small></h3>' + (rows.length ? rows.map(function (r) {
        var sorted = r.l.slice().sort(function (a, b) { return CARD_T[b.t].rar - CARD_T[a.t].rar || b.ovr - a.ovr; });
        return '<div class="cd-prow"><div class="cd-pwho">' + faceHtml(sorted[0].id, r.n, 'face') + '<b>' + esc(r.n) + '</b><small>' + r.l.length + '장 · 최고 ' + RAR[CARD_T[sorted[0].t].rar][0] + '</small></div><div class="cd-pcards">' + sorted.slice(0, 8).map(function (c) { return cardHtml(c, S, { small: true }); }).join('') + (sorted.length > 8 ? '<span class="cd-plus">+' + (sorted.length - 8) + '</span>' : '') + '</div></div>';
      }).join('') : '<p class="empty">아직 카드가 없어요.</p>') + '</div>';
    } else {
      var groups = {}; CARD_ORDER.forEach(function (t) { (groups[CARD_T[t].g] = groups[CARD_T[t].g] || []).push(t); });
      html += Object.keys(groups).map(function (g) {
        return '<div class="card"><h3>📖 ' + esc(g) + '<small>' + groups[g].filter(function (t) { return types[t]; }).length + ' / ' + groups[g].length + '종</small></h3><div class="cd-dex">' + groups[g].map(function (t) {
          var T = CARD_T[t], n = cnt(function (c) { return c.t === t; }), lock = !n && T.hidden;
          return '<div class="cd-dx r' + T.rar + (n ? ' got' : '') + '"><i>' + (lock ? '❔' : T.icon) + '</i><div><b>' + (lock ? '???' : esc(T.ko)) + '</b><small>' + (lock ? '숨겨진 카드 · 조건 비밀' : esc(T.how)) + '</small></div><em>' + RAR[T.rar][1] + '<br>' + (n ? n + '장' : '미획득') + '</em></div>';
        }).join('') + '</div></div>';
      }).join('');
    }
    setView(v, html);
  }
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest || !state.data) return;
    var b;
    if ((b = t.closest('[data-cdtab]'))) { state.cardTab = b.getAttribute('data-cdtab'); state.cardMore = 48; renderCards(state.data); return; }
    if ((b = t.closest('[data-cdrar]'))) { state.cardRar = +b.getAttribute('data-cdrar'); state.cardMore = 48; renderCards(state.data); return; }
    if (t.closest('[data-cdpack]')) { packPopup(state.data); setTimeout(function () { renderCards(state.data); }, 50); return; }
    if (t.closest('.cd-more')) { state.cardMore = (state.cardMore || 48) + 48; renderCards(state.data); return; }
    if ((b = t.closest('[data-ycard]')) && !t.closest('.packpop') && !t.closest('.yc-ov')) openCard(state.data, b.getAttribute('data-ycard'));
  });
  function cardsNowCard(d) {
    var S = cardsAll(d), list = S.list.filter(function (c) { return c.club === d.club && CARD_T[c.t].rar >= 2; }).slice(-4).reverse();
    if (!list.length) return '';
    return '<div class="card cd-now"><h3>🎴 최근 받은 카드<small>카드 탭에서 전부 볼 수 있어요</small><button type="button" class="srv-more" data-go="cards">앨범 →</button></h3><div class="cd-mini">' + list.map(function (c) { return cardHtml(c, S, { small: true }); }).join('') + '</div></div>';
  }

  // ── The fans' vote: a shortlist, the fans and an expert panel (half each), and how often we agree ──
  function votesKey(d) { return careerKey(d, 'fanvote'); }
  function votesAll(d) { var V = loadJson(votesKey(d), null) || {}; V.mom = V.mom || {}; V.potm = V.potm || {}; V.award = V.award || {}; V.poll = V.poll || {}; V.st = V.st || { v: 0, h: 0, run: 0, best: 0, pv: 0, pa: 0 }; return V; }
  function fvShares(list, f) { var w = list.map(f), t = w.reduce(function (a, b) { return a + b; }, 0) || 1, out = w.map(function (x) { return Math.round(x * 100 / t); }); var diff = 100 - out.reduce(function (a, b) { return a + b; }, 0); if (out.length) out[out.indexOf(Math.max.apply(null, out))] += diff; return out; }
  function fvNoise(k) { return (seedOf(k) % 1000) / 1000 - 0.5; }
  // Fans and panel for a shortlist: c = [{n, r, g, a, age, ...}]
  function fvScore(e) {
    var fan = fvShares(e.c, function (x) { return Math.exp((x.r ? (x.r - 6.5) * 1.3 : 0.6) + (x.g || 0) * 0.8 + (x.a || 0) * 0.4 + (x.age && x.age <= 21 ? 0.35 : 0) + (x.k ? -0.25 : 0) + fvNoise(e.id + x.n) * 0.9); });
    var pan = fvShares(e.c, function (x) { return Math.exp((x.r ? (x.r - 6.5) * 2.2 : 0.4) + (x.g || 0) * 0.3 + fvNoise(e.id + x.n + 'p') * 0.3); });
    e.c.forEach(function (x, i) { x.f = fan[i]; x.p = pan[i]; x.t = Math.round((fan[i] + pan[i]) / 2); });
    var w = e.c.slice().sort(function (a, b) { return b.t - a.t || b.f - a.f; })[0], ff = e.c.slice().sort(function (a, b) { return b.f - a.f; })[0];
    e.win = w ? w.n : null; e.fan1 = ff ? ff.n : null;
    return e;
  }
  function fvResolved(V) { var out = []; ['potm', 'award'].forEach(function (k) { Object.keys(V[k]).forEach(function (id) { var e = V[k][id]; if (e.pick || e.closed) out.push(e); }); }); return out; }
  function fvStatLine(x) { return [x.r ? '평점 ' + num(x.r, x.apps ? 2 : 1) : '', x.apps ? x.apps + '경기' : '', x.g ? x.g + '골' : '', x.a ? x.a + '도움' : '', x.m && !x.apps ? x.m + '분' : ''].filter(Boolean).join(' · '); }
  // Polls: serious ones and silly ones, picked by what just happened.
  function fvPollFor(d, gm, V) {
    var s = d.status || {}, sq = (d.squad || []).filter(function (p) { return p.apps >= 1; }), seed = seedOf(gm.id + 'poll'), pick = pickBy(seed);
    var nm = function (p) { return lastName(p.name || p.n); }, top4 = sq.slice().sort(function (a, b) { return (b.rating || 0) * (b.apps || 0) - (a.rating || 0) * (a.apps || 0); }).slice(0, 4);
    var worst = gm.ps.filter(function (x) { return x.r && x.m >= 45; }).sort(function (a, b) { return a.r - b.r; })[0], scorer = gm.ps.filter(function (x) { return x.g; }).sort(function (a, b) { return b.g - a.g; })[0];
    var next = (d.next || [])[0], rival = d.extras && d.extras.rival && d.extras.rival.team, gpg = s.played ? s.goalsFor / s.played : 1.3, apg = s.played ? s.goalsAgainst / s.played : 1.3;
    var pool = [];
    if (gm.res === 'L') pool.push({ q: '오늘 패배, 솔직히 누구 탓?', o: ['심판', '감독 전술', '수비진', '날씨랑 잔디'], w: [3.2, 2.2, 2, 1.1], fun: 1 });
    if (gm.res === 'L' && worst) pool.push({ q: lastName(worst.n) + '의 오늘 경기력 (평점 ' + num(worst.r, 1) + '), 팬들의 한 줄 평은?', o: ['월드클래스였다(?)', '그래도 믿는다', '벤치에서 반성', '이적 시장에 내놔라'], w: [0.6, 2.4, 2.6, 1.6], fun: 1 });
    if (gm.res === 'W' && (s.winRun || 0) >= 3) pool.push({ q: s.winRun + '연승 중! 이대로 우승까지?', o: ['당연하지', '설레발 금지', '김칫국 원샷 🥣', '다음 경기 진다에 한 표'], w: [2.4, 2.6, 1.8, 0.7], fun: 1 });
    if (scorer) pool.push({ q: lastName(scorer.n) + ', 다음 골 세리머니는?', o: ['무릎 슬라이딩', '손 하트', '조용히 (친정 예의)', '유니폼 벗기 (경고 각)'], w: [2.5, 2.2, 0.8, 1.6], fun: 1 });
    if (next) pool.push({ q: '다음 경기 ' + (next.home ? '홈 ' : '원정 ') + next.opp + '전 스코어 예상은?', o: ['2-0 완승', '1-1 무승부', '3-2 난타전 승', '0-1 패배'], w: [2.4, 1.6, 1.9, 1.1], pred: next.date + '|' + next.opp });
    if (rival) pool.push({ q: '라이벌 ' + rival + '에게 한마디?', o: ['이번에도 밟아 준다', '존중합니다 (진심 아님)', '솔직히 좀 무섭다', '누구? 처음 듣는데'], w: [2.6, 1.3, 0.9, 2.1], fun: 1 });
    pool.push({ q: '다음 이적시장 최우선 보강 포지션은?', o: ['공격수', '미드필더', '수비수', '골키퍼'], w: [gpg < 1.3 ? 3 : 1.4, 1.5, apg > 1.3 ? 3 : 1.2, 0.6] });
    pool.push({ q: '지금 감독에 대한 신뢰도는?', o: ['완전 신뢰', '아직은 믿는다', '반신반의', '이제 그만…'], w: s.position && d.media && d.media - s.position >= 2 ? [3, 2, 0.7, 0.3] : s.position && d.media && s.position - d.media >= 3 ? [0.8, 1.6, 2.4, 1.8] : [1.6, 2.6, 1.4, 0.5] });
    if (top4.length >= 3) pool.push({ q: '우리 팀의 진짜 에이스는?', o: top4.map(nm), w: top4.map(function (p, i) { return 3 - i * 0.6; }) });
    if (top4.length >= 3) pool.push({ q: '우리 팀 최고 미남은? (진지)', o: sq.slice().sort(function (a, b) { return seedOf(a.name + gm.id) - seedOf(b.name + gm.id); }).slice(0, 4).map(nm), w: [1, 1, 1, 1], fun: 1 });
    pool.push({ q: '감독님 경기장 패션, 다음 경기는?', o: ['풀정장 + 넥타이', '트레이닝복', '롱패딩 (계절 무관)', '유니폼 입고 뛰기'], w: [2, 1.8, 1.6, 0.9], fun: 1 });
    var bottom = (d.table || []).filter(function (t) { return !t.mine; }).sort(function (a, b) { return b.pos - a.pos; }).slice(0, 3);
    if (bottom.length === 3 && s.played >= 8) pool.push({ q: '이번 시즌 꼴찌는 누구?', o: bottom.map(function (t) { return t.team; }).concat(['우리 팀 (불길)']), w: [2.4, 1.8, 1.4, 0.4], fun: 1 });
    var p = pick(pool, V.st.pv || 0);
    var e = { id: gm.id, date: gm.date, sea: d.season, club: d.club, q: p.q, fun: !!p.fun, pred: p.pred || null, c: p.o.map(function (t, i) { return { n: t, w: p.w[i] }; }) };
    var sh = fvShares(e.c, function (x) { return Math.exp(Math.log(x.w) + fvNoise(e.id + x.n) * 0.8); });
    e.c.forEach(function (x, i) { x.f = sh[i]; delete x.w; });
    return e;
  }
  function votesTick(d) {
    var V = votesAll(d), P = perfAll(d), club = d.club, sea = d.season || '', changed = false;
    if (!club) return;
    var games = P.games.filter(function (g) { return !g.multi; }).slice(0, 12);
    games.forEach(function (gm, i) {
      var key = club + '|' + gm.id;
      if (!V.mom[key]) {
        var c = gm.ps.filter(function (x) { return x.r && x.m >= 30; }).sort(function (a, b) { return b.r - a.r; }).slice(0, 3).map(function (x) { return { n: x.n, id: x.id, pos: x.pos, r: x.r, g: x.g, a: x.a, m: x.m, age: x.age, k: x.k }; });
        if (c.length >= 2) { V.mom[key] = fvScore({ id: key, kind: 'mom', title: (gm.home ? '홈 ' : '원정 ') + gm.opp + ' ' + gm.gf + '-' + gm.ga, date: gm.date, sea: sea, club: club, c: c }); changed = true; }
      }
      // A new poll after each match (the newest only).
      if (i === 0 && !V.poll[key] && P.games.length > 1) { V.poll[key] = fvPollFor(d, gm, V); V.poll[key].kind = 'poll'; V.poll[key].key = key; V.st.pv = (V.st.pv || 0) + 1; changed = true; }
    });
    // Old open votes close quietly (the fans decided without us).
    var open = Object.keys(V.mom).filter(function (k) { return !V.mom[k].pick && !V.mom[k].closed; }).sort(function (a, b) { return (V.mom[b].date || '').localeCompare(V.mom[a].date || ''); });
    open.slice(3).forEach(function (k) { V.mom[k].closed = 1; changed = true; });
    var popen = Object.keys(V.poll).filter(function (k) { return !V.poll[k].pick && !V.poll[k].closed; }).sort(function (a, b) { return (V.poll[b].date || '').localeCompare(V.poll[a].date || ''); });
    popen.slice(2).forEach(function (k) { V.poll[k].closed = 1; changed = true; });
    // Score predictions are settled by the match itself.
    Object.keys(V.poll).forEach(function (k) {
      var e = V.poll[k]; if (!e.pred || e.settled || !e.pick) return;
      var g = P.games.filter(function (x) { return x.date + '|' + x.opp === e.pred; })[0]; if (!g) return;
      e.settled = g.gf + '-' + g.ga; var guess = (e.pick.match(/(\d)-(\d)/) || []);
      e.hit = guess.length === 3 && +guess[1] === g.gf && +guess[2] === g.ga; e.near = !e.hit && guess.length === 3 && (+guess[1] > +guess[2] ? 'W' : +guess[1] < +guess[2] ? 'L' : 'D') === g.res;
      if (e.hit) { V.st.oracle = (V.st.oracle || 0) + 1; toast('🔮', '스코어 적중!', g.opp + '전 ' + e.settled + ' — 팬 예측 투표에서 정확히 맞혔어요', 'fans'); }
      changed = true;
    });
    // Player of the month: a shortlist for every finished month.
    (d.months || []).forEach(function (mo, i) {
      if (mo.current || !mo.month) return;
      var key = club + '|' + mo.month; if (V.potm[key]) return;
      var c = (mo.players || []).filter(function (x) { return x.apps >= 2 && x.rating; }).sort(function (a, b) { return b.rating - a.rating; }).slice(0, 4).map(function (x) { return { n: cleanName(x.name), id: x.id, r: x.rating, g: x.goals, a: x.assists, apps: x.apps }; });
      if (c.length < 2) return;
      V.potm[key] = fvScore({ id: key, kind: 'potm', title: mo.month.replace('-', '년 ') + '월 이달의 선수', date: d.gameDate, sea: sea, club: club, c: c, closed: i > 1 ? 1 : 0 }); changed = true;
    });
    // Season awards once the season is over.
    if (d.seasonComplete) {
      var sq = (d.squad || []).filter(function (p) { return p.apps >= 5 && p.rating; }), mk = function (list) { return list.slice(0, 4).map(function (p) { return { n: cleanName(p.name), id: p.id, r: p.rating, g: p.goals, a: p.assists, apps: p.apps, age: p.age }; }); };
      [['player', '올해의 선수', mk(sq.slice().sort(function (a, b) { return b.rating - a.rating; }))],
        ['signing', '올해의 영입', mk(sq.filter(function (p) { return p.joinedMid || ((d.market && d.market.arrivals) || []).some(function (t) { return cleanName(t.player) === cleanName(p.name); }); }).sort(function (a, b) { return b.rating - a.rating; }))],
        ['young', '올해의 영플레이어', mk(sq.filter(function (p) { return p.age && p.age <= 21; }).sort(function (a, b) { return b.rating - a.rating; }))]].forEach(function (x) {
        var key = club + '|' + sea + '|' + x[0]; if (V.award[key] || x[2].length < 2) return;
        V.award[key] = fvScore({ id: key, kind: 'award', title: sea + ' ' + x[1], date: d.gameDate, sea: sea, club: club, c: x[2] }); changed = true;
      });
    }
    if (changed) saveJson(votesKey(d), V);
  }
  function fvFind(V, kind, id) { var src = kind === 'poll' ? V.poll : V[kind]; return src && src[id]; }
  function fvCast(d, kind, id, name) {
    var V = votesAll(d), e = fvFind(V, kind, id); if (!e || e.pick) return null;
    e.pick = name;
    if (kind === 'poll') {
      var top = e.c.slice().sort(function (a, b) { return b.f - a.f; })[0];
      V.st.pa = (V.st.pa || 0) + (top && top.n === name ? 1 : 0); V.st.pn = (V.st.pn || 0) + 1;
    } else {
      V.st.v++;
      if (name === e.fan1) { V.st.h++; V.st.run++; V.st.best = Math.max(V.st.best, V.st.run); } else { V.st.run = 0; V.st.myway = V.st.myway || []; V.st.myway.push({ n: name, date: e.date, club: e.club }); V.st.myway = V.st.myway.slice(-10); }
    }
    saveJson(votesKey(d), V);
    try { cardsTick(d, true); } catch (er) { }
    return e;
  }
  function fvBlock(e, kind) {
    if (!e) return '';
    var head = '<div class="fv-q"><b>' + (kind === 'mom' ? '⭐ 팬 MOM 투표' : kind === 'potm' ? '📅 ' + esc(e.title) : kind === 'award' ? '🏅 ' + esc(e.title) : (e.fun ? '🤪 ' : '📊 ') + '팬 여론조사') + '</b><small>' + (kind === 'poll' ? esc(e.q) : kind === 'mom' ? esc(e.title) + ' · 오늘의 선수는?' : '후보 ' + e.c.length + '명 · 팬 50% + 전문가 패널 50%') + '</small></div>';
    if (!e.pick && !e.closed) {
      return head + '<div class="fv-opts' + (kind === 'poll' ? ' poll' : ' n' + e.c.length) + '">' + e.c.map(function (x) {
        return '<button type="button" class="fv-opt" data-fvpick="' + kind + '|' + esc(e.key || e.id) + '|' + esc(x.n) + '">' + (kind === 'poll' ? '<b>' + esc(x.n) + '</b>' : faceHtml(x.id, x.n, 'face') + '<b>' + esc(lastName(x.n)) + '</b><small>' + esc(fvStatLine(x)) + '</small>') + '</button>';
      }).join('') + '</div>';
    }
    var sorted = e.c.slice().sort(function (a, b) { return (kind === 'poll' ? b.f - a.f : b.t - a.t); }), top = sorted[0];
    var res = sorted.map(function (x) {
      var me = e.pick === x.n, won = kind !== 'poll' && e.win === x.n;
      return '<div class="fv-bar' + (me ? ' me' : '') + (won ? ' win' : '') + '"><span>' + (won ? '👑 ' : '') + esc(kind === 'poll' ? x.n : lastName(x.n)) + (me ? ' <i>내 선택</i>' : '') + '</span><div><i style="width:' + x.f + '%"></i></div><b>' + x.f + '%</b>' + (kind !== 'poll' ? '<em>패널 ' + x.p + '%</em>' : '') + '</div>';
    }).join('');
    var msg = !e.pick ? '투표가 마감됐어요 (투표 안 함)' : kind === 'poll' ? (e.pick === top.n ? '👍 팬 다수와 같은 생각!' : '😮 소수 의견! 팬 ' + top.f + '%는 "' + top.n + '"') + (e.pred ? (e.settled ? ' · 실제 결과 ' + e.settled + (e.hit ? ' 🔮 적중!' : e.near ? ' (승패는 맞힘)' : ' (빗나감)') : ' · 경기가 끝나면 결과가 나와요') : '')
      : (e.pick === e.fan1 ? '🎯 팬 1위와 같은 선택! (적중)' : '🙃 팬들은 ' + lastName(e.fan1) + '을(를) 더 많이 골랐어요') + ' · 최종 수상 ' + lastName(e.win);
    return head + '<div class="fv-res">' + res + '</div><p class="fv-msg">' + esc(msg) + '</p>';
  }
  function fvPending(d) {
    var V = votesAll(d), out = [];
    ['award', 'potm', 'mom', 'poll'].forEach(function (k) {
      var src = V[k]; Object.keys(src).sort(function (a, b) { return (src[b].date || '').localeCompare(src[a].date || ''); }).forEach(function (id) { var e = src[id]; if (e.club === d.club && !e.pick && !e.closed) out.push({ k: k, e: e }); });
    });
    return out;
  }
  function fvMood(d, V) {
    var form = ((d.status && d.status.form) || '').slice(-5).split(''), pts = form.reduce(function (t, c) { return t + (c === 'W' ? 3 : c === 'D' ? 1 : 0); }, 0);
    var agree = V.st.v ? V.st.h * 100 / V.st.v : 50, exp = d.media && d.status && d.status.position ? d.media - d.status.position : 0;
    return Math.max(0, Math.min(100, Math.round(50 + (pts - 7) * 4 + (agree - 50) * 0.25 + exp * 2 + pressMoodAdj(d))));
  }
  // Fan mood after each match, kept so it can be drawn as a line (one point per match, the latest refreshed in place).
  function fvMoodLog(d, V, mood) {
    var g = (d.recent || [])[0]; V.moodLog = V.moodLog || [];
    var k = g ? (g.date || '') + '|' + g.opp : 'start', last = V.moodLog[V.moodLog.length - 1], tone = null;
    try { var pl = pressAll(d).list.filter(function (e) { return e.tone && e.head; }); if (pl.length) tone = pl[0].tone || null; } catch (e) { }
    var e = { k: k, date: g ? g.date : d.gameDate, opp: g ? g.opp : '', res: g ? g.res : '', gf: g ? g.gf : null, ga: g ? g.ga : null, m: mood, tone: tone };
    if (last && last.k === k) { if (last.m === mood) return V.moodLog; V.moodLog[V.moodLog.length - 1] = e; }
    else V.moodLog.push(e);
    if (V.moodLog.length > 80) V.moodLog = V.moodLog.slice(-80);
    saveJson(votesKey(d), V); return V.moodLog;
  }
  function fvMoodCard(d, log) {
    var L = log.slice(-24), W = 640, H = 210, l = 30, r = 12, t = 14, b = 34;
    var head = '<div class="card fv-moodc"><h3>📈 팬 민심 그래프<small>경기가 끝날 때마다 한 점씩 · 최근 ' + L.length + '경기</small></h3>';
    if (L.length < 2) return head + '<p class="empty">경기를 두 번 이상 치르면 민심이 어떻게 움직였는지 선으로 보여요. 지금 민심은 <b>' + (L[0] ? L[0].m : '–') + '</b>이에요.</p></div>';
    var x = function (i) { return l + i * (W - l - r) / (L.length - 1); }, y = function (m) { return t + (100 - m) * (H - t - b) / 100; };
    var svg = '<svg class="fv-mood" viewBox="0 0 ' + W + ' ' + H + '">' + [[70, 100, 'rgba(34,197,94,.09)'], [30, 70, 'rgba(148,163,184,.06)'], [0, 30, 'rgba(239,68,68,.09)']].map(function (z) { return '<rect x="' + l + '" y="' + y(z[1]) + '" width="' + (W - l - r) + '" height="' + (y(z[0]) - y(z[1])) + '" fill="' + z[2] + '"/>'; }).join('')
      + [0, 30, 50, 70, 100].map(function (m) { return '<text class="ax" x="' + (l - 6) + '" y="' + (y(m) + 4) + '" text-anchor="end">' + m + '</text>'; }).join('')
      + '<path class="ln" d="' + L.map(function (e, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(e.m).toFixed(1); }).join(' ') + '"/>'
      + L.map(function (e, i) { var step = L.length > 14 ? 2 : 1; return '<circle class="' + (e.res || 'D') + '" cx="' + x(i).toFixed(1) + '" cy="' + y(e.m).toFixed(1) + '" r="5"><title>' + esc((e.opp ? md(e.date) + ' ' + e.opp + ' ' + e.gf + '-' + e.ga + ' · ' : '') + '민심 ' + e.m) + '</title></circle>' + (e.opp && i % step === 0 ? '<text class="ax" x="' + x(i).toFixed(1) + '" y="' + (H - 16) + '" text-anchor="middle">' + esc(md(e.date)) + '</text>' : ''); }).join('') + '</svg>';
    var first = L[0], last = L[L.length - 1], hi = L.slice().sort(function (p, q) { return q.m - p.m; })[0], lo = L.slice().sort(function (p, q) { return p.m - q.m; })[0], diff = last.m - first.m;
    var jump = null; for (var i = 1; i < L.length; i++) { var dv = L[i].m - L[i - 1].m; if (!jump || Math.abs(dv) > Math.abs(jump.d)) jump = { d: dv, e: L[i] }; }
    var say = (diff >= 8 ? '민심이 <b>' + diff + '</b>만큼 올랐어요.' : diff <= -8 ? '민심이 <b>' + (-diff) + '</b>만큼 떨어졌어요.' : '민심은 큰 변화 없이 유지되고 있어요.')
      + (jump && Math.abs(jump.d) >= 6 && jump.e.opp ? ' 가장 크게 움직인 건 ' + esc(md(jump.e.date)) + ' ' + esc(jump.e.opp) + '전(' + jump.e.gf + '-' + jump.e.ga + ') 뒤 <b>' + (jump.d > 0 ? '+' : '') + jump.d + '</b>.' : '');
    return head + svg + '<p class="dk-agesay">💡 ' + say + ' <small>최고 ' + hi.m + (hi.opp ? ' (' + esc(hi.opp) + '전 뒤)' : '') + ' · 최저 ' + lo.m + (lo.opp ? ' (' + esc(lo.opp) + '전 뒤)' : '') + '</small></p><p class="rt-key">점 색: 초록 승 · 회색 무 · 빨강 패 · 민심은 최근 성적, 기대 대비 순위, 기자회견 답변으로 움직여요</p></div>';
  }
  function renderFans(d) {
    var v = $('view-fans'); if (!v) return;
    var V = votesAll(d), st = V.st, rate = st.v ? Math.round(st.h * 100 / st.v) : null, mood = fvMood(d, V), moodLog = fvMoodLog(d, V, mood);
    var title = st.v < 5 ? '🐣 새내기 투표자' : rate >= 70 ? '📢 팬들의 대변인' : rate >= 50 ? '🤝 팬심 읽는 감독' : rate >= 35 ? '🧭 소신파' : '😎 마이웨이 감독';
    var html = '<div class="kpis">' + kpi('내 투표', num(st.v) + '<small style="font-size:14px;color:var(--muted)">회</small>', '여론조사 ' + (st.pn || 0) + '회 참여') + kpi('팬 1위 적중률', rate == null ? '–' : rate + '%', title)
      + kpi('연속 적중', (st.run || 0) + '회', '최고 ' + (st.best || 0) + '회') + kpi('팬 민심', mood + '<small style="font-size:14px;color:var(--muted)"> / 100</small>', mood >= 70 ? '😍 축제 분위기' : mood >= 50 ? '🙂 무난' : mood >= 30 ? '😒 술렁술렁' : '🔥 폭발 직전')
      + kpi('스코어 적중', (st.oracle || 0) + '회', '다음 경기 스코어 예측') + '</div>';
    var pend = fvPending(d);
    html += '<div class="card fv-card"><h3>🗳️ 지금 투표할 수 있어요<small>결과는 팬 투표 50% + 전문가 패널 50% (프리미어리그 방식)</small></h3>' + (pend.length ? '<div class="fv-list">' + pend.map(function (x) { return '<div class="fv-block">' + fvBlock(x.e, x.k) + '</div>'; }).join('') + '</div>' : '<p class="empty">열린 투표가 없어요. 경기가 끝나면 팬 MOM 투표와 여론조사가, 한 달이 지나면 이달의 선수 투표가 열려요.</p>') + '</div>';
    // Fan MOM table for the season
    var wins = {}, sea = d.season; Object.keys(V.mom).forEach(function (k) { var e = V.mom[k]; if (e.club === d.club && e.sea === sea && e.win) wins[e.win] = (wins[e.win] || 0) + 1; });
    var wl = Object.keys(wins).sort(function (a, b) { return wins[b] - wins[a]; }).slice(0, 6), byN = {}; (d.squad || []).forEach(function (p) { byN[cleanName(p.name)] = p; });
    html += '<div class="cols"><div class="stack"><div class="card"><h3>💖 팬 MOM 순위<small>' + esc(sea || '') + ' · 3번 1위면 "팬들의 영웅" 카드</small></h3>' + (wl.length ? '<div class="fv-rank">' + wl.map(function (n, i) { var p = byN[n] || {}; return '<div data-pid="' + esc(p.name || n) + '"><i>' + (i === 0 ? '👑' : i + 1) + '</i>' + faceHtml(p.id, n, 'face') + '<span><b>' + esc(n) + '</b><small>' + esc(p.pos || '') + '</small></span><strong>' + wins[n] + '회</strong></div>'; }).join('') + '</div>' : '<p class="empty">아직 팬 MOM 기록이 없어요.</p>') + '</div>';
    var hist = [];
    ['mom', 'potm', 'award', 'poll'].forEach(function (k) { Object.keys(V[k]).forEach(function (id) { var e = V[k][id]; if (e.club === d.club && (e.pick || e.closed)) hist.push({ k: k, e: e }); }); });
    hist.sort(function (a, b) { return (b.e.date || '').localeCompare(a.e.date || ''); });
    html += safeCard(function () { return fvMoodCard(d, moodLog); }) + safeCard(function () { return feedCard(d); }) + '</div><div class="stack">' + safeCard(function () { return moodCard(d); }) + '<div class="card"><h3>📜 지난 투표<small>최근 ' + Math.min(15, hist.length) + '개</small></h3>' + (hist.length ? '<div class="fv-hist">' + hist.slice(0, 15).map(function (x) {
      var e = x.e, ok = x.k === 'poll' ? null : e.pick ? e.pick === e.fan1 : null;
      return '<div><span>' + { mom: '⭐', potm: '📅', award: '🏅', poll: e.fun ? '🤪' : '📊' }[x.k] + '</span><b>' + esc(x.k === 'poll' ? e.q : e.title) + '</b><small>' + (e.pick ? '내 선택: ' + esc(x.k === 'poll' ? e.pick : lastName(e.pick)) : '투표 안 함') + (x.k !== 'poll' ? ' · 수상: ' + esc(lastName(e.win || '')) : e.settled ? ' · 결과 ' + e.settled + (e.hit ? ' 🔮' : '') : '') + '</small><em>' + (ok === true ? '🎯' : ok === false ? '🙃' : '') + '</em></div>';
    }).join('') + '</div>' : '<p class="empty">아직 투표 기록이 없어요.</p>') + '</div></div></div>';
    setView(v, html);
  }
  function fvNowCard(d) {
    var pend = fvPending(d); if (!pend.length) return '';
    return '<div class="card fv-card fv-now"><h3>🗳️ 팬 투표<small>열린 투표 ' + pend.length + '개</small><button type="button" class="srv-more" data-go="fans">모두 보기 →</button></h3><div class="fv-block">' + fvBlock(pend[0].e, pend[0].k) + '</div></div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-fvpick]') : null; if (!b || !state.data) return;
    var p = b.getAttribute('data-fvpick').split('|'), kind = p[0], name = p[p.length - 1], id = p.slice(1, -1).join('|');
    var d = state.data, ent = fvCast(d, kind, id, name); if (!ent) return;
    var blk = b.closest('.fv-block'); if (blk) blk.innerHTML = fvBlock(ent, kind);
    playTone(name === ent.fan1 || (kind === 'poll' && ent.c.slice().sort(function (a, c) { return c.f - a.f; })[0].n === name) ? 'up' : 'draw');
    clearTimeout(state.fvRedraw); state.fvRedraw = setTimeout(function () { try { renderFans(state.data); renderCards(state.data); } catch (er) { } }, 1600);
  });

  // Achievements for the album and the ballot box
  yAch.push(
    { id: 'cd30', name: '카드 수집가', tier: 'bronze', cat: '카드', how: '카드 30장 모으기', test: function (d) { return cardsAll(d).list.length >= 30; } },
    { id: 'cd100', name: '카드 마니아', tier: 'silver', cat: '카드', how: '카드 100장 모으기', test: function (d) { return cardsAll(d).list.length >= 100; } },
    { id: 'cd300', name: '걸어 다니는 카드 박물관', tier: 'gold', cat: '카드', how: '카드 300장 모으기', test: function (d) { return cardsAll(d).list.length >= 300; } },
    { id: 'cdrare15', name: '황금 세대', tier: 'gold', cat: '카드', how: '한 시즌 레어(★) 이상 카드 15장', test: function (d) { var n = {}; cardsAll(d).list.forEach(function (c) { if (CARD_T[c.t].rar >= 3) n[c.club + c.sea] = (n[c.club + c.sea] || 0) + 1; }); return Object.keys(n).some(function (k) { return n[k] >= 15; }); } },
    { id: 'cdshiny', name: '반짝반짝', tier: 'silver', cat: '카드', how: '✨ 샤이니 카드 얻기', test: function (d) { return cardsAll(d).list.some(function (c) { return c.shiny; }); } },
    { id: 'cdsecret', name: '시크릿 레어', tier: 'legend', cat: '카드', hidden: true, how: '✦ 시크릿 레어 카드 얻기', test: function (d) { return cardsAll(d).list.some(function (c) { return CARD_T[c.t].rar >= 6; }); } },
    { id: 'cdevo', name: '최종 진화', tier: 'gold', cat: '카드', how: '퓨처 스타 카드를 3단계 🌳까지 진화', test: function (d) { return cardsAll(d).list.some(function (c) { return c.t === 'future' && c.stage >= 3; }); } },
    { id: 'cddex', name: '도감 절반', tier: 'gold', cat: '카드', how: '카드 종류 절반 이상 모으기', test: function (d) { var t = {}; cardsAll(d).list.forEach(function (c) { t[c.t] = 1; }); return Object.keys(t).length >= Math.ceil(CARD_ORDER.length / 2); } },
    { id: 'cdmoment', name: '명장면 수집가', tier: 'silver', cat: '카드', how: '해트트릭·거인 사냥·더비 영웅 카드 합쳐 3장', test: function (d) { return cardsAll(d).list.filter(function (c) { return /^(hat|poker|giant|derby)$/.test(c.t); }).length >= 3; } },
    { id: 'cdshame', name: '흑역사도 역사다', tier: 'bronze', cat: '카드 · 웃픈', hidden: true, how: '🫣 흑역사 카드 3장', test: function (d) { return cardsAll(d).list.filter(function (c) { return c.t === 'shame'; }).length >= 3; } },
    { id: 'fv1', name: '민주주의', tier: 'bronze', cat: '팬 투표', how: '팬 투표 처음 참여', test: function (d) { return votesAll(d).st.v >= 1; } },
    { id: 'fv30', name: '투표왕', tier: 'silver', cat: '팬 투표', how: '팬 투표 30번', test: function (d) { return votesAll(d).st.v >= 30; } },
    { id: 'fvrun5', name: '팬들의 대변인', tier: 'gold', cat: '팬 투표', how: '팬 1위와 5번 연속 같은 선택', test: function (d) { return votesAll(d).st.best >= 5; } },
    { id: 'fvoracle', name: '예언자', tier: 'gold', cat: '팬 투표', how: '다음 경기 스코어 예측 투표 적중', test: function (d) { return (votesAll(d).st.oracle || 0) >= 1; } },
    { id: 'fvpoll20', name: '여론조사 단골', tier: 'silver', cat: '팬 투표', how: '여론조사 20번 참여', test: function (d) { return (votesAll(d).st.pn || 0) >= 20; } },
    { id: 'fvmyway', name: '마이웨이', tier: 'silver', cat: '팬 투표 · 웃픈', hidden: true, how: '팬 투표 10번 이상, 적중률 30% 미만 (나만의 길)', test: function (d) { var s = votesAll(d).st; return s.v >= 10 && s.h / s.v < 0.3; } }
  );
  // ══ v5.5: team of the week, press conferences, shirt numbers ══
  function wkLabel(wk) { var m = +wk.slice(5, 7), dd = +wk.slice(8, 10); return m + '월 ' + Math.ceil(dd / 7) + '주차'; }
  function xiFromPool(d, pool) {
    var f = loadJson(formKey(d), { counts: {}, slots: {} }), name = d.formation, n = 0;
    Object.keys(f.counts || {}).forEach(function (k) { if (f.counts[k] > n) { n = f.counts[k]; name = k; } });
    var sd0 = sidesOf(d.lineup || []), slots = (f.slots && f.slots[name]) || (d.lineup || []).map(function (s, i) { return { pos: posName(s.pos), line: s.line, side: sd0[i] }; });
    if (!slots || slots.length < 10) return { formation: name, xi: [] };
    var group = function (pos) { pos = pos || ''; return /GK/.test(pos) ? 'G' : /CB|LB|RB|WB|SW/.test(pos) ? 'D' : /DM|CM|LM|RM|CDM|CAM/.test(pos) ? 'M' : 'A'; };
    var used = {}, by = function (a, b) { return b.r - a.r; };
    var xi = slots.map(function (s) {
      var best = pool.filter(function (p) { return !used[p.n] && p.pos === s.pos; }).sort(by)[0]
        || pool.filter(function (p) { return !used[p.n] && group(p.pos) === group(s.pos); }).sort(by)[0]
        || pool.filter(function (p) { return !used[p.n] && !(group(s.pos) !== 'G' && (p.k || group(p.pos) === 'G')) && !(group(s.pos) === 'G' && !p.k && group(p.pos) !== 'G'); }).sort(by)[0];
      if (best) used[best.n] = 1;
      return { pos: s.pos, line: s.line, side: s.side, p: best || null };
    });
    return { formation: name, xi: xi };
  }
  function weeksAll(d) {
    var games = perfAll(d).games.filter(function (g) { return !g.multi && g.date; }), weeks = {}, cur = weekOf(d.gameDate), sq = {};
    (d.squad || []).forEach(function (p) { sq[cleanName(p.name)] = p; });
    games.forEach(function (g) { var w = weekOf(g.date); if (w) (weeks[w] = weeks[w] || []).push(g); });
    return Object.keys(weeks).sort().reverse().map(function (wk) {
      var gs = weeks[wk].slice().sort(function (a, b) { return a.date.localeCompare(b.date); }), agg = {};
      gs.forEach(function (g) { g.ps.forEach(function (x) { if (!x.r || x.m < 30) return; var a = agg[x.n] = agg[x.n] || { n: x.n, id: x.id, pos: (sq[x.n] && posName(sq[x.n].pos)) || x.pos, k: x.k, rs: 0, c: 0, g: 0, a: 0, m: 0 }; a.rs += x.r; a.c++; a.g += x.g; a.a += x.a; a.m += x.m; }); });
      var pool = Object.keys(agg).map(function (n) { var a = agg[n]; a.r = Math.round(a.rs / a.c * 100) / 100; return a; });
      var t = xiFromPool(d, pool), byR = pool.slice().sort(function (a, b) { return (b.r + (b.c - 1) * 0.15) - (a.r + (a.c - 1) * 0.15); });
      var w = gs.filter(function (g) { return g.res === 'W'; }).length, dr = gs.filter(function (g) { return g.res === 'D'; }).length, l = gs.length - w - dr;
      var gf = gs.reduce(function (s0, g) { return s0 + g.gf; }, 0), ga = gs.reduce(function (s0, g) { return s0 + g.ga; }, 0);
      var cs = gs.filter(function (g) { return g.ga === 0; }).length;
      var sc = pool.filter(function (p) { return p.g; }).sort(function (a, b) { return b.g - a.g || b.r - a.r; })[0], mk = pool.filter(function (p) { return p.a; }).sort(function (a, b) { return b.a - a.a || b.r - a.r; })[0];
      var wall = cs ? pool.filter(function (p) { return /GK|CB|LB|RB|WB/.test(p.pos || '') || p.k; }).sort(function (a, b) { return b.r - a.r; })[0] : null;
      var flop = pool.filter(function (p) { return p.m >= 45 * p.c; }).sort(function (a, b) { return a.r - b.r; })[0];
      var avg = t.xi.filter(function (x) { return x.p; }).reduce(function (s0, x) { return s0 + x.p.r; }, 0) / Math.max(1, t.xi.filter(function (x) { return x.p; }).length);
      return { wk: wk, label: wkLabel(wk), done: !!cur && wk < cur, games: gs, w: w, dr: dr, l: l, gf: gf, ga: ga, cs: cs, xi: t.xi, formation: t.formation, potw: byR[0], scorer: sc, maker: mk, wall: wall, flop: flop && flop.r < 6.5 && byR.length > 3 && flop !== byR[0] ? flop : null, avg: avg };
    });
  }

  // Shirt numbers: who wore which number, season by season (from the day Yagobi starts watching).
  var NUM_LORE = { 1: '골키퍼의 상징', 2: '오른쪽 수비의 번호', 3: '왼쪽 수비의 번호', 4: '수비의 기둥', 5: '수비 리더의 번호', 6: '중원의 지휘자', 7: '윙어의 상징', 8: '박스 투 박스의 번호', 9: '스트라이커의 상징', 10: '에이스의 번호', 11: '측면 공격수의 번호', 14: '전설을 부르는 번호', 23: '특별한 사람이 다는 번호', 99: '튀고 싶은 번호' };
  function shirtsKey(d) { return careerKey(d, 'shirts'); }
  function shirtsAll(d) { return loadJson(shirtsKey(d), { clubs: {} }); }
  function shGoals(h) { return Object.keys(h.seas || {}).reduce(function (t, k) { return t + (h.seas[k].g || 0); }, 0); }
  function shApps(h) { return Object.keys(h.seas || {}).reduce(function (t, k) { return t + (h.seas[k].a || 0); }, 0); }
  function shirtsTick(d) {
    var club = d.club, sea = d.season || ''; if (!club || !(d.squad || []).length) return;
    var S = loadJson(shirtsKey(d), null), first = !S; if (!S) S = { clubs: {} };
    var C = S.clubs[club] = S.clubs[club] || {}, news = [];
    // Two players can carry the same number for a while (a loanee comes back on 30 June with his old shirt):
    // the one who already holds it keeps it, otherwise the one who has played most. Without this the number
    // changed hands on every refresh, with a new notice each time.
    var claim = {}, held = {};
    (d.squad || []).forEach(function (p) { var num = p.number; if (!(num >= 1 && num <= 99)) return; (claim[num] = claim[num] || []).push(p); });
    Object.keys(claim).forEach(function (num) {
      var ps = claim[num], hs0 = C[num] || [], last0 = hs0[hs0.length - 1];
      // tidy what the old bug left behind: the same two names over and over within one season
      if (hs0.length > 2) { var seen0 = {}, out0 = []; hs0.forEach(function (h) { var k0 = h.n + '|' + (h.from || ''); if (seen0[k0]) { Object.keys(h.seas || {}).forEach(function (q) { seen0[k0].seas[q] = h.seas[q]; }); return; } seen0[k0] = h; out0.push(h); }); if (out0.length !== hs0.length) { C[num] = out0; last0 = out0[out0.length - 1]; if (last0) delete last0.left; } }
      var keep = last0 && ps.filter(function (p) { return cleanName(p.name) === last0.n; })[0];
      held[num] = cleanName((keep || ps.slice().sort(function (x, y) { return (y.minutes || 0) - (x.minutes || 0) || (y.apps || 0) - (x.apps || 0); })[0]).name);
    });
    (d.squad || []).forEach(function (p) {
      var num = p.number; if (!(num >= 1 && num <= 99)) return;
      if (held[num] !== cleanName(p.name)) return;
      var n = cleanName(p.name), hs = C[num] = C[num] || [], cur = hs[hs.length - 1];
      if (!cur || cur.n !== n) {
        var moved = null;
        Object.keys(C).forEach(function (k) { if (+k === num) return; C[k].forEach(function (l) { if (l.n === n && !l.moved && !l.left) { l.moved = num; l.left = sea; moved = +k; } }); });
        if (cur && !cur.left) cur.left = sea;
        cur = { n: n, id: p.id, pos: posName(p.pos), from: sea, seas: {} }; hs.push(cur);
        if (!first && hs.length > 1) news.push({ num: num, n: n, prev: hs[hs.length - 2].n, moved: moved });
        else if (!first && moved) news.push({ num: num, n: n, prev: null, moved: moved });
      }
      cur.id = p.id || cur.id; cur.pos = posName(p.pos) || cur.pos;
      cur.seas[sea] = { a: p.apps || 0, g: p.goals || 0, s: p.assists || 0 };
    });
    saveJson(shirtsKey(d), S);
    news.slice(0, 3).forEach(function (x) { toast('👕', x.moved ? '등번호 변경 · ' + lastName(x.n) : '새로운 ' + x.num + '번의 탄생', x.moved ? x.moved + '번 → ' + x.num + '번' + (NUM_LORE[x.num] ? ' (' + NUM_LORE[x.num] + ')' : '') : lastName(x.n) + (x.prev ? ', ' + lastName(x.prev) + '의 뒤를 잇다' : '') + (NUM_LORE[x.num] ? ' · ' + NUM_LORE[x.num] : ''), 'club'); });
  }

  // Press conferences: two questions before a match and two after; the tone you pick moves the fans.
  var TONES = { humble: ['🙇', '겸손', '신사형'], bold: ['💪', '자신감', '자신감형'], provoke: ['😈', '도발', '도발형'], dodge: ['🤐', '회피', '철벽형'], joke: ['😂', '농담', '예능형'] };
  function pressKey(d) { return careerKey(d, 'press'); }
  function pressAll(d) { var P = loadJson(pressKey(d), null) || {}; P.list = P.list || []; P.st = P.st || { n: 0, t: {}, hit: 0, back: 0 }; P.st.t = P.st.t || {}; return P; }
  function pressQs(d, kind, ctx) {
    var o = ctx.opp, qs = [], tbl = {}, me = null; (d.table || []).forEach(function (t) { tbl[t.team] = t.pos; if (t.mine) me = t.pos; });
    var Q = function (q, list) { return { q: q, o: list.map(function (x) { return { t: x[1], tone: x[0] }; }), pick: -1 }; };
    if (kind === 'pre') {
      var rival = d.extras && d.extras.rival && d.extras.rival.team, form = ((d.status && d.status.form) || '').slice(-3), star = (d.squad || []).slice().sort(function (a, b) { return (b.goals || 0) - (a.goals || 0); })[0];
      if (o === rival) qs.push(Q('라이벌 ' + o + '전입니다. 상대 감독에게 한마디?', [['humble', '좋은 감독입니다. 멋진 경기를 기대합니다'], ['bold', '우리 팬들에게 승리를 선물하겠습니다'], ['provoke', '그분 전술은 이미 다 읽었습니다'], ['joke', '끝나고 커피 한잔 하시죠. 진 쪽이 사는 걸로']]));
      if ((form.match(/L/g) || []).length >= 2) qs.push(Q('최근 부진에 경질설까지 나옵니다. 어떻게 보시나요?', [['humble', '제 책임입니다. 결과로 보여드리겠습니다'], ['bold', '이 팀은 곧 반등합니다. 지켜보세요'], ['dodge', '그건 제가 답할 문제가 아니네요'], ['joke', '아직 짐은 안 쌌습니다']]));
      if (tbl[o] && me && tbl[o] < me - 3) qs.push(Q('상대는 ' + tbl[o] + '위입니다. 부담되지 않나요?', [['humble', '강팀입니다. 배운다는 자세로 하겠습니다'], ['bold', '순위는 숫자일 뿐입니다'], ['provoke', '그쪽이 더 부담스러울걸요'], ['dodge', '순위 얘기는 시즌 끝나고 하죠']]));
      else if (tbl[o] && me && tbl[o] > me + 3) qs.push(Q(o + '는 ' + tbl[o] + '위입니다. 방심은 없나요?', [['humble', '어느 팀도 쉽지 않습니다'], ['bold', '승점 3점, 가져오겠습니다'], ['provoke', '솔직히 이겨야 하는 경기죠'], ['joke', '방심하면 제가 직접 뛰겠습니다']]));
      if (star && star.goals >= 3) qs.push(Q(lastName(star.name) + '(' + star.goals + '골)의 컨디션이 최고라던데요?', [['humble', '팀이 함께 만든 결과입니다'], ['bold', '지금 리그 최고의 선수입니다'], ['provoke', '상대 수비수들은 오늘 밤잠 설칠 겁니다'], ['joke', '칭찬은 그만요. 연봉 올려 달라고 할까 봐요']]));
      var sd = seedOf((ctx.date || '') + o), st9 = d.status || {}, yk = (d.squad || []).filter(function (p) { return p.age && p.age <= 19 && p.apps >= 1; })[0], inj = (d.squad || []).filter(function (p) { return p.injured; }), newb = ((d.market && d.market.arrivals) || []).slice(-1)[0];
      var extra = [
        Q('팬들에게 한마디 해 주신다면?', [['humble', '늘 감사합니다. 경기장에서 보답하겠습니다'], ['bold', '이번 주말, 목이 쉴 준비 하고 오세요'], ['joke', '티켓값 아깝지 않게 해 드릴게요. 아마도요'], ['dodge', '경기 끝나고 말씀드리겠습니다']]),
        Q('이번 경기 선발 명단에 변화가 있나요?', [['dodge', '명단은 경기 한 시간 전에 보시죠'], ['bold', '가장 강한 11명이 나갑니다'], ['humble', '훈련에서 잘한 선수에게 기회가 갑니다'], ['joke', '제가 뛸 수도 있습니다. 농담입니다']]),
        Q('상대 ' + o + '의 약점은 뭐라고 보시나요?', [['humble', '약점이 없는 좋은 팀입니다'], ['bold', '분석은 끝났습니다. 공략할 겁니다'], ['provoke', '수비 뒷공간이요. 다들 아는 사실 아닌가요?'], ['dodge', '그걸 여기서 말할 순 없죠']]),
        Q('이번 시즌 목표는 여전히 유효한가요?', [['humble', '한 경기씩 보고 있습니다'], ['bold', '목표를 더 높였습니다'], ['dodge', '목표는 내부에서만 공유합니다'], ['joke', '일단 다음 경기 이기는 게 목표입니다. 그다음도요']])
      ];
      if (st9.position && st9.position <= 3) extra.push(Q('지금 ' + st9.position + '위입니다. 우승 경쟁, 자신 있습니까?', [['humble', '아직 시즌은 깁니다'], ['bold', '우리는 끝까지 갑니다'], ['provoke', '위에 있는 팀들, 긴장해야 할 겁니다'], ['joke', '순위표는 캡처해 뒀습니다']]));
      if (st9.position && st9.size && st9.position > st9.size - 4) extra.push(Q('강등권 싸움입니다. 선수단 분위기는?', [['humble', '모두가 책임을 느끼고 있습니다'], ['bold', '우리는 반드시 살아남습니다'], ['dodge', '라커룸 얘기는 라커룸에 두겠습니다'], ['joke', '분위기요? 제 흰머리만 늘었습니다']]));
      if (yk) extra.push(Q(yk.age + '세 ' + lastName(yk.name) + '에 대한 기대가 큽니다. 이번에도 기회를 주나요?', [['humble', '천천히 키울 생각입니다. 부담 주지 마세요'], ['bold', '나이는 숫자입니다. 실력으로 뜁니다'], ['provoke', '상대 수비수들이 이 이름을 기억하게 될 겁니다'], ['joke', '숙제 다 했으면 내보내겠습니다']]));
      if (inj.length >= 2) extra.push(Q('부상자가 ' + inj.length + '명입니다. 전력 공백이 크지 않나요?', [['humble', '쉽지 않지만 핑계 대지 않겠습니다'], ['bold', '누가 나가도 우리 축구를 합니다'], ['dodge', '의료진 소관입니다'], ['joke', '저도 무릎이 좀 안 좋습니다만']]));
      if (newb) extra.push(Q('새로 온 ' + lastName(newb.player) + ', 적응은 어떤가요?', [['humble', '시간이 필요합니다. 기다려 주세요'], ['bold', '영입한 이유를 곧 보게 될 겁니다'], ['provoke', '전 소속팀이 후회할 겁니다'], ['joke', '식당 메뉴에는 벌써 적응했더군요']]));
      if (d.gameDate && /-(01|08)-/.test(d.gameDate)) extra.push(Q('이적시장이 열려 있습니다. 추가 영입 계획은?', [['dodge', '이적 얘기는 하지 않겠습니다'], ['bold', '필요한 자리는 반드시 채웁니다'], ['humble', '지금 선수들을 믿습니다'], ['joke', '단장님 전화번호 아시는 분?']]));
      qs.splice(Math.min(1, qs.length), 0, extra[sd % extra.length]);
      qs.push(Q((ctx.home ? '홈에서 ' : '원정에서 ') + o + '전을 앞둔 각오는?', [['humble', '상대를 존중하고 한 경기씩 준비하겠습니다'], ['bold', '반드시 이깁니다'], ['provoke', o + '? 솔직히 별로 걱정 안 됩니다'], ['joke', '각오요? 일단 점심부터 먹고요']]));
    } else {
      var best = ctx.best, worst = ctx.worst;
      if (ctx.res === 'W' && ctx.gf - ctx.ga >= 3) qs.push(Q(ctx.gf + '-' + ctx.ga + ' 대승입니다. 우승 후보라고 해도 될까요?', [['humble', '아직 갈 길이 멉니다'], ['bold', '우리를 막을 팀은 없습니다'], ['dodge', '우승 얘기는 아직 이릅니다'], ['joke', '후보요? 투표는 언제 하나요?']]));
      qs.push(ctx.res === 'W' ? Q('오늘 승리 소감은?', [['humble', '선수들이 잘해 줬습니다. 저는 한 게 없어요'], ['bold', '우리가 더 강한 팀이라는 걸 보여 줬죠'], ['provoke', '상대가 생각보다 약하더군요'], ['joke', '오늘 저녁은 제가 쏩니다']])
        : ctx.res === 'L' ? Q('오늘 패배의 원인은?', [['humble', '제 전술 실수입니다'], ['bold', '내용은 우리가 더 좋았습니다'], ['provoke', '심판 판정이 경기를 망쳤죠'], ['dodge', '영상 다시 보고 말씀드리겠습니다']])
          : Q('무승부, 만족하시나요?', [['humble', '승점 1점도 소중합니다'], ['bold', '이겨야 할 경기를 놓쳤습니다'], ['provoke', '상대가 골문 앞에 버스를 세워 놨더군요'], ['joke', '사이좋게 1점씩 나눠 가졌죠']]));
      if (worst && worst.r < 6.5 && ctx.res !== 'W') qs.push(Q(lastName(worst.n) + '의 부진(평점 ' + num(worst.r, 1) + '), 계속 기회를 줄 건가요?', [['humble', '제가 더 도와야 합니다. 믿습니다'], ['bold', '그는 곧 증명할 겁니다'], ['provoke', '나아지지 않으면 벤치입니다'], ['joke', '오늘은 잔디 탓으로 하죠']]));
      if (best) qs.push(Q(lastName(best.n) + '의 활약(평점 ' + num(best.r, 1) + ') 어떻게 보셨나요?', [['humble', '팀 전체가 만든 활약입니다'], ['bold', '월드클래스입니다. 더 말이 필요한가요?'], ['provoke', '대표팀 감독님, 보고 계십니까?'], ['joke', '오늘 MOM 트로피는 제 책상에 두겠습니다']]));
      var sd2 = seedOf((ctx.id || '') + 'post'), extra2 = [
        Q('오늘 전술 변화가 눈에 띄었습니다. 의도는?', [['humble', '선수들이 잘 이해해 준 덕입니다'], ['bold', '준비한 대로 됐습니다'], ['dodge', '전술 얘기는 비밀입니다'], ['joke', '사실 즉흥이었습니다']]),
        Q('교체 타이밍에 대한 지적이 있습니다.', [['humble', '돌아보면 더 빨랐어야 했습니다'], ['bold', '제 판단을 믿습니다'], ['provoke', '기자님이 한번 벤치에 앉아 보시죠'], ['joke', '시계가 고장 났었습니다']]),
        Q('다음 경기까지 일정이 빡빡합니다. 로테이션은?', [['humble', '선수 몸 상태를 먼저 보겠습니다'], ['bold', '우리 스쿼드는 충분히 두껍습니다'], ['dodge', '그건 그때 가서 정하겠습니다'], ['joke', '저부터 좀 쉬고 싶네요']]),
        Q('오늘 경기장을 찾은 팬들에게 한마디?', [['humble', '끝까지 응원해 주셔서 감사합니다'], ['bold', '다음엔 더 큰 걸 보여 드리겠습니다'], ['joke', '집에 조심히 들어가세요. 내일 출근하셔야죠'], ['dodge', '드릴 말씀이 없습니다']])
      ];
      if (ctx.res === 'L') extra2.push(Q('선수들에게 라커룸에서 뭐라고 하셨나요?', [['humble', '고개 들라고 했습니다. 책임은 제가 집니다'], ['bold', '이게 우리 실력이 아니라고 했습니다'], ['provoke', '몇몇은 유니폼의 무게를 알아야 한다고 했습니다'], ['dodge', '그건 우리끼리의 이야기입니다']]));
      if (ctx.res === 'W' && ctx.ga === 0) extra2.push(Q('무실점 승리입니다. 수비진을 평가한다면?', [['humble', '11명 전원이 함께 막았습니다'], ['bold', '리그 최고의 수비입니다'], ['provoke', '상대 공격수가 누구였죠? 못 봤는데요'], ['joke', '골키퍼가 심심했다고 불평하더군요']]));
      if (ctx.gf + ctx.ga >= 5) extra2.push(Q('골이 많이 나온 경기였습니다. 심장은 괜찮으신가요?', [['humble', '수비는 반성해야 합니다'], ['bold', '팬들은 즐거우셨을 겁니다'], ['joke', '수명이 3년쯤 줄었습니다'], ['dodge', '내용은 분석해 보겠습니다']]));
      qs.push(extra2[sd2 % extra2.length]);
      if (qs.length > 3) qs.splice(1, qs.length - 3);
    }
    return qs.slice(0, 3);
  }
  var PRESS_FX = { pre: { humble: 1, bold: 2, provoke: 2, dodge: -1, joke: 1 }, W: { humble: 1, bold: 2, provoke: 0, dodge: -1, joke: 2 }, L: { humble: 2, bold: -1, provoke: -2, dodge: -2, joke: -3 }, D: { humble: 1, bold: 0, provoke: -1, dodge: -1, joke: 0 } };
  function pressHead(e, tone) {
    var o = e.opp;
    if (e.kind === 'pre') return { humble: '감독 "' + o + ' 존중한다… 한 경기씩"', bold: '감독 "' + o + '전, 반드시 이긴다" 필승 선언', provoke: '"' + o + '? 걱정 안 된다" 감독 도발에 상대 팬들 발끈', dodge: '감독, 민감한 질문엔 "노코멘트"', joke: '"각오요? 점심부터…" 경기 앞둔 감독의 여유' }[tone];
    if (e.res === 'L') return { humble: '감독 "제 책임" 패배 인정… 팬들 "그래도 믿는다"', bold: '감독 "내용은 우리가 앞섰다" 패배에도 당당', provoke: '감독 "심판이 경기 망쳤다" 판정 불만 폭발', dodge: '패배 뒤 짧은 인터뷰… 감독 "영상 보고 말하겠다"', joke: '지고도 농담? 감독 인터뷰에 팬들 술렁' }[tone];
    if (e.res === 'W') return { humble: '감독 "선수들 덕분" 승리 공 돌려', bold: '감독 "우리가 더 강하다" 자신감 폭발', provoke: '감독 "상대가 약하더라" 승리 뒤 독설', dodge: '승리에도 말 아낀 감독', joke: '감독 "오늘 저녁은 내가 쏜다" 라커룸 축제' }[tone];
    return { humble: '감독 "승점 1점도 소중하다"', bold: '감독 "이겨야 할 경기 놓쳤다" 아쉬움', provoke: '감독 "상대가 버스 세웠다" 수비 축구 저격', dodge: '무승부 뒤 말 아낀 감독', joke: '감독 "사이좋게 1점씩" 여유' }[tone];
  }
  var PRESS_REACT = {
    humble: ['이런 감독이 진짜 리더지', '겸손한 건 좋은데 가끔은 좀 세게 말해 줘요', '말보다 결과로 보여 주는 스타일 👍'],
    bold: ['이 자신감 사랑한다 🔥', '말했으면 책임져야 합니다 ㅋㅋ', '캡처해 둠. 지면 박제'],
    provoke: ['와 이건 선 넘었다 ㅋㅋㅋ 근데 시원함', '상대 팬들 댓글창 불났다', '이러고 지면 어쩌려고…'],
    dodge: ['또 노코멘트… 기자들 한숨', '노련하다고 해야 하나', '할 말은 해 주세요 감독님'],
    joke: ['아 감독님 예능 나가세요 ㅋㅋㅋ', '분위기 메이커 인정', '농담할 때가 아닌데…']
  };
  function pressTick(d) {
    var club = d.club, sea = d.season || ''; if (!club) return;
    var P = pressAll(d), changed = false, list = P.list, has = {}; list.forEach(function (e) { has[e.id] = e; });
    var g0 = perfAll(d).games[0];
    if (g0 && !g0.multi) {
      var id = 'post|' + club + '|' + g0.id;
      if (!has[id] && perfAll(d).games.length > 1) {
        var ps = g0.ps.filter(function (x) { return x.r && x.m >= 45; }).sort(function (a, b) { return b.r - a.r; });
        var e = { id: id, kind: 'post', club: club, sea: sea, date: g0.date, opp: g0.opp, home: g0.home, res: g0.res, gf: g0.gf, ga: g0.ga };
        e.qs = pressQs(d, 'post', { id: g0.id, res: g0.res, gf: g0.gf, ga: g0.ga, best: ps[0], worst: ps.length > 3 ? ps[ps.length - 1] : null });
        list.push(e); changed = true;
      }
    }
    var nx = (d.next || [])[0];
    if (nx && nx.date && d.gameDate) {
      var days = (Date.parse(nx.date) - Date.parse(d.gameDate)) / 864e5, pid = 'pre|' + club + '|' + nx.date + '|' + nx.opp;
      if (days >= 0 && days <= 3 && !has[pid]) {
        var pe = { id: pid, kind: 'pre', club: club, sea: sea, date: nx.date, opp: nx.opp, home: nx.home, gid: nx.date + '|' + nx.opp, qs: pressQs(d, 'pre', { opp: nx.opp, home: nx.home, date: nx.date }) };
        var star0 = (d.squad || []).slice().sort(function (a0, b0) { return (b0.goals || 0) - (a0.goals || 0); })[0];
        if (star0 && pe.qs.some(function (q) { return q.q.indexOf(lastName(star0.name)) === 0; })) pe.star = cleanName(star0.name);
        list.push(pe); changed = true;
      }
    }
    // Only the newest of each kind stays open.
    ['pre', 'post'].forEach(function (k) { var open = list.filter(function (e) { return e.kind === k && !e.done && !e.closed && e.club === club; }); open.slice(0, -1).forEach(function (e) { e.closed = 1; changed = true; }); });
    // What was said before the match is judged by the result.
    perfAll(d).games.forEach(function (g) {
      list.forEach(function (e) {
        if (e.kind !== 'pre' || !e.done || e.verdict || e.gid !== g.id || !/bold|provoke/.test(e.tone)) return;
        var fx = e.tone === 'provoke' ? { W: [4, '🔮 도발 적중! 말한 대로 이겼다'], L: [-5, '🌪️ 역풍! 큰소리치더니 패배'], D: [-1, '😶 도발했지만 무승부… 애매'] } : { W: [2, '✅ 필승 약속을 지켰다'], L: [-3, '📉 필승 선언, 공약 실패'], D: [0, '😐 이기겠다더니 무승부'] };
        var v = fx[g.res] || fx.D; e.verdict = v[1]; e.vmood = v[0]; e.vres = g.gf + '-' + g.ga; changed = true;
        if (e.tone === 'provoke' && g.res === 'W') P.st.hit = (P.st.hit || 0) + 1;
        if (e.tone === 'provoke' && g.res === 'L') P.st.back = (P.st.back || 0) + 1;
        toast(g.res === 'W' ? '🔮' : g.res === 'L' ? '🌪️' : '😶', v[1], '기자회견: "' + e.head + '" → 결과 ' + g.gf + '-' + g.ga, 'club');
      });
    });
    if (list.length > 120) P.list = list.slice(-120);
    if (changed) saveJson(pressKey(d), P);
  }
  function pressAnswer(d, id, qi, oi) {
    var P = pressAll(d), e = P.list.filter(function (x) { return x.id === id; })[0]; if (!e || e.done || e.closed) return null;
    var q = e.qs[qi]; if (!q || q.pick >= 0) return e; q.pick = oi;
    if (e.qs.every(function (x) { return x.pick >= 0; })) {
      var tones = e.qs.map(function (x) { return x.o[x.pick].tone; }), fxT = PRESS_FX[e.kind === 'pre' ? 'pre' : e.res] || PRESS_FX.D;
      var pri = ['provoke', 'bold', 'joke', 'dodge', 'humble'], main = pri.filter(function (t) { return tones.indexOf(t) >= 0; })[0];
      e.tone = main; e.mood = tones.reduce(function (t, x) { return t + (fxT[x] || 0); }, 0); e.head = pressHead(e, main);
      var rx = PRESS_REACT[main], sd = seedOf(e.id); e.react = [rx[sd % 3], rx[(sd + 1) % 3]];
      if (main === 'provoke') e.react.push(e.opp + ' 주장: "말은 쉽다. 경기장에서 보자"');
      e.done = 1; P.st.n++; tones.forEach(function (t) { P.st.t[t] = (P.st.t[t] || 0) + 1; });
    }
    saveJson(pressKey(d), P);
    return e;
  }
  function pressMoodAdj(d) { try { var t = 0; pressAll(d).list.filter(function (e) { return e.club === d.club && e.done; }).slice(-8).forEach(function (e) { t += (e.mood || 0) + (e.vmood || 0); }); return Math.max(-15, Math.min(15, t)); } catch (e) { return 0; } }
  function pressBlock(e) {
    var head = '<div class="pc-head"><span class="pc-kind ' + e.kind + '">' + (e.kind === 'pre' ? '🎙️ 경기 전 기자회견' : '🎤 경기 후 기자회견') + '</span><b>' + (e.home ? '홈 ' : '원정 ') + esc(e.opp) + (e.kind === 'post' ? ' ' + e.gf + '-' + e.ga : ' · ' + esc(ymd(e.date))) + '</b></div>';
    if (!e.done && !e.closed) {
      return head + e.qs.map(function (q, qi) {
        return '<div class="pc-q"><p><i>기자</i>' + esc(q.q) + '</p>' + (q.pick >= 0 ? '<div class="pc-ans">' + TONES[q.o[q.pick].tone][0] + ' "' + esc(q.o[q.pick].t) + '"</div>' : '<div class="pc-opts">' + q.o.map(function (o, oi) { return '<button type="button" data-prpick="' + esc(e.id) + '|' + qi + '|' + oi + '"><span>' + TONES[o.tone][0] + ' ' + TONES[o.tone][1] + '</span>' + esc(o.t) + '</button>'; }).join('') + '</div>') + '</div>';
      }).join('');
    }
    if (!e.done) return head + '<p class="pc-miss">기자회견을 건너뛰었어요.</p>';
    return head + '<div class="pc-news"><small>📰 다음 날 헤드라인</small><b>' + esc(e.head) + '</b></div><div class="pc-react">' + (e.react || []).map(function (r) { return '<span>💬 ' + esc(r) + '</span>'; }).join('') + '</div>'
      + '<p class="pc-fx">팬 민심 <b class="' + ((e.mood || 0) >= 0 ? 'up' : 'down') + '">' + ((e.mood || 0) >= 0 ? '+' : '') + (e.mood || 0) + '</b>' + (e.verdict ? ' · ' + esc(e.verdict) + ' (' + e.vres + ', ' + (e.vmood >= 0 ? '+' : '') + e.vmood + ')' : e.kind === 'pre' && /bold|provoke/.test(e.tone) ? ' · 경기 결과에 따라 평가가 달라져요' : '') + '</p>';
  }
  function pressNowCard(d) {
    var e = pressAll(d).list.filter(function (x) { return x.club === d.club && ((!x.done && !x.closed) || (state.pcJust && state.pcJust[x.id])); }).slice(-1)[0]; if (!e) return '';
    return '<div class="card pc-card"><h3>🎙️ 기자회견이 열렸어요<small>답에 따라 팬 민심과 다음 날 기사가 달라져요</small><button type="button" class="srv-more" data-go="club">클럽하우스 →</button></h3><div class="pc-block" data-prid="' + esc(e.id) + '">' + pressBlock(e) + '</div></div>';
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('[data-prpick]') : null; if (!b || !state.data) return;
    var p = b.getAttribute('data-prpick').split('|'), oi = +p.pop(), qi = +p.pop(), id = p.join('|');
    var e = pressAnswer(state.data, id, qi, oi); if (!e) return;
    var blk = b.closest('.pc-block'); if (blk) blk.innerHTML = pressBlock(e);
    if (e.done) { state.pcJust = state.pcJust || {}; state.pcJust[e.id] = 1; }
    if (e.done) playTone(e.mood >= 0 ? 'up' : 'draw');
    clearTimeout(state.pcRedraw); state.pcRedraw = setTimeout(function () { try { renderClub(state.data); } catch (er) { } }, 1500);
  });

  // The clubhouse: team of the week, press room, shirt numbers.
  function renderClub(d) {
    var v = $('view-club'); if (!v) return;
    var tab = state.chTab || 'totw', html = '<div class="seg cd-tabs">' + [['totw', '📰 이주의 팀'], ['press', '🎙️ 기자회견'], ['shirts', '👕 등번호 계보']].map(function (x) { return '<button type="button" data-chtab="' + x[0] + '" class="' + (tab === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
    if (tab === 'totw') html += totwHtml(d);
    else if (tab === 'press') html += pressHtml(d);
    else html += shirtsHtml(d);
    setView(v, html);
  }
  function totwHtml(d) {
    var W = weeksAll(d); if (!W.length) return '<div class="card"><p class="empty">경기가 끝날 때마다 경기 기록이 쌓이고, 한 주가 지나면 이주의 팀이 발표돼요.</p></div>';
    var sel = W.filter(function (w) { return w.wk === state.chWeek; })[0] || W.filter(function (w) { return w.done; })[0] || W[0];
    var pick = '<select class="tw-week" data-chweek="1">' + W.slice(0, 20).map(function (w) { return '<option value="' + w.wk + '"' + (w === sel ? ' selected' : '') + '>' + w.label + (w.done ? '' : ' (진행 중)') + ' · ' + w.games.length + '경기</option>'; }).join('') + '</select>';
    var mkPitch = function (xi, star, cls) { var rows = xiLayout(xi, function (x) { return x; }); return '<div class="sr-pitch srv-pitch tw-pitch' + (cls || '') + '"><i class="pl-half"></i><i class="pl-circle"></i>' + rows.map(function (row) {
      return '<div class="sr-row xy' + (row.merged ? ' stagger' : '') + '">' + row.map(function (c) { var x = c.it, dp = c.deep ? ' deep' : ''; return x.p ? '<div class="sr-pl' + dp + (star && x.p.n === star.n ? ' star' : '') + '"' + xiStyle(c) + ' data-pid="' + esc(x.p.n) + '">' + faceHtml(x.p.id, x.p.n, 'face sm') + '<b>' + esc(lastName(x.p.n)) + '</b><small>' + esc(x.pos) + ' · ' + rtText(x.p.r) + '</small></div>' : '<div class="sr-pl empty' + dp + '"' + xiStyle(c) + '><b>–</b><small>' + esc(x.pos) + '</small></div>'; }).join('') + '</div>';
    }).join('') + '</div>';
    }, pitch = mkPitch(sel.xi, sel.potw, '');
    // The month's best XI: everyone's games in the month of the chosen week, pooled (two games needed once the month has four).
    var mon = (sel.games[0] && sel.games[0].date || sel.wk).slice(0, 7), mGames = perfAll(d).games.filter(function (g) { return !g.multi && g.date && g.date.slice(0, 7) === mon; }), mAgg = {}, sqN = {};
    (d.squad || []).forEach(function (p) { sqN[cleanName(p.name)] = p; });
    mGames.forEach(function (g) { g.ps.forEach(function (x) { if (!x.r || x.m < 30) return; var q = mAgg[x.n] = mAgg[x.n] || { n: x.n, id: x.id, pos: (sqN[x.n] && posName(sqN[x.n].pos)) || x.pos, k: x.k, rs: 0, c: 0, g: 0, a: 0 }; q.rs += x.r; q.c++; q.g += x.g; q.a += x.a; }); });
    var need = mGames.length >= 4 ? 2 : 1, mPool = Object.keys(mAgg).map(function (n) { var q = mAgg[n]; q.r = Math.round(q.rs / q.c * 100) / 100; return q; }).filter(function (q) { return q.c >= need; });
    var mXi = xiFromPool(d, mPool), mStar = mPool.slice().sort(function (x, y) { return (y.r + y.c * 0.05) - (x.r + x.c * 0.05); })[0], mIn = mXi.xi.filter(function (x) { return x.p; });
    var monthCard = '<div class="srv-c tw-monthc"><h3 class="srv-h">🗓️ ' + (+mon.slice(5, 7)) + '월의 베스트 XI<small>' + mGames.length + '경기' + (need > 1 ? ' · 2경기 이상 뛴 선수' : '') + (mIn.length ? ' · 평균 ' + num(mIn.reduce(function (t0, x) { return t0 + x.p.r; }, 0) / mIn.length, 2) : '') + '</small></h3>'
      + '<div class="tw-mbar">' + (mStar ? '🌟 이달 최고 <b>' + esc(lastName(mStar.n)) + '</b> · 평균 ' + num(mStar.r, 2) : '이달의 기록') + '</div>'
      + (mIn.length >= 8 ? mkPitch(mXi.xi, mStar, '') + (mStar ? '<p class="srv-note">🌟 이달 최고 <b>' + esc(mStar.n) + '</b> · ' + mStar.c + '경기 평균 ' + num(mStar.r, 2) + ' · ' + mStar.g + '골 ' + mStar.a + '도움</p>' : '') : '<p class="empty">이 달 경기 기록이 조금 더 쌓이면 나와요.</p>') + '</div>';
    var aw = function (ic, t, p, val, cls) { return p ? '<div class="srv-aw ' + (cls || '') + '" data-pid="' + esc(p.n) + '"><i>' + ic + '</i>' + faceHtml(p.id, p.n, 'face') + '<span><small>' + t + '</small><b>' + esc(p.n) + '</b><em>' + p.c + '경기 · ' + p.g + '골 ' + p.a + '도움</em></span><strong>' + val + '</strong></div>' : ''; };
    var res = sel.games.map(function (g) { return '<span class="twk-g ' + g.res + '">' + (g.home ? '🏠' : '✈️') + ' ' + esc(g.opp) + ' <b>' + g.gf + '-' + g.ga + '</b></span>'; }).join('');
    var line = sel.w + '승 ' + sel.dr + '무 ' + sel.l + '패 · ' + sel.gf + '득점 ' + sel.ga + '실점' + (sel.cs ? ' · 무실점 ' + sel.cs + '경기' : '');
    var cnt = {}, sea = d.season; W.filter(function (w) { return w.done; }).forEach(function (w) { w.xi.forEach(function (x) { if (x.p) cnt[x.p.n] = (cnt[x.p.n] || 0) + 1; }); });
    var top = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; }).slice(0, 5), byN = {}; (d.squad || []).forEach(function (p) { byN[cleanName(p.name)] = p; });
    var doneN = W.filter(function (w) { return w.done; }).length, maxMin = Math.max.apply(null, (d.squad || []).map(function (p) { return p.minutes || 0; }).concat([1]));
    var never = doneN >= 3 ? (d.squad || []).filter(function (p) { return (p.minutes || 0) / maxMin >= 0.45 && !cnt[cleanName(p.name)]; }).sort(function (x, y) { return (y.minutes || 0) - (x.minutes || 0); }).slice(0, 5) : [];
    var neverHtml = '<h3 class="srv-h tw-nv">🫥 아직 한 번도 못 뽑힌 주전<small>많이 뛰는데 이주의 팀 0회</small></h3>' + (doneN < 3 ? '<p class="empty">세 주쯤 지나면 집계돼요.</p>' : never.length ? '<div class="fv-rank">' + never.map(function (p) { return '<div data-pid="' + esc(p.name) + '"><i>–</i>' + faceHtml(p.id, p.name, 'face', 'me') + '<span><b>' + esc(cleanName(p.name)) + '</b><small>' + esc(posName(p.pos) || '') + ' · ' + num(p.minutes || 0) + '분' + (p.rating ? ' · 평점 ' + num(p.rating, 2) : '') + '</small></span><strong>0회</strong></div>'; }).join('') + '</div><p class="srv-note">꾸준히 뛰지만 눈에 띄는 주가 없었어요. 역할을 바꿔 보거나 경쟁자를 붙여 볼 만해요.</p>' : '<p class="empty">주전 모두가 한 번씩은 뽑혔어요 👍</p>');
    // Below the three columns: a rating heatmap, selection streaks and the week's records.
    var extra = '', heatCard = '';
    try {
      var hg = perfAll(d).games.filter(function (g) { return !g.multi && g.date; }).slice(0, 10).reverse(), hp = {};
      hg.forEach(function (g, gi) { g.ps.forEach(function (x) { var q = hp[x.n] = hp[x.n] || { n: x.n, id: x.id, m: 0, rs: 0, c: 0, cells: {} }; q.m += x.m || 0; if (x.r) { q.rs += x.r; q.c++; q.cells[gi] = x; } }); });
      var hrows = Object.keys(hp).map(function (n) { return hp[n]; }).filter(function (q) { return q.c >= 1; }).sort(function (x, y) { return y.m - x.m; }).slice(0, 16);
      var compShort = function (c) { c = c || ''; return /챔피언스|Champions/i.test(c) ? 'UCL' : /유로파|Europa/i.test(c) ? 'UEL' : /컨퍼런스|Conference/i.test(c) ? 'UECL' : /FA\s*컵|FA Cup/i.test(c) ? 'FA컵' : /EFL|리그\s*컵|Carabao|카라바오/i.test(c) ? '리그컵' : /컵|Cup|Pokal|Copa|Coupe|Coppa/i.test(c) ? '컵' : /친선|Friendly/i.test(c) ? '친선' : '리그'; };
      var hpos = function (q) { var c = {}, o = []; Object.keys(q.cells).forEach(function (k) { var ps = posName(q.cells[k].pos) || ''; if (!ps) return; if (!c[ps]) o.push(ps); c[ps] = (c[ps] || 0) + 1; }); if (!o.length) { var sp = posName((sqN[q.n] || {}).pos) || ''; return sp; } o.sort(function (a2, b2) { return c[b2] - c[a2]; }); return o.slice(0, 2).join('·'); };
      var heat = hg.length >= 2 && hrows.length ? '<div class="tw-heat" style="grid-template-columns:minmax(138px,1.5fr) repeat(' + hg.length + ',minmax(52px,1fr)) 58px"><span class="hh"></span>' + hg.map(function (g) { var lg = g.logo != null ? g.logo : logoByTeam(d, g.opp), cs = compShort(g.comp); return '<span class="hh h' + g.res + '" title="' + esc(md(g.date) + ' ' + (g.home ? '홈 ' : '원정 ') + g.opp + ' ' + g.gf + '-' + g.ga + (g.comp ? ' · ' + g.comp : '')) + '">' + (lg != null ? '<img src="/img/club/' + lg + '" alt="" onerror="this.remove()">' : '') + '<b>' + esc(md(g.date)) + '</b><small>' + g.gf + '-' + g.ga + '</small><u class="' + (cs === '리그' ? 'lg' : 'cup') + '">' + cs + '</u></span>'; }).join('') + '<span class="hh">평균</span>'
        + hrows.map(function (q) { var avg = q.rs / q.c; return '<b class="hn" data-pid="' + esc((sqN[q.n] || {}).name || q.n) + '" title="' + esc(q.n + (hpos(q) ? ' · 뛴 자리: ' + hpos(q) : '')) + '"><span>' + esc(lastName(q.n)) + '</span>' + (hpos(q) ? '<small>' + esc(hpos(q)) + '</small>' : '') + '</b>' + hg.map(function (g, gi) { var x = q.cells[gi]; return x ? '<i class="' + rtClass(x.r) + '" title="' + esc(q.n + ' · ' + g.opp + ' · ' + num(x.r, 2) + (x.g ? ' · ' + x.g + '골' : '') + (x.a ? ' · ' + x.a + '도움' : '')) + '">' + num(x.r, hg.length <= 6 ? 2 : 1) + (x.g ? '<u>⚽</u>' : '') + '</i>' : '<i class="no">·</i>'; }).join('') + '<em class="rtt ' + rtClass(avg) + '">' + num(avg, 2) + '</em>'; }).join('') + '</div><p class="rt-key">최근 ' + hg.length + '경기(최대 10경기) · 왼쪽이 오래된 경기 · 위: 상대 · 날짜 · 스코어 · 대회 · 이름 옆: 그 경기들에서 뛴 자리 · 칸 색은 평점 · ⚽ 골 넣은 경기 · 점은 결장</p>'
        : '<p class="empty">경기가 두 번 이상 쌓이면 선수별 평점이 색으로 나와요.</p>';
      var doneW = W.filter(function (w) { return w.done; }), stk = {};
      doneW.forEach(function (w, wi) { w.xi.forEach(function (x) { if (!x.p) return; var q = stk[x.p.n] = stk[x.p.n] || { n: x.p.n, id: x.p.id, run: 0, alive: true, tot: 0 }; q.tot++; }); Object.keys(stk).forEach(function (n) { var q = stk[n]; if (!q.alive) return; if (w.xi.some(function (x) { return x.p && x.p.n === n; })) q.run++; else if (wi < doneW.length) q.alive = q.run === 0 && wi === 0 ? false : false; }); });
      // A run counts only from the most recent finished week backwards.
      Object.keys(stk).forEach(function (n) { var q = stk[n], r0 = 0; for (var wi = 0; wi < doneW.length; wi++) { if (doneW[wi].xi.some(function (x) { return x.p && x.p.n === n; })) r0++; else break; } q.run = r0; });
      var runs = Object.keys(stk).map(function (n) { return stk[n]; }).filter(function (q) { return q.run >= 2; }).sort(function (x, y) { return y.run - x.run || y.tot - x.tot; }).slice(0, 5);
      var potwN = {}; doneW.forEach(function (w) { if (w.potw) potwN[w.potw.n] = (potwN[w.potw.n] || 0) + 1; });
      var potwTop = Object.keys(potwN).sort(function (x, y) { return potwN[y] - potwN[x]; })[0];
      var streak = '<div class="tw-lines">' + (runs.length ? runs.map(function (q) { return '<div data-pid="' + esc((sqN[q.n] || {}).name || q.n) + '"><i>🔥</i><span><b>' + esc(q.n) + '</b> ' + q.run + '주 연속 선정</span><em>시즌 ' + q.tot + '회</em></div>'; }).join('') : '<p class="empty">2주 연속으로 뽑힌 선수가 생기면 여기에 나와요.</p>')
        + (potwTop && potwN[potwTop] >= 2 ? '<div><i>🌟</i><span><b>' + esc(potwTop) + '</b> 이주의 선수 최다</span><em>' + potwN[potwTop] + '회</em></div>' : '') + '</div>';
      var allG = perfAll(d).games.filter(function (g) { return !g.multi; }), best = function (games, f) { var top = null; games.forEach(function (g) { g.ps.forEach(function (x) { var v = f(x); if (v && (!top || v > top.v)) top = { v: v, x: x, g: g }; }); }); return top; };
      var wR = best(sel.games, function (x) { return x.r; }), sR = best(allG, function (x) { return x.r; }), wG = best(sel.games, function (x) { return x.g; }), sG = best(allG, function (x) { return x.g; });
      var bigW = sel.games.slice().sort(function (x, y) { return (y.gf - y.ga) - (x.gf - x.ga); })[0], recs = [];
      if (wR) recs.push(['📈', '최고 평점', esc(lastName(wR.x.n)) + ' ' + num(wR.v, 2) + ' · ' + esc(wR.g.opp) + '전', sR && wR.v >= sR.v ? '시즌 최고!' : sR ? '시즌 최고 ' + num(sR.v, 2) : '']);
      if (wG && wG.v >= 1) recs.push(['⚽', '한 경기 최다 골', esc(lastName(wG.x.n)) + ' ' + wG.v + '골 · ' + esc(wG.g.opp) + '전', sG && wG.v >= sG.v && wG.v >= 2 ? '시즌 최다 타이' : '']);
      if (bigW && bigW.gf > bigW.ga) recs.push(['💥', '가장 큰 승리', esc(bigW.opp) + ' ' + bigW.gf + '-' + bigW.ga, bigW.gf - bigW.ga >= 3 ? '대승' : '']);
      recs.push(['🥅', '이번 주 골', sel.gf + '득점 ' + sel.ga + '실점', sel.cs ? '무실점 ' + sel.cs + '경기' : '']);
      var recHtml = '<div class="tw-lines">' + recs.map(function (r) { return '<div><i>' + r[0] + '</i><span><b>' + r[1] + '</b> ' + r[2] + '</span><em>' + r[3] + '</em></div>'; }).join('') + '</div>';
      heatCard = '<div class="srv-c tw-heatc"><h3 class="srv-h">🌡️ 평점 히트맵<small>누가 꾸준하고 누가 들쭉날쭉한지</small></h3>' + heat + '</div>';
      extra = '<div class="srv-c"><h3 class="srv-h">🔥 연속 기록<small>이주의 팀에 계속 뽑히는 선수</small></h3>' + streak + '</div><div class="srv-c"><h3 class="srv-h">📌 ' + sel.label + ' 기록실<small>이 주에 나온 기록</small></h3>' + recHtml + '</div>';
    } catch (e) { extra = ''; heatCard = ''; }
    return '<div class="srv-grid1 tw-grid"><div class="srv-c">' + '<h3 class="srv-h">📰 ' + sel.label + ' 이주의 팀<small>' + esc(sel.formation || '') + ' · 평균 평점 ' + num(sel.avg, 2) + (sel.done ? '' : ' · 주가 끝나면 확정') + '</small></h3>' + pick + pitch + '<div class="tw-res">' + res + '</div><p class="srv-note">' + line + '</p></div>'
      + monthCard
      + '<div class="tw-side">' + '<div class="srv-c srv-aws"><h3 class="srv-h">🏅 이번 주의 주인공들</h3>' + aw('🌟', '이주의 선수', sel.potw, sel.potw ? rtChip(sel.potw.r) : '', 'mvp') + aw('⚽', '이주의 골잡이', sel.scorer, sel.scorer ? sel.scorer.g + '골' : '') + aw('🎯', '이주의 도우미', sel.maker, sel.maker ? sel.maker.a + '도움' : '') + aw('🧱', '이주의 벽', sel.wall, sel.wall ? rtChip(sel.wall.r) : '') + aw('🫠', '이주의 실망 (ㅋㅋ)', sel.flop, sel.flop ? rtChip(sel.flop.r) : '', 'bad') + '</div>' + '<div class="srv-c"><h3 class="srv-h">📚 이주의 팀 단골<small>' + esc(sea || '') + ' · 5번 뽑히면 특별 카드</small></h3>' + (top.length ? '<div class="fv-rank">' + top.map(function (n, i) { var p = byN[n] || {}; return '<div data-pid="' + esc(p.name || n) + '"><i>' + (i === 0 ? '👑' : i + 1) + '</i>' + faceHtml(p.id, n, 'face') + '<span><b>' + esc(n) + '</b><small>' + esc(posName(p.pos) || '') + '</small></span><strong>' + cnt[n] + '회</strong></div>'; }).join('') + '</div>' : '<p class="empty">한 주가 끝나면 집계돼요.</p>') + neverHtml + '</div>' + extra + '</div>' + heatCard + '</div>';
  }
  function pressHtml(d) {
    var P = pressAll(d), mine = P.list.filter(function (e) { return e.club === d.club; }), open = mine.filter(function (e) { return (!e.done && !e.closed) || (state.pcJust && state.pcJust[e.id]); }), done = mine.filter(function (e) { return e.done; }).reverse();
    var t = P.st.t || {}, tot = Object.keys(t).reduce(function (s0, k) { return s0 + t[k]; }, 0), main = Object.keys(t).sort(function (a, b) { return t[b] - t[a]; })[0];
    var html = '<div class="kpis">' + kpi('기자회견', num(P.st.n || 0) + '<small style="font-size:14px;color:var(--muted)">회</small>', '답한 기자회견') + kpi('감독 스타일', main ? TONES[main][0] + ' ' + TONES[main][2] : '–', main ? TONES[main][1] + ' 답변 ' + Math.round(t[main] * 100 / tot) + '%' : '아직 몰라요')
      + kpi('도발 적중', (P.st.hit || 0) + '회', '도발하고 이긴 경기') + kpi('역풍', (P.st.back || 0) + '회', '도발하고 진 경기') + kpi('인터뷰 효과', (pressMoodAdj(d) >= 0 ? '+' : '') + pressMoodAdj(d), '최근 8번 · 팬 민심에 반영') + '</div>';
    html += '<div class="card"><h3>🎙️ 지금 열린 기자회견<small>경기 3일 전부터 경기 전 회견, 경기가 끝나면 경기 후 회견이 열려요</small></h3>' + (open.length ? '<div class="pc-list">' + open.map(function (e) { return '<div class="pc-block" data-prid="' + esc(e.id) + '">' + pressBlock(e) + '</div>'; }).join('') + '</div>' : '<p class="empty">지금은 열린 기자회견이 없어요.</p>') + '</div>';
    html += '<div class="cols"><div class="card"><h3>📊 나의 인터뷰 스타일</h3>' + Object.keys(TONES).map(function (k) { var c = t[k] || 0, pc = tot ? Math.round(c * 100 / tot) : 0; return '<div class="fv-bar"><span>' + TONES[k][0] + ' ' + TONES[k][1] + '</span><div><i style="width:' + pc + '%"></i></div><b>' + pc + '%</b><em>' + c + '번</em></div>'; }).join('') + '</div>'
      + '<div class="card"><h3>🗞️ 지난 회견 헤드라인<small>최근 ' + Math.min(10, done.length) + '개</small></h3>' + (done.length ? '<div class="fv-hist">' + done.slice(0, 10).map(function (e) { return '<div><span>' + TONES[e.tone][0] + '</span><b>' + esc(e.head) + '</b><small>' + (e.kind === 'pre' ? '경기 전 · ' : '경기 후 · ') + esc(e.opp) + (e.kind === 'post' ? ' ' + e.gf + '-' + e.ga : '') + (e.verdict ? ' · ' + esc(e.verdict) : '') + '</small><em>' + ((e.mood || 0) + (e.vmood || 0) >= 0 ? '📈' : '📉') + '</em></div>'; }).join('') + '</div>' : '<p class="empty">아직 기록이 없어요.</p>') + '</div></div>';
    return html;
  }
  function shirtsHtml(d) {
    var C = (shirtsAll(d).clubs || {})[d.club] || {}, nums = Object.keys(C).map(Number).sort(function (a, b) { return a - b; });
    if (!nums.length) return '<div class="card"><p class="empty">게임에서 등번호를 읽으면 번호마다 계보가 쌓여요.</p></div>';
    var wears = {}; (d.squad || []).forEach(function (p) { if (p.number) wears[cleanName(p.name)] = p.number; });
    var cursed = nums.slice().sort(function (a, b) { return C[b].length - C[a].length; })[0], selN = state.chNum && C[state.chNum] ? state.chNum : (C[10] ? 10 : C[9] ? 9 : nums[0]);
    var tiles = nums.map(function (n) {
      var hs = C[n], cur = hs[hs.length - 1], legend = hs.length > 1 ? hs.slice().sort(function (a, b) { return shGoals(b) - shGoals(a) || shApps(b) - shApps(a); })[0] : null;
      var worn = wears[cur.n] === n;
      return '<button type="button" class="sh-tile' + (n === selN ? ' on' : '') + (worn ? '' : ' vacant') + (n === cursed && C[n].length >= 3 ? ' cursed' : '') + '" data-chnum="' + n + '"><b>' + n + '</b>' + faceHtml(cur.id, cur.n, 'face') + '<span>' + (worn ? esc(lastName(cur.n)) : '주인 없음') + '</span><small>' + (worn ? (hs.length > 1 ? '주인 ' + hs.length + '명' : '첫 주인') : '마지막 ' + esc(lastName(cur.n))) + (legend && (legend !== cur || !worn) && worn ? ' · 전설 ' + esc(lastName(legend.n)) : '') + '</small></button>';
    }).join('');
    var hs = C[selN], top = hs.slice().sort(function (a, b) { return shGoals(b) - shGoals(a) || shApps(b) - shApps(a); })[0];
    var tl = hs.slice().reverse().map(function (h, i) {
      var seas = Object.keys(h.seas || {}).sort(), cur = i === 0, apps = shApps(h), gl = shGoals(h);
      return '<div class="sh-row' + (cur && wears[h.n] === selN ? ' cur' : '') + '" data-pid="' + esc(h.n) + '">' + faceHtml(h.id, h.n, 'face') + '<div><b>' + esc(h.n) + (cur && wears[h.n] === selN ? ' <i>현재</i>' : '') + (h === top && hs.length > 1 ? ' <i class="gold">🏛️ 이 번호의 전설</i>' : '') + (apps < 10 && !cur ? ' <i class="sad">짧은 인연</i>' : '') + '</b><small>' + esc(h.pos || '') + ' · ' + esc(seas[0] || '') + (seas.length > 1 ? ' ~ ' + esc(seas[seas.length - 1]) : '') + (h.moved ? ' · ' + h.moved + '번으로 변경' : '') + '</small></div><span>' + apps + '경기 · ' + gl + '골</span></div>';
    }).join('');
    return '<div class="card"><h3>👕 등번호 계보<small>Yagobi가 지켜본 시즌부터 기록돼요 · 번호를 누르면 역사가 보여요</small></h3><div class="sh-grid">' + tiles + '</div></div>'
      + '<div class="card"><h3>' + selN + '번의 역사' + (NUM_LORE[selN] ? '<small>' + NUM_LORE[selN] + '</small>' : '') + '</h3>' + (C[selN].length >= 3 && selN === cursed ? '<p class="sh-curse">👻 저주받은 번호? 이 번호를 거쳐 간 선수만 ' + C[selN].length + '명이에요.</p>' : '') + '<div class="sh-tl">' + tl + '</div></div>';
  }
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest || !state.data) return; var b;
    if ((b = t.closest('[data-chtab]'))) { state.chTab = b.getAttribute('data-chtab'); renderClub(state.data); return; }
    if ((b = t.closest('[data-chnum]'))) { state.chNum = +b.getAttribute('data-chnum'); renderClub(state.data); return; }
  });
  document.addEventListener('change', function (e) { if (e.target && e.target.getAttribute && e.target.getAttribute('data-chweek') && state.data) { state.chWeek = e.target.value; renderClub(state.data); } });
  function totwNowCard(d) {
    var w = weeksAll(d).filter(function (x) { return x.done; })[0]; if (!w || !w.potw) return '';
    return '<div class="card tw-now"><h3>📰 ' + w.label + ' 이주의 팀<small>' + w.w + '승 ' + w.dr + '무 ' + w.l + '패</small><button type="button" class="srv-more" data-go="club">전체 보기 →</button></h3><div class="srv-aw mvp" data-pid="' + esc(w.potw.n) + '"><i>🌟</i>' + faceHtml(w.potw.id, w.potw.n, 'face') + '<span><small>이주의 선수</small><b>' + esc(w.potw.n) + '</b><em>' + w.potw.c + '경기 · ' + w.potw.g + '골 ' + w.potw.a + '도움</em></span><strong>' + rtChip(w.potw.r) + '</strong></div><div class="tw-names">' + w.xi.filter(function (x) { return x.p; }).map(function (x) { return '<span>' + esc(x.pos) + ' ' + esc(lastName(x.p.n)) + '</span>'; }).join('') + '</div></div>';
  }
  yAch.push(
    { id: 'pc1', name: '첫 기자회견', tier: 'bronze', cat: '기자회견', how: '기자회견에 처음 답하기', test: function (d) { return pressAll(d).st.n >= 1; } },
    { id: 'pc20', name: '입담꾼', tier: 'silver', cat: '기자회견', how: '기자회견 20번', test: function (d) { return pressAll(d).st.n >= 20; } },
    { id: 'pcprophet', name: '예언가 감독', tier: 'gold', cat: '기자회견', how: '경기 전에 도발하고 이기기 3번', test: function (d) { return (pressAll(d).st.hit || 0) >= 3; } },
    { id: 'pcback', name: '역풍', tier: 'bronze', cat: '기자회견 · 웃픈', hidden: true, how: '경기 전에 도발하고 지기', test: function (d) { return (pressAll(d).st.back || 0) >= 1; } },
    { id: 'pcjoke', name: '예능 감독', tier: 'silver', cat: '기자회견', how: '농담으로 10번 답하기', test: function (d) { return ((pressAll(d).st.t || {}).joke || 0) >= 10; } },
    { id: 'twfull', name: '완벽한 한 주', tier: 'gold', cat: '이주의 팀', how: '2경기 이상 치른 주에 이주의 팀 평균 평점 7.5 이상', test: function (d) { return weeksAll(d).some(function (w) { return w.done && w.games.length >= 2 && w.avg >= 7.5; }); } },
    { id: 'twsweep', name: '주간 전승', tier: 'silver', cat: '이주의 팀', how: '한 주에 2경기 이상 모두 승리', test: function (d) { return weeksAll(d).some(function (w) { return w.games.length >= 2 && w.w === w.games.length; }); } },
    { id: 'sh10', name: '새로운 10번', tier: 'silver', cat: '등번호', how: '10번의 주인이 바뀌기', test: function (d) { var c = (shirtsAll(d).clubs || {})[d.club] || {}; return (c[10] || []).length >= 2; } },
    { id: 'shcurse', name: '저주받은 번호', tier: 'bronze', cat: '등번호 · 웃픈', hidden: true, how: '한 번호를 4명 이상이 거쳐 가기', test: function (d) { var c = (shirtsAll(d).clubs || {})[d.club] || {}; return Object.keys(c).some(function (k) { return c[k].length >= 4; }); } }
  );
  // ══ v5.8: recruitment desk — squad check, contracts, value for money, signings ledger, loans ══
  // Everything here comes from our own squad, the transfer list and the academy; hidden values are never read.
  var DK_POS = ['GK', 'RB', 'CB', 'LB', 'CDM', 'CM', 'CAM', 'RW', 'LW', 'ST'];
  var DK_KO = { GK: '골키퍼', RB: '오른쪽 수비', CB: '중앙 수비', LB: '왼쪽 수비', CDM: '수비형 미드필더', CM: '중앙 미드필더', CAM: '공격형 미드필더', RW: '오른쪽 윙', LW: '왼쪽 윙', ST: '공격수' };
  var DK_STAT = { ST: [1, 0], LW: [0, 3], RW: [0, 3], CAM: [2, 3], CM: [2, 5], CDM: [4, 2], CB: [4, 5], LB: [0, 4], RB: [0, 4], GK: [3, 1] };
  function dkPos(raw) { var p = posName(raw) || ''; return { LWB: 'LB', RWB: 'RB', SW: 'CB', DM: 'CDM', LM: 'LW', RM: 'RW', CF: 'ST' }[p] || (DK_POS.indexOf(p) >= 0 ? p : /GK/.test(p) ? 'GK' : 'CM'); }
  function dkMonths(d, iso) { var a = Date.parse(d.gameDate), b = Date.parse(iso); return a && b ? (b - a) / 2629800000 : null; }
  function dkNeeds(d) {
    var need = {}; try { var x = seasonXI(d); if (x) x.xi.forEach(function (s) { var k = dkPos(s.pos); need[k] = (need[k] || 0) + 1; }); } catch (e) { }
    if (!Object.keys(need).length) (d.lineup || []).forEach(function (s) { var k = dkPos(s.pos); need[k] = (need[k] || 0) + 1; });
    return need;
  }
  function dkCheck(d) {
    var sq = (d.squad || []).filter(function (p) { return p.name; }), need = dkNeeds(d), by = {};
    sq.forEach(function (p) { var k = p.keeper ? 'GK' : dkPos(p.pos); (by[k] = by[k] || []).push(p); });
    var rows = DK_POS.filter(function (k) { return need[k] || (by[k] || []).length; }).map(function (k) {
      var list = (by[k] || []).slice().sort(function (a, b) { return (b.minutes || 0) - (a.minutes || 0) || (b.card || 0) - (a.card || 0); }), n = need[k] || 1;
      var st = list.slice(0, n), bk = list.slice(n);
      var rt = st.length ? st.reduce(function (t, p) { return t + (p.rating || 6.5); }, 0) / st.length : 0, age = st.length ? Math.max.apply(null, st.map(function (p) { return p.age || 25; })) : 0;
      var sR = !st.length ? 0 : Math.max(0, Math.min(100, (rt - 6.0) / 1.5 * 100)), okBk = bk.filter(function (p) { return !p.injured && ((p.rating || 0) >= 6.5 || (p.card || 0) >= 60); });
      var sD = st.length < n ? 0 : okBk.length >= n ? 100 : okBk.length ? 65 : bk.length ? 35 : 0, sA = age <= 29 ? 100 : age === 30 ? 80 : age === 31 ? 65 : age === 32 ? 50 : age === 33 ? 35 : 20;
      var score = Math.round(sR * 0.45 + sD * 0.3 + sA * 0.25), why = [];
      if (st.length < n) why.push('주전 자리가 비어 있어요'); if (!bk.length) why.push('백업 없음'); else if (!okBk.length) why.push('믿을 백업 없음');
      if (age >= 32) why.push('주전 ' + age + '세'); if (st.length && rt < 6.7) why.push('주전 평점 ' + num(rt, 2)); if (st.some(function (p) { return p.injured; })) why.push('주전 부상 중');
      return { k: k, need: n, st: st, bk: bk, score: score, lv: score < 50 ? 'bad' : score < 70 ? 'warn' : 'good', why: why, age: age, rt: rt };
    });
    var health = rows.length ? Math.round(rows.reduce(function (t, r) { return t + r.score * r.need; }, 0) / rows.reduce(function (t, r) { return t + r.need; }, 0)) : 0;
    return { rows: rows, health: health, worst: rows.slice().sort(function (a, b) { return a.score - b.score; })[0] };
  }
  // What a signing for this position should look like, in Yagobi's six summary numbers.
  function dkBrief(d, r) {
    var sq = (d.squad || []).filter(function (p) { return p.stats && !!p.keeper === (r.k === 'GK'); }), idx = DK_STAT[r.k] || [0, 1], names = r.k === 'GK' ? statNames.keeper : statNames.field;
    var out = idx.map(function (i) {
      var avg = sq.length ? sq.reduce(function (t, p) { return t + p.stats[i]; }, 0) / sq.length : 65, cur = r.st[0] && r.st[0].stats ? r.st[0].stats[i] : 0;
      return names[i] + ' ' + Math.min(92, Math.round(Math.max(avg + 3, cur + 2))) + ' 이상';
    });
    var wages = (d.squad || []).map(function (p) { return p.wage || 0; }).filter(Boolean).sort(function (a, b) { return a - b; }), med = wages.length ? wages[Math.floor(wages.length * 0.6)] : 0;
    out.unshift(r.age >= 30 ? '25세 이하' : '28세 이하');
    if (med) out.push('주급 £' + num(Math.round(med / 1000)) + 'K 이하');
    return out;
  }
  function dkAlerts(d) {
    var sq = d.squad || [], maxM = Math.max.apply(null, sq.map(function (p) { return p.minutes || 0; }).concat([1])), out = [];
    sq.forEach(function (p) {
      var mo = p.contract ? dkMonths(d, p.contract) : null, key = (p.minutes || 0) >= maxM * 0.4;
      if (mo != null && mo <= 24 && ((p.minutes || 0) >= maxM * 0.25 || (p.card || 0) >= 70)) out.push({ p: p, kind: 'contract', lv: mo <= 6 ? 'bad' : mo <= 12 ? 'warn' : 'wait', tag: mo <= 0 ? '만료' : Math.max(1, Math.round(mo)) + '개월', text: (key ? '주전' : '로테이션') + ' · 평점 ' + num(p.rating || 0, 2) + ' · 계약 ' + ymd(p.contract) + ' 만료' + (mo <= 6 ? ' · 재계약을 서두르세요' : ''), w: mo });
      if ((p.age || 0) >= 31 && key) {
        var grp = p.keeper ? 'G' : cardGroupOf(p.pos), heir = sq.filter(function (q) { return q !== p && (q.age || 99) <= 23 && (q.keeper ? 'G' : cardGroupOf(q.pos)) === grp && dkPos(q.pos) === dkPos(p.pos) && ((q.rating || 0) >= 6.6 || (q.card || 0) >= (p.card || 99) - 8); }).sort(function (a, b) { return (b.card || 0) - (a.card || 0); })[0];
        out.push({ p: p, kind: 'age', lv: heir ? 'good' : 'bad', tag: heir ? '후계자 있음' : '후계자 없음', text: p.age + '세 주전 · ' + (heir ? lastName(heir.name) + '(' + heir.age + '세)가 뒤를 이을 수 있어요' : '23세 이하 ' + DK_KO[dkPos(p.pos)] + ' 중 준비된 선수가 없어요'), w: heir ? 50 : 3 });
      }
    });
    return out.sort(function (a, b) { return a.w - b.w; });
  }
  function dkValue(d) {
    var sq = (d.squad || []).filter(function (p) { return p.wage > 0; }), totW = sq.reduce(function (t, p) { return t + p.wage; }, 0), maxM = Math.max.apply(null, sq.map(function (p) { return p.minutes || 0; }).concat([1]));
    var rows = sq.map(function (p) {
      var play = (p.minutes || 0) / maxM, contrib = play * Math.max(0.2, ((p.rating || 6.3) - 5.6)), cost = p.wage / (totW / sq.length);
      return { p: p, v: contrib / Math.max(0.15, cost), play: play, cost: cost };
    }).sort(function (a, b) { return b.v - a.v; });
    var by = sq.slice().sort(function (a, b) { return (b.minutes || 0) - (a.minutes || 0); }), tier = [0, 0, 0];
    by.forEach(function (p, i) { tier[i < 11 ? 0 : i < 18 ? 1 : 2] += p.wage; });
    var idle = sq.filter(function (p) { return (p.minutes || 0) < maxM * 0.15; }).reduce(function (t, p) { return t + p.wage; }, 0);
    return { rows: rows, tot: totW, tier: tier, idle: idle };
  }
  function dkLedgerKey(d) { return careerKey(d, 'signings'); }
  function dkLedgerTick(d) {
    var L = loadJson(dkLedgerKey(d), { list: [] }), club = d.club, sea = d.season || '', by = {}, changed = false; if (!club) return L;
    (d.squad || []).forEach(function (p) { by[cleanName(p.name)] = p; });
    ((d.market && d.market.arrivals) || []).forEach(function (t) {
      if (!t.player) return; var n = cleanName(t.player), id = club + '|' + n + '|' + (t.date || sea);
      if (!L.list.some(function (x) { return x.id === id; })) { L.list.push({ id: id, n: n, pid: t.id, club: club, from: t.club || '', fee: t.fee || '', amount: t.amount || 0, loan: !!t.loan, free: !!t.free, date: t.date || '', sea: sea, seas: {} }); changed = true; }
    });
    var played = (d.status && d.status.played) || 0;
    L.list.forEach(function (x) {
      if (x.club !== club) return; var p = by[x.n];
      if (!p) { if (!x.gone) { x.gone = sea; changed = true; } return; }
      var cur = x.seas[sea] || {}, nx = { a: p.apps || 0, g: p.goals || 0, s: p.assists || 0, r: p.rating || 0, m: p.minutes || 0, t: played };
      if (cur.a !== nx.a || cur.r !== nx.r || cur.t !== nx.t) { x.seas[sea] = nx; changed = true; }
      x.pos = posName(p.pos); x.age = p.age; x.pid = p.id;
    });
    if (L.list.length > 300) L.list = L.list.slice(-300);
    if (changed) saveJson(dkLedgerKey(d), L);
    return L;
  }
  function dkVerdict(x) {
    var ks = Object.keys(x.seas || {}), a = 0, m = 0, rs = 0, t = 0, g = 0, s = 0;
    ks.forEach(function (k) { var e = x.seas[k]; a += e.a; m += e.m; rs += e.r * e.a; t += e.t || 0; g += e.g; s += e.s; });
    var r = a ? rs / a : 0, share = t ? a / t : 0, cost = x.loan ? 0.5 : x.free || !x.amount ? 0 : x.amount >= 15e6 ? 3 : x.amount >= 5e6 ? 2 : 1;
    var key = t < 5 ? 'wait' : share >= 0.6 && r >= 7.1 ? (cost <= 1 ? 'jackpot' : 'hit') : share >= 0.45 && r >= 6.8 ? 'hit' : share >= 0.3 && r >= 6.6 ? 'ok' : cost >= 2 ? 'flop' : 'miss';
    return { key: key, a: a, r: r, g: g, s: s, share: share };
  }
  var DK_V = { jackpot: ['대박', 'good'], hit: ['성공', 'good'], ok: ['무난', 'warn'], miss: ['아쉬움', 'bad'], flop: ['실패', 'bad'], wait: ['지켜보는 중', 'wait'] };
  function dkWindow(d) {
    var g = d.gameDate || '', y = +g.slice(0, 4); if (!y) return null;
    var wins = []; [y, y + 1].forEach(function (yr) { wins.push({ n: yr + ' 겨울 이적시장', from: yr + '-01-01', to: yr + '-02-03' }, { n: yr + ' 여름 이적시장', from: yr + '-06-01', to: yr + '-09-02' }); });
    var days = function (iso) { return Math.round((Date.parse(iso) - Date.parse(g)) / 864e5); };
    var open = wins.filter(function (w) { return g >= w.from && g <= w.to; })[0], next = wins.filter(function (w) { return w.from > g; })[0];
    return open ? { open: true, n: open.n, days: days(open.to) } : next ? { open: false, n: next.n, days: days(next.from) } : null;
  }
  // Transfer calendar: the next 12 months with windows, contract ends and today marked.
  function dkCalendar(d) {
    var g = d.gameDate || '', y = +g.slice(0, 4), m = +g.slice(5, 7); if (!y || !m) return '';
    var ends = {}; (d.squad || []).forEach(function (p) { var e = p.contractEnd || p.contract || ''; var k = /^\d{4}.\d{2}/.test(e) ? e.slice(0, 4) + '-' + e.slice(5, 7) : ''; if (k) (ends[k] = ends[k] || []).push(lastName(p.name)); });
    var cells = '';
    for (var i = 0; i < 12; i++) {
      var mm = (m - 1 + i) % 12 + 1, yy = y + Math.floor((m - 1 + i) / 12), k = yy + '-' + (mm < 10 ? '0' : '') + mm, win = mm === 1 || (mm >= 6 && mm <= 8), e = ends[k] || [];
      cells += '<div class="dk-cal-m' + (win ? ' win' : '') + (i === 0 ? ' now' : '') + '"' + (e.length ? ' title="계약 만료: ' + esc(e.join(', ')) + '"' : '') + '><b>' + mm + '월</b><small>' + (mm === 1 || i === 0 ? yy : '&nbsp;') + '</small><em>' + (win ? (mm === 1 ? '겨울' : mm === 6 ? '여름' : '열림') : '&nbsp;') + '</em>' + (e.length ? '<i>📝' + e.length + '</i>' : '<i>&nbsp;</i>') + '</div>';
    }
    return '<div class="card"><h3>🗓️ 이적시장 달력<small>앞으로 12개월 · 색칠된 달에 시장이 열려요</small></h3><div class="dk-cal">' + cells + '</div><p class="rt-key">📝 = 그 달에 계약이 끝나는 선수 수 (마우스를 올리면 이름) · 시장 날짜는 유럽 주요 리그 기준이라 리그마다 조금 달라요</p></div>';
  }
  // Age map: age against minutes. Position filter, a look three years ahead, a ring on contracts ending within a year,
  // and one line that says what the picture means.
  function dkAgeSvg(d) {
    var grp = state.dkAgeGrp || 'all', fut = !!state.dkAgeFut, add = fut ? 3 : 0;
    var grpOf = function (p) { var k = dkPos(p.pos); return /^(GK|CB|LB|RB)$/.test(k) ? 'def' : /^(CDM|CM|CAM)$/.test(k) ? 'mid' : 'att'; };
    var sq = (d.squad || []).filter(function (p) { return p.age; }), W = 640, H = 340, maxM = Math.max.apply(null, sq.map(function (p) { return p.minutes || 0; }).concat([90]));
    var x = function (a) { return 36 + (Math.max(16, Math.min(38, a)) - 16) * (W - 52) / 22; }, y = function (m) { return H - 40 - m * (H - 92) / maxM; };
    var zones = [[16, 23, '유망주', 'rgba(34,197,94,.10)'], [23, 30, '전성기', 'rgba(59,130,246,.10)'], [30, 38, '노장', 'rgba(239,68,68,.10)']];
    var s = '<svg class="dk-age" viewBox="0 0 ' + W + ' ' + H + '">' + zones.map(function (z) { return '<rect x="' + x(z[0]) + '" y="30" width="' + (x(z[1]) - x(z[0])) + '" height="' + (H - 58) + '" fill="' + z[3] + '"/><text class="z" x="' + ((x(z[0]) + x(z[1])) / 2) + '" y="20" text-anchor="middle">' + z[2] + '<tspan class="zn"> ' + sq.filter(function (p) { var on = grp === 'all' || grpOf(p) === grp, ag = Math.max(16, Math.min(37.9, p.age + add)); return on && ag >= z[0] && ag < z[1]; }).length + '명</tspan></text>'; }).join('');
    [[2 / 3, '주전'], [1 / 3, '로테이션']].forEach(function (g) { var yy = y(maxM * g[0]); s += '<line class="gl" x1="' + x(16) + '" x2="' + x(38) + '" y1="' + yy + '" y2="' + yy + '"/><text class="gt" x="' + (x(38) - 4) + '" y="' + (yy - 4) + '" text-anchor="end">' + g[1] + ' ↑</text>'; });
    for (var a = 18; a <= 36; a += 3) s += '<text class="ax" x="' + x(a) + '" y="' + (H - 8) + '" text-anchor="middle">' + a + '세</text>';
    var pts = sq.map(function (p) { var on = grp === 'all' || grpOf(p) === grp; return { p: p, on: on, age: p.age + add, soon: !!contractClass(p.contract, d.gameDate), cx: x(p.age + add + (seedOf(p.name) % 7 - 3) * 0.08), cy: y(p.minutes || 0), r: 6.5 + Math.min(4, (p.card || 60) / 25) }; });
    // Name labels: most-used players first, each placed where it touches no dot and no other label; dropped if nowhere fits.
    var boxes = [], hit = function (b) {
      if (b.x0 < 2 || b.x1 > W - 2 || b.y0 < 32 || b.y1 > H - 30) return true;
      for (var i = 0; i < boxes.length; i++) { var o = boxes[i]; if (b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0) return true; }
      for (var j = 0; j < pts.length; j++) { var q = pts[j]; if (q !== b.own && q.cx + q.r > b.x0 && q.cx - q.r < b.x1 && q.cy + q.r > b.y0 && q.cy - q.r < b.y1) return true; }
      return false;
    };
    var want = pts.filter(function (q) { return q.on; }).sort(function (m, n) { return (n.p.minutes || 0) - (m.p.minutes || 0); }), labels = {};
    want.forEach(function (q, idx) {
      if (!(idx < 8 || q.age >= 33 || q.age <= 18 || grp !== 'all')) return;
      var t = lastName(q.p.name), w = t.length * (/[^\x00-\x7f]/.test(t) ? 14 : 8.4) + 4, g = q.r + 4;
      var tries = [['start', q.cx + g, q.cy + 5], ['end', q.cx - g, q.cy + 5], ['middle', q.cx, q.cy - g - 3], ['middle', q.cx, q.cy + g + 13]];
      for (var k = 0; k < tries.length; k++) {
        var c = tries[k], x0 = c[0] === 'start' ? c[1] : c[0] === 'end' ? c[1] - w : c[1] - w / 2, b = { x0: x0, x1: x0 + w, y0: c[2] - 13, y1: c[2] + 4, own: q };
        if (!hit(b)) { boxes.push(b); labels[q.p.name] = '<text class="nm" text-anchor="' + c[0] + '" x="' + c[1].toFixed(1) + '" y="' + c[2].toFixed(1) + '">' + esc(t) + '</text>'; break; }
      }
    });
    s += pts.slice().sort(function (m, n) { return (m.on ? 1 : 0) - (n.on ? 1 : 0); }).map(function (q) { var p = q.p; return '<g data-pid="' + esc(p.name) + '" class="' + (q.on ? '' : 'off') + (q.soon ? ' soon' : '') + '"><circle class="' + rtClass(p.rating || 6) + '" cx="' + q.cx.toFixed(1) + '" cy="' + q.cy.toFixed(1) + '" r="' + q.r.toFixed(1) + '"><title>' + esc(p.name) + ' · ' + (fut ? '3년 뒤 ' : '') + q.age + '세 · ' + num(p.minutes || 0) + '분' + (p.rating ? ' · 평점 ' + num(p.rating, 2) : '') + (p.pos ? ' · ' + dkPos(p.pos) : '') + (q.soon ? ' · 계약 만료 임박' : '') + '</title></circle>' + (labels[p.name] || '') + '</g>'; }).join('');
    // One line: who carries the minutes (now, or three years on with the same players).
    var sel = pts.filter(function (q) { return q.on; }), tot = sel.reduce(function (t, q) { return t + (q.p.minutes || 0); }, 0), sh = function (lo, hi) { return tot ? Math.round(sel.filter(function (q) { return q.age >= lo && q.age < hi; }).reduce(function (t, q) { return t + (q.p.minutes || 0); }, 0) * 100 / tot) : 0; };
    var yo = sh(0, 23), pr = sh(23, 30), ol = sh(30, 99), gname = { all: '', def: '수비진은 ', mid: '미드필더진은 ', att: '공격진은 ' }[grp];
    var say = !tot ? '아직 출전 기록이 없어요.' : (fut ? '지금 선수 그대로 3년이 지나면 ' : '') + gname + (ol >= 40 ? '노장이 출전 시간의 <b>' + ol + '%</b>를 맡' + (fut ? '게 돼요. 지금부터 후계자를 준비해야 해요.' : '고 있어요. 세대교체를 서둘러야 해요.')
      : yo >= 40 ? '유망주가 출전 시간의 <b>' + yo + '%</b>를 맡' + (fut ? '게 돼요.' : '고 있어요.') + ' 젊은 팀이라 경험이 변수예요.'
      : '전성기 선수가 출전 시간의 <b>' + pr + '%</b>를 맡' + (fut ? '게 돼요.' : '고 있어요.') + (ol <= 20 ? ' 나이 구성이 좋아요.' : ' 노장 비중(' + ol + '%)은 지켜볼 만해요.'));
    var soonN = sel.filter(function (q) { return q.soon; }).length;
    var avg = tot ? sel.reduce(function (t, q) { return t + q.age * (q.p.minutes || 0); }, 0) / tot : 0;
    // Succession check: every regular in his thirties, and the best young player in the same position behind him.
    var vets = sel.filter(function (q) { return q.age >= 30 && (q.p.minutes || 0) >= maxM * 0.4; }).sort(function (m, n) { return n.age - m.age || (n.p.minutes || 0) - (m.p.minutes || 0); }).slice(0, 4);
    var succ = vets.map(function (v) {
      var k = dkPos(v.p.pos), heir = pts.filter(function (q) { return q !== v && dkPos(q.p.pos) === k && q.age <= 24; }).sort(function (m, n) { return (n.p.card || 0) - (m.p.card || 0) || (n.p.minutes || 0) - (m.p.minutes || 0); })[0];
      return '<div class="dk-suc ' + (heir ? 'ok' : 'no') + '"><b data-pid="' + esc(v.p.name) + '">' + esc(lastName(v.p.name)) + '</b><small>' + v.age + '세 · ' + esc(k) + (v.soon ? ' · 계약 임박' : '') + '</small><i>→</i>' + (heir ? '<b data-pid="' + esc(heir.p.name) + '">' + esc(lastName(heir.p.name)) + '</b><small>' + heir.age + '세 · 출전 ' + Math.round((heir.p.minutes || 0) * 100 / maxM) + '%</small>' : '<em>후계자 없음 — 영입·유스 필요</em>') + '</div>';
    }).join('');
    var sucHtml = '<div class="dk-sucbox"><h4>🔁 세대교체 체크<small>' + (fut ? '3년 뒤 기준 · ' : '') + '30대 주전 → 같은 자리의 24세 이하</small></h4>' + (succ || '<p class="dk-sucnone">✅ ' + (fut ? '3년 뒤에도 ' : '') + '30대 주전이 없어요. 당장 급한 세대교체는 없어요.</p>') + '</div>';
    var ctl = '<div class="dk-agectl"><div class="seg small">' + [['all', '전체'], ['def', '수비'], ['mid', '미드'], ['att', '공격']].map(function (g) { return '<button type="button" data-dkage="' + g[0] + '" class="' + (grp === g[0] ? 'on' : '') + '">' + g[1] + '</button>'; }).join('') + '</div><button type="button" class="dk-fut' + (fut ? ' on' : '') + '" data-dkfut="1">' + (fut ? '⏪ 지금으로' : '⏩ 3년 뒤 보기') + '</button></div>';
    return ctl + s + '</svg><p class="dk-agesay">💡 ' + say + ' <small>' + (avg ? '뛰는 선수 평균 ' + num(avg, 1) + '세' : '') + '</small></p>'
      + (tot ? '<div class="dk-agebar" title="출전 시간을 나이대별로 나눈 비율">' + [[yo, 'y', '유망주'], [pr, 'p', '전성기'], [ol, 'o', '노장']].map(function (z) { return z[0] ? '<i class="' + z[1] + '" style="flex:' + z[0] + '">' + (z[0] >= 14 ? z[2] + ' ' + z[0] + '%' : z[0] + '%') + '</i>' : ''; }).join('') + '</div>' : '') + sucHtml
      + '<p class="rt-key">가로: 나이 · 세로: 출전 시간 · 점 색: 평점 · <i class="dk-ring"></i> 노란 테두리: 1년 안에 계약 만료' + (soonN ? ' (' + soonN + '명)' : '') + ' · 점을 누르면 선수 창</p>';
  }
  // Playing time: who is run into the ground, who is waiting for a chance.
  function dkMinuteRows(d) {
    var sq = (d.squad || []).filter(function (p) { return p.name; }), played = (d.status && d.status.played) || 0, games = perfAll(d).games.filter(function (g) { return !g.multi; }).slice(0, 5);
    var maxM = Math.max.apply(null, sq.map(function (p) { return p.minutes || 0; }).concat([90])), teamM = Math.max(maxM, 1);
    var rows = sq.map(function (p) {
      var n = cleanName(p.name), last = games.map(function (g) { var x = g.ps.filter(function (y) { return y.n === n; })[0]; return x ? x.m : 0; }), l5 = last.reduce(function (t, v) { return t + v; }, 0), share = (p.minutes || 0) / teamM;
      var flag = null;
      if (games.length >= 4 && last.slice(0, 4).every(function (v) { return v >= 85; })) flag = ['bad', '쉬게 해 주세요', games.length >= 5 && last[4] >= 85 ? '5경기 연속 풀타임' : '4경기 연속 풀타임'];
      else if ((p.age || 0) >= 32 && games.length >= 3 && last.slice(0, 3).every(function (v) { return v >= 80; })) flag = ['warn', '노장 과부하', p.age + '세 · 3경기 연속 거의 풀타임'];
      else if (p.injured) flag = ['wait', '부상 중', '복귀 후 천천히 올려 주세요'];
      else if ((p.age || 99) <= 21 && (p.card || 0) >= 62 && share < 0.25 && played >= 5) flag = ['good', '기회를 줘 보세요', p.age + '세 유망주 · 출전 ' + Math.round(share * 100) + '%'];
      else if (share < 0.12 && (p.wage || 0) > 0 && played >= 6 && (p.age || 0) >= 22) flag = ['warn', '불만이 쌓일 수 있어요', '출전 ' + Math.round(share * 100) + '% · ' + (p.morale ? '사기 ' + p.morale : '거의 못 뛰는 중')];
      else if (games.length >= 3 && l5 === 0 && share >= 0.4) flag = ['warn', '최근 결장', '주전인데 최근 ' + games.length + '경기에 안 나왔어요'];
      return { p: p, last: last, l5: l5, share: share, flag: flag };
    }).sort(function (a, b) { return (b.p.minutes || 0) - (a.p.minutes || 0); });
    var flagged = rows.filter(function (r) { return r.flag; }), order = { bad: 0, warn: 1, good: 2, wait: 3 };
    flagged.sort(function (a, b) { return order[a.flag[0]] - order[b.flag[0]]; });
    return { rows: rows, games: games, flagged: flagged };
  }
  function dkMinutesHtml(d) {
    var M = dkMinuteRows(d), rows = M.rows, games = M.games, flagged = M.flagged;
    var out = '<div class="cols"><div class="card"><h3>🚦 출전 시간 신호등<small>' + (games.length ? '최근 ' + games.length + '경기와 시즌 출전 비율로 판단해요' : '시즌 출전 비율로 판단해요 · 경기별 기록은 쌓이는 중') + '</small></h3>' + (flagged.length ? flagged.map(function (r) { return '<div class="dk-row"><span class="dk-tag ' + r.flag[0] + '">' + r.flag[1] + '</span><div class="dk-main">' + dkWho(r.p, esc(posName(r.p.pos) || '') + ' · ' + (r.p.age || '?') + '세 · ' + esc(r.flag[2])) + '</div></div>'; }).join('') : '<p class="empty">' + (games.length < 3 ? 'Yagobi를 켠 채로 3경기쯤 치르면 신호가 나와요.' : '지금은 걱정할 선수가 없어요 👍') + '</p>') + '</div>';
    out += '<div class="card"><h3>⏱️ 선수별 출전 시간<small>막대: 시즌 출전 비율 · 칸: 최근 경기(왼쪽이 가장 최근)</small></h3><div class="mn-list">' + rows.map(function (r) {
      var p = r.p, pc = Math.round(r.share * 100), cls = pc >= 70 ? 'hi' : pc >= 35 ? 'mid' : pc >= 12 ? 'lo' : 'bad';
      return '<div class="mn-row" data-pid="' + esc(p.name) + '"><b>' + esc(lastName(p.name)) + '</b><small>' + esc(posName(p.pos) || '') + ' · ' + (p.age || '?') + '</small><div class="pb-bar"><i class="' + cls + '" style="width:' + pc + '%"></i></div><em>' + num(p.minutes || 0) + '분</em><span class="mn-last">' + (games.length ? r.last.map(function (v) { return '<i class="' + (v >= 85 ? 'f' : v >= 45 ? 'h' : v > 0 ? 's' : 'n') + '" title="' + v + '분"></i>'; }).join('') : '') + '</span></div>';
    }).join('') + '</div><p class="rt-key">칸 색: 진한 초록 풀타임 · 연한 초록 45분 이상 · 노랑 교체 출전 · 회색 결장</p></div></div>';
    return out;
  }
  function dkWho(p, sub) { return '<span class="dk-who" data-pid="' + esc(p.name) + '">' + faceHtml(p.id, p.name, 'face') + '<span><b>' + esc(cleanName(p.name)) + '</b><small>' + sub + '</small></span></span>'; }
  function renderDesk(d) {
    var v = $('view-desk'); if (!v) return;
    var tab = state.dkTab || 'check', C = dkCheck(d), A = dkAlerts(d), V = dkValue(d), L = dkLedgerTick(d), win = dkWindow(d);
    var mine = L.list.filter(function (x) { return x.club === d.club; }), judged = mine.map(function (x) { return { x: x, v: dkVerdict(x) }; }), done = judged.filter(function (j) { return j.v.key !== 'wait'; }), hits = done.filter(function (j) { return /jackpot|hit/.test(j.v.key); }).length;
    var html = '<div class="kpis">' + kpi('스쿼드 건강도', C.health + '<small style="font-size:14px;color:var(--muted)"> / 100</small>', C.health >= 75 ? '탄탄해요' : C.health >= 60 ? '보강이 필요한 곳이 있어요' : '여러 자리가 불안해요')
      + kpi('보강 1순위', C.worst && C.worst.lv !== 'good' ? DK_KO[C.worst.k] : '없음', C.worst && C.worst.lv !== 'good' ? C.worst.why.slice(0, 2).join(' · ') : '모든 포지션이 탄탄해요')
      + kpi('급한 경보', A.filter(function (a) { return a.lv === 'bad'; }).length + '<small style="font-size:14px;color:var(--muted)">건</small>', '계약 · 세대교체')
      + kpi('영입 적중률', done.length ? Math.round(hits * 100 / done.length) + '%' : '–', done.length ? '성공 ' + hits + ' / 판정 ' + done.length + '명' : '5경기 이상 지나면 판정해요')
      + kpi(win ? (win.open ? '이적시장 열림' : '이적시장까지') : '이적시장', win ? (win.open ? '마감 D-' + Math.max(0, win.days) : 'D-' + win.days) : '–', win ? win.n : '') + '</div>';
    html += '<div class="seg cd-tabs">' + [['check', '🩺 스쿼드 진단'], ['alert', '⏰ 계약 · 세대교체'], ['value', '💷 주급 · 방출 후보'], ['mins', '⏱️ 출전 시간'], ['ledger', '📒 영입 성적'], ['loan', '🔄 임대 리포트']].map(function (x) { return '<button type="button" data-dktab="' + x[0] + '" class="' + (tab === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
    if (tab === 'check') {
      html += '<div class="cols"><div class="card"><h3>🩺 포지션별 진단<small>가장 많이 쓴 포메이션 기준 · 점수 = 주전 평점 45% + 백업 30% + 나이 25%</small></h3>' + C.rows.slice().sort(function (a, b) { return a.score - b.score; }).map(function (r) {
        var st = r.st.map(function (p) { return lastName(p.name) + ' ' + (p.age || '?') + '세' + (p.rating ? ' · ' + num(p.rating, 2) : ''); }).join(', ') || '없음', bk = r.bk.slice(0, 2).map(function (p) { return lastName(p.name) + ' ' + (p.age || '?') + '세'; }).join(', ') || '없음';
        return '<div class="dk-row"><span class="dk-tag ' + r.lv + '">' + { bad: '급함', warn: '주의', good: '탄탄' }[r.lv] + '</span><div class="dk-main"><b>' + r.k + ' ' + DK_KO[r.k] + (r.need > 1 ? ' <i>×' + r.need + '</i>' : '') + '</b><small>주전 ' + esc(st) + ' · 백업 ' + esc(bk) + '</small>'
          + (r.lv !== 'good' ? '<div class="dk-brief"><em>🔎 이런 선수를 찾아보세요</em>' + dkBrief(d, r).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '') + '</div><div class="dk-score"><div class="pb-bar"><i class="' + { bad: 'bad', warn: 'lo', good: 'hi' }[r.lv] + '" style="width:' + r.score + '%"></i></div><b>' + r.score + '</b></div></div>';
      }).join('') + '<p class="rt-key">조건표의 숫자는 Yagobi가 6가지로 요약한 능력치 기준이에요. 게임 검색에서는 비슷한 능력치로 찾아보세요.</p></div>'
        + '<div class="stack"><div class="card"><h3>📍 나이 분포도<small>누가 지금 뛰고, 누가 곧 떠날 나이인지</small></h3>' + dkAgeSvg(d) + '</div>' + safeCard(function () { return dkCalendar(d); }) + '</div></div>';
    } else if (tab === 'alert') {
      var row = function (a) { return '<div class="dk-row">' + '<span class="dk-tag ' + a.lv + '">' + esc(a.tag) + '</span><div class="dk-main">' + dkWho(a.p, esc(posName(a.p.pos) || '') + ' · ' + (a.p.age || '?') + '세 · ' + esc(a.text)) + '</div></div>'; };
      var cs = A.filter(function (a) { return a.kind === 'contract'; }), ag = A.filter(function (a) { return a.kind === 'age'; });
      html += '<div class="cols"><div class="card"><h3>📝 계약 만료 임박<small>2년 안에 끝나는 주전 · 로테이션 · 급한 순</small></h3>' + (cs.length ? cs.map(row).join('') : '<p class="empty">2년 안에 계약이 끝나는 주요 선수가 없어요.</p>') + '</div>'
        + '<div class="card"><h3>👴 세대교체<small>31세 이상 주전과 후계자</small></h3>' + (ag.length ? ag.map(row).join('') : '<p class="empty">31세 이상 주전이 없어요. 아직 걱정할 때가 아니에요.</p>') + '</div></div>';
    } else if (tab === 'value') {
      var T = V.tier, bud = (d.market && d.market.budgetRaw) || 0, seg = function (v0, c, n) { return v0 ? '<i class="' + c + '" style="width:' + (v0 * 100 / Math.max(V.tot, bud || 0, 1)).toFixed(1) + '%" title="' + n + ' £' + num(Math.round(v0 / 1000)) + 'K"></i>' : ''; };
      var vrow = function (r, i, cls, tag) { var p = r.p; return '<div class="dk-row">' + '<div class="dk-main">' + dkWho(p, esc(posName(p.pos) || '') + ' · 주급 ' + esc(p.wageText || '£' + num(p.wage)) + ' · ' + (p.apps || 0) + '경기 · 평점 ' + (p.rating ? num(p.rating, 2) : '–')) + '</div><span class="dk-tag ' + cls + '">' + tag + '</span></div>'; };
      var worst = V.rows.slice().reverse().filter(function (r) { return r.cost >= 0.7; }).slice(0, 5), best = V.rows.slice(0, 5);
      if (!V.tot) {
        var mk2 = d.market || {}, wp2 = mk2.wagesRaw && mk2.budgetRaw ? mk2.wagesRaw / mk2.budgetRaw : null, mx2 = Math.max.apply(null, (d.squad || []).map(function (p) { return p.minutes || 0; }).concat([1]));
        var pool = (d.squad || []).filter(function (p) { return p.name && (p.age || 0) >= 22 && !p.injured; }).map(function (p) { return { p: p, sh: (p.minutes || 0) / mx2 }; });
        var out2 = pool.filter(function (r) { return r.sh < 0.2; }).sort(function (a2, b2) { return a2.sh - b2.sh || (b2.p.age || 0) - (a2.p.age || 0); }).slice(0, 5);
        var top2 = (d.squad || []).filter(function (p) { return (p.minutes || 0) >= mx2 * 0.4 && p.rating; }).sort(function (a2, b2) { return b2.rating - a2.rating; }).slice(0, 5);
        var r2 = function (p, cls, tag) { return '<div class="dk-row"><div class="dk-main">' + dkWho(p, esc(posName(p.pos) || '') + ' · ' + (p.age || '?') + '세 · ' + (p.apps || 0) + '경기 · 출전 ' + Math.round((p.minutes || 0) * 100 / mx2) + '% · 평점 ' + (p.rating ? num(p.rating, 2) : '–')) + '</div><span class="dk-tag ' + cls + '">' + tag + '</span></div>'; };
        html += '<div class="card"><h3>💷 주급 구조<small>' + (mk2.wages ? '구단 주급 ' + esc(mk2.wages) : '') + (mk2.wageBudget ? ' · 예산 ' + esc(mk2.wageBudget) : '') + '</small></h3>'
          + (wp2 != null ? '<div class="dk-wage"><i class="' + (wp2 > 1 ? 'c' : 'a') + '" style="width:' + Math.min(100, wp2 * 100).toFixed(1) + '%"></i></div><p class="dk-note">주급 예산의 <b>' + Math.round(wp2 * 100) + '%</b>를 쓰고 있어요.' + (mk2.wageLeft ? ' 남은 여유 ' + esc(mk2.wageLeft) : '') + '</p>' : '')
          + '<p class="dk-note dk-miss">ℹ️ 이 세이브에서는 <b>선수 한 명 한 명의 주급</b>을 게임에서 읽지 못했어요. 그래서 주급 대신 <b>출전 시간과 평점</b>으로 정리 후보와 핵심 선수를 보여 드려요.</p></div>'
          + '<div class="cols"><div class="card"><h3>🚪 정리 후보<small>22세 이상 · 거의 못 뛰는 순 (주급 제외)</small></h3>' + (out2.length ? out2.map(function (r) { return r2(r.p, r.sh < 0.05 ? 'bad' : 'warn', r.sh < 0.05 ? '전력 외' : '자리 없음'); }).join('') : '<p class="empty">거의 못 뛰는 22세 이상 선수가 없어요.</p>') + '</div>'
          + '<div class="card"><h3>💎 핵심 선수<small>많이 뛰면서 평점이 높은 순</small></h3>' + (top2.length ? top2.map(function (p, i) { return r2(p, 'good', (i + 1) + '위'); }).join('') : '<p class="empty">경기를 더 치르면 나와요.</p>') + '</div></div>';
      } else
      html += '<div class="card"><h3>💷 주급 구조<small>주급 합계 £' + num(Math.round(V.tot / 1000)) + 'K' + (bud ? ' · 예산 £' + num(Math.round(bud / 1000)) + 'K' : '') + '</small></h3><div class="dk-wage">' + seg(T[0], 'a', '주전 11명') + seg(T[1], 'b', '로테이션') + seg(T[2], 'c', '벤치') + '</div>'
        + '<div class="dk-legend"><span><i class="a"></i>주전 11명 £' + num(Math.round(T[0] / 1000)) + 'K</span><span><i class="b"></i>로테이션 £' + num(Math.round(T[1] / 1000)) + 'K</span><span><i class="c"></i>벤치 £' + num(Math.round(T[2] / 1000)) + 'K</span></div>'
        + '<p class="dk-note">' + (V.idle ? '거의 뛰지 않는 선수(출전 시간 15% 미만)에게 주급 <b>£' + num(Math.round(V.idle / 1000)) + 'K</b>가 나가고 있어요.' : '주급이 뛰는 선수에게 잘 쓰이고 있어요.') + '</p></div>'
        + '<div class="cols"><div class="card"><h3>🚪 방출 후보<small>주급에 비해 출전과 평점이 낮은 순</small></h3>' + (worst.length ? worst.map(function (r, i) { return vrow(r, i, i === 0 ? 'bad' : 'warn', i === 0 ? '가성비 최하' : '애매함'); }).join('') : '<p class="empty">주급 정보를 읽으면 나와요.</p>') + '</div>'
        + '<div class="card"><h3>💎 가성비 최고<small>적은 주급으로 가장 많이 해 주는 선수</small></h3>' + (best.length ? best.map(function (r, i) { return vrow(r, i, 'good', i === 0 ? '가성비 1위' : (i + 1) + '위'); }).join('') : '<p class="empty">주급 정보를 읽으면 나와요.</p>') + '</div></div>';
    } else if (tab === 'mins') {
      html += dkMinutesHtml(d);
    } else if (tab === 'ledger') {
      var spent = mine.reduce(function (t, x) { return t + (x.loan ? 0 : x.amount || 0); }, 0);
      html += '<div class="card"><h3>📒 영입 성적<small>Yagobi가 기록한 영입 ' + mine.length + '명 · 쓴 돈 £' + num(Math.round(spent / 1e5) / 10) + 'M · 5경기가 지나면 판정해요</small></h3>' + (judged.length ? judged.slice().sort(function (a, b) { return String(b.x.date || b.x.sea || '').localeCompare(String(a.x.date || a.x.sea || '')); }).map(function (j) {
        var x = j.x, vv = DK_V[j.v.key];
        return '<div class="dk-row' + (x.gone ? ' gone' : '') + '"><span class="dk-tag wait">' + esc((x.date || x.sea || '').slice(0, 7).replace('-', '.')) + '</span><div class="dk-main"><span class="dk-who"' + (x.gone ? '' : ' data-pid="' + esc(x.n) + '"') + '>' + faceHtml(x.pid, x.n, 'face') + '<span><b>' + esc(x.n) + (x.gone ? ' <i>떠남</i>' : '') + '</b><small>' + esc(x.loan ? '임대' : x.free || !x.amount ? '자유 이적' : x.fee) + (x.from ? ' · ' + esc(x.from) + '에서' : '') + ' · ' + j.v.a + '경기 ' + j.v.g + '골 ' + j.v.s + '도움' + (j.v.r ? ' · 평점 ' + num(j.v.r, 2) : '') + '</small></span></span></div><span class="dk-tag ' + vv[1] + '">' + vv[0] + '</span></div>';
      }).join('') : '<p class="empty">영입한 선수가 생기면 여기에 쌓이고, 시즌이 지나도 계속 추적해요.</p>') + '<p class="rt-key">판정 기준: 출전 비율과 평점, 그리고 이적료 크기. 비싸게 사서 못 뛰면 "실패", 싸게 사서 주전이면 "대박"이에요.</p></div>'
      var stk = safeCard(function () { return stocksCard(d); }); if (stk) { var li = html.lastIndexOf('<div class="card"><h3>📒 영입 성적'); html = html.slice(0, li) + '<div class="cols dk-led"><div class="stack">' + html.slice(li) + '</div><div class="stack">' + stk + '</div></div>'; }
    } else {
      var loans = ((d.youth && d.youth.players) || []).filter(function (p) { return p.onLoan; });
      html += '<div class="card"><h3>🔄 임대 보낸 선수<small>' + loans.length + '명 · 임대지 기록으로 판단해요</small></h3>' + (loans.length ? loans.map(function (p) {
        var a = p.loanApps || 0, r = p.loanRating || 0, k = a >= 10 && r >= 7 ? ['good', '불러들일 만함'] : a < 5 ? ['bad', '출전 부족'] : r && r < 6.5 ? ['warn', '고전 중'] : ['wait', '한 시즌 더'];
        return '<div class="dk-row"><div class="dk-main"><span class="dk-who">' + youthFace(p) + '<span><b>' + esc(cleanName(p.name)) + '</b><small>' + (p.age || '?') + '세 · ' + esc(posName(p.pos) || '') + ' · ' + esc(p.loanClub || '임대지 미확인') + ' · ' + a + '경기' + (r ? ' · 평점 ' + num(r, 2) : '') + '</small></span></span></div><span class="dk-tag ' + k[0] + '">' + k[1] + '</span></div>';
      }).join('') : '<p class="empty">임대 보낸 유망주가 없거나, 아직 읽지 못했어요.</p>') + '</div>';
    }
    setView(v, html);
  }
  document.addEventListener('click', function (e) { var g = e.target.closest ? e.target.closest('[data-dkage],[data-dkfut]') : null; if (!g || !state.data) return; if (g.hasAttribute('data-dkfut')) state.dkAgeFut = !state.dkAgeFut; else state.dkAgeGrp = g.getAttribute('data-dkage'); renderDesk(state.data); });
  document.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-dktab]') : null; if (b && state.data) { state.dkTab = b.getAttribute('data-dktab'); renderDesk(state.data); } });

  // Head to head with every opponent, this season and since Yagobi started watching.
  function h2hCard(d) {
    var log = recordMatches(d).filter(function (m) { return m.club === (d.club || ''); }), by = {};
    log.forEach(function (m) { var o = by[m.opp] = by[m.opp] || { opp: m.opp, s: [0, 0, 0, 0, 0], a: [0, 0, 0, 0, 0], last: [] }; [m.season === d.season ? o.s : null, o.a].forEach(function (t) { if (!t) return; t[m.res === 'W' ? 0 : m.res === 'D' ? 1 : 2]++; t[3] += m.gf; t[4] += m.ga; }); o.last.push(m.res); });
    var pos = {}; (d.table || []).forEach(function (t) { pos[t.team] = t.pos; });
    var rows = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return (pos[a.opp] || 99) - (pos[b.opp] || 99) || (b.a[0] + b.a[1] + b.a[2]) - (a.a[0] + a.a[1] + a.a[2]); });
    if (!rows.length) return '';
    var f = function (t) { return t[0] + t[1] + t[2] ? t[0] + '승 ' + t[1] + '무 ' + t[2] + '패' : '–'; };
    return '<div class="card"><h3>🤜🤛 상대 전적<small>Yagobi가 기록한 경기 기준 · ' + rows.length + '팀</small></h3><div class="tbl"><table class="h2h"><thead><tr><th>상대</th><th>이번 시즌</th><th class="r">득실</th><th>통산</th><th class="r">득실</th><th>최근</th></tr></thead><tbody>'
      + rows.slice(0, 30).map(function (o) { var tot = o.a[0] + o.a[1] + o.a[2], wr = tot ? o.a[0] / tot : 0; return '<tr><td><b>' + esc(o.opp) + '</b>' + (pos[o.opp] ? ' <i>' + pos[o.opp] + '위</i>' : '') + (tot >= 3 && wr >= 0.67 ? ' <i class="g">밥</i>' : tot >= 3 && o.a[2] / tot >= 0.67 ? ' <i class="b">천적</i>' : '') + '</td><td>' + f(o.s) + '</td><td class="r">' + (o.s[0] + o.s[1] + o.s[2] ? o.s[3] + '-' + o.s[4] : '') + '</td><td>' + f(o.a) + '</td><td class="r">' + o.a[3] + '-' + o.a[4] + '</td><td class="h2h-f">' + o.last.slice(-5).map(function (r) { return '<b class="' + r + '">' + { W: '승', D: '무', L: '패' }[r] + '</b>'; }).join('') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  }
  // Today's one card: what matters right now, on top of the first tab.
  function todayCard(d) {
    var s = d.status || {}, nx = (d.next || [])[0], bits = [], days = nx && nx.date && d.gameDate ? Math.round((Date.parse(nx.date) - Date.parse(d.gameDate)) / 864e5) : null;
    var add = function (ic, t, go, hot) { bits.push('<button type="button" class="td-chip' + (hot ? ' hot' : '') + '" data-go="' + go + '">' + ic + ' ' + t + '</button>'); };
    try { var pv = fvPending(d).length; if (pv) add('🗳️', '열린 투표 ' + pv + '개', 'fans', true); } catch (e) { }
    try { var pc = pressAll(d).list.filter(function (x) { return x.club === d.club && !x.done && !x.closed; }).length; if (pc) add('🎙️', '기자회견 ' + pc + '건', 'club', true); } catch (e) { }
    try { var pk = (cardsAll(d).packs || []).length; if (pk) add('🎁', '안 연 카드 ' + pk + '장', 'cards', true); } catch (e) { }
    try { var al = dkAlerts(d).filter(function (a) { return a.lv === 'bad'; }).length; if (al) add('⏰', '영입 데스크 경보 ' + al + '건', 'desk'); } catch (e) { }
    var inj = (d.squad || []).filter(function (p) { return p.injured; }).length; if (inj) add('🩹', '부상 ' + inj + '명', 'squad');
    var form = (s.form || '').slice(-5).split('').map(function (c) { return '<b class="' + c + '">' + { W: '승', D: '무', L: '패' }[c] + '</b>'; }).join('');
    var mood = s.winRun >= 3 ? '🔥 ' + s.winRun + '연승 중' : s.unbeatenRun >= 5 ? '🛡️ ' + s.unbeatenRun + '경기 무패' : /LLL$/.test(s.form || '') ? '🌧️ 3연패 — 반등이 필요해요' : '';
    var wxRec = function (r) { r = String(r || ''); var g = function (k) { var m = r.match(new RegExp('(\\d+)\\s*' + k)); return m ? m[1] : '0'; }; return /승|무|패/.test(r) ? g('승') + '-' + g('무') + '-' + g('패') : ''; };
    var wx = ((d.extras && d.extras.weather) || []).slice(-7), wxHtml = wx.length >= 2 ? '<div class="td-wx" data-go="story" title="' + esc((d.extras.weatherHeadline || '월별 성적을 날씨로') + ' · 눌러서 스토리 보기') + '"><small>시즌 날씨 <u>달마다 성적 · 승-무-패</u></small><div class="td-wxr">' + wx.map(function (w) { return '<span class="l' + w.level + '" title="' + esc(w.month + ' ' + (w.record || w.label || '') + (w.temp ? ' · ' + w.temp : '')) + '"><i>' + esc(w.icon || '') + '</i><em>' + esc(w.month) + '</em><b>' + wxRec(w.record) + '</b></span>'; }).join('') + '</div><p class="td-wxk">☀️ 잘한 달 · ⛅ 무난 · 🌧 부진 · 숫자는 승-무-패</p></div>' : '';
    return '<div class="card today' + (wxHtml ? ' wx5' : '') + '"><div class="td-next"><small>' + (nx ? (days === 0 ? '오늘 경기' : days != null && days > 0 ? '다음 경기 · D-' + days : '다음 경기') : '다음 경기') + '</small><b>' + (nx ? (nx.home ? '🏠 ' : '✈️ ') + esc(nx.opp) : '일정 없음') + '</b><span>' + (nx ? esc(ymd(nx.date)) + (nx.comp ? ' · ' + esc(nx.comp) : '') : '') + '</span></div>'
      + '<div class="td-pos"><small>리그</small><b>' + (s.position || '–') + '<i>위</i></b><span>승점 ' + (s.points != null ? s.points : '–') + (s.played ? ' · ' + s.played + '경기' : '') + '</span></div>'
      + '<div class="td-form"><small>최근 5경기</small><div class="h2h-f">' + (form || '–') + '</div><span>' + mood + '</span></div>'
      + '<div class="td-todo"><small>지금 할 일</small><div>' + (bits.length ? bits.join('') : '<span class="td-none">밀린 일이 없어요 👍</span>') + '</div></div>' + wxHtml + '</div>';
  }
  function v52Tick(d) {
    try { pundGameTick(d); } catch (e) { }
    try { feedTick(d); } catch (e) { }
    try { diaryWeekTick(d); } catch (e) { }
    try { albumTick(d); } catch (e) { }
    try { museumTick(d); } catch (e) { }
    try { formationTick(d); } catch (e) { }
    try { shirtsTick(d); } catch (e) { diagNote('shirts ' + e); }
    try { dkLedgerTick(d); } catch (e) { diagNote('ledger ' + e); }
    try { pressTick(d); } catch (e) { diagNote('press ' + e); }
    try { votesTick(d); } catch (e) { diagNote('votes ' + e); }
    try { cardsTick(d); } catch (e) { diagNote('cards ' + e); }
    try { seasonReviewTick(d); } catch (e) { }
  }
  document.addEventListener('click', function (e) {
    var t = e.target, b; if (!t.closest || !state.data) return;
    if ((b = t.closest('[data-mpost]'))) { managerPost(state.data, b.getAttribute('data-mpost')); try { renderStory(state.data); renderFans(state.data); } catch (er) { } toast('✍️', '감독 SNS에 올렸어요', '반응이 SNS 타임라인에 달려요.', 'story'); }
  });


  // A long page as a book / paper: pages with tabs and ◀ ▶, the open page remembered across redraws.
  function bookHtml(id, pages) {
    pages = pages.filter(function (x) { return x && x.html; });
    if (!pages.length) return '';
    var at = Math.min(((state.books || {})[id]) || 0, pages.length - 1);
    if (pages.length === 1) return pages[0].html;
    return '<div class="book" data-book="' + esc(id) + '"><div class="bk-tabs">' + pages.map(function (x, i) { return '<button type="button" data-bkgo="' + i + '" class="' + (i === at ? 'on' : '') + '">' + esc(x.tab) + '</button>'; }).join('') + '</div>'
      + '<div class="bk-pages">' + pages.map(function (x, i) { return '<div class="bk-page' + (i === at ? ' on' : '') + '">' + x.html + '</div>'; }).join('') + '</div>'
      + '<div class="bk-nav"><button type="button" data-bkstep="-1"' + (at === 0 ? ' disabled' : '') + '>◀ 이전 면</button><span>' + (at + 1) + ' / ' + pages.length + '</span><button type="button" data-bkstep="1"' + (at === pages.length - 1 ? ' disabled' : '') + '>다음 면 ▶</button></div></div>';
  }
  document.addEventListener('click', function (e) {
    var t = e.target, b = t.closest && (t.closest('[data-bkgo]') || t.closest('[data-bkstep]')); if (!b) return;
    var bk = b.closest('.book'); if (!bk) return;
    var pages = bk.querySelectorAll(':scope > .bk-pages > .bk-page'), tabs = bk.querySelectorAll(':scope > .bk-tabs > button'), cur = 0;
    [].forEach.call(pages, function (p, i) { if (p.classList.contains('on')) cur = i; });
    var to = b.hasAttribute('data-bkgo') ? +b.getAttribute('data-bkgo') : cur + (+b.getAttribute('data-bkstep'));
    to = Math.max(0, Math.min(pages.length - 1, to));
    [].forEach.call(pages, function (p, i) { p.classList.toggle('on', i === to); });
    [].forEach.call(tabs, function (x, i) { x.classList.toggle('on', i === to); });
    var nav = bk.querySelector(':scope > .bk-nav'); nav.querySelector('span').textContent = (to + 1) + ' / ' + pages.length;
    nav.querySelector('[data-bkstep="-1"]').disabled = to === 0; nav.querySelector('[data-bkstep="1"]').disabled = to === pages.length - 1;
    state.books = state.books || {}; state.books[bk.getAttribute('data-book')] = to;
    var top = bk.getBoundingClientRect().top; if (top < 0) bk.scrollIntoView({ block: 'start' });
  });

  // ══ v5.2: the season review — one long page per season, kept for every finished season ══
  function formKey(d) { return saveKey(d, 'formations'); }
  function formationTick(d) {
    var g = (d.recent || [])[0]; if (!g || !d.formation) return;
    var f = loadJson(formKey(d), { counts: {}, last: null, slots: {} }), id = g.date + '|' + g.opp;
    if (f.last === id) return;
    f.last = id; f.counts[d.formation] = (f.counts[d.formation] || 0) + 1;
    if (d.lineup && d.lineup.length >= 10) { var sd = sidesOf(d.lineup); f.slots[d.formation] = d.lineup.map(function (s, i) { return { pos: posName(s.pos), line: s.line, side: sd[i] }; }); }
    saveJson(formKey(d), f);
  }
  // The season's best eleven in the formation used most, each place filled by the best-rated player for it.
  function seasonXI(d) {
    var f = loadJson(formKey(d), { counts: {}, slots: {} }), name = d.formation, n = 0;
    Object.keys(f.counts || {}).forEach(function (k) { if (f.counts[k] > n) { n = f.counts[k]; name = k; } });
    var sd0 = sidesOf(d.lineup || []), slots = (f.slots && f.slots[name]) || (d.lineup || []).map(function (s, i) { return { pos: posName(s.pos), line: s.line, side: sd0[i] }; });
    if (!slots || slots.length < 10) return null;
    var minApps = Math.max(3, Math.round(((d.status && d.status.played) || 10) / 5));
    var pool = (d.squad || []).filter(function (p) { return p.apps >= minApps && p.rating; });
    var group = function (pos) { pos = pos || ''; return /GK/.test(pos) ? 'G' : /CB|LB|RB|WB|DC|DL|DR/.test(pos) ? 'D' : /DM|CM|LM|RM|MC|CDM/.test(pos) ? 'M' : 'A'; };
    var used = {}, out = slots.map(function (s) {
      var best = pool.filter(function (p) { return !used[p.name] && posName(p.pos) === s.pos; }).sort(function (a, b) { return b.rating - a.rating; })[0]
        || pool.filter(function (p) { return !used[p.name] && group(posName(p.pos)) === group(s.pos); }).sort(function (a, b) { return b.rating - a.rating; })[0]
        || pool.filter(function (p) { return !used[p.name] && !(group(s.pos) !== 'G' && (p.keeper || group(posName(p.pos)) === 'G')); }).sort(function (a, b) { return b.rating - a.rating; })[0];
      if (best) used[best.name] = 1;
      return { pos: s.pos, line: s.line, side: s.side, p: best || null };
    });
    return { formation: name, games: n, xi: out };
  }
  function seasonSubtitle(d) {
    var s = d.status || {}, size = s.size || 20, media = d.media, pos = s.position, club = d.club || '우리 팀', r = d.records || {};
    var won = trophiesThisSeason(d);
    if (!d.seasonComplete) {
      // Mid-season: the story so far.
      if (media && pos && media - pos >= 5) return '개막 전 ' + media + '위 예상, 지금은 ' + pos + '위 — 반란이 진행 중';
      if (media && pos && pos - media >= 5) return '기대는 ' + media + '위, 지금은 ' + pos + '위 — 반등이 필요한 시즌';
      if (pos === 1) return '선두를 달리는 중 — 끝까지 지켜낼 수 있을까';
      if (pos && pos > size - 3) return '강등권과의 싸움 — 남은 경기가 전부';
      return '지금 ' + (pos || '?') + '위 — 아직 쓰이는 중인 시즌';
    }
    if (pos === 1) return s.lost === 0 ? '단 한 번도 지지 않은 무적의 우승 시즌' : '정상에 선 시즌 — ' + club + '의 해';
    if (won) return won + '개의 트로피를 들어 올린 시즌';
    if (media && pos && media - pos >= 6) return '개막 전 ' + media + '위 후보, ' + pos + '위로 끝난 반란의 시즌';
    if (media && pos && pos - media >= 6) return '기대는 ' + media + '위, 결과는 ' + pos + '위 — 잊고 싶은 시즌';
    if (pos && pos > size - 3) return '강등이라는 아픈 결말 — 다시 일어서야 할 시즌';
    if ((r.longestWin || 0) >= 6) return r.longestWin + '연승의 기억이 남은 시즌';
    if ((r.cleanSheets || 0) >= Math.max(12, (s.played || 0) / 3)) return '무실점 ' + r.cleanSheets + '경기, 벽을 세운 시즌';
    return pos ? pos + '위, 다음을 준비한 시즌' : '한 시즌의 기록';
  }
  // ── Season column: a long read by an invented writer, a second opinion and a report card ──
  // Nobody here is a real person. The writer changes with the season so the voice stays fresh.
  var COLUMNISTS = [
    { k: 'fan', name: '박준수', role: '북쪽 스탠드 29년차 시즌권자 · 팬진 〈열두 번째 의자〉 편집장', icon: '🧣' },
    { k: 'tube', name: '풋볼한스푼', role: '구독자 48만 축구 유튜버 · 매주 금요일 라이브', icon: '📹' },
    { k: 'data', name: '한도윤', role: '데이터 분석가 · 연재 〈숫자는 거짓말을 안 한다〉', icon: '📊' },
    { k: 'scout', name: '레너드 플레처', role: '전직 1군 스카우트 · 경력 32년', icon: '🔭' }
  ];
  function letter(v, steps) { var L = ['A+', 'A', 'B+', 'B', 'C', 'D']; for (var i = 0; i < steps.length; i++) if (steps[i](v)) return L[i]; return 'F'; }
  function seasonColumnHtml(d, live, c) {
    var s = d.status || {}, r = d.records || {}, club = d.club || '우리 팀', N = s.size || 20, P = s.position, media = d.media;
    if (!s.played || !P) return '';
    var fin = !live && d.seasonComplete, played = s.played, W = s.won || 0, D = s.drawn || 0, L = s.lost || 0, GF = s.goalsFor || 0, GA = s.goalsAgainst || 0, pts = s.points || 0;
    var over = media ? media - P : 0, nm = function (p) { return p ? lastName(p.name) : ''; };
    var kind = fin && P === 1 ? 'title' : P > N - 3 ? 'releg' : media && over >= 4 ? 'surprise' : media && over <= -4 ? 'flop' : 'solid';
    var seed = seedOf((d.season || '') + club + 'col'), w = COLUMNISTS[seed % COLUMNISTS.length];
    var V = function (o) { return o[w.k]; }, Jc = function (a, b) { return jos(club, a, b); }, now = fin ? '최종' : '지금';
    var place = function (m) { return m.home ? '홈' : '원정'; }, sc = function (m) { return m.gf + '-' + m.ga; };
    var paras = [], quote = '';
    // 1. The lede
    var lede = {
      fan: {
        title: '마지막 휘슬이 울렸을 때, 나는 옆자리의 모르는 사람과 끌어안고 있었다. 29년 동안 이 스탠드에 앉았지만 이런 봄은 손에 꼽는다. ' + N + '개 팀 중 맨 꼭대기, 승점 ' + pts + '. ' + Jc('이', '가') + ' 해냈다.',
        surprise: '개막 전, 전문가들은 우리를 ' + media + '위쯤에 놓았다. 솔직히 나도 크게 다르지 않았다. 그런데 ' + (fin ? '시즌이 끝난 지금' : '지금') + ' 우리는 ' + P + '위에 서 있다. 29년차 시즌권자로서 말하자면, 이런 배신은 언제든 환영이다.',
        flop: '개막 전 다들 ' + media + '위 정도는 할 거라고 했다. 그리고 ' + (fin ? '우리는 ' + P + '위로 시즌을 마쳤다' : '지금 우리는 ' + P + '위다') + '. 스탠드에서 들리던 노래가 ' + (fin ? '시즌 막판엔' : '요즘은') + ' 한숨으로 바뀌었다.',
        releg: fin ? '이 글을 쓰는 데 사흘이 걸렸다. ' + P + '위. 숫자를 적는 것만으로도 손이 무겁다. 그래도 써야 한다. 그게 이 자리를 지켜 온 사람의 몫이니까.' : P + '위, 강등권. 매 경기가 결승전이라는 말을 이렇게 실감한 시즌은 처음이다. 경기 전날 밤잠을 설치는 게 일상이 됐다.',
        solid: P + '위, 승점 ' + pts + '. 누군가에겐 평범한 숫자겠지만, 매주 이 스탠드에 앉았던 사람에게 ' + (fin ? '이번 시즌은' : '지금까지의 시즌은') + ' 결코 평범하지 않았다.'
      },
      tube: {
        title: '여러분, 저 오늘 목 다 쉬었습니다 ㅋㅋ ' + club + ' 우승입니다!! ' + W + '승 ' + D + '무 ' + L + '패, 승점 ' + pts + '. 썸네일 문구는 이미 정했어요. "이게 되네?"',
        surprise: '개막 전 제 순위 예측 영상 기억하시는 분? 네, ' + club + ' ' + media + '위라고 했던 그 영상요… 댓글창 지금 난리 났습니다 ㅋㅋ ' + now + ' ' + P + '위. 오늘은 사과부터 하고 시작할게요.',
        flop: '오늘 영상은 좀 무겁게 갑니다. ' + club + ', 개막 전 기대치 ' + media + '위. ' + now + ' ' + P + '위. 댓글 1위가 "도대체 뭐가 문제냐"더라고요. 하나씩 뜯어보겠습니다.',
        releg: '솔직히 이 영상은 안 찍고 싶었어요. ' + club + ' ' + P + '위… ' + (fin ? '강등권에서 시즌이 끝났습니다.' : '지금 강등권입니다.') + ' 그래도 할 말은 해야죠. 끝까지 봐 주세요.',
        solid: club + ' ' + (fin ? '시즌 결산' : '중간 점검') + ' 들어갑니다! ' + P + '위, 승점 ' + pts + '. 조회수 터질 만한 시즌이었냐고요? 음… 같이 보시죠 ㅋㅋ'
      },
      data: {
        title: Jc('의', '의') + ' 시즌을 숫자로 요약하면 이렇다. ' + played + '경기 ' + W + '승 ' + D + '무 ' + L + '패, 승점 ' + pts + '(경기당 ' + num(s.ppg, 2) + '), 득실 ' + GF + '-' + GA + '. 순위는 1위. 리그에서 가장 많은 승점을 쌓은 팀에게 운이라는 단어는 어울리지 않는다.',
        surprise: Jc('의', '의') + ' ' + (fin ? '시즌' : '시즌 현재까지') + '을 숫자로 요약하면 이렇다. ' + played + '경기 ' + W + '승 ' + D + '무 ' + L + '패, 승점 ' + pts + ', 득실 ' + GF + '-' + GA + '. 개막 전 예상 ' + media + '위와 실제 ' + P + '위의 차이는 ' + over + '계단으로, 이번 시즌 가장 큰 예측 오차 가운데 하나다.',
        flop: Jc('의', '의') + ' ' + (fin ? '시즌' : '시즌 현재까지') + '을 숫자로 요약하면 이렇다. ' + played + '경기 ' + W + '승 ' + D + '무 ' + L + '패, 승점 ' + pts + ', 득실 ' + GF + '-' + GA + '. 예상(' + media + '위) 대비 ' + (-over) + '계단 아래. 원인은 데이터에 분명히 남아 있다.',
        releg: Jc('의', '의') + ' ' + (fin ? '시즌' : '시즌 현재까지') + '을 숫자로 요약하면 이렇다. ' + played + '경기 ' + W + '승 ' + D + '무 ' + L + '패, 승점 ' + pts + ', 득실 ' + GF + '-' + GA + ', 순위 ' + P + '위. 하위권이라는 결과는 한두 경기의 불운으로 설명되지 않는다.',
        solid: Jc('의', '의') + ' ' + (fin ? '시즌' : '시즌 현재까지') + '을 숫자로 요약하면 이렇다. ' + played + '경기 ' + W + '승 ' + D + '무 ' + L + '패, 승점 ' + pts + '(경기당 ' + num(s.ppg, 2) + '), 득실 ' + GF + '-' + GA + ', 순위 ' + P + '위. 무난해 보이는 숫자 뒤에 다음 시즌의 단서가 숨어 있다.'
      },
      scout: {
        title: '32년 동안 경기장 구석에서 선수들을 지켜봤다. 순위표보다 먼저 보는 건 공을 잃었을 때 선수들의 표정이다. 올 시즌 ' + Jc('은', '는') + ' 그 표정이 거의 무너지지 않았다. 우승은 그 결과일 뿐이다.',
        surprise: '32년 동안 경기장 구석에서 선수들을 지켜봤다. ' + media + '위 후보라던 팀이 ' + P + '위. 나는 시즌 초반 노트에 이미 적어 두었다. "이 팀은 눈빛이 다르다."',
        flop: '32년 동안 경기장 구석에서 선수들을 지켜봤다. 기대치 ' + media + '위, 결과 ' + P + '위. 재능은 충분했다. 부족했던 건 재능이 아닌 다른 것이었다.',
        releg: '32년 동안 경기장 구석에서 선수들을 지켜봤다. ' + P + '위. 내가 본 이 팀은 너무 자주 고개를 숙였다. 실점 뒤 5분이 늘 가장 위험했다.',
        solid: '32년 동안 경기장 구석에서 선수들을 지켜봤다. ' + P + '위는 정직한 순위다. 이 팀은 딱 보여 준 만큼 받아 갔다. 더도 덜도 아니게.'
      }
    };
    paras.push(V(lede)[kind]);
    // 2. The arc of the season
    var rounds = ((d.chart && d.chart.rounds) || []).filter(function (x) { return x.pos; });
    if (rounds.length >= 6) {
      var early = rounds[Math.floor(rounds.length / 4)].pos, half = rounds[Math.floor(rounds.length / 2)].pos;
      var hi = Math.min.apply(null, rounds.map(function (x) { return x.pos; })), lo = Math.max.apply(null, rounds.map(function (x) { return x.pos; }));
      var arc = '시즌 초반 ' + early + '위, 반환점 ' + half + '위, ' + now + ' ' + P + '위. ';
      var trend = early - P >= 3 ? 'up' : P - early >= 3 ? 'down' : 'flat';
      arc += V({
        fan: { up: '시즌이 갈수록 팀이 단단해지는 게 스탠드에서도 느껴졌다. 원정 버스 안의 공기부터 달라졌다.', down: '좋았던 출발이 기억나서 더 아프다. 그때는 다들 올해는 다르다고 했다.', flat: '롤러코스터는 없었다. 그게 이 팀의 장점이자 아쉬움이었다.' },
        tube: { up: '순위 그래프 보시면 완전 우상향이에요. 주식이었으면 풀매수 각 ㅋㅋ', down: '초반에 "올해는 다르다" 영상 찍은 사람… 네, 접니다 ㅠㅠ', flat: '순위 그래프가 거의 일직선이에요. 심장 건강엔 좋았습니다 ㅋㅋ' },
        data: { up: '초반 대비 ' + (early - P) + '계단 상승. 후반기 경기력이 시즌 전체를 끌어올렸다.', down: '초반 대비 ' + (P - early) + '계단 하락. 체력 관리와 로테이션을 다시 들여다볼 필요가 있다.', flat: '순위 변동 폭은 ' + hi + '위에서 ' + lo + '위 사이. 안정적이었지만 도약도 없었다.' },
        scout: { up: '시간이 갈수록 선수들이 서로의 움직임을 알기 시작했다. 좋은 팀이 되어 가는 과정은 늘 이렇게 보인다.', down: '초반의 에너지가 끝까지 이어지지 않았다. 결국 스쿼드 깊이의 문제다.', flat: '꾸준했다. 다만 꾸준함만으로는 한 단계 위로 올라설 수 없다.' }
      })[trend];
      if (hi < P && hi <= 4 && w.k !== 'data') arc += ' 한때 ' + hi + '위까지 올라갔던 기억은 오래 남을 것이다.';
      paras.push(arc);
    }
    // 3. The days that stay
    var bw = r.biggestWin, hd = r.heaviestDefeat, run = r.longestWin || 0, unb = r.longestUnbeaten || 0, m3 = '';
    if (bw || hd || run >= 3) {
      m3 = V({
        fan: (bw ? '가장 기억에 남는 날은 ' + place(bw) + ' ' + bw.opp + '전 ' + sc(bw) + '이다. 그날 집에 가는 길이 그렇게 짧을 수가 없었다. ' : '') + (hd ? '반대로 ' + hd.opp + '에게 ' + sc(hd) + '로 진 날은 지금도 꿈에 나온다. ' : '') + (run >= 3 ? run + '연승을 달리던 때엔 동네 술집 분위기까지 달라졌다.' : ''),
        tube: (bw ? '하이라이트 조회수 1위는 단연 ' + bw.opp + '전 ' + sc(bw) + '! 댓글에 "이게 우리 팀 맞냐"가 제일 많았어요 ㅋㅋ ' : '') + (hd ? hd.opp + '전 ' + sc(hd) + '는… 그 영상 썸네일은 제가 차마 못 만들었습니다. ' : '') + (run >= 3 ? '그리고 ' + run + '연승! 그때 라이브 동접 신기록 찍었어요.' : ''),
        data: (bw ? '최다 점수 차 승리는 ' + bw.opp + '전 ' + sc(bw) + ', ' : '') + (hd ? '최다 점수 차 패배는 ' + hd.opp + '전 ' + sc(hd) + '. ' : '') + '최다 연승 ' + run + ', 최다 무패 ' + unb + '경기, 무실점 ' + (r.cleanSheets || 0) + '경기, 무득점 ' + (r.failedToScore || 0) + '경기.',
        scout: (bw ? bw.opp + '전 ' + sc(bw) + ' 경기에서 이 팀의 가장 좋은 모습을 봤다. 그날은 모든 선수가 다음 동작을 알고 있었다. ' : '') + (hd ? hd.opp + '전 ' + sc(hd) + ' 패배는 수비 라인 간격이 무너진 전형적인 경기였다. 비디오를 몇 번이고 다시 봐야 할 경기다.' : '')
      });
      if (m3) paras.push(m3.trim());
    }
    // 4. The people
    var mvp = c.mvp, sco = c.scorer && c.scorer.goals ? c.scorer : null, mak = c.maker && c.maker.assists ? c.maker : null, yg = c.young, fl = c.flop && (!mvp || c.flop.name !== mvp.name) ? c.flop : null, iron = c.iron;
    if (mvp) {
      var p4 = V({
        fan: '올해의 선수를 하나만 고르라면 ' + jos(nm(mvp), '이다', '다') + '. 평점 ' + num(mvp.rating, 2) + ', ' + mvp.apps + '경기. 스탠드에서 가장 크게 불린 이름도 그였다.' + (sco && sco.name !== mvp.name ? ' 골은 ' + jos(nm(sco), '이', '가') + ' 책임졌다. ' + sco.goals + '골.' : '') + (yg ? ' 그리고 ' + yg.age + '세 ' + nm(yg) + '. 이 아이가 자라는 걸 지켜본 게 올 시즌 가장 큰 기쁨이었다.' : '') + (fl ? ' ' + nm(fl) + '에게는 미안하지만, 다음 시즌엔 더 많은 걸 보여 줘야 한다.' : ''),
        tube: 'MVP 투표 댓글 1위는 압도적으로 ' + jos(nm(mvp), '이었어요', '였어요') + ' (평점 ' + num(mvp.rating, 2) + ').' + (sco ? ' ' + nm(sco) + ' ' + sco.goals + '골은 진짜 효자 그 자체.' : '') + (mak ? ' ' + nm(mak) + ' 도움 ' + mak.assists + '개도 잊으면 안 되고요.' : '') + (yg ? ' 유스 ' + jos(nm(yg), '은', '는') + ' 벌써 "우리 애" 소리 듣는 중 ㅋㅋ' : ''),
        data: '팀 내 평점 1위는 ' + nm(mvp) + '(' + num(mvp.rating, 2) + ').' + (sco ? ' 득점 1위 ' + nm(sco) + '(' + sco.goals + '골' + (sco.minutes >= 450 ? ', 90분당 ' + num(sco.goals * 90 / sco.minutes, 2) : '') + ')' : '') + (mak ? ', 도움 1위 ' + nm(mak) + '(' + mak.assists + '개)' : '') + '.' + (iron && iron.minutes ? ' 출전 시간 1위는 ' + nm(iron) + '(' + num(iron.minutes) + '분)로, 이 팀의 기둥이 누구인지 보여 준다.' : '') + (fl ? ' 반대로 주전급 가운데 평점이 가장 낮았던 선수는 ' + nm(fl) + '(' + num(fl.rating, 2) + ')다.' : ''),
        scout: jos(nm(mvp), '은', '는') + ' 내가 본 이 팀 선수 가운데 판단이 가장 빨랐다. 공이 오기 전에 이미 답을 알고 있는 선수다.' + (yg ? ' ' + nm(yg) + '(' + yg.age + '세)는 아직 다듬을 게 많지만, 공을 받기 전에 고개를 드는 습관이 있다. 그건 가르칠 수 없는 것이다.' : '') + (fl ? ' ' + nm(fl) + '의 문제는 재능이 아니라 자신감이다.' : '')
      });
      paras.push(p4); quote = V({ fan: '스탠드에서 가장 크게 불린 이름은 ' + jos(nm(mvp), '이었다', '였다'), tube: nm(mvp) + ', 올해 우리 팀의 주인공', data: '평점 ' + num(mvp.rating, 2) + ' — ' + nm(mvp) + '의 시즌', scout: '공이 오기 전에 이미 답을 알고 있는 선수' });
    }
    // 5. The market
    var sign = c.sign || [], best = sign[0], worst = sign.length > 1 && sign[sign.length - 1].score <= 1 ? sign[sign.length - 1] : null;
    if (best) {
      var bn = lastName(best.t.player), wn = worst ? lastName(worst.t.player) : '';
      paras.push(V({
        fan: bn + ' 영입은 신의 한 수였다. 처음 이름을 들었을 땐 누군지도 몰랐는데.' + (worst ? ' ' + wn + '에 대해서는… 말을 아끼겠다.' : ''),
        tube: '이적시장 성적표! 베스트는 ' + bn + (best.t.fee ? ' (' + best.t.fee + ')' : '') + ', 이건 인정이죠.' + (worst ? ' 워스트는 ' + wn + '… 이 부분은 댓글로 토론해 주세요 ㅋㅋ' : ''),
        data: '영입 평가는 ' + bn + '(' + gradeInfo[best.key][1] + ') 쪽이 가장 높았다.' + (worst ? ' 가장 낮은 쪽은 ' + wn + '(' + gradeInfo[worst.key][1] + ')다.' : ''),
        scout: jos(bn, '은', '는') + ' 내가 리포트를 썼더라도 사인을 권했을 선수다.' + (worst ? ' ' + jos(wn, '은', '는') + ' 하이라이트 영상만 보고 데려온 티가 났다.' : '')
      }));
    }
    // 6. What next
    var gpg = GF / played, apg = GA / played, need = [];
    if (apg > 1.4) need.push('수비 조직'); if (gpg < 1.2) need.push('득점력'); if ((r.failedToScore || 0) > played / 4) need.push('결정력'); if (L > W) need.push('승부처의 집중력');
    var needTxt = need.length ? need.slice(0, 2).join('과 ') : '이 흐름을 지키는 것';
    var close = V({
      fan: kind === 'title' ? '이 시즌을 평생 기억하겠다. 고맙다, 우리 팀.' : fin ? '다음 시즌에도 나는 같은 자리에 앉아 있을 것이다. 그게 팬이니까.' : '남은 경기, 목이 쉴 때까지 노래하겠다. 끝날 때까지 끝난 게 아니다.',
      tube: fin ? '오늘 영상은 여기까지! 다음 시즌 개막 전 예측 영상에서 만나요. 이번엔 진짜 맞힙니다 ㅋㅋ' : '남은 시즌도 매주 라이브로 함께해요! 구독과 좋아요는 사랑입니다 🙏',
      data: '다음 과제는 분명하다. ' + needTxt + (need.length ? '이다.' : '. 숫자가 이미 길을 알려 주고 있다.'),
      scout: (fin ? '감독에게 줄 조언은 하나다. ' : '시즌은 아직 끝나지 않았다. ') + needTxt + (need.length ? '부터 손봐야 한다.' : '. 지금처럼만 하면 된다.')
    });
    paras.push(close);
    var heads = {
      fan: { title: '29년을 기다린 봄', surprise: '아무도 믿지 않았던 팀, 그래서 더 사랑스러운', flop: '기대가 컸기에 더 아팠던 시즌', releg: '그래도 나는 이 자리에 앉는다', solid: '평범해 보여도, 우리에겐 특별했던 한 해' },
      tube: { title: '[우승] 이게 되네? ' + club + ' 시즌 총정리', surprise: '[사과 방송] ' + media + '위라고 한 거 취소합니다', flop: '[긴급] ' + club + ', 도대체 뭐가 문제였나', releg: '[눈물] ' + club + ', 바닥에서 다시 시작', solid: '[' + (fin ? '결산' : '중간 점검') + '] ' + club + ' ' + P + '위, 이 정도면 성공?' },
      data: { title: '우승은 숫자로 증명됐다', surprise: '예측을 ' + over + '계단 뛰어넘은 시즌의 비밀', flop: (-over) + '계단의 낙차, 데이터가 말하는 원인', releg: '하위권의 숫자들', solid: P + '위, 숫자 뒤에 숨은 다음 시즌의 단서' },
      scout: { title: '챔피언의 눈빛', surprise: '나는 처음부터 이 팀을 적어 두었다', flop: '재능은 충분했다. 그런데', releg: '고개 숙인 시즌에서 찾은 희망', solid: '정직한 ' + P + '위' }
    };
    var title = V(heads)[kind], read = Math.max(2, Math.round(paras.join('').length / 450));
    var body = paras.map(function (t, i) { return '<p' + (i === 0 ? ' class="col-lede' + (/^[0-9\[("“]/.test(t) ? '' : ' cap') + '"' : '') + '>' + esc(t) + '</p>' + (i === 1 && quote ? '<blockquote class="col-pull">“' + esc(quote) + '”</blockquote>' : ''); }).join('');
    if (quote && paras.length < 3) body += '<blockquote class="col-pull">“' + esc(quote) + '”</blockquote>';
    var art = '<article class="col-art"><div class="col-kick">' + (fin ? '시즌 칼럼' : '중간 점검 칼럼') + ' · ' + esc(d.season || '') + ' · 읽는 데 ' + read + '분</div><h2 class="col-title">' + esc(title) + '</h2>'
      + '<div class="col-by"><span class="col-av">' + w.icon + '</span><span><b>' + esc(w.name) + '</b><small>' + esc(w.role) + '</small></span></div>' + body + '</article>';
    // A second opinion from someone who sees it differently.
    var o = w.k === 'data' || w.k === 'scout' ? COLUMNISTS[0] : COLUMNISTS[2], good = kind === 'title' || kind === 'surprise' || (kind === 'solid' && over >= 0);
    var counter = o.k === 'data'
      ? (good ? (apg > 1.2 ? '분위기는 좋지만 숫자는 냉정하다. 경기당 실점 ' + num(apg, 2) + '골은 위를 바라보는 팀치고 많다. 다음 시즌에도 이 득점력이 유지된다는 보장은 없다.' : '이번 시즌은 운이 아니었다. 경기당 실점 ' + num(apg, 2) + '골, 무실점 ' + (r.cleanSheets || 0) + '경기. 이런 수비는 다음 시즌에도 배신하지 않는다.')
        : '감정을 걷어 내고 보면 희망도 있다. ' + (gpg >= 1.3 ? '경기당 ' + num(gpg, 2) + '골의 득점력은 리그 중간 이상이다. 문제는 한쪽에만 있다.' : '무패 최장 ' + unb + '경기 같은 구간도 분명 있었다. 이 팀이 못하는 팀은 아니라는 뜻이다.'))
      : (good ? '숫자로는 설명이 안 되는 시즌이었다. ' + (mvp ? nm(mvp) + '의 이름이 울려 퍼질 때 스탠드의 그 소리를 데이터에 어떻게 담겠나.' : '그 함성을 데이터에 어떻게 담겠나.') : '숫자로만 보면 실패한 시즌이 맞다. 하지만 ' + (yg ? yg.age + '세 ' + nm(yg) : mvp ? nm(mvp) : '몇몇 선수') + '를 발견한 시즌을 실패라고만 부르고 싶지는 않다.');
    var aside = '<aside class="col-counter"><span class="col-av sm">' + o.icon + '</span><div><b>반대편 시선 · ' + esc(o.name) + '</b><small>' + esc(o.role) + '</small><p>' + esc(counter) + '</p></div></aside>';
    // The report card
    var kidsN = 0; try { kidsN = yTracks(d).filter(function (x) { return x.p && x.p.firstTeam && (x.p.mins || 0) > 0; }).length; } catch (e) { }
    var tw = []; try { tw = twAll(d).filter(function (x) { return x.club === d.club && x.season === d.season; }); } catch (e) { }
    var g = [
      ['공격', letter(gpg, [function (v) { return v >= 2.2; }, function (v) { return v >= 1.9; }, function (v) { return v >= 1.6; }, function (v) { return v >= 1.4; }, function (v) { return v >= 1.2; }, function (v) { return v >= 1.0; }]), '경기당 ' + num(gpg, 2) + '골'],
      ['수비', letter(apg, [function (v) { return v <= 0.7; }, function (v) { return v <= 0.9; }, function (v) { return v <= 1.1; }, function (v) { return v <= 1.3; }, function (v) { return v <= 1.5; }, function (v) { return v <= 1.8; }]), '경기당 ' + num(apg, 2) + '실점'],
      ['기대 대비', media ? letter(over, [function (v) { return v >= 6; }, function (v) { return v >= 3; }, function (v) { return v >= 1; }, function (v) { return v >= -1; }, function (v) { return v >= -3; }, function (v) { return v >= -5; }]) : '–', media ? '예상 ' + media + '위 → ' + P + '위' : '개막 전 예상 없음'],
      ['꾸준함', letter(unb, [function (v) { return v >= 12; }, function (v) { return v >= 9; }, function (v) { return v >= 6; }, function (v) { return v >= 4; }, function (v) { return v >= 3; }, function (v) { return v >= 2; }]), '최다 무패 ' + unb + '경기'],
      ['이적시장', tw.length ? tw[tw.length - 1].grade[0] : best ? (best.score >= 4 ? 'A' : best.score >= 3 ? 'B+' : 'B') : '–', tw.length ? tw.map(function (x) { return x.name; }).join(' · ') : best ? '최고 영입 ' + lastName(best.t.player) : '평가할 거래 없음'],
      ['유스', kidsN >= 3 ? 'A' : kidsN === 2 ? 'B+' : kidsN === 1 ? 'B' : 'C', kidsN ? '1군 데뷔 ' + kidsN + '명' : '1군에 올라온 유스 없음']
    ];
    var gp = { 'A+': 4.3, A: 4, 'B+': 3.3, B: 3, C: 2, D: 1, F: 0 }, ok = g.filter(function (x) { return gp[x[1]] != null; }), avg = ok.reduce(function (t, x) { return t + gp[x[1]]; }, 0) / Math.max(1, ok.length);
    var total = avg >= 4.15 ? 'A+' : avg >= 3.65 ? 'A' : avg >= 3.15 ? 'B+' : avg >= 2.5 ? 'B' : avg >= 1.5 ? 'C' : avg >= 0.5 ? 'D' : 'F';
    var card = '<div class="col-grades"><div class="cg-total"><span>종합</span><b class="cg-' + total.charAt(0) + '">' + total + '</b><small>' + esc(COLUMNISTS[2].name) + '의 성적표</small></div>'
      + g.map(function (x) { return '<div><span>' + x[0] + '</span><b class="cg-' + x[1].charAt(0).replace('–', 'n') + '">' + x[1] + '</b><small>' + esc(x[2]) + '</small></div>'; }).join('') + '</div>';
    return art + aside + card;
  }
  function seasonReviewHtml(d, live) {
    var s = d.status || {}, r = d.records || {}, sq = (d.squad || []).slice(), club = d.club || '우리 팀', size = s.size || 20;
    var pick = pickBy(seedOf((d.season || '') + club)), H = function (t, sm) { return '<h3 class="sr-h">' + t + (sm ? '<small>' + sm + '</small>' : '') + '</h3>'; };
    var crest = d.hasCrest ? '<img class="sr-crest" src="/img/crest?v=' + encodeURIComponent(club) + '" alt="" onerror="this.remove()">' : '';
    var face = function (p, cls) { return faceHtml(p.id, cleanName(p.name), cls || 'face'); };
    var regulars = sq.filter(function (p) { return p.apps >= Math.max(5, (s.played || 0) / 4); });
    var by = function (list, f) { return list.slice().sort(function (a, b) { return f(b) - f(a); })[0]; };
    var mvp = by(regulars.filter(function (p) { return p.rating; }), function (p) { return p.rating + (p.goals + p.assists) * 0.02; });
    var scorer = by(sq, function (p) { return p.goals * 100 - p.minutes / 10000; }), maker = by(sq, function (p) { return p.assists * 100 - p.minutes / 10000; });
    var rated = by(regulars, function (p) { return p.rating || 0; }), iron = by(sq, function (p) { return p.minutes || 0; });
    var young = by(regulars.filter(function (p) { return p.age && p.age <= 21 && (!mvp || p.name !== mvp.name) && (!rated || p.name !== rated.name); }), function (p) { return p.rating || 0; });
    var flop = regulars.filter(function (p) { return p.rating; }).sort(function (a, b) { return a.rating - b.rating; })[0];
    var sign = []; try { sign = gradeSignings(d).filter(function (x) { return x.key !== 'wait' && x.key !== 'gone'; }).sort(function (a, b) { return b.score - a.score; }); } catch (e) { }
    var award = function (icon, title, p, big, sub, cls) { return p ? '<div class="sr-award ' + (cls || '') + '"><span class="sr-aw-t">' + icon + ' ' + title + '</span>' + face(p, 'face lg') + '<b>' + esc(cleanName(p.name)) + '</b><em>' + big + '</em><small>' + (sub || '') + '</small></div>' : ''; };
    // Each box is the short version; "자세히" opens the tab with the whole story.
    var H2 = function (t, sm, go) { return '<h3 class="srv-h">' + t + (sm ? '<small>' + sm + '</small>' : '') + (go && !live ? '' : go ? '<button type="button" class="srv-more" data-goto="' + go + '">자세히 →</button>' : '') + '</h3>'; };
    var won = trophiesThisSeason(d);
    // ── Page 1: the season at a glance ──
    var hero = '<div class="srv-hero">' + crest + '<div class="srv-ttl"><span class="sr-kick">' + (live ? '⏳ 중간 결산 · ' + esc(ymd(d.gameDate)) + ' 기준' : '📖 시즌 결산') + ' · ' + esc(d.division || '') + '</span>'
      + '<h1>' + esc(d.season || '') + ' ' + esc(club) + '</h1><p class="sr-sub">“' + esc(seasonSubtitle(d)) + '”</p></div>'
      + '<div class="srv-final"><div class="pos"><b>' + (s.position || '?') + '<i>위</i></b><span>' + size + '팀 중</span></div><div><b>' + (s.points || 0) + '</b><span>승점</span></div><div><b>' + (s.won || 0) + '-' + (s.drawn || 0) + '-' + (s.lost || 0) + '</b><span>승-무-패</span></div><div><b>' + (s.goalsFor || 0) + ':' + (s.goalsAgainst || 0) + '</b><span>득실</span></div>'
      + (won ? '<div class="gold"><b>🏆 ' + won + '</b><span>트로피</span></div>' : '') + '</div></div>';
    var h = r.home || {}, a = r.away || {};
    var nums = '<div class="srv-nums">' + [['📐', '경기당 승점', num(s.ppg, 2)], ['🧱', '무실점', (r.cleanSheets || 0) + '경기'], ['🔥', '최다 연승', (r.longestWin || 0) + '연승'], ['🛡️', '최다 무패', (r.longestUnbeaten || 0) + '경기'],
      ['🥶', '무득점', (r.failedToScore || 0) + '경기'], ['🏠', '홈', (h.won || 0) + '승 ' + (h.drawn || 0) + '무 ' + (h.lost || 0) + '패'], ['✈️', '원정', (a.won || 0) + '승 ' + (a.drawn || 0) + '무 ' + (a.lost || 0) + '패'], ['🔮', '개막 전 예상', d.media ? d.media + '위 → ' + (s.position || '?') + '위' : '–']]
      .map(function (x) { return '<div><i>' + x[0] + '</i><span>' + x[1] + '</span><b>' + esc(String(x[2])) + '</b></div>'; }).join('') + '</div>';
    var xiBox = '', xi = seasonXI(d);
    if (xi) {
      var xrows = xiLayout(xi.xi, function (x) { return x; });
      xiBox = '<div class="srv-c srv-xi">' + H2('⭐ 시즌 베스트 11', esc(xi.formation || '') + (xi.games ? ' · ' + xi.games + '경기' : ''), 'squad') + '<div class="sr-pitch srv-pitch"><i class="pl-half"></i><i class="pl-circle"></i>' + xrows.map(function (row) {
        return '<div class="sr-row xy' + (row.merged ? ' stagger' : '') + '">' + row.map(function (c) { var x = c.it, dp = c.deep ? ' deep' : ''; return x.p ? '<div class="sr-pl' + dp + '"' + xiStyle(c) + ' data-pid="' + esc(x.p.name) + '">' + face(x.p, 'face sm') + '<b>' + esc(lastName(x.p.name)) + '</b><small>' + esc(x.pos) + ' · ' + rtText(x.p.rating) + '</small></div>' : '<div class="sr-pl empty' + dp + '"' + xiStyle(c) + '><b>–</b><small>' + esc(x.pos) + '</small></div>'; }).join('') + '</div>';
      }).join('') + '</div><p class="srv-note">가장 많이 쓴 전술에 시즌 평점이 가장 높은 선수를 세웠어요</p></div>';
    }
    var best = sign[0], worst = sign.length > 1 && sign[sign.length - 1].score <= 1 ? sign[sign.length - 1] : null;
    var bestP = best && sq.filter(function (p) { return cleanName(p.name) === cleanName(best.t.player); })[0], worstP = worst && sq.filter(function (p) { return cleanName(p.name) === cleanName(worst.t.player); })[0];
    var aw = function (icon, title, p, big, sub, cls) { return p ? '<div class="srv-aw ' + (cls || '') + '" data-pid="' + esc(p.name) + '"><i>' + icon + '</i>' + face(p, 'face') + '<span><small>' + title + '</small><b>' + esc(cleanName(p.name)) + '</b><em>' + (sub || '') + '</em></span><strong>' + big + '</strong></div>' : ''; };
    var awards = aw('👑', '시즌 MVP', mvp, mvp ? rtChip(mvp.rating) : '', mvp ? mvp.apps + '경기 · ' + mvp.goals + '골 ' + mvp.assists + '도움' : '', 'mvp')
      + aw('⚽', '득점왕', scorer && scorer.goals ? scorer : null, scorer ? scorer.goals + '골' : '', scorer ? scorer.apps + '경기' : '')
      + aw('🎯', '도움왕', maker && maker.assists ? maker : null, maker ? maker.assists + '도움' : '', maker ? maker.apps + '경기' : '')
      + aw('📈', '최고 평점', rated && (!mvp || rated.name !== mvp.name) ? rated : null, rated ? rtChip(rated.rating) : '', '꾸준함의 상징')
      + aw('🦾', '철강왕', iron && iron.minutes ? iron : null, iron ? num(iron.minutes) + '분' : '', iron ? iron.apps + '경기 출전' : '')
      + aw('🌱', '영플레이어', young, young ? rtChip(young.rating) : '', young ? young.age + '세 · 21세 이하 최고' : '')
      + (bestP ? aw('💎', '최고의 영입', bestP, gradeInfo[best.key][1], esc(best.t.fee || '')) : '')
      + (worstP ? aw('💸', '워스트 영입', worstP, gradeInfo[worst.key][1], esc(worst.t.fee || ''), 'bad') : '')
      + aw('😓', '아쉬웠던 주전', flop && (!mvp || flop.name !== mvp.name) ? flop : null, flop ? rtChip(flop.rating) : '', '다음 시즌엔 반등을', 'bad');
    var awBox = '<div class="srv-c srv-aws">' + H2('🏅 시즌 시상식', '', 'records') + (awards || '<p class="empty">출전 기록이 더 쌓이면 시상식이 열려요.</p>') + '</div>';
    // Impact matches
    var games = []; try { games = seasonGames(d); } catch (e) { }
    var tbl = {}; (d.table || []).forEach(function (t) { tbl[t.team] = t.pos; });
    var bigW = games.filter(function (m) { return m.res === 'W' && m.gf - m.ga >= 3; }).sort(function (p, q) { return (q.gf - q.ga) - (p.gf - p.ga); }).slice(0, 2);
    var heavy = games.filter(function (m) { return m.res === 'L' && m.ga - m.gf >= 3; }).sort(function (p, q) { return (q.ga - q.gf) - (p.ga - p.gf); }).slice(0, 1);
    var giant = games.filter(function (m) { return m.res === 'W' && tbl[m.opp] && tbl[m.opp] <= 4 && tbl[m.opp] < (s.position || 99); }).slice(0, 2);
    var derby = d.extras && d.extras.rival && d.extras.rival.team, derbies = games.filter(function (m) { return m.opp === derby; }).slice(0, 2);
    var thriller = games.filter(function (m) { return m.gf + m.ga >= 6; }).slice(0, 1);
    var mrow = function (m, tag) { return '<div class="srv-m ' + (m.res === 'W' ? 'w' : m.res === 'L' ? 'l' : 'd') + '"><span>' + tag + '</span><b>' + (m.home ? '🏠 ' : '✈️ ') + esc(m.opp) + (tbl[m.opp] ? ' <i>' + tbl[m.opp] + '위</i>' : '') + '</b><em>' + m.gf + '-' + m.ga + '</em></div>'; };
    var imp = bigW.map(function (m) { return mrow(m, '💥 대승'); }).concat(giant.map(function (m) { return mrow(m, '⚡ 거인 사냥'); }), derbies.map(function (m) { return mrow(m, '⚔️ 더비'); }), thriller.map(function (m) { return mrow(m, '🎢 난타전'); }), heavy.map(function (m) { return mrow(m, '😱 대패'); }));
    if (!imp.length && (r.biggestWin || r.heaviestDefeat)) { if (r.biggestWin) imp.push(mrow(r.biggestWin, '🥳 최고의 날')); if (r.heaviestDefeat) imp.push(mrow(r.heaviestDefeat, '😱 최악의 날')); }
    var rounds = ((d.chart && d.chart.rounds) || []).filter(function (x) { return x.pos; }), chart = '';
    if (rounds.length >= 3) {
      var CW = 520, CH = 120, px = function (i) { return 16 + i * (CW - 32) / Math.max(1, rounds.length - 1); }, py = function (p) { return 12 + (p - 1) * (CH - 24) / Math.max(1, size - 1); };
      var pts = rounds.map(function (x, i) { return px(i).toFixed(1) + ',' + py(x.pos).toFixed(1); }).join(' '), lastR = rounds[rounds.length - 1];
      chart = '<svg viewBox="0 0 ' + CW + ' ' + CH + '" class="srv-chart" preserveAspectRatio="none"><line x1="0" x2="' + CW + '" y1="' + py(1).toFixed(1) + '" y2="' + py(1).toFixed(1) + '" class="g"/><line x1="0" x2="' + CW + '" y1="' + py(size - 2).toFixed(1) + '" y2="' + py(size - 2).toFixed(1) + '" class="r"/><polyline points="' + pts + '"/><circle cx="' + px(rounds.length - 1).toFixed(1) + '" cy="' + py(lastR.pos).toFixed(1) + '" r="5"/></svg>'
        + '<div class="srv-chart-k"><span>1R</span><span>최고 ' + Math.min.apply(null, rounds.map(function (x) { return x.pos; })) + '위 · 최저 ' + Math.max.apply(null, rounds.map(function (x) { return x.pos; })) + '위</span><span>' + rounds.length + 'R</span></div>';
    }
    var side = '<div class="srv-c srv-side">' + H2('📊 숫자로 본 시즌', '', 'stats') + nums + (chart ? H2('📈 순위 흐름', '초록 선 1위 · 빨간 선 강등권') + chart : '') + (imp.length ? H2('🎬 임팩트 경기') + '<div class="srv-ms">' + imp.slice(0, 6).join('') + '</div>' : '') + '</div>';
    var page1 = hero + '<div class="srv-grid1">' + xiBox + awBox + side + '</div>';
    // ── Page 2: the column and the voices ──
    var colHtml = ''; try { colHtml = seasonColumnHtml(d, live, { mvp: mvp, scorer: scorer, maker: maker, young: young, flop: flop, iron: iron, sign: sign }); } catch (e) { diagNote('column ' + e); }
    var colParts = colHtml.split('<div class="col-grades">'), grades = colParts[1] ? '<div class="col-grades">' + colParts[1] : '';
    var wins = []; try { wins = twAll(d).filter(function (x) { return x.club === d.club && x.season === d.season; }); } catch (e) { }
    var market = wins.length || (d.market && d.market.net) ? H2('💼 이적시장', '', 'market') + '<div class="srv-tw">' + wins.map(function (w) { return '<div><span class="tw-g g' + esc(w.grade[0]) + '">' + esc(w.grade[0]) + '</span><b>' + esc(w.name) + '</b><small>영입 ' + w.buys.length + ' · 방출 ' + w.sells.length + ' · ' + esc(w.grade[1]) + '</small></div>'; }).join('')
      + (d.market && d.market.net ? '<div><span class="tw-g">💰</span><b>순지출 ' + esc(d.market.net) + '</b><small>지출 ' + esc(d.market.paid || '0') + ' · 수입 ' + esc(d.market.received || '0') + '</small></div>' : '') + '</div>' : '';
    var verdict = s.position === 1 ? ['우승팀다운 시즌이었어요. 인정합니다.', '챔피언은 숫자가 말해 줍니다.', '이 팀, 다음 시즌에도 무서울 겁니다.', '우승 축하 라이브 동접 신기록 찍었습니다 🏆', '샴페인은 제가 쏠게요!']
      : s.position && s.position > size - 3 ? ['변명의 여지가 없는 시즌이에요.', '구조부터 다시 짜야 합니다.', '공격진이 너무 무뎠어요.', '구독자분들도 말을 잃었습니다…', '내년엔 웃으면서 만나요.']
      : d.media && s.position && d.media - s.position >= 4 ? ['…인정할게요. 이번엔 제가 틀렸습니다.', '예상을 뒤집은 건 조직력이었어요.', '공격진이 시즌 내내 즐거웠어요.', '이 팀 영상은 조회수가 늘 잘 나왔어요 ㅋㅋ', '올해의 서프라이즈 팀!']
      : ['나쁘지 않았지만, 그 이상은 아니었어요.', '안정감은 생겼어요. 이제 한 단계 위를 봐야죠.', '득점 루트를 더 다양하게 가져가야 합니다.', '무난한 시즌… 내년엔 썸네일감 좀 주세요', '고생 많았어요, 다들!'];
    var studio = H2('🎙️ 스튜디오 한마디', '가상 해설진') + '<div class="srv-say">' + PUNDITS.map(function (p, i) { return '<div><i>' + p.icon + '</i><p><b>' + esc(p.name) + '</b>“' + esc(verdict[i]) + '”</p></div>'; }).join('') + '</div>';
    var fanSay = [
      ['🧓', '시즌권17년차', s.position && d.media && d.media - s.position >= 3 ? '17년 응원하면서 이런 시즌은 몇 번 없었다. 고맙다.' : '매년 그렇듯 희로애락이 다 있었던 시즌.'],
      ['📣', '북쪽스탠드', (r.longestWin || 0) >= 4 ? (r.longestWin + '연승 때 경기장 분위기는 평생 못 잊는다') : '다음 시즌엔 원정석도 꽉 채우자'],
      ['🧮', '전술충', '경기당 ' + num(s.ppg, 2) + '점, 득실 ' + ((s.goalsFor || 0) - (s.goalsAgainst || 0) >= 0 ? '+' : '') + ((s.goalsFor || 0) - (s.goalsAgainst || 0)) + '. 숫자가 이 시즌을 다 말해 준다.'],
      ['😍', (scorer && scorer.goals ? lastName(scorer.name) : '에이스') + '바라기', scorer && scorer.goals ? lastName(scorer.name) + ' ' + scorer.goals + '골! 올해의 선수는 무조건 우리 ' + lastName(scorer.name) : '올해의 선수 투표 기다린다'],
      ['🌱', '유스덕후', young ? young.age + '세 ' + jos(lastName(young.name), '이', '가') + ' 이렇게 클 줄은 몰랐지? 난 알았다.' : '내년엔 유스 하나 터지자 제발'],
      ['🌧️', '비관론자', s.position === 1 ? '우승했으니 이제 내려갈 일만 남았다(?)' : '그래도 내년엔 더 나빠질 수도 있다… 미리 마음의 준비']
    ];
    var fans = H2('💬 팬들의 시즌 소감') + '<div class="srv-say fans">' + fanSay.map(function (f) { return '<div><i>' + f[0] + '</i><p><b>' + esc(f[1]) + '</b>' + esc(f[2]) + '<u>♥ ' + (80 + seedOf(f[1] + d.season) % 900) + '</u></p></div>'; }).join('') + '</div>';
    var ach = (d.achievements && d.achievements.earned) || [];
    var kids = []; try { kids = yTracks(d).filter(function (x) { return x.p && x.p.firstTeam && (x.p.mins || 0) > 0; }).sort(function (p, q) { return (q.p.mins || 0) - (p.p.mins || 0); }).slice(0, 3); } catch (e) { }
    var extra = (ach.length ? H2('🏆 이번 시즌 업적', ach.length + '개', 'ach') + '<div class="rw-ach srv-ach">' + ach.slice(0, 10).map(function (x) { var t = tierInfo[x.tier] || ['', '', '🏅']; return '<span>' + t[2] + ' ' + esc(x.name) + '</span>'; }).join('') + (ach.length > 10 ? '<span>+' + (ach.length - 10) + '</span>' : '') + '</div>' : '')
      + (kids.length ? H2('🌱 유스의 시즌', '', 'youth') + kids.map(function (x) { return '<div class="sr-kid">' + youthFace(x.p) + '<b>' + esc(cleanName(x.p.name)) + '</b><small>' + x.p.age + '세 · ' + num(x.p.mins) + '분</small></div>'; }).join('') : '');
    var page2 = '<div class="srv-grid2"><div class="srv-c srv-col">' + H2('📝 시즌 칼럼', '가상 칼럼니스트 · 실제 인물이 아니에요') + (colParts[0] || '<p class="empty">경기가 더 쌓이면 칼럼이 실려요.</p>') + '</div>'
      + '<div class="srv-c srv-right">' + (grades ? H2('📋 시즌 성적표') + grades : '') + market + studio + '</div>'
      + '<div class="srv-c srv-right2">' + fans + extra + '</div></div>';
    var foot = '<p class="sr-foot">' + (live ? '시즌이 끝나면 이 결산이 그대로 보관돼요.' : '이 결산은 시즌이 끝난 날 그대로 보관된 기록이에요.') + ' 얼굴 사진은 게임이 켜져 있을 때만 보여요.</p>';
    return '<div class="srv">' + bookHtml('srv-' + (d.season || '') + (live ? '-live' : ''), [{ tab: '📊 한눈에 보기', html: page1 }, { tab: '📝 칼럼 · 이야기', html: page2 + foot }]) + '</div>';
  }
  function srKey(d) { return careerKey(d, 'reviews'); }
  function seasonReviewTick(d) {
    if (!d.seasonComplete) return;
    var all = loadJson(srKey(d), []), id = (d.club || '') + '|' + (d.season || '');
    if (all.some(function (x) { return x.id === id; })) return;
    var html = ''; try { html = seasonReviewHtml(d, false); } catch (e) { return; }
    all.push({ id: id, season: d.season, club: d.club, pos: d.status && d.status.position, title: seasonSubtitle(d), html: html, at: d.gameDate });
    if (all.length > 25) all = all.slice(-25);
    saveJson(srKey(d), all);
    if (popOn('review')) summaryCard({ cls: 'rw-sum', go: '시즌 결산 보기', onGo: function () { openSeasonReview(state.data || d, id); },
      html: '<span class="cb-kicker">📖 시즌 결산</span><h2>' + esc(d.season || '') + ' ' + esc(d.club || '') + '</h2><p>“' + esc(seasonSubtitle(d)) + '”</p><div class="sum-big"><b>' + ((d.status && d.status.position) || '?') + '</b><span>위</span></div><p>⭐ 베스트 11 · 🏅 시상식 · 🎬 임팩트 경기 · 📝 칼럼 · 📋 성적표 · 💬 팬 소감</p>' });
  }
  function openSeasonReview(d, id) {
    var html, list = loadJson(srKey(d), []);
    if (id === 'live') html = seasonReviewHtml(d, true);
    else { var x = list.filter(function (r) { return r.id === id; })[0]; if (!x) return; html = x.html; }
    var old = document.querySelector('.sr-ov'); if (old) old.remove();
    var opts = '<option value="live">' + esc(d.season || '이번 시즌') + ' (' + (d.seasonComplete ? '지금' : '진행 중') + ')</option>' + list.slice().reverse().map(function (r) { return '<option value="' + esc(r.id) + '"' + (r.id === id ? ' selected' : '') + '>' + esc(r.season) + ' · ' + esc(r.club) + (r.pos ? ' · ' + r.pos + '위' : '') + '</option>'; }).join('');
    var ov = el('<div class="tw-ov sr-ov"><div class="tw-box sr-box"><div class="srv-bar"><select class="sr-pick">' + opts + '</select><button type="button" class="tw-x" aria-label="닫기">✕</button></div><div class="sr-page">' + html + '</div></div></div>').firstChild;
    document.body.appendChild(ov);
    var close = function () { ov.remove(); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    ov.querySelector('.sr-pick').onchange = function () { var v = this.value; close(); openSeasonReview(state.data || d, v); };
    ov.onclick = function (e) { if (e.target === ov || e.target.closest('.tw-x') || e.target.closest('[data-goto]')) close(); };
  }
  function seasonReviewCard(d) {
    var list = loadJson(srKey(d), []);
    return '<div class="card srcard"><h3>📖 시즌 결산<small>시즌이 끝나면 자동으로 만들어져 보관돼요</small></h3><div class="tw-list">'
      + '<button type="button" class="tw-row live" data-sropen="live"><span class="tw-g">' + (d.seasonComplete ? '📖' : '⏳') + '</span><span><b>' + esc(d.season || '') + ' ' + (d.seasonComplete ? '시즌 결산' : '중간 결산 (진행 중)') + '</b><small>' + esc(seasonSubtitle(d)) + '</small></span><em>보기 →</em></button>'
      + list.slice().reverse().slice(0, 8).map(function (r) { return '<button type="button" class="tw-row" data-sropen="' + esc(r.id) + '"><span class="tw-g">' + (r.pos || '?') + '</span><span><b>' + esc(r.season) + ' · ' + esc(r.club) + '</b><small>' + esc(r.title || '') + '</small></span><em>보기 →</em></button>'; }).join('') + '</div></div>';
  }
  document.addEventListener('click', function (e) {
    var t = e.target, b; if (!t.closest || !state.data) return;
    if ((b = t.closest('[data-sropen]'))) openSeasonReview(state.data, b.getAttribute('data-sropen'));
  });

  // ── Share card: a PNG drawn on a canvas (crest from this PC, no web fonts or outside images) ──
  function shareImage(d) {
    var W = 1200, H = 675, c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'), acc = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || '#e8c547';
    var font = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
    function draw(crest) {
      var g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0d1117'); g.addColorStop(1, '#1b2230'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = acc; x.globalAlpha = 0.16; x.beginPath(); x.arc(W - 120, 90, 320, 0, Math.PI * 2); x.fill(); x.globalAlpha = 1;
      x.fillStyle = acc; x.fillRect(0, 0, 12, H);
      if (crest) { try { x.drawImage(crest, 60, 52, 120, 120); } catch (e) { } }
      var s = d.status || {}, tx = crest ? 205 : 60;
      x.fillStyle = '#fff'; x.font = '900 54px ' + font; x.fillText(d.club || '', tx, 110);
      x.fillStyle = '#9aa4b2'; x.font = '600 24px ' + font; x.fillText([d.season, d.division].filter(Boolean).join(' · '), tx, 152);
      function box(bx, label, value, sub) {
        x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(bx, 220, 250, 150);
        x.fillStyle = '#9aa4b2'; x.font = '600 22px ' + font; x.fillText(label, bx + 22, 258);
        x.fillStyle = '#fff'; x.font = '900 52px ' + font; x.fillText(value, bx + 22, 320);
        x.fillStyle = '#9aa4b2'; x.font = '500 19px ' + font; x.fillText(sub || '', bx + 22, 352);
      }
      box(60, '리그 순위', s.position ? s.position + '위' : '–', s.size ? s.size + '팀 중' : '');
      box(330, '승점', s.points != null ? String(s.points) : '–', (s.played || 0) + '경기 ' + (s.won || 0) + '승 ' + (s.drawn || 0) + '무 ' + (s.lost || 0) + '패');
      box(600, '득점 · 실점', (s.goalsFor || 0) + ' : ' + (s.goalsAgainst || 0), '경기당 승점 ' + (s.ppg != null ? s.ppg.toFixed(2) : '–'));
      var lv = d.level; box(870, lv ? '감독 레벨' : '최근 폼', lv ? 'Lv.' + lv.level : (s.form || '–').slice(-5).replace(/W/g, '승').replace(/D/g, '무').replace(/L/g, '패'), lv ? (lv.title || '') : '');
      var sq = (d.squad || []).slice();
      var top = sq.slice().sort(function (a, b) { return b.goals - a.goals; })[0], ast = sq.slice().sort(function (a, b) { return b.assists - a.assists; })[0], rt = sq.filter(function (p) { return p.apps >= 5; }).sort(function (a, b) { return b.rating - a.rating; })[0];
      x.font = '700 26px ' + font; var ly = 430;
      [['⚽ 최다 득점', top && top.goals ? top.name + ' ' + top.goals + '골' : '–'], ['🎯 최다 도움', ast && ast.assists ? ast.name + ' ' + ast.assists + '도움' : '–'], ['⭐ 최고 평점', rt ? rt.name + ' ' + (rt.rating || 0).toFixed(2) : '–']].forEach(function (r, i) {
        x.fillStyle = '#9aa4b2'; x.font = '600 22px ' + font; x.fillText(r[0], 60 + i * 370, ly);
        x.fillStyle = '#fff'; x.font = '800 28px ' + font; x.fillText(r[1].length > 18 ? r[1].slice(0, 17) + '…' : r[1], 60 + i * 370, ly + 40);
      });
      var got = yEarned(d), achN = ((d.achievements && d.achievements.earned) || []).length + Object.keys(got).length;
      x.fillStyle = acc; x.font = '800 24px ' + font; x.fillText('🏅 업적 ' + achN + '개 달성' + (d.trophyTotal ? '  ·  🏆 커리어 트로피 ' + d.trophyTotal + '개' : ''), 60, 560);
      var form = (s.form || '').slice(-5).split('');
      if (form.length) {
        x.fillStyle = '#9aa4b2'; x.font = '600 20px ' + font; x.fillText('최근 폼', 1120 - form.length * 52 - 90, 552);
        form.forEach(function (r, i) {
          var fx = 1120 - (form.length - i) * 52;
          x.fillStyle = r === 'W' ? '#3fbf7f' : r === 'L' ? '#e5604f' : '#8b95a5'; x.fillRect(fx, 522, 44, 44);
          x.fillStyle = '#fff'; x.font = '800 22px ' + font; x.textAlign = 'center'; x.fillText({ W: '승', D: '무', L: '패' }[r] || r, fx + 22, 552); x.textAlign = 'left';
        });
      }
      x.fillStyle = '#6b7685'; x.font = '600 20px ' + font; x.fillText((d.gameDate ? ymd(d.gameDate) + ' 기준 · ' : '') + 'Yagobi · FM27 시즌 결산 모드', 60, 630);
      c.toBlob(function (blob) {
        if (!blob) { toast('⚠️', '이미지를 만들지 못했어요', '잠시 뒤 다시 눌러 주세요.'); return; }
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Yagobi_' + (d.club || 'club') + '_' + (d.gameDate || '') + '.png';
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        toast('📷', '자랑 카드를 저장했어요', '다운로드 폴더를 확인해 주세요.');
      }, 'image/png');
    }
    if (d.hasCrest) { var img = new Image(); img.onload = function () { draw(img); }; img.onerror = function () { draw(null); }; img.src = '/img/crest?v=' + encodeURIComponent(d.club || ''); }
    else draw(null);
  }

  // ── Transfer report card: how each signing is doing for the money ──
  var gradeInfo = {
    jackpot: ['🤑', '대박', '거저 주워 온 보물', 'g-jackpot'], value: ['🎯', '가성비 갑', '이 가격에 이 활약?', 'g-value'],
    hit: ['🏆', '대성공', '돈값 그 이상', 'g-hit'], good: ['✅', '성공', '제 몫은 해요', 'g-good'],
    fine: ['👍', '쏠쏠', '싸게 데려와서 알차게', 'g-good'], even: ['😐', '본전', '딱 낸 만큼', 'g-even'],
    meh: ['😅', '아쉬움', '기대보다는 조금…', 'g-meh'], flop: ['📉', '실패', '이 돈이면…', 'g-flop'],
    bust: ['💸', '폭망', '이적료가 눈물 나요', 'g-bust'], disaster: ['🔥', '대폭망', '역대급 먹튀 후보', 'g-disaster'],
    wait: ['⏳', '판단 보류', '아직 경기가 적어요', 'g-wait'], gone: ['👋', '이미 떠남', '스쿼드에 없어요', 'g-wait'],
  };
  var gradeQuips = {
    jackpot: ['스카우트팀 보너스 줘야 해요', '이적료 대비 효율 리그 1위급', '다른 팀들이 땅을 치는 중'],
    value: ['단장님 협상 능력 인정', '가격표가 잘못 붙어 있던 선수', '팬들이 영입 영상 돌려봐요'],
    hit: ['팬들이 유니폼을 사기 시작했어요', '이 선수 없으면 어쩔 뻔했나', '이적료가 오히려 싸 보여요'],
    good: ['조용히 제 할 일 하는 타입', '믿고 쓰는 선수', '감독님 만족 중'],
    fine: ['알뜰살뜰 영입의 정석', '싸게 사서 잘 쓰는 중'],
    even: ['딱 계산대로', '나쁘지도 좋지도 않아요', '조금 더 보여 줘!'],
    meh: ['적응 기간이 길어지네요', '반전이 필요해요'],
    flop: ['팬 게시판이 시끄러워지는 중', '영수증 아직 있나요?', '환불 문의가 들어와요'],
    bust: ['이사회가 장부를 다시 보는 중', '이적료를 주급으로 나눠 보면…', '기자들이 냄새를 맡았어요'],
    disaster: ['벤치에서 가장 비싼 관중', '이적 시장 역사에 남을 실수', '팬들이 영입 발표 영상을 지웠어요'],
    wait: ['조금만 기다려 봐요', '데뷔를 기다리는 중'], gone: ['짧은 인연'],
  };
  function quip(key, name) { var list = gradeQuips[key] || ['']; var h = 0; for (var i = 0; i < (name || '').length; i++) h = (h * 31 + name.charCodeAt(i)) % 9973; return list[h % list.length]; }
  function gradeSignings(d) {
    var m = d.market || {}, squad = d.squad || [];
    var buys = (m.arrivals || []).filter(function (t) { return t.player; });
    if (!buys.length) return [];
    var fees = buys.filter(function (t) { return !t.loan && t.amount > 0; }).map(function (t) { return t.amount; });
    var top = Math.max.apply(null, fees.concat([1])), budget = m.transferBudgetStartRaw || 0;
    var big = Math.max(top * 0.6, budget * 0.25), cheap = Math.max(top * 0.2, budget * 0.06);
    var s = d.status || {}, late = s.size && s.played >= (s.size - 1);
    return buys.map(function (t) {
      var p = squad.filter(function (x) { return (t.id != null && x.id === t.id) || x.name === t.player; })[0];
      var tier = t.loan || t.free || !(t.amount > 0) ? 'free' : t.amount >= big ? 'big' : t.amount <= cheap ? 'cheap' : 'mid';
      var out = { t: t, p: p, tier: tier, key: 'wait', score: 0 };
      if (!p) { out.key = 'gone'; return out; }
      var apps = p.apps || 0, r = p.rating || 0, keeper = p.keeper || p.pos === 'GK';
      var gaPer = apps ? (p.goals + p.assists) / apps : 0, startShare = apps ? (p.starts || 0) / apps : 0;
      if (apps < 4) {
        out.key = late && tier === 'big' ? 'disaster' : late && tier === 'mid' ? 'bust' : 'wait';
        out.score = out.key === 'wait' ? 0 : -3; return out;
      }
      var perf = (r ? (r - 6.75) * 4 : 0) + (keeper ? 0 : gaPer * 2.2) + (startShare - 0.5) * 1.2 + Math.min(1, apps / 15) * 0.6;
      out.perf = perf;
      var k;
      if (perf >= 2.6) k = tier === 'free' || tier === 'cheap' ? 'jackpot' : 'hit';
      else if (perf >= 1.3) k = tier === 'free' || tier === 'cheap' ? 'value' : tier === 'mid' ? 'hit' : 'good';
      else if (perf >= 0.3) k = tier === 'free' || tier === 'cheap' ? 'fine' : tier === 'mid' ? 'good' : 'even';
      else if (perf >= -0.8) k = tier === 'big' ? 'flop' : tier === 'mid' ? 'meh' : 'even';
      else k = tier === 'big' ? (perf < -1.8 ? 'disaster' : 'bust') : tier === 'mid' ? 'flop' : 'meh';
      out.key = k;
      out.score = { jackpot: 5, hit: 4, value: 4, good: 3, fine: 3, even: 2, meh: 1, flop: 0, bust: -2, disaster: -3 }[k];
      return out;
    });
  }
  function signingReportCard(d) {
    var rows = gradeSignings(d);
    if (!rows.length) return '';
    var judged = rows.filter(function (x) { return x.key !== 'wait' && x.key !== 'gone'; });
    var avg = judged.length ? judged.reduce(function (a, x) { return a + x.score; }, 0) / judged.length : null;
    var gm = avg == null ? ['?', '아직 평가 전', '영입 선수들이 4경기 이상 뛰면 성적이 나와요.'] : avg >= 4 ? ['S', '이적시장의 신', '단장실에 동상 세워야 해요.'] : avg >= 3 ? ['A', '협상의 달인', '돈을 정말 잘 썼어요.'] : avg >= 2 ? ['B', '무난한 단장', '큰 실수 없이 알차게.'] : avg >= 1 ? ['C', '반반 단장', '성공과 실패가 섞여 있어요.'] : avg >= 0 ? ['D', '영수증 확인 필요', '돈 쓴 만큼 안 나와요.'] : ['F', '이적시장 흑역사', '이사회가 면담을 요청했어요…'];
    var sorted = judged.slice().sort(function (a, b) { return b.score - a.score || (b.perf || 0) - (a.perf || 0); });
    var best = sorted[0], worst = sorted.length > 1 ? sorted[sorted.length - 1] : null;
    var order = rows.slice().sort(function (a, b) { return (b.key === 'wait' || b.key === 'gone' ? -9 : b.score) - (a.key === 'wait' || a.key === 'gone' ? -9 : a.score) || (b.t.amount || 0) - (a.t.amount || 0); });
    var cards = order.map(function (x) {
      var g = gradeInfo[x.key], p = x.p, t = x.t, ai = aiSigning(d, t.player);
      var price = t.loan ? '임대' : t.free || !(t.amount > 0) ? '자유 이적' : (t.fee || '');
      var stat = p ? p.apps + '경기 · ' + (p.keeper || p.pos === 'GK' ? '' : p.goals + '골 ' + p.assists + '도움 · ') + (p.rating ? '평점 ' + num(p.rating, 2) : '평점 –') : '';
      return '<div class="sg ' + g[3] + '"' + (p ? ' data-pid="' + esc(p.name) + '"' : '') + '><div class="sg-top">' + faceHtml(t.id, t.player) + '<div class="sg-who"><b>' + esc(t.player) + '</b><em>' + esc(price) + (t.club ? ' · ' + esc(t.club) + '에서' : '') + '</em></div>'
        + '<span class="sg-grade"><i>' + g[0] + '</i>' + g[1] + '</span></div><div class="sg-stat">' + stat + '</div>'
        + (ai ? '<p class="sg-quip ai"><span class="ai-badge sm">AI</span><b>' + esc(ai.title || '') + '</b> ' + esc(ai.text || '') + '</p>' : '<p class="sg-quip">“' + esc(quip(x.key, t.player)) + '”</p>') + '</div>';
    }).join('');
    var spent = d.market && d.market.arrivalsTotal;
    return '<div class="card signings"><h3>영입 성적표<small>이적료 대비 활약 · 4경기 이상 뛴 선수부터 평가 · <button type="button" class="link" id="marketCard">📷 이적 시장 결산 카드 저장</button></small></h3>'
      + '<div class="sg-head"><div class="sg-gm"><span class="sg-letter">' + gm[0] + '</span><div><span>단장 평가</span><b>' + gm[1] + '</b><em>' + gm[2] + '</em></div></div>'
      + (best ? '<div class="sg-pick good"><span>🏅 최고의 영입</span><b>' + esc(best.t.player) + '</b><em>' + gradeInfo[best.key][0] + ' ' + gradeInfo[best.key][1] + '</em></div>' : '')
      + (worst && worst.score <= 1 ? '<div class="sg-pick bad"><span>🧾 최악의 영입</span><b>' + esc(worst.t.player) + '</b><em>' + gradeInfo[worst.key][0] + ' ' + gradeInfo[worst.key][1] + '</em></div>'
        : judged.length > 1 ? '<div class="sg-pick good"><span>😇 실패작 없음</span><b>모두 제 몫 이상</b><em>' + judged.length + '명 평가 완료</em></div>' : '')
      + (spent ? '<div class="sg-pick"><span>💰 영입 총액</span><b>' + esc(spent) + '</b><em>' + rows.length + '명</em></div>' : '') + '</div>'
      + '<div class="sg-grid">' + cards + '</div></div>';
  }

  // ── AI edition: the person's own AI writes for the dashboard ──
  function aiOn(d) { return !!(d && d.ai && d.ai.edition); }
  function aiAuto() { try { return localStorage.getItem('yagobi.aiauto') === 'on'; } catch (e) { return false; } }
  var aiState = { status: null, polling: null, lastState: null };
  function aiFetch(method, url) {
    return fetch(url, { method: method, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (s) { aiState.status = s; aiStatusChanged(s); return s; }).catch(function () { return null; });
  }
  function aiStatusChanged(s) {
    if (!s) return;
    var was = aiState.lastState; aiState.lastState = s.state;
    var wasAsking = aiState.lastAsk; aiState.lastAsk = s.asking || null;
    if (wasAsking && !s.asking) {
      if (s.answers && s.answers[wasAsking]) { toast('🤖', 'AI 답이 도착했어요', { diary: '다이어리 탭에서 감독의 일기를 읽어 보세요.', note: '감독 노트 아래에 조언이 달렸어요.', scout: '다음 상대 분석에 브리핑이 달렸어요.' }[wasAsking.split(':')[0]] || ''); playTone('up'); }
      else if (s.askError) toast('⚠️', 'AI 요청 실패', s.askError);
      rerenderAiViews();
    } else if (s.asking) { var btn = document.querySelector('.ai-ask.busy'); if (btn) btn.textContent = '✍️ 쓰는 중… ' + (s.askSeconds || 0) + '초'; }
    if (s.state === 'running' || s.state === 'queued' || s.asking) { if (!aiState.polling) aiState.polling = setInterval(function () { aiFetch('GET', '/api/ai'); }, 4000); }
    else if (aiState.polling) { clearInterval(aiState.polling); aiState.polling = null; }
    if ((was === 'running' || was === 'queued') && s.state === 'done') { toast('📰', 'AI 글이 도착했어요', '스토리 탭에서 기사·인터뷰·칼럼을 확인해 보세요.'); playTone('up'); }
    if ((was === 'running' || was === 'queued') && s.state === 'error') toast('⚠️', 'AI 글쓰기 실패', s.error || '잠시 뒤 다시 시도해 주세요.');
    var box = $('aiBox'); if (box && state.data) box.outerHTML = aiControlCard(state.data);
  }
  function aiWrite(auto) { return aiFetch('POST', '/api/ai/write' + (auto ? '?auto=1' : '')); }
  function aiControlCard(d) {
    if (!aiOn(d)) return '';
    var s = aiState.status || {}, busy = s.state === 'running' || s.state === 'queued';
    var line = busy ? '✍️ ' + esc(s.engine || 'AI') + '가 쓰는 중… ' + (s.seconds ? s.seconds + '초' : '') + ' <span class="ai-dots"><i></i><i></i><i></i></span>'
      : s.state === 'error' ? '⚠️ ' + esc(s.error || '실패했어요')
      : d.ai.writtenAt ? '마지막 글: ' + esc(d.ai.writtenAt) + (d.ai.engine ? ' · ' + esc(d.ai.engine) : '')
      : s.ready === false ? 'AI 도구를 찾지 못했어요. AI_연결_도우미.cmd를 먼저 실행해 주세요.' : '아직 AI가 쓴 글이 없어요.';
    return '<div class="card aibox slim" id="aiBox" title="신문 1면 · 팬 반응 · 기자회견 · 칼럼 · 상대 팬 반응 · 다큐 · 경기 기사 · 다음 경기 프리뷰 · 영입 한 줄 평 · 응원가를 내 AI가 써요. 내 PC의 AI 도구로만 써요."><div class="ai-head"><span class="ai-badge">AI</span><div><b>AI 기자실</b><span>' + line + '</span></div>'
      + '<button type="button" class="primary" data-ai="write"' + (busy ? ' disabled' : '') + '>' + (busy ? '쓰는 중…' : '✍️ 지금 쓰기') + '</button></div>'
      + '<label class="ai-auto"><input type="checkbox" data-ai="auto"' + (aiAuto() ? ' checked' : '') + '> 경기가 끝나면 자동으로 쓰기 <em>(경기 기사 · 프리뷰 · AI 사용량이 늘어요)</em></label>'
      + '<p class="ai-note">신문 1면 · 팬 반응 · 기자회견 · 칼럼 · 상대 팬 반응 · 다큐 · 경기 기사 · 다음 경기 프리뷰 · 영입 한 줄 평 · 응원가를 내 AI가 써요. 내 PC의 AI 도구로만 써요.</p></div>';
  }
  function aiPieceHtml(p, kicker) {
    if (!p) return '';
    return '<div class="ai-piece"><span>' + kicker + (p.about ? ' · ' + (state.data ? teamLogo(state.data, p.about, 'tlogo in') : '') + esc(p.about) : '') + '</span><b>' + esc(p.title || '') + '</b><p>' + esc(p.text || '') + '</p>' + (p.player ? '<em>⭐ ' + esc(p.player) + '</em>' : '') + '</div>';
  }
  function sameTeam(a, b) { a = (a || '').replace(/\s+/g, ''); b = (b || '').replace(/\s+/g, ''); return !!a && !!b && (a.indexOf(b) >= 0 || b.indexOf(a) >= 0); }
  function aiNewsCard(d) {
    if (!aiOn(d)) return '';
    var a = d.ai, last = (d.recent || [])[0], next = (d.next || [])[0];
    var lm = a.lastMatch && last && sameTeam(a.lastMatch.about, last.opp) ? a.lastMatch : null;
    var nm = a.nextMatch && next && sameTeam(a.nextMatch.about, next.opp) ? a.nextMatch : null;
    if (!lm && !nm && !a.chant) return '';
    return '<div class="card ainews"><h3>AI 매치 리포트<small>' + esc(a.engine || 'AI') + '</small></h3>' + aiPieceHtml(lm, '📰 경기 기사') + aiPieceHtml(nm, '🔭 다음 경기 프리뷰')
      + (a.chant ? '<div class="ai-chant"><span>🎶 응원가</span><p>' + esc(a.chant).replace(/\n/g, '<br>') + '</p></div>' : '') + '</div>';
  }
  function aiPreviewNote(d) {
    if (!aiOn(d) || !d.ai.nextMatch) return '';
    var next = (d.next || [])[0];
    if (!next || !sameTeam(d.ai.nextMatch.about, next.opp)) return '';
    return '<div class="card ainote"><span class="ai-badge sm">AI</span><div><b>' + esc(d.ai.nextMatch.title || '프리뷰') + '</b><p>' + esc(d.ai.nextMatch.text || '') + '</p></div></div>';
  }
  function aiInterviewCard(d) {
    var list = aiOn(d) && d.ai.interview; if (!list || !list.length) return '';
    return '<div class="card"><h3>기자회견<small>AI가 쓴 인터뷰</small></h3><div class="presser">' + list.map(function (x) {
      return '<div class="pq"><span>' + esc([fakeName(x.reporter), x.outlet].filter(Boolean).join(' · ')) + '</span><b>Q. ' + esc(x.q || '') + '</b><p>A. ' + esc(x.a || '') + '</p></div>';
    }).join('') + '</div></div>';
  }
  function aiColumnCard(d) {
    var c = aiOn(d) && d.ai.column; if (!c || !c.paragraphs || !c.paragraphs.length) return '';
    return '<div class="card aicolumn"><h3>' + esc(c.title || '칼럼') + '<small>' + esc([fakeName(c.columnist), c.outlet].filter(Boolean).join(' · ')) + '</small></h3>'
      + (c.pullquote ? '<blockquote>“' + esc(c.pullquote) + '”</blockquote>' : '') + c.paragraphs.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>';
  }
  function aiRivalCard(d) {
    var r = aiOn(d) && d.ai.rivals; if (!r || !r.length) return '';
    return '<div class="card"><h3>상대 팬 반응<small>우리에게 진 팀 팬들</small></h3><div class="rivalposts">' + r.map(function (x) {
      return '<div><span>' + esc(x.team || '') + ' 팬 · ' + esc(x.nick || '') + '</span><p>' + esc(x.text || '') + '</p></div>';
    }).join('') + '</div></div>';
  }
  function aiDocuCard(d) {
    var x = aiOn(d) && d.ai.documentary; if (!x || !x.title) return '';
    return '<div class="card docu"><span class="docu-k">YAGOBI ORIGINAL 다큐</span><h2>' + esc(x.title) + '</h2>' + (x.tagline ? '<p class="docu-t">' + esc(x.tagline) + '</p>' : '')
      + '<ol>' + (x.episodes || []).map(function (e) { return '<li><b>' + esc(e.q || '') + '</b><span>' + esc(e.a || '') + '</span></li>'; }).join('') + '</ol></div>';
  }
  function aiSigning(d, player) {
    if (!aiOn(d) || !d.ai.signings) return null;
    return d.ai.signings.filter(function (s) { return sameTeam(s.player, player); })[0] || null;
  }

  // ══ Manager's notes and the season diary (kept per save in this PC's Yagobi) ══
  function notesOf(d) { return loadJson(saveKey(d, 'notes').replace(/\|[^|]*$/, ''), []); }
  function saveNotes(d, list) { saveJson(saveKey(d, 'notes').replace(/\|[^|]*$/, ''), list); }
  function noteId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function addNote(d, text, remind) {
    text = (text || '').trim(); if (!text) return;
    var list = notesOf(d);
    list.unshift({ id: noteId(), text: text.slice(0, 300), date: d.gameDate || '', remind: remind || '', done: false, pin: false });
    saveNotes(d, list.slice(0, 200));
  }
  function noteRow(n, compact) {
    return '<div class="note' + (n.done ? ' done' : '') + (n.pin ? ' pinned' : '') + '" data-note="' + esc(n.id) + '">'
      + '<button type="button" class="nt-check" data-nact="done" title="완료">' + (n.done ? '✓' : '') + '</button>'
      + '<div class="nt-body"><p>' + esc(n.text) + '</p><span>' + (n.date ? ymd(n.date) + ' 작성' : '') + (n.remind ? ' · ⏰ ' + ymd(n.remind) + ' 알림' : '') + '</span></div>'
      + (compact ? '' : '<button type="button" class="nt-btn" data-nact="pin" title="고정">' + (n.pin ? '📌' : '📍') + '</button><button type="button" class="nt-btn" data-nact="del" title="삭제">🗑</button>') + '</div>';
  }
  function sortNotes(list) {
    return list.slice().sort(function (a, b) { return (a.done - b.done) || (b.pin - a.pin) || (b.date || '').localeCompare(a.date || ''); });
  }
  function noteInput(id, withDate) {
    return '<form class="nt-add" data-noteform="' + id + '"><input type="text" maxlength="300" placeholder="예: 1월 이적시장에 센터백 영입하기" aria-label="새 메모">'
      + (withDate ? '<label class="nt-when" title="이 게임 날짜가 되면 알려 줘요">⏰<input type="date" aria-label="알림 날짜"></label>' : '') + '<button type="submit" class="primary">추가</button></form>';
  }
  function notesCard(d) {
    var open = sortNotes(notesOf(d)).filter(function (n) { return !n.done; });
    return '<div class="card notes compact"><h3>📝 감독 노트<small><button type="button" class="linkbtn" data-goto="diary">전체 보기 →</button></small></h3>'
      + (open.length ? '<div class="nt-list">' + open.slice(0, 4).map(function (n) { return noteRow(n, true); }).join('') + '</div>' + (open.length > 4 ? '<p class="nt-more">+ ' + (open.length - 4) + '개 더</p>' : '') : '<p class="empty">계획이나 할 일을 적어 두면 여기 보여요.</p>')
      + noteInput('quick', false) + '</div>';
  }
  function notesFull(d) {
    var list = sortNotes(notesOf(d)), open = list.filter(function (n) { return !n.done; }), done = list.filter(function (n) { return n.done; });
    return '<div class="card notes"><h3>📝 감독 노트<small>이 세이브 전체 · 할 일 ' + open.length + '개</small></h3>' + noteInput('full', true)
      + (open.length ? '<div class="nt-list">' + open.map(function (n) { return noteRow(n, false) + noteAiHtml(d, n); }).join('') + '</div>' : '<p class="empty">아직 메모가 없어요. 영입 계획, 전술 아이디어, 다음 시즌 목표 등을 적어 보세요.</p>')
      + (done.length ? '<details class="nt-done"><summary>완료한 메모 ' + done.length + '개</summary><div class="nt-list">' + done.map(function (n) { return noteRow(n, false); }).join('') + '</div></details>' : '') + '</div>';
  }
  function noteAction(d, id, act) {
    var list = notesOf(d), n = list.filter(function (x) { return x.id === id; })[0]; if (!n) return;
    if (act === 'done') {
      n.done = !n.done;
      if (n.done) diaryAdd(d, { id: 'n:' + n.id, kind: 'note', icon: '📝', title: '노트 완료', text: n.text });
    } else if (act === 'pin') n.pin = !n.pin;
    else if (act === 'del') list = list.filter(function (x) { return x.id !== id; });
    saveNotes(d, list);
  }
  function checkReminders(d) {
    if (!d.gameDate) return;
    var list = notesOf(d), changed = false;
    list.forEach(function (n) {
      if (n.done || !n.remind || n.reminded || n.remind > d.gameDate) return;
      n.reminded = true; changed = true;
      toast('⏰', '감독 노트 알림', n.text, 'now'); playTone('up');
    });
    if (changed) saveNotes(d, list);
  }

  // ── The diary: what happened this season, written as it happens ──
  function diaryOf(d) { return loadJson(saveKey(d, 'diary'), []); }
  function diaryAdd(d, e, list) {
    var own = !list; list = list || diaryOf(d);
    if (list.some(function (x) { return x.id === e.id; })) return list;
    e.date = e.date || d.gameDate || ''; list.push(e);
    list.sort(function (a, b) { return (a.date || '').localeCompare(b.date || ''); });
    if (list.length > 400) list = list.slice(-400);
    if (own) saveJson(saveKey(d, 'diary'), list);
    return list;
  }
  function gameEntry(g) {
    var res = { W: '승', D: '무', L: '패' }[g.res] || '';
    var big = g.gf != null && g.ga != null && Math.abs(g.gf - g.ga) >= 3;
    var icon = g.res === 'W' ? (big ? '🔥' : '⚽') : g.res === 'L' ? (big ? '💥' : '😞') : '🤝';
    return { id: 'm:' + g.date + ':' + g.opp, kind: 'match', date: g.date, icon: icon, res: g.res, big: big, opp: g.opp, logo: g.logo,
      title: (g.home ? '홈' : '원정') + ' ' + g.opp + ' ' + (g.gf != null ? g.gf : '–') + '-' + (g.ga != null ? g.ga : '–') + ' ' + res + (g.penWin || g.penLoss ? ' (승부차기)' : ''),
      text: [g.comp, g.stage].filter(Boolean).join(' · ') };
  }
  function recordDiary(prev, d) {
    if (!d || !d.club) return;
    var list = diaryOf(d), first = !list.length, s = d.status || {}, p = (prev && prev.status) || {};
    // Matches (all the dashboard knows of; the first time this also fills in the recent past)
    (d.recent || []).slice().reverse().forEach(function (g) { if (g.res) list = diaryAdd(d, gameEntry(g), list); });
    // Signings and sales
    ((d.market && d.market.arrivals) || []).forEach(function (t) {
      if (!t.player) return;
      list = diaryAdd(d, { id: 'in:' + t.player, kind: 'transfer', icon: '✍️', pid: t.id, logo: t.clubId, date: t.date || (first ? '' : d.gameDate), title: t.player + ' 영입',
        text: (t.loan ? '임대' : t.free || !t.fee ? '자유 이적' : t.fee) + (t.club ? ' · ' + t.club + '에서' : '') }, list);
    });
    ((d.market && d.market.departures) || []).forEach(function (t) {
      if (!t.player) return;
      list = diaryAdd(d, { id: 'out:' + t.player, kind: 'transfer', icon: '👋', pid: t.id, logo: t.clubId, date: t.date || (first ? '' : d.gameDate), title: t.player + ' 이적',
        text: (t.loan ? '임대' : t.fee || '자유 이적') + (t.club ? ' · → ' + t.club : '') }, list);
    });
    // Cups: out, or won
    (d.cupRuns || []).forEach(function (c) {
      if (c.status === 'winner') list = diaryAdd(d, { id: 'cupw:' + c.name, kind: 'trophy', icon: '🏆', title: c.name + ' 우승!', text: '트로피를 들어 올렸어요' }, list);
      else if (c.status === 'out') list = diaryAdd(d, { id: 'cupo:' + c.name, kind: 'cup', icon: '🚪', title: c.name + ' 탈락', text: [c.outStage, c.outBy ? c.outBy + '에게' : '', c.outScore].filter(Boolean).join(' · ') }, list);
    });
    if (prev && prev.status && s.position && p.position && s.position !== p.position) {
      var up = s.position < p.position;
      list = diaryAdd(d, { id: 'pos:' + d.gameDate + ':' + s.position, kind: 'table', icon: up ? '📈' : '📉', title: '리그 ' + s.position + '위로 ' + (up ? '상승' : '하락'), text: p.position + '위 → ' + s.position + '위' + (s.points != null ? ' · 승점 ' + s.points : '') }, list);
      if (s.position === 1) list = diaryAdd(d, { id: 'top:' + d.gameDate, kind: 'table', icon: '👑', title: '리그 선두 등극!', text: '승점 ' + s.points }, list);
    }
    [3, 5, 7, 10, 15].forEach(function (n) { if (s.winRun >= n && (!prev || (p.winRun || 0) < n)) list = diaryAdd(d, { id: 'wr:' + n + ':' + d.gameDate, kind: 'streak', icon: '🔥', title: n + '연승 달성', text: '이 기세 그대로!' }, list); });
    [8, 12, 20].forEach(function (n) { if (s.unbeatenRun >= n && (!prev || (p.unbeatenRun || 0) < n)) list = diaryAdd(d, { id: 'ub:' + n + ':' + d.gameDate, kind: 'streak', icon: '🛡', title: n + '경기 무패', text: '쉽게 지지 않는 팀' }, list); });
    if (d.seasonComplete && s.position) list = diaryAdd(d, { id: 'end', kind: 'trophy', icon: '🏁', title: '시즌 종료 · 리그 ' + s.position + '위', text: (s.won || 0) + '승 ' + (s.drawn || 0) + '무 ' + (s.lost || 0) + '패 · 승점 ' + (s.points || 0) }, list);
    saveJson(saveKey(d, 'diary'), list);
  }
  var diaryKinds = [['all', '전체'], ['match', '경기'], ['table', '순위'], ['transfer', '이적'], ['ach', '업적'], ['trophy', '컵·트로피'], ['note', '노트·일기']];
  function diaryCard(d) {
    var all = diaryOf(d), kind = state.diaryKind || 'all';
    var list = all.filter(function (e) { return kind === 'all' || e.kind === kind || (kind === 'trophy' && e.kind === 'cup') || (kind === 'table' && e.kind === 'streak') || (kind === 'note' && e.kind === 'own'); });
    var games = all.filter(function (e) { return e.kind === 'match'; }), w = games.filter(function (e) { return e.res === 'W'; }).length;
    var head = '<div class="card diary"><h3>📔 시즌 다이어리<small>' + esc(d.season || '') + ' · ' + all.length + '개 기록 · 경기 ' + games.length + ' (' + w + '승)</small></h3>'
      + '<div class="segs">' + diaryKinds.map(function (k) { return '<button type="button" class="' + (kind === k[0] ? 'on' : '') + '" data-dkind="' + k[0] + '">' + k[1] + '</button>'; }).join('') + '</div>'
      + '<form class="nt-add dy-add" data-diaryform="1"><input type="text" maxlength="300" placeholder="오늘의 한 줄 일기 (예: 주장이 부상당했다. 플랜 B가 필요해)" aria-label="일기 쓰기"><button type="submit" class="primary">기록</button></form>';
    if (!list.length) return head + '<p class="empty">아직 기록이 없어요. 경기가 끝나거나 순위·이적·업적이 생기면 자동으로 적혀요.</p></div>';
    var byMonth = {}, order = [];
    list.slice().reverse().forEach(function (e) { var m = (e.date || '').slice(0, 7) || '날짜 없음'; if (!byMonth[m]) { byMonth[m] = []; order.push(m); } byMonth[m].push(e); });
    var body = order.map(function (m) {
      var label = /^\d{4}-\d{2}$/.test(m) ? m.slice(0, 4) + '년 ' + Number(m.slice(5)) + '월' : m;
      var es = byMonth[m], mw = es.filter(function (e) { return e.res === 'W'; }).length, md = es.filter(function (e) { return e.res === 'D'; }).length, ml = es.filter(function (e) { return e.res === 'L'; }).length;
      return '<div class="dy-month"><div class="dy-mhead"><b>' + label + '</b>' + (mw + md + ml ? '<span>' + mw + '승 ' + md + '무 ' + ml + '패</span>' : '') + '</div>'
        + (function () { if (kind !== 'all') return es; var out = [], run = null; es.forEach(function (e) { if (e.kind === 'ach') { if (run && run.date === e.date) { run.items.push(e); return; } run = { kind: 'achgroup', date: e.date, items: [e] }; out.push(run); } else { run = null; out.push(e); } }); return out.map(function (x) { return x.kind === 'achgroup' && x.items.length === 1 ? x.items[0] : x; }); })().map(function (e) {
          if (e.kind === 'achgroup') return '<div class="dy-e k-ach dy-grp"><span class="dy-ic">🏅</span><div><b>업적 ' + e.items.length + '개 달성</b><p class="dy-chips">' + e.items.map(function (x) { return '<span title="' + esc(x.text || '') + '">' + esc((x.title || '').replace(/^업적 달성\s*·\s*/, '')) + '</span>'; }).join('') + '</p></div><em>' + (e.date ? esc(ymd(e.date)) : '') + '</em></div>';
          var pic = '';
          if (e.kind === 'transfer' && e.pid != null) pic = faceHtml(e.pid, (e.title || '').replace(/ (영입|이적)$/, ''), 'face dy-pic');
          else if (e.kind === 'match') { var lg = e.logo != null ? e.logo : logoByTeam(d, e.opp); if (lg != null) pic = '<img class="dy-logo" src="/img/club/' + lg + '" alt="" onerror="this.remove()">'; }
          // A match: bigger, with the opponent's crest and the result's colour (win green, loss red, draw grey).
          if (e.kind === 'match') {
            var lg2 = e.logo != null ? e.logo : logoByTeam(d, e.opp);
            var sc = /(\d+)-(\d+)/.exec(e.title || ''), word = { W: '승', D: '무', L: '패' }[e.res] || '';
            return '<div class="dy-e dy-match res-' + esc(e.res || 'D') + (e.big ? ' big' : '') + '"><span class="dy-crest">' + (lg2 != null ? '<img src="/img/club/' + lg2 + '" alt="" onerror="this.replaceWith(document.createTextNode(\'⚽\'))">' : '⚽') + '</span>'
              + '<div><b>' + esc((e.title || '').replace(/\s*\d+-\d+\s*[승무패]?/, '')) + '</b>' + (e.text ? '<p>' + esc(e.text) + '</p>' : '') + '</div>'
              + (sc ? '<span class="dy-score">' + (word ? '<i>' + word + '</i>' : '') + sc[1] + '-' + sc[2] + '</span>' : '') + '<em>' + (e.date ? esc(ymd(e.date)) : '') + '</em></div>';
          }
          return '<div class="dy-e k-' + esc(e.kind) + (e.res ? ' r-' + e.res : '') + (e.big ? ' big' : '') + '"><span class="dy-ic">' + esc(e.icon || '•') + (pic ? '<span class="dy-badge">' + pic + '</span>' : '') + '</span><div><b>' + esc(e.title || '') + '</b>' + (e.text ? '<p>' + esc(e.text) + '</p>' : '') + '</div><em>' + (e.date ? esc(ymd(e.date)) : '') + '</em>'
            + (e.kind === 'own' ? '<button type="button" class="nt-btn" data-ddel="' + esc(e.id) + '" title="삭제">🗑</button>' : '') + '</div>';
        }).join('') + '</div>';
    }).join('');
    return head + '<div class="dy-tools"><button type="button" class="ghost" id="diaryText">📋 텍스트로 저장</button></div><div class="dy-list">' + body + '</div></div>';
  }
  function diaryText(d) {
    var lines = ['[' + (d.club || '') + ' ' + (d.season || '') + ' 시즌 다이어리]', ''];
    diaryOf(d).forEach(function (e) { lines.push((e.date ? ymd(e.date) + '  ' : '') + (e.icon || '') + ' ' + (e.title || '') + (e.text ? ' — ' + e.text : '')); });
    lines.push('', 'Yagobi · FM27 시즌 결산 모드');
    var blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/plain;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Yagobi_다이어리_' + (d.club || '') + '_' + (d.season || '').replace(/[\\/:*?"<>|]/g, '-') + '.txt';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    toast('📋', '다이어리를 저장했어요', '다운로드 폴더를 확인해 주세요.');
  }
  // The season at a glance beside the diary: each month's results as a bar, then the big moments.
  function diarySummaryCard(d) {
    var all = diaryOf(d), months = {}, order = [];
    all.forEach(function (e) { var m = (e.date || '').slice(0, 7); if (!/^\d{4}-\d{2}$/.test(m)) return; if (!months[m]) { months[m] = { w: 0, d: 0, l: 0, ach: 0, tr: 0 }; order.push(m); } var q = months[m]; if (e.kind === 'match') { if (e.res === 'W') q.w++; else if (e.res === 'L') q.l++; else q.d++; } else if (e.kind === 'ach') q.ach++; else if (e.kind === 'transfer') q.tr++; });
    order.sort(); if (!order.length) return '';
    var rows = order.slice(-10).reverse().map(function (m) { var q = months[m], n = q.w + q.d + q.l, pts = q.w * 3 + q.d;
      return '<div class="ds-row"><b>' + Number(m.slice(5)) + '월</b><div class="ds-bar">' + (n ? (q.w ? '<i class="W" style="flex:' + q.w + '"></i>' : '') + (q.d ? '<i class="D" style="flex:' + q.d + '"></i>' : '') + (q.l ? '<i class="L" style="flex:' + q.l + '"></i>' : '') : '') + '</div><span>' + (n ? q.w + '승 ' + q.d + '무 ' + q.l + '패' : '경기 없음') + '</span><em>' + (n ? '경기당 ' + num(pts / n, 2) + '점' : '') + '</em><u>' + (q.ach ? '🏅' + q.ach : '') + '</u><u>' + (q.tr ? '💼' + q.tr : '') + '</u></div>'; }).join('');
    var big = all.filter(function (e) { return e.big || e.kind === 'trophy' || e.kind === 'cup'; }).slice(-6).reverse();
    return '<div class="card"><h3>🗓️ 시즌 한눈에<small>최근 달이 위 · 🏅 업적 · 💼 이적</small></h3><div class="ds-list">' + rows + '</div>'
      + (big.length ? '<h4 class="ds-h">⭐ 큰 순간들</h4><div class="ds-big">' + big.map(function (e) { return '<div class="' + (e.res ? 'r' + e.res : '') + '"><i>' + esc(e.icon || '⭐') + '</i><span><b>' + esc(e.title || '') + '</b>' + (e.text ? '<small>' + esc(e.text) + '</small>' : '') + '</span><em>' + esc(md(e.date)) + '</em></div>'; }).join('') + '</div>' : '') + '</div>';
  }
  function renderDiary(d) {
    var v = $('view-diary');
    v.innerHTML = '<div class="cols diarycols"><div class="stack">' + safeCard(function () { return diaryCard(d); }) + '</div><div class="stack">' + safeCard(function () { return diarySummaryCard(d); }) + safeCard(function () { return diaryAiCard(d); }) + safeCard(function () { return notesFull(d); }) + '</div></div>';
    var b = $('diaryText'); if (b) b.onclick = function () { diaryText(d); };
  }
  function rerenderNotes() {
    var d = state.data; if (!d) return;
    redraw('diary', renderDiary, d); redraw('now', renderNow, d);
  }
  // Draws a tab again unless the person is typing in it (their text is kept).
  function redraw(view, fn, d) {
    var a = document.activeElement, box = $('view-' + view);
    if (a && box && box.contains(a) && /input|textarea/i.test(a.tagName) && a.value) return;
    try { fn(d); } catch (e) { }
  }

  // ── The next opponent, read from the table: form, attack, defence, what to watch ──
  function scoutCard(d) {
    var g = (d.next || [])[0]; if (!g) return '';
    var table = d.table || [], o = table.filter(function (r) { return r.team === g.opp; })[0], me = table.filter(function (r) { return r.mine; })[0];
    if (!o || !o.played) return '';
    function rank(key, desc) { var xs = table.filter(function (r) { return r.played; }).map(function (r) { return { t: r.team, v: r[key] / r.played }; }); xs.sort(function (a, b) { return desc ? b.v - a.v : a.v - b.v; }); for (var i = 0; i < xs.length; i++) if (xs[i].t === o.team) return i + 1; return null; }
    var n = table.length, gf = o.gf / o.played, ga = o.ga / o.played, ppg = o.points / o.played;
    var atk = rank('gf', true), def = rank('ga', false), leaky = rank('ga', true);
    var form = (o.form || '').slice(-5).split('').filter(Boolean), f5 = form.reduce(function (a, c) { return a + (c === 'W' ? 3 : c === 'D' ? 1 : 0); }, 0);
    var run = 0, runKind = form.length ? form[form.length - 1] : null; for (var i = form.length - 1; i >= 0 && form[i] === runKind; i--) run++;
    var tips = [];
    if (atk && atk <= 3) tips.push(['⚠️', '리그 득점 ' + atk + '위 공격력 — 수비 집중이 필요해요']);
    if (def && def <= 3) tips.push(['🧱', '최소 실점 ' + def + '위 짠물 수비 — 인내심 있게 두드려야 해요']);
    if (leaky && leaky <= 4) tips.push(['🎯', '실점이 많은 팀(최다 실점 ' + leaky + '위) — 적극적으로 나가 볼 만해요']);
    if (form.length >= 4 && f5 >= 12) tips.push(['📈', '최근 ' + form.length + '경기 승점 ' + f5 + ' — 상승세예요']);
    else if (form.length >= 4 && f5 <= 3) tips.push(['📉', '최근 ' + form.length + '경기 승점 ' + f5 + ' — 분위기가 안 좋아요']);
    if (run >= 3 && runKind === 'W') tips.push(['🔥', run + '연승 중인 팀이에요']);
    if (run >= 3 && runKind === 'L') tips.push(['🥶', run + '연패 중이에요 — 기회!']);
    if (me && me.pos && o.pos) { var gap = me.pos - o.pos; if (Math.abs(gap) >= 1) tips.push([gap > 0 ? '⬆️' : '⬇️', '우리보다 ' + Math.abs(gap) + '계단 ' + (gap > 0 ? '위' : '아래') + ' · 승점 차 ' + Math.abs((o.points || 0) - (me.points || 0))]); }
    var meets = (g.meetings || []).filter(function (m) { return m.res; });
    if (meets.length) tips.push(['🤜', '이번 시즌 맞대결 ' + meets.map(function (m) { return (m.home ? '홈 ' : '원정 ') + m.gf + '-' + m.ga; }).join(', ')]);
    if (!tips.length) tips.push(['🔎', '특별히 튀는 점이 없는 팀이에요 — 우리 축구만 하면 돼요']);
    function stat(label, value, sub) { return '<div class="sc-stat"><span>' + label + '</span><b>' + value + '</b><em>' + (sub || '') + '</em></div>'; }
    return '<div class="card scout"><h3>🔎 다음 상대 분석<small>' + (g.home ? '홈' : '원정') + ' · ' + esc(g.comp || '') + '</small></h3>'
      + '<div class="sc-head">' + clubLogo(o.logo != null ? o.logo : g.logo) + '<b>' + esc(o.team) + '</b><span>' + o.pos + '위 / ' + n + '</span>'
      + (form.length ? '<span class="sc-form">' + form.map(function (c) { return '<i class="' + c + '">' + { W: '승', D: '무', L: '패' }[c] + '</i>'; }).join('') + '</span>' : '') + '</div>'
      + '<div class="sc-stats">' + stat('경기당 승점', ppg.toFixed(2), o.won + '승 ' + o.drawn + '무 ' + o.lost + '패') + stat('경기당 득점', gf.toFixed(2), atk ? '리그 ' + atk + '위' : '') + stat('경기당 실점', ga.toFixed(2), def ? '적은 순 ' + def + '위' : '') + '</div>'
      + '<ul class="sc-tips">' + tips.slice(0, 5).map(function (t) { return '<li><span>' + t[0] + '</span>' + esc(t[1]) + '</li>'; }).join('') + '</ul>' + scoutAiHtml(d) + '</div>';
  }

  // ── AI edition: short pieces on request (a diary, advice on a note, a briefing) ──
  function aiAnswer(key) { var s = aiState.status; return s && s.answers ? s.answers[key] || null : null; }
  function aiAsking(key) { var s = aiState.status; return !!(s && s.asking && (!key || s.asking === key)); }
  function aiAsk(kind, id, text) {
    if (aiAsking()) { toast('⏳', 'AI가 다른 글을 쓰는 중이에요', '끝나면 다시 눌러 주세요.'); return; }
    fetch('/api/ai/ask', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: kind, id: id, text: text }) })
      .then(function (r) { return r.json(); }).then(function (s) {
        aiState.status = s; aiStatusChanged(s);
        if (s && s.askError) toast('⚠️', 'AI 요청 실패', s.askError);
        else toast('🤖', 'AI에게 물어봤어요', '답이 오면 알려 드릴게요.');
        rerenderAiViews();
      }).catch(function () { toast('⚠️', 'AI 요청 실패', '잠시 뒤 다시 시도해 주세요.'); });
  }
  function rerenderAiViews() {
    var d = state.data; if (!d) return;
    redraw('diary', renderDiary, d); redraw('now', renderNow, d); redraw('predict', renderPredict, d);
  }
  function aiAnswerHtml(a, cls) {
    if (!a) return '';
    var paras = (a.text || '').split(/\n\s*\n|\n/).filter(function (x) { return x.trim(); });
    return '<div class="ai-ans ' + (cls || '') + '"><div class="ai-ans-h"><span class="ai-badge sm">AI</span><b>' + esc(a.title || 'AI 답변') + '</b><em>' + esc([a.at ? ymd(a.at) : '', a.engine].filter(Boolean).join(' · ')) + '</em></div>'
      + paras.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('')
      + ((a.points || []).length ? '<ul>' + a.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
  }
  function aiAskButton(kind, id, label) {
    var key = kind + ':' + id, busy = aiAsking(key);
    return '<button type="button" class="ai-ask' + (busy ? ' busy' : '') + '" data-aiask="' + esc(kind) + '" data-aiid="' + esc(id) + '"' + (busy ? ' disabled' : '') + '>'
      + (busy ? '✍️ 쓰는 중… ' + ((aiState.status && aiState.status.askSeconds) || 0) + '초' : label) + '</button>';
  }
  // 1) The manager's diary, written by the AI from the season diary
  function diaryMonthKey(d) { return (d.gameDate || '').slice(0, 7); }
  function diaryAiCard(d) {
    if (!aiOn(d)) return '';
    var month = diaryMonthKey(d), mKey = 'diary:m' + month, sKey = 'diary:season';
    var am = aiAnswer(mKey), as = aiAnswer(sKey), show = state.diaryAi === 'season' ? as || am : am || as;
    return '<div class="card aidiary"><h3>🤖 감독의 일기<small>다이어리 기록으로 AI가 써요</small></h3><div class="ai-row">'
      + aiAskButton('diary', 'm' + month, '이번 달 일기 쓰기') + aiAskButton('diary', 'season', '시즌 전체 회고 쓰기')
      + (am && as ? '<button type="button" class="ghost sm" data-diaryai="' + (state.diaryAi === 'season' ? 'month' : 'season') + '">' + (state.diaryAi === 'season' ? '이번 달 일기 보기' : '시즌 회고 보기') + '</button>' : '') + '</div>'
      + (show ? aiAnswerHtml(show, 'paper-like') : '<p class="empty">버튼을 누르면 다이어리에 적힌 일들로 감독의 일기를 써 줘요.</p>') + '</div>';
  }
  function diaryAiText(d, which) {
    var month = diaryMonthKey(d);
    var list = diaryOf(d).filter(function (e) { return which === 'season' || (e.date || '').slice(0, 7) === month; });
    if (which !== 'season' && list.length < 3) list = diaryOf(d).slice(-25);
    return (which === 'season' ? '[시즌 전체]' : '[' + month + ' 한 달]') + '\n' + list.slice(-120).map(function (e) { return (e.date || '') + ' ' + (e.title || '') + (e.text ? ' — ' + e.text : ''); }).join('\n');
  }
  // 2) Advice on a manager's note
  function noteAiHtml(d, n) {
    if (!aiOn(d)) return '';
    var a = aiAnswer('note:' + n.id);
    return '<div class="nt-ai">' + aiAskButton('note', n.id, a ? '🤖 다시 물어보기' : '🤖 AI에게 조언 듣기') + (a ? aiAnswerHtml(a, 'small') : '') + '</div>';
  }
  // 3) The coach's briefing on the next opponent
  function scoutKey(d) { var g = (d.next || [])[0]; return g ? (g.date || '') + '-' + (g.opp || '') : 'none'; }
  function scoutAiHtml(d) {
    if (!aiOn(d) || !(d.next || [])[0]) return '';
    var a = aiAnswer('scout:' + scoutKey(d));
    return '<div class="sc-ai">' + aiAskButton('scout', scoutKey(d), a ? '🤖 브리핑 다시 받기' : '🤖 수석코치 AI 브리핑 받기') + (a ? aiAnswerHtml(a, 'small') : '') + '</div>';
  }

  // ── Small pictures by name: a player's face, a club's logo (hidden when missing) ──
  function playerByName(d, name) { var n = cleanName(name || ''); return (d.squad || []).filter(function (p) { return p.name === n || p.name === name; })[0] || null; }
  function faceByName(d, name, cls) { var p = playerByName(d, name); return faceHtml(p ? p.id : null, cleanName(name || ''), cls || 'face sm'); }
  function logoByTeam(d, team) {
    if (!team) return null;
    var r = (d.table || []).filter(function (x) { return x.team === team || sameTeam(x.team, team); })[0];
    if (r && r.logo != null) return r.logo;
    var g = (d.recent || []).concat(d.next || []).filter(function (x) { return x.opp === team; })[0];
    return g && g.logo != null ? g.logo : null;
  }
  function teamLogo(d, team, cls) { var id = logoByTeam(d, team); return id != null ? '<img class="' + (cls || 'tlogo') + '" src="/img/club/' + id + '" alt="" onerror="this.remove()">' : ''; }

  // ── Today's briefing on the first page: three short lines ──
  function daysBetween(a, b) { var x = Date.parse(a), y = Date.parse(b); return isNaN(x) || isNaN(y) ? null : Math.round((y - x) / 86400000); }
  function briefCard(d, aiHtml) {
    var s = d.status || {}, rows = [], today = d.gameDate, next = (d.next || [])[0];
    // 1) Today in one line
    var bits = [];
    if (next) {
      var dd = today && next.date ? daysBetween(today, next.date) : null;
      bits.push('<b>' + (dd === 0 ? '오늘' : dd != null && dd > 0 ? 'D-' + dd : '') + '</b> ' + teamLogo(d, next.opp, 'tlogo in') + esc(next.opp) + ' ' + (next.home ? '홈' : '원정') + (next.comp ? ' <span>(' + esc(next.comp) + ')</span>' : ''));
    }
    if (s.winRun >= 2) bits.push('<b class="up">' + s.winRun + '연승</b> 중');
    else if (s.unbeatenRun >= 3) bits.push('<b class="up">' + s.unbeatenRun + '경기 무패</b>');
    else if (s.form && /LL$/.test(s.form)) bits.push('<b class="dn">' + (s.form.match(/L+$/) || [''])[0].length + '연패</b> 중');
    var inj = (d.injuries || []).filter(function (i) { return i.player; });
    if (!inj.length) bits.push('부상자 없음');
    if (bits.length) rows.push(['📋', next ? '다음 경기' : '오늘', bits.join(' <i>·</i> '), 'top']);
    // 2) Injuries: who, how long, and whether a regular is out
    if (inj.length) {
      var squad = d.squad || [];
      var list = inj.slice().sort(function (a, b) { return (b.days || 0) - (a.days || 0); }).map(function (i) {
        var p = squad.filter(function (x) { return x.name === i.player; })[0], key = p && (p.starts >= 5 || p.apps >= 8);
        var back = i.days != null && i.days > 0 ? '복귀 약 D-' + i.days : i.duration ? esc(i.duration) : '';
        return '<span class="bf-inj' + (key ? ' key' : '') + '"' + (p ? ' data-pid="' + esc(p.name) + '"' : '') + '>' + faceHtml(p ? p.id : null, i.player, 'face xs') + (key ? '⭐' : '') + esc(i.player) + (i.what ? ' <em>' + esc(i.what) + '</em>' : '') + (back ? ' <em>' + back + '</em>' : '') + '</span>';
      });
      var keys = inj.filter(function (i) { var p = squad.filter(function (x) { return x.name === i.player; })[0]; return p && (p.starts >= 5 || p.apps >= 8); }).length;
      rows.push(['🩹', '부상자 ' + inj.length + '명', list.slice(0, 4).join('') + (list.length > 4 ? '<span class="bf-more">+' + (list.length - 4) + '명</span>' : ''), keys ? 'bad' : '', keys ? '주전 ' + keys + '명 이탈' : '']);
    }
    // 3) How busy the next days are
    if (today && (d.next || []).length) {
      var in7 = 0, in14 = 0;
      (d.next || []).forEach(function (g) { var n = daysBetween(today, g.date); if (n != null && n >= 0 && n < 7) in7++; if (n != null && n >= 0 && n < 14) in14++; });
      var gapDays = next && next.date ? daysBetween(today, next.date) : null;
      var text = in7 >= 3 ? '<b class="dn">7일 동안 ' + in7 + '경기</b> — 체력 관리와 로테이션을 추천해요'
        : in14 >= 4 ? '<b class="warn">14일 동안 ' + in14 + '경기</b> — 주전 체력을 미리 챙겨 두세요'
        : in7 === 2 ? '7일 동안 2경기 — 무난한 일정이에요'
        : gapDays != null && gapDays >= 7 ? '다음 경기까지 <b>' + gapDays + '일</b> — 훈련·회복하기 좋은 시간이에요'
        : '14일 동안 ' + in14 + '경기 — 여유 있는 일정이에요';
      rows.push(['📅', '일정', text, in7 >= 3 ? 'bad' : in14 >= 4 ? 'warn' : '', in7 >= 3 ? '빡빡해요' : in14 >= 4 ? '주의' : '']);
    }
    // 4) Promises still running, soonest first
    var prom = (d.promises || []).filter(function (p) { return p.ongoing; }).sort(function (a, b) { return (a.daysLeft == null ? 9999 : a.daysLeft) - (b.daysLeft == null ? 9999 : b.daysLeft); });
    if (prom.length) rows.push(['🤝', '약속 ' + prom.length + '건', prom.slice(0, 4).map(function (p) {
      var pl = (d.squad || []).filter(function (x) { return x.name === p.target; })[0], soon = p.daysLeft != null && p.daysLeft <= 14;
      return '<span class="bf-inj' + (soon ? ' key' : '') + '"' + (pl ? ' data-pid="' + esc(pl.name) + '"' : ' data-go="squad"') + (p.text ? ' title="' + esc(p.text) + '"' : '') + '>' + (p.target && p.target !== p.title ? '<b>' + esc(p.target) + '</b> ' : '') + esc(p.title || p.text || '') + ((!p.target || p.target === p.title) && p.title && p.text && p.text !== p.title ? ' <em class="bf-why">' + esc(p.text.length > 46 ? p.text.slice(0, 45) + '…' : p.text) + '</em>' : '') + (p.daysLeft != null ? ' <em>' + (p.daysLeft <= 0 ? '기한 지남' : p.daysLeft + '일 남음') + '</em>' : '') + '</span>';
    }).join('') + (prom.length > 4 ? '<span class="bf-more">+' + (prom.length - 4) + '건</span>' : ''), prom.some(function (p) { return p.daysLeft != null && p.daysLeft <= 14; }) ? 'warn' : '', prom.some(function (p) { return p.daysLeft != null && p.daysLeft <= 14; }) ? '기한 임박' : '']);
    // 5) Dressing room: voiced complaints, low morale, players who hardly play
    try {
      var chip = function (p, name, note, key) { return '<span class="bf-inj' + (key ? ' key' : '') + '"' + (p ? ' data-pid="' + esc(p.name) + '"' : '') + '>' + (p ? faceHtml(p.id, p.name, 'face xs', 'me') : '') + esc(lastName(name)) + ' <em>' + esc(note) + '</em></span>'; };
      var byName = {}; (d.squad || []).forEach(function (p) { byName[cleanName(p.name)] = p; });
      var seen = {}, room = [], MF = dkMinuteRows(d).flagged;
      (d.issues || []).slice().sort(function (x, y) { return (y.level || 0) - (x.level || 0); }).forEach(function (i) { if (!i.player || seen[i.player]) return; seen[i.player] = 1; var t = (i.text || '').replace(/에 불만이 있어요$|이 있어요$/, ' 불만').slice(0, 14); room.push([chip(byName[cleanName(i.player)], i.player, t + (i.severity ? ' · ' + i.severity : ''), (i.level || 0) >= 3), (i.level || 0) >= 3]); });
      (d.squad || []).filter(function (p) { return /poor|abysmal|very low|나쁨|낮음|최악|불만/i.test(p.morale || '') && !seen[p.name] && !seen[cleanName(p.name)]; }).slice(0, 4).forEach(function (p) { seen[p.name] = 1; room.push([chip(p, p.name, '사기 낮음', false), false]); });
      MF.filter(function (r) { return r.flag[1] === '불만이 쌓일 수 있어요' && !seen[r.p.name] && !seen[cleanName(r.p.name)]; }).forEach(function (r) { room.push([chip(r.p, r.p.name, '거의 못 뜀 · ' + r.flag[2].split(' · ')[0], false), false]); });
      if (room.length) { var hot = room.filter(function (x) { return x[1]; }).length; rows.push(['🚪', '라커룸 ' + room.length + '명', room.slice(0, 3).map(function (x) { return x[0]; }).join('') + (room.length > 3 ? '<span class="bf-more">+' + (room.length - 3) + '명</span>' : ''), hot ? 'bad' : 'warn', hot ? '심각 ' + hot + '명' : '']); }
      // 6) Overload: full matches in a row
      var over = MF.filter(function (r) { return r.flag[1] === '쉬게 해 주세요' || r.flag[1] === '노장 과부하'; });
      if (over.length) rows.push(['🔋', '과부하 ' + over.length + '명', over.slice(0, 3).map(function (r) { return chip(r.p, r.p.name, r.flag[2].replace(/^\d+세 · /, ''), r.flag[0] === 'bad'); }).join('') + (over.length > 3 ? '<span class="bf-more">+' + (over.length - 3) + '명</span>' : '') + '<button type="button" class="bf-go" data-godesk="mins">자세히 →</button>', 'warn', '쉬게 해 주세요']);
      // 7) Contracts of regulars ending within six months
      var maxMin = Math.max.apply(null, (d.squad || []).map(function (p) { return p.minutes || 0; }).concat([1]));
      var cons = (d.squad || []).map(function (p) { return { p: p, m: p.contract ? dkMonths(d, p.contract) : null }; }).filter(function (x) { return x.m != null && x.m >= 0 && x.m <= 6 && (x.p.minutes || 0) / maxMin >= 0.3; }).sort(function (x, y) { return x.m - y.m; });
      if (cons.length) rows.push(['📝', '계약 임박 ' + cons.length + '명', cons.slice(0, 3).map(function (x) { return chip(x.p, x.p.name, x.m < 1 ? '이번 달 만료' : Math.round(x.m) + '개월 남음', x.m <= 3); }).join('') + (cons.length > 3 ? '<span class="bf-more">+' + (cons.length - 3) + '명</span>' : '') + '<button type="button" class="bf-go" data-godesk="alert">자세히 →</button>', cons[0].m <= 3 ? 'bad' : 'warn', cons[0].m <= 3 ? '3개월 이내' : '']);
    } catch (e) { }
    if (!rows.length) return '';
    var left = rows.map(function (r) { return '<div class="bf-row' + (r[3] ? ' lv-' + r[3] : '') + '"><span class="bf-ic">' + r[0] + '</span><span class="bf-k">' + r[1] + (r[4] ? '<u>' + r[4] + '</u>' : '') + '</span><div class="bf-v">' + r[2] + '</div></div>'; }).join('');
    var three = nextThree(d);
    return '<div class="card brief' + (three ? ' with-next' : '') + (aiHtml ? ' with-ai' : '') + '"><div class="bf-main">' + left + '</div>' + (aiHtml ? '<div class="bf-ai">' + aiHtml + '</div>' : '') + three + '</div>';
  }

  // The next three matches beside the briefing: opponent, home or away, date, days to go and the rest between games.
  function nextThree(d) {
    var games = (d.next || []).filter(function (g) { return g && g.opp; }).slice(0, 4), past = (d.recent || []).filter(function (g) { return g && g.opp; }).slice(0, 4);
    if (!games.length && !past.length) return '';
    var week = ['일', '월', '화', '수', '목', '금', '토'], prev = d.gameDate;
    var fmt = function (iso) { var dt = iso ? new Date(iso + 'T00:00:00') : null; return dt && !isNaN(dt.getTime()) ? (dt.getMonth() + 1) + '.' + ('0' + dt.getDate()).slice(-2) + ' (' + week[dt.getDay()] + ')' : ''; };
    var pastHtml = past.length ? '<div class="bf-col"><h4>최근 결과</h4>' + past.map(function (g) {
      return '<div class="nx-g past">'
        + '<span class="nx-when"><b>' + fmt(g.date) + '</b><em>' + (g.comp ? esc(g.comp) : '') + '</em></span>'
        + '<span class="nx-opp">' + teamLogo(d, g.opp, 'tlogo') + '<b>' + esc(g.opp) + '</b></span>'
        + '<span class="nx-meta"><i class="' + (g.home ? 'h' : 'a') + '">' + (g.home ? '홈' : '원정') + '</i><b class="nx-sc ' + esc(g.res || 'D') + '">' + g.gf + '-' + g.ga + '</b></span></div>';
    }).join('') + '</div>' : '';
    return '<div class="bf-next' + (pastHtml && games.length ? ' two' : '') + '">' + pastHtml + (games.length ? '<div class="bf-col"><h4>다음 일정</h4>' : '') + games.map(function (g, i) {
      var dt = g.date ? new Date(g.date + 'T00:00:00') : null, ok = dt && !isNaN(dt.getTime());
      var when = ok ? (dt.getMonth() + 1) + '.' + ('0' + dt.getDate()).slice(-2) + ' (' + week[dt.getDay()] + ')' : '';
      var toGo = d.gameDate && g.date ? daysBetween(d.gameDate, g.date) : null;
      var gap = prev && g.date ? daysBetween(prev, g.date) : null;
      prev = g.date || prev;
      var gapText = i === 0 ? (toGo === 0 ? '오늘' : toGo != null && toGo > 0 ? 'D-' + toGo : '') : gap != null && gap >= 0 ? '+' + gap + '일' : '';
      var tight = i > 0 && gap != null && gap <= 3;
      return '<div class="nx-g">'
        + '<span class="nx-when"><b>' + when + '</b><em title="' + esc((g.comp || '') + (g.stage ? ' · ' + g.stage : '')) + '"><i class="' + (tight ? 'tight' : '') + '">' + gapText + '</i>' + (g.comp ? (gapText ? ' · ' : '') + esc(g.comp) : '') + '</em></span>'
        + '<span class="nx-opp">' + teamLogo(d, g.opp, 'tlogo') + '<b>' + esc(g.opp) + '</b></span>'
        + '<span class="nx-meta"><i class="' + (g.home ? 'h' : 'a') + '">' + (g.home ? '홈' : '원정') + '</i></span></div>';
    }).join('') + (games.length ? '</div>' : '') + '</div>';
  }

  // ══ Trophy room: every trophy of the career, by kind, with this season's chances ══
  var trophyTiers = [['cont', '대륙 대회', '🌍'], ['league', '리그 우승', '👑'], ['cup', '국내 컵', '🏆'], ['super', '슈퍼컵 · 단판 대회', '🛡'], ['other', '그 밖의 우승', '🎖']];
  function compTier(name) {
    var n = name || '';
    if (/챔피언스|유로파|컨퍼런스|Champions|Europa|Conference|Libertadores|리베르타도레스|AFC|CAF|CONCACAF|클럽 월드컵|Club World|Sudamericana/i.test(n)) return 'cont';
    if (/슈퍼컵|Super ?Cup|Supercopa|Supercoppa|Supercup|Community Shield|커뮤니티 실드|Trophée des Champions|챔피언스 트로피/i.test(n)) return 'super';
    if (/컵|Cup|Copa|Pokal|Coppa|Coupe|Taça|Trophy|트로피|Shield/i.test(n)) return 'cup';
    if (/리그|League|Liga|Serie|Bundesliga|Ligue|Premier|Championship|챔피언십|Eredivisie|Division|디비전|Primeira|Süper Lig/i.test(n)) return 'league';
    return 'other';
  }
  function compPic(name, cls) {
    return '<span class="' + (cls || 'tr-pic') + '"><img src="/img/comp/' + encodeURIComponent(name) + '" alt="" onerror="this.parentNode.classList.add(\'noimg\');this.remove()"><i>🏆</i></span>';
  }
  function seasonSortKey(s) { var m = String(s || '').match(/\d{4}/); return m ? +m[0] : 0; }
  function trophyRoomView(d) {
    var rooms = d.trophyRooms || [], i = Math.min(state.trophyRoom || 0, Math.max(0, rooms.length - 1));
    return rooms[i] || (d.trophies ? { label: '전체', heading: d.club, total: d.trophyTotal || 0, shelves: (d.trophies || []).map(function (s) { return { name: s.name, wins: s.seasons.map(function (y) { return { season: y, club: d.club }; }) }; }), medals: [] } : null);
  }
  function trophyChances(d) {
    var items = [];
    try {
      var sim = getSim(d), me = sim && sim.filter(function (r) { return r.mine; })[0];
      if (me && me.zones && me.zones.champion != null && !d.seasonComplete) items.push({ name: d.division || '리그', text: '우승 확률 ' + pctText(me.zones.champion), p: me.zones.champion });
    } catch (e) { }
    (d.cupRuns || []).forEach(function (c) {
      if (c.status === 'winner') items.push({ name: c.name, text: '우승! 🎉', p: 1, won: true });
      else if (c.status === 'alive' || c.status === 'waiting') items.push({ name: c.name, text: c.outcome || (c.status === 'alive' ? '진행 중' : '출전 예정'), p: null });
    });
    return items;
  }
  function renderTrophy(d) {
    var v = $('view-trophy'); if (!v) return;
    var rooms = d.trophyRooms || [], room = trophyRoomView(d);
    var shelves = room ? room.shelves || [] : [], medals = room ? room.medals || [] : [];
    var all = []; shelves.forEach(function (s) { (s.wins || []).forEach(function (w) { all.push({ name: s.name, season: w.season, club: w.club, tier: compTier(s.name) }); }); });
    var count = function (t) { return all.filter(function (x) { return x.tier === t; }).length; };
    var seasons = all.map(function (x) { return x.season; }).filter(Boolean).sort(function (a, b) { return seasonSortKey(a) - seasonSortKey(b); });
    var bySeason = {}; all.forEach(function (x) { (bySeason[x.season] = bySeason[x.season] || []).push(x); });
    var bestSeason = Object.keys(bySeason).sort(function (a, b) { return bySeason[b].length - bySeason[a].length; })[0];
    var top = shelves.slice().sort(function (a, b) { return (b.wins || []).length - (a.wins || []).length; })[0];
    var html = '<div class="card tr-hero"><div class="tr-hero-l">' + (d.hasCrest ? '<img class="tr-crest" src="/img/crest?v=' + encodeURIComponent(d.club || '') + '" alt="" onerror="this.remove()">' : '') + '<div><span class="tr-kick">TROPHY ROOM</span><h2>' + esc(rooms.length > 1 && (state.trophyRoom || 0) === 0 ? '커리어 트로피룸' : (room && room.heading ? room.heading : d.club || '') + ' 트로피룸') + '</h2>'
      + '<p>' + (all.length ? (seasons.length ? '첫 우승 ' + esc(seasons[0]) + ' · 최근 우승 ' + esc(seasons[seasons.length - 1]) : '') + (bestSeason && bySeason[bestSeason].length > 1 ? ' · 최고의 시즌 ' + esc(bestSeason) + ' (' + bySeason[bestSeason].length + '관왕)' : '') : '아직 트로피가 없어요. 첫 우승을 향해!') + '</p></div></div>'
      + '<div class="tr-total"><b>' + (room ? room.total || all.length : 0) + '</b><span>트로피</span></div></div>';
    html += '<div class="tr-stats">' + trophyTiers.map(function (t) { var n = count(t[0]); return n ? '<div class="tr-stat t-' + t[0] + '"><i>' + t[2] + '</i><b>' + n + '</b><span>' + t[1] + '</span></div>' : ''; }).join('')
      + (medals.length ? '<div class="tr-stat t-medal"><i>🏅</i><b>' + medals.length + '</b><span>전설 메달</span></div>' : '')
      + (top && (top.wins || []).length > 1 ? '<div class="tr-stat t-fav">' + compPic(top.name, 'tr-pic xs') + '<b>×' + top.wins.length + '</b><span>가장 많이 든 트로피</span></div>' : '') + '</div>';
    if (rooms.length > 1) html += '<div class="segs tr-rooms">' + rooms.map(function (r, k) { return '<button type="button" class="' + (k === (state.trophyRoom || 0) ? 'on' : '') + '" data-troom="' + k + '">' + esc(r.label || r.heading || '') + ' <small>' + (r.total || 0) + '</small></button>'; }).join('') + '</div>';
    // This season's chances
    var chances = trophyChances(d);
    if (chances.length) html += '<div class="card tr-now"><h3>🎯 이번 시즌 노리는 트로피<small>' + esc(d.season || '') + '</small></h3><div class="tr-chances">' + chances.map(function (c) {
      return '<div class="tr-ch' + (c.won ? ' won' : '') + '">' + compPic(c.name, 'tr-pic sm') + '<div><b>' + esc(c.name) + '</b><span>' + esc(c.text) + '</span>' + (c.p != null && !c.won ? bar(c.p) : '') + '</div></div>';
    }).join('') + '</div></div>';
    // The cabinet: every trophy won, a copy per win, on lit wooden shelves; empty places wait for the next one
    html += trophyCabinet(d, shelves, medals);
    html += trophyYears(d, shelves, room);
    html += safeCard(function () { return museumCard(d); });
    html += '<div class="tr-tools"><button type="button" class="ghost" id="trophyShare">📷 트로피룸 카드 저장</button></div>';
    setView(v, html);
    var b = $('trophyShare'); if (b) b.onclick = function () { trophyImage(d, room, shelves, all.length, medals.length); };
  }
  function clubPic(d, club, logo, cls) {
    if (club && club === d.club && d.hasCrest) return '<img class="' + cls + '" src="/img/crest?v=' + encodeURIComponent(d.club || '') + '" alt="" onerror="this.remove()">';
    var id = logo != null ? logo : logoByTeam(d, club);
    if (id != null) return '<img class="' + cls + '" src="/img/club/' + id + '" alt="" onerror="this.remove()">';
    return '<span class="' + cls + ' noimg">' + esc((club || '?').slice(0, 1)) + '</span>';
  }
  // Trophies season by season, each with the club that won them
  function trophyYears(d, shelves, room) {
    var bySeason = {};
    function slot(k) { return bySeason[k] = bySeason[k] || { season: k, items: [] }; }
    var roomClub = room && room.label !== '전체' ? room.heading || room.label : null;
    (d.careerSeasons || []).forEach(function (c) {
      if (!c.season || (roomClub && c.club !== roomClub)) return;
      var y = slot(c.season); y.club = c.club; y.logo = c.logo; y.career = c;
    });
    shelves.forEach(function (s) { (s.wins || []).forEach(function (w) { var y = slot(w.season || '?'); y.items.push(s.name); if (!y.club) y.club = w.club; if (w.logo != null) y.logo = w.logo; }); });
    var list = Object.keys(bySeason).map(function (k) { return bySeason[k]; }).sort(function (a, b) { return seasonSortKey(b.season) - seasonSortKey(a.season); });
    if (!list.length) return '';
    var won = list.filter(function (y) { return y.items.length; }).length;
    return '<div class="card ycab-card"><h3>📅 연도별 트로피룸<small>' + list.length + '시즌 · 우승 ' + won + '시즌</small></h3><div class="ycab">' + list.map(function (y) {
      var n = y.items.length, c = y.career || {};
      var sub = [c.division, c.position, c.outcome].filter(Boolean).join(' · ');
      var tag = n >= 3 ? n + '관왕' : n === 2 ? '더블' : '';
      var tro = n ? y.items.map(function (name, i) {
        return '<div class="ycab-tro t-' + compTier(name) + '" style="--i:' + i + '" title="' + esc(name + ' · ' + y.season) + '"><span class="ycab-pic"><img src="/img/comp/' + encodeURIComponent(name) + '" alt="" onerror="this.parentNode.classList.add(\'noimg\');this.remove()"><i>🏆</i></span><span class="ycab-name">' + esc(name) + '</span></div>';
      }).join('') : '<div class="ycab-none"><span class="cab-ghost">🏆</span><em>' + (c.current ? '이번 시즌, 이 자리를 채워 보세요' : '우승 없는 시즌') + '</em></div>';
      return '<div class="ycab-row' + (n ? ' has' : ' empty') + (c.current ? ' now' : '') + (n >= 2 ? ' multi' : '') + ' tone-' + esc(c.tone || 'plain') + '">'
        + '<div class="ycab-plaque"><span class="ycab-season">' + esc(y.season) + (c.current ? ' <em>진행 중</em>' : '') + '</span><div class="ycab-club">' + clubPic(d, y.club, y.logo, 'ycab-crest') + '<b>' + esc(y.club || '') + '</b></div>'
        + (sub ? '<span class="ycab-sub">' + esc(sub) + '</span>' : '') + (tag ? '<span class="ycab-tag">' + tag + '</span>' : '') + '</div>'
        + '<div class="ycab-shelf"><div class="ycab-items">' + tro + '</div><div class="cab-board"></div></div></div>';
    }).join('') + '</div></div>';
  }
  function trophyImage(d, room, shelves, total, medalCount) {
    var W = 1200, H = 675, c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'), font = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
    var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a140a'); g.addColorStop(1, '#0b0d12'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    var rg = x.createRadialGradient(W / 2, 0, 40, W / 2, 0, 700); rg.addColorStop(0, 'rgba(255,215,120,.35)'); rg.addColorStop(1, 'rgba(255,215,120,0)'); x.fillStyle = rg; x.fillRect(0, 0, W, H);
    x.fillStyle = '#f3d77a'; x.font = '800 22px ' + font; x.fillText('TROPHY ROOM', 60, 70);
    x.fillStyle = '#fff'; x.font = '900 50px ' + font; x.fillText(room && room.label === '전체' && (d.trophyRooms || []).length > 1 ? '커리어 트로피룸' : (room && room.heading || d.club || '') + ' 트로피룸', 60, 128);
    x.fillStyle = '#f3d77a'; x.font = '900 96px ' + font; x.textAlign = 'right'; x.fillText(String(total), W - 60, 130); x.font = '700 22px ' + font; x.fillText('트로피' + (medalCount ? ' · 전설 메달 ' + medalCount : ''), W - 60, 165); x.textAlign = 'left';
    var list = shelves.slice().sort(function (a, b) { return (b.wins || []).length - (a.wins || []).length; }).slice(0, 8);
    list.forEach(function (s, i) {
      var col = i % 2, row = Math.floor(i / 2), bx = 60 + col * 550, by = 215 + row * 92;
      x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(bx, by, 520, 76);
      x.fillStyle = '#f3d77a'; x.font = '900 34px ' + font; x.fillText('🏆', bx + 16, by + 50);
      x.fillStyle = '#fff'; x.font = '800 24px ' + font; var nm = s.name.length > 18 ? s.name.slice(0, 17) + '…' : s.name; x.fillText(nm, bx + 70, by + 34);
      x.fillStyle = '#b8a77a'; x.font = '600 17px ' + font; var ys = (s.wins || []).map(function (w) { return w.season; }).join(' · '); x.fillText(ys.length > 40 ? ys.slice(0, 39) + '…' : ys, bx + 70, by + 60);
      x.fillStyle = '#f3d77a'; x.font = '900 30px ' + font; x.textAlign = 'right'; x.fillText('×' + (s.wins || []).length, bx + 500, by + 50); x.textAlign = 'left';
    });
    if (!list.length) { x.fillStyle = '#b8a77a'; x.font = '700 28px ' + font; x.fillText('첫 트로피를 기다리는 중 🏆', 60, 300); }
    var medalNames = ((room && room.medals) || []).map(function (m) { return m.name; });
    if (medalNames.length) { x.fillStyle = '#c9b2ff'; x.font = '800 20px ' + font; var mt = '🏅 전설 메달 · ' + medalNames.join(', '); x.fillText(mt.length > 60 ? mt.slice(0, 59) + '…' : mt, 60, H - 96); }
    x.fillStyle = 'rgba(243,215,122,.5)'; x.fillRect(60, H - 70, W - 120, 2);
    x.fillStyle = '#8b7d5c'; x.font = '600 18px ' + font; x.fillText((d.gameDate ? ymd(d.gameDate) + ' 기준 · ' : '') + 'Yagobi · FM27 시즌 결산 모드', 60, H - 36);
    c.toBlob(function (blob) {
      if (!blob) return;
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Yagobi_트로피룸_' + (d.club || '') + '.png';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      toast('📷', '트로피룸 카드를 저장했어요', '다운로드 폴더를 확인해 주세요.');
    }, 'image/png');
  }

  // ── The trophy cabinet: wood, lamps, shelves; each win puts one more trophy up ──
  function trophyKeyList(shelves) {
    var all = [];
    shelves.forEach(function (sh) { (sh.wins || []).forEach(function (w) { all.push({ key: (w.season || '?') + '|' + sh.name, name: sh.name, season: w.season, club: w.club, tier: compTier(sh.name) }); }); });
    var order = { cont: 0, league: 1, cup: 2, super: 3, other: 4 };
    all.sort(function (a, b) { return (order[a.tier] - order[b.tier]) || a.name.localeCompare(b.name) || seasonSortKey(a.season) - seasonSortKey(b.season); });
    return all;
  }
  function trophySeen(d) { return loadJson(saveKey(d, 'trophyseen').replace(/\|[^|]*$/, ''), null); }
  function trophyCabinet(d, shelves, medals) {
    var all = trophyKeyList(shelves), seenRaw = trophySeen(d), seen = seenRaw || [], cols = 6;
    var shelvesNeeded = Math.max(3, Math.ceil((all.length + 1) / cols));
    var slots = []; for (var k = 0; k < shelvesNeeded * cols; k++) slots.push(all[k] || null);
    var rows = '';
    for (var r = 0; r < shelvesNeeded; r++) {
      var cells = slots.slice(r * cols, r * cols + cols).map(function (t, c) {
        var idx = r * cols + c;
        if (!t) return '<div class="cab-slot vacant"><span class="cab-ghost">🏆</span></div>';
        var isNew = seenRaw != null && seen.indexOf(t.key) < 0;
        return '<div class="cab-slot t-' + t.tier + (isNew ? ' new' : '') + '" style="--i:' + idx + '" title="' + esc(t.name + ' · ' + (t.season || '') + (t.club ? ' · ' + t.club : '')) + '">'
          + '<span class="cab-glow"></span><span class="cab-tro"><img src="/img/comp/' + encodeURIComponent(t.name) + '" alt="" onerror="this.parentNode.classList.add(\'noimg\');this.remove()"><i>🏆</i></span>'
          + '<span class="cab-plate"><b>' + esc(t.name) + '</b><em>' + esc(t.season || '') + '</em></span>' + (isNew ? '<span class="cab-new">NEW</span>' : '') + '</div>';
      }).join('');
      rows += '<div class="cab-row"><div class="cab-lights">' + '<i></i><i></i><i></i>' + '</div><div class="cab-slots">' + cells + '</div><div class="cab-board"></div></div>';
    }
    var medalRow = medals.length ? '<div class="cab-row medals"><div class="cab-slots med">' + medals.map(function (m, i) {
      return '<div class="cab-medal" style="--i:' + (all.length + i) + '" title="' + esc(m.name + ' · ' + (m.season || '')) + '"><span class="coin">🏅</span><span class="cab-plate"><b>' + esc(m.name) + '</b><em>' + esc(m.season || '') + '</em></span></div>';
    }).join('') + '</div><div class="cab-board"></div></div>' : '';
    var empty = !all.length ? '<div class="cab-empty"><b>진열장이 아직 비어 있어요</b><span>우승할 때마다 여기에 트로피가 하나씩 올라가요</span></div>' : '';
    return '<div class="cabinet"><div class="cab-top"><span class="cab-sign">' + esc(d.club || '') + ' · TROPHY CABINET</span></div>' + empty + rows + medalRow + '<div class="cab-floor"></div></div>';
  }
  // A new trophy since last time: celebrate once, note it in the diary; the cabinet shows it as NEW until opened.
  function checkNewTrophies(d, quiet) {
    var rooms = d.trophyRooms || []; if (!rooms.length) return;
    var keys = trophyKeyList(rooms[0].shelves || []).map(function (t) { return t.key; });
    var key = saveKey(d, 'trophyseen').replace(/\|[^|]*$/, ''), seen = loadJson(key, null);
    if (seen == null) { saveJson(key, keys); return; }
    var celKey = saveKey(d, 'trophycel').replace(/\|[^|]*$/, ''), cel = loadJson(celKey, []);
    var fresh = keys.filter(function (k) { return seen.indexOf(k) < 0 && cel.indexOf(k) < 0; });
    if (!fresh.length) return;
    saveJson(celKey, cel.concat(fresh).slice(-300));
    if (quiet) return;
    fresh.forEach(function (k) {
      var parts = k.split('|'), name = parts.slice(1).join('|');
      diaryAdd(d, { id: 'trophy:' + k, kind: 'trophy', icon: '🏆', title: name + ' 우승 — 트로피룸에 진열', text: parts[0] });
      if (popOn('trophy')) celebrate({ kicker: '트로피 획득', cicon: '🏆', name: name + ' 우승!', tier: 'legend', detail: '트로피룸 진열장에 새 트로피가 올라갔어요', category: '트로피룸 · ' + parts[0] });
    });
  }
  function markTrophiesSeen(d) {
    var rooms = d.trophyRooms || []; if (!rooms.length) return;
    saveJson(saveKey(d, 'trophyseen').replace(/\|[^|]*$/, ''), trophyKeyList(rooms[0].shelves || []).map(function (t) { return t.key; }));
  }

  // ── wiring ─────────────────────────────────────────────────
  [].forEach.call(document.querySelectorAll('.mode'), function (b) { b.onclick = function () { setMode(b.getAttribute('data-mode'), true); }; });
  [].forEach.call(document.querySelectorAll('.sub'), function (b) { b.onclick = function () { state.userChose = true; showView(b.getAttribute('data-view')); window.scrollTo(0, 0); }; });
  // "Refresh now": the button says it is reading until new data arrives (a full read takes a few seconds,
  // and waits while the game is busy: a match being played or days being processed).
  function refreshDone(ok) {
    var b = $('refresh'); clearTimeout(state.refreshTimer);
    state.refreshWait = null; b.disabled = false;
    b.textContent = ok ? '✓ 갱신됨' : '↻ 지금 갱신';
    if (ok) setTimeout(function () { if (!state.refreshWait) b.textContent = '↻ 지금 갱신'; }, 2500);
    else toast('⏳', '아직 읽는 중이에요', '게임이 경기 진행·날짜 처리 중이면 멈춘 뒤 바로 읽어요. 잠시 뒤 자동으로 반영돼요.', false);
  }
  $('refresh').onclick = function () {
    var b = $('refresh'); b.disabled = true; b.textContent = '↻ 읽는 중…';
    state.refreshWait = (state.data && state.data.updated) || 'none';
    clearTimeout(state.refreshTimer); state.refreshTimer = setTimeout(function () { refreshDone(false); }, 45000);
    // Still waiting after 10 seconds: the game is busy (a match, processing); say so on the button.
    setTimeout(function () { if (state.refreshWait) { b.textContent = '⏳ 게임 대기 중…'; b.title = '경기 진행·날짜 처리 중에는 끝난 뒤 바로 읽어요'; } }, 10000);
    api('/api/refresh', { method: 'POST' }).catch(function () { });
  };
  $('reportReload').onclick = function () { loadReport(true); };
  $('miniOn').onclick = function () { toggleMini(true); };
  if ($('achPopBtn')) { achPopButton(); $('achPopBtn').onclick = function () { try { localStorage.setItem('yagobi.achpop', achPopOn() ? 'off' : 'on'); } catch (e) { } achPopButton(); toast(achPopOn() ? '🏅' : '🚫', achPopOn() ? 'Yagobi 업적 알림 켜짐' : 'Yagobi 업적 알림 꺼짐', '게임 안 결산 창의 업적 알림과는 따로 설정돼요. 업적은 꺼져 있어도 계속 기록돼요.', false); }; }
  if ($('diagBtn')) $('diagBtn').onclick = openDiag;
  if ($('backupBtn')) $('backupBtn').onclick = openBackup;
  window.addEventListener('resize', function () { zoomNarrow(); balanceSoon(150); });
  if ($('notiBtn')) $('notiBtn').onclick = openNotiSettings;
  if ($('wnBtn')) $('wnBtn').onclick = openWhatsNew;
  if ($('soundBtn')) $('soundBtn').onclick = function () { try { localStorage.setItem('yagobi.sound', soundOn() ? 'off' : 'on'); } catch (e) { } soundButton(); if (soundOn()) playTone('up'); };
  soundButton();
  $('verPill').onclick = function () { if (state.upd && state.upd.available) showUpdate(state.upd); else askUpdateCheck(true); };
  if (isMini) { document.body.classList.add('mini'); if (miniOpacity() !== 100) hostMessage('opacity:' + miniOpacity()); }
  // Number keys 1-8 switch the LIVE tabs (not while typing in a search box).
  document.addEventListener('keydown', function (e) {
    if (isMini || e.ctrlKey || e.altKey || e.metaKey || /input|textarea|select/i.test((e.target && e.target.tagName) || '')) return;
    var key = (e.key || '').toUpperCase(), hit = null;
    [].forEach.call(document.querySelectorAll('.sub'), function (b) { var k = b.querySelector('kbd'); if (k && k.textContent.trim().toUpperCase() === key) hit = b; });
    if (hit) { if (state.mode !== 'live') setMode('live', true); state.userChose = true; showView(hit.getAttribute('data-view')); }
  });
  document.addEventListener('click', function (e) {
    var bmo = e.target.closest ? e.target.closest('[data-bmopen]') : null; if (bmo && state.data) { openBigMatch(state.data); return; }
    var gdk = e.target.closest ? e.target.closest('[data-godesk]') : null;
    if (gdk) { state.dkTab = gdk.getAttribute('data-godesk'); state.userChose = true; showView('desk'); if (state.data) renderDesk(state.data); window.scrollTo(0, 0); return; }
    var gto = e.target.closest ? e.target.closest('[data-go]') : null;
    if (gto && $('view-' + gto.getAttribute('data-go'))) { state.userChose = true; showView(gto.getAttribute('data-go')); window.scrollTo(0, 0); return; }
    var all = e.target.closest ? e.target.closest('[data-lead]') : null;
    if (all && state.data) { var k = all.getAttribute('data-lead'); state.leadOpen = state.leadOpen === k ? null : k; renderSquad(state.data); renderRecords(state.data); renderStatsRoom(state.data); return; }
    var lp = e.target.closest ? e.target.closest('[data-lp]') : null;
    if (lp && state.data) { openLeaguePlayer(lp.getAttribute('data-lp'), lp.getAttribute('data-lt')); return; }
    var nact = e.target.closest ? e.target.closest('[data-nact]') : null;
    if (nact && state.data) { var row = nact.closest('[data-note]'); if (row) { noteAction(state.data, row.getAttribute('data-note'), nact.getAttribute('data-nact')); rerenderNotes(); } return; }
    var dk = e.target.closest ? e.target.closest('[data-dkind]') : null;
    if (dk && state.data) { state.diaryKind = dk.getAttribute('data-dkind'); renderDiary(state.data); return; }
    var dd = e.target.closest ? e.target.closest('[data-ddel]') : null;
    if (dd && state.data) { var did = dd.getAttribute('data-ddel'); saveJson(saveKey(state.data, 'diary'), diaryOf(state.data).filter(function (x) { return x.id !== did; })); renderDiary(state.data); return; }
    var ask = e.target.closest ? e.target.closest('[data-aiask]') : null;
    if (ask && state.data) {
      var kind = ask.getAttribute('data-aiask'), aid = ask.getAttribute('data-aiid'), body = '';
      if (kind === 'diary') body = diaryAiText(state.data, aid === 'season' ? 'season' : 'month');
      else if (kind === 'note') { var nn = notesOf(state.data).filter(function (x) { return x.id === aid; })[0]; body = nn ? '감독 메모 (' + (nn.date || '') + ' 작성): ' + nn.text : ''; }
      else if (kind === 'scout') {
        var sc = ask.closest('.scout'), parts = [];
        if (sc) ['h3', '.sc-head', '.sc-stat', '.sc-tips li'].forEach(function (q) { sc.querySelectorAll(q).forEach(function (el) { parts.push(el.textContent.replace(/\s+/g, ' ').trim()); }); });
        body = parts.join('\n');
      }
      if (body) { ask.disabled = true; aiAsk(kind, aid, body); }
      return;
    }
    var tr = e.target.closest ? e.target.closest('[data-troom]') : null;
    if (tr && state.data) { state.trophyRoom = +tr.getAttribute('data-troom'); renderTrophy(state.data); return; }
    var dai = e.target.closest ? e.target.closest('[data-diaryai]') : null;
    if (dai && state.data) { state.diaryAi = dai.getAttribute('data-diaryai'); renderDiary(state.data); return; }
    var aiBtn = e.target.closest ? e.target.closest('[data-ai="write"]') : null;
    if (aiBtn) { aiBtn.disabled = true; aiWrite(false); return; }
    var aiChk = e.target.closest ? e.target.closest('[data-ai="auto"]') : null;
    if (aiChk) { try { localStorage.setItem('yagobi.aiauto', aiChk.checked ? 'on' : 'off'); } catch (er) { } toast(aiChk.checked ? '✅' : '⏸', aiChk.checked ? '경기 후 자동 AI 기사 켜짐' : '경기 후 자동 AI 기사 꺼짐', '', false); return; }
    var go = e.target.closest ? e.target.closest('[data-goto]') : null;
    if (go) { state.userChose = true; showView(go.getAttribute('data-goto')); window.scrollTo(0, 0); return; }
    var lts = e.target.closest ? e.target.closest('[data-ltsort]') : null;
    if (lts && state.data) { state.ltSort = lts.getAttribute('data-ltsort'); renderMarket(state.data); return; }
    var ex = e.target.closest ? e.target.closest('[data-export]') : null;
    if (ex && state.data) { exportView(ex.getAttribute('data-export')); return; }
    var t = e.target.closest ? e.target.closest('[data-pid]') : null;
    if (t && state.data) { state.player = t.getAttribute('data-pid'); openPlayer(state.player); return; }
    if (e.target === $('drawer')) { state.player = null; closePlayer(); }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f || !state.data) return;
    if (f.hasAttribute('data-noteform')) {
      e.preventDefault();
      var text = f.querySelector('input[type=text]'), when = f.querySelector('input[type=date]');
      if (!text.value.trim()) return;
      addNote(state.data, text.value, when && when.value); text.value = ''; if (when) when.value = '';
      toast('📝', '메모를 남겼어요', '', false); rerenderNotes();
    } else if (f.hasAttribute('data-diaryform')) {
      e.preventDefault();
      var t = f.querySelector('input[type=text]'); if (!t.value.trim()) return;
      diaryAdd(state.data, { id: 'own:' + noteId(), kind: 'own', icon: '✏️', title: t.value.trim().slice(0, 300) }); t.value = ''; renderDiary(state.data);
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('drawer').hidden) { state.player = null; closePlayer(); } });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; var x = document.querySelector('.celebrate .cb-x'); if (x) x.click(); });
  setInterval(function () { if (state.data && state.fails === 0) setLive('on'); }, 5000);
  setMode('live', false);
  poll();
  setTimeout(checkUpdate, 1500);
  setTimeout(function () { askUpdateCheck(false); }, 3000); // a fresh look at GitHub each time the window opens
  setInterval(checkUpdate, 30 * 60 * 1000);
})();
