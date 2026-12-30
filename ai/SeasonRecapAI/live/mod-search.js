/* Yagobi v5.17 — 🔎 새 검색 엔진 (스카우팅 · 키워드로 찾기).
   Every chip cycles off → 선호 → 필수. 필수 = a filter (a player who misses it is out), 선호 = it adds to the score.
   Play styles score from visible attributes only; conditions read what the game shows on the shortlist
   (age, value range, wage, contract, height, league, nationality, minutes, rating). Each result says why it fits.
   Searches can be saved as presets per career, results go to 비교 or to the 영입 보드, and the 필수 conditions can
   be applied to 추천 순위 too, so the two tabs share one engine. Nothing hidden (CA/PA) and no star ratings. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc, S = Y.state;

  function M$(n) { n = +n || 0; if (Y.money) return Y.money(n); return n >= 1e6 ? '£' + (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n > 0 ? '£' + Math.round(n / 1e3) + 'K' : '£0'; }
  function cm(pl) { var m = String(pl.raw.height || '').match(/(\d{3})/); return m ? +m[1] : null; }
  function vMax(pl) { var b = Y.parseMoney(pl.raw.valueMax), a = Y.parseMoney(pl.raw.valueMin); return b != null ? b : a; }
  // money-twice-v1: limits and budget are raw £, the value text can be won
  function vRate() { return Y.moneyRate && Y.moneyRate() || 1; }
  function vMin(pl) { var a = Y.parseMoney(pl.raw.valueMin), b = Y.parseMoney(pl.raw.valueMax); var v = a != null ? a : b; return v == null ? v : v / vRate(); }
  function normLg(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9가-힣]/g, ''); }

  // [id, label, test(r, ctx) → true | false | null (unknown), hint]
  var CONDS = [
    ['u19', '원석 (19세 이하)', function (r) { return r.pl.age ? r.pl.age <= 19 : null; }],
    ['u21', '유망주 (21세 이하)', function (r) { return r.pl.age ? r.pl.age <= 21 : null; }],
    ['u23', '23세 이하', function (r) { return r.pl.age ? r.pl.age <= 23 : null; }],
    ['prime', '전성기 (24~29세)', function (r) { var a = r.pl.age; return a ? a >= 24 && a <= 29 : null; }],
    ['veteran', '베테랑 (30세 이상)', function (r) { return r.pl.age ? r.pl.age >= 30 : null; }],
    ['grow', '성장 여지 큼', function (r) { return r.ev.comps.grow >= 75; }, '나이와 지금 능력치로 본 성장 여지'],
    ['bargain', '몸값 싼 편', function (r) { return r.ev.comps.val >= 60; }, '보이는 능력치에 비해 몸값이 싸요'],
    ['under', '🔍 저평가', function (r) { return r.ev.under ? true : window.YG.mods.dbuy ? false : null; }, '실력은 이 자리 상위인데 FM 몸값은 하위 · xG보다 덜 넣은 공격수 (🎯 추천의 \'🔍 저평가만\'과 같은 기준)'],
    ['budget', '남은 예산 안', function (r, c) { var v = vMin(r.pl); return v == null || !c.budget ? null : v <= c.budget; }, '몸값 범위의 아래쪽이 남은 이적 예산 안'],
    ['wageok', '주급 여유 안', function (r, c) { var w = r.pl.wage; return w == null || !c.wageLeft ? null : w <= c.wageLeft; }, '지금 주급이 우리 주급 여유보다 적어요'],
    ['expiring', '계약 12개월 이하', function (r) { var m = r.pl.months; return m == null ? null : m >= 0 && m <= 12; }],
    ['free', '지금 사전 계약 가능', function (r, c) { return r.pl.months == null ? null : Y.scPreNow(c.d, r.pl); }, '해외 구단은 계약 끝 6개월 전부터, 잉글랜드 구단끼리는 마지막 한 달부터 (추정)'],
    ['proven', '검증된 실전파', function (r) { return r.pl.minutes >= 1800 && (r.pl.rating || 0) >= 7; }, '1,800분 이상 · 평점 7.0 이상'],
    ['rated', '평점 7.0 이상', function (r) { return r.pl.rating ? r.pl.rating >= 7 : null; }],
    ['regular', '주전급 출전 (1,800분+)', function (r) { return r.pl.minutes >= 1800; }],
    ['lowmin', '출전 적음 (900분 미만)', function (r) { return r.pl.minutes < 900; }, '뛰지 못해 이적에 마음이 열려 있을 수 있어요'],
    ['tall', '장신 (185cm 이상)', function (r) { var h = cm(r.pl); return h == null ? null : h >= 185; }],
    ['short', '단신 (175cm 이하)', function (r) { var h = cm(r.pl); return h == null ? null : h <= 175; }],
    ['samelg', '같은 리그', function (r, c) { var l = normLg(r.pl.raw.division); return !l || !c.ourLg ? null : l === c.ourLg; }, '우리와 같은 리그에서 뛰어요 · 적응이 빨라요'],
    ['local', '우리 나라 선수', function (r, c) { var n = r.pl.raw.nation; return !n || !c.home ? null : n === c.home; }, '스쿼드에서 가장 많은 국적과 같아요'],
    ['hg', '홈그로운', function (r) { var h = r.pl.raw.homeGrown; return h == null ? null : !!h && !/아니|no/i.test(String(h)); }]
  ];
  // Things a scout would ask for that the game does not show us yet. Kept visible so the user knows.
  var LATER = [['foot', '주발'], ['injury', '부상 없음'], ['lang', '언어'], ['permit', 'EU · 워크퍼밋'], ['loan', '임대 가능'], ['level', '리그 수준']];
  var VALUES = [0, 1e6, 3e6, 5e6, 10e6, 20e6, 40e6], WAGES = [0, 5e3, 10e3, 20e3, 40e3, 80e3];
  // v5.19: where the players come from is now the scouting screen's shared 출처 bar (📋 🔭 🔍 📼, app.js scSrcBar),
  // so 추천 순위 · 후보 풀 · 키워드 · 말로 찾기 all search the same pool. The old scope row stays empty.
  var SCOPES = [];

  function Q() {
    var q = S.scQ;
    if (!q) { var old = S.scKw || {}; q = S.scQ = { pos: old.pos || 'ST', t: {}, c: {}, vmax: 0, wmax: 0, nat: '', scope: 'list', rank: false }; (old.traits || []).forEach(function (k) { q.t[k] = 'p'; }); (old.conds || []).forEach(function (k) { q.c[k] = 'm'; }); }
    return q;
  }
  function ctx(d, M) {
    var mk = d.market || {}, nat = {}, home = '', best = 0;
    (d.squad || []).forEach(function (p) { if (p.nation) nat[p.nation] = (nat[p.nation] || 0) + (p.minutes || 1); });
    Object.keys(nat).forEach(function (k) { if (nat[k] > best) { best = nat[k]; home = k; } });
    return { d: d, M: M, budget: +mk.transferBudgetRaw || 0, wageLeft: +mk.wageLeftRaw || 0, ourLg: normLg(d.division), home: home || d.nation || '' };
  }
  function condOf(id) { return CONDS.filter(function (c) { return c[0] === id; })[0]; }
  function traitsFor(pos) { return Y.SC_TRAITS.filter(function (t) { return t[2] === pos || t[2] === 'ALL'; }); }

  function pool(d, M, q) {
    var L = M.list;
    return L.filter(function (x) { return x.groups.indexOf(q.pos) >= 0; });
  }

  // One player against the whole query: null when a 필수 fails, else the score and the why-chips.
  function judge(d, M, pl, q, C, purpose) {
    var Bs = Y.scBest ? Y.scBest(d, purpose) : null, bs = Bs && Bs[pl.key + '|' + q.pos];   // sc-one-v1: same grade as 🎯 추천 when he fits a spot of this group
    var ev = bs ? bs.ev : Y.scEval(d, M, pl, q.pos, null, purpose === 'value' ? 'now' : purpose), r = { pl: pl, ev: ev, why: [], miss: [], sc: [] };
    var tr = traitsFor(q.pos).filter(function (t) { return q.t[t[0]]; }), w = 0, acc = 0, lo = 101;
    for (var i = 0; i < tr.length; i++) {
      var t = tr[i], s = Y.scTrait(M, pl, t, q.pos), must = q.t[t[0]] === 'm';
      r.sc.push([t, s]);
      if (s == null) { if (must) return null; continue; }
      if (must && s < 60) return null;
      var wt = must ? 1.5 : 1; acc += s * wt; w += wt; lo = Math.min(lo, s);
      if (s >= 65) r.why.push(['t', t[1] + ' ' + s]); else if (s < 50) r.miss.push(t[1] + ' ' + s);
    }
    var base = !tr.length ? ev.total : !w ? null : Math.round(0.6 * acc / w + 0.4 * lo);
    if (base == null) return null;
    var prefs = 0, hits = 0;
    for (var k in q.c) {
      var c = condOf(k); if (!c) continue;
      var ok = c[2](r, C), must2 = q.c[k] === 'm';
      if (must2 && ok !== true) return null;
      if (!must2) { prefs++; if (ok === true) hits++; }
      if (ok === true) r.why.push(['c', c[1]]); else if (!must2 && ok === false) r.miss.push(c[1]);
    }
    if (q.vmax) { var v = vMin(pl); if (v == null || v > q.vmax) return null; r.why.push(['c', '몸값 ' + M$(q.vmax) + ' 이하']); }
    if (q.wmax) { if (pl.wage == null || pl.wage > q.wmax) return null; r.why.push(['c', '주급 ' + M$(q.wmax) + ' 이하']); }
    if (q.nat) { if (pl.raw.nation !== q.nat) return null; r.why.push(['c', q.nat]); }
    r.base = base; r.score = prefs ? Math.round(base * 0.85 + 15 * hits / prefs) : base; r.prefHit = hits; r.prefN = prefs;
    if (!tr.length) { Y.scTraitsOf(M, pl, q.pos, 65).slice(0, 2).forEach(function (x) { r.why.unshift(['t', x.t[1] + ' ' + x.s]); }); }
    return r;
  }
  function run(d, M, q) {
    var C = ctx(d, M), purpose = S.scPurpose || 'now';
    // rc-nosale-v1 (PC 베네치아 12-09: 비서 추천 1위 Simeone '매각 불가'): men we cannot buy (매각 불가) or use soon (부상 30일+) go after
    // the rest, as in scouting's 추천 tab (scBlocked) — same rule for the keyword search and 비서 추천
    var bl = function (r) { return Y.scBlocked && Y.scBlocked(r.pl) ? 1 : 0; };
    return pool(d, M, q).map(function (pl) { return judge(d, M, pl, q, C, purpose); }).filter(Boolean).sort(function (a, b) { return bl(a) - bl(b) || b.score - a.score; });
  }
  // For 추천 순위: does a ranked row pass the 필수 parts that are not about one position (age, money, contract…)?
  function passMust(d, row) {
    var q = S.scQ; if (!q || !q.rank) return true;
    var C = ctx(d, null), r = { pl: row.pl, ev: row.ev };
    for (var k in q.c) { if (q.c[k] !== 'm') continue; var c = condOf(k); if (c && c[2](r, C) !== true) return false; }
    if (q.vmax) { var v = vMin(row.pl); if (v == null || v > q.vmax) return false; }
    if (q.wmax && (row.pl.wage == null || row.pl.wage > q.wmax)) return false;
    if (q.nat && row.pl.raw.nation !== q.nat) return false;
    return true;
  }
  function mustCount(q) { q = q || S.scQ; if (!q) return 0; var n = Object.keys(q.c).filter(function (k) { return q.c[k] === 'm'; }).length; return n + (q.vmax ? 1 : 0) + (q.wmax ? 1 : 0) + (q.nat ? 1 : 0); }
  function rankBanner() {
    var q = S.scQ, n = mustCount(q); if (!q || !q.rank || !n) return '';
    return '<div class="sq-rankon">🔑 검색 엔진의 필수 조건 ' + n + '개를 적용 중이에요<button type="button" class="ghost" data-sqrankoff>끄기</button></div>';
  }

  function presetKey(d) { return Y.careerKey(d, 'scsearch'); }
  function presets(d) { return Y.loadJson(presetKey(d), []) || []; }
  function presetName(q) {
    var t = traitsFor(q.pos).filter(function (x) { return q.t[x[0]]; }).map(function (x) { return x[1]; }), c = Object.keys(q.c).map(function (k) { var x = condOf(k); return x ? x[1].replace(/ \(.*\)/, '') : ''; }).filter(Boolean);
    return [Y.SC_GKO[q.pos] || q.pos].concat(t.slice(0, 2), c.slice(0, 1)).join(' · ');
  }

  function chip(id, label, st, attr, hint) {
    return '<button type="button" class="sq-chip ' + (st === 'm' ? 'm' : st === 'p' ? 'p' : '') + '" ' + attr + '="' + esc(id) + '" title="' + esc((hint ? hint + ' · ' : '') + '누를 때마다: 끔 → 선호 → 필수') + '">' + (st === 'm' ? '<i>필수</i>' : st === 'p' ? '<i>선호</i>' : '') + esc(label) + '</button>';
  }
  function sel(attr, list, cur, fmt, none) { return '<select ' + attr + '>' + list.map(function (v) { return '<option value="' + esc(String(v)) + '"' + (String(cur) === String(v) ? ' selected' : '') + '>' + (v ? esc(fmt(v)) : none) + '</option>'; }).join('') + '</select>'; }

  function kwTab(d, M) {
    var q = Q(), rows = run(d, M, q), C = ctx(d, M), cmp = S.scCmp || [], st = S.scS || Y.scStore(d), board = st.board || {};
    var tr = traitsFor(q.pos), nats = {}; M.list.forEach(function (x) { if (x.raw.nation) nats[x.raw.nation] = 1; });
    var anyOn = Object.keys(q.t).length || Object.keys(q.c).length || q.vmax || q.wmax || q.nat, P = presets(d);
    var left = '<div class="card sq"><h3>🔑 어떤 선수를 찾으세요?<small>칩을 누를 때마다 끔 → 선호 → 필수</small></h3>'
      + (function () { try { return Y.mods.ai && Y.mods.ai.searchBox ? Y.mods.ai.searchBox(d) : ''; } catch (e) { return ''; } })() // v5.18: search in words
      + '<div class="sq-scope">' + SCOPES.map(function (s) { var off = s[0] === 'search'; return '<button type="button" class="' + (q.scope === s[0] ? 'on' : '') + (off ? ' dis' : '') + '"' + (off ? ' disabled title="게임의 선수 검색 화면은 아직 못 읽어요 · PC에서 확인 중"' : ' data-sqscope="' + s[0] + '"') + '>' + s[1] + (off ? ' <small>준비 중</small>' : '') + '</button>'; }).join('') + '</div>'
      + (P.length ? '<div class="sq-presets"><small>저장한 검색</small>' + P.map(function (p, i) { return '<span><button type="button" data-sqload="' + i + '">' + esc(p.name) + '</button><button type="button" class="x" data-sqdel="' + i + '" title="지우기">×</button></span>'; }).join('') + '</div>' : '')
      + '<div class="seg small sc-pos">' + Y.SC_POSN.filter(function (p) { return p[0] !== 'ALL'; }).map(function (p) { return '<button type="button" data-sqpos="' + p[0] + '" class="' + (q.pos === p[0] ? 'on' : '') + '">' + p[1] + '</button>'; }).join('') + '</div>'
      + '<div class="sq-legend"><span class="sq-chip p"><i>선호</i>점수에 더해요</span><span class="sq-chip m"><i>필수</i>안 맞으면 빼요</span></div>'
      + '<h4 class="sc-h4">플레이 스타일</h4><div class="sc-chips">' + tr.filter(function (t) { return t[2] !== 'ALL'; }).map(function (t) { return chip(t[0], t[1], q.t[t[0]], 'data-sqt', t[3]); }).join('') + '</div>'
      + '<h4 class="sc-h4">공통 특성</h4><div class="sc-chips">' + tr.filter(function (t) { return t[2] === 'ALL'; }).map(function (t) { return chip(t[0], t[1], q.t[t[0]], 'data-sqt', t[3]); }).join('') + '</div>'
      + '<h4 class="sc-h4">나이 · 계약 · 출전</h4><div class="sc-chips">' + CONDS.filter(function (c) { return /^(u19|u21|u23|prime|veteran|expiring|free|lowmin|regular|proven|rated)$/.test(c[0]); }).map(function (c) { return chip(c[0], c[1], q.c[c[0]], 'data-sqc', c[3]); }).join('') + '</div>'
      + '<h4 class="sc-h4">돈 · 몸 · 출신</h4><div class="sc-chips">' + CONDS.filter(function (c) { return /^(budget|wageok|bargain|grow|tall|short|samelg|local|hg)$/.test(c[0]); }).map(function (c) { return chip(c[0], c[1], q.c[c[0]], 'data-sqc', c[3]); }).join('') + '</div>'
      + '<div class="sq-sel"><label>몸값 최대' + sel('data-sqv', VALUES, q.vmax, M$, '제한 없음') + '</label><label>주급 최대' + sel('data-sqw', WAGES, q.wmax, function (v) { return M$(v) + '/주'; }, '제한 없음') + '</label><label>국적' + sel('data-sqn', [''].concat(Object.keys(nats).sort()), q.nat, function (v) { return v; }, '모두') + '</label></div>'
      + '<h4 class="sc-h4">게임에서 아직 못 읽는 조건</h4><div class="sc-chips">' + LATER.map(function (x) { return '<button type="button" class="sq-chip dis" disabled title="게임 화면에서 아직 못 읽어요 · 읽을 수 있게 되면 켜져요">' + esc(x[1]) + '</button>'; }).join('') + '</div>'
      + '<div class="sq-foot">' + (anyOn ? '<button type="button" class="ghost" data-sqsave>💾 이 검색 저장</button><button type="button" class="ghost" data-sqclear>모두 지우기</button>' : '')
      + '<label class="sq-rk"><input type="checkbox" data-sqrank' + (q.rank ? ' checked' : '') + '> 필수 조건을 추천 순위에도 적용</label></div></div>';
    var more = S.scMore, shown = more ? rows : rows.slice(0, 8), total = pool(d, M, q).length;
    var right = '<div class="card"><h3>🎯 찾은 선수<small>' + rows.length + ' / ' + total + '명 · ' + (anyOn ? '조건에 맞춘 점수 순' : '종합 점수 순') + '</small></h3>'
      + (rows.length ? shown.map(function (r, i) {
        var pl = r.pl, b = board[pl.key], inCmp = cmp.indexOf(pl.key) >= 0, stg = b ? Y.SC_STAGES.filter(function (s) { return s[0] === b.st; })[0] : null;
        return '<div class="sc-row kw sq-row" data-scp="' + esc(pl.key) + '"><b class="sc-no">' + (i + 1) + '</b>' + Y.scFace(pl, 'face') + '<div class="sc-who"><b>' + esc(pl.name) + (pl.clubId != null ? Y.clubLogo(pl.clubId) : '') + (Y.scSrcBadges && pl.src ? Y.scSrcBadges(pl) : '') + '</b><small>' + Y.scSub(pl) + (cm(pl) ? ' · ' + cm(pl) + 'cm' : '') + '</small>'
          + '<span class="sq-why">' + r.why.slice(0, 5).map(function (w) { return '<em class="' + w[0] + '">' + (w[0] === 'c' ? '✓ ' : '') + esc(w[1]) + '</em>'; }).join('') + r.miss.slice(0, 2).map(function (m) { return '<em class="x">✗ ' + esc(m) + '</em>'; }).join('') + '</span></div>'
          + '<div class="sc-num"><small>' + (pl.rating ? '평점 ' + Y.num(pl.rating, 2) : '기록 없음') + '</small><small>' + esc(Y.scMoneyText(pl)) + '</small></div>'
          + '<div class="sq-act"><button type="button" class="' + (inCmp ? 'on' : '') + '" data-sqcmp="' + esc(pl.key) + '" title="비교에 ' + (inCmp ? '들어 있어요' : '넣기') + '">⚖️</button><button type="button" class="' + (b && b.st !== 'watch' ? 'on' : '') + '" data-sqboard="' + esc(pl.key) + '" title="' + (stg ? '영입 보드: ' + stg[1] + (b.st === 'watch' ? ' · 누르면 스카우팅으로' : '') : '영입 보드에 넣기') + '">' + (stg && b.st !== 'watch' ? stg[2] : '📋') + '</button></div>'
          + '<div class="sc-tot">' + (Y.scGradeHtml ? Y.scGradeHtml(r.score) : '<b>' + Math.round(r.score) + '</b>') + '<small>' + (r.prefN ? '선호 ' + r.prefHit + '/' + r.prefN : anyOn ? '맞춤 점수' : '종합') + '</small></div></div>';
      }).join('') + (rows.length > 8 ? '<button type="button" class="ghost sc-moreb" data-scmore>' + (more ? '접기 ▴' : '더보기 ▾ (' + (rows.length - 8) + '명)') + '</button>' : '')
        : '<p class="empty">조건에 맞는 선수가 없어요. 필수를 선호로 바꾸거나 칩을 줄여 보세요.' + (total ? '' : ' 이 포지션 선수가 명단에 없어요.') + '</p>')
      + (cmp.filter(function (k) { return k !== '-'; }).length ? '<button type="button" class="ghost sq-gocmp" data-sctab="cmp">⚖️ 비교 보기 (' + cmp.filter(function (k) { return k !== '-'; }).length + '명)</button>' : '') + '</div>';
    var picked = tr.filter(function (t) { return q.t[t[0]]; });
    var ours = M.mine.filter(function (x) { return x.groups.indexOf(q.pos) >= 0 && x.attrs; }).map(function (x) {
      var sc = picked.map(function (t) { return Y.scTrait(M, x, t, q.pos); }).filter(function (s) { return s != null; }), best = Y.scBestRole(x, q.pos);
      return { pl: x, v: picked.length ? (sc.length ? Math.round(0.6 * sc.reduce(function (t, s) { return t + s; }, 0) / sc.length + 0.4 * Math.min.apply(null, sc)) : null) : best ? Math.round(best.fit) : null, role: best };
    }).filter(function (o) { return o.v != null; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 4);
    var top = rows[0] ? Math.round(rows[0].base) : null;
    var mineCard = '<div class="card"><h3>👥 우리 팀 ' + esc(Y.SC_GKO[q.pos] || '') + '<small>' + (picked.length ? '같은 스타일 점수' : '가장 맞는 역할의 적합도') + (top != null ? ' · 1위 후보 ' + top : '') + '</small></h3>'
      + (ours.length ? ours.map(function (o) { var gap = top != null ? top - o.v : null; return '<div class="sc-row kw" data-scp="' + esc(o.pl.key) + '"><b class="sc-no"></b>' + Y.scFace(o.pl, 'face') + '<div class="sc-who"><b>' + esc(o.pl.name) + '</b><small>' + (o.pl.age ? o.pl.age + '세 · ' : '') + (o.role ? esc(Y.SC_ROLES[o.role.key][0]) : '') + '</small></div><div class="sc-num"><small>' + (o.pl.rating ? '평점 ' + Y.num(o.pl.rating, 2) : '기록 없음') + '</small><small>' + (gap != null ? (gap > 0 ? '후보가 +' + gap : '우리가 ' + (gap === 0 ? '같음' : '+' + (-gap))) : '') + '</small></div><div class="sc-tot"><b class="' + Y.scVerdict(o.v)[1] + '">' + o.v + '</b></div></div>'; }).join('') : '<p class="empty">이 포지션 우리 선수의 능력치가 아직 없어요.</p>') + '</div>';
    return '<div class="cols sc-cols even"><div class="stack">' + left + '</div><div class="stack">' + right + mineCard + '</div></div>';
  }

  function cycle(o, k) { var v = o[k]; if (!v) o[k] = 'p'; else if (v === 'p') o[k] = 'm'; else delete o[k]; }
  function inScout(e) { var v = document.getElementById('view-scout'); return v && e.target.closest && v.contains(e.target); }
  document.addEventListener('click', function (e) {
    if (!inScout(e) || !S.data) return;
    var d = S.data, q = Q(), b, again = function () { S.scMore = false; Y.renderScout(d); };
    if ((b = e.target.closest('[data-sqrankoff]'))) { q.rank = false; again(); return; }
    if (!e.target.closest('.sq, .sq-row')) return;
    if ((b = e.target.closest('[data-sqpos]'))) { q.pos = b.getAttribute('data-sqpos'); q.t = {}; again(); return; }
    if ((b = e.target.closest('[data-sqt]'))) { cycle(q.t, b.getAttribute('data-sqt')); again(); return; }
    if ((b = e.target.closest('[data-sqc]'))) { cycle(q.c, b.getAttribute('data-sqc')); again(); return; }
    if ((b = e.target.closest('[data-sqscope]'))) { q.scope = b.getAttribute('data-sqscope'); again(); return; }
    if (e.target.closest('[data-sqclear]')) { q.t = {}; q.c = {}; q.vmax = 0; q.wmax = 0; q.nat = ''; again(); return; }
    if (e.target.closest('[data-sqsave]')) { var P = presets(d), nm = presetName(q); P = P.filter(function (p) { return p.name !== nm; }); P.unshift({ name: nm, q: JSON.parse(JSON.stringify({ pos: q.pos, t: q.t, c: q.c, vmax: q.vmax, wmax: q.wmax, nat: q.nat })) }); Y.saveJson(presetKey(d), P.slice(0, 8)); Y.toast('💾', '검색 저장', nm, 'info'); again(); return; }
    if ((b = e.target.closest('[data-sqload]'))) { var p = presets(d)[+b.getAttribute('data-sqload')]; if (p) { var x = p.q; q.pos = x.pos; q.t = x.t || {}; q.c = x.c || {}; q.vmax = x.vmax || 0; q.wmax = x.wmax || 0; q.nat = x.nat || ''; } again(); return; }
    if ((b = e.target.closest('[data-sqdel]'))) { var P2 = presets(d); P2.splice(+b.getAttribute('data-sqdel'), 1); Y.saveJson(presetKey(d), P2); again(); return; }
    if ((b = e.target.closest('[data-sqcmp]'))) { e.stopPropagation(); var k = b.getAttribute('data-sqcmp'), c = (S.scCmp || []).filter(function (x) { return x !== '-'; }); var i = c.indexOf(k); if (i >= 0) c.splice(i, 1); else { c.push(k); if (c.length > 4) c.shift(); } S.scCmp = c.length ? c : ['-']; Y.renderScout(d); return; }
    if ((b = e.target.closest('[data-sqboard]'))) {
      e.stopPropagation(); var k2 = b.getAttribute('data-sqboard'), St = Y.scStore(d), pl = (Y.scModel(d).all.filter(function (x) { return x.key === k2; })[0]) || {};
      if (!St.board[k2]) St.board[k2] = { st: 'scout', pr: 1, name: pl.name || '', t: d.gameDate };
      else if (St.board[k2].st === 'watch' || St.board[k2].st === 'drop') { St.board[k2].st = 'scout'; St.board[k2].t2 = d.gameDate; St.board[k2].pr = Math.max(1, St.board[k2].pr || 0); }
      else { Y.toast('📋', '영입 보드', (pl.name || '') + ' · 이미 ' + (Y.SC_STAGES.filter(function (s) { return s[0] === St.board[k2].st; })[0] || ['', ''])[1], 'info'); return; }
      Y.scSave(d, St); S.scS = St; Y.toast('🔎', '영입 보드', (pl.name || '') + ' · 스카우팅 중으로 옮겼어요', 'info'); Y.renderScout(d); return;
    }
  }, true);
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t.getAttribute || !t.closest || !t.closest('.sq') || !S.data) return;
    var q = Q();
    if (t.hasAttribute('data-sqv')) q.vmax = +t.value || 0;
    else if (t.hasAttribute('data-sqw')) q.wmax = +t.value || 0;
    else if (t.hasAttribute('data-sqn')) q.nat = t.value || '';
    else if (t.hasAttribute('data-sqrank')) q.rank = !!t.checked;
    else return;
    S.scMore = false; Y.renderScout(S.data);
  });

  Y.mods.search = { kwTab: kwTab, run: run, passMust: passMust, rankBanner: rankBanner, mustCount: mustCount, CONDS: CONDS };
})();
