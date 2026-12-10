/* 야고비 6 — 📖 클럽 위키 · 시대 구분 (mod-wiki.js, 재미 3탄 #3, jacob 12-05 "다듬어서 완벽하게")
   기록실 › 트로피룸 › 감독 연대기 [📖 위키로 읽기]: the same seasons as the chronicle (YG.chronSeasons, one source of numbers),
   written as encyclopedia pages — 시즌 · 클럽 · 선수 · 시대. Seasons fall into eras on their own (club, division, a player who
   led the scoring, the first trophy, a fall). Footnotes open the match record. 📋 copies the page as plain text for a forum post.
   Loaded only when the wiki is opened; nothing runs during a match; writes nothing but the open tab (localStorage yagobi.wiki). */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.wiki) return;
  var esc = Y.esc;
  function cn(n) { try { return Y.cleanName(n); } catch (e) { return String(n || ''); } }
  function ln(n) { try { return Y.lastName(n); } catch (e) { var p = String(n || '').split(' '); return p[p.length - 1]; } }
  function jo(w, a, b) { try { return Y.jos(w, a, b); } catch (e) { return w + a; } }
  function isFriendly(c) { return /친선|friendly/i.test(String(c || '')); }
  function isLg(m) { return m.lg === true || m.league === true || (m.lg !== false && m.league !== false && /리그|league|division|championship|premier|챔피언십|프리미어/i.test(String(m.comp || '')) && !/컵|cup|trophy|shield|플레이오프|play-?off/i.test(String(m.comp || ''))); }
  function sk(s) { try { return Y.seasonSortKey ? Y.seasonSortKey(s) : +String(s).slice(0, 4); } catch (e) { return +String(s).slice(0, 4) || 0; } }
  function dash(s) { var m = /^(\d{4})\D?(\d{2,4})?$/.exec(String(s || '')); return m ? m[1] + (m[2] ? '–' + String(m[2]).slice(-2) : '') : String(s || ''); }
  function mdy(s) { var p = String(s || '').slice(0, 10).split('-'); return p.length === 3 ? p[0] + '년 ' + +p[1] + '월 ' + +p[2] + '일' : String(s || ''); }
  function mlog(d) { try { return (Y.recordMatches(d) || []).filter(function (m) { return m && m.date && m.res && !isFriendly(m.comp); }); } catch (e) { return []; } }
  function lgs(d) { try { return Y.lgAll ? Y.lgAll(d) || [] : []; } catch (e) { return []; } }
  var UI = (function () { try { return JSON.parse(localStorage.getItem('yagobi.wiki') || '{}') || {}; } catch (e) { return {}; } })();
  function keep() { try { localStorage.setItem('yagobi.wiki', JSON.stringify(UI)); } catch (e) { } }

  var CSS = [
    '.wk-bar{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:0 0 10px}.wk-bar button{border:1px solid var(--line);background:transparent;color:var(--muted);border-radius:7px;padding:4px 11px;font:inherit;font-size:13px;cursor:pointer}',
    '.wk-bar button.on{background:rgba(var(--acc-rgb),.16);border-color:rgba(var(--acc-rgb),.55);color:var(--ink);font-weight:700}.wk-bar .wk-copy{margin-left:auto}',
    '.wk-page{background:var(--uin39, #f8f9fa);color:var(--uin10, #202122);border-radius:12px;padding:18px 22px 16px;font-size:14px;line-height:1.6;container:wk/inline-size}',
    '.wk-page a,.wk-page .wk-a{color:var(--uic9_10_1, #3159b8);cursor:pointer;text-decoration:none;border:0;background:none;padding:0;font:inherit}.wk-page .wk-a:hover{text-decoration:underline}',
    '.wk-page h2{font-family:Georgia,"Batang",serif;font-weight:400;font-size:26px;margin:0;border-bottom:1px solid var(--uin29, #a2a9b1);padding-bottom:4px;color:var(--uin10, #202122)}',
    '.wk-from{font-size:12px;color:var(--uin18, #54595d);margin:3px 0 10px}',
    '.wk-page h4{font-family:Georgia,"Batang",serif;font-weight:400;font-size:18px;margin:14px 0 6px;border-bottom:1px solid var(--uin34, #c8ccd1);padding-bottom:2px;color:var(--uin10, #202122)}',
    '.wk-page p{margin:0 0 8px}.wk-page sup{font-size:10.5px}.wk-page sup button{color:var(--uic9_10_1, #3159b8)}',
    '.wk-g{display:grid;grid-template-columns:minmax(0,1fr) 270px;gap:18px;align-items:start}@container wk (max-width:720px){.wk-g{grid-template-columns:1fr}.wk-ib{order:-1}}',
    '.wk-ib{border:1px solid var(--uin29, #a2a9b1);background:var(--uin38, #f0f1f3);font-size:12.5px;line-height:1.45}.wk-ib h5{margin:0;background:var(--uin35, #c9d6ee);text-align:center;padding:6px;font-size:13.5px;color:var(--uin10, #202122)}',
    '.wk-ib table{width:100%;border-collapse:collapse}.wk-ib td{padding:4px 8px;overflow-wrap:anywhere;border-top:1px solid var(--uin36, #dcdfe3);vertical-align:top;color:var(--uin10, #202122)}.wk-ib td:first-child{font-weight:700;width:38%;color:var(--uin13, #33373b)}',
    '.wk-era{display:flex;height:30px;border-radius:6px;overflow:hidden;font-size:12px;font-weight:700;margin:2px 0 3px}.wk-era>*{display:flex;align-items:center;justify-content:center;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 6px;min-width:0;border:0;font:inherit;font-weight:700;cursor:pointer}',
    '.wk-more{display:inline}.wk-more>summary{display:inline;cursor:pointer;color:var(--uic9_10_1, #3159b8);font-size:12.5px;list-style:none}.wk-more[open]>summary{margin-right:6px}.wk-eral{display:flex;justify-content:space-between;font-size:11.5px;color:var(--uin18, #54595d);margin-bottom:10px}',
    '.wk-t{width:100%;border-collapse:collapse;font-size:12.5px;margin:2px 0 8px}.wk-t th{background:var(--uin38, #eaecf0);text-align:left;padding:4px 7px;border:1px solid var(--uin34, #c8ccd1);color:var(--uin10, #202122)}.wk-t td{padding:4px 7px;border:1px solid var(--uin34, #c8ccd1);color:var(--uin10, #202122)}.wk-t td.n{text-align:right;font-variant-numeric:tabular-nums}',
    '.wk-ref{font-size:12px;color:var(--uin18, #54595d);border-top:1px solid var(--uin34, #c8ccd1);padding-top:6px;margin-top:10px}.wk-ref ol{margin:2px 0 0;padding-left:20px}',
    '.wk-pl{display:flex;flex-wrap:wrap;gap:4px 12px;margin:0 0 10px;font-size:13px}.wk-pl .on{font-weight:700;color:var(--uin10, #202122)}',
    '.wk-empty{color:var(--uin18, #54595d)}'
  ].join('');
  function css() { if (document.getElementById('wk-css')) return; var s = document.createElement('style'); s.id = 'wk-css'; s.textContent = CSS; document.head.appendChild(s); }

  // ── one list of seasons (the chronicle's), oldest first, with everything a page needs ──
  function seasons(d) {
    var CS = Y.chronSeasons ? Y.chronSeasons(d) : { seasons: {}, order: [] }, L = mlog(d), out = [];
    CS.order.forEach(function (k) {
      var x = CS.seasons[k], c = x.c || {}, l = x.ln || {}, cs = x.cs || {};
      var pos = c.pos || l.pos || (cs.position ? parseInt(cs.position, 10) : null), teams = c.teams || l.teams || null;
      var cur = x.season === d.season && x.club === d.club && !d.seasonComplete;
      var M = L.filter(function (m) { return m.season === x.season && (!m.club || m.club === x.club); });
      var lgM = M.filter(isLg), w = c.w != null ? c.w : l.won, dr = c.dr != null ? c.dr : l.drawn, lo = c.l != null ? c.l : l.lost;
      if (w == null && lgM.length) { w = lgM.filter(function (m) { return m.res === 'W'; }).length; dr = lgM.filter(function (m) { return m.res === 'D'; }).length; lo = lgM.length - w - dr; }
      var best = M.filter(function (m) { return m.res === 'W'; }).sort(function (a, b) { return (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf; })[0];
      var worst = M.filter(function (m) { return m.res === 'L'; }).sort(function (a, b) { return (b.ga - b.gf) - (a.ga - a.gf) || b.ga - a.ga; })[0];
      if (cur && (c.done || (teams && w != null && (w + (dr || 0) + (lo || 0)) >= 2 * (teams - 1)))) cur = false;   // 리그 일정을 다 치렀으면 '마쳤다'
      var tro = String(cs.trophies || '').split(/,\s*/).filter(Boolean);
      var hl = ['📘', '', 'plain']; try { hl = Y.chHeadline ? Y.chHeadline({ pos: pos, teams: teams, done: !cur, played: c.played != null ? c.played : l.played }, cs) : hl; } catch (e) { }
      out.push({ s: x.season, club: x.club || d.club, div: cs.division || c.div || l.division || '', pos: pos, teams: teams, w: w, dr: dr, l: lo, pts: c.pts != null ? c.pts : l.points, gf: c.gf != null ? c.gf : l.gf, ga: c.ga != null ? c.ga : l.ga,
        top: c.top || null, mvp: c.mvp || (cs.mvp ? { n: cn(cs.mvp) } : null), buy: c.buy || null, cups: c.cups || [], obj: c.obj || '', outcome: cs.outcome || '', tro: tro, pre: !!x.pre, cur: cur, best: best, worst: worst, n: M.length, hl: hl });
    });
    return out.sort(function (a, b) { return sk(a.s) - sk(b.s); });
  }
  // ── eras: seasons in a row that belong together ──
  var ERA_C = ['#6b4f3a', '#2f6f8f', '#7b3fa0', '#2e7d4f', '#9a4a2f', '#3d5a99', '#8a6d1d'];
  function eras(S) {
    var E = [], cur = null, firstTro = {};
    S.forEach(function (s, i) {
      var p = S[i - 1], start = !cur || s.club !== p.club || (s.div && p.div && s.div !== p.div) || (s.tro.length && !firstTro[s.club] && cur.list.length >= 2);
      if (s.tro.length) firstTro[s.club] = firstTro[s.club] || s.s;
      if (start) { cur = { list: [] }; E.push(cur); } cur.list.push(s);
    });
    E.forEach(function (e, i) {
      var L = e.list, n = L.length, tops = {}, tro = 0, low = 0, up = 0, down = 0;
      L.forEach(function (s) { if (s.top && s.top.n) tops[cn(s.top.n)] = (tops[cn(s.top.n)] || 0) + 1; tro += s.tro.length; if (s.pos && s.teams && s.pos > s.teams * 0.75) low++; if (/승격|promot/i.test(s.outcome)) up++; if (/강등|relegat/i.test(s.outcome)) down++; });
      var star = Object.keys(tops).sort(function (a, b) { return tops[b] - tops[a]; })[0], starN = star ? tops[star] : 0;
      var name = starN >= 2 || (star && n === 1) ? ln(star) + ' 시대' : tro >= 2 ? '황금기' : tro === 1 ? '첫 트로피의 시대' : low * 2 >= n && n >= 2 || down ? '암흑기' : up ? '도약기' : n >= 2 && L[0].div ? L[0].div + ' 정착기' : (L[0].div || L[0].club) + ' 시절';
      e.name = name; e.club = L[0].club; e.from = L[0].s; e.to = L[n - 1].s; e.open = !!L[n - 1].cur || i === E.length - 1 && !L[n - 1].pre && L[n - 1].s === L[n - 1].s && !!L[n - 1].cur;
      e.star = star || ''; e.tro = tro; e.c = ERA_C[i % ERA_C.length]; e.id = i;
      e.why = (starN >= 2 || (star && n === 1) ? '득점 1위 ' + ln(star) + ' (' + starN + '시즌)' : tro ? '트로피 ' + tro + '개' : down ? '강등' : up ? '승격' : '같은 리그 ' + n + '시즌');
    });
    return E;
  }
  function eraOf(E, s) { return E.filter(function (e) { return e.list.some(function (x) { return x.s === s.s && x.club === s.club; }); })[0]; }
  function yr(s) { return String(s || '').slice(0, 4); }
  function band(E, club) {
    var L = club ? E.filter(function (e) { return e.club === club; }) : E, n = L.reduce(function (a, e) { return a + e.list.length; }, 0); if (!L.length) return '';
    return '<div class="wk-era">' + L.map(function (e) { return '<button type="button" data-wkera="' + e.id + '" style="flex:' + e.list.length + ' 1 0;background:' + e.c + '" title="' + esc(e.name + ' · ' + e.why) + '">' + esc(e.name) + ' ' + yr(e.from) + '–' + (e.open ? '' : String(+yr(e.to) + 1).slice(-2)) + (e.open ? ' (진행 중)' : '') + '</button>'; }).join('') + '</div>'
      + (n < 2 ? '<div class="wk-eral"></div>' : '<div class="wk-eral"><span>' + esc(dash(L[0].from)) + '</span><span>' + (n > 1 ? n + '시즌' : '1시즌') + '</span><span>' + esc(L[L.length - 1].open ? '지금' : dash(L[L.length - 1].to)) + '</span></div>');
  }
  function rec(s) { return s.w != null ? s.w + '승 ' + (s.dr || 0) + '무 ' + (s.l || 0) + '패' : ''; }
  function fn(refs, m, label) { refs.push({ m: m, t: label }); return '<sup>[<button type="button" class="wk-a" data-wkref="' + esc(m.date) + '">' + refs.length + '</button>]</sup>'; }
  function refList(refs) { return refs.length ? '<div class="wk-ref">각주<ol>' + refs.map(function (r) { return '<li>' + esc(r.t) + ' ' + r.m.gf + '-' + r.m.ga + ' vs ' + esc(r.m.opp) + ' (' + esc(mdy(r.m.date)) + ') · <button type="button" class="wk-a" data-wkref="' + esc(r.m.date) + '">경기 기록</button></li>'; }).join('') + '</ol></div>' : ''; }
  function ib(title, rows) { return '<div class="wk-ib"><h5>' + esc(title) + '</h5><table>' + rows.filter(function (r) { return r && r[1]; }).map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + r[1] + '</td></tr>'; }).join('') + '</table></div>'; }
  function pl(n) { return n ? '<button type="button" class="wk-a" data-wkpl="' + esc(cn(n)) + '">' + esc(cn(n)) + '</button>' : ''; }

  // ── 시즌 문서 ──
  function seasonPage(d, S, E, s) {
    var refs = [], era = eraOf(E, s), i = S.indexOf(s), prev = S[i - 1], next = S[i + 1], P = [];
    var pos = s.pos ? s.pos + '위' : '', when = s.cur ? '현재 ' + pos + (s.w != null ? '(' + rec(s) + (s.pts != null ? ', 승점 ' + s.pts : '') + ')' : '') + '를 달리고 있다' : pos ? pos + (s.w != null ? '(' + rec(s) + (s.pts != null ? ', 승점 ' + s.pts : '') + ')' : '') + '로 마쳤다' : '';
    P.push('<b>' + esc(dash(s.s)) + ' 시즌</b>은 ' + esc(s.club) + '의 ' + (s.div ? esc(s.div) + ' ' : '') + '시즌' + (era ? '으로, <button type="button" class="wk-a" data-wkera="' + era.id + '">' + esc(era.name) + '</button>의 ' + (era.list.indexOf(s) + 1) + '번째 시즌이다.' : '이다.') + (when ? ' ' + esc(when) + '.' : '') + (s.outcome ? ' 결과는 ' + esc(s.outcome) + '.' : '') + (s.tro.length ? ' 이 시즌 ' + s.tro.map(esc).join(', ') + jo(s.tro[s.tro.length - 1], '을', '를').slice(-1) + ' 들어 올렸다.' : ''));
    var Q = [];
    if (s.top && s.top.g) Q.push(pl(s.top.n) + jo(cn(s.top.n), '이', '가').slice(-1) + ' ' + s.top.g + '골로 팀 득점 1위에 올랐다.');
    if (s.mvp && s.mvp.n) Q.push(pl(s.mvp.n) + jo(cn(s.mvp.n), '은', '는').slice(-1) + ' 시즌 MVP로 뽑혔다' + (s.mvp.x ? ' (' + esc(s.mvp.x) + ')' : '') + '.');
    if (s.best) Q.push((s.best.home ? '홈' : '원정') + ' ' + esc(s.best.opp) + '전 ' + s.best.gf + '-' + s.best.ga + jo(s.best.gf + '-' + s.best.ga, '이', '가').slice(-1) + ' 최고의 승리였고' + fn(refs, s.best, '최고의 승리') + (s.worst ? ', ' + (s.worst.home ? '홈' : '원정') + ' ' + esc(s.worst.opp) + '전 ' + s.worst.gf + '-' + s.worst.ga + jo('0', '이', '가').slice(-1) + ' 가장 아픈 패배였다' + fn(refs, s.worst, '가장 큰 패배') + '.' : '.'));
    if (s.buy && s.buy.n) Q.push('최고의 영입은 ' + pl(s.buy.n) + (s.buy.fee ? ' (' + esc(s.buy.fee) + ')' : '') + '였다.');
    var cups = (s.cups || []).filter(function (c) { return c && c.n; }).map(function (c) { return esc(c.n) + ' ' + esc(c.o || (c.s === 'alive' ? '진행 중' : c.s === 'out' ? '탈락' : c.s || '')); });
    var cupM = mlog(d).filter(function (m) { return m.season === s.s && !isLg(m); }), cupBy = {}; cupM.forEach(function (m) { cupBy[m.comp] = m; });
    if (!cups.length) Object.keys(cupBy).forEach(function (k) { var m = cupBy[k]; cups.push(esc(k) + ' ' + (m.res === 'L' ? (m.st ? esc(m.st) + ' ' : '') + esc(m.opp) + '전 ' + m.gf + '-' + m.ga + ' 탈락' : '마지막 경기 ' + esc(m.opp) + '전 ' + m.gf + '-' + m.ga)); });
    var body = '<p>' + P.join(' ') + '</p>' + (Q.length ? '<h4>시즌 요약</h4><p>' + Q.join(' ') + '</p>' : '') + (cups.length ? '<h4>컵 대회</h4><p>' + cups.join(' · ') + '</p>' : '')
      + (s.pre ? '<p class="wk-empty">📼 야고비를 쓰기 전 시즌이라 FM 경력 기록(순위·트로피)만 있어요.</p>' : !s.n ? '<p class="wk-empty">야고비가 이 시즌 경기를 아직 못 봤어요.</p>' : '') + refList(refs);
    var box = ib(dash(s.s) + ' 시즌', [['구단', esc(s.club)], ['리그', (s.div ? esc(s.div) + ' · ' : '') + (pos ? '<b>' + pos + '</b>' : '')], ['성적', esc(rec(s) + (s.pts != null ? ' · 승점 ' + s.pts : ''))], ['득실', s.gf != null ? s.gf + ':' + s.ga : ''], ['트로피', s.tro.map(esc).join(', ')], ['최다 득점', s.top && s.top.g ? pl(s.top.n) + ' ' + s.top.g : ''], ['MVP', s.mvp ? pl(s.mvp.n) : ''], ['한 줄', esc((s.hl && s.hl[1]) || '')], ['시대', era ? '<button type="button" class="wk-a" data-wkera="' + era.id + '">' + esc(era.name) + '</button>' : ''], ['이전 · 다음', (prev ? '<button type="button" class="wk-a" data-wks="' + esc(prev.s + '|' + prev.club) + '">' + esc(dash(prev.s)) + '</button>' : '—') + ' · ' + (next ? '<button type="button" class="wk-a" data-wks="' + esc(next.s + '|' + next.club) + '">' + esc(dash(next.s)) + '</button>' : '—')]]);
    return { title: dash(s.s) + ' ' + s.club + ' 시즌', html: band(E, s.club) + '<div class="wk-g"><div>' + body + '</div>' + box + '</div>' };
  }
  // ── 클럽 문서 ──
  function clubPage(d, S, E) {
    var club = d.club, C = S.filter(function (s) { return s.club === club; }), L = lgs(d);
    var W = 0, D = 0, Lo = 0; C.forEach(function (s) { W += s.w || 0; D += s.dr || 0; Lo += s.l || 0; });
    var tro = []; C.forEach(function (s) { s.tro.forEach(function (t) { tro.push(t + ' (' + dash(s.s) + ')'); }); });
    var bestS = C.filter(function (s) { return s.pos; }).sort(function (a, b) { return a.pos - b.pos; })[0];
    var apps = L.slice().sort(function (a, b) { return (b.apps || 0) - (a.apps || 0); })[0], goals = L.slice().sort(function (a, b) { return (b.goals || 0) - (a.goals || 0); })[0];
    var CE = E.filter(function (e) { return e.club === club; });
    var p1 = '<b>' + esc(club) + '</b>' + (C.length ? '는 이 세이브에서 ' + esc(dash(C[0].s)) + ' 시즌부터 ' + C.length + '시즌을 치른 구단이다. ' + (C[C.length - 1].div ? '지금은 ' + esc(C[C.length - 1].div) + '에서 뛴다. ' : '') : '. ') + (tro.length ? '트로피 ' + tro.length + '개를 들었다.' : '아직 트로피는 없다.');
    var hist = CE.map(function (e) { return '<b><button type="button" class="wk-a" data-wkera="' + e.id + '">' + esc(e.name) + '</button></b> (' + esc(dash(e.from)) + (e.list.length > 1 ? '~' + esc(dash(e.to)) : '') + '): ' + esc(e.why) + '.'; }).join(' ');
    var tbl = '<table class="wk-t"><tr><th>시즌</th><th>리그</th><th>순위</th><th>승-무-패</th><th>득점 1위</th></tr>' + C.slice().reverse().map(function (s) { return '<tr><td><button type="button" class="wk-a" data-wks="' + esc(s.s + '|' + s.club) + '">' + esc(dash(s.s)) + '</button></td><td>' + esc(s.div) + '</td><td class="n">' + (s.pos ? s.pos + '위' : '') + (s.cur ? ' (진행 중)' : '') + '</td><td class="n">' + esc(s.w != null ? s.w + '-' + (s.dr || 0) + '-' + (s.l || 0) : '') + '</td><td>' + (s.top && s.top.g ? pl(s.top.n) + ' ' + s.top.g : '') + '</td></tr>'; }).join('') + '</table>';
    var leg = L.slice(0, 6).map(function (p) { return '<li>' + pl(p.n) + ' · ' + (p.apps || 0) + '경기 ' + (p.goals || 0) + '골' + (p.cur ? '' : ' (떠남)') + '</li>'; }).join('');
    var body = '<p>' + p1 + '</p>' + (hist ? '<h4>역사</h4><p>' + hist + '</p>' : '') + '<h4>시즌별 성적</h4>' + tbl + (leg ? '<h4>구단의 얼굴</h4><ol>' + leg + '</ol>' : '');
    var box = ib(club, [['리그', esc((C[C.length - 1] || {}).div || d.division || '')], ['야고비 기록', C.length + '시즌 · ' + esc(C.length ? dash(C[0].s) + '~' : '')], ['리그 통산', W + D + Lo ? W + '승 ' + D + '무 ' + Lo + '패' : ''], ['최고 순위', bestS ? bestS.pos + '위 (' + esc(dash(bestS.s)) + ')' : ''], ['트로피', tro.length ? tro.map(esc).join('<br>') : ''], ['최다 출전', apps ? pl(apps.n) + ' ' + apps.apps : ''], ['최다 득점', goals && goals.goals ? pl(goals.n) + ' ' + goals.goals : ''], ['시대', CE.length ? CE.map(function (e) { return '<button type="button" class="wk-a" data-wkera="' + e.id + '">' + esc(e.name) + '</button>'; }).join(' → ') : '']]);
    return { title: club, html: band(E, club) + '<div class="wk-g"><div>' + body + '</div>' + box + '</div>' };
  }
  // ── 선수 문서 ──
  function playerPage(d, S, E) {
    var L = lgs(d).slice(0, 40); if (!L.length) return { title: '선수', html: '<p class="wk-empty">야고비가 본 경기가 쌓이면 선수 문서가 생겨요.</p>' };
    var p = L.filter(function (x) { return cn(x.n) === UI.p; })[0] || L[0];
    var plb = function (x) { return '<button type="button" class="wk-a' + (x === p ? ' on' : '') + '" data-wkpl="' + esc(cn(x.n)) + '">' + esc(cn(x.n)) + '</button>'; };
    var more = L.slice(8, 40).filter(function (x) { return x !== p; });
    var list = '<div class="wk-pl">' + (L.slice(0, 8).indexOf(p) < 0 && p ? plb(p) : '') + L.slice(0, 8).map(plb).join('') + (more.length ? '<details class="wk-more"><summary>다른 선수 ' + more.length + '명</summary>' + more.map(plb).join('') + '</details>' : '') + '</div>';
    var ss = (p.seasons || []).slice(), rows = ss.map(function (s) { var v = p.rows[s] || []; return '<tr><td>' + esc(dash(s)) + (p.pre && p.pre[s] ? ' 📼' : '') + '</td><td class="n">' + (v[0] || 0) + '</td><td class="n">' + (v[1] || 0) + '</td><td class="n">' + (v[2] || 0) + '</td><td class="n">' + (v[3] ? (+v[3]).toFixed(2) : '') + '</td></tr>'; }).join('');
    var eraNames = {}; ss.forEach(function (s) { var e = eraOf(E, { s: s, club: d.club }); if (e) eraNames[e.name] = e; });
    var lede = '<b>' + esc(cn(p.n)) + '</b>' + (p.pos ? '(' + esc(p.pos) + ')' : '') + jo(cn(p.n), '은', '는').slice(-1) + ' ' + esc(d.club) + '에서 ' + ss.length + '시즌 동안 ' + (p.apps || 0) + '경기 ' + (p.goals || 0) + '골 ' + (p.assists || 0) + '도움을 기록' + (p.cur ? '하고 있는' : '한') + ' 선수다.' + (Object.keys(eraNames).length ? ' ' + Object.keys(eraNames).map(function (n) { return '<button type="button" class="wk-a" data-wkera="' + eraNames[n].id + '">' + esc(n) + '</button>'; }).join(', ') + '을 함께했다.' : '') + (p.trophies && p.trophies.length ? ' 트로피 ' + p.trophies.length + '개를 들었다.' : '');
    var body = list + '<p>' + lede + '</p><h4>시즌별 기록</h4><table class="wk-t"><tr><th>시즌</th><th>경기</th><th>골</th><th>도움</th><th>평점</th></tr>' + rows + '</table><p><button type="button" class="wk-a" data-ctl="' + esc(p.k) + '">커리어 타임라인 열기 ▸</button></p>';
    var box = ib(cn(p.n), [['포지션', esc(p.pos || '')], ['나이', p.age ? p.age + '세' : ''], ['구단 기록', (p.apps || 0) + '경기 ' + (p.goals || 0) + '골 ' + (p.assists || 0) + '도움'], ['평균 평점', p.rating ? (+p.rating).toFixed(2) : ''], ['시즌', ss.length ? esc(dash(ss[0]) + ' ~ ' + (p.cur ? '지금' : dash(ss[ss.length - 1]))) : ''], ['트로피', (p.trophies || []).map(function (t) { return esc(t.t + ' ' + dash(t.s)); }).join('<br>')], ['상태', p.cur ? '뛰는 중' : '떠남']]);
    return { title: cn(p.n), html: '<div class="wk-g"><div>' + body + '</div>' + box + '</div>' };
  }
  // ── 시대 문서 ──
  function eraPage(d, S, E) {
    if (!E.length) return { title: '시대', html: '<p class="wk-empty">시즌이 쌓이면 시대가 나뉘어요.</p>' };
    var e = E.filter(function (x) { return String(x.id) === String(UI.e); })[0] || E[E.length - 1];
    var L = e.list, pos = L.filter(function (s) { return s.pos; }).map(function (s) { return s.pos; });
    var lede = '<b>' + esc(e.name) + '</b>' + (e.open ? '(진행 중)' : '') + jo(e.name, '은', '는').slice(-1) + ' ' + esc(e.club) + '의 ' + esc(dash(e.from)) + (L.length > 1 ? '부터 ' + esc(dash(e.to)) + '까지 ' + L.length + '시즌' : ' 한 시즌') + '을 묶은 시대다. ' + (pos.length ? '평균 순위 ' + (Math.round(pos.reduce(function (a, b) { return a + b; }, 0) / pos.length * 10) / 10) + '위, 최고 ' + Math.min.apply(null, pos) + '위.' : '') + (e.tro ? ' 트로피 ' + e.tro + '개.' : '') + (e.star ? ' 중심에는 ' + pl(e.star) + jo(cn(e.star), '이', '가').slice(-1) + ' 있었다.' : '');
    var why = '<h4>이렇게 나눴어요</h4><p>' + esc(e.why) + ' · 시대는 구단이 바뀔 때, 리그가 바뀔 때, 첫 트로피를 든 해에 새로 시작해요. 이름은 득점 1위를 두 시즌 이상 한 선수 → 트로피 → 성적 순서로 붙어요.</p>';
    var tbl = '<table class="wk-t"><tr><th>시즌</th><th>리그</th><th>순위</th><th>승-무-패</th><th>트로피</th></tr>' + L.map(function (s) { return '<tr><td><button type="button" class="wk-a" data-wks="' + esc(s.s + '|' + s.club) + '">' + esc(dash(s.s)) + '</button></td><td>' + esc(s.div) + '</td><td class="n">' + (s.pos ? s.pos + '위' : '') + '</td><td class="n">' + esc(s.w != null ? s.w + '-' + (s.dr || 0) + '-' + (s.l || 0) : '') + '</td><td>' + s.tro.map(esc).join(', ') + '</td></tr>'; }).join('') + '</table>';
    var all = '<h4>모든 시대</h4><p>' + E.map(function (x) { return (x === e ? '<b>' + esc(x.name) + '</b>' : '<button type="button" class="wk-a" data-wkera="' + x.id + '">' + esc(x.name) + '</button>') + ' <span class="wk-empty">(' + esc(x.club) + ' ' + esc(yr(x.from)) + ')</span>'; }).join(' → ') + '</p>';
    var box = ib(e.name, [['구단', esc(e.club)], ['기간', esc(dash(e.from) + (L.length > 1 ? ' ~ ' + dash(e.to) : '')) + (e.open ? ' (진행 중)' : '')], ['시즌', L.length + '시즌'], ['트로피', e.tro ? e.tro + '개' : ''], ['중심 선수', e.star ? pl(e.star) : ''], ['나눈 이유', esc(e.why)]]);
    return { title: e.name, html: band(E, e.club) + '<div class="wk-g"><div><p>' + lede + '</p>' + tbl + why + all + '</div>' + box + '</div>' };
  }
  function build(d) {
    var S = seasons(d), E = eras(S), tab = UI.t || 'season';
    if (!S.length) return { title: '', html: '<p class="wk-empty">첫 시즌을 치르면 위키 문서가 쓰여요.</p>' };
    if (tab === 'club') return clubPage(d, S, E);
    if (tab === 'player') return playerPage(d, S, E);
    if (tab === 'era') return eraPage(d, S, E);
    var s = S.filter(function (x) { return x.s + '|' + x.club === UI.s; })[0] || S.filter(function (x) { return x.club === d.club; }).slice(-1)[0] || S[S.length - 1];
    return seasonPage(d, S, E, s);
  }
  function page(d) {
    if (!d) return ''; css(); var P = build(d), t = UI.t || 'season';
    var bar = '<div class="wk-bar">' + [['season', '시즌'], ['club', '클럽'], ['player', '선수'], ['era', '시대']].map(function (x) { return '<button type="button" data-wkt="' + x[0] + '" class="' + (t === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '<button type="button" class="wk-copy" data-wkcopy="1" title="이 문서를 글자로 복사해요 (커뮤니티 연재 글에 붙여 넣기)">📋 연재용 복사</button></div>';
    return '<div class="wk-wrap" id="wk-wrap">' + bar + '<div class="wk-page"><h2>' + esc(P.title) + '</h2><p class="wk-from">야고비 클럽 위키 · 이 세이브에서 야고비가 본 기록으로 자동 작성 · 숫자는 감독 연대기와 같아요</p>' + P.html + '</div></div>';
  }
  function redraw() { var w = document.getElementById('wk-wrap'), d = Y.state && Y.state.data; if (!w || !d) return; var t = document.createElement('div'); t.innerHTML = page(d); w.replaceWith(t.firstChild); }
  function plain(el) {
    var out = [], walk = function (n) { [].forEach.call(n.childNodes, function (c) { if (c.nodeType === 3) return; var tg = c.tagName; if (/^(H2|H4|P|LI|TR)$/.test(tg)) { var tx = c.innerText.replace(/\s+\n/g, '\n').trim(); if (tx) out.push(tg === 'H2' ? '# ' + tx : tg === 'H4' ? '\n## ' + tx : tg === 'LI' ? '- ' + tx : tg === 'TR' ? '| ' + [].map.call(c.children, function (x) { return x.innerText.trim(); }).join(' | ') + ' |' : tx); } else walk(c); }); };
    walk(el); return out.join('\n') + '\n\n(야고비 클럽 위키에서 복사)';
  }
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest || !t.closest('#wk-wrap')) return; var b;
    if ((b = t.closest('[data-wkt]'))) { UI.t = b.getAttribute('data-wkt'); keep(); redraw(); return; }
    if ((b = t.closest('[data-wks]'))) { UI.t = 'season'; UI.s = b.getAttribute('data-wks'); keep(); redraw(); return; }
    if ((b = t.closest('[data-wkera]'))) { UI.t = 'era'; UI.e = b.getAttribute('data-wkera'); keep(); redraw(); return; }
    if ((b = t.closest('[data-wkpl]'))) { UI.t = 'player'; UI.p = b.getAttribute('data-wkpl'); keep(); redraw(); return; }
    if ((b = t.closest('[data-wkref]'))) { try { Y.navGo('matches'); } catch (er) { } return; }
    if ((b = t.closest('[data-wkcopy]'))) { var pg = document.querySelector('#wk-wrap .wk-page'); if (!pg) return; var txt = plain(pg); try { navigator.clipboard.writeText(txt).then(function () { try { Y.toast('📋', '위키 문서를 복사했어요', '커뮤니티 글에 붙여 넣으면 돼요'); } catch (er) { } }); } catch (er) { } }
  });
  Y.mods.wiki = { page: page, _: { seasons: seasons, eras: eras } };
})();
