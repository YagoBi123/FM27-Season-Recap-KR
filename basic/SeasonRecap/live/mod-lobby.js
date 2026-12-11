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
  var nk = function (x) { return String(x || '').toLowerCase().replace(/[^a-z0-9가-힣]/g, ''); };
  function resKo(r) { return r === 'W' ? '승' : r === 'D' ? '무' : '패'; }
  function ymd(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? { y: +m[1], m: +m[2], d: +m[3] } : null; }
  function dateKo(s) { var q = ymd(s); return q ? q.y + '년 ' + q.m + '월 ' + q.d + '일' : ''; }
  function dayOfYear(q) { return Math.round((Date.UTC(2001, q.m - 1, q.d) - Date.UTC(2001, 0, 1)) / 864e5); }
  function ddiff(a, b) { var x = Math.abs(dayOfYear(a) - dayOfYear(b)); return Math.min(x, 365 - x); }   // 12-28 vs 01-02 = 5 days
  function league(g) { return g.lg != null ? !!g.lg : /리그|league|championship|챔피언십|프리미어|premier|serie|liga|bundesliga/i.test(g.comp || '') && !/컵|cup|trophy|트로피/i.test(g.comp || ''); }

  function model(d) {
    var key = [d.gameDate, d.club, d.season].join('|');   // not per version: in a match the log only changes after full time
    if (MEMO.k === key && MEMO.v) return MEMO.v;
    var L = []; try { L = h().recordMatches(d) || []; } catch (e) { L = []; }
    var today = String(d.gameDate || '').slice(0, 10), tq = ymd(today);
    L = L.filter(function (g) { return g && g.res && g.date && String(g.date).slice(0, 10) <= today && !h().isFriendlyComp(g.comp); })
      .sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    var w = 0, dr = 0, lo = 0, gf = 0, ga = 0; L.forEach(function (g) { if (g.res === 'W') w++; else if (g.res === 'D') dr++; else lo++; gf += +g.gf || 0; ga += +g.ga || 0; });
    var cs = d.careerSeasons || [], tro = 0, up = 0;
    cs.forEach(function (c) { if (c.trophies) tro += String(c.trophies).split(/,\s*/).filter(Boolean).length; if (/승격/.test(c.outcome || '')) up++; });
    // memories: same date earlier years → around this date (±10 days, earlier years) → biggest wins → cup ties won
    var mem = [], seen = {};
    var push = function (g, tag) { var id = g.date + '|' + g.opp; if (seen[id]) return; seen[id] = 1; mem.push({ g: g, tag: tag }); };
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
    var topG = null; lg.forEach(function (p) { var g = 0; Object.keys(p.s || {}).forEach(function (s) { g += +p.s[s][1] || 0; }); if (!topG || g > topG.g) topG = { n: p.n, g: g }; });
    var v = { topG: topG, L: L, n: L.length, w: w, dr: dr, lo: lo, gf: gf, ga: ga, tro: tro, up: up, seasons: Object.keys(bySea).length || cs.length, mem: mem, pace: pace.slice(0, 5), paceN: n };
    MEMO.k = key; MEMO.v = v; return v;
  }

  function memCard(d, M) {
    if (!M.mem.length) return '<div class="lb-mem lb-empty"><div class="lb-k">📅 오늘의 기억</div><div class="lb-mt">아직 쌓인 경기가 적어요</div><div class="lb-ms">경기를 치를수록 지난 시즌의 오늘, 큰 승리, 컵 승리가 여기 떠요.</div></div>';
    var pk = M.mem.length + '|' + d.club; if (PICK.k !== pk) { PICK.k = pk; PICK.i = 0; }
    var m = M.mem[PICK.i % M.mem.length], g = m.g, sc = g.gf + '-' + g.ga + (g.pen ? ' (승부차기 ' + (g.pen === 'W' ? '승' : '패') + ')' : '');
    var sub = [E(g.comp), g.season ? '<button type="button" class="rgo" data-rgo="' + E('ss:' + g.season + '|' + (g.club || d.club)) + '">' + E(g.season) + ' 시즌</button>' : '', g.club && g.club !== d.club ? E(g.club) : '', g.home ? '홈' : '원정'].filter(Boolean).join(' · ');
    return '<div class="lb-mem r' + E(g.res) + '"><div class="lb-k">📅 ' + E(m.tag) + ' · ' + E(dateKo(g.date)) + '</div>'
      + '<div class="lb-mt">' + E(h().cleanName(g.opp)) + ' ' + E(sc) + ' <b>' + resKo(g.res) + '</b></div><div class="lb-ms">' + sub + '</div>'
      + '<div class="lb-acts"><button type="button" data-lbgo="matches">지난 경기 기록 ›</button>' + (M.mem.length > 1 ? '<button type="button" data-lbmem="1">다른 추억 ↻ <small>' + (PICK.i % M.mem.length + 1) + '/' + M.mem.length + '</small></button>' : '') + '</div></div>';
  }

  function tiles(d, M) {
    var cs = d.careerSeasons || [], first = cs[0], clubs = {}; cs.forEach(function (c) { if (c.club) clubs[c.club] = 1; });
    var topG = M.topG;
    var T = [
      ['chron', '📜', '감독 연대기', M.seasons ? M.seasons + '시즌' + (Object.keys(clubs).length > 1 ? ' · 클럽 ' + Object.keys(clubs).length + '곳' : '') + (first ? ' · ' + first.season + '부터' : '') : '시즌 막대와 장으로 보는 커리어'],
      ['wiki', '📖', '클럽 위키', '시즌 · 클럽을 백과사전처럼'],
      ['legend', '🏛️', '레전드관', '오래 뛴 선수들의 자리'],
      ['book', '📚', '커리어 북', '시즌마다 한 장씩'],
      ['stat2', '📊', '통산 순위 · 시즌 비교', topG && topG.g > 0 ? '최다골 ' + h().lastName(topG.n) + ' ' + topG.g + '골' : '골 · 출전 · 도움 순위'],
      ['rival', '⚔️', '라이벌', '더비 · 상대 전적'],
      ['recap', '🎬', '시즌 리캡', '한 시즌을 한 번에'],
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
    if (seen.length) out += '<div class="lb-card"><h4>🕘 최근 본 기록</h4><div class="lb-seen">' + seen.map(function (x) { return '<button type="button" data-lbseen="' + E(x.v) + '" data-lbtr="' + E(x.tr || '') + '">' + E(x.t) + '</button>'; }).join('') + '</div></div>';
    var cd = []; try { cd = (Y.cdItems ? Y.cdItems(d) || [] : []).filter(function (x) { return x && x.t && x.left > 0; }).slice(0, 3); } catch (e) { cd = []; }
    if (cd.length) out += '<div class="lb-card"><h4>⏳ 다가오는 이정표</h4><div class="lb-cd">' + cd.map(function (x) { return '<div>' + x.t + ' <em>' + x.left + (x.u || '') + ' 남음</em></div>'; }).join('') + '</div></div>';
    return out;
  }

  function html(d) {
    var M = model(d);
    var nums = [['공식전', M.n], ['승', M.w], ['무', M.dr], ['패', M.lo], ['트로피', M.tro], ['승격', M.up]];
    return '<div class="lb-wrap">' + ''
      + '<div class="lb-grid"><div class="lb-main">' + memCard(d, M)
      + '<div class="lb-nums">' + nums.map(function (x) { return '<div><em>' + x[0] + '</em><b>' + x[1] + '</b></div>'; }).join('') + '</div>'
      + tiles(d, M) + '</div><div class="lb-side">' + side(d, M) + '</div></div></div>';
  }

  var CSS = '.lb-wrap{max-width:1560px}.lb-off{margin:0 0 12px;padding:9px 14px;border-radius:10px;background:rgba(120,160,255,.09);border:1px solid rgba(120,160,255,.28);font-size:13.5px;color:var(--ink)}'
    + '.lb-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(230px,300px);gap:14px;align-items:start}@media (max-width:1150px){.lb-grid{grid-template-columns:1fr}}'
    + '.lb-main{display:grid;gap:12px;min-width:0}.lb-side{display:grid;gap:12px;align-content:start}'
    + '.lb-mem{position:relative;padding:16px 18px;border-radius:14px;border:1px solid var(--line);background:linear-gradient(135deg,rgba(var(--acc-rgb,242,140,40),.22),var(--panel) 62%)}'
    + '.lb-mem .lb-k{font-size:12.5px;font-weight:800;color:var(--acc)}.lb-mem .lb-mt{font-size:30px;font-weight:900;line-height:1.15;margin:4px 0 2px;color:var(--ink)}.lb-mem .lb-mt b{font-size:.8em}'
    + '.lb-mem.rW .lb-mt b{color:var(--win,#3fbf7f)}.lb-mem.rL .lb-mt b{color:var(--loss,#e5604f)}.lb-mem .lb-ms{font-size:13.5px;color:var(--muted)}.lb-empty .lb-mt{font-size:20px}'
    + '.lb-acts{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}.lb-acts button{padding:5px 11px;border-radius:999px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:inherit;font-size:12.5px;font-weight:700;cursor:pointer}.lb-acts button:hover{border-color:var(--acc)}.lb-acts small{color:var(--muted);font-weight:600}'
    + '.lb-nums{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}.lb-nums div{padding:9px 12px;border-radius:10px;background:var(--panel);border:1px solid var(--line)}.lb-nums em{display:block;font-style:normal;font-size:12px;color:var(--muted)}.lb-nums b{font-size:21px;font-weight:900;color:var(--ink)}'
    + '.lb-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}@media (max-width:1500px){.lb-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:900px){.lb-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}}'
    + '.lb-tile{display:grid;grid-template-columns:1fr auto;grid-template-rows:auto auto;gap:2px 8px;text-align:left;padding:11px 13px;border-radius:11px;background:var(--panel);border:1px solid var(--line);color:var(--ink);font:inherit;cursor:pointer}.lb-tile:hover{border-color:var(--acc)}'
    + '.lb-tile i{grid-column:2;grid-row:1/3;align-self:center;font-style:normal;font-size:20px}.lb-tile b{font-size:14.5px}.lb-tile span{font-size:12.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.lb-card{padding:12px 14px;border-radius:12px;background:var(--panel);border:1px solid var(--line)}.lb-card h4{margin:0 0 8px;font-size:14px;color:var(--ink)}.lb-card h4 small{font-weight:600;color:var(--muted);font-size:11.5px;margin-left:4px}'
    + '.lb-pace{width:100%;border-collapse:collapse;font-size:13.5px}.lb-pace td{padding:5px 2px;border-top:1px solid var(--hair,rgba(255,255,255,.06));color:var(--ink)}.lb-pace td.r{text-align:right;color:var(--muted)}.lb-pace tr.hd td{border-top:0;font-size:11.5px;color:var(--muted);padding-top:0}.lb-pace small{font-size:11px;color:var(--muted)}.lb-pace td.r b{color:var(--ink)}.lb-pace tr.me td{color:var(--acc)}.lb-pace em{font-style:normal;font-size:11px;padding:1px 6px;border-radius:999px;background:rgba(var(--acc-rgb,242,140,40),.15)}'
    + '.lb-seen{display:grid;gap:4px}.lb-seen button{text-align:left;padding:5px 0;border:0;background:none;color:var(--ink);font:inherit;font-size:13.5px;cursor:pointer;border-bottom:1px dashed var(--line)}.lb-seen button:hover{color:var(--acc)}'
    + '.lb-cd{display:grid;gap:5px;font-size:13.5px;color:var(--ink)}.lb-cd em{font-style:normal;color:var(--muted);font-size:12px}';
  function css() { if (document.getElementById('lb-css')) return; var s = document.createElement('style'); s.id = 'lb-css'; s.textContent = CSS; document.head.appendChild(s); }

  function go(v, tr) {
    if (v === 'show') { var d0 = Y.state && Y.state.data; if (d0) Y.loadMod('recshow', function () { try { Y.mods.recshow.play(d0); } catch (e) { } }); return; }   // recshow-v1 ⑥
    if (v === 'chron' || v === 'wiki' || v === 'legend' || v === 'book' || v === 'kits' || v === 'room' || v === 'stat2') { tr = v === 'chron' || v === 'wiki' ? '' : v; if (tr) v = 'trophy'; }
    var k = v === 'trophy' && tr ? 'trophy@' + tr : v;
    try { if (Y.recGo) Y.recGo('v:' + k); else Y.navGo(k); } catch (e) { }   // rec-link-v1: through recGo so ◀ 뒤로 comes back to the lobby
  }
  var bound = false;
  function bind(el) {
    if (bound) return; bound = true;
    el.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-lbgo],[data-lbmem],[data-lbseen]'); if (!t) return;
      if (t.hasAttribute('data-lbmem')) { PICK.i++; paint(Y.state && Y.state.data); return; }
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
    if (v._lbH !== hh) { v.innerHTML = hh; v._lbH = hh; }
  }
  Y.mods = Y.mods || {};
  Y.mods.lobby = { paint: paint, _model: model };
})();
