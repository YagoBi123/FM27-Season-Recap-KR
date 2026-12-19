/* GPT-93 W-1 · Match mini-window markup and controls. Bound once on demand by app.js. */
(function () {
  'use strict';
  window.YG.mods.miniwin = function (hooks) {
  const {
    $, MR_ROLE, addDays, cardsAll, cleanName, coachOn, contractClass, diagNote, esc, exAtClub, hostMessage,
    lastName, logoSrc, matchOdds, mcBitPos, mcFlow, mcId, mcListKey, mcOnPitch, mcReview, mcSt, md, miniAuto,
    miniGhostSet, miniOpacity, miniSize, mnMineHome, morphView, mrRoleOf, mrScore, mrTable, myTeamName, num,
    packPopup, pct, posName, resKo, sbxAttrs, sbxBug, sbxKind, spoilSc, state, strengths, toast, toggleMini,
    topDate, yTracks, ymd, ysMode, resetMiniOff, careerKey, toastOn
    , sqExpiry
  } = hooks;

  // The mini route loads app.css without the desktop typography layer.
  if (!document.getElementById('miniReading')) {
    var sheet = document.createElement('style');
    sheet.id = 'miniReading';
    sheet.textContent = '#view-mini .mini-sec :is(h4,h4>span,.mrow,.mrow small){font-size:13px}' +
      '#view-mini .mini-sec .mrow{gap:6px}#view-mini .mrow.t small{flex:none;font-variant-numeric:tabular-nums}' +
      '#view-mini .mrow:not(.t) small{max-width:40%;white-space:normal;overflow-wrap:anywhere}';
    document.head.appendChild(sheet);
  }

  // Mini mode (v5.0): what it shows follows the moment — before a match, during it, right after it, or any other day.
  function miniPhase(d) {
    var lm = d.liveMatch;
    if (lm && lm.match && lm.match.live) return 'live';
    if (lm && ((lm.scores || []).some(function (x) { return x.mine && x.live && !x.done; }) || ((lm.table || []).length && !(lm.scores || []).some(function (x) { return x.mine && x.done; })))) return 'live';
    var last = (d.recent || [])[0], next = (d.next || [])[0], today = d.gameDate;
    if (last && today && last.date && addDays(last.date, 1) >= today) return 'post';
    if (next && today && next.date && addDays(today, 3) >= next.date) return 'pre';
    return 'normal';
  }
  // ══ v5.13: mini mode during and right after our match (built on the match centre's data).
  function miniTab() { return state.miniTab || 'sum'; }
  function miniToastOn() { try { return localStorage.getItem('yagobi.mini.toast') !== 'off'; } catch (e) { return true; } }

  // Our live league place if the match ended now: [place, html of the change against the table before kick-off].
  function mnLivePos(d) {
    var lm = d.liveMatch || {}, me = (lm.table || []).filter(function (r) { return r.mine; })[0], s = d.status || {}; if (!me) return null;
    var df = s.position && me.pos !== s.position ? s.position - me.pos : 0;
    return { pos: me.pos, points: me.points, html: '지금 끝나면 <b class="' + (df > 0 ? 'up' : df < 0 ? 'down' : '') + '">' + me.pos + '위' + (df > 0 ? ' ▲' + df : df < 0 ? ' ▼' + (-df) : '') + '</b>' };
  }
  // Our men in formation order with what the mini card needs.
  function mnMen(d, m) {
    var mh = mnMineHome(d, m), conceded = +(mh ? m['as'] : m.hs) || 0, scored = +(mh ? m.hs : m['as']) || 0, sq = {}; (d.squad || []).forEach(function (p) { sq[cleanName(p.name)] = p; });
    return ((mh ? m.hMen : m.aMen) || []).slice(0, 11).map(function (p, i) {
      var q = sq[cleanName(p.name)] || null, ps = mcBitPos(p) || (q ? posName(q.pos) || '' : ''), o = mcListKey(p, ps), role = MR_ROLE[mcBitPos(p)] || (q ? mrRoleOf(q.pos) : null), sc = null;
      try { sc = role ? mrScore(p, role, conceded, scored) : null; } catch (e) { }
      return { p: p, i: i, ps: ps, o: o != null ? o : (i === 0 ? 0 : 30.5), ys: sc ? sc.s : null };
    }).sort(function (a, b) { return a.o - b.o || a.i - b.i; });
  }
  function mnRow(x) {
    var p = x.p, r = p.rating, cls = r == null ? 'na' : r >= 7.5 ? 'hi' : r >= 7 ? 'mid' : r >= 6.5 ? 'lo' : 'bad';   /* cons-rt-v1: 평점 색 경계 7.5 · 7.0 · 6.5 (모든 화면 같게) */
    return '<div class="mnl-r"><span class="p">' + esc(x.ps || (p.no != null ? p.no : '')) + '</span><b>' + esc(p.name) + (p.red ? ' 🟥' : p.yellow ? ' 🟨' : '') + '</b><span class="cd ' + (p.cond == null ? '' : p.cond <= 65 ? 'bad' : p.cond <= 72 ? 'low' : p.cond <= 80 ? 'mid' : '') + '">' + (p.cond != null ? p.cond + '%' : '') + '</span><span class="rt ' + cls + '">' + (r != null ? num(r, 1) : '–') + '</span><span class="ys rtg">' + (x.ys != null && r != null && Math.abs(x.ys - r) >= 1 && !ysMode() ? '<i title="기록으로 본 야고비 점수 ' + num(x.ys, 1) + '">' + (x.ys > r ? '▲' : '▼') + '</i>' : '') + '</span></div>';   // rt-one-v1: FM 평점 only, ▲▼ when 1+ apart
  }

  function mnChips(d, m) {
    var mine = mcOnPitch((mnMineHome(d, m) ? m.hMen : m.aMen) || []);
    var worn = mine.filter(function (p) { return p.cond != null && p.cond <= 72 && !p.red; }).sort(function (a, b) { return a.cond - b.cond; }).slice(0, 3);
    var yel = mine.filter(function (p) { return p.yellow && !p.red; }).slice(0, 2), low = mine.filter(function (p) { return p.rating != null && p.rating < 6.4; }).sort(function (a, b) { return a.rating - b.rating; }).slice(0, 1);
    return worn.map(function (p) { return '<span class="' + (p.cond <= 65 ? 'c bad' : 'c') + '">🔋 ' + esc(lastName(p.name)) + ' ' + p.cond + '%</span>'; }).concat(yel.map(function (p) { return '<span class="y">🟨 ' + esc(lastName(p.name)) + '</span>'; })).concat(low.map(function (p) { return '<span class="t">🔻 ' + esc(lastName(p.name)) + ' ' + num(p.rating, 1) + '</span>'; }));
  }
  function mnBar(m, mh, key, label, dec, pct) {
    var a = mcSt(m, mh, key), b = mcSt(m, !mh, key); if (a == null && b == null) return '';
    a = a || 0; b = b || 0; var t = a + b || 1, f = function (v) { return dec ? num(v, dec) : String(Math.round(v)) + (pct ? '%' : ''); };
    return '<div class="mnl-st"><b>' + f(a) + '</b><div class="m l"><i style="width:' + (a / t * 100).toFixed(0) + '%"></i></div><em>' + label + '</em><div class="m r"><i style="width:' + (b / t * 100).toFixed(0) + '%"></i></div><b>' + f(b) + '</b></div>';
  }
  function mnScore(d, m, kicker, sub) {
    var K = sbxKind(m.comp);
    return '<div' + sbxAttrs(m, K).replace('class="', 'class="mnl-sb mnl-bug ') + '>' + sbxBug(m, K, kicker) + '<small class="mnl-sub">' + sub + '</small></div>';
  }

  // The mini card while our match is on: score and minute, where we would finish, then one of three tabs.
  function miniLiveHero(d, m, tblHtml, othersHtml) {
    var mh = mnMineHome(d, m), S = state.mcS || {}, L = S.live && S.live.id === mcId(m) ? S.live : null, ux = mcSt(m, mh, 'ExpectedGoals'), tx = mcSt(m, !mh, 'ExpectedGoals'), pos = mnLivePos(d), tab = miniTab(), men = mnMen(d, m);
    var html = mnScore(d, m, '<i class="mtc-lv"><u></u>LIVE' + (m.time ? ' ' + esc(m.time) : '') + '</i>', esc(m.comp || '') + (ux != null && tx != null ? (m.comp ? ' · ' : '') + 'xG ' + num(mh ? ux : tx, 2) + ' : ' + num(mh ? tx : ux, 2) : ''));
    if (pos) html += '<div class="mnl-pos"><span>' + pos.html + '</span><span>승점 ' + pos.points + '</span></div>';
    html += '<div class="mnl-tabs">' + [['sum', '요약'], ['men', '평점 ' + men.length + '명'], ['tbl', '순위 · 다른 경기']].map(function (t) { return '<button type="button" data-mntab="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
    if (tab === 'men') return html + '<div class="mini-sec"><h4><span>⭐ 지금 평점</span><span>체력 · FM · 야고비</span></h4>' + (men.length ? men.map(mnRow).join('') : '<div class="mrow">선수 기록이 아직 없어요.</div>') + '</div>';
    if (tab === 'tbl') return html + (tblHtml || '') + (othersHtml || '') + (!tblHtml && !othersHtml ? '<div class="mini-sec"><div class="mrow">리그 경기가 아니라 실시간 순위가 없어요.</div></div>' : '');
    var bars = mnBar(m, mh, 'TotalPossession', '점유율', 0, true) + mnBar(m, mh, 'TotalShots', '슈팅', 0) + mnBar(m, mh, 'ExpectedGoals', 'xG', 2), chips = mnChips(d, m);
    var rated = men.filter(function (x) { return x.p.rating != null; }).sort(function (a, b) { return b.p.rating - a.p.rating; }), pick = rated.slice(0, 2).concat(rated.length > 3 ? rated.slice(-1) : []);
    if (L && L.pts && L.pts.length >= 3) html += '<div class="mini-sec mnl-flow"><h4><span>📈 경기 흐름</span><span>위 우리 · 아래 상대</span></h4>' + mcFlow(m, L.pts, mh, L.ev) + '</div>';
    if (bars) html += '<div class="mini-sec"><h4><span>📊 핵심 기록</span><span>우리 · 상대</span></h4>' + bars + '</div>';
    if (chips.length) html += '<div class="mini-sec"><h4><span>🔁 교체 체크</span><span>체력 72% 이하 · 경고 · 낮은 평점</span></h4><div class="mtc-chips">' + chips.join('') + '</div></div>';
    if (pick.length) html += '<div class="mini-sec"><h4><span>⭐ 잘하는 선수 · 부진한 선수</span><span>체력 · FM · 야고비</span></h4>' + pick.map(mnRow).join('') + '</div>';
    return html;
  }
  // The mini card right after the match: result, one line of review, our best three, the card that came.
  function miniPostHero(d, r) {
    var mh = mnMineHome(d, r), us = +(mh ? r.hs : r['as']) || 0, ts = +(mh ? r['as'] : r.hs) || 0, s = d.status || {}, P = [], T = [], packs = 0;
    try { P = mcReview(d, r) || []; } catch (e) { }
    try { T = mrTable(d, r) || []; } catch (e2) { }
    try { packs = ((cardsAll(d) || {}).packs || []).length; } catch (e3) { }
    var html = mnScore(d, r, '<i class="mnl-end ' + (us > ts ? 'w' : us < ts ? 'l' : 'd') + '">🏁 ' + (us > ts ? '승리' : us < ts ? '패배' : '무승부') + '</i>', esc([r.date ? md(r.date) : '', r.comp].filter(Boolean).join(' · ')) + (s.position ? ' · ' + s.position + '위' : ''));
    if (P.length) html += '<div class="mini-sec"><h4><span>📝 한 줄 리뷰</span></h4><p class="mnl-rv">' + P[0] + '</p></div>';
    T = T.filter(function (e) { return e.m.rating != null; }).sort(function (a, b) { return b.m.rating - a.m.rating; });
    if (T.length) html += '<div class="mini-sec"><h4><span>⭐ 평점 TOP 3</span><span>FM 평점</span></h4>' + T.slice(0, 3).map(function (e) { return mnRow({ p: { name: e.m.name, rating: e.m.rating, red: e.m.red, yellow: e.m.yellow, cond: null }, ps: posName(e.q.pos) || '', ys: e.s }); }).join('') + '</div>';
    if (packs) html += '<button type="button" class="mnl-pack" id="mnPack"><i>★</i><span><b>카드 ' + packs + '장 도착</b><small>눌러서 팩 열기</small></span></button>';
    return html;
  }
  // The very small strip while our match is on: [main line, second line].
  function miniTinyLive(d, m) {
    var mh = mnMineHome(d, m), ux = mcSt(m, mh, 'ExpectedGoals'), tx = mcSt(m, !mh, 'ExpectedGoals'), pos = mnLivePos(d), chips = mnChips(d, m);
    var main = '<i class="mtc-lv"><u></u>' + esc(m.time || 'LIVE') + '</i><span class="tl-n"><b>' + esc(m.home) + '</b> <b class="t-score">' + (function () { var z = spoilSc(m); return z.hs + ' - ' + z.as; })() /* spoil-v1 */ + '</b> <b>' + esc(m.away) + '</b></span>';
    var sub = [ux != null && tx != null ? 'xG <b>' + num(mh ? ux : tx, 2) + '</b> : ' + num(mh ? tx : ux, 2) : '', pos ? pos.html : '', chips.length ? '<span class="tl-w">' + chips[0].replace(/<\/?span[^>]*>/g, '') + '</span>' : ''].filter(Boolean).join(' · ');
    return [main, sub];
  }
  // A line that shows for a few seconds when something big happens in our match (goal, a tired man, a place won or lost).
  function miniAlerts(d) {
    var m = d.liveMatch && d.liveMatch.match, P = state.mnPrev;
    if (!m || !m.live) { state.mnPrev = null; return; }
    var mh = mnMineHome(d, m), pos = mnLivePos(d), mine = (mh ? m.hMen : m.aMen) || [], low = {}; mine.forEach(function (p) { if (p.cond != null && p.cond <= 65 && !p.red) low[p.name] = p; });
    var cur = { id: mcId(m), us: +(mh ? m.hs : m['as']) || 0, ts: +(mh ? m['as'] : m.hs) || 0, pos: pos ? pos.pos : null, low: Object.keys(low) };
    var spm = spoilSc(m, 1); cur.us = mh ? spm.hs : spm.as; cur.ts = mh ? spm.as : spm.hs; /* spoil-v1 */ state.mnPrev = cur; if (!P || P.id !== cur.id || !miniToastOn()) return;
    var msg = null, cls = '', tail = pos ? ' · ' + pos.html : '';
    if (cur.us > P.us) { msg = '⚽ <b>' + esc(m.time || '') + ' 골!</b> ' + cur.us + ' - ' + cur.ts + tail; cls = 'goal'; }
    else if (cur.ts > P.ts) { msg = '😣 <b>' + esc(m.time || '') + ' 실점</b> ' + cur.us + ' - ' + cur.ts + tail; cls = 'bad'; }
    else {
      var nw = cur.low.filter(function (n) { return P.low.indexOf(n) < 0; })[0];
      if (nw) { var q = low[nw]; msg = '🔋 <b>' + esc(lastName(nw)) + ' 체력 ' + q.cond + '%</b>' + (q.rating != null ? ' · 평점 ' + num(q.rating, 1) : '') + ' · 교체를 생각해 보세요'; cls = 'bad'; }
      else if (cur.pos != null && P.pos != null && cur.pos !== P.pos) { msg = '📡 <b>다른 경기 결과</b>로 우리 순위 ' + (cur.pos < P.pos ? '▲' + (P.pos - cur.pos) : '▼' + (cur.pos - P.pos)) + ' (' + cur.pos + '위)'; cls = cur.pos < P.pos ? 'good' : 'bad'; }
    }
    if (!msg || (coachOn('live') && cls !== 'good' && msg.indexOf('📡') < 0)) return;
    var old = document.querySelector('.mnl-toast'); if (old) old.remove();
    var el = document.createElement('div'); el.className = 'mnl-toast ' + cls; el.innerHTML = msg; document.body.appendChild(el);
    document.body.classList.add('mnl-flash'); setTimeout(function () { document.body.classList.remove('mnl-flash'); }, 3000);
    setTimeout(function () { if (el.parentNode) el.remove(); }, 6500);
  }

  // One list for both layouts. This window has no alarm drawer, so pass the
  // unread records to its owner separately from the transient display queue.
  var arrivals = [];
  function passUnread(d, row) {
    try {
      var key = careerKey(d, 'mnUnread');
      var items = JSON.parse(localStorage.getItem(key) || '[]');
      if (!Array.isArray(items)) items = [];
      items.push([row.icon, row.title, row.text, row.view, row.date, row.at]);
      localStorage.setItem(key, JSON.stringify(items.slice(-50)));
    } catch (e) { window.YG.noteOut(row.icon, row.title, row.text, row.view); }
  }
  function news(d) {
    var m = d.liveMatch && d.liveMatch.match;
    var pending = state.mnArrivals || [];
    if (pending.length) {
      state.mnArrivals = [];
      pending.forEach(function (a) {
        if (a.career !== d.career || a.club !== d.club || a.season !== d.season) return;
        var key = a.paper ? a.paper.id : JSON.stringify([a.view, a.title, a.text]);
        if (arrivals.some(function (b) { return key === b.key && a.date === b.date && b.career === a.career && b.club === a.club; })) return;
        a.key = key;
        arrivals.push(a);
        passUnread(d, a);
      });
    }
    if (arrivals.length) {
      arrivals = arrivals.filter(function (a) {
        return a.career === d.career && a.club === d.club && a.season === d.season &&
          (a.paper ? a.paper.valid(d) : a.date === d.gameDate && toastOn(a.view));
      });
      // Don't flush on a missing frame when the scores still show our match.
      var live = m ? m.live && !m.done : miniPhase(d) === 'live';
      if (!live && arrivals.length) {
        var list = arrivals;
        arrivals = [];
        var a = list[0];
        if (list.length > 1) toast('🔔', '경기 중 새 소식 ' + list.length + '건',
          list.slice(0, 3).map(function (x) { return x.title; }).join(' · ') + '  |  알림함에서 확인', false, 1);
        else if (a.paper) a.paper.show();
        else toast(a.icon, a.title, a.text, a.view, 1);
      }
    }
    var count = $('mnNews');
    if (count) {
      count.hidden = !arrivals.length;
      count.textContent = arrivals.length ? '새 소식 ' + arrivals.length + '건' : '';
    }
  }
  var newsSlot = '<span id="mnNews" role="status" hidden></span>';
  function renderTiny(d, v) {
    var s = d.status || {}, next = (d.next || [])[0], last = (d.recent || [])[0], phase = state.miniPhase || miniPhase(d);
    var hasHost = !!(window.chrome && window.chrome.webview);
    var form = (s.form || '').slice(-5).split('').filter(Boolean).map(function (c) { return '<i class="td ' + c + '"></i>'; }).join('');
    var main = '', sub = '';
    if (phase === 'live' && d.liveMatch && d.liveMatch.match && d.liveMatch.match.live) {
      var tl = miniTinyLive(d, d.liveMatch.match); main = tl[0]; sub = tl[1];
    } else if (phase === 'live' && d.liveMatch) {
      var ms = (d.liveMatch.scores || []).filter(function (x) { return x.mine; })[0], lme = (d.liveMatch.table || []).filter(function (r) { return r.mine; })[0];
      main = ms ? '<b class="t-score">' + esc(ms.hs || '0') + '-' + esc(ms['as'] || '0') + '</b><span>' + esc(ms.home === d.club ? ms.away : ms.home) + '</span><em class="live">● ' + esc(ms.time || '') + '</em>' : '<b>경기 중</b>';
      sub = lme ? '지금 끝나면 <b>' + lme.pos + '위</b>' + (s.position && lme.pos !== s.position ? (lme.pos < s.position ? ' <span class="up">▲' + (s.position - lme.pos) + '</span>' : ' <span class="down">▼' + (lme.pos - s.position) + '</span>') : '') : '';
    } else if (phase === 'post' && last) {
      main = '<b class="t-res ' + last.res + '">' + resKo(last) + '</b><b class="t-score">' + last.gf + '-' + last.ga + '</b><span>' + esc(last.opp) + '</span>';
      sub = (s.position ? '<b>' + s.position + '위</b> · ' : '') + num(s.points) + '점' + (next ? ' · 다음 ' + md(next.date) + ' ' + esc(next.opp) : '');
    } else if (next) {
      var odds = matchOdds(strengths(d) || { map: {} }, myTeamName(d), next.opp, next.home);
      var dd = topDate(d) && next.date ? Math.round((Date.parse(next.date) - Date.parse(topDate(d))) / 86400000) : null;
      main = '<em class="t-d">' + (dd === 0 ? '오늘' : dd != null ? 'D-' + dd : md(next.date)) + '</em><span>' + (next.home ? '홈 ' : '원정 ') + '<b>' + esc(next.opp) + '</b></span>' + (odds ? '<em>승 ' + pct(odds.win) + '</em>' : '');
      sub = (s.position ? '<b>' + s.position + '위</b> · ' : '') + num(s.points) + '점 · ' + (s.position === 1 ? '2위와 ' : '선두와 ') + (s.gap == null ? '–' : (s.gap > 0 ? '+' : '') + s.gap);
    } else { main = '<b>' + (s.position || '–') + '위</b><span>' + num(s.points) + '점</span>'; }
    v.innerHTML = '<div class="tiny"><div class="t-top">' + (d.hasCrest ? '<img src="/img/crest" alt="" onerror="this.remove()">' : '') + '<b class="t-club">' + esc(d.club || '') + '</b>' + newsSlot + '<span class="t-form">' + form + '</span>'
      + '<button type="button" id="miniSize" title="조금 크게 (정보 더 보기)">▢</button>' + (hasHost ? '<button type="button" id="miniOp" title="투명도">◐</button>' : '') + '<button type="button" id="miniBack" title="큰 화면">⤢</button></div>'
      + '<div class="t-main">' + main + '</div>' + (sub ? '<div class="t-sub">' + sub + '</div>' : '') + '</div>';
    try { miniAlerts(d); } catch (e) { }
  }
  function renderMini(d) {
    var v = $('view-mini'); if (!v) return;
    document.body.classList.toggle('tinymode', miniSize() === 'tiny');
    if (miniSize() === 'tiny') { renderTiny(d, v); miniWire(d); return; }
    var s = d.status || {}, next = (d.next || [])[0], last = (d.recent || [])[0];
    var phase = state.miniPhase || miniPhase(d);
    var tags = { live: ['🔴', '경기 중'], pre: ['⏳', '경기 전'], post: ['🏁', '경기 직후'], normal: ['📊', '현황'] };
    var hasHost = !!(window.chrome && window.chrome.webview);
    var dday = function (date) { if (!topDate(d) || !date) return ''; var n = Math.round((Date.parse(date) - Date.parse(topDate(d))) / 86400000); return n <= 0 ? '오늘' : 'D-' + n; };
    var formDots = (s.form || '').slice(-5).split('').filter(Boolean).map(function (c) { return '<i class="td ' + c + '"></i>'; }).join('');
    // One line of where we stand (instead of three big boxes).
    var head = '<div class="mini-head2">' + (d.hasCrest ? '<img src="/img/crest" alt="" onerror="this.remove()">' : '') + '<div class="mh-t"><b>' + esc(d.club || '') + '</b><span>' + esc(ymd(d.gameDate)) + '</span>' + newsSlot + '</div>'
      + '<span class="mini-tag ' + phase + '" id="miniPhase" title="상황에 맞게 자동으로 바뀌어요 (눌러서 다른 화면)">' + tags[phase][0] + ' ' + tags[phase][1] + '</span>'
      + '<div class="mh-btn"><button type="button" id="miniBell" class="' + (miniToastOn() ? '' : 'off') + '" title="경기 중 알림 한 줄 (골 · 체력 · 순위 변화) ' + (miniToastOn() ? '켜짐' : '꺼짐') + '">' + (miniToastOn() ? '🔔' : '🔕') + '</button><button type="button" id="miniSize" title="제일 작게">▁</button>' + (hasHost ? '<button type="button" id="miniAuto" class="' + (miniAuto() === 'live3d' ? 'on' : '') + '" title="' + (miniAuto() === 'live3d' ? '자동 숨김: 3D 경기 장면에서만 보여요 (눌러서 항상 켜기)' : '항상 켜기 (눌러서 3D 경기 장면에서만 보이기)') + '">' + (miniAuto() === 'live3d' ? '🎬' : '👁') + '</button>' : '') + (hasHost ? '<button type="button" id="miniOp" title="투명도 ' + miniOpacity() + '%">◐</button>' : '') + '<button type="button" id="miniBack" title="큰 화면">⤢</button></div></div>'
      + '<div class="mini-line"><b>' + (s.position || '–') + '위</b><span>' + num(s.points) + '점</span><span>' + (s.position === 1 ? '2위와 ' : '선두와 ') + (s.gap == null ? '–' : (s.gap > 0 ? '+' : '') + s.gap) + '</span><span class="t-form">' + formDots + '</span></div>';
    var hero = '';
    if (phase === 'live' && d.liveMatch) {
      var lm = d.liveMatch, ms = (lm.scores || []).filter(function (x) { return x.mine; })[0], lme = (lm.table || []).filter(function (r) { return r.mine; })[0];
      hero = (ms ? '<div class="mini-score"><span class="h">' + esc(ms.home) + '</span><b>' + esc(ms.hs || '0') + ' - ' + esc(ms['as'] || '0') + '</b><span class="a">' + esc(ms.away) + '</span><em>● ' + esc(ms.time || '') + (lme ? ' · 지금 끝나면 ' + lme.pos + '위' + (s.position && lme.pos !== s.position ? (lme.pos < s.position ? ' ▲' + (s.position - lme.pos) : ' ▼' + (lme.pos - s.position)) : '') : '') + '</em></div>' : '')
        + ((lm.scores || []).filter(function (x) { return !x.mine; }).length ? '<div class="mini-sec"><h4>다른 경기</h4><div class="mini-scores">' + lm.scores.filter(function (x) { return !x.mine; }).slice(0, 5).map(function (x) {
          return '<div class="' + (x.live ? 'live' : '') + '"><span>' + esc(x.home) + '</span><b>' + (x.hs != null && x.hs !== '' ? esc(x.hs) + '-' + esc(x['as']) : 'vs') + '</b><span>' + esc(x.away) + '</span><em>' + esc(x.time || '') + '</em></div>'; }).join('') + '</div></div>' : '');
    } else if (phase === 'post' && last) {
      var yl = yTracks(d).filter(function (x) { return x.t.last && last.date && x.t.last.D >= last.date && !x.t.left; });
      hero = '<div class="mini-result res-' + last.res + '"><span class="lbl">' + ({ W: '승리', D: '무승부', L: '패배' }[last.res] || '') + ' · ' + md(last.date) + (last.comp ? ' · ' + esc(last.comp) : '') + '</span><div><b>' + esc(d.club || '') + '</b><strong>' + last.gf + ' - ' + last.ga + '</strong><b>' + esc(last.opp) + '</b></div></div>'
        + (yl.length ? '<div class="mini-youth"><span class="lbl">🌱 유망주 리포트</span>' + yl.slice(0, 3).map(function (x) { var l = x.t.last; return '<div><b>' + esc(x.t.name) + '</b><em>' + l.Minutes + '분' + (l.Rating ? ' · ' + num(l.Rating, 1) : '') + (l.Goals ? ' · ⚽' + l.Goals : '') + (l.Assists ? ' · 👟' + l.Assists : '') + '</em></div>'; }).join('') + '</div>' : '');
    } else if (next) {
      var odds = matchOdds(strengths(d) || { map: {} }, myTeamName(d), next.opp, next.home), oppRow = (d.table || []).filter(function (r) { return r.team === next.opp; })[0];
      var meet = (next.meetings || []).map(function (m) { return (m.home ? '홈 ' : '원정 ') + m.gf + '-' + m.ga; }).join(', ');
      var ex = exAtClub(d, next.opp);
      hero = '<div class="mini-hero"><span class="lbl"><b class="dd">' + dday(next.date) + '</b> ' + md(next.date) + ' · ' + (next.home ? '홈' : '원정') + (next.comp ? ' · ' + esc(next.comp) : '') + (next.stage ? ' ' + esc(next.stage) : '') + '</span>'
        + '<div class="mh-opp">' + (next.logo != null ? '<img src="' + logoSrc(next.logo) + '" alt="" onerror="this.remove()">' : '') + '<b>' + esc(next.opp) + '</b>' + (oppRow ? '<small>' + oppRow.pos + '위 · ' + oppRow.points + '점</small>' : '') + '</div>'
        + (odds ? '<div class="obar"><i class="o-h" style="width:' + (odds.win * 100).toFixed(1) + '%"></i><i class="o-d" style="width:' + (odds.draw * 100).toFixed(1) + '%"></i><i class="o-a" style="width:' + (odds.loss * 100).toFixed(1) + '%"></i></div><div class="olab"><span><b>' + pct(odds.win) + '</b> 승</span><span><b>' + pct(odds.draw) + '</b> 무</span><span><b>' + pct(odds.loss) + '</b> 패</span></div>'
          : '<div class="mini-sub">리그 밖 상대라 승률 예측은 없어요</div>')
        + (oppRow && oppRow.form ? '<div class="mini-sub">상대 최근: ' + oppRow.form.slice(-5).replace(/W/g, '승').replace(/D/g, '무').replace(/L/g, '패').split('').join(' ') + '</div>' : '')
        + (meet ? '<div class="mini-sub">이번 시즌 맞대결: ' + esc(meet) + '</div>' : '')
        + (ex.length ? '<div class="mini-sub ex">🔁 친정 매치 — ' + ex.map(function (t) { return esc(t.name); }).join(', ') + '</div>' : '') + '</div>';
    }
    // The next games after the one above.
    var upcoming = (d.next || []).slice(phase === 'pre' || phase === 'normal' ? 1 : 0, (phase === 'pre' || phase === 'normal' ? 1 : 0) + 3);
    var sched = upcoming.length ? '<div class="mini-sec"><h4>다음 일정</h4>' + upcoming.map(function (g) { return '<div class="mrow"><em>' + dday(g.date) + '</em><span>' + md(g.date) + '</span><b>' + (g.home ? '' : '@ ') + esc(g.opp) + '</b><small>' + esc(g.comp || '') + '</small></div>'; }).join('') + '</div>' : '';
    // Recent results with the score.
    var recent = (d.recent || []).slice(0, phase === 'post' ? 4 : 3);
    if (phase === 'post') recent = recent.slice(1);
    var res = recent.length ? '<div class="mini-sec"><h4>최근 결과</h4>' + recent.map(function (g) { return '<div class="mrow"><i class="rb ' + g.res + '">' + resKo(g) + '</i><span>' + md(g.date) + '</span><b>' + (g.home ? '' : '@ ') + esc(g.opp) + '</b><small>' + g.gf + '-' + g.ga + '</small></div>'; }).join('') + '</div>' : '';
    // The table around us (live table during a match).
    var rows = phase === 'live' && d.liveMatch && (d.liveMatch.table || []).length ? d.liveMatch.table : (d.table || []);
    var mi = -1; rows.forEach(function (r, k) { if (r.mine) mi = k; });
    var tbl = mi >= 0 ? '<div class="mini-sec"><h4>' + (phase === 'live' ? '실시간 순위' : '순위') + '</h4>' + rows.slice(Math.max(0, Math.min(mi - 2, rows.length - 5)), Math.max(0, Math.min(mi - 2, rows.length - 5)) + 5).map(function (r) {
      var me = rows[mi], diff = r.mine ? '' : (r.points - me.points > 0 ? '+' : '') + (r.points - me.points);
      return '<div class="mrow t' + (r.mine ? ' me' : '') + '"><em>' + r.pos + '</em>' + (r.arrow ? '<i class="arr ' + r.arrow + '">' + (r.arrow === 'up' ? '▲' : '▼') + '</i>' : '') + '<b>' + esc(r.team) + '</b><small>' + r.points + '점' + (diff ? ' (' + diff + ')' : '') + '</small></div>';
    }).join('') + '</div>' : '';
    // Things to look at: promises running out, unhappy players, injuries, contracts.
    var todo = [];
    (d.promises || []).filter(function (p) { return p.ongoing && p.daysLeft != null && p.daysLeft <= 14; }).slice(0, 2).forEach(function (p) { todo.push('🤝 약속 ' + p.daysLeft + '일 남음 · ' + (p.target || p.title || '')); });
    if (d.issuePlayers) todo.push('😠 불만 있는 선수 ' + d.issuePlayers + '명');
    if ((d.injuries || []).length) todo.push('🩹 부상 ' + d.injuries.length + '명 · ' + d.injuries.slice(0, 2).map(function (i) { return (i.player || '').split(' ').slice(-1)[0]; }).join(', '));
    var exp = (d.squad || []).filter(function (p) { return sqExpiry(p, d.gameDate) === 'exp soon'; });
    if (exp.length) todo.push('📝 계약 6개월 이내 ' + exp.length + '명');
    var todoHtml = todo.length ? '<div class="mini-sec todo"><h4>체크할 것</h4>' + todo.map(function (t) { return '<div class="mrow">' + esc(t) + '</div>'; }).join('') + '</div>' : '';
    var lmm = d.liveMatch && d.liveMatch.match, mnDone = false;
    if (phase === 'live' && lmm && lmm.live) {
      var oth = (d.liveMatch.scores || []).filter(function (x) { return !x.mine; });
      var othHtml = oth.length ? '<div class="mini-sec"><h4>다른 경기</h4><div class="mini-scores">' + oth.slice(0, 6).map(function (x) { return '<div class="' + (x.live ? 'live' : '') + '"><span>' + esc(x.home) + '</span><b>' + (x.hs != null && x.hs !== '' ? esc(x.hs) + '-' + esc(x['as']) : 'vs') + '</b><span>' + esc(x.away) + '</span><em>' + esc(x.time || '') + '</em></div>'; }).join('') + '</div></div>' : '';
      try { morphView(v, head.split('<div class="mini-line">')[0] + miniLiveHero(d, lmm, tbl, othHtml)); mnDone = true; } catch (e) { diagNote('mini live ' + e); }
    } else if (phase === 'post' && last) {
      var mrec = ((state.mcS || {}).list || []).filter(function (r) { return r.date && last.date && String(r.date).slice(0, 10) === String(last.date).slice(0, 10); })[0];
      if (mrec) { try { morphView(v, head + miniPostHero(d, mrec) + sched + tbl + todoHtml); mnDone = true; } catch (e) { diagNote('mini post ' + e); } }
    }
    if (!mnDone) morphView(v, head + hero + (phase === 'live' ? tbl + todoHtml : sched + tbl + res + todoHtml));
    try { miniAlerts(d); } catch (e) { }
    miniWire(d);
  }
  function miniWire(d) {
    news(d);
    $('miniBack').onclick = function () { toggleMini(false); };
    [].forEach.call(document.querySelectorAll('#view-mini [data-mntab]'), function (b) { b.onclick = function () { state.miniTab = b.getAttribute('data-mntab'); renderMini(state.data); }; });
    if ($('miniBell')) $('miniBell').onclick = function () { try { localStorage.setItem('yagobi.mini.toast', miniToastOn() ? 'off' : 'on'); } catch (e) { } renderMini(state.data); };
    if ($('mnPack')) $('mnPack').onclick = function () { try { packPopup(state.data, true); } catch (e) { } renderMini(state.data); };
    var sz = $('miniSize');
    if (sz) sz.onclick = function () {
      var next = miniSize() === 'tiny' ? 'card' : 'tiny';
      try { localStorage.setItem('yagobi.miniSize', next); } catch (e) { }
      hostMessage(next === 'tiny' ? 'mini:tiny' : 'mini:on'); renderMini(state.data);
    };
    // The tag cycles auto → before → during → after → usual (a pick is kept until the next "auto").
    if ($('miniPhase')) $('miniPhase').onclick = function () {
      var order = [null, 'pre', 'live', 'post', 'normal'], i = order.indexOf(state.miniPhase || null);
      state.miniPhase = order[(i + 1) % order.length];
      if (state.miniPhase === 'live' && !d.liveMatch) state.miniPhase = 'post';
      renderMini(state.data);
    };
    if ($('miniAuto')) $('miniAuto').onclick = function () {
      var nx = miniAuto() === 'live3d' ? 'always' : 'live3d';
      try { localStorage.setItem('yagobi.mini.auto', nx); } catch (e) { }
      resetMiniOff(); if (nx === 'always') miniGhostSet(false);
      toast(nx === 'live3d' ? '🎬' : '👁', nx === 'live3d' ? '자동 숨김' : '항상 켜기', nx === 'live3d' ? '경기 중에는 3D 경기 장면에서만 미니모드가 보여요.' : '미니모드를 계속 보여 줘요.', false);
      renderMini(state.data);
    };
    var op = $('miniOp');
    if (op) op.onclick = function () {
      var steps = [100, 85, 70, 55], cur = miniOpacity(), nxt = steps[(steps.indexOf(cur) + 1) % steps.length] || 100;
      try { localStorage.setItem('yagobi.miniOpacity', String(nxt)); } catch (e) { }
      hostMessage('opacity:' + nxt); renderMini(state.data);
    };
  }

  return { renderMini, news };
  };
})();
