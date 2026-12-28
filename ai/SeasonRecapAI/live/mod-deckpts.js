// deck-pts-v1 (jacob 12-22 15:19 KST card pick "1,2"): the season deck earns points from each real match, and one card
// picked before the match ("오늘의 카드") counts double. Records only: nothing is sent to FM, no coins, no draws.
// Loaded when a new result is first read (app.js perfTick) and when the 시즌 덱 page is opened. Store: careerKey 'deckpts'.
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.deckpts) return;
  var api = Y.mods.deckpts = {}, esc = Y.esc, redraw = null;
  var RULE = [['출전', 1], ['골', 4], ['도움', 3], ['평점 7.0 이상', 1], ['평점 8.0 이상', 2], ['평점 9.0 이상', 3], ['무실점 (골키퍼 · 수비)', 3]];

  function key(d) { return Y.careerKey(d, 'deckpts'); }
  function load(d) { var S = Y.loadJson(key(d), null); if (!S || typeof S !== 'object') S = {}; S.games = Array.isArray(S.games) ? S.games : []; S.log = Array.isArray(S.log) ? S.log : []; return S; }
  function day(x) { return String(x || '').slice(0, 10); }
  function md(x) { var m = /^\d{4}-(\d{2})-(\d{2})/.exec(String(x || '')); return m ? m[1] + '/' + m[2] : ''; }
  function nm(n) { try { return Y.lastName(n) || n; } catch (e) { return n; } }
  function friendly(g) { return /친선|friendly/i.test(String((g && g.comp) || '')); }
  function resWord(r) { return r === 'W' ? '승' : r === 'D' ? '무' : r === 'L' ? '패' : ''; }

  // one player's line of one match → points and the words shown beside them
  function points(line, back, ga) {
    if (!line) return { p: 0, t: '안 뜀', cs: false };
    var p = 1, t = [], cs = back && ga === 0 && (!(line.m > 0) || line.m >= 60);
    if (line.g) { p += 4 * line.g; t.push(line.g + '골'); }
    if (line.a) { p += 3 * line.a; t.push('도움 ' + line.a); }
    if (line.r >= 9) p += 3; else if (line.r >= 8) p += 2; else if (line.r >= 7) p += 1;
    if (cs) { p += 3; t.push('무실점'); }
    if (line.r) t.push('평점 ' + (+line.r).toFixed(1));
    if (!t.length) t.push('출전');
    return { p: p, t: t.join(' · '), cs: cs };
  }

  // The card is chosen for one match: the next one that counts. nd = its day.
  function nextReal(d) { return (d.next || []).filter(function (g) { return g && g.date && !g.friendly && !friendly(g); })[0]; }
  function starFor(S, g, d) { var s = S.star; return s && s.n && (!s.club || s.club === (d.club || '')) && (s.nd ? day(g.date) === s.nd || day(g.date) > s.nd && g.opp === s.no : day(g.date) >= day(s.gd)) ? s.n : ''; }
  // app.js calls this once, when a new result is first read. B = the deck as it stood at that moment.
  api.score = function (d, g, B) {
    if (!d || !g || !g.id || !B || !B.slots || g.multi || friendly(g) || !(g.ps && g.ps.length)) return;
    var S = load(d), by = {}, inDeck = {}, rows = [], total = 0, star = starFor(S, g, d), starRow = null;
    g.ps.forEach(function (x) { if (x && x.n) by[x.n] = x; });
    B.slots.forEach(function (sl) {
      if (!sl.c) return;
      var n = sl.c.n, grp = B.grpOf(sl), q = points(by[n], grp === 'D' || grp === 'G', +g.ga);
      inDeck[n] = 1;
      var row = { n: n, p: q.p, t: q.t };
      if (star && n === star) { row.x2 = 1; row.p = q.p * 2; row.hit = by[n] && (by[n].g > 0 || by[n].a > 0 || by[n].r >= 7.5 || q.cs) ? 1 : 0; starRow = row; }
      total += row.p; rows.push(row);
    });
    if (!rows.length) return;
    rows.sort(function (a, b) { return b.p - a.p; });
    var miss = null; g.ps.forEach(function (x) { if (!x || inDeck[x.n]) return; var q = points(x, false, +g.ga); if (q.p >= 5 && (!miss || q.p > miss.p)) miss = { n: x.n, p: q.p, t: q.t }; });
    var rec = { id: g.id, date: g.date, opp: g.opp, res: g.res, gf: g.gf, ga: g.ga, home: g.home, club: d.club || '', sea: d.season || '', pts: total, rows: rows, miss: miss };
    var was = S.games.filter(function (x) { return x && x.id === g.id; })[0];
    S.total = Math.max(0, (+S.total || 0) - (was ? was.pts || 0 : 0)) + total;   // career total: the 덱 점수 업적 (coin shop, mod-fanchat ACH 'dkpts') reads this
    S.games = S.games.filter(function (x) { return x && x.id !== g.id; }); S.games.unshift(rec); S.games = S.games.slice(0, 120);
    if (S.star && star) {
      S.log.unshift({ n: star, date: g.date, opp: g.opp, t: starRow ? starRow.t : '덱에 없었음', hit: starRow ? starRow.hit : 0, p: starRow ? starRow.p : 0 });
      S.log = S.log.slice(0, 200); S.star = null;
    } else if (S.star && S.star.nd && day(g.date) > S.star.nd) S.star = null;   // that match never came
    Y.saveJson(key(d), S);
    try { var top = rows[0]; Y.toast('🃏', '덱 점수 +' + total, (g.opp || '') + '전 · ' + nm(top.n) + ' +' + top.p + (starRow ? ' · 오늘의 카드 ' + (starRow.hit ? '적중' : '빗나감') : ''), 'deck'); } catch (e) { }
  };

  function css() {
    if (document.getElementById('dpt-css')) return;   // dpt-fix-v1: was 'dp-css' / .dp-*, the same names as mod-deep.js (경기 분석) → when that module had loaded first, this style was never added (PC check 97)
    var s = document.createElement('style'); s.id = 'dpt-css';
    s.textContent = [
      '#view-deck .dpt,.dpt{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:14px;margin:0 0 14px;font-variant-numeric:tabular-nums}',
      '@media (max-width:1180px){#view-deck .dpt{grid-template-columns:minmax(0,1fr)}}',
      '.dpt>section{padding:14px 18px;border:1px solid var(--hair);border-radius:12px;background:var(--panel);color:var(--ink);min-width:0}',
      '.dpt h3{margin:0 0 8px;font-size:15px;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline}.dpt h3 small{font-weight:500;font-size:13px;color:var(--muted)}',
      '.dpt-hd{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;margin:0 0 8px}.dpt-hd b{font-size:clamp(22px,1.6vw,28px);color:#e2b44d}.dpt-hd span{font-size:13px;color:var(--muted)}',
      '.dpt-r{display:grid;grid-template-columns:minmax(5em,13em) minmax(0,1fr) auto;gap:10px;align-items:baseline;padding:5px 0;border-top:1px solid var(--hair);font-size:14px}',
      '.dpt-r b{overflow-wrap:anywhere}.dpt-r span{color:var(--muted);overflow-wrap:anywhere}.dpt-r strong{color:var(--ink)}.dpt-r.x2 b::after{content:"오늘의 카드 ×2";margin-left:6px;padding:1px 6px;border-radius:9px;background:rgba(226,180,77,.18);color:#e2b44d;font-size:11px;font-weight:700;white-space:nowrap}',
      '.dpt-note{margin:8px 0 0;font-size:13px;color:var(--muted);line-height:1.5}.dpt-note b{color:var(--ink)}',
      '.dpt-sea{display:flex;align-items:flex-end;gap:4px;height:44px;margin:10px 0 4px}.dpt-sea i{flex:1 1 0;max-width:22px;min-height:3px;border-radius:3px 3px 0 0;background:rgba(226,180,77,.45)}.dpt-sea i.on{background:#e2b44d}',
      '.dpt-pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:6px;margin:0 0 8px}',
      '.dpt-pick button{display:block;text-align:left;padding:7px 9px;border:1px solid var(--hair);border-radius:9px;background:transparent;color:var(--ink);font:inherit;font-size:13px;cursor:pointer;min-height:44px}',
      '.dpt-pick button:hover{border-color:#e2b44d}.dpt-pick button.on{border-color:#e2b44d;background:rgba(226,180,77,.16)}.dpt-pick button[disabled]{opacity:.55;cursor:default}',
      '.dpt-pick b{display:block;overflow-wrap:anywhere}.dpt-pick small{display:block;color:var(--muted);font-size:12px;margin-top:1px}',
      '.dpt-log{font-size:13px}.dpt-log p{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;margin:0;padding:4px 0;border-top:1px solid var(--hair)}.dpt-log em{font-style:normal;font-weight:700}.dpt-log em.h{color:#4fc98b}.dpt-log em.m{color:var(--muted)}',
      '.dpt details{margin-top:8px;font-size:13px;color:var(--muted)}.dpt summary{cursor:pointer}.dpt details span{display:inline-block;margin:4px 12px 0 0}.dpt details b{color:var(--ink)}'
    ].join('');
    document.head.appendChild(s);
  }

  function reason(p) {
    if (!p) return '';
    var t = [];
    if (p.goals) t.push(p.goals + '골'); if (p.assists) t.push('도움 ' + p.assists);
    if (!t.length && p.rating) t.push('평점 ' + (+p.rating).toFixed(2));
    if (!t.length && p.apps) t.push(p.apps + '경기');
    return t.length ? '시즌 ' + t.join(' · ') : '';
  }

  // the two boxes on 시즌 덱: what the deck earned, and the pick for the next match
  api.panel = function (d, B, o) {
    css(); o = o || {}; redraw = o.redraw || redraw;
    var S = load(d), live = !!(d.liveMatch && d.liveMatch.match && d.liveMatch.match.live);
    var alive = null; if (o.perf && Array.isArray(o.perf.games)) { alive = {}; o.perf.games.forEach(function (g) { if (g && g.id) alive[g.id] = 1; }); }
    var G = S.games.filter(function (g) { return g && g.club === (d.club || '') && g.sea === (d.season || '') && (!alive || alive[g.id]); });
    var sum = G.reduce(function (t, g) { return t + (g.pts || 0); }, 0), last = G[0], h = '<div class="dpt">';
    // left: points
    h += '<section aria-label="경기마다 덱 점수"><h3>경기마다 덱 점수<small>덱 11장이 실제 경기 기록으로 점수를 받아요</small></h3>';
    if (last) {
      var rank = G.filter(function (g) { return g.pts > last.pts; }).length + 1, rest = last.rows.slice(4), restP = rest.reduce(function (t, r) { return t + r.p; }, 0);
      h += '<div class="dpt-hd"><b>' + last.pts + '점</b><span>' + esc(md(last.date) + ' ' + (last.opp || '') + '전 ' + last.gf + '-' + last.ga + ' ' + resWord(last.res)) + '</span><span>' + (G.length > 1 ? '시즌 ' + G.length + '경기 중 ' + rank + '위' : '첫 기록') + ' · 시즌 합계 ' + sum + '점</span></div>';
      h += last.rows.slice(0, 4).map(function (r) { return '<div class="dpt-r' + (r.x2 ? ' x2' : '') + '"><b>' + esc(nm(r.n)) + '</b><span>' + esc(r.t) + '</span><strong>+' + r.p + '</strong></div>'; }).join('');
      if (rest.length) h += '<div class="dpt-r"><b>나머지 ' + rest.length + '장</b><span>출전 · 평점</span><strong>+' + restP + '</strong></div>';
      if (last.miss) h += '<p class="dpt-note">덱에 없던 <b>' + esc(nm(last.miss.n)) + '</b> (' + esc(last.miss.t) + '). 넣었다면 +' + last.miss.p + '점이었어요.</p>';
      if (G.length > 1) { var show = G.slice(0, 16).reverse(), mx = Math.max.apply(null, show.map(function (g) { return g.pts || 1; }));
        h += '<div class="dpt-sea" role="img" aria-label="최근 ' + show.length + '경기 덱 점수">' + show.map(function (g) { return '<i class="' + (g === last ? 'on' : '') + '" style="height:' + Math.max(7, Math.round((g.pts || 0) * 100 / mx)) + '%" title="' + esc(md(g.date) + ' ' + (g.opp || '') + ' ' + g.pts + '점') + '"></i>'; }).join('') + '</div><p class="dpt-note">최근 ' + show.length + '경기 · 평균 ' + Math.round(sum / G.length) + '점</p>'; }
    } else {
      h += '<p class="dpt-note">아직 기록이 없어요. <b>다음 경기부터</b> 덱에 든 선수의 골, 도움, 평점, 무실점이 점수로 쌓여요. 경기 전에 덱을 손보면 점수가 달라져요.</p>';
    }
    h += '<details><summary>점수 규칙</summary>' + RULE.map(function (r) { return '<span>' + r[0] + ' <b>+' + r[1] + '</b></span>'; }).join('') + '<span>평점 점수는 가장 높은 것 하나만</span><span>친선 경기는 빼요</span><span>커리어 합계 <b>' + (+S.total || 0) + '점</b>은 Y코인 업적 "덱 점수 수집가"로 이어져요</span></details></section>';
    // right: today's card
    var nx = nextReal(d), sq = {}; (d.squad || []).forEach(function (p) { sq[Y.cleanName(p.name)] = p; });
    var cur = S.star && S.star.n, deckN = {}; B.slots.forEach(function (sl) { if (sl.c) deckN[sl.c.n] = 1; });
    h += '<section aria-label="오늘의 카드"><h3>오늘의 카드<small>' + (nx && nx.opp ? esc('다음 경기 ' + md(nx.date) + ' ' + nx.opp + (nx.home ? ' · 홈' : ' · 원정')) : '다음 경기') + ' · 한 장만 점수 두 배</small></h3>';
    h += '<div class="dpt-pick">' + B.slots.filter(function (sl) { return sl.c; }).map(function (sl) { var n = sl.c.n;
      return '<button type="button" data-dpstar="' + esc(n) + '" class="' + (cur === n ? 'on' : '') + '"' + (live ? ' disabled' : '') + ' aria-pressed="' + (cur === n ? 'true' : 'false') + '"><b>' + (cur === n ? '★ ' : '') + esc(nm(n)) + '</b><small>' + esc(reason(sq[n]) || '이번 시즌 기록 없음') + '</small></button>'; }).join('') + '</div>';
    h += '<p class="dpt-note">' + (live ? '경기 중에는 바꿀 수 없어요.' : cur ? (deckN[cur] ? '<b>' + esc(nm(cur)) + '</b> 카드를 골랐어요. 다시 누르면 취소돼요.' : '<b>' + esc(nm(cur)) + '</b> 카드가 덱에서 빠졌어요. 다시 골라 주세요.') : '안 고르면 아무 일도 없어요. 맞든 틀리든 결과가 아래에 한 줄씩 남아요.') + '</p>';
    if (S.log.length) { var hits = S.log.filter(function (l) { return l.hit; }).length;
      h += '<div class="dpt-log"><p><b>지목 ' + S.log.length + '번 · 적중 ' + hits + '번</b><span></span></p>' + S.log.slice(0, 4).map(function (l) { return '<p><span>' + esc(md(l.date) + ' ' + (l.opp || '') + ' · ' + nm(l.n) + ' · ' + l.t) + '</span><em class="' + (l.hit ? 'h' : 'm') + '">' + (l.hit ? '적중' : '빗나감') + '</em></p>'; }).join('') + '</div>'; }
    h += '</section></div>';
    return h;
  };

  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-dpstar]') : null; if (!b || b.disabled) return;
    var d = Y.state && Y.state.data; if (!d) return;
    var S = load(d), n = b.getAttribute('data-dpstar');
    if (d.liveMatch && d.liveMatch.match && d.liveMatch.match.live) return;
    S.star = S.star && S.star.n === n ? null : { n: n, gd: day(d.gameDate), nd: day((nextReal(d) || {}).date), no: (nextReal(d) || {}).opp || '', club: d.club || '' };
    Y.saveJson(key(d), S);
    if (redraw) try { redraw(); } catch (er) { }
  });
})(window.YG);
