/* 야고비 6 · 기록실 › 기록 로비 (lobby-v1, 기록실 업그레이드 ②, jacob 12-12 "전부").
   The first tab of 기록실: a place to wander the career, most of all with FM off (a user: "FM 껐을 때도 야고비 켜놓고 기록 감상").
   · 오늘의 기억 — a match of this career on today's date in an earlier year (N년 전 오늘), else the nearest one around this date,
     else a big win; ↻ walks through more (same date → around this date → biggest wins → cup ties won), never the same twice in a row.
   · 커리어 숫자 — 공식전 · 승 · 무 · 패 · 트로피 · 승격 from the career match log and the seasons FM lists (no new read).
   · 바로가기 — the record screens that were two or three clicks deep (연대기 · 위키 · 레전드관 · 커리어 북 · 라이벌 · 시즌 리캡),
     each with one live line.
   · 이맘때 기록 — points after the same number of league games, this season against the earlier ones.
   · 최근 본 기록 (yagobi.rec.seen, kept by app.js recSeen) · 다가오는 이정표 (YG.cdItems, the same countdown as 홈).
   Loaded the first time the tab opens; worked out once per open or game day (match log + lgAll), painted only while the tab is open. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.lobby)) return;
  var H = null, MEMO = { k: '', v: null }, PICK = { k: '', i: 0 };
  function h() { if (!H && window.YG_COH) H = window.YG_COH(); return H; }
  function E(s) { return h().esc(String(s == null ? '' : s)); }
  function resKo(r) { return r === 'W' ? '승' : r === 'D' ? '무' : '패'; }
  function ymd(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? { y: +m[1], m: +m[2], d: +m[3] } : null; }
  function dateKo(s) { var q = ymd(s); return q ? q.y + '년 ' + q.m + '월 ' + q.d + '일' : ''; }
  function dayOfYear(q) { return Math.round((Date.UTC(2001, q.m - 1, q.d) - Date.UTC(2001, 0, 1)) / 864e5); }
  function ddiff(a, b) { var x = Math.abs(dayOfYear(a) - dayOfYear(b)); return Math.min(x, 365 - x); }   // 12-28 vs 01-02 = 5 days
  function league(g) { return g.lg != null ? !!g.lg : /리그|league|championship|챔피언십|프리미어|premier|serie|liga|bundesliga/i.test(g.comp || '') && !/컵|cup|trophy|트로피|챔피언스|유로파|컨퍼런스|champions|europa|conference|플레이오프|play-?off/i.test(g.comp || ''); }

  function model(d) {
    var key = [d.career, d.gameDate, d.club, d.season, d.pastOff, (d.past && (d.past.players || []).length), (d.past && (d.past.jobs || []).length), (d.careerSeasons || []).length, (d.status || {}).played, (d.status || {}).position, !!d.seasonComplete, (d.recent || [])[0] && d.recent[0].date].join('|');   // not per version: in a match the log only changes after full time
    if (MEMO.k === key && MEMO.v) return MEMO.v;
    var L = []; try { L = h().recordMatches(Y.recordsScope ? Y.recordsScope(d) : d) || []; } catch (e) { L = []; }
    var today = String(d.gameDate || '').slice(0, 10), tq = ymd(today);
    L = L.filter(function (g) { return g && g.opp && g.club && g.season && /^[WDL]$/.test(g.res) && g.gf != null && g.ga != null && g.date && (!today || String(g.date).slice(0, 10) <= today) && !h().isFriendlyComp(g.comp); })
      .sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    var w = 0, dr = 0, lo = 0, gf = 0, ga = 0; L.forEach(function (g) { if (g.res === 'W') w++; else if (g.res === 'D') dr++; else lo++; gf += +g.gf || 0; ga += +g.ga || 0; });
    var cs = (d.careerSeasons || []).filter(c => c && !(d.pastOff && c.pre)), tro = 0, up = 0;
    cs.forEach(function (c) { if (c.trophies) tro += String(c.trophies).split(/,\s*/).filter(Boolean).length; if (/승격/.test(c.outcome || '')) up++; });
    // memories: same date earlier years → around this date (±10 days, earlier years) → biggest wins → cup ties won
    var mem = [], seen = {};
    var push = function (g, tag) { var id = g.club + '|' + g.date + '|' + g.opp; if (seen[id]) return; seen[id] = 1; mem.push({ g: g, tag: tag }); };
    if (tq) {
      L.forEach(function (g) { var q = ymd(g.date); if (q && q.y < tq.y && q.m === tq.m && q.d === tq.d) push(g, (tq.y - q.y) + '년 전 오늘'); });
      L.filter(function (g) { var q = ymd(g.date); return q && q.y < tq.y && ddiff(q, tq) <= 10; })
        .sort(function (a, b) { return ddiff(ymd(a.date), tq) - ddiff(ymd(b.date), tq); })
        .forEach(function (g) { var q = ymd(g.date); push(g, (tq.y - q.y) + '년 전 이맘때'); });
    }
    L.filter(function (g) { return g.res === 'W' && (+g.gf || 0) - (+g.ga || 0) >= 3; }).sort(function (a, b) { return ((+b.gf || 0) - (+b.ga || 0)) - ((+a.gf || 0) - (+a.ga || 0)); }).slice(0, 6).forEach(function (g) { push(g, '큰 승리'); });
    L.filter(function (g) { return !league(g) && (g.res === 'W' || g.pen === 'W'); }).slice(-6).reverse().forEach(function (g) { push(g, '컵 승리'); });
    // same point of the season: points after n league games, this season and each earlier one
    var bySea = {}; L.forEach(function (g) { if (!league(g)) return; var k = (g.season || '') + '|' + (g.club || ''); (bySea[k] = bySea[k] || []).push(g); });
    var curK = (d.season || '') + '|' + (d.club || ''), cur = bySea[curK] || [], n = cur.length, pace = [], pl = d.status && +d.status.played;
    if (pl > 0 && pl < n) n = pl;   // the table's own count wins (a cup game read as league never inflates it)
    if (n >= 3) Object.keys(bySea).forEach(function (k) {
      var G = bySea[k]; if (G.length < n) return; var pts = 0, f = 0, a = 0; G.slice(0, n).forEach(function (g) { pts += g.res === 'W' ? 3 : g.res === 'D' ? 1 : 0; f += +g.gf || 0; a += +g.ga || 0; });
      var p = k.split('|'); pace.push({ s: p[0], club: p[1], pts: pts, gd: f - a, me: k === curK });
    });
    pace.sort(function (a, b) { return String(b.s).localeCompare(String(a.s)); });
    var lg = []; try { lg = h().lgAll(d) || []; } catch (e) { lg = []; }
    var scorer = lg.reduce((a,p) => p.goals > (a?.goals || 0) ? p : a, null);
    var topG = scorer && { n: scorer.n, g: scorer.goals };
    var counts = new Set(cs.map(function (x) { return x.season; }).concat(d.season).filter(Boolean));
    L.forEach(function (x) { if (x.season) counts.add(x.season); });
    var years = Array.from(counts).sort();
    var v = { index: seasonIndex(d, L, lg), topG: topG, L: L, n: L.length, w: w, dr: dr, lo: lo, gf: gf, ga: ga, tro: tro, up: up, seasons: years.length, firstYear: years[0], mem: mem, pace: pace.slice(0, 5), paceN: n };
    MEMO.k = key; MEMO.v = v; return v;
  }

  // Use only the records already loaded for this career. A career row alone is
  // not evidence of an install date, nor does a saved result imply minute-by-minute data.
  function seasonIndex(d, log, lg) {
    var current = d.season || '', club = d.club || '', collected = new Set(), pre = new Set();
    log.forEach(function (g) { if (g.season && g.club === club && g.opp && g.gf != null && g.ga != null) collected.add(g.season); });
    var P = !d.pastOff && d.past && d.past.club === club ? d.past : null;
    if (P) {
      (P.jobs || []).forEach(function (j) { if (j && j.club === club && j.s) pre.add(j.s); });
      (P.players || []).forEach(function (p) { ((p && p.s) || []).forEach(function (v) { if (v && v[0] && +v[2] > 0) pre.add(v[0]); }); });
    }
    var table = new Map();
    (d.careerSeasons || []).forEach(function (c) {
      if (!c || !c.season || c.club !== club || c.season === current || d.pastOff && c.pre) return;
      table.set(c.season, c);
    });
    var rows = Array.from(table.values()).sort(function (a, b) { return String(a.season).localeCompare(String(b.season)); });
    var winner = rows.slice().reverse().find(function (c) { return c.trophies || /우승/.test(c.outcome || ''); });
    function scope(c) {
      if (collected.has(c.season)) return '야고비가 모은 경기';
      if (!d.pastOff && (c.pre || (!c.live && pre.has(c.season) && !c.division && !c.position))) return '설치 전 · FM 기록만';
      return c.live ? '현재 시즌 요약' : '구단 연감 요약';
    }
    var shown = rows.slice(-3);
    if (current) shown.push({ season: current, club: club, live: true, division: d.division, position: d.status?.played && d.status.position ? d.status.position + '위' : '미집계' });
    return { shown: shown, winner: winner, scope: scope, player: pickResume(d, lg) };
  }

  function reportButton(text, page, seasonId) {
    return '<button type="button" class="lh-open" data-lbchapter="' + E(page || 'home') + '" data-lbseason="' + E(seasonId || 'live') + '">' + E(text) + '  ›</button>';
  }
  function pastId(d, season) { return 'past|' + d.club + '|' + season; }
  function titleBar(title, sub) { return '<div class="lh-title"><h3>' + E(title) + '</h3><span>' + E(sub) + '</span></div>'; }
  function trophyArt() {
    return '<svg class="lh-cup" viewBox="0 0 192 192" fill="none" aria-hidden="true"><circle cx="96" cy="96" r="89" fill="#192e47" stroke="#506481" stroke-width="3"/>'
      + '<circle cx="96" cy="96" r="82" stroke="#bd915c" stroke-width="1.5" stroke-dasharray="2 5"/>'
      + '<path d="M63 49H39Q39 89 83 97M129 49H153Q153 89 109 97" stroke="#d9963c" stroke-width="7"/>'
      + '<path d="M57 40H135L128 78Q126 91 103 104L102 123L121 134H71L90 123L89 104Q66 91 64 78Z" fill="#ffce6c"/>'
      + '<path d="M63 41H80L87 87L92 99L75 85Z" fill="#fff1be"/><path d="M108 42H133L124 78L101 104Z" fill="#cf8231"/>'
      + '<path d="M54 39H138M71 135H121" stroke="#fff1be" stroke-width="5"/><path d="M64 138H128L135 156H57Z" fill="#081425"/><path d="M73 143H119V151H73Z" fill="#ffce6c"/></svg>';
  }
  function hero(d, M, final) {
    var c = M.index.winner, st = d.status || {}, pk = [d.career, d.club, d.season, M.mem.length].join('|');
    if (PICK.k !== pk) { PICK.k = pk; PICK.i = 0; }
    if (!final && M.mem.length && (!c || PICK.i)) {
      var i = c ? PICK.i - 1 : PICK.i, m = M.mem[i % M.mem.length], g = m.g;
      return '<article class="lh-card lh-hero"><small>' + E(m.tag) + '   ·   ' + E(dateKo(g.date)) + '</small><h3>' + E(g.club || d.club) + '   /   ' + E(g.opp) + '</h3>'
        + '<div class="lh-result"><strong>' + E(g.gf) + ' – ' + E(g.ga) + '</strong><span>' + E([g.comp, g.pen ? '승부차기 ' + resKo(g.pen) : resKo(g.res)].filter(Boolean).join(' · ')) + '</span></div>'
        + '<div><button type="button" class="lh-open" data-lbgo="matches">지난 경기 기록 ›</button>' + (c || M.mem.length > 1 ? switchMemory() : '') + '</div></article>';
    }
    if (final) c = null;
    var season = c ? c.season : d.season, comp = c ? c.trophies || c.division : d.division;
    var pos = c ? c.position : st.position ? st.position + '위' : '';
    var lead = !c && st.played === 0 ? '개막 전' : pos || (c ? '우승' : st.points != null ? st.points + '점' : '');
    var desc = c ? c.outcome || c.trophies : [st.played ? st.played + '경기' : '', pos && st.points != null ? '승점 ' + st.points + '점' : '', !final && st.remaining != null ? '남은 경기 ' + st.remaining : ''].filter(Boolean).join(' · ');
    return '<article class="lh-card lh-hero">' + (c ? trophyArt() : '')
      + '<small>' + E([final ? '시즌 결과' : c ? '다시 보는 우승' : '지금까지', season, comp].filter(Boolean).join('   ·   ')) + '</small>'
      + '<h3>' + E(c ? d.club + '의 우승을 돌아보다' : d.club || '시즌 결산') + '</h3>'
      + (lead || desc ? '<div class="lh-result"><strong>' + E(lead) + '</strong><span>' + E(desc) + '</span></div>' : '')
      + '<div>' + reportButton(final ? '확정 결산 읽기' : c ? '시즌 돌아보기' : '지금까지 읽기', 'home', c ? pastId(d, season) : 'live') + (c && M.mem.length ? switchMemory() : '') + '</div></article>';
  }
  function switchMemory() { return '<button type="button" data-lbmem="1">다른 추억 보기  ›</button>'; }

  // Player histories imported from FM are not a reading suggestion for this save.
  function pickResume(d, list) {
    var candidates = [];
    function add(name, rows) {
      var r = rows.at(-1);
      if (name && r) candidates.push({ name:name, s:rows, last:r });
    }
    function valid(x) { return x[2] > 0 && (x[3] > 0 || x[4] > 0 || x[5] > 0 && x[5] <= 10); }
    list.forEach(function (p) {
      var rows = (p.seasons || []).filter(y => !p.pre?.[y] && y && y <= d.season && p.rows?.[y]).map(y => {
        var v = p.rows[y]; return [y,parseInt(y,10),v[0],v[1],v[4] ? null : v[2],v[3]];
      });
      add(p.n,rows.filter(valid));
    });
    // A finished recap may open before the local player history has been indexed.
    (d.squad || []).forEach(p => {
      var r = [d.season,parseInt(d.season,10),p.apps,p.goals,p.assists,p.rating];
      if (d.season && valid(r)) add(p.name,[r]);
    });
    return candidates.sort((a,b) => b.last[1]-a.last[1] || b.last[3]-a.last[3] || b.last[2]-a.last[2])[0];
  }
  function resume(d, M) {
    var last;
    try { last = JSON.parse(localStorage.getItem('yagobi.review.last')); } catch (e) {}
    var player = M.index.player;
    if (last && last.club === d.club && (last.career || last.club) === (d.career || d.club) && last.season && last.page) {
      var ch = (Y.reviewChapters ? Y.reviewChapters(d) : []).find(function (v) { return v.key === last.page; });
      var now = last.season === d.season, id = now ? 'live' : last.seasonId && last.seasonId !== 'live' ? last.seasonId : pastId(d, last.season);
      var name = !now && last.page === 'home' ? '시즌 결과' : !now && last.page === 'next' ? '다음 시즌' : ch && ch.title;
      return '<article class="lh-card lh-resume">' + titleBar('이어서 읽기', '최근 본 결산')
        + '<div class="lh-res-body"><span>' + E(last.season) + '   /   ' + E(d.club) + '</span><h3>' + E(name || '시즌 결산') + '</h3></div>'
        + reportButton('보던 장 열기', ch ? ch.key : 'home', id) + '</article>';
    }
    if (!player) return '<article class="lh-card lh-resume">' + titleBar('이어서 읽기', d.season)
      + '<div class="lh-res-body"><h3>' + E(d.club) + '</h3><span>결산을 읽으면 마지막으로 본 장에서 이어 볼 수 있어요.</span></div>' + reportButton('선수 기록 보기', 'players') + '</article>';
    var series = player.s.slice(-4);
    var p = series[series.length - 1], max = Math.max.apply(null, series.map(function (r) { return +r[3] || 0; }).concat(1));
    var bars = series.map(function (s) {
      return '<span title="' + E(s[0]) + '"><b>' + E(s[3]) + '</b><i style="height:' + Math.round(Math.max(0, +s[3] || 0) * 22 / max) + 'px"></i></span>';
    }).join('');
    return '<article class="lh-card lh-resume">' + titleBar('이어서 읽기', '추천   /   이 커리어의 선수 기록')
      + '<div class="lh-profile"><b>' + E(player.name) + '<small>' + E(p[0]) + '</small></b><div><div class="lh-mini">' + bars + '</div><small>시즌별 골</small></div></div>'
      + '<div class="lh-stats">' + [['출전',p[2]],['골',p[3]],['도움',p[4]],['평점',p[5] > 0 && p[5] <= 10 ? (+p[5]).toFixed(2) : '평점 없음']].filter(function (v) { return v[1] != null; }).map(function (v) { return '<div>' + v[0] + '<b>' + E(v[1]) + '</b></div>'; }).join('') + '</div>'
      + '<button type="button" class="lh-open rgo" data-rgo="' + E('pl:' + player.name) + '">선수 경력 열기   ›</button></article>';
  }

  const newMenu=()=>document.body.classList.contains('yg5');
  function yearbook(d, M, final) {
    var tabs = M.index.shown.map(function (c) {
      var source = M.index.scope(c), result = c.live ? (final ? '시즌 종료' : d.status?.played === 0 ? '개막 전' : '진행 중') : c.outcome || '시즌 종료';
      return '<button type="button" class="lh-row' + (c.live ? ' lh-current' : '') + '" data-lbchapter="home" data-lbseason="' + E(c.live ? 'live' : pastId(d, c.season)) + '">'
        + '<b>' + E(c.season) + '</b><span>' + E(c.division || '미제공') + '</span><b>' + E(c.position || '미집계') + '</b><span>' + E(result) + '</span><small>' + E(source) + '</small></button>';
    }).join('');
    return '<article class="lh-card lh-years"><div class="lh-title"><h3>구단 연감</h3><button class="lh-open" type="button" data-lbgo="years" aria-haspopup="dialog">선수와 함께 보기</button><button type="button" data-lbgo="trophy@year">' + (newMenu()?'지난 시즌 기록':'커리어 연감') + '  ›</button></div>'
      + (tabs ? '<div class="lh-row lh-labels"><span>시즌</span><span>리그</span><span>순위</span><span>결과</span><span>기록 출처</span></div>' + tabs : '<p>구단을 맡고 시즌을 시작하면 이곳에서 연감을 볼 수 있어요.</p>') + '</article>';
  }
  function competition(d, M) {
    function usable(g) { return g && g.opp && g.gf != null && g.ga != null && (!d.gameDate || !g.date || g.date <= d.gameDate); }
    var runs = (d.cupRuns || []).filter(function (c) { return c && c.name && (c.games || []).some(usable); });
    var c = runs.find(function (r) { return /UEFA|유럽|유로파|챔피언스|컨퍼런스|Europa|Champions|Conference/i.test(r.name); }) || runs[0];
    var list = c ? c.games : M.L.filter(function (g) { return g.club === d.club && g.season === d.season; });
    var games = list.filter(usable).sort((a,b) => String(a.date).localeCompare(String(b.date))).slice(-2);
    if (!games.length) return '<article class="lh-card lh-resume">' + titleBar('시즌 전망', d.season) + '<div class="lh-res-body"><h3>' + E(d.division || d.club) + '</h3><span>경기가 끝나면 대회 결과가 여기에 쌓여요.</span></div><button type="button" class="lh-open" data-lbgo="predict">시즌 전망 보기  ›</button></article>';
    return '<article class="lh-card lh-comp">' + titleBar('다시 보는 대회', d.season) + '<b>' + E(c ? c.name : '최근 공식 경기') + '</b>'
      + games.map(function (g) {
        var result = g.penWin || g.pen === 'W' ? '승부차기 승' : g.penLoss || g.pen === 'L' ? '승부차기 패' : g.res ? resKo(g.res) : '';
        return '<div class="lh-game"><small>' + E(String(g.date || '').slice(5,10).replace('-', '.')) + '</small><small>' + (g.home == null ? '' : g.home ? '홈' : '원정') + '</small><span>' + E(g.opp) + '</span><b>' + E(g.gf) + ' – ' + E(g.ga) + '</b><em>' + E(result) + '</em></div>';
      }).join('') + '<div class="lh-title"><span>' + E(d.club) + ' 득점이 앞에 표시돼요.</span><button type="button" data-lbgo="comps">대회 기록  ›</button></div></article>';
  }
  function tiles(d, M) {
    var clubs = new Set((d.careerSeasons || []).filter(Boolean).map(function (c) { return c.club; }).concat(d.club).filter(Boolean));
    var topG = M.topG;
    var T = [
      ['chron', '📜', '감독 연대기', M.seasons ? M.seasons + '시즌' + (clubs.size > 1 ? ' · 클럽 ' + clubs.size + '곳' : '') + (M.firstYear ? ' · ' + M.firstYear + '부터' : '') : '시즌 막대와 장으로 보는 커리어'],
      ['wiki', '📖', '클럽 위키', '시즌 · 클럽을 백과사전처럼'],
      ['legend', '🏛️', '레전드관', '오래 뛴 선수들의 자리'],
      ['book', '📚', '커리어 북', '시즌마다 한 장씩'],
      ['stat2', '📊', '통산 순위 · 시즌 비교', topG && topG.g > 0 ? '최다골 ' + h().lastName(topG.n) + ' ' + topG.g + '골' : '골 · 출전 · 도움 순위'],
      ['rival', '⚔️', '라이벌', '더비 · 상대 전적'],
      ['recap', '🎬', '공유 보기', '결산을 이미지로 저장'],
      ['show', '🍿', '커리어 감상 모드', '시즌을 한 장씩 저절로 넘겨 봐요']
    ];
    return '<div class="lb-tiles">' + T.map(function (t) { return '<button type="button" class="lb-tile" data-lbgo="' + t[0] + '"><i>' + t[1] + '</i><b>' + E(t[2]) + '</b><span>' + E(t[3]) + '</span></button>'; }).join('') + '</div>';
  }

  function side(d, M) {
    var out = '';
    if (M.pace.length >= 2) out += '<div class="lb-card"><h4>🔁 이맘때 기록 <small>리그 ' + M.paceN + '경기 기준</small></h4><table class="lb-pace"><tr class="hd"><td>시즌</td><td class="r">승점</td><td class="r">골득실</td></tr>' + M.pace.map(function (p) {
      var many = M.pace.some(function (q) { return q.club !== p.club; });
      return '<tr class="' + (p.me ? 'me' : '') + '"><td>' + E(p.s) + (many ? ' <small>' + E(p.club) + '</small>' : '') + (p.me ? ' <em>지금</em>' : '') + '</td><td class="r"><b>' + p.pts + '</b>점</td><td class="r">' + (p.gd > 0 ? '+' : '') + p.gd + '</td></tr>'; }).join('') + '</table></div>';
    var seen = []; try { seen = JSON.parse(localStorage.getItem('yagobi.rec.seen') || '[]') || []; } catch (e) { seen = []; }
    seen = seen.filter(function (x) { return x && x.v && x.t; }).slice(0, 4);
    if (seen.length) out += '<div class="lb-card"><h4>🕘 최근 본 기록</h4><div class="lb-seen">' + seen.map(function (x) { return '<button type="button" data-lbseen="' + E(x.v) + '" data-lbtr="' + E(x.tr || '') + '">' + E(newMenu() && x.tr==='year' ? '지난 시즌 기록' : x.t) + '</button>'; }).join('') + '</div></div>';
    var cd = []; try { cd = (Y.cdItems ? Y.cdItems(d) || [] : []).filter(function (x) { return x && x.t && x.left > 0; }).slice(0, 3); } catch (e) { cd = []; }
    if (cd.length) out += '<div class="lb-card"><h4>⏳ 다가오는 이정표</h4><div class="lb-cd">' + cd.map(function (x) { return '<div>' + x.t + ' <em>' + x.left + (x.u || '') + ' 남음</em></div>'; }).join('') + '</div></div>';
    return out;
  }

  function html(d) {
    var M = model(d), final = !!(Y.reviewFinal && Y.reviewFinal(d)), extra = side(d, M);
    var offline = Y.state && (Y.state.offline || Y.state.fmOffBrowse), date = dateKo(d.gameDate);
    var careerSpan = (d.careerSeasons || []).map(function (c) { return c && c.season; }).filter(Boolean).sort();
    var period = careerSpan.length ? careerSpan[0] + (careerSpan.length > 1 ? ' – ' + careerSpan[careerSpan.length - 1] : '') : '연감 수록분';
    var nums = [['기록한 공식전', M.n], ['승', M.w], ['무', M.dr], ['패', M.lo], ['연감 트로피 · ' + period, M.tro], ['연감 승격 · ' + period, M.up]];
    return '<div class="lb-wrap lh-home"><div class="lh-top"><h2>' + (newMenu()?'기록 홈':'기록실 홈') + '</h2><span>' + E([offline ? 'FM 없이 보기' : '', date ? date + (offline ? ' 저장본' : ' 기준') : ''].filter(Boolean).join(' · ')) + '</span>'
      + '<button type="button" data-lbgo="show">커리어 감상 모드  ›</button></div>'
      + '<div class="lh-grid">' + hero(d, M, final) + resume(d, M) + yearbook(d, M, final) + competition(d, M) + '</div>'
      + '<details class="lh-guide"><summary><strong>항상 켜 둬야 하나요?</strong> 결산은 나중에도 볼 수 있어요. 경기 중 흐름을 남기려면 시작부터 종료까지 야고비를 켜 두세요.</summary>'
      + '<p>설치 전 시즌은 설정 › 지난 기록에서 불러온 FM 기록만 보여요. 야고비가 모은 경기에도 결과만 남아 있을 수 있어요. 게임을 끈 뒤에는 마지막 저장본을 읽어요.</p></details>'
      + '<div class="lh-scope">' + (d.trophyTotal != null ? '<b>감독 커리어 전체 트로피 ' + E(d.trophyTotal) + '개</b>   ·   ' : '') + '아래 트로피와 승격은 연감에 수록된 시즌만 합산해요.</div>'
      + '<div class="lb-nums">' + nums.map(function (x) { return '<div><em>' + E(x[0]) + '</em><b>' + E(x[1]) + '</b></div>'; }).join('') + '</div>'
      + (extra ? '<div class="lb-grid"><div class="lby-main">' + tiles(d, M) + '</div><div class="lby-side">' + extra + '</div></div>' : tiles(d, M)) + '</div>';
  }

  var HOME_CSS = `
  .lh-home{container-type:inline-size;max-width:1680px;margin-inline:auto;color:var(--ink);font-size:14px;font-variant-numeric:tabular-nums}
  .lh-home .lh-top,.lh-home .lh-title,.lh-home .lh-result,.lh-home .lh-profile{display:flex;align-items:center;gap:12px;min-width:0}
  .lh-home .lh-top{flex-wrap:wrap;margin-bottom:10px}
  .lh-home .lh-top h2,.lh-home .lh-card h3{margin:0;font-size:18px;color:var(--ink);line-height:1.25}
  .lh-home .lh-top span,.lh-home .lh-title span,.lh-home .lh-card small,.lh-home .lh-stats,.lh-home .lh-labels,.lh-home .lh-guide,.lh-home .lh-scope{font-size:12px;color:var(--muted)}
  .lh-home .lh-title,.lh-home .lh-profile{justify-content:space-between}
  .lh-home .lh-title:first-child{border-bottom:1px solid var(--line);padding-bottom:10px}
  .lh-home .lh-title h3{font-size:16px}
  .lh-home .lh-grid{display:grid;grid-template-columns:minmax(0,1.36fr) minmax(0,1fr);gap:12px}
  .lh-home .lh-card{display:flex;flex-direction:column;justify-content:space-between;gap:8px;min-width:0;padding:clamp(12px,1.2cqw,20px);background:var(--panel);border:1px solid var(--line);border-radius:12px;overflow-wrap:anywhere;min-height:clamp(190px,19cqw,278px)}
  .lh-home .lh-top button,.lh-home .lh-card button{border:0;color:var(--acc);font:inherit;font-size:13px;font-weight:700;background:none;padding:5px 8px;cursor:pointer;border-radius:6px;white-space:normal}
  .lh-home .lh-top button,.lh-home .lh-card .lh-open{border:1px solid var(--line);padding:7px 13px;background:var(--soft);color:var(--ink)}
  .lh-home .lh-top button{margin-left:auto}
  .lh-home .lh-card button:hover,.lh-home .lh-top button:hover{background:color-mix(in srgb,var(--acc) 16%,var(--panel))}
  .lh-home button:focus-visible,.lh-home summary:focus-visible{outline:2px solid var(--acc);outline-offset:1px}
  .lh-home .lh-hero{position:relative;background:linear-gradient(115deg,color-mix(in srgb,var(--acc) 7%,var(--panel)),var(--panel));justify-content:space-evenly}
  .lh-home .lh-hero>small{color:var(--acc);font-weight:800}
  .lh-home .lh-hero>h3{font-size:clamp(18px,2cqw,24px)}
  .lh-home .lh-cup{position:absolute;width:29%;height:86%;top:7%;right:3%;pointer-events:none}
  .lh-home .lh-cup~*{width:68%}
  .lh-home .lh-result{flex-wrap:wrap}
  .lh-home .lh-result strong{font-size:clamp(32px,4cqw,52px);color:var(--acc);line-height:1.1}
  .lh-home .lh-hero .lh-open{color:#101a29;background:#ffcf75}
  .lh-home .lh-res-body h3{margin:8px 0}
  .lh-home .lh-profile b{font-size:18px}
  .lh-home .lh-profile small{font-weight:600;display:block;margin-top:3px}
  .lh-home .lh-mini{display:flex;gap:6px;align-items:end;justify-content:center}
  .lh-home .lh-mini span{display:grid;text-align:center;gap:2px}
  .lh-home .lh-mini b{font-size:12px}
  .lh-home .lh-mini i{width:12px;border-radius:3px;background:var(--acc)}
  .lh-home .lh-stats{display:flex;text-align:center}
  .lh-home .lh-stats div{flex:1;border-left:1px solid var(--line)}
  .lh-home .lh-stats div:first-child{border-left:0}
  .lh-home .lh-stats b{display:block;color:var(--ink);font-size:16px;margin-top:3px}
  .lh-home .lh-years{gap:3px;justify-content:flex-start;align-content:start;min-height:0}.lh-home .lh-years:has(.lh-labels + button:last-child){align-self:start}
  .lh-home .lh-row,.lh-home .lh-card button.lh-row{display:grid;grid-template-columns:minmax(65px,.84fr) minmax(82px,1.4fr) minmax(40px,.56fr) minmax(60px,.94fr) minmax(121px,1.4fr);align-items:center;gap:7px;text-align:left;font-size:13px;color:var(--ink);padding:6px 8px;width:100%}
  .lh-home .lh-row>:nth-child(3){text-align:right;padding-right:6px}
  .lh-home .lh-row.lh-labels{font-size:12px;color:var(--muted)}
  .lh-home .lh-row small,.lh-home .lh-labels span:last-child{text-align:center}
  .lh-home .lh-row small{background:var(--soft);padding:4px;border-radius:5px;color:var(--ink)}
  .lh-home .lh-card button.lh-current{background:color-mix(in srgb,var(--acc) 10%,var(--panel))}
  .lh-home .lh-current small{color:var(--acc)}
  .lh-home .lh-game{display:grid;grid-template-columns:40px 30px minmax(0,1fr) auto auto;align-items:center;gap:9px;padding:10px;border-radius:7px;background:var(--soft)}
  .lh-home .lh-game em{color:var(--acc);font-size:12px;font-style:normal;font-weight:700}
  .lh-home .lh-game b{font-size:16px;white-space:nowrap}
  .lh-home .lh-guide{padding:12px 0;border-bottom:1px solid var(--line)}
  .lh-home .lh-guide summary{cursor:pointer}
  .lh-home .lh-guide strong{color:var(--ink);margin-right:10px}
  .lh-home .lh-guide p{margin:8px 0 0;line-height:1.6}
  .lh-home .lh-scope{margin:16px 0 8px}
  .lh-home .lb-nums{grid-template-columns:repeat(4,minmax(0,.75fr)) repeat(2,minmax(0,1.5fr));margin-bottom:12px}
  @container (max-width:865px){.lh-home .lh-grid{grid-template-columns:minmax(0,1fr)}.lh-home .lh-card{min-height:auto}.lh-home .lb-nums{grid-template-columns:repeat(3,minmax(0,1fr))}}
  @container (max-width:490px){.lh-home .lh-row,.lh-home .lh-card button.lh-row{grid-template-columns:1fr 1.4fr 1fr;gap:4px}.lh-home .lh-row small{grid-column:2/4}.lh-home .lh-row.lh-labels{display:none}.lh-home .lh-cup{display:none}.lh-home .lh-cup~*{width:auto}.lh-home .lh-game{gap:4px;padding:6px}.lh-home .lh-title{flex-wrap:wrap}}
  `;
  var CSS = '.lb-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(230px,300px);gap:14px;align-items:start}@media (max-width:1150px){.lb-grid{grid-template-columns:1fr}}'
    + '.lby-main{display:grid;gap:12px;min-width:0}.lby-side{display:grid;gap:12px;align-content:start}'
    + '.lb-nums{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}.lb-nums div{padding:9px 12px;border-radius:10px;background:var(--panel);border:1px solid var(--line)}.lb-nums em{display:block;font-style:normal;font-size:12px;color:var(--muted)}.lb-nums b{font-size:21px;font-weight:900;color:var(--ink)}'
    + '.lb-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}@media (max-width:1500px){.lb-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}}'
    + '.lb-tile{display:grid;grid-template-columns:1fr auto;grid-template-rows:auto auto;gap:2px 8px;text-align:left;padding:11px 13px;border-radius:11px;background:var(--panel);border:1px solid var(--line);color:var(--ink);font:inherit;cursor:pointer}.lb-tile:hover{border-color:var(--acc)}'
    + '.lb-tile i{grid-column:2;grid-row:1/3;align-self:center;font-style:normal;font-size:20px}.lb-tile b{font-size:14.5px}.lb-tile span{font-size:12.5px;color:var(--muted);overflow-wrap:anywhere}'
    + '.lb-card{padding:12px 14px;border-radius:12px;background:var(--panel);border:1px solid var(--line)}.lb-card h4{margin:0 0 8px;font-size:14px;color:var(--ink)}.lb-card h4 small{font-weight:600;color:var(--muted);font-size:12px;margin-left:4px}'
    + '.lb-pace{width:100%;border-collapse:collapse;font-size:13.5px}.lb-pace td{padding:5px 2px;border-top:1px solid var(--hair,rgba(255,255,255,.06));color:var(--ink)}.lb-pace td.r{text-align:right;color:var(--muted)}.lb-pace tr.hd td{border-top:0;font-size:12px;color:var(--muted);padding-top:0}.lb-pace small{font-size:12px;color:var(--muted)}.lb-pace td.r b{color:var(--ink)}.lb-pace tr.me td{color:var(--acc)}.lb-pace em{font-style:normal;font-size:12px;padding:1px 6px;border-radius:999px;background:rgba(var(--acc-rgb,242,140,40),.15)}'
    + '.lb-seen{display:grid;gap:4px}.lb-seen button{text-align:left;padding:5px 0;border:0;background:none;color:var(--ink);font:inherit;font-size:13.5px;cursor:pointer;border-bottom:1px dashed var(--line)}.lb-seen button:hover{color:var(--acc)}'
    + '.lb-cd{display:grid;gap:5px;font-size:13.5px;color:var(--ink)}.lb-cd em{font-style:normal;color:var(--muted);font-size:12px}';
  function css() { if (document.getElementById('lb-css')) return; var s = document.createElement('style'); s.id = 'lb-css'; s.textContent = CSS + HOME_CSS; document.head.appendChild(s); }

  function go(v, tr) {
    if (v === 'years') return Y.loadMod('years', function () { Y.mods.years.open(trophyArt); });
    if (v === 'show') { var d0 = Y.state && Y.state.data; if (d0) Y.loadMod('recshow', function () { try { Y.mods.recshow.play(d0); } catch (e) { } }); return; }   // recshow-v1 ⑥
    if (v === 'chron' || v === 'wiki' || v === 'legend' || v === 'book' || v === 'kits' || v === 'room' || v === 'stat2') { tr = v === 'chron' || v === 'wiki' ? '' : v; if (tr) v = 'trophy'; }
    var k = v === 'trophy' && tr ? 'trophy@' + tr : v;
    try { if (Y.recGo) Y.recGo('v:' + k); else Y.navGo(k); } catch (e) { }   // rec-link-v1: through recGo so ◀ 뒤로 comes back to the lobby
  }
  function bind(el) {
    if (el._lbBound) return; el._lbBound = true;
    el.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-lbgo],[data-lbmem],[data-lbseen],[data-lbchapter]'); if (!t) return;
      if (t.hasAttribute('data-lbchapter')) {
        if (Y.reviewOpen) Y.reviewOpen(t.getAttribute('data-lbchapter'), t.getAttribute('data-lbseason'));
        else Y.navGo('@report');
        return;
      }
      if (t.hasAttribute('data-lbmem')) {
        var d = Y.state && Y.state.data; if (!d) return;
        var M = model(d), total = M.mem.length + (M.index.winner ? 1 : 0);
        PICK.i = (PICK.i + 1) % Math.max(total, 1); paint(d);
        var next = el.querySelector('[data-lbmem]'); if (next) next.focus({ preventScroll: true });
        return;
      }
      if (t.hasAttribute('data-lbseen')) { var sv = t.getAttribute('data-lbseen'), st = t.getAttribute('data-lbtr'); if (sv === 'trophy' && st === 'chron') sv = t.textContent === '클럽 위키' ? 'wiki' : 'chron'; go(sv, st); return; }
      go(t.getAttribute('data-lbgo'));
    });
  }
  var LAST = 0;
  function paint(d) {
    var v = document.getElementById('view-lobby'); if (!v || !d) return;
    css(); bind(v);
    var now = Date.now(); if (now - LAST > 8000) MEMO.k = null; LAST = now;   // reopened (no paint for 8 s) → read the match log again
    var hh = ''; try { hh = html(d); } catch (e) { try { h().diag('lobby', e); } catch (er) { } hh = '<div class="card"><p class="empty">기록 로비를 그리다 멈췄어요.</p></div>'; }
    if (v._lbH !== hh) {
      var expanded = v.querySelector('.lh-guide[open]');
      v.innerHTML = hh; v._lbH = hh;
      var guide = v.querySelector('.lh-guide'); if (expanded && guide) guide.open = true;
    }
  }
  Y.mods = Y.mods || {};
  Y.mods.lobby = { paint: paint, _model: model };
})();
