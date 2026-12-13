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
    ['늘 떠 있는 것', [['on', '💬', '팬 채팅 · 숫자 패널', '채팅 + 경기 숫자'], ['cap', '🗨️', '비서 자막', '비서 한마디'], ['gslive', '📈', '위쪽 정보창', '순위 · 흐름 카드'], ['pp', '📋', '선수 기록 판', '평점 · 체력 표']]],
    ['골 · 큰 순간에만', [['goal', '🎆', '골 연출 (GOAL!)', '우리 골 5초'], ['gstrip', '⚽', '골 순간 띠', '골 때 위쪽 한 줄']]],
    ['보는 방식', [['fj', '📺', '방송 패널 카드', '득점 · MOM 카드'], ['gsq', '🤫', '큰 순간만 보기', '골 · 퇴장 때만']]]
  ];
  var isOv = /[?&]overlay=1/.test(location.search) && /[?&]ck=1/.test(location.search);
  function hint(k) {
    var c = K();
    if (k === 'gslive' && !c.is('gstrip')) return '골 순간 띠와 같이 켜져요';
    if (k === 'fj' && !c.is('fj')) return '끄면 GOAL! 팝업만';
    return null;
  }
  function listHtml(where) {
    var c = K(), n = c.count(), N = c.rows.length, prev = c.prev(), pn = prev ? c.rows.filter(function (k) { return prev[k]; }).length : 0;
    var h = '<div class="ovk' + (where === 'ov' ? ' ovk-ov' : ' ovk-mc') + '"><div class="ovk-h"><div><b>👁 FM 위에 띄우는 것</b><small>창 ' + N + '개 중 <em>' + n + '개</em> 켜짐 · 누르면 바로 바뀌어요</small></div><button type="button" class="ovk-x" data-ovkx="1" title="닫기" aria-label="닫기">✕</button></div>'
      + '<div class="ovk-all"><button type="button" class="ovk-off" data-ovkall="off"' + (n ? '' : ' disabled') + ' title="FM 위에 뜨는 창을 전부 꺼요 · 지금 켜 둔 것은 기억해요">전부 끄기</button>'
      + '<button type="button" class="ovk-on" data-ovkall="on"' + (n ? ' disabled' : '') + ' title="' + (pn ? '끄기 전에 켜 두었던 ' + pn + '개만 다시 켜요' : '처음 설정대로 켜요') + '">' + (n || pn ? '다시 켜기' : '기본으로 켜기') + (pn && !n ? ' <small>' + pn + '개</small>' : '') + '</button></div>';
    G.forEach(function (g) {
      h += '<div class="ovk-g">' + esc(g[0]) + '</div>';
      g[1].forEach(function (r) {
        var on = c.is(r[0]), ht = hint(r[0]);
        h += '<button type="button" class="ovk-r' + (on ? ' on' : '') + '" data-ovkk="' + r[0] + '" aria-pressed="' + on + '"><i class="ovk-bx">' + (on ? '✓' : '') + '</i><span class="ovk-ic">' + r[1] + '</span><b>' + esc(r[2]) + '</b><small' + (ht ? ' class="ovk-ht"' : '') + '>' + esc(ht || r[3]) + '</small></button>';
      });
    });
    h += where === 'ov' ? '<div class="ovk-f">위치 · 진하기 · 이 버튼 숨기기는 야고비 <b>⚙ 설정 › 경기 중</b> · Alt를 누른 채 끌면 옮겨요</div>'
      : '<div class="ovk-f"><span>위치 · 진하기 · 크기는</span><button type="button" data-ovkset="1">⚙ 설정 › 경기 중 ›</button></div>';
    return h + '</div>';
  }
  function pillHtml() {
    var c = K(), n = c.count();
    return '<button type="button" class="ovk-pill' + (n ? '' : ' none') + (S.open ? ' open' : '') + '" data-ovkopen="1" title="FM 위에 띄우는 것 켜고 끄기">👁 오버레이 <b>' + (n ? n + '/' + c.rows.length : '꺼짐') + '</b><i>' + (S.open ? '접기 ▴' : '▾') + '</i></button>';
  }
  var S = { open: false, sent: '', hot: '', last: 0, leftAt: 0, fk: '' };
  function act(t, where) {
    var c = K(); if (!t) return false;
    var r = t.closest('[data-ovkk]'), a = t.closest('[data-ovkall]');
    if (r) { var k = r.getAttribute('data-ovkk'); c.set(k, !c.is(k)); return true; }
    if (a && !a.disabled) { if (a.getAttribute('data-ovkall') === 'off') c.allOff(); else c.back(); return true; }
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
    var html = pillHtml() + (S.open ? listHtml('ov') : '');
    if (root.__h !== html) { root.__h = html; root.innerHTML = html;
      // a short screen (1366×768 at 125 %…): the window may be only __ovMax tall, so the list scrolls inside instead of being cut
      var lst = root.querySelector('.ovk'), mx = +window.__ovMax || 0, pl = root.querySelector('.ovk-pill'); if (lst && mx >= 200) { lst.style.maxHeight = (mx - (pl ? pl.offsetHeight : 34) - 4) + 'px'; lst.style.overflowY = 'auto'; } }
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
      if (t.closest('[data-ovkopen]')) { S.open = !S.open; S.leftAt = 0; S.fk = ''; ovRedraw(); return; }
      act(t, 'ov'); ovRedraw();
    });
    document.addEventListener('mouseover', function (e) { S.leftAt = 0; flashAt(e.target); });
    document.documentElement.addEventListener('mouseleave', function () { S.fk = ''; if (S.open) S.leftAt = Date.now(); });
  }

  var cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    var s = document.createElement('style'); s.id = 'ovkCss';
    s.textContent = [
      /* the list (both places) */
      '.ovk{width:340px;box-sizing:border-box;background:var(--panel,#121722);color:var(--ink,#e8ecf2);font-size:13.5px;line-height:1.3}',
      '.ovk-h{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;padding:10px 12px 8px;border-bottom:1px solid var(--line,#232a3a)}',
      '.ovk-h b{display:block;font-size:14.5px}.ovk-h small{display:block;margin-top:2px;font-size:12px;color:var(--muted,#8b95a4)}.ovk-h small em{font-style:normal;font-weight:700;color:var(--ink,#e8ecf2)}',
      '.ovk-x{flex:none;width:26px;height:26px;border-radius:6px;border:1px solid transparent;background:transparent;color:var(--muted,#8b95a4);font-size:14px;cursor:pointer}.ovk-x:hover{border-color:var(--line,#2c323c);color:var(--ink,#e8ecf2)}',
      '.ovk-all{display:flex;gap:8px;padding:9px 12px;border-bottom:1px solid var(--line,#232a3a)}',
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
      '.ovk-f{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px;padding:8px 12px 10px;border-top:1px solid var(--line,#232a3a);font-size:12px;color:var(--muted,#8b95a4)}',
      '.ovk-f button{border:0;background:transparent;color:#7cc4ff;font:inherit;font-weight:700;cursor:pointer;padding:0}.ovk-f b{color:var(--ink,#e8ecf2)}',
      '[data-theme="light"] .ovk-off{background:#fde8e5;color:#a3271c;border-color:#f1b5ab}[data-theme="light"] .ovk-on{background:#e3f5e8;color:#1d7a45;border-color:#a9dcb8}[data-theme="light"] .ovk-f button{color:#1f6fb8}[data-theme="light"] .ovk-r small.ovk-ht{color:#9a6a00}',
      /* B: popover in 매치센터 */
      '.ovk-pop{position:fixed;z-index:9990;border:1px solid var(--line,#2c323c);border-radius:10px;box-shadow:0 14px 36px rgba(0,0,0,.5);overflow:auto;background:var(--panel,#121722)}',
      '.ovk-pop .ovk{border-radius:10px}',
      /* A: the window over FM (always dark, like the other windows there) */
      'html.overlay #ovRoot.ckwin{display:inline-block;position:absolute;left:0;top:0;width:max-content;max-width:none;background:transparent;padding:0;--panel:#121722;--ink:#eef2f8;--line:#2b3345;--muted:#8b96aa}',
      'html.overlay #ovRoot.ckwin .ovk-pill{display:flex;align-items:center;gap:7px;height:34px;padding:0 12px;border-radius:8px;border:1px solid #f5c96b;background:#121722;color:#fff;font:inherit;font-size:14px;font-weight:800;cursor:pointer;white-space:nowrap}',
      'html.overlay #ovRoot.ckwin .ovk-pill b{color:#8b96aa;font-weight:700}html.overlay #ovRoot.ckwin .ovk-pill.none{border-color:#6b2c25}html.overlay #ovRoot.ckwin .ovk-pill.none b{color:#ffb4a8}',
      'html.overlay #ovRoot.ckwin .ovk-pill i{font-style:normal;color:#8b96aa;font-size:11px}',
      /* open: the button becomes the list's title strip (the window is one opaque box, so no gap beside or under the button) */
      'html.overlay #ovRoot.ckwin .ovk-pill.open{width:340px;box-sizing:border-box;border-radius:10px 10px 0 0;border-color:#2b3345;border-bottom:0;justify-content:flex-start}html.overlay #ovRoot.ckwin .ovk-pill.open i{margin-left:auto;font-size:12px}',
      'html.overlay #ovRoot.ckwin .ovk{border:1px solid #2b3345;border-top-color:#232a3a;border-radius:0 0 10px 10px;overflow:hidden}',
      'html.overlay #ovRoot.ckwin .ovk-f{display:block;line-height:1.5}html.overlay #ovRoot.ckwin .ovk-h{display:none}'
    ].join('\n');
    document.head.appendChild(s);
  }
  Y.mods = Y.mods || {};
  Y.mods.ovck = { toggleMc: toggleMc, close: close, ovTick: ovTick, isOpen: function () { return isOv ? S.open : !!pop; }, listHtml: listHtml };
})();
