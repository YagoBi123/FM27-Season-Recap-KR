/* 잉글랜드 중계 (skins/claude-epl): 대회 큰 세트의 앱 테마. dev/skins/comp/build.py 가 core.js 와 epl.js 를 이어 붙여 만들어요. 여기를 직접 고치지 마세요. comp-set-v1
   그림은 모두 직접 그린 것이고 실제 대회 로고와 글꼴은 쓰지 않아요. */
(function () {
  'use strict';
  var Y = window.YG, ID = 'claude-epl', SH = 'epl-shell'; if (!Y || !Y.mods || Y.mods[ID]) return;
  var $ = function (i) { return document.getElementById(i); }, esc = Y.esc, S = Y.state, clean = function (n) { return Y.cleanName(n || ''); };
  var OK = function (v) { return v !== null && v !== undefined && v !== '' && isFinite(+v); };
  var n1 = function (v, k) { return (+v).toFixed(k); }, sign = function (v) { return v > 0 ? '+' + v : v < 0 ? '−' + -v : '0'; };
  var RES = { W: '승', D: '무', L: '패' }, TH = {};
  var last = function (n) { n = clean(n); var p = n.split(' '); return p[p.length - 1] || n; };
  var rnd = function (n) { var x = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };

  // ── 틀: 왼쪽 메뉴의 단추를 그대로 위로 옮겨요 (연결은 그대로) ──
  var HOME = {};
  function move(id, to, before) {
    var el = $(id); if (!el || !to) return;
    if (!HOME[id]) HOME[id] = [el.parentNode, el.nextSibling];
    if (el.parentNode !== to || (before && el.nextSibling !== before)) to.insertBefore(el, before || null);
  }
  function font() { if (!TH.fonts || $('cpFont')) return; var s = document.createElement('style'); s.id = 'cpFont'; s.textContent = Object.keys(TH.fonts).map(function (k) { return '@font-face{font-family:"YCP-' + k + '";src:url(data:font/woff2;base64,' + TH.fonts[k] + ') format("woff2");font-display:block}'; }).join(''); document.head.appendChild(s); }   // 숫자와 라틴 글자만 든 작은 글꼴. 쓰는 대회의 것만 브라우저가 읽어요
  function papers() { if ($('cpPaper')) return; var l = document.createElement('link'); l.id = 'cpPaper'; l.rel = 'stylesheet'; l.href = '/v6-comp-paper.css?b=' + encodeURIComponent(window.BUILD_TAG || ''); document.head.appendChild(l); }   // 신문의 옷 (모든 대회 테마가 같이 써요)
  function paint(rooms, room, key) {
    var top = document.querySelector('header.top'), st = top && top.querySelector('.state'), B = document.body; if (!st) return;
    font(); papers(); if (TH.paint) TH.paint(); move('v6rooms', top, st);
    if ($('v6more')) move('notiBtn', st, $('v6more'));
    [['refresh', '지금 갱신'], ['thqBtn', '테마'], ['yfBtn', '찾기'], ['notiBtn', '설정'], ['v6moreb', '더 보기']].forEach(function (x) { var b = $(x[0]); if (b && !b.getAttribute('aria-label')) b.setAttribute('aria-label', x[1]); });
    B.classList.add(SH); if ('light' === 'light') B.classList.add('own-shell');
    B.classList.toggle('cp-full', key === 'now' || key === 'game' && B.classList.contains('cp-live'));
  }
  function close() {
    if (!Object.keys(HOME).length) return;
    document.body.classList.remove(SH, 'own-shell', 'cp-live', 'cp-full'); ['cpFont', 'cpPaper'].forEach(function (i) { if ($(i)) $(i).remove(); });
    Object.keys(HOME).reverse().forEach(function (id) { var el = $(id), h = HOME[id]; if (el && h[0]) h[0].insertBefore(el, h[1] && h[1].parentNode === h[0] ? h[1] : null); });
    HOME = {};
  }

  // ── 공통 조각 ──
  var pid = function () { return ''; };
  function day(s) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(s || '')); return m ? { y: +m[1], m: +m[2], d: +m[3], w: '일월화수목금토'[new Date(Date.UTC(+m[1], m[2] - 1, +m[3])).getUTCDay()] } : null; }
  function crest(d, K, name, cls) { cls = 'cpc ' + (cls || ''); return name === d.club ? (d.hasCrest ? '<img class="' + cls + '" src="/img/crest" alt="" onerror="this.style.visibility=\'hidden\'">' : '<i class="' + cls + ' no">' + esc(String(name || '').slice(0, 1)) + '</i>') : K && K.logo && K.logo(d, name, cls) || '<i class="' + cls + ' no">' + esc(String(name || '').slice(0, 1)) + '</i>'; }
  function face(p, cls) { return Y.faceHtml(p.id, p.name, 'face cpm ' + (cls || ''), 'me'); }
  function ftOver(m) { return !!(m && (m.done || /^\s*full\s*-?\s*time\s*$/i.test(String(m.period || '')))); }
  // FM 자리 표기를 짧은 표기로: D (C) → CB, AM (L) → LW
  function short(s) {
    s = String(s || '').toUpperCase().trim(); if (!s) return ''; s = s.split(/[,/]\s*/)[0];
    if (/^(GK|CB|LB|RB|LWB|RWB|CDM|CM|LM|RM|CAM|LW|RW|ST|CF)$/.test(s)) return s;
    var m = /^(GK|SW|WB|DM|AM|D|M|ST|S)\s*\(?([RLC]*)/.exec(s); if (!m) return s.slice(0, 3);
    var a = m[1], c = m[2], x = c.indexOf('C') >= 0 ? 'C' : c.charAt(0);
    return a === 'GK' ? 'GK' : a === 'SW' ? 'CB' : a === 'D' ? (x === 'L' ? 'LB' : x === 'R' ? 'RB' : 'CB') : a === 'WB' ? (x === 'L' ? 'LWB' : 'RWB') : a === 'DM' ? 'CDM' : a === 'M' ? (x === 'L' ? 'LM' : x === 'R' ? 'RM' : 'CM') : a === 'AM' ? (x === 'L' ? 'LW' : x === 'R' ? 'RW' : 'CAM') : 'ST';
  }
  function regular(d) { var A = (d.squad || []).filter(function (p) { return p && p.name; }), mx = A.reduce(function (m, p) { return Math.max(m, +p.minutes || 0); }, 1); return A.filter(function (p) { return +p.rating > 0 && +p.apps > 0 && (+p.minutes || 0) >= mx * .4; }).sort(function (a, b) { return b.rating - a.rating || (b.minutes || 0) - (a.minutes || 0); }); }
  function panel(cls, t, body, go, r) { return '<article class="cpx ' + cls + '"><h2>' + (go ? '<button type="button" ' + go + '>' + t + '</button>' : '<b>' + t + '</b>') + (r ? '<small>' + r + '</small>' : '') + '</h2>' + body + '</article>'; }
  function form(K, row) { var f = row ? K.form(row).f : ''; return f ? '<span class="cpf" title="최근 경기, 오른쪽이 가장 최근">' + f.split('').map(function (c) { return '<i class="' + c + '">' + RES[c] + '</i>'; }).join('') + '</span>' : ''; }
  // 유럽 대회 결승은 5월 17일부터 6월 15일 사이의 한 경기예요. FM은 첫 번째 팀을 홈으로 보내지만 중립 구장이라 '결승'으로 적어요
  function fin(g) { var c = String(g && g.comp || ''), s = String(g && g.stage || ''), x = String(g && g.date || '').slice(5, 10); return /(^|[^준])결승/.test(s) || /^(the )?final$/i.test(s.trim()) || /챔피언스 ?리그|유로파 ?리그|컨퍼런스 ?리그|Champions League|Europa League|Conference League/i.test(c) && x >= '05-17' && x <= '06-15'; }
  function stg(s) { return String(s || '').replace(/^[\s·]+/, ''); }   // 2차전은 '· 합계 4-0' 처럼 앞에 점이 붙어 와요
  function sn(p, x) { return '<b title="' + esc(clean(p.name)) + '">' + esc(last(p.name)) + (x ? '<s class="cp-2nd">' + x + '</s>' : '') + '</b>'; }   // 시즌의 선수 이름: 성만 크게, 다른 부문도 1위면 그 아래 한 줄
  var lng = function (o) { return String(o).length > 7 ? ' class="lng"' : ''; };
  function row(T, name) { var o = clean(name); return T.filter(function (x) { return clean(x.team) === o; })[0] || null; }

  // ── 홈에 쓰는 숫자 모으기 ──
  function winLine(me, T, nx) {   // 이 경기를 이기면 (승점 같으면 득실 → 다득점)
    var opR = nx && row(T, nx.opp); if (!me || !nx || nx.league === false || !opR) return '';
    if (me.played === 0) return '리그 첫 경기';
    var p = +me.points + 3, wg = (+me.gd || 0) + 1, wf = (+me.gf || 0) + 1, up = T.filter(function (r) { var g = +r.gd || 0; return !r.mine && +r.pos < +me.pos && (+r.points < p || +r.points === p && (g < wg || g === wg && (+r.gf || 0) <= wf)); });
    var near = T.filter(function (r) { return +r.pos === +me.pos - 1; })[0], und = T.filter(function (r) { return +r.pos === 2; })[0];
    if (+me.pos === 1) return und ? '이기면 2위와 ' + (p - und.points) + '점 차' : '';
    if (up.length) return '이기면 ' + (+me.pos - up.length) + '위까지';
    return near ? '이기면 ' + near.pos + '위와 ' + (near.points - p) + '점 차' : '';
  }
  // 유럽 대회 테마는 그 대회 경기만 모아요. FM이 36팀 순위는 보내지 않아서, 우리 성적만 보여 줘요.
  var CUP = { fa: /FA ?컵|FA Cup/i, lc: /카라바오|리그 ?컵|EFL ?컵|Carabao|League Cup|EFL Cup/i, cdr: /코파 ?델 ?레이|국왕컵|Copa del Rey/i, dfb: /포칼|Pokal/i, cit: /코파 ?이탈리아|Coppa Italia/i };   // 컵 경기 날에는 그 컵에서 지나온 경기
  function euroOf(d, K) {
    var RX = TH.euro || CUP[document.documentElement.getAttribute('data-comp') || '']; if (!RX) return null;
    var run = (d.cupRuns || []).filter(function (r) { return r && RX.test(r.name || ''); })[0], seen = {}, G = [], add = function (g, past) { var k = String(g.date || '').slice(0, 10); if (!k || seen[k]) return; seen[k] = 1; G.push({ date: k, opp: g.opp, home: g.home, res: g.res, gf: g.gf, ga: g.ga, stage: g.stage, comp: g.comp, past: past }); };
    ((run && run.games) || []).forEach(function (g) { if (g && g.opp && g.gf != null) add(g, 1); });
    (d.recent || []).forEach(function (g) { if (g && g.opp && g.gf != null && RX.test(g.comp || '')) add(g, 1); });
    if (run && run.next) add(run.next, 0);
    (d.next || []).forEach(function (g) { if (g && g.opp && RX.test(g.comp || '')) add(g, 0); });
    (Array.isArray(d.fixtures) ? d.fixtures : []).forEach(function (g) { if (g && g.o && RX.test(g.c || '')) add({ date: g.d, opp: g.o, home: g.h, res: g.r, gf: g.gf, ga: g.ga, comp: g.c }, g.gf != null); });
    G.sort(function (a, b) { return a.date.localeCompare(b.date); }); G = G.filter(function (g) { return g.past || !K.today || g.date >= String(K.today).slice(0, 10); }); if (!G.length) return null;
    var P = G.filter(function (g) { return g.past; }), c = function (r) { return P.filter(function (g) { return g.res === r; }).length; }, sum = function (k) { return P.reduce(function (t, g) { return t + (+g[k] || 0); }, 0); };
    return { games: G, n: P.length, w: c('W'), d: c('D'), l: c('L'), gf: sum('gf'), ga: sum('ga'), goal: run && run.objective || '', gs: String(run && run.objective || '').replace(run && run.name || '\u0000', '').replace(/UEFA |Champions League|Europa League|Conference League|챔피언스 ?리그|유로파 ?리그|컨퍼런스 ?리그/gi, '').replace(/^\s*최소한\s*/, '').replace(/(에|을|를)?\s*(진출|통과|우승|도달)하(라|기|세요)[.!]?\s*$/, ' $2').replace(/\s+/g, ' ').trim(), out: !!(run && run.status === 'out') };
  }
  function model(d, K) {
    var T = d._tableOld ? [] : (d.table || []).filter(function (r) { return r && r.team && OK(r.points); }).slice().sort(function (a, b) { return a.pos - b.pos; }), me = T.filter(function (r) { return r.mine; })[0] || null, L = K.nextOf() || [], nx = L[0] || null, H = { d: d, K: K, T: T, me: me, L: L, nx: nx, R: regular(d), euro: euroOf(d, K) };
    var P = (d.squad || []).filter(function (p) { return p && p.name; }), fit = P.filter(function (p) { return !p.injured; }); if (!fit.length) fit = P;
    H.star = fit.filter(function (p) { return +p.goals > 0; }).sort(function (a, b) { return b.goals - a.goals || (+b.rating || 0) - (+a.rating || 0); })[0] || H.R.filter(function (p) { return !p.injured; })[0] || fit.filter(function (p) { return !p.keeper && p.pos !== 'GK'; })[0] || fit[0] || null;
    H.starLine = H.star ? [H.star.goals ? H.star.goals + '골' : '', H.star.assists ? H.star.assists + '도움' : ''].filter(Boolean).join(' ') || (H.star.rating ? '평점 ' + n1(H.star.rating, 1) : '') : '';
    var apm = Math.min(5, Math.max(1, Math.round(((d.status || {}).played || 0) * .15))), RT = P.filter(function (p) { return +p.rating > 0 && (+p.apps || 0) >= apm; }).sort(function (a, b) { return b.rating - a.rating || (a.minutes || 0) - (b.minutes || 0); }), top = function (k) { return P.filter(function (p) { return +p[k] > 0; }).sort(function (a, b) { return b[k] - a[k] || (a.minutes || 0) - (b.minutes || 0); }); }, st = [], add = function (A, v, l) { var p = A[0], h = st.filter(function (x) { return x[0] === p; })[0]; if (!p) return; if (h) h[3] = h[3] || l + ' 1위 ' + v(p); else if (st.length < 3) st.push([p, v(p), l]); };   // 부문마다 진짜 1위. 이미 나온 선수면 그 카드에 한 줄 더 적고 다음 부문으로 가요
    add(top('goals'), function (p) { return p.goals; }, '골'); add(top('assists'), function (p) { return p.assists; }, '도움'); add(RT, function (p) { return n1(p.rating, 2); }, '평점'); add(top('cleanSheets'), function (p) { return p.cleanSheets; }, '무실점'); add(top('apps'), function (p) { return p.apps; }, '경기'); if (st.length < 3) { var r2 = RT.filter(function (p) { return !st.some(function (x) { return x[0] === p; }); })[0]; if (r2) st.push([r2, n1(r2.rating, 2), '평점', '평점 ' + (RT.indexOf(r2) + 1) + '위']); }
    H.stars = st;
    if (K.live) {
      var m = K.live, over = ftOver(m); H.st = 'live'; H.over = over; H.opp = clean(m.mineHome === false ? m.home : m.away); H.away = m.mineHome === false; H.comp = m.comp || '';
      H.big = [String(m.hs), '-', String(m.as)]; H.title = H.opp + '전'; H.dt = over ? '경기 종료' : String(m.time || '').split(':')[0] + '분 진행 중'; H.win = '';
      H.btn = [['경기 화면 보기', 'data-v6tab="game"', 1]];
    } else if (!nx) {
      H.st = d.seasonComplete || d.phase === 'review' ? 'end' : 'wait'; H.opp = ''; H.comp = H.st === 'end' ? String(d.season || '') + ' 시즌' : '';
      H.big = H.st === 'end' ? ['시', '즌', '끝'] : ['대', '기']; H.title = H.st === 'end' ? '이번 시즌이 끝났어요' : '일정을 기다려요'; H.dt = H.st === 'end' ? (me ? '최종 ' + me.pos + '위, 승점 ' + me.points : '기록을 한곳에 모았어요') : '일정이 정해지면 바로 보여 줄게요'; H.win = '';
      H.btn = H.st === 'end' ? [['시즌 결산 보기', 'data-v6tab="@report"', 1]] : [['선수단 보기', 'data-v6tab="squad@now"', 1]];
    } else {
      var D = day(nx.date), dd = K.today && nx.date ? K.between(K.today, nx.date) : null; H.st = 'next'; H.opp = clean(nx.opp); H.away = nx.home === false; H.comp = (nx.comp || '다음 경기') + (stg(nx.stage) ? ' ' + stg(nx.stage) : ''); H.stg = stg(nx.stage);
      H.big = dd === 0 ? ['오', '늘'] : dd === 1 ? ['내', '일'] : dd > 1 ? ['D', '-'].concat(String(Math.min(dd, 999)).split('')) : ['다', '음'];
      H.title = H.opp + '전'; H.dt = (D ? D.m + '월 ' + D.d + '일 ' + D.w + '요일' : '날짜 미정') + (fin(nx) ? ', 결승' : nx.home == null ? '' : H.away ? ', 원정' : ', 홈'); H.win = winLine(me, T, nx);
      H.btn = [['경기 전 한 장', 'data-hhone="1"', 1], ['상대 분석', 'data-v6tab="game"', 0]];
    }
    // 순위는 리그 경기에서만 나란히 비교해요. 유럽 대회와 컵은 1차전 점수, 없으면 홈과 원정
    var RX = TH.euro || CUP[document.documentElement.getAttribute('data-comp') || '']; H.lg = !!(nx && nx.league !== false && !(RX && RX.test(nx.comp || ''))); H.leg = null;
    if (nx && !K.live && !H.lg && H.euro && !/FA ?컵|FA Cup/i.test(nx.comp || '')) { var g1 = H.euro.games.filter(function (g) { return g.past && clean(g.opp) === clean(nx.opp) && !/합계/.test(g.stage || '') && K.between(g.date, nx.date) <= (TH.euro ? 10 : 35); }).pop(); if (g1) H.leg = [g1.gf, g1.ga]; }
    H.cn = K.live ? K.live.comp || '' : nx && nx.comp || ''; H.ko = /[가-힣]/.test(H.big[0]); H.or = H.opp ? row(T, H.opp) : null;
    return H;
  }
  function btns(H) { return '<div class="cpbs">' + H.btn.map(function (b, i) { return '<button type="button" class="cpb' + (b[2] ? ' on' : '') + '" ' + b[1] + '>' + b[0] + '</button>'; }).join('') + '</div>'; }
  // 지난 경기와 다음 경기 한 줄 (유럽 테마는 그 대회 경기만)
  function strip(H, n) {
    var d = H.d, K = H.K, eu = H.euro && H.euro.games.length > 2, past, next;
    if (eu) { past = H.euro.games.filter(function (g) { return g.past; }); next = H.euro.games.filter(function (g) { return !g.past; }); }
    else { past = (d.recent || []).filter(function (x) { return x && x.date && x.opp && x.gf != null; }).slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }); next = H.L; }
    var b = Math.min(next.length, Math.max(n - past.length, Math.ceil(n * .6))), A = past.slice(-Math.max(0, n - b) || past.length).slice(0, n - b ? undefined : 0), out = A.map(function (g) { return [g, 1]; }).concat(next.slice(0, b).map(function (g) { return [g, 0]; }));
    return out.map(function (z, i) {
      var g = z[0], p = z[1], o = clean(g.opp), D = day(g.date), mh = g.home !== false, r = row(H.T, o), rec = p ? K.lastRec(g) : null, on = !p && !K.live && H.nx && String(g.date).slice(0, 10) === String(H.nx.date).slice(0, 10);
      return { date: D ? D.m + '.' + D.d : '', w: D ? D.w : '', opp: o, home: fin(g) ? '결승' : g.home == null ? '' : mh ? '홈' : '원정', past: p, res: g.res || '', sc: p ? (mh ? g.gf + '-' + g.ga : g.ga + '-' + g.gf) : on ? (H.big[0] === 'D' ? H.big.join('') : H.big.join('')) : r && r.played !== 0 && !eu ? r.pos + '위' : '', on: on, no: eu && !(fin(g) && !/합계/.test(g.stage || '')) ? stg(g.stage) : '', attr: (on ? 'data-hhone="1"' : rec && rec.id ? 'data-mcsel="' + esc(rec.id) + '"' : 'data-v6tab="matches"') + ' title="' + esc((g.comp ? g.comp + '\n' : '') + o) + '"' };
    });
  }
  function table(H, n, xtra) {
    var T = H.T, me = H.me; if (!T.length) return ''; n = Math.min(n, T.length); var at = me ? T.indexOf(me) : 0, a = Math.max(0, Math.min(T.length - n, at - Math.floor((n - 1) / 2)));
    return '<table class="cpr"><tbody>' + T.slice(a, a + n).map(function (r) { return '<tr class="' + (r.mine ? 'me' : '') + '"><td class="z-' + esc(r.zone || 'no') + '"' + (H.K.zone(r.zone) ? ' title="' + esc(H.K.zone(r.zone)) + '"' : '') + '>' + r.pos + '</td><td><span>' + crest(H.d, H.K, r.team) + '<em>' + esc(r.team) + '</em></span></td><td>' + sign(+r.gd || 0) + '</td><td><b>' + r.points + '</b></td></tr>'; }).join('') + '</tbody></table>';
  }
  var tblGo = 'data-v6tab="predict"', played = function (H) { return H.me && H.me.played ? H.me.played + '경기' : ''; };
  // 할 일이 적은 날은 빈칸으로 두지 않고, 위 띠에 없는 다음 일정과 부상 선수로 채워요
  function more(H, n) {
    if (n < 1) return ''; var seen = {}, said = H.K.rows.map(function (r) { return r.t; }).join(' '), R = [];
    strip(H, 8).forEach(function (g) { seen[g.date + g.opp] = 1; });
    H.L.forEach(function (g) { var D = day(g.date), o = clean(g.opp); if (!D || seen[D.m + '.' + D.d + o]) return; R.push(['data-v6tab="matches"', o, D.m + '.' + D.d + ' ' + D.w + (fin(g) ? ', 결승' : g.home == null ? '' : g.home ? ', 홈' : ', 원정') + (g.comp ? ', ' + g.comp : ''), '일정']); });
    (H.d.injuries || []).forEach(function (i) { if (i && i.player && said.indexOf(i.player) < 0) R.push(['data-pid="' + esc(i.player) + '"', clean(i.player), [i.what, i.duration].filter(Boolean).join(', '), '부상']); });
    return R.slice(0, n).map(function (r) { return '<li><button type="button" ' + r[0] + '><span><b>' + esc(r[1]) + '</b><small>' + esc(r[2]) + '</small></span><em class="q">' + r[3] + '</em></button></li>'; }).join('');
  }
  function todoList(H, n) {
    var L = H.K.rows, tip = L.length ? '' : H.K.tip(), x = more(H, L.length ? (n || 3) - L.length : 2);
    if (!L.length && x) return '<p class="cpe">' + esc(tip || '급한 일은 없어요.') + '</p><ul class="cpt">' + x + '</ul>';
    return L.length ? '<ul class="cpt">' + L.slice(0, n || 3).map(function (r) { var p = String(r.t).split(' · '); return '<li><button type="button" data-bfall="1"><span><b>' + esc(p[0]) + '</b>' + (p[1] ? '<small title="' + esc(p.slice(1).join(', ')) + '">' + esc(p.slice(1).join(', ')) + '</small>' : '') + '</span><em class="' + r.lv + '">' + (r.lv === 'bad' ? '급함' : '확인') + '</em></button></li>'; }).join('') + x + '</ul>' : '<p class="cpe">' + esc(tip || '급한 일이 없어요. 바로 진행해도 돼요.') + '</p>';
  }
  function money(d) {
    var m = d.market || {}, B = d.board || {}, F = d.supporters || {}, V = [];
    if (m.transferBudget != null) V.push(['이적 예산', m.transferBudget]); if (m.wageLeft) V.push(['주급 ' + (m.wageLeftRaw < 0 ? '초과' : '여유'), String(m.wageLeft).replace(/^-/, ''), m.wageLeftRaw < 0]);
    [['이사회', B.overall], ['팬', F.overall]].forEach(function (x) { if (!x[1]) return; var g = Y.boardGist ? Y.boardGist(x[1]) || x[1] : x[1]; V.push([x[0], g, /불만|나쁨|위태|불안/.test(g)]); });
    return V.length ? '<dl class="cpd">' + V.map(function (x) { return '<div' + (String(x[1]).length > 9 ? ' class="w"' : '') + '><dt>' + x[0] + '</dt><dd' + (x[2] ? ' class="bad"' : '') + ' title="' + esc(x[1]) + '">' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' : '';
  }
  var todo = function (H, cls) { return panel('cp-td ' + (cls || ''), '오늘 볼 것', todoList(H) + money(H.d), 'data-bfall="1"', H.K.rows.length ? H.K.rows.length + '건' : ''); };
  function home(d, K) {
    font(); pid = K.pid; var H = model(d, K);
    return '<div class="cph st-' + H.st + ' n' + H.big.length + (H.ko ? ' ko' : '') + (H.T.length ? '' : ' notb') + (H.star ? '' : ' nost') + '">' + TH.home(H)
      + '<p class="cp-mr"><button type="button" data-ownmore="' + (K.more ? 0 : 1) + '">' + (K.more ? '홈 카드 접기' : '홈 카드 더 보기') + '</button></p></div>';
  }

  // ── 선수단 › 한눈에 ──
  var pick = '', Q = null;
  function line(s) { return s === 'GK' ? 0 : /B$/.test(s) ? 1 : /^(ST|CF)$/.test(s) ? 3 : 2; }
  var rate = function (p) { return +p.rating > 0 && +p.apps > 0 ? n1(p.rating, 1) : '–'; };
  function vals(p) {
    var at = Q.R.map(function (q) { return q.name; }).indexOf(p.name), V = [], add = function (v, l) { if (v != null && v !== '') V.push([v, l]); };
    add(p.apps || 0, '경기'); if (p.keeper) { add(p.cleanSheets, '무실점'); add(p.conceded, '실점'); } else { add(p.goals || 0, '골'); add(p.assists || 0, '도움'); } if (OK(p.xg) && !p.keeper) add(n1(p.xg, 1), '기대 득점'); add(at >= 0 ? at + 1 + '위' : '', '팀 내 평점'); add(OK(p.cond) ? Math.round(p.cond) + '%' : '', '컨디션'); add(p.minutes ? (+p.minutes).toLocaleString('ko-KR') : '', '출전 분'); add(p.age ? p.age + '세' : '', '나이'); add(p.contract ? String(p.contract).slice(0, 4) : '', '계약');
    return V.slice(0, 6);
  }
  var stats = function (p) { return '<dl class="cps">' + vals(p).map(function (x) { return '<div><dd>' + x[0] + '</dd><dt>' + x[1] + '</dt></div>'; }).join('') + '</dl>'; };
  var open = function (p, cls) { return 'data-pid="' + esc(p.name) + '"' + pid(p.id); };
  var tag = function (p) { var s = p.sts && p.sts[0]; return s ? '<s class="' + s[1] + '" title="' + esc(s[2]) + '">' + esc(s[0]) + '</s>' : ''; };
  function man(p, cls, html, style) { var on = p === Q.me; return '<button type="button" class="cp-p ' + cls + (on ? ' on' : '') + '" data-uqpick="' + esc(p.name) + '" aria-pressed="' + on + '"' + (style ? ' style="' + style + '"' : '') + ' title="' + esc(clean(p.name)) + '">' + html + '</button>'; }
  function squad(d, K) {
    font(); pid = K.pid; if (!K.players.length) return '';
    var X = K.xi, by = {}, on = {}, m = 0, w = 0, IJ = {}; (d.injuries || []).forEach(function (i) { IJ[i.player] = i; });
    K.players.forEach(function (p) { by[p.name] = p; if (p.rating > 0 && p.minutes) { m += p.rating * p.minutes; w += p.minutes; } }); if (pick && !by[pick]) pick = '';
    Q = { d: d, K: K, R: regular(d), avg: w ? n1(m / w, 2) : '–', form: X && X.form || '' };
    var A = X && X.list.length ? X.list.filter(function (s) { return s.p; }).map(function (s) { return { p: by[s.p.name] || s.p, pos: short(s.pos), x: s.x, y: s.y }; }) : []; Q.has = A.length >= 7;
    if (!Q.has) { var u = {}, B = K.players.filter(function (p) { return !p.injured; }).sort(function (a, b) { return (+b.minutes || 0) - (+a.minutes || 0); }), g = B.filter(function (p) { return p.keeper || short(K.pos(p)) === 'GK'; })[0]; A = (g ? [g] : []).concat(B.filter(function (p) { return p !== g && short(K.pos(p)) !== 'GK'; }).slice(0, g ? 10 : 11)).map(function (p) { return { p: p, pos: short(K.pos(p)) }; }); }
    A.forEach(function (a) { a.ln = line(a.pos); on[a.p.name] = 1; }); A = A.map(function (a, i) { return [a, i]; }).sort(function (a, b) { return a[0].ln - b[0].ln || a[1] - b[1]; }).map(function (z) { return z[0]; });
    if (!Q.has) [0, 1, 2, 3].forEach(function (k) { var R = A.filter(function (a) { return a.ln === k; }); R.forEach(function (a, i) { a.x = 50 + (i - (R.length - 1) / 2) * Math.min(30, 84 / Math.max(1, R.length - 1 || 1)); a.y = [90, 70, 46, 22][k]; }); });
    if (Q.has) { var lo = Math.min.apply(0, A.map(function (a) { return a.y; })), hi = Math.max.apply(0, A.map(function (a) { return a.y; })); A.forEach(function (a) { a.y = 18 + (a.y - lo) / (hi - lo || 1) * 72; }); }
    Q.xi = A; Q.me = by[pick] || by[(Q.R[0] || {}).name] || A[0] && A[0].p || K.players[0];
    Q.sub = K.players.filter(function (p) { return !on[p.name]; }).sort(function (a, b) { return (+b.minutes || 0) - (+a.minutes || 0) || (+b.rating || 0) - (+a.rating || 0); });
    Q.hurt = K.players.filter(function (p) { return p.injured; }).map(function (p) { return [p, esc(IJ[p.name] && (IJ[p.name].duration || IJ[p.name].what) || '회복 중')]; });
    return '<div class="cpq">' + TH.squad(Q) + '</div>';
  }
  var side = function () { return Q.hurt.length ? '부상 ' + Q.hurt.length + '명: ' + Q.hurt.slice(0, 2).map(function (h) { return esc(last(h[0].name)) + ' ' + h[1]; }).join(', ') : '모두 뛸 수 있어요'; };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.cph [data-ownmore]'), q = e.target.closest && e.target.closest('.cpq [data-uqpick]');
    if (document.documentElement.getAttribute('data-uiskin') !== ID) return;
    if (b) { try { localStorage.setItem('yagobi.own.more', b.getAttribute('data-ownmore')); } catch (er) { } if (S.data && Y.redrawNow) Y.redrawNow(); }
    if (q && Q && $('uqPanel')) {
      pick = q.getAttribute('data-uqpick'); Q.me = Q.K.players.filter(function (p) { return p.name === pick; })[0] || Q.me; $('uqPanel').innerHTML = TH.big(Q.me, Q);
      [].forEach.call(document.querySelectorAll('.cpq [data-uqpick]'), function (x) { var o = x.getAttribute('data-uqpick') === pick; x.classList.toggle('on', o); x.setAttribute('aria-pressed', o); });
    }
  });

  // ── 경기 중 위쪽 판 (mod-cast.js 가 불러요). P = 매치센터가 이미 만든 값 ──
  function flowBars(P, n) {   // 구간마다 누가 더 밀어붙였는지 (-1 ~ 1)
    var pts = P.L.pts || [], B = [], i, W = 90 / n; for (i = 0; i < n; i++) B.push(0); if (pts.length < 3) return null;
    var q = function (a, b, k) { return (b[k] || 0) - (a[k] || 0); };
    for (i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i], v = (q(a, b, 'hx') - q(a, b, 'ax')) * 6 + (q(a, b, 'hh') - q(a, b, 'ah')) * .7 + (q(a, b, 'hs') - q(a, b, 'as')) * 1.5; B[Math.max(0, Math.min(n - 1, Math.floor(((b.t || 0) - .01) / W)))] += P.mh ? v : -v; }
    var C = B.map(function (v, k) { return ((B[k - 2] || 0) + 2 * (B[k - 1] || 0) + 3 * v + 2 * (B[k + 1] || 0) + (B[k + 2] || 0)) / 9; }), mx = Math.max(.35, Math.max.apply(null, C.map(Math.abs)));
    return C.map(function (v) { return v / mx; });
  }
  function live(P, over) {
    var m = P.m, d = P.d, mh = !!P.mh, V = { P: P, m: m, d: d, mh: mh, over: !!over || ftOver(m), hs: +m.hs || 0, as: +m.as || 0, h: clean(m.home), a: clean(m.away), min: Math.max(0, Math.min(90, Math.round(P.min || 0))) }; pid = Y.pidAttr || pid; font();
    V.K = { logo: function (d, n, c) { var t = Y.teamLogo ? Y.teamLogo(d, n, c) : '', l = n === V.h ? m.homeLogo : n === V.a ? m.awayLogo : null; return t || (l != null && Y.logoSrc ? '<img class="' + c + '" src="' + Y.logoSrc(l, n) + '" alt="" onerror="this.style.visibility=\'hidden\'">' : ''); } };
    var pe = String(m.period || ''); V.per = V.over ? '종료' : /half\s*-?\s*time/i.test(pe) ? '하프타임' : /extra/i.test(pe) ? '연장' : /pen/i.test(pe) ? '승부차기' : (P.min || 0) > 45 || /second/i.test(pe) ? '후반' : '전반';
    V.clock = V.over || V.per === '하프타임' ? '' : (P.min || 0) + '\'';
    var sq = {}; (d.squad || []).forEach(function (p) { if (p && p.name) sq[clean(p.name)] = p; }); V.sq = sq;
    V.goals = (P.L.ev || []).filter(function (e) { return e && e.k === 'goal' && OK(e.t); }).sort(function (a, b) { return a.t - b.t; }).map(function (e) { var us = !!e.home === mh, p = us ? sq[clean(e.who)] : null; return { t: Math.round(e.t), who: last(e.who) || (us ? '우리 골' : '상대 골'), full: clean(e.who), us: us, home: !!e.home, p: p, og: e.og, n: 0 }; });
    V.goals.forEach(function (g, i) { if (!g.us || !g.p) return; var today = V.goals.filter(function (x) { return x.full === g.full && x.us; }), k = today.indexOf(g) + 1; g.n = (+g.p.goals || 0) + (over ? k - today.length : k); });
    V.list = function (home) { return V.goals.filter(function (g) { return g.home === home; }).map(function (g) { return esc(g.who) + ' ' + g.t + '\''; }).join(', '); };
    V.men = ((mh ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.name && !p.gone && p._mtOff !== true && !(p.off != null && !isNaN(p.off)) && !p.red; }).slice(0, 11).map(function (p) { var s = sq[clean(p.name)] || {}; return { name: p.name, id: p.id != null ? p.id : s.id, no: p.number || p.no || s.number || '', r: +p.rating > 0 ? n1(p.rating, 1) : '–', g: V.goals.filter(function (x) { return x.us && x.full === clean(p.name); }) }; });
    var pj = null; try { pj = Y.liveProj && (over ? null : Y.liveProj(d, m, mh ? V.hs : V.as, mh ? V.as : V.hs)); } catch (e) { pj = null; }
    var TT = pj && pj.T || null, me = TT && TT.filter(function (r) { return r && r.mine; })[0], was = (d.table || []).filter(function (r) { return r && r.mine; })[0];
    try { if (me && Y.mcLeagueMatch && !Y.mcLeagueMatch(d, m)) me = null; } catch (e) { }
    V.now = me ? { T: TT, pos: me.pos, pts: me.points, mv: was && was.pos != null ? was.pos - me.pos : 0 } : null;
    V.co = V.now ? (V.now.mv > 0 ? V.now.mv + '칸 위로' : V.now.mv < 0 ? -V.now.mv + '칸 아래로' : '지금 순위 그대로') : '';
    V.marks = function (gap) { var L = {}, R = []; V.goals.forEach(function (g) { var c = L[g.us]; if (c && g.t - c.z < gap) { c.L.push(g); c.z = g.t; } else R.push(L[g.us] = { us: g.us, t: g.t, z: g.t, L: [g] }); }); return R; };   // 가까운 시간의 골은 이름표 하나로 묶어요 (겹치지 않게)
    V.flow = function (n) { return flowBars(P, n); };
    document.body.classList.add('cp-live', 'cp-full');
    return TH.live(V);
  }
  var side2 = function (V, home, cls) { return '<div class="cplv-t ' + (home ? 'hm' : 'aw') + (home === V.mh ? ' us' : '') + '">' + crest(V.d, V.K, home ? V.h : V.a, 'big') + '<div><b title="' + esc(home ? V.h : V.a) + '">' + esc(home ? V.h : V.a) + '</b><small>' + (V.list(home) || '&nbsp;') + '</small></div></div>'; };
  // 작은 얼굴 사진은 크게 늘리지 않아요 (흐려 보여서)
  document.addEventListener('load', function (e) { var i = e.target, w; if (i && i.tagName === 'IMG' && i.classList.contains('cpm') && i.naturalHeight < 400 && (w = i.closest('.cp-big'))) w.classList.add('lores'); }, true);

  // 여러 테마가 같이 쓰는 큰 조각
  // 그래픽 폴더에 대회 로고나 트로피가 있으면 그것부터 보여 줘요 (없으면 자리를 비우고, 다시 묻지 않아요)
  var MISS = {}, CID = { cups: 'fa', roar: 'uel', road: 'ecl' };
  function drawn() {   // 폴더에 로고가 없으면, 대회 날에는 우리가 그린 표시
    var M = Y.mods, id = M.compday && M.compday.now() || document.documentElement.dataset.comp || CID['epl'] || 'epl'; if (!id) return '';
    if (!M.compart) { if (Y.loadMod) Y.loadMod('compart', function () { [].forEach.call(document.querySelectorAll('.cp-em[data-em]'), function (e) { e.innerHTML = M.compart.svg(e.getAttribute('data-em'), 100); e.removeAttribute('data-em'); }); }); return '<span class="cp-em" data-em="' + id + '"></span>'; }
    return '<span class="cp-em">' + M.compart.svg(id, 100) + '</span>';
  }
  function pack(kind, n, cls) { var u = '/img/' + kind + '/' + encodeURIComponent(n || ''); return !n || MISS[u] ? (cls === 'lg' ? drawn() : '') : '<img class="cp-pk ' + cls + '" src="' + u + '" alt="">'; }
  document.addEventListener('error', function (e) { var i = e.target; if (i && i.tagName === 'IMG' && i.classList.contains('cp-pk')) { MISS[i.getAttribute('src')] = 1; if (i.classList.contains('lg')) i.outerHTML = drawn(); else i.remove(); } }, true);
  // 가운데 로고가 흰색이면 하얀 빛 대신 푸른 바탕을 깔아요 (진한 로고도 흰 로고도 읽히게)
  document.addEventListener('load', function (e) { var i = e.target, x, q, l = 0, a = 0; if (!i || !i.classList || !i.classList.contains('nv-li')) return; try { x = document.createElement('canvas'); x.width = x.height = 32; x = x.getContext('2d'); x.drawImage(i, 0, 0, 32, 32); q = x.getImageData(0, 0, 32, 32).data; for (var k = 0; k < q.length; k += 4) { a += q[k + 3]; l += q[k + 3] * (q[k] * .3 + q[k + 1] * .59 + q[k + 2] * .11); } i.parentNode.classList.toggle('wt', a > 0 && l / a > 190); } catch (er) { } }, true);
  function hero(H) { return '<div class="cp-tx"><b class="cp">' + pack('complogo', H.cn, 'lg') + esc(H.comp) + '</b><h1>' + H.big.join('') + '</h1><h2>' + esc(H.title) + '</h2><p>' + esc(H.dt) + (H.win ? '<br>' + esc(H.win) : '') + '</p>' + btns(H) + pack('comp', H.cn, 'tr') + '</div>' + (H.star ? '<button type="button" class="cp-big" ' + open(H.star) + ' aria-label="' + esc(clean(H.star.name)) + ' 선수 창 열기">' + face(H.star) + '</button>' : ''); }
  var who = function (p) { return [p.number ? p.number + '번' : '', esc(Q.K.pos(p))].filter(Boolean).join(', '); };
  function subs(cls) { return panel('cp-sb ' + cls, '교체 선수', '<div class="g">' + Q.sub.slice(0, 8).map(function (p) { return man(p, 'sb', '<i>' + face(p) + '</i><b>' + esc(last(p.name)) + '</b><small>' + esc(short(Q.K.pos(p))) + ' ' + rate(p) + '</small>' + tag(p)); }).join('') + '</div>', '', side()); }
  function flags(V, cls) { return V.marks(12).map(function (c) { return '<span class="' + cls + ' ' + (c.us ? 'u' : 'o') + (c.t > 60 ? ' cp-lf' : '') + '" style="left:' + Math.min(99, Math.min(90, c.t > 60 ? c.z : c.t) / .9).toFixed(1) + '%"><b>' + c.L.map(function (g) { return g.t + '\' ' + esc(g.who); }).join(', ') + '</b></span>'; }).join(''); }
  function nowLine(V) { return V.now ? '<span class="cp-nw">이대로면 <b>' + V.now.pos + '위</b> ' + V.now.pts + '점, ' + V.co + '</span>' : ''; }

  // ── 두 팀 색과 줄임 이름, 그리고 대회마다 모양이 다른 큰 점수판 (모양은 대회 css 가 정해요) ──
  var INK = '#0b0d14', HEX = /^#[0-9a-f]{6}$/i, CREST = {}, ABB = { 'mancity': 'MCI', 'manchestercity': 'MCI', 'manutd': 'MUN', 'manunited': 'MUN', 'manchesterunited': 'MUN', 'westham': 'WHU', 'westhamunited': 'WHU', 'westbrom': 'WBA', 'astonvilla': 'AVL', 'crystalpalace': 'CRY', 'nottinghamforest': 'NFO', 'nottmforest': 'NFO', 'brighton': 'BHA', '맨체스터시티': '맨시티', '맨체스터유나이티드': '맨유', '맨체스터유나이티드fc': '맨유' };
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, hex = function (c) { return '#' + c.map(function (v) { return ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2); }).join(''); };
  var lum = function (h) { var l = rgb(h).map(function (v) { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; };
  var ink = function (h) { return 1.05 / (lum(h) + .05) >= 3.2 ? '#fff' : INK; };
  var near = function (a, b) { var x = rgb(a), y = rgb(b); return Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]) < 120; };
  var mine = function (d) { return HEX.test(d && d.color || '') ? d.color : '#5b1fb8'; };
  function code(n) { n = clean(n); var k = n.toLowerCase().replace(/[^a-z0-9가-힣]/g, ''); if (ABB[k]) return ABB[k]; return /[가-힣]/.test(n) ? n.split(' ')[0].slice(0, 7) : (n.replace(/^(AFC|FC|CF|AC|AS|SC)\s+/i, '').replace(/[^A-Za-z]/g, '').slice(0, 3) || n.slice(0, 3)).toUpperCase(); }
  // 다섯 글자가 넘는 이름은 자르지 않고, 네 글자 폭에 맞게 글자를 줄여요 (미들즈브러)
  function fit(c) { return /[가-힣]/.test(c) && c.length > 4 ? '<span style="font-size:' + (3.9 / c.length).toFixed(3) + 'em">' + esc(c) + '</span>' : esc(c); }
  var len = function (c) { return Math.min(/[가-힣]/.test(c) ? 4 : 9, c.length); };
  // 구단 그림에서 가장 많이 쓴 색. 한 구단에 한 번만 읽고, 못 읽으면 진한 보라로 둬요
  function crestCol(src, then) {
    if (CREST[src]) return CREST[src]; if (CREST[src] === '') return ''; CREST[src] = '';
    var i = new Image(); i.onload = function () { try {
      var c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), B = {}, best = '', q; c.width = c.height = 28; x.drawImage(i, 0, 0, 28, 28); q = x.getImageData(0, 0, 28, 28).data;
      for (var k = 0; k < q.length; k += 4) { if (q[k + 3] < 200) continue; var mx = Math.max(q[k], q[k + 1], q[k + 2]), mn = Math.min(q[k], q[k + 1], q[k + 2]), key = (q[k] >> 5) + '.' + (q[k + 1] >> 5) + '.' + (q[k + 2] >> 5), b = B[key] = B[key] || [0, 0, 0, 0, 0]; b[0] += q[k]; b[1] += q[k + 1]; b[2] += q[k + 2]; b[3]++; b[4] += .25 + (mx - mn) / 255 * (mx > 60 ? 1 : .5); }
      Object.keys(B).forEach(function (k) { if (!best || B[k][4] > B[best][4]) best = k; }); if (best) { best = B[best]; CREST[src] = hex([best[0] / best[3], best[1] / best[3], best[2] / best[3]]); then(CREST[src]); }
    } catch (e) { } }; i.src = src;
  }
  function away(us, c) { if (!HEX.test(c || '')) c = near(us, '#241a33') ? '#6d28c9' : '#241a33'; if (near(us, c)) c = lum(c) > .16 ? hex(rgb(c).map(function (v) { return v * .45; })) : '#f4f2f6'; return c; }
  var vars = function (a, b) { return '--ca:' + a + ';--ia:' + ink(a) + ';--cb:' + b + ';--ib:' + ink(b); };
  // 두 팀 색: h 는 왼쪽이 홈. given 은 경기 자료가 준 상대 색
  function pair(d, crestHtml, given, usHome) {
    var us = mine(d), m = /src="([^"]+)"/.exec(crestHtml || ''), put = function (c) { var o = away(us, c); return vars(usHome ? us : o, usHome ? o : us); };
    var c = given || m && crestCol(m[1].replace(/&amp;/g, '&'), function (v) { [].forEach.call(document.querySelectorAll('.is-two,.kb-two'), function (e) { e.style.cssText = put(v); }); });
    return put(c);
  }
  var ko = function (c) { return /[가-힣]/.test(c); };
  function bug(o) {
    var one = function (t, k) { var c = t.code || code(t.n); return '<div class="bt ' + k + (t.us ? ' us' : '') + (t.none ? ' none' : '') + '"><span class="cr">' + (t.cr || '') + '</span><b class="cd n' + len(c) + (ko(c) ? ' h' : '') + '" title="' + esc(t.n) + '">' + fit(c) + '</b><span class="nm"><b>' + esc(t.n) + '</b>' + (t.sub ? '<small>' + t.sub + '</small>' : '') + '</span><strong class="dg d' + String(t.dg).length + (t.k ? ' ' + t.k : '') + '">' + (t.k ? '<b>' + t.dg + '</b>' : t.dg) + (t.u ? '<i>' + t.u + '</i>' : '') + '</strong></div>'; };
    return '<div class="cpkb"><span class="k-em">' + (pack('complogo', o.cn, 'lg') || drawn()) + '</span><div class="k-ck' + (ko(o.ck) ? ' h' : '') + ' c' + o.ck.length + '"><b>' + esc(o.ck) + '</b>' + (o.per ? '<small>' + esc(o.per) + '</small>' : '') + '</div>' + one(o.a, 'l') + one(o.b, 'r') + '</div>';
  }
  function team2(H, n) { var us = n === H.d.club, r = us ? H.me : row(H.T, n), p = r && r.played !== 0;
    if (H.st === 'next' && (!H.lg || !(H.me && H.or && H.me.played !== 0))) {
      var ho = fin(H.nx) ? '결승' : H.nx.home == null ? '중립' : us === !H.away ? '홈' : '원정';
      return { n: n, us: us, cr: crest(H.d, H.K, n, 'big'), sub: p ? '리그 ' + r.pos + '위' : '', dg: H.leg ? H.leg[us ? 0 : 1] : ho, u: H.leg ? '1차전' : '', k: H.leg ? 'cpleg' : 'cpha' };
    }
    return { n: n, us: us, cr: crest(H.d, H.K, n, 'big'), sub: p ? '승점 ' + r.points : '', dg: p ? r.pos : '–', u: p ? '위' : '' }; }
  // 홈 맨 위: 점수판 + 그 대회의 바탕 + 선수 + 안내 줄. 상대가 없으면 (시즌 끝, 대기) 오른쪽 칸에 승점을 보여 줘요
  function stage(H, cls, x) {
    var d = H.d, lv = H.st === 'live', us = team2(H, d.club), op = H.opp ? team2(H, H.opp) : { none: 1, n: '승점', code: '승점', cr: '', dg: H.me ? H.me.points : '–' }, s = H.star, a = H.away ? op : us, b = H.away ? us : op;
    if (lv) { a.dg = H.big[0]; b.dg = H.big[2]; a.u = b.u = ''; }
    var st = H.opp ? pair(d, op.cr, '', !H.away) : vars(mine(d), mine(d));
    return '<section class="cp-st kb-st kb-two ' + cls + '" style="' + st + '">' + (x || '') + (s ? '<button type="button" class="cp-big kb-ph" ' + open(s) + ' aria-label="' + esc(clean(s.name)) + ' 선수 창 열기">' + face(s) + '</button><div class="kb-sc"><small>' + (s.number ? s.number + '번' : '우리 선수') + '</small><b>' + esc(last(s.name)) + '</b><strong>' + (s.goals ? s.goals + '<i>골</i>' : rateOf(s)) + '</strong><em>' + (s.assists ? s.assists + '도움' : '') + '</em></div>' : '')
      + bug({ cn: H.cn, ck: lv ? H.dt.split(' ')[0] : H.big.join(''), a: a, b: b })
      + '<div class="kb-br"><b class="cp"><span>' + esc(H.stg ? H.comp.slice(0, -H.stg.length).trim() : H.comp) + '</span>' + (H.stg ? ' ' + esc(H.stg) : '') + '</b><h2>' + esc(H.title) + '</h2><p><span>' + esc(H.dt) + '</span>' + (H.win ? '<em>' + esc(H.win) + '</em>' : '') + '</p>' + btns(H) + '</div></section>';
  }
  var rateOf = function (p) { return +p.rating > 0 ? n1(p.rating, 1) + '<i>평점</i>' : ''; };
  // 경기 중 맨 위: 같은 점수판에 진짜 점수와 시계, 그 아래 골 넣은 선수
  function stageL(V, cls, body, x) {
    var m = V.m, t = function (h) { return { n: h ? V.h : V.a, us: h === V.mh, cr: crest(V.d, V.K, h ? V.h : V.a, 'big'), dg: h ? V.hs : V.as }; }, a = t(true), b = t(false), given = V.mh ? m.acol : m.hcol, own = V.mh ? m.hcol : m.acol, d = HEX.test(V.d.color || '') || !HEX.test(own || '') ? V.d : Object.assign({}, V.d, { color: own });
    var gl = function (h) { return '<p class="' + (h ? 'l' : 'r') + '">' + V.goals.filter(function (g) { return g.home === h; }).slice(-4).map(function (g) { return '<span><b>' + esc(g.who) + '</b> ' + g.t + '\'' + (g.n ? '<em>시즌 ' + g.n + '호</em>' : '') + '</span>'; }).join('') + '</p>'; };
    return '<div class="cp-st kb-lv kb-two ' + cls + '" style="' + pair(d, (V.mh ? b : a).cr, HEX.test(given || '') ? given : '', V.mh) + '">' + (x || '') + bug({ cn: m.comp || '', ck: V.clock || V.per, per: V.clock ? V.per : '', a: a, b: b }) + '<div class="kb-gl">' + gl(true) + gl(false) + '</div>' + body + '</div>';
  }

  // ── 이 테마의 모양 ──
  TH.fonts = { isle: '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' };
  // 프리미어리그: 실제 중계의 화면 짜임. 두 구단 색이 반씩 갈리는 대진 화면, 흰 판에 색 띠가 붙는 순위표와 일정, 형광 판 앞의 선수 기록표, 원근 경기장의 선발 명단.
  // 우리 색은 FM이 준 구단 색, 상대 색은 경기 자료나 구단 그림에서 읽어요. 가운데 표시는 직접 그린 왕관 쓴 공이에요.
  var MARK = '<svg class="is-mk" viewBox="-4 -4 56 72" aria-hidden="true"><path class="o" d="M8 22 4 4l11 8 9-11 9 11 11-8-4 18zM43 42a19 19 0 1 1-38 0 19 19 0 0 1 38 0z"/><path d="M8 22 4 4l11 8 9-11 9 11 11-8-4 18z" fill="currentColor"/><circle cx="24" cy="42" r="19" fill="currentColor"/><path class="c" d="m24 33 8.6 6.2-3.3 10h-10.6l-3.3-10zM24 23.5v9.500M43 38l-10.400 1.200M35.500 57l-6.200-7.800M12.500 57l6.200-7.800M5 38l10.400 1.200" fill="none" stroke-width="3" stroke-linejoin="round"/></svg>';
  var BOLT = '<svg class="is-bt" viewBox="0 0 400 260" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0h118l60 96h-46l120 164H96L30 150h42z"/><path d="M262 0h138v210l-54-74h40z"/></svg>';
  INK = '#37003c';
  TH.paint = function () { var c = mine(S.data), r = document.documentElement.style, t = c; for (var i = 0; i < 30 && 1.05 / (lum(t) + .05) < 4.6; i++) t = hex(rgb(t).map(function (v) { return v * .93; })); r.setProperty('--is-us', c); r.setProperty('--is-ui', ink(c)); r.setProperty('--is-ut', t); };
  function cd(n) { var c = code(n); return '<h1 class="k' + (/[가-힣]/.test(c) ? 'h' : 'l') + ' n' + len(c) + '" title="' + esc(n) + '">' + fit(c) + '</h1>'; }
  function team(H, n, home) {
    var r = row(H.T, n), us = n === H.d.club; if (us && H.me) r = H.me;
    return '<div class="is-h ' + (home ? 'l' : 'r') + '">' + BOLT + cd(n) + '<div class="is-in">' + crest(H.d, H.K, n, 'big') + '<p><b>' + esc(n) + '</b><span>' + (r && r.played !== 0 ? r.pos + '위, ' + r.points + '점' : home ? '홈' : '원정') + '</span>' + form(H.K, r) + '</p></div></div>';
  }
  function tbl(H) {
    var T = H.T, me = H.me, n = Math.min(8, T.length), at = me ? T.indexOf(me) : 0, a = Math.max(0, Math.min(T.length - n, at - 3)), L = T.slice(a, a + n); if (!n) return '';
    return '<article class="cpx is-tb"><h2><button type="button" ' + tblGo + '>' + esc(H.d.division || '순위표') + '</button><small>' + played(H) + '</small></h2><table><thead><tr><th></th><th></th><th>승</th><th>무</th><th>패</th><th>득실</th><th>승점</th></tr></thead><tbody>' + L.map(function (r) {
      var v = function (k) { return OK(r[k]) ? r[k] : '–'; };
      return '<tr class="' + (r.mine ? 'me' : '') + '"><td class="z-' + esc(r.zone || 'no') + '"' + (H.K.zone(r.zone) ? ' title="' + esc(H.K.zone(r.zone)) + '"' : '') + '>' + r.pos + '</td><td><span>' + crest(H.d, H.K, r.team) + '<em>' + esc(r.team) + '</em></span></td><td>' + v('won') + '</td><td>' + v('drawn') + '</td><td>' + v('lost') + '</td><td>' + sign(+r.gd || 0) + '</td><td><b>' + r.points + '</b></td></tr>'; }).join('') + '</tbody></table></article>';
  }
  function fix(H) {
    var R = strip(H, 7); if (!R.length) return '';
    return '<article class="cpx is-fx"><div class="is-gr">' + BOLT + '<h2><button type="button" data-v6tab="matches">경기 일정</button></h2>' + MARK + '</div><div class="is-ls">' + R.map(function (g) {
      var h = g.home !== '원정', us = H.d.club, A = h ? us : g.opp, B = h ? g.opp : us, one = function (n, r) { var c = code(n); return '<b class="' + (n === us ? 'u' : '') + (len(c) < c.length ? ' sm' : '') + '" title="' + esc(n) + '">' + esc(c) + '</b>' + crest(H.d, H.K, n); };
      return '<button type="button" class="' + (g.on ? 'on' : g.past ? 'p' : 'f') + '" ' + g.attr + '><small>' + g.date + '</small><span class="a">' + one(A) + '</span><strong>' + (g.past ? g.sc.replace('-', ' - ') : g.on ? g.sc : 'VS') + '</strong><span class="b">' + one(B) + '</span></button>'; }).join('') + '</div></article>';
  }
  function rec(H) {
    var P = (H.d.squad || []).filter(function (p) { return p && p.name && (+p.goals > 0 || +p.assists > 0); }).sort(function (a, b) { return (+b.goals || 0) - (+a.goals || 0) || (+b.assists || 0) - (+a.assists || 0); }).slice(0, 4), s = P[0] || H.star; if (!s) return ''; if (!P.length) P = [s];
    return '<article class="cpx is-pl"><button type="button" class="is-ph cp-big" ' + open(s) + ' aria-label="' + esc(clean(s.name)) + ' 선수 창 열기">' + BOLT + face(s) + '</button>' + MARK + '<div class="is-bd"><h2><button type="button" data-v6tab="stats">' + esc(clean(s.name)) + '</button><small>팀 최다 골</small></h2><table><thead><tr><th></th><th>골</th><th>도움</th><th>평점</th></tr></thead><tbody>' + P.map(function (p) { return '<tr data-pid="' + esc(p.name) + '"' + pid(p.id) + '><td><em>' + esc(last(p.name)) + '</em></td><td>' + (p.goals || 0) + '</td><td>' + (p.assists || 0) + '</td><td>' + (+p.rating > 0 ? n1(p.rating, 1) : '–') + '</td></tr>'; }).join('') + '</tbody></table></div></article>';
  }
  TH.home = function (H) {
    var d = H.d, opp = H.opp, hm = !H.away, two = !!opp, A = hm ? d.club : opp, B = hm ? opp : d.club, lv = H.st === 'live';
    var ck = '<div class="is-ck"><strong>' + H.big.join(lv ? ' ' : '') + '</strong>' + (lv ? '<span>' + esc(H.dt.split(' ')[0]) + '</span>' : '') + '</div>';
    var bar = '<div class="is-br"><b class="cp">' + pack('complogo', H.cn, 'lg') + esc(H.comp) + '</b><span>' + esc(H.dt) + '</span>' + (H.win ? '<em>' + esc(H.win) + '</em>' : '') + btns(H) + '</div>';
    return '<section class="is-st is-two' + (two ? '' : ' one') + '" style="' + (two ? pair(d, crest(d, H.K, opp), '', hm) : vars(mine(d), mine(d))) + '">' + (two ? team(H, A, true) + team(H, B, false) : team(H, d.club, true) + '<div class="is-h r">' + BOLT + (H.me ? '<p class="is-rc">' + [[H.me.won, '승'], [H.me.drawn, '무'], [H.me.lost, '패']].map(function (v) { return '<b>' + esc(v[0] == null ? '-' : v[0]) + '<i>' + v[1] + '</i></b>'; }).join('') + '</p>' : '') + '</div>') + MARK + ck + bar + '</section>'
      + '<div class="cpgr is-g">' + tbl(H) + fix(H) + rec(H) + todo(H, 'is-td') + '</div>';
  };
  TH.big = function (p) {
    return '<button type="button" class="is-ph cp-big" ' + open(p) + ' aria-label="' + esc(clean(p.name)) + ' 선수 창 열기">' + BOLT + face(p) + '</button>' + MARK + '<div class="cp-bd"><h2>' + esc(clean(p.name)) + '</h2><p class="cp-ps">' + who(p) + '</p>' + stats(p) + '<button type="button" class="cpb on" ' + open(p) + '>선수 창 열기</button></div>';
  };
  TH.squad = function (Q) {
    var one = function (a) { var y = a.y / 100, s = .9 + y * .12, x = 50 + (a.x - 50) * (.62 + y * .3); return man(a.p, 'pp', '<i>' + face(a.p) + '</i><span><u>' + (a.p.number || '') + '</u><em>' + esc(last(a.p.name)) + '</em><strong>' + rate(a.p) + '</strong></span>' + tag(a.p), 'left:' + x.toFixed(1) + '%;top:' + ((a.y - 18) / 72 * 80 + 1).toFixed(1) + '%;font-size:' + s.toFixed(2) + 'em;z-index:' + Math.round(a.y)); };
    return '<div class="cp-two is-sq"><div class="cp-l"><section class="is-pi"><svg class="ln" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true"><path class="g" d="M190 24h620l170 552H20z"/><path d="M190 24h620l170 552H20zM106 296h788M392 24l-14 74h244l-14-74M318 576l22-104h320l22 104"/><ellipse cx="500" cy="296" rx="116" ry="62"/></svg>' + Q.xi.map(one).join('') + '<div class="is-sd">' + BOLT + '<b>' + esc(Q.form || '선발 11') + '</b><small>' + (Q.has ? '선발 명단' : '자주 뛴 11명') + '</small>' + crest(Q.d, Q.K, Q.d.club, 'big') + '</div></section>' + subs('is-sb') + '</div><section class="cpx cp-me is-me is-pl" id="uqPanel">' + TH.big(Q.me) + '</section></div>';
  };
  TH.live = function (V) {
    var F = V.flow(45), m = V.m, us = HEX.test(V.d.color || '') ? '' : V.mh ? m.hcol : m.acol, op = V.mh ? m.acol : m.hcol, nm = function (h) { return '<div class="is-tm ' + (h ? 'l' : 'r') + '">' + BOLT + crest(V.d, V.K, h ? V.h : V.a, 'big') + '<b' + (clean(h ? V.h : V.a).length > 7 ? ' class="s"' : '') + ' title="' + esc(h ? V.h : V.a) + '">' + esc(h ? V.h : V.a) + '</b></div>'; };
    if (us) V.d = Object.assign({}, V.d, { color: us });
    var gl = function (h) { return '<p class="' + (h ? 'l' : 'r') + '">' + V.goals.filter(function (g) { return g.home === h; }).slice(-4).map(function (g) { return '<span><b>' + esc(g.who) + '</b> ' + g.t + '\'' + (g.n ? '<em>시즌 ' + g.n + '호</em>' : '') + '</span>'; }).join('') + '</p>'; };
    return '<div class="cp-st is-lv is-two" style="' + pair(V.d, crest(V.d, V.K, V.mh ? V.a : V.h), op, V.mh) + '"><div class="is-bug">' + nm(true) + '<strong class="l">' + V.hs + '</strong>' + MARK + '<strong class="r">' + V.as + '</strong>' + nm(false) + '</div><div class="is-un">' + gl(true) + '<div class="is-ck"><strong>' + (V.clock || V.per) + '</strong>' + (V.clock ? '<span>' + V.per + '</span>' : '') + '</div>' + gl(false) + '</div>'
      + (F ? '<div class="cp-fl">' + F.map(function (v, i) { var on = i * 2 < V.min || V.over, up = v >= 0 === V.mh; return '<i class="' + (!on ? 'z' : up ? 'a' : 'b') + '" style="--q:' + (on ? Math.round(10 + Math.abs(v) * 90) : 4) + '%"></i>'; }).join('') + V.goals.map(function (g) { return '<u class="' + (g.home ? 'a' : 'b') + '" style="left:' + Math.min(99, g.t / .9).toFixed(1) + '%"></u>'; }).join('') + '</div>' : '')
      + '<p class="cp-ft"><span><i class="a"></i>' + esc(code(V.h)) + ' 공격</span><span><i class="b"></i>' + esc(code(V.a)) + ' 공격</span>' + nowLine(V) + '</p></div>';
  };
  Y.mods[ID] = { paint: paint, close: close, home: home, squad: squad, live: live };
})();
