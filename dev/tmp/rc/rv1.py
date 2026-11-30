p='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(p,encoding='utf-8').read()
def rep(x,y,n=1):
    global s
    assert s.count(x)==n,(s.count(x),x[:90]); s=s.replace(x,y)
# ---- recap builders: full lists and clickable players (used by the review screens) ----
rep(".slice(0, port ? 20 : 12), bestR0 = 0;",".slice(0, o.full ? 60 : port ? 20 : 12), bestR0 = 0;")
rep(", capAll = port ? 6 : 7, capOf",", capAll = o.full ? 99 : port ? 6 : 7, capOf")
rep("return '<div class=\"rc-pl' + (row.merged ? (q.deep ? ' dp' : ' up') : '') + '\" style=\"left:'","return '<div class=\"rc-pl' + (row.merged ? (q.deep ? ' dp' : ' up') : '') + '\" data-pid=\"' + esc(cleanName(x.name)) + '\" style=\"left:'")
rep("var awc = function (t, p, big, sub) { return p ? '<div class=\"rc-awc\">'","var awc = function (t, p, big, sub) { return p ? '<div class=\"rc-awc\" data-pid=\"' + esc(cleanName(p.name)) + '\">'")
rep("return '<div class=\"rc-tr\"><span class=\"c\"><u class=\"rc-pos g'","return '<div class=\"rc-tr\" data-pid=\"' + esc(cleanName(p.name)) + '\"><span class=\"c\"><u class=\"rc-pos g'")

# ---- mode plumbing ----
rep("    $('subs').hidden = mode !== 'live';\n","    $('subs').hidden = mode !== 'live'; if ($('rsubs')) $('rsubs').hidden = mode !== 'report';\n")
rep("    if (mode === 'report') { showView('report'); loadReport(false); }\n    else showView(state.view && state.view !== 'report' ? state.view : defaultView(state.data || {}));",
    "    if (mode === 'report') { if ($('view-review')) { showView('review'); try { renderReview(state.data); } catch (e) { } window.scrollTo(0, 0); } else { showView('report'); loadReport(false); } }\n    else showView(state.view && !isRepView(state.view) ? state.view : defaultView(state.data || {}));")
rep("  function setMode(mode, byUser) {","  function isRepView(v) { return v === 'report' || v === 'review'; }\n  function setMode(mode, byUser) {")
rep("var key = (view === 'report' ? 'report' : 'live') + '|' + view;","var key = (isRepView(view) ? 'report' : 'live') + '|' + view;")
rep("history.pushState({ y: 1, mode: view === 'report' ? 'report' : 'live', view: view }, '');","history.pushState({ y: 1, mode: isRepView(view) ? 'report' : 'live', view: view }, '');")
rep("    if (view !== 'report') state.view = view;","    if (!isRepView(view)) state.view = view;")
rep("    [].forEach.call(document.querySelectorAll('.sub'), function (b) { b.classList.toggle('on', b.getAttribute('data-view') === view); });\n    if (view === 'recap')","    [].forEach.call(document.querySelectorAll('#subs .sub'), function (b) { b.classList.toggle('on', b.getAttribute('data-view') === view); });\n    if (view === 'recap')")
rep("  [].forEach.call(document.querySelectorAll('.sub'), function (b) { b.onclick = function () { state.userChose = true; showView(b.getAttribute('data-view')); window.scrollTo(0, 0); }; });",
    "  [].forEach.call(document.querySelectorAll('#subs .sub'), function (b) { b.onclick = function () { state.userChose = true; showView(b.getAttribute('data-view')); window.scrollTo(0, 0); }; });\n  [].forEach.call(document.querySelectorAll('#rsubs .sub'), function (b) { b.onclick = function () { rvGo(b.getAttribute('data-rv')); }; });")
rep("    [].forEach.call(document.querySelectorAll('.sub'), function (b) { var k = b.querySelector('kbd'); if (k && k.textContent.trim().toUpperCase() === key) hit = b; });\n    if (hit) { if (state.mode !== 'live') setMode('live', true); state.userChose = true; showView(hit.getAttribute('data-view')); }",
    "    if (document.querySelector('.tw-ov, .celebrate')) return;\n    var rep = state.mode === 'report' && $('rsubs');\n    [].forEach.call(document.querySelectorAll(rep ? '#rsubs .sub' : '#subs .sub'), function (b) { var k = b.querySelector('kbd'); if (k && k.textContent.trim().toUpperCase() === key) hit = b; });\n    if (hit && rep) { rvGo(hit.getAttribute('data-rv')); return; }\n    if (hit) { if (state.mode !== 'live') setMode('live', true); state.userChose = true; showView(hit.getAttribute('data-view')); }")
rep("    else if (state.mode === 'report') loadReport(false);","    else if (state.mode === 'report') { if (state.rvPage === 'old' || !$('view-review')) loadReport(false); }")
rep("['recap', renderRecap, '시즌 리캡을']]","['recap', renderRecap, '시즌 리캡을'], ['review', renderReview, '시즌 결산을']]")

# ---- the review module ----
mod = r'''  // ══ Season review, drawn here like the LIVE screens (the report the mod writes stays reachable as "예전 결산 리포트").
  // One season at a time: the running one from live data, finished ones from a data snapshot kept at season end,
  // older ones (finished before snapshots existed) from the review page that was archived then.
  var RV_KEEP = ['career', 'club', 'season', 'division', 'nation', 'color', 'hasCrest', 'gameDate', 'seasonComplete', 'status', 'squad', 'records', 'market', 'table', 'lineup', 'formation', 'awards', 'clubAwards', 'cups', 'cupRuns', 'chart', 'trophies', 'trophyTotal', 'extras', 'media', 'leagueObjective', 'achievements', 'careerSeasons', 'seasonLines', 'news', 'paper', 'next', 'recent', 'mod'];
  function rvSnapKey(d) { return careerKey(d, 'rvsnaps'); }
  function rvSnapTick(d) {
    if (!d || !d.seasonComplete || !d.season || !(d.status && d.status.played)) return;
    var all = loadJson(rvSnapKey(d), []), id = (d.club || '') + '|' + d.season;
    if (all.some(function (x) { return x.id === id; })) return;
    var snap = {}; RV_KEEP.forEach(function (k) { if (d[k] != null) snap[k] = d[k]; });
    var text = ''; try { text = JSON.stringify(snap); } catch (e) { return; }
    if (text.length > 220000) { delete snap.extras; delete snap.paper; delete snap.news; }
    all.push({ id: id, season: d.season, club: d.club, pos: d.status.position, at: d.gameDate, d: snap });
    if (all.length > 8) all = all.slice(-8);
    try { localStorage.setItem(rvSnapKey(d), JSON.stringify(all)); } catch (e) { try { localStorage.setItem(rvSnapKey(d), JSON.stringify(all.slice(-3))); } catch (e2) { } }
  }
  function rvSeasons(d) {
    var out = [{ id: 'live', season: d.season || '이번 시즌', kind: 'live', pos: d.status && d.status.position }], seen = {}; seen[(d.club || '') + '|' + (d.season || '')] = 1;
    loadJson(rvSnapKey(d), []).slice().reverse().forEach(function (x) { if (x && x.id && x.d && !seen[x.id]) { seen[x.id] = 1; out.push({ id: x.id, season: x.season, club: x.club, kind: 'snap', pos: x.pos, d: x.d }); } });
    loadJson(srKey(d), []).slice().reverse().forEach(function (x) { if (x && x.id && x.html && !seen[x.id]) { seen[x.id] = 1; out.push({ id: x.id, season: x.season, club: x.club, kind: 'frozen', pos: x.pos, html: x.html, title: x.title }); } });
    return out;
  }
  var RV_PAGES = [['home', '한눈에'], ['table', '순위 · 대회'], ['players', '선수 · 베스트 11'], ['market', '이적 · 재정'], ['honours', '수상 · 업적 · 카드'], ['story', '신문 · 칼럼'], ['old', '예전 결산 리포트']];
  function rvGo(page) {
    if (!page) return;
    if (page === 'recap') { setMode('live', true); state.userChose = true; showView('recap'); window.scrollTo(0, 0); return; }
    if (state.mode !== 'report') setMode('report', true);
    state.rvPage = page;
    [].forEach.call(document.querySelectorAll('#rsubs .sub'), function (b) { b.classList.toggle('on', b.getAttribute('data-rv') === page); });
    if (page === 'old') { showView('report'); loadReport(false); window.scrollTo(0, 0); return; }
    showView('review'); var v = $('view-review'); if (v) v.removeAttribute('data-sig');
    try { renderReview(state.data); } catch (e) { diagNote('review ' + e); }
    window.scrollTo(0, 0);
  }
  // The blocks the recap images are made of, taken apart so the review screens can lay them out their own way.
  function rvBlocks(S) {
    var out = {}, box = document.createElement('div'), pages = [];
    try { pages = rcSeasonPages(S, { kind: 'season', shape: 'land', theme: 'club', seasons: [], full: true }); } catch (e) { diagNote('review blocks ' + e); pages = []; }
    pages.forEach(function (pg) {
      try { box.innerHTML = String(pg[1]).normalize('NFC'); } catch (e) { box.innerHTML = pg[1]; }
      var q = function (sel, n) { var e = box.querySelectorAll(sel)[n || 0]; return e ? e.outerHTML : ''; };
      if (pg[2] === 'cover') { out.chart = q('.rc-chart'); }
      if (pg[2] === 'xi') { out.pitch = q('.rc-pitch'); out.awards = q('.rc-aw'); }
      if (pg[2] === 'squad') { out.squadTiles = q('.rc-three'); out.squad = q('.rc-tb'); }
      if (pg[2] === 'transfer') { out.dealTiles = q('.rc-three'); out.dealsIn = q('.rc-card', 0); out.dealsOut = q('.rc-card', 1); }
      if (pg[2] === 'table') { out.table = q('.rc-ltc'); out.comps = q('.rc-comps'); out.weather = q('.rc-side > .rc-card', 0); out.moments = q('.rc-side > .rc-card', 1); }
      if (pg[2] === 'column') { out.column = q('.rc-cola'); out.grades = q('.rc-gr'); out.counter = q('.rc-side > .rc-card', 1); }
      if (pg[2] === 'trophy') { out.trophies = q('.rc-tpl'); out.runs = q('.rc-side > .rc-card', 0); out.won = q('.rc-side > .rc-card', 1); out.clubAwards = q('.rc-side > .rc-card', 2); }
    });
    return out;
  }
  function renderReview(d) {
    var v = $('view-review'); if (!v || !d || state.mode !== 'report') return;
    var page = state.rvPage || 'home'; if (page === 'old') return;
    var seasons = rvSeasons(d), cur = seasons.filter(function (x) { return x.id === (state.rvSeason || 'live'); })[0] || seasons[0];
    state.rvSeason = cur.id;
    var S = cur.kind === 'live' ? d : cur.kind === 'snap' ? cur.d : null, st = (S && S.status) || {}, done = !!(S && S.seasonComplete);
    var sig = [cur.id, page, state.version, d.gameDate, st.played, st.position, document.documentElement.getAttribute('data-theme') || ''].join('|');
    if (v.getAttribute('data-sig') === sig && v.firstChild) return;
    v.setAttribute('data-sig', sig);
    [].forEach.call(document.querySelectorAll('#rsubs .sub'), function (b) { b.classList.toggle('on', b.getAttribute('data-rv') === page); });
    var name = (RV_PAGES.filter(function (x) { return x[0] === page; })[0] || RV_PAGES[0])[1];
    var bar = '<div class="rvx-top"><div><b>' + esc(name) + '</b><span>' + esc(cur.kind === 'live' ? (done ? '시즌이 끝났어요 · 이 결산은 보관돼요' : '진행 중인 시즌의 중간 결산 · ' + (st.played || 0) + '경기 시점') : cur.kind === 'snap' ? '시즌이 끝난 날의 기록 그대로' : '예전 방식으로 보관된 결산') + '</span></div>'
      + '<div class="rvx-seasons">' + seasons.slice(0, 9).reverse().map(function (x) { return '<button type="button" class="' + (x.id === cur.id ? 'on' : '') + '" data-rvseason="' + esc(x.id) + '" title="' + esc((x.club || d.club || '') + (x.pos ? ' · ' + x.pos + '위' : '')) + '">' + esc(x.season) + (x.kind === 'live' && !done ? ' · 진행 중' : '') + '</button>'; }).join('') + '</div></div>';
    var card = function (title, small, inner, cls) { return inner ? '<div class="card rvx-card ' + (cls || '') + '"><h3>' + title + (small ? '<small>' + small + '</small>' : '') + '</h3>' + inner + '</div>' : ''; };
    var rc = function (inner, cls) { return inner ? '<div class="rvx-rc ' + (cls || '') + '">' + inner + '</div>' : ''; };
    var go = function (view, label) { return '<button type="button" class="linkbtn" data-rvlive="' + view + '">' + label + ' →</button>'; };
    var html = bar;
    if (!S) {
      // An older season: the page archived at the time, as it is.
      html += '<div class="card rvx-card"><h3>' + esc(cur.season + ' · ' + (cur.club || '')) + '<small>' + esc(cur.title || '') + '</small></h3><p class="rvx-note">이 시즌은 새 결산 화면이 생기기 전에 끝나서, 그때 보관된 결산을 그대로 보여 드려요. 앞으로 끝나는 시즌은 모든 화면으로 볼 수 있어요.</p></div><div class="sr-page rvx-frozen">' + cur.html + '</div>';
      v.innerHTML = html; return;
    }
    var B = rvBlocks(S), pk = {}; try { pk = seasonPicks(S); } catch (e) { pk = {}; }
    var k6 = function (list) { return '<div class="rvx-kpis n' + list.length + '">' + list.map(function (x) { return '<div class="rvx-k"><small>' + x[0] + '</small><b>' + x[1] + '</b><span>' + esc(x[2] || '') + '</span></div>'; }).join('') + '</div>'; };
    var m = S.market || {}, r = S.records || {}, gd = (st.goalsFor || 0) - (st.goalsAgainst || 0), n = (st.won || 0) + (st.drawn || 0) + (st.lost || 0);
    var wonT = []; (S.trophies || []).forEach(function (t) { if ((t.seasons || []).indexOf(S.season) >= 0) wonT.push(t.name); }); (S.cups || []).forEach(function (c) { if (c.winner && wonT.map(function (x) { return x.replace(/\s/g, ''); }).indexOf(String(c.name).replace(/\s/g, '')) < 0) wonT.push(c.name); });
    if (page === 'home') {
      var hl = ['', '']; try { hl = rcHeadline(S); } catch (e) { hl = [(S.club || '') + ' ' + (S.season || ''), '']; }
      html += '<div class="rvx-hero">' + (S.hasCrest && cur.kind === 'live' ? '<img class="rvx-crest" src="/img/crest?v=' + encodeURIComponent(S.club || '') + '" alt="" onerror="this.remove()">' : '<span class="rvx-crest ph">' + esc((S.club || 'Y').charAt(0)) + '</span>')
        + '<div class="rvx-hl"><span class="rvx-kick">' + esc((done ? '시즌 종료' : '중간 결산') + (S.gameDate ? ' · ' + ymd(S.gameDate) : '')) + '</span><h1>' + esc(hl[0]) + '</h1><p>' + esc([hl[1], S.season, S.division].filter(Boolean).join(' · ')) + '</p>'
        + '<div class="rvx-acts">' + (cur.kind === 'live' ? '<button type="button" class="primary" data-rvpage="recap">🖼️ 리캡 이미지 만들기</button>' : '') + '<button type="button" class="ghost" data-rvpage="story">📰 ' + (done ? '결산 특집호' : '신문 · 칼럼') + ' 읽기</button><button type="button" class="ghost" data-rvpage="players">👥 선수 기록 보기</button></div></div>'
        + '<div class="rvx-pos"><b>' + (st.position || '–') + '<i>위</i></b><span>' + (done ? '최종 순위' : '현재 순위') + (st.size ? ' · ' + st.size + '팀 중' : '') + '</span>' + (S.media ? '<em>시즌 전 예상 ' + S.media + '위</em>' : '') + '</div></div>';
      html += k6([['승점', st.points != null ? st.points : '–', st.ppg != null ? '경기당 ' + num(st.ppg, 2) + '점' : ''], ['승 · 무 · 패', (st.won || 0) + ' · ' + (st.drawn || 0) + ' · ' + (st.lost || 0), n ? '승률 ' + Math.round((st.won || 0) * 100 / n) + '%' : ''], ['득점 · 실점', (st.goalsFor || 0) + ' : ' + (st.goalsAgainst || 0), '득실 ' + (gd > 0 ? '+' : '') + gd],
        ['득점왕', pk.scorer && pk.scorer.goals ? esc(lastName(pk.scorer.name)) : '–', pk.scorer && pk.scorer.goals ? pk.scorer.goals + '골' : ''], ['최고 평점', pk.mvp ? esc(lastName(pk.mvp.name)) : '–', pk.mvp ? '평점 ' + num(pk.mvp.rating, 2) : ''], ['트로피', wonT.length + '개', wonT.length ? wonT.slice(0, 2).join(', ') : S.trophyTotal ? '커리어 통산 ' + S.trophyTotal + '개' : '']]);
      html += '<div class="rvx-grid g3"><div class="rvx-col">' + card('시즌 흐름', '라운드별 리그 순위 · 초록 승 · 회색 무 · 빨강 패', rc(B.chart, 'flow')) + card('시즌 날씨', '달마다 승-무-패', rc(B.weather, 'bare')) + '</div>'
        + '<div class="rvx-col">' + card('올해의 선수', go('squad', 'LIVE 스쿼드'), rc(B.awards, 'bare')) + '</div>'
        + '<div class="rvx-col">' + card('시즌 성적표', '', rc(B.grades, 'bare')) + card(done ? '시즌의 순간들' : '지금까지의 순간들', '', rc(B.moments, 'bare')) + '</div></div>';
    } else if (page === 'table') {
      html += k6([['최다 연승', (r.longestWin || 0) + '연승', '모든 대회'], ['최장 무패', (r.longestUnbeaten || 0) + '경기', '모든 대회'], ['무실점', (r.cleanSheets || 0) + '경기', ''], ['무득점', (r.failedToScore || 0) + '경기', '골을 못 넣은 경기'], ['홈', r.home ? r.home.won + '승 ' + r.home.drawn + '무 ' + r.home.lost + '패' : '–', r.home ? r.home.played + '경기' : ''], ['원정', r.away ? r.away.won + '승 ' + r.away.drawn + '무 ' + r.away.lost + '패' : '–', r.away ? r.away.played + '경기' : '']]);
      html += '<div class="rvx-grid g2"><div class="rvx-col">' + card(esc(S.division || '리그') + (done ? ' 최종 순위표' : ' 순위표'), go('now', 'LIVE 현황'), rc(B.table, 'bare tablefill')) + '</div>'
        + '<div class="rvx-col">' + card('대회별 성적', '컵 대회는 언제 · 누구에게 · 몇 대 몇으로 끝났는지', rc(B.comps, 'bare')) + card('시즌 흐름', '라운드별 리그 순위', rc(B.chart, 'flow')) + card('시즌 날씨', '달마다 승-무-패', rc(B.weather, 'bare')) + card(done ? '시즌의 순간들' : '지금까지의 순간들', '', rc(B.moments, 'bare')) + '</div></div>';
    } else if (page === 'players') {
      html += rc(B.squadTiles, 'tiles');
      html += '<div class="rvx-grid g2"><div class="rvx-col">' + card('가장 많이 쓴 선발', esc(S.formation || ''), rc(B.pitch, 'pitch')) + card('올해의 선수', '선수를 누르면 선수 창이 열려요', rc(B.awards, 'bare')) + '</div>'
        + '<div class="rvx-col">' + card('선수단 기록', '포지션 순서 · 줄을 누르면 선수 창 · ' + go('stats', 'LIVE 기록실'), rc(B.squad, 'bare')) + '</div></div>';
    } else if (page === 'market') {
      html += rc(B.dealTiles, 'tiles');
      var sg = ''; try { sg = signingReportCard(S); } catch (e) { sg = ''; }
      html += '<div class="rvx-grid g2"><div class="rvx-col">' + sg + '</div><div class="rvx-col">' + card('들어온 선수', go('market', 'LIVE 이적시장'), rc(B.dealsIn, 'bare nohead')) + card('떠난 선수', '', rc(B.dealsOut, 'bare nohead')) + '</div></div>';
    } else if (page === 'honours') {
      var earned = (S.achievements && S.achievements.earned) || [], cs = { list: [] }; try { cs = cardsAll(S); } catch (e) { cs = { list: [] }; }
      var seaCards = (cs.list || []).filter(function (c) { return c.club === S.club && c.sea === S.season && CARD_T[c.t]; }), special = seaCards.filter(function (c) { return c.t !== 'base'; }).sort(function (a, b) { return CARD_T[b.t].rar - CARD_T[a.t].rar || (b.ovr || 0) - (a.ovr || 0); });
      var cardsHtml = ''; try { cardsHtml = special.slice(0, 8).map(function (c) { return cardHtml(c, cs, {}); }).join(''); } catch (e) { cardsHtml = ''; }
      html += k6([['트로피', wonT.length + '개', wonT.join(', ') || (done ? '이번 시즌은 없어요' : '아직 없어요')], ['공식 수상', (S.awards || []).length + '개', '게임 속 수상'], ['업적', earned.length + '개', '이번 시즌 달성'], ['카드', seaCards.length + '장', '스페셜 ' + special.length + '장']]);
      html += '<div class="rvx-grid g2"><div class="rvx-col">' + card('이번 시즌 트로피', go('trophy', '트로피룸'), rc(B.trophies, 'bare trophy')) + card('대회별 성적', '', rc(B.runs, 'bare nohead'))
        + card('🏅 이번 시즌 업적', earned.length + '개 · ' + go('ach', '업적 전체'), earned.length ? '<div class="rvx-ach">' + earned.slice(0, 40).map(function (x) { var t = tierInfo[x.tier] || ['', '', '🏅']; return '<span class="t-' + esc(x.tier || '') + '" title="' + esc(x.how || x.desc || '') + '">' + t[2] + ' ' + esc(x.name) + '</span>'; }).join('') + '</div>' : '<p class="rvx-note">아직 달성한 업적이 없어요.</p>') + '</div>'
        + '<div class="rvx-col">' + card('받은 상', '게임 속 공식 수상', rc(B.won, 'bare nohead')) + card('구단 자체 시상', '시즌 기록으로 뽑은 상', rc(B.clubAwards, 'bare nohead'))
        + card('🎴 이번 시즌 카드 하이라이트', '귀한 카드부터 · ' + go('cards', '카드 앨범'), cardsHtml ? '<div class="rvx-cards">' + cardsHtml + '</div>' : '<p class="rvx-note">경기에서 활약하면 스페셜 카드가 쌓여요.</p>') + '</div></div>';
    } else if (page === 'story') {
      var paper = ''; try { paper = paperCard(S); } catch (e) { paper = ''; }
      html += '<div class="rvx-grid g2"><div class="rvx-col">' + (paper || card('신문', '', '<p class="rvx-note">경기가 쌓이면 신문이 나와요.</p>')) + '</div><div class="rvx-col">' + card('시즌 칼럼', '가상 칼럼니스트 · 실제 인물이 아니에요', rc(B.column, 'bare column')) + card('시즌 성적표', '', rc(B.grades, 'bare')) + card('반대편 시선', '', rc(B.counter, 'bare nohead')) + '</div></div>';
    }
    v.innerHTML = html;
    try { rcLoadImages(v); } catch (e) { }
    if (v.rvBound) return; v.rvBound = true;
    v.addEventListener('click', function (e) {
      var b;
      if ((b = e.target.closest('[data-rvseason]'))) { state.rvSeason = b.getAttribute('data-rvseason'); v.removeAttribute('data-sig'); try { renderReview(state.data); } catch (er) { } window.scrollTo(0, 0); return; }
      if ((b = e.target.closest('[data-rvpage]'))) return rvGo(b.getAttribute('data-rvpage'));
      if ((b = e.target.closest('[data-rvlive]'))) { setMode('live', true); state.userChose = true; showView(b.getAttribute('data-rvlive')); window.scrollTo(0, 0); return; }
    });
  }
'''
rep("  // ══ Season recap images:", mod + "  // ══ Season recap images:")
# snapshot at season end: next to the review archive tick
import re
m=re.search(r"try \{ seasonReviewTick\(d\); \} catch \(e\) \{ \}", s)
print('tick site', bool(m))
if m: s=s.replace(m.group(0), m.group(0)+" try { rvSnapTick(d); } catch (e) { }",1)
open(p,'w',encoding='utf-8').write(s)
