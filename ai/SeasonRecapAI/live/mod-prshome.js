/* 프리시즌 홈 · 개막 카운트다운 (prs-home-v2, jacob 12-22 홈 사진 → A 개막 카운트다운).
 * Until the first league game 홈 is this one page: the countdown and what is left to do. The league outlook lives in 시즌 프리뷰 (mod-prsshow.js).
 * It replaces the usual 홈 instead of sitting on top of it, so less is drawn than before. No value → that box is left out.
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.prshome || !Y.mods.prs) return;
  var K = Y.mods.prs._, esc = Y.esc, cn = K.cn, ln = K.ln, same = K.same, md = K.md;
  var asked = 0, shown = '';

  function logo(d, t, px, cls) {
    var im = ''; try { im = Y.teamLogo ? Y.teamLogo(d, t, 'pk-im') : ''; } catch (e) { }
    return '<span class="pk-cr ' + (cls || '') + (im ? '' : ' nc') + '" style="width:' + px + 'px;height:' + px + 'px;font-size:' + Math.max(11, Math.round(px * .3)) + 'px" title="' + esc(cn(t)) + '">' + (im || '<i>' + esc(cn(t).slice(0, 2)) + '</i>') + '</span>';
  }
  function face(p) { try { return Y.faceHtml(p.id, p.name, 'pk-f'); } catch (e) { return ''; } }
  function card(t, sub, b, cls, r) { return '<section class="pk-cd ' + (cls || '') + '"><header><h4>' + t + '</h4>' + (sub ? '<small>' + sub + '</small>' : '') + (r ? '<em>' + r + '</em>' : '') + '</header><div class="pk-b">' + b + '</div></section>'; }
  function tone(v) { return v < 50 ? 'r' : v < 75 ? 'y' : 'g'; }
  function bar(v, c) { v = Math.max(0, Math.min(100, v)); return '<span class="pk-br ' + (c || tone(v)) + '"><u style="width:' + v.toFixed(0) + '%"></u></span>'; }
  function plus(date, n) { var t = new Date(Date.parse(String(date).slice(0, 10) + 'T00:00:00Z') + n * 864e5); return t.toISOString().slice(0, 10); }
  function wday(date) { return '일월화수목금토'.charAt(new Date(String(date).slice(0, 10) + 'T00:00:00Z').getUTCDay()); }

  // ── the countdown ──
  function hero(d, X) {
    var op = X.op, dd = X.dd, P = X.RD.parts, S = X.S;
    var off = '<button type="button" class="prs-off pk-off" data-prs-off="1" title="카운트다운 대신 시즌 중에 쓰는 홈을 봐요">평소 홈 보기</button>';   // off-tag-v1
    var h = '<div class="pk-hero"><div class="pk-ct"><span class="pk-tag">' + esc(d.season || '') + ' 프리시즌</span>' + off + '<strong>' + (dd > 0 ? 'D-' + dd : '오늘') + '</strong></div>'
      + '<div class="pk-mt">' + logo(d, d.club, 116) + '<b>VS</b>' + logo(d, op.opp, 108) + '<div><small>개막전 · ' + md(op.date) + ' (' + wday(op.date) + ')</small><strong>' + esc(cn(op.opp)) + ' ' + (op.home ? '홈' : '원정') + '</strong>' + (d.leagueObjective ? '<small>이사회 목표 <b>' + esc(d.leagueObjective) + '</b></small>' : '') + '</div></div>';
    if (X.RD.v != null) h += '<div class="pk-rd"><span class="pk-ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43"/><circle class="v" cx="50" cy="50" r="43" stroke-dasharray="' + (270.2 * X.RD.v).toFixed(1) + ' 300"/></svg><b>' + Math.round(X.RD.v * 100) + '%</b><small>개막 준비</small></span><div>' + P.map(function (p) { var fr = p.k === '친선 소화', v = p.v * 100; return '<p><b>' + (fr ? '친선' : p.k) + '</b>' + bar(v, fr ? (S.played.length ? 'g' : 'r') : '') + '<em>' + esc(fr && S.played.length ? S.played.length + '/' + S.F.length + ' · ' + [S.w && S.w + '승', S.d && S.d + '무', S.l && S.l + '패'].filter(Boolean).join(' ') : p.t.replace('주전 ', '')) + '</em></p>'; }).join('') + '</div></div>';
    return h + line(d, X) + '</div>';
  }
  function line(d, X) {   // today → friendlies → opener → window deadline, placed by date
    var td = X.td, N = X.S.F.map(function (g) { return { d: String(g.date).slice(0, 10), t: g.opp, g: g, nx: g === X.S.next }; });
    (d.next || []).forEach(function (g) { var a = String(g && g.date || '').slice(0, 10); if (a && a < String(X.op.date).slice(0, 10) && !g.league && !K.isFr(g.comp) && !g.friendly && !N.some(function (n) { return n.d === a; })) N.push({ d: a, t: g.opp, off: g.comp }); });
    N.push({ d: String(X.op.date).slice(0, 10), t: X.op.opp, open: 1 });
    if (X.dl != null && X.dl >= 0) N.push({ d: plus(td, X.dl), lock: 1 });
    if (!N.some(function (n) { return n.d === td; })) N.push({ d: td, now: 1 });
    N.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
    while (N.length > 9) { var k = N.findIndex(function (n) { return n.g && n.g.res; }); if (k < 0) k = N.length - 3; N.splice(k, 1); }
    var a = Date.parse(N[0].d), z = Date.parse(N[N.length - 1].d), n = N.length, gap = Math.min(10.5, 90 / Math.max(1, n - 1)), x = N.map(function (p) { return z > a ? 5 + 90 * (Date.parse(p.d) - a) / (z - a) : 50; }), i;
    for (i = 1; i < n; i++) x[i] = Math.max(x[i], x[i - 1] + gap); x[n - 1] = Math.min(x[n - 1], 95); for (i = n - 2; i >= 0; i--) x[i] = Math.min(x[i], x[i + 1] - gap);
    var at = N.findIndex(function (p) { return p.d >= td; });
    return '<div class="pk-tl"><u style="left:' + x[0] + '%;right:' + (100 - x[n - 1]) + '%"></u><u class="on" style="left:' + x[0] + '%;width:' + Math.max(0, x[Math.max(0, at)] - x[0]) + '%"></u>' + N.map(function (p, i) {
      var g = p.g, res = g && g.res, today = p.d === td;
      return '<div class="' + (p.open ? 'pk-o' : p.nx ? 'pk-n' : res ? 'pk-' + res : '') + (today ? ' pk-t' : '') + '" style="left:' + x[i].toFixed(1) + '%"><i>' + md(p.d) + (today && !p.now ? ' · 오늘' : '') + '</i><span>' + (p.now ? '<k></k>' : p.lock ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4"/></svg>' : logo(d, p.t, p.open ? 64 : 48)) + '</span><b>'
        + (p.now ? '오늘' : p.lock ? '이적시장 마감' : p.open ? '개막' : esc(cn(p.t))) + '</b><em>' + (p.lock ? 'D-' + X.dl : res ? esc((g.gf != null && g.ga != null ? g.gf + '-' + g.ga + ' ' : '') + ({ W: '승', D: '무', L: '패' }[g.res] || '')) : p.nx ? '다음 친선 · ' + (g.home ? '홈' : '원정') : p.off ? esc(p.off) : g ? (g.home ? '홈' : '원정') : '') + '</em></div>';
    }).join('') + '</div>';
  }

  // ── what is left to do, most pressing first ──
  function todo(d, X) {
    var L = [], add = function (lv, t, s, btn, attr, gold) { L.push({ lv: lv, t: t, s: s, b: btn, a: attr, g: gold }); }, nx = X.S.next, left = X.S.F.length - X.S.played.length;
    var nm = function (a, n) { return a.slice(0, n).map(function (p) { return esc(ln(p.name || p)); }).join(' · ') + (a.length > n ? ' 외 ' + (a.length - n) + '명' : ''); };
    var out = (d.injuries || []).filter(function (x) { return x && x.player && +x.days > X.dd; });
    var bad = X.rows.filter(function (r) { return r.lv === 'bad'; }), thin = X.rows.filter(function (r) { return r.lv === 'warn' && !(r.bk || []).length; });
    if (X.RD.low.length) add(X.RD.low[0].sharp < 45 || X.dd < 15 ? 2 : 1, (nx ? md(nx.date) + ' 친선에 ' : '친선에 ') + '감각 낮은 ' + X.RD.low.length + '명 먼저 쓰기', X.RD.low.slice(0, 3).map(function (p) { return esc(ln(p.name)) + ' ' + p.sharp + '%'; }).join(' · '), '몸 상태', 'data-go="squad"');
    if (bad.length) add(2, bad.map(function (r) { return ko(r.k); }).slice(0, 3).join(' · ') + ' 자리 채우기', esc((bad[0].why || []).slice(0, 2).join(' · ')) || '지금 맡길 선수가 부족해요', '보강 계획', 'data-go="nsp"');
    if (thin.length) add(1, thin.map(function (r) { return ko(r.k); }).slice(0, 3).join(' · ') + (thin.length > 3 ? ' 외 ' + (thin.length - 3) + '곳' : '') + ' 백업 구하기', '주전이 빠지면 맡길 선수가 없어요', '보강 계획', 'data-go="nsp"');
    if (out.length) add(1, '개막전에 못 나오는 선수 ' + out.length + '명', out.slice(0, 3).map(function (x) { return esc(ln(x.player)) + ' ' + x.days + '일'; }).join(' · '), '부상', 'data-go="squad"');
    var nf = X.NF.filter(function (f) { return !f.n; }); if (nf.length && left > 0) add(0, '새 얼굴 ' + nf.length + '명, 친선에 한 번씩', nm(nf, 4) + ' · 남은 친선 ' + left + '경기', '명단', 'data-go="squad"');
    if (!Y.capsuleKept(d)) add(0, '내 시즌 예상 적기', '첫 공식 경기 결과가 나오면 잠겨요', '하러 가기', 'data-prs-go="1"', 1);
    if (!X.S.F.length) add(1, '친선 경기 잡기', 'FM 일정에 친선이 아직 없어요', '', '');
    L.sort(function (a, b) { return b.lv - a.lv; }); L = L.slice(0, 5);
    return card('개막까지 할 일', L.length ? '급한 순' : '', L.length ? '<div class="pk-td">' + L.map(function (x, i) { return '<div class="l' + x.lv + '"><strong>' + (i + 1) + '</strong><div><b>' + x.t + '</b><small>' + x.s + '</small></div>' + (x.b ? '<button type="button" ' + x.a + (x.g ? ' class="g"' : '') + '>' + x.b + '</button>' : '') + '</div>'; }).join('') + '</div>' : '<p class="pk-ok">✓ 지금 급한 일이 없어요</p>', '', L.length ? L.length + '개 남음' : '');
  }
  function ko(k) { return { GK: '골키퍼', RB: '오른쪽 수비', LB: '왼쪽 수비', CB: '센터백', CDM: '수비형 미드', CM: '중앙 미드', CAM: '공격형 미드', RW: '오른쪽 윙', LW: '왼쪽 윙', ST: '스트라이커' }[k] || k; }

  // ── the opening XI: ring = match sharpness, label = cover behind him ──
  // pt-lines-v1: every line of men gets its own height, so the '백업' label under one man never lies on the face below him
  function spots(has) {
    var n = function (k) { return has[k] || 0; }, mid = n('CDM') + n('CM'), rows = ['GK', 'CB', 'MID', 'CAM', 'ST'].filter(function (k) { return k === 'MID' ? mid : n(k); });
    var y = {}, o = {}, back3 = n('CB') > 2, step = function (c) { return c < 3 ? 30 : c === 3 ? 22 : 20; };
    rows.forEach(function (k, i) { y[k] = 84 - 77 * i / Math.max(1, rows.length - 1); });
    var put = function (k, xs, yy) { o[k] = xs.map(function (x) { return [x, yy]; }); };
    var row = function (c, s) { var a = []; for (var i = 0; i < c; i++) a.push(50 + (i - (c - 1) / 2) * s); return a; };
    ['GK', 'CAM', 'ST'].forEach(function (k) { if (n(k)) put(k, row(n(k), step(n(k))), y[k]); });
    if (n('CB')) put('CB', row(n('CB'), back3 ? 20 : 30), y.CB);
    var fb = (y.CB == null ? 60 : y.CB) - (back3 ? 5 : 3); put('LB', [back3 ? 10 : 13], fb); put('RB', [back3 ? 90 : 87], fb);
    var ms = row(mid, step(mid)), from = Math.floor((mid - n('CDM')) / 2), dm = ms.splice(from, n('CDM'));   // holding men in the middle of the band, a little deeper
    if (mid) { put('CDM', dm, y.MID + (n('CM') && mid > 2 ? (rows.length > 4 ? 2 : 5) : 0)); put('CM', ms, y.MID); }
    var wing = n('CAM') ? y.CAM : n('ST') > 1 && mid ? y.MID - 4 : (y.ST == null ? 7 : y.ST) + 6; put('LW', [15], wing); put('RW', [85], wing);
    return o;
  }
  function pitch(d, X) {
    var R = X.rows.filter(function (r) { return !r.opt && /^(GK|[LRC]B|CDM|CM|CAM|[LR]W|ST)$/.test(r.k); }), has = {}, n = 0; R.forEach(function (r) { has[r.k] = r.need; n += r.need; });
    if (!R.length || n > 11) return '';
    var at = spots(has), h = R.map(function (r) {
      var bk = (r.bk || []).length;
      var o = ''; for (var i = 0; i < r.need; i++) {
        var c = at[r.k][Math.min(i, at[r.k].length - 1)], p = (r.st || [])[i], s = p && p.sharp, cv = r.need > 1 ? bk + '명' : bk;
        o += '<div class="' + (p ? 'p' + (s == null ? '' : ' ' + tone(s)) : 'no') + '"' + (p ? ' data-pid="' + esc(p.name) + '"' : '') + ' style="left:' + c[0] + '%;top:' + c[1].toFixed(1) + '%"><span>' + (s != null ? '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle class="v" cx="50" cy="50" r="46" stroke-dasharray="' + (2.89 * s).toFixed(0) + ' 300"/></svg>' : '') + (p ? face(p) : '?') + (s != null ? '<em>' + s + '</em>' : '') + '</span><b>' + (p ? esc(ln(p.name)) : '빈 자리') + '</b><i class="' + (r.lv === 'bad' ? 'r' : r.lv === 'warn' ? 'y' : '') + '">' + (bk ? '백업 ' + cv : '백업 없음') + '</i></div>';
      } return o;
    }).join('');
    return card('개막 베스트 11 준비', '고리는 경기 감각', '<div class="pk-pt"><svg class="f" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M2 2h96v96H2zM2 50h96M25 2v14h50V2M25 98V84h50v14"/><ellipse cx="50" cy="50" rx="11" ry="12"/></svg>' + h + '</div>', 'pt', esc(Y.formNow(d)) + '<k class="r"></k>급함<k class="y"></k>얇음');
  }
  function faces(d, X) {
    if (!X.NF.length) return ''; var F = X.S.F.length, pl = X.S.played.length;
    return card('새 얼굴', X.NF.length + '명', '<div class="pk-nf n' + X.NF.length + '">' + X.NF.map(function (f) {
      var p = f.p || { name: f.name }; return '<div data-pid="' + esc(p.name) + '"><em>' + (f.loan ? '임대' : '영입') + '</em><span class="pk-fb">' + face(p) + '</span><b>' + esc(ln(f.name)) + '</b><small>' + (f.from ? logo(d, f.from, 22) + esc(cn(f.from)) : '') + '</small>' + (F ? '<span class="pk-dt">' + X.S.F.map(function (g, i) { return '<u class="' + (i < f.n ? 'on' : '') + '"></u>'; }).join('') + '</span>' : '') + '<small>' + (f.n ? '친선 ' + f.n + '경기' + (f.g ? ' · ' + f.g + '골' : '') + (f.a ? ' · ' + f.a + '도움' : '') + (f.r != null ? ' · 평점 ' + (+f.r).toFixed(1) : '') : pl ? '친선 아직 0경기' : '친선 전') + '</small></div>';
    }).join('') + '</div>');
  }

  // ── carried over from last season ──
  function last(d, X) {
    var y = K.yearOf(d), J = X.J, r = J && (J.last || []).filter(function (q) { return same(q.team, d.club); })[0], cs = (d.careerSeasons || []).filter(function (s) { return K.yearOf({ season: s.season }) === y - 1 && same(s.club || d.club, d.club); })[0];
    var pos = r ? r.pos : cs && parseInt(cs.position, 10) || null, G = [];
    try { G = (Y.lastGames(d) || []).filter(function (g) { return g.hStats && g.aStats; }).reverse(); } catch (e) { }
    var a = G.slice(0, 5), b = G.slice(5, 10), av = function (L, k, o) { var t = 0, n = 0; L.forEach(function (g) { var h = g.mineHome != null ? !!g.mineHome : same(g.home, d.club), s = (h !== !!o) ? g.hStats : g.aStats, v = s[k]; if (v != null && !isNaN(v)) { t += +v; n++; } }); return n ? t / n : null; };
    var M = a.length < 4 || b.length < 3 ? [] : [['상대 xG', 'ExpectedGoals', 1, -1, 2], ['우리 xG', 'ExpectedGoals', 0, 1, 2], ['우리 슈팅', 'TotalShots', 0, 1, 1]].map(function (m) { return { k: m[0], n: av(a, m[1], m[2]), w: av(b, m[1], m[2]), s: m[3], f: m[4] }; }).filter(function (m) { return m.n != null && m.w != null; });
    if (!pos && !M.length) return '';
    var worst = M.filter(function (m) { return m.w > 0; }).map(function (m) { return { m: m, d: (m.n - m.w) / m.w * m.s }; }).sort(function (p, q) { return p.d - q.d; })[0], say = '';
    if (worst) { var up = worst.m.n > worst.m.w, big = up && worst.m.n >= worst.m.w * 2; say = worst.d < -.15 ? '마지막 5경기에 ' + (worst.m.k === '상대 xG' ? '내준 기회' : worst.m.k === '우리 xG' ? '만든 기회' : '슈팅 수') + '가 <span class=\"pk-hi\">' + (big ? '두 배 넘게 늘었어요' : up ? '늘었어요' : '줄었어요') + '</span>' : '마지막 5경기까지 흐름이 무너지지 않았어요'; }
    var h = '<div class="pk-ls"><div><small>최종 순위</small><strong>' + (pos || '–') + '<s>위</s></strong><small>' + (r ? '승점 ' + r.pts + ' · ' + r.gf + '득 ' + r.ga + '실' : esc(cs && cs.division || '')) + '</small></div>';
    if (M.length) { var mx = 0; h += '<div class="r"><p>' + say + '</p>' + M.slice(0, 2).map(function (m) { mx = Math.max(m.n, m.w) || 1; var good = (m.n - m.w) * m.s >= 0; return '<div><b>' + m.k + '</b><span><i class="' + (good ? 'g' : 'r') + '" style="width:' + (76 * m.n / mx).toFixed(0) + '%"></i>' + m.n.toFixed(m.f) + '</span><span class="w"><i style="width:' + (76 * m.w / mx).toFixed(0) + '%"></i>' + m.w.toFixed(m.f) + '</span></div>'; }).join('') + '<small>위는 마지막 5경기, 아래는 그 전 5경기 평균</small></div>'; }
    else if (r && X.mp) h += '<div class="r"><p>' + (r.pos < X.mp ? '올해 언론은 <span class=\"pk-hi\">' + (X.mp - r.pos) + '계단 낮게</span> 봤어요' : r.pos > X.mp ? '올해 언론은 <span class=\"pk-hi\">' + (r.pos - X.mp) + '계단 높게</span> 봤어요' : '올해 언론도 같은 순위로 봤어요') + '</p><small>경기당 ' + (r.gf / (2 * (X.n - 1))).toFixed(1) + '골 넣고 ' + (r.ga / (2 * (X.n - 1))).toFixed(1) + '골 내줬어요</small></div>';
    return card('지난 시즌이 남긴 숙제', cs ? esc(cs.season) : '', h + '</div>');
  }
  function miles(d) {
    if (!Y.mods.tale && !asked) { asked = 1; Y.loadMod('tale', function () { shown = ''; if (Y.state.view === 'now' && document.querySelector('#view-now .pk')) Y.rerender(); }); }
    var L = []; try { L = (Y.cdItems(d) || []).filter(function (x) { return x.cat !== 's' && x.left != null; }).slice(0, 3); } catch (e) { }
    if (!L.length) return '';
    return card('곧 깨질 기록', '통산 · 구단 기록', '<div class="pk-ml">' + L.map(function (x) { return '<div' + (x.n ? ' data-pid="' + esc(x.n) + '"' : '') + '><span class="pk-fb">' + (x.n ? face({ id: x.id, name: x.n }) : logo(d, d.club, 40)) + '</span><div><b>' + x.t + '</b>' + (x.target ? bar(100 * (x.target - x.left) / x.target, 'y') : '') + '</div><strong>' + x.left + '<s>' + esc(x.u) + '</s></strong></div>'; }).join('') + '</div>');
  }
  function outlook(d, X) {
    var me = X.SM && X.SM.mine, lp = X.J && (X.J.last || []).filter(function (r) { return same(r.team, d.club); })[0], n = X.n, mp = X.mp;
    if (!mp && !me) return card('시즌 프리뷰', '', '<p class="pk-q">' + (K.gave() ? 'FM에서 리그 예상을 아직 못 읽었어요' : '작년 순위와 언론 예상을 읽는 중이에요…') + '</p>');
    var mk = function (p, c, t) { return '<b class="' + c + '" style="left:' + (100 * (p - 1) / Math.max(1, n - 1)).toFixed(1) + '%"><i>' + t + '</i>' + p + '</b>'; };
    var h = '<p class="pk-q">' + (mp ? (lp ? '작년 ' + lp.pos + '위, 올해 언론 예상은 ' : '올해 언론 예상은 ') + '<span class="pk-hi">' + mp + '위</span>' : '야고비 계산으로 <span class=\"pk-hi\">' + me.rng[0] + '~' + me.rng[1] + '위</span>') + '</p><div class="pk-ax">' + (me && me.rng ? '<u style="left:' + (100 * (me.rng[0] - 1) / (n - 1)).toFixed(1) + '%;right:' + (100 - 100 * (me.rng[1] - 1) / (n - 1)).toFixed(1) + '%"></u>' : '') + (lp && Math.abs(lp.pos - (mp || -9)) > 1 ? mk(lp.pos, 'l', '작년') : '') + (mp ? mk(mp, 'm', '언론') : '') + '</div>'
      + (!X.J ? '<small>' + (K.gave() ? '작년 순위와 다른 팀 예상은 FM에서 아직 못 읽었어요' : '작년 순위와 다른 팀 예상을 읽는 중이에요…') + '</small>' : '') + (me && me.rng ? '<small>색칠한 띠는 야고비가 계산한 순위 ' + me.rng[0] + '~' + me.rng[1] + '위</small>' : '') + '<div class="pk-bt"><button type="button" class="g" data-prs-go="1">시즌 프리뷰 보기</button></div>';
    return card('시즌 프리뷰', '우승 · 강등 · 더비는 여기서', h);
  }

  function home(d) {
    css(); var J = K.pv(d), S = K.frSum(d), op = K.opener(d); if (!op) return '';
    K.tick(d); var dl = null; try { dl = Y.dkWindow(d); } catch (e) { } var rows = []; try { rows = Y.dkCheck(d).rows || []; } catch (e) { }
    var X = { J: J, S: S, op: op, td: K.today(d), SM: J ? K.sim(d, J) : null, RD: K.ready(d, S), NF: K.newFaces(d, S), rows: rows, mp: K.mediaPos(d, J, d.club), n: (d.table || []).length || 20, dl: dl && dl.open ? dl.days : null };
    X.dd = K.days(X.td, op.date);
    var col = d.color && /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : '#8d1a2c', c = parseInt(col.slice(1), 16), l = ((c >> 16) * .3 + (c >> 8 & 255) * .59 + (c & 255) * .11) / 255;
    var k = d.club + d.season, first = shown !== k; if (first) { shown = k; setTimeout(function () { var e = document.querySelector('.pk.go'); if (e) e.classList.remove('go'); }, 1800); }
    var row = function (cls, L) { L = L.filter(Boolean); return L.length ? '<div class="pk-r ' + cls + ' k' + L.length + '">' + L.join('') + '</div>' : ''; };
    var note = ''; try { note = Y.notesCard(d); } catch (e) { }
    return '<div class="pk' + (first ? ' go' : '') + '" style="--pc:color-mix(in srgb,' + col + ' ' + (l > .55 ? 34 : l > .35 ? 52 : 82) + '%,#0d0d10)">' + hero(d, X) + row('a', [todo(d, X), pitch(d, X), faces(d, X)]) + row('b', [last(d, X), miles(d), outlook(d, X)]) + note + '</div>';
  }

  function css() {
    if (document.getElementById('pk-css')) return;
    var c = document.createElement('style'); c.id = 'pk-css';
    c.textContent = `
.pk{--gd:#f2b632;display:grid;gap:14px;font-size:14px;font-variant-numeric:tabular-nums;color:var(--ink);container:pk/inline-size}.pk *{box-sizing:border-box}.pk [hidden]{display:none!important}.pk :is(s,u){text-decoration:none}.pk :is(i,em){font-style:normal}.pk :is(p,h4){margin:0}.pk.pk small,#view-now .pk small{font-size:13px}.pk small{color:var(--muted)}.pk .card{margin:0}
.pk-cr{display:inline-grid;place-items:center;flex:none;border-radius:50%}.pk-cr>.pk-im{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 2px 5px #0006)}.pk-cr.nc{background:#3d414c;box-shadow:inset 0 0 0 2px #ffffff55}.pk .pk-cr.nc>i{color:#fff;font-weight:800;font-size:inherit}
.pk-cd{min-width:0;display:flex;flex-direction:column;background:var(--panel,#19191b);border:1px solid var(--line,#303033);border-radius:10px;overflow:hidden}.pk-cd>header{display:flex;align-items:center;gap:12px;min-height:44px;padding:6px 16px;border-left:5px solid var(--pc);background:linear-gradient(90deg,color-mix(in srgb,var(--pc) 55%,transparent),transparent 55%)}.pk-cd h4{font-size:18px;font-weight:800;color:var(--ink);white-space:nowrap}.pk-cd>header small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pk-cd>header em{margin-left:auto;display:flex;align-items:center;gap:6px;font-size:13px;color:var(--muted);white-space:nowrap}.pk-cd k{width:12px;height:12px;border-radius:3px;margin-left:8px}.pk-cd k.r{background:#c4333a}.pk-cd k.y{background:#a87c24}.pk-b{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;padding:14px 16px 16px}
.pk-r{display:grid;gap:14px}.pk-r.a.k3{grid-template-columns:1.05fr 1.35fr .95fr}.pk-r.a.k2{grid-template-columns:1fr 1.3fr}.pk-r.b.k3{grid-template-columns:1.2fr 1fr 1fr}.pk-r.b.k2{grid-template-columns:1fr 1fr}
.pk button{height:38px;padding:0 15px;border-radius:7px;border:1px solid var(--line,#ffffff40);background:var(--soft,#ffffff1c);color:var(--ink);font:700 14px/1 inherit;font-family:inherit;cursor:pointer;white-space:nowrap}.pk button:hover{filter:brightness(1.15)}.pk button.g{background:var(--gd);border-color:var(--gd);color:#191307;font-weight:800}
.pk-br{display:block;height:10px;border-radius:5px;overflow:hidden;background:var(--line,#ffffff1f)}.pk-br u{display:block;height:100%;border-radius:5px;background:#3cb977}.pk-br.r u{background:#ef5a5f}.pk-br.y u{background:#e0ac3f}
.pk-hero{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:16px 44px;align-items:center;padding:20px 22px 18px;border-radius:14px;overflow:hidden;color:#fff;background:repeating-linear-gradient(115deg,#ffffff0a 0 34px,transparent 34px 92px),linear-gradient(100deg,var(--pc),color-mix(in srgb,var(--pc) 60%,#0d0d10) 42%,#16141a 80%);border:1px solid #ffffff22}.pk-hero small{color:#dcd6cf}
.pk-tag{display:inline-block;background:var(--gd);color:#191307;font-weight:800;font-size:14px;padding:6px 20px 6px 14px;clip-path:polygon(0 0,100% 0,calc(100% - 10px) 100%,0 100%)}.pk-ct strong{display:block;font-size:136px;line-height:.98;font-weight:900;letter-spacing:-.06em;color:var(--gd);text-shadow:0 6px 24px #0007;padding-right:8px}
.pk-mt{display:flex;align-items:center;gap:24px;min-width:0}.pk-mt>b{white-space:nowrap;font-size:24px;font-weight:900;color:#ffffff8c}.pk-mt>div{min-width:0;display:grid;gap:6px;margin-left:8px}.pk.pk .pk-mt small{font-size:15px}.pk-mt div strong{font-size:38px;line-height:1.1;font-weight:900;letter-spacing:-.04em;word-break:keep-all}.pk-mt small b{color:#fff}
.pk-rd{width:520px;display:flex;align-items:center;gap:22px;padding:16px 20px;border-radius:12px;background:#0b0b0dcc;border:1px solid #ffffff2b}.pk-rd>div{flex:1;min-width:0;display:grid;gap:11px}.pk-rd p{display:grid;grid-template-columns:64px minmax(40px,1fr) 100px;gap:12px;align-items:center;font-size:14px}.pk-rd p em{text-align:right;font-weight:700;color:#e8e3dc;white-space:nowrap}.pk-rd .pk-br{background:#ffffff24}
.pk-ring{position:relative;flex:none;width:122px;height:122px;display:grid;place-content:center;text-align:center}.pk-ring svg{position:absolute;inset:0;transform:rotate(-90deg)}.pk-ring circle{fill:none;stroke:#ffffff26;stroke-width:9}.pk-ring .v{stroke:var(--gd);stroke-linecap:round}.pk-ring b{font-size:32px;line-height:1.1;font-weight:900}
.pk-tl{grid-column:1/-1;position:relative;height:148px;border-radius:12px;background:#0a0a0ccc;border:1px solid #ffffff1c}.pk-tl>u{position:absolute;top:69px;height:5px;border-radius:3px;background:#ffffff30}.pk-tl>u.on{background:var(--gd)}.pk-tl>div{position:absolute;top:10px;width:10.5%;transform:translateX(-50%);display:grid;justify-items:center;text-align:center}.pk-tl>div>i{font-size:14px;color:#d5d0c9;white-space:nowrap}.pk-tl span:not(.pk-cr){height:66px;display:grid;place-items:center}.pk-tl k{width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 0 0 7px #ffffff40}.pk-tl svg{width:46px;height:46px;padding:11px;border-radius:50%;background:#2a2c33;border:1px solid #ffffff50;fill:none;stroke:#fff;stroke-width:2.4}.pk-tl>div>b{max-width:100%;font-size:14px;line-height:1.25;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pk-tl em{font-size:13px;line-height:1.3;color:#d5d0c9;white-space:nowrap}.pk-tl .pk-n .pk-cr{outline:3px solid var(--gd);outline-offset:3px}.pk-tl .pk-n :is(b,em){color:#ffd77c}.pk-tl .pk-o>b{color:#ffaaa4;font-size:15px}.pk-tl .pk-W em{color:#8ff0bd;font-weight:800}.pk-tl .pk-L em{color:#ffaaa4;font-weight:800}.pk-tl .pk-D em{font-weight:800}.pk-tl .pk-t>i{color:var(--gd);font-weight:800}
.pk .pk-off{margin:0 0 0 8px;height:28px;padding:0 11px;border:1px solid #ffffff2b;border-radius:7px;background:#0007;color:#e8e3dc;font-size:13px;font-weight:600;vertical-align:top;white-space:nowrap}
.pk-td{flex:1;display:grid;grid-auto-rows:minmax(64px,1fr);gap:9px}.pk-td>div{display:flex;align-items:center;gap:14px;padding:10px 14px;border-radius:9px;border-left:4px solid #e0ac3f;background:var(--soft,#ffffff0d)}.pk-td>.l2{border-color:#ef5a5f;background:linear-gradient(90deg,#ef5a5f2b,transparent 60%),var(--soft,#ffffff0d)}.pk-td>.l0{border-color:var(--muted)}.pk-td strong{width:22px;font-size:26px;font-weight:900;color:var(--muted);text-align:center}.pk-td .l2 strong{color:var(--bad,#ff9a94)}.pk-td>div>div{flex:1;min-width:0;display:grid;gap:3px}.pk-td b{font-size:16px;line-height:1.3;font-weight:800;word-break:keep-all}.pk-ok{font-size:17px;font-weight:800;text-align:center;color:var(--ok,#4ade80)}
.pk .pt .pk-b{padding:0}.pk-pt{position:relative;flex:1;min-height:560px;overflow:hidden;color:#fff;background:repeating-linear-gradient(#1d5433 0 9.09%,#1a4b2e 9.09% 18.18%)}.pk-pt>.f{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:#ffffff38;stroke-width:.35}.pk-pt>div{position:absolute;transform:translate(-50%,-31px);width:112px;display:grid;justify-items:center;gap:2px;cursor:pointer}.pk-pt>div>span{position:relative;width:56px;height:56px;border-radius:50%;display:grid;place-items:center;background:#101215}.pk-pt>div>span>svg{position:absolute;inset:-4px;transform:rotate(-90deg);z-index:1}.pk-pt circle{fill:none;stroke:#0008;stroke-width:8}.pk-pt .v{stroke:#3cb977;stroke-linecap:round}.pk-pt .r .v{stroke:#ef5a5f}.pk-pt .y .v{stroke:#e0ac3f}.pk-pt span>em{position:absolute;z-index:2;right:-20px;top:-5px;padding:1px 6px;border-radius:7px;background:#0c0d0f;font-size:13px;font-weight:800;color:#7fe3af}.pk-pt .r span>em{color:#ff9a94}.pk-pt .y span>em{color:#ffd77c}.pk-pt>div>b{max-width:100%;padding:2px 9px;border-radius:5px;background:#0c0d0fd9;font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pk-pt>div>i{padding:1px 7px;border-radius:5px;background:#0c0d0f80;font-size:12px;font-weight:700;white-space:nowrap}.pk-pt>div>i.r{background:#c4333a}.pk-pt>div>i.y{background:#7d5b14}.pk-pt .no>span{border:2px dashed #fff9;font-size:26px;font-weight:900}
.pk .pk-f{width:100%;height:100%;margin:0;border:0;border-radius:50%;object-fit:cover;object-position:50% 0;background:none;display:grid;place-items:center}.pk .pk-f svg{position:static;inset:auto;transform:none;width:86%;height:86%}
.pk-nf{flex:1;display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;gap:11px}.pk-nf.n1{grid-template-columns:1fr}.pk-nf>:nth-child(3):last-child{grid-column:1/-1}.pk-nf>div{position:relative;min-width:0;display:flex;flex-direction:column;justify-content:end;gap:5px;padding:12px;border-radius:10px;overflow:hidden;color:#fff;cursor:pointer;background:repeating-linear-gradient(115deg,#ffffff0d 0 20px,transparent 20px 54px),linear-gradient(165deg,var(--pc),#17171a 82%)}.pk-nf>div>em{position:absolute;right:10px;top:10px;padding:3px 9px;border-radius:6px;background:#0c0a0bcc;color:#ffd77c;font-size:13px;font-weight:800}.pk-nf .pk-fb{flex:1;min-height:104px;max-height:170px;display:grid;place-items:center}.pk-nf .pk-f{width:auto;height:100%;max-height:150px;aspect-ratio:1;border-radius:0;object-fit:contain}.pk-nf b{font-size:18px;font-weight:900;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pk-nf small{display:flex;align-items:center;gap:6px;color:#e2ddd6;white-space:nowrap;overflow:hidden}.pk-dt{display:flex;gap:4px}.pk-dt u{flex:1;height:5px;border-radius:3px;background:#ffffff2e}.pk-dt .on{background:var(--gd)}
.pk-ls{display:flex;align-items:center;gap:26px}.pk-ls>div:first-child{display:grid;gap:4px;white-space:nowrap}.pk-ls strong{font-size:58px;line-height:1;font-weight:900;letter-spacing:-.05em}.pk-ls s{font-size:24px;margin-left:3px}.pk-ls>.r{flex:1;min-width:0;display:grid;gap:9px;padding-left:24px;border-left:1px solid var(--line,#ffffff24)}.pk-ls p,.pk-q{font-size:18px;line-height:1.35;font-weight:800;word-break:keep-all}.pk-hi{color:var(--warn,#f2b632)}.pk-ls .r>div{display:grid;grid-template-columns:72px 1fr;gap:3px 12px;align-items:center}.pk-ls .r>div>b{grid-row:span 2;font-size:14px}.pk-ls .r p .pk-hi{display:inline;font-size:inherit;font-weight:inherit}.pk-ls .r div>span{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:800}.pk-ls .r i{height:13px;border-radius:3px;background:#3cb977}.pk-ls .r i.r{background:#ef5a5f}.pk-ls .r .w{color:var(--muted);font-weight:600}.pk-ls .r .w i{background:var(--muted);height:9px;opacity:.6}
.pk-ml{display:grid;gap:12px}.pk-ml>div{display:flex;align-items:center;gap:14px}.pk-ml .pk-fb{flex:none;width:50px;height:50px;border-radius:50%;overflow:hidden;background:var(--soft,#26262b);display:grid;place-items:center}.pk-ml>div>div{flex:1;min-width:0;display:grid;gap:7px}.pk-ml b{font-size:15px;font-weight:800}.pk-ml strong{font-size:30px;font-weight:900;color:var(--warn,#f2b632)}.pk-ml s{font-size:14px;margin-left:2px}
.pk-ax{position:relative;height:8px;border-radius:4px;margin:44px 18px 14px;background:var(--line,#ffffff26)}.pk-ax>u{position:absolute;top:0;bottom:0;border-radius:4px;background:var(--gd)}.pk-ax>b{position:absolute;top:50%;transform:translate(-50%,-50%);min-width:34px;height:34px;line-height:34px;text-align:center;border-radius:17px;font-size:17px;font-weight:900;background:#6a6f7c;color:#fff}.pk-ax>.m{background:#c4333a}.pk-ax i{position:absolute;left:50%;bottom:calc(100% + 2px);transform:translateX(-50%);font-size:13px;line-height:1.3;font-weight:700;color:var(--muted);white-space:nowrap}.pk-bt{display:flex;gap:9px;margin-top:14px}
@container pk (max-width:1720px){.pk-ct strong{font-size:112px}.pk-mt div strong{font-size:30px}.pk-hero{gap:14px 28px}.pk-rd{width:440px;gap:16px;padding:14px 16px}.pk-ring{width:104px;height:104px}.pk-ring b{font-size:27px}}
@container pk (max-width:1450px){.pk-mt{gap:14px}.pk-mt>.pk-cr{width:76px!important;height:76px!important;font-size:22px!important}.pk-mt div strong{font-size:24px}.pk.pk .pk-mt small{font-size:13px}.pk-ct strong{font-size:88px}.pk-rd{width:380px}.pk-r.a.k3{grid-template-columns:1fr 1.2fr}.pk-r.a.k3>:last-child{grid-column:1/-1}.pk-nf>:nth-child(3):last-child{grid-column:auto}.pk-r.a.k3 .pk-nf{grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}.pk-r.b.k3{grid-template-columns:1fr 1fr}.pk-r.b.k3>:first-child{grid-column:1/-1}.pk-tl .pk-cr{width:40px!important;height:40px!important}.pk-tl .pk-o .pk-cr{width:54px!important;height:54px!important}}
@container pk (max-width:1080px){.pk-hero{grid-template-columns:auto minmax(0,1fr)}.pk-rd{grid-column:1/-1;width:auto}.pk-pt>div{width:92px}.pk-pt>div>span{width:52px;height:52px}.pk-td strong{display:none}.pk-tl em{font-size:12px}}
@container pk (max-width:760px){.pk .pk-r.pk-r{grid-template-columns:minmax(0,1fr)}.pk .pk-r>*{grid-column:auto!important}.pk-hero{grid-template-columns:minmax(0,1fr)}}
/* own-shell-pre-v1: 깔끔 화이트와 감독 수첩의 시즌 전 홈. 방송 그래픽 대신 테마의 종이색과 먹색 */
body.own-shell .pk{--gd:#0066cc;--pkp:#f5f5f7;--pkc:#fff;--pkl:transparent;--pkm:#5c5c63;--pkt:#dcdce1;--pkr:18px}
html[data-uiskin="claude-note"] body.own-shell .pk{--gd:#1f3a93;--pkp:#fffef8;--pkc:#f4eedd;--pkl:#ddd0b4;--pkm:#5f5747;--pkt:#e2d8bf;--pkr:5px}
body.own-shell .pk .pk-hero{color:#1d1d1f;background:var(--pkp);border-color:var(--pkl);border-radius:var(--pkr)}
body.own-shell .pk :is(.pk-hero small,.pk-mt>b,.pk-tl>div>i,.pk-rd p em){color:var(--pkm)}
body.own-shell .pk .pk-mt small b{color:#1d1d1f}
body.own-shell .pk .pk-ct strong{color:#1d1d1f;text-shadow:none}
body.own-shell .pk .pk-tag{color:#fff}
body.own-shell .pk .pk-off{background:var(--pkc);border-color:var(--pkt);color:#1d1d1f}
body.own-shell .pk :is(.pk-rd,.pk-tl){background:var(--pkc);border-color:transparent;border-radius:calc(var(--pkr)*.7)}
body.own-shell .pk :is(.pk-rd .pk-br,.pk-tl>u:not(.on)){background:var(--pkt)}
body.own-shell .pk .pk-ring circle:not(.v){stroke:var(--pkt)}
body.own-shell .pk .pk-tl k{background:var(--gd);box-shadow:0 0 0 7px color-mix(in srgb,var(--gd) 22%,transparent)}
body.own-shell .pk .pk-cd>header{background:none;border-left-color:transparent}
body.own-shell .pk .pk-nf>div{color:#1d1d1f;background:var(--pkc)}
body.own-shell .pk .pk-nf>div>em{background:#1d1d1f;color:#fff}
body.own-shell .pk :is(.pk-tl em,.pk-nf small){color:var(--pkm)}
body.own-shell .pk .pk-tl .pk-n :is(b,em){color:var(--gd)}
body.own-shell .pk .pk-tl .pk-W em{color:#00694c}
body.own-shell .pk .pk-tl :is(.pk-o>b,.pk-L em){color:#b3261e}
body.own-shell .pk .pk-dt u:not(.on){background:var(--pkt)}
body.own-shell .pk button.g{color:#fff}
html[data-uiskin="claude-white"] body.own-shell .pk{margin-top:16px}
@media (prefers-reduced-motion:no-preference){.pk.go .pk-ct strong{animation:pk-pop .6s backwards cubic-bezier(.2,1.3,.4,1)}.pk.go .pk-tl>u.on{animation:pk-w .9s .2s backwards}.pk.go .pk-ring .v{animation:pk-r 1s .2s backwards}.pk.go .pk-pt>div{animation:pk-f .4s .25s backwards}}
@keyframes pk-pop{from{opacity:0;transform:scale(.7)}}@keyframes pk-w{from{width:0}}@keyframes pk-r{from{stroke-dasharray:0 300}}@keyframes pk-f{from{opacity:0}}
`;
    document.head.appendChild(c);
  }
  Y.mods.prshome = { home: home };
})();
