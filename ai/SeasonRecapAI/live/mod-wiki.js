/* 야고비 6 — 📖 클럽 위키 · 시대 구분 (mod-wiki.js, 재미 3탄 #3, jacob 12-05 "다듬어서 완벽하게")
   기록실 › 트로피룸 › 감독 연대기 [📖 위키로 읽기]: the same seasons as the chronicle (YG.chronSeasons, one source of numbers),
   written as encyclopedia pages — 시즌 · 클럽 · 선수 · 시대. Seasons fall into eras on their own (club, division, a player who
   led the scoring, the first trophy, a fall). Footnotes open the match record. 📋 copies the page as plain text for a forum post.
   wiki-season-v1 (jacob 12-11 "년도 고를수있게 · 정보도 더 많아야 · 양쪽 가로 폭 줄여줘 · 클럽위키 자세하게"): a season picker
   (every season of the career), a season page with the numbers row, league place per round, month by month, the squad's
   numbers, transfers in/out, cup runs, records and awards, every match (folded); a club page with honours, all-time players,
   club records, head-to-head, transfer records and crowds. The page is narrower (max 1180px, centred) and follows the app's
   theme instead of a white sheet. Everything comes from what 야고비 already keeps (match log, chronicle, 레전드관 store,
   영입/방출 stores); the league place per round and the crowd are kept per season by chTick (app.js, wiki-season-v1).
   Loaded only when the wiki is opened; nothing runs during a match; writes nothing but the open tab (localStorage yagobi.wiki). */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.wiki) return;
  var esc = Y.esc;
  function cn(n) { try { return Y.cleanName(n); } catch (e) { return String(n || ''); } }
  function ln(n) { try { return Y.lastName(n); } catch (e) { var p = String(n || '').split(' '); return p[p.length - 1]; } }
  function jo(w, a, b) { try { return Y.jos(w, a, b); } catch (e) { return w + a; } }
  function isFriendly(c) { return /친선|friendl|프리시즌|pre-?season|테스티모니얼|testimonial/i.test(String(c || '')); }
  function isLg(m) { return m.lg === true || m.league === true || (m.lg !== false && m.league !== false && /리그|league|division|championship|premier|챔피언십|프리미어/i.test(String(m.comp || '')) && !/컵|cup|trophy|트로피|shield|플레이오프|play-?off|champions|europa|conference|챔피언스|유로파|컨퍼런스/i.test(String(m.comp || ''))); }
  function sk(s) { try { return Y.seasonSortKey ? Y.seasonSortKey(s) : +String(s).slice(0, 4); } catch (e) { return +String(s).slice(0, 4) || 0; } }
  function dash(s) { var m = /^(\d{4})\D?(\d{2,4})?$/.exec(String(s || '')); return m ? m[1] + (m[2] ? '–' + String(m[2]).slice(-2) : '') : String(s || ''); }
  function mdy(s) { var p = String(s || '').slice(0, 10).split('-'); return p.length === 3 ? p[0] + '년 ' + +p[1] + '월 ' + +p[2] + '일' : String(s || ''); }
  function md(s) { var p = String(s || '').slice(0, 10).split('-'); return p.length === 3 ? +p[1] + '.' + +p[2] : ''; }
  function mlog(d) { try { return (Y.recordMatches(Y.recordsScope ? Y.recordsScope(d) : d) || []).filter(function (m) { return m && m.date && m.opp && m.gf != null && m.ga != null && /^[WDL]$/.test(m.res) && (!d.gameDate || m.date <= d.gameDate) && !isFriendly(m.comp); }); } catch (e) { return []; } }
  function LG() { try { return window.YG_LG ? window.YG_LG() : null; } catch (e) { return null; } }
  function lgs(d) { try { return Y.lgAll ? Y.lgAll(d) || [] : []; } catch (e) { return []; } }
  // the season a date belongs to, in this save's own form ("2026/27" or "2026")
  function seaOf(d, date) { var y = +String(date || '').slice(0, 4), m = +String(date || '').slice(5, 7); if (!y) return ''; if (/^\d{4}$/.test(String(d.season || ''))) return String(y); var s = m >= 7 ? y : y - 1; return s + '/' + String(s + 1).slice(2); }
  function money(t) { try { var H = LG(); return H && H.gnMoney ? H.gnMoney(t) : null; } catch (e) { return null; } }
  var UI = (function () { try { return JSON.parse(localStorage.getItem('yagobi.wiki') || '{}') || {}; } catch (e) { return {}; } })();
  function keep() { try { localStorage.setItem('yagobi.wiki', JSON.stringify(UI)); } catch (e) { } }

  var CSS = [
    '.wk-wrap{max-width:1180px;margin:0 auto}',
    '.wk-bar{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:0 0 8px}.wk-bar button,.wk-sp button{border:1px solid var(--line);background:transparent;color:var(--muted);border-radius:7px;padding:4px 11px;font:inherit;font-size:13px;cursor:pointer}',
    '.wk-bar button.on,.wk-sp button.on{background:rgba(var(--acc-rgb),.16);border-color:rgba(var(--acc-rgb),.55);color:var(--ink);font-weight:700}.wk-bar .wk-copy{margin-left:auto}',
    '.wk-sp{display:flex;gap:5px;align-items:center;flex-wrap:wrap;margin:0 0 10px;padding:7px 10px;border:1px solid var(--line);border-radius:10px;background:var(--soft)}.wk-sp>b{font-size:12.5px;color:var(--muted);margin-right:4px}.wk-sp button{padding:3px 9px;font-size:12.5px;color:var(--ink);font-variant-numeric:tabular-nums}.wk-sp i{font-style:normal;font-size:11.5px;color:var(--faint);margin:0 2px 0 6px}.wk-sp .wk-nav{font-weight:800;padding:3px 8px}.wk-sp .wk-nav:disabled{opacity:.35;cursor:default}',
    '.wk-page{--wka:var(--uic9_14_1, #8db4ff);background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:12px;padding:16px 20px 14px;font-size:14px;line-height:1.55;container:wk/inline-size}',
    'html[data-theme="light"] .wk-page{--wka:var(--uic9_10_1, #2754b0)}',
    '.wk-page a,.wk-page .wk-a{color:var(--wka);cursor:pointer;text-decoration:none;border:0;background:none;padding:0;font:inherit}.wk-page .wk-a:hover{text-decoration:underline}',
    '.wk-page h2{font-family:Georgia,"Batang",serif;font-weight:400;font-size:25px;margin:0;border-bottom:1px solid var(--line);padding-bottom:4px;color:var(--ink)}',
    '.wk-from{font-size:12px;color:var(--faint);margin:3px 0 10px}',
    '.wk-page h4{font-family:Georgia,"Batang",serif;font-weight:400;font-size:17.5px;margin:16px 0 7px;border-bottom:1px solid var(--line);padding-bottom:2px;color:var(--ink)}.wk-page h4 small{font-family:inherit;font-size:12px;color:var(--faint);margin-left:8px}',
    '.wk-page p{margin:0 0 8px}.wk-page sup{font-size:10.5px;white-space:nowrap}',
    '.wk-g{display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:20px;align-items:start}@container wk (max-width:760px){.wk-g{grid-template-columns:1fr}.wk-ib{order:-1}}',
    '.wk-ib{border:1px solid var(--line);background:var(--soft);font-size:12.5px;line-height:1.45;border-radius:8px;overflow:hidden}.wk-ib h5{margin:0;background:rgba(var(--acc-rgb),.14);text-align:center;padding:7px;font-size:13.5px;color:var(--ink)}',
    '.wk-ib table{width:100%;border-collapse:collapse}.wk-ib td{padding:4px 8px;overflow-wrap:anywhere;border-top:1px solid var(--line);vertical-align:top;color:var(--ink)}.wk-ib td:first-child{font-weight:700;width:36%;color:var(--muted)}.wk-ib .wk-a{white-space:normal;text-align:left}',
    '.wk-era{display:flex;height:26px;border-radius:6px;overflow:hidden;font-size:12px;font-weight:700;margin:2px 0 3px}.wk-era>*{display:block;line-height:26px;text-align:center;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 6px;min-width:0;border:0;font:inherit;font-weight:700;cursor:pointer}',
    '.wk-more{display:inline}.wk-more>summary{display:inline;cursor:pointer;color:var(--wka);font-size:12.5px;list-style:none}.wk-more[open]>summary{margin-right:6px}.wk-eral{display:flex;justify-content:space-between;font-size:11.5px;color:var(--faint);margin-bottom:10px}',
    '.wk-t{width:auto;max-width:100%;table-layout:auto;border-collapse:collapse;font-size:12.5px;margin:2px auto 6px}.wk-t th{background:var(--soft);text-align:left;padding:4px 7px;border:1px solid var(--line);color:var(--muted);font-weight:700;white-space:nowrap}.wk-t td{padding:3px 7px;border:1px solid var(--line);color:var(--ink)}.wk-t td.n,.wk-t th.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.wk-t tr.me td{background:rgba(var(--acc-rgb),.08)}',
    '.wk-ref{font-size:12px;color:var(--muted);border-top:1px solid var(--line);padding-top:6px;margin-top:10px}.wk-ref ol{margin:2px 0 0;padding-left:20px}',
    '.wk-pl{display:flex;flex-wrap:wrap;gap:4px 12px;margin:0 0 10px;font-size:13px}.wk-pl .on{font-weight:700;color:var(--ink)}',
    '.wk-empty{color:var(--faint)}',
    // numbers row (Opta / FotMob style tiles)
    '.wk-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:6px;margin:0 0 10px}.wk-kpi>div{border:1px solid var(--line);border-radius:8px;padding:6px 10px;background:var(--soft);min-width:0}.wk-kpi small{display:block;font-size:11.5px;color:var(--muted);white-space:nowrap}.wk-kpi b{display:block;font-size:20px;font-weight:800;line-height:1.2;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wk-kpi em{display:block;font-style:normal;font-size:11.5px;color:var(--faint);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.wk-kpi .wk-of{font-size:13px;font-weight:600;color:var(--faint)}',
    '.wk-sq>div:first-child{overflow:auto}.wk-sq{display:grid;grid-template-columns:minmax(0,1.14fr) minmax(0,1fr);gap:4px 18px;align-items:start}@container wk (max-width:640px){.wk-sq{grid-template-columns:1fr}}.wk-sq .wk-four{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 8px}',
    '.wk-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 18px;align-items:start}@container wk (max-width:640px){.wk-two{grid-template-columns:1fr}}.wk-two>div>h4:first-child{margin-top:12px}',
    '.wk-four{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:0 0 8px}@container wk (max-width:640px){.wk-four{grid-template-columns:repeat(2,minmax(0,1fr))}}.wk-four>div{border-left:3px solid rgba(var(--acc-rgb),.7);padding:2px 8px;min-width:0}.wk-four small{display:block;font-size:11.5px;color:var(--muted)}.wk-four b{display:block;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wk-four em{font-style:normal;font-weight:800;font-size:16px;font-variant-numeric:tabular-nums}',
    '.wk-ch{width:100%;height:auto;display:block}.wk-ch text{font-size:11.5px;fill:var(--muted)}.wk-ch .ax{stroke:var(--line);stroke-width:1}.wk-ch .ln{fill:none;stroke:rgb(var(--acc-rgb));stroke-width:2;stroke-linejoin:round}.wk-ch .zn{fill:rgba(var(--acc-rgb),.08)}.wk-ch .end{fill:rgb(var(--acc-rgb))}.wk-ch .end-t{fill:var(--ink);font-weight:800;font-size:12.5px}',
    '.wk-form{display:flex;gap:2px;margin:4px 0 2px}.wk-form i{flex:1 1 0;max-width:14px;min-width:3px;height:10px;border-radius:2px;background:var(--draw, var(--uin23, #6e7787))}.wk-form i.W{background:var(--win)}.wk-form i.L{background:var(--loss)}',
    '.wk-r{display:inline-block;min-width:18px;text-align:center;border-radius:4px;font-size:11px;font-weight:800;color:#fff;padding:0 4px;background:var(--draw, var(--uin23, #6e7787))}.wk-r.W{background:var(--win)}.wk-r.L{background:var(--loss)}',
    '.wk-cup{display:grid;grid-template-columns:118px minmax(0,1fr);gap:4px 10px;padding:5px 0;border-top:1px solid var(--line);font-size:12.5px;align-items:start}.wk-cup:first-of-type{border-top:0}.wk-cup>b{font-size:13px}.wk-cup>b small{display:block;font-weight:600;color:var(--muted);font-size:11.5px}.wk-cup span{display:inline-flex;gap:4px;align-items:center;margin:0 10px 2px 0;white-space:nowrap}.wk-cup span u{text-decoration:none;color:var(--faint)}',
    '.wk-li{list-style:none;margin:0;padding:0;font-size:12.5px}.wk-li li{display:flex;gap:8px;justify-content:space-between;padding:3px 0;border-top:1px solid var(--line)}.wk-li li:first-child{border-top:0}.wk-li li>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wk-li li>b{text-align:right;font-variant-numeric:tabular-nums}.wk-li small{color:var(--faint)}',
    '.wk-fold>summary{cursor:pointer;color:var(--wka);font-size:12.5px;margin:6px 0}.wk-fold[open]>summary{margin-bottom:4px}',
    '.wk-bar2{display:inline-block;height:7px;border-radius:3px;background:rgba(var(--acc-rgb),.55);vertical-align:middle;margin-right:6px}'
  ].join('');
  function css() { if (document.getElementById('wk-css')) return; var s = document.createElement('style'); s.id = 'wk-css'; s.textContent = CSS; document.head.appendChild(s); }

  // ── one list of seasons (the chronicle's), oldest first, with everything a page needs ──
  function seasons(d) {
    var CS = Y.chronSeasons ? Y.chronSeasons(d) : { seasons: {}, order: [] }, L = mlog(d), out = [];
    CS.order.forEach(function (k) {
      var x = CS.seasons[k], c = x.c || {}, l = x.ln || {}, cs = x.cs || {};
      var now = x.season === d.season && x.club === d.club, st = d.status || {};
      if (now) {
        var t = (d.table || []).find(r => r && r.mine && r.played === st.played && r.won + r.drawn + r.lost === r.played &&
          (st.position == null || st.position === r.pos) && (st.points == null || st.points === r.points));
        c = Object.assign({},c,{played:st.played,pos:st.position,teams:st.size,div:d.division,pts:st.points,
          w:t ? t.won : st.won,dr:t ? t.drawn : st.drawn,l:t ? t.lost : st.lost,
          gf:t ? t.gf : st.goalsFor,ga:t ? t.ga : st.goalsAgainst});
      }
      var pos = now && st.played === 0 ? null : c.pos || l.pos || (cs.position ? parseInt(cs.position, 10) : null), teams = c.teams || l.teams || null;
      var cur = now && !(Y.reviewFinal ? Y.reviewFinal(d) : d.seasonComplete);
      var M = L.filter(function (m) { return m.season === x.season && (m.club === x.club || !m.club && CS.order.filter(k => CS.seasons[k].season === x.season).length === 1); });
      var lgM = M.filter(isLg), w = c.w != null ? c.w : l.won, dr = c.dr != null ? c.dr : l.drawn, lo = c.l != null ? c.l : l.lost;
      if (w == null && lgM.length) { w = lgM.filter(function (m) { return m.res === 'W'; }).length; dr = lgM.filter(function (m) { return m.res === 'D'; }).length; lo = lgM.length - w - dr; }
      var best = M.filter(function (m) { return m.res === 'W'; }).sort(function (a, b) { return (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf; })[0];
      var worst = M.filter(function (m) { return m.res === 'L'; }).sort(function (a, b) { return (b.ga - b.gf) - (a.ga - a.gf) || b.ga - a.ga; })[0];
      if (cur && (c.done || (teams && w != null && (w + (dr || 0) + (lo || 0)) >= 2 * (teams - 1)))) cur = false;   // 리그 일정을 다 치렀으면 '마쳤다'
      var tro = String(cs.trophies || '').split(/,\s*/).filter(Boolean);
      var hl = ['📘', '', 'plain']; try { hl = Y.chHeadline ? Y.chHeadline({ pos: pos, teams: teams, done: !cur, played: c.played != null ? c.played : l.played }, cs) : hl; } catch (e) { }
      var pr = c.pr || null; if (x.season === d.season && x.club === d.club && d.chart && d.chart.rounds && d.chart.rounds.length && (!pr || d.chart.rounds.length >= pr.length) && d.chart.rounds.length <= (+((d.status || {}).played) || 0) + 1) pr = d.chart.rounds.map(function (r) { return r && r.pos > 0 ? r.pos : 0; });
      var cr = c.cr || (x.season === d.season && x.club === d.club && d.crowd && d.crowd.average ? { a: d.crowd.average, b: d.crowd.best, bo: d.crowd.bestOpp, bd: d.crowd.bestDate } : null);
      out.push({ s: x.season, club: x.club || d.club, div: now && d.division || cs.division || c.div || l.division || '', pos: pos, teams: teams, played:c.played ?? l.played, w: w, dr: dr, l: lo, pts: c.pts != null ? c.pts : l.points, gf: c.gf != null ? c.gf : l.gf, ga: c.ga != null ? c.ga : l.ga,
        top: c.top || null, mvp: c.mvp || (cs.mvp ? { n: cn(cs.mvp) } : null), buy: c.buy || null, cups: c.cups || [], obj: c.obj || '', aw: c.aw || [], outcome: cs.outcome || '', tro: tro, pre: !!x.pre, cur: cur, best: best, worst: worst, n: M.length, M: M, hl: hl, pr: pr && pr.filter(function (v) { return v > 0; }).length >= 2 ? pr : null, cr: cr });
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
      var name = starN >= 2 ? ln(star) + ' 시대' : tro >= 2 ? '황금기' : tro === 1 ? '첫 트로피의 시대' : low * 2 >= n && n >= 2 || down ? '암흑기' : up ? '도약기' : n >= 2 && L[0].div ? L[0].div + ' 정착기' : (L[0].div || L[0].club) + ' 시절';
      var same = E.slice(0, i).filter(function (x) { return x.baseName === name; }).length; e.baseName = name; if (same) name += ' ' + (same + 1) + '기';
      e.name = name; e.club = L[0].club; e.from = L[0].s; e.to = L[n - 1].s; e.open = !!L[n - 1].cur || i === E.length - 1 && !L[n - 1].pre && L[n - 1].s === L[n - 1].s && !!L[n - 1].cur;
      e.star = star || ''; e.tro = tro; e.c = ERA_C[i % ERA_C.length]; e.id = i;
      e.why = (starN >= 2 ? '득점 1위 ' + ln(star) + ' (' + starN + '시즌)' : tro ? '트로피 ' + tro + '개' : down ? '강등' : up ? '승격' : '같은 리그 ' + n + '시즌');
    });
    return E;
  }
  function eraOf(E, s) { return E.filter(function (e) { return e.list.some(function (x) { return x.s === s.s && x.club === s.club; }); })[0]; }
  function yr(s) { return String(s || '').slice(0, 4); }
  function endY(s) { var m = /^(\d{4})\D(\d{2,4})$/.exec(String(s || '')); return m ? String(m[2]).slice(-2) : String(s || ''); }
  function eraSpan(e) { return e.open ? yr(e.from) + '– (진행 중)' : e.from === e.to ? dash(e.from) : yr(e.from) + '–' + endY(e.to); }
  function band(E, club) {
    var L = club ? E.filter(function (e) { return e.club === club; }) : E, n = L.reduce(function (a, e) { return a + e.list.length; }, 0); if (!L.length) return '';
    return '<div class="wk-era">' + L.map(function (e) { return '<button type="button" data-wkera="' + e.id + '" style="flex:' + e.list.length + ' 1 0;background:' + e.c + '" title="' + esc(e.name + ' · ' + e.why) + '">' + esc(e.name + ' ' + eraSpan(e)) + '</button>'; }).join('') + '</div>'
      + (n < 2 ? '<div class="wk-eral"></div>' : '<div class="wk-eral"><span>' + esc(dash(L[0].from)) + '</span><span>' + (n > 1 ? n + '시즌' : '1시즌') + '</span><span>' + esc(L[L.length - 1].open ? '지금' : dash(L[L.length - 1].to)) + '</span></div>');
  }
  // the info box sits beside the top of the page only; everything below uses the full width (Fable 12-11: no empty column)
  function split(body, box) { var i = body.indexOf('<!--wk-split-->'), top = i < 0 ? body : body.slice(0, i), rest = i < 0 ? '' : body.slice(i + 15); return '<div class="wk-g"><div>' + top + '</div>' + box + '</div>' + rest; }
  function rec(s) { return s.w != null ? s.w + '승 ' + (s.dr || 0) + '무 ' + (s.l || 0) + '패' : ''; }
  function fn(refs, m, label) { refs.push({ m: m, t: label }); return '<sup>[<button type="button" class="wk-a" data-wkref="' + esc(m.date) + '">' + refs.length + '</button>]</sup>'; }
  function refList(refs) { return refs.length ? '<div class="wk-ref">각주<ol>' + refs.map(function (r) { return '<li>' + esc(r.t) + ' ' + r.m.gf + '-' + r.m.ga + ' vs ' + esc(r.m.opp) + ' (' + esc(mdy(r.m.date)) + ') · <button type="button" class="wk-a" data-wkref="' + esc(r.m.date) + '">경기 기록</button></li>'; }).join('') + '</ol></div>' : ''; }
  function ib(title, rows) { return '<div class="wk-ib"><h5>' + esc(title) + '</h5><table>' + rows.filter(function (r) { return r && r[1]; }).map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + r[1] + '</td></tr>'; }).join('') + '</table></div>'; }
  function pl(n) { return n ? '<button type="button" class="wk-a" data-wkpl="' + esc(cn(n)) + '">' + esc(cn(n)) + '</button>' : ''; }
  function sl(s, label) { return '<button type="button" class="wk-a" data-wks="' + esc(s.s + '|' + s.club) + '">' + esc(label || dash(s.s)) + '</button>'; }
  function kpi(rows) { return '<div class="wk-kpi">' + rows.filter(function (r) { return r && r[1] !== '' && r[1] != null; }).map(function (r) { return '<div><small>' + esc(r[0]) + '</small><b>' + r[1] + '</b>' + (r[2] ? '<em>' + r[2] + '</em>' : '') + '</div>'; }).join('') + '</div>'; }
  function rb(r) { return '<span class="wk-r ' + esc(r) + '">' + ({ W: '승', D: '무', L: '패' }[r] || '') + '</span>'; }
  function score(m) { return m.gf + '-' + m.ga + (m.pen ? ' (승부차기 ' + (m.pen === 'W' ? '승' : '패') + ')' : ''); }
  function wdl(L) { var w = 0, dr = 0, l = 0, gf = 0, ga = 0, cs = 0; L.forEach(function (m) { if (m.res === 'W') w++; else if (m.res === 'D') dr++; else l++; gf += +m.gf || 0; ga += +m.ga || 0; if (!(+m.ga)) cs++; }); return { p: L.length, w: w, d: dr, l: l, gf: gf, ga: ga, cs: cs, pts: w * 3 + dr }; }
  function runs(L) { var bw = 0, bu = 0, w = 0, u = 0; L.forEach(function (m) { w = m.res === 'W' ? w + 1 : 0; u = m.res !== 'L' ? u + 1 : 0; if (w > bw) bw = w; if (u > bu) bu = u; }); return { w: bw, u: bu }; }
  function sgn(n) { return (n > 0 ? '+' : '') + n; }

  // league place per round (FM's chart, kept per season) — or, when it was not kept, the points as they built up
  function placeChart(s) {
    var W = 460, H = 132, l = 26, r = 30, t = 10, b = 18, iw = W - l - r, ih = H - t - b;
    if (s.pr && s.pr.length >= 2) {
      var P = s.pr, PV = P.filter(function (v) { return v > 0; }), N = Math.max(P.length, 2), T0 = s.teams || Math.max.apply(null, PV.concat([20])), T = Math.min(T0, Math.max(8, Math.max.apply(null, PV) + 3)), x = function (i) { return l + iw * i / (N - 1); }, y = function (p) { return t + ih * (p - 1) / Math.max(1, T - 1); };
      var zone = Math.max(1, Math.round(T0 / 8));
      var pts = P.map(function (p, i) { return p > 0 ? x(i).toFixed(1) + ',' + y(p).toFixed(1) : ''; }).filter(Boolean).join(' '), li = P.length - 1; while (li > 0 && !(P[li] > 0)) li--; var lp = P[li];
      return '<svg class="wk-ch" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="라운드별 리그 순위"><rect class="zn" x="' + l + '" y="' + t + '" width="' + iw + '" height="' + (y(zone + 0.5) - t).toFixed(1) + '"/>'
        + [1, Math.round(T / 2), T].map(function (p) { return '<line class="ax" x1="' + l + '" x2="' + (W - r) + '" y1="' + y(p).toFixed(1) + '" y2="' + y(p).toFixed(1) + '"/><text x="' + (l - 4) + '" y="' + (y(p) + 3).toFixed(1) + '" text-anchor="end">' + p + '</text>'; }).join('')
        + '<polyline class="ln" points="' + pts + '"/><circle class="end" cx="' + x(li).toFixed(1) + '" cy="' + y(lp).toFixed(1) + '" r="3.5"/><text class="end-t" x="' + (x(li) + 6).toFixed(1) + '" y="' + (y(lp) + 4).toFixed(1) + '">' + lp + '위</text>'
        + '<text x="' + l + '" y="' + (H - 4) + '">1R</text><text x="' + (W - r) + '" y="' + (H - 4) + '" text-anchor="end">' + P.length + 'R</text></svg>';
    }
    var L = s.M.filter(isLg); if (L.length < 2) return '';
    var acc = 0, C = L.map(function (m) { acc += m.res === 'W' ? 3 : m.res === 'D' ? 1 : 0; return acc; }), mx = Math.max(3, acc), N2 = C.length;
    var x2 = function (i) { return l + iw * i / (N2 - 1); }, y2 = function (v) { return t + ih * (1 - v / mx); };
    return '<svg class="wk-ch" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="쌓인 승점"><line class="ax" x1="' + l + '" x2="' + (W - r) + '" y1="' + y2(0) + '" y2="' + y2(0) + '"/><text x="' + (l - 4) + '" y="' + (y2(0) + 3) + '" text-anchor="end">0</text><text x="' + (l - 4) + '" y="' + (y2(mx) + 3) + '" text-anchor="end">' + mx + '</text>'
      + '<polyline class="ln" points="' + C.map(function (v, i) { return x2(i).toFixed(1) + ',' + y2(v).toFixed(1); }).join(' ') + '"/><circle class="end" cx="' + x2(N2 - 1).toFixed(1) + '" cy="' + y2(acc).toFixed(1) + '" r="3.5"/><text class="end-t" x="' + (x2(N2 - 1) - 4).toFixed(1) + '" y="' + (y2(acc) - 6).toFixed(1) + '" text-anchor="end">승점 ' + acc + '</text>'
      + '<text x="' + l + '" y="' + (H - 4) + '">1경기</text><text x="' + (W - r) + '" y="' + (H - 4) + '" text-anchor="end">' + N2 + '경기</text></svg>';
  }
  function placeFacts(s, lo) {
    var R = [];
    if (s.pr) { var P = s.pr, PV = P.filter(function (v) { return v > 0; }), hi = Math.min.apply(null, PV), low = Math.max.apply(null, PV), top = P.filter(function (p) { return p === 1; }).length;
      R.push(['최고 순위', hi + '위 <small>' + (P.indexOf(hi) + 1) + 'R</small>']); R.push(['최저 순위', low + '위 <small>' + (P.indexOf(low) + 1) + 'R</small>']); if (top) R.push(['1위로 보낸 라운드', top + 'R / ' + P.length + 'R']); }
    return R.length ? '<ul class="wk-li" style="margin-top:6px">' + R.map(function (r) { return '<li><span>' + r[0] + '</span><b>' + r[1] + '</b></li>'; }).join('') + '</ul>' : '';
  }
  function formStrip(L) { return L.length ? '<div class="wk-form" title="리그 경기 결과 순서대로">' + L.map(function (m) { return '<i class="' + esc(m.res) + '" title="' + esc(md(m.date) + ' ' + (m.home ? '' : '@') + m.opp + ' ' + m.gf + '-' + m.ga) + '"></i>'; }).join('') + '</div>' : ''; }
  function months(s) {
    var by = {}, order = []; s.M.forEach(function (m) { var k = String(m.date).slice(0, 7); if (!by[k]) { by[k] = []; order.push(k); } by[k].push(m); });
    if (!order.length) return '';
    return '<table class="wk-t"><tr><th>월</th><th class="n">경기</th><th class="n">승-무-패</th><th class="n">득실</th><th class="n">리그 승점</th><th>흐름</th></tr>' + order.map(function (k) {
      var L = by[k], o = wdl(L), lp = wdl(L.filter(isLg));
      return '<tr><td>' + +k.slice(5, 7) + '월</td><td class="n">' + o.p + '</td><td class="n">' + o.w + '-' + o.d + '-' + o.l + '</td><td class="n">' + o.gf + ':' + o.ga + '</td><td class="n">' + (lp.p ? lp.pts + '<small class="wk-empty"> /' + lp.p * 3 + '</small>' : '–') + '</td><td><span class="wk-form" style="margin:0">' + L.map(function (m) { return '<i class="' + esc(m.res) + '"></i>'; }).join('') + '</span></td></tr>';
    }).join('') + '</table>';
  }
  // this season's numbers of every player 야고비 kept (레전드관 store + the game's player history)
  function squadOf(d, s, ALL) {
    return ALL.map(function (p) { var v = p.rows && p.rows[s.s]; return v && v[0] > 0 ? { n: p.n, pos: p.pos, a: v[0], g: v[1] || 0, x: v[2] || 0, points:v[1]!=null&&v[2]!=null?Number(v[1])+Number(v[2]):null, r: v[3] || null, cur: p.cur } : null; }).filter(Boolean);
  }
  function squadBlock(d, s, ALL) {
    var Q = squadOf(d, s, ALL); if (!Q.length) return '';
    var by = function (f, k) { return Q.filter(f || function () { return true; }).sort(function (a, b) { return (b[k] || 0) - (a[k] || 0) || b.a - a.a; })[0]; };
    var g = by(function (q) { return q.g > 0; }, 'g'), x = by(function (q) { return q.x > 0; }, 'x'), a = by(null, 'a'), mx = Math.max.apply(null, Q.map(function (q) { return q.a; })), r = by(function (q) { return q.r && q.a >= Math.max(5, mx * 0.3); }, 'r');
    var lead = '<div class="wk-four">' + [['득점', g, g && g.g + '골'], ['도움', x, x && x.x + '도움'], ['출전', a, a && a.a + '경기'], ['평점', r, r && (+r.r).toFixed(2)]].map(function (z) { return '<div><small>' + z[0] + ' 1위</small><b>' + (z[1] ? pl(z[1].n) : '–') + '</b><em>' + (z[2] || '') + '</em></div>'; }).join('') + '</div>';
    var rows = Q.sort(function (p, q) { return q.a - p.a || q.g - p.g; }), row = function (q) { return '<tr><td>' + pl(q.n) + (q.cur ? '' : ' <small class="wk-empty">떠남</small>') + '</td><td>' + esc(q.pos || '') + '</td><td class="n">' + q.a + '</td><td class="n">' + q.g + '</td><td class="n">' + q.x + '</td><td class="n">' + (Number.isFinite(q.points)?q.points:'–') + '</td><td class="n">' + (Number.isFinite(q.points)&&q.a>0?(q.points/q.a).toFixed(2):'–') + '</td><td class="n">' + (q.r ? (+q.r).toFixed(2) : '') + '</td></tr>'; };
    var head = '<tr><th>선수</th><th>포지션</th><th class="n">경기</th><th class="n">골</th><th class="n">도움</th><th class="n">골+도움</th><th class="n" title="골과 도움의 합계 ÷ 출전 경기">경기당</th><th class="n">평점</th></tr>';
    var gs = Q.filter(function (q) { return q.g > 0; }).sort(function (p, q) { return q.g - p.g || q.x - p.x; }).slice(0, 6);
    var side = lead + (gs.length ? '<h4 style="margin-top:4px">득점 순위</h4><ul class="wk-li">' + gs.map(function (q, i) { return '<li><span>' + (i + 1) + '. ' + pl(q.n) + '</span><b>' + q.g + '골 <small>' + q.x + '도움</small></b></li>'; }).join('') + '</ul>' : '');
    return '<div class="wk-sq"><div><table class="wk-t">' + head + rows.slice(0, 12).map(row).join('') + '</table>' + (rows.length > 12 ? '<details class="wk-fold"><summary>나머지 ' + (rows.length - 12) + '명 보기</summary><table class="wk-t">' + head + rows.slice(12).map(row).join('') + '</table></details>' : '') + '</div><div>' + side + '</div></div>';
  }
  function moves(d) {
    var H = LG(), IN = [], OUT = [];
    try { (H && H.byList ? H.byList(d) : []).forEach(function (x) { var b = x.b; if (b && b.n) IN.push({ n: cn(b.n), s: b.s || seaOf(d, b.date), date: b.date || '', o: b.from || '', fee: b.loan ? '임대' : b.free ? '자유 이적' : b.fee || '', amt: b.loan || b.free ? 0 : money(b.fee) || 0 }); }); } catch (e) { }
    try { (H && H.gnList ? H.gnList(d) : []).forEach(function (x) { var e = x.e; if (!e || !e.n) return; OUT.push({ n: cn(e.n), s: e.s || seaOf(d, e.date), date: e.date || '', o: e.to || (e.now && e.now.c) || '', fee: e.loan ? '임대' : e.free ? '자유 계약' : e.fee || '', amt: e.loan || e.free ? 0 : money(e.fee) || 0 }); }); } catch (e) { }
    return { IN: IN, OUT: OUT };
  }
  function moveList(L, dir) {
    if (!L.length) return '<p class="wk-empty">' + (dir === 'in' ? '야고비가 본 영입이 없어요.' : '야고비가 본 방출이 없어요.') + '</p>';
    return '<ul class="wk-li">' + L.sort(function (a, b) { return b.amt - a.amt || String(a.date).localeCompare(String(b.date)); }).slice(0, 10).map(function (m) { return '<li><span>' + pl(m.n) + (m.o ? ' <small>' + (dir === 'in' ? '← ' : '→ ') + esc(m.o) + '</small>' : '') + '</span><b>' + esc(m.fee || '') + '</b></li>'; }).join('') + '</ul>' + (L.length > 10 ? '<p class="wk-empty" style="font-size:12px">그 밖에 ' + (L.length - 10) + '명</p>' : '');
  }
  function cupBlock(d, s) {
    var by = Object.create(null), order = []; s.M.filter(function (m) { return !isLg(m); }).forEach(function (m) { if (!by[m.comp]) { by[m.comp] = []; order.push(m.comp); } by[m.comp].push(m); });
    (s.cups || []).forEach(function (c) { if (c && c.n && !by[c.n]) { by[c.n] = []; order.push(c.n); } });
    if (!order.length) return '';
    return order.map(function (k) {
      var L = by[k], c = (s.cups || []).filter(function (x) { return x && x.n === k; })[0], last = L[L.length - 1];
      var won = c ? c.s === 'winner' || c.s === 'won' : false, fin = last && /결승|final/i.test(last.st || '') && !/준결승|semi|quarter|8강|16강/i.test(last.st || '');
      var lostLast = last && (last.pen ? last.pen === 'L' : last.res === 'L');
      var fate = won || s.tro.indexOf(k) >= 0 ? '🏆 우승' : c && c.s === 'alive' ? '진행 중' : c && c.s === 'out' ? (fin ? '준우승' : (last && last.st ? esc(last.st) + ' ' : '') + '탈락') : !c && lostLast ? (fin ? '준우승' : (last.st ? esc(last.st) + ' ' : '') + '탈락') : s.cur ? '진행 중' : '';
      return '<div class="wk-cup"><b>' + esc(k) + '<small>' + fate + '</small></b><div>' + (L.length ? L.map(function (m) { return '<span>' + (m.st ? '<u>' + esc(m.st) + '</u>' : '') + rb(m.pen === 'W' ? 'W' : m.pen === 'L' ? 'L' : m.res) + (m.home ? '' : '@') + esc(m.opp) + ' ' + score(m) + '</span>'; }).join('') : '<span class="wk-empty">야고비가 본 경기 없음</span>') + '</div></div>';
    }).join('');
  }
  function awardsOf(d, s) {
    var A = [];
    var seen = {}; (s.aw || []).forEach(function (a) { seen[a] = 1; A.push(['감독상', esc(a)]); });
    (d.awards || []).forEach(function (a) { if (!a || !a.name || seaOf(d, a.date) !== s.s || s.club !== d.club && !s.cur) return; var t = a.name + (a.detail ? ' · ' + a.detail : ''); if (seen[t]) return; seen[t] = 1; A.push([a.name, (/감독/.test(a.name) ? '감독' : pl(a.winner)) + (a.detail ? ' <small>' + esc(a.detail) + '</small>' : '')]); });
    return A;
  }

  // ── 시즌 문서 ──
  function seasonPage(d, S, E, s, ALL, MV) {
    var refs = [], era = eraOf(E, s), i = S.indexOf(s), prev = S[i - 1], next = S[i + 1], P = [];
    var pos = s.pos ? s.pos + '위' : '', when = s.cur ? (!pos ? '' : '현재 ' + pos + (s.w != null ? '(' + rec(s) + (s.pts != null ? ', 승점 ' + s.pts : '') + ')' : '') + '를 달리고 있다') : pos ? pos + (s.w != null ? '(' + rec(s) + (s.pts != null ? ', 승점 ' + s.pts : '') + ')' : '') + '로 마쳤다' : '';
    P.push('<b>' + esc(dash(s.s)) + ' 시즌</b>은 ' + esc(s.club) + '의 ' + (s.div ? esc(s.div) + ' ' : '') + '시즌' + (era ? '으로, <button type="button" class="wk-a" data-wkera="' + era.id + '">' + esc(era.name) + '</button>의 ' + (era.list.indexOf(s) ? (era.list.indexOf(s) + 1) + '번째' : '첫') + ' 시즌이다.' : '이다.') + (when ? ' ' + esc(when) + '.' : '') + (s.outcome ? ' 결과는 ' + esc(s.outcome) + '.' : '') + (s.tro.length ? ' 이 시즌 ' + s.tro.map(esc).join(', ') + jo(s.tro[s.tro.length - 1], '을', '를').slice(-1) + ' 들어 올렸다.' : ''));
    var Q = [];
    if (s.top && s.top.g) Q.push(pl(s.top.n) + jo(cn(s.top.n), '이', '가').slice(-1) + ' ' + s.top.g + '골로 팀 득점 1위에 올랐다.');
    if (s.mvp && s.mvp.n) Q.push(pl(s.mvp.n) + jo(cn(s.mvp.n), '은', '는').slice(-1) + ' 시즌 MVP로 뽑혔다' + (s.mvp.x ? ' (' + esc(s.mvp.x) + ')' : '') + '.');
    if (s.best) Q.push((s.best.home ? '홈' : '원정') + ' ' + esc(s.best.opp) + '전 ' + s.best.gf + '-' + s.best.ga + jo(s.best.gf + '-' + s.best.ga, '이', '가').slice(-1) + ' 최고의 승리였고' + fn(refs, s.best, '최고의 승리') + (s.worst ? ', ' + (s.worst.home ? '홈' : '원정') + ' ' + esc(s.worst.opp) + '전 ' + s.worst.gf + '-' + s.worst.ga + jo(s.worst.gf + '-' + s.worst.ga, '이', '가').slice(-1) + ' 가장 아픈 패배였다' + fn(refs, s.worst, '가장 큰 패배') + '.' : '.'));
    if (s.buy && s.buy.n) Q.push('최고의 영입은 ' + pl(s.buy.n) + (s.buy.fee ? ' (' + esc(s.buy.fee) + ')' : '') + '였다.');
    var L = s.M.filter(isLg), lo = wdl(L), all = wdl(s.M), home = wdl(L.filter(function (m) { return m.home; })), away = wdl(L.filter(function (m) { return !m.home; })), rn = runs(s.M);
    var gp = s.w != null ? s.w + (s.dr || 0) + (s.l || 0) : lo.p, gd = s.gf != null ? s.gf - s.ga : lo.gf - lo.ga;
    var numbers = kpi([['리그 순위', pos ? pos + (s.teams ? '<span class="wk-of"> /' + s.teams + '</span>' : '') : '–', esc(s.cur ? '진행 중 · ' + gp + '경기' : s.outcome || (s.div || ''))],
      ['승점', s.pts != null ? s.pts : lo.p ? lo.pts : '–', gp ? '경기당 ' + ((s.pts != null ? s.pts : lo.pts) / gp).toFixed(2) : ''], ['전적', s.w != null ? s.w + '-' + (s.dr || 0) + '-' + (s.l || 0) : '–', '승-무-패 · 리그'],
      ['득실', s.gf != null ? s.gf + ':' + s.ga : lo.p ? lo.gf + ':' + lo.ga : '–', s.gf != null || lo.p ? '득실차 ' + sgn(gd) : ''], ['트로피', s.tro.length ? s.tro.length + '개' : '–', esc(s.tro.join(', ') || (s.cur ? '아직 시즌 중' : '없음'))]]);
    var chart = placeChart(s), mon = months(s), squad = squadBlock(d, s, ALL), cups = cupBlock(d, s);
    var IN = MV.IN.filter(function (m) { return m.s === s.s; }), OUT = MV.OUT.filter(function (m) { return m.s === s.s; }), here = s.club === d.club;
    var A = awardsOf(d, s);
    var recs = [['최다 연승', rn.w ? rn.w + '경기' : ''], ['최다 무패', rn.u ? rn.u + '경기' : ''], ['무실점 (모든 대회)', all.p ? all.cs + '경기' : ''], ['홈 (리그)', home.p ? home.w + '승 ' + home.d + '무 ' + home.l + '패 · ' + home.gf + ':' + home.ga : ''], ['원정 (리그)', away.p ? away.w + '승 ' + away.d + '무 ' + away.l + '패 · ' + away.gf + ':' + away.ga : ''], ['경기당 득점', all.p ? (all.gf / all.p).toFixed(2) + '골' : ''], ['평균 관중', s.cr && s.cr.a ? Number(s.cr.a).toLocaleString('ko-KR') + '명' : ''], ['최다 관중', s.cr && s.cr.b ? Number(s.cr.b).toLocaleString('ko-KR') + '명' + (s.cr.bo ? ' <small>vs ' + esc(s.cr.bo) + '</small>' : '') : '']].filter(function (r) { return r[1]; });
    var body = numbers + '<p>' + P.join(' ') + (Q.length ? ' ' + Q.join(' ') : '') + '</p>'
      + (chart || mon ? '<div class="wk-two">' + (chart ? '<div><h4>' + (s.pr ? '라운드별 순위' : '쌓인 승점') + '<small>리그</small></h4>' + chart + formStrip(L) + placeFacts(s, lo) + '</div>' : '') + (mon ? '<div><h4>월별 성적<small>모든 대회</small></h4>' + mon + '</div>' : '') + '</div>' : '')
      + '<!--wk-split-->' + (squad ? '<h4>선수 기록<small>모든 대회 · 야고비가 모은 시즌 기록</small></h4>' + squad : '')
      + (here || IN.length || OUT.length ? '<div class="wk-two"><div><h4>영입<small>' + IN.length + '명</small></h4>' + moveList(IN, 'in') + '</div><div><h4>방출<small>' + OUT.length + '명</small></h4>' + moveList(OUT, 'out') + '</div></div>' : '')
      + '<div class="wk-two"><div>' + (cups ? '<h4>컵 대회</h4>' + cups : '') + '</div><div>' + (recs.length || A.length ? '<h4>기록 · 수상</h4><ul class="wk-li">' + recs.concat(A).map(function (r) { return '<li><span>' + esc(r[0]) + '</span><b>' + r[1] + '</b></li>'; }).join('') + '</ul>' : '') + '</div></div>'
      + (s.M.length ? '<details class="wk-fold"><summary>모든 경기 ' + s.M.length + '개 보기</summary><table class="wk-t"><tr><th>날짜</th><th>대회</th><th>상대</th><th class="n">결과</th></tr>' + s.M.map(function (m) { return '<tr><td>' + esc(md(m.date)) + '</td><td>' + esc(m.comp || '') + (m.st ? ' <small class="wk-empty">' + esc(m.st) + '</small>' : '') + '</td><td>' + (m.home ? '' : '@ ') + esc(m.opp) + '</td><td class="n">' + rb(m.res) + ' ' + score(m) + '</td></tr>'; }).join('') + '</table></details>' : '')
      + (s.pre ? '<p class="wk-empty">📼 야고비를 쓰기 전 시즌이라 FM 경력 기록(순위·트로피)만 있어요.</p>' : !s.n ? '<p class="wk-empty">야고비가 이 시즌 경기를 아직 못 봤어요.</p>' : '') + refList(refs);
    var box = ib(dash(s.s) + ' 시즌', [['구단', esc(s.club)], ['리그', esc(s.div)], ['감독 목표', esc(s.obj)], ['결과', esc(s.outcome || (s.cur ? '진행 중' : ''))], ['트로피', s.tro.map(esc).join('<br>')], ['MVP', s.mvp ? pl(s.mvp.n) + (s.mvp.x ? ' <small>' + esc(s.mvp.x) + '</small>' : '') : ''], ['최고 영입', s.buy && s.buy.n ? pl(s.buy.n) + (s.buy.fee ? ' <small>' + esc(s.buy.fee) + '</small>' : '') : ''], ['한 줄', esc((s.hl && s.hl[1]) || '')], ['시대', era ? '<button type="button" class="wk-a" data-wkera="' + era.id + '">' + esc(era.name) + '</button>' : ''], ['이전 · 다음', (prev ? sl(prev) : '—') + ' · ' + (next ? sl(next) : '—')]]);
    return { title: dash(s.s) + ' ' + s.club + ' 시즌', html: band(E, s.club) + split(body, box) };
  }
  // ── 클럽 문서 ──
  function clubPage(d, S, E, ALL, MV) {
    var club = d.club, C = S.filter(function (s) { return s.club === club; }), Lg = ALL;
    var W = 0, D = 0, Lo = 0, GF = 0, GA = 0; C.forEach(function (s) { W += s.w || 0; D += s.dr || 0; Lo += s.l || 0; GF += s.gf || 0; GA += s.ga || 0; });
    var tro = [], hon = {}, honO = []; C.forEach(function (s) { s.tro.forEach(function (t) { tro.push(t + ' (' + dash(s.s) + ')'); if (!hon[t]) { hon[t] = []; honO.push(t); } hon[t].push(s); }); });
    var bestS = C.filter(function (s) { return s.pos; }).sort(function (a, b) { return a.pos - b.pos || sk(a.s) - sk(b.s); })[0];
    var top = function (k, f, n) { return Lg.filter(f || function (p) { return p[k] > 0; }).sort(function (a, b) { return (b[k] || 0) - (a[k] || 0); }).slice(0, n || 6); };
    var byA = top('apps'), byG = top('goals'), byX = top('assists'), minA = Lg.some(function (p) { return p.apps >= 30; }) ? 30 : 10, byR = top('rating', function (p) { return p.rating && p.apps >= minA; });
    var CE = E.filter(function (e) { return e.club === club; }), M = mlog(d).filter(function (m) { return !m.club || m.club === club; }), all = wdl(M), rn = runs(M);
    var bigW = M.filter(function (m) { return m.res === 'W'; }).sort(function (a, b) { return (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf; })[0], bigL = M.filter(function (m) { return m.res === 'L'; }).sort(function (a, b) { return (b.ga - b.gf) - (a.ga - a.gf) || b.ga - a.ga; })[0];
    var refs = [];
    var p1 = '<b>' + esc(club) + '</b>' + (C.length ? jo(club, '은', '는').slice(-1) + ' 이 세이브에서 ' + esc(dash(C[0].s)) + ' 시즌부터 ' + C.length + '시즌을 치른 구단이다. ' + (C[C.length - 1].div ? '지금은 ' + esc(C[C.length - 1].div) + '에서 뛴다. ' : '') : '. ') + (tro.length ? '트로피 ' + tro.length + '개를 들었다.' : '아직 트로피는 없다.') + (all.p ? ' 야고비가 본 공식 경기는 ' + all.p + '경기로 ' + all.w + '승 ' + all.d + '무 ' + all.l + '패다.' : '');
    var hist = CE.map(function (e) { return '<b><button type="button" class="wk-a" data-wkera="' + e.id + '">' + esc(e.name) + '</button></b> (' + esc(dash(e.from)) + (e.list.length > 1 ? '~' + esc(dash(e.to)) : '') + '): ' + esc(e.why) + '.'; }).join(' ');
    var T = Math.max.apply(null, C.map(function (s) { return s.teams || 0; }).concat([20]));
    var tbl = '<table class="wk-t"><tr><th>시즌</th><th>리그</th><th>순위</th><th class="n">승-무-패</th><th class="n">득실</th><th class="n">승점</th><th>득점 1위</th><th>트로피</th></tr>' + C.slice().reverse().map(function (s) { return '<tr' + (s.cur ? ' class="me"' : '') + '><td>' + sl(s) + '</td><td>' + esc(s.div) + '</td><td class="n" style="text-align:left">' + (s.pos ? '<i class="wk-bar2" style="width:' + Math.max(4, Math.round(46 * (1 - (s.pos - 1) / Math.max(1, (s.teams || T) - 1)))) + 'px"></i>' + s.pos + '위' : '') + (s.cur ? ' <small class="wk-empty">진행 중</small>' : '') + '</td><td class="n">' + esc(s.w != null ? s.w + '-' + (s.dr || 0) + '-' + (s.l || 0) : '') + '</td><td class="n">' + (s.gf != null ? s.gf + ':' + s.ga : '') + '</td><td class="n">' + (s.pts != null ? s.pts : '') + '</td><td>' + (s.top && s.top.g ? pl(s.top.n) + ' ' + s.top.g : '') + '</td><td>' + s.tro.map(esc).join(', ') + '</td></tr>'; }).join('') + '</table>';
    var mini = function (title, L, val) { return '<div><h4>' + title + '</h4>' + (L.length ? '<ol class="wk-li" style="padding:0">' + L.map(function (p, i) { return '<li><span>' + (i + 1) + '. ' + pl(p.n) + (p.cur ? '' : ' <small>떠남</small>') + '</span><b>' + val(p) + '</b></li>'; }).join('') + '</ol>' : '<p class="wk-empty">기록이 쌓이면 보여요.</p>') + '</div>'; };
    var recs = [], seaMax = function (f, k, lab, low) { var L = C.filter(function (s) { return s[k] != null && !s.cur; }).sort(function (a, b) { return low ? a[k] - b[k] : b[k] - a[k]; }); if (L.length) recs.push([lab, f(L[0]) + ' <small>' + sl(L[0]) + '</small>']); };
    seaMax(function (s) { return s.pts + '점'; }, 'pts', '한 시즌 최다 승점'); seaMax(function (s) { return s.gf + '골'; }, 'gf', '한 시즌 최다 득점'); seaMax(function (s) { return s.ga + '골'; }, 'ga', '한 시즌 최소 실점', true);
    if (bigW) recs.push(['최고의 승리', (bigW.home ? '' : '@') + esc(bigW.opp) + ' ' + score(bigW) + fn(refs, bigW, '최고의 승리')]);
    if (bigL) recs.push(['가장 큰 패배', (bigL.home ? '' : '@') + esc(bigL.opp) + ' ' + score(bigL) + fn(refs, bigL, '가장 큰 패배')]);
    if (rn.w) recs.push(['최다 연승', rn.w + '경기']); if (rn.u) recs.push(['최다 무패', rn.u + '경기']);
    var crB = C.filter(function (s) { return s.cr && s.cr.b; }).sort(function (a, b) { return b.cr.b - a.cr.b; })[0], crA = C.filter(function (s) { return s.cr && s.cr.a; });
    if (crB) recs.push(['최다 관중', Number(crB.cr.b).toLocaleString('ko-KR') + '명' + (crB.cr.bo ? ' <small>vs ' + esc(crB.cr.bo) + ' · ' + esc(dash(crB.s)) + '</small>' : '')]);
    if (crA.length) recs.push(['평균 관중', crA.map(function (s) { return esc(dash(s.s)) + ' ' + Number(s.cr.a).toLocaleString('ko-KR'); }).join(' · ')]);
    // head to head: the opponents met most
    var H2 = Object.create(null), rival = d.extras && d.extras.rival && d.extras.rival.team; M.forEach(function (m) { var o = H2[m.opp] = H2[m.opp] || []; o.push(m); });
    var h2 = Object.keys(H2).sort(function (a, b) { return (b === rival) - (a === rival) || H2[b].length - H2[a].length || wdl(H2[b]).w - wdl(H2[a]).w; }).slice(0, 8);
    var h2t = h2.length ? '<table class="wk-t"><tr><th>상대</th><th class="n">경기</th><th class="n">승-무-패</th><th class="n">득실</th></tr>' + h2.map(function (o) { var w = wdl(H2[o]); return '<tr' + (o === rival ? ' class="me"' : '') + '><td>' + esc(o) + (o === rival ? ' <small class="wk-empty">라이벌</small>' : '') + '</td><td class="n">' + w.p + '</td><td class="n">' + w.w + '-' + w.d + '-' + w.l + '</td><td class="n">' + w.gf + ':' + w.ga + '</td></tr>'; }).join('') + '</table>' : '';
    var feeIn = MV.IN.filter(function (m) { return m.amt > 0; }).sort(function (a, b) { return b.amt - a.amt; }).slice(0, 5), feeOut = MV.OUT.filter(function (m) { return m.amt > 0; }).sort(function (a, b) { return b.amt - a.amt; }).slice(0, 5);
    var fl = function (L, dir) { return L.length ? '<ul class="wk-li">' + L.map(function (m) { return '<li><span>' + pl(m.n) + ' <small>' + (dir === 'in' ? '← ' : '→ ') + esc(m.o || '') + ' · ' + esc(dash(m.s)) + '</small></span><b>' + esc(m.fee) + '</b></li>'; }).join('') + '</ul>' : '<p class="wk-empty">이적료가 있는 거래가 아직 없어요.</p>'; };
    var mgrAw = []; C.forEach(function (s) { (s.aw || []).forEach(function (a) { mgrAw.push(esc(a) + ' <small>' + esc(dash(s.s)) + '</small>'); }); });
    var numbers = kpi([['시즌', C.length, C.length ? esc(dash(C[0].s)) + '부터' : ''], ['리그 통산', W + D + Lo ? W + '-' + D + '-' + Lo : '–', W + D + Lo ? '승률 ' + Math.round(W * 100 / (W + D + Lo)) + '% · 득실 ' + sgn(GF - GA) : ''], ['트로피', tro.length, esc(honO.slice(0, 2).join(', ') || '아직 없음')],
      ['최고 순위', bestS ? bestS.pos + '위' : '–', bestS ? esc(dash(bestS.s) + ' · ' + bestS.div) : ''], ['통산 최다 골', byG[0] ? byG[0].goals : '–', byG[0] ? esc(cn(byG[0].n)) : ''], ['통산 최다 출전', byA[0] ? byA[0].apps : '–', byA[0] ? esc(cn(byA[0].n)) : '']]);
    var body = numbers + '<p>' + p1 + '</p>' + (hist ? '<h4>역사</h4><p>' + hist + '</p>' : '')
      + '<div class="wk-two"><div><h4>영예</h4>' + (honO.length ? '<ul class="wk-li">' + honO.map(function (t) { return '<li><span>🏆 ' + esc(t) + '</span><b>' + hon[t].length + '회 <small>' + hon[t].map(function (s) { return esc(dash(s.s)); }).join(', ') + '</small></b></li>'; }).join('') + '</ul>' : '<p class="wk-empty">첫 트로피를 기다리는 중이에요.</p>') + '</div><div><h4>감독</h4><ul class="wk-li"><li><span>공식 경기</span><b>' + (all.p ? all.p + '경기 · ' + all.w + '승 ' + all.d + '무 ' + all.l + '패' : '–') + '</b></li>' + (all.p ? '<li><span>승률 · 득실</span><b>' + Math.round(all.w * 100 / all.p) + '% · ' + all.gf + ':' + all.ga + '</b></li>' : '') + (M.length ? '<li><span>첫 경기</span><b>' + esc(mdy(M[0].date)) + ' <small>' + (M[0].home ? '' : '@') + esc(M[0].opp) + ' ' + M[0].gf + '-' + M[0].ga + '</small></b></li>' : '') + mgrAw.slice(0, 4).map(function (a) { return '<li><span>감독상</span><b>' + a + '</b></li>'; }).join('') + '</ul></div></div>'
      + '<!--wk-split-->' + '<h4>시즌별 성적</h4>' + tbl
      + '<h4>통산 선수 기록<small>야고비가 모은 시즌 기록 · 모든 대회</small></h4><div class="wk-two">' + mini('최다 득점', byG, function (p) { return p.goals + '골'; }) + mini('최다 출전', byA, function (p) { return p.apps + '경기'; }) + mini('최다 도움', byX, function (p) { return p.assists + '도움'; }) + mini('최고 평점 <small>' + minA + '경기 이상</small>', byR, function (p) { return (+p.rating).toFixed(2); }) + '</div>'
      + '<div class="wk-two"><div><h4>구단 기록</h4>' + (recs.length ? '<ul class="wk-li">' + recs.map(function (r) { return '<li><span>' + esc(r[0]) + '</span><b>' + r[1] + '</b></li>'; }).join('') + '</ul>' : '<p class="wk-empty">시즌이 쌓이면 기록이 생겨요.</p>') + '</div><div><h4>상대 전적<small>많이 만난 팀</small></h4>' + (h2t || '<p class="wk-empty">경기가 쌓이면 보여요.</p>') + '</div></div>'
      + '<div class="wk-two"><div><h4>이적료 기록 · 영입</h4>' + fl(feeIn, 'in') + '</div><div><h4>이적료 기록 · 판매</h4>' + fl(feeOut, 'out') + '</div></div>' + refList(refs);
    var box = ib(club, [['리그', esc((C[C.length - 1] || {}).div || d.division || '')], ['야고비 기록', C.length + '시즌 · ' + esc(C.length ? dash(C[0].s) + '~' : '')], ['리그 통산', W + D + Lo ? W + '승 ' + D + '무 ' + Lo + '패' : ''], ['최고 순위', bestS ? bestS.pos + '위 (' + esc(dash(bestS.s)) + ')' : ''], ['트로피', tro.length ? tro.map(esc).join('<br>') : ''], ['최다 출전', byA[0] ? pl(byA[0].n) + ' ' + byA[0].apps : ''], ['최다 득점', byG[0] ? pl(byG[0].n) + ' ' + byG[0].goals : ''], ['평균 관중', d.crowd && d.crowd.average ? Number(d.crowd.average).toLocaleString('ko-KR') + '명' : ''], ['라이벌', rival ? esc(rival) + (d.extras.rival.subtitle ? '<br><small>' + esc(d.extras.rival.subtitle) + '</small>' : '') : ''], ['시대', CE.length ? CE.map(function (e) { return '<button type="button" class="wk-a" data-wkera="' + e.id + '">' + esc(e.name) + '</button>'; }).join('<br>') : '']]);
    return { title: club, html: band(E, club) + split(body, box) };
  }
  // ── 선수 문서 ──
  function playerPage(d, S, E) {
    var A0 = lgs(d), L = A0.slice(0, 40); if (!L.length) return { title: '선수', html: '<p class="wk-empty">야고비가 본 경기가 쌓이면 선수 문서가 생겨요.</p>' };
    var p = A0.filter(function (x) { return cn(x.n) === UI.p; })[0] || (UI.p ? null : L[0]);
    if (!p) return { title: UI.p, html: '<div class="wk-pl">' + L.slice(0, 8).map(function (x) { return '<button type="button" class="wk-a" data-wkpl="' + esc(cn(x.n)) + '">' + esc(cn(x.n)) + '</button>'; }).join('') + '</div><p class="wk-empty">' + esc(UI.p) + ' 선수는 야고비가 모은 시즌 기록이 아직 없어요. (뛴 경기가 없거나 야고비를 쓰기 전에 떠난 선수예요)</p>' };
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
  function pickS(d, S) { return S.filter(function (x) { return x.s + '|' + x.club === UI.s; })[0] || S.filter(function (x) { return x.club === d.club; }).slice(-1)[0] || S[S.length - 1]; }
  var LAST_S = null;
  function build(d) {
    var S = seasons(d), E = eras(S), tab = UI.t || 'season'; LAST_S = S;
    if (!S.length) return { title: '', html: '<p class="wk-empty">첫 시즌을 치르면 위키 문서가 쓰여요.</p>' };
    if (tab === 'player') return playerPage(d, S, E);
    if (tab === 'era') return eraPage(d, S, E);
    var ALL = lgs(d), MV = moves(d);
    if (tab === 'club') return clubPage(d, S, E, ALL, MV);
    return seasonPage(d, S, E, pickS(d, S), ALL, MV);
  }
  // 시즌 고르기: every season of the career, newest last; ◀ ▶ step one season
  function picker(d, S) {
    if (!S || S.length < 2) return '';
    var s = pickS(d, S), i = S.indexOf(s), clubs = {}; S.forEach(function (x) { clubs[x.club] = 1; }); var many = Object.keys(clubs).length > 1, last = '';
    return '<div class="wk-sp"><b>시즌</b><button type="button" class="wk-nav" data-wks="' + (i > 0 ? esc(S[i - 1].s + '|' + S[i - 1].club) : '') + '"' + (i > 0 ? '' : ' disabled') + ' title="이전 시즌">◀</button>'
      + S.map(function (x) { var g = many && x.club !== last ? '<i>' + esc(x.club) + '</i>' : ''; last = x.club; return g + '<button type="button" data-wks="' + esc(x.s + '|' + x.club) + '" class="' + (x === s ? 'on' : '') + '" title="' + esc(x.club + ' · ' + (x.div || '') + (x.pos ? ' · ' + x.pos + '위' : '') + (x.cur ? ' · 진행 중' : '')) + '">' + esc(dash(x.s)) + (x.tro.length ? ' 🏆' : '') + (x.cur ? ' <small style="color:var(--faint)">진행 중</small>' : '') + '</button>'; }).join('')
      + '<button type="button" class="wk-nav" data-wks="' + (i < S.length - 1 ? esc(S[i + 1].s + '|' + S[i + 1].club) : '') + '"' + (i < S.length - 1 ? '' : ' disabled') + ' title="다음 시즌">▶</button></div>';
  }
  function page(d) {
    if (!d) return ''; css(); var P = build(d), t = UI.t || 'season';
    var bar = '<div class="wk-bar">' + [['season', '시즌'], ['club', '클럽'], ['player', '선수'], ['era', '시대']].map(function (x) { return '<button type="button" data-wkt="' + x[0] + '" class="' + (t === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '<button type="button" class="wk-copy" data-wkcopy="1" title="이 문서를 글자로 복사해요 (커뮤니티 연재 글에 붙여 넣기)">📋 연재용 복사</button></div>';
    return '<div class="wk-wrap" id="wk-wrap">' + bar + (t === 'season' ? picker(d, LAST_S) : '') + '<div class="wk-page"><h2>' + esc(P.title) + '</h2><p class="wk-from">야고비 클럽 위키 · 이 세이브에서 야고비가 본 기록으로 자동 작성 · 숫자는 감독 연대기와 같아요</p>' + P.html + '</div></div>';
  }
  function redraw() { var w = document.getElementById('wk-wrap'), d = Y.state && Y.state.data; if (!w || !d) return; var t = document.createElement('div'); t.innerHTML = page(d); w.replaceWith(t.firstChild); }
  function plain(el) {
    var out = [], walk = function (n) { [].forEach.call(n.childNodes, function (c) { if (c.nodeType === 3 || c.tagName === 'svg' || c.tagName === 'SVG') return; var tg = c.tagName; if (c.classList && (c.classList.contains('wk-kpi') || c.classList.contains('wk-four'))) { out.push([].map.call(c.children, function (x) { return x.innerText.replace(/\s*\n\s*/g, ' ').trim(); }).join(' · ')); return; } if (/^(H2|H4|P|LI|TR)$/.test(tg)) { var tx = c.innerText.replace(/\s+\n/g, '\n').trim(); if (tx) out.push(tg === 'H2' ? '# ' + tx : tg === 'H4' ? '\n## ' + tx : tg === 'LI' ? '- ' + tx.replace(/\s*\n\s*/g, ' ') : tg === 'TR' ? '| ' + [].map.call(c.children, function (x) { return x.innerText.trim(); }).join(' | ') + ' |' : tx); } else if (tg !== 'DETAILS' || c.open) walk(c); }); };
    walk(el); return out.join('\n') + '\n\n(야고비 클럽 위키에서 복사)';
  }
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest || !t.closest('#wk-wrap')) return; var b;
    if (Y.recPush && t.closest('[data-wkt],[data-wks],[data-wkera],[data-wkpl]')) { var bb = t.closest('[data-wks]'); if (!bb || bb.getAttribute('data-wks')) { Y.recPush(); setTimeout(function () { try { Y.recChip(); } catch (er) { } }, 0); } }   // rec-link-v1: ◀ 뒤로 comes back to this page
    if ((b = t.closest('[data-wkt]'))) { UI.t = b.getAttribute('data-wkt'); keep(); redraw(); return; }
    if ((b = t.closest('[data-wks]'))) { if (!b.getAttribute('data-wks')) return; UI.t = 'season'; UI.s = b.getAttribute('data-wks'); keep(); redraw(); return; }
    if ((b = t.closest('[data-wkera]'))) { UI.t = 'era'; UI.e = b.getAttribute('data-wkera'); keep(); redraw(); return; }
    if ((b = t.closest('[data-wkpl]'))) { UI.t = 'player'; UI.p = b.getAttribute('data-wkpl'); keep(); redraw(); return; }
    if ((b = t.closest('[data-wkref]'))) { try { Y.navGo('matches'); } catch (er) { } return; }
    if ((b = t.closest('[data-wkcopy]'))) { var pg = document.querySelector('#wk-wrap .wk-page'); if (!pg) return; var txt = plain(pg); try { navigator.clipboard.writeText(txt).then(function () { try { Y.toast('📋', '위키 문서를 복사했어요', '커뮤니티 글에 붙여 넣으면 돼요'); } catch (er) { } }); } catch (er) { } }
  });
  function show(ui) { Object.keys(ui || {}).forEach(function (k) { UI[k] = ui[k]; }); keep(); redraw(); }   // rec-link-v1: open a page from elsewhere in 기록실
  Y.mods.wiki = { page: page, show: show, _: { seasons: seasons, eras: eras, plain: plain } };
})();
