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

  function pages(d) {
    var CS = Y.chronSeasons(d), order = CS.order.slice().reverse(), rows = order.map(function (k) { return seasonRow(d, CS.seasons[k]); });
    if (!rows.length) return null;
    var album = Y.loadJson(Y.albumKey(d), []) || [];
    var W = 0, D = 0, L = 0, GF = 0, GA = 0, tro = 0, clubs = [];
    rows.forEach(function (r) { W += r.w || 0; D += r.dr || 0; L += r.l || 0; GF += r.gf || 0; GA += r.ga || 0; tro += r.tro.length; if (r.x.club && clubs.indexOf(r.x.club) < 0) clubs.push(r.x.club); });
    var G = W + D + L, lv = d.level || {}, P = [];
    // cover
    P.push('<div class="bk-cover"><span class="bk-kick">MANAGER\'S BOOK</span><h1>감독 커리어 북</h1><p class="bk-sub">' + esc(rows[0].x.season) + ' — ' + esc(rows[rows.length - 1].x.season) + '</p>'
      + (lv.title ? '<div class="bk-title"><small>' + esc(lv.levelText || '') + '</small><b>' + esc(lv.title) + '</b>' + (lv.specialty ? '<i>' + esc(lv.specialty) + '</i>' : '') + '</div>' : '')
      + '<div class="bk-tot"><div><b>' + rows.length + '</b><small>시즌</small></div><div><b>' + clubs.length + '</b><small>구단</small></div><div><b>' + tro + '</b><small>트로피</small></div><div><b>' + (G ? Math.round(W * 100 / G) : 0) + '%</b><small>리그 승률</small></div></div>'
      + '<p class="bk-clubs">' + clubs.map(esc).join(' · ') + '</p><p class="bk-foot">야고비가 쓰고 엮음</p></div>');
    // contents
    P.push('<div class="bk-toc"><h2>차례</h2><ol>' + rows.map(function (r, i) { return '<li><span>제' + (i + 1) + '장 · ' + esc(r.x.season) + '</span><b>' + r.h[0] + ' ' + esc(r.cur ? '지금 쓰는 중' : r.h[1]) + '</b><i>' + (i + 3) + '</i></li>'; }).join('') + '<li><span>부록</span><b>🏛️ 기록의 방</b><i>' + (rows.length + 3) + '</i></li></ol>'
      + '<div class="bk-sum"><p><b>' + G + '</b>경기 <b>' + W + '</b>승 <b>' + D + '</b>무 <b>' + L + '</b>패</p><p>득점 <b>' + GF + '</b> · 실점 <b>' + GA + '</b> · 득실 <b>' + (GF - GA > 0 ? '+' : '') + (GF - GA) + '</b></p></div></div>');
    rows.forEach(function (r, i) {
      var c = r.c, bm = bestMatch(d, r.x.season), mom = album.filter(function (a) { return a.season === r.x.season && (!a.club || a.club === r.x.club); }).slice(-3).reverse(), wb = wallIn(d, r.x.season), facts = [];
      if (c.top) facts.push(['⚽', '득점 1위', rg('pl:' + c.top.n, c.top.n) + ' ' + c.top.g + '골']);
      if (c.mvp) facts.push(['👑', '시즌 MVP', rg('pl:' + c.mvp.n, c.mvp.n)]);
      if (c.buy) facts.push(['✍️', '최고의 영입', rg('pl:' + c.buy.n, c.buy.n) + (c.buy.fee ? ' · ' + esc(c.buy.fee) : '')]);
      if (bm) facts.push(['🔥', '그 시즌의 경기', (bm.mh ? '' : '@ ') + esc(bm.opp) + ' ' + bm.u + '-' + bm.t + ' · ' + esc(Y.md(bm.r.date))]);
      (c.aw || []).slice(0, 1).forEach(function (a) { facts.push(['🎖️', '감독상', esc(a)]); });
      var story = [r.div ? esc(r.div) + '에서' : '', r.pos ? (r.cur ? '지금 ' + r.pos + '위' : r.pos + '위로 마쳤어요') + (r.teams ? ' (' + r.teams + '팀 중)' : '') : (r.cs.position ? esc(r.cs.position) : ''), r.cs.outcome ? '· ' + esc(r.cs.outcome) : ''].filter(Boolean).join(' ');
      P.push('<div class="bk-ch h-' + r.h[2] + '"><span class="bk-no">제' + (i + 1) + '장</span><h2>' + r.h[0] + ' ' + esc(r.cur ? '지금 쓰는 중 · ' + r.h[1] : r.h[1]) + '</h2><p class="bk-meta"><b>' + rg('ss:' + r.x.season + '|' + (r.x.club || d.club), r.x.season) + '</b> · ' + esc(r.x.club || '') + '</p>'
        + (function () { var A = null; try { A = Y.mods.ai && Y.mods.ai.bookChapter ? Y.mods.ai.bookChapter(d, r) : null; } catch (e) { A = null; } // v5.18: the AI writer's chapter
          return (A && A.story ? '<p class="bk-story ai">' + A.story + '</p>' : '<p class="bk-story">' + (story || '이 시즌의 기록은 짧아요.') + '</p>') + (A && A.bar ? A.bar : ''); })()
        + (r.w != null ? '<div class="bk-rec"><span><b>' + r.w + '</b>승</span><span><b>' + (r.dr || 0) + '</b>무</span><span><b>' + (r.l || 0) + '</b>패</span>' + (r.gf != null ? '<span><b>' + r.gf + ':' + (r.ga || 0) + '</b>득실</span>' : '') + (r.pts != null ? '<span><b>' + r.pts + '</b>승점</span>' : '') + '</div>' : '')
        + (r.tro.length ? '<div class="bk-tro">' + r.tro.slice(0, 4).map(function (t) { return '<span>' + Y.compPic(t, 'tr-pic sm') + '<small>' + esc(t) + '</small></span>'; }).join('') + '</div>' : '')
        + (facts.length ? '<ul class="bk-facts">' + facts.slice(0, 5).map(function (f) { return '<li><i>' + f[0] + '</i><small>' + f[1] + '</small><b>' + f[2] + '</b></li>'; }).join('') + '</ul>' : (r.cur ? '' : '<p class="bk-none">야고비를 쓰기 전의 시즌이라 세부 기록은 게임의 커리어 기록만 있어요.</p>'))
        + (mom.length ? '<div class="bk-mom"><small>앨범의 장면</small>' + mom.map(function (m) { return '<span>' + esc(m.icon || '⭐') + ' ' + esc(m.title || '') + '</span>'; }).join('') + '</div>' : '')
        + (wb.length ? '<div class="bk-wall"><small>이 시즌에 딴 배지</small>' + wb.map(function (b) { return '<span class="t' + b[2] + '">' + b[0] + ' ' + esc(b[1]) + '</span>'; }).join('') + '</div>' : '')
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

  function step() { return window.innerWidth < 900 ? 1 : 2; }
  function html(d) {
    if (!Y.mods.wall) Y.loadMod('wall');
    var P = pages(d); if (!P) return '<div class="card"><p class="empty">첫 시즌을 치르면 커리어 북이 쓰이기 시작해요.</p></div>';
    var k = step(), i = Math.max(0, Math.min(P.length - 1, S.bkPage || 0)); if (k === 2) i -= i % 2;
    var page = function (j, side) { return j < P.length ? '<div class="bk-p ' + side + '">' + P[j] + '<span class="bk-pn">' + (j + 1) + '</span></div>' : '<div class="bk-p ' + side + ' blank"></div>'; };
    var dots = ''; for (var j = 0; j < P.length; j += k) dots += '<button type="button" class="' + (j === i ? 'on' : '') + '" data-bkgo="' + j + '" aria-label="' + (j + 1) + '쪽"></button>';
    var shelf = ''; if (Y.mods.desk8) { try { shelf = Y.mods.desk8.shelf(d, i); } catch (e) { } } else Y.loadMod('desk8', redraw);   // desk8-v1 ⑤: 시즌 책장 (책등 = 시즌)
    return '<div class="card bk-wrap">' + shelf + '<div class="bk-nav"><button type="button" class="ghost" data-bkgo="' + Math.max(0, i - k) + '"' + (i <= 0 ? ' disabled' : '') + '>◀ 앞 장</button><div class="bk-dots">' + dots + '</div><button type="button" class="ghost" data-bkgo="' + (i + k) + '"' + (i + k >= P.length ? ' disabled' : '') + '>다음 장 ▶</button></div>'
      + '<div class="bk-book' + (k === 1 ? ' one' : '') + '">' + page(i, 'l') + (k === 2 ? page(i + 1, 'r') : '') + '</div>'
      + '<p class="rt-key">순위 · 트로피는 게임의 커리어 기록에서, 득점 1위 · MVP · 영입 · 명경기 · 장면 · 배지는 야고비가 그 시즌 동안 모은 기록에서 가져와요. ← → 키로도 넘겨요.</p></div>';
  }
  function redraw() { var b = document.querySelector('.bk-wrap'); if (!b || !S.data) return; var t = document.createElement('div'); t.innerHTML = html(S.data); b.replaceWith(t.firstChild); }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-bkgo]'); if (!b || b.disabled) return; S.bkPage = +b.getAttribute('data-bkgo') || 0; redraw(); });
  document.addEventListener('keydown', function (e) {
    if (!document.querySelector('.bk-wrap') || /input|textarea|select/i.test((e.target && e.target.tagName) || '')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { var P = pages(S.data) || [], k = step(), i = (S.bkPage || 0) + (e.key === 'ArrowRight' ? k : -k); if (i < 0 || i >= P.length) return; S.bkPage = i; redraw(); }
  });
  Y.mods.book = { html: html, pages: pages };
})();
