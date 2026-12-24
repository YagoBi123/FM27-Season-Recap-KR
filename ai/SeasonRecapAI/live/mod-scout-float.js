/* 스카우팅에 들어온 뒤에만 로드한다. 원래 선수 비교의 명단과 계산을 그대로 쓴다. */
(function () {
  'use strict';
  var Y = window.YG;
  if (!Y || !Y.mods || Y.mods.scoutfloat) return;
  var H, owner, selected = [], slot = '', visible = false, mini = false, mode = 'slot';
  var edit = -1, replacement = '', position = null, drag = null, panel, watch, notice = '';
  var esc = Y.esc, colors = ['#86dbff', '#ffd07a', '#91e6ac'];
  function allowed() {
    return !!(Y.state.data && Y.state.view === 'scout' && Y.state.scTab !== 'blind' && Y.mods.cmp && H);
  }
  function model() {
    var d = Y.state.data;
    return Y.cmpModel ? Y.cmpModel(d) : Y.scModel(d);
  }
  function career(d) { return Y.careerKey(d, 'scoutfloat'); }
  function resetPicker() { edit = -1; replacement = ''; notice = ''; }
  function newCareer(d) {
    owner = career(d); selected = []; position = null; visible = mini = false; slot = ''; mode = 'slot'; resetPicker();
    try {
      var point = JSON.parse(localStorage.getItem(owner) || 'null');
      if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) position = point;
    } catch (e) {}
  }
  function current() {
    return allowed() && owner === career(Y.state.data);
  }
  function unique(M, key) {
    var hits = Y.mods.cmp.candidates(M, H, key);
    return hits.length === 1 && hits[0].key === key ? hits[0] : null;
  }
  function picks() {
    return Y.mods.cmp.picks(Y.state.data, model(), H);
  }
  function keys() { return current() ? selected.slice() : []; }
  function check(pl) {
    return '<input type="checkbox" data-sfcmp="' + esc(pl.key) + '" aria-label="' + esc(pl.name) + ' 비교에 넣기"' +
      (keys().indexOf(pl.key) >= 0 ? ' checked' : '') + '>';
  }
  function updateMarks() {
    document.querySelectorAll('[data-sfcmp]').forEach(function (el) {
      var has = selected.indexOf(el.getAttribute('data-sfcmp')) >= 0;
      if (el.type === 'checkbox') el.checked = has;
      else el.setAttribute('aria-pressed', String(has));
    });
    document.querySelectorAll('[data-sfcmp-count]').forEach(function (el) { el.textContent = selected.length; });
  }
  // The main tab can hold four. Keep the fourth in the saved list while showing
  // up to three here. Adding at capacity requires an explicit choice.
  function commit(next) {
    if (!current()) return;
    if (next.length > 4 || new Set(next).size !== next.length) return;
    var d = Y.state.data, M = model();
    if (!next.every(function (key) { return unique(M, key); })) return sync(d, slot, H);
    Y.mods.cmp.setPicks(d, H, next);
    selected = next.slice(); resetPicker(); visible = !!selected.length;
    updateMarks(); paint();
    if (Y.state.scTab === 'cmp') Y.renderScout(d);
  }
  function toggle(key) {
    if (!current() || !unique(model(), key)) return;
    var next = selected.slice(), i = next.indexOf(key);
    mini = false;
    if (i >= 0) next.splice(i, 1);
    else if (next.length >= 3) {
      resetPicker(); replacement = key; visible = true; updateMarks(); paint(); return;
    } else next.push(key);
    commit(next);
  }
  function setSlot(s) {
    var k = s && s.k || s;
    if (Y.mods.cmp.slotKeys(k).length) slot = k;
  }
  function open(ids, at) {
    if (!current()) return;
    setSlot(at); resetPicker(); mini = false; visible = true;
    if (Array.isArray(ids) && ids.length) {
      var M = model(), next = Array.from(new Set(ids)).slice(0, 3);
      if (!next.every(function (key) { return unique(M, key); })) {
        notice = '목록에서 선수를 다시 확인해 주세요.'; paint(); return;
      }
      if (selected.length === 4) {
        var extra = selected.slice().reverse().find(function (key) { return next.indexOf(key) < 0; });
        if (extra) next.push(extra);
      }
      commit(next);
    }
    if (selected.length < 2) edit = selected.length;
    paint();
    if (edit >= 0) focusSearch();
  }
  function hide() {
    if (watch) watch.disconnect();
    if (panel) panel.remove();
    panel = watch = drag = null;
  }
  function close() { visible = false; resetPicker(); hide(); }
  function sync(d, at, helpers) {
    if (helpers) H = helpers;
    if (!allowed() || Y.state.data !== d) { hide(); return; }
    if (owner !== career(d)) newCareer(d);
    setSlot(at || Y.state.scSlot);
    var ids = picks().map(function (pl) { return pl.key; });
    if (selected.length !== ids.length || ids.some(function (k, i) { return selected[i] !== k; })) {
      // The existing comparison tab and player sheets also write this list.
      if (selected.length && ids.some(function (k) { return selected.indexOf(k) < 0; }) && Y.state.scTab !== 'cmp') visible = true;
      resetPicker(); selected = ids;
    }
    updateMarks();
    if (visible) paint(); else hide();
  }
  function place() {
    if (!panel || !panel.isConnected) return;
    // The app uses body.zoom. Pointer coordinates and saved positions are viewport pixels.
    var z = panel.currentCSSZoom || parseFloat(getComputedStyle(document.body).zoom) || 1;
    panel.style.maxHeight = Math.max(1, (innerHeight - 16) / z) + 'px';
    panel.style.maxWidth = Math.max(1, (innerWidth - 16) / z) + 'px';
    var r = panel.getBoundingClientRect(), start = position || { x: innerWidth - r.width - 16, y: innerHeight - r.height - 16 };
    function clamp(n, max) { return Math.max(6, Math.min(max - 6, n)) / z + 'px'; }
    panel.style.left = clamp(start.x, innerWidth - r.width);
    panel.style.top = clamp(start.y, innerHeight - r.height);
  }
  function remember() {
    if (!panel) return;
    // Remember the clamped target, not an intermediate frame of a skin transition.
    var z = panel.currentCSSZoom || parseFloat(getComputedStyle(document.body).zoom) || 1;
    position = { x: Math.round(parseFloat(panel.style.left) * z), y: Math.round(parseFloat(panel.style.top) * z) };
    try { localStorage.setItem(owner, JSON.stringify(position)); } catch (e) {}
  }
  function button(action, label, text, cls) {
    return '<button type="button" class="' + (cls || '') + '" data-sf-action="' + esc(action) +
      '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + text + '</button>';
  }
  function options(q) {
    if (!current() || !panel) return;
    var box = panel.querySelector('.sf-options');
    if (!box) return;
    function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    var query = norm(q).trim(), M = model(), rows = [];
    // Bounded DOM even when the world search contains many thousands of names.
    for (var i = 0; i < M.all.length && rows.length < 60; i++) {
      var pl = M.all[i];
      if (selected.indexOf(pl.key) >= 0 || query && norm(pl.name + ' ' + (pl.club || '')).indexOf(query) < 0) continue;
      if (!/^i\d+$/.test(pl.key) && !unique(M, pl.key)) continue;
      var sub = [pl.mine ? '우리 팀' : pl.club, pl.pos, pl.age ? pl.age + '세' : '', pl.raw && pl.raw.id != null ? 'ID ' + pl.raw.id : ''].filter(Boolean);
      rows.push(button('pick:' + pl.key, pl.name + ' 선택', '<b>' + esc(pl.name) + '</b><span>' + esc(sub.join(' · ')) + '</span>'));
    }
    box.innerHTML = rows.join('') || '<p>조건에 맞는 다른 선수가 없어요.</p>';
    box.scrollTop = 0; place();
  }
  function picker(players, query) {
    var title = edit < players.length ? players[edit].name + ' 대신 넣기' : '비교할 선수 추가';
    return '<div class="sf-bar"><b>' + esc(title) + '</b>' + button('cancel', '선택 취소', '취소') + '</div>' +
      '<input type="search" autocomplete="off" aria-label="비교할 선수 또는 구단 찾기" placeholder="선수 또는 구단 찾기" value="' + esc(query) + '">' +
      '<div class="sf-options"></div>';
  }
  function swap(players, incoming) {
    return '<div class="sf-bar"><b>' + esc(incoming.name) + ' 선수를 넣으려면 한 명을 빼세요.</b>' + button('cancel', '교체 취소', '취소') +
      '</div><div class="sf-options">' + players.map(function (pl, i) {
        return button('swap:' + i, pl.name + ' 대신 ' + incoming.name + ' 넣기', '<b>' + esc(pl.name) + '</b><span>' + esc(pl.pos) + '</span>');
      }).join('') + '</div>';
  }
  function table(players) {
    var C = Y.mods.cmp, ks = C.slotKeys(slot), useSlot = mode === 'slot' && ks.length;
    var rows = players.length >= 2 ? C.rows(players, useSlot ? ks : null, H) : [];
    var modes = players.length < 2 ? '' : '<div class="sf-bar">' +
      (ks.length ? button('slot', '자리 핵심 능력치', '자리 핵심', useSlot ? 'sf-active' : '') : '') +
      button('gap', '차이가 큰 항목', '차이가 큰 항목', useSlot ? '' : 'sf-active') + '<small>▲ 앞선 값 · 20점 기준</small></div>';
    var persons = players.map(function (pl, i) {
      var title = [pl.name, pl.club, pl.pos].filter(Boolean).join(' · ');
      return '<th scope="col"><div class="sf-col" style="--sf-person:' + colors[i] + '">' +
        button('edit:' + i, title + ' 교체', '<b>' + esc(H.lastName(pl.name)) + '</b><small>' + esc(pl.pos || '아직 없음') + ' ↔</small>', 'sf-person') +
        button('drop:' + i, pl.name + ' 빼기', '×', 'sf-remove') + '</div></th>';
    }).join('');
    var attrs = rows.map(function (row) {
      return '<tr data-sf-row="' + esc(row.key) + '"><th scope="row">' + esc(row.label) + '</th>' +
        row.cells.map(function (cell) {
          return '<td data-sf-player="' + esc(cell.id) + '"' + (cell.best ? ' class="sf-best"' : '') + '>' + esc(cell.text) + (cell.best ? ' ▲' : '') + '</td>';
        }).join('') + '</tr>';
    }).join('');
    var terms = [
      ['나이', function (pl) { return pl.age ? pl.age + '세' : ''; }],
      ['몸값', H.scMoneyText], ['주급', H.scWageText], ['계약', Y.scContract]
    ].map(function (term) {
      return '<tr><th scope="row">' + term[0] + '</th>' + players.map(function (pl) {
        var t = term[1](pl);
        return '<td>' + esc(t && t !== '–' ? t : '읽을 수 없음') + '</td>';
      }).join('') + '</tr>';
    }).join('');
    var message = players.length < 2 ? '한 명 더 고르면 능력치를 비교할 수 있어요.' :
      rows.length ? '' : useSlot ? '이 자리에서 확인한 능력치가 없어요.' : '함께 확인한 능력치 중 2점 이상 차이 나는 항목이 없어요.';
    return modes + '<table aria-label="선수 비교"><thead><tr><th scope="col">' +
      (players.length < 3 ? button('edit:' + players.length, '선수 한 명 추가', '＋ 추가', 'sf-add') : '선수 교체') +
      '</th>' + persons + '</tr></thead><tbody>' + attrs + terms + '</tbody></table>' +
      (message ? '<p>' + message + '</p>' : '') +
      (selected.length > 3 ? '<p>네 번째 선수는 전체 비교에서 확인하세요.</p>' : '') +
      '<div class="sf-bar sf-foot">' + button('clear', '비교 목록 모두 비우기', '비우기') +
      '<small>이름을 눌러 교체할 수 있어요.</small>' + (players.length > 1 ? button('full', '선수 비교 탭과 그래프 보기', '전체 비교 ›') : '') + '</div>';
  }
  function focusSearch() {
    var q = panel && panel.querySelector('input');
    if (q) q.focus({ preventScroll: true });
  }
  function paint() {
    if (!current() || !visible) { hide(); return; }
    var players = picks().slice(0, 3);
    if (!players.length && edit < 0) { close(); return; }
    if (!panel) mount();
    var q = panel.querySelector('input'), focus = q && q === document.activeElement, query = q ? q.value : '';
    var head = '<div class="sf-grip" tabindex="0" aria-label="비교 창 이동" title="끌거나 방향키로 이동 · Home으로 위치 초기화">' +
      '<span aria-hidden="true">⠿</span><b>선수 비교</b><strong>' + players.length + '/3</strong>' +
      (mini || !slot ? '' : '<small>' + esc(Y.DK_KO && Y.DK_KO[slot] || slot) + '</small>') +
      '<div>' + button('mini', mini ? '비교 창 펼치기' : '비교 창 최소화', mini ? '□' : '−') +
      button('close', '비교 창 닫기 · 선택 유지', '×') + '</div></div>';
    var incoming = replacement && unique(model(), replacement);
    var body = mini ? '' : '<div class="sf-body">' + (notice ? '<p>' + esc(notice) + '</p>' : '') +
      (incoming ? swap(players, incoming) : edit >= 0 ? picker(players, query) : table(players)) + '</div>';
    panel.classList.toggle('sf-mini', mini);
    panel.innerHTML = head + body;
    if (!mini && edit >= 0) { options(query); if (focus) focusSearch(); }
    place();
  }
  function action(e) {
    e.stopPropagation();
    var b = e.target.closest('[data-sf-action]');
    if (!b || !current()) return;
    var raw = b.getAttribute('data-sf-action'), cmd = raw.split(':')[0], arg = raw.slice(cmd.length + 1);
    var next = selected.slice(), i = Number(arg);
    if (cmd === 'close') return close();
    if (cmd === 'clear') return commit([]);
    if (cmd === 'mini') mini = !mini;
    if (cmd === 'slot' || cmd === 'gap') mode = cmd;
    if (cmd === 'edit') edit = i;
    if (cmd === 'cancel') resetPicker();
    if (cmd === 'drop') { next.splice(i, 1); return commit(next); }
    if (cmd === 'swap' && replacement && next[i]) { next[i] = replacement; return commit(next); }
    if (cmd === 'pick' && edit >= 0 && edit < 3) { next[edit] = arg; return commit(next); }
    if (cmd === 'full') {
      mini = true;
      var x = document.querySelector('.sc-ov .tw-x');
      if (x) x.click();
      Y.state.scTab = 'cmp'; Y.renderScout(Y.state.data); window.scrollTo(0, 0);
    }
    paint();
    if (cmd === 'edit') focusSearch();
    if (cmd === 'mini' && panel) panel.querySelector('[data-sf-action="mini"]').focus({ preventScroll: true });
  }
  function keydown(e) {
    e.stopPropagation();
    if (e.isComposing || !current()) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (edit >= 0 || replacement) { resetPicker(); paint(); } else close();
      return;
    }
    if (e.target.tagName === 'INPUT' && e.key === 'Enter') {
      var hit = panel.querySelector('.sf-options button'); if (hit) hit.click();
      return;
    }
    if (!e.target.matches('.sf-grip')) return;
    if (e.key === 'Home') {
      position = null; try { localStorage.removeItem(owner); } catch (err) {}
      place(); e.preventDefault(); return;
    }
    var delta = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (!delta) return;
    var r = panel.getBoundingClientRect(), step = e.shiftKey ? 40 : 12;
    e.preventDefault();
    position = { x: r.left + delta[0] * step, y: r.top + delta[1] * step };
    place(); remember();
  }
  function mount() {
    panel = document.createElement('section');
    panel.id = 'scout-float'; panel.setAttribute('aria-label', '선수 비교 창');
    document.body.appendChild(panel);
    panel.addEventListener('click', action);
    panel.addEventListener('keydown', keydown);
    panel.addEventListener('input', function (e) { e.stopPropagation(); options(e.target.value); });
    panel.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('button') || !e.target.closest('.sf-grip')) return;
      var r = panel.getBoundingClientRect();
      drag = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top };
      panel.setPointerCapture(e.pointerId); e.preventDefault();
    });
    panel.addEventListener('pointermove', function (e) {
      if (!drag || drag.id !== e.pointerId) return;
      position = { x: e.clientX - drag.dx, y: e.clientY - drag.dy };
      place();
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (name) {
      panel.addEventListener(name, function (e) {
        if (!drag || drag.id !== e.pointerId) return;
        if (name === 'pointerup') {
          position = { x: e.clientX - drag.dx, y: e.clientY - drag.dy };
          place();
        }
        drag = null; remember();
      });
    });
    if (window.ResizeObserver) {
      watch = new ResizeObserver(function () { if (!drag) place(); }); watch.observe(panel);
    }
  }
  // Capture before delegated row clicks, preserving native checkbox activation.
  window.addEventListener('click', function (e) {
    if (!current() || !e.target.closest) return;
    var b = e.target.closest('[data-sfcmp],[data-sfcmp-open]');
    if (!b) {
      // Let a native label activate its checkbox, without opening the enclosing player row.
      var label = e.target.closest('label');
      if (label && label.querySelector('[data-sfcmp]')) e.stopPropagation();
      return;
    }
    if (b.disabled) return;
    e.stopPropagation();
    if (b.type !== 'checkbox') e.preventDefault();
    if (b.hasAttribute('data-sfcmp-open')) open();
    else toggle(b.getAttribute('data-sfcmp'));
  }, true);
  window.addEventListener('resize', place);
  window.addEventListener('yagobi:view', function () {
    if (!allowed()) hide();
    else sync(Y.state.data, Y.state.scSlot, H);
  });
  Y.mods.scoutfloat = { sync: sync, keys: keys, check: check, toggle: toggle, open: open, close: close, hide: hide };
})();
