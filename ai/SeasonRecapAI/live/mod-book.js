/* Yagobi v5.17 — 📚 감독 커리어 북: the whole career as a book that opens flat.
   A cover with the totals and a table of contents, one chapter per season (finish, record, trophies, the men
   and the match of the season, the moments of the album, the badges of the 업적 벽 earned that season), a hall
   of records and the chapter still being written. Every line comes from the career records the game shows and
   from what 야고비 kept while the seasons were played. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc, S = Y.state;
  function rg(to, label) { return '<button type="button" class="rgo" data-rgo="' + esc(to) + '">' + esc(label) + '</button>'; }   // rec-link-v1: 눌러서 위키 문서로
  var TIER = ['브론즈', '실버', '골드'];

  function n(v) { return v == null || isNaN(v) ? null : +v; }
  function seasonRow(d, x) {
    var c = x.c || {}, ln = x.ln || {}, cs = x.cs || {};
    var pos = n(ln.pos) || n(c.pos) || (cs.position ? parseInt(cs.position, 10) : null), teams = n(ln.teams) || n(c.teams);
    var w = ln.won != null ? ln.won : c.w, dr = ln.drawn != null ? ln.drawn : c.dr, l = ln.lost != null ? ln.lost : c.l;
    var cur = x.season === d.season && x.club === d.club && !c.done;
    return { x: x, c: c, ln: ln, cs: cs, pos: pos, teams: teams, w: w, dr: dr, l: l, gf: ln.gf != null ? ln.gf : c.gf, ga: ln.ga != null ? ln.ga : c.ga, pts: ln.points != null ? ln.points : c.pts, played: ln.played != null ? ln.played : c.played, cur: cur,
      div: c.div || ln.division || cs.division || '', tro: cs.trophies ? String(cs.trophies).split(/,\s*/).filter(Boolean) : [], h: Y.chHeadline({ pos: pos, teams: teams, done: !cur, played: ln.played != null ? ln.played : c.played }, x.cs) };
  }
  function bestMatch(d, season) {
    var L = ((S.mcS && S.mcS.list) || (Y.mcStore(d).list) || []), best = null;
    L.forEach(function (r) { if (Y.lfSeasonOf(r.date) !== season) return; var mh = r.mineHome != null ? r.mineHome : r.home === d.club, u = +(mh ? r.hs : r['as']) || 0, t = +(mh ? r['as'] : r.hs) || 0, s = (u - t) * 10 + u; if (u > t && (!best || s > best.s)) best = { r: r, u: u, t: t, opp: mh ? r.away : r.home, mh: mh, s: s }; });
    return best;
  }
  function wallIn(d, season) {
    var W = Y.loadJson(Y.careerKey(d, 'wall'), null), got = (W && W.got) || {}, out = [], names = (Y.mods.wall && Y.mods.wall.LIST) || null;
    Object.keys(got).forEach(function (k) { var g = got[k]; if (!g || g === '1' || Y.lfSeasonOf(g) !== season) return; var id = k.slice(0, -1), tier = +k.slice(-1); var c = names ? names.filter(function (x) { return x[0] === id; })[0] : null; out.push([c ? c[1] : '🎖️', (c ? c[2] : id) + ' ' + TIER[tier] , tier]); });
    return out.sort(function (a, b) { return b[2] - a[2]; }).slice(0, 4);
  }

  // book-more-v1 (jacob 12-16 "추천하는대로", ①·②·④): 시즌 폼 띠, 커리어 등반 그래프, 앞 장 비교
  function formOf(log, r) {
    var L = log.filter(function (m) { return m && m.season === r.x.season && (!m.club || !r.x.club || m.club === r.x.club) && /^[WDL]$/.test(m.res) && (m.lg === true || (m.lg == null && r.div && m.comp === r.div)); });
    if (L.length < 5) return '';
    var uw = 0, ub = 0, cw = 0, cb = 0;
    L.forEach(function (m) { cw = m.res === 'W' ? cw + 1 : 0; cb = m.res !== 'L' ? cb + 1 : 0; if (cw > uw) uw = cw; if (cb > ub) ub = cb; });
    var tip = function (m) { return esc((m.home ? '' : '@ ') + (m.opp || '') + ' ' + (m.gf != null && m.ga != null ? m.gf + '-' + m.ga : '') + ' · ' + Y.md(m.date)); };
    return '<div class="bk-form"><div class="bk-fs" style="grid-template-columns:repeat(' + L.length + ',minmax(0,1fr))">' + L.map(function (m) { return '<i class="' + m.res.toLowerCase() + '" title="' + tip(m) + '"></i>'; }).join('') + '</div>'
      + '<p><span>리그 ' + L.length + '경기 순서대로' + (r.played && L.length < r.played ? ' (야고비 기록 ' + L.length + '/' + r.played + ')' : '') + '</span><span>최장 무패 <b>' + ub + '</b> · 최장 연승 <b>' + uw + '</b></span></p></div>';
  }
  function climbOf(rows) {
    var R = rows.filter(function (r) { return r.pos; }); if (R.length < 2) return '';
    var tierOf = {}, t = 0, prev = null, pts = [];
    R.forEach(function (r) {
      var dv = r.div || '?';
      if (tierOf[dv] != null) t = tierOf[dv];
      else if (prev && prev.div !== dv && prev.x.club === r.x.club) { var pt = prev.teams || 20; if (/^(up|champ)$/.test(prev.h[2]) || (prev.h[2] !== 'down' && prev.pos <= 3)) t += 1; else if (prev.h[2] === 'down' || prev.pos > pt - 4) t -= 1; }
      if (tierOf[dv] == null) tierOf[dv] = t; pts.push({ r: r, t: t }); prev = r;
    });
    var lo = Math.min.apply(null, pts.map(function (p) { return p.t; })), hi = Math.max.apply(null, pts.map(function (p) { return p.t; })), nT = hi - lo + 1;
    var W = 600, H = 34 + nT * 46, X0 = 124, X1 = W - 22, IN = 18, band = 46, n = pts.length, rr = n > 14 ? 8 : 11;
    var xs = function (i) { return n === 1 ? (X0 + X1) / 2 : X0 + IN + (X1 - X0 - 2 * IN) * i / (n - 1); };
    var ys = function (p) { return 18 + (hi - p.t) * band + Math.min(1, (p.r.pos - 1) / Math.max(1, (p.r.teams || 20) - 1)) * (band - 2 * rr - 4) + rr + 2; };
    var lab = {}; Object.keys(tierOf).forEach(function (k) { (lab[tierOf[k]] = lab[tierOf[k]] || []).push(k); });
    var cut = function (x) { x = String(x || ''); return x.length > 14 ? x.slice(0, 13) + '…' : x; };
    var svg = '<svg viewBox="0 0 ' + W + ' ' + (H + 18) + '" role="img" aria-label="커리어 등반 그래프">';
    for (var k = hi; k >= lo; k--) { var y = 18 + (hi - k) * band; svg += '<rect x="' + X0 + '" y="' + y + '" width="' + (X1 - X0) + '" height="' + (band - 2) + '" class="bd' + ((hi - k) % 2) + '"/>' + (function (L) { L = (L || []).slice(0, 2); return '<text x="' + (X0 - 8) + '" y="' + (y + band / 2 + 4 - (L.length - 1) * 7) + '" class="tl">' + L.map(function (x, j) { return '<tspan x="' + (X0 - 8) + '"' + (j ? ' dy="14"' : '') + '>' + esc(cut(x)) + '</tspan>'; }).join('') + '</text>'; })(lab[k]); }
    svg += '<polyline class="ln" points="' + pts.map(function (p, i) { return xs(i).toFixed(1) + ',' + ys(p).toFixed(1); }).join(' ') + '"/>';
    pts.forEach(function (p, i) { var x = xs(i), y = ys(p); svg += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + rr + '" class="dt ' + (p.r.cur ? 'cur' : p.r.h[2]) + '"><title>' + esc(p.r.x.season + ' · ' + p.r.div + ' · ' + p.r.pos + '위') + '</title></circle><text x="' + x.toFixed(1) + '" y="' + (y + 4.5).toFixed(1) + '" class="dn' + (rr < 10 ? ' sm' : '') + '">' + p.r.pos + '</text>'
      + (n <= 12 || (i % 2 === 0 && i !== n - 2) || i === n - 1 ? '<text x="' + x.toFixed(1) + '" y="' + (H + 12) + '" class="sl">' + esc(String(p.r.x.season).replace(/^20(\d\d)\/(\d\d)$/, '$1/$2')) + '</text>' : ''); });
    return '<div class="bk-climb"><small>커리어 등반 · 리그 순위</small>' + svg + '</svg></div>';
  }
  function cmpOf(r, pr) {
    if (!pr || r.cur || pr.cur) return '';
    var it = [], add = function (lab, a, b, lowGood) { if (a == null || b == null || isNaN(a) || isNaN(b)) return; var dl = a - b, good = lowGood ? dl < 0 : dl > 0; it.push('<span><small>' + lab + '</small><b>' + a + '</b>' + (dl ? '<i class="' + (good ? 'up' : 'dn') + '">' + (dl > 0 ? '▲' : '▼') + Math.abs(dl) + '</i>' : '<i>＝</i>') + '</span>'); };
    add('승점', n(r.pts), n(pr.pts)); add('득점', n(r.gf), n(pr.gf)); add('실점', n(r.ga), n(pr.ga), true);
    if (r.c.top && pr.c.top) add('득점 1위', n(r.c.top.g), n(pr.c.top.g));
    return it.length >= 2 ? '<div class="bk-cmp"><em>앞 장보다</em>' + it.join('') + (pr.x.club && r.x.club && pr.x.club !== r.x.club ? '<small class="bk-cmpn">' + esc(pr.x.club) + ' → ' + esc(r.x.club) + '</small>' : pr.div && r.div && pr.div !== r.div ? '<small class="bk-cmpn">' + esc(pr.div) + ' → ' + esc(r.div) + '</small>' : '') + '</div>' : '';
  }

  function pages(d) {
    var CS = Y.chronSeasons(d), order = CS.order.slice().reverse(), rows = order.map(function (k) { return seasonRow(d, CS.seasons[k]); });
    if (!rows.length) return null;
    var album = Y.loadJson(Y.albumKey(d), []) || [];
    var W = 0, D = 0, L = 0, GF = 0, GA = 0, tro = 0, clubs = [];
    rows.forEach(function (r) { W += r.w || 0; D += r.dr || 0; L += r.l || 0; GF += r.gf || 0; GA += r.ga || 0; tro += r.tro.length; if (r.x.club && clubs.indexOf(r.x.club) < 0) clubs.push(r.x.club); });
    var G = W + D + L, lv = d.level || {}, P = [], mlog = Y.loadJson(Y.careerKey(d, 'matchlog'), []) || [];
    // cover
    P.push('<div class="bk-cover"><span class="bk-kick">MANAGER\'S BOOK</span><h1>감독 커리어 북</h1><p class="bk-sub">' + esc(rows[0].x.season) + ' — ' + esc(rows[rows.length - 1].x.season) + '</p>'
      + (lv.title ? '<div class="bk-title"><small>' + esc(lv.levelText || '') + '</small><b>' + esc(lv.title) + '</b>' + (lv.specialty ? '<i>' + esc(lv.specialty) + '</i>' : '') + '</div>' : '')
      + '<div class="bk-tot"><div><b>' + rows.length + '</b><small>시즌</small></div><div><b>' + clubs.length + '</b><small>구단</small></div><div><b>' + tro + '</b><small>트로피</small></div><div><b>' + (G ? Math.round(W * 100 / G) : 0) + '%</b><small>리그 승률</small></div></div>'
      + '<p class="bk-clubs">' + clubs.map(esc).join(' · ') + '</p><p class="bk-foot">야고비가 쓰고 엮음</p></div>');
    // contents
    P.push('<div class="bk-toc"><h2>차례</h2>' + climbOf(rows) + '<ol>' + rows.map(function (r, i) { return '<li><span>제' + (i + 1) + '장 · ' + esc(r.x.season) + '</span><b>' + r.h[0] + ' ' + esc(r.cur ? '지금 쓰는 중' : r.h[1]) + '</b><i>' + (i + 3) + '</i></li>'; }).join('') + '<li><span>부록</span><b>🏛️ 기록의 방</b><i>' + (rows.length + 3) + '</i></li></ol>'
      + '<div class="bk-sum"><p><b>' + G + '</b>경기 <b>' + W + '</b>승 <b>' + D + '</b>무 <b>' + L + '</b>패</p><p>득점 <b>' + GF + '</b> · 실점 <b>' + GA + '</b> · 득실 <b>' + (GF - GA > 0 ? '+' : '') + (GF - GA) + '</b></p></div></div>');
    rows.forEach(function (r, i) {
      // book-ch-v1 (jacob 12-16 "눈에 너무 안 들어와", A안): hero band (big trophy + finish) · score strip with W/D/L bar · player cards · solid chips
      var c = r.c, bm = bestMatch(d, r.x.season), mom = album.filter(function (a) { return a.season === r.x.season && (!a.club || a.club === r.x.club); }).slice(-3).reverse(), wb = wallIn(d, r.x.season), cards = [], pr = rows[i - 1];
      if (c.top) cards.push(['⚽ 득점 1위', rg('pl:' + c.top.n, c.top.n), c.top.g + '<small>골</small>']);
      if (c.mvp) cards.push(['👑 시즌 MVP', rg('pl:' + c.mvp.n, c.mvp.n), '']);
      if (c.buy) cards.push(['✍️ 최고의 영입', rg('pl:' + c.buy.n, c.buy.n), c.buy.fee ? '<span class="sm">' + esc(c.buy.fee) + '</span>' : '']);
      if (bm) cards.push(['🔥 그 시즌의 경기', (bm.mh ? '' : '@ ') + esc(bm.opp), bm.u + '-' + bm.t + '<small>' + esc(Y.md(bm.r.date)) + '</small>']);
      (c.aw || []).slice(0, 1).forEach(function (a) { cards.push(['🎖️ 감독상', esc(a), '']); });
      var hk = r.h[2], tro0 = r.tro[0], streak = 0;
      if (hk === 'champ' && !r.cur) for (var j = i; j >= 0 && rows[j].h[2] === 'champ' && !rows[j].cur; j--) streak++;
      var rib = r.cur ? '지금 쓰는 중' : (r.cs.outcome ? String(r.cs.outcome) : r.h[1]) + (streak > 1 ? ' · ' + streak + '년 연속' : '');
      var sub = [];
      if (r.played) sub.push(r.played + '경기' + (r.l != null && !r.cur && r.l <= 3 ? (r.l === 0 ? ' 무패' : ' 단 ' + r.l + '패') : ''));
      if (r.gf != null && r.w == null) sub.push('득실 ' + (r.gf - (r.ga || 0) > 0 ? '+' : '') + (r.gf - (r.ga || 0)));
      if (pr && r.div && pr.div && pr.div !== r.div && /^(up|champ)$/.test(pr.h[2]) && pr.x.club === r.x.club) sub.push('승격 첫 시즌');
      if (!r.pos && r.cs.position) sub.unshift(esc(r.cs.position));
      var A = null; try { A = Y.mods.ai && Y.mods.ai.bookChapter ? Y.mods.ai.bookChapter(d, r) : null; } catch (e) { A = null; }   // v5.18: the AI writer's chapter
      var hero = '<div class="bk-hero k-' + hk + (tro0 ? '' : ' nopic') + '">' + (tro0 ? Y.compPic(tro0, 'tr-pic bk-big') : '<span class="bk-hemo">' + r.h[0] + '</span>')
        + '<div class="bk-hx">' + (r.cur || r.cs.outcome || streak > 1 ? '<span class="bk-rib">' + esc(rib) + '</span>' : '')
        + (r.pos ? '<div class="bk-pos">' + r.pos + '위' + (r.teams ? '<small>/ ' + r.teams + '팀</small>' : '') + '</div>' : '')
        + '<h2>' + (r.div ? esc(r.div) + ' · ' : '') + esc(r.h[1]) + '</h2>'
        + (sub.length ? '<p>' + sub.join(' · ') + '</p>' : '')
        + (r.tro.length > 1 ? '<div class="bk-tro">' + r.tro.slice(1, 4).map(function (t) { return '<span>' + Y.compPic(t, 'tr-pic sm') + '<small>' + esc(t) + '</small></span>'; }).join('') + '</div>' : '') + '</div></div>';
      var gd = r.gf != null ? r.gf - (r.ga || 0) : null, tot = (r.w || 0) + (r.dr || 0) + (r.l || 0);
      P.push('<div class="bk-ch h-' + hk + '">' + hero.replace('<div class="bk-hx">', function () { return '<div class="bk-hx"><span class="bk-no">제' + (i + 1) + '장 · ' + rg('ss:' + r.x.season + '|' + (r.x.club || d.club), r.x.season) + ' · ' + esc(r.x.club || '') + '</span>'; })
        + (A && A.story ? '<p class="bk-story ai">' + A.story + '</p>' : '')
        + (r.w != null ? '<div class="bk-rec"><span class="w"><b>' + r.w + '</b>승</span><span class="d"><b>' + (r.dr || 0) + '</b>무</span><span class="l"><b>' + (r.l || 0) + '</b>패</span>' + (r.gf != null ? '<span><b>' + r.gf + ':' + (r.ga || 0) + '</b>득실 ' + (gd > 0 ? '+' : '') + gd + '</span>' : '') + (r.pts != null ? '<span class="pt"><b>' + r.pts + '</b>승점</span>' : '') + '</div>'
          + (tot ? '<div class="bk-bar" title="' + esc((r.w||0)+'승 '+(r.dr||0)+'무 '+(r.l||0)+'패') + '"><i class="w" style="flex:' + (r.w || 0) + '"></i><i class="d" style="flex:' + (r.dr || 0) + '"></i><i class="l" style="flex:' + (r.l || 0) + '"></i></div>' : '') : '')
        + cmpOf(r, pr) + formOf(mlog, r)
        + (cards.length ? '<div class="bk-pcs">' + cards.slice(0, 5).map(function (f) { return '<div><small>' + f[0] + '</small><b>' + f[1] + '</b>' + (f[2] ? '<em>' + f[2] + '</em>' : '') + '</div>'; }).join('') + '</div>' : (r.cur ? '' : '<p class="bk-none">야고비를 쓰기 전의 시즌이라 세부 기록은 게임의 커리어 기록만 있어요.</p>'))
        + (mom.length ? '<div class="bk-mom"><small>앨범의 장면</small>' + mom.map(function (m) { return '<span>' + esc(m.icon || '⭐') + ' ' + esc(m.title || '') + '</span>'; }).join('') + '</div>' : '')
        + (wb.length ? '<div class="bk-wall"><small>딴 배지</small>' + wb.map(function (b) { return '<span class="t' + b[2] + '">' + b[0] + ' ' + esc(b[1]) + '</span>'; }).join('') + '</div>' : '')
        + (A && A.bar ? '<div class="bk-aibar">' + A.bar + '</div>' : '')
        + '</div>');
    });
    // hall of records
    var R = d.records || {}, st = d.status || {}, Wl = Y.loadJson(Y.careerKey(d, 'wall'), null) || { got: {} }, gold = Object.keys(Wl.got || {}).filter(function (k) { return /2$/.test(k); }).length, badges = Object.keys(Wl.got || {}).length, BW = Wl.best || {};
    var best = rows.filter(function (r) { return r.pos && !r.cur; }).sort(function (a, b) { return a.pos / (a.teams || 20) - b.pos / (b.teams || 20); })[0];
    var hall = [
      ['🏆', '모은 트로피', tro + '개'],
      best ? ['📈', '가장 높은 순위', best.pos + '위 · ' + esc(best.x.season) + ' ' + esc(best.x.club || '')] : null,
      BW.bigwin ? ['💥', '가장 큰 승리', BW.bigwin + '골 차' + (R.biggestWin && (+R.biggestWin.gf - +R.biggestWin.ga) === BW.bigwin ? ' · ' + esc((R.biggestWin.opp || '') + ' ' + R.biggestWin.gf + '-' + R.biggestWin.ga) : '')] : null,
      BW.unbeaten ? ['🛡️', '최장 무패', BW.unbeaten + '경기'] : null,
      BW.winrun ? ['🔥', '최장 연승', BW.winrun + '경기'] : null,
      Math.max(BW.wins || 0, W) ? ['🏟️', '감독 통산 승리', Math.max(BW.wins || 0, W) + '승'] : null,
      ['🎖️', '업적 벽 배지', badges + '개' + (gold ? ' · 골드 ' + gold : '')]
    ].filter(Boolean);
    P.push('<div class="bk-hall"><span class="bk-no">부록</span><h2>🏛️ 기록의 방</h2><ul class="bk-facts">' + hall.map(function (f) { return '<li><i>' + f[0] + '</i><small>' + f[1] + '</small><b>' + f[2] + '</b></li>'; }).join('') + '</ul>'
      + '<div class="bk-next"><h3>✍️ 다음 장은 아직 쓰는 중</h3><p>' + esc(d.club || '') + ' · ' + esc(d.season || '') + (st.played ? ' · ' + st.played + '경기 · 승점 ' + (st.points || 0) : '') + '</p><p class="bk-q">이 책의 다음 페이지는 감독님이 써 주세요.</p></div></div>');
    return P;
  }

  function bkStyle() { try { return localStorage.getItem('yagobi.book.style') === 'a' ? 'a' : 'b'; } catch (e) { return 'b'; } }
  function step() { return window.innerWidth < 900 ? 1 : 2; }
  function html(d) {
    if (!Y.mods.wall) Y.loadMod('wall');
    var P = pages(d); if (!P) return '<div class="card"><p class="empty">첫 시즌을 치르면 커리어 북이 쓰이기 시작해요.</p></div>';
    var k = step(), i = Math.max(0, Math.min(P.length - 1, S.bkPage || 0)); if (k === 2) i -= i % 2;
    var dk = bkStyle() === 'b';   // book-ch-v1: B 중계 카드 (default) = dark chapter pages; A 트로피 히어로 = paper
    var page = function (j, side) { return j < P.length ? '<div class="bk-p ' + side + (dk && /^<div class="bk-ch /.test(P[j]) ? ' dk' : '') + '">' + P[j] + '<span class="bk-pn">' + (j + 1) + '</span></div>' : '<div class="bk-p ' + side + ' blank"></div>'; };
    var dots = ''; for (var j = 0; j < P.length; j += k) dots += '<button type="button" class="' + (j === i ? 'on' : '') + '" data-bkgo="' + j + '" aria-label="' + (j + 1) + '쪽"></button>';
    var shelf = ''; if (Y.mods.desk8) { try { shelf = Y.mods.desk8.shelf(d, i); } catch (e) { } } else Y.loadMod('desk8', redraw);   // desk8-v1 ⑤: 시즌 책장 (책등 = 시즌)
    return '<div class="card bk-wrap">' + shelf + '<div class="bk-nav"><button type="button" class="ghost" data-bkgo="' + Math.max(0, i - k) + '"' + (i <= 0 ? ' disabled' : '') + '>◀ 앞 장</button><div class="bk-dots">' + dots + '</div><div class="bk-sty" role="group" aria-label="장 모양"><button type="button" data-bksty="b" class="' + (dk ? 'on' : '') + '">📺 중계 카드</button><button type="button" data-bksty="a" class="' + (dk ? '' : 'on') + '">📖 종이</button></div><button type="button" class="ghost" data-bkgo="' + (i + k) + '"' + (i + k >= P.length ? ' disabled' : '') + '>다음 장 ▶</button></div>'
      + '<div class="bk-book' + (k === 1 ? ' one' : '') + '">' + page(i, 'l') + (k === 2 ? page(i + 1, 'r') : '') + '</div>'
      + '<p class="rt-key">순위 · 트로피는 게임의 커리어 기록에서, 득점 1위 · MVP · 영입 · 명경기 · 장면 · 배지는 야고비가 그 시즌 동안 모은 기록에서 가져와요. ← → 키로도 넘겨요.</p></div>';
  }
  function redraw() { var b = document.querySelector('.bk-wrap'); if (!b || !S.data) return; var t = document.createElement('div'); t.innerHTML = html(S.data); b.replaceWith(t.firstChild); }
  document.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('[data-bksty]'); if (t) { try { localStorage.setItem('yagobi.book.style', t.getAttribute('data-bksty')); } catch (x) { } redraw(); return; } });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-bkgo]'); if (!b || b.disabled) return; S.bkPage = +b.getAttribute('data-bkgo') || 0; redraw(); });
  document.addEventListener('keydown', function (e) {
    if (!document.querySelector('.bk-wrap') || /input|textarea|select/i.test((e.target && e.target.tagName) || '')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { var P = pages(S.data) || [], k = step(), i = (S.bkPage || 0) + (e.key === 'ArrowRight' ? k : -k); if (i < 0 || i >= P.length) return; S.bkPage = i; redraw(); }
  });
  Y.mods.book = { html: html, pages: pages };
})();
