/* Yagobi ⚾ 스카우트 등급 20–80 · 닮은꼴 · 유망주 Top 10 (grade-v1, 패치 ③ C3)
   Baseball's scouting scale on FM's visible attributes only (hidden values and potential are never read).
   - report(d, key, group): the 20–80 card at the top of a scouting player's window. 50 = the average of the same
     position in the scouting pool (shortlist + scout reports + search + our squad), one standard deviation = 10.
     With too few players to compare it falls back to a fixed scale. "장래" adds Yagobi's own age curve.
   - top10(d): the academy's ten best prospects (유소년 › 🏅 유망주 Top 10), ranked by 장래 등급, with last month's
     rank (careerKey 'prosp', one snapshot a month) and the growth line the academy board already keeps (careerKey 'ygrow').
   Worked out only when the window or the tab is opened; nothing runs during a match. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc, num = Y.num;

  // ── tools (attribute groups) ──
  var TOOLS = {
    spd: ['스피드', '가속 · 속도', { Pace: 1, Acceleration: 1 }],
    fin: ['마무리', '마무리 · 침착성', { Finishing: 2, Composure: 1, LongShots: 0.5, OffTheBall: 0.5, Movement: 0.5 }],
    drb: ['드리블', '드리블 · 볼 터치', { Dribbling: 2, FirstTouch: 1, Technique: 1, Agility: 0.5, Flair: 0.5 }],
    pas: ['시야 · 패스', '패스 · 시야 · 판단', { Passing: 2, Vision: 1.5, Decisions: 1, Technique: 0.5, Teamwork: 0.5 }],
    def: ['수비', '태클 · 대인 · 위치 선정', { Tackling: 1.5, Marking: 1.5, Positioning: 1.5, Anticipation: 1, Concentration: 0.5 }],
    air: ['공중볼', '헤딩 · 점프', { Heading: 2, JumpingReach: 2, Strength: 0.5, Bravery: 0.5 }],
    eng: ['활동량', '활동량 · 체력', { WorkRate: 1.5, Stamina: 1.5, NaturalFitness: 0.5, Teamwork: 0.5 }],
    phy: ['피지컬', '몸싸움 · 밸런스', { Strength: 1.5, Balance: 1, Bravery: 0.5, Aggression: 0.5 }],
    ref: ['반사신경', '반사신경 · 1대1', { Reflexes: 2, OneOnOnes: 1.5, Agility: 0.5 }],
    hnd: ['캐칭', '핸들링 · 집중력', { Handling: 2, Concentration: 1 }],
    cmd: ['공중 장악', '공중볼 장악 · 범위 · 소통', { CommandOfArea: 1.5, AerialReach: 1.5, Communication: 1, JumpingReach: 0.5 }],
    gkb: ['발 기술', '킥 · 던지기 · 패스', { Kicking: 1.5, Throwing: 1, Passing: 1, FirstTouch: 0.5 }],
    gkd: ['판단', '위치 선정 · 예측 · 판단', { Positioning: 1.5, Anticipation: 1, Decisions: 1, RushingOut: 1 }]
  };
  // Tools shown for each position group (most important first) and their weight in the overall grade (OFP).
  var BY = {
    GK: [['ref', 3], ['hnd', 2], ['cmd', 2], ['gkd', 2], ['gkb', 1]],
    CB: [['def', 3], ['air', 2.5], ['phy', 1.5], ['spd', 1.5], ['pas', 1], ['eng', 0.5]],
    FB: [['def', 2], ['spd', 2], ['eng', 2], ['pas', 1.5], ['drb', 1], ['phy', 0.5]],
    DM: [['def', 2.5], ['pas', 2], ['eng', 2], ['phy', 1], ['air', 0.5], ['spd', 0.5]],
    CM: [['pas', 3], ['eng', 2], ['drb', 1.5], ['def', 1], ['fin', 0.5], ['phy', 0.5]],
    AM: [['pas', 2.5], ['drb', 2.5], ['fin', 2], ['spd', 1], ['eng', 0.5]],
    W: [['spd', 2.5], ['drb', 2.5], ['pas', 1.5], ['fin', 1.5], ['eng', 1]],
    ST: [['fin', 3], ['spd', 2], ['drb', 1.5], ['air', 1], ['phy', 1], ['pas', 0.5]]
  };
  var SCALE = [[80, '최상급'], [70, '아주 좋음'], [60, '좋음'], [50, '평균'], [40, '평균 아래'], [30, '약점']];
  function scaleWord(g) { for (var i = 0; i < SCALE.length; i++) if (g >= SCALE[i][0] - 2.5) return SCALE[i][1]; return '약점'; }
  function r5(v) { return Math.max(20, Math.min(80, Math.round(v / 5) * 5)); }
  function raw(attrs, tk) { var w = TOOLS[tk][2], s = 0, n = 0; Object.keys(w).forEach(function (a) { var v = attrs[a]; if (v == null || isNaN(v)) return; s += +v * w[a]; n += w[a]; }); return n >= 1.5 ? s / n : null; }
  function fixed(v) { return 20 + (v - 2) * 3.5; }   // 10 → 48, 14 → 62, 18 → 76: used when the pool is too small
  // Years of growth left by age: the gain in grade points Yagobi assumes for a normal development curve.
  function ageGain(age) { if (age == null) return 0; var t = { 15: 18, 16: 17, 17: 15, 18: 13, 19: 11, 20: 9, 21: 7, 22: 5, 23: 3, 24: 2 }; return age <= 15 ? 18 : t[age] || 0; }

  // Reference by position group: mean and spread of each tool over everyone we can compare. Cached per data object.
  var REF = { d: null, g: {} };
  function ref(d, M, group) {
    if (REF.d !== d) { REF.d = d; REF.g = {}; }
    if (REF.g[group]) return REF.g[group];
    var list = (M.all || []).filter(function (x) { return x.attrs && (x.groups || []).indexOf(group) >= 0; }), out = { n: list.length, t: {} };
    (BY[group] || BY.CM).forEach(function (t) {
      var v = list.map(function (x) { return raw(x.attrs, t[0]); }).filter(function (z) { return z != null; });
      if (v.length < 12) { out.t[t[0]] = null; return; }
      var m = v.reduce(function (a, b) { return a + b; }, 0) / v.length, sd = Math.sqrt(v.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / v.length);
      out.t[t[0]] = { m: m, sd: Math.max(1.2, sd) };
    });
    REF.g[group] = out; return out;
  }
  // { tools: [{k, name, sub, now, fut, w}], ofp, fvLo, fvHi, top } or null without attributes.
  function grades(d, M, pl, group) {
    if (!pl || !pl.attrs) return null;
    var R = ref(d, M, group), gain = ageGain(pl.age), tools = [];
    (BY[group] || BY.CM).forEach(function (t) {
      var rv = raw(pl.attrs, t[0]); if (rv == null) return;
      var rf = R.t[t[0]], g = rf ? 50 + 10 * (rv - rf.m) / rf.sd : fixed(rv);
      var tg = gain * (t[0] === 'spd' || t[0] === 'ref' ? 0.6 : 1); if (t[0] === 'spd' && pl.age >= 30) tg = -5;
      tools.push({ k: t[0], name: TOOLS[t[0]][0], sub: TOOLS[t[0]][1], now: r5(g), fut: r5(g + tg), w: t[1], rel: !!rf });
    });
    if (tools.length < 3) return null;
    var tw = tools.reduce(function (a, t) { return a + t.w; }, 0), ofpRaw = tools.reduce(function (a, t) { return a + t.now * t.w; }, 0) / tw, futRaw = tools.reduce(function (a, t) { return a + t.fut * t.w; }, 0) / tw;
    var top = tools.slice().sort(function (a, b) { return b.now - a.now; })[0];
    return { tools: tools, ofp: r5(ofpRaw), fvLo: r5(Math.min(futRaw, ofpRaw + (futRaw - ofpRaw) * 0.6)), fvHi: r5(futRaw), top: top, rel: tools.some(function (t) { return t.rel; }), n: R.n };
  }
  function vec(G) { var o = {}; G.tools.forEach(function (t) { o[t.k] = t.now; }); return o; }

  // ── 닮은꼴: the five players whose tool shape is nearest (our squad and the pool, same position group) ──
  function similar(d, M, pl, group, G, all, pool) {   // sim-up-v1: all = every match (🧬 닮은 선수 찾기), pool = candidates only
    var me = vec(G), out = [];
    (M.all || []).forEach(function (x) {
      if (x.key === pl.key || !x.attrs || (x.groups || []).indexOf(group) < 0 || (pool && x.mine)) return;
      var g2 = grades(d, M, x, group); if (!g2) return; var v = vec(g2), n = 0, diff = 0, ofs = 0;
      Object.keys(me).forEach(function (k) { if (v[k] == null) return; n++; diff += Math.abs(me[k] - v[k]); ofs += v[k] - me[k]; });
      if (n < 3) return;
      var shape = Object.keys(me).reduce(function (a, k) { return v[k] == null ? a : a + Math.abs((me[k] - v[k]) - ofs / n); }, 0) / n;   // same strengths, any level
      out.push({ x: x, g: g2, sim: Math.max(0, Math.round(100 - shape * 2.2 - Math.abs(ofs / n) * 0.8)) });
    });
    out.sort(function (a, b) { return b.sim - a.sim; }); return all ? out : out.slice(0, 5);
  }
  // Our best man in that group (by overall grade), for the tool-by-tool comparison.
  function ourBest(d, M, pl, group) {
    var best = null;
    (M.mine || []).forEach(function (x) { if (x.key === pl.key || !x.attrs || (x.groups || [])[0] !== group) return; var g = grades(d, M, x, group); if (g && (!best || g.ofp > best.g.ofp)) best = { x: x, g: g }; });
    return best;
  }

  // ── the card in the scouting window ──
  // st-one-v1 (⑥, Fable 검수 3): with the scouting list's starter (hint.vs, hint.up = 역할 적합도 gap, the list's '주전보다 +N'
  // and the note's number), the tile and the tool deltas compare with that starter; without it, our best by grade as before ('1순위').
  // ml-eng-v1 (jacob 12-12 '페이블 추천으루', FM Match Lab study 13b): the visible attributes FM27's engine paid most for in each
  // position (27.1, one club's matches, 50,000 random set-ups). Shown folded, never added to the grade.
  var ENG = { GK: ['Agility', 'Reflexes'], CB: ['JumpingReach', 'Acceleration', 'Pace', 'Anticipation'], FB: ['Acceleration', 'Pace', 'Stamina', 'Dribbling'],
    DM: ['Acceleration', 'Pace', 'Stamina'], CM: ['Acceleration', 'Pace', 'Stamina'], AM: ['Pace', 'Acceleration', 'JumpingReach', 'Stamina'], W: ['Pace', 'Acceleration', 'JumpingReach', 'Stamina'],
    ST: ['Pace', 'Acceleration', 'JumpingReach', 'Finishing'] };
  var BOR = { CM: '중앙 미드필더는 따로 실험하지 않아 수비형 미드필더 값을 빌렸어요.', AM: '중앙 공격형은 따로 실험하지 않아 측면 공격형 값을 빌렸어요.' };   // 13b measured GK FB CB DM wide-AM ST only
  function engLine(pl, group) {
    var L = ENG[group], A = pl && pl.attrs; if (!L || !A) return '';
    var ko = function (k) { try { return Y.attrKo ? Y.attrKo(k) : k; } catch (e) { return k; } };
    var cells = L.map(function (k) { var v = A[k]; return '<span><small>' + esc(ko(k)) + '</small><b>' + (v == null || isNaN(v) ? '–' : Math.round(+v)) + '</b></span>'; }).join('');
    return '<details class="ygr-eng"><summary>🔬 FM 엔진이 높게 친 능력치 <small>' + (BOR[group] ? '가까운 자리 기준' : '이 자리') + ' · 앞일수록 큼</small></summary><div class="ygr-ec">' + cells + '</div>'
      + '<p class="ygr-note">' + (BOR[group] ? BOR[group] + ' ' : '') + 'FM27 27.1 엔진 실험(외부 연구, 한 팀 경기 기준)에서 이 자리 선수의 이 능력치를 올렸을 때 결과가 가장 많이 좋아졌어요' + (group === 'ST' ? ' · 골 결정력은 기회보다 골로 이어져요' : '') + '. 등급 계산에는 안 넣어요 · 27.2에서 다시 확인해요.</p></details>';
  }
  function report(d, key, group, hint) {
    var M = Y.scModel(d), pl = (M.all || []).filter(function (x) { return x.key === key; })[0]; if (!pl) return '';
    var G = grades(d, M, pl, group); if (!G) return '';
    var st = null; if (hint && hint.vs && !pl.mine) { var sx = (M.mine || []).filter(function (x) { return x.key === hint.vs.key || x.name === hint.vs.name; })[0]; var sg = sx && sx.attrs && sx.key !== pl.key ? grades(d, M, sx, group) : null; if (sg) st = { x: sx, g: sg, up: hint.up, at: hint.at }; }
    var sim = similar(d, M, pl, group, G), ob = pl.mine ? null : st || ourBest(d, M, pl, group), obv = ob ? vec(ob.g) : null;
    var obn = ob ? esc(Y.lastName ? Y.lastName(ob.x.name) : ob.x.name) : '';
    var pc = function (g) { return ((g - 20) / 60 * 100).toFixed(1); };
    var fv = G.fvLo === G.fvHi ? String(G.fvHi) : G.fvLo + '–' + G.fvHi;
    var kpi = '<div class="ygr-kpi"><span><small>종합 (OFP)</small><b class="a">' + G.ofp + '</b><em>' + scaleWord(G.ofp) + (pl.attrR ? ' · 추정 (FM 범위)' : '') + '</em></span>'
      + '<span><small>장래 (FV)</small><b>' + fv + '</b><em>' + (pl.age != null && pl.age <= 23 ? pl.age + '세 · 성장 여지' : pl.age != null && pl.age >= 30 ? pl.age + '세 · 유지 또는 하락' : '지금과 비슷') + '</em></span>'
      + '<span><small>최고 도구</small><b>' + G.top.now + '</b><em>' + esc(G.top.name) + '</em></span>'
      + (st ? '<span class="ygr-st1"><small>우리 주전 ' + obn + (st.at ? ' (' + esc(st.at) + ')' : '') + '보다</small><b class="' + (st.up >= 3 ? 'up' : st.up <= -3 ? 'dn' : '') + '">' + (Math.abs(st.up) < 1 ? '비슷' : (st.up > 0 ? '+' : '') + st.up) + '</b><em>역할 적합도 · 목록 · 노트와 같은 숫자</em></span>'
        : ob ? '<span><small>우리 1순위와</small><b class="' + (G.ofp > ob.g.ofp ? 'up' : G.ofp < ob.g.ofp ? 'dn' : '') + '">' + (G.ofp - ob.g.ofp > 0 ? '+' : '') + (G.ofp - ob.g.ofp) + '</b><em>' + obn + ' ' + ob.g.ofp + '</em></span>' : '')
      + '</div>';
    var rows = G.tools.map(function (t) {
      var dlt = obv && obv[t.k] != null ? t.now - obv[t.k] : null;
      return '<div class="ygr-row"><b>' + esc(t.name) + '</b><small>' + esc(t.sub) + '</small><span class="ygr-bar"><i class="n" style="width:' + pc(t.now) + '%"></i>' + (t.fut > t.now ? '<i class="f" style="left:' + pc(t.now) + '%;width:' + (pc(t.fut) - pc(t.now)).toFixed(1) + '%"></i><u style="left:' + pc(t.fut) + '%"></u>' : '') + '<em></em></span>'
        + '<strong>' + t.now + '<small> / ' + t.fut + '</small></strong>' + (dlt != null ? '<i class="ygr-d ' + (dlt > 0 ? 'up' : dlt < 0 ? 'dn' : '') + '">' + (dlt > 0 ? '+' + dlt : dlt < 0 ? dlt : '=') + '</i>' : '') + '</div>';
    }).join('');
    var simH = sim.length ? '<div class="ygr-sim"><h5>닮은꼴<small>도구 모양이 비슷한 선수 · 우리 팀과 후보 풀</small></h5><div class="ygr-st hd"><span>선수</span><span>닮음</span><span>나이 · 평점</span><span>종합</span></div>'
      + sim.map(function (s) { var x = s.x; return '<div class="ygr-st"><span><b>' + esc(x.name) + '</b><small>' + esc(x.mine ? '우리 팀' : (x.club || '')) + '</small></span><span class="' + (s.sim >= 85 ? 'hi' : '') + '">' + s.sim + '%</span><span>' + (x.age || '–') + '세 · ' + (x.rating ? num(x.rating, 2) : '–') + '</span><span>' + s.g.ofp + '</span></div>'; }).join('')
      + '<p class="ygr-note">강점의 모양이 닮았다는 뜻이에요. 같은 길을 간다는 예측은 아니에요.</p></div>' : '';
    return '<div class="ygr"><div class="ygr-h"><h4>⚾ 스카우트 등급 20–80</h4><small>' + (G.rel ? '50 = 후보 풀 같은 포지션 평균 (' + G.n + '명) · 10 = 표준편차 1칸' : '비교할 선수가 적어 고정 척도로 매겼어요') + '</small></div>' + kpi
      + '<div class="ygr-body"><div class="ygr-tools"><div class="ygr-leg"><span>현재 <i class="n"></i></span><span>장래 <i class="f"></i> (나이 곡선 · 야고비 추정)</span>' + (ob ? '<span>오른쪽 숫자 = ' + (st ? '주전 ' + obn + '와 등급 차이' : '우리 1순위와 등급 차이') + '</span>' : '') + '</div>' + rows + engLine(pl, group) + '</div>' + simH + '</div></div>';
  }

  // ── 유망주 Top 10 (academy tab) ──
  function xiAvg(d) { var c = (d.squad || []).map(function (x) { return +x.card || 0; }).filter(Boolean).sort(function (a, b) { return b - a; }).slice(0, 11); return c.length ? c.reduce(function (a, b) { return a + b; }, 0) / c.length : null; }
  function cumGain(age, yrs) { var s = 0; for (var i = 0; i < yrs; i++) s += Math.max(0, Math.round(ageGain(age + i) / 5)); return s; }   // ability points (card scale) a year
  function yKey(p) { return p.id != null ? 'id:' + p.id : 'name:' + p.name; }
  var GRP = [['GK', 'GK'], ['CB', 'CB'], ['FB', 'FB'], ['DM', 'DM/CM'], ['AM', 'AM/W'], ['ST', 'ST']];
  function grpOf(p) { var s = String(p.pos || '').toUpperCase(); if (/GK|골키퍼/.test(s)) return 'GK'; if (/ST|스트라|공격수/.test(s)) return 'ST'; if (/AM|W|윙|공격형/.test(s)) return 'AM'; if (/DM|M |M\(|^M|미드/.test(s)) return 'DM'; if (/D \(R|D \(L|WB|풀백|D \(RL/.test(s)) return 'FB'; if (/D/.test(s)) return 'CB'; return { W: 'AM', CM: 'DM' }[p.group] || p.group || 'DM'; }
  function attrGrade(v) { return r5(20 + (v - 1) * 60 / 19); }
  function prospects(d) {
    var A = xiAvg(d), ps = ((d.youth && d.youth.players) || []).filter(function (p) { return p && p.name && p.ovr && !p.borrowed && !(p.firstTeam && !p.onLoan && ((p.share || 0) >= 25 || (p.apps || 0) >= 10 || (p.starts || 0) >= 5)); });
    if (A == null) A = Math.max.apply(null, ps.map(function (p) { return p.ovr; }).concat([60]));
    var gr = function (o) { return 60 + (o - A) * 1.25; };
    return ps.map(function (p) {
      var yrs = Math.max(0, 24 - (p.age || 20)), fut = p.ovr + cumGain(p.age || 20, yrs), need = A - 4, eta = null;
      if (p.ovr >= need) eta = 0; else for (var k = 1; k <= 6; k++) if (p.ovr + cumGain(p.age || 20, k) >= need) { eta = k; break; }
      var best = null; Object.keys(p.attrs || {}).forEach(function (a) { var v = +p.attrs[a]; if (!best || v > best[1]) best = [a, v]; });
      return { p: p, key: yKey(p), fv: r5(gr(fut)), now: r5(gr(p.ovr)), eta: eta, best: best, grp: grpOf(p), fvRaw: gr(fut) + gr(p.ovr) * 0.05 };
    }).sort(function (a, b) { return b.fvRaw - a.fvRaw || (a.p.age || 0) - (b.p.age || 0); });
  }
  function snap(d, list) {   // one rank snapshot a month; returns last month's ranks
    var K = Y.careerKey(d, 'prosp'), S = Y.loadJson(K, null); if (!S || typeof S !== 'object' || !S.m) S = { m: {} };
    var mon = String(d.gameDate || '').slice(0, 7); if (!mon) return {};
    var ks = Object.keys(S.m).sort(), prevK = ks.filter(function (k) { return k < mon; }).pop();
    if (!S.m[mon] && !Y.matchOn()) { S.m[mon] = list.slice(0, 20).map(function (x) { return x.key; }); ks.push(mon); while (ks.length > 13) delete S.m[ks.shift()]; Y.saveJson(K, S); }
    var out = {}; if (prevK) S.m[prevK].forEach(function (k, i) { out[k] = i + 1; }); out._has = !!prevK; return out;
  }
  function spark(d, p) {
    var G = Y.loadJson(Y.careerKey(d, 'ygrow'), null), k = yKey(p), v = [];
    if (G && G.m) Object.keys(G.m).sort().forEach(function (mn) { var x = G.m[mn][k]; if (x) v.push(+x[0]); });
    if (!v.length || v[v.length - 1] !== p.ovr) v.push(p.ovr); if (v.length < 2) v.unshift(p.prev != null ? p.prev : p.ovr);
    v = v.slice(-12); var mn = Math.min.apply(null, v) - 1, mx = Math.max.apply(null, v) + 1, w = 96, h = 22, up = v[v.length - 1] > v[0];
    return '<svg class="ygp-sp' + (up ? ' up' : '') + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none"><polyline points="' + v.map(function (z, i) { return (i * w / (v.length - 1)).toFixed(1) + ',' + (h - 2 - (z - mn) / (mx - mn) * (h - 4)).toFixed(1); }).join(' ') + '"/></svg>';
  }
  var TAB = { all: '전체', loan: '임대 중', u18: 'U18' };
  function top10(d) {
    css();
    var all = prospects(d); if (!all.length) return '<div class="card"><h3>🏅 유망주 Top 10</h3><p class="empty">유소년 선수 목록을 아직 읽지 못했어요. 게임에서 하루가 지나면 채워져요.</p></div>';
    var prev = snap(d, all), f = Y.state && Y.state.ygpTab || 'all';
    all.forEach(function (x, i) { x.rank = i + 1; var pr = prev[x.key]; x.mv = !prev._has ? null : pr ? pr - x.rank : 'new'; });
    var list = all.filter(function (x) { return f === 'loan' ? x.p.onLoan : f === 'u18' ? (x.p.age || 99) <= 18 : true; }).slice(0, 10);
    var ak = Y.attrKo || function (a) { return a; };
    var rows = list.map(function (x, i) {
      var p = x.p, mv = x.mv == null ? '<i class="mv"></i>' : x.mv === 'new' ? '<i class="mv nw">NEW</i>' : x.mv > 0 ? '<i class="mv up">▲' + x.mv + '</i>' : x.mv < 0 ? '<i class="mv dn">▼' + (-x.mv) + '</i>' : '<i class="mv">–</i>';
      var where = p.onLoan ? '임대 · ' + (p.loanClub || '') : (p.team || (p.firstTeam ? '1군' : '')) + (p.injured ? ' · 부상' : '');
      return '<div class="ygp-r' + (i === 0 ? ' first' : '') + '" data-ynote="' + esc(x.key) + '"><span class="rk">' + x.rank + '</span>' + mv + '<b class="nm">' + esc(p.name) + '</b><span>' + esc(GRP.filter(function (g) { return g[0] === x.grp; })[0][1]) + '</span><span class="num">' + (p.age || '–') + '</span>'
        + '<span class="wh">' + esc(where || '–') + '</span><span class="bt">' + (x.best ? esc(ak(x.best[0])) + ' <b>' + attrGrade(x.best[1]) + '</b>' : '–') + '</span><span class="fv' + (x.fv >= 60 ? ' a' : '') + '">' + x.fv + '</span><span class="num">' + (x.eta === 0 ? '지금' : x.eta ? x.eta + '년' : '3년+') + '</span>' + spark(d, p) + '</div>';
    }).join('');
    var grpN = GRP.map(function (g) { var L = all.slice(0, 20).filter(function (x) { return x.grp === g[0]; }); return '<div class="ygp-g"><span>' + g[1] + '</span><span class="sq">' + L.slice(0, 6).map(function (x) { return '<i class="' + (x.fv >= 55 ? 'a' : '') + '"></i>'; }).join('') + '</span><small>' + L.length + '명</small></div>'; }).join('');
    var risers = all.filter(function (x) { return typeof x.mv === 'number' && x.mv !== 0; }).sort(function (a, b) { return Math.abs(b.mv) - Math.abs(a.mv); }).slice(0, 3);
    var loans = all.filter(function (x) { return x.p.onLoan; }).slice(0, 5);
    var side = '<div class="ygp-side"><h5>포지션별 (상위 20명)</h5>' + grpN + '<p class="ygp-leg"><i class="a"></i>장래 55+ <i></i>45–50</p>'
      + (risers.length ? '<h5>지난달보다</h5>' + risers.map(function (x) { return '<div class="ygp-l"><b>' + esc(x.p.name) + '</b><span class="' + (x.mv > 0 ? 'up' : 'dn') + '">' + (x.mv > 0 ? '▲' + x.mv : '▼' + (-x.mv)) + ' → ' + x.rank + '위</span></div>'; }).join('') : '')
      + (loans.length ? '<h5>임대 중<small>경기 · 평점</small></h5>' + loans.map(function (x) { var p = x.p; return '<div class="ygp-l"><b>' + esc(p.name) + '</b><span>' + esc(p.loanClub || '') + '</span><span class="num">' + (p.loanApps != null ? p.loanApps : '–') + ' · <b class="' + (p.loanRating >= 7 ? 'up' : p.loanRating && p.loanRating < 6.7 ? 'dn' : '') + '">' + (p.loanRating ? num(p.loanRating, 2) : '–') + '</b></span></div>'; }).join('') : '')
      + '</div>';
    return '<div class="card ygp"><div class="ygp-h"><h3>🏅 유망주 Top 10<small>유소년 + 임대 · 매달 순위 기록 · 장래 등급 순</small></h3><div class="ygp-tabs">' + Object.keys(TAB).map(function (k) { return '<button type="button" data-ygp="' + k + '" class="' + (f === k ? 'on' : '') + '">' + TAB[k] + '</button>'; }).join('') + '</div></div>'
      + '<div class="ygp-body"><div class="ygp-list"><div class="ygp-r hd"><span>#</span><i></i><b>선수</b><span>포지션</span><span>나이</span><span>있는 곳</span><span class="bt">최고 도구</span><span>장래</span><span>1군 예상</span><span>성장</span></div>' + (rows || '<p class="empty">이 조건의 선수가 없어요.</p>') + '</div>' + side + '</div>'
      + '<p class="ygp-foot">장래 = 지금 능력에 나이 곡선을 더해 1군 주전 평균을 60으로 매긴 등급(야고비 추정, 잠재력 값은 안 읽어요) · 1군 예상 = 주전 평균에 닿는 데 걸릴 해 · 선수를 누르면 노트가 열려요</p></div>';
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-ygp]'); if (!b) return; if (Y.state) Y.state.ygpTab = b.getAttribute('data-ygp'); try { Y.rerender && Y.rerender(); } catch (x) { } });

  function css() {
    if (document.getElementById('ygr-css')) return;
    var s = document.createElement('style'); s.id = 'ygr-css';
    s.textContent = ''
      + '.ygr{margin:4px 0 14px;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--bg2)}'
      + '.ygr-h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.ygr-h h4{margin:0;font-size:14px}.ygr-h small{color:var(--faint);font-size:11.5px}'
      + '.ygr-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));margin:10px 0 8px;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}'
      + '.ygr-kpi span{padding:8px 10px;border-left:1px solid var(--hair)}.ygr-kpi span:first-child{border-left:0;padding-left:0}'
      + '.ygr-kpi small{display:block;color:var(--muted);font-size:11px;font-weight:700}.ygr-kpi b{display:block;font-size:24px;line-height:1.15;font-weight:900}.ygr-kpi b.a{color:var(--acc)}.ygr-kpi b.up{color:var(--good,var(--uic5_14_1, #3fbf7f))}.ygr-kpi b.dn{color:var(--bad,var(--uic1_13_2, #e5604f))}.ygr-kpi em{font-style:normal;color:var(--faint);font-size:11px}'
      + '.ygr-body{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:18px}'
      + '.ygr-leg{display:flex;gap:12px;flex-wrap:wrap;color:var(--faint);font-size:11px;margin-bottom:4px}.ygr-leg i{display:inline-block;width:14px;height:6px;border-radius:3px;vertical-align:1px}.ygr-leg i.n{background:var(--acc)}.ygr-leg i.f{background:rgba(var(--acc-rgb),.3)}'
      + '.ygr-row{display:grid;grid-template-columns:96px 1fr 62px 30px;grid-template-rows:auto auto;column-gap:10px;align-items:center;padding:5px 0;border-bottom:1px solid var(--hair)}'
      + '.ygr-row>b{font-size:13px}.ygr-row>small{grid-row:2;grid-column:1/2;color:var(--faint);font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.ygr-bar{grid-row:1/3;grid-column:2;position:relative;height:8px;border-radius:4px;background:var(--soft)}.ygr-bar i{position:absolute;top:0;bottom:0;left:0;border-radius:4px}.ygr-bar i.n{background:var(--acc)}.ygr-bar i.f{background:rgba(var(--acc-rgb),.3);border-radius:0 4px 4px 0}'
      + '.ygr-bar u{position:absolute;top:-3px;width:10px;height:10px;margin-left:-5px;border:2px solid var(--acc);border-radius:50%;background:var(--panel);box-sizing:border-box;top:-1px}.ygr-bar em{position:absolute;left:50%;top:-4px;bottom:-4px;width:1px;background:var(--muted);opacity:.55}'
      + '.ygr-row strong{grid-row:1/3;grid-column:3;text-align:right;font-size:17px;font-weight:900}.ygr-row strong small{font-size:11px;color:var(--faint);font-weight:700}'
      + '.ygr-d{grid-row:1/3;grid-column:4;font-style:normal;text-align:right;font-size:12px;font-weight:800;color:var(--muted)}.ygr-d.up{color:var(--good,var(--uic5_14_1, #3fbf7f))}.ygr-d.dn{color:var(--bad,var(--uic1_13_2, #e5604f))}'
      + '.ygr-sim h5,.ygp-side h5{margin:0 0 4px;font-size:12px;color:var(--muted);display:flex;gap:8px;align-items:baseline}.ygr-sim h5 small,.ygp-side h5 small{font-weight:600;color:var(--faint);font-size:10.5px}'
      + '.ygr-st{display:grid;grid-template-columns:minmax(0,1fr) 46px 86px 36px;gap:8px;align-items:center;padding:4px 0;border-bottom:1px solid var(--hair);font-size:12.5px}.ygr-st span:first-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ygr-st span:not(:first-child){text-align:right;font-variant-numeric:tabular-nums}'
      + '.ygr-st b{display:inline;margin-right:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ygr-st small{color:var(--faint);font-size:10.5px}.ygr-st .hi{color:var(--acc);font-weight:800}.ygr-st.hd{color:var(--faint);font-size:10.5px;font-weight:700;padding-top:0}'
      + '.ygr-note,.ygp-foot{margin:6px 0 0;color:var(--faint);font-size:11px}'
      + '.ygr-eng{margin-top:8px;border-top:1px solid var(--line,rgba(255,255,255,.08));padding-top:6px}.ygr-eng>summary{cursor:pointer;font-size:12px;font-weight:700;color:var(--muted)}.ygr-eng>summary small{font-weight:500;color:var(--faint);margin-left:6px}.ygr-ec{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.ygr-ec span{display:flex;align-items:baseline;gap:6px;background:var(--soft,rgba(255,255,255,.05));border-radius:7px;padding:3px 9px;font-size:12px}.ygr-ec small{color:var(--muted)}.ygr-ec b{font-variant-numeric:tabular-nums}'
      + '.ygp-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.ygp-h h3{margin:0;flex:1}.ygp-tabs{display:flex;gap:4px}.ygp-tabs button{padding:4px 11px;border-radius:7px;border:1px solid var(--line);background:none;color:var(--muted);font:inherit;font-size:12px;font-weight:700;cursor:pointer}.ygp-tabs button.on{color:var(--ink);border-color:rgba(var(--acc-rgb),.8);background:rgba(var(--acc-rgb),.12)}'
      + '.ygp-body{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:20px;margin-top:10px}'
      + '.ygp-r{display:grid;grid-template-columns:26px 40px minmax(110px,1.3fr) 54px 36px minmax(90px,1.2fr) minmax(80px,1fr) 40px 54px 96px;gap:8px;align-items:center;padding:7px 6px;border-bottom:1px solid var(--hair);font-size:13px;cursor:pointer}'
      + '.ygp-r:not(.hd):hover{background:var(--soft)}.ygp-r.first{box-shadow:inset 3px 0 0 var(--acc)}.ygp-r.hd{cursor:default;color:var(--faint);font-size:11px;font-weight:700;padding-top:0}'
      + '.ygp-r .rk{color:var(--muted);font-weight:700}.ygp-r.first .rk{color:var(--ink)}.ygp-r .nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ygp-r .num{text-align:right;font-variant-numeric:tabular-nums}.ygp-r .wh,.ygp-r .bt{color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ygp-r .bt b{color:var(--ink)}'
      + '.ygp-r .fv{text-align:right;font-size:18px;font-weight:900}.ygp-r .fv.a{color:var(--acc)}.ygp-r .mv{font-style:normal;font-size:11px;font-weight:800;color:var(--faint)}.ygp-r .mv.up,.ygp-l .up{color:var(--good,var(--uic5_14_1, #3fbf7f))}.ygp-r .mv.dn,.ygp-l .dn{color:var(--bad,var(--uic1_13_2, #e5604f))}.ygp-r .mv.nw{color:var(--acc)}'
      + '.ygp-sp{width:96px;height:22px}.ygp-sp polyline{fill:none;stroke:var(--muted);stroke-width:1.6;vector-effect:non-scaling-stroke}.ygp-sp.up polyline{stroke:var(--acc)}'
      + '.ygp-side{border-left:1px solid var(--line);padding-left:16px;display:flex;flex-direction:column;gap:4px}.ygp-side h5{margin-top:8px}.ygp-side h5:first-child{margin-top:0}'
      + '.ygp-g{display:grid;grid-template-columns:54px 1fr 34px;align-items:center;font-size:12px;padding:2px 0}.ygp-g small{text-align:right;color:var(--faint)}.ygp-g .sq{display:flex;gap:3px}.ygp-g .sq i,.ygp-leg i{display:inline-block;width:14px;height:10px;border-radius:2px;background:var(--line)}.ygp-g .sq i.a,.ygp-leg i.a{background:var(--acc)}'
      + '.ygp-leg{margin:2px 0 0;color:var(--faint);font-size:10.5px}.ygp-leg i{margin:0 4px 0 8px;vertical-align:-1px}.ygp-leg i:first-child{margin-left:0}'
      + '.ygp-l{display:flex;gap:8px;align-items:baseline;font-size:12px;padding:3px 0;border-bottom:1px solid var(--hair)}.ygp-l b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ygp-l span{color:var(--muted);white-space:nowrap}.ygp-l .num b{flex:none}'
      + '@media (max-width:1280px){.ygp-body,.ygr-body{grid-template-columns:1fr}.ygp-side{border-left:0;padding-left:0;border-top:1px solid var(--line);padding-top:8px}.ygp-r{grid-template-columns:24px 36px minmax(100px,1.3fr) 48px 32px minmax(70px,1fr) 40px 50px 70px}.ygp-r .bt{display:none}.ygp-sp{width:70px}}';
    document.head.appendChild(s);
  }
  Y.mods.grade = { report: function (d, key, group, hint) { css(); return report(d, key, group, hint); }, top10: top10, grades: grades, prospects: prospects,
    simAll: function (d, M, pl, group) { var G = grades(d, M, pl, group); return G ? similar(d, M, pl, group, G, true, true) : []; } };   // sim-up-v1: 🧬 닮은 선수 찾기 (mod-scup.js) reads the same 닮은꼴
})();
