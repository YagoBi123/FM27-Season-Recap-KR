/* 야고비 감독실 · 진행과 경기 이야기 (mod-officeplay.js, office-play-v1, jacob 12-25 '1번 + 3번 같이')
 *  - now():   지금 할 일 탭. 날짜 줄 · 답할 일 · 예상 선발 · 상대 · 최근 경기. 넘기는 동안 볼 것까지 한 화면에 둔다.
 *  - story(): 경기가 끝난 뒤 한 장. 결과와 승부 · 눈에 띈 선수 · 순위 · 다음 상대.
 *  - mod-office.js 가 감독실을 그릴 때만 부른다. 여기서는 새로 읽거나 저장하지 않고, FM 에 아무것도 보내지 않는다.
 */
(function () {
  'use strict';
  var Y = window.YG, O = window.YGOffice; if (!Y || !O || !Y.mods || Y.mods.officeplay) return;
  var esc = Y.esc, cn = function (n) { return Y.cleanName ? Y.cleanName(n || '') : String(n || ''); }, last = function (n) { n = cn(n); return Y.lastName ? Y.lastName(n) : n; }, day = function (x) { return String(x || '').slice(0, 10); };
  var safe = function (f, v) { try { var r = f(); return r == null ? v : r; } catch (e) { return v; } }, n2 = function (v) { return v == null || isNaN(v) ? '–' : (+v).toFixed(2); };
  var DOW = ['일', '월', '화', '수', '목', '금', '토'], RES = { W: '승', D: '무', L: '패' };
  var dow = function (x) { return DOW[new Date(x + 'T00:00:00Z').getUTCDay()]; }, dot = function (x) { return +x.slice(5, 7) + '.' + +x.slice(8, 10); }, resOf = function (g) { return g.gf > g.ga ? 'W' : g.gf < g.ga ? 'L' : 'D'; };
  var table = function (d) { return (d.table && d.table.length ? d.table : d._tableShow) || []; }, rowOf = function (d, team) { var n = cn(team); return table(d).filter(function (r) { return cn(r.team) === n; })[0] || null; };
  var crest = function (d, team, logo, cls) { var r = rowOf(d, team), src = Y.logoSrc ? Y.logoSrc(logo != null ? logo : r && r.logo, team) : ''; return src ? '<img class="' + cls + '" src="' + esc(src) + '" alt="" onerror="this.style.visibility=\'hidden\'">' : '<i class="' + cls + '"></i>'; };
  var chips = function (f) { return '<span class="op-f">' + f.map(function (x) { return '<i class="o' + x + '">' + RES[x] + '</i>'; }).join('') + '</span>'; };
  var form = function (r) { return String(r && r.form || '').split('').filter(function (x) { return RES[x]; }).slice(-5); };

  // ── 날짜 줄: 8칸. 지난 날 · 오늘 · 멈출 날 · 경기 날 ─────────────────────
  function track(c, K) {
    var s = c.s, f = s.fixtures[0], n = f ? O.daysBetween(s.date, f.date) : 99, from = O.addDays(s.date, n <= 6 ? n - 7 : -1), eve = f && K.target === 'eve' ? O.addDays(f.date, -1) : '', need = s.inbox.filter(function (x) { return x.required; }).length, h = '';
    for (var i = 0; i < 8; i++) {
      var x = O.addDays(from, i), g = s.results.filter(function (r) { return r.date === x; })[0], m = s.fixtures.filter(function (r) { return r.date === x; })[0], today = x === s.date, past = x < s.date, back = past ? [] : s.roster.filter(function (p) { return p.injured && p.backOn === x; }), due = past ? 0 : s.inbox.filter(function (q) { return q.due === x && !q.done; }).length;
      var t = g ? '<b class="o' + resOf(g) + '">' + g.gf + '-' + g.ga + '</b> ' + esc(g.opp) : m ? crest(c.d, m.opp, m.logo, 'op-c') + esc(m.opp) + (m.home ? ' 홈' : ' 원정') : today ? (need ? '답할 일 ' + need + '개' : '오늘') : due ? '기한 ' + due + '개' : back.length ? esc(last(back[0].name)) + (back.length > 1 ? ' 외 ' + (back.length - 1) + '명' : '') + ' 복귀' : s.windows.close === x ? '이적시장 마감' : x === eve ? '여기까지 진행' : '';
      h += '<li class="' + (m ? 'mt' : '') + (today ? ' on' : past ? ' ok' : '') + (x === eve && !today && !past ? ' eve' : '') + '"' + (today ? ' aria-current="date"' : '') + '><b>' + dot(x) + '</b><small>' + dow(x) + '</small><span>' + t + '</span></li>';
    }
    return '<ol class="op-track" aria-label="날짜">' + h + '</ol>';
  }

  // ── 예상 선발: 세운 계획이 있으면 그 선수, 없으면 지금 선발 ──────────────
  function pitch(c, K) {
    var s = c.s, f = s.fixtures[0], xi = safe(function () { return Y.xiNow(c.d); }, c.d), L = (xi.lineup || []).filter(function (x) { return x && x.name; }), T = s.tactic; if (!T || L.length !== 11 || !Y.xiLayout) return '';
    var D = f ? O.draftOf(c.db, f.id) : {}, sq = {}, cond = 0, plan = 0; (c.d.squad || []).forEach(function (p) { if (p && p.name) sq[cn(p.name)] = p; });
    var men = L.map(function (x, i) { var k = T.slots[i], w = D[k.id] && O.byId(s, D[k.id].playerId), p = w || O.byId(s, s.xi[k.id]), n = p ? p.name : cn(x.name), q = sq[n] || {}, a = p && f ? O.avail(p, f) : { st: 'yes' }; if (w) plan++; if (q.cond != null) cond++; return { slot: x, n: n, id: q.id != null ? q.id : x.id, cond: q.cond, rt: +q.rating > 0 ? +q.rating : null, bad: a.st === 'no' ? a.why.split(' · ')[0] : '', plan: !!w }; }), C = cond >= 6;
    var rows = Y.xiLayout(men, function (m) { return m.slot; }), nr = rows.length;
    var h = rows.map(function (r, i) { var y = nr > 1 ? 8 + i * 80 / (nr - 1) : 45; return r.map(function (o, j) { var m = o.it, x = r.length > 4 ? 12.5 + j * 75 / (r.length - 1) : Math.max(12.5, Math.min(87.5, o.x)), v = C ? m.cond : m.rt, low = C ? v != null && v < 80 : v != null && v < 6.5; return '<div class="op-m' + (m.bad ? ' bad' : m.plan ? ' pl' : '') + '" style="left:' + x.toFixed(1) + '%;top:' + (y + (o.deep ? 6 : 0)).toFixed(1) + '%">' + Y.faceHtml(m.id, m.n, 'op-p', 'me') + '<span>' + esc(last(m.n)) + (m.bad ? ' <em class="lo">' + esc(m.bad) + '</em>' : v != null ? ' <em' + (low ? ' class="lo"' : '') + '>' + (C ? v + '%' : v.toFixed(2)) + '</em>' : '') + '</span></div>'; }).join(''); }).join('');
    return K.card(f ? esc(f.opp) + '전 예상 선발' : '지금 선발', '<div class="op-pitch"><i class="hf"></i><i class="ci"></i><i class="bx"></i>' + h + '</div><div class="of-bt">' + K.B('tab', plan ? '선발 계획 고치기' : '선발 계획 세우기', '', K.at('v', 'prep')) + '<small>' + (plan ? '계획한 ' + plan + '자리를 반영했어요' : '지금 전술 ' + esc(T.name) + ' 그대로예요') + '</small></div>', 'op-xi', '<small>숫자는 ' + (C ? '몸 상태' : '시즌 평점') + '</small>');
  }

  // ── 상대 · 우리 최근 경기 · 순위 ──────────────────────────────────────
  function rank(T, r, key, up) { var v = function (x) { return x[key] / x.played; }, A = T.filter(function (x) { return x.played && x[key] != null; }); if (!r.played || r[key] == null || A.length < 4) return null; return 1 + A.filter(function (x) { return up ? v(x) > v(r) : v(x) < v(r); }).length; }
  function foe(c, K, f, more) {
    var d = c.d, r = rowOf(d, f.opp), T = table(d), raw = (d.next || []).filter(function (g) { return g && g.opp === f.opp && day(g.date) === f.date; })[0] || {}, M = (raw.meetings || []).filter(function (m) { return m && m.res; }).slice(0, 3), F = form(r), a = r && rank(T, r, 'gf', true), b = r && rank(T, r, 'ga', false), n = O.daysBetween(c.s.date, f.date);
    var rows = [r && r.played ? ['시즌', r.won + '승 ' + r.drawn + '무 ' + r.lost + '패'] : null, a ? ['득점', '리그 ' + a + '위'] : null, b ? ['수비', '리그 ' + b + '위'] : null, M.length ? ['맞대결', M.map(function (m) { return '<b class="o' + m.res + '">' + m.gf + '-' + m.ga + '</b>' + (m.home ? ' 홈' : ' 원정'); }).join(' · ')] : null].filter(Boolean);
    return K.card('상대 ' + esc(f.opp), '<div class="op-foe">' + crest(d, f.opp, f.logo, 'op-l') + '<div><b>' + O.md(f.date) + ' ' + (f.home ? '홈' : '원정') + '</b><small>' + esc(f.comp) + ' · ' + (n ? n + '일 뒤' : '오늘') + '</small>' + (F.length ? chips(F) : '') + '</div></div>' + (rows.length ? '<dl class="op-dl">' + rows.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '</dl>' : '') + (more || ''), '', r ? '<small>' + r.pos + '위</small>' : '');
  }
  function five(c, K) { var G = c.s.results.slice(0, 5).reverse(); return G.length ? K.card('우리 최근 ' + G.length + '경기', '<ul class="op-g5">' + G.map(function (g) { return '<li><b class="o' + resOf(g) + '">' + g.gf + '-' + g.ga + '</b><small>' + esc(g.opp) + '</small></li>'; }).join('') + '</ul>', '', '<small>오른쪽이 최근</small>') : ''; }
  function near(d, n) { var T = table(d).filter(function (r) { return r && r.team; }), i = T.findIndex(function (r) { return r.mine; }); if (i < 0) return []; var a = Math.max(0, Math.min(i - (n >> 1), T.length - n)); return T.slice(a, a + n); }
  function rowsHtml(d, n) { return '<table class="op-t">' + near(d, n).map(function (r) { return '<tr' + (r.mine ? ' class="me"' : '') + '><td>' + r.pos + '</td><td>' + crest(d, r.team, r.logo, 'op-c') + '<span>' + esc(cn(r.team)) + '</span></td><td>' + r.played + '경기</td><td>' + (r.gd > 0 ? '+' : '') + r.gd + '</td><td><b>' + r.points + '점</b></td></tr>'; }).join('') + '</table>'; }

  // ── 넘긴 날들 한눈에: 감독실에서 마지막으로 본 날과 오늘을 견준다. 이틀 이상 지났을 때만, 읽은 자료로만 말한다 ──
  var SEEN = null, LOW = /poor|abysmal|low|나쁨|낮음|최악|불만/i;
  function look(c) { var M = {}, T = {}; (c.d.squad || []).forEach(function (p) { if (p && p.name) M[cn(p.name)] = { inj: !!p.injured, cond: p.cond != null ? +p.cond : null, end: day(p.contract), card: +p.card || 0, low: p.morale ? LOW.test(p.morale) : null, id: p.id }; }); table(c.d).forEach(function (r) { if (r && r.team) T[cn(r.team)] = { pos: r.pos, pts: r.points }; }); return { k: c.s.scope.save + '|' + c.s.scope.branch, date: c.s.date, men: M, T: T, mail: c.s.inbox.map(function (x) { return x.id; }) }; }
  function skipped(c) {
    var g = lastGame(c), a = SEEN, s = c.s; if (!a || a.k !== s.scope.save + '|' + s.scope.branch || s.date < a.date || g && g.date > a.date || O.daysBetween(a.date, s.date) > 60) { SEEN = look(c); return null; }
    if (O.daysBetween(a.date, s.date) < 2) return null; if (a.now && a.now.d === c.d) return a.now.v;
    var b = look(c), L = [], xi = {}, left = function (e, d) { return e ? O.daysBetween(d, e) : 9999; }; Object.keys(s.xi).forEach(function (k) { var p = O.byId(s, s.xi[k]); if (p) xi[p.name] = 1; });
    var add = function (w, n, t, x, y, up) { L.push({ w: w + (xi[n] ? -0.5 : 0), n: n, t: t, x: x, y: y, up: up, id: (b.men[n] || {}).id, team: !b.men[n] }); };
    Object.keys(b.men).forEach(function (n) {
      var p = b.men[n], q = a.men[n], r = s.roster.filter(function (m) { return m.name === n; })[0] || {}; if (!q) { add(4, n, '새로 들어온 선수예요', '', '합류', 'W'); return; }
      if (p.inj && !q.inj) add(1, n, r.backOn ? O.md(r.backOn) + ' 복귀 예상' : '새로 다쳤어요', '', '부상', 'L'); else if (!p.inj && q.inj) add(2, n, '다시 뛸 수 있어요', '부상', '복귀', 'W');
      else if (xi[n] && p.cond != null && q.cond != null && q.cond < 85 && p.cond >= 90) add(5, n, '몸 상태가 돌아왔어요', q.cond + '%', p.cond + '%', 'W');
      if (p.low && q.low === false) add(3, n, '마음이 상했어요', '', '불만', 'L'); else if (p.low === false && q.low) add(6, n, '마음이 풀렸어요', '불만', '보통', 'W');
      [183, 366].some(function (d) { if (p.end !== q.end || left(p.end, s.date) > d || left(q.end, a.date) <= d) return false; add(4, n, '재계약을 생각할 때예요', '', d < 200 ? '6개월 남음' : '1년 남음', 'D'); return true; });
      if (p.card > q.card && q.card) add(7, n, '능력이 올랐어요', q.card, p.card, 'W');
    });
    var me = near(c.d, 1)[0], my = me && me.pos; Object.keys(b.T).forEach(function (n) { var p = b.T[n], q = a.T[n]; if (!q) return; if (me && n === cn(me.team)) { if (p.pos !== q.pos) L.push({ w: 2.5, n: '우리 순위', t: '다른 팀 경기로 바뀌었어요', x: q.pos + '위', y: p.pos + '위', up: p.pos < q.pos ? 'W' : 'L', team: me.team }); } else if (my && Math.abs(p.pos - my) <= 2 && p.pts !== q.pts) L.push({ w: 5.5, n: n, t: p.pos + '위 · 우리와 ' + Math.abs(p.pts - me.points) + '점 차이', x: q.pts + '점', y: p.pts + '점', up: 'L', team: n }); });
    var mail = s.inbox.filter(function (x) { return a.mail.indexOf(x.id) < 0; }).length; L.sort(function (x, y) { return x.w - y.w; }); a.now = { d: c.d, v: L.length || mail ? { n: O.daysBetween(a.date, s.date), from: a.date, list: L, mail: mail } : null }; if (!a.now.v) SEEN = b; return a.now && a.now.v;
  }
  function seen(c) { SEEN = look(c); }
  function skipHtml(c, K) {
    var v = skipped(c); if (!v) return ''; var all = K.open.skip, L = all ? v.list : v.list.slice(0, 6);
    return K.card(v.n + '일을 넘겼어요' + (v.list.length ? '. 바뀐 건 ' + v.list.length + '가지예요' : ''), (L.length ? '<ul class="op-sk">' + L.map(function (x) { return '<li>' + (x.team ? crest(c.d, x.team === true ? x.n : x.team, null, 'op-l') : Y.faceHtml(x.id, x.n, 'op-p', 'me')) + '<p><b>' + esc(x.team ? x.n : last(x.n)) + '</b><small>' + esc(x.t) + '</small></p><em>' + (x.x !== '' ? '<small>' + esc(x.x) + ' →</small> ' : '') + '<b class="o' + x.up + '">' + esc(x.y) + '</b></em></li>'; }).join('') + '</ul>' : '') + '<div class="of-bt">' + K.B('skipOk', '확인했어요') + (v.list.length > 6 ? K.B('skipAll', all ? '중요한 것만' : '나머지 ' + (v.list.length - 6) + '가지') : '') + (v.mail ? '<small>새 소식 ' + v.mail + '개는 수신함에 있어요</small>' : '') + '</div>', '', '<small>' + O.md(v.from) + ' → ' + O.md(c.s.date) + '</small>');
  }

  // ── 지금 할 일 ─────────────────────────────────────────────────────────
  function now(c, K, big, inbox) {
    var d = c.d, f = c.s.fixtures[0], g = lastGame(c), R = [], top = safe(function () { return (d.paper && !/^\s*$/.test(d.paper.headline || '')) ? d.paper.headline : ''; }, '');
    if (g) R.push(K.B('story', '<b>' + esc(g.opp) + '전 이야기</b><small>' + g.gf + '-' + g.ga + ' ' + RES[resOf(g)] + ' · 승부 · 평점 · 순위</small>', 'op-rd'));
    if (f) R.push(K.B('nav', '<b>' + esc(f.opp) + '전 상대 분석</b><small>' + O.md(f.date) + ' ' + (f.home ? '홈' : '원정') + '</small>', 'op-rd', K.at('v', 'game')));
    R.push(K.B('nav', '<b>오늘 신문</b><small>' + (top ? esc(top) : '우리 팀 소식 모아 보기') + '</small>', 'op-rd', K.at('v', 'story')), K.B('nav', '<b>득점왕 경쟁</b><small>리그 득점 · 도움 순위</small>', 'op-rd', K.at('v', 'leaders')));
    return track(c, K) + skipHtml(c, K) + '<div class="op-now"><div class="op-col">' + big + inbox + K.card('기다리는 동안 볼 것', '<div class="op-read">' + R.join('') + '</div>') + '</div><div class="op-col op-mid">' + (pitch(c, K) || K.card('예상 선발', '<p class="empty">지금 전술의 11자리를 아직 못 읽었어요. FM 전술 화면을 한 번 열어 주세요.</p>')) + '</div><div class="op-col op-rt">' + (f ? foe(c, K, f) : '') + five(c, K) + (near(d, 3).length ? K.card('리그 순위', rowsHtml(d, 3)) : '') + K.awards + '</div></div>';
  }

  // ── 경기 이야기 ────────────────────────────────────────────────────────
  // 가장 최근 경기 하나. 사흘이 지나면 먼저 권하지 않는다(볼 것 목록에는 남는다).
  function lastGame(c) { var g = c.s.results[0]; return g && g.gf != null && g.ga != null ? g : null; }
  function fresh(c) { var g = lastGame(c); return g && O.daysBetween(g.date, c.s.date) <= 3 ? g : null; }
  var MEMO = null;
  function model(c, K) {
    var g = lastGame(c), d = c.d; if (!g) return null; if (MEMO && MEMO.d === d && MEMO.s === c.s && MEMO.id === g.id && MEMO.date === c.s.date) return MEMO.v;
    var r = K.reports(d)[g.date] || null, mh = g.home; if (r) { mh = r.mineHome != null ? !!r.mineHome : cn(r.home) === cn(d.club); if (+(mh ? r.hs : r.as) !== g.gf || +(mh ? r.as : r.hs) !== g.ga) r = null; }   // 점수가 다른 기록은 이 경기 것이 아니다
    var raw = (d.recent || []).filter(function (x) { return x && day(x.date) === g.date; })[0] || {}, E = r ? (r.ev || []).filter(function (e) { return e && e.t != null && e.k === 'goal'; }).sort(function (a, b) { return a.t - b.t; }) : [], u = 0, t = 0;
    var goals = E.map(function (e) { var us = !!e.home === !!mh, a = u, b = t; if (us) u++; else t++; return { t: e.t, us: us, who: e.who || '', ast: e.ast || '', u: u, th: t, k: us ? a === 0 && b === 0 ? '선제골' : a < b && u === t ? '동점골' : a === b ? '앞서가는 골' : a > b ? '달아나는 골' : '추격골' : a === 0 && b === 0 ? '선제 실점' : b < a && u === t ? '동점 허용' : a === b ? '역전 허용' : b > a ? '추가 실점' : '추격 허용' }; });
    if (u !== g.gf || t !== g.ga) goals = [];
        var v = { g: g, r: r, mh: mh, raw: raw, res: resOf(g), goals: goals, league: raw.league === true, logo: raw.logo, mr: r ? safe(function () { return Y.matchReview(d, g.date, g); }, null) : null, R: r ? safe(function () { return Y.matchVerdict(d, r); }, null) : null, mv: raw.league === true ? move(d, g) : null };
    MEMO = { d: d, s: c.s, id: g.id, date: c.s.date, v: v }; return v;
  }
  // 지난 라운드와 이번 라운드 순위가 지금 순위표와 맞을 때만 '바뀐 순위'를 말한다
  function move(d, g) { var s = d.status || {}, R = ((d.chart || {}).rounds || []).filter(function (r) { return r && r.pos > 0; }), a = R[R.length - 2], b = R[R.length - 1]; return a && b && +b.round === +s.played && +b.pos === +s.position && b.res === resOf(g) ? { from: +a.pos, to: +b.pos } : null; }

  function hero(c, m) {
    var d = c.d, g = m.g, e = key(m), sq = d.squad || [], side = function (n, logo) { return '<div class="op-tm">' + crest(d, n, logo, 'op-x') + '<b>' + esc(cn(n)) + '</b></div>'; }, me = side(d.club), op = side(g.opp, m.logo), H = g.home ? [me, op, g.gf, g.ga] : [op, me, g.ga, g.gf];
    var who = function (n, sub) { var p = sq.filter(function (x) { return x && cn(x.name) === cn(n); })[0]; return '<div>' + Y.faceHtml(p ? p.id : null, n, 'op-p', p ? 'me' : m.logo) + '<p><b>' + esc(last(n)) + '</b><small>' + sub + '</small></p></div>'; };
    var line = e ? keyLine(m, e) : m.R ? m.R.head : { W: '이겼어요', D: '비겼어요', L: '졌어요' }[m.res], G = m.goals.map(function (x) { return '<li class="' + (x === e ? 'on' : '') + '">' + x.t + "' " + esc(last(x.who) || '골') + ' <b>' + (g.home ? x.u + '-' + x.th : x.th + '-' + x.u) + '</b></li>'; }).join('');
    return '<section class="op-hero o' + m.res + '"><div class="op-sc">' + H[0] + '<strong>' + H[2] + '<i>-</i>' + H[3] + '</strong>' + H[1] + '</div><div class="op-key"><p class="of-k">' + esc([O.md(g.date), m.raw.comp, g.home ? '홈' : '원정'].filter(Boolean).join(' · ')) + '</p><h2>' + esc(line) + '</h2>' + (e && e.who ? '<div class="op-who">' + who(e.who, e.t + '분 ' + e.k) + (e.ast ? who(e.ast, '도움') : '') + '</div>' : '') + (m.goals.length > 1 ? '<ul class="op-gl">' + G + '</ul>' : '') + '</div>' + (m.R ? '<div class="op-gr g' + esc(m.R.grade.charAt(0)) + '"><b>' + esc(m.R.grade) + '</b><small>비서 평가</small></div>' : '') + '</section>';
  }
  function standing(c, m, K) {
    var s = c.d.status || {}, v = m.mv, h = v && v.from !== v.to ? '<p class="op-mv"><small>' + v.from + '위</small><i class="' + (v.to < v.from ? 'oW' : 'oL') + '">→</i><b>' + v.to + '위</b></p>' : '', run = 0, R = c.s.results; while (R[run] && resOf(R[run]) === m.res) run++;
    var L = [run >= 2 ? run + '경기 연속 ' + { W: '승리', D: '무승부', L: '패배' }[m.res] : '', +s.unbeatenRun >= 3 && m.res !== 'L' && +s.unbeatenRun !== run ? '리그 ' + s.unbeatenRun + '경기 무패' : '', !m.league && m.raw.comp ? esc(m.raw.comp) + ' 경기라 순위는 그대로예요' : ''].filter(Boolean).join(' · ');
    return near(c.d, 4).length ? K.card(v && v.from !== v.to ? '바뀐 순위' : '지금 순위', h + rowsHtml(c.d, 4) + (L ? '<p class="op-v">' + L + '</p>' : ''), '', s.position ? '<small>' + s.position + '위</small>' : '') : '';
  }
  function rates(c, m, K) {
    if (!m.mr || !m.mr.rows || m.mr.rows.length < 5) return m.R ? K.card('비서 평가', '<ul class="of-ev">' + m.R.good.concat(m.R.fix).slice(0, 4).map(function (x) { return '<li>' + x.t + '</li>'; }).join('') + '</ul>') : '';
    var sq = {}, all = K.open.rates, best = m.mr.rows.filter(function (q) { return +q.x.r > 0; }).sort(function (a, b) { return b.x.r - a.x.r; }), low = best[best.length - 1], av = best.reduce(function (t, q) { return t + +q.x.r; }, 0) / (best.length || 1); (c.d.squad || []).forEach(function (p) { if (p && p.name) sq[cn(p.name)] = p.id; });
    var row = function (q) { var x = q.x, r = +x.r > 0; return '<li>' + Y.faceHtml(sq[cn(x.n)], x.n, 'op-p', 'me') + '<p><b>' + esc(last(x.n)) + '</b> <small>' + esc([(Y.fm642 ? Y.fm642(x.pos) : x.pos) || '', q.on != null ? q.on + '분 투입' : '', x.g ? '골 ' + x.g : '', x.a ? '도움 ' + x.a : ''].filter(Boolean).join(' · ')) + '</small><span>' + esc(q.line || '') + '</span></p><b class="rt ' + (r ? Y.rtClass(+x.r) : '') + '">' + (r ? (+x.r).toFixed(1) : '–') + '</b></li>'; };
    var L = all ? safe(function () { return Y.rateOrder(m.mr); }, m.mr.rows) : best.slice(0, 3).concat(low && best.length > 4 && +low.x.r < 6.7 ? [low] : best.slice(3, 4));
    return K.card(all ? '전원 평점' : '눈에 띈 선수', '<ul class="op-rl">' + L.map(row).join('') + '</ul><div class="of-bt">' + K.B('opRates', all ? '접기' : '전원 평점 보기') + '</div>', '', '<small>팀 평균 ' + av.toFixed(2) + '</small>');
  }
  function ahead(c, m, K) {
    var f = c.s.fixtures[0], need = c.s.inbox.filter(function (x) { return x.required; }).length, T = ((m.R || {}).todo || []).filter(function (t) { return /로테이션|부상|정지|경고/.test(t); }).slice(0, 2);
    return (f ? foe(c, K, f, '<ul class="of-ev">' + T.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '<li>' + (need ? '답할 일이 ' + need + '개 있어요' : '지금 답할 일은 없어요') + '</li></ul>') : '');
  }
  // 승부를 가른 골: 이겼으면 우리가 앞선 채로 끝난 골, 졌으면 상대의 그 골, 비겼으면 마지막 동점
  function key(m) { var G = m.goals, n = m.res === 'W' ? m.g.ga + 1 : m.res === 'L' ? m.g.gf + 1 : 0, i = m.res === 'D' ? G.length - 1 : G.findIndex(function (e) { return m.res === 'W' ? e.us && e.u === n : !e.us && e.th === n; }); return i < 0 ? null : G[i]; }
  function keyLine(m, e) {
    var g = m.g, one = g.gf + g.ga === 1, t = e.t + '분';
    if (m.res === 'W') return one ? t + '에 넣은 한 골을 끝까지 지켰어요' : e.t >= 80 ? t + ', 늦은 골이 승부를 갈랐어요' : e.u === 1 ? t + '에 먼저 앞섰고 끝까지 놓치지 않았어요' : t + '에 다시 앞서며 승부를 갈랐어요';
    if (m.res === 'L') return one ? t + '에 내준 한 골을 끝내 못 따라갔어요' : e.t >= 80 ? t + ', 막판 실점이 승부를 갈랐어요' : t + '에 내준 골이 끝까지 남았어요';
    return e.us ? t + ' 동점골로 승점을 지켰어요' : t + '에 동점을 내주고 비겼어요';
  }
  // 한 장: 결과와 승부, 눈에 띈 선수, 순위, 다음 상대. 자료가 없는 칸은 만들지 않는다
  function story(c, K) {
    var m = model(c, K); if (!m) return null; var r = rates(c, m, K);
    return hero(c, m) + '<div class="op-now op-end' + (r ? '' : ' two') + '">' + (r ? '<div class="op-col">' + r + '</div>' : '') + '<div class="op-col">' + standing(c, m, K) + five(c, K) + K.card('더 보고 싶으면', '<div class="op-read">' + K.B('opPaper', '경기 후 신문') + K.B('opLast', '매치센터 기록') + '</div>') + '</div><div class="op-col">' + ahead(c, m, K) + '</div></div>';
  }
  function paper(d, g) { var raw = (d.recent || []).filter(function (x) { return x && day(x.date) === g.date; })[0]; if (raw) Y.openPaper(d, raw); }

  var css = document.createElement('style'); css.id = 'opCss'; css.textContent = [
    '.op-col{display:grid;gap:14px;min-width:0;align-content:start}.op-now{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr) minmax(260px,.72fr);gap:14px;align-items:start}@container (max-width:1180px){.op-now{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.op-rt{grid-column:1/-1;align-items:start;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}}@container (max-width:760px){.op-now{grid-template-columns:minmax(0,1fr)}}',
    '.of .op-track{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:8px}@container (max-width:900px){.of .op-track{grid-template-columns:repeat(4,minmax(0,1fr))}}.op-track li{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 6px;min-height:64px;padding:8px 12px;border:1px solid var(--line);border-bottom:3px solid var(--line);border-radius:8px;background:var(--panel);min-width:0}.op-track li>b{font-size:16px}.op-track span{flex-basis:100%;font-size:13px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.op-track .ok{border-bottom-color:var(--ok,#3fbf7f)}.op-track .on{border-color:var(--acc);background:rgba(var(--acc-rgb),.12)}.op-track .on span{color:var(--ink);font-weight:700}.op-track .eve{border-bottom:3px dashed var(--acc)}.op-track .mt{border-color:#4a78c8;background:rgba(74,120,200,.16)}.op-track .mt span{color:var(--ink);font-weight:700}.op-track .mt.on{border-color:var(--acc)}',
    '.op-c{width:18px;height:18px;object-fit:contain;vertical-align:-4px;margin-right:6px;display:inline-block}.op-l{width:46px;height:46px;object-fit:contain;flex:none}.of .oW{color:var(--ok-t,#5fd39a)}.of .oL{color:var(--bad-t,#f08a7c)}html[data-theme="light"] .of .oW{color:#1b7a4a}html[data-theme="light"] .of .oL{color:#b03a2a}.op-f{display:inline-flex;gap:4px;vertical-align:middle}.of .op-f i{font-style:normal;font-size:12px;font-weight:800;line-height:22px;width:24px;text-align:center;border-radius:4px;color:#fff;background:#5b626c}.of .op-f .oW{background:#23794d;color:#fff}.of .op-f .oL{background:#a8402f;color:#fff}',
    '.op-pitch{position:relative;height:clamp(430px,58vh,600px);border-radius:8px;overflow:hidden;background:repeating-linear-gradient(180deg,#1f5237 0 12.5%,#1b4a31 12.5% 25%)}.op-pitch>i{position:absolute;border:1px solid rgba(255,255,255,.28)}.op-pitch .hf{left:0;right:0;top:50%;border-width:1px 0 0}.op-pitch .ci{width:110px;height:110px;border-radius:50%;left:50%;top:50%;transform:translate(-50%,-50%)}.op-pitch .bx{left:28%;right:28%;bottom:-1px;height:14%}.op-m{position:absolute;transform:translate(-50%,-18%);display:grid;justify-items:center;gap:3px;width:112px;text-align:center}.op-m>span:last-child{color:#fff;font-size:13px;font-weight:700;line-height:1.3;text-shadow:0 1px 3px #000}.op-m em{font-style:normal;color:#8fe5b6}.op-m em.lo{color:#ffc95c}.op-p{width:46px;height:46px;border-radius:50%;object-fit:cover;background:#2a2f36;flex:none}.op-m .op-p{box-shadow:0 0 0 2px rgba(255,255,255,.55)}.op-m.pl .op-p{box-shadow:0 0 0 3px var(--acc)}.op-m.bad .op-p{box-shadow:0 0 0 3px #e5604f}.op-xi{container-type:inline-size}@container (max-width:460px){.op-m{width:72px;transform:translate(-50%,-32%)}.op-m .op-p{width:38px;height:38px}.op-m>span:last-child{font-size:12px}.op-m em{display:block}}',
    '.op-foe{display:flex;align-items:center;gap:14px}.op-foe>div{display:grid;gap:3px;justify-items:start}.op-foe b{font-size:16px}.op-dl{margin:12px 0 0}.op-dl div{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-top:1px solid var(--line)}.op-dl dt{color:var(--muted)}.op-dl dd{margin:0;text-align:right}.op-g5,.op-rl{list-style:none;margin:0;padding:0}.op-g5{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.op-g5 li{display:grid;align-content:start;gap:2px;justify-items:center;text-align:center;padding:8px 2px;border-radius:6px;background:var(--soft);min-width:0}.op-g5 b{font-size:17px}.op-g5 small{font-size:12px;line-height:1.3;color:var(--muted);word-break:keep-all;overflow-wrap:anywhere}',
    '.op-t{width:100%;border-collapse:collapse;font-size:14px}.op-t td{padding:7px 6px;border-top:1px solid var(--line);white-space:nowrap;text-align:right}.op-t tr:first-child td{border-top:0}.op-t td:first-child{width:28px;text-align:left}.op-t td:nth-child(2){text-align:left;max-width:0;width:99%;overflow:hidden;text-overflow:ellipsis}.op-t td:nth-child(3){color:var(--muted);font-size:12px}.op-t .me td{background:rgba(var(--acc-rgb),.13);font-weight:800}.op-rt .op-t td:nth-child(3){display:none}',
    '.op-read{display:grid;grid-template-columns:1fr 1fr;gap:8px}.of .op-rd{display:grid;gap:1px;text-align:left;padding:10px 12px;min-width:0;font-weight:500}.op-rd small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.op-hero{--k:91,98,108}.op-hero.oW{--k:35,121,77}.op-hero.oL{--k:168,64,47}.of .op-hero{color:var(--ink);border:1px solid var(--line);border-radius:8px;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:14px 40px;padding:20px 28px;background:linear-gradient(110deg,rgba(var(--k),.5),rgba(var(--k),.04) 68%),var(--panel)}.op-sc{display:flex;align-items:center;gap:22px}.op-sc strong{font-size:68px;line-height:1;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap}.op-sc strong i{font-style:normal;opacity:.45;margin:0 .12em}.op-tm{display:grid;justify-items:center;gap:6px;text-align:center;width:108px}.op-tm>b{font-size:14px;line-height:1.3}.op-x{width:68px;height:68px;object-fit:contain}.of .op-key h2{font-size:26px;line-height:1.3;margin:2px 0 0}.op-who{display:flex;flex-wrap:wrap;gap:8px 26px;margin-top:10px}.op-who>div{display:flex;align-items:center;gap:10px}.op-who p{margin:0;display:grid}.op-who small{color:var(--muted)}.op-gl{list-style:none;display:flex;flex-wrap:wrap;gap:4px 16px;margin:10px 0 0;padding:0;font-size:13px;color:var(--muted)}.op-gl .on{color:var(--ink);font-weight:700}',
    '.op-gr{width:88px;height:88px;border-radius:10px;display:grid;place-content:center;text-align:center;color:#fff;background:#5b626c}.op-gr b{font-size:32px;line-height:1.1;font-weight:900}.op-gr small{font-size:12px;font-weight:700;color:#fff}.op-gr.gS,.op-gr.gA,.op-gr.gB{background:#23794d}.op-gr.gD,.op-gr.gF{background:#a8402f}.op-end{grid-template-columns:repeat(3,minmax(0,1fr))}.op-end.two{grid-template-columns:1fr 1fr}@container (max-width:1000px){.op-end,.op-end.two{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.of .op-hero{gap:14px 22px}.op-end>:last-child:nth-child(3){grid-column:1/-1}}@container (max-width:760px){.op-end,.op-end.two,.of .op-hero{grid-template-columns:minmax(0,1fr)}.op-sc{justify-content:center}.op-gr{width:auto;height:auto;padding:8px;grid-auto-flow:column;align-items:center;gap:10px}}',
    '.op-sk{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:8px}.op-sk li{display:flex;align-items:center;gap:12px;padding:8px 14px 8px 10px;border-radius:8px;background:var(--soft);min-width:0}.op-sk .op-l{width:38px;height:38px;margin:0 4px}.op-sk p{margin:0;min-width:0;display:grid}.op-sk small{color:var(--muted)}.op-sk em{font-style:normal;margin-left:auto;white-space:nowrap}.op-sk em b{font-size:19px}',
    '.op-v{margin:10px 0 0!important}.op-mv{display:flex;align-items:baseline;gap:12px;margin:0 0 6px!important}.op-mv small{font-size:20px}.op-mv i{font-style:normal;font-weight:800}.op-mv b{font-size:34px;line-height:1.2}.op-rl li{display:flex;align-items:center;gap:12px;padding:9px 0;border-top:1px solid var(--line);min-width:0}.op-rl li:first-child{border-top:0}.op-rl .rt{flex:none;width:42px;text-align:center;margin-left:auto}.op-rl p{margin:0;min-width:0}.op-rl p span{display:block;font-size:13px;color:var(--muted)}'
  ].join('\n'); document.head.appendChild(css);
  Y.mods.officeplay = { now: now, story: story, fresh: fresh, paper: paper, seen: seen };
})();
