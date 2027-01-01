/* 단판 승부 중계 (skins/claude-cups): 대회 큰 세트의 앱 테마. dev/skins/comp/build.py 가 core.js 와 cups.js 를 이어 붙여 만들어요. 여기를 직접 고치지 마세요. comp-set-v1
   그림은 모두 직접 그린 것이고 실제 대회 로고와 글꼴은 쓰지 않아요. */
(function () {
  'use strict';
  var Y = window.YG, ID = 'claude-cups', SH = 'cups-shell'; if (!Y || !Y.mods || Y.mods[ID]) return;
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
    font(); if (!TH.plain) papers(); if (TH.paint) TH.paint(); move('v6rooms', top, st);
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
  function crest(d, K, name, cls) { cls = 'cpc ' + (cls || ''); return name === d.club ? (d.hasCrest ? '<img class="' + cls + '" src="/img/crest?v=' + encodeURIComponent(d.club || '') + '" alt="" onerror="this.style.visibility=\'hidden\'">' : '<i class="' + cls + ' no">' + esc(String(name || '').slice(0, 1)) + '</i>') : K && K.logo && K.logo(d, name, cls) || '<i class="' + cls + ' no">' + esc(String(name || '').slice(0, 1)) + '</i>'; }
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
      var ours = TH.plain && H.away;   // 상대 이름만 쓰는 테마는 우리 점수를 먼저
      H.big = [String(ours ? m.as : m.hs), '-', String(ours ? m.hs : m.as)]; H.title = H.opp + '전'; H.dt = over ? '경기 종료' : String(m.time || '').split(':')[0] + '분 진행 중'; H.win = '';
      H.btn = [['경기 화면 보기', 'data-v6tab="game"', 1]];
    } else if (!nx) {
      H.st = d.seasonComplete || d.phase === 'review' ? 'end' : 'wait'; H.opp = ''; H.comp = H.st === 'end' ? String(d.season || '') + ' 시즌' : '';
      H.big = H.st === 'end' ? ['시', '즌', '끝'] : ['대', '기']; H.title = H.st === 'end' ? '이번 시즌이 끝났어요' : '일정을 기다려요'; H.dt = H.st === 'end' ? (me ? '최종 ' + me.pos + '위, 승점 ' + me.points : '기록을 한곳에 모았어요') : '일정이 정해지면 바로 보여 줄게요'; H.win = '';
      H.btn = H.st === 'end' ? [['시즌 결산 보기', 'data-v6tab="@report"', 1]] : [['선수단 보기', 'data-v6tab="squad@now"', 1]];
    } else {
      var D = day(nx.date), dd = K.today && nx.date ? K.between(K.today, nx.date) : null; H.st = 'next'; H.opp = clean(nx.opp); H.away = nx.home === false; H.comp = (nx.comp || '다음 경기') + (stg(nx.stage) ? ' ' + stg(nx.stage) : ''); H.stg = stg(nx.stage);
      H.big = dd === 0 ? ['오', '늘'] : dd === 1 ? ['내', '일'] : dd > 1 ? ['D', '-'].concat(String(Math.min(dd, 999)).split('')) : ['다', '음'];
      H.title = H.opp + '전'; H.dt = (D ? D.m + '월 ' + D.d + '일 ' + D.w + '요일' : '날짜 미정') + (fin(nx) ? ', 결승' : nx.home == null ? '' : H.away ? ', 원정' : ', 홈') + (K.rest(nx).days ? ', ' + K.rest(nx).days : ''); H.win = winLine(me, T, nx);
      H.btn = [['경기 전 한 장', 'data-hhone="1"', 1], ['상대 분석', 'data-v6tab="game"', 0]];
    }
    // 순위는 리그 경기에서만 나란히 비교해요. 유럽 대회와 컵은 1차전 점수, 없으면 홈과 원정
    var RX = TH.euro || CUP[document.documentElement.getAttribute('data-comp') || '']; H.lg = !!(nx && nx.league !== false && !(RX && RX.test(nx.comp || ''))); H.leg = null;
    if (nx && !K.live && !H.lg && H.euro && !/FA ?컵|FA Cup/i.test(nx.comp || '')) { var g1 = H.euro.games.filter(function (g) { return g.past && clean(g.opp) === clean(nx.opp) && !/합계/.test(g.stage || '') && K.between(g.date, nx.date) <= (TH.euro ? 10 : 35); }).pop(); if (g1) H.leg = [g1.gf, g1.ga]; }
    H.cn = K.live ? K.live.comp || '' : nx && nx.comp || ''; H.ko = /[가-힣]/.test(H.big[0]); H.or = H.opp ? row(T, H.opp) : null;
    return H;
  }
  function btns(H) { return !H.btn.length ? '' : '<div class="cpbs">' + H.btn.map(function (b, i) { return '<button type="button" class="cpb' + (b[2] ? ' on' : '') + '" ' + b[1] + '>' + b[0] + '</button>'; }).join('') + '</div>'; }
  // 지난 경기와 다음 경기 한 줄 (유럽 테마는 그 대회 경기만)
  function strip(H, n) {
    var d = H.d, K = H.K, eu = H.euro && H.euro.games.length > 2, past, next;
    if (eu) { past = H.euro.games.filter(function (g) { return g.past; }); next = H.euro.games.filter(function (g) { return !g.past; }); }
    else { past = (d.recent || []).filter(function (x) { return x && x.date && x.opp && x.gf != null; }).slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }); next = H.L; }
    var b = Math.min(next.length, Math.max(n - past.length, Math.ceil(n * .6))), A = past.slice(-Math.max(0, n - b) || past.length).slice(0, n - b ? undefined : 0), out = A.map(function (g) { return [g, 1]; }).concat(next.slice(0, b).map(function (g) { return [g, 0]; }));
    return out.map(function (z, i) {
      var g = z[0], p = z[1], o = clean(g.opp), D = day(g.date), mh = g.home !== false, r = row(H.T, o), rec = p ? K.lastRec(g) : null, on = !p && !K.live && H.nx && String(g.date).slice(0, 10) === String(H.nx.date).slice(0, 10);
      return { date: D ? D.m + '.' + D.d : '', w: D ? D.w : '', opp: o, home: fin(g) ? '결승' : g.home == null ? '' : mh ? '홈' : '원정', past: p, res: g.res || '', sc: p ? g.gf + '-' + g.ga : on ? (H.big[0] === 'D' ? H.big.join('') : H.big.join('')) : r && r.played !== 0 && !eu ? r.pos + '위' : '', on: on, no: eu && !(fin(g) && !/합계/.test(g.stage || '')) ? stg(g.stage) : '', attr: (on ? 'data-hhone="1"' : rec && rec.id ? 'data-mcsel="' + esc(rec.id) + '"' : 'data-v6tab="matches"') + ' title="' + esc((g.comp ? g.comp + '\n' : '') + o) + '"' };
    });
  }
  function table(H, n, xtra) {
    var T = H.T, me = H.me; if (!T.length) return ''; n = Math.min(n, T.length); var at = me ? T.indexOf(me) : 0, a = Math.max(0, Math.min(T.length - n, at - Math.floor((n - 1) / 2)));
    return '<table class="cpr"><tbody>' + T.slice(a, a + n).map(function (r) { return '<tr class="' + (r.mine ? 'me' : '') + '"><td class="z-' + esc(r.zone || 'no') + '"' + (H.K.zone(r.zone) ? ' title="' + esc(H.K.zone(r.zone)) + '"' : '') + '>' + r.pos + '</td><td><span>' + crest(H.d, H.K, r.team) + '<em>' + esc(r.team) + '</em></span></td><td>' + sign(+r.gd || 0) + '</td><td><b>' + r.points + '</b></td></tr>'; }).join('') + '</tbody></table>';
  }
  var tblGo = 'data-v6tab="predict"', played = function (H) { var n = H.me && H.me.played; return n ? (H.T.some(function (r) { return r.played !== n; }) ? '우리 ' : '') + n + '경기' : ''; };
  // 할 일이 적은 날은 빈칸으로 두지 않고, 위 띠에 없는 다음 일정과 부상 선수로 채워요
  function more(H, n) {
    if (n < 1) return ''; var seen = {}, said = H.K.rows.map(function (r) { return r.t; }).join(' '), R = [];
    strip(H, 8).forEach(function (g) { seen[g.date + g.opp] = 1; });
    H.L.forEach(function (g) { var D = day(g.date), o = clean(g.opp); if (!D || seen[D.m + '.' + D.d + o]) return; R.push(['data-v6tab="matches"', o, D.m + '.' + D.d + ' ' + D.w + (fin(g) ? ', 결승' : g.home == null ? '' : g.home ? ', 홈' : ', 원정') + (g.comp ? ', ' + g.comp : ''), '일정']); });
    (H.d.injuries || []).forEach(function (i) { if (i && i.player && said.indexOf(i.player) < 0 && !H.K.rows.some(function (r) { return r.pid === i.player && /부상|아픔/.test(r.t); })) R.push(['data-pid="' + esc(i.player) + '"', clean(i.player), [i.what, i.duration].filter(Boolean).join(', '), '부상']); });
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
  var todo = function (H, cls) { return panel('cp-td ' + (cls || ''), '오늘 볼 것', todoList(H, 3 + (H.td || 0) + Math.round((H.xr || 0) * .8)) + money(H.d), 'data-bfall="1"', H.K.rows.length ? H.K.rows.length + '건' : ''); };
  function home(d, K) {
    font(); pid = K.pid; var H = model(d, K), fs = Math.max(12.4, Math.min(innerWidth < 1360 ? innerWidth * .01 : Math.max(13.3, innerWidth * .007), (innerHeight - 84) / 51, 25)); H.xr = Math.max(0, Math.min(6, Math.floor((innerHeight - 84 - fs * 53) / (fs * 2.5))));   // 세로로 남는 만큼 줄을 늘려요
    return '<div style="--xr:' + H.xr + '" class="cph st-' + H.st + ' n' + H.big.length + (H.ko ? ' ko' : '') + (H.T.length ? '' : ' notb') + (H.star ? '' : ' nost') + '">' + TH.home(H)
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
    var M = Y.mods, id = M.compday && M.compday.now() || document.documentElement.dataset.comp || CID['cups'] || 'cups'; if (!id) return '';
    if (!M.compart) { if (Y.loadMod) Y.loadMod('compart', function () { [].forEach.call(document.querySelectorAll('.cp-em[data-em]'), function (e) { e.innerHTML = M.compart.svg(e.getAttribute('data-em'), 100); e.removeAttribute('data-em'); }); }); return '<span class="cp-em" data-em="' + id + '"></span>'; }
    return '<span class="cp-em">' + M.compart.svg(id, 100) + '</span>';
  }
  function pack(kind, n, cls) { var u = '/img/' + kind + '/' + encodeURIComponent(n || ''); return !n || MISS[u] ? (cls === 'lg' ? drawn() : '') : '<img class="cp-pk ' + cls + '" src="' + u + '" alt="">'; }
  document.addEventListener('error', function (e) { var i = e.target; if (i && i.tagName === 'IMG' && i.classList.contains('cp-pk')) { MISS[i.getAttribute('src')] = 1; if (i.classList.contains('lg')) i.outerHTML = drawn(); else i.remove(); } }, true);
  // 가운데 로고가 흰색이면 하얀 빛 대신 푸른 바탕을 깔아요 (진한 로고도 흰 로고도 읽히게)
  document.addEventListener('load', function (e) { var i = e.target, x, q, l = 0, a = 0; if (!i || !i.classList || !i.classList.contains('nv-li')) return; try { x = document.createElement('canvas'); x.width = x.height = 32; x = x.getContext('2d'); x.drawImage(i, 0, 0, 32, 32); q = x.getImageData(0, 0, 32, 32).data; for (var k = 0; k < q.length; k += 4) { a += q[k + 3]; l += q[k + 3] * (q[k] * .3 + q[k + 1] * .59 + q[k + 2] * .11); } i.parentNode.classList.toggle('wt', a > 0 && l / a > 190); } catch (er) { } }, true);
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
  function code(n) { n = clean(n); var k = n.toLowerCase().replace(/[^a-z0-9가-힣]/g, ''); if (ABB[k]) return ABB[k]; if (/[가-힣]/.test(n)) { var w = n.split(/\s+/), v = w.filter(function (x) { return /[가-힣]/.test(x); });   // 'AS 로마' 는 로마, '보루시아 도르트문트' 는 도르트문트
      if (v[1] && (/^(보루시아|바이엘|스타드|올림피크|디나모|레드불|라싱|데포르티보|아인트라흐트)$/.test(v[0]) || v[0] === '레알' && v[1] !== '마드리드')) v.shift(); return (v[0] === '웨스트' && v[1] ? '웨스트' + v[1] : v[0]).slice(0, 7); }
    return (n.replace(/^(1\. ?)?(AFC|FC|CF|AC|AS|SC|RB|SV|SS|SSC|CD|CA|UD|RC|VfB|VfL|TSG|PSV|AZ)\s+(?=\S)/i, '').replace(/[^A-Za-z]/g, '').slice(0, 3) || n.slice(0, 3)).toUpperCase(); }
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
  function team2(H, n) { var us = n === H.d.club, r = us ? H.me : row(H.T, n), p = r && r.played !== 0;
    if (H.st === 'next' && (!H.lg || !(H.me && H.or && H.me.played !== 0))) {
      var ho = fin(H.nx) ? '결승' : H.nx.home == null ? '중립' : us === !H.away ? '홈' : '원정';
      return { n: n, us: us, cr: crest(H.d, H.K, n, 'big'), sub: p ? '리그 ' + r.pos + '위' : '', dg: H.leg ? H.leg[us ? 0 : 1] : ho, u: H.leg ? '1차전' : '', k: H.leg ? 'cpleg' : 'cpha' };
    }
    return { n: n, us: us, cr: crest(H.d, H.K, n, 'big'), sub: p ? '승점 ' + r.points : '', dg: p ? r.pos : '–', u: p ? '위' : '' }; }
  // The fixture owns both words. Never copy a round from another match in the same cup.
  TH.roomMark = function (d, key) {
    if (!d || !TH.mark || !d.club) return '';
    const iso = x => String(x || '').slice(0, 10), today = iso(d.gameDate);
    const m = d.liveMatch?.match, past = d.lastMatch;
    const ours = x => x && (x.home === d.club || x.away === d.club) && iso(x.date) === today;
    const next = (d.next || []).find(x => x && (!x.date || iso(x.date) >= today));
    const g = ours(m) && (m.live || m.done && !next) ? m :
      ours(past) && past.done && !next ? past : next;
    if (!g) return '';
    const name = typeof g.comp === "string" ? g.comp.trim() : "";
    if (!name) return '';
    const opp = g.opp || (g.home === d.club ? g.away : g.home);
    let stage = typeof g.stage === 'string' ? stg(g.stage).trim() : '';
    if (!stage && g.date && opp) {
      const fx = (d.fixtures || []).filter(x => x && x.c === g.comp && x.o === opp && iso(x.d) === iso(g.date) &&
        (typeof g.home !== 'boolean' || x.h == null || !!x.h === g.home));
      if (fx.length === 1 && typeof fx[0].s === 'string') stage = stg(fx[0].s).trim();
    }
    const label = name + (stage && !name.endsWith(stage) ? ' · ' + stage : '');
    return '<span class="cp-mark" style="display:inline-flex;align-items:center;gap:7px;min-height:28px;max-width:100%;padding:3px 0 3px 10px;border-radius:5px;background:var(--x-h1);color:var(--x-h1i);font-size:14px;font-weight:800;line-height:1.4;white-space:normal;overflow-wrap:anywhere">' +
      '<svg aria-hidden="true" width="24" height="20" viewBox="0 0 24 20" style="flex:none" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="' + TH.mark + '"/></svg>' +
      '<span style="color:inherit">' + esc(label) + '</span><i aria-hidden="true" style="align-self:stretch;width:23px;flex:none;background:var(--z-art) center/cover,var(--x-ac);border-radius:2px"></i></span>';
  };
  // ── 홈: 맨 위 큰 화면은 대회마다 짜임이 다르고 (lux/bug.js, lux/bugs.css 에서 쓰는 것만 붙어요), 아래 세 칸은 같이 써요 ──
  var BG = {}, MO = {}, LUX = {}, LOW = {};   // LUX[대회] = [짜임, 크게 보여 줄 내용(큰 글자, feat.js) + 기록이 모자랄 때의 아래 칸 순서]
  // 대회마다 하나뿐인 무늬: 가는 선이나 같은 색의 큰 면
  function mot(i) { return '<svg class="cx-ln" viewBox="0 0 1600 420" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">' + i + '</svg>'; }
  function rep(n, f) { for (var s = '', i = 0; i < n; i++) s += f(i); return s; }
  function side1(H, n) {
    var t = n ? team2(H, n) : { n: '', cr: '', none: 1, dg: H.me ? H.me.points : '', u: H.me ? '점' : '' }, r = n && (n === H.d.club ? H.me : row(H.T, n)); var big = !n && H.me && H.big1; t.sh = n ? code(n) : big ? H.me.points + '점' : H.me ? '승점' : ''; t.row = r;
    t.ps = r && r.played !== 0 ? '리그 ' + r.pos + '위' : big ? '승점' : ''; t.ha = !n || !H.opp || fin(H.nx) || H.nx && H.nx.home == null ? '' : n === H.d.club === !H.away ? '홈' : '원정'; t.ln = [t.n !== t.sh ? t.n : '', t.ps].filter(Boolean).join(', ') ; return t;
  }
  function heroOf(H) {   // 큰 점수판에 쓰는 값: a 는 왼쪽(홈), b 는 오른쪽
    var us = side1(H, H.d.club), op = side1(H, H.opp), lv = H.st === 'live', E = H; E.a = H.away && H.opp ? op : us; E.b = E.a === us ? op : us;
    if (lv) { E.a.dg = H.big[0]; E.b.dg = H.big[2]; }
    E.ck = lv ? H.over ? '종료' : H.dt.split(' ')[0] : H.big.join(''); E.cn = esc(H.comp || String(H.d.division || ''));
    [E.a, E.b].forEach(function (t) {   // 큰 숫자: 경기 중에는 점수, 2차전이면 1차전 점수, 리그 경기면 순위, 컵이면 홈과 원정 (컵 경기에 리그 순위를 크게 적으면 그 대회 순위로 읽혀요)
      var p = t.row && t.row.played !== 0 && t.row.pos; var cup = !lv && !H.leg && !t.none && H.nx && !H.lg; t.v = lv || H.leg || t.none ? t.dg : cup ? t.ha : p || ''; t.vu = lv || H.leg || cup ? '' : t.none ? t.u : p ? '위' : ''; });
    return E;
  }
  // 대회마다 실제 중계 점수판의 짜임을 따라 자리만 달라요 (lux/bugs.css). 표시, 시계, 이름, 숫자가 모두 같은 조각이에요
  function cxBug(H, k) {
    var no = H.a.v === '' && H.b.v === '', tm = function (t, c) { return '<div class="tm ' + c + '">' + t.cr + '<h2 title="' + esc(t.n) + '">' + fit(t.sh) + '</h2></div>'; }, nu = function (t, c) { return '<strong class="nu ' + c + (/[가-힣]/.test(t.v) ? ' ha' : '') + '">' + (no ? '' : t.v === '' ? '–' : t.v) + (t.vu ? '<small>' + t.vu + '</small>' : '') + '</strong>'; };
    return '<div class="bug b-' + k + ' kb-two' + (no ? ' no' : '') + (/\d\d/.test(H.a.v + ' ' + H.b.v) ? ' n2' : '') + '" style="' + pair(H.d, (H.a.us ? H.b : H.a).cr, H.given, !!H.a.us) + '">' + (BG[k] ? BG[k]() : '') + tm(H.a, 'l') + nu(H.a, 'l') + '<span class="em">' + (TH.em || pack('complogo', H.cn, 'lg')) + '</span><h1 class="ck' + (/[가-힣]/.test(H.ck) ? '' : ' cx-n') + '">' + esc(H.ck) + '</h1>' + nu(H.b, 'r') + tm(H.b, 'r') + '</div>';
  }
  function cxFoot(H, t, c) { return '<div class="fo ' + c + '">' + (t.none ? '' : '<b>' + esc(t.n) + '</b><small>' + [t.ha, t.row && t.row.played !== 0 ? (H.nx && !H.lg && H.st !== 'live' ? '리그 ' : '') + t.row.pos + '위 ' + t.row.points + '점' : ''].filter(Boolean).join(', ') + '</small>' + form(H.K, t.row)) + '</div>'; }
  function cxStrip(H, n) {
    var R = strip(H, n); return R.length > 1 ? '<div class="cx-ms">' + R.map(function (g) { return '<button type="button" class="' + (g.on ? 'on' : g.past ? 'p r' + g.res : '') + '" ' + g.attr + '><small><span>' + g.date + (g.no ? ' · ' + esc(g.no) : '') + '</span><span>' + g.home + '</span></small><span>' + crest(H.d, H.K, g.opp) + '<b' + lng(g.opp) + '>' + esc(g.opp) + '</b><strong' + (/[가-힣]/.test(g.sc) && !/위/.test(g.sc) ? ' class="k"' : '') + '>' + g.sc + '</strong></span></button>'; }).join('') + '</div>' : '';
  }
  function cxStars(H, n) { return H.stars.length ? panel('cx-sr' + (H.xr > 1 ? ' ro' : ''), '시즌의 선수', '<div class="g">' + H.stars.slice(0, n || (TH.wide && !H.xr ? 2 : 3)).map(function (x) { return '<button type="button" ' + open(x[0]) + '><i>' + face(x[0]) + '</i><strong>' + x[1] + '<small>' + x[2] + '</small></strong>' + sn(x[0], x[3]) + '</button>'; }).join('') + '</div>', 'data-v6tab="stats"') : ''; }
  function cxRail(H) { return H.T.length ? '<div class="cx-rail" style="--n:' + H.T.length + '">' + H.T.map(function (r, i) { return '<button type="button" class="' + (r.mine ? 'me' : '') + '" ' + tblGo + ' title="' + esc((r.pos || i + 1) + '위 ' + r.team + (H.K.zone && H.K.zone(r.zone) ? '\n' + H.K.zone(r.zone) : '')) + '"><small>' + (r.pos || i + 1) + '</small>' + crest(H.d, H.K, r.team) + '<b>' + r.points + '</b></button>'; }).join('') + '</div>' : ''; }
  var cxTable = function (H) { return H.T.length ? panel('cp-tb', '순위', table(H, 5 + H.xr), tblGo, played(H)) : ''; };
  var lux = function () { return LUX[document.documentElement.getAttribute('data-comp')] || LUX['']; };
  function cxHero(H) {
    var L = lux(), lv = H.st === 'live'; heroOf(H);
    return '<section class="cx cx-' + L[0] + (lv ? ' cx-lv' : '') + '">' + (/[snf]/.test(L[0]) ? '<img class="cx-sky" src="/np-stad.webp" alt="">' : '') + (MO[L[2] || ''] || '') + '<p class="cx-tp"><b>' + H.cn + '</b>' + esc(lv ? H.over ? '경기 종료' : H.dt.split(' ').slice(1).join(' ') : H.dt) + (H.leg && !lv ? ', 1차전 점수' : '') + '</p>'
      + cxBug(H, L[0]) + '<div class="cx-un">' + cxFoot(H, H.a, 'l') + '<div class="bt">' + (H.win ? '<em>' + esc(H.win) + '</em>' : '') + btns(H) + '</div>' + cxFoot(H, H.b, 'r') + '</div></section>';
  }
  TH.home = function (H) {
    var L = lux(), h = cxHero(H), f = FEAT[L[1].charAt(0)](H); h += cxStrip(H, L[3] || 7); if (f) { H.td = Math.max(0, 2 - Math.round(H.xr * .8)); return h + '<div class="cpgr cx-g cx-f">' + f + todo(H) + '</div>'; }
    var P = { t: cxTable, s: cxStars, x: todo, w: TH.wide }, B = L[1].slice(1), C = B.split('').map(function (k) { return (P[k] || LOW[k])(H); });
    if (B.indexOf('t') < 0) { var z = C.indexOf(''); if (z >= 0) C[z] = cxTable(H); }   // 그 칸에 보여 줄 기록이 아직 없으면 순위표
    return h + '<div class="cpgr cx-g">' + C.join('') + '</div>';
  };
  // 경기 흐름: 위는 홈, 아래는 원정. 가운데 실선에 골 넣은 때를 점으로 찍고 이름을 붙여요
  function cxFlow(V) {
    var F = V.flow(45);
    return '<div class="cx-fl' + (F ? '' : ' no') + '"><div class="b">' + (F ? F.map(function (v, i) { var on = i * 2 < V.min || V.over; return '<i class="' + (on ? v >= 0 ? 'u' : 'o' : '') + (v >= 0 === V.mh ? ' t' : '') + '" style="--q:' + (on ? Math.round(8 + Math.abs(v) * 92) : 0) + '%"></i>'; }).join('') : '')
      + V.marks(12).map(function (g) { var h = g.L[0].home, w = g.L.map(function (x) { return esc(x.who) + ' ' + x.t + '\''; }).join(', '); return '<span class="' + (h ? 't' : '') + (g.us ? ' u' : '') + (g.t > 70 ? ' e' : '') + '" style="left:' + Math.min(99, g.t / .9).toFixed(1) + '%"><b>' + w + '</b>' + (g.L[g.L.length - 1].n ? '<small>시즌 ' + g.L[g.L.length - 1].n + '호</small>' : '') + '</span>'; }).join('') + '</div>'
      + '<p class="cx-fx"><span><i></i>우리 공격</span><span><i class="o"></i>상대 공격</span>' + (F ? '' : '<em>기록이 조금 더 모이면 경기 흐름이 그려져요.</em>') + (V.now ? '<span class="n">이대로면 <b>' + V.now.pos + '위</b> ' + V.now.pts + '점, ' + V.co + '</span>' : '') + '</p></div>';
  }
  // 경기 중 맨 위: 홈과 같은 큰 화면에 진짜 점수와 시계, 그 아래 골 넣은 선수
  TH.live = function (V) {
    var m = V.m, given = V.mh ? m.acol : m.hcol, own = V.mh ? m.hcol : m.acol, d = HEX.test(V.d.color || '') || !HEX.test(own || '') ? V.d : Object.assign({}, V.d, { color: own }), op = V.mh ? V.a : V.h, sc = V.goals.filter(function (g) { return g.us && g.p; }).pop();
    var H = { d: V.d, K: V.K, T: [], me: null, nx: null, st: 'live', live: 1, given: HEX.test(given || '') ? given : '', over: V.over, opp: op, away: !V.mh, comp: m.comp || '', cn: m.comp || '', big: [String(V.hs), '-', String(V.as)], dt: V.over ? '' : V.clock ? V.clock.replace("'", '분') + ' ' + V.per : V.per, win: '', btn: [], stars: [], star: sc ? sc.p : (V.d.squad || []).filter(function (p) { return p && p.name && +p.goals > 0; }).sort(function (a, b) { return b.goals - a.goals; })[0] };
    return '<div class="cx-st" style="' + pair(d, crest(V.d, V.K, op, 'big'), HEX.test(given || '') ? given : '', V.mh) + '">' + cxHero(H) + cxFlow(V) + '</div>';
  };

  LOW.f = function (H) {
    var a = H.me, b = H.or; if (!a || !b || !+a.played || !+b.played) return '';
    var g = function (r, k) { return +r[k] / +r.played; }, f5 = function (r) { return H.K.form(r).f.split('').reduce(function (t, c) { return t + (c === 'W' ? 3 : c === 'D' ? 1 : 0); }, 0); };
    var R = [['경기당 득점', g(a, 'gf'), g(b, 'gf'), 2], ['경기당 실점', g(a, 'ga'), g(b, 'ga'), 2, 1], ['경기당 승점', g(a, 'points'), g(b, 'points'), 2], ['최근 5경기 승점', f5(a), f5(b), 0]].filter(function (r) { return OK(r[1]) && OK(r[2]); });
    return panel('cx-vs2', '두 팀 비교', '<p>' + crest(H.d, H.K, H.d.club) + '<b>' + esc(H.d.club) + '</b><b>' + esc(H.opp) + '</b>' + crest(H.d, H.K, H.opp) + '</p><dl>' + R.map(function (r) { var m = Math.max(r[1], r[2]) || 1, w = r[4] ? r[1] < r[2] : r[1] > r[2], l = r[4] ? r[2] < r[1] : r[2] > r[1]; return '<div><dd class="' + (w ? 'w' : '') + '">' + n1(r[1], r[3]) + '</dd><dt>' + r[0] + '</dt><dd class="' + (l ? 'w' : '') + '">' + n1(r[2], r[3]) + '</dd><u><i style="width:' + (r[1] / m * 100).toFixed(0) + '%"></i></u><u class="o"><i style="width:' + (r[2] / m * 100).toFixed(0) + '%"></i></u></div>'; }).join('') + '</dl>', 'data-v6tab="game"');
  };
  var ROAD = { eu: ['리그 페이즈', '플레이오프', '16강', '8강', '4강', '결승'], fa: ['3라운드', '4라운드', '5라운드', '8강', '4강', '결승'], lc: ['2라운드', '3라운드', '4라운드', '8강', '4강', '결승'], cdr: ['1라운드', '2라운드', '32강', '16강', '8강', '4강', '결승'], dfb: ['1라운드', '2라운드', '16강', '8강', '4강', '결승'], cit: ['1라운드', '2라운드', '16강', '8강', '4강', '결승'] };
  function step(s, eu) {
    s = String(s || ''); var m;
    if (/준준결승|8강|quarter/i.test(s)) return '8강'; if (/준결승|4강|semi/i.test(s)) return '4강'; if (/결승|\bfinal\b/i.test(s)) return '결승'; if (/16강|last 16|round of 16/i.test(s)) return '16강'; if (/32강|round of 32/i.test(s)) return '32강';
    if (/플레이오프|play-?off/i.test(s)) return '플레이오프'; if (m = /(\d)\s*(라운드|회전)|(\d)(st|nd|rd|th) round/i.exec(s)) return (m[1] || m[3]) + '라운드'; return eu && /차전|페이즈|phase|league|matchday/i.test(s) ? '리그 페이즈' : '';
  }
  LOW.o = function (H) {
    var e = H.euro, eu = !!TH.euro, N = ROAD[eu ? 'eu' : document.documentElement.getAttribute('data-comp') || 'fa']; if (!e || !N) return '';
    var at = -1, S = N.map(function () { return []; }), J = null; e.games.forEach(function (g) { var i = N.indexOf(step(g.stage, eu)); if (i < 0 && !eu && /^3라운드$/.test(step(g.stage))) i = 2; if (i < 0) { if (!g.past && !J) J = g; return; } S[i].push(g); at = Math.max(at, i); });
    // 마지막 단계를 이겼고 그 단계에 남은 경기가 없으면 지금은 다음 단계예요. 단계 이름 없이 온 다음 경기도 거기에 놓아요
    if (at >= 0 && at < N.length - 1 && S[at].length && S[at].every(function (g) { return g.past; }) && (J || S[at][S[at].length - 1].res === 'W')) { at++; if (J) S[at].push(J); } if (at < 0) return '';
    var sc = function (g) { return g.gf + '-' + g.ga; };
    return panel('cx-ro', '결승까지 가는 길', '<ol>' + N.map(function (n, i) {
      var G = S[i], P = G.filter(function (g) { return g.past; }), nx = G.filter(function (g) { return !g.past; })[0], D = nx && day(nx.date), now = i === at, t = '';
      if (eu && !i && P.length) { var c = function (r) { return P.filter(function (g) { return g.res === r; }).length; }; t = c('W') + '승 ' + c('D') + '무 ' + c('L') + '패' + (nx ? ', 다음 ' + esc(clean(nx.opp)) : ''); }
      else if (P.length) t = esc(clean(P[0].opp)) + ' ' + P.map(sc).join(', ') + (nx ? ', ' + (P.length + 1) + '차전 ' + D.m + '월 ' + D.d + '일' : '');
      else if (nx) t = esc(clean(nx.opp)) + ', ' + D.m + '월 ' + D.d + '일' + (nx.home == null ? '' : nx.home ? ' 홈' : ' 원정');
      return '<li class="' + (now ? 'on' : i < at ? 'p' : '') + '"><b>' + n + '</b><span>' + (t || (now ? '상대를 기다려요' : '')) + '</span></li>'; }).join('') + '</ol>', 'data-v6tab="comps"', e.n ? e.w + '승 ' + e.d + '무 ' + e.l + '패' : '');
  };
  var FEAT = {};
  function feat(k, t, s, body, go) { return '<article class="cpx cx-z z' + k + '"><h2>' + (go ? '<button type="button" ' + go + '>' + t + '</button>' : '<b>' + t + '</b>') + (s ? '<small>' + s + '</small>' : '') + '</h2>' + body + '</article>'; }
  function sec(t, s, body) { return '<section><h3>' + t + (s ? '<small>' + s + '</small>' : '') + '</h3>' + body + '</section>'; }
  function bar(v, c) { return '<u class="b ' + (c || '') + '"><i style="width:' + Math.max(0, Math.min(100, v)).toFixed(1) + '%"></i></u>'; }
  function big(L) { return '<div class="n">' + L.map(function (x) { return '<div><strong>' + x[0] + '</strong><small>' + x[1] + '</small></div>'; }).join('') + '</div>'; }
  function pic(p, x) { return '<button type="button" class="w" ' + open(p) + '><i>' + face(p) + '</i><b title="' + esc(clean(p.name)) + '">' + esc(last(p.name)) + (x ? '<small>' + x + '</small>' : '') + '</b></button>'; }
  function d10(g) { return String(g && g.date || '').slice(0, 10); }
  function mans(H) { return (H.d.squad || []).filter(function (p) { return p && p.name; }); }
  function manOf(H, n) { var c = clean(n); return mans(H).filter(function (p) { return clean(p.name) === c; })[0] || null; }
  function stat(H, p) { var L = (H.d.stats || {}).players || []; return (L.filter(function (x) { return x && (x.id != null && p.id != null ? x.id === p.id : x.name === p.name); })[0] || {}).s || {}; }
  function per90(v, p) { return OK(v) && +p.minutes >= 180 ? +v * 90 / p.minutes : null; }
  // 경기 기록 하나를 우리 쪽에서 본 모습: 골 넣은 때와 사람, 선수, 팀 숫자
  function ours(H, r) {
    if (!r || r.hs == null) return null; var h = r.mineHome != null ? !!r.mineHome : r.home === H.d.club, G = (r.ev || []).filter(function (e) { return e && H.K.evKind(e.k) === 'goal' && OK(e.t); }).map(function (e) { return { t: +e.t, tx: e.tx || e.t, who: e.og ? '' : e.who || '', og: e.og, us: !!e.home === h }; }).sort(function (a, b) { return a.t - b.t; }), gf = +(h ? r.hs : r['as']), ga = +(h ? r['as'] : r.hs);
    return { date: d10(r), opp: clean(h ? r.away : r.home), home: h, gf: gf, ga: ga, G: G, full: G.length === gf + ga, men: (h ? r.hMen : r.aMen) || [], st: (h ? r.hStats : r.aStats) || {}, comp: r.comp || '', best: r.potm };
  }
  function season(H) { if (H.zs) return H.zs; var on = {}; H.K.games().forEach(function (g) { on[d10(g) + clean(g.opp)] = g; }); return H.zs = H.K.recs().map(function (r) { return ours(H, r); }).filter(function (m) { return m && on[m.date + m.opp]; }); }   // 이번 시즌 경기만
  function recOf(H, g) { return ours(H, H.K.lastRec(g)); }
  function tally(L) { var by = {}; L.forEach(function (m) { if (m.full) m.G.forEach(function (g) { if (g.us && g.who) by[clean(g.who)] = (by[clean(g.who)] || 0) + 1; }); else m.men.forEach(function (p) { if (+p.goals > 0) by[clean(p.name)] = (by[clean(p.name)] || 0) + +p.goals; }); }); return Object.keys(by).map(function (n) { return [n, by[n]]; }).sort(function (a, b) { return b[1] - a[1]; }); }
  // 단계 이름 없이 온 다음 컵 경기: 지난 단계를 이겼으면 그다음 단계예요
  function stepOf(g, P) { var s = step(g.stage), N = ROAD[document.documentElement.getAttribute('data-comp') || 'fa'] || [], z = P[P.length - 1], i = z ? N.indexOf(step(z.stage)) : -1; return s || (i >= 0 && z.res === 'W' && N[i + 1]) || ''; }
  function mins(p) { return p.rating == null && p.on == null && p.off == null ? 0 : Math.max(0, (OK(p.off) ? +p.off : 90) - (OK(p.on) ? +p.on : 0)); }
  function recent(H, days, name) { var c = clean(name), t = H.K.today; return season(H).reduce(function (s, m) { if (!t || H.K.between(m.date, t) > days) return s; var p = m.men.filter(function (x) { return clean(x.name) === c; })[0]; return s + (p ? mins(p) : 0); }, 0); }
  var KO = { GK: '골키퍼', CB: '중앙 수비', LB: '왼쪽 수비', RB: '오른쪽 수비', LWB: '왼쪽 윙백', RWB: '오른쪽 윙백', CDM: '수비형 미드필더', CM: '중앙 미드필더', LM: '왼쪽 미드필더', RM: '오른쪽 미드필더', CAM: '공격형 미드필더', LW: '왼쪽 윙', RW: '오른쪽 윙', ST: '공격수', CF: '공격수' };
  var ZG = { LB: 1, RB: 1, LWB: 1, RWB: 1, CB: 2, CDM: 3, CM: 3, CAM: 4, LM: 5, RM: 5, LW: 5, RW: 5, ST: 6, CF: 6, GK: 7 };
  // 자주 뛴 선발마다 같은 자리의 후보 한 명 (다치지 않은 선수, 많이 뛴 순)
  function pairs(H) {
    var X = H.K.xi && H.K.xi(), A = X && X.list ? X.list.filter(function (s) { return s.p; }) : [], used = {}, S = mans(H); A.forEach(function (a) { used[a.p.name] = 1; });
    return A.map(function (a) { var p = manOf(H, a.p.name) || a.p, k = short(a.pos || p.pos), c = S.filter(function (q) { return !used[q.name] && !q.injured && !q.onLoan && ZG[short(q.pos)] === ZG[k]; }).sort(function (x, y) { return (short(y.pos) === k) - (short(x.pos) === k) || (+y.minutes || 0) - (+x.minutes || 0); })[0] || null; if (c) used[c.name] = 1; return { k: k, ko: KO[k] || k, p: p, q: c }; });
  }
  function saga(m, g) {   // 그 경기에서 가장 이야기가 되는 것 하나
    if (g.pen === 'W' || g.penWin) return '승부차기 끝에 올라갔어요'; if (g.pen === 'L' || g.penLoss) return '승부차기에서 졌어요'; if (!m) return g.gf - g.ga > 2 ? '크게 이겼어요' : '';
    var G = m.full ? m.G : [], us = 0, th = 0, back = 0, win = null; G.forEach(function (x) { if (x.us) us++; else th++; if (th > us) back = 1; }); if (m.gf > m.ga && G.length) { var k = 0; G.forEach(function (x) { if (x.us && ++k === m.ga + 1) win = x; }); }
    if (back && m.gf > m.ga) return '먼저 내주고 뒤집었어요'; if (win && win.t >= 80) return win.tx + '분에 갈렸어요' ; var s = m.men.filter(function (p) { return p.on != null && +p.goals > 0; })[0]; if (s) return '교체로 나온 ' + last(s.name) + ', ' + s.goals + '골';
    return g.gf - g.ga > 2 ? '크게 이겼어요' : !+g.ga && g.gf > 0 ? '한 골도 내주지 않았어요' : '';
  }
  FEAT.A = function (H) {
    var e = H.euro, RX = CUP[document.documentElement.getAttribute('data-comp') || 'fa']; if (!e || !e.games.length) return ''; var N = ROAD[document.documentElement.getAttribute('data-comp') || 'fa'], P = e.games.filter(function (g) { return g.past; }).slice(-4), nx = e.games.filter(function (g) { return !g.past; })[0], recs = P.map(function (g) { return recOf(H, g); });
    var R = P.map(function (g, i) { var m = recs[i], G = m ? m.full ? m.G.filter(function (x) { return x.us; }).map(function (x) { return (x.og ? '상대 자책골' : last(x.who) || '우리 골') + ' ' + x.tx + '′'; }) : tally([m]).map(function (x) { return last(x[0]) + (x[1] > 1 ? ' ' + x[1] + '골' : ''); }) : [], D = day(g.date), t = saga(m, g); return ['on', step(g.stage) || D.m + '.' + D.d, clean(g.opp), g.gf + '-' + g.ga, G.join(', ') || D.m + '월 ' + D.d + '일' + (g.home ? ', 홈' : ', 원정'), t]; });
    var ns = nx ? stepOf(nx, P) : ''; if (nx) { var D = day(nx.date), r = row(H.T, clean(nx.opp)), z = H.K.games().filter(function (g) { return clean(g.opp) === clean(nx.opp) && g.gf != null; }).pop(), isN = H.nx && d10(nx) === d10(H.nx); R.push(['now', ns || '다음', clean(nx.opp), isN && H.big.join('') !== '다음' ? H.big.join('') : D.m + '.' + D.d, D.m + '월 ' + D.d + '일 ' + D.w + '요일' + (nx.home == null || fin(nx) ? '' : nx.home ? ', 홈' : ', 원정'), [r && +r.played ? '상대는 리그 ' + r.pos + '위' : '', z ? '지난 만남은 ' + z.gf + '-' + z.ga : ''].filter(Boolean).join(', ')]); }
    var at = N.indexOf(ns); if (at >= 0) N.slice(at + 1).slice(0, Math.max(0, 5 + Math.min(1, H.xr) - R.length)).forEach(function (n) { R.push(['', n, '', '', '아직 상대가 없어요', '']); }); if (!P.length && at < 0) return '';
    var by = {}; H.K.log().forEach(function (g) { if (g && g.season && g.season !== H.d.season && g.club === H.d.club && RX.test(g.comp || '')) (by[g.season] = by[g.season] || []).push(g); }); var Y1 = Object.keys(by).sort().reverse().slice(0, 3 + Math.min(1, H.xr)).map(function (y) { var g = by[y].sort(function (a, b) { return String(a.date).localeCompare(b.date); }).pop(), f = step(g.st); return f ? [y, f === '결승' ? g.res === 'W' ? '우승' : '준우승' : f] : null; }).filter(Boolean), sc = tally(recs.filter(Boolean)).slice(0, 3), sum = P.reduce(function (s, g) { return s + +g.gf; }, 0);
    var hs = Y1.length ? sec('우리 구단과 이 컵', '', '<ul><li class="me"><small>' + esc(H.d.season || '이번 시즌') + '</small><b>' + (nx ? (ns || '다음 라운드') + ' 앞' : e.out ? '탈락' : '진행 중') + '</b></li>' + Y1.map(function (y) { return '<li><small>' + esc(y[0]) + '</small><b>' + y[1] + '</b></li>'; }).join('') + '</ul>') : '', gs = sc.length ? sec('이 컵에서 넣은 골', sum + '골', '<ul>' + sc.map(function (s) { return '<li><b>' + esc(last(s[0])) + '</b><strong>' + s[1] + '</strong></li>'; }).join('') + '</ul>') : '';
    return feat('A', '우리 컵 이야기', P.length ? P.length + '경기 ' + sum + '골' : '이제 시작이에요', '<div class="' + (hs || gs ? 'c2' : 'c1') + '"><ol>' + R.map(function (r) { return '<li class="' + r[0] + '"><small>' + esc(r[1]) + '</small>' + (r[2] ? crest(H.d, H.K, r[2]) : '<i></i>') + '<b title="' + esc(r[2]) + '">' + esc(r[2]) + '</b><strong' + (/[가-힣]/.test(r[3]) ? ' class="k"' : '') + '>' + r[3] + '</strong><span>' + esc(r[4]) + (r[5] ? '<em>' + esc(r[5]) + '</em>' : '') + '</span></li>'; }).join('') + '</ol>' + (hs || gs ? '<div class="h">' + hs + gs + '</div>' : '') + '</div>', 'data-v6tab="comps"');
  };
  FEAT.C = function (H) {
    if (!H.nx) return '';   // 남은 경기가 없으면 쉬게 할 일도 없어요
    var A = pairs(H).filter(function (x) { return x.q && +x.p.cond > 0 && +x.q.cond > 0; }).map(function (x) { x.a = recent(H, 14, x.p.name); x.b = recent(H, 14, x.q.name); return x; }); if (A.length < 4) return ''; var any = A.some(function (x) { return x.a || x.b; }), t = function (p, v) { return any ? '14일 동안 ' + v + '분' : '이번 시즌 ' + (+p.minutes || 0).toLocaleString() + '분'; };
    A.sort(function (x, y) { return x.p.cond - y.p.cond || y.a - x.a; }); var gk = A.filter(function (x) { return x.k === 'GK'; }); A = A.filter(function (x) { return x.k !== 'GK'; }).concat(gk).slice(0, 4 + Math.min(3, H.xr)); var n2 = H.L[1], k = n2 && H.nx ? H.K.between(H.nx.date, n2.date) : 0, pc = function (v, l, lo) { return '<strong class="' + (v < lo ? 'hot' : '') + '">' + Math.round(v) + '%<small>' + l + '</small></strong>'; };
    return feat('C', '누구를 쉬게 하고 누구를 쓸까', k > 0 ? k + '일 뒤에 ' + esc(clean(n2.opp)) + '전이 있어요' : '', '<div class="g"><header><span>주전</span><span>자리</span><span>후보</span></header>' + A.map(function (x) { return '<div>' + '<p>' + pic(x.p, t(x.p, x.a)) + pc(x.p.cond, '체력', 76) + '</p><em>' + x.ko + '</em><p>' + pic(x.q, t(x.q, x.b) + (+x.q.rating > 0 ? ', 평점 ' + n1(x.q.rating, 1) : '')) + (+x.q.sharp > 0 ? pc(x.q.sharp, '경기 감각', 60) : pc(x.q.cond, '체력', 76)) + '</p></div>'; }).join('') + '</div>', 'data-v6tab="squad"');
  };
  FEAT.S = function (H) {
    if (!H.opp) return ''; var by = {}, add = function (g) { var k = d10(g); if (k && g.gf != null && g.ga != null && !/친선|friendl/i.test(g.comp || '')) by[k] = by[k] || g; }; H.K.log().forEach(function (g) { if (g && clean(g.opp) === H.opp && (!g.club || g.club === H.d.club)) add(g); }); ((H.nx && H.nx.meetings) || []).forEach(add); var L = Object.keys(by).sort().map(function (k) { return by[k]; }).slice(-10); if (L.length < 3) return '';
    var c = function (f) { return L.filter(f).length; }, w = c(function (g) { return +g.gf > +g.ga; }), l = c(function (g) { return +g.gf < +g.ga; }), s = function (k) { return L.reduce(function (t, g) { return t + +g[k]; }, 0); }, mx = Math.max(2, Math.max.apply(0, L.map(function (g) { return Math.abs(g.gf - g.ga); }))), R = H.K.recs().map(function (r) { return ours(H, r); }).filter(function (m) { return m && m.opp === H.opp && by[m.date]; }), sc = tally(R).slice(0, 3), a = H.me, b = H.or, f5 = function (r) { return H.K.form(r).f.split('').reduce(function (t, x) { return t + (x === 'W' ? 3 : x === 'D' ? 1 : 0); }, 0); };
    var X = [sec('득점', L.length + '경기', '<p class="v">' + s('gf') + ' 대 ' + s('ga') + '</p><p>경기당 ' + n1((s('gf') + s('ga')) / L.length, 1) + '골이 나왔어요</p>')]; if (sc.length) X.push(sec('이 상대에게 넣은 골', '', '<ul>' + sc.map(function (x) { return '<li><b>' + esc(last(x[0])) + '</b><strong>' + x[1] + '골</strong></li>'; }).join('') + '</ul>')); if (a && b && +a.played && +b.played) X.push(sec('두 팀의 지금', '우리, 상대', '<ul>' + [['순위', a.pos + '위', b.pos + '위'], ['최근 5경기', f5(a) + '점', f5(b) + '점'], ['경기당 득점', n1(a.gf / a.played, 2), n1(b.gf / b.played, 2)]].map(function (x) { return '<li><b>' + x[0] + '</b><strong>' + x[1] + ', ' + x[2] + '</strong></li>'; }).join('') + '</ul>'));
    return feat('S', '두 팀이 만난 날들', '최근 ' + L.length + '번, ' + w + '승 ' + (L.length - w - l) + '무 ' + l + '패', '<div class="g" style="--n:' + L.length + '">' + L.map(function (g) { var v = g.gf - g.ga, D = day(g.date); return '<div class="' + (v > 0 ? 'u' : v < 0 ? 'o' : '') + '" title="' + esc((g.comp || '') + ' ' + D.y + '년 ' + D.m + '월 ' + D.d + '일') + '"><strong>' + g.gf + '-' + g.ga + '</strong><span><i style="height:' + (Math.abs(v) / mx * 50).toFixed(0) + '%"></i></span><small>' + String(D.y).slice(2) + '.' + D.m + '<br>' + (g.home == null ? '' : g.home ? '홈' : '원정') + '</small></div>'; }).join('') + '</div><div class="c3">' + X.join('') + '</div>', 'data-v6tab="game"');
  };
  MO.lc = mot('<g fill="#0c6a4a">' + rep(8,function (r) { return rep(30,function (c) { return '<circle cx="' + (c*56+(r%2)*28) + '" cy="' + (r*56+20) + '" r="' + (2+c*.22) + '"/>'; }); }) + '</g>');
  MO.shield = mot('<g fill="none" stroke="#b9c4da" stroke-width="1.6"><circle cx="800" cy="180" r="330"/><circle cx="800" cy="180" r="205"/>' + rep(24,function (i) { var a=i*Math.PI/12;return '<path d="M' + ((800+205*Math.cos(a)).toFixed(0)) + ' ' + ((180+205*Math.sin(a)).toFixed(0)) + 'L' + ((800+330*Math.cos(a+.1)).toFixed(0)) + ' ' + ((180+330*Math.sin(a+.1)).toFixed(0)) + '"/>'}) + '</g>');
  MO.fa = '<svg class="cx-ln" viewBox="0 0 1600 470" preserveAspectRatio="xMidYMin slice" opacity=".3" aria-hidden="true"><g fill="none" stroke="#f2dfcf"><path stroke-width="1.6" d="M40 520C300-60 1300-60 1560 520M75 520C322-20 1278-20 1525 520"/><path stroke-width="1" d="M75 520L55 489L104 464L88 432L138 412L126 379L177 365L169 330L220 321L217 285L267 282L268 245L318 247L322 210L371 216L380 179L427 189L440 152L486 166L502 130L546 148L567 112L608 133L632 99L672 123L699 90L736 117L766 86L800 115L834 86L864 117L901 90L928 123L968 99L992 133L1033 112L1054 148L1098 130L1114 166L1160 152L1173 189L1220 179L1229 216L1278 210L1282 247L1332 245L1333 282L1383 285L1380 321L1431 330L1423 365L1474 379L1462 412L1512 432L1496 464L1545 489L1525 520"/></g></svg>';
  // ── 이 테마의 모양 ──
  TH.fonts = { fa: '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', lc: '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', shield: 'd09GMgABAAAAAAcEABAAAAAADkgAAAapAAIAgwAAAAAAAAAAAAAAAAAAAAAAAAAAGhQbZBwqBmA/U1RBVEQAfBEICow0iWQBNgIkA1gLLgAEIAWIEAcgDAcbtgtIHoVNWV842Z7JP1flKoYMws2aTVJLgFLR+0IqIqRqtE6oqJ6ZcmYGL+4QFSfuXfBFMlEMcCDAQQ0ErIKdqRVr7X8A9sJ/7dfq7nnHkz80EdqvxGtt/74Ts4ipdUK5BtG14tMv1OskUq6s6lxSwoHlksMuXlP/fXsABIAEAACQ9D0ACw9hqLQMdSlkXfVDPZCBAYAvxqDO5oEemAMjeWBAVSQwBwXbioAzBaK3jng3gbUfdS8+SsdR/e0MFUXPhglALaTKAOTC5KQGYQmAsEznY0sa4/+JfDuugd+s6TNGU6Bfeh+0QpBfe6mJR4MwNyKj1EkeqNHWtiEC4PcZN7HfoFWu22BLzwbSKEUctpcBwEzbEecRZjBoe4scDQY8T96CqAjSVhs3a6MxzOT7C/E696NvgvGF1y5/8P/7BUFfQ4bU2ZBBTgoCYpQlAAJ7ABAAcAXyCVALAAAAAwAAKFAXonlb6auZS2YvN+GkcrnEM5Sj3Xi52RsyCQhIGEmuSRlmmYFb9r5Fr19j+qtXrMgtMjw9SWaceKJn2fqFej2ZYTAQEuKil4axcvoX7MJnr657/Zyjda+iyJ6HT/05hlvcO1a77+JRMuPAGVKLTuco7lJvX6refc5HCqO1bto1W84ng66SGRsvsCxBhr2V8ZSS0uDOuu/1FimRkFaO4sCiZYgJy4b4tivswnO2YqUUktJ9hsjbLEUSho1JmqrSA3p24SsI9yY4R9WRC2efO4Tph89ztRJiiarVOnMfgHHDsIgOUSm6/3zlSN0lTL/cScVl17xiF+oF7f7X3CIDUR2TaMumcaR1zMYML6ThZX3wc0x/pqnkyirl7DJ8iJZIQYglKndanZbmqAbJx/fgOrm2c+HmWc2dLbZl/tC4S18PHitv3Nza0rgFHj4YciQ0INup+gNv7w+q4aEBociYsvlV6p0dHe/E3KqyCkzzmDDME/8l7vOoV4oqQant93QvUmgFlULsx9E3f0qXl+huLKpK23gJgZezf5Za/X96wISpp22suSAX25/ykq8o5qRVD8SoNWOqpJa03OKWJN/Z/tNsXXfCfTKH/HI0y467Cx+ZK9xSFJZXdgUlrEmICVda/3XFWsoezj/mbp6UL/b5CWndIUllcaqEPNPOFDE6KaOsNwDFR9aawAv3TrZuae1KNF+ph/dE93qVZr884T60ytHjgSd/1cvJYeoe99CF23UmNsNbkuR9vDYioiIuJ6V/KAF+k94UnKzhB9KyXJaljgxlamM7lIfFeZ+kyp2iM1vHUurFuPiU5mRVd2pSYsuwULjBPjLNwTEjyt4+Q3R0KE1H29cq5oDpzK9UCJ6q8ZBYUUhU1V4wC8kPj1Fp+oJLSvqDBU1MeGi+2f7YukQhThwPqVrn9bvC418vx5JSR9uaIgeFq06p2OPqOkehnA/PFysiCC9n1YnxVZITm0eEApVDZq5DlNaheySWyvwe+b3ShdWZTJ0apHDIc2aNr9eyS0PfawPW4oO1XmtR8NjY7JO98VeCfrE+ZPfi4tGY/Fk+dzlKfhd1v1ycIQtVB/oVRUT6FWa5YaG5gbmREX5FA0J7HO+6uNx1FFteQxNTBgCY9v9XAFCY9eYv0nW1lnG/mdP0lwC8uySyDQC+KI11MYYZPRg1/RJgegNZcAuwOUZQ/fcOao7pn2rfW5p6V1yXwSlH4F4NbBtdVJ8DlsqFokWN8XBqA+7jc4Ao4COeZp0KZGQ5wuoFECXiOh2axx9NWTLgjgCwp2GKFmYg6HW3hel3NISxAKADMBA40wEFGW4AjRDPZjM0MIFzYDQVcmcwh2MihBbAISxqoQSkxI1MBRmiuh3kZJQerLDUp7Oc5roQQEJ9L8AWLPU32ENCMz/rAJaWI1WvPuMGtGvVZggvTIgwYXil2jTjZRAahgxoHjup0IBeHZo1agWTDcOT2vQaMIjnYy04pG9koCBYsFbtpGuHNQjSqFe3YM1813Vq0okLe/RoNo7Pzm3xOr8vC7uac12xZq11sEt92hAmSMgW6mLlK3gb0tF4cnagBSIi72TtevXgm8nqWdOZq/Nyx257shvUHwEecbjdYCZywOM0liDaEh5V79/Kk4xd0NxoSzoY5A1j2kQHrEOXVVcimxqGC/TRx1ifq7ZCAsY/ABKKb7z8iX3rGNXVG1GP+cGHG3TNWkavmRPQdzhZEWbjRBj/gKy9LK0t6Ti+9keQXgNaNcde3+g0rtWMzSn8hzbqlG1IvTVz8eX8Wr0eNAAAxs0I07c/R4w7xiwBAAA=' };
  TH.mark = 'M2 4H10V16H2 M10 10H16 M16 6H23V14H16Z';
  // 잉글랜드 컵 (FA컵, 리그컵, 커뮤니티 실드): 단판 승부라 두 팀을 한 판에 마주 세우고, 이번 컵에서 지나온 길을 보여 줘요.
  LUX = { '': ['f', 'Aosx', 'fa'], lc: ['k', 'Cosx', 'lc'], shield: ['f', 'Sfsx', 'shield'] };
  TH.big = function (p) {
    return '<button type="button" class="cp-big cp-art" ' + open(p) + ' aria-label="' + esc(clean(p.name)) + ' 선수 창 열기">' + face(p) + '<strong>' + rate(p) + '</strong></button><div class="cp-bd"><h2>' + esc(clean(p.name)) + '<small>' + who(p) + '</small></h2>' + stats(p) + '<button type="button" class="cpb on" ' + open(p) + '>선수 창 열기</button></div>';
  };
  TH.squad = function (Q) {
    var B = Q.xi.slice(0, 6), F = Q.xi.slice(6), g = B.shift(); if (g) B.splice(Math.floor(B.length / 2), 0, g);
    var one = function (a) { return man(a.p, 'ph2', face(a.p) + '<span><b>' + (a.p.number || '') + '</b><em>' + esc(last(a.p.name)) + '</em><strong>' + rate(a.p) + '</strong></span>' + tag(a.p)); };
    return '<section class="cp-st uk-ph"><p class="cp-hd"><b>' + (Q.has ? '선발 11' : '자주 뛴 11명') + '</b><span>' + esc(Q.form || '') + '</span></p><div class="r1">' + B.map(one).join('') + '</div><div class="r2">' + F.map(one).join('') + '</div></section><div class="uk-b2"><section class="cpx cp-me uk-me" id="uqPanel">' + TH.big(Q.me) + '</section>' + subs('uk-sb') + '</div>';
  };
  Y.mods[ID] = { paint: paint, close: close, home: home, squad: squad, live: live };
  Y.mods[ID].roomMark = TH.roomMark;
})();
