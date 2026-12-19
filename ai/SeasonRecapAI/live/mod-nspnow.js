/* 야고비 6 · 이적시장 › 🧩 스쿼드 보강판 › 지금 시즌 (bo-now-v1, 2026-12-09, GPT 개선안 "선발/후보 보강판" + Fable 검수 9개)
 * The squad of this season on a pitch: each place's starter and second man, then for the chosen place our men next to up to three
 * scouting candidates, and "what if we signed / sold him" (two at most, each can be undone) — all Yagobi's own plan, nothing is sent
 * to FM (NO FM COMMANDS), visible values only (CA/PA never). One calculator everywhere:
 *   places, starters, backups, colours, reasons = app.js dkCheck/dkRow (the same answer as 선수단 › 🩺 스쿼드 진단; same shape = most-used formation)
 *   candidates = Y.scRank 'now' (스카우팅 › 오늘의 답), grades = role fit only (ev.fit; cov < 0.4 → 아직 모름)
 *   wages = mod-kit ② 영입하면 얼마 남나 (Y.mods.kit.fin), fees = FM's public value range (a range, never one number)
 *   who fills in when men are missing = dkCheck again on the squad without them (the team-fit drop stays on 📉 빠지면 얼마나 약해지나)
 * Weight: loaded by mod-nsp.js only when this tab opens; no timers, no observers; not drawn during a live match.
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.nspnow) return;
  var esc = Y.esc, DK_KO = Y.DK_KO || {};
  var REC_G = { GK: 'GK', CB: 'CB', RB: 'FB', LB: 'FB', CDM: 'DM', CM: 'CM', CAM: 'AM', RW: 'W', LW: 'W', ST: 'ST' };
  var NEAR = { GK: [], RB: ['CB', 'LB', 'RW'], LB: ['CB', 'RB', 'LW'], CB: ['CDM', 'RB', 'LB'], CDM: ['CM', 'CB'], CM: ['CDM', 'CAM'], CAM: ['CM', 'RW', 'LW', 'ST'], RW: ['LW', 'CAM', 'RB'], LW: ['RW', 'CAM', 'LB'], ST: ['CAM', 'RW', 'LW'] };
  var UP = 12, MAXH = 2;   // UP = scouting's SC_UP ('확실히 위'); MAXH = 가정은 2개까지
  var STEP = 4;   // one grade step (scGrade letters are 4 points apart): the line between 'better' and 'about the same'
  var UI = { sel: null, miss: false, memo: { k: '', v: null } };

  function cn(n) { return Y.cleanName ? Y.cleanName(n || '') : String(n || '').trim(); }
  function ln(n) { return Y.lastName ? Y.lastName(n) : String(n || '').split(' ').slice(-1)[0]; }
  function ko(k) { return k + ' ' + (DK_KO[k] || ''); }
  function key(d) { return Y.careerKey(d, 'nsplan'); }
  function H(d) { var s = Y.loadJson(key(d), null) || {}; var h = s.now && typeof s.now === 'object' ? s.now : {}; return { add: Array.isArray(h.add) ? h.add.slice(0, MAXH) : [], sell: Array.isArray(h.sell) ? h.sell.slice(0, MAXH) : [] }; }
  function setH(d, h) { var s = Y.loadJson(key(d), null) || {}; s.now = { add: h.add, sell: h.sell }; Y.saveJson(key(d), s); UI.memo.k = ''; }
  function count(h) { return h.add.length + h.sell.length; }
  function live(d) { var m = d.liveMatch && d.liveMatch.match; return !!(m && m.live && !m.done); }

  // ── the squad with the plan applied (sold men out; a signing joins, and takes the starter's place only if clearly better) ──
  function applied(d, h, only) {
    var out = {}, sq = (d.squad || []).slice(), lu = (d.lineup || []).slice();
    (only ? only.sell : h.sell).forEach(function (n) { out[cn(n)] = 1; });
    sq = sq.filter(function (p) { return !out[cn(p.name)]; });
    // the place stays in the shape (dkNeeds counts FM's line-up when there is no season XI yet): only the name leaves
    lu = lu.map(function (x) { return x && out[cn(x.name)] ? { pos: x.pos } : x; });
    (only ? only.add : h.add).forEach(function (a) {
      // a signing stands where his fit puts him: starter (one grade above the starter), 2순위 (one grade above the 2순위 or none there) or behind them.
      // 2순위 = more minutes than any other non-starter of the place, since dkCheck orders the bench by minutes.
      var mins = 0; if (a.role === 'bk') {
        // Fable 3rd ⑤: with no (or a short) FM line-up dkCheck takes the starters by minutes too, so '2순위' = just under the last starter,
        // not above everyone (that made him a starter)
        var LU = {}; lu.forEach(function (x) { if (x && x.name && x.pos) LU[cn(x.name)] = x.pos; });
        var L = sq.filter(function (p) { return Y.dkKey(p, LU[cn(p.name)]) === a.k; }).sort(function (x, y) { return (LU[cn(y.name)] ? 1 : 0) - (LU[cn(x.name)] ? 1 : 0) || (y.minutes || 0) - (x.minutes || 0) || (y.card || 0) - (x.card || 0); });
        var nd = 1; try { nd = (Y.dkNeeds(Object.assign({}, d, { squad: sq, lineup: lu })) || {})[a.k] || 1; } catch (e) { nd = 1; }
        var xi = L.filter(function (p) { return LU[cn(p.name)]; }).length;
        if (xi >= nd || L.length < nd) L.forEach(function (p) { if (!LU[cn(p.name)]) mins = Math.max(mins, (p.minutes || 0) + 1); });
        else mins = L[nd - 1].minutes || 0;   // ties go to the card: a planned man has none, so he stands right after the starters
      }
      sq.push({ name: a.n, id: a.id, pos: a.k, age: a.age || 25, rating: a.rt || 0, minutes: mins, apps: 0, wage: a.w || 0, plan: 1, fit: a.fit == null ? null : a.fit });
      if (a.role === 'st' || (a.role == null && a.starts)) { var i = -1; lu.forEach(function (x, j) { if (i < 0 && x && cn(x.name) === cn(a.over)) i = j; }); if (i < 0) lu.forEach(function (x, j) { if (i < 0 && x && !x.name && Y.dkPos(x.pos) === a.k) i = j; }); if (i >= 0) lu[i] = { name: a.n, pos: lu[i].pos }; else lu.push({ name: a.n, pos: a.k }); }
    });
    var d2 = {}; for (var k in d) d2[k] = d[k]; d2.squad = sq; d2.lineup = lu; return d2;
  }
  // 🩹 out for a week or more (FM's injury list, same as 스쿼드 진단)
  function outDays(d) { var o = {}; (d.injuries || []).forEach(function (x) { if (x && x.player && (+x.days || 0) >= 7) o[cn(x.player)] = +x.days; }); return o; }
  function wk(n) { return n >= 56 ? Math.round(n / 30) + '달' : Math.max(1, Math.round(n / 7)) + '주'; }
  // bo-cover-v1 (GPT 2차 "CB와 WB 백업이 같은 한 명이면 두 자리를 메운다고 계산하면 안 돼"): a stand-in from a nearby place covers ONE
  // place only — used[] is shared by every place on the board, so the same man is never offered for two at once.
  function coverFor(d, k, used, OUT) {
    return (d.squad || []).filter(function (p) { var q = Y.dkKey(p); return p.name && !used[cn(p.name)] && !OUT[cn(p.name)] && (NEAR[k] || []).indexOf(q) >= 0; })
      .sort(function (a, b) { return (b.card || 0) - (a.card || 0) || (b.rating || 0) - (a.rating || 0); })[0] || null;
  }
  function check(d2) { try { return Y.dkCheck(d2); } catch (e) { if (Y.diag) Y.diag('nspnow.check', e); return { rows: [] }; } }
  // pitch spots from the depth rows' own shape (dkNeeds), so the pitch and 🩺 스쿼드 진단 count the same places
  function board(d, C) {
    var need = null; try { need = Y.dkNeeds ? Y.dkNeeds(d) : null; } catch (e) { need = null; }
    if (!need || !Object.keys(need).length) { need = {}; C.rows.forEach(function (r) { if (r.st.length) need[r.k] = r.need; }); }
    var wb = (d.lineup || []).some(function (x) { return /WB/.test(String(x && x.pos || '')); }) || /^\s*3/.test(String(d.formation || ''));
    var F = { need: need, wb: !!(wb && need.RB), side: Y.mods.nsp.laneHint ? Y.mods.nsp.laneHint(d) : null }, SP = [];   // stagger-v1
    try { SP = Y.mods.nsp.spots(F); } catch (e) { SP = []; }
    var by = {}; C.rows.forEach(function (r) { by[r.k] = r; });
    SP.forEach(function (s) { var r = by[s.k] || { st: [], bk: [], lv: 'bad', why: ['주전 자리가 비어 있어요'], score: 0 }; s.r = r; s.st = r.st[s.i] || null; s.bk = r.bk[s.i] || null; s.lv = r.lv; s.why = r.why; });
    // a man the depth rows put nowhere else who can stand in (one man, one place: shown as a hint, never counted)
    var placed = {}, OUT = outDays(d); SP.forEach(function (s) { if (s.st) placed[cn(s.st.name)] = 1; if (s.bk) placed[cn(s.bk.name)] = 1; });
    // an injured starter: who stands in now (his 2순위 if fit, else one nearby man); places with no 2순위 get a nearby man too — red places first
    SP.forEach(function (s) { if (s.st && OUT[cn(s.st.name)]) s.out = OUT[cn(s.st.name)]; if (s.bk && OUT[cn(s.bk.name)]) s.bkOut = OUT[cn(s.bk.name)]; });
    SP.slice().sort(function (a, b) { return (a.r.score || 0) - (b.r.score || 0); }).forEach(function (s) {
      if (!s.st) return; var bkOk = s.bk && !OUT[cn(s.bk.name)];
      if (s.out && bkOk) { s.inn = s.bk; return; }
      if (bkOk) return; var c = coverFor(d, s.k, placed, OUT); if (c) { s.cover = c; placed[cn(c.name)] = 1; if (s.out) s.inn = c; } });
    return SP;
  }

  // ── grades on one scale: role fit (ev.fit), same as scouting's '지금 주전감' ──
  function cands(d, s) {
    var rows = []; try { rows = (Y.scRank(d, { k: s.k, group: REC_G[s.k] || 'CM', st: s.r.st.map(function (p) { return { name: p.name }; }), n: s.r.need || 1 }, 'now') || []).filter(function (r) { return r && r.pl && !r.pl.mine && !(r.pl.age >= 36) && !r.pl.agreed && !r.pl.moved; }); } catch (e) { rows = []; }
    // rc-nosale-v1: men we cannot buy (매각 불가) or use soon (부상 30일+) go after the rest, as in scouting and 비서 추천
    rows.sort(function (a, b) { var oa = Y.scOver(d, a.pl) ? 1 : 0, ob = Y.scOver(d, b.pl) ? 1 : 0, ka = Y.scBlocked && Y.scBlocked(a.pl) ? 1 : 0, kb = Y.scBlocked && Y.scBlocked(b.pl) ? 1 : 0; return ka - kb || oa - ob || ((b.ev.fit == null ? -1 : b.ev.fit) - (a.ev.fit == null ? -1 : a.ev.fit)) || b.ev.total - a.ev.total; });
    return rows.slice(0, 3);
  }
  function fitOf(d, p, s, role) {
    if (!p) return null; try { var M = Y.scModel(d), x = null; (M.mine || []).forEach(function (m) { if (!x && cn(m.name) === cn(p.name)) x = m; }); if (!x) return null; if (Y.scFitMine) return Y.scFitMine(d, s.k, REC_G[s.k] || 'CM', x, role || null); var ev = Y.scEval(d, M, x, REC_G[s.k] || 'CM', role || null, 'now'); return ev && ev.fit != null ? ev.fit : null; } catch (e) { return null; }
  }
  // where a candidate would stand, on the fit scale the cards show (falls back to the scouting '+' when a fit is unknown)
  function fitMine(d, p, s, role) { return !p ? null : p.plan ? p.fit : fitOf(d, p, s, role); }
  function vsOf(d, s, r) {
    var f = r.ev.fit, a = fitMine(d, s.st, s, r.ev.role);
    if (f != null && a != null) return f - a >= STEP ? 1 : a - f >= STEP ? -1 : 0;
    return r.up == null ? null : r.up >= UP ? 1 : r.up <= -UP ? -1 : 0;
  }
  function placeOf(d, s, r) {
    if (!s.st) return 'st'; var v = vsOf(d, s, r); if (v === 1) return 'st';
    if (!s.bk) return 'bk'; var f = r.ev.fit, b = fitMine(d, s.bk, s, r.ev.role); return f != null && b != null ? (f - b >= STEP ? 'bk' : 'r3') : v === 0 ? 'bk' : 'r3';
  }
  function gr(v) { return v == null ? '<b class="scg nw-unk" title="능력치를 충분히 못 봐서 등급을 매기지 않았어요">아직 모름</b>' : Y.scGradeHtml(v); }
  function money(d, v) { try { return Y.moneyShown(v); } catch (e) { return String(Math.round(v)); } }
  function wage(v) { try { return Y.moneyRawD(v); } catch (e) { return String(Math.round(v)); } }   // wages are raw game units

  // ── what changes: depth rows before → after ──
  function diff(d, A, B, h) {
    var by = {}, out = [], red = function (C) { return C.rows.filter(function (r) { return r.lv === 'bad'; }).length; };
    A.rows.forEach(function (r) { by[r.k] = r; });
    var nm = function (L) { return L.length ? L.map(function (p) { return ln(p.name); }).join(' · ') : '없음'; };
    B.rows.forEach(function (r) { var a = by[r.k]; if (!a) return; var s0 = nm(a.st), s1 = nm(r.st), b0 = nm(a.bk.slice(0, a.need)), b1 = nm(r.bk.slice(0, r.need));
      if (s0 !== s1) out.push([ko(r.k) + ' 주전', s0, s1, r.st.length >= a.st.length ? 'good' : 'bad']);
      if (b0 !== b1) out.push([ko(r.k) + ' 2순위', b0, b1, r.bk.length >= a.bk.length ? 'good' : 'bad']);
      if (a.lv !== r.lv) out.push([ko(r.k) + ' 판정', LV[a.lv], LV[r.lv], r.score >= a.score ? 'good' : 'bad']); });
    var r0 = red(A), r1 = red(B); if (r0 !== r1) out.push(['빨강 자리', r0 + '곳', r1 + '곳', r1 < r0 ? 'good' : 'bad']);
    // money: fees as FM's public range (never added back for a sale: that fee is unknown), wages through mod-kit ②
    var m = d.market || {}, bud = Y.parseMoney(m.transferBudget), lo = 0, hi = 0, unk = 0;
    h.add.forEach(function (a) { if (a.free) return; var x = Y.parseMoney(a.vmin), y = Y.parseMoney(a.vmax); if (x == null && y == null) { unk++; return; } lo += x == null ? y : x; hi += y == null ? x : y; });
    if (h.add.length && bud != null) out.push(['이적 예산', m.transferBudget, (hi ? (function () { var x = money(d, bud - hi), y = money(d, bud - lo); return (x === y ? x : x + ' ~ ' + y) + ' (−' + money(d, lo) + (money(d, lo) !== money(d, hi) ? ' ~ ' + money(d, hi) : '') + ')'; })() : money(d, bud)) + (unk ? ' + 모르는 이적료 ' + unk + '건' : ''), bud - hi < 0 ? 'bad' : 'good', '몸값 범위로 계산 · 협상에 따라 달라요 · 판 선수 이적료는 더하지 않아요']);
    var K = Y.mods.kit; if (K && K.fin && (h.add.length || h.sell.length)) { var w = h.add.reduce(function (t, a) { return t + (+a.w || 0); }, 0), R = null; try { R = K.fin(d, w, h.sell); } catch (e) { R = null; }
      if (R && R.wb) out.push(['주급 여유', wage(R.room0) + '/주', wage(R.room) + '/주' + (h.add.some(function (a) { return !a.w; }) ? ' (주급 모르는 선수 빼고)' : ''), R.room < 0 ? 'bad' : 'good', '지금 받는 주급 기준 · 💰 영입하면 얼마 남나와 같은 계산']); }
    return out;
  }
  var LV = { bad: '빨강 · 급함', warn: '노랑 · 주의', good: '초록 · 탄탄' };

  // ── 🩹 two men out at once: same line of the pitch, the depth rows again without them ──
  function missing(d, SP) {
    var rowsOf = {}; SP.forEach(function (s) { if (s.st) (rowsOf[s.row] = rowsOf[s.row] || []).push(s); });
    var pairs = [], inShape = {}; SP.forEach(function (s) { inShape[s.k] = 1; });   // men of places outside the shape can stand in
    Object.keys(rowsOf).sort(function (a, b) { return b - a; }).forEach(function (r) { var L = rowsOf[r]; for (var i = 0; i < L.length; i++) for (var j = i + 1; j < L.length; j++) if (pairs.length < 6 && (L.length < 4 || j === i + 1)) pairs.push([L[i], L[j]]); });
    var MIR = { LB: 'RB', LW: 'RW' }; SP.forEach(function (x) { var y = MIR[x.k] && SP.filter(function (z) { return z.k === MIR[x.k] && z.st; })[0]; if (x.st && y && pairs.length < 7) pairs.unshift([x, y]); });
    pairs = pairs.filter(function (p, i) { return pairs.findIndex(function (q) { return q[0] === p[0] && q[1] === p[1]; }) === i; }).slice(0, 7);
    var out = [];
    var gks = (d.squad || []).filter(function (p) { return Y.dkKey(p) === 'GK'; }), OUT0 = outDays(d);
    if (gks.length < 2) out.push({ who: 'GK ' + (gks[0] ? ln(gks[0].name) : ''), fill: '대신 설 골키퍼가 없어요', lv: 'bad' });
    pairs.forEach(function (pr) {
      // bo-inj2-v1: a man out injured (7 days or more) is no stand-in either: the re-run leaves him out too
      var names = [pr[0].st.name, pr[1].st.name], hurt = (d.squad || []).filter(function (p) { return p && p.name && OUT0[cn(p.name)] && names.indexOf(p.name) < 0; }).map(function (p) { return p.name; }), d2 = applied(d, null, { sell: names.concat(hurt), add: [] }), C = check(d2), by = {}; C.rows.forEach(function (r) { by[r.k] = r; });
      var ks = []; pr.forEach(function (s) { if (ks.indexOf(s.k) < 0) ks.push(s.k); });
      // one stand-in fills one hole: everyone the re-run already uses is taken, then each hole takes a different nearby man (bo-cover-v1)
      var used = {}, OUT = outDays(d2); C.rows.forEach(function (r) { if (!inShape[r.k]) return; r.st.concat(r.bk.slice(0, r.need)).forEach(function (p) { used[cn(p.name)] = 1; }); }); names.forEach(function (n) { used[cn(n)] = 1; });
      var hole = 0, cov = false, fill = ks.map(function (k) { var r = by[k] || { st: [], need: 1 }, nn = r.st.filter(function (p) { return names.indexOf(p.name) < 0; }), txt = nn.map(function (p) { if (OUT[cn(p.name)]) cov = true; return ln(p.name) + (OUT[cn(p.name)] ? ' 🩹' + wk(OUT[cn(p.name)]) : '') + (p.age >= 33 ? ' ' + p.age + '세' : p.age && p.age <= 19 ? ' ' + p.age + '세' : ''); });
        for (var m = nn.length; m < (r.need || 1); m++) { var c = coverFor(d2, k, used, OUT); if (c) { cov = true; used[cn(c.name)] = 1; txt.push(ln(c.name) + ' (원래 ' + Y.dkPos(c.pos) + ')'); } else { hole++; txt.push('—'); } }
        return k + ' ' + txt.join(' · '); }).join(' / ');
      var old = !hole && ks.some(function (k) { return ((by[k] || {}).st || []).some(function (p) { return p.age >= 33 || (p.age && p.age <= 19); }); });
      out.push({ who: ln(names[0]) + ' + ' + ln(names[1]) + ' (' + (ks.length === 1 ? ks[0] + ' 둘' : ks.join('·')) + ')', fill: (hole ? (hole === 1 ? '한' : hole === 2 ? '두' : hole) + ' 자리 비어요 · ' : '') + fill, lv: hole ? 'bad' : old || cov ? 'warn' : 'good' });
    });
    return out;
  }

  // ── drawing ──
  function slotHtml(s) {
    var nm = function (p) { return p ? '<b>' + esc(ln(p.name)) + '</b><small>' + (p.age || '') + '</small>' + ((p === s.st && s.out) || (p === s.bk && s.bkOut) ? '<em class="ns-inj" title="부상으로 빠짐">🩹' + wk(p === s.st ? s.out : s.bkOut) + '</em>' : p.plan ? '<em class="ns-new">가정</em>' : p.loanedIn ? '<em class="ns-ret" title="임대로 온 선수">↩</em>' : '') : ''; };
    var bk = s.bk ? nm(s.bk) : (s.cover ? '<span class="ns-empty nw-cv" title="2순위 없음 · 급하면 ' + esc(s.cover.name) + ' (원래 ' + esc(Y.dkPos(s.cover.pos)) + ')">급하면 ' + esc(ln(s.cover.name)) + ' (' + esc(Y.dkPos(s.cover.pos)) + ')</span>' : '<span class="ns-empty">2순위 없음</span>');
    return '<div class="ns-slot lv-' + s.lv + (UI.sel === s.id ? ' nw-on' : '') + '" style="left:' + s.x + '%;top:' + s.y + '%" data-nwsel="' + s.id + '" role="button" tabindex="0" title="' + esc(ko(s.k) + (s.why.length ? ' · ' + s.why.join(' · ') : '')) + '"><div class="ns-sp"><b>' + s.k + '</b>' + (s.why.length ? '<small class="' + s.lv + '">' + esc(String(s.why[0]).replace(/^주전 /, '')) + '</small>' : '<i class="ns-dot ' + s.lv + '"></i>') + '</div>'
      + '<div class="ns-ln"><span class="ns-chip">' + (s.st ? nm(s.st) : '<span class="ns-empty">비어 있음</span>') + '</span></div><div class="ns-ln bk"><span class="ns-chip">' + bk + '</span></div></div>';
  }
  function card(lab, p, sub, g, extra, cls) {
    return '<div class="nw-c' + (cls ? ' ' + cls : '') + '"><small>' + lab + '</small>' + (p ? '<b class="nw-n">' + esc(p) + '</b>' : '<b class="nw-n nw-no">없음</b>') + '<span class="nw-s">' + (sub || '') + '</span><div class="nw-g">' + (g || '') + '</div>' + (extra || '') + '</div>';
  }
  function listHtml(L) {
    var ord = function (o) { return o.name ? (o.f == null ? -1 : o.f) : -2; };
    L = L.map(function (o, i) { o.i = i; return o; }).sort(function (a, b) { return ord(b) - ord(a) || a.i - b.i; });
    return '<div class="nw-ls" role="list">' + L.map(function (o) {
      return '<div class="nw-r k-' + o.kind.split(' ')[0] + (o.kind.indexOf('none') >= 0 ? ' none' : '') + '" role="listitem"><span class="nw-rl">' + esc(o.lab) + '</span><span class="nw-rn">' + (o.name ? '<b data-pid="' + esc(o.name) + '">' + esc(o.name) + '</b>' : '<b class="nw-no">없음</b>') + '<small>' + (o.sub || '') + '</small></span>'
        + '<span class="nw-rg">' + (o.g || '') + '</span><span class="nw-rv">' + (o.vs || '') + '</span><span class="nw-ra">' + (o.act || '') + '</span></div>';
    }).join('') + '</div><p class="ns-foot">등급 높은 순 · 우리 선수와 후보가 같은 저울이에요 · 가정 결과는 옆 <b>가정해 보기</b>에 나와요</p>';
  }
  function compare(d, s, h) {
    var C = cands(d, s), role = C[0] && C[0].ev.role, k = s.k;
    var onB = {}; (UI.memo.SP || []).forEach(function (x) { if (x.st) onB[cn(x.st.name)] = 1; if (x.bk) onB[cn(x.bk.name)] = 1; if (x.cover) onB[cn(x.cover.name)] = 1; });
    var pro = (d.squad || []).filter(function (p) { return p.age && p.age <= 21 && Y.dkKey(p) === k && !onB[cn(p.name)] && !p.plan; }).sort(function (a, b) { return (b.card || 0) - (a.card || 0); })[0];
    var sold = function (p) { return h.sell.indexOf(p.name) >= 0; }, full = count(h) >= MAXH;
    var sellB = function (p) { return p && !p.plan ? '<button type="button" class="ns-lnk" data-nwsell="' + esc(p.name) + '"' + (full && !sold(p) ? ' disabled title="가정은 2개까지예요"' : '') + '>' + (sold(p) ? '↩ 가정 취소' : p.loanedIn ? '➖ 임대 끝났다고 가정' : '➖ 판다고 가정') + '</button>' : ''; };
    // nw-list-v1 (jacob 12-10 보강판 B안 '우리 선수 + 영입 후보 한 목록'): one list in grade order instead of six cards — 우리 주전 · 2순위 ·
    // 유망주 and the 영입 후보 side by side on one scale, the 가정 buttons on each row (results stay in 가정해 보기)
    var L = [], row = function (o) { L.push(o); return ''; };
    var mine = function (lab, p, why, kind) { var f = p ? (p.plan ? p.fit : fitOf(d, p, s, role)) : null; return row({ kind: kind, lab: lab, name: p && p.name, sub: p ? [p.age ? p.age + '세' : '', p.loanedIn ? '↩ 임대 · ' + esc(p.loanFrom || '') : '', p.contract && !p.loanedIn ? (Y.activeContract(d, p) ? '계약 ' + esc(p.contract.slice(0, 7)) : '계약 상태 확인 필요') : ''].filter(Boolean).join(' · ') : why, f: p ? f : null, g: p ? gr(f) : '', vs: kind === 'st' && p ? '<span class="nw-mut">비교 기준</span>' : '', act: sellB(p) }); };
    mine(count(h) ? '주전 (가정 반영)' : '지금 주전', s.st, '주전 자리가 비어 있어요', 'st') + mine('2순위', s.bk, s.cover ? '급하면 ' + esc(ln(s.cover.name)) + ' (원래 ' + esc(Y.dkPos(s.cover.pos)) + ')' : '원래 ' + esc(k) + ' 없음', 'bk') + mine('유망주', pro, '21세 이하 · 우리 팀에 없어요', 'pro');
    C.forEach(function (r, i) {
      var pl = r.pl, raw = pl.raw || {}, inH = h.add.some(function (a) { return cn(a.n) === cn(pl.name); }), swapTo = inH ? null : h.add.filter(function (a) { return a.k === s.k; })[0] || null, over = Y.scOver(d, pl), free = Y.scFree ? Y.scFree(pl) : false;
      var sub = [pl.age ? pl.age + '세' : '', raw.club || '', raw.pos || ''].filter(Boolean).map(esc).join(' · ');
      var tags = [free ? '자유계약' : esc(Y.scMoneyText(pl)), over ? '<span class="bad">지금 예산 넘음</span>' : '', pl.wage ? '주급 ' + wage(pl.wage) : ''].filter(Boolean).join(' · ');
      var v = s.st && !inH ? vsOf(d, s, r) : null, pl0 = placeOf(d, s, r), vs = inH ? '가정해 둔 선수예요 · 결과는 가정해 보기에서' : (v == null ? '' : '<span class="' + (v > 0 ? 'good' : v < 0 ? 'bad' : '') + '">' + (v > 0 ? '▲ 주전보다 한 등급 이상 위' : v < 0 ? '▼ 주전보다 아래' : '≈ 주전과 비슷') + '</span> · ') + '영입하면 <b>' + (pl0 === 'st' ? '주전' : pl0 === 'bk' ? '2순위' : '3순위') + '</b>';
      // Fable 2nd ⑧: scouting's own tags (원래 다른 자리 · 반대쪽 · 능력치 미확인 …) travel with the card
      var fl = (r.ev.flags || []).filter(function (f) { return f && /^(near|side|blind|misfit|contract)$/.test(f[0]); }).slice(0, 2).map(function (f) { return '<span class="nw-flag" title="' + esc(f[2] || '') + '">' + esc(f[1]) + '</span>'; }).join('');
      if (Y.scBlocked && Y.scBlocked(r.pl)) fl = '<span class="nw-flag" title="' + (Y.scNoSale && Y.scNoSale(r.pl) ? '소속 팀이 팔지 않는다고 FM에 나와요' : '30일 넘게 부상이에요') + '">' + (Y.scNoSale && Y.scNoSale(r.pl) ? '🚫 매각 불가' : '🩹 장기 부상') + '</span>' + fl;   // rc-nosale-v1
      return row({ kind: 'cand', lab: '영입 후보', name: pl.name, sub: sub + (fl ? ' <span class="nw-fl">' + fl + '</span>' : '') + '<br>' + tags, f: r.ev.fit, g: gr(r.ev.fit) + '<small class="nw-v" title="스카우팅 오늘의 답 점수 (몸값 · 성장 · 위험까지 섞인 값)">영입 ' + (Y.scGrade(r.ev.total) || '–') + '</small>', vs: vs, act: '<button type="button" class="ns-btn main" data-nwadd="' + i + '"' + (inH ? ' disabled>✓ 가정 중' : swapTo ? ' title="이 자리에 가정해 둔 ' + esc(ln(swapTo.n)) + ' 대신 이 선수로 바꿔요 · 예산은 한 번만 계산해요">⇄ ' + esc(ln(swapTo.n)) + ' 대신' : full ? ' disabled title="가정은 2개까지예요">✚ 영입 가정' : '>✚ 영입 가정') + '</button>' });
    });
    if (!C.length) row({ kind: 'cand none', lab: '영입 후보', name: null, sub: '스카우팅 목록에 이 자리 선수가 없어요 · FM에서 쇼트리스트에 올리거나 스카우팅 센터를 열면 읽어 와요', f: null, g: '', vs: '', act: '<button type="button" class="ns-btn main" data-nsgo="scout">🔎 후보 찾기</button>' });
    UI.cands = C;
    return '<div class="card ns-card nw-cmp"><h3>' + esc(ko(k)) + ' 비교<small>등급 = 이 자리 역할 적합도 (스카우팅과 같은 저울) · 보이는 정보만</small><button type="button" class="ns-lnk" data-nsgo="scout" style="margin-left:auto">스카우팅에서 더 보기 ›</button></h3>'
      + (s.why.length ? '<p class="nw-why ' + s.lv + '">' + esc(s.why.join(' · ')) + '</p>' : '')
      + (s.out ? '<p class="nw-why warn">🩹 ' + esc(ln(s.st.name)) + ' ' + wk(s.out) + ' 결장 → ' + (s.inn ? '지금 대신 설 선수: <b>' + esc(s.inn.name) + '</b>' + (s.inn === s.cover ? ' (원래 ' + esc(Y.dkPos(s.inn.pos)) + ', 이 자리에만 계산)' : ' (2순위)') : '<b>안에서 대신 설 선수가 없어요</b> · 아래 영입 후보를 먼저 지켜보세요') + '</p>' : '') + listHtml(L) + '</div>';
  }
  function hypo(d, A, h) {
    var B = count(h) ? check(applied(d, h)) : null, rows = B ? diff(d, A, B, h) : []; UI.hyRows = rows;
    var at = function (a) { var r = B && B.rows.filter(function (x) { return x.k === a.k; })[0]; if (!r) return a.k; var f = function (L) { return L.some(function (p) { return cn(p.name) === cn(a.n); }); }; return a.k + ' ' + (f(r.st) ? '주전' : f(r.bk.slice(0, r.need)) ? '2순위' : '3순위 이하'); };
    var list = h.add.map(function (a, i) { return '<div class="nw-hl"><span>✚ 영입 <b>' + esc(a.n) + '</b> (' + esc(at(a)) + ')</span><button type="button" class="ns-lnk" data-nwundo="a' + i + '">↩ 되돌리기</button></div>'; }).join('')
      + h.sell.map(function (n, i) { var lo = (d.squad || []).some(function (p) { return p.loanedIn && cn(p.name) === cn(n); }); return '<div class="nw-hl"><span>➖ ' + (lo ? '임대 끝 (원 소속팀 복귀)' : '매각') + ' <b>' + esc(n) + '</b></span><button type="button" class="ns-lnk" data-nwundo="s' + i + '">↩ 되돌리기</button></div>'; }).join('');
    var tbl = rows.length ? '<table class="nw-t"><tr><th></th><th>지금</th><th>가정하면</th></tr>' + rows.map(function (r) { return '<tr' + (r[4] ? ' title="' + esc(r[4]) + '"' : '') + '><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td><td class="' + r[3] + '">' + esc(r[2]) + '</td></tr>'; }).join('') + '</table>' : (count(h) ? '<p class="ns-none">자리별 주전 · 2순위는 그대로예요.</p>' : '');
    return '<div class="card ns-card nw-hy"><h3>가정해 보기<small>야고비 안 계획일 뿐 · FM에는 아무것도 안 보내요 · 가정은 2개까지</small></h3>'
      + (count(h) ? list + tbl + '<p class="ns-foot">바뀐 줄만 보여요 · 이적료는 FM 몸값 범위, 주급은 지금 받는 주급 기준이에요.' + (h.sell.length ? ' 판 선수가 빠지면 팀 적합도가 얼마나 떨어지는지는 <button type="button" class="ns-lnk" data-nsgo="market">📉 빠지면 얼마나 약해지나</button>에서 봐요.' : '') + '</p><button type="button" class="ns-lnk" data-nwundo="all">모두 지우기</button>'
        : '<p class="ns-none">후보 카드의 <b>✚ 영입했다고 가정</b>이나 우리 선수의 <b>➖ 판다고 가정</b>을 누르면, 주전 · 2순위 · 예산이 어떻게 바뀌는지 여기 보여요.</p>') + '</div>';
  }
  function missHtml(d, SP) {
    var o = UI.miss, body = '';
    if (o) { var L = missing(d, SP); body = '<table class="nw-t"><tr><th>둘이 빠지면</th><th>대신 서는 선수</th></tr>' + L.map(function (x) { return '<tr><td>' + esc(x.who) + '</td><td class="' + x.lv + '">' + esc(x.fill) + '</td></tr>'; }).join('') + '</table><p class="ns-foot">같은 줄에 선 주전 둘을 빼고 스쿼드 진단과 같은 규칙으로 다시 채워요 · 한 선수는 한 자리만 · 33세 이상 · 19세 이하는 노랑</p>'; }
    return '<div class="ns-fold' + (o ? ' open' : '') + '"><button type="button" data-nwmiss="1">' + (o ? '▾ ' : '▸ ') + '🩹 두 자리 동시 결장 검사 (같은 줄 주전 둘이 빠지면)</button>' + (o ? '<div class="ns-fb">' + body + '</div>' : '') + '</div>';
  }
  function bucket() { var v = document.getElementById('view-nsp'), w = (v && v.clientWidth) || window.innerWidth || 1600; return w > 1500 ? 3 : w >= 1100 ? 2 : 1; }
  function html(d) {
    if (live(d)) return '<p class="ns-guide">⚽ 경기 중에는 보강판 계산을 쉬어요. 경기가 끝나면 다시 보여요.</p>';
    var h = H(d), inSq = {}; (d.squad || []).forEach(function (p) { inSq[cn(p.name)] = 1; });
    var h2 = { add: h.add.filter(function (a) { return !inSq[cn(a.n)]; }), sell: h.sell.filter(function (n) { return inSq[cn(n)]; }) };
    if (h2.add.length !== h.add.length || h2.sell.length !== h.sell.length) { h = h2; try { setH(d, h); } catch (e) { } }
    var mk = (d.version || '') + '|' + (d.gameDate || '') + '|' + JSON.stringify(h), A, SP;
    if (UI.memo.k === mk && UI.memo.d === d) { A = UI.memo.A; SP = UI.memo.SP; } else { A = check(applied(d, { add: [], sell: [] })); SP = board(d, count(h) ? check(applied(d, h)) : A); UI.memo = { k: mk, d: d, A: A, SP: SP }; }
    if (!SP.length) return '<p class="ns-guide">선수단을 아직 못 읽었어요. FM에서 스쿼드 화면을 한 번 열어 주세요.</p>';
    // Fable 3rd ③: after a 가정 the depth rows may reorder (the signing can land in CB2 while CB1 was picked): follow the man
    if (UI.follow) { var fw = SP.filter(function (x) { return (x.st && x.st.name === UI.follow) || (x.bk && x.bk.name === UI.follow); })[0]; if (fw) UI.sel = fw.id; UI.follow = null; }
    var s = SP.filter(function (x) { return x.id === UI.sel; })[0];
    if (!s) { s = SP.slice().sort(function (a, b) { return (a.r.score || 0) - (b.r.score || 0); })[0]; UI.sel = s.id; }
    var pk = {}; SP.forEach(function (x) { if (x.lv !== 'good' && (!pk[x.k] || x.lv === 'bad')) pk[x.k] = x.lv; });   // urg-one-v1: count positions, not pitch spots (= the 급한 자리 strip)
    var bad = Object.keys(pk).filter(function (k) { return pk[k] === 'bad'; }).length, warn = Object.keys(pk).length - bad, m = d.market || {};
    var pitch = '<div class="card ns-card ns-pc"><h3>자리별 주전 · 2순위<small>' + esc((d.squad || []).some(function (p) { return (p.apps || 0) > 0 || (p.minutes || 0) > 0; }) ? '모양: 이번 시즌 가장 많이 쓴 포메이션 (스쿼드 진단과 같은 기준)' : '모양: FM 지금 선발 기준 · 아직 시즌 경기가 없어요 (스쿼드 진단과 같은 기준)') + '</small></h3>'
      + '<div class="ns-pitch' + (function () { var u = {}; SP.forEach(function (s) { u[s.y] = 1; }); var c = {}, ok = true; SP.forEach(function (q) { (c[q.y] = c[q.y] || []).push(+q.x); }); Object.keys(c).forEach(function (k) { var X = c[k].sort(function (a, b) { return a - b; }); if (X[0] < 12 || X[X.length - 1] > 88) ok = false; for (var i = 1; i < X.length; i++) if (X[i] - X[i - 1] < 24) ok = false; }); return (Object.keys(u).length >= 6 ? ' ns-r6' : '') + (ok ? ' ns-w4' : '');   /* ns-w4 only when every pair in a row is ≥24% apart (lane grids and staggered rows keep the narrower card) */ })() + '">' + SP.map(slotHtml).join('') + '</div>'   // stagger-v2 (jacob 12-10 'CM이랑 CDM 너무 가까운데'): six rows get a taller pitch
      + '<p class="ns-foot"><span class="bad">빨강</span> 급함 · <span class="warn">노랑</span> 주의 · <span class="good">초록</span> 탄탄 (스쿼드 진단과 같은 판정) · 윗줄 주전, 아랫줄 2순위 · <b class="ns-new">가정</b> 가정한 영입 · ↩ 임대 온 선수</p>'
      + '<p class="ns-foot">등급 S 월드클래스 · A 아주 좋음 · B 좋음 · C 보통 · D 부족 · E 한참 부족 — 그 자리 역할에 능력치가 얼마나 맞는지예요.</p></div>';
    var top = '<p class="ns-guide">ℹ️ <b>약한 자리를 누르면</b> 우리 선수와 영입 후보를 같은 등급으로 비교해요. <b>✚ 영입했다고 가정</b>하면 주전 · 2순위 · 예산이 어떻게 바뀌는지 바로 보여요. 야고비 안 계획일 뿐 FM은 안 바뀌어요.</p>'
      + '<div class="nw-strip"><span>빨강 자리 <b class="bad">' + bad + '</b> · 노랑 <b class="warn">' + warn + '</b></span><span>이적 예산 <b>' + esc(m.transferBudget || '–') + '</b></span><span>주급 여유 <b>' + esc(m.wageLeft || '–') + '</b></span><span>기준 ' + esc(d.gameDate || '') + '</span></div>';
    // Fable 3rd ②: in two columns the 가정 result sits under the compare card that makes it; the two-out fold goes under the pitch
    var CM = compare(d, s, h), MS = missHtml(count(h) ? applied(d, h) : d, SP), CP = CM + MS, HY = hypo(d, A, h), b = bucket(); UI.bk = b;
    // nw-stack-v1 (jacob 12-10 "이거 위아래로 합치고" · "가로 줄이면"): wide windows too — the 가정 result sits right under the compare card that makes it,
    // and the pitch gives up width so that column is wide enough for the three cards in a row
    var main = b === 3 ? '<div class="nw-main n3">' + pitch + '<div class="ns-col">' + CM + '</div><div class="ns-col">' + HY + MS + '</div></div>'
      : b === 2 ? '<div class="nw-main n2"><div class="ns-col">' + pitch + MS + '</div><div class="ns-col">' + CM + HY + '</div></div>' : '<div class="nw-main n1"><div class="ns-col">' + pitch + CP + HY + '</div></div>';
    // nsp-bar-v1 (Yagobi-Lite audit ④: at 1203×616 the 가정 result and 되돌리기 sat ~900 px down): in one column or a short window, a bar
    //   stays at the bottom of the room with the money line, '결과 보기' and the undo of the last step (a swap goes back to the man before).
    var bar = '';
    if (count(h) && (b === 1 || (window.innerHeight || 900) < 760)) {
      var mr = (UI.hyRows || []).filter(function (r) { return r[0] === '이적 예산' || r[0] === '주급 여유'; });
      bar = '<div class="nw-bar"><span>가정 <b>' + count(h) + '</b>개' + mr.map(function (r) { return ' · ' + esc(r[0]) + ' <b class="' + r[3] + '">' + esc(String(r[2]).replace(/ \(.*$/, '')) + '</b>'; }).join('') + '</span>'
        + '<span class="nw-bb"><button type="button" class="ns-lnk" data-nwjump>결과 보기 ↓</button>' + (UI.last ? '<button type="button" class="ns-btn" data-nwlast>↩ 방금 ' + (UI.prev ? '바꾼 것' : '가정') + ' 취소</button>' : '<button type="button" class="ns-btn" data-nwundo="all">↩ 모두 지우기</button>') + '</span></div>';
    }
    return top + main + bar;
  }
  function css() {
    if (document.getElementById('nw-css')) return;
    var c = document.createElement('style'); c.id = 'nw-css';
    c.textContent = '.nw-strip{display:flex;flex-wrap:wrap;gap:8px 18px;font-size:13px;color:var(--muted)}.nw-strip b{color:var(--ink)}'
      + '.nw-main{display:grid;gap:14px;align-items:start}.nw-main.n3{grid-template-columns:minmax(540px,640px) minmax(0,1.2fr) minmax(320px,.8fr)}.nw-main.n2{grid-template-columns:minmax(520px,1fr) minmax(0,1fr)}.nw-main.n1{grid-template-columns:1fr}'
      + '.ns-slot[data-nwsel]{cursor:pointer;width:clamp(104px,19.3%,210px)}.ns-pc .ns-pitch{height:800px}.ns-pc .ns-pitch.ns-r6{height:960px}.ns-pc .ns-pitch.ns-w4 .ns-slot[data-nwsel]{width:clamp(124px,23%,250px)}.ns-pc .ns-sp b{font-size:14px}.ns-pc .ns-chip{font-size:13.5px}@media (min-width:1800px){.ns-slot[data-nwsel]{padding:7px 8px 8px}.ns-pc .ns-sp b{font-size:14px}.ns-pc .ns-sp small{font-size:12px}.ns-pc .ns-chip{font-size:14px;padding:5px 9px}.ns-pc .ns-ln + .ns-ln{margin-top:4px}}'   /* ns-big-v1 (jacob 12-10 '좀 더 키워도') */ + '.ns-slot.nw-on{outline:2px solid var(--acc);outline-offset:2px}.ns-slot .ns-chip{cursor:pointer}.ns-inj{font-style:normal;font-size:12px;color:var(--bad);margin-left:4px;white-space:nowrap}.nw-fl{display:flex;flex-wrap:wrap;gap:4px}.nw-flag{font-size:12px;padding:1px 6px;border-radius:6px;background:rgba(var(--uic3_17_1r, 255, 190, 60), .14);color:var(--warn)}.nw-cv{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.nw-cs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.nw-c{background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:9px 10px;min-width:0;display:flex;flex-direction:column;gap:3px}'
      + '.nw-c>small{font-size:12px;color:var(--muted);font-weight:700}.nw-n{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.nw-no{color:var(--faint)}.nw-s{font-size:12px;color:var(--muted);line-height:1.45}'
      + '.nw-g{display:flex;align-items:baseline;gap:8px;min-height:26px}.nw-g .scg{font-size:20px}.nw-g .nw-unk{font-size:13px;color:var(--faint)}.nw-v{font-size:12px;color:var(--faint)}[data-theme="light"] #view-nsp .nw-v,[data-theme="light"] #view-nsp .nw-no,[data-theme="light"] #view-nsp .nw-unk,[data-theme="light"] #view-nsp .ns-empty{color:var(--muted)}[data-theme="light"] #view-nsp .nw-flag{color:var(--uic2_9_1, #7a4500);background:rgba(var(--uic2_14_1r, 214, 140, 0), .16)}.nw-c.cand{border-color:rgba(var(--acc-rgb,122,31,43),.45)}.nw-c .ns-btn,.nw-c .ns-lnk{align-self:flex-start;margin-top:4px}'
      + '.nw-c button[disabled]{opacity:.55;cursor:default}.nw-why{margin:0 0 8px;font-size:12.5px}'
      + '.nw-ls{display:flex;flex-direction:column;border-top:1px solid var(--hair)}.nw-r{display:grid;grid-template-columns:64px minmax(0,1fr) auto auto;align-items:center;gap:4px 10px;padding:7px 6px;border-bottom:1px solid var(--hair);font-size:13px}.nw-rl{font-size:12px;color:var(--muted);font-weight:700}.nw-rn{min-width:0;display:flex;flex-direction:column}.nw-rn b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14px}.nw-rn small{font-size:12px;color:var(--muted);line-height:1.4;overflow-wrap:anywhere}.nw-rg{display:flex;align-items:baseline;gap:6px;white-space:nowrap}.nw-rg .scg{font-size:18px}.nw-rg .nw-unk{font-size:12.5px;color:var(--faint)}.nw-rl{grid-row:1/span 2}.nw-rn{grid-column:2}.nw-rg{grid-column:3;grid-row:1}.nw-ra{grid-column:4;grid-row:1/span 2}.nw-rv{grid-column:2/4;grid-row:2;font-size:12px;color:var(--muted);line-height:1.4}.nw-rv:empty{display:none}.nw-rn small br{display:none}.nw-ra:empty{display:none}.nw-ra .ns-btn{white-space:nowrap}'
      + '.nw-r.k-st{background:var(--soft);border-radius:8px}.nw-r.k-cand .nw-rl{color:var(--acc)}.nw-r.none{opacity:.75}.nw-r button[disabled]{opacity:.55;cursor:default}@container nsp (max-width:520px){.nw-r{grid-template-columns:56px minmax(0,1fr) auto}.nw-ra{grid-column:2/-1;grid-row:auto}}'
      + '.nw-t{width:100%;border-collapse:collapse;font-size:12.5px;table-layout:fixed}.nw-t td{overflow-wrap:anywhere}.nw-t th,.nw-t td{padding:5px 6px;border-bottom:1px solid var(--hair);text-align:left;vertical-align:top}.nw-t th{color:var(--muted);font-weight:600}'
      + '.nw-bar{position:sticky;bottom:0;z-index:5;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 14px;margin-top:12px;padding:9px 14px;background:var(--panel);border:1px solid var(--line);border-radius:10px;box-shadow:0 -6px 18px rgba(0,0,0,.28);font-size:13px}.nw-bar b:not(.bad):not(.good){color:var(--ink)}.nw-bb{display:flex;gap:10px;align-items:center}'
      + '.nw-hl{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid var(--hair);font-size:13px}'
      + '@container nsp (max-width:760px){.nw-cs{grid-template-columns:repeat(2,minmax(0,1fr))}}';
    document.head.appendChild(c);
  }
  // ── clicks (inside #view-nsp only) ──
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t || !t.closest('#view-nsp')) return; var d = Y.state && Y.state.data; if (!d) return;
    var b, h, repaint = function () { try { Y.mods.nsp.paint(d); } catch (x) { } };
    if ((b = t.closest('[data-nwsel]'))) { UI.sel = b.getAttribute('data-nwsel'); repaint(); return; }
    if ((b = t.closest('[data-nwmiss]'))) { UI.miss = !UI.miss; repaint(); return; }
    if ((b = t.closest('[data-nwadd]'))) { if (b.disabled) return; var r = (UI.cands || [])[+b.getAttribute('data-nwadd')], s = (UI.memo.SP || []).filter(function (x) { return x.id === UI.sel; })[0]; h = H(d); if (!r || !s) return;
      // nsp-swap-v1 (Yagobi-Lite audit ④): a second candidate for a place that already has one replaces it (the old fee leaves the sum)
      var sw = -1; h.add.forEach(function (a, j) { if (sw < 0 && a.k === s.k) sw = j; }); if (sw < 0 && count(h) >= MAXH) return;
      var pl = r.pl, raw = pl.raw || {}, ent = ({ n: pl.name, id: raw.id != null ? raw.id : null, k: s.k, age: pl.age || null, rt: pl.rating || raw.rating || 0, vmin: raw.valueMin || '', vmax: raw.valueMax || '', w: pl.wage || 0, free: !!(Y.scFree && Y.scFree(pl)), fit: r.ev.fit == null ? null : r.ev.fit, role: placeOf(d, s, r), over: s.st ? s.st.name : '' });
      if (sw >= 0) { UI.prev = h.add[sw]; h.add[sw] = ent; UI.last = 'a' + sw; } else { h.add.push(ent); UI.prev = null; UI.last = 'a' + (h.add.length - 1); }
      UI.follow = pl.name; setH(d, h); repaint(); return; }
    if ((b = t.closest('[data-nwsell]'))) { if (b.disabled) return; var n = b.getAttribute('data-nwsell'); h = H(d); var i = h.sell.indexOf(n); if (i >= 0) h.sell.splice(i, 1); else if (count(h) < MAXH) { h.sell.push(n); UI.last = 's' + (h.sell.length - 1); UI.prev = null; } setH(d, h); repaint(); return; }
    if ((b = t.closest('[data-nwjump]'))) { var hy = document.querySelector('#view-nsp .nw-hy'); if (hy) hy.scrollIntoView({ block: 'start' }); return; }
    if ((b = t.closest('[data-nwlast]'))) { h = H(d); var L = UI.last || ''; if (L[0] === 'a' && h.add[+L.slice(1)]) { if (UI.prev) h.add[+L.slice(1)] = UI.prev; else h.add.splice(+L.slice(1), 1); } else if (L[0] === 's' && h.sell[+L.slice(1)] != null) h.sell.splice(+L.slice(1), 1); UI.last = null; UI.prev = null; setH(d, h); repaint(); return; }
    if ((b = t.closest('[data-nwundo]'))) { UI.last = null; UI.prev = null; var u = b.getAttribute('data-nwundo'); h = H(d); if (u === 'all') h = { add: [], sell: [] }; else if (u[0] === 'a') h.add.splice(+u.slice(1), 1); else h.sell.splice(+u.slice(1), 1); setH(d, h); repaint(); return; }
  });
  Y.mods.nspnow = { html: function (d) { css(); return html(d); }, ui: UI, bucket: bucket, _: { applied: applied, check: check, board: board, missing: missing, diff: diff, H: H } };
})();
