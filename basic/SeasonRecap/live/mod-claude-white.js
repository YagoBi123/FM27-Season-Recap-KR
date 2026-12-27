/* 깔끔 화이트 (skins/claude-white): 위쪽 가운데 방 메뉴와 홈. 이 테마를 고른 사람만 불러와요 (mod-rooms.js geminiSkin). own-look-v1 */
(function () {
  'use strict';
  var Y = window.YG, ID = 'claude-white'; if (!Y || !Y.mods || Y.mods[ID]) return;
  var $ = function (i) { return document.getElementById(i); }, esc = Y.esc, S = Y.state;
  var OK = function (v) { return v !== null && v !== undefined && v !== '' && isFinite(+v); };
  var n1 = function (v, k) { return (+v).toFixed(k); }, sign = function (v) { return v > 0 ? '+' + v : v < 0 ? '−' + -v : '0'; };
  var RES = { W: '승', D: '무', L: '패' };

  // ── 틀: 왼쪽 메뉴의 단추를 그대로 위로 옮겨요 (연결은 그대로) ──
  var HOME = {};   // id → [원래 부모, 원래 다음 칸]
  function move(id, to, before) {
    var el = $(id); if (!el || !to) return;
    if (!HOME[id]) HOME[id] = [el.parentNode, el.nextSibling];
    if (el.parentNode !== to || (before && el.nextSibling !== before)) to.insertBefore(el, before || null);
  }
  // ── 방 제목 한 문장: 방 이름은 진하게, 지금 상태는 옅게 ──
  var SAY = { 'squad@list': '한 명씩 자세히 봐요.', 'squad@xi': '가장 잘한 열한 명이에요.', 'squad@mins': '누가 얼마나 뛰었는지 봐요.', 'squad@grow': '얼마나 자랐는지 봐요.', tactic: '우리 선수에게 맞는 전술을 찾아요.', 'desk@check': '빈자리를 먼저 찾아요.', 'desk@alert': '곧 끝나는 계약과 주급을 봐요.', training: '이번 주는 이렇게 준비해요.', youth: '다음 주인공을 찾아요.', 'scout@cmp': '두 선수를 나란히 놓아요.',
    lab: '숫자로 보는 우리 팀이에요.', leaders: '리그에서 누가 앞서는지 봐요.', stats: '누가 잘했는지 숫자로 봐요.', records: '이번 시즌에 남긴 기록이에요.', trend: '여기까지 걸어온 길이에요.', rival: '자꾸 만나게 되는 팀이 있어요.', market: '팀의 돈과 계약을 한눈에 봐요.', nsp: '다음 시즌을 미리 준비해요.', 'desk@ledger': '사고판 기록을 모두 모았어요.', xfer: '이적 이야기를 날짜대로 모았어요.',
    matches: '지난 경기와 다음 경기를 모았어요.', comps: '나가는 대회를 한눈에 봐요.', analysis: '한 경기를 깊이 봐요.', lobby: '읽던 곳부터 이어서 봐요.', trophy: '함께 쌓아 온 시간이에요.', diary: '시즌을 하루씩 돌아봐요.', mcard: '감독님의 지금까지예요.', story: '오늘 신문이 나왔어요.', stand: '오늘의 신문을 골라 봐요.', club: '감독님의 말이 기사가 돼요.', fans: '팬들은 이렇게 말해요.', 'club@shirts': '등번호에도 역사가 있어요.', cards: '우리 선수를 모아 봐요.', deck: '이번 시즌 덱을 꾸며요.', ach: '하나씩 이뤄 가요.', bingo: '한 줄씩 채워 가요.', shop: '야고비를 마음대로 꾸며요.' };
  function ftOver(m) { return !!(m && (m.done || /^\s*full\s*-?\s*time\s*$/i.test(String(m.period || '')))); }   // ft-say-v1 (PC 12-23 F15: '경기 중 · 90분' and '오늘 웨스트햄을 만나요' after the whistle, while FM stays on its full-time screen): same test as the 매치센터 strip
  function say(key, live) {
    var d = S.data || {}, st = d.status || {}, q = (d.squad || []).length, x;
    if (key === 'game') {
      var lm = d.liveMatch && d.liveMatch.match; if (ftOver(lm)) return '오늘 경기가 끝났어요.';
      if (live) return '지금 경기 중이에요.';
      x = (d.next || [])[0]; if (!x || !x.opp) return '다음 경기를 준비해요.';
      var n = x.date && d.gameDate ? Math.round((Date.parse(x.date) - Date.parse(d.gameDate)) / 864e5) : NaN, w = n === 0 ? '오늘 ' : n === 1 ? '내일 ' : n > 1 ? n + '일 뒤 ' : '다음은 ';
      return w + josa(Y.cleanName(x.opp), '을', '를') + ' 만나요.';
    }
    if (key === 'squad@now') { x = (d.squad || []).filter(function (p) { return p.injured; }).length; return q ? q + '명이 함께해요.' + (x ? ' ' + x + '명은 치료 중이에요.' : '') : ''; }
    if (key === 'insights') return OK(st.position) && OK(st.points) ? '지금 ' + st.position + '위, 승점 ' + st.points + '점이에요.' : '이번 시즌을 한눈에 봐요.';
    if (key === 'predict') return +st.remaining > 0 ? '남은 ' + st.remaining + '경기를 미리 그려 봐요.' : '시즌의 끝을 미리 그려 봐요.';
    if (key === 'scout') { x = (d.market || {}).transferBudget; return x ? '쓸 수 있는 돈은 ' + x + '이에요.' : '어떤 선수가 필요한지 찾아요.'; }
    return SAY[key] || SAY[String(key).split('@')[0]] || '';
  }
  function title(room, key, live) {
    var bar = $('v6bar'), el = $('whline'), t = room && key !== 'now' && key !== '@report' ? say(key, live) : ''; if (!bar) return;
    if (!t) { if (el) el.hidden = true; document.body.classList.remove('wh-line'); return; }
    if (!el) { el = document.createElement('h1'); el.id = 'whline'; bar.parentNode.insertBefore(el, bar); }
    var h = '<b>' + esc(room.n) + '.</b> <span>' + esc(t) + '</span>'; if (el._h !== h) { el.innerHTML = h; el._h = h; }
    el.hidden = false; document.body.classList.add('wh-line');
  }
  function paint(rooms, room, key, live) {
    title(room, key, live);
    var top = document.querySelector('header.top'), st = top && top.querySelector('.state'), more = $('v6morep'); if (!st) return;
    move('v6rooms', top, st);
    if ($('v6more')) move('notiBtn', st, $('v6more'));
    [['refresh', '지금 갱신'], ['thqBtn', '테마'], ['yfBtn', '찾기'], ['notiBtn', '설정'], ['v6moreb', '더 보기']].forEach(function (x) { var b = $(x[0]); if (b && !b.getAttribute('aria-label')) b.setAttribute('aria-label', x[1]); });
    document.body.classList.add('own-shell');
  }
  function close() {
    if (!Object.keys(HOME).length) return;   // 두 테마가 같은 표시를 쓰니 내가 옮긴 것이 있을 때만 되돌려요
    document.body.classList.remove('own-shell', 'wh-line'); var ln = $('whline'); if (ln) ln.remove();
    Object.keys(HOME).reverse().forEach(function (id) { var el = $(id), h = HOME[id]; if (el && h[0]) h[0].insertBefore(el, h[1] && h[1].parentNode === h[0] ? h[1] : null); });
    HOME = {};
  }

  // ── 홈 ──
  function day(s) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(s || '')); return m ? { m: +m[2], d: +m[3], w: '일월화수목금토'[new Date(Date.UTC(+m[1], m[2] - 1, +m[3])).getUTCDay()] } : null; }
  function md(s) { var x = day(s); return x ? x.m + '월 ' + x.d + '일' : ''; }
  function dots(K, row) { var F = K.form(row); return F.f ? '<span class="wf" role="img" aria-label="최근 ' + F.f.split('').map(function (c) { return RES[c]; }).join(' ') + '">' + F.f.split('').map(function (c, i) { return '<i class="' + c + '"' + (F.tips[i] ? ' title="' + esc(F.tips[i]) + '"' : ' title="' + RES[c] + '"') + '></i>'; }).join('') + '</span>' : ''; }
  function crest(d, K, name, cls) { return name === d.club ? (d.hasCrest ? '<img class="' + cls + '" src="/img/crest" alt="" onerror="this.style.visibility=\'hidden\'">' : '<i class="' + cls + '"></i>') : K.logo(d, name, cls) || '<i class="' + cls + ' no">' + esc(String(name || '').slice(0, 1)) + '</i>'; }
  function josa(w, a, b) { var c = String(w || '').charCodeAt(String(w || '').length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? a : b) : a); }
  function pitch(d, me, T, nx) {   // 이 경기를 이기면
    if (!nx) return '';
    var opR = T.filter(function (r) { return Y.cleanName(r.team) === Y.cleanName(nx.opp); })[0];
    if (!me || nx.league === false || !opR) return nx.comp ? esc(nx.comp) + '에서 만나요.' : '';
    if (me.played === 0) return '리그 첫 경기예요.';   // prs-day-v1: a 0-point table has no real places
    var p = +me.points + 3, wg = (+me.gd || 0) + 1, wf = (+me.gf || 0) + 1, up = T.filter(function (r) { var g = +r.gd || 0; return !r.mine && +r.pos < +me.pos && (+r.points < p || +r.points === p && (g < wg || g === wg && (+r.gf || 0) <= wf)); }) /* pos-one-v1b (PC 12-23 A6: 10위 here, 11위 on the pre-match card): level on points is settled by 골득실 (a win +1) then 다득점, as everywhere else */, near = T.filter(function (r) { return +r.pos === +me.pos - 1; })[0], und = T.filter(function (r) { return +r.pos === 2; })[0];
    if (+me.pos === 1) return und ? '이기면 2위 ' + esc(und.team) + '보다 ' + (p - und.points) + '점 앞서요.' : '선두를 지키는 경기예요.';
    if (up.length) return '이기면 ' + (+me.pos - up.length) + '위까지 올라갈 수 있어요.';
    return near ? '이기면 바로 위 ' + esc(josa(near.team, '과', '와')) + ' ' + (near.points - p) + '점 차예요.' : '';
  }
  function liveHero(d, K, T, me) {   // 경기 중: 점수판 하나
    var m = K.live, opp = Y.cleanName(m.mineHome ? m.away : m.home), opR = T.filter(function (r) { return Y.cleanName(r.team) === opp; })[0];
    var side = function (nm, row, cls) { return '<div class="wh-s ' + cls + '">' + crest(d, K, nm, 'wh-cr') + '<b title="' + esc(nm) + '">' + esc(nm) + '</b><span>' + (row && row.pos ? row.pos + '위 · ' + row.points + '점' : esc(m.comp || '')) + '</span></div>'; };
    var A = m.mineHome === false ? opp : d.club, B = m.mineHome === false ? d.club : opp, rA = A === d.club ? me : opR, rB = B === d.club ? me : opR;
    var goals = function (L) { return (L || []).filter(function (x) { return String(x.type) === '1'; }).map(function (x) { return esc(K.last(x.p)) + ' ' + esc(x.time) + '\u2032'; }).join(', '); };
    var g1 = goals(m.hInc), g2 = goals(m.aInc), C = [], hs = m.hStats || {}, as = m.aStats || {};
    [['점유율', 'TotalPossession', '%'], ['슈팅', 'TotalShots', ''], ['기대 득점', 'ExpectedGoals', '']].forEach(function (x) { if (OK(hs[x[1]]) && OK(as[x[1]])) C.push('<div><dt>' + x[0] + '</dt><dd><b>' + hs[x[1]] + x[2] + '</b><i>' + as[x[1]] + x[2] + '</i></dd></div>'); });
    return '<section class="wh-top live">' + side(A, rA, 'l') + '<div class="wh-c"><p class="k"><i class="wh-on"></i>' + esc(ftOver(m) ? '경기 종료' : '경기 중 · ' + String(m.time || '').split(':')[0] + '분') + '</p><h1>' + esc(m.hs) + '<s>–</s>' + esc(m.as) + '</h1><p class="d">' + ([g1, g2].filter(Boolean).join(' / ') || esc(m.comp || '')) + '</p><p class="a"><button type="button" class="wh-pill" data-go="game">경기 화면 열기</button></p></div>' + side(B, rB, 'r') +
      (C.length ? '<dl class="wh-cmp">' + C.join('') + '</dl>' : '') + '</section>';
  }
  function hero(d, K, T, me, nx) {
    if (K.live) return liveHero(d, K, T, me);
    var end = d.seasonComplete || d.phase === 'review', out = '', links = [];
    if (!nx) {
      var t = end ? ['정규 시즌 종료', '수고했어요.', '이번 시즌 기록과 다음 시즌 준비를 한곳에 모았어요.'] : ['다음 일정', '기다리는 중.', d._nxHeld ? '다음 일정이 확인되면 바로 보여 줄게요.' : '확정된 경기가 들어오면 바로 보여 줄게요.'];
      return '<section class="wh-top solo"><div class="wh-c"><p class="k">' + t[0] + '</p><h1>' + t[1] + '</h1><p class="d">' + t[2] + '</p><p class="a">' + (end ? '<button type="button" class="wh-pill" data-v6tab="@report">시즌 결산 보기</button><button type="button" class="wh-lk" data-nav="nsp@plan">보강 계획</button>' : '<button type="button" class="wh-pill" data-v6tab="squad@now">선수단 보기</button>') + '</p></div></section>';
    }
    var dd = K.today && nx.date ? K.between(K.today, nx.date) : null, D = day(nx.date), opp = Y.cleanName(nx.opp), opR = T.filter(function (r) { return Y.cleanName(r.team) === opp; })[0];
    var k = [dd === 0 ? '오늘' : dd === 1 ? '내일' : dd > 1 ? dd + '일 뒤' : '다음 경기', D ? D.m + '월 ' + D.d + '일 ' + D.w + '요일' : '', nx.home == null ? '' : nx.home ? '홈' : '원정', !opR && nx.comp ? nx.comp : ''].filter(Boolean).join(' · ');
    links.push('<button type="button" class="wh-pill" data-hhone="1">경기 전 한 장</button>');
    if (K.big) links.push('<button type="button" class="wh-lk" data-bmopen="1">빅매치 특집</button>');
    links.push('<button type="button" class="wh-lk" data-v6tab="game">상대 분석</button>');
    var side = function (nm, row, cls) { return '<div class="wh-s ' + cls + '">' + crest(d, K, nm, 'wh-cr') + '<b title="' + esc(nm) + '">' + esc(nm) + '</b><span>' + (row && row.pos && row.played !== 0 ? row.pos + '위 · ' + row.points + '점' : esc(nm === d.club ? d.division || '' : nx.comp || '')) + '</span>' + (row ? dots(K, row) : '') + '</div>'; };
    var C = [], od = K.odds(nx), per = function (r, f) { return r && r.played > 0 && OK(r[f]) ? r[f] / r.played : null; };
    var cmp = function (l, a, b, x) { C.push('<div><dt>' + l + '</dt><dd><b>' + a + '</b>' + (b == null ? '' : '<i>' + b + '</i>') + '</dd>' + (x || '') + '</div>'); };
    if (me && opR) {
      if (per(me, 'gf') != null && per(opR, 'gf') != null) { cmp('경기당 득점', n1(per(me, 'gf'), 2), n1(per(opR, 'gf'), 2)); cmp('경기당 실점', n1(per(me, 'ga'), 2), n1(per(opR, 'ga'), 2)); }
      if (OK(me.won) && OK(opR.won) && (me.played !== 0 || opR.played !== 0)) cmp('승 · 무 · 패', [me.won, me.drawn, me.lost].join(' · '), [opR.won, opR.drawn, opR.lost].join(' · '));
    }
    if (od && OK(od.xg) && OK(od.xga)) cmp('예상 득점', n1(od.xg, 1), n1(od.xga, 1));
    var mt = (nx.meetings || []).filter(function (m) { return m && m.res; }).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); })[0];
    if (mt) cmp('지난 맞대결', mt.gf + '–' + mt.ga + ' ' + RES[mt.res], mt.home == null ? null : mt.home ? '홈' : '원정');
    return '<section class="wh-top">' + side(d.club, me || (d.status && d.status.points != null ? { mine: 1, pos: d.status.position, points: d.status.points, form: d.status.form } : null), 'l') +
      '<div class="wh-c"><p class="k">' + esc(k) + '</p><h1' + (opp.length > 7 ? ' class="lg"' : '') + '>' + esc(opp) + '전.</h1><p class="d">' + pitch(d, me, T, nx) + '</p><p class="a">' + links.join('') + '</p></div>' + side(opp, opR, 'r') +
      (C.length ? '<dl class="wh-cmp">' + C.join('') + '</dl>' : '') + '</section>';
  }
  function chart(d, pts, played, left, pace, line) {
    var R = (d.chart && d.chart.rounds || []).filter(function (r) { return r && OK(r.round) && OK(r.points); }), W = 800, H = 200; if (R.length < 3 || !OK(pts)) return '';
    var N = Math.max(+(d.chart.length) || 0, (+played || 0) + (+left || 0), R[R.length - 1].round), top = Math.max(pace || 0, line || 0, +pts, 10) * 1.06;
    if (+played > R[R.length - 1].round) R = R.concat([{ round: +played, points: +pts }]);
    var x = function (v) { return (v / N * W).toFixed(1); }, y = function (v) { return (H - 4 - v / top * (H - 14)).toFixed(1); }, L = R[R.length - 1];
    var p = 'M0 ' + y(0) + R.map(function (r) { return 'L' + x(r.round) + ' ' + y(r.points); }).join('');
    return '<div class="wh-ch" role="img" aria-label="' + esc(L.round + '경기까지 승점 ' + L.points + '점' + (pace ? ', 시즌이 끝나면 약 ' + pace + '점' : '')) + '"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><defs><linearGradient id="whg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a84ff" stop-opacity=".3"/><stop offset="1" stop-color="#0a84ff" stop-opacity=".03"/></linearGradient></defs>'
      + (line && line < top ? '<path class="g" d="M0 ' + y(line) + 'H' + W + '"/>' : '') + '<path d="' + p + 'V' + H + 'H0Z" fill="url(#whg)"/><path class="l" d="' + p + '"/>' + (pace && N > L.round ? '<path class="p" d="M' + x(L.round) + ' ' + y(L.points) + 'L' + W + ' ' + y(pace) + '"/>' : '') + '</svg><i style="left:' + (100 * L.round / N).toFixed(2) + '%;top:' + (100 * y(L.points) / H).toFixed(2) + '%"></i>' + (line && line < top ? '<em style="top:' + (100 * y(line) / H).toFixed(2) + '%">목표 ' + line + '점</em>' : '') + '</div>';
  }
  var card = function (cls, t, sub, body, go) { return '<article class="wc ' + cls + '"><h2>' + (go ? '<button type="button" ' + go + '>' + t + '</button>' : t) + (sub ? '<small>' + sub + '</small>' : '') + '</h2>' + body + '</article>'; };
  function table(d, K, T) {
    if (!T.length) return '';
    var sum = (T.filter(function (r) { return r.mine; })[0] || {}).played, fm = T.some(function (r) { return r.form; });
    var cut = function (r, i) { return T[i + 1] && (r.zone || '') !== (T[i + 1].zone || '') ? ' cut' : ''; };
    return card('tb', '순위표', esc(d.division || '') + (sum ? ' · ' + sum + '경기' : ''), '<table><thead><tr><th>순위</th><th>구단</th><th class="x2">경기</th><th>승</th><th>무</th><th>패</th><th class="x1">득점</th><th class="x1">실점</th><th>득실</th>' + (fm ? '<th class="x3">최근</th>' : '') + '<th>승점</th></tr></thead><tbody>' + T.map(function (r, i) {
      var z = K.zone(r.zone);
      return '<tr class="' + (r.mine ? 'me' : '') + cut(r, i) + '"' + (z ? ' title="' + esc(z) + '"' : '') + '><td class="z-' + esc(r.zone || 'no') + '">' + r.pos + '</td><td><span>' + crest(d, K, r.team, 'wl') + '<u>' + esc(r.team) + '</u></span></td><td class="x2">' + r.played + '</td><td>' + r.won + '</td><td>' + r.drawn + '</td><td>' + r.lost + '</td><td class="x1">' + r.gf + '</td><td class="x1">' + r.ga + '</td><td>' + sign(r.gd != null ? r.gd : r.gf - r.ga) + '</td>' + (fm ? '<td class="x3">' + dots(K, r) + '</td>' : '') + '<td><b>' + r.points + '</b></td></tr>';
    }).join('') + '</tbody></table>' + zones(K, T), 'data-v6tab="predict"');
  }
  function zones(K, T) { var seen = {}, L = []; T.forEach(function (r) { var z = K.zone(r.zone); if (z && !seen[z]) { seen[z] = 1; L.push('<span><i class="z-' + esc(r.zone) + '"></i>' + esc(z) + '</span>'); } }); return L.length ? '<p class="wh-zn">' + L.join('') + '</p>' : ''; }
  function lastCard(d, K) {
    var g = (d.recent || []).filter(function (x) { return x && x.date && x.opp && x.gf != null; }).slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); })[0]; if (!g) return '';
    var r = K.lastRec(g), op = Y.cleanName(g.opp), mh = g.home !== false, sc = r && typeof r.scorers === 'string' ? r.scorers.split(/\s*[,·]\s+(?=[^\d\s])/).slice(0, 3).join(', ') : '', pm = r && r.potm ? Y.cleanName(r.potm) : '';
    var tx = (sc ? '<p>' + esc(sc) + '</p>' : '') + (pm ? '<p>MOM ' + esc(pm) + (+r.potmRating > 0 ? ' ' + n1(r.potmRating, 1) : '') + '</p>' : '');
    if (!tx) tx = '<p>' + (mh ? '홈에서 ' : '원정에서 ') + esc(op) + (g.res === 'W' ? ' 상대로 이겼어요.' : g.res === 'L' ? ' 상대로 졌어요.' : ' 상대로 비겼어요.') + '</p>';
    return card('blk', '지난 경기', md(g.date), '<div class="wh-sc">' + crest(d, K, mh ? d.club : op, 'wm') + '<b>' + (mh ? g.gf + '–' + g.ga : g.ga + '–' + g.gf) + '</b>' + crest(d, K, mh ? op : d.club, 'wm') + '</div><div class="tx">' + tx + '</div>' + (r && r.id ? '<button type="button" class="wh-lk" data-mcsel="' + esc(r.id) + '">경기 리포트</button>' : '<button type="button" class="wh-lk" data-v6tab="matches">일정과 리포트</button>'));
  }
  function todo(K) {
    var L = K.rows, tip = K.tip(), max = tip ? 3 : 4;
    var h = L.slice(0, max).map(function (r) { var p = String(r.t).split(' · '); return '<li><button type="button" data-bfall="1"><span><b>' + esc(p[0]) + '</b>' + (p[1] ? '<small>' + esc(p.slice(1).join(' · ')) + '</small>' : '') + '</span><em class="' + r.lv + '">' + (r.lv === 'bad' ? '급해요' : '확인') + '</em></button></li>'; }).join('');
    return card('wtd', '오늘 볼 것', L.length ? L.length + '건' : '', (h ? '<ul>' + h + '</ul>' : '<p class="wh-em">급한 일이 없어요. 바로 진행해도 돼요.</p>') + (tip ? '<p class="wh-tip"><b>비서</b> ' + esc(tip) + '</p>' : '') + (L.length > max ? '<button type="button" class="wh-lk" data-bfall="1">모두 보기</button>' : ''));
  }
  function nextCard(d, K, L) {
    var h = L.slice(1, 5).map(function (g) { return '<li>' + crest(d, K, Y.cleanName(g.opp), 'wl') + '<b>' + esc(Y.cleanName(g.opp)) + '</b><span>' + esc(md(g.date)) + (g.home == null ? '' : g.home ? ' 홈' : ' 원정') + '</span></li>'; }).join('');
    var past = !h && (d.recent || []).filter(function (g) { return g && g.opp; }).slice(0, 4).map(function (g) { return '<li>' + crest(d, K, Y.cleanName(g.opp), 'wl') + '<b>' + esc(Y.cleanName(g.opp)) + '</b><span>' + esc(md(g.date)) + (g.gf == null ? '' : ' ' + g.gf + '-' + g.ga) + '</span></li>'; }).join('');
    if (past) return card('nx', '마지막 경기들', '', '<ul>' + past + '</ul>', 'data-v6tab="matches"');
    return card('nx', '그다음', '', h ? '<ul>' + h + '</ul>' : '<p class="wh-em">아직 정해진 경기가 없어요.</p>', 'data-v6tab="matches"');
  }
  var pid = function () { return ''; };
  /* wh-one-v1 (jacob 12-27 '전부 이대로 만들기'): 1위 세 명과 구단 사정은 맨 아래 한 줄로 */
  function foot(d, noBoard) {
    var P = (d.squad || []).filter(function (p) { return p && p.name; }), min = Math.min(5, Math.max(1, Math.round(((d.status || {}).played || 0) * .15))), B = d.board || {}, F = d.supporters || {}, m = d.market || {}, over = m.wageLeftRaw < 0;
    var h = [['goals', '득점 1위', String], ['assists', '도움 1위', String], ['rating', '평점 1위', function (v) { return n1(v, 2); }]].map(function (k) {
      var t = P.filter(function (p) { return +p[k[0]] > 0 && (k[0] !== 'rating' || (+p.apps || 0) >= min); }).sort(function (a, b) { return b[k[0]] - a[k[0]] || (a.minutes || 0) - (b.minutes || 0); })[0];
      return t ? '<button type="button" class="x" data-pid="' + esc(t.name) + '"' + pid(t.id) + '>' + Y.faceHtml(t.id, t.name, 'face wfc', 'me') + '<span><small>' + k[1] + '</small><b>' + esc(Y.cleanName(t.name)) + '</b></span><strong>' + k[2](t[k[0]]) + '</strong></button>' : '';
    }).join('');
    var kv = function (l, v, go, bad) { return v == null || v === '' ? '' : '<button type="button" class="x" data-v6tab="' + go + '" title="' + esc(l + ': ' + v) + '"><span><small>' + l + '</small><b' + (bad ? ' class="bad"' : '') + '>' + esc(v) + '</b></span></button>'; }, g = function (v) { return v ? Y.boardGist ? Y.boardGist(v) || v : v : ''; }, bad = function (v) { return /불만|나쁨|위태|불안/.test(g(v)); };
    if (!noBoard) h += kv('이사회', g(B.overall), 'fans', bad(B.overall)) + kv('서포터', g(F.overall), 'fans', bad(F.overall));
    h += kv('이적 예산', m.transferBudget, 'market') + (m.wageLeft ? kv(over ? '주급 초과' : '주급 여유', String(m.wageLeft).replace(/^-/, ''), 'market', over) : kv('주급', m.wages, 'market'));
    return h ? '<section class="wh-ft">' + h + '</section>' : '';
  }
  function boardCard(d) {
    var B = d.board || {}, F = d.supporters || {}, L = [['이사회', B.overall], ['경기 내용', B.matches], ['선수단', B.squad], ['이적', B.transfers], ['서포터', F.overall]].filter(function (x) { return x[1]; }); if (!L.length) return '';
    return card('bd', '이사회와 팬', d.leagueObjective ? esc(d.leagueObjective) : '', '<dl class="wh-kv">' + L.map(function (x) { var g = Y.boardGist ? Y.boardGist(x[1]) || x[1] : x[1]; return '<div title="' + esc(x[1]) + '"><dt>' + x[0] + '</dt><dd class="' + (/불만|나쁨|위태|불안/.test(g) ? 'bad' : '') + '">' + esc(g) + '</dd></div>'; }).join('') + '</dl>', 'data-v6tab="fans"');
  }
  function home(d, K) {
    pid = K.pid;
    var T = d._tableOld ? [] : (d.table || []).filter(function (r) { return r && r.team && OK(r.points); }).slice().sort(function (a, b) { return a.pos - b.pos; }), me = T.filter(function (r) { return r.mine; })[0] || null, s = d.status || {}, L = K.nextOf();
    var seaEnd = !!(d.seasonComplete || d.phase === 'review' || (s.remaining != null && s.remaining !== '' && +s.remaining === 0 && +(me && me.played != null ? me.played : s.played) > 0));   /* pace-end-v1 (PC 12-23: 46경기를 다 치른 뒤에도 '이 속도면 약 58점'): a finished season has no pace */
    var pts = me ? me.points : s.points, played = me && me.played != null ? me.played : s.played, left = s.remaining, pace = !seaEnd && OK(pts) && +played ? K.pace(d, pts, +played, +left) : null, sim = K.sim(), tg = null;
    try { tg = sim ? (K.targets(sim) || []).filter(function (t) { return t.state === 'live' && t.target; })[0] || null : null; } catch (e) { }
    var pc = OK(pts) && +played > 0 ? card('pt', '승점', '경기당 ' + n1(pts / played, 2), '<p class="wh-bn">' + pts + '<small>점</small></p><p class="wh-sb">' + (pace ? '이 속도면 약 ' + pace + '점' + (tg ? '. ' + tg.label + ' 예상선은 ' + tg.target + '점이에요.' : '이에요.') : seaEnd ? '시즌 최종 승점이에요.' : '') + '</p>' + chart(d, pts, played, left, pace, tg && tg.target), 'data-v6tab="trend"') : '';
    var up = pc ? '' : boardCard(d);   // prs-day-v1: no league game yet = no points, so 이사회 stands there
    return '<div class="wh' + (K.more ? ' more' : '') + '">' + hero(d, K, T, me, L ? L[0] : null) + '<section class="wh-bt' + (T.length ? '' : ' notb') + '"><div class="wh-l"><div>' + (pc || up) + todo(K) + '</div><div>' + lastCard(d, K) + nextCard(d, K, L || []) + '</div></div>' + table(d, K, T) + '</section>' + foot(d, up)
      + '<p class="wh-mr"><button type="button" class="wh-lk" data-ownmore="' + (K.more ? 0 : 1) + '">' + (K.more ? '홈 카드 접기' : '홈 카드 더 보기') + '</button></p></div>';
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-ownmore]'); if (!b) return; try { localStorage.setItem('yagobi.own.more', b.getAttribute('data-ownmore')); } catch (er) { } if (S.data && Y.redrawNow) Y.redrawNow(); });
  Y.mods[ID] = { paint: paint, close: close, home: home };
})();
