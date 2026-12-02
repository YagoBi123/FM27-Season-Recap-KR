#!/usr/bin/env python3
"""야고비 v5.20 menu (D안) + 컬렉션 links. Idempotent anchored patch.
usage: apply_menu.py <live dir>"""
import sys, os, re
D = sys.argv[1]
MARK = 'v520menu'
def rd(f): return open(os.path.join(D, f), encoding='utf-8').read()
def wr(f, s): open(os.path.join(D, f), 'w', encoding='utf-8', newline='').write(s)
def rep(s, old, new, f, count=1):
    n = s.count(old)
    if n != count: raise SystemExit('ANCHOR %s x%d (want %d): %r' % (f, n, count, old[:90]))
    return s.replace(old, new)

# ───────────── index.html ─────────────
f = 'index.html'; s = rd(f)
if MARK not in s:
    a = s.index('  <nav class="subs" id="subs" aria-label="LIVE 화면">'); b = s.index('</nav>', a) + len('</nav>')
    NAV = '''  <nav class="subs" id="subs" aria-label="LIVE 화면" data-v520menu="1">
    <p class="sub-group">매치데이</p>
    <button type="button" class="sub" data-view="now"><i>📊</i><span>대시보드</span><kbd>1</kbd></button>
    <button type="button" class="sub sub-game" data-view="game"><i>⚽</i><span>경기 중</span><kbd>G</kbd></button>
    <button type="button" class="sub" data-view="matches"><i>🗂️</i><span>경기 리포트</span><kbd>M</kbd></button>
    <button type="button" class="sub" data-view="predict"><i>🔮</i><span>시즌 전망</span><kbd>2</kbd></button>
    <p class="sub-group">선수단</p>
    <button type="button" class="sub" data-view="squad"><i>👥</i><span>스쿼드</span><kbd>3</kbd></button>
    <button type="button" class="sub" data-view="desk"><i>🩺</i><span>스쿼드 플랜</span><kbd>D</kbd></button>
    <button type="button" class="sub" data-view="training"><i>🏋️</i><span>훈련</span><kbd>T</kbd></button>
    <button type="button" class="sub" data-view="youth"><i>🌱</i><span>아카데미</span><kbd>Y</kbd></button>
    <p class="sub-group">영입</p>
    <button type="button" class="sub" data-view="scout"><i>🔭</i><span>스카우팅</span><kbd>S</kbd></button>
    <button type="button" class="sub" data-view="market"><i>💼</i><span>이적시장</span><kbd>6</kbd></button>
    <p class="sub-group">미디어</p>
    <button type="button" class="sub" data-view="story"><i>📰</i><span>뉴스룸</span><kbd>N</kbd></button>
    <button type="button" class="sub" data-view="fans"><i>📣</i><span>팬 광장</span><kbd>V</kbd></button>
    <button type="button" class="sub" data-view="diary"><i>📔</i><span>다이어리</span><kbd>9</kbd></button>
    <p class="sub-group">기록</p>
    <button type="button" class="sub" data-view="stats"><i>📈</i><span>기록</span><kbd>4</kbd></button>
    <button type="button" class="sub" data-view="trophy"><i>🏆</i><span>트로피룸</span><kbd>0</kbd></button>
    <button type="button" class="sub" data-view="recap"><i>🖼️</i><span>시즌 리캡</span><kbd>R</kbd></button>
    <p class="sub-group">컬렉션</p>
    <button type="button" class="sub" data-view="ach"><i>🏅</i><span>업적</span><kbd>7</kbd></button>
    <button type="button" class="sub" data-view="cards"><i>🎴</i><span>카드 앨범</span><kbd>C</kbd></button>
    <button type="button" class="sub" data-view="deck"><i>🃏</i><span>시즌 덱</span><kbd>K</kbd></button>
    <button type="button" class="sub sub-shop" data-view="shop"><i>🪙</i><span>Y코인 상점</span><kbd>8</kbd></button>
  </nav>'''
    s = s[:a] + NAV + s[b:]
    s = re.sub(r'<p class="side-tip">[^<]*</p>', '<p class="side-tip">숫자 0~9와 글자 키로 바로 이동 · <b>?</b> 단축키 보기 · ☆로 자주 쓰는 화면 고정</p>', s, count=1)
    a = s.index('<div class="side-tools">'); b = s.index('</div>', s.index('id="diagBtn"')) + len('</div>')
    old = s[a:b]
    def btn(id_):
        m = re.search(r'\s*<button[^>]*id="%s"[^>]*>.*?</button>' % id_, old, re.S)
        if not m: raise SystemExit('index: no button ' + id_)
        return m.group(0).strip()
    menu = btn('menuBtn').replace('메뉴 꾸미기', '메뉴 커스텀')
    TOOLS = ('<div class="side-tools" data-v520menu="1">\n  ' + menu + '\n  ' + btn('achPopBtn') + '\n  ' + btn('notiBtn')
        + '\n  <button type="button" class="soundbtn tools-tg" id="toolsBtn" aria-expanded="false" title="기록 백업 · 플러그인 점검 · 버그·제안 보내기"><i>🔧</i><span>도구</span><b class="tools-dot" hidden></b></button>'
        + '\n  <div class="side-more" id="sideMore" hidden>\n    ' + btn('backupBtn') + '\n    ' + btn('plugBtn') + '\n    ' + btn('diagBtn')
        + '\n    <button type="button" class="soundbtn" id="shopBtn" hidden></button>\n  </div>\n  </div>')
    s = s[:a] + TOOLS + s[b:]
    s = rep(s, '  <section class="view" id="view-ach"></section>\n', '  <section class="view" id="view-ach"></section>\n  <section class="view" id="view-yach"></section>\n', f)
    wr(f, s); print('index.html patched')
else: print('index.html already')

# ───────────── app.js ─────────────
f = 'app.js'; s = rd(f)
if MARK not in s:
    HUB = r'''
  // ══ v520menu (메뉴 D안 · 2026-12-02): six groups in the sidebar; screens that belong together share a tab row on top
  // (#hubbar) instead of each having its own menu item. A tab may be another view ('records') or another view's tab
  // ('desk@ledger'). The sidebar marks the group's own item while any of its tabs is on show.
  var HUBS = { now: [['now', '📊 대시보드'], ['lab', '🧪 데이터 카드']], stats: [['stats', '📈 선수 기록'], ['records', '🏟️ 팀 기록 · 수상']],
    story: [['story', '📰 신문 · 칼럼'], ['club', '🎙️ 기자회견 · 이주의 팀']], market: [['market', '💼 이적 현황'], ['desk@ledger', '📒 영입 성적표'], ['desk@loan', '🔄 임대 리포트']],
    ach: [['ach', '🏅 시즌 업적'], ['yach', '🪙 Y코인 업적'], ['trophy@wall', '🎖️ 업적 벽']] };
  function hubCur(view) { view = view || state.view; if (view === 'desk' && (state.dkTab === 'ledger' || state.dkTab === 'loan')) return 'desk@' + state.dkTab; if (view === 'trophy' && state.trTab === 'wall') return 'trophy@wall'; return view; }
  function hubOf(view) { var cur = hubCur(view), hit = null; Object.keys(HUBS).forEach(function (h) { if (HUBS[h].some(function (x) { return x[0] === cur; })) hit = h; }); return hit; }
  function navMark(view) { var h = hubOf(view) || view; [].forEach.call(document.querySelectorAll('#subs .sub'), function (b) { b.classList.toggle('on', b.getAttribute('data-view') === h); }); }
  // A tab of a hub, or the sidebar: 'desk@ledger' opens 스쿼드 플랜's tab under 이적시장; the plain items leave those tabs.
  function navGo(key) {
    var p = String(key || '').split('@'), v = p[0], t = p[1] || '', redraw = false;
    if (v === 'desk') { var dk = t || (state.dkTab === 'ledger' || state.dkTab === 'loan' ? 'room' : state.dkTab); if (dk !== state.dkTab) { state.dkTab = dk; redraw = true; } }
    if (v === 'trophy') { var tr = t || (state.trTab === 'wall' ? 'room' : state.trTab); if (tr !== state.trTab) { state.trTab = tr; redraw = true; } }
    if (v === 'cards' && t) { state.cardTab = t; redraw = true; }
    if (state.mode !== 'live') setMode('live', true);
    state.userChose = true; showView(v);
    if (redraw && state.data) { try { ({ desk: renderDesk, trophy: renderTrophy, cards: renderCards })[v](state.data); balanceCols($('view-' + v)); } catch (e) { } navMark(v); try { hubSync(); } catch (e) { } }
    window.scrollTo(0, 0);
  }
  function hubSync() {
    var bar = $('hubbar');
    if (!bar) { var ct = document.querySelector('.content'), first = ct && ct.querySelector('.view'); if (!ct || !first) return; bar = document.createElement('div'); bar.id = 'hubbar'; bar.className = 'hubbar'; bar.hidden = true; first.parentNode.insertBefore(bar, first); }
    var h = state.mode === 'live' ? hubOf(state.view) : null, cur = hubCur();
    if (!h) { bar.hidden = true; bar.innerHTML = ''; hubBadge(); return; }
    var html = '<div class="hb-tabs">' + HUBS[h].map(function (x) { return '<button type="button" data-hub="' + x[0] + '" class="' + (x[0] === cur ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
    if (h === 'now') html += hubChips();
    if (bar._h !== html) { bar.innerHTML = html; bar._h = html; }
    bar.hidden = false; hubBadge();
  }
  // 대시보드 chips: wallet · the nearest coin achievement · how full the card 도감 is (each opens its screen)
  function hubChips() {
    var out = [], Sh = window.YG && window.YG.shop;
    try { if (Sh && Sh.wallet) out.push('<button type="button" class="hb-chip coin" data-hub="shop" title="Y코인 상점 열기"><i class="ycn"></i><b>' + num(Sh.wallet()) + '</b><small>Y코인</small></button>'); } catch (e) { }
    try { var n = Sh && Sh.nextAch && Sh.nextAch(); if (n) out.push('<button type="button" class="hb-chip" data-hub="yach" title="' + esc(n.name + ' · ' + n.tier) + '"><span>' + n.icon + '</span><b>' + esc(n.name) + '</b><small>' + esc(n.left) + ' 남음</small></button>'); } catch (e) { }
    try { var c = collectInfo(); if (c.types) out.push('<button type="button" class="hb-chip" data-hub="cards@dex" title="카드 도감 ' + c.got + ' / ' + c.types + '종"><span>📖</span><b>도감 ' + c.dex + '%</b><small>' + c.got + ' / ' + c.types + '종</small></button>'); } catch (e) { }
    return out.length ? '<div class="hb-chips">' + out.join('') + '</div>' : '';
  }
  // A dot on 업적 for coin achievements not looked at yet.
  function hubBadge() { try { var b = document.querySelector('#subs .sub[data-view="ach"]'), Sh = window.YG && window.YG.shop, n = Sh && Sh.achFresh ? Sh.achFresh() : 0; if (!b) return; var dot = b.querySelector('.nv-new'); if (n && state.view !== 'yach') { if (!dot) { dot = document.createElement('b'); dot.className = 'nv-new'; b.insertBefore(dot, b.querySelector('kbd')); } dot.textContent = n > 9 ? '9+' : n; } else if (dot) dot.remove(); } catch (e) { } }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-hub]') : null;
    if (b) { var k = b.getAttribute('data-hub'); if (k === 'shop') navShop(); else navGo(k); return; }
    if (e.target.closest && e.target.closest('[data-dktab],[data-trtab],[data-cdtab]')) setTimeout(function () { try { navMark(state.view); hubSync(); } catch (er) { } }, 0);
    var tg = e.target.closest ? e.target.closest('#toolsBtn') : null;
    if (tg) { var m = $('sideMore'); if (m) { m.hidden = !m.hidden; tg.setAttribute('aria-expanded', m.hidden ? 'false' : 'true'); tg.classList.toggle('on', !m.hidden); } }
  });
  setInterval(function () { try { var bar = $('hubbar'); if (bar && !bar.hidden && state.view === 'now') hubSync(); else hubBadge(); var pd = document.querySelector('#plugBtn .plug-dot'), td = document.querySelector('#toolsBtn .tools-dot'); if (pd && td) td.hidden = pd.hidden; } catch (e) { } }, 5000);
  function navShop() { loadMod('fanchat', function () { try { window.YG.shop.open(''); } catch (e) { toast('🛍', '상점을 열지 못했어요', '야고비를 다시 켜 보세요'); } }); }
  // Y코인 업적 (the coin achievements, kept by the fan-chat module) as a 야고비 screen
  function renderYach(d) {
    var v = $('view-yach'); if (!v) return;
    if (state.view !== 'yach') { state.dirty = state.dirty || {}; state.dirty.yach = true; return; }
    var Sh = window.YG && window.YG.shop;
    if (!Sh || !Sh.achPage) { v.innerHTML = '<div class="card"><p class="empty">Y코인 업적을 불러오는 중이에요…</p></div>'; loadMod('fanchat', function () { try { if (state.view === 'yach') renderYach(state.data); } catch (e) { } }); return; }
    var html = '<div class="card yach-card">' + Sh.achPage() + '</div>';
    if (v._yh !== html) { v.innerHTML = html; v._yh = html; }
    hubBadge();
  }
  // 🎬 명장면 cards (fan-chat cards) inside 카드 앨범
  function hlCardsHtml() {
    var Sh = window.YG && window.YG.shop;
    if (!Sh || !Sh.cardsPage) { loadMod('fanchat', function () { try { if (state.view === 'cards' && state.data) renderCards(state.data); } catch (e) { } }); return '<div class="card"><p class="empty">명장면 카드를 불러오는 중이에요…</p></div>'; }
    return '<div class="card hl-cards"><h3>🎬 명장면 카드<small>경기 중 큰 순간이 카드로 남아요 · 카드에 올리면 뒷면에 그때 팬 채팅</small></h3>' + Sh.cardsPage() + '</div>';
  }
  // What other parts (the fan-chat module's achievements and settlement card) need from the card album and the deck.
  function collectInfo(day) {
    var d = state.data; if (!d) return { dex: 0, got: 0, types: 0, deck: 0 };
    var S = cardsAll(d), mine = S.list.filter(function (c) { return c.club === d.club; }), types = {};
    mine.forEach(function (c) { types[c.t] = 1; });
    var got = Object.keys(types).filter(function (t) { return CARD_ORDER.indexOf(t) >= 0; }).length, all = CARD_ORDER.length;
    var best = 0, G = { D: 1, C: 2, B: 3, A: 4, S: 5 };
    try { deckAll(d).hall.forEach(function (h) { best = Math.max(best, G[h.grade] || 0); }); var B = deckBuild(d, S); best = Math.max(best, G[B.grade] || 0); } catch (e) { }
    var r = { dex: all ? Math.floor(got * 100 / all) : 0, got: got, types: all, deck: best };
    // a card album born today (first run on an old save) dates every card today: those are not 'new' for the match
    if (day) r.cards = !mine.some(function (c) { var x = String(c.date || '').slice(0, 10); return x && x < day; }) ? [] : mine.filter(function (c) { return c.t !== 'base' && String(c.date || '').slice(0, 10) === day; }).map(function (c) { var T = CARD_T[c.t] || CARD_T.base; return { icon: T.icon, name: T.ko, who: c.n }; });
    return r;
  }
'''
    s = rep(s, '  function showView(view) {\n', HUB + '  function showView(view) {\n    if (view === \'shop\') { navShop(); return; }\n', f)
    s = rep(s, "    [].forEach.call(document.querySelectorAll('#subs .sub'), function (b) { b.classList.toggle('on', b.getAttribute('data-view') === view); });\n    if (view === 'recap')",
            "    navMark(view);\n    if (view === 'recap')", f)
    s = rep(s, "    try { navFold(true); } catch (e) { }\n  }\n", "    try { navFold(true); } catch (e) { }\n    try { hubSync(); } catch (e) { }\n  }\n", f)
    s = rep(s, "['ach', renderAch, '업적을'],", "['ach', renderAch, '업적을'], ['yach', renderYach, 'Y코인 업적을'],", f)
    # sidebar + keys go through navGo (leaves a hub tab of another group)
    s = rep(s, "b.onclick = function () { state.userChose = true; showView(b.getAttribute('data-view')); window.scrollTo(0, 0); };", "b.onclick = function () { var v = b.getAttribute('data-view'); if (v === 'shop') return navShop(); navGo(v); };", f)
    s = rep(s, "    if (hit) { if (state.mode !== 'live') setMode('live', true); state.userChose = true; showView(hit.getAttribute('data-view')); }\n  });",
            "    if (hit) { e.preventDefault(); var hv = hit.getAttribute('data-view'); if (hv === 'shop') return navShop(); navGo(hv); }\n  });", f)
    # 스쿼드 플랜: 영입 성적 · 임대 리포트 now live under 이적시장
    old = "html += '<div class=\"seg cd-tabs\">' + [['room', '🚨 상황실'], ['check', '🩺 스쿼드 진단'], ['alert', '⏰ 계약 · 세대교체'], ['value', '💷 주급 · 방출 후보'], ['mins', '⏱️ 출전 시간'], ['ledger', '📒 영입 성적'], ['loan', '🔄 임대 리포트']].map("
    s = rep(s, old, "if (tab !== 'ledger' && tab !== 'loan') html += '<div class=\"seg cd-tabs\">' + [['room', '🚨 상황실'], ['check', '🩺 스쿼드 진단'], ['alert', '⏰ 계약 · 세대교체'], ['value', '💷 주급 · 방출 후보'], ['mins', '⏱️ 출전 시간']].map(", f)
    # 트로피룸: 업적 벽 moved to 업적
    s = rep(s, "<button type=\"button\" data-trtab=\"wall\" class=\"' + (state.trTab === 'wall' ? 'on' : '') + '\">🎖️ 업적 벽</button>", "", f)
    s = rep(s, "    var trTabs = '<div class=\"segs ch-tabs\">", "    var trTabs = state.trTab === 'wall' ? '' : '<div class=\"segs ch-tabs\">", f)
    # 카드 앨범: 🎬 명장면 tab
    s = rep(s, "[['album', '📒 이번 시즌 앨범'], ['special', '✨ 스페셜 카드'], ['players', '👥 선수별'], ['dex', '📖 카드 도감']]", "[['album', '📒 이번 시즌 앨범'], ['special', '✨ 스페셜 카드'], ['players', '👥 선수별'], ['dex', '📖 카드 도감'], ['hl', '🎬 명장면']]", f)
    s = rep(s, "    if (tab === 'album') {\n", "    if (tab === 'hl') { html += hlCardsHtml(); } else if (tab === 'album') {\n", f)
    # trophy → coin achievement + legendary 명장면 card; deck hall → hidden achievement
    s = rep(s, "      if (popOn('trophy')) celebrate({ kicker: '트로피 획득'", "      try { if (window.YG.shop && window.YG.shop.trophy) window.YG.shop.trophy(name, parts[0]); else loadMod('fanchat', function () { try { window.YG.shop.trophy(name, parts[0]); } catch (e) { } }); } catch (e) { }\n      if (popOn('trophy')) celebrate({ kicker: '트로피 획득'", f)
    s = rep(s, "    try { toast('🏛️', '명예의 전당에 올랐어요'", "    try { loadMod('fanchat', function () { try { window.YG.shop.hidden('hall'); } catch (e) { } }); } catch (e) { }\n    try { toast('🏛️', '명예의 전당에 올랐어요'", f)
    s = rep(s, "'즐길 거리': '🎴',", "'즐길 거리': '🎴', '매치데이': '🏟️', '미디어': '📰', '컬렉션': '🎁',", f)
    s = rep(s, "  window.YG.coachAv = function (c) {", "  window.YG.collect = collectInfo; window.YG.navGo = navGo; // v520menu\n  window.YG.coachAv = function (c) {", f)
    wr(f, s); print('app.js patched')
else: print('app.js already')

# ───────────── mod-fanchat.js ─────────────
f = 'mod-fanchat.js'; s = rd(f)
if MARK not in s:
    s = rep(s, "    ['card', '🃏', '카드 수집가', '모은 팬 카드', [1, 5, 15, 30, 60], '장']\n  ];",
            "    ['card', '🃏', '카드 수집가', '모은 팬 카드', [1, 5, 15, 30, 60], '장'],\n    ['dex', '📖', '카드 도감', '선수 카드 도감', [10, 25, 45, 70, 90], '%'],   // v520menu: the card album pays through the same steps\n    ['deck', '🃏', '덱 마스터', '시즌 덱 최고 등급 (D·C·B·A·S)', [1, 2, 3, 4, 5], '단계']\n  ];", f)
    s = rep(s, "    ['nil', '😴', '노잼 축구', '0-0으로 비기기', 300]\n  ];",
            "    ['nil', '😴', '노잼 축구', '0-0으로 비기기', 300],\n    ['trophy', '🏆', '트로피를 들다', '대회에서 우승하기', 3000],\n    ['hall', '🏛️', '명예의 전당', '시즌 덱이 명예의 전당에 오르기', 1500]\n  ];", f)
    s = rep(s, "    if (k === 'shop') return Object.keys(s.own || {}).length;\n",
            "    if (k === 'shop') return Object.keys(s.own || {}).length;\n    if (k === 'dex' || k === 'deck') { try { var ci = Y.collect && Y.collect(); return ci ? ci[k] || 0 : 0; } catch (e) { return 0; } }\n", f)
    # card and deck skins in the shop (final Y prices on the tier lines, like the widget skins)
    s = rep(s, "  var SETS = [", """  // v520menu: 카드 테두리 (a glow around every player card) and 덱 배경 (behind the season deck)
  [{ cat: 'cframe', name: '🎴 카드 테두리', note: '카드 앨범 · 시즌 덱의 선수 카드 둘레 빛 (카드 등급 색은 그대로)', items: [['base', '없음', 0, '🎴'], ['silver', '실버 라인', 2000, '🥈'], ['holo', '홀로그램', 6000, '🌈'], ['neon', '네온', 6000, '💡'], ['gold', '24K 골드', 18000, '🥇'], ['galaxy', '은하수', 45000, '🌌']] },
   { cat: 'dbg', name: '🃏 덱 배경', note: '시즌 덱 화면 뒤 배경', items: [['base', '기본', 0, '🃏'], ['grass', '잔디', 1800, '🌱'], ['tunnel', '선수 입장 터널', 5000, '🚇'], ['night', '경기장 야경', 8000, '🏟️'], ['tifo', '대형 티포', 20000, '🚩'], ['gold', '황금 전당', 60000, '🏛️']] }
  ].forEach(function (g) { g.items.forEach(function (it) { it[2] = it[2] * 100; }); WIDGET_CATS.push(g.cat); SHOP.push(g); });
  var SETS = [""", f)
    # settlement card: new achievements and cards of that match, and a way into 컬렉션
    s = rep(s, "      + '<div class=\"yst-t\"><span>이번 경기 합계</span>", "      + setColl(L)\n      + '<div class=\"yst-t\"><span>이번 경기 합계</span>", f)
    s = rep(s, "  function setShow(on) {", r"""  function setColl(L) {
    try {
      var s = shop(), A = s.ach || {}, day = String(L.id || '').split('|')[0].slice(0, 10), t0 = L.at - 4 * 3600000, t1 = L.at + 20 * 60000, inW = function (t) { return t > 0 && t >= t0 && t <= t1; }, ach = [];
      ACH.forEach(function (a) { for (var t = 1; t <= 5; t++) if (inW((A.got || {})[a[0] + '.' + t])) ach.push(a[1] + ' ' + a[2] + ' ' + ACH_T[t][1]); });
      ACH_H.concat(ACH_X).forEach(function (h) { if (inW((A.hid || {})[h[0]])) ach.push(h[1] + ' ' + h[2]); });
      var fc = (s.cards || []).filter(function (c) { return c.day === day; }).map(function (c) { return c.icon + ' ' + c.title; });
      var pc = []; try { var ci = Y.collect && Y.collect(day); pc = ((ci && ci.cards) || []).map(function (c) { return c.icon + ' ' + c.who + ' · ' + c.name; }); } catch (e) { }
      var cards = fc.concat(pc); if (!ach.length && !cards.length) return '';
      var chips = function (L2) { return L2.slice(0, 4).map(function (x) { return '<i>' + esc(x) + '</i>'; }).join('') + (L2.length > 4 ? '<i>+' + (L2.length - 4) + '</i>' : ''); };
      return '<div class="yst-col">' + (ach.length ? '<div><span>🏅 새 업적 <b>' + ach.length + '</b></span>' + chips(ach) + '</div>' : '') + (cards.length ? '<div><span>🎴 새 카드 <b>' + cards.length + '</b></span>' + chips(cards) + '</div>' : '')
        + '<button type="button" class="yst-go" data-ystx="1" data-hub="' + (cards.length ? 'cards' : 'yach') + '">🎁 컬렉션에서 보기 ›</button></div>';
    } catch (e) { return ''; }
  }
  function setShow(on) {""", f)
    s = rep(s, "  var SH_CSS2 = '#ysk-settle{", r"""  var SH_CSS3 = '.yst-col{margin:8px 0 2px;padding:9px 10px;border-radius:11px;background:rgba(255,215,106,.07);border:1px solid rgba(255,215,106,.22)}.yst-col>div{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin-bottom:5px}.yst-col span{font-size:12px;font-weight:800;margin-right:2px}.yst-col span b{color:#ffd76a}'
    + '.yst-col i{font-style:normal;font-size:11px;font-weight:700;padding:2px 7px;border-radius:8px;background:rgba(255,255,255,.07);white-space:nowrap;max-width:190px;overflow:hidden;text-overflow:ellipsis}.yst-go{width:100%;margin-top:2px;padding:6px;border-radius:8px;border:1px solid rgba(255,215,106,.45);background:transparent;color:#ffd76a;font:inherit;font-size:12px;font-weight:800;cursor:pointer}'
    + '.fcd-grid{display:flex;flex-wrap:wrap;gap:10px}.yach-card .sh-g.ach{margin:0}'
    + 'body.ysk-cframe-silver .ycard{box-shadow:0 0 0 2px #cfd6e2,0 0 10px rgba(207,214,226,.35)}body.ysk-cframe-holo .ycard{box-shadow:0 0 0 2px transparent,0 0 0 3px #a78bfa,0 0 14px rgba(56,189,248,.5),0 0 22px rgba(244,114,182,.3)}'
    + 'body.ysk-cframe-neon .ycard{box-shadow:0 0 0 2px #22d3ee,0 0 12px #22d3ee,0 0 24px rgba(34,211,238,.35)}body.ysk-cframe-gold .ycard{box-shadow:0 0 0 2px #f5c84b,0 0 0 4px rgba(120,80,10,.8),0 0 18px rgba(245,200,75,.5)}'
    + 'body.ysk-cframe-galaxy .ycard{box-shadow:0 0 0 2px #c4b5fd,0 0 16px rgba(139,92,246,.6),0 0 30px rgba(59,130,246,.35)}'
    + 'body[class*="ysk-dbg-"]:not(.ysk-dbg-base) #view-deck{border-radius:16px;padding:12px;background-size:cover}body.ysk-dbg-grass #view-deck{background:repeating-linear-gradient(90deg,rgba(34,120,60,.28) 0 60px,rgba(30,100,50,.18) 60px 120px)}'
    + 'body.ysk-dbg-tunnel #view-deck{background:radial-gradient(ellipse at 50% 0%,rgba(255,255,255,.14),transparent 55%),linear-gradient(180deg,#1b2333,#0b0f18)}body.ysk-dbg-night #view-deck{background:radial-gradient(circle at 15% 0%,rgba(255,240,200,.22),transparent 30%),radial-gradient(circle at 85% 0%,rgba(255,240,200,.22),transparent 30%),linear-gradient(180deg,#0b1a2e,#07210f)}'
    + 'body.ysk-dbg-tifo #view-deck{background:linear-gradient(135deg,rgba(var(--acc-rgb,37,99,235),.35),transparent 40%),repeating-linear-gradient(45deg,rgba(255,255,255,.05) 0 14px,transparent 14px 28px),#0d1222}body.ysk-dbg-gold #view-deck{background:radial-gradient(ellipse at 50% -10%,rgba(255,215,106,.35),transparent 60%),linear-gradient(180deg,#2a1d06,#0f0b04)}';
  var SH_CSS2 = '#ysk-settle{""", f)
    s = rep(s, "st.textContent = SH_CSS2 + (IS_OV ? '' : AL_MAIN_CSS);", "st.textContent = SH_CSS2 + SH_CSS3 + (IS_OV ? '' : AL_MAIN_CSS);", f)
    s = rep(s, "    var s = shop(); if (!s) return; achSt(); var A = s.ach, n = 0, GOT = [];\n", "    var s = shop(); if (!s) return; achSt(); var A = s.ach, n = 0, GOT = []; fcV520();\n", f)
    s = rep(s, "fcd-ft\"><span>vs ' + esc(c.opp) + ' · ' + esc(c.sc) + '</span>", "fcd-ft\"><span>' + (c.opp ? 'vs ' + esc(c.opp) + ' · ' + esc(c.sc) : '🏆 트로피') + '</span>", f)
    # API for the 야고비 screens
    s = rep(s, "  Y.mods.fanchat = { tick:", r"""  // v520menu: the coin achievements and 명장면 cards on 야고비's own screens (업적 · 카드 앨범 · 대시보드)
  function fcEnsure() { try { if (!FC && Y.state && Y.state.data) fcLoad(Y.state.data); } catch (e) { } try { return !!shop(); } catch (e) { return false; } }
  function fcV520() { var s = shop(); if (!s) return; achSt(); var A = s.ach; if (A.v520 || !A.init) return; A.v520 = 1;   // new steps already passed on an old career are marked, not paid (no flood)
    ACH.forEach(function (a) { if (a[0] !== 'dex' && a[0] !== 'deck') return; var lv = achLevel(a); for (var t = 1; t <= lv; t++) if (!A.got[a[0] + '.' + t]) A.got[a[0] + '.' + t] = -1; }); fcSave(true); }
  function cardPut(kind, icon, title, sub) { var s = shop(); if (!s) return; if (C) return cardAdd(kind, icon, title, sub); s.cards = s.cards || [];
    var c = { no: (s.cardN = (s.cardN || 0) + 1), kind: kind, icon: icon, title: title, sub: sub || '', quote: '', opp: '', sc: '', min: 0, day: String((Y.state && Y.state.data && Y.state.data.gameDate) || '').slice(0, 10), lines: [] };
    s.cards.unshift(c); if (s.cards.length > 80) s.cards.length = 80; achAdd('card', 1); fcSave(true); }
  Y.shop.achPage = function () { if (!fcEnsure()) return '<p class="empty">Y코인 업적을 읽는 중이에요.</p>'; try { fcV520(); achCheck(); } catch (e) { } return achHtml(); };
  Y.shop.achFresh = function () { try { var s = fcEnsure() && shop(); return s && s.ach ? s.ach.fresh || 0 : 0; } catch (e) { return 0; } };
  Y.shop.nextAch = function () { if (!fcEnsure()) return null; var best = null;
    ACH.forEach(function (a) { var lv = achLevel(a); if (lv >= 5) return; var m = a[0] === 'coin' ? 100 : 1, v = achVal(a[0]), nx = a[4][lv] * m, pv = lv ? a[4][lv - 1] * m : 0, p = (v - pv) / Math.max(1, nx - pv);
      if (!best || p > best.p) best = { p: p, icon: a[1], name: a[2], tier: ACH_T[lv + 1][0], left: a[0] === 'coin' ? wonT(nx - v) : achFmt(a, Math.max(1, Math.ceil((nx - v) / m))) }; });
    return best; };
  Y.shop.cardsPage = function () { if (!fcEnsure()) return ''; var L = shop().cards || []; if (!L.length) return cardsStrip(); return '<div class="fcd-grid">' + L.map(function (c) { return cardHtml(c); }).join('') + '</div>'; };
  Y.shop.hidden = function (k) { if (fcEnsure()) achHidden(k); };
  Y.shop.trophy = function (name, comp) { if (!fcEnsure()) return; var s = shop(); s.trc = s.trc || {}; var key = String(comp || '') + '|' + name; if (s.trc[key]) return; s.trc[key] = Date.now(); cardPut('leg', '🏆', String(name || '우승') + ' 우승', String(comp || '') + ' · 트로피룸에 진열'); achHidden('trophy'); fcSave(true); };
  Y.mods.fanchat = { tick:""", f)
    wr(f, s); print('mod-fanchat.js patched')
else: print('mod-fanchat.js already')

# ───────────── app.css ─────────────
f = 'app.css'; s = rd(f)
if MARK not in s:
    s += r'''
/* v520menu (메뉴 D안): hub tab row, dashboard chips, the tools fold, Y코인 업적 screen */
.hubbar { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin: 0 0 12px; }
.hubbar[hidden] { display: none; }
.hb-tabs { display: inline-flex; gap: 4px; padding: 4px; border-radius: 12px; background: var(--panel); border: 1px solid var(--line); }
.hb-tabs button { padding: 7px 14px; border: 0; border-radius: 9px; background: transparent; color: var(--muted); font: inherit; font-size: 13px; font-weight: 800; cursor: pointer; white-space: nowrap; }
.hb-tabs button:hover { color: var(--ink); background: rgba(127,127,127,.08); }
.hb-tabs button.on { background: var(--acc); color: var(--on-acc); }
.hb-chips { display: flex; gap: 6px; margin-left: auto; flex-wrap: wrap; }
.hb-chip { display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px; border-radius: 10px; border: 1px solid var(--line); background: var(--panel); color: var(--ink); font: inherit; font-size: 12.5px; cursor: pointer; white-space: nowrap; }
.hb-chip:hover { border-color: rgba(var(--acc-rgb), .5); }
.hb-chip b { font-weight: 900; }
.hb-chip small { color: var(--muted); font-size: 11px; font-weight: 600; }
.hb-chip.coin b { color: #d99a06; }
#subs .sub .nv-new { margin-left: auto; margin-right: 4px; min-width: 17px; height: 17px; padding: 0 4px; border-radius: 9px; background: #ef4444; color: #fff; font-size: 10px; font-weight: 900; line-height: 17px; text-align: center; }
.side-tools[data-v520menu] { grid-template-columns: 1fr 1fr !important; }
.side-tools[data-v520menu] > .soundbtn { grid-column: auto !important; }
.side-tools[data-v520menu] .side-more .soundbtn { grid-column: auto !important; }
.side-tools .tools-tg { position: relative; }
.side-tools .tools-tg.on { color: var(--ink); border-color: rgba(var(--acc-rgb), .45); }
.side-tools .tools-dot { position: absolute; top: 4px; right: 6px; width: 7px; height: 7px; border-radius: 50%; background: #f59e0b; }
.side-tools .side-more { grid-column: 1 / -1; display: grid; grid-template-columns: 1fr; gap: 5px; }
.side-tools .side-more[hidden] { display: none; }
.side-tools .side-more #shopBtn { display: none; }
.yach-card { padding: 14px 16px; }
.yach-card .ach-r { background: rgba(127,127,127,.06); }
.hl-cards { display: block; }
.hl-cards .fcd-grid { margin-top: 10px; }
'''
    wr(f, s); print('app.css patched')
else: print('app.css already')
