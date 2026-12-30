/* 알림함 · 이동 기록 · 내 카드 · 지난 세션 요약. 알림은 세이브당 최근 50개까지 보관. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.qol) return;
  var esc = Y.esc, Q = { d: null, inited: false };
  function lget(k, f) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? f : v; } catch (e) { return f; } }
  function lset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function ck(d, w) { return Y.careerKey ? Y.careerKey(d, w) : 'yagobi.' + w + '.' + (d.career || d.club || ''); }
  function live() { try { return Y.matchOn ? Y.matchOn() : false; } catch (e) { return false; } }
  function strip(h) { return String(h == null ? '' : h).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); }
  function md(s) { s = String(s || ''); var m = s.match(/\d{4}-(\d\d)-(\d\d)/); return m ? (+m[1]) + '.' + (+m[2]) : '';   /* cons-date-v1: 3.5 everywhere */ }
  function num(n) { return (+n || 0).toLocaleString('ko-KR'); }
  function viewOk(v) { return !!(v && document.getElementById('view-' + String(v).split('@')[0])); }
  function menuName(v) {
    if (v === 'trophy@gone') return '✈️ 떠난 선수 근황';   // gone-link-v1
    // al-name-v6-v1 (Fable 12-12): under 6 a notice says where it goes in the room words ('기록실 › 데이터 랩'), never the old menu name or a code name ('lab', 'track')
    try { var RM = Y.mods && Y.mods.rooms; if (RM && RM.on && RM.on() && RM.ROOMS) { var k0 = RM.norm(v), hit = '';
      RM.ROOMS.forEach(function (r) { r.tabs.forEach(function (t) { (t[3] || [t]).forEach(function (m) { if (!hit && (m[0] === k0 || String(m[0]).split('@')[0] === k0 && m[0].indexOf('@') < 0)) hit = r.n + ' › ' + String(m[1]).replace(/^[^\s가-힣A-Za-z0-9]+\s*/, ''); }); }); });
      if (hit) return hit; } } catch (e) { }
    var b = document.querySelector('#subs .sub[data-view="' + v + '"]'); if (b) { var sp = b.querySelector('span'), ic = b.querySelector('i'); if (sp && sp.textContent.trim()) return ((ic ? ic.textContent.trim() + ' ' : '') + sp.textContent.trim()); var t = strip(b.textContent).replace(/[\s★☆⭐]*([A-Z0-9][\s★☆⭐]*)?$/, '').trim(); if (t) return t; }
    var N = { now: '📊 홈', game: '⚽ 경기 중', matches: '🗂 일정 · 결과', predict: '🔮 시즌 전망', squad: '👥 선수단', desk: '🗒 뎁스 · 계약', training: '🏋️ 훈련', youth: '🌱 아카데미', scout: '🔭 스카우팅', market: '💼 이적시장', story: '📰 신문', ach: '🎯 목표 · 업적', trophy: '🏆 트로피룸', cards: '🃏 카드', stats: '📈 선수 기록', records: '🏟️ 팀 기록', fans: '📣 팬 광장', tactic: '🧠 전술', lab: '🧪 데이터 랩', track: '🎯 업적', rival: '⚔️ 라이벌', diary: '📓 다이어리', bingo: '▦ 시즌 빙고', deck: '🃏 시즌 덱', club: '🎙️ 기자회견', comps: '🏆 참가 대회', nsp: '🧩 보강 계획', recap: '🎬 시즌 결산', mcard: '🃏 감독 커리어', shop: '🛒 상점' };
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
  // The mini window does not load the drawer. Import its unread notices once
  // on the main window's next tick, without replaying their pop-ups.
  var pendingMini = true;
  window.addEventListener('storage', function (e) {
    if (Q.d && e.key === ck(Q.d, 'mnUnread')) pendingMini = true;
  });
  function takeMini(d) {
    var key = ck(d, 'mnUnread'), items = lget(key, []);
    if (!Array.isArray(items) || !items.length) return;
    items.forEach(function (row) {
      if (!Array.isArray(row) || row.length !== 6) return;
      var h = strip(row[1]).slice(0, 90), s = strip(row[2]).slice(0, 140);
      if (AL.list.some(function (n) { return n.gd === row[4] && n.h === h && n.s === s; })) return;
      note(row[0], row[1], row[2], row[3], row);
    });
    try {
      localStorage.setItem(AL.key, JSON.stringify(AL.list.slice(0, 50)));
      localStorage.removeItem(key);
    } catch (e) { pendingMini = true; }
  }
  function note(ic, title, text, go, mini) {
    var d = Q.d || (Y.state && Y.state.data); if (!d || !d.club) return;
    var L = alLoad(d), h = strip(title), s = strip(text); if (!h && !s) return;
    var now = Date.now();
    if (L[0] && L[0].h === h && L[0].s === s && now - L[0].t < 60000) return;
    L.unshift({ t: mini ? +mini[5] || now : now, gd: (mini ? mini[4] : d.gameDate) || '', ic: strip(ic).slice(0, 4) || '•', h: h.slice(0, 90), s: s.slice(0, 140), go: viewOk(go) || go === 'coach' ? go : '', k: kindOf(ic, h), rd: 0, lv: mini || live() ? 1 : 0 });
    if (L.length > 50) L.length = 50;
    alSave(); bellPaint();
  }
  function nowN() { try { var S0 = Y.state || {}; return (S0.bfRows || []).filter(function (r) { return r.lv === 'bad'; }).length; } catch (e) { return 0; } }   // al-one-v1: 지금 처리 counts on the bell too
  function unread() { return (AL.list || []).filter(function (x) { return !x.rd; }).length; }
  function bell() {
    var b = document.getElementById('yqBell'); if (b) return b;
    var st = document.querySelector('.top .state'); if (!st) return null;
    b = document.createElement('button'); b.type = 'button'; b.id = 'yqBell'; b.className = 'ghost yq-bell'; b.title = '알림함: 지나간 알림 · 비서 말 · 지난 경기 브리핑';
    b.innerHTML = '<i class="yq-old" style="font-style:normal">🔔<span>알림</span></i><span class="yq-tasks" style="display:none">할 일 <b id="v6Tasks">–</b></span><b class="yq-n" hidden></b>';
    // bell-ins-v2 (PC 12-12: bell landed right of ─ ☐ ✕ = misclick on close): before 비서, else before 맨 위 고정 / 미니 / the window buttons, never after them
    var at = null; ['coachOn', 'pinBtn', 'miniOn', 'refresh', 'winBtns'].some(function (id) { var x = document.getElementById(id); if (x && x.parentNode === st) { at = x; return true; } return false; });
    st.insertBefore(b, at);   // bell-ins-v1: #coachOn can sit elsewhere while the top bar redraws (chaos 400-player scene)
    b.onclick = function () {
      if (!AL.open && document.body.classList.contains('v6')) openAlarm('tasks');
      else alToggle();
    };
    return b;
  }
  // bell-now-v1 (Fable 12-12: '모두 읽음' left a 1 on the bell): the number is unread notices only; 지금 처리 is a separate red dot
  function bellPaint() { var b = bell(); if (!b) return; var n = unread(), k = nowN(), e = b.querySelector('.yq-n'); var text = n > 9 ? '9+' : String(n), title = '알림함' + (n ? ' · 안 읽은 알림 ' + n : '') + (k ? ' · 지금 처리 ' + k : '');
    if (e.hidden !== !n) e.hidden = !n;
    if (e.textContent !== text) e.textContent = text;
    b.classList.toggle('on', AL.open); b.classList.toggle('yq-now', k > 0);
    if (b.title !== title) b.title = title; }
  function dayLabel(x, today) {
    var date = String(x.gd || '').slice(0, 10);
    if (!md(date)) return '날짜 미상';
    if (date === String(today || '').slice(0, 10)) return '오늘 · ' + md(date);
    return date.slice(0, 4) === String(today || '').slice(0, 4) ? md(date) : date.slice(0, 4) + '.' + md(date);
  }
  var alFil = 'all';
  function alHtml(d) {
    var L = alLoad(d), today = d.gameDate || '', B = null;
    try { var bs = Y.loadJson(ck(d, 'brief'), null); B = bs && bs.cur && bs.cur.top && bs.cur.top.length ? bs.cur : null; } catch (e) { }
    var cnt = { all: L.length }; L.forEach(function (x) { cnt[x.k] = (cnt[x.k] || 0) + 1; });
    if (!cnt[alFil]) alFil = 'all';
    var chips = !L.length ? '' : '<div class="yq-chips"><button type="button" data-yqfil="all" class="' + (alFil === 'all' ? 'on' : '') + '">전체 ' + L.length + '</button>'
      + ['pl', 'ach', 'co', 'fw', 'etc'].filter(function (k) { return cnt[k]; }).map(function (k) { return '<button type="button" data-yqfil="' + k + '" class="' + (alFil === k ? 'on' : '') + '">' + KIND[k][0] + ' ' + KIND[k][1] + ' ' + cnt[k] + '</button>'; }).join('') + '</div>';
    var preL = d.seasonComplete || d.phase === 'review' ? '확인할 일 ' : '다음 경기 전 ';   // end-strip-v1
    var h = '<div class="yq-hd"><b>알림함</b><small>안 읽음 ' + unread() + ' · 이 세이브 · 최근 50개</small><span class="sp"></span><button type="button" class="yq-sm" data-yqread>모두 읽음</button><button type="button" class="yq-x" data-yqclose aria-label="닫기">✕</button></div>';
    var G = Y.checkRows ? Y.checkRows(d, Infinity) : null, gNow = G ? G.now : [], gPre = G ? G.pre.filter(function (r) { return !(r.ic && gNow.some(function (n) { return n.ic === r.ic; })); }) : [];
    const grouped=new Map();
    for (const r of gPre) {
      const key=r.n && r.reason ? [r.lv,r.go,r.reason.replace(/^FM 선발 · /,'')].join('|') : r;
      if (!grouped.has(key)) grouped.set(key,[]);
      grouped.get(key).push(r);
    }
    gPre=Array.from(grouped.values());
    if (Y.gx7Slot) h += Y.gx7Slot('inboxCounters', [gNow.length, gPre.length],
      '<div class="yq-sec">지금 처리 ' + gNow.length + ' · ' + preL + gPre.length + '</div>');
    h += chips + '<div class="yq-body">';
    if (alFil !== 'all') { gNow = []; gPre = []; }
    var gGo = function (ic) { return ic === '📨' ? 'inbox' : /🩹|💪|🟨|🟥|🚑|🚪|⏱️|🔋|🪫/.test(ic) ? 'squad' : 'desk'; };   // go-same-v1 (Fable 12-12): same room as the 홈 chip
    if (gNow.length) h += '<div class="yq-sec yq-gn">지금 처리 ' + gNow.length + '</div>' + gNow.map(function (r) { var g = gGo(r.ic); return '<button type="button" class="yq-it yq-g" data-yqgo="' + g + '"><i>' + esc(r.ic) + '</i><span><b>' + esc(r.t) + '</b></span>' + (g ? '<em>' + (g === 'inbox' ? 'FM에서 답장' : esc(menuName(g))) + ' →</em>' : '') + '</button>'; }).join('');
    const alertRow=function (r) { return '<button type="button" class="yq-it yq-g" data-yqgo="' + esc(r.go || (r.fm === '받은 편지함' ? 'inbox' : '')) + '"><i class="yq-dot lv-' + esc(r.lv) + '"></i><span><b>' + esc(r.t) + '</b></span>' + (r.go ? '<em>' + esc(r.gn) + ' →</em>' : r.fm === '받은 편지함' ? '<em>FM에서 답장 →</em>' : '') + '</button>'; };
    if (gPre.length) h += '<div class="yq-sec yq-gp">' + preL + gPre.length + '</div>' + gPre.map(list=>{
      if (list.length===1) return alertRow(list[0]);
      const r=list[0], title=r.reason.replace(/^FM 선발 · /,'').replace('실전 감각 낮음','경기 감각 낮음');
      return '<details><summary class="yq-it yq-g"><i class="yq-dot lv-'+esc(r.lv)+'"></i><span><b>'+esc(title)+' '+list.length+'명</b></span><em>명단 ▾</em></summary>'+list.map(alertRow).join('')+'</details>';
    }).join('');
    if ((gNow.length || gPre.length) && (B || L.length)) h += '<div class="yq-sec yq-gr">읽어볼 소식</div>';
    if (B && alFil === 'all') {
      var r = B.res || {};
      // inb-old-v1 (블랙번 7/20 ㉗: '지난 경기 뒤 바뀐 것 · 왓퍼드 2-0' was the May league game; friendlies don't count): an older band says which game it means
      var bd = String(B.day || '').slice(0, 10), old = bd && today && Date.parse(String(today).slice(0, 10)) - Date.parse(bd) > 14 * 864e5, newSea = old && (function () { var y = +bd.slice(0, 4), m = +bd.slice(5, 7), ty = +String(today).slice(0, 4), tm = +String(today).slice(5, 7); return (m >= 7 ? y : y - 1) !== (tm >= 7 ? ty : ty - 1); })();
      h += '<div class="yq-sec">⚡ ' + (newSea ? '지난 시즌 마지막 경기 뒤 바뀐 것' : old ? '마지막 공식 경기 뒤 바뀐 것' : '지난 경기 뒤 바뀐 것') + (r.opp ? ' · ' + esc(r.opp) + ' ' + (r.gf != null ? r.gf + '-' + r.ga : '') : '') + (old ? ' (' + md(bd) + ' · 친선전은 빼요)' : '') + '</div>'
        + B.top.concat(B.more || []).slice(0, 5).map(function (x) { return '<button type="button" class="yq-it brief" data-yqgo="' + esc(x.go || '') + '"><i>' + (x.ic || '•') + '</i><span><b>' + strip(x.h) + '</b><small>' + strip(x.s) + '</small></span></button>'; }).join('');
    }
    // Group by full FM date, retaining the most recent notice order and original click indexes.
    var days = new Map();
    L.forEach(function (x, i) {
      if (alFil !== 'all' && x.k !== alFil) return;
      var day = md(x.gd) ? String(x.gd).slice(0, 10) : '';
      if (!days.has(day)) days.set(day, []);
      days.get(day).push(i);
    });
    if (!days.size && !gNow.length && !gPre.length && !(B && alFil === 'all'))
      return h + '<div class="yq-empty">새 알림이 없습니다.</div></div>';
    days.forEach(function (indexes) {
      h += '<div class="yq-sec"><span>' + esc(dayLabel(L[indexes[0]], today)) + '</span><span>' + indexes.length + '건</span></div>';
      indexes.forEach(function (i) {
        var x = L[i];
        h += '<button type="button" class="yq-it' + (x.rd ? ' rd' : '') + '" data-yqi="' + i + '"><i>' + esc(x.ic) + '</i><span><b>' + (x.lv ? '경기 중 · ' : '') + esc(x.h) + '</b>' + (x.s ? '<small>' + esc(x.s) + '</small>' : '') + '</span>' + (x.go ? '<em>' + esc(x.go === 'coach' ? '대화' : menuName(x.go)) + ' →</em>' : '') + (x.rd ? '' : '<u>NEW</u>') + '</button>';
      });
    });
    return h + '</div><div class="yq-ft">경기 중에 온 알림은 쌓아 두기만 하고, 경기가 끝나면 여기서 한 번에 봐요.</div>';
  }
  // r2g P1. Home requests the action groups at the top. The bell keeps its filter.
  function openAlarm(from) {
    if (from === 'tasks') alFil = 'all';
    alToggle(true);
  }
  function alToggle(force) {
    var d = Q.d; if (!d) return;
    var p = document.getElementById('yqAl'); AL.open = force != null ? force : !p;
    if (!AL.open) { if (p) p.remove(); bellPaint(); return; }
    if (!p) { p = document.createElement('div'); p.id = 'yqAl'; p.className = 'yq-pop'; document.body.appendChild(p); }
    p.innerHTML = alHtml(d);
    var b = bell(); if (b) {
      var r = b.getBoundingClientRect();
      if (!r.width && document.getElementById('ptMenuButton')) r = document.getElementById('ptMenuButton').getBoundingClientRect();
      var top = Math.max(10, Math.min(r.bottom + 8, window.innerHeight - 260));
      p.style.top = top + 'px'; p.style.maxHeight = 'min(620px,calc(100vh - ' + (top + 10) + 'px))';
      p.style.right = Math.max(10, Math.min(window.innerWidth - 490, window.innerWidth - r.right - 60)) + 'px';
    }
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
    var s = Y.state || {}, v = s.view || '', RM = Y.mods && Y.mods.rooms; if (!v) return '';
    if (RM && RM.on() && (v === 'trophy' || v === 'club')) return RM.curKey();   // rooms-map-v1
    var t = v === 'desk' ? s.dkTab : v === 'trophy' ? s.trTab : v === 'cards' ? s.cardTab : v === 'scout' ? s.scTab : '';
    return t ? v + '@' + t : v;
  }
  function keyName(k) {
    var p = String(k).split('@'), f = p[1] ? menuName(String(k)) : '';
    if (f && f !== String(k) && f.indexOf(' › ') > 0) return f;   // al-name-v6-v1b: 6 knows the whole 'desk@ledger' → '이적시장 › …'
    var n = menuName(p[0]);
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
    if (Y.mods.rooms && Y.mods.rooms.more) Y.mods.rooms.more();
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
      return { big: esc(Y.boardGist ? Y.boardGist(b.overall) || '–' : String(b.overall || '–').slice(0, 8)), sub: '보드 평가 · 목표 ' + esc(String(o || '').slice(0, 16)) };
    }],
    youth: ['🌱', '유스', 'youth', function (d) {
      var y = d.youth || {}, n = (y.players || []).length, deb = Array.isArray(y.debuts) ? y.debuts.length : (+y.debuts || 0); if (!n && !deb) return null;
      return { big: deb + '명', sub: '이번 시즌 1군 데뷔 · 유스 ' + n + '명' };
    }]
  };
  delete PINS.coin;   // yc-quiet-v1: coins stay in 클럽하우스 (a saved 'coin' pin is skipped by pins())
  var PIN_ORDER = ['odds', 'rank', 'next', 'money', 'inj', 'cond', 'scorer', 'contract', 'notes', 'goal', 'youth'];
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

  // pick-close-v1 (idle QA 볼턴전: the picker stayed over 경기 중 · 시즌 전망, Esc and outside clicks did nothing): Esc, a click outside
  // or another screen closes it.
  try {
    document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; var p = document.getElementById('yqPick'); if (p) { p.remove(); e.stopPropagation(); } }, true);
    document.addEventListener('mousedown', function (e) { var p = document.getElementById('yqPick'), t = e.target; if (!p || p.contains(t) || (t.closest && t.closest('[data-yqpick]'))) return; p.remove(); }, true);
    window.addEventListener('hashchange', function () { var p = document.getElementById('yqPick'); if (p) p.remove(); });
    new MutationObserver(function () { var p = document.getElementById('yqPick'), v = document.getElementById('view-now'); if (p && v && !v.classList.contains('on')) p.remove(); }).observe(document.getElementById('view-now') || document.body, { attributes: true, attributeFilter: ['class'] });
  } catch (e) { }

  // ══ 🌙 오늘 한 판 ══════════════════════════════════════════
  var SS = { start: null, ranks: [], games: [], closeShown: false, fails: 0 };
  function wallet() { try { return Y.shop && Y.shop.wallet ? Y.shop.wallet() : null; } catch (e) { return null; } }
  function sessTick(d) {
    var st = d.status || {};
    // sess-cid-v1 (새 버밍엄: 같은 FM에서 커리어를 바꾸자 브라이튼 '오늘 한 판'이 버밍엄 위에 뜸): a summary of another career closes when this one shows
    try { var so = document.getElementById('yqSess'), cid0 = String(d.career || d.club || ''); if (so && so.getAttribute('data-cid') && so.getAttribute('data-cid') !== cid0) so.remove(); } catch (e) { }
    if (!SS.start || SS.start.club !== (d.career || d.club)) { SS.start = { club: d.career || d.club, at: Date.now(), gd: d.gameDate || '', pos: Y.preLeague(d) ? 0 : +st.position || 0, played: +st.played || 0, coin: wallet() }; SS.ranks = st.position ? [+st.position] : []; SS.games = []; }
    // rb-sess-v1: a match-day save reloaded without saving takes its match back out, and a replay brings the new score
    var gd0 = String(d.gameDate || '').slice(0, 10), rk = {};
    (d.recent || []).forEach(function (r) { if (r && r.date) rk[r.date + '|' + r.opp] = r; });
    if (gd0) SS.games = SS.games.filter(function (g) { if (g.date < gd0 || rk[g.k]) return true; if (g.league && SS.ranks.length > 1) SS.ranks.pop(); return false; });
    SS.games.forEach(function (g) { var r = rk[g.k]; if (r && (r.gf !== g.gf || r.ga !== g.ga)) { g.gf = r.gf; g.ga = r.ga; g.res = r.res; } });
    (d.recent || []).forEach(function (r) { if (!r || !r.date || !SS.start.gd || r.date < SS.start.gd.slice(0, 10)) return; var k = r.date + '|' + r.opp; if (SS.games.some(function (g) { return g.k === k; })) return; SS.games.push({ k: k, date: r.date, opp: r.opp, comp: r.comp, home: r.home, res: r.res, gf: r.gf, ga: r.ga, logo: r.logo, league: !!(st.position && r.league) }); if (st.position && r.league) SS.ranks.push(+st.position); });
    SS.games.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    sessPics(d);
    // keep where this sitting ended, for "지난번 여기까지" next time
    if (SS.start.gd && d.gameDate && d.gameDate !== SS.start.gd) lset(ck(d, 'lastrun'), { cid: d.career || '', club: d.club || '', gd: d.gameDate, pos: Y.preLeague(d) ? 0 : +st.position || 0, at: Date.now(), next: Y.nextAny(d), inj: (d.injuries || []).length, games: SS.games.length });
  }
  function sessSummary(d) {
    var s = SS.start, st = d.status || {}; if (!s) return null;
    var g = SS.games, w = g.filter(function (x) { return x.res === 'W'; }).length, dr = g.filter(function (x) { return x.res === 'D'; }).length, l = g.filter(function (x) { return x.res === 'L'; }).length;
    var mins = Math.round((Date.now() - s.at) / 60000), c1 = wallet();
    var since = (AL.list || []).filter(function (x) { return x.t >= s.at; });
    return { mins: mins, from: s.gd, to: d.gameDate, n: g.length, w: w, dr: dr, l: l, pos0: s.pos, pos1: Y.preLeague(d) ? 0 : +st.position || 0, fr: (d.friendlies || []).filter(function (x) { return x && /^[WDL]$/.test(x.res || '') && String(x.date) >= String(s.gd).slice(0, 10) && String(x.date) <= String(d.gameDate); }).length, coin: s.coin != null && c1 != null ? c1 - s.coin : null, games: g, ranks: SS.ranks.slice(), hi: since };
  }
  // comp colour (same groups as the calendar in mod-sched, kept here so the summary works before that loads)
  function compCol(c) {
    if (Y.sched && Y.sched.compKind) { var K = { lg: '#4f8ff7', fa: '#f2c14e', lc: '#33c27f', tr: '#2dbeb4', eu: '#a77bf3', po: '#e8a33d', fr: '#8a93a0' }; return K[Y.sched.compKind(c)] || '#4f8ff7'; }
    c = String(c || '');
    return /친선|friendl/i.test(c) ? '#8a93a0' : /트로피|trophy/i.test(c) ? '#2dbeb4' : /리그 ?컵|EFL ?컵|카라바오|carabao/i.test(c) ? '#33c27f' : /FA ?컵|FA cup|[실쉴]드/i.test(c) ? '#f2c14e' : /챔피언스|유로파|컨퍼런스|UEFA/i.test(c) ? '#a77bf3' : /플레이오프|play-?off/i.test(c) ? '#e8a33d' : '#4f8ff7';
  }
  function rankSvg(R, games) {
    if (R.length < 2) return '';
    var mx = Math.max.apply(null, R), mn = Math.min.apply(null, R), W = 460, H = 132, n = R.length, sp = Math.max(1, mx - mn), L = 30, Rt = 16, T = 16, B = 22;
    var pts = R.map(function (r, i) { return [L + i * (W - L - Rt) / (n - 1), T + (r - mn) * (H - T - B) / sp]; });
    var line = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    var area = 'M' + L + ',' + (H - B) + ' L' + line.replace(/ /g, ' L') + ' L' + (W - Rt) + ',' + (H - B) + ' Z';
    var lg = (games || []).filter(function (g) { return g.league !== false; });
    var dots = pts.map(function (p, i) { var g = i ? lg[i - 1] : null, c = !g ? 'var(--faint)' : g.res === 'W' ? 'var(--ok)' : g.res === 'L' ? 'var(--bad)' : '#8a93a0';
      return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (i === n - 1 ? 6 : 4.2) + '" style="fill:' + c + '"/>' + '<text class="yq-rkv" x="' + p[0].toFixed(1) + '" y="' + (p[1] - 9).toFixed(1) + '">' + R[i] + '</text>'; }).join('');
    var tr = R[n - 1] < R[0] ? ' up' : R[n - 1] > R[0] ? ' dn' : '';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="yq-rk' + tr + '"><defs><linearGradient id="yqRkG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgb(var(--acc-rgb))" stop-opacity=".35"/><stop offset="1" stop-color="rgb(var(--acc-rgb))" stop-opacity="0"/></linearGradient></defs>'
      + '<line x1="' + L + '" y1="' + T + '" x2="' + (W - Rt) + '" y2="' + T + '"/><line x1="' + L + '" y1="' + (H - B) + '" x2="' + (W - Rt) + '" y2="' + (H - B) + '"/>'
      + '<text x="0" y="' + (T + 4) + '">' + mn + '위</text><text x="0" y="' + (H - B + 4) + '">' + mx + '위</text><text x="' + L + '" y="' + (H - 4) + '">시작</text><text x="' + (W - Rt) + '" y="' + (H - 4) + '" text-anchor="end">지금</text>'
      + '<path d="' + area + '" fill="url(#yqRkG)" stroke="none"/><polyline points="' + line + '"/>' + dots + '</svg>';
  }
  function grade(S) {
    if (!S.n) return { k: 'n', l: '🛠', t: '준비의 날', s: S.fr ? '친선으로 몸을 만들었어요' : '경기 없이 정비만 했어요' };
    var ppg = (S.w * 3 + S.dr) / S.n;
    return ppg >= 2.5 ? { k: 's', l: 'S', t: '완벽한 하루', s: '거의 다 이겼어요' } : ppg >= 2 ? { k: 'a', l: 'A', t: '좋은 하루', s: '승점 잘 챙겼어요' } : ppg >= 1.3 ? { k: 'b', l: 'B', t: '무난한 하루', s: '크게 잃은 건 없어요' } : ppg >= 0.7 ? { k: 'c', l: 'C', t: '아쉬운 하루', s: '다음엔 반등해요' } : { k: 'd', l: 'D', t: '힘든 하루', s: '쉬고 다시 해봐요' };
  }
  // our side of the stored match reports in this sitting: POTM per match + best average rating
  function sessMen(d, S) {
    var out = { byDate: {}, star: null }, list = [];
    try { list = (Y.mcStore ? Y.mcStore(d).list : []) || []; } catch (e) { }
    var from = String(S.from || '').slice(0, 10), agg = {}, inS = {};
    // sess-one-v1 (블랙번 7/17: '3경기' left the friendly out but its man of the match became 오늘의 선수): only the sitting's counted games
    (S.games || []).forEach(function (g) { if (g && g.date) inS[String(g.date).slice(0, 10)] = 1; });
    list.forEach(function (r) {
      if (!r || !r.date || String(r.date).slice(0, 10) < from || !inS[String(r.date).slice(0, 10)]) return;
      var mine = r.mineHome ? r.hMen : r.aMen; out.byDate[String(r.date).slice(0, 10)] = r;
      (mine || []).slice(0, 11).forEach(function (p) { if (!p || !p.name || p.rating == null) return; var k = p.name, a = agg[k] || (agg[k] = { name: p.name, id: p.id, sum: 0, n: 0, potm: 0 }); a.sum += +p.rating; a.n++; });
      if (r.potm && agg[r.potm]) agg[r.potm].potm++;
    });
    Object.keys(agg).forEach(function (k) { var a = agg[k]; a.avg = a.sum / a.n; if (!out.star || a.avg + a.potm * .3 > out.star.avg + out.star.potm * .3) out.star = a; });
    return out;
  }
  function logoImg(id, cls) { return id != null && Y.clubLogo ? Y.clubLogo(id).replace('class="logo"', 'class="logo ' + (cls || '') + '"') : '<i class="logo ' + (cls || '') + '"></i>'; }
  function gameCard(d, g, M) {
    var r = M.byDate[g.date], po = r && r.potm ? r.potm : '', mine = r ? (r.mineHome ? r.hMen : r.aMen) || [] : [], pm = null;
    mine.forEach(function (p) { if (p && p.name === po) pm = p; });
    var cn = Y.cleanName || function (x) { return x; }, ln = Y.lastName || function (x) { return x; };
    return '<div class="yq-gc ' + (g.res || '') + '" style="--cc:' + compCol(g.comp) + '"><div class="yq-gct"><i class="yq-cc">' + esc(compShort(g.comp)) + '</i><small>' + md(g.date) + ' · ' + (g.home ? '홈' : '원정') + '</small></div>'
      + '<div class="yq-gcm">' + logoImg(g.logo, 'yq-gl') + '<b title="' + esc(g.opp) + '">' + esc(g.opp) + '</b></div>'
      + '<div class="yq-gcs"><strong>' + (g.gf != null ? g.gf + '<i>–</i>' + g.ga : '–') + '</strong><em>' + (Y.resKo ? Y.resKo(g) : '') + '</em></div>'
      + (po ? '<div class="yq-gcp">' + (Y.faceHtml ? Y.faceHtml(pm && pm.id, po, 'face xs', 'me') : '') + '<span><small>경기 MVP</small><b>' + esc(ln(cn(po))) + '</b></span>' + (r.potmRating ? '<u>' + (+r.potmRating).toFixed(1) + '</u>' : '') + '</div>' : '<div class="yq-gcp none"><small>MVP 기록 없음</small></div>') + '</div>';
  }
  // ready-made 할 일 ideas from what Yagobi already knows (click = add to 감독 메모)
  function sugHtml(d, todo) {
    var have = todo.map(function (n) { return String(n.text); }).join('|'), out = [], ln = Y.lastName || function (x) { return x; }, cn = Y.cleanName || function (x) { return x; };
    var gd = String(d.gameDate || '').slice(0, 10), dB = Y.daysBetween || function () { return null; };
    var inj = (d.injuries || [])[0]; if (inj && inj.player) out.push(['🩹', ln(cn(inj.player)) + ' 복귀 날짜 확인', '부상']);
    var nx = Y.nextAny(d); if (nx) out.push(['🧠', nx.opp + '전 ' + (nx.home ? '홈' : '원정') + ' 전술 정하기', compShort(nx.comp)]);
    var tired = (d.squad || []).filter(function (p) { return p.cond != null && p.cond < 75 && (p.starts || 0) > 0; })[0]; if (tired) out.push(['🔋', ln(cn(tired.name)) + ' 쉬게 하기 (컨디션 ' + tired.cond + '%)', '컨디션']);
    var ctr = (d.squad || []).filter(function (p) { var x = p.contract ? dB(gd, String(p.contract).slice(0, 10)) : null; return x != null && x >= 0 && x < 183; })[0]; if (ctr) out.push(['✍️', ln(cn(ctr.name)) + ' 재계약 결정', '계약']);
    out = out.filter(function (x) { return have.indexOf(x[1]) < 0; }).slice(0, 3);
    return out.length ? '<div class="yq-sug"><small>추천 · 누르면 할 일에 들어가요</small>' + out.map(function (x) { return '<button type="button" data-yqsug="' + esc(x[1]) + '"><i>' + x[0] + '</i>' + esc(x[1]) + '<em>' + esc(x[2]) + '</em></button>'; }).join('') + '</div>' : '';
  }
  // sess-pics-v1 (PC 12-28): FM hands out the crests and faces, and this window opens when FM is gone. The few it needs are kept while FM is on.
  function sessPics(d) {
    if (!SS.games.length || !window.URL || !window.fetch) return;
    var now = Date.now(), n = SS.games.length + '|' + ((Y.nextAny(d) || {}).opp || ''); if (SS.picFor === n && (SS.picAll || now - SS.picAt < 60000)) return;
    SS.picFor = n; SS.picAt = now; var S = { games: SS.games, from: SS.start.gd }, M = sessMen(d, S), nx = Y.nextAny(d), last = SS.games.slice(-6), old = SS.pic || {}, keep = SS.pic = {};
    SS.picAll = last.every(function (g) { return M.byDate[String(g.date).slice(0, 10)]; });   // the report of a match can come a little after its result
    var h = last.map(function (g) { return gameCard(d, g, M); }).join('') + (nx ? logoImg(nx.logo) : '') + (M.star && Y.faceHtml ? Y.faceHtml(M.star.id, M.star.name, 'face lg', 'me') : '');
    h.replace(/src="(\/img\/[^"]+)"/g, function (m, u) {
      if (keep[u]) return m; if (old[u]) { keep[u] = old[u]; return m; } keep[u] = 0;
      fetch(u).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) { if (b && b.size && keep === SS.pic) keep[u] = URL.createObjectURL(b); }).catch(function () { }); return m; });
    Object.keys(old).forEach(function (u) { if (old[u] && !keep[u]) URL.revokeObjectURL(old[u]); });
  }
  function sessKept(h) { return h.replace(/src="(\/img\/[^"]+)"/g, function (m, u) { return SS.pic && SS.pic[u] ? 'src="' + SS.pic[u] + '"' : m; }); }
  function sessOpen(d, why) {
    var S = sessSummary(d); if (!S) return;
    var old = document.getElementById('yqSess'); if (old) old.remove();
    var todo = []; try { todo = (Y.notes ? Y.notes.list(d) : []).filter(function (n) { return n && !n.done; }).slice(0, 4); } catch (e) { }
    var hi = S.hi.filter(function (x) { return x.k !== 'co'; }).slice(0, 4), h = S.mins >= 60 ? Math.floor(S.mins / 60) + '시간 ' + (S.mins % 60) + '분' : S.mins + '분';
    var nx = Y.nextAny(d), G = grade(S), M = sessMen(d, S), st = M.star, cr = document.getElementById('crest');
    var crest = cr && !cr.hidden && cr.src ? '<img class="yq-hcr" src="' + esc(cr.src) + '" alt="">' : '<i class="yq-hcr none">⚽</i>';
    var days = Y.daysBetween ? Y.daysBetween(S.from, S.to) : null, dpos = S.pos0 && S.pos1 ? S.pos0 - S.pos1 : 0;
    var head = S.n ? S.n + '경기 ' + S.w + '승 ' + S.dr + '무 ' + S.l + '패' : S.fr ? '친선 ' + S.fr + '경기' : '경기 없는 날';
    var dots = S.games.map(function (g) { return '<i class="yq-dot ' + (g.res || '') + '"></i>'; }).join('');
    var cn = Y.cleanName || function (x) { return x; };
    var ov = document.createElement('div'); ov.id = 'yqSess'; ov.className = 'yq-modal'; ov.setAttribute('data-cid', String(d.career || d.club || ''));
    ov.innerHTML = sessKept('<div class="yq-mbox yq-ss">'
      // hero
      + '<div class="yq-hero"><svg class="yq-moon" viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="yqMn" cx=".35" cy=".35" r=".8"><stop offset="0" style="stop-color:var(--uin39, #fff6d6)"/><stop offset="1" style="stop-color:var(--uic3_17_1, #f2c14e)"/></radialGradient></defs><path d="M40 6a26 26 0 1 0 18 40A22 22 0 0 1 40 6z" fill="url(#yqMn)"/></svg>'
      + crest + '<div class="yq-hw"><small>🌙 오늘 한 판 · ' + h + (why ? ' · ' + esc(why) : '') + '</small><b>' + esc(d.club || '') + '</b><span>' + md(S.from) + ' → ' + md(S.to) + (days ? ' <em>+' + days + '일</em>' : '') + '</span></div>'
      + '<div class="yq-hh"><strong>' + head + '</strong><span class="yq-dots">' + dots + '</span><small>' + (S.pos1 ? '리그 ' + (S.pos0 || '–') + '위 → <b>' + S.pos1 + '위</b>' + (dpos ? ' <em class="' + (dpos > 0 ? 'up' : 'dn') + '">' + (dpos > 0 ? '▲' : '▼') + Math.abs(dpos) + '</em>' : ' <em>그대로</em>') : '') + '</small></div>'
      + '<div class="yq-grade ' + G.k + '"><b>' + G.l + '</b><span><strong>' + G.t + '</strong><small>' + G.s + '</small></span></div>'
      + '<button type="button" class="yq-x yq-hx" data-yqsx aria-label="닫기">✕</button></div>'
      // KPI
      + '<div class="yq-kp"><div><i>📅</i><small>게임 날짜</small><b>' + (days != null ? '+' + days + '일' : '–') + '</b><em>' + md(S.to) + ' 까지</em></div>'
      + '<div><i>⚽</i><small>경기</small><b>' + S.n + '</b><em>' + S.w + '승 ' + S.dr + '무 ' + S.l + '패' + (S.fr ? ' · 친선 ' + S.fr : '') + '</em></div>'
      + '<div><i>📊</i><small>순위</small><b>' + (S.pos1 || '–') + (S.pos1 ? '<span>위</span>' : '') + '</b>' + (dpos ? '<em class="' + (dpos > 0 ? 'up' : 'dn') + '">' + (dpos > 0 ? '▲' : '▼') + Math.abs(dpos) + ' (' + S.pos0 + '위에서)</em>' : S.pos1 ? '<em>변화 없음</em>' : '<em>개막 전</em>') + '</div>'
      + (function () { var gf = 0, ga = 0; S.games.forEach(function (g) { gf += +g.gf || 0; ga += +g.ga || 0; }); return '<div><i>🥅</i><small>득점 · 실점</small><b>' + gf + '<span>·</span>' + ga + '</b><em>' + (S.n ? (gf - ga >= 0 ? '+' : '') + (gf - ga) + ' 득실' : S.fr ? '친선은 빼고 셈해요' : '경기 없음') + '</em></div></div>'; })()   /* yc-quiet-v1 */
      // matches
      + (S.games.length ? '<div class="yq-cd"><h4>⚽ 오늘 치른 경기 <small>' + S.games.length + '경기 · 색 = 대회</small></h4><div class="yq-gcs-row" style="grid-template-columns:repeat(' + Math.max(3, Math.min(6, S.games.length)) + ',minmax(0,1fr))">' + S.games.slice(-6).map(function (g) { return gameCard(d, g, M); }).join('') + '</div></div>' : '')
      // star · rank · scenes
      + '<div class="yq-g3">'
      + '<div class="yq-cd yq-star"><h4>🌟 오늘의 선수</h4>' + (st ? '<div class="yq-stb">' + (Y.faceHtml ? Y.faceHtml(st.id, st.name, 'face lg', 'me') : '') + '<b>' + esc(cn(st.name)) + '</b><div class="yq-stn"><span><u>' + st.avg.toFixed(2) + '</u><small>평균 평점</small></span><span><u>' + st.n + '</u><small>경기</small></span><span><u>' + st.potm + '</u><small>MVP</small></span></div></div>' : '<p class="yq-empty">경기 리포트가 쌓이면 가장 잘한 선수가 나와요.</p>') + '</div>'
      + '<div class="yq-cd"><h4>📈 순위 흐름 <small>리그 경기마다 · 점 색 = 결과</small></h4>' + (rankSvg(S.ranks, S.games) || '<div class="yq-rk0">' + (S.pos1 ? '<b>' + S.pos1 + '<small>위</small></b>' : '') + '<span>리그 경기가 2개 이상이면 선으로 그려져요.</span></div>') + '</div>'
      + '<div class="yq-cd"><h4>⭐ 오늘의 장면 <small>알림함에서</small></h4>' + (hi.length ? hi.map(function (x) { return '<div class="yq-li"><i class="yq-lic">' + esc(x.ic) + '</i><span><b>' + esc(x.h) + '</b><small>' + esc(x.s) + '</small></span></div>'; }).join('') : '<p class="yq-empty">큰 소식 없이 지나갔어요.</p>') + '</div></div>'
      // next time
      + '<div class="yq-g2"><div class="yq-cd"><h4>📝 다음에 할 일 <small>감독 메모에 저장</small></h4>' + (todo.length ? todo.map(function (n) { return '<div class="yq-li"><i class="yq-lic">☐</i><span><b>' + esc(String(n.text).slice(0, 60)) + '</b></span></div>'; }).join('') : '') + sugHtml(d, todo) + '<form class="yq-add2" data-yqnote><input type="text" maxlength="200" placeholder="다음에 할 일 적기 (예: 캠벨 화요일 쉬게)"><button type="submit">추가</button></form></div>'
      + '<div class="yq-cd yq-nx"><h4>▶ 다음에 켜면</h4>' + (nx ? '<div class="yq-nxm" style="--cc:' + compCol(nx.comp) + '">' + logoImg(nx.logo, 'yq-gl') + '<span><small><i class="yq-cc">' + esc(compShort(nx.comp)) + '</i> ' + md(nx.date) + ' · ' + (nx.home ? '홈' : '원정') + '</small><b>vs ' + esc(nx.opp) + '</b></span>' + (Y.daysBetween && d.gameDate ? '<u>D-' + Math.max(0, Y.daysBetween(String(d.gameDate).slice(0, 10), nx.date)) + '</u>' : '') + '</div>' : '')
      + '<div class="yq-say"><b>지난번 여기까지</b> 대시보드 맨 위에 한 번 보여줘요' + (todo.length ? ' · 할 일 ' + todo.length + '개' : '') + '</div>'
      + '<label class="yq-ck"><input type="checkbox" data-yqsoff' + (sessOn() ? '' : ' checked') + '> FM을 끌 때 이 요약 안 보기</label></div></div></div>');
    document.body.appendChild(ov);
  }
  function sessOn() { try { return localStorage.getItem('yagobi.qol.sess') !== 'off'; } catch (e) { return true; } }
  function sessWatch() {
    // FM closed: the data reads keep failing for a while after a sitting where the game date moved on.
    var s = Y.state || {}, d = Q.d;
    // sess-back-v1 (블랙번 7/17: the summary FM's closing opened still covered the match prep after FM came back): once reads work again
    // the summary that opened by itself closes (Ctrl K '오늘 한 판 요약 보기' still opens it)
    if (SS.auto && (s.fails || 0) === 0) { SS.auto = false; var o9 = document.getElementById('yqSess'); if (o9) o9.remove(); }
    if (!d || !SS.start || SS.closeShown || !sessOn()) return;
    if ((s.fails || 0) >= 3) { SS.fails++; } else SS.fails = 0;
    if (SS.fails >= 3 && SS.start.gd && d.gameDate && d.gameDate !== SS.start.gd) { SS.closeShown = true; sessOpen(d, 'FM이 꺼져서 정리했어요'); SS.auto = !!document.getElementById('yqSess'); }
  }
  function resumeHtml(d) {
    if (Q.resumeGone) return '';
    /* resume-cid-v1 (PC 12-05 v5.25.4: Birmingham showed Brighton's line): the line belongs to the career that wrote it, is read again
       when the career changes, and an old line with no career on it (written before the split) is not shown */
    if (Q.resumeFor !== (d.career || d.club)) { Q.resumeFor = d.career || d.club; Q.resume = lget(ck(d, 'lastrun'), null); }
    var L = Q.resume; if (!L || !L.gd || L.cid !== (d.career || '') || (L.club && d.club && L.club !== d.club) || (d.gameDate && L.gd > d.gameDate)) return '';
    var n = L.next, todo = 0; try { todo = (Y.notes ? Y.notes.list(d) : []).filter(function (x) { return x && !x.done; }).length; } catch (e) { }
    // desk9-v1 ⑲ (복귀 브리핑): the players this career follows (★ 팔로우) — the scouting list the package wanted back on return
    var fw = []; try { var F = lget(ck(d, 'follow'), null); if (F && F.p) fw = Object.keys(F.p).map(function (k) { return F.p[k] && F.p[k].n; }).filter(Boolean); } catch (e) { }
    return '<div class="yq-resume"><b>▶ 지난번 여기까지</b><span>' + md(L.gd) + (L.pos ? ' · ' + L.pos + '위' : '') + (L.games ? ' · 그때 ' + L.games + '경기 치름' : '') + (n ? ' · 다음 ' + esc(n.opp) + ' ' + (n.home ? '홈' : '원정') + ' <i class="yq-cp">' + esc(compShort(n.comp)) + '</i>' : '') + (L.inj ? ' · 부상 ' + L.inj + '명' : '') + (todo ? ' · 할 일 ' + todo + '개' : '') + (fw.length ? ' · 보던 선수 ' + fw.slice(0, 2).map(function (x) { return esc(String(x).replace(/\s*\(.*$/, '')); }).join(' · ') + (fw.length > 2 ? ' 외 ' + (fw.length - 2) + '명' : '') : '') + '</span>' + (n ? '<button type="button" class="yq-go" data-yqgo="game">다음 경기 보기 ›</button>' : '') + '<button type="button" class="yq-x" data-yqresx aria-label="닫기">✕</button></div>';   // nf-act-v1: the line does something when opened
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
    if ((b = t.closest('[data-yqfil]'))) {
      var group = b.getAttribute('data-yqgroup');
      alFil = b.getAttribute('data-yqfil'); alToggle(true);
      if (group) {
        var target = document.querySelector(group === 'now' ? '#yqAl .yq-gn' : '#yqAl .yq-gp');
        if (target) {
          target.tabIndex = -1;
          target.focus({ preventScroll:true });
          target.scrollIntoView({ block:'start' });
        }
      }
      return;
    }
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
    if ((b = t.closest('[data-yqsug]'))) { var tx = b.getAttribute('data-yqsug'), sg = b.closest('.yq-sug'); try { if (Y.notes) Y.notes.add(d, tx); } catch (er) { } var row = document.createElement('div'); row.className = 'yq-li'; row.innerHTML = '<i class="yq-lic">☐</i><span><b>' + esc(tx) + '</b></span>'; sg.parentNode.insertBefore(row, sg); b.remove(); if (!sg.querySelector('button')) sg.remove(); return; }
    if (t.closest('[data-yqsx]') || (t.id === 'yqSess')) { var s0 = document.getElementById('yqSess'); if (s0) s0.remove(); return; }
    if ((b = t.closest('[data-yqsoff]'))) { try { localStorage.setItem('yagobi.qol.sess', b.checked ? 'off' : 'on'); } catch (er) { } return; }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target && e.target.closest && e.target.closest('[data-yqnote]'); if (!f) return; e.preventDefault();
    var i = f.querySelector('input'), d = Q.d; if (!i || !i.value.trim() || !d || !Y.notes) return;
    try { Y.notes.add(d, i.value.trim()); } catch (er) { } var row = document.createElement('div'); row.className = 'yq-li'; row.innerHTML = '<i class="yq-lic">☐</i><span><b>' + esc(i.value.trim()) + '</b></span>'; f.parentNode.insertBefore(row, f); i.value = '';
  });
  function typing(e) { var t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable); }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (AL.open) alToggle(false); nvMenu(false); var pk = document.getElementById('yqPick'); if (pk) pk.remove(); var ss = document.getElementById('yqSess'); if (ss) ss.remove(); }
    if (!e.altKey || e.ctrlKey || e.metaKey || typing(e)) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); nvGo(NV.i - 1); } else if (e.key === 'ArrowRight') { e.preventDefault(); nvGo(NV.i + 1); }
  });
  window.addEventListener('mouseup', function (e) { if (e.button === 3) { e.preventDefault(); nvGo(NV.i - 1); } else if (e.button === 4) { e.preventDefault(); nvGo(NV.i + 1); } });
  window.addEventListener('scroll', function () { NV.lastY = window.scrollY; }, { passive: true });
  window.addEventListener('yagobi:view', function () { setTimeout(function () { nvPush(); var v = Y.state && Y.state.view; markView(v); if (v === (document.body.classList.contains('v6') ? 'matches' : 'training')) schedLoad(); }, 0); });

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
      + '.yq-bell{position:relative}.yq-bell span{margin-left:4px}.yq-bell.on{border-color:rgba(var(--acc-rgb),.8)}.yq-bell .yq-n{position:absolute;top:-6px;right:-6px;min-width:17px;padding:0 5px;border-radius:9px;background:var(--uic1_13_2, #e5534b);color:#fff;font-size:10px;font-weight:800;line-height:17px;text-align:center}'
      + '.yq-nav{display:inline-flex;align-items:center;gap:4px;margin:0 2px;flex:none}.yq-nav button{width:30px;height:28px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-size:12px;cursor:pointer}.yq-nav button:disabled{opacity:.35;cursor:default}.yq-nav button:not(:disabled):hover{border-color:rgba(var(--acc-rgb),.7)}'
      + '.yq-pop{position:fixed;z-index:9000;background:var(--panel);border:1px solid var(--line);border-radius:12px;box-shadow:0 18px 44px rgba(0,0,0,.55);padding:12px 14px;color:var(--ink)}'
      + '#yqAl{width:min(480px,calc(100vw - 20px));max-height:min(980px,calc(100vh - 90px));display:flex;flex-direction:column}'
      + '.yq-hd{display:flex;align-items:center;gap:8px;margin-bottom:8px;min-width:0}.yq-hd b{font-size:14px;white-space:nowrap}.yq-hd small{color:var(--muted);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yq-hd .sp{flex:1}'
      + '.yq-sm{border:1px solid var(--line);background:var(--soft);color:var(--muted);font-size:12px;font-weight:700;padding:3px 10px;border-radius:7px;cursor:pointer;white-space:nowrap}.yq-sm:hover{color:var(--ink)}'
      + '.yq-x{border:0;background:none;color:var(--faint);font-size:14px;padding:2px 6px;border-radius:6px;cursor:pointer}.yq-x:hover{color:var(--ink);background:var(--soft)}'
      + '.yq-chips{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:6px}.yq-chips button{border:1px solid var(--line);background:var(--soft);color:var(--muted);font-size:12px;font-weight:700;padding:3px 9px;border-radius:7px;cursor:pointer}.yq-chips button.on{border-color:rgba(var(--acc-rgb),.8);color:var(--ink);background:rgba(var(--acc-rgb),.12)}'
      + '.yq-body{overflow:auto;min-height:0}.yq-sec{font-size:11px;font-weight:800;color:var(--faint);margin:9px 2px 3px;letter-spacing:.2px}.yq-sec.yq-gn{color:var(--bad, var(--uic0_15_1, #ff8a96))}.yq-sec.yq-gp{color:var(--warn, var(--uic3_18_1, #ffd36a))}.yq-sec.yq-gr{color:var(--acc2, var(--uic9_16_1, #9fc0ff));border-top:1px solid var(--hair);padding-top:8px}.yq-it i.yq-dot{width:8px;height:8px;border-radius:50%;flex:0 0 8px;margin:0 9px;background:var(--warn, var(--uic3_16_1, #f0b23c))}.yq-it i.yq-dot.lv-bad{background:var(--bad, var(--uic0_13_2, #e5566b))}'
      + '.yq-it{display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:0;border-bottom:1px solid var(--hair);background:none;color:var(--ink);padding:7px 4px;cursor:pointer;min-width:0}.yq-it:hover{background:var(--soft)}.yq-it.rd{opacity:.62}'
      + '.yq-it>i{font-style:normal;width:26px;height:26px;border-radius:7px;background:var(--soft);display:grid;place-items:center;flex:none;font-size:13px}.yq-it>span{display:flex;flex-direction:column;min-width:0;flex:1}.yq-it b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yq-it small{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.yq-it em{font-style:normal;font-size:11px;color:var(--faint);white-space:nowrap}.yq-it u{text-decoration:none;font-size:9.5px;font-weight:800;background:var(--uic1_13_2, #e5534b);color:#fff;border-radius:5px;padding:1px 5px}.yq-it.brief>i{background:rgba(var(--acc-rgb),.16)}.yq-it.cur{background:rgba(var(--acc-rgb),.12)}'
      + '.yq-empty{color:var(--muted);font-size:13px;padding:10px 4px}.yq-ft{font-size:11px;color:var(--faint);margin-top:8px;padding-top:8px;border-top:1px solid var(--hair)}'
      + '.yq-navm{width:340px;padding:8px}'
      + '#yq-top{display:flex;flex-direction:column;gap:10px;margin:0 0 14px}#yq-top:empty{display:none}'
      + '.yq-resume{display:flex;align-items:center;gap:10px;border:1px solid var(--line);border-left:3px solid rgba(var(--acc-rgb),.9);border-radius:10px;background:var(--panel);padding:7px 10px 7px 12px;font-size:13px;min-width:0}.yq-resume>b{white-space:nowrap;color:var(--acc)}.yq-resume>span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--muted)}body.v6 #view-now>.nf.nf-show .yq-resume>span,body.nf-open #view-now>.nf .yq-resume>span{white-space:normal;overflow:visible}.yq-resume .yq-go{flex:none;font-size:12px;font-weight:700;padding:3px 10px;border-radius:7px;border:1px solid rgba(var(--acc-rgb),.6);background:rgba(var(--acc-rgb),.12);color:var(--ink);cursor:pointer;white-space:nowrap}.yq-resume .yq-go:hover{background:rgba(var(--acc-rgb),.22)}'
      + '.yq-cp{font-style:normal;font-size:11px;font-weight:800;padding:0 5px;border-radius:4px;background:rgba(var(--uic9_13_2r, 79, 143, 247), .16);color:var(--uic9_16_1, #8fb6ff);margin-left:4px;white-space:nowrap}'
      + '.yq-pins-h{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--muted);margin:0 2px 6px}.yq-pins-h b{color:var(--ink)}.yq-pins-h small{color:var(--faint)}.yq-pins-h .yq-sm{margin-left:auto}'
      + '.yq-pg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}'
      + '.yq-pc{border:1px solid var(--line);background:var(--panel);border-radius:12px;padding:9px 12px;min-height:92px;display:flex;flex-direction:column;gap:5px;cursor:pointer;min-width:0;text-align:left;color:var(--ink)}.yq-pc:hover{border-color:rgba(var(--acc-rgb),.55)}'
      + '.yq-ph{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:750;color:var(--muted)}.yq-ph button{margin-left:auto;border:0;background:none;color:var(--faint);font-size:11px;cursor:pointer;opacity:0;padding:0 2px}.yq-pc:hover .yq-ph button{opacity:1}'
      + '.yq-pb{font-size:24px;font-weight:850;display:flex;align-items:baseline;gap:8px;min-width:0;line-height:1.15}.yq-pb small{font-size:12px;font-weight:600;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yq-pb b.up{color:var(--ok)}.yq-pb b.dn{color:var(--bad)}'
      + '.yq-bar{display:block;height:6px;border-radius:3px;background:var(--soft);overflow:hidden;font-style:normal}.yq-bar>i{display:block;height:100%;border-radius:3px}'
      + '.yq-fs{display:flex;gap:3px}.yq-f{font-style:normal;font-size:11px;font-weight:800;width:20px;height:18px;border-radius:4px;display:grid;place-items:center;color:var(--uin7, #06110b);background:var(--uin26, #8a93a0)}.yq-f.W{background:var(--ok)}.yq-f.L{background:var(--bad);color:#fff}'
      + '.yq-pl{display:flex;flex-direction:column;gap:3px;font-size:13px}.yq-pl span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yq-pl em{font-style:normal;color:var(--faint);margin-right:6px;font-size:12px}'
      + '.yq-pe{color:var(--faint);font-size:12px}.yq-pnew{border-style:dashed;align-items:center;justify-content:center;color:var(--muted);font-size:13px;background:none}.yq-pnew small{display:block;font-size:11px;color:var(--faint)}'
      + '.yq-pins0 .yq-add{width:100%;border:1px dashed var(--line);background:none;color:var(--muted);border-radius:10px;padding:7px 12px;font-size:13px;text-align:left;cursor:pointer}.yq-pins0 .yq-add small{color:var(--faint);margin-left:6px;font-size:12px}.yq-pins0 .yq-add:hover{color:var(--ink);border-color:rgba(var(--acc-rgb),.6)}'
      + '.yq-pick{width:min(560px,calc(100vw - 20px));max-height:calc(100vh - 20px);overflow:auto}.yq-pk{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.yq-pko{display:flex;align-items:center;gap:9px;border:1px solid var(--line);background:var(--soft);color:var(--ink);border-radius:9px;padding:7px 9px;text-align:left;cursor:pointer;min-width:0}.yq-pko.on{border-color:rgba(var(--acc-rgb),.8);background:rgba(var(--acc-rgb),.1)}'
      + '.yq-pko i{font-style:normal;font-size:16px}.yq-pko span{display:flex;flex-direction:column;min-width:0;flex:1}.yq-pko b{font-size:13px}.yq-pko small{font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yq-pko em{font-style:normal;font-size:11px;color:var(--faint);white-space:nowrap}'
      + '.yq-modal{position:fixed;inset:0;z-index:9100;background:rgba(var(--uin5r, 3, 5, 9), .72);display:flex;align-items:center;justify-content:center;padding:16px}'
      + '.yq-mbox{width:min(980px,100%);max-height:calc(100vh - 32px);overflow:auto;background:var(--bg2,var(--panel));border:1px solid var(--line);border-radius:16px;box-shadow:0 24px 60px rgba(0,0,0,.6);padding:16px 18px;display:flex;flex-direction:column;gap:12px}'
      + '.yq-kp{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.yq-kp>div{border:1px solid var(--line);background:var(--panel);border-radius:12px;padding:9px 13px}.yq-kp small{display:block;font-size:11px;color:var(--faint)}.yq-kp b{font-size:21px;font-weight:850}.yq-kp em{font-style:normal;font-size:12px;color:var(--muted);margin-left:6px}.yq-kp em.up{color:var(--ok)}.yq-kp em.dn{color:var(--bad)}'
      + '.yq-g2{display:grid;grid-template-columns:1.1fr 1fr;gap:12px}.yq-cd{border:1px solid var(--line);background:var(--panel);border-radius:12px;padding:10px 13px;min-width:0}.yq-cd h4{font-size:13px;margin:0 0 8px}.yq-cd h4 small{font-weight:500;color:var(--faint);margin-left:6px}'
      + '.yq-rk{width:100%;height:auto}.yq-rk line{stroke:var(--line)}.yq-rk text{fill:var(--faint);font-size:10px}.yq-rk polyline{fill:none;stroke:var(--acc);stroke-width:2.5}.yq-rk circle{fill:var(--acc)}'
      + '.yq-rs{display:flex;gap:5px;flex-wrap:wrap;margin-top:6px}.yq-r{font-size:12px;font-weight:700;border-radius:6px;padding:2px 7px;background:var(--uin26, #8a93a0);color:var(--uin7, #06110b);white-space:nowrap}.yq-r.W{background:var(--ok)}.yq-r.L{background:var(--bad);color:#fff}'
      + '.yq-li{display:flex;align-items:center;gap:9px;padding:6px 0;border-bottom:1px solid var(--hair);font-size:13px;min-width:0}.yq-li i{font-style:normal;flex:none}.yq-li span{display:flex;flex-direction:column;min-width:0}.yq-li b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yq-li small{color:var(--muted);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.yq-add2{display:flex;gap:6px;margin-top:8px}.yq-add2 input{flex:1;min-width:0;background:var(--soft);border:1px solid var(--line);border-radius:8px;color:var(--ink);padding:6px 9px;font-size:13px}.yq-add2 button{border:1px solid var(--line);background:var(--soft);color:var(--ink);border-radius:8px;padding:0 12px;font-size:13px;cursor:pointer}'
      + '.yq-say{border:1px solid rgba(var(--acc-rgb),.35);background:rgba(var(--acc-rgb),.07);border-radius:10px;padding:9px 11px;font-size:13px;line-height:1.5}.yq-say b{color:var(--acc);margin-right:4px}.yq-ck{display:flex;gap:6px;align-items:center;font-size:12px;color:var(--muted);margin-top:9px}'
      + '.yq-ss{width:min(1060px,100%);padding:0 0 16px;gap:12px;overflow:auto}.yq-ss>*{flex:none}.yq-ss>*:not(.yq-hero){margin:0 18px}'
      + '.yq-hero{position:relative;display:grid;grid-template-columns:auto auto minmax(0,1fr) auto;align-items:center;gap:16px;padding:22px 52px 22px 24px;border-radius:16px 16px 0 0;overflow:hidden;color:var(--uin38, #eef2ff);background:radial-gradient(1.5px 1.5px at 12% 30%,#fff9 50%,transparent 51%),radial-gradient(1px 1px at 28% 72%,#fff8 50%,transparent 51%),radial-gradient(1.5px 1.5px at 47% 18%,#fffa 50%,transparent 51%),radial-gradient(1px 1px at 63% 64%,#fff7 50%,transparent 51%),radial-gradient(1.2px 1.2px at 82% 24%,#fff9 50%,transparent 51%),radial-gradient(1px 1px at 92% 78%,#fff6 50%,transparent 51%),radial-gradient(120% 140% at 100% 0%,var(--uic10_7_1, #3b2a6b) 0%,transparent 55%),linear-gradient(120deg,var(--uin8, #0b1430) 0%,var(--uic9_5_0, #16224a) 55%,var(--uic10_6_1, #2a1f55) 100%)}'
      + '.yq-moon{position:absolute;right:-14px;top:-18px;width:150px;height:150px;opacity:.3;pointer-events:none}'
      + '.yq-hcr{width:64px;height:64px;object-fit:contain;filter:drop-shadow(0 4px 10px rgba(0,0,0,.45))}.yq-hcr.none{display:grid;place-items:center;font-style:normal;font-size:30px;border-radius:50%;background:rgba(255,255,255,.08)}'
      + '.yq-hw{display:flex;flex-direction:column;gap:2px;min-width:0}.yq-hw small{font-size:12px;color:var(--uin33, #b9c3e6);white-space:nowrap}.yq-hw b{font-size:21px;font-weight:850;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yq-hw span{font-size:13px;color:var(--uin36, #d5dcf5);font-variant-numeric:tabular-nums}.yq-hw em{font-style:normal;font-weight:800;color:var(--uic3_17_1, #f2c14e);margin-left:4px}'
      + '.yq-hh{display:flex;flex-direction:column;gap:6px;min-width:0;padding-left:16px;border-left:1px solid rgba(255,255,255,.14)}.yq-hh strong{font-size:24px;font-weight:850;letter-spacing:-.3px;white-space:nowrap}.yq-hh small{font-size:13px;color:var(--uin34, #c6cff0)}.yq-hh small b{color:#fff}.yq-hh em{font-style:normal;font-weight:800;margin-left:2px}.yq-hh em.up,.yq-kp em.up{color:var(--uic5_16_2, #4ade80)}.yq-hh em.dn,.yq-kp em.dn{color:var(--uic1_14_2, #f87171)}'
      + '.yq-dots{display:flex;gap:4px;flex-wrap:wrap}.yq-dot{width:12px;height:12px;border-radius:3px;background:var(--uin26, #8a93a0)}.yq-dot.W{background:var(--uic5_14_2, #22c55e)}.yq-dot.L{background:var(--uic1_13_2, #ef4444)}'
      + '.yq-grade{display:flex;align-items:center;gap:10px;padding:8px 14px 8px 8px;border-radius:14px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);position:relative;z-index:1}.yq-grade>b{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;font-size:24px;font-weight:900;color:var(--uin8, #0b1430);background:var(--uin35, #cbd5e1);box-shadow:0 0 0 3px rgba(255,255,255,.18)}'
      + '.yq-grade.s>b{background:linear-gradient(135deg,var(--uic3_18_1, #fde68a),var(--uic2_15_2, #f59e0b))}.yq-grade.a>b{background:linear-gradient(135deg,var(--uic5_19_1, #bbf7d0),var(--uic5_14_2, #22c55e))}.yq-grade.b>b{background:linear-gradient(135deg,var(--uin35, #bfdbfe),var(--uic9_12_2, #3b82f6));color:#fff}.yq-grade.c>b{background:linear-gradient(135deg,var(--uic2_18_0, #fed7aa),var(--uic2_14_2, #f97316))}.yq-grade.d>b{background:linear-gradient(135deg,var(--uin35, #fecaca),var(--uic1_13_2, #ef4444));color:#fff}.yq-grade.n>b{font-size:20px;background:rgba(255,255,255,.18)}'
      + '.yq-grade span{display:flex;flex-direction:column}.yq-grade strong{font-size:15px;white-space:nowrap}.yq-grade small{font-size:12px;color:var(--uin34, #c6cff0);white-space:nowrap}'
      + '.yq-hx{position:absolute;top:10px;right:10px;color:var(--uin34, #c6cff0);z-index:2}.yq-hx:hover{background:rgba(255,255,255,.12);color:#fff}'
      + '.yq-kp>div{position:relative;padding-left:52px}.yq-kp>div>i{position:absolute;left:12px;top:50%;transform:translateY(-50%);width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:var(--soft);font-style:normal;font-size:15px}.yq-kp b span{font-size:13px;margin-left:1px}.yq-kp em{display:block;margin-left:0}'
      + '.yq-coin::before{content:"";width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 35% 35%,var(--uic3_19_0, #fff4c2),var(--uic3_17_1, #f2c14e) 55%,var(--uic3_13_1, #b7860b));box-shadow:inset 0 0 0 1.5px var(--uic2_11_1, #a16207)}'
      + '.yq-gcs-row{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}'
      + '.yq-gc{position:relative;border:1px solid var(--line);border-top:3px solid var(--cc);border-radius:12px;background:var(--soft);padding:9px 11px 10px;display:flex;flex-direction:column;gap:7px;min-width:0;overflow:hidden}.yq-gc::after{content:"";position:absolute;inset:auto 0 0 0;height:3px;background:var(--uin26, #8a93a0)}.yq-gc.W::after{background:var(--ok)}.yq-gc.L::after{background:var(--bad)}'
      + '.yq-gct{display:flex;align-items:center;gap:6px;min-width:0}.yq-gct small{font-size:11px;color:var(--muted);white-space:nowrap}.yq-cc{font-style:normal;font-size:11px;font-weight:800;padding:0 6px;border-radius:5px;color:var(--cc);background:color-mix(in srgb,var(--cc) 18%,transparent);white-space:nowrap;max-width:90px;overflow:hidden;text-overflow:ellipsis}'
      + '.yq-gcm{display:flex;align-items:center;gap:7px;min-width:0}.yq-gcm b{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yq-gl.logo{width:26px;height:26px;flex:none;object-fit:contain}'
      + '.yq-gcs{display:flex;align-items:baseline;gap:8px}.yq-gcs strong{font-size:28px;font-weight:900;font-variant-numeric:tabular-nums;line-height:1}.yq-gcs strong i{font-style:normal;color:var(--faint);margin:0 3px;font-weight:600}.yq-gcs em{font-style:normal;font-size:12px;font-weight:800;padding:1px 7px;border-radius:6px;background:var(--uin26, #8a93a0);color:var(--uin7, #06110b)}.yq-gc.W .yq-gcs em{background:var(--ok)}.yq-gc.L .yq-gcs em{background:var(--bad);color:#fff}'
      + '.yq-gcp{display:flex;align-items:center;gap:7px;border-top:1px solid var(--hair);padding-top:7px;min-width:0}.yq-gcp .face{width:26px;height:26px;flex:none}.yq-gcp span{display:flex;flex-direction:column;min-width:0;flex:1}.yq-gcp small{font-size:11px;color:var(--faint)}.yq-gcp b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yq-gcp u{text-decoration:none;font-size:12px;font-weight:800;padding:1px 6px;border-radius:6px;background:rgba(var(--uic5_14_1r, 51, 194, 127), .16);color:var(--ok)}.yq-gcp.none small{font-size:11px}'
      + '.yq-g3{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.25fr) minmax(0,1fr);gap:12px}'
      + '.yq-stb{display:flex;flex-direction:column;align-items:center;gap:7px;text-align:center;padding:4px 0}.yq-stb .face{width:76px;height:76px;border-radius:50%;box-shadow:0 0 0 3px rgba(var(--uic3_17_1r, 242, 193, 78), .55),0 6px 18px rgba(0,0,0,.35)}.yq-stb>b{font-size:15px}.yq-stn{display:flex;gap:6px;width:100%}.yq-stn span{flex:1;display:flex;flex-direction:column;align-items:center;background:var(--soft);border-radius:9px;padding:5px 0}.yq-stn u{text-decoration:none;font-size:17px;font-weight:850}.yq-stn small{font-size:11px;color:var(--muted)}'
      + '.yq-rkv{font-size:11px;font-weight:800;fill:var(--muted);text-anchor:middle}.yq-rk0{display:flex;align-items:center;gap:14px;padding:10px 4px}.yq-rk0 b{font-size:40px;font-weight:900;line-height:1}.yq-rk0 b small{font-size:15px;margin-left:2px}.yq-rk0 span{font-size:13px;color:var(--muted)}'
      + '.yq-rk.up polyline{stroke:var(--ok)}.yq-rk.dn polyline{stroke:var(--bad)}.yq-rk.up stop{stop-color:var(--ok)}.yq-rk.dn stop{stop-color:var(--bad)}'
      + '.yq-sug{display:flex;flex-direction:column;gap:5px;margin-top:4px}.yq-sug>small{font-size:11px;color:var(--faint)}.yq-sug button{display:flex;align-items:center;gap:8px;text-align:left;border:1px dashed var(--line);background:none;color:var(--muted);border-radius:9px;padding:6px 10px;font-size:13px;cursor:pointer}.yq-sug button:hover{color:var(--ink);border-color:rgba(var(--acc-rgb),.6);border-style:solid}.yq-sug button em{font-style:normal;margin-left:auto;font-size:11px;color:var(--faint)}'
      + '.yq-lic{width:28px;height:28px;border-radius:8px;background:var(--soft);display:grid;place-items:center;font-size:14px}'
      + '.yq-nxm{display:flex;align-items:center;gap:10px;border:1px solid var(--line);border-left:3px solid var(--cc);border-radius:10px;background:var(--soft);padding:8px 11px;margin-bottom:8px}.yq-nxm .yq-gl.logo{width:34px;height:34px}.yq-nxm span{display:flex;flex-direction:column;flex:1;min-width:0}.yq-nxm small{font-size:12px;color:var(--muted)}.yq-nxm b{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yq-nxm u{text-decoration:none;font-size:13px;font-weight:850;padding:3px 9px;border-radius:8px;background:rgba(var(--acc-rgb),.15);color:var(--acc)}'
      + '@media (max-width:980px){.yq-hero{grid-template-columns:auto minmax(0,1fr);padding-right:44px}.yq-hh{grid-column:1/-1;border-left:0;padding-left:0}.yq-grade{grid-column:1/-1;justify-self:start}.yq-g3{grid-template-columns:1fr 1fr}.yq-star{grid-column:1/-1}}'
      + '@media (max-width:1760px){.yq-bell span{display:none}.yq-nav button{width:26px}}'
      + '@media (max-width:1880px){.top .verpill.wnbtn{display:none}}'
      + '@media (max-width:1180px){.yq-pg{grid-template-columns:repeat(2,minmax(0,1fr))}}'
      + '@media (max-width:760px){.yq-g2{grid-template-columns:1fr}.yq-kp{grid-template-columns:1fr 1fr}}';
    document.head.appendChild(c);
  }

  function tick(d) {
    if (!d || !d.club) return;
    if (AL.key !== ck(d, 'alarm')) pendingMini = true;
    Q.d = d; alLoad(d);
    if (pendingMini) { pendingMini = false; takeMini(d); }
    if (!Q.inited) {
      Q.inited = true; css(); Y.onNote = note; try { (Y.noteQ || []).splice(0).forEach(function (a) { note(a[0], a[1], a[2], a[3]); }); } catch (e) { }   /* al-one-v1 */ Q.resume = lget(ck(d, 'lastrun'), null); Q.resumeFor = d.career || d.club;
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
  Y.qol = { _ss: function () { return SS; }, paint: function () { try { bellPaint(); } catch (e) { } }, note: note, alarm: openAlarm, back: function () { nvGo(NV.i - 1); }, session: function () { if (Q.d) sessOpen(Q.d, ''); }, compShort: compShort, top: function () { return document.getElementById('yq-top'); } };
  Y.mods.qol = { tick: tick, resumeDrop: function () { Q.resume = null; try { topPaint(true); } catch (e) { } } };   // rb-hi-v1
})();
