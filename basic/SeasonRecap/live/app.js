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
      try { announce(prev, d); } catch (e) { }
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
      ['records', renderRecords, '기록을'], ['market', renderMarket, '이적 정보를'], ['ach', renderAch, '업적을']].forEach(function (t) {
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
    var gapSub = s.leader ? (s.position === 1 ? esc(s.leader) + '보다 앞서요' : esc(s.leader)) : '';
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

    html += '<div class="cols"><div class="stack">' + safeCard(function () { return tableCard(d); }) + safeCard(function () { return predWidget(d); }) + '<div class="card"><h3>시즌 흐름<small>선: 순위 · 면: 누적 승점</small></h3>' + safeCard(function () { return chartSvg(d.chart); }) + '</div><div class="card"><h3>홈 요새 · 원정 군단</h3>' + safeCard(function () { return sidesHtml(d.sides); }) + '</div></div><div class="stack">'
      + safeCard(function () { return previewCard(d, (d.next || [])[0], strengths(d), false); }) + safeCard(function () { return insightsCard(d); }) + safeCard(function () { return monthCard(d); }) + safeCard(function () { return achFeedCard(d, false); })
      + ((d.next || []).length > 1 ? safeCard(function () { return gamesCard('이후 일정', d.next.slice(1, 5), false); }) : '') + safeCard(function () { return gamesCard('최근 결과', (d.recent || []).slice(0, 5), true); })
      + ((d.cupRuns || []).length ? '' : safeCard(function () { return cupsCard(d); })) + '</div></div>'
      + safeCard(function () { return cupRunsHtml(d); });
    v.innerHTML = html;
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
        boxes += c ? '<b class="fb ' + c + (i === 4 ? ' last' : '') + '">' + { W: '승', D: '무', L: '패' }[c] + '</b>' : '<b class="fb none"></b>';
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
      + (anyForm && rows.some(function (r) { return !r.mine && !r.form; }) ? '<p class="note">다른 팀의 최근 기록은 Yagobi를 켜 둔 동안 경기 결과를 모아서 채워져요. 하루에 여러 경기가 지나가면 순서가 정확하지 않을 수 있어요.</p>' : '') + '</div>';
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
    if (!a) { v.innerHTML = '<div class="card"><p class="empty">업적 정보가 아직 없어요.</p></div>'; return; }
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
    v.innerHTML = (feed ? feed.replace('class="card achfeed wide"', 'class="card achfeed wide" style="margin-bottom:14px"') : '') + html;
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
    html += '<div class="cols"><div class="stack">' + previewCard(d, next, st, true) + fixtureOdds(d, st) + '</div><div class="stack">';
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
    html += meCard + '</div>' + targetsCard(d, me, cuts) + '</div></div>';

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
    v.innerHTML = html;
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
    var rowsHtml = Object.keys(lines).map(Number).sort(function (a, b) { return b - a; }).map(function (line) {
      return '<div class="prow">' + lines[line].sort(function (a, b) { return (a.slot.index || 0) - (b.slot.index || 0); }).map(function (x) {
        var p = x.p;
        if (!p) return '<div class="pp empty"><span class="pf"><span class="initials">?</span></span><b>' + esc(x.slot.pos || '') + '</b></div>';
        var last = (p.name || '').split(' '); last = last[last.length - 1];
        var star = p.rating > 0 && p.rating === top;
        return '<div class="pp" data-pid="' + esc(p.name) + '"><span class="pf">' + faceHtml(p.id, p.name) + (p.rating > 0 ? '<span class="prt ' + (star ? 'star' : rtClass(p.rating)) + '">' + num(p.rating, 1) + (star ? ' ★' : '') + '</span>' : '') + '</span><b>' + esc(last) + '</b><em>' + esc(x.slot.pos || p.pos || '') + '</em></div>';
      }).join('') + '</div>';
    }).join('');
    var tabs = '<div class="seg small" id="pitchMode"><button type="button" data-m="best" class="' + (mode === 'best' ? 'on' : '') + '">시즌 베스트 11</button>' + (d.lineup ? '<button type="button" data-m="main" class="' + (mode === 'main' ? 'on' : '') + '">주 선발 라인업</button>' : '') + '</div>';
    return '<div class="card pitch-card"><h3>' + (mode === 'best' ? '시즌 베스트 11' : '가장 많이 쓴 선발') + '<small>' + esc(d.formation || '4-3-3') + (mode === 'best' ? ' · 시즌 평점 기준 (3경기 이상)' : '') + '</small></h3>' + tabs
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
    html += '<div class="cols eq even">' + dealList('영입', m && m.arrivals, true, m && m.arrivalsTotal) + dealList('방출', m && m.departures, false, m && m.departuresTotal) + '</div>';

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
    v.innerHTML = html;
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
      var res = { W: '승리', D: '무승부', L: '패배' }[b.res] || '';
      toast(b.res === 'W' ? '🎉' : b.res === 'L' ? '😞' : '🤝', '경기 종료 · ' + res, (b.home ? '홈 ' : '원정 ') + b.opp + ' ' + b.gf + '-' + b.ga + (b.comp ? ' (' + b.comp + ')' : ''));
    }
    var had = {}; ((prev.achievements && prev.achievements.earned) || []).forEach(function (x) { had[x.name + '|' + x.tier] = 1; });
    ((d.achievements && d.achievements.earned) || []).forEach(function (x) {
      if (had[x.name + '|' + x.tier]) return;
      rememberAch(d, x);
      celebrate(x);
    });
    if (prev.status && d.status && prev.status.position && d.status.position && prev.status.position !== d.status.position)
      toast(d.status.position < prev.status.position ? '⬆️' : '⬇️', '리그 순위 ' + d.status.position + '위', (d.status.position < prev.status.position ? prev.status.position - d.status.position + '계단 올랐어요' : d.status.position - prev.status.position + '계단 내려갔어요') + ' (' + prev.status.position + '위 → ' + d.status.position + '위)');
  }

  // ── Achievement unlocks: a celebration card and a feed that survives restarts ──
  var tierInfo = { legend: ['전설', '#b58cff', '💜'], gold: ['금', '#e8c547', '🥇'], silver: ['은', '#c4cdd8', '🥈'], bronze: ['동', '#d08a52', '🥉'] };
  function feedKey(d) { return 'yagobi.achfeed.' + (d.club || '') + '|' + (d.season || ''); }
  function achFeed(d) { try { return JSON.parse(localStorage.getItem(feedKey(d)) || '[]'); } catch (e) { return []; } }
  function rememberAch(d, x) {
    try {
      var list = achFeed(d).filter(function (f) { return !(f.name === x.name && f.tier === x.tier); });
      list.unshift({ name: x.name, tier: x.tier, detail: x.detail, category: x.category, date: d.gameDate, first: x.first });
      localStorage.setItem(feedKey(d), JSON.stringify(list.slice(0, 30)));
    } catch (e) { }
  }
  var celebrateQueue = [], celebrating = false;
  function celebrate(x) { celebrateQueue.push(x); if (!celebrating) nextCelebration(); }
  function nextCelebration() {
    var x = celebrateQueue.shift();
    if (!x) { celebrating = false; return; }
    celebrating = true;
    var t = tierInfo[x.tier] || ['', 'var(--acc)', '🏅'];
    var box = document.createElement('div'); box.className = 'celebrate';
    box.innerHTML = '<div class="cb-card" style="--tc:' + t[1] + '"><div class="cb-burst"></div><div class="cb-medal">' + t[2] + '</div><span class="cb-kicker">업적 달성' + (t[0] ? ' · ' + t[0] : '') + (x.first ? ' · 첫 달성!' : '') + '</span>'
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

  // ── wiring ─────────────────────────────────────────────────
  [].forEach.call(document.querySelectorAll('.mode'), function (b) { b.onclick = function () { setMode(b.getAttribute('data-mode'), true); }; });
  [].forEach.call(document.querySelectorAll('.sub'), function (b) { b.onclick = function () { state.userChose = true; showView(b.getAttribute('data-view')); window.scrollTo(0, 0); }; });
  $('refresh').onclick = function () {
    var b = $('refresh'); b.disabled = true; b.textContent = '↻ 요청함';
    api('/api/refresh', { method: 'POST' }).catch(function () { }).then(function () { setTimeout(function () { b.disabled = false; b.textContent = '↻ 지금 갱신'; }, 4000); });
  };
  $('reportReload').onclick = function () { loadReport(true); };
  $('miniOn').onclick = function () { toggleMini(true); };
  $('verPill').onclick = function () { if (state.upd && state.upd.available) showUpdate(state.upd); else askUpdateCheck(true); };
  if (isMini) { document.body.classList.add('mini'); }
  // Number keys 1-8 switch the LIVE tabs (not while typing in a search box).
  document.addEventListener('keydown', function (e) {
    if (isMini || e.ctrlKey || e.altKey || e.metaKey || /input|textarea|select/i.test((e.target && e.target.tagName) || '')) return;
    var subs = document.querySelectorAll('.sub'), n = parseInt(e.key, 10);
    if (n >= 1 && n <= subs.length) { if (state.mode !== 'live') setMode('live', true); state.userChose = true; showView(subs[n - 1].getAttribute('data-view')); }
  });
  document.addEventListener('click', function (e) {
    var all = e.target.closest ? e.target.closest('[data-lead]') : null;
    if (all && state.data) { var k = all.getAttribute('data-lead'); state.leadOpen = state.leadOpen === k ? null : k; renderSquad(state.data); renderRecords(state.data); renderStatsRoom(state.data); return; }
    var lp = e.target.closest ? e.target.closest('[data-lp]') : null;
    if (lp && state.data) { openLeaguePlayer(lp.getAttribute('data-lp'), lp.getAttribute('data-lt')); return; }
    var ex = e.target.closest ? e.target.closest('[data-export]') : null;
    if (ex && state.data) { exportView(ex.getAttribute('data-export')); return; }
    var t = e.target.closest ? e.target.closest('[data-pid]') : null;
    if (t && state.data) { state.player = t.getAttribute('data-pid'); openPlayer(state.player); return; }
    if (e.target === $('drawer')) { state.player = null; closePlayer(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('drawer').hidden) { state.player = null; closePlayer(); } });
  setInterval(function () { if (state.data && state.fails === 0) setLive('on'); }, 5000);
  setMode('live', false);
  poll();
  setTimeout(checkUpdate, 1500);
  setTimeout(function () { askUpdateCheck(false); }, 3000); // a fresh look at GitHub each time the window opens
  setInterval(checkUpdate, 30 * 60 * 1000);
})();
