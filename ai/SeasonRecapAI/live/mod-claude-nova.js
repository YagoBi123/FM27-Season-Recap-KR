/* 유럽 대항전 중계 (skins/claude-nova): 남색 별 무대, 무지개 띠, 하얀 고른 줄. 홈은 다음 경기 무대, 선수단은 명단과 큰 선수 한 명. 이 테마를 고른 사람만 불러와요 (mod-rooms.js ownSkin). nova-v1
   별과 띠는 아래에서 직접 그린 그림이고, 실제 대회 로고와 글꼴은 쓰지 않아요. */
(function () {
  'use strict';
  var Y = window.YG, ID = 'claude-nova'; if (!Y || !Y.mods || Y.mods[ID]) return;
  var $ = function (i) { return document.getElementById(i); }, esc = Y.esc, S = Y.state;
  var OK = function (v) { return v !== null && v !== undefined && v !== '' && isFinite(+v); };
  var n1 = function (v, k) { return (+v).toFixed(k); }, sign = function (v) { return v > 0 ? '+' + v : v < 0 ? '−' + -v : '0'; };
  var RES = { W: '승', D: '무', L: '패' };

  // ── 별과 무지개 띠: 한 번만 그려 배경으로 같이 써요 ──
  function star(cx, cy, R, rot, rd, k) {
    var P = [], i, d = '', f = function (v) { return v.toFixed(1); };
    for (i = 0; i < 10; i++) { var a = (rot - 90 + i * 36) * Math.PI / 180, q = i % 2 ? R * k : R; P.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); }
    P.forEach(function (p, j) { var r = j % 2 ? rd * 1.4 : rd, m = function (v) { return f(p[0] + (v[0] - p[0]) * r) + ' ' + f(p[1] + (v[1] - p[1]) * r); }; d += (j ? 'L' : 'M') + m(P[(j + 9) % 10]) + 'Q' + f(p[0]) + ' ' + f(p[1]) + ' ' + m(P[(j + 1) % 10]); });
    return d + 'z';
  }
  var RIB = [['#5a49c8', .8], ['#c9b8ff', 1], ['#6a35d8', 1.1], ['#b79dff', .9], ['#ff3f8e', 1.7], ['#ffce54', 1.5], ['#8dff7a', 1.5], ['#45ffd2', 2.1], ['#35d5ff', 2.6], ['#2f8dff', 2.4], ['#1e55f0', 2], ['#1536b8', 1.6]];
  function ribbon(cx, cy, R, rot, g, w) { return RIB.map(function (c, i) { return '<path d="' + star(cx, cy, R - i * g, rot, .16, .52) + '" fill="none" stroke="' + c[0] + '" stroke-width="' + (w * c[1]).toFixed(1) + '"/>'; }).join(''); }
  function svg(w, h, b) { return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '">' + b + '</svg>') + '")'; }
  function look() {
    if ($('novaArt')) return; var st = document.createElement('style'), i, dust = '', r = function (n) { var x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); }; st.id = 'novaArt';
    for (i = 0; i < 70; i++) dust += '<circle cx="' + (r(i + 3) * 800).toFixed(0) + '" cy="' + (r(i * 3 + 1) * 500).toFixed(0) + '" r="' + (.5 + r(i * 7) * 1.3).toFixed(1) + '" fill="#cfe0ff" opacity="' + (.25 + r(i * 5) * .6).toFixed(2) + '"/>';
    var G = '<defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8a5a"/><stop offset=".2" stop-color="#ffe04a"/><stop offset=".42" stop-color="#3dffa8"/><stop offset=".62" stop-color="#30c8ff"/><stop offset=".82" stop-color="#5a6bff"/><stop offset="1" stop-color="#e05aff"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#3a6bff"/><stop offset="1" stop-color="#0a12b0"/></linearGradient></defs>', D = star(500, 520, 490, 0, .05, .5);
    st.textContent = '.nova-shell{--nv-star:' + svg(1000, 960, G + '<path d="' + D + '" fill="url(#b)" opacity=".42"/><path d="' + D + '" fill="none" stroke="url(#a)" stroke-width="10" opacity=".25"/><path d="' + D + '" fill="none" stroke="url(#a)" stroke-width="3.4"/>') + ';--nv-ribr:' + svg(400, 500, ribbon(410, 70, 400, 14, 14.5, 2.8)) + ';--nv-ribl:' + svg(400, 500, ribbon(-40, 480, 390, -24, 14.5, 2.8)) + ';--nv-dust:' + svg(800, 500, dust) + '}';
    document.head.appendChild(st);
  }

  // ── 틀: 왼쪽 메뉴의 단추를 그대로 위로 옮겨요 (연결은 그대로) ──
  var HOME = {};
  function move(id, to, before) {
    var el = $(id); if (!el || !to) return;
    if (!HOME[id]) HOME[id] = [el.parentNode, el.nextSibling];
    if (el.parentNode !== to || (before && el.nextSibling !== before)) to.insertBefore(el, before || null);
  }
  var BALL = '<svg viewBox="-50 -50 100 100" aria-hidden="true"><path d="' + star(0, 2, 24, 0, .02, .42) + '" fill="#fff"/>' + [0, 1, 2, 3, 4].map(function (i) { return '<path transform="rotate(' + (i * 72 + 36) + ')" d="M-13-44Q0-50 13-44L6-29H-6z" fill="#fff"/>'; }).join('') + '<circle r="46" fill="none" stroke="#fff" stroke-width="2.4"/></svg>';
  function paint(rooms, room) {
    var top = document.querySelector('header.top'), st = top && top.querySelector('.state'); if (!st) return;
    look(); move('v6rooms', top, st);
    if ($('v6more')) move('notiBtn', st, $('v6more'));
    [['refresh', '지금 갱신'], ['thqBtn', '테마'], ['yfBtn', '찾기'], ['notiBtn', '설정'], ['v6moreb', '더 보기']].forEach(function (x) { var b = $(x[0]); if (b && !b.getAttribute('aria-label')) b.setAttribute('aria-label', x[1]); });
    if (!$('nvball')) { var p = document.createElement('i'); p.id = 'nvball'; p.innerHTML = BALL; top.insertBefore(p, top.firstChild); }
    document.body.classList.add('nova-shell');
  }
  function close() {
    if (!Object.keys(HOME).length) return;
    document.body.classList.remove('nova-shell'); if ($('nvball')) $('nvball').remove();
    Object.keys(HOME).reverse().forEach(function (id) { var el = $(id), h = HOME[id]; if (el && h[0]) h[0].insertBefore(el, h[1] && h[1].parentNode === h[0] ? h[1] : null); });
    HOME = {};
  }

  // ── 공통 ──
  var pid = function () { return ''; };
  function day(s) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(s || '')); return m ? { y: +m[1], m: +m[2], d: +m[3], w: '일월화수목금토'[new Date(Date.UTC(+m[1], m[2] - 1, +m[3])).getUTCDay()] } : null; }
  function crest(d, K, name, cls) { return name === d.club ? (d.hasCrest ? '<img class="' + cls + '" src="/img/crest" alt="" onerror="this.style.visibility=\'hidden\'">' : '<i class="' + cls + ' no">' + esc(String(name || '').slice(0, 1)) + '</i>') : K.logo(d, name, cls) || '<i class="' + cls + ' no">' + esc(String(name || '').slice(0, 1)) + '</i>'; }
  function ftOver(m) { return !!(m && (m.done || /^\s*full\s*-?\s*time\s*$/i.test(String(m.period || '')))); }
  // FM 자리 표기를 카드의 짧은 표기로: D (C) → CB, AM (L) → LW
  function short(s) {
    s = String(s || '').toUpperCase().trim(); if (!s) return ''; s = s.split(/[,/]\s*/)[0];
    if (/^(GK|CB|LB|RB|LWB|RWB|CDM|CM|LM|RM|CAM|LW|RW|ST|CF)$/.test(s)) return s;
    var m = /^(GK|SW|WB|DM|AM|D|M|ST|S)\s*\(?([RLC]*)/.exec(s); if (!m) return s.slice(0, 3);
    var a = m[1], c = m[2], x = c.indexOf('C') >= 0 ? 'C' : c.charAt(0);
    return a === 'GK' ? 'GK' : a === 'SW' ? 'CB' : a === 'D' ? (x === 'L' ? 'LB' : x === 'R' ? 'RB' : 'CB') : a === 'WB' ? (x === 'L' ? 'LWB' : 'RWB') : a === 'DM' ? 'CDM' : a === 'M' ? (x === 'L' ? 'LM' : x === 'R' ? 'RM' : 'CM') : a === 'AM' ? (x === 'L' ? 'LW' : x === 'R' ? 'RW' : 'CAM') : 'ST';
  }
  function regular(d) { var A = (d.squad || []).filter(function (p) { return p && p.name; }), mx = A.reduce(function (m, p) { return Math.max(m, +p.minutes || 0); }, 1); return A.filter(function (p) { return +p.rating > 0 && +p.apps > 0 && (+p.minutes || 0) >= mx * .4; }).sort(function (a, b) { return b.rating - a.rating || (b.minutes || 0) - (a.minutes || 0); }); }
  function panel(cls, t, body, go, r) { return '<article class="nvx ' + cls + '"><h2>' + (go ? '<button type="button" ' + go + '>' + t + '</button>' : '<b>' + t + '</b>') + (r ? '<small>' + r + '</small>' : '') + '</h2>' + body + '</article>'; }
  function form(K, row) { var f = row ? K.form(row).f : ''; return f ? '<span class="ff" title="최근 경기, 오른쪽이 가장 최근">' + f.split('').map(function (c) { return '<i class="' + c + '">' + RES[c] + '</i>'; }).join('') + '</span>' : ''; }

  // ── 홈 ──
  function winLine(d, me, T, nx) {   // 이 경기를 이기면 (승점 같으면 득실 → 다득점)
    if (!nx) return '';
    var opR = T.filter(function (r) { return Y.cleanName(r.team) === Y.cleanName(nx.opp); })[0]; if (!me || nx.league === false || !opR) return '';
    if (me.played === 0) return ['리그 첫 경기', ''];
    var p = +me.points + 3, wg = (+me.gd || 0) + 1, wf = (+me.gf || 0) + 1, up = T.filter(function (r) { var g = +r.gd || 0; return !r.mine && +r.pos < +me.pos && (+r.points < p || +r.points === p && (g < wg || g === wg && (+r.gf || 0) <= wf)); });
    var near = T.filter(function (r) { return +r.pos === +me.pos - 1; })[0], und = T.filter(function (r) { return +r.pos === 2; })[0];
    if (+me.pos === 1) return und ? ['이기면 2위와', (p - und.points) + '점 차'] : '';
    if (up.length) return ['이기면', (+me.pos - up.length) + '위까지'];
    return near ? ['이기면 ' + near.pos + '위와', (near.points - p) + '점 차'] : '';
  }
  function side(d, K, T, name) {
    var r = T.filter(function (x) { return Y.cleanName(x.team) === Y.cleanName(name) || x.mine && name === d.club; })[0];
    return '<div class="tm">' + crest(d, K, name, 'nvx-cr') + '<strong title="' + esc(name) + '">' + esc(name) + '</strong>' + (r && r.played !== 0 ? '<small>' + r.pos + '위, 승점 ' + r.points + '</small>' + form(K, r) : '') + '</div>';
  }
  function stage(d, K, T, me, nx) {
    var S0 = '<div class="bg"><img src="/np-stad.webp" alt=""></div><i class="st"></i><i class="rl"></i><i class="rr"></i>', A, B, mid;
    if (K.live) {
      var m = K.live, op = Y.cleanName(m.mineHome === false ? m.home : m.away), over = ftOver(m), gl = function (L) { return (L || []).filter(function (x) { return String(x.type) === '1'; }).map(function (x) { return esc(K.last(x.p)) + ' ' + esc(x.time) + '′'; }).join(', '); }, g = [gl(m.hInc), gl(m.aInc)].filter(Boolean).join(' / ');
      A = m.mineHome === false ? op : d.club; B = m.mineHome === false ? d.club : op;
      mid = '<p class="cp">' + esc(m.comp || '') + '</p><h1 class="sc">' + esc(m.hs) + '-' + esc(m.as) + '</h1><p class="dt">' + (over ? '경기 종료' : esc(String(m.time || '').split(':')[0]) + '분 진행 중') + '</p>' + (g ? '<p class="wl">' + g + '</p>' : '') + '<div class="ac"><button type="button" class="go" data-v6tab="game">경기 화면 보기</button></div>';
    } else if (!nx) {
      var end = d.seasonComplete || d.phase === 'review';
      return '<section class="nvx-st one">' + S0 + '<div class="in"><div class="md">' + crest(d, K, d.club, 'nvx-cr') + '<h1 class="ko">' + (end ? '시즌 종료' : '일정 대기') + '</h1><p class="dt">' + (end ? '이번 시즌 기록을 한곳에 모았어요.' : '일정이 정해지면 바로 보여 줄게요.') + '</p><div class="ac">' + (end ? '<button type="button" class="go" data-v6tab="@report">시즌 결산 보기</button>' : '<button type="button" class="go" data-v6tab="squad@now">선수단 보기</button>') + '</div></div></div></section>';
    } else {
      var opp = Y.cleanName(nx.opp), D = day(nx.date), dd = K.today && nx.date ? K.between(K.today, nx.date) : null, W = winLine(d, me, T, nx), away = nx.home === false, t = dd === 0 ? '오늘' : dd === 1 ? '내일' : dd > 1 ? 'D-' + dd : '다음';
      A = away ? opp : d.club; B = away ? d.club : opp;
      mid = '<p class="cp">' + esc(nx.comp || '다음 경기') + '</p><h1' + (/^D/.test(t) ? '' : ' class="ko"') + '>' + t + '</h1><p class="dt">' + (D ? D.m + '월 ' + D.d + '일 ' + D.w + '요일' : '날짜 미정') + (nx.home == null ? '' : away ? ', 원정' : ', 홈') + '</p>' + (W ? '<p class="wl">' + W.filter(Boolean).join(' ') + '</p>' : '') + '<div class="ac"><button type="button" class="go" data-hhone="1">경기 전 한 장</button><button type="button" data-v6tab="game">상대 분석</button></div>';
    }
    return '<section class="nvx-st">' + S0 + '<div class="in">' + side(d, K, T, A) + '<div class="md">' + mid + '</div>' + side(d, K, T, B) + '</div></section>';
  }
  function strip(d, K, L, T) {
    var P = (d.recent || []).filter(function (x) { return x && x.date && x.opp && x.gf != null; }).slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, Math.max(2, 6 - L.length)).reverse(), D = function (s) { var x = day(s); return x ? x.m + '.' + x.d + ' ' + x.w : ''; };
    var box = function (g, past, on) { var o = Y.cleanName(g.opp), r = T.filter(function (x) { return Y.cleanName(x.team) === o; })[0], rec = past ? K.lastRec(g) : null, mh = g.home !== false; return '<button type="button" class="nvm' + (on ? ' on' : '') + '" ' + (on ? 'data-hhone="1"' : rec && rec.id ? 'data-mcsel="' + esc(rec.id) + '"' : 'data-v6tab="matches"') + ' title="' + esc((g.comp ? g.comp + '\n' : '') + o) + '"><span class="a"><em>' + D(g.date) + '</em><em>' + (g.home == null ? '' : mh ? '홈' : '원정') + '</em></span><span class="b">' + crest(d, K, o, 'nvx-cm') + '<b>' + esc(o) + '</b>' + (past ? '<strong class="nvm-r ' + g.res + '">' + (mh ? g.gf + '-' + g.ga : g.ga + '-' + g.gf) + '</strong>' : r && r.played !== 0 ? '<strong class="p">' + r.pos + '위</strong>' : '') + '</span></button>'; };
    var A = P.map(function (g) { return box(g, 1); }).concat(L.slice(0, 6 - P.length).map(function (g, i) { return box(g, 0, !i && !K.live); }));
    return A.length ? '<div class="nvx-ms" style="--n:' + A.length + '">' + A.join('') + '</div>' : '';
  }
  function table(d, K, T, me) {
    if (!T.length) return ''; var N = 7, at = me ? T.indexOf(me) : 0, a = Math.max(0, Math.min(T.length - N, at - 3));
    return panel('nvx-tb', '순위', '<table><tbody>' + T.slice(a, a + N).map(function (r) { return '<tr class="' + (r.mine ? 'me' : '') + '"><td class="z-' + esc(r.zone || 'no') + '"' + (K.zone(r.zone) ? ' title="' + esc(K.zone(r.zone)) + '"' : '') + '>' + r.pos + '</td><td><span>' + crest(d, K, r.team, 'nvx-cs') + '<em>' + esc(r.team) + '</em></span></td><td>' + sign(+r.gd || 0) + '</td><td><b>' + r.points + '</b></td></tr>'; }).join('') + '</tbody></table>', 'data-v6tab="predict"', me && me.played ? me.played + '경기' : '');
  }
  function stars(d, R) {
    var P = (d.squad || []).filter(function (p) { return p && p.name; }), top = function (k) { return P.filter(function (p) { return +p[k] > 0; }).sort(function (a, b) { return b[k] - a[k] || (a.minutes || 0) - (b.minutes || 0); }); }, L = [], add = function (A, v, l) { var p = A.filter(function (q) { return !L.some(function (x) { return x[0] === q; }); })[0]; if (p && L.length < 3) L.push([p, v(p), l]); };
    add(top('goals'), function (p) { return p.goals; }, '골'); add(R, function (p) { return n1(p.rating, 1); }, '평점'); add(top('assists'), function (p) { return p.assists; }, '도움'); add(top('cleanSheets'), function (p) { return p.cleanSheets; }, '무실점'); add(R, function (p) { return n1(p.rating, 1); }, '평점');
    if (!L.length) return '';
    return panel('nvx-pl', '시즌의 선수', '<div class="g">' + L.map(function (x) { var p = x[0]; return '<button type="button" data-pid="' + esc(p.name) + '"' + pid(p.id) + '><span class="ph">' + Y.faceHtml(p.id, p.name, 'face nvx-man', 'me') + '</span><span class="n"><b>' + esc(Y.cleanName(p.name)) + '</b><strong>' + x[1] + '<small>' + x[2] + '</small></strong></span></button>'; }).join('') + '</div>', 'data-v6tab="stats"');
  }
  function todo(d, K) {
    var L = K.rows, tip = K.tip(), m = d.market || {}, B = d.board || {}, F = d.supporters || {}, V = [];
    if (m.transferBudget != null) V.push(['이적 예산', m.transferBudget]); if (m.wageLeft) V.push(['주급 ' + (m.wageLeftRaw < 0 ? '초과' : '여유'), String(m.wageLeft).replace(/^-/, ''), m.wageLeftRaw < 0]);
    [['이사회', B.overall], ['팬', F.overall]].forEach(function (x) { if (!x[1]) return; var g = Y.boardGist ? Y.boardGist(x[1]) || x[1] : x[1]; V.push([x[0], g, /불만|나쁨|위태|불안/.test(g)]); });
    return panel('nvx-td', '오늘 볼 것', (L.length ? '<ul>' + L.slice(0, 3).map(function (r) { var p = String(r.t).split(' · '); return '<li><button type="button" data-bfall="1"><span><b>' + esc(p[0]) + '</b>' + (p[1] ? '<small>' + esc(p.slice(1).join(', ')) + '</small>' : '') + '</span><em class="' + r.lv + '">' + (r.lv === 'bad' ? '급함' : '확인') + '</em></button></li>'; }).join('') + '</ul>' : '<p class="e">' + esc(tip || '급한 일이 없어요. 바로 진행해도 돼요.') + '</p>') + (V.length ? '<dl>' + V.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd' + (x[2] ? ' class="bad"' : '') + '>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' : ''), 'data-bfall="1"', L.length ? L.length + '건' : '');
  }
  function home(d, K) {
    look(); pid = K.pid;
    var T = d._tableOld ? [] : (d.table || []).filter(function (r) { return r && r.team && OK(r.points); }).slice().sort(function (a, b) { return a.pos - b.pos; }), me = T.filter(function (r) { return r.mine; })[0] || null, L = K.nextOf() || [], tb = table(d, K, T, me), pl = stars(d, regular(d));
    return '<div class="nvh' + (tb ? '' : ' notb') + (pl ? '' : ' nopl') + '">' + stage(d, K, T, me, L[0] || null) + strip(d, K, L, T) + tb + pl + todo(d, K)
      + '<p class="nvx-mr"><button type="button" data-ownmore="' + (K.more ? 0 : 1) + '">' + (K.more ? '홈 카드 접기' : '홈 카드 더 보기') + '</button></p></div>';
  }

  // ── 선수단 › 한눈에: 선발 명단, 큰 선수, 교체 ──
  var pick = '', last = null, GR = ['골키퍼', '수비수', '미드필더', '공격수'];
  function line(s) { return s === 'GK' ? 0 : /B$/.test(s) ? 1 : /^(ST|CF)$/.test(s) ? 3 : 2; }
  function pickOf(K) { return K.players.filter(function (p) { return p.name === pick; })[0] || K.best || K.players[0]; }
  function big(d, K) {
    var p = pickOf(K), R = regular(d), at = R.indexOf(R.filter(function (q) { return q.name === p.name; })[0]), V = [], add = function (v, l) { if (v != null && v !== '') V.push([v, l]); }, has = +p.rating > 0 && +p.apps > 0;
    add(p.apps || 0, '경기'); if (p.keeper) { add(p.cleanSheets, '무실점'); add(p.conceded, '실점'); } else { add(p.goals || 0, '골'); add(p.assists || 0, '도움'); } if (OK(p.xg) && !p.keeper) add(n1(p.xg, 1), '기대 득점'); add(at >= 0 ? at + 1 + '위' : '', '팀 내 평점'); add(OK(p.cond) ? Math.round(p.cond) + '%' : '', '컨디션'); add(p.minutes ? (+p.minutes).toLocaleString('ko-KR') : '', '출전 분'); add(p.age ? p.age + '세' : '', '나이');
    return (p.number ? '<i class="no">' + p.number + '</i>' : '') + '<i class="st"></i><button type="button" class="ph" data-pid="' + esc(p.name) + '"' + pid(p.id) + ' aria-label="' + esc(Y.cleanName(p.name)) + ' 선수 창 열기">' + Y.faceHtml(p.id, p.name, 'face nvx-man', 'me') + '</button><div class="nm"><div><h2>' + esc(Y.cleanName(p.name)) + '</h2><p>' + [esc(K.pos(p)), p.contract ? String(p.contract).slice(0, 4) + '년까지' : ''].filter(Boolean).join(', ') + '</p></div><strong>' + (has ? n1(p.rating, 1) : '–') + '<small>평점</small></strong></div><dl>' + V.slice(0, 6).map(function (x) { return '<div><dd>' + x[0] + '</dd><dt>' + x[1] + '</dt></div>'; }).join('') + '</dl><button type="button" class="go" data-pid="' + esc(p.name) + '"' + pid(p.id) + '>선수 창 열기</button>';
  }
  function row(p, pos, me, sm) {
    var sx = p.sts && p.sts[0], c = function (v) { return '<td>' + (+v ? v : '<i>-</i>') + '</td>'; }, r = +p.rating > 0 && +p.apps > 0 ? +p.rating : null;
    return '<tr data-uqpick="' + esc(p.name) + '" class="' + (p === me ? 'on' : '') + '"><td>' + (p.number || '') + '</td><td>' + Y.faceHtml(p.id, p.name, 'face nvx-f', 'me') + '</td><th scope="row"><button type="button" aria-pressed="' + (p === me) + '">' + esc(Y.cleanName(p.name)) + '</button>' + (sx ? '<s class="' + sx[1] + '" title="' + esc(sx[2]) + '">' + esc(sx[0]) + '</s>' : '') + '</th><td>' + esc(pos) + '</td>' + (sm ? '' : c(p.apps) + c(p.goals) + c(p.assists)) + '<td class="r' + (r >= 7.45 ? ' hi' : '') + '">' + (r != null ? n1(r, 1) : '–') + '</td></tr>';
  }
  function squad(d, K) {
    look(); pid = K.pid; last = [d, K]; if (!K.players.length) return '';
    var X = K.xi, by = {}, on = {}, IJ = {}, m = 0, w = 0; (d.injuries || []).forEach(function (i) { IJ[i.player] = i; }); K.players.forEach(function (p) { by[p.name] = p; if (p.rating > 0 && p.minutes) { m += p.rating * p.minutes; w += p.minutes; } }); if (pick && !by[pick]) pick = ''; K.best = by[(regular(d)[0] || {}).name];
    var A = X && X.list.length ? X.list.filter(function (s) { return s.p; }).map(function (s) { return [by[s.p.name] || s.p, short(s.pos)]; }) : [], has = A.length > 0; if (!has) A = K.players.map(function (p) { return [p, short(K.pos(p))]; });
    A.forEach(function (a) { on[a[0].name] = 1; }); var me = pickOf(K), G = [[], [], [], []]; A.forEach(function (a) { G[line(a[1])].push(a); });
    var sub = K.players.filter(function (p) { return !on[p.name]; }).sort(function (a, b) { return (+b.minutes || 0) - (+a.minutes || 0) || (+b.rating || 0) - (+a.rating || 0); }), hurt = K.players.filter(function (p) { return p.injured; }), T = function (L, cls) { return '<table class="' + cls + '"><tbody>' + L.map(function (p) { return row(p, short(K.pos(p)), me, 1); }).join('') + '</tbody></table>'; };
    return '<div class="nvq">' + '<section class="nvx nvx-xi"><table><thead><tr><th colspan="3">' + (has ? '선발 11' + (X.form ? ', ' + esc(X.form) : '') : '선수단 ' + A.length + '명') + '</th><th></th><th>경기</th><th>골</th><th>도움</th><th>평점</th></tr></thead>' + G.map(function (g, i) { return g.length ? '<tbody><tr class="k"><th colspan="8">' + GR[i] + '</th></tr>' + g.map(function (a) { return row(a[0], a[1], me); }).join('') + '</tbody>' : ''; }).join('') + '</table></section><section class="nvq-me" id="uqPanel">' + big(d, K) + '</section><div class="nvq-sd">'
      + (sub.length ? panel('nvq-sb', '교체 선수', T(sub.slice(0, 8), 'sm') + (sub.length > 8 ? '<details><summary>나머지 ' + (sub.length - 8) + '명</summary>' + T(sub.slice(8), 'sm') + '</details>' : ''), '', '출전 시간 많은 순') : '')
      + (hurt.length ? panel('nvq-in', '부상', '<ul>' + hurt.slice(0, 5).map(function (p) { return '<li><button type="button" data-pid="' + esc(p.name) + '"' + pid(p.id) + '>' + esc(Y.cleanName(p.name)) + '</button><em title="' + esc(IJ[p.name] ? IJ[p.name].what || '' : '') + '">' + esc(IJ[p.name] && (IJ[p.name].duration || IJ[p.name].what) || '회복 중') + '</em></li>'; }).join('') + '</ul>', '', hurt.length + '명') : '')
      + panel('nvq-tm', '팀', '<div class="t"><div><b>' + (w ? n1(m / w, 2) : '–') + '</b><span>평균 평점</span></div><div><b>' + (K.n.age ? n1(K.n.age, 1) : '–') + '</b><span>평균 나이</span></div><button type="button" data-sq-contract="1"><b>' + K.n.exp + '명</b><span>계약 1년 이내</span></button></div>' + (K.n.out ? '<p class="e">정보를 받지 못한 선수가 ' + K.n.out + '명 있어요.</p>' : '')) + '</div></div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.nvh [data-ownmore]'), q = e.target.closest && e.target.closest('[data-uqpick]');
    if (b) { try { localStorage.setItem('yagobi.own.more', b.getAttribute('data-ownmore')); } catch (er) { } if (S.data && Y.redrawNow) Y.redrawNow(); }
    if (q && last && $('uqPanel')) {
      pick = q.getAttribute('data-uqpick'); $('uqPanel').innerHTML = big(last[0], last[1]);
      [].forEach.call(document.querySelectorAll('[data-uqpick]'), function (x) { var o = x.getAttribute('data-uqpick') === pick; x.classList.toggle('on', o); x.querySelector('button').setAttribute('aria-pressed', o); });
    }
  });
  // 작은 얼굴 사진은 크게 늘리지 않아요 (흐려 보여서)
  document.addEventListener('load', function (e) { var i = e.target, w; if (i && i.tagName === 'IMG' && i.classList.contains('nvx-man') && i.naturalHeight < 400 && (w = i.closest('.nvq-me>.ph'))) w.classList.add('lores'); }, true);
  Y.mods[ID] = { paint: paint, close: close, home: home, squad: squad };
})();
