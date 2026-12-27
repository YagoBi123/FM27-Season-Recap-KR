/* Yagobi — v5.22 꾸미기 상점 업그레이드 (jacob 2026-12-03 "조타조아", 시안 v3)
   👕 내 룩      : 평소 · 🔥 빅매치 · ✈️ 원정 세 벌을 저장해 두고 한 번에 갈아입기 (Alt+1/2/3). 빅매치 날엔 킥오프 전에 알아서 빅매치 룩.
   🐷 골 저금통  : 경기 뒤 정산 카드에서 찜 1순위까지 얼마나 찼는지 (자동으로 사지는 않아요).
   📖 도감       : 종류마다 모은 수, 다 모으면 칭호 (동 · 은 · 금 · 전설 리본). 전체 수집률 25/50/75/100% 칭호. Y코인 보너스는 없어요.
   🏆 각인       : 우승해야 살 수 있는 스코어보드 명판. 우승한 시즌이 한 줄씩 새겨져요. 평소엔 정지, 우리 골 때만 금빛 한 번.
   ↩ 50% 환불    : 산 것은 언제든 절반 돌려받기, 시즌마다 3번. 각인 · 비밀 · 시즌 트랙 · 도감 · 공짜로 받은 것은 빼요. 세트는 통째로.
   Everything here runs on clicks, the 2.5-second shop tick, or the settlement card: nothing draws per frame. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.shopx) return;
  var X = Y.shop && Y.shop.__x; if (!X) return;
  var esc = Y.esc, PER = X.CUR.per, OV = !!X.ov;
  var M = Y.mods.shopx = {};

  // ── catalogue additions ───────────────────────────────────
  // 🏆 각인: prices in Y코인 as shown (×PER raw). 신화 starts above 11,250.
  var ENGR = [['base', '각인 없음', 0, '·'], ['lg', '리그 우승 · 방패 명판', 25000, '🛡️', 'engr:lg'], ['cup', '컵 우승 · 리본 명판', 15000, '🎗️', 'engr:cup'], ['unb', '무패 시즌 · 백금 명판', 40000, '💠', 'engr:unb']];
  if (!X.cat('engr')) { X.SHOP.push({ cat: 'engr', name: '🏆 우승 각인', note: '우승해야 살 수 있어요 · 스코어보드 아래 명판에 우승한 시즌이 한 줄씩 새겨져요 · 평소엔 조용, 우리 골 때만 금빛 한 번', items: ENGR.map(function (x) { return [x[0], x[1], x[2] * PER, x[3], x[4]]; }) }); X.SECRET.engr = ['unb', '무패 시즌 · 백금 명판', '💠']; }
  // myth35-engr-v1 (Fable R-S2): the 신화-priced plates get the same −35% as every other 신화 item (they are added after that loop ran); the secret 무패 plate keeps its price like every secret item
  try { (X.cat('engr').items || []).forEach(function (it) { if (it[6] || !(it[2] > 11250000) || X.secret('engr', it[0])) return; it[6] = it[2]; it[2] = Math.round(it[2] * 0.65 / 10000) * 10000; }); } catch (e) { }
  // 📖 도감 칭호 (given, never sold): one per kind + the four collection steps
  var DEX_SKIP = { pfin: 1, q15: 1, scb: 1, ptdeco: 1, ptknit: 1, title: 1, engr: 1, gear: 1, boost: 1 };
  var DEX_NAME = { sbst: '방송국 사장', sb: '스코어보드 장인', goal: '세리머니 장인', chat: '채팅방 방장', nick: '닉네임 디자이너', alert: '후원 알림 장인', emote: '이모티콘 부자', mascot: '마스코트 부자', entry: '입장 연출가', flag: '깃발 수집가', horn: '응원단장', pitch: '그라운드 키퍼', bg: '배경 수집가', rt: '평점표 장인', crown: '왕관 수집가', flow: '흐름 그래프 장인', mom: 'MOM 연출가', q15: '15분 장인', bmi: '더비 연출가', cap: '자막 장인', frame: '액자 수집가', voice: '말투 수집가', speech: '연설가', gpack: '골 대사 장인', dth: '인테리어 감독', ltb: '순위표 장인', cframe: '카드 액자 장인', dbg: '덱 장인' };
  var DEX_STEP = [[25, 'dx25', '수집가 · 동', '🥉'], [50, 'dx50', '수집가 · 은', '🥈'], [75, 'dx75', '수집가 · 금', '🥇'], [100, 'dx100', '야고비 큐레이터', '👑']];
  function dexEligible(g, it) {
    var k = g.cat + '.' + it[0];
    if (!(it[2] > 0) || (X.hideIt || {})[k] || /^cap\.(l3|press)$/.test(k)) return false;
    if (/^s\d\d$/.test(it[0])) return !!Y.shop.__x3 && +it[0].slice(1) === Y.shop.__x3.yy();
    return !/^(trk|dex):/.test(it[4] || '');
  }
  function dexCats() { return X.SHOP.filter(function (g) {
    return !DEX_SKIP[g.cat] && !(X.retire || {})[g.cat] && !(X.hide || {})[g.cat] &&
      g.items.some(function (it) { return dexEligible(g, it); });
  }); }
  function dexTier(g) { var mx = 0; g.items.forEach(function (it) { mx = Math.max(mx, it[6] || it[2] || 0); });   /* myth35-v1: it[6] = the tier price before the 신화 cut */ var t = X.tier(mx)[1]; return t === 'm' ? 'lg' : t === 'l' ? 'gd' : t === 'e' || t === 'r' ? 'sv' : 'br'; }
  function dexRegister(s) { var tg = X.cat('title'); if (!tg) return; var add = function (id, nm, ic, req) { if (!X.item('title', id)) tg.items.push([id, nm, 0, ic, req]); };
    dexCats().forEach(function (g) { add('dx_' + g.cat, DEX_NAME[g.cat] || g.name.replace(/^\S+\s/, '') + ' 컬렉터', { br: '🟫', sv: '⬜', gd: '🟨', lg: '🎀' }[dexTier(g)], 'dex:' + g.cat); });
    DEX_STEP.forEach(function (x) { add(x[1], x[2], x[3], 'dex:' + x[1]); });
    // Old markers may refer to shelves that have left the catalogue.
    Object.keys(s && s.dex || {}).forEach(function (id) {
      if (!/^dx_[a-z0-9_]+$/.test(id) || !s.dex[id]) return;
      var c = id.slice(3), g = X.cat(c);
      add(id, DEX_NAME[c] || (g ? g.name : c) + ' 컬렉터', '🏅', 'dex:' + c);
    });
  }
  dexRegister();

  // ── state ─────────────────────────────────────────────────
  function S() { return X.shop(); }
  function save(s) { s.rev = Math.max(Date.now(), (+s.rev || 0) + 1); X.save(); }   // shop review 3: same rule as the set code, a refund never loses a same-ms merge
  function dat() { return Y.state && Y.state.data; }
  function seaKey() { var d = dat(); return String((d && d.season) || String((d && d.gameDate) || '').slice(0, 4) || '?'); }
  function toast(i, t, b) { try { Y.toast(i, t, b); } catch (e) { } }
  function qtoast(i, t, b) { if (!X.quiet) toast(i, t, b); }   // yc-quiet-v1: automatic shop notices wait in 클럽하우스
  function itemOk(c, id) { return id === 'base' || X.own(c, id); }

  // ══ 👕 내 룩 ══════════════════════════════════════════════
  var LOOK = [['n', '평소', '👕'], ['b', '빅매치', '🔥'], ['a', '원정', '✈️']];
  var AUTO = [['derby', '더비'], ['final', '결승 · 준결승'], ['stake', '우승 · 승격 · 강등 걸림'], ['top', '상위권 맞대결']];
  function looks() { var s = S(); if (!s) return null; var L = s.looks;
    if (!L || !L.L) { L = s.looks = { cur: 'n', L: { n: { eq: JSON.parse(JSON.stringify(s.eq || {})) }, b: null, a: null }, auto: { derby: 1, final: 1, stake: 1, top: 0 }, back: 1 }; save(s); }
    return L; }
  function lookN(k) { var L = looks(), o = L && L.L[k]; return o ? Object.keys(o.eq).filter(function (c) { return o.eq[c] && o.eq[c] !== 'base'; }).length : 0; }
  // Only an explicit save replaces a preset. Town, gear and extensions keep their own state.
  function lookSlot(c) { var g = X.cat(c); return g && !g.multi && !/^(ptdeco|ptknit|pfin|gear|boost)$/.test(c); }
  X.lookStore = function (s, L, k) {
    var eq = {};
    Object.keys(s.eq || {}).forEach(function (c) { if (lookSlot(c)) eq[c] = s.eq[c]; });
    L.L[k] = { eq: eq, at: Date.now() }; L.cur = k;
    L.tmp = 0;
    return true;
  };
  X.lookLoad = function (s, L, k) {
    var o = L.L[k]; if (!o || !o.eq) return false;
    var eq = Object.assign({}, s.eq);
    Object.keys(eq).forEach(function (c) { if (lookSlot(c)) eq[c] = 'base'; });
    Object.keys(o.eq).forEach(function (c) {
      if (lookSlot(c)) eq[c] = X.item(c, o.eq[c]) && itemOk(c, o.eq[c]) ? o.eq[c] : 'base';
    });
    if (eq.voice && eq.voice !== 'base' && (!s.eq.voice || s.eq.voice === 'base')) {
      try { s.shop2ToneBefore = JSON.parse(localStorage.getItem('yagobi.coach') || '{}').tone || ''; } catch (e) { s.shop2ToneBefore = ''; }
    }
    s.eq = eq; L.cur = k; delete s.shop2Detached; return true;
  };
  function lookSave(k) { var s = S(), L = looks(); if (!L) return; X.lookStore(s, L, k); save(s); }
  function lookWear(k, why) {
    var s = S(), L = looks(); if (!L) return false;
    var empty = !L.L[k];
    function write(store) {
      return empty ? X.lookStore(store, store.looks, k) : X.lookLoad(store, store.looks, k);
    }
    if (X.shop2Tx && s.ret4) { if (!X.shop2Tx(write, true)) return false; }
    else { if (!write(s)) return false; save(s); try { X.apply(); } catch (e) { } }
    if (X.isOpen()) X.draw();
    if (empty) toast('👕', '지금 차림을 저장했어요', '저장한 룩에서 다시 입을 수 있어요');
    else if (why) qtoast('🔥', why, LOOK.filter(function (x) { return x[0] === k; })[0][1] + ' 룩을 입었어요');
    return true;
  }
  function looksBar() {
    var L = looks(); if (!L) return '';
    var ch = LOOK.map(function (x, i) { var o = L.L[x[0]], n = lookN(x[0]); return '<button type="button" class="shx-lk' + (L.cur === x[0] ? ' on' : '') + (o ? '' : ' empty') + '" data-shxlook="' + x[0] + '" title="' + (o ? '이 룩으로 갈아입기' : '지금 차림을 이 룩으로 저장') + '">' + x[2] + ' ' + x[1] + '<small>' + (o ? n + '개' : '＋ 저장') + '</small><kbd>Alt ' + (i + 1) + '</kbd></button>'; }).join('');
    var au = AUTO.map(function (a) { return '<button type="button" class="shx-au' + (L.auto[a[0]] ? ' on' : '') + '" data-shxauto="' + a[0] + '">' + a[1] + '</button>'; }).join('');
    return '<div class="shx-looks"><span class="shx-lbl">👕 내 룩</span>' + ch + '<button type="button" class="shx-sv" data-shxsave="1" title="지금 입은 것을 「' + (LOOK.filter(function (x) { return x[0] === L.cur; })[0] || LOOK[0])[1] + '」 룩에 덮어써요">💾 지금 차림 저장</button>'
      + '<span class="shx-auto"><span>🔥 빅매치 룩 자동</span>' + au + '</span></div>';
  }
  function bigKind(d) {   // today's match only
    var b = null; try { b = Y.bigMatch ? Y.bigMatch(d) : null; } catch (e) { }
    var k = b && b.kind; if (!k) { try { var o = Y.bigMatchOf ? Y.bigMatchOf(d) : null; if (o && o.days === 0) k = /더비/.test(o.kind[1]) ? 'derby' : /결승/.test(o.kind[1]) ? 'final' : 'top'; } catch (e) { } }
    if (!k) return null; return k === 'derby' ? 'derby' : k === 'final' || k === 'semi' ? 'final' : k === 'title' || k === 'survival' || k === 'playoff' || k === 'euroko' ? 'stake' : 'top';
  }
  function matchId(d) { var m = d && d.liveMatch && d.liveMatch.match; if (m && (m.live || m.done)) return [m.date, m.home, m.away].join('|'); var g = d && (d.next || [])[0]; return g && String(g.date || '').slice(0, 10) === String(d.gameDate || '').slice(0, 10) ? [g.date, g.opp].join('|') : ''; }
  X.detachLooks = function (s) {
    var stamp = matchId(dat()).slice(0, 10);
    s.shop2Detached = stamp || '-';
  };
  function looksTick(d) {
    if (!d || (X.noPay && X.noPay())) return;
    var L = looks(), s = S(); if (!L) return;
    var m = d.liveMatch && d.liveMatch.match, id = matchId(d), k = id ? bigKind(d) : null;
    if (s.shop2Detached) {
      if (s.shop2Detached === 1) X.detachLooks(s);
      if (!id || (m && m.done) || id.slice(0, 10) === s.shop2Detached) return;
      L.tmp = 0; L.wornFor = ''; L.cur = '';
      delete s.shop2Detached; save(s);
    }
    if (id && k && L.auto[k] && L.L.b && L.cur !== 'b' && L.wornFor !== id && !(m && m.done)) { L.prev = L.cur; L.wornFor = id; L.tmp = 1; save(s); lookWear('b', { derby: '더비 데이', final: '결승 무대', stake: '운명의 한 판', top: '빅매치' }[k] + ' · 빅매치 룩'); return; }
    if (L.tmp && L.cur === 'b' && L.wornFor && L.wornFor !== id && !(m && m.live && !m.done)) { var pv = L.prev || 'n'; L.tmp = 0; L.wornFor = ''; save(s); if (L.back && L.L[pv]) lookWear(pv); }
  }
  if (!OV) document.addEventListener('keydown', function (e) { if (!e.altKey || e.ctrlKey || e.metaKey) return; var i = ['1', '2', '3'].indexOf(e.key); if (i < 0) return; var t = e.target; if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return; e.preventDefault(); var L = looks(); if (!L) return; L.tmp = 0; lookWear(LOOK[i][0], LOOK[i][1] + ' 룩'); });

  // ══ 🐷 골 저금통 ══════════════════════════════════════════
  function wishTop() { var s = S(), best = null; Object.keys(s.wish || {}).forEach(function (k) { var p = k.split('.'), it = X.item(p[0], p[1]); if (it && !X.own(p[0], p[1]) && (!best || it[2] < best[1][2])) best = [p[0], it]; }); return best; }
  function jarSvg(p0, p1, big) {
    var H = big ? 96 : 64, W = big ? 78 : 52, y = function (p) { return Math.round(H - 6 - (H - 20) * Math.max(0, Math.min(1, p))); };
    return '<svg class="shx-jar" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><defs><clipPath id="shxj' + W + '"><rect x="5" y="12" width="' + (W - 10) + '" height="' + (H - 16) + '" rx="' + (W / 5) + '"/></clipPath></defs>'
      + '<g clip-path="url(#shxj' + W + ')"><rect x="0" y="0" width="' + W + '" height="' + H + '" fill="#10151d"/><rect class="f0" x="0" y="' + y(p0) + '" width="' + W + '" height="' + H + '" fill="#b98a2a"/><rect class="f1" x="0" y="' + y(p1) + '" width="' + W + '" height="' + H + '" fill="url(#shxg)"/>'
      + '<line x1="0" x2="' + W + '" y1="' + y(p0) + '" y2="' + y(p0) + '" stroke="#0b0e13" stroke-dasharray="3 3" stroke-width="1.5"/></g>'
      + '<defs><linearGradient id="shxg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffe7a0"/><stop offset=".45" stop-color="#e2a92b"/><stop offset="1" stop-color="#9a6a1c"/></linearGradient></defs>'
      + '<rect x="5" y="12" width="' + (W - 10) + '" height="' + (H - 16) + '" rx="' + (W / 5) + '" fill="none" stroke="#4a566e" stroke-width="2"/><rect x="' + (W * 0.25) + '" y="4" width="' + (W * 0.5) + '" height="9" rx="3" fill="#262e3c" stroke="#4a566e" stroke-width="1.5"/></svg>';
  }
  function piggy(L, tot) {
    var b = wishTop(); if (!b) return '<div class="shx-pig none"><span>🐷</span><small>상점에서 ♡ 찜하면 경기마다 저금통이 차오르는 게 보여요</small></div>';
    var c = b[0], it = b[1], pr = Math.max(1, X.price(c, it[0])), w = X.wallet(), w0 = Math.max(0, w - (tot || 0)), p0 = w0 / pr, p1 = w / pr, pm = Math.max(1, X.perMatch()), left = Math.max(0, Math.ceil((pr - w) / pm));
    var full = w >= pr, nm = esc(it[1]);
    return '<div class="shx-pig' + (full ? ' full' : '') + '">' + jarSvg(p0, p1, false) + '<div class="shx-pgt"><small>🐷 저금통 · 💗 ' + nm + '</small><b>' + Math.min(100, Math.round(p1 * 100)) + '%' + (p1 > p0 ? ' <em>+' + Math.max(1, Math.round((p1 - p0) * 100)) + '%</em>' : '') + '</b>'
      + '<span>' + (full ? '🎉 가득 찼어요 · 지금 살 수 있어요' : '약 <b>' + left + '경기</b> 남음 · ' + X.wonN(pr - w) + ' 더') + '</span></div>'
      + (full ? '<button type="button" class="primary" data-shxopen="' + c + ':' + it[0] + '">사러 가기</button>' : '') + '</div>';
  }

  // ══ 📖 도감 ══════════════════════════════════════════════
  function dexCount(g) { var tot = 0, own = 0; g.items.forEach(function (it) {
    if (!dexEligible(g, it)) return;
    tot++; if (X.own(g.cat, it[0])) own++;
  }); return [own, tot]; }
  X.dexRows = function () {
    dexRegister(S());
    return dexCats().map(function (g) { return { cat: g.cat, name: g.name, count: dexCount(g) }; });
  };
  function dexAll() { var o = 0, t = 0; dexCats().forEach(function (g) { var k = dexCount(g); o += k[0]; t += k[1]; }); return [o, t]; }
  X.dexClaim = dexGive;
  function dexGive() {
    var s = S(); if (!s || OV || (X.noPay && X.noPay())) return;
    var rows = X.dexRows(), own = 0, total = 0, prizes = {};
    rows.forEach(function (r) {
      own += r.count[0]; total += r.count[1];
      if (r.count[1] && r.count[0] >= r.count[1]) prizes['dx_' + r.cat] = 1;
    });
    DEX_STEP.forEach(function (x) { if (total && own * 100 >= total * x[0]) prizes[x[1]] = 1; });
    Object.keys(s.dex || {}).forEach(function (id) { if (/^dx(_|25$|50$|75$|100$)/.test(id) && s.dex[id]) prizes[id] = 1; });
    var ids = Object.keys(prizes).filter(function (id) {
      return X.item('title', id) && (!(s.dex || {})[id] || !X.own('title', id));
    });
    if (!ids.length) return 0;
    function grant(store) {
      store.dex = store.dex || {};
      ids.forEach(function (id) {
        if (!X.item('title', id)) return;
        store.own['title.' + id] = 1;
        if (store.own['title.' + id] && !store.dex[id]) store.dex[id] = Date.now();
      });
      return true;
    }
    if (X.shop2Tx && s.ret4) { if (!X.shop2Tx(grant, false)) return false; }
    else if (X.bridge && X.bridge.store) { if (!X.bridge.store(grant)) return false; }
    else { grant(s); save(s); }
    ids.forEach(function (id) { var it = X.item('title', id);
      if (it && X.own('title', id)) qtoast('📖', '도감 완성', '칭호 「' + it[1] + '」를 받았어요');
    });
    return ids.length;
  }
  var PL = { br: 'br', sv: 'sv', gd: 'gd', lg: 'lg' };
  function plate(cls, txt, dim) { return '<span class="shx-pl ' + cls + (dim ? ' dim' : '') + '">' + esc(txt) + '</span>'; }
  function dexHtml() {
    var s = S(); if (!s) return ''; var A = dexAll(), pc = A[1] ? Math.round(A[0] / A[1] * 100) : 0, near = null;
    var head = '<div class="shx-dxh"><div><small>전체 수집</small><b>' + A[0] + '</b><span>/ ' + A[1] + '</span><i>' + pc + '%</i></div><div class="shx-ms"><u><i style="width:' + pc + '%"></i></u>'
      + DEX_STEP.map(function (x) { return '<span class="' + (pc >= x[0] ? 'ok' : '') + '" style="left:' + Math.min(97, x[0]) + '%"><b>' + x[3] + '</b><small>' + x[0] + '% · ' + x[2] + '</small></span>'; }).join('') + '</div></div>';
    var rows = dexCats().map(function (g) {
      var k = dexCount(g), done = k[1] && k[0] >= k[1], tr = dexTier(g), left = k[1] - k[0];
      if (!done && left > 0 && (!near || left < near[1])) near = [g, left];
      var th = g.items.filter(function (it) { return dexEligible(g, it); }).sort(function (a, b) { return a[2] - b[2]; }).map(function (it) { var own = X.own(g.cat, it[0]), sec = X.secret(g.cat, it[0]) && !X.secOpen(g.cat), t = X.tier(it[2])[1];
        return '<i class="' + (sec ? 'q' : own ? 'o t-' + t : 'x') + '" title="' + esc(sec ? '비밀 아이템' : it[1]) + '">' + (sec ? '?' : own ? esc(String(it[3] || '').slice(0, 2)) : '') + '</i>'; });
      var MAXT = 14, more = th.length > MAXT ? '<i class="more">+' + (th.length - MAXT) + '</i>' : '';
      return '<button type="button" class="shx-sh' + (done ? ' done' : '') + '" data-shcat="' + g.cat + '"><span class="nm"><b>' + esc(g.name) + '</b><small>' + k[0] + ' / ' + k[1] + (done ? ' · 완성' : '') + '</small></span><span class="th">' + th.slice(0, MAXT).join('') + more + '</span>'
        + '<span class="rw">' + plate(PL[tr], DEX_NAME[g.cat] || '컬렉터', !done) + (done ? '<em class="ok">받음</em>' : '<em>' + left + '개</em>') + '</span></button>';
    }).join('');
    var nearH = near ? '<div class="shx-near">🎯 가장 가까운 완성 · <b>' + esc(near[0].name) + '</b> ' + near[1] + '개 남음' + (function () { var need = 0; near[0].items.forEach(function (it) { if (dexEligible(near[0], it) && !X.own(near[0].cat, it[0])) need += X.price(near[0].cat, it[0]); }); return ' · 다 사려면 ' + X.wonN(need) + ' (' + (X.wait(need) || '지금 가능') + ')'; })() + '</div>' : '';
    var legend = '<div class="shx-leg"><span>칭호 모양</span>' + plate('br', '동 · 일반 위주') + plate('sv', '은 · 희귀~영웅') + plate('gd', '금 · 전설 포함') + plate('lg', '전설 리본 · 신화 포함') + '<small>받은 칭호는 🎖 감독 칭호에서 달 수 있어요 · Y코인 보너스는 없어요</small></div>';
    return '<section class="sh-g shx-dex">' + head + nearH + '<div class="shx-shelves">' + rows + '</div>' + legend + '</section>';
  }

  // ══ 🏆 각인 ══════════════════════════════════════════════
  function engr() { var s = S(); if (!s) return null; s.engr = s.engr || { lines: [], got: {} }; return s.engr; }
  function engrAdd(kind, comp, d) {
    var E = engr(); if (!E) return; var sea = String((d && d.season) || seaKey()), st = (d && d.status) || {};
    if (E.lines.some(function (l) { return l.s === sea && l.comp === comp; })) return;
    E.lines.unshift({ s: sea, comp: String(comp || ''), k: kind, pts: kind === 'cup' ? 0 : +st.points || 0, at: Date.now() });
    var first = !E.got[kind]; E.got[kind] = 1;
    if (kind === 'lg' && st.lost === 0) { E.got.unb = 1; }
    save(S()); engrVar();
    if (first && !OV) qtoast('🏆', '각인 아이템이 열렸어요', (kind === 'cup' ? '컵 우승 · 리본 명판' : '리그 우승 · 방패 명판') + ' · 상점 「⚽ 경기 화면」에서 살 수 있어요');
  }
  (function () { var o = Y.shop.trophy; if (typeof o !== 'function' || o.__x) return;
    Y.shop.trophy = function (name, comp) { var r = o.apply(this, arguments); try { var d = dat(), div = String((d && d.division) || ''), cs = String(comp || name || ''), lg = div && (cs.indexOf(div) >= 0 || div.indexOf(cs) >= 0 || /리그|League|Division|Championship|Liga|Serie|Bundesliga/i.test(cs) && !/컵|Cup|코파|코퍼|포칼|쿠프|타사|베커|왕배|황배|copa|coppa|pokal|coupe|ta[cç]a|beker|kupa|puchar|Trophy|Shield|Copa|Coppa|Pokal/i.test(cs)); engrAdd(lg ? 'lg' : 'cup', cs, d); } catch (e) { } return r; }; Y.shop.trophy.__x = 1; })();
  function engrLines() { var E = engr(); return E ? E.lines.slice(0, 3) : []; }
  function engrVar() { try { var L = engrLines(), t = L.map(function (l) { return l.s + '   ' + l.comp + ' · ' + (l.k === 'cup' ? '우승' : '우승') + (l.pts ? '   ' + l.pts + '점' : ''); }).join('\\A '); document.documentElement.style.setProperty('--ysk-engr', '"' + t.replace(/"/g, '') + '"'); document.documentElement.style.setProperty('--ysk-engrn', String(Math.max(1, L.length))); } catch (e) { } }
  function engrSample(id) {
    var L = engrLines(), ln = (L.length ? L : [{ s: '2028/29', comp: '리그 우승 예시', pts: 94 }]).slice(0, 2).map(function (l) { return '<i>' + esc(l.s) + ' · ' + esc(l.comp) + (l.pts ? ' · ' + l.pts + '점' : '') + '</i>'; }).join('');
    return '<span class="shx-es k-' + esc(id) + '"><span class="pl"><b>HOME</b><em>2–1</em><b>AWAY</b></span><span class="lns">' + ln + '</span></span>';
  }

  // ══ ↩ 50% 환불 ═══════════════════════════════════════════
  var RF_MAX = 3, RF_ASK = '';
  function rfState() { var s = S(); s.rfd = s.rfd || {}; if (s.rfd.sea !== seaKey()) { s.rfd = { sea: seaKey(), n: 0 }; } return s.rfd; }
  function rfInfo(c, id) {   // null = not refundable; else { v, keys, set }
    if (X.bridge && X.bridge.family(c, id)) {
      var a = Y.shop.shop2, r = a && a.refundInfo && a.refundInfo(c + '.' + id);
      return r ? { v: r.amount * PER, keys: r.keys, set: '' } : null;
    }
    if (/^(bcast|sprint|folio|orbit|manga|arcade|depart|najeon|jersey|alley|snack|bill|groovy|crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/.test(id) && c !== 'ovset' && !((S() || {}).own || {})[c + '.' + id]) return null;   // shop review 1: a piece that comes with a set has no refund of its own
    var s = S(), k = c + '.' + id, it = X.item(c, id); if (!s || !it || id === 'base' || !X.own(c, id) || c === 'engr' || c === 'title') return null;
    if (X.secret(c, id) || (it[4] && /^(trk|dex|engr):/.test(it[4])) || !(it[2] > 0)) return null;
    if (/^s\d\d$/.test(id)) { try { var Z3 = Y.shop.__x3; if (!Z3 || +id.slice(1) !== Z3.yy()) return null; } catch (e) { return null; } }   // a past season's edition can't be bought again → no refund
    var P = (s.paid || {})[k], keys = [k], v;
    if (P && !P[2] && !(+P[0] > 0)) return null;   // shop-tidy-v2b: a look given free (a folded look-alike) can't be sold back
    if (P && P[2]) { keys = Object.keys(s.paid).filter(function (x) { var q = s.paid[x]; return q && q[2] === P[2] && Math.abs(q[1] - P[1]) < 5000 && X.own(x.split('.')[0], x.split('.')[1]); }); v = keys.reduce(function (a, x) { return a + (s.paid[x][0] || 0); }, 0); }
    else v = P ? P[0] : (it[6] || it[2]);   // FIX-S1: no paid record → the price it was sold at before the 신화 cut
    return { v: Math.round(v / 2 / PER) * PER, keys: keys, set: P && P[2] ? P[2] : '' };
  }
  function refundHtml(c, id) {
    var R = rfInfo(c, id); if (!R) { var it = X.item(c, id); return it && it[2] > 0 && X.own(c, id) && id !== 'base' ? '<p class="shx-rfno">↩ 이 아이템은 환불할 수 없어요 <small>(각인 · 비밀 · 시즌 트랙 · 받은 아이템 · 지난 시즌 에디션)</small></p>' : ''; }
    var st = rfState(), left = RF_MAX - (st.n || 0), k = c + '.' + id, setNm = R.set ? ((X.sets.filter(function (x) { return x[0] === R.set; })[0] || [0, '세트'])[1]) : '';
    if (RF_ASK === k) return '<div class="shx-rf ask"><b>' + (setNm ? esc(setNm) + ' 전체(' + R.keys.length + '개)를' : '이 아이템을') + ' 환불할까요?</b><span>' + X.won(R.v) + ' 돌려받아요 (산 값의 50%) · 입고 있던 건 기본으로 돌아가요 · 이번 시즌 ' + (left - 1) + '번 남아요 · 다시 사면 원래 값</span><div><button type="button" class="ghost" data-shxrfno="1">그냥 둘게요</button><button type="button" class="primary shx-red" data-shxrfok="' + k + '">환불하기</button></div></div>';
    return '<div class="shx-rf"><span>↩ 50% 환불 <b>' + X.won(R.v) + '</b>' + (setNm ? '<small>' + esc(setNm) + '는 통째로</small>' : '') + '<small>이번 시즌 ' + Math.max(0, left) + ' / ' + RF_MAX + '번 남음</small></span><button type="button" class="ghost" data-shxrf="' + k + '"' + (left > 0 ? '' : ' disabled') + '>' + (left > 0 ? '환불' : '이번 시즌 끝') + '</button></div>';
  }
  function refundDo(k) {
    var a = Y.shop.shop2;
    if (a && a.refund) { if (a.refund(k)) { RF_ASK = ''; X.draw(); } return; }
    var p = k.split('.'), R = rfInfo(p[0], p[1]), s = S(), st = rfState(); if (!R || (st.n || 0) >= RF_MAX) return;
    s.spent = Math.max(0, (s.spent || 0) - R.v); R.keys.forEach(function (x) { var q = x.split('.'); delete s.own[x]; if (s.paid) delete s.paid[x]; if (s.eq[q[0]] === q[1]) s.eq[q[0]] = 'base'; });
    st.n = (st.n || 0) + 1; s.rlog = s.rlog || []; s.rlog.unshift({ k: k, v: R.v, at: Date.now(), n: R.keys.length }); if (s.rlog.length > 30) s.rlog.length = 30;
    save(s); RF_ASK = ''; try { X.apply(); } catch (e) { } X.draw(); toast('↩', '환불했어요', X.wonN(R.v) + ' Y코인을 돌려받았어요 · 이번 시즌 ' + (RF_MAX - st.n) + '번 남음');
  }

  // ── wiring ────────────────────────────────────────────────
  Y.shop.__ext = Object.assign(Y.shop.__ext || {}, {
    qrPaid: function (id) { try { var s = X.shop(), Q = s && s.qr, day = String(id || '').split('|')[0].slice(0, 10); if (!Q || !day) return false; for (var k in Q.done) if (k.slice(0, 10) === day && Q.done[k] > 0) return true; } catch (e) { } return false; },
    looks: looksBar, piggy: piggy, dex: dexHtml, refund: refundHtml, sample: engrSample,
    reqOk: function (r) { var s = S(); if (!s) return false; if (/^engr:/.test(r)) { var E = engr(); return !!(E && E.got[r.slice(5)]); } if (/^dex:/.test(r)) return !!(s.dex && s.dex[r.slice(4).replace(/^(?!dx)/, 'dx_')]); return false; },
    reqTxt: function (r) { if (/^engr:lg/.test(r)) return '리그 우승을 한 뒤'; if (/^engr:cup/.test(r)) return '컵 대회 우승을 한 뒤'; if (/^engr:unb/.test(r)) return '리그를 무패로 우승한 뒤'; if (/^dex:dx\d/.test(r)) return '꾸미기 도감 ' + r.replace(/\D/g, '') + '%를 모은 뒤'; return '도감에서 이 종류를 다 모은 뒤'; }
  });

  if (!OV) document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-shxlook],[data-shxsave],[data-shxauto],[data-shxrf],[data-shxrfok],[data-shxrfno],[data-shxopen]') : null; if (!t) return;
    e.preventDefault(); e.stopPropagation(); var L = looks(), s = S(); if (!s) return;
    if (t.hasAttribute('data-shxlook')) { if (L) L.tmp = 0; lookWear(t.getAttribute('data-shxlook')); X.draw(); return; }
    if (t.hasAttribute('data-shxsave')) { lookSave(L.cur || 'n'); toast('💾', '룩을 저장했어요', '지금 차림을 「' + (LOOK.filter(function (x) { return x[0] === L.cur; })[0] || LOOK[0])[1] + '」에 저장했어요'); X.draw(); return; }
    if (t.hasAttribute('data-shxauto')) { var a = t.getAttribute('data-shxauto'); L.auto[a] = L.auto[a] ? 0 : 1; save(s); X.draw(); return; }
    if (t.hasAttribute('data-shxrf')) { RF_ASK = t.getAttribute('data-shxrf'); X.draw(); return; }
    if (t.hasAttribute('data-shxrfno')) { RF_ASK = ''; X.draw(); return; }
    if (t.hasAttribute('data-shxrfok')) { refundDo(t.getAttribute('data-shxrfok')); return; }
    if (t.hasAttribute('data-shxopen')) { try { var st = document.getElementById('ysk-settle'); if (st) st.remove(); Y.shop.open(t.getAttribute('data-shxopen')); } catch (er) { } return; }
  }, true);
  var CSS = ''
    + '.shx-looks{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:6px 12px 8px;border-bottom:1px solid rgba(255,255,255,.06)}'
    + '.shx-lbl{font-size:12px;font-weight:800;color:var(--uin30, #a3acb8);margin-right:2px}'
    + '.shx-lk{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:var(--uin38, #e9edf2);font-weight:750;font-size:12.5px;cursor:pointer}'
    + '.shx-lk small{font-size:11px;color:var(--uin27, #8b95a3);font-weight:600}.shx-lk kbd{font-family:inherit;font-size:10px;color:var(--uin23, #6d7684);border:1px solid rgba(255,255,255,.12);border-radius:4px;padding:0 4px}'
    + '.shx-lk.on{border-color:rgba(var(--uic3_17_1r, 242, 193, 78), .6);background:rgba(var(--uic3_17_1r, 242, 193, 78), .1);box-shadow:0 0 0 1px rgba(var(--uic3_17_1r, 242, 193, 78), .2)}.shx-lk.empty{border-style:dashed;color:var(--uin30, #a3acb8)}'
    + '.shx-sv{padding:5px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.1);background:transparent;color:var(--uin30, #a3acb8);font-size:12px;font-weight:700;cursor:pointer}'
    + '.shx-auto{display:inline-flex;align-items:center;gap:4px;margin-left:auto;font-size:11.5px;color:var(--uin27, #8b95a3)}.shx-auto>span{margin-right:2px}'
    + '.shx-au{padding:3px 8px;border-radius:12px;border:1px solid rgba(255,255,255,.1);background:transparent;color:var(--uin23, #6d7684);font-size:11.5px;font-weight:700;cursor:pointer;text-decoration:line-through}'
    + '.shx-au.on{color:var(--uic3_17_1, #f2c14e);border-color:rgba(var(--uic3_17_1r, 242, 193, 78), .35);background:rgba(var(--uic3_17_1r, 242, 193, 78), .08);text-decoration:none}'
    + '.shx-pig{display:flex;align-items:center;gap:12px;margin:8px 0 2px;padding:8px 12px;border-radius:11px;background:linear-gradient(90deg,rgba(var(--uic3_17_1r, 242, 193, 78), .1),rgba(255,255,255,.02));border:1px solid rgba(var(--uic3_17_1r, 242, 193, 78), .28)}'
    + '.shx-pig.none{background:rgba(255,255,255,.03);border-color:rgba(255,255,255,.08);font-size:12px;color:var(--uin30, #a3acb8)}.shx-pig.none>span{font-size:20px}'
    + '.shx-pig.full{border-color:rgba(var(--uic3_17_1r, 242, 193, 78), .7)}.shx-jar{flex:none}.shx-jar .f1{animation:shxRise 1.2s cubic-bezier(.2,.7,.2,1) 1 both}@keyframes shxRise{from{transform:translateY(var(--rise,8px))}to{transform:none}}'
    + '.shx-pgt{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1}.shx-pgt small{font-size:11.5px;color:var(--uin30, #a3acb8);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.shx-pgt>b{font-size:20px;font-weight:900;color:var(--uic3_17_1, #f2c14e)}.shx-pgt>b em{font-style:normal;font-size:12px;padding:1px 6px;border-radius:6px;background:rgba(var(--uic3_17_1r, 242, 193, 78), .16);vertical-align:3px}.shx-pgt>span{font-size:12px;color:var(--uin34, #c9d1db)}'
    + '.shx-dex{display:flex;flex-direction:column;gap:10px}.shx-dxh{display:flex;align-items:center;gap:22px;padding:12px 16px 30px;border-radius:12px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08)}'
    + '.shx-dxh>div:first-child small{display:block;font-size:11.5px;color:var(--uin30, #a3acb8)}.shx-dxh>div:first-child b{font-size:26px;font-weight:900}.shx-dxh>div:first-child span{color:var(--uin30, #a3acb8);margin:0 6px 0 3px}.shx-dxh>div:first-child i{font-style:normal;font-size:11.5px;font-weight:800;color:var(--uic3_17_1, #f2c14e);background:rgba(var(--uic3_17_1r, 242, 193, 78), .14);padding:2px 7px;border-radius:6px}'
    + '.shx-ms{position:relative;flex:1;height:26px}.shx-ms u{position:absolute;left:0;right:0;top:10px;height:6px;border-radius:3px;background:rgba(255,255,255,.08);overflow:hidden}.shx-ms u i{display:block;height:100%;background:linear-gradient(90deg,var(--uic2_11_1, #9a6b3a),var(--uin34, #c9cdd3) 60%,var(--uic3_17_1, #f2c14e))}'
    + '.shx-ms>span{position:absolute;top:0;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center}.shx-ms>span b{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:12px;background:var(--uin9, #181c22);border:2px solid rgba(255,255,255,.12);filter:grayscale(1);opacity:.6}.shx-ms>span.ok b{filter:none;opacity:1;border-color:var(--uic2_13_1, #c08a52)}'
    + '.shx-ms>span small{position:absolute;top:30px;white-space:nowrap;font-size:10.5px;color:var(--uin30, #a3acb8)}'
    + '.shx-near{font-size:12.5px;color:var(--uin36, #d9dfe6);padding:8px 12px;border-radius:10px;border:1px solid rgba(var(--uic3_17_1r, 242, 193, 78), .35);background:rgba(var(--uic3_17_1r, 242, 193, 78), .06)}'
    + '.shx-shelves{display:flex;flex-direction:column;gap:6px}.shx-sh{display:grid;grid-template-columns:170px 1fr 200px;gap:12px;align-items:center;padding:8px 12px;border-radius:10px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08);color:inherit;text-align:left;cursor:pointer;font:inherit}'
    + '.shx-sh:hover{background:rgba(255,255,255,.05)}.shx-sh.done{border-color:rgba(var(--uic5_14_1r, 51, 194, 127), .45);background:linear-gradient(90deg,rgba(var(--uic5_14_1r, 51, 194, 127), .08),rgba(255,255,255,.02) 40%)}'
    + '.shx-sh .nm b{display:block;font-size:13px}.shx-sh .nm small{font-size:11.5px;color:var(--uin27, #8b95a3)}'
    + '.shx-sh .th{display:flex;gap:4px;overflow:hidden}.shx-sh .th i{width:30px;height:22px;border-radius:5px;flex:none;display:grid;place-items:center;font-style:normal;font-size:11px;border:1.5px solid transparent;background:var(--uin10, #1d2430)}'
    + '.shx-sh .th i.x{background:var(--uin8, #12161d);border:1.5px dashed var(--uin12, #2a313c)}.shx-sh .th i.q{background:var(--uin9, #1f1630);border:1.5px dashed var(--uic10_10_1, #6b4fa3);color:var(--uic10_14_2, #a77bf3);font-weight:900}.shx-sh .th i.more{width:auto;padding:0 6px;color:var(--uin30, #a3acb8);background:var(--uin12, #242b37)}'
    + '.shx-sh .th i.t-c{border-color:var(--uin27, #8b95a3)}.shx-sh .th i.t-r{border-color:var(--uic9_13_2, #4f8ff7)}.shx-sh .th i.t-e{border-color:var(--uic10_14_2, #a77bf3)}.shx-sh .th i.t-l{border-color:var(--uic3_17_1, #f2c14e)}.shx-sh .th i.t-m{border-color:var(--uic0_14_2, #ff5a8a)}'
    + '.shx-sh .rw{display:flex;justify-content:flex-end;align-items:center;gap:8px}.shx-sh .rw em{font-style:normal;font-size:11px;color:var(--uin23, #6d7684)}.shx-sh .rw em.ok{color:var(--uic5_14_1, #33c27f);font-weight:800}'
    + '.shx-pl{display:inline-flex;align-items:center;gap:5px;font-weight:800;font-size:11.5px;padding:4px 9px;white-space:nowrap}'
    + '.shx-pl.br{background:linear-gradient(180deg,var(--uin16, #5a3e26),var(--uin12, #3a2817));color:var(--uic2_17_0, #f0c99a);border:1px solid var(--uic2_10_0, #8a5f38);border-radius:4px}'
    + '.shx-pl.sv{background:linear-gradient(180deg,var(--uin17, #4a515c),var(--uin12, #2b3038));color:var(--uin38, #eef2f6);clip-path:polygon(7px 0,calc(100% - 7px) 0,100% 50%,calc(100% - 7px) 100%,7px 100%,0 50%);padding:4px 13px}'
    + '.shx-pl.gd{background:linear-gradient(180deg,var(--uic3_18_1, #f6d77d),var(--uic3_13_1, #b88a2b));color:var(--uin9, #2a1a00);border-radius:4px}.shx-pl.gd:before,.shx-pl.gd:after{content:"✦";font-size:8px;opacity:.7}'
    + '.shx-pl.lg{background:linear-gradient(90deg,var(--uic10_6_1, #3b1d5c),var(--uic11_8_1, #6a2f7a) 50%,var(--uic10_6_1, #3b1d5c));color:var(--uin38, #ffe3ff);border:1px solid var(--uic10_13_1, #b07ad6);border-radius:2px;padding:4px 14px}.shx-pl.dim{filter:grayscale(1);opacity:.45}'
    + '.shx-leg{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;color:var(--uin30, #a3acb8);padding:4px 2px}.shx-leg small{color:var(--uin23, #6d7684);margin-left:auto}'
    + '.shx-rf{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:8px;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08);font-size:12.5px}'
    + '.shx-rf>span{display:flex;flex-direction:column;gap:1px}.shx-rf small{color:var(--uin27, #8b95a3);font-size:11px}'
    + '.shx-rf.ask{flex-direction:column;align-items:stretch;border-color:rgba(var(--uic1_14_2r, 255, 90, 60), .4)}.shx-rf.ask>span{display:block;color:var(--uin34, #c9d1db);line-height:1.55}.shx-rf.ask>div{display:flex;justify-content:flex-end;gap:6px}.shx-red{background:var(--uic1_14_2, #ff5a3c)!important;color:#fff!important}'
    + '.shx-rfno{margin-top:8px;font-size:11.5px;color:var(--uin23, #6d7684)}'
    + '.shx-es{display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px;border-radius:9px;background:radial-gradient(80% 120% at 50% 0,var(--uin12, #3a2f18),var(--uin6, #0b0c10) 78%)}.shx-es .pl{display:flex;height:22px;border-radius:5px;overflow:hidden;box-shadow:0 0 0 1px var(--uic3_15_1, #c9a14a);font-size:10px;font-weight:800}'
    + '.shx-es .pl b{background:var(--uin8, #141722);color:var(--uic3_18_0, #f3e3b5);padding:0 6px;display:flex;align-items:center}.shx-es .pl em{font-style:normal;background:linear-gradient(180deg,var(--uic3_18_1, #fbe39a),var(--uic3_14_1, #c79531) 55%,var(--uic3_11_1, #8f6516));color:var(--uin9, #2a1a00);padding:0 7px;display:flex;align-items:center;font-size:12px;font-weight:900}'
    + '.shx-es .lns{display:flex;flex-direction:column;gap:2px;width:100%}.shx-es .lns i{font-style:normal;font-size:8.5px;letter-spacing:.6px;color:var(--uic3_16_1, #d8bf7d);border:1px solid var(--uic3_8_0, #5c4a22);border-radius:3px;padding:1px 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.shx-es.k-cup .pl em{background:linear-gradient(180deg,var(--uic3_18_1, #f6d77d),var(--uic3_13_1, #b88a2b))}.shx-es.k-unb{background:radial-gradient(80% 120% at 50% 0,var(--uin12, #28323c),var(--uin6, #0b0c10) 78%)}.shx-es.k-unb .pl{box-shadow:0 0 0 1px var(--uin36, #cfe3ef)}.shx-es.k-unb .pl em{background:linear-gradient(180deg,var(--uin39, #f2f8fc),var(--uin31, #9fb6c6));}';
  // 🏆 the engraving under the real scoreboard (야고비 경기 화면 + FM 위 패널): a plaque, still; gold passes once on our goal (mod-matchday adds .md-sw)
  var ECSS = 'body.ysw-engr .bx{position:relative;overflow:visible}'
    + 'body.ysw-engr .bx::after{content:var(--ysk-engr,"");position:absolute;left:50%;top:calc(100% + 4px);transform:translateX(-50%);white-space:pre;text-align:center;font:700 10.5px/1.55 inherit;letter-spacing:1.2px;color:#d8bf7d;padding:3px 12px;border:1px solid #6d5626;border-radius:4px;background:linear-gradient(90deg,rgba(20,16,8,.85),rgba(40,30,12,.92),rgba(20,16,8,.85));pointer-events:none;z-index:3}'
    + 'body.ysk-engr-cup .bx::after{border-color:#8a6d2a;color:#f0d68a}body.ysk-engr-unb .bx::after{border-color:#8fa6b6;color:#e4f0f8;background:linear-gradient(90deg,rgba(14,18,24,.85),rgba(30,40,50,.92),rgba(14,18,24,.85))}'
    + 'body.ysw-engr .bx .bx-d{position:relative;overflow:hidden}body.ysw-engr .md-sw .bx .bx-d::before{content:"";position:absolute;top:0;bottom:0;left:-60%;width:50%;background:linear-gradient(100deg,transparent,rgba(255,248,214,.85),transparent);animation:mdSweep .8s ease-out 1 both;animation-delay:var(--mdsw,0ms);pointer-events:none}'
    + '@keyframes mdSweep{to{left:120%}}';
  if (!document.getElementById('shx-css')) { var st = document.createElement('style'); st.id = 'shx-css'; st.textContent = (OV ? '' : CSS) + ECSS; document.head.appendChild(st); }
  engrVar();

  // ⚡ 즉결 (jacob 2026-12-03, decision "즉결도 30% 지급"): a competitive match sent to 즉결 never reaches the fan chat, so it
  // had no settlement at all. Once FM's date moves past it, a match from the results that the chat did not settle pays 30% of
  // its match money (by result and goals, no donations or result bonus) with a toast and a 영수증 line that says why.
  // The first run on a save only marks the day (no back pay); friendlies and an archived save pay nothing.
  var QR_PCT = 0.3;
  function qrTick(d) {
    var s = X.shop(); if (!d || !s || !X.econ || (X.noPay && X.noPay())) return; var R = d.recent || [], today = String(d.gameDate || '').slice(0, 10); if (!R.length || !today) return;
    var Q = s.qr; if (!Q) { Q = s.qr = { from: today, done: {} }; save(s); return; }
    var seen = {}, sea = String(d.season || '').slice(0, 9) || '시즌', ch = 0; (s.log || []).forEach(function (l) { if (l && l.day) seen[String(l.day).slice(0, 10)] = 1; });
    try { var FP = X.paid ? X.paid() : {}; Object.keys(FP).forEach(function (k) { seen[String(k).split('|')[0].slice(0, 10)] = 1; }); } catch (e) { }   // replay-v1: matches the chat settled on this save
    R.slice(0, 8).forEach(function (g) {
      var day = String(g && g.date || '').slice(0, 10), k = day + '|' + (g && g.opp); if (!day || day <= Q.from || day >= today || Q.done[k] != null) return;
      if ((window.YG && YG.isFriendlyComp ? YG.isFriendlyComp(g.comp) : /친선|friendl/i.test(String(g.comp || ''))) || seen[day]) { Q.done[k] = 0; ch = 1; return; }
      var E = X.econ(d, { comp: g.comp, live: false }), T = E && E.T || 0, res = g.res === 'W' ? 1.05 : g.res === 'L' ? 0.85 : 1, gl = 1 + 0.05 * Math.min(6, +g.gf || 0);
      var pay = Math.round(T * res * gl * QR_PCT / 1000) * 1000; Q.done[k] = pay; ch = 1; if (!(pay > 0)) return;
      if (X.quiet) { pay = Math.round(pay * (X.econK || 1) / 1000) * 1000; X.potAdd(s, sea, pay * 0.5); }   // coin-bal-v1: to the wallet like every match, 25% season bonus in the jar
      s.earned = (s.earned || 0) + pay; s.sea = s.sea || {}; s.sea[sea] = (s.sea[sea] || 0) + pay;
      s.log = s.log || []; s.log.unshift({ day: day, opp: g.opp, sc: (+g.gf || 0) + '-' + (+g.ga || 0), comp: '⚡ 즉결 · ' + String(g.comp || ''), don: 0, settle: pay, total: pay, qr: 1 }); if (s.log.length > 60) s.log.length = 60;
      var y = Math.round(pay / X.CUR.per).toLocaleString('ko-KR');
      toast('⚡', '즉결 경기 정산 +' + y + ' Y코인', 'vs ' + g.opp + ' ' + (+g.gf || 0) + '-' + (+g.ga || 0) + ' · 즉결이라 경기 코인의 30%만 받아요. 직접 보면 후원과 결과 보너스까지 다 받아요.');
    });
    var ks = Object.keys(Q.done); if (ks.length > 400) ks.sort().slice(0, ks.length - 120).forEach(function (x) { delete Q.done[x]; });
    if (ch) save(s);
  }
  M.qrTick = qrTick;
  M.tick = function (d) { if (OV) return; try { looksTick(d || dat()); } catch (e) { } try { dexGive(); } catch (e) { } try { qrTick(d || dat()); } catch (e) { } };
  // Reuse the room heartbeat. No private timer and no background grants while browsing.
  var lastPulse = 0;
  M.pulse = function (d) {
    if (OV || !d || d.archive || Date.now() - lastPulse < 2500) return;
    lastPulse = Date.now();
    if (X.isOpen()) return;
    M.tick(d);
  };
  try { if (X.isOpen()) X.draw(); } catch (e) { }
})();
