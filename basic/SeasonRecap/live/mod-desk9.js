/* Yagobi 6.0.1 — desk9-v1: jacob's 'Addon 14–20' package (12-09), moved into the rooms that already hold those things.
   No screen of its own, no art (the package's pictures are fixed drawings that can't belong to a real save's match).
   14 장면 카드  → the card pop-up: the match the card came from (minute, score before → after, 경기 리포트)
   15 시즌 세 장면 → 카드 앨범 › 🌟 올해의 순간: three of the season's cards picked as the season cover (+ PNG on request)
   16 감독의 소장품 → the card pop-up: 📌 대표 카드 (진열장 uses it first) + why I keep it
   17 다음 카드 추적 → 카드 앨범 › 📒 앨범: the season cards a player is closest to (the cardsTick thresholds), one can be tracked
   18 듀오 카드   → 🌟 올해의 순간: a goal whose scorer and assister both got a card from that match
   19 복귀 브리핑  → already there: 🌙 오늘 한 판 (FM 끌 때 요약 + 다음에 할 일 → 감독 메모) and ▶ 지난번 여기까지 on 홈 (mod-qol);
                   that line now also names the followed players (mod-qol resume). Nothing here.
   20 원정 부진 진단서 → 기록실 › 팀 기록 under 원정 여권: the same opponent home vs away in one season and competition
   Reads Yagobi's own stores only (cards, match records, follow); writes careerKey(d,'desk9') {pin, memo, cover, track, back}.
   Nothing here talks to FM and nothing hands out a card: the card engine (cardsTick) stays the only one that does. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  var CSS = '.paper-strip{position:fixed;inset:0;z-index:2147483000;background:rgba(10,8,6,.78);display:flex;align-items:center;justify-content:center;padding:24px}.paper-strip .d9s-in{background:#efe6d2;border-radius:12px;padding:14px;max-width:min(1500px,96vw);max-height:94vh;display:flex;flex-direction:column;gap:10px;box-shadow:0 20px 60px rgba(0,0,0,.5)}.paper-strip img{width:100%;height:auto;max-height:calc(94vh - 90px);object-fit:contain;border-radius:6px}.paper-strip .d9s-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;color:#2a1d18;font-size:14px;font-weight:700}.paper-strip input{font-size:15px;padding:6px 10px;border:1px solid #b9a789;border-radius:7px;background:#fffaf0;color:#2a1d18;width:min(360px,60vw);margin-left:6px}.paper-strip .d9-btn{background:#7a2335;color:#fff;border-color:#7a2335}' + '.d9{margin:12px 0;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}.d9 h3{margin:0;font-size:15px;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.d9 h3 small{font-size:12px;font-weight:600;color:var(--muted)}'
    + '.d9-note{margin:8px 0 0;font-size:12px;color:var(--muted);line-height:1.5}.d9-btn{padding:5px 10px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-size:12.5px;font-weight:700;cursor:pointer}.d9-btn.p{background:var(--acc);border-color:var(--acc);color:var(--on-acc,#fff)}.d9-btn:focus-visible{outline:2px solid var(--acc);outline-offset:2px}'
    // 14 + 16 in the card pop-up
    + '.d9m{margin-top:12px;border-top:1px solid var(--line);padding-top:10px;display:grid;gap:10px}.d9m-sc{display:flex;align-items:center;gap:14px;flex-wrap:wrap}.d9m-min{font-size:34px;font-weight:900;line-height:1;font-variant-numeric:tabular-nums;color:color-mix(in srgb,var(--acc) 70%,var(--ink))}.d9m-t{display:grid;gap:2px;font-size:13px}.d9m-t b{font-size:15px}.d9m-t small{color:var(--muted);font-size:12px}'
    + '.d9m-ba{display:inline-flex;align-items:center;gap:6px;font-variant-numeric:tabular-nums;font-weight:800}.d9m-ba i{font-style:normal;padding:2px 7px;border-radius:6px;background:var(--soft);border:1px solid var(--line)}.d9m-ba i.n{border-color:var(--acc)}'
    + '.d9m-pin{display:grid;gap:6px}.d9m-pin textarea{width:100%;min-height:54px;resize:vertical;box-sizing:border-box;padding:7px 9px;border-radius:9px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font:inherit;font-size:13px}.d9m-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.d9m-row small{font-size:12px;color:var(--muted)}'
    // 15 cover
    + '.d9c-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:10px;max-width:880px}.d9c-s{display:grid;gap:6px;justify-items:center;padding:10px;border-radius:12px;border:1px dashed var(--line);background:var(--soft)}.d9c-s select{width:100%;max-width:260px;font-size:12.5px}.d9c-s .empty{display:grid;place-items:center;width:150px;height:210px;border-radius:10px;border:1px dashed var(--line);color:var(--muted);font-size:12.5px;text-align:center}'
    + '.d9c-hd{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:10px}.d9c-hd .tag{font-size:12px;font-weight:800;padding:2px 8px;border-radius:999px;border:1px solid var(--line);color:var(--muted)}.d9c-hd .tag.ok{border-color:var(--win);color:var(--win)}'
    + '@media (max-width:760px){.d9c-g{grid-template-columns:1fr}}'
    // 17 track
    + '.d9t-l{display:grid;gap:6px;margin-top:10px;max-width:760px}.d9t-r{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) auto 64px;gap:10px;align-items:center;padding:6px 8px;border-radius:9px;border:1px solid var(--line);font-size:13px}.d9t-r.on{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 10%,transparent)}'
    + '.d9t-r b{font-size:13.5px}.d9t-r small{display:block;color:var(--muted);font-size:12px}.d9t-bar{height:8px;border-radius:5px;background:var(--soft);overflow:hidden;border:1px solid var(--line)}.d9t-bar i{display:block;height:100%;background:var(--acc)}.d9t-n{text-align:right;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap;min-width:64px}'
    // 18 duo
    + '.d9d-l{display:grid;gap:8px;margin-top:10px;max-width:880px}.d9d-r{display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:12px;align-items:center;padding:8px 10px;border-radius:12px;border:1px solid var(--line);background:var(--soft)}.d9d-min{font-size:22px;font-weight:900;color:color-mix(in srgb,var(--acc) 70%,var(--ink));font-variant-numeric:tabular-nums;text-align:center}'
    + '.d9d-pair{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:13.5px}.d9d-p{display:inline-flex;align-items:center;gap:6px}.d9d-p small{display:block;font-size:11.5px;color:var(--muted)}.d9d-arw{font-weight:900;color:var(--muted)}.d9d-vs{font-size:12px;color:var(--muted)}'
    // 20 away
    + '.d9a-top{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:10px}.d9a-top select{font-size:13px;max-width:320px}.d9a-sum{margin:10px 0 6px;font-size:14px;font-weight:700}'
    + '.d9a table{width:100%;max-width:760px;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}.d9a th,.d9a td{padding:6px 8px;border-bottom:1px solid var(--line);text-align:center}.d9a th:first-child,.d9a td:first-child{text-align:left;color:var(--muted);font-weight:700}.d9a thead th{font-size:12px;color:var(--muted)}.d9a td.dn{color:var(--bad);font-weight:800}.d9a td.up{color:var(--win);font-weight:800}';
  function css() { if (document.getElementById('d9-css')) return; var s = document.createElement('style'); s.id = 'd9-css'; s.textContent = CSS; document.head.appendChild(s); }
  css();

  function IN() { return window.YG_IN ? window.YG_IN() : null; }
  function key(d) { return Y.careerKey(d, 'desk9'); }
  function st(d) { var s = Y.loadJson(key(d), {}) || {}; ['pin', 'memo', 'cover', 'track', 'back'].forEach(function (k) { if (!s[k] || typeof s[k] !== 'object') s[k] = {}; }); return s; }
  function put(d, s) { Y.saveJson(key(d), s); }
  function cn(n) { return Y.cleanName ? Y.cleanName(n || '') : String(n || ''); }
  function day(s) { return String(s || '').slice(0, 10); }
  function days(a, b) { var x = Date.parse(a), y = Date.parse(b); return isNaN(x) || isNaN(y) ? null : Math.round((y - x) / 864e5); }
  function dt(s) { return day(s).replace(/-/g, '.'); }
  // the season a match date belongs to: split seasons (2028/29) cut in July; a calendar-year league (season '2028', K리그 · MLS) is its year
  function seaOf(date, d) { var m = /^(\d{4})-(\d{2})/.exec(day(date)); if (!m) return ''; if (d && /^\d{4}$/.test(String(d.season || '').trim())) return m[1]; var y = +m[1] - (+m[2] >= 7 ? 0 : 1); return y + '/' + String(y + 1).slice(2); }
  function cardsS(d) { var S = Y.loadJson(Y.careerKey(d, 'cards'), null); return S && Array.isArray(S.list) ? S : { list: [], seen: {} }; }
  // Our club's finished match records (the 경기 기록 store; career-wide, newest first). mine = our side home?
  function recs(d) {
    var I = IN(), S = null; try { S = I && I.mcStore ? I.mcStore(d) : null; } catch (e) { S = null; }
    var L = (S && Array.isArray(S.list) ? S.list : []).concat(S && Array.isArray(S.later) ? S.later : []);
    return L.filter(function (r) { return r && r.date && (r.home === d.club || r.away === d.club) && r.hs != null && r['as'] != null && !isNaN(+r.hs) && !isNaN(+r['as']) && !(S.live && S.live.id === r.id && !(S.live.done)); })
      .map(function (r) { var h = r.mineHome != null ? !!r.mineHome : r.home === d.club; return { r: r, h: h, opp: h ? r.away : r.home, gf: +(h ? r.hs : r['as']), ga: +(h ? r['as'] : r.hs), date: day(r.date), comp: r.comp || '', id: [r.date || '', r.home || '', r.away || ''].join('|') }; });
  }
  function friendly(c) { var I = IN(); try { return !!(I && I.isFriendlyComp && I.isFriendlyComp(c)); } catch (e) { return false; } }
  // goals of one record in minute order, with the score after each (only when the live flow was kept: r.ev)
  function goals(M) {
    var ev = (M.r.ev || []).filter(function (e) { return e && e.k === 'goal' && e.t != null; }).slice().sort(function (a, b) { return a.t - b.t; }), f = 0, a = 0;
    return ev.map(function (e) { var ours = !!e.home === M.h; var b = [f, a]; if (ours) f++; else a++; return { t: e.t, tx: e.tx, ours: ours, who: cn(e.who || ''), ast: e.ast ? cn(e.ast) : '', og: !!e.og, before: b, after: [f, a] }; });
  }
  function rpt(M) { return '<button type="button" class="d9-btn" data-mcsel="' + esc(M.id) + '">📰 경기 리포트</button>'; }
  function face(d, n) { var p = (d.squad || []).filter(function (x) { return cn(x.name) === n; })[0]; return Y.faceHtml ? Y.faceHtml(p && p.id, n, 'face sm', 'me') : ''; }
  var LA = {};
  function redraw(sec, fn) { var a = LA[sec]; if (!a) return; var el = document.querySelector('.d9-' + sec); if (!el) return; var t = document.createElement('div'); t.innerHTML = fn.apply(null, a); if (t.firstChild) el.replaceWith(t.firstChild); }

  // ═════ 14 장면 + 16 대표 카드 (card pop-up) ═════
  function cardMatch(d, c) {
    if (!c || !c.date || c.club !== d.club) return null;
    var cd = day(c.date), L = recs(d).filter(function (M) { var g = days(M.date, cd); return g != null && g >= 0 && g <= 2; });
    if (!L.length) return null;
    // the match where this player scored or assisted, else the nearest one before the card
    var hit = L.filter(function (M) { return goals(M).some(function (g) { return g.ours && (g.who === c.n || g.ast === c.n); }); })[0];
    return hit || null;   // Fable 12-09: a 기본/유망주 card dated near a match is not that match's scene
  }
  function cardx(d, c) {
    css(); if (!c || !c.n) return ''; LA.cx = [d, c];
    var s = st(d), M = null; try { M = cardMatch(d, c); } catch (e) { M = null; }
    var scene = '';
    if (M) {
      var G = goals(M), mine = G.filter(function (g) { return g.ours && g.who === c.n; }), as = G.filter(function (g) { return g.ours && g.ast === c.n; }), g0 = mine[mine.length - 1] || as[as.length - 1];
      var head = '<div class="d9m-t"><b>' + (M.h ? 'vs ' : '@ ') + esc(M.opp) + ' · ' + M.gf + '-' + M.ga + '</b><small>' + esc(dt(M.date)) + (M.comp ? ' · ' + esc(M.comp) : '') + '</small></div>';
      scene = g0 ? '<div class="d9m-sc"><span class="d9m-min">' + esc(g0.tx || (g0.t + "'")) + '</span>' + head + '<span class="d9m-ba" title="골 직전 → 골 직후 (우리-상대)"><i>' + g0.before.join('-') + '</i>→<i class="n">' + g0.after.join('-') + '</i></span>'
        + '<small style="color:var(--muted);font-size:12px">' + (g0.who === c.n ? (g0.ast ? esc(g0.ast) + ' 도움 · ' : '') + esc(c.n) + ' 골' : esc(c.n) + ' 도움 · ' + esc(g0.who) + ' 골') + (mine.length + as.length > 1 ? ' · 이 경기 ' + (mine.length ? mine.length + '골' : '') + (mine.length && as.length ? ' ' : '') + (as.length ? as.length + '도움' : '') : '') + '</small></div>'
        : '<div class="d9m-sc">' + head + '<small style="color:var(--muted);font-size:12px">이 카드가 나온 경기 · 골 장면은 경기를 처음부터 본 경기만 남아요</small></div>';
      scene = '<div><p style="margin:0 0 6px;font-size:12px;font-weight:800;color:var(--muted)">📍 장면 카드</p>' + scene + '<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">' + rpt(M) + (g0 ? '<button type="button" class="d9-btn" data-d9comic="' + esc(c.k) + '" title="그때 상황 → 골 순간 → 결과 · 아래 메모가 마지막 컷 대사">🎞 세 컷 만화</button>' : '') + '</div></div>';   /* desk10 ㉜ 세 컷 만화 (no drawings) */
    }
    var pinned = s.pin[c.n] === c.k, memo = s.memo[c.k] || '';
    var pin = '<div class="d9m-pin"><div class="d9m-row"><button type="button" class="d9-btn' + (pinned ? ' p' : '') + '" data-d9pin="' + esc(c.k) + '" data-n="' + esc(c.n) + '" aria-pressed="' + pinned + '">' + (pinned ? '📌 대표 카드 · 풀기' : '📌 대표 카드로 고정') + '</button><small>' + (pinned ? '베스트 11 진열장에서 이 카드가 먼저 서요' : '진열장은 고정한 카드를 먼저, 없으면 귀한 순으로 세워요') + '</small></div>'
      + '<label style="font-size:12px;font-weight:800;color:var(--muted)">이 카드를 아끼는 이유</label><textarea data-d9memo="' + esc(c.k) + '" maxlength="300" placeholder="한두 줄 · 이 기기에만 저장">' + esc(memo) + '</textarea><div class="d9m-row"><button type="button" class="d9-btn" data-d9memosave="' + esc(c.k) + '">메모 저장</button><small class="d9m-ok" aria-live="polite"></small></div></div>';
    if (c.id && c.club === d.club) queueMicrotask(function () {
      var slot = document.querySelector('.yc-ov [data-t8-card]');
      if (slot && slot.dataset.t8Card === c.k) Y.loadMod('top8', function () { Y.mods.top8.player(slot, c); });
    });
    return '<div class="d9m d9-cx"><div hidden data-t8-card="' + esc(c.k) + '"></div>' + scene + pin + '</div>';
  }

  // ═════ ㉜ 세 컷 (desk10, jacob 'Addon 30–33' 12-09): the scene as three comic panels — 01 the pass, 02 the goal minute and
  //    score, 03 the manager's line (the memo above). Text and numbers from the record only; no drawings (no likeness).
  // strip-art-v1 + strip-facts-v1 (jacob 12-10 "그 느낌 유지는 못하나?" · "3컷도 더 업글시켜바 지금은 의미가없어"): the GPT 시안's hand-drawn
  // retro strip, and every panel tells something true about THIS goal: 01 how it stood (score, minutes without a goal, the pass and
  // its maker's season count), 02 the moment (kind of goal, the scorer's season count, brace/hat-trick), 03 what it was worth (final
  // score, points the goal won, the run it kept, the table after when it was our latest league game) + the manager's own line.
  // The drawings are a reconstruction (same scenes, fictional men); claret-amber fits Bradford only → other clubs get one ink tone.
  // Art = mod-desk10art.js, loaded on this click only. Falls back to the flat strip if it can't load.
  function stripFacts(d, M, G, g0) {
    var sea = seaOf(M.date, d), lg = function (x) { return !friendly(x.comp); };
    var L = recs(d).filter(function (x) { return seaOf(x.date, d) === sea && lg(x) && x.date <= M.date; });
    // strip-count-v1 (PC 196: panel 02 said 시즌 2호골, the card and the big board 9호): '시즌 N호' counts every competition like FM,
    // and the goals FM has but our records never saw (before 야고비 tracked this save) are added from FM's own season total.
    var LA = recs(d).filter(function (x) { return seaOf(x.date, d) === sea && lg(x); });
    var cnt = function (k, n) { var t = 0, all = 0; LA.forEach(function (x) { goals(x).forEach(function (g) { if (!g.ours || g.og || g[k] !== n) return; all++; if (x.date > M.date || (x.id === M.id && g.t > g0.t)) return; if (x.date === M.date && x.id !== M.id) return; t++; }); });
      var p = (d.squad || []).filter(function (q) { return q && cn(q.name) === n; })[0], fm = p ? +(k === 'who' ? p.goals : p.assists) || 0 : 0;
      return t + Math.max(0, fm - all); };
    var res = function (f, a) { return f > a ? 3 : f === a ? 1 : 0; };
    var b = g0.before, af = g0.after, kind;
    if (b[0] === 0 && b[1] === 0) kind = '선제골'; else if (af[0] === af[1]) kind = '동점골'; else if (b[0] < b[1] && af[0] > af[1]) kind = '역전골'; else if (b[0] === b[1] && af[0] > af[1]) kind = '앞서가는 골'; else if (af[0] < af[1]) kind = '따라붙는 골'; else kind = '달아나는 골';
    if (M.gf > M.ga && g0.after[0] === M.ga + 1) kind = '결승골';   // the goal that put us past the other side's final total
    var prev = G.filter(function (g) { return g.t < g0.t; }).pop(), quiet = g0.t - (prev ? prev.t : 0);
    var worth = res(M.gf, M.ga) - res(M.gf - 1, M.ga);
    var mine = G.filter(function (g) { return g.ours && !g.og && g.who === g0.who && g.t <= g0.t; }).length;
    var run = 0, R = recs(d).filter(function (x) { return lg(x) && x.date <= M.date; }).sort(function (x, y) { return y.date.localeCompare(x.date); }); for (var k = 0; k < R.length; k++) { if (R[k].gf < R[k].ga) break; run++; }
    var latest = R[0] && R[0].id === M.id, me = (d.table || []).filter(function (x) { return x && x.mine; })[0];
    var sx = function (k) { var x = M.h ? M.r.hStats : M.r.aStats, y = M.h ? M.r.aStats : M.r.hStats; return x && y && x[k] != null && y[k] != null ? [+x[k], +y[k]] : null; };
    return { kind: kind, quiet: quiet, worth: worth, brace: mine, sGoal: g0.og ? 0 : cnt('who', g0.who), sAst: g0.ast ? cnt('ast', g0.ast) : 0, run: run, pos: latest && me ? +me.pos : null, sh: sx('TotalShots'), xg: sx('ExpectedGoals') };
  }
  // strip-scenes-v1 (jacob 12-10 "3컷만화는 더 업글시켜바"): 16 drawings, picked by what really happened (assisted / solo / own goal ·
  // header-low-long / late goal · late winner / comeback / equaliser / consolation / early opener), so two goals rarely look the same.
  // Opens on screen first (big preview + line box), PNG only when asked. Drawings = mod-desk10strip.js, on this click only.
  function hsh(t) { var h = 0; t = String(t || ''); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return Math.abs(h); }
  function pickScenes(M, g0, X) {
    var k = hsh(M.id + '|' + g0.t + '|' + g0.who), wl = M.gf > M.ga ? 'w' : M.gf < M.ga ? 'l' : 'd';
    var b = g0.og ? 'b_og' : !g0.ast ? 'b_solo' : ['b_cross', 'b_through', 'b_gpt'][k % 3];
    var gl = g0.og ? 'g_low' : g0.t >= 85 ? 'g_late' : ['g_header', 'g_low', 'g_long', 'g_gpt'][(k >> 3) % 4];
    var r = wl === 'l' ? 'r_rain' : X.kind === '결승골' && g0.t >= 80 ? 'r_knee' : X.kind === '역전골' || X.kind === '결승골' ? 'r_pile' : X.kind === '동점골' && wl !== 'w' ? 'r_ballnet' : X.kind === '선제골' && g0.t < 30 ? 'r_fist' : wl === 'd' ? 'r_ballnet' : ['r_gpt', 'r_fist'][(k >> 5) % 2];
    var why = { b_og: '상대 문전 혼전', b_solo: '혼자 몰고 간 장면', b_cross: '측면에서 올린 공', b_through: '수비 사이로 찔러 준 패스', b_gpt: '받아서 치고 나간 장면', g_low: '골문 구석으로 깔린 슈팅', g_late: '조명 아래, 끝나기 직전', g_header: '머리로 꽂은 장면', g_long: '먼 거리 한 방', g_gpt: '수비 앞에서 때린 슈팅', r_rain: '지는 경기, 그래도 한 골', r_knee: '마지막 순간의 무릎 슬라이딩', r_pile: '모두가 달려든 순간', r_ballnet: '공을 들고 곧장 하프라인으로', r_fist: X.kind === '선제골' ? '이른 선제골, 주먹 불끈' : '주먹 불끈, 달려온 동료들', r_gpt: '관중석까지 들린 함성' };
    return { s: [b, gl, r], why: [why[b], why[gl], why[r]] };
  }
  function comicPng(d, c, save) {
    if (!Y.d10strip) { if (Y.loadMod) { var done = 0, to = setTimeout(function () { if (!done) { done = 1; comicFlat(d, c); } }, 6000); Y.loadMod('desk10strip', function () { if (done) return; done = 1; clearTimeout(to); if (Y.d10strip) comicPng(d, c, save); else comicFlat(d, c); }); return; } return comicFlat(d, c); }
    var M = cardMatch(d, c); if (!M) return; var G = goals(M), g0 = G.filter(function (g) { return g.ours && (g.who === c.n || g.ast === c.n); }).pop(); if (!g0) return;
    var memo = SP.line != null && SP.k === c.k ? SP.line : (document.querySelector('textarea[data-d9memo="' + (window.CSS && CSS.escape ? CSS.escape(c.k) : c.k) + '"]') || {}).value || st(d).memo[c.k] || '';
    var X = stripFacts(d, M, G, g0), PK = pickScenes(M, g0, X), left = 3, I = [];
    PK.s.forEach(function (n, i) { var im = new Image(); I[i] = im; im.onload = im.onerror = function () { if (--left === 0) draw(); }; im.src = Y.d10strip[n] || ''; });
    function draw() {
      var W = 1800, H = 1080, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var g = cv.getContext('2d'); if (!g) return comicFlat(d, c);
      var F = getComputedStyle(document.body).fontFamily || 'sans-serif', paper = '#efe6d2', ink = '#2a1d18', red = '#7a2335', brown = '#6b5a44', cap = '#fbe7a1';
      var mine = /bradford|브래드포드/i.test(String(d.club || ''));
      var ln0 = function (n) { n = String(n || ''); var p = n.trim().split(/\s+/); return p.length > 1 ? p[p.length - 1] : n; };
      var who = g0.og ? '상대 자책' : ln0(g0.who), scS = function (a) { return a[0] + '-' + a[1]; };
      g.fillStyle = paper; g.fillRect(0, 0, W, H);
      g.fillStyle = ink; g.font = 'italic 900 40px Georgia,serif'; g.fillText('THE MATCH STRIP', 60, 74);
      g.font = '700 24px ' + F; g.fillStyle = brown; var hd = dt(M.date) + (M.comp ? ' · ' + M.comp : ''), sc = (M.h ? (d.club || '') + ' ' + M.gf + '-' + M.ga + ' ' + cn(M.opp) : cn(M.opp) + ' ' + M.ga + '-' + M.gf + ' ' + (d.club || ''));
      g.textAlign = 'right'; g.fillText(hd, W - 60, 56); g.fillStyle = ink; g.font = '800 26px ' + F; g.fillText(sc, W - 60, 90); g.textAlign = 'left';
      g.fillStyle = ink; g.font = '900 58px ' + F; g.fillText(g0.t + '분, ' + who + (X.brace >= 3 ? '의 해트트릭' + (X.brace > 3 ? ' (' + X.brace + '골째)' : '') + '.' : '의 ' + X.kind + '.'), 60, 168);
      g.strokeStyle = ink; g.lineWidth = 4; g.strokeRect(50, 196, W - 100, 750);
      var P = [60, 640, 1220], pw = 520, ph = 660, py = 210;
      P.forEach(function (x, i) { var im = I[i];
        if (im && im.naturalWidth) { var sr = pw / ph, iw = im.naturalWidth, ih = im.naturalHeight, sw = iw, sh = iw / sr; if (sh > ih) { sh = ih; sw = ih * sr; }
          g.save(); if (!mine) g.filter = 'grayscale(1) sepia(.55) contrast(1.06)'; g.drawImage(im, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, py, pw, ph); g.restore(); }
        else { g.fillStyle = '#e2d6bb'; g.fillRect(x, py, pw, ph); }
        g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(x, py, pw, ph); });
      var box = function (x, l1, l2) { g.font = '900 34px ' + F; var w1 = g.measureText(l1).width; g.font = '700 24px ' + F; var w2 = l2 ? g.measureText(l2).width : 0; var bw = Math.min(pw - 24, Math.max(w1, w2) + 36), bh = l2 ? 96 : 60;
        g.fillStyle = cap; g.strokeStyle = ink; g.lineWidth = 4; g.fillRect(x + 12, py + 12, bw, bh); g.strokeRect(x + 12, py + 12, bw, bh);
        g.fillStyle = ink; g.font = '900 34px ' + F; g.fillText(l1, x + 30, py + 54); if (l2) { g.font = '700 24px ' + F; g.fillStyle = '#4a3a2e'; g.fillText(l2, x + 30, py + 90); } };
      var st0 = g0.before[0] === g0.before[1] ? '팽팽한 ' + scS(g0.before) : g0.before[0] < g0.before[1] ? scS(g0.before) + '로 끌려가던' : scS(g0.before) + '로 앞서던';
      box(P[0], g0.t + '′ · ' + st0, (X.quiet >= 15 ? X.quiet + '분째 골이 없던 시간' : '직전 골 ' + X.quiet + '분 뒤') + (X.sh ? ' · 슈팅 ' + X.sh[0] + ':' + X.sh[1] : ''));
      box(P[1], scS(g0.before) + ' → ' + scS(g0.after) + ' ' + X.kind, g0.og ? '상대 수비 맞고 들어간 골' : who + ' 시즌 ' + X.sGoal + '호골' + (X.brace >= 2 ? ' · 오늘 ' + X.brace + '골째' : ''));
      var wl = M.gf > M.ga ? '승' : M.gf < M.ga ? '패' : '무';
      box(P[2], '최종 ' + M.gf + '-' + M.ga + ' ' + wl, X.worth > 0 ? '이 골이 승점 +' + X.worth + '을 만들었어요' : (X.run >= 3 && M.gf >= M.ga ? X.run + '경기 무패 이어가기' : X.pos ? '경기 뒤 리그 ' + X.pos + '위' : '끝까지 싸운 골'));
      g.fillStyle = red; g.font = 'italic 900 30px Georgia,serif'; P.forEach(function (x, i) { g.fillText('0' + (i + 1), x + 4, py + ph + 48); });
      g.fillStyle = ink; var fit = function (t, x) { var z = 26; g.font = '800 ' + z + 'px ' + F; while (z > 18 && g.measureText(t).width > pw - 60) { z--; g.font = '800 ' + z + 'px ' + F; } g.fillText(t, x + 56, py + ph + 47); };   // never past the panel
      fit(g0.ast ? ln0(g0.ast) + '의 패스' + (X.sAst ? ' · 시즌 도움 ' + X.sAst + '개째' : '') : PK.why[0], P[0]);
      fit(PK.why[1], P[1]);
      fit(X.worth > 0 ? (X.worth === 2 ? '무승부를 승리로 바꾼 골' : '패배를 무승부로 바꾼 골') : PK.why[2], P[2]);
      var line = memo ? (memo.length > 30 ? memo.slice(0, 30) + '…' : memo) : (M.gf > M.ga ? '이게 우리 축구다!' : M.gf === M.ga ? '한 점이라도 챙겼다!' : '다음엔 갚아 준다!');
      g.font = '900 34px ' + F; var lines = [], cur = ''; line.split(' ').forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > 400 && cur) { lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur); lines = lines.slice(0, 3);
      var bw = Math.min(460, Math.max.apply(null, lines.map(function (t) { return g.measureText(t).width; })) + 56), bh = lines.length * 44 + 36, bx = P[2] + pw - bw - 26, by = py + ph - bh - 60;
      g.fillStyle = '#fffaf0'; g.strokeStyle = ink; g.lineWidth = 4; g.beginPath(); g.moveTo(bx + 20, by); g.lineTo(bx + bw - 20, by); g.quadraticCurveTo(bx + bw, by, bx + bw, by + 20); g.lineTo(bx + bw, by + bh - 20); g.quadraticCurveTo(bx + bw, by + bh, bx + bw - 20, by + bh); g.lineTo(bx + 90, by + bh); g.lineTo(bx + 50, by + bh + 34); g.lineTo(bx + 60, by + bh); g.lineTo(bx + 20, by + bh); g.quadraticCurveTo(bx, by + bh, bx, by + bh - 20); g.lineTo(bx, by + 20); g.quadraticCurveTo(bx, by, bx + 20, by); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = ink; lines.forEach(function (t, j) { g.fillText(t, bx + 28, by + 50 + j * 44); });
      g.fillStyle = red; g.font = '900 40px ' + F; g.fillText((M.h ? 'vs ' : '@ ') + cn(M.opp) + '  ' + M.gf + '-' + M.ga + ' ' + wl, 60, 1030);
      g.fillStyle = brown; g.font = '700 21px ' + F; g.textAlign = 'right'; g.fillText('야고비 · 그림은 상황에 맞춰 고른 재구성 장면 · 글은 경기 기록 (시즌 몇 호는 기록된 경기 기준)', W - 60, 1026); g.textAlign = 'left';
      var fn = 'match-strip-' + day(M.date) + '-' + g0.t + '.png';
      if (save) { try { cv.toBlob(function (b2) { if (!b2) return; var a = document.createElement('a'); a.href = URL.createObjectURL(b2); a.download = fn; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }, 'image/png'); } catch (e) { } return; }
      stripShow(d, c, cv.toDataURL('image/jpeg', 0.86), line, !!memo);
    }
  }
  // the on-screen strip: big picture, the manager's line editable in place (saved as the card memo), PNG on request
  var SP = { k: '', line: null };
  function stripShow(d, c, url, line, own) {
    var o = document.getElementById('d9-strip'); if (!o) { o = document.createElement('div'); o.id = 'd9-strip'; o.className = 'paper-strip'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', '골 장면 세 컷'); document.body.appendChild(o); }
    SP.k = c.k; SP.d = d; SP.c = c;
    o.innerHTML = '<div class="d9s-in"><img alt="골 장면 세 컷 만화" src="' + url + '"><div class="d9s-bar"><label>감독 대사 <input data-d9sline maxlength="30" value="' + esc(own ? line : '') + '" placeholder="' + esc(own ? '' : line) + '"></label><button type="button" class="d9-btn" data-d9sre>대사 넣기</button><span style="flex:1"></span><button type="button" class="d9-btn" data-d9ssave>⬇ PNG 저장</button><button type="button" class="d9-btn" data-d9sx aria-label="닫기">닫기</button></div></div>';
    var f = o.querySelector('[data-d9sline]'); if (f) f.focus();
  }
  function comicFlat(d, c) {
    var M = cardMatch(d, c); if (!M) return; var G = goals(M), g0 = G.filter(function (g) { return g.ours && (g.who === c.n || g.ast === c.n); }).pop(); if (!g0) return;
    var memo = (document.querySelector('textarea[data-d9memo="' + (window.CSS && CSS.escape ? CSS.escape(c.k) : c.k) + '"]') || {}).value || st(d).memo[c.k] || '';
    var W = 1800, H = 760, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var g = cv.getContext('2d'); if (!g) return;
    var F = getComputedStyle(document.body).fontFamily || 'sans-serif', paper = '#f4ead2', ink = '#1d1712', red = '#9c2b22', gold = '#d9a33a';
    g.fillStyle = paper; g.fillRect(0, 0, W, H);
    g.fillStyle = ink; g.font = '900 34px ' + F; g.fillText((M.h ? 'vs ' : '@ ') + cn(M.opp) + '  ' + M.gf + '-' + M.ga, 50, 58); g.font = '700 22px ' + F; g.fillStyle = '#6b5a44'; g.fillText(dt(M.date) + (M.comp ? ' · ' + M.comp : '') + ' · ' + (d.club || ''), 50, 92);
    var P = [[50, 120], [620, 120], [1190, 120]], pw = 560, ph = 560;
    P.forEach(function (p, i) {
      var x = p[0], y = p[1]; g.fillStyle = i === 2 ? '#f9d98a' : i === 1 ? '#f0c9a4' : '#e7dcc0'; g.fillRect(x, y, pw, ph);
      g.fillStyle = 'rgba(29,23,18,.10)'; for (var yy = y + 8; yy < y + ph; yy += 14) for (var xx = x + ((yy / 14) % 2 ? 8 : 1); xx < x + pw; xx += 14) { g.beginPath(); g.arc(xx, yy, 2.2, 0, 6.3); g.fill(); }   // halftone dots
      g.strokeStyle = ink; g.lineWidth = 8; g.strokeRect(x, y, pw, ph);
      g.fillStyle = ink; g.fillRect(x, y, 92, 54); g.fillStyle = paper; g.font = 'italic 900 34px Georgia,serif'; g.fillText('0' + (i + 1), x + 20, y + 40);
    });
    var bub = function (x, y, w, h, tail) { g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 24, y); g.lineTo(x + w - 24, y); g.quadraticCurveTo(x + w, y, x + w, y + 24); g.lineTo(x + w, y + h - 24); g.quadraticCurveTo(x + w, y + h, x + w - 24, y + h); g.lineTo(tail[0] + 30, y + h); g.lineTo(tail[0], tail[1]); g.lineTo(tail[0] - 4, y + h); g.lineTo(x + 24, y + h); g.quadraticCurveTo(x, y + h, x, y + h - 24); g.lineTo(x, y + 24); g.quadraticCurveTo(x, y, x + 24, y); g.closePath(); g.fill(); g.stroke(); };
    var wrap = function (txt, x, y, w, lh, max) { var L = '', n = 0; String(txt).split(' ').forEach(function (wd) { var t = L ? L + ' ' + wd : wd; if (g.measureText(t).width > w && L) { if (n < max) g.fillText(L, x, y + n * lh); n++; L = wd; } else L = t; }); if (L && n < max) g.fillText(L, x, y + n * lh); };
    // 01 the build-up
    var x = P[0][0], y = P[0][1]; g.fillStyle = ink; g.font = '900 44px ' + F;
    if (g0.ast) { wrap(g0.ast, x + 40, y + 180, pw - 80, 54, 2); g.font = '900 90px ' + F; g.fillStyle = red; g.fillText('→', x + 40, y + 320); g.fillStyle = ink; g.font = '900 44px ' + F; wrap(g0.who || '?', x + 40, y + 400, pw - 80, 54, 2); }
    else { g.font = '900 46px ' + F; wrap(g0.og ? '상대 자책골' : (g0.who || '?'), x + 40, y + 220, pw - 80, 56, 2); g.font = '700 30px ' + F; g.fillStyle = '#5b4c33'; g.fillText('도움 없이 혼자', x + 40, y + 340); }
    g.font = '800 26px ' + F; g.fillStyle = '#5b4c33'; g.fillText(g0.ast ? '도움 → 골' : '혼자 만든 골', x + 40, y + ph - 40);
    // 02 the goal
    x = P[1][0]; y = P[1][1]; g.fillStyle = red; g.font = '900 150px Georgia,serif'; g.fillText(g0.t + '′', x + 40, y + 230);
    g.fillStyle = ink; g.font = '900 60px ' + F; g.fillText('GOAL!', x + 44, y + 320);
    g.font = '900 54px ' + F; g.fillText(g0.before.join('-') + '  →  ' + g0.after.join('-'), x + 44, y + 420); g.font = '800 26px ' + F; g.fillStyle = '#5b4c33'; g.fillText((g0.og ? '자책골' : (g0.who || '')) + ' · 골 전 → 골 후 · 우리 점수 먼저', x + 44, y + ph - 40);
    // 03 the manager's line
    x = P[2][0]; y = P[2][1]; bub(x + 34, y + 90, pw - 68, 250, [x + 140, y + 400]);
    g.fillStyle = ink; g.font = '900 38px ' + F; wrap(memo ? '“' + (memo.length > 44 ? memo.slice(0, 44) + '…' : memo) + '”' : '“' + (g0.after[0] > g0.after[1] ? '이게 우리 축구다!' : '아직 안 끝났어!') + '”', x + 64, y + 160, pw - 128, 48, 4);
    g.fillStyle = ink; g.font = '900 46px ' + F; g.fillText('최종 ' + M.gf + '-' + M.ga + (M.gf > M.ga ? ' 승' : M.gf < M.ga ? ' 패' : ' 무'), x + 300, y + 470);
    g.font = '800 26px ' + F; g.fillStyle = '#5b4c33'; g.fillText('감독 한마디' + (memo ? '' : ' · 메모를 쓰면 바뀌어요'), x + 40, y + ph - 40);
    g.fillStyle = gold; g.fillRect(50, H - 30, 300, 6); g.fillStyle = '#6b5a44'; g.font = '700 20px ' + F; g.fillText('야고비 · 카드 앨범 · 경기 기록으로 만든 세 컷', 370, H - 22);
    try { cv.toBlob(function (b) { if (!b) return; var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'three-panel-' + day(M.date) + '.png'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }, 'image/png'); } catch (e) { }
  }

  // ═════ 15 시즌 세 장면 (올해의 순간 tab) ═════
  function cover(d, S, H) {
    css(); LA.cv = [d, S, H];
    var s = st(d), ck = d.club + '|' + (d.season || ''), U = (H.seaU || []).filter(function (c) { return c && c.t !== 'bye'; }), T = H.CARD_T || {};
    if (!U.length) return '<div class="d9 d9-cv"><h3>📕 나의 시즌 세 장면</h3><p class="d9-note">이번 시즌 카드가 생기면 세 장을 골라 시즌 표지로 남길 수 있어요.</p></div>';
    var byK = {}; U.forEach(function (c) { byK[c.k] = c; });
    var pick = (s.cover[ck] || []).slice(0, 3); while (pick.length < 3) pick.push(''); pick = pick.map(function (k) { return byK[k] ? k : ''; });
    var opts = U.slice().sort(function (a, b) { return String(a.date || '').localeCompare(String(b.date || '')); });
    var lab = function (c) { var t = T[c.t] || {}; return (t.icon || '') + ' ' + (t.ko || c.t) + ' · ' + c.n + (c.date ? ' · ' + dt(c.date).slice(5) : ''); };
    var n = pick.filter(Boolean).length;
    var slot = function (k, i) {
      var c = byK[k];
      return '<div class="d9c-s"><small style="font-weight:800;color:var(--muted)">' + ['① 시작', '② 한가운데', '③ 마무리'][i] + '</small>' + (c ? H.cardHtml(c, S, { small: true }) : '<div class="empty">카드를<br>골라요</div>')
        + '<select data-d9cv="' + i + '" aria-label="' + (i + 1) + '번째 장면"><option value="">미지정</option>' + opts.map(function (o) { return '<option value="' + esc(o.k) + '"' + (o.k === k ? ' selected' : '') + '>' + esc(lab(o)) + '</option>'; }).join('') + '</select></div>';
    };
    return '<div class="d9 d9-cv"><h3>📕 나의 시즌 세 장면<small>' + esc(d.season || '') + ' · 이번 시즌 카드 중 세 장을 골라 표지로 · 같은 카드를 다른 자리에 고르면 두 자리가 바뀌어요</small></h3>'
      + '<div class="d9c-g">' + pick.map(slot).join('') + '</div>'
      + '<div class="d9c-hd"><span class="tag' + (n === 3 ? ' ok' : '') + '">' + (n === 3 ? '표지 완성' : '미완성 표지 · ' + n + '/3') + '</span>' + (n ? '<button type="button" class="d9-btn" data-d9png="1">🖼️ 표지 PNG 받기</button>' : '') + '<small style="font-size:12px;color:var(--muted)">이 기기에만 저장 · PNG 는 누를 때만 만들어요</small></div></div>';
  }
  function coverPng(d, S, H) {
    var s = st(d), ck = d.club + '|' + (d.season || ''), byK = {}; (H.seaU || []).forEach(function (c) { byK[c.k] = c; });
    var L = (s.cover[ck] || []).map(function (k) { return byK[k]; }), T = H.CARD_T || {};
    var cv = document.createElement('canvas'); cv.width = 1500; cv.height = 920; var g = cv.getContext('2d'); if (!g) return;
    var cs = getComputedStyle(document.documentElement), col = function (v, f) { var x = cs.getPropertyValue(v).trim(); return x || f; };
    var bg = col('--bg', '#0d1117'), ink = col('--ink', '#e8ecf3'), mut = col('--muted', '#9aa4b2'), acc = col('--acc', '#e5533d'), pan = col('--panel', '#151a22'), line = col('--line', '#2a3140');
    var F = getComputedStyle(document.body).fontFamily || 'sans-serif';
    g.fillStyle = bg; g.fillRect(0, 0, 1500, 920); g.fillStyle = acc; g.fillRect(0, 0, 1500, 10);
    g.fillStyle = mut; g.font = '700 26px ' + F; g.fillText('MY SEASON · 나의 시즌 세 장면', 70, 90);
    g.fillStyle = ink; g.font = '900 64px ' + F; g.fillText((d.club || '') + '  ' + (d.season || ''), 70, 168);
    [0, 1, 2].forEach(function (i) {
      var c = L[i], x = 70 + i * 460, y = 230, w = 420, h = 610;
      g.fillStyle = pan; g.fillRect(x, y, w, h); g.strokeStyle = c ? acc : line; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
      g.fillStyle = mut; g.font = '800 24px ' + F; g.fillText(['① 시작', '② 한가운데', '③ 마무리'][i], x + 28, y + 52);
      if (!c) { g.fillStyle = mut; g.font = '600 26px ' + F; g.fillText('비어 있어요', x + 28, y + 120); return; }
      var t = T[c.t] || {};
      g.fillStyle = acc; g.font = '900 120px ' + F; g.fillText(String(c.ovr || ''), x + 28, y + 210);
      g.fillStyle = ink; g.font = '800 30px ' + F; g.fillText(((t.icon || '') + ' ' + (t.ko || c.t)).slice(0, 18), x + 28, y + 280);
      g.font = '900 40px ' + F; g.fillText(String(c.n).slice(0, 18), x + 28, y + 340);
      g.fillStyle = mut; g.font = '600 24px ' + F; var note = String(c.note || '').slice(0, 60), ln = '', yy = y + 392;
      var wrap = function (txt, max) { var ln2 = '', n2 = 0; String(txt).split(' ').forEach(function (wd) { var tr = ln2 ? ln2 + ' ' + wd : wd; if (g.measureText(tr).width > w - 56 && ln2) { if (n2 < max) g.fillText(ln2, x + 28, yy); yy += 34; n2++; ln2 = wd; } else ln2 = tr; }); if (ln2 && n2 < max) { g.fillText(ln2, x + 28, yy); yy += 34; } };
      wrap(note, 3);
      var sp = (d.squad || []).filter(function (q) { return cn(q.name) === c.n; })[0]; if (sp && c.sea === d.season && sp.apps >= 1) { g.fillStyle = ink; g.font = '800 26px ' + F; wrap(d.season + ' · ' + sp.apps + '경기 ' + (+sp.goals || 0) + '골 ' + (+sp.assists || 0) + '도움', 1); g.fillStyle = mut; g.font = '600 24px ' + F; }
      var my = s.memo[c.k]; if (my) { yy += 18; g.fillStyle = acc; g.fillRect(x + 28, yy - 26, 4, 30); g.fillStyle = ink; g.font = 'italic 600 24px ' + F; var x0 = x; x = x + 14; wrap('“' + String(my).slice(0, 90) + '”', 4); x = x0; }
      g.fillText(dt(c.date), x + 28, y + h - 34);
    });
    g.fillStyle = mut; g.font = '600 20px ' + F; g.fillText('야고비 · 카드 앨범', 70, 892);
    try { cv.toBlob(function (b) { if (!b) return; var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'season-cover-' + String(d.season || '').replace(/\W/g, '') + '.png'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }, 'image/png'); } catch (e) { }
  }

  // ═════ 18 듀오 (올해의 순간 tab) ═════
  function duo(d, S) {
    css(); var L = []; S = S || cardsS(d);
    var byN = {}; (S.list || []).forEach(function (c) { if (c && c.club === d.club && c.t !== 'bye' && c.date && c.sea === d.season) (byN[c.n] = byN[c.n] || []).push(day(c.date)); });   // one pass, this season's cards only
    var has = function (n, date) { return (byN[n] || []).some(function (cd) { var g = days(date, cd); return g != null && g >= 0 && g <= 2; }); };
    var sea = seaOf(d.gameDate || '', d);
    recs(d).forEach(function (M) { if (friendly(M.comp) || (sea && seaOf(M.date, d) !== sea)) return; goals(M).forEach(function (g) { if (!g.ours || g.og || !g.ast || !g.who || g.ast === g.who) return; if (has(g.who, M.date) && has(g.ast, M.date)) L.push({ M: M, g: g }); }); });
    L.sort(function (a, b) { return b.M.date.localeCompare(a.M.date) || b.g.t - a.g.t; });
    return '<div class="d9 d9-duo"><h3>🤝 듀오 장면<small>' + esc(d.season || '') + ' · 도움 · 득점한 두 선수가 모두 그 경기 카드를 받은 골 · ' + L.length + '개' + (L.length > 8 ? ' · 최근 8개' : '') + '</small></h3>'
      + (L.length ? '<div class="d9d-l">' + L.slice(0, 8).map(function (x) {
        return '<div class="d9d-r"><span class="d9d-min">' + esc(x.g.tx || (x.g.t + "'")) + '</span><div><div class="d9d-pair"><span class="d9d-p">' + face(d, x.g.ast) + '<span><small>도움</small><b>' + esc(x.g.ast) + '</b></span></span><span class="d9d-arw" aria-hidden="true">→</span><span class="d9d-p">' + face(d, x.g.who) + '<span><small>득점</small><b>' + esc(x.g.who) + '</b></span></span></div>'
          + '<span class="d9d-vs">' + esc(dt(x.M.date)) + ' ' + (x.M.h ? 'vs ' : '@ ') + esc(x.M.opp) + ' · 골 뒤 ' + x.g.after.join('-') + ' · 끝 ' + x.M.gf + '-' + x.M.ga + '</span></div>' + rpt(x.M) + '</div>';
      }).join('') + '</div>' : '<p class="d9-note">아직 없어요. 경기를 처음부터 본 경기에서 도움 · 득점한 두 선수가 모두 그 경기 카드를 받으면 생겨요.</p>') + '</div>';
  }

  // ═════ 17 다음 카드 추적 (앨범 tab) ═════
  // The season targets of app.js cardsTick (same numbers, same keys) — the engine still decides; this only shows the distance.
  var TG = [['fg', 'goals', 1, '시즌 첫 골', '골'], ['g5', 'goals', 5, '5골 돌파', '골'], ['rg10', 'goals', 10, '시즌 10골', '골'], ['rg20', 'goals', 20, '시즌 20골', '골'], ['rg30', 'goals', 30, '시즌 30골', '골'],
    ['a5', 'assists', 5, '5도움 돌파', '도움'], ['ra10', 'assists', 10, '시즌 10도움', '도움'], ['ra20', 'assists', 20, '시즌 20도움', '도움'],
    ['m1', 'minutes', 1000, '1000분 돌파', '분'], ['m2', 'minutes', 2500, '2500분 돌파', '분'], ['s25', 'starts', 25, '선발 25경기', '경기'], ['zap', 'apps', 30, '30경기 출전', '경기']];
  function track(d) {
    css(); LA.tr = [d];
    var S = cardsS(d), seen = S.seen || {}, pre = (d.club || '') + '|' + (d.season || '') + '|', s = st(d), ck = d.club + '|' + (d.season || ''), on = s.track[ck] || '';
    var rows = [];
    (d.squad || []).forEach(function (p) { if (!p || !p.name || !(p.apps >= 1)) return; var n = cn(p.name);
      var best = null; TG.forEach(function (t) { var k = t[0] + '|' + pre + n, cur = +p[t[1]] || 0; if (seen[k] || cur >= t[2]) return; if (k === on || cur / t[2] >= 0.5) { var r = { k: k, n: n, p: p, t: t, cur: cur, left: t[2] - cur, pct: cur / t[2] }; if (k === on) rows.push(r); else if (!best || r.pct > best.pct) best = r; } });
      if (best && best.k !== on && !rows.some(function (r) { return r.n === n; })) rows.push(best); });
    rows.sort(function (a, b) { return (b.k === on) - (a.k === on) || b.pct - a.pct || a.left - b.left; });
    rows = rows.slice(0, 6);
    if (!rows.length) return '';
    return '<div class="d9 d9-tr"><h3>🎯 다음 카드<small>' + esc(d.season || '') + ' · 선수마다 가장 가까운 시즌 카드 + 추적 중인 것 · 추적은 목표만 표시해요 (카드는 원래 규칙대로 나와요)</small></h3><div class="d9t-l">'
      + rows.map(function (r) { var o = r.k === on; return '<div class="d9t-r' + (o ? ' on' : '') + '"><span><b>' + esc(r.n) + '</b><small>' + esc(r.t[3]) + ' · ' + r.left + r.t[4] + ' 남음</small></span><span class="d9t-bar" role="img" aria-label="' + Math.round(r.pct * 100) + '%"><i style="width:' + Math.round(r.pct * 100) + '%"></i></span><span class="d9t-n">' + r.cur + '/' + r.t[2] + '</span><button type="button" class="d9-btn' + (o ? ' p' : '') + '" data-d9tr="' + esc(o ? '' : r.k) + '" aria-pressed="' + o + '">' + (o ? '해제' : '추적') + '</button></div>'; }).join('')
      + '</div></div>';
  }

  // ═════ 20 원정 부진 진단서 (기록실 › 팀 기록) ═════
  var AW = { sel: '' };
  function away(d) {
    css(); LA.aw = [d];
    var R = recs(d).filter(function (M) { return !friendly(M.comp); }), grp = {};
    R.forEach(function (M) { var k = seaOf(M.date, d) + '|' + M.comp + '|' + M.opp; (grp[k] = grp[k] || { h: [], a: [], sea: seaOf(M.date, d), comp: M.comp, opp: M.opp })[M.h ? 'h' : 'a'].push(M); });
    // one home + one away in the same season · competition (a second meeting at one ground needs its round to pair it: left out)
    var P = Object.keys(grp).map(function (k) { return grp[k]; }).filter(function (g) { return g.h.length === 1 && g.a.length === 1; }).sort(function (a, b) { return String(b.a[0].date > b.h[0].date ? b.a[0].date : b.h[0].date).localeCompare(a.a[0].date > a.h[0].date ? a.a[0].date : a.h[0].date); });
    if (!P.length) return '';   // cut-v1 (12-11): no pair yet → no box (it only explained itself)
    var id = function (g) { return g.sea + '|' + g.comp + '|' + g.opp; }, G = P.filter(function (g) { return id(g) === AW.sel; })[0] || P[0];
    var h = G.h[0], a = G.a[0];
    var stat = function (M, k) { var x = M.h ? M.r.hStats : M.r.aStats; return x && x[k] != null && !isNaN(+x[k]) ? +x[k] : null; };
    var fc = function (M) { var G2 = goals(M).filter(function (g) { return !g.ours; }); if (G2.length) return G2[0].tx || (G2[0].t + "'"); if (M.ga === 0) return '무실점'; return '미확인'; };
    var diff = function (x, y, dp) { if (x == null || y == null) return '<td>—</td>'; var v = +(y - x).toFixed(dp); return '<td class="' + (v < 0 ? 'dn' : v > 0 ? 'up' : '') + '">' + (v > 0 ? '+' : '') + v.toFixed(dp) + '</td>'; };
    var sh = [stat(h, 'TotalShots'), stat(a, 'TotalShots')], xg = [stat(h, 'ExpectedGoals'), stat(a, 'ExpectedGoals')];
    var f1 = function (v, dp) { return v == null ? '미확인' : (+v).toFixed(dp); };
    var sum = [];
    if (sh[0] != null && sh[1] != null && sh[1] !== sh[0]) sum.push('슈팅 ' + Math.abs(sh[1] - sh[0]) + '회 ' + (sh[1] < sh[0] ? '감소' : '증가'));
    if (xg[0] != null && xg[1] != null && Math.abs(xg[1] - xg[0]) >= 0.05) sum.push('기대 득점 ' + Math.abs(xg[1] - xg[0]).toFixed(1) + ' ' + (xg[1] < xg[0] ? '감소' : '증가'));
    var opt = function (g) { return '<option value="' + esc(id(g)) + '"' + (g === G ? ' selected' : '') + '>' + esc(g.opp + ' · ' + g.sea + ' · ' + (g.comp || '대회 ?')) + '</option>'; };
    return '<div class="d9 d9a d9-aw"><h3>🧾 홈 · 원정 비교<small>같은 상대 · 같은 시즌 · 같은 대회의 홈과 원정 · 차이는 원정 − 홈</small></h3>'
      + '<div class="d9a-top"><label style="font-size:12.5px;font-weight:700">비교할 상대 <select data-d9aw="1">' + P.map(opt).join('') + '</select></label><small style="font-size:12px;color:var(--muted)">' + P.length + '쌍</small></div>'
      + '<p class="d9a-sum">' + esc(G.opp) + '전 · ' + (sum.length ? '홈 대비 원정에서 ' + sum.join(' · ') : (sh[0] == null || sh[1] == null || xg[0] == null || xg[1] == null ? '슈팅 · 기대 득점 기록이 없는 경기가 있어요' : '홈과 원정 차이가 크지 않아요')) + '</p>'
      + '<table><thead><tr><th>항목</th><th>홈</th><th>원정</th><th>원정 − 홈</th></tr></thead><tbody>'
      + '<tr><td>경기일</td><td>' + esc(dt(h.date)) + '</td><td>' + esc(dt(a.date)) + '</td><td>—</td></tr>'
      + '<tr><td>스코어 (우리 먼저)</td><td>' + h.gf + '-' + h.ga + '</td><td>' + a.gf + '-' + a.ga + '</td>' + diff(h.gf - h.ga, a.gf - a.ga, 0).replace('<td', '<td title="골 득실 차이"') + '</tr>'
      + '<tr><td>우리 팀 슈팅</td><td>' + f1(sh[0], 0) + '</td><td>' + f1(sh[1], 0) + '</td>' + diff(sh[0], sh[1], 0) + '</tr>'
      + '<tr><td>우리 팀 기대 득점</td><td>' + f1(xg[0], 2) + '</td><td>' + f1(xg[1], 2) + '</td>' + diff(xg[0], xg[1], 2) + '</tr>'
      + '<tr><td>첫 실점</td><td>' + esc(fc(h)) + '</td><td>' + esc(fc(a)) + '</td><td>—</td></tr>'
      + '</tbody></table><p class="d9-note">무실점 = 실점 0 으로 끝난 경기 · 미확인 = 실점은 있지만 몇 분인지 남지 않은 경기 (처음부터 본 경기만 분이 남아요) · 진행 중인 경기와 친선 경기는 빼요.</p></div>';
  }

  // ═════ 진열장 (mod-cabinet) asks for the pinned card ═════
  function pinOf(d, n) { try { return st(d).pin[n] || ''; } catch (e) { return ''; } }

  // ═════ events ═════
  var ok = function (b, t) { var o = b && b.parentNode && b.parentNode.querySelector('.d9m-ok'); if (o) { o.textContent = t; setTimeout(function () { if (o) o.textContent = ''; }, 2500); } };
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return; var d = (Y.state && Y.state.data) || null; if (!d) return;
    var b;
    if ((b = t.closest('[data-d9pin]'))) { var s = st(d), n = b.getAttribute('data-n'), k = b.getAttribute('data-d9pin'); if (s.pin[n] === k) delete s.pin[n]; else s.pin[n] = k; var taP = b.closest('.d9-cx') && b.closest('.d9-cx').querySelector('textarea[data-d9memo]'); if (taP && taP.value.trim() && taP.value.trim() !== (s.memo[k] || '')) s.memo[k] = taP.value.trim().slice(0, 300); put(d, s); if (LA.cx) redraw('cx', cardx); return; }
    if ((b = t.closest('[data-d9memosave]'))) { var s2 = st(d), k2 = b.getAttribute('data-d9memosave'), ta = document.querySelector('textarea[data-d9memo="' + (window.CSS && CSS.escape ? CSS.escape(k2) : k2) + '"]'); if (!ta) return; var v = ta.value.trim(); if (v) s2.memo[k2] = v.slice(0, 300); else delete s2.memo[k2]; put(d, s2); ok(b, '저장했어요'); return; }
    if ((b = t.closest('[data-d9tr]'))) { var s3 = st(d), ck = d.club + '|' + (d.season || ''), v3 = b.getAttribute('data-d9tr'); if (v3) s3.track[ck] = v3; else delete s3.track[ck]; put(d, s3); redraw('tr', track); return; }
    if (t.closest('[data-d9sx]') || t.id === 'd9-strip') { var o9 = document.getElementById('d9-strip'); if (o9) o9.remove(); SP.line = null; return; }
    if (t.closest('[data-d9sre]') || t.closest('[data-d9ssave]')) { var inp = document.querySelector('[data-d9sline]'), v9 = inp ? inp.value.trim() : ''; if (SP.c) { SP.line = v9 || null; if (v9) { var s9 = st(SP.d); s9.memo[SP.c.k] = v9; put(SP.d, s9); var ta = document.querySelector('textarea[data-d9memo="' + (window.CSS && CSS.escape ? CSS.escape(SP.c.k) : SP.c.k) + '"]'); if (ta) ta.value = v9; } comicPng(SP.d, SP.c, !!t.closest('[data-d9ssave]')); } return; }
    if ((b = t.closest('[data-d9comic]'))) { var S9 = cardsS(d), c9 = (S9.list || []).filter(function (x) { return x && x.k === b.getAttribute('data-d9comic'); })[0]; if (c9) comicPng(d, c9); return; }
    if ((b = t.closest('[data-d9png]'))) { if (LA.cv) coverPng(LA.cv[0], LA.cv[1], LA.cv[2]); return; }
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t.getAttribute) return; var d = (Y.state && Y.state.data) || null; if (!d) return;
    var i = t.getAttribute('data-d9cv');
    if (i != null && LA.cv) { var s = st(d), ck = d.club + '|' + (d.season || ''), P = (s.cover[ck] || []).slice(0, 3); while (P.length < 3) P.push(''); var v = t.value, j = P.indexOf(v);
      if (v && j >= 0 && j !== +i) P[j] = P[+i];   // picking a card already in another place swaps the two
      P[+i] = v; s.cover[ck] = P; put(d, s); redraw('cv', cover); return; }
    if (t.getAttribute('data-d9aw') != null) { AW.sel = t.value; redraw('aw', away); var f = document.querySelector('[data-d9aw]'); if (f) f.focus(); return; }
  });

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var o = document.getElementById('d9-strip'); if (o) { o.remove(); SP.line = null; e.stopPropagation(); } } else if (e.key === 'Enter' && e.target && e.target.hasAttribute && e.target.hasAttribute('data-d9sline')) { var b = document.querySelector('[data-d9sre]'); if (b) b.click(); } }, true);
  Y.mods.desk9 = { _strip: comicPng, cardx: cardx, cover: cover, duo: duo, track: track, away: away, pinOf: pinOf, _goals: goals, _recs: recs };
})();
