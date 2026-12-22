/* 시즌 프리뷰 · 개막 특집 (prs-show-v1, jacob 12-22 "여기도 메이저 업데이트 필요" → A 개막 특집 방송).
 * Draws 분석실 › 시즌 전망 before the first league game. Every number comes from mod-prs.js (FM's preview read + one prior calc);
 * this file only draws, so the pre-season home never loads it. Missing data → that box is left out, nothing is made up.
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.prsshow || !Y.mods.prs) return;
  var K = Y.mods.prs._, esc = Y.esc, cn = K.cn, ln = K.ln, same = K.same, pc = K.pc, md = K.md, jo = K.jo;
  var played = '';   // the opening motion runs once per season view, not on every data tick

  function logo(d, t, px, cls) {   // FM's crest; a club FM has no crest for keeps its first letters
    var s = 'width:' + px + 'px;height:' + px + 'px', im = '';
    try { im = Y.teamLogo ? Y.teamLogo(d, t, 'ps-im') : ''; } catch (e) { }
    return '<span class="ps-cr ' + (cls || '') + (im ? '' : ' nc') + '" style="' + s + ';font-size:' + Math.max(11, Math.round(px * .3)) + 'px" title="' + esc(cn(t)) + '">' + (im || '<i>' + esc(cn(t).slice(0, 2)) + '</i>') + '</span>';
  }
  function photo(id) { return id == null ? '' : '<img class="ps-ph" loading="lazy" src="/img/face/' + encodeURIComponent(id) + '" alt="" onerror="this.remove()">'; }
  function card(title, sub, body, cls, right) {
    return '<section class="ps-cd ' + (cls || '') + '"><header><h4>' + title + '</h4>' + (sub ? '<small>' + sub + '</small>' : '') + (right ? '<em>' + right + '</em>' : '') + '</header><div class="ps-b">' + body + '</div></section>';
  }
  function short(t) {
    return cn(t).replace('맨체스터 유나이티드', '맨유').replace('맨체스터 시티', '맨시티').replace(/^(크리스탈|애스턴|노팅엄) (팰리스|빌라|포레스트)$/, function (m, a, b) { return a === '노팅엄' ? a : b; }).replace(/ (유나이티드|시티|타운|오리엔트|FC)$/, '');
  }
  function lum(hex) { var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return .2; var n = parseInt(m[1], 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; }

  // last season's own scorers: the season-end copy the app keeps (rvsnaps); no copy → no card
  function lastSquad(d) {
    var y = K.yearOf(d); try {
      var a = (Y.loadJson(Y.careerKey(d, 'rvsnaps'), []) || []).filter(function (s) { return s && s.d && same(s.club, d.club) && K.yearOf({ season: s.season }) === y - 1; })[0];
      return a && a.d.squad || [];
    } catch (e) { return []; }
  }
  function best(L, k) { return L.filter(function (p) { return p && p.name && +p[k] > 0; }).sort(function (a, b) { return b[k] - a[k] || (a.apps || 0) - (b.apps || 0); })[0] || null; }
  function here(d, p) { return p && (d.squad || []).filter(function (q) { return q && (p.id != null && q.id != null ? p.id === q.id : same(q.name, p.name)); })[0] || null; }

  // ── hero ──
  function headline(d, X) {
    var lp = X.lastMe && X.lastMe.pos, mp = X.mp, os = X.C.moves && X.C.moves.our || {}, div = esc(d.division || '이 리그');
    if (os.back) return os.back + '년 만의 ' + div + (mp ? ',<br>언론은 <u>' + mp + '위</u>로 봤어요' : '');
    if (os.first) return '기록상 첫 ' + div + (mp ? ',<br>언론은 <u>' + mp + '위</u>로 봤어요' : '');
    if (lp && mp) return Math.abs(lp - mp) >= 3 ? '작년 ' + lp + '위인데<br>언론은 <u>' + mp + '위</u>로 봤어요' : '작년 ' + lp + '위,<br>언론도 <u>' + mp + '위</u>로 봤어요';
    return mp ? '언론은 우리를<br><u>' + mp + '위</u>로 봤어요' : esc(X.C.head);
  }
  function ring(v, txt) { return '<span class="ps-ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43"/><circle class="v" cx="50" cy="50" r="43" stroke-dasharray="' + (270.2 * Math.max(0, Math.min(1, v))).toFixed(1) + ' 300"/></svg><b>' + txt + '</b></span>'; }
  function hero(d, X) {
    var me = X.me, SM = X.SM, op = X.op, dd = op ? K.days(K.today(d), op.date) : null, down = SM && SM.nDown, low = me && down && (me.pos > SM.rows.length / 2 || me.down > .08);
    var face = X.star, lp = X.lastMe && X.lastMe.pos, df = lp && X.mp ? lp - X.mp : 0, goal = d.leagueObjective;
    var h = '<div class="ps-hero"><div class="ps-big">' + logo(d, d.club, 250) + '</div>' + (face ? '<div class="ps-man">' + photo(face.id) + '</div>' : '')
      + '<div class="ps-hl"><span class="ps-tag">' + esc(d.season || '') + ' ' + esc(d.division || '') + ' · 시즌 프리뷰</span><h2>' + headline(d, X) + '</h2><p>'
      + (goal ? '이사회 목표는 <b>' + esc(goal) + '</b>. ' : '') + (low && SM.cut ? '승점 ' + (SM.cut + 1) + '점이면 안전할 것으로 계산돼요.' : '') + '</p>'
      + '<div class="ps-bt"><button type="button" class="g" data-ps-mine="1">내 예상 적기</button><button type="button" data-prs-png="1" title="1280×720 그림으로 저장 (커뮤니티 글용)">한 장 저장</button></div></div>';
    h += '<div class="ps-nums">' + (X.mp ? '<div><small>언론 예상</small><b>' + X.mp + '<s>위</s></b>' + (df ? '<i class="' + (df > 0 ? 'up' : 'dn') + '">' + (df > 0 ? '▲ 작년보다 ' + df : '▼ 작년보다 ' + -df) + '계단</i>' : '') + '</div>' : '')
      + (me && me.rng ? '<div><small>야고비 계산</small><b>' + (me.rng[0] === me.rng[1] ? me.rng[0] : me.rng[0] + '~' + me.rng[1]) + '<s>위</s></b><i>언론 예상으로 3,000번</i></div>' : '')
      + (me ? '<div class="r">' + (low ? ring(1 - me.down, pc(1 - me.down)) + '<span><small>잔류 확률</small>' + (SM.cut ? '<i>잔류선 약 ' + SM.cut + '점</i>' : '') + '</span>' : me.champ >= .05 ? ring(me.champ, pc(me.champ)) + '<span><small>우승 확률</small></span>' : ring(me.top4, pc(me.top4)) + '<span><small>4위 안 확률</small></span>') + '</div>' : '') + '</div>';
    if (op) { var om = K.mediaPos(d, X.J, op.opp); h += '<div class="ps-op"><small>개막전</small><strong>' + (dd > 0 ? 'D-' + dd : '오늘') + '</strong><div>' + logo(d, d.club, 58) + '<em>VS</em>' + logo(d, op.opp, 58) + '</div><b>' + esc(cn(op.opp)) + ' ' + (op.home ? '홈' : '원정') + '</b><i>' + md(op.date) + (om ? ' · 상대 언론 예상 ' + om + '위' : '') + '</i></div>'; }
    return h + rail(d, X) + '</div>';
  }
  function rail(d, X) {   // every club on its predicted place, our range framed
    var M = X.M, n = X.n; if (M.length < n * .9) return '';
    var z = {}; (X.J.last || []).forEach(function (r) { z[r.pos] = r.zone; });
    var R = X.me && X.me.rng, lp = X.lastMe && X.lastMe.pos;
    return '<div class="ps-rail" style="--n:' + n + '">' + M.map(function (m) {
      var me = same(m.team, d.club), zc = m.pos === 1 ? 'z1' : /down/.test(z[m.pos] || '') ? 'zd' : /europe|promo|champ/.test(z[m.pos] || '') ? 'z2' : '';
      return '<div class="' + zc + (me ? ' me' : '') + (R && m.pos >= R[0] && m.pos <= R[1] ? ' rg' + (m.pos === R[0] ? ' r0' : '') : '') + '">' + (m.pos === lp ? '<q>작년 우리</q>' : '') + logo(d, m.team, me ? 58 : 42) + '<b>' + m.pos + '</b><s>' + esc(short(m.team)) + '</s></div>';
    }).join('') + '</div>' + (R ? '<p class="ps-key"><i></i>야고비가 계산한 우리 순위 ' + R[0] + '~' + R[1] + '위</p>' : '');
  }

  // ── the road: every league game, taller = stronger opponent ──
  function road(d, X) {
    var F = (d.fixtures || []).filter(function (f) { return f && f.l && f.o && f.d; }).map(function (f) { return { d: f.d, o: f.o, h: !!f.h, p: K.mediaPos(d, X.J, f.o), db: Y.derbyName(d.club || '', f.o) }; });
    var full = 2 * (X.n - 1);
    if (F.length < 10 || F.filter(function (f) { return f.p; }).length < F.length * .8) return '';
    F.sort(function (a, b) { return String(a.d).localeCompare(String(b.d)); });
    var n = X.n, w = 5, load = function (i) { var t = 0; for (var k = i; k < i + w; k++) t += (F[k].p || n / 2) + (F[k].h ? 1.5 : -1.5); return t; }, hard = 0, easy = -1, i;
    for (i = 1; i + w <= F.length; i++) if (load(i) < load(hard)) hard = i;
    for (i = 0; i + w <= F.length; i++) if (Math.abs(i - hard) >= w && (easy < 0 || load(i) > load(easy))) easy = i;
    var mo = '', brk = function (a, c, t) { return a < 0 ? '' : '<div class="ps-brk ' + c + '" style="grid-column:' + (a + 1) + '/span ' + w + '"><b>' + t + '</b></div>'; };
    var h = '<div class="ps-road" style="--g:' + F.length + '">' + brk(hard, 'h', '가장 힘든 5경기') + brk(easy, 'e', '승점 벌 5경기') + F.map(function (f, i) {
      var c = !f.p ? 'm' : f.p <= Math.ceil(n * .3) ? 'h' : f.p > n * .7 ? 'e' : 'm', m = String(f.d).slice(5, 7), mm = m !== mo ? (mo = m, '<u>' + +m + '월</u>') : '', bx = String(f.d).slice(5, 10) === '12-26';
      return '<div class="ps-g ' + c + (f.h ? ' hm' : '') + (f.db ? ' db' : '') + '" style="grid-column:' + (i + 1) + ';--i:' + i + '" title="' + esc(md(f.d) + ' ' + cn(f.o) + (f.h ? ' 홈' : ' 원정') + (f.p ? ' · 언론 예상 ' + f.p + '위' : '') + (f.db ? ' · ' + f.db.ko : '')) + '">' + mm + '<span><i style="height:' + Math.round(22 + 78 * (n + 1 - (f.p || n / 2)) / n) + '%"><b>' + (f.p || '') + '</b></i></span>' + logo(d, f.o, 28) + '<s>' + (f.h ? '홈' : '원정') + '</s><em>' + (f.db ? '더비' : bx ? '박싱데이' : '') + '</em></div>';
    }).join('') + '</div>';
    return card((F.length >= full ? full : F.length) + '경기 길', '막대가 높을수록 센 상대 · 숫자는 상대의 언론 예상 순위', h, 'ps-rd', '<k class="h"></k>센 상대 <k class="m"></k>중간 <k class="e"></k>해볼 만한 상대');
  }

  // ── title, drop, last season ──
  function podium(d, X) {
    var R = X.C.odds.R.slice(0, 4), mx = Math.max(.01, R[0].champ);
    return '<div class="ps-pod">' + R.map(function (r, i) { return '<div class="' + (r.mine ? 'me' : '') + '">' + logo(d, r.team, i ? 60 : 80) + '<b>' + pc(r.champ).replace('%', '<s>%</s>') + '</b><i style="height:' + Math.round(30 + 96 * r.champ / mx) + 'px"><u>' + esc(short(r.team)) + '</u></i></div>'; }).join('') + '</div>';
  }
  function sea(d, X) {
    var D = X.C.odds.D.slice(0, 4), us = X.me; if (us && us.down > .03 && !D.some(function (r) { return r.mine; })) D[3] = us;
    return '<div class="ps-sea"><p><span>잔류선</span></p>' + D.map(function (r) { return '<div class="' + (r.mine ? 'me' : '') + '"><span style="top:' + Math.round(4 + 48 * r.down) + '%">' + logo(d, r.team, r.mine ? 62 : 54) + '<b>' + pc(r.down).replace('%', '<s>%</s>') + '</b></span><i>' + esc(short(r.team)) + '</i></div>'; }).join('') + '</div>';
  }
  function lastYear(d, X) {
    var L = X.J.last || [], c = L[0], s = L[1], cs = X.C.champ.cs, gap = c.pts - s.pts, nd = X.nDown, chips = [];
    if (cs.run >= 2) chips.push(cs.run + '년 연속 우승'); else if (cs.gap) chips.push(cs.gap + '년 만의 우승'); else if (cs.first) chips.push('기록상 첫 우승');
    if (cs.n >= 2) chips.push('기록상 ' + cs.n + '번째'); chips.push(c.gf + '골 · ' + c.ga + '실점');
    var h = '<div class="ps-ch"><span class="ps-cup"></span>' + logo(d, c.team, 84) + '<div><small>작년 우승</small><b>' + esc(cn(c.team)) + '</b><p>' + (gap > 0 ? esc(jo(cn(s.team), '을', '를')) + ' <u>' + gap + '점 차</u>로 따돌렸어요 (' + c.pts + '점)' : esc(jo(cn(s.team), '과', '와')) + ' ' + c.pts + '점 동점, <u>득실차</u>로 우승') + '</p><span>' + chips.map(function (x) { return '<i>' + esc(x) + '</i>'; }).join('') + '</span></div></div>';
    if (L.length < 6) return h;
    var lo = L[0].pts, hi = lo; L.forEach(function (r) { lo = Math.min(lo, r.pts); hi = Math.max(hi, r.pts); }); if (hi <= lo) return h;
    var x = function (p) { return (p - lo) / (hi - lo) * 100; }, put = [], cut = nd && L.length > nd ? L[L.length - nd - 1] : null;
    h += '<div class="ps-lad">' + (cut ? '<div class="ps-cut" style="left:' + x(cut.pts - .5).toFixed(1) + '%"><b>작년 ' + cut.pos + '위 ' + cut.pts + '점까지 살아남음</b></div>' : '')
      + L.slice().sort(function (a, b) { return same(b.team, d.club) - same(a.team, d.club) || a.pts - b.pts; }).map(function (r) {
        var me = same(r.team, d.club), p = x(r.pts), k = 0, need = me ? 8 : 6; while (put.some(function (q) { return q.k === k && Math.abs(q.p - p) < Math.max(q.w, need); })) k++; put.push({ k: k, p: p, w: need });
        return '<span class="ps-dot' + (me ? ' me' : '') + '" style="left:' + p.toFixed(1) + '%;bottom:' + (26 + k * 31) + 'px" title="' + esc(r.pos + '위 ' + cn(r.team) + ' ' + r.pts + '점') + '">' + logo(d, r.team, me ? 38 : 28) + '</span>' + (me ? '<b class="ps-us" style="left:' + Math.max(10, Math.min(90, p)).toFixed(1) + '%">우리 ' + r.pts + '점 · ' + r.pos + '위</b>' : '');
      }).join('') + '<em style="left:0">' + lo + '점</em><em style="left:100%">' + hi + '점</em></div>';
    return h;
  }

  // ── people ──
  function people(d, X) {
    var W = X.W, L = [], add = function (k, p, sub, v, u, team) { if (p && p.name && L.length < 6 && !L.some(function (q) { return same(q.n, p.name); })) L.push({ k: k, n: p.name, id: p.id, sub: sub, v: v, u: u || '', team: team }); };
    W.lead.slice(0, 2).forEach(function (x) { add('작년 ' + x.k, x.p, x.note || cn(x.p.team || ''), x.p.text || String(x.p.value), x.u, x.p.team); });
    if (W.sign[0]) add('리그 최고 영입', { name: W.sign[0].name }, cn(W.sign[0].team), W.sign[0].fee, '', W.sign[0].team);
    if (W.ours[0]) { var o = W.ours[0]; add('우리 새 얼굴', { name: o.player, id: o.id }, o.club ? cn(o.club) + '에서' : '', o.loan ? '임대' : o.free ? '자유' : K.money(o.fee, o.amount), '', d.club); }
    if (X.top) add('작년 우리 득점 1위', X.top, '올해도 함께해요', X.top.goals, '골', d.club);
    if (X.ast) add('작년 우리 도움 1위', X.ast, '올해도 함께해요', X.ast.assists, '도움', d.club);
    if (W.youth[0]) add('우리 유망주', W.youth[0], (W.youth[0].age ? W.youth[0].age + '세 · ' : '') + (Y.fm642 ? Y.fm642(W.youth[0].pos) || '' : ''), W.youth[0].grade || '', W.youth[0].grade ? '급' : '', d.club);
    if (W.ours[1]) add('우리 새 얼굴', { name: W.ours[1].player, id: W.ours[1].id }, W.ours[1].club ? cn(W.ours[1].club) + '에서' : '', W.ours[1].loan ? '임대' : W.ours[1].free ? '자유' : K.money(W.ours[1].fee, W.ours[1].amount), '', d.club);
    if (W.sign[1]) add('리그 큰 영입', { name: W.sign[1].name }, cn(W.sign[1].team), W.sign[1].fee, '', W.sign[1].team);
    if (W.youth[1]) add('우리 유망주', W.youth[1], (W.youth[1].age ? W.youth[1].age + '세 · ' : '') + (Y.fm642 ? Y.fm642(W.youth[1].pos) || '' : ''), W.youth[1].grade || '', W.youth[1].grade ? '급' : '', d.club);
    return L.length ? '<div class="ps-men">' + L.map(function (p) { return '<div class="' + (same(p.team, d.club) ? 'us' : '') + '"><div class="ps-np">' + (p.team ? logo(d, p.team, 112) : '') + '</div>' + photo(p.id) + (p.v !== '' && p.v != null ? '<strong>' + esc(String(p.v)) + '<s>' + esc(p.u) + '</s></strong>' : '') + '<div class="ps-pt"><small>' + esc(p.k) + '</small><b title="' + esc(cn(p.n)) + '">' + esc(cn(p.n)) + '</b><i>' + esc(p.sub || '') + '</i></div></div>'; }).join('') + '</div>' : '';
  }
  function spend(d, X) {
    var S = X.W.spend; if (S.length < 3) return ''; var mx = S[0].spentRaw || 1;
    return '<div class="ps-sp">' + S.map(function (t, i) { var me = t.mine || same(t.team, d.club); return '<div class="' + (me ? 'me' : '') + '"><i>' + (me ? X.W.spendRank : i + 1) + '</i>' + logo(d, t.team, 30) + '<b>' + esc(short(t.team)) + '</b><span><u style="width:' + (100 * t.spentRaw / mx).toFixed(1) + '%"></u></span><em>' + esc(K.money(t.spent, t.spentRaw)) + '</em></div>'; }).join('') + '</div>';
  }

  // ── derbies, promoted and relegated ──
  function derby(d, X) {
    var DB = X.C.derby && X.C.derby.db || K.derbies(d, X.J), our = DB.ours.born.concat(DB.ours.keep), h = '';
    our.slice(0, 2).forEach(function (x) {
      var g = (d.fixtures || []).filter(function (f) { return f && f.l && same(f.o, x.t); }).map(function (f) { return md(f.d) + (f.h ? ' 홈' : ' 원정'); }).join(' · ');
      h += '<div class="ps-ours">' + logo(d, d.club, 50) + '<div><small>우리 더비' + (DB.ours.born.indexOf(x) >= 0 && X.lastMe ? ' · 다시 열려요' : '') + '</small><b>' + esc(x.name) + '</b><i>' + esc(cn(x.t)) + (g ? ' · ' + g : '') + '</i></div>' + logo(d, x.t, 50) + '</div>';
    });
    var born = []; DB.born.forEach(function (p) { var g = born.filter(function (x) { return x.name === p.name; })[0]; if (!g) born.push(g = { name: p.name, t: [] }); [p.a, p.b].forEach(function (t) { if (g.t.indexOf(t) < 0) g.t.push(t); }); });
    if (born.length) h += '<h5>올해 새로 생긴 더비</h5><div class="ps-dv">' + born.slice(0, 4).map(function (p) { return '<div' + (p.t.length > 2 ? ' class="m"' : '') + '><small>' + esc(p.name) + '</small><p>' + p.t.slice(0, 5).map(function (t) { return '<span>' + logo(d, t, 48) + '<i>' + esc(short(t)) + '</i></span>'; }).join(p.t.length > 2 ? '' : '<b>VS</b>') + '</p></div>'; }).join('') + '</div>';
    var gone = DB.gone.map(function (p) { return p.name; }).concat(DB.ours.gone.map(function (x) { return x.name; })).filter(function (n, i, a) { return a.indexOf(n) === i; });
    if (gone.length) h += '<p class="ps-gone"><b>올해는 못 봐요</b>' + esc(gone.slice(0, 4).join(' · ')) + '</p>';
    return h;
  }
  function updown(d, X) {
    var mv = X.C.moves && X.C.moves.mv; if (!mv || !mv.inn.length && !mv.out.length) return '';
    return '<div class="ps-up">' + mv.inn.map(function (t) {
      var r = X.SM && X.SM.rows.filter(function (q) { return same(q.team, t); })[0], m = K.mediaPos(d, X.J, t), s = r && X.nDown ? 1 - r.down : null;
      return '<div class="' + (same(t, d.club) ? 'me' : '') + '"><em>▲ 승격</em>' + logo(d, t, 72) + '<b>' + esc(cn(t)) + '</b><small>' + (m ? '언론 예상 ' + m + '위' : '') + '</small>' + (s != null ? '<span><u class="' + (s < .5 ? 'r' : '') + '" style="width:' + Math.round(s * 100) + '%"></u></span><i>잔류 ' + pc(s) + '</i>' : '') + '</div>';
    }).join('') + '</div>' + (mv.out.length ? '<div class="ps-dn"><em>▼ 강등</em>' + mv.out.map(function (r) { return '<span>' + logo(d, r.team, 28) + '<b>' + esc(short(r.team)) + '</b><i>' + r.pos + '위 ' + r.pts + '점</i></span>'; }).join('') + '</div>' : '');
  }
  function questions(d, X) {
    var S = K.store(d) || { sc: K.makeScen(d, X.J, X.SM) }, op = X.op;
    return '<div class="ps-qs prs-sc">' + S.sc.map(function (s) { var t = s.team || (s.id === 'open' && op ? op.opp : s.teams && s.teams[0]) || d.club; return '<div>' + logo(d, t, 40) + '<span><small>' + esc(s.tag) + '</small><b>' + esc(s.t) + '</b>' + (s.sub ? '<i>' + esc(s.sub) + '</i>' : '') + '</span></div>'; }).join('') + '</div>';
  }

  function page(d) {
    css();
    var J = K.pv(d); if (!J) return '';
    var SM = K.sim(d, J), C = K.chapters(d, J, SM), sq = lastSquad(d), g = best(sq, 'goals'), a = best(sq, 'assists'), W = K.watch(d, J);
    var X = { J: J, SM: SM, C: C, W: W, me: SM && SM.mine, mp: K.mediaPos(d, J, d.club), op: K.opener(d), n: (d.table || []).length || 20, nDown: K.zoneCount(d, 'down'),
      M: K.media(d, J).slice().sort(function (p, q) { return p.pos - q.pos; }), lastMe: (J.last || []).filter(function (r) { return same(r.team, d.club); })[0] || null, top: here(d, g) && g, ast: here(d, a) && a };
    X.star = X.top || X.ast || (W.ours[0] && W.ours[0].id != null ? { id: W.ours[0].id } : null);
    var k = Y.careerKey(d, 'ps') + d.season, first = played !== k; if (first) { played = k; setTimeout(function () { var e = document.querySelector('.ps.go'); if (e) e.classList.remove('go'); }, 2600); }
    var col = d.color && /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : '#8d1a2c', l = lum(col), mix = l > .55 ? 34 : l > .35 ? 52 : 82;
    var row = function (cls, L) { L = L.filter(Boolean); return L.length ? '<div class="ps-r ' + cls + ' k' + L.length + '">' + L.join('') + '</div>' : ''; };
    var men = people(d, X), sp = spend(d, X), dv = derby(d, X), ud = updown(d, X);
    var h = '<div class="ps prs-page' + (first ? ' go' : '') + '" style="--pc:color-mix(in srgb,' + col + ' ' + mix + '%,#0d0d10)">' + hero(d, X) + K.aiStory(d, C) + road(d, X);
    h += row('a', [C.odds && card('우승 판도', '시즌을 3,000번 계산', podium(d, X)), C.odds && X.nDown && card('강등 싸움', '아래로 갈수록 강등 확률이 높아요', sea(d, X)), C.champ && card('작년 이야기', '엠블럼 하나가 한 팀의 최종 승점', lastYear(d, X), 'w')]);
    h += row('b', [men && card('지켜볼 선수', '', men, 'c-wt w'), sp && card('이적시장 지출', W.spendRank ? '우리 ' + W.spendRank + '/' + W.spendN + '위' : '', sp)]);
    h += row('c', [dv && card('더비', '', dv), ud && card('올라온 팀 · 내려간 팀', '', ud), card('올해의 질문 ' + (K.store(d) || { sc: { length: 8 } }).sc.length + '개', '시즌 내내 맞음 · 빗나감을 표시해요', questions(d, X), 'c-sc')]);
    h += '<div id="ps-mine">' + Y.modPiece('capsule', 'render', [d, 'preview']) + '</div>';
    return h + '<p class="ps-ft">확률은 FM 언론 예상만으로 계산했어요. 첫 리그 경기부터는 시즌 전망 계산기가 이어받아요.</p></div>';
  }
  // ── 내 예상: the capsule's own fields (its selects stay in the page and keep doing the saving), picked on pictures ──
  function tiles(d, head, sel, v, o) {
    var z = {}; ((PVJ(d) || {}).last || []).forEach(function (r) { z[r.pos] = r.zone; });
    var b = function (k, i, txt, cls, st) { return '<button type="button" data-ps-set="' + k + ':' + i + '" aria-pressed="' + (String(v[k]) === String(i)) + '" class="' + (cls || '') + '"' + (st || '') + '>' + txt + '</button>'; };
    var g = {}; lastSquad(d).forEach(function (p) { g[p.id != null ? p.id : p.name] = +p.goals || 0; });
    var top = o.players.map(function (p, i) { var ps = String(p.pos || ''); return { p: p, i: i, w: (g[p.id != null ? p.id : p.name] || 0) * 10 + (/^(ST|FW|S \()/.test(ps) ? 6 : /AM|W|LW|RW/.test(ps) ? 3 : 0) + (+p.rating || 0) / 10 + (i === v.scorer ? 1e4 : 0) }; }).sort(function (a, c) { return c.w - a.w; }).slice(0, 5).sort(function (a, c) { return a.i === v.scorer ? 0 : a.i - c.i; });
    var t = function (n, name, body, s, cls) { return '<div class="ps-tl ' + cls + '"><h5><i>' + n + '</i>' + name + '</h5>' + body + (s || '') + '</div>'; }, none = '<em>아직 안 골랐어요</em>';
    var hid = function (s) { return '<span class="ps-hid">' + s + '</span>'; };
    return head + '<div class="ps-tls">'
      + t(1, '최종 순위', '<div class="ps-tr">' + o.ranks.map(function (r, i) { return b('rank', i, i + 1, i < 1 ? 'z1' : /down/.test(z[i + 1] || '') ? 'zd' : /europe|promo|champ/.test(z[i + 1] || '') ? 'z2' : ''); }).join('') + '</div>', hid(sel[0]), 'rk')
      + t(2, '리그 득점왕이 될 우리 선수', '<div class="ps-tf">' + top.map(function (x) { return b('scorer', x.i, '<span>' + (x.p.id != null ? photo(x.p.id) : '') + '<u>' + esc(cn(x.p.name).slice(0, 1)) + '</u></span><s>' + esc(ln(x.p.name)) + '</s>'); }).join('') + '</div>', sel[1], 'sc')
      + t(3, '리그 팀 득점', '<div class="ps-tg">' + o.goals.map(function (r, i) { return b('goals', i, '', +v.goals >= i && v.goals !== '' && v.goals != null ? 'fill' : '', ' style="height:' + (24 + i * 9.5) + '%" title="' + esc(r) + '" aria-label="' + esc(r) + '"'); }).join('') + '</div><strong>' + (v.goals != null && v.goals !== '' ? esc(o.goals[v.goals]) : none) + '</strong>', hid(sel[2]), 'gl')
      + t(4, '컵 최고 성적', '<div class="ps-tc">' + o.cups.map(function (r, i) { return b('cup', i, esc(r.replace(' 이전', ' 전')), v.cup != null && v.cup !== '' && +v.cup > i ? 'fill' : ''); }).join('') + '</div>', hid(sel[3]), 'cp')
      + t(5, '자유 한 줄', '<input type="text" data-cpick="note" maxlength="30" aria-label="자유 한 줄" placeholder="결산 때 직접 판정 · 30자" value="' + esc(v.note) + '"><button type="button" data-csave>예상 저장 <s>' + v.n + '/5</s></button><span class="cap-msg" role="status"></span>', '', 'nt') + '</div>';
  }
  function PVJ(d) { return K.pv(d); }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-ps-set]'); if (!t) return;
    var box = t.closest('.cap-box'), q = t.dataset.psSet.split(':'), s = box && box.querySelector('select[data-cpick="' + q[0] + '"]'); if (!s) return;
    s.value = t.getAttribute('aria-pressed') === 'true' ? '' : q[1];
    s.dispatchEvent(new Event('input', { bubbles: true }));
  });
  document.addEventListener('input', function (e) {   // any field changed: repaint the marks around it, never the fields themselves
    var box = e.target.matches && e.target.matches('[data-cpick]') && e.target.closest('.cap-box'); if (!box || !box.querySelector('.ps-tls')) return;
    var n = 0; [].forEach.call(box.querySelectorAll('[data-cpick]'), function (s) {
      if (s.value.trim()) n++; if (s.tagName !== 'SELECT') return;
      [].forEach.call(box.querySelectorAll('[data-ps-set^="' + s.dataset.cpick + ':"]'), function (x) { var i = x.dataset.psSet.split(':')[1]; x.setAttribute('aria-pressed', i === s.value); if (s.dataset.cpick === 'goals' || s.dataset.cpick === 'cup') x.classList.toggle('fill', s.value !== '' && +i <= +s.value); });
      if (s.dataset.cpick === 'goals') box.querySelector('.ps-tl.gl strong').innerHTML = s.value === '' ? '<em>아직 안 골랐어요</em>' : esc(s.selectedOptions[0].textContent);
    });
    box.querySelector('[data-csave] s').textContent = n + '/5';
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('[data-ps-mine]')) return;
    var m = document.getElementById('ps-mine'); if (m) m.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  function css() {
    if (document.getElementById('ps-css')) return;
    var c = document.createElement('style'); c.id = 'ps-css';
    c.textContent = `
.ps.prs-page{padding:0}.ps{--gd:#f2b632;display:grid;gap:14px;font-size:14px;font-variant-numeric:tabular-nums;color:var(--ink);container:ps/inline-size}
.ps *{box-sizing:border-box}.ps :is(s,u,q){text-decoration:none;quotes:none}.ps :is(i,em){font-style:normal}.ps :is(p,h2,h4,h5){margin:0}.ps.ps small,#view-predict .ps small{font-size:12.5px}.ps small{color:var(--muted)}
.ps-cr{position:relative;display:inline-grid;place-items:center;flex:none;border-radius:50%}.ps-cr>i{font-weight:800;color:inherit;opacity:.8}.ps-cr>.ps-im{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 2px 5px #0006)}.ps .ps-cr.nc>i{color:#fff}.ps-cr.nc{background:#3d414c;color:#fff;box-shadow:inset 0 0 0 2px #ffffff55}
.ps-cd{min-width:0;display:flex;flex-direction:column;background:var(--panel,#19191b);border:1px solid var(--line,#303033);border-radius:10px;overflow:hidden}
.ps-cd>header{display:flex;align-items:center;gap:12px;min-height:44px;padding:6px 16px;border-left:5px solid var(--pc);background:linear-gradient(90deg,color-mix(in srgb,var(--pc) 55%,transparent),transparent 55%)}.ps-cd h4{font-size:18px;font-weight:800;color:var(--ink);white-space:nowrap;padding:0;border:0;background:none}.ps-cd>header small{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ps-cd>header em{margin-left:auto;display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--muted);white-space:nowrap}.ps-cd k{width:12px;height:12px;border-radius:3px;margin-left:8px}
.ps-b{flex:1;padding:14px 16px 16px;display:flex;flex-direction:column;justify-content:center;min-width:0}
.ps-r{display:grid;gap:14px}.ps-r.a.k3{grid-template-columns:.9fr .9fr 1.25fr}.ps-r.a.k2{grid-template-columns:1fr 1.25fr}.ps-r.b.k2{grid-template-columns:2.4fr 1fr}.ps-r.c.k3{grid-template-columns:1fr 1fr 1.2fr}.ps-r.c.k2{grid-template-columns:1fr 1fr}
.ps-hero{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;grid-template-areas:"c h n o" "r r r r" "k k k k";gap:16px 28px;align-items:center;padding:24px 22px 12px;border-radius:14px;overflow:hidden;color:#fff;background:repeating-linear-gradient(115deg,#ffffff0a 0 34px,transparent 34px 92px),linear-gradient(100deg,var(--pc),color-mix(in srgb,var(--pc) 60%,#0d0d10) 38%,#16141a 74%);border:1px solid #ffffff22}
.ps-hero small{color:#d8d3cc}.ps-big{grid-area:c;filter:drop-shadow(0 14px 24px #0009)}.ps-hl{grid-area:h;position:relative;z-index:2;min-width:0}.ps-tag{display:inline-block;background:var(--gd);color:#191307;font-weight:800;font-size:14px;padding:6px 20px 6px 14px;clip-path:polygon(0 0,100% 0,calc(100% - 10px) 100%,0 100%)}
.ps-hl h2{font-size:clamp(30px,2.6cqw,54px);line-height:1.14;font-weight:900;letter-spacing:-.04em;margin:14px 0 10px;color:#fff;word-break:keep-all;text-shadow:0 3px 14px #0008}.ps-hl u,.ps-ch u{color:var(--gd)}.ps-hl p{font-size:16px;line-height:1.5;color:#f1e8e6;word-break:keep-all}
.ps-bt{display:flex;gap:10px;margin-top:18px}.ps-bt button{height:42px;padding:0 18px;border-radius:8px;border:1px solid #ffffff40;background:#ffffff1c;color:#fff;font:700 15px/1 inherit;font-family:inherit;cursor:pointer;white-space:nowrap}.ps-bt button:hover{background:#ffffff33}.ps-bt .g{background:var(--gd);border-color:var(--gd);color:#191307;font-weight:800}.ps-bt .g:hover{background:#ffcd5c}
.ps-man{position:absolute;right:590px;top:0;width:330px;height:330px;opacity:.95;-webkit-mask:linear-gradient(90deg,transparent,#000 28% 74%,transparent);mask:linear-gradient(90deg,transparent,#000 28% 74%,transparent)}.ps-man .ps-ph{width:100%;height:100%;object-fit:contain;object-position:50% 100%;-webkit-mask:linear-gradient(#000 72%,transparent);mask:linear-gradient(#000 72%,transparent)}
.ps-nums{grid-area:n;position:relative;z-index:2;display:grid;gap:14px;min-width:210px}.ps-nums>div{display:grid;gap:2px}.ps-nums>div>b{font-size:46px;line-height:1;font-weight:900;letter-spacing:-.04em;text-shadow:0 2px 10px #000}.ps-nums s{font-size:21px;margin-left:3px}.ps-nums i{font-size:13px;color:#dcd6cf}.ps-nums .dn{color:#ffaaa4;font-weight:700}.ps-nums .up{color:#8ff0bd;font-weight:700}.ps-nums .r{display:flex;align-items:center;gap:14px}.ps-nums .r>span:last-child{display:grid;gap:3px}
.ps-ring{position:relative;width:96px;height:96px;display:grid;place-items:center}.ps-ring svg{position:absolute;inset:0;transform:rotate(-90deg)}.ps-ring circle{fill:none;stroke:#ffffff26;stroke-width:10}.ps-ring .v{stroke:var(--gd);stroke-linecap:round}.ps-ring b{font-size:25px;font-weight:900}
.ps-op{grid-area:o;position:relative;z-index:2;width:252px;display:grid;justify-items:center;gap:7px;padding:22px 12px;border-radius:12px;background:#0b0b0dcc;border:1px solid #ffffff2b;text-align:center}.ps-op strong{font-size:56px;line-height:1;font-weight:900;color:var(--gd);letter-spacing:-.04em}.ps-op>div{display:flex;align-items:center;gap:16px;margin:8px 0 2px}.ps-op em{font-weight:900;color:#a9a49d}.ps-op>b{font-size:19px;font-weight:800;word-break:keep-all}.ps-op>i{font-size:13px;color:#d5d0c9}
.ps-rail{grid-area:r;position:relative;z-index:2;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));align-items:end;padding:30px 8px 8px;border-radius:12px;background:#0a0a0ccc;border:1px solid #ffffff1c}.ps-rail>div{position:relative;display:grid;justify-items:center;align-content:end;gap:5px;padding:8px 3px 6px;min-width:0;height:100%}.ps-rail>div>b{width:100%;line-height:27px;text-align:center;font-size:16px;font-weight:900;border-radius:5px;background:#ffffff1a;color:#fff}.ps-rail>div>s{max-width:100%;font-size:12.5px;color:#d9d5ce;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ps-rail .z1>b{background:var(--gd);color:#191307}.ps-rail .z2>b{background:#2f6fd6}.ps-rail .zd>b{background:#b3303a}.ps-rail .me>b{background:#fff;color:#16141a}.ps-rail .me>s{color:#fff;font-weight:800}.ps-rail .rg{background:#f2b63224;box-shadow:0 -2px 0 var(--gd)}.ps-rail q{position:absolute;bottom:calc(100% - 4px);left:50%;transform:translateX(-50%);font-size:12px;font-weight:800;background:#fff;color:#16141a;border-radius:10px;padding:2px 9px;white-space:nowrap}
.ps-key{grid-area:k;margin-top:-8px!important;display:flex;align-items:center;gap:8px;font-size:12.5px;color:#d9d5ce}.ps-key i{width:22px;height:12px;background:#f2b63240;border-top:2px solid var(--gd)}
.ps-road{position:relative;display:grid;grid-template-columns:repeat(var(--g),minmax(0,1fr));padding-top:24px}.ps-g{grid-row:1;position:relative;display:grid;justify-items:center;gap:5px;min-width:0}.ps-g>u{position:absolute;top:-24px;left:2px;font-size:13px;font-weight:800;color:var(--muted);white-space:nowrap}.ps-g>span{height:150px;width:100%;padding:0 12%;display:flex;align-items:end}.ps-g>span>i{width:100%;border-radius:5px 5px 0 0;text-align:center;color:#fff}.ps-g>span b{font-size:13px;line-height:23px;font-weight:900}.ps-g.h>span>i{background:linear-gradient(#df4a50,#7e1c22)}.ps-g.m>span>i{background:linear-gradient(#a87c24,#5c4415)}.ps-g.e>span>i{background:linear-gradient(#26894f,#14492e)}.ps-g:not(.hm)>span>i{opacity:.78}.ps-g>s{font-size:12px;color:var(--muted);white-space:nowrap}.ps-g.hm>s{color:var(--ink);font-weight:800}.ps-g>em{height:16px;font-size:12px;line-height:16px;font-weight:800;color:var(--warn,#f2b632);white-space:nowrap}.ps-g.db>.ps-cr{outline:2px solid var(--gd);outline-offset:2px}
.ps-cd k.h{background:#df4a50}.ps-cd k.m{background:#a87c24}.ps-cd k.e{background:#26894f}.ps-brk{grid-row:1;align-self:start;height:154px;margin-top:-4px;border:2px solid #df4a50;border-bottom:0;border-radius:8px 8px 0 0;background:#df4a5016}.ps-brk b{position:relative;z-index:1;display:inline-block;font-size:12.5px;line-height:22px;padding:0 9px;border-radius:5px 0 8px 0;background:#c4333a;color:#fff;white-space:nowrap}.ps-brk.e{border-color:#26894f;background:#26894f1c}.ps-brk.e b{background:#1f7a45}
.ps-pod{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;align-items:end}.ps-pod>div{display:grid;justify-items:center;gap:7px}.ps-pod>div>b{font-size:32px;line-height:1;font-weight:900}.ps :is(.ps-pod,.ps-sea) b s{font-size:16px}.ps-pod>div>i{width:100%;display:grid;place-items:end center;padding:0 4px 7px;border-radius:8px 8px 0 0;border-top:3px solid var(--gd);background:linear-gradient(#4a4d57,#202127)}.ps-pod>.me>i{background:linear-gradient(var(--pc),#202127)}.ps-pod u{max-width:100%;font-size:14.5px;font-weight:800;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ps-sea{position:relative;flex:1;min-height:270px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-radius:8px;overflow:hidden;color:#fff;background:linear-gradient(#1d3328 0 22%,#3a1318 22.5%,#5e131b 60%,#8b1520)}.ps-sea>p{position:absolute;left:0;right:0;top:22%;border-top:3px dashed #ffb3ae}.ps-sea>p span{position:absolute;left:8px;top:-22px;font-size:12.5px;font-weight:800;color:#ffd1cd}.ps-sea>div{position:relative}.ps-sea>div>span{position:absolute;left:0;right:0;display:grid;justify-items:center;gap:4px}.ps-sea b{font-size:29px;line-height:1;font-weight:900;text-shadow:0 1px 4px #0008}.ps-sea>div>i{position:absolute;left:2px;right:2px;bottom:8px;text-align:center;font-size:14.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ps-sea>.me{background:#ffffff24}.ps-sea>.me b{color:#ffe08f}
.ps-ch{display:flex;align-items:center;gap:16px}.ps-ch>div{min-width:0}.ps-ch>div>b{display:block;font-size:28px;line-height:1.15;font-weight:900;color:var(--ink)}.ps-ch p{font-size:15px;margin:3px 0 8px;word-break:keep-all;color:var(--ink)}.ps-ch u{color:var(--warn,var(--gd));font-weight:800}.ps-ch>div>span{display:flex;flex-wrap:wrap;gap:6px}.ps-ch>div>span i{font-size:12.5px;font-weight:600;padding:3px 9px;border-radius:6px;background:var(--soft,#ffffff14);color:var(--ink)}
.ps-cup{flex:none;width:62px;height:78px;background:linear-gradient(100deg,#8d6a1c,#ffe9a6 38%,#e9b83b 60%,#7a5710);-webkit-mask:var(--cup) center/contain no-repeat;mask:var(--cup) center/contain no-repeat;--cup:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 80'%3E%3Cpath d='M14 6h36v18c0 14-8 22-18 22S14 38 14 24zM28 45h8v14h-8zM18 59h28l4 12H14z'/%3E%3Cpath d='M14 10H4c0 14 4 20 13 22M50 10h10c0 14-4 20-13 22' fill='none' stroke='%23000' stroke-width='4'/%3E%3C/svg%3E")}
.ps-lad{position:relative;height:168px;margin:12px 26px 0;border-bottom:0}.ps-lad:before{content:"";position:absolute;left:-14px;right:-14px;bottom:22px;height:2px;background:var(--line,#ffffff30)}.ps-lad>em{position:absolute;bottom:0;transform:translateX(-50%);font-size:12.5px;color:var(--muted);white-space:nowrap}.ps-dot{position:absolute;transform:translateX(-50%);line-height:0}.ps-dot.me{z-index:2}.ps-dot.me .ps-cr{outline:3px solid var(--gd);outline-offset:1px}.ps-us{position:absolute;bottom:-2px;transform:translateX(-50%);z-index:2;font-size:12.5px;line-height:19px;padding:0 9px;border-radius:10px;background:var(--gd);color:#191307;white-space:nowrap}.ps-cut{position:absolute;top:0;bottom:22px;border-left:2px dashed #df4a50}.ps-cut b{position:absolute;top:0;left:8px;font-size:12.5px;color:var(--bad,#ff9a94);white-space:nowrap}
.ps-men{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}.ps-men>div{position:relative;height:290px;border-radius:10px;overflow:hidden;color:#fff;background:repeating-linear-gradient(115deg,#ffffff0d 0 20px,transparent 20px 54px),linear-gradient(160deg,#565862,#17171a)}.ps-men>.us{background:repeating-linear-gradient(115deg,#ffffff0d 0 20px,transparent 20px 54px),linear-gradient(160deg,var(--pc),#17171a)}.ps-np{position:absolute;inset:34px 0 auto;display:grid;place-items:center;opacity:.55}.ps-men:not(.x) .ps-ph{position:absolute;left:0;top:22px;width:100%;height:200px;object-fit:contain;object-position:50% 100%}.ps-men>div:has(.ps-ph) .ps-np{opacity:.16}.ps-men>div:after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 45%,#0c0a0bed 76%)}
.ps-pt{position:absolute;z-index:2;left:14px;right:12px;bottom:12px;display:grid;gap:1px}.ps-pt small{color:#ffd77c;font-weight:700}.ps-pt b{font-size:18px;font-weight:900;letter-spacing:-.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ps-pt i{font-size:12.5px;color:#d9d4cd;min-height:17px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ps-men strong{position:absolute;z-index:2;right:0;top:0;max-width:100%;padding:6px 12px;border-radius:0 0 0 10px;background:#0c0a0bd9;font-size:22px;font-weight:900;white-space:nowrap}.ps-men strong s{font-size:13px;margin-left:2px}
.ps-sp{display:grid;gap:10px}.ps-sp>div{display:grid;grid-template-columns:22px 30px minmax(56px,.9fr) minmax(40px,1fr) minmax(52px,max-content);gap:10px;align-items:center;font-size:14.5px}.ps-sp i{font-weight:800;color:var(--muted);text-align:center}.ps-sp b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ps-sp span:not(.ps-cr){height:15px;border-radius:4px;overflow:hidden;background:var(--soft,#ffffff12)}.ps-sp u{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,#7c7f88,#a5a9b4)}.ps-sp em{text-align:right;min-width:64px;font-weight:800;white-space:nowrap}.ps-sp .me u{background:linear-gradient(90deg,#b98516,#ffd566)}.ps-sp .me :is(b,em){color:var(--warn,#ffd77c)}
.ps-ours{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 16px;border-radius:10px;color:#fff;background:linear-gradient(90deg,var(--pc),#26232a 60%,#3d404a)}.ps-ours+.ps-ours{margin-top:8px}.ps-ours div{text-align:center;min-width:0}.ps-ours b{display:block;font-size:19px;font-weight:900}.ps-ours i{font-size:13.5px}.ps-ours small{color:#ffd77c;font-weight:700}.ps h5{font-size:14.5px;font-weight:800;margin:13px 0 8px;color:var(--ink)}
.ps-dv{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ps-dv>.m{grid-column:1/-1}.ps-dv p{display:flex;justify-content:space-around;align-items:center;gap:6px}.ps-dv p>span{display:grid;justify-items:center;gap:4px;min-width:0}.ps-dv p b{font-size:17px;font-weight:900}.ps-dv>div{padding:9px 8px;border-radius:10px;color:#fff;background:linear-gradient(105deg,#3b3e48,#25272e);text-align:center}.ps-dv .ps small,.ps-dv>div>small{display:inline-block;color:#ffd77c;font-weight:700;margin-bottom:6px}.ps-dv p>span>i{font-size:13px;font-weight:800;white-space:nowrap}.ps-gone{margin-top:11px!important;font-size:13px;color:var(--muted)}.ps-gone b{color:var(--ink);margin-right:8px}
.ps-up{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px}.ps-up>div{display:grid;justify-items:center;align-content:start;gap:5px;padding:12px 10px;border-radius:10px;background:var(--soft,#ffffff0f)}.ps-up>.me{box-shadow:inset 0 0 0 2px var(--gd)}.ps-up em{justify-self:start;font-size:12px;font-weight:800;color:var(--ok,#4ade80)}.ps-up b{font-size:16px;font-weight:800;text-align:center;word-break:keep-all}.ps-up>div>span:not(.ps-cr){width:100%;height:9px;border-radius:5px;overflow:hidden;background:var(--line,#ffffff1c)}.ps-up u{display:block;height:100%;background:#3cb977}.ps-up u.r{background:#df4a50}.ps-up i{font-size:13.5px;font-weight:800}
.ps-dn{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;margin-top:11px;padding:9px 12px;border-radius:8px;background:var(--soft,#0d0d0f)}.ps-dn em{font-size:12px;font-weight:800;color:var(--bad,#ff9a94)}.ps-dn span:not(.ps-cr){display:flex;align-items:center;gap:7px;font-size:13.5px;white-space:nowrap}.ps-dn .ps-cr{filter:grayscale(.6)}.ps-dn i{color:var(--muted);font-size:12.5px}
.ps .ps-qs{display:grid;grid-template-columns:1fr 1fr;gap:9px}.ps .ps-qs>div{display:flex;align-items:center;gap:11px;min-width:0;padding:9px 12px;border:0;border-left:3px solid var(--gd);border-radius:8px;background:var(--soft,#ffffff0d)}.ps .ps-qs>div>span:last-child{display:grid;gap:1px;min-width:0}.ps .ps-qs small{display:block;color:var(--warn,#ffd77c);font-weight:700;font-size:12px}.ps .ps-qs b{margin:0;font-size:14.5px;font-weight:800;line-height:1.28;word-break:keep-all}.ps .ps-qs span>i{font-size:12.5px;color:var(--muted);line-height:1.3}
.ps-ft{font-size:12.5px;color:var(--muted)}.ps #ps-mine .cap-box{margin:0}.ps .cap-box{padding:0;border:1px solid color-mix(in srgb,var(--gd) 45%,transparent);border-radius:10px;background:var(--panel,#19191b);color:var(--ink);overflow:hidden}.ps .cap-box .cap-head{min-height:44px;margin:0;padding:6px 16px;border-left:5px solid var(--gd);background:linear-gradient(90deg,color-mix(in srgb,var(--gd) 26%,transparent),transparent 55%)}.ps .cap-head :is(strong){color:var(--ink)}.ps .cap-box .cap-head :is(small,span){color:var(--muted)}.ps .cap-head b{color:var(--warn,#ffd77c)}.ps .cap-box .cap-grid.cap-show{padding:14px 16px}.ps .cap-show strong{color:var(--ink)}
.ps-tls{display:grid;grid-template-columns:1.7fr 1.35fr .9fr 1.5fr 1.1fr;gap:12px;padding:14px 16px 16px}.ps-tl{min-width:0;display:flex;flex-direction:column;gap:10px;padding:12px;border-radius:9px;background:var(--soft,#ffffff0d)}.ps .ps-tl h5{margin:0}.ps-tl h5 i{color:var(--warn,#ffd77c);margin-right:6px}.ps-hid{display:none}
.ps .cap-box .ps-tl button{width:auto;height:auto;margin:0;padding:0;border:0;border-radius:6px;background:var(--line,#3a3a3f);color:var(--ink);font:800 14.5px/1 inherit;font-family:inherit;cursor:pointer;box-shadow:none}.ps-tl .ps-tr{flex:1;display:grid;grid-template-columns:repeat(10,minmax(0,1fr));grid-auto-rows:minmax(34px,1fr);gap:5px}.ps .cap-box .ps-tr .z1{background:#8c6a17;color:#fff}.ps .cap-box .ps-tr .z2{background:#28468a;color:#fff}.ps .cap-box .ps-tr .zd{background:#7c2730;color:#fff}.ps .cap-box .ps-tl button:hover{filter:brightness(1.25)}.ps .cap-box .ps-tl :is(.ps-tr,.ps-tc) button[aria-pressed=true]{background:var(--gd);color:#191307}
.ps-tf{flex:1;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;align-items:center}.ps .cap-box .ps-tf button{background:none;display:grid;justify-items:center;gap:6px;min-width:0}.ps-tf span{position:relative;width:100%;max-width:62px;aspect-ratio:1;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:linear-gradient(var(--pc),#26262b);color:#fff}.ps-tf .ps-ph{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 0;z-index:1}.ps-tf u{font-size:22px}.ps-tf s{max-width:100%;font-size:12.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.2}.ps-tf [aria-pressed=true] span{outline:3px solid var(--gd);outline-offset:2px}.ps-tf [aria-pressed=true] s{color:var(--warn,#ffd77c)}.ps .cap-box .sc label{font-size:0}.ps .cap-box .sc select{font-size:13px;height:32px;margin:0}
.ps .cap-box :is(select,input){background:var(--bg,#0d0d0f);color:var(--ink);border-color:var(--line,#45454c);color-scheme:inherit}.ps .cap-box input::placeholder{color:var(--muted)}.ps-tg{flex:1;min-height:84px;display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:5px;align-items:end}.ps .cap-box .ps-tg button{border-radius:4px 4px 0 0}.ps .cap-box .ps-tg .fill{background:linear-gradient(#ffd566,#b98516)}.ps-tl strong{font-size:17px;font-weight:900;line-height:1.2}.ps-tl em{font-size:13px;font-weight:600;color:var(--muted)}
.ps-tc{flex:1;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));align-items:center}.ps .cap-box .ps-tc button{height:52px;border-radius:0;font-size:13px;white-space:nowrap;clip-path:polygon(0 0,calc(100% - 9px) 0,100% 50%,calc(100% - 9px) 100%,0 100%,9px 50%);margin-right:-4px}.ps .cap-box .ps-tc .fill{background:#8c6a17;color:#fff}.ps .cap-box .nt input{height:42px;margin:0;font-size:14px}.ps .cap-box .ps-tl [data-csave]{height:42px;background:var(--gd);color:#191307}.ps .cap-box .cap-msg{padding:0;color:var(--warn,#ffce6a)}
.ps .prs-aiw,.ps .prs-ai{margin:0}
@container ps (max-width:1700px){.ps-man{right:560px;width:270px;height:300px;opacity:.55}.ps-big .ps-cr{width:180px!important;height:180px!important}}
@container ps (max-width:1450px){.ps-man{display:none}.ps-big .ps-cr{width:150px!important;height:150px!important}.ps-hero{gap:14px 20px}.ps-nums>div>b{font-size:38px}.ps-op{width:212px;padding:16px 8px}.ps-op strong{font-size:46px}.ps-r.a.k3,.ps-r.c.k3{grid-template-columns:1fr 1fr}.ps-r.k3>:last-child{grid-column:1/-1}.ps-r.b.k2{grid-template-columns:1.8fr 1fr}.ps-men{grid-template-columns:repeat(3,minmax(0,1fr))}.ps-men>div{height:216px}.ps-men:not(.x) .ps-ph{top:14px;height:144px}.ps-np{inset:20px 0 auto}.ps-np .ps-cr{width:84px!important;height:84px!important}.ps-r.c .c-sc .ps-qs{grid-template-columns:repeat(4,minmax(0,1fr))}.ps-g>.ps-cr{width:22px!important;height:22px!important}.ps-g>s{font-size:11px}.ps-g>em{font-size:11px}.ps-rail .ps-cr{width:34px!important;height:34px!important}.ps-rail .me .ps-cr{width:44px!important;height:44px!important}.ps-rail>div>s{font-size:11.5px}}
@container ps (max-width:1450px){.ps-tls{grid-template-columns:repeat(6,minmax(0,1fr))}.ps-tl{grid-column:span 2}.ps-tl:nth-child(-n+2){grid-column:span 3}}@container ps (max-width:1050px){.ps-tls{grid-template-columns:repeat(2,minmax(0,1fr))}.ps-tl,.ps-tl:nth-child(-n+2){grid-column:span 1}.ps-tl:first-child{grid-column:1/-1}.ps-hero{grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"c h o" "n n n" "r r r" "k k k"}.ps-big .ps-cr{width:110px!important;height:110px!important}.ps-nums{display:flex;justify-content:space-between}.ps-rail{grid-template-columns:repeat(calc(var(--n)/2),minmax(0,1fr));row-gap:26px}.ps-road{overflow:hidden}.ps-g>.ps-cr{width:16px!important;height:16px!important}.ps-g>span{height:110px;padding:0 6%}.ps-brk{height:114px}.ps-g>s{display:none}.ps-g>span b{font-size:11px}}
@container ps (max-width:1050px){.ps .ps-qs,.ps-r.c .c-sc .ps-qs{grid-template-columns:1fr 1fr}.ps-sp>div{grid-template-columns:18px 26px minmax(0,1fr) minmax(30px,.7fr) 60px;gap:7px;font-size:13.5px}.ps-cd>header small{display:none}}@container ps (max-width:760px){.ps-r.k3,.ps-r.k2,.ps-r.b.k2,.ps-r.a.k3,.ps-r.c.k3{grid-template-columns:minmax(0,1fr)}.ps-hero{grid-template-areas:"c h" "o o" "n n" "r r" "k k";grid-template-columns:auto minmax(0,1fr)}.ps-op{width:100%}}
@media (prefers-reduced-motion:no-preference){.ps.go .ps-g>span>i{animation:ps-up .5s calc(var(--i)*22ms) backwards cubic-bezier(.2,.8,.3,1)}.ps.go .ps-pod>div>i{animation:ps-up .7s .3s backwards cubic-bezier(.2,.8,.3,1)}.ps.go .ps-hl{animation:ps-in .5s backwards}.ps.go .ps-big{animation:ps-pop .6s backwards cubic-bezier(.2,1.3,.4,1)}.ps.go .ps-rail>div{animation:ps-pop .4s .3s backwards}.ps.go .ps-sea>div>span{animation:ps-dn .9s .3s backwards cubic-bezier(.3,1.2,.4,1)}.ps.go .ps-ring .v{animation:ps-ring 1.1s .3s backwards}}
@keyframes ps-up{from{height:0}}@keyframes ps-in{from{opacity:0;transform:translateX(-24px)}}@keyframes ps-pop{from{opacity:0;transform:scale(.7)}}@keyframes ps-dn{from{top:0;opacity:0}}@keyframes ps-ring{from{stroke-dasharray:0 300}}
`;
    document.head.appendChild(c);
  }
  Y.mods.prsshow = { page: page, tiles: tiles };
})();
