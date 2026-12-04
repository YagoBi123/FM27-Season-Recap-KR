/* 야고비 6 미리보기 · 방 6개 메뉴 (v6-rooms-v1)
 * 켜기/끄기: 위쪽 "6 미리보기" 버튼 (localStorage yagobi.v6 = '1'). 끄면 지금 메뉴 그대로.
 * 화면은 하나도 새로 만들지 않는다: 지금 있는 화면(view)과 그 안의 탭을 방 6개 + 방 안 탭으로 다시 묶을 뿐이다.
 * 사이드바: 오늘 · 경기 · 선수단 · 영입 · 기록 (위) / 놀이터 (아래). 키 1~6 = 방, 방 안에서는 [ ] 로 이전·다음 탭.
 * 방을 다시 누르면 그 방에서 마지막으로 본 탭으로 간다. 기존 #hubbar 탭 줄은 이 모드에서 숨기고 방 탭 줄이 대신한다.
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || window.__yRooms) return; window.__yRooms = true;
  var S = Y.state;
  // [탭 키(navGo), 이름, (선택) 이 탭이 켜진 상태인지 판별]
  var ROOMS = [
    { k: 'today', n: '오늘', key: '1', tabs: [['now', '홈'], ['inbox', '받은 편지함']] },
    { k: 'match', n: '경기', key: '2', tabs: [['game', '경기 중'], ['matches', '경기 리포트']] },
    { k: 'squad', n: '선수단', key: '3', tabs: [['squad', '스쿼드'], ['tactic', '전술'], ['desk', '스쿼드 플랜'], ['desk@alert', '계약'], ['training', '훈련'], ['youth', '아카데미']] },
    { k: 'buy', n: '영입', key: '4', tabs: [['scout', '스카우팅'], ['market', '이적시장'], ['desk@ledger', '이적 장부'], ['xfer', '이적 일기']] },
    { k: 'rec', n: '기록', key: '5', tabs: [['predict', '시즌 전망'], ['stats', '선수 기록'], ['records', '팀 기록'], ['lab', '데이터 랩'], ['trophy', '트로피룸'], ['trophy@legend', '레전드'], ['recap', '시즌 리캡']] },
    { k: 'play', n: '놀이터', key: '6', low: 1, tabs: [['story', '신문'], ['club', '기자회견'], ['fans', '팬 광장'], ['cards', '카드'], ['deck', '시즌 덱'], ['ach', '목표 · 업적'], ['yach', 'Y코인 업적'], ['shop', '상점'], ['diary', '다이어리']] }
  ];
  var LAST = {}; try { LAST = JSON.parse(localStorage.getItem('yagobi.v6.last') || '{}') || {}; } catch (e) { LAST = {}; }
  function on() { try { return localStorage.getItem('yagobi.v6') === '1'; } catch (e) { return false; } }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function has(key) { var v = String(key).split('@')[0]; return v === 'shop' || !!$('view-' + v); }
  // the tab on show now, in navGo form
  function curKey() {
    var v = S.view;
    if (v === 'desk' && (S.dkTab === 'ledger' || S.dkTab === 'loan')) return 'desk@ledger';
    if (v === 'desk' && S.dkTab === 'alert') return 'desk@alert';
    if (v === 'trophy' && S.trTab === 'legend') return 'trophy@legend';
    if (v === 'pledge' || v === 'track') return 'ach';
    return v;
  }
  function roomOf(key) {
    var v = String(key).split('@')[0], hit = null;
    ROOMS.forEach(function (r) { if (!hit && r.tabs.some(function (t) { return t[0] === key; })) hit = r; });
    if (!hit) ROOMS.forEach(function (r) { if (!hit && r.tabs.some(function (t) { return t[0].split('@')[0] === v; })) hit = r; });
    return hit;
  }
  function css() {
    if ($('v6-css')) return;
    var st = document.createElement('style'); st.id = 'v6-css';
    st.textContent = [
      'body.v6 #subs,body.v6 #pins,body.v6 .side-tip,body.v6 #hubbar,body.v6 #menuBtn{display:none!important}',
      '#v6rooms{display:none;flex-direction:column;gap:2px;padding:6px 8px;flex:1;min-height:0}',
      'body.v6 #v6rooms{display:flex}',
      '#v6rooms .v6sp{flex:1;min-height:12px}',
      '#v6rooms .sub{display:flex;align-items:center;gap:10px;font-size:14.5px;font-weight:750;padding:10px 12px}',
      '#v6rooms .sub small{margin-left:auto;font-size:11px;font-weight:600;opacity:.6}',
      '#v6rooms .sub .v6dot{width:6px;height:6px;border-radius:50%;background:#e5534b;display:none}',
      '#v6rooms .sub.live .v6dot{display:inline-block}',
      '#v6bar{display:none;align-items:stretch;gap:2px;margin:0 0 12px;border-bottom:1px solid var(--line);overflow-x:auto;scrollbar-width:none}',
      'body.v6 #v6bar{display:flex}',
      '#v6bar button{flex:none;padding:9px 14px;border:0;border-bottom:2px solid transparent;margin-bottom:-1px;background:transparent;color:var(--muted);font:inherit;font-size:13px;font-weight:750;cursor:pointer;white-space:nowrap}',
      '#v6bar button:hover{color:var(--ink)}',
      '#v6bar button.on{color:var(--ink);border-bottom-color:var(--acc)}',
      '#v6bar .v6room{padding:9px 14px 9px 2px;font-size:13px;font-weight:800;color:var(--ink);opacity:.55;flex:none}',
      '#v6tg{font-weight:800}', '#v6tg.on{background:var(--acc);color:var(--on-acc);border-color:transparent}'
    ].join('\n');
    document.head.appendChild(st);
  }
  function build() {
    css();
    var side = document.querySelector('aside.side'), modes = side && side.querySelector('.modes');
    if (side && !$('v6rooms')) {
      var nav = document.createElement('nav'); nav.id = 'v6rooms'; nav.setAttribute('aria-label', '야고비 6 방');
      nav.innerHTML = ROOMS.map(function (r) {
        return (r.low ? '<div class="v6sp"></div>' : '') + '<button type="button" class="sub" data-v6room="' + r.k + '"><span>' + r.n + '</span><i class="v6dot"></i><small>' + r.key + '</small></button>';
      }).join('');
      if (modes && modes.nextSibling) side.insertBefore(nav, modes.nextSibling); else if (side) side.appendChild(nav);
    }
    if (!$('v6bar')) {
      var ct = document.querySelector('.content'), first = ct && ct.querySelector('.view');
      if (first) { var bar = document.createElement('div'); bar.id = 'v6bar'; first.parentNode.insertBefore(bar, first); }
    }
  }
  function draw() {
    if (!on()) { document.body.classList.remove('v6'); tg(); return; }
    build(); document.body.classList.add('v6'); tg();
    var key = curKey(), r = roomOf(key), live = false;
    try { var lm = S.data && S.data.liveMatch && S.data.liveMatch.match; live = !!(lm && lm.live && !lm.done); } catch (e) { }
    [].forEach.call(document.querySelectorAll('#v6rooms .sub'), function (b) {
      var k = b.getAttribute('data-v6room'); b.classList.toggle('on', !!r && r.k === k && S.mode === 'live'); if (k === 'match') b.classList.toggle('live', live && !(r && r.k === 'match'));
    });
    var bar = $('v6bar'); if (!bar) return;
    if (!r || S.mode !== 'live') { bar.style.display = 'none'; return; }
    bar.style.display = '';
    if (r) { LAST[r.k] = key; try { localStorage.setItem('yagobi.v6.last', JSON.stringify(LAST)); } catch (e) { } }
    var html = '<span class="v6room">' + esc(r.n) + '</span>' + r.tabs.filter(function (t) { return has(t[0]); }).map(function (t) {
      return '<button type="button" data-v6tab="' + t[0] + '" class="' + (t[0] === key ? 'on' : '') + '">' + esc(t[0] === 'game' && !live ? '다음 경기' : t[1]) + '</button>';
    }).join('');
    if (bar._h !== html) { bar.innerHTML = html; bar._h = html; }
  }
  function go(key) { if (key === 'shop') { try { Y.navGo('ach'); } catch (e) { } var b = document.querySelector('[data-hub="shop"]'); if (b) b.click(); else { try { window.YG.shop.open(''); } catch (e) { } } return; } try { Y.navGo(key); } catch (e) { } setTimeout(draw, 0); }
  function openRoom(k) {
    var r = ROOMS.filter(function (x) { return x.k === k; })[0]; if (!r) return;
    var last = LAST[k], first = r.tabs.filter(function (t) { return has(t[0]) && t[0] !== 'shop'; })[0];
    go(last && has(last) && last !== 'shop' ? last : first ? first[0] : 'now');
  }
  function step(dir) {
    var r = roomOf(curKey()); if (!r) return;
    var T = r.tabs.filter(function (t) { return has(t[0]) && t[0] !== 'shop'; }).map(function (t) { return t[0]; }), i = T.indexOf(curKey());
    if (i < 0) i = 0; go(T[(i + dir + T.length) % T.length]);
  }
  // the switch in the top bar (always there, so 6 can be turned off again)
  function tg() {
    var b = $('v6tg');
    if (!b) {
      var anchor = $('wnBtn') || $('verPill'); if (!anchor || !anchor.parentNode) return;
      b = document.createElement('button'); b.type = 'button'; b.id = 'v6tg'; b.className = 'verpill';
      b.title = '야고비 6 미리보기: 메뉴를 방 6개로 바꿔 봐요. 다시 누르면 지금 메뉴로 돌아가요. 기록·설정은 그대로예요.';
      anchor.parentNode.insertBefore(b, anchor.nextSibling);
    }
    var o = on(); b.classList.toggle('on', o); b.textContent = o ? '6 미리보기 켜짐' : '6 미리보기';
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null; if (!t) return;
    var b = t.closest('#v6tg'); if (b) { try { localStorage.setItem('yagobi.v6', on() ? '0' : '1'); } catch (er) { } draw(); if (!on()) { try { Y.navGo(S.view || 'now'); } catch (er) { } } return; }
    if (!on()) return;
    var r = t.closest('[data-v6room]'); if (r) { openRoom(r.getAttribute('data-v6room')); return; }
    var x = t.closest('[data-v6tab]'); if (x) { go(x.getAttribute('data-v6tab')); return; }
    if (t.closest('[data-dktab],[data-trtab],[data-cdtab],.mode')) setTimeout(draw, 0);
  });
  // keys 1~6 = rooms, [ ] = previous / next tab. Typing in a box, or with Ctrl/Alt/Meta held, is left alone.
  document.addEventListener('keydown', function (e) {
    if (!on() || e.ctrlKey || e.altKey || e.metaKey) return;
    var a = document.activeElement, tag = a && a.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (a && a.isContentEditable)) return;
    if (document.querySelector('.tw-ov,.diag-ov,.modal:not([hidden])')) return;
    var r = ROOMS.filter(function (x) { return x.key === e.key; })[0];
    if (r) { e.preventDefault(); e.stopImmediatePropagation(); openRoom(r.k); return; }
    if (e.key === '[' || e.key === ']') { e.preventDefault(); e.stopImmediatePropagation(); step(e.key === ']' ? 1 : -1); }
  }, true);
  window.addEventListener('yagobi:view', function () { setTimeout(draw, 0); });
  setInterval(function () { if (on()) draw(); }, 4000);
  Y.mods = Y.mods || {}; Y.mods.rooms = { ROOMS: ROOMS, draw: draw, open: openRoom, on: on };
  draw();
})();
