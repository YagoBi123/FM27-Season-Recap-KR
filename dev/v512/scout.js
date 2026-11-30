  // ══ v5.12: scouting desk — the game's shortlist ranked for our formation, keyword search, comparison, a recruitment
  // board and the chief scout's notes. Everything is worked out from what the game shows (visible attributes, season
  // numbers, contract, the scouted value); hidden values are never read. Role and keyword weights are Yagobi's own.
  var SC_DK2G = { GK: 'GK', CB: 'CB', RB: 'FB', LB: 'FB', CDM: 'DM', CM: 'CM', CAM: 'AM', RW: 'W', LW: 'W', ST: 'ST' };
  var SC_GKO = { GK: '골키퍼', CB: '센터백', FB: '풀백', DM: '수비형 미드', CM: '중앙 미드', AM: '공격형 미드', W: '윙어', ST: '스트라이커' };
  var SC_PURPOSE = [['now', '즉시 전력'], ['future', '미래 주전'], ['resale', '되팔기']];
  var SC_W = { now: { fit: 35, perf: 30, grow: 5, val: 20, safe: 10 }, future: { fit: 20, perf: 15, grow: 35, val: 20, safe: 10 }, resale: { fit: 15, perf: 20, grow: 30, val: 30, safe: 5 } };
  var SC_CKO = { fit: '역할 적합도', perf: '시즌 성적', grow: '성장 여지', val: '가성비', safe: '안정성' };
  var SC_FORMS = { '4-2-3-1': { GK: 1, RB: 1, CB: 2, LB: 1, CDM: 2, CAM: 1, RW: 1, LW: 1, ST: 1 }, '4-3-3': { GK: 1, RB: 1, CB: 2, LB: 1, CDM: 1, CM: 2, RW: 1, LW: 1, ST: 1 },
    '4-4-2': { GK: 1, RB: 1, CB: 2, LB: 1, CM: 2, RW: 1, LW: 1, ST: 2 }, '4-1-2-1-2': { GK: 1, RB: 1, CB: 2, LB: 1, CDM: 1, CM: 2, CAM: 1, ST: 2 },
    '3-5-2': { GK: 1, CB: 3, RB: 1, LB: 1, CDM: 1, CM: 2, ST: 2 }, '3-4-3': { GK: 1, CB: 3, RB: 1, LB: 1, CM: 2, RW: 1, LW: 1, ST: 1 }, '5-3-2': { GK: 1, CB: 3, RB: 1, LB: 1, CM: 3, ST: 2 } };
  var SC_STAGES = [['watch', '관찰 중', '👀'], ['scout', '스카우팅 중', '🔎'], ['talk', '협상 중', '🤝'], ['done', '영입 완료', '✅'], ['drop', '포기', '✖️']];
  var SC_CONDS = [['u19', '원석 (19세 이하)'], ['u21', '유망주 (21세 이하)'], ['prime', '전성기 (24~29세)'], ['veteran', '베테랑 (30세 이상)'], ['grow', '성장 여지 큼'], ['bargain', '가성비'], ['expiring', '계약 12개월 이하'], ['free', '사전 계약 가능 (6개월 이하)'], ['proven', '검증된 실전파']];
  var SC_ATTR_MORE = { TendencyToPunch: '펀칭 성향', Eccentricity: '기행', PenaltyTaking: '페널티킥' };
  function scAttrKo(n) { return ATTR_KO[n] || SC_ATTR_MORE[n] || n; }
  function scKey(d) { return careerKey(d, 'scout'); }
  function scStore(d) { var s = loadJson(scKey(d), {}) || {}; s.board = s.board || {}; s.snaps = s.snaps || {}; s.roles = s.roles || {}; return s; }
  function scSave(d, s) { saveJson(scKey(d), s); }
  function scId(p) { return p.id != null ? 'i' + p.id : 'n' + cleanName(p.name || ''); }
  // Position groups a player can play, from the game's position text ("D/WB (R), DM") and the group the mod worked out.
  function scGroups(pos, group) {
    var out = [], add = function (g) { if (g && out.indexOf(g) < 0) out.push(g); };
    add(group);
    String(pos || '').toUpperCase().split(',').forEach(function (seg) {
      var side = (seg.match(/\(([^)]*)\)/) || [])[1] || '', wide = /[RL]/.test(side), mid = /C/.test(side) || !side;
      seg.replace(/\(.*?\)/g, '').split('/').forEach(function (t) {
        t = t.trim();
        if (t === 'GK') add('GK'); else if (t === 'ST' || t === 'S' || t === 'CF') add('ST');
        else if (t === 'AM' || t === 'CAM') { if (mid) add('AM'); if (wide) add('W'); }
        else if (t === 'DM' || t === 'CDM') add('DM'); else if (t === 'WB' || t === 'RB' || t === 'LB' || t === 'RWB' || t === 'LWB') add('FB');
        else if (t === 'M' || t === 'CM') { if (mid) add('CM'); if (wide) add('W'); }
        else if (t === 'D') { if (mid && !wide || /C/.test(side)) add('CB'); if (wide) add('FB'); }
        else if (t === 'CB' || t === 'SW') add('CB'); else if (t === 'RW' || t === 'LW' || t === 'RM' || t === 'LM') add('W');
      });
    });
    return out;
  }
  function scMonths(d, iso) { var m = dkMonths(d, iso); return m == null || isNaN(m) ? null : Math.round(m); }
  // Shortlist and our own squad in one shape. Kept until the data changes.
  function scModel(d) {
    if (state.scM && state.scM.d === d) return state.scM;
    var mk = function (p, mine) {
      var groups = scGroups(mine ? null : p.pos, p.group || (mine ? SC_DK2G[p.keeper ? 'GK' : dkPos(p.pos)] : null)), mins = p.minutes || 0, a = p.attrs && Object.keys(p.attrs).length >= 8 ? p.attrs : null;
      if (mine && !groups.length) groups = ['CM'];
      return { key: scId(p), raw: p, mine: mine, name: cleanName(p.name || ''), age: p.age || null, groups: groups, attrs: a, minutes: mins, rating: p.rating > 0 ? p.rating : null,
        g90: mins >= 300 ? (p.goals || 0) * 90 / mins : null, a90: mins >= 300 ? (p.assists || 0) * 90 / mins : null, value: valueMid(p.valueMin, p.valueMax), wage: p.wage || null, months: scMonths(d, p.contract),
        club: mine ? d.club : p.club, clubId: mine ? null : p.clubId, pos: p.bestPos || p.pos };
    };
    var mine = (d.squad || []).filter(function (p) { return p.name; }).map(function (p) { return mk(p, true); }), mineKeys = {};
    mine.forEach(function (x) { mineKeys[x.key] = 1; });
    var list = (d.scouting || []).filter(function (p) { return p && p.name; }).map(function (p) { return mk(p, false); }).filter(function (x) { return !mineKeys[x.key]; });
    var vals = mine.map(function (x) { return x.value; }).filter(Boolean).sort(function (a, b) { return b - a; }), top = vals.slice(0, 3);
    var scale = top.length ? top.reduce(function (t, v) { return t + v; }, 0) / top.length : 0;
    if (!scale) { var cv = list.map(function (x) { return x.value; }).filter(Boolean).sort(function (a, b) { return a - b; }); scale = cv.length ? cv[Math.floor(cv.length * 0.75)] : 1; }
    var wages = mine.map(function (x) { return x.wage; }).filter(Boolean);
    state.scM = { d: d, list: list, mine: mine, all: list.concat(mine), scale: scale || 1, topWage: wages.length ? Math.max.apply(null, wages) : null, pct: {} };
    return state.scM;
  }
  function scRoleFit(pl, rk) {
    var r = SC_ROLES[rk]; if (!r || !pl.attrs) return null;
    var acc = 0, tw = 0, ex = 0;
    [[r[3], 2], [r[4], 1]].forEach(function (x) { x[0].forEach(function (a) { ex += x[1]; var v = pl.attrs[a]; if (v == null) return; acc += v * x[1]; tw += x[1]; }); });
    if (!tw) return null;
    return { fit: Math.max(0, Math.min(100, (acc / tw - 1) / 19 * 100)), cov: tw / ex };
  }
  function scRolesFor(group, phase) { return Object.keys(SC_ROLES).filter(function (k) { var r = SC_ROLES[k]; return r[1].indexOf(group) >= 0 && (!phase || r[2] === phase); }); }
  function scBestRole(pl, group) {
    var best = null;
    scRolesFor(group, 'ip').forEach(function (k) { var f = scRoleFit(pl, k); if (f && f.cov >= 0.4 && (!best || f.fit > best.fit)) best = { key: k, fit: f.fit, cov: f.cov }; });
    return best;
  }
  function scPctOf(M, group, field, v) {
    if (v == null) return null;
    var k = group + '|' + field, arr = M.pct[k];
    if (!arr) { arr = M.pct[k] = M.all.filter(function (x) { return x.groups.indexOf(group) >= 0 && x.minutes >= 450 && x[field] != null; }).map(function (x) { return x[field]; }).sort(function (a, b) { return a - b; }); }
    if (arr.length < 3) return null;
    var below = 0, same = 0; arr.forEach(function (x) { if (x < v) below++; else if (x === v) same++; });
    return (below + same / 2) / arr.length * 100;
  }
  function scPerf(M, pl, group) {
    if (!pl.minutes || pl.rating == null) return { perf: null, rel: 0 };
    var w = { ST: [.5, .35, .15], W: [.5, .25, .25], AM: [.5, .2, .3], CM: [.7, .1, .2], FB: [.8, 0, .2] }[group] || [1, 0, 0];
    var parts = [[scPctOf(M, group, 'rating', pl.rating), w[0]], [scPctOf(M, group, 'g90', pl.g90), w[1]], [scPctOf(M, group, 'a90', pl.a90), w[2]]], s = 0, t = 0;
    parts.forEach(function (x) { if (x[0] != null && x[1]) { s += x[0] * x[1]; t += x[1]; } });
    var base = t ? s / t : Math.max(0, Math.min(100, (pl.rating - 6.2) / 1.4 * 100)), rel = Math.min(1, pl.minutes / 1500);
    return { perf: 50 + (base - 50) * rel, rel: rel };
  }
  function scAgeGrow(age) { if (age == null) return 40; var t = [[18, 100], [20, 95], [21, 88], [22, 78], [23, 66], [24, 52], [25, 40], [26, 30], [27, 22], [28, 15], [29, 10], [30, 6]]; for (var i = 0; i < t.length; i++) if (age <= t[i][0]) return t[i][1]; return 3; }
  function scAttrAvg(pl) { if (!pl.attrs) return null; var ks = Object.keys(pl.attrs), s = 0; ks.forEach(function (k) { s += pl.attrs[k]; }); return ks.length ? s / ks.length : null; }
  function scEval(d, M, pl, group, roleKey, purpose) {
    var w = SC_W[purpose] || SC_W.now, role = roleKey && SC_ROLES[roleKey] ? { key: roleKey } : scBestRole(pl, group), f = role ? scRoleFit(pl, role.key) : null;
    var pf = scPerf(M, pl, group), fit = f && f.cov >= 0.4 ? f.fit : null, quality = fit != null ? fit : pf.perf != null ? pf.perf : 40;
    var grow = scAgeGrow(pl.age), snap = (state.scS || {}).snaps ? state.scS.snaps[pl.key] : null, avg = scAttrAvg(pl), trend = null;
    if (snap && snap.a && avg != null && snap.t !== d.gameDate) { trend = avg - snap.a; grow += Math.max(-15, Math.min(15, trend * 30)); }
    grow = Math.max(0, Math.min(100, grow));
    var val = 50; if (pl.value != null || pl.wage != null) { var c = (pl.value || 0) + (pl.wage || 0) * 52 * 3 * 0.5, pen = Math.log(1 + c / M.scale * 9) / Math.LN10; val = quality * (1.25 - 0.55 * pen); }
    if (pl.months != null) val += pl.months <= 6 ? 20 : pl.months <= 12 ? 12 : pl.months <= 18 ? 5 : 0;
    val = Math.max(0, Math.min(100, val));
    var risk = 20, why = [];
    if (pl.age >= 31) { risk += 15 + (pl.age - 31) * 5; why.push('나이 ' + pl.age + '세'); }
    if (pf.rel < 0.3) { risk += 15; why.push('출전 시간이 적어요'); }
    if (pl.raw.injured) { risk += 10; why.push('부상 중'); }
    var comps = { fit: fit != null ? fit : quality * 0.9, perf: pf.perf != null ? pf.perf : 40, grow: grow, val: val, safe: Math.max(0, 100 - risk) }, sum = 0, ws = 0;
    Object.keys(comps).forEach(function (k) { sum += comps[k] * w[k]; ws += w[k]; });
    var total = sum / ws - (f ? (f.cov >= 0.7 ? 0 : (0.7 - f.cov) * 20) : 8), flags = [];
    if (pf.perf != null && fit != null) { if (pf.perf - fit >= 18 && pf.rel >= 0.45) flags.push(['gem', '숨은 보석', '능력치보다 성적이 훨씬 좋아요.']); if (fit - pf.perf >= 25 && pf.rel >= 0.5) flags.push(['misfit', '성적 부진', '능력치에 비해 성적이 낮아요.']); }
    if (pl.months != null && pl.months <= 6) flags.push(['contract', '사전 계약', '계약이 ' + Math.max(0, pl.months) + '개월 남았어요.']); else if (pl.months != null && pl.months <= 12) flags.push(['contract', '계약 ' + pl.months + '개월', '싸게 데려올 기회예요.']);
    if (pl.age && pl.age <= 21 && grow >= 75) flags.push(['kid', '유망주', pl.age + '세, 성장 여지가 커요']);
    if (!pl.attrs) flags.push(['blind', '능력치 미확인', '스카우트를 더 보내면 정확해져요.']);
    total = Math.max(0, Math.min(100, total));
    return { total: Math.round(total * 10) / 10, comps: comps, flags: flags, role: role ? role.key : null, fit: fit, rel: pf.rel, risk: why, trend: trend, group: group };
  }
  // The slots of the formation in use (or the one picked here), each with our starters.
  function scSlots(d) {
    var S = state.scS || scStore(d), need = S.form && SC_FORMS[S.form] ? SC_FORMS[S.form] : dkNeeds(d), C = dkCheck(d), by = {};
    C.rows.forEach(function (r) { by[r.k] = r; });
    if (!Object.keys(need).length) need = SC_FORMS['4-2-3-1'];
    return DK_POS.filter(function (k) { return need[k]; }).map(function (k) { var r = by[k] || { st: [], bk: [], lv: 'bad', score: 0 }; return { k: k, n: need[k], group: SC_DK2G[k], st: r.st.slice(0, need[k]), lv: r.lv, score: r.score }; });
  }
  function scRank(d, slot, purpose) {
    var M = scModel(d), S = state.scS || scStore(d), rk = S.roles[slot.k] || null, mineBy = {};
    M.mine.forEach(function (x) { mineBy[x.name] = x; });
    var starters = slot.st.map(function (p) { return mineBy[cleanName(p.name || '')]; }).filter(Boolean);
    return M.list.filter(function (x) { return x.groups.indexOf(slot.group) >= 0; }).map(function (x) {
      var ev = scEval(d, M, x, slot.group, rk, purpose), up = null, vs = null;
      if (ev.role && ev.fit != null) starters.forEach(function (s) { var f = scRoleFit(s, ev.role); if (f && (up == null || ev.fit - f.fit > up)) { up = ev.fit - f.fit; vs = s; } });
      return { pl: x, ev: ev, up: up == null ? null : Math.round(up), vs: vs };
    }).sort(function (a, b) { return b.ev.total - a.ev.total; });
  }
  function scTrait(M, pl, t, group) {
    var tot = 0, ws = 0, all = 0, seen = 0;
    Object.keys(t[4]).forEach(function (a) { var w = t[4][a], aw = Math.abs(w), v = pl.attrs ? pl.attrs[a] : null; all += aw; if (v == null) return; tot += (w < 0 ? 21 - v : v) * aw; ws += aw; seen += aw; });
    var as = ws && seen >= all * 0.5 ? Math.max(0, Math.min(100, (tot / ws - 9) / 8 * 100)) : null, st = null, s = 0, w2 = 0;
    Object.keys(t[5] || {}).forEach(function (k) { var p = scPctOf(M, group, k, pl[k]); if (p != null) { s += p * t[5][k]; w2 += t[5][k]; } });
    if (w2) st = s / w2;
    if (as == null && st == null) return null;
    return Math.round(as == null ? st : st == null ? as : as * 0.7 + st * 0.3);
  }
  function scTraitsOf(M, pl, group, min) {
    return SC_TRAITS.filter(function (t) { return t[2] === 'ALL' || t[2] === group; }).map(function (t) { return { t: t, s: scTrait(M, pl, t, group) }; }).filter(function (x) { return x.s != null && x.s >= (min == null ? 0 : min); }).sort(function (a, b) { return b.s - a.s; });
  }
  // "If he develops well": the active players whose strengths have the same shape (style only, not level).
  function scLike(M, pl, group) {
    var tr = scTraitsOf(M, pl, group), sc = {}; tr.forEach(function (x) { sc[x.t[0]] = x.s; });
    var ks = Object.keys(sc); if (ks.length < 3) return [];
    var mean = ks.reduce(function (t, k) { return t + sc[k]; }, 0) / ks.length, sd = Math.sqrt(ks.reduce(function (t, k) { return t + (sc[k] - mean) * (sc[k] - mean); }, 0) / ks.length) || 1;
    return SC_PROFILES.filter(function (p) { return p[2].indexOf(group) >= 0; }).map(function (p) {
      var used = Object.keys(p[3]).filter(function (k) { return sc[k] != null; }); if (used.length < 2) return null;
      var wsum = used.reduce(function (t, k) { return t + p[3][k]; }, 0), sim = used.reduce(function (t, k) { return t + (sc[k] - mean) / sd * p[3][k]; }, 0) / wsum;
      var why = used.slice().sort(function (a, b) { return (sc[b] - mean) * p[3][b] - (sc[a] - mean) * p[3][a]; }).slice(0, 2).map(function (k) { return SC_TRAITS.filter(function (t) { return t[0] === k; })[0][1]; });
      return { name: p[0], sim: Math.round(100 / (1 + Math.exp(-1.6 * sim))), why: why };
    }).filter(function (x) { return x && x.sim >= 55; }).sort(function (a, b) { return b.sim - a.sim; }).slice(0, 3);
  }
  // The chief scout's lines about one candidate.
  function scNotes(d, M, row) {
    var pl = row.pl, ev = row.ev, out = [], r = ev.role ? SC_ROLES[ev.role] : null;
    if (r && pl.attrs) {
      var keys = r[3].filter(function (a) { return pl.attrs[a] != null; }), lo = keys.slice().sort(function (a, b) { return pl.attrs[a] - pl.attrs[b]; })[0], hi = keys.slice().sort(function (a, b) { return pl.attrs[b] - pl.attrs[a]; }).slice(0, 2);
      if (hi.length && pl.attrs[hi[0]] >= 13) out.push(['good', r[0] + ' 역할의 핵심 능력치가 좋아요: ' + hi.map(function (a) { return scAttrKo(a) + ' ' + pl.attrs[a]; }).join(', ') + '.']);
      if (lo && pl.attrs[lo] <= 10) out.push(['warn', '이 역할에 부족한 능력치: ' + scAttrKo(lo) + ' ' + pl.attrs[lo] + '.']);
    }
    if (row.up != null && row.vs) out.push([row.up >= 3 ? 'good' : row.up <= -3 ? 'warn' : 'info', '지금 주전 ' + lastName(row.vs.name) + '보다 역할 적합도가 ' + (row.up >= 0 ? '+' : '') + row.up + '점이에요.' + (row.up <= -3 ? ' 당장 주전보다는 백업 · 미래 자원이에요.' : '')]);
    ev.flags.forEach(function (f) { if (f[0] !== 'kid') out.push([f[0] === 'gem' || f[0] === 'contract' ? 'good' : 'warn', f[1] + ': ' + f[2]]); });
    if (pl.wage && M.topWage && pl.wage > M.topWage * 1.3) out.push(['warn', '주급이 우리 팀 최고 주급보다 ' + Math.round((pl.wage / M.topWage - 1) * 100) + '% 높아요. 주급 체계가 흔들릴 수 있어요.']);
    if (pl.minutes && pl.minutes < 450) out.push(['info', '이번 시즌 ' + num(pl.minutes) + '분만 뛰어서 성적은 참고만 하세요.']);
    if (pl.raw.scoutBest) out.push(['info', '스카우트가 본 강점: ' + pl.raw.scoutBest + (pl.raw.scoutWorst ? ' · 약점: ' + pl.raw.scoutWorst : '')]);
    try {
      var ys = ((d.youth || {}).players || []).filter(function (y) { return y.group === ev.group && /S|A/.test(y.grade || '') && (y.age || 99) <= 21; }).sort(function (a, b) { return (b.ovr || 0) - (a.ovr || 0); })[0];
      if (ys) out.push(['warn', '같은 자리에서 크고 있는 유망주가 있어요: ' + cleanName(ys.name) + ' (' + ys.age + '세, ' + ys.grade + '등급). ' + (pl.age >= 27 ? '2~3년 다리 역할로는 괜찮아요.' : '출전 시간이 겹치지 않는지 보세요.')]);
    } catch (e) { }
    ev.risk.forEach(function (t) { out.push(['warn', t]); });
    return out;
  }
  function scVerdict(t) { return t >= 75 ? ['강력 추천', 'good'] : t >= 62 ? ['추천', 'good'] : t >= 50 ? ['지켜볼 만', 'warn'] : ['보류', 'wait']; }
  function scFace(pl, cls) { return faceHtml(pl.raw.id, pl.name, cls || 'face', pl.mine ? 'me' : pl.clubId != null ? pl.clubId : null); }
  function scSub(pl) { return [pl.age ? pl.age + '세' : null, pl.pos || null, pl.club || null].filter(Boolean).map(esc).join(' · '); }
  function scMoneyText(pl) { var r = pl.raw; return r.valueMin && r.valueMax && r.valueMin !== r.valueMax ? r.valueMin + ' ~ ' + r.valueMax : r.valueMax || r.valueMin || '–'; }
  function scBars(ev) { return '<span class="sc-mini">' + ['fit', 'perf', 'grow', 'val', 'safe'].map(function (k) { var v = Math.round(ev.comps[k]); return '<i title="' + SC_CKO[k] + ' ' + v + '"><u class="' + (v >= 70 ? 'hi' : v >= 50 ? 'mid' : v >= 35 ? 'lo' : 'bad') + '" style="height:' + Math.max(8, v) + '%"></u></i>'; }).join('') + '</span>'; }
  function scRow(row, i) {
    var pl = row.pl, ev = row.ev, vd = scVerdict(ev.total), r = ev.role ? SC_ROLES[ev.role][0] : SC_GKO[ev.group];
    return '<div class="sc-row" data-scp="' + esc(pl.key) + '"><b class="sc-no">' + (i + 1) + '</b>' + scFace(pl, 'face') + '<div class="sc-who"><b>' + esc(pl.name) + (pl.clubId != null ? clubLogo(pl.clubId) : '') + '</b><small>' + scSub(pl) + '</small>'
      + '<span class="sc-tags"><em>' + esc(r) + '</em>' + ev.flags.slice(0, 2).map(function (f) { return '<em class="f-' + f[0] + '" title="' + esc(f[2]) + '">' + esc(f[1]) + '</em>'; }).join('') + '</span></div>'
      + '<div class="sc-num"><small>' + (pl.rating ? '평점 ' + num(pl.rating, 2) : '기록 없음') + '</small><small>' + esc(scMoneyText(pl)) + '</small></div>' + scBars(ev)
      + '<div class="sc-tot"><b class="' + vd[1] + '">' + Math.round(ev.total) + '</b>' + (row.up != null ? '<small class="' + (row.up > 0 ? 'up' : row.up < 0 ? 'dn' : '') + '">주전 대비 ' + (row.up > 0 ? '+' : '') + row.up + '</small>' : '<small>' + vd[0] + '</small>') + '</div></div>';
  }
  // One candidate per spot and nobody twice: the best pairs are handed out first, so a winger who tops both
  // flanks takes the side that scores higher and the other flank gets the next man.
  function scAssign(d, slots, purpose) {
    var pairs = [], used = {}, out = {};
    slots.forEach(function (s) { out[s.k] = []; scRank(d, s, purpose).slice(0, 14).forEach(function (r) { pairs.push({ k: s.k, n: s.n, r: r }); }); });
    pairs.sort(function (a, b) { return b.r.ev.total - a.r.ev.total; });
    pairs.forEach(function (p) { if (used[p.r.pl.key] || out[p.k].length >= p.n) return; used[p.r.pl.key] = 1; out[p.k].push(p.r); });
    return out;
  }
  function scPitch(d, slots, sel, purpose) {
    var Y = { GK: 92.5, RB: 68, LB: 68, CB: 79, CDM: 57, CM: 42, CAM: 26, RW: 21, LW: 21, ST: 9 }, X = { RB: 87, LB: 13, RW: 87, LW: 13 }, SPREAD = { 1: [50], 2: [37, 63], 3: [24, 50, 76] };
    var pick = scAssign(d, slots, purpose), html = '';
    if (slots.some(function (x) { return x.k === 'CB' && x.n >= 3; })) Y.RB = Y.LB = 54; // wing-backs play higher beside a back three
    slots.forEach(function (s) {
      var xs = X[s.k] != null ? [X[s.k]] : SPREAD[Math.min(3, s.n)] || [50];
      xs.forEach(function (x, i) {
        var best = pick[s.k][i], st = s.st[i] ? lastName(s.st[i].name) : '주전 없음';
        html += '<button type="button" class="sc-slot ' + s.lv + (sel === s.k ? ' on' : '') + (xs.length > 2 ? ' tight' : '') + '" data-scslot="' + s.k + '" style="left:' + x + '%;top:' + Y[s.k] + '%" title="' + esc((best ? best.pl.name + ' ' + Math.round(best.ev.total) + '점 · ' : '') + '지금 주전 ' + st) + '"><i>' + s.k + '</i>'
          + (best ? '<em>' + Math.round(best.ev.total) + '</em>' + scFace(best.pl, 'face') + '<b>' + esc(lastName(best.pl.name)) + '</b>' : '<span class="sc-none">후보 없음</span>') + '<small>' + esc(st) + '</small></button>';
      });
    });
    return '<div class="sc-pitch">' + html + '</div>';
  }
  function scBrief(d, M, slots, purpose) {
    var lines = [], weak = slots.filter(function (s) { return s.lv !== 'good'; }).sort(function (a, b) { return a.score - b.score; });
    if (!M.list.length) return '<p class="empty">게임의 영입 명단(쇼트리스트)에 선수를 넣으면 여기서 줄 세워 드려요. 스카우트 리포트가 쌓일수록 정확해져요.</p>';
    weak.slice(0, 2).forEach(function (s) { var top = scRank(d, s, purpose)[0]; lines.push(top ? '<b>' + DK_KO[s.k] + '</b> 보강이 급해요. 명단에서 가장 잘 맞는 후보: <u data-scp="' + esc(top.pl.key) + '">' + esc(top.pl.name) + '</u> (' + Math.round(top.ev.total) + '점)' : '<b>' + DK_KO[s.k] + '</b> 보강이 급한데 명단에 후보가 없어요. 이 자리 선수를 더 찾아보세요.'); });
    var exp = M.list.filter(function (x) { return x.months != null && x.months <= 6; });
    if (exp.length) lines.push('계약이 6개월 이하로 남은 후보가 <b>' + exp.length + '명</b>이에요: ' + exp.slice(0, 3).map(function (x) { return '<u data-scp="' + esc(x.key) + '">' + esc(x.name) + '</u>'; }).join(', ') + '. 사전 계약을 노려 보세요.');
    var blind = M.list.filter(function (x) { return !x.attrs; }).length; if (blind) lines.push('능력치를 아직 못 본 후보가 <b>' + blind + '명</b> 있어요. 스카우트를 보내면 점수가 정확해져요.');
    var S = state.scS || {}, moved = M.list.filter(function (x) { var sn = (S.snaps || {})[x.key], a = scAttrAvg(x); return sn && sn.a && a != null && a - sn.a >= 0.15; });
    if (moved.length) lines.push('처음 본 뒤로 능력치가 오른 후보: ' + moved.slice(0, 3).map(function (x) { return '<u data-scp="' + esc(x.key) + '">' + esc(x.name) + '</u>'; }).join(', ') + '.');
    if (!lines.length) lines.push('급한 자리는 없어요. 지금은 미래 주전감 위주로 지켜보면 좋아요.');
    return '<ul class="sc-brief">' + lines.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>';
  }
  // Remembers when each shortlisted player was first seen (attributes, value) and keeps the board in step with the game.
  function scTick(d) {
    var S = scStore(d), M = scModel(d), ch = false, mineNames = {};
    M.mine.forEach(function (x) { mineNames[x.name] = 1; });
    M.list.forEach(function (x) {
      if (!S.snaps[x.key]) { S.snaps[x.key] = { t: d.gameDate, a: scAttrAvg(x), v: x.value }; ch = true; }
      if (!S.board[x.key]) { S.board[x.key] = { st: 'watch', pr: 0, name: x.name, t: d.gameDate }; ch = true; }
    });
    Object.keys(S.board).forEach(function (k) { var b = S.board[k]; if (b.st !== 'done' && b.st !== 'drop' && mineNames[b.name]) { b.st = 'done'; b.t2 = d.gameDate; ch = true; } });
    if (ch) scSave(d, S);
    state.scS = S; return S;
  }
  function renderScout(d) {
    var v = $('view-scout'); if (!v) return;
    var S = scTick(d), M = scModel(d), tab = state.scTab || 'rank', purpose = state.scPurpose || 'now', slots = scSlots(d);
    var sel = slots.filter(function (s) { return s.k === state.scSlot; })[0] || slots.slice().sort(function (a, b) { return a.score - b.score; })[0] || slots[0];
    var allTop = []; slots.forEach(function (s) { var t = scRank(d, s, purpose)[0]; if (t) allTop.push({ s: s, r: t }); });
    allTop.sort(function (a, b) { return b.r.ev.total - a.r.ev.total; });
    var ages = M.list.map(function (x) { return x.age; }).filter(Boolean), inTalk = Object.keys(S.board).filter(function (k) { return S.board[k].st === 'talk'; }).length;
    var html = '<div class="kpis k5">' + kpi('영입 명단', M.list.length + '<small style="font-size:14px;color:var(--muted)">명</small>', M.list.length ? '평균 ' + (ages.length ? num(ages.reduce(function (t, a) { return t + a; }, 0) / ages.length, 1) : '–') + '세 · 게임 쇼트리스트' : '게임 쇼트리스트가 비어 있어요')
      + kpi('최고 추천', allTop[0] ? esc(lastName(allTop[0].r.pl.name)) : '–', allTop[0] ? DK_KO[allTop[0].s.k] + ' · ' + Math.round(allTop[0].r.ev.total) + '점' : '후보가 없어요')
      + kpi('보강 1순위', sel && slots.some(function (s) { return s.lv !== 'good'; }) ? DK_KO[slots.slice().sort(function (a, b) { return a.score - b.score; })[0].k] : '없음', '스쿼드 진단 기준')
      + kpi('계약 임박 후보', M.list.filter(function (x) { return x.months != null && x.months <= 12; }).length + '<small style="font-size:14px;color:var(--muted)">명</small>', '12개월 이하')
      + kpi('협상 중', inTalk + '<small style="font-size:14px;color:var(--muted)">명</small>', '영입 보드 기준') + '</div>';
    html += '<div class="seg cd-tabs">' + [['rank', '🏅 추천 순위'], ['kw', '🔑 키워드로 찾기'], ['cmp', '⚖️ 비교'], ['board', '📋 영입 보드']].map(function (x) { return '<button type="button" data-sctab="' + x[0] + '" class="' + (tab === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
    if (tab === 'rank') html += scRankTab(d, M, S, slots, sel, purpose);
    else if (tab === 'kw') html += scKwTab(d, M);
    else if (tab === 'cmp') html += scCmpTab(d, M);
    else html += scBoardTab(d, M, S);
    v.innerHTML = html;
  }
  function scRankTab(d, M, S, slots, sel, purpose) {
    var rows = sel ? scRank(d, sel, purpose) : [], more = state.scMore, shown = more ? rows : rows.slice(0, 6), forms = ['auto'].concat(Object.keys(SC_FORMS));
    var roleSel = sel ? '<select data-scrole="' + sel.k + '"><option value="">역할: 자동(가장 잘 맞는 역할)</option>' + scRolesFor(sel.group).map(function (k) { return '<option value="' + k + '"' + (S.roles[sel.k] === k ? ' selected' : '') + '>' + esc(SC_ROLES[k][0]) + (SC_ROLES[k][2] === 'oop' ? ' (수비 시)' : '') + '</option>'; }).join('') + '</select>' : '';
    var left = '<div class="card"><h3>🧭 포메이션별 1순위 후보<small>자리를 누르면 그 자리 순위가 나와요</small></h3><div class="sc-ctl"><div class="seg small">' + SC_PURPOSE.map(function (p) { return '<button type="button" data-scpur="' + p[0] + '" class="' + (purpose === p[0] ? 'on' : '') + '">' + p[1] + '</button>'; }).join('') + '</div>'
      + '<select data-scform>' + forms.map(function (f) { return '<option value="' + f + '"' + ((S.form || 'auto') === f ? ' selected' : '') + '>' + (f === 'auto' ? '포메이션: 실제로 쓰는 것' + (d.formation ? ' (' + esc(d.formation) + ')' : '') : f) + '</option>'; }).join('') + '</select></div>' + scPitch(d, slots, sel ? sel.k : null, purpose)
      + '<p class="rt-key">자리 색: <i class="sc-dot bad"></i>급함 <i class="sc-dot warn"></i>주의 <i class="sc-dot good"></i>탄탄 · 아래 작은 글씨는 지금 주전</p></div>';
    var right = '<div class="card"><h3>🏅 ' + (sel ? DK_KO[sel.k] + ' 추천 순위' : '추천 순위') + '<small>' + rows.length + '명 · ' + SC_PURPOSE.filter(function (p) { return p[0] === purpose; })[0][1] + ' 기준</small></h3><div class="sc-ctl">' + roleSel + '<span class="sc-legend">막대: 적합도 · 성적 · 성장 · 가성비 · 안정성</span></div>'
      + (rows.length ? shown.map(scRow).join('') + (rows.length > 6 ? '<button type="button" class="ghost sc-moreb" data-scmore>' + (more ? '접기 ▴' : '더보기 ▾ (' + (rows.length - 6) + '명)') + '</button>' : '') : '<p class="empty">이 자리에 맞는 후보가 명단에 없어요. 게임에서 이 포지션 선수를 영입 명단에 넣어 보세요.</p>') + '</div>';
    var brief = '<div class="card"><h3>🧑‍💼 수석 스카우트 브리핑<small>' + ymd(d.gameDate) + '</small></h3>' + scBrief(d, M, slots, purpose) + '</div>';
    return '<div class="cols sc-cols"><div class="stack">' + left + brief + '</div><div class="stack">' + right + (rows[0] ? scSpot(d, M, rows[0]) : '') + '</div></div>';
  }
  // The top candidate of the slot, opened up: percentile bars against players of the same position.
  function scSpot(d, M, row) {
    var pl = row.pl, ev = row.ev, notes = scNotes(d, M, row).slice(0, 4), tr = scTraitsOf(M, pl, ev.group, 60).slice(0, 4);
    return '<div class="card sc-spot" data-scp="' + esc(pl.key) + '"><h3>🔦 1순위 후보 한눈에<small>누르면 자세히</small></h3><div class="sc-spot-top">' + scFace(pl, 'face big') + '<div><b>' + esc(pl.name) + '</b><small>' + scSub(pl) + '</small><span class="sc-tags">' + tr.map(function (x) { return '<em>' + esc(x.t[1]) + ' ' + x.s + '</em>'; }).join('') + '</span></div><strong class="' + scVerdict(ev.total)[1] + '">' + Math.round(ev.total) + '</strong></div>'
      + scPctBars(M, pl, ev) + '<ul class="sc-notes">' + notes.map(function (n) { return '<li class="' + n[0] + '">' + esc(n[1]) + '</li>'; }).join('') + '</ul></div>';
  }
  function scPctBars(M, pl, ev) {
    var rows = ['fit', 'perf', 'grow', 'val', 'safe'].map(function (k) { var v = Math.round(ev.comps[k]); return '<div class="sc-pb"><span>' + SC_CKO[k] + '</span><div class="pb-bar"><i class="' + (v >= 70 ? 'hi' : v >= 50 ? 'mid' : v >= 35 ? 'lo' : 'bad') + '" style="width:' + v + '%"></i></div><b>' + v + '</b></div>'; });
    return '<div class="sc-pbs">' + rows.join('') + '</div>';
  }
  function scKwTab(d, M) {
    var K = state.scKw || (state.scKw = { pos: 'ST', traits: [], conds: [] }), traits = SC_TRAITS.filter(function (t) { return t[2] === K.pos || t[2] === 'ALL'; }), purpose = state.scPurpose || 'now';
    var picked = traits.filter(function (t) { return K.traits.indexOf(t[0]) >= 0; });
    var rows = M.list.filter(function (x) { return x.groups.indexOf(K.pos) >= 0; }).map(function (x) {
      var ev = scEval(d, M, x, K.pos, null, purpose), sc = picked.map(function (t) { return scTrait(M, x, t, K.pos); }), ok = sc.filter(function (s) { return s != null; });
      var comb = !picked.length ? ev.total : !ok.length ? null : ok.length === 1 ? ok[0] : Math.round(0.6 * ok.reduce(function (t, s) { return t + s; }, 0) / ok.length + 0.4 * Math.min.apply(null, ok));
      return { pl: x, ev: ev, sc: sc, comb: comb, up: null };
    }).filter(function (r) {
      if (r.comb == null) return false; var a = r.pl.age, m = r.pl.months;
      return K.conds.every(function (c) { return c === 'u19' ? a && a <= 19 : c === 'u21' ? a && a <= 21 : c === 'prime' ? a >= 24 && a <= 29 : c === 'veteran' ? a >= 30 : c === 'grow' ? r.ev.comps.grow >= 75 : c === 'bargain' ? r.ev.comps.val >= 60 : c === 'expiring' ? m != null && m <= 12 : c === 'free' ? m != null && m <= 6 : c === 'proven' ? r.pl.minutes >= 1800 && r.pl.rating >= 7 : true; });
    }).sort(function (a, b) { return b.comb - a.comb; });
    var chips = function (list, on, attr) { return list.map(function (x) { return '<button type="button" class="sc-chip' + (on.indexOf(x[0]) >= 0 ? ' on' : '') + '" ' + attr + '="' + x[0] + '" title="' + esc(x[3] || '') + '">' + esc(x[1]) + '</button>'; }).join(''); };
    var left = '<div class="card"><h3>🔑 어떤 선수를 찾으세요?<small>여러 개를 고르면 고르게 맞는 선수가 위로</small></h3><div class="seg small sc-pos">' + SC_POSN.filter(function (p) { return p[0] !== 'ALL'; }).map(function (p) { return '<button type="button" data-sckpos="' + p[0] + '" class="' + (K.pos === p[0] ? 'on' : '') + '">' + p[1] + '</button>'; }).join('') + '</div>'
      + '<h4 class="sc-h4">플레이 스타일</h4><div class="sc-chips">' + chips(traits.filter(function (t) { return t[2] !== 'ALL'; }), K.traits, 'data-sckt') + '</div><h4 class="sc-h4">공통 특성</h4><div class="sc-chips">' + chips(traits.filter(function (t) { return t[2] === 'ALL'; }), K.traits, 'data-sckt') + '</div>'
      + '<h4 class="sc-h4">조건</h4><div class="sc-chips">' + chips(SC_CONDS, K.conds, 'data-sckc') + '</div>' + (K.traits.length || K.conds.length ? '<button type="button" class="ghost sc-moreb" data-sckclear>고른 것 모두 지우기</button>' : '') + '</div>';
    var more = state.scMore, shown = more ? rows : rows.slice(0, 8);
    var right = '<div class="card"><h3>🎯 찾은 선수<small>' + rows.length + '명' + (picked.length ? ' · ' + picked.map(function (t) { return t[1]; }).join(' + ') : ' · 종합 점수 순') + '</small></h3>'
      + (rows.length ? shown.map(function (r, i) {
        var pl = r.pl; return '<div class="sc-row kw" data-scp="' + esc(pl.key) + '"><b class="sc-no">' + (i + 1) + '</b>' + scFace(pl, 'face') + '<div class="sc-who"><b>' + esc(pl.name) + (pl.clubId != null ? clubLogo(pl.clubId) : '') + '</b><small>' + scSub(pl) + '</small><span class="sc-tags">'
          + (picked.length ? picked.map(function (t, j) { return '<em>' + esc(t[1]) + ' ' + (r.sc[j] == null ? '?' : r.sc[j]) + '</em>'; }).join('') : scTraitsOf(M, pl, K.pos, 65).slice(0, 3).map(function (x) { return '<em>' + esc(x.t[1]) + ' ' + x.s + '</em>'; }).join('')) + '</span></div>'
          + '<div class="sc-num"><small>' + (pl.rating ? '평점 ' + num(pl.rating, 2) : '기록 없음') + '</small><small>' + esc(scMoneyText(pl)) + '</small></div><div class="sc-tot"><b class="' + scVerdict(r.comb)[1] + '">' + Math.round(r.comb) + '</b><small>' + (picked.length ? '키워드 점수' : '종합') + '</small></div></div>';
      }).join('') + (rows.length > 8 ? '<button type="button" class="ghost sc-moreb" data-scmore>' + (more ? '접기 ▴' : '더보기 ▾ (' + (rows.length - 8) + '명)') + '</button>' : '') : '<p class="empty">조건에 맞는 선수가 명단에 없어요. 키워드를 줄이거나 다른 포지션을 골라 보세요.</p>') + '</div>';
    var ours = M.mine.filter(function (x) { return x.groups.indexOf(K.pos) >= 0 && x.attrs; }).map(function (x) {
      var sc = picked.map(function (t) { return scTrait(M, x, t, K.pos); }).filter(function (s) { return s != null; }), best = scBestRole(x, K.pos);
      return { pl: x, v: picked.length ? (sc.length ? Math.round(0.6 * sc.reduce(function (t, s) { return t + s; }, 0) / sc.length + 0.4 * Math.min.apply(null, sc)) : null) : best ? Math.round(best.fit) : null, role: best };
    }).filter(function (o) { return o.v != null; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 5);
    var mineCard = '<div class="card"><h3>👥 우리 팀 ' + esc(SC_GKO[K.pos] || '') + '<small>' + (picked.length ? '같은 키워드 점수' : '가장 맞는 역할의 적합도') + ' · 후보와 견줘 보세요</small></h3>'
      + (ours.length ? ours.map(function (o) { return '<div class="sc-row kw" data-scp="' + esc(o.pl.key) + '"><b class="sc-no"></b>' + scFace(o.pl, 'face') + '<div class="sc-who"><b>' + esc(o.pl.name) + '</b><small>' + (o.pl.age ? o.pl.age + '세 · ' : '') + (o.role ? esc(SC_ROLES[o.role.key][0]) : '') + '</small></div><div class="sc-num"><small>' + (o.pl.rating ? '평점 ' + num(o.pl.rating, 2) : '기록 없음') + '</small><small>' + num(o.pl.minutes) + '분</small></div><div class="sc-tot"><b class="' + scVerdict(o.v)[1] + '">' + o.v + '</b></div></div>'; }).join('') : '<p class="empty">이 포지션의 우리 선수 능력치를 아직 읽지 못했어요.</p>') + '</div>';
    return '<div class="cols sc-cols even"><div class="stack">' + left + '</div><div class="stack">' + right + mineCard + '</div></div>';
  }
  function scRadar(list, axes) {
    var n = axes.length, cx = 150, cy = 140, R = 100, cols = ['#38bdf8', '#f59e0b', '#22c55e', '#e879f9'], pt = function (i, v) { var a = -Math.PI / 2 + i * 2 * Math.PI / n, r = R * Math.max(0, Math.min(20, v)) / 20; return (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1); };
    var grid = [5, 10, 15, 20].map(function (g) { return '<polygon class="g" points="' + axes.map(function (a, i) { return pt(i, g); }).join(' ') + '"/>'; }).join('');
    var lab = axes.map(function (a, i) { var ang = -Math.PI / 2 + i * 2 * Math.PI / n, x = cx + (R + 16) * Math.cos(ang), y = cy + (R + 12) * Math.sin(ang) + 4; return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + (Math.abs(Math.cos(ang)) < 0.3 ? 'middle' : Math.cos(ang) > 0 ? 'start' : 'end') + '">' + esc(scAttrKo(a)) + '</text>'; }).join('');
    var polys = list.map(function (pl, j) { return '<polygon points="' + axes.map(function (a, i) { return pt(i, (pl.attrs || {})[a] || 0); }).join(' ') + '" style="fill:' + cols[j] + '33;stroke:' + cols[j] + '"/>'; }).join('');
    return '<svg class="sc-radar" viewBox="-40 0 380 290">' + grid + polys + lab + '</svg>';
  }
  function scCmpTab(d, M) {
    var picks = (state.scCmp || []).map(function (k) { return M.all.filter(function (x) { return x.key === k; })[0]; }).filter(Boolean), cols = ['#38bdf8', '#f59e0b', '#22c55e', '#e879f9'];
    if (!picks.length && M.list.length) { var s0 = scSlots(d).slice().sort(function (a, b) { return a.score - b.score; })[0], r0 = s0 ? scRank(d, s0, 'now') : []; picks = r0.slice(0, 2).map(function (r) { return r.pl; }); if (r0[0] && r0[0].vs) picks.push(r0[0].vs); state.scCmp = picks.map(function (p) { return p.key; }); }
    var group = picks[0] ? picks[0].groups[0] : 'CM', axes = { GK: ['Reflexes', 'Handling', 'OneOnOnes', 'CommandOfArea', 'AerialReach', 'Kicking', 'Positioning', 'Agility'], CB: ['Tackling', 'Marking', 'Positioning', 'Heading', 'JumpingReach', 'Strength', 'Pace', 'Passing'], FB: ['Pace', 'Stamina', 'Crossing', 'Tackling', 'Marking', 'Dribbling', 'WorkRate', 'Passing'], DM: ['Tackling', 'Positioning', 'Anticipation', 'Passing', 'Strength', 'Stamina', 'Decisions', 'Composure'], CM: ['Passing', 'Vision', 'Stamina', 'WorkRate', 'Technique', 'FirstTouch', 'Decisions', 'Tackling'], AM: ['Vision', 'Passing', 'Technique', 'Dribbling', 'Composure', 'Finishing', 'Movement', 'FirstTouch'], W: ['Pace', 'Acceleration', 'Dribbling', 'Crossing', 'Technique', 'Finishing', 'Movement', 'Agility'], ST: ['Finishing', 'Movement', 'Composure', 'Pace', 'Acceleration', 'Heading', 'Strength', 'FirstTouch'] }[group];
    var opt = function (list, label) { return '<optgroup label="' + label + '">' + list.filter(function (x) { return (state.scCmp || []).indexOf(x.key) < 0; }).map(function (x) { return '<option value="' + esc(x.key) + '">' + esc(x.name) + ' · ' + (x.age || '?') + '세 · ' + esc(SC_GKO[x.groups[0]] || '') + '</option>'; }).join('') + '</optgroup>'; };
    var head = '<div class="card"><h3>⚖️ 선수 비교<small>2~4명 · 영입 후보와 우리 선수를 섞어도 돼요</small></h3><div class="sc-cmp-pick">' + picks.map(function (pl, j) { return '<span class="sc-cmp-p" style="border-color:' + cols[j] + '">' + scFace(pl, 'face') + '<b>' + esc(pl.name) + '</b><small>' + scSub(pl) + '</small><button type="button" data-sccdel="' + esc(pl.key) + '" aria-label="빼기">✕</button></span>'; }).join('')
      + (picks.length < 4 ? '<select data-sccadd><option value="">+ 선수 추가</option>' + opt(M.list, '영입 명단') + opt(M.mine, '우리 팀') + '</select>' : '') + '</div></div>';
    if (picks.length < 2) return head + '<div class="card"><p class="empty">비교할 선수를 2명 이상 골라 주세요.</p></div>';
    var best = function (vals, low) { var ok = vals.filter(function (v) { return v != null; }); if (ok.length < 2) return null; return low ? Math.min.apply(null, ok) : Math.max.apply(null, ok); };
    var line = function (label, vals, fmt, low) { var b = best(vals, low); return '<tr><th>' + label + '</th>' + vals.map(function (v) { return '<td class="' + (v != null && v === b ? 'sc-best' : '') + '">' + (v == null ? '–' : fmt ? fmt(v) : v) + '</td>'; }).join('') + '</tr>'; };
    var evs = picks.map(function (pl) { return scEval(d, M, pl, pl.groups.indexOf(group) >= 0 ? group : pl.groups[0], null, state.scPurpose || 'now'); });
    var names = '<tr><th></th>' + picks.map(function (pl, j) { return '<th style="color:' + cols[j] + '">' + esc(lastName(pl.name)) + '</th>'; }).join('') + '</tr>';
    var t1 = '<table class="sc-tbl">' + names + line('종합 점수', evs.map(function (e) { return Math.round(e.total); })) + line('역할 적합도', evs.map(function (e) { return Math.round(e.comps.fit); })) + line('가장 맞는 역할', evs.map(function (e) { return e.role ? SC_ROLES[e.role][0] : null; }))
      + line('나이', picks.map(function (p) { return p.age; }), null, true) + line('평점', picks.map(function (p) { return p.rating; }), function (v) { return num(v, 2); }) + line('출전 시간', picks.map(function (p) { return p.minutes || null; }), function (v) { return num(v) + '분'; })
      + line('골', picks.map(function (p) { return p.raw.goals; })) + line('도움', picks.map(function (p) { return p.raw.assists; })) + '<tr><th>몸값</th>' + picks.map(function (p) { return '<td>' + esc(scMoneyText(p)) + '</td>'; }).join('') + '</tr><tr><th>주급</th>' + picks.map(function (p) { return '<td>' + esc(p.raw.wageText || '–') + '</td>'; }).join('') + '</tr>'
      + line('계약', picks.map(function (p) { return p.months; }), function (v) { return v + '개월'; }) + '</table>';
    var t2 = '<table class="sc-tbl">' + names + axes.map(function (a) { return line(scAttrKo(a), picks.map(function (p) { return p.attrs ? p.attrs[a] : null; })); }).join('') + '</table>';
    var say = (function () { var o = picks.map(function (p, i) { return { p: p, e: evs[i] }; }), now = o.slice().sort(function (a, b) { return b.e.comps.fit - a.e.comps.fit; })[0], fut = o.slice().sort(function (a, b) { return b.e.comps.grow - a.e.comps.grow; })[0], val = o.slice().sort(function (a, b) { return b.e.comps.val - a.e.comps.val; })[0];
      return '앞서는 선수 · 지금 당장: <b>' + esc(lastName(now.p.name)) + '</b> · 3년 뒤: <b>' + esc(lastName(fut.p.name)) + '</b> · 가성비: <b>' + esc(lastName(val.p.name)) + '</b>'; })();
    return head + '<div class="cols sc-cols even"><div class="stack"><div class="card"><h3>🕸️ 능력치 모양<small>' + SC_GKO[group] + ' 기준 8가지</small></h3>' + scRadar(picks, axes) + '<p class="sc-say">🧑‍💼 ' + say + '</p></div><div class="card"><h3>📊 핵심 능력치<small>초록 = 가장 높음</small></h3>' + t2 + '</div></div><div class="stack"><div class="card"><h3>📋 한눈에 비교</h3>' + t1 + '</div></div></div>';
  }
  function scBoardTab(d, M, S) {
    var by = {}; M.list.forEach(function (x) { by[x.key] = x; });
    var colsHtml = SC_STAGES.map(function (st) {
      var ks = Object.keys(S.board).filter(function (k) { return S.board[k].st === st[0]; }).sort(function (a, b) { return (S.board[b].pr || 0) - (S.board[a].pr || 0); });
      var cap = st[0] === 'watch' ? 10 : 5; return '<div class="sc-col' + (st[0] === 'watch' ? ' wide' : '') + '"><h4>' + st[2] + ' ' + st[1] + '<small>' + ks.length + '</small></h4>' + (ks.length ? '<div class="sc-cards">' + ks.slice(0, state.scMore ? 99 : cap).map(function (k) {
        var b = S.board[k], pl = by[k], i = SC_STAGES.map(function (s) { return s[0]; }).indexOf(b.st);
        return '<div class="sc-bc' + (pl ? '' : ' gone') + '"' + (pl ? ' data-scp="' + esc(k) + '"' : '') + '><div class="sc-bc-top">' + (pl ? scFace(pl, 'face') : '<span class="initials">' + esc((b.name || '?').charAt(0)) + '</span>') + '<span><b>' + esc(b.name || '') + '</b><small>' + (pl ? scSub(pl) : st[0] === 'done' ? '우리 선수가 됐어요' : '게임 명단에서 빠졌어요') + '</small></span></div>'
          + (b.memo ? '<p class="sc-memo">' + esc(b.memo) + '</p>' : '') + '<div class="sc-bc-act"><button type="button" data-scpr="' + esc(k) + '" title="우선순위">' + ('★★★'.slice(0, b.pr || 0) || '☆') + '</button><span>' + (i > 0 ? '<button type="button" data-scmv="' + esc(k) + '" data-to="' + SC_STAGES[i - 1][0] + '" aria-label="앞 단계로">◀</button>' : '') + (i < SC_STAGES.length - 1 ? '<button type="button" data-scmv="' + esc(k) + '" data-to="' + SC_STAGES[i + 1][0] + '" aria-label="다음 단계로">▶</button>' : '') + (pl ? '' : '<button type="button" data-scrm="' + esc(k) + '" aria-label="지우기">🗑</button>') + '</span></div></div>';
      }).join('') + '</div>' + (ks.length > cap ? '<button type="button" class="ghost sc-moreb" data-scmore>' + (state.scMore ? '접기 ▴' : '더보기 ▾ (' + (ks.length - cap) + ')') + '</button>' : '') : '<p class="empty">' + (st[0] === 'scout' ? '더 알아볼 선수를 ▶로 옮기세요.' : st[0] === 'talk' ? '제안을 넣은 선수를 여기로.' : st[0] === 'done' ? '영입하면 자동으로 와요.' : st[0] === 'drop' ? '접은 선수를 여기로.' : '비어 있어요') + '</p>') + '</div>';
    }).join('');
    return '<div class="card"><h3>📋 영입 보드<small>게임 영입 명단에 넣으면 "관찰 중"에 자동으로 올라오고, 영입하면 "영입 완료"로 옮겨져요</small></h3><div class="sc-board">' + colsHtml + '</div><p class="rt-key">◀ ▶로 단계를 옮기고, ☆를 눌러 우선순위를 매기세요. 선수를 누르면 메모를 남길 수 있어요. 이 보드는 Yagobi에만 저장되고 게임에는 영향을 주지 않아요.</p></div>';
  }
  function scOpen(key) {
    var d = state.data; if (!d) return; var M = scModel(d), S = state.scS || scStore(d), pl = M.all.filter(function (x) { return x.key === key; })[0]; if (!pl) return;
    var slots = scSlots(d), purpose = state.scPurpose || 'now', group = pl.groups[0] || 'CM', slot = slots.filter(function (s) { return pl.groups.indexOf(s.group) >= 0; }).sort(function (a, b) { return a.score - b.score; })[0];
    if (slot) group = slot.group;
    var row = slot && !pl.mine ? scRank(d, slot, purpose).filter(function (r) { return r.pl.key === key; })[0] : null; if (!row) row = { pl: pl, ev: scEval(d, M, pl, group, null, purpose), up: null, vs: null };
    var ev = row.ev, vd = scVerdict(ev.total), notes = scNotes(d, M, row), traits = scTraitsOf(M, pl, group, 55).slice(0, 6), like = pl.age && pl.age <= 23 ? scLike(M, pl, group) : [];
    var roles = pl.attrs ? pl.groups.reduce(function (acc, g) { scRolesFor(g).forEach(function (k) { if (acc.indexOf(k) < 0) acc.push(k); }); return acc; }, []).map(function (k) { var f = scRoleFit(pl, k); return f && f.cov >= 0.4 ? { k: k, fit: Math.round(f.fit) } : null; }).filter(Boolean).sort(function (a, b) { return b.fit - a.fit; }).slice(0, 5) : [];
    var cats = [['기술', ['Finishing', 'LongShots', 'Passing', 'Crossing', 'Dribbling', 'FirstTouch', 'Technique', 'Tackling', 'Marking', 'Heading', 'Corners', 'FreeKicks', 'PenaltyTaking', 'LongThrows']], ['정신', ['Composure', 'Movement', 'Vision', 'Positioning', 'Anticipation', 'Decisions', 'WorkRate', 'Aggression', 'Concentration', 'Bravery', 'Teamwork', 'Determination', 'Flair', 'Leadership']], ['신체', ['Acceleration', 'Pace', 'Agility', 'Balance', 'Strength', 'Stamina', 'JumpingReach', 'NaturalFitness']]];
    if (group === 'GK') cats[0] = ['골키퍼', ['Reflexes', 'Handling', 'OneOnOnes', 'CommandOfArea', 'AerialReach', 'Kicking', 'Throwing', 'Communication', 'RushingOut', 'TendencyToPunch', 'Eccentricity', 'FirstTouch', 'Passing']];
    var key2 = ev.role ? SC_ROLES[ev.role][3] : [];
    var attrHtml = pl.attrs ? '<div class="sc-attrs">' + cats.map(function (c) { return '<div><h5>' + c[0] + '</h5>' + c[1].filter(function (a) { return pl.attrs[a] != null; }).map(function (a) { var v = pl.attrs[a]; return '<p class="' + (key2.indexOf(a) >= 0 ? 'key' : '') + '"><span>' + esc(scAttrKo(a)) + '</span><b class="' + (v >= 15 ? 'hi' : v >= 11 ? 'mid' : v >= 8 ? 'lo' : 'bad') + '">' + v + '</b></p>'; }).join('') + '</div>'; }).join('') + '</div><p class="rt-key">굵은 줄은 ' + (ev.role ? esc(SC_ROLES[ev.role][0]) : '') + ' 역할의 핵심 능력치예요. 스카우트가 범위로만 본 능력치는 가운데 값으로 보여요.</p>' : '<p class="empty">아직 능력치를 보지 못했어요. 게임에서 스카우트를 보내면 채워져요.</p>';
    var b = S.board[key], stage = b ? '<div class="sc-stage"><div class="seg small">' + SC_STAGES.map(function (s) { return '<button type="button" data-scmv="' + esc(key) + '" data-to="' + s[0] + '" class="' + (b.st === s[0] ? 'on' : '') + '">' + s[2] + ' ' + s[1] + '</button>'; }).join('') + '</div><textarea data-scmemo="' + esc(key) + '" maxlength="300" placeholder="메모 (예: 여름에 다시 보기, 바이아웃 확인)">' + esc(b.memo || '') + '</textarea></div>' : '';
    var html = '<div class="sc-dt-top">' + scFace(pl, 'face huge') + '<div class="sc-dt-id"><span class="sc-kick">' + (pl.mine ? '우리 선수' : '영입 후보') + ' · ' + esc(SC_GKO[group] || '') + '</span><h2>' + esc(pl.name) + (pl.clubId != null ? clubLogo(pl.clubId) : '') + '</h2><p>' + scSub(pl) + (pl.raw.nation ? ' · ' + esc(pl.raw.nation) : '') + (pl.raw.height ? ' · ' + esc(pl.raw.height) : '') + '</p>'
      + '<div class="sc-facts"><span><small>평점</small><b>' + (pl.rating ? num(pl.rating, 2) : '–') + '</b></span><span><small>출전</small><b>' + (pl.raw.apps || 0) + '경기</b></span><span><small>골 · 도움</small><b>' + (pl.raw.goals || 0) + ' · ' + (pl.raw.assists || 0) + '</b></span><span><small>몸값</small><b>' + esc(scMoneyText(pl)) + '</b></span><span><small>주급</small><b>' + esc(pl.raw.wageText || '–') + '</b></span><span><small>계약</small><b>' + (pl.months != null ? pl.months + '개월' : '–') + '</b></span></div></div>'
      + '<div class="sc-dt-score"><strong class="' + vd[1] + '">' + Math.round(ev.total) + '</strong><em>' + vd[0] + '</em><small>' + SC_PURPOSE.filter(function (p) { return p[0] === purpose; })[0][1] + ' 기준</small></div></div>'
      + '<div class="sc-dt-grid"><div><h4>📊 점수가 이렇게 나왔어요</h4>' + scPctBars(M, pl, ev) + '<h4>🧑‍💼 수석 스카우트 노트</h4>' + (notes.length ? '<ul class="sc-notes">' + notes.map(function (n) { return '<li class="' + n[0] + '">' + esc(n[1]) + '</li>'; }).join('') + '</ul>' : '<p class="empty">특별히 걸리는 점이 없어요.</p>')
      + (roles.length ? '<h4>🎭 잘 맞는 역할</h4><div class="sc-pbs roles">' + roles.map(function (r) { return '<div class="sc-pb"><span>' + esc(SC_ROLES[r.k][0]) + '</span><div class="pb-bar"><i class="' + (r.fit >= 70 ? 'hi' : r.fit >= 55 ? 'mid' : 'lo') + '" style="width:' + r.fit + '%"></i></div><b>' + r.fit + '</b></div>'; }).join('') + '</div>' : '')
      + (traits.length ? '<h4>🏷️ 플레이 스타일</h4><span class="sc-tags big">' + traits.map(function (x) { return '<em title="' + esc(x.t[3]) + '">' + esc(x.t[1]) + ' ' + x.s + '</em>'; }).join('') + '</span>' : '')
      + (like.length ? '<h4>🌟 잘 크면 이런 스타일</h4><div class="sc-like">' + like.map(function (l) { return '<span><b>' + esc(l.name) + '</b><small>닮은 정도 ' + l.sim + '% · ' + esc(l.why.join(', ')) + '</small></span>'; }).join('') + '</div><p class="rt-key">강점의 모양이 닮았다는 뜻이에요. 그만큼 성장한다는 예측이 아니에요.</p>' : '') + '</div>'
      + '<div><h4>🔢 능력치</h4>' + attrHtml + (stage ? '<h4>📋 영입 보드</h4>' + stage : '') + '</div></div>';
    var old = document.querySelector('.sc-ov'); if (old) old.remove();
    var ov = el('<div class="tw-ov sc-ov"><div class="tw-box sc-box"><button type="button" class="tw-x" aria-label="닫기">✕</button>' + html + '</div></div>').firstChild;
    document.body.appendChild(ov);
    var close = function () { ov.remove(); document.removeEventListener('keydown', onKey); if (state.data && state.view === 'scout') renderScout(state.data); }, onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    ov.addEventListener('keydown', function (e) { if (/textarea/i.test(e.target.tagName) && e.key !== 'Escape') e.stopPropagation(); });
    ov.addEventListener('input', function (e) { var k = e.target.getAttribute && e.target.getAttribute('data-scmemo'); if (!k) return; var S2 = scStore(state.data); if (S2.board[k]) { S2.board[k].memo = e.target.value.slice(0, 300); scSave(state.data, S2); state.scS = S2; } });
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('.tw-x')) return close();
      var mv = e.target.closest('[data-scmv]'); if (mv) { scMove(mv.getAttribute('data-scmv'), mv.getAttribute('data-to')); [].forEach.call(ov.querySelectorAll('[data-scmv]'), function (x) { x.classList.toggle('on', x === mv); }); }
    });
  }
  function scMove(key, to) { var d = state.data, S = scStore(d); if (!S.board[key]) return; S.board[key].st = to; S.board[key].t2 = d.gameDate; scSave(d, S); state.scS = S; }
  document.addEventListener('click', function (e) {
    var v = $('view-scout'); if (!v || !state.data || !e.target.closest || !v.contains(e.target)) return;
    var d = state.data, b, again = function () { renderScout(d); try { balanceCols(v); } catch (er) { } };
    if ((b = e.target.closest('[data-sctab]'))) { state.scTab = b.getAttribute('data-sctab'); state.scMore = false; again(); window.scrollTo(0, 0); return; }
    if ((b = e.target.closest('[data-scpur]'))) { state.scPurpose = b.getAttribute('data-scpur'); again(); return; }
    if ((b = e.target.closest('[data-scslot]'))) { state.scSlot = b.getAttribute('data-scslot'); state.scMore = false; again(); return; }
    if (e.target.closest('[data-scmore]')) { state.scMore = !state.scMore; again(); return; }
    if ((b = e.target.closest('[data-sckpos]'))) { state.scKw = { pos: b.getAttribute('data-sckpos'), traits: [], conds: (state.scKw || {}).conds || [] }; state.scMore = false; again(); return; }
    if ((b = e.target.closest('[data-sckt]')) || (b = e.target.closest('[data-sckc]'))) { var isT = b.hasAttribute('data-sckt'), arr = state.scKw[isT ? 'traits' : 'conds'], id = b.getAttribute(isT ? 'data-sckt' : 'data-sckc'), ix = arr.indexOf(id); if (ix >= 0) arr.splice(ix, 1); else arr.push(id); again(); return; }
    if (e.target.closest('[data-sckclear]')) { state.scKw.traits = []; state.scKw.conds = []; again(); return; }
    if ((b = e.target.closest('[data-sccdel]'))) { state.scCmp = (state.scCmp || []).filter(function (k) { return k !== b.getAttribute('data-sccdel'); }); if (!state.scCmp.length) state.scCmp = ['-']; again(); return; }
    if ((b = e.target.closest('[data-scpr]'))) { var S = scStore(d), k = b.getAttribute('data-scpr'); if (S.board[k]) { S.board[k].pr = ((S.board[k].pr || 0) + 1) % 4; scSave(d, S); } again(); return; }
    if ((b = e.target.closest('[data-scmv]'))) { scMove(b.getAttribute('data-scmv'), b.getAttribute('data-to')); again(); return; }
    if ((b = e.target.closest('[data-scrm]'))) { var S3 = scStore(d); delete S3.board[b.getAttribute('data-scrm')]; scSave(d, S3); again(); return; }
    if (e.target.closest('select')) return;
    if ((b = e.target.closest('[data-scp]'))) { scOpen(b.getAttribute('data-scp')); return; }
  });
  document.addEventListener('change', function (e) {
    var t = e.target, d = state.data, v = $('view-scout'); if (!d || !v || !t.getAttribute || !v.contains(t)) return;
    if (t.hasAttribute('data-scform')) { var S = scStore(d); S.form = t.value === 'auto' ? null : t.value; scSave(d, S); state.scSlot = null; renderScout(d); }
    else if (t.hasAttribute('data-scrole')) { var S2 = scStore(d); if (t.value) S2.roles[t.getAttribute('data-scrole')] = t.value; else delete S2.roles[t.getAttribute('data-scrole')]; scSave(d, S2); renderScout(d); }
    else if (t.hasAttribute('data-sccadd') && t.value) { state.scCmp = (state.scCmp || []).filter(function (k) { return k !== '-'; }).concat([t.value]).slice(0, 4); renderScout(d); }
  });
