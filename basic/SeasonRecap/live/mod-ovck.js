/* mod-ovck.js — ov-ck-v1 (jacob 12-13 13:49 KST "경기화면에 체크리스트처럼 오버레이 키고끄고할수있는거 만들까" → card 'A + B 둘 다' 13:53 KST;
 * GitHub #145 '경기 중 기능 한 번에 다 끄기').
 * One checklist of what 야고비 puts over FM, two places:
 *   B  매치센터 (경기 중): the 👁 button at the right of the room tabs opens it under the button.
 *   A  FM 위: a small '👁 오버레이 4/6' button next to FM's score box (Yagobi.exe '?overlay=1&ck=1'); pressed, the list opens under it.
 * Every row is the SAME saved switch as 설정 › 경기 중 (app.js YG.ovck: yagobi.overlay on · cap · gslive · pp · goal · gstrip · gsq, yagobi.fjmode).
 * 전부 끄기 keeps what was on; 다시 켜기 brings exactly that back. A row under the mouse lights up its window on FM for a moment.
 * Weight: loaded on the first press in 매치센터, or when the FM button first shows; nothing runs while it is closed (the FM button redraws
 * only when its text changes). Fixed size, no animation but opacity. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.ovck)) return;
  var esc = Y.esc || function (s) { return String(s == null ? '' : s); };
  var K = function () { return Y.ovck; };
  // [key, icon, name, what it is] — 늘 떠 있는 것 / 골 · 큰 순간에만 / 보는 방식
  var G = [
    ['늘 떠 있는 것', [['on', '💬', '팬 채팅', '팬들의 응원과 반응'], ['cap', '🗨️', '비서 자막', '비서 한마디'], ['gslive', '📈', '위쪽 정보창', '순위 · 흐름 카드'], ['pp', '📋', '선수 기록 판', '평점 · 체력 표']]],
    ['골 · 큰 순간에만', [['goal', '🎆', '골 연출 (GOAL!)', '우리 골 순간'], ['gstrip', '⚽', '골 순간 띠', '골 때 위쪽 한 줄']]],
    ['보는 방식', [['fj', '📺', '방송 패널 카드', '득점 · MOM 카드'], ['gsq', '🤫', '큰 순간만 보기', '골 · 퇴장 때만']]]
  ];
  // ov-ck-v2 (jacob 12-13 14:07 KST '거기 모든 오버레이들 관련 친절하게'): ⚙ on a row opens that window's own choices (one row open at a time).
  // [option, label, [[value, text]…]] — app.js YG.ovck.cur/opt write the same keys as 설정 › 경기 중
  var SZ = [['s', '작게'], ['m', '보통'], ['l', '크게']];
  var DET = {
    on: ['경기 숫자 줄은 팬 채팅 위에 점유율 · 슈팅을 표시해요', [['strip', '경기 숫자 줄', [['off', '꺼짐'], ['on', '켜짐']]], ['pl.chat', '자리', [['br', '오른쪽 아래'], ['tr', '오른쪽 위'], ['tl', '왼쪽 위'], ['free:0.8250:0.3000', '오른쪽 가운데'], ['free:0.0100:0.3000', '왼쪽 가운데']]], ['ovn', '채팅 줄', [['10', '적게'], ['17', '보통'], ['24', '많이']]], ['sz.chat', '크기', SZ]]],
    cap: ['비서가 경기 상황을 한마디씩 말해 줘요', [['capst', '비서 모양', [['pin', '채팅 안'], ['pp', '선수 기록 판 위'], ['a', '따로 창'], ['c', '따로 창 (위)']]], ['pl.cap', '자리', [['tl', '왼쪽 위'], ['tr', '오른쪽 위'], ['bl', '왼쪽 아래'], ['bc', '아래 가운데'], ['br', '오른쪽 아래']]], ['hold', '떠 있는 시간', [['7', '7초'], ['15', '15초'], ['30', '30초'], ['0', '다음 말까지']]], ['sz.cap', '크기', SZ]]],
    gslive: ['순위 · 흐름 · 다른 경기 카드가 번갈아 떠요 · 누르면 고정', [['pl.gs', '자리', [['tl', '왼쪽 위'], ['tc0', '위 가운데'], ['bc', '아래 가운데']]], ['gsz', '크기', SZ]]],
    pp: ['우리 선수 평점 · 체력 표', [['pplook', '모양', [['a', '먹빛 표'], ['b', '중계 그래픽']]], ['ppmg', '정보 카드', [['card', '판 위 카드'], ['line', '판 머리 한 줄'], ['off', '따로 두기']]], ['pl.pp', '자리', [['bl', '왼쪽 아래'], ['br', '오른쪽 아래']]], ['sz.pp', '크기', SZ]]],
    goal: ['우리 골이면 가운데 GOAL (득점 선수 카드는 설정 › 실험 기능) · Alt를 누르고 있으면 멈춰요', [['pl.goal', '자리', [['tl', '왼쪽 위'], ['mid', '가운데'], ['free:0.3400:0.0900', '위 가운데']]], ['fjlook', '크기', [['calm', '작게'], ['full', '크게']]], ['fjdur', '떠 있는 시간', [['s', '6.5초'], ['m', '8.5초'], ['l', '11초']]], ['gop', '진하기', [['70', '연하게'], ['85', '보통'], ['100', '진하게']]]]],
    gstrip: ['골 · 퇴장 때 위쪽 정보창 자리에 6초 동안 한 줄', []],
    fj: ['켜면 득점 카드 · 주인공 · MOM 카드까지 · 끄면 GOAL! 팝업만', []],
    gsq: ['켜면 골 · 퇴장 띠와 골 · 교체 · 경고 뒤 카드만 떠요', []],
    all: ['', [['op', '진하기', [['1', '유리처럼'], ['70', '연하게'], ['86', '보통'], ['100', '진하게']]], ['when', '보이는 때', [['3d', '하이라이트 때만'], ['match', '경기 중 계속']]]]]
  };
  function segs(k) { var c = K(), fc = false; try { fc = localStorage.getItem('yagobi.lab.fjcard') === '1'; } catch (e) { } return DET[k][1].filter(function (o) { return fc || (o[0] !== 'fjlook' && o[0] !== 'fjdur'); }).map(function (o) { var cur = c.cur(o[0]);
    if (o[0] === 'ovn' && cur === '2') return '<div class="ovk-o"><span>채팅 줄</span><div>최근 2줄</div></div>';
    if (o[0] === 'pl.cap' && cur === 'chat') return '<div class="ovk-o"><span>자리</span><div>팬 채팅 안 · <button type="button" data-ovkd="on">채팅 자리 보기</button></div></div>';
    return '<div class="ovk-o"><span>' + esc(o[1]) + '</span><div>' + o[2].map(function (v) { return '<button type="button" data-ovko="' + o[0] + '" data-v="' + esc(v[0]) + '" class="' + (String(cur) === v[0] ? 'on' : '') + '">' + esc(v[1]) + '</button>'; }).join('') + '</div></div>'; }).join(''); }
  function det(k) { return '<div class="ovk-d">' + (DET[k][0] ? '<p>' + esc(DET[k][0]) + '</p>' : '') + segs(k) + '</div>'; }
  var isOv = /[?&]overlay=1/.test(location.search) && /[?&]ck=1/.test(location.search);
  function hint(k) {
    var c = K();
    if (k === 'on') return '경기 숫자 줄 ' + (c.is('strip') ? '켜짐' : '꺼짐');
    if (k === 'gslive' && !c.is('gstrip')) return '골 순간 띠와 같이 켜져요';
    if (k === 'gstrip' && c.is('gstrip') && c.is('gslive')) return '끄면 위쪽 정보창도 같이 꺼져요';   // Fable R-1: the top window rides on this one
    if (k === 'fj' && !c.is('fj')) return '끄면 GOAL! 팝업만';
    return null;
  }
  function listHtml(where) {
    var c = K(), n = c.count(), N = c.rows.length, prev = c.prev(), pn = prev ? c.rows.filter(function (k) { return prev[k]; }).length : 0;
    var h = '<div class="ovk' + (where === 'ov' ? ' ovk-ov' + (gearOn() ? ' ovk-g8' : '') : ' ovk-mc') + '"><div class="ovk-h"><div><b>👁 FM 위에 띄우는 것</b><small>창 ' + N + '개 중 <em>' + n + '개</em> 켜짐 · 누르면 바로 바뀌어요</small></div><button type="button" class="ovk-x" data-ovkx="1" title="닫기" aria-label="닫기">✕</button></div>'
      + '<div class="ovk-all"><button type="button" class="ovk-off" data-ovkall="off"' + (n ? '' : ' disabled') + ' title="FM 위에 뜨는 창을 전부 꺼요 · 지금 켜 둔 것은 기억해요">전부 끄기</button>'
      + '<button type="button" class="ovk-on" data-ovkall="on"' + (n ? ' disabled' : '') + ' title="' + (pn ? '끄기 전에 켜 두었던 ' + pn + '개만 다시 켜요' : '처음 설정대로 켜요') + '">' + (n || pn ? '다시 켜기' : '기본으로 켜기') + (pn && !n ? ' <small>' + pn + '개</small>' : '') + '</button></div>' + styleHtml();
    G.forEach(function (g) {
      h += '<div class="ovk-g">' + esc(g[0]) + '</div>';
      g[1].forEach(function (r) {
        var on = c.is(r[0]), ht = hint(r[0]);
        var op = S.det === r[0];
        h += '<div class="ovk-rw' + (op ? ' open' : '') + '"><button type="button" class="ovk-r' + (on ? ' on' : '') + '" data-ovkk="' + r[0] + '" aria-pressed="' + on + '"><i class="ovk-bx">' + (on ? '✓' : '') + '</i><span class="ovk-ic">' + r[1] + '</span><b>' + esc(r[2]) + '</b><small' + (ht ? ' class="ovk-ht"' : '') + '>' + esc(ht || r[3]) + '</small></button>'
          + '<button type="button" class="ovk-dt" data-ovkd="' + r[0] + '" title="' + (DET[r[0]][1].length ? '자리 · 크기 · 시간 고르기' : '무엇인지 보기') + '" aria-expanded="' + op + '">' + (DET[r[0]][1].length ? '⚙' : 'ⓘ') + '</button>' + (op ? det(r[0]) : '') + '</div>';
      });
    });
    var ao = S.det === 'all';
    h += '<div class="ovk-g">모든 창 같이</div><div class="ovk-rw' + (ao ? ' open' : '') + '"><button type="button" class="ovk-r ovk-ra" data-ovkd="all"><i class="ovk-bx ovk-none"></i><span class="ovk-ic">🎛️</span><b>진하기 · 보이는 때 · 자리</b><small>' + (ao ? '접기 ▴' : '펼치기 ▾') + '</small></button>'
      + (ao ? '<div class="ovk-d">' + segs('all') + '<div class="ovk-o"><span>자리</span><div><button type="button" data-ovkmv="1" title="창마다 점선 상자가 떠요 · 끌어서 놓고 모두 완료">✥ 끌어서 옮기기</button><button type="button" data-ovkrs="1" title="모든 창을 처음 자리 · 처음 크기로">↺ 처음 자리 · 크기</button></div></div></div>' : '') + '</div>';
    h += where === 'ov' ? '<div class="ovk-f"><div>' + (gearOn() ? '창마다 마우스를 올리면 <b>⚙</b> · 이 목록은 <b>Alt</b>+끌기로 옮겨요 <button type="button" data-ovkpill="1">👁 버튼 늘 띄우기</button>' : '이 버튼은 <b>Alt</b>를 누른 채 끌면 옮겨져요 <button type="button" data-ovkpill="1">버튼 숨기고 창마다 ⚙</button>') + '</div><div>더 많은 설정 · 버튼 숨기기는 야고비 <b>⚙ 설정 › 경기 중</b></div></div>'
      : '<div class="ovk-f"><span>더 많은 설정은</span><button type="button" data-ovkset="1">⚙ 설정 › 경기 중 ›</button></div>';
    return h + '</div>';
  }
  // ov-gear-v1 (jacob 12-14 02:00 KST card 'B 띠 없애고 창마다 ⚙'): no button over FM; each window's ⚙ opens this list (yagobi.ovckask),
  // and only when everything is off a small 👁 stays so it can come back. 'yagobi.ovckpill' = '1' keeps the old button.
  // ov-quick-v1 (jacob 12-18 14:42 KST '간단하게 오버레이 컨트롤 · 하이라이트화면에 키고끄고 태마바꾸고'): the same list FM-side ⚙ opens now starts
  // with the 중계 스타일 (A–G, the one saved as goallook, same as 설정 › 경기 화면 스타일) so the look changes without leaving the match.
  // Style-only save: the loaded config goes back with goallook (+ G's chat switch, same yagobi.infm.gchat rule as the settings page) only.
  var LOOKS = [['e', '골 특보'], ['a', '클럽 임팩트'], ['b', '데이터 데스크'], ['c', '나이트 매치'], ['d', '터치라인'], ['f', '홈 엔드'], ['g', '그라운드 라이트', '그라운드']];
  function curLook() { var v = ''; try { v = document.documentElement.getAttribute('data-yg-set') || ''; } catch (e) { } return /^[a-g]$/.test(v) ? v : (S.look || 'e'); }
  function styleHtml() {
    var cur = S.lookBusy && S.look ? S.look : curLook();
    return '<div class="ovk-g">중계 스타일' + (S.lookMsg ? ' <small class="ovk-sm">' + esc(S.lookMsg) + '</small>' : '') + '</div><div class="ovk-st">' + LOOKS.map(function (l) {
      return '<button type="button" data-ovkst="' + l[0] + '" class="' + (cur === l[0] ? 'on' : '') + '" aria-pressed="' + (cur === l[0]) + '" title="' + esc(l[1]) + '"><b>' + l[0].toUpperCase() + '</b><span>' + esc(l[2] || l[1]) + '</span></button>';
    }).join('') + '</div>';
  }
  function gAuto(v) { try { if (v === undefined) return localStorage.getItem('yagobi.infm.gchat') === '1'; if (v) localStorage.setItem('yagobi.infm.gchat', '1'); else localStorage.removeItem('yagobi.infm.gchat'); } catch (e) { } return false; }
  function saveLook(v) {
    if (S.lookBusy || !/^[a-g]$/.test(v)) return;
    S.lookBusy = true; S.look = v; S.lookMsg = '저장 중…'; redraw();
    fetch('/api/infm/config', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      var cfg = j && (j.cfg || (typeof j.on === 'boolean' ? j : null)); if (!cfg || j.ok === false || typeof cfg !== 'object' || Array.isArray(cfg)) throw new Error('read');
      var was = /^[a-g]$/.test(String(cfg.goallook || '')) ? cfg.goallook : 'e';
      // The FM panel and both web editors share G ownership in the same JSON.
      var auto = was === 'g' && cfg.setchat === true && (typeof cfg.gAuto === 'boolean' ? cfg.gAuto : gAuto());
      if (v === 'g' && was !== 'g') {
        auto = cfg.setchat !== true;
        if (auto) cfg.setchat = true;
      } else if (v !== 'g' && auto) cfg.setchat = false;
      cfg.gAuto = v === 'g' && auto;
      cfg.goallook = v;
      delete cfg.resetPlace; delete cfg.resetSize; delete cfg.baseCfgTag;
      if (/^[a-f0-9]{64}$/i.test(j.cfgTag || '')) cfg.baseCfgTag = j.cfgTag;
      var body = JSON.stringify(cfg);
      if (new TextEncoder().encode(body).length > 8192) throw new Error('size');
      return fetch('/api/infm/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body }).then(function (r) { return r.ok ? r.json() : null; }).then(function (k) {
        if (k && k.conflict) throw new Error('conflict');
        if (!k || k.ok === false) throw new Error('save');
        gAuto(cfg.gAuto);
        var next = { goallook: v, setchat: cfg.setchat === true, gAuto: cfg.gAuto };
        try { if (Y.matchSet) Y.matchSet.accept(next); } catch (e) { }
        try { var bc = new BroadcastChannel('yagobi.infm.matchSet'); bc.postMessage(next); bc.close(); } catch (e) { }
        S.lookMsg = '✓ 바뀌었어요';
      });
    }).catch(function (err) {
      S.look = ''; S.lookMsg = err.message === 'conflict' ? '다시 선택해 주세요' :
        err.message === 'size' ? '설정 용량 초과' : '⚠ 저장 못 했어요 · FM 연결 확인';
    }).then(function () { S.lookBusy = false; redraw(); setTimeout(function () { if (S.lookMsg && S.lookMsg.charAt(0) !== '저') { S.lookMsg = ''; redraw(); } }, 3000); });
  }
  function redraw() { try { if (pop) mcDraw(); if (Y.ovRedraw) Y.ovRedraw(); } catch (e) { } }
  function gearOn() { try { return localStorage.getItem('yagobi.ovckpill') !== '1'; } catch (e) { return true; } }
  function pillHtml() {
    var c = K(), n = c.count();
    if (isOv && gearOn()) return S.open ? '' : n ? '' : '<button type="button" class="ovk-pill mini none" data-ovkopen="1" title="꺼 둔 오버레이 다시 켜기"><svg width="14" height="10" viewBox="0 0 14 10" aria-hidden="true"><path d="M1 5c1.6-2.6 3.6-4 6-4s4.4 1.4 6 4c-1.6 2.6-3.6 4-6 4S2.6 7.6 1 5z" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="7" cy="5" r="1.8" fill="currentColor"/></svg>오버레이 <b>꺼짐</b></button>';
    return '<button type="button" class="ovk-pill' + (n ? '' : ' none') + (S.open ? ' open' : '') + '" data-ovkopen="1" title="FM 위에 띄우는 것 켜고 끄기">👁 오버레이 <b>' + (n ? n + '/' + c.rows.length : '꺼짐') + '</b><i>' + (S.open ? '접기 ▴' : '▾') + '</i></button>';
  }
  var S = { open: false, sent: '', hot: '', last: 0, leftAt: 0, fk: '', det: '' };
  function act(t, where) {
    var c = K(); if (!t) return false;
    var r = t.closest('[data-ovkk]'), a = t.closest('[data-ovkall]');
    if (r) { var k = r.getAttribute('data-ovkk'); c.set(k, !c.is(k)); return true; }
    if (a && !a.disabled) { if (a.getAttribute('data-ovkall') === 'off') c.allOff(); else c.back(); return true; }
    var st = t.closest('[data-ovkst]'); if (st) { saveLook(st.getAttribute('data-ovkst')); return true; }
    var d = t.closest('[data-ovkd]'); if (d) { var dk = d.getAttribute('data-ovkd'); S.det = S.det === dk ? '' : dk; return true; }
    var o = t.closest('[data-ovko]'); if (o) { c.opt(o.getAttribute('data-ovko'), o.getAttribute('data-v')); return true; }
    if (t.closest('[data-ovkmv]')) { c.moveAll(); if (!isOv) close(); else S.open = false; return true; }
    if (t.closest('[data-ovkrs]')) { c.reset(); return true; }
    if (t.closest('[data-ovkset]')) { close(); c.settings(); return false; }
    if (t.closest('[data-ovkx]')) { close(); return false; }
    return false;
  }
  function flashAt(t) { var r = t && t.closest && t.closest('[data-ovkk]'), k = r ? r.getAttribute('data-ovkk') : ''; if (k === S.fk) return; S.fk = k; if (k && k !== 'fj' && k !== 'gsq') K().flash(k); }

  // ── B: 매치센터 popover ──
  var pop = null, anchor = null;
  function place() { if (!pop || !anchor) return; var r = anchor.getBoundingClientRect(), w = pop.offsetWidth || 340; pop.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w)) + 'px'; pop.style.top = Math.round(r.bottom + 6) + 'px'; pop.style.maxHeight = Math.max(240, window.innerHeight - r.bottom - 16) + 'px'; }
  function mcDraw() { if (!pop) return; pop.innerHTML = listHtml('mc'); place(); }
  function toggleMc(btn) {
    css(); if (pop) { close(); return; }
    anchor = btn; pop = document.createElement('div'); pop.className = 'ovk-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'FM 위에 띄우는 것'); document.body.appendChild(pop); mcDraw();
    if (btn) btn.classList.add('on');
    pop.addEventListener('click', function (e) { if (act(e.target, 'mc')) mcDraw(); });
    pop.addEventListener('mouseover', function (e) { flashAt(e.target); });
    pop.addEventListener('mouseleave', function () { S.fk = ''; });
  }
  function close() {
    S.fk = '';
    if (isOv) { S.open = false; S.sent = ''; return; }
    if (pop) { pop.remove(); pop = null; } if (anchor) { anchor.classList.remove('on'); anchor = null; }
  }
  if (!isOv) {
    document.addEventListener('pointerdown', function (e) { if (pop && !pop.contains(e.target) && !(anchor && anchor.contains(e.target))) close(); }, true);
    document.addEventListener('keydown', function (e) { if (pop && e.key === 'Escape') close(); });
    window.addEventListener('resize', function () { place(); });
    window.addEventListener('storage', function (e) { if (pop && (e.key === 'yagobi.overlay' || e.key === 'yagobi.fjmode')) mcDraw(); });   // the FM button changed something
  }

  // ── A: FM 위 window ──
  function ovTick(show, send) {
    css();
    var root = document.getElementById('ovRoot'); if (!root) { root = document.createElement('div'); root.id = 'ovRoot'; document.body.appendChild(root); }
    root.className = 'ckwin';
    if (!show) { S.open = false; if (S.sent !== 'ov:hide') { S.sent = 'ov:hide'; S.hot = ''; send('ov:hide'); } return; }
    // an open list closes 8 s after the mouse left it (the window has no keyboard, so no Esc)
    if (S.open && S.leftAt && Date.now() - S.leftAt > 8000) { S.open = false; S.leftAt = 0; }
    // Fable R-2: a click-through window may never get mouseleave → also close after 25 s with no mouse movement over it
    if (S.open && S.mvAt && Date.now() - S.mvAt > 25000) { S.open = false; S.leftAt = 0; }
    // ov-gear-close-v1 (PC 225 G1: the list stayed open until half-time): mouse moves can keep coming over a click-through window,
    // so a click is the only sure sign of use → closes 25 s after it opened (time to read) or 15 s after the last click in it, whichever is later
    if (S.open && S.useAt && Date.now() > Math.max((S.openAt || 0) + 25000, S.useAt + 15000)) { S.open = false; S.leftAt = 0; S.useAt = 0; }
    var html = pillHtml() + (S.open ? listHtml('ov') : '');
    if (!html) { if (S.sent !== 'ov:hide') { S.sent = 'ov:hide'; S.hot = ''; root.__h = ''; root.innerHTML = ''; send('ov:hide'); } return; }   // ov-gear-v1: nothing to show until a ⚙ asks
    if (root.__h !== html) { root.__h = html; root.innerHTML = html;
      // a short screen (1366×768 at 125 %…): the window may be only __ovMax tall, so the list scrolls inside instead of being cut
      var lst = root.querySelector('.ovk'), mx = +window.__ovMax || 0, pl = root.querySelector('.ovk-pill'); if (lst && mx >= 200) { lst.style.maxHeight = (mx - (pl ? pl.offsetHeight : 0) - 4) + 'px'; lst.style.overflowY = 'auto'; } }
    // gear-head-v1 (PC 225 G1: the ⚙ list showed no title and no ✕): with no 👁 button above it, the list wears its own header (sticky while it scrolls), and the page never scrolls the window itself
    try { if (window.scrollY) window.scrollTo(0, 0); } catch (e) { }
    var w = Math.ceil(root.offsetWidth), h = Math.ceil(root.offsetHeight), msg = 'ov:show:' + Math.max(120, w) + 'x' + Math.max(24, h);
    if (msg !== S.sent) { S.sent = msg; send(msg); }
    // the parts that take the mouse: the button, and the whole list while it is open (everything else lets clicks through to FM)
    var R = [], add = function (el) { if (!el) return; var r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0) R.push([Math.round(r.left), Math.round(r.top), Math.ceil(r.width), Math.ceil(r.height)].join(':')); };
    add(root.querySelector('.ovk-pill')); add(root.querySelector('.ovk'));
    var hm = 'ov:hot:' + R.join(';'); if (hm !== S.hot) { S.hot = hm; send(hm); }
  }
  function ovRedraw() { try { if (Y.ovRedraw) Y.ovRedraw(); } catch (e) { } }
  if (isOv) {
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('[data-ovkpill]')) { try { if (gearOn()) localStorage.setItem('yagobi.ovckpill', '1'); else localStorage.removeItem('yagobi.ovckpill'); } catch (er) { } ovRedraw(); return; }
      S.useAt = Date.now();
      if (t.closest('[data-ovkopen]')) { S.open = !S.open; S.openAt = Date.now(); S.leftAt = 0; S.mvAt = Date.now(); S.fk = ''; ovRedraw(); return; }
      act(t, 'ov'); ovRedraw();
    });
    document.addEventListener('mouseover', function (e) { S.leftAt = 0; S.mvAt = Date.now(); flashAt(e.target); });
    document.addEventListener('mousemove', function () { S.mvAt = Date.now(); }, { passive: true });
    window.addEventListener('storage', function (e) { if (e.key !== 'yagobi.ovckask' || !e.newValue) return; var q = null; try { q = JSON.parse(e.newValue); } catch (er) { q = null; } if (!q || Date.now() - (+q.at || 0) > 5000) return; var qk = q.k && DET[q.k] ? q.k : ''; if (S.open && qk === S.det) { S.open = false; S.leftAt = 0; S.useAt = 0; S.fk = ''; ovRedraw(); return; } S.open = true; S.openAt = S.useAt = Date.now(); S.det = q.k && DET[q.k] ? q.k : ''; S.leftAt = 0; S.mvAt = Date.now(); S.fk = ''; ovRedraw(); });   // ov-gear-v1: a window's ⚙
    document.documentElement.addEventListener('mouseleave', function () { S.fk = ''; if (S.open) S.leftAt = Date.now(); });
  }

  var cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    var s = document.createElement('style'); s.id = 'ovkCss';
    s.textContent = [
      /* the list (both places) */
      '.ovk{width:360px;box-sizing:border-box;background:var(--panel,#121722);color:var(--ink,#e8ecf2);font-size:13.5px;line-height:1.3}',
      '.ovk-h{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;padding:10px 12px 8px;border-bottom:1px solid var(--line,#232a3a)}',
      '.ovk-h b{display:block;font-size:14.5px}.ovk-h small{display:block;margin-top:2px;font-size:12px;color:var(--muted,#8b95a4)}.ovk-h small em{font-style:normal;font-weight:700;color:var(--ink,#e8ecf2)}',
      '.ovk-x{flex:none;width:26px;height:26px;border-radius:6px;border:1px solid transparent;background:transparent;color:var(--muted,#8b95a4);font-size:14px;cursor:pointer}.ovk-x:hover{border-color:var(--line,#2c323c);color:var(--ink,#e8ecf2)}',
      '.ovk-all{display:flex;gap:8px;padding:9px 12px;border-bottom:1px solid var(--line,#232a3a)}',
      '.ovk-st{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;padding:4px 12px 10px}.ovk-st button{display:flex;flex-direction:column;align-items:center;gap:1px;padding:5px 2px;border-radius:7px;border:1px solid var(--line,#2c323c);background:transparent;color:var(--ink,#e8ecf2);font:inherit;cursor:pointer;min-width:0}',
      '.ovk-st button b{font-size:14px}.ovk-st button span{font-size:11px;color:var(--muted,#8b95a4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.ovk-st button.on{border-color:var(--acc,#e0b23c);background:rgba(224,178,60,.14)}.ovk-st button.on span{color:var(--ink,#e8ecf2)}',
      '.ovk-sm{font-weight:600;font-size:11.5px;color:var(--muted,#8b95a4);margin-left:6px}',
      '.ovk-all button{flex:1;height:32px;border-radius:7px;font:inherit;font-weight:800;font-size:13.5px;cursor:pointer}',
      '.ovk-off{background:#3a1d1b;color:#ffb4a8;border:1px solid #6b2c25}.ovk-on{background:#1d2a20;color:#9be3b0;border:1px solid #2f5a3a}',
      '.ovk-on small{font-weight:600;font-size:11.5px;opacity:.85}.ovk-all button[disabled]{opacity:.4;cursor:default}',
      '.ovk-g{padding:8px 12px 2px;font-size:11.5px;font-weight:800;color:var(--muted,#8b95a4)}',
      '.ovk-r{display:grid;grid-template-columns:18px 20px 1fr auto;align-items:center;gap:8px;width:100%;min-height:34px;padding:4px 12px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}',
      '.ovk-r:hover{background:rgba(127,127,127,.12)}',
      '.ovk-bx{width:18px;height:18px;box-sizing:border-box;border-radius:4px;border:2px solid #5b6577;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:12px;font-weight:900;color:#0c1018}',
      '.ovk-r.on .ovk-bx{background:#4ade80;border-color:#4ade80}',
      '.ovk-ic{font-size:14px;text-align:center}.ovk-r b{font-weight:700;white-space:nowrap}.ovk-r:not(.on) b{color:var(--muted,#9aa4b2);font-weight:600}',
      '.ovk-r small{font-size:11.5px;color:var(--muted,#8b95a4);white-space:nowrap}.ovk-r small.ovk-ht{color:#e9b93c}',
      '.ovk-rw{position:relative}.ovk-rw .ovk-r{padding-right:40px}.ovk-rw.open{background:rgba(127,127,127,.07)}',
      '.ovk-dt{position:absolute;right:8px;top:4px;width:26px;height:26px;border-radius:6px;border:1px solid var(--line,#2c323c);background:transparent;color:var(--muted,#9aa4b2);font-size:13px;cursor:pointer;padding:0}.ovk-dt:hover,.ovk-rw.open .ovk-dt{color:var(--ink,#e8ecf2);border-color:#f5c96b}',
      '.ovk-r.ovk-ra small{color:#7cc4ff}.ovk-bx.ovk-none{border-color:transparent}',
      '.ovk-d{padding:2px 12px 9px 38px}.ovk-d p{margin:0 0 6px;font-size:12px;line-height:1.45;color:var(--muted,#9aa4b2)}',
      '.ovk-o{display:grid;grid-template-columns:64px 1fr;align-items:center;gap:6px;margin:4px 0}.ovk-o>span{font-size:11.5px;font-weight:700;color:var(--muted,#8b95a4)}',
      '.ovk-o>div{display:flex;flex-wrap:wrap;gap:4px}.ovk-o button{height:24px;padding:0 8px;border-radius:5px;border:1px solid var(--line,#2c323c);background:transparent;color:inherit;font:inherit;font-size:12px;cursor:pointer;white-space:nowrap}',
      '.ovk-o button.on{background:#f5c96b;border-color:#f5c96b;color:#2a1c00;font-weight:800}',
      '.ovk-f{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px;padding:8px 12px 10px;border-top:1px solid var(--line,#232a3a);font-size:12px;color:var(--muted,#8b95a4)}',
      '.ovk-f button{border:0;background:transparent;color:#7cc4ff;font:inherit;font-weight:700;cursor:pointer;padding:0}.ovk-f b{color:var(--ink,#e8ecf2)}',
      '[data-theme="light"] .ovk-mc .ovk-off{background:#fde8e5;color:#a3271c;border-color:#f1b5ab}[data-theme="light"] .ovk-mc .ovk-on{background:#e3f5e8;color:#1d7a45;border-color:#a9dcb8}[data-theme="light"] .ovk-mc .ovk-f button{color:#1f6fb8}[data-theme="light"] .ovk-mc .ovk-r small.ovk-ht{color:#9a6a00}',
      /* B: popover in 매치센터 */
      '.ovk-pop{position:fixed;z-index:9990;border:1px solid var(--line,#2c323c);border-radius:10px;box-shadow:0 14px 36px rgba(0,0,0,.5);overflow:auto;background:var(--panel,#121722)}',
      '.ovk-pop .ovk{border-radius:10px}',
      /* ov-gear-v1: 먹빛 set (#161616 · #2e2e2e · amber) for the FM window */
      'html.overlay #ovRoot.ckwin .ovk{--panel:#161616;--ink:#ededed;--line:#2e2e2e;--muted:#8a8a8a;border:1px solid #2e2e2e;border-radius:6px;font-size:13px}',
      'html.overlay #ovRoot.ckwin .ovk-r.on .ovk-bx{background:#f2b134;border-color:#f2b134;color:#1a1200}html.overlay #ovRoot.ckwin .ovk-o button.on{background:#f2b134;border-color:#f2b134;color:#231800}',
      'html.overlay #ovRoot.ckwin .ovk-rw.open{background:#1f1f1f;box-shadow:inset 2px 0 0 #f2b134}html.overlay #ovRoot.ckwin .ovk-r small.ovk-ht{color:#f2b134}html.overlay #ovRoot.ckwin .ovk-f button{color:#f2b134;margin-left:6px}',
      'html.overlay #ovRoot.ckwin .ovk-off{background:#2a1716;color:#e5675a;border-color:#4a2622}html.overlay #ovRoot.ckwin .ovk-on{background:#1f1f1f;color:#ededed;border-color:#3a3a3a}',
      'html.overlay #ovRoot.ckwin .ovk-pill.mini{height:24px;padding:0 9px 0 8px;gap:6px;border-radius:5px;border:1px solid #2e2e2e;background:#161616;color:#cfcfcf;font-size:11.5px;font-weight:650}html.overlay #ovRoot.ckwin .ovk-pill.mini b{color:#e5675a;font-weight:800}',
      /* A: the window over FM (always dark, like the other windows there) */
      'html.overlay #ovRoot.ckwin{display:inline-block;position:absolute;left:0;top:0;width:max-content;max-width:none;background:transparent;padding:0;--panel:#121722;--ink:#eef2f8;--line:#2b3345;--muted:#8b96aa}',
      'html.overlay #ovRoot.ckwin .ovk-pill{display:flex;align-items:center;gap:7px;height:34px;padding:0 12px;border-radius:8px;border:1px solid #f5c96b;background:#121722;color:#fff;font:inherit;font-size:14px;font-weight:800;cursor:pointer;white-space:nowrap}',
      'html.overlay #ovRoot.ckwin .ovk-pill b{color:#8b96aa;font-weight:700}html.overlay #ovRoot.ckwin .ovk-pill.none{border-color:#6b2c25}html.overlay #ovRoot.ckwin .ovk-pill.none b{color:#ffb4a8}',
      'html.overlay #ovRoot.ckwin .ovk-pill i{font-style:normal;color:#8b96aa;font-size:11px}',
      /* open: the button becomes the list's title strip (the window is one opaque box, so no gap beside or under the button) */
      'html.overlay #ovRoot.ckwin .ovk-pill.open{width:360px;box-sizing:border-box;border-radius:10px 10px 0 0;border-color:#2b3345;border-bottom:0;justify-content:flex-start}html.overlay #ovRoot.ckwin .ovk-pill.open i{margin-left:auto;font-size:12px}',
      'html.overlay #ovRoot.ckwin .ovk{border:1px solid #2b3345;border-top-color:#232a3a;border-radius:0 0 10px 10px;overflow:hidden}',
      'html.overlay #ovRoot.ckwin .ovk-f{display:block;line-height:1.5}html.overlay #ovRoot.ckwin .ovk-h{display:none}html.overlay:has(#ovRoot.ckwin),html.overlay:has(#ovRoot.ckwin) body{overflow:hidden}html.overlay #ovRoot.ckwin .ovk.ovk-g8{border-radius:10px}html.overlay #ovRoot.ckwin .ovk.ovk-g8 .ovk-h{display:flex;position:sticky;top:0;z-index:2;background:var(--panel,#161616);border-bottom:1px solid #2e2e2e}html.overlay #ovRoot.ckwin{--panel:#121722;--ink:#e8ecf2;--muted:#8b95a4;--line:#232a3a}'
    ].join('\n');
    document.head.appendChild(s);
  }
  Y.mods = Y.mods || {};
  Y.mods.ovck = { toggleMc: toggleMc, close: close, ovTick: ovTick, isOpen: function () { return isOv ? S.open : !!pop; }, listHtml: listHtml };
})();
