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
    var M = Y.mods, id = M.compday && M.compday.now() || document.documentElement.dataset.comp || CID['epl'] || 'epl'; if (!id) return '';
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
  BG.s = function () {
    var l = function (x) { return 'M0 0H' + x + 'l40 69h-28l84 81H0z'; }, r = function (x) { return 'M1480 150H' + (1480 - x) + 'l-40-69h28l-84-81H1480z'; };
    return '<svg class="bk" viewBox="0 0 1480 150" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="cxv"><stop offset=".28" stop-color="#8a35f0"/><stop offset=".5" stop-color="#37003c"/><stop offset=".72" stop-color="#8a35f0"/></linearGradient></defs><path fill="url(#cxv)" d="M0 0h1480v150H0z"/><path fill="#fff" d="' + l(434) + r(434) + '"/><path fill="var(--ca)" d="' + l(422) + '"/><path fill="var(--cb)" d="' + r(422) + '"/></svg>';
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
  FEAT.E = function (H) {
    var T = H.T, me = H.me, F = H.K.simAll(), by = {}, left = (H.d.status || {}).remaining; if (!me || !+me.played || !F.length || T.length < 6) return ''; F.forEach(function (r) { by[r.team] = r; });
    var P = T.map(function (r) { return +r.points; }), hi = Math.max.apply(0, P), lo = Math.min.apply(0, P), at = function (v) { return (v - lo) / (hi - lo || 1) * 100; }, seen = {}, tall = 0, top = T[0];
    var Z = ['europe', 'up', 'playoff'].filter(function (z) { return T.some(function (r) { return r.zone === z; }); })[0], zl = Z ? /UCL|챔피언/.test(H.K.zone(Z)) ? '챔스' : H.K.zone(Z) : '', cut = Z && T.filter(function (r) { return r.zone === Z; }).pop(), dn = T.filter(function (r) { return r.zone === 'down'; })[0];
    var line = [[top, '선두'], [cut, zl + ' 자리'], [dn, '강등권']].filter(function (x) { return x[0]; }), last0 = 999; line = line.filter(function (x) { var a = at(+x[0].points); if (last0 - a < 11) return false; last0 = a; return true; });
    // clubs level on points stand on each other: ours, the large one, always at the foot, and the line grows with the highest pile
    var pile = T.slice().reverse().map(function (r) { var k = +r.points, us = k === +me.points, s = r.mine ? 0 : seen[k] = (seen[k] || 0) + 1, y = r.mine ? 0 : 1.75 * Math.min(3, us ? s : s - 1) + (us ? 1.4 : 0), t = r.mine || r === top && at(+me.points) < 95 || r === T[T.length - 1] && at(+me.points) > 5; tall = Math.max(tall, y + (r.mine ? 3 : 1.6)); return '<span class="' + (r.mine ? 'me' : '') + '" title="' + esc(r.pos + '위 ' + r.team + ', ' + k + '점') + '" style="left:' + at(k).toFixed(1) + '%;--y:' + y.toFixed(2) + 'em">' + crest(H.d, H.K, r.team) + (t ? '<em>' + k + '</em>' : '') + '</span>'; }).join('');
    var lad = '<div class="l" style="height:' + Math.max(7.6, tall + 4).toFixed(1) + 'em">' + pile + line.map(function (x) { return '<s style="left:' + at(+x[0].points).toFixed(1) + '%"' + (at(+x[0].points) > 88 ? ' class="r"' : '') + '>' + x[1] + '</s>'; }).join('') + '</div>';
    var n = Math.min(T.length, Math.max(5, 4 + H.xr)), R = T.slice(0, n); if (R.indexOf(me) < 0) R[n - 1] = me; var pc = function (v) { v = (+v || 0) * 100; return bar(v) + '<b>' + (v > 0 && v < 1 ? '1% 아래' : Math.round(v) + '%') + '</b>'; };
    var gap = me === top ? T[1] ? '2위와 ' + (me.points - T[1].points) + '점 차' : '' : '선두와 ' + (top.points - me.points) + '점 차';
    return feat('E', H.st === 'end' ? '시즌 순위, 이렇게 끝났어요' : me.pos <= 8 ? '우승 경쟁, 어디까지 왔나' : '순위 경쟁, 어디까지 왔나', gap + (left > 0 ? ', 남은 ' + left + '경기' : ''), lad + '<table><tr><th></th><th>구단</th><th>승점</th><th>득실</th><th>예상 승점</th><th>우승</th>' + (Z ? '<th>' + esc(zl) + ' 자리</th>' : '') + '</tr>' + R.map(function (r) { var f = by[r.team] || {}, z = f.zones || {}; return '<tr class="' + (r.mine ? 'me' : '') + '"><td>' + r.pos + '</td><td><span>' + crest(H.d, H.K, r.team) + esc(r.team) + '</span></td><td><b>' + r.points + '</b></td><td>' + sign(+r.gd || 0) + '</td><td>' + (OK(f.exp) ? Math.round(f.exp) : '') + '</td><td class="v">' + pc(z.champion != null ? z.champion : (f.probs || [])[0]) + '</td>' + (Z ? '<td class="v">' + pc(z[Z]) + '</td>' : '') + '</tr>'; }).join('') + '</table>', tblGo);
  };

  // ── 이 테마의 모양 ──
  TH.fonts = { isle: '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', big: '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' };
  TH.mark = 'M2 3H8V17H2Z M8 6H22V14H8 M12 10H19';
  // 프리미어리그: 실제 중계의 화면 짜임. 두 구단 색이 반씩 갈리는 대진 화면, 흰 판에 색 띠가 붙는 순위표와 일정, 형광 판 앞의 선수 기록표, 원근 경기장의 선발 명단.
  // 우리 색은 FM이 준 구단 색, 상대 색은 경기 자료나 구단 그림에서 읽어요. 가운데 표시는 직접 그린 왕관 쓴 공이에요.
  var MARK = '<svg class="is-mk" viewBox="-4 -4 56 72" aria-hidden="true"><path class="o" d="M8 22 4 4l11 8 9-11 9 11 11-8-4 18zM43 42a19 19 0 1 1-38 0 19 19 0 0 1 38 0z"/><path d="M8 22 4 4l11 8 9-11 9 11 11-8-4 18z" fill="currentColor"/><circle cx="24" cy="42" r="19" fill="currentColor"/><path class="c" d="m24 33 8.6 6.2-3.3 10h-10.6l-3.3-10zM24 23.5v9.500M43 38l-10.400 1.200M35.500 57l-6.200-7.800M12.500 57l6.200-7.800M5 38l10.400 1.200" fill="none" stroke-width="3" stroke-linejoin="round"/></svg>';
  var BOLT = '<svg class="is-bt" viewBox="0 0 400 260" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0h118l60 96h-46l120 164H96L30 150h42z"/><path d="M262 0h138v210l-54-74h40z"/></svg>';
  INK = '#37003c';
  TH.paint = function () { var c = mine(S.data), r = document.documentElement.style, t = c; for (var i = 0; i < 30 && 1.05 / (lum(t) + .05) < 4.6; i++) t = hex(rgb(t).map(function (v) { return v * .93; })); r.setProperty('--is-us', c); r.setProperty('--is-ui', ink(c)); r.setProperty('--is-ut', t); };
  TH.em = MARK;
  TH.wide = function (H) {
    var T = H.T, me = H.me, n = Math.min(6 + H.xr, T.length), at = me ? T.indexOf(me) : 0, a = Math.max(0, Math.min(T.length - n, at - 2 - Math.floor(H.xr / 2))), L = T.slice(a, a + n); if (!n) return '';
    return '<article class="cpx cx-wd"><h2><button type="button" ' + tblGo + '>' + '순위' + '</button><small>' + played(H) + '</small></h2><table><thead><tr><th></th><th>구단</th><th>승</th><th>무</th><th>패</th><th>득실</th><th>승점</th></tr></thead><tbody>' + L.map(function (r) {
      var v = function (k) { return OK(r[k]) ? r[k] : '–'; };
      return '<tr class="' + (r.mine ? 'me' : '') + '"><td class="z-' + esc(r.zone || 'no') + '"' + (H.K.zone(r.zone) ? ' title="' + esc(H.K.zone(r.zone)) + '"' : '') + '>' + r.pos + '</td><td><span>' + crest(H.d, H.K, r.team) + '<em>' + esc(r.team) + '</em></span></td><td>' + v('won') + '</td><td>' + v('drawn') + '</td><td>' + v('lost') + '</td><td>' + sign(+r.gd || 0) + '</td><td><b>' + r.points + '</b></td></tr>'; }).join('') + '</tbody></table></article>';
  };
  LUX = { '': ['s', 'Ewsx', '', 7] };
  TH.big = function (p) {
    return '<button type="button" class="is-ph cp-big" ' + open(p) + ' aria-label="' + esc(clean(p.name)) + ' 선수 창 열기">' + BOLT + face(p) + '</button>' + MARK + '<div class="cp-bd"><h2>' + esc(clean(p.name)) + '</h2><p class="cp-ps">' + who(p) + '</p>' + stats(p) + '<button type="button" class="cpb on" ' + open(p) + '>선수 창 열기</button></div>';
  };
  TH.squad = function (Q) {
    var one = function (a) { var y = a.y / 100, s = .9 + y * .12, x = 50 + (a.x - 50) * (.62 + y * .3); return man(a.p, 'pp', '<i>' + face(a.p) + '</i><span><u>' + (a.p.number || '') + '</u><em>' + esc(last(a.p.name)) + '</em><strong>' + rate(a.p) + '</strong></span>' + tag(a.p), 'left:' + x.toFixed(1) + '%;top:' + ((a.y - 18) / 72 * 80 + 1).toFixed(1) + '%;font-size:' + s.toFixed(2) + 'em;z-index:' + Math.round(a.y)); };
    return '<div class="cp-two is-sq"><div class="cp-l"><section class="is-pi"><svg class="ln" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true"><path class="g" d="M190 24h620l170 552H20z"/><path d="M190 24h620l170 552H20zM106 296h788M392 24l-14 74h244l-14-74M318 576l22-104h320l22 104"/><ellipse cx="500" cy="296" rx="116" ry="62"/></svg>' + Q.xi.map(one).join('') + '<div class="is-sd">' + BOLT + '<b>' + esc(Q.form || '선발 11') + '</b><small>' + (Q.has ? '선발 명단' : '자주 뛴 11명') + '</small>' + crest(Q.d, Q.K, Q.d.club, 'big') + '</div></section>' + subs('is-sb') + '</div><section class="cpx cp-me is-me is-pl" id="uqPanel">' + TH.big(Q.me) + '</section></div>';
  };
  Y.mods[ID] = { paint: paint, close: close, home: home, squad: squad, live: live };
  Y.mods[ID].roomMark = TH.roomMark;
})();
