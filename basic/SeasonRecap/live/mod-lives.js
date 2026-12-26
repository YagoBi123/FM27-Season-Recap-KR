/* 야고비 7 · 기록실 › 커리어 › 🧭 감독 인생 · 📍 원정 도장판 (lives-v1, jacob 12-22 "추천하는거 다 ㄱㄱ").
   🧭 감독 인생 — every career this PC has kept, in one table, and the best marks across all of them
      (most league points in a season, longest winning run, biggest win, longest stay).
      · One short summary line per career in localStorage 'yagobi.lives' (under 1 KB each). The career being played is
        summed from its match log when this tab opens; a career in the 세이브 창고 is read from the store ONCE
        (only its match log), then its line is reused until that save is parked again.
   📍 원정 도장판 — one stamp per club visited away in this career (gold = won there), the league grounds not yet visited
      as empty slots, plus the strongest trip, the bogey ground and the next new stamp. From the match log only.
      FM gives no stadium name per match, so a stamp carries the club's name and crest.
   Loaded the first time either tab opens (modPiece). Nothing runs outside these tabs and nothing in a match. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.lives)) return;
  var H = null; function h() { if (!H && window.YG_COH) H = window.YG_COH(); return H; }
  function E(s) { return h().esc(String(s == null ? '' : s)); }
  var KEY = 'yagobi.lives', SEP = '\u0002';
  var ST = { busy: false, left: 0, done: {}, memo: { k: '', v: null }, club: '' };
  function lsGet() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function lsSet(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } }
  function ok(g) { return g && g.res && g.date && !(h().isFriendlyComp && h().isFriendlyComp(g.comp)); }
  function isLg(g) { return g.lg != null ? !!g.lg : !!g.league; }
  function yr(s) { return String(s || '').slice(0, 4); }
  function pctOf(w, n) { return n ? (Math.round(w * 1000 / n) / 10).toFixed(1) + '%' : '–'; }

  // one career's match log → its summary line (pure; the check script calls it)
  function sum(L, extra) {
    L = (L || []).filter(ok).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    var o = { n: L.length, w: 0, d: 0, l: 0, gf: 0, ga: 0, clubs: [], seas: 0, from: '', to: '', pts: null, run: null, big: null, stay: null };
    if (!L.length) return o;
    var seas = {}, clubN = {}, clubSeas = {}, lg = {}, run = 0, runEnd = null;
    L.forEach(function (g) {
      if (g.res === 'W') o.w++; else if (g.res === 'D') o.d++; else o.l++;
      o.gf += +g.gf || 0; o.ga += +g.ga || 0;
      var c = g.club || '', s = g.season || yr(g.date);
      seas[s] = 1; if (c) { if (!clubN[c]) o.clubs.push(c); clubN[c] = (clubN[c] || 0) + 1; (clubSeas[c] = clubSeas[c] || {})[s] = 1; }
      if (isLg(g)) { var k = s + SEP + c, x = lg[k] = lg[k] || { p: 0, n: 0, s: s, c: c }; x.n++; x.p += g.res === 'W' ? 3 : g.res === 'D' ? 1 : 0; }
      if (g.res === 'W') { run++; if (!o.run || run > o.run.v) o.run = { v: run, c: c, s: s }; } else run = 0;
      var m = (+g.gf || 0) - (+g.ga || 0);
      if (g.res === 'W' && (!o.big || m > o.big.m || (m === o.big.m && (+g.gf || 0) > o.big.gf))) o.big = { m: m, gf: +g.gf || 0, ga: +g.ga || 0, opp: g.opp || '', s: s, c: c };
    });
    o.seas = Object.keys(seas).length; o.from = L[0].season || yr(L[0].date); o.to = L[L.length - 1].season || yr(L[L.length - 1].date);
    Object.keys(lg).forEach(function (k) { var x = lg[k]; if (x.n >= 10 && (!o.pts || x.p > o.pts.v)) o.pts = { v: x.p, n: x.n, s: x.s, c: x.c }; });
    o.clubs.forEach(function (c) { var n = Object.keys(clubSeas[c]).length; if (!o.stay || n > o.stay.v) o.stay = { v: n, c: c }; });
    o.main = o.clubs.slice().sort(function (a, b) { return clubN[b] - clubN[a]; })[0] || '';
    if (extra) { if (extra.tro != null) o.tro = extra.tro; if (extra.up != null) o.up = extra.up; if (extra.best) o.best = extra.best; }
    return o;
  }
  function nowExtra(d) {
    var cs = (d.careerSeasons || []).filter(Boolean), tro = 0, up = 0, best = '';
    cs.forEach(function (c, i) { var x = cs[i + 1]; if (c.trophies) tro += String(c.trophies).split(/,\s*/).filter(Boolean).length; if (/승격/.test(c.outcome || '') || (/리그 우승/.test(c.outcome || '') && x && x.club === c.club && x.division && c.division && x.division !== c.division)) up++; });
    if (Y.promoCount) up = Y.promoCount(cs);
    if (d.trophyTotal != null && +d.trophyTotal > tro) tro = +d.trophyTotal;
    var gold = cs.filter(function (c) { return c.tone === 'gold' || /우승/.test(c.outcome || ''); }).pop() || cs.filter(function (c) { return /승격/.test(c.outcome || ''); }).pop();
    if (gold) best = (gold.division || '') + ' ' + (gold.outcome || gold.position || '');
    return { tro: tro, up: up, best: best.trim() };
  }
  function curId(d) { return String(d.career || d.club || ''); }

  // careers kept elsewhere: match logs still on the desk, and saves in the 세이브 창고 (read once each)
  function gather(d) {
    var all = lsGet(), cur = curId(d), dirty = false;
    var keys = []; try { keys = (Y.store && Y.store.sjKeys ? Y.store.sjKeys() : Object.keys(localStorage)) || []; } catch (e) { keys = []; }
    keys.forEach(function (k) {
      if (k.indexOf('yagobi.matchlog.') !== 0) return; var id = k.slice(16); if (!id || id === cur || ST.done[id]) return; ST.done[id] = 1;
      try { var s = sum(h().loadJson(k, [])); if (s.n) { s.at = Date.now(); if (all[id] && all[id].tro != null) { s.tro = all[id].tro; s.up = all[id].up; s.best = all[id].best; } all[id] = s; dirty = true; } } catch (e) { }
    });
    if (dirty) lsSet(all);
    var idx = {}; try { idx = (Y.store && Y.store.pkIdx && Y.store.pkIdx()) || {}; } catch (e) { idx = {}; }
    var todo = Object.keys(idx).filter(function (id) { return id.indexOf(SEP) < 0 && id !== cur && !ST.done['p' + id] && !(all[id] && all[id].pat === idx[id].at); });
    if (!todo.length || ST.busy || !Y.records || !Y.records.saves) return;
    ST.busy = true; ST.left = todo.length;
    var step = function () {
      var id = todo.shift(); if (id == null) { ST.busy = false; ST.left = 0; repaint(); return; }
      ST.done['p' + id] = 1; var q = null;
      var next = function () { ST.left = todo.length; setTimeout(step, 30); };
      try {
        Y.records.saves('readonly', function (st) { q = st.get(id); }).then(function () {
          try {
            var row = q && q.result, raw = row && row.items && row.items['yagobi.matchlog.' + id], L = raw ? JSON.parse(raw) : [];
            var s = sum(Array.isArray(L) ? L : []), o = lsGet();
            if (o[id] && o[id].tro != null) { s.tro = o[id].tro; s.up = o[id].up; s.best = o[id].best; }
            s.at = Date.now(); s.pat = idx[id].at; s.park = 1; o[id] = s; lsSet(o);
          } catch (e) { }
          next();
        }, next);
      } catch (e) { next(); }
    };
    step();
  }
  function model(d) {
    var L = []; try { L = h().recordMatches(d) || []; } catch (e) { L = []; }
    var today = String(d.gameDate || '').slice(0, 10);
    L = L.filter(function (g) { return ok(g) && (!today || String(g.date).slice(0, 10) <= today); });
    var cur = curId(d), me = sum(L, nowExtra(d)), all = lsGet();
    // lv-fm-best-v1 (PC 12-24 A15): this season's own records from FM count too, so a career Yagobi joined late does not show '1연승' beside the recap's 3
    try { var R = d.records || {}, bw = R.biggestWin, lw = +R.longestWin || 0;
      if (me.n && lw > (me.run ? me.run.v : 0)) me.run = { v: lw, c: d.club || '', s: d.season || '' };
      if (me.n && bw && bw.gf > bw.ga) { var bm = bw.gf - bw.ga; if (!me.big || bm > me.big.m || (bm === me.big.m && bw.gf > me.big.gf)) me.big = { m: bm, gf: +bw.gf, ga: +bw.ga, opp: bw.opp || '', s: d.season || '', c: d.club || '' }; }
    } catch (e) { }
    if (me.n) { me.at = Date.now(); var old = all[cur]; if (!old || old.n !== me.n || old.tro !== me.tro) { all[cur] = me; lsSet(all); } }
    var rows = Object.keys(all).filter(function (id) { return id !== cur && all[id] && all[id].n > 0; }).map(function (id) { var r = all[id]; r.id = id; return r; });
    if (me.n) { me.id = cur; me.now = 1; rows.push(me); }
    rows.sort(function (a, b) { return (b.now ? 1 : 0) - (a.now ? 1 : 0) || String(b.to).localeCompare(String(a.to)) || b.n - a.n; });
    return { rows: rows, L: L, me: me };
  }

  // div.lv: the menu button of 매치센터 also wears .lv while a match is on, and this sheet squeezed it to its padding
  var CSS = 'div.lv{container-type:inline-size;color:var(--ink);font-size:14px;font-variant-numeric:tabular-nums}'
    + '.lv-top{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:10px;margin-bottom:10px}'
    + '.lv-box{padding:11px 14px;border-radius:10px;background:var(--panel);border:1px solid var(--line);min-width:0}'
    + '.lv-box em{display:block;font-style:normal;font-size:12px;font-weight:700;color:var(--muted);margin-bottom:4px}.lv-box b{font-size:24px;font-weight:800;line-height:1.15}.lv-box span{display:block;font-size:13px;color:var(--muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.lv-box:only-child{grid-column:1/-1;display:flex;align-items:baseline;gap:14px}.lv-box.s b{font-size:18px}.lv-box.s span{color:var(--ink);opacity:.8}'
    + '.lv-best{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:10px;margin-bottom:10px}'
    + '.lv-h{display:flex;align-items:baseline;gap:10px;margin:14px 0 8px}.lv-h h3{margin:0;font-size:15px}.lv-h small{color:var(--muted);font-size:12px}'
    + '.lv-tbl{width:100%;border-collapse:collapse}.lv-tbl th{font-size:12px;font-weight:700;color:var(--muted);text-align:left;padding:6px 10px;border-bottom:1px solid var(--line);white-space:nowrap}'
    + '.lv-tbl td{padding:8px 10px;border-bottom:1px solid var(--hair,rgba(128,128,128,.16));white-space:nowrap}.lv-tbl td.n,.lv-tbl th.n{text-align:right}.lv-tbl tr.now td{background:color-mix(in srgb,var(--acc,#f2a900) 9%,transparent)}'
    + '.lv-tbl td small{color:var(--muted);font-size:12px;margin-left:6px}.lv-tbl .tag{display:inline-block;margin-left:6px;padding:0 6px;border-radius:4px;font-size:11px;font-weight:800;color:#0b0d11;background:var(--acc,#f2a900)}'
    + '.lv-wrap{overflow-x:auto;border:1px solid var(--line);border-radius:10px;background:var(--panel)}'
    + '.lv-note{margin-top:8px;font-size:12px;color:var(--muted)}'
    + '.lv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(196px,1fr));gap:10px}'
    + '.lv-st{position:relative;display:grid;grid-template-columns:44px minmax(0,1fr);gap:0 12px;align-items:center;padding:12px;border-radius:10px;border:1px solid var(--line);background:var(--panel);min-height:70px}'
    + '.lv-st img,.lv-st i{grid-row:1/3;width:44px;height:44px;object-fit:contain}.lv-st i{display:grid;place-items:center;border-radius:50%;background:var(--hair,rgba(128,128,128,.18));font-style:normal;font-weight:800;font-size:16px}'
    + '.lv-st b{align-self:end;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lv-st span{align-self:start;font-size:13px;color:var(--muted);white-space:nowrap}'
    + '.lv-st.won{border-color:var(--acc,#f2a900)}.lv-st.won span{color:var(--ink)}.lv-st.won span u{text-decoration:none;color:var(--acc,#f2a900);font-weight:800}'
    + '.lv-st.none{border-style:dashed;opacity:.6}'
    + '.lv-segs{display:flex;gap:6px;margin-left:auto}.lv-segs button{padding:3px 10px;border-radius:999px;border:1px solid var(--line);background:none;color:var(--muted);font:inherit;font-size:12px;font-weight:700;cursor:pointer}.lv-segs button.on{color:var(--ink);border-color:var(--acc,#f2a900)}'
    + '';
  function css() { if (document.getElementById('lv-css')) return; var s = document.createElement('style'); s.id = 'lv-css'; s.textContent = CSS; document.head.appendChild(s); }
  function box(k, v, sub, small) { return v === '–' ? '' : '<div class="lv-box' + (small ? ' s' : '') + '"><em>' + E(k) + '</em><b>' + v + '</b>' + (sub ? '<span title="' + E(sub) + '">' + E(sub) + '</span>' : '') + '</div>'; }
  function span(r) { return r.from === r.to ? r.from : r.from + ' ~ ' + r.to; }

  function livesHtml(d) {
    css(); try { gather(d); } catch (e) { }
    var M = model(d), R = M.rows;
    if (!R.length) return '<div class="lv" id="lv-root" data-lv="lives">' + Y.modPiece('empty', 'page', ['lives', d]) + '</div>';
    var T = { n: 0, w: 0, d: 0, l: 0, seas: 0, tro: 0, troKnown: 0 }, bp = null, br = null, bb = null, bs = null;
    R.forEach(function (r) {
      T.n += r.n; T.w += r.w; T.d += r.d; T.l += r.l; T.seas += r.seas || 0; if (r.tro != null) { T.tro += r.tro; T.troKnown++; }
      if (r.pts && (!bp || r.pts.v > bp.v)) bp = r.pts; if (r.run && (!br || r.run.v > br.v)) br = r.run;
      if (r.big && (!bb || r.big.m > bb.m || (r.big.m === bb.m && r.big.gf > bb.gf))) bb = r.big; if (r.stay && (!bs || r.stay.v > bs.v)) bs = r.stay;
    });
    var top = '<div class="lv-top">'
      + box('통산 경기', T.n, R.length + '개 커리어 · ' + T.seas + '시즌')
      + box('통산 승률', pctOf(T.w, T.n), T.w + '승 ' + T.d + '무 ' + T.l + '패')
      + box('트로피', T.troKnown ? T.tro + '개' : '–', T.troKnown < R.length ? '야고비가 지켜본 커리어만 세요' : '모든 커리어 합계')
      + box('가장 오래 맡은 팀', bs ? bs.v + '시즌' : '–', bs ? bs.c : '') + '</div>';
    var best = '<div class="lv-h"><h3>커리어를 넘는 최고 기록</h3><small>모든 커리어를 통틀어</small></div><div class="lv-best">'
      + box('한 시즌 최다 승점', bp ? bp.v + '점' : '–', bp ? bp.c + ' ' + bp.s + ' · 리그 ' + bp.n + '경기' : '리그 10경기부터 세요', 1)
      + box('최다 연승', br ? br.v + '연승' : '–', br ? br.c + ' ' + br.s : '', 1)
      + box('가장 큰 승리', bb ? bb.gf + '-' + bb.ga : '–', bb ? bb.c + ' · ' + bb.opp + '전 · ' + bb.s : '', 1)
      + (R.length < 2 ? '' : box('가장 많이 치른 커리어', R.slice().sort(function (a, b) { return b.n - a.n; })[0].n + '경기', R.slice().sort(function (a, b) { return b.n - a.n; })[0].main || '', 1)) + '</div>';
    var rows = R.map(function (r) {
      return '<tr class="' + (r.now ? 'now' : '') + '"><td><b>' + E(r.main || r.clubs[0] || '이름 없는 커리어') + '</b>' + (r.clubs.length > 1 ? '<small>외 ' + (r.clubs.length - 1) + '곳</small>' : '') + (r.now ? '<span class="tag">지금</span>' : '') + '</td><td>' + E(span(r)) + '</td><td class="n">' + (r.seas || '–') + '</td><td class="n">' + r.n + '</td><td class="n">' + r.w + '-' + r.d + '-' + r.l + '</td><td class="n"><b>' + pctOf(r.w, r.n) + '</b></td><td class="n">' + (r.pts ? r.pts.v + '점<small>' + E(r.pts.s) + '</small>' : '–') + '</td><td class="n">' + (r.tro != null ? r.tro : '–') + '</td><td>' + E(r.best || '') + '</td></tr>';
    }).join('');
    var note = ST.busy ? '세이브 창고에 있는 커리어 ' + ST.left + '개를 읽는 중이에요. 한 번 읽은 커리어는 다음부터 바로 떠요.' : R.length === 1 ? '다른 세이브로 커리어를 하면 여기에 한 줄씩 늘어나요. 트로피와 최고 성적은 야고비를 켜고 한 커리어부터 남아요.' : '트로피와 최고 성적은 야고비를 켜고 한 커리어부터 남아요. 나머지는 경기 기록으로 계산했어요.';
    return '<div class="lv" id="lv-root" data-lv="lives">' + top + best
      + '<div class="lv-h"><h3>커리어 목록</h3><small>최근 순</small></div><div class="lv-wrap"><table class="lv-tbl"><tr><th>커리어</th><th>기간</th><th class="n">시즌</th><th class="n">경기</th><th class="n">승-무-패</th><th class="n">승률</th><th class="n">최다 승점</th><th class="n">트로피</th><th>최고 성적</th></tr>' + rows + '</table></div>'
      + '<p class="lv-note">' + E(note) + '</p></div>';
  }

  // mgr-one-v1: the best marks and the stamp count in short, for 기록실 › 감독 커리어 (mod-funv.js). Kept careers only from their saved line; the store is not read here.
  function brief(d) {
    var R = model(d).rows, S = stampModel(d, false), top = function (k, f) { var b = null; R.forEach(function (r) { if (r[k] && (!b || f(r[k]) > f(b))) b = r[k]; }); return b; };
    var r = top('run', function (x) { return x.v; }), g = top('big', function (x) { return x.m * 100 + x.gf; }), s = top('stay', function (x) { return x.v; });
    var L = [r && [r.v + '연승', '최다 연승 · ' + r.c], g && [g.gf + '-' + g.ga, '가장 큰 승리 · ' + g.opp + '전'], s && [s.v + '시즌', '가장 오래 맡은 팀 · ' + s.c]].filter(Boolean);
    return (L.length ? '<h3>경기 최고 기록<small>' + (R.length > 1 ? '커리어 ' + R.length + '개를 통틀어' : '야고비가 지켜본 경기에서') + '</small></h3><div class="mo-b">' + L.map(function (x) { return '<div><b>' + E(x[0]) + '</b><small>' + E(x[1]) + '</small></div>'; }).join('') + '</div>' : '')
      + '<h3>원정 도장판</h3><p class="mo-p">' + (S.n ? '도장 ' + S.seen.length + '곳 · 이겨 본 곳 ' + S.seen.filter(function (x) { return x.w > 0; }).length + '곳' + (S.league ? ' · 이번 리그 ' + S.league + '곳 중 ' + S.lgSeen + '곳 방문' : '') : '첫 원정을 치르면 여기에 도장이 찍혀요.') + '</p>';
  }

  // ── 원정 도장판 ──
  function stampModel(d, clubOnly) {
    var M = model(d), L = M.L.filter(function (g) { return g.home === false && g.opp && (!clubOnly || !g.club || g.club === d.club); });
    var by = {}, order = [];
    L.forEach(function (g) {
      var x = by[g.opp]; if (!x) { x = by[g.opp] = { opp: g.opp, n: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, last: '' }; order.push(x); }
      x.n++; if (g.res === 'W') x.w++; else if (g.res === 'D') x.d++; else x.l++; x.gf += +g.gf || 0; x.ga += +g.ga || 0; if (String(g.date) > x.last) x.last = String(g.date);
    });
    var logos = {};
    [(d.table || []).map(function (r) { return [r.team, r.logo]; }), (d.recent || []).concat(d.next || []).map(function (g) { return [g.opp, g.logo]; })].forEach(function (a) { a.forEach(function (p) { if (p[0] && p[1] != null && logos[p[0]] == null) logos[p[0]] = p[1]; }); });
    var league = (d.table || []).filter(function (r) { return r && !r.mine && r.team; }).map(function (r) { return r.team; });
    var nextAway = {}; (d.next || []).forEach(function (g) { if (g && g.home === false && g.opp && !nextAway[g.opp]) nextAway[g.opp] = g.date; });
    var miss = league.filter(function (t) { return !by[t]; }).map(function (t) { return { opp: t, next: nextAway[t] || '' }; });
    miss.sort(function (a, b) { return (a.next ? 0 : 1) - (b.next ? 0 : 1) || String(a.next).localeCompare(String(b.next)); });
    var seen = order.slice().sort(function (a, b) { return (b.w > 0 ? 1 : 0) - (a.w > 0 ? 1 : 0) || b.w - a.w || b.n - a.n || a.opp.localeCompare(b.opp); });
    var strong = order.filter(function (x) { return x.n >= 2 && x.w > 0; }).sort(function (a, b) { return b.w / b.n - a.w / a.n || b.w - a.w; })[0] || null;
    var bogey = order.filter(function (x) { return x.n >= 2 && x.w === 0; }).sort(function (a, b) { return b.n - a.n || b.l - a.l; })[0] || null;
    var bigA = null; L.forEach(function (g) { var m = (+g.gf || 0) - (+g.ga || 0); if (g.res === 'W' && (!bigA || m > bigA.m)) bigA = { m: m, g: g }; });
    var lgSeen = league.filter(function (t) { return by[t]; }).length;
    return { seen: seen, miss: miss, strong: strong, bogey: bogey, bigA: bigA, n: L.length, w: L.filter(function (g) { return g.res === 'W'; }).length, league: league.length, lgSeen: lgSeen, logos: logos, clubs: M.me.clubs || [] };
  }
  function md(s) { var m = /^\d{4}-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? (+m[1]) + '월 ' + (+m[2]) + '일' : ''; }
  function crest(S, name) { var id = S.logos[name], src = null; try { src = id != null && Y.logoSrc ? Y.logoSrc(id, name) : null; } catch (e) { src = null; } return src ? '<img src="' + E(src) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">' : '<i>' + E(String(name).slice(0, 1)) + '</i>'; }
  function stampsHtml(d) {
    css();
    var many = false, S0 = stampModel(d, false); many = S0.clubs.length > 1;
    var only = many && ST.club !== 'all', S = only ? stampModel(d, true) : S0;
    if (!S.n) return '<div class="lv" id="lv-root" data-lv="stamps">' + Y.modPiece('empty', 'page', ['stamps', d]) + '</div>';
    var wonAt = S.seen.filter(function (x) { return x.w > 0; }).length, nx = S.miss.filter(function (x) { return x.next; })[0];
    var top = '<div class="lv-top">'
      + box('찍은 도장', S.seen.length + '곳', '이긴 곳 ' + wonAt + '곳 · 원정 ' + S.n + '경기 ' + S.w + '승')
      + box('가장 강한 원정', S.strong ? E(S.strong.opp) : '–', S.strong ? S.strong.n + '전 ' + S.strong.w + '승 ' + S.strong.d + '무 ' + S.strong.l + '패' : '두 번 넘게 간 곳부터 세요', 1)
      + box('아직 못 이긴 곳', S.bogey ? E(S.bogey.opp) : S.strong ? '없음' : '–', S.bogey ? S.bogey.n + '전 ' + S.bogey.d + '무 ' + S.bogey.l + '패' : S.strong ? '두 번 넘게 간 곳은 다 이겨 봤어요' : '두 번 넘게 간 곳부터 세요', 1)
      + box('다음 새 도장', nx ? E(nx.opp) : S.league && !S.miss.length ? '리그 전부 방문' : '–', nx ? md(nx.next) + ' · 처음 가는 원정' : S.league ? '이번 리그 ' + S.league + '곳 중 ' + S.lgSeen + '곳 방문' : '', 1) + '</div>';
    var seg = many ? '<div class="lv-segs"><button type="button" data-lvclub="one" class="' + (only ? 'on' : '') + '">' + E(d.club) + '에서만</button><button type="button" data-lvclub="all" class="' + (only ? '' : 'on') + '">커리어 전체</button></div>' : '';
    var cells = S.seen.map(function (x) {
      return '<div class="lv-st' + (x.w > 0 ? ' won' : '') + '" title="' + E(x.opp + ' 원정 ' + x.n + '전 ' + x.w + '승 ' + x.d + '무 ' + x.l + '패 · 득점 ' + x.gf + ' 실점 ' + x.ga + (x.last ? ' · 마지막 ' + x.last.slice(0, 10) : '')) + '">' + crest(S, x.opp) + '<b>' + E(x.opp) + '</b><span>' + (x.w > 0 ? x.n + '전 <u>' + x.w + '승</u>' : x.n + '전 ' + x.d + '무 ' + x.l + '패') + '</span></div>';
    }).join('') + S.miss.map(function (x) {
      return '<div class="lv-st none" title="' + E(x.opp + ' 원정은 아직 없어요') + '">' + crest(S, x.opp) + '<b>' + E(x.opp) + '</b><span>' + (x.next ? md(x.next) + ' 예정' : '아직 안 감') + '</span></div>';
    }).join('');
    return '<div class="lv" id="lv-root" data-lv="stamps">' + top
      + '<div class="lv-h"><h3>원정 도장</h3><small>금색 테두리 = 이겨 본 곳 · 점선 = 이번 리그에서 아직 안 간 곳' + (S.league ? ' (' + S.league + '곳 중 ' + S.lgSeen + '곳 방문)' : '') + '</small>' + seg + '</div>'
      + '<div class="lv-grid">' + cells + '</div>'
      + '<p class="lv-note">FM이 경기마다 구장 이름을 주지 않아서 도장은 상대 구단 이름으로 찍어요. 중립 구장 경기는 원정으로 세지 않아요.</p></div>';
  }
  function repaint() {
    var el = document.getElementById('lv-root'), d = Y.state && Y.state.data; if (!el || !d) return;
    var t = document.createElement('div'); t.innerHTML = el.getAttribute('data-lv') === 'stamps' ? stampsHtml(d) : livesHtml(d);
    if (t.firstChild) el.replaceWith(t.firstChild);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-lvclub]'); if (!b) return;
    ST.club = b.getAttribute('data-lvclub') === 'all' ? 'all' : ''; repaint();
  });
  Y.mods.lives = { brief: brief, html: livesHtml, stamps: stampsHtml, sum: sum, stampModel: stampModel, repaint: repaint };
})();
