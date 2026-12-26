/* Yagobi v5.23 — 📜 선수 커리어 타임라인: one player's story from his first season to now.
   Two parts with a clear line between them:
   · 📼 세이브 이전 — what the game itself keeps (PastRecords in the mod): every club's season totals (youth teams, loans,
     earlier clubs), the game's own dated career milestones when it gives them, and moments found from the numbers
     (first loan, first fee, first 20-goal season, 100 career goals). No dates or opponents for single games: the game has none.
   · 🎬 야고비 기록 — what 야고비 saw itself, game by game (the ledger app.js keeps: club debut, first goal, hat-tricks,
     9+ ratings, club milestones, a new legend grade) plus the cards, the signing and the departure.
   Opened from 선수 정보 › 🏅 커리어 (compact) and from 레전드관 (wide, 📜 커리어 타임라인). Nothing here writes. */
(function(){
'use strict';
function fmtPos642(p){return window.YG.fm642 ? window.YG.fm642(p):p;}
var Y = window.YG;if(!Y || !window.YG_CT)return;
var H = window.YG_CT(),esc = H.esc,num = H.num,cn = H.cleanName;

  var CSS = '.ct{--ct-pre:rgba(var(--uin28r, 148, 163, 184), .42);--ct-live:var(--acc,var(--uic5_15_1, #34c38f));font-variant-numeric:tabular-nums}'
+ '.ct h4{margin:0;font-size:13px;font-weight:650}.ct small{color:var(--faint)}'
+ '.ct-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(64px,1fr));gap:4px;margin:0 0 10px}'
+ '.ct-k{background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:6px 8px;text-align:center;min-width:0}'
+ '.ct-k b{display:block;font-size:17px;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ct-k span{font-size:11px;color:var(--faint)}'
+ '.ct-k.tier b{font-size:14px}'
+ '.ct-lane{border:1px solid var(--line);border-radius:10px;padding:8px 10px 6px;margin-bottom:10px;background:var(--panel)}'
+ '.ct-lt{display:flex;justify-content:space-between;gap:8px;font-size:11px;color:var(--faint);margin-bottom:4px;flex-wrap:wrap}'
+ '.ct-lg{display:flex;gap:10px}.ct-sw{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px;vertical-align:-1px}'
+ '.ct-bars{position:relative;display:flex;align-items:flex-end;gap:3px;height:92px;padding-top:16px}'
+ '.ct-col{flex:1;min-width:0;max-width:120px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:2px}'
+ '.ct-col i{display:block;width:100%;border-radius:3px 3px 0 0;background:var(--ct-pre)}'
+ '.ct-col.live i{background:var(--ct-live)}.ct-col.loan i{background:repeating-linear-gradient(45deg,var(--ct-pre) 0 3px,transparent 3px 6px);border:1px solid var(--ct-pre);border-bottom:0}'
+ '.ct-col b{font-size:10px;font-weight:650;color:var(--muted)}.ct-col em{font-style:normal;font-size:9.5px;color:var(--faint);white-space:nowrap}'
+ '.ct-col u{text-decoration:none;font-size:10px;height:13px;line-height:13px}'
+ '.ct-split{position:absolute;top:0;bottom:0;border-left:2px dashed var(--ct-live)}.ct-split span{position:absolute;top:-2px;left:4px;font-size:10px;font-weight:650;color:var(--ct-live);white-space:nowrap}'
+ '.ct-split.r span{left:auto;right:4px}'
+ '.ct-sec{border:1px solid var(--line);border-radius:10px;background:var(--panel);overflow:hidden;margin-bottom:10px}'
    + '.ct-sh{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid var(--line);flex-wrap:wrap}'
    + '.ct-tag{font-size:11px;padding:1px 7px;border-radius:4px;font-weight:600;background:var(--soft);color:var(--muted)}.ct-tag.live{background:rgba(var(--acc-rgb,52,195,143),.14);color:var(--ct-live)}'
    + '.ct-sh .ct-note{margin-left:auto;font-size:11px;color:var(--faint)}'
    + '.ct table{width:100%;border-collapse:collapse;font-size:13px}.ct th{font-size:11px;font-weight:550;color:var(--faint);text-align:right;padding:5px 8px;border-bottom:1px solid var(--line)}'
    + '.ct td{height:30px;padding:0 8px;text-align:right;border-bottom:1px solid var(--hair,var(--line))}.ct th:nth-child(-n+2),.ct td:nth-child(-n+2){text-align:left}'
    + '.ct td.ct-cl{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px}.ct td.ct-cl .logo{width:16px;height:16px;vertical-align:-3px;margin-right:4px}.ct td.mu{color:var(--faint)}'
    + '.ct tr.ours td.ct-cl{color:var(--ct-live)}'
    + '.ct-chip{display:inline-block;font-size:11px;font-weight:600;padding:1px 6px;border-radius:4px;white-space:nowrap}'
    + '.ct-chip.fee{background:rgba(var(--uic2_15_1r, 232, 163, 61), .14);color:var(--warn,var(--uic2_15_1, #e8a33d))}.ct-chip.loan{background:rgba(var(--uic8_13_1r, 91, 155, 213), .14);color:var(--uic8_13_1, #5b9bd5)}.ct-chip.yth{background:var(--soft);color:var(--muted)}'
    + '.ct-auto{display:flex;flex-wrap:wrap;gap:5px;padding:8px 12px;border-top:1px solid var(--line)}.ct-auto>small{width:100%;font-size:11px}'
    + '.ct-pill{background:var(--soft);border:1px solid var(--line);border-radius:6px;padding:3px 7px;font-size:12px}.ct-pill em{font-style:normal;color:var(--faint);margin-right:4px}'
    + '.ct-miss{padding:7px 12px;font-size:11px;color:var(--faint);border-top:1px solid var(--line);background:var(--soft)}'
    + '.ct-tl{padding:2px 12px 8px}.ct-sea{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;padding:9px 0 3px;font-size:12px;color:var(--faint)}'
    + '.ct-sea b{color:var(--ct-live);font-size:12px}.ct-sea .tr-pic{width:16px;height:16px;vertical-align:-3px}'
    + '.ct-ev{display:grid;grid-template-columns:62px 24px 1fr auto;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--hair,var(--line))}'
    + '.ct-ev:last-child{border-bottom:0}.ct-dt{font-size:11px;color:var(--faint)}'
    + '.ct-ic{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:12px;background:var(--soft)}'
    + '.ct-ic.g{background:rgba(var(--acc-rgb,52,195,143),.15)}.ct-ic.a{background:rgba(var(--uic2_15_1r, 232, 163, 61), .16)}.ct-ic.m{background:rgba(var(--uic11_14_2r, 198, 120, 221), .18)}.ct-ic.i{background:rgba(var(--uic8_13_1r, 91, 155, 213), .15)}'
    + '.ct-et{font-weight:600;font-size:13px;line-height:1.3}.ct-ed{font-size:11px;color:var(--muted);line-height:1.3}'
    + '.ct-fm{font-size:9.5px;font-weight:700;padding:0 4px;border-radius:3px;background:var(--soft);color:var(--faint);margin-left:4px;vertical-align:1px}'
    + '.ct-sc{font-size:11px;font-weight:650;background:var(--soft);padding:2px 6px;border-radius:4px}.ct-sc.W{color:var(--ok)}.ct-sc.L{color:var(--bad)}'
    + '.ct-bd{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--muted);margin:2px 0 10px}.ct-bd i{flex:1;border-top:1px dashed var(--line)}.ct-bd b{color:var(--ct-live)}'
    + '.ct-more{display:block;width:100%;margin-top:4px}'
    + '.ct-mini{display:grid;grid-template-columns:1fr 1fr;gap:4px}.ct-mini>small{grid-column:1/-1}.ct-mini .ct-pill{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.ct-mini>button{grid-column:1/-1}'
    + '.ct-kpis.n5{grid-template-columns:repeat(5,minmax(0,1fr))}.ct-kpis.n7{grid-template-columns:repeat(7,minmax(0,1fr))}'
    + '.ct-all{display:block;width:100%;padding:9px;border-radius:8px;border:1px solid rgba(var(--acc-rgb,52,195,143),.5);background:rgba(var(--acc-rgb,52,195,143),.12);color:var(--ink);font-weight:650;cursor:pointer}.ct-all:hover{background:rgba(var(--acc-rgb,52,195,143),.2)}'
    + '.ct-top .ct-ev.pre .ct-et{color:var(--muted)}.ct-top{margin-bottom:8px}'
    + '.ct-ov{z-index:100000}.ct td,.ct th{background:none!important}'
    + '.ct-tally{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));border-bottom:1px solid var(--line)}.ct-tally span{text-align:center;padding:6px 2px;border-right:1px solid var(--line)}.ct-tally span:last-child{border-right:0}'
    + '.ct-tally b{display:block;font-size:15px}.ct-tally small{font-size:11px}'
    + '.ct-empty{padding:12px;font-size:12px;color:var(--faint)}'
    + '.ct-head{display:flex;align-items:center;gap:12px;margin-bottom:10px;padding-right:34px}.ct-head .face{width:54px;height:54px;border-radius:50%}'
    + '.ct-head h2{margin:0;font-size:20px}.ct-head p{margin:2px 0 0;font-size:12px;color:var(--muted)}'
    + '.ct-wide .ct-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;align-items:start}'
    + '.ct-box.tw-box{width:min(1180px,100%)}'
    + '@media (max-width:860px){.ct-wide .ct-cols{grid-template-columns:1fr}}';
  function css() { if (document.getElementById('ct-css')) return; var s = document.createElement('style'); s.id = 'ct-css'; s.textContent = CSS; document.head.appendChild(s); }

  var TIER_KO = {}; (H.LG_TIERS || []).forEach(function (t) { TIER_KO[t[1]] = t[2]; });
  function seaY(s) { return H.seasonSortKey(s); }
  function calYear(d) { return /^\d{4}$/.test(String(d.season || '')); }
  function seaOf(d, date) { return calYear(d) ? String(date || '').slice(0, 4) : H.lfSeasonOf(date); }
  function seaLabel(d, y) { if (calYear(d)) return String(y); var n = String((+y + 1) % 100); return y + '/' + (n.length < 2 ? '0' + n : n); }
  function shortSea(s) { var m = String(s || '').match(/^(\d{4})\/(\d{2,4})$/); return m ? m[1].slice(2) + '/' + m[2].slice(-2) : String(s || ''); }
  function dshort(iso) { var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[1].slice(2) + '.' + m[2] + '.' + m[3] : ''; }
  function youth(club) { return /\b(U ?\d{2}|B팀|II|Reserves?|Youth|Academy)\b|유스|리저브|U\d{2}/i.test(String(club || '')); }
  function feeText(f) { f = String(f || '').trim(); if (!f || /^[-–0]$/.test(f) || /loan|임대/i.test(f)) return ''; if (/free|자유/i.test(f)) return '자유 이적'; return f; }

  function pastPlayer(d, id, n) {
    var P = H.pastOf(d); if (!P) return null;
    return (P.players || []).filter(function (x) { return (id != null && x.id === id) || cn(x.name) === n; })[0] || null;
  }

  // Everything one timeline shows, worked out once.
  function model(d, k) {
    var all = H.lgAll(d), p = all.filter(function (x) { return x.k === k; })[0];
    if (!p) return null;
    var n = cn(p.n), id = p.id, PP = pastPlayer(d, id, n), club = d.club;
    var ys = p.seasons.filter(function (s) { return !(p.pre && p.pre[s]); });
    var firstY = ys.length ? seaY(ys[0]) : seaY(d.season);
    var C = H.ctAll(d), led = (C.p[k] || []).concat(id != null ? (C.p['n' + n] || []) : []);
    var oursRow = function (r) { return r.clubId != null && d.clubId != null ? r.clubId === d.clubId : cn(r.club) === cn(club) || String(r.club || '').indexOf(club + ' ') === 0; };
    // ── before: every club from the game's history, or (older data) only our own seasons from it
    var pre = [], thin = false;
    if (PP && PP.c && PP.c.length) pre = PP.c.map(function (r) { return { s: r[0], y: +r[1], club: r[2] || '', clubId: r[3], a: +r[4] || 0, g: +r[5] || 0, x: +r[6] || 0, r: r[7], fee: r[8], loan: !!r[9] }; });
    else { thin = true; p.seasons.filter(function (s) { return p.pre && p.pre[s]; }).forEach(function (s) { var v = p.rows[s] || []; pre.push({ s: s, y: seaY(s), club: club, a: v[0] || 0, g: v[1] || 0, x: v[2] || 0, r: v[3] }); }); }
    pre.forEach(function (r) { r.ours = oursRow(r); });
    var later = pre.filter(function (r) { return r.y >= firstY && !r.ours; });  // loans away while 야고비 followed him
    pre = pre.filter(function (r) { return r.y < firstY; }).sort(function (a, b) { return a.y - b.y || (a.loan ? 1 : 0) - (b.loan ? 1 : 0); });
    // ── moments found from the numbers
    var auto = [], cg = 0, ca = 0, seen10 = 0, seen20 = 0, lastClub = null, loans = 0, best = null;
    pre.forEach(function (r, i) {
      var S = shortSea(r.s || seaLabel(d, r.y));
      if (i === 0) auto.push([S, youth(r.club) ? '🌱' : '🌱', (youth(r.club) ? '유스 · ' : '프로 첫 시즌 · ') + r.club]);
      else if (r.loan) auto.push([S, '✈️', (loans ? '임대 · ' : '첫 임대 · ') + r.club]);
      else if (lastClub && cn(r.club) !== cn(lastClub) && !(youth(lastClub) && cn(lastClub).indexOf(cn(r.club)) === 0)) auto.push([S, r.ours ? '🏠' : '🔁', (r.ours ? club + ' 입단' : r.club + ' 이적') + (feeText(r.fee) ? ' ' + feeText(r.fee) : '')]);
      else if (lastClub && youth(lastClub) && !youth(r.club)) auto.push([S, '🎓', '1군 승격 · ' + r.club]);
      if (r.loan) loans++; else lastClub = r.club;
      if (!seen10 && r.g >= 10 && r.g < 20) { seen10 = 1; auto.push([S, '🎯', '첫 두 자릿수 골 · ' + r.g + '골']); }
      if (!seen20 && r.g >= 20) { seen20 = 1; seen10 = 1; auto.push([S, '🔥', '첫 20골 시즌 · ' + r.g + '골']); }
      [50, 100, 150, 200, 250, 300].forEach(function (m) { if (cg < m && cg + r.g >= m) auto.push([S, '💯', '통산 ' + m + '골']); });
      [100, 200, 300, 400, 500].forEach(function (m) { if (ca < m && ca + r.a >= m) auto.push([S, '🧱', '통산 ' + m + '경기']); });
      cg += r.g; ca += r.a;
      if (r.g >= 5 && (!best || r.g > best.g)) best = r;
    });
    if (best && pre.length >= 3) auto.push([shortSea(best.s || seaLabel(d, best.y)), '⭐', '최고 시즌 · ' + best.club + ' ' + best.g + '골']);
    auto.sort(function (a, b) { return seaY(a[0].length <= 5 ? '20' + a[0] : a[0]) - seaY(b[0].length <= 5 ? '20' + b[0] : b[0]); });
    // ── the game's dated milestones (when the mod could read them)
    var since = C.since && seaOf(d, C.since) && seaY(seaOf(d, C.since)) >= firstY ? C.since : seaLabel(d, firstY) && (calYear(d) ? firstY + '-01-01' : firstY + '-07-01');
    var fm = (PP && PP.m || []).map(function (m) { return { date: m[0] || '', text: m[2] || '', sub: m[3] || '', cat: m[1] || '', club: m[4] || '', club2: m[5] || '', tr: !!m[6] }; }).filter(function (m) { return m.text; });
    var fmPre = fm.filter(function (m) { return m.date && m.date < since; }), fmLive = fm.filter(function (m) { return !m.date || m.date >= since; });
    // ── 야고비's own moments
    var ev = [], seenK = {};
    led.forEach(function (e) { var key = e[0] + e[1] + e[2]; if (seenK[key]) return; seenK[key] = 1; ev.push({ date: e[0], kind: e[1], val: e[2], opp: e[3], sc: e[4], home: e[5], res: e[6], comp: e[7], mins: e[8] }); });
    try { H.cardsAll(d).list.forEach(function (c) { var T = H.CARD_T[c.t]; if (c.n === n && c.club === club && T && T.rar >= 4 && c.date) ev.push({ date: String(c.date).slice(0, 10), kind: 'card', t: c.t, T: T, note: c.note }); }); } catch (e) { }
    var join = null; try { join = H.loadJson(H.dkLedgerKey(d), { list: [] }).list.filter(function (x) { return x.n === n && x.club === club; })[0]; } catch (e) { }
    if (join && join.date) ev.push({ date: String(join.date).slice(0, 10), kind: 'join', from: join.from, fee: join.loan ? '임대' : join.free || !join.amount ? '자유 이적' : join.fee });
    var gone = null; try { var S = H.lgStore(d); gone = S.g[k] || S.g['n' + n]; } catch (e) { }
    if (gone && gone.date) ev.push({ date: String(gone.date).slice(0, 10), kind: 'left', to: gone.to, fee: gone.loan ? '임대' : gone.free ? '자유 이적' : gone.fee });
    fmLive.forEach(function (m) {
      if (m.tr && ev.some(function (e) { return (e.kind === 'join' || e.kind === 'left') && Math.abs(Date.parse(e.date) - Date.parse(m.date)) < 864e6; })) return;
      ev.push({ date: m.date, kind: 'fm', text: m.text, sub: m.sub, cat: m.cat });
    });
    ev.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    // ── seasons with 야고비 (ours) and the loans away
    var live = ys.map(function (s) { var v = p.rows[s] || []; return { s: s, y: seaY(s), a: v[0] || 0, g: v[1] || 0, x: v[2] || 0, r: v[3], tr: p.trophies.filter(function (t) { return t.s === s; }) }; });
    later.forEach(function (r) { live.push({ s: r.s || seaLabel(d, r.y), y: r.y, a: r.a, g: r.g, x: r.x, r: r.r, away: r.club, loan: r.loan, tr: [] }); });
    live.sort(function (a, b) { return b.y - a.y; });
    // ── totals: the whole career when the game gave every club, else this club
    var T = { a: 0, g: 0, x: 0, ra: 0, rs: 0 }, addT = function (r) { T.a += r.a; T.g += r.g; T.x += r.x; if (r.r > 0 && r.a > 0) { T.ra += r.a; T.rs += r.r * r.a; } };
    pre.forEach(addT); live.forEach(addT);
    var clubs = {}; pre.concat(later).forEach(function (r) { if (r.club && !youth(r.club)) clubs[cn(r.club)] = 1; }); clubs[cn(club)] = 1;
    var tier = H.lgTier(p), honours = PP && PP.h && PP.h[0] != null ? PP.h[0] : null;
    // ── bars: goals a season, oldest first
    var by = {};
    pre.forEach(function (r) { var b = by[r.y] || (by[r.y] = { y: r.y, g: 0, k: 'pre', ic: '' }); b.g += r.g; if (r.loan && b.k === 'pre') b.k = 'loan'; });
    live.forEach(function (r) { var b = by[r.y] || (by[r.y] = { y: r.y, g: 0, k: 'live', ic: '' }); b.g += r.g; if (!r.away) b.k = 'live'; });
    var bars = Object.keys(by).map(function (y) { return by[y]; }).sort(function (a, b) { return a.y - b.y; }).slice(-14);
    auto.forEach(function (x) { bars.forEach(function (b) { if (!b.ic && shortSea(seaLabel(d, b.y)) === x[0] && x[1] !== '⭐') b.ic = x[1]; }); });
    var icOf = { hat: '🎩', debut: '🏠', fgoal: '⚽', goals: '💯', tier: '👑', join: '✍️' };
    ev.forEach(function (e) { var ic = icOf[e.kind]; if (!ic) return; var y = seaY(seaOf(d, e.date)); bars.forEach(function (b) { if (b.y === y && (!b.ic || e.kind === 'tier')) b.ic = ic; }); });
    return { p: p, n: n, id: id, PP: PP, pre: pre, thin: thin, auto: auto, fmPre: fmPre, ev: ev, live: live, firstY: firstY, since: since, T: T, clubs: Object.keys(clubs).length, tier: tier, honours: honours, bars: bars, pastOff: !H.pastOf(d), pos: p.pos, age: p.age };
  }

  // ── pieces
  function kpis(d, M, wide) {
    var r = M.T.ra ? M.T.rs / M.T.ra : null, cells = [[M.T.a, '경기'], [M.T.g, '골'], [M.T.x, '도움'], [r ? num(r, 2) : '–', '평균 평점']];
    if (wide) cells.push([M.honours != null ? M.honours : M.p.trophies.length, M.honours != null ? '우승' : '우승 (우리 팀)'], [M.clubs, '클럽']);
    if (M.tier) cells.push([esc(M.tier[2]), '등급', 'tier']);
    return '<div class="ct-kpis n' + cells.length + '">' + cells.map(function (c) { return '<div class="ct-k' + (c[2] ? ' ' + c[2] : '') + '"><b>' + c[0] + '</b><span>' + c[1] + '</span></div>'; }).join('') + '</div>';
  }
  function lane(d, M) {
    var B = M.bars; if (!B.length) return '';
    var max = Math.max.apply(null, B.map(function (b) { return b.g; }).concat([1])), cut = -1;
    B.forEach(function (b, i) { if (cut < 0 && b.y >= M.firstY) cut = i; });
    var cols = B.map(function (b) { return '<div class="ct-col ' + b.k + '"><b>' + b.g + '</b><i style="height:' + Math.max(2, Math.round(b.g / max * 52)) + 'px"></i><em>' + esc(shortSea(seaLabel(d, b.y))) + '</em><u>' + (b.ic || '') + '</u></div>'; }).join('');
    var split = cut > 0 ? '<div class="ct-split' + (cut > B.length * .6 ? ' r' : '') + '" style="left:calc(' + (cut / B.length * 100).toFixed(2) + '% - 1px)"><span>' + (cut > B.length * .6 ? '야고비 연결 ▶' : '▶ 야고비 연결') + '</span></div>' : '';
    return '<div class="ct-lane"><div class="ct-lt"><span>시즌별 골 · 커리어 흐름</span><span class="ct-lg"><span><i class="ct-sw" style="background:var(--ct-pre)"></i>FM 기록</span><span><i class="ct-sw" style="background:repeating-linear-gradient(45deg,var(--ct-pre) 0 2px,transparent 2px 4px)"></i>임대</span><span><i class="ct-sw" style="background:var(--ct-live)"></i>야고비 기록</span></span></div><div class="ct-bars">' + cols + split + '</div></div>';
  }
  function preSec(d, M, compact) {
    var span = M.pre.length ? shortSea(M.pre[0].s || seaLabel(d, M.pre[0].y)) + ' – ' + shortSea(M.pre[M.pre.length - 1].s || seaLabel(d, M.pre[M.pre.length - 1].y)) + ' · ' + M.pre.length + '줄' : '';
    var head = '<div class="ct-sh"><h4>📼 세이브 이전</h4><span class="ct-tag">FM 선수 기록 · 시즌 합계</span><span class="ct-note">' + esc(span) + '</span></div>';
    if (!M.pre.length && !M.fmPre.length) {
      var why = M.pastOff ? '대시보드의 "지난 기록 불러오기"를 확인하면 FM에 남은 이 선수의 지난 시즌(다른 클럽 · 임대 · 유스 포함)을 가져와요.' : M.PP ? '야고비 연결 전 기록이 없어요. 이 클럽에서 데뷔한 선수예요.' : 'FM에서 아직 이 선수의 지난 기록을 못 읽었어요. 게임이 쉴 때 조금씩 읽어요.';
      return '<div class="ct-sec">' + head + '<p class="ct-empty">' + why + '</p></div>';
    }
    var rows = M.pre.slice().reverse().map(function (r) {
      var mv = r.loan ? '<span class="ct-chip loan">임대</span>' : youth(r.club) ? '<span class="ct-chip yth">유스</span>' : feeText(r.fee) ? '<span class="ct-chip fee">' + esc(feeText(r.fee)) + '</span>' : '';
      return '<tr class="' + (r.ours ? 'ours' : '') + '"><td class="mu">' + esc(shortSea(r.s || seaLabel(d, r.y))) + '</td><td class="ct-cl">' + (r.clubId != null ? H.clubLogo(r.clubId) : '') + esc(r.club) + '</td><td>' + r.a + '</td><td>' + r.g + '</td><td>' + r.x + '</td><td>' + (r.r > 0 ? H.rtChip(r.r) : '–') + '</td><td>' + mv + '</td></tr>';
    }).join('');
    var table = M.pre.length ? '<table><thead><tr><th>시즌</th><th>클럽</th><th>경기</th><th>골</th><th>도움</th><th>평점</th><th>이동</th></tr></thead><tbody>' + rows + '</tbody></table>' : '';
    if (compact && M.pre.length > 6) table = '<details><summary class="ct-miss" style="cursor:pointer;border-top:0">시즌 표 ' + M.pre.length + '줄 펼치기</summary>' + table + '</details>';
    if (compact) {
      // One list in the narrow drawer: the game's dated milestones first where they exist, then the moments from the numbers.
      var L = M.fmPre.slice().reverse().map(function (m) { return [dshort(m.date), '📋', m.text + (m.sub ? ' · ' + m.sub : ''), 1]; }).concat(M.auto.slice().reverse().map(function (a) { return [a[0], a[1], a[2], 0]; }));
      var top = L.slice(0, 8), rest = L.length - top.length;
      var li = top.length ? '<div class="ct-auto ct-mini"><small>그때의 순간 · 📋 = 게임 기록(날짜) · 나머지는 숫자로 찾음</small>' + top.map(function (a) { return '<span class="ct-pill"><em>' + esc(a[0]) + '</em>' + a[1] + ' ' + esc(a[2]) + '</span>'; }).join('') + (rest > 0 ? '<button type="button" class="ghost sm" data-ctl="' + esc(M.p.k) + '">+' + rest + '개 더</button>' : '') + '</div>' : '';
      return '<div class="ct-sec">' + head + table + li + '<div class="ct-miss">' + (M.thin ? '지금은 이 클럽 시즌만 있어요. FM이 쉴 때 다른 클럽 · 임대 · 유스까지 읽어요. ' : '') + '이 기간은 FM에 시즌 합계만 있어요. 경기별 장면은 없어요.</div></div>';
    }
    var auto = M.auto.length ? '<div class="ct-auto"><small>숫자로 찾은 순간 · 자동</small>' + M.auto.map(function (a) { return '<span class="ct-pill"><em>' + esc(a[0]) + '</em>' + a[1] + ' ' + esc(a[2]) + '</span>'; }).join('') + '</div>' : '';
    var fm = M.fmPre.length ? '<div class="ct-auto"><small>게임이 남긴 이정표 · 날짜 있음</small>' + M.fmPre.slice(-12).reverse().map(function (m) { return '<span class="ct-pill"><em>' + esc(dshort(m.date)) + '</em>' + esc(m.text) + (m.sub ? ' · ' + esc(m.sub) : '') + '</span>'; }).join('') + '</div>' : '';
    var clubs = {}; M.pre.forEach(function (r) { var c = clubs[r.club] || (clubs[r.club] = { a: 0, g: 0, loan: r.loan }); c.a += r.a; c.g += r.g; });
    var cl = false && Object.keys(clubs).length > 1 ? '<div class="ct-auto"><small>클럽별 합계</small>' + Object.keys(clubs).map(function (c) { return '<span class="ct-pill"><em>' + esc(c) + (clubs[c].loan ? ' (임대)' : '') + '</em>' + clubs[c].a + '경기 ' + clubs[c].g + '골</span>'; }).join('') + '</div>' : '';
    var miss = '<div class="ct-miss">' + (M.thin ? '지금은 이 클럽 시즌만 있어요. 다음에 FM이 쉴 때 다른 클럽 · 임대 · 유스 시즌까지 읽어요. ' : '') + 'FM은 이 기간을 시즌 합계로만 보여줘요. 경기별 날짜 · 상대 · 장면은 없어요.</div>';
    return '<div class="ct-sec">' + head + table + auto + fm + cl + miss + '</div>';
  }
  function evRow(d, M, e) {
    var vs = e.opp ? 'vs ' + esc(e.opp) : '', mins = e.mins ? ' · ' + String(e.mins).split(',').map(function (m) { return m + "'"; }).join(' ') : '';
    var t = '', sub = vs + mins, ic = '', cls = '';
    switch (e.kind) {
      case 'debut': ic = '🏠'; cls = 'i'; t = esc(d.club) + ' 데뷔'; break;
      case 'fgoal': ic = '⚽'; cls = 'g'; t = '클럽 첫 골'; break;
      case 'hat': ic = Y.yic ? Y.yic('hat', '🎩', '해트트릭') : '🎩';   // yic-v2: jacob's own hat-trick icon (12-11)
      cls = 'g'; t = +e.val > 3 ? e.val + '골 폭발' : '해트트릭'; break;
      case 'brace': ic = '⚽'; cls = 'g'; t = '멀티골'; break;
      case 'ast3': ic = '🎯'; cls = 'a'; t = '도움 ' + e.val + '개'; break;
      case 'r9': ic = '🌟'; cls = 'a'; t = '평점 ' + num(+e.val, 1) + ' 인생 경기'; break;
      case 'apps': ic = '🧱'; cls = 'i'; t = '클럽 통산 ' + e.val + '경기'; break;
      case 'goals': ic = '💯'; cls = 'g'; t = '클럽 통산 ' + e.val + '골'; break;
      case 'tier': ic = '👑'; cls = 'm'; t = '레전드관 ' + esc(TIER_KO[e.val] || e.val) + ' 등급'; sub = '야고비 레전드 점수 기준'; break;
      case 'card': ic = e.T.icon || '🃏'; cls = 'm'; t = esc(e.T.ko) + ' 카드'; sub = esc(e.note || e.T.how || ''); break;
      case 'join': ic = '✍️'; cls = 'i'; t = esc(d.club) + ' 입단' + (e.fee ? ' · ' + esc(e.fee) : ''); sub = e.from ? esc(e.from) + '에서' : ''; break;
      case 'left': ic = '✈️'; cls = 'i'; t = (e.to ? esc(e.to) + (e.fee === '임대' ? ' 임대' : ' 이적') : '팀을 떠남') + (e.fee && e.fee !== '임대' ? ' · ' + esc(e.fee) : ''); sub = ''; break;
      case 'fm': ic = '📋'; t = esc(e.text) + '<span class="ct-fm">FM</span>'; sub = esc(e.sub || ''); break;
      default: return '';
    }
    var sc = e.sc ? '<span class="ct-sc ' + esc(e.res || '') + '">' + esc(e.sc) + '</span>' : '<span></span>';
    return '<div class="ct-ev"><span class="ct-dt">' + esc(dshort(e.date)) + '</span><span class="ct-ic ' + cls + '">' + ic + '</span><div><div class="ct-et">' + t + '</div>' + (sub ? '<div class="ct-ed">' + sub + '</div>' : '') + '</div>' + sc + '</div>';
  }
  function tally(d, M) {
    var c = function (k) { return M.ev.filter(function (e) { return e.kind === k; }).length; }, mom = 0;
    try { var V = H.votesAll(d); Object.keys(V.mom).forEach(function (q) { if (V.mom[q].club === d.club && V.mom[q].win === M.n) mom++; }); } catch (e) { }
    var T = [[c('hat'), '해트트릭'], [c('brace'), '멀티골'], [c('r9'), '평점 9+'], [mom, '팬 MOM'], [c('card'), '귀한 카드']];
    return '<div class="ct-tally">' + T.map(function (t) { return '<span><b>' + t[0] + '</b><small>' + t[1] + '</small></span>'; }).join('') + '</div>';
  }
  function liveSec(d, M, max) {
    var head = '<div class="ct-sh"><h4>🎬 야고비 기록</h4><span class="ct-tag live">경기별 · 날짜 · 상대</span><span class="ct-note">' + (M.live.length ? esc(shortSea(M.live[M.live.length - 1].s)) + ' – 지금 · ' + M.live.filter(function (r) { return !r.away; }).length + '시즌' : '') + '</span></div>';
    var minor = { brace: 1, ast3: 1 }, shown = 0, more = 0;
    var body = M.live.map(function (r) {
      var E = M.ev.filter(function (e) { return seaY(seaOf(d, e.date)) === r.y && !r.away; });
      if (E.filter(function (e) { return !minor[e.kind]; }).length >= 4) E = E.filter(function (e) { return !minor[e.kind]; }); // busy season: the big moments only
      var rowsH = E.map(function (e) { if (max && shown >= max) { more++; return ''; } shown++; return evRow(d, M, e); }).join('');
      var line = r.a + '경기 ' + r.g + '골 ' + r.x + '도움' + (r.r > 0 ? ' · 평점 ' + num(r.r, 2) : '');
      var tr = r.tr.length ? ' ' + r.tr.map(function (t) { return '<span title="' + esc(t.t) + '">' + H.compPic(t.t, 'tr-pic xs') + '</span>'; }).join('') : '';
      return '<div class="ct-sea"><b>' + esc(r.s) + (r.away ? ' · ' + esc(r.away) + (r.loan ? ' 임대' : '') : r.s === d.season ? ' · 진행 중' : '') + '</b><span>' + line + '</span>' + tr + '</div>' + (rowsH || (r.away ? '<div class="ct-ed">다른 팀에서 뛴 시즌이라 경기별 기록은 없어요 (FM 합계)</div>' : ''));
    }).join('');
    if (!M.live.length) body = '<p class="ct-empty">야고비를 켜 둔 채 경기를 치르면 이 선수의 장면이 여기 쌓여요.</p>';
    return '<div class="ct-sec">' + head + (max ? '' : tally(d, M)) + '<div class="ct-tl">' + body + '</div>' + (more ? '<button type="button" class="ghost ct-more" data-ctl="' + esc(M.p.k) + '">장면 ' + more + '개 더 · 크게 보기 ▸</button>' : '') + '</div>';
  }
  function bd(d, M, wide) {
    return '<div class="ct-bd"><i></i>🔗 <b>야고비 연결 ' + esc(seaLabel(d, M.firstY)) + '</b>' + (wide ? '왼쪽은 FM에 남은 시즌 합계, 오른쪽은 야고비가 경기마다 남긴 기록' : '위는 FM 합계 · 아래는 경기별 기록') + '<i></i></div>';
  }

  // ── 선수 정보 › 🏅 커리어 (compact, at the top of the tab)
  function drawer(d, p) {
    css();
    var k = H.lgId(p.id, p.name), M = null;
    try { M = model(d, k); if (!M) M = model(d, 'n' + cn(p.name)); } catch (e) { Y.diag && Y.diag('career', e); }
    if (!M) return '<div class="pd-sec"><h3>📜 커리어 타임라인</h3><p class="empty">이 선수가 경기에 나서면 타임라인이 시작돼요.</p></div>';
    // A summary only (jacob 12-04: the drawer is a 요약판): numbers, the season bars, the five moments that matter most
    // (two from before 야고비, three of its own), and one button to the whole timeline.
    var one = M.bars.length < 2 && !M.pre.length;   // pl-stat-v1: in a first season the window's head already has these totals and one bar is no graph
    var PRI = { tier: 9, goals: 8, hat: 7, fgoal: 6, debut: 5, join: 5, apps: 4, r9: 3, card: 2, left: 5 };
    var preTop = M.auto.filter(function (a) { return /🏠|🔁|🔥|💯|⭐/.test(a[1]); }).slice(-2);
    if (preTop.length < 2) preTop = M.auto.slice(-2);
    var liveTop = M.ev.filter(function (e) { return PRI[e.kind]; }).sort(function (x, y) { return PRI[y.kind] - PRI[x.kind] || String(y.date).localeCompare(String(x.date)); }).slice(0, one ? 8 : 3)
      .sort(function (x, y) { return String(y.date).localeCompare(String(x.date)); });
    var rows = liveTop.map(function (e) { return evRow(d, M, e).replace('class="ct-ev"', 'class="ct-ev live"'); }).join('')
      + preTop.slice().reverse().map(function (a) { return '<div class="ct-ev pre"><span class="ct-dt">' + esc(a[0]) + '</span><span class="ct-ic">' + a[1] + '</span><div><div class="ct-et">' + esc(a[2]) + '</div><div class="ct-ed">📼 세이브 이전 · FM 기록</div></div><span></span></div>'; }).join('');
    var nPre = M.pre.length, nEv = M.ev.length;
    return '<div class="pd-sec ct"><h3>📜 커리어 타임라인<small>' + (nPre ? 'FM ' + nPre + '시즌 · ' : '') + '야고비 장면 ' + nEv + '개</small></h3>' + (one ? '' : kpis(d, M, false) + lane(d, M))
      + (rows ? '<div class="ct-sec ct-top"><div class="ct-sh"><h4>핵심 순간</h4><span class="ct-note">🎬 야고비 · 📼 FM</span></div><div class="ct-tl">' + rows + '</div></div>' : '')
      + '<button type="button" class="ct-all" data-ctl="' + esc(M.p.k) + '">전체 타임라인 보기 ▸</button></div>';
  }
  // ── 레전드관 (wide overlay)
  function open(d, k) {
    css();
    var M = null; try { M = model(d, k); } catch (e) { Y.diag && Y.diag('career', e); }
    var old = document.querySelector('.ct-ov'); if (old) old.remove();
    if (!M) return;
    var html = '<div class="tw-ov ct-ov"><div class="tw-box ct-box ct ct-wide"><button type="button" class="tw-x" aria-label="닫기">✕</button>'
      + '<div class="ct-head">' + H.lgFace(M.id, M.p.n, 'face', null) + '<div><h2>' + esc(M.n) + (M.tier ? ' <span class="lg-tier t-' + M.tier[1] + '">' + esc(M.tier[2]) + '</span>' : '') + '</h2><p>' + esc([fmtPos642(M.pos), M.age ? M.age + '세' : '', M.p.cur ? d.club + ' 현역' : '', M.pre.length ? (M.pre[0].s || seaLabel(d, M.pre[0].y)).slice(0, 4) + ' 데뷔' : '', '클럽 ' + M.clubs + '곳'].filter(Boolean).join(' · ')) + '</p></div></div>'
      + kpis(d, M, true) + lane(d, M) + bd(d, M, true) + '<div class="ct-cols">' + preSec(d, M, false) + liveSec(d, M, 0) + '</div></div></div>';
    var w = document.createElement('div'); w.innerHTML = html; var ov = w.firstChild; document.body.appendChild(ov);
    ov.addEventListener('click', function (ev) { if (ev.target === ov || ev.target.closest('.tw-x')) setTimeout(function () { ov.remove(); }, 0); });
  }
  Y.mods.career = { drawer: drawer, open: open, model: model };
})();
