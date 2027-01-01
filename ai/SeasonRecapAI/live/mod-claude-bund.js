/* 걸개 점수판 중계 (skins/claude-bund): 대회 큰 세트의 앱 테마. dev/skins/comp/build.py 가 core.js 와 bund.js 를 이어 붙여 만들어요. 여기를 직접 고치지 마세요. comp-set-v1
   그림은 모두 직접 그린 것이고 실제 대회 로고와 글꼴은 쓰지 않아요. */
(function () {
  'use strict';
  var Y = window.YG, ID = 'claude-bund', SH = 'bund-shell'; if (!Y || !Y.mods || Y.mods[ID]) return;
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
    var M = Y.mods, id = M.compday && M.compday.now() || document.documentElement.dataset.comp || CID['bund'] || 'bund'; if (!id) return '';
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
  FEAT.G = function (H) {
    var T = H.T, ok = T.length && T.every(function (r) { return OK(r.gf) && OK(r.ga); }); if (!ok || !T.some(function (r) { return +r.gf; })) return '';
    var S = mans(H), mn = S.reduce(function (m, p) { return Math.max(m, +p.minutes || 0); }, 0) * .3, B = [['뛴 거리', '90분에 km', function (p, s) { return per90(s.dist, p); }, 1, 4], ['전력 질주', '90분에 몇 번', function (p, s) { return +s.spr90; }, 1, 1], ['태클 성공', '시즌', function (p, s) { return +s.tkc; }, 0, 1], ['공 되찾기', '시즌', function (p, s) { return +s.pwon; }, 0, 1]].map(function (b) { return [b[0], b[1], S.filter(function (p) { return +p.minutes >= mn && +p.minutes > 0; }).map(function (p) { return [p, b[2](p, stat(H, p))]; }).filter(function (x) { return x[1] >= b[4]; }).sort(function (x, y) { return y[1] - x[1]; }).slice(0, 2 + Math.min(3, H.xr)), b[3]]; }).filter(function (b) { return b[2].length > 1; }); if (B.length < 2) return '';
    var gf = T.reduce(function (m, r) { return Math.max(m, +r.gf); }, 1), ga = T.reduce(function (m, r) { return Math.max(m, +r.ga); }, 1), rk = T.filter(function (r) { return H.me && +r.gf > +H.me.gf; }).length + 1;
    return feat('G', '더 뛰고 더 넣는 팀', H.me ? '득점 ' + H.me.gf + '골, 리그 ' + rk + '위' : '', '<div class="g" style="--n:' + T.length + '"><p><b>득점</b><b>실점</b></p>' + T.map(function (r) { return '<button type="button" class="' + (r.mine ? 'me' : '') + '" ' + tblGo + ' title="' + esc(r.pos + '위 ' + r.team + '\n득점 ' + r.gf + ', 실점 ' + r.ga) + '"><em>' + r.gf + '</em><span><i style="height:' + (r.gf / gf * 100).toFixed(0) + '%"></i></span>' + crest(H.d, H.K, r.team) + '<span class="a"><i style="height:' + (r.ga / ga * 100).toFixed(0) + '%"></i></span><em>' + r.ga + '</em></button>'; }).join('') + '</div><div class="c4">' + B.map(function (b) { return sec(b[0], b[1], '<ul>' + b[2].map(function (x, i) { return '<li' + (i ? '' : ' class="t"') + '>' + (i ? '<b>' + esc(last(x[0].name)) + '</b>' : pic(x[0])) + '<strong>' + n1(x[1], b[3]) + '</strong></li>'; }).join('') + '</ul>'); }).join('') + '</div>', tblGo);
  };
  FEAT.B = function (H) {
    var S = season(H).filter(function (m) { return m.full; }), q = rep(6, function () { return '0'; }).split('').map(function () { return [0, 0]; }), n = 0; S.forEach(function (m) { m.G.forEach(function (g) { q[Math.max(0, Math.min(5, Math.ceil(g.t / 15) - 1))][g.us ? 0 : 1]++; n++; }); }); if (n < 6) return '';
    var mx = Math.max.apply(0, q.map(function (v) { return Math.max(v[0], v[1]); })), best = q.reduce(function (b, v, i) { return v[0] > q[b][0] ? i : b; }, 0), res = function (L) { var c = function (f) { return L.filter(f).length; }; return c(function (m) { return m.gf > m.ga; }) + '승 ' + c(function (m) { return m.gf === m.ga; }) + '무 ' + c(function (m) { return m.gf < m.ga; }) + '패'; }, F = S.filter(function (m) { return m.G.length; }), A = F.filter(function (m) { return m.G[0].us; }), B = F.filter(function (m) { return !m.G[0].us; }), by = {}, sg = 0, sa = 0; S.forEach(function (m) { m.men.forEach(function (p) { if (p.on == null) return; sg += +p.goals || 0; sa += +p.assists || 0; if (+p.goals) by[p.name] = (by[p.name] || 0) + +p.goals; }); });
    var T = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; }).slice(0, 2).map(function (k) { return esc(last(k)) + ' ' + by[k] + '골'; }).join(', '), lost = A.filter(function (m) { return m.gf < m.ga; }).length, won = B.filter(function (m) { return m.gf > m.ga; }).length;
    return feat('B', '단판에서 갈리는 순간', '이번 시즌 ' + S.length + '경기', sec('시간대별 골과 실점', '15분씩, 위가 우리 골', '<div class="g">' + q.map(function (v, i) { return '<div class="' + (i === best ? 'on' : '') + '"><strong>' + v[0] + '</strong><span><i style="height:' + (v[0] / mx * 100).toFixed(0) + '%"></i></span><small>' + (i * 15 + 1) + '~' + (i * 15 + 15) + '분</small><span class="a"><i style="height:' + (v[1] / mx * 100).toFixed(0) + '%"></i></span><em>' + v[1] + '</em></div>'; }).join('') + '</div>') + '<div class="c3">' + [['먼저 넣었을 때', A.length + '경기', res(A), lost ? lost + '번 뒤집혔어요' : '한 번도 뒤집히지 않았어요'], ['먼저 내줬을 때', B.length + '경기', res(B), won ? won + '번 뒤집었어요' : '아직 뒤집은 경기가 없어요'], ['교체 선수', '', sg + '골 ' + sa + '도움', T || '아직 골이 없어요']].map(function (x) { return sec(x[0], x[1], '<p class="v">' + x[2] + '</p><p>' + x[3] + '</p>'); }).join('') + '</div>', 'data-v6tab="stats"');
  };
  FEAT.W = function (H) {
    var a = H.me, b = H.or; if (!a || !b || !+a.played || !+b.played) return ''; var L = H.K.games().filter(function (g) { return g.lg !== false && RES[g.res] && g.gf != null; }).slice(-5), fa = H.K.form(a).f, fb = H.K.form(b).f, n = Math.min(fa.length, fb.length); if (n < 3) return ''; fa = fa.slice(-n); fb = fb.slice(-n); if (L.length < n || L.slice(-n).some(function (g, i) { return g.res !== fa.charAt(i); })) L = []; else L = L.slice(-n);
    var cu = function (f) { var s = 0; return f.split('').map(function (c) { return s += c === 'W' ? 3 : c === 'D' ? 1 : 0; }); }, A = cu(fa), B = cu(fb), X = function (i) { return ((i + .5) / n * 100); }, Yy = function (v) { return 94 - v / (n * 3) * 88; }, pl = function (V, c) { return '<polyline class="' + c + '" points="' + V.map(function (v, i) { return X(i).toFixed(1) + ',' + Yy(v).toFixed(1); }).join(' ') + '"/>'; }, dot = function (V, c, o) { return V.map(function (v, i) { return '<i class="' + c + '" style="left:' + X(i).toFixed(1) + '%;top:' + Yy(v).toFixed(1) + '%">' + (i === n - 1 ? '<b>' + (c ? '상대 ' : '우리 ') + v + '점</b>' : '') + '</i>'; }).join(''); }, pt = function (r, k) { return n1(r[k] / r.played, 2); };
    var line = function (f, G, name) { return '<div class="r" style="--n:' + n + '"><b title="' + esc(name) + '">' + crest(H.d, H.K, name) + '<span>' + esc(name) + '</span></b>' + f.split('').map(function (c, i) { var g = G[i]; return '<i' + (c === 'W' ? ' class="on"' : '') + '><b>' + RES[c] + '</b>' + (g ? '<small>' + esc(clean(g.opp)) + ' ' + g.gf + '-' + g.ga + '</small>' : '') + '</i>'; }).join('') + '</div>'; };
    return feat('W', '두 팀의 요즘', '리그 최근 ' + n + '경기 승점', '<div class="r l"><b></b><div><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + pl(B, 'o') + pl(A, '') + '</svg>' + dot(B, 'o') + dot(A, '') + '</div></div>' + line(fa, L, H.d.club) + line(fb, [], H.opp) + big([[pt(a, 'gf') + ', ' + pt(b, 'gf'), '경기당 득점, 우리와 상대'], [pt(a, 'ga') + ', ' + pt(b, 'ga'), '경기당 실점, 우리와 상대'], [a.won + '승, ' + b.won + '승', '이번 시즌 승리, 우리와 상대']]), 'data-v6tab="game"');
  };
  MO.bund = mot('<g stroke="#9d0711" stroke-width="2">' + rep(17,function (i) { return '<path d="M' + (i*100) + ' 0v420"/>'; }) + '</g>');
  MO.dfb = mot('<g fill="#012023" opacity=".75">' + rep(9,function (r) { return rep(34,function (c) { var q=Math.sin(c*.33+r*.5)*.5+.5; return '<circle cx="' + (c*48+(r%2)*24) + '" cy="' + (r*48+18) + '" r="' + (2+q*15).toFixed(1) + '"/>'; }); }) + '</g>');
  MO.dsc = mot('<g fill="none" stroke="#c9a45c" stroke-width="1.4" opacity=".75">' + rep(8,function (i) { return '<path d="M' + (1250+i*26) + ' 440C' + (1390+i*22) + ' 380 ' + (1410+i*20) + ' ' + (140+i*10) + ' 1640 ' + (10+i*26) + '"/>'; }) + '</g>');
  // ── 이 테마의 모양 ──
  TH.fonts = { bund: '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', dfb: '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', dsc: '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' };
  TH.mark = 'M2 5H22V18H2Z M7 2V8M17 2V8M12 10V16M5 12H9M15 12H19';
  // 분데스리가: 검은 시계와 구단 색 네모 둘. 네모 안에 큰 숫자가 서고, 순위와 선발 명단도 네모난 판이에요. 우리 팀 판만 구단 색이에요.
  function rail(H, T) {
    return '<div class="ud-rl" style="--n:' + T.length + '">' + T.map(function (r, i) { var o = r.mine; return '<button type="button" class="ud-p' + (o ? ' us' : '') + ' z-' + esc(r.zone || 'no') + '" ' + tblGo + ' title="' + esc((r.pos || i + 1) + '위 ' + r.team + (H.K.zone && H.K.zone(r.zone) ? '\n' + H.K.zone(r.zone) : '')) + '">' + crest(H.d, H.K, r.team) + '<b>' + r.points + '</b><em>' + (r.pos || i + 1) + '</em></button>'; }).join('') + '</div>';
  }
  LUX = { '': ['b', 'Gsfx', 'bund'], dfb: ['p', 'Bosx', 'dfb'], dsc: ['b', 'Wsfx', 'dsc'] };
  TH.big = function (p) {
    return '<button type="button" class="cp-ph cp-big" ' + open(p) + ' aria-label="' + esc(clean(p.name)) + ' 선수 창 열기"><strong>' + (p.number || '') + '</strong>' + face(p) + '</button><div class="cp-bd"><h2>' + esc(clean(p.name)) + '</h2><p class="cp-ps">' + who(p) + '</p>' + stats(p) + '<button type="button" class="cpb on" ' + open(p) + '>선수 창 열기</button></div>';
  };
  TH.squad = function (Q) {
    var one = function (p, c) { return man(p, 'ud-p nm ' + (c || ''), '<u>' + (p.number || '') + '</u><b>' + esc(last(p.name)) + '</b><strong>' + rate(p) + '</strong>' + tag(p)); };
    return '<div class="cp-st ud-sq"><div class="cp-l"><p class="cp-hd"><b>' + (Q.has ? '오늘의 선발' : '자주 뛴 11명') + (Q.form ? ' ' + esc(Q.form) : '') + '</b><span>' + side() + '</span></p>' + [['공격', 3], ['미드', 2], ['수비', 1], ['골키퍼', 0]].map(function (z) { var A = Q.xi.filter(function (a) { return a.ln === z[1]; }).sort(function (a, b) { return a.x - b.x; }); return A.length ? '<div class="cp-ln"><h2>' + z[0] + '</h2><div>' + A.map(function (a) { return one(a.p); }).join('') + '</div></div>' : ''; }).join('')
      + '<div class="cp-ln sb"><h2>교체</h2><div>' + Q.sub.slice(0, 8).map(function (p) { return one(p, 'gy'); }).join('') + '</div></div></div><section class="ud-p cp-me ud-me" id="uqPanel">' + TH.big(Q.me) + '</section></div>';
  };
  Y.mods[ID] = { paint: paint, close: close, home: home, squad: squad, live: live };
  Y.mods[ID].roomMark = TH.roomMark;
})();
