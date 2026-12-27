/* sq-state-v1 (jacob 12-27 "셋 다 만들기"): 선수 상태 창. One window for what used to be three (부상자 · 팀 컨디션 · 감독 체크리스트).
   Tabs: 못 뛰는 선수 / 쉬게 할 선수 / 라커룸 / 계약 / 전체 선수, plus 그 밖에 when FM waits for an answer, a memo is due or a sale is worth a look.
   Loaded on the first click. The app hands over its own readers (K), so nothing is counted twice here. Reads only; no timer, no FM command. */
(function () {
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.sqstate)) return;
  var K = null, OV = null, TAB = '', D = null, V = null, DAY = 86400000;
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  // which tab a 할 일 row belongs to
  var OF = { '🩹': 'out', '🔋': 'rest', '🪫': 'rest', '🚪': 'room', '😟': 'room', '⏱️': 'room', '🤝': 'room', '📝': 'deal', '📨': 'etc', '🗒️': 'etc', '📈': 'etc' };
  function E(s) { return K.esc(String(s == null ? '' : s)); }
  function nm(p) { return K.cleanName(p.name); }
  function ms(iso) { var t = Date.parse(String(iso || '').slice(0, 10)); return isNaN(t) ? null : t; }
  function day(t) { var x = new Date(t); return (x.getUTCMonth() + 1) + '월 ' + x.getUTCDate() + '일'; }
  function part(t) { var x = new Date(t), n = x.getUTCDate(); return (x.getUTCMonth() + 1) + '월 ' + (n <= 10 ? '초' : n <= 20 ? '중순' : '말'); }
  function face(p, c) { return K.faceHtml(p.id, p.name, 'face sqs-f ' + (c || ''), 'me'); }
  function pid(p) { return ' data-pid="' + E(p.name) + '"'; }
  function pos(p) { return E(String(K.fm642(p.pos) || '').split(',')[0]); }
  function who(p, sub) { return '<span class="sqs-who"' + pid(p) + '>' + face(p) + '<span><b>' + E(nm(p)) + '</b><small>' + (sub || pos(p)) + '</small></span></span>'; }
  function mins(l) { return l.length ? '<span class="sqs-min">' + l.slice().reverse().map(function (v) { return '<u class="' + (v >= 85 ? 'f' : v > 0 ? 'p' : '') + '" title="' + v + '분">' + (v || '') + '</u>'; }).join('') + '</span>' : ''; }
  function pc(v, lo, mid) { return v == null ? '' : '<b class="sqs-pc ' + (v < lo ? 'bad' : v < mid ? 'warn' : '') + '">' + v + '%</b>'; }

  function read(d) {
    var R = K.condRows(d), by = {}, W = (K.state.bfWho || {}).all || {}; R.forEach(function (x) { by[x.p.name] = x; });
    // the app's own chips carry the note it already worked out for each man
    var chips = function (ic) {
      var t = document.createElement('template'); t.innerHTML = W[ic] || '';
      return [].map.call(t.content.querySelectorAll('.bf-inj'), function (c) { var x = by[c.getAttribute('data-pid')], em = c.querySelector('em'); var note = em ? em.textContent : ''; return { x: x || { p: { name: c.textContent.replace(note, '').trim() } }, note: note, hot: c.classList.contains('key') }; });
    };
    var row = function (ic) { var t = document.createElement('template'); t.innerHTML = K.state.bfFull || ''; return [].filter.call(t.content.querySelectorAll('.bf-row:not(.bf-done)'), function (r) { var i = r.querySelector('.bf-ic'); return i && i.textContent.trim() === ic; })[0] || null; };
    var out = (d.injuries || []).filter(function (i) { return i.player; }).map(function (i) { var x = by[i.player]; return { i: i, p: x ? x.p : { name: i.player } }; })
      .concat(R.filter(function (x) { return x.p.injured && !x.inj; }).map(function (x) { return { i: { player: x.p.name }, p: x.p }; }))   // FM shows the injury mark but names no injury yet
      .sort(function (a, b) { return main(b.p) - main(a.p) || (a.i.days || 999) - (b.i.days || 999); });
    var rest = K.restRank(d, R).filter(function (x) { return x.sc > 0; }).sort(function (a, b) { return b.sc - a.sc; }).map(function (r) { return { r: r, x: by[r.p.name] }; });
    var deals = []; try { K.expiringRegulars(d, deals); deals.sort(function (a, b) { return a.m - b.m; }); } catch (e) { }
    var pr = (d.promises || []).filter(function (p) { return p && p.ongoing; }).sort(function (a, b) { return (a.daysLeft == null ? 9999 : a.daysLeft) - (b.daysLeft == null ? 9999 : b.daysLeft); }), pw = row('🤝'), past = pw && pw.querySelector('.bf-pg.past');
    var etc = ['📨', '🗒️', '📈'].map(row).filter(Boolean);
    return { d: d, R: R, by: by, out: out, rest: rest, room: chips('🚪'), watch: chips('⏱️'), prom: pr, past: past ? past.innerHTML : '', deals: deals, etc: etc };
  }
  function main(p) { return p.starts >= 5 || p.apps >= 8 ? 1 : 0; }

  // ── 못 뛰는 선수 ──
  // The columns are our next five fixtures; with none left (season over) they are the coming months.
  function axis(v) {
    var d = v.d, now = ms(K.topDate(d) || d.gameDate) || Date.now();
    var G = (d.next || []).filter(function (g) { return g && g.opp && ms(g.date) != null; }).slice(0, 5);
    if (G.length) return { now: now, n: G.length, games: G, at: G.map(function (g) { return ms(g.date); }) };
    var far = 0; v.out.forEach(function (o) { far = Math.max(far, +o.i.days || 0); });
    var x = new Date(now), at = [], n = Math.max(3, Math.min(9, Math.ceil(far / 30.4) + 1));
    for (var i = 0; i < n; i++) at.push(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + i, 1));
    return { now: now, n: n, months: at, at: at };
  }
  function cover(v) {   // who could stand in: same position, fit, not already in the usual eleven, nobody twice
    var used = {}, xi = {}, M = {}; try { (K.seasonXI(v.d).xi || []).forEach(function (s) { if (s.p) xi[s.p.name] = 1; }); } catch (e) { }
    v.out.forEach(function (o) {
      if (!o.p.pos) return; var want = K.dkPos(o.p.pos);
      var c = v.R.filter(function (x) { return !x.inj && !x.p.injured && x.p.pos && !used[x.p.name] && !xi[x.p.name] && x.p.name !== o.p.name && K.dkPos(x.p.pos) === want; }).sort(function (a, b) { return (b.p.minutes || 0) - (a.p.minutes || 0); })[0];
      if (c) { used[c.p.name] = 1; M[o.p.name] = c.p; }
    });
    return M;
  }
  function outTab(v) {
    var A = axis(v), cv = cover(v), hasC = Object.keys(cv).length, n = A.n;
    var head = A.games ? A.games.map(function (g) { return '<div class="sqs-g">' + K.teamLogo(v.d, g.opp, 'tlogo') + '<b title="' + E(g.opp) + '">' + E(g.opp) + '</b><small>' + day(ms(g.date)).replace('월 ', '.').replace('일', '') + ' ' + (g.home ? '홈' : '원정') + '</small></div>'; }).join('')
      : A.months.map(function (t) { return '<div class="sqs-g mo"><b>' + (new Date(t).getUTCMonth() + 1) + '월</b></div>'; }).join('');
    var bar = function (o) {
      var days = +o.i.days || 0, back = days > 0 ? A.now + days * DAY : null, dur = o.i.duration ? String(o.i.duration) : '';
      if (back == null) return '<div class="sqs-off" style="width:100%"><span>' + (dur ? E(dur) + ' 결장 예상' : '복귀 날짜는 아직 몰라요') + '</span></div>';
      if (A.games) {
        var k = A.at.findIndex(function (t) { return t >= back; });
        if (k < 0) return '<div class="sqs-off" style="width:100%"><span>' + (n > 1 ? n + '경기 모두 결장' : '이 경기 결장') + ', ' + part(back) + '쯤 복귀</span></div>';
        var w = k / n * 100, lab = (k ? E(A.games[k].opp) + '전부터' : '다음 경기부터') + ' 뛸 수 있어요';
        return (k ? '<div class="sqs-off" style="width:' + w + '%">' + (k > 1 ? '<span>' + k + '경기 결장</span>' : '') + '</div>' : '') + '<div class="sqs-on" style="left:' + w + '%;width:' + (100 - w) + '%"><span title="' + lab + '">' + lab + '</span></div>';
      }
      var a0 = A.at[0], a1 = Date.UTC(new Date(a0).getUTCFullYear(), new Date(a0).getUTCMonth() + n, 1), f = function (t) { return Math.max(0, Math.min(100, (t - a0) / (a1 - a0) * 100)); }, l = f(A.now), r = f(back), txt = part(back) + '쯤 복귀';
      return '<div class="sqs-off" style="left:' + l + '%;width:' + Math.max(1.5, r - l) + '%"></div>' + (r < 74 ? '<div class="sqs-on bare" style="left:' + r + '%"><span>' + txt + '</span></div>' : '<div class="sqs-in" style="right:' + (100 - r) + '%"><span>' + txt + '</span></div>');
    };
    var tab = v.out.length ? '<div class="sqs-tl' + (hasC ? '' : ' nc') + '" style="--n:' + n + '"><div class="sqs-r h"><div>누가 언제 돌아오나 <small>예상</small></div><div class="sqs-ax">' + head + '</div>' + (hasC ? '<div>대신 설 선수</div>' : '') + '</div>'
      + v.out.map(function (o) { var c = cv[o.p.name]; return '<div class="sqs-r"><div class="sqs-who"' + pid(o.p) + '>' + face(o.p, 'l') + '<span><b>' + E(nm(o.p)) + '</b><small>' + (main(o.p) ? '<i>주전</i> ' : '') + pos(o.p) + '</small>' + (o.i.what || o.i.duration ? '<em>' + E(o.i.what || '부상') + (o.i.duration ? ' · ' + E(o.i.duration) : '') + '</em>' : '') + '</span></div><div class="sqs-ax ln">' + bar(o) + '</div>' + (hasC ? '<div>' + (c ? who(c) : o.p.pos ? '<small class="sqs-no">같은 자리에는 없어요</small>' : '') + '</div>' : '') + '</div>'; }).join('') + '</div>'
      : '<div class="sqs-calm"><b>지금 다친 선수가 없어요</b><span>모든 선수를 쓸 수 있어요.</span></div>';
    var g0 = A.games && A.games[0], forG = g0 ? E(g0.opp) + '전에 ' : '';
    var rs = v.rest.slice(0, 4), L = [['골키퍼', 0], ['수비', 1], ['미드필더', 2], ['공격', 3]].map(function (l) { var all = v.R.filter(function (x) { return line(x.p) === l[1]; }); return [l[0], all.filter(function (x) { return !x.inj && !x.p.injured; }).length, all.length]; }).filter(function (l) { return l[2]; });
    var ok = v.R.filter(function (x) { return !x.inj && !x.p.injured; }).length;
    return tab + '<div class="sqs-two' + (rs.length ? '' : ' one') + '">' + (rs.length ? '<section><h4>' + forG + '쉬게 할 만한 선수' + (v.rest.length > 4 ? '<button type="button" data-sqt="rest">' + v.rest.length + '명 모두 보기</button>' : '') + '</h4>' + rs.map(restRow).join('') + '</section>' : '')
      + '<section class="sqs-can"><h4>' + forG + '쓸 수 있는 선수</h4><div class="sqs-n"><b>' + ok + '</b> / ' + v.R.length + '명</div>' + L.map(function (l) { var h = ''; for (var i = 0; i < l[2]; i++) h += '<i' + (i < l[1] ? '' : ' class="x"') + '></i>'; return '<div class="sqs-ln"><span>' + l[0] + '</span><div>' + h + '</div><b>' + l[1] + '</b></div>'; }).join('') + '</section></div>';
  }
  function line(p) { if (p.keeper) return 0; var k = K.dkPos(p.pos || ''); return k === 'GK' ? 0 : /^(CB|LB|RB)$/.test(k) ? 1 : /^(CDM|CM|CAM)$/.test(k) ? 2 : 3; }

  // ── 쉬게 할 선수 ──
  function restRow(o) { var p = o.x.p; return '<div class="sqs-l">' + who(p, o.r.why.map(function (w) { return '<i class="' + w[1] + '">' + E(w[0].replace(/^체력 .*/, '컨디션 낮음').replace(/^경기력 .*/, '경기력 낮음')) + '</i>'; }).join(' · ') || pos(p)) + mins(o.x.last) + (p.cond == null ? '' : '<span class="sqs-c"><small>컨디션</small>' + pc(p.cond, 75, 85) + '</span>') + '</div>'; }
  function restTab(v) {
    if (!v.rest.length) return calm('지금은 쉬게 할 선수가 없어요', '연달아 뛴 선수도, 컨디션이 떨어진 선수도 없어요.');
    var m = v.rest.some(function (o) { return o.x.last.length; });
    return '<section class="sqs-full"><h4>먼저 쉬어야 할 순서예요</h4><div class="sqs-cols">' + v.rest.map(restRow).join('') + '</div></section>' + (m ? '<p class="sqs-note">칸은 최근 경기에 뛴 시간(분)이고, 오른쪽이 가장 최근이에요. 빈 칸은 뛰지 않은 경기예요.</p>' : '');
  }
  // ── 라커룸 ──
  function calm(a, b) { return '<div class="sqs-calm big"><b>' + a + '</b><span>' + b + '</span></div>'; }
  function noteRow(o) { return '<div class="sqs-l">' + who(o.x.p) + '<span class="sqs-w' + (o.hot ? ' hot' : '') + '">' + E(o.note) + '</span></div>'; }
  function roomTab(v) {
    var h = '';
    if (v.room.length) h += '<section><h4>불만이나 낮은 사기 <small>' + v.room.length + '명</small></h4>' + v.room.map(noteRow).join('') + '</section>';
    if (v.watch.length) h += '<section><h4>곧 불만이 생길 수 있는 선수 <small>' + v.watch.length + '명</small></h4>' + v.watch.map(noteRow).join('') + '</section>';
    if (v.prom.length || v.past) h += '<section><h4>약속' + (v.prom.length ? ' <small>' + v.prom.length + '건</small>' : '') + '</h4>' + v.prom.map(function (p) {
      var t = String(p.target || ''), m = v.R.filter(function (x) { return x.p.name === t || nm(x.p) === K.cleanName(t); })[0], st = String(p.status || ''), bad = /나쁨|bad|poor|위험|실패|어김|불만|실망/i.test(st), late = p.daysLeft != null && p.daysLeft <= 14, ti = E(p.title || p.text || '약속');
      return '<div class="sqs-l">' + (m ? who(m.p, ti) : '<span class="sqs-who"><span><b>' + E(t && t !== p.title ? K.cleanName(t) : '팀') + '</b><small>' + ti + '</small></span></span>') + (p.pct != null ? '<span class="sqs-bar" title="' + Math.round(p.pct) + '%"><i style="width:' + Math.max(3, Math.min(100, p.pct)) + '%"></i></span>' : '')
        + '<span class="sqs-w' + (bad || late ? ' hot' : '') + '">' + (p.daysLeft == null ? E(st || '진행 중') : p.daysLeft <= 0 ? '기한 지남' : p.daysLeft + '일 남음') + (p.daysLeft != null && st ? '<small>' + E(st) + '</small>' : '') + '</span></div>'; }).join('') + (v.past ? '<div class="sqs-past">' + v.past + '</div>' : '') + '</section>';
    return h ? '<div class="sqs-sec">' + h + '</div>' : calm('라커룸이 조용해요', '불만도, 지켜야 할 약속도 없어요.');
  }
  // ── 계약 ──
  function dealTab(v) {
    if (!v.deals.length) return calm('급한 계약이 없어요', '많이 뛰는 선수 가운데 여섯 달 안에 끝나는 계약이 없어요.');
    return '<section class="sqs-full"><h4>많이 뛰는 선수 가운데 곧 끝나는 계약</h4><div class="sqs-cols">' + v.deals.map(function (x) { var t = ms(x.p.contract); return '<div class="sqs-l">' + who(x.p, pos(x.p) + (x.p.age ? ' · ' + x.p.age + '세' : '')) + '<span class="sqs-pay">' + E(x.p.wageText || '') + '</span><span class="sqs-w' + (x.m <= 3 ? ' hot' : '') + '">' + (x.m < 1 ? '이번 달 만료' : Math.round(x.m) + '개월 남음') + (t ? '<small>' + day(t) + '까지</small>' : '') + '</span></div>'; }).join('') + '</div></section>';
  }
  // ── 전체 선수 ──
  function allTab(v) {
    var ord = function (x) { return x.inj ? 0 : x.mk === 'low' ? 1 : x.over ? 2 : 3; }, R = v.R.slice().sort(function (a, b) { return ord(a) - ord(b) || (b.p.minutes || 0) - (a.p.minutes || 0); });
    var c = R.some(function (x) { return x.p.cond != null; }), s = R.some(function (x) { return x.p.sharp != null; }), m = R.some(function (x) { return x.mk; }), l = R.some(function (x) { return x.last.length; });
    var cols = 'minmax(190px,1.3fr) 76px' + (c ? ' 66px' : '') + (s ? ' 66px' : '') + (m ? ' 96px' : '') + (l ? ' 190px' : '') + ' minmax(170px,1.2fr)';
    return '<div class="sqs-t" style="--c:' + cols + '"><div class="sqs-tr h"><span>선수</span><span>자리</span>' + (c ? '<span>컨디션</span>' : '') + (s ? '<span>경기력</span>' : '') + (m ? '<span>사기</span>' : '') + (l ? '<span>최근 출전(분)</span>' : '') + '<span>상태</span></div>' + R.map(function (x) {
      var p = x.p, st = x.inj ? '<i class="bad">' + E(x.inj.what || '부상') + (x.inj.days > 0 ? ' · 약 ' + x.inj.days + '일' : '') + '</i>' : x.flag ? '<i class="' + (x.flag[0] === 'bad' ? 'bad' : x.flag[0] === 'good' ? 'ok' : 'warn') + '">' + E(x.flag[1]) + '</i><small>' + E(x.flag[2] || '') + '</small>' : '';
      return '<div class="sqs-tr"' + pid(p) + '><span class="sqs-nm">' + face(p, 's') + '<b>' + E(nm(p)) + '</b></span><span>' + pos(p) + '</span>' + (c ? '<span>' + pc(p.cond, 75, 85) + '</span>' : '') + (s ? '<span>' + pc(p.sharp, 60, 75) + '</span>' : '') + (m ? '<span class="sqs-mo ' + x.mk + '">' + (p.morale ? E(K.moraleKo(p.morale)) : '') + '</span>' : '') + (l ? '<span>' + mins(x.last) + '</span>' : '') + '<span class="sqs-st">' + st + '</span></div>'; }).join('') + '</div>';
  }
  function etcTab(v) { return '<div class="sqs-sec sqs-etc">' + v.etc.map(function (r) { return '<section><h4>' + r.querySelector('.bf-k').innerHTML + '</h4><div class="bf-v">' + r.querySelector('.bf-v').innerHTML + '</div></section>'; }).join('') + '</div>'; }

  var TABS = [['out', '못 뛰는 선수', function (v) { return v.out.length; }, outTab, ['squad', '스쿼드에서 보기']], ['rest', '쉬게 할 선수', function (v) { return v.rest.length; }, restTab, ['squad', '스쿼드에서 보기']],
    ['room', '라커룸', function (v) { return v.room.length + v.watch.length + v.prom.length; }, roomTab, ['squad', '선수단에서 보기']], ['deal', '계약', function (v) { return v.deals.length; }, dealTab, ['desk@alert', '계약 화면에서 보기']],
    ['all', '전체 선수', function (v) { return v.R.length; }, allTab, null], ['etc', '그 밖에', function (v) { return v.etc.length; }, etcTab, null]];
  function first(v) {   // the tab of the most pressing 할 일 row, else the first tab with someone in it
    var r = (K.state.bfRows || []).filter(function (x) { return OF[x.ic]; }), t = r.filter(function (x) { return x.lv === 'bad'; })[0] || r.filter(function (x) { return x.lv === 'warn'; })[0];
    if (t) return OF[t.ic]; var f = TABS.filter(function (x) { return x[2](v); })[0]; return f ? f[0] : 'out';
  }
  function draw() {
    var T = TABS.filter(function (t) { return t[0] === TAB; })[0]; if (!T || (TAB === 'etc' && !V.etc.length)) T = TABS[0]; TAB = T[0];
    var f = T[4];
    OV.querySelector('.sqs-tabs').innerHTML = TABS.filter(function (t) { return t[0] !== 'etc' || V.etc.length; }).map(function (t) { var n = t[2](V); return '<button type="button" role="tab" data-sqt="' + t[0] + '" aria-selected="' + (t[0] === TAB) + '" class="' + (t[0] === TAB ? 'on' : '') + '">' + t[1] + (n ? '<b>' + n + '</b>' : '') + '</button>'; }).join('')
      + (f ? '<button type="button" class="sqs-go" ' + (f[0].indexOf('desk@') === 0 ? 'data-godesk="' + f[0].slice(5) + '"' : 'data-go="' + f[0] + '"') + '>' + f[1] + '</button>' : '');
    var b = OV.querySelector('.sqs-b'); b.innerHTML = T[3](V); b.scrollTop = 0; b.setAttribute('data-t', TAB);
  }
  function close() { if (!OV) return; document.removeEventListener('keydown', key, true); OV.remove(); OV = null; V = null; }
  function key(e) { if (e.key === 'Escape' && OV && OV === [].slice.call(document.querySelectorAll('.tw-ov')).pop()) { e.stopPropagation(); close(); } }
  /* at: a tab id, a 할 일 icon, or '' (the most pressing one) */
  function open(at, k) {
    K = k; D = K.state.data; if (!D) return; close(); css();
    V = read(D); TAB = OF[at] || at || first(V);
    OV = document.createElement('div'); OV.className = 'tw-ov sqs-ov';
    OV.innerHTML = '<div class="tw-box sqs-box" role="dialog" aria-label="선수 상태"><button type="button" class="tw-x" aria-label="닫기">✕</button><h2>선수 상태</h2><div class="sqs-tabs" role="tablist"></div><div class="sqs-b"></div></div>';
    OV.addEventListener('click', function (e) {
      if (e.target === OV || e.target.closest('.tw-x')) return close();
      var t = e.target.closest('[data-sqt]'); if (t) { TAB = t.getAttribute('data-sqt'); return draw(); }
      if (e.target.closest('[data-pid], [data-go], [data-godesk], [data-goto]')) setTimeout(close, 0);
    });
    draw(); document.body.appendChild(OV); document.addEventListener('keydown', key, true);
  }
  function css() {
    if (document.getElementById('sqs-css')) return; var s = document.createElement('style'); s.id = 'sqs-css';
    s.textContent = '.tw-ov.sqs-ov{align-items:start;padding-top:11vh}.tw-box.sqs-box{width:min(1180px,96vw);max-height:80vh;padding:22px 26px 24px;display:flex;flex-direction:column;gap:14px;overflow:hidden}body.v6 .sqs-box>h2{margin:0;font-size:24px;font-weight:800}'
      + '.sqs-tabs{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.sqs-tabs button{padding:8px 15px;border-radius:7px;border:1px solid var(--line);background:none;color:var(--ink);font:inherit;font-size:15px;font-weight:600;cursor:pointer}.sqs-tabs button b{margin-left:7px;font-variant-numeric:tabular-nums}.sqs-tabs button:hover{border-color:var(--acc)}.sqs-tabs button.on{background:var(--acc);border-color:var(--acc);color:var(--on-acc)}.sqs-tabs .sqs-go{margin-left:auto;border-color:transparent;color:var(--muted);font-size:14px}'
      + '.sqs-b{overflow:auto;min-height:0;display:grid;gap:14px;align-content:start}.sqs-b h4{margin:0 0 6px;font-size:15px;font-weight:700;display:flex;align-items:baseline;gap:8px}.sqs-b h4 small{color:var(--muted);font-weight:600;font-size:14px}.sqs-b h4 button{margin-left:auto;border:0;background:none;padding:0;color:var(--acc-t,var(--acc));font:inherit;font-size:14px;font-weight:600;cursor:pointer}'
      + '.sqs-b section{border:1px solid var(--line);border-radius:8px;padding:14px 18px;min-width:0}'
      + '.sqs-who{display:flex;align-items:center;gap:11px;min-width:0;cursor:pointer}.sqs-who>span:last-child{min-width:0;display:grid;gap:1px}.sqs-who b{font-size:15.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sqs-who:hover b{color:var(--acc-t,var(--acc))}.sqs-who small{font-size:13.5px;color:var(--muted)}.sqs-who em{font-style:normal;font-size:14px;color:var(--bad)}.sqs-who i{font-style:normal;font-weight:700}.sqs-b i.bad{color:var(--bad)}.sqs-b i.warn{color:var(--warn)}.sqs-b i.ok{color:var(--ok)}.sqs-who small i:not([class]){color:var(--acc-t,var(--acc))}'
      + '.sqs-b .face.sqs-f,.sqs-b .initials.sqs-f{width:36px;height:36px;flex:none}.sqs-b .sqs-f.l{width:46px!important;height:46px!important}.sqs-b .sqs-f.s{width:28px!important;height:28px!important}'
      + '.sqs-tl{border:1px solid var(--line);border-radius:8px}.sqs-r{display:grid;grid-template-columns:minmax(230px,290px) minmax(0,1fr) minmax(170px,200px);align-items:center;min-height:80px;border-top:1px solid var(--line)}.sqs-tl.nc .sqs-r{grid-template-columns:minmax(230px,290px) minmax(0,1fr)}.sqs-r>div:not(.sqs-ax){padding:0 16px}.sqs-r.h{border-top:0;min-height:0;font-size:14px;color:var(--muted);padding:12px 0 10px;align-items:end}.sqs-r.h small{font-size:13px;opacity:.85}'
      + '.sqs-ax{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));align-self:stretch;align-items:end;position:relative}.sqs-ax.ln{background:repeating-linear-gradient(90deg,var(--line) 0 1px,transparent 1px calc(100%/var(--n)))}.sqs-g{display:grid;justify-items:center;gap:2px;padding:0 4px;min-width:0;text-align:center}.sqs-g .tlogo{width:26px;height:26px}.sqs-g b{max-width:100%;color:var(--ink);font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sqs-g small{font-variant-numeric:tabular-nums;opacity:1!important}'
      + '.sqs-ax.ln>div{position:absolute;top:50%;margin-top:-17px;height:34px;display:flex;align-items:center;font-size:14px;font-weight:700;white-space:nowrap}.sqs-ax.ln>div>span{overflow:hidden;text-overflow:ellipsis;padding:0 12px}.sqs-off{left:0;background:color-mix(in srgb,var(--bad) 24%,transparent);border-left:3px solid var(--bad)}.sqs-on{background:color-mix(in srgb,var(--ok) 20%,transparent);border-left:3px solid var(--ok)}.sqs-on.bare{background:none}.sqs-no{color:var(--muted);font-size:13.5px}'
      + '.sqs-two{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:14px}.sqs-two.one{grid-template-columns:minmax(0,1fr)}.sqs-l{display:flex;align-items:center;gap:14px;padding:8px 0;border-top:1px solid var(--hair)}h4+.sqs-l,.sqs-cols>.sqs-l:first-child{border-top:0}.sqs-l>.sqs-who{flex:1}'
      + '.sqs-min{display:flex;gap:4px}.sqs-min u{text-decoration:none;width:34px;height:25px;display:grid;place-items:center;border-radius:4px;border:1px solid var(--line);font-size:13px;font-weight:700;font-variant-numeric:tabular-nums}.sqs-min u.p{background:rgba(var(--ov,255,255,255),.08)}.sqs-min u.f{background:rgba(var(--acc-rgb),.26);border-color:transparent}.sqs-pc{min-width:52px;text-align:right;font-size:18px;font-weight:800;font-variant-numeric:tabular-nums}.sqs-c{display:flex;align-items:baseline;gap:6px}.sqs-c small{font-size:13px;color:var(--muted)}.sqs-pc.bad{color:var(--bad)}.sqs-pc.warn{color:var(--warn)}'
      + '.sqs-n{font-size:18px;font-weight:600;color:var(--muted);margin:-4px 0 8px}.sqs-n b{font-size:46px;line-height:1.15;font-weight:800;color:var(--ink);font-variant-numeric:tabular-nums}.sqs-ln{display:grid;grid-template-columns:66px minmax(0,1fr) 22px;align-items:center;gap:10px;padding:4px 0;font-size:14px}.sqs-ln div{display:flex;gap:3px}.sqs-ln i{flex:1;height:10px;border-radius:2px;background:var(--ok)}.sqs-ln i.x{background:color-mix(in srgb,var(--bad) 60%,transparent)}.sqs-ln b{text-align:right;font-variant-numeric:tabular-nums}.sqs-two.one .sqs-can{display:grid;grid-template-columns:240px minmax(0,1fr) minmax(0,1fr);column-gap:32px}.sqs-two.one .sqs-can h4{grid-column:1/-1}.sqs-two.one .sqs-n{grid-row:2/4}'
      + '.sqs-calm{border:1px solid var(--line);border-radius:8px;padding:16px 18px;display:flex;align-items:baseline;gap:12px;color:var(--muted)}.sqs-calm b{font-size:18px;color:var(--ink)}.sqs-calm.big{display:grid;justify-items:center;gap:6px;padding:52px 20px}.sqs-calm.big b{font-size:21px}'
      + '.sqs-cols{columns:2;column-gap:40px}.sqs-cols .sqs-l{break-inside:avoid}.sqs-cols:not(:has(>:nth-child(7))){columns:1}.sqs-note{margin:0;font-size:13.5px;color:var(--muted)}.sqs-w{font-size:14.5px;text-align:right;max-width:58%}.sqs-w small{display:block;font-size:13px;font-weight:500;color:var(--muted)}.sqs-w.hot{color:var(--bad);font-weight:700}.sqs-pay{font-size:14px;color:var(--muted);white-space:nowrap}'
      + '.sqs-sec{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,440px),1fr));gap:14px;align-items:start}.sqs-bar{flex:0 1 130px;height:7px;border-radius:4px;background:var(--line);overflow:hidden}.sqs-bar i{display:block;height:100%;background:var(--acc)}.sqs-past{display:flex;flex-wrap:wrap;gap:4px 14px;padding-top:9px;border-top:1px solid var(--hair);font-size:13.5px;color:var(--muted)}.sqs-past em{font-style:normal}.sqs-etc .bf-more{display:none}.sqs-etc .bf-v{display:flex;flex-wrap:wrap;gap:8px}'
      + '.sqs-t{min-width:0}.sqs-tr{display:grid;grid-template-columns:var(--c);gap:12px;align-items:center;padding:6px 8px;border-top:1px solid var(--hair);font-size:14px;cursor:pointer}.sqs-tr:not(.h):hover{background:rgba(var(--ov,255,255,255),.05)}.sqs-tr.h{position:sticky;top:0;z-index:1;background:var(--panel);border-top:0;color:var(--muted);font-size:13.5px;cursor:default}.sqs-tr .sqs-pc{font-size:15px;text-align:left}.sqs-nm{display:flex;align-items:center;gap:9px;min-width:0}.sqs-nm b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sqs-mo.good{color:var(--ok)}.sqs-mo.low{color:var(--bad);font-weight:700}.sqs-st{display:flex;flex-wrap:wrap;gap:0 8px}.sqs-st i{font-style:normal;font-weight:700}.sqs-st small{color:var(--muted);font-size:13.5px}'
      + '@media(max-height:900px){.tw-ov.sqs-ov{padding-top:5vh}.tw-box.sqs-box{max-height:90vh;gap:11px;padding:16px 22px 18px}.sqs-r{min-height:72px}.sqs-l{padding:6px 0}}'
      + '@media(max-width:900px){.sqs-two,.sqs-two.one .sqs-can{grid-template-columns:minmax(0,1fr)}.sqs-two.one .sqs-n{grid-row:auto}.sqs-r,.sqs-tl.nc .sqs-r{grid-template-columns:minmax(0,1fr);gap:8px;padding:10px 0}.sqs-r.h>div:not(.sqs-ax){display:none}.sqs-ax.ln{min-height:40px;margin:0 12px}.sqs-cols{columns:1}.sqs-t{overflow-x:auto}.sqs-tr{min-width:760px}}';
    document.head.appendChild(s);
  }
  Y.mods = Y.mods || {}; Y.mods.sqstate = { open: open, close: close };
})();
