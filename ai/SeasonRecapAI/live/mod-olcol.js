/* mod-olcol.js — col-one-v1 (jacob 12-11 "너무 기사 내용이 없는 거 아냐?" + "진짜 칼럼처럼, 반복되는 거 없이")
 * The words of FM Sports Daily, written without AI:
 *   story(c, M)  → the 1면 match report: lead, 흐름 by phase, 승부처, 숫자, 선수, 순위, 다음, quotes
 *   column(c, M) → the 5면 column: one columnist, one argument per issue (angle), a shape (opening → claim → evidence →
 *                  counter → verdict), callbacks to earlier matches and to what the column said before.
 * No repeats: M (kept per career by mod-outlets in localStorage 'yagobi.outlets.colmem') remembers every sentence part
 * it used, the last angles and shapes, and the column's own past claims. A part is not used again for WIN issues; an
 * angle not for 5, a shape not for 2. A match keeps the words it got the first time (M.done), so re-opening an issue
 * reads the same. Pure functions: no DOM, no storage; dev/checks/olcol_sim.js runs it over simulated seasons.
 */
(function () {
  'use strict';
  var WIN = 110, LONG = 110, AWIN = 5, SWIN = 2, KEEP = 14;  // M.n counts story + column, so 110 ≈ a 46-match season

  // ── Korean particles (names may be Latin: Wright이, Wood가) ──
  function jo(w, a, b) { var t = String(w == null ? '' : w), c = t.charCodeAt(t.length - 1); if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 ? a : b; if (/\d$/.test(t)) return /[013678]$/.test(t) ? a : b; return /(?:[lmn]|ng|[^aeiou][aeiou](?:tt?|ck|p))$/i.test(t) ? a : b; }
  function ro(w) { var t = String(w == null ? '' : w), c = t.charCodeAt(t.length - 1); if (c >= 0xAC00 && c <= 0xD7A3) { var j = (c - 0xAC00) % 28; return !j || j === 8 ? '로' : '으로'; } if (/\d$/.test(t)) return /[036]$/.test(t) ? '으로' : '로'; return /(?:[mn]|ng|[^aeiou][aeiou](?:tt?|ck|p))$/i.test(t) ? '으로' : '로'; }
  function P(w, pair) { if (pair === '로/으로' || pair === '으로/로') return ro(w); var ab = pair.split('/'); return jo(w, ab[0], ab[1]); }
  // '{opp:을/를} 꺾었다' → '밀월을 꺾었다'; '{n}' plain; missing value → the slot and its particle vanish
  function fill(t, V) { return String(t).replace(/\{\?\w+\}/g, '').replace(/\{(\w+)(?::([^}]+))?\}/g, function (m, k, pair) { var v = V[k]; if (v == null || v === '') return ''; return pair ? v + P(v, pair) : String(v); }).replace(/\s{2,}/g, ' ').trim(); }
  function hash(s) { s = String(s); var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  // lead-ins a number sentence can open with (blank = none); one use per column each
  var PRE0 = [''], PRE2 = ['', '', '', '', '', '', '', '참고로', '덧붙이면', '또 하나,', '여기에 더해'];   // col-real-v1
  var PRE = ['', '', '', '', '', '', '', '', '참고로', '덧붙이면', '한편', '그사이', '또 하나,', '하나 더 적자면', '여기에 더해'];
  var SPRE = ['', '', '', '', '', '', '', '', '', '', '이날', '기록상', '한편', '또', '경기 뒤 집계로는', '덧붙이면'];  // story-two-v1: the 1면's lead-ins
  function n1(x) { return (Math.round(x * 10) / 10).toFixed(1); }
  function n2(x) { return (Math.round(x * 100) / 100).toFixed(2); }

  // ── memory ──
  // again-v1 (PC 12-24): a match played again from a save can end with the same score, so its id is the same; the story then told the goals of
  // the first play. The goals a text was written from are kept beside it, and other goals (all with a minute) mean a new text.
  function again(M, id, c) {
    if (!goalsKnown(c) || !(c.goals || []).length) return;
    var sig = c.goals.map(function (e) { return e.m + (e.us ? '+' : '-') + (e.n || ''); }).sort().join(','), G = M.gs = M.gs || {};
    if (M.done[id] && G[id] && G[id] !== sig) { delete M.done[id]; M.dk = M.dk.filter(function (k) { return k !== id; }); if (id.charAt(0) === 'c') M.hist = M.hist.filter(function (h) { return h.id !== c.id; }); }
    G[id] = sig; Object.keys(G).forEach(function (k) { if (k !== id && !M.done[k]) delete G[k]; });
  }
  function mem(M) { M = M || {}; M.n = M.n || 0; M.used = M.used || {}; M.ang = M.ang || []; M.shp = M.shp || []; M.hist = M.hist || []; M.done = M.done || {}; M.dk = M.dk || []; return M; }
  // pick one entry of list (strings or functions of V) for slot; never one used in the last WIN issues while another is free
  function has(t, V) { var ok = true; String(t).replace(/\{\??(\w+)/g, function (m, k) { if (V[k] == null || V[k] === '' || (typeof V[k] === 'number' && isNaN(V[k]))) ok = false; }); return ok; }
  function picker(M, seed, ns) {
    var taken = {};
    var pk = function (slot, list, V) {
      if (!list || !list.length) return '';
      var okI = list.map(function (t, i) { return i; }).filter(function (i) { return !V || typeof list[i] !== 'string' || has(list[i], V); });
      if (!okI.length) return '';
      var best = [], oldest = Infinity, idOf = function (i) { return ns + slot + ':' + i; };
      okI.forEach(function (i) { var id = idOf(i); if (taken[id]) return; var u = M.used[id]; if (u == null || M.n - u > WIN) best.push(i); });
      if (!best.length) okI.forEach(function (i) { var id = idOf(i); if (taken[id]) return; var u = M.used[id] == null ? -1 : M.used[id]; if (u < oldest) { oldest = u; best = [i]; } else if (u === oldest) best.push(i); });
      if (!best.length) best = [okI[0]];
      var i = best[hash(seed + '|' + slot) % best.length], id = idOf(i); taken[id] = 1; M.used[id] = M.n;
      var x = list[i]; return typeof x === 'function' ? x(V) : V ? fill(x, V) : x;
    };
    // optional sentences (link words, asides, closers): each one at most once a season; '' entries are always free,
    // so when the season has used them all the column simply goes without
    pk.opt = function (slot, list, V) {
      var c = [], blank = 0; list.forEach(function (t, i) { if (!t) { blank++; return; } if (V && !has(t, V)) return; var id = ns + slot + ':' + i, u = M.used[id]; if (!taken[id] && (u == null || M.n - u > LONG)) c.push(i); });
      if (!c.length || hash(seed + '|s|' + slot) % 100 < 45) return ''; var k = hash(seed + '|o|' + slot) % c.length;  // used about every other issue, so the pool lasts the season
      var i = c[k], id = ns + slot + ':' + i; taken[id] = 1; M.used[id] = M.n; return V ? fill(list[i], V) : list[i];
    };
    // a number sentence: one of the phrasings × one of the lead-ins, the pair not repeated within a season
    pk.combo = function (slot, list, V, PR) { PR = PR || PRE;
      var okI = list.map(function (t, i) { return i; }).filter(function (i) { return !V || has(list[i], V); }); if (!okI.length) return '';
      var best = null, bu = Infinity; okI.forEach(function (i) { PR.forEach(function (p, j) { if (p && (taken['pre' + j] || taken.preMany)) return; var id = ns + slot + ':' + i + '/' + j, u = M.used[id]; u = u == null ? -1e9 : u; var ui = M.used[ns + slot + ':' + i]; ui = ui == null ? -1e9 : ui; var sc = u * 1000 + ui + (hash(seed + slot + i + '/' + j) % 997) / 1e4; if (sc < bu) { bu = sc; best = [i, j]; } }); });
      var i = best[0], j = best[1]; M.used[ns + slot + ':' + i + '/' + j] = M.n; M.used[ns + slot + ':' + i] = M.n; if (PR[j]) { taken['pre' + j] = 1; taken.preMany = 1; }
      return (PR[j] ? PR[j] + ' ' : '') + fill(list[i], V);
    };
    // head + tail: the PAIR is what a reader notices, so the least used pair wins (then the least used halves)
    var okIx = function (L, V) { return L.map(function (t, i) { return i; }).filter(function (i) { return !V || typeof L[i] !== 'string' || has(L[i], V); }); };
    var pair = function (slot, H, T, V, sep) {
      var hi = okIx(H, V), ti = okIx(T, V); if (!hi.length || !ti.length) return null;
      var best = null, bs = Infinity; hi.forEach(function (i) { ti.forEach(function (j) { var u = M.used[ns + slot + '.p:' + i + '/' + j], a = M.used[ns + slot + '.a:' + i], b = M.used[ns + slot + '.b:' + j]; u = u == null ? -1e9 : u; a = a == null ? -1e9 : a; b = b == null ? -1e9 : b; var sc = u * 1e3 + Math.max(a, b) + (hash(seed + slot + i + '/' + j) % 997) / 1e4; if (sc < bs) { bs = sc; best = [i, j]; } }); });
      var i = best[0], j = best[1]; M.used[ns + slot + '.p:' + i + '/' + j] = M.n; M.used[ns + slot + '.a:' + i] = M.n; M.used[ns + slot + '.b:' + j] = M.n;
      var h = V ? fill(H[i], V) : H[i], t = V ? fill(T[j], V) : T[j]; return (h + (h && t ? sep : '') + t).trim();
    };
    pk.two = function (slot, H, T, V) { var r = pair(slot, H, T, V, ' '); if (r != null) return r; var h = pk(slot + '.a', H, V), t = pk(slot + '.b', T, V); return (h + (h && t ? ' ' : '') + t).trim(); };
    // story-two-v1: facts in reading order; two neighbours often share one sentence (a joining clause + a closing one),
    // the rest stand alone with a lead-in now and then. Facts: { k, C: joining clauses ('…했고,'), F: sentences, solo }
    pk.facts = function (slot, facts, V) { taken.preMany = 0;
      var L = facts.filter(function (f) { return f && okIx(f.F, V).length; }), out = [], i = 0;
      while (i < L.length) { var a = L[i], b = L[i + 1], r = null;
        if (b && a.C && !a.solo && !b.solo && hash(seed + slot + a.k + b.k) % 5) r = pair(slot + '.' + a.k + '>' + b.k, a.C, b.F.filter(function (t) { return t.charAt(0) !== '!'; }), V, ' ');  // '!…' sentences never close a joined one
        if (r) { out.push(r); i += 2; } else { out.push(pk.combo(slot + '.' + a.k, a.F.filter(function (t) { return has(t, V); }).map(function (t) { return t.replace(/^!/, ''); }), V, SPRE)); i++; } }
      return out.filter(Boolean);
    };

    pk.many = function (slot, facts, V, n) { taken.preMany = 0; // facts: list of phrasing lists; keeps those whose values exist, least used first
      var ok = facts.map(function (ph, i) { ph = [].concat(ph); return { i: i, ph: ph.filter(function (t) { return has(t, V); }) }; }).filter(function (x) { return x.ph.length; });
      ok.sort(function (a, b) { var ua = M.used[ns + slot + '#' + a.i], ub = M.used[ns + slot + '#' + b.i]; ua = ua == null ? -1 : ua; ub = ub == null ? -1 : ub; return ua - ub || (hash(seed + slot + a.i) % 7) - (hash(seed + slot + b.i) % 7); });
      return ok.slice(0, n).sort(function (a, b) { return a.i - b.i; }).map(function (x, k) { M.used[ns + slot + '#' + x.i] = M.n; return pk.combo(slot + '.' + x.i, x.ph, V, k === 0 ? PRE0 : PRE2); });
    };
    return pk;
  }
  function prune(M) { // keep the part memory small: drop entries older than 3 windows
    var lim = M.n - LONG - 20; Object.keys(M.used).forEach(function (k) { if (M.used[k] < lim) delete M.used[k]; });
    if (M.hist.length > 60) M.hist = M.hist.slice(-60);
    while (M.dk.length > KEEP) delete M.done[M.dk.shift()];
  }

  // ── facts the words lean on ──
  function base(c) {
    var V = { club: c.club, opp: c.opp, gf: c.gf, ga: c.ga, sc: c.gf + '-' + c.ga, ha: c.home ? '홈' : '원정', where: c.home ? '안방' : '적지', comp: c.comp || '리그' };
    var st = c.st || {};
    ['sh', 'osh', 'sot', 'osot', 'pass', 'opass', 'cor', 'ocor'].forEach(function (k) { if (st[k] != null) V[k] = st[k]; }); if (st.pos != null) { V.poss = st.pos; V.oposs = st.opos; }
    if (st.xg != null) V.xg = n2(st.xg); if (st.oxg != null) V.oxg = n2(st.oxg);
    if (c.star) { V.star = c.star.n; V.sr = n1(c.star.r); V.spos = c.star.pos || ''; }
    if (c.worst) { V.worst = c.worst.n; V.wr = n1(c.worst.r); }
    if (c.gk) { V.gk = c.gk.n; V.gkr = c.gk.r != null ? n1(c.gk.r) : ''; }
    var t = c.table || {};
    if (t.pos) { V.pos = t.pos; V.pts = t.pts; V.played = t.played; V.size = t.size; V.safe = t.safe ?? t.size - 3; }
    if (t.leader) V.leader = t.leader;
    if (t.gap != null) V.gap = Math.abs(t.gap);
    if (t.won != null) { V.won = t.won; V.drawn = t.drawn; V.lost = t.lost; V.sgf = t.gf; V.sga = t.ga; }
    if (c.oppPos) V.oppPos = c.oppPos;
    if (c.next) { V.next = c.next.opp; V.nha = c.next.home ? '홈' : '원정'; V.ndate = c.next.md || ''; if (c.next.pos) V.npos = c.next.pos; }
    if (c.att) V.att = Number(c.att).toLocaleString('en-US');
    V.run = c.winRun || 0; V.unb = c.unb || 0;
    return V;
  }
  function goalsKnown(c) { var g = c.goals || []; return g.length === c.gf + c.ga && g.every(function (e) { return e.m != null; }); }
  function scoreAfter(goals, upto) { var a = 0, b = 0; goals.forEach(function (e) { if (e.m <= upto) { if (e.us) a++; else b++; } }); return [a, b]; }
  function decisive(c) { // the goal after which the winner led for good
    if (!goalsKnown(c) || c.gf === c.ga) return null; var g = c.goals.slice().sort(function (a, b) { return a.m - b.m; }), a = 0, b = 0, last = null, win = c.gf > c.ga;
    g.forEach(function (e) { if (e.us) a++; else b++; var lead = win ? a - b : b - a; if (lead === 1 && ((win && e.us) || (!win && !e.us))) last = e; if (lead <= 0) last = null; });
    return last;
  }
  function recentOf(c) { return (c.recent || []).filter(function (g) { return g && g.gf != null; }); }
  function topScorer(c) { var s = (c.squad || []).filter(function (p) { return p.goals > 0; }).sort(function (a, b) { return b.goals - a.goals; }); return s[0] || null; }

  // ══ 1면 report ══
  // Sentences are built from two halves (pk.two) where a slot comes back every match (lead, half time, numbers, table),
  // so the same skeleton returns only when both halves line up again.
  function story(c, M) {
    M = mem(M); var id = 'r|' + c.id; again(M, id, c); if (M.done[id]) return M.done[id];
    M.n++; var pk = picker(M, c.id, 'r.'), V = base(c), S = [], W = c.res, lead = [];
    var gk = goalsKnown(c), goals = gk ? c.goals.slice().sort(function (a, b) { return a.m - b.m; }) : [], dec = decisive(c);
    V.res = W === 'W' ? '승리' : W === 'L' ? '패배' : '무승부'; V.diff = Math.abs(c.gf - c.ga);
    if (dec) { V.dm = dec.m; V.dn = dec.n; }
    var sco = (c.scorers || []).map(function (s) { return s.n; }); if (sco.length) V.scs = sco.slice(0, 3).join(', ');
    // ── lead: what happened + why it matters ──
    lead.push(pk.two('ld', ['{md} {ha}에서 열린 {opp}전에서', '{ha} 경기로 치른 {opp}전에서', '{where}에서 {opp:을/를} 상대한 경기에서', '{att}명이 지켜본 {opp}전에서', '{comp} {played}번째 경기, {opp}전에서', '이번 주 {opp}전에서', '{opp:을/를} 맞은 {md} 경기에서', '{ha}에서 치른 {played}라운드 {opp}전에서'],
      W === 'W' ? ['{club:이/가} {sc} 승리를 거뒀다.', '{club:이/가} 웃었다(최종 점수 {sc}).', '{club:이/가} {sc} 승리로 승점 3을 더했다.', '{club:이/가} {sc:로/으로} 이기며 미소를 지었다.', '{club:은/는} {sc:로/으로} 이겨 승점 3을 챙겼다.', '{gf}-{ga} 승리라는 결과를 가져왔다.', '{club:이/가} {gf}골을 넣고 {ga}골만 내주며 이겼다.', '{club:이/가} {sc:로/으로} 승리했다.']
        : W === 'L' ? ['{club:은/는} {sc:로/으로} 졌다.', '{club:이/가} {gf}-{ga} 패배를 안았다.', '{club:은/는} 승점을 하나도 얻지 못했다({sc}).', '결과는 {gf}-{ga} 패배였다.', '{club:은/는} {ga}골을 내주며 무릎을 꿇었다({gf}-{ga}).', '{club:은/는} {sc:로/으로} 고개를 숙였다.', '{club:은/는} 빈손으로 돌아섰다({sc}).', '{club:은/는} {sc} 패배를 받아 들었다.']
        : ['{club:은/는} {sc:로/으로} 비겼다.', '승부는 {gf}-{ga} 무승부로 끝났다.', '{club:은/는} 승점 1을 나눠 가졌다({gf}-{ga}).', '양 팀은 {sc:로/으로} 승부를 가리지 못했다.', '결과는 {gf}-{ga}, 무승부였다.', '{club:은/는} {sc:로/으로} 승점 1을 챙겼다.', '두 팀은 {sc:로/으로} 사이좋게 승점을 나눴다.'], V));
    var why = [];
    if (W === 'W' && c.wless > 0) { V.wl = c.wless; why = ['{wl}경기 만의 승리다.', '{club:이/가} 이긴 것은 {wl}경기 만이다.', '승리 없이 보낸 시간이 {wl}경기 만에 끝났다.', '{wl}경기 만에 승점 3을 손에 넣었다.']; }   // flow-fix-v1: the 1면 lead says how long the win took, from the results list
    else if (W === 'W' && c.wless < 0) why = ['오래 기다린 승리다.', '긴 무승이 오늘 끝났다.', '한동안 없던 승리가 돌아왔다.'];
    else if (W === 'W' && V.run >= 3) why = ['{run}연승, 흐름이 이어지고 있다.', '이로써 연승은 {run}경기로 늘었다.', '{run}경기 연속 승리, 상승세가 뚜렷하다.', '{run}연승을 달린 {club:은/는} 이제 쫓기는 쪽이 아니라 쫓는 쪽이다.', '연승 숫자는 이제 {run}.', '이기는 습관이 붙었다. {run}연승이다.', '{run}경기째 승리가 이어졌다.', '{club}의 연승 행진은 {run}경기까지 왔다.'];
    else if (W !== 'L' && V.unb >= 4) why = ['{unb}경기째 지지 않았다.', '무패 기록은 {unb}경기로 늘었다.', '최근 {unb}경기 동안 패배를 모른다.', '지지 않는 경기가 {unb}경기째 이어졌다.', '패배 없는 {unb}경기, 쉽게 지지 않는 팀이 됐다.', '{club:은/는} {unb}경기 연속 무패를 이어 갔다.'];
    else if (V.pos === 1) why = ['{club:은/는} 여전히 순위표 맨 위다.', '선두 자리는 그대로다.', '1위는 지켰다.', '맨 위 자리는 이번 주에도 {club}의 것이다.', '선두 경쟁에서 한 걸음도 물러서지 않았다.', '순위표 첫 줄의 이름은 바뀌지 않았다.'];
    else if (V.pos && V.size && V.pos > V.safe) why = ['강등권({pos}위)에서 맞은 경기라 결과의 무게가 남달랐다.', '{pos}위, 강등권에서 벗어나는 일이 급하다.', '순위는 {pos}위, 바닥에서 버티는 싸움이 이어진다.', '{pos}위에서 보내는 한 주는 길다.', '잔류 경쟁 한복판, {pos}위에서 치른 경기였다.', '{club}의 자리는 여전히 {pos}위, 아래쪽이다.'];
    else if (dec && W === 'W') why = ['결승골의 주인공은 {dn:이었다/였다}.', '승점 3은 {dn}의 발끝에서 나왔다.', '이날의 주인공은 결승골을 넣은 {dn:이었다/였다}.', '{dn:이/가} 해결사로 나섰다.', '결승골 기록지에는 {dn}의 이름이 적혔다.'];
    else if (W === 'L') why = ['분위기를 바꿀 계기가 필요해졌다.', '다음 경기까지 숙제가 생겼다.', '내용보다 결과가 더 아픈 하루였다.', '돌아가는 길이 길게 느껴질 패배였다.', '라커룸이 조용했을 하루다.', '훈련장에서 할 말이 많아졌다.', '승점 없이 돌아선 발걸음이 무거웠다.', '이번 주 영상 분석은 길어질 것이다.'];
    else why = ['{club:은/는} {pos}위(승점 {pts})에 자리했다.', '순위는 {pos}위다.', '승점은 {pts:이/가} 됐다.', '이 결과로 {club}의 승점은 {pts}.', '순위표에서 {club}의 자리는 {pos}위.', '승점 {pts}, 순위는 {pos}위로 정리됐다.'];
    var w1 = pk('why', why, V); if (w1) lead.push(w1);
    S.push({ k: 'lead', h: '', p: [lead.join(' ')] });
    // ── 흐름: phase by phase from the goal minutes ──
    var flow = [];
    if (c.ai && c.ai.text) {
      flow = String(c.ai.text).split(/(?<=[.!?다요])\s+/).reduce(function (acc, s) { var l = acc[acc.length - 1]; if (!l || l.length > 140) acc.push(s); else acc[acc.length - 1] = l + ' ' + s; return acc; }, []).slice(0, 4);
    } else if (gk && goals.length) {
      var ht = scoreAfter(goals, 45), fh = goals.filter(function (e) { return e.m <= 45; }), sh = goals.filter(function (e) { return e.m > 45; });
      var line = function (e) {
        var before = scoreAfter(goals, e.m - 0.5), same = goals.filter(function (g) { return g.m === e.m; }).indexOf(e); if (same > 0) { before = scoreAfter(goals.filter(function (g) { return g !== e && (g.m < e.m || goals.indexOf(g) < goals.indexOf(e)); }), 999); }
        var a = before[0] + (e.us ? 1 : 0), b = before[1] + (e.us ? 0 : 1), U = { m: e.m, n: e.n, opp: c.opp, club: c.club, s: a + '-' + b, early: e.m <= 15 ? 1 : '', late: e.m >= 80 ? 1 : '' };
        if (e.og) return pk(e.us ? 'ogu' : 'ogt', e.us ? ['{m}분에는 상대 자책골까지 나왔다({s}).', '{m}분, {opp} 수비가 걷어 낸 공이 자기 골문으로 들어갔다({s}).', '행운도 따랐다. {m}분 상대 자책골({s}).'] : ['{m}분, 불운한 자책골로 한 골을 내줬다({s}).', '{m}분, 걷어 내려던 공이 우리 골문으로 향했다({s}).', '{m}분 자책골은 뼈아팠다({s}).'], U);
        if (e.us) {
          if (before[0] === 0 && before[1] === 0) return pk.two('fg', ['{m}분,', '경기 시작 {m}분 만에', '{m}분이 지났을 때', '시계가 {m}분을 가리킬 때', '먼저 웃은 쪽은 {club}, {m}분', '첫 골이 나온 건 {m}분,', '팽팽하던 0의 균형이 깨진 건 {m}분,', '{m}분, 기다리던 순간에'], ['{n:이/가} 선제골을 넣었다.', '{n:이/가} 먼저 골망을 흔들었다.', '{n}의 발끝에서 첫 골이 나왔다.', '{n:이/가} 균형을 깼다.', '{n:이/가} 상대 골문을 열었다.', '{n}의 슈팅이 골라인을 넘었다.', '{n:이/가} 첫 골의 주인공이 됐다.'], U);
          if (before[0] < before[1] && a === b) return pk.two('eq', ['{m}분,', '끌려가던 {m}분,', '{m}분에 드디어', '포기하지 않은 끝에 {m}분,'], ['{n:이/가} 동점골을 터뜨렸다({s}).', '{n:이/가} 흐름을 돌려놓았다({s}).', '{n}의 한 방으로 다시 균형이 맞았다({s}).', '{n:이/가} 점수를 원점으로 돌렸다({s}).'], U);
          if (a > b && before[0] === before[1]) return pk.two('go', ['{m}분,', '팽팽하던 {m}분,', '{m}분에 다시'], ['{n:이/가} 다시 앞서가는 골을 넣었다({s}).', '{n:이/가} 리드를 되찾아 왔다({s}).', '{n}의 골로 다시 앞섰다({s}).', '{n:이/가} 저울을 다시 기울였다({s}).'], U);
          if (a < b) return pk.two('cl', ['{m}분,', '{m}분에는', '추격의 불씨는 {m}분,', '포기하지 않던 {m}분,'], ['{n:이/가} 한 골을 만회했다({s}).', '{n:이/가} 추격골을 넣었다({s}).', '{n}의 골로 한 골 차가 됐다({s}).', '{n:이/가} 따라가는 골을 넣었다({s}).'], U);
          return pk.two('ex', ['{m}분에는', '{m}분,', '기세를 탄 {club:은/는} {m}분에', '쐐기를 박듯 {m}분,'], ['{n:이/가} 격차를 벌렸다({s}).', '{n:이/가} 한 골을 보탰다({s}).', '{n}의 골로 점수는 {s:이/가} 됐다.', '{n:이/가} 추가골을 넣었다({s}).', '{n:이/가} 골 맛을 봤다({s}).'], U);
        }
        if (before[0] === 0 && before[1] === 0) return pk.two('of', ['{m}분,', '불의의 일격은 {m}분,', '{m}분이 되자', '경기가 꼬인 건 {m}분,', '{m}분, 방심한 사이'], ['먼저 실점했다({s}).', '{opp:이/가} 먼저 앞서갔다({s}).', '{opp}의 선제골이 터졌다({s}).', '우리 골문이 먼저 열렸다({s}).'], U);
        if (a === b) return pk.two('oeq', ['{m}분,', '리드는 {m}분까지였다.', '{m}분에는', '잠잠하던 {m}분,'], ['{opp:이/가} 따라붙었다({s}).', '동점골을 내주며 다시 원점이 됐다({s}).', '{opp:이/가} 균형을 맞췄다({s}).', '실점으로 다시 같은 출발선에 섰다({s}).'], U);
        if (b > a && before[0] === before[1]) return pk.two('ogo', ['{m}분,', '{m}분에는', '균형은 {m}분에 깨졌다.', '팽팽하던 {m}분,'], ['{opp:이/가} 다시 앞서갔다({s}).', '리드를 빼앗겼다({s}).', '저울이 {opp} 쪽으로 기울었다({s}).', '{opp}에게 다시 골을 내줬다({s}).'], U);
        if (a > b) return pk.two('ocl', ['{m}분,', '{m}분에는', '한숨 돌리려던 {m}분,', '{m}분, 방심한 틈에'], ['한 골을 내줬다({s}).', '{opp:이/가} 추격골을 넣었다({s}).', '실점으로 한 골 차로 좁혀졌다({s}).', '{opp:이/가} 한 골을 따라왔다({s}).'], U);
        return pk.two('ox', ['{m}분,', '{m}분에는', '버티던 {m}분,', '{m}분에 또'], ['{opp:이/가} 한 골을 더했다({s}).', '실점으로 점수는 {s:이/가} 됐다.', '또 한 골을 내줬다({s}).', '추가 실점까지 나왔다({s}).', '{opp:이/가} 격차를 벌렸다({s}).'], U);
      };
      var p1 = fh.length ? fh.map(line) : [pk('fh0', ['전반 45분은 서로를 재는 시간이었다. 골은 나오지 않았다.', '전반은 득점 없이 끝났다.', '첫 45분 동안 양 팀 골키퍼는 크게 바쁘지 않았다.', '전반엔 결정적인 장면이 손에 꼽을 정도였다.', '탐색전이 길었다. 전반 스코어는 0-0.', '전반 내내 중원 싸움만 이어졌다.'], V)];
      var HV = { a: ht[0], b: ht[1], club: c.club, opp: c.opp };
      if (fh.length) p1.push(ht[0] === ht[1] ? pk.two('ht', ['하프타임 점수는 {a}-{b:이었고/였고},', '전반은 {a}-{b:로/으로} 끝났고,', '{a}-{b}, 균형 속에 전반이 끝났고,', '전반 45분이 {a}-{b:로/으로} 지나갔고,'], ['승부는 후반으로 넘어갔다.', '라커룸에서의 15분이 중요해졌다.', '누구도 앞서지 못했다.', '진짜 승부는 후반에 기다리고 있었다.'], HV)
        : ht[0] > ht[1] ? pk.two('htw', ['{club:은/는} {a}-{b:로/으로} 앞선 채 라커룸에 들어갔고,', '전반이 끝났을 때 전광판은 {a}-{b:이었고/였고},', '전반을 {a}-{b:로/으로} 마쳤고,', '{a}-{b} 리드 속에 전반이 끝났고,'], ['흐름은 {club} 쪽이었다.', '후반은 지키는 싸움이 될 터였다.', '절반은 해냈다.', '남은 45분이 관건이었다.', '라커룸 분위기는 밝았을 것이다.'], HV)
        : pk.two('htl', ['전반은 {a}-{b:로/으로} 뒤진 채 끝났고,', '{a}-{b}, 쫓아가는 입장으로 후반을 맞았고,', '하프타임 전광판은 {a}-{b:이었고/였고},', '전반을 {a}-{b:로/으로} 마쳤고,'], ['후반에 뭔가 바꿔야 했다.', '갈 길이 멀었다.', '라커룸이 조용했을 것이다.', '후반 45분에 모든 걸 걸어야 했다.'], HV));
      var p2 = sh.length ? sh.map(line) : [pk.two('sh0', ['후반에는 골이 나오지 않았다.', '후반 45분은 지키는 쪽과 두드리는 쪽의 싸움이었다.', '후반 들어 경기는 조용해졌다.', '후반엔 양 팀 모두 신중했다.'], ['전반의 점수가 그대로 끝까지 갔다.', '점수는 바뀌지 않았다.', '더 이상의 골은 없었다.', '전광판은 그대로였다.'], V)];
      if (sh.length && sh[sh.length - 1].m >= 85) p2.push(pk.opt('lt', ['마지막 골은 종료 직전에 나왔다.', '경기는 끝까지 예측할 수 없었다.', '마지막 5분이 이 경기의 하이라이트였다.', '끝날 때까지 끝난 게 아니었다.', '종료 휘슬 직전까지 숨 돌릴 틈이 없었다.', '마지막 장면까지 눈을 뗄 수 없었다.'], V));
      if (W === 'W' && c.ga === 0) p2.push(pk.opt('shc', ['마지막 휘슬까지 골문은 닫혀 있었다.', '{gk:은/는} 끝까지 무실점을 지켜 냈다.', '무실점은 덤이었다.', '실점은 없었다.', '뒷문은 끝까지 잠겨 있었다.', '{gk}의 장갑은 오늘 한 번도 공을 놓치지 않았다.', '클린시트까지 챙겼다.'], V));
      flow = [p1.join(' '), p2.join(' ')];
    } else {
      var FX = {}; Object.keys(V).forEach(function (k) { FX[k] = V[k]; }); if (V.poss != null) FX[V.poss >= 50 ? 'pmore' : 'pless'] = 1;
      flow = gk ? [pk.two('fl0', ['90분 동안 골은 나오지 않았다.', '전광판은 끝까지 0-0이었다.', '양 팀 모두 골문을 열지 못했다.', '득점 없이 끝난 90분이었다.', '휘슬이 울릴 때까지 숫자는 움직이지 않았다.'],
        ['점유율 {poss}%의 {club:은/는} 공을 더 오래 가졌지만 마지막 패스가 없었다.{?pmore}', '{club:은/는} 점유율 {poss}%로 공을 내주고 역습을 노렸다.{?pless}', '슈팅 {sh}-{osh}, 어느 쪽도 결정적이지 못했다.', '골키퍼 두 명이 가장 바빴다.', '중원 싸움이 길었고 박스 안 장면은 드물었다.', '양 팀 수비가 먼저 웃은 경기였다.'], FX),
        pk.opt('fl0b', ['전반은 서로를 재는 시간이었고, 후반엔 조금 더 문이 열렸지만 거기까지였다.', '후반 막판 몇 번의 기회가 있었지만 마무리가 없었다.', '경기 내내 한 골이 무거워 보였다.', '하이라이트 영상은 짧을 것이다.'], FX)].filter(Boolean)
        : (function () { // opp-time-v1 (PC 6.0.8 O11: the box showed Iovu 41' while this said '골 시간 기록이 없어'): the goals whose minute is known, in order, then one honest line for the rest
          var kn = (c.goals || []).filter(function (e) { return e.m != null; }).sort(function (a, b) { return a.m - b.m; });
          if (!kn.length) return [pk('fl1', ['경기 기록은 많지 않지만, 흐름은 결과가 말해 준다.', '골 시간 기록이 없어 흐름은 결과로만 남는다.', '세부 기록은 비어 있지만 점수가 많은 걸 말해 준다.'], V)];
          var t = kn.map(function (e) { var U = { m: e.m, n: e.n, opp: c.opp, club: c.club };
            return e.og ? pk(e.us ? 'pgou' : 'pgot', e.us ? ['{m}분에는 상대 자책골이 나왔다.'] : ['{m}분에는 자책골로 실점했다.'], U)
              : e.us ? pk('pgu', ['{m}분, {n:이/가} 골을 넣었다.', '{m}분에 {n}의 골이 나왔다.', '{n:은/는} {m}분에 골망을 흔들었다.'], U)
              : pk('pgt', ['{m}분, {opp}에 골을 내줬다.', '{m}분에는 {opp:이/가} 골을 넣었다.', '{m}분에 실점이 나왔다.'], U); });
          if (kn.length < c.gf + c.ga) t.push(pk('pgx', ['나머지 골의 시간은 기록에 남지 않았다.', '다른 골의 시간은 경기 기록에 없다.'], V));
          return [t.join(' ')]; })();
    }
    S.push({ k: 'flow', h: pk('h1', ['경기 흐름', '90분의 흐름', '전반과 후반', '이렇게 흘렀다', '흐름']), p: flow });
    // ── 승부처 ──
    var turn = [];
    if (dec) {
      var U2 = { m: dec.m, n: dec.n, opp: c.opp, club: c.club };
      turn.push(dec.us ? pk.two('dw', ['승부를 가른 건 {m}분 {n}의 골이었고,', '결승골은 {m}분에 나왔고,', '{m}분 {n}의 골이 결승골이 됐고,', '이날의 정답은 {m}분 {n}의 발끝에 있었고,', '돌아보면 {m}분이 승부처였고,', '{m}분, {n:이/가} 균형을 깨뜨렸고,', '{n}의 {m}분 골이 결국 결승골이었고,', '{m}분 {n}의 한 방이 승점 3을 가져왔고,'], ['그 뒤로 {club:은/는} 한 번도 리드를 내주지 않았다.', '이후 {opp:은/는} 끝내 답을 찾지 못했다.', '{opp:은/는} 그 골 이후 급해졌다.', '그 골이 경기의 무게를 바꿨다.', '남은 시간은 지키는 쪽과 쫓는 쪽의 싸움이었다.', '{opp}의 반격은 거기서 힘을 잃었다.', '경기의 결말은 그때 정해졌다.'], U2)
        : pk.two('dl', ['결국 {m}분 실점이 결정타가 됐고,', '{m}분에 내준 골을 끝내 되돌리지 못했고,', '{m}분, 그 한 장면이 승점을 가져갔고,', '돌아보면 {m}분이 갈림길이었고,', '{m}분의 실점이 끝내 무거웠고,', '{m}분에 허용한 골이 결승골로 남았고,'], ['그 뒤로 반격은 번번이 막혔다.', '만회할 시간은 충분했지만 마무리가 없었다.', '집중력이 흔들린 대가였다.', '이후 {club:은/는} 끝내 따라붙지 못했다.', '남은 시간 동안 {opp:은/는} 문을 걸어 잠갔다.', '그 골 뒤로 경기는 {opp}의 속도로 흘렀다.'], U2));
    } else if (W === 'D') turn.push(pk.two('dd', ['누구도 결정타를 날리지 못했고,', '양 팀 모두 이길 장면이 한 번씩 있었지만', '승부처라 할 장면은 없었고,', '어느 쪽도 상대를 무너뜨릴 한 방이 없었고,', '두 팀 모두 마지막 한 끗이 모자랐고,'], ['승점 1이 공평해 보이는 경기였다.', '끝까지 팽팽했다.', '비기고도 아쉬움이 남았을 경기다.', '승점은 사이좋게 나뉘었다.', '휘슬이 울릴 때까지 저울은 움직이지 않았다.'], V));
    if (V.osot != null && c.ga === 0 && V.osot >= 3) turn.push(pk.opt('sv', ['상대 유효 슈팅 {osot}개를 모두 막아 낸 {gk}의 공도 컸다.', '{gk:은/는} 유효 슈팅 {osot}개를 전부 걷어 냈다.', '골문 앞에는 {gk:이/가} 있었다. 유효 슈팅 {osot}개, 실점 0.', '{osot}번의 유효 슈팅이 모두 {gk}의 손에 걸렸다.', '{gk:이/가} 막아 낸 유효 슈팅만 {osot}개였다.'], V));
    if (V.sot != null && W !== 'W' && V.sot >= 5 && c.gf <= 1) turn.push(pk.opt('ms', ['유효 슈팅 {sot}개에 골은 {gf}골, 마무리가 아쉬웠다.', '골문으로 향한 슈팅이 {sot}개나 됐지만 결과는 {gf}골이었다.', '{sot}번 골문을 겨냥하고도 {gf}골. 결정력이 문제였다.', '유효 슈팅 {sot}개를 만들고도 골은 {gf}골에 그쳤다.', '골문은 {sot}번 두드렸지만 열린 건 {gf}번이었다.'], V));
    if (turn.length) S.push({ k: 'turn', h: pk('h2', ['승부처', '결정적 장면', '이 경기의 한 장면', '갈림길', '승부를 가른 것']), p: [turn.join(' ')] });
    // ── 숫자 · 선수 · 순위 (story-two-v1: facts in reading order, neighbours often joined into one sentence) ──
    var X = {}; Object.keys(V).forEach(function (k) { X[k] = V[k]; });
    if (X.sh != null && X.osh != null) { if (X.sh >= X.osh + 4) X.shHi = 1; else if (X.osh >= X.sh + 4) X.shLo = 1; else X.shEv = 1; }
    if (X.xg != null) { var dx = c.gf - Number(X.xg); if (dx <= -0.8) X.xgU = 1; else if (dx >= 0.8) X.xgO = 1; else X.xgE = 1; }
    if (X.poss != null) { if (X.poss >= 56) X.pHi = 1; else if (X.poss <= 44) X.pLo = 1; else X.pEv = 1; }
    var nf = [
      { k: 'sh', C: ['슈팅은 {sh}대 {osh:이었고/였고},', '{club:은/는} 슈팅 {sh}개를 때렸고,', '{sh}번의 슈팅 가운데 {sot}개가 골문으로 향했고,', '유효 슈팅은 {sot}대 {osot}, 전체 슈팅은 {sh}대 {osh:이었고/였고},', '슈팅 수에서 {sh}-{osh:로/으로} 앞섰고,{?shHi}', '슈팅 수에서 {sh}-{osh:로/으로} 밀렸고,{?shLo}', '슈팅은 {sh}-{osh:로/으로} 팽팽했고,{?shEv}', '{opp:은/는} {osh}번 슈팅했고,'],
        F: ['슈팅은 {sh}대 {osh:이었다/였다}.', '슈팅 수는 {sh}-{osh}.', '{club:은/는} {sh}번 슈팅해 {sot}번 골문을 겨냥했다.', '골문으로 향한 슈팅은 {sot}대 {osot:이었다/였다}.', '{sh}개의 슈팅 중 {sot}개가 유효 슈팅이었다.', '!두드린 쪽은 분명했다. 슈팅 {sh}-{osh}.{?shHi}', '상대가 더 많이 두드렸다(슈팅 {sh}-{osh}).{?shLo}', '슈팅만 보면 팽팽했다({sh}-{osh}).{?shEv}', '양 팀 슈팅은 {sh}대 {osh}, 골문으로 향한 건 {sot}대 {osot:이었다/였다}.'] },
      { k: 'xg', C: ['기대 득점은 {xg}-{oxg:이었고/였고},', '기대 득점 {xg:을/를} 기록했고,', '만든 기회의 질은 기대 득점 {xg}, 상대는 {oxg:이었고/였고},', '기대 득점({xg})보다 골이 적었고,{?xgU}', '기대 득점({xg})보다 골이 많았고,{?xgO}', '기대 득점({xg}-{oxg})도 점수와 비슷했고,{?xgE}'],
        F: ['기대 득점 {xg} 대 {oxg}.', '기대 득점은 {xg}-{oxg:이었다/였다}.', '기대 득점({xg})에 비하면 {gf}골은 아쉬운 결과다.{?xgU}', '들어갈 만한 기회를 몇 번 흘렸다(기대 득점 {xg}).{?xgU}', '기대 득점은 {xg:이었는데/였는데} {gf}골이 나왔다. 결정력이 숫자를 앞질렀다.{?xgO}', '숫자({xg})보다 골이 많았다. 그만큼 날카로웠다.{?xgO}', '기대 득점 {xg} 대 {oxg}, 결과는 정직했다.{?xgE}', '기회의 질({xg}-{oxg})로 보면 점수만큼의 경기였다.{?xgE}'] },
      { k: 'ps', C: ['점유율 {poss}%로 공을 더 오래 가졌고,{?pHi}', '점유율에서는 {poss}% 대 {oposs}%로 팽팽했고,{?pEv}', '공은 {oposs}% 동안 {opp}에게 있었고,{?pLo}', '{club:은/는} {poss}%의 점유율을 기록했고,', '점유율은 {poss}%까지 올라갔고,{?pHi}', '점유율 {poss}%에 그쳤고,{?pLo}'],
        F: ['점유율은 {poss}% 대 {oposs}%.', '공은 {poss}% 동안 {club}의 발밑에 있었다.{?pHi}', '{club:은/는} 점유율 {poss}%로 경기를 쥐고 흔들었다.{?pHi}', '{club:은/는} 점유율 {poss}%, 공을 내주고 버티는 시간이 길었다.{?pLo}', '{opp:이/가} 공을 가진 시간은 {oposs}%였다.{?pLo}', '공은 양쪽을 고르게 오갔다({poss}%).{?pEv}', '점유율 {poss}%, 어느 쪽도 공을 독점하지 못했다.{?pEv}'] },
      X.pass != null && hash(c.id + 'ps') % 2 ? { k: 'pa', C: ['패스 성공률은 {pass}%였고,', '패스 {pass}%가 동료에게 닿았고,'], F: ['패스 성공률은 {pass}%.', '패스는 {pass}%가 동료에게 닿았다.', '패스 정확도는 {pass}%였다.'] } : null,
      X.cor != null && X.cor + X.ocor >= 8 && hash(c.id + 'cr') % 2 ? { k: 'co', C: ['코너킥은 {cor}대 {ocor:이었고/였고},', '코너킥 {cor}개를 얻었고,'], F: ['코너킥 수는 {cor}-{ocor}.', '세트피스 기회(코너킥 {cor}-{ocor})도 적지 않았다.', '코너킥은 {cor}대 {ocor:이었다/였다}.'] } : null];
    var num = pk.facts('nm', nf, X);
    if (num.length) S.push({ k: 'num', h: pk('h3', ['숫자로 본 90분', '기록으로 보면', '숫자', '기록', '데이터']), p: [num.join(' ')] });
    // players
    var sg = (c.scorers || []).filter(function (s) { return s.season >= 2; })[0]; if (sg) { X.sgn = sg.n; X.sgk = sg.season; }
    if (c.sub) { X.subn = c.sub.n; X.subm = c.sub.m; X.subr = n1(c.sub.r); } if (c.kid) { X.kidn = c.kid.n; X.kida = c.kid.age; X.kidr = n1(c.kid.r); }
    var pf = [
      c.star ? { k: 'st', C: ['이날 최고 평점은 {star}의 {sr:이었고/였고},', '{star:이/가} 평점 {sr:로/으로} 가장 빛났고,', '{star:이/가} 평점표 맨 위에 섰고({sr}),', '경기 최우수 선수는 {star}({sr}),'],
        F: ['이날 최고 평점은 {star}의 {sr}점이었다.', '{star:이/가} 평점 {sr:로/으로} 가장 빛났다.', '경기 최우수 선수는 {star}({sr}).', '가장 높은 평점({sr})은 {star}에게 돌아갔다.', '평점표 맨 위엔 {star:이/가} 있다({sr}).', '{star}의 {sr}점이 이날 최고였다.', '누가 봐도 오늘의 주인공은 {star:이었다/였다}({sr}).'] } : null,
      sg ? { k: 'sg', C: ['{sgn:은/는} 이 골로 시즌 {sgk}골째를 기록했고,', '{sgn}의 시즌 득점은 {sgk}골로 늘었고,', '{sgn:은/는} 올 시즌 {sgk}골을 채웠고,'],
        F: ['{sgn:은/는} 이 골로 시즌 {sgk}골째를 기록했다.', '{sgn}의 시즌 득점은 {sgk}골로 늘었다.', '{sgn:은/는} 벌써 시즌 {sgk}골이다.', '!시즌 {sgk}호 골, {sgn}의 득점 행진은 계속된다.', '{sgn:은/는} 올 시즌 {sgk}골을 채웠다.', '!{sgn}의 시즌 득점 숫자는 이제 {sgk}.'] } : null,
      c.sub ? { k: 'sb', C: ['교체로 들어간 {subn:은/는} {subm}분 동안 평점 {subr:을/를} 받았고,', '벤치에서 나온 {subn}({subm}분, {subr})도 제 몫을 했고,'],
        F: ['교체로 들어간 {subn:은/는} {subm}분 동안 평점 {subr:을/를} 받았다.', '벤치에서 나온 {subn}({subm}분, {subr})도 제 몫을 했다.', '!{subm}분을 뛴 교체 선수 {subn:은/는} {subr}점.', '{subn:은/는} 교체로 {subm}분을 뛰었다(평점 {subr}).', '짧게 뛴 {subn}의 평점도 {subr:이었다/였다}.'] } : null,
      c.kid ? { k: 'kd', C: ['{kidn}({kida}세)의 평점 {kidr}도 눈에 띄었고,', '{kida}세 {kidn:이/가} 평점 {kidr:로/으로} 이름을 알렸고,'],
        F: ['{kidn}({kida}세)의 평점 {kidr}도 눈에 띄었다.', '{kida}세 {kidn:이/가} 평점 {kidr:로/으로} 이름을 알렸다.', '어린 {kidn}({kida}세)의 활약({kidr})도 반가웠다.'] } : null,
      c.worst && c.worst.r < 6.4 && hash(c.id + 'wo') % 2 ? { k: 'wo', solo: 1, F: ['{worst}({wr})에게는 아쉬운 하루였다.', '반면 {worst:은/는} 평점 {wr:로/으로} 고개를 숙였다.', '{worst}의 평점은 {wr}, 다음을 기약해야 한다.', '{worst:은/는} {wr}점, 이름값을 하지 못했다.'] } : null];
    var pl = pk.facts('pl', pf, X); if (c.star && c.star.line && pl.length) pl[0] += ' ' + c.star.line;
    if (pl.length) S.push({ k: 'pl', h: pk('h4', ['선수', '오늘의 얼굴들', '사람', '선수들', '빛난 이름']), p: [pl.join(' ')] });
    // table · next
    var tf = [
      X.pos === 1 ? { k: 't1', C: ['{club:은/는} 승점 {pts:로/으로} 선두를 지켰고,', '순위표 맨 위는 여전히 {club}, 승점은 {pts:이었고/였고},', '{played}경기를 치른 지금 {club:은/는} 1위이고,'],
        F: ['{club:은/는} 승점 {pts:로/으로} 선두를 지켰다.', '!순위표 맨 위에는 여전히 {club:이/가} 있다. 승점 {pts}.', '{played}경기를 치른 지금, {club:은/는} 1위다(승점 {pts}).', '!선두 {club}, 승점은 {pts}.', '{club}의 자리는 여전히 맨 위다(승점 {pts}).'] }
        : X.pos ? { k: 't2', C: ['{club:은/는} 승점 {pts}, {pos}위가 됐고,', '순위는 {pos}위(승점 {pts})로 바뀌었고,', '{played}경기 {won}승 {drawn}무 {lost}패, 승점 {pts:로/으로} {pos}위에 자리했고,', '이 결과로 {club}의 자리는 {pos}위(승점 {pts})가 됐고,', '승점 {pts:을/를} 쌓은 {club:은/는} {pos}위에 섰고,', '{club}의 순위는 {pos}위, 승점은 {pts:이고/고},'],
        F: ['{club:은/는} 승점 {pts}, {pos}위가 됐다.', '이 결과로 {club}의 순위는 {pos}위, 승점 {pts}.', '{played}경기 {won}승 {drawn}무 {lost}패, 승점 {pts:로/으로} {pos}위.', '순위는 {pos}위(승점 {pts}).', '{club:은/는} {pos}위에 자리했다(승점 {pts}).', '{club}의 자리는 {pos}위, 승점은 {pts}.'] } : null,
      X.pos > 1 && X.gap != null && X.leader ? { k: 'gp', C: ['선두 {leader}와는 {gap}점 차이고,', '1위 {leader}와의 거리는 승점 {gap}이고,'], F: ['선두 {leader}와는 {gap}점 차.', '1위 {leader}와의 차이는 {gap}점.', '선두와는 {gap}점.', '{leader}까지 남은 거리는 승점 {gap}.', '맨 위 {leader:은/는} 승점 {gap}점 앞에 있다.', '선두 {leader:을/를} {gap}점 차로 쫓고 있다.'] } : null,
      X.oppPos && hash(c.id + 'op') % 2 ? { k: 'op', C: ['상대 {opp:은/는} {oppPos}위에 머물렀고,'], F: ['상대 {opp:은/는} {oppPos}위.', '{opp}의 순위는 {oppPos}위.', '{opp:은/는} {oppPos}위에 머물렀다.'] } : null,
      c.next ? { k: 'nx', C: ['다음 상대는 {next}({ndate}, {nha}),', '{club:은/는} {ndate} {nha}에서 {next:을/를} 만나는데,', '이제 {ndate} {nha} {next}전이고,'],
        F: ['다음 상대는 {next}, {ndate} {nha} 경기다.', '{club:은/는} {ndate} {next:을/를} {nha}에서 만난다.', '이제 {ndate} {nha} {next}전이다.', '다음 일정은 {ndate} {next}전({nha}).', '쉴 틈 없이 {ndate} {next}전이 기다린다.', '{ndate}에는 {nha}에서 {next:을/를} 상대한다.'] } : null,
      c.next && X.npos ? { k: 'np', solo: 0, F: ['상대는 지금 {npos}위.', '{next:은/는} {npos}위 팀이다.', '{npos}위 팀과의 경기다.', '{next}의 현재 순위는 {npos}위.', '지금 {npos}위에 있는 팀이다.'] } : null];
    var tb = pk.facts('tb', tf, X);
    if (tb.length) S.push({ k: 'tb', h: pk('h5', ['순위와 다음 경기', '순위표', '다음은', '앞으로', '순위']), p: [tb.join(' ')] });
    // a player's word (made up, labelled 가상 인터뷰 by the page)
    var who = (c.scorers && c.scorers[0]) ? c.scorers[0].n : c.star ? c.star.n : null, pq = null;
    if (who) pq = { t: pk('pq' + W, W === 'W' ? ['“골보다 팀이 이긴 게 먼저다. 다음 경기도 똑같이 하겠다.”', '“동료들이 만들어 준 골이다. 나는 마지막에 발만 댔다.”', '“라커룸 분위기가 좋다. 그게 경기장에서 보인다.”', '“아직 시즌은 길다. 오늘 하루만 즐기겠다.”', '“감독님이 주문한 대로 뛰었을 뿐이다.”', '“원정 온 팬들 소리가 다 들렸다. 그 덕이다.”', '“준비한 게 그대로 나왔다. 기분 좋다.”', '“이기는 습관이 생기고 있다.”', '“오늘 같은 경기를 계속하고 싶다.”', '“쉬운 경기는 하나도 없었다. 그래서 더 기쁘다.”']
      : W === 'L' ? ['“변명은 없다. 다음 경기에서 보여 주겠다.”', '“오늘은 우리가 부족했다. 팬들에게 미안하다.”', '“이런 날일수록 더 뭉쳐야 한다.”', '“실수는 내 몫이다. 고개 숙이지 않겠다.”', '“이 패배를 오래 기억하겠다.”', '“라커룸에서 다들 말이 없었다. 그게 답이다.”', '“한 경기로 무너질 팀이 아니다.”'] : ['“이길 수 있었던 경기라 아쉽다.”', '“승점 1도 소중하다. 다음엔 3점을 가져오겠다.”', '“지지 않은 건 의미가 있다.”', '“마지막 한 발이 모자랐다.”', '“무승부지만 배운 게 많다.”', '“이런 경기에서 지지 않는 것도 힘이다.”']), by: who };
    var out = { sections: S, pq: pq };
    M.done[id] = out; M.dk.push(id); prune(M); return out;
  }

  // ══ 5면 column ══
  // Each angle: when it fits (score), what the column argues (thesis, kept for later callbacks), and its words.
  // evidence = list of facts, each a list of phrasings; the picker keeps any part away for WIN issues.
  var A = [
    { id: 'runw', score: function (c, V) { return V.run >= 3 ? 6 + V.run : 0; },
      thesis: function (c, V) { return xgDiff(c) >= 0 ? V.club + '의 연승은 운이 아니다' : V.club + '의 연승에는 운이 섞여 있다'; },
      title: ['{run}연승, 숫자 뒤에 있는 것', '{run}연승을 믿어도 될까', '연승을 대하는 법', '이기는 버릇은 어디서 오나', '{run}번 이긴 팀의 얼굴', '연승의 온도', '멈추지 않는 이유', '{run}경기째, 같은 답'],
      claim: function (c, V, pk) { return xgDiff(c) >= 0 ? pk('rw.c1', ['나는 이 연승이 진짜라고 본다. 이긴 경기의 내용이 결과보다 나쁘지 않기 때문이다.', '이번 연승은 우연이 쌓인 것이 아니다. 이기는 방식이 매번 비슷하다는 게 그 증거다.', '연승을 운으로 돌리기엔 근거가 너무 많다.', '{run}경기를 내리 이긴 팀에게 운이라는 말은 실례다.', '이 팀은 지금 이기는 법을 안다. 그게 연승보다 더 반가운 소식이다.', '연승이 이어지는 동안 경기력은 오히려 좋아졌다. 드문 일이다.'], V)
        : pk('rw.c2', ['솔직히 말하면 이 연승에는 운이 섞여 있다. 그리고 그건 나쁜 소식만은 아니다.', '이 연승을 실력으로만 설명하긴 어렵다. 숫자가 조금 다른 이야기를 한다.', '나는 이 연승을 반만 믿는다.', '이기는 건 좋다. 다만 이기는 방식은 아직 불안하다.', '결과는 완벽한데 내용은 아직 완벽하지 않다.', '운도 실력이라는 말을 나는 반쯤만 믿는다.'], V); },
      evidence: [['{run}경기 동안 {club:은/는} 한 번도 지지 않았다.', '{run}경기째 승점 3을 챙기고 있다.', '마지막으로 승점을 놓친 게 {run}경기 전이다.', '{run}경기 연속 승리, 이 숫자부터 적어 둔다.'],
        ['최근 {k}경기 득실은 {rf}-{ra}다.', '{k}경기 동안 {rf}골을 넣고 {ra}골을 내줬다.', '최근 {k}경기에서 넣은 골이 {rf}개, 내준 골이 {ra}개다.'],
        ['오늘도 기대 득점은 {xg} 대 {oxg:이었다/였다}.', '오늘 기대 득점 {xg}, 상대는 {oxg}.', '기대 득점으로 따지면 오늘은 {xg} 대 {oxg}의 경기였다.'],
        ['오늘 슈팅은 {sh}개, 상대는 {osh}개였다.', '슈팅 수는 {sh}대 {osh:이었다/였다}.', '오늘 {club:은/는} {sh}번 때렸고 {osh}번 맞았다.']],
      counter: ['물론 연승은 언젠가 끊긴다. 중요한 건 끊긴 다음 경기다.', '반론도 있다. 아직 강팀을 상대로 한 연승은 아니라는 것이다.', '연승이 길어질수록 상대는 더 깊이 내려앉는다. 그때도 같은 답이 통할지는 모른다.', '연승은 피로를 숨긴다. 주전들의 출전 시간을 같이 봐야 한다.', '이긴 경기에서 고칠 점을 찾는 팀이 오래 간다. 지금 그걸 하고 있는지는 모르겠다.', '연승 기간의 상대 순위를 보면 마냥 들뜰 일은 아니다.'],
      verdict: ['연승 숫자는 잊자. 다음 경기에서 오늘처럼 뛰면 숫자는 알아서 늘어난다.', '연승을 즐기되 믿지는 말 것. 그게 이 칼럼의 결론이다.', '나는 다음 경기도 {club}에 건다.', '연승은 끊긴다. 끊긴 뒤에도 같은 축구를 하면 그게 진짜다.', '이 기세가 언제까지 갈지는 모른다. 다만 지금은 올라탈 때다.', '숫자는 커질수록 무거워진다. 가볍게 다음 경기로 가자.'] },
    { id: 'slump', score: function (c, V) { var r = recentOf(c).slice(0, 4); var w = r.filter(function (g) { return g.res === 'W'; }).length; return r.length >= 3 && w === 0 ? 9 : r.length >= 4 && w <= 1 && c.res !== 'W' ? 6 : 0; },
      thesis: function () { return '흔들릴 때 바꿀 것은 사람보다 방법이다'; },
      title: ['흔들릴 때 해야 할 일', '최근 {k}경기, 무엇이 달라졌나', '조급함이 가장 비싸다', '바닥이 보일 때', '길어지는 겨울', '다시 이기는 법', '{rw}승의 시간', '버티는 팀이 이긴다'],
      claim: ['지금 {club}에 필요한 건 큰 변화가 아니라 작은 확신이다.', '이럴 때일수록 한 번에 모든 걸 바꾸려 하면 안 된다.', '문제는 선수가 아니라 방법이라고 나는 생각한다.', '부진은 실력보다 자신감의 문제일 때가 많다. 지금이 그렇다.', '흔들리는 팀이 가장 먼저 잃는 건 단순함이다.', '나는 이 부진을 위기라고 부르지 않겠다. 아직은 시험이다.'],
      evidence: [['최근 {k}경기 {rw}승 {rd}무 {rl}패.', '{k}경기에서 이긴 건 {rw}번뿐이다.', '최근 {k}경기 성적표는 {rw}승 {rd}무 {rl}패다.'],
        ['이 기간 득실은 {rf}-{ra:이었다/였다}.', '{k}경기 동안 {rf}골, {ra}실점.', '넣은 골 {rf}, 내준 골 {ra}.'],
        ['오늘 슈팅은 {sh}개, 그중 골문으로 간 건 {sot}개였다.', '오늘 유효 슈팅은 {sot}개에 그쳤다.', '골문을 향한 슈팅은 {sot}개였다.'],
        ['오늘 평점 7점을 넘긴 선수는 {hi}명뿐이었다.', '7점 이상을 받은 선수가 {hi}명에 그쳤다.']],
      counter: ['물론 결과가 이어지지 않으면 인내도 한계가 있다.', '반대로 말하는 사람도 있다. 지금 바꾸지 않으면 늦는다고.', '팬들의 답답함도 이해한다. 나도 그 자리에 있었다.', '부진이 길어지면 확신도 고집이 된다. 그 선을 지켜봐야 한다.', '감독의 선택을 탓하는 목소리도 나온다. 틀린 말은 아니다.'],
      verdict: ['다음 경기 하나만 보자. 이기는 법은 한 경기 안에서 다시 찾을 수 있다.', '고비는 지나간다. 지나가는 방식이 시즌을 정한다.', '조급해지는 순간 더 멀어진다. 지금은 버틸 때다.', '한 번 이기면 많은 게 풀린다. 그 한 번이 다음 경기이길 바란다.', '지금 필요한 건 멋진 승리가 아니라 어떤 승리든 승리다.'] },
    { id: 'finish', score: function (c, V) { var d = Math.abs(xgGoal(c)); return c.st && c.st.xg != null && d >= 0.9 ? 5 + d * 2 : 0; },
      thesis: function (c) { return xgGoal(c) > 0 ? '결정력은 오래 가지 않는다, 기회를 만드는 힘이 남는다' : '기회를 만드는 팀은 결국 골을 넣는다'; },
      title: ['기대 득점 {xg}, 실제 {gf}골', '골은 숫자를 배신한다', '마무리라는 이름의 운', '{gf}골과 {xg}의 거리', '골문 앞의 1초', '들어간 공, 안 들어간 공', '결정력에 대하여'],
      claim: function (c, V, pk) { return xgGoal(c) > 0 ? pk('fi.c1', ['오늘 {club:은/는} 기대보다 많이 넣었다. 박수 칠 일이지만, 매주 기대할 일은 아니다.', '오늘의 결정력은 선물이다. 선물은 매주 오지 않는다.', '골은 넣을 수 있을 때 넣는 게 실력이다. 다만 오늘 같은 날이 기준이 되면 곤란하다.', '오늘은 슈팅마다 운이 따랐다. 운도 준비한 팀에게 오긴 하지만.'], V)
        : pk('fi.c2', ['오늘 결과는 내용보다 나빴다. 나는 이 경기를 걱정하지 않는다.', '들어갈 공이 안 들어간 날이다. 이런 날은 생각보다 자주 온다.', '기회를 만든 팀이 진 날이다. 걱정해야 할 건 결과가 아니라 다음 경기의 마음가짐이다.', '골대가 작아 보이는 날이 있다. 오늘이 그랬다.'], V); },
      evidence: [['기대 득점 {xg}에 실제 골은 {gf}.', '{xg}의 기대 득점으로 {gf}골을 넣었다.', '기대 득점과 실제 골의 차이는 {xg} 대 {gf:이었다/였다}.'],
        ['슈팅 {sh}개 중 {sot}개가 골문으로 향했다.', '유효 슈팅 {sot}개, 전체 슈팅 {sh}개.', '{sh}번의 슈팅 중 골문을 겨냥한 건 {sot}번.'],
        ['상대의 기대 득점은 {oxg:이었다/였다}.', '{opp}의 기대 득점은 {oxg}에 그쳤다.', '반대편 숫자도 보자. 상대 기대 득점 {oxg}.']],
      counter: ['물론 결정력도 실력이라는 말에 반대하지 않는다.', '숫자를 너무 믿지 말라는 반론도 있다. 축구는 결국 골이니까.', '기대 득점은 골키퍼의 실력을 다 담지 못한다는 지적도 맞다.', '한 경기의 숫자로 결정력을 말하긴 이르다는 것도 인정한다.'],
      verdict: ['기회를 만드는 습관만 남아 있다면 골은 따라온다.', '다음 경기의 질문은 하나다. 오늘만큼 기회를 만들 수 있는가.', '결과보다 과정이 먼저 무너지는지, 그것만 지켜보면 된다.', '오늘의 숫자는 일기장에 적어 두자. 시즌 끝에 다시 펼쳐 보면 된다.', '골은 평균으로 돌아온다. 좋은 쪽이든 나쁜 쪽이든.'] },
    { id: 'ball', score: function (c, V) { return V.poss != null && ((V.poss <= 44 && c.res === 'W') || (V.poss >= 58 && c.res !== 'W')) ? 8 : 0; },
      thesis: function (c, V) { return V.poss <= 44 ? '공을 덜 가져도 이길 수 있다' : '공을 오래 가진다고 이기는 건 아니다'; },
      title: ['점유율 {poss}%의 역설', '공은 누구의 것이었나', '공을 내주는 용기', '{poss}%가 말하지 않는 것', '공의 주인', '숫자와 경기 사이'],
      claim: function (c, V, pk) { return V.poss <= 44 ? pk('ba.c1', ['오늘 {club:은/는} 공을 내주고 이겼다. 나는 이게 의도였다고 믿는다.', '점유율이 낮다고 경기를 내준 건 아니다. 오늘이 그 증거다.', '공을 갖지 않은 시간에도 {club:은/는} 경기를 쥐고 있었다.', '오늘의 {club:은/는} 기다릴 줄 알았다.'], V) : pk('ba.c2', ['공을 {poss}% 가지고도 이기지 못했다. 점유율은 목적이 아니라 수단이다.', '오래 가진 공이 위협이 되지 못했다. 이게 오늘의 문제다.', '공은 우리에게 있었고, 경기는 그렇지 않았다.', '돌리는 패스는 많았고 찌르는 패스는 적었다.'], V); },
      evidence: [['점유율 {poss}% 대 {oposs}%.', '공은 {poss}% 동안 우리 쪽에 있었다.', '점유율 숫자는 {poss}%였다.'],
        ['슈팅은 {sh}대 {osh:이었다/였다}.', '슈팅 수 {sh}-{osh}.', '그런데 슈팅은 {sh}대 {osh}.'],
        ['패스 성공률은 {pass}%였다.', '패스는 {pass}%가 연결됐다.'],
        ['코너킥은 {cor}대 {ocor}.', '코너킥 수 {cor}-{ocor}.']],
      counter: ['물론 공을 내주는 축구는 한 번 틈이 생기면 위험하다.', '다른 시각도 있다. 공을 가져야 경기를 통제할 수 있다는 것이다.', '점유율이 높다는 건 그래도 주도권을 쥐었다는 뜻이라는 반론도 있다.', '상대가 일부러 공을 내줬을 수도 있다. 그렇다면 이야기가 달라진다.'],
      verdict: ['공을 몇 퍼센트 가졌는지보다, 가졌을 때 무엇을 했는지 묻자.', '점유율 숫자는 잊어도 좋다. 남는 건 골문 앞의 장면들이다.', '공을 가진 시간보다 공을 잃은 뒤 5초가 더 중요하다.', '다음 경기에서도 이 숫자를 같이 보자. 패턴인지 우연인지 곧 알게 된다.'] },
    { id: 'wall', score: function (c, V) { var cs = recentOf(c).slice(0, 5).filter(function (g) { return g.ga === 0; }).length; return c.ga === 0 && cs >= 2 ? 6 + cs : c.ga === 0 ? 4 : 0; },
      thesis: function (c, V) { return V.club + '의 시즌을 끌고 가는 건 수비다'; },
      title: ['0이라는 숫자의 힘', '조용한 사람들의 승리', '골문을 닫는 법', '무실점은 우연이 아니다', '뒤에서 이기는 팀', '닫힌 문', '수비수에게 쓰는 편지'],
      claim: ['골을 넣은 선수가 1면을 차지하지만, 나는 오늘 수비진에게 이 칼럼을 쓴다.', '{club}의 진짜 무기는 공격이 아니라 골문을 닫는 능력이다.', '화려하지 않은 무실점이 시즌을 끌고 간다.', '골을 안 먹는 팀은 지지 않는다. 너무 당연해서 자주 잊는 말이다.', '오늘 경기의 주인공은 득점자가 아니라 마지막 줄의 네 명이다.', '이 팀의 바닥은 생각보다 단단하다.'],
      evidence: [['최근 {k}경기 무실점이 {cs}번이다.', '{k}경기 중 {cs}경기를 무실점으로 막았다.', '무실점 경기가 최근 {k}경기에서 {cs}번.'],
        ['오늘 상대 유효 슈팅은 {osot}개였다.', '{opp:은/는} 골문으로 {osot}번 찼다.', '상대가 골문을 겨냥한 슈팅은 {osot}개.'],
        ['{gk:은/는} 평점 {gkr:을/를} 받았다.', '골키퍼 {gk}의 평점은 {gkr}.'],
        ['이번 시즌 실점은 {sga}골이다.', '시즌 실점 {sga}골.', '{played}경기에서 {sga}골만 내줬다.']],
      counter: ['물론 넣지 못하면 무실점도 승점 1에 그친다.', '수비가 좋을 때 공격이 게을러지는 팀도 많다.', '무실점에는 상대의 결정력 부족도 한몫했다.', '수비 숫자는 상대에 따라 크게 흔들린다. 강팀 상대로도 같을지 봐야 한다.'],
      verdict: ['이 수비라면 남은 시즌도 크게 무너지지 않을 것이다.', '수비는 기복이 적다. 그래서 믿을 만하다.', '골문을 닫는 법을 아는 팀은 나쁜 날에도 승점을 가져간다.', '다음 경기에서도 0이 나오면, 그건 이제 습관이다.'] },
    { id: 'leak', score: function (c, V) { var r = recentOf(c).slice(0, 5), n = r.filter(function (g) { return g.ga >= 1; }).length; return c.ga >= 2 && n >= 3 ? 8 : c.ga >= 3 ? 7 : 0; },
      thesis: function () { return '실점이 줄지 않으면 위로 올라갈 수 없다'; },
      title: ['{ga}실점이 묻는 것', '뒷문이 열려 있다', '실점은 습관이 된다', '수비에 대한 불편한 이야기', '새는 곳을 찾아서', '골문 앞의 빈자리', '같은 장면, 같은 실점'],
      claim: ['오늘 결과보다 더 신경 쓰이는 건 실점 장면이다.', '이 팀의 숙제는 분명하다. 골을 덜 내줘야 한다.', '공격으로 덮을 수 있는 실점에는 한계가 있다.', '실점은 수비 라인만의 문제가 아니다. 공을 잃는 순간부터 시작된다.', '지금 실점 속도로는 위를 볼 수 없다.', '같은 방식의 실점이 반복된다는 게 더 걱정이다.'],
      evidence: [['최근 {k}경기에서 {lk}경기 실점했다.', '{k}경기 중 {lk}경기에서 골을 내줬다.', '실점한 경기가 최근 {k}경기에서 {lk}번.'],
        ['이번 시즌 실점은 {sga}골이다.', '시즌 실점이 벌써 {sga}골이다.', '{played}경기 {sga}실점.'],
        ['오늘 상대는 유효 슈팅 {osot}개로 {ga}골을 넣었다.', '상대 유효 슈팅 {osot}개, 실점 {ga}.', '{osot}번의 유효 슈팅에 {ga}골을 내줬다.']],
      counter: ['수비만의 책임은 아니다. 공을 잃는 위치부터 봐야 한다.', '물론 선수 한 명을 탓할 문제는 아니다.', '공격적으로 나서는 대가라는 시각도 있다.', '실점이 많아도 그보다 많이 넣으면 된다는 말도 틀리지는 않다.'],
      verdict: ['다음 경기의 목표는 단순해야 한다. 무실점.', '실점 숫자가 줄어드는 날, 순위도 따라 오를 것이다.', '수비 연습 시간을 늘리라는 팬들의 말이 틀리지 않다.', '한 번의 무실점이 분위기를 바꾼다. 그 한 번이 필요하다.'] },
    { id: 'oneman', score: function (c, V) { var t = topScorer(c), tot = (c.table || {}).gf || 0; return t && t.goals >= 3 && tot && t.goals / tot >= 0.4 ? 7 : 0; },
      thesis: function (c) { var t = topScorer(c); return (t ? t.name : '한 선수') + '에게만 기대는 팀은 위험하다'; },
      title: ['{ts:이/가} 없는 날', '한 명에게 기대는 팀', '{ts}의 {tg}골, 그리고 나머지', '득점원은 몇 명이어야 하나', '두 번째 이름', '{ts}라는 해답, 그리고 질문'],
      claim: ['{ts}의 활약은 반갑다. 그런데 나는 그게 조금 불안하다.', '{club}의 골은 너무 한곳에서만 나온다.', '좋은 공격수 한 명이 팀을 끌고 갈 수는 있지만, 시즌 전체를 끌고 가긴 어렵다.', '{ts:이/가} 막히는 날, 이 팀에는 플랜 B가 보이지 않는다.', '득점이 한 사람에게 몰리면 상대도 그걸 안다.'],
      evidence: [['{ts:은/는} 시즌 {tg}골, 팀 득점 {sgf}골 가운데 {tp}%를 책임졌다.', '팀이 넣은 {sgf}골 중 {tg}골이 {ts}의 것이다.', '{ts}의 시즌 {tg}골은 팀 득점의 {tp}%다.'],
        ['그 다음 득점자는 {t2}골에 머물러 있다.', '두 번째 득점자의 골은 {t2}개다.', '팀 내 2위 득점은 {t2}골.']],
      counter: ['물론 잘하는 선수에게 공을 주는 건 당연한 일이다.', '득점원이 확실한 팀이 결국 이긴다는 반론도 일리가 있다.', '다른 선수들이 {ts:을/를} 위해 공간을 만들고 있다는 해석도 가능하다.'],
      verdict: ['두 번째 득점원이 나오는 날, 이 팀은 한 단계 올라선다.', '{ts}의 부담을 나눌 이름이 필요하다.', '{ts:을/를} 쉬게 할 수 있는 날이 와야 시즌이 편해진다.', '이적 시장이 열리면 가장 먼저 볼 자리는 정해져 있다.'] },
    { id: 'table', score: function (c, V) { return V.pos && (V.pos <= 2 || (V.size && V.pos >= V.safe)) ? 5 : V.pos ? 2 : 0; },
      thesis: function (c, V) { return V.pos <= 2 ? '1위는 지키는 자리가 아니라 매주 다시 따는 자리다' : V.size && V.pos >= V.safe ? '강등권은 숫자가 아니라 태도의 문제다' : '중위권은 가장 많은 걸 결정하는 자리다'; },
      title: function (c, V) { return V.pos <= 2 ? ['{pos}위의 무게', '위에서 보는 순위표', '쫓기는 쪽의 마음', '꼭대기의 공기', '선두라는 과녁'] : V.size && V.pos >= V.safe ? ['{pos}위라는 현실', '아래에서 보는 순위표', '버티는 법', '바닥에서 쓰는 글', '살아남는 팀의 조건'] : ['{pos}위, 애매한 자리', '중간에서 위를 보다', '순위표 한가운데', '갈림길의 {club}', '중위권이라는 시험']; },
      claim: function (c, V, pk) { return V.pos <= 2 ? pk('tb.c1', ['위에 있을 때가 가장 어렵다. 모두가 우리를 상대로 최고의 경기를 하려 들기 때문이다.', '선두는 지키는 자리가 아니라 매주 다시 따내는 자리다.', '1위 팀의 진짜 적은 다른 팀이 아니라 방심이다.', '순위표 맨 위는 생각보다 바람이 세다.'], V) : V.size && V.pos >= V.safe ? pk('tb.c2', ['지금 순위를 부정할 필요는 없다. 인정하는 데서 출발해야 한다.', '강등권 싸움은 기술보다 태도의 문제다.', '아래에 있을 때 필요한 건 화려함이 아니라 승점이다.', '지금은 멋있게 질 때가 아니라 못생기게라도 이길 때다.'], V) : pk('tb.c3', ['중위권은 지루해 보이지만, 시즌의 방향이 여기서 정해진다.', '위로 갈지 아래로 갈지, 지금이 갈림길이다.', '중간 순위는 아무도 기억하지 않는다. 그래서 더 위를 봐야 한다.', '지금 순위표에서 가장 중요한 숫자는 위와의 차이가 아니라 아래와의 차이다.'], V); },
      evidence: [['{played}경기 {won}승 {drawn}무 {lost}패, 승점 {pts}.', '{played}경기를 치러 승점 {pts:을/를} 모았다.', '지금까지 {won}승 {drawn}무 {lost}패.'],
        ['선두와의 차이는 {gap}점이다.', '1위와 {gap}점 차.', '선두 {leader}와의 거리는 {gap}점.'],
        ['득실은 {sgf}-{sga}.', '시즌 득점 {sgf}, 실점 {sga}.']],
      counter: ['물론 시즌은 길고, 지금 순위가 끝 순위는 아니다.', '순위표를 너무 일찍 보지 말라는 말도 맞다.', '남은 일정의 난이도를 보면 지금 순위는 조금 다르게 읽힌다.', '순위는 결과일 뿐 목표가 아니라는 말도 일리가 있다.'],
      verdict: ['순위표는 다음 달에 다시 보자. 지금은 다음 경기만.', '이 자리를 지키든 벗어나든, 답은 다음 몇 경기에 있다.', '순위표를 보는 건 일요일 하루면 충분하다.', '숫자는 매주 바뀐다. 바뀌지 말아야 할 건 경기 방식이다.'] },
    { id: 'kid', score: function (c, V) { return c.kid ? 7 : 0; },
      thesis: function (c) { return (c.kid ? c.kid.n : '어린 선수') + '에게는 시간이 필요하다'; },
      title: ['{kn}, {ka}살', '어린 선수에게 주어야 할 것', '{kn}의 이름을 기억하자', '다음 시대의 얼굴', '{ka}살의 90분', '처음 보는 얼굴, 오래 볼 얼굴'],
      claim: ['오늘 가장 반가운 이름은 {ka}살 {kn:이었다/였다}.', '나는 오늘 경기에서 {kn}의 시간을 봤다.', '{kn} 같은 선수가 나오는 팀은 오래 간다.', '{kn:은/는} 오늘 나이를 잊게 만들었다.', '어린 선수가 주인공이 되는 날, 클럽의 미래가 잠깐 보인다.'],
      evidence: [['{kn:은/는} 오늘 평점 {kr:을/를} 받았다.', '{kn}의 평점은 {kr:이었다/였다}.', '평점 {kr}, {kn}의 오늘 성적표다.'],
        ['{ka}살, 이번 시즌 {kapp}경기째다.', '시즌 {kapp}번째 출전, 나이는 {ka}살.']],
      counter: ['물론 한 경기로 판단하긴 이르다. 어린 선수는 기복이 크다.', '기대가 부담이 되는 경우도 많다.', '주전 자리를 주기엔 아직 이르다는 의견도 있다.'],
      verdict: ['서두르지 말고, 하지만 기회는 꾸준히. 그게 어린 선수를 키우는 방법이다.', '{kn}에게 필요한 건 칭찬보다 출전 시간이다.', '몇 년 뒤 오늘을 {kn}의 시작으로 기억하게 될지도 모른다.', '어린 선수를 믿는 데는 용기가 필요하다. 그 용기를 응원한다.'] },
    { id: 'gk', score: function (c, V) { return c.gk && c.gk.r >= 7.4 && V.osot != null && V.osot - c.ga >= 4 ? 7 : 0; },
      thesis: function () { return '좋은 골키퍼는 승점을 만들어 낸다'; },
      title: ['{gk:이/가} 막은 것', '골키퍼라는 보험', '보이지 않는 득점', '마지막 사람', '장갑 낀 주인공'],
      claim: ['오늘 승점의 상당 부분은 {gk}의 몫이다.', '골을 넣는 것만큼 막는 것도 득점이다. 오늘 {gk:이/가} 그걸 보여 줬다.', '골키퍼가 경기의 주인공이 되는 날은 많지 않다. 오늘이 그날이었다.', '{gk:이/가} 없었다면 이 칼럼은 다른 이야기를 하고 있었을 것이다.'],
      evidence: [['상대 유효 슈팅 {osot}개 중 {sv}개를 막았다.', '{osot}번의 유효 슈팅 가운데 {sv}번을 걷어 냈다.', '막아 낸 슈팅만 {sv}개.'],
        ['{gk}의 평점은 {gkr:이었다/였다}.', '평점 {gkr}, 골키퍼로서는 높은 점수다.']],
      counter: ['물론 골키퍼가 바빴다는 건 수비가 그만큼 뚫렸다는 뜻이기도 하다.', '골키퍼에게 기대는 경기는 오래 가지 못한다.', '선방이 많았다는 건 상대에게 그만큼 기회를 줬다는 뜻이다.'],
      verdict: ['골키퍼에게 기대는 경기가 줄어야 한다. 하지만 오늘만큼은 {gk}에게 박수를.', '좋은 골키퍼는 시즌에 승점 몇 점을 더해 준다. 오늘이 그 몇 점 중 하나다.', '다음 경기에는 {gk:이/가} 조금 덜 바쁘길 바란다.'] },
    { id: 'bench', score: function (c, V) { return c.sub && c.sub.r >= 7.2 ? 6 : 0; },
      thesis: function () { return '벤치의 깊이가 시즌 후반을 결정한다'; },
      title: ['벤치에서 나온 답', '교체 카드의 가치', '{sn}의 {sm}분', '짧은 시간, 긴 여운', '벤치라는 무기'],
      claim: ['오늘 경기는 벤치에서 바뀌었다.', '교체는 감독의 질문이고, {sn:은/는} 정답을 냈다.', '{sm}분이면 충분했다. {sn:이/가} 그걸 증명했다.', '좋은 팀은 벤치에서도 경기를 바꾼다.'],
      evidence: [['{sn:은/는} {sm}분만 뛰고 평점 {sr2:을/를} 받았다.', '{sm}분 출전에 평점 {sr2}.', '짧은 {sm}분, {sn}의 평점은 {sr2:이었다/였다}.']],
      counter: ['물론 교체 선수 한 명이 시즌을 바꾸진 않는다.', '짧은 시간의 평점은 부풀려지기 쉽다는 것도 안다.', '선발로 나왔을 때도 같을지는 아직 모른다.'],
      verdict: ['시즌이 길어질수록 이런 교체 카드가 승점을 만든다.', '주전만으로는 시즌을 버틸 수 없다. 오늘이 그 예고편이다.', '{sn}에게 다음엔 더 긴 시간이 주어지길 바란다.'] },
    { id: 'next', score: function (c, V) { return c.next && c.next.pos && c.next.pos <= 4 ? 5 : 0; },
      thesis: function (c, V) { return V.next + '전이 진짜 시험이다'; },
      title: ['다음은 {next}, 진짜 시험', '{npos}위 {next:을/를} 앞두고', '시험지가 도착했다', '{next}라는 거울', '다음 주의 질문'],
      claim: ['오늘 결과보다 다음 경기가 더 궁금하다.', '{next}전은 지금 {club}의 실력을 재는 경기가 될 것이다.', '오늘 경기는 {next}전을 위한 예습이었다.', '진짜 시험은 이제부터다.'],
      evidence: [['{next:은/는} 지금 {npos}위다.', '상대는 {npos}위 팀이다.', '{npos}위 {next}, 만만한 상대가 아니다.'],
        ['{ndate}, {nha} 경기다.', '경기는 {ndate} {nha}에서 열린다.']],
      counter: ['물론 한 경기로 시즌을 판단할 수는 없다.', '강팀과의 경기는 오히려 부담이 없다는 시각도 있다.', '상대도 지금 우리를 시험대로 보고 있을 것이다.'],
      verdict: ['{next}전이 끝나면 우리는 이 팀을 조금 더 정확히 알게 될 것이다.', '시험은 피할 수 없다. 준비만 할 수 있을 뿐이다.', '{next}전 결과와 상관없이, 오늘의 축구를 그대로 가져가길 바란다.'] },
    { id: 'season', score: function (c, V) { return V.played && [10, 15, 23, 30, 38].indexOf(V.played) >= 0 ? 9 : 0; },
      thesis: function (c, V) { return V.played + '경기 지점에서 본 ' + V.club + '의 장점은 분명하다'; },
      title: ['{played}경기 점검', '시즌의 한 지점에서', '지금까지의 {club}', '{played}경기째 쓰는 성적표', '중간 정산'],
      claim: ['{played}경기를 치렀다. 한 번 멈춰서 지금까지를 돌아볼 때다.', '시즌 점검을 해 보자. 결론부터 말하면, 생각보다 단단하다.', '숫자가 충분히 쌓였다. 이제는 이 팀을 평가해도 된다.', '{played}경기면 운이 걷히고 실력이 남는다.'],
      evidence: [['{won}승 {drawn}무 {lost}패, 승점 {pts:로/으로} {pos}위.', '승점 {pts}, {pos}위. 성적은 {won}승 {drawn}무 {lost}패.'],
        ['득점 {sgf}, 실점 {sga}.', '시즌 득실 {sgf}-{sga}.'],
        ['최다 득점자는 {ts}({tg}골).', '팀 최다 득점은 {ts}의 {tg}골이다.']],
      counter: ['물론 숫자가 전부는 아니다. 남은 경기가 더 많다.', '전반기와 후반기는 다른 시즌이라는 말도 있다.', '부상자가 돌아오면 그림은 또 바뀐다.'],
      verdict: ['지금 페이스라면 시즌 끝의 그림도 그려 볼 만하다.', '남은 시즌의 과제는 지금의 장점을 지키는 것이다.', '다음 점검 때는 더 좋은 숫자를 적고 싶다.'] },
    { id: 'mood', score: function () { return 1; },
      thesis: function (c) { return c.res === 'W' ? '이긴 날의 기쁨은 다음 경기의 준비가 되어야 한다' : c.res === 'L' ? '진 날 할 일은 정해져 있다' : '비긴 날이 시즌을 정한다'; },
      title: function (c) { return c.res === 'W' ? ['이긴 날에 쓰는 글', '좋은 날의 기록', '{opp}전이 남긴 것', '승리의 뒷맛'] : c.res === 'L' ? ['진 날에 쓰는 글', '{opp}전 다음 날', '쓴 약', '패배의 쓸모'] : ['승점 1의 무게', '비긴 날의 생각', '{opp}전, 애매한 밤', '반쯤 찬 잔']; },
      claim: function (c, V, pk) { return c.res === 'W' ? pk('mo.c1', ['이긴 날의 칼럼은 쓰기 쉽다. 그래서 조심해야 한다.', '오늘은 축하부터 하자. 분석은 그다음이다.', '좋은 날은 짧게 즐기고 길게 기억하자.'], V) : c.res === 'L' ? pk('mo.c2', ['진 날의 칼럼은 늘 어렵다. 그래도 써야 할 말이 있다.', '오늘은 핑계를 찾지 않겠다.', '진 경기에서 배울 게 없다는 말은 거짓말이다.'], V) : pk('mo.c3', ['비긴 경기는 해석하기 나름이다. 나는 반쯤 찬 잔으로 보겠다.', '승점 1이 얼마나 값진지는 시즌 끝에 알게 된다.', '이기지 못한 아쉬움과 지지 않은 안도가 반반이다.'], V); },
      evidence: [['오늘 점수는 {sc}.', '{sc}, 오늘의 숫자다.'], ['슈팅 {sh}대 {osh}.', '양 팀 슈팅 {sh}-{osh}.'], ['관중 {att}명이 지켜봤다.', '{att}명이 경기장을 찾았다.']],
      counter: ['물론 한 경기에 너무 많은 의미를 두지 말자는 말도 맞다.', '하루 지나면 다 잊힌다는 사람도 있다.'],
      verdict: ['다음 경기에서 다시 이야기하자.', '시즌은 길다. 오늘은 그중 하루다.', '일주일 뒤 이 칼럼을 다시 읽어 보자.'] }
  ];

  function xgDiff(c) { var r = recentOf(c).slice(0, Math.max(3, c.winRun || 3)), st = c.st || {}; return st.xg != null && st.oxg != null ? st.xg - st.oxg : r.reduce(function (s, g) { return s + g.gf - g.ga; }, 0) / Math.max(1, r.length) - 1; }
  function xgGoal(c) { var st = c.st || {}; return st.xg == null ? 0 : c.gf - st.xg; }

  // openings by shape; each is a function so it can use the angle and the past
  var OPEN = {
    scene: ['{m}분이었다. {scene}', '경기장을 나서며 머릿속에 남은 장면은 하나였다. {scene}', '{scene} 나는 그 장면을 오래 기억할 것 같다.', '이번 주에 쓸 이야기는 {m}분에 정해졌다. {scene}', '{scene}', '{scene} 오늘 칼럼은 거기서 시작한다.', '{m}분의 장면부터 적자. {scene}', '{scene} 경기의 모든 게 그 안에 있었다.'],
    question: ['{q}', '질문 하나로 시작하자. {q}', '{opp}전을 보고 나서 이 질문이 떠나지 않았다. {q}', '이번 주 독자 편지에도 같은 질문이 많았다. {q}', '{q} 이번 주 내내 붙잡고 있던 질문이다.', '{q} 쉬운 질문 같지만 답은 간단하지 않다.', '경기장을 나서며 동료 기자가 물었다. {q}'],
    number: ['{num}. 이번 칼럼은 이 숫자 하나에서 시작한다.', '숫자 하나를 먼저 적어 둔다. {num}.', '{num}. 숫자는 차갑지만, 오늘은 꽤 많은 걸 말해 준다.', '{num}. 기록지에서 이 숫자에 밑줄을 그었다.', '오늘의 숫자는 {num}.', '{num}. 이 숫자를 그냥 지나칠 수 없었다.'],
    memory: ['{back} 오늘 그 이야기를 다시 꺼내야겠다.', '{back} 그때 쓴 글을 다시 읽어 봤다.', '{back} 기억하는 독자가 있을지 모르겠다.', '{back}', '{back} 그 문장이 오늘 다시 떠올랐다.'],
    confess: ['솔직히 고백하면, 경기 전 나는 {doubt}', '경기 전에 써 둔 칼럼을 지웠다. 나는 {doubt}', '이번 주 원고는 두 번 썼다. 처음 원고에서 나는 {doubt}', '틀린 걸 먼저 인정하자. {doubt}', '예상은 빗나갔다. {doubt}', '고백부터 해야겠다. {doubt}']
  };
  var SHAPES = { scene: ['open', 'claim', 'evidence', 'ctx', 'counter', 'verdict'], question: ['open', 'evidence', 'claim', 'moment', 'counter', 'ctx', 'verdict'], number: ['open', 'claim', 'moment', 'counter', 'evidence', 'ctx', 'verdict'], memory: ['open', 'claim', 'moment', 'evidence', 'ctx', 'counter', 'verdict'], confess: ['open', 'moment', 'evidence', 'claim', 'ctx', 'counter', 'verdict'] };
  // the wider view: the season so far, today's names, an earlier match (any angle)
  var CTX = [
    ['{played}경기 {won}승 {drawn}무 {lost}패, 승점 {pts}.', '지금까지 {played}경기에서 {won}번 이기고 {lost}번 졌다.', '{played}경기를 치른 지금 성적은 {won}승 {drawn}무 {lost}패다.', '시즌 성적표는 {won}승 {drawn}무 {lost}패, 승점 {pts}.', '{played}경기에서 모은 승점이 {pts}이다.', '{won}승 {drawn}무 {lost}패가 지금 이 팀의 이력서다.', '{played}번 싸워 {won}번 웃었다.', '승점 {pts}점은 {played}경기 동안 쌓은 결과다.', '{won}번 이기고 {drawn}번 비기고 {lost}번 졌다, {played}경기 동안.', '이번 시즌 {played}경기의 장부엔 {won}승 {drawn}무 {lost}패가 적혀 있다.', '{played}경기, 승점 {pts}, {won}승.', '승리 {won}, 무승부 {drawn}, 패배 {lost}.', '{played}경기를 지나며 승점 {pts}점을 손에 넣었다.', '지금까지의 기록은 {won}승 {drawn}무 {lost}패로 요약된다.'],
    ['선두 {leader}와는 {gap}점 차다.', '1위 {leader}까지 승점 {gap}.', '{leader}와의 거리는 {gap}점이다.', '맨 위의 {leader}와는 {gap}점이 벌어져 있다.', '{leader:을/를} 따라잡으려면 {gap}점을 줄여야 한다.', '선두는 {leader}, 우리와 {gap}점 차.', '{gap}점이 {leader:과/와} 우리 사이의 거리다.', '위를 보면 {leader:이/가} {gap}점 앞에 있다.', '{leader}의 뒷모습이 {gap}점 거리에 보인다.', '선두 {leader:은/는} 우리보다 {gap}점을 더 가졌다.', '{leader:과/와} 우리 사이엔 승점 {gap}점이 놓여 있다.', '{gap}점, 1위 {leader}까지 남은 거리.', '{leader:이/가} 맨 위에서 {gap}점 앞서 달린다.'],
    ['{sgf}골을 넣고 {sga}골을 내줬다.', '시즌 득실은 {sgf}-{sga}.', '넣은 골 {sgf}, 내준 골 {sga}.', '{sgf}득점 {sga}실점이 팀의 균형을 말해 준다.', '골문 앞 숫자는 {sgf}대 {sga}.', '이번 시즌 {sgf}골을 넣는 동안 {sga}골을 허용했다.', '골 기록장엔 {sgf}골과 {sga}실점이 적혀 있다.', '{sga}골을 내주는 동안 {sgf}골을 넣었다.', '득점 {sgf}, 실점 {sga}.', '시즌 득점은 {sgf}, 실점은 {sga}.', '우리 골망은 {sga}번, 상대 골망은 {sgf}번 흔들렸다.', '{sgf}골과 {sga}실점, 그 차이가 지금 순위를 만들었다.', '공격은 {sgf}골, 수비는 {sga}실점을 기록 중이다.', '{sgf}-{sga}라는 시즌 득실이 많은 걸 설명한다.'],
    ['오늘 가장 빛난 이름은 {star}, 평점 {sr}.', '평점표 맨 위엔 {star}의 이름이 있다.', '{star:은/는} 오늘 {sr}점을 받았다.', '{star}의 {sr}점도 기억해 둘 만하다.', '오늘 경기의 얼굴은 평점 {sr}의 {star:이었다/였다}.', '{star:이/가} 오늘 평점 {sr:로/으로} 가장 높았다.', '오늘 누구보다 많이 보인 선수는 {star}다.', '{star}에게 준 {sr}점은 후한 평가가 아니다.', '{sr}점, 오늘 {star}의 몫이다.', '본지 평점 {sr}점을 받은 {star}부터 칭찬하자.', '{star:은/는} 평점 {sr:을/를} 받을 자격이 있었다.', '오늘의 주인공 자리는 {star}에게 돌아갔다.', '{star}의 하루는 {sr}점짜리였다.'],
    ['{ts:은/는} 벌써 시즌 {tg3}골이다.', '팀 득점 1위 {ts}의 골 수는 {tg3}.', '{ts}의 시즌 {tg3}골은 이 팀의 큰 재산이다.', '득점표 맨 위엔 {tg3}골의 {ts:이/가} 있다.', '{tg3}골을 넣은 {ts:이/가} 앞에서 버티고 있다.', '골이 필요할 때 {ts:이/가} 있다, 벌써 {tg3}골.', '{ts}의 골 수는 어느새 {tg3}개가 됐다.', '팀 최다 득점자 {ts}, 시즌 {tg3}골.', '{ts:이/가} 넣은 {tg3}골이 없었다면 순위는 지금과 달랐을 것이다.', '{tg3}골, {ts}의 이름 옆에 붙은 숫자다.', '{ts}의 득점 행진은 {tg3}골까지 왔다.', '시즌 {tg3}골을 기록 중인 {ts:은/는} 이 팀 공격의 중심이다.'],
    ['다음은 {ndate} {next}전이다.', '{ndate}에는 {next:을/를} 만난다.', '곧 {nha}에서 {next}전이 기다린다.', '{next}전이 다음 시험대다.', '{nha}에서 맞을 {next}전이 벌써 궁금하다.', '다음 상대 {next:은/는} 만만한 팀이 아니다.', '{ndate} {next}전까지 남은 시간은 길지 않다.', '{next}전 준비는 오늘 밤부터 시작된다.', '이제 시선은 {next}전으로 향한다.', '{ndate}, {next:이/가} 다음 문을 두드린다.', '{nha} {next}전이 이 흐름의 다음 장이다.', '다음 페이지엔 {next}전이 적혀 있다.'],
    ['지금 속도({ppg}점)라면 시즌이 끝날 때 승점은 {pace}점 안팎이다.', '경기당 {ppg}점, 이대로 가면 최종 승점은 {pace}점 근처다.', '계산기를 두드려 보면 이 페이스의 끝은 승점 {pace}점이다.', '이 속도를 유지하면 {pace}점에 닿는다.', '경기당 승점 {ppg}, 시즌 끝 예상치는 {pace}점.', '{pace}점, 지금 페이스가 가리키는 시즌 최종 승점이다.', '이 흐름이 이어지면 승점 {pace}점으로 시즌을 마친다.', '경기당 {ppg}점씩 쌓으면 {pace}점이 된다.', '산수로만 보면 이 팀의 종착지는 승점 {pace}점이다.', '지금 페이스는 시즌 승점 {pace}점짜리다.'],
    ['홈에서 {hw}승 {hd}무 {hl}패, 원정에서 {aw}승 {ad}무 {al}패.', '안방 성적 {hw}승 {hd}무 {hl}패, 적지 성적 {aw}승 {ad}무 {al}패.', '홈과 원정을 나눠 보면 {hw}승 {hd}무 {hl}패와 {aw}승 {ad}무 {al}패다.', '원정에서 {aw}승 {ad}무 {al}패, 홈에서는 {hw}승 {hd}무 {hl}패.', '홈 {hw}승, 원정 {aw}승.', '안방에서 {hw}번, 적지에서 {aw}번 이겼다.', '원정 성적({aw}승 {ad}무 {al}패)과 홈 성적({hw}승 {hd}무 {hl}패)을 나란히 놓아 보자.', '홈에서 진 건 {hl}번, 원정에서 진 건 {al}번이다.', '원정길에서 거둔 승리가 {aw}번이다.', '홈 팬 앞에서 {hw}승 {hd}무 {hl}패를 기록했다.']];
  var ELAB = {
    W: ['', '', '', '', '이긴 날에 이런 말을 하는 게 김빠지는 일이라는 건 안다.', '이긴 날일수록 이런 이야기를 해야 한다.', '승점 3은 이미 받았다. 이제는 이유를 따질 차례다.', '결과에 취하면 이 부분을 놓친다.', '{opp}전 승리가 그걸 보여 줬다.', '이기는 경기 속에도 질문은 남는다.', '팬들은 이미 알고 있을지도 모른다.', '오늘 경기장에서 그걸 다시 확인했다.', '{sc:이라는/라는} 점수 안에 답이 있다.', '좋을 때 짚어 두는 게 나중에 덜 아프다.'],
    L: ['', '', '', '', '진 날에 하는 말은 변명처럼 들리기 쉽다. 그래도 해야겠다.', '{sc} 패배를 두고 할 말은 많지만, 하나만 하겠다.', '패배는 아프지만 숨길 필요는 없다.', '오늘 같은 날이 오히려 기회다.', '화가 난 팬들의 마음도 이해한다.', '결과만 보면 할 말이 없다. 그래도 들여다봐야 한다.', '진 경기에서 배울 게 더 많다는 말은 반만 맞다.', '{opp}에게 진 이유를 한 줄로 줄이긴 어렵다.'],
    D: ['', '', '', '', '비긴 경기는 해석하기 나름이다.', '승점 1을 어떻게 볼지는 다음 경기가 정한다.', '무승부는 두 가지 얼굴을 가진다.', '이긴 것도 진 것도 아닌 날, 오히려 많은 게 보인다.', '{sc:이라는/라는} 점수는 많은 걸 숨기고 있다.', '애매한 결과일수록 숫자를 꼼꼼히 봐야 한다.', '어떤 팬은 아쉬워하고 어떤 팬은 안도했을 것이다.'] };
  // a sentence that tells the reader what the numbers mean (optional, never two in a row the same)
  var SOWHAT = ['', '', '', '', '', '숫자 하나하나는 작지만, 모아 보면 방향이 보인다.', '이 숫자들이 한 방향을 가리킨다는 게 중요하다.', '기록은 감정보다 늦게 오지만, 더 오래 남는다.', '여기서 눈여겨볼 건 꾸준함이다.', '좋은 팀과 운 좋은 팀은 이런 데서 갈린다.', '데이터는 칭찬도 비난도 하지 않는다. 그저 보여 줄 뿐이다.', '숫자는 이 정도로 해 두자.', '이 숫자들을 기억해 두자.', '기록지는 거짓말을 하지 않는다.', '숫자 뒤에는 늘 사람이 있다.', '이런 숫자는 한 번 더 들여다볼 가치가 있다.', '표정은 숨겨도 기록은 숨길 수 없다.', '기록은 쌓일수록 정직해진다.', '숫자는 이 팀의 성격을 보여 준다.', '이 기록에는 감독의 색깔이 묻어 있다.', '작은 숫자가 큰 흐름을 만든다.', '이런 기록은 시즌 끝에 다시 보면 더 선명해진다.', '이 숫자가 계속 쌓이면 이야기가 된다.', '기록 속에 팀의 습관이 보인다.', '결과보다 과정이 먼저 보이는 숫자다.', '이 숫자들은 시즌 뒤에도 기억될 만하다.', '숫자는 늘 한발 늦게 진실을 말한다.', '이 기록이 이 팀을 설명해 준다.', '기록은 지난 경기들의 요약본이다.'];
  var REBUT = ['', '', '', '그래도 나는 생각을 바꾸지 않겠다.', '맞는 말이다. 하지만 그게 전부는 아니다.', '그 점까지 감안해도 결론은 같다.', '다만 그 반론이 오늘 경기를 설명하지는 못한다.', '이 부분은 다음 몇 경기가 답해 줄 것이다.', '그 걱정을 지우려면 증명밖에 없다.', '나도 그 점이 마음에 걸린다. 그래서 더 지켜보려 한다.', '하지만 축구는 가정이 아니라 기록으로 말한다.', '그렇다고 오늘 본 것을 부정할 이유는 없다.', '이 반론이 틀렸다고 말하려는 게 아니다. 순서의 문제다.', '그래서 이 칼럼은 단정 대신 관찰을 택한다.', '한 경기 더 보고 판단해도 늦지 않다.', '반론은 반론대로 받아 두자.', '그래도 방향은 맞다고 본다.', '그 우려가 현실이 될지는 지켜볼 일이다.', '다만 지금까지의 증거는 내 쪽이다.', '그 말에 귀를 닫을 생각은 없다.', '하지만 오늘 경기는 다른 이야기를 했다.', '틀릴 수도 있다는 걸 안다. 그래도 쓴다.', '의심은 건강하다. 확신은 기록이 준다.', '지금은 그 걱정보다 오늘의 증거가 무겁다.', '다음 경기가 그 논쟁을 정리해 줄 것이다.', '그 반론을 이길 방법은 결과뿐이다.', '시간이 누구 말이 맞는지 알려 줄 것이다.'];
  var KICK = ['', '', '', '', '{next}전이 끝나면 이 글을 다시 꺼내 보겠다.', '다음 주 이 자리에서 다시 이야기하자.', '틀렸다면 기꺼이 사과문을 쓰겠다.', '그때까지 이 생각은 유효하다.', '독자 여러분의 생각은 어떤가.', '시즌은 길다. 그래서 이 이야기도 계속된다.', '{ndate} {next}전, 답은 거기서 나온다.', '숫자는 다음 경기 뒤에 다시 세어 보자.', '이 팀의 다음 장이 궁금하다.', '이 생각이 맞는지는 순위표가 말해 줄 것이다.', '다음 호에서 다시 만나자.', '이 칼럼은 계속 지켜보겠다.', '판정은 다음 경기에서 내려진다.', '그때도 이 자리에서 같은 이야기를 할 수 있기를.', '이번 주는 여기까지.', '다음 결과가 이 글의 후속편이 될 것이다.', '이 팀의 다음 한 걸음을 기다린다.', '시즌이 끝날 때 이 글을 다시 읽어 보자.', '그날까지 이 생각을 붙들고 있겠다.', '이야기는 아직 끝나지 않았다.', '결론은 다음 경기가 쓴다.', '곧 다시 펜을 들겠다.'];
  var CTXL = ['', '', '', '', '', '', '', '시야를 조금 넓혀 보자.', '시즌 전체로 보면 이렇다.', '한 경기 밖으로 나와 보자.', '큰 그림도 봐야 한다.', '순위표를 펼쳐 보자.', '시즌의 지도 위에 오늘을 놓아 보자.', '오늘 하루만 보면 놓치는 게 있다.', '잠깐 숫자 몇 개를 더 꺼내 보자.', '시즌 전체의 그림도 봐야 한다.', '순위표 이야기도 빼놓을 수 없다.', '넓게 보면 또 다른 그림이 보인다.', '오늘 경기 밖의 숫자도 있다.', '시즌의 흐름 속에서 보면 이렇다.', '시선을 조금 뒤로 물려 보자.', '한 걸음 떨어져서 보자.', '긴 호흡으로 보자.', '시즌 장부를 펼쳐 보자.', '지금 이 팀의 좌표는 이렇다.'];
  var LINK = {
    evidence: ['', '', '', '', '', '', '', '', '근거는 이렇다.', '숫자를 보자.', '기록이 그걸 말해 준다.', '몇 가지를 짚어 보자.', '데이터는 이렇게 말한다.', '말로만 하지 말고 기록을 펼쳐 보자.', '증거를 대 보겠다.', '감이 아니라 기록 얘기다.', '이유를 들어 보자.', '경기 기록지를 다시 꺼냈다.', '그냥 하는 말이 아니다.', '내 말이 과장인지 확인해 보자.', '경기 뒤 기록을 한 줄씩 짚어 봤다.', '기록을 한 장씩 넘겨 보자.', '근거 없는 주장은 하지 않겠다.', '먼저 사실부터 정리하자.', '이건 느낌이 아니라 기록의 이야기다.', '경기 기록지가 내 편이다.', '증거는 충분하다.', '이 주장에는 뒷받침이 있다.', '숫자 몇 개면 충분하다.', '장부를 펼쳐 보자.', '팩트부터 보자.', '기록은 이렇게 남아 있다.', '하나씩 따져 보자.'],
    counter: ['', '', '', '', '', '', '', '', '반론을 하나 적어 두자.', '공평하게 말하자면,', '물론 다르게 볼 수도 있다.', '한 가지는 인정해야 한다.', '반대쪽 이야기도 들어 보자.', '그래도 조심스러운 부분은 있다.', '물론 아직 이르다는 말도 맞다.', '독자 중엔 고개를 저을 사람도 있을 것이다.', '여기서 한 발 물러서 보자.', '물론 반대 의견도 만만치 않다.', '하지만 걸리는 점도 있다.', '반대편 목소리도 들어 둘 필요가 있다.', '이쯤에서 찬물을 끼얹는 사람도 있을 것이다.', '쉽게 단정할 수는 없다.', '의심하는 목소리에도 이유는 있다.', '다른 해석도 가능하다.', '모두가 동의하지는 않을 것이다.', '브레이크를 거는 사람도 있다.', '한쪽 이야기만 하면 공정하지 않다.'],
    verdict: ['', '', '', '', '', '', '', '', '결론은 이렇다.', '그래서 나는 이렇게 본다.', '정리하자.', '내 결론은 단순하다.', '이번 주의 결론.', '그러니 이렇게 말하겠다.', '한 줄로 줄이면 이렇다.', '마지막으로 하나만.', '하고 싶은 말은 결국 이것이다.', '그래서다.', '그래서 내 답은 이렇다.', '이제 결론을 내자.', '결국 이렇게 정리된다.', '마지막으로 정리하자.', '오늘의 결론은 분명하다.', '칼럼을 맺으며 한마디.', '남은 말은 하나다.', '내가 내린 답은 이것이다.', '이 칼럼의 마지막 문장은 이것이다.', '길게 말했지만 요점은 하나다.'] };

  function column(c, M) {
    M = mem(M); var id = 'c|' + c.id; again(M, id, c); if (M.done[id]) return M.done[id];
    M.n++; var pk = picker(M, c.id, 'c.'), V = base(c), r = recentOf(c), k = Math.min(5, r.length);
    // numbers some angles lean on
    var rr = r.slice(0, k); V.k = k; V.rw = rr.filter(function (g) { return g.res === 'W'; }).length; V.rd = rr.filter(function (g) { return g.res === 'D'; }).length; V.rl = rr.filter(function (g) { return g.res === 'L'; }).length;
    V.rf = rr.reduce(function (s, g) { return s + g.gf; }, 0); V.ra = rr.reduce(function (s, g) { return s + g.ga; }, 0); V.cs = rr.filter(function (g) { return g.ga === 0; }).length; V.lk = rr.filter(function (g) { return g.ga > 0; }).length;
    V.hi = (c.rows || []).filter(function (x) { return x.r >= 7; }).length;
    var tb = c.table || {}; if (tb.pace && tb.played >= 4) { V.pace = tb.pace; V.ppg = tb.ppg != null ? n2(tb.ppg) : ''; }
    var ha = { h: [0, 0, 0], a: [0, 0, 0] }; r.forEach(function (g) { var x = ha[g.home ? 'h' : 'a']; x[g.res === 'W' ? 0 : g.res === 'D' ? 1 : 2]++; });
    if (r.length >= 6 && ha.h[0] + ha.h[1] + ha.h[2] >= 2 && ha.a[0] + ha.a[1] + ha.a[2] >= 2) { V.hw = ha.h[0]; V.hd = ha.h[1]; V.hl = ha.h[2]; V.aw = ha.a[0]; V.ad = ha.a[1]; V.al = ha.a[2]; }
    var ts = topScorer(c), s2 = (c.squad || []).filter(function (p) { return p.goals > 0 && p !== ts; }).sort(function (a, b) { return b.goals - a.goals; })[0];
    if (ts) { V.ts = ts.name; V.tg = ts.goals; V.tp = (c.table || {}).gf ? Math.round(ts.goals * 100 / c.table.gf) : ''; V.t2 = s2 ? s2.goals : 0; if (s2 && s2.goals > 0 && s2.name !== ts.name) { V.ts2 = s2.name; V.tg2 = s2.goals; } if (ts.goals >= 3) V.tg3 = ts.goals; }
    if (c.kid) { V.kn = c.kid.n; V.ka = c.kid.age; V.kr = n1(c.kid.r); V.kapp = c.kid.apps || ''; }
    if (c.sub) { V.sn = c.sub.n; V.sm = c.sub.m; V.sr2 = n1(c.sub.r); }
    if (V.osot != null) V.sv = Math.max(0, V.osot - c.ga);
    // the angle: best fit, but not one of the last AWIN
    var recentA = M.ang.slice(-AWIN), cand = A.map(function (a) { var s = a.score(c, V); if (recentA.indexOf(a.id) >= 0) s = s > 0 && a.id !== 'mood' ? s * 0.15 : s; return { a: a, s: s + (hash(c.id + a.id) % 100) / 400 }; }).filter(function (x) { return x.s > 0; }).sort(function (x, y) { return y.s - x.s; });
    if (cand.length > 1 && cand[0].a.id === M.ang[M.ang.length - 1]) cand.splice(0, 2, cand[1], cand[0]);  // toon-two-v1: never the same angle twice in a row (mood too)
    var ang = cand[0].a; M.ang.push(ang.id); if (M.ang.length > 30) M.ang = M.ang.slice(-30);
    // the shape: memory needs a past claim; not the last SWIN shapes
    var prev = M.hist.filter(function (h) { return h.id !== c.id; }).slice(-12), back = prev.length ? prev[hash(c.id + 'b') % prev.length] : null;
    var shapes = Object.keys(SHAPES).filter(function (s) { return (s !== 'memory' || back) && M.shp.slice(-SWIN).indexOf(s) < 0; });
    var shp = shapes[hash(c.id + 'shape' + M.n) % shapes.length] || 'scene'; M.shp.push(shp); if (M.shp.length > 20) M.shp = M.shp.slice(-20);
    var L = function (slot, list) { return typeof list === 'function' ? list(c, V, pk) : pk(ang.id + '.' + slot, list, V); };
    // the opening needs a moment, a question, a number, a past claim, or a doubt
    var g0 = (c.goals || []).filter(function (e) { return e.m != null; }).sort(function (a, b) { return a.m - b.m; }), dec = decisive(c) || g0[0];
    var OV = Object.assign({}, V);
    OV.m = dec ? dec.m : 90;
    var SU = { n: dec ? dec.n : '', opp: c.opp, club: c.club, m: dec ? dec.m : '' };
    var stU = 0, stO = 0; if (dec) g0.forEach(function (e) { if (e.m <= dec.m) { if (e.us) stU++; else stO++; } });
    SU.st = dec ? stU + '-' + stO : ''; SU.half = dec ? (dec.m <= 45 ? '전반' : '후반') : ''; SU.sc = c.gf + '-' + c.ga; if (dec && c.res === 'W') SU.wm = dec.m; if (dec && c.res === 'L') SU.lm = dec.m;
    OV.scene = dec ? (dec.us ? pk.opt('o.sc1', ['{m}분 {n}의 골이 승부를 갈랐다. 점수판은 {st:으로/로} 바뀌었다.', '{half} {m}분, {n:이/가} 골망을 흔들었다. 오늘 경기를 한 장면으로 줄이면 이것이다.', '점수가 {st:이/가} 된 건 {m}분이었다. 넣은 선수는 {n}.', '{wm}분에 나온 {n}의 골 이후 {opp:은/는} 끝내 따라오지 못했다.', '{n:은/는} {m}분에 자기 일을 했다. 기록지에 남은 건 골 하나지만 경기에 남긴 건 그 이상이다.', '{half} {m}분의 골. {n}의 이름은 기록지에 한 줄로 적혔지만, 경기는 그 줄에서 갈렸다.', '{m}분, 점수는 {st}. {n}의 발에서 나온 숫자다.'], SU)
      : pk.opt('o.sc2', ['{m}분 실점으로 점수는 {st:이/가} 됐다. 거기서부터는 쫓아가는 경기였다.', '{half} {m}분, {opp}의 골이 나왔다. 오늘 경기의 무게는 그 장면에 실려 있다.', '{m}분의 실점. 기록지에는 한 줄이지만 경기는 거기서 갈렸다.', '{opp:은/는} {lm}분에 골을 넣었고, {club:은/는} 그 뒤로 답을 찾지 못했다.', '실점 시각은 {m}분. 그 전과 후의 경기가 달랐다.', '{half} {m}분에 점수가 {st:으로/로} 바뀌었다. 되돌릴 시간은 있었지만 방법이 없었다.'], SU))
      : pk.opt('o.sc3', ['종료 휘슬과 함께 {sc} 경기가 끝났다.', '90분이 지나고 점수판에는 {sc:이/가} 남았다.', '{opp}전 기록지에는 골 시간이 남아 있지 않다. 그래서 숫자로 경기를 다시 읽는다.', '{sc}. 오늘 경기는 이 두 숫자에서 출발한다.'], SU);
    var QA = { runw: ['이 연승, 얼마나 믿어도 될까?', '연승은 실력일까, 일정 덕일까?', '이 흐름은 언제까지 갈까?'], slump: ['지금 {club}에 정말 필요한 건 무엇일까?', '어디서부터 꼬인 걸까?', '이 부진, 일시적인 걸까?'], ball: ['공을 더 오래 가진 팀이 경기를 지배한 걸까?', '점유율은 정말 중요한 숫자일까?', '공을 가지고 무엇을 했나?'],
      oneman: ['{ts:이/가} 침묵하는 날, {club:은/는} 누구에게 기대야 할까?', '{ts} 없는 {club:은/는} 상상할 수 있을까?', '골이 한 사람에게 몰리는 건 위험할까?'], table: ['지금 순위는 진짜 {club}의 자리일까?', '순위표를 얼마나 믿어야 할까?', '{pos}위라는 숫자가 말해 주는 건 무엇일까?'], kid: ['{kn}에게 지금 필요한 건 무엇일까?', '{kn:을/를} 언제까지 아껴 써야 할까?', '{ka}세 선수에게 이 무게는 적당할까?'],
      finish: ['오늘 결과, 실력이야 운이야?', '숫자와 점수, 어느 쪽을 믿어야 할까?', '골은 기회의 질을 따라올까?'], wall: ['이 수비, 진짜일까?', '무실점은 운일까, 구조일까?', '이 팀의 진짜 힘은 어디에 있을까?'], leak: ['왜 이렇게 쉽게 실점할까?', '수비 문제는 누구 책임일까?', '실점 장면들에 공통점이 있을까?'],
      gk: ['골키퍼 한 명이 승점을 만들 수 있을까?', '{gk} 없었으면 어땠을까?', '이 경기의 진짜 주인공은 누구였나?'], bench: ['벤치가 경기를 바꿀 수 있을까?', '선발과 교체, 경계는 어디일까?', '교체 카드는 얼마나 중요할까?'], next: ['{next}전, 우리는 준비가 됐을까?', '다음 경기가 왜 이렇게 중요할까?', '진짜 시험은 언제 오는가?'],
      season: ['이 시즌, 어디까지 갈 수 있을까?', '시즌의 절반, 우리는 어디쯤 와 있나?', '이 팀의 시즌을 한 문장으로 말하면?'], mood: ['오늘 경기에서 무엇을 가져가야 할까?', '이 경기는 어떤 의미였을까?', '결과 말고 남은 건 무엇일까?'] };
    OV.q = pk('o.q.' + ang.id, QA[ang.id] || QA.mood, OV);
    OV.num = V.xg != null && ang.id === 'finish' ? '기대 득점 ' + V.xg + ', 실제 골 ' + c.gf : V.poss != null && ang.id === 'ball' ? '점유율 ' + V.poss + '%' : ang.id === 'runw' ? V.run + '연승' : ang.id === 'wall' ? '최근 ' + k + '경기 무실점 ' + V.cs + '번' : ang.id === 'leak' ? '최근 ' + k + '경기 ' + V.ra + '실점' : ang.id === 'oneman' && V.ts ? V.ts + ' 시즌 ' + V.tg + '골' : V.pos ? V.pos + '위, 승점 ' + V.pts : c.gf + '-' + c.ga;
    OV.back = back ? fill(pk('o.bk', ['{d} {o}전 뒤 이 칼럼은 “{t}”라고 썼다.', '{d}, {o}전을 보고 나는 “{t}”라고 적었다.', '몇 주 전({d} {o}전) 이 자리에서 나는 “{t}”라고 주장했다.', '“{t}” — {d} {o}전 뒤 이 칼럼의 제목 아래 적은 문장이다.', '{o}전({d})이 끝나고 나는 “{t}”라고 썼다.', '이 칼럼은 {d}에 “{t}”라고 주장한 적이 있다.']), { d: back.md, o: back.opp, t: back.th }) : '';
    OV.doubt = pk('o.dt', c.res === 'W' ? ['이 경기를 질 거라고 생각했다. 틀렸다.', '{club}의 최근 흐름을 반쯤만 믿고 있었다.', '{opp}전은 비기면 다행이라고 봤다.', '선발 명단을 보고 걱정부터 했다.', '오늘은 버티는 경기가 될 거라고 썼다.']
      : c.res === 'L' ? ['오늘은 이길 거라고 믿었다.', '{opp:을/를} 너무 쉽게 봤다.', '경기 전 이미 승리 칼럼을 써 두었다.', '이 팀이 이런 식으로 질 거라곤 생각하지 못했다.', '{opp}전은 무난할 거라고 예상했다.'] : ['이 경기에서 승부가 날 거라고 봤다.', '{opp}전에 대해 다른 칼럼을 준비하고 있었다.', '누군가는 이길 거라고 생각했다.', '{club}의 승리를 점쳤다.'], OV);
    var paras = [], thesis = ang.thesis(c, V), pullT = '';
    SHAPES[shp].forEach(function (part) {
      if (part === 'open') { paras.push(shp === 'scene' && !OV.scene ? OV.q : pk('o.' + shp, OPEN[shp], OV)); return; }
      if (part === 'claim') { var el = pk.opt('el.' + c.res, ELAB[c.res] || ELAB.D, V); var cl = L('claim', ang.claim); pullT = String(cl).split(/(?<=[.?!])\s+/)[0]; if (shp === 'memory' && back) cl = (back.a === ang.id ? pk('o.bk2', ['그때와 같은 질문을 오늘 다시 던진다.', '오늘 경기는 그 주장에 대한 답처럼 보였다.', '그 주장이 맞았는지 확인할 때가 왔다.', '그 글을 쓴 뒤로 이 주제를 계속 지켜봤다.', '같은 주제로 돌아오는 건 그만큼 중요하기 때문이다.']) : pk('o.bk3', ['오늘은 조금 다른 이야기를 해야겠다.', '그 이야기와 오늘 경기는 이어져 있다.', '그 사이 팀의 고민이 바뀌었다.', '그때와 지금, 팀이 붙잡고 있는 질문이 다르다.', '오늘의 이야기는 그 글의 다음 장이다.', '주제는 바뀌었지만 뿌리는 같다.'])) + ' ' + cl; paras.push(cl + (el ? ' ' + el : '')); return; }
      if (part === 'evidence') { var ev = pk.many(ang.id + '.ev', ang.evidence, V, 3), lead = pk.opt('lk.ev', LINK.evidence);
        var sw = pk.opt('sw', SOWHAT); paras.push((lead ? lead + ' ' : '') + ev.join(' ') + (sw ? ' ' + sw : '')); return; }
      if (part === 'moment') { var ml = pk.opt('lk.mo', ['', '', '{m}분을 떠올려 보자.', '기억나는 장면이 하나 있다.', '오늘 경기의 한 장면부터 적자.', '{opp}전의 한 장면.', '경기 뒤에도 머릿속에 남은 장면이 있다.', '이 장면은 적어 둘 만하다.'], OV); if (OV.scene) paras.push((ml ? ml + ' ' : '') + OV.scene); return; }
      if (part === 'ctx') { var evT = paras.join(' '), CX = CTX.map(function (f, i) { return (i === 0 && (V.played || 0) < 3) || (i === 0 && V.won != null && evT.indexOf(V.won + '승') >= 0) || (i === 1 && V.leader && (evT.indexOf(V.leader) >= 0 || evT.indexOf('1위와') >= 0 || evT.indexOf('선두') >= 0)) || (i === 2 && V.sgf != null && (evT.indexOf('득점 ' + V.sgf) >= 0 || evT.indexOf(V.sgf + '골') >= 0)) || (i === 3 && V.star && evT.indexOf(V.star) >= 0) ? [] : f; }), cx = pk.many('cx', CX, V, 2 + (hash(c.id + 'c4') % 2)), lx = pk.opt('lk.cx', CTXL), rc = recall(c, V, pk); if (cx.length || rc) paras.push((lx ? lx + ' ' : '') + cx.join(' ') + (rc ? ' ' + rc : '')); return; }
      if (part === 'counter') { var lc = pk.opt('lk.co', LINK.counter); var rb = pk.opt('rb', REBUT, V); paras.push((lc ? lc + ' ' : '') + L('counter', ang.counter) + (rb ? ' ' + rb : '')); return; }
      if (part === 'verdict') { var lv = pk.opt('lk.ve', LINK.verdict), close = L('verdict', ang.verdict); if (back && shp !== 'memory' && hash(c.id + 'cb') % 3 === 0) close += ' ' + fill(pk.opt('o.cb', ['{d} {o}전 뒤에 쓴 “{t}”라는 말은 아직 유효하다.', '참고로 {d}에 이 칼럼은 “{t}”라고 썼다. 그 생각은 지금도 같다.', '{d}에 쓴 “{t}”라는 문장을 아직 지우지 않았다.', '{o}전 뒤 “{t}”라고 쓴 적이 있다. 오늘도 그 말을 거둘 생각은 없다.', '“{t}” — {d}의 그 주장은 오늘 조금 더 단단해졌다.', '{d}의 칼럼(“{t}”)과 같은 결론이라는 점도 적어 둔다.']), { d: back.md, o: back.opp, t: back.th }); var kk = pk.opt('kk', KICK, V); paras.push((lv ? lv + ' ' : '') + close + (kk ? ' ' + kk : '')); }
    });
    var title = L('title', typeof ang.title === 'function' ? ang.title(c, V) : ang.title);
    var esK = Object.keys(ESSAYS).filter(function (k2) { var E2 = ESSAYS[k2]; if (E2.a !== ang.id) return false; try { return !!E2.when(c, V) && E2.P.every(function (alts) { return alts.some(function (t) { return has(t, V); }); }); } catch (e) { return false; } })[0];
    M.es = M.es || {}; var esU = esK ? (Array.isArray(M.es[esK]) ? M.es[esK] : []).filter(function (n) { return M.n - n < 100; }) : []; if (esK && esU.length >= Math.min.apply(null, ESSAYS[esK].P.map(function (x) { return x.length; }))) esK = null;
    // col-essay-v3 (coordinator 12-22: the sentence mixer must not print in a first season): when the picked subject has no fresh essay left, another
    //   essay whose condition this match meets is printed instead (the one used least lately); the mixer is the last resort only.
    if (!esK) { var esN = 0, esB = null, esBu = Infinity; Object.keys(ESSAYS).forEach(function (k3) { var E4 = ESSAYS[k3], ok3 = false; try { ok3 = !!E4.when(c, V) && E4.P.every(function (alts) { return alts.some(function (t) { return has(t, V); }); }); } catch (e4) { }
        if (!ok3) return; var u3 = (Array.isArray(M.es[k3]) ? M.es[k3] : []).filter(function (n) { return M.n - n < 100; }); if (u3.length >= Math.min.apply(null, E4.P.map(function (x) { return x.length; }))) return;
        var last3 = u3.length ? u3[u3.length - 1] : 0, sc3 = last3 * 10 + u3.length + (hash(c.id + k3) % 7) / 10; if (sc3 < esBu) { esBu = sc3; esB = k3; esN = u3; } });
      if (esB) { esK = esB; esU = esN; } }   // each paragraph has two written versions: a third use would reprint one, so the mixer writes that one
    if (esK) { esU.push(M.n); M.es[esK] = esU; var E3 = ESSAYS[esK]; M.esu = M.esu || {}; paras = E3.P.map(function (alts, i) { var best = -1, bu = Infinity; alts.forEach(function (t, j) { if (!has(t, V)) return; var u = M.esu[esK + '.' + i + '.' + j] || 0; if (u < bu) { bu = u; best = j; } }); if (best < 0) return ''; M.esu[esK + '.' + i + '.' + best] = M.n; return fill(alts[best], V); });   // the version of each paragraph that was printed longest ago
      title = pk('es.' + esK + '.t', E3.T, V); thesis = pk('es.' + esK + '.d', E3.D, V); pullT = String(paras[1] || '').split(/(?<=[.?!])\s+/).filter(function (x) { return x.length >= 14 && x.length <= 46; })[0] || ''; shp = 'essay'; }
    // col-note-v1 (coordinator 12-22: no mixer column in a season): a week with no fresh essay prints the columnist's short record note instead:
    //   it argues nothing, it copies the record down. Facts only, so it can come round again without reading as a repeated opinion.
    if (!esK && V.sh != null && V.osh != null) { var nI = (M.note = (M.note || 0) + 1), nf = function (t) { return has(t, V) ? fill(t, V) : ''; }, np = [];
      np.push(nf(['{opp}전 {sc}. 이번 주는 주장을 세우지 않는다. 기록만 옮겨 적고 판단은 읽는 분께 맡긴다.', '{opp}전은 {sc:으로/로} 끝났다. 할 말을 고르다 그만두었다. 이런 주에는 숫자를 그대로 적어 두는 편이 정직하다.', '{sc}. {opp}전에 대해서는 의견보다 기록이 먼저다. 이번 주 이 자리는 기록 노트로 대신한다.'][nI % 3]));
      np.push([nf('슈팅은 {club} {sh}개, {opp} {osh}개.'), nf('골문으로 향한 것은 {sot}개와 {osot}개.'), nf('기대 득점은 {xg} 대 {oxg}.'), nf('공을 가진 시간은 {poss}% 대 {oposs}%.')].filter(Boolean).join(' '));
      np.push([nf('시즌 기록은 {played}경기 {won}승 {drawn}무 {lost}패, {sgf}득점 {sga}실점.'), nf('승점 {pts}, 순위는 {pos}위.'), nf('팀 최다 득점은 {ts}, {tg}골.'), nf('오늘 최고 평점은 {star}, {sr}.')].filter(Boolean).join(' '));
      np.push(nf(['다음은 {next}전이다. 그 경기가 끝나면 다시 쓸 말이 생길 것이다.', '{next}전 뒤에 이 숫자들을 다시 꺼내 보겠다. 달라진 것이 있으면 그때 쓰겠다.', '기록은 여기까지다. 해석은 {next}전을 보고 나서 붙여도 늦지 않다.'][nI % 3]) || '기록은 여기까지다.');
      paras = np.filter(Boolean); title = ['이번 주는 기록만 적는다', '칼럼니스트의 기록 노트', '말 대신 숫자'][nI % 3]; thesis = ['의견이 없는 주에는 기록을 남긴다', '판단은 독자의 몫으로 둔다', '숫자를 그대로 옮긴다'][nI % 3]; pullT = ''; shp = 'note'; }
    var out = { kick: '칼럼 · ' + (c.comp || '리그'), title: title, dek: thesis, by: '한도윤 · FM 스포츠 데일리 칼럼니스트', paras: paras.map(function (p) { return p.replace(/\s{2,}/g, ' ').trim(); }).filter(Boolean), pull: pullT && pullT !== thesis ? pullT : thesis, angle: ang.id, shape: shp };
    M.hist.push({ id: c.id, a: ang.id, th: thesis, md: c.md || '', opp: c.opp }); M.done[id] = out; M.dk.push(id); prune(M); return out;
  }
  // one sentence about an earlier match of the season (1면 달력 or the recent list), different each time
  function recall(c, V, pk) {
    var cal = (c.cal || []).filter(function (x) { return x && x.id !== c.id && x.head; }), r = recentOf(c).slice(1, 8);
    var big = r.slice().sort(function (a, b) { return (b.gf - b.ga) - (a.gf - a.ga); })[0], bad = r.slice().sort(function (a, b) { return (a.gf - a.ga) - (b.gf - b.ga); })[0];
    var opts = [];
    if (cal.length) { var x = cal[hash(c.id + 'cal') % cal.length]; opts.push(fill(pk.opt('rc.cal', ['{d} {o}전 1면 제목은 “{h}”였다.', '{d} 본지 1면 제목은 “{h}”였다. 그때와 비교해 보면 흐름이 보인다.', '{d} {o}전 뒤 1면에는 “{h}”라는 제목이 걸렸다.', '“{h}”라는 1면 제목을 기억하는가. {d} {o}전 뒤였다.', '{o}전({d}) 1면 제목이 “{h}”였다는 걸 떠올려 보자.', '{d} 신문을 꺼내 보면 “{h}”라는 제목이 있다.', '{d} {o}전이 끝났을 때 우리는 “{h}”라고 썼다.', '{o}전 다음 날 1면 제목은 “{h}”. 그 사이 많은 게 바뀌었다.']), { d: x.md || '', o: x.opp, h: x.head })); }
    if (big && big.gf - big.ga >= 2) opts.push(fill(pk.opt('rc.big', ['{o:을/를} {s:로/으로} 꺾은 날을 떠올려 보자.', '{o}전 {s} 대승이 아직 기억에 남아 있다.', '{s:로/으로} 이긴 {o}전, 그날의 팀을 생각해 보라.', '얼마 전 {o:을/를} {s:로/으로} 눌렀다.', '{o}전 {s} 승리가 이 팀의 최고점이었다.', '{s}, {o}전 스코어를 기억하는 독자라면 내 말을 이해할 것이다.', '{o:을/를} {s:로/으로} 돌려보낸 경기가 기준점이다.', '{o}전 {s}의 기억은 아직 생생하다.', '{s} 대승을 거둔 {o}전과 오늘을 겹쳐 보자.', '{o}전에서 보여 준 {s}의 힘을 다시 꺼내야 할 때다.', '{o}전 {s}, 이 팀이 가장 빛났던 밤 중 하나였다.', '{o} 골문을 {s:로/으로} 열어젖힌 날도 있었다.']), { o: big.opp, s: big.gf + '-' + big.ga }));
    if (bad && bad.ga > bad.gf) opts.push(fill(pk.opt('rc.bad', ['{o}전 {s} 패배가 그리 오래전 일이 아니다.', '{o}에게 {s:로/으로} 진 날도 있었다.', '{s:로/으로} 무너진 {o}전을 잊으면 안 된다.', '불과 몇 주 전 {o}전 {s}의 기억이 있다.', '{o}전 {s}, 그날의 라커룸은 조용했다.', '{o}에게 {s:로/으로} 진 뒤 많은 게 흔들렸다.', '{o}전 {s}의 상처는 아직 다 아물지 않았다.', '{s:로/으로} 끝난 {o}전 뒤의 침묵을 기억한다.', '{o}전 {s}, 그날의 교훈은 유효하다.', '{o}에게 내준 {s}의 밤을 떠올리면 오늘이 달리 보인다.', '{o}전 {s} 패배 이후 무엇이 달라졌는지 묻고 싶다.', '{s} 패배를 당한 {o}전이 아직 마음에 걸린다.']), { o: bad.opp, s: bad.gf + '-' + bad.ga }));
    opts = opts.filter(Boolean); return opts.length ? opts[hash(c.id + 'rc') % opts.length] : '';
  }

  // col-essay-v1 (jacob 12-22 '칼럼은 진짜 축구칼럼의 퀄리티' + coordinator read: sentence mixing has no thread): for the common angles the column is
  //   ONE argument written as whole paragraphs (question → claim → the record as proof → the other side → verdict). Each paragraph has
  //   alternatives written for the same argument, so they connect in any pick; only record values fill the slots. Other angles keep the mixer.
  var ESSAYS = {
    finishUp: { a: 'finish', when: function (c, V) { return c.res === 'W' && V.xg != null && V.oxg != null && c.gf - parseFloat(V.xg) >= 0.9 && parseFloat(V.xg) - parseFloat(V.oxg) < 0.8; },
      T: ['{gf}골과 {xg} 사이', '넣은 골, 만든 기회', '점수판이 말하지 않는 것'], D: ['이긴 경기에서 먼저 봐야 할 숫자는 점수가 아니다', '결정력은 빌려 쓰는 것이고, 기회는 버는 것이다', '오늘의 {gf}골을 다음 주에도 기대할 수 있는가'],
      P: [['{opp}전 {sc} 승리를 두고 완승이라는 말이 나온다. 점수만 보면 그렇다. 그런데 기록지의 다른 줄에는 {xg:이라는/라는} 숫자가 적혀 있다. {club:이/가} 만든 기회의 크기를 합치면 한 경기 {xg}골 정도였다는 뜻이다. 실제로 넣은 골은 {gf}개다.', '{sc}. 이긴 날에는 점수만 읽고 신문을 덮기 쉽다. 나는 한 줄 더 내려가 기대 득점 칸을 봤다. {club} {xg}, {opp} {oxg}. 점수판과는 꽤 다른 경기가 거기 적혀 있었다.'],
        ['이 차이를 어떻게 읽을지가 오늘 칼럼의 전부다. 내 생각은 이렇다. 기회보다 많이 넣은 날은 실력과 운이 함께 온 날이고, 그 가운데 다음 주에도 남는 것은 실력 쪽뿐이다. 결정력은 들쭉날쭉하지만 기회를 만드는 능력은 꾸준하다.', '나는 오늘 승리를 깎아내릴 생각이 없다. 다만 구분은 해야 한다. 골은 결과이고 기회는 과정이다. 결과는 주마다 흔들리지만 과정은 쉽게 변하지 않는다. 그래서 이긴 날일수록 과정을 봐야 한다.'],
        ['기록을 보자. {club}의 슈팅은 {sh}개였고 그중 {sot}개가 골문으로 향했다. {opp:은/는} {osh}개를 쏴 {osot}개를 골문 안으로 보냈다. 기대 득점은 {xg} 대 {oxg}. 이 숫자만 놓고 보면 {gf}-{ga}보다 훨씬 좁은 경기였다.', '숫자를 나란히 놓으면 이렇다. 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot}, 기대 득점 {xg} 대 {oxg}. {club:은/는} 상대보다 압도적으로 많은 기회를 만든 게 아니다. 만든 기회를 놓치지 않았을 뿐이다.'],
        ['반론은 안다. 결정력도 실력이라는 말이다. 맞는 말이다. 좋은 공격수는 평균보다 많이 넣는다. 하지만 한 시즌 내내 만든 기회보다 훨씬 많이 넣는 팀은 없다. 오늘 같은 날이 서너 번 이어지면 그건 팀이 강해진 게 아니라 평균으로 돌아갈 날이 가까워진 것이다.', '물론 넣을 수 있을 때 넣는 것도 능력이다. 오늘의 골들을 운이라고만 부르면 선수들에게 실례다. 그래도 감독이 믿어야 할 숫자는 {gf:이/가} 아니라 {xg:이다/다}. 다음 경기를 준비할 때 쓸 수 있는 건 그쪽이기 때문이다.'],
        ['그러니 오늘은 기뻐하되 숙제는 적어 두자. 다음 {next}전에서 볼 것은 점수가 아니라 슈팅 수와 기회의 질이다. 기회가 늘면 오늘의 승리는 시작이었던 것이고, 그대로라면 오늘은 좋은 하루였던 것이다.', '승점 3은 이미 순위표에 올라갔다. 남은 질문은 하나다. {club:은/는} 다음 주에 오늘보다 많은 기회를 만들 수 있는가. 그 답이 "그렇다"일 때 이 칼럼은 기꺼이 틀린 글이 되겠다.', '오늘의 {gf}골은 기록에 남는다. 지워지지 않는다. 다만 감독의 수첩에는 {gf} 옆에 {xg:이/가} 함께 적혀 있어야 한다. 앞의 숫자는 오늘을 설명하고, 뒤의 숫자는 앞으로를 설명한다.']] },
    finishDown: { a: 'finish', when: function (c, V) { return c.res !== 'W' && V.xg != null && V.oxg != null && parseFloat(V.xg) - c.gf >= 0.9 && parseFloat(V.xg) >= parseFloat(V.oxg) + 0.25 && V.sh >= V.osh; },
      T: ['들어가지 않은 골들', '기회는 있었다', '{xg}의 위로'], D: ['진 날에도 남는 것이 있다면 기회의 숫자다', '골이 없었던 경기와 기회가 없었던 경기는 다르다', '결과가 나쁠 때 과정을 버리면 둘 다 잃는다'],
      P: [['{opp}전 {sc}. 결과는 변명할 수 없다. 그래도 나는 오늘 경기를 "못한 경기"라고 쓰지 않겠다. 기대 득점은 {xg:이었다/였다}. {club:이/가} 만든 기회를 합치면 그만큼의 골이 나왔어야 했다. 실제 골은 {gf}개였다.', '점수는 {sc:이었고/였고}, 기록지에는 기대 득점 {xg:이/가} 적혀 있다. 두 숫자 사이의 거리가 오늘 경기의 이름이다. 만들 만큼 만들고도 넣지 못한 날이었다.'],
        ['이런 날 팀이 할 수 있는 가장 나쁜 선택은 과정을 의심하는 것이다. 골이 안 들어간 것과 기회를 못 만든 것은 전혀 다른 문제다. 앞의 것은 대개 시간이 고쳐 주고, 뒤의 것은 시간이 지날수록 나빠진다. 오늘은 앞쪽이었다.', '내 주장은 단순하다. 오늘의 패인은 방법이 아니라 마무리다. 방법이 틀렸다면 슈팅 자체가 나오지 않는다. 오늘은 나왔다. 그렇다면 바꿔야 할 것은 전술판이 아니라 골문 앞의 침착함이다.'],
        ['기록이 그 말을 뒷받침한다. {club:은/는} {sh}번 슈팅해 {sot}번 골문을 겨냥했다. {opp}의 슈팅은 {osh}개, 유효 슈팅은 {osot}개였다. 기대 득점은 {xg} 대 {oxg}. 같은 경기를 열 번 하면 절반 넘게 다른 결과가 나왔을 숫자다.', '슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot}, 기대 득점 {xg} 대 {oxg}. 숫자는 {club} 쪽으로 기울어 있었다. 기울지 않은 것은 점수판 하나였다.'],
        ['숫자 타령이라는 반론이 나올 것이다. 축구는 골로 말하는 경기이고, 넣지 못한 팀이 기회를 말하는 건 듣기 좋은 변명이라는 것이다. 틀린 말이 아니다. 이런 경기가 세 번, 네 번 이어진다면 그때는 마무리도 실력의 문제로 봐야 한다.', '물론 위험한 위로다. 기대 득점은 누가 그 기회를 받았는지 묻지 않는다. 같은 자리에서 같은 선수가 계속 놓친다면 그건 운이 아니다. 다음 몇 경기에서 확인해야 할 대목이다.'],
        ['그래서 결론은 인내다. 오늘 만든 기회를 다음 {next}전에서도 만든다면 골은 따라온다. 지금 필요한 건 새로운 계획이 아니라 같은 계획을 한 번 더 믿는 일이다.', '이 팀에 지금 필요한 말은 "다르게 하자"가 아니라 "한 번 더 하자"다. 기회의 숫자가 유지되는 한, 나는 오늘 결과를 일시적인 것으로 적어 두겠다.']] },
    runw: { a: 'runw', when: function (c, V) { return V.run >= 3 && V.sgf != null; },
      T: ['{run}연승을 의심하는 법', '연승의 안쪽', '이기는 버릇'], D: ['연승은 결과가 아니라 내용으로 검증해야 한다', '{run}번 이긴 팀에게 물어야 할 것', '좋은 흐름일 때 묻지 않으면 나쁜 흐름일 때 답이 없다'],
      P: [['{club:이/가} {run}경기를 내리 이겼다. {opp}전 {sc}까지 더해 이제 연승이라는 말을 써도 어색하지 않다. 이럴 때 칼럼이 할 일은 박수가 아니다. 이 연승이 얼마나 단단한지 두드려 보는 일이다.', '{run}연승. 순위표는 {pos}위, 승점은 {pts}이다. 숫자가 좋을 때 사람들은 묻지 않는다. 나는 묻겠다. 이 흐름은 어디에서 왔고, 어디까지 갈 수 있는가.'],
        ['연승을 보는 내 기준은 하나다. 이긴 방식이 매번 같았는가. 같은 방식으로 이겼다면 그건 팀의 실력이고, 매번 다른 행운으로 이겼다면 그건 달력의 선물이다. {club}의 최근 경기는 앞쪽에 가깝다고 본다.', '연승에는 두 종류가 있다. 내용이 결과를 끌고 가는 연승과 결과가 내용을 가리는 연승이다. 구별하는 방법은 어렵지 않다. 이긴 경기의 기록지를 차례로 펴 보면 된다.'],
        ['오늘 경기부터 보자. 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot}. 시즌 전체로는 {played}경기 {sgf}득점 {sga}실점이다. 넣는 만큼 막고 있다는 뜻이고, 한 경기의 운으로는 만들 수 없는 숫자다.', '시즌 기록은 {played}경기 {won}승 {drawn}무 {lost}패, {sgf}득점 {sga}실점. 오늘 {opp}전에서도 {club:은/는} {sh}번 슈팅해 {gf}골을 넣었다. 연승 기간의 경기들이 서로 닮아 있다는 점이 내가 이 흐름을 믿는 이유다.'],
        ['그렇다고 불안한 구석이 없는 건 아니다. 연승 중인 팀은 선발 명단이 굳는다. 같은 선수들이 계속 뛰면 다리가 먼저 무거워지고, 그다음에 판단이 느려진다. 연승이 끊기는 경기는 대개 가장 쉬워 보이던 경기다.', '반대편 주장도 적어 둔다. 연승은 언젠가 끝나고, 끝나는 순간 가려져 있던 문제가 한꺼번에 보인다는 것이다. 맞다. 그래서 이기고 있을 때 벤치 선수들에게 시간을 줘야 한다.'],
        ['내 판단은 이렇다. 이 연승은 진짜다. 다만 진짜인 것과 영원한 것은 다르다. 다음 {next}전에서 볼 것은 승패보다 경기의 모양이다. 모양이 같다면 한 번 져도 걱정할 일이 아니다.', '그러니 지금은 즐겨도 된다. 단, 다음 {next}전을 앞두고 감독이 고민해야 할 것은 "어떻게 또 이길까"가 아니라 "누구를 쉬게 할까"다. 연승을 길게 만드는 건 대개 그 결정이다.']] },
    slump: { a: 'slump', when: function (c, V) { return V.k && V.rl != null && V.sgf != null; },
      T: ['부진에는 순서가 있다', '{k}경기의 무게', '바꿀 것과 지킬 것'], D: ['흔들릴 때 가장 먼저 무너지는 것은 전술이 아니다', '부진한 팀이 하지 말아야 할 한 가지', '나쁜 흐름을 끊는 건 큰 결단이 아니라 작은 반복이다'],
      P: [['최근 {k}경기에서 {club:은/는} {rw}번 이기고 {rl}번 졌다. 오늘 {opp}전 {sc}도 그 흐름 안에 있다. 이쯤 되면 "일시적"이라는 말로 넘기기 어렵다. 원인을 따져야 할 때다.', '{opp}전 {sc}. 최근 {k}경기 성적은 {rw}승 {rd}무 {rl}패가 됐다. 한두 경기라면 운을 말할 수 있다. {k}경기면 구조를 말해야 한다.'],
        ['부진한 팀은 대개 모든 걸 한꺼번에 바꾸려 한다. 나는 그게 가장 위험하다고 생각한다. 무엇이 고장 났는지 모르는 채 부품을 다 갈면, 다음에 또 고장 났을 때 원인을 찾을 수 없다. 하나씩 봐야 한다.', '내가 보는 순서는 이렇다. 먼저 실점, 그다음 득점, 마지막이 선수 기용이다. 실점이 늘어난 부진은 고칠 수 있고, 득점이 사라진 부진은 시간이 걸린다. 그래서 숫자부터 확인해야 한다.'],
        ['숫자는 이렇다. 시즌 {played}경기 {sgf}득점 {sga}실점. 오늘 경기의 슈팅은 {sh} 대 {osh}, 유효 슈팅은 {sot} 대 {osot:이었다/였다}. 이 기록에서 어느 쪽이 더 아픈지 보면 손댈 곳이 정해진다.', '오늘 {club:은/는} {sh}번 슈팅했고 상대에게 {osh}번을 허용했다. 시즌 전체로는 {sgf}골을 넣고 {sga}골을 내줬다. 부진의 이유를 묻는다면 답은 이 네 숫자 안에 있다.'],
        ['감독을 탓하는 목소리가 커질 것이다. 이해한다. 하지만 {k}경기는 한 사람을 판결하기엔 짧고, 팀을 점검하기엔 충분한 시간이다. 지금 필요한 건 책임자를 찾는 일이 아니라 고장 난 곳을 찾는 일이다.', '반론도 있다. 이 정도 흐름은 어느 팀에나 한 시즌에 한 번은 온다는 것이다. 사실이다. 다만 잘 넘기는 팀과 못 넘기는 팀의 차이는 이 시기에 무엇을 바꾸지 않았는가에서 갈린다.'],
        ['그래서 내 제안은 작다. 다음 {next}전의 목표를 승리가 아니라 한 가지로 정하자. 실점을 하나 줄이거나, 유효 슈팅을 하나 늘리거나. 작은 목표를 이루는 경기가 두 번 이어지면 흐름은 스스로 돌아선다.', '부진을 끊는 경기는 화려하지 않다. 못생긴 1-0이거나 버텨 낸 무승부다. 다음 {next}전이 그런 경기가 되기를 바란다. 지금 이 팀에 필요한 건 멋진 승리가 아니라 평범한 승점이다.']] },
    oneman: { a: 'oneman', when: function (c, V) { return V.ts && V.tg && V.tp && V.sgf; },
      T: ['{ts} 다음은 누구인가', '한 사람의 팀', '{tp}%의 문제'], D: ['골이 한 선수에게 몰리는 팀은 그 선수가 쉬는 날 드러난다', '{ts}의 골은 자랑이면서 경고다', '좋은 공격수 한 명은 답이고, 한 명뿐인 건 문제다'],
      P: [['{ts:이/가} 시즌 {tg}골을 넣었다. 팀 전체 {sgf}골의 {tp}%다. 득점 순위표에서 보면 기분 좋은 숫자다. 팀의 득점 분포로 보면 조금 다른 이야기가 된다.', '{club}의 이번 시즌 골은 {sgf}개이고, 그 가운데 {tg}개가 {ts}의 것이다. 비율로는 {tp}%. 한 선수에게 박수를 보내기 전에 이 비율이 뜻하는 바를 먼저 따져 봐야 한다.'],
        ['나는 이 숫자가 불안하다. {ts:이/가} 못해서가 아니다. 너무 잘해서다. 상대 감독들은 이미 같은 표를 보고 있다. 막아야 할 선수가 한 명으로 정해진 팀은 준비하기 쉬운 팀이다.', '골이 한곳에서만 나오는 팀은 두 가지 위험을 안는다. 그 선수가 다치는 날과 그 선수가 막히는 날이다. 앞의 것은 운이고 뒤의 것은 시간문제다. 상대는 영상을 본다.'],
        ['오늘 {opp}전 기록을 보자. {club}의 슈팅은 {sh}개, 유효 슈팅은 {sot}개였다. 이 슈팅들이 누구의 발에서 나왔는지 세어 보면 팀의 공격이 얼마나 넓은지 알 수 있다. 시즌 {played}경기 동안 {ts} 다음으로 많이 넣은 선수는 {ts2}, {tg2}골이다. 두 숫자 사이의 간격이 이 팀 공격의 폭이다.', '오늘 {opp}전에서 {club:은/는} {sh}번 슈팅해 {sot}번 골문을 겨냥했다. 시즌 {played}경기 {sgf}골 가운데 {tg}골이 한 선수의 것이라는 사실은 오늘 경기 뒤에도 그대로다. 나머지 골은 여러 선수가 조금씩 나눠 가졌다.', '{played}경기 {sgf}골. 경기당 한 골 남짓한 득점 가운데 {tp}%를 한 선수가 책임진다. 오늘 {sc}라는 결과도 그 구조 위에 있다. {ts}의 발끝이 무뎌지는 순간 이 팀의 득점은 숫자 그대로 줄어든다.'],
        ['다른 해석도 가능하다. 동료들이 {ts}에게 기회를 몰아 주는 것이 이 팀의 계획이고, 계획이 잘 돌아가고 있다는 것이다. 일리가 있다. 가장 잘 넣는 선수에게 공을 주는 건 합리적이다. 문제는 계획이 하나뿐일 때다.', '물론 지금 당장 고칠 일은 아니라는 말도 맞다. 잘 들어가고 있는데 일부러 다른 선수에게 슈팅을 나눠 줄 이유는 없다. 다만 준비는 잘될 때 해야 한다. 막힌 뒤에 찾는 두 번째 방법은 대개 늦다.'],
        ['결론은 두 번째 득점원이다. 다음 {next}전에서 내가 볼 것은 {ts}의 골이 아니라 {ts:이/가} 아닌 선수의 슈팅 수다. 그 숫자가 늘어야 {ts}의 골도 오래 간다.', '{ts:은/는} 계속 넣을 것이다. 그건 걱정하지 않는다. 걱정은 그다음 이름이 아직 없다는 것이다. 시즌이 길어질수록 이 팀의 순위는 두 번째 득점자가 정하게 된다.']] },
    leak: { a: 'leak', when: function (c, V) { return c.ga >= 1 && V.sga != null && V.played >= 3 && V.osot != null; },
      T: ['실점은 어디서 시작되는가', '{ga}실점의 주소', '막지 못한 것, 막지 않은 것'], D: ['실점은 수비수의 문제이기 전에 팀의 문제다', '골을 내주는 팀은 골문 앞이 아니라 그 앞에서 진다', '공격으로 덮을 수 있는 실점에는 끝이 있다'],
      P: [['{opp}전에서 {club:은/는} {ga}골을 내줬다. 시즌 실점은 {played}경기 {sga}개가 됐다. 한 경기의 실수라면 넘어갈 수 있다. 숫자가 이만큼 쌓이면 습관을 의심해야 한다.', '{sc}. 오늘도 실점이 있었다. {played}경기 동안 {club:이/가} 내준 골은 {sga}개다. 오늘은 결과보다 이 숫자에 대해 쓰려고 한다.'],
        ['실점 장면이 나오면 카메라는 마지막 수비수를 비춘다. 나는 그보다 열 초 전을 보고 싶다. 대부분의 실점은 골문 앞이 아니라 공을 잃은 자리에서 시작된다. 수비 라인은 그 결과를 받아 드는 사람들이다.', '내 생각에 이 팀의 실점은 수비수 네 명의 문제가 아니다. 상대가 편하게 슈팅하는 횟수의 문제다. 슈팅을 많이 내주는 팀은 좋은 골키퍼가 있어도 결국 골을 내준다.'],
        ['오늘 {opp:은/는} {osh}번 슈팅했고 그중 {osot}번이 골문으로 왔다. 골이 된 건 {ga}번이다. {club}의 슈팅은 {sh}개였다. 실점 수보다 먼저 줄여야 할 건 {osh:이라는/라는} 숫자다.', '기록지를 보면 유효 슈팅 {osot}개를 맞고 {ga}골을 내줬다. 골키퍼가 막을 수 있는 양에는 한계가 있다. 상대 슈팅 {osh}개라는 숫자가 줄지 않는 한 실점도 줄지 않는다.'],
        ['수비수를 새로 사면 된다는 말이 나올 것이다. 쉬운 답이다. 하지만 같은 구조에 새 선수를 넣으면 새 선수가 같은 장면에서 같은 실수를 한다. 사람을 바꾸기 전에 공을 잃는 위치부터 바꿔야 한다.', '공격으로 만회하면 된다는 반론도 있다. {played}경기 {sgf}골을 넣은 팀이니 틀린 말은 아니다. 다만 두 골을 넣어야 이기는 팀과 한 골이면 이기는 팀은 시즌 끝의 승점이 다르다.'],
        ['다음 {next}전의 목표는 무실점이 아니어도 된다. 상대 슈팅을 오늘보다 줄이는 것, 그거면 된다. 실점은 그 숫자를 따라 내려온다.', '그러니 당장 필요한 건 영입이 아니라 약속이다. 공을 잃었을 때 누가 먼저 뛰어가는가. 다음 {next}전에서 그 약속이 보이면 실점 이야기는 한동안 쓰지 않아도 될 것이다.']] },
    ballLo: { a: 'ball', when: function (c, V) { return c.res === 'W' && V.poss != null && V.poss <= 44 && V.sh != null; },
      T: ['공 없이 이기는 법', '점유율 {poss}%의 승리', '내준 공, 가져온 승점'], D: ['공을 내주는 것과 경기를 내주는 것은 다르다', '점유율은 방법이지 목적이 아니다', '{poss}%로 이긴 팀에게 물어야 할 것'],
      P: [['{club:은/는} 오늘 공을 {poss}%만 가졌다. {opp:이/가} {oposs}%를 가져갔다. 그리고 이긴 쪽은 {club:이었다/였다}. 점수는 {sc}. 공을 오래 가진 팀이 이긴다는 믿음에는 어긋나는 결과다.', '점유율 {poss} 대 {oposs}, 점수 {sc}. 두 줄을 나란히 놓으면 오늘 경기가 무엇이었는지 보인다. {club:은/는} 공을 포기하고 경기를 얻었다.'],
        ['나는 이게 우연이 아니라 선택이었다고 본다. 공을 내주는 팀에는 두 종류가 있다. 빼앗겨서 내주는 팀과 내주기로 정한 팀이다. 뒤쪽은 어디서 공을 되찾을지 미리 정해 두고, 되찾은 뒤 어디로 달릴지도 정해 둔다.', '점유율이 낮은 승리를 두고 "버텼다"고 쓰는 건 게으른 표현이다. 버틴 팀은 슈팅을 못 한다. 오늘 {club:은/는} 달랐다. 공이 없을 때의 자리와 공을 얻었을 때의 방향이 모두 준비돼 있었다.'],
        ['증거는 슈팅 숫자다. 공을 {poss}%만 가진 팀이 {sh}번 슈팅해 {sot}번 골문을 겨냥했다. {oposs}%를 가진 {opp}의 슈팅은 {osh}개, 유효 슈팅은 {osot}개였다. 공을 오래 가진 쪽이 더 위험했던 게 아니다.', '{opp:은/는} 공을 {oposs}% 가지고 {osh}번 슈팅했다. {club:은/는} {poss}%로 {sh}번 슈팅했다. 가진 시간에 견주면 {club}의 공격이 훨씬 짧고 곧았다는 뜻이다.'],
        ['다만 이 방식에는 조건이 붙는다. 먼저 실점하면 계획이 무너진다. 내려앉은 팀이 한 골을 내주면 그때부터는 익숙하지 않은 경기를 해야 한다. 오늘은 그런 순간이 오지 않았거나, 와도 넘겼다.', '반론도 적는다. 강한 팀을 만나면 통하지만, 내려서는 팀을 만나면 쓸 수 없는 방법이라는 것이다. 맞다. 공을 줘도 받지 않는 상대 앞에서는 다른 계획이 필요하다.'],
        ['그래서 내 결론은 이렇다. 오늘의 {poss}%는 약점이 아니라 무기였다. 다만 무기가 하나뿐인 팀은 읽힌다. 다음 {next}전에서 공을 더 오래 쥐어야 하는 상황이 오면, 그때 이 팀의 두 번째 얼굴을 보게 될 것이다.', '점유율 표를 보고 걱정할 필요는 없다. 오늘 {club:은/는} 자기 방식으로 이겼다. 숙제는 하나다. 공을 가져야만 하는 경기에서도 같은 팀일 수 있는가. 다음 {next}전이 첫 번째 시험이 될 수 있다.']] }
    , tableTop: { a: 'table', when: function (c, V) { return V.pos && V.pos <= 2 && V.played >= 5 && V.pts != null && V.sgf != null; },
      T: ['{pos}위의 무게', '위에서 보는 풍경', '쫓기는 법'], D: ['순위표 꼭대기는 올라가는 것보다 머무는 것이 어렵다', '이제 {club:은/는} 쫓는 팀이 아니라 쫓기는 팀이다', '{played}경기는 우연으로 버티기엔 긴 시간이다'],
      P: [['{played}경기를 치른 지금 {club:은/는} {pos}위에 있다. 승점은 {pts}. {opp}전 {sc}까지 포함한 숫자다. 시즌 초의 순위는 믿지 말라고들 하지만, {played}경기면 이야기가 달라진다.', '순위표를 위에서부터 읽으면 {club}의 이름이 금방 나온다. {pos}위, 승점 {pts}. 오늘 {opp}전 결과는 {sc:이었다/였다}. 이 자리에 있는 팀에게는 다른 종류의 질문이 필요하다.'],
        ['위에 있는 팀은 경기가 달라진다. 상대는 비기기만 해도 성공이라 여기고 내려선다. 쫓을 때는 공간이 있었지만 쫓길 때는 공간이 없다. 이 변화에 적응하느냐가 남은 시즌을 정한다고 나는 본다.', '내가 주목하는 건 승점이 아니라 태도다. 위에 선 팀은 두 가지 가운데 하나가 된다. 지키려다 작아지는 팀과 하던 대로 해서 더 달아나는 팀이다. 차이는 한 골 앞선 뒤의 20분에서 드러난다.'],
        ['기록은 이렇다. {played}경기 {won}승 {drawn}무 {lost}패, {sgf}득점 {sga}실점. 오늘은 슈팅 {sh}개로 {gf}골을 넣었고 상대에게 슈팅 {osh}개를 내줬다. 이 숫자들이 앞으로도 같은 모양을 유지하는지가 관건이다.', '{won}승 {drawn}무 {lost}패. {sgf}골을 넣고 {sga}골을 내줬다. 오늘 경기의 슈팅은 {sh} 대 {osh:이었다/였다}. 꼭대기에 있는 팀의 기록으로 부족하지 않다. 문제는 이 기록을 얼마나 오래 이어 가느냐다.'],
        ['아직 이르다는 말은 맞다. 남은 경기가 치른 경기보다 많고, 부상과 일정은 누구도 피해 가지 않는다. 지금 순위표를 오려 붙여 두는 건 성급하다.', '반대로 보면 지금 순위가 실력보다 높을 수도 있다. 일정이 좋았을 수 있고 운이 따랐을 수도 있다. 그 의심을 지우는 방법은 하나뿐이다. 같은 자리에서 다음 다섯 경기를 버티는 것이다.'],
        ['그래서 다음 {next}전이 중요하다. 이기라는 말이 아니다. 위에 있는 팀답게 경기하라는 말이다. 먼저 넣고도 계속 공격하는지, 나는 그것만 보겠다.', '순위표는 매주 다시 인쇄된다. 지금 자리를 지키는 방법은 순위표를 보지 않는 것이다. 다음 {next}전도 지난 {played}경기와 똑같이 준비하면 된다.']] }
    , tableLow: { a: 'table', when: function (c, V) { return V.pos && V.size && V.pos >= V.safe && V.played >= 5 && V.sgf != null; },
      T: ['아래에서 올라오는 법', '{pos}위의 산수', '승점 1의 값'], D: ['순위표 아래쪽에서는 계산이 달라진다', '살아남는 팀은 잘하는 팀이 아니라 덜 지는 팀이다', '지금 필요한 건 반전이 아니라 한 점이다'],
      P: [['{club:은/는} {played}경기를 치르고 {pos}위에 있다. 승점은 {pts}. 오늘 {opp}전은 {sc:으로/로} 끝났다. 순위표를 아래에서부터 읽어야 이름이 빨리 나오는 자리다.', '{pos}위, 승점 {pts}. {played}경기를 치른 {club}의 현재 주소다. {opp}전 {sc:이라는/라는} 결과도 이 숫자에 들어 있다. 듣기 좋은 말보다 계산이 필요한 때다.'],
        ['아래쪽 팀에게 축구는 다른 경기가 된다. 위에서는 이겨야 의미가 있지만, 아래에서는 지지 않는 것만으로 순위가 바뀐다. 나는 이 팀이 이기려다 지는 경기를 줄여야 한다고 본다.', '강등권 싸움은 재능의 싸움이 아니다. 실수를 덜 하는 쪽이 남는다. 화려한 승리 한 번보다 지루한 무승부 세 번이 더 많은 걸 준다. 지금 이 팀이 받아들여야 할 산수다.'],
        ['숫자를 보자. {won}승 {drawn}무 {lost}패, {sgf}득점 {sga}실점. 오늘은 슈팅 {sh} 대 {osh:이었다/였다}. 넣는 쪽과 막는 쪽 가운데 무엇이 더 급한지는 득점과 실점을 나란히 놓으면 보인다.', '{played}경기에서 {sgf}골을 넣고 {sga}골을 내줬다. 진 경기는 {lost}번이다. 오늘 상대에게 내준 슈팅은 {osh}개였다. 이 숫자들을 한꺼번에 고칠 수는 없다. 하나를 골라야 한다.'],
        ['분위기를 바꾸려면 큰 변화가 필요하다는 말이 나온다. 이해는 한다. 하지만 시즌 중간의 큰 변화는 대개 더 큰 혼란을 부른다. 지금 선수들에게 필요한 건 새 지도가 아니라 익숙한 길이다.', '물론 지지 않는 축구는 재미가 없다. 관중은 이기는 걸 보러 온다. 그래도 순서가 있다. 먼저 살아남고, 재미는 그다음이다.'],
        ['다음 {next}전의 목표는 승점 1이어도 좋다. 한 점을 얻은 팀은 그다음 주에 세 점을 노릴 자격이 생긴다. 아래에서 올라오는 팀은 모두 그렇게 올라왔다.', '시즌은 아직 남았다. 지금 순위는 판결이 아니라 중간 점검이다. 다음 {next}전에서 먼저 실점하지 않는 것, 거기서부터 다시 세면 된다.']] }
    , gk: { a: 'gk', when: function (c, V) { return V.gk && V.sv != null && V.osot != null && V.sv >= 4; },
      T: ['{gk}에게 진 빚', '선방 {sv}개가 가린 것', '골키퍼가 주인공인 날'], D: ['골키퍼가 가장 빛난 경기는 팀이 가장 흔들린 경기다', '선방은 칭찬할 일이고, 선방이 많은 건 걱정할 일이다', '{gk}의 장갑이 숨겨 준 질문'],
      P: [['{opp}전의 주인공은 {gk:이었다/였다}. 골문으로 온 슈팅 {osot}개 가운데 {sv}개를 막았다. 점수는 {sc}. 골키퍼 한 사람이 결과를 바꿨다고 써도 과장이 아니다.', '{gk:이/가} {sv}번 막았다. {opp:이/가} 골문 안으로 보낸 슈팅은 {osot}개였고, 결과는 {sc:이었다/였다}. 오늘 경기를 한 줄로 줄이면 이 문장이 된다.'],
        ['박수는 당연하다. 그런데 나는 선방 숫자를 볼 때마다 반대편을 먼저 생각한다. 골키퍼가 {sv}번 막았다는 건 수비가 {osot}번 뚫렸다는 뜻이다. 선방이 많은 경기는 좋은 경기가 아니라 위험했던 경기다.', '골키퍼의 활약은 팀에 보내는 경고장이기도 하다. 잘 막은 날일수록 왜 그렇게 많이 막아야 했는지 물어야 한다. 오늘 {club}의 수비는 골키퍼에게 너무 많은 일을 맡겼다.'],
        ['숫자로 보면 분명하다. {opp}의 슈팅은 {osh}개, 그중 {osot}개가 골문으로 향했다. {club}의 슈팅은 {sh}개였다. 상대가 이만큼 쏘는 동안 골이 {ga}개에 그친 건 수비 조직이 아니라 한 선수의 손 덕분이다.', '유효 슈팅 {osot}개를 맞고 {ga}실점. 보통의 날이라면 두세 골은 더 들어갔을 숫자다. {club:이/가} 오늘 얻은 결과에는 {gk}의 몫이 유난히 크다.'],
        ['골키퍼도 팀의 일부이고, 막으라고 있는 자리라는 반론은 옳다. 좋은 골키퍼를 가진 것도 팀의 실력이다. 다만 골키퍼의 컨디션은 매주 같지 않다. 선방에 기대는 계획은 계획이라 부르기 어렵다.', '오늘 하루의 일일 수도 있다. 상대가 유난히 잘 풀린 날이었을지 모른다. 그렇다면 다행이다. 하지만 다음 경기에서도 {gk:이/가} 바쁘다면 그때는 우연이라고 쓸 수 없다.'],
        ['{gk}에게는 최고 평점을, 수비진에게는 숙제를 주는 게 공정하다. 다음 {next}전에서 골키퍼가 심심해 보인다면 그게 이 팀이 좋아졌다는 신호다.', '오늘의 영웅에게 진 빚은 다음 경기에서 갚아야 한다. 갚는 방법은 간단하다. {gk:이/가} 막을 슈팅을 줄여 주는 것이다.']] }
    , wall: { a: 'wall', when: function (c, V) { return c.ga === 0 && V.osh != null && V.osot != null && V.sga != null && V.played >= 3; },
      T: ['무실점의 내용', '0이라는 숫자', '막은 것과 막힌 것'], D: ['무실점에도 좋은 무실점과 운 좋은 무실점이 있다', '0은 결과이고, 그 0을 만든 과정은 따로 봐야 한다', '수비는 골키퍼 앞에서 끝나야 한다'],
      P: [['{opp}전에서 {club:은/는} 골을 내주지 않았다. 점수는 {sc}. 수비수와 골키퍼에게 가장 기분 좋은 숫자가 기록지에 남았다.', '{sc}. 상대 점수 칸에 0이 적혔다. 무실점은 언제나 반가운 결과다. 그래서 더 꼼꼼히 들여다볼 필요가 있다.'],
        ['무실점을 평가하는 내 기준은 상대의 유효 슈팅이다. 골문으로 오는 공 자체가 적었다면 수비가 한 일이고, 많았는데 안 들어갔다면 골키퍼와 운이 한 일이다. 앞의 것은 다음 주에도 남고, 뒤의 것은 남지 않는다.', '0이라는 결과만으로는 수비가 좋았는지 알 수 없다. 봐야 할 건 상대가 얼마나 편하게 슈팅했느냐다. 좋은 수비는 막아 내는 수비가 아니라 쏘지 못하게 하는 수비다.'],
        ['오늘 {opp}의 슈팅은 {osh}개였고 골문 안으로 온 건 {osot}개였다. {club}의 슈팅은 {sh}개. 이 숫자를 기준에 대 보면 오늘의 0이 어느 쪽인지 각자 판단할 수 있다. 시즌 실점은 {played}경기 {sga}개다.', '기록지에는 상대 슈팅 {osh}개, 유효 슈팅 {osot}개가 적혀 있다. 시즌 전체로는 {played}경기 {sga}실점. 오늘 경기는 이 흐름에서 벗어난 하루가 아니라 흐름의 일부로 읽어야 한다.'],
        ['결과가 좋으면 됐다는 말도 일리가 있다. 수비수에게 무실점은 공격수의 골과 같다. 내용이 어땠든 자신감은 실제로 쌓인다. 그 효과를 가볍게 볼 생각은 없다.', '물론 상대가 약했을 수 있다. 무실점의 값은 누구를 상대로 했느냐에 따라 달라진다. 한 경기로 수비가 완성됐다고 쓰기는 이르다.'],
        ['그러니 오늘의 0은 저축해 두되 과신하지는 말자. 다음 {next}전에서 상대 유효 슈팅이 오늘보다 적다면 그때는 이 수비를 믿어도 좋다.', '무실점은 습관이 될 수 있다. 다만 습관이 되려면 세 번은 이어져야 한다. 다음 {next}전이 그 두 번째 혹은 세 번째가 되는지 지켜보겠다.']] }
    , kid: { a: 'kid', when: function (c, V) { return V.kn && V.ka && V.kr; },
      T: ['{ka}세에게 필요한 것', '{kn}의 시간', '서두르지 않는 법'], D: ['어린 선수를 키우는 건 출전 시간이 아니라 실수할 권리다', '재능은 스스로 자라지 않는다. 누군가 자리를 내줘야 한다', '{kn:을/를} 칭찬하는 가장 좋은 방법'],
      P: [['{opp}전 기록지에서 눈에 띄는 이름이 있다. {kn}, {ka}세. 평점은 {kr:이었다/였다}. 점수는 {sc:이었지만/였지만} 오늘은 이 선수 이야기를 하고 싶다.', '{ka}세 {kn:이/가} 오늘 경기에 나서 평점 {kr:을/를} 받았다. 경기는 {sc:으로/로} 끝났다. 결과와 별개로 적어 둘 만한 일이다.'],
        ['어린 선수에 관한 내 생각은 한결같다. 한 경기 잘한 걸로 띄우지 말고, 한 경기 못한 걸로 빼지 말아야 한다. {ka}세에게 필요한 건 찬사가 아니라 다음 주에도 뛸 수 있다는 믿음이다.', '재능 있는 선수는 많다. 그 가운데 주전이 되는 선수는 꾸준히 기회를 받은 선수다. 어린 선수는 실수하면서 배우는데, 실수할 때마다 벤치로 돌아가면 배우는 건 겁뿐이다.'],
        ['오늘의 {kn:은/는} 평점 {kr:으로/로} 제 몫을 했다. 팀 전체로는 슈팅 {sh}개, 유효 슈팅 {sot}개를 기록한 경기였다. 그 안에서 {ka}세 선수가 주눅 들지 않고 90분의 일부를 책임졌다는 게 숫자보다 중요하다.', '평점 {kr}. 이 숫자 하나로 선수를 평가할 수는 없다. 다만 {ka}세가 {comp} 경기에서 받은 숫자라는 점은 기억해 둘 만하다. 오늘 {club}의 슈팅은 {sh}개, 상대는 {osh}개였다.'],
        ['너무 이르게 기대를 지우는 게 아니냐는 걱정도 있다. 맞는 걱정이다. 이름이 신문에 오르내리기 시작하면 선수는 자기 경기가 아니라 기사에 맞춰 뛰게 된다. 그래서 이 칼럼도 오늘 한 번만 쓰고 한동안 조용히 지켜볼 생각이다.', '지금 당장 이겨야 하는 팀이 어린 선수를 기다려 줄 여유가 있느냐고 물을 수 있다. 여유가 없을수록 필요하다. 시즌은 길고, 봄에 뛸 다리는 지금 만들어진다.'],
        ['{kn}에게 줄 수 있는 가장 좋은 선물은 다음 {next}전 명단에도 이름이 있는 것이다. 잘하든 못하든 한 번 더. 선수는 그렇게 만들어진다.', '몇 년 뒤 이 선수가 어디에 있을지는 아무도 모른다. 다만 그 답의 절반은 본인에게, 나머지 절반은 지금 이 팀의 인내심에 달려 있다.']] }
    , bench: { a: 'bench', when: function (c, V) { return V.sn && V.sm && V.sr2; },
      T: ['{sm}분의 선택', '벤치에서 온 답', '교체는 고백이다'], D: ['교체 카드는 감독이 경기 중에 쓰는 유일한 문장이다', '{sn}의 투입이 말해 주는 것', '선발 명단은 계획이고, 교체는 수정이다'],
      P: [['{sm}분, {sn:이/가} 그라운드에 들어섰다. 경기가 끝났을 때 이 선수의 평점은 {sr2:이었다/였다}. {opp}전 {sc:이라는/라는} 결과를 이야기할 때 빼놓을 수 없는 장면이다.', '{opp}전 기록지의 교체 칸에 {sn}의 이름과 {sm}분이라는 시간이 적혀 있다. 평점은 {sr2}. 선발로 뛴 선수들 사이에 놓아도 눈에 띄는 숫자다.'],
        ['나는 교체를 감독의 고백으로 읽는다. 누군가를 넣는다는 건 처음 계획에 고칠 곳이 있었다고 인정하는 일이다. 좋은 감독은 그 인정이 빠르다. 오늘의 {sm}분은 늦지 않았다.', '교체 선수가 잘하면 두 가지 해석이 나온다. 감독의 수가 통했다는 것과 처음부터 그 선수를 썼어야 했다는 것이다. 나는 앞쪽에 선다. 지친 상대를 만나는 것과 90분을 뛰는 것은 다른 일이기 때문이다.'],
        ['{sn:은/는} {sm}분에 들어와 평점 {sr2:을/를} 받았다. 팀의 슈팅은 경기 전체에 {sh}개, 유효 슈팅은 {sot}개였다. 짧은 시간에 이만한 평가를 받았다는 건 들어가자마자 경기의 속도에 올라탔다는 뜻이다.', '경기 전체의 숫자는 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이었다/였다}. 그 가운데 {sm}분 이후의 몫이 얼마인지는 평점 {sr2:이/가} 대신 말해 준다.'],
        ['그렇다면 다음 경기에 선발로 써야 하는가. 팬들은 그렇게 말할 것이다. 나는 조금 조심스럽다. 벤치에서 나와 경기를 바꾸는 능력과 처음부터 경기를 끌고 가는 능력은 다르다. 전자를 가진 선수는 귀하다.', '한 번의 교체 성공으로 감독을 칭찬하기엔 이르다는 말도 맞다. 교체는 맞을 때도 있고 틀릴 때도 있다. 중요한 건 벤치에 쓸 수 있는 카드가 있다는 사실 자체다.'],
        ['시즌이 길어질수록 승점은 벤치에서 나온다. 오늘 {sn:이/가} 보여 준 건 한 경기의 활약이 아니라 이 팀에 두 번째 계획이 있다는 증거다.', '다음 {next}전에서도 60분이 지나면 벤치를 보게 될 것이다. 거기 {sn} 같은 이름이 앉아 있다는 건 감독에게도 팬에게도 든든한 일이다.']] }
    , season: { a: 'season', when: function (c, V) { return V.played >= 10 && V.won != null && V.sgf != null && V.pos; },
      T: ['{played}경기의 성적표', '중간 점검', '지금까지, 그리고 지금부터'], D: ['시즌은 한 경기씩 치르지만 평가는 묶어서 해야 한다', '{played}경기가 말해 주는 이 팀의 진짜 모습', '순위표는 거짓말을 하지 않는다. 다만 다 말해 주지도 않는다'],
      P: [['{opp}전 {sc}으로 {club:은/는} 시즌 {played}경기째를 마쳤다. 한 경기 결과에 웃고 우는 일을 잠시 멈추고 전체를 돌아볼 만한 지점이다.', '{played}경기가 지났다. 오늘 {opp}전은 {sc:이었다/였다}. 매주 한 경기씩 따지다 보면 숲이 안 보인다. 오늘은 한 걸음 물러나서 보려 한다.'],
        ['내가 보기에 한 팀의 실력은 열 경기쯤 묶어야 드러난다. 그보다 짧으면 운이 섞이고, 일정의 쉽고 어려움이 섞인다. {played}경기면 변명도 과장도 통하지 않는다. 지금 순위가 이 팀의 실력에 가장 가까운 숫자다.', '시즌 중간의 평가는 두 가지를 갈라야 한다. 지금까지 얻은 것과 앞으로 얻을 수 있는 것이다. 승점은 앞의 것을 말하고, 득점과 실점의 균형은 뒤의 것을 말한다.'],
        ['성적표는 이렇다. {won}승 {drawn}무 {lost}패, 승점 {pts}, {pos}위. {sgf}골을 넣고 {sga}골을 내줬다. 득점에서 실점을 뺀 숫자가 이 팀의 체력이다. 그 숫자가 승점과 어울리는지 보면 남은 시즌의 방향이 보인다.', '{played}경기 {won}승 {drawn}무 {lost}패. {sgf}득점 {sga}실점. 순위는 {pos}위다. 오늘 경기의 슈팅 {sh} 대 {osh}도 이 큰 그림의 한 조각이다.'],
        ['숫자만으로 팀을 말할 수 없다는 반론은 늘 옳다. 부상자가 있었고, 새 선수가 적응하는 시간이 필요했고, 판정이 아쉬운 날도 있었을 것이다. 다만 그런 사정은 모든 팀에 있다. 순위표는 사정을 봐주지 않는다.', '아직 판단하기 이르다는 말도 있다. 남은 경기가 있는 한 맞는 말이다. 하지만 지금 고치지 않은 문제는 시즌 끝에도 그대로 남는다. 중간 점검은 그래서 한다.'],
        ['남은 시즌에 바라는 건 하나다. 지금까지의 {played}경기보다 조금 나은 다음 경기들. 큰 약속은 필요 없다. 다음 {next}전부터 시작하면 된다.', '성적표는 받았다. 이제 접어 두고 다음 장을 넘길 차례다. 시즌 끝에 이 글을 다시 꺼냈을 때 숫자가 얼마나 달라져 있을지, 그게 이 팀의 진짜 평가가 될 것이다.']] }
    , nextBig: { a: 'next', when: function (c, V) { return V.next && V.pos && V.played >= 3 && V.sgf != null; },
      T: ['{next}전을 앞두고', '다음 주의 질문', '강한 상대가 알려 주는 것'], D: ['팀의 현재 위치는 강한 상대 앞에서만 정확히 보인다', '오늘 경기는 끝났고, 진짜 시험은 다음이다', '{next}전은 승점보다 많은 것을 알려 줄 것이다'],
      P: [['{opp}전은 {sc:으로/로} 끝났다. 그리고 일정표의 다음 칸에는 {next:이/가} 적혀 있다. 오늘 경기를 오래 붙들고 있을 여유가 없는 이유다.', '오늘 결과는 {sc}. 그런데 경기장을 나서는 사람들의 이야기는 벌써 다음 경기로 넘어가 있다. 상대가 {next:이기/기} 때문이다.'],
        ['나는 강한 상대와의 경기를 시험이 아니라 거울로 본다. 약한 상대 앞에서는 단점이 보이지 않는다. 실수를 해도 벌을 받지 않기 때문이다. 강한 상대는 한 번의 실수를 그대로 점수로 바꿔 보여 준다.', '상위권 팀을 만나는 주에는 결과보다 얻을 게 있다. 우리 팀이 어디까지 왔는지에 대한 정확한 측정이다. 그 측정은 이겨도 져도 남는다.'],
        ['지금 {club}의 숫자는 {played}경기 {won}승 {drawn}무 {lost}패, {sgf}득점 {sga}실점, {pos}위다. 오늘은 슈팅 {sh}개를 만들고 {osh}개를 내줬다. 이 숫자들이 {next} 앞에서도 유지되는지 보면 된다.', '오늘 경기에서 {club:은/는} {sh}번 슈팅했고 {osh}번 슈팅을 허용했다. 시즌 성적은 {won}승 {drawn}무 {lost}패. {next}전에서 이 가운데 무엇이 통하고 무엇이 통하지 않는지 가려질 것이다.'],
        ['한 경기에 너무 큰 의미를 두지 말라는 말도 맞다. 크게 져도 승점 3을 잃을 뿐이고, 이겨도 승점 3을 얻을 뿐이다. 순위표는 상대의 이름값을 따로 계산해 주지 않는다.', '상대가 강하니 내려서서 버티자는 의견이 나올 것이다. 틀린 선택은 아니다. 다만 평소와 전혀 다른 축구를 하다 지면 남는 게 없다. 하던 대로 하다 지면 최소한 무엇이 부족한지는 알게 된다.'],
        ['그래서 {next}전에 바라는 건 결과가 아니라 태도다. 오늘 {opp:을/를} 상대로 한 것과 같은 방식으로 경기하는 것. 그 결과가 무엇이든 이 팀은 한 뼘 더 자기 자신을 알게 된다.', '다음 주 이맘때 우리는 이 팀에 대해 지금보다 많은 걸 알고 있을 것이다. 그것만으로도 {next}전은 기다릴 만한 경기다.']] }
    , moodW: { a: 'mood', when: function (c, V) { return c.res === 'W' && V.sh != null && V.osh != null && V.sot != null; },
      T: ['평범한 승리의 가치', '이기는 것에 익숙해지기', '{sc}, 그 이상도 이하도 아닌'], D: ['기억에 남지 않는 승리가 시즌을 만든다', '좋은 팀은 특별하지 않은 날에도 이긴다', '오늘 같은 경기를 몇 번 하느냐가 순위다'],
      P: [['{opp}전 {sc}. 몇 주 뒤면 자세한 내용은 잊힐 경기다. 극적인 역전도, 오래 회자될 골도 없었다. 그래서 오늘 이 경기에 대해 쓰려 한다.', '{club:이/가} {opp:을/를} {sc:으로/로} 이겼다. 하이라이트 영상이 길 필요가 없는 경기였다. 나는 이런 경기가 좋다.'],
        ['시즌이 끝나고 순위를 가르는 건 대단한 승리 몇 번이 아니다. 이겨야 할 경기를 조용히 이긴 횟수다. 화제가 되지 않는 승점 3이 쌓여서 순위가 된다.', '강한 팀과 평범한 팀의 차이는 좋은 날이 아니라 보통 날에 난다. 몸이 무겁고 경기가 안 풀리는 날에도 결과를 가져오는 팀이 위로 간다. 오늘이 그런 날이었는지는 기록이 말해 준다.'],
        ['슈팅은 {sh} 대 {osh}, 유효 슈팅은 {sot} 대 {osot:이었다/였다}. 압도했다고 쓸 숫자는 아닐 수 있다. 하지만 필요한 만큼 넣었고 필요한 만큼 막았다. 점수 {sc:이/가} 그 요약이다.', '기록지에는 슈팅 {sh}개와 유효 슈팅 {sot}개가 적혀 있다. 상대는 {osh}개를 쏴 {osot}개를 골문으로 보냈다. 화려하지는 않아도 계산이 맞는 경기였다.'],
        ['내용이 아쉬웠다는 말이 나올 수 있다. 더 많은 골, 더 시원한 경기를 바라는 마음은 이해한다. 하지만 매주 그런 경기를 하는 팀은 없다. 아쉬운 내용으로 이기는 것도 능력이다.', '상대가 약했을 뿐이라는 평가도 가능하다. 그럴 수 있다. 다만 약한 상대에게 승점을 흘리는 팀이 얼마나 많은지 생각하면 오늘의 3점을 가볍게 볼 수 없다.'],
        ['오늘 경기는 곧 잊힐 것이다. 그래도 순위표에는 남는다. 다음 {next}전에서도 이렇게 잊힐 만한 승리를 하나 더 보태길 바란다.', '기억에 남는 경기를 하려 애쓸 필요는 없다. 오늘처럼만 하면 된다. 시즌이 끝났을 때 사람들은 경기가 아니라 순위를 기억한다.']] }
    , moodL: { a: 'mood', when: function (c, V) { return c.res === 'L' && V.sh != null && V.osh != null && V.sot != null; },
      T: ['진 날에 할 일', '패배를 읽는 법', '{sc} 다음 날'], D: ['패배에서 배울 게 없다면 두 번 지는 것이다', '진 경기는 빨리 잊되, 진 이유는 잊지 말아야 한다', '지는 날은 온다. 중요한 건 그다음 주다'],
      P: [['{opp}전 {sc}. 졌다. 돌려 말할 방법이 없다. 다만 지는 방식에는 여러 가지가 있고, 오늘이 어떤 패배였는지는 따져 볼 가치가 있다.', '{club:이/가} {opp}에게 {sc:으로/로} 졌다. 진 경기를 다시 보는 건 누구에게나 내키지 않는 일이다. 그래도 봐야 한다.'],
        ['패배 뒤에 팀이 하는 가장 흔한 실수는 둘이다. 전부 잘못됐다고 믿는 것과 운이 없었을 뿐이라고 믿는 것. 진실은 대개 그 사이에 있고, 그 사이를 정확히 짚는 팀이 다음 주에 이긴다.', '나는 진 경기를 볼 때 한 가지만 묻는다. 같은 경기를 다시 해도 질 것인가. 그렇다면 고칠 게 있는 것이고, 아니라면 잊어도 되는 것이다.'],
        ['오늘의 숫자는 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot}다. 이 숫자가 점수 {sc:과/와} 같은 방향을 가리키는지 보면 위의 질문에 답이 나온다. 숫자까지 밀렸다면 내용으로 진 것이고, 숫자가 비슷했다면 순간에 진 것이다.', '{club}의 슈팅 {sh}개 가운데 {sot}개가 골문으로 갔고, {opp:은/는} {osh}개 가운데 {osot}개를 골문으로 보냈다. 결과는 {sc}. 패배의 크기를 재려면 점수보다 이 숫자들을 봐야 한다.'],
        ['한 경기일 뿐이라는 말은 맞다. 시즌은 길고 누구나 진다. 문제는 이 말이 편리하다는 것이다. 매번 한 경기일 뿐이라고 넘기다 보면 어느새 다섯 경기가 된다.', '선수들을 다그쳐야 한다는 목소리도 있을 것이다. 나는 생각이 다르다. 진 다음 날 선수들에게 필요한 건 꾸중이 아니라 무엇을 고칠지에 대한 분명한 한 문장이다.'],
        ['다음 {next}전이 곧 온다. 축구의 좋은 점은 만회할 기회가 일주일 안에 온다는 것이다. 오늘 진 이유 하나만 고쳐서 나가면 된다.', '패배는 순위표에 남지만 팀에 남는 건 패배에서 가져간 것뿐이다. 오늘 무엇을 가져갔는지는 다음 경기가 보여 줄 것이다.']] }
    , moodD: { a: 'mood', when: function (c, V) { return c.res === 'D' && V.sh != null && V.osh != null && V.sot != null; },
      T: ['승점 1의 두 얼굴', '비긴 경기를 읽는 법', '얻은 한 점, 잃은 두 점'], D: ['무승부는 누가 보느냐에 따라 다른 결과가 된다', '비긴 날에는 마지막 20분을 봐야 한다', '한 점이 아쉬운지 고마운지는 내용이 정한다'],
      P: [['{opp}전은 {sc:으로/로} 끝났다. 무승부는 축구에서 가장 해석이 갈리는 결과다. 같은 한 점을 두고 한쪽은 얻었다 하고 한쪽은 잃었다 한다.', '{sc}. 이긴 팀도 진 팀도 없이 경기가 끝났다. 순위표에는 승점 1이 더해진다. 그 한 점의 값을 따져 보려 한다.'],
        ['무승부를 평가하는 방법은 단순하다. 어느 쪽이 더 이길 만했는가. 우리가 더 이길 만했다면 두 점을 잃은 것이고, 상대가 더 이길 만했다면 한 점을 얻은 것이다. 감정이 아니라 기록으로 답해야 한다.', '나는 무승부를 볼 때 누가 경기 끝에 더 아쉬워했을지를 생각한다. 더 많이 만든 쪽이 아쉬운 법이다. 오늘 그게 어느 쪽이었는지는 숫자에 남아 있다.'],
        ['슈팅은 {club} {sh}개, {opp} {osh}개였다. 유효 슈팅은 {sot} 대 {osot}. 이 숫자에서 앞선 쪽이 오늘 두 점을 잃은 팀이고, 밀린 쪽이 한 점을 얻은 팀이다.', '기록지를 펴면 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이/가} 보인다. 점수는 같았지만 경기까지 같았던 건 아니다. 어느 쪽으로 기울었는지는 이 두 줄이 말한다.'],
        ['비기는 것도 지지 않은 것이니 괜찮다는 의견이 있다. 원정이거나 상대가 강했다면 더 그렇다. 그 말에 반대하지 않는다. 다만 비기는 데 익숙해진 팀은 이기는 법을 잊는다.', '한 점이라도 쌓이면 힘이 된다는 건 사실이다. 시즌 끝에 승점 1 차이로 갈리는 일은 흔하다. 그래도 이길 수 있었던 경기의 한 점과 질 뻔한 경기의 한 점은 같은 값이 아니다.'],
        ['오늘의 한 점이 어떤 한 점이었는지는 다음 {next}전이 정해 줄 것이다. 이기면 발판이었고, 못 이기면 놓친 기회였다고 적게 된다.', '무승부는 이야기의 끝이 아니라 쉼표다. 다음 경기 결과가 붙어야 문장이 완성된다.']] }
    , tableMid: { a: 'table', when: function (c, V) { return V.pos && V.size && V.pos >= Math.max(6, Math.round(V.size * 0.3)) && V.pos < V.safe && V.played >= 4 && V.sgf != null && V.pts != null; },
      T: ['{pos}위라는 자리', '순위표 가운데에서', '위도 아래도 보이는 곳', '승점 {pts}의 뜻'], D: ['가운데 순위는 결과가 아니라 갈림길이다', '{pos}위는 만족하기에도 걱정하기에도 이른 자리다', '순위는 지금을 말하고, 득실은 앞으로를 말한다', '시즌의 방향은 조용한 주에 정해진다'],
      P: [['{opp}전 {sc} 뒤 {club}의 순위는 {pos}위다. {played}경기 승점 {pts}. 위를 보면 닿을 듯하고 아래를 보면 멀지 않다. 순위표에서 가장 해석하기 어려운 자리다.', '{played}경기를 치른 {club:은/는} 승점 {pts:으로/로} {pos}위에 있다. 오늘 {opp}전은 {sc:이었다/였다}. 우승 이야기를 하기엔 멀고 강등 이야기를 하기엔 이르다. 그래서 오히려 할 말이 많다.', '순위표 한가운데쯤에서 {club}의 이름을 찾을 수 있다. {pos}위, 승점 {pts}. {opp}전 {sc:이/가} 더해진 숫자다. 눈에 띄지 않는 자리지만 시즌의 성격은 여기서 정해진다.'],
        ['가운데 순위의 팀은 목표를 잃기 쉽다. 쫓을 것도 쫓길 것도 분명하지 않기 때문이다. 나는 이 시기가 시즌에서 가장 중요하다고 본다. 목표가 흐릿할 때 스스로 기준을 세우는 팀만 위로 간다.', '이 자리의 팀에게 필요한 건 순위가 아니라 방향이다. 지난 다섯 경기보다 다음 다섯 경기가 나은가. 그 질문에 그렇다고 답할 수 있으면 {pos}위는 출발점이고, 아니라면 종착점이다.', '중위권을 벗어나는 팀과 머무는 팀의 차이는 크지 않다. 비길 경기를 이기고 질 경기를 비기는 정도다. 시즌 전체로 보면 승점 열 점쯤이고, 그 열 점은 대개 경기 막판에 나온다.'],
        ['지금까지의 기록은 {won}승 {drawn}무 {lost}패, {sgf}득점 {sga}실점이다. 오늘 경기의 슈팅은 {sh} 대 {osh:이었다/였다}. 득점이 실점보다 많다면 순위는 따라 올라올 것이고, 반대라면 지금 순위가 오히려 후한 것이다.', '{won}번 이기고 {drawn}번 비기고 {lost}번 졌다. 넣은 골이 {sgf}개, 내준 골이 {sga}개다. 이 가운데 가장 쉽게 바꿀 수 있는 숫자는 무승부다. 비긴 {drawn}경기 중 몇을 이겼다면 순위표의 자리가 달라졌을 것이다.', '숫자를 펴 보면 {played}경기 {sgf}득점 {sga}실점. 오늘은 슈팅 {sh}개를 만들고 {osh}개를 내줬다. 한 경기에 승점 몇 점을 벌고 있는지 나눠 보면 이 팀이 시즌 끝에 어디쯤 있을지 대강 그려진다.'],
        ['아직 판단하기 이르다는 말은 맞다. 순위표 가운데는 한 주 만에 서너 계단이 바뀌는 곳이다. 지금 순위에 너무 큰 뜻을 둘 필요는 없다.', '이 정도면 만족할 만하다는 의견도 있을 것이다. 팀의 살림과 선수단을 생각하면 틀린 말이 아니다. 다만 만족하는 순간부터 순위는 내려가기 시작한다.', '반대로 더 높이 있어야 한다는 불만도 나온다. 기대가 크면 {pos}위는 실망스러운 숫자다. 그래도 순위표는 기대가 아니라 치른 경기를 적는 곳이다.'],
        ['다음 {next}전은 순위표를 한 칸이라도 움직일 기회다. 한 칸씩 올라가는 팀이 결국 멀리 간다. 지금은 큰 그림보다 다음 한 경기다.', '시즌은 이런 조용한 주에 갈린다. 주목받지 않을 때 승점을 모은 팀이 봄에 다른 순위에 서 있다. {club:이/가} 그런 팀인지는 이제부터 드러난다.', '{pos}위라는 숫자는 곧 바뀐다. 오를지 내릴지는 다음 몇 경기에 달렸다. 나는 그 답을 서두르지 않고 기다려 보려 한다.']] }
  };


  // col-essay-v2: a third written version of every paragraph for the essays that come up most (two-season run: 2 versions came round again within 15 matches)
  var ESS_MORE = {
    moodW: [['{sc}. {club:이/가} {opp:을/를} 이겼다는 사실 말고는 덧붙일 게 많지 않은 경기였다. 나는 바로 그 점이 마음에 든다. 할 말이 적은 승리는 대개 문제가 적은 승리다.'],
      ['우승하는 팀의 시즌을 돌아보면 기억나는 경기는 다섯 손가락 안이다. 나머지 서른 경기는 오늘 같은 날이다. 특별한 일 없이 이기는 것, 그게 강한 팀의 일상이다.'],
      ['숫자도 조용하다. 슈팅 {sh}개에 유효 슈팅 {sot}개, 상대는 슈팅 {osh}개에 유효 슈팅 {osot}개. 어느 한쪽이 무너진 경기가 아니라 {club:이/가} 조금 더 정확했던 경기다. 그 조금이 {sc:이/가} 됐다.'],
      ['이런 승리는 운이 좋았을 뿐이라는 평가를 받기 쉽다. 한두 번이라면 그럴 수 있다. 하지만 조금 더 정확한 것이 매주 되풀이된다면 그건 운이 아니라 수준이다. 판단은 몇 경기 더 보고 내려도 늦지 않다.'],
      ['오늘 경기에서 배울 건 하나다. 이기는 데 꼭 대단한 장면이 필요하지는 않다는 것. 다음 경기도 이 정도면 충분하다.']],
    moodL: [['{sc}. {opp}전은 {club}의 패배로 기록됐다. 진 날의 칼럼은 쓰기 쉽다. 잘못된 것을 늘어놓으면 되기 때문이다. 나는 오늘 그 쉬운 길로 가지 않으려 한다.'],
      ['패배를 다루는 좋은 방법은 크기를 정확히 재는 것이다. 실제보다 크게 재면 팀이 흔들리고, 작게 재면 같은 일이 되풀이된다. 필요한 건 위로도 질책도 아닌 정확한 눈금이다.'],
      ['눈금은 기록지에 있다. {club}의 슈팅 {sh}개와 유효 슈팅 {sot}개, {opp}의 슈팅 {osh}개와 유효 슈팅 {osot}개. 이 차이가 크면 큰 패배이고 작으면 작은 패배다. 점수 {sc:은/는} 그다음에 볼 숫자다.'],
      ['결과가 전부라는 말로 이 구분을 지우려는 사람도 있다. 승점만 놓고 보면 맞다. 진 건 진 것이다. 하지만 다음 경기를 준비하는 사람에게는 어떻게 졌는지가 결과보다 쓸모 있다.'],
      ['오늘의 패배가 어떤 크기였는지 선수들은 이미 안다. 뛰어 본 사람이 가장 잘 안다. 감독이 할 일은 그 느낌에 숫자를 붙여 주고, 다음 주에 고칠 한 가지를 정해 주는 것이다.']],
    moodD: [['{club:과/와} {opp:은/는} {sc:으로/로} 승부를 가리지 못했다. 경기장을 나서는 양쪽 팬의 표정이 같지는 않았을 것이다. 무승부는 늘 한쪽에 더 쓰다.'],
      ['비긴 경기에서 내가 따지는 건 기회의 주인이다. 축구는 골로 정해지지만 골은 기회에서 나온다. 기회를 더 많이 만든 쪽이 다음 열 번의 경기에서 더 많이 이긴다. 오늘의 한 점보다 그쪽이 중요하다.'],
      ['{club:은/는} {sh}번 슈팅해 {sot}번 골문을 겨냥했다. {opp:은/는} {osh}번 슈팅해 {osot}번이었다. 같은 점수 뒤에 다른 크기의 숫자가 있다. 어느 팀이 이 경기를 다시 하고 싶어 할지는 여기서 갈린다.'],
      ['숫자가 앞섰다고 이겼어야 한다는 법은 없다. 슈팅 수가 승점을 주지는 않는다. 마무리가 안 된 것도 그 팀의 실력이다. 다만 한 경기의 마무리는 흔들려도 여러 경기의 기회는 거짓말을 하지 않는다.'],
      ['그러니 오늘 무승부에 대한 평가는 잠시 미뤄 두자. 이 팀이 오늘 만든 만큼을 다음 주에도 만드는지 보고 나서 적어도 늦지 않다.']],
    leak: [['{club:이/가} 또 골을 내줬다. {opp}전 {ga}실점으로 시즌 실점은 {sga}개다. {played}경기를 치렀으니 한 경기에 한 골 안팎을 꾸준히 내주고 있는 셈이다. 꾸준하다는 게 문제다.'],
      ['가끔 나오는 실점은 사고이고 꾸준히 나오는 실점은 구조다. 사고는 주의하면 줄지만 구조는 주의만으로 바뀌지 않는다. 나는 이 팀의 실점이 뒤쪽이라고 본다. 그래서 선수 개인을 탓하는 건 답이 아니다.'],
      ['구조는 숫자에 드러난다. 오늘 상대는 {osh}번 슈팅했고 {osot}번이 골문으로 향했다. 그 가운데 {ga}번이 골이 됐다. {club}의 슈팅은 {sh}개였다. 골문으로 오는 공의 수가 이 정도면 누가 골문을 지켜도 무실점은 어렵다.'],
      ['실수 하나만 없었으면 막았다는 말이 경기마다 나온다. 장면 하나하나를 보면 그 말이 맞다. 하지만 매 경기 다른 선수가 다른 실수를 한다면, 실수를 부르는 상황이 반복되고 있다는 뜻이다.'],
      ['해법은 단번에 나오지 않는다. 그래도 방향은 분명하다. 상대가 슈팅하기 전 단계에서 한 번 더 끊는 것. 다음 {next}전에서 상대 슈팅 수가 줄었는지부터 확인하겠다.']],
    runw: [['{opp}전 {sc} 승리로 {club}의 연승은 {run}경기가 됐다. 순위는 {pos}위. 팀 안팎의 분위기가 가장 좋을 때다. 칼럼이 찬물을 끼얹을 생각은 없다. 다만 좋은 때 해 둘 질문이 있다.'],
      ['연승의 가치는 길이가 아니라 재현할 수 있느냐에 있다. 같은 방법으로 다시 이길 수 있다면 연승이 끊겨도 팀은 남는다. 매번 다른 이유로 이겼다면 연승이 끊기는 날 남는 게 없다.'],
      ['재현할 수 있는지는 기록의 고른 정도로 본다. 시즌 {played}경기 {sgf}득점 {sga}실점, 오늘 슈팅 {sh} 대 {osh}. 득점이 실점을 넉넉히 앞서고 슈팅에서도 밀리지 않는다면 우연히 이어진 연승이라고 보기 어렵다.'],
      ['상대들이 약했다는 지적은 나올 수 있다. 일정은 고를 수 없으니 반박하기도 어렵다. 다만 약한 상대를 빠짐없이 이기는 것 자체가 쉬운 일이 아니다. 그걸 해낸 팀만 강한 상대 앞에 설 자격을 얻는다.'],
      ['연승은 언젠가 끝난다. 그날이 오면 이 글을 다시 꺼내 보면 된다. 이기는 방법이 팀에 남아 있다면 그다음 주에 다시 시작할 수 있다. 지금까지 본 바로는 남을 것 같다.']],
    gk: [['점수는 {sc:이었지만/였지만} 이 경기의 기록지에서 가장 큰 숫자는 다른 칸에 있다. {gk}의 선방 {sv}개. {opp:이/가} 골문으로 보낸 공이 {osot}개였으니, 대부분이 한 사람의 손에서 멈춘 셈이다.'],
      ['골키퍼가 경기 최우수 선수로 뽑히는 날을 나는 반반의 마음으로 본다. 한 선수의 기량에는 감탄하고, 팀의 상태에는 걱정한다. 좋은 팀의 골키퍼는 대개 눈에 띄지 않는다. 할 일이 적기 때문이다.'],
      ['{gk:이/가} 오늘 얼마나 바빴는지는 숫자가 말한다. 상대 슈팅 {osh}개, 유효 슈팅 {osot}개, 선방 {sv}개. {club:이/가} 만든 슈팅은 {sh}개였다. 골문 앞이 이렇게 붐빈 경기에서 {ga}실점으로 끝난 건 드문 일이다.'],
      ['그게 골키퍼의 일이고 오늘 그 일을 잘했을 뿐이라고 말할 수도 있다. 맞다. 다만 같은 일을 매주 시키면 안 된다는 것도 맞다. 선방은 쌓이지만 운도 함께 쓰인다.'],
      ['오늘 결과에서 {gk}의 이름을 지우면 무엇이 남는지 생각해 볼 필요가 있다. 그 답이 불편하다면 다음 훈련에서 할 일은 정해진 것이다.']],
    wall: [['{club:이/가} {opp:을/를} 상대로 실점 없이 경기를 마쳤다. {sc}. 수비진에게는 더할 나위 없는 하루다. 다만 무실점이라는 말은 결과만 알려 줄 뿐, 어떻게 지켰는지는 알려 주지 않는다.'],
      ['지키는 방법에는 두 가지가 있다. 상대를 골문에서 멀리 밀어내는 방법과 골문 앞에서 몸으로 막아 내는 방법이다. 둘 다 0으로 끝나지만 앞의 방법은 편안하고 뒤의 방법은 아슬아슬하다. 어느 쪽이었는지는 상대 슈팅 숫자가 가른다.'],
      ['{opp:은/는} 오늘 {osh}번 슈팅했고 그 가운데 {osot}번이 골문 안쪽이었다. {club:은/는} {sh}번 슈팅했다. 시즌 실점은 {played}경기 {sga}개가 됐다. 오늘의 0이 편안한 0이었는지 아슬아슬한 0이었는지는 이 숫자로 판단하면 된다.'],
      ['어떤 0이든 0은 0이라는 말도 틀리지 않다. 순위표는 무실점의 내용을 묻지 않는다. 그래도 다음 주에 같은 결과를 기대할 수 있느냐는 물음 앞에서는 내용이 전부다.'],
      ['오늘의 무실점을 가장 잘 쓰는 방법은 영상을 다시 보는 것이다. 막아 낸 장면이 아니라 막을 필요조차 없었던 시간을. 그 시간이 길었다면 이 수비는 진짜다.']],
    oneman: [['득점 순위표에 {ts}의 이름이 있다. 시즌 {tg}골. {club} 전체 득점 {sgf}골 가운데 {tp}%가 이 선수의 몫이다. 오늘 {opp}전 {sc:을/를} 두고도 가장 먼저 떠오르는 이름이다.'],
      ['한 선수가 이만큼 넣는 건 축복이다. 그리고 축복은 익숙해지는 순간 의존이 된다. 동료들이 어려운 순간마다 {ts:을/를} 찾기 시작하면, 상대는 한 사람만 막으면 된다. 나는 그 조짐을 득점 비율에서 본다.'],
      ['비율을 다시 적는다. {sgf}골 중 {tg}골, {tp}%. 오늘 팀의 슈팅은 {sh}개였고 유효 슈팅은 {sot}개였다. 이 슈팅이 여러 선수에게 고르게 나뉘었다면 걱정을 덜어도 되고, 한 사람에게 몰렸다면 숫자는 더 기울 것이다.'],
      ['{ts:이/가} 있는데 무슨 걱정이냐는 말이 나올 만하다. 실제로 지금은 걱정할 일이 없다. 걱정은 {ts:이/가} 없는 날을 위한 것이다. 긴 시즌에 그런 날은 반드시 온다.'],
      ['{ts}에게 바랄 건 지금처럼만 해 달라는 것뿐이다. 바람은 다른 선수들에게 있다. 이 팀의 득점 표에서 둘째 줄과 셋째 줄이 길어져야 한다.']],
    finishUp: [['{opp}전에서 {club:은/는} {gf}골을 넣었다. 기록지 아래쪽의 기대 득점 칸에는 {xg:이/가} 적혀 있다. 두 숫자의 차이만큼이 오늘 경기에서 설명이 필요한 부분이다.'],
      ['설명은 둘 중 하나다. 공격수들이 어려운 기회를 넣을 만큼 뛰어났거나, 평소라면 안 들어갈 공이 오늘은 들어갔거나. 대개는 둘이 섞여 있다. 문제는 사람들이 이긴 날에는 앞의 설명만 믿는다는 것이다.'],
      ['냉정하게 놓고 보자. 슈팅 {sh}개, 유효 슈팅 {sot}개, 기대 득점 {xg}. 상대는 슈팅 {osh}개, 유효 슈팅 {osot}개, 기대 득점 {oxg}. 기회의 크기로는 {gf}-{ga}만큼 벌어진 경기가 아니었다.'],
      ['그래서 어쩌라는 말이냐고 물을 수 있다. 이겼는데 무엇이 문제냐고. 문제는 없다. 오늘은 없다. 다만 같은 기회로 같은 골을 다음 주에도 기대한다면 그건 계획이 아니라 바람이다.'],
      ['오늘 승리의 값은 다음 몇 경기가 매겨 줄 것이다. 기회가 늘어나면 오늘은 예고편이었고, 골만 줄어들면 오늘은 덤이었다. 어느 쪽이든 승점 3은 돌려주지 않아도 된다.']]
  };
  Object.keys(ESS_MORE).forEach(function (k) { if (ESSAYS[k]) ESS_MORE[k].forEach(function (more, i) { ESSAYS[k].P[i] = ESSAYS[k].P[i].concat(more); }); });
  // col-essay-v3: fourth and fifth versions of the three essays any match can take (승·무·패), so a week without a fresh essay is rare
  var ESS_MORE2 = {
    moodW: [['{club:이/가} {opp:을/를} 꺾었다. {sc}. 승리의 이유를 한 가지로 줄이라면 나는 "덜 틀렸다"를 고르겠다. 축구에서 이기는 팀은 대개 더 잘한 팀이 아니라 덜 틀린 팀이다.', '{opp}전 {sc}. 경기장을 나서며 가장 많이 들은 말은 "이길 만했다"였다. 흔한 말이지만 듣기 어려운 말이기도 하다. 이길 만한 경기를 실제로 이기는 일은 생각보다 드물다.'],
      ['덜 틀린다는 건 화려하지 않다. 패스를 한 번 더 안전하게 돌리고, 무리한 슈팅 대신 한 번 더 기다리는 일이다. 관중이 환호하는 장면은 아니지만 승점은 그런 선택에서 나온다.', '이길 만한 경기를 놓치는 팀은 한 가지 버릇이 있다. 앞서면 물러선다. 오늘 {club:이/가} 그 버릇을 보였는지 아닌지가 결과만큼 중요하다. 앞선 뒤에도 같은 경기를 했다면 이 승리는 값이 다르다.'],
      ['기록이 그 인상을 받쳐 주는지 보자. {club}의 슈팅 {sh}개 가운데 {sot}개가 골문으로 갔다. {opp:은/는} {osh}개 가운데 {osot}개였다. 골문 안으로 보낸 비율이 어느 쪽이 높았는지가 "덜 틀렸다"의 숫자 버전이다.', '슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot}. 숫자는 경기 전체를 합친 것이라 언제 물러섰는지까지는 말해 주지 않는다. 다만 상대에게 내준 슈팅 {osh}개가 많다고 느껴진다면, 앞선 뒤의 시간을 다시 볼 필요가 있다.'],
      ['그런 축구는 지루하다는 불만도 있다. 맞다. 하지만 지루함과 답답함은 다르다. 지루한 팀은 이기고 답답한 팀은 비긴다. 오늘은 앞쪽이었다.', '결과가 좋은데 굳이 흠을 찾느냐고 할 수 있다. 흠을 찾으려는 게 아니다. 이긴 날에 확인해 둔 것만 진 날에 쓸 수 있기 때문이다.'],
      ['다음 경기에서도 같은 걸 보고 싶다. 대단한 장면이 아니라 틀리지 않는 90분. 그게 이어지면 순위표는 저절로 따라온다.', '오늘의 승점 3은 지켜 냈다는 데 의미가 있다. 다음에는 더 편하게 지킬 수 있는지 보겠다.']],
    moodL: [['{opp}전 {sc} 패배. 지는 경기에는 늘 "그때 그 장면"이 있다. 그 장면만 없었으면 달랐을 거라고들 한다. 나는 그 말을 절반만 믿는다.', '{club:이/가} 졌다. {opp}전 {sc}. 패배 뒤의 며칠은 팀이 어떤 팀인지 가장 잘 드러나는 시간이다. 이기고 있을 때는 누구나 좋은 팀이다.'],
      ['한 장면이 승부를 가르는 건 사실이다. 그런데 그 장면이 나올 자리에 계속 서 있었던 것도 사실이다. 운이 나빴던 경기와 운에 기대야 했던 경기는 구분해야 한다.', '좋은 팀은 진 다음 주에 달라진다. 무엇이 문제였는지 서로 말할 수 있고, 다음 경기에서 그 한 가지를 고쳐 온다. 나쁜 팀은 진 이유를 바깥에서 찾는다. 심판, 잔디, 일정.'],
      ['구분하는 기준은 숫자다. 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot}. 상대가 골문 앞까지 온 횟수가 훨씬 많았다면 한 장면 탓을 하기 어렵다. 비슷했다면 그 말에도 일리가 있다.', '오늘의 기록은 슈팅 {sh}개와 유효 슈팅 {sot}개, 상대는 {osh}개와 {osot}개였다. 여기에 핑계를 댈 구석이 있는지 없는지는 선수들이 가장 잘 안다. 숫자는 누구 탓도 하지 않는다.'],
      ['장면 하나를 탓하는 게 마음은 편하다. 고칠 게 없다는 뜻이니까. 하지만 고칠 게 없는 패배는 없다. 편한 설명을 고를수록 같은 패배가 다시 온다.', '선수들도 사람이니 실망할 시간이 필요하다는 말은 옳다. 하루면 충분하다. 이틀째부터는 실망이 아니라 습관이 된다.'],
      ['오늘 진 경기에서 하나만 가져가자. 무엇이든 좋다. 하나를 들고 다음 경기에 나서는 팀은 같은 방식으로 두 번 지지 않는다.', '그래서 나는 결과보다 다음 경기의 첫 15분을 보려 한다. 진 팀이 어떤 얼굴로 다시 나오는지, 거기에 이 팀의 답이 있다.']],
    moodD: [['{sc}. {opp}전은 누구의 것도 되지 못했다. 무승부 뒤에는 꼭 "아쉽다"와 "다행이다"가 함께 나온다. 둘 중 무엇이 먼저 나오느냐가 그 팀의 눈높이다.', '{club:과/와} {opp}의 경기는 {sc:으로/로} 끝났다. 승점 1. 적지도 많지도 않은 숫자다. 이 한 점을 어디에 올려놓을지는 경기 내용이 정한다.'],
      ['아쉽다가 먼저 나오는 팀은 위를 보는 팀이다. 다행이다가 먼저 나오는 팀은 아래를 걱정하는 팀이다. 어느 쪽이 옳다는 게 아니다. 다만 한 시즌 동안 어떤 말을 더 자주 하느냐가 그 팀의 자리를 정한다.', '무승부에는 두 종류가 있다. 이기려다 비긴 경기와 지지 않으려다 비긴 경기다. 결과는 같아도 팀에 남는 것은 다르다. 앞의 것은 다음 경기의 연료가 되고, 뒤의 것은 버릇이 된다.'],
      ['오늘은 어느 쪽이었을까. {club}의 슈팅은 {sh}개, 유효 슈팅은 {sot}개였다. {opp:은/는} 슈팅 {osh}개, 유효 슈팅 {osot}개. 더 많이 두드린 쪽이 "아쉽다"를 말할 자격이 있다.', '숫자로 보면 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot}다. 이기려고 한 팀은 슈팅 숫자에 흔적을 남긴다. 그 흔적이 어느 쪽에 더 짙은지 보면 오늘의 무승부가 어떤 종류였는지 알 수 있다.'],
      ['비긴 것만으로 충분한 날도 있다는 반론은 인정한다. 일정이 빡빡하거나 주축이 빠진 날의 한 점은 값지다. 모든 경기를 이기려 드는 팀이 오히려 무너지기도 한다.', '내용이 좋았으면 됐다는 위로도 조심해야 한다. 내용이 좋은데 비기는 일이 되풀이되면 그건 내용에 무언가 빠져 있다는 뜻이다. 대개는 마지막 한 번의 정확함이다.'],
      ['그래도 한 시즌에 무승부가 쌓이는 속도는 지켜봐야 한다. 세 번 비기면 한 번 이긴 것과 같다. 계산은 냉정하다.', '오늘의 한 점은 일단 주머니에 넣자. 다만 다음에 같은 경기를 한다면 두 점을 더 가져올 방법이 무엇이었는지는 이번 주 안에 찾아야 한다.']]
  };
  Object.keys(ESS_MORE2).forEach(function (k) { if (ESSAYS[k]) ESS_MORE2[k].forEach(function (more, i) { ESSAYS[k].P[i] = ESSAYS[k].P[i].concat(more); }); });
  // col-house-v1 (jacob 12-22 23:05 KST '이 칼럼 너무 맨날 똑같아' — the 편집부 칼럼 above 승부의 이면 had four templates, all 승점 arithmetic):
  //   the 편집부 칼럼 now takes ONE thing that happened in this match (a comeback, a late goal, two goals by one player, the crowd, where the goals came,
  //   a rematch...) and argues about it in the desk's own voice ("본지는"). Whole paragraphs written for one argument, record values only; a subject or an
  //   opening used in the last ten issues is not picked again. Nothing the record does not hold is written.
  var EDS = {
    comeback: { p: 9, when: function (c, V) { return c.res === 'W' && V.om != null && V.fm != null && V.om < V.fm; },
      T: ['먼저 맞고 이기는 팀', '{om}분의 실점, 그 뒤의 일'], P: [
      ['{opp}전은 {om}분 실점으로 시작됐다. 끝났을 때 점수는 {sc}, 이긴 쪽은 {club:이었다/였다}. 본지는 오늘 승리보다 그 사이에 벌어진 일에 주목한다.', '{club:은/는} 먼저 골을 내주고도 {opp:을/를} {sc:으로/로} 이겼다. 역전승은 보기에는 짜릿하지만 팀에 대해 서로 다른 두 가지를 말해 준다. 편집부는 그 둘을 나눠 적어 두려 한다.'],
      ['첫 번째는 좋은 소식이다. 먼저 실점한 팀은 대개 서두르다 두 번째 골을 내준다. {club:은/는} 그러지 않았다. {fm}분 {fn}의 골이 나올 때까지 경기의 모양을 바꾸지 않고 버텼다는 뜻이다.', '뒤집는 힘은 분명히 있었다. {fm}분에 {fn:이/가} 균형을 맞췄고 그 뒤로 경기는 {club} 쪽으로 넘어왔다. 끌려가는 시간에 무너지지 않는 팀은 생각보다 많지 않다.'],
      ['기록도 이를 뒷받침한다. 슈팅은 {sh} 대 {osh}, 유효 슈팅은 {sot} 대 {osot:이었다/였다}. 한 골을 먼저 내준 팀의 숫자로는 나쁘지 않다. 실점 뒤에도 공격의 횟수가 줄지 않았다.', '경기 전체 슈팅은 {club} {sh}개, {opp} {osh}개였다. 먼저 맞은 팀이 슈팅 숫자에서 밀리지 않았다면 실점은 흐름이 아니라 한 장면이었다고 볼 수 있다.'],
      ['두 번째는 덜 반가운 소식이다. 역전승이 필요했다는 것은 먼저 실점했다는 뜻이다. {om}분의 그 장면이 왜 나왔는지는 이긴 날에도 따져야 한다. 매번 뒤집을 수는 없다.', '다만 뒤집었다는 사실에 취해서는 곤란하다. 먼저 내준 골은 결과가 좋았다고 사라지지 않는다. 같은 출발을 다음 경기에서도 한다면 같은 결말을 기대하기는 어렵다.'],
      ['그래서 본지의 평가는 반반이다. 뒤집는 힘은 확인했다. 이제 확인할 것은 뒤집을 필요가 없는 경기를 하는 힘이다.', '역전승은 한 시즌에 몇 번이면 충분하다. 본지는 다음 호에서 {club:이/가} 먼저 넣고 이긴 경기를 쓰게 되기를 바란다.']] },
    late: { p: 9, when: function (c, V) { return c.res === 'W' && c.gf - c.ga === 1 && V.lm != null && V.lm >= 80; },
      T: ['{lm}분에 나온 골', '끝까지 뛴 값'], P: [
      ['승부는 {lm}분에 갈렸다. {ln}의 골이었다. {opp}전 {sc:이라는/라는} 점수는 그 한 장면 전까지 다른 숫자였다.', '{lm}분, {ln}. 오늘 경기를 두 단어로 줄이면 이렇게 된다. {club:은/는} 경기가 거의 끝나 갈 무렵에 {opp:을/를} 넘어섰다.'],
      ['늦은 시간의 골을 행운으로 부르는 사람이 많다. 편집부의 생각은 조금 다르다. 80분이 지나면 양쪽 모두 다리가 무겁다. 그때 한 번 더 뛰는 쪽이 골을 넣는다. 운보다 체력과 집중력에 가까운 이야기다.', '막판 결승골은 우연처럼 보이지만 조건이 있다. 그 시간까지 지지 않고 있어야 하고, 그 시간에도 앞으로 나갈 힘이 남아 있어야 한다. 오늘 {club:은/는} 두 조건을 모두 채웠다.'],
      ['숫자를 보면 슈팅은 {sh} 대 {osh:이었다/였다}. 유효 슈팅은 {sot} 대 {osot}. 마지막 골이 경기 내용과 동떨어진 것이었는지 아닌지는 이 숫자가 말해 준다.', '경기 전체 기록은 슈팅 {sh}개와 유효 슈팅 {sot}개다. 상대는 {osh}개와 {osot}개였다. {lm}분의 골은 이 숫자들이 쌓인 끝에 나온 것으로 읽는 편이 맞다.'],
      ['물론 걱정도 남는다. {lm}분까지 승부를 내지 못했다는 것은 그 전에 끝낼 기회를 살리지 못했다는 뜻이기도 하다. 늦은 골에 기대는 경기가 잦아지면 언젠가는 그 골이 나오지 않는 날이 온다.', '반대로 읽으면 {lm}분까지 걸렸다는 말이 된다. 더 일찍 끝낼 수 있었던 경기였는지는 따로 물어야 한다. 막판 골은 좋은 습관이지만 좋은 계획은 아니다.'],
      ['그래도 오늘은 끝까지 뛴 값을 받았다. 본지는 다음 경기에서 같은 승점을 조금 더 일찍 얻는지 지켜보겠다.', '끝까지 가서 이기는 팀은 끝까지 가서 지지도 않는다. 오늘 확인한 것은 그 점이다.']] },
    brace: { p: 8, when: function (c, V) { return c.res !== 'L' && V.bn && V.bc >= 2; },
      T: ['{bn}의 {bc}골', '한 선수가 {bc}번 넣은 날'], P: [
      ['{bn:이/가} {opp}전에서 {bc}골을 넣었다. 경기는 {sc:으로/로} 끝났다. 한 경기에 한 선수가 {bc}번 골망을 흔드는 일은 흔하지 않다.', '{opp}전 기록지에는 {bn}의 이름이 {bc}번 적혔다. 최종 점수는 {sc}. 오늘의 주인공이 누구인지는 따로 물을 필요가 없다.'],
      ['이런 날 편집부가 보는 것은 골의 개수보다 골이 나온 방식이다. 한 선수가 여러 골을 넣으려면 그 선수에게 공이 여러 번 좋은 자리로 가야 한다. 넣은 사람의 능력이면서 보낸 사람들의 일이기도 하다.', '여러 골은 한 사람의 힘만으로 나오지 않는다. 공이 그 선수 앞에 놓이기까지의 과정이 여러 번 되풀이돼야 한다. {bn}의 {bc}골은 팀이 같은 길을 여러 번 찾았다는 증거다.'],
      ['팀 전체 슈팅은 {sh}개, 그중 {sot}개가 골문으로 향했다. {club}의 {gf}골 가운데 {bc}골이 한 선수의 것이다. 기회가 한 사람에게 모인 경기였다는 점은 숫자로도 분명하다.', '오늘 {club:은/는} {sh}번 슈팅해 {gf}골을 넣었다. 그 가운데 {bc}골이 {bn}의 몫이다. 팀 득점의 큰 부분이 한 선수의 발에서 나왔다.'],
      ['박수와 함께 물음도 남긴다. 상대가 {bn:을/를} 묶어 두는 날에는 골이 어디서 나올 것인가. 한 선수가 잘하는 날은 좋은 날이고, 한 선수만 잘하는 날이 이어지면 문제가 된다.', '다만 오늘의 그림이 매번 통하지는 않는다. 다음 상대는 {bn}의 영상을 볼 것이다. 같은 길이 막혔을 때 다른 길이 있는지는 아직 확인되지 않았다.'],
      ['오늘은 {bn}의 날이었다. 본지는 그 사실을 크게 적고, 그 옆에 작은 글씨로 "다음에는 누가"라고 적어 둔다.', '{bc}골은 기록에 남고 영상에도 남는다. 다음 경기에서 본지가 볼 것은 {bn}의 골이 아니라 {bn:이/가} 막혔을 때의 팀이다.']] },
    blown: { p: 9, when: function (c, V) { return c.res !== 'W' && c.gf === 1 && V.fm != null && V.om != null && V.fm < V.om; },
      T: ['먼저 넣고도', '{fm}분 뒤에 남은 시간'], P: [
      ['{fm}분에 {fn:이/가} 먼저 넣었다. 그런데 경기는 {sc:으로/로} 끝났다. {club:은/는} 앞서던 경기를 지키지 못했다.', '{opp}전에서 먼저 웃은 쪽은 {club:이었다/였다}. {fm}분 {fn}의 골이었다. 최종 점수 {sc:은/는} 그 뒤의 시간이 어땠는지를 말해 준다.'],
      ['앞선 팀이 흔들리는 이유는 대개 하나다. 지키려는 마음이 생기는 순간 하던 것을 멈춘다. 물러서면 상대가 올라오고, 올라온 상대는 슈팅을 한다. 편집부는 오늘도 그 순서였다고 본다.', '먼저 넣은 뒤가 어렵다는 말은 오래된 이야기다. 한 골을 가진 팀은 잃을 것이 생기고, 잃을 것이 생긴 팀은 조심스러워진다. 조심스러움은 대개 상대에게 공간으로 돌아간다.'],
      ['상대는 오늘 {osh}번 슈팅했고 {osot}번이 골문으로 향했다. {club}의 슈팅은 {sh}개였다. 앞서고도 이만큼의 슈팅을 내줬다면 한 골은 지키기에 모자란 점수였다.', '기록지에는 상대 슈팅 {osh}개가 적혀 있다. {club}의 슈팅은 {sh}개, 유효 슈팅은 {sot}개였다. 선제골 뒤에 두 번째 골이 나오지 않은 것이 결국 값을 치렀다.'],
      ['실점 장면만 놓고 수비를 탓하기는 쉽다. 하지만 한 골 차는 언제든 뒤집힐 수 있는 점수다. 지키지 못한 책임의 절반은 달아나지 못한 공격에도 있다.', '운이 없었다는 말도 나올 수 있다. 그 말이 통하려면 앞선 뒤에도 기회를 만들었어야 한다. 그렇지 못했다면 결과는 운이 아니라 선택의 문제다.'],
      ['먼저 넣는 것은 절반이다. 본지는 다음 경기에서 나머지 절반, 곧 두 번째 골을 넣으려는 팀을 보고 싶다.', '앞서고 있을 때 무엇을 할지 정해 두지 않은 팀은 같은 일을 다시 겪는다. 이번 주에 정해야 할 것은 그것이다.']] },
    awayw: { p: 6, when: function (c, V) { return !c.home && c.res === 'W'; },
      T: ['남의 집에서 가져온 승점', '원정 승리의 값'], P: [
      ['{club:이/가} 원정에서 {opp:을/를} {sc:으로/로} 이겼다. 같은 승점 3이라도 남의 집에서 가져온 것은 무게가 다르다.', '{opp} 원정, {sc} 승리. 순위표에는 홈 승리와 똑같이 3점으로 적힌다. 하지만 시즌 끝에 순위를 가르는 것은 대개 이런 날의 승점이다.'],
      ['원정이 어려운 까닭은 환경보다 태도에 있다. 낯선 곳에서는 지지 않는 것부터 생각하게 된다. 그 생각을 접고 이기러 나선 팀만 원정에서 승점 3을 얻는다.', '편집부가 보기에 원정 승리는 팀의 성숙도를 재는 눈금이다. 익숙한 곳에서 잘하는 것은 누구나 한다. 익숙하지 않은 곳에서 평소대로 하는 것이 어렵다.'],
      ['오늘 기록은 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이다/다}. 원정 팀의 숫자로 이만하면 웅크리고 한 방을 노린 경기라고 하기 어렵다.', '{club:은/는} 원정에서 {sh}번 슈팅했다. 상대는 {osh}번이었다. 홈 팀이 밀어붙이는 것이 보통인 경기에서 이 숫자는 눈여겨볼 만하다.'],
      ['한 번의 원정 승리로 팀이 달라졌다고 쓰기는 이르다. 상대의 사정이 좋지 않았을 수도 있다. 원정 성적은 한 시즌을 놓고 봐야 하는 숫자다.', '물론 원정에서 이긴 다음 주 홈에서 비기는 팀도 많다. 어렵게 얻은 것을 쉬운 자리에서 잃으면 남는 것이 없다.'],
      ['그러니 오늘의 승점은 다음 경기까지 가져가야 완성된다. 본지는 그때 다시 계산하겠다.', '원정에서 이기는 법을 한 번 익힌 팀은 다음에도 꺼내 쓸 수 있다. 오늘 얻은 것은 승점만이 아니다.']] },
    crowd: { p: 5, when: function (c, V) { return c.home && V.att && V.attN >= 500; },
      T: ['{att}명이 본 것', '관중석의 숫자'], P: [
      ['오늘 경기장에는 {att}명이 들어왔다. 그들이 본 것은 {opp}전 {sc:이었다/였다}. 본지는 가끔 그라운드가 아니라 관중석 쪽에서 경기를 적어 두려 한다.', '{att}명. 오늘 {club}의 홈 경기 관중 수다. 경기는 {sc:으로/로} 끝났다. 이 숫자와 저 점수 사이에는 생각보다 깊은 관계가 있다.'],
      ['관중은 결과를 사러 오지 않는다. 결과는 집에서도 알 수 있다. 사람들이 경기장까지 오는 것은 팀이 무엇을 하려 하는지 직접 보고 싶어서다. 그래서 이기고도 야유를 받는 날이 있고 지고도 박수를 받는 날이 있다.', '편집부는 관중 수를 팀에 대한 믿음의 온도계로 읽는다. 사람들은 이길 것 같은 팀을 보러 오는 것이 아니라 볼 만한 팀을 보러 온다. 그 둘은 자주 겹치지만 같지는 않다.'],
      ['오늘 {club:은/는} {sh}번 슈팅했고 {sot}번 골문을 겨냥했다. 상대는 {osh}번이었다. 관중이 자리에서 일어날 일이 얼마나 있었는지는 이 숫자로 짐작할 수 있다.', '기록지의 슈팅 {sh}개와 유효 슈팅 {sot}개는 관중석에서 보면 {sh}번의 기대와 {sot}번의 탄식 또는 환호다. 오늘 {att}명에게 돌아간 몫이 그만큼이다.'],
      ['성적이 좋으면 관중은 알아서 는다는 말도 틀리지 않다. 다만 순서가 늘 그렇지는 않다. 관중이 먼저 믿어 준 팀이 나중에 성적으로 갚는 일도 흔하다.', '숫자 하나에 너무 많은 뜻을 싣는다는 지적은 받아들인다. 날씨와 요일과 상대에 따라 관중은 달라진다. 그래도 한 시즌의 흐름은 속이지 않는다.'],
      ['다음 홈 경기의 관중 수를 본지는 점수 옆에 함께 적겠다. 그 숫자가 오늘보다 많다면 오늘 경기는 결과와 상관없이 성공이다.', '{att}명은 오늘 돌아가서 저마다 한마디씩 했을 것이다. 그 한마디들이 다음 홈 경기의 관중 수를 정한다.']] },
    halves: { p: 5, when: function (c, V) { return V.h1 != null && c.gf >= 2 && (V.h1 === 0 || V.h2 === 0 || Math.abs(V.h1 - V.h2) >= 2); },
      T: ['골이 나온 시간', '전반의 팀, 후반의 팀'], P: [
      ['{club}의 {gf}골은 전반에 {h1}골, 후반에 {h2}골로 나뉜다. {opp}전 {sc:이라는/라는} 점수를 시간으로 쪼개면 이렇게 된다. 한쪽으로 꽤 기울어 있다.', '{opp}전에서 {club:이/가} 넣은 골을 시간 순으로 놓아 봤다. 전반 {h1}골, 후반 {h2}골. 같은 90분 안에 두 개의 다른 경기가 있었다.'],
      ['골이 한쪽 절반에 몰린다는 것은 팀에 대해 무언가를 말해 준다. 전반에 몰리면 준비한 것이 통했다는 뜻이고, 후반에 몰리면 경기 중에 고친 것이 통했다는 뜻이다. 어느 쪽이든 나머지 절반에 대한 물음이 남는다.', '편집부는 득점 시간을 감독의 일과 연결해서 읽는다. 전반의 골은 주중의 훈련에서 오고 후반의 골은 하프타임의 15분에서 온다. 오늘은 그 가운데 한쪽이 유난히 잘 풀렸다.'],
      ['경기 전체 슈팅은 {sh} 대 {osh}, 유효 슈팅은 {sot} 대 {osot:이었다/였다}. 이 숫자가 90분에 고르게 퍼져 있었는지는 기록지만으로는 알 수 없다. 골이 나온 시간이 그 빈칸을 조금 채워 준다.', '슈팅 {sh}개로 {gf}골. 그 골들이 전반 {h1}, 후반 {h2:으로/로} 갈렸다. 골이 없었던 절반에 슈팅마저 적었다면 그 시간은 통째로 상대의 것이었을 수 있다.'],
      ['한 경기만으로 버릇이라 부르기는 이르다. 골은 원래 고르게 나오지 않는다. 다만 같은 모양이 서너 경기 이어진다면 그때는 우연이라고 쓸 수 없다.', '상대의 사정도 있다. 상대가 지친 시간에 골이 몰렸을 뿐일지도 모른다. 그렇다면 다음에는 상대가 지치기 전에도 넣을 방법이 필요하다.'],
      ['본지는 당분간 {club}의 골 옆에 시간을 함께 적어 두겠다. 몇 경기가 모이면 이 팀이 언제 강하고 언제 약한지 드러날 것이다.', '좋은 팀은 90분을 고르게 쓴다. 오늘 {club:은/는} 그 절반을 잘 썼다. 나머지 절반이 숙제다.']] },
    spread: { p: 5, when: function (c, V) { return c.res !== 'L' && V.ns >= 3; },
      T: ['{ns}명이 넣었다', '골의 주인이 여럿인 날'], P: [
      ['{opp}전에서 {club}의 골은 {ns}명에게서 나왔다. 점수는 {sc}. 득점자 칸이 서로 다른 이름으로 채워진 날이다.', '오늘 기록지의 득점자 칸에는 {club} 선수 {ns}명의 이름이 있다. {opp}전 {sc}. 한 사람이 다 넣은 경기와는 다른 종류의 승부였다.'],
      ['골이 여러 선수에게서 나오는 팀은 막기 어렵다. 한 명을 묶으면 다른 한 명이 넣는다. 편집부는 득점 순위표 맨 위의 이름보다 득점자 수가 팀의 공격을 더 잘 말해 준다고 본다.', '여러 명이 넣는다는 것은 공격의 길이 여러 개라는 뜻이다. 가운데가 막히면 옆으로, 앞이 막히면 뒤에서 올라온 선수가 넣는다. 상대 감독에게는 가장 준비하기 싫은 팀이다.'],
      ['오늘 {club}의 슈팅은 {sh}개였고 {sot}개가 골문으로 갔다. 이 슈팅들이 한 사람이 아니라 여러 사람의 발에서 나왔기에 {ns}명의 득점자가 생겼다.', '슈팅 {sh}개, 유효 슈팅 {sot}개, 득점자 {ns}명. 세 숫자를 나란히 놓으면 오늘 공격이 얼마나 넓게 펼쳐졌는지 보인다.'],
      ['확실한 한 명이 없다는 뜻으로 읽는 사람도 있을 것이다. 어려운 경기에서는 결국 한 선수가 해결해야 한다는 말도 맞다. 둘 다 가진 팀이 가장 좋다는 데는 이견이 없다.', '오늘 하루의 일일 수도 있다. 골이 고르게 나뉜 것이 계획인지 우연인지는 몇 경기를 더 봐야 안다.'],
      ['본지는 다음 경기에서도 득점자의 수를 셀 것이다. 그 숫자가 계속 둘 이상이라면 이 팀의 공격은 믿어도 된다.', '이름 하나에 기대지 않는 공격은 오래 간다. 오늘 {club:이/가} 보여 준 것은 그 가능성이다.']] },
    aim: { p: 4, when: function (c, V) { return V.sh >= 6 && V.osh >= 6 && V.acc != null && Math.abs(V.acc - V.oacc) >= 15; },
      T: ['골문 안으로 간 슈팅', '많이 쏘는 것과 맞히는 것'], P: [
      ['{club:은/는} {sh}번 슈팅해 {sot}번을 골문 안으로 보냈다. {opp:은/는} {osh}번 가운데 {osot}번이었다. 비율로는 {acc}% 대 {oacc}%. {sc:이라는/라는} 결과 옆에 놓아 둘 숫자다.', '슈팅 숫자만 보면 {sh} 대 {osh:이다/다}. 골문으로 향한 것만 세면 {sot} 대 {osot:이/가} 된다. {opp}전 {sc:은/는} 두 번째 숫자에 더 가까운 경기였다.'],
      ['슈팅 수는 팀이 얼마나 밀어붙였는지를 말하고, 유효 슈팅의 비율은 얼마나 좋은 자리에서 쐈는지를 말한다. 편집부는 뒤의 숫자를 더 믿는다. 멀리서 급하게 찬 슈팅은 개수만 늘릴 뿐이다.', '많이 쏘는 팀이 강해 보이지만 꼭 그렇지는 않다. 수비에 막혀 어쩔 수 없이 찬 슈팅도 슈팅으로 적힌다. 골문 안으로 간 비율이 그 차이를 걸러 준다.'],
      ['오늘 그 비율은 {club} {acc}%, {opp} {oacc}%였다. 15%포인트 넘게 벌어졌다. 한쪽은 고른 자리에서 쐈고 다른 쪽은 쫓기듯 쐈다는 뜻으로 읽을 수 있다.', '{acc}%와 {oacc}%. 이 차이는 작지 않다. 열 번 쏴서 몇 번이 골키퍼에게 일을 시켰는가의 차이이고, 결국 골의 차이로 이어지는 숫자다.'],
      ['한 경기의 비율은 크게 출렁인다는 점은 적어 둔다. 슈팅이 열 개 남짓이면 한두 개로 숫자가 달라진다. 그래서 이 숫자는 여러 경기를 모아 봐야 한다.', '유효 슈팅이 모두 위협적이었던 것은 아니라는 반론도 가능하다. 골키퍼 품에 안긴 공도 유효 슈팅이다. 숫자가 말해 주지 않는 부분이다.'],
      ['본지는 앞으로도 슈팅 수 옆에 이 비율을 함께 싣겠다. 개수보다 정확함이 순위를 정하는 일이 많다.', '많이 쏘는 팀보다 잘 고르는 팀이 시즌 끝에 웃는다. 오늘의 숫자는 그 방향을 가리킨다.']] },
    passing: { p: 3, when: function (c, V) { return V.pass != null && V.opass != null && V.poss != null && Math.abs(V.pass - V.opass) >= 6; },
      T: ['패스 성공률 {pass}%', '공을 돌린 팀, 공을 보낸 팀'], P: [
      ['{club}의 패스 성공률은 {pass}%, {opp:은/는} {opass}%였다. 공을 가진 시간은 {poss}% 대 {oposs}%. 점수는 {sc}. 오늘은 이 숫자들로 경기를 다시 읽어 본다.', '패스 {pass}% 대 {opass}%, 점유율 {poss}% 대 {oposs}%. {opp}전 {sc:을/를} 공의 움직임으로 옮기면 이런 숫자가 된다.'],
      ['패스 성공률이 높다고 좋은 경기는 아니다. 뒤에서 옆으로 돌리기만 해도 숫자는 올라간다. 편집부가 궁금한 것은 그 패스들이 어디로 갔느냐다. 그 답은 슈팅 숫자에 있다.', '성공한 패스가 많다는 것과 위험한 패스가 많다는 것은 다르다. 안전한 패스는 잘 끊기지 않는다. 그래서 패스 숫자는 반드시 슈팅 숫자와 함께 읽어야 한다.'],
      ['슈팅은 {sh} 대 {osh:이었다/였다}. 패스에서 앞선 쪽이 슈팅에서도 앞섰다면 공을 제대로 쓴 것이고, 그렇지 않다면 공만 갖고 있었던 것이다. 오늘이 어느 쪽인지는 두 숫자를 맞대 보면 드러난다.', '공을 더 오래, 더 정확하게 돌린 쪽의 슈팅이 {sh}개와 {osh}개 가운데 어느 것인지 보라. 패스가 슈팅으로 바뀐 팀과 그렇지 못한 팀이 갈린다.'],
      ['패스가 끊기는 것을 무릅쓰고 앞으로 보낸 팀도 있다는 점은 덧붙인다. 성공률이 낮은 것이 못해서가 아니라 과감해서일 수 있다. 숫자는 의도를 모른다.', '한 경기의 패스 숫자는 상대의 압박에 따라 크게 달라진다. 상대가 내려서면 성공률은 저절로 오른다. 그래서 단독으로는 칭찬도 비판도 어렵다.'],
      ['본지가 보고 싶은 것은 높은 성공률이 아니라 쓸모 있는 패스다. 다음 경기에서도 이 두 숫자를 나란히 놓고 보겠다.', '공은 갖고 있으라고 있는 것이 아니다. 골문으로 보내라고 있는 것이다. 오늘 숫자를 그 기준으로 다시 읽어 볼 일이다.']] },
    rematch: { p: 7, when: function (c, V) { return V.pmd && V.psc; },
      T: ['다시 만난 {opp}', '{pmd}의 {opp}, 오늘의 {opp}'], P: [
      ['{club:은/는} {pmd}에도 {opp:을/를} 만났다. 그날은 {psc:이었다/였다}. 오늘은 {sc}. 같은 상대와 두 번 치르면 팀이 그 사이에 어떻게 변했는지 보인다.', '{opp}전은 처음이 아니다. {pmd} 경기의 점수는 {psc}, 오늘은 {sc}. 본지는 두 점수를 나란히 놓고 읽어 본다.'],
      ['같은 상대와의 두 경기는 가장 공정한 비교다. 상대가 같으니 달라진 것은 우리 쪽이다. 물론 상대도 변한다. 그래도 서로 다른 상대와의 경기를 견주는 것보다는 훨씬 믿을 만하다.', '편집부는 재대결을 중간 시험으로 본다. 지난 경기에서 배운 것이 있다면 두 번째 경기에서 드러난다. 드러나지 않는다면 배우지 못한 것이다.'],
      ['오늘 기록은 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이다/다}. 지난 경기의 점수 {psc:과/와} 오늘의 {sc:을/를} 함께 놓으면 달라진 방향이 보인다.', '{psc}에서 {sc:으로/로}. 점수만으로는 절반밖에 알 수 없다. 오늘 {club}의 슈팅 {sh}개와 상대의 {osh}개가 나머지 절반을 채운다.'],
      ['두 경기만으로 추세를 말하는 것은 조심스럽다. 장소가 달랐을 수 있고 빠진 선수가 있었을 수 있다. 비교는 출발점이지 결론이 아니다.', '상대가 달라졌을 가능성도 있다. 그사이 저쪽 사정이 나빠졌거나 좋아졌다면 우리의 변화로 읽어서는 안 된다.'],
      ['그럼에도 같은 상대는 좋은 거울이다. 본지는 시즌이 끝날 때 이런 재대결들을 모아 다시 보겠다.', '한 시즌에 같은 팀을 두 번 만나는 데는 이유가 있다. 두 번째 경기가 첫 번째 경기의 답안지다.']] },
    backline: { p: 4, when: function (c, V) { return V.davg != null && V.aavg != null && Math.abs(V.davg - V.aavg) >= 0.5; },
      T: ['뒤쪽 평점, 앞쪽 평점', '수비 {davg}, 그 밖 {aavg}'], P: [
      ['오늘 {club} 선발 가운데 수비수들의 평균 평점은 {davg}, 나머지 선수들은 {aavg:이었다/였다}. {opp}전 {sc:을/를} 만든 것이 어느 쪽이었는지 이 두 숫자가 가리킨다.', '평점표를 둘로 접어 봤다. 수비 라인의 평균은 {davg}, 그 앞쪽 선수들의 평균은 {aavg}. {sc:이라는/라는} 점수 뒤에 이런 차이가 있었다.'],
      ['팀은 하나로 움직이지만 경기는 대개 한쪽에서 풀리거나 막힌다. 편집부는 평점의 차이를 그 위치를 알려 주는 표지로 읽는다. 높은 쪽이 오늘 팀을 끌었고 낮은 쪽이 끌려갔다.', '평점은 완벽한 잣대가 아니다. 그래도 같은 경기 안에서 줄끼리 견주는 데는 쓸 만하다. 반 점 넘게 벌어졌다면 경기를 본 사람들의 인상과도 다르지 않을 것이다.'],
      ['경기 기록과 맞춰 보자. 상대 슈팅은 {osh}개, 유효 슈팅은 {osot}개였다. {club}의 슈팅은 {sh}개. 수비 쪽 평점이 이 숫자들과 같은 방향인지 확인하면 평점을 얼마나 믿을지 정해진다.', '상대에게 내준 슈팅 {osh}개와 우리가 만든 슈팅 {sh}개. 뒤쪽 평점은 앞의 숫자와, 앞쪽 평점은 뒤의 숫자와 함께 읽어야 한다.'],
      ['수비수의 평점은 원래 짜게 나오거나 후하게 나오는 날이 있다. 실점이 없으면 오르고 있으면 내린다. 한 경기의 차이를 실력의 차이로 옮겨 적어서는 안 된다.', '앞과 뒤를 나눠 평가하는 것 자체가 무리라는 말도 옳다. 공격수가 뛰어 줘야 수비가 편하고 수비가 버텨 줘야 공격이 나간다.'],
      ['그래도 오늘 어느 쪽에 더 많은 박수가 가야 하는지는 분명하다. 본지는 다음 경기에서 낮았던 쪽의 숫자가 올라오는지 보겠다.', '한쪽이 끌고 가는 팀은 오래 못 간다. 두 숫자가 가까워지는 날 이 팀은 한 단계 올라선다.']] },
    venue: { p: 3, when: function (c, V) { return V.hn >= 3 && (V.hw === V.hn || V.hw === 0 || V.hn >= 4); },
      T: ['{ha}의 {club}', '{ha} {hn}경기 {hw}승'], P: [
      ['{club}의 최근 {ha} {hn}경기 성적은 {hw}승이다. 오늘 {opp}전 {sc}도 여기에 들어 있다. 본지는 가끔 성적표를 장소로 나눠 읽는다.', '오늘까지 최근 {ha} 경기를 {hn}개 모았다. 이긴 경기는 {hw}개. {opp}전 {sc:이/가} 그 마지막 줄이다.'],
      ['홈과 원정의 성적이 다른 것은 자연스럽다. 문제는 그 차이의 크기다. 편집부는 한쪽 성적이 팀의 진짜 실력이고 다른 쪽은 환경이 더하거나 뺀 값이라고 본다. 어느 쪽이 진짜인지는 시즌이 알려 준다.', '장소별 성적은 팀의 성격을 드러낸다. 안방에서만 강한 팀은 분위기를 타는 팀이고, 어디서나 비슷한 팀은 방법이 있는 팀이다.'],
      ['오늘 경기의 슈팅은 {sh} 대 {osh:이었다/였다}. {ha}에서 치른 경기의 숫자로 평소와 얼마나 다른지 견줘 볼 만하다. 장소가 바뀔 때 슈팅 수부터 달라지는 팀이 많다.', '{ha} {hn}경기에서 {hw}승. 오늘 슈팅은 {club} {sh}개, {opp} {osh}개였다. 결과와 내용이 같은 방향인지 함께 봐야 한다.'],
      ['{hn}경기는 많은 숫자가 아니다. 상대가 누구였는지에 따라 얼마든지 달라진다. 그래서 이 글은 판정이 아니라 메모에 가깝다.', '일정의 영향도 있다. 강한 상대를 {ha}에서 연달아 만났다면 숫자는 실제보다 나쁘게 보인다. 상대의 이름까지 적어야 공정하다.'],
      ['본지는 이 표를 계속 채워 가겠다. 숫자가 더 쌓이면 {club:이/가} 어디서 승점을 벌고 어디서 잃는 팀인지 말할 수 있을 것이다.', '장소를 가리지 않는 팀이 되려면 약한 쪽의 숫자부터 고쳐야 한다. 지금 그 숫자가 무엇인지는 위에 적은 대로다.']] },
    tight: { p: 4, when: function (c, V) { return c.gf + c.ga === 1; },
      T: ['골이 귀했던 경기', '한 골의 무게'], P: [
      ['{opp}전에서 나온 골은 모두 {tot}개다. 점수는 {sc}. 골이 적은 경기는 지루하다는 말을 듣지만 본지는 이런 경기에서 팀이 더 잘 보인다고 생각한다.', '{sc}. 양쪽을 합쳐 {tot}골이 나온 경기였다. 하이라이트는 짧았겠지만 따져 볼 것은 오히려 많다.'],
      ['골이 많이 나는 경기는 실수가 많은 경기이기도 하다. 골이 적은 경기는 양쪽이 틈을 주지 않았다는 뜻이다. 그 틈 없는 시간에 어느 팀이 더 참을성이 있었는지가 승부를 가른다.', '편집부는 저득점 경기를 수비의 승리라고만 부르지 않는다. 공격이 서두르지 않았다는 뜻이기도 하다. 무리한 공격이 없으면 역습을 내줄 일도 줄어든다.'],
      ['슈팅은 {club} {sh}개, {opp} {osh}개였다. 골문으로 향한 것은 {sot}개와 {osot}개. 골이 적었던 것이 기회가 없어서였는지 마무리가 안 돼서였는지 이 숫자가 갈라 준다.', '기록지에는 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이/가} 적혀 있다. 유효 슈팅까지 적었다면 서로 잘 막은 경기이고, 많았다면 골키퍼들의 경기였다.'],
      ['재미없었다는 불만은 이해한다. 사람들은 골을 보러 온다. 다만 시즌은 재미로 순위를 매기지 않는다.', '골이 적은 경기는 결과가 한 장면에 달린다. 그만큼 운이 끼어들 틈이 크다는 점도 사실이다. 같은 경기를 다시 하면 다른 결과가 나올 수 있다.'],
      ['본지는 오늘 같은 경기를 몇 번이나 승점으로 바꾸는지가 그 팀의 순위라고 본다. 다음 저득점 경기에서 다시 확인하겠다.', '한 골이 귀한 날에는 한 골을 지키는 법과 한 골을 만드는 법이 모두 드러난다. 오늘 {club:이/가} 보여 준 것은 기록에 적힌 그대로다.']] },
    feast: { p: 6, when: function (c, V) { return c.gf + c.ga >= 5 && c.gf >= 2 && c.ga >= 2; },
      T: ['{tot}골이 나온 날', '많은 골이 말해 주는 것'], P: [
      ['{opp}전에서 양쪽을 합쳐 {tot}골이 나왔다. 최종 점수는 {sc}. 보는 사람에게는 더없이 좋은 경기였다. 두 감독에게는 숙제가 많이 남은 경기다.', '{sc}. 한 경기에 {tot}골이다. 골이 이만큼 나오면 좋은 공격만큼이나 허술한 수비가 있었다는 뜻이다.'],
      ['골이 많은 경기는 대개 중원이 비어 있다. 공이 한쪽 골문에서 다른 쪽 골문으로 곧장 오간다. 편집부는 이런 경기를 양쪽 모두 경기를 쥐지 못한 경기라고 읽는다.', '다득점 경기는 축제처럼 보이지만 속을 들여다보면 통제가 없는 경기다. 넣은 쪽도 내준 쪽도 자기 뜻대로 경기를 끌고 가지 못했다.'],
      ['슈팅은 {sh} 대 {osh}, 유효 슈팅은 {sot} 대 {osot:이었다/였다}. {tot}골이 이 숫자에서 나왔다. 슈팅 수에 견줘 골이 많았다면 수비와 골키퍼 쪽을 다시 봐야 한다.', '양 팀 유효 슈팅을 합치면 {sot}개와 {osot}개다. 거기서 {tot}골이 나왔다. 골문으로 간 공의 꽤 많은 몫이 그대로 골이 됐다.'],
      ['이긴 쪽에서는 넣은 골이 내준 골을 덮는다. 하지만 {ga}골을 내주고도 이기려면 매번 그보다 많이 넣어야 한다. 그렇게 한 시즌을 보낸 팀은 드물다.', '오늘 하루의 일로 넘길 수도 있다. 다만 실점은 버릇이 되기 쉽다. 많이 넣는 팀일수록 많이 내주는 것을 가볍게 여긴다.'],
      ['재미있는 경기와 좋은 경기는 다르다. 본지는 오늘 경기를 앞쪽 칸에 적는다. 뒤쪽 칸에도 적을 수 있는 날을 기다린다.', '골이 많았던 날의 영상은 두 번 봐야 한다. 한 번은 넣은 골을, 한 번은 내준 골을. 두 번째가 더 쓸모 있다.']] },
    heavy: { p: 8, when: function (c, V) { return c.res === 'L' && c.ga - c.gf >= 3; },
      T: ['큰 패배를 적는 법', '{sc}, 그다음'], P: [
      ['{opp}전 {sc}. 숨길 수 없는 점수다. 본지는 오늘 이 결과를 줄여 쓰지도 부풀려 쓰지도 않으려 한다.', '{club:이/가} {opp}에게 {sc:으로/로} 졌다. 큰 점수 차다. 이런 날의 신문은 쓰기 쉽다. 그래서 더 조심해서 써야 한다.'],
      ['큰 패배는 대개 한 번에 무너진 것이 아니다. 첫 실점 뒤에 서두르고, 서두르다 두 번째를 내주고, 그 뒤에는 경기를 놓는다. 편집부는 세 번째 골보다 첫 번째 골 직후의 10분이 더 중요했다고 본다.', '점수 차가 크면 모든 것이 잘못된 것처럼 보인다. 실제로는 한두 가지가 잘못됐고 나머지는 그 여파인 경우가 많다. 그 한두 가지를 찾는 것이 이번 주의 일이다.'],
      ['기록은 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이다/다}. 숫자까지 크게 밀렸다면 내용에서 진 것이고, 숫자가 점수만큼 벌어지지 않았다면 중요한 순간들에서 진 것이다.', '상대는 {osh}번 슈팅해 {ga}골을 넣었다. {club:은/는} {sh}번 슈팅했다. 점수 차가 슈팅 차보다 크다면 골문 앞에서의 차이가 그만큼 컸다는 뜻이다.'],
      ['한 경기일 뿐이라는 말은 사실이다. 승점으로는 한 골 차 패배와 똑같이 0점이다. 다만 득실 차는 남고, 선수들의 기억에도 남는다.', '상대가 그만큼 강했다는 설명도 가능하다. 그렇다면 더더욱 무엇이 통하지 않았는지 적어 둬야 한다. 다음에 또 만날 상대다.'],
      ['큰 패배 뒤에 팀이 할 일은 크게 바꾸는 것이 아니라 빨리 다음 경기를 치르는 것이다. 본지는 다음 호에서 이 팀의 대답을 싣겠다.', '오늘의 점수는 지워지지 않는다. 지울 수 있는 것은 이 점수가 남긴 인상뿐이고, 그 방법은 다음 경기 하나다.']] },
    unbeaten: { p: 6, when: function (c, V) { return V.unbN >= 4 && c.res !== 'L'; },
      T: ['{unbN}경기째 지지 않았다', '지지 않는 팀의 속사정'], P: [
      ['{club:은/는} {unbN}경기째 지지 않았다. 오늘 {opp}전 {sc}도 그 줄에 더해졌다. 연승만큼 화려하지는 않지만 본지는 이 기록을 눈여겨본다.', '{opp}전 {sc}. 이로써 {club}의 무패는 {unbN}경기가 됐다. 지지 않는다는 것은 이기는 것과는 다른 종류의 능력이다.'],
      ['무패가 길어지는 팀에는 공통점이 있다. 나쁜 날에도 한 점은 챙긴다. 이기는 날이 많아서가 아니라 지는 날이 없어서 순위가 오른다. 편집부는 이것이 가장 따라 하기 어려운 강점이라고 생각한다.', '지지 않는 팀은 상대하기 까다롭다. 앞서도 안심할 수 없고 비기고 있어도 불안하다. 그런 평판은 한 경기로 생기지 않는다. {unbN}경기쯤 쌓여야 생긴다.'],
      ['오늘의 기록은 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이다/다}. 무패가 내용에 기댄 것인지 버티기에 기댄 것인지는 이런 숫자를 경기마다 모아 보면 안다.', '상대에게 내준 슈팅은 {osh}개였다. {club}의 슈팅은 {sh}개. 지지 않는 팀의 숫자가 늘 좋은 것은 아니다. 중요한 것은 나쁜 숫자의 날에도 결과가 무너지지 않는다는 점이다.'],
      ['무패 안에 무승부가 몇 개인지는 따로 세어야 한다. 비기기만 해도 무패는 이어진다. 이기지 못하는 무패는 숫자만 근사한 제자리걸음일 수 있다.', '기록이 길어지면 부담도 자란다. 지지 않으려는 마음이 이기려는 마음을 누르기 시작하면 무패는 끝이 가까워진 것이다.'],
      ['본지는 무패 기록의 길이보다 그 안의 승리 수를 보겠다. 그 숫자가 함께 늘어나는 한 이 기록은 진짜다.', '언젠가는 진다. 그날 이 팀이 어떻게 지는지가 지금의 {unbN}경기보다 많은 것을 말해 줄 것이다.']] },
    corners: { p: 2, when: function (c, V) { return V.cor != null && V.ocor != null && V.cor + V.ocor >= 8 && Math.abs(V.cor - V.ocor) >= 4; },
      T: ['코너킥 {cor} 대 {ocor}', '구석에서 시작된 것들'], P: [
      ['{opp}전의 코너킥은 {cor} 대 {ocor:이었다/였다}. 점수는 {sc}. 코너킥 숫자는 기사에서 잘 다루지 않는다. 본지는 오늘 이 작은 숫자를 따로 꺼내 본다.', '코너킥 {cor}개와 {ocor}개. {sc:으로/로} 끝난 {opp}전에서 가장 크게 벌어진 숫자 가운데 하나다.'],
      ['코너킥은 골문 근처까지 공을 몰고 간 횟수의 흔적이다. 수비가 급하게 걷어 내야 했다는 뜻이기 때문이다. 편집부는 이 숫자를 어느 쪽이 상대 진영에서 더 오래 지냈는지 알려 주는 표지로 읽는다.', '슈팅은 멀리서도 할 수 있지만 코너킥은 끝줄까지 가야 얻는다. 그래서 코너킥이 많은 팀은 대개 상대 골문 가까이에서 경기를 한 팀이다.'],
      ['슈팅은 {sh} 대 {osh:이었다/였다}. 코너킥에서 앞선 쪽이 슈팅에서도 앞섰다면 경기의 무게가 어디에 실렸는지는 분명하다. 두 숫자가 엇갈렸다면 한쪽은 밀고도 마무리를 못 한 것이다.', '코너킥 {cor} 대 {ocor}, 슈팅 {sh} 대 {osh}. 두 줄을 겹쳐 보면 오늘 경기가 어느 쪽 골문 앞에서 더 많이 치러졌는지 보인다.'],
      ['코너킥이 골로 이어지는 일은 많지 않다는 반론이 있다. 맞다. 열 번에 한 번도 안 된다. 그래도 그 한 번이 승점을 가르는 경기가 한 시즌에 몇 번은 나온다.', '숫자가 많다고 잘 찼다는 뜻은 아니다. 얻기만 하고 살리지 못한 코너킥은 상대에게 역습의 출발점이 되기도 한다.'],
      ['본지는 세트피스를 훈련의 성적표라고 부른다. 다음 경기에서 이 팀이 구석에서 무엇을 준비해 왔는지 보겠다.', '작은 숫자도 모이면 경기가 된다. 오늘의 코너킥 숫자는 그 가운데 하나로 적어 둔다.']] },
    plain: { p: 1, when: function (c, V) { return V.sh != null && V.osh != null && V.star; },
      T: ['{opp}전에서 본지가 고른 한 사람', '{star}의 90분', '평점표 맨 윗줄'], P: [
      ['{opp}전 {sc}. 본지 평점표 맨 윗줄에는 {star}의 이름이 있다. 평점 {sr}. 오늘은 경기 전체 대신 이 한 사람을 따라가 본다.', '오늘 {club}에서 가장 높은 평점을 받은 선수는 {star:이다/다}. {sr}. {opp}전 {sc:을/를} 이 선수의 경기로 읽어 보려 한다.', '평점 {sr}. {opp}전에서 {star:이/가} 받은 숫자다. 팀에서 가장 높았다. 본지는 가끔 경기를 한 선수의 눈높이에서 다시 적는다.'],
      ['한 경기에서 가장 잘한 선수를 고르는 일은 그 경기가 어떤 경기였는지 고르는 일이기도 하다. 공격수가 뽑히면 넣어서 이긴 경기이고, 수비수나 골키퍼가 뽑히면 버텨서 얻은 경기다. 편집부는 최고 평점의 자리를 그 경기의 요약으로 읽는다.', '최고 평점은 상이 아니라 단서다. 그 선수가 어디에서 뛰었는지를 보면 경기의 무게가 어디에 실렸는지 알 수 있다. 오늘의 단서는 {star:이었다/였다}.', '팀이 잘한 날에는 최고 평점을 고르기 어렵고, 팀이 못한 날에는 쉽다. 한 사람만 눈에 띄기 때문이다. 오늘이 어느 쪽이었는지는 나머지 선수들의 숫자와 견줘 보면 드러난다.'],
      ['경기 기록은 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이다/다}. 이 숫자들 속에서 {star}의 평점 {sr:이/가} 나왔다. 팀의 숫자가 밀린 날의 높은 평점과 앞선 날의 높은 평점은 뜻이 다르다.', '오늘 {club:은/는} {sh}번 슈팅하고 {osh}번 슈팅을 내줬다. 그 안에서 한 선수가 {sr:을/를} 받았다. 팀 기록과 개인 평점을 겹쳐 보면 이 선수가 흐름을 탔는지 흐름을 만들었는지 짐작할 수 있다.', '슈팅 {sh}개, 유효 슈팅 {sot}개가 팀의 기록이고 평점 {sr:이/가} {star}의 기록이다. 상대는 슈팅 {osh}개였다. 두 기록이 같은 방향이면 팀과 선수가 함께 좋았던 날이다.'],
      ['평점 하나로 선수를 말하는 데는 한계가 있다. 숫자에 잡히지 않는 움직임이 있고, 눈에 띄는 장면 하나가 숫자를 끌어올리기도 한다. 본지도 그 점을 안다.', '한 경기의 최고 평점이 다음 경기의 활약을 약속하지는 않는다. 꾸준함은 다른 문제다. 그래서 본지는 이 이름을 몇 주 뒤에 다시 찾아볼 생각이다.', '가장 높은 평점이 가장 큰 공을 뜻하지 않을 때도 있다. 눈에 덜 띄는 자리에서 팀을 받친 선수는 숫자에서 손해를 본다. 평점표의 아랫줄도 함께 읽어야 하는 까닭이다.'],
      ['오늘의 한 사람은 {star:이었다/였다}. 다음 호 평점표 맨 윗줄에 같은 이름이 있는지 보는 것도 신문을 읽는 재미다.', '본지는 평점표 맨 윗줄을 모아 두고 있다. 시즌이 끝나면 그 이름들이 이 팀의 한 해를 말해 줄 것이다.', '{star}의 {sr}. 이 숫자는 오늘로 끝이다. 다음 경기에서는 모두가 다시 6.0에서 시작한다.']] },
    nil: { p: 7, when: function (c, V) { return c.gf === 0 && c.ga === 0; },
      T: ['0-0을 읽는 법', '골 없는 90분'], P: [
      ['{opp}전은 0-0으로 끝났다. 골이 없으면 쓸 것도 없다고들 한다. 본지는 그렇게 생각하지 않는다.', '{club:과/와} {opp}, 어느 쪽도 골을 넣지 못했다. 득점자 칸이 비어 있는 날의 기록지는 다른 칸을 더 꼼꼼히 읽어야 한다.'],
      ['0-0에는 두 종류가 있다. 양쪽이 서로를 묶어 놓은 0-0과 양쪽이 기회를 날린 0-0이다. 앞의 것은 수비의 경기이고 뒤의 것은 마무리의 경기다. 같은 점수라도 다음 주에 고칠 것이 전혀 다르다.', '편집부는 무득점 무승부를 볼 때 먼저 유효 슈팅을 센다. 골문으로 간 공이 적었다면 서로 잘 막은 경기다. 많았다면 두 골키퍼가 잘했거나 공격수들이 못한 경기다.'],
      ['오늘은 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이었다/였다}. 이 숫자가 오늘의 0-0이 어느 쪽이었는지 알려 준다. 판단은 숫자를 본 독자의 몫으로 남긴다.', '{club:은/는} {sh}번 슈팅해 {sot}번 골문을 겨냥했다. 상대는 {osh}번 가운데 {osot}번이었다. 그 가운데 골이 된 것은 하나도 없다.'],
      ['승점 1이 아쉬운지 다행인지는 경기 전 기대에 달려 있다. 이길 경기를 비겼다면 2점을 잃은 것이고 질 경기를 비겼다면 1점을 얻은 것이다. 순위표는 그 차이를 적지 않는다.', '지루했다는 평은 피하기 어렵다. 다만 골이 없었다는 것과 일이 없었다는 것은 다르다. 무실점은 수비수들에게 골과 같은 값이다.'],
      ['본지는 다음 경기의 첫 골이 언제 나오는지 보겠다. 그 시간이 오늘 0-0의 뜻을 뒤늦게 정해 줄 것이다.', '골 없는 경기도 한 시즌의 일부다. 오늘 지킨 무실점이 시즌 끝에 승점 1 이상의 값을 할 수도 있다.']] },
    saves: { p: 6, when: function (c, V) { return V.gk && V.sv >= 4; },
      T: ['{gk}의 {sv}번', '골키퍼가 바빴던 날'], P: [
      ['{opp:은/는} 오늘 골문 안으로 {osot}번 공을 보냈다. 그 가운데 {sv}번이 {gk}의 손에서 끝났다. {sc:이라는/라는} 점수는 그 {sv}번 위에 서 있다.', '{gk:이/가} 오늘 막아 낸 슈팅은 {sv}개다. 상대 유효 슈팅은 모두 {osot}개였다. {opp}전 {sc:을/를} 말할 때 빼놓을 수 없는 숫자다.'],
      ['골키퍼가 바쁜 날은 팀으로서는 좋은 날이 아니다. 막을 일이 많았다는 것은 막을 일을 많이 만들어 줬다는 뜻이다. 편집부는 선방 숫자를 골키퍼의 성적표이자 수비진의 반성문으로 함께 읽는다.', '선방은 박수를 받지만 선방이 많은 경기는 걱정을 받아야 한다. 골키퍼는 마지막 한 사람이다. 마지막 한 사람에게 일이 몰렸다면 그 앞의 열 명에게 물어야 한다.'],
      ['상대 슈팅은 모두 {osh}개였고 {club}의 슈팅은 {sh}개였다. 상대가 쏜 {osh}개 가운데 {osot}개가 골문으로 왔다. 골키퍼 앞에서 걸러진 공이 얼마나 됐는지는 이 두 숫자의 차이가 말해 준다.', '기록지에는 상대 슈팅 {osh}개, 유효 슈팅 {osot}개가 적혀 있다. {club}의 슈팅은 {sh}개. 이 숫자들 사이에서 {gk:은/는} {sv}번 팀을 구했다.'],
      ['선방 숫자가 골키퍼의 실력을 다 말해 주지는 않는다. 정면으로 온 공도 한 번이고 구석으로 온 공도 한 번이다. 숫자는 어려움의 정도를 모른다.', '골키퍼에게 공을 돌리는 것이 공정하지 않다는 말도 있다. 수비수가 각을 좁혀 줘서 쉬운 슈팅이 된 경우도 많다. 선방은 대개 둘이 함께 만든다.'],
      ['그래도 오늘의 {sv}번은 {gk}의 것이다. 본지는 다음 경기에서 이 숫자가 줄어들기를 바란다. 골키퍼가 한가한 팀이 강한 팀이다.', '좋은 골키퍼는 승점을 벌어 준다. 좋은 팀은 골키퍼가 승점을 벌 일을 만들지 않는다. 오늘 {club:은/는} 앞의 것을 가졌다.']] },
    tally: { p: 6, when: function (c, V) { return V.tn && V.tg >= 5; },
      T: ['{tn}, 시즌 {tg}골', '{tg}번째 골'], P: [
      ['{tn:이/가} {opp}전에서 골을 넣었다. 이번 시즌 {tg}번째 골이다. 경기는 {sc:으로/로} 끝났다. 본지는 오늘 이 선수의 숫자를 따로 적어 둔다.', '시즌 {tg}골. {opp}전 골로 {tn:이/가} 닿은 숫자다. 한 경기의 골은 그날로 끝나지만 시즌의 골은 쌓인다.'],
      ['득점 숫자는 한 골씩 늘어나지만 뜻은 계단처럼 바뀐다. 처음 몇 골은 기대이고, 그다음 몇 골은 확인이고, 그 뒤부터는 의존이다. 편집부는 {tg}골이라는 숫자가 이 팀에서 어느 계단인지 묻고 싶다.', '꾸준히 넣는 선수가 있는 팀은 계획을 세우기 쉽다. 한 경기에 한 골쯤은 나온다고 믿고 나머지를 짤 수 있기 때문이다. 그 믿음이 깊어질수록 그 선수가 빠진 날의 계획은 얇아진다.'],
      ['오늘 팀의 슈팅은 {sh}개, 유효 슈팅은 {sot}개였다. 그 가운데 {gf}개가 골이 됐고 {tn}의 이름이 거기 있다. 팀이 만든 기회 가운데 얼마가 이 선수 앞으로 가는지는 계속 지켜볼 숫자다.', '{club:은/는} 오늘 {sh}번 슈팅해 {gf}골을 넣었다. 득점자 가운데 한 명이 {tn:이다/다}. 이 선수의 시즌 {tg}골은 이런 경기들이 쌓인 결과다.'],
      ['숫자만으로 선수를 재는 것은 조심해야 한다. 쉬운 골도 한 골이고 어려운 골도 한 골이다. 동료가 다 만들어 준 골과 혼자 만든 골이 같은 칸에 적힌다.', '득점이 몰리는 것을 걱정하는 목소리도 있다. 상대는 가장 많이 넣는 선수부터 막는다. 그 선수가 묶인 날 누가 넣는지에 따라 팀의 높이가 정해진다.'],
      ['본지는 {tn}의 다음 골이 언제 나오는지와 함께, 그 사이에 다른 선수들의 골이 몇 개 나오는지도 세겠다.', '{tg}골은 지나가는 숫자다. 시즌이 끝났을 때 이 선수의 이름 옆에 적힐 숫자가 이 팀의 순위와 멀지 않을 것이다.']] },
    rank: { p: 5, when: function (c, V) { return V.pos && V.oppPos && Math.abs(V.pos - V.oppPos) >= 5; },
      T: ['{pos}위와 {oppPos}위', '순위표가 말한 것, 경기가 말한 것'], P: [
      ['경기 뒤 순위표에서 {club:은/는} {pos}위, {opp:은/는} {oppPos}위다. 두 팀 사이에는 꽤 많은 칸이 있다. 그 칸들이 오늘 {sc:이라는/라는} 점수로 나타났는지 따져 본다.', '{pos}위와 {oppPos}위가 만났다. 결과는 {sc}. 순위표의 거리와 경기장의 거리가 같았는지 본지는 궁금했다.'],
      ['순위는 지금까지의 평균이고 경기는 오늘 하루다. 평균이 높은 팀이 하루를 망치는 일은 흔하다. 그래서 편집부는 순위 차이가 큰 경기일수록 결과보다 내용을 먼저 본다. 내용까지 순위대로였다면 그 순위는 믿어도 된다.', '순위표는 누가 더 많이 이겼는지를 말할 뿐 누가 누구를 이기는지는 말하지 않는다. 아래 팀이 위 팀을 잡는 날이 없다면 리그는 볼 이유가 없다. 다만 그런 날이 왜 생겼는지는 적어 둬야 한다.'],
      ['오늘 슈팅은 {club} {sh}개, {opp} {osh}개였다. 유효 슈팅은 {sot}개와 {osot}개. 순위가 높은 쪽의 숫자가 더 컸다면 예상대로 흘러간 경기이고, 반대였다면 순위표가 오늘만큼은 틀렸던 것이다.', '슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot}. 이 숫자를 {pos}위와 {oppPos}위라는 자리 옆에 놓아 보면 오늘 경기가 순위를 따라갔는지 거슬렀는지 알 수 있다.'],
      ['순위표는 시즌 중에는 늘 덜 익은 숫자라는 점도 적어 둔다. 치른 상대가 다르고 일정의 무게가 다르다. 지금의 칸 수를 실력의 차이로 곧장 읽어서는 안 된다.', '한 경기로 순위표를 뒤집어 읽는 것도 지나치다. 오늘 결과가 어느 쪽이었든 두 팀의 자리는 지금까지의 모든 경기가 정한 것이다.'],
      ['본지는 순위표를 매주 싣지만 그대로 믿지는 않는다. 다음 호에서 두 팀의 칸이 좁혀졌는지 벌어졌는지 다시 확인하겠다.', '자리는 숫자이고 경기는 사람이 한다. 오늘 {club:이/가} 보여 준 것이 {pos}위라는 자리에 맞는 것이었는지는 독자가 판단할 일이다.']] },
    low: { p: 3, when: function (c, V) { return V.star && V.worst && V.sr - V.wr >= 1.5; },
      T: ['평점표의 위와 아래', '{sr:과/와} {wr} 사이'], P: [
      ['오늘 {club} 평점표의 맨 위는 {sr}, 맨 아래는 {wr:이다/다}. 같은 팀에서 같은 90분을 뛰고 받은 숫자다. {opp}전 {sc} 뒤에 이만한 간격이 있었다.', '{opp}전 평점표에서 가장 높은 숫자와 가장 낮은 숫자를 골랐다. {sr:과/와} {wr}. 한 팀 안의 차이로는 작지 않다.'],
      ['평점의 간격은 팀이 얼마나 한 덩어리로 움직였는지를 보여 준다. 잘 풀린 날에는 모두가 비슷하게 좋고, 안 풀린 날에는 모두가 비슷하게 나쁘다. 위아래가 크게 벌어진 날은 팀의 일부만 경기에 들어와 있었다는 뜻이다.', '편집부는 최고 평점보다 최고와 최저의 차이를 더 눈여겨본다. 한 사람이 빛난 경기인지 한 사람이 가려진 경기인지가 거기서 갈린다. 둘은 겉으로 비슷해 보여도 처방이 다르다.'],
      ['경기 기록은 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이다/다}. 팀 전체의 숫자가 나쁘지 않은데 평점 간격이 컸다면 특정 자리에서 문제가 있었던 것이고, 팀 숫자까지 나빴다면 몇몇이 버텨 준 경기다.', '오늘 팀은 {sh}번 슈팅하고 {osh}번 슈팅을 내줬다. 이 숫자와 평점의 위아래를 겹쳐 보면 간격이 어디에서 생겼는지 짐작할 수 있다.'],
      ['낮은 평점이 곧 못한 경기라는 뜻은 아니다. 어려운 일을 맡은 선수일수록 실수가 눈에 띈다. 본지가 이 글에서 이름을 적지 않는 이유다.', '평점은 사람이 매기는 숫자가 아니어도 한계가 있다. 공을 많이 만진 선수에게 후하고 공 없이 뛴 선수에게 박하다. 맨 아랫줄의 선수가 팀에 필요 없는 선수인 경우는 드물다.'],
      ['본지는 다음 호에서 이 간격이 좁혀졌는지 보겠다. 좋은 팀의 평점표는 위가 높기보다 아래가 높다.', '위아래가 가까운 평점표가 강한 팀의 평점표다. 오늘의 간격은 이 팀이 아직 가야 할 길의 길이다.']] }
  };
  // main-column angle → 편집부 subjects that would say the same thing on the same page
  var ED_CLASH = { finish: ['aim'], ball: ['passing'], gk: ['saves'], wall: ['backline', 'tight', 'nil'], oneman: ['brace', 'tally'], leak: ['feast', 'heavy'], runw: ['unbeaten'], tableTop: ['rank'], tableLow: ['rank'], tableMid: ['rank'], table: ['rank'], mood: [] };
  var ED_ART = { comeback: 'clock', late: 'clock', blown: 'clock', halves: 'clock', brace: 'net', spread: 'net', feast: 'net', tally: 'net', aim: 'note', passing: 'note', corners: 'note', backline: 'note', low: 'note', plain: 'note', rank: 'note', awayw: 'road', venue: 'road', rematch: 'road', saves: 'glove', tight: 'glove', nil: 'glove', heavy: 'stand', crowd: 'stand', unbeaten: 'stand' };
  // col-more-v1 (jacob 12-23 '칼럼이나 신문내용들도 … 다양성을 늘리게'): eleven more subjects for the 편집부 칼럼, each tied to something the save itself holds
  //   (injury list, transfer record, cup round, matches left, attendance average, monthly award, board expectation, season record, debut, derby).
  var EDS2 = {
    injury: { p: 7, when: function (c, V) { return V.inj && V.ia >= 5; },
      T: ['{inj}가 없는 경기', '빠진 자리의 크기'], P: [
      ['{inj:은/는} 오늘 명단에 없었다. 부상 기록에는 {iw}, {idur:이라고/라고} 적혀 있다. 이번 시즌 {ia}경기를 뛴 선수다. {opp}전 {sc:은/는} 그 자리가 빈 채로 치른 경기다.', '{opp}전 {sc}. 이 경기에는 {inj:이/가} 없었다. {iw}, 예상 결장 기간은 {idur:이다/다}. 본지는 오늘 뛴 선수가 아니라 뛰지 못한 선수 이야기를 먼저 한다.'],
      ['주전 한 명이 빠지면 한 자리만 바뀌는 것이 아니다. 그 선수 옆에서 뛰던 선수의 일이 달라지고, 벤치에서 꺼낼 수 있는 카드가 한 장 줄어든다. 편집부는 부상의 진짜 값이 빠진 선수의 실력보다 팀이 다시 짜야 하는 것들의 양에 있다고 본다.', '부상은 대신 뛰는 선수에게는 시험이고 팀에는 점검이다. 한 사람이 빠져도 하던 것을 그대로 할 수 있는 팀이 있고, 한 사람이 빠지면 다른 팀이 되는 팀이 있다. 오늘은 그 점검의 첫날이었다.'],
      ['기록을 보자. 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이다/다}. 이 숫자가 {inj:이/가} 뛰던 경기들과 얼마나 다른지는 몇 경기 더 쌓여야 알 수 있다. 오늘 숫자는 그 비교의 첫 줄이다.', '오늘 {club:은/는} {sh}번 슈팅했고 {osh}번 슈팅을 내줬다. {ia}경기를 뛴 선수가 빠진 날의 숫자다. 평소와 견줘 어느 쪽이 달라졌는지 보면 그 선수가 팀에서 하던 일이 드러난다.'],
      ['한 선수의 공백을 과장해서는 안 된다는 말도 맞다. 경기는 열한 명이 하고, 결과에는 상대의 사정도 들어 있다. 오늘 결과를 통째로 빈자리 탓으로 돌리는 것은 공정하지 않다.', '부상은 어느 팀에나 온다. 시즌은 길고 누구든 한 번은 빠진다. 문제는 빠진다는 사실이 아니라 그때를 준비해 두었느냐다.'],
      ['{idur}. 그동안 이 팀이 치를 경기들이 선수단의 두께를 말해 줄 것이다. 본지는 그 경기들을 세어 두겠다.', '{inj:이/가} 돌아올 때 팀이 지금과 같은 자리에 있다면 이 팀은 한 사람에게 기대는 팀이 아니다. 그것을 확인할 시간이 {idur} 남았다.']] },
    signing: { p: 7, when: function (c, V) { return V.nn && V.nr; },
      T: ['새 얼굴 {nn}', '{nfrom}에서 온 선수'], P: [
      ['{nn:은/는} {nago}일 전 {nfrom}에서 왔다. 오늘 {opp}전에서 받은 평점은 {nr:이다/다}. 경기는 {sc:으로/로} 끝났다. 새로 온 선수의 초반 경기는 기사보다 칼럼이 다뤄야 할 소재다.', '{opp}전 {sc}. 이 경기 평점표에는 {nfrom}에서 온 지 {nago}일 된 {nn}의 이름이 있다. 평점 {nr}. 본지는 오늘 이 선수의 자리에서 경기를 읽는다.'],
      ['이적생에게 필요한 것은 실력보다 시간이다. 동료가 어디로 뛰는지, 감독이 어느 순간에 무엇을 바라는지는 훈련장에서 며칠 만에 익혀지지 않는다. 편집부는 새 선수의 첫 몇 경기를 성적이 아니라 적응의 속도로 읽는다.', '새로 온 선수는 두 가지 시선을 받는다. 얼마나 잘하는가, 그리고 얼마나 빨리 섞이는가. 앞의 것은 이미 영입할 때 따진 것이다. 지금 봐야 할 것은 뒤의 것이다.'],
      ['팀 기록은 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이다/다}. 이 숫자 속에서 {nn}의 평점 {nr:이/가} 나왔다. 팀 평균과 견줘 높았는지 낮았는지가 오늘 이 선수가 흐름 안에 있었는지를 말해 준다.', '오늘 {club}의 슈팅은 {sh}개, 상대는 {osh}개였다. 새 선수가 들어간 팀의 숫자다. 한 경기로 영입의 효과를 말할 수는 없지만 출발점으로 적어 둔다.'],
      ['한 경기의 평점으로 영입을 평가하는 것은 이르다. 좋은 첫인상이 한 달을 못 가는 일도, 조용한 출발이 시즌 끝에 다른 평가로 바뀌는 일도 흔하다.', '이적은 선수 한 명의 일이 아니라는 점도 적어 둔다. 한 명이 들어오면 누군가는 자리를 내준다. 새 선수의 평점 옆에는 밀려난 선수의 사정이 있다.'],
      ['본지는 {nn}의 평점을 당분간 따로 모아 두겠다. 다섯 경기쯤 쌓이면 이 영입에 대해 첫 번째 문장을 쓸 수 있을 것이다.', '{nago}일은 짧다. 본지가 이 선수에 대해 판단을 적는 것은 그 숫자가 세 자리가 된 뒤다.']] },
    cup: { p: 8, when: function (c, V) { return V.cupn; },
      T: ['{cupn}의 밤', '컵 대회는 다른 경기다'], P: [
      ['오늘은 리그가 아니라 {cupn} 경기였다. {opp}전 {sc}. 승점은 걸려 있지 않았다. 걸려 있던 것은 다음 라운드였다.', '{cupn}에서 {club:이/가} {opp:을/를} 만났다. 결과는 {sc}. 리그 순위표에는 한 줄도 더해지지 않는 경기다. 그래서 따로 적어 둘 필요가 있다.'],
      ['컵 대회는 리그와 셈법이 다르다. 리그에서는 못한 날에도 승점 1을 건질 수 있지만 컵에서는 그런 날이 곧 끝이다. 반대로 잘한 날의 보상도 승점이 아니라 한 경기를 더 치를 권리뿐이다. 편집부는 그 단순함이 팀의 맨얼굴을 드러낸다고 본다.', '한 번 지면 끝나는 경기에서는 평소의 버릇이 그대로 나온다. 조심하는 팀은 더 조심하고 서두르는 팀은 더 서두른다. 컵 대회가 리그 서른 몇 경기보다 팀을 더 잘 보여 줄 때가 있다.'],
      ['기록은 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이다/다}. 리그 경기의 숫자와 견줘 볼 만하다. 컵 경기에서 숫자가 달라지는 팀은 명단이 달라졌거나 마음가짐이 달라진 것이다.', '오늘 {club:은/는} {sh}번 슈팅했고 상대는 {osh}번이었다. 승점이 없는 경기에서도 이 숫자는 정직하다. 다음 라운드로 가는 길이 넓었는지 좁았는지를 말해 준다.'],
      ['컵 대회를 덤으로 여기는 시선도 있다. 리그가 먼저라는 말은 틀리지 않다. 다만 덤으로 치른 경기에서 진 기억은 리그 경기까지 따라온다.', '일정의 부담은 분명히 있다. 컵에서 오래 남을수록 리그에 쓸 다리가 줄어든다. 그 계산은 감독의 몫이고, 오늘 명단이 그 답이다.'],
      ['{cupn}의 다음 장이 있든 없든 본지는 오늘 경기를 리그 경기와 같은 크기로 적는다. 트로피는 이런 밤들을 지나야 닿는다.', '리그는 긴 글이고 컵은 짧은 글이다. 짧은 글에서는 한 문장만 틀려도 끝난다. 오늘 {club}의 문장은 기록에 적힌 대로다.']] },
    runin: { p: 6, when: function (c, V) { return V.rem != null && V.rem >= 1 && V.rem <= 5 && V.pos; },
      T: ['남은 {rem}경기', '{rem}경기가 남았다'], P: [
      ['리그는 이제 {rem}경기가 남았다. {club}의 자리는 {pos}위, 승점은 {pts:이다/다}. 오늘 {opp}전 {sc:은/는} 그 남은 숫자를 하나 줄인 경기다.', '{opp}전 {sc}. 이 결과로 {club:은/는} {pos}위, 승점 {pts:이/가} 됐다. 남은 리그 경기는 {rem}개다. 시즌의 끝이 보이는 자리에서 쓴다.'],
      ['시즌 막판의 한 경기는 초반의 한 경기와 승점은 같아도 무게가 다르다. 만회할 경기가 줄어들기 때문이다. 초반에는 실수를 고칠 시간이 있지만 지금은 실수가 그대로 최종 순위가 된다.', '남은 경기가 한 손으로 꼽히면 팀은 두 부류로 갈린다. 지킬 것이 있는 팀과 쫓을 것이 있는 팀이다. 편집부는 어느 쪽이든 이 시기에 드러나는 것이 그 팀의 한 해라고 본다.'],
      ['오늘의 기록은 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이다/다}. 시즌 끝자락의 숫자는 체력과 집중력을 함께 보여 준다. 초반의 숫자와 견줘 줄었다면 다리가 무거워진 것이다.', '{club:은/는} 오늘 {sh}번 슈팅했고 {osh}번 슈팅을 내줬다. {rem}경기를 남긴 팀의 숫자다. 지금 이 숫자가 좋다면 남은 경기의 걱정은 덜어도 된다.'],
      ['남은 경기 수만 세다 보면 오늘 경기를 놓친다는 지적도 있다. 계산기를 두드리는 것은 팬과 신문의 일이고, 선수들이 할 일은 다음 한 경기다.', '순위표는 다른 팀의 결과에도 달려 있다. {club:이/가} 할 수 있는 것은 자기 경기뿐이다. 나머지는 지켜볼 수밖에 없다.'],
      ['본지는 남은 {rem}경기를 한 경기씩 세어 가며 싣겠다. 마지막 호에서 오늘의 승점이 어떤 값이었는지 다시 계산한다.', '{rem}경기. 길지 않다. 시즌이 끝나면 이 팀이 막판에 강했는지 약했는지가 한 줄로 적힐 것이다.']] },
    early: { p: 5, when: function (c, V) { return V.played >= 1 && V.played <= 3 && V.pos; },
      T: ['아직 {played}경기', '초반 순위표를 읽는 법'], P: [
      ['리그는 이제 {played}경기를 치렀다. {club:은/는} {pos}위, 승점 {pts:이다/다}. 오늘 {opp}전 {sc}까지 포함한 숫자다. 본지는 이 시기의 순위표를 조심해서 싣는다.', '{opp}전 {sc}. 이 경기로 {club}의 리그는 {played}경기가 됐다. 순위는 {pos}위. 아직은 숫자보다 물음이 많은 때다.'],
      ['초반 순위표는 실력보다 일정을 보여 준다. 어려운 상대를 먼저 만난 팀은 아래에, 쉬운 상대를 먼저 만난 팀은 위에 있다. 편집부는 열 경기쯤 지나기 전의 순위를 날씨 정도로 여긴다. 참고는 하되 믿지는 않는다.', '시즌 초반에 볼 것은 승점보다 모양이다. 감독이 하려는 것이 경기장에서 보이는가. 그것이 보이면 승점은 따라오고, 보이지 않으면 지금의 승점도 오래 가지 않는다.'],
      ['오늘 기록은 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이다/다}. 표본이 {played}경기뿐이라 이 숫자도 가볍게 읽어야 한다. 그래도 순위보다는 숫자가 먼저 자리를 잡는다.', '{club:은/는} 오늘 {sh}번 슈팅하고 {osh}번 슈팅을 내줬다. 시즌 {played}번째 리그 경기의 기록이다. 이런 줄이 몇 개 더 쌓여야 이 팀의 평소가 무엇인지 말할 수 있다.'],
      ['초반 승점도 승점이라는 말은 옳다. 5월의 3점과 지금의 3점은 순위표에서 똑같이 센다. 가볍게 읽자는 것이지 가볍게 치르자는 것이 아니다.', '첫인상은 생각보다 오래 간다는 점도 적어 둔다. 초반에 이긴 팀은 여유를 얻고 진 팀은 조급해진다. 순위표는 믿지 않더라도 분위기는 진짜다.'],
      ['본지는 열 번째 경기가 끝난 날 이 글을 다시 꺼내 보겠다. 그때의 순위가 지금과 얼마나 다른지가 이 글의 답이다.', '{played}경기로는 아무것도 정해지지 않는다. 다만 방향은 이미 잡히기 시작했다. 그 방향이 어느 쪽인지는 다음 몇 호에서 싣는다.']] },
    turnout: { p: 5, when: function (c, V) { return c.home && V.att && V.avg && Math.abs(V.attN - V.avgN) / V.avgN >= 0.06; },
      T: ['평균 {avg}명, 오늘 {att}명', '관중 수가 달라진 날'], P: [
      ['이번 시즌 {club}의 홈 평균 관중은 {avg}명이다. 오늘 {opp}전에는 {att}명이 왔다. 평균과 {adiff}명 차이가 난다. 경기는 {sc:으로/로} 끝났다.', '{att}명. 오늘 관중 수다. 시즌 평균 {avg}명과는 {adiff}명이 다르다. {opp}전 {sc:을/를} 본지는 이 차이에서부터 읽어 본다.'],
      ['관중 수는 경기 전에 정해진다. 사람들은 결과를 모르고 온다. 그래서 이 숫자는 오늘 경기가 아니라 지난 몇 주에 대한 평가다. 편집부는 관중 수의 오르내림을 팀에 대한 가장 솔직한 여론 조사로 읽는다.', '평균에서 벗어난 관중 수에는 이유가 있다. 상대의 이름일 수도, 요일일 수도, 팀의 최근 성적일 수도 있다. 어느 쪽이든 구단이 눈여겨봐야 할 숫자다.'],
      ['경기 내용은 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이었다/였다}. 오늘 온 {att}명이 본 것이 이 숫자다. 이 숫자가 다음 홈 경기의 관중 수를 정한다.', '오늘 {club:은/는} {sh}번 슈팅했다. 상대는 {osh}번이었다. 평소와 다른 수의 관중 앞에서 치른 경기의 기록이다.'],
      ['한 경기의 관중 수로 무언가를 단정하기는 어렵다. 날씨 하나로도 몇 천 명이 달라진다. 추세는 서너 경기를 이어 봐야 보인다.', '관중이 많다고 이기는 것도 아니고 적다고 지는 것도 아니다. 다만 선수들은 관중석의 빈자리와 찬 자리를 안다.'],
      ['본지는 다음 홈 경기의 관중 수를 오늘 숫자 옆에 나란히 싣겠다. 평균으로 돌아가는지, 새 평균이 생기는지 볼 일이다.', '{avg}명이라는 평균은 이런 날들이 모여 만들어진다. 오늘의 {att}명이 그 평균을 어느 쪽으로 움직였는지는 계산하면 나온다.']] },
    award: { p: 6, when: function (c, V) { return V.awn && V.awr; },
      T: ['{awt} {awn}', '상을 받은 다음 경기'], P: [
      ['{awn:은/는} 얼마 전 {awt:으로/로} 뽑혔다. 오늘 {opp}전에서 받은 평점은 {awr:이다/다}. 경기는 {sc}. 상을 받은 선수의 다음 경기는 늘 조금 다른 눈으로 보게 된다.', '{opp}전 {sc}. 이 경기에는 {awt} {awn:이/가} 뛰었다. 평점 {awr}. 본지는 상패가 선수에게 무엇을 더하고 무엇을 얹는지 생각해 본다.'],
      ['상은 지난 일에 대한 것이다. 받는 순간부터 선수는 그 상에 걸맞은지를 매 경기 증명해야 한다. 상대도 달라진다. 이름이 알려진 선수는 더 가까이 붙어서 막는다. 편집부는 수상 직후의 한 달이 선수에게 가장 어려운 시기라고 본다.', '좋은 한 달을 보낸 선수에게 상이 가는 것은 당연하다. 어려운 것은 그다음 한 달이다. 기대가 올라간 만큼 같은 활약이 평범해 보이기 때문이다.'],
      ['오늘 팀의 기록은 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이다/다}. 그 안에서 {awn:이/가} {awr:을/를} 받았다. 팀이 좋았던 날의 평점인지 팀을 끌고 간 평점인지는 이 숫자와 함께 봐야 한다.', '슈팅 {sh}개, 상대 슈팅 {osh}개. 팀의 숫자가 이랬던 경기에서 수상자의 평점은 {awr:이었다/였다}. 한 경기일 뿐이지만 상을 받은 뒤의 첫 숫자들 가운데 하나다.'],
      ['상이 선수를 바꾸지는 않는다는 말도 옳다. 잘하던 선수는 상이 없어도 잘한다. 한두 경기의 숫자로 수상의 영향을 말하는 것은 지나치다.', '월간 상은 한 달의 일이다. 그 한 달이 유난히 좋았을 수도 있다. 시즌 전체로 보면 평범한 달이 더 많은 것이 보통이다.'],
      ['본지는 {awn}의 다음 달 평점을 지난달과 나란히 놓아 보겠다. 상을 받을 만한 선수였는지는 그때 다시 확인된다.', '상패는 진열장에 들어가고 선수는 다시 경기장에 나온다. {awn}에게 지금 필요한 것은 그 상을 잊는 일이다.']] },
    objective: { p: 4, when: function (c, V) { return V.obj && V.pos && V.played >= 6; },
      T: ['{pos}위와 ‘{obj}’', '기대와 순위 사이'], P: [
      ['시즌 전 {club}에 붙은 꼬리표는 한 줄이었다. ‘{obj}’. 지금 순위는 {pos}위다. 오늘 {opp}전 {sc}까지 {played}경기를 치른 결과다. 본지는 그 꼬리표와 이 숫자를 나란히 놓아 본다.', '{played}경기를 치른 {club:은/는} {pos}위에 있다. 시즌 전 평가는 이랬다. ‘{obj}’. {opp}전 {sc:이/가} 더해진 오늘, 예상과 현실의 거리를 재어 본다.'],
      ['시즌 전 예상은 지난해 성적과 선수단의 이름값으로 만들어진다. 그 뒤에 일어난 일은 들어 있지 않다. 그래서 예상과 순위가 벌어질수록 그 팀에 대해 새로 배울 것이 많다는 뜻이다. 편집부는 예상이 틀린 팀을 가장 눈여겨본다.', '꼬리표는 팀을 설명하는 가장 쉬운 방법이고 가장 게으른 방법이다. 한번 붙으면 잘해도 "예상 밖", 못해도 "예상대로"로 정리된다. 순위표를 직접 읽어야 하는 까닭이다.'],
      ['오늘 경기의 기록은 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이다/다}. 지금의 순위가 내용에서 나온 것인지 운에서 나온 것인지는 이런 숫자가 쌓여야 가려진다.', '{club:은/는} 오늘 {sh}번 슈팅했고 상대는 {osh}번이었다. {pos}위라는 자리가 이 팀에 맞는 자리인지 묻는다면 답은 이런 경기 기록 속에 있다.'],
      ['시즌은 아직 남았다. 지금의 순위가 끝까지 간다는 보장은 없다. 예상이 결국 맞았다는 말이 시즌 끝에 나올 수도 있다.', '예상 자체가 잘못된 잣대라는 반론도 있다. 구단 안에서 세운 목표와 밖에서 붙인 꼬리표는 다르다. 팀이 따라야 하는 것은 앞의 것이다.'],
      ['본지는 시즌이 끝나는 날 시즌 전 평가 ‘{obj}’ 한 줄과 최종 순위를 다시 나란히 싣겠다. 그 사이의 거리가 이 팀의 한 해다.', '꼬리표를 떼는 방법은 하나다. 순위표에서 그 말이 어색해질 때까지 승점을 쌓는 것이다.']] },
    seasonbest: { p: 9, when: function (c, V) { return V.best && c.res === 'W' && c.gf - c.ga >= 2; },
      T: ['이번 시즌 가장 큰 승리', '{sc}, 시즌 최다 점수 차'], P: [
      ['{opp}전 {sc}. 이번 시즌 {club:이/가} 거둔 승리 가운데 점수 차가 가장 크다. 기록실의 ‘최다 점수 차 승리’ 칸이 오늘 날짜로 바뀌었다.', '{club:이/가} {opp:을/를} {sc:으로/로} 이겼다. 이번 시즌 어떤 승리보다 큰 점수 차다. 본지는 기록이 새로 쓰인 날을 따로 적어 둔다.'],
      ['가장 큰 승리는 가장 좋은 경기와 같지 않다. 상대가 일찍 무너지면 점수는 저절로 벌어진다. 그래서 편집부는 이런 날 점수보다 첫 골이 나오기 전의 시간을 본다. 팽팽하던 때 팀이 무엇을 했는지가 진짜 실력이다.', '큰 점수 차로 이긴 경기는 두 가지를 준다. 득실 차와 자신감이다. 앞의 것은 순위표에 남고 뒤의 것은 다음 경기에 남는다. 둘 다 지나치면 독이 된다는 점도 같다.'],
      ['기록은 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이다/다}. 점수 차만큼 숫자도 벌어졌다면 내용까지 압도한 경기다. 숫자는 비슷한데 점수만 벌어졌다면 마무리가 유난히 좋았던 날이다.', '{club:은/는} 오늘 {sh}번 슈팅해 {gf}골을 넣었다. 상대의 슈팅은 {osh}개였다. 시즌 최다 점수 차라는 기록이 이 숫자에서 나왔다.'],
      ['한 경기의 큰 승리가 팀을 바꾸지는 않는다. 다음 경기는 0-0에서 다시 시작한다. 큰 승리 뒤에 맥없이 지는 팀이 드물지 않다.', '상대의 사정도 봐야 한다. 빠진 선수가 많았거나 일정이 빡빡했다면 오늘 점수는 절반쯤 덜어 읽어야 한다.'],
      ['기록은 깨지라고 있다. 본지는 이 칸의 날짜가 이번 시즌 안에 한 번 더 바뀌는지 지켜보겠다.', '오늘의 점수는 기록실에 남는다. 다음 경기에서 필요한 것은 이 점수가 아니라 이 점수를 만든 방식이다.']] },
    debut: { p: 8, when: function (c, V) { return V.dbn && V.dbr; },
      T: ['{dbn}의 첫 경기', '처음 이름이 적힌 날'], P: [
      ['{dbn:이/가} 오늘 {club} 유니폼을 입고 첫 경기를 뛰었다. 평점은 {dbr}. 경기는 {opp}전 {sc:이었다/였다}. 누구에게나 한 번뿐인 날이다.', '{opp}전 {sc}. 이 경기 평점표에는 처음 보는 이름이 있다. {dbn}, 평점 {dbr}. {club}에서의 첫 경기다.'],
      ['첫 경기에서 선수가 보여 줄 수 있는 것은 많지 않다. 긴장하지 않는 것, 쉬운 일을 틀리지 않는 것 정도다. 편집부는 데뷔전의 평점보다 그 선수가 공을 받으려 했는지 피하려 했는지를 본다. 숫자에 안 잡히는 부분이다.', '데뷔는 선수의 일이면서 감독의 선택이다. 이 경기에 이 선수를 넣어도 된다고 판단한 것이다. 그 판단이 옳았는지는 오늘 하루로 가려지지 않는다.'],
      ['팀 기록은 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이다/다}. 이 숫자가 {dbn}의 첫 경기 배경이다. 쉬운 경기에서의 데뷔와 어려운 경기에서의 데뷔는 같은 평점이라도 뜻이 다르다.', '오늘 {club:은/는} {sh}번 슈팅했고 {osh}번 슈팅을 내줬다. 처음 뛰는 선수가 들어간 팀의 숫자로 적어 둔다.'],
      ['첫 경기를 크게 다루는 것이 선수에게 짐이 된다는 말도 있다. 그래서 본지는 평가를 적지 않는다. 날짜와 상대와 평점만 적는다.', '데뷔전을 잘 치르고 사라진 선수도, 못 치르고 팀의 기둥이 된 선수도 많다. 오늘 숫자는 시작점일 뿐이다.'],
      ['언젠가 이 선수의 기록을 정리할 날이 오면 첫 줄은 오늘이다. {opp}전, 평점 {dbr}. 본지는 그 첫 줄을 여기 적어 둔다.', '두 번째 경기가 첫 번째 경기보다 어렵다. 본지는 {dbn}의 다음 출전을 기다린다.']] },
    derby: { p: 9, when: function (c, V) { return V.derby; },
      T: ['더비는 순위표 밖에 있다', '{opp}전이라는 이름'], P: [
      ['{opp}전은 다른 경기와 같은 90분이지만 같은 경기는 아니다. 오늘 결과는 {sc}. 승점은 여느 경기와 똑같이 계산된다. 달라지는 것은 그 승점에 붙는 기억이다.', '라이벌 {opp:과/와} 만났다. {sc}. 본지는 더비를 순위표로만 적는 것이 반쪽짜리 기록이라고 생각한다.'],
      ['더비에서는 평소의 계산이 잘 맞지 않는다. 순위가 낮은 팀이 이기는 일이 잦고, 잘하던 선수가 굳는 일도 잦다. 경기장의 소리가 다르고 태클의 세기가 다르다. 편집부는 더비를 실력의 경기라기보다 침착함의 경기로 본다.', '라이벌전의 승리는 승점 3으로 적히지만 팬들의 장부에는 다르게 적힌다. 한 시즌이 어지러워도 이 경기만 이기면 용서받는 해가 있다. 반대도 마찬가지다.'],
      ['기록은 슈팅 {sh} 대 {osh}, 유효 슈팅 {sot} 대 {osot:이다/다}. 더비의 숫자는 평소보다 거칠다. 슈팅은 많아지고 정확도는 떨어진다. 오늘이 그랬는지는 이 숫자가 말해 준다.', '{club:은/는} 오늘 {sh}번 슈팅했다. 상대는 {osh}번이었다. 감정이 앞서는 경기에서 어느 쪽이 더 차분하게 기회를 골랐는지 유효 슈팅 {sot} 대 {osot:이/가} 보여 준다.'],
      ['더비에 지나친 뜻을 싣는다는 지적은 늘 있다. 한 경기는 한 경기다. 이 경기에 쏟은 힘 때문에 다음 경기를 놓친다면 얻은 것보다 잃은 것이 많다.', '라이벌전의 결과가 시즌을 말해 주지는 않는다. 오늘 이긴 팀이 순위표 아래에서 시즌을 마치는 일도 흔하다.'],
      ['다음 {opp}전까지 오늘의 {sc:은/는} 양쪽 팬들의 입에 오르내릴 것이다. 본지는 그날 이 점수를 다시 꺼내 싣겠다.', '더비는 끝나도 끝나지 않는다. 오늘 점수는 다음 맞대결이 열리는 날까지 유효하다.']] }
  };
  Object.keys(EDS2).forEach(function (k) { EDS[k] = EDS2[k]; });
  ED_ART.injury = 'stand'; ED_ART.signing = 'road'; ED_ART.cup = 'cupart'; ED_ART.runin = 'clock'; ED_ART.early = 'note'; ED_ART.turnout = 'stand'; ED_ART.award = 'cupart'; ED_ART.objective = 'note'; ED_ART.seasonbest = 'net'; ED_ART.debut = 'road'; ED_ART.derby = 'stand';
  function edV2(c, V) { var x = c.x || {};
    if (x.inj) { V.inj = x.inj.n; V.iw = x.inj.what; V.idur = x.inj.dur; V.ia = x.inj.apps; }
    if (x.sign) { V.nn = x.sign.n; V.nfrom = x.sign.from; V.nago = x.sign.days; V.nr = n1(x.sign.r); }
    if (x.cup) { V.cupn = x.cup.name; if (x.cup.stage) V.stage = ' ' + x.cup.stage; }
    if (x.rem != null) V.rem = x.rem;
    if (x.avg && c.att) { V.avgN = +x.avg; V.avg = Number(x.avg).toLocaleString('en-US'); V.adiff = Math.abs(Math.round(+c.att - +x.avg)).toLocaleString('en-US'); }
    if (x.award) { V.awn = x.award.n; V.awt = x.award.t; V.awr = n1(x.award.r); }
    if (x.obj) V.obj = x.obj; if (x.best) V.best = 1; if (x.deb) { V.dbn = x.deb.n; V.dbr = n1(x.deb.r); } if (x.derby) V.derby = 1;
    return V; }
  function edV(c) {
    var V = base(c), st = c.st || {}, g = (c.goals || []).filter(function (e) { return e.m != null; }).slice().sort(function (a, b) { return a.m - b.m; }), known = goalsKnown(c);
    V.tot = c.gf + c.ga; if (c.att) V.attN = +c.att;
    if (known && g.length) {
      var us = g.filter(function (e) { return e.us; }), op = g.filter(function (e) { return !e.us; });
      if (op.length) V.om = op[0].m;
      if (us.length) {
        if (g[0].us) { if (!us[0].og && us[0].n) { V.fm = us[0].m; V.fn = us[0].n; } }
        else { var a = 0, b = 0, eq = null; g.forEach(function (e) { if (e.us) a++; else b++; if (!eq && e.us && a === b) eq = e; }); if (eq && !eq.og && eq.n) { V.fm = eq.m; V.fn = eq.n; } }
        V.h1 = us.filter(function (e) { return e.m <= 45; }).length; V.h2 = us.length - V.h1;
      }
      var dg = decisive(c); if (dg && dg.us && !dg.og && dg.n && c.res === 'W') { V.lm = dg.m; V.ln = dg.n; }
    }
    var mine = (c.goals || []).filter(function (e) { return e.us && !e.og && e.n; });
    if (mine.length === c.gf - (c.goals || []).filter(function (e) { return e.us && e.og; }).length && mine.length) {
      var cnt = {}; mine.forEach(function (e) { cnt[e.n] = (cnt[e.n] || 0) + 1; }); var ks = Object.keys(cnt); V.ns = ks.length;
      var top = ks.sort(function (x, y) { return cnt[y] - cnt[x]; })[0]; if (cnt[top] >= 2) { V.bn = top; V.bc = cnt[top]; }
    }
    if (st.sh > 0 && st.osh > 0 && st.sot != null && st.osot != null) { V.acc = Math.round(st.sot * 100 / st.sh); V.oacc = Math.round(st.osot * 100 / st.osh); var ogA = (c.goals || []).filter(function (e) { return !e.us && e.og; }).length, svR = c.gk && c.gk.sv != null ? c.gk.sv : null;   // gk-saves-v1 (PC 12-23 faa9c578: column 5 saves, match centre 6; one of the three goals was an own goal, which is not a shot on target)
      if (svR != null) { if (svR <= st.osot) V.sv = svR; } else if (st.osot >= c.ga - ogA) V.sv = st.osot - Math.max(0, c.ga - ogA); }
    var r = recentOf(c), prev = r.filter(function (x, i) { return i > 0 && x.opp === c.opp; })[0];
    if (prev) { var dm = /(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(prev.date || '')); if (dm) { V.pmd = (+dm[2]) + '월 ' + (+dm[3]) + '일'; V.pgf = prev.gf; V.pga = prev.ga; V.psc = prev.gf + '-' + prev.ga; } }
    var same = r.filter(function (x, i) { return i === 0 || !!x.home === !!c.home; }).slice(0, 5); if (same.length >= 3) { V.hn = same.length; V.hw = same.filter(function (x) { return x.res === 'W'; }).length; }
    var rows = (c.rows || []).filter(function (x) { return x.r && (x.m == null || x.m >= 45); }), isD = function (x) { var p = String(x.pos || '').toUpperCase(); return /^(D|WB|CB|LB|RB|수비)/.test(p) && !/^DM/.test(p); }, isG = function (x) { return /^(GK|G$|골키퍼)/.test(String(x.pos || '').toUpperCase()); };
    var D = rows.filter(isD), O = rows.filter(function (x) { return !isD(x) && !isG(x); }), avg = function (a) { return a.reduce(function (s, x) { return s + x.r; }, 0) / a.length; };
    if (D.length >= 3 && O.length >= 4) { V.davg = n2(avg(D)); V.aavg = n2(avg(O)); }
    if ((c.unb || 0) >= 4) V.unbN = c.unb;
    var sc = (c.scorers || []).filter(function (x) { return x.season >= 5; }).sort(function (a, b) { return b.season - a.season; })[0]; if (sc) { V.tn = sc.n; V.tg = sc.season; }
    var top3 = (c.rows || []).filter(function (x) { return x.r; }).slice().sort(function (a, b) { return b.r - a.r; }).slice(0, 3); if (top3.length === 3) V.top3 = top3.map(function (x) { return x.n + ' ' + n1(x.r); }).join(', ');
    if (known && g.length) V.tl = g.map(function (e) { return e.m + '분 ' + (e.us ? (e.og ? '상대 자책골' : e.n || c.club) : (e.og ? '자책골' : c.opp + ' 득점')); }).join(', ');
    return edV2(c, V);
  }
  // the record paragraph every 편집부 칼럼 carries second: what happened, in order, with names (so the argument stands on a scene, not on a sum)
  var ED_SCENE = [
    [['먼저 기록부터 옮긴다. 득점 순서는 {tl:이다/다}.', '본지 기록지에 남은 득점 순서는 이렇다. {tl}.', '골이 나온 차례를 적어 둔다. {tl}.'], ['{club:이/가} {ha}에서 {opp:을/를} 상대한 경기였고 최종 점수는 {sc:이다/다}.', '{ha} 경기였고 전광판에는 {sc:이/가} 남았다.', '장소는 {where}, 결과는 {sc:이다/다}.']],
    [['본지 평점 상위 세 명은 {top3:이다/다}.', '평점표 위쪽에는 {top3:이/가} 차례로 적혔다.', '가장 높은 평점을 받은 세 선수는 {top3:이다/다}.'], ['점유율은 {poss}% 대 {oposs}%였다.', '공을 가진 시간은 {club} {poss}%, {opp} {oposs}%로 집계됐다.', '점유율 {poss}% 대 {oposs}%, 패스 성공률 {pass}% 대 {opass}%도 함께 적는다.']],
    [['관중은 {att}명으로 집계됐다.', '이날 경기장을 찾은 사람은 {att}명이다.', ''], ['아래 글은 이 기록 위에서 쓴다.', '여기까지가 사실이고, 아래부터가 본지의 의견이다.', '기록은 여기까지다. 이제 그 가운데 하나를 골라 이야기한다.']]
  ];
  function house(c, M, opt) {
    M = mem(M); opt = opt || {}; var id = 'h|' + c.id; again(M, id, c); if (M.done[id]) return M.done[id];
    var V = edV(c), hs = (M.hs = M.hs || []), hu = (M.hu = M.hu || {}), hn = (M.hq = (M.hq || 0) + 1);
    var main = (M.hist || []).filter(function (h) { return h.id === c.id; })[0], clash = main ? (ED_CLASH[main.a] || []) : [];
    var last = {}; hs.forEach(function (h, i) { last[h.k] = i; });
    var cand = Object.keys(EDS).filter(function (k) { var E = EDS[k]; try { return !!E.when(c, V) && E.P.every(function (alts) { return alts.some(function (t) { return has(t, V); }); }); } catch (e) { return false; } });
    if (opt.points) cand.push('points');
    if (!cand.length) return null;
    var prio = function (k) { return k === 'points' ? 2 : EDS[k].p; };
    var fresh = cand.filter(function (k) { return clash.indexOf(k) < 0 && (last[k] == null || hs.length - last[k] > 10); });
    var key;
    if (fresh.length) key = fresh.sort(function (a, b) { return (prio(b) + (last[b] == null ? 0.5 : 0) + (hash(c.id + b) % 10) / 20) - (prio(a) + (last[a] == null ? 0.5 : 0) + (hash(c.id + a) % 10) / 20); })[0];
    else { var pool = cand.filter(function (k) { return clash.indexOf(k) < 0; }); if (!pool.length) pool = cand; key = pool.sort(function (a, b) { return (last[a] == null ? -1 : last[a]) - (last[b] == null ? -1 : last[b]); })[0]; }   // every fitting subject ran in the last ten issues: the one printed longest ago, in its other wording
    hs.push({ k: key, id: c.id }); while (hs.length > 40) hs.shift();
    var out;
    if (key === 'points') out = { key: key, art: 'stand', points: 1 };
    else {
      var E = EDS[key], paras = E.P.map(function (alts, i) { var best = -1, bu = Infinity; alts.forEach(function (t, j) { if (!has(t, V)) return; var u = hu[key + '.' + i + '.' + j] || 0; if (u < bu) { bu = u; best = j; } }); hu[key + '.' + i + '.' + best] = hn; return fill(alts[best], V); });
      var tb = -1, tu = Infinity; E.T.forEach(function (t, j) { if (!has(t, V)) return; var u = hu[key + '.t.' + j] || 0; if (u < tu) { tu = u; tb = j; } }); hu[key + '.t.' + tb] = hn;
      var sc = []; ED_SCENE.forEach(function (grp, gi) { grp.forEach(function (alts, si) { var t = alts[(hn + gi * 2 + si) % alts.length]; if (t && has(t, V)) sc.push(fill(t, V)); }); });
      if (sc.length >= 3) paras.splice(1, 0, sc.join(' '));
      out = { key: key, art: ED_ART[key] || 'stand', title: fill(E.T[tb < 0 ? 0 : tb], V), paras: paras };
    }
    M.done[id] = out; M.dk.push(id); prune(M); return out;
  }
  // ══ report: the FM Sports Daily match report (paper-real-v1, jacob 12-24 '신문들 다 너무 가짜같은데 리얼하게') ══
  // Written the way a news desk writes a match: result first, what it means, the line-up, the match in order (전반 23분 · 후반 18분),
  // the numbers once, the best man, the next fixture. Each fact is told once, and nothing is said that the record does not hold:
  // no made-up quotes, no 'must have felt'. c.r carries what a report needs beyond story()'s facts (mod-outlets repCtx).
  function minuteKo(e, cup) { var m = e.m; if (m == null) return ''; if (e.x) return m <= 45 ? '전반 추가시간' : m <= 90 ? '후반 추가시간' : '연장 추가시간'; return m <= 45 ? '전반 ' + m + '분' : m <= 90 ? '후반 ' + (m - 45) + '분' : cup && m > 98 ? m <= 105 ? '연장 전반 ' + (m - 90) + '분' : '연장 후반 ' + (m - 105) + '분' : '후반 추가시간'; }
  function namesKo(a) { return a.length < 2 ? a[0] || '' : a.slice(0, -1).map(function (n, i) { return i === a.length - 2 ? n + jo(n, '과', '와') : n + ','; }).join(' ') + ' ' + a[a.length - 1]; }
  function wdl(t) { return [t.won ? t.won + '승' : '', t.drawn ? t.drawn + '무' : '', t.lost ? t.lost + '패' : ''].filter(Boolean).join(' ') || '0승'; }
  function report(c, M) {
    M = mem(M); var id = 'n|' + c.id; again(M, id, c); if (M.done[id]) return M.done[id];
    M.n++; var pk = picker(M, c.id, 'n.'), R = c.r || {}, V = base(c), W = c.res, P0 = [], cup = !!R.cup, gk = goalsKnown(c);
    var goals = (R.ev || c.goals || []).filter(function (e) { return e.m != null; }).slice().sort(function (a, b) { return a.m - b.m || (a.x || 0) - (b.x || 0); }), T = function (e) { return minuteKo(e, cup); };
    V.full = R.full || c.club; V.date = R.date || c.md; V.place = c.home ? '안방에서' : '원정에서'; V.stage = R.stage || ''; V.sc = c.gf + '-' + c.ga;
    V.cmp = (c.comp || '리그') + (R.stage ? ' ' + R.stage : ''); V.ng = ['', '한', '두', '세', '네', '다섯', '여섯'][Math.abs(c.gf - c.ga)] || Math.abs(c.gf - c.ga);
    V.lg = R.league ? 1 : ''; V.aw = c.home ? '' : 1; V.hm = c.home ? 1 : '';
    var add = function (a) { a = [].concat(a).filter(Boolean).join(' ').replace(/ +/g, ' ').trim(); if (a) P0.push(a); };
    // ── 1. result ──
    var run = c.winRun || 0, unb = c.unb || 0, h1;
    if (W === 'W') { V.wl = c.wless > 0 ? c.wless : ''; V.r3 = run >= 3 ? run : '';
      h1 = V.wl ? ['{full:이/가} {wl}경기 만에 승리를 맛봤다.', '{full:이/가} {wl}경기 만에 이겼다.', '{full}의 기다림이 {wl}경기 만에 끝났다.']
        : V.r3 ? ['{full:이/가} {r3}연승을 달렸다.', '{full:이/가} {opp:을/를} 꺾고 {r3}연승에 성공했다.', '{full}의 연승이 {r3}경기로 늘었다.', '{full:이/가} {opp}까지 넘고 {r3}연승을 기록했다.']
        : ['{full:이/가} {place} {opp:을/를} 꺾었다.', '{full:이/가} {opp} 원정에서 웃었다.{?aw}', '{full:이/가} 홈에서 {opp:을/를} 잡았다.{?hm}', '{full:이/가} {opp} 원정에서 승점 3을 챙겼다.{?aw}{?lg}', '{full:이/가} 안방에서 승점 3을 더했다.{?hm}{?lg}', '{full:이/가} {opp:을/를} 제압했다.', '{full:이/가} 원정길에서 승리를 안고 돌아왔다.{?aw}']; }
    else if (W === 'L') { V.l3 = R.loseRun >= 2 ? R.loseRun : ''; V.ub = R.unbEnded >= 3 ? R.unbEnded : '';
      h1 = V.l3 ? ['{full:이/가} {l3}연패에 빠졌다.', '{full:이/가} {opp}에 막혀 {l3}연패를 기록했다.', '{full}의 연패가 {l3}경기로 늘었다.']
        : V.ub ? ['{full}의 무패 행진이 {ub}경기에서 멈췄다.', '{full:이/가} {opp}에 덜미를 잡히며 {ub}경기 무패를 마감했다.']
        : ['{full:이/가} {place} {opp}에 졌다.', '{full:이/가} {opp} 원정에서 빈손으로 돌아섰다.{?aw}', '{full:이/가} 안방에서 {opp}에 패했다.{?hm}', '{full:이/가} {opp}의 벽을 넘지 못했다.', '{full:이/가} {opp}에 덜미를 잡혔다.', '{full:이/가} 홈 팬들 앞에서 고개를 숙였다.{?hm}']; }
    else { V.u4 = unb >= 4 ? unb : ''; h1 = V.u4 ? ['{full:이/가} {opp:과/와} 비기며 무패 기록을 {u4}경기로 늘렸다.', '{full:이/가} {u4}경기 연속 무패를 이어 갔다.'] : ['{full:이/가} {place} {opp:과/와} 승점을 나눠 가졌다.{?lg}', '{full:과/와} {opp:이/가} 승부를 가리지 못했다.', '{full:이/가} {opp} 원정에서 무승부를 거뒀다.{?aw}', '{full:이/가} 안방에서 {opp:과/와} 비겼다.{?hm}', '{full:이/가} {opp:을/를} 상대로 무승부에 그쳤다.{?hm}']; }
    var h0 = pk('l1', h1, V), named = h0.indexOf(c.opp) >= 0;   // lead-v2: the opponent and the club are named once, in the first sentence
    var h2 = named ? pk.two('l2a', ['{date} 열린 {cmp} {ha} 경기에서', '{cmp} {ha} 경기를', '{date} {ha}에서 치른 {cmp} 경기에서'], W === 'W' ? ['{sc:으로/로} 이겼다.', '{sc} 승리를 거뒀다.', '{sc} 승리로 마쳤다.'] : W === 'L' ? ['{sc:으로/로} 패했다.', '{sc} 패배를 당했다.', '{sc} 패배로 마쳤다.'] : ['{sc:으로/로} 비겼다.', '{sc} 무승부를 기록했다.', '{sc} 무승부로 마쳤다.'], V)
      : pk.two('l2b', ['{date} {ha}에서 {opp:을/를} 만나', '{date} {cmp} {opp}전에서', '{opp:과/와} 치른 {cmp} {ha} 경기에서'], W === 'W' ? ['{sc:으로/로} 이겼다.', '{sc} 승리를 거뒀다.'] : W === 'L' ? ['{sc:으로/로} 패했다.', '{sc} 패배를 당했다.'] : ['{sc:으로/로} 비겼다.', '{sc} 무승부를 기록했다.'], V);
    h2 = /경기를 .*마쳤다/.test(h2) ? h2 : h2.replace('경기를 ', '경기에서 ').replace(/로 마쳤다\.$/, W === 'W' ? '를 거뒀다.' : W === 'L' ? '를 당했다.' : '를 기록했다.');
    if (W === 'D' && /비겼|비기/.test(h0) && /비겼다\.$/.test(h2)) h2 = h2.replace(/ \S+로 비겼다\.$/, ' ' + V.sc + ' 무승부를 기록했다.'); else if (W === 'D' && /무승부/.test(h0) && /무승부/.test(h2)) h2 = h2.replace(/무승부(를 기록했다|로 마쳤다)\.$/, '로 비겼다.').replace(/ 로 비겼다/, '로 비겼다').replace('경기를 ', '경기에서 ');   // one word for a draw, not twice
    var dec = gk ? decisive({ goals: goals, gf: c.gf, ga: c.ga }) : null, last = goals[goals.length - 1], h3 = '', by = {}, ours = goals.filter(function (e) { return e.us && !e.og; });
    ours.forEach(function (e) { by[e.n] = (by[e.n] || 0) + 1; }); var mult = Object.keys(by).filter(function (n) { return by[n] >= 2; }).sort(function (a, b) { return by[b] - by[a]; })[0];
    if (W === 'W' && mult) h3 = pk('l3m', ['{n:이/가} {k}골을 몰아넣으며 승리를 이끌었다.', '{n:은/는} 혼자 {k}골을 책임졌다.', '{k}골을 넣은 {n:이/가} 승리의 주역이었다.', '{n}의 {k}골이 승부를 갈랐다.'], { n: mult, k: by[mult] });
    else if (dec) { V.dt = T(dec); V.dn = dec.og ? '' : dec.n; V.one = c.gf + c.ga === 1 ? 1 : '';
      h3 = W === 'W' ? pk('l3w', ['{dt} {dn:이/가} 넣은 골이 그대로 결승골이 됐다.{?one}', '{dt} 터진 {dn}의 결승골이 승부를 갈랐다.', '결승골의 주인공은 {dn:이었다/였다}.', '{dn:이/가} {dt} 결승골을 넣었다.', '승부는 {dt} {dn}의 발끝에서 갈렸다.{?ft}', '{dn}의 {dt} 득점이 결승골로 남았다.', '{dt} 나온 상대 자책골이 결승골이 됐다.{?og}'], Object.assign({ og: dec.og ? 1 : '' }, V))
        : pk('l3l', ['{dt} 내준 골이 결승골이 됐다.', '{dt} 실점을 끝내 만회하지 못했다.{?one}', '{dt} 허용한 골이 승부를 갈랐다.', '균형은 {dt}에 무너졌다.'], V); }
    else if (W === 'D' && !goals.length && gk) h3 = pk('l3z', ['90분 동안 어느 쪽도 골문을 열지 못했다.', '두 팀 모두 득점 없이 경기를 마쳤다.', '골은 끝내 나오지 않았다.', '양 팀 모두 마지막 한 방이 없었다.']);
    else if (W === 'D' && gk && last) { V.lt = T(last); V.ln = last.og ? '' : last.n; h3 = last.us ? pk('l3e', ['{lt} {ln}의 동점골로 패배를 면했다.', '{lt} {ln:이/가} 동점골을 넣어 승점 1을 지켰다.{?lg}', '끌려가던 경기를 {lt} {ln:이/가} 원점으로 돌렸다.'], V) : pk('l3f', ['앞서가던 경기는 {lt} 동점골을 내주며 원점으로 돌아갔다.', '{lt} 동점골을 허용해 리드를 지키지 못했다.', '{lt} 실점으로 승리를 놓쳤다.'], V); }
    add([h0, h2, h3]);
    // ── 2. what it means ──
    var t = R.row, mean = [];
    if (t && R.league) { var X = Object.assign({ wdl: wdl(t), up: R.gapTop > 0 ? R.gapTop : '', top: R.gapTop === 0 || t.pos === 1 ? 1 : '', lead: t.pos === 1 && R.second ? R.second.team : '', lg2: t.pos === 1 && R.second && t.points > R.second.points ? t.points - R.second.points : '' }, V, { pos: t.pos, pts: t.points, pl: t.played });
      mean.push(pk.two('tb', ['이날 결과로 {club:은/는}', '{pl}경기를 치른 {club:은/는}', '이로써 {club:은/는}', '{club:은/는} 이 경기까지'], ['{wdl}, 승점 {pts:으로/로} 리그 {pos}위에 자리했다.', '승점 {pts}({wdl})을 쌓아 {pos}위에 올라 있다.', '승점 {pts:으로/로} {pos}위를 기록했다.', '{wdl}(승점 {pts})로 순위표 {pos}번째 자리에 섰다.'], X));
      mean.push(X.top ? pk('tb2', ['2위 {lead:과/와}의 차이는 승점 {lg2}점이다.', '선두 자리도 지켰다.', '2위 {lead:을/를} 승점 {lg2}점 차로 앞선다.'], X) : pk('tb3', ['선두 {leader:과/와}의 차이는 승점 {up}점이다.', '1위 {leader:과/와}는 {up}점 차다.', '{leader:이/가} 승점 {up}점 앞선 선두를 달린다.', '선두 {leader:을/를} {up}점 차로 쫓고 있다.'], X)); }
    else if (R.cupRow) mean.push(pk('cp', ['이번 시즌 {comp} 성적은 {wdl:이/가} 됐다.', '{club:은/는} 이 대회 {pl}경기에서 {wdl:을/를} 기록 중이다.', '{comp}에서만 {wdl:을/를} 쌓았다.'], Object.assign({}, V, { wdl: wdl(R.cupRow), pl: R.cupRow.played })));
    if (R.prev) { var pv = Object.assign({ pd: R.prev.date, po: R.prev.opp, ps: R.prev.gf + '-' + R.prev.ga }, V);
      if (W === 'W' && R.prev.res === 'L') mean.push(pk('pvl', ['{pd} {po}전 {ps} 패배의 충격에서도 벗어났다.', '앞선 {po}전({ps})에서 진 뒤 곧바로 반등했다.', '{pd} {po}전 패배({ps})를 한 경기 만에 씻었다.'], pv));
      else if (W === 'L' && R.prev.res === 'W') mean.push(pk('pvw', ['{pd} {po}전 승리({ps})의 기세를 잇지 못했다.', '{po:을/를} {ps:으로/로} 꺾은 뒤 한 경기 만에 주춤했다.'], pv));
      else if (W !== 'L' && unb >= 5) mean.push(pk('pvu', ['공식전 무패는 {unb}경기로 늘었다.', '최근 {unb}경기에서 한 번도 지지 않았다.'], V)); }
    add(mean);
    // ── 3. line-up ──
    var L = R.xi; if (L && L.gk && L.st.length) { var N = { shape: R.shape || '', st: namesKo(L.st), all: L.am.length ? namesKo(L.am.concat(L.st)) : '', am: L.am.length ? namesKo(L.am) : '', cm: L.cm.length ? namesKo(L.cm) : '', df: namesKo(L.df), gkn: L.gk, club: c.club, two: L.st.length > 1 ? 1 : '', solo: L.st.length < 2 ? 1 : '' };
      add([pk('xa', ['{club:은/는} {shape} 포메이션으로 나섰다.', '{club:은/는} {shape:을/를} 꺼내 들었다.', '{club}의 선택은 {shape:이었다/였다}.', '{club:은/는} 이날도 {shape:으로/로} 나섰다.{?same}'], N),
        pk('xb', ['최전방에는 {st:이/가} 섰고, 2선은 {am:이/가} 맡았다.', '{st:이/가} 최전방을 맡고 {am:이/가} 뒤를 받쳤다.', '공격은 {all:이/가} 이끌었다.', '{st:이/가} 원톱으로 나섰고 {am:이/가} 지원했다.{?solo}'], N) || pk('xb2', ['최전방에는 {st:이/가} 섰다.', '{st:이/가} 공격을 이끌었다.', '{st:이/가} 전방에 자리했다.'], N),
        pk.two('xc', ['중원에는 {cm:이/가} 섰고', '{cm:이/가} 중원을 지켰고', '중원은 {cm}의 몫이었고'], ['수비는 {df:이/가} 구성했다.', '포백은 {df:이/가} 이뤘다.{?b4}', '{df:이/가} 수비를 맡았다.'], Object.assign({ b4: L.df.length === 4 ? 1 : '' }, N)),
        pk('xd', ['골문은 {gkn:이/가} 지켰다.', '골키퍼 장갑은 {gkn:이/가} 꼈다.', '골키퍼로는 {gkn:이/가} 나섰다.'], N)]); }
    // ── 4. the match ──
    var ai = R.aiParas; if (ai && ai.length) ai.forEach(add);
    else if (gk) {
      var A = [], B = [], a = 0, b = 0, fh = goals.filter(function (e) { return e.m <= 45; }), sh = goals.filter(function (e) { return e.m > 45; });
      var say = function (e) { var pa = a, pb = b; if (e.us) a++; else b++; var U = { t: T(e), n: e.n, as: e.as || '', no: e.as ? '' : 1, opp: c.opp, club: c.club, s: a + '-' + b, hd: e.df ? 1 : '' }, k;
        if (e.og) return e.us ? pk('g.ogu', ['{t} {opp} {n}의 자책골이 나와 점수는 {s:이/가} 됐다.', '{t} 상대 수비수의 발에 맞은 공이 골로 이어졌다({s}).', '{t} {n:이/가} 자기 골문에 공을 넣는 행운도 따랐다({s}).'], U) : pk('g.ogt', ['{t} {n}의 자책골로 실점했다({s}).', '{t} 자책골이 나오며 점수는 {s:이/가} 됐다.'], U);
        if (e.us) { k = !pa && !pb ? ['g.fg', ['선제골은 {t}에 나왔다. {as}의 패스를 {n:이/가} 골로 연결했다.', '{t} 균형이 깨졌다. {n:이/가} {as}의 도움을 받아 골망을 흔들었다.', '{t} {as:이/가} 내준 공을 {n:이/가} 마무리해 앞서갔다.', '{n:이/가} {t} {as}의 패스를 받아 선제골을 터뜨렸다.', '{t} {n:이/가} 선제골을 넣었다.{?no}', '먼저 앞서간 쪽은 {club:이었다/였다}. {t} {n:이/가} 골문을 열었다.{?no}', '균형을 깬 것은 {t} {n}의 골이었다.{?no}']]
            : pa < pb && a === b ? ['g.eq', ['{t} {n:이/가} {as}의 도움을 받아 동점을 만들었다({s}).', '{club:은/는} {t} {n}의 골로 균형을 맞췄다({s}).', '{t} {n:이/가} 승부를 원점으로 돌렸다({s}).', '{t} {as}의 패스를 받은 {n:이/가} 동점골을 넣었다({s}).']]
            : pa < pb ? ['g.cl', ['{t} {n:이/가} 한 골을 만회했다({s}).', '{t} {n}의 추격골이 나왔다({s}).', '{club:은/는} {t} {n}의 골로 {s}까지 따라붙었다.']]
            : pa === pb ? ['g.go', ['{t} {n:이/가} 다시 앞서가는 골을 넣었다({s}).', '{club:은/는} {t} {n}의 골로 리드를 잡았다({s}).', '{t} {as}의 도움을 받은 {n:이/가} 승부를 뒤집었다({s}).{?bk}']]
            : ['g.ex', ['{t} {n:이/가} {as}의 패스를 추가골로 연결했다({s}).', '{t} {n}의 골로 점수는 {s:이/가} 됐다.', '{t} {n:이/가} 한 골을 더 보탰다({s}).', '{n:이/가} {t} 격차를 벌렸다({s}).', '{t} {n:이/가} 달아나는 골을 터뜨렸다({s}).']]; if (e.behind) U.bk = 1; }
        else k = !pa && !pb ? ['g.of', ['{t} {opp} {n}에게 선제골을 내줬다.', '먼저 앞서간 쪽은 {opp:이었다/였다}. {t} {n:이/가} 골을 넣었다.', '{t} {n:이/가} {opp}에 리드를 안겼다.', '{opp:은/는} {t} {n}의 골로 먼저 달아났다.']]
            : pb < pa && a === b ? ['g.oe', ['{t} {n}에게 동점골을 허용했다({s}).', '{opp:은/는} {t} {n}의 골로 따라붙었다({s}).', '{t} {n:이/가} 균형을 맞췄다({s}).']]
            : pb < pa ? ['g.oc', ['{opp:은/는} {t} {n}의 골로 한 골을 만회했다({s}).', '{t} {n}에게 추격골을 내줬다({s}).']]
            : pa === pb ? ['g.og', ['{t} {n}에게 실점하며 리드를 내줬다({s}).', '{opp:이/가} {t} {n}의 골로 앞서갔다({s}).']]
            : ['g.ox', ['{t} {n}에게 추가골을 내줬다({s}).', '{opp:은/는} {t} {n}의 골로 더 달아났다({s}).', '{t} {n:이/가} 점수 차를 벌렸다({s}).']];
        return pk(k[0], k[1], U); };
      var behind = 0; goals.forEach(function (e, i) { var s0 = scoreAfter(goals.slice(0, i), 999); if (s0[0] < s0[1]) behind = 1; if (behind && e.us) e.behind = 1; });
      fh.forEach(function (e) { A.push(say(e)); });
      var H = { a: a, b: b, club: c.club, opp: c.opp, s: a + '-' + b };
      A.push(!fh.length ? pk('h.0', ['전반은 득점 없이 끝났다.', '전반 45분 동안 골은 나오지 않았다.', '두 팀은 0-0으로 전반을 마쳤다.', '전반에는 어느 쪽도 골문을 열지 못했다.']) : a > b ? pk('h.w', ['{club:은/는} {s:으로/로} 앞선 채 전반을 마쳤다.', '전반은 {club}의 {s} 리드로 끝났다.', '{club:이/가} 리드를 잡고 후반을 맞았다.'], H) : a < b ? pk('h.l', ['{club:은/는} {s:으로/로} 뒤진 채 전반을 마쳤다.', '전반은 {s:으로/로} 끌려간 채 끝났다.', '{club:은/는} 뒤진 채 후반을 맞았다.'], H) : pk('h.d', ['두 팀은 {s:으로/로} 맞선 채 전반을 마쳤다.', '전반은 {s:으로/로} 끝났다.', '{s} 균형 속에 전반이 끝났다.'], H));
      // the second half, with the changes and any red card where they happened
      var Q = sh.map(function (e) { return { m: e.m, g: e }; }); (R.subs || []).forEach(function (s) { Q.push({ m: s.m, s: s }); }); (R.reds || []).forEach(function (s) { (s.m <= 45 ? A : Q).push(s.m <= 45 ? pk('rd', ['{t} {n:이/가} 퇴장당했다.', '{t} {who} {n:이/가} 레드카드를 받았다.'], { t: T(s), n: s.n, who: s.us ? c.club : c.opp }) : { m: s.m, r: s }); });
      Q.sort(function (x, y) { return x.m - y.m || (x.g ? -1 : 1); });
      var buf = [], flush = function () { if (!buf.length) return; var parts = buf.map(function (s) { return { t: T(s), i: namesKo(s.i), o: s.o.length ? namesKo(s.o) : '' }; }); buf = [];
        var lt = '', one = function (p, end) { var t = p.t === lt ? '' : lt.slice(0, 2) === p.t.slice(0, 2) ? p.t.slice(3) + ' ' : p.t + ' '; lt = p.t; return t + (p.o ? p.o + jo(p.o, '을', '를') + ' 빼고 ' : '') + p.i + jo(p.i, '을', '를') + end; };
        if (parts.length === 1) { B.push(pk('sb1', ['{club:은/는} {x} 투입했다.', '{club:은/는} {x} 넣어 변화를 줬다.', '벤치도 움직였다. {x} 투입했다.'], { club: c.club, x: one(parts[0], '') })); return; }
        var hd = pk('sb2', ['{club:은/는}', '벤치도 바빠졌다. {club:은/는}', '{club} 벤치는'], { club: c.club });
        if (parts.length === 2) { B.push(hd + ' ' + one(parts[0], ' 넣은 데 이어 ') + one(parts[1], ' 투입했다.')); return; }
        var ls = parts.slice(1).map(function (p) { return p.i + '(' + p.t + ')'; }).join(', ');
        B.push(hd + ' ' + parts[0].t + ' ' + parts[0].i + jo(parts[0].i, '을', '를') + pk('sb4', [' 시작으로 ', ' 먼저 넣고 ']) + ls + jo(parts[parts.length - 1].i, '을', '를') + ' 차례로 투입했다.'); };
      Q.forEach(function (q) { if (q.s) { buf.push(q.s); return; } flush(); if (q.g) B.push(say(q.g)); else B.push(pk('rd', ['{t} {n:이/가} 퇴장당했다.', '{t} {who} {n:이/가} 레드카드를 받았다.'], { t: T(q.r), n: q.r.n, who: q.r.us ? c.club : c.opp })); }); flush();
      var E0 = Object.assign({ nl: sh.length ? '' : 1, ls: sh.length ? 1 : '', cl: c.ga === 0 && W === 'W' ? 1 : '' }, V);
      B.push(W === 'W' ? pk('e.w', ['남은 시간 추가 득점은 없었고 경기는 {club}의 승리로 끝났다.', '{club:은/는} 남은 시간 실점 없이 버텨 승리를 지켰다.{?cl}', '점수는 더 움직이지 않았다.', '{club:은/는} 끝까지 리드를 지켰다.', '이후 골은 나오지 않았고 그대로 종료 휘슬이 울렸다.', '후반에는 골이 없었고 전반의 점수가 최종 결과가 됐다.{?nl}'], E0) : W === 'L' ? pk('e.l', ['{club:은/는} 끝내 따라붙지 못했다.', '남은 시간 만회골은 나오지 않았다.', '점수는 더 움직이지 않았고 경기는 {opp}의 승리로 끝났다.', '종료 휘슬이 울릴 때까지 점수는 바뀌지 않았다.'], E0) : pk('e.d', ['두 팀 모두 결승골을 만들지 못했다.', '이후 골은 없었고 경기는 무승부로 끝났다.', '어느 쪽도 승부를 결정짓지 못한 채 종료 휘슬이 울렸다.'], E0));
      if (!goals.length) add([pk('h.z', ['경기는 끝까지 팽팽했다.', '전반도 후반도 골 없이 흘렀다.', '전광판의 숫자는 90분 내내 0-0이었다.'])].concat(B)); else if (fh.length) { add(A); add(B); } else add(A.concat(B));
    } else if (goals.length) { add(goals.map(function (e) { var U = { t: T(e), n: e.n, opp: c.opp }; return e.us ? pk('k.u', ['{t} {n:이/가} 골을 넣었다.', '{t} {n}의 골이 나왔다.'], U) : pk('k.t', ['{t} {opp} {n}에게 골을 내줬다.', '{t} {n:이/가} {opp}의 골을 기록했다.'], U); })); }
    // ── 5. the numbers, once ──
    var st = c.st || {}, D = [], S2 = Object.assign({}, V);
    if (st.sh != null && st.osh != null) { var up = st.sh >= st.osh + 3, dn = st.osh >= st.sh + 3; S2.up = up ? 1 : ''; S2.dn = dn ? 1 : ''; S2.ev = !up && !dn ? 1 : ''; var both = st.sot != null && st.osot != null; S2.bt = both ? 1 : '';
      D.push(pk('s.sh', ['슈팅 수에서는 {club:이/가} {sh}-{osh:으로/로} 앞섰다.{?up}', '{club:은/는} 슈팅 {sh}개(유효 슈팅 {sot}개)로 {osh}개에 그친 상대를 몰아붙였다.{?up}{?bt}', '더 많이 두드린 쪽은 {club:이었다/였다}. 슈팅 {sh}개로 상대({osh}개)보다 많았다.{?up}', '기록에서는 {opp:이/가} 더 많이 두드렸다. 슈팅은 {osh}-{sh}, 유효 슈팅은 {osot}-{sot:이었다/였다}.{?dn}{?bt}', '슈팅 수는 {opp:이/가} {osh}-{sh:으로/로} 많았다.{?dn}', '{opp:은/는} 슈팅 {osh}개를 퍼부었다. {club:은/는} {sh}개였다.{?dn}', '슈팅 수는 {sh}-{osh:으로/로} 비슷했다.{?ev}', '두 팀의 슈팅은 {sh}개와 {osh}개로 큰 차이가 없었다.{?ev}', '슈팅은 {sh}-{osh}, 유효 슈팅은 {sot}-{osot:이었다/였다}.{?bt}{?ev}'], S2)); }
    if (st.xg != null && st.oxg != null) { var dx = st.xg - st.oxg; S2.xu = dx >= 0.3 ? 1 : ''; S2.xd = dx <= -0.3 ? 1 : ''; S2.xe = Math.abs(dx) < 0.3 ? 1 : ''; var turn = (dx >= 0.3 && st.osh >= st.sh + 3) || (dx <= -0.3 && st.sh >= st.osh + 3); S2.tn = turn ? 1 : ''; S2.nt = turn ? '' : 1;
      D.push(pk('s.xg', ['다만 기회의 질은 달랐다. 기대 득점(xG)은 {club:이/가} {xg:으로/로} 상대({oxg})보다 높았다.{?xu}{?tn}', '그러나 기대 득점(xG)에서는 {club:이/가} {xg}-{oxg:으로/로} 앞섰다.{?xu}{?tn}', '기대 득점(xG)도 {club:이/가} {xg}-{oxg:으로/로} 높았다.{?xu}{?nt}', '기대 득점(xG)은 {xg} 대 {oxg:으로/로} {club:이/가} 앞섰다.{?xu}{?nt}', '하지만 기대 득점(xG)은 {opp:이/가} {oxg}-{xg:으로/로} 높았다.{?xd}{?tn}', '기대 득점(xG)도 {opp:이/가} {oxg}-{xg:으로/로} 앞섰다.{?xd}{?nt}', '기대 득점(xG)은 {xg} 대 {oxg:으로/로} 엇비슷했다.{?xe}', '기대 득점(xG)에서도 {xg}-{oxg:으로/로} 큰 차이는 없었다.{?xe}'], S2)); }
    if (st.pos != null) { S2.ph = st.pos >= 54 ? 1 : ''; S2.pl = st.pos <= 46 ? 1 : ''; S2.pe = st.pos > 46 && st.pos < 54 ? 1 : '';
      D.push(pk('s.ps', ['공은 {club:이/가} 더 오래 쥐었다(점유율 {poss}%).{?ph}', '점유율은 {club:이/가} {poss}%로 높았다.{?ph}', '점유율은 {opp:이/가} {oposs}%로 높았다.{?pl}', '{club}의 점유율은 {poss}%에 그쳤다.{?pl}', '점유율은 {poss}%와 {oposs}%로 팽팽했다.{?pe}', '점유율은 {poss}% 대 {oposs}%였다.{?pe}'], S2)); }
    add(D);
    // ── 6. the men ──
    var Z = [], K = R.gk, S = c.star; if (S) { V.sg = R.starGoals || ''; V.sa = R.starAssists || ''; V.x = '';
      if (K && K.n === S.n && K.sv >= 2) Z.push(pk('m.gk', ['가장 빛난 선수는 골키퍼 {star:이었다/였다}. 유효 슈팅 {osot}개를 모두 막아 팀 내 최고인 평점 {sr:을/를} 받았다.{?cs}', '골키퍼 {star:은/는} 유효 슈팅 {osot}개를 모두 막아 냈다. 평점 {sr:은/는} 팀에서 가장 높았다.{?cs}', '승점을 지킨 것은 {star:이었다/였다}. 골문으로 온 슈팅 {osot}개를 전부 막고 평점 {sr:을/를} 받았다.{?cs}', '골키퍼 {star:은/는} 선방 {sv}개로 팀 내 최고 평점 {sr:을/를} 받았다.'], Object.assign({ sv: K.sv, cs: c.ga === 0 && st.osot >= 2 ? 1 : '' }, V)));
      else { Z.push(pk('m.st', ['{star:은/는} {sg}골을 넣고 팀 내 최고 평점 {sr:을/를} 받았다.', '팀 내 최고 평점은 {sg}골을 기록한 {star}({sr})의 몫이었다.', '도움 {sa}개를 기록한 {star:이/가} 평점 {sr:으로/로} 팀에서 가장 높았다.', '팀 내 최고 평점은 {star}({sr})에게 돌아갔다.', '{star:은/는} 평점 {sr:으로/로} 팀에서 가장 좋은 점수를 받았다.', '평점은 {star:이/가} {sr:으로/로} 가장 높았다.'], V));
        if (K && c.ga === 0 && st.osot >= 3) Z.push(pk('m.g2', ['골키퍼 {k:은/는} 유효 슈팅 {o}개를 모두 막아 무실점을 지켰다.', '{k:은/는} 골문으로 온 슈팅 {o}개를 전부 막았다.'], { k: K.n, o: st.osot }));
        else if (K && K.sv >= 4) Z.push(pk('m.g3', ['골키퍼 {k:은/는} 선방 {o}개를 기록했다.', '{k:은/는} 슈팅 {o}개를 막아 냈다.'], { k: K.n, o: K.sv })); } }
    var sc1 = (c.scorers || []).filter(function (x) { return x.season >= 3; })[0]; if (sc1) Z.push(pk('m.sg', ['{n}의 시즌 득점은 {k}골로 늘었다.', '{n:은/는} 올 시즌 {k}번째 골을 기록했다.', '{n:은/는} 시즌 {k}호 골을 신고했다.'], { n: sc1.n, k: sc1.season }));
    if (R.quote) Z.push(pk('qt', ['경기 뒤 기자회견에서 감독은 “{q}”라고 말했다.', '감독은 경기 뒤 “{q}”라고 했다.', '“{q}” 감독이 경기 뒤 기자회견에서 한 말이다.'], { q: R.quote.replace(/[“”"]/g, '').replace(/\.$/, '') }));
    if (c.att) Z.push(c.home ? pk('at', ['이날 홈구장에는 {att}명이 찾았다.', '관중은 {att}명이었다.', '{att}명이 관중석을 채웠다.'], V) : pk('at2', ['경기장에는 {att}명이 입장했다.', '공식 관중은 {att}명이었다.'], V));
    add(Z);
    // ── 7. next ──
    var nx = c.next, NN = []; if (nx && !R.nextPast) { var Y0 = Object.assign({ nd: R.nextDate || nx.md, nc: R.nextComp || '', no: nx.opp, np: R.nextRow ? R.nextRow.pos : '', npt: R.nextRow ? R.nextRow.points : '', n1: R.nextRow && R.nextRow.pos === 1 ? 1 : '', nx: R.nextRow && R.nextRow.pos > 1 ? 1 : '' }, V);
      NN.push(nx.home ? pk('n.h', ['{club:은/는} {nd} 안방에서 {no:을/를} 상대한다.', '다음 경기는 {nd} {no:과/와}의 홈 경기다.', '{club:은/는} {nd} {no:을/를} 홈으로 불러들인다.', '{club}의 다음 상대는 {no:이다/다}. {nd} 홈에서 만난다.'], Y0) : pk('n.a', ['{club:은/는} {nd} {no} 원정을 떠난다.', '다음 경기는 {nd} {no} 원정이다.', '{club}의 다음 일정은 {nd} {no} 원정 경기다.', '{club:은/는} {nd} {no:을/를} 찾아간다.'], Y0));
      NN.push(pk('n.p', ['{no:은/는} 승점 {npt:으로/로} 리그 선두에 올라 있다.{?n1}', '상대는 리그 1위(승점 {npt})다.{?n1}', '{no:은/는} 리그 {np}위(승점 {npt})에 올라 있다.{?nx}', '상대는 현재 {np}위(승점 {npt})다.{?nx}'], Y0));
      if (R.meet) NN.push(pk('n.m', ['앞선 맞대결은 {s} {w:이었다/였다}.', '두 팀은 앞서 {d} 만나 {s} {w:을/를} 기록했다.', '지난 맞대결({d})에서는 {club:이/가} {s} {w:을/를} 거뒀다.{?ok}'], { d: R.meet.date, s: R.meet.gf + '-' + R.meet.ga, w: R.meet.res === 'W' ? '승리' : R.meet.res === 'L' ? '패배' : '무승부', club: c.club, ok: R.meet.res === 'W' ? 1 : '' })); }
    add(NN);
    var out = M.done[id] = { p: P0, ai: !!(ai && ai.length) }; M.dk.push(id); prune(M); return out;
  }
  var api = { report: report, story: story, column: column, house: house, fill: fill, jo: jo, version: 'col-one-v1' };
  if (typeof window !== 'undefined') { window.YG = window.YG || {}; window.YG.mods = window.YG.mods || {}; window.YG.mods.olcol = api; }
  if (typeof module !== 'undefined') module.exports = api;
})();
