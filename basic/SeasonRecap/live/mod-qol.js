/* Yagobi — 편의성 묶음 (mod-qol.js), next major. Loaded with the other small helpers once a save is read (not in the
   mini window or the panel over FM).
   🔔 알림함   : every notice (toast) and 비서 line that flashed by, kept per save (last 50). The 3줄 브리핑 of the last
                 match sits on top, so one place answers "뭐가 바뀌었지?". Visiting a screen marks its notices read.
                 During a live match notices are only collected, nothing is drawn.
   ◀ ▶ 이동   : back / forward between Yagobi screens (tab too): buttons by the club name, Alt+← / Alt+→, mouse side
                 buttons, a long press (or right click) on ◀ lists the last screens.
   📌 내 카드  : up to 4 small number cards pinned on top of 대시보드 (picked from 12 kinds), per save.
   🌙 오늘 한 판: when FM closes, one summary of this sitting (dates, matches, rank, coins, highlights, 할 일). The next
                 launch shows "지난번 여기까지" once under the briefing.
   It also loads, only when needed: mod-sched.js (🧾 경기 전 점검표 · 🗓 시즌 달력) and mod-gloss.js (📖 숫자 설명 풍선).
   Reads only what Yagobi already reads; nothing is sent to FM. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.qol) return;
  var esc = Y.esc, Q = { d: null, inited: false };
  function lget(k, f) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? f : v; } catch (e) { return f; } }
  function lset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function ck(d, w) { return Y.careerKey ? Y.careerKey(d, w) : 'yagobi.' + w + '.' + (d.career || d.club || ''); }
  function live() { try { return Y.matchOn ? Y.matchOn() : false; } catch (e) { return false; } }
  function strip(h) { return String(h == null ? '' : h).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); }
  function md(s) { s = String(s || ''); var m = s.match(/\d{4}-(\d\d)-(\d\d)/); return m ? (+m[1]) + '.' + m[2] : ''; }
  function num(n) { return (+n || 0).toLocaleString('ko-KR'); }
  function viewOk(v) { return !!(v && document.getElementById('view-' + v)); }
  function menuName(v) {
    var b = document.querySelector('#subs .sub[data-view="' + v + '"]'); if (b) { var sp = b.querySelector('span'), ic = b.querySelector('i'); if (sp && sp.textContent.trim()) return ((ic ? ic.textContent.trim() + ' ' : '') + sp.textContent.trim()); var t = strip(b.textContent).replace(/[\s★☆⭐]*([A-Z0-9][\s★☆⭐]*)?$/, '').trim(); if (t) return t; }
    var N = { now: '📊 대시보드', game: '⚽ 경기 중', matches: '🗂 경기 리포트', predict: '🔮 시즌 전망', squad: '👥 스쿼드', desk: '🗒 스쿼드 플랜', training: '🏋️ 훈련', youth: '🌱 아카데미', scout: '🔭 스카우팅', market: '💼 이적시장', story: '📰 뉴스룸', ach: '🎯 목표 · 업적', trophy: '🏆 트로피룸', cards: '🃏 카드', stats: '📈 선수 기록', records: '🏟️ 팀 기록', fans: '📣 팬 광장', tactic: '🧠 전술 연구실' };
    return N[v] || v;
  }

  // ══ 🔔 알림함 ══════════════════════════════════════════════
  var AL = { list: null, key: '', t: 0, open: false };
  function alLoad(d) { var k = ck(d, 'alarm'); if (AL.key !== k) { AL.key = k; AL.list = lget(k, []); if (!Array.isArray(AL.list)) AL.list = []; } return AL.list; }
  function alSave() { if (AL.t) return; AL.t = setTimeout(function () { AL.t = 0; if (AL.key && AL.list) lset(AL.key, AL.list.slice(0, 50)); }, 1500); }
  function kindOf(ic, t) {
    var s = ic + ' ' + t;
    if (/💬|🧢|비서/.test(s)) return 'co';
    if (/🩹|부상|복귀|💪|계약|불만|기분/.test(s)) return 'pl';
    if (/🏅|🪙|🃏|🎖|업적|코인|카드|트랙|공약|🎟/.test(s)) return 'ach';
    if (/★|⭐|팔로우/.test(s)) return 'fw';
    return 'etc';
  }
  var KIND = { pl: ['🩹', '선수'], ach: ['🏅', '업적 · 코인'], co: ['💬', '비서'], fw: ['★', '팔로우'], etc: ['📌', '그 밖에'] };
  function note(ic, title, text, go) {
    var d = Q.d || (Y.state && Y.state.data); if (!d || !d.club) return;
    var L = alLoad(d), h = strip(title), s = strip(text); if (!h && !s) return;
    var now = Date.now();
    if (L[0] && L[0].h === h && L[0].s === s && now - L[0].t < 60000) return;
    L.unshift({ t: now, gd: d.gameDate || '', ic: strip(ic).slice(0, 4) || '•', h: h.slice(0, 90), s: s.slice(0, 140), go: viewOk(go) || go === 'coach' ? go : '', k: kindOf(ic, h), rd: 0, lv: live() ? 1 : 0 });
    if (L.length > 50) L.length = 50;
    alSave(); bellPaint();
  }
  function unread() { return (AL.list || []).filter(function (x) { return !x.rd; }).length; }
  function bell() {
    var b = document.getElementById('yqBell'); if (b) return b;
    var st = document.querySelector('.top .state'); if (!st) return null;
    b = document.createElement('button'); b.type = 'button'; b.id = 'yqBell'; b.className = 'ghost yq-bell'; b.title = '알림함: 지나간 알림 · 비서 말 · 지난 경기 브리핑';
    b.innerHTML = '🔔<span>알림</span><b class="yq-n" hidden></b>';
    var co = document.getElementById('coachOn'); st.insertBefore(b, co || null);
    b.onclick = function (e) { e.stopPropagation(); alToggle(); };
    return b;
  }
  function bellPaint() { var b = bell(); if (!b) return; var n = unread(), e = b.querySelector('.yq-n'); e.hidden = !n; e.textContent = n > 9 ? '9+' : String(n); b.classList.toggle('on', AL.open); }
  function dayLabel(x, today) {
    if (x.gd && today && x.gd.slice(0, 10) === String(today).slice(0, 10)) return '오늘 · ' + md(x.gd);
    return x.gd ? md(x.gd) : '이전';
  }
  var alFil = 'all';
  function alHtml(d) {
    var L = alLoad(d), today = d.gameDate || '', B = null;
    try { var bs = Y.loadJson(ck(d, 'brief'), null); B = bs && bs.cur && bs.cur.top && bs.cur.top.length ? bs.cur : null; } catch (e) { }
    var cnt = { all: L.length }; L.forEach(function (x) { cnt[x.k] = (cnt[x.k] || 0) + 1; });
    var chips = '<div class="yq-chips"><button type="button" data-yqfil="all" class="' + (alFil === 'all' ? 'on' : '') + '">전체 ' + L.length + '</button>'
      + ['pl', 'ach', 'co', 'fw', 'etc'].filter(function (k) { return cnt[k]; }).map(function (k) { return '<button type="button" data-yqfil="' + k + '" class="' + (alFil === k ? 'on' : '') + '">' + KIND[k][0] + ' ' + KIND[k][1] + ' ' + cnt[k] + '</button>'; }).join('') + '</div>';
    var h = '<div class="yq-hd"><b>🔔 알림함</b><small>안 읽음 ' + unread() + ' · 이 세이브 · 최근 50개</small><span class="sp"></span><button type="button" class="yq-sm" data-yqread>모두 읽음</button><button type="button" class="yq-x" data-yqclose aria-label="닫기">✕</button></div>' + chips + '<div class="yq-body">';
    if (B && alFil === 'all') {
      var r = B.res || {};
      h += '<div class="yq-sec">⚡ 지난 경기 뒤 바뀐 것' + (r.opp ? ' · ' + esc(r.opp) + ' ' + (r.gf != null ? r.gf + '-' + r.ga : '') : '') + '</div>'
        + B.top.concat(B.more || []).slice(0, 5).map(function (x) { return '<button type="button" class="yq-it brief" data-yqgo="' + esc(x.go || '') + '"><i>' + (x.ic || '•') + '</i><span><b>' + strip(x.h) + '</b><small>' + strip(x.s) + '</small></span></button>'; }).join('');
    }
    var rows = L.filter(function (x) { return alFil === 'all' || x.k === alFil; }), lastSec = '';
    if (!rows.length && !(B && alFil === 'all')) h += '<p class="yq-empty">아직 지나간 알림이 없어요. 알림이 뜨면 여기 모여요.</p>';
    rows.forEach(function (x, i) {
      var sec = x.lv ? '경기 중에 쌓인 것 · ' + md(x.gd) : dayLabel(x, today);
      if (sec !== lastSec) { h += '<div class="yq-sec">' + esc(sec) + '</div>'; lastSec = sec; }
      h += '<button type="button" class="yq-it' + (x.rd ? ' rd' : '') + '" data-yqi="' + L.indexOf(x) + '"><i>' + esc(x.ic) + '</i><span><b>' + esc(x.h) + '</b>' + (x.s ? '<small>' + esc(x.s) + '</small>' : '') + '</span>' + (x.go ? '<em>' + esc(x.go === 'coach' ? '💬 대화' : menuName(x.go)) + ' →</em>' : '') + (x.rd ? '' : '<u>NEW</u>') + '</button>';
    });
    return h + '</div><div class="yq-ft">경기 중에 온 알림은 쌓아 두기만 하고, 경기가 끝나면 여기서 한 번에 봐요.</div>';
  }
  function alToggle(force) {
    var d = Q.d; if (!d) return;
    var p = document.getElementById('yqAl'); AL.open = force != null ? force : !p;
    if (!AL.open) { if (p) p.remove(); bellPaint(); return; }
    if (!p) { p = document.createElement('div'); p.id = 'yqAl'; p.className = 'yq-pop'; document.body.appendChild(p); }
    p.innerHTML = alHtml(d);
    var b = bell(); if (b) { var r = b.getBoundingClientRect(); p.style.top = (r.bottom + 8) + 'px'; p.style.right = Math.max(10, window.innerWidth - r.right - 60) + 'px'; }
    bellPaint();
  }
  function markView(v) {
    var L = AL.list; if (!L || !v) return; var ch = false;
    L.forEach(function (x) { if (!x.rd && x.go === v) { x.rd = 1; ch = true; } });
    if (ch) { alSave(); bellPaint(); }
  }

  // ══ ◀ ▶ 이동 ══════════════════════════════════════════════
  var NV = { st: [], i: -1, moving: false, lastY: 0 };
  function curKey() {
    var s = Y.state || {}, v = s.view || ''; if (!v) return '';
    var t = v === 'desk' ? s.dkTab : v === 'trophy' ? s.trTab : v === 'cards' ? s.cardTab : v === 'scout' ? s.scTab : '';
    return t ? v + '@' + t : v;
  }
  function keyName(k) {
    var p = String(k).split('@'), n = menuName(p[0]);
    if (p[1]) { var H = Y.hubs || {}, sub = ''; Object.keys(H).forEach(function (h) { H[h].forEach(function (x) { if (x[0] === k) sub = x[1]; }); }); n += ' › ' + (sub || p[1]); }
    return n;
  }
  function nvPush() {
    var k = curKey(); if (!k) return;
    if (NV.moving) { NV.moving = false; return; }
    if (NV.st[NV.i] && NV.st[NV.i].k === k) return;
    if (NV.st[NV.i]) NV.st[NV.i].y = NV.lastY;
    NV.st = NV.st.slice(0, NV.i + 1); NV.st.push({ k: k, y: 0, at: Date.now() });
    if (NV.st.length > 30) NV.st.shift(); NV.i = NV.st.length - 1; nvPaint();
  }
  function nvGo(i) {
    if (i < 0 || i >= NV.st.length || i === NV.i) return;
    if (NV.st[NV.i]) NV.st[NV.i].y = window.scrollY;
    NV.i = i; var e = NV.st[i]; NV.moving = true;
    try { Y.navGo(e.k); } catch (er) { NV.moving = false; }
    NV.moving = false;
    var y = e.y || 0; setTimeout(function () { window.scrollTo(0, y); }, 60);
    nvPaint(); nvMenu(false);
  }
  function nvBtns() {
    var w = document.getElementById('yqNav'); if (w) return w;
    var br = document.querySelector('.top .brand'); if (!br) return null;
    w = document.createElement('span'); w.id = 'yqNav'; w.className = 'yq-nav';
    w.innerHTML = '<button type="button" data-yqnav="-1" title="뒤로 (Alt+← · 마우스 옆 버튼) · 꾹 누르면 최근 화면">◀</button><button type="button" data-yqnav="1" title="앞으로 (Alt+→)">▶</button>';
    var st = document.querySelector('.top .state'); if (st) st.insertBefore(w, st.firstChild); else br.appendChild(w);
    var hold = 0, back = w.querySelector('[data-yqnav="-1"]');
    back.addEventListener('mousedown', function () { hold = setTimeout(function () { hold = -1; nvMenu(true); }, 450); });
    back.addEventListener('mouseup', function () { if (hold > 0) clearTimeout(hold); });
    back.addEventListener('contextmenu', function (e) { e.preventDefault(); nvMenu(true); });
    w.addEventListener('click', function (e) { var b = e.target.closest('[data-yqnav]'); if (!b) return; if (hold === -1) { hold = 0; return; } nvGo(NV.i + (+b.getAttribute('data-yqnav'))); });
    return w;
  }
  function nvPaint() { var w = nvBtns(); if (!w) return; var b = w.querySelectorAll('button'); b[0].disabled = NV.i <= 0; b[1].disabled = NV.i >= NV.st.length - 1; }
  function ago(t) { var s = Math.round((Date.now() - t) / 1000); return s < 50 ? '방금' : s < 3600 ? Math.round(s / 60) + '분 전' : Math.round(s / 3600) + '시간 전'; }
  function nvMenu(on) {
    var m = document.getElementById('yqNavM'); if (!on) { if (m) m.remove(); return; }
    if (!m) { m = document.createElement('div'); m.id = 'yqNavM'; m.className = 'yq-pop yq-navm'; document.body.appendChild(m); }
    var rows = NV.st.map(function (e, i) { return { e: e, i: i }; }).slice(Math.max(0, NV.st.length - 10)).reverse();
    m.innerHTML = '<div class="yq-sec">최근 화면 · 탭과 스크롤 위치까지</div>' + rows.map(function (r) { return '<button type="button" class="yq-it' + (r.i === NV.i ? ' cur' : '') + '" data-yqnvi="' + r.i + '"><span><b>' + esc(keyName(r.e.k)) + '</b></span><em>' + (r.i === NV.i ? '지금' : ago(r.e.at)) + '</em></button>'; }).join('');
    var w = nvBtns(); if (w) { var r = w.getBoundingClientRect(); m.style.left = r.left + 'px'; m.style.top = (r.bottom + 6) + 'px'; }
  }

  // ══ 📌 내 카드 ═════════════════════════════════════════════
  function oddsLast(d) { try { var h = Y.loadJson(Y.saveKey(d, 'odds'), []) || []; return [h[h.length - 2] || null, h[h.length - 1] || null]; } catch (e) { return [null, null]; } }
  var ZN = { champion: '우승', up: '자동 승격', europe: '유럽 대항전', europe2: '유럽 대항전', europe3: '유럽 대항전', playoff: '플레이오프', down: '강등' };
  function bar(p, c) { return '<i class="yq-bar"><i style="width:' + Math.max(2, Math.min(100, Math.round(p))) + '%;background:' + c + '"></i></i>'; }
  function compShort(c) { c = String(c || ''); return c.replace(/^EFL\s*/, '').replace(/프리미어 리그/, 'PL').replace(/챔피언십/, '챔피언십').slice(0, 12); }
  var PINS = {
    odds: ['🔮', '시즌 확률', 'predict', function (d) {
      var o = oddsLast(d), b = o[1], a = o[0]; if (!b || !b.z) return null;
      var z = ['champion', 'up', 'europe', 'playoff', 'down'].filter(function (k) { return (b.z[k] || 0) > 0.01 && (b.z[k] || 0) < 0.995; })[0] || Object.keys(b.z)[0]; if (!z) return null;
      var p = (b.z[z] || 0) * 100, df = a && a.z ? Math.round(p - (a.z[z] || 0) * 100) : 0;
      return { big: Math.round(p) + '%', sub: (ZN[z] || z) + (df ? ' · <b class="' + ((df > 0) !== (z === 'down') ? 'up' : 'dn') + '">' + (df > 0 ? '▲' : '▼') + Math.abs(df) + '%p</b>' : ''), extra: bar(p, z === 'down' ? 'var(--bad)' : 'var(--acc)') };
    }],
    rank: ['📊', '순위 · 폼', 'now', function (d) {
      var s = d.status || {}; if (!s.position) return null;
      var f = String(s.form || '').slice(-5).split('').map(function (c) { return '<i class="yq-f ' + c + '">' + ({ W: '승', D: '무', L: '패' }[c] || c) + '</i>'; }).join('');
      return { big: s.position + '위', sub: '승점 ' + (s.points || 0) + (s.gap != null && s.position > 1 ? ' · 1위와 ' + Math.abs(s.gap) + '점' : ''), extra: '<span class="yq-fs">' + f + '</span>' };
    }],
    next: ['🗓', '다음 3경기', 'training', function (d) {
      var n = (d.next || []).slice(0, 3); if (!n.length) return null;
      return { list: n.map(function (g) { return '<span><em>' + md(g.date) + '</em>' + (g.home ? '🏠 ' : '✈ ') + esc(g.opp || '') + '<i class="yq-cp">' + esc(compShort(g.comp)) + '</i></span>'; }).join('') };
    }],
    money: ['💷', '이적 · 주급 예산', 'market', function (d) {
      var m = d.market || {}; if (m.wagesRaw == null && m.transferBudget == null) return null;
      var p = m.budgetRaw ? m.wagesRaw * 100 / m.budgetRaw : 0;
      return { big: esc(m.transferBudget || m.wageLeft || '–'), sub: m.wages ? '주급 ' + esc(m.wages) + (m.wageBudget ? ' / ' + esc(m.wageBudget) : '') : '', extra: p ? bar(p, p > 98 ? 'var(--bad)' : 'var(--warn)') : '' };
    }],
    inj: ['🩹', '부상', 'squad', function (d) {
      var L = (d.injuries || []).slice().sort(function (a, b) { return (b.days || 0) - (a.days || 0); });
      return { big: L.length + '명', sub: L.length ? esc((Y.lastName ? Y.lastName(L[0].player) : L[0].player) + ' ' + (L[0].duration || '')) : '부상자 없음' };
    }],
    cond: ['🔋', '팀 컨디션', 'squad', function (d) {
      var c = (d.squad || []).filter(function (p) { return p && !p.loanedOut && p.cond != null; }); if (!c.length) return null;
      var top = c.slice().sort(function (a, b) { return (b.starts || 0) - (a.starts || 0); }).slice(0, 14), av = top.reduce(function (s, p) { return s + (+p.cond || 0); }, 0) / top.length, low = top.filter(function (p) { return p.cond < 75; }).length;
      return { big: Math.round(av) + '%', sub: '주전 14명 평균' + (low ? ' · <b class="dn">75% 아래 ' + low + '명</b>' : ''), extra: bar(av, av < 80 ? 'var(--warn)' : 'var(--ok)') };
    }],
    scorer: ['⚽', '득점 1위', 'stats', function (d) {
      var p = (d.squad || []).filter(function (x) { return x && x.goals; }).sort(function (a, b) { return (b.goals || 0) - (a.goals || 0); })[0]; if (!p) return null;
      return { big: (p.goals || 0) + '골', sub: esc(Y.lastName ? Y.lastName(p.name) : p.name) + (p.assists ? ' · 도움 ' + p.assists : '') };
    }],
    contract: ['✍️', '계약 6개월 이하', 'desk', function (d) {
      var t = Date.parse(d.gameDate || ''), L = (d.squad || []).filter(function (p) { var c = Date.parse(p && p.contract || ''); return !isNaN(c) && !isNaN(t) && (c - t) / 2629800000 < 6; });
      return { big: L.length + '명', sub: L.slice(0, 2).map(function (p) { return esc(Y.lastName ? Y.lastName(p.name) : p.name); }).join(', ') || '없어요' };
    }],
    coin: ['🪙', 'Y코인', 'shop', function () {
      var w = null; try { w = Y.shop && Y.shop.wallet ? Y.shop.wallet() : null; } catch (e) { } if (w == null) return null;
      return { big: num(w), sub: 'Y코인 지갑' };
    }],
    notes: ['📝', '감독 메모', 'now', function (d) {
      var L = []; try { L = (Y.notes ? Y.notes.list(d) : []).filter(function (n) { return n && !n.done; }); } catch (e) { }
      return { big: L.length + '개', sub: L.length ? esc(String(L[0].text).slice(0, 30)) : '남은 할 일 없음' };
    }],
    goal: ['🎯', '시즌 목표', 'ach', function (d) {
      var o = d.leagueObjective, b = d.board || {}; if (!o && !b.overall) return null;
      return { big: esc(String(b.overall || '–').slice(0, 8)), sub: '보드 평가 · 목표 ' + esc(String(o || '').slice(0, 16)) };
    }],
    youth: ['🌱', '유스', 'youth', function (d) {
      var y = d.youth || {}, n = (y.players || []).length, deb = Array.isArray(y.debuts) ? y.debuts.length : (+y.debuts || 0); if (!n && !deb) return null;
      return { big: deb + '명', sub: '이번 시즌 1군 데뷔 · 유스 ' + n + '명' };
    }]
  };
  var PIN_ORDER = ['odds', 'rank', 'next', 'money', 'inj', 'cond', 'scorer', 'contract', 'coin', 'notes', 'goal', 'youth'];
  function pins(d) { var p = lget(ck(d, 'pins'), null); return Array.isArray(p) ? p.filter(function (k) { return PINS[k]; }).slice(0, 4) : null; }
  function pinCard(d, k) {
    var P = PINS[k], v = null; try { v = P[3](d); } catch (e) { v = null; }
    var body = !v ? '<p class="yq-pe">아직 숫자가 없어요</p>' : v.list ? '<div class="yq-pl">' + v.list + '</div>' : '<div class="yq-pb">' + v.big + '<small>' + (v.sub || '') + '</small></div>' + (v.extra || '');
    return '<div class="yq-pc" data-yqpgo="' + P[2] + '"><div class="yq-ph">' + P[0] + ' ' + P[1] + '<button type="button" data-yqunpin="' + k + '" title="고정 풀기">✕</button></div>' + body + '</div>';
  }
  function pinsHtml(d) {
    var L = pins(d); if (!L || !L.length) return '<div class="yq-pins yq-pins0"><button type="button" class="yq-add" data-yqpick>📌 대시보드 맨 위에 자주 보는 숫자 고정하기 <small>최대 4개 · 12종</small></button></div>';
    return '<div class="yq-pins"><div class="yq-pins-h">📌 <b>내 카드</b> ' + L.length + '/4 <small>누르면 그 화면 · 세이브마다 따로</small><button type="button" class="yq-sm" data-yqpick>＋ 바꾸기</button></div><div class="yq-pg">'
      + L.map(function (k) { return pinCard(d, k); }).join('') + (L.length < 4 ? '<button type="button" class="yq-pc yq-pnew" data-yqpick>＋ 카드 추가<small>' + (4 - L.length) + '자리 남음</small></button>' : '') + '</div></div>';
  }
  function pickHtml(d) {
    var L = pins(d) || [];
    return '<div class="yq-hd"><b>📌 대시보드에 고정할 카드</b><small>' + L.length + '/4 · 누르면 넣고 빼요</small><span class="sp"></span><button type="button" class="yq-x" data-yqpickx aria-label="닫기">✕</button></div><div class="yq-pk">'
      + PIN_ORDER.map(function (k) { var P = PINS[k], v = null; try { v = P[3](d); } catch (e) { } var on = L.indexOf(k) >= 0;
        return '<button type="button" class="yq-pko' + (on ? ' on' : '') + '" data-yqpin="' + k + '"><i>' + P[0] + '</i><span><b>' + P[1] + '</b><small>' + (v ? strip(v.big || '') + ' ' + strip(v.sub || '').slice(0, 24) : '숫자 없음') + '</small></span><em>' + (on ? '📌 고정됨' : '＋') + '</em></button>'; }).join('') + '</div>';
  }
  function pinToggle(d, k) {
    var L = pins(d) || [], i = L.indexOf(k);
    if (i >= 0) L.splice(i, 1); else { if (L.length >= 4) { if (Y.toast) Y.toast('📌', '고정은 4개까지예요', '하나를 빼고 다시 눌러 주세요', false); return; } L.push(k); }
    lset(ck(d, 'pins'), L); topPaint(true);
  }

  // ══ 🌙 오늘 한 판 ══════════════════════════════════════════
  var SS = { start: null, ranks: [], games: [], closeShown: false, fails: 0 };
  function wallet() { try { return Y.shop && Y.shop.wallet ? Y.shop.wallet() : null; } catch (e) { return null; } }
  function sessTick(d) {
    var st = d.status || {};
    if (!SS.start || SS.start.club !== (d.career || d.club)) { SS.start = { club: d.career || d.club, at: Date.now(), gd: d.gameDate || '', pos: +st.position || 0, played: +st.played || 0, coin: wallet() }; SS.ranks = st.position ? [+st.position] : []; SS.games = []; }
    (d.recent || []).forEach(function (r) { if (!r || !r.date || !SS.start.gd || r.date < SS.start.gd.slice(0, 10)) return; var k = r.date + '|' + r.opp; if (SS.games.some(function (g) { return g.k === k; })) return; SS.games.push({ k: k, date: r.date, opp: r.opp, comp: r.comp, home: r.home, res: r.res, gf: r.gf, ga: r.ga }); if (st.position && r.league) SS.ranks.push(+st.position); });
    SS.games.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    // keep where this sitting ended, for "지난번 여기까지" next time
    if (SS.start.gd && d.gameDate && d.gameDate !== SS.start.gd) lset(ck(d, 'lastrun'), { gd: d.gameDate, pos: +st.position || 0, at: Date.now(), next: (d.next || [])[0] || null, inj: (d.injuries || []).length, games: SS.games.length });
  }
  function sessSummary(d) {
    var s = SS.start, st = d.status || {}; if (!s) return null;
    var g = SS.games, w = g.filter(function (x) { return x.res === 'W'; }).length, dr = g.filter(function (x) { return x.res === 'D'; }).length, l = g.filter(function (x) { return x.res === 'L'; }).length;
    var mins = Math.round((Date.now() - s.at) / 60000), c1 = wallet();
    var since = (AL.list || []).filter(function (x) { return x.t >= s.at; });
    return { mins: mins, from: s.gd, to: d.gameDate, n: g.length, w: w, dr: dr, l: l, pos0: s.pos, pos1: +st.position || 0, coin: s.coin != null && c1 != null ? c1 - s.coin : null, games: g, ranks: SS.ranks.slice(), hi: since };
  }
  function rankSvg(R) {
    if (R.length < 2) return '';
    var mx = Math.max.apply(null, R), mn = Math.min.apply(null, R), W = 420, H = 96, n = R.length, sp = Math.max(1, mx - mn);
    var pts = R.map(function (r, i) { return [16 + i * (W - 32) / (n - 1), 12 + (r - mn) * (H - 24) / sp]; });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="yq-rk"><line x1="16" y1="12" x2="' + (W - 16) + '" y2="12"/><line x1="16" y1="' + (H - 12) + '" x2="' + (W - 16) + '" y2="' + (H - 12) + '"/><text x="0" y="15">' + mn + '</text><text x="0" y="' + (H - 9) + '">' + mx + '</text>'
      + '<polyline points="' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '"/>' + pts.map(function (p, i) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (i === n - 1 ? 5 : 3.2) + '"/>'; }).join('') + '</svg>';
  }
  function sessOpen(d, why) {
    var S = sessSummary(d); if (!S) return;
    var old = document.getElementById('yqSess'); if (old) old.remove();
    var todo = []; try { todo = (Y.notes ? Y.notes.list(d) : []).filter(function (n) { return n && !n.done; }).slice(0, 4); } catch (e) { }
    var hi = S.hi.filter(function (x) { return x.k !== 'co'; }).slice(0, 4), h = S.mins >= 60 ? Math.floor(S.mins / 60) + '시간 ' + (S.mins % 60) + '분' : S.mins + '분';
    var nx = (d.next || [])[0];
    var ov = document.createElement('div'); ov.id = 'yqSess'; ov.className = 'yq-modal';
    ov.innerHTML = '<div class="yq-mbox"><div class="yq-hd"><b>🌙 오늘 한 판</b><small>' + h + (why ? ' · ' + esc(why) : '') + '</small><span class="sp"></span><button type="button" class="yq-x" data-yqsx aria-label="닫기">✕</button></div>'
      + '<div class="yq-kp"><div><small>게임 날짜</small><b>' + md(S.from) + ' → ' + md(S.to) + '</b></div><div><small>경기</small><b>' + S.n + '</b><em>' + S.w + '승 ' + S.dr + '무 ' + S.l + '패</em></div>'
      + '<div><small>순위</small><b>' + (S.pos0 || '–') + ' → ' + (S.pos1 || '–') + '</b>' + (S.pos0 && S.pos1 && S.pos0 !== S.pos1 ? '<em class="' + (S.pos1 < S.pos0 ? 'up' : 'dn') + '">' + (S.pos1 < S.pos0 ? '▲' : '▼') + Math.abs(S.pos0 - S.pos1) + '</em>' : '') + '</div>'
      + '<div><small>Y코인</small><b>' + (S.coin != null ? (S.coin >= 0 ? '+' : '') + num(S.coin) : '–') + '</b></div></div>'
      + '<div class="yq-g2"><div class="yq-cd"><h4>📉 오늘 순위 흐름 <small>리그 경기마다</small></h4>' + (rankSvg(S.ranks) || '<p class="yq-empty">리그 경기가 2개 이상이면 선이 그려져요.</p>')
      + '<div class="yq-rs">' + S.games.slice(-8).map(function (g) { return '<span class="yq-r ' + (g.res || '') + '" title="' + esc(g.comp || '') + '">' + esc(compShort(g.comp)) + ' · ' + esc(g.opp) + ' ' + (g.gf != null ? g.gf + '-' + g.ga : '') + '</span>'; }).join('') + '</div></div>'
      + '<div class="yq-cd"><h4>⭐ 오늘의 장면</h4>' + (hi.length ? hi.map(function (x) { return '<div class="yq-li"><i>' + esc(x.ic) + '</i><span><b>' + esc(x.h) + '</b><small>' + esc(x.s) + '</small></span></div>'; }).join('') : '<p class="yq-empty">큰 소식 없이 지나갔어요.</p>') + '</div></div>'
      + '<div class="yq-g2"><div class="yq-cd"><h4>📝 다음에 할 일 <small>감독 메모</small></h4>' + (todo.length ? todo.map(function (n) { return '<div class="yq-li"><i>☐</i><span><b>' + esc(String(n.text).slice(0, 60)) + '</b></span></div>'; }).join('') : '') + '<form class="yq-add2" data-yqnote><input type="text" maxlength="200" placeholder="다음에 할 일 적기 (예: 캠벨 화요일 쉬게)"><button type="submit">추가</button></form></div>'
      + '<div class="yq-cd"><h4>▶ 다음에 켜면 <small>대시보드 맨 위 · 한 번만</small></h4><div class="yq-say"><b>지난번 여기까지</b> ' + md(S.to) + (S.pos1 ? ' · ' + S.pos1 + '위' : '') + (nx ? ' · 다음 ' + esc(nx.opp) + ' ' + (nx.home ? '홈' : '원정') + ' (' + esc(compShort(nx.comp)) + ')' : '') + (todo.length ? ' · 할 일 ' + todo.length + '개' : '') + '</div>'
      + '<label class="yq-ck"><input type="checkbox" data-yqsoff' + (sessOn() ? '' : ' checked') + '> FM을 끌 때 이 요약 안 보기</label></div></div></div>';
    document.body.appendChild(ov);
  }
  function sessOn() { try { return localStorage.getItem('yagobi.qol.sess') !== 'off'; } catch (e) { return true; } }
  function sessWatch() {
    // FM closed: the data reads keep failing for a while after a sitting where the game date moved on.
    var s = Y.state || {}, d = Q.d;
    if (!d || !SS.start || SS.closeShown || !sessOn()) return;
    if ((s.fails || 0) >= 3) { SS.fails++; } else SS.fails = 0;
    if (SS.fails >= 3 && SS.start.gd && d.gameDate && d.gameDate !== SS.start.gd) { SS.closeShown = true; sessOpen(d, 'FM이 꺼져서 정리했어요'); }
  }
  function resumeHtml(d) {
    if (Q.resumeGone) return '';
    var L = Q.resume; if (!L || !L.gd) return '';
    var n = L.next, todo = 0; try { todo = (Y.notes ? Y.notes.list(d) : []).filter(function (x) { return x && !x.done; }).length; } catch (e) { }
    return '<div class="yq-resume"><b>▶ 지난번 여기까지</b><span>' + md(L.gd) + (L.pos ? ' · ' + L.pos + '위' : '') + (L.games ? ' · 그때 ' + L.games + '경기 치름' : '') + (n ? ' · 다음 ' + esc(n.opp) + ' ' + (n.home ? '홈' : '원정') + ' <i class="yq-cp">' + esc(compShort(n.comp)) + '</i>' : '') + (L.inj ? ' · 부상 ' + L.inj + '명' : '') + (todo ? ' · 할 일 ' + todo + '개' : '') + '</span><button type="button" class="yq-x" data-yqresx aria-label="닫기">✕</button></div>';
  }

  // ══ 대시보드 맨 위: 지난번 여기까지 · 내 카드 · (점검표는 mod-sched) ══
  var topObs = null;
  function topPaint(force) {
    var d = Q.d, v = document.getElementById('view-now'); if (!d || !v) return;
    if (live()) return;
    var el = document.getElementById('yq-top'), h = resumeHtml(d) + pinsHtml(d);
    if (!el) { el = document.createElement('div'); el.id = 'yq-top'; }
    var after = document.getElementById('yb-wrap'), anchor = after && after.parentNode === v ? after.nextSibling : v.firstChild;
    if (el.parentNode !== v || (after && after.parentNode === v && after.nextSibling !== el && !(el.previousSibling && el.previousSibling.id === 'yb-wrap'))) v.insertBefore(el, anchor);
    if (force || el._h !== h) { el.innerHTML = h; el._h = h; }
    if (!topObs) { topObs = new MutationObserver(function () { if (live()) return; var e2 = document.getElementById('yq-top'); if (!e2 || e2.parentNode !== v) { topObs.disconnect(); topPaint(true); topObs.observe(v, { childList: true }); } }); topObs.observe(v, { childList: true }); }
  }

  function pickClose() { var p = document.getElementById('yqPick'); if (p) p.remove(); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.getElementById('yqPick')) { pickClose(); e.stopPropagation(); } }, true);
  window.addEventListener('yagobi:view', pickClose);
  // ══ clicks · keys ══════════════════════════════════════════
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return;
    var b, d = Q.d;
    if (AL.open && !t.closest('#yqAl') && !t.closest('#yqBell')) alToggle(false);
    if (!t.closest('#yqNavM') && !t.closest('#yqNav')) nvMenu(false);
    if (!t.closest('#yqPick') && !t.closest('[data-yqpick]')) pickClose();   // QA s10: the pin picker stayed open over other screens
    if (!d) return;
    if ((b = t.closest('[data-yqfil]'))) { alFil = b.getAttribute('data-yqfil'); alToggle(true); return; }
    if (t.closest('[data-yqread]')) { (AL.list || []).forEach(function (x) { x.rd = 1; }); alSave(); alToggle(true); return; }
    if (t.closest('[data-yqclose]')) { alToggle(false); return; }
    if ((b = t.closest('[data-yqi]'))) { var x = (AL.list || [])[+b.getAttribute('data-yqi')]; if (x) { x.rd = 1; alSave(); alToggle(false); if (x.go === 'coach') { try { window.__coachChat(); } catch (er) { } } else if (x.go) Y.navGo(x.go); } return; }
    if ((b = t.closest('[data-yqgo]'))) { var g = b.getAttribute('data-yqgo'); alToggle(false); if (g === 'shop') { if (Y.shop) Y.shop.open(''); } else if (g) Y.navGo(g); return; }
    if ((b = t.closest('[data-yqnvi]'))) { nvGo(+b.getAttribute('data-yqnvi')); return; }
    if ((b = t.closest('[data-yqunpin]'))) { e.stopPropagation(); pinToggle(d, b.getAttribute('data-yqunpin')); return; }
    if ((b = t.closest('[data-yqpin]'))) { pinToggle(d, b.getAttribute('data-yqpin')); var pk = document.getElementById('yqPick'); if (pk) pk.innerHTML = pickHtml(d); return; }
    if (t.closest('[data-yqpickx]')) { var p0 = document.getElementById('yqPick'); if (p0) p0.remove(); return; }
    if (t.closest('[data-yqpick]')) { var p = document.getElementById('yqPick'); if (!p) { p = document.createElement('div'); p.id = 'yqPick'; p.className = 'yq-pop yq-pick'; document.body.appendChild(p); } p.innerHTML = pickHtml(d); var r = t.closest('[data-yqpick]').getBoundingClientRect(); p.style.top = Math.max(10, Math.min(window.innerHeight - p.offsetHeight - 10, r.bottom + 8)) + 'px'; p.style.left = Math.max(10, Math.min(window.innerWidth - 560, r.left)) + 'px'; return; }
    if ((b = t.closest('[data-yqpgo]'))) { var pg = b.getAttribute('data-yqpgo'); if (pg === 'shop') { if (Y.shop) Y.shop.open(''); } else if (pg && pg !== 'now') Y.navGo(pg); return; }
    if (t.closest('[data-yqresx]')) { Q.resumeGone = true; topPaint(true); return; }
    if (t.closest('[data-yqsx]') || (t.id === 'yqSess')) { var s0 = document.getElementById('yqSess'); if (s0) s0.remove(); return; }
    if ((b = t.closest('[data-yqsoff]'))) { try { localStorage.setItem('yagobi.qol.sess', b.checked ? 'off' : 'on'); } catch (er) { } return; }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target && e.target.closest && e.target.closest('[data-yqnote]'); if (!f) return; e.preventDefault();
    var i = f.querySelector('input'), d = Q.d; if (!i || !i.value.trim() || !d || !Y.notes) return;
    try { Y.notes.add(d, i.value.trim()); } catch (er) { } var row = document.createElement('div'); row.className = 'yq-li'; row.innerHTML = '<i>☐</i><span><b>' + esc(i.value.trim()) + '</b></span>'; f.parentNode.insertBefore(row, f); i.value = '';
  });
  function typing(e) { var t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable); }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (AL.open) alToggle(false); nvMenu(false); var pk = document.getElementById('yqPick'); if (pk) pk.remove(); var ss = document.getElementById('yqSess'); if (ss) ss.remove(); }
    if (!e.altKey || e.ctrlKey || e.metaKey || typing(e)) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); nvGo(NV.i - 1); } else if (e.key === 'ArrowRight') { e.preventDefault(); nvGo(NV.i + 1); }
  });
  window.addEventListener('mouseup', function (e) { if (e.button === 3) { e.preventDefault(); nvGo(NV.i - 1); } else if (e.button === 4) { e.preventDefault(); nvGo(NV.i + 1); } });
  window.addEventListener('scroll', function () { NV.lastY = window.scrollY; }, { passive: true });
  window.addEventListener('yagobi:view', function () { setTimeout(function () { nvPush(); var v = Y.state && Y.state.view; markView(v); if (v === 'training') schedLoad(); }, 0); });

  // ══ lazy helpers: 🧾 점검표 · 🗓 달력 (mod-sched) · 📖 설명 풍선 (mod-gloss) ══
  var SCH = { want: false }, GL = { want: false };
  function schedLoad() { if (!Y.loadMod) return; SCH.want = true; Y.loadMod('sched', function () { var m = Y.mods.sched; if (m && m.tick && Q.d) m.tick(Q.d); }); }
  function schedNeed(d) {
    var nx = (d.next || [])[0]; if (!nx || !nx.date || !d.gameDate) return false;
    var dd = (Date.parse(nx.date) - Date.parse(String(d.gameDate).slice(0, 10))) / 864e5; return dd >= 0 && dd <= 1;
  }
  function glossLoad() { if (GL.want || !Y.loadMod) return; GL.want = true; Y.loadMod('gloss', function () { var m = Y.mods.gloss; if (m && m.tick && Q.d) m.tick(Q.d); }); }

  // Ctrl+K
  var findDone = false;
  function findReg() { if (findDone || !Y.find) return; findDone = true; Y.find.add(function () {
    return [{ g: '바로 하기', icon: '🔔', t: '알림함 열기', s: '지나간 알림 · 비서 말 · 지난 경기 브리핑', k: '알림 알림함 토스트 지난 소식', go: function () { setTimeout(function () { alToggle(true); }, 30); } },
      { g: '바로 하기', icon: '📌', t: '대시보드 고정 카드 고르기', s: '자주 보는 숫자 4개를 맨 위에', k: '고정 핀 내 카드 대시보드', go: function () { Y.navGo('now'); setTimeout(function () { var b = document.querySelector('[data-yqpick]'); if (b) b.click(); }, 120); } },
      { g: '바로 하기', icon: '🌙', t: '오늘 한 판 요약 보기', s: '이번에 켠 뒤로 바뀐 것', k: '오늘 요약 세션 한판 정리', go: function () { if (Q.d) sessOpen(Q.d, ''); } },
      { g: '바로 하기', icon: '📋', t: '패치 노트 보기', s: '이번 버전에서 바뀐 것', k: '패치 노트 업데이트 바뀐 것 새 기능', go: function () { var b = document.getElementById('wnBtn'); if (b) b.click(); } },
      { g: '바로 하기', icon: '◀', t: '뒤로 가기 (Alt+←)', s: '방금 본 화면으로', k: '뒤로 이전 화면 back', go: function () { nvGo(NV.i - 1); } }];
  }); }

  function css() {
    if (document.getElementById('yq-css')) return;
    var c = document.createElement('style'); c.id = 'yq-css';
    c.textContent = ''
      + '.yq-bell{position:relative}.yq-bell span{margin-left:4px}.yq-bell.on{border-color:rgba(var(--acc-rgb),.8)}.yq-bell .yq-n{position:absolute;top:-6px;right:-6px;min-width:17px;padding:0 5px;border-radius:9px;background:#e5534b;color:#fff;font-size:10px;font-weight:800;line-height:17px;text-align:center}'
      + '.yq-nav{display:inline-flex;align-items:center;gap:4px;margin:0 2px;flex:none}.yq-nav button{width:30px;height:28px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-size:12px;cursor:pointer}.yq-nav button:disabled{opacity:.35;cursor:default}.yq-nav button:not(:disabled):hover{border-color:rgba(var(--acc-rgb),.7)}'
      + '.yq-pop{position:fixed;z-index:9000;background:var(--panel);border:1px solid var(--line);border-radius:12px;box-shadow:0 18px 44px rgba(0,0,0,.55);padding:12px 14px;color:var(--ink)}'
      + '#yqAl{width:min(480px,calc(100vw - 20px));max-height:min(620px,calc(100vh - 90px));display:flex;flex-direction:column}'
      + '.yq-hd{display:flex;align-items:center;gap:8px;margin-bottom:8px;min-width:0}.yq-hd b{font-size:14px;white-space:nowrap}.yq-hd small{color:var(--muted);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yq-hd .sp{flex:1}'
      + '.yq-sm{border:1px solid var(--line);background:var(--soft);color:var(--muted);font-size:12px;font-weight:700;padding:3px 10px;border-radius:7px;cursor:pointer;white-space:nowrap}.yq-sm:hover{color:var(--ink)}'
      + '.yq-x{border:0;background:none;color:var(--faint);font-size:14px;padding:2px 6px;border-radius:6px;cursor:pointer}.yq-x:hover{color:var(--ink);background:var(--soft)}'
      + '.yq-chips{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:6px}.yq-chips button{border:1px solid var(--line);background:var(--soft);color:var(--muted);font-size:12px;font-weight:700;padding:3px 9px;border-radius:7px;cursor:pointer}.yq-chips button.on{border-color:rgba(var(--acc-rgb),.8);color:var(--ink);background:rgba(var(--acc-rgb),.12)}'
      + '.yq-body{overflow:auto;min-height:0}.yq-sec{font-size:11px;font-weight:800;color:var(--faint);margin:9px 2px 3px;letter-spacing:.2px}'
      + '.yq-it{display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:0;border-bottom:1px solid var(--hair);background:none;color:var(--ink);padding:7px 4px;cursor:pointer;min-width:0}.yq-it:hover{background:var(--soft)}.yq-it.rd{opacity:.62}'
      + '.yq-it>i{font-style:normal;width:26px;height:26px;border-radius:7px;background:var(--soft);display:grid;place-items:center;flex:none;font-size:13px}.yq-it>span{display:flex;flex-direction:column;min-width:0;flex:1}.yq-it b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yq-it small{font-size:11.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.yq-it em{font-style:normal;font-size:11px;color:var(--faint);white-space:nowrap}.yq-it u{text-decoration:none;font-size:9.5px;font-weight:800;background:#e5534b;color:#fff;border-radius:5px;padding:1px 5px}.yq-it.brief>i{background:rgba(var(--acc-rgb),.16)}.yq-it.cur{background:rgba(var(--acc-rgb),.12)}'
      + '.yq-empty{color:var(--muted);font-size:12.5px;padding:10px 4px}.yq-ft{font-size:11px;color:var(--faint);margin-top:8px;padding-top:8px;border-top:1px solid var(--hair)}'
      + '.yq-navm{width:340px;padding:8px}'
      + '#yq-top{display:flex;flex-direction:column;gap:10px;margin:0 0 14px}#yq-top:empty{display:none}'
      + '.yq-resume{display:flex;align-items:center;gap:10px;border:1px solid var(--line);border-left:3px solid rgba(var(--acc-rgb),.9);border-radius:10px;background:var(--panel);padding:7px 10px 7px 12px;font-size:13px;min-width:0}.yq-resume>b{white-space:nowrap;color:var(--acc)}.yq-resume>span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--muted)}'
      + '.yq-cp{font-style:normal;font-size:10.5px;font-weight:800;padding:0 5px;border-radius:4px;background:rgba(79,143,247,.16);color:#8fb6ff;margin-left:4px;white-space:nowrap}'
      + '.yq-pins-h{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--muted);margin:0 2px 6px}.yq-pins-h b{color:var(--ink)}.yq-pins-h small{color:var(--faint)}.yq-pins-h .yq-sm{margin-left:auto}'
      + '.yq-pg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}'
      + '.yq-pc{border:1px solid var(--line);background:var(--panel);border-radius:12px;padding:9px 12px;min-height:92px;display:flex;flex-direction:column;gap:5px;cursor:pointer;min-width:0;text-align:left;color:var(--ink)}.yq-pc:hover{border-color:rgba(var(--acc-rgb),.55)}'
      + '.yq-ph{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:750;color:var(--muted)}.yq-ph button{margin-left:auto;border:0;background:none;color:var(--faint);font-size:11px;cursor:pointer;opacity:0;padding:0 2px}.yq-pc:hover .yq-ph button{opacity:1}'
      + '.yq-pb{font-size:24px;font-weight:850;display:flex;align-items:baseline;gap:8px;min-width:0;line-height:1.15}.yq-pb small{font-size:12px;font-weight:600;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yq-pb b.up{color:var(--ok)}.yq-pb b.dn{color:var(--bad)}'
      + '.yq-bar{display:block;height:6px;border-radius:3px;background:var(--soft);overflow:hidden;font-style:normal}.yq-bar>i{display:block;height:100%;border-radius:3px}'
      + '.yq-fs{display:flex;gap:3px}.yq-f{font-style:normal;font-size:10.5px;font-weight:800;width:20px;height:18px;border-radius:4px;display:grid;place-items:center;color:#06110b;background:#8a93a0}.yq-f.W{background:var(--ok)}.yq-f.L{background:var(--bad);color:#fff}'
      + '.yq-pl{display:flex;flex-direction:column;gap:3px;font-size:12.5px}.yq-pl span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yq-pl em{font-style:normal;color:var(--faint);margin-right:6px;font-size:11.5px}'
      + '.yq-pe{color:var(--faint);font-size:12px}.yq-pnew{border-style:dashed;align-items:center;justify-content:center;color:var(--muted);font-size:12.5px;background:none}.yq-pnew small{display:block;font-size:11px;color:var(--faint)}'
      + '.yq-pins0 .yq-add{width:100%;border:1px dashed var(--line);background:none;color:var(--muted);border-radius:10px;padding:7px 12px;font-size:12.5px;text-align:left;cursor:pointer}.yq-pins0 .yq-add small{color:var(--faint);margin-left:6px;font-size:11.5px}.yq-pins0 .yq-add:hover{color:var(--ink);border-color:rgba(var(--acc-rgb),.6)}'
      + '.yq-pick{width:min(560px,calc(100vw - 20px));max-height:calc(100vh - 20px);overflow:auto}.yq-pk{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.yq-pko{display:flex;align-items:center;gap:9px;border:1px solid var(--line);background:var(--soft);color:var(--ink);border-radius:9px;padding:7px 9px;text-align:left;cursor:pointer;min-width:0}.yq-pko.on{border-color:rgba(var(--acc-rgb),.8);background:rgba(var(--acc-rgb),.1)}'
      + '.yq-pko i{font-style:normal;font-size:16px}.yq-pko span{display:flex;flex-direction:column;min-width:0;flex:1}.yq-pko b{font-size:12.5px}.yq-pko small{font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yq-pko em{font-style:normal;font-size:11px;color:var(--faint);white-space:nowrap}'
      + '.yq-modal{position:fixed;inset:0;z-index:9100;background:rgba(3,5,9,.72);display:flex;align-items:center;justify-content:center;padding:16px}'
      + '.yq-mbox{width:min(980px,100%);max-height:calc(100vh - 32px);overflow:auto;background:var(--bg2,var(--panel));border:1px solid var(--line);border-radius:16px;box-shadow:0 24px 60px rgba(0,0,0,.6);padding:16px 18px;display:flex;flex-direction:column;gap:12px}'
      + '.yq-kp{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.yq-kp>div{border:1px solid var(--line);background:var(--panel);border-radius:12px;padding:9px 13px}.yq-kp small{display:block;font-size:11px;color:var(--faint)}.yq-kp b{font-size:21px;font-weight:850}.yq-kp em{font-style:normal;font-size:12px;color:var(--muted);margin-left:6px}.yq-kp em.up{color:var(--ok)}.yq-kp em.dn{color:var(--bad)}'
      + '.yq-g2{display:grid;grid-template-columns:1.1fr 1fr;gap:12px}.yq-cd{border:1px solid var(--line);background:var(--panel);border-radius:12px;padding:10px 13px;min-width:0}.yq-cd h4{font-size:13px;margin:0 0 8px}.yq-cd h4 small{font-weight:500;color:var(--faint);margin-left:6px}'
      + '.yq-rk{width:100%;height:auto}.yq-rk line{stroke:var(--line)}.yq-rk text{fill:var(--faint);font-size:10px}.yq-rk polyline{fill:none;stroke:var(--acc);stroke-width:2.5}.yq-rk circle{fill:var(--acc)}'
      + '.yq-rs{display:flex;gap:5px;flex-wrap:wrap;margin-top:6px}.yq-r{font-size:11.5px;font-weight:700;border-radius:6px;padding:2px 7px;background:#8a93a0;color:#06110b;white-space:nowrap}.yq-r.W{background:var(--ok)}.yq-r.L{background:var(--bad);color:#fff}'
      + '.yq-li{display:flex;align-items:center;gap:9px;padding:6px 0;border-bottom:1px solid var(--hair);font-size:12.5px;min-width:0}.yq-li i{font-style:normal;flex:none}.yq-li span{display:flex;flex-direction:column;min-width:0}.yq-li b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yq-li small{color:var(--muted);font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.yq-add2{display:flex;gap:6px;margin-top:8px}.yq-add2 input{flex:1;min-width:0;background:var(--soft);border:1px solid var(--line);border-radius:8px;color:var(--ink);padding:6px 9px;font-size:12.5px}.yq-add2 button{border:1px solid var(--line);background:var(--soft);color:var(--ink);border-radius:8px;padding:0 12px;font-size:12.5px;cursor:pointer}'
      + '.yq-say{border:1px solid rgba(var(--acc-rgb),.35);background:rgba(var(--acc-rgb),.07);border-radius:10px;padding:9px 11px;font-size:13px;line-height:1.5}.yq-say b{color:var(--acc);margin-right:4px}.yq-ck{display:flex;gap:6px;align-items:center;font-size:12px;color:var(--muted);margin-top:9px}'
      + '@media (max-width:1760px){.yq-bell span{display:none}.yq-nav button{width:26px}}'
      + '@media (max-width:1880px){.top .verpill.wnbtn{display:none}}'
      + '@media (max-width:1180px){.yq-pg{grid-template-columns:repeat(2,minmax(0,1fr))}.yq-g2,.yq-kp{grid-template-columns:1fr 1fr}}'
      + '@media (max-width:760px){.yq-g2{grid-template-columns:1fr}}';
    document.head.appendChild(c);
  }

  function tick(d) {
    if (!d || !d.club) return;
    Q.d = d; alLoad(d);
    if (!Q.inited) {
      Q.inited = true; css(); Y.onNote = note; Q.resume = lget(ck(d, 'lastrun'), null);
      setInterval(sessWatch, 5000);
      setTimeout(glossLoad, 6000);
    }
    sessTick(d);
    if (live()) return;   // during our match: collect notices only, draw nothing
    bellPaint(); nvBtns(); nvPaint(); if (NV.i < 0) nvPush(); findReg();
    if (Y.state && Y.state.view === 'now') topPaint(false);
    if (schedNeed(d) || SCH.want) schedLoad();
    if (GL.want && Y.mods.gloss) Y.mods.gloss.tick(d);
  }
  Y.qol = { note: note, alarm: function () { alToggle(true); }, back: function () { nvGo(NV.i - 1); }, session: function () { if (Q.d) sessOpen(Q.d, ''); }, compShort: compShort, top: function () { return document.getElementById('yq-top'); } };
  Y.mods.qol = { tick: tick };
})();
