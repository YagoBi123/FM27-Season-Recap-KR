/* Yagobi v5.19 — 🧩 전술판: FM's team selection, rebuilt for the match.
   One board before kickoff and during the match (red card, injury): drag a player onto another to swap their
   places, drag a bench player onto the pitch (or a starter onto the bench) to sub, and see what the change does
   before it goes in: arrows on the pitch, the strength of each line before → after, positions a player is not
   used to, condition and 야고비 평점 live, and warnings that look at the opponent. 비서 suggests swaps and subs with
   the reasons; with a man sent off, one tap loads a 10-man plan. [FM에 적용] sends the same actions FM's own match
   screen sends (swap players → confirm) and FM's own tactical tweaks. Visible information only. */
(function(){
'use strict';
function fmtPos642(p){return window.YG.fm642 ? window.YG.fm642(p):p;}
var OFF = true;   // fm-ctl-off-v1 (jacob 12-14 "야고비에서 에펨 조종하는 기능들은 없애"): hidden, code kept so it can come back
  var Y = window.YG;if(!Y)return;
var esc = Y.esc,clean = Y.cleanName || function(s){return String(s || '').trim();};
function K(){return Y.mods.halftime && Y.mods.halftime._kit;}
function last(n){try{return Y.lastName(n);}catch(e){var p = String(n || '').trim().split(/\s+/);return p[p.length - 1]|| n;}}

  // ── positions ──
  var GROUP ={GK:0,SW:1,CB:1,LB:1,RB:1,LWB:2,RWB:2,CDM:2,DM:2,CM:3,LM:3,RM:3,CAM:4,LW:4,RW:4,ST:5,CF:5};
var LINE ={GK:'gk',SW:'def',CB:'def',LB:'def',RB:'def',LWB:'def',RWB:'def',CDM:'mid',DM:'mid',CM:'mid',LM:'mid',RM:'mid',CAM:'att',LW:'att',RW:'att',ST:'att',CF:'att'};
var LINE_KO ={gk:'골문',def:'수비',mid:'중원',att:'공격'};
var POS_KO ={GK:'골키퍼',SW:'리베로',CB:'센터백',LB:'왼쪽 풀백',RB:'오른쪽 풀백',LWB:'왼쪽 윙백',RWB:'오른쪽 윙백',CDM:'수비형 미드',DM:'수비형 미드',CM:'중앙 미드',LM:'왼쪽 미드',RM:'오른쪽 미드',CAM:'공격형 미드',LW:'왼쪽 윙',RW:'오른쪽 윙',ST:'스트라이커',CF:'스트라이커'};
function side(p){return /^L/.test(p)? -1:/^R/.test(p)? 1:0;}
  // FM's position text ("D (RC), DM", "AM (RL)", or a single code) → our codes.
  function natural(q,now){
var out ={},raw =[q && q.pos,q && q.bestPos].filter(Boolean).join(',');
raw.split(/,(?![^(]*\))/).forEach(function(tok){
tok = tok.trim(); if (!tok) return;
      var m = /^([A-Z/]+)\s*\(([RLC]+)\)$/.exec(tok);
      if (m) {
        m[1].split('/').forEach(function (b) {
          m[2].split('').forEach(function (s) {
            var c = ({ D: { C: 'CB', L: 'LB', R: 'RB' }, WB: { L: 'LWB', R: 'RWB', C: 'CDM' }, DM: { C: 'CDM', L: 'CDM', R: 'CDM' }, M: { C: 'CM', L: 'LM', R: 'RM' }, AM: { C: 'CAM', L: 'LW', R: 'RW' }, ST: { C: 'ST', L: 'ST', R: 'ST' } })[b];
            if (c && c[s]) out[c[s]] = 1;
          });
        });
        return;
      }
      if (GROUP[tok] != null) { out[tok] = 1; return; }
      if (tok === 'DM') { out.CDM = 1; return; }
      var n = ''; try { n = Y.posName(tok) || ''; } catch (e) { }
      if (GROUP[n] != null) out[n] = 1;
    });
    if (!Object.keys(out).length && now) out[now] = 1;
    return Object.keys(out);
  }
  // How well a man fits a slot: 3 = his position, 2.x same line, 1 next line, ≤0 a stretch, -9 GK ↔ outfield.
  function fit1(slot, nat) {
    if (!slot || !nat) return 1;
    if ((slot === 'GK') !== (nat === 'GK')) return -9;
    if (slot === nat || (slot === 'DM' && nat === 'CDM') || (slot === 'CF' && nat === 'ST')) return 3;
    var a = GROUP[slot], b = GROUP[nat]; if (a == null || b == null) return 1;
    var d = Math.abs(a - b), ss = side(slot) === side(nat);
    return d === 0 ? (ss ? 2.6 : 2.1) : d === 1 ? (ss ? 1.5 : 1.1) : d === 2 ? 0 : -2;
  }
  function fit(slot, man) { if (!man) return 0; var n = man.nat && man.nat.length ? man.nat : [man.pos]; return Math.max.apply(null, n.map(function (x) { return fit1(slot, x); })); }

  // ── the model: slots (geometry from FM's lineup) and the men in them, plus the bench ──
  var MORALE = { Superb: ['😁', '최고', 'mo5'], 'Very Good': ['😊', '아주 좋음', 'mo4'], Good: ['🙂', '좋음', 'mo4'], Okay: ['😐', '보통', 'mo3'], Poor: ['🙁', '나쁨', 'mo2'], 'Very Poor': ['😟', '아주 나쁨', 'mo1'], Abysmal: ['😫', '최악', 'mo1'] };
  function moIc(mo) { return Y.yic ? Y.yic(mo[2], mo[0], '사기 ' + mo[1]) : mo[0]; }   // yic-v1: 사기 화살표 그림
  function man(p, q) {
    q = q || {};
    var r = p.rating != null && !isNaN(p.rating) ? +p.rating : null;
    return { name: clean(p.name), id: p.id != null ? p.id : q.id, pos: p.pos || '', nat: natural(q, p.pos), cond: p.cond != null ? +p.cond : q.cond != null ? +q.cond : null, sharp: p.sharp != null ? +p.sharp : q.sharp != null ? +q.sharp : null,
      rating: r, season: q.rating != null && +q.rating > 0 && q.apps ? +q.rating : null, card: q.card != null ? +q.card : null, morale: q.morale || '', body: p.body || '', yellow: !!p.yellow, red: !!p.red, inj: !!p.inj || !!q.injured,
      goals: p.goals | 0, assists: p.assists | 0, sgoals: q.goals | 0, sassists: q.assists | 0, apps: q.apps | 0 };
  }
  function model(d) {
    var m = d && d.liveMatch && d.liveMatch.match, k = K(), live = !!(m && m.live && !m.done && k), sq = {};
    ((d && d.squad) || []).forEach(function (q) { sq[clean(q.name)] = q; });
    var M = { d: d, m: m, live: live, slots: [], bench: [], ghosts: [], left: null, stops: null, us: 0, ts: 0, them: [], min: 0, C: null, X: null };
    if (live) {
      var X = k.crCtx(d, m), C = X.C; M.C = C; M.X = X;
      var raw = {}; ((C.mh ? m.hMen : m.aMen) || []).forEach(function (x) { if (x && x.name) raw[clean(x.name)] = x; });
      M.slots = C.on.map(function (p, i) { var pos = p.pos || (p.slot && p.slot.pos) || 'CM', mn = man(p, sq[p.name]), r0 = raw[p.name] || {}; if (r0._cameOn) { mn.came = true; mn.cameFor = r0._for && r0._for.name ? clean(r0._for.name) : ''; var mt = r0.on != null ? r0.on : r0.x && r0.x.MatchTime; mn.cameAt = mt != null && !isNaN(mt) ? Math.round(+mt) : null; } return { i: i, pos: pos, geo: p.slot, man: mn }; });
      M.bench = (C.bench || []).map(function (b) { var x = man(b, sq[b.name]); x.goals = 0; x.assists = 0; return x; });
      M.ghosts = X.reds; M.left = X.left; M.stops = C.c && C.c.gStops != null ? C.c.gStops : null;
      M.us = C.us; M.ts = C.ts; M.them = C.them || []; M.min = k.minute(m);
      M.oppRed = X.oppRed; M.ourName = C.ourName; M.oppName = C.oppName; M.ourLogo = C.ourLogo; M.oppLogo = C.oppLogo; M.mh = C.mh;
    } else {
      var lu = ((d && d.lineup) || []).filter(function (x) { return x && x.name; }).slice(0, 11), inXI = {};
      M.slots = lu.map(function (x, i) { var n = clean(x.name); inXI[n] = 1; return { i: i, pos: x.pos || 'CM', geo: { raw: x.raw || x.pos, line: x.line, pos: x.pos }, man: man({ name: n, pos: x.pos }, sq[n]) }; });
      M.bench = ((d && d.squad) || []).filter(function (q) { return !inXI[clean(q.name)]; }).map(function (q) { return man({ name: q.name, pos: '' }, q); })
        .sort(function (a, b) { return (a.inj - b.inj) || ((b.card || 0) - (a.card || 0)); }).slice(0, 12);
      if (m && !m.done) { M.ourName = d.club; M.oppName = m.home === d.club ? m.away : m.home; }
      else if (d && d.next) { M.ourName = d.club; M.oppName = d.next.opponent || d.next.opp || ''; }
    }
    return M;
  }

  // ── FM's position grid: GK + 5 lanes in D/DM/M/AM + 3 striker lanes (the "+" boxes FM shows while dragging) ──
  var BANDS = [['ST', 13, ['LC', 'C', 'RC']], ['AM', 30], ['M', 46], ['DM', 61], ['D', 77], ['GK', 92, ['C']]];
  var LANES = ['L', 'LC', 'C', 'RC', 'R'], LANE_X = { L: 12, LC: 31, C: 50, RC: 69, R: 88 };
  var BAND_POS = { ST: { LC: 'ST', C: 'ST', RC: 'ST' }, AM: { L: 'LW', LC: 'CAM', C: 'CAM', RC: 'CAM', R: 'RW' }, M: { L: 'LM', LC: 'CM', C: 'CM', RC: 'CM', R: 'RM' }, DM: { L: 'LWB', LC: 'CDM', C: 'CDM', RC: 'CDM', R: 'RWB' }, D: { L: 'LB', LC: 'CB', C: 'CB', RC: 'CB', R: 'RB' }, GK: { C: 'GK' } };
  var BAND_KO = { ST: '공격수', AM: '공격형 미드', M: '미드필더', DM: '수비형 미드', D: '수비', GK: '골키퍼' };
  var CELLS = {}; BANDS.forEach(function (b) { (b[2] || LANES).forEach(function (l) { var id = b[0] + '-' + l; CELLS[id] = { id: id, band: b[0], lane: l, pos: BAND_POS[b[0]][l], L: LANE_X[l], T: b[1] }; }); });
  var POS_BAND = { GK: 'GK', SW: 'D', CB: 'D', LB: 'D', RB: 'D', LWB: 'DM', RWB: 'DM', CDM: 'DM', DM: 'DM', CM: 'M', LM: 'M', RM: 'M', CAM: 'AM', AM: 'AM', LW: 'AM', RW: 'AM', ST: 'ST', CF: 'ST' };
  var POS_LANE = { LB: 'L', LWB: 'L', LM: 'L', LW: 'L', RB: 'R', RWB: 'R', RM: 'R', RW: 'R', GK: 'C' };
  // Each starter's cell, from his position and where the layout puts him across the pitch; clashes slide to the nearest free lane.
  function baseCells(M) {
    if (M._cells) return M._cells;
    var k = K(), rows = M.slots.map(function (sl) { return { p: { slot: sl.geo, name: sl.man && sl.man.name }, pos: sl.pos, i: sl.i, g: false }; }).concat(M.ghosts.map(function (g, j) { return { p: { slot: g.slot, name: g.name }, pos: g.pos, i: 'g' + j, g: true }; }));
    if (k) k.layout(rows); else rows.forEach(function (r) { r.y = 50; });
    var used = {}, out = {};
    rows.sort(function (a, b) { return (POS_LANE[a.pos] ? 0 : 1) - (POS_LANE[b.pos] ? 0 : 1); }).forEach(function (r) {
      var band = POS_BAND[r.pos] || 'M', lanes = band === 'ST' ? ['LC', 'C', 'RC'] : band === 'GK' ? ['C'] : LANES;
      var want = POS_LANE[r.pos] || (r.y < 40 ? 'LC' : r.y > 60 ? 'RC' : 'C'); if (lanes.indexOf(want) < 0) want = r.y < 45 ? lanes[0] : r.y > 55 ? lanes[lanes.length - 1] : 'C';
      var w = lanes.indexOf(want), order = lanes.map(function (l, j) { return [l, Math.abs(j - w) + (j > w ? (r.y > 50 ? -0.1 : 0.1) : 0)]; }).sort(function (a, b) { return a[1] - b[1]; });
      var pick = null; order.some(function (o) { var id = band + '-' + o[0]; if (!used[id]) { pick = id; return true; } return false; });
      if (!pick) pick = band + '-' + want; used[pick] = 1; out[r.i] = pick;
    });
    M._cells = out; return out;
  }

  // ── the plan: ordered actions (swap two starters / a sub) + FM tweaks ──
  var B = { open: false, ops: [], tw: {}, sel: null, msg: '', busy: false, sort: 'slot', paused: false, key: null, note: '' };
  function apply(M) {
    var bc = baseCells(M), s = M.slots.map(function (x) { return { i: x.i, pos: x.pos, geo: x.geo, man: x.man, orig: x.man, sub: false, cell: bc[x.i], cell0: bc[x.i] }; }), bench = M.bench.slice(), subs = 0;
    B.ops.forEach(function (o) {
      if (o.t === 'move') { var mv = at(s, o.n), c = CELLS[o.to]; if (mv && c) { mv.cell = o.to; mv.pos = c.pos; mv.moved = mv.cell !== mv.cell0; } }
      else if (o.t === 'swap') { var a = at(s, o.a), b = at(s, o.b); if (a && b) { var t = a.man; a.man = b.man; b.man = t; } }
      else { var x = at(s, o.out), bi = idx(bench, o.in); if (x && bi >= 0) { x.man = bench[bi]; x.sub = true; x.off = o.out; bench.splice(bi, 1); subs++; } }
    });
    return { slots: s, bench: bench, subs: subs, ghostCells: M.ghosts.map(function (g, j) { return bc['g' + j]; }) };
  }
  function at(s, n) { for (var i = 0; i < s.length; i++) if (s[i].man && s[i].man.name === n) return s[i]; return null; }
  function idx(a, n) { for (var i = 0; i < a.length; i++) if (a[i].name === n) return i; return -1; }

  // A slot's value for the man in it: his fit, condition and form, 0–100 (visible numbers only).
  function val(sl, mn, live) {
    if (!mn) return 0;
    var f = fit(sl.pos, mn), v = 58 + Math.max(-4, f) * 9;
    if (mn.cond != null) v += (mn.cond - 88) * 0.55;
    if (live && mn.rating != null) v += (mn.rating - 6.7) * 9; else if (mn.season != null) v += (mn.season - 6.8) * 7; else if (mn.card != null) v += (mn.card - 65) * 0.35;
    if (mn.inj) v -= 25;
    return Math.max(0, Math.min(100, v));
  }
  function lines(slots, live) {
    var r = {}, n = {}; slots.forEach(function (sl) { var l = LINE[sl.pos] || 'mid'; r[l] = (r[l] || 0) + val(sl, sl.man, live); n[l] = (n[l] || 0) + 1; });
    var o = {}; Object.keys(r).forEach(function (l) { o[l] = r[l] / n[l]; }); return o;
  }

  // ── 비서: warnings and suggestions ──
  function warns(M, A) {
    var w = [];
    if (M.ghosts.length) w.push(['d', '🟥 ' + M.ghosts.length + '명 퇴장 · 10명으로 뛰고 있어요']);
    if (A.slots.some(function (x) { return x.moved; })) {
      var nb = {}; A.slots.forEach(function (x) { var c = CELLS[x.cell]; if (c) nb[c.band] = (nb[c.band] || 0) + 1; });
      var back = (nb.D || 0) + A.slots.filter(function (x) { return x.cell === 'DM-L' || x.cell === 'DM-R'; }).length;
      var laneHas = function (L) { return A.slots.some(function (x) { var c = CELLS[x.cell]; return c && c.lane === L && c.band !== 'GK'; }); };
      if (back < 3) w.push(['d', '📐 수비 라인이 ' + back + '명뿐이에요']);
      if (!laneHas('L') || !laneHas('R')) w.push(['w', '📐 ' + (!laneHas('L') ? '왼쪽' : '오른쪽') + ' 측면에 아무도 없어요 · 비대칭이면 괜찮아요']);
      if (!(nb.ST || 0) && !(nb.AM || 0)) w.push(['w', '📐 앞선에 아무도 없어요']);
    }
    A.slots.forEach(function (sl) {
      var mn = sl.man; if (!mn) return; var f = fit(sl.pos, mn);
      if (f <= -9) w.push(['d', '🧤 ' + last(mn.name) + ' · ' + sl.pos + ' 자리는 안 돼요 (골키퍼/필드 바뀜)']);
      else if (f < 1.2) w.push(['d', '⚠️ ' + last(mn.name) + ' · ' + sl.pos + ' 낯선 자리 (주 포지션 ' + (mn.nat || []).join('/') + ')']);
      else if (f < 2) w.push(['w', '↔️ ' + last(mn.name) + ' · ' + sl.pos + ' 조금 어색해요']);
      if (mn.inj) w.push(['d', '✚ ' + last(mn.name) + ' 부상']);
      if (mn.cond != null && mn.cond < 70) w.push([mn.cond < 62 ? 'd' : 'w', '🔋 ' + last(mn.name) + ' 체력 ' + mn.cond + '%']);
      if (M.live && mn.yellow && LINE[sl.pos] === 'def') w.push(['w', '🟨 ' + last(mn.name) + ' 경고 1장 · 수비라 한 번 더 걸리면 퇴장']);
    });
    if (M.live) {
      var top = M.them.filter(function (p) { return p && p.rating != null && !p.red; }).sort(function (a, b) { return b.rating - a.rating; })[0];
      if (top && top.rating >= 7.3) {
        var tp = ''; try { tp = Y.mcBitPos(top) || ''; } catch (e) { }
        var mine = null; if (tp && side(tp)) { var want = side(tp) < 0 ? /^(RB|RWB)$/ : /^(LB|LWB)$/; mine = A.slots.filter(function (sl) { return want.test(sl.pos); })[0]; }
        w.push(['o', '👀 상대 ' + last(top.name) + (tp ? ' (' + tp + ')' : '') + ' 평점 ' + (+top.rating).toFixed(1) + (mine && mine.man ? ' · 맞붙는 ' + last(mine.man.name) + (mine.man.cond != null ? ' 체력 ' + mine.man.cond + '%' : '') : ' · 조심')]);
      }
      var tGoal = M.them.filter(function (p) { return p && p.goals; }).sort(function (a, b) { return b.goals - a.goals; })[0];
      if (tGoal && tGoal.goals >= 1 && (!top || tGoal.name !== top.name)) w.push(['o', '⚽ 상대 ' + last(tGoal.name) + ' 오늘 ' + tGoal.goals + '골']);
      if (M.oppRed) w.push(['g', '🟥 상대 ' + M.oppRed + '명 퇴장 · 공격 숫자를 늘려도 돼요']);
      if (M.left === 0) w.push(['w', '⛔ 교체를 다 썼어요 · 자리 바꾸기만 돼요']);
    }
    return w;
  }
  function recs(M, A) {
    var out = [], have = {}; B.ops.forEach(function (o) { have[o.t === 'swap' ? 's:' + [o.a, o.b].sort().join('|') : 'u:' + o.out] = 1; });
    // swaps that put two men nearer their own positions
    for (var i = 0; i < A.slots.length; i++) for (var j = i + 1; j < A.slots.length; j++) {
      var a = A.slots[i], b = A.slots[j]; if (!a.man || !b.man) continue;
      var g = fit(a.pos, b.man) + fit(b.pos, a.man) - fit(a.pos, a.man) - fit(b.pos, b.man);
      if (g >= 1.4 && !have['s:' + [a.man.name, b.man.name].sort().join('|')]) out.push({ g: g + 1, op: { t: 'swap', a: a.man.name, b: b.man.name }, h: '🔀 ' + esc(last(a.man.name)) + ' ↔ ' + esc(last(b.man.name)), why: [['', '둘 다 익숙한 자리로'], ['', a.pos + ' ↔ ' + b.pos]] });
    }
    // subs: 야고비 Quick Sub's own picks while live, else bench men who would clearly do better
    var room = M.left == null ? 5 : M.left - A.subs;
    if (room > 0) {
      var picks = [];
      if (M.live) { try { picks = (Y.mods.subs._suggest(M.d, M.m, M.mh) || []).map(function (r) { return { out: r.out.name, in: r.in.name, why: r.why }; }); } catch (e) { picks = []; } }
      else A.slots.forEach(function (sl) {
        if (!sl.man) return; var now = val(sl, sl.man, false), best = null;
        A.bench.forEach(function (b) { if (b.inj) return; var v = val(sl, b, false); if (v > now + 9 && (!best || v > best.v)) best = { b: b, v: v }; });
        if (best) picks.push({ out: sl.man.name, in: best.b.name, why: [['', sl.pos + ' 적합도 +' + Math.round(best.v - now)]].concat(sl.man.cond != null && sl.man.cond <= 72 ? [['w', '체력 ' + sl.man.cond + '%']] : []) });
      });
      picks.forEach(function (p) { if (!have['u:' + p.out] && at(A.slots, p.out) && idx(A.bench, p.in) >= 0) out.push({ g: 3, op: { t: 'sub', out: p.out, in: p.in }, h: '🔁 ' + esc(last(p.out)) + ' → ' + esc(last(p.in)), why: p.why || [] }); });
    }
    return out.sort(function (a, b) { return b.g - a.g; }).slice(0, 4);
  }
  function coach(M, A, W, d0, d1) {
    var bad = W.filter(function (w) { return w[0] === 'd'; }).length, nm = M.ghosts[0] ? last(M.ghosts[0].name) : '';
    if (M.ghosts.length && !B.ops.length) return nm + ' 없이 10명이에요. 빈 자리부터 메워요, 추천 대형 한 번에 넣어 둘까요? 🙏';
    if (B.ops.length) {
      var ch = ['def', 'mid', 'att'].map(function (l) { var x = Math.round((d1[l] || 0) - (d0[l] || 0)); return x ? LINE_KO[l] + ' ' + (x > 0 ? '+' : '') + x : ''; }).filter(Boolean);
      return (ch.length ? '바꾼 대로면 ' + ch.join(', ') + '예요.' : '전력은 거의 그대로예요.') + (bad ? ' 그런데 빨간 경고가 ' + bad + '개 있어요, 확인해 줘요!' : ' 좋아 보여요 ✨');
    }
    if (!M.live) return bad ? '선발에 걸리는 게 ' + bad + '개 있어요. 아래 경고부터 봐 줘요 👀' : '선발 좋아 보여요! 체력이랑 자리만 한 번 더 확인해요 🙂';
    var mn = M.min || 0;
    if (M.us < M.ts) return mn >= 70 ? '시간이 없어요! 공격 숫자 늘리는 쪽으로 가 봐요 🔥' : '아직 따라갈 수 있어요. 지친 선수부터 바꿔요 💪';
    if (M.us > M.ts) return mn >= 75 ? '거의 다 왔어요. 지친 수비부터 바꾸고 잠가요 🔒' : '좋아요! 흐름 지키면서 체력만 챙겨요 🙂';
    return bad ? '걸리는 게 ' + bad + '개 있어요. 먼저 정리하고 가요!' : '팽팽해요. 한 수만 바꿔도 흐름이 올 수 있어요 ✨';
  }

  // ── drawing ──
  // How the men look on the pitch: 'fot' (face circle, FotMob-like), 'card' (FM-like card), 'basic' (dot + name). Remembered.
  var VIEWS = [['fot', '⚪ FotMob형'], ['card', '🃏 카드형'], ['basic', '• 기본']];
  function view() { try { var v = localStorage.getItem('yagobi.board.view'); return v === 'card' || v === 'basic' ? v : 'fot'; } catch (e) { return 'fot'; } }
  function rc(r) { return r == null ? '' : r >= 7.5 ? 'gg' : r >= 7 ? 'g' : r >= 6.5 ? 'o' : 'r'; }
  function cc(v) { return v == null ? '#3a465a' : v >= 85 ? '#3ccf7a' : v >= 72 ? '#f0b04a' : '#ff6b6b'; }
  function face(mn, cls) { var h = ''; try { h = Y.faceHtml(mn.id, mn.name, 'face'); } catch (e) { h = ''; } var c = mn.cond != null ? mn.cond : 100; return '<span class="bd-f ' + (cls || '') + '" style="--c:' + cc(mn.cond) + ';--p:' + c + '%">' + h + '</span>'; }
  function stars(v) { if (v == null) return ''; var s = Math.max(0.5, Math.min(5, Math.round(v / 10) / 2)), h = ''; for (var i = 1; i <= 5; i++) h += '<i class="' + (s >= i ? 'on' : s >= i - 0.5 ? 'half' : '') + '">★</i>'; return '<span class="bd-stars" title="능력 ' + v + '">' + h + '</span>'; }
  function badges(mn, live) {
    var k = K(), ball = k ? k.ICO_BALL : (Y.icoBall || '⚽'), boot = k ? k.ICO_BOOT : (Y.icoBoot || '👟'), g = '', a = '';
    for (var i = 0; i < Math.min(mn.goals || 0, 3); i++) g += ball; for (i = 0; i < Math.min(mn.assists || 0, 3); i++) a += boot;
    var r = live ? mn.rating : mn.season;
    return (r != null ? '<i class="bd-r ' + rc(r) + '">' + r.toFixed(1) + '</i>' : '') + (mn.red ? '<em class="bd-cd r"></em>' : mn.yellow ? '<em class="bd-cd y"></em>' : '') + (g ? '<b class="bd-g">' + g + '</b>' : '') + (a ? '<b class="bd-a">' + a + '</b>' : '') + (mn.inj ? '<b class="bd-j">✚</b>' : '') + (mn.came ? '<b class="bd-cm" title="' + (mn.cameAt != null ? mn.cameAt + '분에 ' : '') + '교체로 들어옴' + (mn.cameFor ? ' · ' + esc(last(mn.cameFor)) + ' 대신' : '') + '">↑' + (mn.cameAt != null ? mn.cameAt + "'" : '') + '</b>' : '');
  }
  // today's goals and assists inline (FotMob-style own icons, overlapping when 2+)
  function gaIcons(mn) {
    var k = K(), ball = k ? k.ICO_BALL : (Y.icoBall || '⚽'), boot = k ? k.ICO_BOOT : (Y.icoBoot || '👟'), g = '', a = '', i;
    for (i = 0; i < Math.min(mn.goals || 0, 4); i++) g += ball; for (i = 0; i < Math.min(mn.assists || 0, 4); i++) a += boot;
    return g || a ? '<span class="bd-ga" title="오늘 ' + (mn.goals || 0) + '골 ' + (mn.assists || 0) + '도움">' + (g ? '<b>' + g + '</b>' : '') + (a ? '<b>' + a + '</b>' : '') + '</span>' : '';
  }
  // "4-2-3-1" from the cells in use (DM and M merge into one number unless both are used)
  function shapeOf(ids) {
    var n = { D: 0, DM: 0, M: 0, AM: 0, ST: 0 }; ids.forEach(function (id) { var c = CELLS[id]; if (c && c.band !== 'GK') n[c.band]++; });
    var one = Y.shapeName && Y.shapeName(ids.map(function (id) { return CELLS[id] ? CELLS[id].pos : ''; })); if (one) return one;   // shape-one-v1
    return ['D', 'DM', 'M', 'AM', 'ST'].map(function (b) { return n[b]; }).filter(function (x) { return x; }).join('-');
  }
  function pitch(M, A) {
    var k = K(), rows = A.slots.map(function (sl) { return { p: { slot: sl.geo, name: sl.man && sl.man.name }, pos: sl.pos, sl: sl }; }).concat(M.ghosts.map(function (g) { return { p: { slot: g.slot, name: g.name }, pos: g.pos, ghost: g }; }));
    var gi = 0; rows.forEach(function (r) { var c = CELLS[r.sl ? r.sl.cell : (A.ghostCells || [])[gi++]] || CELLS['M-C']; r.L = c.L; r.T = c.T; r.cell = c.id; });
    var where = {}; rows.forEach(function (r) { if (r.sl) where[r.sl.i] = r; });
    var html = '', arrows = '';
    rows.forEach(function (r) {
      var st = 'left:' + r.L.toFixed(1) + '%;top:' + r.T.toFixed(1) + '%';
      if (r.ghost) { html += '<div class="bd-pk ghost" style="' + st + '"><span class="bd-gh">' + esc(fmtPos642(r.pos)) + '</span><span class="bd-nm">🟥 빈 자리</span><s>' + esc(last(r.ghost.name)) + '</s></div>'; return; }
      var sl = r.sl, mn = sl.man; if (!mn) return;
      var f = fit(sl.pos, mn), moved = sl.orig && mn.name !== sl.orig.name, sel = B.sel === mn.name;
      if (sl.moved) { var c0 = CELLS[sl.cell0]; if (c0) arrows += '<path class="mvp" d="M' + c0.L + ' ' + c0.T + ' L' + r.L + ' ' + r.T + '"/>'; }
      if (moved && !sl.sub) { var from = null; A.slots.forEach(function (o) { if (o.orig && o.orig.name === mn.name) from = where[o.i]; }); if (from) { var mx = (from.L + r.L) / 2 - (r.T - from.T) * 0.12, my = (from.T + r.T) / 2 + (r.L - from.L) * 0.12; arrows += '<path d="M' + from.L.toFixed(1) + ' ' + from.T.toFixed(1) + ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + r.L.toFixed(1) + ' ' + r.T.toFixed(1) + '"/>'; } }
      var pc = f < 1.2 ? ' bad' : f < 2 ? ' meh' : '', V = view(), rt = M.live ? mn.rating : mn.season;
      html += '<div class="bd-pk' + (sl.sub ? ' sub' : moved || sl.moved ? ' mv' : '') + (sel ? ' sel' : '') + pc + '" style="' + st + '" data-bd="p" data-bd-n="' + esc(mn.name) + '" data-bd-pos="' + esc(sl.pos) + '">';
      if (V === 'card') // FM-like card: photo, name, position, rating, condition bar, stars
        html += '<div class="bd-cd2"><i class="bd-cp ' + (LINE[sl.pos] || '') + pc + '">' + esc(fmtPos642(sl.pos)) + '</i>' + face(mn, 'sm') + '<span class="bd-ci"><b>' + esc(last(mn.name)) + '</b>' + (sl.sub ? '<s>↓ ' + esc(last(sl.off)) + '</s>' : gaIcons(mn) || stars(mn.card)) + '</span>'
          + (rt != null ? '<i class="bd-r ' + rc(rt) + '">' + rt.toFixed(1) + '</i>' : '') + (mn.red ? '<em class="bd-cd r"></em>' : mn.yellow ? '<em class="bd-cd y"></em>' : '') + (mn.inj ? '<b class="bd-j">✚</b>' : '') + (sl.sub ? '<b class="bd-in">↑</b>' : '')
          + '<span class="bd-cb"><em style="width:' + (mn.cond != null ? mn.cond : 0) + '%;background:' + cc(mn.cond) + '"></em></span></div>';
      else if (V === 'basic') // plain: a shirt dot in the line colour + the name
        html += '<span class="bd-dot ' + (LINE[sl.pos] || '') + pc + '">' + esc(fmtPos642(sl.pos)) + (sl.sub ? '<b class="bd-in">↑</b>' : '') + (mn.red ? '<em class="bd-cd r"></em>' : mn.yellow ? '<em class="bd-cd y"></em>' : '') + '</span><span class="bd-nm">' + esc(last(mn.name)) + gaIcons(mn) + '</span>' + (sl.sub ? '<s>↓ ' + esc(last(sl.off)) + '</s>' : '');
      else // FotMob-like: face circle with condition ring, rating badge, icons, name below
        html += '<div class="bd-fw">' + face(mn) + badges(mn, M.live) + (sl.sub ? '<b class="bd-in">↑</b>' : '') + '</div>'
          + '<span class="bd-nm">' + esc(last(mn.name)) + '</span><span class="bd-ps' + pc + '">' + esc(fmtPos642(sl.pos)) + (f < 2 ? ' ⚠' : '') + '</span>'
          + (sl.sub ? '<s>↓ ' + esc(last(sl.off)) + '</s>' : '');
      html += '</div>';
    });
    var taken = {}; rows.forEach(function (r) { taken[r.cell] = 1; });
    var cells = Object.keys(CELLS).filter(function (id) { return !taken[id]; }).map(function (id) { var c = CELLS[id]; return '<div class="bd-cell b-' + c.band + '" data-bd-cell="' + id + '" style="left:' + c.L + '%;top:' + c.T + '%"><b>+</b><small>' + c.pos + '</small></div>'; }).join('');
    var shape = shapeOf(rows.map(function (r) { return r.cell; }));
    return '<div class="bd-pitch v-' + view() + '" data-bd-zone="pitch"><i class="bd-half"></i><i class="bd-circ"></i><i class="bd-box1"></i><i class="bd-box2"></i><i class="bd-six1"></i><i class="bd-six2"></i><span class="bd-dir">▲ 공격 방향</span>'
      + '<svg class="bd-arr" viewBox="0 0 100 100" preserveAspectRatio="none">' + arrows + '</svg>' + cells + html + '<span class="bd-shape">' + esc(shape) + (M.ghosts.length ? ' · 10명' : '') + '</span></div>';
  }
  function bench(M, A) {
    var room = M.left == null ? null : M.left - A.subs;
    return '<div class="bd-bench" data-bd-zone="bench"><div class="bd-bh"><b>🪑 ' + (M.live ? '후보' : '선발 밖') + '</b><small>' + (M.live ? (room == null ? '' : '남은 교체 <em>' + Math.max(0, room) + '</em>' + (M.stops != null ? ' · 교체 기회 ' + M.stops : '')) + ' · 경기장으로 끌어 놓으면 교체' : '끌어 놓으면 선발로 바꿔 넣어요') + '</small></div><div class="bd-bl">'
      + A.bench.map(function (b, i) {
        var best = A.slots.map(function (sl) { return sl.pos; }).filter(function (p, j, a) { return a.indexOf(p) === j; }).map(function (p) { return [p, fit(p, b)]; }).sort(function (x, y) { return y[1] - x[1]; })[0];
        return '<div class="bd-bc' + (B.sel === b.name ? ' sel' : '') + (b.inj ? ' inj' : '') + '" data-bd="b" data-bd-n="' + esc(b.name) + '"><i class="bd-sn">S' + (i + 1) + '</i>' + face(b, 'sm') + '<span><b>' + esc(last(b.name)) + '</b><small>' + esc((b.nat || []).slice(0, 2).join('/') || b.pos || '') + (b.cond != null ? ' · <em style="color:' + cc(b.cond) + '">' + b.cond + '%</em>' : '') + (b.inj ? ' · ✚' : '') + '</small></span>' + (b.season != null ? '<i class="bd-r ' + rc(b.season) + '">' + b.season.toFixed(1) + '</i>' : stars(b.card)) + '</div>';
      }).join('') + '</div></div>';
  }
  function table(M, A) {
    var rows = A.slots.map(function (sl) { return { mn: sl.man, slot: sl.pos, k: 'p', o: sl.i }; }).concat(A.bench.map(function (b, i) { return { mn: b, slot: 'S' + (i + 1), k: 'b', o: 100 + i }; })).filter(function (r) { return r.mn; });
    var key = B.sort, num = function (r) { var mn = r.mn; return key === 'cond' ? mn.cond : key === 'sharp' ? mn.sharp : key === 'now' ? mn.rating : key === 'season' ? mn.season : key === 'card' ? mn.card : key === 'ga' ? mn.sgoals + mn.sassists : null; };
    if (key !== 'slot') rows.sort(function (a, b) { var x = num(a), y = num(b); return (y == null ? -99 : y) - (x == null ? -99 : x); });
    var th = function (k, t) { return '<th data-bd-sort="' + k + '"' + (B.sort === k ? ' class="on"' : '') + '>' + t + '</th>'; };
    return '<table class="bd-t"><thead><tr>' + th('slot', '자리') + '<th>선수</th>' + th('card', '능력') + th('cond', '컨디션') + th('sharp', '감각') + (M.live ? th('now', '지금') : '') + th('season', '시즌') + '<th>사기</th>' + (M.live ? '<th>오늘</th>' : '') + th('ga', '시즌 골·도움') + '</tr></thead><tbody>'
      + rows.map(function (r) {
        var mn = r.mn, mo = MORALE[mn.morale] || null, f = r.k === 'p' ? fit(r.slot, mn) : 3;
        return '<tr class="' + (r.k === 'b' ? 'bn' : '') + (B.sel === mn.name ? ' sel' : '') + '" data-bd="' + r.k + '" data-bd-n="' + esc(mn.name) + '"><td><i class="bd-tp ' + (r.k === 'b' ? 'b' : LINE[r.slot] || '') + (f < 2 ? ' meh' : '') + '">' + esc(r.slot) + '</i></td>'
          + '<td class="nm"><div>' + face(mn, 'xs') + '<span><b>' + esc(mn.name) + (mn.came ? ' <i class="bd-cmt">↑' + (mn.cameAt != null ? mn.cameAt + "'" : '') + '</i>' : '') + '</b><small>' + esc((mn.nat || []).join(', ')) + '</small></span></div></td>'
          + '<td>' + stars(mn.card) + '</td>'
          + '<td>' + (mn.cond != null ? '<span class="bd-bar"><em style="width:' + mn.cond + '%;background:' + cc(mn.cond) + '"></em></span><small>' + mn.cond + '%</small>' : '<small class="dim">—</small>') + '</td>'
          + '<td>' + (mn.sharp != null ? '<small>' + mn.sharp + '%</small>' : '<small class="dim">—</small>') + '</td>'
          + (M.live ? '<td>' + (mn.rating != null ? '<i class="bd-r ' + rc(mn.rating) + '">' + mn.rating.toFixed(1) + '</i>' : '<small class="dim">—</small>') + '</td>' : '')
          + '<td>' + (mn.season != null ? '<b class="bd-sr ' + rc(mn.season) + '">' + mn.season.toFixed(2) + '</b>' : '<small class="dim">—</small>') + '</td>'
          + '<td title="' + esc(mo ? mo[1] : mn.morale) + '">' + (mo ? moIc(mo) : '·') + '</td>'
          + (M.live ? '<td>' + (gaIcons(mn) || '<small class="dim">—</small>') + '</td>' : '') + '<td><small>' + mn.sgoals + ' · ' + mn.sassists + '</small></td></tr>';
      }).join('') + '</tbody></table>';
  }

  // ── 아래 패널: what fills the space under the squad table (3 kinds, remembered) ──
  var UNDERS = [['opp', '🆚 상대 분석'], ['flow', '📈 경기 흐름'], ['risk', '🔋 체력·카드 위험']];
  function under() { try { var v = localStorage.getItem('yagobi.board.under'); return v === 'flow' || v === 'risk' ? v : 'opp'; } catch (e) { return 'opp'; } }
  var OPP_T = ['GK', 'RB', 'CB', 'CB', 'LB', 'CDM', 'CM', 'RW', 'CAM', 'LW', 'ST'];
  function oppMen(M) {
    var guess = false, them = (M.them || []).filter(function (p) { return p && p.name; });
    var on = them.filter(function (p) { return !(p.off != null && !isNaN(p.off)) && !p.red && !p.gone; }).slice(0, 11);   // rb-v1: gone = off FM's on-pitch list
    var men = on.map(function (p, i) { var ps = ''; try { ps = Y.mcBitPos(p) || ''; } catch (e) { } if (!ps) { ps = OPP_T[i] || 'CM'; guess = true; } return { name: clean(p.name), pos: ps, rating: p.rating != null ? +p.rating : null, cond: p.cond != null ? +p.cond : null, yellow: !!p.yellow, goals: p.goals | 0, assists: p.assists | 0, shots: p.shots | 0, km: p.km }; });
    return { men: men, guess: guess, red: them.filter(function (p) { return p.red; }).length, used: Math.max(0, them.length - 11) };
  }
  // the little scoreboard that says which side is which (us blue on the left, them red on the right)
  function vsHead(M, sub) {
    return '<div class="bd-vs"><span class="us">' + lg(M.ourLogo) + '<b>' + esc(M.ourName || '우리') + '</b></span><strong>' + (M.live ? M.us + ' : ' + M.ts : 'vs') + '</strong><span class="th"><b>' + esc(M.oppName || '상대') + '</b>' + lg(M.oppLogo) + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>';
  }
  function oppPitch(O) {
    var k = K(), rows = O.men.map(function (p) { return { p: { slot: null, name: p.name }, pos: p.pos, o: p }; });
    if (k) k.layout(rows); else rows.forEach(function (r, i) { r.x = 10 + i * 8; r.y = 50; });
    var top = O.men.filter(function (p) { return p.rating != null; }).sort(function (a, b) { return b.rating - a.rating; })[0];
    var dep = {}; rows.forEach(function (r) { if (r.x > 10) dep[r.x] = (dep[r.x] || 0) + 1; });
    var shape = Object.keys(dep).map(Number).sort(function (a, b) { return a - b; }).map(function (x) { return dep[x]; }).join('-');
    var h = rows.map(function (r) {
      var o = r.o, L = 100 - r.y, T = 6 + r.x * 0.86, hot = top && o.name === top.name && o.rating >= 7;
      return '<div class="bd-op2' + (hot ? ' hot' : '') + '" style="left:' + L.toFixed(1) + '%;top:' + T.toFixed(1) + '%"><i class="d">' + esc(fmtPos642(o.pos)) + (o.yellow ? '<em class="bd-cd y"></em>' : '') + (o.rating != null ? '<b class="bd-r ' + rc(o.rating) + '">' + o.rating.toFixed(1) + '</b>' : '') + '</i><span>' + esc(last(o.name)) + gaIcons(o) + '</span></div>';
    }).join('');
    return '<div class="bd-opp"><i class="bd-half"></i><i class="bd-circ"></i><i class="bd-box1"></i><i class="bd-box2"></i><span class="bd-dir">▼ 상대 공격</span><span class="bd-oshape">' + esc(shape) + (O.guess ? ' 추정' : '') + '</span>' + h + '</div>';
  }
  // Duels by area: our full-back vs their winger on that side, our centre-backs vs their striker, midfield, our attack vs their centre-backs.
  function duels(A, O) {
    var ours = function (re) { return A.slots.filter(function (s) { return s.man && re.test(s.pos); }).map(function (s) { return s.man; }); };
    var theirs = function (re) { return O.men.filter(function (p) { return re.test(p.pos); }); };
    var D = [['⬅ 왼쪽', ours(/^(LB|LWB)$/), theirs(/^(RW|RM|RWB)$/)], ['🛡 중앙', ours(/^(CB|SW)$/), theirs(/^(ST|CF)$/)], ['⚙ 중원', ours(/^(CDM|DM|CM)$/), theirs(/^(CAM|CM|CDM|DM)$/)], ['➡ 오른쪽', ours(/^(RB|RWB)$/), theirs(/^(LW|LM|LWB)$/)], ['⚔ 공격', ours(/^(ST|CF|CAM)$/), theirs(/^(CB|SW)$/)]];
    var av = function (a, f) { var v = a.map(f).filter(function (x) { return x != null; }); return v.length ? v.reduce(function (x, y) { return x + y; }, 0) / v.length : null; };
    return D.filter(function (d) { return d[1].length && d[2].length; }).map(function (d) {
      var ur = av(d[1], function (p) { return p.rating; }), tr = av(d[2], function (p) { return p.rating; }), uc = av(d[1], function (p) { return p.cond; }), tc = av(d[2], function (p) { return p.cond; });
      var edge = (ur || 6.7) - (tr || 6.7) + ((uc || 85) - (tc || 85)) / 40, v = edge > 0.25 ? ['g', '우세'] : edge < -0.25 ? ['d', '열세'] : ['', '팽팽'], pct = Math.max(12, Math.min(88, 50 + edge * 40));
      var side = function (a, us) { return a.map(function (p) { return '<span class="bd-du">' + (us ? face(p, 'xs') : '') + '<b>' + esc(last(p.name)) + '</b>' + (p.rating != null ? '<i class="bd-r ' + rc(p.rating) + '">' + p.rating.toFixed(1) + '</i>' : '') + (p.yellow ? '<em class="bd-cdi y"></em>' : '') + '</span>'; }).join(''); };
      return '<div class="bd-duel ' + v[0] + '"><em>' + d[0] + '</em><div class="l">' + side(d[1], true) + '</div><div class="bd-dm"><span><i style="width:' + pct.toFixed(0) + '%"></i></span><strong class="' + v[0] + '">' + v[1] + '</strong></div><div class="r">' + side(d[2], false) + '</div></div>';
    }).join('');
  }
  function underOpp(M, A) {
    if (!M.live) return '<p class="bd-empty">경기가 시작되면 상대 라인업과 맞대결이 여기에 떠요.</p>';
    var O = oppMen(M), dz = duels(A, O), top = O.men.filter(function (p) { return p.rating != null; }).sort(function (a, b) { return b.rating - a.rating; }).slice(0, 3);
    var ycards = O.men.filter(function (p) { return p.yellow; }).length, tired = O.men.filter(function (p) { return p.cond != null && p.cond < 75; }).sort(function (a, b) { return a.cond - b.cond; }).slice(0, 3);
    var facts = '<div class="bd-ofacts"><span><b>' + (O.used) + '</b>교체 사용</span><span><b>' + ycards + '</b>경고</span><span><b>' + (O.red || 0) + '</b>퇴장</span><span><b>' + (tired.length ? tired[0].cond + '%' : '—') + '</b>가장 지친 선수</span></div>';
    return vsHead(M, '상대 라인업 · 맞대결') + '<div class="bd-u-opp">' + oppPitch(O) + '<div class="bd-u-r"><h5>⚔️ 자리별 맞대결 <small>평점 + 체력 · 막대가 길수록 우리가 유리</small></h5><div class="bd-duels">' + (dz || '<p class="bd-empty">상대 위치를 아직 못 읽었어요</p>') + '</div>'
      + '<div class="bd-o2"><div><h5>👀 상대 위협 TOP 3</h5><div class="bd-thr">' + top.map(function (p, i) { return '<span><i>' + (i + 1) + '</i><b>' + esc(last(p.name)) + '</b><small>' + esc(fmtPos642(p.pos)) + '</small><em class="bd-r ' + rc(p.rating) + '">' + p.rating.toFixed(1) + '</em>' + gaIcons(p) + (p.shots ? '<small>슈팅 ' + p.shots + '</small>' : '') + '</span>'; }).join('') + '</div></div>'
      + '<div><h5>🎯 공략 포인트</h5>' + facts + (tired.length ? '<p class="bd-tip">지친 ' + tired.map(function (p) { return '<b>' + esc(last(p.name)) + '</b> ' + p.pos + ' ' + p.cond + '%'; }).join(', ') + ' 쪽으로 빠른 선수를 붙여 보세요</p>' : '') + '</div></div>'
      + (O.guess ? '<p class="bd-note">상대 위치 일부는 FM 명단 순서로 추정했어요</p>' : '') + '</div></div>';
  }
  function statRows(M, keys) {
    var m = M.m, mh = M.mh, st = function (home, k) { var x = home ? m.hStats : m.aStats; return x && x[k] != null && !isNaN(x[k]) ? +x[k] : null; };
    return keys.map(function (r) {
      var u = st(mh, r[0]), t = st(!mh, r[0]); if (u == null && t == null) return ''; u = u || 0; t = t || 0;
      var mx = Math.max(u, t) || 1, f = function (v) { return r[2] === '%' ? Math.round(v) + '%' : r[2] === 2 ? v.toFixed(2) : Math.round(v); }, bad = r[3];
      var uw = (u / mx * 100).toFixed(0), tw = (t / mx * 100).toFixed(0), ub = bad ? u < t : u > t, tb = bad ? t < u : t > u;
      return '<div class="bd-sr3"><span class="bu"><i style="width:' + uw + '%"></i></span><b class="' + (ub ? 'w us' : '') + '">' + f(u) + '</b><em>' + r[1] + '</em><b class="' + (tb ? 'w th' : '') + '">' + f(t) + '</b><span class="bt"><i style="width:' + tw + '%"></i></span></div>';
    }).join('');
  }
  function underFlow(M) {
    if (!M.live) return '<p class="bd-empty">경기 중에 흐름이 여기에 그려져요.</p>';
    var S = (Y.state && Y.state.mcS) || {}, L = S.live && S.live.pts ? S.live : { pts: [], ev: [] }, pts = L.pts || [], mh = M.mh, bins = [], i;
    for (i = 0; i < 18; i++) bins.push(0);
    for (i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i], dh = (b.hx - a.hx) * 6 + (b.hh - a.hh) * 0.7 + (b.hs - a.hs) * 1.5, da = (b.ax - a.ax) * 6 + (b.ah - a.ah) * 0.7 + (b['as'] - a['as']) * 1.5, v = mh ? dh - da : da - dh, kk = Math.max(0, Math.min(17, Math.floor(((b.t || 0) - 0.01) / 5))); if (!isNaN(v)) bins[kk] += v; }
    var pk = Math.max(0.5, Math.max.apply(null, bins.map(Math.abs))), now = Math.min(17, Math.floor((M.min || 0) / 5));
    var bars = bins.map(function (v, j) { var h = Math.round(Math.abs(v) / pk * 100); return '<div class="bd-fb' + (j > now ? ' fut' : '') + '" title="' + (j * 5) + '~' + (j * 5 + 5) + '′"><div class="u">' + (v > 0 ? '<u style="height:' + h + '%"></u>' : '') + '</div><div class="d">' + (v < 0 ? '<u style="height:' + h + '%"></u>' : '') + '</div></div>'; }).join('');
    var good = 0, badn = 0; bins.slice(0, now + 1).forEach(function (v) { if (v > 0.2) good++; else if (v < -0.2) badn++; });
    var last3 = bins.slice(Math.max(0, now - 2), now + 1).reduce(function (x, y) { return x + y; }, 0), trend = last3 > 0.3 ? ['g', '최근 15분 우리 흐름 ▲'] : last3 < -0.3 ? ['d', '최근 15분 상대 흐름 ▼'] : ['', '최근 15분 팽팽'];
    var ev = (L.ev || []).slice().sort(function (x, y) { return (y.t || 0) - (x.t || 0); }).slice(0, 7).map(function (e) { var ours = e.home === mh; return '<div class="bd-ev ' + (ours ? 'us' : 'th') + '"><b>' + (e.t != null ? e.t + '′' : '') + '</b><i>' + (Y.evIc ? Y.evIc(e) : e.k === 'goal' ? '⚽' : e.k === 'red' ? '🟥' : '🟨') + '</i><span>' + esc(last(e.who || '')) + '</span></div>'; }).join('');
    return vsHead(M, (M.min || 0) + '′') + '<div class="bd-u-flow"><div class="bd-fl"><h5>📈 흐름 <small>5분 단위 · 파랑 우리 · 빨강 상대</small></h5><div class="bd-fbs">' + bars + '</div><div class="bd-fx"><span>0′</span><span>HT</span><span>90′</span></div>'
      + '<div class="bd-trend"><span class="' + trend[0] + '">' + trend[1] + '</span><span>우리가 민 구간 <b>' + good + '</b></span><span>밀린 구간 <b>' + badn + '</b></span></div></div>'
      + '<div class="bd-fs2"><h5>📊 경기 기록</h5>' + (statRows(M, [['TotalPossession', '점유율', '%'], ['ExpectedGoals', 'xG', 2], ['TotalShots', '슈팅'], ['ShotsOnTarget', '유효 슈팅'], ['ChancesCreated', '만든 기회'], ['PassCompletionPercentage', '패스 성공', '%'], ['Corners', '코너킥'], ['FoulsMade', '파울', 0, 1]]) || '<p class="bd-empty">팀 기록을 기다리는 중이에요</p>') + '</div>'
      + '<div class="bd-evl"><h5>⏱️ 장면</h5>' + (ev || '<p class="bd-empty">아직 큰 장면이 없어요</p>') + '</div></div>';
  }
  function underRisk(M, A) {
    var left = Math.max(0, 90 - (M.min || 0));
    var all = A.slots.filter(function (s) { return s.man; }).map(function (s) { var p = s.man; return { p: p, pos: s.pos, proj: p.cond != null ? Math.max(0, Math.round(p.cond - left * 0.22)) : null }; });
    var low = all.filter(function (x) { return x.p.cond != null; }).sort(function (a, b) { return a.p.cond - b.p.cond; });
    var when = all.filter(function (x) { return x.p.cond != null && x.proj < 66; }).map(function (x) { var m0 = Math.max(M.min || 0, Math.round((M.min || 0) + (x.p.cond - 66) / 0.22)); return { x: x, at: Math.min(90, m0) }; }).sort(function (a, b) { return a.at - b.at; }).slice(0, 4);
    var cards = all.filter(function (x) { return x.p.yellow; }), oc = M.live ? oppMen(M).men.filter(function (p) { return p.yellow; }) : [];
    var bar = function (v, w) { return '<span class="bd-rb"><i style="width:' + v + '%;background:' + cc(v) + '"></i>' + (w != null ? '<u style="left:' + w + '%"></u>' : '') + '</span>'; };
    return vsHead(M, '체력 · 카드') + '<div class="bd-u-risk"><div><h5>🔋 체력 <small>막대 = 지금 · 흰 선 = 90′ 예상</small></h5>' + (low.map(function (x) { return '<div class="bd-rk">' + face(x.p, 'xs') + '<b>' + esc(last(x.p.name)) + '</b><small>' + esc(fmtPos642(x.pos)) + '</small>' + bar(x.p.cond, x.proj) + '<em style="color:' + cc(x.p.cond) + '">' + x.p.cond + '%</em><small class="pj">→ ' + x.proj + '%</small></div>'; }).join('') || '<p class="bd-empty">체력 정보를 기다리는 중이에요</p>') + '</div>'
      + '<div><h5>⏰ 교체 타이밍 <small>체력 66% 아래로 떨어질 때</small></h5>' + (when.length ? when.map(function (w) { var nowish = w.at <= (M.min || 0) + 3; return '<div class="bd-rk"><span class="bd-min' + (nowish ? ' hot' : '') + '">' + (nowish ? '지금' : w.at + '′') + '</span><b>' + esc(last(w.x.p.name)) + '</b><small>' + esc(fmtPos642(w.x.pos)) + '</small><span class="bd-tag2 ' + (nowish ? 'd' : 'w') + '">' + (nowish ? '바로 교체 추천' : '그 전에 교체') + '</span></div>'; }).join('') : '<p class="bd-empty">90′까지 버틸 수 있어요 👍</p>')
      + '<h5 style="margin-top:12px">🪑 바로 넣을 수 있는 후보 <small>체력·시즌 평점 순</small></h5>' + (A.bench || []).filter(function (p) { return p && !p.inj && (p.nat || [])[0] !== 'GK' && p.pos !== 'GK'; }).sort(function (x, y) { return ((y.season || 6.5) + (y.cond || 90) / 50) - ((x.season || 6.5) + (x.cond || 90) / 50); }).slice(0, 5).map(function (p) { return '<div class="bd-rk">' + face(p, 'xs') + '<b>' + esc(last(p.name)) + '</b><small>' + esc((p.nat || []).slice(0, 2).join('/')) + '</small><em style="color:' + cc(p.cond) + '">' + (p.cond != null ? p.cond + '%' : '') + '</em>' + (p.season != null ? '<i class="bd-r ' + rc(p.season) + '" style="position:static;margin-left:auto">' + p.season.toFixed(1) + '</i>' : '') + '</div>'; }).join('')
      + '</div><div><h5>🟨 카드 위험</h5>' + (cards.length ? cards.map(function (x) { var df = LINE[x.pos] === 'def'; return '<div class="bd-rk"><em class="bd-cdi y"></em><b>' + esc(last(x.p.name)) + '</b><small>' + esc(fmtPos642(x.pos)) + '</small><span class="bd-tag2 ' + (df ? 'd' : 'w') + '">' + (df ? '수비 · 위험 높음' : '조심') + '</span></div>'; }).join('') : '<p class="bd-empty">우리 팀 경고 없음 👍</p>')
      + '<h5 style="margin-top:10px">🎯 상대 경고 <small>돌파로 공략</small></h5>' + (oc.length ? oc.map(function (p) { return '<div class="bd-rk"><em class="bd-cdi y"></em><b>' + esc(last(p.name)) + '</b><small>' + esc(fmtPos642(p.pos)) + '</small><span class="bd-tag2 g">한 번 더면 퇴장</span></div>'; }).join('') : '<p class="bd-empty">상대 경고 없음</p>') + '</div></div>';
  }
  function underHtml(M, A) {
    var u = under();
    return '<div class="bd-under"><div class="bd-uh">' + UNDERS.map(function (x) { return '<button data-bd-under="' + x[0] + '"' + (u === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div><div class="bd-ub">' + (u === 'flow' ? underFlow(M) : u === 'risk' ? underRisk(M, A) : underOpp(M, A)) + '</div></div>';
  }
  // 🔎 the picked man (or the one who needs a look most), beside the squad table
  function detail(M, A) {
    var pool = A.slots.map(function (s) { return { mn: s.man, slot: s.pos }; }).concat(A.bench.map(function (b, i) { return { mn: b, slot: 'S' + (i + 1) }; })).filter(function (x) { return x.mn; });
    var x = pool.filter(function (y) { return y.mn.name === B.sel; })[0] || pool.filter(function (y) { return y.slot.charAt(0) !== 'S' && y.mn.cond != null; }).sort(function (a, b) { return a.mn.cond - b.mn.cond; })[0] || pool[0];
    if (!x) return '';
    var p = x.mn, mo = MORALE[p.morale] || null, best = A.slots.map(function (s) { return s.pos; }).filter(function (q, j, a) { return a.indexOf(q) === j; }).map(function (q) { return [q, fit(q, p)]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3);
    var st = function (v, t, c) { return '<div><b' + (c ? ' style="color:' + c + '"' : '') + '>' + (v == null ? '—' : v) + '</b><small>' + t + '</small></div>'; };
    return '<div class="bd-pd"><div class="bd-pdh">' + face(p) + '<div><b>' + esc(p.name) + '</b><small>' + esc(x.slot) + ' · ' + esc((p.nat || []).join(', ')) + '</small>' + stars(p.card) + '</div>' + '' + '</div>'
      + '<div class="bd-pds">' + st(p.cond != null ? p.cond + '%' : null, '컨디션', cc(p.cond)) + st(p.sharp != null ? p.sharp + '%' : null, '경기 감각') + st(M.live && p.rating != null ? p.rating.toFixed(1) : null, '지금 평점') + st(p.season != null ? p.season.toFixed(2) : null, '시즌 평점') + st(p.sgoals + '·' + p.sassists, '시즌 골·도움') + st(mo ? moIc(mo) + ' ' + mo[1] : (p.morale || null), '사기') + '</div>'
      + '<h5>📍 어울리는 자리</h5><div class="bd-pfit">' + best.map(function (b) { return '<span class="' + (b[1] >= 2.6 ? 'g' : b[1] >= 2 ? 'o' : 'r') + '">' + b[0] + '</span>'; }).join('') + '</div>'
      + '<p class="bd-note">경기장·표·후보에서 선수를 누르면 여기에 떠요</p></div>';
  }
  function strength(d0, d1) {
    return '<div class="bd-str">' + ['def', 'mid', 'att'].map(function (l) {
      var a = Math.round(d0[l] || 0), b = Math.round(d1[l] || 0), x = b - a;
      return '<div><span>' + LINE_KO[l] + '</span><div class="bd-sb"><em class="a" style="width:' + a + '%"></em><em class="b ' + (x > 0 ? 'up' : x < 0 ? 'dn' : '') + '" style="width:' + b + '%"></em></div><b class="' + (x > 0 ? 'up' : x < 0 ? 'dn' : '') + '">' + b + (x ? ' <small>' + (x > 0 ? '▲' : '▼') + Math.abs(x) + '</small>' : '') + '</b></div>';
    }).join('') + '</div>';
  }
  function opsList(M) {
    var sl = (B.slot != null ? '<div class="bd-op slot"><span>📋 FM 전술 <b>' + (B.slot + 1) + '번</b>으로 바꾸기</span><button data-bd-slot="' + B.slot + '" title="빼기">✕</button></div>' : '')
      + (B.ment != null ? '<div class="bd-op slot"><span>🧭 마인드셋 <b>' + MENT[B.ment - 1][2] + '</b></span><button data-bd-ment="' + B.ment + '" title="빼기">✕</button></div>' : '');
    if (sl) return '<div class="bd-ops">' + sl + '</div>' + opsList0(M);
    return opsList0(M);
  }
  function opsList0(M) {
    if (!B.ops.length && !Object.keys(B.tw).length) return B.slot != null || B.ment != null ? '' : '<p class="bd-empty">선수를 끌어서 다른 선수 위에 놓으면 자리를 바꾸고, 후보를 경기장에 놓으면 교체예요. 눌러서 두 명을 골라도 돼요.</p>';
    var k = K(), TW = k ? k.TWEAKS : [];
    return '<div class="bd-ops">' + B.ops.map(function (o, i) { return '<div class="bd-op ' + o.t + '"><span>' + (o.t === 'move' ? '📐 <b>' + esc(last(o.n)) + '</b> → ' + esc(CELLS[o.to] ? CELLS[o.to].pos + ' (' + BAND_KO[CELLS[o.to].band] + ')' : o.to) + ' 자리로' : o.t === 'swap' ? '🔀 <b>' + esc(last(o.a)) + '</b> ↔ <b>' + esc(last(o.b)) + '</b> 자리 바꾸기' : '🔁 <b class="o">↓ ' + esc(last(o.out)) + '</b> → <b class="i">↑ ' + esc(last(o.in)) + '</b>') + '</span><button data-bd-x="' + i + '" title="빼기">✕</button></div>'; }).join('')
      + Object.keys(B.tw).map(function (id) { var t = TW.filter(function (x) { return x[0] === id; })[0]; return '<div class="bd-op tw"><span>🎛️ ' + esc(t ? t[1] : id) + '</span><button data-bd-tw="' + id + '">✕</button></div>'; }).join('') + '</div>';
  }
  // FM's three saved tactics. The game doesn't tell us which one is on, so we show the last one 야고비 switched to.
  function curSlot() { try { var v = localStorage.getItem('yagobi.board.slot'); return v == null ? null : +v; } catch (e) { return null; } }
  // FM's 플레이 성향 (game value: 4 = 일반형, 6 = 공격형 seen; FM27 Korean names, PC captures 12-06 incl. 5 = 지배형)
  var MENT = [[1, '극수', '극단적 수비형'], [2, '수비', '수비형'], [3, '신중', '신중형'], [4, '일반', '일반형'], [5, '지배', '지배형'], [6, '공격', '공격형'], [7, '극공', '극단적 공격형']];
  function curMent() { try { var v = localStorage.getItem('yagobi.board.ment'); return v == null ? null : +v; } catch (e) { return null; } }
  function mentBar(M) {
    var cur = curMent();
    return '<div class="bd-ment" title="' + (M.live ? 'FM 마인드셋 바꾸기 · 적용 버튼을 누르면 바뀌어요' : '경기 중에만 바꿀 수 있어요') + '"><small>마인드셋</small>' + MENT.map(function (m) {
      return '<button data-bd-ment="' + m[0] + '" title="' + m[2] + '"' + (M.live ? '' : ' disabled') + ' class="m' + m[0] + (B.ment === m[0] ? ' pend' : '') + (B.ment == null && cur === m[0] ? ' on' : '') + '">' + m[1] + '</button>';
    }).join('') + '</div>';
  }
  function slotBar(M) {
    var cur = curSlot();
    return '<div class="bd-slots" title="' + (M.live ? 'FM에 저장해 둔 전술 1·2·3 중에서 고르기 · 적용 버튼을 누르면 바뀌어요' : '경기 중에만 바꿀 수 있어요') + '"><small>전술</small>' + [0, 1, 2].map(function (i) {
      return '<button data-bd-slot="' + i + '"' + (M.live ? '' : ' disabled') + ' class="' + (B.slot === i ? 'pend' : '') + (B.slot == null && cur === i ? ' on' : '') + '">' + (i + 1) + '</button>';
    }).join('') + '</div>';
  }
  function html() {
    var d = Y.state.data, M = model(d), A = apply(M), base = apply2(M), W = warns(M, A), R = recs(M, A), d0 = lines(base.slots, M.live), d1 = lines(A.slots, M.live), k = K();
    B._M = M; B._A = A;
    var cn = (Y.coachName ? Y.coachName() : '비서');
    var hd = '<div class="bd-hd"><button class="bd-x" data-bd-do="close" title="전술판 닫기 (Esc)">← 닫기</button><span class="bd-tag">🧩 전술판</span>' + '<i class="yg-lab" title="실험 기능 · 아직 다듬는 중이에요 (설정 → 🧪 실험 기능)">🧪 실험</i>' + '<div class="bd-mt">' + (M.ourName ? lg(M.ourLogo) + '<b>' + esc(M.ourName) + '</b>' + (M.live ? ' <strong>' + M.us + ' : ' + M.ts + '</strong> ' : ' <em>vs</em> ') + '<b>' + esc(M.oppName || '') + '</b>' + lg(M.oppLogo) : '<b>선발 계획</b>') + '<small>' + (M.live ? (M.min || 0) + '′ · ' + (B.paused ? '⏸ FM 멈춤' : 'FM 진행 중') : '경기 전') + '</small></div>'
      + '<div class="bd-hb">' + (M.live ? '<span><b>' + (M.left == null ? '?' : Math.max(0, M.left - A.subs)) + '</b>남은 교체</span>' : '') + '<span><b>' + B.ops.length + '</b>변경</span></div>'
      + slotBar(M) + mentBar(M)
      + '<div class="bd-vw">' + VIEWS.map(function (v) { return '<button data-bd-view="' + v[0] + '"' + (view() === v[0] ? ' class="on"' : '') + '>' + v[1] + '</button>'; }).join('') + '</div>' + '<button class="bd-btn" data-bd-do="undo"' + (B.ops.length ? '' : ' disabled') + '>↶ 되돌리기</button><button class="bd-btn" data-bd-do="reset"' + (B.ops.length || Object.keys(B.tw).length ? '' : ' disabled') + '>처음으로</button></div>';
    var tenBtn = M.live && M.ghosts.length && k ? '<button class="bd-ten" data-bd-do="ten">🟥 10명 대형 한 번에 넣기</button>' : '';
    var right = '<div class="bd-side">'
      + '<div class="bd-coach"><span class="av"></span><p><b>' + esc(cn) + '</b> ' + esc(coach(M, A, W, d0, d1)) + '</p></div>' + tenBtn
      + (R.length ? '<h4>💡 추천 <small>누르면 바로 넣어요</small></h4><div class="bd-recs">' + R.map(function (r, i) { return '<button class="bd-rec" data-bd-rec="' + i + '"><b>' + r.h + '</b><span>' + (r.why || []).slice(0, 3).map(function (w) { return '<i class="' + (w[0] || '') + '">' + esc(w[1]) + '</i>'; }).join('') + '</span><em>+ 넣기</em></button>'; }).join('') + '</div>' : '')
      + (W.length ? '<h4>🚨 확인할 것 <small>' + W.length + '</small></h4><div class="bd-ws">' + W.slice(0, 7).map(function (w) { return '<p class="' + w[0] + '">' + esc(w[1]) + '</p>'; }).join('') + '</div>' : '<h4>✅ 걸리는 게 없어요</h4>')
      + '<h4>📊 바꾸면 이렇게 <small>지금 → 변경 후 · 자리 적합도·체력·평점</small></h4>' + strength(d0, d1)
      + '<h4>📝 변경 목록</h4>' + opsList(M)
      + '<h4>🔎 선수 보기 <small>' + (B.sel ? '고른 선수' : '비서 픽 · 가장 지친 선수') + '</small></h4>' + detail(M, A)
      + '</div>';
    var applyTxt = M.live ? (B.busy ? '⏳ FM에 넣는 중…' : '✓ FM에 적용') : '📋 FM 팀 선발에 옮길 목록';
    return '<div class="bd-pop">' + hd + '<div class="bd-body"><div class="bd-main">' + pitch(M, A) + bench(M, A) + '</div><div class="bd-tw"><div class="bd-twh"><b>📋 선수단</b><small>행을 끌어서 경기장에 놓아도 돼요 · 머리글을 누르면 정렬</small></div><div class="bd-tws">' + table(M, A) + '</div>' + underHtml(M, A) + '</div>' + right + '</div>'
      + '<div class="bd-ft"><span class="bd-help">끌어다 놓기 = 자리 바꾸기·교체 · 두 명 눌러도 돼요 · <kbd>T</kbd> 열기/닫기 · <kbd>Ctrl+Z</kbd> 되돌리기</span>' + (M.live ? '<span class="bd-lock" title="FM이 경기 중 포메이션·역할 변경 신호를 아직 열어 주지 않았어요">🔒 포메이션·역할 변경은 확인 중</span>' : '')
      + (B.msg ? '<div class="bd-msg">' + B.msg + '</div>' : '') + '<button class="bd-go" data-bd-do="go"' + (B.busy || (!B.ops.length && !Object.keys(B.tw).length && B.slot == null && B.ment == null) ? ' disabled' : '') + '>' + applyTxt + '</button></div></div>';
  }
  function lg(id) { try { return id != null ? Y.clubLogo(id) : ''; } catch (e) { return ''; } }
  function apply2(M) { var o = B.ops; B.ops = []; var r = apply(M); B.ops = o; return r; }

  // ── open / draw with smooth moves (FLIP) ──
  function rects() { var r = {}; document.querySelectorAll('#bdOv [data-bd-n]').forEach(function (e) { if (e.closest('.bd-t')) return; r[e.getAttribute('data-bd-n')] = e.getBoundingClientRect(); }); return r; }
  function draw() {
    if (!B.open) return; css();
    var ov = document.getElementById('bdOv'); if (!ov) { ov = document.createElement('div'); ov.id = 'bdOv'; document.body.appendChild(ov); }
    var before = rects(), sc = ov.querySelector('.bd-tw'), top = sc ? sc.scrollTop : 0;
    var h;
    try { h = html(); } catch (er) {
      // never leave a dark screen with nothing on it: say what broke, keep the close button, and log it for us
      var msg = (er && (er.stack || er.message)) || String(er);
      try { console.error('[board] ' + msg); fetch('/api/log', { method: 'POST', cache: 'no-store', body: '[board] ' + String(msg).slice(0, 1500) }).catch(function () { }); } catch (e2) { }
      h = '<div class="bd-pop bd-err"><div class="bd-hd"><button class="bd-x" data-bd-do="close" title="전술판 닫기 (Esc)">← 닫기</button><span class="bd-tag">🧩 전술판</span><div class="bd-mt"><b>전술판을 그리다가 문제가 생겼어요</b><small>FM 경기에는 영향 없어요 · 오류는 기록해 뒀어요</small></div></div><pre>' + esc(String(msg).split('\n').slice(0, 4).join('\n')) + '</pre></div>';
    }
    ov.innerHTML = h;
    var s2 = ov.querySelector('.bd-tw'); if (s2) s2.scrollTop = top;
    ov.querySelectorAll('[data-bd-n]').forEach(function (e) {
      if (e.closest('.bd-t')) return; var b = before[e.getAttribute('data-bd-n')]; if (!b) return; var a = e.getBoundingClientRect(), dx = b.left - a.left, dy = b.top - a.top;
      if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return;
      e.style.transition = 'none'; e.style.translate = dx + 'px ' + dy + 'px';
      requestAnimationFrame(function () { requestAnimationFrame(function () { e.style.transition = 'translate .42s cubic-bezier(.2,.8,.2,1)'; e.style.translate = '0 0'; }); });
    });
  }
  function open(opts) {
    opts = opts || {};
    var d = Y.state.data, m = d && d.liveMatch && d.liveMatch.match, key = m ? [m.date, m.home, m.away].join('|') : 'plan';
    if (B.key !== key) { B.ops = []; B.tw = {}; B.key = key; }
    B.open = true; B.msg = ''; B.sel = null; B.busy = false; B.slot = null; B.ment = null; B.slotMsg = '';
    var k = K();
    if (m && m.live && !m.done && opts.pause !== false && k) { if (String(m.playing) === 'True') { k.pauseFM('pause'); B.paused = true; } k.hostMsg('pop:on'); }
    if (opts.plan) { B.ops = (opts.plan.subs || []).map(function (s) { return { t: 'sub', out: s.out, in: s.in }; }); B.tw = {}; (opts.plan.tw || []).forEach(function (id) { B.tw[id] = 1; }); }
    if (opts.paused) B.paused = true;
    draw();
    // one log line per open: did the board draw, how big, and what sits on top of its middle (to catch "dim but no board")
    setTimeout(function () {
      try {
        var ov = document.getElementById('bdOv'), pop = ov && ov.querySelector('.bd-pop'), r = pop ? pop.getBoundingClientRect() : null;
        var top = r ? document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 200)) : null, tn = function (e) { return e ? (e.id ? '#' + e.id : '') + (e.className && e.className.baseVal == null ? '.' + String(e.className).split(' ').join('.') : '') : 'none'; };
        var cover = top && ov && !ov.contains(top) ? top.closest('[id]') : null;
        fetch('/api/log', { method: 'POST', cache: 'no-store', body: '[board] open ' + (pop ? Math.round(r.width) + 'x' + Math.round(r.height) + ' at ' + Math.round(r.left) + ',' + Math.round(r.top) : 'NO .bd-pop') + ' win ' + innerWidth + 'x' + innerHeight + ' top=' + tn(top) + (cover ? ' COVERED BY ' + tn(cover) : '') + ' ov=' + (ov ? getComputedStyle(ov).zIndex + '/' + getComputedStyle(ov).display : 'none') + ' live=' + !!(m && m.live) + ' k=' + !!k }).catch(function () { });
      } catch (e) { }
    }, 400);
  }
  function close(resume) {
    B.open = false; var ov = document.getElementById('bdOv'); if (ov) ov.remove();
    var k = K(); if (k) { k.hostMsg('pop:off'); if (B.paused && resume !== false) { k.pauseFM('play'); B.paused = false; } }
  }

  // ── actions ──
  function drop(src, sk, dst, dk) {
    if (!src || !dst || src === dst) return;
    var M = B._M, A = B._A; if (!M || !A) return;
    if (sk === 'p' && dk === 'p') { push({ t: 'swap', a: src, b: dst }); return; }
    var out = sk === 'p' ? src : dk === 'p' ? dst : null, inn = sk === 'b' ? src : dk === 'b' ? dst : null;
    if (!out || !inn) return;
    // A man who came on in this plan going back off = undo that sub instead.
    var prev = -1; B.ops.forEach(function (o, i) { if (o.t === 'sub' && o.in === out) prev = i; });
    if (prev >= 0) { var o0 = B.ops[prev]; B.ops.splice(prev, 1); push({ t: 'sub', out: o0.out, in: inn }); return; }
    if (M.live && M.left != null && M.left - A.subs <= 0) { B.msg = '<p class="bad">⛔ 남은 교체가 없어요 · 자리 바꾸기만 할 수 있어요</p>'; draw(); return; }
    if (M.live && !at(M.slots.map(function (s) { return { man: s.man }; }), out) && !at(A.slots, out)) return;
    push({ t: 'sub', out: out, in: inn });
  }
  // a starter to an empty cell: the formation changes (a later move of the same man replaces the earlier one)
  function move(n, to) {
    B.ops = B.ops.filter(function (o) { return !(o.t === 'move' && o.n === n); });
    var A = apply(B._M), sl = at(A.slots, n); if (!sl) return;
    if (sl.cell0 === 'GK-C' || to === 'GK-C') { B.msg = '<p>골키퍼 자리는 옮길 수 없어요 · 키퍼 교체는 후보 키퍼를 끌어다 놓아 주세요</p>'; draw(); return; }
    if (sl.cell0 === to) { B.sel = null; draw(); return; }
    push({ t: 'move', n: n, to: to });
  }
  function push(op) {
    // the same swap twice cancels out
    if (op.t === 'swap') { for (var i = B.ops.length - 1; i >= 0; i--) { var o = B.ops[i]; if (o.t === 'swap' && ((o.a === op.a && o.b === op.b) || (o.a === op.b && o.b === op.a))) { if (i === B.ops.length - 1) { B.ops.pop(); B.sel = null; B.msg = ''; draw(); return; } } } }
    B.ops.push(op); B.sel = null; B.msg = ''; draw();
  }
  function sendAll() {
    var M = B._M, k = K(); if (!M || !k) return;
    if (!M.live) {
      var A = B._A;
      B.msg = '<p><b>FM 팀 선발에서 이렇게 맞춰 주세요</b> (경기 전 자동 적용은 준비 중이에요)' + (Y.fmFront ? ' <button class="bd-btn" data-bd-do="fm">🎮 FM으로</button>' : '') + '</p><ul>' + A.slots.filter(function (s) { return s.man && s.orig && (s.man.name !== s.orig.name || s.moved); }).map(function (s) { return '<li><b>' + esc(fmtPos642(s.pos)) + '</b> → ' + esc(s.man.name) + (s.moved ? ' <small>(' + esc(CELLS[s.cell0] ? CELLS[s.cell0].pos : '') + '에서 옮김)</small>' : '') + (s.sub ? ' <small>(선발로)</small>' : '') + '</li>'; }).join('') + '</ul>';
      draw(); return;
    }
    if (B.slot != null || B.ment != null) {
      var sl = B.slot, mt = B.ment, pre = []; if (sl != null) pre.push({ tweak: 'slot:' + sl }); if (mt != null) pre.push({ tweak: 'mentality:' + mt });
      B.busy = true; B.msg = ''; draw();
      k.tweakSend(pre, function (tok, tmsg) {
        B.busy = false; B.slot = null; B.ment = null;
        B.slotMsg = '<p class="' + (tok ? 'ok' : 'bad') + '">' + (tok ? '✓ ' + [sl != null ? 'FM 전술 ' + (sl + 1) + '번' : '', mt != null ? '마인드셋 ' + MENT[mt - 1][2] : ''].filter(Boolean).join(' · ') + ' · 바꿨어요' : esc(tmsg)) + '</p>';
        if (tok) try { if (sl != null) localStorage.setItem('yagobi.board.slot', String(sl)); if (mt != null) localStorage.setItem('yagobi.board.ment', String(mt)); } catch (e) { }
        if (!tok || (!B.ops.length && !Object.keys(B.tw).length)) { B.msg = B.slotMsg; B.slotMsg = ''; draw(); if (tok) setTimeout(function () { close(true); }, 1600); return; }
        sendAll();
      });
      return;
    }
    var pairs = [], subs = [];
    var moves = B.ops.filter(function (o) { return o.t === 'move'; });
    B.ops.forEach(function (o) { if (o.t === 'move') return; if (o.t === 'swap') pairs.push({ out: o.a, in: o.b, swap: true }); else { pairs.push({ out: o.out, in: o.in }); subs.push({ out: o.out, in: o.in }); } });
    var tw = Object.keys(B.tw).map(function (id) { return { tweak: id }; });
    B.busy = true; B.msg = ''; draw();
    var fin = function (lines, ok) {
      B.busy = false; if (B.slotMsg) { lines.unshift(B.slotMsg); B.slotMsg = ''; } if (moves.length) lines.push('<p>📐 포메이션 바꾸기 ' + moves.length + '개는 FM 신호를 확인하는 중이라 아직 계획으로만 남겨 뒀어요</p>'); B.msg = lines.join('');
      if (ok) { try { var Q = Y.mods.subs._state; subs.forEach(function (p) { Q.pend.push({ out: p.out, in: p.in, at: Date.now() }); }); } catch (e) { } B.ops = moves; B.tw = {}; }
      draw();
      if (ok && !moves.length) setTimeout(function () { close(true); if (subs.length || pairs.length) { try { if (Y.fmFront) Y.fmFront(); else if (window.chrome && window.chrome.webview) window.chrome.webview.postMessage('pop:fm'); } catch (e) { } try { Y.toast('🔁', '교체 대기 중', '경기가 다음에 멈출 때 들어가요'); } catch (e) { }   /* qa523e-v1 */ } }, 1600); // cr-hint-v1
    };
    var doTw = function (lines, ok0) {
      if (!tw.length) { fin(lines, ok0); return; }
      k.tweakSend(tw, function (tok, tmsg) { lines.push('<p class="' + (tok ? 'ok' : 'bad') + '">' + esc(tmsg) + '</p>'); if (tok) try { Object.keys(B.tw).forEach(function (id) { k.TWS.on[id] = 1; }); } catch (e) { } fin(lines, ok0 && tok); });
    };
    if (!pairs.length && !tw.length && moves.length) { B.busy = false; B.msg = '<p>📐 포메이션 바꾸기는 FM 신호를 확인하는 중이에요 · 지금은 FM 전술 화면에서 같은 자리로 옮겨 주세요</p>'; draw(); return; }
    if (!pairs.length) { doTw([], true); return; }
    if (B.paused) { k.pauseFM('play'); B.paused = false; }   // qa523e-v1: subs only to a running FM
    (k.whenPlaying || function (f) { f(true); })(function (run) { if (!run) { doTw(['<p class="bad">FM이 멈춰 있어요 · 경기를 재개한 뒤 다시 넣어 주세요 (멈춘 FM에 교체를 보내면 FM이 기다려요)</p>'], false); return; }
    fetch('/api/match/sub', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subs: pairs }) })
      .then(function (r) { if (r.status === 404) throw new Error('old'); return r.json(); })
      .then(function (j) { if (!j || !j.ok) throw new Error(j && j.error || 'bad'); poll(0, doTw); })
      .catch(function (e) { doTw(['<p class="bad">' + esc(String(e && e.message) === 'old' ? '교체·자리 바꾸기는 야고비 모드 업데이트(FM을 끈 뒤 설치) 뒤에 돼요' : '보내지 못했어요: ' + (e && e.message || e)) + '</p>'], false); }); });
  }
  function poll(n, next) {
    setTimeout(function () {
      fetch('/api/match/sub').then(function (r) { return r.json(); }).then(function (j) {
        var s = j && j.state;
        if ((s === 'queued' || s === 'idle') && n < 40) { poll(n + 1, next); return; }
        var ok = s === 'sent' || s === 'pending', sw = (j.lines || []).filter(function (l) { return /자리 바꿈|↔.*자리/.test(l); }).length;
        next(['<p class="' + (ok ? 'ok' : 'bad') + '">' + (ok ? '✓ FM에 넣었어요' + (s === 'pending' ? ' · 교체는 다음 경기 중단 때 들어가요' : '') : '게임이 받지 않았어요 · ' + esc((j.lines || []).slice(-2).join(' · '))) + '</p>'], ok);
      }).catch(function () { if (n < 40) poll(n + 1, next); else next(['<p class="bad">응답이 없어요</p>'], false); });
    }, 600);
  }

  // pointer drag: a lifted copy follows the pointer, places that suit the man glow
  var DR = null;
  document.addEventListener('pointerdown', function (e) {
    var ov = document.getElementById('bdOv'); if (!ov || !ov.contains(e.target) || e.button !== 0) return;
    var el = e.target.closest('[data-bd-n]'); if (!el || e.target.closest('button')) return;
    DR = { n: el.getAttribute('data-bd-n'), k: el.getAttribute('data-bd'), el: el, x: e.clientX, y: e.clientY, on: false, ghost: null };
  });
  document.addEventListener('pointermove', function (e) {
    if (!DR) return;
    if (!DR.on) {
      if (Math.abs(e.clientX - DR.x) + Math.abs(e.clientY - DR.y) < 6) return;
      DR.on = true; var pz = document.querySelector('#bdOv .bd-pitch'); if (pz && DR.k === 'p') pz.classList.add('grid'); var src = DR.el.closest('.bd-t') ? document.querySelector('#bdOv .bd-pk[data-bd-n="' + CSS.escape(DR.n) + '"], #bdOv .bd-bc[data-bd-n="' + CSS.escape(DR.n) + '"]') || DR.el : DR.el;
      var g = src.cloneNode(true); g.className += ' bd-drag'; g.removeAttribute('style'); document.body.appendChild(g); DR.ghost = g; DR.el.classList.add('lift');
      // where this man would fit
      var A = B._A, mn = null; if (A) { A.slots.forEach(function (s) { if (s.man && s.man.name === DR.n) mn = s.man; }); A.bench.forEach(function (b) { if (b.name === DR.n) mn = b; }); }
      if (mn) document.querySelectorAll('#bdOv .bd-pk[data-bd-pos]').forEach(function (p) { var f = fit(p.getAttribute('data-bd-pos'), mn); p.classList.add(f >= 2.6 ? 'fit3' : f >= 2 ? 'fit2' : 'fit0'); });
      if (mn && DR.k === 'p') document.querySelectorAll('#bdOv .bd-cell').forEach(function (p) { var f = fit(CELLS[p.getAttribute('data-bd-cell')].pos, mn); p.classList.add(f >= 2.6 ? 'fit3' : f >= 2 ? 'fit2' : 'fit0'); });
    }
    DR.ghost.style.left = e.clientX + 'px'; DR.ghost.style.top = e.clientY + 'px';
    var t = document.elementFromPoint(e.clientX, e.clientY), tg = t && t.closest && (t.closest('#bdOv [data-bd-n]') || (DR.k === 'p' && t.closest('#bdOv [data-bd-cell]')));
    document.querySelectorAll('#bdOv .hov').forEach(function (x) { if (x !== tg) x.classList.remove('hov'); });
    if (tg && tg.getAttribute('data-bd-n') !== DR.n) tg.classList.add('hov');
    if (tg && tg.hasAttribute('data-bd-cell')) DR.ghost.setAttribute('data-to', CELLS[tg.getAttribute('data-bd-cell')].pos); else DR.ghost.removeAttribute('data-to');
  });
  // a face picture must not start the browser's own image drag (it would swallow the pointer)
  document.addEventListener('dragstart', function (e) { if (e.target.closest && e.target.closest('#bdOv')) e.preventDefault(); });
  document.addEventListener('pointercancel', function () { if (!DR) return; if (DR.ghost) DR.ghost.remove(); DR = null; document.querySelectorAll('#bdOv .lift,#bdOv .hov,#bdOv .fit3,#bdOv .fit2,#bdOv .fit0,#bdOv .grid').forEach(function (x) { x.classList.remove('lift', 'hov', 'fit3', 'fit2', 'fit0', 'grid'); }); });
  document.addEventListener('pointerup', function (e) {
    if (!DR) return; var d = DR; DR = null;
    if (d.ghost) d.ghost.remove();
    var t = document.elementFromPoint(e.clientX, e.clientY); // before the grid hides again
    document.querySelectorAll('#bdOv .lift,#bdOv .hov,#bdOv .fit3,#bdOv .fit2,#bdOv .fit0,#bdOv .grid').forEach(function (x) { x.classList.remove('lift', 'hov', 'fit3', 'fit2', 'fit0', 'grid'); });
    if (!d.on) return; // a click: handled below
    var tg = t && t.closest && t.closest('#bdOv [data-bd-n]');
    var cl = t && t.closest && t.closest('#bdOv [data-bd-cell]');
    if (cl && !tg) { if (d.k === 'p') move(d.n, cl.getAttribute('data-bd-cell')); else { B.msg = '<p>후보는 선수 위에 놓아야 교체가 돼요 · 빈 자리는 선발 선수만 옮길 수 있어요</p>'; draw(); } }
    else if (tg) drop(d.n, d.k, tg.getAttribute('data-bd-n'), tg.getAttribute('data-bd'));
    else if (t && t.closest && t.closest('[data-bd-zone="bench"]') && d.k === 'p') { B.msg = '<p>후보 선수 위에 놓아야 교체가 돼요</p>'; draw(); }
    d.dragged = true; B._justDragged = Date.now();
  });
  document.addEventListener('click', function (e) {
    var t = e.target, b;
    if ((b = t.closest && t.closest('[data-bd-open]'))) { e.preventDefault(); open(); return; }
    var ov = document.getElementById('bdOv'); if (!ov || !ov.contains(t)) return;
    if ((b = t.closest('[data-bd-do]'))) {
      var k = b.getAttribute('data-bd-do');
      if (k === 'close') close(true); else if (k === 'undo') { B.ops.pop(); B.msg = ''; draw(); } else if (k === 'reset') { B.ops = []; B.tw = {}; B.slot = null; B.ment = null; B.msg = ''; draw(); }
      else if (k === 'go') sendAll(); else if (k === 'fm') { try { Y.fmFront(); } catch (er) { } }
      else if (k === 'ten') { var M = B._M, kk = K(); if (M && M.X && kk) { var g = M.ghosts[0], P = kk.crPlan(M.X, { kind: 'red', name: g.name, pos: g.pos }); B.ops = B.ops.filter(function (o) { return o.t !== 'sub'; }).concat(P.subs.map(function (s) { return { t: 'sub', out: s.out, in: s.in }; })); P.tw.forEach(function (id) { B.tw[id] = 1; }); B.msg = '<p>' + P.why.map(esc).join('<br>') + '</p>'; draw(); } }
      return;
    }
    if ((b = t.closest('[data-bd-ment]'))) { var mi = +b.getAttribute('data-bd-ment'); B.ment = B.ment === mi || (B.ment == null && curMent() === mi) ? null : mi; B.msg = ''; draw(); return; }
    if ((b = t.closest('[data-bd-slot]'))) { var si = +b.getAttribute('data-bd-slot'); B.slot = B.slot === si || (B.slot == null && curSlot() === si) ? null : si; B.msg = ''; draw(); return; }
    if ((b = t.closest('[data-bd-x]'))) { B.ops.splice(+b.getAttribute('data-bd-x'), 1); draw(); return; }
    if ((b = t.closest('[data-bd-tw]'))) { delete B.tw[b.getAttribute('data-bd-tw')]; draw(); return; }
    if ((b = t.closest('[data-bd-under]'))) { try { localStorage.setItem('yagobi.board.under', b.getAttribute('data-bd-under')); } catch (er) { } draw(); return; }
    if ((b = t.closest('[data-bd-view]'))) { try { localStorage.setItem('yagobi.board.view', b.getAttribute('data-bd-view')); } catch (er) { } draw(); return; }
    if ((b = t.closest('[data-bd-sort]'))) { B.sort = b.getAttribute('data-bd-sort'); draw(); return; }
    if ((b = t.closest('[data-bd-rec]'))) { var R = recs(B._M, B._A)[+b.getAttribute('data-bd-rec')]; if (R) push(R.op); return; }
    if (B._justDragged && Date.now() - B._justDragged < 250) return;
    if ((b = t.closest('[data-bd-n]'))) {
      var n = b.getAttribute('data-bd-n'), kd = b.getAttribute('data-bd');
      if (!B.sel) { B.sel = n; B.selK = kd; draw(); return; }
      if (B.sel === n) { B.sel = null; draw(); return; }
      var s = B.sel, sk = B.selK; B.sel = null; drop(s, sk, n, kd); if (B.sel == null) draw(); return;
    }
  });
  document.addEventListener('keydown', function (e) {
    var tg = e.target, typing = tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable);
    if (typing || e.altKey || e.metaKey) return;
    if (B.open && e.key === 'Escape') { close(true); e.preventDefault(); return; }
    if (B.open && e.ctrlKey && (e.key === 'z' || e.key === 'Z')) { B.ops.pop(); draw(); e.preventDefault(); return; }
    if (OFF) return;   // fm-ctl-off-v1: no T hotkey
    if (!e.ctrlKey && (e.key === 't' || e.key === 'T' || e.key === 'ㅅ')) {
      var d = Y.state && Y.state.data, m = d && d.liveMatch && d.liveMatch.match;
      if (B.open) { close(true); e.preventDefault(); } else if (m && m.live && !m.done) { open(); e.preventDefault(); }
    }
  });
  // live data comes in → redraw (the men's condition and ratings move), unless the user is mid-drag or sending
  setInterval(function () { if (B.open && !DR && !B.busy) { var d = Y.state && Y.state.data, u = d && d.liveMatch && d.liveMatch.updated; if (u !== B._u) { B._u = u; draw(); } } }, 1500);

  // the live screen's card that opens it
  function slot(d, m) {
    if (!m || !m.live || m.done || /^FullTime$/i.test(String(m.period || ''))) return ''; // ft-hide-v1b
    css();
    return '<div class="bd-open"><b>🧩 전술판</b>' + '<i class="yg-lab" title="실험 기능 · 아직 다듬는 중이에요 (설정 → 🧪 실험 기능)">🧪 실험</i>' + '<span>끌어서 자리 바꾸기 · 교체 · 10명 대형 · 비서 추천</span><button class="bd-btn pri" data-bd-open="1">열기 <kbd>T</kbd></button></div>';
  }
  // fm-ctl-off-v1 (jacob 12-14 "야고비에서 에펨 조종하는 기능들은 없애"): hidden, code kept so it can come back
  // try { Y.liveSlot('bdo', slot, 'stats'); } catch (e) { }

  function css() {
    if (document.getElementById('bdCss')) return;
    var s = document.createElement('style'); s.id = 'bdCss';
    s.textContent = [
      '.yg-lab{display:inline-flex;align-items:center;gap:2px;margin-left:6px;padding:1px 7px;border-radius:999px;font-style:normal;font-size:10.5px;font-weight:800;line-height:16px;letter-spacing:0;color:var(--uic10_17_1, #d8b4fe);background:#a855f722;border:1px solid #a855f766;white-space:nowrap;vertical-align:1px;cursor:help}',
      '#bdOv{position:fixed;inset:0;z-index:9500;background:radial-gradient(1200px 600px at 30% 0%,#0d2a4a99,transparent),rgba(var(--uin5r, 3, 6, 12), .8);backdrop-filter:blur(4px);display:flex;padding:12px}',
      '.bd-pop{flex:1;min-width:0;height:100%;display:flex;flex-direction:column;background:linear-gradient(180deg,var(--uin8, #0c1424),var(--uin7, #0a111e));border:1px solid var(--uin13, #22324f);border-radius:18px;overflow:hidden;box-shadow:0 24px 70px #000c,inset 0 1px 0 #ffffff0d}',
      '.bd-hd{flex:none;display:flex;align-items:center;gap:14px;padding:10px 18px;background:linear-gradient(90deg,var(--uic9_5_0, #0f2747) 0%,var(--uin9, #101b30) 55%,var(--uin8, #0c1424));border-bottom:1px solid var(--uin12, #1d2c47)}',
      '.bd-tag{font-weight:800;font-size:14px;padding:5px 11px;border-radius:10px;background:linear-gradient(180deg,var(--uic8_14_2, #4ea1ff),var(--uic9_12_2, #2f7de0));color:#fff;box-shadow:0 4px 12px #2f7de055}',
      '.bd-mt{display:flex;align-items:center;gap:9px;font-size:15px;font-weight:700}.bd-mt .logo{width:24px;height:24px;object-fit:contain}.bd-mt strong{font-size:19px;color:#fff;padding:2px 10px;border-radius:8px;background:#0008;letter-spacing:1px}.bd-mt em{color:var(--mu,var(--uin27, #8a98ad));font-style:normal}.bd-mt small{color:var(--uin30, #9fb0c8);margin-left:4px;font-weight:600;font-size:12px;background:#ffffff0f;border-radius:6px;padding:2px 8px}',
      '.bd-hb{margin-left:auto;display:flex;gap:16px}.bd-hb span{display:flex;flex-direction:column;align-items:center;font-size:10.5px;color:var(--mu,var(--uin27, #8a98ad))}.bd-hb b{font-size:18px;color:#fff;line-height:1.1}',
      '.bd-btn{font:inherit;font-size:12px;border:1px solid var(--uin14, #2c3d5c);background:var(--uin10, #14223a);color:var(--uin37, #dbe6f5);border-radius:9px;padding:6px 11px;cursor:pointer}.bd-btn:hover{border-color:var(--uic8_14_2, #4ea1ff)}.bd-btn:disabled{opacity:.4;cursor:default}.bd-btn.pri{background:var(--uic8_14_2, #4ea1ff);border-color:var(--uic8_14_2, #4ea1ff);color:var(--uin7, #071322);font-weight:800}',
      // board-x-v1 (PC 12-04 더비: the ✕ sat right under 야고비's own window ✕): close is a labelled button at the left of the header.
      '.bd-x{flex:none;background:var(--uin10, #14223a);border:1px solid var(--uic9_7_0, #2a3d5e);color:var(--uin37, #dbe6f5);font-size:13px;font-weight:700;border-radius:9px;padding:6px 11px;cursor:pointer;white-space:nowrap}.bd-x:hover{border-color:var(--uic8_14_2, #4ea1ff);color:#fff}',
      '.bd-body{flex:1;min-height:0;display:grid;grid-template-columns:clamp(460px,28vw,700px) minmax(0,1fr) clamp(340px,21vw,460px);grid-template-rows:minmax(0,1fr);gap:12px;padding:12px 14px}',
      '.bd-main{display:flex;flex-direction:column;gap:10px;min-width:0;min-height:0}',
      '.bd-side{min-height:0;overflow:auto;display:flex;flex-direction:column;gap:7px;padding-right:2px;scrollbar-width:thin}',
      '.bd-tw{min-height:0;display:flex;flex-direction:column;border:1px solid var(--uin12, #1d2c47);border-radius:14px;background:var(--uin8, #0d1627);overflow:hidden}.bd-twh{flex:none;display:flex;align-items:baseline;gap:10px;padding:9px 12px;border-bottom:1px solid var(--uin12, #1d2c47)}.bd-twh b{font-size:13.5px}.bd-twh small{font-size:11px;color:var(--mu,var(--uin27, #8a98ad))}.bd-tws{flex:1;min-height:0;overflow:auto;scrollbar-width:thin}',
      // pitch
      '.bd-pitch{position:relative;flex:1;min-height:420px;border-radius:16px;overflow:hidden;background:radial-gradient(120% 70% at 50% 50%,#ffffff10,transparent 70%),repeating-linear-gradient(180deg,var(--uic5_9_1, #1f6a40) 0 6.25%,var(--uic5_9_1, #1b603a) 6.25% 12.5%);box-shadow:inset 0 0 0 2px #ffffff22,inset 0 0 90px #0007}',
      '.bd-pitch>i{position:absolute;border:2px solid #ffffff2e;pointer-events:none}.bd-half{top:50%;left:0;right:0;border-width:2px 0 0 0!important}.bd-circ{left:50%;top:50%;width:24%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%}',
      '.bd-box1{bottom:0;left:21%;right:21%;height:15%;border-bottom:0!important}.bd-box2{top:0;left:21%;right:21%;height:15%;border-top:0!important}.bd-six1{bottom:0;left:37%;right:37%;height:5.5%;border-bottom:0!important}.bd-six2{top:0;left:37%;right:37%;height:5.5%;border-top:0!important}',
      '.bd-dir{position:absolute;left:12px;top:9px;font-size:10.5px;color:#ffffff66;letter-spacing:.5px}.bd-shape{position:absolute;right:10px;top:8px;font-weight:800;font-size:13px;color:#fff;background:#0009;border-radius:8px;padding:3px 9px}',
      '.bd-arr{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.bd-arr path{fill:none;stroke:var(--uic3_18_1, #ffd75e);stroke-width:2.4;stroke-dasharray:6 5;vector-effect:non-scaling-stroke;animation:bdDash 1s linear infinite;filter:drop-shadow(0 0 3px #ffd75e88)}@keyframes bdDash{to{stroke-dashoffset:-22}}',
      '.bd-pk{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:2px;cursor:grab;user-select:none;touch-action:none;z-index:2;transition:filter .2s}',
      '.bd-pk:hover .bd-f{transform:scale(1.07)}.bd-pk.sel .bd-f,.bd-bc.sel .bd-f{box-shadow:0 0 0 3px var(--uic8_14_2, #4ea1ff),0 0 18px #4ea1ffaa}',
      '.bd-pk.hov .bd-f,.bd-bc.hov{box-shadow:0 0 0 3px var(--uic3_18_1, #ffd75e),0 0 20px #ffd75eaa}.bd-pk.lift,.bd-bc.lift{opacity:.35}',
      '.bd-pk.fit3 .bd-cd2,.bd-pk.fit3 .bd-dot{box-shadow:0 0 0 3px var(--uic5_15_2, #3ccf7a),0 0 16px #3ccf7a99}.bd-pk.fit2 .bd-cd2,.bd-pk.fit2 .bd-dot{box-shadow:0 0 0 2px var(--uic3_16_1, #f0b04a)}.bd-pk.hov .bd-cd2,.bd-pk.hov .bd-dot,.bd-pk.sel .bd-cd2,.bd-pk.sel .bd-dot{box-shadow:0 0 0 3px var(--uic3_18_1, #ffd75e),0 0 18px #ffd75eaa}.bd-pk.fit3 .bd-f{box-shadow:0 0 0 3px var(--uic5_15_2, #3ccf7a),0 0 16px #3ccf7a99}.bd-pk.fit2 .bd-f{box-shadow:0 0 0 2px var(--uic3_16_1, #f0b04a)}.bd-pk.fit0{filter:saturate(.4) brightness(.8)}',
      '.bd-fw{position:relative}',
      '.bd-f{display:grid;place-items:center;width:54px;height:54px;border-radius:50%;padding:3px;background:conic-gradient(var(--c) var(--p),#ffffff1f 0);transition:transform .15s,box-shadow .15s}',
      '#bdOv img{-webkit-user-drag:none;user-select:none}.bd-f>.face,.bd-f>.initials,.bd-f>img{width:100%!important;height:100%!important;border-radius:50%;object-fit:cover;background:var(--uin9, #0f1a2c);display:grid;place-items:center;font-size:13px;font-weight:800;color:var(--uin36, #cfe0f7);margin:0}',
      '.bd-f.sm{width:38px;height:38px;padding:2.5px}.bd-f.xs{width:21px;height:21px;padding:1.5px;flex:none}.bd-f.xs>*{font-size:9px}',
      '.bd-nm{font-weight:800;font-size:12.5px;color:#fff;text-shadow:0 1px 3px #000;white-space:nowrap}',
      '.bd-ps{font-size:10px;font-weight:800;color:var(--uin36, #cfe0f7);background:#0b1424cc;border-radius:6px;padding:0 6px;line-height:16px}.bd-ps.meh{background:var(--uic3_10_1, #7a5410);color:var(--uic3_18_1, #ffe2a6)}.bd-ps.bad{background:var(--uic1_8_1, #8a1f2b);color:var(--uin36, #ffd0d6)}',
      '.bd-pk.mv .bd-nm{color:var(--uic3_19_1, #ffe9a8)}.bd-pk.sub .bd-nm{color:var(--uic5_18_1, #8ff0b6)}.bd-pk s{font-size:10px;color:var(--uic1_16_1, #ff9a9a);text-decoration:none}',
      '.bd-r{position:absolute;top:-4px;right:-12px;font-style:normal;font-size:10.5px;font-weight:800;color:#fff;border-radius:7px;padding:0 5px;line-height:17px;background:var(--uin21, #5b6b82)}.bd-bc .bd-r,.bd-t .bd-r{position:static}',
      '.bd-r.gg{background:var(--uic5_12_1, #1f9d55)}.bd-r.g{background:var(--uic5_14_1, #2fb36a)}.bd-r.o{background:var(--uic2_14_1, #e08a1e)}.bd-r.r{background:var(--uic1_12_2, #d64545)}',
      '.bd-cd{position:absolute;top:0;left:-4px;width:9px;height:12px;border-radius:2px}.bd-cd.y{background:var(--uic3_18_2, #ffd43b)}.bd-cd.r{background:var(--uic1_13_2, #ff3b3b)}',
      '.bd-g,.bd-a{position:absolute;bottom:-3px;display:flex}.bd-g{left:-8px}.bd-a{right:-8px}.bd-g svg,.bd-a svg{width:17px;height:17px;margin-left:-6px;filter:drop-shadow(0 1px 1px #000)}.bd-g svg:first-child,.bd-a svg:first-child{margin-left:0}',
      '.bd-j{position:absolute;top:-4px;left:-8px;color:#fff;background:var(--uic1_12_2, #d64545);border-radius:50%;width:16px;height:16px;font-size:11px;display:grid;place-items:center}',
      '.bd-cm{position:absolute;top:50%;transform:translateY(-50%);left:-26px;font-size:9.5px;font-weight:800;color:#fff;background:var(--uic5_13_1, #22a35a);border-radius:8px;padding:0 4px;line-height:15px;box-shadow:0 1px 3px #0008}.bd-cmt{font-style:normal;font-size:10px;font-weight:800;color:var(--uic5_14_2, #22c55e);background:#22c55e1f;border-radius:7px;padding:0 5px;margin-left:4px}.bd-ga{display:inline-flex;gap:5px;align-items:center;vertical-align:middle;margin-left:4px}.bd-ga b{display:inline-flex}.bd-ga svg{width:15px;height:15px;margin-left:-6px;filter:drop-shadow(0 1px 1px #000a)}.bd-ga b svg:first-child{margin-left:0}.bd-ci .bd-ga{margin:1px 0 0}.bd-in{position:absolute;bottom:-2px;right:-6px;background:var(--uic5_14_1, #2fb36a);color:#fff;border-radius:50%;width:17px;height:17px;display:grid;place-items:center;font-size:12px}',
      '.bd-pk.ghost{cursor:default}.bd-gh{width:50px;height:50px;border-radius:50%;border:2px dashed var(--uic1_14_2, #ff6b6b);display:grid;place-items:center;color:var(--uic1_16_1, #ff9a9a);font-weight:800;font-size:11px;background:#ff3b3b14;animation:bdPulse 1.6s ease-in-out infinite}@keyframes bdPulse{50%{box-shadow:0 0 0 6px #ff3b3b22}}',
      '.bd-drag{position:fixed!important;z-index:9999;pointer-events:none;transform:translate(-50%,-55%) scale(1.12) rotate(-2deg);filter:drop-shadow(0 10px 18px #000c);opacity:.95}',
      '.bd-vw{display:flex;border:1px solid var(--uin14, #2c3d5c);border-radius:9px;overflow:hidden}.bd-vw button{font:inherit;font-size:11.5px;background:var(--uin9, #0f1a2e);color:var(--uin27, #8a98ad);border:0;padding:6px 10px;cursor:pointer}.bd-vw button.on{background:var(--uic8_14_2, #4ea1ff);color:var(--uin7, #071322);font-weight:800}',
      '.bd-cd2{position:relative;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:6px;width:122px;padding:6px 7px 9px;border-radius:10px;background:linear-gradient(180deg,var(--uic9_6_0, #16284a),var(--uin8, #0d182c));border:1px solid var(--uic9_8_1, #2c4470);box-shadow:0 4px 12px #0008;transition:box-shadow .15s,transform .15s}.bd-pk:hover .bd-cd2{transform:translateY(-2px)}',
      '.bd-cd2 .bd-cp{position:absolute;top:-8px;left:8px;font-style:normal;font-size:9.5px;font-weight:800;border-radius:5px;padding:0 6px;line-height:15px;background:var(--uin14, #2c3d5c);color:#fff}.bd-cp.gk{background:var(--uic3_13_1, #b8860b)}.bd-cp.def{background:var(--uic9_11_2, #2f6fd0)}.bd-cp.mid{background:var(--uic5_13_1, #2fa36a)}.bd-cp.att{background:var(--uic1_12_2, #d0483f)}.bd-cp.meh{box-shadow:0 0 0 2px var(--uic3_16_1, #f0b04a)}.bd-cp.bad{box-shadow:0 0 0 2px var(--uic1_14_2, #ff5d6c)}',
      '.bd-ci{display:flex;flex-direction:column;min-width:0}.bd-ci b{font-size:12.5px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bd-ci s{font-size:10px;color:var(--uic1_16_1, #ff9a9a);text-decoration:none}',
      '.bd-cd2 .bd-r{top:-8px;right:6px}.bd-cd2 .bd-cd{top:6px;left:auto;right:-5px}.bd-cd2 .bd-j{top:-8px;left:auto;right:40px}.bd-cd2 .bd-in{bottom:auto;top:-8px;right:auto;left:44px}',
      '.bd-cb{position:absolute;left:8px;right:8px;bottom:3px;height:3px;border-radius:3px;background:#ffffff18;overflow:hidden}.bd-cb em{display:block;height:100%}',
      '.bd-dot{position:relative;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:9.5px;font-weight:800;color:#fff;background:var(--uin14, #2c3d5c);border:2px solid #ffffffcc;box-shadow:0 3px 8px #0008;transition:box-shadow .15s}.bd-dot.gk{background:var(--uic3_13_1, #b8860b)}.bd-dot.def{background:var(--uic9_11_2, #2f6fd0)}.bd-dot.mid{background:var(--uic5_13_1, #2fa36a)}.bd-dot.att{background:var(--uic1_12_2, #d0483f)}.bd-dot.meh{border-color:var(--uic3_16_1, #f0b04a)}.bd-dot.bad{border-color:var(--uic1_14_2, #ff5d6c)}.bd-dot .bd-cd{top:-2px;left:-6px}',
      // bench
      '.bd-bench{flex:none;max-height:38%;overflow:auto;scrollbar-width:thin;border:1px solid var(--uin12, #1d2c47);border-radius:14px;background:var(--uin8, #0d1627);padding:8px 10px}.bd-bh{display:flex;align-items:baseline;gap:10px;margin-bottom:6px}.bd-bh small{color:var(--mu,var(--uin27, #8a98ad));font-size:11.5px}.bd-bh em{font-style:normal;color:#fff;font-weight:800}',
      '.bd-bl{display:grid;grid-template-columns:1fr 1fr;gap:5px}',
      '.bd-bc{display:flex;align-items:center;gap:7px;padding:5px 8px;border-radius:10px;background:var(--uin10, #132039);border:1px solid var(--uic9_6_0, #1f3050);cursor:grab;user-select:none;touch-action:none;transition:background .15s,box-shadow .15s}.bd-bc:hover{background:var(--uic9_6_0, #18294a)}.bd-bc.inj{opacity:.55}',
      '.bd-bc>span:not(.bd-f){display:flex;flex-direction:column;min-width:0;flex:1}.bd-f{flex:none}.bd-bc b{font-size:12.5px;white-space:nowrap}.bd-bc small{font-size:10.5px;color:var(--mu,var(--uin27, #8a98ad))}.bd-bc small em{font-style:normal;font-weight:700}',
      '.bd-sn{font-style:normal;font-size:9.5px;font-weight:800;color:var(--uin26, #7f8ea6);width:18px}',
      '.bd-stars{display:inline-flex;font-size:11px;letter-spacing:-1px}.bd-stars i{font-style:normal;color:var(--uin16, #3a465a)}.bd-stars i.on{color:var(--uic3_18_1, #ffd75e)}.bd-stars i.half{background:linear-gradient(90deg,var(--uic3_18_1, #ffd75e) 50%,var(--uin16, #3a465a) 50%);-webkit-background-clip:text;background-clip:text;color:transparent}',
      // side
      '.bd-coach{display:flex;gap:9px;align-items:flex-start;background:linear-gradient(90deg,var(--uin9, #2a1430),var(--uin9, #131d31));border:1px solid #ff8fb055;border-radius:12px;padding:9px 11px}.bd-coach .av{width:30px;height:30px;border-radius:50%;flex:none;background:radial-gradient(circle at 35% 35%,var(--uic0_17_0, #ffc1d6),var(--uic10_14_2, #c76bff))}.bd-coach p{margin:0;font-size:13px;line-height:1.45}.bd-coach b{color:var(--uic0_16_1, #ff8fb0);margin-right:3px}',
      '.bd-ten{font:inherit;font-weight:800;font-size:13px;border:0;border-radius:10px;padding:9px;background:linear-gradient(90deg,var(--uic1_12_2, #d64545),var(--uic1_14_2, #ff6b6b));color:#fff;cursor:pointer;box-shadow:0 4px 14px #d6454555}',
      '.bd-side h4{margin:6px 0 0;font-size:13px;display:flex;align-items:baseline;gap:6px}.bd-side h4 small{font-weight:400;color:var(--mu,var(--uin27, #8a98ad));font-size:11px}',
      '.bd-recs{display:flex;flex-direction:column;gap:5px}.bd-rec{font:inherit;text-align:left;display:grid;grid-template-columns:1fr auto;gap:2px 8px;border:1px solid var(--uic9_7_1, #24406a);background:var(--uin10, #10213d);border-radius:10px;padding:7px 10px;color:var(--uin38, #e6eefa);cursor:pointer}.bd-rec:hover{background:var(--uic9_6_1, #163059);border-color:var(--uic8_14_2, #4ea1ff)}',
      '.bd-rec b{font-size:13px}.bd-rec span{grid-column:1;display:flex;flex-wrap:wrap;gap:4px}.bd-rec span i{font-style:normal;font-size:10.5px;background:#ffffff12;border-radius:6px;padding:1px 6px;color:var(--uin34, #c4d2e6)}.bd-rec span i.d{background:#d6454533;color:var(--uic1_17_1, #ffb3b3)}.bd-rec span i.w{background:#e08a1e33;color:var(--uic3_18_1, #ffd59a)}.bd-rec em{grid-row:1 / span 2;grid-column:2;align-self:center;font-style:normal;font-size:11px;font-weight:800;color:var(--uic8_14_2, #4ea1ff)}',
      '.bd-ws{display:flex;flex-direction:column;gap:3px}.bd-ws p{margin:0;font-size:12px;padding:4px 9px;border-radius:8px;background:#ffffff08;border-left:3px solid var(--uin21, #5b6b82)}.bd-ws p.d{border-color:var(--uic1_14_2, #ff5d6c);background:#ff5d6c12}.bd-ws p.w{border-color:var(--uic3_16_1, #f0b04a);background:#f0b04a10}.bd-ws p.o{border-color:var(--uic10_14_2, #c76bff);background:#c76bff12}.bd-ws p.g{border-color:var(--uic5_15_2, #3ccf7a);background:#3ccf7a12}',
      '.bd-str{display:flex;flex-direction:column;gap:5px;background:var(--uin8, #0e182a);border:1px solid var(--uin12, #1e2c45);border-radius:10px;padding:8px 10px}.bd-str>div{display:grid;grid-template-columns:34px 1fr 64px;align-items:center;gap:8px;font-size:12px}.bd-str b{text-align:right}.bd-str b small{font-size:10.5px}.bd-str .up{color:var(--uic5_15_2, #3ccf7a)}.bd-str .dn{color:var(--uic1_14_2, #ff6b6b)}',
      '.bd-sb{position:relative;height:10px;border-radius:6px;background:var(--uin11, #1a2740);overflow:hidden}.bd-sb em{position:absolute;left:0;top:0;bottom:0;border-radius:6px}.bd-sb em.a{background:#ffffff30}.bd-sb em.b{background:var(--uic8_14_2, #4ea1ff);height:5px;top:auto;transition:width .45s}.bd-sb em.b.up{background:var(--uic5_15_2, #3ccf7a)}.bd-sb em.b.dn{background:var(--uic1_14_2, #ff6b6b)}',
      '.bd-ops{display:flex;flex-direction:column;gap:4px}.bd-op{display:flex;align-items:center;gap:8px;font-size:12.5px;background:var(--uin10, #132039);border:1px solid var(--uic9_6_0, #1f3050);border-radius:9px;padding:5px 9px;animation:bdIn .3s ease-out}.bd-op span{flex:1}.bd-op button{background:none;border:0;color:var(--uin27, #8a98ad);cursor:pointer}.bd-op .o{color:var(--uic1_16_1, #ff9a9a)}.bd-op .i{color:var(--uic5_18_1, #8ff0b6)}@keyframes bdIn{from{opacity:0;transform:translateY(-4px)}}',
      '.bd-empty{margin:0;font-size:12px;color:var(--mu,var(--uin27, #8a98ad));line-height:1.5}',
      // table
      '.bd-t{width:100%;border-collapse:collapse;font-size:11.5px}.bd-t td.nm b{font-size:12px}.bd-t th{position:sticky;top:0;background:var(--uin9, #111d33);color:var(--uin27, #8a98ad);font-weight:600;font-size:11px;text-align:left;padding:5px 6px;cursor:pointer;white-space:nowrap;z-index:1}.bd-t th.on{color:#fff}.bd-t th.on::after{content:" ▼";font-size:8px}',
      '.bd-t td{padding:2px 6px;height:27px;border-top:1px solid var(--uin10, #16223a);white-space:nowrap}.bd-t tbody tr:nth-child(even) td{background:#ffffff04}.bd-t tr{cursor:grab}.bd-t tr:hover td{background:var(--uin10, #14233f)}.bd-t tr.sel td{background:#4ea1ff22}.bd-t tr.bn td{opacity:.88}.bd-t tr.bn:first-of-type td{border-top:2px solid var(--uin14, #2c3d5c)}',
      '.bd-t td.nm{text-align:left}.bd-t td.nm>div{display:flex;align-items:center;gap:6px}.bd-t td.nm span{display:flex;align-items:baseline;gap:6px}.bd-t td.nm small{font-size:10px;color:var(--uin26, #7f8ea6)}.bd-t .dim{color:var(--uin18, #4a5870)}',
      '.bd-tp{font-style:normal;font-size:10px;font-weight:800;border-radius:5px;padding:1px 6px;background:var(--uin14, #2c3d5c);color:#fff;display:inline-block;min-width:30px;text-align:center}.bd-tp.gk{background:var(--uic3_13_1, #b8860b)}.bd-tp.def{background:var(--uic9_11_2, #2f6fd0)}.bd-tp.mid{background:var(--uic5_13_1, #2fa36a)}.bd-tp.att{background:var(--uic1_12_2, #d0483f)}.bd-tp.b{background:var(--uin16, #3a465a)}.bd-tp.meh{box-shadow:0 0 0 2px var(--uic3_16_1, #f0b04a)}',
      '.bd-bar{display:inline-block;width:38px;height:6px;border-radius:4px;background:var(--uin11, #1a2740);overflow:hidden;vertical-align:middle;margin-right:5px}.bd-bar em{display:block;height:100%}',
      '.bd-sr{font-size:12px}.bd-sr.gg,.bd-sr.g{color:var(--uic5_15_2, #3ccf7a)}.bd-sr.o{color:var(--uic3_16_1, #f0b04a)}.bd-sr.r{color:var(--uic1_14_2, #ff6b6b)}',
      '.bd-tws{flex:none!important;max-height:56%}.bd-under{flex:1;min-height:0;display:flex;flex-direction:column;border-top:1px solid var(--uin12, #1d2c47);background:linear-gradient(180deg,var(--uin9, #0f1b30),var(--uin8, #0c1526))}',
      '.bd-uh{flex:none;display:flex;gap:4px;padding:8px 10px 0}.bd-uh button{font:inherit;font-size:12px;font-weight:700;border:0;border-radius:9px 9px 0 0;padding:7px 14px;background:transparent;color:var(--uin27, #8a98ad);cursor:pointer}.bd-uh button.on{background:var(--uic9_6_0, #16264a);color:#fff;box-shadow:inset 0 2px 0 var(--uic8_14_2, #4ea1ff)}',
      '.bd-ub{flex:1;min-height:0;overflow:auto;padding:10px 12px;background:#16264a55;scrollbar-width:thin}.bd-ub h5{margin:0 0 6px;font-size:12.5px}.bd-ub h5 small{font-weight:400;color:var(--uin27, #8a98ad);font-size:10.5px;margin-left:4px}.bd-note{font-size:10.5px;color:var(--uin24, #6f7f98);margin:6px 0 0}',
      '.bd-u-opp{display:grid;grid-template-columns:minmax(220px,32%) 1fr;gap:14px;height:100%}.bd-u-r{min-width:0;display:flex;flex-direction:column;gap:6px}',
      '.bd-opp{position:relative;min-height:280px;height:100%;border-radius:12px;overflow:hidden;background:repeating-linear-gradient(180deg,var(--uic10_5_0, #2a1c3f) 0 6.25%,var(--uic10_5_0, #251838) 6.25% 12.5%);box-shadow:inset 0 0 0 2px #ffffff1c}.bd-opp>i{position:absolute;border:2px solid #ffffff22;pointer-events:none}',
      '.bd-op2{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:1px}.bd-op2 .d{position:relative;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:8.5px;font-weight:800;color:#fff;background:var(--uic10_10_2, #7b3fd0);border:2px solid #fff9}.bd-op2.hot .d{background:var(--uic0_14_2, #ff4d6d);box-shadow:0 0 0 4px #ff4d6d44,0 0 16px var(--uic0_14_2, #ff4d6d)}.bd-op2 .bd-r{position:absolute;top:-7px;left:18px;right:auto;white-space:nowrap;font-size:9.5px;line-height:14px}.bd-op2 span{font-size:10.5px;font-weight:700;color:#fff;text-shadow:0 1px 2px #000;white-space:nowrap;display:flex;align-items:center}.bd-op2 .bd-cd{top:-2px;left:-5px;width:7px;height:9px}',
      '.bd-duels{display:flex;flex-direction:column;gap:4px}.bd-duel{display:grid;grid-template-columns:70px minmax(0,1fr) 46px minmax(0,1fr);align-items:center;gap:8px;padding:5px 8px;border-radius:9px;background:#ffffff07;border-left:3px solid var(--uin21, #5b6b82)}.bd-duel.g{border-color:var(--uic5_15_2, #3ccf7a)}.bd-duel.d{border-color:var(--uic1_14_2, #ff5d6c)}.bd-duel>em{font-style:normal;font-size:10.5px;color:var(--uin27, #8a98ad)}.bd-duel .l,.bd-duel .r{display:flex;flex-wrap:wrap;gap:4px 10px;min-width:0}.bd-duel .l{justify-content:flex-end}',
      '.bd-duel strong{text-align:center;font-size:11px;border-radius:7px;padding:2px 0;background:#ffffff10}.bd-duel strong.g{background:#3ccf7a26;color:var(--uic5_17_1, #7fe0a6)}.bd-duel strong.d{background:#ff5d6c26;color:var(--uic1_17_1, #ffb3b3)}.bd-du{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;white-space:nowrap}.bd-du .bd-r{position:static;font-size:9.5px;line-height:14px}.bd-du small{font-size:10px}.bd-cdi{display:inline-block;width:7px;height:10px;border-radius:1.5px}.bd-cdi.y{background:var(--uic3_18_2, #ffd43b)}',
      '.bd-thr{display:flex;flex-wrap:wrap;gap:6px}.bd-thr span{display:inline-flex;align-items:center;gap:6px;padding:5px 9px;border-radius:9px;background:#ff4d6d14;border:1px solid #ff4d6d40;font-size:12px}.bd-thr i{font-style:normal;font-weight:800;color:var(--uic0_16_1, #ff8fa3)}.bd-thr small{color:var(--uin27, #8a98ad);font-size:10.5px}.bd-thr .bd-r{position:static;font-style:normal}',
      '.bd-u-flow{display:grid;grid-template-columns:1.1fr 1fr;gap:16px}.bd-fbs{display:flex;gap:3px;height:130px;position:relative}.bd-fbs:before{content:"";position:absolute;left:0;right:0;top:50%;border-top:1px dashed var(--uin14, #2a3a55)}.bd-fbs:after{content:"";position:absolute;left:50%;top:0;bottom:0;border-left:1px dashed #ffffff22}.bd-fb{flex:1;display:flex;flex-direction:column}.bd-fb .u,.bd-fb .d{flex:1;display:flex}.bd-fb .u{align-items:flex-end}.bd-fb .d{align-items:flex-start}.bd-fb u{display:block;width:100%;border-radius:3px}.bd-fb .u u{background:linear-gradient(0deg,var(--uic9_12_2, #2f7de0),var(--uic8_14_2, #4ea1ff))}.bd-fb .d u{background:linear-gradient(180deg,var(--uic1_12_2, #d0483f),var(--uic1_14_2, #ff6b6b))}.bd-fb.fut{opacity:.25}',
      '.bd-fx{display:flex;justify-content:space-between;font-size:10px;color:var(--uin24, #6f7f98);margin:2px 0 8px}.bd-evs{display:flex;flex-wrap:wrap;gap:5px}.bd-evs span{font-size:11.5px;padding:3px 8px;border-radius:8px;background:#ffffff0a}.bd-evs span.us{background:#4ea1ff1f}.bd-evs b{margin-right:4px;color:var(--uin27, #8a98ad)}',
      '.bd-sr2{display:grid;grid-template-columns:40px 1fr 62px 1fr 40px;align-items:center;gap:6px;font-size:11.5px;margin-bottom:6px}.bd-sr2 em{font-style:normal;text-align:center;color:var(--uin27, #8a98ad);font-size:10.5px}.bd-sr2 b{text-align:center;color:var(--uin35, #c8d4e6)}.bd-sr2 b.w{color:#fff}.bd-sr2 span{height:7px;border-radius:4px;background:var(--uin11, #1a2740);display:flex;justify-content:flex-end;overflow:hidden}.bd-sr2 span i{display:block;background:var(--uic8_14_2, #4ea1ff)}.bd-sr2 span.t{justify-content:flex-start}.bd-sr2 span.t i{background:var(--uic1_14_2, #ff6b6b)}',
      '.bd-u-risk{display:grid;grid-template-columns:1.3fr 1fr;gap:18px}.bd-rk{display:flex;align-items:center;gap:7px;font-size:12px;padding:4px 0;border-bottom:1px solid #ffffff08}.bd-rk>small{color:var(--uin27, #8a98ad);font-size:10.5px;min-width:30px}.bd-rk em{font-style:normal;font-weight:800;font-size:11.5px}.bd-rk .pj{color:var(--uin27, #8a98ad)}',
      '.bd-rb{position:relative;flex:1;height:7px;border-radius:4px;background:var(--uin11, #1a2740)}.bd-rb i{display:block;height:100%;border-radius:4px}.bd-rb u{position:absolute;top:-3px;bottom:-3px;width:2px;background:#fff;border-radius:1px}',
      '.bd-tag2{margin-left:auto;font-size:10.5px;font-weight:700;border-radius:7px;padding:1px 7px}.bd-tag2.d{background:#ff5d6c26;color:var(--uic1_17_1, #ffb3b3)}.bd-tag2.w{background:#f0b04a26;color:var(--uic3_18_1, #ffd59a)}.bd-tag2.g{background:#3ccf7a26;color:var(--uic5_17_1, #7fe0a6)}',
      // v3 under panels: scoreboard heads, mirrored stats, narrower blocks
      
      '.bd-pd{padding:10px;border-radius:12px;background:linear-gradient(180deg,var(--uin10, #14223d),var(--uin9, #0f1a2e));border:1px solid var(--uic9_7_0, #23365a)}.bd-pdh{display:flex;align-items:center;gap:9px;position:relative}.bd-pdh .bd-f{width:42px;height:42px}.bd-pdh>div{display:flex;flex-direction:column;gap:1px;min-width:0}.bd-pdh b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bd-pdh small{font-size:10.5px;color:var(--uin27, #8a98ad)}.bd-pdt{position:absolute;top:-4px;right:0;font-style:normal;font-size:9.5px;font-weight:800;color:var(--uin7, #071322);background:var(--uic3_18_2, #ffd43b);border-radius:6px;padding:1px 6px}',
      '.bd-pds{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin:9px 0}.bd-pds>div{display:flex;flex-direction:column;align-items:center;padding:5px 2px;border-radius:8px;background:#ffffff08}.bd-pds b{font-size:13px}.bd-pds small{font-size:9.5px;color:var(--uin27, #8a98ad)}.bd-pd h5{margin:0 0 5px;font-size:11.5px}.bd-pfit{display:flex;gap:5px}.bd-pfit span{font-size:10.5px;font-weight:800;border-radius:6px;padding:2px 8px}.bd-pfit .g{background:#3ccf7a2e;color:var(--uic5_17_1, #7fe0a6)}.bd-pfit .o{background:#f0b04a2e;color:var(--uic3_18_1, #ffd59a)}.bd-pfit .r{background:#ff5d6c2e;color:var(--uic1_17_1, #ffb3b3)}',
      '.bd-vs{display:flex;align-items:center;justify-content:center;gap:10px;margin:0 auto 10px;max-width:520px;padding:6px 12px;border-radius:11px;background:linear-gradient(90deg,#2f7de033,var(--uin8, #0c1526) 42%,var(--uin8, #0c1526) 58%,#d0483f33);border:1px solid #ffffff12}.bd-vs span{flex:1;display:flex;align-items:center;gap:7px;min-width:0;font-size:12.5px}.bd-vs span.th{justify-content:flex-end}.bd-vs span b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bd-vs span.us b{color:var(--uic8_16_1, #9cc9ff)}.bd-vs span.th b{color:var(--uic1_17_1, #ffb0b0)}.bd-vs img{width:22px;height:22px;object-fit:contain}.bd-vs strong{font-size:16px;font-weight:900;padding:2px 10px;border-radius:8px;background:#000a;letter-spacing:1px}.bd-vs small{font-size:10px;color:var(--uin27, #8a98ad);white-space:nowrap}',
      '.bd-u-opp{grid-template-columns:minmax(200px,260px) minmax(0,640px)!important;height:auto!important;justify-content:center}.bd-opp{min-height:300px;height:300px}.bd-oshape{position:absolute;right:6px;bottom:6px;font-size:10.5px;font-weight:800;color:#fff;background:#0008;border-radius:6px;padding:1px 7px}',
      '.bd-duel{grid-template-columns:64px minmax(0,1fr) 92px minmax(0,1fr)!important}.bd-dm{display:flex;flex-direction:column;gap:3px;align-items:stretch}.bd-dm span{height:5px;border-radius:3px;background:var(--uic1_14_2, #ff6b6b);overflow:hidden}.bd-dm span i{display:block;height:100%;background:var(--uic8_14_2, #4ea1ff)}.bd-dm strong{padding:1px 0!important}',
      '.bd-o2{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:6px}.bd-ofacts{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}.bd-ofacts span{display:flex;flex-direction:column;align-items:center;padding:4px 2px;border-radius:8px;background:#ffffff08;font-size:9.5px;color:var(--uin27, #8a98ad)}.bd-ofacts b{font-size:14px;color:#fff}.bd-tip{font-size:11px;color:var(--uin35, #c8d4e6);margin:6px 0 0;padding:5px 8px;border-radius:8px;background:#3ccf7a14;border-left:3px solid var(--uic5_15_2, #3ccf7a)}.bd-thr{flex-direction:column}.bd-thr span{padding:3px 8px}',
      '.bd-u-flow{grid-template-columns:minmax(0,330px) minmax(0,330px) minmax(0,170px)!important;justify-content:center;gap:14px!important}.bd-fbs{height:110px}.bd-trend{display:flex;flex-wrap:wrap;gap:5px;font-size:10.5px}.bd-trend span{padding:2px 7px;border-radius:7px;background:#ffffff0a;color:var(--uin35, #c8d4e6)}.bd-trend span.g{background:#4ea1ff26;color:var(--uic8_16_1, #9cc9ff);font-weight:800}.bd-trend span.d{background:#ff5d6c26;color:var(--uic1_17_1, #ffb3b3);font-weight:800}',
      '.bd-sr3{display:grid;grid-template-columns:1fr 38px 64px 38px 1fr;align-items:center;gap:5px;font-size:11.5px;margin-bottom:5px}.bd-sr3 em{font-style:normal;text-align:center;color:var(--uin27, #8a98ad);font-size:10.5px;white-space:nowrap}.bd-sr3 b{text-align:center;color:var(--uin27, #8a98ad);font-weight:700}.bd-sr3 b.us{color:var(--uic8_16_1, #9cc9ff);font-weight:900}.bd-sr3 b.th{color:var(--uic1_17_1, #ffb0b0);font-weight:900}.bd-sr3 span{height:7px;border-radius:4px;background:var(--uin11, #1a2740);display:flex;overflow:hidden}.bd-sr3 span.bu{justify-content:flex-end}.bd-sr3 span.bu i{background:var(--uic8_14_2, #4ea1ff)}.bd-sr3 span.bt i{background:var(--uic1_14_2, #ff6b6b)}.bd-sr3 i{display:block}',
      '.bd-evl{display:flex;flex-direction:column;gap:3px}.bd-ev{display:flex;align-items:center;gap:6px;font-size:11.5px;padding:3px 7px;border-radius:7px}.bd-ev b{font-size:10.5px;color:var(--uin27, #8a98ad);min-width:26px}.bd-ev i{font-style:normal}.bd-ev.us{background:#4ea1ff1a;border-left:3px solid var(--uic8_14_2, #4ea1ff)}.bd-ev.th{background:#ff5d6c14;border-right:3px solid var(--uic1_14_2, #ff6b6b);flex-direction:row-reverse}',
      '.bd-u-risk{grid-template-columns:minmax(0,420px) minmax(0,360px)!important;justify-content:center}.bd-min{font-size:10.5px;font-weight:800;border-radius:6px;padding:1px 7px;background:#f0b04a26;color:var(--uic3_18_1, #ffd59a);min-width:34px;text-align:center}.bd-min.hot{background:var(--uic1_14_2, #ff5d6c);color:#fff}',
      // v4 polish: aligned table, panels that fill their space
      '.bd-t th,.bd-t td{text-align:center}.bd-t th:nth-child(2){text-align:left}.bd-t th:first-child,.bd-t td:first-child{width:44px}.bd-t td{height:26px}.bd-t td.nm b{font-size:12.5px}.bd-t td small{font-size:11px}.bd-t .bd-bar{width:46px}',
      '.bd-ub{display:flex;flex-direction:column;padding:10px 14px 12px}.bd-ub h5{font-size:13px;margin-bottom:8px}.bd-vs{max-width:none;width:100%;box-sizing:border-box;margin:0 0 10px;padding:7px 16px}.bd-vs span{font-size:13.5px;font-weight:700}.bd-vs strong{font-size:18px}.bd-vs img{width:26px;height:26px}',
      '.bd-u-opp,.bd-u-flow,.bd-u-risk{flex:1;min-height:0;align-items:stretch;justify-content:stretch!important}.bd-u-opp{grid-template-columns:minmax(220px,0.75fr) 2fr!important}.bd-opp{height:100%;min-height:260px}.bd-duel{padding:6px 10px}.bd-du{font-size:12.5px}',
      '.bd-u-flow{grid-template-columns:1.25fr 1.15fr 0.8fr!important;gap:18px!important}.bd-fl{display:flex;flex-direction:column;min-height:0}.bd-fbs{flex:1;height:auto;min-height:120px}.bd-trend{font-size:11.5px}.bd-trend span{padding:3px 9px}',
      '.bd-fs2{display:flex;flex-direction:column}.bd-sr3{flex:1;max-height:46px;margin:0;font-size:12.5px;grid-template-columns:1fr 44px 76px 44px 1fr}.bd-sr3 em{font-size:11.5px}.bd-sr3 span{height:9px}',
      '.bd-evl{min-height:0;overflow:auto}.bd-ev{font-size:12.5px;padding:5px 8px}.bd-ev.th{justify-content:flex-start}',
      '.bd-u-risk{grid-template-columns:1.2fr 1fr 1fr!important;gap:18px}.bd-u-risk>div{min-width:0}.bd-rk{font-size:12.5px;padding:5px 0}.bd-rk>b{min-width:78px}.bd-rk .bd-tag2{white-space:nowrap}',
      '.bd-side .bd-pd{flex:none}.bd-pds{grid-template-columns:repeat(3,1fr)}',
      // position grid: "+" cells appear only while a starter is dragged
      '.bd-cell{position:absolute;transform:translate(-50%,-50%);width:15%;height:7.5%;min-height:34px;border-radius:9px;border:2px dashed #ffffff40;background:#0c1a2c99;display:none;flex-direction:column;align-items:center;justify-content:center;gap:0;color:#ffffffaa;pointer-events:auto;z-index:1;transition:transform .12s,background .12s}.bd-pitch.grid .bd-cell{display:flex}.bd-cell b{font-size:18px;line-height:18px;font-weight:400}.bd-cell small{font-size:9.5px;font-weight:800;letter-spacing:.3px}',
      '.bd-cell.b-ST,.bd-cell.b-AM{border-color:#ffd43b99}.bd-cell.b-M{border-color:#3ccf7a99}.bd-cell.b-DM,.bd-cell.b-D{border-color:#ff6b6b99}.bd-cell.fit3{background:#3ccf7a33;border-style:solid;border-color:var(--uic5_15_2, #3ccf7a);color:#fff}.bd-cell.fit2{background:#f0b04a26}.bd-cell.hov{transform:translate(-50%,-50%) scale(1.12);background:#4ea1ff55;border-color:#fff;border-style:solid;color:#fff}',
      '.bd-pitch.grid .bd-pk:not(.lift){opacity:.55}.bd-pitch.grid .bd-pk.hov{opacity:1}.bd-arr path.mvp{stroke:var(--uic3_18_2, #ffd43b);stroke-dasharray:2 1.4}.bd-drag[data-to]::after{content:"→ " attr(data-to);position:absolute;left:50%;top:-22px;transform:translateX(-50%);font-size:11px;font-weight:800;color:var(--uin7, #071322);background:var(--uic3_18_2, #ffd43b);border-radius:6px;padding:1px 7px;white-space:nowrap}',
      '.bd-op.move{border-left-color:var(--uic3_18_2, #ffd43b)}',
      '.bd-slots{display:flex;align-items:center;gap:3px;padding:3px 4px 3px 9px;border-radius:10px;background:var(--uin8, #0b1424);border:1px solid var(--uin13, #233350)}.bd-slots small{font-size:11px;color:var(--uin27, #8a98ad);margin-right:3px}.bd-slots button{font:inherit;font-size:12.5px;font-weight:800;width:28px;height:26px;border-radius:7px;border:0;background:var(--uin10, #16233b);color:var(--uin35, #c8d4e6);cursor:pointer}.bd-slots button.on{background:var(--uic8_14_2, #4ea1ff);color:var(--uin7, #071322)}.bd-slots button.pend{background:var(--uic3_18_2, #ffd43b);color:var(--uin7, #071322);box-shadow:0 0 0 2px #ffd43b55}.bd-slots button:disabled{opacity:.4;cursor:default}.bd-op.slot{border-left-color:var(--uic3_18_2, #ffd43b)}',
      '.bd-ment{display:flex;align-items:center;gap:2px;padding:3px 4px 3px 9px;border-radius:10px;background:var(--uin8, #0b1424);border:1px solid var(--uin13, #233350)}.bd-ment small{font-size:11px;color:var(--uin27, #8a98ad);margin-right:4px}.bd-ment button{font:inherit;font-size:11px;font-weight:800;height:26px;padding:0 6px;border-radius:7px;border:0;background:var(--uin10, #16233b);color:var(--uin35, #c8d4e6);cursor:pointer}.bd-ment .m1,.bd-ment .m2{color:var(--uic8_16_1, #9cc9ff)}.bd-ment .m6,.bd-ment .m7{color:var(--uic1_17_1, #ffb0b0)}.bd-ment button.on{background:var(--uic8_14_2, #4ea1ff);color:var(--uin7, #071322)}.bd-ment button.pend{background:var(--uic3_18_2, #ffd43b);color:var(--uin7, #071322);box-shadow:0 0 0 2px #ffd43b55}.bd-ment button:disabled{opacity:.4;cursor:default}',
      '.bd-err{height:auto!important;max-width:720px;margin:auto}.bd-err pre{margin:14px 16px;padding:10px;border-radius:10px;background:#0008;color:var(--uic1_17_1, #ffb3b3);font-size:12px;white-space:pre-wrap}',
      // footer
      '.bd-ft{display:flex;align-items:center;gap:12px;padding:10px 16px;border-top:1px solid var(--uin13, #233350);background:var(--uin8, #0d1628)}.bd-help{font-size:11.5px;color:var(--mu,var(--uin27, #8a98ad))}.bd-help kbd,.bd-open kbd{font:inherit;font-size:10px;border:1px solid var(--uin16, #3a4a66);border-radius:4px;padding:0 4px}',
      '.bd-lock{font-size:11px;color:var(--uin27, #8a98ad);border:1px dashed var(--uin16, #3a4a66);border-radius:8px;padding:2px 8px}',
      '.bd-msg{margin-left:auto;font-size:12.5px;max-width:55%}.bd-msg p{margin:2px 0}.bd-msg .ok{color:var(--uic5_18_1, #8ff0b6)}.bd-msg .bad{color:var(--uic1_17_1, #ffb3b3)}.bd-msg ul{margin:2px 0;padding-left:18px}',
      '.bd-go{margin-left:auto;font:inherit;font-weight:800;font-size:14px;border:0;border-radius:11px;padding:10px 20px;background:linear-gradient(90deg,var(--uic8_14_2, #4ea1ff),var(--uic9_13_2, #6c8cff));color:var(--uin7, #071322);cursor:pointer;box-shadow:0 4px 16px #4ea1ff55}.bd-msg+.bd-go{margin-left:12px}.bd-go:disabled{opacity:.45;cursor:default;box-shadow:none}',
      '.bd-open{display:flex;align-items:center;gap:10px;padding:9px 12px;border:1px solid #4ea1ff55;border-radius:12px;background:linear-gradient(90deg,var(--uic9_5_0, #10264a),var(--card,var(--uin9, #121c2c)))}.bd-open span{font-size:12px;color:var(--mu,var(--uin27, #8a98ad));flex:1}',
      '@media (max-width:1500px){.bd-body{grid-template-columns:clamp(400px,34vw,520px) minmax(0,1fr)}.bd-side{grid-column:1 / -1;max-height:260px}}@media(max-width:1500px){.bd-hd,.bd-mt,.bd-ft{flex-wrap:wrap;gap:7px}.bd-hd{padding:8px 12px}.bd-body{grid-template-rows:minmax(550px,1fr) auto;overflow:auto}.bd-bench{max-height:calc(100% - 430px)}.bd-side>*{flex-shrink:0}}@media(max-width:900px){.bd-body{grid-template-columns:minmax(0,1fr);grid-template-rows:756px 390px auto;padding:8px}.bd-side{max-height:none}.bd-main .bd-pitch{min-height:600px}.bd-main .bd-bench{max-height:146px}.bd-mt{flex-basis:100%}.bd-ft{padding:8px}.bd-go{padding:8px 12px}.bd-pop .bd-pk .bd-f{width:42px;height:42px}.bd-vw,.bd-slots{flex-wrap:wrap}}'
    ].join('\n');
    document.head.appendChild(s);
  }

  Y.mods.board = { open: open, close: close, isOpen: function () { return B.open; }, _B: B, _fit: fit, _natural: natural };
})();
