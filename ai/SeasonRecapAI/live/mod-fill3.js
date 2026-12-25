/* 야고비 · 비어 있던 세 화면 (fill3-v1, jacob 12-24 시안 6·7·8)
 * rival(d,t): under the rival cards → every meeting, our men who hurt them, the table line, why the last one ended so, goal times.
 * cmp(d,M,H,L): 선수 비교 with nobody picked → the first pair of L is already compared, the others are one press away.
 * diary(d): a month calendar on top of the diary, last year around now, and the firsts of this season.
 * Read-only: match log, match records, per-game ratings, table and fixtures. A box without data is left out. Nothing runs in a match.
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.mods || Y.mods.fill3) return;
  var RES = { W: '승', D: '무', L: '패' };
  function esc(s) { return Y.esc(s == null ? '' : s); }
  function D10(x) { return String(x || '').slice(0, 10); }
  function nm(n) { return String(Y.cleanName ? Y.cleanName(n || '') : n || '').replace(/\s+/g, '').toLowerCase(); }
  function same(a, b) { a = nm(a); b = nm(b); return !!a && !!b && (a === b || a.indexOf(b) >= 0 || b.indexOf(a) >= 0); }
  function last(n) { return Y.lastName(Y.cleanName(n || '')); }
  function sum(a, f) { return a.reduce(function (s, x) { return s + (+f(x) || 0); }, 0); }
  function wdl(L) { var r = { W: 0, D: 0, L: 0 }; L.forEach(function (g) { if (g.res in r) r[g.res]++; }); return r.W + '승 ' + r.D + '무 ' + r.L + '패'; }
  function box(h, small, body, cls) { return '<section class="f3-b' + (cls ? ' ' + cls : '') + '"><h4>' + h + (small ? '<small>' + small + '</small>' : '') + '</h4>' + body + '</section>'; }
  function li(rows) { return '<div class="f3-li">' + rows.map(function (r) { return '<div><b>' + r[0] + '</b><span>' + r[1] + '</span></div>'; }).join('') + '</div>'; }
  function log(d) { var L = []; try { L = Y.recordMatches(d) || []; } catch (e) { } return L.filter(function (m) { return m && m.date && RES[m.res] && !Y.isFriendlyComp(m.comp); }); }
  function records(d) { try { return (Y.mcStore(d).list || []).filter(function (r) { return r && r.date && r.hs != null && !Y.isFriendlyComp(r.comp); }); } catch (e) { return []; } }
  function mine(d, r) { return r.mineHome != null ? !!r.mineHome : same(r.home, d.club); }

  // ── 라이벌 ──
  function rival(d, t) {
    css(); if (!t) return '';
    var G = log(d).filter(function (m) { return m.opp && same(m.opp, t) && (!m.club || m.club === d.club); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var R = records(d).filter(function (r) { var h = mine(d, r); return same(h ? r.away : r.home, t) && same(h ? r.home : r.away, d.club); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var out = [];
    if (G.length) out.push(box(esc(t) + ', 지금까지 모든 맞대결', wdl(G), '<div class="f3-gm">' + G.slice(-10).map(function (m) {
      return '<div title="' + esc(Y.ymd(m.date) + ' · ' + (m.comp || '')) + '"><b class="' + m.res + '">' + m.gf + '-' + m.ga + '</b>' + esc(D10(m.date).slice(2, 7).replace('-', '.')) + '<br>' + (m.home ? '홈' : '원정') + '</div>'; }).join('') + '</div><p class="f3-n">' + (G.length > 1 ? '왼쪽이 옛날, 오른쪽이 최근이에요. ' : '') + (G.length > 10 ? '최근 10경기만 보여요. ' : '') + (G.length > 1 ? '모두 ' : '') + sum(G, function (m) { return m.gf; }) + '골 넣고 ' + sum(G, function (m) { return m.ga; }) + '골 내줬어요.</p>', G.length > 5 ? 'w' : ''));
    var men = strong(d, R); if (men) out.push(men);
    var tb = table(d, t); if (tb) out.push(tb);
    var nr = near(d, t); if (nr) out.push(nr);
    var L = R[R.length - 1]; if (L) out.push(lastWhy(d, L));
    var gt = goalTimes(d, R); if (gt) out.push(gt);
    return out.length ? '<div class="f3">' + out.join('') + '</div>' : '';
  }
  function strong(d, R) {
    var us = {}, foe = {};
    R.forEach(function (r) { var h = mine(d, r), seen = {};
      ((h ? r.hMen : r.aMen) || []).forEach(function (m) { if (!m || !m.name || !(m.rating > 0) || seen[nm(m.name)]) return; seen[nm(m.name)] = 1; var o = us[nm(m.name)] = us[nm(m.name)] || { n: m.name, c: 0, g: 0, a: 0, r: 0 }; o.c++; o.g += +m.goals || 0; o.a += +m.assists || 0; o.r += +m.rating; });
      ((h ? r.aMen : r.hMen) || []).forEach(function (m) { if (m && m.name && +m.goals) { var o = foe[nm(m.name)] = foe[nm(m.name)] || { n: m.name, g: 0 }; o.g += +m.goals; } }); });
    var here = {}; (d.squad || []).forEach(function (p) { here[nm(p.name)] = 1; });
    var L = Object.keys(us).filter(function (k) { return here[k] && (us[k].g + us[k].a > 0 || us[k].c > 1); }).map(function (k) { return us[k]; })
      .sort(function (a, b) { return (b.g * 3 + b.a * 2) - (a.g * 3 + a.a * 2) || b.r / b.c - a.r / a.c; }).slice(0, 4);
    var F = Object.keys(foe).map(function (k) { return foe[k]; }).sort(function (a, b) { return b.g - a.g; })[0];
    if (!L.length) return '';
    return box('이 팀에 강한 우리 선수', '오른쪽은 맞대결 평균 평점', li(L.map(function (o) { return [esc(o.n), o.c + '경기' + (o.g ? ' ' + o.g + '골' : '') + (o.a ? ' ' + o.a + '도움' : '') + ' · <b>' + (o.r / o.c).toFixed(2) + '</b>']; })
      .concat(F ? [['<i>가장 많이 넣은 상대</i>', esc(F.n) + ' ' + F.g + '골']] : [])));
  }
  function table(d, t) {
    var P = ((d.chart && d.chart.rounds) || []).filter(function (r) { return r && r.pos > 0; }).slice(-10).map(function (r) { return +r.pos; }), T = d.table || [];
    var me = T.filter(function (r) { return r.mine; })[0], op = T.filter(function (r) { return same(r.team, t); })[0]; if (!me || !op || P.length < 3 || !(op.pos > 0)) return '';
    P[P.length - 1] = +me.pos;
    var W = 330, H = 150, n = P.length, hi = Math.max.apply(null, P.concat(+op.pos)), lo = Math.min.apply(null, P.concat(+op.pos)), sp = Math.max(1, hi - lo);
    var X = function (i) { return 8 + i * (W - 84) / (n - 1); }, V = function (p) { return 22 + (p - lo) / sp * (H - 62); }, yo = V(+op.pos), ym = V(P[n - 1]);
    var lo2 = Math.abs(yo - ym) < 18 ? (yo >= ym ? ym + 18 : ym - 18) : yo, gap = +op.pos - +me.pos, pt = Math.abs((+me.points || 0) - (+op.points || 0));
    return box('이번 시즌 순위 싸움', '지금은 우리가 ' + Math.abs(gap) + '계단 ' + (gap > 0 ? '위' : '아래') + ' · 승점 ' + pt + '점 차', '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="우리 ' + me.pos + '위, 상대 ' + op.pos + '위">'
      + '<path class="t" d="M8 ' + yo.toFixed(1) + 'H' + X(n - 1).toFixed(1) + '"/><polyline class="u" points="' + P.map(function (p, i) { return X(i).toFixed(1) + ',' + V(p).toFixed(1); }).join(' ') + '"/><circle class="u" cx="' + X(n - 1).toFixed(1) + '" cy="' + ym.toFixed(1) + '" r="5"/>'
      + '<text class="u" x="' + (X(n - 1) + 11).toFixed(1) + '" y="' + (ym + 5).toFixed(1) + '">우리 ' + me.pos + '위</text><text class="t" x="' + (X(n - 1) + 11).toFixed(1) + '" y="' + (lo2 + 5).toFixed(1) + '">상대 ' + op.pos + '위</text><text x="8" y="' + (H - 6) + '">우리 최근 ' + n + '라운드 · 점선은 상대의 지금 순위</text></svg>');
  }
  // the league table between the two of us, one neighbour on each side (at most nine rows)
  function near(d, t) {
    var T = (d.table || []).filter(function (r) { return r && r.pos > 0; }).sort(function (a, b) { return a.pos - b.pos; }), i = T.findIndex(function (r) { return r.mine; }), j = T.findIndex(function (r) { return same(r.team, t); });
    if (i < 0 || j < 0 || i === j) return '';
    var lo = Math.max(0, Math.min(i, j) - 1), S = T.slice(lo, Math.max(i, j) + 2), cut = S.length > 9; if (cut) S = S.filter(function (r) { return Math.min(Math.abs(r.pos - T[i].pos), Math.abs(r.pos - T[j].pos)) <= 1; });
    return box('두 팀 사이 순위표', '승점 · 득실차', '<div class="f3-nr">' + S.map(function (r, k) { var c = r === T[i] ? 'u' : r === T[j] ? 't' : '';
      return (k && r.pos - S[k - 1].pos > 1 ? '<em>⋯</em>' : '') + '<div class="' + c + '"><i>' + r.pos + '</i>' + '<img src="' + esc(Y.logoSrc(r.logo, r.team)) + '" alt="" onerror="this.style.visibility=\'hidden\'">' + '<b>' + esc(r.team) + '</b><span>' + (+r.points || 0) + '</span><small>' + (r.gd > 0 ? '+' : '') + (+r.gd || 0) + '</small></div>'; }).join('') + '</div>');
  }
  var whySeq = 0;
  function lastWhy(d, r) {
    var h = mine(d, r), gf = h ? r.hs : r.as, ga = h ? r.as : r.hs, opp = h ? r.away : r.home, res = gf > ga ? 'W' : gf < ga ? 'L' : 'D', id = 'f3w' + (++whySeq);
    var line = function () { var m = Y.mods.match642, w = null; try { w = m && m.whyLine ? m.whyLine(d, D10(r.date), opp) : null; } catch (e) { } return w && w.html; };
    var got = line(), none = '슈팅 기록이 없는 경기라 까닭은 알 수 없어요.';
    if (!got && !Y.mods.match642) Y.loadMod('match642', function () { var el = document.getElementById(id); if (el) el.innerHTML = line() || none; });
    return box('지난 맞대결, ' + ({ W: '왜 이겼지?', D: '왜 비겼지?', L: '왜 졌지?' })[res], '', '<p class="f3-why" id="' + id + '">' + (got || (Y.mods.match642 ? none : '경기 기록을 읽고 있어요.')) + '</p><p class="f3-n">' + esc(Y.ymd(r.date)) + ' · ' + (h ? '홈' : '원정') + ' ' + gf + '-' + ga + '</p><button type="button" class="f3-go" data-f3game="' + esc(r.id || [r.date, r.home, r.away].join('|')) + '">경기 분석에서 보기 ›</button>', 'y');
  }
  function goalTimes(d, R) {
    var q = [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], n = 0;
    R.forEach(function (r) { var h = mine(d, r); (r.ev || []).forEach(function (e) { var t = e && (e.k === 'goal' || e.k === 'og') ? parseInt(e.t, 10) : NaN; if (!(t >= 0)) return; q[Math.max(0, Math.min(5, Math.ceil(t / 15) - 1))][!!e.home === h ? 0 : 1]++; n++; }); });
    if (n < 2) return ''; var mx = Math.max.apply(null, q.map(function (v) { return Math.max(v[0], v[1]); }));
    return box('골이 나온 시간', '<i class="u"></i>우리 <i class="t"></i>상대 · 분', '<div class="f3-gt">' + q.map(function (v, i) { return '<div><div>' + v.map(function (c, k) { return '<span class="' + (k ? 't' : 'u') + '"><b>' + (c || '') + '</b><i style="height:' + (c ? Math.round(c / mx * 74) : 2) + 'px"></i></span>'; }).join('') + '</div><small>' + (i * 15 + (i ? 1 : 0)) + '~' + (i * 15 + 15) + '</small></div>'; }).join('') + '</div>');
  }

  // ── 선수 비교 ──
  // own men: rating, goals and assists of the season; the rest is counted from the match records Yagobi kept (a game he played)
  var ROWS = { rating: ['평점', 2], g90: ['90분당 골', 2], a90: ['90분당 도움', 2], sh: ['경기당 슈팅', 1], kp: ['경기당 키패스', 1], tk: ['경기당 태클', 1], it: ['경기당 가로채기', 1], sv: ['경기당 선방', 1], aer: ['공중볼 성공률', 0, '%'], pas: ['패스 성공률', 0, '%'], minutes: ['뛴 시간', 0, '분'] };
  var BY = { GK: ['rating', 'sv', 'pas', 'minutes'], CB: ['rating', 'tk', 'it', 'aer', 'pas', 'minutes'], FB: ['rating', 'tk', 'it', 'kp', 'a90', 'pas', 'minutes'], DM: ['rating', 'tk', 'it', 'pas', 'kp', 'minutes'],
    CM: ['rating', 'kp', 'a90', 'g90', 'pas', 'tk', 'minutes'], AM: ['rating', 'g90', 'a90', 'sh', 'kp', 'minutes'], W: ['rating', 'g90', 'a90', 'sh', 'kp', 'minutes'], ST: ['rating', 'g90', 'a90', 'sh', 'kp', 'aer', 'minutes'] };
  // the ten FM attributes that matter for the place, as FM shows them on the player page
  var AT = { GK: 'Reflexes Handling OneOnOnes AerialReach CommandOfArea Kicking Positioning Concentration Agility Decisions', CB: 'Marking Tackling Positioning Heading JumpingReach Strength Pace Anticipation Composure Passing',
    FB: 'Pace Acceleration Stamina Tackling Marking Positioning Crossing Passing WorkRate Technique', DM: 'Tackling Positioning Anticipation Decisions Passing Composure WorkRate Stamina Strength FirstTouch', CM: 'Passing FirstTouch Vision Decisions Technique WorkRate Stamina Tackling Composure LongShots',
    AM: 'Vision Passing Technique FirstTouch Dribbling Flair Composure Acceleration Finishing LongShots', W: 'Pace Acceleration Dribbling Crossing Technique Flair FirstTouch Finishing Stamina WorkRate', ST: 'Finishing Composure Movement Anticipation FirstTouch Heading Pace Acceleration Strength Dribbling' };
  function attrs(o, na, nb) {
    var x = (o.a.raw || {}).attrs, y = (o.b.raw || {}).attrs; if (!x || !y) return '';
    var K = (AT[o.g] || AT.CM).split(' ').filter(function (k) { return x[k] > 0 && y[k] > 0; }); if (K.length < 5) return '';
    var ua = K.filter(function (k) { return x[k] > y[k]; }).length, ub = K.filter(function (k) { return y[k] > x[k]; }).length;
    return box('이 자리에 중요한 능력치', '<i class="u"></i>' + na + ' ' + ua + '개 앞섬 <i class="t"></i>' + nb + ' ' + ub + '개 앞섬', '<div class="f3-at">' + K.map(function (k) { return '<div class="f3-cr"><b class="' + (x[k] > y[k] ? 'w' : '') + '">' + x[k] + '</b><u class="l"><i class="u" style="width:' + x[k] * 5 + '%"></i></u><span>' + esc(Y.attrKo(k)) + '</span><u><i class="t" style="width:' + y[k] * 5 + '%"></i></u><b class="' + (y[k] > x[k] ? 'w' : '') + '">' + y[k] + '</b></div>'; }).join('') + '</div>', 'w');
  }
  function state(o, na, nb) {
    var x = o.a.raw || {}, y = o.b.raw || {}, one = function (n, f) { var p = f(x), q = f(y); return p && q ? '<tr><th>' + n + '</th><td>' + esc(p) + '</td><td>' + esc(q) + '</td></tr>' : ''; }, pc = function (k) { return function (p) { return p[k] > 0 ? Math.round(p[k]) + '%' : ''; }; };
    var h = one('계약 끝', function (p) { return p.contract ? D10(p.contract).slice(0, 7).replace('-', '.') : ''; }) + one('주급', function (p) { return p.wageShown ? p.wageText : ''; }) + one('체력', pc('cond')) + one('경기 감각', pc('sharp')) + one('뛸 수 있는 자리', function (p) { return p.poss || p.pos; }) + one('쓰는 발', function (p) { return String(p.foot || '').replace(/ 사용$/, ''); });
    return h ? box('계약과 몸 상태', '', '<table class="f3-st"><tr><td></td><th>' + na + '</th><th>' + nb + '</th></tr>' + h + '</table>') : '';
  }
  function facts(d, p) {
    var o = { n: 0, sh: 0, kp: 0, tk: 0, it: 0, sv: 0, a: 0, ao: 0, p: 0, po: 0 }, q = p.raw || {}, mn = +p.minutes || 0;
    records(d).forEach(function (r) { if (d.season && r.season && r.season !== d.season) return; var h = mine(d, r), m = ((h ? r.hMen : r.aMen) || []).filter(function (x) { return x && x.name && (q.id != null && x.id != null ? x.id === q.id : nm(x.name) === nm(p.name)); })[0];
      if (!m || !(m.rating > 0)) return; o.n++; o.sh += +m.shots || 0; o.kp += +m.keyPasses || 0; o.tk += +m.tackles || 0; o.it += +m.interceptions || 0; o.sv += +m.saves || 0; o.a += +m.aerial || 0; o.ao += +m.aerialOk || 0; o.p += +m.passes || 0; o.po += +m.passesOk || 0; });
    var per = function (v) { return o.n >= 3 ? v / o.n : null; };
    return { n: o.n, rating: p.rating, minutes: p.minutes, g90: mn >= 300 ? (+q.goals || 0) * 90 / mn : null, a90: mn >= 300 ? (+q.assists || 0) * 90 / mn : null, sh: per(o.sh), kp: per(o.kp), tk: per(o.tk), it: per(o.it), sv: per(o.sv), aer: o.a >= 10 ? o.ao * 100 / o.a : null, pas: o.p >= 60 && o.po ? o.po * 100 / o.p : null };
  }
  function perf(d, p) {
    var G = []; try { G = Y.perfAll(d).games || []; } catch (e) { }
    return G.map(function (g) { var x = (g.ps || []).filter(function (q) { return q && (p.raw && p.raw.id != null && q.id != null ? q.id === p.raw.id : nm(q.n) === nm(p.name)); })[0]; return { g: g, m: x ? +x.m || 0 : 0, r: x && x.r > 0 ? +x.r : null }; });
  }
  function cmp(d, M, H, L) {
    css(); var o = L[0]; if (!o) return '';
    var a = o.a, b = o.b, ko = function (g) { return (H.SC_GKO || {})[g] || g; }, A = perf(d, a), B = perf(d, b), num = H.num, fa = facts(d, a), fb = facts(d, b);
    var rows = (BY[o.g] || BY.CM).map(function (k) { var x = fa[k], y = fb[k], R = ROWS[k]; if (x == null || y == null || !isFinite(x) || !isFinite(y) || !(+x || +y)) return null; x = +x; y = +y;
      return { k: k, n: R[0], x: x, y: y, tx: num(x, R[1]) + (R[2] || ''), ty: num(y, R[1]) + (R[2] || ''), mx: Math.max(x, y) || 1, lo: k === 'rating' ? 5.5 : 0 }; }).filter(Boolean);
    var gap = function (r) { return (r.x - r.y) / (r.k === 'rating' ? 1 : r.mx); }, big = rows.filter(function (r) { return r.k !== 'minutes' && Math.abs(gap(r)) >= (r.k === 'rating' ? .1 : .08); }).sort(function (p, q) { return Math.abs(gap(q)) - Math.abs(gap(p)); });
    var na = '<b class="f3-ca">' + esc(H.lastName(a.name)) + '</b>', nb = '<b>' + esc(H.lastName(b.name)) + '</b>', ua = big.filter(function (r) { return r.x > r.y; }), ub = big.filter(function (r) { return r.y > r.x; }), two = function (R) { return R.slice(0, 2).map(function (r) { return r.n; }).join(', '); };
    var jo = function (s, p, x, y) { return s + Y.jos(H.lastName(p.name), x, y).slice(H.lastName(p.name).length); };
    var say = !big.length ? '두 선수 기록이 거의 같아요.' : !ub.length ? jo(na, a, '이', '가') + ' ' + two(ua) + '에서 앞서요. 나머지는 비슷해요.' : !ua.length ? jo(nb, b, '이', '가') + ' ' + two(ub) + '에서 앞서요. 나머지는 비슷해요.' : jo(na, a, '은', '는') + ' ' + two(ua) + '에서, ' + jo(nb, b, '은', '는') + ' ' + two(ub) + '에서 앞서요.';
    var few = [a, b].filter(function (p) { return (p.minutes || 0) < 450; })[0]; if (few) say += ' ' + esc(Y.jos(H.lastName(few.name), '은', '는')) + ' 아직 뛴 시간이 적어요.';
    var w = function (r, v) { return Math.max(3, Math.min(100, (v - r.lo) / ((r.k === 'rating' ? 8.5 : r.mx) - r.lo) * 100)).toFixed(0); };
    var f5 = function (P) { var q = P.filter(function (x) { return x.r; }).slice(0, 5).reverse(); return q.length ? '<div class="f3-f5"><small>최근 ' + q.length + '경기</small>' + q.map(function (x) { return '<i title="' + esc(Y.md(x.g.date) + ' ' + x.g.opp) + '">' + x.r.toFixed(1) + '</i>'; }).join('') + '</div>' : ''; };
    var who = function (p, P, c) { return '<div class="' + c + '">' + H.scFace(p, 'face') + '<div><b>' + esc(p.name) + '</b><small>' + esc(ko(o.g)) + (p.age ? ' · ' + p.age + '세' : '') + '</small>' + f5(P) + '</div></div>'; };
    var main = '<section class="f3-b w"><div class="f3-who">' + who(a, A, 'a') + '<em>VS</em>' + who(b, B, 'b') + '</div><p class="f3-say">' + say + '</p>'
      + rows.map(function (r) { return '<div class="f3-cr"><b class="' + (r.x > r.y ? 'w' : '') + '">' + r.tx + '</b><u class="l"><i class="u" style="width:' + w(r, r.x) + '%"></i></u><span>' + r.n + '</span><u><i class="t" style="width:' + w(r, r.y) + '%"></i></u><b class="' + (r.y > r.x ? 'w' : '') + '">' + r.ty + '</b></div>'; }).join('')
      + '<button type="button" class="f3-go" data-cmppair="' + esc(a.key + '|' + b.key) + '">능력치와 전술 자리까지 자세히 비교 ›</button></section>';
    var oth = L.length > 1 ? box('다른 자리도 비교해 보기', '누르면 자세히 비교해요', '<div class="f3-ot">' + L.slice(1).map(function (q) { return '<button type="button" data-cmppair="' + esc(q.a.key + '|' + q.b.key) + '"><small>' + esc(ko(q.g)) + '</small><b>' + esc(H.lastName(q.a.name)) + '</b><i>대</i><b>' + esc(H.lastName(q.b.name)) + '</b><span>' + (q.a.rating && q.b.rating ? '평점 ' + num(q.a.rating, 2) + ' · ' + num(q.b.rating, 2) : '') + '</span></button>'; }).join('') + '</div>') : '';
    return '<div class="f3 f3-cp">' + main + oth + '</div>' + (function (x, y) { return x || y ? '<div class="f3">' + x + y + '</div>' : ''; })(lines(A, B, H.lastName(a.name), H.lastName(b.name)), together(A, B, H.lastName(a.name), H.lastName(b.name)))
      + (function (x, y) { return x || y ? '<div class="f3">' + x + y + '</div>' : ''; })(attrs(o, esc(H.lastName(a.name)), esc(H.lastName(b.name))), state(o, esc(H.lastName(a.name)), esc(H.lastName(b.name))));
  }
  function lines(A, B, na, nb) {
    var n = Math.min(10, A.length), a = A.slice(0, n).reverse(), b = B.slice(0, n).reverse(), all = a.concat(b).filter(function (x) { return x.r; }).map(function (x) { return x.r; });
    if (a.filter(function (x) { return x.r; }).length < 2 || b.filter(function (x) { return x.r; }).length < 2) return '';
    var W = 760, H = 180, lo = Math.floor(Math.min.apply(null, all) * 2) / 2, hi = Math.ceil(Math.max.apply(null, all) * 2) / 2, X = function (i) { return 34 + i * (W - 60) / (n - 1); }, V = function (r) { return 14 + (hi - r) / Math.max(.5, hi - lo) * (H - 50); };
    var ln = function (P, c) { var p = '', pen = 0; P.forEach(function (x, i) { if (!x.r) { pen = 0; return; } p += (pen ? 'L' : 'M') + X(i).toFixed(1) + ' ' + V(x.r).toFixed(1); pen = 1; }); return '<path class="' + c + '" d="' + p + '"/>' + P.map(function (x, i) { return x.r ? '<circle class="' + c + '" cx="' + X(i).toFixed(1) + '" cy="' + V(x.r).toFixed(1) + '" r="4.5"><title>' + esc(Y.md(x.g.date) + ' ' + x.g.opp + ' · 평점 ' + x.r.toFixed(1)) + '</title></circle>' : ''; }).join(''); };
    return box('최근 ' + n + '경기 평점', '<i class="u"></i>' + esc(na) + ' <i class="t"></i>' + esc(nb) + ' · 끊긴 곳은 안 뛴 경기', '<svg class="ln" viewBox="0 0 ' + W + ' ' + H + '">' + [hi, (hi + lo) / 2, lo].map(function (r) { return '<path class="g" d="M34 ' + V(r).toFixed(1) + 'H' + (W - 20) + '"/><text x="0" y="' + (V(r) + 4).toFixed(1) + '">' + r.toFixed(1) + '</text>'; }).join('') + ln(b, 't') + ln(a, 'u') + '<text x="34" y="' + (H - 6) + '">' + n + '경기 전</text><text x="' + (W - 20) + '" y="' + (H - 6) + '" text-anchor="end">지난 경기</text></svg>', 'w');
  }
  function md2(L) { return (sum(L, function (v) { return v; }) / L.length).toFixed(2); }
  function together(A, B, na, nb) {
    var on = [], off = [], ra = [], rb = []; A.forEach(function (x, i) { var y = B[i]; if (!RES[x.g.res]) return; if (x.m > 0 && y.m > 0) { on.push(x.g); if (x.r) ra.push(x.r); if (y.r) rb.push(y.r); } else if (x.m > 0 || y.m > 0) off.push(x.g); });
    if (!on.length) return ''; var av = function (L) { return (sum(L, function (g) { return g.gf; }) / L.length).toFixed(1); }, ag = function (L) { return (sum(L, function (g) { return g.ga; }) / L.length).toFixed(1); };
    return box('둘이 함께 뛴 경기', '이번 시즌', '<p class="f3-big">' + on.length + '경기 ' + wdl(on) + '</p>' + li([['함께일 때', '경기당 ' + av(on) + '골 넣고 ' + ag(on) + '골 내줌']].concat(off.length > 1 ? [['한 명만 뛰었을 때', '경기당 ' + av(off) + '골 넣고 ' + ag(off) + '골 내줌']] : []).concat([['함께일 때 무실점', on.filter(function (g) { return +g.ga === 0; }).length + '경기']], ra.length && rb.length ? [['함께일 때 평점', esc(na) + ' ' + md2(ra) + ' · ' + esc(nb) + ' ' + md2(rb)]] : [])));
  }

  // ── 다이어리 ──
  function diary(d) {
    css(); var now = D10(d.gameDate); if (!/^\d{4}-\d\d-\d\d$/.test(now)) return '';
    var E = Y.loadJson(Y.saveKey(d, 'diary'), []).filter(function (e) { return e && /^\d{4}-\d\d-\d\d/.test(e.date || ''); }), G = {}, X = {}, T = {}, all = log(d);
    all.forEach(function (m) { G[D10(m.date)] = m; });
    E.forEach(function (e) { var k = D10(e.date); if (e.kind === 'match' || k > now) return; (T[k] = T[k] || []).push(e); });
    (d.next || []).forEach(function (g) { var k = D10(g && g.date); if (k >= now && g.opp && !G[k]) X[k] = g; });
    var S = all.filter(function (m) { return !d.season || !m.season || m.season === d.season; }), ks = S.map(function (m) { return D10(m.date); }).concat(Object.keys(X), Object.keys(T), now).map(function (k) { return k.slice(0, 7); }).sort();
    var lo = ks[0], hi = ks[ks.length - 1], mo = Y.state.f3Mon; if (!mo || mo < lo || mo > hi) mo = now.slice(0, 7);
    var y = +mo.slice(0, 4), m0 = +mo.slice(5), f = (new Date(Date.UTC(y, m0 - 1, 1)).getUTCDay() + 6) % 7, n = new Date(Date.UTC(y, m0, 0)).getUTCDate(), cells = '', L = [], i;
    for (i = 0; i < f; i++) cells += '<div class="o"></div>';
    for (i = 1; i <= n; i++) { var k = mo + '-' + ('0' + i).slice(-2), g = G[k], x = X[k], t = T[k], td = k === now ? ' now' : '';
      if (g) { L.push(g); cells += '<button type="button" class="' + g.res + td + '" data-f3day="' + k + '" title="' + esc((g.home ? '홈 ' : '원정 ') + g.opp + ' ' + g.gf + '-' + g.ga + ' ' + RES[g.res] + (t ? ' · ' + t[0].title : '')) + '"><span>' + i + '</span><b>' + esc(g.opp) + '</b><em>' + g.gf + '-' + g.ga + '</em></button>'; }
      else if (x) cells += '<div class="N' + td + '" title="' + esc(x.comp || '') + '"><span>' + i + '</span><b>' + esc(x.opp) + '</b><em>' + (x.home ? '홈' : '원정') + '</em></div>';
      else cells += '<div class="' + (t ? 'E' : '') + td + '"' + (t ? ' title="' + esc(t.map(function (e) { return e.title; }).join(' · ')) + '"' : '') + '><span>' + i + '</span>' + (t ? '<b>' + esc(t[0].title || t[0].text || '메모') + '</b>' + (t.length > 1 ? '<em>+' + (t.length - 1) + '</em>' : '') : '') + '</div>'; }
    for (i = (f + n) % 7; i && i < 7; i++) cells += '<div class="o"></div>';
    var step = function (s) { var q = y * 12 + m0 - 1 + s, r = Math.floor(q / 12) + '-' + ('0' + (q % 12 + 1)).slice(-2), ok = r >= lo && r <= hi; return '<button type="button" data-f3mon="' + r + '"' + (ok ? '' : ' disabled') + ' aria-label="' + (s < 0 ? '지난달' : '다음 달') + '">' + (s < 0 ? '‹' : '›') + '</button>'; };
    var pts = sum(L, function (g) { return g.res === 'W' ? 3 : g.res === 'D' ? 1 : 0; }), tot = L.length ? [['경기당 승점', (pts / L.length).toFixed(2)], ['득점', sum(L, function (g) { return g.gf; })], ['실점', sum(L, function (g) { return g.ga; })], ['무실점', L.filter(function (g) { return +g.ga === 0; }).length + '경기']] : null;
    var side = lastYear(d, all, now) + firsts(d, S);
    return '<div class="f3 f3-di"><section class="f3-b w"><h4>' + y + '년 ' + m0 + '월<small>' + (L.length ? wdl(L) : '치른 경기가 없어요') + '</small><span class="f3-mv">' + step(-1) + step(1) + '</span></h4><div class="f3-cal">' + ['월', '화', '수', '목', '금', '토', '일'].map(function (w) { return '<small>' + w + '</small>'; }).join('') + cells + '</div>'
      + (tot ? '<div class="f3-tot">' + tot.map(function (a) { return '<div><small>' + a[0] + '</small><b>' + a[1] + '</b></div>'; }).join('') + '</div>' : '') + '</section>' + (side ? '<div class="f3-sd">' + side + '</div>' : '') + '</div>';
  }
  function lastYear(d, all, now) {
    var at = Date.parse((+now.slice(0, 4) - 1) + now.slice(4)), day = 864e5; if (!at) at = Date.parse((+now.slice(0, 4) - 1) + '-02-28');
    var near = all.map(function (m) { return { m: m, g: Math.abs(Date.parse(D10(m.date)) - at) }; }).filter(function (x) { return x.g <= 12 * day; }).sort(function (a, b) { return a.g - b.g; })[0]; if (!near) return '';
    var m = near.m, k = D10(m.date), r = records(d).filter(function (q) { return D10(q.date) === k && (same(q.home, m.opp) || same(q.away, m.opp)); })[0], rows = [[esc(Y.ymd(k)), esc((m.home ? '홈 ' : '원정 ') + m.opp + ' ' + m.gf + '-' + m.ga + ' ' + RES[m.res])]];
    if (m.club && m.club !== d.club) rows.push(['그때 팀', esc(m.club)]);
    var past = all.filter(function (g) { var t = Date.parse(D10(g.date)); return t <= at && (!g.season || g.season === m.season) && t > at - 330 * day; }); if (past.length > 2) rows.push(['그때까지', past.length + '경기 ' + wdl(past)]);
    if (r) { var h = mine(d, r), men = (h ? r.hMen : r.aMen) || [], sc = men.filter(function (x) { return x && +x.goals; }).sort(function (a, b) { return b.goals - a.goals; });
      if (sc.length) rows.push(['골 넣은 선수', esc(sc.slice(0, 3).map(function (x) { return last(x.name) + (+x.goals > 1 ? ' ' + x.goals + '골' : ''); }).join(' · ')) + (sc.length > 3 ? ' 외 ' + (sc.length - 3) + '명' : '')]);
      var st = men.slice(0, 11), here = {}; (d.squad || []).forEach(function (p) { here[nm(p.name)] = 1; }); if (st.length === 11 && (!m.club || m.club === d.club)) rows.push(['그때 선발 중 남은 선수', '11명 중 ' + st.filter(function (x) { return here[nm(x.name)]; }).length + '명']); }
    return box('작년 이맘때', '', li(rows));
  }
  function firsts(d, S) {
    S = S.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }); if (!S.length) return ''; var out = [], run = 0;
    var put = function (n, g, tx) { if (g) out.push({ k: D10(g.date), n: n, t: tx || (g.home ? '홈 ' : '원정 ') + g.opp + ' ' + g.gf + '-' + g.ga }); }, f = function (t) { return S.filter(t)[0]; };
    put('첫 승리', f(function (g) { return g.res === 'W'; })); put('첫 무실점', f(function (g) { return +g.ga === 0; })); put('첫 세 골 차 승리', f(function (g) { return g.gf - g.ga >= 3; })); put('첫 패배', f(function (g) { return g.res === 'L'; }));
    put('첫 3연승', S.filter(function (g) { run = g.res === 'W' ? run + 1 : 0; return run === 3; })[0]);
    var P = []; try { P = (Y.perfAll(d).games || []).slice().reverse(); } catch (e) { }
    P.some(function (g) { var x = (g.ps || []).filter(function (p) { return p && +p.g >= 3; })[0]; if (x) put('첫 해트트릭', g, last(x.n) + ' · ' + g.opp + '전'); return !!x; });
    P.some(function (g) { var x = (g.ps || []).filter(function (p) { return p && +p.deb; })[0]; if (x) put('첫 데뷔', g, last(x.n) + ' · ' + g.opp + '전'); return !!x; });
    out.sort(function (a, b) { return a.k < b.k ? -1 : 1; });
    return out.length ? box('이번 시즌 처음 있었던 일', '', li(out.slice(0, 7).map(function (o) { return ['<i>' + esc(Y.md(o.k)) + '</i> ' + o.n, esc(o.t)]; }))) : '';
  }

  function openGame(id) { var st = Y.state; st.mcSel = id; st.mcDirect = true; Y.navGo('analysis'); }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null, b, d = Y.state.data; if (!t || !d) return;
    if ((b = t.closest('[data-f3game]'))) return openGame(b.getAttribute('data-f3game'));
    if ((b = t.closest('[data-f3mon]'))) { Y.state.f3Mon = b.getAttribute('data-f3mon'); var bx = b.closest('.f3-di'); if (bx) { bx.outerHTML = diary(d); } return; }
    if ((b = t.closest('[data-f3day]'))) { var k = b.getAttribute('data-f3day'), r = records(d).filter(function (q) { return D10(q.date) === k; })[0]; if (r) openGame(r.id); else if (Y.toast) Y.toast('📅', '자세한 기록이 없는 경기예요', '야고비를 켜 두고 치른 경기부터 분석할 수 있어요.'); }
  });
  function css() {
    if (document.getElementById('f3-css')) return; var c = document.createElement('style'); c.id = 'f3-css';
    c.textContent = '.f3{--f3t:var(--muted);display:flex;flex-wrap:wrap;gap:12px;margin-top:12px;align-items:stretch}.f3-b{flex:1 1 300px;min-width:0;background:var(--panel);border:1px solid var(--line);border-radius:var(--r,6px);padding:14px 16px;display:flex;flex-direction:column}.f3-b.w{flex:1.5 1 420px}.f3 h4{margin:0 0 10px;font-size:15px;display:flex;align-items:baseline;gap:4px 8px;flex-wrap:wrap}.f3 h4 small{font-size:13px;font-weight:500;color:var(--muted)}.f3 h4 small i{display:inline-block;width:10px;height:10px;border-radius:2px;margin:0 4px 0 2px;background:var(--acc)}.f3 h4 small i.t{background:var(--f3t);margin-left:8px}'
      + '.f3-n{margin:auto 0 0;padding-top:10px;font-size:13px;color:var(--muted);line-height:1.5}.f3-li>div{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-top:1px solid var(--line);font-size:14px}.f3-li>div:first-child{border-top:0;padding-top:0}.f3-li b{white-space:nowrap}.f3-li span b{color:var(--ink)}.f3-li i{font-style:normal;font-weight:500;color:var(--muted)}.f3-li span{color:var(--muted);text-align:right;min-width:0}'
      + '.f3-gm{display:flex;flex-wrap:wrap;gap:6px}.f3-gm>div{flex:1 1 50px;max-width:92px;text-align:center;font-size:12px;color:var(--muted);line-height:1.4}.f3-gm b{display:block;color:#fff;font-size:16px;font-weight:800;padding:9px 0;border-radius:5px;margin-bottom:4px}.f3-gm .W,.f3-cal .W{background:#1f7a4d}.f3-gm .D,.f3-cal .D{background:#5d636c}.f3-gm .L,.f3-cal .L{background:#a8323f}'
      + '.f3 svg{display:block;width:100%;height:auto;max-height:190px;margin:auto 0}.f3 svg text{font:500 12px inherit;fill:var(--muted)}.f3 svg text.u{fill:var(--acc);font-weight:800;font-size:14px}.f3 svg text.t{font-weight:700;font-size:14px}.f3 svg :is(path,polyline){fill:none;stroke-width:3}.f3 svg :is(path,polyline).u{stroke:var(--acc)}.f3 svg path.t{stroke:var(--f3t);stroke-dasharray:6 5}.f3 svg.ln path.t{stroke-dasharray:none}.f3 svg path.g{stroke:var(--line);stroke-width:1}.f3 svg circle.u{fill:var(--acc)}.f3 svg circle.t{fill:var(--f3t)}'
      + '.f3-why{margin:0;font-size:16px;font-weight:700;line-height:1.55}.f3-why em{font-style:normal;color:var(--acc)}.f3-go{align-self:flex-start;margin-top:10px;border:1px solid var(--line);background:var(--soft);color:var(--ink);border-radius:6px;padding:7px 12px;font:inherit;font-size:13px;font-weight:700;cursor:pointer}.f3-go:hover{border-color:var(--acc)}'
      + '.f3-gt{display:flex;gap:6px;margin-top:auto}.f3-gt>div{flex:1;min-width:0;text-align:center}.f3-gt>div>div{display:flex;gap:3px;align-items:flex-end;justify-content:center;height:96px;border-bottom:1px solid var(--line)}.f3-gt span{flex:0 1 24px}.f3-gt span b{display:block;font-size:13px;line-height:20px}.f3-gt span i{display:block;border-radius:3px 3px 0 0;background:var(--acc)}.f3-gt span.t i{background:var(--f3t)}.f3-gt small{font-size:12px;color:var(--muted);white-space:nowrap}'
      + '.f3-cp{margin-top:0}.f3-cp>.w{flex:2.1 1 480px}.f3-who{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:14px;align-items:center}.f3-who>div{display:flex;gap:12px;align-items:center;min-width:0}.f3-who>div>div{min-width:0}.f3-who .b{flex-direction:row-reverse;text-align:right}.f3-who .face{width:56px;height:56px;border-radius:50%;flex:none;border:2px solid var(--acc);box-sizing:border-box}.f3-who .b .face{border-color:var(--f3t)}.f3-who b{display:block;font-size:18px;line-height:1.25}.f3-who small{font-size:13px;color:var(--muted)}.f3-who>em{font-style:normal;font-weight:800;color:var(--muted);font-size:13px}'
      + '.f3-f5{display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin-top:5px}.f3-who .b .f3-f5{justify-content:flex-end}.f3-f5 i{font-style:normal;font-size:13px;font-weight:700;background:var(--soft);border-radius:4px;padding:2px 6px}.f3-say{margin:12px 0 8px;padding:10px 14px;background:var(--soft);border-left:3px solid var(--acc);border-radius:4px;font-size:15px;line-height:1.5}'
      + '.f3-cr{display:grid;grid-template-columns:74px minmax(0,1fr) 136px minmax(0,1fr) 74px;gap:12px;align-items:center;padding:6px 0;font-size:14px}.f3-cr b{color:var(--muted);font-weight:600;font-variant-numeric:tabular-nums}.f3-cr b.w{color:var(--ink);font-weight:850}.f3-cr b:last-child{text-align:right}.f3-cr span{text-align:center;color:var(--muted);font-size:13px}.f3-cr u{height:10px;border-radius:5px;background:var(--soft);display:flex;overflow:hidden}.f3-cr u.l{justify-content:flex-end}.f3-cr u i{border-radius:5px;background:var(--acc)}.f3-cr u i.t{background:var(--f3t)}'
      + '.f3-ot{display:flex;flex-direction:column;flex:1}.f3-ot button{flex:1;display:grid;grid-template-columns:auto auto auto 1fr;gap:2px 8px;align-items:baseline;align-content:center;text-align:left;border:0;border-top:1px solid var(--line);background:none;color:var(--ink);font:inherit;font-size:15px;padding:9px 6px;cursor:pointer}.f3-ot button:first-child{border-top:0}.f3-ot button:hover{background:var(--soft)}.f3-ot small{grid-column:1/-1;color:var(--acc);font-size:12px;font-weight:700}.f3-ot i{font-style:normal;color:var(--muted);font-size:13px}.f3-ot span{text-align:right;color:var(--muted);font-size:13px}.f3-big{margin:0 0 10px;font-size:20px;font-weight:800}'
      + '.f3-di{margin:0 0 12px}.f3-di>.w{flex:2.1 1 520px}.f3-sd{flex:1 1 300px;min-width:0;display:flex;flex-direction:column;gap:12px}.f3-sd .f3-b{flex:0 0 auto}.f3-sd .f3-b:last-child{flex:1 0 auto}.f3-sd .f3-b:last-child .f3-li{flex:1;display:flex;flex-direction:column}.f3-sd .f3-b:last-child .f3-li>div{flex:1;align-items:center;max-height:54px}.f3 h4 .f3-mv{margin-left:auto;display:flex;gap:6px;align-self:center}.f3-mv button{width:32px;height:28px;border:1px solid var(--line);border-radius:6px;background:var(--soft);color:var(--ink);font:inherit;font-size:16px;line-height:1;cursor:pointer}.f3-mv button:disabled{opacity:.35;cursor:default}'
      + '.f3-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}.f3-cal>small{text-align:center;font-size:12px;color:var(--muted)}.f3-cal>:is(div,button){min-height:62px;min-width:0;box-sizing:border-box;border:0;border-radius:5px;background:var(--soft);padding:5px 7px;font:inherit;font-size:12px;color:var(--muted);text-align:left;display:flex;flex-direction:column;line-height:1.35}.f3-cal>.o{background:none}.f3-cal b{color:var(--ink);font-weight:600;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.f3-cal em{font-style:normal;font-size:12px}.f3-cal>button{color:#fff;cursor:pointer}.f3-cal>button b{color:#fff;font-weight:700}.f3-cal>button em{font-weight:800;font-size:14px}.f3-cal>button:hover{filter:brightness(1.12)}.f3-cal .N{box-shadow:inset 0 0 0 1px var(--acc)}.f3-cal .E{box-shadow:inset 0 3px 0 var(--acc)}.f3-cal .E b{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.f3-cal .now>span{color:var(--on-acc);background:var(--acc);border-radius:4px;padding:0 5px;align-self:flex-start;font-weight:800}'
      + '.f3-tot{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:12px;padding-top:10px;border-top:1px solid var(--line)}.f3-tot small{display:block;font-size:13px;color:var(--muted)}.f3-tot b{font-size:19px;white-space:nowrap}'
      + '.f3-nr>div{display:grid;grid-template-columns:26px 22px minmax(0,1fr) 34px 38px;gap:8px;align-items:center;padding:6px 8px;border-bottom:1px solid var(--line);font-size:14px}.f3-nr i{font-style:normal;color:var(--muted);text-align:right}.f3-nr img{width:20px;height:20px;object-fit:contain}.f3-nr b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.f3-nr :is(span,small){text-align:right;font-variant-numeric:tabular-nums}.f3-nr span{font-weight:700}.f3-nr small{font-size:13px;color:var(--muted)}.f3-nr .u{background:var(--soft);box-shadow:inset 3px 0 var(--acc)}.f3-nr .t{background:var(--soft);box-shadow:inset 3px 0 var(--muted)}.f3-nr em{display:block;text-align:center;color:var(--muted);font-style:normal;line-height:18px}'
      + '.f3-st{width:100%;border-collapse:collapse;font-size:14px}.f3-st :is(th,td){padding:8px 6px;border-bottom:1px solid var(--line);text-align:right;font-weight:600}.f3-st tr:first-child th{font-weight:800}.f3-st tr>:first-child{text-align:left;color:var(--muted);font-weight:400;white-space:nowrap}'
      + '@media(max-width:700px){.f3-b,.f3-b.w,.f3-cp>.w,.f3-di>.w,.f3-sd{flex-basis:100%}.f3-b{padding:12px}.f3-sd .f3-b:last-child .f3-li>div{max-height:none}.f3-cal span{white-space:nowrap}.f3-tot{grid-template-columns:repeat(2,minmax(0,1fr))}.f3-who{gap:8px}.f3-who .face{display:none}.f3-who b{font-size:15px}.f3-cr{grid-template-columns:54px minmax(0,1fr) 92px minmax(0,1fr) 54px;gap:6px;font-size:13px}.f3-cr span{font-size:12px}.f3-cal>:is(div,button){padding:4px;min-height:54px}.f3-cal b{font-size:11px}}@media(max-width:480px){.f3-cr{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)}.f3-cr u{display:none}}';
    document.head.appendChild(c);
  }
  Y.mods.fill3 = { rival: rival, cmp: cmp, diary: diary };
})();
