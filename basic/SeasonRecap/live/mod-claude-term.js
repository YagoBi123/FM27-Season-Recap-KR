/* 데이터 터미널 (skins/claude-term): 대회 큰 세트의 앱 테마. dev/skins/comp/build.py 가 core.js 와 term.js 를 이어 붙여 만들어요. 여기를 직접 고치지 마세요. comp-set-v1
   그림은 모두 직접 그린 것이고 실제 대회 로고와 글꼴은 쓰지 않아요. */
(function () {
  'use strict';
  var Y = window.YG, ID = 'claude-term', SH = 'term-shell'; if (!Y || !Y.mods || Y.mods[ID]) return;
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
  TH.fonts = { term: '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' };
  // 데이터 터미널: 검은 바탕에 호박색 숫자. 판마다 머리 줄 하나와 표 하나, 그림은 선 그래프와 막대뿐이에요.
  TH.plain = 1;   // 신문은 원래 모양 그대로
  var RT = {}, SORT = 'rating', ALL = 0, rates = function (d) { if (RT.d !== d) RT = { d: d, m: Y.lastRates ? Y.lastRates(d) : {} }; return RT.m; };
  function sheet(cls, t, r, body, go) { return '<section class="dtm-b ' + cls + '"><h2>' + (go ? '<button type="button" ' + go + '>' + t + '</button>' : '<b>' + t + '</b>') + (r ? '<small>' + r + '</small>' : '') + '</h2>' + body + '</section>'; }
  // 최근 경기 평점 선 (야고비가 기록한 경기만). 두 경기부터 그려요
  function spark(L, up) {
    L = (L || []).slice(-8); if (L.length < 2) return ''; var lo = Math.min.apply(0, L), hi = Math.max.apply(0, L), m = (lo + hi) / 2, h = Math.max(1.6, hi - lo) / 2;
    return '<svg class="dtm-s ' + (up ? 'g' : 'r') + '" viewBox="0 0 100 20" preserveAspectRatio="none" role="img" aria-label="최근 평점 ' + L.map(function (v) { return n1(v, 1); }).join(', ') + '"><polyline points="' + L.map(function (v, i) { return (i * 98 / (L.length - 1) + 1).toFixed(1) + ',' + (10 - (v - m) / h * 8).toFixed(1); }).join(' ') + '"/></svg>';
  }
  // 최근 5경기 평균과 시즌 평균의 차이. 세 경기부터 말해요
  function trend(d, p) { var L = (rates(d)[clean(p.name)] || []).slice(-8), five = L.slice(-5); if (five.length < 3 || !(+p.rating > 0)) return { L: L, v: null }; var a = five.reduce(function (s, v) { return s + v; }, 0) / five.length; return { L: L, a: a, v: Math.round((a - p.rating) * 10) / 10 }; }
  var gap = function (v) { return v == null ? '<i class="dtm-n">–</i>' : v > 0 ? '<i class="g">▲' + n1(v, 1) + '</i>' : v < 0 ? '<i class="r">▼' + n1(-v, 1) + '</i>' : '<i class="m">0.0</i>'; };
  var sq = function (f) { return '<span class="dtm-f" title="최근 경기, 오른쪽이 가장 최근">' + f.split('').map(function (c) { return '<i class="' + c + '"></i>'; }).join('') + '</span>'; };

  // ── 홈 ──
  function nextUp(H) {
    var d = H.d, K = H.K, nx = H.nx, b = '', o = null;
    var dd = H.st === 'next' ? H.big.join('') : H.st === 'live' ? '진행 중' : '';
    if (H.st === 'live') b = '<p class="dtm-big">' + H.big.join('') + '</p>';
    else if (H.st === 'next') {
      if (nx.league !== false && H.or) o = K.odds(nx);
      var mt = (nx.meetings || [])[0], F = H.or ? K.form(H.or).f : '', fact = [];
      if (mt && mt.gf != null) fact.push('지난 맞대결 <b class="' + (mt.res === 'W' ? 'g' : mt.res === 'L' ? 'r' : '') + '">' + mt.gf + '-' + mt.ga + ' ' + (RES[mt.res] || '') + '</b>');
      if (o && o.score) fact.push('많이 나올 점수 <b>' + esc(o.score) + '</b>');
      if (H.win) fact.push(esc(H.win).replace(/(\d+위(?:까지)?|\d+점 차)$/, '<b class="g">$1</b>'));
      b = (o ? '<ul class="dtm-o">' + [['승', o.win, 'g'], ['무', o.draw, 'm'], ['패', o.loss, 'r']].map(function (x) { var v = Math.round(x[1] * 100); return '<li><b>' + x[0] + '</b><span><i class="' + x[2] + '" style="width:' + v + '%"></i></span><strong>' + v + '%</strong></li>'; }).join('') + '</ul>' : '<p class="dtm-big">' + dd + '</p>' + (F ? '<p class="dtm-w">상대 최근 경기 ' + sq(F) + '</p>' : ''))
        + (fact.length ? '<p class="dtm-t">' + fact.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</p>' : '');
    } else b = H.me ? '<p class="dtm-big">' + H.me.points + '<small>승점</small></p>' : '';
    var sub = H.st === 'next' ? H.dt + (H.or && H.or.played ? ', ' + H.or.pos + '위' : '') : H.dt;
    return sheet('dtm-nx', H.st === 'live' ? '지금 경기' : H.st === 'end' ? '시즌 끝' : '다음 경기', [H.comp && H.st !== 'end' ? esc(H.comp) : '', dd ? '<b>' + dd + '</b>' : ''].filter(Boolean).join(' '), '<div class="dtm-v">' + (H.opp ? crest(d, K, H.opp, 'big') : '') + '<div><h3>' + esc(H.opp || H.title) + '</h3><p>' + esc(sub) + '</p></div>' + btns(H) + '</div>' + b);
  }
  function rankFlow(H) {
    var d = H.d, me = H.me, A = (d.chart && d.chart.rounds || []).filter(function (r) { return r && OK(r.round) && OK(r.pos); }).map(function (r) { return { x: +r.round, y: +r.pos }; }), unit = 'R', go = 'data-v6tab="trend"', t = '리그 순위 흐름', now = '';
    if (me && +me.played && A.length && +me.played > A[A.length - 1].x && +me.played - A[A.length - 1].x < 3) A.push({ x: +me.played, y: +me.pos });
    A = A.slice(-15);
    if (A.length < 2) {   // 시즌 초: 지난 시즌들의 순위로 그려요
      A = (d.seasonLines || []).filter(function (s) { return s && OK(s.pos) && !(s.current && me && !+me.played); }).slice(-8).map(function (s, i) { return { x: i, y: +s.pos, n: String(s.season || '').replace(/^20/, '') }; }); unit = ''; t = '시즌별 리그 순위'; go = 'data-v6tab="career"';
      if (A.length < 2) return sheet('dtm-rk', '리그 순위 흐름', '', '<p class="cpe">두 경기를 치르면 순위가 선으로 그려져요.</p>');
    } else { var left = d.status && d.status.remaining, pc = null; try { pc = me && H.st !== 'end' && OK(left) && +left > 0 ? H.K.pace(d, +me.points, +me.played, +left) : null; } catch (e) { } now = '최근 ' + A.length + '경기, 지금 <b>' + (me && +me.played ? me.pos : A[A.length - 1].y) + '위</b>' + (pc ? ', 이 속도면 ' + pc + '점' : ''); }
    var lo = Math.min.apply(0, A.map(function (a) { return a.y; })), hi = Math.max.apply(0, A.map(function (a) { return a.y; })); lo = Math.max(1, lo - 1); hi = Math.max(hi + 1, lo + 4);
    var X = function (a) { return 100 * (a.x - A[0].x) / (A[A.length - 1].x - A[0].x || 1); }, Yy = function (v) { return 100 * (v - lo) / (hi - lo); }, st = Math.max(1, Math.round((hi - lo) / 4)), g = '', i, xs = Math.max(1, Math.ceil(A.length / 7));
    for (i = lo; i <= hi; i += st) g += '<u style="top:' + Yy(i).toFixed(1) + '%"><i>' + i + '위</i></u>';
    return sheet('dtm-rk', t, now, '<div class="dtm-g"><div>' + g + '<svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="' + A.map(function (a) { return a.y + '위'; }).join(', ') + '"><polyline points="' + A.map(function (a) { return X(a).toFixed(2) + ',' + Yy(a.y).toFixed(2); }).join(' ') + '"/></svg>'
      + A.map(function (a, k) { var e = k === A.length - 1; return '<s class="' + (e ? 'e' : '') + '" style="left:' + X(a).toFixed(2) + '%;top:' + Yy(a.y).toFixed(2) + '%"></s>' + (e || k % xs === 0 && A.length - 1 - k >= xs * .6 ? '<em style="left:' + X(a).toFixed(2) + '%">' + (a.n || a.x + unit) + '</em>' : ''); }).join('') + '</div></div>', go);
  }
  function board(H, n) {
    var T = H.T, me = H.me; if (!T.length) return ''; n = Math.min(n, T.length); var at = me ? T.indexOf(me) : 0, a = Math.max(0, Math.min(T.length - n, at - Math.floor(n * .6)));
    return sheet('dtm-tb', '순위표', played(H), '<div class="dtm-l">' + T.slice(a, a + n).map(function (r) { var f = H.K.form(r).f, z = H.K.zone(r.zone); return '<p class="' + (r.mine ? 'me' : '') + ' z-' + esc(r.zone || 'no') + '"' + (z ? ' title="' + esc(z) + '"' : '') + '><strong>' + r.pos + '</strong>' + crest(H.d, H.K, r.team) + '<b>' + esc(r.team) + '</b>' + (f ? sq(f) : '') + '<strong class="d">' + sign(+r.gd || 0) + '</strong><strong class="p">' + r.points + '</strong></p>'; }).join('') + '</div>', tblGo);
  }
  function man1(H, p, x) { return '<button type="button" ' + open(p) + ' title="' + esc(clean(p.name)) + '"><b>' + esc(last(p.name)) + '</b><small>' + esc(short(p.pos)) + '</small>' + x + '</button>'; }
  function movers(H) {
    var d = H.d, R = H.R.map(function (p) { return { p: p, t: trend(d, p) }; }).filter(function (x) { return x.t.v != null && x.t.v !== 0; }), line = function (x) { return man1(H, x.p, spark(x.t.L, x.t.v > 0) + '<strong>' + n1(x.t.a, 1) + '</strong>' + gap(x.t.v)); };
    var up = R.filter(function (x) { return x.t.v > 0; }).sort(function (a, b) { return b.t.v - a.t.v; }).slice(0, 6), dn = R.filter(function (x) { return x.t.v < 0; }).sort(function (a, b) { return a.t.v - b.t.v; }).slice(0, up.length < 6 ? 10 - up.length : 4);
    if (up.length + dn.length >= 4) return sheet('dtm-fm', up.length ? '폼이 오른 선수' : '폼이 내린 선수', '최근 5경기 평점', '<div class="dtm-l">' + up.map(line).join('') + (up.length && dn.length ? '<h2><b>폼이 내린 선수</b></h2>' : '') + dn.map(line).join('') + '</div>', 'data-v6tab="stats"');
    var L = H.R.slice(0, 10); if (!L.length) { L = (d.squad || []).filter(function (p) { return p && p.name; }).slice(0, 10); return L.length ? sheet('dtm-fm one', '우리 선수', '', '<div class="dtm-l">' + L.map(function (p) { return man1(H, p, '<small class="w">' + (p.age ? p.age + '세' : '') + '</small><strong></strong>'); }).join('') + '</div>', 'data-v6tab="squad@now"') : ''; }
    var mx = Math.max.apply(0, L.map(function (p) { return +p.minutes || 1; }));
    return sheet('dtm-fm', '평점 높은 선수', '막대는 출전 시간', '<div class="dtm-l">' + L.map(function (p) { return man1(H, p, '<span class="dtm-br"><i style="width:' + Math.round((+p.minutes || 0) / mx * 100) + '%"></i></span><strong>' + n1(p.rating, 1) + '</strong><i class="m">' + (p.goals ? p.goals + '골' : p.assists ? p.assists + '도움' : p.apps + '경기') + '</i>'); }).join('') + '</div>', 'data-v6tab="stats"');
  }
  function wire(H) {   // 오늘 볼 것, 부상, 약속, 신문, 일정을 한 줄씩. 실제로 읽은 것만 적어요
    var d = H.d, L = [], add = function (k, c, t, s, go) { if (t && L.length < 10) L.push('<button type="button" ' + go + ' title="' + esc(t + (s ? ', ' + s : '')) + '"><small class="' + c + '">' + k + '</small><b>' + esc(t) + '</b>' + (s ? '<em>' + esc(s) + '</em>' : '') + '</button>'); }, seen = {};
    H.K.rows.slice(0, 5).forEach(function (r) { var p = String(r.t).split(' · '); seen[p[0].split(' ')[0]] = 1; add(r.lv === 'bad' ? '급함' : '확인', r.lv === 'bad' ? 'r' : 'a', p[0], p.slice(1).join(', '), 'data-bfall="1"'); });
    if (!H.K.rows.length) { var tip = H.K.tip(); add('비서', 'a', tip || '급한 일이 없어요', '', 'data-bfall="1"'); }
    (d.injuries || []).filter(function (i) { return i && i.player && !seen[last(i.player)]; }).slice(0, 2).forEach(function (i) { add('부상', 'r', last(i.player) + ' ' + (i.what || ''), i.duration || '', 'data-pid="' + esc(i.player) + '"'); });
    (d.news || []).slice(0, 3).forEach(function (n) { add('신문', 'y', n && n.title, n && n.text || '', 'data-v6tab="story"'); });
    (d.promises || []).filter(function (p) { return p && p.ongoing; }).slice(0, 1).forEach(function (p) { add('약속', 'g', p.title, p.daysLeft != null ? p.daysLeft + '일 남음' : '', 'data-v6tab="squad@now"'); });
    H.L.slice(H.st === 'next' ? 1 : 0, 6).forEach(function (g) { var D = day(g.date), r = row(H.T, g.opp); if (g.opp) add('일정', 'm', clean(g.opp) + (g.home == null ? '' : g.home ? ', 홈' : ', 원정'), (D ? D.m + '월 ' + D.d + '일' : '') + (r && r.played ? ', ' + r.pos + '위' : ''), 'data-v6tab="matches"'); });
    return sheet('dtm-nw', '오늘 볼 것과 소식', H.K.rows.length ? '할 일 ' + H.K.rows.length + '건' : '', '<div class="dtm-l">' + L.join('') + '</div>', 'data-bfall="1"');
  }
  function foot(H) {
    var R = (H.d.recent || []).filter(function (g) { return g && g.opp && g.gf != null; }).slice(0, 5);
    return '<footer class="dtm-ft"><b class="a">지난 경기</b>' + (R.length ? R.map(function (g) { var rec = H.K.lastRec(g); return '<button type="button" ' + (rec && rec.id ? 'data-mcsel="' + esc(rec.id) + '"' : 'data-v6tab="matches"') + '>' + esc(clean(g.opp)) + ' <b class="' + (g.res === 'W' ? 'g' : g.res === 'L' ? 'r' : 'm') + '">' + g.gf + '-' + g.ga + ' ' + (RES[g.res] || '') + '</b></button>'; }).join('') : '<span>아직 치른 경기가 없어요</span>') + money(H.d) + '</footer>';
  }
  TH.home = function (H) { return '<div class="dtm-h">' + nextUp(H) + rankFlow(H) + (board(H, 12) || sheet('dtm-tb', '순위표', '', '<p class="cpe">개막하면 순위표가 채워져요.</p>', tblGo)) + movers(H) + wire(H) + '</div>' + foot(H); };

  // ── 선수단: 표 하나. 머리를 누르면 그 순서로 서요 ──
  var AT = [['속도', 'Pace'], ['결정', 'Finishing'], ['패스', 'Passing'], ['드리블', 'Dribbling'], ['수비', 'Tackling'], ['몸', 'Strength']], GK = { Finishing: 1, Dribbling: 1, Tackling: 1 };
  var COL = [['번호', 'number', 1], ['선수', 'name', 1], ['자리', 'pos', 1], ['경기', 'apps'], ['평점', 'rating'], ['최근 8경기', '', 0, 'l'], ['변화', 'dif'], ['골', 'goals'], ['도움', 'assists'], ['뛴 시간', 'minutes', 0, 'l']];
  var keep = function (p) { return !!p.keeper || short(Q.K.pos(p)) === 'GK'; }, av = function (p, k) { var v = p.attrs && p.attrs[k]; return OK(v) && !(GK[k] && keep(p)) ? Math.round(v) : null; };
  function val(p, k) { if (k === 'name') return clean(p.name); if (k === 'pos') return 'GKLBCRMWST'.indexOf(short(Q.K.pos(p)).charAt(0)) + line(short(Q.K.pos(p))) * 100; if (k === 'dif') return trend(Q.d, p).v; if (/^[A-Z]/.test(k)) return av(p, k); var v = p[k]; return OK(v) && !(k === 'rating' && !(+p.apps > 0)) ? +v : null; }
  function sorted() { var c = COL.filter(function (x) { return x[1] === SORT; })[0], up = c && c[2]; return Q.K.players.map(function (p, i) { return [p, val(p, SORT), i]; }).sort(function (a, b) { if (a[1] == null || b[1] == null) return (a[1] == null) - (b[1] == null) || a[2] - b[2]; var r = typeof a[1] === 'string' ? a[1].localeCompare(b[1], 'ko') : a[1] - b[1]; return (up ? r : -r) || a[2] - b[2]; }).map(function (z) { return z[0]; }); }
  TH.squad = function (Q) {
    var P = sorted(), many = P.length > 24 && !ALL, mx = P.reduce(function (m, p) { return Math.max(m, +p.minutes || 0); }, 1), has = P.some(function (p) { return trend(Q.d, p).L.length > 1; }), at = P.some(function (p) { return p.attrs && OK(p.attrs.Pace); }), hurt = {}, C = COL.filter(function (c) { return has || c[0] !== '최근 8경기' && c[1] !== 'dif'; });
    Q.hurt.forEach(function (h) { hurt[h[0].name] = h[1]; });
    var head = C.concat(at ? AT : []).map(function (c) { return '<th class="' + (c[3] || c[1] === 'name' ? 'l' : '') + '"' + (c[1] === SORT ? ' aria-sort="' + (c[2] === 1 ? 'ascending' : 'descending') + '"' : '') + '>' + (c[1] ? '<button type="button" data-dtmsort="' + c[1] + '">' + c[0] + (c[1] === SORT ? c[2] === 1 ? ' ▲' : ' ▼' : '') + '</button>' : c[0]) + '</th>'; }).join('');
    var end = P.filter(function (p) { var D = String(p.contract || '').slice(0, 10); if (!/^\d{4}-\d\d-\d\d$/.test(D) || !Q.d.gameDate) return false; var n = Y.daysBetween ? Y.daysBetween(String(Q.d.gameDate).slice(0, 10), D) : null; return n != null && n >= 0 && n <= 365; }), few = P.filter(function (p) { return !p.injured && (+p.minutes || 0) < mx * .15; });
    var some = function (L) { return L.slice(0, 3).map(function (p) { return esc(last(p.name)); }).join(', ') + (L.length > 3 ? ' 외 ' + (L.length - 3) + '명' : ''); }, F = [];
    if (Q.hurt.length) F.push('부상 <b class="r">' + some(Q.hurt.map(function (h) { return h[0]; })) + '</b>'); if (end.length) F.push('계약 1년 안 <b class="a">' + some(end) + '</b>'); if (few.length && mx > 400) F.push('출전이 적은 선수 <b>' + some(few) + '</b>');
    return '<section class="dtm-b dtm-sq"><h2><b>선수단</b><small>' + P.length + '명, 팀 평균 평점 <b>' + Q.avg + '</b>' + (Q.form ? ', ' + esc(Q.form) : '') + '</small></h2><table' + (has ? '' : ' class="nos"') + '><thead><tr>' + head + '</tr></thead><tbody>' + (many ? P.slice(0, 22) : P).map(function (p) {
      var t = trend(Q.d, p), s = p.sts && p.sts[0], inj = p.injured, r = +p.rating > 0 && +p.apps > 0;
      return '<tr class="' + (inj ? 'x' : '') + '" ' + open(p) + '>' + C.map(function (c) {
        var k = c[1]; if (k === 'number') return '<td class="n a">' + (p.number || '') + '</td>'; if (k === 'name') return '<td class="l"><button type="button" ' + open(p) + '>' + esc(clean(p.name)) + '</button>' + (s && !inj ? '<s class="' + s[1] + '" title="' + esc(s[2]) + '">' + esc(s[0]) + '</s>' : '') + '</td>'; if (k === 'pos') return '<td class="m">' + esc(short(Q.K.pos(p))) + '</td>';
        if (k === 'rating') return '<td class="n big">' + (r ? n1(p.rating, 1) : '–') + '</td>'; if (!k) return '<td class="l">' + spark(t.L, !(t.v < 0)) + '</td>'; if (k === 'dif') return '<td class="n">' + gap(t.v) + '</td>';
        if (k === 'minutes') return '<td class="l">' + (inj ? '<b class="r">부상 ' + (hurt[p.name] || '') + '</b>' : '<span class="dtm-br" title="' + (+p.minutes || 0).toLocaleString('ko-KR') + '분"><i style="width:' + Math.round((+p.minutes || 0) / mx * 100) + '%"></i></span>') + '</td>'; return '<td' + (+p[k] ? '' : ' class="m"') + '>' + (p[k] || 0) + '</td>';
      }).join('') + (at ? AT.map(function (a) { var v = av(p, a[1]); return '<td class="n"><u class="' + (v == null ? 'm' : v >= 15 ? 'hi' : v >= 12 ? 'g' : v < 9 ? 'm' : '') + '">' + (v == null ? '–' : v) + '</u></td>'; }).join('') : '') + '</tr>';
    }).join('') + '</tbody></table>' + (P.length > 24 ? '<button type="button" class="dtm-m" data-dtmall="1">' + (many ? '나머지 ' + (P.length - 22) + '명 보기' : '접기') + '</button>' : '') + '</section>' + (F.length ? '<footer class="dtm-ft"><b class="a">오늘 확인</b>' + F.map(function (f) { return '<span>' + f + '</span>'; }).join('') + '</footer>' : '');
  };
  TH.big = function () { return ''; };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.cpq [data-dtmsort],.cpq [data-dtmall]'), w; if (!b || !Q || !(w = b.closest('.cpq'))) return; e.preventDefault(); e.stopPropagation();
    var k = b.getAttribute('data-dtmsort'); if (k) SORT = k; else ALL = !ALL; w.innerHTML = TH.squad(Q); var f = w.querySelector(k ? '[data-dtmsort="' + k + '"]' : '[data-dtmall]'); if (f) f.focus({ preventScroll: true });
  }, true);

  // ── 경기 중 ──
  function shots(V) {   // 3분마다 늘어난 슈팅 수: 위가 우리, 아래가 상대
    var P = V.P.L.pts || [], A = [], B = [], i; for (i = 0; i < 30; i++) { A.push(0); B.push(0); }
    for (i = 0; i < P.length; i++) { var q = P[i], o = P[i - 1] || {}, k = Math.max(0, Math.min(29, Math.floor(((q.t || 0) - .01) / 3))), h = Math.max(0, (q.hh || 0) - (o.hh || 0)), a = Math.max(0, (q.ah || 0) - (o.ah || 0)); A[k] += V.mh ? h : a; B[k] += V.mh ? a : h; }
    var mx = Math.max(2, Math.max.apply(0, A.concat(B))); return P.length < 3 ? '' : '<div class="dtm-sh" role="img" aria-label="3분마다 슈팅 수, 위가 우리">' + A.map(function (v, i) { return '<i><b style="height:' + v / mx * 100 + '%"></b><u style="height:' + B[i] / mx * 100 + '%"></u></i>'; }).join('') + V.goals.map(function (g) { return '<em class="' + (g.us ? '' : 'o') + '" style="left:' + Math.min(99, g.t / .9).toFixed(1) + '%" title="' + esc(g.who) + ' ' + g.t + '분"></em>'; }).join('') + '</div>';
  }
  TH.live = function (V) {
    var m = V.m, sc = function (h) { var S = h ? m.hStats : m.aStats, v = S && S.TotalShots; return OK(v) ? +v : null; }, u = sc(V.mh), o = sc(!V.mh);
    var side = function (h) { return '<div class="' + (h ? 'h' : 'w') + (h === V.mh ? ' us' : '') + '">' + crest(V.d, V.K, h ? V.h : V.a, 'big') + '<p><b>' + esc(h ? V.h : V.a) + '</b><small>' + (V.list(h) || '&nbsp;') + '</small></p></div>'; };
    var G = V.goals.slice().reverse(), sh = shots(V), N = V.now, a = N ? Math.max(0, Math.min(N.T.length - 5, N.T.map(function (r) { return !!r.mine; }).indexOf(true) - 2)) : 0;
    return '<div class="dtm-lv"><header>' + side(true) + '<strong>' + V.hs + '<i>:</i>' + V.as + '</strong>' + side(false) + '<span><b>' + (V.clock ? V.clock.replace('\'', '분') : V.per) + '</b>' + (V.clock ? '<small>' + V.per + '</small>' : '') + '</span></header><div class="dtm-lg' + (N ? '' : ' two') + '">'
      + sheet('dtm-l1', '슈팅', '3분마다, 위가 우리', '<div class="dtm-tw">' + (u != null ? '<strong class="a">' + u + '</strong>' : '') + (sh || '<p class="cpe">기록이 조금 더 모이면 막대가 서요.</p>') + (o != null ? '<strong>' + o + '</strong>' : '') + '</div>')
      + sheet('dtm-l3', '득점 기록', G.length ? G.length + '골' : '', G.length ? '<div class="dtm-l">' + G.slice(0, 5).map(function (g) { return '<p class="' + (g.us ? '' : 'o') + '"><strong>' + g.t + '분</strong><b>' + esc(g.who) + '</b><small>' + (g.og ? '자책골' : g.n ? '시즌 ' + g.n + '호' : g.us ? '우리 골' : '상대 골') + '</small></p>'; }).join('') + '</div>' : '<p class="cpe">아직 골이 없어요.</p>')
      + (N ? sheet('dtm-l3', '이대로 끝나면', V.co, '<div class="dtm-l">' + N.T.slice(a, a + 5).map(function (r) { return '<p class="' + (r.mine ? 'me' : '') + '"><strong>' + r.pos + '</strong><b>' + esc(r.team) + '</b><strong class="p">' + r.points + '</strong></p>'; }).join('') + '</div>') : '')
      + '</div></div>';
  };
  Y.mods[ID] = { paint: paint, close: close, home: home, squad: squad, live: live };
})();
