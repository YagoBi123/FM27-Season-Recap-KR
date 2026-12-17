/* GPT-93 W-1 · Match archive season review and recap pages. Bound once on demand by app.js. */
(function () {
  'use strict';
  window.YG.mods.seasonpages = function (hooks) {
  const {
    $, CARD_T, aiOn, bestXi, bxiData, bxiHtml, cardGroupOf, cardHtml, cardsAll, careerKey, cleanName, clvUniq,
    deckAll, deckBuild, deckId, deckTitle, diagNote, dkMonths, engFxOn, engMgrOn, engPlinth, esc, faceHtml,
    fjMomSeason, formLabel, goalShare, gradeInfo, gradeSignings, growReportCard, jerseyBack, lastName, loadJson,
    loadMod, logoSrc, mcStore, md, moneyRaw, monthMvp, num, paperCard, perfAll, pitchHtml, posName, rcEngrave,
    rcFit, rcGlory, rcLoadImages, rcLogo, rcPng, rvGo, rvSnapKey, seasonColumnHtml, seasonGames, seasonPicks,
    seasonSortKey, setMode, sh3, showView, signingReportCard, srKey, state, teamLogo, tfNet, tierInfo, toast,
    transferNewsHtml, wxIc, xiLayout, ymd, ysMode, ysMvp, rcSlot
    , capsuleKept, matchOnNow, modPiece
  } = hooks;

  // Season flow. With league positions known: the position line (dots coloured by result) over a faint points area,
  // the current place labelled. Without them (rounds played before Yagobi was open): the points line itself, with
  // the result dots and a points axis. A line of key numbers sits under either.
  function chartSvg(c, small) {
    if (!c || !c.rounds || c.rounds.length < 2) return '<p class="empty">리그 2경기를 치르면 그래프가 나와요.</p>';
    var rs = c.rounds, W = small ? 440 : 760, H = small ? 200 : 240, L = small ? 30 : 36, R = small ? 34 : 40, T = 14, B = 24, n = Math.max(c.length || 0, rs.length), teams = Math.max(2, c.teams || 20);
    var last = rs[rs.length - 1], maxPts = Math.max(3, last.points || 0), withPos = rs.filter(function (r) { return r.pos != null; }),
      // lead-gap-v1 (PC 12-12 Venezia: pos only for rounds 30–31 → the line started at round 30, the FM코리아 '짤림'): positions saved only late in the season
      // (Yagobi turned on mid-season) can't be rebuilt, so the chart shows the full-season points line instead and says from which round ranks exist.
      firstPos = withPos.length ? withPos[0].round : 0, posMode = withPos.length >= 2 && (firstPos <= 3 || firstPos - 1 <= rs.length * 0.4);
    var col = function (r) { return { W: 'var(--win)', D: 'var(--draw)', L: 'var(--loss)' }[r.res] || 'var(--draw)'; };
    function x(r) { return L + (r - 0.5) * ((W - L - R) / n); }
    function yPos(p) { return T + (p - 1) / (teams - 1) * (H - T - B); }
    function yPts(p) { return H - B - p / (posMode ? Math.max(maxPts, n * 3 * 0.75) : maxPts * 1.08) * (H - T - B); }
    var grid = '', axis = '', i, step = small ? (n <= 12 ? 2 : 5) : n <= 12 ? 1 : n <= 24 ? 2 : 5;
    for (i = 1; i <= n; i++) if (i === 1 || i === n || (i % step === 0 && n - i >= Math.ceil(step / 2) && i - 1 >= Math.ceil(step / 2))) axis += '<text x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle">' + i + '</text>';
    var area = 'M' + x(rs[0].round) + ' ' + (H - B), ptsLine = '';
    rs.forEach(function (r, k) { area += ' L' + x(r.round) + ' ' + yPts(r.points); ptsLine += (k ? ' L' : 'M') + x(r.round) + ' ' + yPts(r.points); });
    area += ' L' + x(last.round) + ' ' + (H - B) + ' Z';
    var body = '', foot = [];
    if (posMode) {
      [1, Math.round(teams / 4), Math.round(teams / 2), Math.round(teams * 3 / 4), teams].filter(function (v, k, a) { return a.indexOf(v) === k; }).forEach(function (p) {
        grid += '<line class="grid-line" x1="' + L + '" x2="' + (W - R) + '" y1="' + yPos(p) + '" y2="' + yPos(p) + '"/><text x="' + (L - 6) + '" y="' + (yPos(p) + 4) + '" text-anchor="end">' + p + '위</text>';
      });
      // flow-gap-v1 (FM코리아 12-12 '시즌 흐름 짤림'): a round without a saved position no longer breaks the line; the gap is bridged with a dashed stroke.
      var line = '', gaps = '', dots = '', open = false, prevPt = null;
      rs.forEach(function (r) {
        if (r.pos == null) { open = false; return; }
        if (!open && prevPt) gaps += ' M' + prevPt + ' L' + x(r.round) + ' ' + yPos(r.pos);
        line += (open ? ' L' : ' M') + x(r.round) + ' ' + yPos(r.pos); open = true; prevPt = x(r.round) + ' ' + yPos(r.pos);
        dots += '<circle cx="' + x(r.round) + '" cy="' + yPos(r.pos) + '" r="' + (small ? 3.2 : 3.8) + '" fill="' + col(r) + '"><title>' + r.round + 'R · ' + r.pos + '위 · 승점 ' + r.points + '</title></circle>';
      });
      var lp = withPos[withPos.length - 1];
      body = '<path class="pts" d="' + area + '"/>' + (gaps ? '<path class="pos" d="' + gaps.trim() + '" stroke-dasharray="3 4" opacity=".55"/>' : '') + '<path class="pos" d="' + line.trim() + '"/>' + dots
        + '<circle cx="' + x(lp.round) + '" cy="' + yPos(lp.pos) + '" r="7" fill="none" stroke="var(--acc)" stroke-width="2"/><text class="now" x="' + Math.min(W - 26, x(lp.round) + 11) + '" y="' + (yPos(lp.pos) + 4) + '">' + lp.pos + '위</text>';
      var ps = withPos.map(function (r) { return r.pos; });
      foot = [['현재', lp.pos + '위'], ['최고', Math.min.apply(null, ps) + '위'], ['최저', Math.max.apply(null, ps) + '위'], ['승점', (last.points || 0) + '점']];
    } else {
      var ticks = [0, Math.round(maxPts / 2), maxPts].filter(function (v, k, a) { return a.indexOf(v) === k; });
      ticks.forEach(function (p) { grid += '<line class="grid-line" x1="' + L + '" x2="' + (W - R) + '" y1="' + yPts(p) + '" y2="' + yPts(p) + '"/><text x="' + (L - 6) + '" y="' + (yPts(p) + 4) + '" text-anchor="end">' + p + '점</text>'; });
      var pd = rs.map(function (r) { return r.res ? '<circle cx="' + x(r.round) + '" cy="' + yPts(r.points) + '" r="' + (small ? 2.6 : 3.2) + '" fill="' + col(r) + '"><title>' + r.round + 'R · 승점 ' + r.points + '</title></circle>' : ''; }).join('');
      body = '<path class="pts" d="' + area + '"/><path class="pos" d="' + ptsLine + '"/>' + pd
        + '<circle cx="' + x(last.round) + '" cy="' + yPts(last.points) + '" r="6" fill="none" stroke="var(--acc)" stroke-width="2"/><text class="now" x="' + Math.min(W - 26, x(last.round) + 10) + '" y="' + (yPts(last.points) + 4) + '">' + last.points + '</text>';
      var w = rs.filter(function (r) { return r.res === 'W'; }).length, dr = rs.filter(function (r) { return r.res === 'D'; }).length, lo = rs.filter(function (r) { return r.res === 'L'; }).length;
      foot = [['승점', (last.points || 0) + '점'], ['경기당', num((last.points || 0) / Math.max(1, last.round || rs.length), 2) + '점']].concat(w + dr + lo ? [['승 · 무 · 패', w + ' · ' + dr + ' · ' + lo]] : []);
      var lpk = withPos[withPos.length - 1]; if (lpk && lpk.round === last.round) foot.unshift(['현재', lpk.pos + '위']);
    }
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="시즌 흐름">' + grid + body + axis + '</svg>'
      + '<div class="chart-foot"><span class="cf-key">' + (posMode ? '선 <b>리그 순위</b> · 면 누적 승점' : '선 <b>누적 승점</b>') + ' · <i class="W"></i>승 <i class="D"></i>무 <i class="L"></i>패</span>' + foot.map(function (f) { return '<span><em>' + f[0] + '</em><b>' + f[1] + '</b></span>'; }).join('') + '</div>'
      + (posMode ? (firstPos > 3 ? '<p class="chart-note">순위는 ' + firstPos + '라운드부터 기록돼 있어요.</p>' : '')
        : '<p class="chart-note">' + (firstPos ? '순위는 ' + firstPos + '라운드부터 기록돼 있어서, 시즌 전체는 누적 승점으로 보여 드려요.' : '라운드별 순위는 Yagobi를 켜 둔 뒤의 라운드부터 쌓여요.') + '</p>');
  }

  // Several clubs can share a season. Do not borrow a different club's league line.
  function rvClubKey(x) { return String(x || '').trim().toLowerCase().replace(/\s+/g, ' '); }
  function rvClubSeason(club, year) { return JSON.stringify([rvClubKey(club), String(year || '')]); }
  function rvLabel(x, seasons, d) {
    var more = seasons.some(function (z) { return z.season === x.season && z.id !== x.id; });
    return esc(x.season) + (more ? ' · ' + esc(x.club || (x.kind === 'live' ? d.club : '') || '구단 미확인') : '');
  }
  function rvLine(d, cur, seasons) {
    var same = (d.seasonLines || []).filter(function (l) { return l && l.season === cur.season; });
    var club = rvClubKey(cur.club);
    var exact = same.filter(function (l) { return club && rvClubKey(l.club) === club; });
    var comp = rvClubKey((cur.row || {}).division);
    if (comp && exact.length > 1) exact = exact.filter(function (l) { return rvClubKey(l.division) === comp; });
    // A single same-club row is unsafe if both competition names disagree.
    if (comp && exact.length === 1 && rvClubKey(exact[0].division) && rvClubKey(exact[0].division) !== comp) return {};
    if (exact.length === 1) return exact[0];
    // Retain untagged legacy rows only for an unambiguous season.
    if (same.length === 1 && !rvClubKey(same[0].club) && seasons.filter(function (x) { return x.season === cur.season; }).length === 1 &&
        (!comp || !same[0].division || comp === rvClubKey(same[0].division))) return same[0];
    return {};
  }
  function rvSeasons(d) {
    var out = [{ id: 'live', season: d.season || '이번 시즌', kind: 'live', pos: d.status && d.status.position }], seen = {}; seen[(d.club || '') + '|' + (d.season || '')] = 1;
    loadJson(rvSnapKey(d), []).slice().reverse().forEach(function (x) { if (x && x.id && x.d && !seen[x.id]) { seen[x.id] = 1; out.push({ id: x.id, season: x.season, club: x.club, kind: 'snap', pos: x.pos, d: x.d }); } });
    loadJson(srKey(d), []).slice().reverse().forEach(function (x) { if (x && x.id && x.html && !seen[x.id]) { seen[x.id] = 1; out.push({ id: x.id, season: x.season, club: x.club, kind: 'frozen', pos: x.pos, html: x.html, title: x.title }); } });
    // v5.21 (GitHub #95): seasons that ended before 야고비 was linked (설정 › 지난 기록) only live in the career rows, so list them too.
    var had = Object.create(null); out.forEach(function (x) { had[rvClubSeason(x.club || (x.kind === 'live' ? d.club : ''), x.season)] = 1; });
    (d.careerSeasons || []).filter(function (c) { return c && c.season && !c.current && (c.season !== d.season || rvClubKey(c.club)) && !had[rvClubSeason(c.club, c.season)]; }).sort(function (a, b) { var k = function (s) { return seasonSortKey(s) || (parseInt(String(s).replace(/\D/g, "").slice(0, 2), 10) || 0) + 2000; }; return k(b.season) - k(a.season); }).forEach(function (c) {
      var id = 'past|' + (c.club || '') + '|' + c.season; if (seen[id] || had[rvClubSeason(c.club, c.season)]) return; seen[id] = 1; had[rvClubSeason(c.club, c.season)] = 1;
      out.push({ id: id, season: c.season, club: c.club, kind: 'past', pos: parseInt(c.position, 10) || '', row: c });
    });
    return out;
  }
  // recap-dense-v1: a KPI tile with no value is left out; a word value (매우 만족, 열광) is set smaller than a number
  function rvKShow(x) { var t = String(x && x[1] != null ? x[1] : '').replace(/<[^>]*>/g, '').trim(); return !!t && t !== '–' && t !== '-'; }
  function rvKW(x) { return /\d/.test(String(x[1]).replace(/<[^>]*>/g, '')) ? '' : ' w'; }
  var RV_PAGES = [['home', '한눈에'], ['table', '순위 · 대회'], ['players', '선수 · 베스트 11'], ['market', '이적 · 재정'], ['honours', '수상 · 업적 · 카드'], ['story', '신문 · 칼럼'], ['timeline', '타임라인'], ['club', '팬 · 구단'], ['next', '다음 시즌 준비'], ['old', '예전 결산 리포트']];

  // The blocks the recap images are made of, taken apart so the review screens can lay them out their own way.
  function rvBlocks(S) {
    var out = {}, box = document.createElement('div'), pages = [];
    try { pages = rcSeasonPages(S, { kind: 'season', shape: 'land', theme: 'club', seasons: [], full: true }); } catch (e) { diagNote('review blocks ' + e); pages = []; }
    pages.forEach(function (pg) {
      try { box.innerHTML = String(pg[1]).normalize('NFC'); } catch (e) { box.innerHTML = pg[1]; }
      var q = function (sel, n) { var e = box.querySelectorAll(sel)[n || 0]; if (!e) return ''; if (!e.children.length && !e.textContent.trim()) return ''; if (e.children.length === 1 && /rc-none/.test(e.children[0].className || '') && !/rc-pitch/.test(e.className)) return ''; return e.outerHTML; };
      if (pg[2] === 'cover') { out.chart = q('.rc-chart'); }
      if (pg[2] === 'xi') { out.pitch = box.querySelector('.rc-pitch .rc-pl') ? q('.rc-pitch') : ''; out.awards = box.querySelector('.rc-aw .rc-awc') ? q('.rc-aw') : ''; }
      if (pg[2] === 'squad') { out.squadTiles = q('.rc-three'); out.squad = q('.rc-tb'); }
      if (pg[2] === 'transfer') { out.dealTiles = q('.rc-three'); out.dealsIn = q('.rc-card', 0); out.dealsOut = q('.rc-card', 1); }
      if (pg[2] === 'table') { out.table = q('.rc-ltc'); out.comps = q('.rc-comps'); out.weather = q('.rc-side > .rc-card', 0); out.moments = q('.rc-side > .rc-card', 1); }
      // A manager report shares the export category but contains no season column.
      if (pg[2] === 'column' && box.querySelector('.rc-cola, .rc-gr')) { out.column = q('.rc-cola'); out.grades = q('.rc-gr'); out.counter = q('.rc-side > .rc-card', 1); }
      if (pg[2] === 'trophy') { out.trophies = q('.rc-tpl'); out.runs = q('.rc-side > .rc-card', 0); out.won = q('.rc-side > .rc-card', 1); out.clubAwards = q('.rc-side > .rc-card', 2); }
    });
    return out;
  }

  // ── Season review, part two: the season month by month, the club around the team, and what next season needs.
  // Everything here is counted from the records already on the other screens; nothing is made up.
  function rvMore(page, S, x) {
    var st = S.status || {}, m = S.market || {}, sq = (S.squad || []).filter(function (p) { return p && p.name; });
    var card = x.card, k6 = x.k6, go = x.go, done = x.done, note = function (t) { return '<p class="rvx-note">' + t + '</p>'; };
    var who = function (p, extra) { return '<div class="rvx-pr" data-pid="' + esc(cleanName(p.name)) + '">' + faceHtml(p.id, cleanName(p.name), 'face xs', 'me') + '<b>' + esc(cleanName(p.name)) + '</b><span>' + esc([posName(p.pos), p.age ? p.age + '세' : ''].filter(Boolean).join(' · ')) + '</span><em>' + extra + '</em></div>'; };
    var bar = function (pct, cls) { pct = Math.max(0, Math.min(100, Math.round(pct || 0))); return '<i class="rvx-bar ' + (cls || '') + '"><u style="width:' + pct + '%"></u></i>'; };
    if (page === 'timeline') {
      var months = {}, order = [], M = function (key) { if (!/^\d{4}-\d{2}$/.test(key)) return null; if (nowKey && key > nowKey) return null; if (!months[key]) { months[key] = { key: key, games: [], ev: [] }; order.push(key); } return months[key]; };
      var nowKey = String(S.gameDate || '').slice(0, 7);
      var seenG = {}, games = [];
      try { games = (perfAll(S).games || []).slice(); } catch (e) { games = []; }
      games.concat(S.recent || []).forEach(function (g) { if (!g || !g.date || !g.opp || !g.res) return; var id = g.date + '|' + g.opp; if (seenG[id]) return; seenG[id] = 1; var mm = M(String(g.date).slice(0, 7)); if (mm) mm.games.push(g); });
      (S.months || []).forEach(function (mo) { var mm = mo && M(String(mo.month || '')); if (mm) mm.book = mo; });
      var first = order.slice().sort()[0] || '';
      (S.awards || []).forEach(function (a) { var mm = a && a.date && a.name ? M(String(a.date).slice(0, 7)) : null; if (mm) mm.ev.push(['🏅', esc(a.name) + (a.winner ? ' · <b>' + esc(cleanName(a.winner)) + '</b>' : '') + (a.detail ? ' <span>' + esc(a.detail) + '</span>' : ''), a.date]); });
      (m.arrivals || []).forEach(function (t) { if (!t || !t.date || !t.player) return; var key = String(t.date).slice(0, 7); if (first && key < first && !months[key]) return; var mm = M(key); if (mm) mm.ev.push(['✈️', '영입 <b>' + esc(cleanName(t.player)) + '</b>' + (t.club ? ' <span>← ' + esc(t.club) + (t.fee ? ' · ' + esc(t.fee) : '') + '</span>' : ''), t.date]); });
      (m.departures || []).forEach(function (t) { if (!t || !t.date || !t.player) return; var key = String(t.date).slice(0, 7); if (first && key < first && !months[key]) return; var mm = M(key); if (mm) mm.ev.push(['👋', '이적 <b>' + esc(cleanName(t.player)) + '</b>' + (t.club ? ' <span>→ ' + esc(t.club) + (t.fee ? ' · ' + esc(t.fee) : '') + '</span>' : ''), t.date]); });
      var r = S.records || {};
      [[r.biggestWin, '💥', '시즌 최다 점수 차 승리'], [r.heaviestDefeat, '🕳️', '시즌 최다 점수 차 패배']].forEach(function (z) { var g = z[0]; if (!g || !g.date || !g.opp) return; var mm = M(String(g.date).slice(0, 7)); if (mm) mm.ev.push([z[1], z[2] + ' <b>' + esc(g.opp) + ' ' + g.gf + '-' + g.ga + '</b>', g.date]); });
      var wx = {}; ((S.extras || {}).weather || []).forEach(function (w) { if (w && w.month) wx[parseInt(w.month, 10)] = w; });
      order.sort();
      var rows = order.map(function (key) {
        var mm = months[key], mon = +key.slice(5, 7), w = wx[mon], mv = null; try { mv = mm.book ? monthMvp(mm.book) : null; } catch (e) { mv = null; }
        mm.games.sort(function (a, b) { return a.date < b.date ? -1 : 1; }); mm.ev.sort(function (a, b) { return a[2] < b[2] ? -1 : 1; });
        var W = 0, D = 0, L = 0; mm.games.forEach(function (g) { if (g.res === 'W') W++; else if (g.res === 'D') D++; else if (g.res === 'L') L++; });
        var rec = w && w.record ? w.record : (W + D + L ? W + '승 ' + D + '무 ' + L + '패' : '');
        var chips = mm.games.map(function (g) { return '<span class="rvx-g ' + (g.res === 'W' ? 'w' : g.res === 'L' ? 'l' : 'd') + '" title="' + esc(md(g.date) + ' · ' + (g.comp || '')) + '">' + (g.home ? '홈' : '원정') + ' ' + esc(g.opp) + ' <b>' + g.gf + '-' + g.ga + '</b></span>'; }).join('');
        if (!rec && !chips && !mm.ev.length && !mv) return '';
        return '<div class="rvx-mo"><div class="rvx-mo-h"><i>' + ((w && w.icon) || '📅') + '</i><b>' + mon + '월</b><span>' + esc(w && w.label ? w.label : key.slice(0, 4)) + '</span></div><div class="rvx-mo-b">'
          + (rec ? '<div class="rvx-mo-rec">' + esc(rec) + (w && w.temp ? '<span>경기당 승점 ' + esc(String(w.temp)) + '</span>' : '') + '</div>' : '')
          + (mv ? '<div class="rvx-mo-mvp" data-pid="' + esc(cleanName(mv.name)) + '">' + faceHtml(mv.id, cleanName(mv.name), 'face xs', 'me') + '<span>이달의 선수</span><b>' + esc(cleanName(mv.name)) + '</b><em>평점 ' + num(mv.rating, 2) + ' · ' + mv.apps + '경기 ' + mv.goals + '골 ' + mv.assists + '도움</em></div>' : '')
          + (chips ? '<div class="rvx-gs">' + chips + '</div>' : '')
          + (mm.ev.length ? '<ul class="rvx-ev">' + mm.ev.map(function (e) { return '<li><i>' + e[0] + '</i><span>' + md(e[2]) + '</span><div>' + e[1] + '</div></li>'; }).join('') + '</ul>' : '') + '</div></div>';
      }).join('');
      var bw = r.biggestWin, hd = r.heaviestDefeat;
      var html = k6([['최다 연승', (r.longestWin || 0) + '연승', '모든 대회'], ['최장 무패', (r.longestUnbeaten || 0) + '경기', '모든 대회'], ['가장 큰 승리', bw && bw.opp ? bw.gf + '-' + bw.ga : '–', bw && bw.opp ? (bw.home ? '홈 ' : '원정 ') + bw.opp + ' · ' + md(bw.date) : ''], ['가장 큰 패배', hd && hd.opp ? hd.gf + '-' + hd.ga : '–', hd && hd.opp ? (hd.home ? '홈 ' : '원정 ') + hd.opp + ' · ' + md(hd.date) : ''], ['무실점', (r.cleanSheets || 0) + '경기', ''], ['기록된 달', order.length + '개월', 'Yagobi를 켜 둔 동안 쌓여요']]);
      html += '<div class="rvx-grid g2"><div class="rvx-col">' + card('달마다 돌아보기', '결과 · 이달의 선수 · 영입과 수상', rows ? '<div class="rvx-tl">' + rows + '</div>' : note('경기를 치르면 달마다 기록이 쌓여요.')) + '</div>'
        + '<div class="rvx-col">' + card('시즌 흐름', '라운드별 리그 순위', x.flow) + card('시즌 날씨', '달마다 승-무-패', x.rc(x.B.weather, 'bare')) + card(done ? '시즌의 순간들' : '지금까지의 순간들', '', x.rc(x.B.moments, 'bare')) + '</div></div>';
      return html;
    }
    if (page === 'club') {
      var fans = S.fans || {}, board = S.board || {}, sup = S.supporters || {}, cr = S.crowd || {};
      var rowsOf = function (o, names) { return names.filter(function (n) { return o[n[0]]; }).map(function (n) { return '<div class="rvx-kv"><span>' + n[1] + '</span><b>' + esc(o[n[0]]) + '</b></div>'; }).join(''); };
      var wagePct = m.wagesRaw && m.budgetRaw ? m.wagesRaw * 100 / m.budgetRaw : null;
      var html2 = k6([['팬 온도', fans.mood != null ? fans.mood + ' / 100' : esc(fans.label || '–'), fans.mood != null ? esc(fans.label || '') + ' · 시즌 성적 기준' : ''], ['이사회', esc(board.overall || '–'), '전체 평가'], ['서포터', esc(sup.overall || '–'), '전체 평가'], ['평균 관중', cr.average ? num(cr.average) + '명' : '–', cr.expected ? '기대 ' + num(cr.expected) + '명' : ''], ['주급', esc(m.wages || '–'), m.wageBudget ? '예산 ' + m.wageBudget : ''], ['이적 수지', m.net ? esc(tfNet(S, m.netRaw).v) : '–', m.net ? tfNet(S, m.netRaw).sub : '']]);
      var fanCard = fans.label || fans.text ? '<div class="rvx-mood"><b>' + esc(fans.label || '') + '</b>' + (fans.mood != null ? bar(fans.mood, fans.mood >= 60 ? 'good' : fans.mood < 35 ? 'bad' : '') + '<em>' + fans.mood + '</em>' : '') + '</div>' + (fans.text ? note(esc(fans.text)) : '') + ((fans.trends || []).length ? '<div class="rvx-tags">' + fans.trends.slice(0, 8).map(function (t) { return '<span>#' + esc(t) + '</span>'; }).join('') + '</div>' : '') : '';
      var boardRows = rowsOf(board, [['overall', '전체'], ['matches', '경기 성적'], ['squad', '선수단 관리'], ['transfers', '이적 활동']]), supRows = rowsOf(sup, [['overall', '전체'], ['matches', '경기 성적'], ['squad', '선수단']]);
      var fillPct = cr.capacity && cr.average ? Math.min(100, Math.round(cr.average * 100 / cr.capacity)) : null;   // home-ground-v1
      var groundRows = (cr.stadium ? '<div class="rvx-kv"><span>구장</span><b>' + esc(cr.stadium) + (cr.since ? ' <em>' + esc(cr.since) + '년 개장</em>' : '') + '</b></div>' : '') + (cr.capacity ? '<div class="rvx-kv"><span>수용 인원</span><b>' + num(cr.capacity) + '석</b></div>' : '');
      var crowdRows = groundRows + (cr.average ? '<div class="rvx-kv"><span>평균 관중</span><b>' + num(cr.average) + '명' + (fillPct != null ? ' <em>' + (cr.capacity && cr.average >= cr.capacity ? '평균이 수용 인원 이상 (만원)' : '평균 ' + Math.min(99, fillPct) + '% 채움') + '</em>' : '') + '</b></div>' + (fillPct != null ? bar(fillPct, fillPct >= 90 ? 'good' : fillPct < 60 ? 'warn' : '') : '') + (cr.expected ? '<div class="rvx-kv"><span>기대 관중</span><b>' + num(cr.expected) + '명 <em class="' + (cr.average >= cr.expected ? 'up' : 'dn') + '">' + (cr.average >= cr.expected ? '+' : '') + num(cr.average - cr.expected) + '</em></b></div>' : '') + (cr.best ? '<div class="rvx-kv"><span>최다 관중</span><b>' + num(cr.best) + '명' + (cr.bestOpp ? ' <em>' + esc(cr.bestOpp) + (cr.bestDate ? ' · ' + md(cr.bestDate) : '') + '</em>' : '') + '</b></div>' : '') + (cr.homeGames ? '<div class="rvx-kv"><span>홈 경기</span><b>' + cr.homeGames + '경기' + (cr.full != null ? ' <em>거의 꽉 참(95%+) ' + cr.full + '경기</em>' : '') + '</b></div>' : '') + (cr.tickets ? '<div class="rvx-kv"><span>시즌권</span><b>' + num(cr.tickets) + '명</b></div>' : '') : '');
      var prom = (S.promises || []).filter(function (p) { return p && (p.title || p.text); });
      var promRows = prom.slice(0, 8).map(function (p) { var ok = /지킴|완료|달성/.test(p.status || ''), bad = /실패|어김|못/.test(p.status || ''); return '<div class="rvx-prm"><b>' + esc(p.title || p.text) + '</b><span>' + esc([p.target, p.text && p.text !== p.title ? p.text : ''].filter(Boolean).join(' · ')) + '</span>' + (p.pct != null ? bar(p.pct, ok ? 'good' : bad ? 'bad' : '') : '') + '<em class="' + (ok ? 'up' : bad ? 'dn' : '') + '">' + esc(p.status || '') + (p.ongoing && p.daysLeft != null ? ' · ' + p.daysLeft + '일 남음' : '') + '</em></div>'; }).join('');
      var money = (m.transferBudgetStart || m.transferBudget || m.wages) ? (m.transferBudgetStart ? '<div class="rvx-kv"><span>시즌 시작 이적 예산</span><b>' + esc(m.transferBudgetStart) + '</b></div>' : '') + (m.transferBudget ? '<div class="rvx-kv"><span>남은 이적 예산</span><b>' + esc(m.transferBudget) + '</b></div>' : '') + (m.paid ? '<div class="rvx-kv"><span>영입에 쓴 돈</span><b>' + esc(m.paid) + '</b></div>' : '') + (m.received ? '<div class="rvx-kv"><span>이적으로 번 돈</span><b>' + esc(m.received) + '</b></div>' : '')
        + (m.wages ? '<div class="rvx-kv"><span>주급 / 예산</span><b>' + esc(m.wages) + (m.wageBudget ? ' / ' + esc(m.wageBudget) : '') + '</b></div>' + (wagePct != null ? bar(wagePct, wagePct > 100 ? 'bad' : wagePct > 92 ? 'warn' : 'good') : '') : '') + (m.policy ? note('영입 방침: ' + esc(m.policy)) : '') : '';
      var iss = (S.issues || []).filter(function (i) { return i && i.text; });
      html2 += '<div class="rvx-grid g3"><div class="rvx-col">' + (card('팬 온도', go('fans', '팬 광장'), fanCard) || card('팬 온도', '', note('팬 반응이 쌓이면 나와요.'))) + card(cr.stadium || cr.capacity ? '홈 구장 · 관중' : '관중', '', crowdRows) + '</div>'
        + '<div class="rvx-col">' + (card('이사회 평가', go('club', '기자회견'), boardRows) || card('이사회 평가', '', note('이사회 평가를 읽으면 나와요.'))) + card('서포터 평가', '', supRows) + card('감독의 약속', prom.length + '건', promRows) + '</div>'
        + '<div class="rvx-col">' + card('돈 이야기', go('market', 'LIVE 이적시장'), money) + card('돈의 흐름', S.seasonComplete ? '시즌 초 → 시즌 끝' : '시즌 초 → 지금', rvSafe(rvFlow, S)) + card('선수단 분위기', iss.length ? '불만 ' + iss.length + '건' : '', iss.length ? iss.slice(0, 6).map(function (i) { return '<div class="rvx-kv"><span>' + esc(i.player ? cleanName(i.player) : '') + '</span><b>' + esc(i.text) + (i.severity ? ' <em>' + esc(i.severity) + '</em>' : '') + '</b></div>'; }).join('') : note('지금 불만을 말한 선수는 없어요.')) + '</div></div>';
      html2 += card('구단 살림 연표', '시즌마다 관중 · 잔액 · 연봉', rvSafe(rvLedger, S), 'rvx-ldgc');
      return html2;
    }
    if (page === 'next') {
      var left = function (p) { var v = null; try { v = p.contract ? dkMonths(S, p.contract) : null; } catch (e) { v = null; } return v; };
      var exp = sq.map(function (p) { return { p: p, m: left(p) }; }).filter(function (z) { return z.m != null && z.m >= 0 && z.m <= 13; }).sort(function (a, b) { return a.m - b.m || (b.p.minutes || 0) - (a.p.minutes || 0); });
      var ages = sq.filter(function (p) { return p.age; }), avgAge = ages.length ? ages.reduce(function (a, p) { return a + p.age; }, 0) / ages.length : null;
      var old = sq.filter(function (p) { return p.age >= 31; }).sort(function (a, b) { return b.age - a.age || (b.minutes || 0) - (a.minutes || 0); });
      var young = sq.filter(function (p) { return p.age && p.age <= 21 && (p.apps || 0) >= 1; }).sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); });
      var G = { G: ['골키퍼', []], D: ['수비', []], M: ['미드필더', []], A: ['공격', []] };
      sq.forEach(function (p) { var g = p.keeper ? 'G' : cardGroupOf(p.pos); (G[g] || G.M)[1].push(p); });
      var need = { G: 2, D: 7, M: 6, A: 5 }, thin = [];
      var depth = ['G', 'D', 'M', 'A'].map(function (k) {
        var l = G[k][1], rated = l.filter(function (p) { return p.rating && p.apps >= 3; }), avgR = rated.length ? rated.reduce(function (a, p) { return a + p.rating; }, 0) / rated.length : null, ag = l.filter(function (p) { return p.age; }), avA = ag.length ? ag.reduce(function (a, p) { return a + p.age; }, 0) / ag.length : null;
        var goneSoon = l.filter(function (p) { var v = left(p); return v != null && v >= 0 && v <= 13; }).length, short = l.length < need[k];
        if (short) thin.push(G[k][0]);
        return '<div class="rvx-dp' + (short ? ' thin' : '') + '"><b>' + G[k][0] + '</b><strong>' + l.length + '명</strong><span>' + [avgR != null ? '평균 평점 ' + num(avgR, 2) : '', avA != null ? '평균 ' + num(avA, 1) + '세' : '', goneSoon ? '계약 임박 ' + goneSoon + '명' : ''].filter(Boolean).join(' · ') + '</span>' + (short ? '<em>인원이 적어요</em>' : '') + '</div>';
      }).join('');
      var y = S.youth || {}, yp = (y.players || []).filter(function (p) { return p && p.name; }).slice().sort(function (a, b) { return (b.ovr || 0) - (a.ovr || 0); });
      var todo = [];
      var keyExp = exp.filter(function (z) { return (z.p.starts || 0) >= 5 || (z.p.apps || 0) >= 8; });
      if (keyExp.length) todo.push(['📝', '주전급 <b>' + keyExp.length + '명</b>의 계약이 1년 안에 끝나요: ' + keyExp.slice(0, 3).map(function (z) { return esc(lastName(z.p.name)); }).join(', ') + (keyExp.length > 3 ? ' 외' : '')]);
      if (thin.length) todo.push(['🧩', '<b>' + thin.join(' · ') + '</b> 자리는 인원이 적어요']);
      var oldKey = old.filter(function (p) { return (p.starts || 0) >= 5; });
      if (oldKey.length) todo.push(['⏳', '31세 이상 주전이 <b>' + oldKey.length + '명</b>이에요: ' + oldKey.slice(0, 3).map(function (p) { return esc(lastName(p.name)) + '(' + p.age + ')'; }).join(', ')]);
      var n = (st.won || 0) + (st.drawn || 0) + (st.lost || 0);
      if (n >= 5 && st.goalsAgainst / n >= 1.5) todo.push(['🛡️', '경기당 <b>' + num(st.goalsAgainst / n, 2) + '실점</b>이에요. 수비 보강을 생각해 볼 만해요']);
      if (n >= 5 && st.goalsFor / n < 1.1) todo.push(['⚽', '경기당 <b>' + num(st.goalsFor / n, 2) + '득점</b>이에요. 골을 넣어 줄 선수가 필요해요']);
      if (m.wageLeftRaw != null && m.wageLeftRaw < 0) todo.push(['💸', '주급이 예산을 넘었어요']);
      if (y.previewValid && y.previewTitle) todo.push(['🌱', esc(y.previewTitle)]);
      if (m.loansOut) todo.push(['🔁', '임대 보낸 선수 <b>' + m.loansOut + '명</b>이 돌아올 예정이에요']);
      var html3 = k6([['계약 임박', exp.length + '명', '13개월 안에 만료'], ['평균 나이', avgAge != null ? num(avgAge, 1) + '세' : '–', '31세 이상 ' + old.length + '명'], ['21세 이하', young.length + '명', '이번 시즌 출전한 선수'], ['다음 이적 예산', esc(m.transferBudgetNext || m.transferBudget || '–'), m.transferBudgetNext ? '다음 시즌 예상' : m.transferBudget ? '지금 남은 예산' : ''], ['다음 주급 예산', esc(m.wageBudgetNext || m.wageBudget || '–'), m.wages ? '지금 주급 ' + m.wages : ''], ['임대 중', (m.loansOut || 0) + '명', '']]);
      html3 += '<div class="rvx-grid g3"><div class="rvx-col">' + card(done ? '여름에 할 일' : '미리 보는 숙제', '기록에서 뽑은 것만', todo.length ? '<ul class="rvx-todo">' + todo.map(function (t) { return '<li><i>' + t[0] + '</i><div>' + t[1] + '</div></li>'; }).join('') + '</ul>' : note('지금은 급한 숙제가 없어요.')) + card('포지션별 인원', go('squad', 'LIVE 스쿼드'), '<div class="rvx-dps">' + depth + '</div>') + '</div>'
        + '<div class="rvx-col">' + card('계약이 끝나 가는 선수', exp.length + '명 · ' + go('desk', '영입 데스크'), exp.length ? '<div class="rvx-prs">' + exp.slice(0, 12).map(function (z) { return who(z.p, (z.m < 1 ? '이번 달' : Math.round(z.m) + '개월') + ' · ' + (z.p.apps || 0) + '경기' + (z.p.rating ? ' ' + num(z.p.rating, 2) : '')); }).join('') + '</div>' + (exp.length > 12 ? note('외 ' + (exp.length - 12) + '명') : '') : note('13개월 안에 계약이 끝나는 선수가 없어요.')) + '</div>'
        + '<div class="rvx-col">' + card('세대교체', '31세 이상', old.length ? '<div class="rvx-prs">' + old.slice(0, 6).map(function (p) { return who(p, (p.apps || 0) + '경기' + (p.rating ? ' · ' + num(p.rating, 2) : '')); }).join('') + '</div>' : note('31세 이상 선수가 없어요.'))
        + card('자라는 선수', '21세 이하 · ' + go('youth', '유소년'), young.length ? '<div class="rvx-prs">' + young.slice(0, 6).map(function (p) { return who(p, (p.apps || 0) + '경기' + (p.rating ? ' · ' + num(p.rating, 2) : '')); }).join('') + '</div>' : (yp.length ? '<div class="rvx-prs">' + yp.slice(0, 6).map(function (p) { return '<div class="rvx-pr"><b>' + esc(cleanName(p.name)) + '</b><span>' + esc([p.pos, p.age ? p.age + '세' : ''].filter(Boolean).join(' · ')) + '</span><em>' + (p.grade ? esc(p.grade) + ' 등급' : '') + '</em></div>'; }).join('') + '</div>' : note('이번 시즌 출전한 21세 이하 선수가 없어요.')))
        + (y.previewValid && (y.previewTitle || y.previewText) ? card('유소년 인테이크', esc(y.previewStatus || ''), '<b class="rvx-yt">' + esc(y.previewTitle || '') + '</b>' + (y.previewText ? note(esc(y.previewText)) : '')) : '') + '</div></div>';
      return html3;
    }
    return '';
  }
  // heffem-r1 (12-07, MOTTA 비교 R1 · Fable 검수: 새 띠 금지, 결산 머리 줄 뒤에): what is left and when the final recap comes.
  // League games left = FM's own count; cups only those FM has put on the fixture list.
  function rvLeft(S) {
    var st = (S && S.status) || {}, out = '';
    if (st.remaining != null) out += ' · 남은 리그 ' + st.remaining + '경기';
    try { var cupRe = /컵|cup|trophy|트로피|플레이오프|play-?off|챔피언스|유로파|컨퍼런스|champions|europa|conference|shield|실드/i, c = (S.next || []).filter(function (g) { return g && g.opp && cupRe.test(g.comp || ''); }).length; if (c) out += ' · 잡힌 컵 경기 ' + c; } catch (e) { }
    return out + (st.remaining != null || out ? ' · 최종 결산은 리그 마지막 경기 뒤' : '');
  }
  function renderReview(d) {
    var v = $('view-review'); if (!v || !d || state.mode !== 'report') return;
    var page = state.rvPage || 'home'; if (page === 'old') return;
    if (state.rvCareer !== (d.career || d.club || '')) { state.rvCareer = d.career || d.club || ''; state.rvSeason = 'live'; }
    var seasons = rvSeasons(d), cur = seasons.filter(function (x) { return x.id === (state.rvSeason || 'live'); })[0] || seasons[0];
    state.rvSeason = cur.id;
    var S = cur.kind === 'live' ? d : cur.kind === 'snap' ? cur.d : null, st = (S && S.status) || {}, done = !!(S && S.seasonComplete);
    var sig = [cur.id, page, d.career, d.club, d.season, state.version, d.gameDate, st.played, st.position, document.documentElement.getAttribute('data-theme') || ''].join('|');
    if (v.getAttribute('data-sig') === sig && v.firstChild) return;
    v.setAttribute('data-sig', sig);
    [].forEach.call(document.querySelectorAll('#rsubs .sub'), function (b) { b.classList.toggle('on', b.getAttribute('data-rv') === page); });
    var name = (RV_PAGES.filter(function (x) { return x[0] === page; })[0] || RV_PAGES[0])[1];
    var bar = '<div class="rvx-top"><div><b>' + esc(name) + '</b><span>' + esc(cur.kind === 'live' ? (done ? '시즌이 끝났어요 · 이 결산은 보관돼요' : '진행 중인 시즌의 중간 결산 · 리그 ' + (st.played || 0) + '경기 시점' + rvLeft(S)) : cur.kind === 'snap' ? '시즌이 끝난 날의 기록 그대로' : '예전 방식으로 보관된 결산') + '</span></div>'
      + (S ? '<button type="button" class="ghost rvx-all" data-rvsaveall="1" title="이 시즌 결산 이미지를 1280×720 PNG로 한 번에 저장해요 (커뮤니티 글에 맞는 크기)">📦 전부 저장 <small>1280×720</small></button>' : '')
      + '<div class="rvx-seasons">' + seasons.slice(0, 9).reverse().map(function (x) { return '<button type="button" class="' + (x.id === cur.id ? 'on' : '') + '" data-rvseason="' + esc(x.id) + '" title="' + esc((x.club || d.club || '') + (x.pos ? ' · ' + x.pos + '위' : '')) + '">' + rvLabel(x, seasons, d) + (x.kind === 'live' && !done ? ' · 진행 중' : '') + '</button>'; }).join('') + '</div>'
      + (cur.kind === 'live' && !state.noClub && (st.played || 0) >= 5 ? '<button type="button" class="ghost rvx-post" data-rvpost="1" title="결과 · 올해의 선수들 · 선수 스탯 2장을 사진으로, 한 줄 요약과 글 본문까지">📤 커뮤니티에 올리기</button>' : '') + '</div>';   // recappost-v1 · rv-saveall-v1
    var card = function (title, small, inner, cls) { return inner ? '<div class="card rvx-card ' + (cls || '') + '"><h3>' + title + (small ? '<small>' + small + '</small>' : '') + '</h3>' + inner + '</div>' : ''; };
    var rc = function (inner, cls) { return inner ? '<div class="rvx-rc ' + (cls || '') + '">' + inner + '</div>' : ''; };
    var go = function (view, label) { return '<button type="button" class="linkbtn" data-rvlive="' + view + '">' + label + ' →</button>'; };
    var html = bar;
    if (cur.kind === 'past') {
      // A season from before 야고비 was linked: what the save's history keeps (순위 · 성적 · MVP · 트로피), nothing made up.
      var c = cur.row || {}, ln = rvLine(d, cur, seasons);
      var kp = [['최종 순위', esc(c.position || (ln.pos ? ln.pos + '위' : '–')), ln.teams ? ln.teams + '팀 중' : (c.division || '')], ['결과', esc(c.outcome || '–'), c.division || ''], ['승점', ln.points != null ? ln.points : '–', ln.played ? ln.played + '경기' : ''], ['전적', ln.won != null && ln.drawn != null && ln.lost != null ? ln.won + '승 ' + ln.drawn + '무 ' + ln.lost + '패' : '–', ''], ['득실', ln.gf != null && ln.ga != null ? ln.gf + ' : ' + ln.ga : '–', ''], ['시즌 MVP', esc(c.mvp || '–'), c.trophies ? '🏆 ' + c.trophies : '']];
      html += '<div class="card rvx-card"><h3>' + esc(cur.season + ' · ' + (c.club || '')) + '<small>' + esc(c.division || '') + '</small></h3><p class="rvx-note">이 시즌은 야고비를 연결하기 전에 끝나서, 세이브에 남은 기록(지난 기록 불러오기)으로 요약해 보여 드려요. 경기별 기록 · 베스트 11 · 신문은 야고비가 함께한 시즌부터 쌓여요.</p></div>'
        + '<div class="rvx-kpis n' + kp.filter(rvKShow).length + '">' + kp.filter(rvKShow).map(function (x) { return '<div class="rvx-k' + rvKW(x) + '"><small>' + x[0] + '</small><b>' + x[1] + '</b><span>' + esc(x[2] || '') + '</span></div>'; }).join('') + '</div>';
      v.innerHTML = html; return;
    }
    if (!S) {
      // An older season: the page archived at the time, as it is.
      html += '<div class="card rvx-card"><h3>' + esc(cur.season + ' · ' + (cur.club || '')) + '<small>' + esc(cur.title || '') + '</small></h3><p class="rvx-note">이 시즌은 새 결산 화면이 생기기 전에 끝나서, 그때 보관된 결산을 그대로 보여 드려요. 앞으로 끝나는 시즌은 모든 화면으로 볼 수 있어요.</p></div><div class="sr-page rvx-frozen">' + cur.html + '</div>';
      v.innerHTML = html; return;
    }
    if (page === 'home') html += modPiece('potm', 'line', [S, d]);
    if (page === 'market' && Array.isArray(S.squad) && S.squad.some(function (p) { return p && !p.loanedIn && p.contract; }) && window.YG.gx7Slot) html += window.YG.gx7Slot('contracts', [S, true], '');
    if (page === 'market' && !matchOnNow()) html += modPiece('xai', 'recap', [S]);   // xbook and its built-in fallback
    var B = rvBlocks(S), pk = {}; try { pk = seasonPicks(S); } catch (e) { pk = {}; }
    // The season line as LIVE draws it (the recap's own drawing stretched its labels here).
    var flow = ''; try { flow = S.chart && (S.chart.rounds || []).length ? '<div class="rvx-flow">' + chartSvg(S.chart, true) + '</div>' : ''; } catch (e) { flow = ''; } if (!flow) flow = rc(B.chart, 'flow');
    var pre = !done && !(st.played > 0), soon = '<p class="rvx-note">첫 경기를 치르면 여기가 채워져요.</p>';
    var fixtures = (S.next || []).filter(function (g) { return g && g.opp; }).slice(0, 6).map(function (g) { return '<div class="rvx-fx"><span>' + esc(md(g.date)) + '</span>' + teamLogo(S, g.opp, 'tlogo') + '<b>' + (g.home ? '홈 ' : '원정 ') + esc(g.opp) + '</b><em>' + esc(g.comp || '') + '</em></div>'; }).join('');
    var arrIn = ((S.market || {}).arrivals || []), depOut = ((S.market || {}).departures || []);
    if (pre) html = html.replace(/진행 중인 시즌의 중간 결산 · 리그 0경기 시점/, '시즌 시작 전 · 경기가 쌓이면 결산이 채워져요');
    var k6 = function (list) { list = list.filter(rvKShow); return '<div class="rvx-kpis n' + list.length + '">' + list.map(function (x) { return '<div class="rvx-k' + rvKW(x) + '"><small>' + x[0] + '</small><b>' + x[1] + '</b><span>' + esc(x[2] || '') + '</span></div>'; }).join('') + '</div>'; };
    var m = S.market || {}, r = S.records || {}, gd = (st.goalsFor || 0) - (st.goalsAgainst || 0), n = (st.won || 0) + (st.drawn || 0) + (st.lost || 0);
    var wonT = []; (S.trophies || []).forEach(function (t) { if ((t.seasons || []).indexOf(S.season) >= 0) wonT.push(t.name); }); (S.cups || []).forEach(function (c) { if (c.winner && wonT.map(function (x) { return x.replace(/\s/g, ''); }).indexOf(String(c.name).replace(/\s/g, '')) < 0) wonT.push(c.name); });
    // Keep the trophy tally consistent with rcSeasonPages on a completed league win.
    if (done && st.position === 1 && S.division && !wonT.some(function (nm) { return rvClubKey(nm) === rvClubKey(S.division); })) wonT.push(S.division);
    if (done && page === 'home') {
      if (cur.kind === 'snap' && S._capsuleLine) html += '<p class="rvx-note">' + esc(S._capsuleLine) + '</p>';
      else if (capsuleKept(S)) html += modPiece('capsule', 'render', [S, 'summary']);
    }
    if (pre && page === 'home') {
      html += '<div class="rvx-hero">' + (S.hasCrest && cur.kind === 'live' ? '<img class="rvx-crest" src="/img/crest?v=' + encodeURIComponent(S.club || '') + '" alt="" onerror="this.remove()">' : '<span class="rvx-crest ph">' + esc((S.club || 'Y').charAt(0)) + '</span>')
        + '<div class="rvx-hl"><span class="rvx-kick">시즌 시작 전' + (S.gameDate ? ' · ' + esc(ymd(S.gameDate)) : '') + '</span><h1>' + esc((S.club || '우리 팀') + ', ' + (S.season || '새') + ' 시즌 출발선') + '</h1><p>' + esc([S.division, S.leagueObjective ? '이사회 목표: ' + S.leagueObjective : ''].filter(Boolean).join(' · ')) + '</p>'
        + '<div class="rvx-acts"><button type="button" class="primary" data-rvlive="squad">👥 LIVE 스쿼드 보기</button><button type="button" class="ghost" data-rvpage="market">💼 여름 이적 보기</button><button type="button" class="ghost" data-rvpage="players">📋 선수단 보기</button></div></div>'
        + '<div class="rvx-pos">' + (S.media ? '<b>' + S.media + '<i>위</i></b><span>시즌 전 언론 예상' + (st.size ? ' · ' + st.size + '팀 중' : '') + '</span>' : '<b>–</b><span>시즌 전 예상 없음</span>') + '</div></div>';
      var first = (S.next || [])[0];
      html += k6([['선수단', (S.squad || []).length + '명', '등록 선수'], ['영입', arrIn.length + '명', m.paid ? '쓴 돈 ' + m.paid : ''], ['방출', depOut.length + '명', m.received ? '번 돈 ' + m.received : ''], ['이적 수지', m.net ? esc(tfNet(d, m.netRaw).v) : '–', m.net ? tfNet(d, m.netRaw).sub : ''], ['주급', esc(m.wages || '–'), m.wageBudget ? '예산 ' + m.wageBudget : ''], ['첫 경기', first ? esc(md(first.date)) : '–', first ? (first.home ? '홈 ' : '원정 ') + first.opp : '']]);
      html += '<div class="rvx-grid g3"><div class="rvx-col">' + card('다가오는 일정', go('now', 'LIVE 현황'), fixtures ? '<div class="rvx-fxs">' + fixtures + '</div>' : soon) + '</div>'
        + '<div class="rvx-col">' + card('새 얼굴', arrIn.length + '명 · ' + go('market', 'LIVE 이적시장'), rc(B.dealsIn, 'bare nohead') || '<p class="rvx-note">아직 영입이 없어요.</p>') + '</div>'
        + '<div class="rvx-col">' + card('결산은 이렇게 채워져요', '', '<ul class="rvx-how"><li><b>첫 경기 뒤</b> 순위 · 승점 · 시즌 흐름이 나와요</li><li><b>경기가 쌓이면</b> 베스트 11 · 올해의 선수 · 성적표 · 칼럼이 나와요</li><li><b>시즌이 끝나면</b> 최종 결산으로 보관되고, 오른쪽 위에서 다시 골라 볼 수 있어요</li></ul>')
        + (seasons.length > 1 ? card('지난 시즌 결산', '', '<div class="rvx-seasons left">' + seasons.slice(1, 9).map(function (x) { return '<button type="button" data-rvseason="' + esc(x.id) + '">' + rvLabel(x, seasons, d) + (x.pos ? ' · ' + x.pos + '위' : '') + '</button>'; }).join('') + '</div>') : '') + '</div></div>';
    } else if (page === 'home') {
      var hl = ['', '']; try { hl = rcHeadline(S); } catch (e) { hl = [(S.club || '') + ' ' + (S.season || ''), '']; }
      html += '<div class="rvx-hero">' + (S.hasCrest && cur.kind === 'live' ? '<img class="rvx-crest" src="/img/crest?v=' + encodeURIComponent(S.club || '') + '" alt="" onerror="this.remove()">' : '<span class="rvx-crest ph">' + esc((S.club || 'Y').charAt(0)) + '</span>')
        + '<div class="rvx-hl"><span class="rvx-kick">' + esc((done ? '시즌 종료' : '중간 결산') + (S.gameDate ? ' · ' + ymd(S.gameDate) : '')) + '</span><h1>' + esc(hl[0]) + '</h1><p>' + esc([hl[1], S.season, S.division].filter(Boolean).join(' · ')) + '</p>'
        + '<div class="rvx-acts">' + (cur.kind === 'live' ? '<button type="button" class="primary" data-rvpage="recap">🖼️ 리캡 이미지 만들기</button>' : '') + '<button type="button" class="ghost" data-rvpage="story">📰 ' + (done ? '결산 특집호' : '신문 · 칼럼') + ' 읽기</button><button type="button" class="ghost" data-rvpage="players">👥 선수 기록 보기</button></div></div>'
        + '<div class="rvx-pos"><b>' + (st.position || '–') + '<i>위</i></b><span>' + (done ? '최종 순위' : '현재 순위') + (st.size ? ' · ' + st.size + '팀 중' : '') + '</span>' + (S.media ? '<em>시즌 전 예상 ' + S.media + '위</em>' : '') + '</div></div>';
      if (st.played > 0 && st.points != null && window.YG.gx7Slot) html += window.YG.gx7Slot('today', [S, true], '');
      html += modPiece('numline', 'review', [S]);   // numline-v1: the selected season, including archived squads
      if (!matchOnNow() && S.stats && Array.isArray(S.stats.players) && Array.isArray(S.squad)) html += modPiece('ideas3', 'blind', [S, true]);
      html += k6([[rcBasis('league', st.played) + ' · 승점', st.points != null ? st.points : '–', st.ppg != null ? '경기당 ' + num(st.ppg, 2) + '점' : ''], [rcBasis('league', st.played) + ' · 승 · 무 · 패', (st.won || 0) + ' · ' + (st.drawn || 0) + ' · ' + (st.lost || 0), n ? '승률 ' + Math.round((st.won || 0) * 100 / n) + '%' : ''], [rcBasis('league', st.played) + ' · 득점 · 실점', (st.goalsFor || 0) + ' : ' + (st.goalsAgainst || 0), '득실 ' + (gd > 0 ? '+' : '') + gd],
        ['득점왕', pk.scorer && pk.scorer.goals ? esc(lastName(pk.scorer.name)) : '–', pk.scorer && pk.scorer.goals ? pk.scorer.goals + '골' : ''], ['최고 평점', pk.mvp ? esc(lastName(pk.mvp.name)) : '–', pk.mvp ? '평점 ' + num(pk.mvp.rating, 2) : ''], ['트로피', wonT.length + '개', wonT.length ? wonT.slice(0, 2).join(', ') : S.trophyTotal ? '커리어 통산 ' + S.trophyTotal + '개' : '']]);
        if (!matchOnNow()) html += modPiece('dash', 'review', [S, pk.mvp]);
        if (r.cleanSheets != null || r.longestWin != null) html += '<p>' + rcBasis('all') + ' · '
          + [r.cleanSheets != null ? '무실점 ' + r.cleanSheets + '경기' : '', r.longestWin != null ? '최다 연승 ' + r.longestWin + '연승' : ''].filter(Boolean).join(' · ') + '</p>';
      html += '<div class="rvx-grid g3"><div class="rvx-col">' + card('시즌 흐름', '라운드별 리그 순위 · 초록 승 · 회색 무 · 빨강 패', flow) + card('시즌 날씨', '달마다 승-무-패', rc(B.weather, 'bare')) + '</div>'
        + '<div class="rvx-col">' + card('올해의 선수', go('squad', 'LIVE 스쿼드'), rc(B.awards, 'bare')) + '</div>'
        + '<div class="rvx-col">' + card('시즌 성적표', '', rc(B.grades, 'bare')) + card(done ? '시즌의 순간들' : '지금까지의 순간들', '', rc(B.moments, 'bare')) + '</div></div>';
      if (st.played > 0 && st.remaining != null && st.points != null && window.YG.gx7Slot) {
        html += window.YG.gx7Slot('pace', [S, null, null, null, true], '');
      }
    } else if (page === 'table') {
      if (!pre) html += k6([['최다 연승', (r.longestWin || 0) + '연승', '전체 대회'], ['최장 무패', (r.longestUnbeaten || 0) + '경기', '모든 대회'], ['무실점', (r.cleanSheets || 0) + '경기', '전체 대회'], ['무득점', (r.failedToScore || 0) + '경기', '골을 못 넣은 경기'], ['홈', r.home ? r.home.won + '승 ' + r.home.drawn + '무 ' + r.home.lost + '패' : '–', r.home ? r.home.played + '경기' : ''], ['원정', r.away ? r.away.won + '승 ' + r.away.drawn + '무 ' + r.away.lost + '패' : '–', r.away ? r.away.played + '경기' : '']]);
      html += '<div class="rvx-grid g2"><div class="rvx-col">' + card(esc(S.division || '리그') + (done ? ' 최종 순위표' : ' 순위표'), go('now', 'LIVE 현황'), rc(B.table, 'bare tablefill')) + '</div>'
        + '<div class="rvx-col">' + (pre ? card('다가오는 일정', '', fixtures ? '<div class="rvx-fxs">' + fixtures + '</div>' : soon) + card('대회 · 시즌 흐름 · 시즌 날씨', '', soon)
          : card('대회별 성적', '컵 대회는 언제 · 누구에게 · 몇 대 몇으로 끝났는지', rc(B.comps || '<div class="rc-comps"><p class="rc-none">대회 기록을 기다리고 있어요.</p></div>', 'bare')) + card('시즌 흐름', '라운드별 리그 순위', flow) + card('시즌 날씨', '달마다 승-무-패', rc(B.weather, 'bare')) + card(done ? '시즌의 순간들' : '지금까지의 순간들', '', rc(B.moments, 'bare'))) + '</div></div>';
    } else if (page === 'players') {
      if (!pre) html += rc(B.squadTiles, 'tiles');
      html += '<div class="rvx-grid g2"><div class="rvx-col">' + ((function () {
        var on = false; try { on = localStorage.getItem('yagobi.rvcards') === 'on'; } catch (e) { on = false; }
        var btn = '<button type="button" class="linkbtn" data-rvcards="1">' + (on ? '⚽ 기본으로 보기' : '🎴 카드로 보기') + '</button> · 선수를 누르면 선수 창이 열려요', inner = '';
        if (on) { try { state.pitchForce = true; var bx = document.createElement('div'); bx.innerHTML = pitchHtml(S); var pe = bx.querySelector('.pitch'); inner = pe && pe.querySelector('.pcard') ? '<div class="rvx-cardpitch">' + pe.outerHTML + '</div>' : ''; } catch (e) { inner = ''; } state.pitchForce = false; }
        return card(/베스트 11/.test(B.pitch || '') ? '시즌 베스트 11' : '가장 많이 쓴 선발', btn, inner || rc(B.pitch, 'pitch'));
      })() || card('시즌 베스트 11', '', '<p class="rvx-note">선발 명단이 기록되면 포메이션과 함께 나와요.</p>')) + (pre ? '' : (function () { /* rv-lb-v1: team-internal leaderboards here; 올해의 선수 stays on 한눈에 only (no duplicate) */
          var sq0 = ((S && S.squad) || []).filter(function (p) { return p && p.name; }), need = Math.max(3, Math.round(((S && S.status && S.status.played) || 0) * 0.3));
          var top = function (f, ok) { return sq0.filter(ok || function (p) { return f(p) > 0; }).sort(function (a, b) { return f(b) - f(a) || (b.minutes || 0) - (a.minutes || 0); }).slice(0, 5); };
          var col = function (t, L, f, u) { return '<div class="rvx-lb"><b>' + t + '</b>' + (L.length ? L.map(function (p, i) { return '<div class="rvx-kv" data-pid="' + esc(cleanName(p.name)) + '"><span>' + (i + 1) + '. ' + esc(cleanName(p.name)) + '</span><b>' + f(p) + u + '</b></div>'; }).join('') : '<p class="rvx-note">아직 없어요</p>') + '</div>'; };
          var g = function (p) { return p.goals || 0; }, a = function (p) { return p.assists || 0; }, r = function (p) { return p.rating ? num(p.rating, 2) : 0; }, m = function (p) { return p.minutes || 0; };
          var html3 = '<div class="rvx-lbs">' + col('득점', top(g), g, '골') + col('도움', top(a), a, '도움') + col('평점 (' + need + '경기 이상)', top(function (p) { return p.rating || 0; }, function (p) { return p.rating && (p.apps || 0) >= need; }), r, '') + col('출전 시간', top(m), function (p) { return num(m(p)); }, '분') + '</div>';
          try { var fm = fjMomSeason(d, S); if (fm) { var mk = Object.keys(fm.c).sort(function (x, y) { return fm.c[y] - fm.c[x]; }).slice(0, 5); html3 = html3.replace(/<\/div>$/, '') + '<div class="rvx-lb"><b>MOM <small>FM 선정</small></b>' + mk.map(function (n, i) { return '<div class="rvx-kv" data-pid="' + esc(n) + '"><span>' + (i + 1) + '. ' + esc(n) + '</span><b>' + fm.c[n] + '회</b></div>'; }).join('') + (fm.pk ? '<div class="rvx-kv"><span>★ 내 예측 적중</span><b>' + fm.pk[0] + ' / ' + fm.pk[1] + '</b></div>' : '') + '</div></div>'; } } catch (e) { }   // fj-rec-v1: MOM 컬렉션 + ★ 내 예측
          return card('팀 안 순위', '우리 선수끼리 · 올해의 선수는 한눈에', html3);
        })()) + '</div>'
        + '<div class="rvx-col">' + (pre ? '' : (function () { try { return growReportCard(cur.kind === 'live' ? d : d, S.season, cur.kind === 'live'); } catch (e) { return ''; } })()) + card(pre ? '선수단' : '선수단 기록', '포지션 순서 · 줄을 누르면 선수 창 · ' + go('stats', 'LIVE 기록실'), rc(B.squad, 'bare')) + '</div></div>';
      if (!pre && Array.isArray(S.squad) && !matchOnNow()) html += modPiece('ideas3', 'subMinutes', [S]);
      if (Array.isArray(S.squad) && !matchOnNow()) html += modPiece('ideas3', 'footMap', [S, true]);
      if (!pre && S.stats && Array.isArray(S.stats.players) && Array.isArray(S.squad) && window.YG.gx7Slot) {
        var gxComps = S.records && S.records.comps;
        var gxPlayed = Array.isArray(gxComps) && gxComps.length ? gxComps.reduce(function (sum, row) {
          return sum + (row && !row.sep && !/친선|friendly/i.test(row.name || '') ? (+row.played || 0) : 0);
        }, 0) : +st.played;
        if (gxPlayed >= 5) html += window.YG.gx7Slot('finishing', [S, gxPlayed, true], '');
      }
    } else if (page === 'market' && window.YG.mods.xbook) {   // xbook-v1: 이적 장부 (mod-xbook.js)
      var xbh = ''; try { xbh = window.YG.mods.xbook.page(S, v, {}); } catch (e) { diagNote('xbook ' + e); xbh = ''; }
      html += xbh || card('이적 · 재정', '', '<p class="rvx-note">이 화면을 그리지 못했어요. 다른 화면은 그대로 볼 수 있어요.</p>');
    } else if (page === 'market') {
      if (!v.xbAsk) { v.xbAsk = 1; loadMod('xbook', function () { v.xbAsk = 0; if (window.YG.mods.xbook && state.rvPage === 'market') { v.removeAttribute('data-sig'); try { renderReview(state.data); } catch (e) { } } }); }
      html += rc(B.dealTiles, 'tiles');
      var sg = ''; try { sg = signingReportCard(S); } catch (e) { sg = ''; }
      html += '<div class="rvx-grid g2"><div class="rvx-col">' + sg + '</div><div class="rvx-col">' + card('들어온 선수', go('market', 'LIVE 이적시장'), rc(B.dealsIn, 'bare nohead')) + card('떠난 선수', '', rc(B.dealsOut, 'bare nohead')) + '</div></div>';
    } else if (page === 'honours') {
      var earned = (S.achievements && S.achievements.earned) || [], cs = { list: [] }; try { cs = cardsAll(S); } catch (e) { cs = { list: [] }; }
      var seaCards = (cs.list || []).filter(function (c) { return c.club === S.club && c.sea === S.season && CARD_T[c.t]; }), special = clvUniq(cs, seaCards.filter(function (c) { return c.t !== 'base'; })).sort(function (a, b) { return CARD_T[b.t].rar - CARD_T[a.t].rar || (b.ovr || 0) - (a.ovr || 0); });
      var cardsHtml = ''; try { cardsHtml = special.slice(0, 8).map(function (c) { return cardHtml(c, cs, {}); }).join(''); } catch (e) { cardsHtml = ''; }
      html += k6([['트로피', wonT.length + '개', wonT.join(', ') || (done ? '이번 시즌은 없어요' : '아직 없어요')], ['공식 수상', (S.awards || []).length + '개', '게임 속 수상'], ['업적', earned.length + '개', '이번 시즌 달성'], ['카드', seaCards.length + '장', '스페셜 ' + special.length + '장']]);
      html += '<div class="rvx-grid g2"><div class="rvx-col">' + card('이번 시즌 트로피', go('trophy', '트로피룸'), rc(B.trophies, 'bare trophy')) + card('대회별 성적', '', rc(B.runs, 'bare nohead'))
        + card('🏅 이번 시즌 업적', earned.length + '개 · ' + go('ach', '업적 전체'), earned.length ? '<div class="rvx-ach">' + earned.slice(0, 40).map(function (x) { var t = tierInfo[x.tier] || ['', '', '🏅']; return '<span class="t-' + esc(x.tier || '') + '" title="' + esc(x.how || x.desc || '') + '">' + t[2] + ' ' + esc(x.name) + '</span>'; }).join('') + '</div>' : '<p class="rvx-note">아직 달성한 업적이 없어요.</p>') + '</div>'
        + '<div class="rvx-col">' + card('받은 상', '게임 속 공식 수상', rc(B.won, 'bare nohead')) + (pre ? card('구단 자체 시상', '', soon) : card('구단 자체 시상', '시즌 기록으로 뽑은 상', rc(B.clubAwards, 'bare nohead')))
        + (function () { var hh = ''; try { var DD = deckAll(S), he = DD.hall.filter(function (h) { return h.id === deckId(S); })[0]; if (!he && cur.kind === 'live') { var BB = deckBuild(S, cs); if (BB.cards.length) he = { score: BB.score, grade: BB.grade, ovr: BB.ovr, bonus: BB.bonus, rep: BB.rep, live: 1 }; } if (he) { var rb = he.rep ? cardHtml(he.rep, cs, { small: true }).replace(/ data-ycard="[^"]*"/, '') : ''; hh = '<div class="rvx-hall">' + rb + '<div><b>' + he.score + '점 <i class="ygrade g-' + esc(he.grade || 'D') + '">' + esc(he.grade || '') + '</i></b><span>시즌 덱 · OVR ' + he.ovr + ' + 시너지 ' + he.bonus + '</span><em>' + (he.live ? '시즌이 끝나면 덱 기록실에 보관돼요' : '👑 덱 기록실에 보관됨') + '</em></div></div>'; } } catch (e) { hh = ''; } return hh ? card('🏛️ 시즌 덱 · 대표 카드', go('deck', '시즌 덱'), hh) : ''; })()
        + card('🎴 이번 시즌 카드 하이라이트', '귀한 카드부터 · ' + go('cards', '카드 앨범'), cardsHtml ? '<div class="rvx-cards">' + cardsHtml + '</div>' : '<p class="rvx-note">경기에서 활약하면 스페셜 카드가 쌓여요.</p>') + '</div></div>';
    } else if (page === 'story') {
      var paper = ''; try { paper = pre ? '' : paperCard(S); /* paper-back-v2: full paper, not stand2's short one */ } catch (e) { paper = ''; }
      if (pre) { var tn = ''; try { tn = transferNewsHtml(S); } catch (e) { tn = ''; } paper = '<div class="card paper"><div class="pp-mast"><b>FM 스포츠 데일리</b><span>' + esc(ymd(S.gameDate)) + ' · ' + esc(S.season || '') + ' 시즌 개막 전</span></div>' + (tn || '<p>개막 전이에요. 첫 경기가 끝나면 1면 칼럼부터 실려요.</p>') + '</div>'; }
      // Only the masthead is asynchronous. Keep book navigation, the existing article and the report in place.
      var gxHead = window.YG.gx7Slot ? window.YG.gx7Slot('press', [S], '') : '';
      html += '<section class="gx7 gx7-press">' + gxHead;
      html += '<div class="rvx-grid g2"><div class="rvx-col">' + (paper || card('신문', '', '<p class="rvx-note">경기가 쌓이면 신문이 나와요.</p>')) + '</div><div class="rvx-col">' + (pre ? card('시즌 칼럼 · 성적표', '', soon) : card('시즌 칼럼', '가상 칼럼니스트 · 실제 인물이 아니에요', rc(B.column, 'bare column')) + card('시즌 성적표', '', rc(B.grades, 'bare')) + card('반대편 시선', '', rc(B.counter, 'bare nohead'))) + '</div></div>';
      html += '</section>';
    }
    if (page === 'timeline' || page === 'club' || page === 'next') {
      var more = ''; try { more = rvMore(page, S, { card: card, k6: k6, go: go, rc: rc, B: B, done: done, pre: pre, flow: flow }); } catch (e) { diagNote('review ' + page + ' ' + e); more = ''; }
      html += more || card(esc(name), '', '<p class="rvx-note">이 화면을 그리지 못했어요. 다른 화면은 그대로 볼 수 있어요.</p>');
    }
    v.innerHTML = html;
    // The original review remains usable while the optional module loads. Its slot belongs to this render only.
    if ((page === 'table' || page === 'honours') && !matchOnNow()) {
      v.insertAdjacentHTML('beforeend', modPiece('ideas3', 'seasonReview', [v, S, page, seasonSortKey, md]));
    }
    try { rcLoadImages(v); } catch (e) { }
    if (v.rvBound) return; v.rvBound = true;
    v.addEventListener('click', function (e) {
      var b;
      if ((b = e.target.closest('[data-rvseason]'))) { state.rvSeason = b.getAttribute('data-rvseason'); v.removeAttribute('data-sig'); try { renderReview(state.data); } catch (er) { } window.scrollTo(0, 0); return; }
      if ((b = e.target.closest('[data-rvcards]'))) { try { localStorage.setItem('yagobi.rvcards', localStorage.getItem('yagobi.rvcards') === 'on' ? 'off' : 'on'); } catch (er) { } v.removeAttribute('data-sig'); try { renderReview(state.data); } catch (er) { } return; }
      if ((b = e.target.closest('[data-rvpage]'))) return rvGo(b.getAttribute('data-rvpage'));
      if (e.target.closest('[data-rvpost]')) return loadMod('recappost', function () { var m = window.YG.mods.recappost; if (m && state.data) m.open(state.data); });   // recappost-v1
      if ((b = e.target.closest('[data-rvsaveall]'))) return rvSaveAll(b);   // rv-saveall-v1
      if ((b = e.target.closest('[data-rvlive]'))) { setMode('live', true); state.userChose = true; showView(b.getAttribute('data-rvlive')); window.scrollTo(0, 0); return; }
    });
  }
  // ══ Season recap images: five pages (or two for a multi-season project) drawn here from the records, in the
  // shape and colours the user picks, saved as PNG. Numbers come straight from the data; an AI, when one is
  // connected, only lends the cover its title line. Works mid-season too (a "so far" report).
  var RC_CSS = [
    '.rc-page{position:relative;box-sizing:border-box;overflow:hidden;max-width:none!important;flex:none;white-space:normal;word-break:normal;text-transform:none;letter-spacing:normal;font-weight:400;font-style:normal;font-family:"Pretendard","Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif;color:var(--ink);background:var(--bg);--c:#f28c28;--ink:#f3f6fb;--mut:#9aa6ba;--bg:#0c1220;--panel:rgba(255,255,255,.055);--line:rgba(255,255,255,.11);--zb:rgba(255,255,255,.045);--ct:#ffb26b;--on:#fff;font-size:20px;line-height:1.35;text-align:left}',
    '.rc-page *{box-sizing:border-box;margin:0;padding:0}.rc-page.land{width:1600px;height:900px;padding:44px 56px 40px}.rc-page.port{width:1080px;height:1350px;padding:48px 52px 44px}',
    '.rc-page.t-club{background:radial-gradient(1200px 700px at 88% -10%,var(--cg),transparent 62%),linear-gradient(160deg,#0d1322,#0a0f1a)}',
    '.rc-page.t-navy{--c:#f28c28;--ct:#ffb26b;background:radial-gradient(1100px 640px at 88% -10%,rgba(242,140,40,.22),transparent 62%),linear-gradient(160deg,#0d1322,#0a0f1a)}',
    '.rc-page.t-light{--ink:#17130d;--mut:#6d6455;--bg:#f4efe6;--panel:rgba(0,0,0,.045);--line:rgba(0,0,0,.13);--zb:rgba(0,0,0,.05);background:linear-gradient(160deg,#f7f2ea,#ece5d8)}',
    '.rc-bar{position:absolute;left:0;top:0;bottom:0;width:12px;background:var(--c)}',
    '.rc-top{display:flex;align-items:center;gap:16px;height:64px}.rc-crest{width:64px;height:64px;border-radius:14px;background:var(--c) center/contain no-repeat;flex:none;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:26px;color:var(--on)}.rc-crest.has{background-color:transparent;color:transparent}.rc-lg{display:none}.rc-lg.has{display:inline-block;width:24px;height:24px;margin-right:8px;vertical-align:-5px;background:center/contain no-repeat;flex:none}.rc-lr .rc-lg.has{width:20px;height:20px;vertical-align:-4px}.rc-ylogo{display:inline-block;width:20px;height:20px;margin-right:7px;vertical-align:-5px;border-radius:5px;background:center/contain no-repeat}',
    '.rc-top b{display:block;font-size:26px;font-weight:900;line-height:1.15}.rc-top small{display:block;font-size:16px;color:var(--mut);font-weight:600}.rc-top em{margin-left:auto;font-style:normal;font-size:17px;font-weight:800;letter-spacing:.02em;color:var(--ct)}.rc-top i{font-style:normal;font-size:15px;font-weight:800;color:var(--mut);padding:4px 12px;border:1px solid var(--line);border-radius:999px}',
    '.rc-foot{position:absolute;left:56px;right:56px;bottom:18px;display:flex;justify-content:space-between;font-size:13.5px;color:var(--mut);font-weight:600}.rc-page.port .rc-foot{left:52px;right:52px}.rc-made{opacity:.85;letter-spacing:.04em}',
    '.rc-body{position:absolute;left:56px;right:56px;top:128px;bottom:56px;display:grid;gap:22px}.rc-page.port .rc-body{left:52px;right:52px;top:136px;bottom:60px}',
    '.rc-h{font-size:15.5px;font-weight:900;letter-spacing:.02em;color:var(--ct);margin-bottom:10px}.rc-card{background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:20px 22px;min-width:0;min-height:0;overflow:hidden}',
    '.rc-n{background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:16px 20px;min-width:0}.rc-n small{display:block;font-size:15px;font-weight:800;color:var(--mut)}.rc-n b{display:block;font-size:44px;font-weight:900;line-height:1.1;font-variant-numeric:tabular-nums;white-space:nowrap}.rc-n b u{text-decoration:none;font-size:22px;color:var(--mut);margin-left:4px}.rc-n span{display:block;font-size:15px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.rc-face.jb>svg{width:100%;height:100%;display:block}.rc-face.has>svg{display:none}.rc-face{display:inline-flex;overflow:hidden;align-items:center;justify-content:center;width:56px;height:56px;border-radius:50%;background:#2a3550 center/cover no-repeat;color:#dfe6f3;font-weight:900;font-size:18px;flex:none;border:2px solid var(--line)}.rc-face.has{color:transparent}',
    // cover
    '.rc-cover{grid-template-columns:1.15fr 1fr;grid-template-rows:auto 1fr}.port .rc-cover{grid-template-columns:1fr;grid-template-rows:auto auto 1fr}',
    // sh3-v1 🎞 극장판 표지 (코인샵 큰 목표): gold film-poster frame, poster-style title, a credit line at the foot; static, inside the image itself
    '.rc-cover.ysk-poster{position:relative}.rc-cover.ysk-poster .rc-chart{box-shadow:inset 0 3px 0 #b8892c}.rc-cover.ysk-poster h1{color:#f5d27a;letter-spacing:-.01em;text-shadow:0 2px 0 rgba(0,0,0,.5)}.rc-cover.ysk-poster .rc-kick{background:#0b0b0d;color:#f5d27a;box-shadow:inset 0 0 0 1px #b8892c;letter-spacing:.12em}.rc-cover .ysk-credit{margin:2px 0 12px;font-size:14px;font-weight:700;letter-spacing:.12em;color:#d6c79a}',
    '.rc-kick{display:inline-block;padding:5px 14px;border-radius:999px;background:var(--c);color:var(--on);font-size:16px;font-weight:900;letter-spacing:.01em}.rc-cover h1{margin:16px 0 10px;font-size:58px;line-height:1.14;font-weight:900;letter-spacing:-.01em}.port .rc-cover h1{font-size:56px}.rc-tag{font-size:23px;color:var(--mut);font-weight:600}',
    '.rc-hero{display:flex;align-items:flex-end;gap:22px;margin-top:26px}.rc-hero strong{font-size:150px;line-height:.86;font-weight:900;color:var(--ct);font-variant-numeric:tabular-nums}.rc-hero strong u{text-decoration:none;font-size:54px;color:var(--ink)}.rc-hero div{padding-bottom:8px}.rc-hero div b{display:block;font-size:26px;font-weight:900}.rc-hero div span{display:block;font-size:19px;color:var(--mut)}',
    '.rc-tiles{display:grid;grid-template-columns:1fr 1fr;gap:14px;align-content:start}.rc-chart{grid-column:1/-1;display:flex;flex-direction:column}.rc-chart svg{flex:1;width:100%;min-height:0}.rc-chart text{font-family:inherit;font-size:13px;fill:var(--mut);font-weight:700}',
    // XI
    '.rc-xi{grid-template-columns:1.5fr 1fr}.port .rc-xi{grid-template-columns:1fr;grid-template-rows:1.25fr 1fr}.rc-pitch{position:relative;border-radius:18px;overflow:hidden;border:2px solid rgba(255,255,255,.28);background:repeating-linear-gradient(0deg,#1b6a3a 0 12.5%,#176133 12.5% 25%);display:flex;flex-direction:column;padding:34px 12px 10px}',
    '.rc-pitch::before{content:"";position:absolute;left:0;right:0;top:50%;border-top:2px solid rgba(255,255,255,.25)}.rc-pitch::after{content:"";position:absolute;left:50%;top:50%;width:150px;height:150px;margin:-75px 0 0 -75px;border:2px solid rgba(255,255,255,.25);border-radius:50%}',
    '.rc-row{position:relative;z-index:1;flex:1;min-height:0}.rc-row.mg{flex:1.7}.rc-pl{position:absolute;top:50%;width:150px;transform:translate(-50%,-50%);text-align:center;color:#fff}.rc-pl.up{top:30%}.rc-pl.dp{top:70%}.rc-pl .rc-face{width:62px;height:62px;border-color:#fff}.rc-pl b{display:block;font-size:17px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 3px rgba(0,0,0,.6)}.rc-pl small{display:inline-block;font-size:13.5px;font-weight:800;background:rgba(0,0,0,.45);border-radius:999px;padding:1px 9px}',
    '.rc-pitch .rc-fm{position:absolute;left:16px;top:12px;z-index:2;font-size:15px;font-weight:900;color:#fff;background:rgba(0,0,0,.4);padding:3px 12px;border-radius:999px}',
    '.rc-aw{display:grid;gap:12px;grid-auto-rows:minmax(0,1fr)}.port .rc-aw{grid-template-columns:1fr 1fr}.rc-awc{display:flex;align-items:center;gap:14px;background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:12px 16px;min-width:0}.rc-awc div{min-width:0;flex:1}.rc-awc small{display:block;font-size:13.5px;font-weight:900;color:var(--ct);letter-spacing:.04em}.rc-awc b{display:block;font-size:21px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-awc span{display:block;font-size:14.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-awc strong{font-size:30px;font-weight:900;color:var(--ct);font-variant-numeric:tabular-nums}',
    // table
    '.rc-sq{grid-template-rows:auto 1fr}.rc-three{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}.port .rc-three{grid-template-columns:1fr 1fr}',
    '.rc-tb{display:grid;align-content:start}.rc-pos{display:inline-block;min-width:58px;padding:1px 0;border-radius:8px;text-decoration:none;font-size:14.5px;font-weight:900;color:#fff;text-align:center}.rc-pos.gG{background:#0f766e}.rc-pos.gD{background:#1d6fb8}.rc-pos.gM{background:#3b4bb8}.rc-pos.gA{background:#7a2fb0}.rc-tr{display:grid;grid-template-columns:70px minmax(0,2.2fr) 56px 64px 56px 56px 78px minmax(0,1.6fr);gap:10px;align-items:center;padding:7px 4px;border-bottom:1px solid var(--line);font-size:18px;font-variant-numeric:tabular-nums}.port .rc-tr{grid-template-columns:66px minmax(0,2fr) 46px 56px 48px 48px 68px minmax(0,1fr);font-size:17px}',
    '.rc-tr.hd{font-size:13.5px;font-weight:900;color:var(--mut);letter-spacing:.04em;border-bottom:2px solid var(--line);padding-top:0}.rc-tr > *{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-tr .n{font-weight:900}.rc-tr .c{text-align:center}.rc-tr .rk{color:var(--mut);font-weight:800;text-align:center}.rc-tr .rc-hi{color:var(--ct);font-weight:900}',
    '.rc-mb{height:10px;border-radius:5px;background:var(--line);overflow:hidden}.rc-mb s{display:block;height:100%;background:var(--c);border-radius:5px}.rc-rt{display:inline-block;min-width:54px;text-align:center;border-radius:8px;padding:1px 0;font-weight:900;color:#fff}.rc-rt.a{background:#15803d}.rc-rt.b{background:#0f766e}.rc-rt.c{background:#a16207}.rc-rt.d{background:#b45309}.rc-rt.e{background:#b91c1c}',
    '.rc-tr:nth-child(odd):not(.hd),.rc-lr:nth-child(odd):not(.hd):not(.me),.rc-ps:nth-child(odd):not(.hd),.rc-li:nth-of-type(even),.rc-grr:nth-of-type(even){background:var(--zb)}.rc-tr{padding-left:8px;padding-right:8px}.rc-li{padding-left:8px;padding-right:8px}',
    // transfers
    '.rc-tf{grid-template-rows:auto 1fr;grid-template-columns:1fr 1fr}.rc-tf .rc-three{grid-column:1/-1;grid-template-columns:repeat(4,1fr)}.port .rc-tf{grid-template-columns:1fr;grid-template-rows:auto 1fr 1fr}.port .rc-tf .rc-three{grid-template-columns:1fr 1fr}',
    '.rc-li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;padding:9px 2px;border-bottom:1px solid var(--line)}.rc-li b{font-size:20px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-sg{display:inline-block;margin-left:10px;padding:1px 10px;border-radius:999px;font-size:14px;font-weight:900;text-decoration:none;color:#fff;vertical-align:2px}.rc-sg.a{background:#15803d}.rc-sg.b{background:#0f766e}.rc-sg.c{background:#a16207}.rc-sg.d{background:#b45309}.rc-sg.e{background:#b91c1c}.rc-sg.w{background:none;border:1px solid var(--line);color:var(--mut)}.rc-li strong{font-size:19px;font-weight:900;color:var(--ct);text-align:right;white-space:nowrap}.rc-li span .rc-lg.has{width:18px;height:18px;vertical-align:-4px;margin-right:6px}.rc-li span{grid-column:1/-1;font-size:15px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-none{color:var(--mut);font-size:16px;padding:8px 0 0}',
    // results
    '.rc-rs{grid-template-columns:1.02fr 1fr}.port .rc-rs{grid-template-columns:1fr;grid-template-rows:auto 1fr}.rc-side{display:grid;gap:16px;align-content:start;min-width:0;min-height:0}.rc-comps{display:grid;grid-template-columns:1fr 1fr;gap:12px}.rc-comps.k3{grid-template-columns:1fr 1fr 1fr}.rc-comps.k1{grid-template-columns:1fr}',
    '.rc-cp{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:12px 16px;min-width:0}.rc-cp small .rc-lg.has{width:18px;height:18px;vertical-align:-4px;margin-right:6px}.rc-cp small{display:block;font-size:14px;font-weight:900;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-comps.k3 .rc-cp b{font-size:22px}.rc-cp b{display:block;font-size:25px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-cp span{display:block;font-size:14.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-cp .rc-ex{font-weight:800;color:var(--ink);white-space:normal;word-break:keep-all}.rc-cp .rc-ex .rc-lg.has{width:18px;height:18px;vertical-align:-4px;margin-right:5px}.rc-cp.win{border-color:#e8c547;box-shadow:inset 0 0 0 1px #e8c547}.rc-cp.win b{color:#e8c547}.t-light .rc-cp.win{border-color:#b8860b;box-shadow:inset 0 0 0 1px #b8860b}.t-light .rc-cp.win b{color:#8a6300}',
    '.rc-ltc{display:flex;flex-direction:column;padding:16px 18px}.rc-lt{flex:1;display:grid;grid-auto-rows:minmax(0,1fr);min-height:0}.port .rc-lt{flex:none;grid-auto-rows:25px}.rc-lr{display:grid;grid-template-columns:34px minmax(0,1fr) 50px 40px 40px 40px 56px 56px;gap:6px;align-items:center;padding:0 8px 0 6px;font-size:16.5px;font-variant-numeric:tabular-nums;border-left:4px solid transparent;border-bottom:1px solid var(--line)}.rc-lt.many .rc-lr{font-size:15px}',
    '.rc-lr > *{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-lr .c{text-align:center}.rc-lr .rk{font-weight:800;color:var(--mut)}.rc-lr .n{font-weight:700}.rc-lr .pt{font-weight:900}.rc-lr.hd{font-size:13px;font-weight:900;color:var(--mut);border-bottom:2px solid var(--line)}.rc-lr.zc{border-left-color:#e8c547}.rc-lr.ze{border-left-color:#38bdf8}.rc-lr.zr{border-left-color:#ef4444}.rc-lr.me{background:var(--c);color:var(--on);border-radius:8px;border-bottom-color:transparent}.rc-lr.me .rk,.rc-lr.me .n{color:var(--on);font-weight:900}',
    '.rc-mos{display:flex;gap:8px}.rc-wx{flex:1;min-width:0;max-width:110px;text-align:center;border-radius:12px;background:var(--panel);border:1px solid var(--line)}.rc-wx i{display:block;font-style:normal;line-height:1.15}.rc-wx b{display:block;font-size:15px;font-weight:900}.rc-wx em{display:block;font-style:normal;font-size:15px;font-weight:800;font-variant-numeric:tabular-nums}.rc-wx small{display:block;font-size:12px;color:var(--mut);white-space:nowrap;overflow:hidden}.rc-mo{display:inline-flex;align-items:center;gap:4px}.rc-mo b{font-size:15px;font-weight:900;margin-right:3px}.rc-mo i{width:18px;height:18px;border-radius:4px;display:block}.rc-mo i.W{background:#22c55e}.rc-mo i.D{background:#94a3b8}.rc-mo i.L{background:#ef4444}',
    '.rc-kv{display:grid;grid-template-columns:auto 1fr;gap:7px 16px;align-items:baseline}.rc-kv small{font-size:14.5px;font-weight:900;color:var(--mut)}.rc-kv small .rc-lg.has{width:18px;height:18px;vertical-align:-4px;margin-right:6px}.rc-exs{font-style:normal;font-size:15px;font-weight:700;color:var(--mut);margin-left:12px}.rc-exs .rc-lg.has{width:18px;height:18px;vertical-align:-4px;margin-right:5px}.rc-kv b{font-size:18.5px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.rc-mm{display:grid;grid-template-columns:1fr 1fr;gap:10px}.rc-mt{border:1px solid var(--line);border-radius:14px;padding:10px 14px;min-width:0;background:var(--panel)}.rc-mt small{display:block;font-size:14px;font-weight:900;color:var(--mut)}.rc-mt span{display:block;font-size:14.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-mtr{display:flex;align-items:center;gap:12px;margin:4px 0 2px}.rc-mtr b{font-size:34px;font-weight:900;line-height:1.1;font-variant-numeric:tabular-nums}.rc-mt.w .rc-mtr b{color:#22c55e}.rc-mt.l .rc-mtr b{color:#ef4444}.t-light .rc-mt.w .rc-mtr b{color:#15803d}.t-light .rc-mt.l .rc-mtr b{color:#b91c1c}',
    '.rc-mlg{display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:50%;background:var(--line) center/contain no-repeat;font-style:normal;font-weight:900;font-size:18px;color:var(--mut);flex:none}.rc-mlg.has{background-color:transparent;border-radius:0;color:transparent}.rc-mlg.sm{width:26px;height:26px;font-size:13px}.rc-wdl{display:flex;height:12px;border-radius:6px;overflow:hidden;margin:8px 0 6px;gap:2px}.rc-wdl s{display:block;min-width:0}.rc-wdl .W{background:#22c55e}.rc-wdl .D{background:#94a3b8}.rc-wdl .L{background:#ef4444}.rc-wt{display:block;font-size:20px;font-weight:900}',
    '.rc-nxs{margin-top:10px;display:flex;flex-wrap:wrap;align-items:center;gap:6px 22px}.port .rc-mt.rc-ha{display:none}.rc-wx{padding:6px 2px}.rc-wx i{font-size:26px}.rc-nxs > small{font-size:14px;font-weight:900;color:var(--mut)}.rc-nx{display:flex;align-items:center;gap:10px;min-width:0}.rc-nx b{font-size:18px;font-weight:900;white-space:nowrap}.rc-nx span{font-size:14.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.port .rc-wx small{display:none}.port .rc-wx i{font-size:24px}.port .rc-lt{grid-auto-rows:24px}',
    // column
    '.rc-col{grid-template-columns:1.55fr 1fr}.port .rc-col{grid-template-columns:1fr;grid-template-rows:1fr auto}.rc-cola{padding:26px 30px}.rc-cola h2{margin:14px 0 6px;font-size:36px;line-height:1.22;font-weight:900}.rc-by{display:block;font-size:15px;font-weight:700;color:var(--mut);margin-bottom:12px}.rc-cola p{font-size:19.5px;line-height:1.62;margin:0 0 12px;word-break:keep-all}.rc-cola blockquote{margin:4px 0 14px;padding:6px 0 6px 18px;border-left:5px solid var(--c);font-size:23px;font-weight:900;line-height:1.4;color:var(--ct);word-break:keep-all}',
    '.rc-grt{display:flex;align-items:center;gap:16px;margin-bottom:10px}.rc-grt > b{margin:0;min-width:84px;text-align:center;font-size:44px;line-height:1.3;border-radius:16px;padding:2px 12px}.rc-grt strong{display:block;font-size:22px;font-weight:900}.rc-grt span{display:block;font-size:15px;color:var(--mut)}.rc-grr{display:grid;grid-template-columns:96px 58px minmax(0,1fr);gap:10px;align-items:center;padding:7px 0;border-top:1px solid var(--line)}.rc-grr span{font-size:17px;font-weight:800}.rc-grr b{margin:0;text-align:center;font-size:17px;padding:1px 0}.rc-grr small{font-size:14.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-cn{font-size:17px;line-height:1.55;word-break:keep-all}.port .rc-col .rc-side{grid-template-columns:1.2fr 1fr}',
    // trophies
    '.rc-tp{grid-template-columns:1.15fr 1fr}.port .rc-tp{grid-template-columns:1fr;grid-template-rows:auto 1fr}.rc-tpl{display:flex;flex-direction:column;gap:22px;min-width:0;min-height:0}.rc-tp h1{margin:14px 0 8px;font-size:64px;line-height:1.12;font-weight:900}.port .rc-tp h1{font-size:58px}',
    '.rc-tros{flex:1;display:grid;gap:16px;grid-template-columns:repeat(2,1fr);min-height:0}.rc-tros.n1,.rc-tros.none{grid-template-columns:1fr}.rc-tros.n3,.rc-tros.n4{grid-template-columns:repeat(3,1fr)}.rc-tros.n4{grid-template-columns:repeat(2,1fr)}.port .rc-tros{flex:none}',
    '.rc-troc{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;padding:22px 16px;border-radius:20px;border:1px solid #e8c547;background:linear-gradient(180deg,rgba(232,197,71,.2),rgba(232,197,71,.04));min-width:0;min-height:0}.rc-troc b{font-size:26px;font-weight:900;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-troc small{font-size:16px;font-weight:800;color:var(--ct)}',
    '.rc-tph{display:flex;align-items:flex-start;justify-content:space-between;gap:18px}.rc-tph>div:first-child{min-width:0}',
    '.rc-stamps{display:flex;flex-direction:column;align-items:flex-end;gap:10px;padding-top:6px;flex:none}.rc-stamps span{display:inline-block;padding:6px 16px;border:3px solid #e5604f;color:#ff8f80;border-radius:10px;font-size:22px;font-weight:900;letter-spacing:.02em;transform:rotate(-5deg);white-space:nowrap;background:rgba(229,96,79,.06)}.rc-stamps span:nth-child(2){border-color:#f2b233;color:#f5c75a;transform:rotate(4deg);background:rgba(242,178,51,.06)}.rc-stamps span:nth-child(3){border-color:#3fbf7f;color:#8fe0b6;transform:rotate(-2deg);background:rgba(63,191,127,.06)}',
    '.rc-trw{display:flex;flex-direction:column;align-items:center;flex:none;min-width:0}.rc-pln{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;margin-top:-4px;padding:6px 7px 7px;min-width:120px;border-radius:4px 4px 8px 8px;background:linear-gradient(180deg,#2a1d14,#140d08);box-shadow:0 6px 14px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.08);position:relative;z-index:1}.rc-pln i{display:block;font-style:normal;font-size:12.5px;font-weight:900;letter-spacing:.02em;text-align:center;padding:3px 5px;border-radius:3px;white-space:nowrap;color:#3a2606;background:linear-gradient(180deg,#f3d58a 0,#d8a945 45%,#b9862a 55%,#e6c06a 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.55),0 1px 1px rgba(0,0,0,.5);filter:saturate(.6) brightness(.85)}.rc-pln i.new{filter:none;box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 0 10px rgba(242,177,52,.65)}.rc-pln i.empty{filter:none;background:linear-gradient(180deg,#3a2a1d,#2a1d14);box-shadow:inset 0 1px 3px rgba(0,0,0,.6);min-width:34px}.rc-eng{display:inline-flex;flex-direction:column;align-items:center;gap:1px;align-self:center;max-width:100%;padding:6px 16px 7px;border-radius:4px;color:#3a2606;text-align:center;background:linear-gradient(180deg,#f3d58a 0,#d8a945 45%,#b9862a 55%,#e6c06a 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),inset 0 -1px 0 rgba(0,0,0,.25),0 1px 3px rgba(0,0,0,.55)}.rc-eng u{text-decoration:none;font-size:12.5px;font-weight:900;letter-spacing:.14em;opacity:.9}.rc-glm i{display:block;font-style:normal;font-size:.82em;font-weight:600;color:var(--mut);margin-top:2px}.rc-pln i.one{letter-spacing:.06em}.rc-eng span{display:block;max-width:100%;font-size:15px;font-weight:900;letter-spacing:.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 0 rgba(255,240,200,.6)}.glx .rc-eng{align-self:flex-start;align-items:flex-start;text-align:left}.glx .rc-trw .rc-tro{margin-bottom:0}.rc-engrave .rc-eng span,.rc-engrave .rc-pln i.new{animation:rcEngIn 1.5s cubic-bezier(.3,.7,.3,1) both}.rc-engrave .rc-eng span+span{animation-delay:.45s}@keyframes rcEngIn{0%{clip-path:inset(0 100% 0 0);filter:brightness(1.6)}70%{filter:brightness(1.25)}100%{clip-path:inset(0 0 0 0);filter:none}}@media (prefers-reduced-motion:reduce){.rc-engrave .rc-eng span,.rc-engrave .rc-pln i.new{animation:none}}.rc-tp .rc-sh small{display:inline-block;margin-top:3px;padding:1px 7px;border-radius:3px;color:#3a2606;background:linear-gradient(180deg,#e9c97a,#b9862a);filter:saturate(.6) brightness(.9)}.rc-tp .rc-sh.new small{filter:none;color:#3a2606;box-shadow:0 0 8px rgba(242,177,52,.6)}.glx .rc-pln.n4 i,.glx .rc-pln.n3 i{font-size:11.5px;padding:2px 3px}.port .rc-pln{min-width:96px}.port .rc-pln i{font-size:11px;padding:2px 4px}.port .rc-eng span{font-size:13.5px}',
    '.rc-trt{display:contents}.glx .rc-troc{flex-direction:row;justify-content:flex-start;text-align:left;gap:20px;padding:16px 24px}.glx .rc-trt{display:flex;flex-direction:column;gap:4px;min-width:0}.glx .rc-troc .rc-tro{width:110px;height:110px;flex:none}.port .glx .rc-troc{padding:10px 20px}.port .glx .rc-troc .rc-tro{width:80px;height:80px}.port .glx .rc-troc b{font-size:26px}.glx .rc-tros.n3,.glx .rc-tros.n4{grid-template-columns:repeat(2,1fr)}.glx .rc-tros.n3 .rc-troc .rc-tro,.glx .rc-tros.n4 .rc-troc .rc-tro{width:76px;height:76px}.glx .rc-troc b{font-size:30px}.glx .rc-glm{font-size:16.5px}',
    '.rc-glm{display:block;font-style:normal;font-size:15px;color:var(--mut);max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-glm b{color:var(--ink);font-weight:900}',
    '.rc-shelf,.rc-recs{flex:none;padding:14px 20px}.rc-shelf .rc-h i{font-style:normal;color:#f5c75a;margin-left:10px}.rc-recs .rc-h b{color:#f5c75a}',
    '.rc-shr{display:flex;gap:10px;align-items:flex-end;overflow:hidden}.rc-sh{display:flex;flex-direction:column;align-items:center;width:96px;flex:none;text-align:center}.rc-sh .rc-tro,.rc-tp .rc-sh .rc-tro{width:52px;height:60px;opacity:.85}.rc-sh b{font-size:13px;font-weight:800;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:4px}.rc-sh small{font-size:12.5px;color:var(--mut);font-weight:700}',
    '.rc-tp .rc-sh.new .rc-tro{opacity:1;filter:drop-shadow(0 0 12px rgba(242,178,51,.75))}.rc-sh.new small{color:#f5c75a;font-weight:900}.rc-shm{align-self:center;font-weight:900;color:var(--mut);font-size:16px}',
    '.rc-rr{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}.rc-rr span{background:rgba(255,255,255,.04);border-radius:12px;padding:8px 12px;min-width:0}.rc-rr small{display:block;font-size:13.5px;font-weight:800;color:var(--mut)}.rc-rr b{font-size:24px;font-weight:900}.rc-rr i{display:block;font-style:normal;font-size:12.5px;color:#8fe0b6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.port .rc-shelf,.port .rc-recs{padding:10px 18px}.port .rc-tp .rc-sh .rc-tro{width:40px;height:46px}.port .rc-rr{gap:8px}.port .rc-rr span{padding:5px 10px}.port .rc-rr b{font-size:20px}.port .rc-tp .rc-tph .rc-stamps{max-width:260px}.rc-glw{display:flex;flex-direction:column;gap:22px}.land .rc-glw.solo{flex:1;min-height:0}.land .rc-glw.solo .rc-shelf{flex:1;display:flex;flex-direction:column}.land .rc-glw.solo .rc-shr{flex:1;align-items:center;justify-content:center;gap:28px}.land .rc-tp .rc-glw.solo .rc-sh .rc-tro{width:96px;height:112px}.land .rc-glw.solo .rc-sh{width:150px}.land .rc-glw.solo .rc-sh b{font-size:17px}.land .rc-glw.solo .rc-sh small{font-size:15px}.port .rc-glw{display:grid;grid-template-columns:auto 1fr;gap:16px;align-items:start}.port .rc-glw .rc-shelf{max-width:340px}.port .rc-glw .rc-shelf .rc-h{white-space:nowrap}.port .rc-glw .rc-rr{grid-template-columns:1fr 1fr}.port .glx + .rc-side{grid-template-columns:1fr 1fr}.port .glx + .rc-side > .rc-card:nth-child(3){grid-column:1/-1}.port .gls .rc-glw{grid-template-columns:1fr}.port .gls .rc-glw .rc-shelf{max-width:none}.port .gls .rc-shr{justify-content:center;gap:28px;padding:8px 0}.port .rc-tp .gls .rc-sh .rc-tro{width:84px;height:98px}.port .gls .rc-sh{width:150px}.port .gls .rc-sh b{font-size:17px}.port .gls .rc-sh small{font-size:15px}.port .glx.gls + .rc-side{grid-template-columns:1fr}',
    '.rc-tro{display:block;width:180px;height:180px;background:center/contain no-repeat}.rc-tro svg{display:block;width:100%;height:100%}.rc-tro.has svg{display:none}.rc-tros.n3 .rc-tro,.rc-tros.n4 .rc-tro{width:140px;height:140px}.port .rc-tro,.port .rc-tros.n3 .rc-tro{width:130px;height:130px}.rc-tros.none .rc-troc{border-style:dashed;border-color:var(--line);background:var(--panel)}.rc-tros.none .rc-tro{filter:grayscale(1);opacity:.35}.rc-tros.none small{color:var(--mut)}.port .rc-troc{padding:26px 16px}',
    // project
    '.rc-pj{grid-template-rows:auto auto 1fr}.rc-pj h1{font-size:56px;line-height:1.14;font-weight:900;margin:14px 0 8px}.rc-pt{grid-template-rows:1fr}.rc-ps{display:grid;grid-template-columns:110px minmax(0,1.6fr) 84px 150px 110px 90px minmax(0,1.5fr);gap:12px;align-items:center;padding:10px 4px;border-bottom:1px solid var(--line);font-size:19px;font-variant-numeric:tabular-nums}.port .rc-ps{grid-template-columns:96px minmax(0,1.4fr) 70px 130px 90px 70px;font-size:17px}.port .rc-ps > :nth-child(7){display:none}.rc-ps.hd{font-size:13.5px;font-weight:900;color:var(--mut);border-bottom:2px solid var(--line)}.rc-ps > *{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-ps .pos{font-weight:900;font-size:24px;color:var(--ct)}'
  ].join('');
  try { var rcStyle = document.createElement('style'); rcStyle.textContent = RC_CSS; if (rcSlot && rcSlot.parentNode) rcSlot.parentNode.replaceChild(rcStyle, rcSlot); else document.head.appendChild(rcStyle); } catch (e) { }
  // The review screens reuse these blocks at four fifths of the size. Scaling the whole block with "zoom" left
  // text at sizes like 10.4px, which some fonts draw raggedly, so the sizes are worked out as whole pixels instead.
  try {
    var rvScaled = String(RC_CSS).replace(/([^{}]+)\{([^{}]*)\}/g, function (all, sel, body) {
      if (/^\s*(@|from|to|\d)/.test(sel)) return '';
      var b = body.replace(/(-?\d*\.?\d+)px/g, function (m0, v) { v = parseFloat(v); if (!v) return '0px'; var r = Math.max(1, Math.round(Math.abs(v) * 0.8)); return (v < 0 ? '-' : '') + r + 'px'; });
      if (b === body) return '';
      return sel.split(',').map(function (x) { return '.rvx-rc ' + x.trim(); }).join(',') + '{' + b + '}';
    });
    var rvStyle = document.createElement('style'); rvStyle.id = 'rvxScaled'; rvStyle.textContent = rvScaled;
    document.head.insertBefore(rvStyle, document.head.firstChild); // before app.css, so the review's own rules still win
  } catch (e) { }
  var RC_CUP = '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M34 14h52v8h16c0 22-8 36-22 39-4 9-10 14-15 16v15h17v14H38V92h17V77c-5-2-11-7-15-16-14-3-22-17-22-39h16zm0 16h-7c1 10 4 17 9 21-1-6-2-13-2-21zm52 0c0 8-1 15-2 21 5-4 8-11 9-21z" style="fill:var(--uic3_16_2, #eab308)"/><path d="M60 14h26v8h16c0 22-8 36-22 39-4 9-10 14-15 16v15h17v14H60z" opacity=".35" style="fill:var(--uic2_11_1, #a16207)"/><path d="M46 20h8v36c-5-6-8-17-8-36z" fill="#fff" opacity=".4"/></svg>';
  var RC_LOGO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAPG0lEQVR4XtVbCZAcVRn+3nvdc+zsvUmELEmMMSEHsYBVUClZQ1SOWJaWWfFABA/EKi0OoSoJkGVDlENBRcV4IRGMsmspch+WZIuIIYYIoiwhkVQg5iD3JjOzs9Pdz/pf95t903NudhLDn5pK70z36/7+//v/9/9/vwdULwyAADotALz6y46ZsM7OTqurq0sA6lmrkipPpEH73LwRp0yJNbqJuqruUmNpLBivMb1t29q0+TUpoq+vzwMgy92+kgLI0jQICW9qn3M2k955DPJMAJMh0VrpBrUUzgDBAc4BQcf+34wzHBRcbrcY+zsX7Im2VOov/Vu3DtG9uwHeM4KhQMopgKikrN46cfYlkslvMLDTwRggJehfed3WVjT4ALT/d6AQ/38GSzBwSHAmX7W4/El8ML2CFNHVBdHX52MJSwkFkJ/3Ow3ts6ZbEj9lnM9ToKVHqF0oLahrKzGoJmKCLXbMOaRgkJxJaXHG6WNbHAzeC1yyrz7z4svrKD709/c7VSjA9/e29hnneLB6GUOb9FwHYOQOxzz4FQAO6F9KKcpFGDwO6UUsYXGOjMXlxX/++0BvZyes/n7kKSFsQeXzTe0nz+PgDzEgIaVH4CnyH3OpBF7HAotDfeh84mbOTSBdSzBhCeYJD599bP3A/WF3MBWgwI+fNGea43rrwdAMSXRXseCYSzXgbRUQGRxyTAnEbCAuiKbSn7MDNlgCzObMBZdnP/zsK38zlRBWAFomzlzNOP+A9Fzy9eMTPANsAaRdhv37sxgmDQgG5nhoaLAwqU0gYfmzHzGDMelGLU5hYrMHefppz25M9vghXAY+rZIHr7l95kWMCwJPtD8+wXMf/KEsw849WcTmnohpizpx8vKP4KSvvAepeAwbtzvIeEydR8qyOBPS85yYLd4Z5ewqmha7uvx4phnAgA6reeLhDZzxOVISoY6/gEfgyaIuGLbtHMaE82dgypVnKRjS9cCjFjKv78fLi59E/HAKp54k6BftTp4tGGOQu4W0Z65a89J+upDDt75sPiH5fs74KccreB39LQEkUx6stjpM/Pxp8DIunMEheOkshvckEZ3cgpM+/S4cPOQg5UDFiSAo0sTgxSJ8ghVxFpD1Ozs7adg3fRZwXODPdFJnfsdMKgW8IJjlEp5M2kHd1FbYzXHIrAsWTAHc5vDSw0icPA4sHkEqI3NuEGSOKl9gkB8lcBMmTJCU8CjADOxMFUr9JKdq4ZyDiFVaJFy3tE5LgSfQluAQjOUpIGIBti3gZRwyaN5t9eOr3xwPtuBqfHJw+p9zxiElE0yefllHh/2zvr4sze8epnTGkN01KRitagUQ8MPJJFzHVceFVQdNRwz19Ymi+ikJnh4WQOrwIUprlRL8aA44Qnk8Dvx7J9Kb9iLxrhOQ3Zf2f6QcoD6Cff1bIBwHrYmoKlWU+/iuoEzFGU7EuOQ4ADtUgtOQ3ZWgwiYAUJUCCHA2m8X7zuhAc3MTXNdXgikE3nEdPLt2fYECytFe5/3z5nXCtiwFWLmB4qcEtyw8+NQ/MHDbasy54UOITWtVyLyshzf7XsK2h17F9BMjaLAkXJohjeKJrrc4i1uMt+QUwDiXcCnPr14oAUkPZTDtHW/HL+66veyF1yxZhtt/sALjx7XBcZyy4KO2hQP79+Lyr12OG7qXlhz34g0v4IIFn8E/r3oEzR3tsJtiSL62D4cG9mDSBAuzxvvJUQ58kCnq/zlRayxTHfl1c1MDfnnPKqy6/4/qQYkRnuflPsQK1/OwdPHVmD1zBpKpVODXuSwt94B+csORGUph5snTceXVV6lxaAxzTFIgiXNoD2af4GBqC4d8fitST76CxPY9ePc0Gx0T/YCppk3zXkaaTM4xJgWQUHHY0FCPxd3fxo6db8Ky/JKBAiN9hBDKDI0N9fjOt5fCGR5WvmxaQz2o8WCuM4zrli5FQ0MDKB2hMfR45GKCc+zftwe39SxBBC6mj2M4Y3oEZ82O4ox32Jjc6BO5RNWY+x6RGijAkxKxWBTbtm3HouuX+4FQheIRIQBkxQvOPQdf+NxCHDxwABHbyjU09IPSd4cOHsDChQtxzvz56hqlQEOICYxzrLjjZuzZ+V/UJRJwHA/wJDiV617I5zXt8/oGPjsC/GPP9hzHRVtrC35z/x/whz89mgOcFwwDxSzrXozJJ01EdjjjNy8Cy9Oxk82gvf1EXLt4sVIiDwVUAk8KWfP0U3jigV60tLQAngPSkRnkFMPCtDcVEbiGlprU9570EI/HcO2SZdi9e6+ykmfEVKIwATjhbRNw49JFSKeSoIZFzk8tjkzqMK5dtIiSk5yltZBCaH4ZPHAAd916I+KxqJoeczTXblQBvHl+zRhAQmDj8Ti2bH1dxQOyngwllNoVLvzUJ/HR8z+CQwcPImILRCyB5OBBfPjcc/GJTy4EFaGlqP/zO2/Bjje2oK4uDia9vABaCbzOBXQPQUfBmjBARWXHUa6w8r5ePPToUwHg/ExN5wk9y5aipbkRqtfiOWhuasSSG4IprwT1161Zjcd+v0pRn67L6wxVor3xu3aPmrrACFWBaCyKa5fciH37DwT905GgSK5AwW3q1Km46uorkU4mMZRK4utXXIEpU6eq3+gck/okhw8N4q5buxGN2KOmfU5RRjJErlBTF9BCfl5fF8eW17ag56Zbcr5vilbCJZdeirlz52DOnNm46JIvKuqb4H3X8tR39/zou3hjyyYkEnXU6ByZOqu0vAbv1wN+kNRS014f3UC6Dsa3teDX967Cxxach/nzP5gDQkJuQB8uBG5c/i3Vl6H8QU1xBv111P/Hc2vwcO/KEepXGfCKWl43VAUQrUUekGdZsxnJgFjExvXXd2NwcFCdZuYH2tKnnt6BUzs61O/FqE+zBVHftigZCrK70JxesjtsWDvvuNZ5gHr4EHiK0A31ddi8aRO+c9t3i7qCpjhZOixU5pJC7v3JHdi6aQD1iYQac6zglQsEz1qzIFhggSDVpbbiuLYW3LdyJf66Zo2aFcJgdYprivJ7IfDShufw4G/vRnNLsx/1a2F5zSJj7hvTNFgUvKFl1cC0BZZ3dyOZTBa4QoHlgxljKJ3GiluXBnN3kDGOMuCFaW8+q0qFxxoDKoGnB/ZdIYFXNw7gx9+/Q1k83MUxRVP/d7/4Af4z8E/U19fnJTzh3D4MKm+qK6Iw8/wxuUA14LW/0qzQ1tqMVSvvxvPr1ip6F/N7Tf2XX1yPB+77OZpDCc9YwRtdobEVQ1WD14HR78ur6753803IZIaK9hBVh2l4GHd/7ybAc1WBZNbvRxLtwwzRbkHfHxEDRgVe1/0qykjEoxHs2bUDqWSyoGxWxQ5jyAylsXfXdsRiEb8NVq6qMwKaVlQx2puVohlHRp0JHhF4gwUEKBKxynaQSQnUF6B3ewWdnCK1fSWfN8HTuXmZYKCBqjLBMYEPmEABvljfOCyqCxxco15wFmFBuSSnFO3DnSfdEquogLGC19fTW0g1MxRAzhd9vrLWyBvevDxgtJYPp89mDCirgFqBVzcMZWClxLSumbkdic+H02czk9QxoKQCagVe05mKHlPzxUQtbjCCm2JA6LtqA16x2kErlNpmZWNATcEHltcuUEnMwKldYEw+X6yIKlcO1xp8LiHy1zBUlDyLB8qrhc/ndYX4SEMkzwWOFnhFfWMNTznRND0a4M0AqyWnADNAFBwXm4pC83J4+jHHoOtlUCRVkgIjhFlQrNdv1P6lcOjrNJsiwTyYU0DuRmbQCdX5OXqOAnxuGgzG8l9zubnsT+WJQSZIxVAuZw9ehlaq6kYD3lRmIQOCFww68tYMfLC0lWYBIRjqEvXgdLMiEk80qBWfpjFKPkeIGZUsHw6keYkQLT7WFA1nTHnUHq3ljU6sGth18NK6Z1Df0KjeG6j+oM8BVSpn0ocBN6sUFc4Bwi42asubqbDRBSnuAmP0+bA1/PSWw8mkced1lwWLHsJrfelvpt41qh6gWhhhvEg1O0Kj8PmCMYJYlJcIeZ7HbA5mpoy1sHxeINTNyLq60vm9erig93cUwGtMarVJnDgfvBzlvDnFGQaDACSPBngFTgU2T/X26UPHeX8fRfA6uNIqM0hkhtNCtavVqhPabCAYtlEA4kytpBp5l1ZqJgj156sJQnnxpViSU+ZeY6L9SOySUWq0COxqTad3KwXQWjk6sDjWW4KpJee5ZkYtwdegni+n9HIBWhvHYtKL2UzaDC/O+OHmjOzu5pzWypEChPAe55BMcEaLastOP2WTphp3b2tief06jIPRalEh5OOEeTVWcx7sq2GJptbVDN5rdAKtty8VhN6q4Mm1o4Lxoax7sNGzH/AV0O+ppaG0cHjt2rVpIdidNlGASaWAcultVT5/HNA+F2sg3aa4YJyxX027+V+7ZC9ETw88Y7E0WOeUKZFsU906S7C5UrourbIuVk6+1cDTEsJYhJgt34zHY3N/M/zCXmIAKUDnRMQCRhuMuCUv5UxmaN+NdoW3Ku3J+rRYxbYgExHObIEvz7juhd1zXgYj8Lk8gIR2VdFOijUbXnneAi62LSZppwUtRK/Egoopsrk4oUSQPJLcvuh9jfHJ8rSsuCkuRCrrXDO755WHe3u7xKeMHWQFLQq9sej8M2ddKDjuFQw2bTYQvjvkZYvFAmVB3Pg/gKeARz4fj3ArHmHIuu41pyzbePvT3Z3WvJ78nWMFL0dpVxVtMXvsuYH74bFzBMNAXdSy1OwA6aoPhxckTJQ1+lvWuHGstrD53/nb2ULH+hr9m3G9+i0YSx/nxihzL0EzF6RLjLUFWFu9ZUUFtjmO/Hgp8CQlm1R6Y1FX5+x6IfFNzuRltuATBfd3KOmdGMWaj+Vq+LJVncGWamcQGo+2xlCGF7NpmwxD1nH3RQS7R0Szt8y4bvPu3i7k0d6Usl267m5wHSy+9N7ZrU5cLhAC53GgA/DaLc7qyDqlGo959Kd+Q5HuTrHvzKIl7GZFXIqayUMRi+2wOF6MMPm4sOQjs3o2bieg5cCXZYAhrKurixKm3NbT7u5Oa8faXeOjjLfQqmvVXIiMNBpVqRl0HHTZSWty9HFweuE1kdxl/jnBBfo6Pa5uZqjbCMmG3eHB1nbsnnHF5ox+btnbJdDV5xXdxnCEYm5PPy6FrE2Bjphb7QP+DzgWFDNQ8qySAAAAAElFTkSuQmCC';

  function rcFace(id, name, cls) { return '<span class="rc-face jb ' + (cls || '') + '"' + (id != null ? ' data-img="/img/face/' + id + '"' : '') + '>' + jerseyBack(id, name) + '</span>'; }   // jersey-back-v1: no photo → shirt back
  function rcRt(r) { return r ? '<span class="rc-rt ' + (r >= 7.5 ? 'a' : r >= 7.1 ? 'b' : r >= 6.8 ? 'c' : r >= 6.5 ? 'd' : 'e') + '">' + num(r, 2) + '</span>' : '–'; }
  function rcHex(h) { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.replace(/(.)/g, '$1$1'); var n = parseInt(h, 16); return /^[0-9a-f]{6}$/i.test(h) ? [n >> 16 & 255, n >> 8 & 255, n & 255] : [242, 140, 40]; }
  function rcMix(a, b, t) { return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(',') + ')'; }
  // The frame every page shares: side bar, club line, page title and number, footer with the date and a small credit.
  function rcFrame(d, o, title, no, total, body, planned) {
    var c = rcHex(d.color), lum = (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000, s = d.status || {};
    var vars = '--c:' + rcMix(c, c, 0) + ';--cg:rgba(' + c.join(',') + ',.34);--ct:' + (o.theme === 'light' ? rcMix(c, [0, 0, 0], lum > 150 ? 0.5 : lum > 90 ? 0.25 : 0.05) : rcMix(c, [255, 255, 255], lum < 90 ? 0.6 : lum < 150 ? 0.45 : 0.2)) + ';--cd:' + rcMix(c, [0, 0, 0], lum > 150 ? 0.45 : 0.12) + ';--on:' + (lum > 165 ? '#17130d' : '#fff');
    var when = o.kind === 'project' ? o.seasons.length + '시즌 합산' : d.seasonComplete ? '시즌 종료' : '리그 ' + (s.played || 0) + '경기 시점' + (s.remaining ? ' · 남은 리그 ' + s.remaining + '경기' : '');
    try { body = body.normalize('NFC'); } catch (e) { }
    var ff = ''; try { ff = String(getComputedStyle(document.body).fontFamily || '').replace(/"/g, "'").replace(/[<>;]/g, ''); } catch (e) { ff = ''; }
    return '<div class="rc-page ' + o.shape + ' t-' + o.theme + '" style="' + (o.theme === 'navy' ? '' : vars) + (ff ? ';font-family:' + ff : '') + '"><i class="rc-bar"></i><div class="rc-top"><span class="rc-crest"' + (d.hasCrest ? ' data-img="/img/crest"' : '') + '>' + esc((d.club || 'Y').charAt(0)) + '</span><div><b>' + esc(d.club || '') + '</b><small>' + esc(o.kind === 'project' ? o.seasons[0] + ' ~ ' + o.seasons[o.seasons.length - 1] : [d.season, d.division].filter(Boolean).join(' · ')) + '</small></div><em>' + esc(title) + '</em><i>' + no + ' / ' + total + '</i></div>'
      + body + '<div class="rc-foot"><span>' + esc((d.gameDate ? ymd(d.gameDate) + ' 기준 · ' : '') + when) + '</span>' + (planned || '') + '<span class="rc-made"><i class="rc-ylogo" style="background-image:url(' + RC_LOGO + ')"></i>Made with Yagobi</span></div></div>';
  }
  function rcBasis(k, played) {
    return '<i class="rcv-basis" data-k="' + k + '">' + (k === 'league' ? '리그 ' + (+played || 0) + '경기' : '전체 대회') + '</i>';
  }
  function rcTile(label, big, sub, basis) { return '<div class="rc-n"><small>' + (basis ? basis + ' · ' : '') + esc(label) + '</small><b>' + big + '</b><span>' + esc(sub || '') + '</span></div>'; }
  function rcHeadline(d) {
    var s = d.status || {}, club = d.club || '우리 팀', pos = s.position, media = d.media, size = s.size || 20, done = !!d.seasonComplete, ai = null;
    try { ai = aiOn(d) && d.ai.documentary && d.ai.documentary.title ? d.ai.documentary : null; } catch (e) { ai = null; }
    if (ai) return [ai.title, ai.tagline || ''];
    var t = pos === 1 ? (done ? ['챔피언, ' + club, '맨 위에서 끝낸 시즌'] : ['선두를 달리는 ' + club, '지켜야 하는 자리에서'])
      : media && pos && media - pos >= 5 ? ['예상을 뒤집은 ' + club, '시즌 전 예상 ' + media + '위, ' + (done ? '결과는 ' : '지금은 ') + pos + '위']
      : media && pos && pos - media >= 5 ? ['기대에 못 미친 ' + club, '시즌 전 예상 ' + media + '위, ' + (done ? '결과는 ' : '지금은 ') + pos + '위']
      : pos && pos > size - 3 ? [done ? '버티지 못한 시즌' : '살아남아야 하는 ' + club, (done ? '최종 ' : '현재 ') + pos + '위']
      : pos && pos <= 4 ? ['상위권의 ' + club, (done ? '최종 ' : '현재 ') + pos + '위로 ' + (done ? '마친 시즌' : '달리는 중')]
      : [club + '의 ' + (d.season || '') + ' 시즌', (done ? '최종 ' : '현재 ') + (pos || '–') + '위'];
    return t;
  }
  function rcPosChart(d) {
    var r = ((d.chart && d.chart.rounds) || []).filter(function (x) { return x.pos; }), teams = (d.chart && d.chart.teams) || (d.status && d.status.size) || 20, len = Math.max((d.chart && d.chart.length) || r.length, r.length, 2);
    if (r.length < 2) return '<p class="rc-none">리그 경기가 두 번 이상 쌓이면 순위 변화가 그려져요.</p>';
    var W = 1000, H = 190, l = 46, rr = 16, t = 14, b = 26, x = function (i) { return l + (i - 1) * (W - l - rr) / (len - 1); }, y = function (p) { return t + (p - 1) * (H - t - b) / Math.max(1, teams - 1); };
    var grid = [1, Math.round(teams / 4), Math.round(teams / 2), Math.round(teams * 3 / 4), teams].filter(function (v, i, a) { return a.indexOf(v) === i; }).map(function (p) { return '<line x1="' + l + '" x2="' + (W - rr) + '" y1="' + y(p) + '" y2="' + y(p) + '" stroke="currentColor" opacity=".13"/><text x="' + (l - 8) + '" y="' + (y(p) + 4) + '" text-anchor="end">' + p + '위</text>'; }).join('');
    var path = r.map(function (e, i) { return (i ? 'L' : 'M') + x(e.round).toFixed(1) + ' ' + y(e.pos).toFixed(1); }).join(' '), last = r[r.length - 1];
    var dots = r.map(function (e) { return '<circle cx="' + x(e.round).toFixed(1) + '" cy="' + y(e.pos).toFixed(1) + '" r="4.5" fill="' + (e.res === 'W' ? '#22c55e' : e.res === 'L' ? '#ef4444' : '#94a3b8') + '"/>'; }).join('');
    var ax = [1, Math.round(len / 4), Math.round(len / 2), Math.round(len * 3 / 4), len].filter(function (v, i, a) { return v >= 1 && a.indexOf(v) === i; }).map(function (i) { return '<text x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle">' + i + 'R</text>'; }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" style="color:var(--ink)">' + grid + '<path d="' + path + '" fill="none" stroke="var(--c)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>' + dots + '<circle cx="' + x(last.round).toFixed(1) + '" cy="' + y(last.pos).toFixed(1) + '" r="8" fill="none" stroke="var(--ct)" stroke-width="3"/>' + ax + '</svg>';
  }

  // best11-only-v1: bestXi's season XI as plain lineup items (name/id of the pick in the slot's place); null unless all 11 fill.
  function rcBestXI(d) {
    var sl = []; try { sl = bestXi(d); } catch (e) { return null; }
    if (!sl || sl.length !== 11 || sl.filter(function (x) { return x.best; }).length < 11) return null;   // Fable R-1: never a '–' face under '시즌 베스트 11'
    return sl.map(function (x) { var p = x.best || {}; return { name: p.name || '–', id: p.id, pos: x.pos, line: x.line, side: x.side, index: x.index }; });
  }
  // club-ledger-v1 (jacob 12-12, after another recap plugin's 재정 · 구단 pages): ① 구단 살림 연표 — the club's size per season
  // (avg crowd · end balance · weekly wages) from the DLL's seasonLines (journal from 6.0.13 + this season); ② 돈의 흐름 —
  // start balance → money in → money out → (other) → end balance from d.finance. Both read only.
  function rvLedger(d) {
    var L = (d.seasonLines || []).filter(function (l) { return l && l.club === d.club && (l.crowd || l.bal != null || l.wages); });
    if (!L.length) return '';
    L = L.slice(-6);
    var cur = L[L.length - 1], prev = L.length > 1 ? L[L.length - 2] : null;
    var ar = function (a, b) { return b == null || a == null || Math.abs(a - b) <= Math.max(1, Math.abs(b) * 0.01) ? '' : a > b ? ' <em class="up">▲</em>' : ' <em class="dn">▼</em>'; };
    var rows = L.map(function (l) { var now = l === cur && l.current; return '<tr' + (now ? ' class="now"' : '') + '><td>' + esc(l.season) + (now && !d.seasonComplete ? ' <i>진행 중</i>' : '') + '</td><td>' + esc((l.division || '') + (l.pos ? ' ' + l.pos + '위' : '')) + '</td><td>' + (l.crowd ? num(l.crowd) + (now ? ar(l.crowd, prev && prev.crowd) : '') : '–') + '</td><td>' + (l.bal != null ? moneyRaw(d, l.bal) + (now ? ar(l.bal, prev && prev.bal) : '') : '–') + '</td><td>' + (l.wages ? moneyRaw(d, l.wages * 52) + (now ? ar(l.wages, prev && prev.wages).replace(/ class="(up|dn)"/, ' class="nt"') : '') : '–') + '</td></tr>'; }).join('');
    return '<table class="rvx-ldg"><thead><tr><th>시즌</th><th>리그</th><th>평균 관중</th><th>잔액</th><th>연봉 총액</th></tr></thead><tbody>' + rows + '</tbody></table>'
      + '<p class="rvx-note">' + (L.length < 2 ? '이번 시즌부터 쌓여요. 다음 시즌 결산부터 구단이 얼마나 커졌는지 나란히 보여요. ' : '') + '연봉 총액 = 주급 × 52 · 잔액은 그 시즌 결산 때 값이에요.</p>';
  }
  function rvFlow(d) {
    var f = d.finance || {};
    if (f.balStart == null || f.bal == null || f.inc == null || f.exp == null || (f.inc <= 0 && f.exp <= 0)) return '';
    var other = f.bal - f.balStart - (f.inc - f.exp), items = [['시즌 초 잔액', f.balStart, 'st'], ['들어온 돈', f.inc, 'in'], ['나간 돈', -f.exp, 'out']];
    if (Math.abs(other) > Math.max(1, (f.inc + f.exp) * 0.02)) items.push(['그 밖의 변화', other, other < 0 ? 'out' : 'in']);
    items.push([d.seasonComplete ? '시즌 끝 잔액' : '현재 잔액', f.bal, 'end']);   // Fable C1: no '끝' mid-season
    var top = Math.max.apply(null, items.map(function (x) { return Math.abs(x[1]); }).concat([1]));
    var bars = items.map(function (x) { return '<div class="' + x[2] + '"><span' + (x[1] < 0 && x[2] !== 'out' ? ' class="neg"' : '') + ' style="height:' + Math.max(4, Math.round(Math.abs(x[1]) / top * 100)) + '%"></span><b>' + (x[2] === 'in' ? '+' : '') + moneyRaw(d, x[1]) + '</b><small>' + x[0] + '</small></div>'; }).join('');
    var big = function (list, total, label) { var b = (list || []).filter(function (r) { return r && r[0] && +r[1]; }).sort(function (a, c) { return Math.abs(c[1]) - Math.abs(a[1]); })[0]; return b && total > 0 ? '<span>' + label + ': ' + esc(b[0]) + ' ' + Math.round(Math.abs(b[1]) * 100 / total) + '%</span>' : ''; };
    var chips = big(f.incs, f.inc, '제일 큰 수입') + big(f.exps, f.exp, '제일 큰 지출');
    return '<div class="rvx-wf">' + bars + '</div>' + (chips ? '<div class="rvx-wfc">' + chips + '</div>' : '');
  }
  function rvSafe(fn, d) { try { return fn(d) || ''; } catch (e) { return ''; } }
  function rcSeasonPages(d, o) {
    var s = d.status || {}, sq = (d.squad || []).filter(function (p) { return p.name; }), done = !!d.seasonComplete, r = d.records || {}, P = [], port = o.shape === 'port';
    var byN = {}; sq.forEach(function (p) { byN[cleanName(p.name)] = p; });
    var named = function (l) { return (l || []).filter(function (c) { return c && c.name; }); }, rComps = named(r.comps).map(function (c) { ['played', 'won', 'drawn', 'lost', 'gf', 'ga'].forEach(function (k) { c[k] = c[k] || 0; }); return c; }), dCups = named(d.cups), dAwards = named(d.awards), dClubAw = named(d.clubAwards);
    var played = sq.filter(function (p) { return (p.apps || 0) > 0; }), maxM = Math.max.apply(null, sq.map(function (p) { return p.minutes || 0; }).concat([1]));
    var topG = sq.slice().sort(function (a, b) { return (b.goals || 0) - (a.goals || 0); })[0], topA = sq.slice().sort(function (a, b) { return (b.assists || 0) - (a.assists || 0); })[0];
    var rated = sq.filter(function (p) { return p.rating && (p.apps || 0) >= Math.max(3, Math.round((s.played || 0) * 0.3)); }).sort(function (a, b) { return b.rating - a.rating; }), mvp = rated[0];
    var young = rated.filter(function (p) { return p.age && p.age <= 21 && p !== mvp; })[0], /* one-aw-v1: one player, one award (the MVP isn't also young player) */ iron = sq.slice().sort(function (a, b) { return (b.minutes || 0) - (a.minutes || 0); })[0];
    var history = !o.full && window.YG.dash ? window.YG.dash.recap(d, mvp) : [];
    // 1 — cover
    var hl = rcHeadline(d), n = (s.won || 0) + (s.drawn || 0) + (s.lost || 0), gd = (s.goalsFor || 0) - (s.goalsAgainst || 0);
    var pst = sh3().poster ? sh3() : null;   // sh3-v1 🎞 극장판 표지: film-poster frame + a credit line (static)
    var cover = '<div class="rc-body rc-cover' + (pst ? ' ysk-poster' : '') + '"><div><span class="rc-kick">' + (pst ? '야고비 극장판 · ' : '') + (done ? '시즌 리캡' : '중간 리포트') + '</span><h1>' + esc(hl[0]) + '</h1><p class="rc-tag">' + esc(hl[1]) + '</p>' + history.map(function (line) { return '<p class="rc-tag dy-recap">' + esc(line) + '</p>'; }).join('') + (pst ? '<p class="ysk-credit">' + esc(d.club || '') + ' 제공 · ' + (pst.stand ? '응원 ' + esc(pst.stand) + ' · ' : '') + esc(d.season || '') + ' 시즌 · 전 경기 실화</p>' : '')
      + '<div class="rc-hero"><strong>' + (s.position || '–') + '<u>위</u></strong><div><b>' + esc((done ? '최종 순위' : '현재 순위') + (s.size ? ' · ' + s.size + '팀 중' : '')) + '</b><span>' + esc(d.media ? '시즌 전 언론 예상 ' + d.media + '위' : d.leagueObjective ? '이사회 목표: ' + d.leagueObjective : '') + '</span>' + (!done && s.pace ? '<span>이 속도면 시즌 끝에 승점 약 ' + num(s.pace) + '점</span>' : '') + (function () { var T = null; try { T = deckTitle(d); } catch (e) { } return T ? '<span class="rc-ttl">' + esc(T.icon + ' ' + T.name) + ' <small>감독 칭호</small></span>' : ''; })() + '</div></div></div>'   /* title-show-v1 */
      + '<div class="rc-tiles">' + rcTile('승점', (s.points != null ? s.points : '–') + '<u>점</u>', '경기당 ' + (s.ppg != null ? num(s.ppg, 2) : '–') + '점', rcBasis('league', s.played))
      + rcTile('승 · 무 · 패', (s.won || 0) + '<u>승</u> ' + (s.drawn || 0) + '<u>무</u> ' + (s.lost || 0) + '<u>패</u>', n ? '승률 ' + Math.round((s.won || 0) * 100 / n) + '%' : '', rcBasis('league', s.played))
      + rcTile('득점 · 실점', (s.goalsFor || 0) + '<u>:</u>' + (s.goalsAgainst || 0), '득실 ' + (gd > 0 ? '+' : '') + gd + (s.played ? ' · 경기당 ' + num((s.goalsFor || 0) / s.played, 2) + '골' : ''), rcBasis('league', s.played))
      + rcTile('무실점 · 최다 연승', (r.cleanSheets || 0) + '<u>경기</u> ' + (r.longestWin || 0) + '<u>연승</u>', r.longestUnbeaten ? '최다 무패 ' + r.longestUnbeaten + '경기' : '', rcBasis('all')) + '</div>'
      + '<div class="rc-card rc-chart"><div class="rc-h">시즌 흐름 · 라운드별 리그 순위 · 점 색: 초록 승 · 회색 무 · 빨강 패</div>' + rcPosChart(d) + '</div></div>';
    P.push(['표지', cover, 'cover']);
    // 2 — best XI and the season's people
    // The same layout the squad pitch uses: sides from the game, and a lone DM behind a lone CM read as a double pivot.
    // best11-only-v1 (jacob 12-12 "그냥 시즌 베스트11만나오게하는게좋을듯 그래야 더 크고"): the season's best XI (the same pick as
    // 선수단 › 시즌 베스트 11), the most-used XI when the best XI can't fill all 11.
    var bxi = rcBestXI(d), xiItems = bxi || d.lineup || [];
    var xr = []; try { xr = xiLayout(xiItems, function (x) { return x; }); } catch (e) { xr = []; }
    var rows = xr.map(function (row) { return '<div class="rc-row' + (row.merged ? ' mg' : '') + '">' + row.map(function (q) { var x = q.it, p = byN[cleanName(x.name)] || {}; return '<div class="rc-pl' + (row.merged ? (q.deep ? ' dp' : ' up') : '') + '" data-pid="' + esc(cleanName(x.name)) + '" style="left:' + (q.x != null ? q.x : 50).toFixed(1) + '%">' + rcFace(x.id != null ? x.id : p.id, x.name) + '<b>' + esc(lastName(x.name)) + '</b><small>' + esc(posName(x.pos) || '') + (p.rating ? ' · ' + num(p.rating, 2) : '') + '</small></div>'; }).join('') + '</div>'; }).join('');
    var shape = xr.slice(0, -1).map(function (r0) { return r0.length; }).reverse().join('-'), shapeOk = xr.length > 2 && shape.split('-').reduce(function (t, v) { return t + (+v); }, 0) === 10;
    var fmName = d.formation && !/^[\d\s-]+$/.test(d.formation) ? d.formation : formLabel(d.formation || (shapeOk ? shape : ''), d.lineup) || '주 선발';
    var awc = function (t, p, big, sub) { return p ? '<div class="rc-awc" data-pid="' + esc(cleanName(p.name)) + '">' + rcFace(p.id, p.name) + '<div><small>' + t + '</small><b>' + esc(cleanName(p.name)) + '</b><span>' + esc(sub) + '</span></div><strong>' + big + '</strong></div>' : ''; };
    var line = function (p) { return (posName(p.pos) || '') + ' · ' + (p.age || '?') + '세 · ' + (p.apps || 0) + '경기'; };
    var xi = '<div class="rc-body rc-xi"><div class="rc-pitch"><span class="rc-fm">' + esc(fmName) + (bxi ? ' · 시즌 베스트 11' : ' · 가장 많이 쓴 선발') + '</span>' + (rows || '<p class="rc-none" style="text-align:center;color:#fff">선발 명단 기록이 쌓이면 나와요.</p>') + '</div><div class="rc-aw">'
      // poty-v1 (QA 시즌 마무리: 야고비 MVP Laird and FM's club award Fry both read as '올해의 선수'): FM's own award leads; ours says it is our count
      + (function () { var A = (d.awards || []).filter(function (a) { return a && a.winner && /올해의 선수|시즌 최우수|player of the (year|season)/i.test(String(a.name || '')) && !/영|young|팬|fans|국가|international|리그|league/i.test(String(a.name || '')); })[0], p0 = A && byN[cleanName(A.winner)]; if (!A) return ''; return awc('🏆 올해의 선수 · FM 공식 시상', p0 || { name: A.winner }, '🏆', p0 ? line(p0) : String(A.name || '')); })()
      + awc('최고 평점 · 야고비 집계 (FM 평점)', mvp, mvp ? num(mvp.rating, 2) : '', mvp ? line(mvp) : '')
      + (function () { var y = null; try { y = ysMvp(d); } catch (e) { } if (!y) return ''; var same = mvp && cleanName(mvp.name) === cleanName(y.p.name); return awc(same ? '야고비 MVP · 같은 선수!' : '야고비 MVP · 기록으로 본 1위', y.p, num(y.s, 2), y.n + '경기 야고비 점수 평균' + (same ? ' · FM과 의견 일치' : mvp ? ' · FM은 ' + cleanName(mvp.name) : '')); })()
      + awc('득점왕', topG && topG.goals ? topG : null, topG ? topG.goals + '골' : '', topG ? line(topG) : '')
      + awc('도움왕', topA && topA.assists ? topA : null, topA ? topA.assists + '도움' : '', topA ? line(topA) : '') + awc('영플레이어 · 21세 이하', young, young ? num(young.rating, 2) : '', young ? line(young) : '')
      + awc('철인 · 최다 출전 시간', iron && iron.minutes ? iron : null, iron ? num(iron.minutes) + '분' : '', iron ? line(iron) : '') + '</div></div>';
    P.push(['베스트 XI · 올해의 선수', xi, 'xi']);
    // v5.16.7: the season's best XI twice, by FM rating and by Yagobi score, side by side.
    try {
      var bxDays = {}; (perfAll(d).games || []).forEach(function (g) { if (g.date) bxDays[g.date] = 1; });
      var bxRecs = mcStore(d).list.filter(function (r) { return r && r.date && bxDays[r.date]; }), BX = bxRecs.length >= 6 ? bxiData(d, bxRecs, 0.3) : null;
      if (BX && !ysMode()) P.push(['베스트 11 · FM vs 야고비', '<div class="rc-body rc-bx"><div class="rc-bxc"><span class="rc-kick">FM 평점 베스트 11</span>' + bxiHtml(BX, 'fm') + '</div><div class="rc-bxc"><span class="rc-kick">야고비 점수 베스트 11</span>' + bxiHtml(BX, 'ys') + '</div></div>', 'bxi']);
    } catch (e) { }
    // 3 — squad in numbers
    var scorers = sq.filter(function (p) { return p.goals > 0; }).length, mins = 0, ageSum = 0, yMin = 0; sq.forEach(function (p) { if (p.minutes > 0 && p.age) { mins += p.minutes; ageSum += p.age * p.minutes; if (p.age <= 21) yMin += p.minutes; } });
    var list = (played.length ? played : sq).slice().sort(function (a, b) { return (b.minutes || 0) - (a.minutes || 0); }).slice(0, o.full ? 60 : port ? 20 : 12), bestR0 = 0; var PO = ['GK', 'RB', 'RWB', 'CB', 'LB', 'LWB', 'CDM', 'CM', 'RM', 'LM', 'RW', 'CAM', 'LW', 'ST'], po = function (p) { var i = PO.indexOf(posName(p.pos) || ''); return i < 0 ? 50 : i; }; list.sort(function (a, b) { return po(a) - po(b) || (b.minutes || 0) - (a.minutes || 0); }); var bestR = Math.max.apply(null, list.map(function (p) { return p.rating || 0; })), bestG = Math.max.apply(null, list.map(function (p) { return p.goals || 0; })), bestA = Math.max.apply(null, list.map(function (p) { return p.assists || 0; }));
    var tb = '<div class="rc-body rc-sq"><div class="rc-three">' + rcTile('출전한 선수', played.length + '<u>명</u>', '등록 ' + sq.length + '명 중')
      + rcTile('골을 넣은 선수', scorers + '<u>명</u>', topG && topG.goals ? lastName(topG.name) + '이 팀 득점(모든 대회)의 ' + Math.round(goalShare(d, topG) * 100) + '%' : '')
      + rcTile('뛰는 선수 평균 나이', (mins ? num(ageSum / mins, 1) : '–') + '<u>세</u>', '출전 시간 기준') + rcTile('21세 이하 출전 비중', (mins ? Math.round(yMin * 100 / mins) : 0) + '<u>%</u>', '전체 출전 시간 중') + '</div>'
      + '<div class="rc-card rc-tb"><div class="rc-tr hd"><span class="c">포지션</span><span>선수</span><span class="c">나이</span><span class="c">경기</span><span class="c">골</span><span class="c">도움</span><span class="c">평점</span><span>출전 시간</span></div>'
      + list.map(function (p, i) { return '<div class="rc-tr" data-pid="' + esc(cleanName(p.name)) + '"><span class="c"><u class="rc-pos g' + cardGroupOf(p.pos) + '">' + esc(posName(p.pos) || '–') + '</u></span><span class="n">' + esc(cleanName(p.name)) + '</span><span class="c">' + (p.age || '') + '</span><span class="c">' + (p.apps || 0) + '</span><span class="c' + (p.goals && p.goals === bestG ? ' rc-hi' : '') + '">' + (p.goals || 0) + '</span><span class="c' + (p.assists && p.assists === bestA ? ' rc-hi' : '') + '">' + (p.assists || 0) + '</span><span class="c">' + rcRt(p.rating) + '</span><span><div class="rc-mb"><s style="width:' + Math.round((p.minutes || 0) * 100 / maxM) + '%"></s></div></span></div>'; }).join('') + '</div></div>';
    P.push(['선수단 기록', tb, 'squad']);
    // 4 — transfers
    var m = d.market || {}, arr = (m.arrivals || []).slice().sort(function (a, b) { return (b.amount || 0) - (a.amount || 0); }), dep = (m.departures || []).slice().sort(function (a, b) { return (b.amount || 0) - (a.amount || 0); }), capAll = o.full ? 99 : port ? 6 : 7, capOf = function (l) { return l.length <= capAll ? capAll : capAll - 1; };
    var feeOf = function (x) { return x.loan ? '임대' : x.free || !x.amount ? '자유 이적' : (x.fee || ''); };
    var sgBy = {}, sgRows = []; try { sgRows = gradeSignings(d); sgRows.forEach(function (x) { sgBy[cleanName(x.t.player)] = x; }); } catch (e) { sgRows = []; }
    var sgJ = sgRows.filter(function (x) { return x.key !== 'wait' && x.key !== 'gone'; }), sgAvg = sgJ.length ? sgJ.reduce(function (t, x) { return t + x.score; }, 0) / sgJ.length : null;
    var gm = sgAvg == null ? ['–', '아직 평가 전'] : sgAvg >= 4 ? ['S', '이적시장의 신'] : sgAvg >= 3 ? ['A', '협상의 달인'] : sgAvg >= 2 ? ['B', '무난한 단장'] : sgAvg >= 1 ? ['C', '반반 단장'] : sgAvg >= 0 ? ['D', '영수증 확인 필요'] : ['F', '이적시장 흑역사'];
    var sgChip = function (x) { var g = sgBy[cleanName(x.player)], gi = g && gradeInfo[g.key]; return gi ? '<u class="rc-sg ' + (g.score >= 4 ? 'a' : g.score >= 3 ? 'b' : g.score >= 2 ? 'c' : g.score >= 0 ? 'd' : 'e') + '">' + gi[0] + ' ' + esc(gi[1]) + '</u>' : g && g.key === 'wait' ? '<u class="rc-sg w">평가 대기</u>' : ''; };
    var inRow = function (x) { var p = byN[cleanName(x.player)]; return '<div class="rc-li"><b>' + esc(cleanName(x.player)) + sgChip(x) + '</b><strong>' + esc(feeOf(x)) + '</strong><span>' + rcLogo('club', x.clubId) + esc((x.club ? x.club + '에서' : '') + (p ? ' · ' + (p.apps || 0) + '경기 ' + (p.goals || 0) + '골 ' + (p.assists || 0) + '도움' + (p.rating ? ' · 평점 ' + num(p.rating, 2) : '') : '')) + '</span></div>'; };
    var outRow = function (x) { return '<div class="rc-li"><b>' + esc(cleanName(x.player)) + '</b><strong>' + esc(feeOf(x)) + '</strong><span>' + rcLogo('club', x.clubId) + esc(x.club ? x.club + '(으)로' : '') + '</span></div>'; };
    var bestIn = arr.map(function (x) { return byN[cleanName(x.player)]; }).filter(function (p) { return p && p.rating && (p.apps || 0) >= 5; }).sort(function (a, b) { return b.rating - a.rating; })[0];
    var more = function (l) { return l.length > capOf(l) ? '<p class="rc-none">그 밖에 ' + (l.length - capOf(l)) + '명</p>' : ''; };
    var tf = '<div class="rc-body rc-tf"><div class="rc-three">' + rcTile('영입에 쓴 돈', esc(m.paid || '–'), arr.length + '명 영입') + rcTile('매각으로 번 돈', esc(m.received || '–'), dep.length + '명 방출') + rcTile('이적 수지', m.net ? esc(tfNet(d, m.netRaw).v) : '–', (m.net ? tfNet(d, m.netRaw).sub : '') + (m.wages ? ' · 주급 ' + m.wages : ''))
      + rcTile('영입 성적표 · 단장 평가', gm[0] + '<u>' + esc(gm[1]) + '</u>', bestIn ? '최고의 영입 ' + lastName(bestIn.name) + ' · 평점 ' + num(bestIn.rating, 2) : '4경기 이상 뛴 영입부터 평가') + '</div>'
      + '<div class="rc-card"><div class="rc-h">들어온 선수 · 영입 성적표</div>' + (arr.length ? arr.slice(0, capOf(arr)).map(inRow).join('') + more(arr) : '<p class="rc-none">이번 시즌 영입이 없어요.</p>') + '</div>'
      + '<div class="rc-card"><div class="rc-h">떠난 선수</div>' + (dep.length ? dep.slice(0, capOf(dep)).map(outRow).join('') + more(dep) : '<p class="rc-none">이번 시즌 방출이 없어요.</p>') + '</div></div>';
    var xbP = null; if (!o.full && window.YG.mods.xbook) { try { xbP = window.YG.mods.xbook.pages(d); } catch (e) { xbP = null; } }   // xbook-v1: 영입 / 방출 each its own page, long lists continue
    if (xbP && xbP.length) xbP.forEach(function (x) { P.push(x); });
    else P.push(['영입 · 방출', tf, 'transfer']);
    // 5 — league table, competitions and the run of results
    var nk = function (v) { return String(v || '').replace(/\s+/g, ''); }, cupOf = {}, alive = {}, runOf = {};
    dCups.forEach(function (c) { cupOf[nk(c.name)] = c; });
    (d.cupRuns || []).forEach(function (c) { runOf[nk(c.name)] = c; if (c.status === 'alive') alive[c.name] = c; });
    var cupOut = function (name) { var cu = cupOf[nk(name)], ru = runOf[nk(name)]; return cu && cu.winner ? '우승' : cu && cu.outcome ? cu.outcome : ru && ru.status === 'out' ? (ru.outStage || ((ru.games || []).slice(-1)[0] || {}).stage ? (ru.outStage || (ru.games || []).slice(-1)[0].stage) + ' 탈락' : '탈락') : ru && ru.status === 'alive' ? (ru.next && ru.next.stage ? ru.next.stage + ' 진출' : '진행 중') : ru && ru.status === 'won' ? '우승' : ''; };
    var logoOf = {}; (d.table || []).forEach(function (t) { if (t.logo != null) logoOf[t.team] = t.logo; });
    (d.next || []).concat(d.recent || []).forEach(function (g) { if (g && g.logo != null && logoOf[g.opp] == null) logoOf[g.opp] = g.logo; });
    (d.cupRuns || []).forEach(function (c) { (c.games || []).forEach(function (g) { if (g.logo != null && logoOf[g.opp] == null) logoOf[g.opp] = g.logo; }); });
    var cupExit = function (name) { var ru = runOf[nk(name)]; if (!ru || ru.status !== 'out') return ''; var gs = ru.games || [], g = gs[gs.length - 1], by = ru.outBy || (g && g.opp) || ''; if (!by) return '';
      var lg = ru.outLogo != null ? ru.outLogo : logoOf[by]; return rcLogo('club', lg) + esc((g && g.date ? md(g.date) + ' ' : '') + by + (ru.outScore ? ' ' + ru.outScore : g ? ' ' + g.gf + '-' + g.ga : '') + (/패/.test(ru.outScore || '') ? '' : g && g.res === 'D' ? ' 승부차기 패' : ' 패')); };
    var nComp = Math.min(rComps.length, 4);
    var comps = rComps.slice(0, 4).map(function (c) { var cu = cupOf[nk(c.name)], out = c.league ? (s.position ? (done ? '최종 ' : '현재 ') + s.position + '위' : '리그') : cupOut(c.name), rec = c.played + '경기 ' + c.won + '승 ' + c.drawn + '무 ' + c.lost + '패';
      return '<div class="rc-cp' + (cu && cu.winner || (c.league && done && s.position === 1) ? ' win' : '') + '"><small>' + rcLogo('comp', c.name) + esc(c.name) + '</small><b>' + esc(out || c.won + '승 ' + c.drawn + '무 ' + c.lost + '패') + '</b>' + (!c.league && cupExit(c.name) ? '<span class="rc-ex">' + cupExit(c.name) + '</span>' : '') + '<span>' + (out ? rec : c.played + '경기') + (nComp >= 3 ? '' : ' · ' + c.gf + '득 ' + c.ga + '실') + '</span></div>'; }).join('');
    var T = ((d.table || []).length >= 4 ? d.table : d._tableShow || d.table || []).filter(function (x) { return x && x.team; }), zc = function (z) { return /champ/.test(z || '') ? 'zc' : /euro|promo|playoff/.test(z || '') ? 'ze' : /releg|down/.test(z || '') ? 'zr' : ''; };
    var lt = T.length ? '<div class="rc-lt' + (T.length > 20 ? ' many' : '') + '"><div class="rc-lr hd"><span class="c">#</span><span>팀</span><span class="c">경기</span><span class="c">승</span><span class="c">무</span><span class="c">패</span><span class="c">득실</span><span class="c">승점</span></div>'
      + T.map(function (x) { var g = x.gd != null ? x.gd : (x.gf || 0) - (x.ga || 0); return '<div class="rc-lr ' + zc(x.zone) + (x.mine ? ' me' : '') + '"><span class="c rk">' + x.pos + '</span><span class="n">' + rcLogo('club', x.logo) + esc(x.team) + '</span><span class="c">' + (x.played || 0) + '</span><span class="c">' + (x.won || 0) + '</span><span class="c">' + (x.drawn || 0) + '</span><span class="c">' + (x.lost || 0) + '</span><span class="c">' + (g > 0 ? '+' : '') + g + '</span><span class="c pt">' + (x.points || 0) + '</span></div>'; }).join('') + '</div>' : '<p class="rc-none">리그 순위표를 읽으면 여기에 나와요.</p>';
    var mo = {}, order = []; try { seasonGames(d).forEach(function (g) { if (!g.date || !g.res) return; var k = g.date.slice(0, 7); if (!mo[k]) { mo[k] = []; order.push(k); } mo[k].push(g); }); } catch (e) { }
    order.sort();
    var wx = function (w, dr, l) { var n = w + dr + l, pp = n ? (w * 3 + dr) / n : 0; return n >= 2 && w === n ? ['🌈', '전승'] : n >= 2 && l === n ? ['🌪️', '전패'] : n >= 2 && w === 0 ? ['🌫️', '무승'] : n >= 3 && l === 0 ? [pp >= 2 ? '☀️' : '🌤️', '무패'] : pp >= 2.2 ? ['☀️', '맑음'] : pp >= 1.7 ? ['🌤️', '대체로 맑음'] : pp >= 1.3 ? ['⛅', '구름 조금'] : pp >= 1 ? ['☁️', '흐림'] : pp >= 0.6 ? ['🌧️', '비'] : ['⛈️', '폭풍우']; };
    var moHtml = order.slice(-10).map(function (k) { var gs = mo[k], w = gs.filter(function (g) { return g.res === 'W'; }).length, l = gs.filter(function (g) { return g.res === 'L'; }).length, kd = wx(w, gs.length - w - l, l); return '<span class="rc-wx"><i>' + wxIc(kd[0]) + '</i><b>' + (+k.slice(5)) + '월</b><em>' + w + '-' + (gs.length - w - l) + '-' + l + '</em><small>' + kd[1] + '</small></span>'; }).join('');
    var h = r.home, a = r.away;
    var mTile = function (label, g, cls) { return '<div class="rc-mt ' + cls + '"><small>' + label + '</small>' + (g ? '<div class="rc-mtr"><i class="rc-mlg"' + (logoOf[g.opp] != null ? ' data-img="' + logoSrc(logoOf[g.opp]) + '"' : '') + '>' + esc(String(g.opp || '?').charAt(0)) + '</i><b>' + g.gf + ' - ' + g.ga + '</b></div><span>' + esc(md(g.date) + ' ' + (g.home ? '홈 ' : '원정 ') + g.opp) + '</span>' : '<span>아직 없어요</span>') + '</div>'; };
    var haTile = function (label, q) { if (!q || !q.played) return '<div class="rc-mt rc-ha"><small>' + label + '</small><span>기록 없음</span></div>'; var n = q.played;
      return '<div class="rc-mt rc-ha"><small>' + label + ' · ' + n + '경기</small><div class="rc-wdl"><s class="W" style="flex:' + (q.won || 0.001) + '"></s><s class="D" style="flex:' + (q.drawn || 0.001) + '"></s><s class="L" style="flex:' + (q.lost || 0.001) + '"></s></div><b class="rc-wt">' + q.won + '승 ' + q.drawn + '무 ' + q.lost + '패</b><span>' + (q.gf || 0) + '득 ' + (q.ga || 0) + '실 · 승률 ' + Math.round(q.won * 100 / n) + '%</span></div>'; };
    var nx = !done ? (d.next || []).slice(0, port ? 1 : 2).map(function (g) { return '<div class="rc-nx"><i class="rc-mlg sm"' + (g.logo != null || logoOf[g.opp] != null ? ' data-img="' + logoSrc(g.logo != null ? g.logo : logoOf[g.opp]) + '"' : '') + '>' + esc(String(g.opp || '?').charAt(0)) + '</i><b>' + esc(md(g.date) + ' ' + (g.home ? '홈 ' : '원정 ') + g.opp) + '</b><span>' + esc(g.comp || '') + '</span></div>'; }).join('') : '';
    var mm = '<div class="rc-mm">' + mTile('🔥 최고의 승리', r.biggestWin, 'w') + mTile('💧 가장 아픈 패배', r.heaviestDefeat, 'l') + haTile('🏠 홈', h) + haTile('✈️ 원정', a) + '</div>' + (nx ? '<div class="rc-nxs"><small>다음 일정</small>' + nx + '</div>' : '');
    var rs = '<div class="rc-body rc-rs"><div class="rc-card rc-ltc"><div class="rc-h">' + esc((d.division || '리그') + (done ? ' 최종 순위표' : ' 순위표 · ' + (s.played || 0) + '경기 시점')) + '</div>' + lt + '</div>'
      + '<div class="rc-side"><div class="rc-comps k' + Math.min(rComps.length, 4) + '">' + (comps || '<p class="rc-none">대회 기록이 쌓이면 나와요.</p>') + '</div>'
      + '<div class="rc-card"><div class="rc-h">시즌 날씨 · 달마다 승-무-패</div><div class="rc-mos">' + (moHtml || '<p class="rc-none">Yagobi가 본 경기가 쌓이면 달마다 나와요.</p>') + '</div></div>'
      + '<div class="rc-card"><div class="rc-h">' + (done ? '시즌의 순간들' : '지금까지의 순간들') + '</div>' + mm + '</div></div></div>';
    P.push(['순위표 · 대회', rs, 'table']);
    // 6 — the season column and its report card (the same column the season review prints)
    try {
      var flopP = rated.length > 3 ? rated[rated.length - 1] : null, cx = document.createElement('div');
      cx.innerHTML = seasonColumnHtml(d, !done, { mvp: mvp, scorer: topG, maker: topA, young: young, flop: flopP, iron: iron, sign: sgJ.slice().sort(function (a, b) { return b.score - a.score; }) });
      var tx = function (q) { var e = cx.querySelector(q); return e ? e.textContent.trim() : ''; }, budget = port ? 1150 : 760, used = 0, ps = [];
      [].forEach.call(cx.querySelectorAll('.col-art > p'), function (e) { var t = e.textContent.trim(); if (!t || used + t.length > budget) { used = budget + 1; return; } used += t.length; ps.push(t); });
      var grades = [].map.call(cx.querySelectorAll('.col-grades > div'), function (e) { var q = function (t) { var x = e.querySelector(t); return x ? x.textContent.trim() : ''; }; return [q('span'), q('b'), q('small')]; });
      var gcls = function (g) { return /^(S|A)/.test(g) ? 'a' : /^B/.test(g) ? 'b' : /^C/.test(g) ? 'c' : /^D/.test(g) ? 'd' : /^F/.test(g) ? 'e' : 'w'; };
      if (tx('.col-title') && ps.length) {
        var total = grades[0] || ['종합', '–', ''], cn = tx('.col-counter p');
        P.push(['시즌 칼럼 · 성적표', '<div class="rc-body rc-col"><div class="rc-card rc-cola"><span class="rc-kick">' + esc(tx('.col-kick').split(' · ')[0] || '시즌 칼럼') + '</span><h2>' + esc(tx('.col-title')) + '</h2><small class="rc-by">' + esc(tx('.col-by') || tx('.col-who')) + '</small>'
          + ps.map(function (t, i) { return '<p>' + esc(t) + '</p>' + (i === 0 && tx('.col-pull') ? '<blockquote>' + esc(tx('.col-pull')) + '</blockquote>' : ''); }).join('') + '</div>'
          + '<div class="rc-side"><div class="rc-card rc-gr"><div class="rc-h">시즌 성적표</div><div class="rc-grt"><b class="rc-sg ' + gcls(total[1]) + '">' + esc(total[1]) + '</b><div><strong>종합 평가</strong><span>' + esc(total[2]) + '</span></div></div>'
          + grades.slice(1).map(function (g) { return '<div class="rc-grr"><span>' + esc(g[0]) + '</span><b class="rc-sg ' + gcls(g[1]) + '">' + esc(g[1]) + '</b><small>' + esc(g[2]) + '</small></div>'; }).join('') + '</div>'
          + (cn ? '<div class="rc-card"><div class="rc-h">' + esc(tx('.col-counter b') || '반대편 시선') + '</div><p class="rc-cn">' + esc(cn.length > 150 ? cn.slice(0, 148) + '…' : cn) + '</p></div>' : '') + '</div></div>', 'column']);
      }
    } catch (e) { }
    try { var MGm = window.YG.mods.mgrcard, mgp = MGm && MGm.page ? MGm.page(d) : null; if (mgp) P.push(['감독 성적표', mgp, 'column']); } catch (e) { }   // mgrcard-v1: 🎓 감독 성적표 page (with 칼럼 · 성적표 in 넣을 장)
    // 7 — the season's trophies and awards
    var wonT = [], seenT = {}, addT = function (nm) { var k = String(nm || '').replace(/\s+/g, ''); if (k && !seenT[k]) { seenT[k] = 1; wonT.push(nm); } };
    (d.trophies || []).forEach(function (t) { if ((t.seasons || []).indexOf(d.season) >= 0) addT(t.name); });
    dCups.forEach(function (c) { if (c.winner) addT(c.name); });
    if (done && s.position === 1 && d.division) addT(d.division);
    var nT = wonT.length, liveCups = Object.keys(alive);
    var tHead = nT >= 2 ? nT + '관왕' : nT === 1 ? wonT[0] + ' 우승' : done ? '트로피 없이 마친 시즌' : '트로피는 아직';
    var tSub = nT ? (d.season || '') + ' 시즌에 든 트로피 ' + nT + '개' : done ? '다음 시즌 진열장을 채울 차례' : liveCups.length ? '아직 살아 있는 대회: ' + liveCups.join(', ') : '남은 경기에서 노려 볼 차례';
    var GL = null; try { GL = rcGlory(d, seasonGames(d)); } catch (e) { GL = null; }   // recap-glory-v1
    var glM = function (nm) { var m = GL && GL.moments[nk(nm)]; if (!m) return ''; var g = m.g || {};
      return '<em class="rc-glm"><b>' + esc(m.head) + '</b><i>' + esc((g.date ? ' · ' + md(g.date) : '') + ' · ' + (g.home ? '홈 ' : '원정 ') + (g.opp || '') + ' ' + (g.gf != null ? g.gf + '-' + g.ga : '') + (g.pen === 'W' ? ' (승부차기)' : '')).replace(/^ · /, '') + '</i></em>'; };
    var troHtml = nT ? '<div class="rc-tros n' + Math.min(nT, 4) + '">' + wonT.slice(0, 6).map(function (nm) { return (function () { var E = rcEngrave(d, nm, d.season, GL && GL.moments[nk(nm)]);   // trophy-engrave-v1: plinth year plates + the engraved plate
        return '<div class="rc-troc"><span class="rc-trw"><span class="rc-tro" data-img="/img/trophy/' + encodeURIComponent(nm) + '">' + RC_CUP + '</span>' + engPlinth(E, d.season) + '</span><div class="rc-trt"><b>' + esc(nm) + '</b>'
          + '<span class="rc-eng new"><u>' + esc(E.count >= 2 ? '통산 ' + E.count + '회 우승' : '우승') + '</u><span>' + esc(E.line) + '</span>' + (E.mgr ? '<span>' + esc(E.mgr) + '</span>' : '') + '</span>' + glM(nm) + '</div></div>'; })(); }).join('') + '</div>'
      : '<div class="rc-tros none"><div class="rc-troc"><span class="rc-tro">' + RC_CUP + '</span><b>' + (done ? '빈 진열장' : '진열장은 비어 있어요') + '</b><small>' + esc(d.trophyTotal ? '커리어 통산 트로피는 ' + d.trophyTotal + '개' : '첫 트로피를 기다리는 중') + '</small></div></div>';
    var runs = [[d.division || '리그', s.position ? (done ? '최종 ' : '현재 ') + s.position + '위' : '–']].concat(dCups.slice(0, 4).map(function (c) { return [c.name, (cupOut(c.name) || '–') + (!done && !c.winner && alive[c.name] && !/진행|진출/.test(cupOut(c.name)) ? ' · 진행 중' : ''), cupExit(c.name)]; }));
    var aw = dAwards.slice(-(port ? 5 : 4)).reverse().map(function (x) { return '<div class="rc-li"><b>' + esc(x.name) + '</b><strong>' + esc(cleanName(x.winner || '')) + '</strong><span>' + esc(x.detail || '') + '</span></div>'; }).join('');
    var ca = dClubAw.slice(0, 3).map(function (x) { return '<div class="rc-li"><b>' + esc((x.icon ? x.icon + ' ' : '') + x.name) + '</b><strong>' + esc(cleanName(x.winner || '')) + '</strong><span>' + esc(x.detail || '') + '</span></div>'; }).join('');
    var glStamps = GL && GL.stamps.length ? '<div class="rc-stamps">' + GL.stamps.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '';
    var shN = port ? 7 : 9, glShelf = GL && GL.shelf ? '<div class="rc-card rc-shelf"><div class="rc-h">커리어 진열장 · 통산 ' + GL.shelf.total + '개' + (GL.shelf.now ? '<i>이번 시즌 +' + GL.shelf.now + '</i>' : '') + '</div><div class="rc-shr">'
      + GL.shelf.items.slice(-shN).map(function (it) { return '<span class="rc-sh' + (it.isNew ? ' new' : '') + '"><span class="rc-tro" data-img="/img/trophy/' + encodeURIComponent(it.name) + '">' + RC_CUP + '</span><b>' + esc(it.name) + '</b><small>' + esc(it.isNew ? 'NEW' : it.season) + '</small></span>'; }).join('')
      + (GL.shelf.items.length > shN ? '<span class="rc-shm">+' + (GL.shelf.items.length - shN) + '</span>' : '') + '</div></div>' : '';
    var R3 = GL && GL.recs, glRecs = R3 ? '<div class="rc-card rc-recs"><div class="rc-h">' + (R3.now ? '지금 페이스 · ' : '') + '커리어 ' + R3.seasons + '시즌 중 <b>' + R3.rank + '위</b> · 경기당 승점 ' + num(R3.ppg, 2) + '</div>'
      + (R3.rows.length ? '<div class="rc-rr">' + R3.rows.slice(0, 4).map(function (x) { return '<span><small>' + esc(x.label) + '</small><b>' + esc(x.now) + '</b><i>▲ 이전 ' + esc(x.before + ' · ' + String(x.season || '').replace(/^20(\d\d)\/(\d\d)$/, '$1/$2')) + '</i></span>'; }).join('') + '</div>' : '') + '</div>' : '';
    var tp = '<div class="rc-body rc-tp"><div class="rc-tpl' + (glShelf || glRecs ? ' glx' : '') + (!nT && glShelf ? ' gls' : '') + '"><div class="rc-tph"><div><span class="rc-kick">' + (done ? '시즌의 트로피' : '지금까지의 트로피') + '</span><h1>' + esc(tHead) + '</h1><p class="rc-tag">' + esc(tSub) + '</p></div>' + glStamps + '</div>' + (nT || !glShelf ? troHtml : '') + (glShelf || glRecs ? '<div class="rc-glw' + (nT ? '' : ' solo') + '">' + glShelf + glRecs + '</div>' : '') + '</div>'
      + '<div class="rc-side"><div class="rc-card"><div class="rc-h">대회별 성적</div><div class="rc-kv">' + runs.map(function (x) { return '<small>' + rcLogo('comp', x[0]) + esc(x[0]) + '</small><b>' + esc(x[1]) + (x[2] ? '<i class="rc-exs">' + x[2] + '</i>' : '') + '</b>'; }).join('') + '</div></div>'
      + '<div class="rc-card"><div class="rc-h">받은 상</div>' + (aw || '<p class="rc-none">아직 받은 상이 없어요.</p>') + '</div>'
      + '<div class="rc-card"><div class="rc-h">구단 자체 시상</div>' + (ca || '<p class="rc-none">경기가 쌓이면 뽑혀요.</p>') + '</div></div></div>';
    P.push(['트로피 · 수상', tp, 'trophy']);
    return P;
  }
  // A project over several seasons: where the club stood each year and what it adds up to.
  function rcProjectPages(d, o) {
    var L = (d.seasonLines || []).filter(function (l) { return o.seasons.indexOf(l.season) >= 0; }).sort(function (a, b) { return String(a.season).localeCompare(String(b.season)); }), P = [];
    var tot = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }; L.forEach(function (l) { tot.p += l.played || 0; tot.w += l.won || 0; tot.d += l.drawn || 0; tot.l += l.lost || 0; tot.gf += l.gf || 0; tot.ga += l.ga || 0; tot.pts += l.points || 0; });
    var cs = {}; (d.careerSeasons || []).forEach(function (c) { cs[c.season] = c; });
    var tro = L.map(function (l) { return cs[l.season] && cs[l.season].trophies ? cs[l.season].trophies.split(/,\s*/) : []; }), troN = tro.reduce(function (t, x) { return t + x.length; }, 0);
    var first = L[0] || {}, last = L[L.length - 1] || {}, sameDiv = first.division === last.division;
    var W = 1000, H = 230, l0 = 60, r0 = 60, t0 = 34, b0 = 44, maxT = Math.max.apply(null, L.map(function (l) { return l.teams || 20; }).concat([20]));
    var x = function (i) { return L.length < 2 ? W / 2 : l0 + i * (W - l0 - r0) / (L.length - 1); }, y = function (p) { return t0 + (p - 1) * (H - t0 - b0) / Math.max(1, maxT - 1); };
    var chart = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" style="color:var(--ink)"><path d="' + L.map(function (l, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(l.pos || maxT).toFixed(1); }).join(' ') + '" fill="none" stroke="var(--c)" stroke-width="5" stroke-linejoin="round"/>'
      + L.map(function (l, i) { return '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(l.pos || maxT).toFixed(1) + '" r="9" fill="var(--c)" stroke="var(--ct)" stroke-width="3"/><text x="' + x(i).toFixed(1) + '" y="' + (y(l.pos || maxT) - 16).toFixed(1) + '" text-anchor="middle" style="font-size:20px;font-weight:900;fill:var(--ink)">' + (l.pos || '–') + '위</text><text x="' + x(i).toFixed(1) + '" y="' + (H - 20) + '" text-anchor="middle" style="font-size:15px">' + esc(l.season) + '</text><text x="' + x(i).toFixed(1) + '" y="' + (H - 3) + '" text-anchor="middle">' + esc(l.division || '') + '</text>'; }).join('') + '</svg>';
    var head = L.length + '시즌 프로젝트', sub = first.pos && last.pos ? (sameDiv ? first.pos + '위에서 ' + last.pos + '위로' : (first.division || '') + ' ' + first.pos + '위에서 ' + (last.division || '') + ' ' + last.pos + '위로') : '';
    P.push(['프로젝트 요약', '<div class="rc-body rc-pj"><div><span class="rc-kick">' + esc(first.season + ' ~ ' + last.season) + '</span><h1>' + esc(head + ': ' + sub) + '</h1><p class="rc-tag">' + esc(L.length + '시즌 동안 리그 ' + tot.p + '경기 · ' + tot.w + '승 ' + tot.d + '무 ' + tot.l + '패') + '</p></div>'
      + '<div class="rc-three">' + rcTile('리그 승률', (tot.p ? Math.round(tot.w * 100 / tot.p) : 0) + '<u>%</u>', '경기당 승점 ' + (tot.p ? num(tot.pts / tot.p, 2) : '–')) + rcTile('득점 · 실점', tot.gf + '<u>:</u>' + tot.ga, '경기당 ' + (tot.p ? num(tot.gf / tot.p, 2) : '–') + '골')
      + rcTile('트로피', troN + '<u>개</u>', troN ? tro.reduce(function (a, b) { return a.concat(b); }, []).slice(0, 3).join(', ') : '아직 없음') + rcTile('순위 변화', (first.pos && last.pos && sameDiv ? (first.pos - last.pos > 0 ? '+' : '') + (first.pos - last.pos) : '–') + '<u>계단</u>', sameDiv ? '같은 리그 기준' : '리그가 바뀌었어요') + '</div>'
      + '<div class="rc-card rc-chart"><div class="rc-h">시즌별 최종 순위</div>' + chart + '</div></div>']);
    P.push(['시즌별 성적표', '<div class="rc-body rc-pt"><div class="rc-card"><div class="rc-ps hd"><span>시즌</span><span>리그</span><span>순위</span><span>승 · 무 · 패</span><span>득 · 실</span><span>승점</span><span>트로피</span></div>'
      + L.map(function (l, i) { return '<div class="rc-ps"><span>' + esc(l.season) + '</span><span>' + esc(l.division || '') + '</span><span class="pos">' + (l.pos || '–') + '위</span><span>' + (l.won || 0) + '승 ' + (l.drawn || 0) + '무 ' + (l.lost || 0) + '패</span><span>' + (l.gf || 0) + ' : ' + (l.ga || 0) + '</span><span>' + (l.points != null ? l.points : '–') + '</span><span>' + esc(tro[i].join(', ') || '–') + '</span></div>'; }).join('')
      + '<div class="rc-ps" style="border-bottom:0;font-weight:900"><span>합계</span><span>' + L.length + '시즌</span><span></span><span>' + tot.w + '승 ' + tot.d + '무 ' + tot.l + '패</span><span>' + tot.gf + ' : ' + tot.ga + '</span><span>' + tot.pts + '</span><span>' + (troN ? '트로피 ' + troN + '개' : '') + '</span></div></div></div>']);
    return P;
  }
  function rcBuild(d, o) {
    var P = o.kind === 'project' ? rcProjectPages(d, o) : rcSeasonPages(d, o).filter(function (p) { return !(o.off || {})[p[2] === 'bxi' ? 'xi' : p[2]]; });
    var showPlan = o.kind !== 'project' && !matchOnNow() && window.YG.mods.xai;
    return P.map(function (p, i) {
      var line = '';
      if (showPlan && p[2] === 'transfer') { line = modPiece('xai', 'recap', [d]); showPlan = false; }
      return rcFrame(d, o, p[0], i + 1, P.length, p[1], line);
    });
  }

  function rcOpts() {
    if (!state.rc) { var o = { kind: 'season', shape: 'land', theme: 'club', px: 'full', seasons: null, at: 0, off: {} }; try { var sv = JSON.parse(localStorage.getItem('yagobi.recap') || '{}'); if (sv.off && typeof sv.off === 'object') o.off = sv.off; ['kind', 'shape', 'theme', 'px'].forEach(function (k) { if (typeof sv[k] === 'string') o[k] = sv[k]; }); } catch (e) { } state.rc = o; }
    return state.rc;
  }
  function rcSave(d, o, pages, idx, next, k, tag) {
    var holder = document.createElement('div'); holder.style.cssText = 'position:fixed;left:-99999px;top:0'; holder.innerHTML = pages[idx]; document.body.appendChild(holder);
    var px720 = o.shape === 'land' && o.px === 'fmk' ? { w: 1280, h: 720 } : null; if (px720 && !k) { k = 0.8; tag = tag || '_1280'; }   // png-720-v1 on rv-saveall's scale (1600×900 page × .8)
    rcLoadImages(holder, function () { rcPng(holder.lastChild, function (blob) { holder.remove(); if (!blob) return next(false);
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Yagobi_리캡_' + (d.club || 'club') + '_' + (o.kind === 'project' ? '프로젝트' : (d.season || '').replace('/', '-')) + (tag || '') + '_' + (idx < 9 ? '0' : '') + (idx + 1) + '.png'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); next(true); }, k); });
  }
  // rv-saveall-v1 (jacob 12-12 "하나하나 캡쳐 안 해도"): every recap page of the season picked in 기록실 › 시즌 결산, as 1280×720 PNGs
  // (FM코리아 shrinks bigger pictures), landscape, in the user's recap colours; the 이적 장부 pages included (long lists go on).
  function rvSaveAll(btn) {
    var v = $('view-review'), seasons = state.data ? rvSeasons(state.data) : [], cur = seasons.filter(function (x) { return x.id === state.rvSeason; })[0] || seasons[0];
    var S = cur && (cur.kind === 'live' ? state.data : cur.kind === 'snap' ? cur.d : null); if (!S || (v && v.rvAllBusy)) return;
    var label = btn.innerHTML, say = function (t, back) { btn.innerHTML = t; if (back) setTimeout(function () { btn.innerHTML = label; }, 6000); };
    if (!matchOnNow() && !dashRecapReady(function () { if (btn.isConnected) rvSaveAll(btn); })) return;
    if (!matchOnNow() && !window.YG.mods.xai && (S.market || {}).arrivals && S.market.arrivals.length) {
      loadMod('xai', function () { if (window.YG.mods.xai && btn.isConnected) rvSaveAll(btn); }); return;
    }
    say('준비하는 중…');
    loadMod('xbook', function () {
      var ro = rcOpts(), o = { kind: 'season', shape: 'land', theme: ro.theme || 'club', seasons: [], at: 0, off: ro.off || {} }, pages = [];
      try { pages = rcBuild(S, o); } catch (e) { pages = []; }
      if (!pages.length) return say('저장할 장이 없어요', true);
      if (v) v.rvAllBusy = true; var todo = pages.map(function (_, i) { return i; }), ok = 0, n = pages.length;
      (function run() {
        if (!todo.length) { if (v) v.rvAllBusy = false; return say(ok ? '✅ ' + ok + '장 저장 · ' + (window.__yagobiShell ? '다운로드 › "' + String(S.club || 'club').replace(/_/g, ' ') + ' ' + String(S.season || '').replace('/', '-') + ' 1280 리캡" 폴더' : '다운로드 폴더') : '저장하지 못했어요. 화면 캡처(Win+Shift+S)를 써 주세요.', true); }
        say('저장 중 ' + (n - todo.length + 1) + ' / ' + n);
        rcSave(S, o, pages, todo.shift(), function (good) { if (good) ok++; setTimeout(run, 450); }, 0.8, '_1280');
      })();
    });
  }

  function rcShow(i) {
    var v = $('view-recap'), pages = state.rcPages || [], o = rcOpts(), sc = v && v.querySelector('.rc-scale'); if (!sc || !pages.length) return;
    o.at = (i + pages.length) % pages.length; sc.innerHTML = pages[o.at]; v.querySelector('.rc-no').textContent = (o.at + 1) + ' / ' + pages.length;
    [].forEach.call(v.querySelectorAll('.rc-th'), function (b, n) { b.classList.toggle('on', n === o.at); });
    rcLoadImages(sc); rcFit();
    // trophy-engrave-v1: the first time a season's plate is seen, it is engraved line by line (viewer only; the saved PNG is the finished plate)
    try { var pg = sc.firstChild, eg = pg && pg.querySelector('.rc-eng.new'), dd = state.data; if (eg && dd && dd.seasonComplete && engFxOn()) { var ek = careerKey(dd, 'engraved'), sig0 = (dd.season || '') + '|' + [].map.call(pg.querySelectorAll('.rc-trt > b'), function (b) { return b.textContent; }).join(','); if (localStorage.getItem(ek) !== sig0) { pg.classList.add('rc-engrave'); localStorage.setItem(ek, sig0); } } } catch (e) { }
    }
    function dashRecapReady(again) {
      if (window.YG.dash && window.YG.mods.tale && window.YG.coHist) return true;
      loadMod('dash', function () { if (!matchOnNow() && window.YG.dash) window.YG.dash.ready(again); });
      return false;
  }
  // The recap section: pick what, shape and colour; the pages redraw at once, to read here or save as PNG.
  function renderRecap(d) {
    var v = $('view-recap'); if (!v) return;
    var o = rcOpts(), seasons = (d.seasonLines || []).map(function (l) { return l.season; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).sort();
    if (!o.seasons) o.seasons = seasons.slice(-3);
    o.seasons = o.seasons.filter(function (x) { return seasons.indexOf(x) >= 0; });
    if (o.kind === 'project' && seasons.length < 2) o.kind = 'season';
    var s = d.status || {}, doc = ''; try { doc = aiOn(d) && d.ai.documentary ? d.ai.documentary.title || '' : ''; } catch (e) { }
    var sig = [o.kind, o.shape, o.theme, o.px, Object.keys(o.off).filter(function (k) { return o.off[k]; }).join('+'), o.seasons.join(','), d.club, d.season, d.gameDate, s.played, s.position, !!d.seasonComplete, doc, (d.squad || []).length].join('|');
    if (v.getAttribute('data-sig') === sig && v.querySelector('.rc-scale')) { rcFit(); return; }
    v.setAttribute('data-sig', sig);
    if (!matchOnNow() && !v.dashAsk) {
      v.dashAsk = 1;
      dashRecapReady(function () { if (state.data && !matchOnNow()) { v.removeAttribute('data-sig'); renderRecap(state.data); } });
    }
    if (!matchOnNow() && !window.YG.mods.xai && !v.xaiAsk && ((d.market || {}).arrivals || []).length) {
      v.xaiAsk = 1; loadMod('xai', function () { if (window.YG.mods.xai && state.data && !matchOnNow()) { v.removeAttribute('data-sig'); renderRecap(state.data); } });
    }
    if (!window.YG.mods.xbook && !v.xbAsk) { v.xbAsk = 1; loadMod('xbook', function () { if (window.YG.mods.xbook) { v.removeAttribute('data-sig'); try { if (state.data) renderRecap(state.data); } catch (e) { } } }); }   // xbook-v1
    if (!window.YG.mods.mgrcard && !v.mgAsk) { v.mgAsk = 1; loadMod('mgrcard', function () { if (window.YG.mods.mgrcard) { v.removeAttribute('data-sig'); try { if (state.data) renderRecap(state.data); } catch (e) { } } }); }   // mgrcard-v1
    var pages = []; if (o.kind !== 'project' || o.seasons.length >= 2) { try { pages = rcBuild(d, o); } catch (er) { pages = []; } }
    state.rcPages = pages; if (o.at >= pages.length) o.at = 0;
    var seg = function (key, opts) { return '<div class="seg">' + opts.map(function (x) { return '<button type="button" class="' + (o[key] === x[0] ? 'on' : '') + '"' + (x[2] ? ' disabled title="' + x[2] + '"' : '') + ' data-rcset="' + key + ':' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>'; };
    var tw = o.shape === 'land' ? 1600 : 1080, th = o.shape === 'land' ? 900 : 1350, tk = o.shape === 'land' ? 0.11 : 0.1;
    var choices = [['cover', '표지'], ['xi', '베스트 XI'], ['squad', '선수단'], ['transfer', '영입 · 방출'], ['table', '순위표 · 대회'], ['column', '칼럼 · 성적표'], ['trophy', '트로피']];
    var selected = o.kind === 'season' ? choices.filter(function (x) { return !o.off[x[0]]; }).length + '종 선택' : o.seasons.length + '시즌 선택';
    var reopen = !!v.querySelector('details.rc-options[open]');
    v.innerHTML = '<div class="story-bar"><div><b>시즌 리캡</b><span>' + (d.seasonComplete ? '이번 시즌을 장표로 정리했어요' : '지금까지를 정리한 중간 리포트예요 · 시즌이 끝나면 최종판으로 바뀌어요') + ' · 여기서 넘겨 보거나 이미지로 저장해서 올리세요</span></div><button type="button" class="primary rc-film" data-rcfilm="1" title="장면을 자동으로 넘기며 시즌을 다시 봐요">▶ 필름으로 보기</button><button type="button" class="ghost" data-rcpost="1" title="커뮤니티 글에 맞춘 세로 4장 + 한 줄 요약 + 글 본문">📤 커뮤니티에 올리기</button><button type="button" class="ghost" data-rcsave="one"' + (pages.length ? '' : ' disabled') + '>이 장 저장</button><button type="button" class="primary" data-rcsave="all"' + (pages.length ? '' : ' disabled') + '>' + selected + ' · 전체 ' + pages.length + '장 저장</button></div>'
      + (o.kind === 'season' && capsuleKept(d) ? modPiece('capsule', 'render', [d, 'recap']) : '')
      + '<div class="card rc-ctl"><div class="rc-opt"><span>무엇을</span>' + seg('kind', [['season', d.seasonComplete ? '이번 시즌' : '지금까지 · 중간 리포트'], ['project', '여러 시즌 합산', seasons.length < 2 ? '두 시즌 이상 기록되면 열려요' : '']]) + '</div>'
      + (o.kind === 'project' ? '<div class="rc-opt"><span>어느 시즌</span><div class="rc-chk">' + seasons.map(function (sn) { return '<label><input type="checkbox" value="' + esc(sn) + '"' + (o.seasons.indexOf(sn) >= 0 ? ' checked' : '') + '> ' + esc(sn) + '</label>'; }).join('') + '</div></div>' : '')
      + (o.kind === 'season' ? '<div class="rc-opt"><span>넣을 항목</span><div class="seg rc-pick">' + choices.map(function (x) { return '<button type="button" class="' + (o.off[x[0]] ? '' : 'on') + '" data-rcpage="' + x[0] + '">' + (o.off[x[0]] ? '' : '✓ ') + x[1] + '</button>'; }).join('') + '</div></div>' : '')
      + '<p class="rc-msg" aria-live="polite"></p></div>'
      + (pages.length ? '<div class="rc-nav"><button type="button" class="ghost" data-rcstep="-1">‹ 이전</button><b class="rc-no"></b><button type="button" class="ghost" data-rcstep="1">다음 ›</button></div><div class="rc-stage"><div class="rc-scale"></div></div>'
        + '<div class="rc-ths">' + pages.map(function (pg, i) { var nm = (pg.match(/<em>([^<]*)<\/em>/) || [])[1] || ''; return '<button type="button" class="rc-th" data-rcgo="' + i + '"><span class="rc-thin" style="width:' + Math.round(tw * tk) + 'px;height:' + Math.round(th * tk) + 'px"><span style="display:block;transform:scale(' + tk + ');transform-origin:0 0;width:' + tw + 'px;height:' + th + 'px">' + pg + '</span></span><em>' + (i + 1) + ' ' + nm + '</em></button>'; }).join('') + '</div>'
        : '<div class="card"><p class="empty">' + (o.kind === 'project' ? '합산할 시즌을 두 개 이상 골라 주세요.' : '넣을 장을 하나 이상 골라 주세요. 기록이 조금 더 쌓여야 나오는 장도 있어요.') + '</p></div>')
      + '<details class="card rc-options"><summary>저장 옵션</summary><div class="rc-ctl"></div></details>';
    function optionRows() {
      return '<div class="rc-opt"><span>각인</span><div class="seg"><button type="button" class="' + (engMgrOn() ? '' : 'on') + '" data-engset="mgr:0">감독 이름 빼기</button><button type="button" class="' + (engMgrOn() ? 'on' : '') + '" data-engset="mgr:1"' + (d.manager ? '' : ' disabled title="게임에서 감독 이름을 아직 못 읽었어요"') + '>감독 이름 새기기</button></div><div class="seg"><button type="button" class="' + (engFxOn() ? 'on' : '') + '" data-engset="fx:1">새김 효과</button><button type="button" class="' + (engFxOn() ? '' : 'on') + '" data-engset="fx:0">효과 끄기</button></div></div>'
        + '<div class="rc-opt"><span>모양</span>' + seg('shape', [['land', '가로 16:9 · 발표 · 커뮤니티'], ['port', '세로 4:5 · 모바일 · 인스타']]) + '</div>' + (o.shape === 'land' ? '<div class="rc-opt"><span>저장 크기</span>' + seg('px', [['full', '1600×900 · 더 선명하게'], ['fmk', '1280×720 · FM코리아에 딱 맞게']]) + '</div>' : '') + '<div class="rc-opt"><span>색</span>' + seg('theme', [['club', '구단 색'], ['navy', 'Yagobi 남색'], ['light', '밝은 종이']]) + '</div>';
    }
    var options = v.querySelector('details.rc-options');
    options.ontoggle = function () {
      var body = options.querySelector('.rc-ctl');
      if (options.open && !body.firstChild) body.innerHTML = optionRows();
    };
    if (reopen) options.open = true;
    [].forEach.call(v.querySelectorAll('.rc-ths'), function (t) { rcLoadImages(t); });
    rcShow(o.at);
    if (v.rcBound) return; v.rcBound = true;
    var keep = function () { try { localStorage.setItem('yagobi.recap', JSON.stringify({ kind: o.kind, shape: o.shape, theme: o.theme, px: o.px, off: o.off })); } catch (e) { } };
    v.addEventListener('click', function (e) {
      var o = rcOpts(), b = e.target.closest('[data-rcset]'), dd = state.data; if (!dd) return;
      if (b) { if (b.disabled) return; var kv = b.getAttribute('data-rcset').split(':'); o[kv[0]] = kv[1]; o.at = 0; keep(); return renderRecap(dd); }
      if ((b = e.target.closest('[data-engset]'))) { if (b.disabled) return; var ev = b.getAttribute('data-engset').split(':'); try { localStorage.setItem('yagobi.engrave.' + ev[0], ev[1]); } catch (er) { } v.removeAttribute('data-sig'); return renderRecap(dd); }   // trophy-engrave-v1
      if ((b = e.target.closest('[data-rcpage]'))) { var pid = b.getAttribute('data-rcpage'); o.off[pid] = !o.off[pid]; o.at = 0; keep(); return renderRecap(dd); }
      if ((b = e.target.closest('[data-rcstep]'))) return rcShow(o.at + (+b.getAttribute('data-rcstep')));
      if ((b = e.target.closest('[data-rcgo]'))) return rcShow(+b.getAttribute('data-rcgo'));
      if (e.target.closest('[data-rcpost]')) return loadMod('recappost', function () { var m = window.YG.mods.recappost; if (m && state.data) m.open(state.data); });   // recappost-v1
      if (e.target.closest('[data-rcfilm]')) { var lmF = dd.liveMatch && dd.liveMatch.match; if (lmF && lmF.live && !lmF.done) { toast('🎬', '경기 중에는 안 켜져요', '경기가 끝나면 시즌 필름을 볼 수 있어요.', false); return; } return loadMod('film', function () { var m = window.YG.mods.film; if (m && state.data) m.open(state.data); }); } // 🎬 시즌 필름 (mod-film.js)
      if (!(b = e.target.closest('[data-rcsave]'))) return;
      var pages = state.rcPages || [], msg = v.querySelector('.rc-msg'); if (!pages.length || v.rcBusy) return;
      var todo = b.getAttribute('data-rcsave') === 'all' ? pages.map(function (_, i) { return i; }) : [o.at], ok = 0; v.rcBusy = true; if (msg) msg.textContent = '이미지를 만드는 중…';
      (function run() {
        if (!todo.length) { v.rcBusy = false; var m2 = v.querySelector('.rc-msg'); if (m2) m2.textContent = ok ? (window.__yagobiShell ? '✅ ' + ok + '장을 다운로드 폴더 안 "' + String(dd.club || 'club').replace(/_/g, ' ') + ' ' + (o.kind === 'project' ? '프로젝트' : (dd.season || '').replace('/', '-')) + ' 리캡" 폴더에 모아 저장했어요.' : '✅ ' + ok + '장을 다운로드 폴더에 저장했어요.') : '저장하지 못했어요. 화면 캡처(Win+Shift+S)를 써 주세요.'; return; }
        rcSave(dd, o, pages, todo.shift(), function (good) { if (good) ok++; setTimeout(run, 450); });
      })();
    });
    v.addEventListener('change', function (e) { if (!e.target.closest('.rc-chk')) return; var o = rcOpts(); o.seasons = [].map.call(v.querySelectorAll('.rc-chk input:checked'), function (c) { return c.value; }).sort(); o.at = 0; if (state.data) renderRecap(state.data); });
    window.addEventListener('resize', function () { try { rcFit(); } catch (e) { } });
  }

  return { renderReview, renderRecap, rcOpts, RC_CSS };
  };
})();
