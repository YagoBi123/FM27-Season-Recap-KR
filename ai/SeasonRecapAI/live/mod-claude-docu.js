/* 구단 다큐 (skins/claude-docu): 대회 큰 세트의 앱 테마. dev/skins/comp/build.py 가 core.js 와 docu.js 를 이어 붙여 만들어요. 여기를 직접 고치지 마세요. comp-set-v1
   그림은 모두 직접 그린 것이고 실제 대회 로고와 글꼴은 쓰지 않아요. */
(function () {
  'use strict';
  var Y = window.YG, ID = 'claude-docu', SH = 'docu-shell'; if (!Y || !Y.mods || Y.mods[ID]) return;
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
    B.classList.add(SH); if ('dark' === 'light') B.classList.add('own-shell');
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

  // ── 이 테마의 모양 ──
  TH.fonts = { docu: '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' };
  // 구단 다큐: 시즌이 다큐 한 편, 경기가 한 화예요. 화면 위는 큰 장면 하나, 그 아래로 지난 화와 다음 화가 이어져요.
  // 장면 사진은 신문이 쓰는 np-*.webp 를 그대로 써서 새 그림이 없어요.
  TH.plain = 1;   // 신문은 원래 모양 그대로
  var RT = {}, rates = function (d, p) { if (RT.d !== d) RT = { d: d, m: Y.lastRates ? Y.lastRates(d) : {} }; return RT.m[clean(p.name)] || []; };
  var jos = Y.jos || function (w, a, b) { return w + b; }, ro = Y.ro || function (w) { return w + '로'; }, was = function (w) { return jos(w, '이에요', '예요'); }, pic = function (n, cls) { return '<img class="dcu-pic ' + (cls || '') + '" src="/np-' + n + '.webp" alt="" decoding="async">'; };
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>';
  function row2(t, r, go) { return '<div class="dcu-h">' + (go ? '<h2><button type="button" ' + go + '>' + t + '</button></h2>' : '<h2>' + t + '</h2>') + (r ? '<small>' + r + '</small>' : '') + '</div>'; }
  function col(cls, t, r, body, go) { return '<section class="dcu-c ' + cls + '">' + row2(t, r, go) + body + '</section>'; }
  function acts(H) { return H.btn.length ? '<div class="dcu-bt">' + H.btn.map(function (b, i) { return '<button type="button" class="cpb' + (b[2] ? ' on' : '') + '" ' + b[1] + '>' + (i ? '' : PLAY) + b[0] + '</button>'; }).join('') + '</div>' : ''; }
  function star(p) { return p ? '<div class="dcu-st cp-big">' + face(p) + '</div>' : ''; }

  // ── 몇 화인지: 이번 시즌에 치른 공식 경기 수. 리그는 순위표, 컵은 컵 기록에서 세요 ──
  function done(d, me) {
    var F = (Array.isArray(d.fixtures) ? d.fixtures : []).filter(function (g) { return g && g.gf != null && g.ga != null && !/친선|friendly/i.test(g.c || ''); }).length, seen = {}, cup = 0;
    var add = function (g) { var k = String(g && g.date || '').slice(0, 10); if (!k || g.gf == null || g.league !== false && g.league != null || seen[k] || /친선|friendly/i.test(g.comp || '')) return; seen[k] = 1; cup++; };
    (d.cupRuns || []).forEach(function (r) { ((r && r.games) || []).forEach(function (g) { if (g) add({ date: g.date, gf: g.gf, comp: g.comp }); }); }); (d.recent || []).forEach(function (g) { if (g && g.league === false) add(g); });
    return Math.max(F, (+(me && me.played) || +((d.status || {}).played) || 0) + cup);
  }
  // 그날의 장면: 결과에 맞는 사진을 고르고, 나란히 같은 사진이 오지 않게 해요
  var SHOT = { W0: ['glove', 'day', 'net', 'stad'], W: ['net', 'stad', 'day', 'scarf'], D: ['spot', 'tunnel', 'board', 'boots'], L: ['rain', 'bench', 'boots', 'tunnel'], N: ['tunnel', 'spot', 'board', 'boots', 'day'] };
  function shot(g, used) { var L = SHOT[g.res === 'W' && +g.ga === 0 ? 'W0' : g.gf == null ? 'N' : g.res] || SHOT.N, s = L.filter(function (x) { return used.indexOf(x) < 0; })[0] || L[used.length % L.length]; used.push(s); return s; }
  function scorers(rec) { return !rec || typeof rec.scorers !== 'string' ? '' : rec.scorers.split(/\s*[,·]\s+(?=[^\d\s])/).map(function (x) { return last(x.replace(/\s*\d[\d+'′]*(?:\s*\([^)]*\))?(?:[\s,]+\d[\d+'′]*(?:\s*\([^)]*\))?)*\s*$/, '')); }).filter(function (x, i, A) { return x && A.indexOf(x) === i; }).slice(0, 4).join(', '); }

  // ── 홈: 이번 화 ──
  function lead(H) {
    var nx = H.nx, o = H.opp, m = /^이기면 (\d+위)까지$/.exec(H.win), g = /^이기면 (\d+위와 \d+점 차)$/.exec(H.win);
    if (H.st === 'live') return H.over ? ['오늘 이야기가', '끝났어요'] : [jos(o, '과', '와'), '맞서는 중'];
    if (H.st === 'end') return H.me ? ['최종 ' + H.me.pos + '위로', '막을 내렸어요'] : ['이번 시즌이', '막을 내렸어요'];
    if (H.st === 'wait') return ['다음 이야기를', '기다리고 있어요'];
    if (m || g) return [jos(o, '을', '를') + ' 넘으면', (m || g)[1]];
    if (fin(nx)) return [jos(o, '과', '와') + ' 만나는', '결승전'];
    return [jos(o, '을', '를'), nx.home == null ? '만나러 가요' : H.away ? '만나러 떠나요' : '안방에서 맞아요'];
  }
  function tale(H) {   // 줄거리: 실제로 읽은 것만 짧은 문장으로
    var d = H.d, S1 = [], nx = H.nx, s = H.star, f = H.or ? H.K.form(H.or).f : '', c = function (r) { return f.split(r).length - 1; }, hurt = (d.squad || []).filter(function (p) { return p && p.injured; }).length;
    if (H.st === 'next') {
      var mt = (nx.meetings || [])[0]; if (H.leg) S1.push('1차전은 ' + ro(H.leg.join('-')) + (H.leg[0] > H.leg[1] ? ' 앞섰어요.' : H.leg[0] < H.leg[1] ? ' 뒤졌어요.' : ' 비겼어요.'));
      else if (mt && mt.gf != null) S1.push('지난 만남은 ' + ro(mt.gf + '-' + mt.ga) + ({ W: ' 이겼어요.', L: ' 졌어요.' }[mt.res] || ' 비겼어요.'));
      if (f.length > 2) S1.push('상대는 최근 ' + f.length + '경기에서 ' + was([[c('W'), '승'], [c('D'), '무'], [c('L'), '패']].filter(function (x) { return x[0]; }).map(function (x) { return x.join(''); }).join(' ')) + '.');
    } else if (H.st === 'live') S1.push(H.over ? '경기 기록을 정리하고 있어요.' : '지금 점수는 ' + was(H.big.join('')) + '.');
    else if (H.st === 'end' && H.me) S1.push(H.me.played + '경기에서 승점 ' + H.me.points + '점을 쌓았어요.');
    if (s && s.goals > 1) S1.push('팀에서 가장 많이 넣은 선수는 ' + s.goals + '골의 ' + was(last(s.name)) + '.');
    if (H.st === 'next' && hurt) S1.push('부상으로 ' + hurt + '명이 쉬고 있어요.');
    return S1.slice(0, 4).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join(' ');
  }
  function hero(H, n) {
    var d = H.d, K = H.K, L = lead(H), long = Math.max(L[0].length, L[1].length), o = H.st === 'next' && H.lg && H.or ? K.odds(H.nx) : null, dd = H.st === 'next' && K.today && H.nx.date ? K.between(K.today, H.nx.date) : null;
    var when = H.st === 'live' ? H.over ? '방금 끝남' : '지금 방영 중' : H.st === 'end' ? '마지막 화' : dd === 0 ? '오늘 공개' : dd === 1 ? '내일 공개' : dd > 1 ? dd + '일 뒤 공개' : '';
    var kick = [d.season && !/^0/.test(d.season) ? esc(d.season) + ' 시즌' : '', H.st === 'next' || H.st === 'live' ? n + 1 + '화' : n ? '모두 ' + n + '화' : ''].filter(Boolean).join(', ');
    var meta = H.st === 'wait' ? '' : (H.opp ? crest(d, K, H.opp) : '') + '<span>' + esc(H.dt) + '</span>' + (H.comp && H.st !== 'end' ? '<i>' + esc(H.comp) + '</i>' : '') + (o ? '<i>승리 확률</i><b>' + Math.round(o.win * 100) + '%</b>' : '');
    return '<section class="dcu-hero' + (H.star ? '' : ' nost') + '">' + pic(H.st === 'next' && H.away ? 'tunnel' : 'stad') + star(H.star) + '<div class="dcu-tx"><p class="dcu-k">' + kick + (when ? '<b>' + when + '</b>' : '') + '</p><h1 class="x' + (long > 16 ? ' s3' : long > 12 ? ' s2' : long > 9 ? ' s1' : '') + '">' + esc(L[0]) + '<br>' + esc(L[1]) + '</h1>' + (meta ? '<p class="dcu-m">' + meta + '</p>' : '') + '<p class="dcu-s">' + tale(H) + '</p>' + acts(H) + '</div></section>';
  }
  function episodes(H, n) {
    var d = H.d, used = [], P = (d.recent || []).filter(function (g) { return g && g.opp && g.date && g.gf != null; }).slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    var ln = P.filter(function (g) { return !/친선|friendly/i.test(g.comp || ''); }).length, k = Math.max(n, ln), A = P.slice(0, 5).map(function (g) { return { g: g, n: /친선|friendly/i.test(g.comp || '') ? '친선' : k-- + '화' }; });
    var up = H.L.slice(H.st === 'next' ? 1 : 0).slice(0, 5 - A.length).map(function (g, i) { return { g: g, n: n + (H.st === 'next' ? 2 : 1) + i + '화' }; }); if (!A.length && !up.length) return '';
    return '<section class="dcu-ep">' + row2(A.length ? '지난 이야기' : '공개 예정', A.length && n ? n + '화까지, 모두 보기' : '', 'data-v6tab="matches"') + '<div style="--n:' + Math.max(3, A.length + up.length) + '">' + A.concat(up).map(function (e) {
      var g = e.g, D = day(g.date), past = g.gf != null, rec = past ? H.K.lastRec(g) : null, w = past ? scorers(rec) : '', at = g.home == null ? '' : g.home ? '홈' : '원정';
      return '<button type="button" class="dcu-e ' + (past ? g.res : 'N') + '" ' + (rec && rec.id ? 'data-mcsel="' + esc(rec.id) + '"' : 'data-v6tab="matches"') + ' title="' + esc(clean(g.opp) + (g.comp ? ', ' + g.comp : '')) + '">' + pic(shot(g, used)) + '<i>' + e.n + '</i>' + (past ? '<em>' + (RES[g.res] || '') + '</em>' : '<em>예정</em>') + '<span><b>' + esc(clean(g.opp)) + '</b><small>' + esc(w || [D ? D.m + '월 ' + D.d + '일' : '', at, g.league === false ? g.comp : ''].filter(Boolean).join(', ')) + '</small></span>' + (past ? '<strong>' + g.gf + '-' + g.ga + '</strong>' : '') + '</button>';
    }).join('') + '</div></section>';
  }
  function rank(H) {
    var T = H.T, me = H.me, n = Math.min(5, T.length), at = me ? T.indexOf(me) : 0, a = Math.max(0, Math.min(T.length - n, at - 2)); if (!n) return cast3(H);
    return col('dcu-rk', '순위', played(H), '<div class="dcu-l">' + T.slice(a, a + n).map(function (r) { var z = H.K.zone(r.zone); return '<p class="' + (r.mine ? 'me' : '') + ' z-' + esc(r.zone || 'no') + '"' + (z ? ' title="' + esc(z) + '"' : '') + '><strong>' + r.pos + '</strong>' + crest(H.d, H.K, r.team) + '<b>' + esc(r.team) + '</b><small>' + sign(+r.gd || 0) + '</small><strong class="p">' + r.points + '</strong></p>'; }).join('') + '</div>', tblGo);
  }
  function cast3(H) {   // 순위표나 다음 일정이 없을 때: 이번 시즌 주연 세 명
    var L = H.stars.length ? H.stars.map(function (s) { return [s[0], s[1], s[2]]; }) : (H.d.squad || []).filter(function (p) { return p && p.name; }).slice(0, 3).map(function (p) { return [p, p.age || '', p.age ? '세' : '']; });
    return L.length ? col('dcu-ca', '이번 시즌 주연', '', '<div class="dcu-l">' + L.map(function (s) { return '<button type="button" ' + open(s[0]) + '><i>' + face(s[0]) + '</i><b>' + esc(clean(s[0].name)) + '</b><small>' + s[2] + '</small><strong class="p">' + s[1] + '</strong></button>'; }).join('') + '</div>', 'data-v6tab="squad@now"') : '';
  }
  function coming(H, n) {
    var L = H.L.slice(H.st === 'next' ? 1 : 0).slice(0, 3); if (!L.length) return H.T.length ? cast3(H) : ''; var b = (H.d.market || {}).transferBudget;
    return col('dcu-nx', '다음 화 예고', b != null ? '이적 예산 <b>' + esc(b) + '</b>' : '', '<div class="dcu-l">' + L.map(function (g, i) { var D = day(g.date), r = row(H.T, g.opp); return '<button type="button" data-v6tab="matches">' + crest(H.d, H.K, clean(g.opp), 'big') + '<span><b><span>' + (n + (H.st === 'next' ? 2 : 1) + i) + '화</span> ' + esc(clean(g.opp)) + '</b><small>' + [fin(g) ? '결승' : g.home == null ? '' : g.home ? '홈' : '원정', g.league !== false && r && r.played ? '상대 ' + r.pos + '위' : esc(g.comp || '')].filter(Boolean).join(', ') + '</small></span><em>' + (D ? D.m + '월 ' + D.d + '일' : '') + '</em></button>'; }).join('') + '</div>', 'data-v6tab="matches"');
  }
  TH.home = function (H) {
    var n = done(H.d, H.me), t = H.K.rows.length;
    return hero(H, n) + episodes(H, n) + '<div class="dcu-3">' + rank(H) + col('dcu-td', H.st === 'next' ? '공개 전에 할 일' : '오늘 볼 것', t ? t + '건' : '', todoList(H), 'data-bfall="1"') + coming(H, n) + '</div>';
  };

  // ── 선수단: 주연과 조연 ──
  function nums(p) {
    var V = vals(p).filter(function (v) { return v[1] !== '계약' && v[1] !== '팀 내 평점'; }); if (rate(p) !== '–') V.unshift([rate(p), '평점']);
    return '<dl class="cps">' + V.slice(0, 6).map(function (v) { return '<div><dd>' + String(v[0]).replace(/(%|세)$/, '<small>$1</small>') + '</dd><dt>' + v[1] + '</dt></div>'; }).join('') + '</dl>';
  }
  TH.big = function (p, q) {
    q = q || Q; var L = rates(q.d, p).slice(-12), top = q.R[0] === p, end = p.contract ? String(p.contract).slice(0, 4) + '년까지 계약' : '', lo, right = '';
    if (L.length > 2) { lo = Math.min(6, Math.floor(Math.min.apply(0, L))); right = '<h2>최근 ' + L.length + '경기 평점</h2><div class="dcu-br">' + L.map(function (v) { return '<i class="' + (v >= 8 ? 'h' : '') + '"><b>' + n1(v, 1) + '</b><u style="height:' + Math.max(4, (v - lo) / (10 - lo) * 100).toFixed(0) + '%"></u></i>'; }).join('') + '</div>'; }
    else if (p.attrs) { var A = Object.keys(p.attrs).filter(function (k) { return OK(p.attrs[k]) && +p.attrs[k] > 0 && +p.attrs[k] <= 20; }).sort(function (a, b) { return p.attrs[b] - p.attrs[a]; }).slice(0, 5); if (A.length > 2) right = '<h2>가장 좋은 능력</h2><ul class="dcu-at">' + A.map(function (k) { return '<li><span>' + esc(Y.attrKo ? Y.attrKo(k) : k) + '</span><u><i style="width:' + p.attrs[k] * 5 + '%"></i></u><b>' + Math.round(p.attrs[k]) + '</b></li>'; }).join('') + '</ul>'; }
    var nm = clean(p.name);
    return pic('spot') + '<div class="dcu-st cp-big' + (right ? '' : ' nort') + '">' + face(p) + '</div><div class="dcu-tx"><p class="dcu-k">' + (top ? '이번 시즌 주연' : q.xi.some(function (a) { return a.p.name === p.name; }) ? '주연' : '조연') + (tag(p) ? '<b>' + esc(p.sts[0][0]) + '</b>' : '') + '</p><h1 class="x' + (nm.length > 16 ? ' s2' : nm.length > 10 ? ' s1' : '') + '">' + esc(nm) + '</h1><p class="dcu-m"><span>' + [p.number ? p.number + '번' : '', esc(q.K.pos(p)), end].filter(Boolean).join(', ') + '</span></p>' + nums(p) + '<div class="dcu-bt"><button type="button" class="cpb on" ' + open(p) + '>' + PLAY + '선수 열기</button></div></div>' + (right ? '<div class="dcu-rt">' + right + '</div>' : '');
  };
  TH.squad = function (Q) {
    var ga = function (p) { return p.keeper || short(Q.K.pos(p)) === 'GK' ? (+p.cleanSheets ? '무실점 ' + p.cleanSheets : (+p.apps || 0) + '경기') : [p.goals ? p.goals + '골' : '', p.assists ? p.assists + '도움' : ''].filter(Boolean).join(' ') || (+p.apps || 0) + '경기'; };
    var P = Q.K.players, age = P.filter(function (p) { return +p.age; }), end = P.filter(function (p) { return p.expiry; }).length;
    var foot = [['팀 평점', Q.avg], ['평균 나이', age.length ? n1(age.reduce(function (s, p) { return s + +p.age; }, 0) / age.length, 1) : '–'], ['계약 1년 이내', end + '명']];
    return '<section class="dcu-hero dcu-me" id="uqPanel">' + TH.big(Q.me, Q) + '</section><section class="dcu-xi">' + row2((Q.has ? '주연 ' : '자주 나온 ') + Q.xi.length + '명', [Q.form ? esc(Q.form) : '', '숫자는 시즌 평점'].filter(Boolean).join(', ')) + '<div>' + Q.xi.map(function (a) { var p = a.p; return man(p, 'dcu-po', '<span class="f">' + face(p) + '</span><strong>' + rate(p) + '</strong><span class="n"><b>' + esc(last(p.name)) + '</b><small>' + esc(a.pos) + ', ' + ga(p) + '</small></span>' + tag(p)); }).join('') + '</div></section>'
      + '<div class="dcu-2">' + (Q.sub.length ? '<section>' + row2('조연', '교체 ' + Q.sub.length + '명') + '<div class="dcu-sb">' + Q.sub.slice(0, 8).map(function (p) { return man(p, 'dcu-s1', '<span class="f">' + face(p) + '</span><span class="n"><b>' + esc(last(p.name)) + '</b><small>' + esc(short(Q.K.pos(p))) + ', ' + (+p.apps || 0) + '경기</small></span><strong>' + rate(p) + '</strong>' + tag(p)); }).join('') + '</div></section>' : '') + '<section>' + row2('촬영을 쉬는 선수', Q.hurt.length ? '부상 ' + Q.hurt.length + '명' : '') + (Q.hurt.length ? '<div class="dcu-l">' + Q.hurt.slice(0, 3).map(function (h) { return '<button type="button" ' + open(h[0]) + '><i>' + face(h[0]) + '</i><b>' + esc(clean(h[0].name)) + '</b><small>' + esc(short(Q.K.pos(h[0]))) + '</small><em class="bad">' + h[1] + '</em></button>'; }).join('') + '</div>' : '<p class="cpe">모두 뛸 수 있어요.</p>') + '<dl class="dcu-ft">' + foot.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '</dl></section></div>';
  };

  // ── 경기 중: 지금 찍고 있는 장면 ──
  TH.live = function (V) {
    var B = V.flow(30), N = V.now, G = V.goals.slice().reverse(), a = N ? Math.max(0, Math.min(N.T.length - 5, N.T.map(function (r) { return !!r.mine; }).indexOf(true) - 2)) : 0, n = done(V.d, null);
    var side = function (h) { return '<div class="' + (h ? 'h' : 'w') + (h === V.mh ? ' us' : '') + '">' + crest(V.d, V.K, h ? V.h : V.a, 'big') + '<p><b title="' + esc(h ? V.h : V.a) + '">' + esc(h ? V.h : V.a) + '</b><small>' + (V.list(h) || '&nbsp;') + '</small></p></div>'; };
    return '<div class="dcu-lv"><header>' + pic(V.hs + V.as ? 'net' : 'stad') + '<p class="dcu-k">' + (/친선|friendly/i.test(((V.d.liveMatch || {}).match || {}).comp || '') ? '친선' : (V.over ? Math.max(n, 1) : n + 1) + '화') + '<b>' + (V.clock ? V.per + ' ' + V.clock.replace('\'', '분') : V.per) + '</b></p><div class="dcu-sc">' + side(true) + '<strong>' + V.hs + '<i>:</i>' + V.as + '</strong>' + side(false) + '</div></header><div class="dcu-3' + (N ? '' : ' two') + '">'
      + col('', '경기 흐름', '위로 솟으면 우리', B ? '<div class="dcu-fl" role="img" aria-label="경기 흐름, 위가 우리">' + B.map(function (v) { return '<i class="' + (v < 0 ? 'o' : 'u') + '" style="--v:' + Math.abs(v).toFixed(2) + '"></i>'; }).join('') + V.goals.map(function (g) { return '<em class="' + (g.us ? 'u' : 'o') + '" style="left:' + Math.min(99, g.t / .9).toFixed(1) + '%" title="' + esc(g.who) + ' ' + g.t + '분"></em>'; }).join('') + '</div><p class="dcu-ax"><span>시작</span><span>하프타임</span><span>90분</span></p>' : '<p class="cpe">기록이 조금 더 모이면 흐름이 보여요.</p>')
      + col('', '득점 장면', G.length ? G.length + '골' : '', G.length ? '<div class="dcu-l">' + G.slice(0, 4).map(function (g) { return '<p class="' + (g.us ? 'u' : 'o') + '"><strong>' + g.t + '분</strong><b>' + esc(g.who) + '</b><small>' + (g.og ? '자책골' : g.n ? '시즌 ' + g.n + '호' : g.us ? '우리 골' : '상대 골') + '</small></p>'; }).join('') + '</div>' : '<p class="cpe">아직 골이 없어요.</p>')
      + (N ? col('', '이대로 끝나면', V.co, '<div class="dcu-l">' + N.T.slice(a, a + 5).map(function (r) { return '<p class="' + (r.mine ? 'me' : '') + '"><strong>' + r.pos + '</strong><b>' + esc(r.team) + '</b><strong class="p">' + r.points + '</strong></p>'; }).join('') + '</div>') : '')
      + '</div></div>';
  };
  Y.mods[ID] = { paint: paint, close: close, home: home, squad: squad, live: live };
})();
