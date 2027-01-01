/* GPT-93 W-1 · Match archive season review and recap pages. Bound once on demand by app.js. */
(function () {
  'use strict';
  window.YG.mods.seasonpages = function (hooks) {
  const {
    $, CARD_T, aiOn, bestXi, bxiData, bxiHtml, cardGroupOf, cardHtml, cardsAll, careerKey, cleanName, clvUniq,
    deckAll, deckBuild, deckId, deckTitle, diagNote, dkMonths, engFxOn, engMgrOn, engPlinth, esc, faceHtml,
    fjMomSeason, formLabel, goalShare, gradeInfo, gradeSignings, signOrder, growReportCard, jerseyBack, loadJson,
    loadMod, logoSrc, mcStore, md, moneyRaw, rvMoreTools, monthMvp, num, paperCard, perfAll, pitchHtml, posName, rcEngrave,
    rcFit, rcLoadImages, rcLogo, rcPng, rvGo, rvSnapKey, seasonColumnHtml, seasonGames, seasonMvpOf, seasonPicks,
    seasonSortKey, setMode, sh3, showView, signingReportCard, srKey, state, teamLogo, tfNet, tierInfo, toast,
    transferNewsHtml, wxIc, xiLayout, ymd, ysMode, ysMvp, rcSlot, formUse, mcPitchSlots
    , capsuleKept, matchOnNow, modPiece
  } = hooks;
  // ① 우승 순간 (the match each trophy was decided in), ② 시즌 도장 (rare feats), ③ 커리어 신기록 (this season among all my
  // seasons), ④ 커리어 진열장 (every career trophy in one row, this season's NEW). Only data 야고비 already has; same rules as the
  // Ctrl+F6 결산 (ReportBuilder.Glory.cs). Pure function of the snapshot (dev/checks/cases/glory_test.js).
  function rcGlory(d, games) {
    var s = d.status || {}, done = !!d.seasonComplete, nk = function (v) { return String(v || '').replace(/\s+/g, ''); }, out = { stamps: [], moments: {}, shelf: null, recs: null };
    var T = (d.table || []).filter(function (x) { return x && x.team; }), me = T.filter(function (x) { return x.mine; })[0];
    var won = [], seen = {}, add = function (nm) { var k = nk(nm); if (k && !seen[k]) { seen[k] = 1; won.push(nm); } };
    (d.trophies || []).forEach(function (t) { if ((t.seasons || []).indexOf(d.season) >= 0) add(t.name); });
    (d.cups || []).forEach(function (c) { if (c && c.winner) add(c.name); });
    if (done && s.position === 1 && d.division) add(d.division);
    var leagueWon = !!d.division && !!seen[nk(d.division)];
    // ① season over: the league game after which our points passed every other team's FINAL points (no rival timelines,
    //    so it says exactly that, not 'decided'); only when the seen league games add up to our table line (every game seen,
    //    no deduction, no split/play-off round). Mid-season: nothing.
    var lg = (games || []).filter(function (g) { return g && g.res && (g.lg === true || (g.lg == null && nk(g.comp) === nk(d.division))); });
    var gp = function (g) { return g.res === 'W' ? 3 : g.res === 'D' ? 1 : 0; };
    if (done && leagueWon && me && T.length > 2 && lg.length >= 5 && lg.length === (me.played || 0) && me.points != null
      && lg.reduce(function (a, g) { return a + gp(g); }, 0) === me.points) {
      var others = T.filter(function (x) { return !x.mine && x.points != null; }), hit = null;
      if (others.length) {
        var best = Math.max.apply(null, others.map(function (x) { return x.points; })), pts = 0;
        for (var i = 0; i < lg.length && !hit; i++) { pts += gp(lg[i]); if (pts > best) hit = [lg[i], lg.length - 1 - i]; }
      }
      if (hit) out.moments[nk(d.division)] = { head: (hit[1] > 0 ? hit[1] + '경기 남기고' : '마지막 경기에서') + ' 2위 최종 승점 돌파', g: hit[0] };
    }
    (d.cupRuns || []).forEach(function (c) {
      if (!c || !seen[nk(c.name)]) return; var gs = c.games || [], g = gs[gs.length - 1]; if (!g || !(g.res === 'W' || g.penWin || (g.aggF != null && g.aggF > g.aggA))) return;
      out.moments[nk(c.name)] = { head: g.stage || '마지막 경기', g: { date: g.date, opp: g.opp, gf: g.gf, ga: g.ga, home: g.home, pen: g.penWin ? 'W' : '' } };
    });
    // ③ this season among all my seasons (points per league game; totals only against seasons of the same length, at season end)
    var L = (d.seasonLines || []).filter(l => l && l.played >= 10), cur = L.filter(l => l.current)[0], past = L.filter(l => !l.current);
    if (cur && past.length) {
      var ppg = function (l) { return (l.points || 0) / l.played; }, rank = 1 + past.filter(function (l) { return ppg(l) > ppg(cur) + 1e-9; }).length, rows = [];
      var chk = function (label, get, low, unit) {
        var same = past.filter(function (l) { return l.played === cur.played && get(l) != null; }); if (!done || !same.length || get(cur) == null) return;
        var b = same.slice().sort(function (a, c) { return low ? get(a) - get(c) : get(c) - get(a); })[0];
        if (low ? get(cur) < get(b) : get(cur) > get(b)) rows.push({ label: label, now: get(cur) + unit, before: get(b) + unit, season: b.season });
      };
      chk('승점', function (l) { return l.points; }, false, '점'); chk('승리', function (l) { return l.won; }, false, '승'); chk('득점', function (l) { return l.gf; }, false, '골');
      chk('최소 패배', function (l) { return l.lost; }, true, '패'); chk('최소 실점', function (l) { return l.ga; }, true, '골');
      out.recs = { seasons: past.length + 1, rank: rank, ppg: ppg(cur), rows: rows, now: !done };
    }
    // ② stamps (strongest three; the title one leads)
    var played = s.played || 0, lost = s.lost == null ? -1 : s.lost, pts0 = s.points || 0, z = me && me.zone || '', st = [];
    var nT = won.length; if (nT >= 4) st.push(nT + '관왕'); else if (nT === 3) st.push('3관왕'); else if (nT === 2) st.push('2관왕'); else if (nT === 1) st.push(leagueWon ? '리그 우승' : won[0] + ' 우승');
    if (played >= 10 && lost === 0) st.push(done ? (leagueWon ? '무패 우승' : '무패 시즌') : played + '경기 무패');
    else if (played >= 15 && lost === 1) st.push(done ? '1패 시즌' : played + '경기 1패');
    if (done && /promo|up/.test(z)) st.push('승격');
    var allSeasons = {}; (d.trophies || []).forEach(function (t) { (t.seasons || []).forEach(function (x) { allSeasons[x] = 1; }); });
    if (nT && (d.seasonLines || []).length >= 2 && Object.keys(allSeasons).every(function (x) { return x === d.season; })) st.push('커리어 첫 우승');
    if (pts0 >= 100) st.push('승점 ' + pts0);
    if (out.recs && out.recs.rows.length >= 3) st.push('신기록 ' + out.recs.rows.length + '개');
    out.stamps = st.slice(0, 3);
    // ④ the career shelf: every trophy of the career, oldest first, this season's NEW (only when there is more than this season)
    var items = []; (d.trophies || []).forEach(function (t) { (t.seasons || []).forEach(function (x) { items.push({ name: t.name, season: x, isNew: x === d.season }); }); });
    won.forEach(function (nm) { if (!items.some(function (it) { return it.isNew && nk(it.name) === nk(nm); })) items.push({ name: nm, season: d.season || '', isNew: true }); });
    items.sort(function (a, b) { return String(a.season).localeCompare(String(b.season)); });
    if (items.some(it => !it.isNew)) out.shelf = { items, total: items.length, now: items.filter(it => it.isNew).length };
    out.won = won;
    return out;
  }
  // a surname as it is read, for show only: van Dijk, Mac Allister, St. Juste (hooks.lastName keeps the bare last word)
  const NM_PART = /^(?:van|von|de|der|den|del|della|di|da|do|dos|das|du|la|le|el|al|ter|ten|bin|ben|abu|san|mac|mc|st\.?)$/i;
  const lastName = n => { const w = String(cleanName(n || '')).split(' '); let i = w.length - 1; while (i > 1 && NM_PART.test(w[i - 1])) i--; return w.slice(i).join(' '); };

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
    if (c.reelRank && withPos.length) posMode = true;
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
    return esc(x.season) + (more ? ' · ' + esc(x.club || (x.kind === 'live' ? d.club : '') || '구단 모름') : '');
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
  function vaultDraw() { var v = $('view-review'); if (!v || v.hidden || !state.data) return; v.removeAttribute('data-sig'); renderReview(state.data); }
  function vaultMod() {
    var m = window.YG.mods.rvault; if (m) return m;
    if (!matchOnNow() && !vaultMod.asked) { vaultMod.asked = 1; loadMod('rvault', vaultDraw, function () { vaultMod.asked = 0; }); }
    return null;
  }
  function rvSeasons(d) {
    var out = [{ id: 'live', season: d.season || '이번 시즌', kind: 'live', pos: d.status && d.status.position }], seen = {}; seen[(d.club || '') + '|' + (d.season || '')] = 1;
    loadJson(rvSnapKey(d), []).slice().reverse().forEach(function (x) { if (x && x.id && x.d && !seen[x.id]) { seen[x.id] = 1; out.push({ id: x.id, season: x.season, club: x.club, kind: 'snap', pos: x.pos, d: x.d }); } });
    // season-vault-v1: every older season the vault keeps. Its list is read once per career, then the page is drawn again.
    //   A full recap goes before the old-style page of the same season.
    var vault = vaultMod(), kept = vault && vault.rows(d, vaultDraw);
    (kept || []).slice().reverse().forEach(function (x) { if (seen[x.id]) return; seen[x.id] = 1; out.push({ id: x.id, season: x.season, club: x.club, kind: 'vault', pos: x.pos, title: x.title, page: x.kind === 'page', twin: x.id.indexOf('~') > 0 }); });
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
  // season-deep-v1: the seven chapters are the same in every look, the eighth is the look's own page (RV_LOOKS deep, mod-seasondeep.js)
  // season-grow-v1 (jacob 12-27 "결산에 넣자는거"): then 선수 성장 in every look, in that look's colours (mod-seasongrow.js)
  // one-screen looks: the chapters are places on one map (solo = what the bar calls the first screen); a place is not in the bar, but it opens by name and has a saved picture
  function rvSoloPages(L,own) { return [{key:'home',title:own}].concat(own==='시즌 전체'?[]:{key:'all',title:'시즌 전체'},L.filter(c=>c.key!=='home').map(c=>({...c,place:1}))); }
  function RV_PAGES(d) { const L=window.YG.reviewChapters(d),k=rvLookRow(),own=matchOnNow()?'':k.solo; return matchOnNow()?L:(own?rvSoloPages(L,own):L).concat(k.deep?{key:'deep',title:k.deep}:[],{key:'grow',title:k.grow||'선수 성장'},{key:'decide',title:'결정의 전과 후'},{key:'ask',title:'올해의 질문들'}, {key:'careerrecap',title:'커리어 결산'}); }
  function bookSelect(d) {
    const seasons = rvSeasons(d);
    const sid = state.rvSeason || 'live';
    let cur = seasons.find(x => x.id === sid);
    if (!cur && sid.startsWith('past|')) cur = seasons.find(x => 'past|' + x.club + '|' + x.season === sid);
    if(!cur && sid.startsWith('past|') && window.YG.mods.chron?.yearRows) {
      const row = window.YG.mods.chron.yearRows(d).find(c=>'past|'+(c.club||'')+'|'+c.season===sid);
      if(row) {
        cur={id:sid,season:row.season,club:row.club,kind:'past',pos:row.pos,row};
        seasons.push(cur);
      }
    }
    cur = cur || seasons[0];
    if (cur.kind === 'vault') {
      const doc = window.YG.mods.rvault.open(d, cur.id, vaultDraw);
      if (doc && doc.d) cur = Object.assign({}, cur, { kind: 'snap', d: doc.d });
      else if (doc && doc.html) cur = Object.assign({}, cur, { kind: 'frozen', html: doc.html, title: doc.title });
      else cur = Object.assign({}, cur, { lost: doc === null });
    }
    const S = cur.kind === 'live' ? d : cur.kind === 'snap' ? Object.assign({_rvArchived:true},cur.d) : null;
    return {seasons,cur,S:daSource(S)};
  }
  function bookHeader(page,d,cur,S,seasons) {
    const chapters=RV_PAGES(S || d), done=window.YG.reviewFinal(S);
    const active = chapters.find(x=>x.key===page) || chapters[0];
    // A look can omit its own chapter. Match by key so later chapters never point at the wrong page.
    document.querySelectorAll('#rsubs [data-chapter]').forEach(b=>{
      const ch=chapters.find(x=>x.key===b.dataset.rv);
      if (b.hasAttribute('data-own')) b.hidden=!ch;
      if (!ch) return;
      b.querySelector('span').textContent=ch.title;
      b.classList.toggle('on', ch.key===active.key);
    });
    const label = S ? (done ? '시즌 결과' : (S._rvPending && S.status?.remaining === 0 ? '리그 결과 · ' : '지금까지 · ')+(S.gameDate || '최근 자료')+' 기준') :
      cur.kind==='past' ? '시즌별 기록 · 남은 것만' : '이전 형식 결산';
    const key = JSON.stringify({career:d.career||'',club:cur.club||d.club,season:cur.season,page:active.key,seasonId:cur.id});
    if (state.rvLastKey!==key) {
      try { localStorage.setItem('yagobi.review.last',key); state.rvLastKey=key; } catch (_) {}
    }
    const pick=seasons.map(o=>'<option value="'+esc(o.id)+'"'+(o.id===cur.id?' selected':'')+'>'+rvLabel(o,seasons,d)+(o.kind==='past'?' · 요약':o.twin?' · 다른 기록':o.kind==='frozen'||o.page?' · 보관본':'')+'</option>').join('');
    const compare=(k,t)=>'<button type="button" data-yb-compare="'+k+'" aria-pressed="'+(k===state.rvCompare)+'">'+t+'</button>';
    const menu=(name,cls,items,say)=>'<details class="'+cls+'"><summary aria-label="'+(say||name)+'">'+name+'</summary><div>'+items+'</div></details>';
    const tools=S?menu('공유/저장','da-share','<button data-yb-share>공유하기　R</button><button data-rvsaveone>이 장 저장</button><button data-rvsaveall>전부 저장</button><button data-rvsaveone data-shape="port">이 장 세로 저장</button><button data-rvsaveall data-shape="port">전부 세로 저장</button>'):'';
    const looks=S&&!matchOnNow()?'<button type="button" class="da-look" data-yb-look>모양 바꾸기</button>':'',solo=S&&active.key==='players'&&!matchOnNow()&&(S.squad||[]).some(p=>p&&p.apps>0)?'<button type="button" class="da-look da-solo" data-yb-one>한 명씩 보기</button>':'';
    // one-menu-v1 (jacob 12-24 "보기방식 없어도되는거아닌가?"): 모양 바꾸기 is the one switch for how the recap looks; the two compare screens live here
    const extra=menu('⋯','da-extra',(S?compare('standings','상세 비교 · 순위')+compare('previous','지난 시즌 대비'):'')+'<button data-yb-old>이전 리포트　0</button>'+(S?'<button data-yb-time>경기별 타임라인</button><button data-yb-edit>리캡 편집</button>':'')+
      '<button data-yb-notices>'+(state.rvNotices?'안내와 소식 접기':'안내와 소식 펼치기')+'</button>'+
      (cur.kind==='live'&&!state.noClub&&d.status?.played>=5?'<button data-rvpost>커뮤니티 글</button>':''),'더 보기');
    const title=state.daDetail?daLinks[page]:state.rvTimeline?'경기별 타임라인':state.rvCompare?(state.rvCompare==='standings'?'순위 비교':'지난 시즌 대비'):active.title;
    return '<div class="da-tools"><div class="da-heading"><strong>'+esc(title)+'</strong><b class="da-summary"></b><small>'+esc(S?(done?'시즌 종료':S._rvPending?(S.status?.remaining>0?'잔여 '+S.status.remaining+'경기 · 순위 잠정':S.status?.remaining===0&&S.status?.played>0?'리그 일정 끝 · 시즌 마감 전':'종료 확인 중'):S.gameDate||label):label)+'</small></div><select aria-label="결산 시즌" data-yb-season>'+pick+'</select>'+rvSwitch(S)+(S&&done&&!matchOnNow()?'<button type="button" class="da-look da-story" data-yb-story aria-label="스토리로 보기">스토리<span class="da-sx">로 보기</span></button>':'')+solo+(S&&!S._rvArchived&&active.key==='next'&&window.YG.reviewFinal(S)&&!matchOnNow()?'<button type="button" class="da-look" data-ybcred>엔딩 크레딧</button>':'')+looks+tools+extra+'</div>';
  }
  // rv-looks-v1 (jacob 12-23 "시즌결산도 종류 테마 고를수있게" + "첫 화면에 이미지 나오고 누르면 그걸로"): the recap has its own looks, apart from the
  // app theme. The first visit opens on a picker with one live miniature per look; after that the chosen look opens at once and
  // '모양 바꾸기' comes back here. A new look = one row in RV_LOOKS (mod = the file that draws it, needs = files it reads first) and nothing else.
  const RV_BOLD=['recapbold','YgHeavy','700 900'],RV_SHOT='.ss-all{display:none!important}article.ss{padding-top:40px!important}';
  const RV_LOOKS=[
    {id:'now',scene:['home','table','players','market','club','next'],deep:'경기 표',name:'야고비 기본',note:'한 화면에 기록을 촘촘하게 모아 봐요.',shot:'#view-review{padding:22px 24px 0!important;box-sizing:border-box}.da-pair button,.da-pager{display:none!important}.sh-port .dh-k{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));row-gap:6px!important}.sh-port .dh-k>div:nth-child(4){border-left:0;padding-left:0}.sh-port .merit-top{flex-wrap:wrap}.sh-port .merit-top>b{width:100%}.sh-port .dh-honours .dh-pod:nth-child(4){display:none}.sh-port .dh-pod b{white-space:normal!important}.sh-port .da-mvp .da-name b{max-width:none!important}.sh-port .da-squad .da-name b{font-size:.88em}'},
    {id:'clean',own:['players'],scene:['market'],deep:'올해의 골',name:'깔끔 화이트',note:'큰 글자와 넓은 여백으로, 넘겨 보는 발표처럼.',mod:'seasonclean',body:'kn-on',nav:'kn-nav',foot:'kend kn',shot:'.kspec,.kreel nav,.kn [data-yb-share],.kn .klink{display:none!important}.kreel-t{display:grid!important;grid-auto-flow:row!important;grid-template-columns:1fr 1fr!important;overflow:visible!important}.kreel article{width:auto!important;height:auto!important;grid-template-columns:1fr!important;align-content:space-between}.sh-port .dp-facts>*{white-space:normal!important;overflow:visible!important}'},
    {id:'graph',own:['players'],scene:['table'],deep:'1분씩',name:'데이터 그래픽',note:'차트마다 한 줄 결론. 리그 전체와 견줘 봐요.',mod:'seasongraph',body:'gd-on',nav:'gd-nav',foot:'gd-end',shot:'.gd-all{display:none!important}#view-review{padding-top:26px!important}'},
    {id:'note',own:['players'],scene:['next'],deep:'포메이션·교체',name:'감독 수첩',note:'손으로 적은 두 쪽. 작년 숙제도 채점해요.',mod:'seasonnote',needs:'seasondata',body:'sn-on',nav:'sn-nav',foot:'sn-end',vh:1010,font:['recappen','SnPen'],shot:'.sn-all{display:none!important}.sn{padding-top:22px!important}.sn .sn-bk{border-radius:10px;padding-top:30px}.sn::before{top:10px!important;border-radius:16px!important}.sn .sn-rm{top:46px!important}'},
    {id:'tile',own:['players'],scene:[],deep:'내 새 기록',name:'큰 숫자 타일',note:'타일 한 칸에 숫자 하나. 멀리서도 읽혀요.',mod:'seasontile',needs:['seasondata','seasonsum'],body:'st-on',nav:'ss-nav ss-tile',foot:'ss-end ss-tile',vh:1000,font:RV_BOLD,shot:RV_SHOT},
    {id:'card',own:['players'],scene:['market'],grow:'자란 선수',name:'선수 카드',note:'축구 게임처럼 선수와 기록을 카드로 모아요.',mod:'seasoncard',needs:['seasondata','seasonsum'],body:'sc-on',nav:'ss-nav ss-card',foot:'ss-end ss-card',vh:1000,font:RV_BOLD,shot:RV_SHOT},
    {id:'air',own:['players'],scene:['table'],deep:'바꾼 세 경기',name:'경기 중계',note:'보라와 초록 자막판으로, 축구 중계를 보듯이.',mod:'seasonair',needs:['seasondata','seasonsum'],body:'sa-on',nav:'ss-nav ss-air',foot:'ss-end ss-air',vh:1000,font:RV_BOLD,shot:RV_SHOT},
    {id:'studio',own:['players'],scene:['next'],deep:'자리마다',name:'스튜디오',note:'시즌 베스트 11이 경기장 위에 서요.',mod:'seasonstudio',needs:['seasondata','seasonsum'],body:'su-on',nav:'ss-nav ss-studio',foot:'ss-end ss-studio',vh:1000,font:RV_BOLD,shot:RV_SHOT},
    {id:'rise',own:['players'],scene:[],name:'선수 성장',note:'누가 얼마나 자랐는지, 장마다 성장을 곁들여요.',mod:'seasonrise',needs:['seasondata','seasonsum','seasongrow'],body:'sr-on',nav:'ss-nav ss-rise',foot:'ss-end ss-rise',vh:1000,font:RV_BOLD,shot:RV_SHOT},
    // look-story3-v1 (jacob 01-02 "셋다 더 다듬고 업글시키고"): three looks that tell the season as something people already know how to read. own = the chapter opens on the look's own page, not on the page every look shares
    {id:'wiki',own:['players','honours'],scene:[],deep:'역사와 토론',name:'위키 문서',note:'내 시즌이 위키 문서 한 편이 돼요. 직접 한마디도 적어요.',mod:'seasonwiki',needs:['seasondata','seasonsum','seasondeep','seasonplus'],body:'wk-on',nav:'ss-nav ss-wiki',foot:'ss-end ss-wiki',vh:1000,font:RV_BOLD,shot:RV_SHOT},
    {id:'series',own:['players'],scene:[],deep:'회차 목록',name:'시즌 시리즈',note:'달마다 한 부, 경기마다 한 회. 드라마처럼 골라 봐요.',mod:'seasonseries',needs:['seasondata','seasonsum','seasondeep','seasonplus'],body:'sv-on',nav:'ss-nav ss-series',foot:'ss-end ss-series',vh:1000,font:RV_BOLD,shot:RV_SHOT},
    {id:'night',own:['players'],scene:[],deep:'빛난 밤',name:'유럽의 밤',note:'큰 경기 날 밤처럼, 별빛과 공 안에 시즌을 담아요.',mod:'seasonnight',needs:['seasondata','seasonsum','seasondeep','seasonplus'],body:'eu-on',nav:'ss-nav ss-night',foot:'ss-end ss-night',vh:1000,font:RV_BOLD,shot:RV_SHOT},
    // jacob 01-02 "파동괜찮아보이는데 한벙 만들어바서보여줘"
    {id:'wave',own:['players'],scene:[],deep:'골의 파동',name:'빛의 파동',note:'빛이 물결치는 가운데에 시즌이 떠요. 달마다 넣은 골도 빛으로 이어요.',mod:'seasonwave',needs:['seasondata','seasonsum','seasondeep','seasonplus'],body:'wv-on',nav:'ss-nav ss-wave',foot:'ss-end ss-wave',vh:1000,font:RV_BOLD,shot:RV_SHOT},
    // season-zoom-v1 (jacob 01-02 "구조부터 모든걸" + "ㅇㅋ ㄱㄱ 우선 만들어바"): three looks with no chapters at all. solo = one screen that fills the window; only the pages every look shares stay beside it
    {id:'zoom',dot:'#1b4fd8 #ffd23f',solo:'시즌 전체',scene:[],name:'확대해서 들어가기',note:'시즌 전체가 한 장이에요. 누르거나 휠을 굴리면 가까이 들어가요.',mod:'seasonzoom',needs:['seasondata','seasonsum','seasondeep','seasonplus'],body:'zm-on',nav:'ss-nav ss-zoom',foot:'ss-end ss-zoom',vh:1000,font:RV_BOLD},
    {id:'half',dot:'#1b6b4a #ffd23f',solo:'해 보기',scene:[],name:'몇 명이면 될까',note:'선수를 누르면 그 선수의 골이 골대에 쌓여요.',mod:'seasonhalf',needs:['seasondata','seasonsum','seasondeep','seasonplus','seasonzoom'],body:'hf-on',nav:'ss-nav ss-half',foot:'ss-end ss-half',vh:1000,font:RV_BOLD},
    {id:'guess',dot:'#5b2bd9 #ff6a4d',solo:'해 보기',scene:[],name:'먼저 맞혀 보기',note:'시즌이 어땠는지 먼저 맞혀 보고, 진짜 기록과 견줘요.',mod:'seasonguess',needs:['seasondata','seasonsum','seasondeep','seasonplus','seasonzoom'],body:'gs-on',nav:'ss-nav ss-guess',foot:'ss-end ss-guess',vh:1000,font:RV_BOLD}];
  // look-nine-v1 (jacob 01-02 "9개로 줄이기"): looks that were alike are one look now, and the other ways to draw it are a switch in the bar (rvSwitch).
  // Every way keeps its own row above, its own file and its own id, so a look chosen before still opens. jacob 06:15 "합치면 너무 아이덴티티가 없어지나?": nothing of a look is blended, it keeps its colours, chapters and name. The first of `of` is the picture in the picker until another is pointed at
  const RV_GROUPS=[
    {name:'야고비 기본',note:'한 화면에 촘촘하게 모아 보거나, 큰 글자로 넓게 봐요.',of:['now','clean']},
    {name:'데이터 그래픽',note:'차트마다 한 줄 결론. 같은 시즌을 빛의 물결로도 봐요.',of:['graph','wave']},
    {name:'선수 카드',note:'선수와 기록을 카드로 모아요. 얼마나 자랐는지도 봐요.',of:['card','rise']},
    {name:'경기 중계',note:'축구 중계를 보듯이. 큰 경기 밤과 베스트 11도 있어요.',of:['air','night','studio']},
    {name:'확대해서 들어가기',note:'시즌 전체가 한 장이에요. 누르거나 휠을 굴려 들어가요.',of:['zoom','tile']},
    {name:'해 보는 결산',note:'선수를 골라 골을 쌓아 보고, 기록을 먼저 맞혀 봐요.',of:['half','guess']},
    {name:'감독 수첩',of:['note']},{name:'위키 문서',of:['wiki']},{name:'시즌 시리즈',of:['series']}];
  const rvGroup=id=>RV_GROUPS.find(g=>g.of.includes(id))||RV_GROUPS[0];
  function rvSwitch(S){const id=rvLookNow(),L=rvGroup(id).of;rvToneCss();return !S||matchOnNow()||L.length<2?'':'<div class="da-sw" role="group" aria-label="'+rvGroup(id).name+'">'+L.map(x=>'<button type="button" data-look="'+x+'" aria-pressed="'+(x===id)+'">'+rvName(x)+'</button>').join('')+'</div>';}
  const rvName=id=>RV_LOOKS.find(l=>l.id===id).name;
  // a look's own ground and accent, so that it is known by its colours before it is read
  function rvDot(id){const l=RV_LOOKS.find(l=>l.id===id),t=(RV_TONE[l.body]||'#14161b . . . . . #f2c14e').split(' '),c=l.dot?l.dot.split(' '):[t[0],t[6]];return '<i style="background:linear-gradient(135deg,'+c[0]+' 50%,'+c[1]+' 50%)"></i>';}
  const RV_DEEP={id:'deep',mod:'seasondeep',needs:['seasondata','seasonsum']},RV_GROW={id:'grow',mod:'seasongrow',needs:['seasondata','seasonsum']},
    RV_DECIDE={id:'decide',mod:'seasondecide',needs:['seasondata','seasonsum','recq','decide']},
    RV_ASK={id:'ask',mod:'seasonask',needs:['seasondata','seasonsum','recq','oneq']},
    RV_CAREER={id:'careerrecap',mod:'careerrecap',needs:['wiki','chron']},
    rvOwn=p=>p==='careerrecap'?RV_CAREER:p==='deep'?RV_DEEP:p==='grow'?RV_GROW:p==='decide'?RV_DECIDE:p==='ask'?RV_ASK:null;
  // award-show-v1: a finished season opens 수상·기록 with the ceremony, the same in every look; the look's own list of awards is its last tab (기록)
  const RV_AWARD={id:'award',mod:'awards',needs:['seasondata','seasonsum','seasongrow','seasondeep','awardart']},rvAw=(S,page)=>page==='honours'&&!rvLookRow().solo&&!!S&&!matchOnNow()&&!rvPicking()&&!!window.YG.awards&&!!window.YG.reviewFinal(S)&&aoList(S).length>2,rvAwOn=(S,page)=>rvAw(S,page)&&!/^(rec|mgr)$/.test(rvTab('awTab',page));
  // season-fun-v1: a finished season opens 선수 기록 with 올해의 팀 and 티어표, and 수상·기록 has 감독 카드 among its tabs (mod-seasonfun.js). '' = not here
  const RV_FUN={id:'fun',mod:'seasonfun',needs:['seasondata','seasonsum','seasongrow','seasondeep','mgrcard']},rvFnAt=(S,page)=>!S||rvLookRow().solo||page!=='players'&&(page!=='honours'||state.awTab!=='mgr')||state.fnBad||matchOnNow()||rvPicking()||!window.YG.reviewFinal(S)?'':page==='players'?'team':'mgr';
  const rvTab=(k,page)=>state[k]||((rvLookRow().own||[]).includes(page)?'rec':'');
  const rvFnOn=(S,page)=>{const k=rvFnAt(S,page);return k==='mgr'||k==='team'&&rvTab('fnTab',page)!=='rec';};
  const rvLookKits={};let rvLookS;
  function rvLookSaved(){try{return RV_LOOKS.find(l=>l.id===localStorage.getItem('yagobi.rc.look'))?.id||'';}catch(_){return state.rvLook||'now';}}
  function rvLookNow(){return matchOnNow()?'now':state.rvLook||rvLookSaved()||'now';}
  function rvPicking(){return !matchOnNow()&&(!!state.rvPick||!state.rvLook&&!rvLookSaved());}
  function rvLookSet(v,id){
    state.rvLook=id;state.rvPick=false;try{localStorage.setItem('yagobi.rc.look',id);}catch(_){}
    v.removeAttribute('data-sig');renderReview(state.data);window.scrollTo(0,0);
  }
  const rvLookRow=()=>RV_LOOKS.find(l=>l.id===rvLookNow())||RV_LOOKS[0];
  function rvLookLoad(v,page,show){   // the picker needs every look (and the 깔끔 file for its own dressing), a chosen look only its own file
    const again=()=>{v.removeAttribute('data-sig');if(state.mode==='report'&&v.isConnected)renderReview(state.data);};   // a read that ends while another room is open is drawn at the next opening
    const own=!rvPicking()&&(show===2?RV_FUN:show?RV_AWARD:rvOwn(page));
    for(const l of own?RV_LOOKS.concat(own):RV_LOOKS){
      if(!l.mod||l.gone||rvLookKits[l.id]||l!==own&&(rvPicking()?l.id!=='clean'&&rvGroup(l.id).of[0]!==l.id:l.id!==rvLookNow()))continue;
      const miss=[].concat(l.needs||[],l.mod).find(m=>!window.YG.mods[m]);
      if(miss){
        // a missing or broken file must never leave the recap empty: the picker goes on without that look, the look itself falls back to the ordinary one for this visit
        loadMod(miss,again,()=>{if(l===RV_AWARD){state.awBad=true;}else if(l===RV_FUN){state.fnBad=true;}else if(l===own){state.rvPage='home';toast('📖','화면을 불러오지 못했어요.','야고비를 다시 켠 뒤에 한 번 더 눌러 주세요.');}else if(!rvPicking()||l.id==='clean'){state.rvLook='now';state.rvPick=false;}else l.gone=true;again();});
        return false;
      }
      rvLookKit(l,again,l);
    }
    return true;
  }
  function rvLookNeed(l,done){   // one look's files, for its preview
    if(!l||!l.mod||rvLookKits[l.id])return done();
    const miss=[].concat(l.needs||[],l.mod).find(m=>!window.YG.mods[m]);if(miss)return loadMod(miss,()=>rvLookNeed(l,done),()=>{});
    rvLookKit(l,()=>{const v=document.getElementById('view-review');if(state.mode==='report'&&v){v.removeAttribute('data-sig');renderReview(state.data);}});done();
  }
  function rvLookKit(l,again,own){
    rvLookKits[l.id]=window.YG.mods[l.mod](rvKitTools(again));
    const css=document.createElement('style');css.id='rvLookCss-'+l.id;css.textContent=rvLookKits[l.id].css;document.head.insertBefore(css,own===RV_FUN&&document.querySelector('[id^=rvLookCss-]')||null);   // the shared rules in it must not come after another page's own
  }
  // mvp-clip-v1: the film before the season MVP (mod-mvpclip.js), loaded on the press. A slow disk or a broken file opens the stage at once.
  function rvFilm(S,p,done){
    if(matchOnNow()){done();return;}
    let over=false;const end=()=>{if(!over){over=true;done();}},late=setTimeout(end,2500);
    rvFilmKit(S).then(k=>k&&k.film(S,p).then(P=>{clearTimeout(late);if(over)return;if(!P||matchOnNow()){end();return;}k.show(P,end);})).catch(end);
  }
  let rvFilmMod;
  function rvFilmKit(S){
    return ['seasondata','seasonsum','seasondeep','goalclip','clip642','mvpclip'].reduce((q,m)=>q.then(()=>window.YG.mods[m]||new Promise((ok,no)=>loadMod(m,ok,()=>m==='clip642'||m==='goalclip'?ok():no(m)))),Promise.resolve())
      .then(()=>{rvLookS=S;return rvFilmMod=rvFilmMod||window.YG.mods.mvpclip(rvKitTools(()=>{}));});
  }
  // season-fun-v1: the finished season for the recap inside FM: the film of the MVP, the goals two men made together, the earlier manager scores, the moved tier cards
  let rvFmMod;
  function rvForFm(S){
    const was=rvLookS;return rvFilmKit(S).then(k=>{if(was)rvLookS=was;return k;}).then(k=>['seasongrow','mgrcard','seasonfun'].reduce((q,m)=>q.then(()=>window.YG.mods[m]||new Promise((ok,no)=>loadMod(m,ok,()=>no(m)))),Promise.resolve()).then(()=>{
      rvFmMod=rvFmMod||window.YG.mods.seasonfun(rvKitTools(()=>{}));const L=aoList(S),r=L.length>2&&L.find(x=>x.k==='mvp'),out=Object.assign({club:S.club,season:S.season||'',seen:window.YG.awards.seen(S).includes('mvp')?1:0},rvFmMod.forFm(S));
      return r?k.film(S,r.p).then(P=>{if(P)out.film=P;return out;}):out;
    })).then(out=>storyKit(S).then(k=>{const V=k.forFm(S);if(V)out.story=V;return out;},()=>out).finally(()=>{if(was)rvLookS=was;}));
  }
  // big-pic-v1 (jacob 12-27 '1~5번 다 넣기'): pictures of the ceremony and of a title, a promotion or a relegation. The page names its pictures here;
  // each is a file of its own (v6-art-<name>.css, dev/art) read when that page is first drawn. With 설정 › 배경 그림 off nothing is read and the page looks as before.
  function rvPic(...names){
    try{if(localStorage.getItem('yagobi.art')==='off')return '';}catch(_){}
    const go=()=>names.forEach(n=>window.YG.art?.pic(n)); if(window.YG.art)go();else loadMod('art',go);
    return ' data-mga="'+names.join(' ')+'"';
  }
  function rvKitTools(again){
    const H={esc,money:(S,v)=>moneyRaw(S,v),N:daNum,league:daLeague,run:daRun,person:p=>daPerson(rvLookS,p),posKo:daPos,cleanName,lastName,bestXi,xiLayout,shapeOf:rvShape,formUse,formLabel,posName,placesOf:mcPitchSlots,seasonGames,board:bdShort,merit:meritCurrent,matches:S=>S._rvArchived||S.club===state.data?.club?mcStore(S).list:[],final:window.YG.reviewFinal,fate:seasonFate,pic:rvPic,state,
    note:(S,p)=>window.YG.xiNoteInfo?.(S,p),homework:S=>seasonHomework(S),marks:S=>seasonMarks(S),months:(S,iso)=>dkMonths(S,iso),load:loadMod,toast,thermo:S=>loadJson(careerKey(S,'thermo'),null)||[],
      redraw:again,goalShare,raced:S=>state.rvPage==='table'&&(state.rvRacedSaid=rvRaced(S)),reading:on=>{state.rvReading=on;if(!on)document.querySelector('.rv-read')?.remove();},askNotes:()=>{if(!window.YG.mods.xinote&&!matchOnNow())loadMod('xinote',again);}};
    H.career={
      seasons:()=>rvSeasons(state.data),
      save:(model,html,css)=>{
        if(matchOnNow()||state.rvSaving)return;
        state.rvSaving=true;
        const end=ok=>{state.rvSaving=false;rvSaid(ok?'자랑 카드를 저장했어요':'카드를 저장하지 못했어요',ok?'다운로드 폴더에서 볼 수 있어요.':'잠시 뒤에 다시 눌러 주세요.',ok&&window.__yagobiRcOpen);};
        withShot(()=>{try{
          const canvas=shotKit.card(html,css,540,675,2,model.title);
          rcSave({club:model.club,season:'커리어'}, {kind:'season',shape:'port'},[canvas],0,end,1,' 자랑 카드');
        }catch(e){end(false);}},()=>end(false));
      }
    };
    H.award={list:aoList,shut:aoShut,open:(S,k)=>window.YG.awards.open(S,k),say:r=>{let h=0;for(const c of r.k+(rvLookS?.season||'')+r.p.name)h=(h*31+c.charCodeAt(0))%9973;return AO_SAY[r.k][h%4];},film:rvFilm};
    H.fun={merit:S=>meritCurrent(state.data)&&S&&!S._rvArchived?meritCurrent(S):null,subjects:S=>window.YG.mods.mgrcard?.subjects(S),load:(S,k)=>loadJson(careerKey(S,k),{})||{},save:(S,k,v)=>window.YG_MG().saveJson(careerKey(S,k),v),key:seasonSortKey,seg:(S,on)=>rvLookKits.award?.seg?.(S,on)||'',
      season:(s,club)=>{const L=rvSeasons(state.data).filter(x=>x.season===s&&(!x.club||rvClubKey(x.club)===rvClubKey(club)));return (L.find(x=>x.kind==='live'||x.kind==='snap'||x.kind==='vault')||{}).id||'';}};
    H.deep={gom:S=>{const M=loadJson(careerKey(S,'gomonth'),{})||{},y=+String(S.season||'').slice(0,4),two=/\//.test(S.season||''),L=Object.keys(M).filter(m=>{const a=+m.slice(0,4),b=+m.slice(5,7);return (two&&b<7?a-1:a)===y;}).map(m=>(M[m]||[])[0]).filter(Boolean);return L.length>1?L.sort((a,b)=>b.pts-a.pts)[0]:null;},photos:S=>window.YG.goalPhos?.(S)||[],pledge:S=>{const k='pledge',s=loadJson(careerKey(S,k),{})||{},P=window.YG.pledge;return {hist:(s.hist||[]).find(h=>h.season===S.season&&h.club===S.club),cur:s.cur&&s.cur.season===S.season&&s.cur.club===S.club?s.cur:null,name:x=>{const p=P?.def?.(x.id);try{return p?p.label?p.label(S):p.name(p.dec?(+x.n).toFixed(1):x.n):'';}catch(_){return '';}},now:x=>{try{return S._rvArchived?null:P?.prog?.(x);}catch(_){return null;}}};},
      grow:S=>{const G=window.YG_MG?.();return G?{store:loadJson(careerKey(S,'sgrow.'+(S.club||'')),null)||{p:{}},ko:G.attrKo,diff:G.sgDiff}:null;}};
    // the switch on the 선수 성장 chapter is the app's one CA switch: off at first, and turning it on also starts the reading (settings > CA/PA 보기)
    H.capa={on:()=>window.YG.capaView?.()>0||!!state.capaAsk,wait:()=>state.capaAsk&&!(state.data?.capaMode>0),set:v=>{const go=()=>{window.YG.capaSet?.(v?'1':'0');again();};if(!v){state.capaAsk=0;go();return;}
      if(state.data?.capaMode>0){go();return;}state.capaAsk=1;fetch('/api/capa?mode=ca',{method:'POST'}).then(r=>r.json()).then(j=>{if(j.mode==='off')throw 0;go();toast('🔍','CA를 읽기 시작했어요','몇 초 뒤부터 나와요. 다른 표에도 같이 보이고, 설정에서 완전히 끌 수 있어요.');}).catch(()=>{state.capaAsk=0;again();toast('🔍','CA를 켜지 못했어요','야고비를 다시 켠 뒤에 한 번 더 눌러 주세요.');});}};
    if(window.YG.mods.seasondata)H.data=window.YG.mods.seasondata(H);
    if(window.YG.mods.seasonsum)H.sum=window.YG.mods.seasonsum(H);
    if(H.sum&&window.YG.mods.seasongrow)H.grow=window.YG.mods.seasongrow(H);
    if(H.sum&&window.YG.mods.seasondeep)H.deeper=window.YG.mods.seasondeep(H);
    return H;
  }
  // season-one-v1: '한 명씩 보기' on the players' chapter, one player's season on one screen (mod-seasonone.js, loaded on the first press)
  function openSeasonOne(b){
    const {S}=bookSelect(state.data);if(!S||matchOnNow())return;
    const miss=['seasondata','seasonone'].find(m=>!window.YG.mods[m]);
    if(miss){b.disabled=true;loadMod(miss,()=>{b.disabled=false;openSeasonOne(b);},()=>{b.disabled=false;if(!(window.YG&&window.YG.selfReopen&&window.YG.selfReopen()))toast('📖','화면을 불러오지 못했어요.','야고비를 다시 켠 뒤에 한 번 더 눌러 주세요.');});return;}
    rvLookS=S;openSeasonOne.kit=openSeasonOne.kit||window.YG.mods.seasonone(rvKitTools(()=>openSeasonOne.kit?.redraw()));
    openSeasonOne.kit.open(S,rvLookNow());
  }
  // season-story-v1 (jacob 12-28 "단추하나"): the season as ten upright cards over the recap, in every look (mod-seasonstory.js, loaded on the first press).
  // The same from the window that opens when a season ends (app.js): closed, it leaves the recap that was behind it.
  function storyKit(S){
    return ['seasondata','seasonsum','seasondeep','seasonturn','seasonstory','recapbold'].reduce((q,m)=>q.then(()=>window.YG.mods[m]||new Promise((ok,no)=>loadMod(m,ok,()=>m==='recapbold'?ok():no(m)))),Promise.resolve()).then(()=>{
      rvLookS=S;if(!rvLookKits.story){rvLookKits.story=window.YG.mods.seasonstory(rvKitTools(()=>{}));const css=document.createElement('style');css.id='rvLookCss-story';css.textContent=rvLookKits.story.css;document.head.appendChild(css);}return rvLookKits.story;});
  }
  const webStoryModules=['realhist','recq','onematch'];
  webStoryModules.push('clubgoal','goalart');
  function storyOpen(S,ready){
    if(!S||matchOnNow()||!window.YG.reviewFinal(S)){ready?.();return;}
    const bad=()=>{ready?.();if(!(window.YG&&window.YG.selfReopen&&window.YG.selfReopen()))toast('📖','스토리를 열지 못했어요','야고비를 다시 켠 뒤에 한 번 더 눌러 주세요.');};
    const pending=webStoryModules.filter(n=>!window.YG.mods[n]);
    if(storyOpen.prepared)pending.length=0;
    if(pending.length && !storyOpen.waiting && S && window.YG.reviewFinal(S) && !matchOnNow()) {
      storyOpen.waiting=true;
      Promise.all(pending.map(n=>new Promise(ok=>loadMod(n,ok,ok)))).then(()=>{try{storyOpen(S,ready);}finally{storyOpen.waiting=false;}});return;
    }
    if(window.YG.mods.goalart && !storyOpen.prepared && !matchOnNow()) {
      storyOpen.prepared=true;
      Promise.resolve(window.YG.mods.goalart.hydrate(S)).catch(()=>{}).then(()=>{try{storyOpen(S,ready);}finally{storyOpen.prepared=false;}});return;
    }
    storyKit(S).then(k=>{
      ready?.();const go=(page,tab)=>{document.querySelector('.sr-ov .tw-x')?.click();state.turn=state.turn||{};if(page==='table'||page==='club')state.turn[page]=tab?1:0;let to=page;if(tab&&page==='table'&&rvLookNow()==='air')to='deep';if(state.mode!=='report')setMode('report',true);state.daDetail=false;state.rvCompare='';rvGo(to);};
      if(!k.open(S,{go,stop:matchOnNow,save:(V,tell)=>storySave(S,k,V,tell)}))toast('📖','이 시즌은 스토리로 볼 기록이 모자라요','결산에서는 그대로 볼 수 있어요.');
    }).catch(e=>{diagNote('story '+e);bad();});
  }
  function storySave(S,k,V,tell){   // every card as a picture of 1080 × 1920
    const n=V.cards.length;let j=0,good=0;
    const next=()=>{
      if(j>=n||matchOnNow()){tell(n,good,true);if(good&&window.__yagobiRcOpen)rvSaid(good+'장 저장했어요','다운로드 폴더에 있어요.',true);return;}
      tell(j+1);const i=j++,pages=[];pages[i]=shotKit.card(k.card(V,i,{still:1}),k.css,540,960,2,[S.club,S.season,'스토리',i+1].join(' '));
      try{rcSave(S,{kind:'season',shape:'port'},pages,i,ok=>{if(ok)good++;setTimeout(next,250);},1,' 스토리');}catch(e){diagNote('story save '+e);setTimeout(next,0);}
    };
    if(shotKit)next();else withShot(next,()=>tell(n,0,true));
  }
  // season-scene-v1: six chapters of a finished season open with one picture (mod-seasonscene.js); RV_LOOKS scene = the chapters a look has it on.
  // What the chapter showed before is not drawn until '원래 기록 펼치기' is pressed. null = no picture here, 'wait' = its file is still coming.
  const rvSceneAt=(S,page)=>!!S&&rvLookKits.scene!==0&&!matchOnNow()&&!rvPicking()&&(rvLookRow().scene||[]).includes(page)&&!!window.YG.reviewFinal(S);
  function rvSceneKit(v,id,needs,make){   // true, or false while a file of it is still coming (the page is drawn again then); a broken file = the page without it for this visit
    if(rvLookKits[id])return true;
    const again=()=>{if(state.mode==='report'&&v.isConnected){v.removeAttribute('data-sig');renderReview(state.data);}},miss=needs.find(m=>!window.YG.mods[m]);
    if(miss){loadMod(miss,again,()=>{rvLookKits[id]=0;again();});return false;}
    rvLookKits[id]=make(rvKitTools(again));
    const css=document.createElement('style');css.id='rvLookCss-'+id;css.textContent=rvLookKits[id].css;document.head.appendChild(css);return true;
  }
  const rvSceneMake=v=>rvSceneKit(v,'scene',['seasondata','seasonsum','seasonscene'],H=>window.YG.mods.seasonscene(H));
  function rvScene(v,S,page){
    if(!rvSceneAt(S,page))return null;if(!rvSceneMake(v))return 'wait';
    rvLookS=S;return rvLookKits.scene.draw(S,page,rvLookNow());
  }
  // season-turn-v1 (jacob 12-28 "여섯 가지 전부"): 시즌을 바꾼 세 경기 beside 순위·대회 and 올해의 한마디 beside 팬·구단·신문 (mod-seasonturn.js), from two buttons above the chapter.
  // 경기 중계 has the three matches as a page of its own. null = no buttons, 'wait' = a file is coming, else { strip, html }: html '' while the chapter itself is on
  const rvTurnAt=(S,page)=>!!S&&!rvLookRow().solo&&rvLookKits.turn!==0&&rvLookKits.scene!==0&&!matchOnNow()&&!rvPicking()&&!!window.YG.reviewFinal(S)&&(page==='table'?rvLookNow()!=='air'&&(S.fixtures||[]).filter(g=>g&&g.l&&g.r).length>9:page==='club'&&(loadJson(careerKey(S,'fanlines'),{})?.list||[]).some(o=>o&&o.sea===S.season&&o.c===S.club));
  function rvTurn(v,S,page){
    if(!rvTurnAt(S,page))return null;
    if(!rvSceneMake(v)||!rvSceneKit(v,'turn',['seasondeep','seasonturn'],H=>window.YG.mods.seasonturn(H,rvLookKits.scene)))return rvLookKits.scene===0||rvLookKits.turn===0?null:'wait';
    rvLookS=S;const K=rvLookKits.turn;if(!K.can(S,page))return null;
    const on=!!(state.turn||{})[page],html=on&&K.draw(S,page,rvLookNow())||'';return {strip:K.strip(page,!!html,rvLookNow()),html};
  }
  const rvFoldSay={players:'부상으로 잃은 날, 이 선수가 뛰면, 선수 전체 표가 들어 있어요',home:'골이 나온 길, 시즌 흐름, 대회별 기록이 들어 있어요',table:'리그에서 우리는 몇 등, 순위표, 컵 대회가 들어 있어요',market:'한 해 살림, 영입과 방출, 주급이 들어 있어요'};
  const rvSceneFold=page=>'<button type="button" class="scn-fold l-'+rvLookNow()+'" aria-expanded="false"><b>원래 기록 펼치기</b><small>'+(rvFoldSay[page]||'이 장에 있던 기록이 그대로 들어 있어요')+'</small></button>';
  function rvSceneRun(v,S,page,html,after){   // html() = the chapter as it was, put in right behind the button
    rvLookKits.scene.run(v,S,page,rvLookNow());
    const b=v.querySelector('.scn-fold'),open=state.scnOpen=state.scnOpen||{};let el=null;
    const set=on=>{open[page]=on;b.setAttribute('aria-expanded',on);b.firstChild.textContent=on?'원래 기록 접기':'원래 기록 펼치기';
      if(on&&!el){const t=document.createElement('template');t.innerHTML=html();el=t.content.firstElementChild;b.after(el);reviewImages(el);after();}
      if(el)el.style.display=on?'':'none';};
    b.addEventListener('click',()=>set(!open[page]));if(open[page])set(true);
  }
  // recap-more-v1: the added records (mod-recapmore.js) stand after the chapter's own panels, in every look. The file comes with the first chapter that has them.
  // Turning a page costs nothing more: what is in them is put in just before they are scrolled to or unfolded. The saved picture gets them whole,
  // and so does 감독 수첩, which measures its panels to fill a page.
  // An extra panel belongs to its original chapter. It stands outside '원래 기록 펼치기', so a folded chapter still shows it.
  // [chapter, module, the module it reads]. Every one has html(S). The saved picture puts them in with the same dress (mod-recapshot.js).
  const rvExtraList=[['table','onematch','recq'],['table','realhist'],['table','receipt'],['table','bigwin'],['players','goalart','clubgoal'],['players','clubgoal'],['players','posfight','recq'],['club','fcawards'],['club','fcwords','clubgoal']];
  // The usual look paints some chapters dark even in a light theme: there the app's dark ink would vanish.
  function rvNightDress(el){
    // The squad chapter is always dark. On later visits its extras can arrive
    // before the transition out of a light chapter has even started.
    if(el?.ownerDocument.body.classList.contains('sg-any'))return ['#17191b','#f5f5f7'];
    const lum=s=>{const m=String(s).match(/[\d.]+/g);return m&&(m[3]==null||+m[3]>.6)?(+m[0]*3+ +m[1]*6+ +m[2])/10:null;};
    let bg=null;for(let q=el&&el.parentElement;q&&bg==null;q=q.parentElement)bg=lum(getComputedStyle(q).backgroundColor);
    return bg!=null&&bg<70&&lum(getComputedStyle(el).color)<110?['#17191b','#f5f5f7']:null;
  }
  // The other looks have no panel of their own here, and the app's text colour is not theirs.
  function rvDress(L,id){
    const c={clean:['#fff','#1d1d1f'],note:['#fbf6ea','#2b2620'],tile:['#fff','#1d1d1f'],rise:['#fff','#171a21'],card:['#17191b','#f5f5f7'],air:['#4a1352','#fff'],studio:['#10233f','#fff'],graph:['#221426','#fff'],wiki:['#fff','#212529'],series:['#19191f','#fff'],night:['#101c63','#fff'],wave:['#18142f','#fff'],zoom:['#1d2026','#fff'],half:['#1d2026','#fff'],guess:['#1d2026','#fff']}[id]||rvNightDress(L[0]);
    if(c)for(const e of L){e.style.cssText+=';background:'+c[0]+';color:'+c[1]+';border-radius:16px;overflow:hidden;box-shadow:0 0 0 1px #8a8f9a38;padding:'+(e.querySelector('header')?'16px 10px 6px':'16px 22px')+';';
      e.querySelectorAll('header').forEach(h=>h.style.cssText='padding:0 20px 8px;font-size:15px;color:inherit');}
  }
  window.YG.rvDress=rvDress;
  // recap-tone-v1: the panels every look shares (시즌 지문, 커리어 결산, the extra boxes, 결정, 질문) wear the look's own colours.
  // ground, card, ink, quiet ink, line, soft card, accent, ink on the accent, fingerprint win / draw / loss
  const RV_TONE={'kn-on':'#fff #f5f5f7 #1d1d1f #626267 #d8d8dd #fff #c03d08 #fff #d9480f #8e8e96 #3f3f46','gd-on':'#150d1f #21142f #fff #b9aecb #4a3a5a #2e1e40 #ff4f64 #150d1f #ff4f64 #c9bfdb #8a76a8',
    'sn-on':'#f6f0dd #fffdf5 #23262b #5c5e58 #ddd5bd #f3e9cf #1d3fae #fff #1d3fae #958d72 #c3262e','st-on':'#f5f5f7 #fff #1d1d1f #66666b #d2d2d7 #f0f0f3 #0066cc #fff #0071e3 #8e8e93 #e0531f',
    'sc-on':'#0c0e10 #15181b #fff #c3c9ce #2c3338 #1f2427 #19f07c #06130c #19f07c #aab3b9 #ff7f86','sa-on':'#37003c #4a1750 #fff #e3c9e7 #7a3a82 #5a1762 #00ff85 #37003c #00ff85 #d9bfdd #ff7fa9',
    'su-on':'#071326 #0e2142 #fff #b4c6e6 #24406f #16305c #ffd05a #0b1a33 #ffd05a #9dc0ff #ff8b86','wk-on':'#f5f5f5 #fff #212529 #5f666d #ccc #f1f3f5 #0b7a6c #fff #0b7a6c #8b959e #c0392b','sv-on':'#0c0c0f #19191f #fff #b9b9c1 #34343d #2a2a32 #ff4757 #fff #ff4757 #b9b9c1 #6c6c78','wv-on':'#080617 #18142f #fff #c9c3e4 #3b3560 #221c42 #a98cff #140d2c #6fe6ff #9386d8 #ff8dbb','zm-on':'#111317 #1d2026 #fff #c3c8d2 #3a3f4a #2c3039 #ffd23f #1b1500 #ffd23f #aab3c5 #ff8d75','hf-on':'#111317 #1d2026 #fff #c3c8d2 #3a3f4a #2c3039 #ffd23f #1b1500 #ffd23f #aab3c5 #ff8d75','gs-on':'#111317 #1d2026 #fff #c3c8d2 #3a3f4a #2c3039 #ffd23f #1b1500 #ffd23f #aab3c5 #ff8d75','eu-on':'#060b2e #101c63 #fff #b9c8f2 #3a4fa6 #1b2c86 #7fdcff #06103f #7fdcff #8ea2ec #ff9db0',
    'sr-on':'#eef1f6 #fff #14213a #56637b #d3dae5 #e9edf4 #c93510 #fff #14213a #8fa0b8 #f0431f'};
  const RV_TONES=['--bg','--panel','--ink','--muted','--line','--soft','--acc','--on-acc','--sp-gold','--sp-d','--sp-l'],RV_TONEY={'--y-card':1,'--y-ink':2,'--y-sub':3,'--y-ln':4,'--y-tint':5,'--y-link':6};
  function rvToneCss(){
    if(document.getElementById('rvToneCss'))return;
    const s=document.createElement('style');s.id='rvToneCss';
    s.textContent=Object.entries(RV_TONE).map(([b,t])=>{const c=t.split(' '),v='body.'+b+' #view-review ';
      return v+':is(.sp-book,.yg-extras,.cr8){'+RV_TONES.map((n,i)=>n+':'+c[i]).join(';')+';--rv-band:'+c[6]+';--rv-band-ink:'+c[7]+';--rv-bar:'+c[9]+'}'+
        v+':is(.aq-review,.sd-report){'+Object.entries(RV_TONEY).map(([n,i])=>n+':'+c[i]).join(';')+'}';}).join('')+
      '#view-review:has(.da-sw) .da-heading{container-type:inline-size}@container(max-width:33em){#view-review .da-heading .da-summary{display:none}}#view-review#view-review .da-tools .da-sw{display:flex;flex:none;gap:2px;padding:2px;border-radius:11px;box-shadow:inset 0 0 0 1px color-mix(in srgb,currentColor 32%,transparent)}#view-review#view-review .da-tools .da-sw button{all:unset;box-sizing:border-box;cursor:pointer;padding:5px 11px;border-radius:9px;font-size:15px;line-height:1.5;font-weight:600;white-space:nowrap}#view-review#view-review .da-tools .da-sw button:hover{background:color-mix(in srgb,currentColor 9%,transparent)}#view-review#view-review .da-tools .da-sw [aria-pressed=true]{font-weight:800;background:color-mix(in srgb,currentColor 17%,transparent)}#view-review#view-review .da-tools .da-sw button:focus-visible{outline:3px solid currentColor;outline-offset:1px}'+
      '.rv-read{position:fixed;left:50%;bottom:22px;z-index:30;transform:translateX(-50%);margin:0;padding:9px 18px;border-radius:99px;background:#16181de6;color:#fff;font-size:15px;font-weight:600;line-height:1.4;pointer-events:none;box-shadow:0 2px 14px #0005;animation:rvRead .25s .7s both}@keyframes rvRead{from{opacity:0}}'+
      'body.da-open #view-review .cr8{padding-inline:0;background:none}body.da-open:not(.sn-on) #view-review .cr8{width:min(100%,100vw - 56px)}body.da-open.sn-on #view-review .cr8{padding:24px 28px;background:#fdf9ec;border-radius:10px}body.gd-on #view-review>.sp-book{width:calc(100% - 100px);margin-inline:auto}';
    document.head.appendChild(s);
  }
  // The picture and the screen use the same order. Keep the short award line only
  // when the separate catchphrase panel cannot be drawn (e.g. missing old reports).
  rvExtraList.push(['players','goal3d','goalart']);
  rvExtraList.push(['market','yearmoves']);
  function rvExtraPanels(S,page,draw){
    const M=window.YG.mods, L=rvExtraList.filter(x=>x[0]===page);
    let paths;
    if(page==='players'&&M.goalart&&M.clubgoal){
      try{paths=M.goalart.collect(S);}catch(err){diagNote('goalart '+err);}
    }
    const panel=([,name,base],hasWords)=>{
      try{return M[name]&&(!base||M[base])?M[name].html(S,draw,hasWords,paths)||'':'';}
      catch(err){diagNote(name+' '+err);return '';}
    };
    const words=L.find(x=>x[1]==='fcwords'), detail=words&&panel(words);
    const sections=L.map(x=>[x[1],x===words?detail:panel(x,!!detail)]);
    if(draw&&page==='players'){
      const art=sections.find(x=>x[0]==='goalart'), map=sections.find(x=>x[0]==='goal3d');
      if(art?.[1]&&map?.[1]){
        art[1]='<div data-yg-extra="goalart" style="min-width:0">'+map[1]+art[1]+'</div>';
        map[1]='';
      }
    }
    return sections;
  }
  // As wide as the boxes above it, whatever the look's own size and margins are, with letters that grow along.
  function rvAlign(box){
    const page=box.previousElementSibling,ref=page?.querySelector(':scope>.kgrid')||page;if(!ref||!window.ResizeObserver)return;
    const set=()=>{
      if(!box.isConnected){watch.disconnect();return;}
      const c=getComputedStyle(ref),r=ref.getBoundingClientRect(),k=ref.offsetWidth?r.width/ref.offsetWidth:1;
      const w=(ref.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight))*k;if(!(w>320))return;
      const z=Math.min(1.3,Math.max(1,w/1000));box.style.zoom=z.toFixed(3);box.style.width=(w/z).toFixed(1)+'px';
    };
    const watch=new ResizeObserver(set);watch.observe(ref);set();
  }
  function rvExtras(v,S,page){
    const L=rvExtraList.filter(x=>x[0]===page);
    if(!L.length||state.rvShot||matchOnNow()||!S||!window.YG.reviewFinal(S))return;
    const at=v.querySelector('.scn-fold')||v.querySelector(':scope > footer, :scope > .da-foot');
    if(!at)return;
    const box=document.createElement('div');box.className='yg-extras l-'+rvLookNow();box.style.cssText='display:grid;grid-template-columns:minmax(0,1fr);gap:16px;width:min(1528px,calc(100% - 40px));margin:20px auto;text-align:left';at.before(box);
    if(v.classList.contains('da-focus'))box.style.width='100%';else rvAlign(box);
    const M=window.YG.mods,draw=()=>{if(!box.isConnected||matchOnNow())return;
      box.innerHTML=rvExtraPanels(S,page,draw).map(x=>x[1]).join('');
      box.hidden=!box.innerHTML;rvDress(box.children,rvLookNow());};
    box.hidden=true;draw();
    [...new Set(L.flatMap(x=>x.slice(1)))].forEach(name=>{if(!M[name])loadMod(name,draw);});
    if(page==='players'){const read=()=>M.goalart.hydrate(S).then(more=>{if(more)draw();}).catch(()=>{});if(M.goalart)read();else loadMod('goalart',read);}
  }
  let rvMoreKit,rvMoreWait=[];
  function rvMoreRow(S,key,look){
    if(!S||!/^(home|table|players|market|honours)$/.test(key))return '';
    if(!window.YG.mods.recapmore){if(!matchOnNow())loadMod('recapmore',()=>{const v=document.getElementById('view-review');if(v&&state.mode==='report'){v.removeAttribute('data-sig');renderReview(state.data);}});return '';}
    rvMoreKit=rvMoreKit||window.YG.mods.recapmore({...rvMoreTools(),last:lastName});
    const h=rvMoreKit.draw(S,key,()=>S._rvArchived||S.club===state.data?.club?mcStore(S).list:[]);
    if(!h||state.rvShot||rvPicking()||look&&rvLookNow()==='note')return h;
    rvMoreWait=[h];if(!look)return '<div class="rm-more" data-rm="0"></div>';
    return h.replace(/<div class="rm">([^]*?)<\/div><\/div><\/section>/g,(m,b)=>'<div class="rm rm-wait" data-rm="'+(rvMoreWait.push(b)-1)+'"></div></div></section>');
  }
  function rvMoreFill(v){
    const E=v.querySelectorAll('[data-rm]'),H=rvMoreWait;if(!E.length)return;
    const put=e=>{const h=H[+e.dataset.rm];if(!e.isConnected||!h)return;if(e.classList.contains('rm-more'))e.outerHTML=h;else{e.removeAttribute('data-rm');e.classList.remove('rm-wait');e.innerHTML=h;}};
    if(!window.IntersectionObserver){E.forEach(put);return;}
    const o=new IntersectionObserver(L=>L.forEach(x=>{if(x.isIntersecting){o.unobserve(x.target);setTimeout(put,60,x.target);}}),{rootMargin:'250px'});E.forEach(e=>o.observe(e));
  }
  const rvFnCan=(S,page)=>{rvLookS=S;return !!rvLookKits.fun&&rvLookKits.fun.can(S,rvFnAt(S,page));};
  function rvLookPage(S,page,id,w){rvLookS=S;if(page==='deep')return rvLookKits.deep.page(S,id,{html:''},w,rvLookKits[id]);if(rvOwn(page))return rvLookKits[page].page(S,id,{html:''},w);if(!w&&rvFnOn(S,page)&&rvFnCan(S,page))return rvLookKits.fun.page(S,id,{html:''},w,rvFnAt(S,page));if(!w&&rvAwOn(S,page)&&rvLookKits.award)return rvLookKits.award.page(S,id,{html:''},w);return rvLookKits[id].page(S,page,RV_LOOKS.find(l=>l.id===id)?.solo?{}:daPage(S,page,true),w);}
  // First chapter only. Independent of the measured pages, including the notebook's two-page spread.
  // rank-tale-v1 · the standings chapter: the season in a few stops, the rank lines, our scorers. One read of the league for all three.
  // one-rank-line-v1: true where that graph can be drawn, so a look leaves its own out. A saved picture has no moving graph and keeps the look's own.
  const rvRaced=S=>{const M=window.YG.mods;try{return !state.rvShot&&!state.rvRaceBad&&!matchOnNow()&&!rvPicking()&&!!M.race&&!!M.race.fromReview(S).frames;}catch(_){return false;}};
  function rvRace(v,S,page) {
    if(page!=='table'||state.rvShot||matchOnNow()||!S||!state.data)return;
    const at=v.querySelector(':scope > nav, :scope > .da-tools'), M=window.YG.mods;
    if(!at)return;
    const slot=document.createElement('section');
    slot.setAttribute('aria-label','순위 변화');at.after(slot);
    const ready=()=>{
      if(!slot.isConnected||matchOnNow()||state.rvPage!=='table')return;
      try{
        const me={career:state.data.career,club:S.club,season:S.season}, games=S._rvArchived?(perfAll(me)?.games||[]):window.YG.seasonGames(S);
        M.ranktale.mount(slot,S,{png:rcPng,face:faceHtml,fate:seasonFate(S),done:!!window.YG.reviewFinal(S),games,log:perfAll(me)?.games,tone:(RV_TONE[Object.keys(RV_TONE).find(k=>document.body.classList.contains(k))]||'').split(' '),
          // the league came after the look had drawn its own line: draw the chapter once more without it
          drawn:()=>{if(state.rvRacedSaid===false&&rvRaced(S))setTimeout(()=>{if(slot.isConnected&&state.mode==='report'){v.removeAttribute('data-sig');renderReview(state.data);}});}});
      }catch(e){slot.remove();diagNote('race '+e);bad();}
    };
    const bad=()=>{if(state.rvRaceBad)return;state.rvRaceBad=true;if(state.mode==='report'&&state.rvPage==='table'){v.removeAttribute('data-sig');renderReview(state.data);}};
    if(state.rvRaceBad){slot.remove();return;}
    ['seasondata','race','rankline','ranktale'].reduceRight((go,name)=>()=>M[name]?go():loadMod(name,go,bad),ready)();
  }
  // The tactics section belongs to the same chapter as the season XI.
  function rvSpace(v,S,page){
    const Y=window.YG;
    if(page!=='players'||!S||state.rvShot||matchOnNow()||rvPicking()||state.rvCompare||
        !S.club||!S.season||Y.popOn&&(!Y.popOn('space')||!Y.popOn('gclip')))return;
    const slot=document.createElement('section');slot.hidden=true;
    const foot=v.querySelector(':scope > footer');
    if(foot)foot.before(slot);else v.appendChild(slot);
    loadMod('space',()=>{
      if(!slot.isConnected||state.mode!=='report'||matchOnNow())return;
      const data={...S,career:state.data.career,gameDate:state.data.gameDate};
      const games=mcStore(data).list.filter(g=>g&&g.date&&!Y.isFriendlyComp(g.comp)&&
        (g.season||g.sea||Y.seasonOfDate(g.date))===S.season);
      Y.mods.space?.mount(data,games,slot,'season');
    });
  }
  function rvSprint(v,S,page) {
    if(page!=='home'||state.rvShot||matchOnNow()||!S||!state.data)return;
    const d=state.data, slot=document.createElement('section');
    slot.setAttribute('aria-label','시즌 지문');
    // The look's own first picture stays first: the fingerprint comes after it, and the film is one more button in the bar.
    const foot=v.querySelector('.scn-fold')||v.querySelector(':scope > footer, :scope > .da-foot');
    if(!foot)return;
    foot.before(slot);
    if(!window.YG.isHelper && S.season && S.club){
      const story=v.querySelector('.da-tools .da-story'),place=document.createElement(story?'span':'div');place.hidden=true;
      if(story){place.dataset.bar='1';story.after(place);}else slot.before(place);
      loadMod('seasonreel',()=>{
        if(place.isConnected&&!matchOnNow())window.YG.mods.seasonreel?.mount(place,S,rvFilmKit,chartSvg);
      });
    }
    const ready=()=>{
      if(!slot.isConnected||matchOnNow()||state.data?.club!==d.club||state.data?.gameDate!==d.gameDate)return;
      try{window.YG.mods.sprint?.mount(slot,d,S,seasonFate(S),rcPng);}catch(e){slot.remove();diagNote('sprint '+e);}
    };
    const start=()=>window.YG.mods.sprint?ready():loadMod('sprint',ready);
    if(window.YG.mods.recq)start();else loadMod('recq',start);
  }
  // The same chapter drawn again (a late read) keeps its place on the screen.
  // The name of a shape as FM says it (4-3-3), never the count of the drawn lines (4-1-2-3).
  function rvShape(S,L){
    const key=Q=>Q.map(s=>s.line+posName(s.pos)+(s.side??'')).sort().join(),k=key(L);let u=null;
    try{u=formUse(S).find(q=>key(q.slots)===k);}catch(_){}
    return formLabel(u?u.name:xiLayout(L,s=>s).slice(0,-1).map(r=>r.length).reverse().join('-'),L);
  }
  function rvLookDraw(v,S,page,bar){
    const at=[rvLookNow(),rvPicking(),state.rvCareer,state.rvSeason,page].join('|'),y=v.rvAt===at&&!v.hidden?scrollY:0;v.rvAt=at;
    rvLookPaint(v,S,page,bar);
    if(y>0&&Math.abs(scrollY-y)>1)window.scrollTo(0,y);
    if(state.rvReading&&S&&!S._rvArchived&&page==='home'&&!rvPicking()&&!v.querySelector('.rv-read'))v.insertAdjacentHTML('beforeend','<p class="rv-read" role="status">순위 기록을 읽는 중이에요</p>');
  }
  function rvLookPaint(v,S,page,bar){
    state.rvRacedSaid=null;
    if(v.rvRefit){window.removeEventListener('resize',v.rvRefit);v.rvRefit=null;}
    rvToneCss();
    if(page==='table'&&!window.YG.mods.race&&!state.rvRaceBad&&!matchOnNow()&&!rvPicking()){loadMod('race',()=>{if(state.mode==='report'){v.removeAttribute('data-sig');renderReview(state.data);}},()=>{state.rvRaceBad=true;v.removeAttribute('data-sig');if(state.mode==='report')renderReview(state.data);});v.innerHTML='<p class="rv-wait">결산을 펼치는 중이에요.</p>';return;}
    const show=rvAw(S,page)&&!state.awBad;if(!rvLookLoad(v,page,show)||rvFnAt(S,page)&&!rvLookLoad(v,page,2)){v.innerHTML='<p class="rv-wait">결산을 펼치는 중이에요.</p>';return;}
    const look=rvLookRow(),fnCan=!!rvFnAt(S,page)&&rvFnCan(S,page),fn=fnCan&&rvFnOn(S,page),aw=show&&!fn&&rvTab('awTab',page)!=='rec',looks=RV_GROUPS.map(g=>RV_LOOKS.find(l=>l.id===g.of[0])).filter(l=>!l.gone),chapters=RV_PAGES(S).filter(c=>!c.place),i=Math.max(0,chapters.findIndex(p=>p.key===page));
    if(rvPicking()){
      const W=Math.max(1280,innerWidth),H=Math.max(720,innerHeight);
      v.innerHTML='<button type="button" class="rv-exit" data-rvlive="now">‹ 야고비</button><div class="rv-looks"><header><h1>결산을 어떤 모습으로 볼까요?</h1><p>'+esc([S.club,S.season].filter(Boolean).join(' '))+' 시즌이 그대로 담긴 미리보기예요. 누르면 바로 열려요.</p></header><div>'+
        looks.map(l=>{const g=rvGroup(l.id),s=rvLookSaved(),on=g.of.includes(s),to=on?s:l.id;return '<div class="rv-one"><button type="button" data-look="'+to+'"'+(on?' aria-current="true"':'')+' aria-label="'+g.name+' 모양으로 보기"><span class="rv-shot '+l.id+'" aria-hidden="true" inert><span style="width:'+W+'px;height:'+H+'px"></span></span><b>'+g.name+(on?'<i>지금 쓰는 모양</i>':'')+'</b><small>'+(g.note||l.note)+'</small></button>'+(g.of.length>1?'<div>'+g.of.map(x=>'<button type="button" data-look="'+x+'"'+(x===s?' aria-current="true"':'')+'>'+rvDot(x)+rvName(x)+'</button>').join('')+'</div>':'<p>이 모양에만 있는 장: '+l.deep+'</p>')+'</div>';}).join('')+
        '</div><p class="rv-tip">고른 모양은 기억해 둘게요. 결산 위쪽 ‘모양 바꾸기’로 언제든 다시 고를 수 있어요.</p></div>';
      const fit=()=>v.querySelectorAll('.rv-shot').forEach(b=>{b.style.height=b.clientWidth*H/W+'px';b.firstChild.style.transform='scale('+b.clientWidth/W+')';});
      const refit=()=>{if(v.querySelector('.rv-shot'))fit();else window.removeEventListener('resize',refit);};
      fit();v.rvRefit=refit;window.addEventListener('resize',refit);
      // the frames are on screen first, then one miniature per frame, so no single long step
      // and a frame further down waits until it is nearly in view
      const draw=L=>{const l=L.shift(),box=l&&v.querySelector('.rv-shot.'+l.id+'>span');if(!box)return;
        if(box.parentNode.getBoundingClientRect().top>innerHeight+200){L.unshift(l);new IntersectionObserver((e,o)=>{if(e.some(x=>x.isIntersecting)){o.disconnect();draw(L);}},{rootMargin:'200px'}).observe(box.parentNode);return;}
        try{box.innerHTML=l.mod?rvLookPage(S,'home',l.id,W):daPage(S,'home').html;}catch(e){diagNote('look '+l.id+' '+e);}
        box.querySelectorAll('[tabindex]').forEach(e=>e.removeAttribute('tabindex'));reviewImages(box);
        requestAnimationFrame(()=>setTimeout(()=>draw(L),0));};
      requestAnimationFrame(()=>setTimeout(()=>draw(looks),0));
      // pointing at a name shows that look in the frame; its file is read only then
      let want=0;const peek=(one,id)=>{const sh=one.querySelector('.rv-shot'),l=RV_LOOKS.find(x=>x.id===id),n=++want;if(sh.dataset.now===id||!sh.dataset.now&&sh.classList.contains(id))return;
        rvLookNeed(l,()=>{if(n!==want||!one.isConnected)return;let p=[...sh.children].find(e=>e.dataset.id===id);
          if(!p){if(!sh.firstChild.dataset.id)sh.firstChild.dataset.id=sh.className.replace('rv-shot','').trim();p=document.createElement('span');p.dataset.id=id;p.style.cssText=sh.firstChild.style.cssText;try{p.innerHTML=l.mod?rvLookPage(S,'home',id,W):daPage(S,'home').html;}catch(e){diagNote('look '+id+' '+e);return;}p.querySelectorAll('[tabindex]').forEach(e=>e.removeAttribute('tabindex'));sh.appendChild(p);reviewImages(p);}
          for(const e of sh.children)e.style.display=e===p?'':'none';sh.className='rv-shot '+id;sh.dataset.now=id;});};
      const at=e=>{const b=e.target.closest?.('.rv-one>div [data-look]');if(b)peek(b.closest('.rv-one'),b.dataset.look);};
      v.querySelector('.rv-looks').addEventListener('mouseover',at);v.querySelector('.rv-looks').addEventListener('focusin',at);
      return;
    }
    // The ordinary career chapter still has the app's chapter list. Drawing the
    // full-screen one too gave a second row with pale text on a light page.
    if(page==='careerrecap'&&look.id==='now'){
      v.innerHTML=bar+rvLookPage(S,page,look.id)+bookFooter(page,S);
      reviewImages(v);return rvLookKits[page].run(v,look.id);
    }
    if(look.solo&&!rvOwn(page)){
      const on=page==='home'||!chapters.some(c=>c.key==='all')?'home':'all';
      v.innerHTML='<nav class="'+look.nav+'" aria-label="시즌 결산"><div><button type="button" class="x" data-rvlive="now">‹ 야고비</button><strong>시즌 결산</strong></div><div class="ch">'+
        chapters.map(c=>'<button type="button" data-rvpage="'+c.key+'" class="'+(c.key===on?'on':'')+'"'+(c.key===on?' aria-current="page"':'')+'>'+esc(c.title)+'</button>').join('')+'</div>'+bar+'</nav>'+rvLookPage(S,page,look.id);
      rvLookKits[look.id].run(v);return;
    }
    const nx=chapters[i+1],pv=chapters[i-1],turn=fn||aw?null:rvTurn(v,S,page),scene=fn||turn?.html?null:rvScene(v,S,page);
    if(scene==='wait'||turn==='wait'){v.innerHTML='<p class="rv-wait">결산을 펼치는 중이에요.</p>';return;}
    v.innerHTML='<nav class="'+(look.nav||'ss-nav ss-now')+'" aria-label="시즌 결산"><div><button type="button" class="x" data-rvlive="now">‹ 야고비</button><strong>시즌 결산</strong></div><div class="ch">'+
      chapters.map(c=>'<button type="button" data-rvpage="'+c.key+'" class="'+(c.key===page?'on':'')+'"'+(c.key===page?' aria-current="page"':'')+'>'+esc(c.title)+'</button>').join('')+'</div>'+bar+'</nav>'+
      (fnCan&&!fn&&page==='players'?rvLookKits.fun.strip(S,look.id):show&&!aw&&!fn?rvLookKits.award.strip(S,look.id):'')+(turn?turn.strip+turn.html:'')+(turn?.html?'':scene?scene+rvSceneFold(page):rvLookPage(S,page,look.id))+'<footer class="'+(look.foot||'ss-end ss-now')+'">'+(nx?'<p>다음 이야기</p><button type="button" class="n" data-rvpage="'+nx.key+'">'+esc(nx.title)+'.</button>':'<p>여기까지예요</p><button type="button" class="n" data-rvpage="home">처음부터 다시.</button>')+
      '<div>'+(pv?'<button type="button" class="klink" data-rvpage="'+pv.key+'">‹ '+esc(pv.title)+'</button>':'')+'<button type="button" class="klink" '+(page==='table'?'data-yb-time':'data-da-detail')+(rvOwn(page)?' hidden':'')+'>'+daLinks[page]+' ›</button></div></footer>';
    rvSprint(v,S,page);
    rvSpace(v,S,page);
    rvRace(v,S,page);
    rvExtras(v,S,page);
    const runs=()=>{rvLookKits[look.id].run(v,[state.rvCareer,state.rvSeason,page].join('|'));rvMoreFill(v);};
    rvLookKits[look.id]?.bar?.(v,S);
    if(fnCan&&!fn)rvLookKits.fun.back(v);
    if(turn){rvLookKits.turn.run(v,S,page,look.id);if(turn.html){reviewImages(v);return;}}
    if(scene){rvSceneRun(v,S,page,()=>rvLookPage(S,page,look.id),runs);return;}
    reviewImages(v);if(fn){rvLookKits.fun.run(v,look.id);return;}
    if(page==='deep')rvLookKits.deep.run(v,look.id,rvLookKits[look.id]);else if(rvOwn(page))rvLookKits[page].run(v,look.id);else{if(show)rvLookKits.award[aw?'run':'back'](v,look.id);if(!aw&&look.mod)runs();}
  }
  const daLinks={home:'시즌 노트',table:'경기별 타임라인',players:'베스트 11 평 · 성장',market:'장부 · 계약',honours:'시즌 덱 · 카드',club:'신문 · 칼럼 전문',next:'계약 · 세대교체',deep:'',grow:'',decide:'',ask:'',careerrecap:''};
  function bookFooter(page,S) {
    const chapters=RV_PAGES(S), i=Math.max(0,chapters.findIndex(p=>p.key===page));
    const step=(j,next)=>chapters[j]?'<button data-rvpage="'+chapters[j].key+'">'+(next?'':'‹ ')+esc(chapters[j].title)+(next?' ›':'')+'</button>':'';
    return '<div class="da-foot"><span>'+esc([S.division,S.season,S.club].filter(Boolean).join('　·　'))+'</span>'+
     (page==='careerrecap'?'<button data-rvpage="home">처음부터 다시</button>':state.rvCompare||state.rvTimeline||state.daDetail?'<button data-rvpage="'+esc(page)+'">결산으로 돌아가기</button>':'<button '+(page==='table'?'data-yb-time':'data-da-detail')+'>'+daLinks[page]+' ›</button>')+step(i-1,false)+'<b>'+(i+1)+' / '+chapters.length+'</b>'+step(i+1,true)+'</div>';
  }
  // rec-gist-v1 (PC 7de3e4f1, chapter 6): FM hands the board and supporter verdicts as whole sentences on a real save;
  // the stage tiles and the 평가 table show the same short word the rest of 야고비 uses (boardGist)
  function bdShort(o){
    const g=window.YG&&window.YG.boardGist, out=Object.assign({},o||{});
    if(g)['overall','matches','squad','transfers','vision','label'].forEach(k=>{if(typeof out[k]==='string'&&out[k].length>8)out[k]=g(out[k])||out[k];});
    return out;
  }
  // rec-axis-v1 (PC 4d08614c 버밍엄, 평균 = 예상 24,334 next to 최근 24,380: numbers and names printed over each other): equal values share
  // one dot, a dot's number and name sit on the same side, sides alternate along the line, and two close dots on one side lean apart
  function daAxis(V,lo,w){
    const P=[]; V.slice().sort((a,b)=>a[1]-b[1]).forEach(x=>{const q=P[P.length-1]; if(q&&+q.v===+x[1]){q.n.push(x[0]);}else P.push({v:+x[1],n:[x[0]]});});
    P.forEach((q,i)=>{q.x=(q.v-lo)/w*88+6;q.l=i%2;q.c='';});
    P.forEach((q,i)=>{const r=P[i+2]; if(r&&r.x-q.x<14){q.c=' tl';r.c=' tr';}});
    return P.map(q=>'<span class="'+(q.n.includes('평균')?'me':'')+q.c+'" style="left:'+q.x.toFixed(1)+'%;--l:'+q.l+'"><b>'+daNum(q.v)+'</b><small>'+q.n.join(' · ')+'</small></span>').join('');
  }
  function daFit(v){
    if(state.mode!=='report'||!v.classList.contains('da-focus')||matchOnNow())return;
    const top=v.getBoundingClientRect().top+window.scrollY;
    v.style.setProperty('--da-height','calc(100dvh - '+Math.ceil(top+3)+'px)');
  }
  // recap-fit-v1: no table may leave its box. Boxes no longer scroll on their own, so a table that is too wide first
  // gives up side space and lets names wrap, then its letters shrink, never under 12px. Reads and writes stay in batches.
  const daRoom=t=>{const c=getComputedStyle(t.parentElement);return t.parentElement.clientWidth-(parseFloat(c.paddingLeft)||0)-(parseFloat(c.paddingRight)||0);};
  let daWatch;   // fonts and crests can arrive after the first layout and widen a table again
  function daSnug(v){
    if(!v.classList.contains('da-focus'))return;   // during a match too: the page is drawn once, so this runs once
    const least=12/(v.querySelector('.da-main')?.currentCSSZoom||1);
    let T=[...v.querySelectorAll('.da-box table')];
    if(window.ResizeObserver){
      daWatch=daWatch||new ResizeObserver(E=>{if(E.some(e=>e.target.isConnected&&e.target.offsetParent&&e.target.offsetWidth>daRoom(e.target)+1))daSnug(v);});
      T.forEach(t=>{if(!t._snug){t._snug=1;daWatch.observe(t);}});
    }
    T.forEach(t=>{t.classList.remove('da-snug','da-wrap');t.style.fontSize='';});
    const over=()=>{T=T.filter(t=>t.offsetParent&&t.offsetWidth>daRoom(t)+1);return T.length;};
    if(!over())return;
    // a stand-in font is wider: measure once more when the real one is there, so nothing stays small for no reason
    if(document.fonts?.status==='loading'&&!v._snugFont){v._snugFont=1;document.fonts.ready.then(()=>{v._snugFont=0;daSnug(v);});}
    T.forEach(t=>t.classList.add('da-snug'));if(!over())return;
    for(let i=0;i<3;i++){   // side space and badges do not shrink with the letters, so once is not always enough
      const plan=T.map(t=>Math.max(least,Math.floor(19.6*parseFloat(getComputedStyle(t).fontSize)*daRoom(t)/t.offsetWidth)/20));
      T.forEach((t,k)=>{t.style.fontSize=plan[k]+'px';});if(!over())return;
    }
    T.forEach(t=>t.classList.add('da-wrap'));
  }
  function daEvents(v){
    window.addEventListener('resize',()=>{
      if(state.mode!=='report'||matchOnNow())return;
      daFit(v);
      if(state.rvPage==='players'&&v.querySelector('.da-roster'))daRefresh(v);else daSnug(v);
    });
    v.addEventListener('click',e=>{
      meritClick(v,e);
      const menu=e.target.closest('details');
      const more=e.target.closest('[data-da-detail],[data-yb-time]');
      if(more&&matchOnNow()){more.textContent='경기가 끝나면 열려요';return;}   // rec-gist-v1: the detail pages stay closed during a match, and the button now says so instead of doing nothing
      if(e.target.closest('[data-da-detail]')){
        state.daDetail=true;renderReview(state.data);window.scrollTo(0,0);return;
      }
      v.querySelectorAll('.da-tools details[open]').forEach(t=>{if(t!==menu||e.target.closest('button'))t.open=false;});
      if(e.target.closest('[data-da-sort],[data-da-page],[data-da-game]'))daAction(v,e.target.closest('[data-da-sort],[data-da-page],[data-da-game]'));
    });
    v.addEventListener('keydown',e=>{
      if(e.key==='Escape')v.querySelectorAll('.da-tools details[open]').forEach(t=>{t.open=false;t.querySelector('summary')?.focus();});
      const row=e.target.closest('tr[data-pid],tr[data-da-game],tr[data-merit-id]');
      if(row&&['Enter',' '].includes(e.key)){e.preventDefault();row.click();return;}
      if(!e.defaultPrevented&&['Enter',' '].includes(e.key)&&
          e.target.matches('[tabindex="0"]:is([data-pid],[data-mcsel],[data-da-game]):not(a,button,input,select,textarea)')&&
          e.target.closest('.ss:is(.ss-wiki,.ss-series,.ss-night,.ss-wave) .ss-g')){
        e.preventDefault();e.target.click();
      }
    });
    v.addEventListener('focusout',e=>{
      const menu=e.target.closest('.da-tools details');
      if(menu&&e.relatedTarget&&!menu.contains(e.relatedTarget))menu.open=false;
    });
  }
  function bookBind(v) {
    if(v.rvBound)return;
    v.rvBound=true;
    daEvents(v);
    function connect(e){
      const t=e.target.closest('[data-yb-id]');if(!t||t.contains(e.relatedTarget))return;
      const on=e.type==='mouseover'||e.type==='focusin';
      v.querySelectorAll('[data-yb-id="'+t.dataset.ybId+'"]').forEach(p=>p.classList.toggle('yb-hover',on));
    }
    ['mouseover','mouseout','focusin','focusout'].forEach(evt=>v.addEventListener(evt,connect));
    v.addEventListener('change',function(e){
      if(!e.target.matches('[data-yb-season]'))return;
      state.rvSeason=e.target.value;state.daDetail=false;state.daSort=null;state.daStart=0;state.rvTimeline=false;
      v.removeAttribute('data-sig');renderReview(state.data);window.scrollTo(0,0);
    });
    v.addEventListener('keydown',e=>{const g=e.target.closest('[data-ao-go]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();aoJump(v,g.dataset.aoGo);}});
    v.addEventListener('click',function(e){
      const go=e.target.closest('[data-ao-go]');if(go)return aoJump(v,go.dataset.aoGo);
      let b=e.target.closest('button'); if(!b)return;
      if(b.hasAttribute('data-yb-compare')||b.hasAttribute('data-yb-gap')){
        if(b.hasAttribute('data-yb-compare')){
          state.daDetail=false;state.rvTimeline=false;state.rvCompare=b.dataset.ybCompare;
          state.rvGoal=false;
        }else state.rvGoal=b.dataset.ybGap==='goal';
        v.removeAttribute('data-sig');renderReview(state.data);
        const focus=v.querySelector(b.hasAttribute('data-yb-gap')?'[data-yb-gap][aria-pressed=true]':'.da-extra summary');
        if(focus)focus.focus({preventScroll:true});
        return;
      }
      if(b.hasAttribute('data-rvmore')){
        const open=b.closest('.rv-expiry').classList.toggle('open');
        b.setAttribute('aria-expanded',String(open));b.textContent=open?'접기':b.dataset.rvmore;return;
      }
      if(b.hasAttribute('data-yb-notices')){
        const visible=state.rvNotices=!state.rvNotices;   // Fable S-2: survives re-renders
        b.textContent=visible?'안내와 소식 접기':'안내와 소식 펼치기';
        v.classList.toggle('da-notices',visible);document.body.classList.toggle('da-news',visible);
        b.closest('details').open=false;
        return;
      }
      if(b.hasAttribute('data-yb-look')){state.daDetail=false;state.rvCompare='';state.rvTimeline=false;state.rvPick=true;v.removeAttribute('data-sig');renderReview(state.data);window.scrollTo(0,0);return;}
      if(b.hasAttribute('data-yb-one'))return openSeasonOne(b);
      if(b.hasAttribute('data-yb-story')){const {S}=bookSelect(state.data);b.disabled=true;return storyOpen(S,()=>{b.disabled=false;});}
      if(b.hasAttribute('data-look'))return rvLookSet(v,b.dataset.look);
      if(b.hasAttribute('data-yb-share'))return openBookShare();
      if(b.hasAttribute('data-yb-old')){ state.rvPage='old';showView('report');hooks.loadReport(true);return; }
      if(b.hasAttribute('data-yb-edit')){setMode('live',true);showView('recap');return;}
      if(b.hasAttribute('data-yb-time'))return rvGo('timeline');
      if(b.hasAttribute('data-rvseason')){state.rvSeason=b.dataset.rvseason;v.removeAttribute('data-sig');renderReview(state.data);window.scrollTo(0,0);return;}
      if(b.hasAttribute('data-rvcards')){try{localStorage.setItem('yagobi.rvcards', localStorage.getItem('yagobi.rvcards')==='on'?'off':'on');}catch(_){} v.removeAttribute('data-sig');renderReview(state.data);return;}
      if(b.hasAttribute('data-rvpage'))return rvGo(b.dataset.rvpage);
      if(b.hasAttribute('data-rvpost'))return loadMod('recappost',function(){const m=window.YG.mods.recappost;if(m&&state.data)m.open(state.data);});
      if(b.hasAttribute('data-ybcred'))return loadMod('seasontale',()=>window.YG.mods.seasontale.credits(state.data));   // season-tale-v1
      if(b.hasAttribute('data-rvsaveone'))return rvSaveOne(b);
      if(b.hasAttribute('data-rvsaveall'))return rvSaveAll(b);
      if(b.hasAttribute('data-rvlive')){setMode('live',true);showView(b.dataset.rvlive);window.scrollTo(0,0);}
    });
  }
  // The dialog and both download paths use precisely the same bitmap. No DOM or
  // host theme is serialized into the PNG. Only read the current chapter's art.
  function reviewLead(S,key) {
    const lines=S.recapHeadlines; let text=lines?.[key]||(key==='club'&&lines?.story);
    // rec-fee-v1 (PC 12808cd6, 버밍엄 chapter 4: the line said '영입 비용의 46%를 Jhon Solís 영입에 썼다' while every number on the page left
    // Solís out, because deals from before this career began are dropped from the lists and totals): the share line is worked out from the
    // same list the page shows, with the same rule (two paid deals or more, the biggest at 40% or more); otherwise the page's own summary stands
    if(key==='market'&&typeof text==='string'&&/영입 비용의\s*\d+%/.test(text)){
      const A=(S.market?.arrivals||[]).filter(a=>a&&a.player&&!a.loan&&+a.amount>0), sum=A.reduce((t,a)=>t+ +a.amount,0), top=A.slice().sort((x,y)=>y.amount-x.amount)[0];
      text=A.length>=2&&top.amount/sum>=.4?'이번 시즌 영입 비용의 '+Math.round(100*top.amount/sum)+'%를 '+cleanName(top.player)+' 영입에 썼다.':'';
    }
    return typeof text==='string'?text.trim():'';
  }
  // rec-shot-v1 (jacob 12-24 "난 이 테마를 저장한건데"): the saved picture and the share window show the look on screen (mod-recapshot.js, loaded on the first press)
  let shotKit;
  function withShot(done,failed){
    if(shotKit)return done();
    const make=()=>{shotKit=window.YG.mods.recapshot({looks:RV_LOOKS,panels:rvExtraPanels,esc,tag:rcShotTag,tools:rvKitTools,stop:matchOnNow,note:diagNote,images:rcLoadImages,show:S=>rvAwOn(S,'honours')&&!state.awBad,fun:(S,key)=>rvFnOn(S,key)&&rvFnCan(S,key),
      // Saving all chapters may load a page for the first time.
      own:key=>{const l=rvOwn(key);return l.needs.concat(l.mod).reduce((chain,m)=>chain.then(()=>window.YG.mods[m]||new Promise((ok,no)=>loadMod(m,ok,no))),Promise.resolve())
        .then(()=>window.YG.mods[l.mod](rvKitTools(()=>{})));},
      scene:rvSceneAt,turn:(S,key)=>rvTurnAt(S,key)&&!!(state.turn||{})[key]&&!!rvLookKits.turn&&rvLookKits.turn.can(S,key),open:key=>!!(state.scnOpen||{})[key],
      page:(S,key,kit,deep)=>{rvLookS=S;state.rvShot=true;try{if(deep)return deep.page(S,rvLookRow().id,{html:''},0,kit);const info=kit&&rvLookRow().solo?{}:daPage(S,key,!!kit);return kit?kit.page(S,key,info):info.html;}finally{state.rvShot=false;}}});done();};
    if(window.YG.mods.recapshot)make();else loadMod('recapshot',make,failed);
  }
  const rcShotTag=String(Date.now());
  function bookShare(S,key,shape){return shotKit.shot(S,key,(RV_PAGES(S).find(c=>c.key===key)||{}).title,rvLookRow(),shape);}
  function bookPng(canvas,cb) {
    canvas.bookReady.then(ok=>{
      if(!ok)return cb(null);
      try{canvas.toBlob(cb,'image/png');}catch(e){diagNote('share png '+e);cb(null);}
    });
  }


  // rec-said-v1 (jacob 12-24 "저장해도 안생기는데?"): the app's own notices are folded away while the recap is open, so a save said nothing. The recap says it itself.
  function rvSaid(title,text,folder){
    document.querySelector('.rv-said')?.remove();
    const el=document.createElement('div');el.className='rv-said';el.setAttribute('role','status');
    el.innerHTML='<div><b></b><p></p></div>'+(folder?'<button type="button" class="go">폴더 열기</button>':'')+'<button type="button" class="x" aria-label="닫기">✕</button>';
    el.querySelector('b').textContent=title;el.querySelector('p').textContent=text;
    // it sits under the top bar, so a menu that opens there closes it
    const menu=e=>{if(e.target.open)bye();},bye=()=>{el.remove();document.removeEventListener('toggle',menu,true);};
    setTimeout(()=>el.isConnected&&document.addEventListener('toggle',menu,true),300);let t=setTimeout(bye,12000);el.onmouseenter=()=>clearTimeout(t);el.onmouseleave=()=>{t=setTimeout(bye,4000);};
    el.querySelector('.x').onclick=bye;if(folder)el.querySelector('.go').onclick=()=>window.YG.hostMessage('rc:open');
    document.body.appendChild(el);
  }
  function saveBookPages(btn,all,S,index,shape) {
    if(state.rvSaving||!btn||matchOnNow())return;
    if(!S&&state.data)S=bookSelect(state.data).S;
    if(!S)return;
    const chapters=RV_PAGES(S), idx=index??Math.max(0,chapters.findIndex(c=>c.key===state.rvPage));
    const queue=all?chapters.map((_,j)=>j):[idx], goal=queue.length, old=btn.innerHTML;
    const panel=btn.closest('#yb-share-panel'), msg=panel?.querySelector('[role=status]');
    const tell=t=>{if(msg)msg.textContent=t;else btn.textContent=t;};
    shape=shape||btn.dataset.shape||'land';
    const tag=' '+rvLookRow().name+(shape==='port'?' 세로':''), folder=[S.club,(S.season||'').replace('/','-')+tag,'리캡'].join(' ');
    let count=0;
    state.rvSaving=true;
    const lost=()=>{state.rvSaving=false;rvSaid('저장하지 못했어요','야고비를 다시 켠 뒤에 한 번 더 눌러 주세요.');};
    if(!shotKit){withShot(()=>{state.rvSaving=false;saveBookPages(btn,all,S,index,shape);},lost);return;}
    // A disabled button drops keyboard focus out of the modal. The busy guard
    // above already blocks duplicate saves, so retain focus for arrow keys.
    if(panel)btn.setAttribute('aria-disabled','true');else btn.disabled=true;
    function finish(){
      state.rvSaving=false;
      if(panel)btn.removeAttribute('aria-disabled');else btn.disabled=false;
      if(!msg)btn.innerHTML=old;
      const label=count===goal?count+'장 저장했어요':goal+'장 가운데 '+count+'장 저장했어요', where=window.__yagobiRcOpen?'다운로드 안 ‘'+folder+'’ 폴더':'다운로드 폴더';
      // rec-folder-v1 (jacob 12-24 "이거 저장하면 어디루가"): the folder opens with one press, in the share window and on the notice
      if(count&&window.__yagobiRcOpen)state.rvSaved=true;
      if(msg?.isConnected){tell(label+' · '+where);panel.querySelector('[data-folder]').hidden=!state.rvSaved;return;}
      if(!$('yb-share-panel'))shotKit.close();
      rvSaid(label,count===goal?where+'에 있어요.':'빠진 장은 한 번 더 저장해 주세요.',count&&window.__yagobiRcOpen);
    }
    function next(){
      if(!queue.length||matchOnNow())return finish();
      const j=queue.shift(), pages=[];
      tell((goal-queue.length)+' / '+goal+'장 저장 중');
      try{
        pages[j]=bookShare(S,chapters[j].key,shape);
        rcSave(S,{kind:'season',shape},pages,j,ok=>{
          if(ok)count++;
          if(queue.length&&!matchOnNow())setTimeout(next,450);else finish();
        },1,tag);
      }catch(e){diagNote('review save '+e);finish();}
    }
    next();
  }
  function rvSaveAll(btn){return saveBookPages(btn,true);}
  function rvSaveOne(btn){return saveBookPages(btn,false);}
  function openBookShare(){
    if(!state.data||$('yb-share-panel')||matchOnNow())return;
    if(!shotKit)return withShot(openBookShare,()=>{if(!(window.YG&&window.YG.selfReopen&&window.YG.selfReopen()))toast('🖼️','공유하기를 열지 못했어요','야고비를 다시 켠 뒤에 한 번 더 눌러 주세요.',false);});
    const {S}=bookSelect(state.data);
    if(!S){toast('기록 범위','보관된 요약만 볼 수 있어요.','이번 시즌이나 보관한 결산을 골라요.');return;}
    const chapters=RV_PAGES(S), focus=document.activeElement, panel=document.createElement('dialog');
    let idx=Math.max(0,chapters.findIndex(c=>c.key===state.rvPage)), shape='land';
    const copy=window.ClipboardItem&&navigator.clipboard?.write;
    panel.id='yb-share-panel';panel.setAttribute('aria-label','공유하기');
    panel.innerHTML='<div class="yb-actions"><b>시즌 이야기</b><button type="button" data-shape="land">가로</button>'+
      '<button type="button" data-shape="port">세로</button><span role="status" aria-live="polite"></span>'+
      (copy?'<button type="button" data-copy>이미지 복사</button>':'')+
      '<button type="button" data-folder'+(state.rvSaved?'':' hidden')+'>폴더 열기</button><button type="button" data-download>이 장 저장</button><button type="button" data-all>전부 저장</button>'+
      '<button type="button" data-dismiss aria-label="닫기">닫기</button></div>'+
      '<div class="yb-preview"></div><nav aria-label="공유할 장"><button type="button" data-step="-1"></button>'+
      '<div>'+chapters.map((c,i)=>'<button type="button" data-jump="'+i+'" aria-label="'+esc(c.title)+'" title="'+esc(c.title)+'"></button>').join('')+'</div>'+
      '<button type="button" data-step="1"></button></nav>';
    document.body.appendChild(panel);
    const preview=panel.querySelector('.yb-preview'), msg=panel.querySelector('[role=status]');
    const chapter=j=>String(j+1).padStart(2,'0')+'   '+chapters[j].title;
    function show(){
      const canvas=bookShare(S,chapters[idx].key,shape);
      panel.dataset.shape=shape;preview.replaceChildren(canvas);preview.scrollTop=0;
      panel.querySelectorAll('[data-shape]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.shape===shape)));
      panel.querySelectorAll('[data-jump]').forEach((b,j)=>b.setAttribute('aria-current',j===idx?'page':'false'));
      const focused=document.activeElement;
      panel.querySelectorAll('[data-step]').forEach(b=>{
        const step=+b.dataset.step, j=idx+step;
        b.disabled=!chapters[j];
        b.textContent=chapters[j]?(step>0?chapter(j)+'  ›':'‹  '+chapter(j)):chapter(idx);
      });
      if(focused?.disabled&&panel.contains(focused))panel.querySelector('[aria-current="page"]').focus({preventScroll:true});
      msg.textContent='그림을 만드는 중이에요';
      canvas.bookReady.then(ok=>{if(canvas.isConnected&&!state.rvSaving)msg.textContent=ok?'':'그림을 만들지 못했어요';});
    }
    panel.addEventListener('close',()=>{panel.remove();if(!state.rvSaving)shotKit.close();if(focus?.isConnected)focus.focus({preventScroll:true});},{once:true});
    panel.addEventListener('keydown',e=>{
      e.stopPropagation();
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault();
        const j=idx+(e.key==='ArrowRight'?1:-1);
        if(chapters[j]){idx=j;show();}
      }
    });
    panel.onclick=async e=>{
      const b=e.target.closest('button');
      if(e.target===panel||b?.hasAttribute('data-dismiss'))return panel.close();
      if(!b||b.disabled)return;
      const d=b.dataset;
      if('folder' in d)return window.YG.hostMessage('rc:open');
      if('download' in d||'all' in d)return saveBookPages(b,'all' in d,S,idx,shape);
      if('copy' in d){
        try{
          const blob=await new Promise(resolve=>rcPng(preview.firstChild,resolve,1));
          if(!blob)throw new Error('PNG');
          await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);
          msg.textContent='복사 완료';
        }catch(_){msg.textContent='복사가 안 돼요 · 저장을 눌러 주세요';}
        return;
      }
      if(d.shape)shape=d.shape;
      if(d.step)idx+=Number(d.step);
      if(d.jump!=null)idx=+d.jump;
      show();
    };
    panel.showModal();show();
  }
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

  // Timeline, club and next season use existing records only.
  function reviewCrowdGames(S) {
        const name = n => rvClubKey(cleanName(n));
        const key = (day, opp) => day + '|' + name(opp);
        const day = d => String(d || '').slice(0, 10);
        var club = name(S.club), end = day(S.gameDate), joined = day(S.clubJoined);
        if (!club || !S.season) return [];
        var reports = new Map(), fixtures = new Map();
        // Merge recent locally to avoid log writes.
        seasonGames({ ...S, recent: [] }).concat(S.recent || []).forEach(g => {
          var dt = g && day(g.date);
          if (!dt || !g.opp || !g.home || !/^[WDL]$/.test(g.res) || (g.season && g.season !== S.season)
              || (g.club && name(g.club) !== club) || (end && dt > end) || dt < joined) return;
          fixtures.set(key(dt, g.opp), g);
        });
        var last = S.lastMatch;
        (last && last.done ? [last] : []).concat(mcStore(S).list || []).forEach(r => {
          if (!r || !r.away || !r.date || r.mineHome === false || name(r.home) !== club
              || (r.season && r.season !== S.season) || !Number.isSafeInteger(r.att) || r.att <= 0) return;
          var dt = day(r.date), id = key(dt, r.away), g = fixtures.get(id);
          if (!g || reports.has(id) || (r.hs != null && g.gf != null && +r.hs !== +g.gf)
              || (r.as != null && g.ga != null && +r.as !== +g.ga)) return;
          reports.set(id, { date: dt, opp: g.opp, n: r.att });
        });
        return [...reports.values()].sort((a,b)=>b.n-a.n||a.date.localeCompare(b.date));
  }
  function reviewAttendance(S) {
    const games=reviewCrowdGames(S);
    if(!games.length)return '';
    const avg=Math.round(games.reduce((s,g)=>s+g.n,0)/games.length);
    const span=Math.max(1,...games.map(g=>Math.abs(g.n-avg)));
    return '<div class="yb-crowd-key">확인된 '+games.length+'경기 평균 '+num(avg)+'명　·　노란 선은 평균 관중</div>'+
      '<div class="yb-crowd-labels"><span>상대 구단</span><span>날짜</span><span>평균 대비</span><span>관중</span><span>증감</span></div><div class="yb-crowd">'+games.map(g=>{
      const delta=g.n-avg, left=50+delta/span*47;
      const fx=(S.recent||[]).find(x=>x.date===g.date&&x.opp===g.opp);
      const crest=fx?.logo??(S.table||[]).find(t=>t.team===g.opp)?.logo;
      return '<div>'+reviewTeam(S,g.opp,crest)+'<small>'+esc(md(g.date))+'</small><i><i style="left:'+left+'%;background:'+(delta<0?'#8abaff':'#69e2d5')+'"></i></i><b>'+num(g.n)+'</b><b style="color:'+(delta<0?'#8abaff':'#69e2d5')+'">'+(delta>0?'+':'')+num(delta)+'</b></div>';
    }).join('')+'</div>';
  }
  function rvMore(page, S, x) {
    var st = S.status || {}, m = S.market || {}, sq = (S.squad || []).filter(function (p) { return p && p.name; });
    var card = x.card, k6 = x.k6, go = x.go, done = x.done, note = function (t) { return '<p class="rvx-note">' + t + '</p>'; };
    var who = function (p, extra) { return '<div class="rvx-pr" data-pid="' + esc(cleanName(p.name)) + '">' + faceHtml(p.id, cleanName(p.name), 'face xs', 'me') + '<b>' + esc(cleanName(p.name)) + '</b><span>' + esc([reviewPosition(p.pos||p.poss), p.age ? p.age + '세' : ''].filter(Boolean).join(' · ')) + '</span><em>' + extra + '</em></div>'; };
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
    if(page==='ledger'){
      const kv = (k, v) => '<div class="rvx-kv"><span>' + k + '</span><b>' + v + '</b></div>';
      const rowsOf = (o, names) => names.map(([k, label]) => o[k] ? kv(label, esc(o[k])) : '').join('');
      var wagePct = m.wagesRaw && m.budgetRaw ? m.wagesRaw * 100 / m.budgetRaw : null;
      var money = (m.transferBudgetStart || m.transferBudget || m.wages) ? rowsOf(m, [
        ['transferBudgetStart', '시즌 시작 이적 예산'], ['transferBudget', '남은 이적 예산'], ['paid', '영입에 쓴 돈'], ['received', '이적으로 번 돈']])
        + (m.wages ? kv('주급 / 예산', esc(m.wages) + (m.wageBudget ? ' / ' + esc(m.wageBudget) : '')) + (wagePct != null ? bar(wagePct, wagePct > 100 ? 'bad' : wagePct > 92 ? 'warn' : 'good') : '') : '') + (m.policy ? note('영입 방침: ' + esc(m.policy)) : '') : '';
      var cash = rvSafe(function () {
        var f = S.finance || {};
        if (!Number.isFinite(f.inc) || !Number.isFinite(f.exp) || f.inc < 0 || f.exp < 0 || !(f.inc + f.exp)) return '';
        return '<div class="rvc-cash"><b>수입 ' + moneyRaw(S, f.inc) + '</b><i aria-hidden="true"><u style="width:'
          + (100 * f.inc / (f.inc + f.exp)) + '%"></u></i><b>지출 ' + moneyRaw(S, f.exp) + '</b></div>';
      }, S);
      return card('시즌 수입 · 지출','',cash)+card('예산과 주급',go('market','LIVE 이적시장'),money)+card('돈의 흐름',done?'시즌 초 → 시즌 끝':'시즌 초 → 지금',rvSafe(rvFlow,S))
        +card('구단 살림 연표','시즌별 관중 · 잔액 · 연봉',rvSafe(rvLedger,S),'rvx-ldgc');
    }
    if (page === 'club') {
      var fans = S.fans || {}, mood = String(fans.mood ?? '').trim() && Number.isFinite(+fans.mood) ? +fans.mood : null, board = bdShort(S.board), sup = bdShort(S.supporters), cr = S.crowd || {};
      const kv = (k, v) => '<div class="rvx-kv"><span>' + k + '</span><b>' + v + '</b></div>';
      const rowsOf = (o, names) => names.map(([k, label]) => o[k] ? kv(label, esc(o[k])) : '').join('');
      var html2='';
      var fanCard = fans.label || fans.text || mood != null || (fans.trends || []).length ? '<div class="rvx-mood"><b>' + esc(fans.label || '') + '</b>' + (mood != null ? bar(mood, mood >= 60 ? 'good' : mood < 35 ? 'bad' : '') + '<em>' + mood + '</em>' : '') + '</div>' + (fans.text ? note(esc(fans.text)) : '') + ((fans.trends || []).length ? '<div class="rvx-tags">' + fans.trends.slice(0, 8).map(function (t) { return '<span>#' + esc(String(t).replace(/^#+/, '')) + '</span>'; }).join('') + '</div>' : '') : '';
      var boardRows = rowsOf(board, [['overall', '전체'], ['matches', '경기 성적'], ['squad', '선수단 관리'], ['transfers', '이적 활동']]), supRows = rowsOf(sup, [['overall', '전체'], ['matches', '경기 성적'], ['squad', '선수단']]);
      var fillPct = cr.capacity && cr.average ? Math.min(100, Math.round(cr.average * 100 / cr.capacity)) : null;   // home-ground-v1
      var groundRows = (cr.stadium ? kv('구장', esc(cr.stadium) + (cr.since ? ' <em>' + esc(cr.since) + '년 개장</em>' : '')) : '') + (cr.capacity ? kv('수용 인원', num(cr.capacity) + '석') : '');
      var crowdRows = groundRows + (cr.average ? kv('평균 관중', num(cr.average) + '명' + (fillPct != null ? ' <em>' + (cr.capacity && cr.average >= cr.capacity ? '평균이 수용 인원 이상 (만원)' : '평균 ' + Math.min(99, fillPct) + '% 채움') + '</em>' : '')) + (fillPct != null ? bar(fillPct, fillPct >= 90 ? 'good' : fillPct < 60 ? 'warn' : '') : '') + (cr.expected ? kv('기대 관중', num(cr.expected) + '명 <em class="' + (cr.average >= cr.expected ? 'up' : 'dn') + '">' + (cr.average >= cr.expected ? '+' : '') + num(cr.average - cr.expected) + '</em>') : '') + (cr.best ? kv('최다 관중', num(cr.best) + '명' + (cr.bestOpp ? ' <em>' + esc(cr.bestOpp) + (cr.bestDate ? ' · ' + md(cr.bestDate) : '') + '</em>' : '')) : '') + (cr.homeGames ? kv('홈 경기', cr.homeGames + '경기' + (cr.full != null ? ' <em>거의 꽉 참(95%+) ' + cr.full + '경기</em>' : '')) : '') + (cr.tickets ? kv('시즌권', num(cr.tickets) + '명') : '') : '');
      var prom = (S.promises || []).filter(function (p) { return p && (p.title || p.text); });
      var promRows = prom.slice(0, 8).map(function (p) { var ok = /지킴|완료|달성/.test(p.status || ''), bad = /실패|어김|못/.test(p.status || ''); return '<div class="rvx-prm"><b>' + esc(p.title || p.text) + '</b><span>' + esc([p.target, p.text && p.text !== p.title ? p.text : ''].filter(Boolean).join(' · ')) + '</span>' + (p.pct != null ? bar(p.pct, ok ? 'good' : bad ? 'bad' : '') : '') + '<em class="' + (ok ? 'up' : bad ? 'dn' : '') + '">' + esc(p.status || '') + (p.ongoing && p.daysLeft != null ? ' · ' + p.daysLeft + '일 남음' : '') + '</em></div>'; }).join('');
      var iss = (S.issues || []).filter(function (i) { return i && i.text; });
      var gates = rvSafe(function () { return reviewAttendance(S); }, S);
      html2 += '<div class="rvx-grid rvc-ratings">' + card('팬 온도', go('fans', '팬 광장'), fanCard || (done ? note('팬 반응이 쌓이면 나와요.') : ''))
        + card('이사회 평가', go('club', '기자회견'), boardRows || (done ? note('이사회 평가를 읽으면 나와요.') : ''))
        + card('서포터 평가', '', supRows || (done ? note('서포터 평가를 읽으면 나와요.') : '')) + '</div>';
      html2+=card('시즌 관중 흐름','관중이 기록된 홈 경기 · 단위 명',gates);
      html2 += '<div class="rvx-grid rvc-details"><div class="rvx-col">' + card(cr.stadium || cr.capacity ? '홈 구장 · 관중' : '관중', '', crowdRows)
        + card('선수단 분위기', iss.length ? '불만 ' + iss.length + '건' : '', iss.length ? iss.slice(0, 6).map(function (i) { return '<div class="rvx-kv"><span>' + esc(i.player ? cleanName(i.player) : '') + '</span><b>' + esc(i.text) + (i.severity ? ' <em>' + esc(i.severity) + '</em>' : '') + '</b></div>'; }).join('') : note('지금 불만을 말한 선수는 없어요.')) + '</div>'
        + '<div class="rvx-col">'+card('감독의 약속',prom.length+'건',promRows)+'</div></div>';
      return '<div class="rvx-club">' + html2 + '</div>';
    }
    if (page === 'next') {
      var left = function (p) { var v = null; try { v = p.contract ? dkMonths(S, p.contract) : null; } catch (e) { v = null; } return v; };
      var exp = sq.map(function (p) { return { p: p, m: left(p) }; }).filter(function (z) { return z.m != null && z.m >= 0 && z.m <= 13; }).sort(function (a, b) { return a.m - b.m || (b.p.minutes || 0) - (a.p.minutes || 0); });
      var ages = sq.filter(function (p) { return p.age; }), avgAge = ages.length ? ages.reduce(function (a, p) { return a + p.age; }, 0) / ages.length : null;
      var old = sq.filter(function (p) { return p.age >= 31; }).sort(function (a, b) { return b.age - a.age || (b.minutes || 0) - (a.minutes || 0); });
      var young = sq.filter(function (p) { return p.age && p.age <= 21 && (p.apps || 0) >= 1; }).sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); });
      var G = { G: ['골키퍼', []], D: ['수비', []], M: ['미드필더', []], A: ['공격', []], X: ['포지션 미상', []] };
      sq.forEach(function (p) { G[reviewGroup(p)][1].push(p); });
      var need = { G: 2, D: 7, M: 6, A: 5 };
      var depth = Object.keys(G).filter(k=>G[k][1].length || (sq.length && !G.X[1].length && k!=='X')).map(function (k) {
        var l = G[k][1], rated = l.filter(function (p) { return p.rating && p.apps >= 3; }), avgR = rated.length ? rated.reduce(function (a, p) { return a + p.rating; }, 0) / rated.length : null, ag = l.filter(function (p) { return p.age; }), avA = ag.length ? ag.reduce(function (a, p) { return a + p.age; }, 0) / ag.length : null;
        var goneSoon = l.filter(function (p) { var v = left(p); return v != null && v >= 0 && v <= 13; }).length, short = !G.X[1].length && l.length < need[k];
        return '<div class="rvx-dp' + (short ? ' thin' : '') + '"><b>' + G[k][0] + '</b><strong>' + l.length + '명</strong><span>' + [avgR != null ? '평균 평점 ' + num(avgR, 2) : '', avA != null ? '평균 ' + num(avA, 1) + '세' : '', goneSoon ? '계약 임박 ' + goneSoon + '명' : ''].filter(Boolean).join(' · ') + '</span>' + (short ? '<em>인원이 적어요</em>' : '') + '</div>';
      }).join('');
      var y = S.youth || {}, yp = (y.players || []).filter(function (p) { return p && p.name; }).slice().sort(function (a, b) { return (b.ovr || 0) - (a.ovr || 0); });
      var todo = seasonHomework(S);
      var html3 = k6([['계약 임박', exp.length + '명', '13개월 안에 만료'], ['평균 나이', avgAge != null ? num(avgAge, 1) + '세' : '–', '31세 이상 ' + old.length + '명'], ['21세 이하', young.length + '명', '이번 시즌 출전한 선수'], ['다음 이적 예산', esc(m.transferBudgetNext || m.transferBudget || '–'), m.transferBudgetNext ? '다음 시즌 예상' : m.transferBudget ? '지금 남은 예산' : ''], ['다음 주급 예산', esc(m.wageBudgetNext || m.wageBudget || '–'), m.wages ? '지금 주급 ' + m.wages : ''], ['임대 중', (m.loansOut || 0) + '명', '']]);
      html3 += '<div class="rvx-grid g3"><div class="rvx-col">' + card(done ? '여름에 할 일' : '미리 보는 숙제', '기록에서 뽑은 것만', todo.length ? '<ul class="rvx-todo">' + todo.map(function (t) { return '<li><i>' + t.i + '</i><div>' + t.h + '</div></li>'; }).join('') + '</ul>' : note('지금은 급한 숙제가 없어요.')) + rvSafe(function () { return homeworkCard(S, card); }, S) + (depth ? card('포지션별 인원', go('squad', 'LIVE 스쿼드'), '<div class="rvx-dps">' + depth + '</div>') : '') + '</div>'
        + '<div class="rvx-col">' + card('계약이 끝나 가는 선수', exp.length + '명 · ' + go('desk', '영입 데스크'), exp.length ? '<div class="rvx-prs">' + exp.slice(0, 12).map(function (z) { return who(z.p, (z.m < 1 ? '이번 달' : Math.round(z.m) + '개월') + ' · ' + (z.p.apps || 0) + '경기' + (z.p.rating ? ' ' + num(z.p.rating, 2) : '')); }).join('') + '</div>' + (exp.length > 12 ? note('외 ' + (exp.length - 12) + '명') : '') : note('13개월 안에 계약이 끝나는 선수가 없어요.')) + '</div>'
        + '<div class="rvx-col">' + card('세대교체', '31세 이상', old.length ? '<div class="rvx-prs">' + old.slice(0, 6).map(function (p) { return who(p, (p.apps || 0) + '경기' + (p.rating ? ' · ' + num(p.rating, 2) : '')); }).join('') + '</div>' : note('31세 이상 선수가 없어요.'))
        + card('자라는 선수', '21세 이하 · ' + go('youth', '유소년'), young.length ? '<div class="rvx-prs">' + young.slice(0, 6).map(function (p) { return who(p, (p.apps || 0) + '경기' + (p.rating ? ' · ' + num(p.rating, 2) : '')); }).join('') + '</div>' : (yp.length ? '<div class="rvx-prs">' + yp.slice(0, 6).map(function (p) { return '<div class="rvx-pr"><b>' + esc(cleanName(p.name)) + '</b><span>' + esc([p.pos, p.age ? p.age + '세' : ''].filter(Boolean).join(' · ')) + '</span><em>' + (p.grade ? esc(p.grade) + ' 등급' : '') + '</em></div>'; }).join('') + '</div>' : note('이번 시즌 출전한 21세 이하 선수가 없어요.')))
        + (y.previewValid && (y.previewTitle || y.previewText) ? card('유소년 인테이크', esc(y.previewStatus || ''), '<b class="rvx-yt">' + esc(y.previewTitle || '') + '</b>' + (y.previewText ? note(esc(y.previewText)) : '')) : '') + '</div></div>';
      return html3;
    }
    return '';
  }
  // The same cells drive the book and its self-contained SVG/PNG edition.
  // Position labels are presentation only. Formation and role selection keep the original keys.
  function reviewGroup(p) {
    if (p.keeper) return 'G';
    const pos = p.pos || p.poss;
    // Use the same order as the FM position labels. Missing roles are never strikers.
    const group = 'GDDDDDMMMMAMAA'[window.YG.fmRank642(pos)];
    return group || ({ SW: 'D', AM: 'M', FW: 'A', CF: 'A' })[String(pos || '').trim().toUpperCase()] || 'X';
  }
  function reviewPosition(v) { return daPos(v); }
  // season-homework-v1 (jacob 12-24 '작년 숙제'): what a recap says is still to do, as rows {k: kind, i, h: the line in 여름에 할 일, t/d: title and detail,
  // L: players, v: the figure that is marked a year later}. One list for the present season and for a kept one, so nothing new is stored:
  // last year's homework is read again from last year's own copy, also for seasons kept before this existed.
  const HW_LEFT = (S, p) => { let v = null; try { v = p.contract ? dkMonths(S, p.contract) : null; } catch (_) { } return v; };
  const HW_LINE = { G: ['골키퍼', 2], D: ['수비', 7], M: ['미드필더', 6], A: ['공격', 5] };
  const hwSquad = S => (S.squad || []).filter(p => p && p.name), hwStart = p => (p.starts || 0) >= 5, hwOld = S => hwSquad(S).filter(p => p.age >= 31 && hwStart(p)).sort((a, b) => b.age - a.age || (b.minutes || 0) - (a.minutes || 0));
  const hwGames = S => { const st = S.status || {}; return (st.won || 0) + (st.drawn || 0) + (st.lost || 0); };
  function seasonHomework(S) {
    const sq = hwSquad(S), st = S.status || {}, m = S.market || {}, y = S.youth || {}, n = hwGames(S), out = [], nm = p => esc(lastName(p.name));
    const names = (L, f) => L.slice(0, 3).map(f || nm).join(', ');
    const ends = sq.map(p => ({ p, m: HW_LEFT(S, p) })).filter(z => z.m != null && z.m >= 0 && z.m <= 13 && (hwStart(z.p) || (z.p.apps || 0) >= 8)).sort((a, b) => a.m - b.m || (b.p.minutes || 0) - (a.p.minutes || 0)).map(z => z.p);
    if (ends.length) out.push({ k: 'deal', i: '📝', L: ends, t: '주전급 ' + ends.length + '명 재계약', d: names(ends) + (ends.length > 3 ? ' 외 ' + (ends.length - 3) + '명' : ''), h: '주전급 <b>' + ends.length + '명</b>의 계약이 1년 안에 끝나요: ' + names(ends) + (ends.length > 3 ? ' 외' : '') });
    const thin = hwThin(S), old = hwOld(S);
    if (thin.length) out.push({ k: 'thin', i: '🧩', v: thin, t: thin.map(g => HW_LINE[g][0]).join(', ') + ' 자리 채우기', d: thin.map(g => HW_LINE[g][0] + ' ' + sq.filter(p => reviewGroup(p) === g).length + '명').join(', ') + '뿐이에요', h: '<b>' + thin.map(g => HW_LINE[g][0]).join(' · ') + '</b> 자리는 인원이 적어요' });
    if (old.length) out.push({ k: 'old', i: '⏳', L: old, t: '31세 이상 주전 ' + old.length + '명 뒤를 이을 선수', d: names(old, p => nm(p) + ' ' + p.age + '세'), h: '31세 이상 주전이 <b>' + old.length + '명</b>이에요: ' + names(old, p => nm(p) + '(' + p.age + ')') });
    if (n >= 5 && st.goalsAgainst / n >= 1.5) out.push({ k: 'ga', i: '🛡️', v: st.goalsAgainst / n, t: '실점 줄이기', d: '경기당 ' + num(st.goalsAgainst / n, 2) + '실점', h: '경기당 <b>' + num(st.goalsAgainst / n, 2) + '실점</b>이에요. 수비 보강을 생각해 볼 만해요' });
    if (n >= 5 && st.goalsFor / n < 1.1) out.push({ k: 'gf', i: '⚽', v: st.goalsFor / n, t: '골 넣어 줄 선수 찾기', d: '경기당 ' + num(st.goalsFor / n, 2) + '득점', h: '경기당 <b>' + num(st.goalsFor / n, 2) + '득점</b>이에요. 골을 넣어 줄 선수가 필요해요' });
    if (m.wageLeftRaw != null && m.wageLeftRaw < 0) out.push({ k: 'wage', i: '💸', t: '주급을 예산 안으로', d: '지금은 예산을 넘었어요', h: '주급이 예산을 넘었어요' });
    if (y.previewValid && y.previewTitle) out.push({ k: 'youth', i: '🌱', t: esc(y.previewTitle), d: '유소년 영입 소식', h: esc(y.previewTitle) });
    if (m.loansOut) out.push({ k: 'loan', i: '🔁', t: '돌아올 임대 선수 ' + m.loansOut + '명 자리 정하기', d: '임대가 끝나면 돌아와요', h: '임대 보낸 선수 <b>' + m.loansOut + '명</b>이 돌아올 예정이에요' });
    return out;
  }
  function hwThin(S) {   // no answer while any player's position is unknown
    const G = hwSquad(S).map(reviewGroup);
    return !G.length || G.includes('X') ? [] : Object.keys(HW_LINE).filter(g => G.filter(x => x === g).length < HW_LINE[g][1]);
  }
  let hwKept = {};
  function seasonMarks(S) {   // last year's list with a mark each: ok 1 done, .5 half, 0 not done, null not known yet. {why} when there is nothing to mark
    const d = state.data; if (!d || !S.season) return null;
    const yr = s => seasonSortKey(s) || (parseInt(String(s || '').replace(/\D/g, '').slice(0, 2), 10) || 0) + 2000, me = rvClubKey(S.club), Y = rvSeasons(d).filter(x => x.kind !== 'live' && yr(x.season) === yr(S.season) - 1), mine = Y.filter(x => rvClubKey(x.club) === me);
    const row = mine.find(x => x.kind === 'snap') || mine.find(x => x.kind === 'vault' && !x.page);
    const later = S._rvArchived ? '' : ' 올해 숙제부터 내년에 채점할게요.';
    if (!row) return { why: (!Y.length ? '작년 기록이 없어서 채점할 숙제가 없어요.' : mine.length ? '작년 결산은 요약만 남아 있어서 숙제를 알 수 없어요.' : '작년에는 ' + esc(Y[0].club || '다른 구단') + '에 있었어요.') + later };
    const key = [d.career, row.id].join('|');
    if (hwKept.key !== key) {
      // a season from the vault arrives later. Only its list is kept, not the whole copy, and it is read once
      const keep = P => { hwKept = { key, list: P ? seasonHomework(P).map(x => ({ ...x, L: (x.L || []).map(p => ({ id: p.id, name: p.name, contract: p.contract })) })) : null }; };
      if (row.kind === 'snap') keep(row.d);
      else { const V = window.YG.mods.rvault, got = V.open(d, row.id, () => { const g = V.open(d, row.id); if (g !== undefined) { keep(g && g.d); vaultDraw(); } }); if (got === undefined) return { why: '작년 숙제를 꺼내고 있어요.' }; keep(got && got.d); }
    }
    if (!hwKept.list) return { why: '작년 결산을 열지 못해서 숙제를 채점하지 못했어요.' };
    const sq = hwSquad(S), n = hwGames(S), st = S.status || {}, done = window.YG.reviewFinal(S), m = S.market || {}, now = p => sq.find(q => p.id != null && q.id === p.id) || sq.find(q => cleanName(q.name) === cleanName(p.name));
    const mark = {
      deal: x => { if (!sq.length) return [null, '']; const N = x.L.length, R = x.L.filter(p => { const q = now(p); return q && Date.parse(q.contract) > Date.parse(p.contract); }).length, g = x.L.filter(p => !now(p)).length, w = N - R - g; return [R === N ? 1 : R ? .5 : g || done ? 0 : null, [R ? (R === N ? '모두' : R + '명') + ' 재계약' : '', g ? g + '명은 떠남' : '', w ? w + '명은 그대로' : ''].filter(Boolean).join(', ')]; },
      thin: x => { if (sq.some(p => reviewGroup(p) === 'X')) return [null, '']; const left = hwThin(S).filter(g => x.v.includes(g)); return [!left.length ? 1 : left.length < x.v.length ? .5 : 0, x.v.map(g => HW_LINE[g][0] + ' ' + sq.filter(p => reviewGroup(p) === g).length + '명').join(', ')]; },
      old: x => { if (!sq.length || !done && n < 10) return [null, '']; const a = hwOld(S).length; return [a < x.L.length ? 1 : 0, a ? x.L.length + '명에서 ' + a + '명' + (a < x.L.length ? '으로' : '') : '이제 한 명도 없음']; },
      ga: x => n < 5 ? [null, ''] : [st.goalsAgainst / n < 1.5 ? 1 : st.goalsAgainst / n <= x.v - .1 ? .5 : 0, '경기당 ' + num(st.goalsAgainst / n, 2) + '실점'],
      gf: x => n < 5 ? [null, ''] : [st.goalsFor / n >= 1.1 ? 1 : st.goalsFor / n >= x.v + .1 ? .5 : 0, '경기당 ' + num(st.goalsFor / n, 2) + '득점'],
      wage: () => m.wageLeftRaw == null ? [null, ''] : m.wageLeftRaw < 0 ? [0, '아직 예산을 넘음'] : [1, '예산 안으로 들어옴'] };
    const list = hwKept.list.filter(x => mark[x.k]).map(x => { const [ok, say] = mark[x.k](x); return { k: x.k, t: x.t, d: x.d, ok, say: say || '아직 몰라요' }; });
    return list.length ? { season: row.season, pos: row.pos, done, list } : { why: '작년 결산에는 급한 숙제가 없었어요.' };
  }
  const HW_MARK = v => v === 1 ? ['up', '해냈어요'] : v === .5 ? ['', '절반'] : v === 0 ? ['dn', '못 했어요'] : ['', '아직'];
  function homeworkCard(S, card) {
    const K = seasonMarks(S); if (!K || !K.list) return '';
    return card('작년 숙제', esc(K.season) + ' 결산에 적어 둔 것', K.list.map(x => { const m = HW_MARK(x.ok); return '<div class="rvx-kv"><span>' + x.t + '</span><b><em class="' + m[0] + '">' + m[1] + '</em> ' + x.say + '</b></div>'; }).join(''));
  }
  // Reuse the shared image cache. Avoid a burst of simultaneous requests for the whole league.
  function reviewImages(root) {
    const slots=Array.from(root.querySelectorAll('[data-img]'));
    let offset=0;
    function loadGroup() {
      const live=matchOnNow();
      if (state.mode!=='report' || !root.isConnected || offset>=slots.length) return;
      const group=slots.slice(offset, offset+=3).filter(e=>e.isConnected);
      if (!group.length) return;
      // A cache hit completes synchronously. Yield between groups even on a return visit.
      rcLoadImages({querySelectorAll:()=>group},()=>{
        if (offset<slots.length) setTimeout(loadGroup,live?200:0);
      });
    }
    // live-look-v1 (PC 12-26: a recap opened during a match had grey shields only): club crests come too, a few at a time; faces wait for the end
    if(matchOnNow())for(let i=slots.length;i--;)if(!slots[i].matches('.yb-emblem'))slots.splice(i,1);
    if(slots.length)requestAnimationFrame(loadGroup);
  }
  function reviewTeam(S, team, id) {
    const label=esc(String(team||'—')), own=team===S.club;
    const url=own && S.hasCrest && S.club===state.data?.club ? '/img/crest?v='+encodeURIComponent(S.club) :
      Number.isSafeInteger(Number(id)) && Number(id)>0 ? '/img/club/'+Number(id) : null;
    return '<span class="yb-club"><i class="yb-emblem" aria-hidden="true"'+(url?' data-img="'+esc(url)+'"':'')+'></i><b>'+label+'</b></span>';
  }
  function bookPage(S,key,mode,choices) {
    const dense=mode==='data', share=mode==='share', done=window.YG.reviewFinal(S);
    const text=x=>esc(String(x??'')), has=x=>Number.isFinite(x), fmt=x=>has(x)?x.toLocaleString('ko-KR'):'—';
    const pc=(x,n)=>n>0&&has(x)?Math.max(0,Math.min(100,x/n*100)):0;
    const signed=x=>has(x)?(x>0?'+':'')+x:'—';
    const row=(...cells)=>'<div class="yb-row">'+cells.filter(c=>c!==null).map(c=>'<span>'+c+'</span>').join('')+'</div>';
    const block=(title,sub,body,n=6,kind='')=>body?`<section class="yb-box ${kind}" style="--span:${n}"><div class="yb-cap"><b>${text(title)}</b><span>${text(sub)}</span></div><div class="yb-body">${body}</div></section>`:'';
    const sorted=(value,html)=>({sort:value,html});
    const cell=t=>t?.html!==undefined?'<td data-sort="'+text(t.sort)+'">'+t.html+'</td>':'<td>'+t+'</td>';
    const grid=(heads,rows,cls='')=>rows.length?`<div class="yb-scroll"><table class="yb-grid ${cls}"${share?' data-own-sort':''}><thead><tr>${heads.map(t=>(share?'<th>':'<th tabindex="0">')+text(t)+'</th>').join('')}</tr></thead><tbody>${rows.map(([cells,c,k])=>`<tr class="${c||''}" ${k||''}>${cells.map(cell).join('')}</tr>`).join('')}</tbody></table></div>`:'';
    const bar=(x,n,c='mint')=>`<i class="yb-track"><i class="yb-${c}" style="width:${pc(x,n)}%"></i></i>`;
    const tag=(x,c='mint')=>`<b class="yb-tag yb-${c}">${text(x)}</b>`;
    const chip=x=>tag(({W:'승',D:'무',L:'패'})[x]||'·',x==='W'?'mint':x==='L'?'red':'blue');
    const chips=a=>'<div class="yb-chips">'+a.map(chip).join('')+'</div>';
    const small=x=>'<small>'+text(x)+'</small>';
    const large=x=>'<strong class="yb-big">'+text(x)+'</strong>';
    const pair=(a,b,together=false)=>'<div class="yb-pair"'+(together?' data-sort-pair':'')+'>'+a+b+'</div>';
    const st=S.status||{}, r=S.records||{}, rows=(S.table?.length?S.table:S._tableShow||[]).filter(t=>t&&has(t.pos)).slice().sort((a,b)=>a.pos-b.pos);
    const cached=!!S._tableOld&&(!S.table?.length||S._rvArchived), mine=rows.find(t=>t.mine), own=mine||{};
    const pos=(cached?st.position:own.pos)||own.pos||st.position, pts=(cached?st.points:own.points)??own.points??st.points;
    const teams=st.size||rows.length, full=teams>1&&rows.length===teams&&!!mine;
    const gf=(cached?st.goalsFor:own.gf)??own.gf??st.goalsFor, ga=(cached?st.goalsAgainst:own.ga)??own.ga??st.goalsAgainst;
    const played=st.played??own.played, total=has(played)&&has(st.remaining)?played+st.remaining:0;
    const rounds=(S.chart?.rounds||[]).filter(t=>has(t?.round)).slice().sort((a,b)=>a.round-b.round);
    const who=p=>`<span class="yb-who" title="${text(p.name)}">${text(p.name)}</span>`;
    const club=(name,logo)=>reviewTeam(S,name,logo??rows.find(t=>t.team===name)?.logo);
    const form=String(own.form||st.form||'').toUpperCase().split('').filter(c=>'WDL'.includes(c)).slice(-5);
    function line(source,k,tint,short=false) {
      const a=source.filter(t=>has(t[k])&&(k!=='pos'||t[k]>0));if(!a.length)return '';
      const vals=a.map(t=>t[k]), low=Math.min(...vals), high=Math.max(...vals);
      const first=source[0].round, last=source[source.length-1].round, width=short?150:dense?760:share?590:460, h=short?36:dense?132:154;
      const dx=short?5:45,dy=short?6:38, color=tint==='gold'?'#ffcf75':'#68e3d5';
      const points=a.map(t=>[last===first?width/2:dx+(width-2*dx)*(t.round-first)/(last-first),dy+(h-2*dy)*(high===low?0.5:(k==='pos'?t[k]-low:high-t[k])/(high-low))]);
      const change=vals.findIndex((v,i)=>k==='pos'&&i>0&&i<vals.length-1&&v>vals[i-1]&&v>vals[i+1]&&a[i+1].round-a[i-1].round===2);
      let art=short?'':[dy,h/2,h-dy].map(y=>`<path stroke="#324c65" d="M${dx} ${y} H${width-dx}"/>`).join('');
      const breaks=points.map(([x,y],i)=>i&&a[i].round-a[i-1].round>1?'M'+points[i-1].join(' ')+'L'+x+' '+y:'').join('');
      if(breaks)art+='<path d="'+breaks+'" fill="none" stroke="'+color+'" stroke-dasharray="4 4" stroke-width="2"/>';
      const path=points.map(([x,y],i)=>(!i||a[i].round-a[i-1].round>1?'M':'L')+x+' '+y).join(' ');
      art+=`<path d="${path}" fill="none" stroke="${color}" stroke-width="2.5"/>`;
      points.forEach(([x,y],i)=>{
        const turning=i===change, c=turning?'#ffcf75':color;
        if(!short&&(a.length<=14||i===0||i===a.length-1||turning||a[i-1]?.round+1!==a[i].round||a[i+1]?.round-1!==a[i].round)){
          art+=`<circle cx="${x}" cy="${y}" r="4" fill="#0f2136" stroke="${c}" stroke-width="2.5"/>`;
          if(i===0||i===a.length-1||turning&&x>90&&x<width-90)art+=`<text x="${x}" y="${turning?y+19:y-10}" font-size="${dense?15:14}" stroke="#10233a" stroke-width="4" paint-order="stroke" font-weight="bold" text-anchor="middle" fill="${c}">${turning?text(a[i].round)+'R 반등 전 · ':''}${vals[i]}${k==='pos'?'위':'점'}</text>`;
        }else if(i===a.length-1)art+=`<circle cx="${x}" cy="${y}" r="3" fill="${c}"/>`;
      });
      return `<svg class="${short?'yb-spark':'yb-flow'}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${h}" role="img" aria-label="${first}–${last}R ${k==='pos'?'순위':'승점'}">${art}</svg>`;
    }
    function table(list,smallTable=false){
      const cols=[['경기','played'],['승','won'],['무','drawn'],['패','lost'],['득','gf'],['실','ga'],['득실','gd'],['승점','points']].filter(([l,k])=>(!smallTable||['played','gd','points'].includes(k))&&list.some(t=>has(t[k])));
      return grid(['순위','구단',...cols.map(c=>c[0])],list.map(t=>[[tag(t.pos,({champion:'gold',up:'mint',playoff:'blue',down:'red'})[t.zone]||'normal'),club(t.team,t.logo),...cols.map(([l,k])=>k==='gd'?signed(has(t.gf)&&has(t.ga)?t.gf-t.ga:t[k]):fmt(t[k]))],t.mine?'yb-picked':'']),'yb-league');
    }
    const around=(n)=>{const i=Math.max(0,Math.min(rows.length-n,rows.indexOf(mine)-Math.floor(n/2)));return rows.slice(i,i+n);};
    function targetRow(){
      if(!mine)return null;
      const zone=rows.filter(t=>['up','promotion'].includes(t.zone)&&has(t.points)&&t!==mine), at=rows.indexOf(mine);
      return (mine.zone==='up'||mine.zone==='promotion'||mine.zone==='champion'?(rows.slice(0,at).filter(t=>has(t.points)).pop()||rows.slice(at+1).find(t=>has(t.points))):zone.pop())||rows.slice(0,at).filter(t=>has(t.points)).pop()||rows.slice(at+1).find(t=>has(t.points));
    }
    function split(n){
      return block('홈과 원정','별도 경기 기록',grid(['구분','승률','경기','승','무','패','득점','실점'],['home','away'].filter(k=>r[k]?.played).map(k=>[[k==='home'?'홈':'원정',sorted(has(r[k].won)?r[k].won/r[k].played:null,has(r[k].won)?bar(r[k].won,r[k].played,k==='home'?'mint':'blue'):'—'),...['played','won','drawn','lost','gf','ga'].map(c=>fmt(r[k][c]))]])),n);
    }
    function comparison(){
      const note=t=>'<p class="yb-c-note">'+text(t)+'</p>';
      const frame=(view,body)=>`<div class="yb-deck yb-c yb-c-${view}"><div class="yb-layout">${body}</div></div>`;
      const value=(n,unit='')=>has(n)?fmt(n)+unit:'—';
      if(mode==='standings'){
        if(played===0)return note('개막 전이에요. 리그 첫 경기 후 순위와 승점 차를 비교할 수 있어요.');
        if(!mine||!has(pts)||rows.length<2)return note('우리 팀과 상대의 순위표가 도착하면 승점 차와 홈·원정 성적을 비교할 수 있어요.');
        const leader=rows.find(t=>t.pos===1&&has(t.points)), target=targetRow();
        const ref=state.rvGoal&&target?target:leader||target;
        const race=around(7);
        if(ref&&!race.includes(ref))race.splice(ref.pos<pos?0:race.length-1,1,ref);
        const panel=block('순위 경쟁',cached?(S._tableOld||'저장본')+' 기준':S.division,table(race),7);
        const swap=(goal,label)=>`<button type="button" data-yb-gap="${goal?'goal':'top'}" aria-pressed="${ref===(goal?target:leader)}">${label}</button>`;
        const ceiling=ref?Math.max(1,...race.filter(t=>has(t.points)).map(t=>Math.abs(t.points-ref.points))):1;
        const gaps=ref?race.map(t=>{
          const diff=t.points-ref.points;
          return `<div class="yb-c-gap ${t.mine?'yb-picked':''}"><span title="${text(t.team)}">${text(t.team)}</span>${has(t.points)?bar(Math.abs(diff),ceiling,t.mine?'gold':diff>0?'blue':'mint')+'<b>'+signed(diff)+'점</b>':small('아직 없음')}</div>`;
        }).join(''):'';
        const buttons=leader&&target&&leader!==target?'<div class="yb-c-swap">'+swap(false,'선두')+swap(true,'목표선')+'</div>':'';
        const gapCard=block('승점 차',ref?ref.team+' 기준':'',buttons+gaps,5,'yb-c-gaps');
        const targetCard=target&&!cached?block('목표선',target.team+' · '+target.pos+'위',
          row(large(Math.abs(target.points-pts)+'점'),small(target.points===pts?'승점 동률':target.points>pts?'뒤져요':'앞서요'),tag(pos+'위　'+pts+'점','gold'))+
          '<div class="yb-gauge">'+bar(pts-Math.min(pts,target.points)+3,Math.abs(pts-target.points)+5,'gold')+
          '<i style="left:'+pc(target.points-Math.min(pts,target.points)+3,Math.abs(pts-target.points)+5)+'%"></i></div>'+
          (form.length?row(small('최근 '+form.length+'경기'),chips(form)):''),4):'';
        const sample=rounds.slice(-12), count=sample.length;
        const mini=(k,title,color)=>{
          const a=sample.filter(t=>has(t[k])&&(k!=='pos'||t.pos>0));
          return a.length?'<div>'+row(small(title),tag(fmt(a[a.length-1][k])+(k==='pos'?'위':'점'),color))+line(a,k,color)+row(small(a[0].round+'R'),small(a[a.length-1].round+'R'))+'</div>':'';
        };
        const paths=mini('pos','순위','mint')+mini('points','누적 승점','gold');
        const range=count?sample[0].round+'–'+sample[count-1].round+'R':'';
        const trend=block('시즌 흐름',range+(S.chart?.teams&&teams&&S.chart.teams!==teams?' · 대회 규모 다름':''),paths?'<div class="yb-pair">'+paths+'</div>':'',4,'yb-c-trend');
        return frame('standings',panel+gapCard+targetCard+split(4)+trend);
      }
      const d=state.data||S, club=rvClubKey(S.club), yr=seasonSortKey(S.season);
      if(!club||!yr)return note('시즌과 구단을 확인할 수 있을 때 비교가 열려요.');
      const same=x=>!!x&&rvClubKey(x.club)===club;
      const sameDiv=(a,b)=>!!a&&!!b&&rvClubKey(a)===rvClubKey(b);
      const gd=(a,b)=>has(a)&&has(b)?a-b:null;
      const history=new Map();
      function collect(x){
        if(!same(x)||x.current)return;
        const y=seasonSortKey(x.season);if(!y||y>=yr)return;
        const item=history.get(y)||{season:x.season,year:y,club:S.club};
        if(item.division&&x.division&&!sameDiv(item.division,x.division)){item.ambiguous=true;return;}
        if(x.division)item.division=x.division;
        if(x.outcome)item.outcome=x.outcome;
        const p=x.pos||parseInt(x.position,10);if(p>0&&has(p))item.pos=p;
        for(const k of ['played','points','gf','ga'])if(has(x[k]))item[k]=x[k];
        item.gd=gd(item.gf,item.ga);
        history.set(y,item);
      }
      (d.careerSeasons||[]).forEach(collect);
      (d.seasonLines||[]).forEach(collect);
      function snapshot(x){
        const status=x.status||{}, t=x._tableOld?{}:(x.table||[]).find(q=>q.mine)||{};
        return {season:x.season,year:seasonSortKey(x.season),club:x.club,division:x.division,played:status.played??t.played,
          pos:t.pos||status.position,points:t.points??status.points,gd:gd(t.gf??status.goalsFor,t.ga??status.goalsAgainst)??t.gd,snap:x};
      }
      for(const o of choices||[]){
        if(o.kind!=='snap'||!same(o)||!o.d||!window.YG.reviewFinal(Object.assign({_rvArchived:true},o.d)))continue;
        const q=snapshot(o.d);if(q.year>=yr||!q.year||!same(q))continue;
        const prev=history.get(q.year)||{};
        history.set(q.year,Object.assign(prev,Object.fromEntries(Object.entries(q).filter(([,v])=>v!=null&&v!==''))));
      }
      const previous=[...history.values()].filter(x=>!x.ambiguous).sort((a,b)=>b.year-a.year);
      if(!previous.length)return note('이 구단의 지난 시즌 자료가 아직 없어요. 두 시즌의 기록이 모이면 비교할 수 있어요.');
      const live=snapshot(S), last=previous[0], prior=last.snap||{};
      const at=live.played, pastChart=prior.chart||{};
      // A chart point contains position and points only. Never attach end-of-year totals to that point.
      const comparable=last.year===yr-1&&sameDiv(last.division,live.division)&&(!prior.status?.size||!st.size||prior.status.size===st.size);
      const chartMatches=!pastChart.teams||!prior.status?.size||pastChart.teams===prior.status.size;
      const point=!done&&at>0&&comparable&&chartMatches&&(pastChart.rounds||[]).find(t=>t.round===at&&(t.pos>0||has(t.points)));
      let a,b,message,liveLeaders,oldLeaders,context;
      function leagueSample(item,n){
        if(!item.played||n>item.played)return null;
        const all=perfAll({career:d.career,club:item.club,season:item.season})?.games||[];
        const league=all.filter(g=>g.league===true).sort((x,y)=>String(x.date).localeCompare(String(y.date)));
        if(league.length!==item.played||new Set(league.map(g=>g.date)).size!==league.length)return null;
        const windowRows=league.slice(0,n);
        if(windowRows.some(g=>!g.date||!has(g.gf)||!has(g.ga)))return null;
        const players=new Map();
        if(windowRows.every(g=>!g.multi&&g.ps?.length)){
          for(const g of windowRows)for(const p of g.ps){
            if(!p.n)continue;
            const id=[p.id,p.n].join("|"), entry=players.get(id)||{name:p.n,goals:0,assists:0,apps:0};
            entry.goals+=p.g||0;entry.assists+=p.a||0;entry.apps++;players.set(id,entry);
          }
        }
        return {gd:windowRows.reduce((v,g)=>v+g.gf-g.ga,0),players:[...players.values()]};
      }
      if(point){
        a={...last,played:at,pos:point.pos,points:point.points,gd:null,outcome:''};b=live;
        const old=leagueSample(last,at), current=leagueSample(live,at);
        a.gd=old?.gd;oldLeaders=old?.players;liveLeaders=current?.players;
        context='같은 시점 · 리그 '+at+'경기';
        message=context+' 기준이에요. 확인된 항목끼리만 차이를 계산해요.';
      }else{
        a=done?last:previous[1];b=done?live:last;
        context='완료 시즌';
        if(!a)return note(played===0?'개막 전이에요. 비교할 수 있는 완료 시즌은 한 개뿐이에요.':'같은 시점 자료가 없어요. 완료된 두 시즌이 모이면 최종 기록끼리만 비교해요.');
        message=done?'두 시즌의 최종 기록을 비교해요.':'같은 시점 자료가 없어 완료된 두 시즌의 최종 기록만 비교해요.';
        if(!sameDiv(a.division,b.division))message+=' 리그가 다르거나 불명확해 증감은 표시하지 않아요.';
        function playerList(item){
          if(item.snap?.squad?.length)return {source:'야고비',list:item.snap.squad};
          if(d.pastOff||!same(d.past))return null;
          const list=[];
          for(const p of d.past.players||[]){
            const q=(p.s||[]).find(v=>v[0]===item.season);
            if(q&&q[2]>0)list.push({name:p.name,apps:q[2],goals:q[3],assists:q[4]});
          }
          // Fable S-1: a few players with read FM careers are not the season's squad
          return list.length>=11?{list,source:'FM 선수 경력'}:null;
        }
        const first=playerList(a), second=playerList(b);
        if(first&&second&&first.source===second.source){oldLeaders=first.list;liveLeaders=second.list;context=first.source+' · 확인된 선수';}
      }
      const canCompare=sameDiv(a.division,b.division);
      const delta=(old,now,reverse=false)=>{
        if(!canCompare||!has(old)||!has(now))return small('비교 제외');
        const d=(now-old)*(reverse?-1:1);
        return tag(d===0?'같음':(d>0?'▲ ':'▼ ')+Math.abs(d),d===0?'blue':d>0?'mint':'red');
      };
      const metrics=[['순위','pos','위'],['승점','points','점'],['득실차','gd',''],['경기','played','경기']].filter(([,k])=>has(a[k])||has(b[k]));
      const missing=[['승점','points'],['득실차','gd']].filter(([,k])=>!has(a[k])||!has(b[k])).map(([l])=>l);
      const coverage=missing.length?'<div class="yb-c-cover">'+small(missing.join(' · ')+' 자료가 부족해 그 항목은 비교하지 않아요.')+'</div>':'';
      const summary=block('리그 기록',point?'같은 시점':'최종 기록',grid(['항목',a.season,b.season,'변화'],metrics.map(([label,k,u])=>[[text(label),value(a[k],u),value(b[k],u),delta(a[k],b[k],k==='pos')]]),'yb-c-metrics')+coverage,5,'yb-c-summary');
      const series=previous.slice(0,5).reverse().concat(done?[live]:[]).filter(x=>x.pos>0);
      function graph(){
        if(!series.length)return '';
        const high=Math.max(2,...series.map(q=>q.pos));
        const path=series.map((q,i)=>[series.length<2?300:52+496*i/(series.length-1),40+87*(q.pos-1)/(high-1)]);
        let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 175" role="img" aria-label="시즌별 최종 순위">';
        for(const y of [40,83,127])svg+='<path d="M24 '+y+' H576" stroke="#34516f"/>';
        path.forEach(([x,y],i)=>{
          const q=series[i], before=series[i-1], selected=q.year===b.year;
          if(i&&q.year===before.year+1)svg+=`<path d="M${path[i-1].join(' ')} L${x} ${y}" stroke="${sameDiv(before.division,q.division)?'#65dfd1':'#bfcede'}" stroke-width="2.5" ${sameDiv(before.division,q.division)?'':'stroke-dasharray="7 7"'}/>`;
          svg+=`<g fill="${selected?'#ffce74':'#e9f2fc'}" font-size="14" font-weight="700" text-anchor="middle"><circle cx="${x}" cy="${y}" r="5" stroke="${selected?'#ffce74':'#65dfd1'}" stroke-width="3" fill="#11243b"/><text x="${x}" y="${y-12}">${text(q.pos)}위</text><text x="${x}" y="161">${text(q.season)}</text></g>`;
        });
        return svg+'</svg>';
      }
      const title=point?'같은 경기 수의 리그 기록':'시즌별 최종 순위';
      const plot=point?'<div class="yb-pair">'+[a,b].map(t=>{
        const c=t.snap.chart||{}, valid=!c.teams||!t.snap.status?.size||c.teams===t.snap.status.size;
        const lines=valid?(c.rounds||[]).filter(x=>x.round<=at&&x.pos>0):[];
        return '<div>'+row(text(t.season),small(t.division))+(lines.length?line(lines,'pos',t===a?'mint':'gold'):row(small('순위'),tag(value(t.pos,'위'),'gold')))+'</div>';
      }).join('')+'</div>':graph();
      const chart=block(title,point?at+'경기 기준':'리그 변경은 점선',plot,7,'yb-c-graph');
      const leaders=(oldLeaders||[]).length&&(liveLeaders||[]).length?['goals','assists'].map(k=>{
        const pick=list=>list.filter(p=>p.apps>0&&has(p[k])).sort((p,q)=>q[k]-p[k]||q.apps-p.apps)[0];
        const first=pick(oldLeaders), second=pick(liveLeaders);
        if(!first||!second)return '';
        const show=(p,c)=>'<div>'+row(who(p),'<b>'+fmt(p[k])+'</b>')+bar(p[k],Math.max(first[k],second[k]),c)+'</div>';
        return '<div class="yb-c-top">'+small(k==='goals'?'득점':'도움')+show(first,'blue')+show(second,'gold')+delta(first[k],second[k])+'</div>';
      }).join(''):'';
      const top=block('선수 TOP 비교',context,leaders?row(small(a.season),small(b.season))+leaders:'',7);
      const badge=t=>'<div>'+small(t.season+'　·　'+(t.division||'리그 모름'))+(t.pos?large(t.pos+'위'):'')+(t.outcome?tag(t.outcome,'mint'):has(t.points)?tag(t.points+'점','blue'):'')+'</div>';
      const pairCard=block('두 시즌의 구단 성적',S.club,pair(badge(a),badge(b)),top?5:12,'yb-c-badges');
      if(!leaders)message+=' 같은 기준으로 확인되는 선수 TOP 기록은 없어요.';
      return frame('previous',note(message)+(chart||'')+summary+top+pairCard);
    }
    if(mode==='standings'||mode==='previous')return comparison();
  }
  function daPos(code){
    const names={GK:'골키퍼',LB:'왼쪽 풀백',RB:'오른쪽 풀백',CB:'중앙 수비수',LWB:'왼쪽 윙백',RWB:'오른쪽 윙백',CDM:'수비형 미드필더',CM:'중앙 미드필더',LM:'왼쪽 미드필더',RM:'오른쪽 미드필더',CAM:'공격형 미드필더',LW:'왼쪽 윙어',RW:'오른쪽 윙어',ST:'스트라이커'};
    const raw=String(code||'').trim();
    return names[posName(raw.split(',')[0].replace(/[()\s]/g,'').toUpperCase())]||(/^[가-힣 ]+$/.test(raw)?raw:'—');
  }
  // recap-fit-v1: the everyday name of a competition for narrow columns
  function compShort(c){
    c=String(c||'').trim();
    const en=[[/champions league/i,'챔피언스리그'],[/europa league/i,'유로파리그'],[/conference league/i,'컨퍼런스리그'],[/^(the )?(emirates )?fa cup$/i,'FA컵'],[/^(efl|carabao|league) cup$/i,'리그컵']].find(x=>x[0].test(c));
    return en?en[1]:c.replace(/^UEFA\s*/i,'').replace(/(유로파|챔피언스|컨퍼런스)\s+리그/,'$1리그').replace(/^FA\s+컵/,'FA컵');
  }
  function daLeague(S){
    const st=S.status||{}, mine=(S.table?.length?S.table:S._tableShow||[]).find(t=>t?.mine||t?.team===S.club);
    const t=mine?{...mine}:{...st,pos:st.position,gf:st.goalsFor,ga:st.goalsAgainst};
    if(![t.won,t.drawn,t.lost].every(Number.isFinite)||t.won+t.drawn+t.lost!==t.played){
      t.won=t.drawn=t.lost=null;
      if(!mine)t.gf=t.ga=null;
    }
    return t;
  }
  // A single, private snapshot. Never persist a score in live.json, the archive or the drawer.
  // The report is the only consumer; calculation, redistribution and XI selection all belong to Core.
  let meritCache, meritWatch;
  function meritKey(S){
    return JSON.stringify([S.career,S.club,S.season,S.gameDateRead??S.gameDate,S.status?.played,
      !!(S._rvPending||S.seasonComplete),S.updated,state.liveFull?.fv]);
  }
  // merit-keep-v1: while FM is read again the last grades of the same club, season and number of matches stay, so the 티어표 neither turns into ratings nor disappears
  const meritBase=S=>JSON.stringify([S.career,S.club,S.season,S.status?.played]);
  function meritCurrent(S){
    if(!S||S._rvArchived||!meritCache)return null;
    return meritCache.key===meritKey(S)&&meritCache.data||(meritCache.last?.base===meritBase(S)?meritCache.last.data:null);
  }
  function meritLoad(S,v){
    const key=meritKey(S);
    if(meritCache?.key===key||typeof fetch!=='function')return;
    const ticket=meritCache={key,base:meritBase(S),last:meritCache?.data?meritCache:meritCache?.last};
    fetch('/api/season-merit',{cache:'no-store'}).then(r=>r.ok&&r.status!==204?r.json():null).then(x=>{
      if(!x||ticket!==meritCache||!Array.isArray(x.players)||!x.players.length||matchOnNow())return;
      // merit-raw-v1: the server sends FM's own career text; S.career can be the id of an older file name of this career (app.js careerAlias), S.careerRaw keeps FM's text
      // merit-raw-v2: a career split by club (app.js careerSplit) carries '#club' behind FM's text, in careerRaw too
      if(['club','season'].some(k=>String(x[k]??'')!==String(S[k]??''))||![x.career??'',x.career+'#'+S.club].includes(String(S.careerRaw??S.career??'')))return;
      // fmDay can advance the dashboard's clock before the next full squad snapshot.
      if((x.gameDate??'')!==(S.gameDateRead??S.gameDate??''))return;
      if(x.played!=null&&S.status?.played!=null&&x.played!==S.status.played)return;
      const unique=(map,k,p)=>map.set(k,map.has(k)?null:p);
      const nameKey=p=>rvClubKey(cleanName(p.name));
      const ids=new Map(),names=new Map(),squad=new Map();
      const players=x.players.filter(p=>p?.id!=null&&p.name);
      for(const p of players){unique(ids,String(p.id),p);unique(names,nameKey(p),p);}
      for(const p of S.squad||[])if(p?.name)unique(squad,nameKey(p),p);
      const find=p=>{
        if(!p?.name)return;
        const k=nameKey(p),id=String(p.id??'');
        if(id&&ids.has(id)){const q=ids.get(id);return q&&nameKey(q)===k?q:null;}
        const q=names.get(k);
        return q&&squad.get(k)&&(!id||String(q.id).startsWith('row-'))?q:null;
      };
      const live=new Map();
      for(const p of S.squad||[]){const q=find(p);if(q)unique(live,q,p);}
      const order=(a,b)=>a===b?0:a<b?-1:1;
      const ranked=players.filter(p=>Number.isFinite(p.score)&&p.grade).sort((a,b)=>
        b.score-a.score||order(a.name,b.name)||order(a.id,b.id));
      const shapes=(x.shapes||[]).filter(t=>t?.name&&t.slots?.length===11);
      ticket.last=null;ticket.data={players,ids,find,live,ranked,shapes,pending:x.pending,mode:shapes.length?'score':'usual',index:0,slot:-1};
      if(state.mode==='report'&&state.rvSeason==='live'&&meritCurrent(state.data)&&!state.daDetail&&!state.rvCompare&&
        ['home','players'].includes(state.rvPage||'home')){
        v.removeAttribute('data-sig');
        renderReview(state.data);
      }
    }).catch(()=>{}); // Older servers and an unavailable snapshot keep the original report.
  }
  function meritGrade(p){
    if(!p?.grade||!Number.isFinite(p.score))return '—';
    return '<strong class="merit-grade" data-band="'+esc(p.grade[0])+'">'+esc(p.grade)+'</strong>';
  }
  function meritDistribution(M){
    // players out on loan have their own box; counting them here made 25 beside a squad table of 23
    const own=M.ranked.filter(p=>!p.loan),groups=['S','A','B','C','D','F'].map(k=>[k,own.filter(p=>p.grade[0]===k).length]);
    const chips=groups.filter(([k,n])=>k!=='F'||n).map(([k,n])=>
      '<span data-band="'+k+'" style="--n:'+n+'"><b>'+k+'</b>'+n+'</span>').join('');
    return '<div class="merit-dist"><span>등급 분포</span><small>'+(M.pending?'진행 중':'최종')+
      ' · '+own.length+'명</small><div>'+chips+'</div></div>';
  }
  function meritAttr(S,M,p){
    const q=M.live.get(p);
    return q?daPerson(S,q):' tabindex="0" role="button" data-merit-id="'+esc(p.id)+'"';
  }
  function meritTop(S,M){
    if(!M?.ranked.length)return '';
    const top=M.ranked.filter(p=>!p.loan).slice(0,3);   // out on loan: their own box, like in FM
    return '<div class="merit-top"><b>이번 시즌 최고 등급 '+top.length+'명</b>'+
      (M.pending?'<span>진행 중</span>':'')+top.map(p=>'<button type="button"'+meritAttr(S,M,p)+'>'+
        meritGrade(p)+'<span>'+esc(cleanName(p.name))+'</span><b>'+p.score+'점</b></button>').join('')+'</div>';
  }
  function meritDetail(M,p){
    const fmt=n=>Number.isFinite(n)?Number(n.toFixed(2)).toString():'—';
    const marks=r=>'<b>'+fmt(r.value)+'</b> / '+fmt(r.max);
    const has=Number.isFinite(p.score);
    const head='<header>'+meritGrade(p)+'<div><strong>시즌 평가</strong>　'+esc(cleanName(p.name))+
      '<span>'+esc([p.loan?p.club:null,p.group,M.pending?'진행 중':'최종'].filter(Boolean).join(' · '))+
      '</span></div><b>'+daNum(p.score,'점')+'</b></header>';
    const parts=(p.parts||[]).filter(x=>Number.isFinite(x.value)&&x.max>0).map(r=>
      '<div><span>'+esc(r.label)+'</span><i><i style="width:'+Math.min(100,Math.max(0,100*r.value/r.max))+
      '%"></i></i><span>'+marks(r)+'</span></div>').join('');
    const stats=(p.metrics||[]).filter(r=>r.actual!=null&&r.benchmark!=null&&r.max>0);
    const table=stats.length?'<div class="merit-facts">'+daTable(['개인 기록','실제','비교 기준','점수'],
      stats.map(r=>[esc(r.label),esc(r.actual),esc(r.benchmark),marks(r)]))+'</div>':'';
    const reasons=(p.reasons||[]).map(t=>'<li>'+esc(t)+'</li>').join('');
    return '<section class="merit-detail">'+head+(has?'<h3>왜 이 등급?</h3><div class="merit-split"><div class="merit-marks">'+
      parts+'</div>'+table+'</div>':'')+(reasons?'<ul>'+reasons+'</ul>':has?'':'<p>점수를 매길 출전 기록이 없어요.</p>')+'</section>';
  }
  // Let the existing data-pid handler open the real card. Its profile and tab content
  // can be replaced after the optional dashboard loads. Observe only until it closes.
  function meritDrawer(M,p){
    const drawer=$('drawer'),card=$('drawerCard');
    if(!drawer||!card||typeof MutationObserver==='undefined')return;
    meritWatch?.disconnect();
    const observer=meritWatch=new MutationObserver(()=>{
      if(drawer.hidden||state.mode!=='report'||state.rvSeason!=='live'||matchOnNow()||meritCurrent(state.data)!==M){
        observer.disconnect();return;
      }
      if(M.find(state.player)!==p||card.querySelector('.merit-detail'))return;
      const tabs=card.querySelector('.pd-tabs');
      if(!tabs)return;
      tabs.insertAdjacentHTML('afterend',meritDetail(M,p));
      card.scrollTop=0;
    });
    observer.observe(drawer,{attributes:true,attributeFilter:['hidden']});
    observer.observe(card,{childList:true});
  }
  function meritLoans(S,M){
    const loans=M.players.filter(p=>p.loan);
    if(!loans.length)return '';
    const body=loans.map(p=>{
      const recorded=[p.apps,p.rating,p.goals,p.assists].some(Number.isFinite);
      const line=recorded?'<td>'+daNum(p.apps)+'</td><td>'+daNum(p.rating,'',2)+'</td><td>'+
        daNum(p.goals)+' / '+daNum(p.assists)+'</td>':'<td colspan="3" class="merit-missing">기록 없음</td>';
      return '<tr'+meritAttr(S,M,p)+'><td>'+daWho(p)+'</td><td>'+esc(p.club||'—')+'</td><td>'+esc(p.league||'—')+'</td>'+
        line+'<td class="merit-score">'+daNum(p.score)+'</td><td>'+meritGrade(p)+'</td></tr>';
    }).join('');
    return daPanel('임대 간 선수',loans.length+'명 · 임대 구단 기록',
      '<table data-own-sort><thead><tr><th>선수</th><th>임대 구단</th><th>리그</th><th>출전</th><th>평점</th><th>골 / 도움</th><th>점수</th><th>등급</th></tr></thead><tbody>'+
      body+'</tbody></table>','merit-loans');
  }
  function meritPitch(S,M){
    const shape=M.shapes[M.index], scoring=M.mode==='score'&&shape;
    const tab=(key,label)=>'<button type="button" data-merit-mode="'+key+'" aria-pressed="'+(M.mode===key)+'">'+label+'</button>';
    const tabs=tab('usual','결산 베스트 11')+(M.shapes.length?tab('score','점수 베스트 11'):'');
    const units=new Map(),seen=new Set();
    let title,options='',choices='',hint='';
    if(scoring){
      title='<strong>'+esc(shape.name)+'</strong><b>합계 '+daNum(shape.total,'점')+'</b><span>'+
        (M.index===0?'추천 · ':'')+daNum(shape.filled)+' / 11명</span>';
      options='<div class="merit-options">'+M.shapes.map((t,i)=>'<button type="button" data-merit-shape="'+i+
        '" aria-pressed="'+(i===M.index)+'" title="'+esc(t.name)+' · '+daNum(t.filled)+'명"><b>'+esc(t.name)+'</b><span>'+
        daNum(t.total,'점')+'</span></button>').join('')+'</div>';
      // Keep empty slots in the grid. Never infer the side or line from a formation string.
      shape.slots.forEach((slot,i)=>{
        const row=slot.row;
        if(!units.has(row))units.set(row,[]);
        units.get(row).push({...slot,i,p:M.ids.get(String(slot.id))});
      });
      hint='자리를 누르면 후보를 볼 수 있어요';
      const chosen=shape.slots[M.slot];
      if(chosen){
        const candidates=[...new Set(chosen.candidates)].map(id=>M.ids.get(String(id))).filter(Boolean).slice(0,3);
        choices='<div class="merit-choices" aria-live="polite"><b>'+esc(chosen.role)+' 후보</b>'+
          (candidates.map(q=>'<button type="button" title="'+esc(cleanName(q.name))+'"'+meritAttr(S,M,q)+'><span>'+esc(cleanName(q.name))+
            '</span><b>'+daNum(q.score)+'</b></button>').join('')||'점수가 있는 후보가 없어요.')+'</div>';
      }
    }else{
      // Identical source and side ordering to the established season pitch, including asymmetrical shapes.
      const rows=xiLayout(bestXi(S),s=>s);
      rows.forEach((line,i)=>units.set(rows.length-i,line.map(({it},col)=>({role:it.pos,col,p:it.best}))));
      const name=rvShape(S,bestXi(S));
      title='<strong>'+esc(name)+'</strong><span>결산 선발 기준 · 평점</span>';
      hint='선수를 누르면 카드가 열려요';
    }
    const lanes=[...units].sort((a,b)=>b[0]-a[0]).map(([,line])=>{
      const cells=line.sort((a,b)=>a.col-b.col).map(t=>{
        const p=t.p, id=p?.id??p?.name;
        const ok=p?.name&&!seen.has(id);
        if(ok)seen.add(id);
        const name=ok?cleanName(p.name):'빈 자리',role=String(t.role||'');
        const badge=ok?(scoring?daNum(p.score):daNum(p.rating,'',2)):'';
        const sub='<b>'+esc(role)+'</b>'+(badge?'<strong>'+badge+'</strong>':'');
        const attr=scoring?' data-merit-slot="'+t.i+'" aria-pressed="'+(t.i===M.slot)+'"':ok?daPerson(S,p):' disabled';
        return '<button type="button" class="merit-spot'+(ok?'':' merit-vacant')+'" title="'+esc(role+' · '+name+' '+badge)+'"'+attr+'>'+
          '<span>'+sub+'</span><span>'+esc(ok?lastName(name):name)+'</span></button>';
      }).join('');
      return '<div class="merit-line">'+cells+'</div>';
    }).join('');
    return '<section class="da-box merit-pitch"><header>'+tabs+'</header><div class="merit-selected">'+title+
      '</div>'+options+'<div class="merit-field">'+
      '<svg viewBox="0 0 560 310" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.7"><path d="M0 155H560 M149 0V59H411V0 M223 0V20H337V0 M149 310V251H411V310 M223 310V290H337V310"/><circle cx="280" cy="155" r="43"/><circle cx="280" cy="155" r="2"/></g></svg>'+
      lanes+'</div>'+(choices||'<span class="merit-hint">'+hint+'</span>')+'</section>';
  }
  function meritClick(v,e){
    const b=e.target.closest('[data-merit-shape],[data-merit-mode],[data-merit-slot],[data-merit-id],[data-pid]');
    if(!b||matchOnNow()||state.rvSeason!=='live'||!v.querySelector('.merit-active'))return;
    const S=state.data,M=meritCurrent(S);
    if(!M)return;
    const {pid,puid,meritShape,meritMode,meritSlot,meritId}=b.dataset;
    if(pid){
      const row=M.find({name:pid,id:puid});
      if(row)meritDrawer(M,row);
      return;
    }
    if(meritId){
      // Some loan records have no row in the main squad drawer.
      const p=M.ids.get(meritId);if(!p)return;
      const dlg=document.createElement('dialog');
      dlg.className='merit-dialog';
      dlg.innerHTML='<form method="dialog"><button>닫기</button></form>'+meritDetail(M,p);
      document.body.appendChild(dlg);
      dlg.addEventListener('close',()=>dlg.remove(),{once:true});
      dlg.showModal();
      return;
    }
    const box=b.closest('.merit-pitch');
    if(!box)return;
    if(meritMode){M.mode=meritMode;M.slot=-1;}
    if(meritShape!=null&&M.shapes[+meritShape]){M.index=+meritShape;M.slot=-1;}
    if(meritSlot!=null)M.slot=M.slot===+meritSlot?-1:+meritSlot;
    box.outerHTML=meritPitch(S,M);
    const attr=meritMode?'data-merit-mode':meritShape!=null?'data-merit-shape':'data-merit-slot';
    v.querySelector('['+attr+'="'+b.getAttribute(attr)+'"]')?.focus({preventScroll:true});
  }
  function daRoster(S){
    const stats=S.stats,rows=stats?.club&&rvClubKey(stats.club)===rvClubKey(S.club)&&(!stats.season||stats.season===S.season)?stats.players||[]:[];
    return (S.squad||[]).filter(p=>p?.name).map(p=>{
      const same=rows.filter(r=>r&&(!p.club||rvClubKey(p.club)===rvClubKey(S.club))&&(!r.club||rvClubKey(r.club)===rvClubKey(S.club))&&p.id!=null&&String(r.id)===String(p.id)&&rvClubKey(p.name)===rvClubKey(r.name));
      const xg=same.length===1?same[0].s?.xg:null,active=p.apps>0;
      const val=k=>active&&Number.isFinite(p[k])?p[k]:null;
      return {...p,goals:val('goals'),assists:val('assists'),starts:val('starts'),minutes:active&&p.minutes>0?p.minutes:null,
        rating:active&&p.rating>0?p.rating:null,xg:active&&Number.isFinite(xg)?xg:null,
        ap:val('goals')!=null&&val('assists')!=null?p.goals+p.assists:null};
    });
  }
  // Only use a secondary feed when the club and season are compatible.
  function daSource(S){
    if(!S)return S;
    // rec-season-v1 (PC 버밍엄 2026/27: the page said 137.94억 for six signings, the in-FM recap 256억 with Solís, signed two weeks before
    // the manager came): the recap counts the whole season; what came after the manager arrived is kept as market.mine for a small line
    if(S.market?.seasonAll){
      const t=S.market, a=t.seasonAll;
      S=Object.assign({},S,{market:Object.assign({},t,a,{seasonAll:null,mine:{from:a.from,paid:t.paid,received:t.received,net:t.net,nIn:(t.arrivals||[]).length,nOut:(t.departures||[]).length}})});
    }
    const club=rvClubKey(S.club),foreign=x=>x&&((x.club&&rvClubKey(x.club)!==club)||(x.season&&x.season!==S.season));
    const names=new Map((S.squad||[]).filter(p=>p?.id!=null).map(p=>[String(p.id),rvClubKey(p.name)]));
    const conflicts=(S.months||[]).some(m=>m?.players?.some(p=>p?.name&&names.has(String(p.id))&&names.get(String(p.id))!==rvClubKey(p.name)));
    const stale=foreign(S.stats)||conflicts;
    const belongs=x=>x&&!foreign(x)&&(!stale||rvClubKey(x.club)===club);
    const stats=club&&S.stats?.club&&!foreign(S.stats)?S.stats:null;
    const ai=belongs(S.ai)?S.ai:null,paper=belongs(S.paper)?S.paper:null;
    const out={...S,stats,ai,paper};
    if(stale&&Array.isArray(S.squad)){
      const player=(name,id)=>S.squad.some(p=>p&&name&&rvClubKey(p.name)===rvClubKey(name)&&(id==null||String(p.id)===String(id)));
      for(const key of ['injuries','issues'])if(Array.isArray(S[key]))out[key]=S[key].filter(x=>x&&(!x.player||player(x.player,x.id)));
      if(Array.isArray(S.months))out.months=S.months.map(m=>m?.players?{...m,players:m.players.filter(p=>p&&player(p.name,p.id))}:m);
      const others=(S.months||[]).flatMap(m=>m?.players||[]).filter(p=>p?.name&&!player(p.name,p.id)).map(p=>p.name);
      if(Array.isArray(S.clubAwards))out.clubAwards=S.clubAwards.map(a=>a&&player(a.winner)?a:{name:a?.name,winner:'—',detail:'선수 모름'});
      if(Array.isArray(S.achievements?.earned))out.achievements={...S.achievements,earned:S.achievements.earned.map(a=>
        a?.detail&&others.some(name=>a.detail.includes(name))?{...a,detail:'—'}:a)};
      if(Array.isArray(S.extras?.mvp))out.extras={...S.extras,mvp:S.extras.mvp.filter(p=>p&&player(p.name,p.id))};
    }
    return out;
  }
  function daConsistent(S){
    const t=daLeague(S),st=S.status||{};
    const ok=t.played>0&&[t.won,t.drawn,t.lost,t.gf,t.ga,t.points].every(Number.isFinite);
    const status={...st,position:t.pos,played:t.played,points:t.points,won:t.won,drawn:t.drawn,lost:t.lost,
      goalsFor:t.gf,goalsAgainst:t.ga,ppg:ok?t.points/t.played:null,form:t.form};
    const records=(S.records?.comps||[]).find(x=>x?.league&&x.played===t.played&&x.name===S.division)||{};
    return {...S,status,seasonComplete:window.YG.reviewFinal(S),chart:null,market:{},records,stats:null};
  }
  function daNotes(S){
    const line=modPiece('numline','review',[S]);
    if(!window.YG.reviewFinal(S))return line;
    if(S._rvArchived&&S._capsuleLine)return line+'<p class="rvx-note cap-line">'+esc(S._capsuleLine)+'</p>';
    return line+(capsuleKept(S)?modPiece('capsule','render',[S,'summary']):'');
  }
  // a sentence beside the title: two lines instead of a cut one
  const longHead=(title,sentence,body)=>daPanel(title,sentence,body,'da-longhead');
  function daPanel(title,subtitle,body,extraClass=''){
    return '<section class="da-box '+extraClass+'"><header><b>'+esc(title)+'</b><span>'+esc(subtitle)+'</span></header><div class="da-in">'+(body||'—')+'</div></section>';
  }
  // Same season and tie-breaks as the in-game A3 home. Never use the live team for an archived recap.
  let medalLine;
  function daMedals(S,shut=[]){
    if(matchOnNow() || S.liveMatch?.match?.live && !S.liveMatch.match.done)return '';
    const stamp=[S.career,S.club,S.season,S.gameDate,S.status?.played,!!S._rvArchived,shut].join('|');
    if(medalLine?.stamp===stamp && medalLine.squad===S.squad)return medalLine.html;
    const squad=(S.squad||[]).filter(p=>p?.name && p.apps>0 && !p.loanedOut && !p.youthTeam && p.youth!==true
      && !/^(?:[-?–—]|N\/A|기록 없음|자료 없음)$|미확인|모름|아직 없음|추정|확인 불가/.test(p.name.trim()));
    const parts=['골 기계','킬패스 장인'].map((label,i)=>{
      const k=i?'assists':'goals';
      const p=squad.filter(x=>x[k]>0).sort((a,b)=>b[k]-a[k] || b.apps-a.apps || (a.name<b.name?-1:a.name>b.name?1:0))[0];
      return p?label+' '+(shut.includes(i?'assist':'goal')?aoGo(i?'assist':'goal','누굴까요?'):esc(cleanName(p.name)))+' '+p[k]+(i?'도움':'골'):'';
    }).filter(Boolean);
    const html='<div class="da-medals"><b>기록 훈장 12</b> · '+(parts.join(' · ')||'아직 기록 없음')+'</div>';
    medalLine={stamp,squad:S.squad,html};
    return html;
  }
  // champ-stage-v1 (jacob 12-22 "셋 다 7에 넣기"): a season that ended with a trophy opens 수상·기록 with the trophy on a lit stage.
  // Only in a title season (no box otherwise), the picture comes from the trophy route every other screen uses (settings > the user's
  // trophy pack > built-in set), the line under the title is the one engraved on the plinth (rcEngrave). No new image file, no motion.
  function champStage(S,names){
    if(matchOnNow()||!names.length)return '';
    const nk=v=>String(v||'').replace(/\s+/g,''), main=names[0];
    let line='', count=0;
    try{
      let GL=null; try{GL=rcGlory(S,seasonGames(S));}catch(_){}
      const E=rcEngrave(S,main,S.season,GL&&GL.moments&&GL.moments[nk(main)]);
      line=String(E.line||'').split(' · ').slice(1).join(' · '); count=E.count||0;
    }catch(_){}
    const cup=(n,c)=>'<span class="da-cup '+c+'"><img src="/img/trophy/'+encodeURIComponent(n)+'" alt="" decoding="async" onerror="this.parentNode.classList.add(\'noimg\');this.remove()"><i aria-hidden="true">🏆</i></span>';
    const rest=names.slice(1,4);
    return '<section class="da-stage" aria-label="이번 시즌 우승">'+cup(main,'big')
      +'<div class="da-stage-t"><span>'+esc(S.season||'')+' 시즌'+(names.length>1?' · '+names.length+'관왕':'')+'</span>'
      +'<b title="'+esc(main)+' 우승">'+esc(main)+' 우승</b><small>'+esc([line||S.club||'',count>1?'이 대회 통산 '+count+'회 우승':''].filter(Boolean).join(' · '))+'</small></div>'
      +(rest.length?'<div class="da-stage-r">'+rest.map(n=>'<span title="'+esc(n)+' 우승">'+cup(n,'sm')+'<em>'+esc(n)+'</em></span>').join('')+'</div>':'')+'</section>';
  }
  // big-season-v1 (jacob 12-27 '우승·승격·강등 모두'): how a finished league season ended, for the first page of every look. null = a season like any other.
  // Up and down only from what the table, the career line or a won play-off says, never from the place alone. The trophy is the picture every other screen uses.
  function seasonFate(S){
    if(!S||!window.YG.reviewFinal(S))return null;
    const me=daLeague(S), pos=+me.pos, T=(S.table||[]).filter(t=>t&&t.pos>0).sort((a,b)=>a.pos-b.pos), us=T.find(t=>t.mine||t.team===S.club), z=us?.zone||'';
    if(!(pos>0))return null;
    const was=(S.careerSeasons||[]).find(c=>c&&c.season===S.season&&c.club===S.club)?.outcome||'', po=(S.cupRuns||[]).some(c=>c&&/^(winner|won)$/.test(c.status||'')&&/플레이오프|play-?off/i.test(c.name||''));
    const k=/^(up|promotion)/.test(z)||/승격/.test(was)||po&&z==='playoff'&&pos<=T.length/2?'up':/^(down|relegation)/.test(z)||/강등/.test(was)?'down':'', kind=pos===1&&z!=='playoff'?'champ':k; if(!kind)return null;
    const pred=Number.isInteger(S.media)&&S.media>0?S.media:null, nx=T.find(t=>t.pos===2), n=nx?me.points-nx.points:NaN, safe=T.filter(t=>t!==us&&!/^(down|relegation)/.test(t.zone||'')).pop(), d=safe?safe.points-me.points:NaN;
    const R=(S.chart?.rounds||[]).filter(r=>r&&r.pos>0), hi=R.length>9?R.reduce((a,r)=>r.pos<=a.pos?r:a):null, div=String(S.division||'');
    const say=kind==='champ'?pred>1?['언론은 '+pred+'위라 했어요.','마지막은 1위였어요.']:pred===1?['언론은 1위라 했고,','정말 1위로 끝냈어요.']:['승점 '+me.points+'점으로','리그 1위에 올랐어요.']
      :kind==='up'?[pred>pos?pred+'위라던 팀이 '+pos+'위예요.':pos+'위로 시즌을 마쳤어요.',po&&z==='playoff'?'플레이오프를 이기고 올라가요.':'다음 시즌은 한 단계 위예요.']
      :[hi&&hi.pos<pos-4?hi.pos+'위까지 올라갔던 시즌이에요.':pos+'위로 시즌을 마쳤어요.',d>0?'잔류까지 '+d+'점이 모자랐어요.':d===0?'잔류한 팀과 승점은 같았어요.':'다음 시즌은 한 단계 아래예요.'];
    return {k:kind,word:{champ:'챔피언',up:'승격',down:'강등'}[kind],end:{champ:'우승',up:'승격',down:'강등'}[kind],say,div,gap:kind==='champ'&&n>=0&&pos===1&&us?{team:nx.team,n}:null,
      cup:c=>kind==='champ'&&div?'<img class="'+c+'" src="/img/trophy/'+esc(encodeURIComponent(div))+'" alt="" decoding="async" onerror="this.remove()">':''};
  }
  // rec-hero-v1: every chapter opens on its own stage (club colour, crest, faces, one graphic) instead of six number tiles.
  // Only values the season data already carries; pictures are FM's own (/img/face, /img/club, /img/crest) and simply drop out when missing.
  const leadLabel=(sq,p,k,label)=>p?.[k]>0&&sq.some(q=>q&&q!==p&&+q[k]===+p[k])?(k==='goals'?'득점':'도움')+' 공동 1위':label;
  function daHero(S,key,info){
    if(matchOnNow())return '';
    try{
      const E=esc, me=daLeague(S), st=S.status||{}, done=window.YG.reviewFinal(S), table=(S.table||[]).filter(Boolean);
      const sq=(S.squad||[]).filter(p=>p&&p.name), num=v=>v!=null&&v!==''&&Number.isFinite(+v);
      const col=/^#[0-9a-f]{6}$/i.test(S.color||'')?S.color:'#8a2f3a';
      const cu=(v,u='',d=0)=>num(v)?'<b data-cu="'+(+v)+'" data-d="'+d+'">'+daNum(+v,'',d)+'</b>'+(u?'<i>'+u+'</i>':''):'<b>—</b>';
      const face=(p,c='')=>'<span class="dh-face '+c+'">'+(p&&/^\d+$/.test(String(p.id??''))?'<img src="/img/face/'+p.id+'" alt="" decoding="async" onerror="this.remove()">':'')+'</span>';
      const url=(team,logo)=>team===S.club&&S.hasCrest&&S.club===state.data?.club?'/img/crest?v='+encodeURIComponent(S.club):Number.isSafeInteger(+logo)&&+logo>0?'/img/club/'+(+logo):'';
      const crest=(team,logo,c='')=>{const u=url(team,logo);return '<span class="dh-crest '+c+'" title="'+E(team||'')+'">'+(u?'<img src="'+E(u)+'" alt="" decoding="async" onerror="this.remove()">':'')+'</span>';};
      const who=n=>sq.find(p=>cleanName(p.name)===cleanName(n||''))||null, nm=p=>E(cleanName(p?.name||'')||'—');
      const kpi=info.stats.map(([lab,value,sub])=>{
        const m=lab!=='다음 공식전'&&/^(-?[\d,]+(?:\.(\d+))?)(.*)$/.exec(String(value??''));
        const v=m?cu(m[1].replace(/,/g,''),'',m[2]?m[2].length:0)+(m[3]?'<i>'+E(m[3])+'</i>':''):'<b>'+E(value??'—')+'</b>';
        return '<div title="'+E(sub||'')+'"><span>'+E(lab)+'</span><strong class="dh-v">'+v+'</strong><small>'+E(sub||'')+'</small></div>';
      }).join('');
      // The fact strip: more values than the old tile row, each with its crest, face or small bar (tall windows only).
      const chip=(lab,val,pic='',p=null,c='',tip=lab)=>'<span title="'+E(tip+' '+val)+'" class="dh-c '+c+(/<img/.test(pic)?' pic':'')+'">'+pic+'<small>'+E(lab)+'</small><b>'+E(val)+'</b>'+(p!=null?'<i><u style="width:'+Math.max(4,Math.min(100,Math.round(p*100)))+'%"></u></i>':'')+'</span>';
      const shut=k=>(info.shut||[]).includes(k), hid=(k,lab,val)=>chip(lab+' 누굴까요?',val,face(null),null,'ao-go','시상식에서 열기 ·').replace('<span ','<span'+aoGoAt(k)+' ');   // award-open-v1: not named here before the ceremony
      const more=ratings=>{try{
        // num-why-v3 (director plan 4): in the season being played, a leader's 골 · 도움 · 출전 opens the player on 스탯 with that number's matches (the same box as the 선수단 table). An archived season keeps plain chips: its squad is not today's.
        const nwLive=!!state.data&&S.club===state.data.club&&S.season===state.data.season&&(state.data.squad||[]).some(q=>q&&q.name);
        const one=(lab,p,val,part=null,kind='')=>{const go=kind&&nwLive&&+p[kind]>0, h=chip(lab+' '+lastName(p.name),val,face(p),part,go?'nw-go':'',lab+' '+cleanName(p.name)+(go?' · 눌러서 근거 경기 보기 ·':''));   // recap-fit-v1: the strip has room for a surname, the tooltip keeps the whole name
          return go?h.replace('<span ','<span data-pid="'+E(p.name)+'"'+(/^\d+$/.test(String(p.id??''))?' data-puid="'+p.id+'"':'')+' data-nwgo="'+kind+'" style="cursor:pointer" '):h;};
        const T=table.slice().sort((a,b)=>a.pos-b.pos), by=(k,n=1)=>sq.filter(p=>+p[k]>0).sort((a,b)=>b[k]-a[k]).slice(0,n);
        if(key==='home'){const f=String(me.form||st.form||'').slice(-6).split('').map(r=>'<q class="'+(r==='W'?'w':r==='L'?'l':'d')+'">'+(r==='W'?'승':r==='L'?'패':'무')+'</q>').join('');
          const up=T.find(t=>t.pos===me.pos-1), dn=T.find(t=>t.pos===me.pos+1), g=by('goals')[0], a=by('assists')[0], nx=(S.next||[])[0];
          const gl=leadLabel(sq,g,'goals','득점 1위'),al=leadLabel(sq,a,'assists','도움 1위');
          return (f?'<span class="dh-c form"><small>최근 흐름</small>'+f+'</span>':'')+(num(me.gd)?chip('득실',(me.gd>0?'+':'')+me.gd):'')+(num(me.gf)&&me.played?chip('경기당 득점',daNum(me.gf/me.played,'',2)):'')+(num(me.ga)&&me.played?chip('경기당 실점',daNum(me.ga/me.played,'',2)):'')+
            (up?chip(up.pos+'위 '+up.team,(up.points-me.points)+'점 위',crest(up.team,up.logo)):'')+(dn?chip(dn.pos+'위 '+dn.team,(me.points-dn.points)+'점 아래',crest(dn.team,dn.logo)):'')+
            (g?shut('goal')?hid('goal',gl,g.goals+'골'):one(gl,g,g.goals+'골',null,'goals'):'')+(a?shut('assist')?hid('assist',al,a.assists+'개'):one(al,a,a.assists+'개',null,'assists'):'')+(nx?chip('다음 '+String(nx.date||'').slice(5).replace('-','.'),nx.opp+(nx.home?' 홈':' 원정'),crest(nx.opp,nx.logo)):'');}
        if(key==='table'){const i=T.findIndex(t=>t.pos===me.pos), from=Math.max(0,Math.min(T.length-7,i-3)), top=T[0]?.points||1;
          return T.slice(from,from+7).map(t=>chip(t.pos+'위 '+t.team,t.points+'점'+(t===T[i]?'':' ('+(t.points-me.points>0?'+':'')+(t.points-me.points)+')'),crest(t.team,t.logo),t.points/top,t===T[i]?'me':'')).join('');}
        if(key==='players'){const top=ratings.slice(1,4), ap=by('apps')[0], young=sq.filter(p=>p.age>0&&(p.apps||0)>0).sort((a,b)=>a.age-b.age)[0], gsum=sq.reduce((n,p)=>n+(+p.goals||0),0), sc=sq.filter(p=>+p.goals>0).length;
          return top.map((p,i)=>one('평점 '+(i+2)+'위',p,daNum(+p.rating,'',2),p.rating/10)).join('')+(ap?one('최다 출전',ap,ap.apps+'경기',null,'apps'):'')+(young?one('최연소',young,young.age+'세'):'')+(sc?chip('골 넣은 선수',sc+'명 · '+gsum+'골'):'');}
        if(key==='market'){const m=S.market||{}, D=(m.departures||[]).filter(a=>a&&a.player).sort((a,b)=>(b.amount||0)-(a.amount||0)), A=(m.arrivals||[]).filter(a=>a&&a.player), wage=sq.filter(p=>+p.wage>0).sort((a,b)=>b.wage-a.wage)[0];
          return D.slice(0,4).map(a=>chip('보냄 '+lastName(a.player),a.fee||(a.loan?'임대':'자유 이적'),crest(a.club,a.clubId),null,'','보냄 '+cleanName(a.player)+' → '+(a.club||''))).join('')+chip('들어온 선수',A.length+'명 ('+A.filter(a=>a.loan).length+' 임대)')+chip('나간 선수',D.length+'명')+(m.net?chip('순지출',m.net):'')+(wage?one('최고 주급',wage,wage.wageText||daNum(wage.wage)):'');}
        if(key==='honours'){const a=S.achievements||{};
          return (a.near||[]).slice(0,5).map(n=>chip('곧 달성 '+n.name,n.detail||'',"",+n.progress||0)).join('')+(num(a.codexEarned)&&a.codexTotal?chip('업적 도감',a.codexEarned+' / '+a.codexTotal,'',a.codexEarned/a.codexTotal):'')+(num(S.trophyTotal)?chip('통산 트로피',S.trophyTotal+'개'):'');}
        if(key==='club'){const c=S.crowd||{}, top=Math.max(+c.best||0,+c.expected||0,+c.average||0)||1, b=bdShort(S.board), u=bdShort(S.supporters);
          return [['평균 관중',c.average],['시즌 전 예상',c.expected],[c.bestOpp?'최다 '+c.bestOpp+'전':'최다 관중',c.best],['가장 최근 홈',c.last]].filter(x=>num(x[1])).map(x=>chip(x[0],daNum(+x[1])+'명','',x[1]/top)).join('')+(num(c.homeGames)?chip('홈 경기',c.homeGames+'경기'):'')+
            (b.overall||b.label?chip('이사회',b.overall||b.label):'')+(u.overall||u.label?chip('서포터',u.overall||u.label):'')+(num(S.fans?.mood)?chip('팬 온도',S.fans.mood+'점 '+(S.fans.label||''),'',S.fans.mood/100):'');}
        if(key==='next'){const inj=(S.injuries||[]).filter(x=>x&&x.player);
          return info.upcoming.slice(0,4).map(({g,t,past:m})=>chip(String(g.date||'').slice(5,10).replace('-','.')+' '+g.opp+(t.team?' '+t.pos+'위':''),
              Number.isFinite(m?.gf)&&Number.isFinite(m.ga)?'지난번 '+m.gf+'–'+m.ga+({W:' 승',L:' 패',D:' 무'}[m.res]||''):num(t.points)?t.points+'점':m?'기록 없음':'첫 만남',crest(g.opp,g.logo))).join('')+
            (num(st.remaining)?chip('남은 리그',st.remaining+'경기 · 최대 '+(me.points+st.remaining*3)+'점'):'')+inj.slice(0,3).map(x=>{const p=who(x.player);return chip('부상 '+lastName(x.player),x.duration||x.what||'',p?face(p):'',null,'','부상 '+cleanName(x.player));}).join('');}
      }catch(e){}return '';};
      const bg=key==='home'?seasonFate(S):null, shell=(head,sub,art,ratings,line='')=>'<section class="da-hero dh-'+key+(bg?' dh-big1 f-'+bg.k:'')+'"'+(bg?rvPic('fate-'+bg.k):'')+' style="--club:'+col+'">'+crest(S.club,me.logo,'big')+
        '<div class="dh-t"><span>'+E([S.season,S.division,done||S._rvPending&&S.status?.remaining===0?'시즌 결산':'중간 결산'].filter(Boolean).join(' · '))+'</span><h2>'+head+'</h2><p>'+E(sub||'')+'</p></div>'+
        '<div class="dh-art">'+art+'</div>'+line+'<div class="dh-m">'+more(ratings)+'</div><div class="dh-k">'+kpi+'</div></section>';
      const em=t=>'<em>'+E(t)+'</em>';
      if(key==='home'){
        const pred=Number.isInteger(S.media)&&S.media>0?S.media:null, off=!done&&!(+st.played>0), pos=!off&&me.pos>0?me.pos:null;   // hero-off-v1: before the first league game there is no place yet
        const head=bg?bg.k==='champ'?(pred>1?'언론은 '+em(pred+'위')+'라 했는데 <br>'+em('챔피언')+'이 됐어요':em('챔피언')+'으로 <br>시즌을 끝냈어요'):(pred>pos&&bg.k==='up'?'언론은 '+em(pred+'위')+'라 했는데 <br>':'리그를 '+em(pos+'위')+'로 끝내고 <br>')+em(bg.word)+(bg.k==='up'?'했어요':'됐어요'):off?(pred?'언론 예상은 '+em(pred+'위')+', <br>개막을 기다리고 있어요':'개막을 기다리고 있어요'):pred&&pos?(pred>pos?'언론은 '+em(pred+'위')+'라 했는데 <br>'+em(pos+'위')+(done||(S._rvPending&&S.status?.remaining===0)?'로 끝냈어요':'를 달리고 있어요'):pred<pos?'언론 예상은 '+em(pred+'위')+', <br>'+(done||(S._rvPending&&S.status?.remaining===0)?'마지막은 ':'지금은 ')+em(pos+'위'):'언론 예상 그대로 <br>'+em(pos+'위')+(done?'로 끝냈어요':'')):E(info.summary||S.club);
        const mvp=seasonMvpOf(S,sq.filter(p=>num(p.rating)&&(p.apps||0)>=5).sort((a,b)=>b.rating-a.rating)[0]);
        const gap=pred&&pos&&pred!==pos?'<u class="'+(pred>pos?'up':'dn')+'">'+(pred>pos?'▲ 예상보다 '+(pred-pos)+'계단 위':'▼ 예상보다 '+(pos-pred)+'계단 아래')+'</u>':'';
        const row=table.length>=6?'<div class="dh-row">'+table.slice().sort((a,b)=>a.pos-b.pos).map(t=>'<span class="'+(t.mine||t.team===S.club?'me':'')+'">'+crest(t.team,t.logo)+'<b>'+daNum(t.pos)+'</b></span>').join('')+'</div>':'';
        return shell(head,[bg&&bg.k!=='champ'?bg.say[1].replace(/\.$/,''):S.leagueObjective?'이사회 기대 '+S.leagueObjective:'',daRun(me)].filter(Boolean).join(' · '),
          (bg?bg.cup('dh-cup'):'')+'<div class="dh-big"><span>'+(done?'최종 순위':'리그 순위')+'</span><div>'+cu(pos,'위')+'</div>'+gap+'</div><div class="dh-big"><span>승점</span><div>'+cu(me.points,'점')+'</div><u>'+E(daRun(me))+'</u></div>'+
          (mvp&&shut('mvp')?'<div class="dh-star ao-go" title="시상식에서 열기"'+aoGoAt('mvp')+'>'+face(null,'xl')+'<div><span>올해의 선수</span><b>'+(num(mvp.rating)?'평점 '+daNum(+mvp.rating,'',2):'누굴까요?')+'</b><small>누굴까요? 눌러서 열기</small></div></div>':mvp?'<div class="dh-star">'+face(mvp,'xl')+'<div><span>올해의 선수</span><b>'+nm(mvp)+'</b><small>'+(num(mvp.rating)?'평점 '+daNum(+mvp.rating,'',2):'')+'</small></div></div>':'')+row);
      }
      if(key==='table'){
        const R=(S.chart?.rounds||[]).filter(r=>r&&r.round>0&&r.pos>0).sort((a,b)=>a.round-b.round);
        if(R.length<3)return '';
        const size=Math.max(S.chart?.teams||0,st.size||0,table.length,...R.map(r=>r.pos)), W=1000,H=200, x=i=>R.length>1?12+i*(W-24)/(R.length-1):W/2, best=Math.min(...R.map(r=>r.pos)), worst=Math.max(...R.map(r=>r.pos)), last=R[R.length-1], span=Math.min(size,Math.max(worst+2,8)), step=(H-(worst>last.pos?64:28))/Math.max(1,span-1), y=p=>14+(p-1)*step;
        const zones=table.length===size?table.filter(t=>t.pos<=span).sort((a,b)=>a.pos-b.pos).map(t=>'<rect x="0" y="'+(y(t.pos)-step/2).toFixed(1)+'" width="'+W+'" height="'+step.toFixed(1)+'" class="z-'+E(t.zone||'none')+'"/>').join(''):'';
        const pts=R.map((r,i)=>x(i).toFixed(1)+','+y(r.pos).toFixed(1)).join(' ');
        const near=r=>r!==last&&R.length-1-R.indexOf(r)<R.length*.09;   // night-rooms-v1: a peak right before the last round had its label under the last one
        const mark=(r,c)=>{const i=R.indexOf(r);return '<span class="dh-dot '+c+(near(r)?' near':'')+(r!==last?'':y(r.pos)<50||y(r.pos)<150&&(near(hi)||near(lo)||R[i-1].pos<r.pos)?' under':' over')+'" style="left:'+(x(i)/10).toFixed(2)+'%;top:'+(y(r.pos)/2).toFixed(2)+'%"><b>'+r.pos+'위</b><small>'+r.round+'R</small></span>';};
        const hi=R.find(r=>r.pos===best), lo=R.slice().reverse().find(r=>r.pos===worst);
        return shell((R[0].round>5?R[0].round+'R부터 ':'')+'가장\u00a0높이\u00a0'+em(best+'위')+', 가장\u00a0낮게\u00a0'+em(worst+'위')+', <br>'+(done&&last.round>=(S.chart?.length||0)?'마지막은 ':last.round+'R에는 ')+em(last.pos+'위'),info.summary,
          '<div class="dh-bump"><svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true">'+zones+'<polyline points="'+pts+'"/></svg>'+(hi!==last?mark(hi,'hi'):'')+(lo!==last&&lo!==hi?mark(lo,'lo'):'')+mark(last,'now')+'<label>'+R[0].round+'R</label><label>'+last.round+'R</label></div>');
      }
      if(key==='players'){
        const min=Math.max(3,Math.round(Math.max(0,...sq.map(p=>p.apps||0))/5));
        const rank=(k,n)=>sq.filter(p=>num(p[k])&&+p[k]>0&&(!n||(p.apps||0)>=n)).sort((a,b)=>b[k]-a[k]||(b.apps||0)-(a.apps||0));
        const ratings=rank('rating',min);   // One list for the podium and strip, including the appearance tie-break.
        const cards=[['득점 1위',rank('goals')[0],'goals','골',0],['도움 1위',rank('assists')[0],'assists','도움',0],['평점 1위',ratings[0],'rating','',2]].filter(c=>c[1]);
        cards.forEach(c=>{if(c[2]!=='rating')c[0]=leadLabel(sq,c[1],c[2],c[0]);});
        if(!cards.length)return '';
        const top=cards[0][1];
        return shell(em(cleanName(top.name))+' <br>'+[num(top.goals)?top.goals+'골':'',num(top.assists)?top.assists+'도움':''].filter(Boolean).join(' '),info.summary,
          cards.map(([t,p,k,u,d],i)=>'<div class="dh-pod p'+i+'"'+(p.id!=null?' tabindex="0" data-pid="'+E(p.name)+'" data-puid="'+E(p.id)+'"':'')+'>'+face(p,'xl')+'<div><span>'+t+'</span><b title="'+nm(p)+'">'+E(lastName(p.name))+'</b><div>'+cu(p[k],u,d)+'</div>'+(k==='rating'?'<small title="동점이면 출전이 많은 선수부터">'+min+'경기 이상</small>':'')+'</div></div>').join(''),ratings);
      }
      if(key==='market'){
        const m=S.market||{}, A=(m.arrivals||[]).filter(a=>a&&a.player).sort((a,b)=>(b.amount||0)-(a.amount||0)), D=(m.departures||[]).filter(a=>a&&a.player);
        if(!A.length&&!D.length)return '';
        const sum=L=>L.reduce((s,a)=>s+(+a.amount||0),0), paid=sum(A), got=sum(D), fee=a=>a.fee||(a.loan?'임대':a.free?'자유 이적':'—');
        const a0=A[0], n0=a0?cleanName(a0.player):'';
        return shell(a0?'가장 큰 영입 '+em(n0.length>14?lastName(a0.player):n0)+' <br>'+E(fee(a0)):'들어온 선수 없이 '+em(D.length+'명')+'을 보냈어요',info.summary,
          A.slice(0,4).map(a=>'<div class="dh-sign">'+face({id:a.id},'xl')+crest(a.club,a.clubId)+'<div><b title="'+E(cleanName(a.player))+'">'+E(lastName(a.player))+'</b><small>'+E(a.club||'')+'에서</small><strong>'+E(fee(a))+'</strong></div></div>').join('')+
          (paid+got>0?'<div class="dh-flow"><div><span>쓴 돈</span><b>'+E(m.paid||'—')+'</b></div><p><i style="flex:'+Math.max(1,paid)+'"></i><u style="flex:'+Math.max(1,got)+'"></u></p><div><span>번 돈</span><b>'+E(m.received||'—')+'</b></div></div>':''));
      }
      if(key==='honours'){
        if(info.stage)return '';   // a title season keeps the champion stage (champ-stage-v1)
        const a=S.achievements||{}, tier=k=>{const m=new RegExp(k+'\\s*(\\d+)').exec(String(a.score||''));return m?+m[1]:0;};
        const won=(S.awards||[]).concat(info.aw?[]:S.clubAwards||[]).filter(x=>x&&x.winner).map(x=>({x,p:who(x.winner)})).filter(o=>o.p).slice(0,3);
        const score=parseInt(a.score,10);
        const path=(S.careerSeasons||[]).filter(t=>t&&t.season&&S.club&&t.club===S.club&&t.season!==S.season).slice(-3).concat(won.length?[]:[{season:S.season,division:S.division,position:me.pos>0?me.pos+'위':'',outcome:S.seasonComplete?'':'진행 중',now:1}]);
        if(!num(score)&&!won.length)return '';
        return shell(num(score)?'이번 시즌 업적 '+em(score+'점'):em(cleanName(won[0].p.name))+' '+E(won[0].x.name),String(a.rank||info.summary||'').replace(/^시즌 평가[:：]\s*/,'시즌 평가 · '),
          '<div class="dh-medals">'+[['금','gold'],['은','silver'],['동','bronze']].map(([k,c])=>'<div class="'+c+'"><i></i>'+cu(tier(k),'개')+'<span>'+k+'</span></div>').join('')+'</div>'+
          (path.length>1?'<div class="dh-path">'+path.map((t,i)=>'<span class="'+(t.now?'now':t.tone==='gold'?'gold':'')+'" style="--s:'+i+'"><small>'+E(t.season)+'</small><b>'+E(t.position||'—')+'</b><small>'+E(t.division||'')+'</small>'+(t.outcome?'<i>'+E(t.outcome)+'</i>':'')+'</span>').join('')+'</div>':'')+
          won.map(o=>'<div class="dh-pod dh-aw"'+(o.p.id!=null?' tabindex="0" data-pid="'+E(o.p.name)+'" data-puid="'+E(o.p.id)+'"':'')+'>'+face(o.p,'xl')+'<div><span>'+E(o.x.name)+'</span><b title="'+nm(o.p)+'">'+E(lastName(o.p.name))+'</b><small title="'+E(o.x.detail||'')+'">'+E(String(o.x.detail||'').split(' · ')[0])+'</small></div></div>').join(''));
      }
      if(key==='club'){
        const c=S.crowd||{}, f=S.fans||{}, n0=(S.news||[]).find(n=>n&&(n.title||n.headline)), p=done&&S.paper?.headline&&(!S.paper.club||S.paper.club===S.club)?S.paper:n0?{masthead:'시즌 소식',headline:n0.title||n0.headline,subhead:n0.text||n0.date||''}:{};
        if(!num(c.average)&&!p.headline)return '';
        const seat=+c.capacity>0&&+c.average<=+c.capacity, cap=seat?+c.capacity:Math.max(+c.best||0,+c.expected||0,+c.average||0), pct=cap?Math.round(c.average*100/cap):0, diff=num(c.expected)&&num(c.average)?c.average-c.expected:null;
        const seats=Array.from({length:5},(_,r)=>'<path d="M'+(40-r*8)+' '+(150-r*26)+' Q200 '+(196-r*26)+' '+(360+r*8)+' '+(150-r*26)+'" class="'+((r+1)*20<=pct+10?'on':'')+'"/>').join('');
        return shell(num(c.average)?'평균 관중 '+em(daNum(+c.average)+'명')+(diff?' <br>예상보다 '+daNum(Math.abs(diff))+'명 '+(diff>0?'많았어요':'적었어요'):''):E(p.headline),f.text||info.summary,
          (num(c.average)?'<div class="dh-stand"><svg viewBox="0 0 400 200" aria-hidden="true">'+seats+'<rect x="120" y="168" width="160" height="26" rx="3"/></svg><div>'+cu(pct,'%')+'<span>'+(seat?'좌석 점유율':'가장 많이 온 날 대비')+'</span><small>'+(seat?'전체 '+daNum(+c.capacity)+'석':num(c.best)?'최다 '+daNum(+c.best)+'명':'')+'</small></div></div>':'')+
          (p.headline?'<article class="dh-paper"><span>'+E(p.masthead||'')+'</span><h3>'+E(p.headline)+'</h3><p>'+E(p.subhead||p.lead||'')+'</p></article>':'')+
          (num(f.mood)?'<div class="dh-big"><span>팬 온도</span><div>'+cu(f.mood,'점')+'</div><u>'+E(f.label||'')+'</u></div>':''));
      }
      if(key==='next'){
        const G=info.upcoming.slice(0,6).map(r=>r.g),due=info.due;
        if(!G.length)return shell(due.title,'',due.list);
        const g0=G[0], dday=g0?.date&&S.gameDate?Math.round((Date.parse(g0.date.slice(0,10))-Date.parse(S.gameDate.slice(0,10)))/864e5):null;
        return shell('다음 공식전은 '+em(g0.opp)+' '+(g0.home==null?'':g0.home?'홈':'원정')+(num(dday)&&dday>=0?' <br>'+em(dday?'D-'+dday:'오늘'):''),info.summary,
          '<div class="dh-road">'+G.map(g=>'<span>'+crest(g.opp,g.logo,'lg')+'<b>'+E(g.opp)+'</b><small>'+E((g.date||'').slice(5,10).replace('-','.'))+(g.home==null?'':g.home?' 홈':' 원정')+'</small></span>').join('')+'</div>',null,due.bar);
      }
    }catch(_){}
    return '';
  }
  // numbers count up and the stage slides in once per chapter open (not on every live refresh)
  function daHeroRun(v){
    const h=v.querySelector('.da-hero'); if(!h)return;
    // A scrolling box fades out at its foot while more rows wait below (read when the page is idle, after layout, so nothing is laid out twice).
    (window.requestIdleCallback||setTimeout)(()=>v.querySelectorAll('.da-in,.da-rows,.do-stack').forEach(e=>{
      const f=()=>e.classList.toggle('dh-fade',e.scrollHeight-e.scrollTop>e.clientHeight+3);
      f(); if(!e._dhF){e._dhF=1;e.addEventListener('scroll',f,{passive:true});}
    }));
    const id=[state.rvCareer,state.rvSeason,state.rvPage].join('|'); if(v._dhSeen===id)return; v._dhSeen=id;
    if(matchOnNow()||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
    h.classList.add('dh-in');
    const N=[...h.querySelectorAll('[data-cu]')].map(e=>[e,+e.dataset.cu,+e.dataset.d||0]), t0=performance.now();
    const step=t=>{
      if(!h.isConnected)return;
      const k=Math.min(1,(t-t0)/900), q=1-Math.pow(1-k,3);
      N.forEach(([e,n,d])=>{e.textContent=daNum(d?n*q:Math.round(n*q),'',d);});
      if(k<1)requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  // rec-hero-v1: one drawn panel per chapter under the stage (same values as the tables beside it).
  function daPic(S,key){
    try{
      var tableMore='';
      const E=esc, me=daLeague(S), sq=(S.squad||[]).filter(p=>p&&p.name), T=(S.table||[]).filter(t=>t&&t.pos>0&&Number.isFinite(+t.points));
      const img=(u,c)=>'<span class="'+c+'"><img src="'+E(u)+'" alt="" decoding="async" onerror="this.remove()"></span>';
      const now9=!S._rvArchived&&S.season===state.data?.season?String(state.data?.gameDate||'').slice(0,10):'', F=(S.fixtures||[]).filter(g=>g&&g.l&&g.r&&g.d&&(!now9||String(g.d).slice(0,10)<=now9)).sort((a,b)=>a.d<b.d?-1:1), pts=g=>g.r==='W'?3:g.r==='D'?1:0, wdl=L=>L.filter(g=>g.r==='W').length+'승 '+L.filter(g=>g.r==='D').length+'무 '+L.filter(g=>g.r==='L').length+'패';
      const P=(t,sub,body)=>daPanel(t,sub,body,'do-panel dp-pic');
      const bar=(l,v,p,c='',pic='')=>'<div class="dp-bar '+c+'">'+pic+'<span>'+E(l)+'</span><i><u style="width:'+Math.max(3,Math.min(100,p*100)).toFixed(0)+'%"></u></i><b>'+E(v)+'</b></div>';
      const fc=p=>/^\d+$/.test(String(p?.id??''))?'<img class="dp-f" src="/img/face/'+p.id+'" alt="" loading="lazy" decoding="async" onerror="this.remove()">':'<img class="dp-f" alt="" hidden>';
      if((key==='home'||key==='table')&&F.length>=6){
        const M={}; F.forEach(g=>(M[g.d.slice(0,7)]=M[g.d.slice(0,7)]||[]).push(g));
        const months=P('월별 기록','리그 '+F.length+'경기 · 경기당 승점',Object.keys(M).sort().map(m=>{const L=M[m], pp=L.reduce((n,g)=>n+pts(g),0)/L.length;return bar(+m.slice(5)+'월 '+wdl(L),daNum(pp,'',2),pp/3,pp>=2?'good':pp<1?'bad':'');}).join(''));
        const pos=o=>T.find(t=>t.team===o)?.pos, n=T.length||24, band=[[1,6],[7,12],[13,18],[19,n]].map(([a,b])=>{const L=F.filter(g=>{const p=pos(g.o);return p>=a&&p<=b;});return L.length?bar(a+'~'+b+'위 상대 '+wdl(L),L.reduce((x,g)=>x+pts(g),0)+'점',L.reduce((x,g)=>x+pts(g),0)/(L.length*3)):'';}).join('');
        const H=F.filter(g=>g.h), A=F.filter(g=>!g.h), L14=F.slice(-14), mx=Math.max(1,...L14.map(g=>Math.max(g.gf,g.ga)));
        const tier=P('상대 순위별 · 홈과 원정','지금 순위 기준',band+bar('홈 '+wdl(H),H.reduce((x,g)=>x+pts(g),0)+'점',H.reduce((x,g)=>x+pts(g),0)/(H.length*3||1),'good')+bar('원정 '+wdl(A),A.reduce((x,g)=>x+pts(g),0)+'점',A.reduce((x,g)=>x+pts(g),0)/(A.length*3||1)));
        const goals=P('최근 '+L14.length+'경기 골','위 득점 · 아래 실점','<div class="dp-gb">'+L14.map(g=>'<span class="'+(g.r==='W'?'w':g.r==='L'?'l':'d')+'" title="'+E(g.d.slice(5)+' '+g.o+' '+g.gf+'–'+g.ga)+'"><b>'+g.gf+'</b><i style="height:'+(g.gf/mx*100)+'%"></i><u style="height:'+(g.ga/mx*100)+'%"></u><b>'+g.ga+'</b></span>').join('')+'</div>');
        const prev=(S.seasonLines||[]).filter(x=>x&&x.season&&x.season!==S.season&&(!x.club||x.club===S.club)).slice(-1)[0];
        const cmp=prev&&prev.played&&me.played?P('작년과 비교',prev.season+' '+(prev.division||'')+' → '+S.season,[['순위',prev.pos,me.pos,'위',-1],['경기당 승점',prev.points/prev.played,me.points/me.played,'',1],['경기당 득점',prev.gf/prev.played,me.gf/me.played,'',1],['경기당 실점',prev.ga/prev.played,me.ga/me.played,'',-1]].map(([l,a,b,u,d])=>'<div class="dp-cmp"><span>'+l+'</span><b>'+daNum(a,u,u?0:2)+'</b><em class="'+((b-a)*d>0?'up':(b-a)*d<0?'dn':'')+'">'+((b-a)*d>0?'▲':(b-a)*d<0?'▼':'＝')+'</em><b>'+daNum(b,u,u?0:2)+'</b></div>').join('')):'';
        if(key==='home')return {row:[months,goals]};
        tableMore=tier+cmp;
      }
      if(key==='players'){
        const band=[['20세 이하',0,20],['21~24세',21,24],['25~28세',25,28],['29~32세',29,32],['33세 이상',33,99]].map(([l,a,b])=>{const L=sq.filter(p=>p.age>=a&&p.age<=b);return [l,L.length,L.reduce((n,p)=>n+(+p.apps||0),0)];}), tot=Math.max(1,...band.map(b=>b[2]));
        const ages=P('나이대별 출전','출전 경기 합계',band.filter(b=>b[1]).map(b=>bar(b[0]+' · '+b[1]+'명',b[2]+'경기',b[2]/tot)).join(''));
        const lead=((S.stats||{}).league||[]).filter(c=>c&&c.title&&c.rows&&c.rows[0]).slice(0,9);
        const tops=lead.length?P('리그 부문별 1위',S.division||'리그 전체','<div class="dp-tops">'+lead.map(c=>{const r=c.rows[0], mine=c.rows.findIndex(x=>x.mine);return '<span class="'+(r.mine?'me':'')+'">'+fc(r)+'<small>'+E(c.title)+'</small><b>'+E(cleanName(r.name))+'</b><em>'+E(r.text)+(mine>0?' · 우리 '+(mine+1)+'위':'')+'</em></span>';}).join('')+'</div>'):'';
        return {drop:['평점 상위 5명'],aside:ages+tops,ages};
      }
      if(key==='honours'){
        const C=((S.achievements||{}).categories||[]).filter(c=>c&&c.total>0), r=S.records||{};
        const rings=C.length?P('분야별 달성','업적 도감 '+C.reduce((n,c)=>n+c.earned,0)+' / '+C.reduce((n,c)=>n+c.total,0),'<div class="dp-rings">'+C.map(c=>'<span style="--p:'+(c.earned/c.total*100).toFixed(0)+'"><i><b>'+c.earned+'</b></i><small>'+E(c.label)+'</small><em>/ '+c.total+'</em></span>').join('')+'</div>'):'';
        let run=0,best=0,ub=0,bub=0,cs=0; F.forEach(g=>{run=g.r==='W'?run+1:0;best=Math.max(best,run);ub=g.r!=='L'?ub+1:0;bub=Math.max(bub,ub);if(g.ga===0)cs++;});
        const big=F.slice().sort((a,b)=>(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf)[0];
        const streak=F.length>=6?P('리그 연속 기록','리그 '+F.length+'경기','<div class="dp-form">'+F.map(g=>'<i class="'+(g.r==='W'?'w':g.r==='L'?'l':'d')+'" title="'+E(g.d.slice(5)+' '+g.o+' '+g.gf+'–'+g.ga)+'"></i>').join('')+'</div><div class="dp-facts"><span><b>'+best+'</b>리그 최다 연승</span><span><b>'+bub+'</b>리그 최장 무패</span><span><b>'+cs+'</b>무실점 경기</span><span><b>'+F.filter(g=>g.gf>=3).length+'</b>3골 이상 경기</span>'+(big?'<span><b>'+big.gf+'–'+big.ga+'</b>최다 점수 차 '+E(big.o)+'전</span>':'')+'</div>'):'';
        return {drop:['업적 도감'],left:streak,top:rings};
      }
      if(key==='club'){
        const c=S.crowd||{}, V=[['예상',c.expected],['평균',c.average],['최근',c.last],['최다',c.best]].filter(x=>Number.isFinite(+x[1])&&+x[1]>0);
        let crowd=''; if(V.length>=2){const lo=Math.min(...V.map(x=>x[1])), hi=Math.max(...V.map(x=>x[1])), w=Math.max(1,hi-lo);
          crowd=P('홈 관중',(c.homeGames?'홈 '+c.homeGames+'경기 · ':'')+'차이가 보이게 '+daNum(lo)+'명부터 '+daNum(hi)+'명까지만 그림','<div class="dp-axis">'+daAxis(V,lo,w)+'<i></i></div>');}
        const b=bdShort(S.board), u=bdShort(S.supporters), tone=t=>/매우 만족|열광|기대 이상/.test(t||'')?'good':/불만|실망|위태|이하/.test(t||'')?'bad':'', cell=t=>'<b class="'+tone(t)+'">'+E(t||'—')+'</b>';
        const rate=b.overall||u.overall?P('이사회와 서포터 평가','항목별','<div class="dp-rate"><span></span><em>이사회</em><em>서포터</em>'+[['종합','overall'],['경기 성적','matches'],['선수단','squad'],['이적 활동','transfers']].map(([l,k])=>'<span>'+l+'</span>'+cell(b[k])+cell(u[k])).join('')+'</div>'+(S.leagueObjective?'<div class="do-note">리그 목표 · '+E(S.leagueObjective)+'</div>':'')):'';
        return {drop:['홈 관중','이사회와 서포터'],lead:crowd+rate};
      }
      if(key==='table'&&T.length>=6){
        const lo=Math.min(...T.map(t=>t.points)), hi=Math.max(...T.map(t=>t.points)), w=Math.max(1,hi-lo);
        const at=p=>(p-lo)/w*94+3, ends=[], own=T.find(t=>t.mine||t.team===S.club); let said=999;
        const steps=T.slice().sort((a,b)=>a.pos-b.pos).map(t=>{const x=at(t.points), free=ends.findIndex(v=>v-x>=8), lane=free<0?ends.length:free, mine=t===own, say=mine||said-x>=4.4&&(!own||Math.abs(at(own.points)-x)>=5); ends[lane]=x; if(say)said=x;
          return '<span class="'+(mine?'me ':'')+'z-'+E(t.zone||'none')+'" style="left:'+((t.points-lo)/w*94+3).toFixed(1)+'%;--l:'+lane+'" title="'+E(t.pos+'위 '+t.team+' '+t.points+'점')+'">'+(Number.isSafeInteger(+t.logo)&&+t.logo>0?'<img src="'+(mine&&S.hasCrest&&S.club===state.data?.club?'/img/crest?v='+encodeURIComponent(S.club):'/img/club/'+(+t.logo))+'" alt="" decoding="async" onerror="this.remove()">':'')+(say?'<b>'+t.points+'</b>':'')+'</span>';}).join('');   // recap-fit-v1: a new row whenever two crests would touch
        return daPanel('승점 사다리',lo+'점부터 '+hi+'점까지','<div class="dp-ladder" style="height:'+(2.7+ends.length*2.5).toFixed(1)+'em">'+steps+'<i></i></div>','do-panel dp-pic')+(tableMore||'');
      }
      if(key==='market'){
        const P=sq.filter(p=>+p.wage>0&&+p.rating>0&&(p.apps||0)>0); if(P.length<5)return '';
        const wx=Math.max(...P.map(p=>p.wage)), r0=Math.min(...P.map(p=>p.rating))-.1, r1=Math.max(...P.map(p=>p.rating))+.1;
        const best=P.slice().sort((a,b)=>b.rating/b.wage-a.rating/a.wage)[0], worst=P.slice().sort((a,b)=>a.rating/a.wage-b.rating/b.wage)[0];
        return daPanel('주급과 평점','오른쪽 높은 주급 · 위 높은 평점','<div class="dp-scatter"><em>평점 '+daNum(r1,'',1)+'</em><em>'+daNum(r0,'',1)+'</em>'+P.map(p=>'<span class="'+(p===best?'good':p===worst?'bad':'')+'" style="left:'+(p.wage/wx*90+4).toFixed(1)+'%;bottom:'+((p.rating-r0)/(r1-r0)*82+6).toFixed(1)+'%" title="'+E(cleanName(p.name)+' · '+(p.wageText||'')+' · 평점 '+daNum(+p.rating,'',2))+'">'+(/^\d+$/.test(String(p.id??''))?'<img src="/img/face/'+p.id+'" alt="" decoding="async" onerror="this.remove()">':'')+(p===best||p===worst?'<b>'+E(lastName(p.name))+'</b>':'')+'</span>').join('')+'</div><div class="do-note">주급 대비 평점이 가장 좋은 선수는 '+E(cleanName(best.name))+', 가장 아쉬운 선수는 '+E(cleanName(worst.name))+'</div>','do-panel dp-pic');
      }
      if(key==='next'){
        const yr={}, age=[0,0,0,0,0], lab=['~20','21~','25~','29~','33~'];
        sq.forEach(p=>{const y=String(p.contract||'').slice(0,4);if(/^\d{4}$/.test(y))(yr[y]=yr[y]||[]).push(p);if(p.age>0)age[p.age<=20?0:p.age<=24?1:p.age<=28?2:p.age<=32?3:4]++;});
        const Y=Object.keys(yr).sort(), my=Math.max(1,...Y.map(y=>yr[y].length)), ma=Math.max(1,...age); if(!Y.length)return '';
        const col=(n,m,l,faces='',c='')=>'<div class="'+c+'"><b>'+n+'</b><i style="height:'+Math.max(4,n/m*100)+'%"></i><span>'+faces+'</span><small>'+E(l)+'</small></div>';
        const st=S.status||{}, left=+st.remaining||0; let odds='';
        if(left>0&&left<11&&T.length>=6&&me.points!=null){const total=me.played+left, mx=me.points+left*3, bestPos=1+T.filter(t=>t!==me&&t.team!==S.club&&t.points>mx).length, safe=1+T.filter(t=>t.team!==S.club&&t.points+(total-t.played)*3>=me.points).length;
          const row=(w)=>{const p=me.points+w*3;return '<div class="dp-cmp"><span>'+(w===left?'전승':w===0?'전패':w+'승 '+(left-w)+'패')+'</span><b>'+p+'점</b><em></em><b>'+(1+T.filter(t=>t.team!==S.club&&t.points>p).length)+'위 이상</b></div>';};
          odds=daPanel('남은 '+left+'경기 경우의 수','최고 '+bestPos+'위 · 최소 '+safe+'위 확보',Array.from({length:left+1},(_,i)=>row(left-i)).join('')+'<div class="do-note">오른쪽 순위는 다른 팀이 지금 승점에서 멈췄을 때 기준이에요.</div>','do-panel dp-pic');}
        return odds+daPanel('계약 끝나는 해 · 나이 분포','선수단 '+sq.length+'명','<div class="dp-cols"><div>'+Y.map((y,i)=>col(yr[y].length,my,y.slice(2)+'년',yr[y].slice().sort((a,b)=>(b.apps||0)-(a.apps||0)).slice(0,Y.length>4?1:Y.length>3?2:3).map(p=>/^\d+$/.test(String(p.id??''))?'<img src="/img/face/'+p.id+'" alt="" title="'+E(cleanName(p.name))+'" decoding="async" onerror="this.remove()">':'').join(''),i?'':'soon')).join('')+'</div><div>'+age.map((n,i)=>col(n,ma,lab[i])).join('')+'</div></div>','do-panel dp-pic');
      }
    }catch(e){}
    return '';
  }
  // award-open-v1 (jacob 12-26 "C 결산 안에서 열기"): the club's winners at the top of 수상·기록. The award and the number first, a press shows who.
  const AO_SAY={
    goal:['공만 오면 일단 들어간다','상대 수비수들 꿈에 나올 듯','골 냄새를 맡는다니까','이 맛에 축구 본다'],
    assist:['떠먹여 주는 축구','눈이 등에도 달렸다','골은 남이 넣어도 표는 이 선수 준다','패스 하나로 끝냈다'],
    iron:['쉬는 날이 없었다','이 정도면 무쇠다','집보다 경기장에 오래 있었다','여름엔 좀 쉬어요'],
    sign:['영입팀 보너스 줍시다','데려오길 잘했다','첫날부터 우리 선수 같았다','이런 영입 또 해 주세요'],
    young:['앞으로 십 년은 걱정 없다','벌써 이 정도면 반칙이지','크는 게 눈에 보인다','다음 시즌엔 더 무섭겠다'],
    mvp:['제발 팔지만 마세요','이 선수 없었으면 어쩔 뻔했나','유니폼에 이름 새기러 간다','올해는 이 선수 거다']};
  const aoList=S=>{const R=window.YG.awards.rows(S);return ['goal','assist','iron','sign','young','mvp'].map(k=>R.find(r=>r.k===k)).filter(r=>r&&(k=>!k||/^(jackpot|value|hit|good|fine|even)$/.test(k))(r.grade));};
  // the first chapter names the same people, so until an award is opened it keeps the number and leads to the ceremony. The other looks have no ceremony and hide nothing.
  const aoShut=S=>{if(!window.YG.awards||S._rvArchived||state.rvShot||!window.YG.reviewFinal(S))return [];const L=aoList(S),seen=window.YG.awards.seen(S);return L.length<3?[]:L.map(r=>r.k).filter(k=>!seen.includes(k));};
  const aoGoAt=k=>' role="button" tabindex="0" data-ao-go="'+k+'"',aoGo=(k,t)=>'<span class="ao-go"'+aoGoAt(k)+'>'+t+'</span>';
  function aoJump(v,k){state.awTab='cab';state.awAt=k;rvGo('honours');}
  function awShow(S){
    if(!window.YG.awards||!window.YG.reviewFinal(S))return null;
    const L=aoList(S);if(L.length<3)return null;
    const seen=S._rvArchived||state.rvShot?null:window.YG.awards.seen(S),isOpen=r=>!seen||seen.includes(r.k),left=L.filter(r=>!isOpen(r)).length;
    return {left};
  }
  function daPage(S,key,clean){
    const info=key==='home'?daHome(S):key==='players'?daPlayers(S):denseOther(S,key);
    const stats=info.stats.map(([lab,value,sub])=>'<div><span>'+esc(lab)+'</span><b title="'+esc(value??'—')+'">'+esc(value??'—')+'</b><small title="'+esc(sub||'')+'">'+esc(sub||'')+'</small></div>').join('');
    const M=(key==='home'||key==='players')&&meritCurrent(S);
    const dist=key==='players'&&M?meritDistribution(M):'';
    const aw=info.aw=key==='honours'&&!clean?awShow(S):null;
    if(key==='home'&&!clean)info.shut=aoShut(S);
    const top=key==='home'?daMedals(S,info.shut)+(M?meritTop(S,M):''):(info.stage||'');
    const hero=clean?'':daHero(S,key,info), pic=hero||clean?daPic(S,key):'';
    if(pic){   // drawn panels: on top of the right column, at the foot of the left one, or in place of a plain bar panel
      const o=typeof pic==='string'?{top:pic}:pic; let h=info.html;
      (o.drop||[]).forEach(t=>h=h.replace(new RegExp('<section class="da-box[^"]*"><header><b>'+t+'</b>[^]*?</section>'),''));
      const cut=h.lastIndexOf('<div class="do-stack">');
      if(cut>0&&(o.top||o.left))h=h.slice(0,cut).replace(/<\/div>$/,(o.left||'')+'</div>')+'<div class="do-stack">'+(o.top||'')+h.slice(cut+22);
      if(o.lead)h=h.replace('<div class="do-stack">',()=>'<div class="do-stack">'+o.lead);
      if(o.row)h=h.replace('<div class="da-bottom">','<div class="da-bottom dp-4">').replace('</section></div><div class="da-bottom da-foundation">',()=>'</section>'+o.row[0]+'</div><div class="da-bottom da-foundation dp-4">').replace(/<\/div><\/div>$/,()=>o.row[1]+'</div></div>');
      if(o.aside)h=/<div class="merit-more">/.test(h)?h.replace('</div></div><div class="merit-more">',()=>(o.ages||'')+'</div></div><div class="merit-more">'):h.replace(/<\/div><\/div><\/div>$/,()=>o.aside+'</div></div></div>');
      info.html=h;
    }
    {const more=rvMoreRow(S,key,clean);info.html=clean?more+info.html:info.html+more;}   // the other looks print them first under their '모든 기록'
    if(clean)return {...info,extra:dist+top};
    return {summary:info.summary,main:info.html,html:'<div class="da-book da-'+key+(M?' merit-active':'')+(hero?' da-staged':'')+(aw&&aw.left?' ao-closed':'')+'">'+(hero?hero+(dist?'<div class="da-kpi">'+dist+'</div>':''):'<div class="da-kpi">'+stats+dist+'</div>')+top+'<div class="da-main">'+info.html+'</div></div>'};
  }
  const daNum=(n,u='',digits)=>Number.isFinite(n)?n.toLocaleString('ko-KR',digits==null?{}:{minimumFractionDigits:digits,maximumFractionDigits:digits})+u:'—';
  const daTable=(heads,rows,cls='')=>rows.length?'<table class="'+cls+'"><thead><tr>'+heads.map(t=>'<th>'+esc(t)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(t=>'<td>'+(t??'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'<p class="da-msg">기록 없음</p>';
  const daRun=r=>r&&[r.won,r.drawn,r.lost].every(Number.isFinite)?r.won+'승 '+r.drawn+'무 '+r.lost+'패':'—';
  const daFlag=t=>'<i class="da-res da-'+({W:'win',D:'draw',L:'loss'}[t]||'draw')+'">'+({W:'승',D:'무',L:'패'}[t]||'—')+'</i>';
  function daChart(S){
    const a=(S.chart?.rounds||[]).filter(p=>p?.round>0).sort((p,q)=>p.round-q.round);
    if(!a.length)return daPanel('시즌 흐름','라운드별 기록','<p class="da-msg">아직 기록된 라운드가 없어요.</p>');
    const first=a[0],last=a[a.length-1],title=first.round+'–'+last.round+'R',pos=a.every(t=>t.pos>0);
    const points=a.filter(t=>Number.isFinite(t.points)), work=pos?a:points;
    const list=()=>daTable(['라운드','결과','순위','누적 승점'],a.map(t=>[t.round+'R',daFlag(t.res),daNum(t.pos,'위'),daNum(t.points,'점')]));
    const suffix=title;
    if(!work.length)return daPanel('시즌 흐름',suffix,list());
    const values=work.map(t=>pos?t.pos:t.points),lo=Math.min(...values),hi=Math.max(lo+1,...values);
    const x=t=>100*(t.round-first.round)/Math.max(1,last.round-first.round);
    const y=t=>pos?(t.pos-lo)*100/(hi-lo):(hi-t.points)*100/(hi-lo);
    const pts=work.map(t=>x(t)+','+y(t)).join(' ');
    const svg='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,100 '+pts+' '+x(work[work.length-1])+',100" fill="currentColor" opacity=".07"/><polyline points="'+pts+'" fill="none" stroke="currentColor" stroke-width="2.7" vector-effect="non-scaling-stroke"/></svg>';
    const chart='<div class="da-line"><div class="da-graph">'+svg+
      [0,1].map(i=>'<label style="top:'+i*100+'%">'+daNum(pos?(i?hi:lo):(i?lo:hi),pos?'위':'점')+'</label>').join('')+
      work.map(t=>{const tip=t.round+'R · '+daNum(t.pos,'위')+' · '+daNum(t.points,'점');return '<span tabindex="0" class="da-dot'+(y(t)<52?' da-below':'')+'" style="left:'+x(t)+'%;top:'+y(t)+'%;--dx:'+(-x(t))+'%" aria-label="'+tip+'"><em>'+tip+'</em></span>';}).join('')+'</div>'+
      '<div class="da-rounds">'+a.map((t,i)=>i===a.length-1||i%Math.max(1,Math.ceil(a.length/11))===0&&i<a.length-Math.ceil(a.length/16)?'<span style="left:'+x(t)+'%">'+t.round+'R'+(a.length<=14?daFlag(t.res)+'<b>'+daNum(t.points)+'</b>':'')+'</span>':'').join('')+
      (a.length<=14?'<label>결과<br>누적</label>':'')+'</div></div>';
    return daPanel('시즌 흐름',(pos?'순위 · 누적 승점':'누적 승점')+'　/　'+suffix,chart,'da-chart '+(a.length>14?'da-long':''));
  }
  // rec-up-v1: the first chapter shows the whole season from the games Yagobi filed (this club · this season only;
  // an archived season, or a season with too few filed games, keeps the old cards).
  function daUp(S,st){
    const Y=window.YG,L=state.data,out={};
    if(!Y||!L||S._rvArchived||S.club!==L.club||S.season!==L.season)return out;
    try{
      let games=(Y.seasonGames(S)||[]).filter(g=>g&&g.date&&g.opp&&/^[WDL]$/.test(g.res)).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
      const lg=games.filter(g=>g.lg===true||g.league===true),league=lg.length>=6;
      if(league)games=lg;
      if(games.length>=6){
        let run=0,best=0;
        games.forEach(g=>{run=g.res==='W'?run+1:0;best=Math.max(best,run)});
        const left=league&&st.remaining>0&&games.length+st.remaining<=64?st.remaining:0;
        out.cal='<div class="da-pair"><b>'+(league?'리그 ':'')+games.length+'경기</b><div class="da-cal">'+games.map(g=>'<i class="da-'+({W:'win',D:'draw',L:'loss'}[g.res])+'" title="'+esc(String(g.date).slice(5,10).replace('-','.')+' '+g.opp+(g.home==null?'':g.home?' 홈':' 원정')+' '+daNum(+g.gf)+'–'+daNum(+g.ga))+'"></i>').join('')+'<i class="da-left" title="남은 경기"></i>'.repeat(left)+'</div><strong>최다 '+best+'연승</strong></div>';
      }
    }catch(_){}
    try{
      const R=(Y.mcSeason(S)||[]).filter(r=>r&&!r.live&&r.done!==false&&Number.isFinite(+r.hs)&&Number.isFinite(+r.as)&&Array.isArray(r.ev)&&Y.mcLeagueMatch(S,r));
      const first=[[0,0,0],[0,0,0]],us6=[0,0,0,0,0,0],th6=[0,0,0,0,0,0],duo={},pts=(a,b)=>a>b?3:a===b?1:0;
      let seen=0,back=0,blown=0,gain=0,lost=0;
      R.forEach(r=>{
        const mh=r.mineHome!=null?!!r.mineHome:r.home===S.club,us=+(mh?r.hs:r.as),th=+(mh?r.as:r.hs);
        const goals=r.ev.filter(e=>e&&e.k==='goal'&&Number.isFinite(+e.t)).sort((a,b)=>+a.t-+b.t);
        if(goals.length!==us+th)return;   // only games whose goals were all filed
        seen++;
        let a=0,b=0,a80=0,b80=0;
        goals.forEach(e=>{
          const ours=!!e.home===mh,k=Math.min(5,Math.max(0,Math.floor((+e.t-1)/15)));
          if(ours){a++;us6[k]++;if(e.ast&&e.who&&!e.og){const key=e.ast+'\u0001'+e.who;duo[key]=(duo[key]||0)+1}}else{b++;th6[k]++}
          if(+e.t<80){a80=a;b80=b}
        });
        if(goals.length){const f=!!goals[0].home===mh?0:1,k=us>th?0:us===th?1:2;first[f][k]++;if(f&&!k)back++;if(!f&&k===2)blown++}
        const d=pts(us,th)-pts(a80,b80);
        if(d>0)gain+=d;else lost-=d;
      });
      if(seen>=5){
        const all=daLeague(S).played,basis=all>seen?all+'경기 중 '+seen+'경기':'리그 '+seen+'경기',row=(t,q)=>[t+' '+(q[0]+q[1]+q[2])+'경기',q[0]+'승 '+q[1]+'무 '+q[2]+'패',daNum(q[0]*3+q[1],'점')];
        out.how=daPanel('승점을 어떻게 땄나',basis,daTable(['상황','전적','승점'],[row('먼저 넣은',first[0]),row('먼저 먹은',first[1]),['역전승 · 역전패',back+'번 · '+blown+'번',''],['<span title="80분 이후의 골로 얻은 승점과 잃은 승점">80분 뒤 얻고 · 잃은</span>',daNum(gain,'점')+' · '+daNum(lost,'점'),'']]));
        const top=Math.max(1,...us6,...th6),pairs=Object.keys(duo).filter(k=>duo[k]>=2).sort((x,y)=>duo[y]-duo[x]).slice(0,3);
        out.goals=daPanel('골 시간대 · 콤비',basis,'<div class="da-duo"><div class="da-tb" title="위 득점 · 아래 실점">'+['1–<wbr>15','16–<wbr>30','31–<wbr>45','46–<wbr>60','61–<wbr>75','76–<wbr>90+'].map((t,i)=>'<div><b>'+us6[i]+'</b><u><i style="height:'+Math.round(us6[i]*100/top)+'%"></i></u><u><i style="height:'+Math.round(th6[i]*100/top)+'%"></i></u><b>'+th6[i]+'</b><span>'+t+'</span></div>').join('')+'</div>'+
          (pairs.length?daTable(['도움 → 골','골'],pairs.map(k=>[k.split('\u0001').map(x=>esc(cleanName(x))).join(' → '),daNum(duo[k],'골')])):'')+'</div>');
      }
    }catch(_){}
    return out;
  }
  function daHome(S){
    const st=S.status||{}, t=daLeague(S), n=daNum, done=window.YG.reviewFinal(S), count=t.played, rem=st.played==null||count===st.played?st.remaining:null;
    const table=(S.table||[]).filter(Boolean),r=S.records||{}, extra=S.extras||{},games=(S.next||[]).filter(p=>p?.opp&&(!p.date||!S.gameDate||p.date>=S.gameDate));
    const above=table.find(q=>q.pos===t.pos-1),gap=above?.points-t.points;
    // league-over-v1 (PC 12-24, 46 of 46 played: '예상 승점', '전승 시', '남은 경기'): the last league game is played, FM's season is not closed yet
    const over=done||!!(S._rvPending&&rem===0&&count>0);
    const summary=over?S.club+' · '+n(t.pos,'위')+'로 마친 '+(done?'시즌':'리그'):!count?'새 시즌을 기다리며':above&&Number.isFinite(t.points)&&gap>=0?
      above.pos+'위와 '+(gap?'승점 '+gap+'점 차':'동점')+(rem>0?' · 남은 '+rem+'경기':''):t.pos===1?'리그 선두를 달리는 '+S.club:S.club+' · '+n(count,'경기')+'의 기록';
    const pace=count>0&&Number.isFinite(t.points)?t.points/count:null,rate=v=>count&&Number.isFinite(v)?'경기당 '+n(v/count,'골',2):'';
    const stats=[['리그 순위',done||count>0?n(t.pos,'위'):'—',[n(st.size,'팀'),{playoff:'플레이오프권',up:'승격권',champion:'선두'}[t.zone]].filter(Boolean).join(' · ')],['승점',n(t.points,'점'),daRun(t)],['득점',n(t.gf,'골'),rate(t.gf)],['실점',n(t.ga,'골'),rate(t.ga)],['승률',count&&Number.isFinite(t.won)?n(t.won*100/count,'%',1):'—',n(count,'경기')+' 중 '+n(t.won,'승')],[over?'리그 경기':'남은 경기',n(over?count:rem,'경기'),over?(done?'시즌 종료':'모두 치렀어요'):games.length&&games.every(g=>g.home!=null)?'일정 내 홈 '+games.filter(g=>g.home).length+' · 원정 '+games.filter(g=>!g.home).length:'']];
    if(!done&&!count&&!(S.fixtures||[]).some(g=>g&&g.r&&g.l))return {summary,stats,html:modPiece('empty','page',['recap',S])};   // em-one-v1: eight empty boxes before the first league game
    const metrics=over?[['경기당 승점',n(pace,'점',2)],['최종 승점',n(t.points,'점')],['리그 순위',n(t.pos,'위')]]:[['경기당 승점',n(pace,'점',2)],['예상 승점',n(pace!=null&&rem!=null?Math.round(pace*(count+rem)):null,'점')],['전승 시',n(t.points!=null&&rem!=null?t.points+rem*3:null,'점')]];
    const form=String(t.form||'').replace(/[^WDL]/g,'').slice(-5);
    const up=daUp(S,st);   // rec-up-v1
    const future=daPanel(done?'시즌 결과':over?'리그 결과':'승점 전망',n(count,'경기')+' 기준','<div class="da-metrics">'+metrics.map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('')+'</div>'+
      '<div class="da-wide">'+daTable([t.pos===1?'뒤쫓는 구단':'상위 구단','순위','승점','승점 차'],(t.pos===1?table.filter(q=>q.pos===2||q.pos===3):table.filter(q=>q.pos<t.pos).slice(-2)).map(q=>[reviewTeam(S,q.team,q.logo),n(q.pos,'위'),n(q.points,'점'),n(q.points!=null&&t.points!=null?q.points-t.points:null,'점')]))+'</div>'+
      (up.cal||'')+'<div class="da-pair"><b>최근 '+(form.length?form.length+'경기':'경기')+'</b><div>'+([...form].map(daFlag).join(' ')||'—')+'</div><strong>'+(form?daRun({won:form.split('W').length-1,drawn:form.split('D').length-1,lost:form.split('L').length-1}):'—')+'</strong></div>','da-outlook');
    const fixtures=games.map((g,i)=>{const q=table.find(v=>v.team===g.opp&&g.league!==false)||{};
      return '<tr tabindex="0" data-da-game="'+S.next.indexOf(g)+'"><td>'+esc(g.date?.slice(5,10).replace('-','.')||'—')+'</td><td>'+reviewTeam(S,g.opp,g.logo)+'</td><td>'+(g.home==null?'—':g.home?'홈':'원정')+'</td><td>'+n(q.pos,'위')+'</td><td class="da-val">'+n(q.points,'점')+'</td></tr>';}).join('');
    const last=games[games.length-1],lastMeet=games[0]?.meetings?.[0];
    const closer=last&&games.length===rem&&games.every(g=>g.league===true)?'<div class="da-pair"><span>리그 마지막 상대</span><b>'+esc(last.opp)+'</b></div>':'';
    const recent=lastMeet?'<div class="da-pair"><span>'+esc(games[0].opp)+'전 직전 맞대결</span><b>'+n(lastMeet.gf)+' – '+n(lastMeet.ga)+'</b></div>':'';
    const tail=(S.fixtures||[]).filter(g=>g&&g.r).slice(-7).reverse();   // a finished season has no next match: the last ones instead of an empty box
    const schedule=!fixtures&&tail.length?daPanel('마지막 경기들','모든 대회 · 최근 순',daTable(['날짜','상대','대회','결과'],tail.map(g=>[esc(String(g.d||'').slice(5,10).replace('-','.')),(q=>q?reviewTeam(S,g.o,q.logo):esc(g.o))(table.find(v=>v.team===g.o))+' <small>'+(g.h?'홈':'원정')+'</small>','<span title="'+esc(g.c||'')+'">'+esc(g.c&&g.c===S.division?'리그':compShort(g.c).replace('챔피언스리그','챔스').replace(/^(유로파|컨퍼런스)리그$/,'$1'))+'</span>',daFlag(g.r)+'\u00a0'+n(g.gf)+'\u00a0–\u00a0'+n(g.ga)]),'da-last')):daPanel('다음 일정','경기를 눌러 카드 열기',fixtures?'<table class="da-fix"><thead><tr><th>날짜</th><th>상대</th><th>장소</th><th>순위</th><th>승점</th></tr></thead><tbody>'+fixtures+'</tbody></table><div class="da-pair"><span>'+esc(games[0]?.comp||'')+'</span><button data-rvpage="next">전체 일정 ›</button></div><div class="da-wide">'+(recent||closer)+'</div>':'<p class="da-msg">예정된 경기가 없어요.</p>');
    const months=(extra.weather||[]).filter(Boolean),board=bdShort(S.board),grade=String(S.achievements?.rank||'').replace(/^(?:시즌|업적) 평가\s*[:：]\s*/,'')||board.overall||'—';
    const weather=longHead('시즌 날씨',extra.weatherHeadline||'월별 기록',daTable(['월','날씨','월 성적'],months.map(w=>[esc(w.month||'—'),esc((w.icon||'')+' '+(w.label||'—')),esc(w.record||'—')]))+'<div class="da-wide">'+months.filter(w=>w.note).map(w=>'<div class="da-pair">'+esc(w.month)+' '+esc(w.note)+'</div>').join('')+'<div class="da-pair"><span>기록한 달</span><b>'+n(months.length,'개월')+'</b></div></div><div class="da-pair da-compact"><b>시즌 성적표</b><strong>'+esc(grade)+(board.overall?' · 이사회 '+esc(board.overall):'')+'</strong></div>'+daNotes(S),'da-weather');
    const split=[r.home,r.away],both=split.every(Boolean),basis=both?n(r.home.played+r.away.played,'경기'):'';
    const sides=daTable(['장소','전적','득점','실점'],split.flatMap((u,i)=>u?[[i?'원정':'홈',daRun(u),n(u.gf),n(u.ga)]]:[]));
    const moment=daPanel('시즌의 순간들','모든 대회 '+basis,[r.biggestWin,r.heaviestDefeat].map((g,i)=>'<div class="da-moment"><b>'+(i?'가장 큰 패배':'가장 큰 승리')+'</b><strong>'+n(g?.gf)+' – '+n(g?.ga)+'</strong><span>'+esc(g?[g.date?.slice(5).replace('-','.'),g.opp,g.home==null?'':g.home?'홈':'원정'].join(' '):'—')+'</span></div>').join('')+
      '<div class="da-compact">'+sides+'</div><div class="da-wide">'+daTable(['항목','기록'],[['최다 연승 · 모든 대회',n(r.longestWin,'경기')],['최장 무패 · 모든 대회',n(r.longestUnbeaten,'경기')],['무실점 · 모든 대회',n(r.cleanSheets,'경기')]])+'</div>');
    let scorecard='';
    if(count&&[t.won,t.ga,t.gf,t.points].every(Number.isFinite))scorecard=rvSafe(()=>{
      const view=daConsistent(S);
      const doc=new DOMParser().parseFromString(seasonColumnHtml(view,!done,seasonPicks(view)),'text/html');
      const items=[...doc.querySelectorAll('.col-grades>div')].map(el=>['span','b','small'].map(sel=>esc(el.querySelector(sel)?.textContent.trim()||'—')))
        .filter(([label])=>['공격','수비','기대 대비','유스'].includes(label)&&!(label==='유스'&&S.youth?.debuts==null)&&!(label==='기대 대비'&&!S.media));
      if(items.length)items.unshift(['이사회',esc(board.overall||'—'),'종합 평가']);
      return items.length?daTable(['항목','평가','근거'],items):'';
    });
    const grades=daPanel('시즌 성적표',grade,scorecard||daTable(['평가 항목','평가'],[['이사회 종합',board.overall],['경기 성과',board.matches],['선수단',board.squad],['이적 시장',board.transfers],['서포터 종합',S.supporters?.overall]].map(([k,v])=>[k,esc(v||'—')])));
    const venues=daPanel('홈과 원정','모든 대회 '+basis,sides+split.map((q,i)=>q&&q.played&&Number.isFinite(q.won)?'<div class="da-pair"><span>'+(i?'원정':'홈')+' 승률</span><meter min="0" max="'+q.played+'" value="'+q.won+'"></meter><strong>'+n(100*q.won/q.played,'%',1)+'</strong></div>':'').join(''));
    const comps=daPanel('대회별 기록','모든 대회 '+basis,daTable(['대회','경기','승','무','패','무실점'],(r.comps||[]).filter(q=>q&&!q.sep).map(q=>['<span title="'+esc(q.name)+'">'+esc(compShort(q.name))+'</span>',n(q.played),n(q.won),n(q.drawn),n(q.lost),n(q.cleanSheets)]))+'<div class="da-pair"><span>무득점</span><strong>'+n(r.failedToScore,'경기')+'</strong></div>');
    return {summary,stats,html:'<div class="da-grid"><div class="da-top">'+daChart(S)+future+'</div><div class="da-bottom">'+schedule+(up.how||weather)+moment+'</div><div class="da-bottom da-foundation">'+grades+(up.goals||venues)+comps+'</div></div>'};
  }
  function daWho(p){
    if(!p)return '—';
    return '<span class="da-name">'+faceHtml(Number.isSafeInteger(+p.id)&&+p.id>0?p.id:null,p.name,'face xs','me')+'<b>'+esc(p.name)+'</b></span>';
  }
  function daPerson(S,p){
    if(!p)return '';
    const match=S._rvArchived?(state.data.club===S.club&&(state.data.squad||[]).some(q=>q.name===p.name&&q.id!=null&&q.id===p.id)):true;
    return match?' tabindex="0" data-pid="'+esc(p.name)+'"'+(p.id!=null?' data-puid="'+esc(p.id)+'"':''):'';
  }
  function meritSquad(S,M){
    const all=daRoster(S);
    if(!M)return all;
    return all.map(p=>({...p,merit:M.find(p)})).filter(p=>!p.merit?.loan);
  }
  function daList(S){
    const cols=[['name','선수'],['pos','포지션'],['apps','출전'],['starts','선발'],['minutes','시간'],['goals','골'],['assists','도움'],['ap','공격 P'],['rating','평점'],['xg','xG']];
    const M=meritCurrent(S),rows=meritSquad(S,M);
    if(M){
      cols.splice(1,0,['score','점수'],['grade','등급']);
    }
    if(!rows.some(p=>p.xg!=null))cols.pop();
    const by=cols.some(c=>c[0]===state.daSort?.key)?state.daSort:null;
    const sort=by?.key||(M?'score':'ap'),dir=by?.dir||-1;
    const get=(p,key)=>key==='score'?p.merit?.score:key==='grade'?
      (p.merit?.grade?['F','D','D+','C','C+','B','B+','A','A+','S','S+'].indexOf(p.merit.grade):null):
      key==='pos'?daPos(p.pos||p.poss):p[key];
    rows.sort((p,q)=>{
      const a=get(p,sort),b=get(q,sort);
      if(a==null||b==null)return (a==null)-(b==null);
      return dir*(typeof a==='string'?a.localeCompare(String(b),'ko'):a-b)||(sort==='grade'?dir*(p.merit.score-q.merit.score):by?0:(q.goals-p.goals||q.apps-p.apps));
    });
    const wide=state.rvShot||rvLookNow()!=='now'||innerWidth>=1780&&innerHeight>=1050,size=wide?Math.max(1,rows.length):innerWidth>1080?12:innerHeight>=815?8:5;
    const start=wide?0:state.daStart=Math.min(Math.floor(Math.max(0,rows.length-1)/size)*size,Math.floor((state.daStart||0)/size)*size);
    const heads=cols.map(([k,lab])=>'<th aria-sort="'+(sort===k?(dir===1?'ascending':'descending'):'none')+'"><button data-da-sort="'+k+'" title="내림차순 → 오름차순 → 기본 순서">'+(sort===k?(dir===1?'↑ ':'↓ '):'')+lab+'</button></th>').join('');
    const body=rows.slice(start,start+size).map((p,i)=>'<tr'+daPerson(S,p)+(i===0&&!start?' class="mine"':'')+'>'+cols.map(([k])=>{
      if(k==='grade')return '<td>'+meritGrade(p.merit)+'</td>';
      const v=get(p,k);
      if(k==='score')return '<td class="merit-score">'+daNum(v)+'</td>';
      if(M&&k==='pos')return '<td class="merit-pos" title="'+esc(v)+'">'+esc(posName(p.pos)||p.merit?.group||v)+'</td>';
      return '<td>'+(k==='name'?daWho(p):k==='pos'?esc(v):daNum(v,k==='minutes'?'분':'',k==='rating'||k==='xg'?2:0))+'</td>';
    }).join('')+'</tr>').join('');
    const move=(prev)=>'<button data-da-page="'+(prev?-size:size)+'" aria-label="'+(prev?'이전':'다음')+' 선수" '+((prev?start<=0:start+size>=rows.length)?'disabled':'')+'>'+(prev?'‹':'›')+'</button>';
    return '<div class="da-rows"><table data-own-sort class="da-squad"><thead><tr>'+heads+'</tr></thead><tbody>'+body+'</tbody></table></div><div class="da-pager"><span>— 미기록·집계 제외'+(!rows.some(p=>p.xg!=null)?'　·　xG 연결 자료 없음':'')+'</span>'+
      (rows.length>size?'<b>'+(start+1)+'–'+Math.min(start+size,rows.length)+' / '+rows.length+'명</b>'+move(true)+move(false):rows.length+'명')+'</div>';
  }
  function daRefresh(v){
    const el=v.querySelector('.da-roster .da-in')||v.querySelector('.ss-all .da-squad')?.closest('.da-in'),{S}=bookSelect(state.data);
    if(el&&S){el.innerHTML=daList(S);daSnug(v);}
  }
  function daAction(v,b){
    const {S}=bookSelect(state.data);if(!S)return;
    if(b.hasAttribute('data-da-game')){
      const g=S.next?.[+b.dataset.daGame];if(!g)return;
      const dialog=document.createElement('dialog'),meet=(g.meetings||[]).filter(Boolean);
      dialog.className='da-match';
      dialog.innerHTML='<form method="dialog"><button aria-label="닫기">닫기</button></form><strong>'+esc(g.opp)+'</strong><p>'+esc([g.date,g.comp,g.home==null?'':g.home?'홈':'원정'].filter(Boolean).join('　·　'))+'</p><h3>지난 맞대결</h3>'+
        daTable(['날짜','장소','득점','실점'],meet.map(t=>[esc(t.date),t.home==null?'—':t.home?'홈':'원정',daNum(t.gf),daNum(t.ga)]));
      document.body.appendChild(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();return;
    }
    const key=b.dataset.daSort;
    if(key){
      const prev=state.daSort||(meritCurrent(S)?{key:'score',dir:-1}:null);
      state.daSort=prev?.key!==key?{key,dir:-1}:prev.dir<0?{key,dir:1}:null;
      state.daStart=0;
    }else state.daStart=Math.max(0,(state.daStart||0)+Number(b.dataset.daPage));
    daRefresh(v);
    if(key)v.querySelector('[data-da-sort="'+key+'"]')?.focus({preventScroll:true});
  }
  function daPlayers(S){
    const n=daNum,M=meritCurrent(S),rows=meritSquad(S,M),active=rows.filter(p=>p.apps>0);
    const sort=k=>active.filter(p=>p[k]!=null).sort((p,q)=>q[k]-p[k]||(k==='rating'&&window.YG.byRate?window.YG.byRate(p,q):0)||q.apps-p.apps);
    const best=sort('ap').sort((p,q)=>q.ap-p.ap||q.goals-p.goals||q.apps-p.apps),rated=sort('rating'),goals=sort('goals');
    const top=goals.filter(p=>p.goals===goals[0].goals&&p.goals>0);
    const leaders=top.slice(0,2).map(p=>lastName(p.name)).join(' · ');
    const stat=(title,k,u='',digits=0)=>{const p=sort(k)[0];return [k==='assists'?leadLabel(active,p,k,title):title,n(p?.[k],u,digits),(k==='rating'?'1경기 이상 · ':'')+(p?.name||'—')];};
    const stats=[stat('공격 포인트','ap'),[top.length>1?'득점 공동 1위':'득점 선두',n(goals[0]?.goals,'골'),leaders||'—'],stat('최다 도움','assists','개'),stat('최고 평점(전체)','rating','',2),stat('최다 출전','apps',M&&innerWidth<=1360?'':'경기'),stat('출전 시간','minutes','분')];
    const summary=top.length>1?'나란히 '+top[0].goals+'골, '+top.length+'명의 득점 선두':best.length?best[0].name+' · 공격 포인트 '+best[0].ap+'개':'출전 기록이 쌓이면 순위가 나옵니다';
    const min=S.seasonMvpMin||Math.max(3,Math.round((daLeague(S).played||0)*.3)),eligible=active.filter(p=>p.apps>=min),ratedMin=rated.filter(p=>p.apps>=min),mvp=seasonMvpOf(S,ratedMin[0]);
    const attack=best.slice(0,6).map(p=>'<div class="da-attack"'+daPerson(S,p)+'>'+daWho(p)+'<div><i style="width:'+100*p.goals/(best[0].ap||1)+'%">'+(p.goals||'')+'</i><i style="width:'+100*p.assists/(best[0].ap||1)+'%">'+(p.assists||'')+'</i></div><strong>'+p.ap+'</strong></div>').join('');
    const graph=daPanel('공격 포인트','골　　 도움',attack,'da-bars');
    const award=daPanel('올해의 선수','야고비 선정 · '+min+'경기 이상',mvp?'<div class="da-mvp"'+daPerson(S,mvp)+'>'+daWho(mvp)+'<strong>'+n(mvp.rating,'',2)+'</strong><span>'+esc(daPos(mvp.pos))+'  ·  '+n(mvp.apps,'경기')+'  ·  '+n(mvp.goals,'골')+' '+n(mvp.assists,'도움')+'</span></div><div class="da-pair">기준 충족 '+eligible.length+'명 중 유효 평점 '+ratedMin.length+'명</div>':'<p class="da-msg">출전 기준을 충족하는 평점이 아직 없어요.</p>','da-award');
    const starts=daPanel('선발 상위 3명','',daTable(['선수','출전','선발'],sort('starts').slice(0,3).map(p=>[esc(lastName(p.name)),n(p.apps),n(p.starts)])),'da-wide');
    const squad=daPanel('선수단 전체 · '+rows.length+'명','열 제목으로 정렬　·　선수 카드 열기',daList(S),'da-roster');
    const ratings=daPanel('평점 상위 5명','출전 1경기 이상',daTable(['선수','출전','평점'],rated.slice(0,5).map(p=>[daWho(p),p.apps,'<b class="da-green">'+n(p.rating,'',2)+'</b>'])),'da-rates');
    const groups=[['골키퍼',/골키퍼/],['수비수',/수비수|풀백|윙백/],['미드필더',/미드필더/],['공격수',/윙어|스트라이커/]];
    const composition=daPanel('선수단 구성','등록 포지션 기준',groups.map(([label,rx])=>{const c=rows.filter(p=>rx.test(daPos(p.pos))).length;return '<div class="da-pair">'+label+'<meter min="0" max="'+(rows.length||1)+'" value="'+c+'"></meter><b>'+c+'명</b></div>';}).join('')+'<div class="da-pair">미출전 <b>'+rows.filter(p=>p.apps===0).length+'명</b></div>','da-wide');
    const joined=daPanel('시즌 중 합류와 유스','합류 기록 기준',daTable(['선수','출전','도움','평점'],rows.filter(p=>p.joinedMid).map(p=>[daWho(p),n(p.apps),n(p.assists),n(p.rating,'',2)]))+'<div class="da-pair">유스 데뷔 <strong>'+n(S.youth?.debuts,'명')+'</strong></div>','da-wide');
    if(M){
      const players=squad+meritLoans(S,M)+graph;
      const side=meritPitch(S,M)+award+ratings;
      return {summary,stats,html:'<div class="merit-grid"><div>'+players+'</div><div>'+side+
        '</div></div><div class="merit-more">'+starts+composition+joined+'</div>'};
    }
    return {summary,stats,html:'<div class="da-pgrid"><div class="da-top">'+graph+award+starts+'</div><div class="da-tables">'+squad+'<div class="da-aside">'+ratings+composition+joined+'</div></div></div>'};
  }
  // Use the season's totals throughout. A truncated transfer list is not a cash ledger.
  function denseMoney(S) {
    const m=S.market||{}, ok=Number.isFinite;
    const read=v=>{
      if(ok(v))return [v,'£'];
      const t=String(v||'').replace(/[,\s]/g,''), a=t.match(/^([£€$])(\d+(?:\.\d+)?)([KMB]?)$/i);
      if(a)return [+a[2]*({K:1e3,M:1e6,B:1e9}[a[3].toUpperCase()]||1),a[1]];
      if(/^(?:₩)?(?:[\d.]+억)?(?:[\d.]+만)?(?:[\d.]+)?원$/.test(t)&&/\d/.test(t)){
        let sum=0;
        for(const z of t.matchAll(/(\d+(?:\.\d+)?)(억|만)?/g))sum+=+z[1]*({억:1e8,만:1e4}[z[2]]||1);
        return [sum,'원'];
      }
      return [];
    };
    const show=(v,u)=>{
      const n=Math.abs(v),sign=v<0?'−':'';
      if(u==='원')return sign+(n>=1e8?+(n/1e8).toFixed(2)+'억':n>=1e4?Math.round(n/1e4).toLocaleString('ko-KR')+'만':Math.round(n))+' 원';
      return sign+u+(n>=1e6?(n/1e6).toFixed(1)+'M':n>=1e3?+(n/1e3).toFixed(1)+'K':Math.round(n));
    };
    const [paid,u]=read(m.paid), [received,v]=read(m.received);
    const net=ok(paid)&&ok(received)&&u===v?show(paid-received,u):m.net||(ok(m.netRaw)?show(m.netRaw,'£'):'—');
    let [total,currency]=read(m.arrivalsTotal);
    if(!ok(total)&&Array.isArray(m.arrivals)&&m.arrivals.length<40&&m.arrivals.every(t=>t&&(ok(t.amount)||t.free))){
      total=m.arrivals.reduce((s,t)=>s+(t.amount||0),0);currency='£';
    }
    const gap=Math.abs(paid-total);
    const note=ok(gap)&&u===currency&&gap>=1?'영입 명세와 '+show(gap,u)+' 차이':'';
    return {paid:m.paid??'—',received:m.received??'—',net,note};
  }
  // The chapter's top line and the full table use the same roster, clock and
  // tie-breaker. An archived contract must never open a current player by name.
  function rvExpiry(S){
    const contracts=[],exp=[];
    for(const p of Array.isArray(S.squad)?S.squad:[]){
      if(!p?.name||typeof p.contract!=='string'||!/^\d{4}-\d\d-\d\d/.test(p.contract))continue;
      const iso=p.contract.slice(0,10),m=dkMonths(S,p.contract),date=new Date(iso);
      if(!Number.isFinite(m)||!Number.isFinite(+date)||date.toISOString().slice(0,10)!==iso)continue;
      contracts.push(p);
      if(m>=0&&m<=13)exp.push(p);
    }
    exp.sort((a,b)=>a.contract.localeCompare(b.contract)||b.apps-a.apps);
    const n=exp.length,title=contracts.length?'13개월 내 계약 만료 <em>'+n+'명</em>':'계약 만료일을 확인할 수 없어요.';
    const list=n?'<div class="rv-expiry"><div style="--cols:'+Math.min(n,4)+'">'+exp.map(p=>{
      const name=esc(cleanName(p.name)),date=esc(p.contract.slice(0,10));
      return '<span title="'+name+' · '+date+'"'+(S._rvArchived||p.id==null?'':daPerson(S,p))+'><b>'+name+'</b><time datetime="'+date+'">'+date.replace(/-/g,'.')+'</time></span>';
    }).join('')+'</div>'+(n>4?'<button type="button" data-rvmore="외 '+(n-4)+'명" aria-expanded="false">외 '+(n-4)+'명</button>':'')+'</div>':'';
    return {contracts,exp,title,list,bar:'<div class="rv-due"><strong>'+title+'</strong>'+list+'</div>'};
  }
  function denseOther(S,key) {
    const st=S.status||{}, r=S.records||{}, m=S.market||{}, done=window.YG.reviewFinal(S);
    const list=a=>Array.isArray(a)?a.filter(Boolean):[], has=Number.isFinite;
    const txt=v=>esc(String(v==null||v===''?'—':v)), fmt=(v,u='')=>has(v)?v.toLocaleString('ko-KR')+u:'—';
    const sign=n=>has(n)?(n>0?'+':'')+fmt(n):'—', nOf=(a,u='명')=>Array.isArray(a)?fmt(list(a).length,u):'—';
    const pair=(s,t)=>[s,t].filter(x=>x!=null&&x!=='').join(' · ');
    const day=d=>d?String(d).slice(5,10).replace('-','.'):'—';
    const div=(cls,body)=>'<div class="do-'+cls+'">'+body+'</div>';
    const ink=(t,c='gold')=>'<b class="do-'+c+'">'+txt(t)+'</b>';
    const note=t=>t?div('note',txt(t)):'';
    const link=(key,t,live=false)=>live&&S._rvArchived?'':'<button type="button" class="do-link" '+(live?'data-rvlive':'data-rvpage')+'="'+key+'">'+t+'　›</button>';
    const panel=(title,sub,body,cls='')=>daPanel(title,sub||'',body||note('아직 확인된 기록이 없어요.'),'do-panel '+cls);
    const page=(summary,stats,a,b)=>({summary,stats,html:div('grid do-'+key,div('stack',a)+div('stack',b))});
    const row=(cells,attrs='')=>'<tr '+attrs+'>'+cells.map(t=>'<td>'+t+'</td>').join('')+'</tr>';
    const grid=(heads,rows,cls='')=>rows.length?'<table class="do-list '+cls+'"><thead><tr>'+heads.map(h=>'<th tabindex="0">'+txt(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table>':'';
    const track=(n,max,color='gold')=>has(n)&&max>0?'<i aria-hidden="true" class="do-track"><i class="do-'+color+'" style="width:'+Math.min(100,Math.max(0,n*100/max))+'%"></i></i>':'';
    const bar=(label,n,max,value,color='gold',extra='')=>'<div class="do-bar" title="'+txt(label+' · '+value)+'"><span>'+txt(label)+'</span>'+track(n,max,color)+ink(value,color)+extra+'</div>';
    const item=(k,v,c='text')=>div('kv','<span>'+txt(k)+'</span>'+ink(v,c));
    const form=v=>String(v||'').toUpperCase().replace(/[^WDL]/g,'').slice(-5).split('').map(x=>ink(({W:'승',D:'무',L:'패'})[x],x==='W'?'win':x==='L'?'loss':'dim')).join('')||'—';
    const score=g=>has(g?.gf)&&has(g.ga)?g.gf+'–'+g.ga:'—';
    const venue=g=>g.home===true?'홈':g.home===false?'원정':'—';
    const roster=list(S.squad).filter(p=>p.name), table=list(S.table?.length?S.table:S._tableShow).filter(t=>t.team&&has(t.pos)).sort((a,b)=>a.pos-b.pos);
    const cached=!!S._tableOld&&(!S.table?.length||S._rvArchived), mine=table.find(t=>t.mine)||table.find(t=>t.team===S.club)||{};
    const team=t=>reviewTeam(S,t.team||t.opp,t.logo);
    const person=p=>'<span class="do-name" title="'+txt(p.name)+'">'+txt(p.name)+'</span>';
    const attr=p=>!p||S._rvArchived||!S.club||roster.filter(t=>t.name===p.name).length!==1?'':'data-pid="'+txt(p.name)+'" tabindex="0"'+(Number.isSafeInteger(+p.id)&&+p.id>0?' data-puid="'+Number(p.id)+'"':'');
    const rating=p=>p?.apps>0&&p.rating>0&&p.rating<=10?p.rating.toFixed(2):'—';
    const validWdl=t=>[t?.won,t?.drawn,t?.lost,t?.played].every(has)&&t.won+t.drawn+t.lost===t.played;
    const wdl=t=>validWdl(t)?t.won+'승 '+t.drawn+'무 '+t.lost+'패':'—';
    const consistent=!cached&&validWdl(mine)&&(!has(st.played)||mine.played===st.played);
    if(key==='table'){
      const full=table.length>1&&table.length===st.size;
      const rank=(k,lower=false)=>full&&has(mine[k])&&table.every(t=>has(t[k]))?fmt(1+table.filter(t=>lower?t[k]<mine[k]:t[k]>mine[k]).length,'위'):'—';
      const gap=t=>has(t?.points)&&has(mine.points)?t.points-mine.points:null;
      const above=table.find(t=>t.pos===mine.pos-1), behind=gap(above);
      const headline=has(behind)?above.pos+'위 '+above.team+' · 승점 '+(behind===0?'동률':fmt(Math.abs(behind),'점 차')):S.division||'리그와 컵 대회';
      const stats=[['리그 순위',fmt(mine.pos,'위'),mine.zone==='playoff'?'플레이오프권':fmt(st.size,'개 구단')],['승점',fmt(mine.points,'점'),wdl(mine)],['득점 순위',rank('gf'),fmt(mine.gf,'득점')],['최소 실점',rank('ga',true),fmt(mine.ga,'실점')],['선두와 차이',fmt(Math.abs(gap(table[0])??NaN),'점'),table[0]?.team||'—'],['시즌 전 예상',fmt(S.media,'위'),'언론 예상 순위']];
      const forms=table.filter(t=>form(t.form)!=='—').length*2>table.length;   // recap-fit-v1: a column of dashes says nothing
      const rows=table.map(t=>row([ink(t.pos,t===mine?'gold':'dim'),team(t),fmt(t.played),...[t.won,t.drawn,t.lost].map(n=>validWdl(t)?fmt(n):'—'),fmt(t.gf),fmt(t.ga),has(t.gf)&&has(t.ga)?sign(t.gf-t.ga):'—',ink(fmt(t.points))].concat(forms?div('form',form(t.form)):[]),t===mine?'class="mine"':''));
      const left=panel(done&&!cached?'최종 순위표':'리그 순위표',cached?S._tableOld+' 저장 표':pair(S.division,nOf(table,'팀')),
        grid(['순위','구단','경기','승','무','패','득점','실점','득실차','승점'].concat(forms?'최근 5경기':[]),rows,'do-rank')+note('득실차는 순위표의 득점에서 실점을 뺀 값이에요.')+link('now','LIVE 현황',true),'do-ranks');
      const rivals=table.filter(t=>has(t.points)&&(t.pos===1||Math.abs(t.pos-mine.pos)<=2||!mine.pos&&t.pos<=5));
      const high=Math.max(1,...rivals.map(t=>t.points)),base=Math.max(0,Math.min(high,...rivals.map(t=>t.points))-3);
      const race=rivals.map(t=>bar(t.pos+'위 '+t.team,t.points-base,high-base,t.points+'점',t===mine?'gold':'win',ink(t===mine?'우리 팀':has(gap(t))?sign(gap(t))+'점':'—','dim'))).join('');
      const chart=panel('승점 경쟁',rivals.length?base+'점부터 · 우리 팀과 차이':'리그 기준',div('race',race));
      const comps=list(r.comps).filter(t=>t.name&&!t.sep);
      const byComp=panel('대회별 성적','모든 대회',grid(['대회','경기','승','무','패','득점','실점','무실점'],comps.map(t=>row(['<span title="'+txt(t.name)+'">'+txt(compShort(t.name))+'</span>',fmt(t.played),...[t.won,t.drawn,t.lost].map(n=>validWdl(t)?fmt(n):'—'),fmt(t.gf),fmt(t.ga),fmt(t.cleanSheets)]))));
      const runs=list(S.cupRuns), cups=runs.concat(list(S.cups).filter(c=>!runs.some(t=>t.name===c.name)));
      const rounds=cups.map(c=>{
        const result=c.outStage?c.outStage+' 탈락':c.winner||/^(winner|won)$/.test(c.status)?'우승':c.outcome||c.objective&&'목표 '+c.objective;
        const games=list(c.games);
        if(c.next)games.push(c.next);
        return div('cup',item(compShort(c.name),result,/탈락/.test(result||'')?'loss':result==='우승'?'gold':'dim')+games.map(g=>{
          const outcome=g===c.next?(g.date&&g.date<S.gameDate?'결과 모름':'예정'):(score(g)==='—'?'결과 모름':score(g))+(g.penWin?' 승부차기 승':g.penLoss?' 승부차기 패':'');
          const stage=String(g.stage||'').replace(/^[·\s]+/,'');
          return div('game','<span>'+(g.date?txt(day(g.date)):'')+'</span><div>'+(venue(g)==='—'?'':venue(g)+' ')+(g.opp?txt(g.opp):'상대 미정')+(stage?' <small>'+txt(stage)+'</small>':'')+'</div>'+ink(outcome,g.penWin||g.res==='W'?'win':g.penLoss||g.res==='L'?'loss':'dim'));
        }).join('')+(!games.length&&c.outBy?item(c.outBy,c.outScore):''));
      }).join('');
      return page(cached?S._tableOld+' 저장 표':headline,stats,left+panel('컵 대회 진행','우리 팀 득점 먼저',rounds&&div('cups',rounds)),chart+byComp);
    }
    if(key==='market'){
      const {net,paid,received,note:gap}=denseMoney(S);
      const ins=list(m.arrivals),outs=list(m.departures),deals=ins.concat(outs).filter(t=>t.amount>0).sort((a,b)=>b.amount-a.amount);
      const costs=roster.filter(p=>p.wage>0).sort((a,b)=>b.wage-a.wage);
      const amount=t=>t.fee||(t.loan?'임대':t.free?'자유 이적':has(t.amount)?moneyRaw(S,t.amount):'—');
      const join=t=>{
        if(!S.club||!t.player||t.toClub&&t.toClub!==S.club)return null;
        const match=roster.filter(p=>p.name===t.player&&(!p.club||p.club===S.club)&&(t.id==null||p.id==null||String(p.id)===String(t.id)));
        return match.length===1?match[0]:null;
      };
      const strip=s=>String(s||'—').replace(/\s*p\/w$/i,'');
      const pct=(n,max)=>has(n)&&max>0?fmt(Math.round(n*100/max),'%'):'—';
      const stats=[['시즌 순지출',net,'지출 − 수입'],['영입 지출',paid,m.mine?'내가 온 뒤 '+m.mine.paid:nOf(m.arrivals,'건')+' 명세'],['방출 수입',received,m.mine?'내가 온 뒤 '+m.mine.received:nOf(m.departures,'건')+' 명세'],['이적 예산 잔액',m.transferBudget||'—','시즌 초 '+(m.transferBudgetStart||'—')],['주급 총액',strip(m.wages),'예산 '+strip(m.wageBudget)],['주급 사용률',pct(m.wagesRaw,m.budgetRaw),'예산 대비']];
      const plot=panel('이적료 비교','영입 · 방출 금액순',div('fees',deals.slice(0,6).map(t=>bar(t.player,t.amount,deals[0].amount,amount(t),ins.includes(t)?'gold':'win',ink(ins.includes(t)?'영입':'방출','dim'))).join(''))+note(gap||(!deals.length?'금액순으로 비교할 이적료 기록이 없어요.':'')));
      const feeList=(a,buy)=>{
        const head=['날짜','선수',buy?'이전 구단':'이적 구단','이적료'];
        if(buy)head.push('출전','골','도움','평점');
        const data=a.map(t=>{
          const p=buy?join(t):null;
          const pre=m.mine&&t.date&&String(t.date).slice(0,10)<m.mine.from?' <small class="do-pre">부임 전</small>':'';
          const cells=[txt(day(t.date)),(p?person(p):txt(t.player))+pre,txt(t.club),ink(amount(t),buy?'gold':'win')];
          if(buy)cells.push(fmt(p?.apps),p?.apps>0?fmt(p.goals):'—',p?.apps>0?fmt(p.assists):'—',rating(p));
          return row(cells,attr(p));
        });
        const total=buy?m.arrivalsTotal:m.departuresTotal;
        return panel(buy?'영입 명세':'방출 명세',pair(pair(pair(nOf(buy?m.arrivals:m.departures,'건'),total&&'합계 '+total),m.mine?'내가 온 뒤 '+(buy?m.mine.nIn:m.mine.nOut)+'건 '+(buy?m.mine.paid:m.mine.received):''),buy&&a.some(t=>!join(t))?'— 선수단 불일치 또는 미기록':''),
          grid(head,data,'do-deals'));
      };
      const budget=panel('예산 현황','이번 시즌','<div class="do-bud">'+
        bar('이적 예산 잔여율',m.transferBudgetRaw,m.transferBudgetStartRaw,pct(m.transferBudgetRaw,m.transferBudgetStartRaw))+
        bar('구단 주급 사용률',m.wagesRaw,m.budgetRaw,pct(m.wagesRaw,m.budgetRaw),'win')+'</div>'+
        (m.wageLeft&&(!has(m.budgetRaw)||!has(m.wagesRaw)||!has(m.wageLeftRaw)||Math.abs(m.budgetRaw-m.wagesRaw-m.wageLeftRaw)<1)?item('주급 여유',m.wageLeft):''));
      const policy=!has(m.transferBudgetNext)&&!has(m.wageBudgetNext)&&!m.policy?'':panel('다음 시즌 예산','구단 계획',item('이적 예산',m.transferBudgetNext)+item('주급 예산',m.wageBudgetNext)+
        (m.policy?item('영입 방침',m.policy):'')+link('market','LIVE 이적시장',true));
      const wages=panel('선수별 주급','최고 주급 대비',grid(['선수','비율','주급','출전'],costs.map(p=>row([person(p),track(p.wage,costs[0].wage,'win'),ink(strip(p.wageText||moneyRaw(S,p.wage)),'text'),fmt(p.apps)],attr(p))),'do-wage'));
      const flow=rvSafe(rvFlow,S),ledger=rvSafe(rvLedger,S);
      return page(net==='—'?'이적료와 구단 예산':paid!=='—'&&received!=='—'?'시즌 이적 지출 '+paid+', 수입 '+received:'시즌 순지출 '+net,stats,
        plot+feeList(ins,true)+feeList(outs,false)+policy+(flow?panel('구단 자금 흐름',S.season,flow):'')+(ledger?panel('구단 살림 연표','같은 구단 기준',ledger):''),budget+wages+modPiece('xai','recap',[S]));
    }
    if(key==='honours'){
      const a=S.achievements||{},earned=list(a.earned),out=list(S.awards),own=list(S.clubAwards);
      const history=list(S.careerSeasons).filter(t=>t.club===S.club&&S.club).reverse(), wins=[];
      function add(season,name){
        if(name&&!wins.some(w=>w.season===season&&rvClubKey(w.name)===rvClubKey(name)))wins.push({season,name});
      }
      if(done&&mine.pos===1&&!cached)add(S.season,S.division);
      list(S.cups).filter(c=>c.winner).forEach(c=>add(S.season,c.name));
      list(S.trophies).filter(c=>!c.club||c.club===S.club).forEach(c=>{if(list(c.seasons).includes(S.season))add(S.season,c.name);});
      history.forEach(t=>String(t.trophies||'').split(/[,·]/).forEach(name=>add(t.season,name.trim())));
      const season=wins.filter(w=>w.season===S.season);
      const earnedNew=earned.filter(x=>x.first===true);
      const stats=[['업적 점수',String(a.score??'—').split(' (')[0],String(a.rank||'업적 평가').replace(/^(?:시즌|업적) 평가[:：]\s*/,'')],['획득 업적',nOf(a.earned,'개'),'이번 시즌'],['업적 도감',fmt(a.codexEarned,'개'),has(a.codexTotal)?'전체 '+a.codexTotal+'개':'누적'],['공식 수상',nOf(S.awards,'개'),'공식 수상 기록'],['구단 시상',nOf(S.clubAwards,'개'),'구단 선정'],['시즌 우승',season.length||S.cups||S.trophies?fmt(season.length,'회'):'—','커리어 통산 '+fmt(S.trophyTotal,'회')]];
      const award=panel('수상 명단','구단 시상 · 공식 수상',grid(['구분','항목','수상자','기록 · 시기'],own.filter(x=>x.winner&&x.winner!=='—').concat(out).map(x=>row([ink(own.includes(x)?'구단':'공식',own.includes(x)?'gold':'win'),txt(x.name),txt(x.winner),txt(pair(x.detail,day(x.date)==='—'?'':day(x.date)))]).replace(/^<tr/,own.includes(x)&&!x.mgr?'<tr class="ao-late"':'<tr')))+'<p class="ao-hint">구단 시상은 시상식을 모두 열면 여기에도 나와요.</p>'+note(own.some(x=>x.winner&&!roster.some(p=>p.name===x.winner))?'선수단과 연결되지 않은 수상자는 카드가 없어요.':''));
      const medals=panel('시즌 업적',String(a.score||'').split(' (')[1]?.replace(/\)$/,'')||'획득 내역',grid(['등급','분류','업적','기록'],earned.map(x=>row([ink(({legend:'전설',gold:'금',silver:'은',bronze:'동'})[x.tier]||x.tier,x.tier==='gold'?'gold':'dim'),txt(x.category),txt(x.name)+(x.first?' '+ink('첫 달성','win'):''),txt(x.detail||x.how||x.desc)])))+link('ach','업적 전체',true)+link('cards','카드 앨범',true)+link('deck','시즌 덱',true));
      const past=panel('구단의 발자취',S.club,grid(['시즌','대회','순위','결과'],history.map(t=>row([txt(t.season),txt(t.division),ink(t.position),txt(t.outcome)])))+wins.map(w=>item(w.season+' 우승',w.name,'gold')).join('')+link('trophy','트로피룸',true));
      const categories=panel('업적 도감','분야별 달성 수',list(a.categories).map(c=>bar(c.label,c.earned,c.total,fmt(c.earned)+' / '+fmt(c.total),c.earned===c.total?'win':'gold')).join(''));
      const near=panel('곧 달성할 업적','다음 목표',list(a.near).concat(earned.filter(x=>x.next)).map(x=>bar(x.name,x.progress,1,x.next||x.detail,'win')).join(''));
      const streak=panel('경기 기록','모든 대회',grid(['항목','경기 수'],[['최다 연승 · 모든 대회',r.longestWin],['최장 무패 · 모든 대회',r.longestUnbeaten],['무실점 · 모든 대회',r.cleanSheets],['무득점 · 모든 대회',r.failedToScore]].map(([k,n])=>row([k,ink(fmt(n,'경기'))])))+
        // rec-up-v1: club records already beaten this season (live season only; from 기록 추격전)
        rvSafe(()=>S._rvArchived||S.season!==state.data?.season||S.club!==state.data?.club?'':list(window.YG.mods.tale?._?.chases?.(S)).filter(c=>(c.kind==='p'||c.kind==='t')&&c.rec>0&&c.now>c.rec).map(c=>item('신기록 · '+c.t,(c.kind==='p'&&c.by?c.by+' ':'')+c.now+c.u+' (이전 '+c.rec+c.u+')','gold')).join('')));
      const out7=page(earnedNew.length?earnedNew.map(x=>x.name).slice(0,2).join(' · ')+' 첫 달성':'이번 시즌 수상과 구단의 발자취',stats,award+medals+past,categories+near+streak);
      out7.stage=season.length?champStage(S,season.map(w=>w.name).sort((x,y)=>(rvClubKey(y)===rvClubKey(S.division))-(rvClubKey(x)===rvClubKey(S.division)))):'';   // champ-stage-v1
      return out7;
    }
    if(key==='club'){
      const c=S.crowd||{},f=S.fans||{},b=bdShort(S.board), u=bdShort(S.supporters),prom=list(S.promises),news=list(S.news).filter(n=>n.title||n.headline);
      const mood=has(f.mood)&&f.mood>=0&&f.mood<=100?f.mood:null;
      const stats=[['팬 온도',fmt(mood,'점'),f.label||'100점 기준'],['이사회',b.overall||'—','종합 평가'],['서포터',u.overall||'—','종합 평가'],['평균 관중',fmt(c.average,'명'),has(c.homeGames)?'홈 '+c.homeGames+'경기':'홈 경기'],['최다 관중',fmt(c.best,'명'),c.bestOpp||'홈 경기'],['감독의 약속',nOf(S.promises,'건'),prom.some(p=>p.ongoing!=null)?'진행 중 '+prom.filter(p=>p.ongoing).length+'건':'이행 현황']];
      const gates=rvSafe(()=>reviewCrowdGames(S),S)||[];
      const counts=[['평균',c.average],['예상',c.expected],['최다',c.best],['최근',c.last]].filter(([,n])=>has(n)&&n>=0);
      const high=Math.max(1,...counts.map(a=>a[1])),mid=has(c.average)&&has(c.expected)?c.average-c.expected:null;
      const ground=[c.stadium,c.since&&c.since+'년 개장',c.capacity&&fmt(c.capacity,'석'),c.capacity&&has(c.average)&&'평균 '+Math.round(100*c.average/c.capacity)+'%',has(c.tickets)&&'시즌권 '+fmt(c.tickets,'명'),has(c.full)&&'95% 이상 '+c.full+'경기'].filter(Boolean);
      const crowd=panel('홈 관중',has(c.homeGames)?fmt(c.homeGames,'경기 집계'):'홈 경기',
        counts.map(([label,n],i)=>bar(label,n,high,fmt(n,'명'),i===0?'gold':label==='최다'?'win':'dim')).join('')+
        (has(mid)?item('예상 대비 평균 관중',sign(mid)+'명',mid>=0?'win':'loss'):'')+
        (c.bestOpp?item('최다 관중 경기',pair(c.bestDate,c.bestOpp)):'')+note(ground.join(' · ')));
      const comparison=panel('이사회와 서포터','항목별 평가',grid(['평가 항목','이사회','서포터'],[['경기 성적','matches'],['선수단','squad'],['이적 활동','transfers'],['구단 비전','vision']].filter(([,k])=>b[k]||u[k]).map(([name,k])=>row([name,ink(b[k],'text'),ink(u[k],u[k]?'win':'dim')])))+(S.leagueObjective?item('리그 목표',S.leagueObjective):''));
      const promises=panel('감독의 약속','진행 현황',grid(['약속','대상','진행률','상태'],prom.map(p=>row(['<span title="'+txt(p.text)+'">'+txt(p.title||p.text)+'</span>',txt(p.target),fmt(p.pct,'%'),ink(pair(p.status,p.ongoing&&has(p.daysLeft)&&(!p.end||p.end>=S.gameDate)?p.daysLeft+'일 남음':''),p.ongoing?'gold':/지킴|완료|달성/.test(p.status)?'win':'dim')]))));
      const locker=grid(['선수','의견','단계','동의','반대'],list(S.issues).filter(i=>i.text).map(i=>row([txt(i.player),txt(i.text),ink(i.severity,i.level>=4?'loss':'dim'),fmt(i.agree,'명'),fmt(i.disagree,'명')])));
      const fans=panel('팬 한마디',f.label||'',(f.text?div('lead',txt(f.text)):'')+list(f.posts).map(t=>div('post','“'+txt(t)+'”')).join('')+note(list(f.trends).map(t=>'#'+String(t).replace(/^#+/,'')).join('　'))+link('fans','팬 광장',true));
      const gatesPanel=gates.length?panel('경기별 관중','기록이 있는 홈 '+gates.length+'경기',gates.map(g=>bar(pair(day(g.date),g.opp),g.n,gates[0].n,fmt(g.n,'명'),'win')).join('')):'';
      const paper=S.paper||{}, para=t=>t?'<p>'+txt(t)+'</p>':'';
      const article=done&&paper.headline&&(!paper.club||paper.club===S.club)?div('lead',txt(paper.headline))+para(paper.subhead)+para(paper.lead)+list(paper.body).map(para).join('')+para(paper.quote?pair('“'+paper.quote+'”',paper.quoteBy):''):'';
      const headlines=panel(article?paper.masthead||'시즌 신문':'신문 헤드라인',article?paper.edition||'결산 특집':'시즌 소식',article+news.map(n=>item(pair(n.date||n.kicker,n.title||n.headline),n.text,'dim')).join(''));
      // Pass a coherent league line to the existing writers. Ignore unrelated series and signings.
      const status=consistent?{...st,...mine,position:mine.pos,goalsFor:mine.gf,goalsAgainst:mine.ga,ppg:mine.points/mine.played}:st;
      const records=list(r.comps).find(c=>c.league&&c.name===S.division&&c.played===status.played)||{};
      const story={...S,status,seasonComplete:done,market:{},records,chart:null};
      const opinion=rvSafe(()=>{
        if(!validWdl(status)||!status.position||!status.played||![status.goalsFor,status.goalsAgainst,status.points].every(has))return '';
        const doc=new DOMParser().parseFromString(seasonColumnHtml(story,!done,seasonPicks(story)),'text/html');
        const read=sel=>doc.querySelector(sel)?.textContent.trim()||'';
        const author=read('.col-by b'),body=[...doc.querySelectorAll('.col-art p')].map(p=>para(p.textContent.trim())).join('');
        const counter=read('.col-counter p').replace(/, 무실점 0경기/g,has(records.cleanSheets)?', 무실점 0경기':'');
        return body?panel('시즌 칼럼',pair('가상 칼럼니스트',author),div('lead',txt(read('.col-title')))+body+(!has(records.longestUnbeaten)&&counter.includes('무패 최장 0경기')?'':ink(read('.col-counter b'))+para(counter)),'do-article'):'';
      },S);
      let ai='';
      if(aiOn(S)&&S.ai?.column){
        const w=S.ai.column;
        if(w.title||w.paragraphs?.length)ai=panel('보관된 AI 칼럼',pair(pair(w.columnist,w.outlet),S.ai.writtenAt),div('lead',txt(w.title))+list(w.paragraphs).map(para).join(''),'do-article');
      }
      const summary=has(mid)&&mid?'평균 관중, 예상보다 '+fmt(Math.abs(mid),'명 ')+(mid>0?'많아':'적어'):pair(S.club,'팬과 구단의 목소리');
      return page(summary,stats,crowd+comparison+promises+(locker?panel('선수단 분위기','불만 내역',locker):'')+gatesPanel,fans+headlines+opinion+ai);
    }
    const fixtures=list(S.next).filter(g=>g.opp&&(!g.date||!S.gameDate||g.date>=S.gameDate)).sort((a,b)=>String(a.date||'9999').localeCompare(String(b.date||'9999')));
    const opp=g=>{
      const found=g.league&&!cached?table.filter(t=>t!==mine&&t.team===g.opp&&(!t.logo||!g.logo||String(t.logo)===String(g.logo))):[];
      return found.length===1?found[0]:{};
    };
    const due=rvExpiry(S),{contracts,exp}=due;
    const ages=roster.filter(p=>p.age>0),young=ages.filter(p=>p.age<=21&&p.apps>0).sort((a,b)=>b.apps-a.apps),old=ages.filter(p=>p.age>=31).sort((a,b)=>b.age-a.age);
    const avg=(people,k,d=1)=>people.length?(people.reduce((s,p)=>s+p[k],0)/people.length).toFixed(d):'—';
    const hudN=(a,l)=>a.length?nOf(l):'—';
    const first=fixtures[0],op=first?opp(first):{};
    const stats=[['다음 공식전',day(first?.date),first?pair(venue(first),first.opp):'일정 미정'],['남은 리그',fmt(st.remaining,'경기'),S.division||'리그'],['13개월 내 만료',hudN(contracts,exp),'13개월 안에 만료'],['평균 나이',ages.length?avg(ages,'age')+'세':'—','31세 이상 '+hudN(ages,old)],['21세 이하',hudN(ages,young),'이번 시즌 출전'],['임대 복귀 예정',fmt(m.loansOut,'명'),'임대 보낸 선수']];
    if(!matchOnNow())stats.splice(2,1); // already in the heading, except in the compact match view
    if(S.seasonComplete&&!first)stats.splice(0,2);
    const upcoming=fixtures.map(g=>({g,t:opp(g),past:list(g.meetings).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')))[0]}));
    const schedule=upcoming.length?panel('다가오는 경기',S._rvArchived?'상대의 리그 순위 · 직전 맞대결':'직전 맞대결 · 행을 누르면 경기 카드',grid(['날짜','상대','장소','대회','순위','승점','최근 5경기','맞대결'],upcoming.map(({g,t,past})=>{
      return row([txt(day(g.date)),team(g),ink(venue(g),g.home?'win':'dim'),txt(g.comp),fmt(t.pos,'위'),ink(fmt(t.points)),div('form',form(t.form)),score(past)],S._rvArchived?'':'data-da-game="'+S.next.indexOf(g)+'" tabindex="0"');
    }),'do-fixtures')):'';
    const playerRows=(a,dates=false)=>grid(['선수','포지션','나이','출전','평점',dates?'만료일':'선발'],a.map(p=>row([person(p),'<span title="'+txt(daPos(p.pos||p.poss))+'">'+txt(posName(p.pos)||daPos(p.pos||p.poss))+'</span>',fmt(p.age),fmt(p.apps),ink(rating(p),rating(p)==='—'?'dim':'win'),dates?txt(p.contract):p.apps>0?fmt(p.starts):'—'],attr(p))),'do-people');
    const renewal=panel('계약 만료 일정','13개월 이내 · 만료일순',(playerRows(exp,true)||note(contracts.length?'13개월 안에 만료되는 계약이 없어요.':'만료일을 확인할 수 없어요.'))+link('desk@alert','뎁스 · 계약',true));
    const groups=[['골키퍼','G',2],['수비수','D',7],['미드필더','M',6],['공격수','A',5],['미분류','X',0]].map(([name,k,min])=>({name,k,min,all:roster.filter(p=>reviewGroup(p)===k)}));
    const unknown=groups[4].all.length>0,thin=roster.length&&!unknown?groups.filter(g=>g.all.length<g.min):[];
    const peak=Math.max(1,...groups.map(g=>g.all.length));
    const depth=panel('포지션별 인원','등록 인원 · 만료 임박',roster.length?div('depth',groups.filter(g=>g.all.length||!unknown&&g.min).map(g=>{
      const n=g.all.length,kept=g.all.filter(p=>exp.includes(p)).length;
      return bar(g.name,n,peak,fmt(n,'명'),thin.includes(g)?'gold':'win',ink('만료 '+(contracts.length?fmt(kept,'명'):'—'),'dim'));
    }).join(''))+link('squad','LIVE 스쿼드',true):'');
    const y=S.youth||{},todo=[],keyExp=exp.filter(p=>p.starts>=5||p.apps>=8),oldKey=old.filter(p=>p.starts>=5);
    const add=(k,v)=>todo.push(row([ink(k),txt(v)]));
    const names=a=>a.slice(0,3).map(t=>lastName(t.name)).join(', ')+(a.length>3?' 외 '+(a.length-3)+'명':'');
    if(exp.length)add('재계약 검토',names(keyExp.length?keyExp:exp));
    if(exp.some(p=>p.apps===0))add('잔류 · 방출 검토',names(exp.filter(p=>p.apps===0))+' · 미출전');
    if(thin.length)add('보강 검토',thin.map(g=>g.name+' '+g.all.length+'명 / 기준 '+g.min+'명').join(', '));
    if(oldKey.length)add('세대교체',names(oldKey)+' · 31세 이상 주전');
    if(m.loansOut>0)add('임대 복귀',fmt(m.loansOut,'명')+'의 출전 계획 점검');
    if(m.wageLeftRaw<0)add('예산 점검','주급 예산 초과');
    if(consistent&&mine.played>=5&&has(mine.ga)&&mine.ga/mine.played>=1.5)add('수비 보강','경기당 '+(mine.ga/mine.played).toFixed(2)+'실점');
    if(consistent&&mine.played>=5&&has(mine.gf)&&mine.gf/mine.played<1.1)add('공격 보강','경기당 '+(mine.gf/mine.played).toFixed(2)+'득점');
    const plan=panel('다음 시즌 준비','선수단 기록 기준',(grid(['검토 항목','대상 · 근거'],todo,'do-todo')||note('확인된 항목이 없어요.'))+link('market','다음 시즌 예산'));
    const intake=y.previewValid&&(y.previewTitle||y.previewText)?panel('유소년 영입',y.previewStatus||'',div('lead',txt(y.previewTitle))+note(y.previewText)+link('youth','유소년',true)):'';
    const compare=op.team?panel('첫 상대와 비교',pair(S.club,op.team),[['승점','points'],['득점','gf'],['실점','ga']].filter(([,k])=>has(mine[k])&&has(op[k])).map(([l,k])=>item(l,mine[k]+'　/　'+op[k])).join('')):'';
    return {...page(first?pair(first.opp+'전',first.comp):'다음 시즌을 위한 선수단 점검',stats,
      schedule+renewal+div('ages',(young.length?panel('자라는 선수','21세 이하 · 출전순',playerRows(young)):'')+(old.length?panel('세대교체','31세 이상',playerRows(old)):'')),
      depth+plan+compare+intake),upcoming,exp,due};
  }
  function renderReview(d) {
    var v = $('view-review'); if (!v || !d || state.mode !== 'report') return;
    var page=state.rvPage||'home'; if(page==='old')return;
    if(page==='story')page=state.rvPage='club';
    // An answer opens the chapter even before a first look is saved. Keep an explicit look change available.
    if((page==='careerrecap'||page==='ask') && !state.rvPick && !matchOnNow() && rvPicking()){state.rvPick=false;state.rvLook=rvLookSaved()||'now';}
    if(rvOwn(page)&&(matchOnNow()||rvPicking()))page=state.rvPage='home';
    if(page==='deep'&&!rvLookRow().deep)page=state.rvPage='grow';
    // rec-live-v1 (PC tour T21: opening 시즌 결산 during a match gave a blank screen, because nothing was ever drawn while a match is on):
    // a chapter that is not on screen yet is drawn once; what is already shown is left alone until the match ends
    if(matchOnNow()&&v.firstChild&&v.getAttribute('data-rvp')===page)return;
    if (state.rvCareer !== (d.career || d.club || '')) { state.rvCareer = d.career || d.club || ''; state.rvSeason = 'live'; }
    bookBind(v);
    if (page === 'timeline') { state.rvTimeline=true; state.rvPage=page='table'; }
    let {seasons,cur,S} = bookSelect(d);
    state.rvSeason = cur.id;
    if(cur.kind==='live'&&(page==='players'||page==='home')&&!state.daDetail&&!state.rvCompare)
      meritLoad(d,v);
    if(!S||state.rvComparedId!==cur.id||state.rvComparedCareer!==state.rvCareer)state.rvCompare='';
    state.rvComparedId=cur.id;state.rvComparedCareer=state.rvCareer;
    if(page==='careerrecap')S=d;
    if(page==='all'&&(!S||state.rvCompare||state.rvTimeline||!RV_PAGES(S).some(c=>c.key==='all')))page=state.rvPage='home';
    if(rvOwn(page)&&(!S&&page!=='decide'&&page!=='ask'||state.rvCompare||state.daDetail||state.rvTimeline))page=state.rvPage='home';
    var st=(S&&S.status)||{},done=window.YG.reviewFinal(S);
    if(S && S.seasonComplete && !done) S=Object.assign({},S,{seasonComplete:false,_rvPending:true});
    var sig = [cur.id, cur.kind, page, S?.division, state.recapDigital ?? d.recapDigital, done, state.rvCompare, state.rvGoal, state.rvTimeline, state.daDetail, rvLookNow(), state.rvPick?1:0, page==='honours'?(state.awTab==='rec'?'r':state.awTab==='mgr'?'m':'a')+(state.awBad?1:0):page==='players'?(state.fnTab==='rec'?'r':'f')+(state.fnBad?1:0):'', page==='deep'?state.dqGame??'':'', (state.turn||{})[page]?1:0, page==='grow'||rvLookNow()==='rise'?[window.YG.capaView?.(),d.capaMode,state.capaAsk]:'', (S?.table||[]).length, (S?.chart?.rounds||[]).length, d.career, d.club, d.season, state.version, d.gameDate, st.played, st.position, S?.media||'', document.documentElement.getAttribute('data-theme') || ''].join('|');
    if (v.getAttribute('data-sig') === sig && v.firstChild) return;
    const cover = page === 'home' && !state.rvCompare && !state.daDetail && !state.rvTimeline;
    hooks.recapStage?.(v, false, d);   // rec-gist-v1: no venue dressing during a match either (chapter 1 was wood-and-green while 2–7 were plain)   // rec-hero-v1: with the club stage on top the venue dressing is dropped so all seven chapters share one look
    v.setAttribute('data-sig', sig); v.setAttribute('data-rvp', page);
    [].forEach.call(document.querySelectorAll('#rsubs .sub'), function (b) { b.classList.toggle('on', b.getAttribute('data-rv') === page); });
    const name=(RV_PAGES(S||d).find(ch=>ch.key===page)||{}).title;
    var bar = bookHeader(page,d,cur,S,seasons);
    // A legacy page can still have match records. Keep its ordinary header and no snapshot-only tools.
    if((page==='decide'||page==='ask')&&!S&&cur.kind!=='vault')S={_rvArchived:true,career:d.career,club:cur.club,season:cur.season,division:cur.row?.division||rvLine(d,cur,seasons).division,gameDate:d.gameDate};
    document.body.classList.toggle('da-news',!!state.rvNotices);
    v.classList.toggle('da-focus',!!(S&&!state.daDetail&&!state.rvCompare&&!state.rvTimeline));
    const plain=S&&!state.rvCompare&&!state.daDetail&&!state.rvTimeline&&!matchOnNow();
    const shell=!plain?'':rvPicking()?'kn-on':rvLookRow().body||(page==='ask'?'aq-any':page==='decide'?'sd-any':page==='deep'?'dq-now':page==='grow'||rvAwOn(S,page)&&!state.awBad||rvFnOn(S,page)&&(!rvLookKits.fun||rvFnCan(S,page))?'sg-any':'');
    RV_LOOKS.concat({body:'dq-now'},{body:'sg-any'},{body:'sd-any'},{body:'aq-any'}).forEach(l=>{if(l.body)document.body.classList.toggle(l.body,shell===l.body);});
    v.classList.toggle('rv-pick',!!plain&&rvPicking());
    if(plain&&page==='careerrecap'){v.classList.remove('da-focus');return rvLookDraw(v,S,page,bar);}
    if(shell){v.classList.remove('da-focus');return rvLookDraw(v,S,page,bar);}
    if(S&&state.rvCompare){
      v.innerHTML=bar+bookPage(S,page,state.rvCompare,seasons)+bookFooter(page,S);reviewImages(v);
      return;
    }
    if (page==='table' && S && state.rvTimeline) bar+='<div class="yb-extra"><button type="button" '+(state.rvTimeline?'data-rvpage="table">순위와 대회':'data-yb-time>타임라인')+'</button></div>';
    if(state.rvTimeline&&page==='table')page='timeline';
    var card = function (title, small, inner, cls) { return inner ? '<div class="card rvx-card ' + (cls || '') + '"><h3>' + title + (small ? '<small>' + small + '</small>' : '') + '</h3>' + inner + '</div>' : ''; };
    var rc = function (inner, cls) { return inner ? '<div class="rvx-rc ' + (cls || '') + '">' + inner + '</div>' : ''; };
    var go = function (view, label) { return '<button type="button" class="linkbtn" data-rvlive="' + view + '">' + label + ' ›</button>'; };
    var html = bar;
    if (cur.kind === 'past') {
      // A season from before 야고비 was linked: what the save's history keeps (순위 · 성적 · MVP · 트로피), nothing made up.
      var c = cur.row || {}, ln = rvLine(d, cur, seasons);
      var kp = [['최종 순위', esc(c.position || (ln.pos ? ln.pos + '위' : '–')), ln.teams ? ln.teams + '팀 중' : (c.division || '')], ['결과', esc(c.outcome || '–'), c.division || ''], ['승점', ln.points != null ? ln.points : '–', ln.played ? ln.played + '경기' : ''], ['전적', ln.won != null && ln.drawn != null && ln.lost != null ? ln.won + '승 ' + ln.drawn + '무 ' + ln.lost + '패' : '–', ''], ['득실', ln.gf != null && ln.ga != null ? ln.gf + ' : ' + ln.ga : '–', ''], ['시즌 MVP', esc(c.mvp || '–'), c.trophies ? '🏆 ' + c.trophies : '']];
      html += '<div class="card rvx-card"><h3>' + esc(cur.season + ' · ' + (c.club || '')) + '<small>' + esc(c.division || '') + '</small></h3><p class="rvx-note">시즌별 기록에 남은 요약만 표시해요. 설치 전 기록은 FM이 제공한 항목만 볼 수 있어요. 전체 순위표와 개별 경기는 별도 저장 자료가 필요해요.</p></div>'
        + '<div class="rvx-kpis n' + kp.filter(rvKShow).length + '">' + kp.filter(rvKShow).map(function (x) { return '<div class="rvx-k' + rvKW(x) + '"><small>' + x[0] + '</small><b>' + x[1] + '</b><span>' + esc(x[2] || '') + '</span></div>'; }).join('') + '</div>';
      v.innerHTML = html; return;
    }
    if (cur.kind === 'vault') {
      html += '<div class="card rvx-card"><h3>' + esc(cur.season + ' · ' + (cur.club || '')) + '</h3><p class="rvx-note">' + (cur.lost ? '이 시즌 결산을 열지 못했어요. 다른 시즌은 그대로 볼 수 있고, 백업에서 되살릴 수 있어요.' : '보관해 둔 시즌 결산을 꺼내고 있어요.') + '</p></div>';
      v.innerHTML = html; return;
    }
    if (!S) {
      // An older season: the page archived at the time, as it is.
      html += '<div class="card rvx-card"><h3>' + esc(cur.season + ' · ' + (cur.club || '')) + '<small>' + esc(cur.title || '') + '</small></h3><p class="rvx-note">이 시즌은 새 결산 화면이 생기기 전에 끝나서, 그때 보관된 결산을 그대로 보여 드려요. 앞으로 끝나는 시즌은 모든 화면으로 볼 수 있어요.</p></div><div class="sr-page rvx-frozen">' + cur.html + '</div>';
      v.innerHTML = html; return;
    }
    if(state.daDetail||page==='timeline'){
      const pre=!done&&!(st.played>0), soon='<p class="rvx-note">기록이 쌓이면 여기에 표시돼요.</p>';
      const B=page==='players'||page==='club'?rvBlocks(daConsistent(S)):{};
    var k6 = function (list) { list = list.filter(rvKShow); return '<div class="rvx-kpis n' + list.length + '">' + list.map(function (x) { return '<div class="rvx-k' + rvKW(x) + '"><small>' + x[0] + '</small><b>' + x[1] + '</b><span>' + esc(x[2] || '') + '</span></div>'; }).join('') + '</div>'; };
      html+='<div class="da-notes">';
      if(page==='home'){
      if (!matchOnNow() && S.stats && Array.isArray(S.stats.players) && Array.isArray(S.squad)) html += modPiece('ideas3', 'blind', [S, true]);
        const safe=daConsistent(S);
        // rn-one-v1: 달마다 · 기억할 경기 · 감독 노트 first (mod-rnote.js), then the older one-line pieces. Without fixtures the four links stay.
        const nt=(S.fixtures||[]).some(g=>g&&g.r), pm=nt&&rvSafe(()=>seasonPicks(safe));
        if(nt)html=html.replace(/<div class="da-notes">/,m=>m+modPiece('rnote','page',[S,cur.kind==='live',pm&&pm.mvp&&pm.mvp.name]));
        html += modPiece('potm', 'line', [S, d]);
        if(safe.status.played&&safe.status.won!=null){
          const pk=rvSafe(()=>seasonPicks(safe));
          if(pk)html+=modPiece('dash','review',[safe,pk.mvp]);
        }
        if(!nt)html+=card('시즌 바로가기','',[go('squad','선수단'),go('stats','기록실'),go('market','이적시장'),'<button class="linkbtn" data-rvpage="club">신문과 칼럼</button>'].join('　'));
    } else if (page === 'players') {
      // xi-note-v1: every best-XI player as a card (face, abilities, season line, grade stamp) with a written note under it
      if (!pre && !matchOnNow()) {
        if (window.YG.mods.xinote) { const xn = rvSafe(() => { const M = meritCurrent(S), back = new Map(); if (M) M.live.forEach((sp, mp) => back.set(sp, mp));
          const L = []; xiLayout(bestXi(S), s => s).forEach(line => line.forEach(({ it }) => { if (it.best) L.push({ p: it.best, role: daPos(it.pos), merit: back.get(it.best) }); }));
          return L.length ? window.YG.mods.xinote.cards(S, L) : ''; });
          if (xn) html += card('베스트 11 선수 평', '이번 시즌 기록으로 쓴 평' + (meritCurrent(S) ? ' · 등급은 선수 기록의 등급과 같아요' : ''), xn); }
        else if (!v.xnAsk) { v.xnAsk = 1; loadMod('xinote', function () { v.xnAsk = 0; if (window.YG.mods.xinote && state.rvPage === 'players' && state.daDetail && state.mode === 'report' && !matchOnNow()) { v.removeAttribute('data-sig'); try { renderReview(state.data); } catch (e) { } } }); }
      }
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
          return card('팀 안 순위', '우리 선수끼리 · 올해의 선수는 선수 기록에', html3);
        })()) + '</div>'
        + '<div class="rvx-col">'+(pre?'':rvSafe(()=>growReportCard(d,S.season,cur.kind==='live')))+card('선수 기록',go('stats','LIVE 기록실'),rc(B.awards,'bare')||soon)+'</div></div>';
      if (!pre && Array.isArray(S.squad) && !matchOnNow()) html += modPiece('ideas3', 'subMinutes', [S]);
      if (Array.isArray(S.squad) && !matchOnNow()) html += modPiece('ideas3', 'footMap', [S, true]);
      if (!pre && S.stats && Array.isArray(S.stats.players) && Array.isArray(S.squad) && window.YG.gx7Slot) {
        var gxComps = S.records && S.records.comps;
        var gxPlayed = Array.isArray(gxComps) && gxComps.length ? gxComps.reduce(function (sum, row) {
          return sum + (row && !row.sep && !/친선|friendly/i.test(row.name || '') ? (+row.played || 0) : 0);
        }, 0) : +st.played;
        if (gxPlayed >= 5) html += window.YG.gx7Slot('finishing', [S, gxPlayed, true], '');
      }
      }else if(page==='market'){
    if (page === 'market' && Array.isArray(S.squad) && S.squad.some(function (p) { return p && !p.loanedIn && p.contract; }) && window.YG.gx7Slot) html += window.YG.gx7Slot('contracts', [S, true], '');
        html+=rvMore('ledger',S,{card,k6,go,rc,B,done,pre,flow:''});
        if(window.YG.mods.xbook){
      var xbh = ''; try { xbh = window.YG.mods.xbook.page(S, v, {}); } catch (e) { diagNote('xbook ' + e); xbh = ''; }
      html += xbh || card('이적 · 재정', '', '<p class="rvx-note">이 화면을 그리지 못했어요. 다른 화면은 그대로 볼 수 있어요.</p>');
        }else{
      if (!v.xbAsk) { v.xbAsk = 1; loadMod('xbook', function () { v.xbAsk = 0; if (window.YG.mods.xbook && state.rvPage==='market' && state.daDetail && state.mode==='report' && !matchOnNow()) { v.removeAttribute('data-sig'); try { renderReview(state.data); } catch (e) { } } }); }
          html+=rvSafe(()=>signingReportCard(S))||card('이적 장부',go('market','LIVE 이적시장'),soon);
        }
    } else if (page === 'honours') {
      var earned = (S.achievements && S.achievements.earned) || [], cs = { list: [] }; try { cs = cardsAll(S); } catch (e) { cs = { list: [] }; }
      var seaCards = (cs.list || []).filter(function (c) { return c.club === S.club && c.sea === S.season && CARD_T[c.t]; }), special = clvUniq(cs, seaCards.filter(function (c) { return c.t !== 'base'; })).sort(function (a, b) { return CARD_T[b.t].rar - CARD_T[a.t].rar || (b.ovr || 0) - (a.ovr || 0); });
      var cardsHtml = ''; try { cardsHtml = special.slice(0, 8).map(function (c) { return cardHtml(c, cs, {}); }).join(''); } catch (e) { cardsHtml = ''; }
        html+='<div class="rvx-grid g2"><div class="rvx-col">'+card('수상과 기록','',go('trophy','트로피룸')+'　'+go('ach','업적 전체'))+'</div><div class="rvx-col">'
        + (function () { var hh = ''; try { var DD = deckAll(S), he = DD.hall.filter(function (h) { return h.id === deckId(S); })[0]; if (!he && cur.kind === 'live') { var BB = deckBuild(S, cs); if (BB.cards.length) he = { score: BB.score, grade: BB.grade, ovr: BB.ovr, bonus: BB.bonus, rep: BB.rep, live: 1 }; } if (he) { var rb = he.rep ? cardHtml(he.rep, cs, { small: true }).replace(/ data-ycard="[^"]*"/, '') : ''; hh = '<div class="rvx-hall">' + rb + '<div><b>' + he.score + '점 <i class="ygrade g-' + esc(he.grade || 'D') + '">' + esc(he.grade || '') + '</i></b><span>시즌 덱 · OVR ' + he.ovr + ' + 시너지 ' + he.bonus + '</span><em>' + (he.live ? '시즌이 끝나면 덱 기록실에 보관돼요' : '👑 덱 기록실에 보관됨') + '</em></div></div>'; } } catch (e) { hh = ''; } return hh ? card('🏛️ 시즌 덱 · 대표 카드', go('deck', '시즌 덱'), hh) : ''; })()
        + card('🎴 이번 시즌 카드 하이라이트', '귀한 카드부터 · ' + go('cards', '카드 앨범'), cardsHtml ? '<div class="rvx-cards">' + cardsHtml + '</div>' : '<p class="rvx-note">경기에서 활약하면 스페셜 카드가 쌓여요.</p>') + '</div></div>';
      }else if(page==='club'){
      var paper = ''; try { paper = pre||!S.paper ? '' : paperCard(S); /* paper-back-v2: full paper, not stand2's short one */ } catch (e) { paper = ''; }
      if (pre) { var tn = ''; try { tn = transferNewsHtml(S); } catch (e) { tn = ''; } paper = '<div class="card paper"><div class="pp-mast"><b>FM 스포츠 데일리</b><span>' + esc(ymd(S.gameDate)) + ' · ' + esc(S.season || '') + ' 시즌 개막 전</span></div>' + (tn || '<p>개막 전이에요. 첫 경기가 끝나면 1면 칼럼부터 실려요.</p>') + '</div>'; }
      // Only the masthead is asynchronous. Keep book navigation, the existing article and the report in place.
      var gxHead = window.YG.gx7Slot ? window.YG.gx7Slot('press', [S], '') : '';
      html += '<section class="gx7 gx7-press">' + gxHead;
      html += '<div class="rvx-grid g2"><div class="rvx-col">' + (paper || card('신문', '', '<p class="rvx-note">이 구단과 시즌에 맞는 신문 원문이 없어요.</p>')) + '</div><div class="rvx-col">' + (pre ? card('시즌 칼럼 · 성적표', '', soon) : card('시즌 칼럼', '가상 칼럼니스트 · 실제 인물이 아니에요', rc(B.column, 'bare column')) + card('반대편 시선', '', rc(B.counter, 'bare nohead'))) + '</div></div>';
      html += '</section>';
        html+=rvMore('club',S,{card,k6,go,rc,B,done,pre,flow:''});
      }else{
        html+=rvMore(page,S,{card,k6,go,rc,B,done,pre,flow:''});
      }
      v.innerHTML=html+'</div>'+bookFooter(state.rvPage||'home',S);
      if(page==='timeline'||page==='honours')v.querySelector('.da-notes').insertAdjacentHTML('beforeend',modPiece('ideas3','seasonReview',[v,S,state.rvPage,seasonSortKey,md]));
      reviewImages(v);return;
    }
    const turn=rvTurn(v,S,page),scene=turn?.html?turn.html:rvScene(v,S,page);
    if(scene==='wait'||turn==='wait'){v.innerHTML=bar+'<p class="rvx-note">결산을 펼치는 중이에요.</p>';return;}
    const body=daPage(S,page),main='<div class="da-main">'+body.main+'</div>';
    const list=rvAw(S,page)&&rvLookKits.award;   // the ceremony's last tab: this page, with the way back above it
    const fun=rvFnAt(S,page)==='team'&&rvFnCan(S,page)&&rvLookKits.fun;
    v.innerHTML=bar+(list?list.strip(S,'now'):fun?fun.strip(S,'now'):'')+(turn?turn.strip:'')+(scene?body.html.replace(main,()=>scene+(turn?.html?'':rvSceneFold(page))):body.html)+bookFooter(page,S);if(list)list.back(v);if(fun)fun.back(v);
    rvSprint(v,S,page);
    rvSpace(v,S,page);
    rvRace(v,S,page);
    rvExtras(v,S,page);
    if(turn)rvLookKits.turn.run(v,S,page,'now');
    if(turn?.html){}else if(scene)rvSceneRun(v,S,page,()=>main,()=>{daFit(v);daSnug(v);rvMoreFill(v);});else rvMoreFill(v);
    const summary=v.querySelector('.da-summary');
    if(summary){
      // Old archives have no headlines. Never borrow a line from the running season.
      const lead=reviewLead(S,page);
      if(lead){
        summary.classList.add('da-conclusion');
        summary.textContent=lead;
      }else if(!S.recapHeadlines)summary.textContent=body.summary||'';
      summary.title=summary.textContent;
    }
    // rv-lazy-v1: measure after the browser has laid the chapter out once, not inside the click. The first chapter of a
    //   session also shows its numbers and box frames first and fills the boxes one frame later, so the first style pass
    //   over the new stylesheet and the first table layout land in two frames instead of one long one (7 gate: switch lag).
    const book=!v._daWarm&&v.querySelector('.da-book');
    if(book){v._daWarm=1;book.classList.add('da-wait');}
    requestAnimationFrame(()=>{if(v.isConnected)daFit(v);if(book)setTimeout(()=>{book.classList.remove('da-wait');daSnug(v);},0);else if(v.isConnected)daSnug(v);});reviewImages(v);daHeroRun(v);
  }
  // ══ Season recap images: five pages (or two for a multi-season project) drawn here from the records, in the
  // shape and colours the user picks, saved as PNG. Numbers come straight from the data; an AI, when one is
  // connected, only lends the cover its title line. Works mid-season too (a "so far" report).
  var RC_CSS = [
    '.rc-page{position:relative;box-sizing:border-box;overflow:hidden;max-width:none!important;flex:none;white-space:normal;word-break:normal;text-transform:none;letter-spacing:normal;font-weight:400;font-style:normal;font-family:YgLatin,"Pretendard","Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif;color:var(--ink);background:var(--bg);--c:#f28c28;--ink:#f3f6fb;--mut:#9aa6ba;--bg:#0c1220;--panel:rgba(255,255,255,.055);--line:rgba(255,255,255,.11);--zb:rgba(255,255,255,.045);--ct:#ffb26b;--on:#fff;font-size:20px;line-height:1.35;text-align:left}',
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
  // rc3-export-v1: page, photo, trophy, option styles are exported together.
  RC_CSS += "\n.rc-page.rc3{padding:0!important;overflow:hidden!important;isolation:isolate;display:block!important;background:#101215;line-height:1;box-shadow:none}\n.rc-page.rc3.land{width:1600px!important;height:900px!important}\n.rc-page.rc3.port{width:1080px!important;height:1350px!important}\n.rc-page.rc3>em{display:none!important}\n.rc-page.rc3>.r3-sheet{position:absolute!important;inset:0!important;display:block!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;overflow:hidden}\n.rc-page.rc3 .r3-sheet text{font-style:normal;text-decoration:none;letter-spacing:normal;font-variant-numeric:tabular-nums;text-shadow:none!important;white-space:pre}\n.rc-page.rc3 .r3-slot{display:block;position:absolute;pointer-events:none;overflow:hidden}\n.rc3 .r3-slot>.rc-face,.rc3 .r3-slot>.rc-lg.has,.rc3 .r3-slot>.rc-pln{box-sizing:border-box;width:100%!important;height:100%!important;min-width:0;margin:0;vertical-align:top}\n.rc3 .r3-slot>.rc-face:not(.has),.rc3 .r3-slot>.rc-lg:not(.has){display:none!important}\n.rc3 .r3-slot>.rc-face.has{background-position:center 18%;background-size:cover;background-repeat:no-repeat;border-radius:50%;background-color:#203047}\n.rc3 .r3-slot>.rc-lg.has{display:block;background-color:#162332;background-position:center;background-size:contain;border-radius:50%;background-repeat:no-repeat}\n.rc3 .r3-slot.r3-comp>.rc-lg.has{border-radius:8px}\n.rc3 .r3-slot .rc-eng{display:block;width:100%;height:100%;padding:0;margin:0;background:transparent;border:0}\n.rc3 .r3-slot .rc-pln{display:grid;width:100%;height:100%;margin:0;box-sizing:border-box;align-items:center;padding:3px 5px;box-shadow:none}\n.rc3 .r3-slot .rc-pln i{font-size:16.25px;min-width:0;overflow:hidden;padding:3px 0}\n.rc3 .r3-slot .rc-pln .one{font-size:17px}\n.rc3.r3-data .r3-slot .rc-pln{background:#242526;border:1px solid #686041;border-radius:2px;box-shadow:none}\n.rc3.r3-data .r3-slot .rc-pln i{background:transparent;border:0;box-shadow:none;color:#f3cb6b;text-shadow:none}\n.rc3 .r3-slot .rc-pln.n4,.rc3 .r3-slot .rc-pln.n3{grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:1fr}\n.rc-scale .rc3 [data-r3go]{cursor:pointer}\n.rc-scale .rc3 [data-r3go]:hover,.rc-scale .rc3 [data-r3go]:focus-visible{fill:#f3cb6b;fill-opacity:.12;outline:none}\n#view-recap .r3-options{display:flex;align-items:center;flex-wrap:wrap;gap:10px 22px;max-width:100%;flex-basis:100%}\n#view-recap .r3-options .seg{display:flex;flex-wrap:wrap;max-width:100%}\n#view-recap .r3-options [data-rcset^=\"style:\"]{border-radius:3px;white-space:nowrap;padding:6px 16px}\n#view-recap .r3-options [data-rcset^=\"style:\"].on{color:#17191b!important;background:#f3cb6b!important}\n";
  RC_CSS += `.yb-head,.yb-foot{display:flex;align-items:center;gap:8px;flex-wrap:wrap;color:var(--ink,#f1f5fa);font-size:13px;padding:10px 0}
.yb-head>div,.yb-foot>span{flex:1 1 240px}.yb-head b{font-size:20px;margin-right:8px}.yb-head span,.yb-foot>span{font-size:13px;color:var(--muted,#b8cbe2)}
.yb-head select,.yb-head button,.yb-head summary,.yb-foot button,#yb-share-panel button,.yb-extra button{border:1px solid #475e7b;background:#16283d;color:#fafcff;font:600 13px/1.4 YgLatin,"Malgun Gothic",sans-serif;padding:7px 11px;border-radius:6px;cursor:pointer;max-width:100%}
.yb-head details{position:relative}.yb-head details div{position:absolute;right:0;top:100%;padding:6px;display:grid;min-width:165px;background:#12233a;z-index:19;gap:4px}.yb-head .yb-share,.yb-head button[aria-pressed=true],#yb-share-panel [data-download]{background:#ffce78;color:#151823}
#yb-share-panel{background:#091321;color:#eef5fb;border:1px solid #3d516a;overflow:auto;width:min(96vw,1282px,calc((100vh - 96px)*16/9));max-width:96vw;max-height:97vh;border-radius:10px;margin:auto;padding:0}
.rv-said{position:fixed;top:78px;right:max(20px,2.5vw);z-index:9000;display:flex;align-items:center;gap:12px;max-width:min(560px,calc(100vw - 40px));padding:14px 12px 14px 18px;border:1px solid #55462e;border-radius:12px;background:#15181c;color:#eff1f4;box-shadow:0 14px 44px #000a;font:500 15px/1.45 YgLatin,"Malgun Gothic",sans-serif;word-break:keep-all}
.rv-said b{font-size:17px;color:#ffdb89}.rv-said p{margin:2px 0 0;overflow-wrap:anywhere}.rv-said button{flex:none;font:600 15px/1.3 YgLatin,"Malgun Gothic",sans-serif;border-radius:8px;cursor:pointer}.rv-said .go{padding:10px 16px;border:0;background:#ffd166;color:#17120a}.rv-said .x{padding:8px;border:0;background:none;color:#c4c9d0}
#yb-share-panel::backdrop{background:#020811cc}.yb-preview{overflow:hidden;width:100%}.yb-preview>div{transform-origin:0 0}.yb-actions{padding:10px;display:flex;gap:10px;justify-content:flex-end}
.yb-print{display:flex;flex-direction:column;box-sizing:border-box!important;background:#091321;color:#eef5fc;font:14px/1.45 YgLatin,"Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums;width:1280px!important;max-width:none!important;height:720px!important;padding:24px 32px;gap:16px;overflow:hidden;text-align:left}
.yb-print *{box-sizing:border-box}.yb-print>header,.yb-print>footer{position:static;display:flex;justify-content:space-between;align-items:center;flex:0 0 50px;width:100%;color:#bcd1e5;background:none;padding:0;border:0;border-bottom:1px solid #304665}.yb-print>header b{font-size:18px;color:#f1f6fa}.yb-print>header strong{color:#ffcf75;font-size:22px}.yb-print>footer{border:0;border-top:1px solid #304665;flex-basis:34px;padding-top:10px}
.yb-summary{flex:1;min-height:0;background:#132741;padding:26px;border-radius:12px;overflow:hidden}.yb-summary h2{font-size:24px;margin:0 0 18px;color:#ffce78}.yb-summary p{display:flex;justify-content:space-between;gap:30px;color:#fff;font-size:18px;line-height:1.5;border-top:1px solid #364e6a;padding:10px 0;margin:0}.yb-summary p>b{flex:none}.yb-summary span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rc-tph .rc-kick{background:#f2b134;color:#201709}


/* The same chapter menu can be docked in the left rail or above the review. */
#main>#rsubs:not([hidden]){display:flex;flex-direction:row;align-items:center;gap:6px;padding:4px 0;margin:0 0 5px;overflow-x:auto;border-bottom:1px solid #334a64}
#main>#rsubs .sub-group,#main>#rsubs .sub kbd,#main>#rsubs .sub:not([data-chapter]){display:none}
#main>#rsubs .sub[data-chapter]{display:flex;align-items:center;justify-content:center;gap:7px;flex:1 0 auto;white-space:nowrap;margin:0;padding:8px 6px;border:0;border-radius:6px;color:var(--muted,#bcd1e5);background:transparent;font:600 13px/1.4 YgLatin,"Malgun Gothic",sans-serif}
#main>#rsubs .sub[data-chapter].on{background:#203e59;color:#ffcf75}
#rsubs [data-chapter] i{font:700 12px/1.4 YgLatin,"Malgun Gothic",sans-serif}
#main>#rsubs [data-chapter] i,#main>#rsubs [data-chapter] span{display:inline}
.yb-print>header>*{max-width:48%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.yb-summary p>b{max-width:48%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}

/* one-scroll-v1 (12-23, PC 1850x1100): boxes had one or two lines each and a scroll bar of their own. Every box is as high as what it holds, and only the page scrolls. On a high window the boxes still fill the screen */
body.da-open #view-review.view.da-focus.on{height:auto;min-height:max(520px,var(--da-height,calc(100dvh - 134px)))}
#view-review.da-focus .da-book{flex:1 0 auto}
#view-review.da-focus .da-main{flex:1 0 auto;height:auto;overflow:visible;display:flex;flex-direction:column}
#view-review.da-focus .da-main>:is(.da-grid,.da-pgrid,.do-grid){flex:1 0 auto;height:auto;width:100%}
#view-review.da-focus .da-main>:is(.da-grid,.da-pgrid){grid-template-rows:none;grid-auto-rows:auto}
#view-review.da-focus .da-main>.da-pgrid{grid-template-rows:auto 1fr}
#view-review.da-focus .da-main :is(.da-top,.da-bottom,.da-tables){grid-template-rows:auto;height:auto;margin-top:0;padding-top:0}
#view-review.da-focus .da-main :is(.da-tables,.da-aside){align-content:start;align-items:start}
#view-review.da-focus .da-main .da-aside{grid-template-rows:none}
#view-review.da-focus .da-main .da-foundation>section:nth-child(2){display:flex}
#view-review.da-focus .da-main .da-foundation:not(.dp-4){grid-template-columns:repeat(3,minmax(0,1fr))}
@media(min-width:1051px) and (max-width:1899px){#view-review.da-focus .da-main .da-foundation.dp-4{grid-template-columns:repeat(3,minmax(0,1fr))}}
#view-review.da-focus .da-main .da-box{flex-shrink:0;max-height:none}
#view-review.da-focus .da-main .do-grid{align-items:start}
#view-review.da-focus .da-main .do-stack{overflow:visible}
#view-review.da-focus .da-main .do-stack>.do-ranks{max-height:none}
#view-review.da-focus .da-main .da-box:not(.da-chart),#view-review.da-focus .da-main .da-box:not(.da-chart)>.da-in,#view-review.da-focus .da-main .da-rows{overflow:visible}
#view-review.da-focus .da-main .da-box>.da-in{flex:1 0 auto}
#view-review.da-focus .da-main .da-chart{min-height:250px}
#view-review.da-focus .da-main .da-chart>.da-in{flex:1}
#view-review.da-focus .da-main th{position:static}
/* a big window (four boxes in a row) shows all of chapter 1 at once */
@media(min-width:1900px) and (min-height:1180px){#view-review.da-focus .da-home>.da-main{zoom:.785}}
`;
  RC_CSS += `.yb-deck{container-type:inline-size;--gold:#ffcf75;--mint:#69e2d5;--blue:#8abaff;--red:#ff999e;--ice:#b9cde3;--rule:#29425b;--s:12px;--cell:31px;background:#091321;color:#eef5ff;font:500 14px/1.42 YgLatin,"Malgun Gothic",sans-serif;letter-spacing:0;font-variant-numeric:tabular-nums;text-align:left;padding:10px;border-radius:10px;min-width:0}
.yb-deck *{box-sizing:border-box;min-width:0}.yb-deck.yb-data{--s:7px;--cell:24px;font-size:13px}
.yb-deck .yb-layout{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));grid-auto-flow:row;gap:var(--s)}.yb-layout>*{grid-column:span var(--span)}.yb-layout>:only-child,.yb-layout>:last-child:nth-child(2):not(.yb-box){max-width:100%}.yb-layout>:only-child{grid-column:1/-1}
.yb-col,.yb-body,.yb-box{display:flex;flex-direction:column;gap:var(--s)}.yb-col>.yb-box,.yb-body{flex:auto}
.yb-box,.yb-stats{background:#12243b;border:1px solid #203854;border-radius:10px;overflow:hidden;padding:0;gap:0;margin:0;text-align:left}
.yb-deck .yb-cap,.yb-row,.yb-star,.yb-lead,.yb-budget,.yb-axis,.yb-ladder,.yb-chips{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:nowrap}
.yb-deck .yb-cap{background:#192f49;color:#f2f7ff;min-height:36px;padding:6px 14px;line-height:1.35;font-size:15px;font-weight:700}
.yb-data .yb-cap{font-size:14px;min-height:28px;padding:4px 10px}
.yb-deck .yb-cap span,.yb-deck small,.yb-deck .yb-grid th{color:var(--ice);font:500 13px/1.35 YgLatin,"Malgun Gothic",sans-serif;white-space:nowrap}
.yb-deck .yb-cap span,.yb-who,.yb-row>span,.yb-ladder small,.yb-field span,.yb-deck .yb-grid td{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.yb-deck .yb-cap span{text-align:right}.yb-body{justify-content:space-evenly;gap:6px;padding:11px 14px}.yb-data .yb-body{padding:6px 10px;gap:3px}
.yb-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--s)}
.yb-row{min-height:var(--cell)}.yb-row>span:has(>.yb-track){flex:1}.yb-row>span:last-child{text-align:right}.yb-row>span:has(.yb-spark){overflow:visible}
.yb-mint{--tone:var(--mint)}.yb-blue{--tone:var(--blue)}.yb-gold{--tone:var(--gold)}.yb-red{--tone:var(--red)}.yb-violet{--tone:#d5b3ff}.yb-normal{--tone:#cfdfed}
.yb-deck small[class],.yb-tag,.yb-avatar{color:var(--tone)}.yb-tag{display:inline-block;background:color-mix(in srgb,currentColor 14%,#0a1a2c);padding:2px 6px;border-radius:5px;text-align:center;font:700 13px/1.35 YgLatin,"Malgun Gothic",sans-serif}
.yb-chips{gap:5px}.yb-deck .yb-big{font-size:clamp(36px,4cqw,58px);color:var(--gold);font-weight:800;line-height:1.1;letter-spacing:-1px;white-space:nowrap}.yb-data .yb-big{font-size:39px}
.yb-stats{display:flex;padding:12px 0;align-items:stretch;flex-wrap:wrap}.yb-stats>div{flex:1 1 155px;padding:0 14px;display:flex;flex-direction:column;justify-content:space-between;gap:4px}.yb-stats>div+div{border-left:1px solid var(--rule)}.yb-stats .yb-row b{font-size:23px}.yb-stats .yb-row{align-items:center;gap:4px}.yb-stats .yb-row>span:first-child{flex:none}
.yb-col>.yb-stats{display:grid;grid-template-columns:1fr 1fr;gap:12px}.yb-col>.yb-stats>div:first-child{grid-column:1/-1}.yb-col>.yb-stats .yb-row{flex-wrap:wrap}
.yb-scroll{overflow-x:auto}.yb-deck table.yb-grid{width:100%;border-spacing:0;table-layout:auto;border-collapse:collapse;line-height:1.2;margin:0;background:none;border:0;min-width:0;box-shadow:none}
.yb-deck .yb-grid :is(th,td){position:static;background:transparent;text-align:right;padding:0 6px;height:var(--cell);border:0;border-bottom:1px solid #223951;max-width:20em;white-space:nowrap;color:#e9f1ff;font-size:inherit;line-height:1.2}
.yb-deck .yb-grid th{color:var(--ice);font-weight:500}.yb-deck .yb-grid :is(td,th):is(:first-child,:nth-child(2)){text-align:left}.yb-deck .yb-grid td:last-child{font-weight:bold}
.yb-deck .yb-grid tr:last-child td{border:0}.yb-deck .yb-grid tbody tr:nth-child(even){background:#172c45}
.yb-deck .yb-grid .yb-tag{padding:1px 5px;min-width:23px;font-size:12px}.yb-deck .yb-grid td:has(.yb-track){min-width:60px;width:20%}
.yb-deck .yb-grid .yb-picked,.yb-deck .yb-picked,.yb-deck [data-yb-id].yb-hover{background:#473a26!important;color:var(--gold)!important;border-radius:5px}
.yb-deck .yb-grid :is(.yb-picked,.yb-hover) td{color:var(--gold)}.yb-deck .yb-grid .yb-hover,.yb-deck .yb-hover{outline:1px solid var(--mint);outline-offset:-1px}
.yb-track,.yb-track i{display:block;height:6px;border-radius:8px;background:#2b4662}.yb-track i{background:var(--tone)}.yb-data .yb-track,.yb-data .yb-track i{height:5px}
.yb-gauge{position:relative;margin:12px 4px}.yb-gauge>i:last-child{position:absolute;background:var(--mint);height:24px;width:2px;top:-9px}.yb-gauge>i:last-child:before{content:"";position:absolute;width:11px;height:11px;border-radius:50%;left:-4.5px;top:6px;background:var(--mint)}
.yb-flow{display:block;width:100%;height:auto;min-height:88px;max-height:230px}.yb-line .yb-body{justify-content:center}.yb-spark{display:block;height:25px;width:118px}.yb-axis{gap:0;padding:0 1%}.yb-axis div{display:grid;gap:4px;justify-items:center}.yb-axis small,.yb-data .yb-cap span{font-size:12px}
.yb-avatar{position:relative;display:inline-block;vertical-align:middle;width:24px;aspect-ratio:1;flex:none;border:1px solid currentColor;background:#172d45;border-radius:50%;overflow:hidden}.yb-avatar:before,.yb-avatar:after{content:"";position:absolute;background:currentColor;border-radius:50%;left:31%;width:38%;height:38%;top:16%}.yb-avatar:after{top:56%;left:9%;width:82%;height:66%}
.yb-leaders+.yb-leaders{border-left:1px solid var(--rule);padding-left:var(--s)}.yb-lead{min-height:var(--cell);padding:0 6px;gap:6px}.yb-data .yb-lead .yb-avatar{width:17px}
.yb-lead .yb-track{flex:0 0 22%}.yb-lead .yb-who{flex:1}.yb-lead>b{min-width:18px;text-align:right}.yb-who{display:block;font-weight:650}
.yb-star{padding:6px}.yb-star .yb-avatar{width:58px}.yb-star>div{flex:1}.yb-star .yb-who{font-size:18px}.yb-star .yb-row{justify-content:flex-start;color:var(--ice);flex-wrap:wrap}.yb-data .yb-star .yb-avatar{width:38px}
.yb-duel .yb-pair{text-align:center;border-bottom:1px solid var(--rule);padding:10px}.yb-duel .yb-avatar{width:44px;margin-bottom:8px}.yb-duel .yb-row{border-bottom:1px solid var(--rule)}
.yb-pitch .yb-body{align-items:stretch}.yb-field{position:relative;display:flex;flex-direction:column;justify-content:space-around;flex:1;min-height:416px;gap:6px;padding:10px 0;background:linear-gradient(transparent 49.8%,#42696c 49.8% 50.2%,transparent 50.2%),radial-gradient(circle at center,transparent 44px,#42696c 44px 45px,transparent 46px),repeating-linear-gradient(#103b40 0 10%,#124247 10% 20%);border:1px solid #436a6e}
.yb-field:before,.yb-field:after{content:"";position:absolute;left:25%;width:50%;height:15%;border:1px solid #41696a;top:0;border-top:none}.yb-field:after{top:auto;bottom:0;transform:rotate(180deg)}
.yb-field>div{position:relative;z-index:1;display:flex;justify-content:space-around}.yb-field>div>div{display:grid;justify-items:center;gap:3px;padding:3px;flex:0 1 29%;max-width:130px}.yb-field span{max-width:100%;color:#f7fbff;background:#08182a;padding:3px 8px;border-radius:4px;font-size:12px;font-weight:bold}.yb-field .yb-picked span{color:var(--gold)}.yb-field .yb-avatar{width:35px}.yb-data .yb-field{min-height:315px}.yb-data .yb-field .yb-avatar{width:24px}
.yb-run+.yb-run{border-top:1px solid var(--rule)}.yb-ladder{position:relative;padding:3px 0;justify-content:space-evenly}.yb-ladder:before{content:"";position:absolute;left:9%;right:9%;height:2px;background:#3c6179}.yb-ladder>div{z-index:1;display:grid;justify-items:center;gap:3px}.yb-ladder small{font-size:12px;max-width:100%}
.yb-budget{padding:7px;gap:16px}.yb-budget>div:last-child{flex:1}.yb-ring{display:grid;place-items:center;width:68px;aspect-ratio:1;border-radius:50%;background:conic-gradient(var(--mint) var(--pct),#304b69 0);flex:none}.yb-ring b{display:grid;place-items:center;width:84%;height:84%;background:#12243b;border-radius:50%}
.yb-dots{position:relative;height:125px;border-left:1px solid #385878;border-bottom:1px solid #385878;background:repeating-linear-gradient(transparent 0 30px,#28415a 30px 31px)}.yb-dots>b{position:absolute;border-radius:50%;background:var(--mint);color:#0d2633;padding:2px 6px;transform:translate(-50%,50%)}
.yb-medal{display:grid;text-align:center;justify-items:center;padding:10px;gap:8px;color:var(--gold);font-size:20px}.yb-medal svg{width:65%;max-height:190px}
.yb-deck.yb-share{flex:1;min-height:0;padding:0;--cell:31px;--s:14px;font-size:16px}.yb-print .yb-headline{font-size:24px;font-weight:bold;border-left:5px solid #ffcd78;padding-left:16px;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:32px}
.yb-share .yb-layout{height:100%}.yb-share .yb-cap{font-size:17px}.yb-share .yb-feature{flex:0 0 134px}.yb-share .yb-flow{max-height:144px}.yb-share .yb-line{flex:none}.yb-share .yb-body{padding:8px 16px;gap:3px}.yb-share .yb-big{font-size:52px}.yb-share .yb-ladder small,.yb-share .yb-cap span{font-size:14px}.yb-share.yb-pg-table .yb-grid :is(th,td){height:28px}.yb-share.yb-pg-market .yb-body,.yb-share.yb-pg-honours .yb-body{padding:6px 12px}.yb-share.yb-pg-market .yb-row,.yb-share.yb-pg-honours .yb-row{min-height:24px}
.yb-extra{display:flex;gap:10px;justify-content:flex-end;margin:8px 0}.yb-extra button{font-size:13px}
#view-review:has(.yb-head) .rvx-grid{gap:10px}#view-review:has(.yb-head) .rvx-col{gap:10px}#view-review:has(.yb-head) .rvx-card{font-size:14px;line-height:1.55}#view-review:has(.yb-head) .rvx-card>h3{font-size:17px}#view-review:has(.yb-head) .rvx-card>h3 small{font-size:13px}
@container (max-width:1030px){.yb-deck:not(.yb-share) .yb-layout>*{grid-column:span 6}.yb-deck:not(.yb-share) .yb-layout>:is(.yb-stats,:last-child:nth-child(odd),[style="--span:12"],[style="--span:8"]){grid-column:1/-1}.yb-deck .yb-plots,.yb-deck .yb-pair:has(.yb-league){grid-template-columns:1fr}}
@container (max-width:720px){.yb-deck .yb-layout>*{grid-column:1/-1!important}.yb-deck .yb-pair{grid-template-columns:1fr}.yb-deck .yb-stats>div{flex-basis:40%}.yb-deck .yb-axis small{font-size:12px}}
@container (min-width:1500px){.yb-data .yb-body{padding:10px 16px;gap:6px}.yb-data .yb-grid :is(th,td),.yb-data .yb-lead{height:26px}.yb-deck .yb-cap{padding:9px 16px}.yb-deck .yb-field{min-height:460px}.yb-deck .yb-data .yb-flow{max-height:230px}}


.yb-deck:not(.yb-share) .yb-body{justify-content:space-evenly}
.yb-deck .yb-stats{padding:8px 0}
.yb-deck.yb-data .yb-line .yb-body{display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:0}
.yb-deck.yb-data .yb-line .yb-flow{height:117px}
.yb-data .yb-line .yb-row{min-height:18px}.yb-data .yb-spark{height:20px}
.yb-deck .yb-grid .yb-who{max-width:18em}
.yb-deck .yb-grid th,.yb-deck .yb-grid td{padding:0 5px}
.yb-deck.yb-data .yb-pair .yb-grid :is(td,th){padding:0 4px}
.yb-deck.yb-pg-honours .yb-grid td:last-child{max-width:10em}.yb-deck.yb-pg-honours.yb-gfx .yb-grid :is(td,th){padding:0 4px;font-size:13px}
.yb-share.yb-pg-home .yb-feature{flex:1}.yb-share .yb-line .yb-body{gap:1px}.yb-share .yb-line .yb-flow{max-height:125px}
.yb-share .yb-body{overflow:hidden}.yb-share .yb-scroll{overflow:hidden}
.yb-share .yb-box{min-height:0}.yb-share.yb-pg-market,.yb-share.yb-pg-honours{--cell:26px}
.yb-share.yb-pg-market .yb-dots{height:96px}
.yb-share .yb-duel .yb-row{min-height:38px}
.yb-pair:empty{display:none}.yb-pair>:only-child{grid-column:1/-1}
@container (min-width:1450px){.yb-deck.yb-data .yb-line .yb-flow{height:190px}.yb-gfx .yb-lead{min-height:38px}.yb-deck.yb-pg-honours .yb-grid td:last-child{max-width:18em}}
@container (max-width:810px){.yb-deck .yb-layout>*{grid-column:1/-1!important}}
@media (max-height:800px){.yb-gfx{--cell:27px;--s:9px}.yb-gfx .yb-body{padding:7px 12px;gap:4px}.yb-gfx .yb-cap{min-height:31px}.yb-gfx .yb-field{min-height:365px}.yb-gfx .yb-star{padding:0}.yb-gfx .yb-line .yb-flow{max-height:134px}.yb-gfx .yb-row{min-height:26px}.yb-gfx .yb-lead .yb-avatar{width:20px}.yb-gfx .yb-axis .yb-tag{font-size:12px}}

.yb-deck .yb-layout>.yb-col{min-height:0}
.yb-share .yb-layout{grid-template-rows:minmax(0,1fr)}
.yb-share.yb-pg-table{--s:10px;--cell:25px}.yb-share.yb-pg-table .yb-cap{min-height:31px;padding:4px 14px}.yb-share.yb-pg-table .yb-row{min-height:24px}.yb-share.yb-pg-table .yb-gauge{margin:9px 4px}.yb-share.yb-pg-table .yb-body{padding:5px 14px;gap:2px}
.yb-data .yb-line .yb-body{grid-template-columns:minmax(0,1fr);justify-content:stretch}
.yb-data .yb-line .yb-flow{width:100%}.yb-data .yb-roster .yb-grid td:has(.yb-track){width:16%;min-width:38px}.yb-data .yb-roster .yb-grid .yb-who{max-width:11em}
.yb-data .yb-grid.yb-players :is(th,td):nth-child(2){text-align:right}.yb-data .yb-players .yb-track,.yb-data .yb-players .yb-track i{height:3px;margin-top:1px}
.yb-data .yb-roster .yb-pair>.yb-scroll+.yb-scroll{border-left:1px solid var(--rule);padding-left:4px}
.yb-deck.yb-data.yb-pg-table .yb-ladder{padding:0}.yb-deck.yb-data.yb-pg-table .yb-ladder>div{gap:0}.yb-deck.yb-data.yb-pg-table .yb-run .yb-row{min-height:19px}
.yb-data .yb-run:has(.yb-ladder>div:only-child) .yb-ladder:before,.yb-ladder:has(>div:only-child):before{display:none}
@container (max-width:1130px){.yb-data .yb-roster .yb-pair,.yb-deck .yb-transfers{grid-template-columns:1fr}}
@container (min-width:1500px){.yb-data .yb-roster .yb-grid .yb-who{max-width:19em}}

`;
  RC_CSS += `
/* Report chrome is temporary. No room preference or notification state is changed. */
body.da-open:not(.da-news) #v6how,
body.da-open:not(.da-news) :is(#v6news,#v6alerts){display:none!important}
body.da-open #main>#rsubs:not([hidden]){margin:0;padding:3px 0;min-height:0}
.yb-head .yb-mode{display:inline-flex;align-items:center;gap:4px;flex:none}
.yb-head .yb-mode button{white-space:nowrap}.yb-head .yb-mode [data-yb-compare][aria-pressed=true]{background:#224860;color:#ffdb91;border-color:#537286}
.yb-head>.yb-title{flex:1 1 225px}.yb-head select{max-width:190px}
.yb-head+div.yb-deck{margin-top:0}
@media(max-height:800px),(max-width:1350px){
 body.da-open #main{padding-top:5px}
 body.da-open #main>#rsubs .sub[data-chapter]{padding:5px 6px}
 #view-review .yb-head{padding:6px 0;gap:5px}
 #view-review .yb-head :is(select,button,summary){font-size:12px;padding:5px 8px}
 #view-review .yb-head select{max-width:142px}
 #view-review .yb-head .yb-title{flex-basis:200px}
 #view-review .yb-head .yb-title span{font-size:12px}
 #view-review .yb-head .yb-title b{font-size:18px;margin-right:6px}
 #view-review .yb-foot{padding:5px 0}
}
.yb-c .yb-box{background:linear-gradient(120deg,#142942,#11243c)}.yb-c .yb-body{gap:6px}
.yb-c .yb-cap{background:transparent;border-bottom:1px solid #304863;font-size:17px;padding:10px 14px;gap:5px}
.yb-c .yb-cap b{white-space:nowrap}.yb-c .yb-cap span{font-weight:500}
.yb-c .yb-grid tr.yb-picked{box-shadow:inset 3px 0 #ffce74}
.yb-c .yb-grid th,.yb-c .yb-grid td{height:clamp(26px,2.25cqw,38px)}
.yb-c-note{margin:4px 0;padding:10px 14px;border-left:3px solid #64dfd2;background:#162c46;color:#dcefff;font:500 13px/1.5 YgLatin,"Malgun Gothic",sans-serif;grid-column:1/-1}
.yb-c .yb-layout>.yb-c-note{grid-column:1/-1;margin:0}
.yb-c .yb-grid td:last-child{color:#eef7ff}.yb-c .yb-cap span,.yb-c .yb-grid .yb-tag,.yb-c .yb-tag,.yb-c small{font-size:13px}
.yb-c .yb-c-gaps{position:relative}.yb-c-gaps:has(.yb-c-swap) .yb-cap{padding-right:154px}
.yb-c-swap{position:absolute;right:10px;top:6px;display:flex;gap:4px}.yb-c-swap button{font:600 12px/1.45 YgLatin,"Malgun Gothic",sans-serif;border:1px solid #435c7b;border-radius:5px;background:#102036;color:#e9f3ff;cursor:pointer;padding:4px 10px}
.yb-c-swap [aria-pressed=true]{color:#ffda8a;background:#284562;border-color:#55789a}
.yb-c-gap,.yb-pay{display:grid;align-items:center;gap:10px;grid-template-columns:minmax(90px,31%) minmax(45px,1fr) 56px;padding:2px 6px;min-height:23px}
.yb-c-gap span,.yb-c-top .yb-who,.yb-pay .yb-who{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.yb-c-gap b,.yb-pay b{text-align:right;white-space:nowrap}.yb-c .yb-track{height:7px}.yb-c .yb-track>i{height:100%}
.yb-c .yb-c-trend .yb-flow{min-height:68px;max-height:102px}.yb-c .yb-c-trend .yb-flow text{display:none}.yb-c .yb-c-trend .yb-flow path[stroke-width]{stroke-width:4}.yb-c .yb-c-trend .yb-flow circle{r:6px}.yb-c .yb-c-trend .yb-row{min-height:24px}
.yb-c .yb-c-graph svg{display:block;width:100%;max-height:225px;margin:auto}
.yb-c .yb-c-metrics :is(td,th):nth-child(2){text-align:right}
.yb-c .yb-c-metrics :is(td,th){height:clamp(34px,3cqw,48px)}
.yb-c-cover{background:#192f48;padding:10px 12px;border-radius:6px}.yb-c-cover small{white-space:normal}
.yb-c .yb-c-summary .yb-body{justify-content:space-around}
.yb-c .yb-layout:not(:has(.yb-c-graph))>.yb-c-summary{grid-column:1/-1}
.yb-c .yb-c-graph svg text{font-size:clamp(14px,1.3cqw,17px)}
.yb-c .yb-c-badges .yb-tag{white-space:normal}
.yb-c .yb-layout>.yb-box:only-child{grid-column:1/-1}
@container(min-width:1450px){.yb-c .yb-layout{gap:16px}.yb-c .yb-body{padding:16px 22px}.yb-c .yb-c-trend .yb-flow{min-height:96px}}
.yb-c-top{display:grid;align-items:center;grid-template-columns:40px repeat(2,minmax(0,1fr)) auto;gap:16px}
.yb-c-badges .yb-pair>div{display:grid;justify-items:center;align-items:center;align-content:center;gap:12px;padding:10px 4px}.yb-c-badges .yb-pair>div+div{border-left:1px solid #34506d}
.yb-c-badges .yb-pair>div:first-child .yb-big{font-size:32px;color:#f2f7fe}
.yb-c-badges .yb-pair small{white-space:normal;text-align:center}
.yb-c .yb-layout>.yb-box:last-child:nth-child(4):not(.yb-c-badges){grid-column:span 8}
.yb-c .yb-layout>.yb-c-badges:last-child:nth-child(3){grid-column:1/-1}
.yb-c .yb-layout>:only-child{grid-column:1/-1}
.yb-pays{display:grid;row-gap:4px;column-gap:clamp(14px,2cqw,38px)}
.yb-pay{grid-template-columns:20px minmax(86px,30%) minmax(45px,1fr) max-content;min-height:var(--cell)}
.yb-pay>small{text-align:center}.yb-pay .yb-track,.yb-pay .yb-track>i{height:7px}
.yb-gfx .yb-pays:has(.yb-pay:nth-child(6)){grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-flow:column;grid-template-rows:repeat(5,auto)}
.yb-mix{display:flex;justify-content:space-around;align-items:center;gap:22px;max-width:480px;width:100%;margin:auto}.yb-mix>div:last-child{flex:1}
.yb-deck.yb-pg-market .yb-prices .yb-row{display:grid;grid-template-columns:minmax(90px,33%) minmax(36px,1fr) 70px}
.yb-cost-map{display:grid;grid-template-columns:36px 1fr;gap:8px;padding:10px 18px 12px 0}
.yb-cost-map>div:first-child{display:flex;justify-content:space-between;flex-direction:column;align-items:flex-end}
.yb-cost-map .yb-dots b{width:max-content;min-width:22px;text-align:center;cursor:default;border:1px solid #12243b;font-size:12px}
.yb-share .yb-cost-map{padding-top:6px;padding-bottom:6px}
@container(min-width:1400px){
 .yb-gfx.yb-pg-market .yb-layout{gap:14px}
 .yb-gfx.yb-pg-market .yb-body{padding:16px 20px;--cell:36px}
 .yb-gfx.yb-pg-market .yb-mix .yb-ring{width:94px}
 .yb-gfx.yb-pg-market .yb-layout .yb-cap{font-size:16px}
 .yb-gfx.yb-pg-market .yb-budget{max-width:520px;width:100%;align-self:center}
 .yb-gfx.yb-pg-market .yb-pay{font-size:14px;padding:0 8px}
 .yb-gfx.yb-pg-market .yb-body:has(>.yb-big){justify-content:center;gap:14px}
 .yb-gfx.yb-pg-market .yb-body>.yb-row{max-width:570px;width:100%;align-self:center}
 .yb-c .yb-c-gap{min-height:30px}.yb-c .yb-cap{font-size:18px}
}
@container(max-width:1080px){
 .yb-c .yb-layout>.yb-box{grid-column:span 6}
 .yb-c .yb-layout>.yb-box:last-child:nth-child(odd){grid-column:1/-1}
 .yb-gfx.yb-pg-market .yb-pair:not(.yb-transfers){grid-template-columns:1fr}
 .yb-gfx .yb-pays:has(.yb-pay:nth-child(6)){grid-template-columns:1fr;grid-auto-flow:row;grid-template-rows:auto}
}
@container(max-width:810px){
 .yb-c .yb-layout>.yb-box{grid-column:1/-1}
 .yb-c .yb-pair{grid-template-columns:repeat(2,minmax(0,1fr))}
 .yb-c .yb-c-gap{font-size:13px}.yb-c .yb-cap{font-size:14px}
 .yb-c .yb-c-gaps .yb-cap span{display:none}
}


.yb-print .ypf-page{--paper:#eff6ff;--ink:#bdd0e4;--mint:#69e2d5;--rule:#2c4561;--gold:#ffcf75;--accent:var(--mint);display:flex;flex:1;flex-direction:column;min-height:0;gap:14px;font-size:17px;line-height:1.4;color:var(--paper)}
.ypf-band{display:flex;flex:1 1 0;min-height:0;gap:14px}
.ypf-band:has(.ypf-schedule){flex-grow:1.34}
.ypf-card{display:flex;flex-direction:column;flex:1 1 0;min-width:0;border:1px solid #27435e;border-radius:10px;background:#12243b;overflow:hidden}
.ypf-note{color:var(--ink);font-size:19px;margin:auto}
.ypf-gold{--accent:var(--gold)}.ypf-blue{--accent:#9ec8ff}.ypf-red{--accent:#ff9eaa}
.ypf-cap,.ypf-pair,.ypf-post,.ypf-sides,.ypf-amount,.ypf-grade{display:flex;align-items:center;justify-content:space-between;gap:16px}
.ypf-cap{background:#192f49;flex:0 0 42px;padding:0 17px;gap:10px}
.ypf-cap:before{content:"";display:block;flex:0 0 4px;height:17px;border-radius:1px;background:var(--accent)}
.ypf-cap b{margin-right:auto;font-size:17px;color:var(--paper)}
.ypf-cap span{color:var(--ink);font-size:14px}
.ypf-in{display:flex;flex:1;min-height:0;flex-direction:column;justify-content:space-evenly;gap:5px;padding:10px 19px}
.ypf-cap>*,.ypf-pair>*,.ypf-sides b,.ypf-grade strong,.ypf-game>*,.ypf-say,.ypf-tags,.ypf-amount strong,.ypf-sub,.ypf-brief>*{white-space:nowrap;text-overflow:ellipsis;overflow:hidden;min-width:0}
.ypf-pair,.ypf-post,.ypf-amount{min-height:31px;border-top:1px solid var(--rule);padding-top:5px}
.ypf-in>:first-child{border-top:none;padding-top:0}
.ypf-pair span,.ypf-amount span,.ypf-scale>span:first-child{color:var(--ink);font-size:16px}
.ypf-pair b,.ypf-scale b{font-size:18px;color:var(--paper)}
.ypf-grade strong,.ypf-amount strong{font-size:34px;font-weight:800;letter-spacing:-1px;color:var(--accent)}
.ypf-seg{display:flex;gap:5px;flex:0 0 58%}.ypf-seg i{display:block;border-radius:3px;height:16px;background:#314761;flex:1}.ypf-seg i.lit{background:var(--accent)}
.ypf-scale{display:grid;grid-template-columns:60px 1fr 94px;gap:12px;align-items:center}.ypf-scale b{text-align:right}
.ypf-track{display:block;height:9px;border-radius:3px;background:#2a425f;overflow:hidden}
.ypf-track i{display:block;height:100%;background:var(--accent);border-radius:3px}
.ypf-scale:first-child .ypf-track i{background:var(--gold)}.ypf-scale:first-child b{color:var(--gold)}
.ypf-say{font-size:18px;font-weight:700;color:var(--accent)}.ypf-post{justify-content:flex-start;gap:10px;white-space:nowrap;overflow:hidden;font-size:17px}
.ypf-post:before{content:"“";color:var(--accent);font:700 30px/20px Georgia,serif;align-self:flex-end}
.ypf-tags,.ypf-kicker{color:var(--gold);font-size:15px;font-weight:700}
.ypf-front{flex:2.16}.ypf-front .ypf-in{padding:12px 22px}
.ypf-title,.ypf-lead,.ypf-copy,.ypf-coltitle{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;word-break:keep-all;overflow-wrap:anywhere}
.ypf-title{color:var(--paper);font:800 31px/1.25 YgLatin,"Malgun Gothic",sans-serif;letter-spacing:-1px}
.ypf-sub{color:var(--accent);font-size:19px}.ypf-lead{color:#d8e6f7;font-size:17px;line-height:1.5}
.ypf-brief{display:flex;flex-direction:column;gap:4px;padding-top:10px;border-top:1px solid var(--rule)}
.ypf-brief b{font-size:20px}.ypf-brief span{font-size:16px;color:var(--ink)}.ypf-flash .ypf-say{font-size:15px}
.ypf-coltitle{font-size:22px;letter-spacing:-.6px;color:var(--accent);line-height:1.35}
.ypf-copy{font-size:18px;line-height:1.65;-webkit-line-clamp:4;color:#e6eef8}
.ypf-copy:first-child{font-size:20px;line-height:1.65;-webkit-line-clamp:5}
.ypf-schedule .ypf-in{padding:6px 18px;gap:0}
.ypf-game{display:grid;grid-template-columns:125px 73px 1.06fr 1fr 70px 64px 190px 120px;gap:8px;flex:1 1 0;align-items:center;border-top:1px solid var(--rule);font-size:17px}
.ypf-game:not(.ypf-label):nth-child(2){background:#1b3651;color:var(--gold)}
.ypf-game>:first-child{padding-left:10px}.ypf-game>:nth-child(n+5){text-align:center}
.ypf-label{font-size:14px;color:var(--ink);flex:0 0 26px}
.ypf-form{display:flex;gap:5px;align-items:center;justify-content:center}.ypf-form b{display:block;font-size:14px;font-weight:700;line-height:22px;border-radius:4px;width:26px}
.ypf-W{color:#78f3da;background:#124849}.ypf-D{color:#d6e5f8;background:#344963}.ypf-L{color:#ffb4b8;background:#5b2a40}
.ypf-sides{color:var(--accent)}.ypf-sides b:last-child{color:var(--mint)}
.ypf-compare{display:grid;grid-template-columns:34px 1fr 50px 1fr 34px;align-items:center;gap:6px;text-align:center}
.ypf-compare>span:nth-child(3){color:var(--ink);font-size:15px}.ypf-compare .ypf-track:nth-child(2){transform:scaleX(-1)}.ypf-compare .ypf-track:nth-child(4) i{background:var(--mint)}
`;
  RC_CSS += `
.yb-person{display:inline-flex;width:1.6em;height:1.6em;vertical-align:middle;flex:none}
.yb-person .rc-face{display:grid;place-items:center;flex:none;width:100%;height:100%;border-radius:50%;overflow:hidden;background:#23374b center 20%/cover no-repeat}
.yb-person .rc-face>svg{display:block;width:100%;height:100%}.yb-person .rc-face.has>*{display:none}
.yb-club{display:inline-flex;align-items:center;gap:.42em;max-width:100%;vertical-align:middle;min-width:0}
.yb-club b{font-weight:650;overflow-wrap:anywhere;white-space:normal;line-height:1.2}
.yb-emblem{display:inline-block;flex:none;width:1.28em;height:1.28em;background:center/contain no-repeat}.yb-emblem:not(.has){background:#29425b;clip-path:polygon(5% 8%,95% 8%,88% 68%,50% 98%,12% 68%)}
.yb-gfx,.yb-data{--s:clamp(7px,.65vw,13px);--cell:clamp(21px,3.45vh,40px);font-size:clamp(12px,.8vw,17px)}
.yb-deck:is(.yb-gfx,.yb-data) .yb-body{justify-content:flex-start;padding:clamp(6px,.65vw,14px);gap:.5em;min-height:0}
.yb-deck:is(.yb-gfx,.yb-data) .yb-cap{font-size:1.06em;min-height:0;padding:.44em .78em}
.yb-deck:is(.yb-gfx,.yb-data) .yb-cap span,.yb-deck:is(.yb-gfx,.yb-data) small,.yb-deck:is(.yb-gfx,.yb-data) th{font-size:max(11px,.91em)}
.yb-deck:is(.yb-gfx,.yb-data) :is(.yb-cap span,.yb-row>span,.yb-who,.yb-grid td,.yb-grid th,.yb-ladder small,.yb-field span,small){white-space:normal;overflow-wrap:anywhere;overflow:visible;text-overflow:clip}
.yb-deck:is(.yb-gfx,.yb-data) :is(.yb-cap,.yb-row,.yb-star,.yb-lead,.yb-budget,.yb-ladder){gap:.5em}
.yb-deck:is(.yb-gfx,.yb-data) .yb-cap b{flex:none}
.yb-deck:is(.yb-gfx,.yb-data) .yb-grid :is(th,td){height:var(--cell);padding:.12em .4em}
.yb-deck:is(.yb-gfx,.yb-data) .yb-grid td:has(.yb-track){min-width:3em;width:16%}
.yb-deck:is(.yb-gfx,.yb-data) .yb-grid :is(td,th):not(:first-child,:nth-child(2)){max-width:15em}
.yb-deck:is(.yb-gfx,.yb-data) .yb-box{background:#0e1d2c;border-color:#234255}
.yb-gfx .yb-body>.yb-scroll:only-child,.yb-data .yb-body>.yb-scroll:only-child{flex:1}
.yb-deck:not(.yb-share) .yb-scroll{overflow:auto;scrollbar-width:thin}
.yb-deck:not(.yb-share) .yb-body>.yb-scroll:only-child table{height:100%}
.yb-deck:not(.yb-share) .yb-grid .yb-tag{font-size:max(11px,.85em);min-width:1.9em}
.yb-deck:not(.yb-share) .yb-row>.yb-track,.yb-deck:not(.yb-share) .yb-row>span:has(>.yb-track){flex:1}
.yb-deck .yb-rival{display:grid;grid-template-columns:3.1em minmax(7em,1.6fr) minmax(2em,1fr) 3.9em 4.4em;align-items:center;gap:.54em}
.yb-rival b,.yb-rival small{text-align:right}.yb-rival .yb-club b{text-align:left}
.yb-deck .yb-rival .yb-tag{font-size:max(11px,.9em);padding:.14em}
.yb-deck .yb-allteams .yb-body{padding:.28em .65em}
.yb-deck .yb-allteams .yb-grid :is(td,th){height:clamp(18px,calc((100vh - 290px)/25),42px);padding:0 .35em;white-space:nowrap}
.yb-deck .yb-allteams .yb-grid td:nth-child(2){width:32%;white-space:normal}
.yb-deck .yb-allteams .yb-grid .yb-tag{line-height:1.2;padding:.08em .3em}
.yb-deck:not(.yb-share) .yb-ladder{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(7em,100%),1fr))}
.yb-deck:not(.yb-share) .yb-ladder:before{display:none}
.yb-deck:not(.yb-share) .yb-ladder>div{align-self:stretch;background:#162a40;border-radius:5px;padding:.5em}
.yb-deck:not(.yb-share) .yb-ladder .yb-club{text-align:center}
.yb-deck:not(.yb-share) .yb-ladder .yb-tag{font-size:max(11px,.94em)}
.yb-deck:not(.yb-share) .yb-plots:has(>.yb-box:only-child){grid-template-columns:1fr}
.yb-deck:not(.yb-share) .yb-axis{padding:0 3%}
.yb-deck:not(.yb-share) .yb-line .yb-flow{max-height:19vh}
.yb-deck:not(.yb-share) .yb-leaders{display:flex;flex-direction:column;justify-content:space-evenly}
.yb-deck:not(.yb-share) .yb-lead{min-height:var(--cell);padding:.15em .35em}
.yb-deck:not(.yb-share) .yb-lead>b{min-width:2.2em}
.yb-deck:not(.yb-share) .yb-field{min-height:clamp(390px,calc(100vh - 335px),1080px);gap:.6em}
.yb-deck:not(.yb-share) .yb-field>div>div{flex:1;max-width:24%;gap:.18em;padding:.12em;text-align:center}
.yb-deck .yb-field .yb-person,.yb-deck .yb-field .rc-face{background-color:transparent;padding:0}
.yb-deck .yb-field .yb-person{display:inline-flex;width:clamp(32px,5.4vh,68px);height:clamp(32px,5.4vh,68px)}
.yb-deck .yb-field .yb-bib{font-size:max(11px,.96em);padding:.16em .35em;line-height:1.25}
.yb-deck .yb-field small{color:#f2fcff}
.yb-tied{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(18em,100%),1fr));gap:.45em}
.yb-tied>div{background:#192f49;padding:.3em .55em;border-radius:5px}
.yb-tied .yb-who{flex:1}
.yb-star .yb-person{width:3.3em;height:3.3em}
.yb-star .yb-who{font-size:1.16em}
.yb-deck:not(.yb-share) .yb-net{display:flex;align-items:center;justify-content:space-around;gap:.65em;flex-wrap:wrap;border-radius:6px;padding:.7em;background:#192f49}
.yb-net b,.yb-subtotal b{color:var(--gold);font-size:1.17em}.yb-subtotal{border-top:1px solid #617991;padding:.5em}
.yb-deck:not(.yb-share) .yb-fees{width:100%;table-layout:auto}
.yb-deck:not(.yb-share) .yb-fees td:nth-child(3),.yb-deck:not(.yb-share) .yb-fees th:nth-child(3){text-align:left}
.yb-deck:not(.yb-share) .yb-fees tr>:first-child{white-space:nowrap}
.yb-deck:not(.yb-share) .yb-body:has(.yb-fees) .yb-scroll{max-height:57vh}
.yb-deck .yb-cup{display:flex;align-items:center;justify-content:space-evenly;gap:1em;padding:.5em;background:radial-gradient(circle at 22% 62%,#534123,#19222c 53%,#111e2c);border-radius:6px}
.yb-cup i{width:37%;height:clamp(90px,14vh,184px);background:center/contain no-repeat;flex:none}.yb-cup svg{width:100%;height:100%}.yb-cup .has svg{display:none}
.yb-cup div>b{display:block;color:var(--gold);font-size:1.24em;margin-top:.4em;overflow-wrap:anywhere}
.yb-cabinet .yb-body{max-height:36vh;overflow:auto}
.yb-deck.yb-pg-honours:not(.yb-share) .yb-scroll{max-height:45vh}
.yb-deck.yb-pg-honours:not(.yb-share) .yb-body:has(.yb-ring){justify-content:flex-start}
.yb-deck.yb-pg-honours:not(.yb-share) .yb-row>span:has(>.yb-track){flex:1}
.yb-deck.yb-pg-honours:not(.yb-share) .yb-row:has(.yb-track){display:grid;grid-template-columns:7em minmax(2em,1fr) 5em}
.yb-deck.yb-pg-honours .yb-grid td:last-child{text-align:left}
.yb-crowd-key{color:#c1d6ec;font-size:max(11px,.93em)}.yb-crowd{max-height:46vh;overflow:auto;scrollbar-width:thin}
.yb-crowd>div{display:grid;grid-template-columns:minmax(9em,1fr) 4em 2.5fr 5em 5em;text-align:right;align-items:center;gap:.6em;min-height:1.92em}
.yb-crowd .yb-club{text-align:left}
.yb-crowd>div>i{height:100%;position:relative;background:linear-gradient(transparent 46%,#29425b 46% 54%,transparent 54%)}
.yb-crowd>div>i:before{content:"";position:absolute;left:50%;height:100%;border-left:2px solid #ffcf75}
.yb-crowd>div>i>i{position:absolute;top:50%;width:.82em;height:.82em;transform:translate(-50%,-50%);border-radius:50%}
.yb-fanmood .yb-body:before,.yb-pressart{content:"";display:block;min-height:6vw;background:url('/pt-stadium-art.webp') center center/100% auto no-repeat;border-radius:5px}
.yb-pressart{min-height:16vw;background-position:center top}
.yb-titleline{font-weight:800;font-size:1.9em;line-height:1.3;overflow-wrap:anywhere}
.yb-opinion .yb-body{line-height:1.68}.yb-opinion .yb-body>b{font-size:1.3em;color:#ffcf75}
.yb-front button{padding:.55em .8em;background:#16283d;color:#fafcff;border:1px solid #475e7b;cursor:pointer;align-self:flex-start;border-radius:5px}
.yb-deck.yb-pg-next .yb-grid td:first-child{text-align:left}.yb-pg-next .yb-person{margin-right:.52em}
.yb-deck .yb-visit .yb-club{font-size:1.32em}
.yb-deck .yb-visit .yb-emblem{width:2em;height:2em}
.yb-deck .yb-layout>.yb-col:only-child{grid-column:1/-1}
@container (max-width:1120px){
 .yb-deck:is(.yb-gfx,.yb-data) .yb-layout{gap:7px}
 .yb-deck:is(.yb-gfx,.yb-data) .yb-cap{padding:.34em .6em}
 .yb-deck:is(.yb-gfx,.yb-data) .yb-layout>.yb-col{grid-column:span var(--span)}
 .yb-gfx.yb-pg-home .yb-plots{grid-template-columns:repeat(2,minmax(0,1fr))}
 .yb-deck .yb-grid :is(td,th){font-size:max(11px,.93em)}
 .yb-deck .yb-rival{gap:.28em;grid-template-columns:2.7em 1.5fr minmax(1em,.75fr) 3.1em 3.6em}
 .yb-deck.yb-pg-players .yb-lead .yb-track{flex-basis:15%}
 .yb-deck.yb-pg-players .yb-tied .yb-row{flex-wrap:wrap}
 .yb-deck:is(.yb-gfx,.yb-data) .yb-body{gap:.38em;padding:.4em .6em}
}
@container (max-width:800px){
 .yb-deck:is(.yb-gfx,.yb-data) .yb-layout>:is(.yb-col,.yb-box,.yb-stats){grid-column:1/-1}
 .yb-gfx .yb-pair.yb-plots{grid-template-columns:1fr}
}

#view-review .yb-deck:is(.yb-gfx,.yb-data) .yb-box{margin:0;padding:0}
#view-review .yb-deck:is(.yb-gfx,.yb-data) .yb-cap{margin:0}
#view-review .yb-deck .yb-big{line-height:1.32;font-size:2.2em}
#view-review .yb-deck .yb-grid th{color:#bfcee3;background:#15273b;font-size:max(11px,.92em)}
#view-review .yb-deck .yb-grid td{color:#f0f5ff}
#view-review .yb-deck .yb-grid .yb-picked td{color:var(--gold)}
#view-review .yb-deck .yb-person .rc-face{border:0;margin:0;padding:0;display:grid;place-items:center;border-radius:50%;width:100%;height:100%;background-size:cover;background-position:center}
#view-review .yb-deck .yb-grid .yb-who{display:inline;vertical-align:middle}
#view-review .yb-deck .yb-cup svg{display:block}
#view-review .yb-deck .yb-cup i.has svg{display:none}
#view-review .yb-deck .yb-layout{min-height:calc(100vh - 320px)}
#view-review .yb-deck .yb-body:has(>.yb-row):not(:has(.yb-scroll)){justify-content:space-evenly}
#view-review .yb-deck .yb-body:has(>.yb-cup){justify-content:center}
#view-review .yb-deck .yb-body:has(>.yb-run){justify-content:space-evenly}
#view-review .yb-deck .yb-opinion .yb-body,#view-review .yb-deck .yb-front .yb-body{justify-content:space-around}
#view-review .yb-deck .yb-lead .yb-track{flex:0 0 27%}
#view-review .yb-deck .yb-body:has(>.yb-leaders) .yb-leaders,#view-review .yb-deck .yb-body:has(>.yb-pair)>.yb-pair{flex:auto}
#view-review .yb-deck .yb-lead{flex:auto}
#view-review .yb-deck .yb-grid .yb-club b{max-width:18em}
#view-review .yb-deck .yb-allteams .yb-body>.yb-scroll{overflow:visible}
#view-review .yb-deck .yb-allteams .yb-grid td:nth-child(2){width:29%}
#view-review .yb-deck .yb-stats{margin:0}
#view-review .yb-deck .yb-grid .yb-tag{display:inline-flex;align-items:center;justify-content:center;white-space:nowrap}
#view-review .yb-deck .yb-grid th:first-child{white-space:nowrap}
#view-review .yb-deck .yb-field .yb-person{display:inline-flex}
#view-review .yb-deck .yb-live-more{padding:0}
@media(max-height:850px) and (min-width:1150px){
 #view-review .yb-deck:is(.yb-gfx,.yb-data){padding:6px;--cell:19px;--s:6px;line-height:1.26}
 #view-review .yb-deck .yb-layout{min-height:calc(100vh - 254px)}
 #view-review .yb-deck .yb-row{min-height:0}
 #view-review .yb-deck .yb-body{gap:3px;padding:4px 6px}
 #view-review .yb-deck .yb-cap{min-height:23px;padding:3px 7px}
 #view-review .yb-deck .yb-line .yb-flow{max-height:88px;min-height:68px}
 #view-review .yb-deck .yb-line .yb-flow text{font-size:20px}
 #view-review .yb-deck .yb-fanmood .yb-body:before{min-height:3.7vw}
 #view-review .yb-deck .yb-crowd>div{min-height:1.64em}
 #view-review .yb-deck .yb-grid :is(td,th){font-size:11px;padding:0 4px}
 #view-review .yb-deck .yb-allteams .yb-grid :is(td,th){height:17.5px;line-height:1.12}
 #view-review .yb-deck .yb-grid .yb-tag{padding:0 4px;line-height:1.2}
 #view-review .yb-gfx .yb-stats>div{padding:2px 8px;gap:2px}
 #view-review .yb-gfx .yb-stats .yb-row b{font-size:1.5em}
 #view-review .yb-deck .yb-lead{min-height:20px;padding:1px 3px}
 #view-review .yb-deck .yb-lead .yb-person{width:17px;height:17px}
 #view-review .yb-deck .yb-ladder>div{padding:3px;display:flex;flex-wrap:wrap;gap:4px;align-items:center;justify-content:space-between}
 #view-review .yb-deck .yb-ladder>div>.yb-club{flex:1 1 100%}
 #view-review .yb-deck .yb-ladder{padding:3px 0;gap:4px}
 #view-review .yb-deck .yb-ladder .yb-tag{font-size:11px;padding:1px 4px}
 #view-review .yb-deck .yb-ring{height:42px;width:42px}
 #view-review .yb-deck .yb-field{min-height:386px}
 #view-review .yb-deck .yb-field>div>div{padding:1px}
 #view-review .yb-deck .yb-field .yb-person{width:32px;height:32px}
 #view-review .yb-deck .yb-grid td:first-child .yb-person{height:17px;width:17px}
 #view-review .yb-deck.yb-pg-honours .yb-scroll{max-height:32vh}
 #view-review .yb-deck.yb-pg-honours .yb-grid tr>:first-child{min-width:3em}
 #view-review .yb-deck.yb-pg-honours .yb-col:nth-child(2) .yb-grid tr>:nth-child(2){width:36%}
 #view-review .yb-deck .yb-body:has(.yb-fees) .yb-scroll{max-height:52vh}
 #view-review .yb-deck .yb-net{padding:.4em}
 #view-review .yb-extra{padding:3px 0;margin:0}
 #view-review .yb-extra button,#view-review .yb-foot button{font-size:11px;padding:4px 7px}
 #view-review .yb-foot{padding:2px 0}
}
@media(min-height:851px) and (max-height:1150px){
 #view-review .yb-deck.yb-pg-home{--cell:clamp(22px,2.65vh,30px)}
 #view-review .yb-deck.yb-pg-home .yb-line .yb-flow{max-height:15vh}
 #view-review .yb-deck.yb-pg-table .yb-allteams .yb-grid :is(td,th){height:clamp(19px,calc((100vh - 340px)/25),32px)}
}
/* Readable ledger rows and clear image fallback, including the fixed-size sharing preview. */
.yb-emblem:not(.has){background:linear-gradient(105deg,#6987a0 0 49%,#acc1d4 49% 64%,#52718e 64%)}
.yb-deck .yb-fees td:nth-child(2),.yb-deck .yb-players td:first-child{text-align:left}
.yb-deck :is(.yb-fees,.yb-players) .yb-person{margin-right:.44em;width:1.35em;height:1.35em}
.yb-deck :is(.yb-fees,.yb-players) .yb-who{display:inline;vertical-align:middle}
.yb-deck .yb-fees td:nth-child(4){white-space:nowrap}

/* Keep the chapter's own column widths on compact desktop; use one column below tablet width. */
@container(min-width:675px){
 #view-review .yb-deck:is(.yb-gfx,.yb-data) .yb-layout>:is(.yb-col,.yb-box,.yb-stats,.yb-net){grid-column:span var(--span)!important}
 #view-review .yb-deck:is(.yb-gfx,.yb-data) .yb-layout>:only-child{grid-column:1/-1!important}
 #view-review .yb-deck .yb-layout>.yb-col{--box-h:calc(var(--span)*2.085cqw)}
 #view-review .yb-deck:is(.yb-gfx,.yb-data) .yb-layout>.yb-box{min-height:calc(var(--span)*2.085cqw)}
 #view-review .yb-deck:is(.yb-gfx,.yb-data) .yb-col>.yb-box{min-height:var(--box-h)}
 #view-review .yb-gfx .yb-plots,#view-review .yb-deck .yb-pair:has(>.yb-leaders){grid-template-columns:repeat(2,minmax(0,1fr))}
}
@container(min-width:675px) and (max-width:1030px){
 #view-review .yb-deck .yb-cap{flex-wrap:wrap;gap:2px}
 #view-review .yb-deck .yb-grid :is(th,td){font-size:11px;padding:1px 3px}
 #view-review .yb-deck .yb-allteams .yb-grid :is(th,td){height:20px}
 #view-review .yb-deck .yb-lead .yb-track{flex:0 0 15%}
 #view-review .yb-deck .yb-lead{gap:4px;padding:1px 2px}
 #view-review .yb-deck .yb-row{gap:4px;min-height:19px}
 #view-review .yb-deck .yb-grid .yb-person{width:16px;height:16px}
 #view-review .yb-deck .yb-fees td:has(.yb-track){width:11%;min-width:2em}
 #view-review .yb-deck .yb-stats{gap:4px}
 #view-review .yb-deck .yb-stats>div{padding:3px 8px}
 #view-review .yb-deck .yb-ring{height:38px;width:38px}
 #view-review .yb-deck .yb-budget{padding:0}
 #view-review .yb-deck .yb-field>div>div{grid-template-columns:minmax(0,1fr)}
 #view-review .yb-data.yb-pg-players .yb-layout>.yb-col:nth-child(1){--span:7!important}
 #view-review .yb-data.yb-pg-players .yb-layout>.yb-col:nth-child(2){--span:5!important}
 #view-review .yb-deck .yb-line .yb-flow text{font-size:25px}
}
#view-review .yb-deck .yb-c-gaps:has(.yb-c-swap) .yb-cap{padding-right:137px;min-height:42px;flex-wrap:wrap}
#view-review .yb-deck .yb-c-gaps .yb-body{position:static}
#view-review .yb-deck .yb-c-gaps .yb-c-swap{top:6px}
#view-review .yb-deck .yb-line .yb-flow text{stroke-width:3}
@container(min-width:1031px) and (max-width:1440px){
 #view-review .yb-deck .yb-line .yb-flow text{font-size:21px}
}
/* Sharing is a fixed 1280×720 canvas even when the preview is scaled down. */
.yb-print .yb-share .yb-big{display:block;font-size:38px;line-height:1.22}
.yb-print .yb-share .yb-row>span:has(.yb-big){overflow:visible}
.yb-print .yb-share .yb-cap{min-height:30px;padding:4px 12px}
.yb-print .yb-share .yb-body{padding:7px 12px}
.yb-print .yb-share.yb-pg-table{--cell:22px}
.yb-print .yb-share.yb-pg-table .yb-row{min-height:21px}
.yb-print .yb-share.yb-pg-table .yb-body{padding:4px 12px;gap:2px}
.yb-print .yb-share.yb-pg-table .yb-grid :is(td,th){height:23px}
.yb-print .yb-share.yb-pg-table .yb-big{font-size:30px}
.yb-print .yb-share .yb-field .yb-person{height:43px;width:43px}
.yb-print .yb-share .yb-bib{font-size:13px;padding:.12em .18em;white-space:normal;overflow-wrap:anywhere;text-align:center}
.yb-print .yb-share .yb-field>div>div{max-width:24%;padding:1px;display:flex;align-items:center;flex-direction:column}
.yb-print .yb-share .yb-feature{flex:0 0 152px}
.yb-print .yb-share .yb-star{padding:0}
.yb-print .yb-share .yb-star .yb-person{height:46px;width:46px}
.yb-print .yb-share .yb-cup i{height:146px}
.yb-print .yb-share .yb-compact-cups .yb-cup{padding:4px 8px;gap:10px;flex:none;justify-content:flex-start}
.yb-print .yb-share .yb-compact-cups .yb-cup i{width:76px;height:76px}
.yb-print .yb-share .yb-compact-cups .yb-cup div>b{font-size:16px;line-height:1.2;margin-top:3px}
.yb-print .yb-share .yb-cabinet .yb-body{max-height:none}
.yb-print .yb-share.yb-pg-honours .yb-grid :is(td,th){height:23px}
.yb-print .ypf-post:before{font-size:23px;line-height:1}

#view-review .yb-head details{margin-inline-start:auto}
#view-review .yb-deck .yb-c-graph svg text{font-size:20px}
#view-review .yb-deck .yb-c-graph svg{max-height:250px}
#view-review .yb-deck .yb-c-graph .yb-body{justify-content:center}
@container(max-width:1120px){
 #view-review .yb-c .yb-layout>.yb-box:first-child:has(.yb-league){grid-column:1/-1!important}
 #view-review .yb-c .yb-grid :is(th,td){font-size:12px;padding:2px 4px}
 #view-review .yb-c .yb-c-graph .yb-body{padding:4px 7px}
 #view-review .yb-c .yb-c-graph svg text{font-size:23px}
}
/* Distribute real records throughout the available space, particularly short attendance series. */
#view-review .yb-crowd{display:flex;flex-flow:column;flex:1 1 auto;min-height:0}
#view-review .yb-crowd>div{flex:1 0 auto;padding:.2em .42em}
#view-review .yb-crowd>div:nth-child(odd),#view-review .yb-rival:nth-child(odd){background:#15293e;border-radius:5px}
#view-review .yb-crowd>div>i{background:linear-gradient(transparent calc(50% - 1px),#3c5b76 0 calc(50% + 1px),transparent 0)}
#view-review .yb-pressart{flex:1 0 auto;background-size:cover}
#view-review .yb-deck .yb-rival{padding:.14em .38em}
@media(min-height:851px){
 #view-review .yb-deck .yb-rival{min-height:2.55em}
 #view-review .yb-deck :is(.yb-rival,.yb-crowd) .yb-emblem{width:1.75em;height:1.75em}
 #view-review .yb-deck .yb-tied>div{padding:.8em}
 #view-review .yb-deck .yb-tied .yb-person{width:2.5em;height:2.5em}
 #view-review .yb-deck .yb-visit .yb-row{font-size:1.09em}
 #view-review .yb-deck .yb-opinion .yb-body{font-size:1.06em}
}

/* Legacy detail cards are reused inside the expandable review only. */
#view-review .gx7-today .gx7-club .gx7-pitch{width:43%;height:72%;right:2%;bottom:14%;transform:none}
#view-review .rvx-hero :is(p,span,em){color:#e0eaf5}
#view-review .rvx-k b.z0,#view-review .xb-ledger summary,#view-review .xb-ledger .ai-badge{opacity:1}
#view-review :is(.rc-mt.l .rc-mtr b,.i3-contest .out,.gr-sum .dn,.rvx-kv .dn,.gx7-down){color:#ffacaf!important}
#view-review .gx7-contracts .gx5-heatrow b{background:#192e44;color:#f4f8ff}
#view-review .rvx-lb .rvx-kv :is(.n,u){overflow:visible;white-space:normal;overflow-wrap:anywhere}

/* Detailed records share the available width. Long names wrap without hiding numbers. */
#view-review .rvx-rc table.rv-records{display:table;width:100%;min-width:0;table-layout:auto;border-collapse:collapse;font:inherit;overflow:visible;border-spacing:0}
#view-review .rv-records :is(.rc-lr,.rc-tr){display:table-row;font-size:clamp(12px,.82vw,15px);line-height:1.32}
#view-review .rv-records :is(th,td){padding:4px 3px;background:transparent;color:inherit;font:inherit;text-align:center;vertical-align:middle;white-space:normal;overflow:visible;word-break:keep-all}
#view-review .rv-records th{padding-block:7px;font-weight:700;color:#cedbef;cursor:pointer}
#view-review .rv-records .n,#view-review .rv-records th:nth-child(2){text-align:left;overflow-wrap:anywhere;word-break:normal}
#view-review .rv-records .rv-record-player{display:flex;gap:.45em;align-items:center}
#view-review .rv-records .rv-record-player b{min-width:0;overflow-wrap:anywhere}
#view-review .rv-records .yb-person{width:1.5em;height:1.5em}
#view-review .rv-records .yb-person .rc-face{width:100%;height:100%;border:0}
#view-review .rv-records .rc-tr td:last-child{min-width:48px}
#view-review .rv-records .rc-pos{min-width:4em;font-size:12px}
#view-review .rv-records .rc-pos.gX{background:#34445a}
#view-review .rv-records td.rc-hi{color:#ffcf75;font-weight:700}
#view-review .rv-records .rc-lr.me{background:#234264;color:#fff;font-weight:800}
#view-review .rv-records .rc-lr.me td{color:inherit}
#view-review .rvx-rc .rc-pl .n{overflow:visible;white-space:normal;overflow-wrap:anywhere}
#view-review .bk-nav button:disabled{opacity:1;color:#c5d3e7;background:#162333;cursor:not-allowed}
#view-review .xb-ledger{overflow-x:auto;scrollbar-width:thin}
#view-review .xb-ledger .xb-tag{font-size:11px;color:#f5f9ff;background:#234261}
#view-review .xb-ledger .ai-badge{background:#25405c;color:#f5f9ff}
@media(max-width:1149px){
 #view-review .xb-ledger .xb-t{width:100%;min-width:0;table-layout:auto}
 #view-review .xb-ledger .xb-t :is(th,td){padding-inline:3px;width:auto;min-width:0;font-size:12px;overflow-wrap:anywhere;white-space:normal}
}

#view-review .yb-crowd-labels{display:grid;grid-template-columns:minmax(9em,1fr) 4em 2.5fr 5em 5em;text-align:right;gap:.6em;align-items:center;padding:.18em .42em;color:#c2d6ec;border-bottom:1px solid #385671}
#view-review .yb-crowd-labels>span:first-child{text-align:left}
#view-review .yb-crowd-labels>span:nth-child(3){text-align:center}
.yb-print .yb-share .yb-net{display:flex;align-items:center;justify-content:space-between;gap:3px 8px;flex-wrap:wrap;padding:5px 8px;border-top:1px solid #617991;font-size:14px}
.yb-print .yb-share .yb-net small{text-align:right;flex-basis:100%}

.yb-print .ypf-pair .yb-person{width:1.24em;height:1.24em;margin-right:.25em}
#view-review .yb-wage-person{display:flex;align-items:center;gap:.4em}
#view-review .yb-wage-person .yb-who{white-space:normal;overflow-wrap:anywhere}

@media(max-width:1149px){
 #main>#rsubs:not([hidden]){gap:2px}
 #main>#rsubs .sub[data-chapter]{flex:1 1 0;min-width:0;padding:7px 1px;gap:3px;font-size:clamp(11px,1.3vw,13px)}
 #main>#rsubs .sub[data-chapter] i{font-size:11px}
 #view-review .yb-head>.yb-title{flex:1 0 calc(100% - 165px)}
}
@media(max-width:920px){
 html.ypt200 body #pxStage[data-format=review]{grid-template-columns:1fr!important}
 html.ypt200 body[data-px-page^="rv-"] #ptReport{gap:2px;padding-inline:5px}
 html.ypt200 body[data-px-page^="rv-"] #ptReport button{padding-inline:4px!important;font-size:12px!important;flex:auto}
}
@container(min-width:675px) and (max-width:810px){
 #view-review .yb-data.yb-pg-players .yb-layout>.yb-col:nth-child(n){--span:6!important}
 #view-review .yb-c .yb-layout>.yb-box{min-height:25cqw}
}
#view-review .gr-a span>b>u{color:#95f4da}
#view-review .xb-ledger .xb-t .xb-dt{white-space:nowrap;padding-inline:2px}
#view-review .xb-ledger .xb-t th:first-child{width:7em}
#view-review .xb-ledger .xb-pl>span{white-space:normal;overflow:visible;line-height:1.45;overflow-wrap:anywhere}

#view-review .yb-deck .yb-c-gap{grid-template-columns:minmax(7.6em,1.3fr) minmax(40px,2fr) 56px}
#view-review .yb-c-gap>span{white-space:normal;overflow-wrap:anywhere;overflow:visible}
#view-review .yb-c .yb-c-badges{min-height:calc(var(--span)*2.085cqw)}
#view-review .yb-deck .yb-tied,#view-review .yb-deck .yb-budget{flex:1 0 auto}
#view-review .yb-deck .yb-tied .yb-person{width:clamp(28px,3.8vh,55px);height:clamp(28px,3.8vh,55px)}

/* Keep the ledger balance visible above the two change lists. */
#view-review .yb-pg-market .yb-layout:has(>.yb-net){grid-template-rows:max-content auto}
#view-review .yb-pg-market .yb-net{grid-row:1}
#view-review .yb-gfx.yb-pg-market .yb-layout>.yb-col:has(>.yb-box:nth-child(2)){display:grid;grid-template-rows:repeat(2,1fr)}
#view-review .yb-gfx.yb-pg-market .yb-scroll:has(.yb-fees){flex:1 1 auto}
#view-review .yb-gfx.yb-pg-market .yb-fees{height:100%}
#view-review .yb-gfx.yb-pg-market .yb-body>:is(.yb-budget,.yb-row){max-width:none}
@media(min-width:1500px) and (min-height:851px){
 #view-review .yb-gfx.yb-pg-market .yb-fees :is(td,th){font-size:clamp(14px,.8vw,17px)}
 #view-review .yb-gfx.yb-pg-market .yb-fees .yb-person{width:1.7em;height:1.7em}
 #view-review .yb-gfx.yb-pg-market .yb-budget{gap:1em}
 #view-review .yb-gfx.yb-pg-market .yb-budget .yb-ring{width:clamp(74px,8.4vh,118px)}
}


`;
  RC_CSS += `
/* Seven chapter reader. All selectors leave the live dashboard untouched. */
body.da-open {
 --da-bg:#101216;--da-card:#1b1e24;--da-edge:#353a42;--da-text:#f6f5f0;--da-dim:#bdc4cd;
 --da-gold:#ffd16f;--da-win:#7dd8c0;--da-loss:#f19586;
 --da-tint:color-mix(in srgb,var(--da-gold) 15%,var(--da-card));
 --da-soft:color-mix(in srgb,var(--da-text) 6%,var(--da-card));--da-gap:12px;
 --da-size:14px;--da-row:31px;
}
html:is([data-uiskin]:not([data-uiskin="claude-classic"]),[data-theme]) body.da-open{
 --da-bg:var(--bg,#16181e);--da-card:var(--panel,#20232a);--da-text:var(--ink,#f4f6fc);
 --da-dim:color-mix(in srgb,var(--da-text) 76%,var(--da-card));--da-edge:color-mix(in srgb,var(--da-text) 22%,var(--da-card));
 --da-gold:var(--acc,#ffcc67);--da-win:var(--win,#70d3ba);--da-loss:var(--loss,#f59685);
}
html[data-theme=light] body.da-open{--da-bg:#edeff3;--da-card:#fff;--da-text:#192338;--da-gold:#805213;--da-win:#06644e;--da-loss:#9d3529}
body.da-open .content>.foot,body.da-open #v6sidec,body.da-open .v6sidec,body.da-open #toasts,body.da-open .co-toast,body.da-open .tf-pill{display:none!important}
body.da-open #main{min-width:0;max-width:none!important;background:var(--da-bg);padding-bottom:0!important}
#view-review>nav:has([data-rvpage=ask]){height:auto;min-height:72px;flex-wrap:wrap;padding-block:8px;row-gap:5px}
#view-review>nav:has([data-rvpage=ask]) .ch{min-width:0;flex-wrap:wrap}
#view-review>nav:has([data-rvpage=ask]) .ch button{font-size:clamp(14px,1vw,17px);padding-inline:clamp(6px,.55vw,11px)}
@media(max-width:1640px){
 #view-review>nav:has([data-rvpage=ask]){display:flex}
 #view-review>nav:has([data-rvpage=ask]) .ch{order:3;width:100%;justify-content:center}
 #view-review>nav:has([data-rvpage=ask]) .da-tools{margin-left:auto}
}
body.da-open #rsubs [data-rv] span{white-space:nowrap!important;overflow:visible;line-height:1.3}
body.da-open #rsubs .sub[data-chapter].on{color:var(--da-gold)!important;background:var(--da-tint)!important}
body.da-open #rsubs .sub:is(:not([data-chapter]),[hidden]){display:none!important}
body.da-open #view-review{margin:0!important;max-width:none!important;width:100%;font-size:var(--da-size);color:var(--da-text);min-width:0}
body.da-open #view-review.da-focus.on{display:flex!important;flex-direction:column;height:var(--da-height,calc(100dvh - 134px));min-height:520px;gap:0}
#view-review .da-tools,#view-review .da-foot,#view-review .da-heading{display:flex;align-items:center;gap:9px;min-width:0}
#view-review .da-tools{min-height:48px;position:relative;z-index:15;flex:none}
#view-review .da-heading{flex:1;gap:16px;white-space:nowrap}
#view-review .da-heading strong{font-size:1.52em;font-weight:850}
#view-review .da-summary{font-size:1.08em;border-left:1px solid var(--da-edge);padding-left:16px;color:var(--da-gold);overflow:hidden;text-overflow:ellipsis}
#view-review .da-summary:empty{display:none}
#view-review .da-summary.da-conclusion{font-size:max(18px,1.18em);line-height:1.35;font-weight:800;color:var(--da-text);white-space:normal;word-break:keep-all;overflow-wrap:anywhere}
#view-review .da-heading small{margin-left:auto;color:var(--da-dim);font-size:1em}
#view-review .da-tools :is(summary,button,select),#view-review .da-foot button,#view-review .da-book button{
 background:var(--da-soft);color:var(--da-text);font-size:inherit;cursor:pointer;display:inline-flex;align-items:center;
 padding:5px 12px;line-height:1.32;min-height:29px;border:1px solid var(--da-edge);border-radius:6px;white-space:nowrap;font-weight:650;box-shadow:none}
#view-review .da-tools summary{list-style:none;user-select:none}
@media(max-width:1700px){#view-review .da-sx{display:none}}#view-review :is(.ss-air,.ss-studio,.ss-tile) .da-sx{display:none}@media(min-width:2000px) and (max-width:2500px){#view-review#view-review :is(.dh-table,.dh-market) .dh-t h2{font-size:1.4vw}}@media(max-width:1980px){#view-review .kn-nav .da-sx{display:none}}
#view-review .da-tools select{display:block;max-width:170px}
#view-review .da-tools details{position:relative;flex:none}
#view-review .da-tools details:not([open])>div{display:none}
#view-review .da-extra summary{font-weight:900;letter-spacing:1px}
#view-review .da-share summary{background:var(--da-gold);color:var(--da-bg);font-weight:800}
#view-review .da-tools details>div{position:absolute;right:0;top:calc(100% + 6px);padding:6px;min-width:195px;border:1px solid var(--da-edge);border-radius:9px;background:var(--da-card);box-shadow:0 12px 28px #0006}
#view-review .da-tools details button{width:100%;background:none;border:none;padding:10px 14px}
#view-review .da-tools button:is([aria-pressed=true],:hover),#view-review .da-book button:hover,#view-review .da-foot button:hover{color:var(--da-gold);background:var(--da-tint)}
#view-review .da-foot{min-height:38px;flex:none;color:var(--da-dim);justify-content:flex-end}
#view-review .da-foot span{margin-right:auto}
#view-review .da-foot button{padding:3px 12px;min-height:26px}
#view-review .da-foot b{font-variant-numeric:tabular-nums}
@media(min-width:1400px) and (min-height:800px){
 body.da-open:not(.v6mini) .layout{grid-template-columns:202px minmax(0,1fr)!important}
 body.da-open:not(.v6mini) aside.side{width:202px!important;height:auto!important;align-self:stretch}
 body.da-open aside.side #rsubs .sub[data-chapter]{min-height:43px;padding:8px;gap:8px;font-size:16px;white-space:nowrap;display:flex;align-items:center}
 body.da-open #rsubs .sub kbd{display:none}
 /* Twelve chapters fit above the review even when a phone narrows the middle. */
 body.da-open #main>#rsubs:not([hidden]){gap:4px}
 body.da-open #main>#rsubs .sub[data-chapter]{gap:5px;padding-inline:3px}
}
@media(min-width:1400px) and (min-height:800px) and (max-height:1040px){
 body.da-open aside.side #rsubs .sub[data-chapter]{min-height:35px;padding-block:5px}
}
@media(min-width:1051px) and (max-height:899px){
 /* Keep the guide and save button with the season graphic in short windows. */
 #view-review .sp-book{margin-block:8px 18px}
 #view-review .sp-main{padding-block:14px}
 #view-review .sp-main .sp-fan{max-width:clamp(330px,calc(100dvh - 410px),490px)}
 #view-review .sp-main .sp-heading{margin-block:4px 10px}
 #view-review .sp-main .sp-pair{padding-block:6px}
 #view-review .sp-main :is(.sp-led,.sp-actions){margin-top:10px}
}
@media(min-width:1780px) and (min-height:1050px){
 body.da-open{--da-gap:17px;--da-size:17px;--da-row:33px}
 #view-review .da-tools{min-height:70px;gap:12px}
 #view-review .da-heading strong{font-size:1.72em}
 #view-review .da-summary{font-size:1.19em}
 #view-review .da-foot{min-height:50px}
}
@media(max-width:1399px),(max-height:799px){
 body.v6.da-open .layout>#main{padding:2px 14px 0!important;margin:0!important;width:100%!important}
 body.da-open #main>#rsubs .sub[data-chapter]{font-size:14px!important;flex:1 1 0!important;justify-content:center!important;min-height:30px}
 body.da-open #main>#rsubs .sub[data-chapter] i{font-size:14px}
 body.da-open #main>#rsubs:not([hidden]){padding:2px 0;gap:2px 5px;margin-bottom:0;display:grid;grid-template-columns:repeat(6,minmax(0,1fr))}
 body.da-open #main>#rsubs .sub[data-chapter]{min-width:max-content}
 body.da-open #v6bar{margin-bottom:1px!important}
}
@media(max-width:1050px){
 #view-review .da-heading small{display:none}
 #view-review .da-summary{font-size:14px}
 body.da-open #view-review.da-focus.on{height:auto}
 #view-review .da-tools{flex-wrap:wrap;padding:6px 0}
 #view-review .da-heading{flex-basis:100%}
}

body.da-open #main{padding-block:3px 0!important;margin-bottom:0!important;min-height:0}
body.da-open .layout{min-height:calc(100vh - var(--toph,76px) - 12px)!important}
body.da-open:not(.da-news) #view-review.da-focus{overflow:visible}

body.da-open #rsubs .sub[data-chapter] i{color:var(--da-gold)}
body.da-open #rsubs .sub[data-chapter]{font-size:var(--da-size)!important}
@media(max-width:1399px),(max-height:799px){
 body.v6.da-open #main{padding:2px 16px 0!important}
 body.da-open #view-review .da-tools{min-height:44px}
 body.da-open #view-review .da-foot{min-height:34px}
}
#view-review .da-notes{font-size:var(--da-size);margin-block:10px}
#view-review .da-notes .card{font-size:inherit}
#view-review .da-notes .rvx-card h3{display:flex;align-items:center;justify-content:space-between}
#view-review .da-foot [data-da-detail],#view-review .da-foot [data-yb-time]{margin-right:14px;color:var(--da-gold);border-color:var(--da-edge)}

body.da-open .content::after{display:none!important}
#view-review .da-book .da-foundation .da-in{padding-bottom:7px}
#view-review .da-book.da-wait .da-box>.da-in{content-visibility:hidden}
#view-review .da-book{display:flex;flex:1;flex-direction:column;gap:var(--da-gap);min-height:0;font-size:var(--da-size);font-variant-numeric:tabular-nums}
#view-review .da-book *{box-sizing:border-box}
#view-review .da-medals{flex:none;line-height:1.5;overflow-wrap:anywhere;font-weight:650}
#view-review .da-medals b{color:var(--da-gold)}
#view-review .da-hero{contain:layout style paint;--club:#8a2f3a;--da-gold:#ffd16f;--da-win:#7dd8c0;--da-loss:#f19586;position:relative;flex:none;display:grid;grid-template-columns:auto minmax(0,.9fr) minmax(0,1.6fr);grid-template-rows:minmax(0,1fr) auto auto;gap:0 26px;align-items:center;height:clamp(128px,calc(30vh - 160px),300px);padding:10px 22px 0 24px;border-radius:10px;overflow:hidden;color:#fff;border:1px solid color-mix(in srgb,var(--club) 60%,#fff 14%);background:color-mix(in srgb,var(--club) 34%,#0f1114)}#view-review .da-hero em{font-style:normal;color:var(--da-gold)}#view-review .dh-big1.f-champ{background:radial-gradient(60% 150% at 56% 50%,#8a6a1c,transparent 72%),color-mix(in srgb,var(--club) 34%,#0f1114);border-color:#b8923a}#view-review .dh-big1.f-up{background:linear-gradient(100deg,color-mix(in srgb,var(--club) 34%,#0f1114) 45%,#1c5a48)}#view-review .dh-big1.f-down{background:linear-gradient(100deg,#24262b,#3a2b2d);border-color:#6a4a4c}#view-review .dh-big1.f-down .dh-t em{color:var(--da-loss)}#view-review .dh-big1[data-mga]{background:linear-gradient(90deg,#0b0c0fd9 0 22%,#0b0c0f73 48%,#0b0c0f66 72%,#0b0c0fa6),var(--mgf,none) 60% 52%/cover,#15161a}#view-review .f-champ[data-mga]{--mgf:var(--mga-fate-champ)}#view-review .f-up[data-mga]{--mgf:var(--mga-fate-up)}#view-review .f-down[data-mga]{--mgf:var(--mga-fate-down)}#view-review .dh-cup{flex:none;height:94%;width:auto;object-fit:contain;filter:drop-shadow(0 8px 14px #0009)}#view-review .dh-crest{display:inline-flex;flex:none;align-items:center;justify-content:center;width:2.1em;height:2.1em;border-radius:50%;background:rgba(0,0,0,.28)}#view-review .dh-crest img{width:100%;height:100%;object-fit:contain}#view-review .dh-crest.big{width:auto;height:74%;aspect-ratio:1;border-radius:0;background:none;filter:drop-shadow(0 6px 14px rgba(0,0,0,.5))}#view-review .dh-crest.lg{width:3.3em;height:3.3em}#view-review .dh-t{min-width:0;min-height:0;align-self:stretch;display:flex;flex-direction:column;justify-content:safe center;align-items:flex-start;overflow:hidden}#view-review .dh-t>span{display:inline-block;background:var(--da-gold);color:#1b1404;font-weight:800;font-size:.82em;padding:2px 12px;transform:skewX(-10deg);white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}#view-review .dh-t h2{margin:.3em 0 .2em;font-size:clamp(1.25em,2.05vw,2.7em);line-height:1.18;font-weight:900;color:#fff;text-wrap:balance}#view-review .dh-t p{margin:0;color:rgba(255,255,255,.78);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#view-review .dh-art{display:flex;align-items:center;justify-content:flex-end;gap:clamp(10px,1.4vw,30px);min-width:0;height:100%;position:relative}#view-review .dh-k{grid-column:1/-1;display:flex;gap:0;margin:0 -22px 0 -24px;padding:6px 24px;background:rgba(0,0,0,.42);border-top:1px solid rgba(255,255,255,.12)}#view-review .dh-k>div{flex:1 1 auto;min-width:0;display:flex;flex-wrap:wrap;height:1.95em;align-items:baseline;gap:1em .5em;padding:0 12px;border-left:1px solid rgba(255,255,255,.14);white-space:nowrap;overflow:hidden}#view-review .dh-k>div:first-child{border-left:0;padding-left:0}#view-review .dh-k span,#view-review .dh-k small{color:rgba(255,255,255,.82);font-size:.94em;overflow:hidden;text-overflow:ellipsis}#view-review .dh-k b{font-size:1.3em;font-weight:850}#view-review .dh-k i{font-style:normal;font-weight:700;margin-left:-.35em}#view-review .dh-big{flex:none;text-align:left}#view-review .dh-big>span{display:block;color:rgba(255,255,255,.75);font-size:.9em}#view-review .dh-big>div{display:flex;align-items:baseline;line-height:1}#view-review .dh-big b{font-size:clamp(2em,3.6vw,4.6em);font-weight:900}#view-review .dh-big i{font-style:normal;font-weight:800;font-size:1.3em}#view-review .dh-big u{display:block;text-decoration:none;font-weight:700;font-size:.9em;color:rgba(255,255,255,.8);margin-top:.3em}#view-review .dh-big u.up{color:var(--da-win)}#view-review .dh-big u.dn{color:var(--da-loss)}#view-review .dh-face{position:relative;display:inline-block;flex:none;width:2.6em;height:2.6em;border-radius:50%;overflow:hidden;background:linear-gradient(160deg,color-mix(in srgb,var(--club) 70%,#fff 10%),#15161a);border:2px solid var(--da-gold)}#view-review .dh-face img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 18%}#view-review .dh-face.xl{width:auto;height:min(78%,11.5em);aspect-ratio:.82;border-radius:10px 10px 0 0;border-width:0 0 3px;align-self:flex-end;background:linear-gradient(180deg,transparent,rgba(0,0,0,.45))}#view-review .dh-star,#view-review .dh-pod,#view-review .dh-sign{display:flex;align-items:flex-end;gap:10px;height:100%;min-width:0;flex:0 1 auto}#view-review .dh-star>div,#view-review .dh-pod>div,#view-review .dh-sign>div{display:flex;flex-direction:column;gap:1px;padding-bottom:12px;min-width:0}#view-review .dh-star span,#view-review .dh-pod span{color:var(--da-gold);font-weight:750;font-size:.86em;white-space:nowrap}#view-review .dh-star b,#view-review .dh-pod>div>b,#view-review .dh-sign b{font-size:1.15em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#view-review .dh-star small,#view-review .dh-pod small,#view-review .dh-sign small{color:rgba(255,255,255,.75);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#view-review .dh-players .dh-pod>div{padding:0;line-height:1.15}#view-review .dh-pod>div>div{display:flex;align-items:baseline;line-height:1.05}#view-review .dh-pod>div>div b{font-size:1.65em;font-weight:900}#view-review .dh-pod>div>div i{font-style:normal;font-weight:800}@media(max-width:1440px){#view-review .dh-honours .dh-path{display:none}#view-review .da-hero.dh-honours{grid-template-columns:auto minmax(0,.45fr) minmax(0,1.6fr);column-gap:16px}}#view-review .dh-pod[data-pid],#view-review .dh-out [data-pid]{cursor:pointer}#view-review .dh-row{position:absolute;left:0;right:0;bottom:6px;display:none;gap:2px;padding:4px 6px;border-radius:6px;background:rgba(0,0,0,.4)}#view-review .dh-row>span{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:1px;font-size:.72em}#view-review .dh-row .dh-crest{width:1.9em;height:1.9em}#view-review .dh-row b{width:100%;text-align:center;border-radius:2px;background:rgba(255,255,255,.1)}#view-review .dh-row .me b{background:var(--da-gold);color:#1b1404}#view-review .dh-row .me .dh-crest{outline:2px solid var(--da-gold)}#view-review .dh-bump{position:relative;flex:1;height:78%;min-width:0}#view-review .dh-bump svg{position:absolute;inset:0;width:100%;height:100%;border-radius:6px;background:rgba(0,0,0,.3)}#view-review .dh-bump rect{fill:transparent}#view-review .dh-bump .z-champion,#view-review .dh-bump .z-up{fill:rgba(125,216,192,.16)}#view-review .dh-bump .z-playoff{fill:rgba(255,209,111,.11)}#view-review .dh-bump .z-down,#view-review .dh-bump .z-relegation{fill:rgba(241,149,134,.16)}#view-review .dh-bump polyline{fill:none;stroke:var(--da-gold);stroke-width:4;vector-effect:non-scaling-stroke;stroke-linejoin:round}#view-review .dh-dot{position:absolute;transform:translate(-50%,-50%);width:13px;height:13px;border-radius:50%;background:#fff;border:3px solid var(--da-gold)}#view-review .dh-dot b,#view-review .dh-dot small{position:absolute;left:50%;transform:translateX(-50%);white-space:nowrap}#view-review .dh-dot b{bottom:130%;font-size:1.05em}#view-review .dh-dot small{top:130%;color:rgba(255,255,255,.74);font-size:.86em}#view-review .dh-dot.lo b{top:130%;bottom:auto}#view-review .dh-dot.lo small{top:auto;bottom:130%}#view-review .dh-dot.now{background:var(--da-gold);border-color:#fff;width:17px;height:17px}#view-review .dh-dot.now b{left:auto;right:150%;bottom:auto;top:-.5em;transform:none;font-size:1.3em;color:var(--da-gold)}#view-review .dh-dot.now small{display:none}#view-review .dh-bump label{position:absolute;bottom:-1.5em;color:rgba(255,255,255,.65);font-size:.8em}#view-review .dh-bump label:last-of-type{right:0}#view-review .dh-sign{position:relative;flex:1 1 0;max-width:15em}#view-review .dh-sign .dh-crest{position:absolute;left:0;top:14%;width:1.8em;height:1.8em}#view-review .dh-sign strong{color:var(--da-gold);font-size:1.35em;font-weight:900;white-space:nowrap}#view-review .dh-flow{position:absolute;left:0;right:0;bottom:0;display:none;align-items:center;gap:12px;padding:4px 10px;background:rgba(0,0,0,.4);border-radius:6px 6px 0 0}#view-review .dh-flow>div{display:flex;gap:.5em;align-items:baseline;white-space:nowrap}#view-review .dh-flow span{color:rgba(255,255,255,.7);font-size:.86em}#view-review .dh-flow p{flex:1;display:flex;height:10px;margin:0;border-radius:9px;overflow:hidden}#view-review .dh-flow p i{background:var(--da-loss)}#view-review .dh-flow p u{background:var(--da-win)}#view-review .dh-medals{display:flex;gap:clamp(10px,1.6vw,34px);align-items:center}#view-review .dh-medals>div{display:grid;grid-template-columns:auto auto;justify-content:center;justify-items:center;align-items:baseline;gap:2px 1px;line-height:1.1}#view-review .dh-medals>div>i:first-child,#view-review .dh-medals>div>span{grid-column:1/-1}#view-review .dh-medals i:first-child{width:clamp(34px,4.2vw,84px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 34% 30%,#fff7c4,#e0a431 55%,#8a5a12);box-shadow:inset 0 0 0 5px rgba(255,255,255,.22),0 6px 14px rgba(0,0,0,.45)}#view-review .dh-medals .silver i:first-child{background:radial-gradient(circle at 34% 30%,#fff,#b9c0c9 55%,#5f6772)}#view-review .dh-medals .bronze i:first-child{background:radial-gradient(circle at 34% 30%,#ffd9b8,#c0763f 55%,#6a3a17)}#view-review .dh-medals b{font-size:1.9em;font-weight:900;justify-self:end}#view-review .dh-medals b+i{justify-self:start}#view-review .dh-medals i+b+i{font-style:normal;font-weight:700}#view-review .dh-medals>div>i:last-of-type:not(:first-child){font-style:normal}#view-review .dh-medals span{color:rgba(255,255,255,.75);font-size:.86em}#view-review .dh-stand{display:flex;align-items:center;gap:10px;height:100%;flex:none}#view-review .dh-stand svg{height:86%;aspect-ratio:2}#view-review .dh-stand path{fill:none;stroke:rgba(255,255,255,.16);stroke-width:17;stroke-linecap:round}#view-review .dh-stand path.on{stroke:var(--da-gold)}#view-review .dh-stand rect{fill:#2f7d4f}#view-review .dh-stand>div{display:grid;grid-template-columns:auto 1fr;align-items:baseline;line-height:1.1}#view-review .dh-stand>div>span,#view-review .dh-stand>div>small{grid-column:1/-1}#view-review .dh-stand>div>b{font-size:clamp(1.8em,3vw,3.8em);font-weight:900}#view-review .dh-stand>div>i{font-style:normal;font-weight:800}#view-review .dh-stand span,#view-review .dh-stand small{color:rgba(255,255,255,.75);font-size:.86em;white-space:nowrap}#view-review .dh-paper{flex:0 1 19em;min-width:0;max-height:82%;overflow:hidden;padding:10px 14px;background:#f1e9d6;color:#1d1a14;border-radius:3px;transform:rotate(-2deg);box-shadow:0 8px 18px rgba(0,0,0,.5);font-family:Georgia,"Noto Serif KR",serif}#view-review .dh-paper span{display:block;text-align:center;font-weight:900;letter-spacing:.14em;border-bottom:2px solid #1d1a14;padding-bottom:3px;font-size:.82em}#view-review .dh-paper h3{margin:.35em 0 .2em;font-size:1.3em;line-height:1.22;color:#1d1a14}#view-review .dh-paper p{margin:0;font-size:.86em;color:#4a4436}#view-review .dh-road{display:flex;align-items:flex-start;flex:1;min-width:0;position:relative}#view-review .dh-road::before{content:"";position:absolute;left:6%;right:6%;top:1.65em;border-top:3px dashed rgba(255,255,255,.3)}#view-review .dh-road>span{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;text-align:center}#view-review .dh-road>span:first-child .dh-crest{outline:3px solid var(--da-gold);outline-offset:2px}#view-review .dh-road b,#view-review .dh-road small{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#view-review .dh-road small{color:rgba(255,255,255,.72);font-size:.84em}#view-review .dh-out{flex:none;display:flex;flex-direction:column;gap:6px;padding:8px 12px;border-radius:8px;background:rgba(0,0,0,.38)}#view-review .dh-out>span{color:var(--da-gold);font-weight:750;font-size:.86em}#view-review .dh-out>div{display:flex;gap:8px}#view-review .dh-out>div>span{display:flex;flex-direction:column;align-items:center;gap:2px;font-size:.78em;max-width:4.4em}#view-review .dh-out small{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#view-review .dh-path{display:flex;align-items:flex-end;gap:6px;height:84%;flex:0 1 auto;min-width:0}#view-review .dh-path>span{display:flex;flex-direction:column;justify-content:flex-start;gap:1px;width:8.2em;min-width:0;height:calc(70% + var(--s)*10%);padding:7px 10px;border-radius:6px 6px 0 0;background:rgba(0,0,0,.36);border-top:3px solid rgba(255,255,255,.35);white-space:nowrap;overflow:hidden}#view-review .dh-path>span.gold{border-top-color:var(--da-gold)}#view-review .dh-path>span.now{background:var(--da-gold);color:#1b1404;border-top-color:#fff}#view-review .dh-path b{font-size:1.7em;font-weight:900;line-height:1.1}#view-review .dh-path small{font-size:.8em;opacity:.8;overflow:hidden;text-overflow:ellipsis}#view-review .dh-path i{font-style:normal;font-weight:750;font-size:.8em;color:var(--da-gold)}#view-review .dh-path .now i{color:#1b1404}#view-review .dh-m{grid-column:1/-1;display:none;gap:6px;margin:0 -10px 6px -12px;overflow:hidden;height:3.3em}#view-review .dh-c{position:relative;flex:1 1 0;min-width:0;display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto;column-gap:7px;align-items:center;padding:3px 9px 4px;border-radius:6px;background:rgba(0,0,0,.34);border:1px solid rgba(255,255,255,.1);white-space:nowrap;overflow:hidden}#view-review .dh-c>.dh-crest,#view-review .dh-c>.dh-face{grid-row:1/3;width:2em;height:2em;border-width:1px}#view-review .dh-c>small{grid-column:2;color:rgba(255,255,255,.8);font-size:.86em;overflow:hidden;text-overflow:ellipsis}#view-review .dh-c>b{grid-column:2;font-size:1.08em;overflow:hidden;text-overflow:ellipsis}#view-review .dh-c:not(.pic)>*{grid-column:1/-1}#view-review .dh-c:not(.pic)>.dh-crest,#view-review .dh-c:not(.pic)>.dh-face{display:none}#view-review .dh-c>i{position:absolute;left:0;right:0;bottom:0;height:3px;background:rgba(255,255,255,.12)}#view-review .dh-c>i u{display:block;height:100%;background:var(--da-gold)}#view-review .dh-c.me{background:var(--da-gold);color:#1b1404}#view-review .dh-c.me :is(small,b){color:#1b1404}#view-review .dh-c.me>i u{background:#1b1404}#view-review .dh-c q{quotes:none;display:inline-block;width:1.5em;margin-right:2px;text-align:center;border-radius:3px;font-weight:800;font-size:.86em;grid-column:auto;background:rgba(255,255,255,.2)}#view-review .dh-c q.w{background:var(--da-win);color:#06231b}#view-review .dh-c q.l{background:var(--da-loss);color:#2a0b07}#view-review .dh-c.form{display:flex;flex-wrap:wrap;align-content:center;gap:0;flex:0 0 auto}#view-review .dh-c.form small{width:100%}@media(min-height:1200px){#view-review .dh-m{display:flex}#view-review .dh-table h2 br,#view-review .dh-bump label{display:none}#view-review .dh-bump{height:64%}#view-review .dh-table .dh-c>small{font-size:.8em}#view-review .da-hero{height:clamp(128px,calc(30vh - 147px),275px);padding-top:8px}#view-review .dh-home .dh-art{padding-bottom:3.3em}#view-review .dh-home .dh-big>span,#view-review .dh-home .dh-star>div>span{display:none}#view-review .dh-big b{font-size:clamp(2em,3vw,3.7em)}#view-review .dh-medals i:first-child{width:clamp(34px,3.2vw,62px)}#view-review .dh-path{height:96%}#view-review .dh-home .dh-face.xl{height:5em;align-self:center;border-radius:8px}#view-review .dh-home .dh-star{align-items:center}#view-review .dh-t p{display:none}#view-review .dh-t h2{font-size:clamp(1.25em,1.75vw,2.3em)}}@media(min-height:1100px){#view-review .dh-home .dh-art{padding-bottom:4.4em}#view-review .dh-row{display:flex}#view-review .dh-market .dh-art{padding-bottom:2.4em}#view-review .dh-flow{display:flex}}@media(max-height:1199px),(max-width:1340px){#view-review .dh-k small{display:none}#view-review .dh-art{overflow:hidden}#view-review .dh-big u,#view-review .dh-big>span,#view-review .dh-road small,#view-review .dh-bump label{display:none}#view-review .dh-bump{height:62%}#view-review .dh-pod>div>div b{font-size:1.5em}#view-review .dh-big b{font-size:clamp(1.8em,2.6vw,2.6em)}#view-review .dh-medals i:first-child{width:30px}#view-review .dh-medals b{font-size:1.3em}#view-review .dh-stand svg{height:70%}#view-review .dh-road .dh-crest.lg{width:2.5em;height:2.5em}#view-review .dh-road::before{top:1.25em}#view-review .dh-paper p,#view-review .dh-t p,#view-review .dh-t>span,#view-review .dh-t h2 br,#view-review .dh-path small+b~small,#view-review .dh-medals span,#view-review .dh-stand small{display:none}#view-review .dh-t h2{margin:0;font-size:clamp(1.15em,1.7vw,1.7em);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}#view-review .dh-path>span{width:5.4em;padding:4px 8px}#view-review .dh-path b{font-size:1.25em}#view-review .dh-star,#view-review .dh-pod,#view-review .dh-sign{align-items:center}#view-review .dh-star>div,#view-review .dh-pod>div,#view-review .dh-sign>div{padding-bottom:0}#view-review .dh-face.xl{height:86%;align-self:center;border-radius:8px;border-width:0}#view-review .dh-sign .dh-crest{top:4%}#view-review .dh-sign:nth-of-type(n+4),#view-review .dh-pod.p2,#view-review .dh-out,#view-review .dh-path i{display:none}#view-review .da-hero{gap:0 16px;padding-top:8px}}@media(max-width:1340px){#view-review .dh-road>span:nth-child(n+5),#view-review .dh-sign:nth-of-type(n+3),#view-review .dh-star>div small{display:none}}@media(max-height:1369px){#view-review .dh-home .dh-art{padding-bottom:0}#view-review .dh-row{display:none}}@media(max-height:1299px){#view-review .dh-home .dh-t>span{display:none}}@media(min-height:1200px) and (max-height:1339px){#view-review .dh-t h2{margin:.12em 0 0;font-size:clamp(1.2em,1.65vw,2.2em);line-height:1.12}}
#view-review .da-hero.dh-in>.dh-crest{animation:dhPop .7s cubic-bezier(.2,.9,.25,1) both}#view-review .da-hero.dh-in .dh-t>*{animation:dhSide .6s cubic-bezier(.2,.9,.25,1) both}#view-review .da-hero.dh-in .dh-t h2{animation-delay:.1s}#view-review .da-hero.dh-in .dh-t p{animation-delay:.2s}#view-review .da-hero.dh-in .dh-art>*{animation:dhUp .6s cubic-bezier(.2,.9,.25,1) both}#view-review .da-hero.dh-in .dh-art>:nth-child(2){animation-delay:.12s}#view-review .da-hero.dh-in .dh-art>:nth-child(3){animation-delay:.24s}#view-review .da-hero.dh-in .dh-art>:nth-child(n+4){animation-delay:.36s}#view-review .da-hero.dh-in .dh-bump polyline{stroke-dasharray:1;stroke-dashoffset:1;animation:dhDraw 1.2s .2s ease-out forwards}@keyframes dhPop{from{opacity:0;transform:scale(1.6) rotate(-8deg)}}@keyframes dhSide{from{opacity:0;transform:translateX(-46px)}}@keyframes dhUp{from{opacity:0;transform:translateY(40px)}}@keyframes dhDraw{to{stroke-dashoffset:0}}#view-review .dp-pic{flex:none}#view-review .dp-ladder{position:relative;margin:4px 6px 0}#view-review .dp-ladder>i{position:absolute;left:0;right:0;bottom:1.5em;border-top:2px solid var(--da-edge)}#view-review .dp-ladder>span{background:none;position:absolute;bottom:calc(1.9em + var(--l)*2.5em);transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;width:2.3em}#view-review .dp-ladder>span img{width:2.1em;height:2.1em;object-fit:contain}#view-review .dp-ladder>span b{position:absolute;bottom:calc(-1.75em - var(--l)*3.125em);font-size:.8em;color:var(--da-dim);font-weight:650}#view-review .dp-ladder>span.me img{width:2.3em;height:2.3em;filter:drop-shadow(0 0 5px var(--da-gold))}#view-review .dp-ladder>span.me b{color:#1b1404;background:var(--da-gold);border-radius:3px;padding:0 4px;font-size:.9em;bottom:calc(-1.6em - var(--l)*2.778em);z-index:3}#view-review .dp-ladder>span.me{z-index:2}#view-review .dp-scatter{position:relative;height:13em;margin:4px 8px 6px 3.2em;border-left:1px solid var(--da-edge);border-bottom:1px solid var(--da-edge);background:linear-gradient(to top right,rgba(241,149,134,.07),transparent 45%,rgba(125,216,192,.07))}#view-review .dp-scatter>em{position:absolute;right:100%;top:0;margin-right:6px;font-style:normal;font-size:.8em;color:var(--da-dim);white-space:nowrap}#view-review .dp-scatter>em+em{top:auto;bottom:0}#view-review .dp-scatter>span{position:absolute;transform:translate(-50%,50%);width:2.1em;height:2.1em;border-radius:50%;background:var(--da-edge);border:2px solid rgba(255,255,255,.25)}#view-review .dp-scatter>span img{width:100%;height:100%;border-radius:50%;object-fit:cover;object-position:50% 15%}#view-review .dp-scatter>span.good{border-color:var(--da-gold);z-index:2;width:2.7em;height:2.7em}#view-review .dp-scatter>span.bad{border-color:var(--da-loss);z-index:2;width:2.7em;height:2.7em}#view-review .dp-scatter>span b{position:absolute;left:50%;top:100%;transform:translateX(-50%);font-size:.8em;white-space:nowrap}body.own-shell #view-review .dh-flow{background:rgba(0,0,0,.05)}body.own-shell #view-review .dh-flow :is(span,b){color:var(--ink)}#view-review .dh-dot.near small{display:none}#view-review .dh-dot.now.under b{top:125%;right:-1px}#view-review .dh-dot.now.over b{top:auto;bottom:125%;right:-1px}#view-review .dh-bump{margin-top:.7em}#view-review .dp-cols{display:grid;grid-template-columns:1.1fr 1fr;gap:18px;height:11.5em;padding:2px 6px}#view-review .dp-cols>div{display:flex;align-items:stretch;gap:4px;min-width:0}#view-review .dp-cols>div>div{position:relative;flex:1;min-width:0;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;justify-items:center}#view-review .dp-cols i{align-self:end;width:72%;border-radius:4px 4px 0 0;background:var(--da-win);opacity:.85}#view-review .dp-cols .soon i{background:var(--da-loss)}#view-review .dp-cols>div+div i{background:var(--da-gold)}#view-review .dp-cols b{font-size:1.1em}#view-review .dp-cols small{color:var(--da-dim);font-size:.82em;white-space:nowrap}#view-review .dp-cols span{position:absolute;bottom:1.7em;display:flex}#view-review .dp-cols span img{width:1.7em;height:1.7em;border-radius:50%;object-fit:cover;margin:0 -3px;border:1px solid #000}#view-review .dh-fade{-webkit-mask-image:linear-gradient(#000 calc(100% - 30px),transparent);mask-image:linear-gradient(#000 calc(100% - 30px),transparent)}#view-review .dp-bar{display:grid;grid-template-columns:minmax(0,13.6em) minmax(0,1fr) 4.2em;gap:8px;align-items:center;padding:3px 2px;white-space:nowrap}#view-review .dp-bar span{overflow:hidden;text-overflow:ellipsis}#view-review .dp-bar b{text-align:right}#view-review .dp-bar i{height:9px;border-radius:9px;background:var(--da-edge);overflow:hidden}#view-review .dp-bar u{display:block;height:100%;border-radius:9px;background:var(--da-gold)}#view-review .dp-bar.good u{background:var(--da-win)}#view-review .dp-bar.bad u{background:var(--da-loss)}#view-review .da-bottom.dp-4>.dp-pic{display:flex;flex-direction:column;min-height:0}#view-review .da-bottom.dp-4>.dp-pic+.dp-pic{display:none}@media(min-width:1900px){#view-review .da-bottom.dp-4{grid-template-columns:repeat(4,minmax(0,1fr))}}@media(max-width:1899px){#view-review .da-bottom.dp-4>.dp-pic{display:none}}#view-review .dp-gb{display:flex;gap:4px;height:9.5em;padding:0 2px}#view-review .dp-gb>span{flex:1;display:grid;grid-template-rows:1.2em 1fr 1fr 1.2em;justify-items:center;font-size:.86em;min-width:0}#view-review .dp-gb i{align-self:end;width:70%;background:var(--da-win);border-radius:3px 3px 0 0}#view-review .dp-gb u{align-self:start;width:70%;background:var(--da-loss);border-radius:0 0 3px 3px;opacity:.8}#view-review .dp-gb .l i{opacity:.45}#view-review .dp-gb .d i{background:var(--da-gold)}#view-review .dp-cmp{display:grid;grid-template-columns:minmax(0,1fr) 4.6em 1.6em 5.4em;gap:6px;align-items:center;padding:4px 2px;border-bottom:1px solid var(--da-edge);white-space:nowrap}#view-review .dp-cmp b{text-align:right}#view-review .dp-cmp em{font-style:normal;text-align:center;color:var(--da-dim)}#view-review .dp-cmp em.up{color:var(--da-win)}#view-review .dp-cmp em.dn{color:var(--da-loss)}#view-review .dp-f{width:2.2em;height:2.2em;border-radius:50%;object-fit:cover;object-position:50% 15%;background:var(--da-edge)}#view-review .dp-tops{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}#view-review .dp-tops>span{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:7px;align-items:center;padding:5px 7px;border-radius:6px;background:rgba(255,255,255,.04);border:1px solid var(--da-edge);white-space:nowrap;overflow:hidden}#view-review .dp-tops .dp-f{grid-row:1/4}#view-review .dp-tops small{color:var(--da-gold);font-size:.8em}#view-review .dp-tops b,#view-review .dp-tops em{overflow:hidden;text-overflow:ellipsis}#view-review .dp-tops em{font-style:normal;color:var(--da-dim);font-size:.84em}#view-review .dp-tops .me{border-color:var(--da-gold)}#view-review .dp-rings{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px 6px;padding:4px 0}#view-review .dp-rings>span{display:flex;flex-direction:column;align-items:center;gap:1px;white-space:nowrap}#view-review .dp-rings i{width:3.7em;aspect-ratio:1;border-radius:50%;display:grid;place-items:center;font-style:normal;background:radial-gradient(closest-side,var(--da-card) 72%,transparent 74%),conic-gradient(var(--da-gold) calc(var(--p)*1%),var(--da-edge) 0)}#view-review .dp-rings b{font-size:1.15em}#view-review .dp-rings em{font-style:normal;color:var(--da-dim);font-size:.8em}#view-review .dp-form{display:flex;gap:2px;height:1.5em;margin:2px 0 8px}#view-review .dp-form i{flex:1;border-radius:2px;background:var(--da-gold)}#view-review .dp-form .w{background:var(--da-win)}#view-review .dp-form .l{background:var(--da-loss)}#view-review .dp-facts{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}#view-review .dp-facts span{display:flex;flex-direction:column;align-items:center;gap:1px;color:var(--da-dim);font-size:.86em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#view-review .dp-facts b{font-size:1.7em;color:var(--da-text)}#view-review .do-pre{margin-left:6px;padding:0 5px;border:1px solid var(--da-edge);border-radius:4px;color:var(--da-dim);font-size:.78em;font-weight:400;white-space:nowrap}
#view-review .dp-axis{position:relative;height:7.6em;margin:2px 8px}#view-review .dp-axis>i{position:absolute;left:0;right:0;top:50%;border-top:3px solid var(--da-edge)}#view-review .dp-axis>span{position:absolute;top:50%;transform:translate(-50%,-50%);width:13px;height:13px;border-radius:50%;background:var(--da-dim)}#view-review .dp-axis>span.me{background:var(--da-gold);width:17px;height:17px;z-index:2}#view-review .dp-axis b,#view-review .dp-axis small{position:absolute;left:50%;transform:translateX(-50%);white-space:nowrap}#view-review .dp-axis b{bottom:150%}#view-review .dp-axis small{bottom:calc(150% + 1.4em);color:var(--da-dim)}#view-review .dp-axis>span[style*="--l:1"] b{bottom:auto;top:150%}#view-review .dp-axis>span[style*="--l:1"] small{bottom:auto;top:calc(150% + 1.75em)}#view-review .dh-t h2 em{white-space:nowrap}#view-review .dh-market .dh-t h2 br{display:none}@media(min-height:1100px){#view-review .dh-in.dh-market .dh-t h2,#view-review .dh-market.dh-market .dh-t h2{font-size:clamp(1.15em,1.4vw,2em)}}
/* The list grows with the page, including below a live schedule and in the small-height layout. */
#view-review .da-hero.dh-next{height:auto;min-height:128px;grid-template-rows:auto;grid-auto-rows:auto}
#view-review .dh-next>.dh-crest.big{height:clamp(44px,4vw,76px)}
#view-review .dh-next .dh-art{height:auto;overflow:visible;padding-block:8px 14px}
#view-review .dh-next .dh-art:empty{display:none}
#view-review .dh-next:has(.dh-art:empty) .dh-t{grid-column:2/-1}
#view-review .dh-next .dh-t{padding-bottom:8px}
#view-review .dh-next .dh-k{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}
#view-review .rv-due,#view-review .rv-expiry{display:flex;align-items:center;gap:14px;min-width:0;line-height:1.45}
#view-review .rv-due{grid-column:1/-1;padding:12px 0;flex-wrap:wrap;font-size:17px}
#view-review .rv-expiry{flex:1 1 510px}
#view-review .rv-expiry>div{display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));flex:1;gap:12px 0;min-width:0}
#view-review .rv-expiry:not(.open)>div>span:nth-child(n+5){display:none}
#view-review .rv-expiry>div>span{display:flex;flex-direction:column;gap:3px;padding-inline:clamp(6px,1vw,18px);border-left:1px solid color-mix(in srgb,currentColor 28%,transparent);font-size:15px;overflow-wrap:anywhere;word-break:normal}
/* The small-window one-line label rules also target player names. Dates have their own row. */
#view-review .rv-expiry>div>span>b{min-width:0;white-space:normal!important;word-break:normal!important;overflow-wrap:anywhere!important;text-wrap:balance!important;line-height:1.5;padding-right:2px}
#view-review .rv-expiry [data-pid]{cursor:pointer}
#view-review .rv-expiry time{font-size:13px;font-variant-numeric:tabular-nums;opacity:.86}
#view-review .rv-expiry button{flex:none;align-self:flex-start;font-size:14px;line-height:1.5;border:1px solid currentColor;color:inherit;background:transparent;padding:6px 10px;cursor:pointer;border-radius:7px}
#view-review .rv-expiry button:hover{background:color-mix(in srgb,currentColor 12%,transparent)}
@media(max-width:1079px){#view-review .rv-expiry>div{grid-template-columns:repeat(min(var(--cols),2),minmax(0,1fr))}}
@media(max-width:740px){#view-review .da-hero.dh-next .dh-art{grid-column:1/-1}#view-review .dh-next .dh-t{grid-column:2/-1}}
/* The transfer flow takes a row only if raw fees are present. Keep every
   signing's name inside the remaining space with or without that row. */
@media(min-height:1100px){
 #view-review .dh-market .dh-art:not(:has(.dh-flow)){padding-bottom:0}
 #view-review .dh-market .dh-sign{align-items:center}
 #view-review .dh-market .dh-sign>div{padding-bottom:0;line-height:1.15}
 #view-review .da-hero.dh-market:has(.dh-flow){min-height:13.5em}
}
html[data-uiskin="claude-white"] #view-review :is(.dh-out,.dh-flow){background:#fff;color:#1d1d1f}
html[data-uiskin="claude-white"] #view-review .dh-flow span{color:#48484c}
#view-review#view-review .da-hero.dh-club{grid-template-columns:auto minmax(0,48%) minmax(0,1fr)}
#view-review .dh-club .dh-t{container-type:size}
#view-review .dh-club .dh-t h2{display:block;overflow:visible;margin:0;line-height:1.18;font-size:clamp(15px,min(6cqi,32cqh,1.8vw),2.4em)}
#view-review .dh-club .dh-t h2 br{display:inline}
#view-review .dp-axis>span.tl b,#view-review .dp-axis>span.tl small{left:auto;right:-4px;transform:none}
#view-review .dp-axis>span.tr b,#view-review .dp-axis>span.tr small{left:-4px;transform:none}#view-review .dp-rate{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr);gap:5px;align-items:center}#view-review .dp-rate em{font-style:normal;color:var(--da-dim);text-align:center;font-size:.86em}#view-review .dp-rate b{text-align:center;padding:5px;border-radius:5px;background:rgba(255,255,255,.05);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#view-review .dp-rate b.good{background:color-mix(in srgb,var(--da-win) 22%,transparent)}#view-review .dp-rate b.bad{background:color-mix(in srgb,var(--da-loss) 22%,transparent)}
#view-review .da-stage{flex:none;display:flex;align-items:center;gap:20px;height:112px;padding:0 22px 0 30px;border:1px solid color-mix(in srgb,var(--da-gold) 47%,transparent);border-radius:10px;overflow:hidden;background:radial-gradient(ellipse 170px 110px at 86px 100%,color-mix(in srgb,var(--da-gold) 36%,transparent),transparent 72%),linear-gradient(90deg,color-mix(in srgb,var(--da-gold) 12%,var(--da-card)),var(--da-card) 52%)}
#view-review .da-cup{position:relative;display:grid;place-items:center;flex:none;line-height:1}
#view-review .da-cup img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 6px 8px rgba(0,0,0,.45))}
#view-review .da-cup i{display:none;font-style:normal}
#view-review .da-cup.noimg i{display:block}
#view-review .da-cup.big{width:96px;height:102px;font-size:60px}
#view-review .da-cup.sm{width:36px;height:46px;font-size:26px}
#view-review .da-stage-t{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}
#view-review .da-stage-t>*{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#view-review .da-stage-t span{color:var(--da-gold);font-weight:750}
#view-review .da-stage-t b{font-size:2em;line-height:1.25;font-weight:850}
#view-review .da-stage-t small{color:var(--da-dim);font-size:1.05em;line-height:1.4}
#view-review .da-stage-r{display:flex;gap:18px;flex:none;max-width:46%}
#view-review .da-stage-r>span{display:flex;align-items:center;gap:8px;min-width:0;font-weight:700}
#view-review .da-stage-r em{font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media(max-width:1050px){#view-review .da-stage{height:100px;gap:14px;padding:0 14px 0 16px}#view-review .da-cup.big{width:84px;height:90px}#view-review .da-stage-t b{font-size:1.6em}#view-review .da-stage-r em{display:none}}
#view-review .ao-go{cursor:pointer}#view-review .ao-go .dh-face:after{content:'?';position:absolute;inset:0;display:grid;place-items:center;color:var(--da-gold);font-size:1.1em;font-weight:850}#view-review .dh-star.ao-go .dh-face:after{font-size:2.4em}#view-review .da-medals .ao-go{color:var(--da-gold);text-decoration:underline;text-underline-offset:3px}#view-review .dh-star.ao-go:hover b,#view-review .dh-c.ao-go:hover b{text-decoration:underline}
#view-review .ao-hint{display:none;margin:8px 7px 4px;color:var(--da-dim)}
#view-review .ao-closed .ao-hint{display:block}
#view-review .ao-closed .ao-late{display:none}
.da-kpi{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:var(--da-gap);flex:none}
.da-kpi>div,.da-book .da-box{border:1px solid var(--da-edge);border-radius:10px;min-width:0;min-height:0;background:var(--da-card)}
.da-kpi>div{display:grid;grid-template-columns:minmax(0,1fr);align-content:center;gap:1px;padding:6px 11px;height:84px}
.da-kpi>div:first-child,.da-book tr.mine td{background:var(--da-tint);color:var(--da-gold);border-color:color-mix(in srgb,var(--da-gold) 47%,transparent)}
.da-kpi b{font-size:1.47em;line-height:1.28}
.da-kpi span,.da-kpi small,.da-kpi b,.da-box>header>*{white-space:nowrap;text-overflow:ellipsis;overflow:hidden;min-width:0}
.da-kpi span,.da-kpi small{color:var(--da-dim);font-size:1em;line-height:1.25}
.da-kpi span{font-weight:700}
.da-kpi small{font-size:.93em}
.da-kpi>div:first-child span{color:var(--da-gold)}
.da-main{flex:1;min-height:0;overflow:auto}
.da-book .da-box{display:flex;flex-direction:column;overflow:hidden}
.da-book .da-box>header{display:flex;align-items:center;justify-content:space-between;padding:0 13px;height:38px;flex:none;gap:9px}
.da-book .da-box>header>b{font-size:1.15em;line-height:1.35;flex:none}
.da-book .da-box>header>b:before{content:'';display:inline-block;vertical-align:middle;background:var(--da-gold);width:3px;height:1em;margin-right:9px;border-radius:3px}
.da-book .da-box>header>span{font-size:1em;color:var(--da-dim)}
.da-book .da-in{flex:1;overflow:auto;min-height:0;padding:0 13px 10px}
.da-book *{scrollbar-color:var(--da-edge) transparent;scrollbar-width:thin}
#view-review .da-book table{width:100%;font-size:inherit;line-height:1.2;color:var(--da-text);border-collapse:separate;border-spacing:0;background:none;margin:0;border:0}
#view-review .da-book :is(td,th){font-size:inherit;border:0;border-bottom:1px solid var(--da-edge);height:var(--da-row);padding:0 7px;text-align:right;background:transparent;color:inherit;vertical-align:middle;line-height:1.18}
#view-review .da-book th{position:sticky;top:0;z-index:2;color:var(--da-dim);background:var(--da-soft);white-space:nowrap;font-weight:650}
#view-review .da-book tr:last-child td{border-bottom:0}
#view-review .da-book tr.mine td{background:var(--da-tint);color:var(--da-gold)}
#view-review .da-book :is(td,th):first-child{text-align:left}
#view-review .da-book tr:is([data-pid],[data-da-game]){cursor:pointer}
#view-review .da-book tr:is(:focus,:hover) td{background:var(--da-soft)}
#view-review .da-book .da-in :is(.yb-club,.da-name){display:inline-flex;align-items:center;gap:7px;vertical-align:middle}
.da-book .da-in .yb-emblem{display:inline-block;width:1.28em;height:1.28em;flex:none;background-size:contain;background-position:center;background-repeat:no-repeat}
#view-review .da-book .da-in .yb-club b{color:inherit;font-size:inherit}
.da-book .da-in :is(.da-gold,.da-val){color:var(--da-gold);font-weight:700}
.da-book .da-in .da-green{color:var(--da-win)}
@media(min-width:1780px) and (min-height:1050px){
 .da-kpi>div{height:106px;padding:12px 15px}
 .da-kpi b{font-size:clamp(1.4em,1.3vw,1.92em)}
 .da-book .da-box>header{height:53px;padding:0 20px}
 .da-book .da-box>header>b{font-size:1.25em}
 .da-book .da-in{padding:0 20px 16px}
}
@media(max-width:1050px){.da-kpi{grid-template-columns:repeat(3,minmax(0,1fr))}.da-main{flex:none;height:auto;min-height:500px}}
#view-review .da-grid,#view-review .da-pgrid{display:grid;gap:var(--da-gap);height:100%;grid-template-rows:minmax(0,1fr) minmax(0,1.11fr)}
#view-review .da-pgrid{grid-template-rows:minmax(146px,.73fr) minmax(225px,1.1fr)}
.da-top,.da-bottom,.da-tables,.da-aside{display:grid;gap:var(--da-gap);min-width:0;min-height:0;grid-template-columns:minmax(0,1.47fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr)}
.da-bottom{grid-template-columns:repeat(3,minmax(0,1fr))}
@media(max-width:1779px),(max-height:1049px){
 .da-book .da-foundation{grid-template-columns:1fr 1fr;height:269px;padding-top:var(--da-gap)}
 .da-foundation>section:nth-child(2){display:none}
 #view-review .da-grid{grid-template-rows:calc((100% - var(--da-gap)) / 2.11) calc((100% - var(--da-gap)) * 1.11 / 2.11) auto;row-gap:var(--da-gap)}
 .da-grid .da-foundation{margin-top:calc(-1 * var(--da-gap))}
}
.da-tables{grid-template-columns:minmax(0,2.12fr) minmax(0,1fr)}
.da-aside{grid-template-columns:100%}
.da-book .da-wide{display:none!important}
.da-cal{display:flex;gap:2px;flex:1;min-width:0}.da-cal i{flex:1;min-width:0;height:18px;border-radius:2px}.da-cal .da-win{background:var(--da-win)}.da-cal .da-draw{background:var(--da-gold)}.da-cal .da-loss{background:var(--da-loss)}.da-cal .da-left{border:1px dashed var(--da-edge)}.da-duo{display:grid;grid-template-columns:minmax(0,1fr);gap:6px}.da-duo>table{width:100%;min-width:0;margin:0}.da-tb{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:3px;text-align:center;padding:4px 0}.da-tb div{display:flex;flex-direction:column;align-items:center}.da-tb u{display:flex;align-items:flex-end;height:40px;width:62%;max-width:54px;text-decoration:none}.da-tb u+u{align-items:flex-start;height:28px}.da-tb i{display:block;width:100%;min-height:1px;border-radius:2px;background:var(--da-win)}.da-tb u+u i{background:var(--da-loss)}.da-tb span{color:var(--da-dim);font-size:max(12px,.86em);white-space:nowrap}.da-pair,.da-moment{display:flex;align-items:center;justify-content:space-between;gap:.5em;min-height:var(--da-row);padding:3px 4px;border-top:1px solid var(--da-edge);color:var(--da-dim)}
.da-moment:first-child{border-top:none}
.da-pair strong,.da-moment:first-child b{color:var(--da-win)}
.da-moment b{color:var(--da-loss)}
.da-moment strong{font-size:1.15em;color:var(--da-text)}
.da-pair meter{width:52%;height:18px;margin-left:auto}.da-pair meter+:is(b,strong){min-width:3.6em;text-align:right;font-variant-numeric:tabular-nums}.da-moment strong{min-width:4.2em}
.da-pair meter::-webkit-meter-optimum-value{background:var(--da-gold)}
.da-msg{font-size:inherit;color:var(--da-dim);margin:8px 0}
#view-review .da-chart .da-in{overflow:hidden}
.da-line{display:flex;height:100%;flex-direction:column;padding:11px 23px 0 49px;color:var(--da-gold)}
.da-graph{position:relative;flex:1;min-height:32px;border-block:1px dashed var(--da-edge);margin-bottom:10px}
.da-graph svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.da-line label{position:absolute;right:calc(100% + 19px);transform:translateY(-50%);color:var(--da-dim);font-size:inherit;white-space:nowrap}
.da-dot{position:absolute;width:10px;height:10px;background:var(--da-card);border-radius:50%;border:2px solid var(--da-gold);transform:translate(-50%,-50%);cursor:crosshair}
.da-dot:last-child,.da-dot:is(:hover,:focus){background:var(--da-gold)}
.da-dot em{display:none}
.da-dot:is(:hover,:focus){z-index:3;box-shadow:0 0 0 6px #ddad552e}
.da-dot:is(:hover,:focus) em{display:block;position:absolute;bottom:14px;left:50%;transform:translateX(var(--dx));background:#3a2e1e;border:1px solid #ad8547;color:#ffdd8d;font-size:14px;font-weight:700;padding:4px 10px;border-radius:6px;white-space:nowrap;font-style:normal;pointer-events:none}
.da-dot.da-below em{top:14px;bottom:auto}
.da-rounds{height:70px;position:relative}
.da-rounds>span{display:grid;justify-items:center;gap:2px;white-space:nowrap;color:var(--da-dim);position:absolute;transform:translateX(-50%);font-size:inherit;line-height:1.4}
.da-rounds label{top:66%;line-height:1.6}
.da-rounds b{color:var(--da-text)}
.da-long .da-rounds{height:24px}
.da-res{display:inline-flex;align-items:center;justify-content:center;min-width:25px;padding:0 5px;line-height:21px;font-style:normal;border-radius:4px;background:var(--da-soft);font-weight:700}
.da-win{background:color-mix(in srgb,var(--da-win) 14%,var(--da-card));color:var(--da-win)}
.da-loss{background:color-mix(in srgb,var(--da-loss) 14%,var(--da-card));color:var(--da-loss)}
.da-outlook .da-in,.da-award .da-in{display:flex;flex-direction:column;justify-content:space-evenly;gap:6px}
.da-metrics{display:grid;grid-template-columns:repeat(3,1fr);text-align:center;color:var(--da-dim)}
.da-metrics>div+div{border-left:1px solid var(--da-edge)}
.da-metrics b{display:block;color:var(--da-text);font-size:1.65em}
.da-metrics>div:nth-child(2) b{color:var(--da-gold)}
#view-review .da-book .da-fix :is(th,td):nth-child(2),#view-review .da-book .da-squad :is(th,td):nth-child(2){text-align:left}
#view-review .da-book .da-name img{width:22px!important;height:22px!important;border-radius:50%;object-fit:cover}
.da-book .da-name b{white-space:nowrap}
.da-book :is(.da-mvp,.da-attack) .da-name b{white-space:normal;word-break:keep-all;line-height:1.15}
.da-attack{display:grid;grid-template-columns:minmax(130px,36%) 1fr 2em;gap:8px;align-items:center;height:var(--da-row)}
.da-attack>div{display:flex;background:var(--da-soft);border-radius:4px;overflow:hidden}
.da-attack>div i{display:block;line-height:1.45;text-align:center;background:#f3c66d;color:#12151d;font-weight:750;font-style:normal}
.da-attack>div i+i{background:#79ceb6}
.da-attack strong{text-align:right}
.da-book .da-bars .da-in{padding-bottom:4px}
.da-bars:not(.da-data *)>header span{color:var(--da-dim)}
.da-book .da-bars:not(.da-data *)>header span:before{content:"";width:9px;height:9px;vertical-align:middle;border-radius:2px;display:inline-block;background:#f3c66d;margin-right:4px;box-shadow:2.72em 0 #79ceb6}
.da-attack:first-child b{color:var(--da-gold)}
.da-book .da-award{background:linear-gradient(110deg,var(--da-tint),var(--da-card))}
.da-mvp{display:grid;grid-template-columns:1fr auto;align-items:center;position:relative;padding-inline-start:60px}
.da-mvp .da-name{font-size:1.32em}
#view-review .da-book .da-mvp .da-name img{width:48px!important;height:48px!important;position:absolute;left:0;top:50%;transform:translateY(-50%);border:1px solid var(--da-gold)}
.da-mvp{min-height:56px}
.da-mvp strong{grid-column:2;grid-row:1/3;font-size:1.8em;color:var(--da-gold)}
.da-mvp span{color:var(--da-dim)}
.da-mvp .da-name{color:var(--da-text)}
#view-review .da-roster .da-in{display:flex;flex-direction:column;overflow:hidden;padding-bottom:3px}
.da-rows{flex:1;overflow:auto}
.da-pager{display:flex;align-items:center;gap:10px;min-height:30px;flex:none;color:var(--da-dim)}
.da-pager span{margin-right:auto}
#view-review .da-book .da-pager button{padding:0 10px;min-height:24px}
#view-review .da-book .da-pager button:disabled{opacity:.45;cursor:default}
#view-review .da-squad{white-space:nowrap;--da-row:30px}
#view-review .da-book .da-squad :is(td,th){padding-inline:5px}
#view-review .da-book .da-squad :is(td,th):last-child{padding-right:10px}
#view-review .da-book .da-last :is(td,th):nth-child(2){text-align:left}#view-review .da-book .da-last small{color:var(--da-dim);font-size:.86em}#view-review .da-book .da-last .da-res{min-width:28px}#view-review#view-review .da-book table.da-last :is(td,td *){white-space:nowrap}
@media(max-width:1899px){#view-review .da-book .da-last tr:nth-child(n+6){display:none}}
/* daSnug reads sizes right after it writes them. With Windows animations off every change is a tiny transition and the old size came back */
#view-review#view-review .da-main :is(table,table *){transition:none!important}
#view-review#view-review .da-book table.da-snug :is(td,th){padding-inline:3px}
#view-review .da-book table.da-snug:not(.da-squad,.da-last) :is(.yb-club,.yb-club *,.do-name,.da-name b),#view-review .da-book table.da-wrap :is(td,td b,td span){white-space:normal;word-break:keep-all;overflow-wrap:normal}
#view-review .da-book .da-squad th button{border:none;background:none;font-size:inherit;min-height:26px;padding:1px 0;color:inherit}
#view-review .da-book .da-squad th:not([aria-sort=none]),#view-review .da-book .da-squad td:nth-child(8){color:var(--da-gold);font-weight:bold}
.da-match{background:var(--da-card);color:var(--da-text);border:1px solid var(--da-edge);padding:24px;width:min(480px,92vw);border-radius:14px}
.da-match form{float:right}.da-match strong{font-size:24px;color:var(--da-gold)}.da-match table{width:100%}.da-match::backdrop{background:#080a10aa}
@media(min-width:1780px) and (min-height:1050px){
 .da-book .da-wide{display:block!important}

 .da-book .da-aside .da-pair{min-height:34px}
 #view-review .da-bars>header{height:46px}.da-book section.da-wide{display:flex!important}
 .da-book .da-compact{display:none}
 #view-review .da-grid{grid-template-rows:minmax(0,1.32fr) repeat(2,minmax(0,1fr))}
 #view-review .da-pgrid{grid-template-rows:237px minmax(0,1fr)}
 .da-pgrid .da-top{grid-template-columns:minmax(0,1.7fr) minmax(0,1fr) minmax(0,.69fr)}
 .da-aside{grid-template-rows:1.14fr 1fr .78fr}
 .da-attack{height:30px}
 .da-line{padding:24px 38px 0 66px}
 .da-rounds{height:110px}
 .da-rounds>span{gap:11px}
 .da-res{min-width:35px;line-height:27px}
 .da-rounds label{line-height:2.3}
 .da-metrics b{font-size:2em}
 .da-pair{min-height:42px}
 .da-moment{min-height:47px}
 .da-mvp{padding-inline-start:84px;min-height:78px;align-content:center}
 #view-review .da-book .da-mvp .da-name img{width:65px!important;height:65px!important}
 #view-review .da-roster>header{height:43px}
}
@media(max-width:1050px){
 #view-review :is(.da-top,.da-bottom,.da-tables,.da-grid,.da-pgrid){display:flex;flex-direction:column}
 .da-book .da-box{min-height:176px;max-height:420px} .da-book .yg-extras .da-box{max-height:none}
 .da-book .da-chart{height:230px}
 .da-kpi>div{padding-inline:7px}
}
@media(max-height:780px){.da-attack:nth-child(n+5){display:none}
 /* flow-row-v1 (QA 1280x720: 시즌 흐름 lost its 누적 row): compact round labels that keep their height, the graph takes the rest */
 .da-line{padding-top:8px}.da-graph{margin-bottom:5px}.da-rounds{height:54px;flex-shrink:0}.da-rounds>span{gap:1px;line-height:1.25}.da-rounds .da-res{line-height:18px}.da-rounds label{top:62%;line-height:1.5}.da-long .da-rounds{height:24px}}
.da-book .da-bars .da-attack{height:30px}
.da-book :is(.da-attack,.da-mvp)[data-pid]{cursor:pointer}

#view-review .da-book :is(.nl-review,.cap-line,.xc-recap){font-size:inherit;line-height:1.4;margin:6px 0 0;padding:4px;color:var(--da-text)}

@media(max-height:799px){
 #view-review .da-weather{--da-row:30px}
 #view-review .da-weather .da-in{padding-bottom:2px}
 #view-review .da-weather .nl-review{margin:0;padding:0 4px}
}
/* Detailed chapters. Each column can scroll independently without moving the chapter controls. */
.da-book .do-grid{--do-gap:var(--da-gap);display:grid;grid-template-columns:minmax(0,1.27fr) minmax(0,1fr);gap:var(--do-gap);height:100%;min-height:0;min-width:0;grid-template-rows:minmax(0,1fr);font-variant-numeric:tabular-nums}
.da-book .do-table,.da-book .do-next,.da-book .do-market{grid-template-columns:minmax(0,1.53fr) minmax(0,1fr)}
.da-book .do-stack{display:flex;flex-flow:column;gap:var(--do-gap);min-height:0;min-width:0;overflow:auto;scrollbar-width:thin;scrollbar-color:var(--da-edge) transparent;overscroll-behavior-y:contain}
.da-book .do-stack>.da-box{flex:none;min-width:0}
.da-book .do-stack>.do-ranks{flex:0 1 auto;max-height:100%;min-height:0}
.da-book .do-panel>.da-in{flex:1 1 auto;scrollbar-width:thin}
.da-book .do-list{font:inherit;font-size:inherit;table-layout:auto}
.da-book .do-list :is(th,td){padding-inline:clamp(4px,.45vw,10px);white-space:nowrap;line-height:1.25}
.da-book .do-list th{cursor:pointer}
.da-book .do-list .yb-club{display:inline-flex;align-items:center;gap:.4em;vertical-align:middle;max-width:none}
.da-book .do-list .yb-emblem{width:1.2em;height:1.2em;background-position:center;background-size:contain;background-repeat:no-repeat;flex:none}

.da-book .do-list.do-wage :is(th,td):nth-child(2){width:24%}
.da-book .do-name{font-weight:700}
.da-book .do-grid .do-win{color:var(--da-win)}
.da-book .do-grid .do-loss{color:var(--da-loss)}
.da-book .do-grid .do-gold{color:var(--da-gold)}
.da-book .do-grid .do-dim{color:var(--da-dim)}
.da-book .do-grid .do-text{color:var(--da-text)}
.da-book .do-form{display:inline-flex;gap:3px}
.da-book .do-form b{background:color-mix(in srgb,currentColor 13%,transparent);padding:2px 3px;font-size:inherit;border-radius:4px}
.da-book .do-grid .do-bar,.da-book .do-kv,.da-book .do-game,.da-book .do-post{min-height:clamp(30px,2.4vw,34px);line-height:1.4}
.da-book .do-bar{display:grid;align-items:center;gap:.72em;grid-template-columns:minmax(6em,25%) minmax(2em,1fr) minmax(5.3em,auto)}
.da-book .do-bar>span{word-break:keep-all;overflow-wrap:anywhere;line-height:1.15;font-weight:600}
.da-book .do-bar>b{text-align:right;white-space:nowrap}
.da-book .do-race .do-bar,.da-book .do-fees .do-bar{grid-template-columns:minmax(9em,30%) minmax(2em,1fr) 5em 4em}
.da-book .do-bud .do-bar{grid-template-columns:8.2em minmax(2em,1fr) 3em}
.da-book .do-bud .do-bar>span{white-space:nowrap}
.da-book .do-depth .do-bar{grid-template-columns:6em minmax(2em,1fr) 3em 5em}
.da-book .do-grid .do-track{display:block;overflow:hidden;height:.74em;background:color-mix(in srgb,var(--da-dim) 20%,transparent);border-radius:4px}
.da-book .do-grid .do-track>i{display:block;background:currentColor;height:100%;border-radius:4px}
.da-book .do-fees .do-track,.da-book .do-depth .do-track,.da-book .do-race .do-track{height:1.04em}
.da-book .do-kv,.da-book .do-post{display:flex;align-items:center;justify-content:space-between;gap:.7em;border-bottom:1px solid var(--da-edge);padding-block:3px;word-break:keep-all}
.da-book .do-kv:last-child,.da-book .do-post:last-child{border-bottom:none}
.da-book .do-kv>span{color:var(--da-dim)}
.da-book .do-kv>b{text-align:right}
.da-book .do-game{display:grid;align-items:center;gap:.5em;grid-template-columns:3.5em minmax(0,1fr) max-content}
.da-book .do-game>div{word-break:keep-all}.da-book .do-game small{color:var(--da-dim);font-size:.86em;margin-left:.3em;white-space:nowrap}
.da-book .do-cups{columns:2 300px;column-gap:26px}.da-book .do-cup+.do-cup{margin-top:.5em}.da-book .do-cups :is(.do-kv,.do-game){break-inside:avoid}.da-book .do-cup>.do-kv{break-after:avoid;border-bottom:1px solid var(--da-edge)}.da-book .do-cup>.do-kv>span{color:var(--da-text);font-weight:700}
.da-book .do-game span,.da-book .do-note{color:var(--da-dim)}
.da-book .do-note{padding-top:.52em;line-height:1.42}

.da-book .do-lead{font-weight:750;color:var(--da-gold);padding-bottom:.32em;line-height:1.4}
.da-book .do-panel p{margin:.35em 0 .55em;line-height:1.52;word-break:keep-all;overflow-wrap:anywhere}
.da-book .do-article .do-lead{font-size:1.14em}
.da-book .do-grid tr[data-pid]{cursor:pointer}
.da-book .do-grid tr[data-pid]:is(:hover,:focus-visible){background:color-mix(in srgb,var(--da-gold) 11%,transparent)}
@media(max-width:1450px){
.da-book .do-rank .do-form{gap:2px}
.da-book .do-list .yb-club{gap:4px}
.da-book .do-rank .do-form b{padding:2px}
.da-book .do-grid .do-rank .yb-emblem{width:16px;height:16px}
}
@media(max-width:1080px){
.da-book .do-grid{height:auto;display:flex;flex-direction:column}
.da-book .do-stack{overflow:visible;width:100%}
.da-book .do-stack>.do-ranks{max-height:70vh}
}


/* Keep names aligned independently of the app's shared numeric column defaults. */
#view-review .da-book .do-grid .do-list :is(td,th){padding-inline:clamp(4px,.43vw,10px)}
#view-review .da-book .do-grid :is(.do-deals,.do-people,.do-rank,.do-fixtures) :is(td,th):nth-child(2),
#view-review .da-book .do-grid .do-deals :is(td,th):nth-child(3),
#view-review .da-book .do-honours .do-stack:first-child :is(td,th):is(:nth-child(2),:nth-child(3)){text-align:left}
#view-review .da-book .do-grid .do-rank :is(td,th):first-child{width:8%;text-align:center}
#view-review .da-book .do-grid .do-deals :is(td,th):first-child{width:12%}
#view-review .da-book .do-grid .do-deals :is(td,th):nth-child(2){font-weight:700}
#view-review .da-book .do-grid button.do-link{background:none;cursor:pointer;border:none;color:var(--da-gold);font-size:inherit;font-weight:650;padding:4px 17px 0 0}
#view-review .da-book .do-grid button.do-link:hover{text-decoration:underline}
#view-review .da-book .do-todo td:last-child{white-space:normal;word-break:keep-all}
#view-review .da-book .do-grid .do-ages{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--do-gap);flex:none}
#view-review .da-book .do-grid .do-ages:empty{display:none}
@media(min-width:1950px){
 #view-review .da-book .do-grid .do-ages{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}
 #view-review .da-book .do-grid .do-ages :is(td,th){padding-inline:4px}
 #view-review .da-book .do-grid .do-ages .da-box:only-child{grid-column:span 2}
}
@media(max-width:1450px) and (min-width:1080px){
 #view-review .da-book .do-grid .do-list :is(td,th){padding-inline:4px}
 #view-review .da-book .do-grid .do-rank :is(td,th){padding-inline:3px}
 #view-review .da-book .do-grid .do-race .do-bar{grid-template-columns:11em minmax(3em,1fr) 3.8em 3.6em}
 #view-review .da-book .do-grid .do-rank{--da-row:32px}
 #view-review .da-book .do-grid .do-wage{--da-row:33px}
 #view-review .da-book .do-club .do-article .do-lead{padding-bottom:.85em}
 #view-review .da-book .do-club .do-stack:first-child .do-kv{min-height:30px}
 #view-review .da-book .do-next .do-depth .do-bar{min-height:30px}
 #view-review .da-book .do-honours .do-stack:last-child .do-bar{min-height:30px}
 #view-review .da-book .do-next .do-stack:first-child .do-list{--da-row:32px}
 #view-review .da-book .do-next .do-stack:nth-child(2) .do-list{--da-row:30px}
 #view-review .da-book .do-honours .do-stack:first-child .do-list{--da-row:30px}
 #view-review .da-book .do-club .do-stack:first-child .do-list{--da-row:30px}
}
/* Sharing uses the same responsive canvas that is exported as PNG. */
dialog#yb-share-panel{width:min(98vw,calc((100dvh - 124px)*16/9),2060px);max-width:98vw;max-height:98dvh;border:0;padding:0;background:#111417;color:#fff5dc;color-scheme:dark;border-radius:9px;box-shadow:0 20px 70px #0009;overflow:auto}
dialog#yb-share-panel::backdrop{background:#07090ce8}
dialog#yb-share-panel[data-shape=port]{width:min(98vw,1180px)}
#yb-share-panel .yb-preview{display:flex;justify-content:center;background:#0e1013}
#yb-share-panel canvas.yb-print.rc3{display:block;position:static;flex:none;width:100%!important;max-width:100%!important;height:auto!important;padding:0!important;margin:0;border:none;transform:none;background:#211f1e}
#yb-share-panel[data-shape=port] canvas.yb-print.rc3{width:min(100%,760px)!important}
/* rec-shot-v1: a picture can be taller than the window, so the picture scrolls between the two bars */
#yb-share-panel[open]{display:flex;flex-direction:column;height:98dvh;overflow:hidden!important}#yb-share-panel .yb-preview{flex:1;min-height:0;overflow:auto!important;align-items:flex-start}#yb-share-panel .yb-actions,#yb-share-panel nav{flex:none}
#yb-share-panel .yb-actions,#yb-share-panel nav{display:flex;position:static;align-items:center;gap:7px;padding:9px 14px;background:#15181c;min-width:0;margin:0;height:auto;flex-wrap:wrap}
#yb-share-panel .yb-actions>b{font:700 17px/1.3 YgLatin,"Malgun Gothic",sans-serif;margin-right:14px;color:#fff4dc}
#yb-share-panel .yb-actions [role=status]{margin-left:auto;flex:1 1 0;min-width:120px;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px;color:#ffdb89}
dialog#yb-share-panel button{background:#20252b;border:1px solid #3c4148;color:#eff1f4;padding:7px 12px;font:600 14px/1.4 YgLatin,"Malgun Gothic",sans-serif;border-radius:7px;white-space:nowrap;cursor:pointer;box-sizing:border-box}
dialog#yb-share-panel button:hover,dialog#yb-share-panel button[aria-pressed=true]{border-color:#977546;background:#352c1e;color:#ffd36f}
dialog#yb-share-panel [data-download]{color:#271c09;background:#ffd16b;border-color:#ffd16b;font-weight:800}
dialog#yb-share-panel button[aria-disabled=true],dialog#yb-share-panel button:disabled{opacity:.65;cursor:default}
#yb-share-panel nav{justify-content:space-between}
#yb-share-panel nav>div{display:flex;gap:5px}
#yb-share-panel [data-step]{min-width:156px;color:#ffdc90;background:#30291f;border-color:#55462e}
#yb-share-panel [data-step]:disabled{color:#eee8dd;border-color:transparent;background:none}
#yb-share-panel [data-jump]{border:0;background:none;padding:11px 0;width:clamp(18px,2.3vw,38px)}
#yb-share-panel [data-jump]::before{display:block;content:"";height:4px;border-radius:3px;background:#5b554b}
#yb-share-panel [aria-current=page]::before,#yb-share-panel [data-jump]:hover::before{background:#ffd16b}
@media(max-width:990px){dialog#yb-share-panel{width:98vw}#yb-share-panel .yb-actions{justify-content:center}#yb-share-panel .yb-actions>b{display:none}#yb-share-panel [role=status]:empty{display:none}#yb-share-panel [data-step]{min-width:0}#yb-share-panel nav{justify-content:center}}
@media(max-width:680px){#yb-share-panel nav>div{order:3;width:100%;justify-content:center}dialog#yb-share-panel button{padding:6px 8px}#yb-share-panel .yb-actions,#yb-share-panel nav{padding:7px}}
`;
  RC_CSS += `
/* Season assessment belongs to the lazy reader, including the drawer decoration. */
:is(.merit-active,.merit-detail) [data-band]{--band:#bbbfca}
:is(.merit-active,.merit-detail) [data-band=S]{--band:#ffd276}
:is(.merit-active,.merit-detail) [data-band=A]{--band:#e1e8f2}
:is(.merit-active,.merit-detail) [data-band=B]{--band:#ebae86}
html[data-theme=light] :is(.merit-active,.merit-detail) [data-band]{--band:#49556a}
html[data-theme=light] :is(.merit-active,.merit-detail) [data-band=S]{--band:#895406}
html[data-theme=light] :is(.merit-active,.merit-detail) [data-band=A]{--band:#334a69}
html[data-theme=light] :is(.merit-active,.merit-detail) [data-band=B]{--band:#924118}
:is(.merit-active,.merit-detail) .merit-grade{display:inline-grid;place-items:center;min-width:2.35em;height:1.55em;color:var(--band);background:color-mix(in srgb,var(--band) 14%,var(--da-card));border:1px solid color-mix(in srgb,var(--band) 35%,transparent);border-radius:5px;font-size:inherit;font-weight:820;line-height:1}
.merit-top,.merit-top button{display:flex;align-items:center;gap:10px;white-space:nowrap}
.merit-top{flex:none;padding:4px 12px;background:var(--da-card);border:1px solid var(--da-edge);border-radius:8px}
.merit-top>span,.merit-selected>span,.merit-hint{color:var(--da-dim)}
#view-review .da-book .merit-top button{justify-content:center;min-width:0;flex:1;background:none;border:none;border-left:1px solid var(--da-edge);padding-block:2px}
.merit-top button span,.merit-choices button span,.merit-name{overflow:hidden;text-overflow:ellipsis;min-width:0}
.merit-top button b,.merit-choices b,.merit-score{color:var(--da-gold);font-weight:800}
#view-review .da-players.merit-active .da-kpi{grid-template-columns:repeat(6,minmax(0,1fr)) minmax(235px,1.65fr);gap:clamp(6px,.7vw,14px)}
#view-review .merit-active .merit-dist{padding-inline:11px}
#view-review .merit-dist small{grid-column:auto;text-align:right}
#view-review .merit-dist>div{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center}
#view-review .merit-dist>div span{display:flex;align-items:center;gap:5px;color:var(--da-text)}
#view-review .merit-dist>div b{color:var(--band);font-size:1em}
/* merit-row-v1: alone in its row the grade box is one strip, each grade as wide as its share */
#view-review .da-staged.merit-active .da-kpi{display:block}
#view-review .da-staged.merit-active .merit-dist{display:flex;align-items:center;gap:12px;height:auto;min-height:40px;padding-block:5px}
#view-review .da-staged .merit-dist>:is(span,small){flex:none}
#view-review .da-staged .merit-dist>div{flex:1;min-width:0;gap:4px}
#view-review .da-staged .merit-dist>div span{flex:var(--n) 1 3.2em;justify-content:center;padding:3px 4px;border-radius:5px;background:color-mix(in srgb,var(--band) 16%,var(--da-card))}
#view-review .da-staged .merit-dist>div span[style="--n:0"]{background:none}
.da-book .da-longhead>header>span{white-space:normal;text-align:right;line-height:1.2;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}
#view-review .merit-grid,.merit-more{display:grid;grid-template-columns:minmax(0,1.64fr) minmax(415px,1fr);gap:var(--da-gap);align-items:start}
#view-review .merit-grid>div{display:grid;gap:var(--da-gap);min-width:0;align-content:start}
#view-review .merit-grid .da-box{min-width:0;min-height:auto;max-height:none}
#view-review .merit-grid .da-in{flex:none;height:auto;min-height:auto;overflow:auto;max-height:none}
#view-review .merit-grid .da-rows{flex:none}
#view-review .merit-grid :is(th,td){padding-inline:5px;height:32px}
#view-review .merit-grid .da-squad :is(th,td){padding-inline:4px}
#view-review .merit-grid .da-squad td:nth-child(8){font-weight:inherit;color:inherit}
#view-review .merit-grid td.merit-score{font-weight:800;color:var(--da-gold)}
#view-review .merit-grid .da-squad .merit-pos{color:var(--da-dim);max-width:6em;overflow:hidden;text-overflow:ellipsis}
#view-review .merit-grid :is(td,th):nth-child(3),#view-review .merit-grid .merit-missing{text-align:center}
#view-review .merit-grid .merit-missing{color:var(--da-dim)}
#view-review .merit-grid .merit-loans :is(td,th):is(:nth-child(2),:nth-child(3)){text-align:left}
.merit-more{grid-template-columns:repeat(3,minmax(0,1fr));margin-top:var(--da-gap)}
.merit-grid .da-bars.da-box{max-height:310px;overflow:auto}
@media(max-width:1779px),(max-height:1049px){.merit-more{display:none}}
#view-review .merit-active .merit-pitch{gap:8px;padding:11px 14px 10px}
#view-review .merit-pitch header{display:flex;background:var(--da-bg);border-radius:7px;gap:4px;padding:3px;height:auto}
#view-review .da-book .merit-pitch button{display:flex;flex:1;justify-content:center;font-size:inherit;padding:4px 6px;min-width:0;border:1px solid transparent;border-radius:5px;background:none}
#view-review .da-book .merit-pitch button:is(:hover,[aria-pressed=true]){background:var(--da-tint);color:var(--da-gold);border-color:color-mix(in srgb,var(--da-gold) 60%,transparent)}
#view-review .merit-pitch button:focus-visible{outline:2px solid var(--da-gold);outline-offset:1px}
.merit-selected,.merit-choices{display:flex;align-items:center;gap:.8em}
.merit-selected strong{font-size:1.3em}
.merit-selected b{color:var(--da-gold);font-size:1.18em}
.merit-selected span{margin-left:auto}
.merit-options{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}
#view-review .da-book .merit-pitch .merit-options button{flex-direction:column;gap:1px;padding-inline:0;line-height:1.24;background:var(--da-soft)}
#view-review .merit-pitch .merit-options span{font-weight:500}
.merit-field{position:relative;isolation:isolate;display:grid;gap:6px;padding:10px 7px;grid-auto-rows:1fr;background:repeating-linear-gradient(0deg,#1b3333 0%,#1b3333 12.5%,#1f3937 12.5%,#1f3937 25%);box-shadow:inset 0 0 0 1px #afcebe55;border-radius:7px}
.merit-field svg{position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;color:#b2e1c955}
.merit-line{display:flex;justify-content:space-evenly;gap:4px;min-width:0}
#view-review .da-book .merit-pitch button.merit-spot{display:grid;grid-template-columns:minmax(0,1fr);max-width:138px;min-height:49px;gap:2px;color:#f5f7f5;background:#122023e8;border-color:#668178;line-height:1.22;text-align:center;white-space:nowrap}
#view-review .da-book .merit-pitch button.merit-spot:is([aria-pressed=true],:hover){border-color:#ffd276;background:#3b3323;color:#ffda8d}
#view-review .merit-spot span{max-width:100%;overflow:hidden;text-overflow:ellipsis}
#view-review .merit-spot span:first-child{display:flex;align-items:center;justify-content:center;gap:6px;color:#bbd2c8}
#view-review .merit-spot span strong{color:#ffda8d;font-size:1.07em}
#view-review .da-book .merit-pitch button.merit-spot.merit-vacant{border-style:dashed;color:#bccdc9}
.merit-hint,.merit-choices{min-height:30px;line-height:1.35}
.merit-hint{display:grid;place-items:center}
#view-review .merit-pitch .merit-choices{gap:5px}
#view-review .da-book .merit-pitch .merit-choices button{gap:5px;background:var(--da-soft)}
#view-review .merit-choices>b{flex:none}
#view-review .merit-active [data-merit-id]{cursor:pointer}
@media(min-width:1780px) and (min-height:1050px){
 #view-review .merit-grid{grid-template-columns:minmax(0,1.8fr) minmax(530px,1fr)}
 #view-review .merit-grid :is(th,td){height:31px}
 #view-review .merit-active .merit-pitch{padding:17px 20px;gap:12px}
 #view-review .da-book .merit-pitch button.merit-spot{min-height:62px}
 .merit-field{gap:11px;padding:15px 8px}
 .merit-line{gap:7px}
}
@media(max-height:799px){
 #view-review .merit-active .merit-pitch{padding:6px 8px;gap:4px}
 #view-review .da-book .merit-pitch button.merit-spot{min-height:42px;padding:2px 3px;gap:0}
 #view-review .da-book .merit-pitch .merit-options button{padding-block:2px}
 #view-review .merit-grid .da-box>header{height:34px}
 #view-review .merit-grid :is(td,th){height:30px}
 .merit-field{gap:4px;padding:6px}
}
@media(max-width:1360px){
 #view-review .merit-active .da-kpi>div{padding-inline:7px}
 #view-review .merit-active .da-kpi>div:not(.merit-dist)>b{font-size:1.24em}
 #view-review .merit-grid .da-in{padding-inline:7px}
 #view-review .merit-grid .da-box>header{padding-inline:9px}
 #view-review .merit-spot span:first-child{gap:3px}
 #view-review .merit-grid .da-squad :is(td,th){padding-inline:3px}
 #view-review .merit-grid .da-squad .merit-pos{max-width:3.5em}
 .merit-more{display:none}
}
@media(max-width:1050px){
 #view-review .merit-grid{grid-template-columns:minmax(0,1fr)}
 #view-review .da-players.merit-active .da-kpi{grid-template-columns:repeat(3,minmax(0,1fr))}
 #view-review .da-players.merit-active .merit-dist{grid-column:1/-1;max-width:100%}
 .merit-top{overflow:auto}
 #view-review .da-book .merit-top button{flex:none}
}

.merit-dialog,.merit-detail{border-radius:10px;border:1px solid var(--da-edge);background:var(--da-card);color:var(--da-text)}
.merit-dialog{padding:10px;width:min(880px,94vw)}
.merit-dialog::backdrop{background:#040709b8}
.merit-dialog form{text-align:right}
#drawerCard .merit-detail,.merit-dialog .merit-detail{margin:10px 0;padding:15px 17px;container-type:inline-size;font-size:clamp(14px,.77vw,17px);line-height:1.4;font-variant-numeric:tabular-nums}
.merit-detail header{display:flex;align-items:center;gap:11px}
.merit-detail header div{flex:1}
.merit-detail header div span{display:block;color:var(--da-dim)}
.merit-detail header strong{font-size:1.2em}
.merit-detail header>b{color:var(--da-gold);font-size:1.62em}
.merit-detail header .merit-grade{font-size:1.37em;min-height:2.15em}
#drawerCard .merit-detail h3,.merit-detail h3{margin:15px 0 7px;font-size:1.07em}
.merit-split{display:grid;grid-template-columns:minmax(0,.88fr) minmax(0,1.25fr);gap:22px}
.merit-split>.merit-marks:only-child{grid-column:1/-1}
.merit-marks>div{display:grid;grid-template-columns:minmax(6em,auto) 1fr auto;align-items:center;gap:9px;color:var(--da-dim);min-height:32px}
.merit-marks>div>i,.merit-marks i>i{display:block;height:7px;border-radius:3px;background:var(--da-edge)}
.merit-marks i>i{background:var(--da-gold)}
.merit-marks>div>span:last-child{min-width:6.4em;text-align:right}
.merit-detail b{color:var(--da-text)}
.merit-detail .merit-facts{overflow:auto}
.merit-detail .merit-facts table{border-collapse:collapse;width:100%;margin:0;font-size:inherit;color:inherit}
.merit-detail .merit-facts :is(td,th){white-space:nowrap;font-size:inherit;line-height:1.22;padding:4px 5px;height:31px;text-align:right;border-bottom:1px solid var(--da-edge)}
.merit-detail .merit-facts th{color:var(--da-dim);font-weight:650;background:var(--da-soft)}
.merit-detail .merit-facts :is(td,th):first-child{text-align:left}
.merit-detail ul{padding:10px 13px 10px 30px;margin:11px 0 0;border-radius:6px;background:var(--da-soft);line-height:1.65}
.merit-detail li::marker{color:var(--da-gold)}
@container(max-width:790px){.merit-split{grid-template-columns:minmax(0,1fr);gap:10px}.merit-detail .merit-facts td{white-space:normal}}
`;
  try { var rcStyle = document.createElement('style'); rcStyle.textContent = RC_CSS; if (rcSlot && rcSlot.parentNode) rcSlot.parentNode.replaceChild(rcStyle, rcSlot); else document.head.appendChild(rcStyle); } catch (e) { }
  // The review screens reuse these blocks at four fifths of the size. Scaling the whole block with "zoom" left
  // text at sizes like 10.4px, which some fonts draw raggedly, so the sizes are worked out as whole pixels instead.
  try {
    var rvScaled = String(RC_CSS).split('.yb-head')[0].replace(/([^{}]+)\{([^{}]*)\}/g, function (all, sel, body) {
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
    return '<div class="rc-page ' + o.shape + ' t-' + o.theme + '" style="' + (o.theme === 'navy' ? '' : vars) + (ff ? ';font-family:' + ff : '') + '"><i class="rc-bar"></i><div class="rc-top"><span class="rc-crest"' + (d.hasCrest ? ' data-img="/img/crest?v=' + encodeURIComponent(d.club || '') + '"' : '') + '>' + esc((d.club || 'Y').charAt(0)) + '</span><div><b>' + esc(d.club || '') + '</b><small>' + esc(o.kind === 'project' ? o.seasons[0] + ' ~ ' + o.seasons[o.seasons.length - 1] : [d.season, d.division].filter(Boolean).join(' · ')) + '</small></div><em>' + esc(title) + '</em><i>' + no + ' / ' + total + '</i></div>'
      + body + '<div class="rc-foot"><span>' + esc((d.gameDate ? ymd(d.gameDate) + ' 기준 · ' : '') + when) + '</span>' + (planned || '') + '<span class="rc-made"><i class="rc-ylogo" style="background-image:url(' + RC_LOGO + ')"></i>Made with Yagobi</span></div></div>';
  }
  function rcBasis(k, played) {
    return '<i class="rcv-basis" data-k="' + k + '">' + (k === 'league' ? '리그 ' + (+played || 0) + '경기' : '전체 대회') + '</i>';
  }
  function rcTile(label, big, sub, basis) { return '<div class="rc-n"><small>' + (basis ? basis + ' · ' : '') + esc(label) + '</small><b>' + big + '</b><span>' + esc(sub || '') + '</span></div>'; }
  function rcHeadline(d) {
    var s = d.status || {}, club = d.club || '우리 팀', pos = s.position, media = d.media, size = s.size || d.table?.length || 20, done = !!d.seasonComplete, ai = null;
    try { ai = aiOn(d) && d.ai.documentary && d.ai.documentary.title ? d.ai.documentary : null; } catch (e) { ai = null; }
    if (ai) return [ai.title, ai.tagline || ''];
    var t = pos === 1 ? (done ? ['챔피언, ' + club, '맨 위에서 끝낸 시즌'] : ['선두를 달리는 ' + club, '지켜야 하는 자리에서'])
      : media && pos && media - pos >= 5 ? ['예상을 뒤집은 ' + club, '시즌 전 예상 ' + media + '위, ' + (done ? '결과는 ' : '지금은 ') + pos + '위']
      : media && pos && pos - media >= 5 ? ['기대에 못 미친 ' + club, '시즌 전 예상 ' + media + '위, ' + (done ? '결과는 ' : '지금은 ') + pos + '위']
      : pos && pos > window.YG.objTarget('강등', size, d.table) ? [done ? '버티지 못한 시즌' : '살아남아야 하는 ' + club, (done ? '최종 ' : '현재 ') + pos + '위']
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
    var topG = sq.slice().sort(function (a, b) { return (b.goals || 0) - (a.goals || 0) || (b.apps || 0) - (a.apps || 0); })[0], topA = sq.slice().sort(function (a, b) { return (b.assists || 0) - (a.assists || 0) || (b.apps || 0) - (a.apps || 0); })[0];
    var rated = sq.filter(function (p) { return p.rating && (p.apps || 0) >= Math.max(3, Math.round((s.played || 0) * 0.3)); }).sort(function (a, b) { return b.rating - a.rating; }), mvp = seasonMvpOf(d, rated[0]);
    var young = rated.filter(function (p) { return p.age && p.age <= 21 && p !== mvp; })[0], /* one-aw-v1: one player, one award (the MVP isn't also young player) */ iron = sq.slice().sort(function (a, b) { return (b.minutes || 0) - (a.minutes || 0); })[0];
    var history = !o.full && window.YG.dash ? window.YG.dash.recap(d, mvp) : [];
    // 1 — cover
    var hl = rcHeadline(d), n = (s.won || 0) + (s.drawn || 0) + (s.lost || 0), gd = (s.goalsFor || 0) - (s.goalsAgainst || 0);
    var pst = sh3().poster ? sh3() : null;   // sh3-v1 🎞 극장판 표지: film-poster frame + a credit line (static)
    var cover = '<div class="rc-body rc-cover' + (pst ? ' ysk-poster' : '') + '"><div><span class="rc-kick">' + (pst ? '야고비 극장판 · ' : '') + (done ? '시즌 결산' : '중간 결산') + '</span><h1>' + esc(hl[0]) + '</h1><p class="rc-tag">' + esc(hl[1]) + '</p>' + history.map(function (line) { return '<p class="rc-tag dy-recap">' + esc(line) + '</p>'; }).join('') + (pst ? '<p class="ysk-credit">' + esc(d.club || '') + ' 제공 · ' + (pst.stand ? '응원 ' + esc(pst.stand) + ' · ' : '') + esc(d.season || '') + ' 시즌 · 전 경기 실화</p>' : '')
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
    var rows = xr.map(function (row) { return '<div class="rc-row' + (row.merged ? ' mg' : '') + '">' + row.map(function (q) { var x = q.it, p = byN[cleanName(x.name)] || {}; return '<div class="rc-pl' + (row.merged ? (q.deep ? ' dp' : ' up') : '') + '" data-pid="' + esc(cleanName(x.name)) + '" style="left:' + (q.x != null ? q.x : 50).toFixed(1) + '%">' + rcFace(x.id != null ? x.id : p.id, x.name) + '<b>' + esc(lastName(x.name)) + '</b><small>' + esc(reviewPosition(x.pos) || '') + (p.rating ? ' · ' + num(p.rating, 2) : '') + '</small></div>'; }).join('') + '</div>'; }).join('');
    var shape = xr.slice(0, -1).map(function (r0) { return r0.length; }).reverse().join('-'), shapeOk = xr.length > 2 && shape.split('-').reduce(function (t, v) { return t + (+v); }, 0) === 10;
    var fmName = d.formation && !/^[\d\s-]+$/.test(d.formation) ? d.formation : formLabel(d.formation || (shapeOk ? shape : ''), d.lineup) || '주 선발';
    var awc = function (t, p, big, sub) { return p ? '<div class="rc-awc" data-pid="' + esc(cleanName(p.name)) + '">' + rcFace(p.id, p.name) + '<div><small>' + t + '</small><b>' + esc(cleanName(p.name)) + '</b><span>' + esc(sub) + '</span></div><strong>' + big + '</strong></div>' : ''; };
    var line = function (p) { return (reviewPosition(p.pos) || '') + ' · ' + (p.age || '?') + '세 · ' + (p.apps || 0) + '경기'; };
    var xi = '<div class="rc-body rc-xi"><div class="rc-pitch"><span class="rc-fm">' + esc(fmName) + (bxi ? ' · 시즌 베스트 11' : ' · 가장 많이 쓴 선발') + '</span>' + (rows || '<p class="rc-none" style="text-align:center;color:#fff">선발 명단 기록이 쌓이면 나와요.</p>') + '</div><div class="rc-aw">'
      // poty-v1 (QA 시즌 마무리: 야고비 MVP Laird and FM's club award Fry both read as '올해의 선수'): FM's own award leads; ours says it is our count
      + (function () { var A = (d.awards || []).filter(function (a) { return a && a.winner && /올해의 선수|시즌 최우수|player of the (year|season)/i.test(String(a.name || '')) && !/영|young|팬|fans|국가|international|리그|league/i.test(String(a.name || '')); })[0], p0 = A && byN[cleanName(A.winner)]; if (!A) return ''; return awc('🏆 올해의 선수 · FM 공식 시상', p0 || { name: A.winner }, '🏆', p0 ? line(p0) : String(A.name || '')); })()
      + awc('시즌 MVP · FM 평점' + (d.seasonMvpMin ? ' (' + d.seasonMvpMin + '경기 이상)' : ''), mvp, mvp ? num(mvp.rating, 2) : '', mvp ? line(mvp) : '')
      + (function () { var y = null; try { y = ysMode() ? null : ysMvp(d); } catch (e) { } if (!y) return ''; var same = mvp && cleanName(mvp.name) === cleanName(y.p.name); return awc(same ? '야고비 점수 1위 · 같은 선수!' : '야고비 점수 1위 · 기록으로 본 순위', y.p, num(y.s, 2), y.n + '경기 야고비 점수 평균' + (same ? ' · FM과 의견 일치' : mvp ? ' · FM은 ' + cleanName(mvp.name) : '')); })()
      + awc(leadLabel(sq, topG, 'goals', '득점왕'), topG && topG.goals ? topG : null, topG ? topG.goals + '골' : '', topG ? line(topG) : '')
      + awc(leadLabel(sq, topA, 'assists', '도움왕'), topA && topA.assists ? topA : null, topA ? topA.assists + '도움' : '', topA ? line(topA) : '') + awc('영플레이어 · 21세 이하', young, young ? num(young.rating, 2) : '', young ? line(young) : '')
      + awc('철인 · 최다 출전 시간', iron && iron.minutes ? iron : null, iron ? num(iron.minutes) + '분' : '', iron ? line(iron) : '') + '</div></div>';
    P.push(['베스트 XI · 올해의 선수', xi, 'xi']);
    // rt-one-v1 ②: 시즌 기록 왕 (was FM vs 야고비 best XIs)
    try {
      var LD = rcLeaders(d);
      if (LD.length >= 3) P.push(['시즌 기록 왕', '<div class="rc-body rc-ld" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px">' + LD.slice(0, 6).map(function (L) { var f = L.top[0]; return '<div class="rc-ldc" style="border:1px solid var(--line);border-radius:10px;padding:10px 12px"><span class="rc-kick">' + esc(L.t) + '</span><div style="display:flex;align-items:center;gap:8px;margin-top:6px">' + faceHtml(f.p.id, f.p.name, 'face') + '<b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(cleanName(f.p.name)) + '</b><b style="font-size:26px;color:var(--acc)">' + f.v + '</b></div>' + L.top.slice(1, 3).map(function (q, j) { return '<div style="display:flex;gap:8px;font-size:12.5px;color:var(--muted);margin-top:4px"><span>' + q.r + '위</span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(cleanName(q.p.name)) + '</span><b>' + q.v + '</b></div>'; }).join('') + '</div>'; }).join('') + '</div>', 'bxi']);
    } catch (e) { }
    // 3 — squad in numbers
    var scorers = sq.filter(function (p) { return p.goals > 0; }).length, mins = 0, ageSum = 0, yMin = 0; sq.forEach(function (p) { if (p.minutes > 0 && p.age) { mins += p.minutes; ageSum += p.age * p.minutes; if (p.age <= 21) yMin += p.minutes; } });
    var list = (played.length ? played : sq).slice().sort(function (a, b) { return (b.minutes || 0) - (a.minutes || 0); }).slice(0, o.full ? 60 : port ? 20 : 12);
    const role = p => p.pos || p.poss || (p.keeper ? 'GK' : '');
    list.sort((a,b)=>window.YG.fmRank642(role(a))-window.YG.fmRank642(role(b)) || (b.minutes||0)-(a.minutes||0));
    const known = Number.isFinite, stat = v => known(v) ? String(v) : '–';
    // Detailed review tables use the same three-state column sorting as the book.
    const head = (cls, labels) => '<thead><tr class="'+cls+' hd">'+labels.map(k=>'<th scope="col" tabindex="0">'+k+'</th>').join('')+'</tr></thead>';
    var bestG = Math.max.apply(null, list.map(function (p) { return p.goals || 0; })), bestA = Math.max.apply(null, list.map(function (p) { return p.assists || 0; }));
    var tb = '<div class="rc-body rc-sq"><div class="rc-three">' + rcTile('출전한 선수', played.length + '<u>명</u>', '등록 ' + sq.length + '명 중')
      + rcTile('골을 넣은 선수', scorers + '<u>명</u>', topG && topG.goals ? lastName(topG.name) + '이 팀 득점(모든 대회)의 ' + Math.round(goalShare(d, topG) * 100) + '%' : '')
      + rcTile('뛰는 선수 평균 나이', (mins ? num(ageSum / mins, 1) : '–') + '<u>세</u>', '출전 시간 기준') + rcTile('21세 이하 출전 비중', (mins ? Math.round(yMin * 100 / mins) : 0) + '<u>%</u>', '전체 출전 시간 중') + '</div>'
      + '<table class="rc-card rc-tb rv-records">'+head('rc-tr',['포지션','선수','나이','경기','골','도움','평점','출전 시간'])+'<tbody>'
      + list.map(p=>{
        const name = esc(cleanName(p.name)), id = Number(p.id);
        const valid = Number.isSafeInteger(id) && id>0 && !sq.some(q=>q!==p && Number(q.id)===id && q.name!==p.name);
        const face = '<span aria-hidden="true" class="yb-person">'+rcFace(valid?id:null,p.name)+'</span>';
        const minutes = known(p.minutes) ? '<div class="rc-mb" title="'+p.minutes+'분"><s style="width:'+Math.round(p.minutes*100/maxM)+'%"></s></div>' : '–';
        const score = (v,top) => '<td class="'+(v && v===top?'rc-hi':'')+'">'+stat(v)+'</td>';
        return '<tr class="rc-tr" data-pid="'+name+'"><td><u class="rc-pos g'+reviewGroup(p)+'">'+esc(reviewPosition(role(p)))+'</u></td>'
          + '<td class="n" data-sort="'+name+'"><span class="rv-record-player">'+face+'<b>'+name+'</b></span></td>'
          + '<td>'+stat(p.age)+'</td><td>'+stat(p.apps)+'</td>'+score(p.goals,bestG)+score(p.assists,bestA)
          + '<td>'+rcRt(p.rating)+'</td><td data-sort="'+stat(p.minutes)+'">'+minutes+'</td></tr>';
      }).join('') + '</tbody></table></div>';
    P.push(['선수단 기록', tb, 'squad']);
    // 4 — transfers
    var m = d.market || {}, arr = (m.arrivals || []).slice().sort(function (a, b) { return (b.amount || 0) - (a.amount || 0); }), dep = (m.departures || []).slice().sort(function (a, b) { return (b.amount || 0) - (a.amount || 0); }), capAll = o.full ? 99 : port ? 6 : 7, capOf = function (l) { return l.length <= capAll ? capAll : capAll - 1; };
    var feeOf = function (x) { return x.loan ? '임대' : x.free ? '자유 이적' : x.fee || (x.amount>0 ? moneyRaw(d,x.amount) : '비공개'); };
    var sgBy = {}, sgRows = []; try { sgRows = gradeSignings(d); sgRows.forEach(function (x) { sgBy[cleanName(x.t.player)] = x; }); } catch (e) { sgRows = []; }
    var sgJ = sgRows.filter(function (x) { return x.key !== 'wait' && x.key !== 'gone'; }), sgAvg = sgJ.length ? sgJ.reduce(function (t, x) { return t + x.score; }, 0) / sgJ.length : null;
    var gm = sgAvg == null ? ['–', '아직 평가 전'] : sgAvg >= 4 ? ['S', '이적시장의 신'] : sgAvg >= 3 ? ['A', '협상의 달인'] : sgAvg >= 2 ? ['B', '무난한 단장'] : sgAvg >= 1 ? ['C', '반반 단장'] : sgAvg >= 0 ? ['D', '영수증 확인 필요'] : ['F', '이적시장 흑역사'];
    var sgChip = function (x) { var g = sgBy[cleanName(x.player)], gi = g && gradeInfo[g.key]; return gi ? '<u class="rc-sg ' + (g.score >= 4 ? 'a' : g.score >= 3 ? 'b' : g.score >= 2 ? 'c' : g.score >= 0 ? 'd' : 'e') + '">' + gi[0] + ' ' + esc(gi[1]) + '</u>' : g && g.key === 'wait' ? '<u class="rc-sg w">평가 대기</u>' : ''; };
    var inRow = function (x) { var p = byN[cleanName(x.player)]; return '<div class="rc-li"><b>' + esc(cleanName(x.player)) + sgChip(x) + '</b><strong>' + esc(feeOf(x)) + '</strong><span>' + rcLogo('club', x.clubId) + esc((x.club ? x.club + '에서' : '') + (p ? ' · ' + (p.apps || 0) + '경기 ' + (p.goals || 0) + '골 ' + (p.assists || 0) + '도움' + (p.rating ? ' · 평점 ' + num(p.rating, 2) : '') : '')) + '</span></div>'; };
    var outRow = function (x) { return '<div class="rc-li"><b>' + esc(cleanName(x.player)) + '</b><strong>' + esc(feeOf(x)) + '</strong><span>' + rcLogo('club', x.clubId) + esc(x.club ? (window.YG && window.YG.ro ? window.YG.ro(x.club) : x.club + '행') : '') + '</span></div>'; };
    var bestIn = (sgJ.slice().sort(signOrder)[0] || {}).p;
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
    var lt = T.length ? '<table class="rc-lt rv-records">'+head('rc-lr',['순위','팀','경기','승','무','패','득실','승점'])+'<tbody>'
      + T.map(x=>{
        const g=known(x.gd)?x.gd:known(x.gf)&&known(x.ga)?x.gf-x.ga:null;
        return '<tr class="rc-lr '+zc(x.zone)+(x.mine?' me':'')+'"><td class="rk">'+stat(x.pos)+'</td>'
          + '<td class="n">'+reviewTeam(d,x.team,x.logo)+'</td><td>'+stat(x.played)+'</td><td>'+stat(x.won)+'</td>'
          + '<td>'+stat(x.drawn)+'</td><td>'+stat(x.lost)+'</td><td>'+(g>0?'+':'')+stat(g)+'</td><td class="pt">'+stat(x.points)+'</td></tr>';
      }).join('')+'</tbody></table>' : '<p class="rc-none">리그 순위표를 읽으면 여기에 나와요.</p>';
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

  // GPT-129: one read-only projection for both layouts. Never infer a second XI from a tactic.
  function r3Model(input, o) {
    const list = a => Array.isArray(a) ? a.filter(v => v && typeof v === 'object') : [];
    const key = s => String(cleanName(String(s || '')) || '').trim().toLowerCase();
    const d = Object.assign({}, input), byName = new Map();
    for (const k of ['status','market','records','chart','extras','past']) d[k] = Object.assign({},d[k]||{});
    for (const k of ['table','next','cups','careerSeasons','lineup','awards','clubAwards','sides','trophies','seasonLines']) d[k] = list(d[k]);
    d.table = d.table.filter(t=>t.team).slice().sort((a,b)=>a.pos-b.pos);
    d.careerSeasons = d.careerSeasons.filter(t=>!t.club || key(t.club)===key(d.club));
    d.chart.rounds = list(d.chart.rounds).filter(q=>q.round!=null);
    d.extras.weather = list(d.extras.weather);
    const sq = d.squad = list(d.squad).filter(p=>key(p.name)).map(function(p) {
      const q=Object.assign({},p,{name:String(p.name)});
      if (q.apps!=null && +q.apps===0) q.rating=0;
      byName.set(key(q.name),q);
      return q;
    });
    const mine=d.table.find(t=>t.mine)||d.table.find(t=>key(t.team)===key(d.club))||{};
    // The snapshot may also contain seasons and trophies from a previous club.
    const sameClub=v=>!d.club||!v||key(v)===key(d.club);
    d.seasonLines=d.seasonLines.filter(l=>sameClub(l.club));
    const shelves=list((list(d.trophyRooms)[0]||{}).shelves);
    const current=shelves.map(s=>Object.assign({},s,{wins:list(s.wins).filter(w=>sameClub(w.club))}));
    d.trophyRooms=[{shelves:current}];
    const owns=(nm,y)=>{
      const known=shelves.filter(s=>key(s.name)===key(nm)).flatMap(s=>list(s.wins)).filter(w=>w.season===y&&w.club);
      if (known.length) return known.some(w=>sameClub(w.club));
      const r=d.careerSeasons.find(v=>v.season===y);
      return !r || r.trophies==null || String(r.trophies).split(/,\s*/).some(v=>key(v)===key(nm));
    };
    d.trophies=d.trophies.map(t=>Object.assign({},t,{seasons:Array.isArray(t.seasons)?t.seasons.filter(y=>owns(t.name,y)):[]}));
    const player=p=>p && p.name ? byName.get(key(p.name)) || p : null;
    function slots(ls,which) {
      return list(ls).slice(0,11).map(function(s) {
        const b=s.b, p=player(which ? (b && b.p) : s);
        return {pos:String(reviewPosition(s.pos)||s.pos||'–'),line:s.line,side:s.side,index:s.index,p:p,score:b ? (which==='fm'?b.fmA:b.ysA) : null};
      });
    }
    const best=rcBestXI(d);
    const xi=slots(best||d.lineup), xiTitle=best?'베스트 XI':'기본 선발';
    let fm=[], yg=[], games=[], compFormation='';
    let leaders=[]; try { leaders=rcLeaders(d); } catch(e) { diagNote('recap leaders '+e); }
    function coords(ls) {
      const result=ls.map(()=>[.5,.5]);
      let rows=[];
      try { rows=xiLayout(ls,q=>q); } catch(_) {}
      if(!rows.length) {
        const lv=Array.from(new Set(ls.map(s=>Number(s.line)||0))).sort((a,b)=>b-a);
        rows=lv.map(k=>ls.filter(s=>(Number(s.line)||0)===k).map(it=>({it})));
      }
      rows.forEach((row,j)=>row.forEach((q,i)=>{
        const k=ls.indexOf(q.it);
        if(k<0) return;
        // Keep the game's left/right order, but give even a back five disjoint label areas.
        const x=row.length===1?.5:(i+.5)/row.length;
        const y=rows.length===1?.5:.108+.784*j/(rows.length-1);
        result[k]=[x,y];
      }));
      return result;
    }
    const min=d.seasonMvpMin||Math.max(3,Math.round((d.status.played||mine.played||0)*.30));
    const mvp=seasonMvpOf(d,sq.filter(p=>p.rating>0 && p.apps>=min).sort((a,b)=>b.rating-a.rating)[0]);
    let glory={won:[],stamps:[],moments:{}};
    try { games=seasonGames(d)||[]; } catch(_) {}
    try { glory=Object.assign(glory,rcGlory(d,games)||{}); } catch(_) {}
    const trophies=[], seen=new Set();
    function trophy(name,season) {
      if (!name || !season || seen.has(name+'|'+season)) return;
      seen.add(name+'|'+season);
      let eg={years:[season],line:season+' · '+(d.club||''),mgr:''};
      try {
        const tmp=rcEngrave(d,name,season,(glory.moments||{})[String(name).replace(/\s+/g,'')]);
        if(tmp) eg=tmp;
      } catch(_) {}
      const seasons = d.careerSeasons.filter(c=>String(c.trophies||'').split(/,\s*/).indexOf(name)>=0).map(c=>c.season);
      if (seasons.length) eg=Object.assign({},eg,{years:Array.from(new Set(seasons.concat(eg.years||[],[season]))).sort()});
      if(!eg.line || eg.line===season) eg.line=[season,d.club].filter(Boolean).join(' · ');
      trophies.push({name,season,line:eg.line,mgr:eg.mgr||'',engraving:eg});
    }
    (glory.won||[]).forEach(n=>trophy(n,d.season));
    d.careerSeasons.slice().sort((a,b)=>String(b.season).localeCompare(String(a.season))).forEach(c=>{
      if(c.trophies) String(c.trophies).split(/,\s*/).forEach(n=>trophy(n,c.season));
    });
    list((glory.shelf||{}).items).slice().reverse().forEach(t=>trophy(t.name,t.season));
    current.forEach(s=>s.wins.forEach(w=>{if(w.club)trophy(s.name,w.season);}));
    const money=raw=>{
      if(raw==null || !isFinite(+raw)) return '–';
      const v=moneyRaw(d,+raw);
      if(/^[-−]?£/.test(v) && Math.abs(raw)>=1000000) return (raw<0?'−':'')+'£'+(+((Math.abs(raw)/1000000).toFixed(2)))+'M';
      return v;
    };
    const mk=d.market, xb=window.YG.mods.xbook;
    let returns=0, tx=[];
    ['arrivals','departures'].forEach(function(k,i){
      const rows=list(mk[k]).filter(t=>key(t.player));
      const clean=[], prev=new Map();
      rows.forEach(t=>{
        const back=!!(t.loanReturn || t.returnFromLoan || t.returnedFromLoan || t.loanEnded || t.loanEnd===true || t.isLoanReturn);
        const id=[key(t.player),t.id||'',key(t.club),!!t.loan,back,t.amount==null?'':t.amount].join('|'), time=Date.parse(t.date||'');
        if(prev.has(id) && Math.abs(time-prev.get(id))<=604800000)return;
        prev.set(id,time);
        if(back){returns++;return;}
        const p=byName.get(key(t.player));
        const rating = xb && xb.recapRating ? xb.recapRating(t,i?null:p) :
          +t.rating>0&&+t.rating<=10?+t.rating:(!i&&p&&p.apps>0&&p.rating>0&&p.rating<=10&&(t.id==null||p.id==null||String(t.id)===String(p.id))?+p.rating:null);
        const rec=Object.assign({},t,{player:String(t.player),incoming:!i,rating});
        clean.push(rec);
      });
      mk[k]=clean.sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
      tx=tx.concat(mk[k]);
    });
    const moves=[tx.slice(0,24)];
    if(tx.length>24)moves.push(tx.slice(24,48));
    const m={d,o,sq,mine,xi,xiTitle,fm,yg,compFormation,leaders,coords,mvp,min,glory,trophies,moves,returns,extra:Math.max(0,tx.length-48),money,tx};
    return m;
  }
  function r3Style(){
    try { return localStorage.getItem('yagobi.rc.style')==='data'?'data':'gfx'; } catch(_){return 'gfx';}
  }
  function r3Images(m,width,height){
    const bits=[];
    function image(type,p,x,y,w,h){
      if(![x,y,w,h].every(Number.isFinite) || w<=0 || h<=0)return '';
      let inner='';
      if(type==='face' && p && p.name && /^\d+$/.test(String(p.id))) inner=rcFace(p.id,p.name,'r3-photo');
      if(type==='club' && !m.d.hasCrest && /^\d+$/.test(String(m.mine.logo))) inner=rcLogo('club',m.mine.logo);
      if(type==='club' && m.d.hasCrest) inner='<i class="rc-lg" data-img="/img/crest?v='+encodeURIComponent(m.d.club||'')+'"></i>';
      if(type==='team' && /^\d+$/.test(String(p))) inner=rcLogo('club',p);
      if(type==='comp' && p) inner=rcLogo('comp',String(p));
      if(type==='plate' && p && p.engraving) inner='<span class="rc-eng'+(p.season===m.d.season?' new':'')+'">'+engPlinth(p.engraving,p.season)+'</span>';
      if(inner) bits.push('<span class="r3-slot r3-'+type+'" style="left:'+x*100/width+'%;top:'+y*100/height+'%;width:'+w*100/width+'%;height:'+h*100/height+'%">'+inner+'</span>');
      return '';
    }
    m.image=image;
    return bits;
  }
  // rt-one-v1 ② (jacob 12-18 picked ①②④): page 3 was 'FM vs 야고비' (two best XIs that mostly agree) → 시즌 기록 왕, FM's own season stats only
  const RC_LEAD=[['득점왕','goals','골'],['도움왕','assists','도움'],['키패스','kp','회'],['태클 성공','tkc','회'],['가로채기','int','회'],['선방','sv','회']];
  function rcLeaders(d){
    const sq=Array.isArray(d.squad)?d.squad:[], byId={}, byN={}, val={};
    sq.forEach(p=>{ if(p&&p.id!=null) byId[p.id]=p; if(p&&p.name) byN[cleanName(p.name)]=p; });
    ((d.stats&&Array.isArray(d.stats.players))?d.stats.players:[]).forEach(sp=>{ const p=sp&&((sp.id!=null&&byId[sp.id])||byN[cleanName(sp.name||'')]); if(p) val[cleanName(p.name)]=sp.s||{}; });
    return RC_LEAD.map(([t,k,u])=>({t,u,top:sq.filter(p=>p&&p.name).map(p=>({p,v:Math.round(+(k==='goals'||k==='assists'?p[k]:(val[cleanName(p.name)]||{})[k])||0)})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v||(+b.p.minutes||0)-(+a.p.minutes||0)).slice(0,5).map((x,i,A)=>Object.assign(x,{r:1+A.filter(y=>y.v>x.v).length}))})).filter(L=>L.top.length);   // r: shared rank on a tie
  }
  const R3_KEYS=['cover','xi','bxi','squad','transfer','table','trophy'];
  const LEGACY_CARD_LABELS=['표지','베스트 XI','기록 왕','선수단','영입·방출','순위·대회','수상·기록'];
  // rc3-bxi-skip (Fable FIX-2): a page the user turned off, or FM vs 야고비 before there is a comparison, is left out (its tab greyed, not clickable)
  function r3Skip(m,k){ return !!(m.o.off||{})[k]||(k==='bxi'&&m.leaders.length<3); }
  function r3Pages(d,o) {
    const m=r3Model(d,o), art=o.style!=='data', port=o.shape==='port', w=port?1080:1280, h=port?1350:720;
    const venue=hooks.recapMaterial?.(d.division,state.data);
    const steps=[];
    R3_KEYS.forEach((k,i)=>{
      if(r3Skip(m,k))return;
      steps.push([i+1,0]);
      if(k==='transfer'&&m.moves.length>1)steps.push([5,1]);
    });
    return steps.map(([idx,more],i)=>{
      const overlays=r3Images(m,w,h), title=LEGACY_CARD_LABELS[idx-1]+(more?' · 이어서':'');
      const draw=port?r3Portrait:(art?r3Gfx:r3Data);
      m.venue = idx===1 || idx===7 ? venue : null;
      const body=draw(m,idx,more,i+1,steps.length);
      const base=art?'#091321':'#101215';
      return '<div class="rc-page rc3 '+(port?'port':'land')+' '+(art?'r3-gfx':'r3-data')+'" data-r3="'+R3_KEYS[idx-1]+'"><em>'+esc(title)+'</em><svg class="r3-sheet" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+esc(title)+'" viewBox="0 0 '+w+' '+h+'"><rect width="'+w+'" height="'+h+'" fill="'+base+'"/>'+body+'</svg>'+overlays.join('')+'</div>';
    });
  }

  function r3Gfx(m, idx, continuation, no, total) {
    // Graphic recap. SVG units match the 1280 × 720 community export.
    const ink='#142136',nav='#091321',gold='#ffce72',white='#f5f8fe',silver='#b0c1d7',mint='#61dfc2',blue='#74b9f8',coral='#fa898a',line='#2a3c54';
    const map=(a,f)=>a.map(f).join(''), rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join(''), sum=(a,f)=>a.reduce((s,p)=>s+(+f(p)||0),0);
    const list=a=>Array.isArray(a)?a.filter(Boolean):[], val=(x,unit='')=>x==null||x===''?'–':x+unit, numstr=x=>Number.isFinite(+x)&&x!=null?(+x).toLocaleString('en-US'):'–';
    const rect=(x,y,w,h,c,r=0,b='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${b?`stroke="${b}"`:''}/>`,
      edge=(x,y,X,Y,c=line,w=1)=>`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="${w}"/>`,
      circle=(x,y,r,c,b='none',w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${b}" stroke-width="${w}"/>`,
      path=(d,c,b='none',w=1)=>`<path d="${d}" fill="${c}" stroke="${b}" stroke-width="${w}" stroke-linejoin="round"/>`;
    // Constrain label width by script. Avoid substring splits inside surrogate pairs.
    function text(x,y,s,z=16,c=white,wt=600,a='start',max=0,f='YgLatin,Pretendard,Noto Sans KR,YgLatin,Malgun Gothic,sans-serif') {
      let value=String(s==null?'–':s).slice(0,200).replace(/[\u0000-\u001f]/g,' ').trim();
      // dia-font-v1 (user shot 12-18: 'Šeško' drawn as S + loose ˇ): one composed letter, loose marks mended/dropped (cleanName),
      //   and names with accented Latin letters draw with a full-Latin font first (Hangul still falls through to the Korean fonts)
      try { value=value.replace(/([A-Za-z])([\u02c7\u00a8\u02d8\u02da\u02dc\u00b8\u02db\u02dd\u02c6\u02d9])/g,(m,ch,mk)=>{ const c=(ch+'\u030c\u0308\u0306\u030a\u0303\u0327\u0328\u030b\u0302\u0307'['\u02c7\u00a8\u02d8\u02da\u02dc\u00b8\u02db\u02dd\u02c6\u02d9'.indexOf(mk)]).normalize('NFC'); return c.length===1?c:m; }).normalize('NFC'); if(/[\u00a8\u00b4\u00b8\u02b0-\u02ff\u0300-\u036f]/.test(value)) value=cleanName(value); } catch (e) { }
      if(/[\u00c0-\u024f\u1e00-\u1eff]/.test(value)) f='Segoe UI,Arial,'+f;
      if(max){
        let width=0, out='';
        for(const ch of value){
          let next=width+z*(/[MW@%]/.test(ch) ? .98 : /[il.,\s]/.test(ch) ? .32 : /[A-Z]/.test(ch) ? .75 : /[a-z0-9]/.test(ch) ? .62 : 1);
          if(next>max){out=Array.from(out).slice(0,-1).join('')+'…';break;}
          width=next;out+=ch;
        }
        value=out;
      }
      return `<text x="${x}" y="${y}" fill="${c}" font-family="${f}" font-size="${z}" font-weight="${wt}" text-anchor="${a}">${esc(value)}</text>`;
    }
    const n=(x,y,s,z=24,c=white,a='start',max=0)=>text(x,y,s,z,c,700,a,max,'Bahnschrift,Arial,Noto Sans KR,YgLatin,Malgun Gothic,sans-serif');
    const tag=(x,y,w,h,s,bg=gold,c=ink,z=14)=>rect(x,y,w,h,bg,5)+text(x+w/2,y+h/2+z*.36,s,z,c,700,'middle',w-8);
    const bar=(x,y,w,h,v,c=gold,b=line)=>rect(x,y,w,h,b,h/2)+rect(x,y,w*Math.min(1,Math.max(0,+v||0)),h,c,h/2);
    const empty=(x,y)=>text(x,y,'기록 없음',16,silver,500,'middle');
    const d=m.d,s=d.status||{},T=list(d.table),me=m.mine||{},S=m.sq,players=S.filter(p=>p.apps>0),allTime=players.filter(p=>p.minutes>0).sort((a,b)=>b.minutes-a.minutes);
    const uid='r3g'+idx+continuation, url=k=>'url(#'+uid+k+')';
    const grad=(id,x,y,v='1',w='1')=>`<linearGradient id="${uid+id}" x2="${v}" y2="${w}"><stop stop-color="${x}"/><stop offset="1" stop-color="${y}"/></linearGradient>`;
    const defs='<defs>'+grad('back',m.venue?.back||'#13263c',m.venue?.surface||'#070f1c')+grad('panel',m.venue?.surface||'#172c44',m.venue?.surface||'#0e1e32')+grad('light','#ffe4a8','#e5ac4f','1','.3')+grad('field','#124650','#0b2537','0','1')+grad('hero','#081422','#244662','1','.3')+grad('plate','#ffe5a5','#c99343')+'</defs>';
    const block=(x,y,w,h,b)=>`<g data-block="${x} ${y} ${w} ${h}">${b}</g>`;
    const card=(x,y,w,h,b,c=url('panel'))=>block(x,y,w,h,rect(x,y,w,h,c,m.venue?3:14,m.venue?.edge||'#2a4159')+(m.venue?circle(x+7,y+7,3,m.venue.pin):'')+b);
    const hd=(x,y,t,hint='',r=0)=>rect(x,y-15,4,17,gold,1.5)+text(x+13,y,t,19,white,800,'start',r?r-x-136:0)+(hint?text(r,y,hint,14,silver,500,'end',153):'');
    const initials=s=>{ let v=String(s||'–').trim(); try { v=v.normalize('NFD').replace(/[\u0300-\u036f\u02b0-\u02ff\u00a8\u00b4\u00b8]/g,'').normalize('NFC'); } catch (e) { } return v.split(/\s+/).slice(0,2).map(t=>Array.from(t)[0]).join('').toUpperCase(); };   // dia-font-v1: 'Šeško' → S, so two letters stay
    const surname=p=>p&&p.name?String(p.name).trim().split(/\s+/).pop():'–';
    function photo(kind,item,title,x,y,r,b='#5a7187',bg='#2c405a'){
      m.image(kind,item,x-r,y-r,r*2,r*2);
      const mark=initials(title);
      return circle(x,y,r,bg,b,1.6)+text(x,y+Math.max(4,r*.24),r<12||r<16&&/[^A-Z]/.test(mark)?Array.from(mark)[0]:mark,Math.max(13,r*.66),white,800,'middle');
    }
    const face=(p,x,y,r,b)=>photo('face',p,p.name,x,y,r,b);
    const headings=[d.seasonComplete?'시즌 결산':'시즌 중간 결산','베스트 XI와 올해의 선수','시즌 기록 왕','선수단 기록','영입과 방출'+(continuation?' · 이어서':''),'순위표와 대회 결과','트로피와 시즌 기록'];
    const kick=['SEASON REVIEW','TEAM OF THE SEASON','SEASON LEADERS','SQUAD REPORT','TRANSFER REVIEW','LEAGUE & CUPS','HONOURS & RECORDS'];
    const two=i=>String(i).padStart(2,'0');
    let header=rect(0,0,1280,720,url('back'))+rect(0,0,1280,4,url('light'))+photo('club',null,d.club,64,49,27,gold,ink)
      +text(102,37,kick[idx-1],13,gold,700)+text(101,73,headings[idx-1],29,white,850)+text(1050,40,d.club||'–',19,white,750,'end',320)
      +text(1050,68,[d.season,d.division].filter(Boolean).join('   ·   '),15,silver,600,'end',320)+edge(1076,27,1076,68,'#42536a')+n(1101,55,two(no),32,gold)+n(1147,54,'/ '+two(total),18,silver)
      +rep(total,j=>rect(1103+j*140/total,65,140/total-4,4,j+1===no?gold:'#40516b',1));
    let note='';
    function trend(rounds,x,y,w,h){
      if(!rounds.length)return empty(x+w/2,y+h/2);
      const rank=rounds.some(r=>r.pos>0),data=rounds.filter(r=>rank?r.pos>0:r.points!=null),v=r=>rank?+r.pos:+r.points;
      if(!data.length)return empty(x+w/2,y+h/2);
      const high=Math.max(...data.map(v)),low=Math.min(...data.map(v)),x0=+data[0].round,last=+data[data.length-1].round;
      const X=r=>x+40+(w-66)*(+r.round-x0)/Math.max(1,last-x0),Y=q=>y+7+(h-47)*(rank?q-low:high-q)/Math.max(1,high-low);
      const p=map(data,(r,i)=>`${i?'L':'M'}${X(r)} ${Y(v(r))} `);
      return map([...new Set([low,Math.round((high+low)/2),high])],q=>text(x,Y(q)+5,q+(rank?'위':'점'),13,silver)+edge(x+36,Y(q),x+w-5,Y(q),'#34506a'))
        +`<g opacity=".12">${path(p+`L${X(data[data.length-1])} ${y+h-35}H${X(data[0])}Z`,gold)}</g>`+path(p,'none',gold,3)
        +map(data,(r,i)=>circle(X(r),Y(v(r)),i===data.length-1?5:data.length>25?2:4,i===data.length-1?gold:nav,gold,2)
          +(i===data.length-1||(!i||!(i%Math.ceil(data.length/9)))&&X(data[data.length-1])-X(r)>38?n(X(r),y+h-6,r.round+'R',14,silver,'middle'):''));
    }

    function cover(){
      const played=me.played??s.played,rank=me.pos||s.position,pts=me.points??s.points,rem=s.remaining;
      const pos=T.findIndex(p=>p.mine||p===me),slice=T.slice(Math.max(0,pos-2),Math.max(0,pos-2)+3),up=T.filter(p=>p.zone==='up').pop(),leader=T[0];
      const line=up&&pts!=null&&up.points>pts?up:leader, gap=line&&pts!=null&&line.points!=null?line.points-pts:null;
      let lead=d.seasonComplete?'최종 순위':rank===1?'리그 선두':gap!=null&&gap>=0?(line===up?'자동 승격권과':'선두와'):'리그 현황';
      let sub=d.seasonComplete||rank===1?val(rank,'위'):gap!=null&&gap>=0?gap+'점 차':val(played,'경기');
      const wdl=['won','drawn','lost'].map(k=>me[k]??s[k]),games=sum(wdl,v=>v),colors=[mint,silver,coral];
      let hero=tag(66,128,138,28,'리그 '+val(played,'경기'))+text(221,148,d.media?'시즌 전 예상 '+d.media+'위':d.division,15,silver,550,'start',300)
        +text(65,211,lead,43,white,900)+text(354,211,sub,43,gold,900,'start',237)+edge(68,245,578,245,'#374c60');
      hero+=map([[d.seasonComplete?'최종 순위':'현재 순위',rank,'위'],['승점',pts,'점'],[d.seasonComplete?'경기 수':'남은 경기',d.seasonComplete?played:rem,'경기']],([k,v,unit],i)=>{
        const x=68+i*178,z=String(val(v)).length>2?57:76;
        return text(x,287,k,17,silver)+n(x-2,373,val(v),z,i?white:gold)+text(x+String(val(v)).length*z*.56+4,371,unit,21,i?white:gold,700)+(i?edge(x-25,273,x-25,376,'#364352'):'');
      });
      const seq=String(s.form||'').toUpperCase().replace(/[^WDL]/g,'').slice(-6);
      hero+=edge(627,130,627,383,'#344d66')+photo('club',null,d.club,789,256,99,gold,'#17293c')+text(929,190,d.club||'–',29,white,800,'start',291)+text(929,226,d.division||'–',18,silver,600,'start',287)+edge(929,249,1213,249,'#476079')+text(929,284,seq?'최근 '+seq.length+'경기':'시즌',16,silver);
      hero+=seq?form(929,304,seq,37,8):text(929,334,d.season||'–',27,gold,700);
      const rs=list((d.chart||{}).rounds).filter(r=>Number.isFinite(+r.round)&&(+r.pos>0||Number.isFinite(+r.points))).slice(-80);
      let a=card(36,100,1208,316,hero,url('hero'))+card(36,432,540,222,hd(59,471,rs.some(r=>r.pos>0)?'시즌 순위 변화':'시즌 승점 변화',rs.length?rs[0].round+'~'+rs[rs.length-1].round+'라운드':'',551)+trend(rs,60,497,495,134));
      let ring=circle(678,562,51,'none',line,13),offset=0,length=2*Math.PI*51;
      if(games&&wdl.every(v=>v!=null)){
        ring+=map(wdl,(v,i)=>{const arc=length*v/games;let out=`<circle cx="678" cy="562" r="51" fill="none" stroke="${colors[i]}" stroke-width="13" transform="rotate(-90 678 562)" stroke-dasharray="${Math.max(0,arc-1.5)} ${length}" stroke-dashoffset="${-offset}"/>`;offset+=arc;return out});
      }
      ring+=n(678,570,games&&wdl.every(v=>v!=null)?(100*wdl[0]/games).toFixed(1)+'%':'–',24,white,'middle')+map(['승','무','패'],(f,i)=>circle(771,528+i*34,4.6,colors[i])+text(787,534+i*34,f,16,silver)+n(873,536+i*34,val(wdl[i]),23,white,'end'));
      a+=card(592,432,310,222,hd(614,471,'리그 승률')+ring);
      a+=card(918,432,326,222,hd(941,471,'리그 순위','승점',1219)+(slice.length?map(slice,(t,i)=>{
        const y=515+i*53,c=t.mine||t===me?gold:white;
        return (t.mine||t===me?rect(934,y-28,294,45,'#463c2b',7):'')+n(949,y+2,val(t.pos),20,c)+text(985,y,t.team,17,c,700,'start',164)+n(1212,y+3,val(t.points),24,c,'end');
      }):empty(1081,566)));
      note=[d.division,d.seasonComplete?'시즌 종료':'시즌 진행 중',played!=null?played+'경기 완료':''].filter(Boolean).join('   ·   ');
      return a;
    }
    function form(x,y,seq,w,gap){
      return map(Array.from(seq),(s,i)=>tag(x+i*(w+gap),y,w,w,s==='W'?'승':s==='D'?'무':'패',s==='W'?mint:s==='D'?silver:coral,ink,15));
    }
    function pitch(x,y,w,h,slots,flags,accent){
      const cx=x+w/2,cy=y+h/2,g='#49767c',a=w*.47;
      let out=rect(x,y,w,h,url('field'))+rep(6,i=>rect(x,y+h*i/6,w,h/12,'#17505a'))+rect(x+14,y+14,w-28,h-28,'none',1,g)+edge(x+14,cy,x+w-14,cy,g,1.5)+circle(cx,cy,h*.126,'none',g,1.6)+circle(cx,cy,2.7,g);
      out+=rep(2,i=>rect(cx-a/2,i?y+h-14-h*.16:y+14,a,h*.16,'none',0,g)+rect(cx-a/4,i?y+h-14-h*.065:y+14,a/2,h*.065,'none',0,g)+rect(cx-w*.07,i?y+h-14:y+7,w*.14,7,'none',0,g));
      if(!slots.length)return out+empty(cx,cy);
      const points=m.coords(slots), rows=new Set(points.map(p=>p[1])).size;
      const fh=rows>6?21:flags?23:26,step=h*.784/Math.max(1,rows-1);
      const r=Math.min(flags?21:27,Math.max(9,Math.floor((step-fh-9)/2)));
      out+=map(slots,(sl,i)=>{
        const [fx,fy]=points[i],same=points.filter(p=>fy===p[1]),width=Math.min(flags?118:142,Math.floor(w/same.length)-8);
        const X=x+Math.min(w-width/2-3,Math.max(width/2+3,w*fx)),Y=y+Math.min(h-42,Math.max(40,h*fy));
        const top=Y-10+r,p=sl.p,hot=flags?flags[i]:p&&m.mvp&&p.name===m.mvp.name;
        if(width<79)return tag(X-width/2,Y-12,width,24,sl.pos,hot?accent:ink,hot?ink:white,13);
        let a=hot?circle(X,Y-10,r+4,'none',accent,2.3):'';
        a+=p?face(p,X,Y-10,r-1,hot?accent:'#79a6ac'):circle(X,Y-10,r-1,'#173642','#5b8589')+n(X,Y-5,'–',15,silver,'middle');
        return a+rect(X-width/2,top,width,fh,hot?accent:'#102234',4,hot?accent:'#42707c')+n(X-width/2+17,top+fh*.72,String(sl.pos||'').slice(0,3),13,hot?ink:mint,'middle')
          +edge(X-width/2+34,top+5,X-width/2+34,top+fh-5,hot?'#847647':'#456977')+text(X+17,top+fh*.72,surname(p),flags?14:15,hot?ink:white,700,'middle',width-39);
      });
      return out;
    }
    function best(){
      const p=m.mvp;
      let a=card(36,100,677,554,hd(59,138,m.xiTitle||'베스트 XI',formLabel(d.formation,d.lineup),686)+pitch(50,156,649,484,m.xi,null,gold));
      let h=tag(753,125,121,30,'올해의 선수');
      if(p){
        const first=String(p.name).trim().split(/\s+/).slice(0,-1).join(' ');
        h+=face(p,1118,241,100,gold)+text(752,206,first,27,white,700,'start',248)+text(751,252,surname(p),35,white,800,'start',251)
          +text(753,290,[reviewPosition(p.pos),val(p.apps,'경기'),numstr(p.minutes)+'분'].filter(Boolean).join(' · '),16,silver,600,'start',264)
          +map(['평점','득점','도움'],(k,i)=>{let x=752+[0,110,190][i];return text(x,328,k,14,silver)+n(x,366,[p.rating?(+p.rating).toFixed(2):'–',val(p.goals),val(p.assists)][i],32,i?white:gold)});
      }else h+=empty(987,248);
      a+=card(729,100,515,285,h,url('hero'));
      const score=q=>(+q.goals||0)+(+q.assists||0),top=players.filter(q=>score(q)>0).sort((a,b)=>score(b)-score(a)).slice(0,4);
      let b=hd(752,443,'공격 포인트 상위 선수')+circle(1103,437,5,gold)+text(1115,442,'득점',14,silver)+circle(1163,437,5,mint)+text(1175,442,'도움',14,silver)+edge(752,463,1221,463);
      b+=top.length?map(top,(q,i)=>{
        const y=497+i*41,fac=252/score(top[0]),gw=fac*(q.goals||0);
        return face(q,767,y-5,14)+text(791,y,surname(q),15,white,700,'start',90)+rect(886,y-10,252,10,line,2)+rect(886,y-10,gw,10,gold,1)+rect(886+gw,y-10,fac*(q.assists||0),10,mint,1)+n(1175,y+2,q.goals||0,18,gold,'end')+n(1216,y+2,q.assists||0,18,mint,'end');
      }):empty(987,559);
      note='모든 대회   ·   '+(m.xiTitle||'베스트 XI')+(p?'   ·   올해의 선수는 '+m.min+'경기 이상 출전한 선수 중 평점 1위':'');
      return a+card(729,401,515,253,b);
    }

    function compare(){
      const L=m.leaders.slice(0,6);
      note='선수단 시즌 기록 (FM 기록 그대로)   ·   부문마다 1–3위';
      return map(L,(Q,i)=>{
        const x=36+(i%3)*407,y=100+Math.floor(i/3)*284,w=394,h=270,[a,...rest]=Q.top;
        return card(x,y,w,h,rect(x+20,y+20,4,20,gold,1)+text(x+33,y+37,Q.t,19,white,800)
          +face(a.p,x+58,y+104,36,gold)+text(x+108,y+98,a.p.name,21,white,800,'start',w-200)+text(x+108,y+124,[reviewPosition(a.p.pos),a.p.apps?a.p.apps+'경기':''].filter(Boolean).join('  ·  '),14,silver,600,'start',w-200)
          +n(x+w-24,y+116,a.v,44,gold,'end')+text(x+w-24,y+140,Q.u,14,silver,600,'end')+edge(x+20,y+164,x+w-20,y+164)
          +map(rest.slice(0,2),(q,j)=>{const Y=y+202+j*40;return text(x+22,Y,q.r+'위',14,silver,600)+text(x+64,Y,q.p.name,17,white,700,'start',w-150)+n(x+w-24,Y,q.v,20,white,'end')})
          +(rest.length?'':text(x+w/2,y+222,'2위 기록 없음',15,silver,500,'middle')));
      });
    }
    function squad(){
      const top=allTime[0],aged=S.filter(p=>p.age>0),ages=[0,0,0,0],counts={GK:0,CB:0,LB:0,RB:0,DM:0,CM:0,AM:0,LW:0,RW:0,ST:0};
      aged.forEach(p=>ages[p.age<=21?0:p.age<=25?1:p.age<=29?2:3]++);
      S.forEach(p=>{
        let k=String(p.pos||'').toUpperCase();
        try{k=String(posName(k)||k)}catch(_){}
        const group=/^GK/.test(k)?'GK':/^((L|R)WB|LB|RB|DL|DR)$/.test(k)?(/L/.test(k)?'LB':'RB'):/^(CB|DC|SW)/.test(k)?'CB':/^(DM|CDM)/.test(k)?'DM':/^(AML|LW|LM|ML)/.test(k)?'LW':/^(AMR|RW|RM|MR)/.test(k)?'RW':/^(AM|CAM)/.test(k)?'AM':/^(CM|LCM|RCM|MC)/.test(k)?'CM':/^(ST|CF|F)/.test(k)?'ST':'';
        if(group)counts[group]++;
      });
      let a=text(57,132,'최다 출전 시간',15,gold,700);
      if(top){
        const parts=top.name.split(' ');
        a+=text(57,169,parts.slice(0,-1).join(' '),18,white,700,'start',161)+text(57,204,surname(top),25,white,800,'start',170)+n(57,254,numstr(top.minutes)+'분',33,gold,'start',179)+face(top,301,191,68,gold);
      }else a+=empty(212,202);
      a+=edge(57,278,367,278,'#436078')+hd(57,314,'포지션별 인원',S.length?S.length+'명':'–',367);
      const max=Math.max(...Object.values(counts));
      a+=map(['LW','ST','RW','DM','CM','AM','LB','CB','RB','GK'],(k,i)=>{
        const x=57+i%3*105,y=333+Math.floor(i/3)*39,v=counts[k],w=i===9?310:100,hi=max&&v===max;
        return rect(x,y,w,34,hi?mint:v?'#245362':'#21384c',5)+n(x+w/2-10,y+23,k,15,hi?ink:white,'middle')+n(x+w/2+21,y+23,S.length?v:'–',18,hi?ink:white,'middle');
      });
      a+=hd(57,524,'나이 분포',aged.length?'평균 '+(sum(aged,p=>p.age)/aged.length).toFixed(1)+'세':'–',367);
      let xx=57;
      a+=map(ages,(v,i)=>{
        const x=57+i*81,c=[gold,mint,blue,coral][i],width=aged.length?312*v/aged.length:0;
        const b=rect(xx,546,Math.max(0,width-2),12,c,1)+text(x,591,['21세 이하','22~25세','26~29세','30세 이상'][i],14,silver)+text(x,628,aged.length?v+'명':'–',19,c,750);
        xx+=width;return b;
      });
      const left=card(36,100,352,554,a,url('hero')),ids=allTime.slice(0,40),rows=Math.max(10,Math.ceil(ids.length/2)),dy=442/rows;
      let b=hd(424,141,'출전 시간 순',ids.length?ids.length+'명  ·  모든 대회':'',1218)+edge(424,161,1218,161,'#334b64')+edge(820,181,820,638,'#334b64');
      b+=rep(2,j=>{
        const x=424+j*413;
        return text(x,191,'선수',14,silver)+text(x+307,191,'출전 시간 (분)',14,silver,600,'end')+text(x+375,191,'경기',14,silver,600,'end')
          +map(ids.slice(j*rows,(j+1)*rows),(p,i)=>{
            const y=200+dy*(i+.5),c=!i&&!j?gold:white;
            return face(p,x+16,y,Math.min(15,dy*.40))+text(x+42,y+5,surname(p),15,c,650,'start',100)+bar(x+146,y-4,100,8,p.minutes/top.minutes,c===gold?gold:blue)
              +n(x+309,y+6,numstr(p.minutes),17,c,'end')+n(x+374,y+6,val(p.apps),17,silver,'end');
          });
      });
      if(!ids.length)b+=empty(604,422)+empty(1025,422);
      const youth=sum(allTime,p=>p.age>0&&p.age<=21?p.minutes:0),pct=top&&allTime.every(p=>p.age>0)?(100*youth/sum(allTime,p=>p.minutes)).toFixed(1)+'%':'–';
      if(ids.length&&ids.length<rows*2&&dy>=40)b+=rect(837,599,379,39,'#223953',5)+text(852,625,'21세 이하 출전 시간 비중',15,white)+n(1202,626,pct,20,gold,'end');
      note='등록 '+S.length+'명   ·   출전 '+players.length+'명   ·   출전 시간 기록 '+allTime.length+'명'+(ids.length<allTime.length?' 중 상위 '+ids.length+'명 표시':'')+'   ·   21세 이하 출전 시간 비중 '+pct;
      return left+card(400,100,844,554,b);
    }
    function market(){
      const all=m.moves[continuation]||[],mk=d.market||{},inN=list(mk.arrivals).length,outN=list(mk.departures).length;
      let top=map([['영입 지출',mk.paid,'영입 '+inN+'명'],['방출 수입',mk.received,'방출 '+outN+'명'],[mk.netRaw<0?'순수입':'순지출',mk.net,'장부 기준'],['남은 이적 예산',mk.transferBudget,'시즌 초 '+val(mk.transferBudgetStart)]],([k,v,h],i)=>{
        const x=36+305*i;
        return rect(x,100,293,104,i===2?'#353328':url('panel'),13,'#2a4159')+text(x+19,133,k,16,i===2?gold:silver)+n(x+18,183,val(v),String(v).length>7?24:32,i===2?gold:white,'start',157)+text(x+275,180,h,14,silver,550,'end',108);
      });
      const incoming=all.filter(p=>p.incoming),out=all.filter(p=>!p.incoming),cols=Math.max(incoming.length,out.length)<=12?[incoming,out]:[all.slice(0,12),all.slice(12)];
      const mode=p=>p.loan?'임대':p.free?'자유 이적':p.fee||(p.amount!=null?m.money(p.amount):'–');
      const ledger=map(cols,(rows,j)=>{
        const x=36+362*j,compact=rows.length>5,inc=rows.filter(p=>p.incoming).length,outgoing=rows.length-inc,dy=Math.min(99,392/Math.max(1,rows.length));
        const title=inc&&outgoing?'영입 '+inc+'명 · 방출 '+outgoing+'명':rows.length?(inc?'영입 ':'방출 ')+rows.length+'명':j?'방출':'영입';
        return hd(x+4,246,title)+(rows.length?map(rows,(p,i)=>{
          const y=263+i*dy,h=dy-(compact?3:8),fg=p.incoming?gold:blue,amount=mode(p);
          let a=rect(x,y,348,h,'#13263b',compact?4:9,'#294057');
          if(compact)return a+text(x+10,y+h/2+5,p.incoming?'영입':'방출',13,fg,700)+text(x+51,y+h/2+5,p.player,14,white,700,'start',179)+text(x+336,y+h/2+5,amount,14,fg,700,'end',99);
          const person=S.find(q=>q.name===p.player&&q.id===p.id);
          a+=person?face(person,x+36,y+h/2,21,fg):photo('team',p.clubId,p.club||p.player,x+36,y+h/2,21,fg);
          return a+text(x+72,y+h/2-5,p.player,16,white,700,'start',172)+text(x+72,y+h/2+20,[p.club,String(p.date||'').slice(-5).replace('-','.')].filter(Boolean).join(' · '),14,silver,550,'start',172)
            +text(x+334,y+h/2+6,amount,16,fg,700,'end',87);
        }):empty(x+174,439));
      });
      const dots=m.tx.filter(p=>p.incoming&&p.rating>0&&p.amount!=null&&isFinite(+p.amount)),fees=list(mk.arrivals).filter(p=>p.amount>0).sort((a,b)=>b.amount-a.amount);
      let chart=hd(785,263,'영입 이적료와 평점');
      if(dots.length){
        const hi=Math.max(...dots.map(p=>+p.rating))+.15,lo=Math.min(...dots.map(p=>+p.rating))-.15,max=Math.max(1,...dots.map(p=>p.amount));
        const X=q=>841+q/max*343,Y=v=>546-(v-lo)*222/(hi-lo);
        chart+=circle(1059,258,5,gold)+text(1072,263,'유상',14,silver)+circle(1131,258,5,mint)+text(1144,263,'이적료 0',14,silver);
        const best=dots.reduce((a,b)=>a.rating>b.rating?a:b);
        chart+=text(785,297,'최고 평점  ·  '+best.player+'  '+(+best.rating).toFixed(2),15,white,600,'start',428);
        chart+=rep(5,i=>{let t=lo+i*(hi-lo)/4;return n(826,Y(t)+5,t.toFixed(2),14,silver,'end')+edge(841,Y(t),1193,Y(t),'#39506a')});
        chart+=rep(3,i=>n(X(max*i/2),579,m.money(max*i/2),14,silver,'middle',125));
        chart+=map(dots,p=>circle(X(p.amount),Y(+p.rating),6,p.amount?gold:mint,nav,1.5));
      }else{
        chart+=text(1218,263,'기록 없음',14,silver,500,'end')+edge(784,287,1221,287)+text(785,324,'개별 영입 이적료',17,white,700);
        chart+=fees.length?map(fees.slice(0,5),(p,i)=>{
          const y=375+46*i;return text(785,y,p.player,15,white,650,'start',155)+bar(949,y-10,143,9,p.amount/fees[0].amount,gold)+n(1218,y,p.fee||m.money(p.amount),17,gold,'end',109);
        }):empty(996,436);
      }
      chart+=edge(784,594,1220,594)+text(785,629,'임대 복귀',15,silver)+text(1218,629,m.returns?m.returns+'명':'기록 없음',15,white,600,'end');
      note=['장부 기준 순액 '+val(mk.net),mk.arrivalsTotal?'영입 명세 합계 '+mk.arrivalsTotal:'',mk.departuresTotal?'방출 명세 합계 '+mk.departuresTotal:'',m.extra?'추가 '+m.extra+'건은 이적 장부에서 확인':''].filter(Boolean).join('   ·   ');
      return block(36,100,1208,104,top)+block(36,222,710,432,ledger)+card(761,222,483,432,chart);
    }

    function league(){
      const teams=T.slice(0,40),rows=Math.max(12,Math.ceil(teams.length/2)),dy=449/rows;
      let a=hd(59,141,d.division||'리그 순위표',T.length?T.length+'팀':'',766)+edge(59,160,767,160,'#436078')+edge(413,180,413,637,'#436078');
      a+=rep(2,j=>{
        const x=57+j*364;
        return map(['순위','구단','승점','득실차'],(q,k)=>text(x+[0,51,270,343][k],190,q,14,silver,600,k<2?'start':'end'))
          +map(teams.slice(j*rows,(j+1)*rows),(p,i)=>{
            const top=198+i*dy,y=top+dy*.5+6,mine=!!p.mine||p===me,c=mine?gold:white,hasLogo=p.logo!=null;
            const logo=hasLogo?photo('team',p.logo,p.team,x+61,y-6,Math.min(11,dy*.4)):'';
            return rect(x-4,top,350,dy-2,mine?'#47402c':i%2?'#17283c':'#1d324a',3)
              +n(x+24,y,val(p.pos),16,mine?gold:silver,'end')+logo+text(x+(hasLogo?80:51),y,p.team,15,c,mine?800:550,'start',hasLogo?144:172)
              +n(x+270,y,val(p.points),18,c,'end')+n(x+343,y,p.gd>0?'+'+p.gd:val(p.gd),16,mine?gold:silver,'end');
          });
      });
      if(!teams.length)a+=empty(411,414);
      const recent=String(s.form||'').toUpperCase().replace(/[^WDL]/g,'').slice(-6);
      let b=hd(825,141,'최근 '+(recent.length?recent.length+'경기':'경기'))+(recent?form(1225-36*recent.length,117,recent,30,6):text(1222,140,'기록 없음',14,silver,500,'end'))+edge(825,167,1221,167,'#40536b');
      const months=list((d.extras||{}).weather).filter(w=>w.month&&w.record).slice(-3);
      b+=hd(825,203,'월별 전적')+map(['승','무','패'],(v,i)=>circle(1083+50*i,198,4,[mint,silver,coral][i])+text(1093+50*i,203,v,14,silver));
      b+=months.length?map(months,(w,i)=>{
        const y=238+i*37,t=String(w.record),a=['승','무','패'].map(k=>+(t.match(new RegExp('(\\d+)\\s*'+k))||[])[1]||0);
        let X=896;
        return text(825,y,w.month,15,white,650,'start',63)+map(a,(v,j)=>{
          const len=208*v/Math.max(1,sum(a,q=>q)),z=rect(X,y-11,Math.max(0,len-2),11,[mint,silver,coral][j],2);X+=len;return z;
        })+text(1221,y,t,15,white,650,'end',111);
      }):empty(1022,273);
      b+=edge(825,338,1221,338,'#40536b')+hd(825,373,'컵 대회',d.cups.length?d.cups.length+'개 대회':'',1222);
      const cupRows=d.cups.slice(0,3);
      b+=cupRows.length?map(cupRows,(q,i)=>{
        const y=404+i*33;
        return photo('comp',q.name,q.name,839,y-5,13)+text(864,y,q.name,15,white,650,'start',171)+text(1222,y,q.outcome||'기록 없음',16,q.winner?gold:silver,700,'end',169);
      }):empty(1022,442);
      b+=edge(825,491,1221,491,'#40536b')+hd(825,527,d.seasonComplete?'최근 경기':'다음 경기');
      const fixtures=(d.seasonComplete?list(d.recent).filter(q=>q.comp===d.division||d.cups.some(c=>c.name===q.comp)):d.next).slice(0,3);
      b+=fixtures.length?map(fixtures,(q,i)=>{
        const y=560+i*34;
        return n(825,y,q.date?String(q.date).slice(-5).replace('-','.'):'–',16,gold)+text(898,y,q.opp,16,white,700,'start',168)
          +text(1115,y,q.home==null?'–':q.home?'홈':'원정',14,silver,600,'end')
          +text(1222,y,d.seasonComplete?val(q.gf)+' – '+val(q.ga):val((T.find(t=>t.team===q.opp)||{}).pos,'위'),16,white,750,'end');
      }):empty(1022,595);
      note=[T.length>teams.length?'상위 '+teams.length+'팀 표시':'',s.played!=null?'리그 '+s.played+'경기 기준':'',months.length?'월별 전적은 기록이 있는 구간만 표시':''].filter(Boolean).join('   ·   ');
      return card(36,100,756,554,a)+card(804,100,440,554,b);
    }
    function honours(){
      const trophy=m.trophies[0],log=d.careerSeasons.filter(c=>c.season!==d.season).sort((a,b)=>String(a.season).localeCompare(String(b.season))).slice(-3);
      const history=log.concat(d.season?[{season:d.season,division:d.division,position:val(me.pos||s.position,'위'),outcome:d.seasonComplete?'시즌 종료':'진행 중'}]:[]);
      let a=text(250,138,'CLUB HONOURS',14,gold,700,'middle');
      if(trophy){
        a+=photo('comp',trophy.name,trophy.name,250,245,84,gold,'#24364c')+text(250,387,trophy.name,23,white,800,'middle',380);
        a+=rect(73,408,354,77,url('plate'),7,'#ce9b4e')+rect(81,415,338,63,'none',2,'#986421');
        a+=text(250,442,trophy.line||trophy.season,17,'#3a240e',800,'middle',316)+text(250,467,trophy.mgr||[trophy.name,'우승'].join(' · '),14,'#462910',700,'middle',311);
        m.image('plate',trophy,134,332,232,25);
      }else{
        a+=photo('club',null,d.club,250,262,89,gold,'#24364c')+text(250,393,'우승 기록 없음',17,silver,700,'middle')+text(250,453,d.club,22,white,800,'middle',352);
      }
      const stamps=list(m.glory.stamps).slice(0,3);
      if(!stamps.length)log.slice().reverse().forEach(c=>{if(c.outcome&&stamps.length<3)stamps.push([c.season,c.outcome].join('  ·  '))});
      a+=edge(65,501,434,501,'#48647e')+text(250,529,'시즌 도장',15,silver,650,'middle');
      a+=stamps.length?map(stamps,(p,i)=>tag(94,541+i*34,312,28,String(p),i?'#1a4b50':'#504329',i?mint:gold)):empty(250,593);
      const most=(key)=>players.filter(p=>p[key]>0).sort((a,b)=>b[key]-a[key])[0];
      const leaders=[];
      function add(p,title,info){if(p&&!leaders.some(q=>q.p===p)&&leaders.length<3)leaders.push({p,title,info})}
      add(m.mvp,'올해의 선수',m.mvp?'평점 '+(+m.mvp.rating).toFixed(2):'');
      const g=most('goals'),b=most('assists'),l=allTime[0],j=most('apps');
      add(b,leadLabel(players,b,'assists','최다 도움'),b?b.assists+'도움':'');
      add(l,'최다 출전 시간',l?numstr(l.minutes)+'분':'');
      add(g,leadLabel(players,g,'goals','최다 득점'),g?g.goals+'골':'');
      add(j,'최다 출전',j?j.apps+'경기':'');
      let stats=hd(505,142,'이번 시즌 구단 수상');
      stats+=leaders.length?map(leaders,({p,title,info},i)=>{
        const X=498+729*(i+.5)/leaders.length;
        return (i?edge(498+729*i/leaders.length,169,498+729*i/leaders.length,370,'#384a60'):'')+circle(X,224,64,i?'#20374b':'#433a30')+face(p,X,224,57,i?'#63839d':gold)
          +text(X,311,title,15,i?silver:gold,700,'middle')+text(X,340,p.name,18,white,700,'middle',222)+text(X,373,info,19,i?mint:gold,800,'middle');
      }):empty(860,260);
      let timeline=hd(505,452,'구단 시즌별 성적',history.length?'최근 '+history.length+'시즌':'',1219);
      if(history.length){
        const span=727/history.length;
        timeline+=edge(498+span/2,526,1225-span/2,526,'#425b70',3)+map(history,(q,i)=>{
          const X=498+span*(i+.5),c=q.season===d.season?mint:q.trophies?gold:white;
          return n(X,490,q.season,18,c,'middle',161)+circle(X,526,12,'#192f43',c,2)+circle(X,526,5,c)+text(X,571,q.division||'–',15,silver,600,'middle',span-15)
            +text(X,610,q.position||'–',25,c,900,'middle',span-20)+text(X,639,q.outcome||'–',15,c,600,'middle',span-10);
        });
      }else timeline+=empty(862,546);
      note=m.trophies.length?'우승 기록 '+m.trophies.length+'건   ·   '+m.trophies.slice(0,3).map(q=>q.season+' '+q.name).join('   /   '):'구단 기록 기준';
      return card(36,100,429,554,a,url('hero'))+card(481,100,763,296,stats)+card(481,412,763,242,timeline);
    }
    const content=[cover,best,compare,squad,market,league,honours][idx-1]();
    const footer=edge(36,672,1244,672)+text(36,700,d.gameDate?String(d.gameDate).replace(/-/g,'.')+' 기준':'시즌 결산',14,silver,550,'start',141)
      +edge(181,687,181,701,'#405168')+text(196,700,note,14,silver,550,'start',855)+n(1244,699,'Made with Yagobi',16,white,'end');
    return defs+header+content+footer;
  }

  function r3Data(m, idx, continuation, no, total) {
    const bg=m.venue?.back||'#101215',panel=m.venue?.surface||'#191c20',head='#26292e',h2='#1e2126',line=m.venue?.edge||'#363a40',row='#1e2125',light='#f2f3f5',txt='#dce0e6',mut='#aab1bc',dim='#919aa6',gold='#f3cb6b',wg='#38332a',green='#77daa4',red='#ff9390',pos='#1d332b',neg='#372427',gb='#243e33',barbg='#363b42',steel='#8b99aa',sep='#30343a',thin='#2a2e33';
    const L=18,R=1262,Y=103,B=683,W=1244,H=580,gutter=10;
    const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join(''),map=(a,f)=>a.map(f).join(''),sum=(a,k)=>a.reduce((t,p)=>t+value(typeof k==='function'?k(p):p[k]),0),fmt=v=>typeof v==='number'?v.toLocaleString('en-US'):v;
    const rr=(x,y,w,h,c,r=0,stroke='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${stroke?`stroke="${stroke}" stroke-width="1"`:''}/>`,ln=(x,y,X,Y,c=line,w=1,e='')=>`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="${w}" ${e}/>`,ci=(x,y,r,c,sc='',w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${sc?`stroke="${sc}" stroke-width="${w}"`:''}/>`,pa=(d,c,sc='',w=1)=>`<path d="${d}" fill="${c}" ${sc?`stroke="${sc}" stroke-width="${w}"`:''}/>`;
    const str=(x,y,s,z=14,c=txt,b=0,a='start',f='YgLatin,Pretendard, Noto Sans KR, YgLatin,Malgun Gothic, sans-serif',l=0)=>`<text x="${x}" y="${y}" font-family="${f}" font-weight="${b?700:400}" font-size="${z}" text-anchor="${a}" letter-spacing="${l}" fill="${c}">${esc(label(s))}</text>`;
    const t=(x,y,s,c=txt,b=0,a='start',z=14)=>str(x,y,s,z,c,b,a,'YgLatin,Pretendard, Noto Sans KR, YgLatin,Malgun Gothic, sans-serif',-.2),u=(x,y,s,c=mut,b=0,a='start')=>t(x,y,s,c,b,a,13),
    n=(x,y,s,c=txt,b=0,a='end',z=14)=>str(x,y,s,z,c,b,a,'Consolas, monospace',0),
    en=(x,y,s,c=txt,b=0,a='start',z=14,l=0)=>str(x,y,s,z,c,b,a,'Arial',l),
    sm=(x,y,s,c=mut,a='start')=>en(x,y,s,c,1,a,13,.65),
    rt=(x,y,s,c=txt,b=0,z=14)=>t(x,y,s,c,b,'end',z);
    const num=(x,y,v,c=txt,b=0)=>n(x,y,fmt(v),c,b);
    const pbox=(x,y,w,h,title,meta='',mc=mut)=>rr(x+.5,y+.5,w-1,h-1,panel,3,line)+rr(x+1,y+1,w-2,28,head,2)+rr(x+1,y+27,w-2,2,head)+ln(x+1,y+29.5,x+w-1,y+29.5,line)+t(x+12,y+20,title,light,1)+(meta?u(x+w-12,y+20,cut(meta,w-width(title)-42,13),mc,0,'end'):'');
    const cols=(x,y,w,labels,h=24)=>rr(x+1,y,w-2,h-1,h2)+ln(x+1,y+h-.5,x+w-1,y+h-.5,line)+map(labels,([k,X,a='end'])=>u(x+X,y+Math.floor(h/2)+5,k,mut,0,a));
    const rowbg=(x,y,w,i,hi='',h=20)=>rr(x+1,y,w-2,h,hi||(i%2?row:panel))+ln(x+1,y+h-.5,x+w-1,y+h-.5,thin);
    const vs=(x,y,h,c=line)=>ln(x+.5,y,x+.5,y+h,c),hr=(x,y,w,c=line)=>ln(x,y+.5,x+w,y+.5,c);
    function bar(x,y,w,v,c=gold,h=4,base=barbg){return rr(x,y,w,h,base,1)+rr(x,y,w*Math.max(0,Math.min(1,value(v))),h,c,1)}
    function rate(x,y,v){let hi=v>=7.5;
    return v?rr(x-44,y-13,44,17,hi?'#235038':v>=7?'#213a2e':'#2b3036',3)+n(x-6,y,value(v).toFixed(2),hi?'#9bf4bc':v>=7?'#91d7ab':txt,hi?1:0):n(x-7,y,'–',dim)}
    function delta(x,y,v,digits=0){return rt(x,y,v>0?'▲ '+v.toFixed(digits):v<0?'▼ '+Math.abs(v).toFixed(digits):'–',v>0?green:v<0?red:mut,1,13)}
    function form(x,y,seq,w=22,g=4){
    return map([...String(seq||'').replace(/[^WDL]/g,'').slice(-6)],(r,i)=>{let c=r==='W'?green:r==='L'?red:mut;return rr(x+i*(w+g),y,w,19,r==='W'?pos:r==='L'?neg:barbg,2)+u(x+i*(w+g)+w/2,y+14,r==='W'?'승':r==='L'?'패':'무',c,1,'middle')})}
    function list(x,y,w,items,h=24){
    return map(items,([a,b,col=light],i)=>{let Y=y+i*h;return (i?hr(x,Y,w,thin):'')+t(x,Y+Math.floor(h/2)+5,a,mut)+rt(x+w,Y+Math.floor(h/2)+5,cut(b,w*.59),col,1)})}
    function scatterLine(pts,c=gold,clr=panel,rad=3){return pa(map(pts,([a,b],i)=>(i?'L':'M')+a+' '+b+' '),'none',c,2)+map(pts,([a,b],i)=>ci(a,b,i===pts.length-1?rad+1:rad,i===pts.length-1?c:clr,c,1.5))}
    const tabs=['시즌 요약','베스트 XI','기록 왕','선수단','영입·방출','순위·대회','수상·기록'];
    const titles=['시즌 결산','베스트 XI와 올해의 선수','시즌 기록 왕','선수단 기록','영입과 방출','리그 순위와 대회 성적','수상과 기록'];
    function rail(items,x=18,y=103,w=1244,h=65){
    return rr(x+.5,y+.5,w-1,h-1,panel,3,line)+map(items,([s,v,aux='',col=light,ac=mut],i)=>{let L=w/items.length,X=x+L*i;
    return (i?vs(X,y+11,h-22):'')+u(X+14,y+22,s,mut,1)+rt(X+L-15,y+50,cut(v,L*.53,17),col,1,width(v,21)>L*.50?16:21)+(aux?u(X+14,y+49,cut(aux,L-width(v,width(v,21)>L*.5?16:21)-42,13),ac):'')})}
    function footer(x,y,w,left,right='',c=gold){return rr(x+1,y,w-2,29,'#21252a')+hr(x+1,y,w-2,line)+u(x+12,y+20,left,txt,1)+u(x+w-12,y+20,right,c,1,'end')}

    const value=v=>Number.isFinite(+v)?+v:0, known=v=>v!=null&&v!==''&&Number.isFinite(+v),
      arr=v=>Array.isArray(v)?v.filter(Boolean):[], clean=v=>String(v==null?'':v).replace(/[\x00-\x1f]/g,' ').trim(),
      label=v=>clean(v)||'–',width=(v,size=14)=>Array.from(label(v)).reduce((a,c)=>a+size*(/[^\x00-\x7f]/.test(c)?1:/[mMW@]/.test(c)?.91:/[ilI .,]/.test(c)?.35:.61),0),
      cut=(v,w=160,size=14)=>{const s=label(v); if(width(s,size)<=w)return s;let out='',x=0;for(const c of s){x+=width(c,size);if(x>w-size)break;out+=c}return out?out+'…':''},
      tagged=(v,unit='')=>known(v)?fmt(+v)+unit:'–',sg=v=>known(v)?(+v>0?'+':'')+v:'–',diff=(a,b)=>known(a)&&known(b)?sg(a-b):'–',
      ratio=(a,b)=>known(a)&&b>0?(a/b).toFixed(2):'–',pct=(a,b)=>known(a)&&b>0?(100*a/b).toFixed(1)+'%':'–',
      empty=(x,y,w,h)=>t(x+w/2,y+h/2+4,'기록 없음',mut,0,'middle'),metric=(v,z)=>known(v)?value(v).toFixed(z):'–',
      D=m.d||{},S=m.sq||[],T=arr(D.table).filter(v=>v.team).sort((a,b)=>a.pos-b.pos),M=D.market||{},st=D.status||{},me=Object.assign({},st,m.mine),done=!!D.seasonComplete,
      played=S.filter(p=>p.apps>0), minuteRows=played.filter(p=>p.minutes>0).sort((p,q)=>q.minutes-p.minutes),
      gap=T.length&&known(me.points)?Math.abs(me.points-T[0].points):null,formSeq=String(st.form||me.form||'').replace(/[^WDL]/g,'').slice(-6),
      upcoming=arr(D.next).filter(v=>v.league!==false&&v.opp), kids=p=>p.age>0&&p.age<=21, ageRows=S.filter(p=>p.age>0),
      max=(rows,key)=>rows.reduce((a,q)=>Math.max(a,value(q[key])),0),minApps=m.min||Math.max(3,Math.round(value(me.played)*.3)),
      top=(key)=>played.filter(p=>p[key]>0).sort((p,q)=>q[key]-p[key]||q.apps-p.apps),leaders=k=>top(k).filter(p=>p[k]===max(played,k)),
      maxMin=max(played,'minutes'),maxG=max(played,'goals'),maxA=max(played,'assists'),maxApps=max(played,'apps'),maxStarts=max(played,'starts'),
      attacks=played.map(p=>Object.assign({},p,{ga:value(p.goals)+value(p.assists)})).sort((p,q)=>q.ga-p.ga||q.goals-p.goals),
      formRow=(x,y)=>formSeq?form(x,y,formSeq,24,4):u(x,y+15,'기록 없음'),
      wd=ch=>[...formSeq].filter(c=>c===ch).length,when=q=>[q.opp,q.home==null?'–':q.home?'홈':'원정',clean(q.date).slice(5).replace('-','.')].join(' · '),
      relpos=p=>reviewPosition(p.pos),last=p=>clean(p&&p.name).split(/\s+/).pop(),
      bgZone=v=>v.mine?wg:/^(up|champion)$/.test(v.zone)?pos:v.zone==='down'?neg:v.zone==='playoff'?'#1d2a25':'',
      role=(x,y,s)=>en(x,y,cut(s,46,13),mut,1,'start',13);
    function wrap(i,main,note=''){
      let a=rr(0,0,1280,720,bg)+rr(0,0,1280,57,'#191c20')+hr(0,56,1280,line);
      let title=i===1&&!done?'시즌 중간 결산':i===2?m.xiTitle+(m.xiTitle==='기본 선발'?'과':'와')+' 올해의 선수':titles[i-1];
      a+=ci(36,29,17,wg,gold)+t(36,34,Array.from(clean(D.club))[0]||'Y',gold,1,'middle')+m.image('club',null,18,11,36,36)+t(66,36,title+(continuation?' · 이어서':''),light,1,'start',21);
      a+=vs(323,17,22,'#484b50')+t(344,34,cut(D.club,210),light,1)+t(577,34,cut(D.division,208),mut)+n(806,34,cut(D.season,112),mut,0,'start')+u(1107,34,D.gameDate?clean(D.gameDate).slice(0,10).replace(/-/g,'.')+' 기준':'',mut,0,'end')+vs(1130,17,22)+rt(1260,34,'데이터형',gold,1);
      a+=rr(0,57,1280,35,'#171a1e')+hr(0,92,1280,line)+map(tabs,(s,j)=>{let x=18+W/7*j,on=i===j+1;return (on?rr(x,57,W/7,35,'#24231f')+rr(x,90,W/7,2,gold):'')+n(x+21,80,'0'+(j+1),on?gold:dim,1,'start',13)+t(x+48,80,s,on?gold:r3Skip(m,R3_KEYS[j])?dim:mut,on?1:0)+(j?vs(x,67,15):'')});
      a+=map(tabs,(s,j)=>r3Skip(m,R3_KEYS[j])?'':'<rect x="'+(18+W/7*j)+'" y="57" width="'+(W/7)+'" height="35" fill="transparent" role="button" aria-label="'+s+'" data-r3go="'+R3_KEYS[j]+'"/>');
      return a+main+hr(18,693,1244,line)+u(19,712,cut(note,1030,13),mut)+sm(1166,712,'YAGOBI',mut,'end')+vs(1180,700,13)+n(1261,712,String(no).padStart(2,'0')+' / '+String(total).padStart(2,'0'),mut,1,'end',13);
    }
    function trend(x,y,w,r){
      if(!r.length)return empty(x,y,w,178);
      const key=r.some(q=>q.pos>0)?'pos':'points',topY=Math.max(2,max(r,key)),cx=i=>x+72+i*(w-98)/Math.max(1,r.length-1),
        cy=v=>y+8+(key==='pos'?(v-1)/(topY-1):1-v/topY)*70;
      let a=map([key==='pos'?1:0,topY],v=>u(x+3,cy(v)+5,v+(key==='pos'?'위':'점'))+ln(cx(0)-6,cy(v),x+w-15,cy(v),line,1,'stroke-dasharray="3 4"'))+scatterLine(r.map((q,i)=>known(q[key])?[cx(i),cy(q[key])]:null).filter(Boolean));
      return a+map(['라운드','순위','승점','결과'],(s,j)=>hr(x,y+94+22*j,w,thin)+u(x,y+110+22*j,s)+map(r,(q,i)=>{let v=[q.round,q.pos,q.points,({W:'승',L:'패',D:'무'})[q.res]][j],X=cx(i)+8,Y=y+110+22*j;return j===3?u(X,Y,v,v==='승'?green:v==='패'?red:mut,1,'end'):n(X,Y,v,j===1&&v===1?gold:j===0?mut:txt,j===1)}));
    }
    function miniTable(x,y,w){
      let v=T.slice(0,6);if(T.length>6&&me.team&&!v.some(p=>p.mine))v[5]=me;
      let a=pbox(x,y,w,245,'리그 주요 순위',tagged(me.played,'경기'))+cols(x,y+30,w,[['순위',38],['구단',57,'start'],['승',248],['무',300],['패',352],['득실차',425],['승점',488],['선두 차',559]]);
      if(!v.length)return a+empty(x,y+54,w,190);
      a+=map(v,(p,i)=>{let yy=y+54+i*23,c=p.mine?gold:txt;return rowbg(x,yy,w,i,bgZone(p),23)+n(x+36,yy+16,p.pos,c,1)+t(x+57,yy+16,cut(p.team,158),c,p.mine)+map([p.won,p.drawn,p.lost,sg(p.gd),p.points,i?diff(p.points,T[0].points):'–'],(k,j)=>n(x+[248,300,352,425,488,559][j],yy+16,k,j===4||p.mine?c:mut,j===4))});
      let above=T.filter(p=>p.pos<me.pos).pop(),below=(me.zone==='playoff'&&T.find(p=>p.pos>me.pos&&p.zone!=='playoff'))||T.find(p=>p.pos>me.pos);
      return a+vs(x+286,y+203,32)+map([above,below],(q,i)=>{if(!q)return '';let xx=x+14+294*i;return u(xx,y+214,cut(q.pos+'위 '+q.team+'  ·  승점 차',185,13))+rt(xx+249,y+214,tagged(Math.abs(q.points-me.points),'점'),i?green:gold,1)+bar(xx,y+228,249,Math.abs(q.points-me.points)/Math.max(1,...[above,below].filter(Boolean).map(p=>Math.abs(p.points-me.points))),i?steel:gold)});
    }
    function calendar(x,y,w){
      const next=(done?arr(D.recent).filter(q=>q.comp===D.division&&q.opp):upcoming).slice(0,3);
      let a=cols(x,y,w,[['일자',12,'start'],['장소',87,'start'],['상대',135,'start'],['순위',302],[done?'결과':'최근 맞대결',w-13]]);
      a+=map(next,(q,i)=>{let Y=y+24+i*23,r=done?q:arr(q.meetings)[0],team=T.find(v=>v.team===q.opp);return rowbg(x,Y,w,i,'',23)+n(x+12,Y+16,clean(q.date).slice(5,10).replace('-','.'),mut,0,'start')+t(x+87,Y+16,q.home?'홈':'원정')+t(x+135,Y+16,cut(q.opp,129),light,1)+n(x+302,Y+16,team&&team.pos)+n(x+w-14,Y+16,r&&known(r.gf)&&known(r.ga)?r.gf+' - '+r.ga:'–',r?r.gf>r.ga?green:r.gf<r.ga?red:mut:mut,1)});
      return a+(next.length?'':empty(x,y+23,w,69));
    }
    function monthTable(x,y,w){
      let v=arr((D.extras||{}).weather).filter(q=>/[승무패]/.test(q.record)).slice(-3);
      let a=cols(x,y,w,[['월',12,'start'],['승',106],['무',149],['패',192],['승점',264],['경기당 승점',w-12]]);
      return a+(v.length?map(v,(m,i)=>{const [a,b,c]=['승','무','패'].map(k=>value((String(m.record).match(new RegExp('(\\d+)\\s*'+k))||[])[1])),N=a+b+c,Y=y+24+i*23,pt=3*a+b;return rowbg(x,Y,w,i,'',23)+t(x+12,Y+16,cut(m.month,66))+map([a,b,c,pt,ratio(pt,N)],(z,j)=>n(x+[106,149,192,264,w-12][j],Y+16,z,j>=3&&pt>=N*2?gold:txt,j===3))+bar(x+281,Y+10,w-345,pt/(N*3),pt>=N*2?gold:steel,4)}):empty(x,y+24,w,69));
    }
    function page1(){
      const rr0=arr((D.chart||{}).rounds).filter(q=>(q.pos>0&&known(q.pos))||known(q.points)).slice(-10),remain=st.remaining,rec=known(me.won)&&known(me.drawn)&&known(me.lost)&&+me.won+ +me.drawn+ +me.lost===+me.played;
      let a=rail([[done?'최종 순위':'현재 순위',tagged(me.position||me.pos,'위'),D.media?'예상 '+D.media+'위'+(known(me.pos)&&known(D.media)&&D.media!==me.pos?'  '+(D.media>me.pos?'▲':'▼')+Math.abs(D.media-me.pos):''):'',gold,known(me.pos)&&known(D.media)?D.media>me.pos?green:D.media<me.pos?red:mut:mut],['승점',tagged(me.points,'점'),gap!=null?'선두와 '+gap+'점 차':''],['경기당 승점',ratio(me.points,me.played),'리그 기준'],['승률',rec?pct(me.won,me.played):'–',rec?me.won+'승 '+me.drawn+'무 '+me.lost+'패':''],['득실차',sg(me.gd),'순위표 기준'],[done?'완료 경기':'남은 경기',tagged(done?me.played:remain,'경기'),done?'시즌 종료':tagged(me.played,'경기 완료')]]);
      a+=pbox(18,178,659,245,rr0.some(q=>q.pos>0)?'라운드별 순위 변화':'라운드별 승점 변화',rr0.length?(known(rr0[0].round)&&known(rr0[rr0.length-1].round)?rr0[0].round+'~'+rr0[rr0.length-1].round+'라운드  ·  ':'')+'누적 승점':'')+trend(33,219,627,rr0)+miniTable(687,178,575);
      a+=pbox(18,433,408,250,done?'리그 마지막 경기':'남은 리그 일정')+calendar(18,463,408)+list(31,561,382,[['리그 선두',T[0]?.team],['리그 참가 구단',tagged(st.size||T.length||null,'팀')],['완료 경기',tagged(me.played,'경기')],[done?'최종 승점':'전승 시 최종 승점',tagged(done?me.points:known(remain)&&known(me.points)?+me.points+3*remain:null,'점'),gold]],28);
      a+=pbox(436,433,408,250,'월별 전적','최근 기록 기준')+monthTable(436,463,408)+hr(450,566,380)+t(450,592,'최근 경기',mut)+formRow(662,577)+list(450,606,380,[['최근 전적',formSeq?wd('W')+'승 '+wd('D')+'무 '+wd('L')+'패':'–'],['최근 승점',formSeq?(3*wd('W')+wd('D'))+' / '+3*formSeq.length+'점':'–']],31);
      const rows=[];for(const [k,s,z] of [['apps','최다 출전','경기'],['starts','최다 선발','경기'],['minutes','최다 출전 시간','분'],['goals','득점 1위','골'],['assists','최다 도움','도움'],['ga','공격 포인트 1위','개']]){
        let ps=k==='ga'?attacks.slice(0,1):leaders(k);ps.slice(0,k==='goals'?2:1).forEach(p=>rows.push([k==='goals'||k==='assists'?leadLabel(ps,p,k,s):(ps.length>1?'공동 ':'')+s,p.name,tagged(p[k],z)]));
      }
      a+=pbox(854,433,408,250,'선수단 주요 기록','모든 대회')+cols(854,463,408,[['항목',12,'start'],['선수',144,'start'],['기록',395]])+(rows.length?map(rows,([k,j,v],i)=>{let y=487+i*23;return rowbg(854,y,408,i,'',23)+t(866,y+16,cut(k,126),mut)+en(998,y+16,cut(j,164))+rt(1249,y+16,v,i===6?gold:light,1)}):empty(854,487,408,160))+footer(854,653,408,'등록 '+S.length+'명','출전 '+played.length+'명  ·  득점 '+top('goals').length+'명',txt);
      return wrap(1,a,(done?'시즌 종료':'시즌 진행 중')+'   ·   리그 순위표 기준   ·   기록이 있는 구간만 표시');
    }

    const xi=arr(m.xi).slice(0,11),fm=arr(m.fm).slice(0,11),yg=arr(m.yg).slice(0,11),has=fm.some(q=>q.p)&&yg.some(q=>q.p),
      mv=m.mvp,hi=p=>mv&&p&&p.name===mv.name,players=slots=>slots.map(q=>q.p).filter(Boolean),
      avg=ps=>{let v=ps.filter(p=>p.age>0);return v.length?(sum(v,'age')/v.length).toFixed(1):'–'},
      changes=fm.map((q,i)=>i).filter(i=>fm[i].p&&yg[i]?.p&&fm[i].p.name!==yg[i].p.name),
      leadersByRole=[...new Set(played.map(relpos).filter(Boolean))].map(pos=>({pos,p:played.filter(p=>relpos(p)===pos).sort((a,b)=>b.minutes-a.minutes)[0]})).slice(0,11);
    function pitch(x,y,w,h,ids,small=false){
      const mid=x+w/2,cy=y+h/2,gr='#404b49',fld='#182321',span=w*.49;
      let a=rr(x,y,w,h,fld,1,gr)+hr(x,cy,w,gr)+ci(mid,cy,h*.13,'none',gr)+ci(mid,cy,2,gr);
      for(let i of [0,1]){
        let Y=i?y+h:y,L=i?-1:1;a+=rr(mid-span/2,Y-(i?h*.153:0),span,h*.153,'none',0,gr)+rr(mid-w*.105,Y-(i?h*.061:0),w*.21,h*.061,'none',0,gr)+ci(mid,Y+L*h*.108,1.8,gr)+pa(`M${mid-26} ${Y+L*h*.153}q26 ${L*20} 52 0`,'none',gr)
      }
      let slots=ids.length?ids:xi;if(!slots.length)return a+empty(x,y,w,h);
      let coords=m.coords(slots);
      return a+map(slots,(slot,i)=>{
        const p=ids[i]?.p||{},on=small?changes.includes(i):hi(p),c=on?gold:txt,[fx,fy]=coords[i]||[.5,.5];
        const bw=Math.max(45,Math.min(small?85:102,...coords.map(([cx,cy],j)=>i!==j&&Math.abs(cy-fy)*h<(small?36:60)?Math.abs(cx-fx)*w-4:w))),
          X=x+Math.max(bw/2,Math.min(w-bw/2,w*fx)),Y=y+Math.max(small?18:30,Math.min(h-(small?18:30),h*fy));
        if(small)return rr(X-bw/2,Y-17,bw,35,on?wg:'#1a2023',2,on?gold:'#384440')+en(X,Y-4,cut(slot.pos,bw-5,13),on?gold:mut,1,'middle',13)+en(X,Y+12,cut(last(p),bw-5,13),c,1,'middle',13);
        return rr(X-bw/2,Y-29,bw,59,on?wg:'#1b2023',3,on?gold:'#414b4c')+en(X-bw/2+5,Y-11,cut(slot.pos,bw-35,13),on?gold:mut,1,'start',13)+n(X+bw/2-5,Y-11,p.number,on?gold:mut,1,'end',13)+en(X,Y+7,cut(last(p),bw-6),c,1,'middle',14)+n(X,Y+24,p.apps&&p.rating?metric(p.rating,2):'–',p.apps&&p.rating>=7.5?green:mut,1,'middle',13)
      });
    }
    function page2(){
      let ps=players(xi),a=pbox(18,103,460,580,m.xiTitle+' 배치',formLabel(D.formation,D.lineup))+pitch(31,147,434,469,xi)+u(32,644,'포지션 · 등번호')+u(185,644,'하단 숫자는 평점')+footer(18,653,460,'평균 나이',avg(ps)+'세',light);
      a+=pbox(488,103,774,304,'선발 상세 기록','모든 대회  ·  포지션 순')+cols(488,133,774,[['역할',13,'start'],['선수',70,'start'],['나이',252],['경기',306],['선발',361],['출전 시간 (분)',506],['득점',560],['도움',609],['골+도움',677],['평점',754]]);
      a+=xi.length?map(xi,(s,i)=>{let p=s.p||{},Y=157+i*20,y=Y+15;
        return rowbg(488,Y,774,i,hi(p)?wg:'')+role(501,y,s.pos)+en(558,y,cut(p.name,147),hi(p)?gold:light,hi(p))+n(740,y,p.age,kids(p)?gold:txt)+n(794,y,p.apps)+n(849,y,p.starts)+bar(867,y-7,66,p.minutes/maxMin,p.minutes===maxMin?gold:steel,3)+num(994,y,p.minutes||'–')+n(1048,y,p.apps?p.goals:'–',p.goals===maxG?gold:txt)+n(1097,y,p.apps?p.assists:'–',p.assists===maxA?gold:txt)+n(1165,y,p.apps?value(p.goals)+value(p.assists):'–',light,1)+rate(1246,y,p.apps?p.rating:0)
      }):empty(488,157,774,220);
      a+=footer(488,377,774,'선발 합계',ps.length?`${fmt(sum(ps,'minutes'))}분   ·   ${sum(ps.filter(p=>p.apps),'goals')}골   ·   ${sum(ps.filter(p=>p.apps),'assists')}도움`:'기록 없음',light);
      a+=pbox(488,417,382,266,'올해의 선수');
      if(mv){
        a+=en(501,477,cut(mv.name,219,16),light,1,'start',16)+rt(856,477,cut([mv.pos,tagged(mv.number,'번')].join(' / '),101),mut,0,13)+hr(500,489,356)+u(501,511,'선수단 내 백분위')+u(856,511,'수치',mut,0,'end');
        a+=map([['경기','apps'],['출전 시간','minutes'],['득점','goals'],['도움','assists'],['평점','rating']],([k,f],i)=>{let v=mv[f],pool=played.filter(q=>!['rating','minutes'].includes(f)||q[f]),pr=pool.filter(q=>q[f]<=v).length/pool.length,y=537+i*25;return t(501,y,k)+bar(586,y-8,137,pr,pr>.89?gold:steel,5)+n(782,y,known(v)&&known(pr)?Math.round(pr*100)+'%':'–',pr>.89?gold:txt,1)+(f==='rating'?rate(856,y,v):num(856,y,v,light,1))});
        a+=footer(488,653,382,'평점이 있는 선수 중 '+minApps+'경기 이상 출전',played.filter(p=>p.apps>=minApps&&p.rating).length+'명',txt);
      }else a+=empty(488,447,382,236);
      a+=pbox(880,417,382,266,'공격 포인트 순위','출전 선수 '+played.length+'명')+cols(880,447,382,[['선수',13,'start'],['득점',203],['도움',254],['합계',363]]);
      a+=attacks.length?map(attacks.slice(0,9),(p,i)=>{let y=471+i*20;return rowbg(880,y,382,i)+en(893,y+15,cut(p.name,153),i===0?gold:txt,i===0)+n(1083,y+15,p.goals)+n(1134,y+15,p.assists)+bar(1155,y+8,46,p.ga/attacks[0].ga,i===0?gold:steel)+n(1243,y+15,p.ga,light,1)}):empty(880,471,382,180);
      a+=footer(880,653,382,leaders('goals').length>1?'득점 공동 1위':'득점 1위',cut(leaders('goals').map(last).join(' · '),225),txt);
      return wrap(2,a,'백분위는 기록이 본인 이하인 선수의 비율   ·   미기록은 – 표시')
    }
    function page3(){
      const Q=m.leaders.slice(0,6),w=408,h=285;
      const a=map(Q,(L,i)=>{const x=18+(i%3)*(w+10),y=103+Math.floor(i/3)*(h+10),[f,...rest]=L.top,v1=Math.max(1,f.v);
        return pbox(x,y,w,h,L.t,L.u+' · 시즌')+t(x+16,y+66,cut(f.p.name,w-140,20),light,1,'start',20)+u(x+16,y+90,[reviewPosition(f.p.pos),f.p.apps?f.p.apps+'경기':''].filter(Boolean).join(' · '))+n(x+w-16,y+78,fmt(f.v),gold,1,'end',38)
          +hr(x+12,y+106,w-24)+map(rest.slice(0,4),(q,j)=>{const Y=y+136+j*36;return u(x+16,Y,q.r+'위')+t(x+52,Y,cut(q.p.name,170),txt)+bar(x+232,Y-8,w-300,q.v/v1,steel)+num(x+w-16,Y,q.v,light,1)})
          +(rest.length?'':empty(x,y+106,w,h-106));});
      return wrap(3,a,'선수단 시즌 기록 (FM 기록 그대로)   ·   큰 숫자가 1위, 아래는 2–5위')
    }
    function page4(){
      const lines=['GK','DF','MF','FW'],group=p=>p.keeper||p.pos==='GK'?0:/^(CB|LB|RB|WB|D(?!M))/.test(p.pos)?1:/^(ST|LW|RW|FW|CF|F[CLR])/.test(p.pos)?3:2,
        byline=lines.map((_,i)=>S.filter(p=>group(p)===i).sort((p,q)=>q.minutes-p.minutes||q.apps-p.apps)),
        byage=lines.map((_,i)=>ageRows.filter(p=>(p.age<=21?0:p.age<=25?1:p.age<=29?2:3)===i)),mins=sum(played,'minutes'),
        minSum=ps=>sum(ps.filter(p=>p.apps>0),'minutes'),share=ps=>pct(minSum(ps),mins),ages=ageRows.map(p=>value(p.age)),range=ages.length?Math.min(...ages)+'~'+Math.max(...ages)+'세':'',
        shortTable=S.length>26,capacity=shortTable?52:26,size=shortTable?Math.ceil(Math.min(52,S.length)/2):S.length,rh=Math.min(20,Math.floor(444/Math.max(1,size))),
        brief=S.length>capacity?'출전 시간 상위 '+capacity+'명  /  '+S.length+'명':'포지션별 출전 시간 순   ·   모든 대회';
      let a=rail([['등록 선수',S.length+'명','출전 '+played.length+'명'],['평균 나이',ages.length?avg(ageRows)+'세':'–',range],['총 출전 시간',tagged(mins,'분'),minuteRows.length+'명 기록'],['득점',sum(played,'goals')+'골','득점자 '+top('goals').length+'명'],['도움',sum(played,'assists')+'개','출전자 기준'],['21세 이하 비중',share(byage[0]),'출전 시간',gold]]);
      a+=pbox(18,178,823,505,'선수단 기록',brief);
      if(!S.length)a+=empty(18,208,823,474);
      else if(!shortTable){
        a+=cols(18,208,823,[['번호',39],['역할',57,'start'],['선수',110,'start'],['나이',289],['경기',340],['선발',389],['출전 시간 (분)',548],['득점',603],['도움',654],['골+도움',726],['평점',806]]);
        let j=0;
        a+=map(byline,ps=>map(ps,(p,i)=>{
          let Y=232+rh*j,y=Y+Math.floor(rh/2)+5,v=p.apps>0,c=v?txt:dim,k=kids(p);
          return rowbg(18,Y,823,j++,'',rh)+(i===0?hr(19,Y,821,'#4c5056'):'')+n(57,y,p.number,mut)+role(75,y,relpos(p))+en(128,y,cut(p.name,146),v?light:dim,p.minutes===maxMin)+n(307,y,p.age,k?gold:c,k)+n(358,y,p.apps,p.apps&&p.apps===maxApps?gold:c)+n(407,y,p.starts,p.starts&&p.starts===maxStarts?gold:c)+bar(432,y-7,76,p.minutes/maxMin,p.minutes===maxMin?gold:steel,4)+num(566,y,p.minutes||(v?'–':0),p.minutes&&p.minutes===maxMin?gold:c)+n(621,y,v?p.goals:'–',p.goals&&p.goals===maxG?gold:c)+n(672,y,v?p.assists:'–',p.assists&&p.assists===maxA?gold:c)+n(744,y,v?value(p.goals)+value(p.assists):'–',c,v)+rate(824,y,v?p.rating:0)
        }));
      } else {
        const all=S.length>capacity?S.slice().sort((q,p)=>p.minutes-q.minutes):[].concat(...byline);
        for(let k=0;k<2;k++){
          let x=18+411*k;
          a+=cols(x,208,411,[['역할',10,'start'],['선수',61,'start'],['경기',213],['분',274],['골',309],['도움',349],['평점',399]]);
          a+=map(all.slice(k*size,(k+1)*size),(p,i)=>{let Y=232+i*rh,y=Y+Math.floor(rh/2)+5;return rowbg(x,Y,411,i,'',rh)+role(x+10,y,relpos(p))+en(x+61,y,cut(p.name,116))+n(x+213,y,p.apps)+num(x+274,y,p.minutes||'–')+n(x+309,y,p.apps?p.goals:'–')+n(x+349,y,p.apps?p.assists:'–')+rate(x+404,y,p.apps?p.rating:0)});
        }
        a+=vs(429,209,468);
      }
      a+=pbox(851,178,411,180,'포지션별 소계','윙은 공격수로 집계')+cols(851,208,411,[['구분',12,'start'],['인원',88],['평균 나이',158],['시간(분)',246],['득점',318],['도움',396]]);
      a+=map([...byline,S],(ps,i)=>{let Y=232+i*24,y=Y+17,all=i===4,p=ps.filter(v=>v.apps);return rowbg(851,Y,411,i,all?'#272b2f':'',24)+t(863,y,lines[i]||'전체',all?gold:txt,1)+map([ps.length,avg(ps),fmt(minSum(ps)),sum(p,'goals'),sum(p,'assists')],(v,k)=>n(851+[88,158,246,318,396][k],y,v,all?gold:k===1?mut:txt,all))});
      a+=pbox(851,368,411,158,'연령별 출전 시간','선수단 합계 대비')+cols(851,398,411,[['나이',12,'start'],['인원',125],['시간(분)',215],['비중',396]]);
      a+=map(byage,(ps,i)=>{let Y=422+i*24,y=Y+17;return rowbg(851,Y,411,i,'',24)+t(863,y,['21세 이하','22~25세','26~29세','30세 이상'][i])+n(976,y,ps.length)+num(1066,y,minSum(ps))+bar(1088,y-8,93,minSum(ps)/mins,i===0?gold:steel,5)+n(1247,y,share(ps),i===0?gold:txt,1)});
      a+=pbox(851,536,411,147,'출전 시간 집중도',minuteRows.length+'명 기준  ·  단위는 분')+map([1,5,10].filter(k=>k<=minuteRows.length),(k,i)=>{let ps=minuteRows.slice(0,k),y=591+i*33;return t(864,y,'상위 '+k+'명',mut)+bar(943,y-8,143,minSum(ps)/mins,i===2?gold:steel,5)+num(1163,y,minSum(ps))+n(1247,y,share(ps),light,1)})+(mins?hr(864,602,382,thin)+hr(864,635,382,thin):empty(851,566,411,117));
      return wrap(4,a,'노란 나이는 21세 이하   ·   미출전 선수의 공격 기록과 평점은 집계 제외   ·   미기록은 – 표시')
    }
    function page5(){
      const rows=arr(m.moves[continuation]),all=arr(m.tx||[].concat(...m.moves)),incoming=all.filter(q=>q.incoming),outgoing=all.filter(q=>!q.incoming),amount=q=>known(q.amount)?value(q.amount):q.free?0:null,
        monetary=v=>known(v)?m.money(v):'–',fee=q=>cut(q.fee||monetary(amount(q)),83),leg=q=>q.free?'자유 이적':q.loan?'임대':'완전 이적',
        complete=all.length&&all.every(q=>known(amount(q))),paid=sum(incoming,amount),received=sum(outgoing,amount),net=paid-received,
        extra=m.extra&&continuation?'추가 '+m.extra+'건은 장부에서 확인':m.returns?'임대 복귀 '+m.returns+'건':'임대 복귀 명세 없음',
        wageRate=pct(M.wagesRaw,M.budgetRaw),unit=M.netRaw<0?'순수입':'순지출',shown=known(M.netRaw)?monetary(Math.abs(M.netRaw)):M.net;
      let a=rail([['장부 지출',M.paid,'영입 '+incoming.length+'명'],['장부 수입',M.received,'방출 '+outgoing.length+'명'],['장부 '+unit,shown,unit==='순지출'?'지출 − 수입':'수입 − 지출',gold],['이적 예산 잔액',M.transferBudget,M.transferBudgetStart?'시즌 초 '+M.transferBudgetStart:''],['주급 예산 사용률',wageRate,M.wages||'']]);
      if(rows.length<=9){
        const cnt=Math.max(1,rows.filter(q=>q.incoming).length)+Math.max(1,rows.filter(q=>!q.incoming).length),rh=Math.min(22,Math.floor(154/cnt));
        let yy=178;
        for(const inc of [true,false]){
          let ar=rows.filter(q=>!!q.incoming===inc),full=inc?incoming:outgoing,ref=sum(full,amount),h=84+Math.max(1,ar.length)*rh,title=inc?'영입':'방출';
          a+=pbox(18,yy,793,h,title+' 장부',inc?'완전 이적 '+ar.filter(q=>!q.free&&!q.loan).length+'   ·   자유 이적 '+ar.filter(q=>q.free).length+'   ·   임대 '+ar.filter(q=>q.loan).length:extra);
          a+=cols(18,yy+30,793,[['일자',12,'start'],['선수',128,'start'],[inc?'이전 구단':'이적 구단',337,'start'],['방식',453,'start'],['이적료',620],['금액 비중',781]]);
          a+=ar.length?map(ar,(q,i)=>{
            let Y=yy+54+i*rh,y=Y+Math.floor(rh/2)+5,val=amount(q),hi=val>0&&val===max(full,'amount');
            return rowbg(18,Y,793,i,'',rh)+n(30,y,clean(q.date).slice(0,10).replace(/-/g,'.'),mut,0,'start')+en(146,y,cut(q.player,190),light,1)+t(355,y,cut(q.club,105))+t(471,y,leg(q),val?txt:mut)+n(638,y,fee(q),hi?gold:txt,1)+bar(660,y-7,68,val/ref,hi?gold:steel,4)+n(799,y,pct(val,ref),mut)
          }):empty(18,yy+54,793,rh);
          a+=footer(18,yy+h-30,793,title+' '+ar.length+'명 합계',ar.length&&ar.every(q=>known(amount(q)))?monetary(sum(ar,amount)):'–');
          yy+=h+10;
        }
      }else{
        const half=Math.ceil(rows.length/2),double=rows.length>15,dy=double?22:Math.min(22,Math.floor(279/rows.length)),pageN=m.moves.length>1?' · '+(continuation+1)+' / '+m.moves.length:'';
        a+=pbox(18,178,793,334,'영입·방출 장부'+pageN,extra);
        for(let k=0;k<(double?2:1);k++){
          let x=18+k*396,w=double?396:793;
          a+=cols(x,208,w,double?[['구분',10,'start'],['선수',57,'start'],['구단',199,'start'],['이적료',385]]:[['구분',10,'start'],['선수',75,'start'],['구단',318,'start'],['날짜',513,'start'],['방식',621,'start'],['이적료',781]]);
          a+=map(double?rows.slice(k*half,(k+1)*half):rows,(q,i)=>{let Y=232+i*dy,y=Y+Math.floor(dy/2)+5;return rowbg(x,Y,w,i,'',dy)+u(x+10,y,q.incoming?'영입':'방출',q.incoming?gold:txt,1)+en(x+(double?57:75),y,cut(q.player,double?132:218))+u(x+(double?199:318),y,cut(q.club,double?91:171,13))+(double?'':n(x+513,y,clean(q.date).slice(0,10),mut,0,'start')+u(x+621,y,leg(q)))+rt(x+w-12,y,double&&(q.loan||q.free)?leg(q):fee(q),light,1,13)});
        }
        if(double)a+=vs(414,209,296);
      }
      a+=pbox(18,522,793,161,'장부와 개별 거래 대조',all.length+'건 기준')+cols(18,552,793,[['기준',13,'start'],['지출',288],['수입',443],['순지출',592],['수입 / 지출',779]]);
      const rawPay=known(M.paidRaw)?M.paidRaw:known(M.receivedRaw)&&known(M.netRaw)?+M.receivedRaw+ +M.netRaw:null,
        rawIncome=known(M.receivedRaw)?M.receivedRaw:known(rawPay)&&known(M.netRaw)?rawPay-M.netRaw:null;
      a+=map([['장부 총액',M.paid,M.received,monetary(M.netRaw),pct(rawIncome,rawPay)],['개별 거래 합계',complete?monetary(paid):M.arrivalsTotal,complete?monetary(received):M.departuresTotal,complete?monetary(net):'–',complete?pct(received,paid):'–'],['차이',complete&&known(rawPay)?monetary(rawPay-paid):'–',complete&&known(rawIncome)?monetary(rawIncome-received):'–',complete&&known(M.netRaw)?monetary(M.netRaw-net):'–','–']],([s,...v],i)=>{let Y=576+i*24;return rowbg(18,Y,793,i,i===2?wg:'',24)+t(31,Y+17,s,i===2?gold:txt,i===2)+map(v,(z,j)=>n([306,461,610,797][j],Y+17,cut(z,128),i===2&&j%2===0?gold:txt,j===2))});
      a+=u(31,671,'거래별 수수료나 누락된 금액은 선수별 이적료에 배분하지 않아요.');
      const pts=incoming.filter(q=>q.rating>0&&known(amount(q)));
      a+=pbox(821,178,441,278,'영입 이적료와 평점','평점 확인 '+pts.length+'명')+u(834,231,'평점')+u(1249,231,'임대·자유 이적',mut,0,'end')+ci(1152,226,3.8,panel,light,1.4)+ci(1048,226,4,gold)+u(1059,231,'유료 이적');
      if(pts.length){
        const lo=Math.floor(Math.min(...pts.map(q=>q.rating))*5)/5-.2,hi=Math.ceil(max(pts,'rating')*5)/5+.2,span=max(pts,'amount'),X=v=>887+303*v/Math.max(1,span),Y=v=>250+135*(hi-v)/(hi-lo);
        a+=rep(5,i=>{let z=lo+(hi-lo)*i/4;return n(866,Y(z)+5,z.toFixed(1),mut,0,'end',13)+hr(887,Y(z),321)});
        a+=map(span?[0,span/2,span]:[0],z=>n(X(z),413,cut(monetary(z),95),mut,0,'middle',13));
        a+=map(pts,q=>ci(X(amount(q)),Y(q.rating),4,q.loan||q.free?panel:gold,q.loan||q.free?light:gold,1.6));
      }else a+=empty(821,241,441,174);
      a+=footer(821,426,441,'가로축  이적료','세로축  선수 평점',gold);
      a+=pbox(821,466,441,217,'예산 사용 현황','이적료와 주급 별도 집계')+map([['이적 예산 사용액',M.spend,M.transferBudgetStart,M.transferBudgetStartRaw>0&&known(M.transferBudgetRaw)?1-M.transferBudgetRaw/M.transferBudgetStartRaw:null],['주당 급여',M.wages,M.wageBudget,M.budgetRaw>0&&known(M.wagesRaw)?M.wagesRaw/M.budgetRaw:null]],([s,b,c,z],i)=>{let y=522+i*55;return t(835,y,s,txt,1)+n(1249,y,cut([b,c].filter(Boolean).join(' / '),254),light,1)+bar(835,y+14,339,z,i?gold:steel,5)+n(1249,y+20,pct(z,1),i?gold:txt,1)})+hr(834,615,415)+list(834,620,415,[['다음 시즌 이적 예산',M.transferBudgetNext],['구단 영입 방침',M.policy]],27);
      return wrap(5,a,'금액은 장부의 통화 기준   ·   금액 또는 평점을 확인할 수 없는 거래는 산점도에서 제외')
    }

    function page6(){
      const many=T.length>28,limit=many?56:28,N=Math.min(limit,T.length),base=T.length>limit?Math.max(0,Math.min(T.length-limit,T.indexOf(m.mine)-Math.floor(limit/2))):0,
        half=many?Math.ceil(N/2):N,dy=Math.min(20,Math.floor(481/Math.max(1,half))),comp=cut(D.division||'리그',287),
        teamN=T.length+'팀'+(T.length>limit?' 중 '+limit+'팀':'');
      let a=pbox(18,103,817,580,comp+' 순위표',teamN+'  ·  '+tagged(me.played,'경기 완료'));
      if(!T.length)a+=empty(18,133,817,507);
      for(let c=0;c<(many?2:1);c++){
        const x=18+c*408,w=many?408:817;
        a+=cols(x,133,w,many?[['순위',39],['구단',51,'start'],['경기',229],['승',262],['무',291],['패',320],['득실',360],['승점',398]]:[['순위',43],['구단',67,'start'],['경기',286],['승',349],['무',410],['패',471],['득실차',553],['경기당 승점',660],['선두 차',738],['승점',800]]);
        a+=map(T.slice(base+c*half,base+(c+1)*half),(q,i)=>{
          let y=157+i*dy,Y=y+Math.floor(dy/2)+5,cc=q.mine?gold:/^(up|champion)$/.test(q.zone)?green:q.zone==='down'?red:txt,
            vals=[q.played,q.won,q.drawn,q.lost,sg(q.gd)];
          if(!many)vals.push(ratio(q.points,q.played),diff(q.points,T[0].points));
          vals.push(q.points);
          return rowbg(x,y,w,i,bgZone(q),dy)+(q.mine?rr(x+1,y,3,dy,gold):'')+n(x+39,Y,q.pos,cc,1)+t(x+(many?51:67),Y,cut(q.team,many?143:178),q.mine?gold:light,q.mine)+map(vals,(v,j)=>n(x+(many?[229,262,291,320,360,398]:[286,349,410,471,553,660,738,800])[j],Y,v,j===vals.length-1?cc:q.mine?gold:j===0||j===6?mut:txt,j===vals.length-1||q.mine, 'end',many?13:14));
        });
      }
      a+=vs(many?426:785,137,499)+map([['우승·승격권',pos,green],['플레이오프권','#1d2a25','#9eb6a8'],['강등권',neg,red],['우리 팀',wg,gold]],([k,c,z],i)=>{let x=[34,235,466,696][i];return rr(x,654,13,11,c,1,z)+u(x+23,665,k,txt)});
      const sides=['home','away'].map(kind=>{
        let q=arr(D.sides).find(t=>t.kind===kind),r=clean(q&&q.detail).match(/(\d+)\s*경기.*?경기당\s*승점\s*(\d+(?:\.\d+)?)/);
        if(r&&+r[1]>0)return {p:+r[1],pt:Math.round(+r[1]*+r[2]),ppg:+r[2]};
        let s=(D.records||{})[kind];if(!s||!s.played||!known(s.won)||!known(s.drawn))return null;
        let pt=s.won*3+ +s.drawn;return {p:s.played,pt,ppg:pt/s.played};
      });
      a+=pbox(845,103,417,180,'홈·원정 비교','기록된 경기 표본')+cols(845,133,417,[['장소',13,'start'],['경기',107],['승점 환산',176],['경기당 승점',403]]);
      a+=map(sides,(s,i)=>{let y=157+26*i;return rowbg(845,y,417,i,'',26)+t(858,y+18,i?'원정':'홈')+(s?n(952,y+18,s.p)+n(1021,y+18,s.pt)+bar(1043,y+11,139,s.ppg/3,i?gold:steel,5)+n(1247,y+18,s.ppg.toFixed(2),i?gold:light,1):rt(1247,y+18,'기록 없음',mut))});
      a+=u(858,237,'홈 대비 원정의 경기당 승점')+(sides.every(Boolean)?delta(1247,237,sides[1].ppg-sides[0].ppg,2):'')+footer(845,253,417,'두 표본 합계',sides.every(Boolean)?sum(sides,'p')+'경기   ·   '+sum(sides,'pt')+'점':'기록 없음',txt);
      const cups=arr(D.cups),results=[[D.division,tagged(me.played,'경기'),tagged(me.pos||me.position,'위')],...cups.slice(0,2).map(p=>[p.name,p.outcome,p.winner?'우승':/탈락/.test(p.outcome)?'탈락':/진출/.test(p.outcome)?'진출':'–'])];
      a+=pbox(845,293,417,156,'대회별 현황',D.season)+cols(845,323,417,[['대회',13,'start'],['단계',274],['현황',403]])+map(results,([s,k,v],i)=>{let y=347+23*i;return rowbg(845,y,417,i,'',23)+t(858,y+16,cut(s,132))+rt(1119,y+16,cut(k,111))+rt(1248,y+16,v,i===0?gold:v==='탈락'?red:v==='–'?mut:green,1)})+u(858,439,cups.length>2?'최근 경기  ·  컵 '+(cups.length-2)+'개 더 있음':'최근 경기')+formRow(1084,419);
      const start=Math.max(0,Math.min(T.length-4,T.indexOf(m.mine)-2)),r=st.remaining,sl=T.slice(start,start+4);
      a+=pbox(845,459,417,224,'인접 순위 비교',done?'시즌 종료':known(r)?'남은 리그 '+r+'경기':'')+cols(845,489,417,[['구단',13,'start'],['현재 승점',204],['최대 승점',310],['우리와 차이',403]]);
      a+=map(sl,(q,i)=>{let y=513+i*24,c=q.mine?gold:txt;return rowbg(845,y,417,i,q.mine?wg:'',24)+t(858,y+17,cut(q.team,121),c,q.mine)+n(1049,y+17,q.points,c)+n(1155,y+17,done?q.points:known(r)&&known(q.points)&&known(q.played)&&known(me.played)?+q.points+Math.max(0,+me.played+ +r-q.played)*3:'–',c,1)+n(1248,y+17,q.mine?'–':diff(q.points,me.points),c)});
      if(!sl.length)a+=empty(845,513,417,96);
      a+=list(858,613,390,done?[['최종 순위',tagged(me.pos||me.position,'위')],['최종 승점',tagged(me.points,'점')]]:[['다음 상대',upcoming.length?when(upcoming[0]):'기록 없음'],['공개 일정 마지막 상대',upcoming.length>1?when(upcoming[upcoming.length-1]):'–']],31);
      return wrap(6,a,'최대 승점은 같은 경기 수까지 전승 기준   ·   홈·원정은 제공된 표본   ·   득실차는 순위표 제공값')
    }
    function page7(){
      const seasons=arr(D.careerSeasons).filter(p=>p.season&&p.season!==D.season).sort((p,q)=>clean(p.season).localeCompare(clean(q.season))).slice(-3),
        current={season:D.season,division:D.division,position:tagged(me.position||me.pos,'위'),outcome:done?'종료':'진행 중'},history=seasons.concat(D.season?[current]:[]),
        cup=arr(m.trophies)[0],stamps=arr(m.glory?.stamps).concat(seasons.filter(q=>/우승|승격/.test(q.outcome)).map(q=>q.season+' '+q.outcome));
      let a=pbox(18,103,661,233,'시즌별 성적','리그 기록  ·  '+history.length+'시즌')+cols(18,133,661,[['시즌',13,'start'],['대회',128,'start'],['순위',335],['결과',468],['다음 시즌',649]]);
      a+=map(history,(p,i)=>{
        let Y=157+24*i,now=p===current;
        return rowbg(18,Y,661,i,now?wg:'',24)+n(31,Y+17,cut(p.season,92),now?gold:txt,1,'start')+t(146,Y+17,cut(p.division,146))+rt(353,Y+17,cut(p.position,53),now?gold:txt,1)+rt(486,Y+17,cut(p.outcome,110),/우승|승격/.test(p.outcome)?green:txt)+rt(667,Y+17,cut(history[i+1]?.division||'–',155),now?gold:txt)
      });
      if(!history.length)a+=empty(18,157,661,95);
      a+=hr(30,264,637)+u(31,287,'우승 명판',mut,1)+(cup?m.image('comp',cup.name,108,269,23,23)+m.image('plate',cup,141,268,157,24):'')+rt(667,287,cup?cut([cup.line,cup.name,cup.mgr].filter(Boolean).join(' · '),354):'기록 없음',cup?gold:mut,1)+u(31,318,'시즌 도장',mut,1)+rt(667,318,cut(stamps.join(' / ')||'기록 없음',524),txt,1);
      const awards=[];
      if(mv)awards.push(['올해의 선수',mv,'평점 '+metric(mv.rating,2)]);
      for(const [key,title,unit] of [['goals','득점왕','골'],['assists','도움왕','도움'],['minutes','최다 출전 시간','분'],['starts','최다 선발','경기']]){
        const ls=leaders(key);ls.slice(0,key==='goals'?2:1).forEach(p=>awards.push([key==='goals'||key==='assists'?leadLabel(ls,p,key,title):(ls.length>1?'공동 ':'')+title,p,tagged(p[key],unit)]))
      }
      a+=pbox(689,103,573,233,'이번 시즌 구단 수상','선수단 기록 기준',gold)+cols(689,133,573,[['부문',13,'start'],['선수',185,'start'],['기록',468],['출전 시간',557]]);
      a+=map(awards,([s,p,v],i)=>{let y=157+i*24;return rowbg(689,y,573,i,!i?wg:'',24)+t(702,y+17,s,!i?gold:txt)+en(874,y+17,cut(p.name,165),light,1)+rt(1157,y+17,v,!i?gold:txt,1)+rt(1246,y+17,p.minutes?fmt(p.minutes)+'분':'–',mut)});
      if(!awards.length)a+=empty(689,157,573,145);
      a+=footer(689,306,573,'올해의 선수 선정 기준',minApps+'경기 이상 출전자 중 평점 1위',txt);
      const past=D.past||{},matches=arr(past.players).filter(p=>(!past.club||past.club===D.club)&&arr(p.s).length),
        samePlayer=(p,q)=>q.name===p.name&&(p.id==null||q.id==null||String(p.id)===String(q.id)),player=attacks.find(p=>matches.some(q=>samePlayer(p,q))),histp=[];
      if(player){
        histp.push(...arr(matches.find(q=>samePlayer(player,q)).s).filter(v=>Array.isArray(v)&&v[0]&&v[0]!==D.season&&known(v[2])&&known(v[3])&&known(v[4])).slice(-4).map(v=>[v[0],+v[2],+v[3],+v[4]]));
        histp.push([D.season,player.apps,value(player.goals),value(player.assists)]);
      }
      a+=pbox(18,346,661,337,(player?cut(player.name,210)+'  ·  ':'')+'시즌별 공격 포인트',done?'시즌 종료':'이번 시즌 진행 중');
      if(histp.length){
        const upper=Math.max(1,...histp.map(r=>r[2]+r[3])),ax=i=>77+i*544/Math.max(1,histp.length-1),ay=v=>474-v*67/upper;
        a+=map([0,upper],v=>n(53,ay(v)+4,v,dim,0,'end',13)+ln(66,ay(v),651,ay(v),line,1,'stroke-dasharray="3 3"'))+scatterLine(histp.map(([s,p,g,b],i)=>[ax(i),ay(g+b)]),gold,panel,3);
        a+=map(histp,([s,p,g,b],i)=>n(ax(i),ay(g+b)-10,g+b,gold,1,'middle')+n(ax(i),502,cut(s,88),mut,0,'middle',13));
        a+=cols(18,513,661,[['시즌',13,'start'],['경기',176],['득점',262],['도움',348],['공격 포인트',485],['전년 대비',646]]);
        a+=map(histp,([s,p,g,b],i)=>{let y=537+i*22,v=g+b,now=i===histp.length-1;return rowbg(18,y,661,i,now?wg:'',22)+n(31,y+16,cut(s,110),now?gold:txt,1,'start')+map([p,g,b,v],(m,j)=>n([194,280,366,503][j],y+16,m,j===3?gold:txt,j===3))+delta(664,y+16,i?v-histp[i-1][2]-histp[i-1][3]:0)});
        a+=footer(18,653,661,histp.length+'시즌 합계',sum(histp,1)+'경기  ·  '+sum(histp,2)+'골  ·  '+sum(histp,3)+'도움  ·  공격 포인트 '+(sum(histp,2)+sum(histp,3))+'개',light);
      }else a+=empty(18,376,661,306);
      a+=pbox(689,346,573,337,'개인 기록 상위 5명','출전 선수 기준');
      for(let k=0;k<4;k++){
        let x=703+(k%2)*282,y=401+Math.floor(k/2)*146,key=['minutes','goals','assists','rating'][k],a1=top(key).filter(p=>key!=='rating'||p.apps>=5).slice(0,5);
        a+=t(x,y,['출전 시간 (분)','득점','도움','평점  ·  5경기 이상'][k],mut,1)+hr(x,y+8,261);
        a+=map(a1,(p,i)=>{let Y=y+28+22*i,b=p[key]===a1[0][key];return en(x,Y,cut(p.name,139,13),b?light:txt,b,'start',13)+(key==='rating'?rate(x+259,Y,p.rating):bar(x+147,Y-7,59,p[key]/a1[0][key],b?gold:steel)+num(x+259,Y,p[key],b?gold:txt,b))});
        if(!a1.length)a+=empty(x,y+10,260,110);
      }
      a+=vs(974,387,279)+hr(702,528,544);
      return wrap(7,a,'구단 수상은 선수단 기록으로 집계   ·   개인 순위 동률 시 출전 많은 순')
    }

    return [page1,page2,page3,page4,page5,page6,page7][idx-1]();
  }


  // 4:5 is its own grid. No scaled screenshot of a wide page, no duplicate offscreen tables.
  function r3Portrait(m,idx,cont,no,total) {
    const {d,o,sq,mine,xi,fm,yg,mvp}=m, data=o.style==='data', c=data?'#f2ca68':'#ffce72',
      white='#f1f5fb',mut=data?'#b3bac5':'#b3c7df',gr=data?'#83d5a6':'#6be2c6',bad='#ff9794',
      bg=m.venue?.back||(data?'#101215':'#091321'),pane=m.venue?.surface||(data?'#1a1d21':'#12253b'),soft=data?'#212429':'#192f49',
      edge=m.venue?.edge||(data?'#373b41':'#2c435e'),hi=data?'#3b3529':'#413a2c',radius=m.venue||data?3:16;
    const items=(a,f)=>a.map(f).join(''), valid=v=>v!=null&&v!==''&&isFinite(+v),
      nv=(v,k='')=>valid(v)?(+v).toLocaleString('en-US')+k:'–',
      rect=(x,y,w,h,f,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`,
      dot=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`,
      line=(x,y,w)=>rect(x,y,w,1,edge);
    function tx(x,y,s,size=21,color=white,anchor='start',limit=900,bold=false){
      let a=0,t='';
      for(const ch of String(s==null||s===''?'–':s)){
        a+=size*(/[ \-\.]/.test(ch)?.35:/[a-z0-9]/.test(ch)?.62:/[A-Z]/.test(ch)?.8:1);
        if(a>limit){t=Array.from(t).slice(0,-1).join('')+'…';break;}t+=ch;
      }
      return `<text x="${x}" y="${y}" font-family="YgLatin,Pretendard, Noto Sans KR, YgLatin,Malgun Gothic, sans-serif" font-size="${size}" text-anchor="${anchor}" font-weight="${bold?700:400}" fill="${color}">${esc(t)}</text>`;
    }
    const end=(x,y,s,sz=21,col=white,max=250)=>tx(x,y,s,sz,col,'end',max,true);
    const box=(x,y,w,h,s,r='')=>rect(x,y,w,h,pane,radius)+rect(x+1,y+1,w-2,53,soft,radius)+rect(x+17,y+17,4,22,c)+tx(x+34,y+36,s,22,white,'start',w-(r?210:55),true)+(r?end(x+w-18,y+35,r,18,mut,w*.47):'');
    const noData=(y,x=540)=>tx(x,y,'기록 없음',21,mut,'middle');
    const bar=(x,y,w,v)=>rect(x,y,w,7,edge,3)+rect(x,y,w*Math.max(0,Math.min(1,v||0)),7,c,3);
    const fallback=(x,y,p,w=38,type='face')=>{
      const v=type==='face'?p&&p.name:type==='club'?d.club:p;
      return dot(x+w/2,y+w/2,w*.5,edge)+tx(x+w/2,y+w*.66,String(v||'–').slice(0,1),Math.max(15,w*.39),c,'middle',w,true)+m.image(type,p,x,y,w,w);
    };
    const played=sq.filter(p=>p.apps>0),sorted=k=>played.filter(p=>p[k]>0).sort((a,b)=>b[k]-a[k]||(b.apps||0)-(a.apps||0));
    function grid(x,y,w,cols,rows,H=35,high=()=>false){
      const cell=(row,Y,header,on)=>items(cols,([label,offset,align,max],j)=>{
        const s=header?label:row[j],right=align!=='l';
        return tx(x+offset,Y,s,header?18:H<32?18:20,header?mut:on?c:j===0?white:txtColor(s),right?'end':'start',max||106,!header&&(on||j===0||j===cols.length-1));
      });
      function txtColor(v){return typeof v==='string'&&/^7\.\d\d$/.test(v)?gr:white;}
      return cell([],y+24,true,false)+line(x+12,y+35,w-24)+(rows.length?items(rows,(r,i)=>{
        let rowY=y+36+i*H,on=high(r,i);
        return rect(x+2,rowY,w-4,H,on?hi:i%2?soft:pane)+cell(r,rowY+Math.floor(H/2)+7,false,on);
      }):noData(y+100,x+w/2));
    }
    function metrics(y,arr){
      const span=1016/arr.length;
      return items(arr,([label,v],i)=>rect(32+i*span,y,span-8,109,pane,radius)+tx(48+i*span,y+34,label,19,mut,'start',span-40)+end(32+(i+1)*span-25,y+86,v,32,i?white:c,span-30));
    }
    let out=rect(0,0,1080,1350,bg)+rect(0,0,1080,5,c)+fallback(32,38,null,72,'club')+
      tx(127,57,[d.club,d.season,d.division].filter(Boolean).join('   ·   '),20,mut,'start',750)+
      tx(125,110,LEGACY_CARD_LABELS[idx-1]+(cont?' · 이어서':''),37,white,'start',730,true)+end(1045,103,no+' / '+total,26,c);
    const st=Object.assign({},d.status,mine),t=d.table,top=sorted('minutes');
    if(idx===1){
      out+=metrics(145,[[d.seasonComplete?'최종 순위':'현재 순위',nv(st.pos||st.position,'위')],['승점',nv(st.points,'점')],['리그 경기',nv(st.played,'경기')],['승률',st.played>0&&valid(st.won)?(100*st.won/st.played).toFixed(1)+'%':'–']]);
      const series=d.chart.rounds.filter(v=>v.pos>0).slice(-46);
      out+=box(32,272,1016,323,'순위 변화',series.length?series[0].round+'~'+series[series.length-1].round+'라운드':'');
      if(series.length){
        const lo=Math.min(...series.map(v=>+v.pos)),hi=Math.max(lo+1,...series.map(v=>+v.pos)),
          pt=i=>[113+i*870/Math.max(1,series.length-1),366+152*(series[i].pos-lo)/(hi-lo)];
        out+=tx(49,373,lo+'위',18,mut)+tx(49,524,hi+'위',18,mut)+line(108,366,890)+line(108,518,890)+
          `<polyline fill="none" stroke="${c}" stroke-width="4" points="${series.map((q,i)=>pt(i).join(',')).join(' ')}"/>`+
          items(series,(q,i)=>dot(...pt(i),5,c)+(i%Math.ceil(series.length/10)?'':tx(pt(i)[0],563,q.round+'R',18,mut,'middle')));
      }else out+=noData(455);
      const start=Math.max(0,Math.min(t.length-7,t.indexOf(mine)-3));
      out+=box(32,611,1016,397,'리그 순위',d.seasonComplete?'시즌 종료':'현재 순위')+grid(32,665,1016,[['순위',70],['구단',105,'l',360],['경기',533],['승',620],['무',695],['패',770],['득실차',880],['승점',991]],t.slice(start,start+7).map(v=>[v.pos,v.team,v.played,v.won,v.drawn,v.lost,v.gd,v.points]),41,r=>r[1]===mine.team);
      out+=box(32,1026,1016,247,'선수단 기록')+grid(32,1080,1016,[['부문',22,'l',225],['선수',336,'l',420],['기록',989]],['goals','assists','minutes'].map((k,i)=>{let p=sorted(k)[0];return [['득점','도움','출전 시간'][i],p?p.name:'기록 없음',p?nv(p[k],['골','개','분'][i]):'–']}),45);
    }else if(idx===2||idx===3){
      const comp=idx===3;
      function field(x,y,w,h,slots,title,other){
        const seq=slots.length?slots:xi,pts=m.coords(seq),photo=!comp&&!data&&new Set(pts.map(p=>p[1])).size<6;
        let b=box(x,y,w,h,title,slots.length?(comp&&m.compFormation)||formLabel(d.formation,d.lineup)||'':'기록 없음');
        let X=x+12,Y=y+66,F=w-24,G=h-80,col=data?'#1c2927':'#113c44',pen=data?'#435855':'#437277';
        b+=rect(X,Y,F,G,col,5)+rect(X,Y+G/2,F,2,pen)+`<circle cx="${X+F/2}" cy="${Y+G/2}" r="${F*.12}" fill="none" stroke="${pen}" stroke-width="2"/>`;
        for(let u of [0,1])b+=`<rect x="${X+F*.28}" y="${Y+u*G*.84}" width="${F*.44}" height="${G*.16}" fill="none" stroke="${pen}" stroke-width="2"/>`;
        b+=items(seq,(q,i)=>{
          let px=X+F*pts[i][0],py=Y+G*pts[i][1],p=slots.length?q.p:null,diff=p&&other&&other[i]&&other[i].p&&p.name!==other[i].p.name;
          const width=Math.min(comp?116:180,F/Math.max(1,pts.filter(z=>z[1]===pts[i][1]).length)-4);
          return (photo&&p?fallback(px-24,py-50,p,48):'')+rect(px-width/2,py-4,width,34,diff?c:pane,4)+tx(px,py+19,p?lastName(p.name):'–',comp?17:20,diff?bg:white,'middle',width-7,true)+tx(px,py+(photo?50:-15),q.pos,17,mut,'middle',width,true)
        });
        return b+(seq.length?'':noData(Y+G*.5,X+F*.5));
      }
      if(comp){
        out+=items(m.leaders.slice(0,6),(L,i)=>{const x=32+(i%2)*516,y=145+Math.floor(i/2)*382,w=500,h=364,[f,...rest]=L.top;
          return box(x,y,w,h,L.t,L.u+' · 시즌')+fallback(x+24,y+76,f.p,64)+tx(x+104,y+112,f.p.name,25,white,'start',250,true)+tx(x+104,y+140,[reviewPosition(f.p.pos),f.p.apps?f.p.apps+'경기':''].filter(Boolean).join(' · '),18,mut,'start',250)
            +end(x+w-24,y+128,nv(f.v),48,c,150)+line(x+20,y+166,w-40)+items(rest.slice(0,4),(q,j)=>{const Y=y+208+j*40;return tx(x+24,Y,q.r+'위',19,mut)+tx(x+80,Y,q.p.name,21,white,'start',300)+end(x+w-24,Y,nv(q.v),21,white)})
            +(rest.length?'':noData(y+260,x+w/2));});
      }else{
        out+=field(32,145,1016,682,xi,m.xiTitle);
        out+=box(32,843,1016,131,'올해의 선수',mvp?'야고비 집계':'')+(mvp?fallback(51,905,mvp,52)+tx(122,942,mvp.name,24,white,'start',470,true)+end(1027,942,nv(mvp.apps,'경기')+'    '+nv(mvp.goals,'골')+'    평점 '+(+mvp.rating).toFixed(2),22,c,420):noData(943));
        out+=box(32,990,1016,283,'공격 포인트')+grid(32,1044,1016,[['선수',22,'l',430],['경기',576],['득점',713],['도움',849],['합계',990]],played.slice().sort((a,b)=>(+b.goals||0)+(+b.assists||0)-(+a.goals||0)-(+a.assists||0)).slice(0,5).map(p=>[p.name,p.apps,p.goals,p.assists,(+p.goals||0)+(+p.assists||0)]),36);
      }
    }else if(idx===4){
      let ls=sq.slice().sort((a,b)=>(b.minutes||0)-(a.minutes||0)), cap=32;
      out+=metrics(145,[['등록',nv(ls.length,'명')],['출전',nv(played.length,'명')],['총 출전 시간',nv(played.reduce((a,p)=>a+(+p.minutes||0),0),'분')]]);
      out+=box(32,271,1016,1002,'선수단 기록',ls.length>cap?'시간 상위 '+cap+'명':'출전 시간 순');
      const step=Math.min(39,Math.floor(890/Math.max(1,Math.min(cap,ls.length))));
      out+=grid(32,325,1016,[['선수',data?17:58,'l',279],['역할',391],['나이',468],['경기',545],['선발',632],['시간(분)',758],['득점',826],['도움',898],['평점',991]],ls.slice(0,cap).map(p=>[p.name,reviewPosition(p.pos),p.age,p.apps,p.starts,nv(p.minutes||null),p.apps?p.goals:'–',p.apps?p.assists:'–',p.rating>0?(+p.rating).toFixed(2):'–']),step,(r,i)=>i===0);
      if(!data)out+=items(ls.slice(0,cap),(p,i)=>fallback(45,363+i*step,p,step-5));
    }else if(idx===5){
      out+=metrics(145,[['지출',d.market.paid],['수입',d.market.received],['순지출',d.market.net]]);
      let deals=m.moves[cont],step=Math.min(45,Math.floor(811/Math.max(1,deals.length)));
      out+=box(32,272,1016,1001,'선수별 이적 장부',nv(deals.length,'건'))+grid(32,326,1016,[['구분',20,'l'],['일자',111,'l',147],['선수',282,'l',293],['상대 구단',590,'l',172],['이적료',990,'r',210]],deals.map(q=>[q.incoming?'영입':'방출',String(q.date||'').replace(/-/g,'.'),q.player,q.club,q.loan?'임대':q.free?'자유 이적':q.fee||m.money(q.amount)]),step);
      const barY=deals.length?Math.min(1175,390+deals.length*step):469;
      out+=line(53,barY,970)+tx(54,barY+33,'임대 복귀   '+nv(m.returns,'건')+(m.extra?'    ·    전체 장부에서 추가 '+m.extra+'건 확인':''),19,mut);
      if(deals.length<=12){
        const paid=deals.filter(p=>p.amount>0).sort((a,b)=>b.amount-a.amount).slice(0,4);
        const baseY=barY+81,rowH=Math.min(69,Math.floor((1245-baseY)/Math.max(1,paid.length)));
        if(paid.length)out+=tx(54,baseY,'이적료 상위 거래',21,white,'start',620,true)+end(1018,baseY,'금액 기준',18,mut);
        out+=items(paid,(p,i)=>tx(55,baseY+(i+1)*rowH,p.player,21,white,'start',300)+bar(374,baseY+(i+1)*rowH-14,406,p.amount/paid[0].amount)+end(1019,baseY+(i+1)*rowH,p.fee||m.money(p.amount),20,c));
      }
    }else if(idx===6){
      const count=Math.min(30,t.length),step=Math.min(36,Math.floor(853/Math.max(1,count)));
      out+=box(32,145,1016,957,d.division||'리그 순위',t.length>30?'상위 30팀':nv(t.length,'팀'))+grid(32,199,1016,[['순위',72],['구단',106,'l',370],['경기',544],['승',633],['무',710],['패',786],['득실차',887],['승점',991]],t.slice(0,count).map(q=>[q.pos,q.team,q.played,q.won,q.drawn,q.lost,q.gd,q.points]),step,r=>r[1]===mine.team);
      out+=box(32,1117,1016,156,'컵 대회')+(d.cups.length?items(d.cups.slice(0,3),(p,i)=>tx(53,1198+i*30,p.name,20,white,'start',490)+end(1025,1198+i*30,p.outcome,20,c,474)):noData(1230));
    }else{
      out+=box(32,145,1016,302,'트로피와 명판',m.glory.stamps.slice(0,2).join(' · '));
      if(m.trophies.length){
        const p=m.trophies[0];
        out+=fallback(60,223,p.name,137,'comp')+tx(229,273,p.name,30,c,'start',770,true)+tx(229,321,p.line||p.season,21,white,'start',778)+(p.mgr?tx(229,356,p.mgr,19,mut):'')+m.image('plate',p,230,377,320,41);
      }else out+=noData(327);
      let awards=[['올해의 선수',mvp,'rating'],['득점 1위',sorted('goals')[0],'goals'],['최다 도움',sorted('assists')[0],'assists'],['최다 출전 시간',top[0],'minutes']];
      out+=box(32,465,1016,307,'시즌 개인 기록','야고비 집계')+grid(32,519,1016,[['부문',22,'l',294],['선수',350,'l',405],['기록',980]],awards.map(([s,p,k])=>[k==='goals'||k==='assists'?leadLabel(played,p,k,s):s,p?p.name:'기록 없음',p?k==='rating'?(+p.rating).toFixed(2):nv(p[k]):'–']),48);
      out+=box(32,789,1016,484,'구단 시즌별 기록')+grid(32,843,1016,[['시즌',22,'l',163],['대회',217,'l',393],['순위',699],['결과',993,'r',275]],d.careerSeasons.slice(-9).map(p=>[p.season,p.division,p.position,p.outcome]),41);
    }
    return out+line(32,1291,1016)+tx(32,1326,[d.gameDate,d.seasonComplete?'시즌 종료':'시즌 진행 중'].filter(Boolean).join('  ·  '),18,mut)+end(1048,1326,'Made with Yagobi',18,mut);
  }

  function rcBuild(d, o) {
    if (o.kind !== 'project') return r3Pages(d,o);
    var P = rcProjectPages(d, o);
    return P.map(function (p, i) { return rcFrame(d, o, p[0], i + 1, P.length, p[1], ''); });
  }

  function rcOpts() {
    if (!state.rc) { var o = { kind: 'season', shape: 'land', theme: 'club', px: 'full', seasons: null, at: 0, off: {} }; try { var sv = JSON.parse(localStorage.getItem('yagobi.recap') || '{}'); if (sv.off && typeof sv.off === 'object') o.off = sv.off; ['kind', 'shape', 'theme', 'px'].forEach(function (k) { if (typeof sv[k] === 'string') o[k] = sv[k]; }); } catch (e) { } state.rc = o; }
    if (!/^(gfx|data)$/.test(state.rc.style)) state.rc.style=r3Style();
    return state.rc;
  }
  function rcSave(d, o, pages, idx, next, k, tag) {
    var holder = document.createElement('div'); holder.style.cssText = 'position:fixed;left:-99999px;top:0'; if (pages[idx]?.nodeName==='CANVAS') holder.appendChild(pages[idx]); else holder.innerHTML = pages[idx]; document.body.appendChild(holder);
    var px720 = o.shape === 'land' && o.px === 'fmk' ? { w: 1280, h: 720 } : null; if (px720 && !k) { k = 0.8; tag = tag || '_1280'; }   // png-720-v1 on rv-saveall's scale (1600×900 page × .8)
    rcLoadImages(holder, function () { rcPng(holder.lastChild, function (blob) { holder.remove(); if (!blob) return next(false);
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Yagobi_리캡_' + (d.club || 'club') + '_' + (o.kind === 'project' ? '프로젝트' : (d.season || '').replace('/', '-')) + (tag || '') + '_' + (idx < 9 ? '0' : '') + (idx + 1) + '.png'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); next(true); }, k); });
  }
  function rcShow(i) {
    var v = $('view-recap'), pages = state.rcPages || [], o = rcOpts(), sc = v && v.querySelector('.rc-scale'); if (!sc || !pages.length) return;
    o.at = (i + pages.length) % pages.length; sc.innerHTML = pages[o.at]; sc.querySelectorAll('[data-r3go]').forEach(function(b){b.setAttribute('tabindex','0');}); v.querySelector('.rc-no').textContent = (o.at + 1) + ' / ' + pages.length;
    [].forEach.call(v.querySelectorAll('.rc-th'), function (b, n) { b.classList.toggle('on', n === o.at); });
    rcLoadImages(sc); rcFit();
    // trophy-engrave-v1: the first time a season's plate is seen, it is engraved line by line (viewer only; the saved PNG is the finished plate)
    try { var pg = sc.firstChild, eg = pg && pg.querySelector('.rc-eng.new'), dd = state.data; if (eg && dd && dd.seasonComplete && engFxOn()) { var ek = careerKey(dd, 'engraved'), sig0 = (dd.season || '') + '|' + [].map.call(pg.querySelectorAll('.rc-trt > b,.r3-plate .rc-pln'), function (b) { return b.textContent; }).join(','); if (localStorage.getItem(ek) !== sig0) { pg.classList.add('rc-engrave'); localStorage.setItem(ek, sig0); } } } catch (e) { }
    }
    function dashRecapReady(again) {
      if (window.YG.dash && window.YG.mods.tale && window.YG.coHist) return true;
      loadMod('dash', function () { if (!matchOnNow() && window.YG.dash) window.YG.dash.ready(again); });
      return false;
  }
  // The recap section: pick what, shape and colour; the pages redraw at once, to read here or save as PNG.
  function renderRecap(d) {
    if(d && d.seasonComplete && !window.YG.reviewFinal(d)) d=Object.assign({},d,{seasonComplete:false});
    var v = $('view-recap'); if (!v) return;
    var o = rcOpts(), seasons = (d.seasonLines || []).map(function (l) { return l.season; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).sort();
    if (!o.seasons) o.seasons = seasons.slice(-3);
    o.seasons = o.seasons.filter(function (x) { return seasons.indexOf(x) >= 0; });
    if (o.kind === 'project' && seasons.length < 2) o.kind = 'season';
    var s = d.status || {}, doc = ''; try { doc = aiOn(d) && d.ai.documentary ? d.ai.documentary.title || '' : ''; } catch (e) { }
    var sig = [o.kind, o.shape, o.style, o.theme, o.px, d.updated, s.points, Object.keys(o.off).filter(function (k) { return o.off[k]; }).join('+'), o.seasons.join(','), d.club, d.season, d.gameDate, s.played, s.position, !!d.seasonComplete, doc, (d.squad || []).length].join('|');
    if (v.getAttribute('data-sig') === sig && v.querySelector('.rc-scale')) { rcFit(); return; }
    v.setAttribute('data-sig', sig);
    if (!matchOnNow() && !v.dashAsk) {
      v.dashAsk = 1;
      dashRecapReady(function () { if (state.data && !matchOnNow()) { v.removeAttribute('data-sig'); renderRecap(state.data); } });
    }
    if (!window.YG.mods.xbook && !v.xbAsk) { v.xbAsk = 1; loadMod('xbook', function () { if (window.YG.mods.xbook) { v.removeAttribute('data-sig'); try { if (state.data) renderRecap(state.data); } catch (e) { } } }); }   // xbook-v1
    var pages = []; if (o.kind !== 'project' || o.seasons.length >= 2) { try { pages = rcBuild(d, o); } catch (er) { diagNote('recap pages '+er); pages = []; } }
    state.rcPages = pages; if (o.at >= pages.length) o.at = 0;
    var seg = function (key, opts) { return '<div class="seg">' + opts.map(function (x) { return '<button type="button" class="' + (o[key] === x[0] ? 'on' : '') + '"' + (x[2] ? ' disabled title="' + x[2] + '"' : '') + ' data-rcset="' + key + ':' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>'; };
    var tw = o.shape === 'land' ? 1600 : 1080, th = o.shape === 'land' ? 900 : 1350, tk = o.shape === 'land' ? 0.11 : 0.1;
    var choices = R3_KEYS.map(function(k,i){return [k,LEGACY_CARD_LABELS[i]];});
    var selected = o.kind === 'season' ? choices.filter(function (x) { return !o.off[x[0]]; }).length + '종 선택' : o.seasons.length + '시즌 선택';
    var reopen = !!v.querySelector('details.rc-options[open]');
    v.innerHTML = '<div class="story-bar"><div><b>시즌 결산</b><span>' + (d.seasonComplete ? '이번 시즌을 장표로 정리했어요' : '지금까지를 정리한 중간 리포트예요 · 시즌이 끝나면 최종판으로 바뀌어요') + ' · 여기서 넘겨 보거나 이미지로 저장해서 올리세요</span></div><button type="button" class="primary rc-film" data-rcfilm="1" title="장면을 자동으로 넘기며 시즌을 다시 봐요">▶ 필름으로 보기</button><button type="button" class="ghost" data-rcpost="1" title="커뮤니티 글에 맞춘 세로 4장 + 한 줄 요약 + 글 본문">📤 커뮤니티에 올리기</button><button type="button" class="ghost" data-rcsave="one"' + (pages.length ? '' : ' disabled') + '>이 장 저장</button><button type="button" class="primary" data-rcsave="all"' + (pages.length ? '' : ' disabled') + '>' + selected + ' · 전체 ' + pages.length + '장 저장</button></div>'
      + (o.kind === 'season' && capsuleKept(d) ? modPiece('capsule', 'render', [d, 'recap']) : '')
      + '<div class="card rc-ctl"><div class="rc-opt"><span>무엇을</span>' + seg('kind', [['season', d.seasonComplete ? '이번 시즌' : '지금까지 · 중간 리포트'], ['project', '여러 시즌 합산', seasons.length < 2 ? '두 시즌 이상 기록되면 열려요' : '']]) + '</div>'
      + (o.kind === 'project' ? '<div class="rc-opt"><span>어느 시즌</span><div class="rc-chk">' + seasons.map(function (sn) { return '<label><input type="checkbox" value="' + esc(sn) + '"' + (o.seasons.indexOf(sn) >= 0 ? ' checked' : '') + '> ' + esc(sn) + '</label>'; }).join('') + '</div></div>' : '')
      + (o.kind === 'season' ? '<div class="r3-options"><div class="rc-opt"><span>스타일</span>' + seg('style', [['gfx', '그래픽형'], ['data', '데이터형']]) + '</div>' + '<div class="rc-opt"><span>모양</span>' + seg('shape', [['land', '가로 16:9 · 발표 · 커뮤니티'], ['port', '세로 4:5 · 모바일 · 인스타']]) + '</div>' + '</div>' : '')
      + (o.kind === 'season' ? '<div class="rc-opt"><span>넣을 항목</span><div class="seg rc-pick">' + choices.map(function (x) { return '<button type="button" class="' + (o.off[x[0]] ? '' : 'on') + '" data-rcpage="' + x[0] + '">' + (o.off[x[0]] ? '' : '✓ ') + x[1] + '</button>'; }).join('') + '</div></div>' : '')
      + '<p class="rc-msg" aria-live="polite"></p></div>'
      + (pages.length ? '<div class="rc-nav"><button type="button" class="ghost" data-rcstep="-1">‹ 이전</button><b class="rc-no"></b><button type="button" class="ghost" data-rcstep="1">다음 ›</button></div><div class="rc-stage"><div class="rc-scale"></div></div>'
        + '<div class="rc-ths">' + pages.map(function (pg, i) { var nm = (pg.match(/<em>([^<]*)<\/em>/) || [])[1] || ''; return '<button type="button" class="rc-th" data-rcgo="' + i + '"><span class="rc-thin" style="width:' + Math.round(tw * tk) + 'px;height:' + Math.round(th * tk) + 'px"><span style="display:block;transform:scale(' + tk + ');transform-origin:0 0;width:' + tw + 'px;height:' + th + 'px">' + pg + '</span></span><em>' + (i + 1) + ' ' + nm + '</em></button>'; }).join('') + '</div>'
        : '<div class="card"><p class="empty">' + (o.kind === 'project' ? '합산할 시즌을 두 개 이상 골라 주세요.' : '넣을 장을 하나 이상 골라 주세요. 기록이 조금 더 쌓여야 나오는 장도 있어요.') + '</p></div>')
      + '<details class="card rc-options"><summary>저장 옵션</summary><div class="rc-ctl"></div></details>';
    function optionRows() {
      return '<div class="rc-opt"><span>각인</span><div class="seg"><button type="button" class="' + (engMgrOn() ? '' : 'on') + '" data-engset="mgr:0">감독 이름 빼기</button><button type="button" class="' + (engMgrOn() ? 'on' : '') + '" data-engset="mgr:1"' + (d.manager ? '' : ' disabled title="게임에서 감독 이름을 아직 못 읽었어요"') + '>감독 이름 새기기</button></div><div class="seg"><button type="button" class="' + (engFxOn() ? 'on' : '') + '" data-engset="fx:1">새김 효과</button><button type="button" class="' + (engFxOn() ? '' : 'on') + '" data-engset="fx:0">효과 끄기</button></div></div>'
        + (o.kind === 'project' ? '<div class="rc-opt"><span>모양</span>' + seg('shape', [['land', '가로 16:9 · 발표 · 커뮤니티'], ['port', '세로 4:5 · 모바일 · 인스타']]) + '</div>' : '') + (o.shape === 'land' ? '<div class="rc-opt"><span>저장 크기</span>' + seg('px', [['full', '1600×900 · 더 선명하게'], ['fmk', '1280×720 · FM코리아에 딱 맞게']]) + '</div>' : '') + (o.kind === 'project' ? '<div class="rc-opt"><span>색</span>' + seg('theme', [['club', '구단 색'], ['navy', 'Yagobi 남색'], ['light', '밝은 종이']]) + '</div>' : '');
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
    var keep = function () { var o=rcOpts(); try { localStorage.setItem('yagobi.recap', JSON.stringify({ kind: o.kind, shape: o.shape, theme: o.theme, px: o.px, off: o.off })); } catch (e) { } };
    v.addEventListener('click', function (e) {
      var o = rcOpts(), b = e.target.closest('[data-rcset]'), dd = state.data; if (!dd) return;
      if (b) { if (b.disabled) return; var kv = b.getAttribute('data-rcset').split(':'); if (kv[0] === 'style') {
        o.style = kv[1] === 'data' ? 'data' : 'gfx';
        try { localStorage.setItem('yagobi.rc.style', o.style); } catch (_) {}
      } else { o[kv[0]] = kv[1]; if (kv[0] !== 'shape') o.at = 0; } keep(); return renderRecap(dd); }
      if ((b = e.target.closest('[data-engset]'))) { if (b.disabled) return; var ev = b.getAttribute('data-engset').split(':'); try { localStorage.setItem('yagobi.engrave.' + ev[0], ev[1]); } catch (er) { } v.removeAttribute('data-sig'); return renderRecap(dd); }   // trophy-engrave-v1
      if ((b = e.target.closest('[data-rcpage]'))) { var pid = b.getAttribute('data-rcpage'); o.off[pid] = !o.off[pid]; o.at = 0; keep(); return renderRecap(dd); }
      if ((b = e.target.closest('.rc-scale [data-r3go]'))) {
        var target = b.getAttribute('data-r3go');
        var index = (state.rcPages || []).findIndex(function (pg) { return pg.indexOf('data-r3="' + target + '"') >= 0; });
        if (index >= 0) rcShow(index);
        return;
      }
      if ((b = e.target.closest('[data-rcstep]'))) return rcShow(o.at + (+b.getAttribute('data-rcstep')));
      if ((b = e.target.closest('[data-rcgo]'))) return rcShow(+b.getAttribute('data-rcgo'));
      if (e.target.closest('[data-rcpost]')) return loadMod('recappost', function () { var m = window.YG.mods.recappost; if (m && state.data) m.open(state.data); });   // recappost-v1
      if (e.target.closest('[data-rcfilm]')) { var lmF = dd.liveMatch && dd.liveMatch.match; if (lmF && lmF.live && !lmF.done) { toast('🎬', '경기 중에는 안 켜져요', '경기가 끝나면 시즌 필름을 볼 수 있어요.', false); return; } return loadMod('film', function () { var m = window.YG.mods.film; if (m && state.data) m.open(state.data); }); } // 🎬 시즌 필름 (mod-film.js)
      if (!(b = e.target.closest('[data-rcsave]'))) return;
      var pages = state.rcPages || [], msg = v.querySelector('.rc-msg'); if (!pages.length || v.rcBusy) return;
      var saveOptions = Object.assign({},o), todo = b.getAttribute('data-rcsave') === 'all' ? pages.map(function (_, i) { return i; }) : [o.at], ok = 0; v.rcBusy = true; if (msg) msg.textContent = '이미지를 만드는 중…';
      (function run() {
        if (!todo.length) { v.rcBusy = false; var m2 = v.querySelector('.rc-msg'); if (m2) m2.textContent = ok ? (window.__yagobiShell ? '✅ ' + ok + '장을 다운로드 폴더 안 "' + String(dd.club || 'club').replace(/_/g, ' ') + ' ' + (o.kind === 'project' ? '프로젝트' : (dd.season || '').replace('/', '-')) + ' 리캡" 폴더에 모아 저장했어요.' : '✅ ' + ok + '장을 다운로드 폴더에 저장했어요.') : '저장하지 못했어요. 화면 캡처(Win+Shift+S)를 써 주세요.'; return; }
        rcSave(dd, saveOptions, pages, todo.shift(), function (good) { if (good) ok++; setTimeout(run, 450); });
      })();
    });
    v.addEventListener('keydown', function (e) {
      var b = e.target.closest('.rc-scale [data-r3go]');
      if (!b || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      var key = b.getAttribute('data-r3go');
      b.dispatchEvent(new MouseEvent('click', {bubbles:true}));
      var next = v.querySelector('.rc-scale [data-r3go="' + key + '"]');
      if (next) next.focus();
    });
    v.addEventListener('change', function (e) { if (!e.target.closest('.rc-chk')) return; var o = rcOpts(); o.seasons = [].map.call(v.querySelectorAll('.rc-chk input:checked'), function (c) { return c.value; }).sort(); o.at = 0; if (state.data) renderRecap(state.data); });
    window.addEventListener('resize', function () { try { rcFit(); } catch (e) { } });
  }

  // the same ceremony in the window that opens when a season ends (app.js openSeasonReview); false = nothing to show there
  function awardMount(box,S){
    if(!window.YG.awards||!window.YG.reviewFinal(S)||aoList(S).length<3||matchOnNow())return false;
    const again=()=>{if(box.isConnected)awardMount(box,S);},miss=RV_AWARD.needs.concat(RV_AWARD.mod).find(m=>!window.YG.mods[m]);
    if(miss){loadMod(miss,again,()=>{box.dispatchEvent(new Event('awfail'));});return true;}
    if(!rvLookKits.award){rvLookKits.award=window.YG.mods.awards(rvKitTools(()=>{const v=$('view-review');if(v){v.removeAttribute('data-sig');if(state.mode==='report')renderReview(state.data);}}));const css=document.createElement('style');css.id='rvLookCss-award';css.textContent=rvLookKits.award.css;document.head.appendChild(css);}
    if(!window.YG.mods.recapbold)loadMod('recapbold',()=>{});
    rvLookS=S;rvLookKits.award.mount(box,S,box.dataset.look||'now');return true;
  }
  return { rvForFm, storyOpen, awardMount, renderReview, renderRecap, rcOpts, RC_CSS, openBookShare, bookPng };
  };
})();
