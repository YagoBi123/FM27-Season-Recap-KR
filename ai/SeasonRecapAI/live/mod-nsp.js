/* 야고비 6 · 이적시장 › 🧳 다음 시즌 준비 (nsp-v1, 2026-12-09, jacob "시즌 끝나고 다음 시즌 스쿼드 준비할 수 있는 창, FM보다 발전된 버전")
 * One board for the summer: who really stays next season (contract ends, loan players going back, sales agreed, our loanees coming back),
 * the next season's eleven on a pitch filled by itself (two deep per spot), the holes in red/yellow, a to-do list with buttons to the
 * screens that do the work, prospects in their own section, and a squad-registration check against the rules we can read.
 * The manager can change the formation, drag men between spots, put a scouting target or a man of his own in a spot, mark re-sign /
 * sell / loan out. All of that is Yagobi's own plan (careerKey 'nsplan'); nothing is sent to FM (NO FM COMMANDS). Visible values only.
 * Weight: loaded only when the tab opens (app.js renderNsp); no timers, no observers.
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.nsp) return;
  var esc = Y.esc, DK_KO = Y.DK_KO || {};
  var NEAR = { GK: [], RB: ['RW', 'CB', 'LB'], LB: ['LW', 'CB', 'RB'], CB: ['CDM', 'RB', 'LB'], CDM: ['CM', 'CB'], CM: ['CDM', 'CAM'], CAM: ['CM', 'RW', 'LW', 'ST'], RW: ['LW', 'CAM', 'RB'], LW: ['RW', 'CAM', 'LB'], ST: ['CAM', 'RW', 'LW'] };
  var ORDER = ['GK', 'CB', 'ST', 'CDM', 'CM', 'CAM', 'RB', 'LB', 'RW', 'LW'];   // who gets filled first (spine first)
  var UI = { sel: null, fold: {}, addOpen: false };
  var S0 = { d: null };

  function cn(n) { return Y.cleanName ? Y.cleanName(n || '') : String(n || '').trim(); }
  function ln(n) { return Y.lastName ? Y.lastName(n) : String(n || '').split(' ').slice(-1)[0]; }
  function dkPos(p) { try { return Y.dkPos(p); } catch (e) { return 'CM'; } }
  function key(d) { return Y.careerKey(d, 'nsplan'); }
  function load(d) { var s = Y.loadJson(key(d), null); if (!s || typeof s !== 'object') s = {}; s.v = 1; s.pins = s.pins || {}; s.keep = s.keep || {}; s.sell = s.sell || {}; s.pro = s.pro || {}; s.add = s.add || []; s.done = s.done || {}; s.shapes = Array.isArray(s.shapes) ? s.shapes.slice(0, 8) : []; return s; }
  function save(d, s) { Y.saveJson(key(d), s); }

  // ── the season being planned ─────────────────────────────
  // T = the first day of the season being planned: this summer while the season is over or from May to August, else next summer.
  // nsp-cal-v1 (Fable 12-09 ①): leagues that run by calendar year (season "2027": K리그 · MLS · 북유럽 · 일본) start on 1 January.
  function target(d) {
    var g = String(d.gameDate || '').slice(0, 10), y = +g.slice(0, 4) || 2026, m = +g.slice(5, 7) || 7, se = String(d.season || '').trim();
    var cal = /^\d{4}$/.test(se), ty, T, lab, from;
    if (cal) {
      var sy = +se; ty = d.seasonComplete ? sy + 1 : m <= 2 && sy === y ? y : sy + 1;
      T = ty + '-01-01'; lab = String(ty); from = (ty - 1) + '-01-01';
    } else {
      ty = d.seasonComplete || m <= 8 ? y : y + 1;
      if (!d.seasonComplete && m >= 7 && m <= 8) ty = y;   // pre-season: the season about to start
      T = ty + '-07-01'; lab = String(ty).slice(2) + '/' + String(ty + 1).slice(2); from = (ty - 1) + '-07-01';
    }
    var at = function (i) { return cal ? (ty + i) + '-01-01' : (ty + i) + '-07-01'; }, labOf = function (i) { return cal ? String(ty + i) : String(ty + i).slice(2) + '/' + String(ty + i + 1).slice(2); };
    return { T: T, y: ty, lab: lab, g: g, pre: g >= T, cal: cal, from: from, at: at, labOf: labOf };
  }
  function yrs(a, b) { var x = Date.parse(a), y = Date.parse(b); return x && y ? (y - x) / 31557600000 : 0; }
  function ageAt(p, tg) { var a = +p.age || 0; if (!a) return 0; return a + Math.max(0, Math.round(yrs(tg.g, tg.T))); }

  // ── who stays, who goes, who comes back ──────────────────
  function people(d, S) {
    var tg = target(d), m = d.market || {}, sq = (d.squad || []).filter(function (p) { return p && p.name; });
    var pend = {}; try { pend = Y.leaveSet ? Y.leaveSet(d) : {}; } catch (e) { pend = {}; }
    var seasonFrom = tg.from;
    // nsp-loan-v2 (Fable 12-09 ②): FM's own flag on the player first (a loan from last season or a cut list still counts), this season's arrivals list second
    var loanIn = {}; (m.arrivals || []).forEach(function (a) { if (a && a.loan && a.player && String(a.date || '') >= seasonFrom && String(a.date || '') < tg.T) loanIn[cn(a.player)] = a; });
    // a loan signed in the last two months before T by a man with no games yet is a loan for the planned season, not one that ends
    var late = new Date(Date.parse(tg.T) - 60 * 864e5).toISOString().slice(0, 10), fresh = {};
    (m.arrivals || []).forEach(function (a) { if (a && a.loan && a.player && String(a.date || '') >= late && String(a.date || '') < tg.T) fresh[cn(a.player)] = 1; });
    sq.forEach(function (p) { var n = cn(p.name); if (p.loanedIn) loanIn[n] = { club: p.loanFrom || (loanIn[n] || {}).club || '' }; if (loanIn[n] && fresh[n] && !(p.apps > 0)) delete loanIn[n]; });
    var maxM = Math.max.apply(null, sq.map(function (p) { return p.minutes || 0; }).concat([1]));
    var go = [], stay = [];
    sq.forEach(function (p) {
      var n = cn(p.name), why = null, kind = '';
      if (S.sell[n]) { why = '팔 예정 (내 계획)'; kind = 'sell'; }
      else if (S.pro[n] === 'loan') { why = '임대 보낼 예정 (내 계획)'; kind = 'loanout'; }
      else if (pend[n]) { why = 'FM에서 이적 합의'; kind = 'agreed'; }
      else if (loanIn[n] && !tg.pre && !S.keep[n]) { why = '임대 끝 · ' + (loanIn[n].club || '원래 팀') + '(으)로'; kind = 'loanback'; }
      else if (Y.activeContract(d, p) && p.contract < tg.T && !tg.pre && !S.keep[n]) { why = '계약 끝 (' + String(p.contract).slice(0, 7).replace('-', '.') + ')'; kind = 'contract'; }
      var x = { p: p, n: n, k: Y.dkKey ? Y.dkKey(p) : p.keeper ? 'GK' : dkPos(p.pos), age: ageAt(p, tg), share: (p.minutes || 0) / maxM, kind: kind, why: why, src: 'sq', loanFrom: loanIn[n] ? loanIn[n].club : '' };
      x.key = x.share >= 0.4 || (p.card || 0) >= 70;
      (why ? go : stay).push(x);
    });
    // our men out on loan come back (youth list carries onLoan; senior loans out of this season from the departures list)
    var back = [], inSq = {}; sq.forEach(function (p) { inSq[cn(p.name)] = 1; });
    var yp = ((d.youth || {}).players || []).filter(function (p) { return p && p.name; });
    yp.forEach(function (p) { var n = cn(p.name); if (p.onLoan && !inSq[n] && S.pro[n] !== 'loan') back.push({ p: p, n: n, k: dkPos(p.pos), age: ageAt(p, tg), from: p.loanClub || '', src: 'yl' }); });
    (m.departures || []).forEach(function (a) { var n = a && a.player ? cn(a.player) : ''; if (!n || !a.loan || inSq[n] || String(a.date || '') < seasonFrom || back.some(function (b) { return b.n === n; })) return; back.push({ p: { name: a.player, id: a.id }, n: n, k: '', age: 0, from: a.club || '', src: 'dl' }); });
    if (tg.pre) back = [];
    return { tg: tg, go: go, stay: stay, back: back, maxM: maxM };
  }

  // ── prospects: 21 and under next season, first team and youth teams apart ──
  function prospects(d, S, P) {
    var tg = P.tg, out = [], seen = {};
    var med = (function () { var c = (d.squad || []).map(function (p) { return p.card || 0; }).filter(Boolean).sort(function (a, b) { return a - b; }); return c.length ? c[Math.floor(c.length / 2)] : 60; })();
    P.stay.concat(P.go.filter(function (x) { return x.kind === 'loanout'; })).forEach(function (x) { if (x.age && x.age <= 21) { seen[x.n] = 1; out.push({ n: x.n, p: x.p, k: x.k, age: x.age, where: '1군', lv: (x.p.card || 0) >= med - 4 ? 'ready' : x.share >= 0.15 ? 'ready' : 'grow', src: 'sq' }); } });
    ((d.youth || {}).players || []).forEach(function (p) {
      var n = cn(p.name); if (!n || seen[n]) return; var a = ageAt(p, tg); if (a > 21) return; seen[n] = 1;
      var lv = p.onLoan ? 'loan' : p.firstTeam || p.path === 'starter' || p.grade === 'S' || p.grade === 'A' ? 'ready' : a >= 19 ? 'out' : 'grow';
      out.push({ n: n, p: p, k: dkPos(p.pos), age: a, where: p.onLoan ? '임대 중 · ' + (p.loanClub || '') : (p.team || (d.youth.team1 || 'U21')), lv: lv, src: 'y' });
    });
    out.forEach(function (x) { x.plan = S.pro[x.n] || ''; });
    return out.sort(function (a, b) { var o = { ready: 0, loan: 1, out: 2, grow: 3 }; return (o[a.lv] - o[b.lv]) || a.age - b.age; });
  }

  // ── scouting targets the manager can put in a spot ──
  function targets(d, S) {
    var out = [], seen = {};
    try {
      var B = (Y.scStore(d) || {}).board || {}, M = Y.scModel(d), by = {}; ((M && (M.pool || M.list)) || []).forEach(function (x) { by[x.key] = x; });
      Object.keys(B).forEach(function (k) { var b = B[k]; if (!b || b.st === 'drop' || b.st === 'done') return; var x = by[k], r = (x && x.raw) || {}; var n = cn(b.name || (x && x.name) || k); if (seen[n]) return; seen[n] = 1;
        out.push({ n: n, k: r.pos ? dkPos(r.pos) : '', age: +r.age || 0, id: r.id, st: b.st, src: 'tg', club: r.club || '' }); });
    } catch (e) { }
    (S.add || []).forEach(function (a) { var n = cn(a.n); if (!n || seen[n]) return; seen[n] = 1; out.push({ n: n, k: a.k || '', age: +a.age || 0, id: a.id, club: a.club || '', src: 'my', st: 'my' }); });
    return out;
  }

  // ── formation → spots ────────────────────────────────────
  // nsp-form-v2 (jacob 12-09 "저장해 놓은 포메도 · 변칙 포메 쓸 수도 있으니까"): besides FM's current eleven and the 28 shapes,
  // the 전술 연구실's own tactics (now + saved, placed lane by lane from their slots) and shapes kept on this board (S.shapes).
  var LAB_ROW = { GK: 'GK', D: 'D', DM: 'DM', M: 'M', AM: 'AM', ST: 'ST' }, LANE_X = { L: 10, LC: 30, C: 50, RC: 70, R: 90 };
  // nsp-drag-v1 (jacob 12-09 "드래그로 포메 변경"): FM's own position grid; a spot dragged to a free cell makes the shape (plan only, nothing to FM)
  var ROW_Y = [8, 24.6, 41.2, 57.8, 74.4, 91], GRID = [['ST', ['LC', 'C', 'RC']], ['AM', ['L', 'LC', 'C', 'RC', 'R']], ['M', ['L', 'LC', 'C', 'RC', 'R']], ['DM', ['L', 'LC', 'C', 'RC', 'R']], ['D', ['L', 'LC', 'C', 'RC', 'R']]];
  var CELL_FM = { ST: { LC: 'STCL', C: 'STC', RC: 'STCR' }, AM: { L: 'AML', LC: 'AMCL', C: 'AMC', RC: 'AMCR', R: 'AMR' }, M: { L: 'ML', LC: 'MCL', C: 'MC', RC: 'MCR', R: 'MR' }, DM: { L: 'WBL', LC: 'DMCL', C: 'DMC', RC: 'DMCR', R: 'WBR' }, D: { L: 'DL', LC: 'DCL', C: 'DC', RC: 'DCR', R: 'DR' } };
  var CELL_KO = { ST: '스트라이커', AM: '공격형 미드', M: '미드필더', DM: '수비형 미드 · 윙백', D: '수비' };
  function labKind(row, lane) { var w = lane === 'L' ? 'L' : lane === 'R' ? 'R' : ''; return row === 'GK' ? 'GK' : row === 'D' ? (w ? w + 'B' : 'CB') : row === 'DM' ? (w ? w + 'B' : 'CDM') : row === 'M' ? (w ? w + 'W' : 'CM') : row === 'AM' ? (w ? w + 'W' : 'CAM') : 'ST'; }
  function labTactics(d) {
    var T = null; try { T = Y.loadJson(Y.careerKey(d, 'tactic'), null); } catch (e) { T = null; } if (!T || typeof T !== 'object') return [];
    var out = [], seen = {}, add = function (t, now) { if (!t || !t.roles || typeof t.roles !== 'object') return; var ids = Object.keys(t.roles).filter(function (k) { return /^(GK|D|DM|M|AM|ST)_(L|LC|C|RC|R)$/.test(k); }); if (ids.length !== 11 || ids.filter(function (k) { return /^GK_/.test(k); }).length !== 1) return; var n = String(t.name || t.form || '전술').slice(0, 40); if (seen[n]) return; seen[n] = 1; out.push({ n: n, form: t.form || '', ids: ids, now: now }); };
    if (T.cur && !T.auto) add(T.cur, 1); (Array.isArray(T.saved) ? T.saved : []).slice(0, 3).forEach(function (t) { add(t, 0); });
    return out;
  }
  function slotsNeed(ids) { var need = {}; ids.forEach(function (id) { var q = id.split('_'), k = labKind(q[0], q[1]); need[k] = (need[k] || 0) + 1; }); return need; }
  function formNeed(d, S) {
    var f = S.form || 'auto', need = null, lab = '', ids = null;
    if (/^lab:/.test(f)) { var LT = labTactics(d).filter(function (t) { return 'lab:' + t.n === f; })[0]; if (LT) { ids = LT.ids; need = slotsNeed(ids); lab = LT.n; } }
    else if (/^my:/.test(f)) { var MY = (S.shapes || []).filter(function (x) { return 'my:' + x.n === f; })[0]; if (MY && MY.ids) { ids = MY.ids; need = slotsNeed(ids); lab = MY.n; } }
    else if (f !== 'auto') { try { need = Y.scFormNeed(f); } catch (e) { need = null; } lab = f; }
    if (!need) { f = 'auto'; ids = null; try { need = Y.scAutoNeed(d); } catch (e) { need = null; } lab = d.formation || 'FM 선발 모양'; }
    if (!need) need = { GK: 1, RB: 1, CB: 2, LB: 1, CDM: 2, RW: 1, CAM: 1, LW: 1, ST: 1 };
    var grid = !!(ids && UI.edit && /^my:/.test(f));
    var wb = f !== 'auto' ? /^\s*3/.test(f) : ((d.lineup || []).some(function (x) { return /WB/.test(String(x.pos || '')); }) || /^\s*3/.test(String(d.formation || '')));
    if (!need.RB) wb = false;
    return { f: f, lab: lab, need: need, wb: wb, ids: ids, grid: ids ? grid : false, side: f === 'auto' ? laneHint(d) : null };
  }
  // FM's current eleven as lane slots, so an odd shape can be kept on this board (S.shapes) even after FM's tactic changes
  function autoIds(d) { return idsOf(formNeed(d, { form: 'auto' })); }
  function idsOf(F) {
    if (F.ids) return F.ids.slice();
    var SP = spots(F), rowOf = { GK: 'GK', CB: 'D', CDM: 'DM', CM: 'M', CAM: 'AM', ST: 'ST' }, used = {};
    var laneOf = function (x) { return x <= 18 ? 'L' : x <= 40 ? 'LC' : x < 60 ? 'C' : x < 82 ? 'RC' : 'R'; };
    var out = SP.map(function (s) {
      var row = rowOf[s.k] || (/B$/.test(s.k) ? (F.wb ? 'DM' : 'D') : /W$/.test(s.k) ? (s.y < 40 ? 'AM' : 'M') : 'M');
      var lane = /^L/.test(s.k) ? 'L' : /^R/.test(s.k) ? 'R' : laneOf(s.x); if (/^(LB|RB|LW|RW)$/.test(s.k) === false && (lane === 'L' || lane === 'R')) lane = lane === 'L' ? 'LC' : 'RC';
      var id = row + '_' + lane; if (used[id]) { var alt = ['C', 'LC', 'RC'].filter(function (l) { return !used[row + '_' + l]; })[0]; if (alt) id = row + '_' + alt; } used[id] = 1; return id;
    });
    return out.length === 11 && Object.keys(used).length === 11 ? out : null;
  }
  // stagger-v1: the side FM gives each central man of its eleven (DMCL −1 · DMC 0 · DMCR +1), by place
  function laneHint(d) {
    var H = {}; (d && d.lineup || []).forEach(function (x) { if (!x || !x.pos) return; var c = String(x.pos).toUpperCase().replace(/\s+/g, ''), m = c.match(/^(?:DM|M|AM|ST|D)C([LR])?$/); if (!m) return; var k = dkPos(x.pos); (H[k] = H[k] || []).push(m[1] === 'L' ? -1 : m[1] === 'R' ? 1 : 0); });
    return H;
  }
  function spots(F) {
    if (F.ids) {   // lane by lane (전술 연구실 / saved shapes): rows spread over the pitch, lanes at fixed x
      var RO = ['ST', 'AM', 'M', 'DM', 'D', 'GK'], o2 = [], cnt = {};
      F.ids.forEach(function (id) { var q = id.split('_'), k = labKind(q[0], q[1]); cnt[k] = (cnt[k] || 0) + 1; o2.push({ id: id, k: k, i: cnt[k] - 1, row: RO.indexOf(q[0]), x: LANE_X[q[1]] }); });
      var ur = []; o2.forEach(function (s) { if (ur.indexOf(s.row) < 0) ur.push(s.row); }); ur.sort(function (a, b) { return a - b; });
      o2.forEach(function (s) { var i = ur.indexOf(s.row); s.y = F.grid ? ROW_Y[s.row] : ur.length === 1 ? 50 : 8 + i * (83 / (ur.length - 1)); });
      return o2;
    }
    var N = F.need, out = [];
    ['GK', 'LB', 'CB', 'RB', 'CDM', 'LW', 'CM', 'CAM', 'RW', 'ST'].forEach(function (k) { for (var i = 0; i < (N[k] || 0); i++) out.push({ id: k + (i + 1), k: k, i: i }); });
    // rows (top → bottom) for the pitch
    var row = function (s) {
      if (s.k === 'GK') return 5; if (s.k === 'CB') return 4;
      if (s.k === 'LB' || s.k === 'RB') return F.wb ? (N.CM ? 2 : 3) : 4;
      if (s.k === 'CDM') return 3; if (s.k === 'CM') return 2; if (s.k === 'ST') return 0;
      if (s.k === 'LW' || s.k === 'RW') return N.wideMid ? (N.CM ? 2 : N.CDM ? 3 : 1) : 1;
      return 1;   // CAM
    };
    var side = function (s) { return /^L/.test(s.k) ? 0 : /^R/.test(s.k) ? 2 : 1; };
    var R = {}; out.forEach(function (s) { s.row = row(s); (R[s.row] = R[s.row] || []).push(s); });
    Object.keys(R).forEach(function (r) { var L = R[r].sort(function (a, b) { return side(a) - side(b) || (a.k === 'CDM' ? 0 : a.k === 'CM' ? 1 : 2) - (b.k === 'CDM' ? 0 : b.k === 'CM' ? 1 : 2) || a.i - b.i; });
      L.forEach(function (s, i) { s.x = L.length === 1 ? 50 : 10 + i * (80 / (L.length - 1)); if (L.length === 2) s.x = i ? 69 : 31; if (L.length === 3) s.x = [17, 50, 83][i]; if (L.length === 4) s.x = [12.5, 37.5, 62.5, 87.5][i]; if (L.length === 2 && /^L/.test(L[0].k) && /^R/.test(L[1].k)) s.x = i ? 87.5 : 12.5; }); });   // wide-pair-v1 (jacob 12-10 '포지션 왜저래'): a row of just LW + RW (LM + RM) stands out wide, over the full-backs   // pivot-v1: four across keep a margin at the touchlines
    // stagger-v1 (jacob 12-10 '자리별 주전도 CM이랑 CDM 같은 줄에 있는 거 이상해'): CDM and CM keep their own rows (pivot-v1 put them side by
    // side). A man alone in his row stands on FM's own side of the centre (DMCL · MCR …, F.side from the line-up); one CDM over one CM that
    // FM both puts dead centre are nudged apart (CDM left, CM right) so CDM · CM · CAM never make one straight line down the middle.
    var SD = F.side || {}, lone = function (k) { return N[k] === 1 && R[{ CDM: 3, CM: 2, CAM: 1 }[k]] && R[{ CDM: 3, CM: 2, CAM: 1 }[k]].length === 1; };
    ['CDM', 'CM', 'CAM'].forEach(function (k) { if (lone(k) && SD[k] && SD[k].length === 1 && SD[k][0]) out.forEach(function (s) { if (s.k === k) s.x = 50 + SD[k][0] * 12.5; }); });   // stagger-v2: on the back four's inner columns (37.5 · 62.5)
    if (lone('CDM') && lone('CM')) { var xD = 0, xM = 0; out.forEach(function (s) { if (s.k === 'CDM') xD = s.x; if (s.k === 'CM') xM = s.x; }); if (xD === 50 && xM === 50) out.forEach(function (s) { if (s.k === 'CDM') s.x = 37.5; if (s.k === 'CM') s.x = 62.5; }); }
    // rows in use spread evenly from top to bottom (a 4-2-3-1 has no empty band where a midfield row would be)
    var used = Object.keys(R).map(Number).sort(function (a, b) { return a - b; }), Y0 = {};
    used.forEach(function (r, i) { Y0[r] = used.length === 1 ? 50 : 10 + i * (80 / (used.length - 1)); });
    out.forEach(function (s) { s.y = Y0[s.row]; });
    return out;
  }

  // ── fill the spots: the manager's pins first, then the best man of each place, then the next one as backup ──
  function score(x) { var p = x.p || {}; return (p.card || 55) + (p.rating ? (p.rating - 6.5) * 20 : 0) + Math.min(10, (x.share || 0) * 10) - (x.lent ? 6 : 0); }
  function plan(d) {
    var S = load(d), P = people(d, S), F = formNeed(d, S), SP = spots(F), PR = prospects(d, S, P), TG = targets(d, S);
    var pool = {}, info = {};
    P.stay.forEach(function (x) { if (S.pro[x.n] === 'loan') return; pool[x.n] = x; info[x.n] = x; });
    P.back.forEach(function (x) { var y = { p: x.p, n: x.n, k: x.k, age: x.age, share: 0, back: 1, from: x.from }; pool[x.n] = y; info[x.n] = y; });
    PR.forEach(function (x) { if (x.src === 'y' && (x.plan === 'up') && !pool[x.n]) { var y = { p: x.p, n: x.n, k: x.k, age: x.age, share: 0, yth: 1, lent: x.lv === 'loan' }; pool[x.n] = y; info[x.n] = y; } if (!info[x.n]) info[x.n] = { p: x.p, n: x.n, k: x.k, age: x.age, yth: 1 }; });
    TG.forEach(function (x) { info[x.n] = info[x.n] || { p: { name: x.n, id: x.id, club: x.club }, n: x.n, k: x.k, age: x.age, tg: 1, st: x.st }; });
    var pins = (S.pins[F.f] = S.pins[F.f] || {}), used = {}, A = {};
    SP.forEach(function (s) { A[s.id] = [null, null]; });
    // pins: [starter, backup] names; a pinned scouting target or youth player joins the plan
    SP.forEach(function (s) { var pn = pins[s.id] || []; [0, 1].forEach(function (j) { var n = pn[j]; if (!n || used[n]) return; var x = pool[n] || info[n]; if (!x) return; if (!pool[n]) { pool[n] = x; } A[s.id][j] = { x: x, pin: 1 }; used[n] = 1; }); });
    var by = function (k, near) { return Object.keys(pool).map(function (n) { return pool[n]; }).filter(function (x) { return !used[x.n] && x.k && (near ? (NEAR[k] || []).indexOf(x.k) >= 0 : x.k === k); }).sort(function (a, b) { return score(b) - score(a); }); };
    var order = SP.slice().sort(function (a, b) { return ORDER.indexOf(a.k) - ORDER.indexOf(b.k) || a.i - b.i; });
    [0, 1].forEach(function (j) {
      order.forEach(function (s) { if (A[s.id][j]) return; var c = by(s.k, false)[0]; if (c) { A[s.id][j] = { x: c }; used[c.n] = 1; } });
      order.forEach(function (s) { if (A[s.id][j]) return; var c = by(s.k, true)[0]; if (c) { A[s.id][j] = { x: c, near: 1 }; used[c.n] = 1; } });
    });
    var bench = Object.keys(pool).map(function (n) { return pool[n]; }).filter(function (x) { return !used[x.n]; }).sort(function (a, b) { return score(b) - score(a); });
    // spot verdicts: the same row scorer as 스쿼드 플랜 (Y.dkRow, dk-one-v1), fed with next season's men and ages (Fable 12-09 ⑦ ⑧)
    var asP = function (x) { var p = x.p || {}, o = {}; for (var k in p) o[k] = p[k]; o.name = x.n; o.age = x.age || p.age || 0; o.injured = false; if (x.tg && !o.rating) o.rating = 6.6; return o; };
    var extra = function (k) { return bench.filter(function (x) { return x.k === k; }); };
    var row1 = function (k, st, bk) { try { return Y.dkRow(k, 1, st ? [asP(st)] : [], bk.map(asP), {}, { noInj: 1 }); } catch (e) { return null; } };
    SP.forEach(function (s) {
      var st = A[s.id][0], bk = A[s.id][1], why = [], lv = 'good';
      if (!st) { lv = 'bad'; why.push('이 포지션에 주전이 없어요'); }
      else {
        var x = st.x, R = row1(s.k, x, (bk ? [bk.x] : []).concat(extra(s.k)));
        if (x.tg) why.push('영입해야 해요');
        var off = x.k && x.k !== s.k; if (off) why.push('원래 ' + (DK_KO[x.k] || x.k));
        if (R) { lv = R.lv; R.why.forEach(function (w) { why.push(w.replace(/^주전 (\d+세)$/, ln(x.n) + ' $1')); }); }
        if (x.age && x.age <= 19) why.push(x.age + '세 어린 주전');
        if (lv === 'good' && (off || x.tg)) lv = 'warn';
        s.score = R ? R.score : 50;
      }
      s.st = st; s.bk = bk; s.lv = lv; s.why = why;
    });
    // per position, for 홈 · 스카우팅 · 이적창 알림 once the season is over (app.js dkUrgent): same scorer, n = places of that position
    var KS = []; SP.forEach(function (s) { if (KS.indexOf(s.k) < 0) KS.push(s.k); });
    var rows = KS.map(function (k) {
      var ss = SP.filter(function (s) { return s.k === k; }), st = ss.filter(function (s) { return s.st; }).map(function (s) { return asP(s.st.x); }), bk = ss.filter(function (s) { return s.bk; }).map(function (s) { return asP(s.bk.x); }).concat(extra(k).map(asP));
      var R = null; try { R = Y.dkRow(k, ss.length, st, bk, {}, { noInj: 1 }); } catch (e) { R = null; }
      return R || { k: k, need: ss.length, st: st, bk: bk, score: 0, lv: 'bad', why: [] };
    });
    return { S: S, P: P, F: F, SP: SP, PR: PR, TG: TG, bench: bench, used: used, info: info, pool: pool, rows: rows };
  }

  // ── squad registration: only rules we can read or know for sure ──
  // nsp-rules-v2 (Fable 12-09 ③): English 25/8 only in England · home-grown counted among the 25 (over 21) · the planned season's league
  // after a promotion or relegation · EFL squad caps as 참고 (FM 대회 규칙 화면이 최종).
  var LG_KO = { pl: '프리미어리그', ch: '챔피언십', l1: '리그 원', l2: '리그 투' };
  function fate(d) {
    var cs = (d.careerSeasons || []).filter(function (c) { return c && c.club === d.club && (c.current || c.season === d.season); })[0], o = String((cs && cs.outcome) || '');
    if (/승격|promot/i.test(o)) return 'up'; if (/강등|releg/i.test(o)) return 'down';
    if (!d.seasonComplete) return '';
    var me = (d.table || []).filter(function (r) { return r && r.mine; })[0] || {};
    return me.zone === 'up' ? 'up' : me.zone === 'down' ? 'down' : me.zone === 'playoff' ? 'po' : 'stay';
  }
  function rules(d, L) {
    var R = null; try { R = Y.regInfo(d, true); } catch (e) { R = null; } R = R || {};
    var T = d.training || {}, hgN = {}, clubN = {};
    (T.players || []).forEach(function (p) { if (!p || !p.name || !p.homeGrown || /아니|없|no|not/i.test(p.homeGrown)) return; hgN[cn(p.name)] = 1; if (/클럽|팀에서|club/i.test(p.homeGrown)) clubN[cn(p.name)] = 1; });
    var men = Object.keys(L.used).map(function (n) { return L.pool[n] || L.info[n]; }).filter(Boolean).concat(L.bench);
    var over = men.filter(function (x) { return !x.age || x.age > 21; }), u21 = men.length - over.length;
    var hg = over.filter(function (x) { return hgN[x.n]; }).length, cl = over.filter(function (x) { return clubN[x.n]; }).length;
    var out = [], haveHG = Object.keys(hgN).length > 0, eng = '';
    try { eng = Y.regLeague ? Y.regLeague(d) : (R.pl ? 'pl' : ''); } catch (e) { eng = ''; }
    // the planned season's league
    var F = fate(d), nxt = eng, UP = { l2: 'l1', l1: 'ch', ch: 'pl' }, DN = { pl: 'ch', ch: 'l1', l1: 'l2' };
    if (eng && F === 'up') nxt = UP[eng] || eng; else if (eng && F === 'down') nxt = DN[eng] || '';
    if (F === 'up' || F === 'down') out.push(['info', '다음 시즌 리그', nxt && LG_KO[nxt] ? LG_KO[nxt] : (F === 'up' ? '승격' : '강등'), (F === 'up' ? '승격' : '강등') + '해서 다음 시즌 규정이 달라져요' + (nxt ? ' · 아래는 ' + LG_KO[nxt] + ' 기준' : ' · FM 대회 규칙 화면에서 확인')]);
    else if (F === 'po') out.push(['warn', '다음 시즌 리그', '플레이오프', '결과에 따라 규정이 달라요 · 아래는 지금 리그 기준']);
    if (R.verdict && F !== 'up' && F !== 'down') out.push([R.bad ? 'bad' : 'good', 'FM 등록 판정', R.verdict, '지금 명단 기준이에요']);
    var est = ' · 나이는 다음 시즌 추정 (생일에 따라 한 살 다를 수 있어요)';
    if (nxt === 'pl') {
      var cap = haveHG ? 17 + Math.min(8, hg) : 25;
      out.push([over.length <= cap ? 'good' : 'bad', '리그 명단 25명 (21세 이하 빼고)', over.length + ' / ' + cap + '명', (over.length <= cap ? '여유 ' + (cap - over.length) + '명' : (over.length - cap) + '명은 등록 못 해요') + est]);
      if (haveHG) out.push([hg >= 8 ? 'good' : 'warn', '자국 육성 8명 (25명 안에서)', hg + '명', hg >= 8 ? '채웠어요' : '비육성은 늘 17명까지 · 육성이 ' + hg + '명이면 명단이 ' + (17 + hg) + '명으로 줄어요']);
    } else if (nxt === 'ch') {
      out.push([over.length <= 25 ? 'good' : 'warn', '챔피언십 명단 25명 (참고)', over.length + '명', (over.length <= 25 ? '여유 ' + (25 - over.length) + '명' : (over.length - 25) + '명 많아요') + ' · 21세 이하 빼고 · FM 대회 규칙 화면에서 확인' + est]);
    } else if (nxt === 'l1' || nxt === 'l2') {
      out.push([over.length <= 22 ? 'good' : 'warn', LG_KO[nxt] + ' 명단 22명 (참고)', over.length + '명', (over.length <= 22 ? '여유 ' + (22 - over.length) + '명' : (over.length - 22) + '명 많아요') + ' · 21세 이하 빼고 · FM 대회 규칙 화면에서 확인' + est]);
    }
    if (R.euro) {
      out.push([over.length <= 25 ? 'good' : 'warn', 'UEFA A명단 25명', over.length + '명', '21세 이하 클럽 육성은 B명단으로']);
      if (haveHG) out.push([cl >= 4 ? 'good' : 'warn', 'UEFA 클럽 육성 4명', cl + '명', cl >= 4 ? '채웠어요' : '못 채운 만큼 명단 자리가 줄어요']);
    }
    if (!nxt && !R.euro) out.push(['info', '이 리그 명단 규정', '–', '야고비가 읽을 수 없는 규정이에요 · FM 대회 규칙 화면에서 확인']);
    if (haveHG && nxt !== 'pl') out.push(['info', '육성 선수 (21세 넘는)', hg + '명', '클럽 육성 ' + cl + '명 · 컵 · 대륙 대회 규정에 써요']);
    out.push(['info', '외국인 · 워크퍼밋', '–', '야고비가 읽지 못해요 · 새 선수는 FM 영입 화면에서 확인']);
    var sz = men.length;
    out.push([sz < 20 ? 'warn' : sz > 30 ? 'warn' : 'good', '계획 인원 (규정 아님)', sz + '명', (sz < 20 ? '시즌을 버티기엔 적어요 (보통 22~28명)' : sz > 30 ? '많아요 · 못 뛰는 선수가 불만을 가져요' : '알맞아요') + ' · 21세 이하 ' + u21 + '명 포함']);
    return out;
  }

  // ── to-do list for the window ────────────────────────────
  function todos(d, L, RU) {
    var out = [], S = L.S, bad = L.SP.filter(function (s) { return s.lv === 'bad'; }), noBk = L.SP.filter(function (s) { return s.st && !s.bk; });
    var hk = []; bad.forEach(function (s) { if (hk.indexOf(s.k) < 0) hk.push(s.k); });
    hk.forEach(function (k) { var ss = bad.filter(function (s) { return s.k === k; }), empty = ss.filter(function (s) { return !s.st; }).length, wy = []; ss.forEach(function (s) { s.why.forEach(function (w) { if (wy.indexOf(w) < 0) wy.push(w); }); });
      out.push({ id: 'hole-' + k, lv: 'bad', t: (DK_KO[k] || k) + (empty ? ' 주전감 ' + empty + '명' : ' 보강 ' + ss.length + '명'), s: wy.join(' · '), b: ['rec:' + ss[0].id, (DK_KO[k] || k) + ' 추천 보기'] }); });
    var nb = {}; noBk.forEach(function (s) { if (!bad.some(function (b) { return b.k === s.k; })) nb[s.k] = 1; }); var nbk = Object.keys(nb);
    if (nbk.length) out.push({ id: 'bk-' + nbk.join(''), lv: 'warn', t: '백업 ' + nbk.length + '자리', s: nbk.map(function (k) { return DK_KO[k] || k; }).join(' · ') + ' · 유망주나 싼 선수로 채워도 돼요', b: ['scout', '후보 보기'] });
    var ce = L.P.go.filter(function (x) { return x.kind === 'contract' && x.key; });
    if (ce.length) out.push({ id: 'ct-' + ce.map(function (x) { return x.n; }).join(','), lv: 'warn', t: '재계약 정하기 ' + ce.length + '명', s: ce.slice(0, 4).map(function (x) { return ln(x.n) + ' ' + x.age + '세'; }).join(' · ') + ' · 왼쪽에서 "재계약 예정"을 누르면 계획에 남아요', b: ['desk@alert', '계약 센터'] });
    var li = L.P.go.filter(function (x) { return x.kind === 'loanback' && x.share >= 0.35; });
    if (li.length) out.push({ id: 'li-' + li.map(function (x) { return x.n; }).join(','), lv: 'warn', t: '임대 선수 완전 영입 검토', s: li.map(function (x) { return ln(x.n); }).join(' · ') + ' · 많이 뛰었어요. FM에서 원래 팀에 제의해 봐요', b: ['market', '시장 현황'] });
    var lo = L.PR.filter(function (x) { return x.lv === 'out' && x.plan !== 'up' && x.plan !== 'loan' && !L.used[x.n]; });
    if (lo.length) out.push({ id: 'lo-' + lo.length, lv: 'info', t: '임대 보낼 유망주 ' + lo.length + '명', s: lo.slice(0, 4).map(function (x) { return ln(x.n) + ' ' + x.age + '세'; }).join(' · ') + ' · 뛸 자리가 없으면 임대가 성장에 좋아요', b: ['desk@loan', '임대 장부'] });
    var sur = L.bench.filter(function (x) { return x.age >= 24 && x.share < 0.2; });
    if (sur.length >= 2) out.push({ id: 'sur-' + sur.length, lv: 'info', t: '자리 없는 선수 ' + sur.length + '명', s: sur.slice(0, 4).map(function (x) { return ln(x.n); }).join(' · ') + ' · 선수가 떠나면 주급 예산에 여유가 생길 수 있어요', b: ['desk@value', '방출 후보'] });
    // plus-v1 (시즌 사이 할 일 한 장, folded in here so 홈 has no second to-do card): long injuries · youth intake · the transfer window
    var inj = (d.injuries || []).filter(function (x) { return x && x.player && (+x.days || 0) >= 21; }).sort(function (a, b) { return b.days - a.days; });
    if (inj.length) out.push({ id: 'inj-' + inj.map(function (x) { return x.player; }).join(','), lv: inj.some(function (x) { return x.days >= 60; }) ? 'warn' : 'info', t: '오래 쉬는 부상 ' + inj.length + '명', s: inj.slice(0, 3).map(function (x) { return ln(x.player) + ' ' + (x.days >= 28 ? Math.round(x.days / 7) + '주' : x.days + '일'); }).join(' · ') + (d.seasonComplete ? ' · 새 시즌 초반에 못 뛸 수 있어요' : ' · 복귀 날짜를 보고 자리 채울 사람 정하기'), b: ['squad', '선수단 보기'] });
    var yi = d.youth && d.youth.intakeDays; if (yi != null && yi >= 0 && yi <= 120) out.push({ id: 'yi-' + (d.season || ''), lv: 'info', t: '유스 인테이크 D-' + yi, s: '새 유스가 들어오는 날 · 아카데미에서 미리 볼 수 있어요', b: ['youth', '유소년 보기'] });
    var w = null; try { w = Y.dkWindow ? Y.dkWindow(d) : null; } catch (e) { w = null; }
    if (w) out.push({ id: 'win-' + w.n, lv: w.open && w.days <= 14 ? 'warn' : 'info', t: w.open ? w.n + ' 마감 D-' + Math.max(0, w.days) : w.n + ' 열리기까지 D-' + w.days, s: w.open ? '구멍 난 자리부터 채워요' : '열리기 전에 데려올 후보를 정해 두면 좋아요', b: ['scout', '후보 보기'] });
    RU.filter(function (r) { return r[0] === 'bad'; }).forEach(function (r) { out.push({ id: 'rule-' + r[1], lv: 'bad', t: '등록 규정: ' + r[1], s: r[3], b: ['desk@alert', '명단 등록 체크'] }); });
    return out;
  }

  // ── drawing ───────────────────────────────────────────────
  function face(x, cls) { var p = (x && x.p) || {}; try { return Y.faceHtml(p.id, p.name || x.n, cls || 'face'); } catch (e) { return ''; } }
  function chip(x, extra, cls) {
    var tag = x.tg ? '<em class="ns-new">영입</em>' : x.back ? '<em class="ns-ret">↩</em>' : x.yth ? '<em class="ns-yo">유</em>' : '';
    return '<span class="ns-chip' + (cls ? ' ' + cls : '') + (UI.sel === x.n ? ' sel' : '') + '" draggable="true" data-nsn="' + esc(x.n) + '" title="' + esc(x.n) + (x.age ? ' · ' + x.age + '세' : '') + ' — 끌어서 자리에 놓거나, 누른 다음 자리를 눌러요">' + tag + '<b>' + esc(ln(x.n)) + '</b>' + (x.age ? '<small>' + x.age + '</small>' : '') + (extra || '') + '</span>';
  }
  // the spot's header has room for a few letters: short words there, the whole reason on hover and in the to-do list
  function shortWhy(s) {
    var w = s.why[0] || '', x = s.st && s.st.x;
    if (/^원래 /.test(w) && x && x.k) return '원래 ' + x.k;
    if (/세$/.test(w) && x && w.indexOf(ln(x.n)) === 0) return w.slice(ln(x.n).length).trim() + (s.why[1] ? ' +' + (s.why.length - 1) : '');
    return ({ '믿을 백업 없음': '백업 약함', '이 포지션에 주전이 없어요': '주전 없음', '영입해야 해요': '영입 필요' })[w] || w;
  }
  // nsp-rec-v1 (jacob 12-09 "스카우팅이랑 연계해서 빈자리 추천"): a red or yellow spot lists the best men from 야고비's scouting pool for that place —
  // the same ranking as 스카우팅 › 오늘의 답 (Y.scRank, '지금 주전감'), visible information only; '계획에 넣기' pins one there (plan only).
  var REC_G = { GK: 'GK', CB: 'CB', RB: 'FB', LB: 'FB', CDM: 'DM', CM: 'CM', CAM: 'AM', RW: 'W', LW: 'W', ST: 'ST' };
  function recRows(d, L, s) {
    var ck = (d.version || '') + '|' + s.id + '|' + L.F.f + '|' + ['scouting', 'scouted', 'scoutSearch'].map(function (k) { return (d[k] || []).length; }).join(',') + '|' + ((Y.state && Y.state.scDeep && Y.state.scDeep.at) || '') + '|' + ((Y.scWorldMeta && (Y.scWorldMeta(d) || {}).at) || '');   // world-v1: the 🌍 walk's candidates count too if (UI.recC && UI.recC.k === ck) return UI.recC.rows;
    var st = s.st && s.st.x && !s.st.x.tg ? [{ name: s.st.x.n }] : [], rows = [];
    try { rows = (Y.scRank(d, { k: s.k, group: REC_G[s.k] || 'CM', st: st, n: 1 }, 'now') || []).filter(function (r) { return r && r.pl && !(r.pl.age >= 36) && !r.pl.agreed && !r.pl.moved && !L.info[cn(r.pl.name)]; }); } catch (e) { rows = []; }
    rows.sort(function (a, b) { var oa = Y.scOver(d, a.pl) ? 1 : 0, ob = Y.scOver(d, b.pl) ? 1 : 0; return oa - ob || ((Y.scPick ? Y.scPick(b, 'now') : b.ev.total) - (Y.scPick ? Y.scPick(a, 'now') : a.ev.total)); });
    rows = rows.slice(0, 5); UI.recC = { k: ck, rows: rows }; return rows;
  }
  function recPanel(d, L) {
    var s = L.SP.filter(function (x) { return x.id === UI.rec; })[0]; if (!s) return '';
    var rows = recRows(d, L, s), ko = DK_KO[s.k] || s.k;
    var body = rows.length ? rows.map(function (r, i) {
      var pl = r.pl, raw = pl.raw || {}, sc = Math.round(Y.scPick ? Y.scPick(r, 'now') : r.ev.total), over = Y.scOver(d, pl), up = r.up;
      var tags = [(r.ev.flags || []).slice(0, 1).map(function (f) { return f[1]; })[0], over ? '지금 예산 넘음' : ''].filter(Boolean);
      return '<div class="ns-rr"><b class="ns-rn">' + (i + 1) + '</b><div class="ns-ri2"><b>' + esc(pl.name) + '</b><small>' + esc([pl.age ? pl.age + '세' : '', raw.club || '', raw.pos || '', raw.value || raw.valueText || ''].filter(Boolean).join(' · ')) + '</small>' + (tags.length ? '<em>' + esc(tags.join(' · ')) + '</em>' : '') + '</div>'
        + '<span class="ns-rs" title="스카우팅 › 오늘의 답과 같은 점수 (이 자리 적합도)"><i style="width:' + Math.max(4, Math.min(100, sc)) + '%"></i><b' + (Y.scGrade ? ' title="점수 ' + sc + '">' + Y.scGrade(sc) + (pl && pl.attrR ? ' <small>추정</small>' : '') : '>' + sc) + '</b></span>'
        + '<span class="ns-ru2 ' + (up == null ? '' : up >= 0 ? 'good' : 'bad') + '">' + (up == null ? (s.st ? '' : '빈자리') : (Y.scGradeVs ? esc(Y.scGradeVs(up, sc - up).t.replace('주전', ln((s.st && s.st.x.n) || '') || '주전')) : (up >= 0 ? '+' : '') + up + ' vs ' + esc(ln((s.st && s.st.x.n) || '')))) + '</span>'
        + '<button type="button" class="ns-btn main" data-nsrecin="' + i + '">계획에 넣기</button></div>';
    }).join('') : '<p class="ns-none">이 포지션에 후보가 없어요. FM에서 선수를 관심 명단에 추가하거나 스카우팅 센터를 열어 보세요.</p>';
    return '<div class="ns-recp"><div class="ns-rh"><b>' + esc(s.k) + ' ' + esc(ko) + ' 추천</b><small>스카우팅 › 오늘의 답과 같은 기준 · 지금 주전감 · 보이는 정보만</small><button type="button" class="ns-lnk" data-nsgo="scout">스카우팅에서 더 보기 ›</button><button type="button" class="ns-lnk" data-nsrec="" title="닫기" aria-label="닫기">✕</button></div>' + body + '</div>';
  }
  function cellsHtml(F) {
    var used = {}; F.ids.forEach(function (id) { used[id] = 1; });
    return GRID.map(function (g, ri) { return g[1].map(function (ln0) { var id = g[0] + '_' + ln0; if (used[id]) return ''; return '<div class="ns-cell' + (UI.mv ? ' hot' : '') + '" data-nscell="' + id + '" style="left:' + LANE_X[ln0] + '%;top:' + ROW_Y[ri] + '%" title="' + CELL_KO[g[0]] + ' · ' + CELL_FM[g[0]][ln0] + '">' + CELL_FM[g[0]][ln0] + '</div>'; }).join(''); }).join('');
  }
  function edStart(d) {
    var S = load(d), F = formNeed(d, S); if (/^my:/.test(F.f)) return;
    var ids = idsOf(F); if (!ids || ids.length !== 11) return;
    var SP = spots(F), old = S.pins[F.f] || {}, pins = {}; SP.forEach(function (sp, i) { if (old[sp.id]) pins[ids[i]] = old[sp.id]; });
    var n0 = String(F.lab || '내 모양').replace(/\s*변형( \(\d+\))?$/, '').slice(0, 20) + ' 변형', nm = n0, k = 2; while (S.shapes.some(function (x) { return x.n === nm; })) nm = n0 + ' (' + (k++) + ')';
    S.shapes.unshift({ n: nm, ids: ids, at: String(d.gameDate || '').slice(0, 10) }); S.shapes = S.shapes.slice(0, 8); S.form = 'my:' + nm; S.pins[S.form] = pins; save(d, S);
  }
  function edMove(d, from, to) {
    var S = load(d), sh = (S.shapes || []).filter(function (x) { return 'my:' + x.n === S.form; })[0]; if (!sh || /^GK/.test(from) || /^GK/.test(to)) return false;
    var i = sh.ids.indexOf(from); if (i < 0 || sh.ids.indexOf(to) >= 0 || !/^(D|DM|M|AM|ST)_(L|LC|C|RC|R)$/.test(to) || (/^ST_/.test(to) && /_(L|R)$/.test(to))) return false;
    sh.ids[i] = to; var P = S.pins[S.form] || {}; if (P[from]) { P[to] = P[from]; delete P[from]; } S.pins[S.form] = P; save(d, S); return true;
  }
  function slotHtml(s) {
    var line = function (j) {
      var a = j ? s.bk : s.st, x = a && a.x;
      return '<div class="ns-ln' + (j ? ' bk' : '') + '" data-nsslot="' + s.id + '" data-nsj="' + j + '">' + (x ? chip(x, a.pin ? '<i class="ns-x" data-nsun="' + s.id + '|' + j + '" title="자동으로 되돌리기">×</i>' : '', a.pin ? 'pin' : '') : '<span class="ns-empty">' + (j ? '백업 없음' : '비어 있음') + '</span>') + '</div>';
    };
    return '<div class="ns-slot lv-' + s.lv + '" style="left:' + s.x + '%;top:' + s.y + '%"><div class="ns-sp' + (!UI.edit && s.lv !== 'good' ? ' recb' + (UI.rec === s.id ? ' on' : '') + '" data-nsrec="' + s.id + '" role="button" tabindex="0' : '') + (UI.edit && s.k !== 'GK' ? ' mv' + (UI.mv === s.id ? ' on' : '') + '" draggable="true" data-nsmv="' + s.id + '" title="끌어서 다른 칸에 놓으면 자리가 옮겨져요' : '') + '"><b title="' + esc(DK_KO[s.k] || s.k) + '">' + s.k + '</b>' + (s.why.length ? '<small class="' + s.lv + '" title="' + esc(s.why.join(' · ')) + '">' + esc(shortWhy(s)) + '</small>' : '<i class="ns-dot ' + s.lv + '"></i>') + '</div>' + line(0) + line(1) + '</div>';
  }
  function kpis(d, L) {
    var m = d.market || {}, P = L.P, bad = L.SP.filter(function (s) { return s.lv === 'bad'; }).length, warn = L.SP.filter(function (s) { return s.lv === 'warn'; }).length;
    var c = { contract: 0, loanback: 0, sell: 0, agreed: 0, loanout: 0 }; P.go.forEach(function (x) { c[x.kind] = (c[x.kind] || 0) + 1; });
    var stayN = P.stay.filter(function (x) { return L.S.pro[x.n] !== 'loan'; }).length + P.back.length;
    var avg = function (L0) { var a = L0.filter(function (x) { return x.age; }); return a.length ? (a.reduce(function (t, x) { return t + x.age; }, 0) / a.length).toFixed(1) : '–'; };
    var nowAvg = (function () { var a = (d.squad || []).filter(function (p) { return p.age; }); return a.length ? (a.reduce(function (t, p) { return t + p.age; }, 0) / a.length).toFixed(1) : '–'; })();
    var worst = L.SP.filter(function (s) { return s.lv === 'bad'; })[0] || L.SP.filter(function (s) { return s.lv === 'warn'; })[0];
    var hasBudget = function (v) { return v === 0 || !!v; };
    var useNext = hasBudget(m.transferBudgetNext) && (d.seasonComplete || !hasBudget(m.transferBudget));
    var budget = useNext ? m.transferBudgetNext : m.transferBudget;
    var cell = function (cls, l, v, s) { return '<div class="ns-k' + (cls ? ' ' + cls : '') + '"><small>' + l + '</small><b>' + v + '</b><em>' + s + '</em></div>'; };
    return '<div class="ns-kpis">'
      + cell('hero', '이번 여름 꼭 할 것', '구멍 <span class="bad">' + bad + '</span> · 주의 <span class="warn">' + warn + '</span>', worst ? esc((DK_KO[worst.k] || worst.k) + ' · ' + worst.why.slice(0, 2).join(' · ')) : '모든 자리가 든든해요')
      + cell('', '떠나는 선수', P.go.length + '명', [c.contract ? '계약 끝 ' + c.contract : '', c.loanback ? '임대 끝 ' + c.loanback : '', c.agreed ? '이적 합의 ' + c.agreed : '', c.sell ? '팔 예정 ' + c.sell : '', c.loanout ? '임대 보냄 ' + c.loanout : ''].filter(Boolean).join(' · ') || '없어요')
      + cell('', '돌아오는 선수', P.back.length + '명', '임대 갔던 선수')
      + cell('', '남는 선수', stayN + '명', '평균 나이 ' + nowAvg + ' → ' + avg(P.stay.concat(P.back)))
      + cell('', useNext ? '다음 시즌 예산' : '이적 예산', esc(hasBudget(budget) ? budget : '–'), hasBudget(m.wageLeft) ? '남은 주급 예산 ' + esc(m.wageLeft) : 'FM 재정 화면 기준')
      + '</div>';
  }
  function goList(d, L) {
    var P = L.P, S = L.S, row = function (x, btn) { return '<div class="ns-it">' + face(x, 'face sm') + '<div><b>' + esc(x.n) + '</b><small>' + esc([DK_KO[x.k] || x.k, x.age ? x.age + '세' : '', x.why || (x.from ? x.from + ' 임대 → 복귀' : '')].filter(Boolean).join(' · ')) + '</small></div>' + (btn || '') + '</div>'; };
    var grp = function (t, L0) { return L0.length ? '<div class="ns-grp">' + t + '</div>' + L0.join('') : ''; };
    var kept = P.stay.filter(function (x) { return S.keep[x.n]; });
    var g = {}; P.go.forEach(function (x) { (g[x.kind] = g[x.kind] || []).push(x); });
    var tb = function (x, on, lab, att) { return '<button type="button" class="ns-tg' + (on ? ' on' : '') + '" ' + att + '="' + esc(x.n) + '">' + lab + '</button>'; };
    var h = grp('계약 끝', (g.contract || []).map(function (x) { return row(x, tb(x, false, '재계약 예정', 'data-nskeep')); }))
      + grp('계약 상태 확인 · 현재 명단 기준', P.stay.filter(function (x) {
        return !x.p.loanedIn && x.p.contract && !Y.activeContract(d, x.p) && !S.keep[x.n];
      }).map(function (x) { return row(x, ''); }))
      + grp('임대 끝 → 원래 팀으로', (g.loanback || []).map(function (x) { return row(x, tb(x, false, '완전 영입 예정', 'data-nskeep')); }))
      + grp('이적 합의 (FM)', (g.agreed || []).map(function (x) { return row(x, ''); }))
      + grp('내가 팔 · 임대 보낼 선수', (g.sell || []).concat(g.loanout || []).map(function (x) { return row(x, tb(x, true, '취소', x.kind === 'sell' ? 'data-nssell' : 'data-nsloanx')); }))
      + grp('남기기로 한 선수', kept.map(function (x) { return row(x, tb(x, true, '취소', 'data-nskeep')); }))
      + grp('돌아오는 선수', P.back.map(function (x) { var at = L.SP.filter(function (s) { return (s.st && s.st.x.n === x.n) || (s.bk && s.bk.x.n === x.n); })[0]; return row(x, at ? '<span class="ns-tag good">' + esc(at.k) + (at.st && at.st.x.n === x.n ? ' 주전' : ' 백업') + '</span>' : x.k ? '<span class="ns-tag good">' + esc(x.k) + '</span>' : '<span class="ns-tag" title="FM이 이 선수 포지션을 알려 주지 않았어요. 아래 칩을 경기장 자리로 끌어 놓아요.">끌어서 자리 정하기</span>'); }));
    return '<div class="card ns-card ns-a-go"><h3>떠나는 · 돌아오는 선수<small>' + esc(L.P.tg.lab) + ' 시작 기준</small></h3>' + (h || '<p class="ns-none">이탈·복귀 예정 선수가 없어요.</p>') + '</div>';
  }
  function poolCard(d, L) {
    var bench = L.bench, tg = L.TG.filter(function (x) { return !L.used[x.n]; });
    var b = bench.length ? bench.map(function (x) { return chip(x, '<i class="ns-sm" data-nssell="' + esc(x.n) + '" title="팔 예정으로">팔기</i>'); }).join('') : '<span class="ns-none">모두 자리가 있어요</span>';
    var t = tg.length ? tg.map(function (x) { return chip({ n: x.n, age: x.age, tg: 1, p: { id: x.id, name: x.n } }, x.src === 'my' ? '<i class="ns-sm" data-nsdel="' + esc(x.n) + '">지우기</i>' : '<small class="ns-pk">' + esc(x.k || '') + '</small>'); }).join('') : '<span class="ns-none">스카우팅 보드에 올린 선수가 여기 나와요</span>';
    var form = UI.addOpen ? '<div class="ns-add"><input id="nsAddN" placeholder="선수 이름" maxlength="40"><select id="nsAddK">' + ['GK', 'RB', 'CB', 'LB', 'CDM', 'CM', 'CAM', 'RW', 'LW', 'ST'].map(function (k) { return '<option value="' + k + '">' + k + ' ' + (DK_KO[k] || '') + '</option>'; }).join('') + '</select><input id="nsAddA" type="number" min="15" max="40" placeholder="나이"><button type="button" class="ns-btn main" data-nsaddok="1">넣기</button>' + (UI.msg ? '<small class="ns-msg warn">' + esc(UI.msg) + '</small>' : '') + '</div>' : '';
    return '<div class="card ns-card ns-a-pool"><h3>자리 밖 선수 · 영입 후보<small>끌어서 경기장 자리에 놓아요</small></h3>'
      + '<div class="ns-grp">남는데 자리가 없는 선수</div><div class="ns-chips">' + b + '</div>'
      + '<div class="ns-grp">영입 후보 <button type="button" class="ns-lnk" data-nsadd="1">+ 직접 넣기</button><button type="button" class="ns-lnk" data-nsgo="scout">스카우팅 ›</button></div>' + form + '<div class="ns-chips">' + t + '</div></div>';
  }
  function prosCard(d, L) {
    var LV = { ready: ['1군 준비됨', 'good'], loan: ['임대 중', 'info'], out: ['임대 추천', 'warn'], grow: ['키우는 중', ''] };
    var rows = L.PR.map(function (x) {
      var lv = LV[x.lv] || LV.grow, inPlan = L.used[x.n], st = inPlan ? (L.SP.some(function (s) { return s.st && s.st.x.n === x.n; }) ? '주전 계획' : '백업 계획') : '';
      var seg = [['up', '1군에'], ['loan', '임대'], ['keep', '키우기']].map(function (o) { return '<button type="button" class="' + (x.plan === o[0] ? 'on' : '') + '" data-nspro="' + esc(x.n) + '" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('');
      var who = { n: x.n, age: x.age, yth: x.src === 'y' ? 1 : 0, p: x.p };
      return '<div class="ns-pr">' + chip(who) + '<small class="ns-pw">' + esc((DK_KO[x.k] || x.k || '') + ' · ' + x.where) + '</small><span class="ns-tag ' + (x.plan === 'loan' ? 'warn' : x.plan === 'up' ? 'good' : lv[1]) + '">' + (st || { up: '1군 계획', loan: '임대 계획', keep: '키우기' }[x.plan] || lv[0]) + '</span><span class="ns-seg">' + seg + '</span></div>';
    }).join('');
    return '<div class="card ns-card ns-pros"><h3>유망주 · 다음 시즌 21세 이하<small>1군에 = 경기장에 놓을 수 있어요 · 임대 = 계획에서 빠져요</small></h3>' + (rows ? '<div class="ns-prs">' + rows + '</div>' : '<p class="ns-none">21세 이하 선수가 없어요.</p>') + '</div>';
  }
  function todoCard(d, L, TD) {
    var S = L.S, n = TD.filter(function (t) { return S.done[t.id]; }).length;
    return '<div class="card ns-card ns-a-td"><h3>이번 여름 할 일<small>' + n + ' / ' + TD.length + '</small></h3>' + (TD.length ? TD.map(function (t) {
      var ok = !!S.done[t.id];
      return '<div class="ns-td' + (ok ? ' ok' : '') + '"><button type="button" class="ns-box" data-nsdone="' + esc(t.id) + '" aria-label="했어요"></button><div><b class="' + t.lv + '">' + esc(t.t) + '</b><small>' + esc(t.s) + '</small>' + (t.b ? '<button type="button" class="ns-btn' + (t.lv === 'bad' ? ' main' : '') + '" data-nsgo="' + esc(t.b[0]) + '">' + esc(t.b[1]) + ' →</button>' : '') + '</div></div>';
    }).join('') : '<p class="ns-none">할 일이 없어요. 이대로 다음 시즌을 맞아도 돼요.</p>') + '</div>';
  }
  function rulesCard(d, RU) {
    var IC = { good: '✔', warn: '!', bad: '✖', info: 'i' };
    return '<div class="card ns-card ns-a-ru"><h3>등록 규정 체크<small>이 계획대로면 · 최종 확인은 FM 등록 화면</small></h3>' + RU.map(function (r) {
      return '<div class="ns-ru"><i class="ns-ri ' + r[0] + '">' + IC[r[0]] + '</i><div><b>' + esc(r[1]) + '</b><small>' + esc(r[3]) + '</small></div><em class="' + r[0] + '">' + esc(r[2]) + '</em></div>';
    }).join('') + '</div>';
  }
  function threeCard(d, L) {
    var tg = L.P.tg, yrs3 = [0, 1, 2];
    var rows = L.SP.map(function (s) {
      var x = s.st && s.st.x, p = x && x.p || {}, ce = Y.activeContract(d, p);
      return '<tr><th>' + s.k + '</th><td>' + (x ? esc(ln(x.n)) : '<span class="bad">비어 있음</span>') + '</td>' + yrs3.map(function (i) {
        if (p.contract && !p.loanedIn && !ce) return '<td class="c warn">확인 필요</td>';
        if (!x) return '<td class="c bad">–</td>'; var a = x.age ? x.age + i : 0, end = ce && ce < tg.at(i) && i > 0, cls = end ? 'bad' : a >= 33 ? 'bad' : a >= 31 ? 'warn' : 'good';
        return '<td class="c ' + cls + '">' + (end ? '계약 끝' : a ? a + '세' : '–') + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return '<table class="ns-3"><tr><th></th><th>주전</th>' + yrs3.map(function (i) { return '<th class="c">' + tg.labOf(i) + '</th>'; }).join('') + '</tr>' + rows + '</table><p class="ns-foot">계약 끝 = 그 시즌 시작 전에 계약이 끝나요 (재계약하면 바뀌어요)</p>';
  }

  // nsp-lay-v2 (Fable 12-09 re-check A): the columns are built for the board's width, so no card waits under a tall neighbour.
  // wide: pitch | 떠나는 · 자리 밖 | 할 일 · 규정 — mid: pitch · 규정 · 자리 밖 | 할 일 · 떠나는 — narrow: one column, 할 일 first.
  function bucket() { var v = document.getElementById('view-nsp'), w = (v && v.clientWidth) || window.innerWidth || 1600; return w > 1560 ? 3 : w > 1020 ? 2 : 1; }
  function mainHtml(b, P, GO, PO, TD, RU) {
    UI.bk = b;
    if (b === 3) return '<div class="ns-main">' + P + '<div class="ns-col">' + GO + PO + '</div><div class="ns-col">' + TD + RU + '</div></div>';
    if (b === 2) return '<div class="ns-main n2"><div class="ns-col">' + P + RU + PO + '</div><div class="ns-col">' + TD + GO + '</div></div>';
    return '<div class="ns-main n1"><div class="ns-col">' + TD + P + GO + RU + PO + '</div></div>';
  }
  // bo-now-v1 (GPT 개선안 + Fable 12-09): two tabs — 지금 시즌 (mod-nspnow.js, loaded when it opens) · 다음 시즌 준비 (this board).
  // Default: 다음 시즌 준비 once the season is over, 지금 시즌 otherwise.
  function tabOf(d) { return UI.tab || (d.seasonComplete ? 'next' : 'now'); }
  function tabs(d) {
    var t = tabOf(d), b = function (k, l) { return '<button type="button" class="' + (t === k ? 'on' : '') + '" data-nstab="' + k + '">' + l + '</button>'; };
    return '<div class="ns-tabs">' + b('now', '지금 시즌 · 보강') + b('next', '다음 시즌 준비 (' + esc(target(d).lab) + ')') + '</div>';
  }
  function html(d) {
    if (tabOf(d) === 'now') {
      var NW = Y.mods.nspnow; if (!NW) { Y.loadMod('nspnow', function () { paint(); }); return '<div class="ns-wrap">' + tabs(d) + '<p class="ns-guide">불러오는 중…</p></div>'; }
      var h0 = ''; try { h0 = NW.html(d); } catch (e) { if (Y.diag) Y.diag('nspnow', e); h0 = '<div class="card"><p>보강판을 그리지 못했어요. 🐞 오류 신고로 알려 주세요.</p></div>'; }
      return '<div class="ns-wrap">' + tabs(d) + h0 + '</div>';
    }
    return htmlNext(d);
  }
  function htmlNext(d) {
    var L = plan(d), RU = rules(d, L), TD = todos(d, L, RU), F = L.F;
    var o1 = function (v, t) { return '<option value="' + esc(v) + '"' + (F.f === v ? ' selected' : '') + '>' + esc(t) + '</option>'; }, LT = labTactics(d), MY = L.S.shapes || [];
    var opts = o1('auto', 'FM 지금 선발 · ' + (d.formation || 'FM 선발 모양'))
      + (LT.length ? '<optgroup label="내 전술 (전술 연구실)">' + LT.map(function (t) { return o1('lab:' + t.n, t.n + (t.form && t.n.indexOf(t.form) < 0 ? ' · ' + t.form : '') + (t.now ? ' (지금 전술)' : '')); }).join('') + '</optgroup>' : '')
      + (MY.length ? '<optgroup label="이 판에 저장한 모양">' + MY.map(function (x) { return o1('my:' + x.n, x.n); }).join('') + '</optgroup>' : '')
      + '<optgroup label="기본 모양">' + (Y.SC_FORM_LIST || []).map(function (f) { return o1(f, f); }).join('') + '</optgroup>';
    var editBtn = '<button type="button" class="ns-lnk' + (UI.edit ? ' on' : '') + '" data-nsedit="1">' + (UI.edit ? '다 바꿨어요' : '자리 옮겨 모양 바꾸기') + '</button>';
    var shapeBtn = UI.edit ? editBtn : editBtn + (F.f === 'auto' ? '<button type="button" class="ns-lnk" data-nsshape="save" title="FM 선발 모양(변칙 포함)을 이 판에 남겨요. FM 전술이 바뀌어도 다시 골라 쓸 수 있어요.">이 모양 저장</button>' : /^my:/.test(F.f) ? '<button type="button" class="ns-lnk" data-nsshape="del">이 모양 지우기</button>' : '');
    var pins = L.S.pins[F.f] || {}, anyPin = Object.keys(pins).some(function (k) { return (pins[k] || []).some(Boolean); });
    var pitch = '<div class="card ns-card ns-pc"><h3>' + esc(L.P.tg.lab) + ' 우리 자리<small>윗줄 = 주전 · 아랫줄 = 백업</small></h3>'
      + '<div class="ns-bar"><label>포메이션 <select id="nsForm">' + opts + '</select></label>' + shapeBtn + (anyPin ? '<button type="button" class="ns-lnk" data-nsreset="1">자동으로 되돌리기</button>' : '') + (UI.sel ? '<span class="ns-hint">' + esc(ln(UI.sel)) + ' 고름 · 자리를 누르세요 <button type="button" class="ns-lnk" data-nssel="">취소</button></span>' : '') + '</div>'
      + (UI.edit ? '<p class="ns-edit">자리 머리(포지션 이름)를 끌어 빈 칸에 놓거나, 누른 다음 빈 칸을 눌러요. 11자리는 그대로예요. 이 모양은 <b>' + esc(F.lab) + '</b>(으)로 저장돼요.</p>' : '')
      + (!UI.edit && UI.rec ? recPanel(d, L) : '')
      + '<div class="ns-pitch' + (UI.edit ? ' editing' : '') + (function () { var c = {}, ok = true; L.SP.forEach(function (q) { (c[q.y] = c[q.y] || []).push(+q.x); }); Object.keys(c).forEach(function (k) { var X = c[k].sort(function (a, b) { return a - b; }); if (X[0] < 12 || X[X.length - 1] > 88) ok = false; for (var i = 1; i < X.length; i++) if (X[i] - X[i - 1] < 24) ok = false; }); return ok ? ' ns-w4' : ''; })() + '">' + (UI.edit && F.ids ? cellsHtml(F) : '') + L.SP.map(slotHtml).join('') + '</div>'
      + '<p class="ns-foot"><b>빨강 · 노랑 자리 이름을 누르면 스카우팅 추천이 나와요.</b> ↩ 임대에서 돌아옴 · <b class="ns-new">영입</b> 영입 후보 · <b class="ns-yo">유</b> 유스 · 핀 꽂힌 자리(테두리)는 내가 정한 거예요</p></div>';
    var fold = function (id, t, body) { var o = !!UI.fold[id]; return '<div class="ns-fold' + (o ? ' open' : '') + '"><button type="button" data-nsfold="' + id + '">' + (o ? '▾ ' : '▸ ') + t + '</button>' + (o ? '<div class="ns-fb">' + body + '</div>' : '') + '</div>'; };
    return '<div class="ns-wrap">' + tabs(d) + '<p class="ns-guide">ℹ️ 다음 시즌(' + esc(L.P.tg.lab) + ')에 <b>실제로 남는 선수</b>로 자리를 채웠어요. <span class="bad">빨강</span> 사람이 모자람 · <span class="warn">노랑</span> 곧 문제 · <span class="good">초록</span> 든든함. 선수를 <b>끌어서 옮기거나, 누른 다음 자리를 눌러</b> 바꿔요. 내 계획은 야고비에만 저장돼요 (FM은 그대로).</p>'
      + kpis(d, L)
      + mainHtml(bucket(), pitch, goList(d, L), poolCard(d, L), todoCard(d, L, TD), rulesCard(d, RU))
      + prosCard(d, L)
      + fold('three', '3시즌 앞까지 보기 (주전 나이 · 계약)', threeCard(d, L))
      + '</div>';
  }

  // ── paint + clicks + drag ────────────────────────────────
  function paint(d) {
    d = d || S0.d || (Y.state && Y.state.data); if (!d) return; S0.d = d; css();
    var v = document.getElementById('view-nsp'); if (!v) return;
    var h = ''; try { h = html(d); } catch (e) { if (Y.diag) Y.diag('nsp', e); h = '<div class="card"><p>다음 시즌 준비판을 그리지 못했어요. 🐞 오류 신고로 알려 주세요.</p></div>'; }
    if (v._nsh !== h) { v.innerHTML = h; v._nsh = h; v._yagobiHtml = null; }
    try { var S1 = load(d); if (!S1.seen) { S1.seen = 1; save(d, S1); } } catch (e) { }
  }
  function put(d, slot, j, n) {
    var S = load(d), F = formNeed(d, S), P = (S.pins[F.f] = S.pins[F.f] || {});
    // take the man out of any other pinned place first, then pin him here
    Object.keys(P).forEach(function (k) { P[k] = (P[k] || []).map(function (x) { return x === n ? null : x; }); });
    var cur = P[slot] = P[slot] || [null, null];
    // a youth player or scouting target dropped in a spot joins the first team plan
    var pr = prospects(d, S, people(d, S)).filter(function (x) { return x.n === n && x.src === 'y'; })[0]; if (pr && S.pro[n] !== 'up') S.pro[n] = 'up';
    if (S.sell[n]) delete S.sell[n];
    cur[+j] = n; save(d, S); UI.sel = null; paint(d);
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t || !t.closest('#view-nsp')) return; var d = S0.d; if (!d) return; var b, S;
    if ((b = t.closest('[data-nstab]'))) { UI.tab = b.getAttribute('data-nstab'); paint(d); return; }
    if ((b = t.closest('[data-nsun]'))) { var q = b.getAttribute('data-nsun').split('|'); S = load(d); var F = formNeed(d, S), P = S.pins[F.f] || {}; if (P[q[0]]) P[q[0]][+q[1]] = null; save(d, S); paint(d); e.stopPropagation(); return; }
    if ((b = t.closest('[data-nsreset]'))) { S = load(d); S.pins[formNeed(d, S).f] = {}; save(d, S); paint(d); return; }
    if ((b = t.closest('[data-nskeep]'))) { S = load(d); var n = b.getAttribute('data-nskeep'); if (S.keep[n]) delete S.keep[n]; else S.keep[n] = 1; save(d, S); paint(d); return; }
    if ((b = t.closest('[data-nssell]'))) { S = load(d); var n2 = b.getAttribute('data-nssell'); if (S.sell[n2]) delete S.sell[n2]; else S.sell[n2] = 1; save(d, S); paint(d); return; }
    if ((b = t.closest('[data-nsloanx]'))) { S = load(d); delete S.pro[b.getAttribute('data-nsloanx')]; save(d, S); paint(d); return; }
    if ((b = t.closest('[data-nspro]'))) { S = load(d); var n3 = b.getAttribute('data-nspro'), v3 = b.getAttribute('data-v'); if (S.pro[n3] === v3) delete S.pro[n3]; else S.pro[n3] = v3; save(d, S); paint(d); return; }
    if ((b = t.closest('[data-nsdone]'))) { S = load(d); var id = b.getAttribute('data-nsdone'); if (S.done[id]) delete S.done[id]; else S.done[id] = 1; save(d, S); paint(d); return; }
    if ((b = t.closest('[data-nsdel]'))) { S = load(d); var n4 = b.getAttribute('data-nsdel'); S.add = S.add.filter(function (a) { return cn(a.n) !== n4; }); save(d, S); paint(d); return; }
    if ((b = t.closest('[data-nsadd]'))) { UI.addOpen = !UI.addOpen; paint(d); return; }
    if ((b = t.closest('[data-nsrec]'))) { var rid = b.getAttribute('data-nsrec'); UI.rec = rid && UI.rec !== rid ? rid : null; paint(d); if (UI.rec) { var rp = document.querySelector('#view-nsp .ns-recp'); if (rp && rp.scrollIntoView) rp.scrollIntoView({ block: 'nearest' }); } return; }
    if ((b = t.closest('[data-nsrecin]'))) { var Lr = planM(d), sr = Lr.SP.filter(function (x) { return x.id === UI.rec; })[0], rr = sr && recRows(d, Lr, sr)[+b.getAttribute('data-nsrecin')]; if (!rr) return; var pl = rr.pl, raw = pl.raw || {}, nn = cn(pl.name);
      S = load(d); if (!S.add.some(function (a) { return cn(a.n) === nn; })) S.add.push({ n: nn, k: sr.k, age: +pl.age || 0, id: raw.id, club: raw.club || '' }); save(d, S); UI.rec = null; UI.recC = null; put(d, sr.id, 0, nn); return; }
    if ((b = t.closest('[data-nsedit]'))) { if (!UI.edit) { edStart(d); UI.edit = true; } else UI.edit = false; UI.mv = null; paint(d); return; }
    if (UI.edit && (b = t.closest('[data-nsmv]'))) { var mv = b.getAttribute('data-nsmv'); UI.mv = UI.mv === mv ? null : mv; paint(d); return; }
    if (UI.edit && (b = t.closest('[data-nscell]'))) { if (UI.mv) { edMove(d, UI.mv, b.getAttribute('data-nscell')); UI.mv = null; paint(d); } return; }
    if ((b = t.closest('[data-nsshape]'))) { S = load(d); if (b.getAttribute('data-nsshape') === 'save') { var ids = autoIds(d); if (!ids) return; var nm0 = String(d.formation || '내 모양').slice(0, 24), nm = nm0, k2 = 2; while (S.shapes.some(function (x) { return x.n === nm; })) nm = nm0 + ' (' + (k2++) + ')'; S.shapes.unshift({ n: nm, ids: ids, at: String(d.gameDate || '').slice(0, 10) }); S.shapes = S.shapes.slice(0, 8); S.form = 'my:' + nm; } else { var cf = S.form; S.shapes = S.shapes.filter(function (x) { return 'my:' + x.n !== cf; }); delete S.pins[cf]; S.form = 'auto'; } save(d, S); paint(d); return; }
    if ((b = t.closest('[data-nsaddok]'))) { var nm = (document.getElementById('nsAddN') || {}).value || '', kk = (document.getElementById('nsAddK') || {}).value || 'CM', ag = +((document.getElementById('nsAddA') || {}).value || 0); nm = nm.trim().slice(0, 40); if (!nm) return; S = load(d); var L0 = planM(d); if (L0.info[cn(nm)] || L0.pool[cn(nm)]) { UI.msg = cn(nm) + '은(는) 이미 계획에 있어요. 경기장이나 아래 목록에서 끌어 놓아요.'; paint(d); return; } UI.msg = ''; S.add.push({ n: nm, k: kk, age: ag > 14 && ag < 45 ? ag : 0 }); save(d, S); UI.addOpen = false; paint(d); return; }
    if ((b = t.closest('[data-nsfold]'))) { var f = b.getAttribute('data-nsfold'); UI.fold[f] = !UI.fold[f]; paint(d); return; }
    if ((b = t.closest('[data-nssel]'))) { UI.sel = null; paint(d); return; }
    if ((b = t.closest('[data-nsgo]')) && /^rec:/.test(b.getAttribute('data-nsgo'))) { UI.rec = b.getAttribute('data-nsgo').slice(4); UI.edit = false; paint(d); var rp2 = document.querySelector('#view-nsp .ns-recp'); if (rp2 && rp2.scrollIntoView) rp2.scrollIntoView({ block: 'nearest' }); return; }
    if ((b = t.closest('[data-nsgo]'))) { var g = b.getAttribute('data-nsgo'); try { if (g === 'scout' && Y.state) { Y.state.scTab = 'rank'; } Y.navGo(g); } catch (er) { } return; }
    if ((b = t.closest('[data-nsslot]'))) { if (UI.sel) { put(d, b.getAttribute('data-nsslot'), b.getAttribute('data-nsj'), UI.sel); return; } }
    if ((b = t.closest('[data-nsn]'))) { var n5 = b.getAttribute('data-nsn'); UI.sel = UI.sel === n5 ? null : n5; paint(d); return; }
  });
  document.addEventListener('change', function (e) { var t = e.target; if (!t || t.id !== 'nsForm' || !S0.d) return; var S = load(S0.d); S.form = t.value || 'auto'; UI.edit = false; UI.mv = null; save(S0.d, S); paint(S0.d); });
  document.addEventListener('dragstart', function (e) { var m = e.target && e.target.closest && e.target.closest('#view-nsp [data-nsmv]'); if (m && UI.edit) { try { e.dataTransfer.setData('text/plain', 'mv:' + m.getAttribute('data-nsmv')); e.dataTransfer.effectAllowed = 'move'; } catch (er) { } return; } var t = e.target && e.target.closest && e.target.closest('#view-nsp [data-nsn]'); if (!t) return; try { e.dataTransfer.setData('text/plain', t.getAttribute('data-nsn')); e.dataTransfer.effectAllowed = 'move'; } catch (er) { } });
  var rzT = 0; window.addEventListener('resize', function () { clearTimeout(rzT); rzT = setTimeout(function () { var v = document.getElementById('view-nsp'); if (!S0.d || !v || !v.offsetParent || v.closest('.view:not(.on)')) return; var NW = Y.mods.nspnow; if (tabOf(S0.d) === 'now' ? !(NW && NW.ui.bk && NW.bucket() !== NW.ui.bk) : (!UI.bk || bucket() === UI.bk)) return; paint(S0.d); }, 250); });
  document.addEventListener('dragend', function () { [].forEach.call(document.querySelectorAll('#view-nsp .over'), function (x) { x.classList.remove('over'); }); });
  document.addEventListener('dragover', function (e) { var t = e.target && e.target.closest && (e.target.closest('#view-nsp [data-nscell]') || e.target.closest('#view-nsp [data-nsslot]')); if (!t) return; e.preventDefault(); [].forEach.call(document.querySelectorAll('#view-nsp .over'), function (x) { if (x !== t) x.classList.remove('over'); }); t.classList.add('over'); });
  document.addEventListener('drop', function (e) { var n = ''; try { n = e.dataTransfer.getData('text/plain'); } catch (er) { } var c = e.target && e.target.closest && e.target.closest('#view-nsp [data-nscell]'); if (c && S0.d && /^mv:/.test(n)) { e.preventDefault(); edMove(S0.d, n.slice(3), c.getAttribute('data-nscell')); UI.mv = null; paint(S0.d); return; } if (/^mv:/.test(n)) return; var t = e.target && e.target.closest && e.target.closest('#view-nsp [data-nsslot]'); if (!t || !S0.d) return; e.preventDefault(); if (n) put(S0.d, t.getAttribute('data-nsslot'), t.getAttribute('data-nsj'), n); });

  function css() {
    if (document.getElementById('ns-css')) return;
    var c = document.createElement('style'); c.id = 'ns-css';
    c.textContent = '#view-nsp{container-type:inline-size;container-name:nsp}#view-nsp .ns-wrap{display:flex;flex-direction:column;gap:14px}'
      + '.ns-tabs{display:flex;gap:6px;flex-wrap:wrap}.ns-tabs button{padding:7px 14px;border:1px solid var(--line);border-radius:999px;background:transparent;color:var(--muted);font:inherit;font-size:13px;font-weight:750;cursor:pointer}.ns-tabs button.on{background:var(--acc);border-color:transparent;color:var(--on-acc,#fff)}'
      + '.ns-guide{margin:0;font-size:13px;color:var(--muted);line-height:1.55}.ns-guide b{color:var(--ink)}'
      + '#view-nsp .bad{color:var(--bad)}#view-nsp .warn{color:var(--warn)}#view-nsp .good{color:var(--ok)}'
      + '.ns-kpis{display:grid;grid-template-columns:1.4fr repeat(4,minmax(0,1fr));gap:10px}.ns-k{background:var(--panel);border:1px solid var(--line);border-radius:var(--r,12px);padding:11px 14px;min-width:0}'
      + '.ns-k small{display:block;font-size:12px;color:var(--muted);font-weight:600}.ns-k b{display:block;font-size:24px;font-weight:800;margin-top:2px;white-space:nowrap}.ns-k em{display:block;font-style:normal;font-size:12px;color:var(--faint);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.ns-k.hero{background:linear-gradient(120deg,rgba(var(--acc-rgb,122,31,43),.35),rgba(var(--uic9_6_1r, 40, 40, 90), .35));border-color:rgba(var(--acc-rgb,122,31,43),.55)}'
      + '.ns-main{display:grid;grid-template-columns:minmax(600px,1.45fr) minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start}.ns-col{display:flex;flex-direction:column;gap:14px;min-width:0}'
      + '.ns-card{margin:0}.ns-card h3{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.ns-card h3 small{font-weight:500}'
      + '.ns-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:2px 0 8px;font-size:12.5px;color:var(--muted)}.ns-bar select{margin-left:6px;background:var(--soft);color:var(--ink);border:1px solid var(--line);border-radius:7px;padding:4px 8px;font-weight:700}'
      + '.ns-hint{color:var(--acc);font-weight:700}'
      + '.ns-pitch{position:relative;height:720px;border-radius:10px;background:repeating-linear-gradient(180deg,rgba(var(--uic5_11_1r, 46, 140, 90), .20) 0 56px,rgba(var(--uic5_11_1r, 46, 140, 90), .12) 56px 112px);border:1px solid rgba(var(--uic5_11_1r, 46, 140, 90), .45);overflow:hidden}'
      + '.ns-pitch:before{content:"";position:absolute;left:50%;top:-56px;width:140px;height:112px;margin-left:-70px;border:2px solid rgba(255,255,255,.10);border-radius:50%}.ns-pitch:after{content:"";position:absolute;left:50%;bottom:0;width:210px;height:64px;margin-left:-105px;border:2px solid rgba(255,255,255,.10);border-bottom:0}'
      + '.ns-slot{position:absolute;z-index:2;width:clamp(104px,19.3%,150px);transform:translate(-50%,-50%);background:var(--panel);border:1px solid var(--line);border-radius:9px;padding:5px 6px 6px;box-shadow:0 2px 8px rgba(0,0,0,.25)}'
      + '.ns-slot.lv-bad{border-color:var(--bad);box-shadow:0 0 0 2px rgba(var(--uic1_13_2r, 229, 96, 79), .25)}.ns-slot.lv-warn{border-color:var(--warn)}'
      + '.ns-sp{display:flex;align-items:center;gap:5px;font-size:12px;color:var(--muted);min-width:0;white-space:nowrap}.ns-sp b{font-weight:900;color:var(--ink);flex:none}.ns-sp small{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;font-weight:600}'
      + '.ns-dot{width:7px;height:7px;border-radius:50%;flex:none;background:var(--ok)}.ns-dot.bad{background:var(--bad)}.ns-dot.warn{background:var(--warn)}'
      + '.ns-ln{margin-top:3px;min-height:24px;border-radius:6px;display:flex;align-items:center;cursor:pointer}.ns-ln.bk{opacity:.85}.ns-ln.over{outline:2px dashed var(--acc);outline-offset:1px}.ns-ln .ns-chip{width:100%}'
      + '.ns-empty{font-size:12px;color:var(--faint);padding:0 5px}.ns-slot.lv-bad .ns-ln:not(.bk) .ns-empty{color:var(--bad);font-weight:700}'
      + '.ns-chip{display:inline-flex;align-items:center;gap:4px;max-width:100%;min-width:0;padding:3px 7px;border-radius:6px;background:var(--soft);border:1px solid var(--line);font-size:12.5px;cursor:grab;user-select:none}'
      + '.ns-chip b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;font-weight:700}.ns-chip small{color:var(--muted);font-size:12px;flex:none}.ns-chip.pin{border-color:rgba(var(--acc-rgb,122,31,43),.8)}.ns-chip.sel{background:rgba(var(--acc-rgb,122,31,43),.25);border-color:var(--acc)}'
      + '.ns-chip em{font-style:normal;font-size:12px;font-weight:900;padding:0 4px;border-radius:4px;flex:none}.ns-new{background:rgba(var(--uic3_16_1r, 240, 178, 60), .2);color:var(--warn)}.ns-ret{color:var(--ok)}.ns-yo{background:rgba(var(--uic5_14_1r, 63, 191, 127), .18);color:var(--ok)}'
      + 'b.ns-new,b.ns-yo{font-size:12px;padding:0 4px;border-radius:4px}'
      + '.ns-x{font-style:normal;margin-left:auto;color:var(--faint);padding:0 3px;cursor:pointer}.ns-x:hover{color:var(--bad)}'
      + '.ns-sm{font-style:normal;font-size:12px;color:var(--faint);border-left:1px solid var(--line);padding-left:4px;cursor:pointer}.ns-sm:hover{color:var(--bad)}.ns-pk{color:var(--faint)}'
      + '.ns-chips{display:flex;flex-wrap:wrap;gap:6px}'
      + '.ns-grp{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:800;color:var(--muted);margin:10px 0 4px}.ns-grp:first-of-type{margin-top:2px}'
      + '.ns-it{display:flex;align-items:center;gap:9px;padding:6px 0;border-bottom:1px solid var(--hair)}.ns-it:last-child{border-bottom:0}.ns-it .face{width:30px;height:30px;border-radius:50%;object-fit:cover;flex:none}.ns-it>div{min-width:0;flex:1}'
      + '.ns-it b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ns-it small{display:block;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.ns-tg,.ns-btn,.ns-lnk{border:1px solid var(--line);background:var(--soft);color:var(--ink);font-size:12px;font-weight:700;padding:3px 9px;border-radius:7px;white-space:nowrap;cursor:pointer}.ns-tg.on{background:rgba(var(--uic5_14_1r, 63, 191, 127), .15);border-color:var(--ok);color:var(--ok)}'
      + '.ns-lnk{color:var(--muted);border-radius:999px;font-size:12px;padding:2px 9px}.ns-grp .ns-lnk:first-of-type{margin-left:auto}'
      + '.ns-btn{display:inline-block;margin-top:5px}.ns-btn.main{background:var(--warn);border-color:var(--warn);color:var(--uin8, #1a1300)}'
      + '.ns-tag{font-size:12px;font-weight:800;padding:2px 7px;border-radius:5px;background:var(--soft);color:var(--muted);white-space:nowrap}.ns-tag.good{background:rgba(var(--uic5_14_1r, 63, 191, 127), .15);color:var(--ok)}.ns-tag.warn{background:rgba(var(--uic3_16_1r, 240, 178, 60), .15);color:var(--warn)}.ns-tag.info{background:rgba(var(--uic9_14_1r, 91, 156, 240), .15);color:var(--uic9_14_1,#5b9cf0)}'
      + '.ns-td{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--hair)}.ns-td:last-child{border-bottom:0}.ns-td>div{min-width:0}.ns-td b{display:block;font-size:13.5px}.ns-td small{display:block;font-size:12px;color:var(--muted);line-height:1.45}.ns-td.ok b,.ns-td.ok small{text-decoration:line-through;opacity:.6}'
      + 'button.ns-box[data-nsdone]{width:18px;height:18px;flex:none;border:2px solid var(--line);border-radius:5px;background:transparent;margin-top:1px;padding:0;cursor:pointer}.ns-td.ok button.ns-box[data-nsdone]{background:var(--ok);border-color:var(--ok)}'
      + '.ns-ru{display:flex;align-items:center;gap:9px;padding:6px 0;border-bottom:1px solid var(--hair)}.ns-ru:last-child{border-bottom:0}.ns-ru>div{flex:1;min-width:0}.ns-ru b{display:block;font-size:13px}.ns-ru small{display:block;font-size:12px;color:var(--muted)}.ns-ru em{font-style:normal;font-weight:800;font-size:13px;white-space:nowrap}'
      + '.ns-ri{font-style:normal;width:20px;height:20px;flex:none;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;background:var(--soft);color:var(--muted)}.ns-ri.good{background:rgba(var(--uic5_14_1r, 63, 191, 127), .18);color:var(--ok)}.ns-ri.warn{background:rgba(var(--uic3_16_1r, 240, 178, 60), .18);color:var(--warn)}.ns-ri.bad{background:rgba(var(--uic1_13_2r, 229, 96, 79), .18);color:var(--bad)}'
      + '.ns-prs{display:grid;grid-template-columns:repeat(auto-fill,minmax(380px,1fr));gap:4px 16px}.ns-pr{display:grid;grid-template-columns:minmax(90px,1fr) minmax(0,1fr) auto auto;gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid var(--hair);min-width:0}'
      + '.ns-pw{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ns-seg{display:inline-flex;border:1px solid var(--line);border-radius:7px;overflow:hidden}.ns-seg button{border:0;background:transparent;color:var(--muted);font-size:12px;font-weight:700;padding:3px 7px;cursor:pointer}.ns-seg button.on{background:rgba(var(--acc-rgb,122,31,43),.3);color:var(--ink)}'
      + '.ns-add{display:flex;gap:6px;margin:4px 0 8px;flex-wrap:wrap}.ns-add input,.ns-add select{background:var(--soft);color:var(--ink);border:1px solid var(--line);border-radius:7px;padding:4px 8px;font-size:12.5px;min-width:0}.ns-add input#nsAddN{flex:1 1 140px}.ns-add input#nsAddA{width:64px}'
      + '.ns-fold>button{width:100%;text-align:left;padding:10px 14px;border-radius:10px;background:var(--panel);border:1px dashed var(--line);color:var(--muted);font-weight:700;font-size:13px;cursor:pointer}.ns-fold.open>button{border-style:solid}.ns-fb{background:var(--panel);border:1px solid var(--line);border-top:0;border-radius:0 0 10px 10px;padding:10px 14px}'
      + '.ns-3{border-collapse:collapse;width:100%;max-width:720px}.ns-3 th,.ns-3 td{font-size:12.5px;padding:5px 8px;border-bottom:1px solid var(--hair);text-align:left}.ns-3 th{color:var(--muted)}.ns-3 .c{text-align:center}'
      + '.ns-cell{position:absolute;z-index:1;width:clamp(70px,13%,110px);height:34px;transform:translate(-50%,-50%);border:1.5px dashed rgba(255,255,255,.28);border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;color:var(--faint);cursor:pointer}.ns-cell.hot{border-color:var(--acc);color:var(--ink);background:rgba(var(--acc-rgb,122,31,43),.14)}.ns-cell.over,.ns-cell:hover{border-style:solid;border-color:var(--acc);color:var(--ink)}html[data-theme="light"] .ns-cell{border-color:rgba(var(--uin13r, 20, 60, 40), .35)}.ns-sp.mv{cursor:grab;border-radius:5px;margin:-2px -3px 0;padding:2px 3px;background:rgba(var(--acc-rgb,122,31,43),.18)}.ns-sp.mv.on{outline:2px solid var(--acc)}.ns-lnk.on{border-color:var(--acc);color:var(--ink)}.ns-edit{margin:0 0 8px;font-size:12.5px;color:var(--muted)}.ns-edit b{color:var(--ink)}'
      + '.ns-sp.recb{cursor:pointer;border-radius:5px}.ns-sp.recb:hover,.ns-sp.recb.on{background:rgba(var(--acc-rgb,122,31,43),.22)}.ns-recp{margin:0 0 10px;padding:10px 12px;border:1px solid var(--acc);border-radius:10px;background:var(--soft)}.ns-rh{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:4px}.ns-rh b{font-size:14px}.ns-rh small{color:var(--muted);font-size:12px}.ns-rh .ns-lnk:first-of-type{margin-left:auto}.ns-rr{display:grid;grid-template-columns:22px minmax(0,1fr) 120px auto auto;gap:10px;align-items:center;padding:6px 0;border-top:1px solid var(--hair)}.ns-rn{color:var(--muted);font-size:13px;text-align:center}.ns-ri2{min-width:0}.ns-ri2 b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ns-ri2 small,.ns-ri2 em{display:block;font-size:12px;color:var(--muted);font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ns-ri2 em{color:var(--warn)}.ns-rs{position:relative;height:18px;border-radius:5px;background:var(--panel);overflow:hidden}.ns-rs i{position:absolute;left:0;top:0;bottom:0;background:rgba(var(--uic5_14_1r, 63, 191, 127), .35)}.ns-rs b{position:relative;display:block;text-align:center;font-size:12px;line-height:18px}.ns-ru2{font-size:12px;font-weight:700;white-space:nowrap;color:var(--muted)}.ns-rr .ns-btn{margin:0}'
      + '.ns-msg{flex-basis:100%;font-size:12px}html[data-theme="light"] .ns-pitch:before,html[data-theme="light"] .ns-pitch:after{border-color:rgba(var(--uin13r, 20, 60, 40), .28)}html[data-theme="light"] .ns-pitch{border-color:rgba(var(--uic5_10_1r, 30, 110, 70), .55)}'
      + '.ns-pitch.ns-w4 .ns-slot{width:clamp(124px,23%,250px)}.ns-chip{font-size:13.5px}.ns-foot{margin:6px 0 0;font-size:12px;color:var(--faint)}.ns-none{color:var(--faint);font-size:12.5px;margin:4px 0}'
      + '.ns-main.n2{grid-template-columns:minmax(540px,1.3fr) minmax(0,1fr)}.ns-main.n1{grid-template-columns:1fr}@container nsp (max-width:1100px){.ns-slot .ns-chip small{display:none}}'
      + '@container nsp (max-width:1020px){.ns-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.ns-k.hero{grid-column:span 2}.ns-pitch{height:620px}}';
    document.head.appendChild(c);
  }

  // home line / other modules: counts without drawing
  // one plan per data version + saved plan (home line and dkUrgent ask often)
  var MEMO = { k: '', L: null };
  function planM(d) { var raw = ''; try { raw = localStorage.getItem(key(d)) || ''; } catch (e) { } var k = (d.version || '') + '|' + (d.gameDate || '') + '|' + key(d) + '|' + raw; if (MEMO.k !== k || MEMO.d !== d) { MEMO.L = plan(d); MEMO.k = k; MEMO.d = d; } return MEMO.L; }
  function counts(d) { try { var L = planM(d); return { bad: L.SP.filter(function (s) { return s.lv === 'bad'; }).length, warn: L.SP.filter(function (s) { return s.lv === 'warn'; }).length, lab: L.P.tg.lab, seen: !!L.S.seen }; } catch (e) { return null; } }
  function dkRows(d) { try { var L = planM(d), rows = L.rows || []; return { rows: rows, worst: rows.slice().sort(function (a, b) { return a.score - b.score; })[0], nsp: 1 }; } catch (e) { return null; } }
  Y.mods.nsp = { autoIds: autoIds, edMove: edMove, edStart: edStart, ui: UI, labTactics: labTactics, paint: paint, html: function (d) { S0.d = d; css(); return html(d); }, counts: counts, dkRows: dkRows, plan: plan, spots: spots, formNeed: formNeed, laneHint: laneHint };
})();
