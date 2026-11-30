f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)
JS = r"""
  // ══ Data lab: the season's numbers drawn the way football data desks draw them — percentile wheels,
  // over- and under-performance, a map of every team's attack and defence, form tables, and "data cards"
  // that can be flicked through or opened large. Everything is counted from what the game already gave us;
  // where a figure is our own estimate (expected points from goals), the screen says so.
  var LAB_M = [ // key, label, group (a attack, c creating, d defending), per 90?, from the season line instead of the stats block
    ['goals', '골', 'a', 1, 1], ['xg', '기대 득점', 'a', 1], ['shots', '슈팅', 'a', 1], ['sot', '유효 슈팅', 'a', 1],
    ['assists', '도움', 'c', 1, 1], ['xa', '기대 도움', 'c', 1], ['cc', '기회 창출', 'c', 1], ['kp', '키패스', 'c', 1], ['drb', '드리블', 'c', 1], ['prog', '전진 패스', 'c', 1],
    ['tkc', '태클 성공', 'd', 1], ['int', '인터셉트', 'd', 1], ['hdc', '공중볼 승리', 'd', 1], ['pcp', '패스 성공률', 'd', 0]];
  function labPlayers(d) {
    var st = {}; ((d.stats && d.stats.players) || []).forEach(function (x) { if (x && x.name) st[x.id != null ? 'i' + x.id : 'n' + x.name] = x.s || {}; });
    return (d.squad || []).filter(function (p) { return p && p.name && !p.keeper && (p.minutes || 0) >= 180; }).map(function (p) {
      var s0 = st[p.id != null ? 'i' + p.id : 'n' + p.name] || st['n' + p.name] || {}, v = {};
      LAB_M.forEach(function (m) { var raw = m[4] ? p[m[0]] : s0[m[0]]; if (raw == null || isNaN(raw)) { v[m[0]] = null; return; } v[m[0]] = m[3] ? raw * 90 / p.minutes : +raw; });
      return { p: p, v: v, has: Object.keys(s0).length > 0 };
    });
  }
  function labPct(list, key, val) { var vals = list.map(function (x) { return x.v[key]; }).filter(function (x) { return x != null; }); if (vals.length < 3 || val == null) return null; var below = vals.filter(function (x) { return x < val; }).length, same = vals.filter(function (x) { return x === val; }).length; return Math.max(1, Math.min(99, Math.round((below + (same - 1) / 2) * 100 / (vals.length - 1)))); }
  // A wheel of slices: the longer the slice, the higher the player ranks in the squad for that number.
  function labWheel(list, who) {
    var ms = LAB_M.filter(function (m) { return who.v[m[0]] != null && labPct(list, m[0], who.v[m[0]]) != null; }); if (ms.length < 5) return '';
    var S = 360, c = S / 2, r0 = 34, R = 128, n = ms.length, col = { a: '#ef5b6b', c: '#8b5cf6', d: '#f472b6' }, out = '';
    [25, 50, 75, 100].forEach(function (g) { out += '<circle cx="' + c + '" cy="' + c + '" r="' + (r0 + (R - r0) * g / 100).toFixed(1) + '" fill="none" stroke="currentColor" stroke-opacity="' + (g === 100 ? .35 : .12) + '"/>'; });
    ms.forEach(function (m, i) {
      var pc = labPct(list, m[0], who.v[m[0]]), a0 = -Math.PI / 2 + i * 2 * Math.PI / n + 0.025, a1 = -Math.PI / 2 + (i + 1) * 2 * Math.PI / n - 0.025, r1 = r0 + (R - r0) * pc / 100;
      var P = function (r, a) { return (c + r * Math.cos(a)).toFixed(1) + ' ' + (c + r * Math.sin(a)).toFixed(1); };
      out += '<path d="M' + P(r0, a0) + ' L' + P(r1, a0) + ' A' + r1.toFixed(1) + ' ' + r1.toFixed(1) + ' 0 0 1 ' + P(r1, a1) + ' L' + P(r0, a1) + ' A' + r0 + ' ' + r0 + ' 0 0 0 ' + P(r0, a0) + 'Z" fill="' + col[m[2]] + '" fill-opacity=".9"><title>' + esc(m[1] + ' · 팀 내 상위 ' + (100 - pc) + '%') + '</title></path>';
      var am = (a0 + a1) / 2, tr = Math.max(r0 + 16, r1 - 14), lx = c + (R + 26) * Math.cos(am), ly = c + (R + 26) * Math.sin(am);
      out += '<text x="' + (c + tr * Math.cos(am)).toFixed(1) + '" y="' + (c + tr * Math.sin(am) + 4).toFixed(1) + '" text-anchor="middle" class="lw-n">' + pc + '</text>';
      out += '<text x="' + lx.toFixed(1) + '" y="' + (ly - 2).toFixed(1) + '" text-anchor="middle" class="lw-l">' + esc(m[1]) + '</text><text x="' + lx.toFixed(1) + '" y="' + (ly + 11).toFixed(1) + '" text-anchor="middle" class="lw-v">' + num(who.v[m[0]], m[0] === 'pcp' ? 0 : 2) + (m[0] === 'pcp' ? '%' : '') + '</text>';
    });
    return '<svg class="lab-wheel" viewBox="-50 -22 ' + (S + 100) + ' ' + (S + 44) + '">' + out + '</svg>';
  }
  // Points a side "should" have from its goals for and against (a goals-based estimate, not shot quality).
  function labExpPts(r) { var gf = Math.max(0.3, r.gf || 0), ga = Math.max(0.3, r.ga || 0), k = Math.pow(gf, 1.39); return (r.played || 0) * 2.78 * k / (k + Math.pow(ga, 1.39)); }
  function labDumbbell(d) {
    var rows = (d.table || []).filter(function (r) { return r && r.played >= 3 && r.points != null; }); if (rows.length < 4) return '';
    var list = rows.map(function (r) { return { r: r, x: labExpPts(r) }; }).sort(function (a, b) { return b.x - a.x; });
    var lo = Math.min.apply(null, list.map(function (z) { return Math.min(z.x, z.r.points); })), hi = Math.max.apply(null, list.map(function (z) { return Math.max(z.x, z.r.points); })); lo = Math.max(0, Math.floor(lo - 1)); hi = Math.ceil(hi + 1);
    var X = function (v) { return ((v - lo) * 100 / Math.max(1, hi - lo)).toFixed(2); };
    return '<div class="lab-db">' + list.map(function (z) {
      var over = z.r.points - z.x, a = +X(z.x), b = +X(z.r.points);
      return '<div class="db-row' + (z.r.mine ? ' mine' : '') + '"><span class="db-t">' + (z.r.logo != null ? clubLogo(z.r.logo) : '<i class="logo"></i>') + '<b>' + esc(z.r.team) + '</b></span><div class="db-line"><i class="db-bar ' + (over >= 0 ? 'up' : 'dn') + '" style="left:' + Math.min(a, b) + '%;width:' + Math.abs(b - a).toFixed(2) + '%"></i><em class="db-x" style="left:' + a + '%" title="득실로 본 기대 승점">' + num(z.x, 1) + '</em><em class="db-p" style="left:' + b + '%" title="실제 승점">' + z.r.points + '</em></div><span class="db-d ' + (over >= 0.5 ? 'up' : over <= -0.5 ? 'dn' : '') + '">' + (over > 0 ? '+' : '') + num(over, 1) + '</span></div>'; }).join('')
      + '<p class="lab-key"><i class="k-x"></i> 득실로 본 기대 승점 <i class="k-p"></i> 실제 승점 · 오른쪽 숫자가 +면 기대보다 잘하는 중</p></div>';
  }
  function labMap(d) {
    var rows = (d.table || []).filter(function (r) { return r && r.played >= 3; }); if (rows.length < 4) return '';
    var pts = rows.map(function (r) { return { r: r, x: r.gf / r.played, y: r.ga / r.played }; });
    var xs = pts.map(function (p) { return p.x; }), ys = pts.map(function (p) { return p.y; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var med = function (a) { a = a.slice().sort(function (p, q) { return p - q; }); return a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2; };
    var X = function (v) { return 6 + (v - x0) * 88 / Math.max(0.01, x1 - x0); }, Y = function (v) { return 8 + (v - y0) * 84 / Math.max(0.01, y1 - y0); }; // fewer conceded = higher up
    return '<div class="lab-map"><i class="mp-v" style="left:' + X(med(xs)).toFixed(1) + '%"></i><i class="mp-h" style="top:' + Y(med(ys)).toFixed(1) + '%"></i><b class="mp-q q1">잘 넣고 잘 막는</b><b class="mp-q q2">막는 건 잘하는</b><b class="mp-q q3">넣는 건 잘하는</b><b class="mp-q q4">고전 중</b>'
      + pts.map(function (p) { return '<span class="mp-p' + (p.r.mine ? ' mine' : '') + '" style="left:' + X(p.x).toFixed(1) + '%;top:' + Y(p.y).toFixed(1) + '%" title="' + esc(p.r.team + ' · 경기당 ' + num(p.x, 2) + '골 · ' + num(p.y, 2) + '실점') + '">' + (p.r.logo != null ? clubLogo(p.r.logo) : '<i class="logo"></i>') + (p.r.mine ? '<u>' + esc(p.r.team) + '</u>' : '') + '</span>'; }).join('')
      + '<em class="mp-ax x">경기당 득점 →</em><em class="mp-ax y">↑ 경기당 실점이 적음</em></div>';
  }
  function labFormTable(d) {
    var rows = (d.table || []).filter(function (r) { return r && r.form && r.form.length >= 3; }); if (rows.length < 4) return [];
    return rows.map(function (r) { var f = r.form.slice(-5).split(''), w = 0, dr = 0, l = 0; f.forEach(function (c) { if (c === 'W') w++; else if (c === 'D') dr++; else if (c === 'L') l++; }); return { r: r, n: f.length, w: w, d: dr, l: l, pts: w * 3 + dr, f: f }; })
      .sort(function (a, b) { return b.pts - a.pts || b.w - a.w || a.r.pos - b.r.pos; });
  }
  // Data cards: each is a small ranked list with a headline, built from one corner of the data.
  function labCards(d) {
    var cards = [], add = function (c) { if (c && c.rows && c.rows.length >= 2) cards.push(c); };
    var sim = null; try { sim = getSim(d); } catch (e) { sim = null; }
    var logoOf = function (team) { var r = (d.table || []).filter(function (x) { return x.team === team; })[0]; return r && r.logo != null ? clubLogo(r.logo) : '<i class="logo"></i>'; };
    if (sim && sim.length) {
      var top = sim.slice().sort(function (a, b) { return (b.probs[0] || 0) - (a.probs[0] || 0); }).slice(0, 5).filter(function (r) { return r.probs[0] > 0; });
      add({ id: 'title', kick: '시뮬레이션 1만 번', title: '우승 확률 TOP 5', sub: (d.division || '리그') + ' · 지금 순위표 기준', rows: top.map(function (r) { return { pic: logoOf(r.team), name: r.team, val: pct(r.probs[0]), mine: r.mine }; }) });
      var me = sim.filter(function (r) { return r.mine; })[0];
      if (me) add({ id: 'mine', kick: '시뮬레이션 1만 번', title: '우리 팀의 끝은 어디', sub: '최종 순위별 확률 · 높은 순', rows: me.probs.map(function (p, i) { return { i: i, p: p }; }).sort(function (a, b) { return b.p - a.p; }).slice(0, 5).filter(function (z) { return z.p > 0; }).map(function (z) { return { pic: '<i class="lc-pos">' + (z.i + 1) + '</i>', name: (z.i + 1) + '위로 마칠 확률', val: pct(z.p), mine: z.i + 1 === (d.status || {}).position }; }) });
    }
    ((d.stats && d.stats.league) || []).forEach(function (b, i) {
      if (!b || !b.rows || !b.rows.length) return;
      add({ id: 'lg' + i, kick: (d.division || '리그') + ' 전체', title: esc(b.title) + ' TOP ' + Math.min(10, b.rows.length), sub: d.season || '', rows: b.rows.slice(0, 10).map(function (r) { return { pic: r.logo != null ? clubLogo(r.logo) : '<i class="logo"></i>', name: cleanName(r.name), small: r.team, val: esc(r.text != null ? r.text : String(r.value)), mine: r.mine, pid: r.mine ? r.name : null }; }) });
    });
    var ft = labFormTable(d);
    if (ft.length) add({ id: 'form', kick: '최근 5경기만 보면', title: '요즘 순위표', sub: '최근 5경기 승점 순', rows: ft.slice(0, 8).concat(ft.filter(function (z, i) { return z.r.mine && i >= 8; })).map(function (z, i) { return { pic: z.r.logo != null ? clubLogo(z.r.logo) : '<i class="logo"></i>', name: z.r.team, small: z.w + '승 ' + z.d + '무 ' + z.l + '패 · 실제 ' + z.r.pos + '위', val: z.pts + '점', mine: z.r.mine }; }) });
    var L = labPlayers(d), squadTop = function (id, key, title, kick, unit, dec) { var l = L.filter(function (x) { return x.v[key] != null && x.v[key] > 0; }).sort(function (a, b) { return b.v[key] - a.v[key]; }).slice(0, 6); if (l.length >= 3) add({ id: id, kick: kick, title: title, sub: '90분당 · 180분 이상 뛴 선수', rows: l.map(function (x) { return { pic: faceHtml(x.p.id, x.p.name, 'face xs', 'me'), name: cleanName(x.p.name), small: posName(x.p.pos) || '', val: num(x.v[key], dec == null ? 2 : dec) + (unit || ''), pid: x.p.name, mine: false }; }) }); };
    squadTop('cc', 'cc', '기회를 만드는 선수', '우리 팀', '', 2); squadTop('xg', 'xg', '골 냄새를 맡는 선수', '우리 팀 · 기대 득점', '', 2); squadTop('drb', 'drb', '드리블 장인', '우리 팀', '', 2); squadTop('tkc', 'tkc', '태클 머신', '우리 팀', '', 2);
    var fin = L.filter(function (x) { return x.v.xg != null && (x.p.goals || 0) >= 2; }).map(function (x) { var xgTot = x.v.xg * x.p.minutes / 90; return { x: x, d: (x.p.goals || 0) - xgTot, xg: xgTot }; }).sort(function (a, b) { return b.d - a.d; }).slice(0, 6);
    if (fin.length >= 3) add({ id: 'fin', kick: '우리 팀 · 골 − 기대 득점', title: '결정력 순위', sub: '기대보다 더 넣은 골', rows: fin.map(function (z) { return { pic: faceHtml(z.x.p.id, z.x.p.name, 'face xs', 'me'), name: cleanName(z.x.p.name), small: z.x.p.goals + '골 · 기대 ' + num(z.xg, 1), val: (z.d > 0 ? '+' : '') + num(z.d, 1), pid: z.x.p.name }; }) });
    var sl = (d.seasonLines || []).filter(function (x) { return x && x.played > 0 && x.points != null; });
    if (sl.length >= 3) add({ id: 'seasons', kick: '이 세이브의 역대 시즌', title: '경기당 승점이 높았던 시즌', sub: '리그 기준', rows: sl.map(function (x) { return { x: x, v: x.points / x.played }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 6).map(function (z) { return { pic: '<i class="lc-pos">' + (z.x.pos || '–') + '</i>', name: z.x.season + ' · ' + (z.x.club || ''), small: (z.x.division || '') + ' · ' + z.x.won + '승 ' + z.x.drawn + '무 ' + z.x.lost + '패', val: num(z.v, 2), mine: z.x.season === d.season }; }) });
    return cards;
  }
  function labCardHtml(c, big) {
    return '<div class="lcard' + (big ? ' big' : '') + '" data-lcard="' + esc(c.id) + '"><span class="lc-kick">' + esc(c.kick || '') + '</span><h4>' + c.title + '</h4><p>' + esc(c.sub || '') + '</p><div class="lc-rows">' + c.rows.map(function (r, i) {
      return '<div class="lc-row' + (r.mine ? ' mine' : '') + (i === 0 ? ' first' : '') + '"' + (r.pid ? ' data-pid="' + esc(r.pid) + '"' : '') + '><i class="lc-n">' + (i + 1) + '</i><span class="lc-pic">' + (r.pic || '') + '</span><b>' + esc(r.name) + (r.small ? '<small>' + esc(r.small) + '</small>' : '') + '</b><em>' + r.val + '</em></div>'; }).join('') + '</div><span class="lc-foot">Yagobi 데이터 랩</span></div>';
  }
  function labOpenCard(c) {
    if (!c) return; var old = document.querySelector('.lab-ov'); if (old) old.remove();
    var ov = el('<div class="tw-ov lab-ov"><div class="tw-box lab-box"><button type="button" class="tw-x" aria-label="닫기">✕</button>' + labCardHtml(c, true) + '<div class="lab-acts"><button type="button" class="ghost" data-labgo="1">📊 데이터 랩 열기</button></div></div></div>').firstChild;
    document.body.appendChild(ov);
    var close = function () { ov.remove(); document.removeEventListener('keydown', onKey); }, onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('.tw-x')) return close(); if (e.target.closest('[data-labgo]')) { close(); if (state.mode !== 'live') setMode('live', true); state.userChose = true; showView('lab'); window.scrollTo(0, 0); } });
  }
  // After a match: one data card, once per match, when nothing else is on screen (else a small note instead).
  function labTick(prev, d) {
    var g = (d.recent || [])[0]; if (!g || !g.date || !prev) return;
    var key = careerKey(d, 'labseen'), id = g.date + '|' + g.opp, seen = ''; try { seen = localStorage.getItem(key) || ''; } catch (e) { seen = id; }
    if (!seen) { try { localStorage.setItem(key, id); } catch (e) { } return; }
    if (seen === id) return;
    try { localStorage.setItem(key, id); } catch (e) { }
    if (!popOn('lab')) return;
    var cards = []; try { cards = labCards(d); } catch (e) { cards = []; } if (!cards.length) return;
    var c = cards[seedOf(id) % cards.length];
    setTimeout(function () {
      try {
        if (document.querySelector('.celebrate, .tw-ov, .fv-pop, .pack-ov') || state.mode !== 'live') { toast('📊', '오늘의 데이터 카드', String(c.title).replace(/<[^>]+>/g, '') + ' — 눌러서 데이터 랩에서 보기', 'lab'); return; }
        labOpenCard(c);
      } catch (e) { }
    }, 12000);
  }
  function renderLab(d) {
    var v = $('view-lab'); if (!v) return;
    var L = [], cards = []; try { L = labPlayers(d); } catch (e) { L = []; } try { cards = labCards(d); } catch (e) { cards = []; }
    var html = '<div class="rvx-top"><div><b>📊 데이터 랩</b><span>이번 시즌의 숫자를 그림으로 · 카드를 누르면 크게 열려요</span></div></div>';
    var card = function (title, small, inner, cls) { return inner ? '<div class="card ' + (cls || '') + '"><h3>' + title + (small ? '<small>' + small + '</small>' : '') + '</h3>' + inner + '</div>' : ''; };
    if (cards.length) {
      var ci = ((state.labCard || 0) % cards.length + cards.length) % cards.length, show = [0, 1, 2].map(function (k) { return cards[(ci + k) % cards.length]; }).filter(function (c, i, a) { return a.indexOf(c) === i; });
      html += '<div class="card lab-deck"><h3>오늘의 데이터 카드<small>' + cards.length + '장 · <button type="button" class="linkbtn" data-labnav="-1">← 이전</button> · <button type="button" class="linkbtn" data-labnav="1">다음 →</button></small></h3><div class="lab-cards">' + show.map(function (c) { return labCardHtml(c, false); }).join('') + '</div></div>';
    }
    var who = L.filter(function (x) { return x.p.name === state.labWho; })[0] || L.slice().sort(function (a, b) { return (b.p.minutes || 0) - (a.p.minutes || 0); })[0];
    var opts = function (cur) { return L.slice().sort(function (a, b) { return a.p.name < b.p.name ? -1 : 1; }).map(function (x) { return '<option value="' + esc(x.p.name) + '"' + (cur && x.p.name === cur.p.name ? ' selected' : '') + '>' + esc(cleanName(x.p.name)) + ' · ' + esc(posName(x.p.pos) || '') + '</option>'; }).join(''); };
    var wheel = who ? labWheel(L, who) : '';
    var wheelCard = card('선수 휠', '조각이 길수록 팀 내 상위 · 90분당 기록', who ? '<div class="lab-pick"><select id="labWho">' + opts(who) + '</select><span>' + esc([posName(who.p.pos), who.p.age ? who.p.age + '세' : '', num(who.p.minutes) + '분'].filter(Boolean).join(' · ')) + '</span></div>' + (wheel || '<p class="empty">이 선수의 세부 기록이 아직 부족해요.</p>') + '<p class="lab-key"><i style="background:#ef5b6b"></i> 득점 <i style="background:#8b5cf6"></i> 창조 <i style="background:#f472b6"></i> 수비 · 숫자는 팀 내 백분위(100이 최고)</p>' : '<p class="empty">180분 이상 뛴 필드 선수가 생기면 그려져요.</p>');
    var A = L.filter(function (x) { return x.p.name === state.labA; })[0] || L.slice().sort(function (a, b) { return ((b.p.goals || 0) + (b.p.assists || 0)) - ((a.p.goals || 0) + (a.p.assists || 0)); })[0];
    var B = L.filter(function (x) { return x.p.name === state.labB; })[0] || L.slice().sort(function (a, b) { return ((b.p.goals || 0) + (b.p.assists || 0)) - ((a.p.goals || 0) + (a.p.assists || 0)); }).filter(function (x) { return x !== A; })[0];
    var duel = '';
    if (A && B) {
      var rows = [['출전 시간', num(A.p.minutes), num(B.p.minutes), A.p.minutes, B.p.minutes], ['평점', num(A.p.rating, 2), num(B.p.rating, 2), A.p.rating, B.p.rating]].concat(LAB_M.filter(function (m) { return A.v[m[0]] != null && B.v[m[0]] != null; }).map(function (m) { var dc = m[0] === 'pcp' ? 0 : 2; return [m[1] + (m[3] ? ' /90' : ''), num(A.v[m[0]], dc), num(B.v[m[0]], dc), A.v[m[0]], B.v[m[0]]]; }));
      duel = '<div class="lab-duel"><div class="ld-head"><span data-pid="' + esc(A.p.name) + '">' + faceHtml(A.p.id, A.p.name, 'face', 'me') + '<select id="labA">' + opts(A) + '</select></span><b>VS</b><span data-pid="' + esc(B.p.name) + '">' + faceHtml(B.p.id, B.p.name, 'face', 'me') + '<select id="labB">' + opts(B) + '</select></span></div>'
        + rows.map(function (r) { return '<div class="ld-row"><b class="' + (r[3] > r[4] ? 'win' : '') + '">' + r[1] + '</b><span>' + esc(r[0]) + '</span><b class="' + (r[4] > r[3] ? 'win' : '') + '">' + r[2] + '</b></div>'; }).join('') + '</div>';
    }
    var ft = labFormTable(d), formHtml = ft.length ? '<div class="lab-ft">' + ft.map(function (z, i) { return '<div class="ft-row' + (z.r.mine ? ' mine' : '') + '"><i>' + (i + 1) + '</i><span>' + (z.r.logo != null ? clubLogo(z.r.logo) : '<i class="logo"></i>') + '<b>' + esc(z.r.team) + '</b></span><em class="ft-f">' + z.f.map(function (c) { return '<b class="fb ' + c + '">' + ({ W: '승', D: '무', L: '패' }[c] || '') + '</b>'; }).join('') + '</em><u class="' + (z.r.pos - (i + 1) >= 3 ? 'up' : z.r.pos - (i + 1) <= -3 ? 'dn' : '') + '">실제 ' + z.r.pos + '위</u><strong>' + z.pts + '</strong></div>'; }).join('') + '</div>' : '';
    var fx = (d.next || []).filter(function (g) { return g && g.opp; }).slice(0, 4).map(function (g) { var r = (d.table || []).filter(function (x) { return x.team === g.opp; })[0], ppg = r && r.played ? r.points / r.played : null; return '<div class="fx-cell' + (ppg == null ? '' : ppg >= 1.9 ? ' h' : ppg >= 1.3 ? ' m' : ' e') + '"><small>' + esc(md(g.date)) + ' · ' + (g.home ? '홈' : '원정') + '</small><b>' + teamLogo(d, g.opp, 'tlogo') + esc(g.opp) + '</b><span>' + (r ? r.pos + '위 · 경기당 ' + num(ppg, 2) + '점' : esc(g.comp || '')) + '</span></div>'; }).join('');
    html += '<div class="rvx-grid g2 lab-grid"><div class="rvx-col">' + card('기대보다 잘하는 팀 · 못하는 팀', '득실로 본 기대 승점과 실제 승점', labDumbbell(d)) + card('요즘 순위표', '최근 5경기만으로 매긴 순위', formHtml) + '</div>'
      + '<div class="rvx-col">' + card('공격 · 수비 지도', '점선은 리그 중간값 · 우리 팀은 테두리', labMap(d)) + wheelCard + card('선수 맞대결', '90분당 기록 · 높은 쪽이 굵게', duel) + card('다가오는 4경기 난이도', '상대의 경기당 승점으로', fx ? '<div class="lab-fx">' + fx + '</div>' : '') + '</div></div>';
    if (!cards.length && !L.length && !(d.table || []).length) html += '<div class="card"><p class="empty">시즌 기록이 쌓이면 여기에 그려져요.</p></div>';
    v.innerHTML = html;
    if (v.labBound) return; v.labBound = true;
    v.addEventListener('click', function (e) {
      var b; if (!state.data) return;
      if ((b = e.target.closest('[data-labnav]'))) { state.labCard = (state.labCard || 0) + (+b.getAttribute('data-labnav')); try { renderLab(state.data); } catch (er) { } return; }
      if ((b = e.target.closest('[data-lcard]')) && !e.target.closest('[data-pid]')) { var id = b.getAttribute('data-lcard'), cs = []; try { cs = labCards(state.data); } catch (er) { cs = []; } labOpenCard(cs.filter(function (c) { return c.id === id; })[0]); }
    });
    v.addEventListener('change', function (e) {
      var t = e.target; if (!t || !t.id) return;
      if (t.id === 'labWho') state.labWho = t.value; else if (t.id === 'labA') state.labA = t.value; else if (t.id === 'labB') state.labB = t.value; else return;
      try { renderLab(state.data); } catch (er) { }
    });
  }
"""
rep("  function renderCards(d) {\n", JS + "  function renderCards(d) {\n")
rep("['deck', renderDeck, '시즌 덱을'],", "['deck', renderDeck, '시즌 덱을'], ['lab', renderLab, '데이터 랩을'],")
rep("    ['bigmatch', '🔥', '빅매치 특집 팝업', '더비 · 상위권 맞대결 · 결승전 전에 한 번 (꺼도 현황에 띠로 남아요)']\n  ];",
    "    ['bigmatch', '🔥', '빅매치 특집 팝업', '더비 · 상위권 맞대결 · 결승전 전에 한 번 (꺼도 현황에 띠로 남아요)'],\n    ['lab', '📊', '데이터 카드 팝업', '경기가 끝나면 그날의 데이터 카드 한 장 (꺼도 데이터 랩에서 볼 수 있어요)']\n  ];")
rep("      try { announce(prev, d); } catch (e) { }\n", "      try { announce(prev, d); } catch (e) { }\n      try { labTick(prev, d); } catch (e) { }\n")
open(f,'w',encoding='utf-8').write(s)
f='/home/claude/src_ai/SeasonRecapAI/live/index.html'; h=open(f,encoding='utf-8').read()
a='    <button type="button" class="sub" data-view="stats">'
i=h.index(a); j=h.index('\n',i)
h=h[:j+1]+'    <button type="button" class="sub" data-view="lab"><i>📊</i><span>데이터 랩</span><kbd>L</kbd></button>\n'+h[j+1:]
a='  <section class="view" id="view-deck"></section>\n'
assert h.count(a)==1; h=h.replace(a,a+'  <section class="view" id="view-lab"></section>\n')
open(f,'w',encoding='utf-8').write(h)
