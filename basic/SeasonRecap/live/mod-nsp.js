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
  var ORDER = ['GK', 'CB', 'ST', 'CDM', 'CM', 'CAM', 'RB', 'LB', 'RW', 'LW'];   // who gets filled first (spine first)
  var UI = { sel: null, fold: {}, addOpen: false };
  var S0 = { d: null };

  function cn(n) { return Y.cleanName ? Y.cleanName(n || '') : String(n || '').trim(); }
  function ln(n) { return Y.lastName ? Y.lastName(n) : String(n || '').split(' ').slice(-1)[0]; }
  function dkPos(p) { try { return Y.dkPos(p); } catch (e) { return 'CM'; } }
  function key(d) { return Y.careerKey(d, 'nsplan'); }
  function load(d) { var s = Y.loadJson(key(d), null); if (!s || typeof s !== 'object') s = {}; s.v = 1; s.pins = s.pins || {}; s.keep = s.keep || {}; s.sell = s.sell || {}; s.pro = s.pro || {}; s.add = s.add || []; s.done = s.done || {}; s.shapes = Array.isArray(s.shapes) ? s.shapes.slice(0, 8) : []; nrefAll(s); return s; }
  // sp-fix: refs saved before 12-19 carried the age (["bio",n,club,age]) → fold them to ["bio",n,club]
  function nref(r) { if (typeof r !== 'string' || r.indexOf('["bio"') !== 0) return r; try { var a = JSON.parse(r); return a.length > 3 ? JSON.stringify(a.slice(0, 3)) : r; } catch (e) { return r; } }
  function nrefAll(s) { s.add.forEach(function (a) { if (a && a.ref) a.ref = nref(a.ref); }); Object.keys(s.pins).forEach(function (f) { var P = s.pins[f] || {}; Object.keys(P).forEach(function (k) { if (Array.isArray(P[k])) P[k] = P[k].map(nref); }); }); }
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
      else if (loanIn[n] && !tg.pre && !S.keep[n]) { why = '임대 끝 · ' + window.YG.ro(loanIn[n].club || '원래 팀'); kind = 'loanback'; }
      else if (expired(p,tg)) { why = '지난 계약일 · 상태 확인'; kind = 'verify'; }
      else if (!p.loanedIn && iso(p.contract) && iso(p.contract) < tg.T && !tg.pre && !S.keep[n]) { why = '계약 끝 (' + String(p.contract).slice(0, 7).replace('-', '.') + ')'; kind = 'contract'; }
      var x = { p: p, n: n, k: positions(p,d)[0] || '', age: ageAt(p, tg), share: (p.minutes || 0) / maxM, kind: kind, why: why, src: 'sq', loanFrom: loanIn[n] ? loanIn[n].club : '' };
      x.key = x.share >= 0.4 || +p.starts >= 5;
      (why ? go : stay).push(x);
    });
    // our men out on loan come back (youth list carries onLoan; senior loans out of this season from the departures list)
    var back = [], inSq = {}; sq.forEach(function (p) { inSq[cn(p.name)] = 1; });
    var yp = ((d.youth || {}).players || []).filter(function (p) { return p && p.name; });
    yp.forEach(function (p) { var n = cn(p.name); if (p.onLoan && !inSq[n] && S.pro[n] !== 'loan') back.push({ p: p, n: n, k: positions(p)[0] || '', age: ageAt(p, tg), from: p.loanClub || '', src: 'yl' }); });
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
      out.push({ n: n, p: p, k: positions(p)[0] || '', age: a, where: p.onLoan ? '임대 중 · ' + (p.loanClub || '') : (p.team || (d.youth.team1 || 'U21')), lv: lv, src: 'y' });
    });
    out.forEach(function (x) { x.plan = S.pro[x.n] || ''; });
    return out.sort(function (a, b) { var o = { ready: 0, loan: 1, out: 2, grow: 3 }; return (o[a.lv] - o[b.lv]) || a.age - b.age; });
  }

  // ── scouting targets the manager can put in a spot ──
  // Positions come from FM labels or an observed lineup. Never infer a second role from adjacency.
  function positions(p, d) {
    var out = [], add = function (k) { if (k && out.indexOf(k) < 0) out.push(k); };
    function read(v) {
      var text = Y.scPosEn ? Y.scPosEn(v) : v;
      String(text || '').toUpperCase().split(/[,;·]/).forEach(function (part) {
        var m = part.trim().match(/^([A-Z/]+)\s*(?:\(([CLR]+)\))?$/);
        if (!m) return;
        m[1].split('/').forEach(function (r) {
          if (/^(GK|CB|RB|LB|CM|CAM|CDM|RW|LW|ST)$/.test(r)) { add(r); return; }
          if (/^(STC[LR]?|CF|S)$/.test(r)) { add('ST'); return; }
          if (/^DMC?[LR]?$/.test(r)) { add('CDM'); return; }
          var a = /^(AM|D|WB|M)(C[LR]?|R|L)?$/.exec(r);
          if (a) {
            var back = /^(D|WB)$/.test(a[1]);
            (m[2] || (a[2] || 'C')[0]).split('').forEach(function (side) {
              if (side === 'C') add(back ? 'CB' : a[1] === 'AM' ? 'CAM' : 'CM');
              else add(side + (back ? 'B' : 'W'));
            });
          } else add(({ LWB:'LB', RWB:'RB', LM:'LW', RM:'RW', SW:'CB' })[r]);
        });
      });
    }
    if (p.keeper || p.group === 'GK') add('GK');
    read(p.pos); read(p.bestPos); read(p.poss);
    if (d) (d.lineup || []).forEach(function (a) {
      if (a && a.name && cn(a.name) === cn(p.name) && (!a.id || !p.id || String(p.id) === String(a.id))) read(a.pos);
    });
    return out;
  }
  function iso(v) {
    var t = String(v || '').slice(0, 10);
    return /^[1-9]\d{3}-\d\d-\d\d$/.test(t) && isFinite(Date.parse(t)) && new Date(t).toISOString().slice(0,10) === t ? t : '';
  }
  function whole(v) { return v != null && String(v).trim() !== '' && isFinite(+v) && +v >= 0 ? +v : null; }
  function identity(p) {
    var n = cn(p.name || p.n || ''), id = String(p.id == null ? '' : p.id).trim(), club = String(p.club || '').trim();
    if (!n) return '';
    if (id && id !== '0') return JSON.stringify(['id', id, n]);
    return club ? JSON.stringify(['bio', n, club]) : '';   // sp-fix (Fable 12-19 ②): no age in the key, a birthday must not make a second man
  }
  function publicPlayer(pl) {
    var p = pl.raw || pl;
    return { name:cn(pl.name || p.name || ''), id:p.id, club:p.club || '', age:p.age, pos:p.pos,
      contract:p.contract, valueMin:p.valueMin, valueMax:p.valueMax, wage:pl.wageOdd ? null : p.wage,
      wageText:pl.wageOdd ? null : p.wageText,
      rating:p.rating, apps:p.apps, minutes:p.minutes };
  }
  function targets(d, S) {
    var B = (Y.scStore(d) || {}).board || {}, M = Y.scModel(d), list = M.pool || M.list || [];
    var out = [], byRef = new Map(), byKey = new Map(), names = new Map(), added = new Set();
    list.forEach(function (x) {
      var ref = identity(x.raw || x);
      if (ref) byRef.set(ref, byRef.has(ref) ? null : x);
      byKey.set(x.key, x);
      names.set(x.name, (names.get(x.name) || 0) + 1);
    });
    function add(a, x, src) {
      var p = x ? publicPlayer(x) : { name:a.n, id:a.id, club:a.club, age:a.age };
      var ref = identity(p), n = cn(p.name || ''), id = a.ref || (src === 'tg' && (names.get(n) > 1 || (d.squad || []).some(function (s) { return s && cn(s.name) === n; })) ? ref : n);
      if (src === 'tg' && !ref) return;
      if (!id || added.has(ref || id) || (a.ref && ref !== a.ref)) return;
      added.add(ref || id);
      out.push({ n:id, p:p, ref:ref, k:a.k || positions(p)[0] || '', age:+p.age || 0,
        id:p.id, st:a.st, src:src, club:p.club || '' });
    }
    // A manual/old name is never enough to borrow another player's wage or value.
    S.add.forEach(function (a) { if (a && a.n) add(a, byRef.get(identity(a)), 'my'); });
    Object.keys(B).forEach(function (k) {
      var b = B[k], x = byKey.get(k);
      if (!b || b.st === 'drop' || b.st === 'done' || !x || (b.name && cn(b.name) !== x.name)) return;
      add(b, x, 'tg');
    });
    return out;
  }
  function displayName(x) { return (x.p && x.p.name) || x.n; }
  function placed(L, pl) {
    var ref = identity(pl.raw || pl);
    return !!ref && Object.keys(L.pool).some(function (n) {
      var x = L.pool[n]; return x.tg && x.ref === ref;
    });
  }
  function canPlace(d, x, k) {
    return !!x && (x.tg || positions(x.p, x.src === 'sq' ? d : null).indexOf(k) >= 0);
  }
  function plannedPositions(L) {
    var assigned = Object.create(null);
    L.SP.forEach(function (s) {
      [s.st, s.bk].forEach(function (a) { if (a) assigned[a.x.n] = s.k; });
    });
    Object.keys(L.pool).forEach(function (n) { if (!assigned[n]) assigned[n] = L.pool[n].k; });
    return assigned;
  }
  function orderedSlots(L) {
    var rows = L.rows.map(function (r) {
      var count = r.need, level = r.lv, sc = r.score, why = (r.why || []).slice();
      if (r.st.length < count) {
        level = 'bad'; sc = -100 - (count - r.st.length);
        why = ['선발 ' + (count - r.st.length) + '명 부족'];
      } else if (!r.bk.length && level === 'good') level = 'warn';
      return { k:r.k, n:count, group:REC_G[r.k], st:r.st, lv:level, score:sc,
        why:why, wideMid:!!L.F.need.wideMid };
    });
    var urgent = Y.urgList(rows);
    return urgent.concat(rows.filter(function (r) { return r.lv === 'good'; }));
  }
  function summerSlots(d) { return orderedSlots(planM(d)); }
  function scoutSlots(d, form) {
    var state = Y.state;
    if (!Y.nspSummer(d) || (form && form !== 'auto' && (state.scTab || 'today') !== 'today' && !state.scAnsPrev)) return null;
    var slots = summerSlots(d);
    if (!slots.length) return null;
    slots.summer = true;
    return slots;
  }
  function nspPlanLink(summer) {
    return '<button type="button" class="ghost sm n1-go" data-ndplan data-nav="nsp@plan">' + (summer ? '보강 계획 보기' : '계획 기준 보기') + ' ›</button>';
  }
  function needLine(d, slots, today) {
    slots = (slots && slots.summer ? slots : scoutSlots(d)) || slots || Y.scSlots(d) || [];
    var w = Y.urgList(slots);
    return '<div class="need1' + (w.length ? '' : ' calm') + '"><b>' + (slots.summer ? soon(d) + ' · ' : '지금 시즌 · ') + (w.length ? '급한 자리' : '급한 자리 없음') + '</b>'
      + w.map(function (s) { return '<button type="button" class="dk-tag ' + (s.lv === 'bad' ? 'bad' : 'warn') + '" ' + (today && slots.summer ? 'data-scslot' : 'data-ndslot') + '="' + esc(s.k) + '" data-ndwhy="' + esc((s.why || []).join(' · ')) + '" title="' + esc(((s.why || []).join(' · ') ? (s.why || []).join(' · ') + ' · ' : '') + '누르면 이 자리 추천 후보') + '">' + Y.scSlotName(d, s.k) + '</button>'; }).join('')
      + '<small>' + (w.length ? Y.urgCount(w) : '모든 자리가 탄탄해요') + '</small>' + (today ? nspPlanLink(slots.summer) : '<button type="button" class="ghost n1-go" data-nav="scout@today">스카우팅 · 오늘의 답 ›</button>') + '</div>';
  }
  function sideOnly(r) { return !!(r && r.ev && (r.ev.flags || []).some(function (f) { return f && f[0] === 'side'; })); }
  function nspRanks(d, k, slots) {
    var state = Y.state, before = state.scS, wf = state.scWfOn;
    try {
      state.scS = Y.scStore(d); state.scWfOn = true;
      var sel = (slots || Y.scSlots(d)).filter(function (s) { return s.k === k; })[0];
      if (!sel && REC_G[k]) sel = { k: k, group: REC_G[k], n: 1, st: [] };
      if (!sel) return [];
      var rows = Y.scRank(d, sel, 'now'), main = Y.scShownOrder(d, rows, 'now');
      var over = rows.filter(function (r) { return !(r.pl.age >= 36) && Y.scOver(d, r.pl); });
      var out = main.concat(over).filter(function (r) { return !r.pl.agreed && !r.pl.moved; }).map(function (r) {
        return Object.assign({}, r, { score: Y.scPick(r, 'now'), grade: Y.scGradeText(r, 'now') || '모름', over: !!Y.scOver(d, r.pl), wrongSide: sideOnly(r) });
      });
      // nsp-side-v1 (PC 12-23 버밍엄: Owen Beck, D/WB (L), was the first 오른쪽 풀백 candidate): 스카우팅 takes 6 points off a man whose
      //   FM positions are on the other flank only and marks him, but the plan card showed neither. A full-back place lists the men
      //   of its own flank first; the others follow, marked '반대쪽'. Wide forwards keep the order (inside roles suit the other foot).
      if (k === 'RB' || k === 'LB') { var own = function (a) { return a.filter(function (r) { return !r.wrongSide; }).concat(a.filter(function (r) { return r.wrongSide; })); }; out = own(out.filter(function (r) { return !r.over; })).concat(own(out.filter(function (r) { return r.over; }))); }   // men over the budget stay behind the rest, as before
      return out;
    } finally { state.scS = before; state.scWfOn = wf; }
  }
  function openPlan(d) {
    UI.tab = 'next'; UI.page = 'board'; UI.focus = ''; UI.all = false;
    if (Y.state && Y.state.view === 'nsp') paint(d);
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
    if (!need) { f = 'auto'; ids = null; try { need = Y.scAutoNeed(d); } catch (e) { need = null; } lab = Y.formNow(d) || 'FM 선발 모양'; }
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
    var pool = Object.create(null), info = Object.create(null);
    P.stay.forEach(function (x) { if (S.pro[x.n] === 'loan') return; pool[x.n] = x; info[x.n] = x; });
    P.back.forEach(function (x) { var y = { p: x.p, n: x.n, k: x.k, age: x.age, share: 0, back: 1, from: x.from }; if (S.pro[x.n] === 'up') pool[x.n] = y; info[x.n] = y; });
    PR.forEach(function (x) { if (x.src === 'y' && (x.plan === 'up') && !pool[x.n] && !expired(x.p, P.tg)) { var y = { p: x.p, n: x.n, k: x.k, age: x.age, share: 0, yth: 1, lent: x.lv === 'loan' }; pool[x.n] = y; info[x.n] = y; } if (!info[x.n]) info[x.n] = { p: x.p, n: x.n, k: x.k, age: x.age, yth: 1 }; });
    TG.forEach(function (x) { info[x.n] = info[x.n] || { p:x.p, ref:x.ref, n:x.n, k:x.k, age:x.age, tg:1, st:x.st }; });
    var pins = (S.pins[F.f] = S.pins[F.f] || {}), used = Object.create(null), A = {};
    SP.forEach(function (s) { A[s.id] = [null, null]; });
    // pins: [starter, backup] names; a pinned scouting target or youth player joins the plan
    SP.forEach(function (s) { var pn = pins[s.id] || []; [0, 1].forEach(function (j) { var n = pn[j]; if (!n || used[n]) return; var x = pool[n] || info[n];
      if (!x || S.sell[n] || S.pro[n] === 'loan' || (!x.tg && expired(x.p,P.tg))) return;
      if (!pool[n]) { pool[n] = x; } A[s.id][j] = { x: x, pin: 1 }; used[n] = 1; }); });
    var by = function (k) { return Object.keys(pool).map(function (n) { return pool[n]; }).filter(function (x) { return !used[x.n] && x.k && x.k === k; }).sort(function (a, b) { return score(b) - score(a); }); };
    var order = SP.slice().sort(function (a, b) { return ORDER.indexOf(a.k) - ORDER.indexOf(b.k) || a.i - b.i; });
    [0, 1].forEach(function (j) {
      order.forEach(function (s) { if (A[s.id][j]) return; var c = by(s.k)[0]; if (c) { A[s.id][j] = { x: c }; used[c.n] = 1; } });
    });
    var bench = Object.keys(pool).map(function (n) { return pool[n]; }).filter(function (x) { return !used[x.n]; }).sort(function (a, b) { return score(b) - score(a); });
    // spot verdicts: the same row scorer as 스쿼드 플랜 (Y.dkRow, dk-one-v1), fed with next season's men and ages (Fable 12-09 ⑦ ⑧)
    var asP = function (x) {
      var p = x.p || {};
      return { name:displayName(x), age:x.age || p.age || 0, rating:p.apps === 0 ? null : p.rating, card:p.card,
        id:p.id, minutes:p.minutes, apps:p.apps, pos:p.pos, injured:false };
    };
    var extra = function (k) { return bench.filter(function (x) { return x.k === k; }); };
    var row1 = function (k, st, bk) { try { return Y.dkRow(k, 1, st ? [asP(st)] : [], bk.map(asP), {}, { noInj: 1 }); } catch (e) { return null; } };
    SP.forEach(function (s) {
      var st = A[s.id][0], bk = A[s.id][1], why = [], lv = 'good';
      if (!st) { lv = 'bad'; why.push('주전이 없어요'); }
      else {
        var x = st.x, R = row1(s.k, x, (bk ? [bk.x] : []).concat(extra(s.k)));
        if (x.tg) why.push('영입해야 해요');
        var off = x.k && x.k !== s.k; if (off) why.push('원래 ' + (DK_KO[x.k] || x.k));
        if (R) { lv = R.lv; R.why.forEach(function (w) { why.push(w.replace(/^주전 (\d+세)$/, ln(displayName(x)) + ' $1')); }); }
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
    if (li.length) out.push({ id: 'li-' + li.map(function (x) { return x.n; }).join(','), lv: 'warn', t: '임대 선수 완전 영입 검토', s: li.map(function (x) { return ln(x.n); }).join(' · ') + ' · 많이 뛰었어요. FM에서 원래 팀에 제의해 봐요', b: ['market', '이적시장 한눈에'] });
    var lo = L.PR.filter(function (x) { return x.lv === 'out' && x.plan !== 'up' && x.plan !== 'loan' && !L.used[x.n]; });
    if (lo.length) out.push({ id: 'lo-' + lo.length, lv: 'info', t: '임대 보낼 유망주 ' + lo.length + '명', s: lo.slice(0, 4).map(function (x) { return ln(x.n) + ' ' + x.age + '세'; }).join(' · ') + ' · 뛸 자리가 없으면 임대가 성장에 좋아요', b: ['desk@loan', '임대 장부'] });
    var sur = L.bench.filter(function (x) { return x.age >= 24 && x.share < 0.2; });
    if (sur.length >= 2) out.push({ id: 'sur-' + sur.length, lv: 'info', t: '자리 없는 선수 ' + sur.length + '명', s: sur.slice(0, 4).map(function (x) { return ln(x.n); }).join(' · ') + ' · 팔거나 내보내면 주급이 생겨요', b: ['desk@alert', '방출 후보'] });
    // plus-v1 (시즌 사이 할 일 한 장, folded in here so 홈 has no second to-do card): long injuries · youth intake · the transfer window
    var inj = (d.injuries || []).filter(function (x) { return x && x.player && (+x.days || 0) >= 21; }).sort(function (a, b) { return b.days - a.days; });
    if (inj.length) out.push({ id: 'inj-' + inj.map(function (x) { return x.player; }).join(','), lv: inj.some(function (x) { return x.days >= 60; }) ? 'warn' : 'info', t: '오래 쉬는 부상 ' + inj.length + '명', s: inj.slice(0, 3).map(function (x) { return ln(x.player) + ' ' + (x.days >= 28 ? Math.round(x.days / 7) + '주' : x.days + '일'); }).join(' · ') + (d.seasonComplete ? ' · 새 시즌 초반에 못 뛸 수 있어요' : ' · 복귀 날짜를 보고 자리 채울 사람 정하기'), b: ['squad', '선수단 보기'] });
    var yi = d.youth && d.youth.intakeDays; if (yi != null && yi >= 0 && yi <= 120) out.push({ id: 'yi-' + (d.season || ''), lv: 'info', t: '유스 인테이크 D-' + yi, s: '새 유스가 들어오는 날 · 아카데미에서 미리 볼 수 있어요', b: ['youth', '유소년 보기'] });
    RU.filter(function (r) { return r[0] === 'bad'; }).forEach(function (r) { out.push({ id: 'rule-' + r[1], lv: 'bad', t: '등록 규정: ' + r[1], s: r[3], b: ['desk@alert', '명단 등록 체크'] }); });
    return out;
  }

  // ── drawing ───────────────────────────────────────────────
  function face(x, cls) { var p = (x && x.p) || {}; try { return Y.faceHtml(p.id, p.name || x.n, cls || 'face'); } catch (e) { return ''; } }
  function chip(x, extra, cls) {
    var tag = x.tg ? '<em class="ns-new">영입</em>' : x.back ? '<em class="ns-ret">↩</em>' : x.yth ? '<em class="ns-yo">유</em>' : '';
    return '<span class="ns-chip' + (cls ? ' ' + cls : '') + (UI.sel === x.n ? ' sel' : '') + '" draggable="true" data-nsn="' + esc(x.n) + '" title="' + esc(displayName(x)) + (x.age ? ' · ' + x.age + '세' : '') + ' — 끌어서 자리에 놓거나, 누른 다음 자리를 눌러요">' + tag + '<b>' + esc(ln(displayName(x))) + '</b>' + (x.age ? '<small>' + x.age + '</small>' : '') + (extra || '') + '</span>';
  }
  // the spot's header has room for a few letters: short words there, the whole reason on hover and in the to-do list
  function shortWhy(s) {
    var w = s.why[0] || '', x = s.st && s.st.x;
    if (/^원래 /.test(w) && x && x.k) return '원래 ' + x.k;
    if (/세$/.test(w) && x && w.indexOf(ln(displayName(x))) === 0) return w.slice(ln(displayName(x)).length).trim() + (s.why[1] ? ' +' + (s.why.length - 1) : '');
    return ({ '믿을 백업 없음': '백업 약함', '이 포지션에 주전이 없어요': '주전 없음', '영입해야 해요': '영입 필요' })[w] || w;
  }
  // nsp-rec-v1 (jacob 12-09 "스카우팅이랑 연계해서 빈자리 추천"): a red or yellow spot lists the best men from 야고비's scouting pool for that place —
  // the same ranking as 스카우팅 › 오늘의 답 (Y.scRank, '지금 주전감'), visible information only; '계획에 넣기' pins one there (plan only).
  var REC_G = { GK: 'GK', CB: 'CB', RB: 'FB', LB: 'FB', CDM: 'DM', CM: 'CM', CAM: 'AM', RW: 'W', LW: 'W', ST: 'ST' };
  // Never reuse a midpoint or invent a fee. Components with missing data stay unknown.
  function amount(v, unit) {
    if (typeof v === 'number') return whole(v);
    var t = String(v == null ? '' : v).trim().replace(/\s*(?:p\/w|\/주|per week)$/i, '').trim();
    if (!t || /[€$¥\-−~–]/.test(t) || (unit === '원' ? /£/.test(t) : /[원₩억만천]/.test(t))) return null;
    t = t.replace(/^[£₩]\s*/, '').replace(/원$/, '').trim();
    if (!/^(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?\s*(?:[kmb]|[억만천](?:\s*[\d.,]+\s*[만천]?)*)?)$/i.test(t)) return null;
    if (/^0+(?:\.0+)?$/.test(t)) return 0;
    var pv = Y.parseMoney(t); return whole(pv == null || !isFinite(+pv) ? pv : Math.round(+pv));   // sp-fix (Fable ⑥)
  }
  function finance(d, L) {
    var m = d.market || {}, S = L.S;
    var next = m.transferBudgetNext != null && m.transferBudgetNext !== '', budget = next ? m.transferBudgetNext : m.transferBudget;
    var unit = /[원₩억만천]/.test(budget || m.transferBudget || '') ? '원' : '£';
    var capNext = m.wageBudgetNext != null && m.wageBudgetNext !== '';
    var cap = amount(capNext ? m.wageBudgetNext : m.wageBudget, unit);
    if (!capNext && cap == null && unit === '£') cap = whole(m.budgetRaw);
    var base = amount(budget, unit);
    if (!next && base == null && unit === '£' && !m.transferBudget) base = whole(m.transferBudgetRaw);
    var low = 0, high = 0, sales = 0, wages = 0, unknownFees = 0, unknownWages = 0;
    var kept = 0, buys = 0, sold = 0, raises = 0, paidSales = 0;
    var wage = function (p) { return unit === '£' ? whole(p.wage) : amount(p.wageText, unit); };
    L.P.go.forEach(function (x) {
      if (x.kind !== 'sell') return;
      sold++;
      var v = (S.saleCash || {})[x.n];
      if (v && v.unit === unit && whole(v.amount) != null) { sales += +v.amount; paidSales++; }
    });
    var roster = Object.keys(L.pool);
    roster.forEach(function (n) {
      var x = L.pool[n], p = x.p, w = wage(p);
      if (x.tg || (S.keep[n] && x.loanFrom)) {
        buys++;
        var lo = amount(p.valueMin, unit), hi = amount(p.valueMax, unit);
        if (lo == null || hi == null || hi < lo) unknownFees++;
        else { low += lo; high += hi; }
      } else if (S.keep[n]) {
        kept++;
        var rate = whole((S.raises || {})[n]) || 0;
        if (w != null) { var raise = Math.round(w * rate / 100); raises += raise; w += raise; }
      }
      if (w == null) unknownWages++; else wages += w;
    });
    var min = base == null || unknownFees ? null : base + sales - high;
    var max = min == null ? null : base + sales - low;
    return { unit:unit, next:next, budget:base, cap:cap, capNext:capNext, count:roster.length, feesMin:unknownFees ? null : low,
      feesMax:unknownFees ? null : high, sales:sales, sold:sold, paidSales:paidSales, kept:kept, buys:buys,
      raises:raises, partial:wages, wages:unknownWages ? null : wages, unknownWages:unknownWages, unknownFees:unknownFees,
      min:min, max:max, shortfall:min == null ? null : Math.max(0, -min) };
  }
  function cash(v, F) {
    if (v == null || !isFinite(v)) return '모름';
    var a = Math.abs(v), sign = v < 0 ? '−' : '';
    if (F.unit === '원') return sign + (a >= 1e8 ? +(a / 1e8).toFixed(2) + '억' : a >= 1e4 ? Math.round(a / 1e4).toLocaleString('ko-KR') + '만' : a.toLocaleString('ko-KR')) + (a >= 1e4 ? ' 원' : '원');
    return sign + '£' + (a >= 1000000 && a % 1000 === 0 ? a / 1000000 + 'M' : a.toLocaleString('en-GB'));
  }
  function wageOf(p, F) { return cash(F.unit === '£' ? whole(p.wage) : amount(p.wageText, F.unit), F); }
  function range(a, b, F) { return a == null || b == null ? '모름' : cash(a, F) + (a === b ? '' : ' ~ ' + cash(b, F)); }
  function valueText(p, F) {
    var a = amount(p.valueMin, F.unit), b = amount(p.valueMax, F.unit);
    return a == null || b == null || a > b ? '모름' : range(a,b,F);
  }
  function meter(lo, hi, limit) {
    if (hi == null || limit == null) return '<div class="sp-meter unknown" aria-hidden="true"></div>';
    var scale = Math.max(1, limit, hi), pct = function (n) { return Math.max(0, n * 100 / scale).toFixed(3) + '%'; };
    return '<div class="sp-meter" aria-hidden="true"><i style="width:' + pct(lo) + '"></i><i style="width:' + pct(hi-lo) + '"></i><em style="left:' + pct(limit) + '"></em></div>';
  }
  function moneyHead(f) {
    var room = f.wages == null || f.cap == null ? null : f.cap - f.wages;
    var left = range(f.min, f.max, f), spent = range(f.feesMin, f.feesMax, f);
    return '<section class="sp-panel sp-account"><div class="sp-between"><b>💷 이 계획대로면</b><small>' + (f.next ? '다음 시즌' : '이번 시즌 대체') + ' 이적 예산</small></div>' +
      '<div class="sp-between sp-main"><strong class="' + (f.min == null ? '' : f.min < 0 ? 'sp-red' : 'sp-green') + '">남는 돈 ' + left + '</strong><b class="sp-mute">예산 ' + cash(f.budget, f) + '</b></div>' +
      meter(f.feesMin, f.feesMax, f.budget == null ? null : f.budget + f.sales) +
      '<small>− 영입 ' + f.buys + '명 ' + spent + '　+ 매각 입력분 ' + cash(f.sales,f) + '</small>' +
      '<small>' + (f.unknownFees ? '몸값 범위 모름 ' + f.unknownFees + '명' : '막대 = 영입 몸값 (빗금은 범위) · 세로선 = 쓸 수 있는 돈') + (f.sold > f.paidSales ? ' · 매각가 미입력 ' + (f.sold-f.paidSales) + '명' : '') + '</small></section>' +
      '<section class="sp-panel sp-account"><div class="sp-between"><b>계획 인원 ' + f.count + '명 · 주급</b><small>' + (f.capNext ? '다음 시즌' : '이번 시즌 대체') + ' 한도 ' + cash(f.cap,f) + '</small></div>' +
      '<div class="sp-between sp-main"><strong>' + (f.wages == null && f.unknownWages && f.partial != null ? cash(f.partial,f) + ' <small>+ ' + f.unknownWages + '명 모름</small>' : cash(f.wages,f)) + '</strong><b class="' + (room == null ? 'sp-mute' : room < 0 ? 'sp-red' : 'sp-green') + '">' + (room == null ? '여유 모름' : room < 0 ? '초과 ' + cash(-room,f) : '여유 ' + cash(room,f)) + '</b></div>' +
      meter(f.wages, f.wages, f.cap) + '<small>재계약 ' + f.kept + '명 · 인상분 +' + cash(f.raises,f) + ' · 영입은 현 소속팀 주급</small>' +
      '<small>' + (f.unknownWages ? '주급 모름 ' + f.unknownWages + '명 · 확인분 ' + cash(f.partial,f) : '이 명단만 계산 · 계약금과 성과급 제외') + '</small></section>';
  }
  function strip(f) {
    function summary(a, b, state) {
      return '<div class="' + (state || '') + '"><small>' + a + '</small><b>' + b + '</b></div>';
    }
    return summary('남는 이적 예산', range(f.min, f.max, f)) +
      summary('최대 부족액', cash(f.shortfall, f), f.shortfall ? 'risk' : '') +
      summary('계획 인원 ' + f.count + '명 · 주급 합계', cash(f.wages, f) + (f.unknownWages ? ' (' + f.unknownWages + '명 모름)' : ' / 주'));
  }

  // Summer workspace. Each action changes the existing career plan, never a game command.
  function spButton(attr, v, label, cls, title) {
    return '<button type="button" class="sp-btn ' + (cls || '') + '" ' + attr + '="' + esc(String(v)) + '"' +
      (title ? ' title="' + esc(title) + '" aria-label="' + esc(title) + '"' : '') + '>' + esc(label) + '</button>';
  }
  function spPage(k, text) { return spButton('data-sp-page', k, text, (UI.page || 'board') === k ? 'selected' : ''); }
  function ko(k) { return DK_KO[k] || '위치 모름'; }
  function baseline(d) { return people(d, { keep:{}, sell:{}, pro:{} }); }
  function expired(p, tg) { return !!iso(p.contract) && p.contract < tg.g; }
  function pending(x, tg) {
    return !x.p.loanedIn && x.kind !== 'agreed' && !!iso(x.p.contract) && !expired(x.p,tg) && x.p.contract < tg.at(tg.pre ? 1 : 0);
  }
  function deadlineBox(d, P) {
    var due = P.go.concat(P.stay).filter(function (x) { return pending(x, P.tg); });
    var old = P.go.filter(function (x) { return x.kind === 'verify'; });
    return '<section class="sp-panel sp-account sp-intro"><div class="sp-between"><b>' + esc(P.tg.lab) + ' 보강 계획</b><small>' + esc(P.tg.g || '날짜 모름') + '</small></div>' +
      '<div class="sp-between sp-main"><strong>만료 ' + due.length + '명</strong>' + spButton('data-sp-page','renew','재계약 정하기 ›','plain') + '</div>' +
      '<small>계약일 지난 ' + old.length + '명은 별도 확인 · 임대 복귀 ' + P.back.length + '명 검토</small><small>야고비 계획만 변경 · FM 전송 없음</small></section>';
  }
  function recRows(d, L, s) {
    return Y.nspRanks(d, s.k).filter(function (r) {
      return r && r.pl && !placed(L, r.pl) && !r.pl.agreed && !r.pl.moved && !/^[DEF]/.test(r.grade || '');   // cand-level-v1 (PC 12-28, 맨시티): a D is nobody's '지금 주전감'
    }).slice(0, 5);
  }
  function actionFor(L, k) {
    var spotsK = L.SP.filter(function (s) { return s.k === k; });
    for (var j = 0; j < 2; j++) {
      var spot = spotsK.find(function (s) { return !(j ? s.bk : s.st); });
      if (spot) return { slot:spot.id, j:j };
    }
    // Do not silently evict a signed or pinned player.
    var free = spotsK.find(function (s) { return !s.bk.pin; }) || spotsK.find(function (s) { return !s.st.pin; });
    return free ? { slot:free.id, j:free.bk.pin ? 0 : 1 } : null;
  }
  function countsFor(k, a) { return a.filter(function (x) { return x.k === k; }).length; }
  function compareCandidate(r, F, k, board, index, full) {
    var p = publicPlayer(r.pl), b = board[r.pl.key];
    var watch = b && !/^(done|drop)$/.test(b.st) && (!b.name || cn(b.name) === p.name);
    var grade = r.grade || '모름', sc = r.score != null ? Math.round(r.score) + '점' : '모름';
    var hint = r.ev.fit == null ? '성적만' : r.ev.estLo != null ? '추정' : '';
    var info = [p.club, p.age ? p.age + '세' : '', p.pos, r.wrongSide ? '반대쪽' : '', hint, watch ? '보드에 있음' : ''].filter(Boolean).join(' · ');
    var ref = identity(p);
    return '<div class="sp-cand" data-sp-candidate="' + esc(p.name) + '"><div class="sp-grade" title="지금 주전감 · ' + esc(sc) + '"><b>' + esc(grade) + '</b><small>' + sc + '</small></div>' +
      '<div class="sp-who"><b>' + esc(p.name) + '</b><small>' + esc(info) + '</small><small class="sp-quote">' + valueText(p,F) + ' · 주급 ' + wageOf(p,F) + '</small></div>' +
      (ref && !full ? spButton('data-sp-buy', k + ':' + index, '+ 영입 가정', 'buy', p.name + ' 영입 가정 · ' + ko(k)) : '<small>' + (full ? '배치 가득' : '신원 확인') + '</small>') + '</div>';
  }
  // Suggest a move only when every starting place at the source stays covered.
  // A manager may still override a position on the manual tactics board.
  function spare(d,L,assigned,to) {
    var count = Object.create(null), required = Object.create(null), pinned = new Set();
    L.SP.forEach(function (s) {
      required[s.k] = (required[s.k] || 0) + 1;
      [s.st,s.bk].forEach(function (a) { if (a && a.pin) pinned.add(a.x.n); });
    });
    Object.keys(assigned).forEach(function (n) {
      var k = assigned[n]; count[k] = (count[k] || 0) + 1;
    });
    return Object.keys(L.pool).map(function (n) { return L.pool[n]; }).find(function (x) {
      var from = assigned[x.n];
      return from && from !== to && !x.tg && !pinned.has(x.n) &&
        count[from] > (required[from] || 0) && canPlace(d,x,to);
    });
  }
  function card(d, L, base, f, r, assigned, board) {
    var k = r.k, current = countsFor(k,base.stay.concat(base.go)), july = countsFor(k, base.stay);
    var team = Object.keys(assigned).filter(function (n) { return assigned[n] === k; }).map(function (n) { return L.pool[n]; });
    var due = base.go.filter(function (x) { return x.k === k && x.kind === 'contract'; }).sort(function (a,b) { return (+b.p.minutes || 0) - (+a.p.minutes || 0); });
    var verify = base.go.filter(function (x) { return x.kind === 'verify' && x.k === k; });
    var placedHere = team.filter(function (x) { return x.tg || x.k !== k || L.S.keep[x.n] || x.back || x.yth; });
    var option = spare(d,L,assigned,k);
    var rows = recRows(d,L,r).slice(0,3), full = !actionFor(L,k);
    UI.candidates[k] = rows;
    var inside = team.filter(function (x) { return !x.tg; }).map(function (x) { return ln(displayName(x)); });
    var reason = team.length < r.n ? '선발 ' + (r.n-team.length) + '명 부족' : team.length === r.n ? '교체 선수 없음' : r.why[0] || '인원 충족';
    var g = function (label,n) { return '<div><small>' + label + '</small><b>' + n + '명</b></div>'; };
    var alt = option && !full ? '<div class="sp-between"><small>' + esc(displayName(option)) + ' · ' + esc(ko(assigned[option.n])) + ' −1명</small>' +
      spButton('data-sp-move',k, '전환 가정','plain') + '</div>' : '';
    if (alt) UI.moves[k] = option.n;
    var pick = due.find(function (x) { return !L.S.keep[x.n] && !L.S.sell[x.n]; });
    var compare = '';
    if (pick) compare = '<div class="sp-between"><span>재계약 · <b>' + esc(ln(pick.n)) + '</b> · 주급 ' + wageOf(pick.p,f) + '</span>' +
      spButton('data-sp-keep',pick.n,'남기기','plain') + '</div>';
    else if (verify.length) compare = '<span class="sp-caption">' + esc(verify.map(function (x) { return ln(x.n); }).join(' · ')) + ' · 지난 계약일 확인</span>';
    else compare = '<span class="sp-caption">' + (due.length ? '만료자 계획 반영 중' : '이번 여름 만료 예정 없음') + '</span>';
    var changes = placedHere.map(function (x) {
      return '<div class="sp-change"><b>' + esc(displayName(x)) + '</b> · ' + (x.tg ? valueText(x.p,f) : L.S.keep[x.n] ? '재계약' : x.back ? '복귀' : x.yth ? '유스' : '전환') +
        spButton('data-sp-undo', x.n, '취소', 'plain') + '</div>';
    }).join('');
    var thin = rows.length && !rows.some(function (a) { return !/^C/.test(a.grade || ''); }) ? '<p class="sp-caption">바로 주전으로 쓸 후보는 아직 없어요. 스카우팅에서 명단을 넓혀 보세요.</p>' : '';
    return '<article class="sp-panel sp-position" id="sp-pos-' + k + '" data-sp-pos="' + k + '"><div class="sp-between sp-place"><h3>' + esc(ko(k)) + ' <small>' + k + '</small></h3>' +
      '<b class="sp-flag lv-' + r.lv + '">' + esc(reason) + '</b></div><div class="sp-count">' + g('지금 명단',current) + '<span>→</span>' + g(base.tg.cal ? '1월 잔류' : '7월 잔류',july) + '<span>→</span>' + g('계획 반영',team.length) + '</div>' +
      '<div class="sp-in"><div><b class="sp-green">구단 안에서</b>　' + esc(inside.slice(0,3).join(' · ') || '바로 쓸 선수 없음') + (inside.length > 3 ? ' 외 ' + (inside.length-3) + '명' : '') + '</div>' +
      alt + compare + changes + '</div><div class="sp-scout"><div class="sp-between"><b>외부 후보 · 지금 주전감</b>' + spButton('data-sp-scout', k,'추천 보기 ›','plain') + '</div>' +
      thin + (rows.map(function (a,i) { return compareCandidate(a,f,k,board,i,full); }).join('') || '<p>남은 추천 후보가 없어요. 스카우팅에서 조건과 명단을 확인해 주세요.</p>') + '</div></article>';
  }
  function removePins(S,n) {
    Object.keys(S.pins).forEach(function (form) {
      var pins = S.pins[form];
      Object.keys(pins || {}).forEach(function (k) {
        if (Array.isArray(pins[k])) pins[k] = pins[k].map(function (v) { return v === n ? null : v; });
      });
    });
  }
  function moneyInput(S, n, sell, f) {
    var v = sell ? (S.saleCash || {})[n] : (S.raises || {})[n];
    var val = sell ? (v && v.unit === f.unit ? v.amount : '') : (whole(v) || 0);
    return '<label class="sp-edit">' + (sell ? '쓸 수입 ' + f.unit : '인상 %') +
      '<input type="number" min="0" step="' + (sell ? '1' : '0.1') + '" aria-label="' + esc(n) + (sell ? ' 매각 수입' : ' 주급 인상률') +
      '" data-sp-' + (sell ? 'sale' : 'raise') + '="' + esc(n) + '" value="' + esc(String(val)) + '" placeholder="미입력"></label>';
  }
  function decision(S,n,f) {
    function btn(code,label,on) { return spButton('data-sp-choice',code + ':' + n,label,on ? 'selected' : ''); }
    return '<div class="sp-actions">' + btn('keep','남기기',S.keep[n]) + btn('sell','팔기',S.sell[n]) +
      btn('hold','보류',!S.keep[n] && !S.sell[n]) + (S.keep[n] || S.sell[n] ? moneyInput(S,n,!!S.sell[n],f) : '') + '</div>';
  }
  function opinion(x, P) {
    var p = x.p, a = countsFor(x.k,P.stay), mins = whole(p.minutes), rating = +p.apps > 0 && +p.rating > 0 ? p.rating : null;
    if (!x.k || mins == null) return '보류 · 위치나 출전 시간 확인';
    if (!a) return '대안 먼저 · 남는 선수 없음';
    if (!mins) return '보류 · 출전 기록 없음';
    if (a < 2 && mins >= 450) return '남기기 검토 · 대체 ' + a + '명뿐';
    if (a >= 2 && mins < 450) return '매각 검토 · 출전 450분 미만';
    if (rating != null && rating >= 7 && mins >= 450) return '남기기 검토 · 평점 7 이상';
    return '보류 · 같은 자리 ' + a + '명 잔류';
  }
  function renewal(d,L,P,f) {
    var all = P.go.concat(P.stay), list = all.filter(function (x) { return pending(x,P.tg); }).sort(function (a,b) {
      return a.p.contract.localeCompare(b.p.contract) || (+b.p.minutes || 0) - (+a.p.minutes || 0);
    });
    var stale = all.filter(function (x) { return x.kind === 'verify'; });
    var out = '<section class="sp-panel sp-table"><div class="sp-between sp-title"><h3>만료 예정 ' + list.length + '명</h3><small>의견은 현재 출전 기록과 같은 자리의 잔류 인원 기준 · 금액은 주 단위</small></div>';
    out += '<div class="sp-grid head"><b>선수 · 위치</b><b>계약 끝</b><b>현재 주급</b><b>평점</b><b>출전</b><b>야고비 의견</b><b>내 계획</b></div>';
    return out + (list.map(function (x) {
      var p = x.p;
      return '<div class="sp-grid"><div><b>' + esc(x.n) + '</b><small>' + esc(ko(x.k)) + ' · ' + (+p.age ? esc(String(p.age)) + '세' : '나이 모름') + '</small></div><span>' + iso(p.contract).replace(/-/g,'.') + '</span>' +
        '<b>' + wageOf(p,f) + '</b><span>' + (+p.apps > 0 && +p.rating > 0 ? (+p.rating).toFixed(2) : '모름') + '</span><div>' + (whole(p.apps) == null ? '모름' : +p.apps + '경기') + '<small>' + (whole(p.minutes) == null ? '모름' : +p.minutes + '분') + '</small></div>' +
        '<span>' + opinion(x,P) + '</span>' + decision(L.S,x.n,f) + '</div>';
    }).join('') || '<p>이 기간에 만료되는 계약이 없어요.</p>') +
    '<p class="sp-note">보류하면 원래 계약일로 계산해요. 매각가는 직접 적은 수입만 더해요.</p></section>' + staleBox(stale);
  }
  function staleBox(rows) {
    return rows.length ? '<div class="sp-panel sp-review"><b>이미 지난 계약일 · ' + rows.length + '명</b><small>현재 명단에는 있지만 잔류 계산은 보류해요.</small>' +
      rows.map(function (x) { return '<span>' + esc(x.n) + '　' + iso(x.p.contract) + '</span>'; }).join('') + '</div>' : '';
  }

  function schedule(d,P) {
    var today = iso(P.tg.g), games = (d.next || []).filter(function (g) { return g && g.league && iso(g.date) && g.date >= today; });
    var events = [], days = whole((d.youth || {}).intakeDays), m = d.market || {};
    var due = P.go.concat(P.stay).filter(function (x) { return pending(x,P.tg); });
    var dated = Object.create(null), past = P.go.filter(function (x) { return x.kind === 'verify'; });
    function add(date, title, sub) { if (date) events.push({ date:date, title:title, sub:sub }); }
    var remaining = whole((d.status || {}).remaining);
    add(today, '오늘', remaining == null ? '남은 경기 모름' : '리그 ' + remaining + '경기 남음');
    games.forEach(function (g) { add(iso(g.date),g.opp || '상대 모름', g.home == null ? '리그' : g.home ? '안방 경기' : '원정 경기'); });
    if (today && days != null && Number.isInteger(days) && days < 3650) add(new Date(Date.parse(today) + days * 864e5).toISOString().slice(0,10), '유스 합류','예상일');
    due.forEach(function (x) { var t = iso(x.p.contract); (dated[t] || (dated[t] = [])).push(x.n); });
    Object.keys(dated).forEach(function (date) { add(date,'계약 만료',dated[date].length + '명'); });
    // Learned inbox dates only. The generic league window is an estimate.
    var learned = Y.loadJson('yagobi.xferdl.' + (d.career || d.club || ''), {}) || {};
    var close = iso(m.deadline || m.transferDeadline || m.windowEnd || d.transferDeadline) ||
      Object.keys(learned).filter(function (k) { return /^to\d{4}-0[6-9]$/.test(k); }).map(function (k) { return iso(learned[k]); })
        .filter(function (v) { return v && v >= today && +v.slice(0,4) === P.tg.y; }).sort()[0];
    if (close && close >= today) add(close,'시장 마감','확인된 날짜');
    events.sort(function (a,b) { return a.date.localeCompare(b.date); });
    return '<div class="sp-cal"><section class="sp-panel"><div class="sp-between sp-title"><h3>' + (P.tg.cal ? '겨울 일정표' : '여름 일정표') + '</h3><small>확인된 일정순 · 시장 마감일 ' + (close || '모름') + '</small></div>' +
      '<div class="sp-road">' + events.map(function (v) {
        return '<div><b>' + v.date.slice(5).replace('-','.') + '</b><i></i><strong>' + esc(v.title) + '</strong><small>' + esc(v.sub) + '</small></div>';
      }).join('') + '</div>' + (days == null ? '<p>유스 합류일 모름</p>' : '') + '</section><div class="sp-stack">' +
      (staleBox(past) || '<div class="sp-panel sp-review">지난 계약일 없음</div>') +
      '<div class="sp-panel sp-review"><div class="sp-between"><b>계약 만료 예정 · ' + due.length + '명</b>' + spButton('data-sp-page','renew','판단하기 ›','plain') + '</div>' +
      (Object.keys(dated).sort().map(function (t) { return '<span>' + t + '　' + esc(dated[t].join(' · ')) + '</span>'; }).join('') || '<small>이 기간 계약 만료 없음</small>') + '</div></div></div>';
  }
  function years(d,L,assigned) {
    var tg = L.P.tg, by = new Map(), slots = Object.keys(REC_G);
    function add(x, label) {
      if (!x || by.has(x.n)) return;
      by.set(x.n, { x:x, k:assigned[x.n] || x.k || '', label:label });
    }
    L.P.stay.concat(L.P.go).forEach(function (x) { add(x,x.kind === 'verify' ? '계약 확인' : x.kind === 'loanback' ? '임대 종료' : x.kind === 'agreed' ? '이적 합의' : ''); });
    L.P.back.forEach(function (x) { add(x,'임대 복귀 검토'); });
    ((d.youth || {}).players || []).forEach(function (p) {
      if (p && p.name) add({ n:cn(p.name), k:positions(p)[0], p:p, age:ageAt(p,tg) },p.onLoan ? '임대 중' : '유스');
    });
    Object.keys(L.pool).forEach(function (n) { add(L.pool[n], '영입 가정'); });
    function cell(row,i) {
      var x = row.x, p = x.p, n = x.n, end = iso(p.contract), status = '', cls = '';
      if (L.S.sell[n]) status = '매각 가정';
      else if (i === 0 && L.S.pro[n] === 'loan') status = '임대 가정';
      else if (x.kind === 'verify' || x.kind === 'agreed') status = row.label;
      else if (x.tg || (L.S.keep[n] && (!end || end < tg.at(i)))) {
        status = i === 0 ? (x.tg ? '영입 가정' : '잔류 가정') : '기간 모름';
      } else if (x.kind === 'loanback') status = '임대 종료';
      else if (!end) status = '기간 모름';
      else if (end < tg.at(i)) { status = '계약 끝'; cls = 'sp-red'; }
      else if (end < tg.at(i+1)) { status = +end.slice(5,7) + '월 만료'; cls = 'sp-amber'; }
      else { status = '계약 중'; cls = 'sp-green'; }
      var age = x.age ? x.age+i : 0;
      return '<button type="button" class="sp-yearcell" data-sp-jump="' + esc(row.k) + '"' + (!row.k ? ' disabled' : '') + '><b class="' + (age >= 32 ? 'sp-amber' : '') + '">' +
        (age ? age + '세' : '나이 모름') + '</b> <span class="' + cls + '">' + status + '</span></button>';
    }
    var groups = slots.concat(['']).map(function (k) {
      var rr = Array.from(by.values()).filter(function (row) { return row.k === k; });
      if (!rr.length) return '';
      return '<div class="sp-yeargroup"><div class="sp-between">' + spButton('data-sp-jump',k,ko(k) + ' · ' + rr.length + '명' + (k ? ' ›' : ''),'plain') + '</div>' +
        rr.map(function (r) {
          return '<div class="sp-year"><div><b>' + esc(displayName(r.x)) + '</b><small>' + esc(r.label || iso(r.x.p.contract) || '만료일 모름') +
            (L.S.pro[r.x.n] === 'up' ? ' · 1군 가정' : '') + '</small></div>' + [0,1,2].map(function (i) { return cell(r,i); }).join('') + '</div>';
        }).join('') + '</div>';
    });
    return '<section class="sp-panel sp-table"><div class="sp-between sp-title"><h3>3시즌 자리표 · ' + by.size + '명</h3><small>칸을 누르면 자리 카드로 이동 · 나이는 시즌 시작 기준 예상 · 유스와 복귀 검토 포함</small></div>' +
      '<div class="sp-year head"><b>선수 · 현재 계약</b>' + [0,1,2].map(function (i) { return '<b>' + esc(tg.labOf(i)) + '</b>'; }).join('') + '</div>' + groups.join('') + '</section>';
  }
  function rosterTools(d,L,P,f) {
    var players = P.stay.concat(P.go.filter(function (x) { return x.kind === 'contract'; }));
    var row = function (x) {
      var n = x.n, active = L.S.pro[n] === 'loan', sold = L.S.sell[n];
      return '<div class="sp-person"><div><b>' + esc(n) + '</b><small>' + esc(ko(x.k)) + ' · 주급 ' + wageOf(x.p,f) + '</small></div>' +
        '<div class="sp-actions">' + spButton('data-sp-choice', (sold ? 'hold:' : 'sell:') + n, sold ? '매각 취소' : '팔기',sold ? 'selected' : '') +
        (x.kind === 'contract' ? spButton('data-sp-page','renew','재계약 ›','plain') :
          spButton('data-sp-choice',(active ? 'hold:' : 'loan:') + n,active ? '임대 취소' : '임대 보내기',active ? 'selected' : '')) +
        (sold ? moneyInput(L.S,n,true,f) : '') + '</div></div>';
    };
    var back = P.back.map(function (x) {
      var inPlan = !!L.pool[x.n];
      return '<div class="sp-person"><div><b>' + esc(x.n) + '</b><small>' + esc(x.from || '임대 구단 모름') + ' · ' + esc(ko(x.k)) + '</small></div>' +
        spButton('data-sp-choice',(inPlan ? 'hold:' : 'up:') + x.n,inPlan ? '복귀 취소' : '복귀 가정',inPlan ? 'selected' : '') + '</div>';
    });
    return '<p class="sp-note">임대 보낼 선수는 계획 인원에서 빼요. 실제 분담금은 별도 확인하세요. 복귀는 선택할 때만 더해요.</p><div class="sp-roster">' +
      back.join('') + players.map(row).join('') + '</div>' + prosCard(d,L);
  }
  function summerHtml(d,L,legacy) {
    var P = baseline(d), f = finance(d,L), page = UI.page || 'board', assigned = plannedPositions(L);
    var header = '<div class="sp-nav">' + tabs(d) + '<div class="sp-subtabs">' +
      spPage('board','자리별 계획') + spPage('renew','재계약 정하기') + spPage('calendar','여름 일정표') + spPage('years','3시즌 자리표') + '</div></div>';
    var body = '';
    UI.candidates = Object.create(null); UI.moves = Object.create(null);
    if (page === 'renew') body = renewal(d,L,P,f);
    else if (page === 'calendar') body = schedule(d,P);
    else if (page === 'years') body = years(d,L,assigned);
    else {
      var slots = orderedSlots(L), shown = UI.all ? slots.slice() : slots.slice(0,3), board = Y.scStore(d).board || {};
      if (UI.focus && !shown.some(function (r) { return r.k === UI.focus; })) {
        var focus = slots.find(function (r) { return r.k === UI.focus; });
        if (!focus) focus = { k:UI.focus, n:0, why:['전술 밖'], lv:'good' };
        shown.unshift(focus); if (!UI.all) shown.pop();
      }
      var pins = L.SP.flatMap(function (s) { return [s.st,s.bk].filter(function (a) { return a && a.pin; }); });
      body = '<div class="sp-between sp-toolbar"><div><b>자리별 보강 계획</b> <small>' + esc(L.F.lab) + ' · 급한 자리부터 · 1군 명단 기준</small></div><div>' +
        spButton('data-sp-tools','manage','매각 · 임대 · 유스','plain') +
        spButton('data-sp-all','1',UI.all ? '우선 3자리' : '전체 자리 ' + slots.length + '개 보기','') + '</div></div>' +
        (UI.notice ? '<div role="status">' + esc(UI.notice) + '</div>' : '') +
        '<div class="sp-cards">' + shown.map(function (r) { return card(d,L,P,f,r,assigned,board); }).join('') + '</div>' +
        (pins.length ? '<div class="sp-pins"><b>직접 배치</b>' + pins.map(function (a) { return spButton('data-sp-undo',a.x.n,displayName(a.x) + ' 취소'); }).join('') + '</div>' : '') +
        '<div class="sp-tools">' + ['manage','pitch'].map(function (k) {
          var show = !!UI.fold[k], label = k === 'manage' ? '선수단 관리 · 매각, 임대 복귀, 유스' : '전술판 · 직접 배치, 등록 확인, 여름 할 일';
          return '<div id="sp-' + k + '">' + spButton('data-sp-tools',k,(show ? '접기　' : '펼치기　') + label,'expand') +
            (show ? (k === 'manage' ? rosterTools(d,L,P,f) : legacy()) : '') + '</div>';
        }).join('') + '</div>';
    }
    return '<div class="ns-wrap sp-root">' + header + '<div class="sp-accounts">' + moneyHead(f) + deadlineBox(d,P) + '</div>' + body +
      '<aside class="sp-summary" aria-live="polite">' + strip(f) + '</aside></div>';
  }

  function recPanel(d, L) {
    var s = L.SP.filter(function (x) { return x.id === UI.rec; })[0]; if (!s) return '';
    var rows = recRows(d, L, s), ko = DK_KO[s.k] || s.k;
    var body = rows.length ? rows.map(function (r, i) {
      var pl = r.pl, raw = pl.raw || {}, sc = Math.round(Y.scPick ? Y.scPick(r, 'now') : r.ev.total), over = Y.scOver(d, pl), up = r.up;
      var tags = [(r.ev.flags || []).slice(0, 1).map(function (f) { return f[1]; })[0], over ? '지금 예산 넘음' : ''].filter(Boolean);
      return '<div class="ns-rr"><b class="ns-rn">' + (i + 1) + '</b><div class="ns-ri2"><b>' + esc(pl.name) + '</b><small>' + esc([pl.age ? pl.age + '세' : '', raw.club || '', raw.pos || '', raw.valueMin && raw.valueMax ? raw.valueMin + ' ~ ' + raw.valueMax : '몸값 모름'].filter(Boolean).join(' · ')) + '</small>' + (tags.length ? '<em>' + esc(tags.join(' · ')) + '</em>' : '') + '</div>'
        + '<span class="ns-rs" title="스카우팅 › 자리별 추천과 같은 종합 점수"><i style="width:' + Math.max(4, Math.min(100, sc)) + '%"></i><b' + (Y.scGrade ? ' title="점수 ' + sc + '">' + esc(r.grade || '모름') + (pl && pl.attrR ? ' <small>추정</small>' : '') : '>' + sc) + '</b></span>'
        + '<span class="ns-ru2 ' + (up == null ? '' : up >= 0 ? 'good' : 'bad') + '">' + (up == null ? (s.st ? '' : '빈자리') : (Y.scGradeVs ? esc(Y.scGradeVs(up, sc - up).t.replace('주전', ln(s.st ? displayName(s.st.x) : '') || '주전')) : (up >= 0 ? '+' : '') + up + ' vs ' + esc(ln(s.st ? displayName(s.st.x) : '')))) + '</span>'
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
  function goList(d, L) {
    var P = L.P, S = L.S, row = function (x, btn) { return '<div class="ns-it">' + face(x, 'face sm') + '<div><b>' + esc(x.n) + '</b><small>' + esc([DK_KO[x.k] || x.k, x.age ? x.age + '세' : '', x.why || (x.from ? x.from + ' 임대 → 복귀' : '')].filter(Boolean).join(' · ')) + '</small></div>' + (btn || '') + '</div>'; };
    var grp = function (t, L0) { return L0.length ? '<div class="ns-grp">' + t + '</div>' + L0.join('') : ''; };
    var kept = P.stay.filter(function (x) { return S.keep[x.n]; });
    var g = {}; P.go.forEach(function (x) { (g[x.kind] = g[x.kind] || []).push(x); });
    var tb = function (x, on, lab, att) { return '<button type="button" class="ns-tg' + (on ? ' on' : '') + '" ' + att + '="' + esc(x.n) + '">' + lab + '</button>'; };
    var h = grp('계약 끝', (g.contract || []).map(function (x) { return row(x, tb(x, false, '재계약 예정', 'data-nskeep')); }))
      + grp('임대 끝 → 원래 팀으로', (g.loanback || []).map(function (x) { return row(x, tb(x, false, '완전 영입 예정', 'data-nskeep')); }))
      + grp('이적 합의 (FM)', (g.agreed || []).map(function (x) { return row(x, ''); }))
      + grp('내가 팔 · 임대 보낼 선수', (g.sell || []).concat(g.loanout || []).map(function (x) { return row(x, tb(x, true, '취소', x.kind === 'sell' ? 'data-nssell' : 'data-nsloanx')); }))
      + grp('남기기로 한 선수', kept.map(function (x) { return row(x, tb(x, true, '취소', 'data-nskeep')); }))
      + grp('돌아오는 선수', P.back.map(function (x) { var at = L.SP.filter(function (s) { return (s.st && s.st.x.n === x.n) || (s.bk && s.bk.x.n === x.n); })[0]; return row(x, at ? '<span class="ns-tag good">' + esc(at.k) + (at.st && at.st.x.n === x.n ? ' 주전' : ' 백업') + '</span>' : x.k ? '<span class="ns-tag good">' + esc(x.k) + '</span>' : '<span class="ns-tag" title="FM이 이 선수 포지션을 알려 주지 않았어요. 아래 칩을 경기장 자리로 끌어 놓아요.">끌어서 자리 정하기</span>'); }));
    return '<div class="card ns-card ns-a-go"><h3>떠나는 · 돌아오는 선수<small>' + esc(L.P.tg.lab) + ' 시작 기준</small></h3>' + (h || '<p class="ns-none">떠나거나 돌아오는 선수가 없어요.</p>') + '</div>';
  }
  function poolCard(d, L) {
    var bench = L.bench, tg = L.TG.filter(function (x) { return !L.used[x.n]; });
    var b = bench.length ? bench.map(function (x) { return chip(x, '<i class="ns-sm" data-nssell="' + esc(x.n) + '" title="팔 예정으로">팔기</i>'); }).join('') : '<span class="ns-none">모두 자리가 있어요</span>';
    var t = tg.length ? tg.map(function (x) { return chip({ n: x.n, age: x.age, tg: 1, p: x.p }, x.src === 'my' ? '<i class="ns-sm" data-nsdel="' + esc(x.n) + '">지우기</i>' : '<small class="ns-pk">' + esc(x.k || '') + '</small>'); }).join('') : '<span class="ns-none">스카우팅 보드에 올린 선수가 여기 나와요</span>';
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
      return '<div class="ns-td' + (ok ? ' ok' : '') + '"><button type="button" class="ns-box" data-nsdone="' + esc(t.id) + '" aria-label="했어요"></button><div><b class="' + t.lv + '">' + esc(t.t) + '</b><small>' + esc(t.s) + '</small>' + (t.b ? '<button type="button" class="ns-btn' + (t.lv === 'bad' ? ' main' : '') + '" data-nsgo="' + esc(t.b[0]) + '">' + esc(t.b[1]) + ' ›</button>' : '') + '</div></div>';
    }).join('') : '<p class="ns-none">할 일이 없어요. 이대로 다음 시즌을 맞아도 돼요.</p>') + '</div>';
  }
  function rulesCard(d, RU) {
    var IC = { good: '✔', warn: '!', bad: '✖', info: 'i' };
    return '<div class="card ns-card ns-a-ru"><h3>등록 규정 체크<small>이 계획대로면 · 최종 확인은 FM 등록 화면</small></h3>' + RU.map(function (r) {
      return '<div class="ns-ru"><i class="ns-ri ' + r[0] + '">' + IC[r[0]] + '</i><div><b>' + esc(r[1]) + '</b><small>' + esc(r[3]) + '</small></div><em class="' + r[0] + '">' + esc(r[2]) + '</em></div>';
    }).join('') + '</div>';
  }
  function bucket() { var v = document.getElementById('view-nsp'), w = (v && v.clientWidth) || window.innerWidth || 1600; return w > 1560 ? 3 : w > 1020 ? 2 : 1; }
  function mainHtml(b, P, GO, PO, TD, RU) {
    UI.bk = b;
    if (b === 3) return '<div class="ns-main">' + P + '<div class="ns-col">' + GO + PO + '</div><div class="ns-col">' + TD + RU + '</div></div>';
    if (b === 2) return '<div class="ns-main n2"><div class="ns-col">' + P + RU + PO + '</div><div class="ns-col">' + TD + GO + '</div></div>';
    return '<div class="ns-main n1"><div class="ns-col">' + TD + P + GO + RU + PO + '</div></div>';
  }
  // bo-now-v1 (GPT 개선안 + Fable 12-09): two tabs — 지금 시즌 (mod-nspnow.js, loaded when it opens) · 다음 시즌 준비 (this board).
  function tabOf(d) { return UI.tab || (d.seasonComplete || target(d).pre ? 'next' : 'now'); }   // sp-fix (Fable ⑨): mid-season opens 지금 시즌 like before
  // season-word-v1 (PC 12-28: '다음 시즌 계획 (26/27)' in August 2026/27): from July until August the plan is for the season FM already shows
  function soon(d) { return !d.seasonComplete && target(d).pre ? '이번 시즌' : '다음 시즌'; }
  function tabs(d) {
    var t = tabOf(d), b = function (k, l) { return '<button type="button" class="' + (t === k ? 'on' : '') + '" data-nstab="' + k + '">' + l + '</button>'; };
    return '<div class="ns-tabs">' + b('now', '지금 시즌 · 보강') + b('next', soon(d) + ' 계획 (' + esc(target(d).lab) + ')') + '</div>';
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
    var L = planM(d);
    return summerHtml(d, L, function () { return tacticsPanel(d,L); });
  }
  function tacticsPanel(d,L) {
    var RU = rules(d, L), TD = todos(d, L, RU), F = L.F;
    var o1 = function (v, t) { return '<option value="' + esc(v) + '"' + (F.f === v ? ' selected' : '') + '>' + esc(t) + '</option>'; }, LT = labTactics(d), MY = L.S.shapes || [];
    var opts = o1('auto', 'FM 지금 선발 · ' + (Y.formNow(d) || 'FM 선발 모양'))
      + (LT.length ? '<optgroup label="내 전술 (전술 연구실)">' + LT.map(function (t) { return o1('lab:' + t.n, t.n + (t.form && t.n.indexOf(t.form) < 0 ? ' · ' + t.form : '') + (t.now ? ' (지금 전술)' : '')); }).join('') + '</optgroup>' : '')
      + (MY.length ? '<optgroup label="이 판에 저장한 모양">' + MY.map(function (x) { return o1('my:' + x.n, x.n); }).join('') + '</optgroup>' : '')
      + '<optgroup label="기본 모양">' + (Y.SC_FORM_LIST || []).map(function (f) { return o1(f, f); }).join('') + '</optgroup>';
    var editBtn = '<button type="button" class="ns-lnk' + (UI.edit ? ' on' : '') + '" data-nsedit="1">' + (UI.edit ? '다 바꿨어요' : '자리 옮겨 모양 바꾸기') + '</button>';
    var shapeBtn = UI.edit ? editBtn : editBtn + (F.f === 'auto' ? '<button type="button" class="ns-lnk" data-nsshape="save" title="FM 선발 모양(변칙 포함)을 이 판에 남겨요. FM 전술이 바뀌어도 다시 골라 쓸 수 있어요.">이 모양 저장</button>' : /^my:/.test(F.f) ? '<button type="button" class="ns-lnk" data-nsshape="del">이 모양 지우기</button>' : '');
    var pins = L.S.pins[F.f] || {}, anyPin = Object.keys(pins).some(function (k) { return (pins[k] || []).some(Boolean); });
    var pitch = '<div class="card ns-card ns-pc"><h3>' + esc(L.P.tg.lab) + ' 우리 자리<small>윗줄 = 주전 · 아랫줄 = 백업</small></h3>'
      + '<div class="ns-bar"><label>포메이션 <select id="nsForm">' + opts + '</select></label>' + shapeBtn + (anyPin ? '<button type="button" class="ns-lnk" data-nsreset="1">자동으로 되돌리기</button>' : '') + (UI.sel ? '<span class="ns-hint">' + esc(ln(L.info[UI.sel] ? displayName(L.info[UI.sel]) : UI.sel)) + ' 고름 · 자리를 누르세요 <button type="button" class="ns-lnk" data-nssel="">취소</button></span>' : '') + '</div>'
      + (UI.edit ? '<p class="ns-edit">자리 머리(포지션 이름)를 끌어 빈 칸에 놓거나, 누른 다음 빈 칸을 눌러요. 11자리는 그대로예요. 이 모양은 <b>' + esc(F.lab) + '</b> 이름으로 저장돼요.</p>' : '')
      + (!UI.edit && UI.rec ? recPanel(d, L) : '')
      + '<div class="ns-pitch' + (UI.edit ? ' editing' : '') + (function () { var c = {}, ok = true; L.SP.forEach(function (q) { (c[q.y] = c[q.y] || []).push(+q.x); }); Object.keys(c).forEach(function (k) { var X = c[k].sort(function (a, b) { return a - b; }); if (X[0] < 12 || X[X.length - 1] > 88) ok = false; for (var i = 1; i < X.length; i++) if (X[i] - X[i - 1] < 24) ok = false; }); return ok ? ' ns-w4' : ''; })() + '">' + (UI.edit && F.ids ? cellsHtml(F) : '') + L.SP.map(slotHtml).join('') + '</div>'
      + '<p class="ns-foot"><b>빨강 · 노랑 자리 이름을 누르면 스카우팅 추천이 나와요.</b> ↩ 임대에서 돌아옴 · <b class="ns-new">영입</b> 영입 후보 · <b class="ns-yo">유</b> 유스 · 핀 꽂힌 자리(테두리)는 내가 정한 거예요</p></div>';
    return mainHtml(bucket(), pitch, goList(d, L), poolCard(d, L), todoCard(d, L, TD), rulesCard(d, RU));
  }

  function choose(d, n, action) {
    var S = load(d);
    if (action === 'sell' || action === 'loan' || action === 'hold') removePins(S,n);
    delete S.keep[n]; delete S.sell[n]; delete S.pro[n];
    if (action === 'keep') S.keep[n] = 1;
    if (action === 'sell') S.sell[n] = 1;
    if (action === 'loan' || action === 'up') S.pro[n] = action;
    if (action !== 'sell' && S.saleCash) delete S.saleCash[n];
    if (action !== 'keep' && S.raises) delete S.raises[n];
    save(d,S); paint(d);
  }
  function placeCandidate(d, r, slot, j, k) {
    var p = publicPlayer(r.pl), ref = identity(p), S = load(d), L = planM(d);
    if (!ref || placed(L,r.pl)) return;
    var x = L.TG.find(function (a) { return a.ref === ref; });
    var id = x && x.src === 'my' ? x.n : ref;
    if (!S.add.some(function (a) { return identity(a) === ref; })) {
      S.add.push({ ref:ref, n:p.name, k:k, age:p.age, id:p.id, club:p.club });
    }
    save(d,S); UI.rec = null; UI.focus = k; put(d, slot, j, id);
  }
  function spClick(d,t) {
    var b = t.closest('button.sp-btn,button.sp-yearcell');
    if (!b) return false;
    var a = b.dataset, n, L, k, action, jump;
    UI.notice = '';
    if (a.spPage) { UI.page = a.spPage; UI.focus = ''; UI.all = false; }
    else if (a.spAll) { UI.all = !UI.all; UI.focus = ''; }
    else if (a.spTools) { k = a.spTools; UI.fold[k] = !UI.fold[k]; if (UI.fold[k]) jump = 'sp-' + k; }
    else if (a.spJump != null) { UI.page = 'board'; UI.focus = a.spJump; UI.all = false; jump = 'sp-pos-' + a.spJump; }
    else if (a.spChoice) {
      var pos = a.spChoice.indexOf(':'); choose(d, a.spChoice.slice(pos+1), a.spChoice.slice(0,pos)); return true;
    } else if (a.spKeep) {
      UI.focus = b.closest('[data-sp-pos]').dataset.spPos; choose(d,a.spKeep,'keep'); return true;
    } else if (a.spUndo) {
      n = a.spUndo; var S = load(d);
      var pins = S.pins[formNeed(d,S).f] || {};
      Object.keys(pins).forEach(function (id) { pins[id] = pins[id].map(function (x) { return x === n ? null : x; }); });
      delete S.keep[n]; if (S.raises) delete S.raises[n]; if (S.pro[n] === 'up') delete S.pro[n]; save(d,S);
    } else if (a.spScout) {
      Y.state.scSlot = a.spScout; Y.state.scPurpose = 'now'; Y.state.scUnder = Y.state.scHungry = false;
      if (Y.state.scQ) Y.state.scQ.rank = false;
      Y.navGo('scout@rank'); return true;
    } else if (a.spBuy || a.spMove) {
      k = (a.spBuy || a.spMove).split(':')[0]; L = planM(d); action = actionFor(L,k);
      if (!action) return true;
      UI.focus = k;
      if (a.spMove) {
        var option = spare(d,L,plannedPositions(L),k);
        if (!option || option.n !== UI.moves[k]) { paint(d); return true; }
        put(d,action.slot,action.j,option.n);
      }
      else {
        var r = UI.candidates[k][+a.spBuy.split(':')[1]];
        if (r) placeCandidate(d,r,action.slot,action.j,k);
      }
      return true;
    }
    paint(d);
    var dest = jump && document.getElementById(jump);
    if (dest) dest.scrollIntoView({ block:'center' });
    return true;
  }
  document.addEventListener('input',function (e) {
    var t = e.target, root = t.closest && t.closest('#view-nsp .sp-root'), d = S0.d;
    if (!root || !d || !t.matches('[data-sp-raise],[data-sp-sale]')) return;
    var S = load(d), value = whole(t.value), L = planM(d), f = finance(d,L);
    if (t.validity.badInput || (t.value && (value == null || !t.validity.valid || value > Number.MAX_SAFE_INTEGER))) return;
    if (t.dataset.spSale) {
      S.saleCash = S.saleCash || {}; var n = t.dataset.spSale;
      if (value == null) delete S.saleCash[n]; else S.saleCash[n] = { amount:value, unit:f.unit };
    } else {
      S.raises = S.raises || {}; S.raises[t.dataset.spRaise] = value || 0;
    }
    save(d,S);
    // Editing a number only touches the two summaries. Keep the focus, cursor and ranking intact.
    f = finance(d, { S:S, P:L.P, pool:L.pool });
    var accounts = root.querySelector('.sp-accounts'), intro = accounts.lastElementChild;
    accounts.innerHTML = moneyHead(f); accounts.appendChild(intro);
    root.querySelector('.sp-summary').innerHTML = strip(f);
    document.getElementById('view-nsp')._nsh = null;
  });

  // ── paint + clicks + drag ────────────────────────────────
  function paint(d) {
    if (Y.state.nspOpenPlan) {
      Y.state.nspOpenPlan = false;
      UI.tab = 'next'; UI.page = 'board'; UI.focus = ''; UI.all = false;
    }
    d = d || S0.d || (Y.state && Y.state.data); if (!d) return; S0.d = d; css();
    var v = document.getElementById('view-nsp'); if (!v) return;
    var h = ''; try { h = html(d); } catch (e) { if (Y.diag) Y.diag('nsp', e); h = '<div class="card"><p>보강 계획을 그리지 못했어요. 🐞 오류 신고로 알려 주세요.</p></div>'; }
    if (v._nsh !== h) { v.innerHTML = h; v._nsh = h; v._yagobiHtml = null; }
    try { var S1 = load(d); if (!S1.seen) { S1.seen = 1; save(d, S1); } } catch (e) { }
  }
  function put(d, slot, j, n) {
    var S = load(d), F = formNeed(d, S), P = (S.pins[F.f] = S.pins[F.f] || {});
    var L = planM(d), item = L.info[n], dest = L.SP.find(function (s) { return s.id === slot; });
    // sp-pinfree (12-19): a man the manager moves himself may stand anywhere; the spot then warns '원래 …' (old board rule, nsp_test 'fable pin').
    if (!dest || !item || (!item.tg && expired(item.p,L.P.tg))) {
      UI.notice = '계약이 끝나는 선수는 다음 시즌 계획에 넣을 수 없어요.'; UI.sel = null; paint(d); return;
    }
    // A direct drag from the watch list needs the same persistent identity as a card purchase.
    if (item.tg && item.ref && !S.add.some(function (a) { return identity(a) === item.ref; })) {
      S.add.push({ ref:item.ref, n:displayName(item), k:dest.k, age:item.p.age, id:item.p.id, club:item.p.club });
      removePins(S,n); n = item.ref;
    }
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
    if (spClick(d,t)) return;
    if ((b = t.closest('[data-nstab]'))) { UI.tab = b.getAttribute('data-nstab'); paint(d); return; }
    if ((b = t.closest('[data-nsun]'))) { var q = b.getAttribute('data-nsun').split('|'); S = load(d); var F = formNeed(d, S), P = S.pins[F.f] || {}; if (P[q[0]]) P[q[0]][+q[1]] = null; save(d, S); paint(d); e.stopPropagation(); return; }
    if ((b = t.closest('[data-nsreset]'))) { S = load(d); S.pins[formNeed(d, S).f] = {}; save(d, S); paint(d); return; }
    if ((b = t.closest('[data-nskeep]'))) {
      var nk = b.getAttribute('data-nskeep'); choose(d,nk,load(d).keep[nk] ? 'hold' : 'keep'); return;
    }
    if ((b = t.closest('[data-nssell]'))) {
      var ns = b.getAttribute('data-nssell'); choose(d,ns,load(d).sell[ns] ? 'hold' : 'sell'); return;
    }
    if ((b = t.closest('[data-nsloanx]'))) { S = load(d); delete S.pro[b.getAttribute('data-nsloanx')]; save(d, S); paint(d); return; }
    if ((b = t.closest('[data-nspro]'))) { S = load(d); var n3 = b.getAttribute('data-nspro'), v3 = b.getAttribute('data-v'); if (S.pro[n3] === v3) delete S.pro[n3]; else { S.pro[n3] = v3; delete S.sell[n3]; if (v3 !== 'up') removePins(S,n3); } save(d, S); paint(d); return; }
    if ((b = t.closest('[data-nsdone]'))) { S = load(d); var id = b.getAttribute('data-nsdone'); if (S.done[id]) delete S.done[id]; else S.done[id] = 1; save(d, S); paint(d); return; }
    if ((b = t.closest('[data-nsdel]'))) { S = load(d); var n4 = b.getAttribute('data-nsdel'); S.add = S.add.filter(function (a) { return (a.ref || cn(a.n)) !== n4; }); save(d, S); paint(d); return; }
    if ((b = t.closest('[data-nsadd]'))) { UI.addOpen = !UI.addOpen; paint(d); return; }
    if ((b = t.closest('[data-nsrec]'))) { var rid = b.getAttribute('data-nsrec'); UI.rec = rid && UI.rec !== rid ? rid : null; paint(d); if (UI.rec) { var rp = document.querySelector('#view-nsp .ns-recp'); if (rp && rp.scrollIntoView) rp.scrollIntoView({ block: 'nearest' }); } return; }
    if ((b = t.closest('[data-nsrecin]'))) { var Lr = planM(d), sr = Lr.SP.filter(function (x) { return x.id === UI.rec; })[0], rr = sr && recRows(d, Lr, sr)[+b.getAttribute('data-nsrecin')]; if (!rr) return;
      placeCandidate(d,rr,sr.id,0,sr.k); return; }
    if ((b = t.closest('[data-nsedit]'))) { if (!UI.edit) { edStart(d); UI.edit = true; } else UI.edit = false; UI.mv = null; paint(d); return; }
    if (UI.edit && (b = t.closest('[data-nsmv]'))) { var mv = b.getAttribute('data-nsmv'); UI.mv = UI.mv === mv ? null : mv; paint(d); return; }
    if (UI.edit && (b = t.closest('[data-nscell]'))) { if (UI.mv) { edMove(d, UI.mv, b.getAttribute('data-nscell')); UI.mv = null; paint(d); } return; }
    if ((b = t.closest('[data-nsshape]'))) { S = load(d); if (b.getAttribute('data-nsshape') === 'save') { var ids = autoIds(d); if (!ids) return; var nm0 = String(d.formation || '내 모양').slice(0, 24), nm = nm0, k2 = 2; while (S.shapes.some(function (x) { return x.n === nm; })) nm = nm0 + ' (' + (k2++) + ')'; S.shapes.unshift({ n: nm, ids: ids, at: String(d.gameDate || '').slice(0, 10) }); S.shapes = S.shapes.slice(0, 8); S.form = 'my:' + nm; } else { var cf = S.form; S.shapes = S.shapes.filter(function (x) { return 'my:' + x.n !== cf; }); delete S.pins[cf]; S.form = 'auto'; } save(d, S); paint(d); return; }
    if ((b = t.closest('[data-nsaddok]'))) { var nm = (document.getElementById('nsAddN') || {}).value || '', kk = (document.getElementById('nsAddK') || {}).value || 'CM', ag = +((document.getElementById('nsAddA') || {}).value || 0); nm = nm.trim().slice(0, 40); if (!nm) return; S = load(d); var L0 = planM(d); if (L0.info[cn(nm)] || L0.pool[cn(nm)]) { UI.msg = window.YG.jos(cn(nm), '은', '는') + ' 이미 계획에 있어요. 경기장이나 아래 목록에서 끌어 놓아요.'; paint(d); return; } UI.msg = ''; S.add.push({ n: nm, k: kk, age: ag > 14 && ag < 45 ? ag : 0 }); save(d, S); UI.addOpen = false; paint(d); return; }
    if ((b = t.closest('[data-nsfold]'))) { var f = b.getAttribute('data-nsfold'); UI.fold[f] = !UI.fold[f]; paint(d); return; }
    if ((b = t.closest('[data-nssel]'))) { UI.sel = null; paint(d); return; }
    if ((b = t.closest('[data-nsgo]')) && /^rec:/.test(b.getAttribute('data-nsgo'))) { UI.rec = b.getAttribute('data-nsgo').slice(4); UI.edit = false; paint(d); var rp2 = document.querySelector('#view-nsp .ns-recp'); if (rp2 && rp2.scrollIntoView) rp2.scrollIntoView({ block: 'nearest' }); return; }
    if ((b = t.closest('[data-nsgo]'))) { var g = b.getAttribute('data-nsgo'); try { if (g === 'scout' && Y.state) { Y.state.scTab = 'rank'; } Y.navGo(g); } catch (er) { } return; }
    if ((b = t.closest('[data-nsslot]'))) { if (UI.sel) { put(d, b.getAttribute('data-nsslot'), b.getAttribute('data-nsj'), UI.sel); return; } }
    if ((b = t.closest('[data-nsn]'))) { var n5 = b.getAttribute('data-nsn'); UI.sel = UI.sel === n5 ? null : n5; paint(d); return; }
  });
  document.addEventListener('change', function (e) { var t = e.target; if (!t || t.id !== 'nsForm' || !S0.d) return; var S = load(S0.d); S.form = t.value || 'auto'; UI.edit = false; UI.mv = null; save(S0.d, S); paint(S0.d); });
  document.addEventListener('dragstart', function (e) { var m = e.target && e.target.closest && e.target.closest('#view-nsp [data-nsmv]'); if (m && UI.edit) { try { e.dataTransfer.setData('text/plain', 'mv:' + m.getAttribute('data-nsmv')); e.dataTransfer.effectAllowed = 'move'; } catch (er) { } return; } var t = e.target && e.target.closest && e.target.closest('#view-nsp [data-nsn]'); if (!t) return; try { e.dataTransfer.setData('text/plain', t.getAttribute('data-nsn')); e.dataTransfer.effectAllowed = 'move'; } catch (er) { } });
  window.addEventListener('resize', function () {
    var v = document.getElementById('view-nsp'), NW = Y.mods.nspnow;
    if (!S0.d || !v || !v.offsetParent) return;
    if (tabOf(S0.d) === 'now' ? NW && NW.ui.bk && NW.bucket() !== NW.ui.bk : UI.fold.pitch && UI.bk && bucket() !== UI.bk) paint(S0.d);
  });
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
      + '.ns-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:2px 0 8px;font-size:13px;color:var(--muted)}.ns-bar select{margin-left:6px;background:var(--soft);color:var(--ink);border:1px solid var(--line);border-radius:7px;padding:4px 8px;font-weight:700}'
      + '.ns-hint{color:var(--acc);font-weight:700}'
      + '.ns-pitch{position:relative;height:720px;border-radius:10px;background:repeating-linear-gradient(180deg,rgba(var(--uic5_11_1r, 46, 140, 90), .20) 0 56px,rgba(var(--uic5_11_1r, 46, 140, 90), .12) 56px 112px);border:1px solid rgba(var(--uic5_11_1r, 46, 140, 90), .45);overflow:hidden}'
      + '.ns-pitch:before{content:"";position:absolute;left:50%;top:-56px;width:140px;height:112px;margin-left:-70px;border:2px solid rgba(255,255,255,.10);border-radius:50%}.ns-pitch:after{content:"";position:absolute;left:50%;bottom:0;width:210px;height:64px;margin-left:-105px;border:2px solid rgba(255,255,255,.10);border-bottom:0}'
      + '.ns-slot{position:absolute;z-index:2;width:clamp(104px,19.3%,150px);transform:translate(-50%,-50%);background:var(--panel);border:1px solid var(--line);border-radius:9px;padding:5px 6px 6px;box-shadow:0 2px 8px rgba(0,0,0,.25)}'
      + '.ns-slot.lv-bad{border-color:var(--bad);box-shadow:0 0 0 2px rgba(var(--uic1_13_2r, 229, 96, 79), .25)}.ns-slot.lv-warn{border-color:var(--warn)}'
      + '.ns-sp{display:flex;align-items:center;gap:5px;font-size:12px;color:var(--muted);min-width:0;white-space:nowrap}.ns-sp b{font-weight:900;color:var(--ink);flex:none}.ns-sp small{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;font-weight:600}'
      + '.ns-dot{width:7px;height:7px;border-radius:50%;flex:none;background:var(--ok)}.ns-dot.bad{background:var(--bad)}.ns-dot.warn{background:var(--warn)}'
      + '.ns-ln{margin-top:3px;min-height:24px;border-radius:6px;display:flex;align-items:center;cursor:pointer}.ns-ln.bk{opacity:.85}.ns-ln.over{outline:2px dashed var(--acc);outline-offset:1px}.ns-ln .ns-chip{width:100%}'
      + '.ns-empty{font-size:12px;color:var(--faint);padding:0 5px}.ns-slot.lv-bad .ns-ln:not(.bk) .ns-empty{color:var(--bad);font-weight:700}'
      + '.ns-chip{display:inline-flex;align-items:center;gap:4px;max-width:100%;min-width:0;padding:3px 7px;border-radius:6px;background:var(--soft);border:1px solid var(--line);font-size:13px;cursor:grab;user-select:none}'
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
      + '.ns-td{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--hair)}.ns-td:last-child{border-bottom:0}.ns-td>div{min-width:0}.ns-td b{display:block;font-size:14px}.ns-td small{display:block;font-size:12px;color:var(--muted);line-height:1.45}.ns-td.ok b,.ns-td.ok small{text-decoration:line-through;opacity:.6}'
      + 'button.ns-box[data-nsdone]{width:18px;height:18px;flex:none;border:2px solid var(--line);border-radius:5px;background:transparent;margin-top:1px;padding:0;cursor:pointer}.ns-td.ok button.ns-box[data-nsdone]{background:var(--ok);border-color:var(--ok)}'
      + '.ns-ru{display:flex;align-items:center;gap:9px;padding:6px 0;border-bottom:1px solid var(--hair)}.ns-ru:last-child{border-bottom:0}.ns-ru>div{flex:1;min-width:0}.ns-ru b{display:block;font-size:13px}.ns-ru small{display:block;font-size:12px;color:var(--muted)}.ns-ru em{font-style:normal;font-weight:800;font-size:13px;white-space:nowrap}'
      + '.ns-ri{font-style:normal;width:20px;height:20px;flex:none;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;background:var(--soft);color:var(--muted)}.ns-ri.good{background:rgba(var(--uic5_14_1r, 63, 191, 127), .18);color:var(--ok)}.ns-ri.warn{background:rgba(var(--uic3_16_1r, 240, 178, 60), .18);color:var(--warn)}.ns-ri.bad{background:rgba(var(--uic1_13_2r, 229, 96, 79), .18);color:var(--bad)}'
      + '.ns-prs{display:grid;grid-template-columns:repeat(auto-fill,minmax(380px,1fr));gap:4px 16px}.ns-pr{display:grid;grid-template-columns:minmax(90px,1fr) minmax(0,1fr) auto auto;gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid var(--hair);min-width:0}'
      + '.ns-pw{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ns-seg{display:inline-flex;border:1px solid var(--line);border-radius:7px;overflow:hidden}.ns-seg button{border:0;background:transparent;color:var(--muted);font-size:12px;font-weight:700;padding:3px 7px;cursor:pointer}.ns-seg button.on{background:rgba(var(--acc-rgb,122,31,43),.3);color:var(--ink)}'
      + '.ns-add{display:flex;gap:6px;margin:4px 0 8px;flex-wrap:wrap}.ns-add input,.ns-add select{background:var(--soft);color:var(--ink);border:1px solid var(--line);border-radius:7px;padding:4px 8px;font-size:13px;min-width:0}.ns-add input#nsAddN{flex:1 1 140px}.ns-add input#nsAddA{width:64px}'
      + '.ns-fold>button{width:100%;text-align:left;padding:10px 14px;border-radius:10px;background:var(--panel);border:1px dashed var(--line);color:var(--muted);font-weight:700;font-size:13px;cursor:pointer}.ns-fold.open>button{border-style:solid}.ns-fb{background:var(--panel);border:1px solid var(--line);border-top:0;border-radius:0 0 10px 10px;padding:10px 14px}'
      + '.ns-3{border-collapse:collapse;width:100%;max-width:720px}.ns-3 th,.ns-3 td{font-size:13px;padding:5px 8px;border-bottom:1px solid var(--hair);text-align:left}.ns-3 th{color:var(--muted)}.ns-3 .c{text-align:center}'
      + '.ns-cell{position:absolute;z-index:1;width:clamp(70px,13%,110px);height:34px;transform:translate(-50%,-50%);border:1.5px dashed rgba(255,255,255,.28);border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;color:var(--faint);cursor:pointer}.ns-cell.hot{border-color:var(--acc);color:var(--ink);background:rgba(var(--acc-rgb,122,31,43),.14)}.ns-cell.over,.ns-cell:hover{border-style:solid;border-color:var(--acc);color:var(--ink)}html[data-theme="light"] .ns-cell{border-color:rgba(var(--uin13r, 20, 60, 40), .35)}.ns-sp.mv{cursor:grab;border-radius:5px;margin:-2px -3px 0;padding:2px 3px;background:rgba(var(--acc-rgb,122,31,43),.18)}.ns-sp.mv.on{outline:2px solid var(--acc)}.ns-lnk.on{border-color:var(--acc);color:var(--ink)}.ns-edit{margin:0 0 8px;font-size:13px;color:var(--muted)}.ns-edit b{color:var(--ink)}'
      + '.ns-sp.recb{cursor:pointer;border-radius:5px}.ns-sp.recb:hover,.ns-sp.recb.on{background:rgba(var(--acc-rgb,122,31,43),.22)}.ns-recp{margin:0 0 10px;padding:10px 12px;border:1px solid var(--acc);border-radius:10px;background:var(--soft)}.ns-rh{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:4px}.ns-rh b{font-size:14px}.ns-rh small{color:var(--muted);font-size:12px}.ns-rh .ns-lnk:first-of-type{margin-left:auto}.ns-rr{display:grid;grid-template-columns:22px minmax(0,1fr) 120px auto auto;gap:10px;align-items:center;padding:6px 0;border-top:1px solid var(--hair)}.ns-rn{color:var(--muted);font-size:13px;text-align:center}.ns-ri2{min-width:0}.ns-ri2 b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ns-ri2 small,.ns-ri2 em{display:block;font-size:12px;color:var(--muted);font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ns-ri2 em{color:var(--warn)}.ns-rs{position:relative;height:18px;border-radius:5px;background:var(--panel);overflow:hidden}.ns-rs i{position:absolute;left:0;top:0;bottom:0;background:rgba(var(--uic5_14_1r, 63, 191, 127), .35)}.ns-rs b{position:relative;display:block;text-align:center;font-size:12px;line-height:18px}.ns-ru2{font-size:12px;font-weight:700;white-space:nowrap;color:var(--muted)}.ns-rr .ns-btn{margin:0}'
      + '.ns-msg{flex-basis:100%;font-size:12px}html[data-theme="light"] .ns-pitch:before,html[data-theme="light"] .ns-pitch:after{border-color:rgba(var(--uin13r, 20, 60, 40), .28)}html[data-theme="light"] .ns-pitch{border-color:rgba(var(--uic5_10_1r, 30, 110, 70), .55)}'
      + '.ns-pitch.ns-w4 .ns-slot{width:clamp(124px,23%,250px)}.ns-chip{font-size:14px}.ns-foot{margin:6px 0 0;font-size:12px;color:var(--faint)}.ns-none{color:var(--faint);font-size:13px;margin:4px 0}'
      + '.ns-main.n2{grid-template-columns:minmax(540px,1.3fr) minmax(0,1fr)}.ns-main.n1{grid-template-columns:1fr}@container nsp (max-width:1100px){.ns-slot .ns-chip small{display:none}}'
      + '@container nsp (max-width:1020px){.ns-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.ns-k.hero{grid-column:span 2}.ns-pitch{height:620px}}';
    c.textContent += `
#view-nsp .sp-root{
  --sp-ac:var(--acc,#ffbc54);--sp-fg:var(--ink,#f5f7fa);--sp-surface:var(--panel,#1b2435);
  --sp-line:color-mix(in srgb,var(--sp-fg) 17%,var(--sp-surface));--sp-soft:color-mix(in srgb,var(--sp-fg) 5%,var(--sp-surface));
  --sp-muted:color-mix(in srgb,var(--sp-fg) 76%,var(--sp-surface));--sp-hot:color-mix(in srgb,var(--sp-ac) 15%,var(--sp-surface));
  --sp-size:clamp(13px,1.04cqw,16px);--sp-pad:clamp(12px,1.2cqw,22px);
  color:var(--sp-fg);font-size:var(--sp-size);line-height:1.4;letter-spacing:-.018em;word-break:keep-all;overflow-wrap:anywhere;gap:10px;
}
#view-nsp .sp-root *{box-sizing:border-box;min-width:0}
#view-nsp .sp-root .sp-table{width:100%;max-width:none}
#view-nsp .sp-root :is(h3,p){margin:0;line-height:1.38}
#view-nsp .sp-root h3{font-size:1.16em;letter-spacing:-.025em;color:var(--sp-fg)}
#view-nsp .sp-root small{font-size:.92em;color:var(--sp-muted);font-weight:500;line-height:1.38}
#view-nsp .sp-root b{font-weight:720}
#view-nsp .sp-root .sp-green{color:color-mix(in srgb,var(--ok,#58d4b5) 75%,var(--sp-fg))}
#view-nsp .sp-root .sp-mute{color:var(--sp-muted,var(--faint))}#view-nsp .sp-root .sp-red{color:color-mix(in srgb,var(--bad,#ff827f) 75%,var(--sp-fg))}
#view-nsp .sp-root .sp-amber{color:color-mix(in srgb,var(--warn,#ffc064) 72%,var(--sp-fg))}
#view-nsp :is(.sp-nav,.sp-subtabs,.sp-between,.sp-actions,.sp-change,.sp-pins,.sp-person,.sp-edit){display:flex;align-items:center;gap:.45em;flex-wrap:wrap}
#view-nsp :is(.sp-nav,.sp-between,.sp-person){justify-content:space-between}
#view-nsp .sp-root :is(button.sp-btn,button.sp-yearcell,.ns-tabs button,.sp-edit input){
  font:inherit;font-weight:650;color:var(--sp-fg);border:1px solid var(--sp-line);background:var(--sp-soft);
  padding:.42em .78em;border-radius:7px;height:auto;cursor:pointer;box-shadow:none;white-space:normal;line-height:1.33;
}
#view-nsp .sp-root button.sp-btn.plain{color:var(--sp-fg);background:none;border:0;text-decoration:underline;text-underline-offset:3px;text-decoration-color:var(--sp-ac);padding:.26em .4em}
#view-nsp .sp-root button.sp-btn.buy{border-color:color-mix(in srgb,var(--sp-ac) 60%,var(--sp-line));background:var(--sp-hot);padding:.45em .65em}
#view-nsp .sp-root :is(.sp-btn.selected,.ns-tabs button.on){background:var(--sp-ac);color:var(--on-acc,#161921);border-color:transparent}
#view-nsp .sp-root button:not(:disabled):hover{box-shadow:inset 0 0 0 2px var(--sp-ac)}
#view-nsp .sp-root :is(button,input):focus-visible{outline:2px solid var(--sp-ac);outline-offset:2px}
#view-nsp .sp-root .sp-nav{gap:6px}
#view-nsp :is(.sp-accounts,.sp-cards,.sp-summary,.sp-cal,.sp-roster){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
#view-nsp .sp-panel{color:var(--sp-fg);border:1px solid var(--sp-line);border-radius:10px;background:var(--sp-surface);overflow:clip;font-variant-numeric:tabular-nums}
#view-nsp .sp-account{display:flex;flex-direction:column;justify-content:space-between;padding:.85em var(--sp-pad);gap:.29em;min-height:8.4cqw}
#view-nsp .sp-account .sp-main strong{font-size:1.48em;font-weight:800;letter-spacing:-.035em}
#view-nsp .sp-account .sp-main b{font-size:1.03em}
#view-nsp .sp-meter{height:.6em;background:var(--sp-line);border-radius:10px;position:relative;display:flex;margin:.21em .15em}
#view-nsp .sp-meter i{height:100%;background:var(--sp-ac);border-radius:7px}
#view-nsp .sp-meter i+i{border-radius:0;background:repeating-linear-gradient(-45deg,var(--sp-ac) 0 3px,transparent 3px 6px)}
#view-nsp .sp-meter em{position:absolute;inset-block:-2px;width:2px;background:var(--sp-fg)}
#view-nsp .sp-meter.unknown{background:repeating-linear-gradient(90deg,var(--sp-line) 0 8px,transparent 8px 12px)}
#view-nsp .sp-account.sp-intro{background:linear-gradient(110deg,var(--sp-hot),var(--sp-surface));border-color:color-mix(in srgb,var(--sp-ac) 45%,var(--sp-line))}
#view-nsp .sp-toolbar b{font-size:1.2em;margin-right:.5em}
#view-nsp .sp-toolbar>div:last-child{display:flex;gap:.7em}
#view-nsp .sp-position{display:flex;flex-direction:column}
#view-nsp .sp-place{padding:.76em var(--sp-pad)}
#view-nsp .sp-place h3{font-size:1.26em}
#view-nsp .sp-place h3 small{font-size:.76em;letter-spacing:.02em}
#view-nsp .sp-flag{font-size:.91em;padding:.28em .59em;border-radius:5px;background:#cbf2e2;color:#0c5444}
#view-nsp .sp-flag.lv-bad{background:#ffe1de;color:#882435}
#view-nsp .sp-flag.lv-warn{background:#ffedc4;color:#764511}
#view-nsp .sp-count{display:flex;align-items:center;justify-content:space-around;background:var(--sp-soft);padding:.55em .8em;border-block:1px solid var(--sp-line)}
#view-nsp .sp-count>div{display:grid;text-align:center;gap:.05em}
#view-nsp .sp-count b{font-size:1.45em;letter-spacing:-.045em}
#view-nsp .sp-count span{color:var(--sp-muted)}
#view-nsp .sp-count>div:last-child b{color:color-mix(in srgb,var(--ok,#61dfc6) 72%,var(--sp-fg))}
#view-nsp .sp-in{padding:.69em var(--sp-pad);display:grid;gap:.3em;font-size:.98em;min-height:5.35em;align-content:center}
#view-nsp .sp-caption{color:var(--sp-muted)}
#view-nsp .sp-change{background:var(--sp-hot);border-radius:5px;padding:.2em .45em}
#view-nsp .sp-scout{border-top:1px solid var(--sp-line);margin-top:auto;padding:.44em var(--sp-pad) .35em}
#view-nsp .sp-cand{display:grid;grid-template-columns:2.92em minmax(0,1fr) auto;align-items:center;gap:.63em;padding:.48em 0;border-top:1px solid var(--sp-line)}
#view-nsp .sp-grade{text-align:center;border-radius:6px;background:var(--sp-soft);padding:.27em 0;line-height:1.27}
#view-nsp .sp-grade b{font-size:1.13em}
#view-nsp :is(.sp-grade,.sp-who,.sp-grid,.sp-person,.sp-year) small{display:block}
#view-nsp .sp-who b{font-size:1.02em}
#view-nsp .sp-who .sp-quote{color:var(--sp-fg);font-variant-numeric:tabular-nums}
#view-nsp .sp-pins{padding:.5em}
#view-nsp .sp-summary{position:relative;margin-top:8px;z-index:1;gap:6px;border-radius:9px;background:#112036;color:#fff;border:1px solid #526277;box-shadow:0 -5px 16px #0002;font-variant-numeric:tabular-nums}
#view-nsp .sp-summary>div{padding:.7em var(--sp-pad);display:flex;align-items:center;justify-content:space-between;gap:.4em;flex-wrap:wrap}
#view-nsp .sp-summary>div+div{border-left:1px solid #526277}
#view-nsp .sp-summary .risk{background:#71243e}
#view-nsp .sp-summary small{color:#d5e2f4;font-size:.96em}
#view-nsp .sp-summary b{font-size:1.2em;color:#fff}
#view-nsp .sp-summary .risk b{color:#ffdc83}
#view-nsp .sp-tools{display:grid;gap:7px}
#view-nsp .sp-tools>div{display:grid;gap:8px}
#view-nsp .sp-tools .expand{width:100%;text-align:left;padding:.78em 1em}
#view-nsp .sp-title{padding:1em var(--sp-pad);border-bottom:1px solid var(--sp-line)}
#view-nsp :is(.sp-grid,.sp-year){padding:.67em var(--sp-pad);display:grid;align-items:center;gap:.56em;grid-template-columns:1.33fr .92fr .87fr .49fr .65fr 1.52fr 2.18fr;border-bottom:1px solid var(--sp-line)}
#view-nsp :is(.sp-grid,.sp-year).head{color:var(--sp-muted);background:var(--sp-soft);font-size:.97em}
#view-nsp :is(.sp-grid,.sp-person) .sp-btn{padding:.39em .68em}
#view-nsp .sp-edit{font-size:.96em;font-weight:600}
#view-nsp .sp-edit input{cursor:text;width:8.1em;max-width:100%;text-align:right;padding:.3em .48em}
#view-nsp .sp-edit input:invalid{outline:2px solid var(--bad)}
#view-nsp .sp-note{color:var(--sp-muted);padding:.81em var(--sp-pad)}
#view-nsp .sp-review{padding:var(--sp-pad);display:grid;gap:.6em;grid-template-columns:repeat(auto-fit,minmax(14em,1fr));align-items:center}
#view-nsp .sp-stack{display:grid;gap:10px}
#view-nsp .sp-stack .sp-review{display:flex;flex-direction:column;align-items:stretch;justify-content:center}
#view-nsp .sp-cal{grid-template-columns:1.8fr 1fr}
#view-nsp .sp-road{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;min-height:13em;gap:1.5em 0;padding:1.2em}
#view-nsp .sp-road>div{display:flex;flex-direction:column;align-items:center;gap:.37em;flex:1 0 7.35em}
#view-nsp .sp-road>div>b{font-size:1.22em}
#view-nsp .sp-road i{height:.18em;width:100%;margin:1em 0;background:var(--sp-line);position:relative}
#view-nsp .sp-road i:after{content:"";position:absolute;width:.83em;height:.83em;background:var(--sp-ac);border-radius:50%;left:50%;top:50%;transform:translate(-50%,-50%);box-shadow:0 0 0 .35em var(--sp-hot)}
#view-nsp .sp-year{grid-template-columns:1.13fr repeat(3,1fr)}
#view-nsp .sp-yeargroup>.sp-between{padding:.33em var(--sp-pad);background:var(--sp-soft)}
#view-nsp .sp-year:not(.head){padding-block:.45em}
#view-nsp .sp-yearcell{display:flex;align-items:center;gap:.7em;justify-content:space-between;text-align:left}
#view-nsp .sp-yearcell:disabled{cursor:default}
#view-nsp .sp-person{padding:.62em var(--sp-pad);background:var(--sp-surface);border:1px solid var(--sp-line);border-radius:8px}
@container nsp (max-width:1090px){
 #view-nsp .sp-root{--sp-pad:10px;--sp-size:12.5px}
 #view-nsp .sp-cand{gap:5px;grid-template-columns:2.65em minmax(0,1fr) auto}
 #view-nsp .sp-grid{grid-template-columns:1.3fr .9fr .88fr .5fr .57fr 1.32fr 1.97fr}
 #view-nsp .sp-grid .sp-btn{padding:.36em .45em}
}
@container nsp (max-width:880px){
 #view-nsp :is(.sp-cards,.sp-accounts,.sp-cal,.sp-roster){grid-template-columns:1fr}
 #view-nsp .sp-grid{grid-template-columns:repeat(3,1fr)}
 #view-nsp .sp-grid.head{display:none}
 #view-nsp .sp-grid .sp-actions{grid-column:1/-1}
 #view-nsp .sp-yearcell{flex-wrap:wrap}
 #view-nsp .sp-summary>div{padding:6px}
}
`;
    document.head.appendChild(c);
  }

  // home line / other modules: counts without drawing
  // one plan per data version + saved plan (home line and dkUrgent ask often)
  var MEMO = { k: '', L: null };
  function planM(d) {
    var raw = '', state = Y.state || {};
    try { raw = localStorage.getItem(key(d)) || ''; } catch (e) { }
    var k = [d.version, d.seasonComplete, d.gameDate, key(d), state.nspBoardRev, raw].join('|');
    if (MEMO.k !== k || MEMO.d !== d || MEMO.sc !== state.scM) {
      MEMO.L = plan(d); MEMO.k = k; MEMO.d = d; MEMO.sc = state.scM;
    }
    return MEMO.L;
  }
  function counts(d) { try { var L = planM(d); return { bad: L.SP.filter(function (s) { return s.lv === 'bad'; }).length, warn: L.SP.filter(function (s) { return s.lv === 'warn'; }).length, lab: L.P.tg.lab, seen: !!L.S.seen }; } catch (e) { return null; } }
  function dkRows(d) { try { var L = planM(d), rows = L.rows || []; return { rows: rows, worst: rows.slice().sort(function (a, b) { return a.score - b.score; })[0], nsp: 1 }; } catch (e) { return null; } }
  Y.nspRanks = nspRanks;
  Y.mods.nsp = { leaveScout(){ MEMO={k:'',L:null}; S0.d=null; }, scoutSlots:scoutSlots, needLine:needLine, summerSlots:summerSlots, openPlan:openPlan, finance:finance, recRows:recRows, autoIds: autoIds, edMove: edMove, edStart: edStart, ui: UI, labTactics: labTactics, paint: paint, html: function (d) { S0.d = d; css(); return html(d); }, counts: counts, dkRows: dkRows, plan: plan, spots: spots, formNeed: formNeed, laneHint: laneHint };
})();
