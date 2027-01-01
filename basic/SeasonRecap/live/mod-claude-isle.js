/* 잉글랜드 중계 (옛 버전, skins/claude-isle): 위쪽 방 메뉴와 중계 화면 같은 홈. 이 테마를 고른 사람만 불러와요 (mod-rooms.js geminiSkin). isle-v1 */
(function () {
  'use strict';
  var Y = window.YG, ID = 'claude-isle'; if (!Y || !Y.mods || Y.mods[ID]) return;
  var $ = function (i) { return document.getElementById(i); }, esc = Y.esc, S = Y.state;
  var OK = function (v) { return v !== null && v !== undefined && v !== '' && isFinite(+v); };
  var n1 = function (v, k) { return (+v).toFixed(k); }, sign = function (v) { return v > 0 ? '+' + v : v < 0 ? '−' + -v : '0'; };
  var RES = { W: '승', D: '무', L: '패' };
  // 왕관 쓴 공: 직접 그린 표시 (실제 리그 마크가 아니에요)
  var MARK = '<svg class="ix-mk" viewBox="0 0 48 64" aria-hidden="true"><path d="M8 22 4 4l11 8 9-11 9 11 11-8-4 18z" fill="currentColor"/><circle cx="24" cy="42" r="19" fill="currentColor"/><path class="c" d="m24 33 8.6 6.2-3.3 10h-10.6l-3.3-10zM24 23.5v9.500M43 38l-10.400 1.200M35.500 57l-6.200-7.800M12.500 57l6.200-7.800M5 38l10.400 1.200" fill="none" stroke-width="3" stroke-linejoin="round"/></svg>';

  // ── 틀: 왼쪽 메뉴의 단추를 그대로 위로 옮겨요 (연결은 그대로) ──
  var HOME = {};
  function move(id, to, before) {
    var el = $(id); if (!el || !to) return;
    if (!HOME[id]) HOME[id] = [el.parentNode, el.nextSibling];
    if (el.parentNode !== to || (before && el.nextSibling !== before)) to.insertBefore(el, before || null);
  }
  function paint() {
    var top = document.querySelector('header.top'), st = top && top.querySelector('.state'); if (!st) return;
    move('v6rooms', top, st);
    if ($('v6more')) move('notiBtn', st, $('v6more'));
    [['refresh', '지금 갱신'], ['thqBtn', '테마'], ['yfBtn', '찾기'], ['notiBtn', '설정'], ['v6moreb', '더 보기']].forEach(function (x) { var b = $(x[0]); if (b && !b.getAttribute('aria-label')) b.setAttribute('aria-label', x[1]); });
    if (!$('ixmark')) { var m = document.createElement('i'); m.id = 'ixmark'; m.innerHTML = MARK; top.insertBefore(m, top.firstChild); }
    document.body.classList.add('isle-shell'); if (!$('cpPaper')) { var l = document.createElement('link'); l.id = 'cpPaper'; l.rel = 'stylesheet'; l.href = '/v6-comp-paper.css?b=' + encodeURIComponent(window.BUILD_TAG || ''); document.head.appendChild(l); }   // 신문의 옷 (대회 테마와 같은 파일)
  }
  function close() {
    if (!Object.keys(HOME).length) return;
    document.body.classList.remove('isle-shell'); if ($('cpPaper')) $('cpPaper').remove(); var m = $('ixmark'); if (m) m.remove();
    Object.keys(HOME).reverse().forEach(function (id) { var el = $(id), h = HOME[id]; if (el && h[0]) h[0].insertBefore(el, h[1] && h[1].parentNode === h[0] ? h[1] : null); });
    HOME = {};
  }

  // ── 홈 ──
  var pid = function () { return ''; };
  function day(s) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(s || '')); return m ? { m: +m[2], d: +m[3], w: '일월화수목금토'[new Date(Date.UTC(+m[1], m[2] - 1, +m[3])).getUTCDay()] } : null; }
  function md(s) { var x = day(s); return x ? x.m + '월 ' + x.d + '일' : ''; }
  function josa(w, a, b) { var c = String(w || '').charCodeAt(String(w || '').length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? a : b) : a); }
  function crest(d, K, name, cls) { return name === d.club ? (d.hasCrest ? '<img class="' + cls + '" src="/img/crest?v=' + encodeURIComponent(d.club || '') + '" alt="" onerror="this.style.visibility=\'hidden\'">' : '<i class="' + cls + ' no">' + esc(String(name || '').slice(0, 1)) + '</i>') : K.logo(d, name, cls) || '<i class="' + cls + ' no">' + esc(String(name || '').slice(0, 1)) + '</i>'; }
  function dots(K, row) { var F = K.form(row); return F.f ? '<span class="ix-f" role="img" aria-label="최근 ' + F.f.split('').map(function (c) { return RES[c]; }).join(' ') + '">' + F.f.split('').map(function (c, i) { return '<i class="' + c + '" title="' + esc(F.tips[i] || RES[c]) + '">' + RES[c] + '</i>'; }).join('') + '</span>' : ''; }
  function ftOver(m) { return !!(m && (m.done || /^\s*full\s*-?\s*time\s*$/i.test(String(m.period || '')))); }
  var box = function (cls, t, sub, body, go) { return '<article class="ix ' + cls + '"><h2>' + (go ? '<button type="button" ' + go + '>' + t + '</button>' : '<b>' + t + '</b>') + (sub ? '<small>' + sub + '</small>' : '') + '</h2>' + body + '</article>'; };

  function pitchLine(d, me, T, nx) {   // 이 경기를 이기면 (승점 같으면 득실 → 다득점)
    if (!nx) return '';
    var opR = T.filter(function (r) { return Y.cleanName(r.team) === Y.cleanName(nx.opp); })[0]; if (!me || nx.league === false || !opR) return '';
    if (me.played === 0) return '리그 첫 경기';   // prs-day-v1: a 0-point table has no real places
    var p = +me.points + 3, wg = (+me.gd || 0) + 1, wf = (+me.gf || 0) + 1, up = T.filter(function (r) { var g = +r.gd || 0; return !r.mine && +r.pos < +me.pos && (+r.points < p || +r.points === p && (g < wg || g === wg && (+r.gf || 0) <= wf)); });
    var near = T.filter(function (r) { return +r.pos === +me.pos - 1; })[0], und = T.filter(function (r) { return +r.pos === 2; })[0];
    if (+me.pos === 1) return und ? '이기면 2위와 ' + (p - und.points) + '점 차' : '';
    if (up.length) return '이기면 ' + (+me.pos - up.length) + '위까지';
    return near ? '이기면 ' + near.pos + '위와 ' + (near.points - p) + '점 차' : '';
  }
  var SHARD = '<svg class="ix-sh" viewBox="0 0 1000 360" preserveAspectRatio="none" aria-hidden="true"><path class="a" d="M0 0H395L350 175h45L330 360H0z"/><path class="c" d="M1000 0H670l-41 187h50L605 360h395z"/><path class="y" d="M391 0H681L640 181h50L612 360H318L359 191h-50z"/><path class="z" d="M399 0H673L629 187h50L604 360H327L371 185h-50z"/></svg>';
  // 번개 양쪽은 두 구단의 색. 우리 색은 FM 이 준 색, 상대 색은 구단 그림에서 가장 진하게 쓰인 색이고, 흰 글씨가 읽힐 만큼 어둡게 눌러요
  var COL = {}, HEX = /^#[0-9a-f]{6}$/i;
  function deep(c) { var L = function () { var l = c.map(function (v) { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; }; for (var i = 0; i < 40 && 1.05 / (L() + .05) < 5.6; i++) c = c.map(function (v) { return v * .94; }); return 'rgb(' + c.map(Math.round).join(' ') + ')'; }
  function main(im) {
    var k = im.getAttribute('src'), B = {}, b, q, x; if (COL[k]) return COL[k];
    try { x = document.createElement('canvas'); x.width = x.height = 28; x = x.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 28, 28); q = x.getImageData(0, 0, 28, 28).data; } catch (e) { return ''; }
    for (var i = 0; i < q.length; i += 4) { if (q[i + 3] < 200) continue; var mx = Math.max(q[i], q[i + 1], q[i + 2]), mn = Math.min(q[i], q[i + 1], q[i + 2]), g = [q[i] >> 5, q[i + 1] >> 5, q[i + 2] >> 5].join(), o = B[g] = B[g] || [0, 0, 0, 0, 0]; o[0] += q[i]; o[1] += q[i + 1]; o[2] += q[i + 2]; o[3]++; o[4] += .12 + (mx - mn) / 255; if (!b || o[4] > b[4]) b = o; }
    return b ? COL[k] = deep([b[0] / b[3], b[1] / b[3], b[2] / b[3]]) : '';
  }
  var LAST = {};   // 다시 그릴 때 색이 깜빡이지 않게 마지막 두 색을 들고 있어요
  document.addEventListener('load', function (e) {
    var im = e.target; if (!im || !im.classList || !im.classList.contains('ix-cr')) return; var p = im.closest('.ix-s'), H = im.closest('.ix-hero'), d = S.data || {}, o; if (!p || !H) return;
    o = /^\/img\/crest/.test(im.getAttribute('src')) && HEX.test(d.color || '') ? parseInt(d.color.slice(1), 16) : null; o = o === null ? main(im) : deep([o >> 16, o >> 8 & 255, o & 255]); if (!o) return;
    p = p.classList.contains('l') ? '--us' : '--op'; LAST[p] = o; H.style.setProperty(p, o);
  }, true);
  function side(d, K, nm, row, cls, cap) { return '<div class="ix-s ' + cls + '">' + crest(d, K, nm, 'ix-cr') + '<b title="' + esc(nm) + '">' + esc(nm) + '</b><span>' + (row && row.pos && row.played !== 0 ? row.pos + '위, ' + row.points + '점' : esc(cap || '')) + '</span>' + (row ? dots(K, row) : '') + '</div>'; }
  function duo(R) {   // 왼쪽이 홈. [이름, 홈 값, 원정 값, 숫자 홈, 숫자 원정]
    return '<dl class="ix-duo">' + R.map(function (r) { var a = +r[3], b = +r[4], w = a + b > 0 ? 100 * a / (a + b) : 50; return '<div><dd>' + r[1] + '</dd><dt>' + r[0] + '</dt><dd>' + r[2] + '</dd><u><i style="width:' + w.toFixed(1) + '%"></i></u></div>'; }).join('') + '</dl>';
  }
  function hero(d, K, T, me, nx) {
    if (K.live) {
      var m = K.live, op = Y.cleanName(m.mineHome === false ? m.home : m.away), oR = T.filter(function (r) { return Y.cleanName(r.team) === op; })[0], A = m.mineHome === false ? op : d.club, B = m.mineHome === false ? d.club : op;
      var gl = function (L) { return (L || []).filter(function (x) { return String(x.type) === '1'; }).map(function (x) { return esc(K.last(x.p)) + ' ' + esc(x.time) + '\u2032'; }).join(', '); }, g = [gl(m.hInc), gl(m.aInc)].filter(Boolean).join(' / ');
      var hs = m.hStats || {}, as = m.aStats || {}, R = [];
      [['기대 득점', 'ExpectedGoals'], ['슈팅', 'TotalShots'], ['유효 슈팅', 'ShotsOnTarget'], ['점유율', 'TotalPossession']].forEach(function (x) { if (OK(hs[x[1]]) && OK(as[x[1]])) R.push([x[0], hs[x[1]], as[x[1]], hs[x[1]], as[x[1]]]); });
      return '<section class="ix-hero live">' + SHARD + side(d, K, A, A === d.club ? me : oR, 'l', m.comp) + '<div class="ix-c"><p class="k">' + (ftOver(m) ? '경기 종료' : '<i class="on"></i>' + esc(String(m.time || '').split(':')[0]) + '분') + '</p><h1 class="sc"><b>' + esc(m.hs) + '</b><b>' + esc(m.as) + '</b></h1><p class="w">' + (g || esc(m.comp || '')) + '</p><p class="a"><button type="button" class="ix-bt" data-v6tab="game">경기 화면 보기</button></p></div>' + side(d, K, B, B === d.club ? me : oR, 'r', m.comp) + '</section>' + (R.length ? vsCard(d, K, A, B, R, '경기 기록') : '');
    }
    if (!nx) {
      var end = d.seasonComplete || d.phase === 'review';
      return '<section class="ix-hero solo">' + SHARD + '<div class="ix-c">' + crest(d, K, d.club, 'ix-cr') + '<h1>' + (end ? '시즌 종료' : '다음 경기 대기') + '</h1><p class="w">' + (end ? '이번 시즌 기록을 한곳에 모았어요.' : '일정이 정해지면 바로 보여 줄게요.') + '</p><p class="a">' + (end ? '<button type="button" class="ix-bt" data-v6tab="@report">시즌 결산 보기</button>' : '<button type="button" class="ix-bt" data-v6tab="squad@now">선수단 보기</button>') + '</p></div></section>';
    }
    var opp = Y.cleanName(nx.opp), opR = T.filter(function (r) { return Y.cleanName(r.team) === opp; })[0], D = day(nx.date), dd = K.today && nx.date ? K.between(K.today, nx.date) : null, away = nx.home === false;
    var mr = me || (d.status && d.status.points != null ? { mine: 1, pos: d.status.position, points: d.status.points, form: d.status.form } : null);
    var L = [away ? opp : d.club, away ? opR : mr], Rr = [away ? d.club : opp, away ? mr : opR], W = pitchLine(d, me, T, nx), Z = K.rest(nx), rest = [Z.days, Z.lv ? '상대 세기 ' + Z.lv + '/5' : ''].filter(Boolean).join(', ');
    var h = '<section class="ix-hero">' + SHARD + side(d, K, L[0], L[1], 'l', nx.comp) + '<div class="ix-c"><p class="k">' + esc(nx.comp || d.division || '') + '</p><h1>' + (dd === 0 ? '오늘' : dd === 1 ? '내일' : dd > 1 ? 'D-' + dd : '다음') + '</h1><p class="t">' + (D ? D.m + '월 ' + D.d + '일 ' + D.w + '요일' : '') + '</p>' + (rest ? '<p class="w">' + rest + '</p>' : '') + (W ? '<p class="w">' + W + '</p>' : '') + '<p class="a"><button type="button" class="ix-bt" data-hhone="1">경기 전 한 장</button><button type="button" class="ix-bt g" data-v6tab="game">상대 분석</button></p></div>' + side(d, K, Rr[0], Rr[1], 'r', nx.comp) + '</section>';
    var R2 = [], od = K.odds(nx), per = function (r, f) { return r && r.played > 0 && OK(r[f]) ? r[f] / r.played : null; }, add = function (l, a, b, f) { if (a == null || b == null) return; var x = away ? b : a, y = away ? a : b; R2.push([l, f(x), f(y), x, y]); };
    var two = function (v) { return n1(v, 2); };
    add('경기당 득점', per(me, 'gf'), per(opR, 'gf'), two); add('경기당 실점', per(me, 'ga'), per(opR, 'ga'), two);
    if (me && opR && OK(me.won) && OK(opR.won) && (me.played !== 0 || opR.played !== 0)) add('승리', +me.won, +opR.won, String);
    if (od && OK(od.xg) && OK(od.xga)) add('예상 득점', +od.xg, +od.xga, function (v) { return n1(v, 1); });
    var mt = (nx.meetings || []).filter(function (x) { return x && x.res; }).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); })[0];
    return h + (R2.length ? vsCard(d, K, L[0], Rr[0], R2, mt ? '지난 맞대결 ' + mt.gf + '-' + mt.ga + ' ' + RES[mt.res] : '맞대결 비교') : '');
  }
  function vsCard(d, K, a, b, R, t) { return '<article class="ix ix-vs"><header>' + crest(d, K, a, 'ix-cm') + '<b>' + esc(t) + '</b>' + crest(d, K, b, 'ix-cm') + '</header>' + duo(R) + '</article>'; }

  function table(d, K, T) {
    if (!T.length) return '';
    var fm = T.some(function (r) { return r.form; }), sum = (T.filter(function (r) { return r.mine; })[0] || {}).played;
    return box('ix-tb', '순위표', sum ? (T.some(function (r) { return r.played !== sum; }) ? '우리 ' : '') + sum + '경기' : '', '<table><thead><tr><th></th><th>구단</th><th>경기</th><th>득실</th>' + (fm ? '<th class="x1">최근</th>' : '') + '<th>승점</th></tr></thead><tbody>' + T.map(function (r, i) {
      var z = K.zone(r.zone), F = fm ? K.form(r).f : '';
      return '<tr class="' + (r.mine ? 'me' : '') + (T[i + 1] && (r.zone || '') !== (T[i + 1].zone || '') ? ' cut' : '') + '"' + (z ? ' title="' + esc(z) + '"' : '') + '><td class="z-' + esc(r.zone || 'no') + '">' + r.pos + '</td><td><span>' + crest(d, K, r.team, 'ix-cs') + '<em>' + esc(r.team) + '</em></span></td><td>' + r.played + '</td><td>' + sign(+r.gd || 0) + '</td>' + (fm ? '<td class="x1"><span class="ix-d">' + F.split('').map(function (c) { return '<i class="' + c + '"></i>'; }).join('') + '</span></td>' : '') + '<td><b>' + r.points + '</b></td></tr>';
    }).join('') + '</tbody></table>' + zones(K, T), 'data-v6tab="predict"');
  }
  function zones(K, T) { var seen = {}, L = []; T.forEach(function (r) { var z = K.zone(r.zone); if (z && !seen[z]) { seen[z] = 1; L.push('<span><i class="z-' + esc(r.zone) + '"></i>' + esc(z) + '</span>'); } }); return L.length ? '<p class="zn">' + L.join('') + '</p>' : ''; }
  function posCard(d, K, me, s, seaEnd) {
    var pts = me ? me.points : s.points, pos = me ? me.pos : s.position, played = me && me.played != null ? me.played : s.played, left = s.remaining; if (!OK(pos)) return '';
    if (played === 0) return '<article class="ix ix-pos"><h2><button type="button" data-v6tab="predict">새 시즌</button></h2><p class="n">개막</p><p class="s">' + (OK(left) && +left > 0 ? '<b>리그 ' + left + '경기</b>' : '') + '</p></article>';   // prs-day-v1
    var pace = !seaEnd && OK(pts) && +played ? K.pace(d, pts, +played, +left) : null, R = (d.chart && d.chart.rounds || []).filter(function (r) { return r && OK(r.round) && OK(r.pos); });
    if (R.length && +played > R[R.length - 1].round) R = R.concat([{ round: +played, pos: +pos }]);
    var n = Math.max.apply(null, R.map(function (r) { return +r.pos; }).concat([4])), W = 300, H = 100, x0 = R.length ? R[0].round : 0, x1 = R.length ? R[R.length - 1].round : 1, svg = '';
    if (R.length > 2) { var p = R.map(function (r, i) { return (i ? 'L' : 'M') + ((r.round - x0) / (x1 - x0 || 1) * W).toFixed(1) + ' ' + (8 + (r.pos - 1) / (n - 1 || 1) * (H - 16)).toFixed(1); }).join(''); var Y0 = function (r) { return 8 + (r.pos - 1) / (n - 1 || 1) * 84; }, best = R.reduce(function (a, r) { return r.pos < a.pos ? r : a; }), last = R[R.length - 1];
      svg = '<span class="g"><svg viewBox="0 0 300 100" preserveAspectRatio="none" role="img" aria-label="순위 흐름"><path class="f" d="' + p + 'V100H0z"/><path class="l" d="' + p + '"/></svg><i style="top:' + Y0(last).toFixed(1) + '%"></i>' + (best.pos < last.pos ? '<em style="left:' + Math.max(14, Math.min(72, (best.round - x0) / (x1 - x0 || 1) * 100)).toFixed(1) + '%;top:' + Y0(best).toFixed(1) + '%">최고 ' + best.pos + '위</em>' : '') + '</span>'; }
    return '<article class="ix ix-pos">' + svg + '<h2><button type="button" data-v6tab="trend">지금 순위</button>' + (pace ? '<small>이 속도면 ' + pace + '점</small>' : '') + '</h2><p class="n">' + pos + '<small>위</small></p><p class="s"><b>승점 ' + pts + '</b>' + (OK(left) && +left > 0 ? '<span>' + left + '경기 남음</span>' : '') + '</p></article>';
  }
  function short(n) { n = Y.cleanName(n); var i = n.indexOf(' '); return n.length > 14 && i > 0 && /^[A-Za-z\u00c0-\u024f]/.test(n) ? n.charAt(0) + '. ' + n.slice(i + 1) : n; }
  function star(d, k, l, u, cls, fmt, c) {
    var P = (d.squad || []).filter(function (p) { return p && p.name && c(p); }).sort(function (a, b) { return k === 'rating' && Y.byRate ? Y.byRate(a, b) : b[k] - a[k] || (a.minutes || 0) - (b.minutes || 0); }); if (!P.length) return '';
    var p = P[0], r = P.slice(1, 3);
    return '<article class="ix ix-st ' + cls + '"><h2><button type="button" data-v6tab="stats">' + l + '</button></h2>' + Y.faceHtml(p.id, p.name, 'face ix-fc', 'me') + '<button type="button" class="m" data-pid="' + esc(p.name) + '"' + pid(p.id) + '><b>' + fmt(p[k]) + (u ? '<small>' + u + '</small>' : '') + '</b><span title="' + esc(Y.cleanName(p.name)) + '">' + esc(short(p.name)) + '</span></button><ul>' + r.map(function (q) { return '<li><button type="button" data-pid="' + esc(q.name) + '"' + pid(q.id) + '><span>' + esc(Y.cleanName(q.name)) + '</span><b>' + fmt(q[k]) + '</b></button></li>'; }).join('') + '</ul></article>';
  }
  function xiCard(K) {
    var X = K.xi(); if (!X) return box('ix-xi', '베스트 11', '', '<p class="e">경기를 더 치르면 자리마다 가장 잘한 선수가 서요.</p>', 'data-v6tab="squad@xi"');
    // 줄은 전술 그대로 둬요 (합치면 원톱 뒤에 공격형 미드필더가 숨었어요). 위아래로 붙은 선수가 있는 여섯 줄은 조금 작게 그려요
    var Z = X.list.map(function (p) { return p.y; }).sort(function (a, b) { return a - b; }).reduce(function (a, y) { var z = a[a.length - 1]; if (z && y - z[z.length - 1] < 45) z.push(y); else a.push([y]); return a; }, []);
    var xs = function (z) { return X.list.filter(function (p) { return z.indexOf(p.y) >= 0; }).map(function (p) { return p.x; }); }, six = Z.length > 5 && Z.some(function (z, i) { return i && xs(z).some(function (x) { return xs(Z[i - 1]).some(function (y) { return Math.abs(x - y) < 17; }); }); });
    var lo = Z[0][0], hi = Z[Z.length - 1][Z[Z.length - 1].length - 1], at = function (y) { return 11 + (y - lo) / (hi - lo || 1) * 77; };   // form-one-v1: a wing-back stays the half step behind the holders that FM gives him
    return box('ix-xi', '베스트 11', esc(X.say || X.form), '<div class="ix-pt' + (six ? ' six' : '') + '"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M1 1h98v98H1zM1 50h98M30 1v14h40V1M30 99V85h40v14"/></svg>' + X.list.map(function (p) {
      return '<button type="button" style="left:' + p.x.toFixed(1) + '%;top:' + at(p.y).toFixed(1) + '%" ' + (p.attr || 'disabled') + '>' + (p.p ? Y.faceHtml(p.p.id, p.p.name, 'face ix-fs', 'me') : '<i class="face ix-fs"></i>') + '<span>' + (p.p ? esc(K.last(Y.cleanName(p.p.name))) : esc(p.pos)) + (OK(p.r) ? '<u>' + n1(p.r, 1) + '</u>' : '') + '</span></button>';
    }).join('') + '</div>', 'data-v6tab="squad@xi"');
  }
  // 할 일이 적은 날엔 빈칸 대신 다음 경기에 나올 몸 상태를 보여요 (다친 선수, 그다음 주전 가운데 지친 선수)
  function fit(d, K, n) {
    if (n < 1 || !(d.squad || []).length) return ''; var R = [], seen = {}, by = function (nm) { return d.squad.filter(function (p) { return p && Y.cleanName(p.name) === Y.cleanName(nm); })[0]; };
    var row = function (p, nm, t, c) { if (seen[nm] || R.length >= n) return; seen[nm] = 1; R.push('<li><button type="button" data-pid="' + esc(p ? p.name : nm) + '"' + pid(p && p.id) + '>' + Y.faceHtml(p ? p.id : null, nm, 'face ix-ff', 'me') + '<b>' + esc(short(nm)) + '</b><span class="' + c + '">' + esc(t) + '</span></button></li>'); };
    if (!K.rows.some(function (r) { return /부상/.test(r.t); })) (d.injuries || []).forEach(function (i) { if (i && i.player) row(by(i.player), i.player, '부상' + (i.duration ? ' ' + i.duration : ''), 'bad'); });
    d.squad.filter(function (p) { return p && OK(p.cond) && +p.cond > 0 && +p.cond < 95 && !p.injured; }).sort(function (a, b) { return (+b.minutes || 0) - (+a.minutes || 0); }).slice(0, 14).sort(function (a, b) { return a.cond - b.cond; }).forEach(function (p) { row(p, Y.cleanName(p.name), '체력 ' + Math.round(p.cond) + '%', +p.cond < 75 ? 'bad' : ''); });
    return R.length ? '<div class="ft"><h3>다음 경기 몸 상태</h3><ul>' + R.join('') + '</ul></div>' : '';
  }
  function todo(d, K) {
    var L = K.rows, tip = K.tip(), max = tip ? 4 : 5;
    return box('ix-td', '오늘 볼 것', L.length ? L.length + '건' : '', (L.length ? '<ul>' + L.slice(0, max).map(function (r) { var p = String(r.t).split(' · '); return '<li><button type="button" data-bfall="1"><em class="' + r.lv + '">' + (r.lv === 'bad' ? '급함' : '확인') + '</em><span><b>' + esc(p[0]) + '</b>' + (p[1] ? '<small>' + esc(p.slice(1).join(', ')) + '</small>' : '') + '</span></button></li>'; }).join('') + '</ul>' : '<p class="e">급한 일이 없어요. 바로 진행해도 돼요.</p>') + (K.live ? '' : fit(d, K, (tip ? 3 : 5) - Math.min(L.length, max))) + (tip ? '<p class="tip"><b>비서</b> ' + esc(tip) + '</p>' : ''), 'data-bfall="1"');
  }
  function fixtures(d, K, L, T) {
    var h = L.slice(1, 5).map(function (g) { var o = Y.cleanName(g.opp), r = T.filter(function (x) { return Y.cleanName(x.team) === o; })[0], D = day(g.date); return '<li><time>' + (D ? D.m + '.' + D.d + ' ' + D.w : '') + '</time>' + crest(d, K, o, 'ix-cs') + '<b>' + esc(o) + '</b><small>' + (r && r.played !== 0 ? r.pos + '위' : '') + '</small><em class="' + (g.home === false ? 'a' : 'h') + '">' + (g.home == null ? '' : g.home ? '홈' : '원정') + '</em></li>'; }).join('');
    // a finished season has no next match: the last ones instead of an empty box
    var past = !h && (d.recent || []).filter(function (g) { return g && g.opp; }).slice(0, 5).map(function (g) { var o = Y.cleanName(g.opp), D = day(g.date); return '<li><time>' + (D ? D.m + '.' + D.d + ' ' + D.w : '') + '</time>' + crest(d, K, o, 'ix-cs') + '<b>' + esc(o) + '</b><small>' + (g.home == null ? '' : g.home ? '홈' : '원정') + '</small><em class="r' + (/^[WDL]$/.test(g.res) ? g.res : g.gf == null ? '' : +g.gf > +g.ga ? 'W' : +g.gf < +g.ga ? 'L' : 'D') + '">' + esc((g.gf == null ? '' : g.gf + '-' + g.ga)) + '</em></li>'; }).join('');
    if (past) return box('ix-fx', '마지막 경기들', '', '<ul>' + past + '</ul>', 'data-v6tab="matches"');
    return box('ix-fx', '다음 일정', '', h ? '<ul>' + h + '</ul>' : '<p class="e">아직 정해진 경기가 없어요.</p>', 'data-v6tab="matches"');
  }
  function lastBar(d, K) {
    var g = (d.recent || []).filter(function (x) { return x && x.date && x.opp && x.gf != null; }).slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); })[0]; if (!g) return '';
    var r = K.lastRec(g), op = Y.cleanName(g.opp), mh = g.home !== false, pm = r && r.potm ? Y.cleanName(r.potm) : '', A = mh ? d.club : op, B = mh ? op : d.club;
    return '<button type="button" class="ix ix-lt" ' + (r && r.id ? 'data-mcsel="' + esc(r.id) + '"' : 'data-v6tab="matches"') + '><span class="k">지난 경기 ' + esc(md(g.date)) + '</span><span class="bug">' + crest(d, K, A, 'ix-cs') + '<b>' + esc(A) + '</b><strong>' + (mh ? g.gf + '-' + g.ga : g.ga + '-' + g.gf) + '</strong><b>' + esc(B) + '</b>' + crest(d, K, B, 'ix-cs') + '</span><em class="' + g.res + '">' + RES[g.res] + '</em>' + (pm ? '<span class="p">최우수 ' + esc(K.last(pm)) + '</span>' : '') + '</button>';
  }
  function money(d) {
    var m = d.market || {}, B = d.board || {}, F = d.supporters || {}, out = '';
    if (m.transferBudget != null) out += '<button type="button" data-v6tab="market"><span>이적 예산</span><b>' + esc(m.transferBudget) + '</b></button>';
    if (m.wageLeft) out += '<button type="button" data-v6tab="market"><span>주급 ' + (m.wageLeftRaw < 0 ? '초과' : '여유') + '</span><b' + (m.wageLeftRaw < 0 ? ' class="bad"' : '') + '>' + esc(String(m.wageLeft).replace(/^-/, '')) + '</b></button>';
    [['이사회', B.overall], ['팬', F.overall]].forEach(function (x) { if (!x[1]) return; var g = Y.boardGist ? Y.boardGist(x[1]) || x[1] : x[1]; out += '<button type="button" data-v6tab="fans" title="' + esc(x[1]) + '"><span>' + x[0] + '</span><b' + (/불만|나쁨|위태|불안/.test(g) ? ' class="bad"' : '') + '>' + esc(g) + '</b></button>'; });
    return out ? '<div class="ix ix-mo">' + out + '</div>' : '';
  }
  function home(d, K) {
    pid = K.pid;
    var T = d._tableOld ? [] : (d.table || []).filter(function (r) { return r && r.team && OK(r.points); }).slice().sort(function (a, b) { return a.pos - b.pos; }), me = T.filter(function (r) { return r.mine; })[0] || null, s = d.status || {}, L = K.nextOf() || [];
    var end = !!(d.seasonComplete || d.phase === 'review' || (s.remaining != null && s.remaining !== '' && +s.remaining === 0 && +(me && me.played != null ? me.played : s.played) > 0)), min = Math.min(5, Math.max(1, Math.round((s.played || 0) * .15)));
    var st = star(d, 'goals', '득점 1위', '골', 'lime', String, function (p) { return +p.goals > 0; }) + star(d, 'assists', '도움 1위', '도움', 'pink', String, function (p) { return +p.assists > 0; }) + star(d, 'rating', '평점 1위', '', 'sun', function (v) { return n1(v, 2); }, function (p) { return +p.rating > 0 && (+p.apps || 0) >= min; }), mo = money(d);   // no man has played yet = 예산 · 이사회 stand in the row of the leaders
    return '<div class="ih' + (T.length ? '' : ' notb') + (T.length > 20 ? ' t24' : '') + '" style="--us:' + (LAST['--us'] || '#4b1258') + ';--op:' + (LAST['--op'] || '#4b1258') + '">' + table(d, K, T) + '<div class="ih-m"><div class="r1">' + hero(d, K, T, me, L[0] || null) + '</div><div class="r2' + (st ? '' : ' z') + '">' + posCard(d, K, me, s, end) + (st || mo)
      + '</div><div class="r3">' + xiCard(K) + todo(d, K) + fixtures(d, K, L, T) + '</div><div class="r4">' + lastBar(d, K) + (st ? mo : '') + '</div></div>'
      + '<p class="ix-mr"><button type="button" data-ownmore="' + (K.more ? 0 : 1) + '">' + (K.more ? '홈 카드 접기' : '홈 카드 더 보기') + '</button></p></div>';
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.ih [data-ownmore]'); if (!b) return; try { localStorage.setItem('yagobi.own.more', b.getAttribute('data-ownmore')); } catch (er) { } if (S.data && Y.redrawNow) Y.redrawNow(); });
  Y.mods[ID] = { paint: paint, close: close, home: home };
})();
