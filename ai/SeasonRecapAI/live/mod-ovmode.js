/* Yagobi · overlay modes. The mask only filters presentation. Never write piece settings. */
(function () {
  'use strict';
  var Y = window.YG;
  if (!Y) return;
  Y.mods = Y.mods || {};
  if (Y.mods.ovmode) return;

  var KEY = 'yagobi.ovmode';
  var modes = [
    ['broadcast', '방송', '켜 둔 조각을 모두 보여요'],
    ['basic', '기본', '선수 기록 판 · 팬 채팅 · GOAL'],
    ['minimal', '최소', 'GOAL · 비서 긴급 알림']
  ];
  var current = read(), alert = null, held = '';
  function read() {
    var value;
    try { value = localStorage.getItem(KEY); } catch (e) { }
    return value === 'minimal' || value === 'basic' ? value : 'broadcast';
  }
  function allows(piece) {
    if (current === 'broadcast' || piece === 'goal') return true;
    return current === 'basic' ? piece === 'pp' || piece === 'chat' : piece === 'urgent';
  }

  // Same risk tags as the native caption feed. Never promote a regular tip, greeting,
  // pinned line or message from another match just because the caption was visible.
  function urgentEvent(ev, tip) {
    if (!ev || typeof ev.text !== 'string' || !ev.text.trim() || /승리\s*확률/.test(ev.text + (ev.nx || ''))) return false;
    if (ev.urgent === true) return true;
    if (ev.tone && ev.tone !== 'r') return false;
    var k = ev.k || ev.kind || '';
    var id = ev.tipId || ((k === 'tip' || k === 'tired') && tip) || ev.id || k;
    if (id === 'subtime' && ev.subRisk) id = ev.subRisk;
    var kind = String(id).split(':')[0].toLowerCase().replace(/[-_]/g, '');
    if (ev.tone === 'r') return true;
    if (/^(inj|injury|injuryrisk|knock|knockrisk|card|secondyellow|secondyellowrisk|redrisk|oppshape|opptactic|oppshapechange|opptacticchange|tired|tiredmany)$/.test(kind)) return true;
    var fit = ev.cond != null ? ev.cond : ev.fitness;
    return /^(subneeded|subtime)$/.test(kind) && !!(ev.injured || ev.inj || ev.redRisk || (Number.isFinite(fit) && fit >= 0 && fit <= 65));
  }
  function urgent(feed, mid, m, now) {
    if (current !== 'minimal' || !m || !m.live || m.done || /half\s*-?\s*time|^HT$|full\s*-?\s*time|^FT$|종료|하프타임/i.test(m.period || '')) {
      alert = null; held = ''; return null;
    }
    if (alert && (alert.mid !== mid || now < alert.at || now - alert.at >= alert.hold)) alert = null;
    var stop = m.playing === 'False' || m.overview === 'True';
    var at = feed && +feed.at;
    if (feed && feed.id === mid && Number.isSafeInteger(at) && at > 0 && at <= now && now - at < 60000 && urgentEvent(feed.ev, feed.tip)) {
      var token = mid + '|' + at + '|' + (feed.seq || '');
      if (!alert || alert.token !== token) {
        if (stop && now - at < 6000) held = token;
        else if (!stop && (token === held || now - at < 6000)) {
          alert = Object.assign({}, feed.ev, { at: token === held ? now : at, hold: 6000, mid: mid, token: token });
          held = '';
        }
      }
    }
    return stop ? null : alert;
  }

  function paint(row) {
    var buttons = row.querySelectorAll('button[data-ovmode]');
    for (var i = 0; i < buttons.length; i++) {
      var active = buttons[i].getAttribute('data-ovmode') === current;
      buttons[i].setAttribute('aria-pressed', active ? 'true' : 'false');
      if (active) row.querySelector('[role="status"]').textContent = modes[i][2];
    }
  }
  function sync() {
    var next = read();
    if (next !== current) { current = next; alert = null; held = ''; }
    [].forEach.call(document.querySelectorAll('.yg-ovmode'), paint);
  }
  function choose(value, apply) {
    if (value !== 'broadcast' && value !== 'basic' && value !== 'minimal') return false;
    try { localStorage.setItem(KEY, value); } catch (e) { return false; }
    sync();
    if (apply) apply();
    return true;
  }
  function styles() {
    if (document.getElementById('yg-ovmode-css')) return;
    var style = document.createElement('style'); style.id = 'yg-ovmode-css';
    style.textContent = [
      '.yg-ovmode:not(.st-hide){display:flex;flex-wrap:wrap;align-items:center;gap:9px 16px;grid-column:1/-1;box-sizing:border-box;width:100%;padding:11px 14px;margin:0 0 10px;border:1px solid #343842;border-radius:12px;background:#15181e;color:#f6f7fb;line-height:1.4}',
      '.yg-ovmode .om-title{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:800;white-space:nowrap}',
      '.yg-ovmode .om-title svg{width:19px;height:19px;color:#ffba33;flex:none}',
      '.yg-ovmode .om-buttons{display:inline-flex;gap:4px;padding:3px;border-radius:30px;background:#0c0e13}',
      '.yg-ovmode .om-buttons button{display:inline-block;min-width:54px;cursor:pointer;padding:6px 12px;border:none;border-radius:24px;background:transparent;color:#c6cad4;font:inherit;font-size:13px;font-weight:700;line-height:1.5;box-shadow:none;white-space:nowrap}',
      '.yg-ovmode .om-buttons button:hover{background:#2b303a;color:#fff}',
      '.yg-ovmode .om-buttons button:focus-visible{outline:2px solid #f4f7ff;outline-offset:2px}',
      '.yg-ovmode .om-buttons button[aria-pressed=true]{background:#ffb62b;color:#211500;font-weight:900}',
      '.yg-ovmode .om-summary{font-size:13px;font-weight:600;color:#d9ddea;word-break:keep-all}',
      '.yg-ovmode .om-keep{font-size:13px;font-weight:500;color:#c6cad4;margin-left:auto;word-break:keep-all}',
      '.yg-ovmode .om-width{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;flex:1 0 100%;padding-top:9px;border-top:1px solid #414653;font-size:13px}',
      '.yg-ovmode .om-width select{border:1px solid #676e80;border-radius:7px;color:#f6f7fb;background:#15181e;font:inherit;padding:6px 9px;min-height:34px}',
      '.yg-ovmode .om-width .om-buttons{flex-wrap:wrap;border-radius:12px}',
      '.yg-ovmode .om-width .om-buttons button{padding-inline:9px}',
      '.yg-ovmode .om-width output{font-weight:700;color:#f6f7fb}'
    ].join('\n');
    document.head.appendChild(style);
  }
  // The host zoom has a 60% floor and scales the type as well. Apply
  // presets through the same per-window width field used by edge drags.
  function widths(row) {
    var key = 'yagobi.ovbox', bases = {chat:486, cap:580, pp:600};
    var bar = document.createElement('div');
    bar.className = 'om-width';
    bar.innerHTML = '<b>창 너비</b><select aria-label="너비를 바꿀 창"><option value="chat">팬 채팅</option><option value="cap">비서 자막 단독 창</option><option value="pp">선수 기록 판</option></select>' +
      '<div class="om-buttons" role="group" aria-label="기준 너비 비율">' + [50,75,100,0].map(function (n) {
        return '<button type="button" data-om-width="' + n + '">' + (n ? n + '%' : '자동') + '</button>';
      }).join('') + '</div><output aria-live="polite"></output>' +
      '<span class="om-keep">글자 크기는 그대로예요. 채팅에 고정한 자막은 채팅 너비를 따라요.</span>';
    row.appendChild(bar);
    var pick = bar.querySelector('select'), label = bar.querySelector('output');
    function update(percent) {
      try {
        var boxes = JSON.parse(localStorage.getItem(key) || '{}'), id = pick.value;
        if (!boxes || typeof boxes !== 'object' || Array.isArray(boxes) || !bases[id]) throw Error();
        var box = boxes[id] || {}, base = bases[id];
        if (typeof box !== 'object' || Array.isArray(box)) throw Error();
        if (percent != null) {
          if (percent) {
            box.w = Math.round(base * percent / 100);
            if (id === 'pp') box.pw = 1;
          } else { delete box.w; delete box.pw; }
          if (Object.keys(box).length) boxes[id] = box; else delete boxes[id];
          localStorage.setItem(key, JSON.stringify(boxes));
        }
        var w = (id !== 'pp' || box.pw === 1) && +box.w || 0;
        label.textContent = (w ? '설정 ' + w + 'px' : '자동') + ' · 기준 ' + base + 'px';
        [].forEach.call(bar.querySelectorAll('[data-om-width]'), function (button) {
          button.setAttribute('aria-pressed', w === Math.round(base * +button.dataset.omWidth / 100) ? 'true' : 'false');
        });
      } catch (e) { label.textContent = '창 너비 설정을 읽거나 저장할 수 없어요.'; }
    }
    pick.addEventListener('change', function () { update(); });
    bar.addEventListener('click', function (e) {
      var n = e.target.getAttribute('data-om-width');
      if (/^(50|75|100|0)$/.test(n)) update(+n);
    });
    row.closest('#st-match').addEventListener('click', function (e) {
      if (e.target.closest('[data-ovzreset]')) queueMicrotask(function () { update(); });
    });
    update();
  }
  function mount(dialog, apply) {
    var anchor = dialog.querySelector('#st-match .st-olay');
    if (!anchor || dialog.querySelector('.yg-ovmode')) return;
    styles();
    var row = document.createElement('div');
    row.className = 'yg-ovmode';
    row.setAttribute('data-sttxt', '오버레이 모드 방송 기본 최소 선수 기록 판 팬 채팅 GOAL 골 비서 긴급 알림 창 크기 너비 50 75 100');
    row.innerHTML = '<span class="om-title"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="2.5" y="4" width="19" height="13" rx="2.5"/><path d="M8 21h8M12 17v4M6 13h4M6 10h7"/></svg>오버레이 모드</span>'
      + '<div class="om-buttons" role="group" aria-label="오버레이 모드">' + modes.map(function (m) {
        return '<button type="button" data-ovmode="' + m[0] + '" title="' + m[2] + '">' + m[1] + '</button>';
      }).join('') + '</div><span class="om-summary" role="status"></span>'
      + '<span class="om-keep">직접 끈 항목은 계속 꺼져요</span>';
    row.addEventListener('click', function (e) {
      var value = e.target.getAttribute('data-ovmode');
      if (value && value !== current && !choose(value, apply)) {
        row.querySelector('[role="status"]').textContent = '모드를 저장할 수 없어요. 저장 공간을 확인해 주세요.';
      }
    });
    anchor.parentNode.insertBefore(row, anchor);
    paint(row);
    widths(row);
  }
  Y.mods.ovmode = { mount: mount, allows: allows, urgent: urgent, sync: sync, choose: choose };
})();
