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
  function setView(v, html) { if (v._yagobiHtml === html && v.firstChild && v.firstChild === v._yagobiFirst) return; v.innerHTML = html; v._yagobiHtml = html; v._yagobiFirst = v.firstChild; }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d; }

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
      if (v.version > 0 && v.version !== state.version) return load();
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
      state.data = d; state.version = d.version;
      try { recordOdds(d); } catch (e) { }
      try { announce(prev, d); } catch (e) { }
      try { checkYagobiAch(d, !prev); } catch (e) { }
      try { recordDiary(prev, d); } catch (e) { }
      try { checkNewTrophies(d, !prev); } catch (e) { }
      try { checkReminders(d); } catch (e) { }
      if (!prev && aiOn(d)) aiFetch('GET', '/api/ai');
      overlay(false); setLive('on');
      render(first, phaseChanged);
    });
  }

  // Names and positions as people read them: no stray marks after names (the game adds some),
  // FM position codes (DCL, AMC, STC) as the usual short ones (CB, CAM, ST).
  function cleanName(n) { return n == null ? n : String(n).replace(/[\u00B4\u02B9-\u02BC\u2018\u2019`'\s]+$/, ''); }
  var posMap = { GK: 'GK', DL: 'LB', DR: 'RB', DC: 'CB', DCL: 'CB', DCR: 'CB', WBL: 'LWB', WBR: 'RWB', DM: 'CDM', DMC: 'CDM', DMCL: 'CDM', DMCR: 'CDM',
    ML: 'LM', MR: 'RM', MC: 'CM', MCL: 'CM', MCR: 'CM', AML: 'LW', AMR: 'RW', AMC: 'CAM', AMCL: 'CAM', AMCR: 'CAM', ST: 'ST', STC: 'ST', STCL: 'ST', STCR: 'ST' };
  function posName(code) { if (!code) return code; var k = String(code).toUpperCase().replace(/\s+/g, ''); return posMap[k] || code; }
  function tidy(d) {
    if (d.stats && d.stats.club && d.club && d.stats.club !== d.club) delete d.stats; // left over from another save
    (d.squad || []).forEach(function (p) { p.name = cleanName(p.name); p.pos = posName(p.pos); });
    (d.lineup || []).forEach(function (x) { x.name = cleanName(x.name); x.pos = posName(x.pos); });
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

  function showView(view) {
    if (view !== 'report') state.view = view;
    if (view === 'trophy') { var tv = $('view-trophy'); if (tv) { tv.classList.remove('intro'); void tv.offsetWidth; tv.classList.add('intro'); clearTimeout(state.introTimer); state.introTimer = setTimeout(function () { tv.classList.remove('intro'); }, 3000); } }
    if (view === 'trophy' && state.data) { var shown = state.data; clearTimeout(state.trophyTimer); state.trophyTimer = setTimeout(function () { try { if (state.view === 'trophy' && state.mode === 'live') markTrophiesSeen(shown); } catch (e) { } }, 4000); }
    [].forEach.call(document.querySelectorAll('.view'), function (v) { v.classList.toggle('on', v.id === 'view-' + view); });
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
      ['records', renderRecords, '기록을'], ['market', renderMarket, '이적 정보를'], ['ach', renderAch, '업적을'], ['story', renderStory, '스토리를'], ['diary', renderDiary, '다이어리를'], ['trophy', renderTrophy, '트로피룸을']].forEach(function (t) {
      // A note being typed is not wiped by new data: that tab is drawn again next time.
      var typing = document.activeElement && /input|textarea/i.test(document.activeElement.tagName) && document.activeElement.value && $('view-' + t[0]).contains(document.activeElement);
      if (typing) return;
      try { t[1](d); }
      catch (e) {
        $('view-' + t[0]).innerHTML = '<div class="card"><p class="empty">' + t[2] + ' 그리지 못했어요. 잠시 뒤 자동으로 다시 시도해요.</p></div>';
        if (window.console) console.error('Yagobi', t[0], e);
      }
    });
    if (!$('drawer').hidden && state.player) { try { openPlayer(state.player); } catch (e) { closePlayer(); } }
    if (isMini) { try { renderMini(d); } catch (e) { } }
    if (first || (phaseChanged && !state.userChose)) setMode(defaultMode(d), false);
    else if (state.mode === 'report') loadReport(false);
  }

  // ── Now ────────────────────────────────────────────────────
  function zoneLabel(z) { return { champion: '우승', europe: '대륙 대회', europe2: '대륙 대회 2', europe3: '대륙 대회 3', up: '승격', playoff: '플레이오프', down: '강등' }[z] || ''; }

  function renderNow(d) {
    var s = d.status || {}, v = $('view-now');
    var mineRow = (d.table || []).filter(function (r) { return r.mine; })[0];
    var gapLabel = s.position === 1 ? '2위와 차이' : '선두와 차이';
    var gapValue = s.gap == null ? '–' : (s.gap > 0 ? '+' : '') + s.gap;
    // When we lead, compare with second place (from the table, so the name and points are right).
    var second = s.position === 1 ? (d.table || []).filter(function (r) { return !r.mine && r.pos === 2; })[0] : null;
    if (second && second.points != null && s.points != null) gapValue = '+' + (s.points - second.points);
    var gapSub = s.position === 1 ? (second ? esc(second.team) + '보다 앞서요' : s.leader ? esc(s.leader) + '보다 앞서요' : '') : s.leader ? esc(s.leader) : '';
    var form = (s.form || '').split('').map(function (c) { return '<b class="' + c + '">' + { W: '승', D: '무', L: '패' }[c] + '</b>'; }).join('');
    var run = s.winRun >= 2 ? s.winRun + '연승 중' : s.unbeatenRun >= 3 ? s.unbeatenRun + '경기 무패' : '';
    var html = '<div class="kpis">'
      + kpi('리그 순위', s.position ? s.position + '<small style="font-size:15px;color:var(--muted)"> / ' + (s.size || '–') + '</small>' : '–', mineRow && mineRow.zone ? zoneLabel(mineRow.zone) + ' 권' : (d.division || ''), mineRow && mineRow.zone ? 'zone-' + mineRow.zone : '')
      + kpi('승점', num(s.points), s.played + '경기 · ' + s.won + '승 ' + s.drawn + '무 ' + s.lost + '패')
      + kpi('경기당 승점', s.played ? num(s.ppg, 2) : '–', '득점 ' + num(s.goalsFor) + ' · 실점 ' + num(s.goalsAgainst))
      + kpi('시즌 페이스', s.pace != null ? '약 ' + num(s.pace) + '점' : '–', s.remaining != null ? '남은 리그 ' + s.remaining + '경기' : '')
      + kpi(gapLabel, gapValue, gapSub)
      + '<div class="kpi"><span>최근 폼</span><div class="form">' + (form || '<em>경기 전</em>') + '</div><em>' + esc(run) + '</em></div>'
      + '</div>';
    html += safeCard(function () { return briefCard(d); });

    html += '<div class="cols"><div class="stack">' + safeCard(function () { return tableCard(d); }) + safeCard(function () { return predWidget(d); }) + '<div class="card"><h3>시즌 흐름<small>선: 순위 · 면: 누적 승점</small></h3>' + safeCard(function () { return chartSvg(d.chart); }) + '</div><div class="card"><h3>홈 요새 · 원정 군단</h3>' + safeCard(function () { return sidesHtml(d.sides); }) + '</div>' + safeCard(function () { return milestonesCard(d); }) + '</div><div class="stack">'
      + safeCard(function () { return previewCard(d, (d.next || [])[0], strengths(d), false); }) + safeCard(function () { return aiPreviewNote(d); }) + safeCard(function () { return scoutCard(d); }) + safeCard(function () { return moneyCard(d); }) + safeCard(function () { return notesCard(d); }) + safeCard(function () { return insightsCard(d); }) + safeCard(function () { return monthCard(d); }) + safeCard(function () { return achFeedCard(d, false); })
      + ((d.next || []).length > 1 ? safeCard(function () { return gamesCard('이후 일정', d.next.slice(1, 5), false); }) : '') + safeCard(function () { return gamesCard('최근 결과', (d.recent || []).slice(0, 5), true); })
      + ((d.cupRuns || []).length ? '' : safeCard(function () { return cupsCard(d); })) + '</div></div>'
      + safeCard(function () { return cupRunsHtml(d); });
    setView(v, html);
    [].forEach.call(v.querySelectorAll('#predTabs button'), function (b) { b.onclick = function () { state.predTab = b.getAttribute('data-t'); renderNow(state.data); }; });
    var all = $('predAll'); if (all) all.onclick = function () { state.userChose = true; showView('predict'); window.scrollTo(0, 0); };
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
      + '<th class="r">경기</th><th class="r">승</th><th class="r">무</th><th class="r">패</th><th class="r">+/-</th><th class="r">득실</th><th class="r">승점</th><th class="formcol">최근 5경기</th></tr></thead><tbody>'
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

  function chartSvg(c) {
    if (!c || !c.rounds || c.rounds.length < 2) return '<p class="empty">리그 2경기를 치르면 그래프가 나와요.</p>';
    var W = 760, H = 230, L = 34, R = 12, T = 12, B = 26, n = Math.max(c.length || 0, c.rounds.length), teams = Math.max(2, c.teams || 20);
    var maxPts = Math.max(3, n * 3 * 0.75, c.rounds[c.rounds.length - 1].points);
    function x(r) { return L + (r - 0.5) * ((W - L - R) / n); }
    function yPos(p) { return T + (p - 1) / (teams - 1) * (H - T - B); }
    function yPts(p) { return H - B - p / maxPts * (H - T - B); }
    var grid = '', i;
    [1, Math.round(teams / 4), Math.round(teams / 2), Math.round(teams * 3 / 4), teams].forEach(function (p) {
      grid += '<line class="grid-line" x1="' + L + '" x2="' + (W - R) + '" y1="' + yPos(p) + '" y2="' + yPos(p) + '"/><text x="' + (L - 6) + '" y="' + (yPos(p) + 4) + '" text-anchor="end">' + p + '</text>';
    });
    var step = n <= 12 ? 1 : n <= 24 ? 2 : 5, axis = '';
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
    v.innerHTML = head + '<div class="cols pitch-cols">' + pitchHtml(d) + leadersHtml(players, ['rating', 'goals', 'assists']) + '</div>' + tools + '<div class="squad-wrap"><table class="squad"><thead>' + thead + '</thead><tbody>' + (rows || '<tr><td colspan="12" class="empty">조건에 맞는 선수가 없어요.</td></tr>') + '</tbody></table></div>'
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
    var top = '<div class="cols even" style="margin-bottom:14px"><div class="stack">' + safeCard(function () { return levelCard(d, false); }) + (feed ? feed.replace('achfeed wide', 'achfeed') : safeCard(function () { return milestonesCard(d); })) + '</div><div class="stack">' + safeCard(function () { return missionsCard(d); }) + '</div></div>';
    v.innerHTML = (side ? top : (feed ? feed.replace('class="card achfeed wide"', 'class="card achfeed wide" style="margin-bottom:14px"') : '')) + html
      + '<div style="margin-top:14px">' + safeCard(function () { return yAchCard(d); }) + '</div>';
  }

  // ── Ratings (club-app style colour scale) ──────────────────
  function rtClass(r) { return r >= 9 ? 'r9' : r >= 8 ? 'r8' : r >= 7 ? 'r7' : r >= 6.5 ? 'r65' : r >= 6 ? 'r6' : 'r0'; }
  function rtChip(r, big) { return r > 0 ? '<span class="rt ' + rtClass(r) + (big ? ' big' : '') + '">' + num(r, 2) + '</span>' : '–'; }
  function faceHtml(id, name, cls) {
    var initials = (name || '?').split(' ').map(function (w) { return w.charAt(0); }).join('').slice(0, 2);
    return id != null ? '<img class="' + (cls || 'face') + '" loading="lazy" src="/img/face/' + id + '" alt="" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="initials ' + (cls || '') + '" hidden>' + esc(initials) + '</span>'
      : '<span class="initials ' + (cls || '') + '">' + esc(initials) + '</span>';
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
    var pa = poissonTable(la), pb = poissonTable(lb), w = 0, dr = 0, l = 0, best = [0, 0, 0], i, j;
    for (i = 0; i <= 10; i++) for (j = 0; j <= 10; j++) {
      var p = pa[i] * pb[j];
      if (i > j) w += p; else if (i === j) dr += p; else l += p;
      if (p > best[2]) best = [i, j, p];
    }
    var t = w + dr + l;
    return { win: w / t, draw: dr / t, loss: l / t, score: best[0] + '-' + best[1], xg: la, xga: lb };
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

  function renderPredict(d) {
    var v = $('view-predict');
    var sim = getSim(d);
    var st = strengths(d), html = '';
    var next = (d.next || [])[0];
    html += '<div class="cols"><div class="stack">' + previewCard(d, next, st, true) + safeCard(function () { return scoutCard(d); }) + fixtureOdds(d, st) + '</div><div class="stack">';
    if (!sim) {
      v.innerHTML = html + '<div class="card"><h3>최종 순위 예측</h3><p class="empty">리그 경기가 조금 더 쌓이면 예측이 나와요. (각 팀 1경기 이상, 남은 경기가 있어야 해요)</p></div></div></div>';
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
    html += meCard + '</div>' + targetsCard(d, me, cuts) + safeCard(function () { return oddsChartCard(d); }) + '</div></div>';

    var n = sim.length, head = '<tr><th>#</th><th>팀</th><th class="r">승점</th><th class="r">예상</th>' + zoneKeys.map(function (z) { return '<th class="r zh">' + zoneHead(z, cuts[z]) + '</th>'; }).join('')
      + '<th class="grid-h">최종 순위 확률 (1–' + n + '위)</th></tr>';
    var body = sim.map(function (r) {
      var grid = r.probs.map(function (p, i) { var a = Math.min(1, p * 2.2); return '<i title="' + (i + 1) + '위 ' + pct(p) + '" style="background:rgba(var(--acc-rgb),' + a.toFixed(3) + ')">' + (p >= 0.1 ? Math.round(p * 100) : '') + '</i>'; }).join('');
      return '<tr class="' + (r.mine ? 'mine' : '') + '"><td class="num">' + (r.pos || '') + '</td><td><span class="team">' + (r.logo != null ? '<img src="/img/club/' + r.logo + '" alt="" onerror="this.style.visibility=\'hidden\'">' : '') + esc(r.team) + '</span></td>'
        + '<td class="r num">' + (r.points == null ? '' : r.points) + '</td><td class="r num"><b>' + num(r.exp, 0) + '</b></td>'
        + zoneKeys.map(function (z) { var p = r.zones[z] || 0; return '<td class="r num ' + (p >= 0.5 ? 'hi' : p < 0.01 ? 'lo' : '') + '">' + (p < 0.005 ? '–' : pct(p)) + '</td>'; }).join('')
        + '<td><div class="pgrid" style="grid-template-columns:repeat(' + n + ',1fr)">' + grid + '</div></td></tr>';
    }).join('');
    html += '<div class="card" style="margin-top:14px"><h3>최종 순위 예측<small>남은 경기를 ' + simLabel() + ' 시뮬레이션 · 칸 안 숫자는 10% 이상</small></h3><div style="overflow:auto"><table class="predict"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>'
      + '<p class="note">각 팀의 득점·실점 페이스로 계산해요. 시즌 초반엔 리그 평균 쪽으로 보정하고, 실제 남은 대진표·부상·이적은 반영하지 않아요.</p></div>';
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
        + '<div class="omore">가장 유력한 스코어 <b>' + (home ? odds.score : odds.score.split('-').reverse().join('-')) + '</b> · 예상 득점 우리 ' + num(odds.xg, 1) + ' / 상대 ' + num(odds.xga, 1) + '</div></div>';
    } else oddsHtml = '<p class="note" style="text-align:center">' + (g.league ? '순위표 정보가 더 쌓이면 승부 예측이 나와요.' : '리그 밖 상대라 승부 예측은 리그 경기만 보여드려요.') + '</p>';
    var cmp = '';
    if (meRow && oppRow && meRow.played && oppRow.played) {
      var lines = [['경기당 득점', meRow.gf / meRow.played, oppRow.gf / oppRow.played, false], ['경기당 실점', meRow.ga / meRow.played, oppRow.ga / oppRow.played, true],
        ['경기당 승점', meRow.points / meRow.played, oppRow.points / oppRow.played, false]];
      var fp = function (f) { return f ? (f.match(/W/g) || []).length * 3 + (f.match(/D/g) || []).length : null; };
      if (meRow.form && oppRow.form && meRow.form.length >= 3 && oppRow.form.length >= 3) lines.push(['최근 폼 (승점)', fp(meRow.form.slice(-5)), fp(oppRow.form.slice(-5)), false, 0]);
      cmp = '<div class="cmp">' + lines.map(function (l) {
        var a = l[1], b = l[2], tot = a + b || 1, better = l[3] ? a < b : a > b, worse = l[3] ? a > b : a < b, dec = l[4] === 0 ? 0 : 2;
        var left = home ? a : b, right = home ? b : a, lw = (home ? a : b) / tot * 100;
        var leftWin = home ? better : worse, rightWin = home ? worse : better;
        return '<div class="cl"><b class="' + (leftWin ? 'w' : '') + '">' + num(left, dec) + '</b><span>' + l[0] + '</span><b class="' + (rightWin ? 'w' : '') + '">' + num(right, dec) + '</b>'
          + '<div class="cb"><i class="' + (home ? 'me' : 'op') + '" style="width:' + lw.toFixed(1) + '%"></i><i class="' + (home ? 'op' : 'me') + '"></i></div></div>';
      }).join('') + '</div>';
    }
    var meet = (g.meetings || []).map(function (m) { return '<span class="meet ' + m.res + '">' + md(m.date) + ' ' + (m.home ? '홈' : '원정') + ' <b>' + m.gf + '-' + m.ga + '</b></span>'; }).join('');
    return '<div class="card preview' + (wide ? '' : '') + '"><h3>다음 경기 프리뷰<small>' + esc(g.comp || '') + (g.stage ? ' · ' + esc(g.stage) : '') + '</small></h3>'
      + '<div class="pv"><span class="pv-when">' + ymd(g.date) + '<em>' + (home ? '홈 경기' : '원정 경기') + '</em></span>' + left + '<span class="pv-vs">VS</span>' + right + '</div>' + oddsHtml
      + cmp + '<div class="h2h"><span>이번 시즌 맞대결</span>' + (meet || '<em>아직 없음</em>') + '</div></div>';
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
      var target = cuts.europe ? ['대륙 대회', mine.zones.europe] : cuts.up ? ['승격', mine.zones.up] : null;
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
    var lines = {};
    slots.forEach(function (sl) {
      var p = mode === 'best' ? sl.best : byName[sl.name] || (sl.name ? { name: sl.name, id: sl.id, rating: 0 } : null);
      (lines[sl.line] = lines[sl.line] || []).push({ p: p, slot: sl });
    });
    var top = 0; slots.forEach(function (sl) { var p = mode === 'best' ? sl.best : byName[sl.name]; if (p && p.rating > top) top = p.rating; });
    // Rows from the front. Two lone central midfielders on lines of their own (a holding player behind a
    // central one, "4-1-1-3-1") share one row, the deeper one a little lower, so the shape reads as 4-2-3-1.
    var rows = Object.keys(lines).map(Number).sort(function (a, b) { return b - a; }).map(function (line) {
      return lines[line].sort(function (a, b) { return (a.slot.index || 0) - (b.slot.index || 0); });
    });
    var midPos = /^(D?M|CDM|DMC|CM|MC|DM)$/i;
    for (var r = 0; r + 1 < rows.length; r++) {
      var a = rows[r], b = rows[r + 1];
      if (a.length === 1 && b.length === 1 && midPos.test(a[0].slot.pos || '') && midPos.test(b[0].slot.pos || '') && b[0].slot.line !== 0) {
        b[0].deep = true; rows.splice(r, 2, [b[0], a[0]]);
      }
    }
    var shape = rows.slice(0, -1).map(function (x) { return x.length; }).reverse().join('-');
    var gameShape = d.formation || '4-3-3';
    var shown = rows.length > 2 && rows[rows.length - 1].length === 1 && shape.split('-').reduce(function (t, n) { return t + +n; }, 0) === 10 ? shape : gameShape;
    var rowsHtml = rows.map(function (row) {
      return '<div class="prow' + (row.some(function (x) { return x.deep; }) ? ' stagger' : '') + '">' + row.map(function (x) {
        var p = x.p;
        if (!p) return '<div class="pp empty' + (x.deep ? ' deep' : '') + '"><span class="pf"><span class="initials">?</span></span><b>' + esc(x.slot.pos || '') + '</b></div>';
        var last = (p.name || '').split(' '); last = last[last.length - 1];
        var star = p.rating > 0 && p.rating === top;
        return '<div class="pp' + (x.deep ? ' deep' : '') + '" data-pid="' + esc(p.name) + '"><span class="pf">' + faceHtml(p.id, p.name) + (p.rating > 0 ? '<span class="prt ' + (star ? 'star' : rtClass(p.rating)) + '">' + num(p.rating, 1) + (star ? ' ★' : '') + '</span>' : '') + '</span><b>' + esc(last) + '</b><em>' + esc(x.slot.pos || p.pos || '') + '</em></div>';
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
      + '<div class="pd-head">' + faceHtml(p.id, p.name, 'pd-face') + '<div><h2>' + esc(p.name) + '</h2><p>' + [p.number != null ? '#' + p.number : '', p.pos || '', p.age ? p.age + '세' : ''].filter(Boolean).map(esc).join(' · ')
      + (p.injured ? ' <span class="tag inj">부상</span>' : '') + '</p></div><div class="pd-rt">' + rtChip(p.rating, true) + '<span>' + (rank ? '팀 내 평점 ' + rank + '위' : '평균 평점') + '</span></div></div>';
    if (p.stats) html += '<div class="pd-sec"><h3>능력치 개요' + (p.card ? '<small>카드 OVR ' + p.card + '</small>' : '') + '</h3>' + radarSvg(p.stats, avg, p.keeper ? statNames.keeper : statNames.field)
      + '<div class="pd-legend"><span><i class="me"></i>' + esc(p.name) + '</span>' + (avg ? '<span><i class="avg"></i>팀 ' + (p.keeper ? '골키퍼' : '필드 선수') + ' 평균</span>' : '') + '</div></div>';
    else html += '<div class="pd-sec"><h3>능력치 개요</h3><p class="empty">이 선수의 능력치를 읽지 못했어요. (스카우팅이 덜 된 선수일 수 있어요)</p></div>';
    html += '<div class="pd-sec"><h3>이번 시즌</h3><div class="pd-grid">' + cell('출전', p.apps + '경기') + cell('선발', p.starts + '경기') + cell('출전 시간', num(m) + '분')
      + cell('골', p.goals) + cell('도움', p.assists) + cell('공격포인트', p.goals + p.assists)
      + cell('90분당 골', m >= 90 ? num(p.goals * 90 / m, 2) : '–') + cell('90분당 공격P', m >= 90 ? num((p.goals + p.assists) * 90 / m, 2) : '–') + cell('득점당 시간', p.goals ? num(m / p.goals) + '분' : '–') + '</div></div>';
    html += optaBox(d, p.name);
    html += '<div class="pd-sec"><h3>계약</h3><div class="pd-grid">' + cell('계약 만료', p.contract ? '<em class="' + contractClass(p.contract, d.gameDate) + '">' + ymd(p.contract) + '</em>' : '–')
      + cell('주급', p.wageText ? esc(p.wageText) : p.wage ? '£' + num(p.wage) : '–') + cell('시즌 중 합류', p.joinedMid ? '예' : '아니요') + '</div></div>';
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
        return '<div class="lrow lg' + (r.mine ? ' me' : '') + '" data-lp="' + esc(r.name) + '" data-lt="' + esc(r.team || '') + '">' + faceHtml(r.id, r.name) + '<span class="who"><b>' + esc(r.name) + '</b><em>' + (r.logo != null ? '<img class="glogo" src="/img/club/' + r.logo + '" alt="" onerror="this.remove()">' : '') + esc(r.team || '') + '</em></span>'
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
      + '<div class="pd-head">' + faceHtml(who.id, who.name, 'pd-face') + '<div><h2>' + esc(who.name) + '</h2><p>' + (who.logo != null ? '<img class="glogo" src="/img/club/' + who.logo + '" alt="" onerror="this.remove()">' : '') + esc(who.team || '') + (who.pos ? ' · ' + esc(who.pos) : '') + '</p></div></div>'
      + '<div class="pd-sec"><h3>리그 순위에 든 기록<small>' + hits.length + '개 부문</small></h3><div class="lp-list">' + hits.map(function (h) {
        return '<div class="lp-row"><span class="lp-rank r' + Math.min(h.rank, 4) + '">' + h.rank + '위</span><b>' + esc(h.title) + '</b><em>' + esc(h.text) + '</em></div>'; }).join('') + '</div></div>'
      + (who.mine ? '' : '<p class="note">다른 팀 선수는 리그 TOP 10에 든 기록만 보여요.</p>');
    $('drawerCard').innerHTML = html; $('drawer').hidden = false; $('drawerClose').onclick = closePlayer;
  }

  // ── Toasts: a new result or a new achievement while the window is open ──
  function toast(icon, title, text) {
    var box = $('toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
    var t = document.createElement('div'); t.className = 'toast';
    t.innerHTML = '<span class="ti">' + icon + '</span><div><b>' + esc(title) + '</b><p>' + esc(text) + '</p></div><button type="button" aria-label="닫기">✕</button>';
    t.querySelector('button').onclick = function () { t.remove(); };
    box.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 400); }, 9000);
  }
  function announce(prev, d) {
    if (!prev) return;
    var a = (prev.recent || [])[0], b = (d.recent || [])[0];
    if (b && (!a || a.date !== b.date || a.opp !== b.opp)) {
      try { if (aiOn(d) && aiAuto()) { aiWrite(true); toast('✍️', 'AI가 경기 기사를 쓰는 중', '다 쓰면 알려 드릴게요.'); } } catch (e) { }
      try { matchCard(prev, d, b); }
      catch (e) {
        var res = { W: '승리', D: '무승부', L: '패배' }[b.res] || '';
        toast(b.res === 'W' ? '🎉' : b.res === 'L' ? '😞' : '🤝', '경기 종료 · ' + res, (b.home ? '홈 ' : '원정 ') + b.opp + ' ' + b.gf + '-' + b.ga + (b.comp ? ' (' + b.comp + ')' : ''));
      }
    }
    var had = {}; ((prev.achievements && prev.achievements.earned) || []).forEach(function (x) { had[x.name + '|' + x.tier] = 1; });
    ((d.achievements && d.achievements.earned) || []).forEach(function (x) {
      if (had[x.name + '|' + x.tier]) return;
      rememberAch(d, x);
      celebrate(x);
    });
    var matchShown = b && (!a || a.date !== b.date || a.opp !== b.opp);
    if (!matchShown && prev.status && d.status && prev.status.position && d.status.position && prev.status.position !== d.status.position)
      toast(d.status.position < prev.status.position ? '⬆️' : '⬇️', '리그 순위 ' + d.status.position + '위', (d.status.position < prev.status.position ? prev.status.position - d.status.position + '계단 올랐어요' : d.status.position - prev.status.position + '계단 내려갔어요') + ' (' + prev.status.position + '위 → ' + d.status.position + '위)');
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
  var celebrateQueue = [], celebrating = false;
  function celebrate(x) { celebrateQueue.push(x); if (!celebrating) nextCelebration(); }
  function nextCelebration() {
    var x = celebrateQueue.shift();
    if (!x) { celebrating = false; return; }
    celebrating = true;
    if (x.custom) { document.body.appendChild(x.custom); setTimeout(x.close, 9000); return; }
    playTone('ach');
    var t = tierInfo[x.tier] || ['', 'var(--acc)', '🏅'];
    var box = document.createElement('div'); box.className = 'celebrate';
    box.innerHTML = '<div class="cb-card" style="--tc:' + t[1] + '"><div class="cb-burst"></div><div class="cb-medal">' + (x.cicon || t[2]) + '</div><span class="cb-kicker">' + (x.kicker || ('업적 달성' + (t[0] ? ' · ' + t[0] : ''))) + (x.first ? ' · 첫 달성!' : '') + '</span>'
      + '<h2>' + esc(x.name) + '</h2><p>' + esc(x.detail || '') + '</p>' + (x.category ? '<em>' + esc(x.category) + '</em>' : '') + '<small>눌러서 닫기</small></div>';
    var close = function () { if (!box.parentNode) return; box.classList.add('out'); setTimeout(function () { box.remove(); nextCelebration(); }, 350); };
    box.onclick = close; document.body.appendChild(box);
    setTimeout(close, 7000);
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
  function toggleMini(on) {
    if (hostMessage(on ? 'mini:on' : 'mini:off')) return;
    if (on) window.open('/?mini=1', 'yagobiMini', 'width=380,height=620');
    else window.close();
  }
  function renderMini(d) {
    var v = $('view-mini'); if (!v) return;
    var s = d.status || {}, me = (d.table || []).filter(function (r) { return r.mine; })[0], next = (d.next || [])[0], last = (d.recent || [])[0];
    var form = (s.form || '').slice(-5).split('').map(function (c) { return '<b class="fb ' + c + '">' + { W: '승', D: '무', L: '패' }[c] + '</b>'; }).join('');
    var odds = next ? matchOdds(strengths(d) || { map: {} }, myTeamName(d), next.opp, next.home) : null;
    var around = '';
    if (me) {
      var t = d.table, i = t.indexOf(me), from = Math.max(0, Math.min(i - 1, t.length - 3));
      around = t.slice(from, from + 3).map(function (r) { return '<div class="mr' + (r.mine ? ' me' : '') + '"><span>' + r.pos + '</span><b>' + esc(r.team) + '</b><em>' + r.points + '</em></div>'; }).join('');
    }
    var sim = getSim(d), mine = sim && sim.filter(function (x) { return x.mine; })[0];
    v.innerHTML = '<div class="mini-head">' + (d.hasCrest ? '<img src="/img/crest" alt="" onerror="this.remove()">' : '') + '<div><b>' + esc(d.club || '') + '</b><span>' + esc(ymd(d.gameDate)) + '</span></div><button type="button" class="ghost" id="miniBack" title="큰 화면">⤢</button></div>'
      + '<div class="mini-big"><div><span>리그 순위</span><strong>' + (s.position || '–') + '<small>위</small></strong></div><div><span>승점</span><strong>' + num(s.points) + '</strong></div><div><span>선두와</span><strong>' + (s.gap == null ? '–' : (s.gap > 0 ? '+' : '') + s.gap) + '</strong></div></div>'
      + '<div class="mini-form">' + (form || '<em>경기 전</em>') + '</div>'
      + (around ? '<div class="mini-table">' + around + '</div>' : '')
      + (next ? '<div class="mini-next"><span class="lbl">다음 경기 · ' + md(next.date) + ' ' + (next.home ? '홈' : '원정') + '</span><b>' + (next.logo != null ? '<img class="glogo" src="/img/club/' + next.logo + '" alt="" onerror="this.remove()">' : '') + esc(next.opp) + '</b>'
        + (odds ? '<div class="obar"><i class="o-h" style="width:' + (odds.win * 100).toFixed(1) + '%"></i><i class="o-d" style="width:' + (odds.draw * 100).toFixed(1) + '%"></i><i class="o-a" style="width:' + (odds.loss * 100).toFixed(1) + '%"></i></div><div class="olab"><span><b>' + pct(odds.win) + '</b> 승</span><span><b>' + pct(odds.draw) + '</b> 무</span><span><b>' + pct(odds.loss) + '</b> 패</span></div>' : '') + '</div>' : '')
      + (last ? '<div class="mini-last">최근 · ' + (last.home ? '홈 ' : '원정 ') + esc(last.opp) + ' <span class="score ' + last.res + '">' + last.gf + '-' + last.ga + '</span></div>' : '')
      + (mine ? '<div class="mini-pred">가장 유력한 최종 순위 <b>' + mine.likely + '위</b> · 예상 승점 ' + num(mine.exp, 0) + '</div>' : '');
    $('miniBack').onclick = function () { toggleMini(false); };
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

  function notesOf(text) {
    var lines = (text || '').split(/\r?\n/).filter(function (l) { return /^\s*[-*]\s+/.test(l); })
      .map(function (l) { return l.replace(/^\s*[-*]\s+/, '').replace(/\*\*|`/g, ''); });
    return lines.slice(0, 8);
  }

  function showUpdate(u) {
    var box = $('updateBox');
    if (!box) { box = document.createElement('div'); box.id = 'updateBox'; box.className = 'overlay'; document.body.appendChild(box); }
    var notes = notesOf(u.notes).map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('');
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
  function matchCard(prev, d, g) {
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
    box.innerHTML = '<div class="cb-card mrcard res-' + g.res + '"><span class="cb-kicker">경기 종료 · ' + esc(g.comp || '') + (g.stage ? ' · ' + esc(g.stage) : '') + '</span>'
      + '<div class="mr-score"><div class="mr-team">' + (d.hasCrest ? '<img src="/img/crest?v=' + encodeURIComponent(d.club || '') + '" alt="" onerror="this.remove()">' : '') + '<b>' + esc(d.club || '') + '</b></div><div class="mr-num">' + (g.gf != null ? g.gf : '–') + ' - ' + (g.ga != null ? g.ga : '–') + '<small>' + res + (g.penWin ? ' (승부차기)' : g.penLoss ? ' (승부차기)' : '') + '</small></div><div class="mr-team">' + (g.logo != null ? '<img src="/img/club/' + g.logo + '" alt="" onerror="this.remove()">' : '') + '<b>' + esc(g.opp || '') + '</b></div></div>'
      + (after && g.league ? '<div class="mr-pos">리그 <b>' + after + '위</b> ' + move + '</div>' : '')
      + (odds ? '<div class="mr-odds">' + odds + '</div>' : '') + '<small>눌러서 닫기</small></div>';
    var close = function () { if (!box.parentNode) return; box.classList.add('out'); setTimeout(function () { box.remove(); nextCelebration(); }, 350); };
    box.onclick = close;
    celebrateQueue.unshift({ custom: box, close: close });
    if (!celebrating) nextCelebration();
    playTone(g.res === 'W' ? 'win' : g.res === 'L' ? 'loss' : 'draw');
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
    { id: 'century', name: '승점 100', tier: 'legend', cat: '순위', hidden: true, how: '리그 승점 100점', test: function (d) { return d.status && d.status.points >= 100; } },
  ];
  function trophiesThisSeason(d) {
    var n = (d.cupRuns || []).filter(function (c) { return c.status === 'winner'; }).length;
    if (d.seasonComplete && d.status && d.status.position === 1) n++;
    return n;
  }
  function yEarned(d) { return loadJson(saveKey(d, 'yach'), {}); }
  function checkYagobiAch(d, quiet) {
    var got = yEarned(d), changed = false;
    yAch.forEach(function (a) {
      if (got[a.id]) return;
      var ok = false; try { ok = !!a.test(d); } catch (e) { ok = false; }
      if (!ok) return;
      got[a.id] = d.gameDate || true; changed = true;
      if (!quiet) {
        var x = { name: a.name, tier: a.tier, detail: a.how, category: 'Yagobi 업적 · ' + a.cat, first: false };
        rememberAch(d, x); celebrate(x);
      }
    });
    if (changed) saveJson(saveKey(d, 'yach'), got);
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
  function paperCard(d) {
    var p = d.paper, news = d.news || [];
    if (!p && !news.length) return '';
    var html = '<div class="card paper">';
    if (p) html += '<div class="pp-mast"><b>' + esc(p.masthead || 'YAGOBI SPORTS') + '</b><span>' + esc(p.edition || ymd(d.gameDate)) + '</span></div>'
      + (p.kicker ? '<span class="pp-kick">' + esc(p.kicker) + '</span>' : '') + '<h2>' + esc(p.headline) + '</h2>' + (p.subhead ? '<p class="pp-sub">' + esc(p.subhead) + '</p>' : '')
      + (p.lead ? '<p class="pp-lead">' + esc(p.lead) + '</p>' : '') + (p.body || []).slice(0, 2).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('')
      + (p.quote ? '<blockquote>“' + esc(p.quote) + '”' + (p.quoteBy ? '<cite>— ' + esc(p.quoteBy) + '</cite>' : '') + '</blockquote>' : '');
    if (news.length) html += '<div class="pp-news">' + news.map(function (n) { return '<div><span>' + esc(n.kicker || '') + '</span><b>' + esc(n.title) + '</b><p>' + esc(n.text || '') + '</p></div>'; }).join('') + '</div>';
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
    var left = [sc(function () { return aiNewsCard(d); }), paperCard(d), sc(function () { return aiInterviewCard(d); }), sc(function () { return aiColumnCard(d); }), moodCard(d), rivalCard(d), personaCard('팀 컬러', d.extras && d.extras.style), weatherCard(d)].filter(Boolean).join('');
    var right = [levelCard(d, false), missionsCard(d), sc(function () { return aiDocuCard(d); }), sc(function () { return aiRivalCard(d); }), milestonesCard(d), mvpCard(d), stocksCard(d), personaCard('감독 유형', d.extras && d.extras.manager), trophyCard(d), jinxCard(d)].filter(Boolean).join('');
    v.innerHTML = '<div class="story-bar"><div><b>스토리</b><span>시즌 결산의 이야기들을 지금 시점으로 · 날짜가 바뀌면 갱신돼요</span></div><button type="button" class="ghost" id="shareCard">📷 자랑 카드 저장</button></div>'
      + safeCard(function () { return aiControlCard(d); }) + '<div class="cols even"><div class="stack">' + (left || '<div class="card"><p class="empty">시즌이 조금 진행되면 기사와 팬 반응이 나와요.</p></div>') + '</div><div class="stack">' + right + '</div></div>';
    var b = $('shareCard'); if (b) b.onclick = function () { shareImage(d); };
  }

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
    return '<div class="card signings"><h3>영입 성적표<small>이적료 대비 활약 · 4경기 이상 뛴 선수부터 평가</small></h3>'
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
    return '<div class="card aibox" id="aiBox"><div class="ai-head"><span class="ai-badge">AI</span><div><b>AI 기자실</b><span>' + line + '</span></div>'
      + '<button type="button" class="primary" data-ai="write"' + (busy ? ' disabled' : '') + '>' + (busy ? '쓰는 중…' : '✍️ 지금 쓰기') + '</button></div>'
      + '<label class="ai-auto"><input type="checkbox" data-ai="auto"' + (aiAuto() ? ' checked' : '') + '> 경기가 끝나면 자동으로 경기 기사·다음 경기 프리뷰 쓰기 <em>(AI 사용량이 늘어요)</em></label>'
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
      return '<div class="pq"><span>' + esc([x.reporter, x.outlet].filter(Boolean).join(' · ')) + '</span><b>Q. ' + esc(x.q || '') + '</b><p>A. ' + esc(x.a || '') + '</p></div>';
    }).join('') + '</div></div>';
  }
  function aiColumnCard(d) {
    var c = aiOn(d) && d.ai.column; if (!c || !c.paragraphs || !c.paragraphs.length) return '';
    return '<div class="card aicolumn"><h3>' + esc(c.title || '칼럼') + '<small>' + esc([c.columnist, c.outlet].filter(Boolean).join(' · ')) + '</small></h3>'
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
      toast('⏰', '감독 노트 알림', n.text); playTone('up');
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
        + es.map(function (e) {
          var pic = '';
          if (e.kind === 'transfer' && e.pid != null) pic = faceHtml(e.pid, (e.title || '').replace(/ (영입|이적)$/, ''), 'face dy-pic');
          else if (e.kind === 'match') { var lg = e.logo != null ? e.logo : logoByTeam(d, e.opp); if (lg != null) pic = '<img class="dy-logo" src="/img/club/' + lg + '" alt="" onerror="this.remove()">'; }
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
  function renderDiary(d) {
    var v = $('view-diary');
    v.innerHTML = '<div class="cols diarycols"><div class="stack">' + safeCard(function () { return diaryCard(d); }) + '</div><div class="stack">' + safeCard(function () { return diaryAiCard(d); }) + safeCard(function () { return notesFull(d); }) + '</div></div>';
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
  function briefCard(d) {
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
    if (s.position) bits.push('리그 <b>' + s.position + '위</b>' + (s.gap != null && s.position > 1 ? ' · 선두와 ' + Math.abs(s.gap) + '점 차' : s.position === 1 && s.gap != null ? ' · 2위와 ' + Math.abs(s.gap) + '점 차' : ''));
    var inj = (d.injuries || []).filter(function (i) { return i.player; });
    bits.push(inj.length ? '부상 <b>' + inj.length + '명</b>' : '부상자 없음');
    if (bits.length) rows.push(['📋', '오늘의 브리핑', bits.join(' <i>·</i> ')]);
    // 2) Injuries: who, how long, and whether a regular is out
    if (inj.length) {
      var squad = d.squad || [];
      var list = inj.slice().sort(function (a, b) { return (b.days || 0) - (a.days || 0); }).map(function (i) {
        var p = squad.filter(function (x) { return x.name === i.player; })[0], key = p && (p.starts >= 5 || p.apps >= 8);
        var back = i.days != null && i.days > 0 ? '복귀 약 D-' + i.days : i.duration ? esc(i.duration) : '';
        return '<span class="bf-inj' + (key ? ' key' : '') + '"' + (p ? ' data-pid="' + esc(p.name) + '"' : '') + '>' + faceHtml(p ? p.id : null, i.player, 'face xs') + (key ? '⭐' : '') + esc(i.player) + (i.what ? ' <em>' + esc(i.what) + '</em>' : '') + (back ? ' <em>' + back + '</em>' : '') + '</span>';
      });
      var keys = inj.filter(function (i) { var p = squad.filter(function (x) { return x.name === i.player; })[0]; return p && (p.starts >= 5 || p.apps >= 8); }).length;
      rows.push(['🩹', '부상자' + (keys ? ' · 주전 ' + keys + '명 이탈' : ''), list.slice(0, 6).join('') + (list.length > 6 ? '<span class="bf-more">+' + (list.length - 6) + '명</span>' : '')]);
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
      rows.push(['📅', '일정', text]);
    }
    if (!rows.length) return '';
    var left = rows.map(function (r) { return '<div class="bf-row"><span class="bf-ic">' + r[0] + '</span><span class="bf-k">' + r[1] + '</span><div class="bf-v">' + r[2] + '</div></div>'; }).join('');
    var three = nextThree(d);
    return '<div class="card brief' + (three ? ' with-next' : '') + '"><div class="bf-main">' + left + '</div>' + three + '</div>';
  }

  // The next three matches beside the briefing: opponent, home or away, date, days to go and the rest between games.
  function nextThree(d) {
    var games = (d.next || []).filter(function (g) { return g && g.opp; }).slice(0, 3);
    if (!games.length) return '';
    var week = ['일', '월', '화', '수', '목', '금', '토'], prev = d.gameDate;
    return '<div class="bf-next"><h4>다음 ' + games.length + '경기</h4>' + games.map(function (g, i) {
      var dt = g.date ? new Date(g.date + 'T00:00:00') : null, ok = dt && !isNaN(dt.getTime());
      var when = ok ? (dt.getMonth() + 1) + '.' + ('0' + dt.getDate()).slice(-2) + ' (' + week[dt.getDay()] + ')' : '';
      var toGo = d.gameDate && g.date ? daysBetween(d.gameDate, g.date) : null;
      var gap = prev && g.date ? daysBetween(prev, g.date) : null;
      prev = g.date || prev;
      var gapText = i === 0 ? (toGo === 0 ? '오늘' : toGo != null && toGo > 0 ? 'D-' + toGo : '') : gap != null && gap >= 0 ? '+' + gap + '일' : '';
      var tight = i > 0 && gap != null && gap <= 3;
      return '<div class="nx-g">'
        + '<span class="nx-when"><b>' + when + '</b><em class="' + (tight ? 'tight' : '') + '" title="' + (i === 0 ? '오늘부터' : '앞 경기와') + ' 며칠인지">' + gapText + '</em></span>'
        + '<span class="nx-opp">' + teamLogo(d, g.opp, 'tlogo') + '<b>' + esc(g.opp) + '</b></span>'
        + '<span class="nx-meta"><i class="' + (g.home ? 'h' : 'a') + '">' + (g.home ? '홈' : '원정') + '</i>' + (g.comp ? '<em>' + esc(g.comp) + (g.stage ? ' · ' + esc(g.stage) : '') + '</em>' : '') + '</span></div>';
    }).join('') + '</div>';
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
      celebrate({ kicker: '트로피 획득', cicon: '🏆', name: name + ' 우승!', tier: 'legend', detail: '트로피룸 진열장에 새 트로피가 올라갔어요', category: '트로피룸 · ' + parts[0] });
    });
  }
  function markTrophiesSeen(d) {
    var rooms = d.trophyRooms || []; if (!rooms.length) return;
    saveJson(saveKey(d, 'trophyseen').replace(/\|[^|]*$/, ''), trophyKeyList(rooms[0].shelves || []).map(function (t) { return t.key; }));
  }

  // ── wiring ─────────────────────────────────────────────────
  [].forEach.call(document.querySelectorAll('.mode'), function (b) { b.onclick = function () { setMode(b.getAttribute('data-mode'), true); }; });
  [].forEach.call(document.querySelectorAll('.sub'), function (b) { b.onclick = function () { state.userChose = true; showView(b.getAttribute('data-view')); window.scrollTo(0, 0); }; });
  $('refresh').onclick = function () {
    var b = $('refresh'); b.disabled = true; b.textContent = '↻ 요청함';
    api('/api/refresh', { method: 'POST' }).catch(function () { }).then(function () { setTimeout(function () { b.disabled = false; b.textContent = '↻ 지금 갱신'; }, 4000); });
  };
  $('reportReload').onclick = function () { loadReport(true); };
  $('miniOn').onclick = function () { toggleMini(true); };
  if ($('soundBtn')) $('soundBtn').onclick = function () { try { localStorage.setItem('yagobi.sound', soundOn() ? 'off' : 'on'); } catch (e) { } soundButton(); if (soundOn()) playTone('up'); };
  soundButton();
  $('verPill').onclick = function () { if (state.upd && state.upd.available) showUpdate(state.upd); else askUpdateCheck(true); };
  if (isMini) { document.body.classList.add('mini'); }
  // Number keys 1-8 switch the LIVE tabs (not while typing in a search box).
  document.addEventListener('keydown', function (e) {
    if (isMini || e.ctrlKey || e.altKey || e.metaKey || /input|textarea|select/i.test((e.target && e.target.tagName) || '')) return;
    var subs = document.querySelectorAll('.sub'), n = parseInt(e.key, 10);
    if (e.key === '0' && $('view-trophy')) { if (state.mode !== 'live') setMode('live', true); state.userChose = true; showView('trophy'); return; }
    if (n >= 1 && n <= subs.length) { if (state.mode !== 'live') setMode('live', true); state.userChose = true; showView(subs[n - 1].getAttribute('data-view')); }
  });
  document.addEventListener('click', function (e) {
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
    if (aiChk) { try { localStorage.setItem('yagobi.aiauto', aiChk.checked ? 'on' : 'off'); } catch (er) { } toast(aiChk.checked ? '✅' : '⏸', aiChk.checked ? '경기 후 자동 AI 기사 켜짐' : '경기 후 자동 AI 기사 꺼짐', ''); return; }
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
      toast('📝', '메모를 남겼어요', ''); rerenderNotes();
    } else if (f.hasAttribute('data-diaryform')) {
      e.preventDefault();
      var t = f.querySelector('input[type=text]'); if (!t.value.trim()) return;
      diaryAdd(state.data, { id: 'own:' + noteId(), kind: 'own', icon: '✏️', title: t.value.trim().slice(0, 300) }); t.value = ''; renderDiary(state.data);
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('drawer').hidden) { state.player = null; closePlayer(); } });
  setInterval(function () { if (state.data && state.fails === 0) setLive('on'); }, 5000);
  setMode('live', false);
  poll();
  setTimeout(checkUpdate, 1500);
  setTimeout(function () { askUpdateCheck(false); }, 3000); // a fresh look at GitHub each time the window opens
  setInterval(checkUpdate, 30 * 60 * 1000);
})();
