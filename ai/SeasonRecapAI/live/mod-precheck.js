/* 야고비 6 · 매치센터 ✅ 경기 전 확인 (mod-precheck.js, pre-check-v1; jacob 12-07 "우선 추천하는거넣자" = ideas-6 ⑤⑥)
 * 매치센터 › 다음 경기 (경기 며칠 전 ~ 킥오프 전) 한 카드에 세 가지만:
 *   ① 🚫 못 뛰는 선수 한 줄: 부상 · 병 · 출장 정지 · 대표팀 차출 · 리그 미등록 · 떠날 예정 (예전 '🩹 우리 결장' 줄을 넓힌 것, 그 줄 대신)
 *   ② 🧠 야고비 XI ↔ FM 명단 차이표: 연구실 지금 전술의 선발 11명과 FM 선발이 다른 자리만 (같은 자리는 한 줄로 접음).
 *      FM 경기 화면(킥오프 전)에서는 FM이 실제로 고른 선발과, 그 전에는 지난 경기 선발과 비교한다.
 *   ③ ⚪ 승부차기 키커: 녹아웃 컵 경기만 (예전 프리뷰 안 접힌 줄을 여기로 옮김, 못 뛰는 선수는 뺌).
 * 읽기 · 안내만 (FM에 명령 안 함). 연구실(mod-tactic, 큰 파일)은 이 카드가 부르지 않는다: 연구실을 열 때 저장해 둔 11명
 * (careerKey 'labxi')을 읽고, 연구실이 이미 떠 있으면 그 자리에서 다시 계산한다. 경기 중(시계가 돌면)에는 그리지 않는다.
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.mods || Y.mods.precheck) return;
  var S = { cssOn: false, schedAsk: 0 };
  var esc = Y.esc || function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var cn = function (n) { try { return Y.cleanName ? Y.cleanName(n || '') : String(n || '').trim(); } catch (e) { return String(n || ''); } };
  var ln = function (n) { try { return Y.lastName ? Y.lastName(cn(n)) : cn(n).split(' ').pop(); } catch (e) { return cn(n); } };
  var day = function (s) { return String(s || '').slice(0, 10); };
  var dnum = function (s) { var t = Date.parse(day(s)); return isNaN(t) ? null : Math.round(t / 864e5); };

  function css() {
    if (S.cssOn || document.getElementById('pcCss')) { S.cssOn = true; return; } S.cssOn = true;
    var c = document.createElement('style'); c.id = 'pcCss';
    c.textContent = '.pc-card.card{padding:14px 18px}.pc-card>h4{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin:0 0 8px}.pc-card h4 small{font-weight:500}'
      + '.pc-sec{margin-top:10px;padding-top:9px;border-top:1px solid var(--hair,rgba(255,255,255,.08))}.pc-sec:first-of-type{margin-top:6px;padding-top:0;border-top:0}'
      + '.pc-k{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:800;color:var(--muted);margin-bottom:6px}.pc-k{white-space:nowrap;min-width:0}.pc-k em{font-style:normal;font-weight:600;color:var(--faint);font-size:12px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}.pc-k .pc-n{margin-left:auto;flex:none;font-size:12px;font-weight:800;border-radius:6px;padding:1px 7px;background:var(--soft,rgba(255,255,255,.06));color:var(--ink)}'
      + '.pc-k .pc-n.bad{background:rgba(var(--uic1_13_2r, 229, 83, 75), .16);color:var(--bad,var(--uic1_13_2, #e5534b))}.pc-k .pc-n.ok{background:rgba(var(--uic5_14_1r, 63, 185, 120), .15);color:var(--good,var(--uic5_14_1, #3fb978))}'
      + '.pc-out{display:flex;flex-wrap:wrap;gap:5px}.pc-out b{display:inline-flex;align-items:center;gap:5px;font-size:13px;font-weight:700;background:var(--soft,rgba(255,255,255,.05));border-radius:7px;padding:3px 8px;max-width:100%;white-space:nowrap}.pc-out b i{font-style:normal;font-size:11px;font-weight:700;color:var(--faint)}.pc-out.g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.pc-out.g2 b{min-width:0;overflow:hidden}.pc-out.g2 b i{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pc-out b.r{box-shadow:inset 3px 0 0 var(--bad,var(--uic1_13_2, #e5534b))}.pc-out b.y{box-shadow:inset 3px 0 0 var(--warn,var(--uic3_16_1, #f0b23c))}'
      + '.pc-shp{margin-top:8px}.pc-shk{display:block;font-size:12px;font-weight:700;color:var(--muted);margin-bottom:4px}.pc-shk em{font-style:normal;font-weight:600;color:var(--faint);margin-left:4px}.pc-shp.many .pc-shk{color:var(--warn,var(--uic2_16_1, #ff9a3c))}'
      + '.pc-none{margin:0;font-size:13px;color:var(--good,var(--uic5_14_1, #3fb978));font-weight:700}'
      + '.pc-xi{display:grid;max-width:560px;grid-template-columns:44px minmax(0,1fr) 18px minmax(0,1fr);gap:3px 8px;align-items:center;font-size:13px}'
      + '.pc-xi .h{font-size:11px;font-weight:800;color:var(--faint);text-transform:none}.pc-xi .s{font-size:11px;font-weight:800;color:var(--muted);background:var(--soft,rgba(255,255,255,.05));border-radius:5px;text-align:center;padding:1px 0}'
      + '.pc-xi .y,.pc-xi .f{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700}.pc-xi .y{color:var(--ink)}.pc-xi .f{color:var(--muted)}.pc-xi .f small,.pc-xi .y small{font-weight:600;color:var(--faint);font-size:11px;margin-left:4px}.pc-xi .f.warn{color:var(--bad,var(--uic1_13_2, #e5534b))}.pc-xi .ar{color:var(--faint);text-align:center;font-size:11px}'
      + '.pc-same{margin:6px 0 0;font-size:12px;color:var(--faint);line-height:1.5}.pc-same b{color:var(--muted);font-weight:700}.pc-same small{font-size:11px;color:var(--warn,var(--uic3_13_1,#d6a23a))}.pc-same small.r{color:var(--bad,var(--uic1_13_2, #e5534b))}'
      + '.pc-note{margin:6px 0 0;font-size:12px;color:var(--faint);line-height:1.45}.pc-note b{color:var(--muted)}'
      + '.pc-btn{font-size:12px;font-weight:700;border-radius:7px;padding:2px 9px;border:1px solid var(--hair,rgba(255,255,255,.12));background:transparent;color:var(--ink);cursor:pointer}.pc-btn:hover{background:var(--soft,rgba(255,255,255,.06))}'
      + '.pc-pk{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:3px 12px}.pc-pk div{display:flex;gap:7px;align-items:baseline;font-size:13px;min-width:0}.pc-pk i{font-style:normal;font-weight:800;color:var(--acc-t,var(--acc,var(--uic9_13_2, #4f8ff7)));min-width:14px}.pc-pk div.sp i{color:var(--faint);font-size:11px}.pc-pk b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pc-pk small{color:var(--faint);font-size:11px;white-space:nowrap}'
      + '.gmd-pc{container-type:inline-size}.gmd-pc.pc-pre{margin-bottom:12px}body.v6 .gmd.gmd-nolast>.gmd-a>.gmd-pc{grid-column:1/-1}'
      + '@container (min-width:720px){.pc-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:6px 26px;align-items:start}.pc-body>.pc-sec{margin-top:0!important;padding-top:0!important;border-top:0!important}.pc-body>.pc-s3{grid-column:1/-1;padding-top:8px!important;border-top:1px solid var(--hair,rgba(255,255,255,.08))!important}}'
      + '@container (min-width:1320px){.pc-body.has3{grid-template-columns:minmax(0,1fr) minmax(0,1.3fr) minmax(0,1fr)}.pc-body.has3>.pc-s3{grid-column:auto;padding-top:0!important;border-top:0!important}}';
    document.head.appendChild(c);
  }

  // ── ① who can't play on the match day, from what 야고비 already reads (no new FM read) ──────────────
  function sched() {
    var X = Y.sched; if (X && X.amOf) return X;
    if (Y.loadMod && Date.now() - S.schedAsk > 60000) { S.schedAsk = Date.now(); Y.loadMod('sched', function () { try { if (Y.state && Y.state.view === 'game' && Y.rerender) Y.rerender(); } catch (e) { } }); }
    return null;
  }
  function outList(d, g) {
    var out = [], seen = Object.create(null), sq = Object.create(null), X = sched();
    (d.squad || []).forEach(function (p) { if (p && p.name && !p.loanedOut) sq[cn(p.name)] = p; });
    var add = function (n, ic, why, lv, tip) { n = cn(n); if (!n || !sq[n]) return;
      var prior = seen[n];
      if (prior && (prior.lv === 'r' || lv !== 'r')) return;
      var item = { n: n, ic: ic, why: why, lv: lv, tip: tip || '' };
      if (prior) out[out.indexOf(prior)] = item; else out.push(item);
      seen[n] = item; };
    var matchDay = dnum(g && g.date), today = dnum(d.gameDate);
    var dated = matchDay != null && today != null && matchDay >= today;
    var dd = dated ? matchDay - today : 0;
    (d.injuries || []).forEach(function (i) { if (i && i.player && (i.days == null || i.days > dd)) add(i.player, '🩹', String(i.what || '부상').slice(0, 10), 'r', (i.what || '부상') + (i.duration ? ' · ' + i.duration : '')); });
    var AM = {}; try { AM = X ? X.amOf(d) || {} : {}; } catch (e) { AM = {}; }
    Object.keys(AM).forEach(function (k) { var a = AM[k] || {}; if (a.sus) add(k, '🟥', '출장 정지' + (a.sus.n > 1 ? ' ' + a.sus.n + '경기' : ''), 'r', 'FM 메일 · 대회마다 달라요'); else if (a.ill) add(k, '🤒', '병', 'r', 'FM 메일'); else if (a.intl) add(k, '🌍', '대표팀 차출', 'r', 'FM 메일'); });
    try { var INT = X && X.intlOf ? X.intlOf(d) || {} : {}; Object.keys(INT).forEach(function (k) { var r = INT[k]; add(k, '🌍', '차출' + (r && r !== '?' ? ' · ' + (+r.slice(5, 7)) + '.' + (+r.slice(8, 10)) + ' 복귀' : ''), 'r', '대표팀 차출'); }); } catch (e) { }
    (((d.training || {}).players) || []).forEach(function (t) {
      if (!t || !t.name || !t.injured) return;
      var due = dated && /^\d+$/.test(t.returnDays) && +t.returnDays <= dd;
      if (due) add(t.name, '🩹', '복귀 확인', 'y', '경기일까지 복귀 예상 · 선발 전 FM에서 확인');
      else add(t.name, '🤒', String(t.injury || '아픔').slice(0, 8), 'r', 'FM 훈련 화면');
    });
    try { var R = Y.mods.kit && Y.mods.kit.checkExtra ? Y.mods.kit.checkExtra(d, null, cn) : []; R.forEach(function (x) { if (x && x.p && x.lv === 'r' && /퇴장/.test(x.t || '')) add(x.p.name, '🟥', '지난 경기 퇴장', 'y', '출장 정지일 수 있어요 · FM에서 확인'); }); } catch (e) { }
    var lg = !g || g.league; if (lg) { try { var U = Y.unregSet ? Y.unregSet(d) : {}; Object.keys(U).forEach(function (k) { add(k, '📋', '리그 미등록', 'r', 'FM 선수단 › 등록에서 넣어요'); }); } catch (e) { } }
    try { var P = Y.pendOutSet ? Y.pendOutSet(d) : {}; Object.keys(P).forEach(function (k) { add(k, '✈️', '이적 합의', 'y', '떠나기 전이라 뛸 수는 있어요'); }); } catch (e) { }
    try { var L = Y.leaveSet ? Y.leaveSet(d) : {}; Object.keys(L).forEach(function (k) { add(k, '✈️', '떠날 예정', 'y', '떠나기 전이라 뛸 수는 있어요'); }); } catch (e) { }
    out.sort(function (a, b) { return (a.lv === 'r' ? 0 : 1) - (b.lv === 'r' ? 0 : 1); });
    return out;
  }
  // ml-shp-v1 (jacob 12-12 '페이블 추천으루', FM Match Lab study 5): the engine weighs match sharpness far above any single team
  // instruction. Starters (FM's pick, else last match) under 70% (the same line as 훈련 · 의무팀). No per-player points: the study
  // moved all eleven at once.
  function lowSharp(d, base, OUT) {
    if (!base || !base.men || !base.men.length) return null;
    var T = {}; (((d.training || {}).players) || []).forEach(function (t) { if (t && t.name && t.sharp != null) T[cn(t.name)] = +t.sharp; });
    var Q = {}; (d.squad || []).forEach(function (q) { if (q && q.name && q.sharp != null) Q[cn(q.name)] = +q.sharp; });
    var known = 0, low = [];
    base.men.forEach(function (n) { if (OUT[n]) return; var v = T[n] != null ? T[n] : Q[n]; if (v == null || !isFinite(v)) return; known++; if (v < 70) low.push({ n: n, v: Math.round(v) }); });
    return known ? low.sort(function (a, b) { return a.v - b.v; }) : null;
  }
  function outSet(L) { var o = {}; L.forEach(function (x) { if (x.lv === 'r') o[x.n] = x; }); return o; }

  // ── ② the lab's eleven (saved when the lab was last open, or worked out now if the lab is loaded) ───────
  function labXI(d) {
    var T = Y.mods && Y.mods.tactic;
    if (T && T.evaluate && T.cur) { try { var t = T.cur(d), E = T.evaluate(d, t); var o = { at: day(d.gameDate), club: cn(d.club), form: t.form, name: t.name, xi: E.rows.map(function (r) { return [r.s.lab || r.s.k, r.s.k, r.cur ? cn(r.cur.pl.name) : '']; }) }; try { Y.saveJson(Y.careerKey(d, 'labxi'), o); } catch (e) { } return o; } catch (e) { } }
    var c = null; try { c = Y.loadJson(Y.careerKey(d, 'labxi'), null); } catch (e) { c = null; }
    if (!(c && Array.isArray(c.xi) && c.xi.length >= 10)) return null;
    // lab-club-v1 (PC 12-10 Venezia: the card showed the Middlesbrough lab XI 'Vitek, Edmundson…' and its 3-4-3 after the manager moved
    //   club in the same career): a stored eleven is only this club's when it was saved here and most of its men are in today's squad
    if (c.club && c.club !== cn(d.club)) return null;
    var sq = {}; (d.squad || []).forEach(function (q) { if (q && q.name) sq[cn(q.name)] = 1; });
    var named = c.xi.filter(function (r) { return r && r[2]; }), here = named.filter(function (r) { return sq[r[2]]; }).length;
    return (d.squad || []).length && named.length && here < Math.max(7, named.length - 3) ? null : c;
  }
  function lastXI(d) {
    try { var club = cn(d.club), r = ((Y.mcStore(d) || {}).list || []).filter(function (x) { if (!x || !club) return false;
        var home = x.mineHome != null ? !!x.mineHome : cn(x.home) === club;
        return cn(home ? x.home : x.away) === club && ((home ? x.hMen : x.aMen) || []).length > 0; })[0]; if (!r) return null;
      var mh = r.mineHome != null ? !!r.mineHome : cn(r.home) === club, men = ((mh ? r.hMen : r.aMen) || []).filter(function (m) { return m && m.name && m.on == null; }).slice(0, 11);
      return men.length >= 9 ? { men: men.map(function (m) { return cn(m.name); }), src: 'last', opp: cn(mh ? r.away : r.home), date: r.date } : null; } catch (e) { return null; }
  }
  function fmPick(d, g) {
    var m = d.liveMatch && d.liveMatch.match; if (!m || m.done) return null;
    var mh = m.mineHome != null ? !!m.mineHome : cn(m.home) === cn(d.club);
    if (cn(mh ? m.home : m.away) !== cn(d.club)) return null;
    if (g && ((g.opp && cn(g.opp) !== cn(mh ? m.away : m.home)) ||
        (g.date && m.date && day(g.date) !== day(m.date)))) return null;
    var men = ((mh ? m.hMen : m.aMen) || []).filter(function (x) { return x && x.name && x.on == null; }).slice(0, 11);
    return men.length >= 9 ? { men: men.map(function (x) { return cn(x.name); }), src: 'fm' } : null;
  }
  function lineOf(d, n) { var p = (d.squad || []).filter(function (q) { return q && cn(q.name) === n; })[0]; if (!p) return null; if (p.keeper || /^GK/.test(p.pos || '')) return 0; return p.line != null ? +p.line : null; }
  var SLOT_LINE = function (k) { k = String(k || ''); return /GK/.test(k) ? 0 : /CB|FB|WB|SW|D/.test(k) && !/DM/.test(k) ? 1 : /DM|CM|AM|WM|M/.test(k) && !/^(W|IW|IF)$/.test(k) ? 2 : 3; };
  function diff(d, lab, fm, OUT) {
    var F = {}; fm.men.forEach(function (n) { F[n] = 1; });
    var labSet = {}; lab.xi.forEach(function (r) { if (r[2]) labSet[r[2]] = 1; });
    var extra = fm.men.filter(function (n) { return !labSet[n]; }), used = {};
    var rows = [], same = [];
    // pair-cost-v1 (PC 12-24 번리전: LW Gray was paired with DM Gardner-Hickman and AM Solís with LW Millar): FM files a winger under midfield, so the
    // first-free pick crossed them. Every slot × man pair gets a cost (line, then side) and the cheapest pairs go first.
    var ps = [];
    lab.xi.forEach(function (r, i) {
      var n = r[2]; if (n && F[n]) { same.push([r[0], n]); return; }
      var row = { slot: r[0], y: n, f: '', yOut: n && OUT[n], fOut: '' }, want = SLOT_LINE(r[1]), sd = /^L/.test(r[0]) ? 'L' : /^R/.test(r[0]) ? 'R' : 'C'; rows.push(row);
      if (/^[LR](W|AM|M)$/.test(r[0])) want = 3;
      extra.forEach(function (x, j) {
        var p = (d.squad || []).filter(function (q) { return q && cn(q.name) === x; })[0], pos = String((p && p.pos) || ''), ln0 = lineOf(d, x), sides = (/\(([RLC]+)\)/.exec(pos) || [])[1] || '';
        if (/AM/.test(pos) && sides && !/C/.test(sides)) ln0 = 3;
        ps.push({ r: row, x: x, c: (ln0 == null ? 1.5 : Math.abs(ln0 - want)) * 2 + (sides && sides.indexOf(sd) < 0 ? 1 : 0), k: i * 100 + j });
      });
    });
    ps.sort(function (a, b) { return a.c - b.c || a.k - b.k; }).forEach(function (p) { if (p.r.f || used[p.x]) return; used[p.x] = 1; p.r.f = p.x; p.r.fOut = OUT[p.x]; });
    // an FM man in the lab's eleven who can't play (부상 · 정지 …): FM's pick is the one to fix
    fm.men.forEach(function (n) { if (OUT[n] && labSet[n]) { rows.unshift({ slot: (same.filter(function (s) { return s[1] === n; })[0] || ['–'])[0], y: n, f: n, fOut: OUT[n], both: 1 }); same = same.filter(function (s) { return s[1] !== n; }); } });
    return { rows: rows, same: same };
  }

  // ── the card ─────────────────────────────────────────────────────────────────────────────────────
  function card(d, g, pre) {
    try {
      if (!d || !d.club) return ''; css();
      g = g || (d.next || [])[0]; if (!g && !pre) return '';
      var lm = d.liveMatch && d.liveMatch.match;
      if (pre) { if (!lm || lm.done) return ''; g = g || { opp: lm.mineHome ? lm.away : lm.home, comp: lm.comp, league: lm.comp && d.division ? lm.comp === d.division : true }; }
      var L = outList(d, g), OUT = outSet(L), ALL = {}, lab = labXI(d), fm = fmPick(d, g), base = pre && fm ? fm : fm || lastXI(d);
      L.forEach(function (x) { ALL[x.n] = x; });   // why-tag-v1 (jacob 12-12 UI 키트 ★4): every reason (also 주의 = 퇴장 · 이적 합의) tags the XI table
      // ①
      var oneR = L.filter(function (x) { return x.lv === 'r'; }).length;
      var s1 = '<div class="pc-sec pc-s1"><div class="pc-k">출전 점검<em>부상 · 정지 · 차출 · 등록 · 이적</em><span class="pc-n ' + (oneR ? 'bad' : 'ok') + '">' + (L.length ? '결장 표시 ' + oneR + '명' + (L.length > oneR ? ' · 주의 ' + (L.length - oneR) : '') : ((d.squad || []).length ? '표시 없음' : '명단 대기')) + '</span></div>'
        + (L.length ? '<div class="pc-out' + (L.length >= 4 ? ' g2' : '') + '">' + L.slice(0, 9).map(function (x) { return '<b class="' + x.lv + '" title="' + esc(x.n + ' · ' + x.why + (x.tip ? ' · ' + x.tip : '')) + '">' + x.ic + ' ' + esc(ln(x.n)) + '<i>' + esc(x.why) + '</i></b>'; }).join('') + (L.length > 9 ? '<b>+' + (L.length - 9) + '명</b>' : '') + '</div>' : '<p class="pc-note">' + ((d.squad || []).length ? '현재 자료에 결장 표시가 없어요. 출전 여부는 FM에서 확인해 주세요.' : '선수단 자료를 기다리고 있어요.') + '</p>') + '</div>';
      var LS = lowSharp(d, base, OUT);
      if (LS && LS.length) s1 = s1.replace(/<\/div>$/, '') + '<div class="pc-shp' + (LS.length >= 3 ? ' many' : '') + '"><span class="pc-shk">🩺 경기 감각 70% 아래 · 눈여겨볼 선수 ' + LS.length + '명' + (base.src === 'last' ? ' <em>지난 경기 선발 기준</em>' : '') + '</span>'
        + '<div class="pc-out">' + LS.slice(0, 6).map(function (x) { return '<b class="y" title="' + esc(x.n + ' · 경기 감각 ' + x.v + '% (FM 훈련 화면과 같은 값)') + '">' + esc(ln(x.n)) + '<i>' + x.v + '%</i></b>'; }).join('') + (LS.length > 6 ? '<b>+' + (LS.length - 6) + '명</b>' : '') + '</div>'
        + (LS.length >= 3 ? '<p class="pc-note">FM 엔진 실험(27.1, 외부 연구)에서는 선발 전체의 경기 감각이 떨어졌을 때가 전술 지시 하나 바꾸는 것보다 손해가 훨씬 컸어요.</p>' : '') + '</div></div>';
      // ②
      var s2;
      if (!lab) s2 = '<div class="pc-sec pc-s2"><div class="pc-k">🧠 야고비 XI ↔ ' + (fm ? 'FM 명단' : '지난 경기 선발') + '</div><p class="pc-note">전술 연구실을 한 번 열면 연구실 선발 11명과 ' + (fm ? 'FM이 고른 선발' : '지난 경기 선발') + '을 여기서 비교해요. <button type="button" class="pc-btn" data-pclab="1">🧠 연구실 열기</button></p></div>';
      else if (!base) s2 = '<div class="pc-sec pc-s2"><div class="pc-k">🧠 야고비 XI <em>' + esc(lab.name || lab.form || '') + '</em></div><p class="pc-note">FM 경기 화면에 들어가면 FM이 고른 선발과 다른 자리를 여기서 보여 줘요.</p></div>';
      else {
        var D = diff(d, lab, base, OUT), nd = D.rows.filter(function (r) { return !r.both; }).length, nb = D.rows.length - nd, who = base.src === 'fm' ? 'FM 명단' : '지난 경기';
        var head = '<div class="pc-k">🧠 야고비 XI ↔ ' + who + '<em>' + esc(lab.name || lab.form || '연구실 전술') + (base.src === 'last' && base.opp ? ' · ' + esc(base.opp) + '전 선발과' : '') + '</em><span class="pc-n ' + (nd || nb ? 'bad' : 'ok') + '">' + (nb ? '⚠ 못 뛰는데 명단에 ' + nb + (nd ? ' · ' : '') : '') + (nd ? '다른 선수 ' + nd + '명' : nb ? '' : '선발 일치') + '</span></div>';
        var grid = D.rows.length ? '<div class="pc-xi"><span class="h">계획</span><span class="h">🧠 야고비</span><span></span><span class="h">' + (base.src === 'fm' ? '📋 FM 명단' : '📋 지난 경기') + '</span>'
          + D.rows.slice(0, 8).map(function (r) {
            return '<span class="s">' + esc(r.slot) + '</span><span class="y">' + (r.y ? esc(ln(r.y)) + (function (o) { return o ? '<small>' + o.ic + ' ' + esc(o.why) + '</small>' : ''; })(r.yOut || ALL[r.y]) : '<small>빈자리</small>') + '</span><span class="ar" title="명단 비교용으로 짝지은 선수이며 실제 배치는 달라질 수 있어요">' + (r.both ? '⚠' : '↔') + '</span>'
              + '<span class="f' + (r.fOut ? ' warn' : '') + '">' + (r.f ? esc(ln(r.f)) + (function (o) { return o ? '<small>' + o.ic + ' ' + esc(o.why) + '</small>' : ''; })(r.fOut || ALL[r.f]) : '<small>–</small>') + '</span>';
          }).join('') + '</div>' + (D.rows.length > 8 ? '<p class="pc-note">+ ' + (D.rows.length - 8) + '명 더 달라요</p>' : '') : '';
        var same = D.same.length ? '<p class="pc-same">공통 선발 ' + D.same.length + '명: ' + D.same.map(function (s) { var o = ALL[s[1]]; return '<b>' + esc(ln(s[1])) + '</b>' + (o ? '<small class="' + o.lv + '"> ' + o.ic + ' ' + esc(o.why) + '</small>' : ''); }).join(' · ') + '</p>' : '';
        var tip = nd || nb ? '<p class="pc-note">' + '비교한 두 선수의 실제 위치는 다를 수 있어요. ' + (base.src === 'fm' ? (nb ? '⚠ 줄은 FM이 킥오프를 막을 수 있어요. ' : '') + '바꿀지는 감독 마음이에요. 바꾸려면 FM <b>전술 › 선발</b>에서 직접 옮겨요.' : 'FM 경기 화면(킥오프 전)에 들어가면 FM이 실제로 고른 선발과 다시 비교해요.') + (lab.at && d.gameDate && dnum(d.gameDate) - dnum(lab.at) > 10 ? ' 연구실 선발은 ' + (+day(lab.at).slice(5, 7)) + '.' + (+day(lab.at).slice(8, 10)) + ' 기준이라, 연구실을 열면 새로 맞춰요.' : '') + '</p>' : '';
        s2 = '<div class="pc-sec pc-s2">' + head + grid + same + tip + '</div>';
      }
      // ③ knockout cup only (YG.pkX keeps the rule: no league, no group stage, no first leg)
      var s3 = ''; try { var pk = Y.pkX ? Y.pkX(d, g, OUT) : ''; if (pk) s3 = '<div class="pc-sec pc-s3">' + pk + '</div>'; } catch (e) { }
      var when = pre ? (fm ? '킥오프 전 · FM 명단 기준' : base ? '킥오프 전 · 지난 경기 선발 기준' : '킥오프 전 · 선발 대기') : g && g.date && d.gameDate ? (function () { var k = dnum(g.date) - dnum(Y.topDate ? Y.topDate(d) : d.gameDate);   /* pc-day-v1: the same day count as the 다음 경기 header */ return k === 0 ? '오늘 경기' : k === 1 ? '내일 경기' : k > 1 ? 'D-' + k : ''; })() : '';
      var inner = '<h4>✅ 경기 전 확인<small>' + esc(when) + (g && g.opp ? ' · ' + esc(cn(g.opp)) + '전' : '') + ' · 보기만, FM에서 정해요</small></h4><div class="pc-body' + (s3 ? ' has3' : '') + '">' + s1 + s2 + s3 + '</div>';
      if (Y.gx7Slot) inner = Y.gx7Slot('ready', [d, { issues: L, base: base, low: LS, when: when, opponent: g && cn(g.opp), xi: s2, shootout: s3 }], inner);
      return '<div class="card gmd-c gmd-pc pc-card' + (pre ? ' pc-pre' : '') + '">' + inner + '</div>';
    } catch (e) { try { Y.diag && Y.diag('precheck', e); } catch (er) { } return ''; }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-pclab]'); if (!b) return;
    try { Y.navGo ? Y.navGo('tactic') : Y.go('tactic'); } catch (er) { }
  });
  Y.mods.precheck = { card: card, outList: outList };
})();
