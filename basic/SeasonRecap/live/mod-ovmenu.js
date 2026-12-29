// The same stage and the same saved positions as Alt+drag. Only the last change
// is held in memory, and only while this arrangement is open.
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.ovmenu) return;
  const ARR = 'yagobi.arrange.', OV = 'yagobi.overlay', FC = 'yagobi.fanchat', CO = 'yagobi.coach',
    ZOOM = 'yagobi.ovzoom', BOX = 'yagobi.ovbox', CAP = 'yagobi.stage.cap';
  const names = { chat:'팬 채팅', board:'정보판', scorer:'득점 카드', cap:'비서' };
  const switches = { rec:'위에 경기 기록', pp:'위에 선수 기록', ball:'공을 보고 떠드는 말' };
  function data(key) { try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (_) { return {}; } }
  function limit(n, lo, hi) { return Math.max(lo, Math.min(n, hi)); }
  function beside(r, w, h, W, H, gap) {
    const right = r.right + gap, left = r.left - gap - w, below = r.bottom + gap, above = r.top - gap - h;
    let x = r.left + (r.width - w) / 2, y = r.top + (r.height - h) / 2;
    if (right + w <= W) x = right;
    else if (left >= 0) x = left;
    else if (below + h <= H) y = below;
    else if (above >= 0) y = above;
    else {
      // Reduce the gap before allowing an overlap. If no side fits, cover
      // as little as possible and leave the centre of the sample draggable.
      const room = [W - r.right - w, r.left - w, H - r.bottom - h, r.top - h];
      const i = room.indexOf(Math.max(...room));
      if (i < 2) x = i ? 0 : W - w; else y = i === 2 ? H - h : 0;
    }
    return [Math.round(limit(x, 0, W - w)), Math.round(limit(y, 0, H - h))];
  }
  // [x, y] clear of what FM shows (the GOAL above all), as near to the piece as it goes.
  function clear(at, r, w, h, W, H, gap, keep) {
    const over = (x, y, b) => Math.max(0, Math.min(x + w, b.right) - Math.max(x, b.left)) * Math.max(0, Math.min(y + h, b.bottom) - Math.max(y, b.top));
    const under = (x, y) => keep.reduce((sum, b) => sum + over(x, y, b), 0);
    if (!under(at[0], at[1])) return at;
    const xs = [at[0], W - w, 0], ys = [at[1], H - h, 0];
    for (const b of [r].concat(keep)) { xs.push(b.left - gap - w, b.right + gap); ys.push(b.top - gap - h, b.bottom + gap); }
    let best = Infinity, found = at;
    for (const a of xs) for (const b of ys) {
      const x = Math.round(limit(a, 0, W - w)), y = Math.round(limit(b, 0, H - h));
      const far = Math.max(0, r.left - x - w, x - r.right) + Math.max(0, r.top - y - h, y - r.bottom);
      const cost = under(x, y) + 40 * over(x, y, r) + 20 * far + .1 * (Math.abs(x - at[0]) + Math.abs(y - at[1]));
      if (cost < best) { best = cost; found = [x, y]; }
    }
    return found;
  }
  const css = [
    '#stRoot.editing>.stp{display:none!important}',
    '#ovEasy,#ovEasy *{box-sizing:border-box;word-break:keep-all}',
    '#ovEasy .sample{position:absolute;overflow:hidden;background:#14181e;color:white;border-radius:8px;cursor:move;touch-action:none}',
    '#ovEasy .sample img{display:block;width:100%;pointer-events:none}',
    '#ovEasy .sample:after{content:"";position:absolute;inset:0;border:2px dashed #e1e8f0;border-radius:inherit;pointer-events:none}',
    '#ovEasy .sample.picked{z-index:2}#ovEasy .sample.picked:after{border:3px solid #ffbd45}',
    '#ovEasy .grip{position:absolute;right:0;bottom:0;width:30px;height:30px;cursor:nwse-resize;background:linear-gradient(135deg,transparent 47%,#ffbd45 47%)}',
    '#ovEasy .ovf-row{min-height:0!important}',
    '#ovEasy .ov-fan{padding:10px 14px 14px;font-size:14px;color:white}',
    '#ovEasy .ovf-h{display:flex;gap:10px;align-items:center;font-size:14px;color:#e7eaf1;margin-bottom:8px}',
    '#ovEasy .ovf-h em{margin-left:auto;font-style:normal;color:#ffdc93}',
    '#ovEasy .fc-m{white-space:nowrap;line-height:1.58;animation:none;overflow:hidden;text-overflow:ellipsis}',
    '#ovEasy .fc-n{color:#abd9ff}#ovEasy .fc-m:nth-child(even) .fc-n{color:#ffb8cf}',
    '#ovEasyMenu{position:absolute;z-index:4;transform-origin:0 0;width:320px;padding:13px;background:#14181e;border:1px solid #535e6c;border-radius:12px;color:#f4f6f8;font-size:14px;font-weight:600;line-height:1.35}',
    '#ovEasyMenu header,#ovEasyMenu .row,#ovEasyMenu footer{display:flex;align-items:center;gap:8px}',
    '#ovEasyMenu header{height:30px;font-size:18px;margin-bottom:6px}',
    '#ovEasyMenu .row{height:38px;color:#d5dce5}#ovEasyMenu .row>span{width:80px}',
    '#ovEasyMenu button{font:inherit;border:none;border-radius:7px;background:#313a46;color:#fff;cursor:pointer;min-height:30px;padding:0 8px;white-space:nowrap}',
    '#ovEasyMenu button:hover{background:#485568}#ovEasyMenu :focus-visible{outline:2px solid #ffbd45;outline-offset:1px}',
    '#ovEasyMenu .cycle{margin-left:auto;font-size:13px}',
    '#ovEasyMenu output{color:#fff;min-width:46px;text-align:right;font-variant-numeric:tabular-nums}',
    '#ovEasyMenu input{appearance:none;flex:1;min-width:0;height:32px;padding:0;border:0;margin:0;background:transparent;cursor:pointer}',
    '#ovEasyMenu input::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:linear-gradient(to right,#ffbd45 var(--fill),#55606d var(--fill))}',
    '#ovEasyMenu input::-webkit-slider-thumb{appearance:none;width:18px;height:18px;border-radius:50%;background:white;margin-top:-6px}',
    '#ovEasyMenu hr{height:1px;border:0;background:#3b4654;margin:7px 0}',
    '#ovEasyMenu .row.switch{width:100%;justify-content:space-between;padding:0;background:transparent;border-radius:4px}#ovEasyMenu .switch:hover{color:#ffdc93}',
    '#ovEasyMenu .switch i{width:42px;height:24px;border-radius:12px;background:#55606d;padding:3px}',
    '#ovEasyMenu .switch i:before{content:"";display:block;width:18px;height:18px;border-radius:50%;background:white}',
    '#ovEasyMenu .switch[aria-checked=true] i,#ovEasyMenu button[aria-pressed=true]{background:#ffbd45;color:#17130a}',
    '#ovEasyMenu .switch[aria-checked=true] i:before{margin-left:18px;background:#17130a}',
    '#ovEasyMenu footer{margin-top:10px}#ovEasyMenu footer button{height:34px}#ovEasyMenu footer button,#ovEasyMenu .when button{flex:1}'
  ].join('');
  function open(root, stage) {
    const layer = document.createElement('div'), sheet = document.createElement('style');
    sheet.textContent = css; document.head.appendChild(sheet);
    root.classList.add('editing'); layer.id = 'ovEasy'; root.appendChild(layer);
    let owner = [], selected = '', menu, fields = '', rects = {}, drag, preview, previous, command, session, reload;
    let core, loading, hidden = '', stamp = 0, fm = '', told = '';
    function announce(k) { localStorage.setItem(ARR + k, String(stamp = Math.max(stamp + 1, Date.now()))); }
    function select(k) { selected = k; announce('focus'); stage.fit(); }
    function refresh() {
      if (!owner.length || loading) return;
      loading = true;
      Y.loadMod('ovck', function () {
        if (!layer.isConnected) return;
        core = Y.mods.ovck.core;
        Promise.resolve(core.reload()).then(function () { loading = false; if (layer.isConnected) stage.fit(); });
      }, function () { loading = false; });
    }
    if (!Y.ovckArt) Y.loadMod('ovckart', function () { if (layer.isConnected) stage.fit(); });
    function update(state) {
      const fresh = session !== state.at;
      if (fresh) { session = state.at; previous = command = null; selected = hidden = ''; }
      fm = state.fm || '';
      const next = state.pieces || [];
      if (next.join() !== owner.join() || reload !== state.reload) {
        owner = next; reload = state.reload; hidden = ''; refresh();
      }
      if (!state.n || command === state.n) return;
      command = state.n;
      const k = state.select;
      if (k === 'undo') {
        if (previous) { const undo = previous; previous = null; undo(); }
      } else {
        selected = k === 'on' ? 'chat' : names[k] ? k : '';
        if (selected) hidden = '';
      }
    }
    // Save just the fields that were pressed. Preserve both missing keys and
    // unrelated edits made in the full settings window before Undo.
    function write(rows) {
      const undo = [];
      for (const [key, field, value] of rows) {
        const raw = localStorage.getItem(key), obj = data(key), old = field ? obj[field] : raw;
        if (JSON.stringify(value) === JSON.stringify(old)) continue;
        function put(v, missing) {
          if (!field) { if (v == null) localStorage.removeItem(key); else localStorage.setItem(key, v); return; }
          const now = data(key);
          if (v === undefined) delete now[field]; else now[field] = v;
          if (missing && !Object.keys(now).length) localStorage.removeItem(key);
          else localStorage.setItem(key, JSON.stringify(now));
        }
        put(value, false); undo.push(() => put(old, raw === null));
      }
      if (undo.length) remember(() => { for (let i = undo.length - 1; i >= 0; i--) undo[i](); });
    }
    function remember(fn) { previous = fn; announce('change'); }
    function setPiece(k, attr, val) {
      if (!core || !core.canFm()) return;
      const old = core.piece(core.current().cfg, k)[attr];
      if (old === val) return;
      function put(value) {
        core.schedule({ put: [['pieces.' + k + '.' + attr, value]] }, true);
        if (attr !== 'on') core.timeMirror(core.current());
      }
      put(val); remember(() => { hidden = ''; put(old); });
    }
    function alpha(k) {
      if (k !== 'chat') return limit(+localStorage.getItem(stage.SEE) || 100, 40, 100);
      const op = data(OV).op;
      return op == 1 ? 72 : op >= 40 && op <= 100 ? +op : 100;
    }
    function dimensions(k) {
      if (k !== 'chat') return stage.dim(k) || [k === 'scorer' ? 400 : 600, 1];
      const z = limit(+data(ZOOM).chat || 1, .6, 2);
      return [limit(+(data(BOX).chat || {}).w || 440, 120, 900) * z, z];
    }
    function resize(k, z) {
      const d = dimensions(k);
      return k === 'chat' ? [ZOOM, 'chat', z] : [stage.SIZE, k, stage.clamp(k, d[0] / d[1] * z, z)];
    }
    function commit(k, id, value) {
      if (id === 'size') write([resize(k, value / 100)]);
      else if (id === 'opacity') write([k === 'chat' ? [OV, 'op', value] : [stage.SEE, '', String(value)]]);
      else if (id === 'seconds') setPiece(k, k === 'board' ? 'rot' : 'hold', value);
      else if (id === 'freq') write([[CO, 'freq', value]]);
      else if (id === 'joined') write([[CAP, '', localStorage.getItem(CAP) === 'board' ? null : 'board']]);
      else if (switches[id]) write([[FC, id, data(FC)[id] === false]]);
      else if (id === 'off') {
        if (k === 'chat') write([[OV, 'on', false]]);
        else { if (!core || !core.canFm()) return; setPiece(k, 'on', false); hidden = k; }
        selected = '';
      } else if (id === 'reset') {
        write(k === 'chat' ? [[OV,'place',undefined],[OV,'fx',undefined],[OV,'fy',undefined],[ZOOM,k,undefined],[BOX,k,undefined],[OV,'op',undefined]]
          : [[stage.POS,k,undefined],[stage.SIZE,k,undefined],[stage.SEE,'',null]]);
      }
      stage.fit();
    }
    function fill(el, n) {
      el.value = n;
      el.style.setProperty('--fill', ((n - el.min) * 100 / (el.max - el.min)) + '%');
      el.nextElementSibling.textContent = n + (el.dataset.row === 'seconds' ? '초' : '%');
    }
    function slider(id, name, low, high) {
      return '<label class="row"><span>' + name + '</span><input type="range" data-row="' + id + '" aria-label="' + name + '" min="' + low + '" max="' + high + '"><output></output></label>';
    }
    function toggle(id, label) {
      return '<button type="button" class="row switch" role="switch" data-row="' + id + '">' + label + '<i></i></button>';
    }
    function panel(k, overlap) {
      const time = k !== 'chat' && core && core.canFm() && core.TIMES.find(row => row[0] === k);
      const tag = [k, overlap.join(), !!time].join('/');
      if (tag !== fields) {
        if (menu) menu.remove();
        menu = document.createElement('section'); menu.id = 'ovEasyMenu';
        menu.setAttribute('aria-label', names[k] + ' 설정');
        let extra = '';
        if (k === 'chat') extra = Object.keys(switches).map(id => toggle(id, switches[id])).join('');
        else {
          if (time) extra = slider('seconds', k === 'board' ? '넘기는 시간' : '떠 있는 시간', time[3], time[4]);
          if (k === 'board') extra += toggle('joined', '비서 말 같이 보기');
          if (k === 'cap') extra += '<div class="row when"><span>말하는 때</span>' +
            [['goal','골만'],['normal','보통'],['often','자주']].map(r => '<button data-row="freq" value="' + r[0] + '">' + r[1] + '</button>').join('') + '</div>';
        }
        menu.innerHTML = '<header>' + names[k] + (overlap.length > 1 ? '<button class="cycle">겹침 ' + (overlap.indexOf(k) + 1) + '/' + overlap.length + '</button>' : '') + '</header>' +
          slider('size','크기', k === 'chat' ? 60 : 70, k === 'chat' ? 200 : 160) + slider('opacity','투명도',40,100) +
          (extra ? '<hr>' + extra : '') + '<footer><button data-row="reset">처음대로</button><button data-row="off">그만 보기</button></footer>';
        menu.onclick = e => {
          const b = e.target.closest('button'); if (!b) return;
          if (b.classList.contains('cycle')) select(overlap[(overlap.indexOf(k) + 1) % overlap.length]);
          else commit(k, b.dataset.row, b.value);
        };
        menu.oninput = e => { preview = e.target; fill(preview, +preview.value); };
        menu.onchange = e => { preview = null; commit(k, e.target.dataset.row, +e.target.value); };
        menu.onpointercancel = () => { preview = null; stage.fit(); };
        layer.appendChild(menu); fields = tag;
      }
      for (const el of menu.querySelectorAll('input')) {
        if (preview === el) continue;
        const key = el.dataset.row;
        fill(el, key === 'size' ? Math.round(100 * dimensions(k)[1]) : key === 'opacity' ? alpha(k) : core.timeOf(core.current(), time));
      }
      const fc = data(FC);
      for (const el of menu.querySelectorAll('.switch')) {
        const key = el.dataset.row;
        el.setAttribute('aria-checked', String(key === 'joined' ? localStorage.getItem(CAP) === 'board' : fc[key] !== false));
      }
      if (k === 'cap') {
        const freq = data(CO).freq || 'normal';
        for (const el of menu.querySelectorAll('.when button')) el.setAttribute('aria-pressed', String(el.value === freq || freq === 'chatty' && el.value === 'often'));
      }
    }
    function sample(k) {
      let el = layer.querySelector('[data-easy="' + k + '"]');
      if (!el) {
        el = document.createElement('div'); el.className = 'sample'; el.dataset.easy = k; el.title = names[k];
        if (k === 'chat') el.id = 'ovEasyChat';
        layer.appendChild(el);
      }
      const art = Y.ovckArt || {}, fc = data(FC);
      const input = [!!art.chat, fc.rec, fc.pp, fc.ovn].join();
      if (el.dataset.src !== input) {
        const pic = key => art[key] ? '<img draggable="false" alt="" src="' + art[key] + '">' : '';
        const body = k === 'chat' && Y.ovSample && Y.ovSample();
        el.innerHTML = '<div>' + (body ? (fc.rec !== false ? pic('rec') : '') + (fc.pp !== false ? pic('pp') : '') + body : pic(k) || names[k]) + '</div><i class="grip"></i>';
        el.dataset.src = input;
        for (const img of el.querySelectorAll('img')) img.onload = () => { if (layer.isConnected) stage.fit(); };
      }
      el.classList.toggle('picked', k === selected);
      el.firstElementChild.style.opacity = String(alpha(k) / 100);
      return el;
    }
    function down(e) {
      const el = e.target.closest('[data-easy]');
      if (!el || e.button !== 0) return;
      const k = el.dataset.easy, r = el.getBoundingClientRect();
      drag = { k, r, x:e.clientX, y:e.clientY, z:dimensions(k)[1], grip:e.target.classList.contains('grip'), id:e.pointerId };
      el.setPointerCapture(e.pointerId); e.preventDefault(); select(k);
    }
    function move(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y, r = drag.r;
      if (!drag.moved && Math.max(Math.abs(dx),Math.abs(dy)) < 3) return;
      drag.moved = true;
      if (drag.grip) {
        const chat = drag.k === 'chat', z = drag.z * Math.max(1 + dx / r.width, 1 + dy / r.height);
        drag.zoom = Math.round(limit(z, chat ? .6 : .7, chat ? 2 : 1.6) * 100) / 100;
      } else {
        drag.left = limit(r.left + dx, 0, innerWidth - r.width);
        drag.top = limit(r.top + dy, 0, innerHeight - r.height);
      }
      stage.fit();
    }
    function up(e) {
      if (!drag || drag.id !== e.pointerId) return;
      const d = drag; drag = null;
      if (d.moved && e.type === 'pointerup') {
        if (d.grip) write([resize(d.k, d.zoom)]);
        else {
          const y = +(d.top / innerHeight).toFixed(4);
          if (d.k === 'chat') write([[OV, 'place', 'free'], [OV, 'fx', d.left + d.r.width >= innerWidth - 24 ? 1 : +(d.left / innerWidth).toFixed(4)], [OV, 'fy', y]]);
          else write([[stage.POS, d.k, [+((d.left + (stage.spot(d.k)[2] === 'c' ? d.r.width / 2 : 0)) / innerWidth).toFixed(4), y]]]);
        }
      }
      stage.fit();
    }
    layer.onpointerdown = down; layer.onpointermove = move;
    layer.onpointerup = layer.onpointercancel = up;
    function draw(boxes, hots) {
      const W = innerWidth, H = innerHeight, scale = limit(H / 900, 1, 1.6);
      // This topmost WebView must leave the FM tray clickable even with
      // chat saved at the very bottom. Only a deliberate drag saves a place.
      const stop = Math.max(H * .75, H - Math.ceil(110 * scale));
      const pieces = owner.filter(k => k !== hidden);
      if (Y.ovCfg().on) pieces.push('chat');
      for (const el of layer.querySelectorAll('.sample')) if (!pieces.includes(el.dataset.easy)) el.remove();
      function box(el) {
        const r = el.getBoundingClientRect();
        const at = [Math.max(0, Math.floor(r.left)), Math.max(0, Math.floor(r.top)), Math.ceil(r.width), Math.ceil(r.height)];
        boxes.push(['r'].concat(at, 8).join(','));
        // OverlayForm accepts up to eight regions of 1400 × 900. Reserve
        // one for the menu, including on a 200% manually widened chat.
        for (let dy = 0; dy < at[3]; dy += 900)
          for (let dx = 0; dx < at[2]; dx += 1400)
            if (hots.length < (el === menu ? 8 : 7))
              hots.push([at[0]+dx,at[1]+dy,Math.min(1400,at[2]-dx),Math.min(900,at[3]-dy)].join(':'));
        return r;
      }
      for (const k of pieces) {
        const el = sample(k), d = dimensions(k), move = drag && drag.k === k && drag.moved ? drag : null;
        const z = move && move.zoom || d[1], w = Math.min(W, d[0] * z / d[1]);
        const body = el.firstElementChild;
        body.style.width = Math.round(w / z) + 'px'; body.style.transformOrigin = '0 0'; body.style.transform = 'scale(' + z + ')';
        const h = Math.min(stop, k === 'chat' ? Math.min(760, H * .75) : stop, Math.round((k === 'chat' && +(data(BOX).chat || {}).h || body.offsetHeight) * z));
        let x, y;
        if (move && !move.grip) { x = move.left; y = move.top; }
        else if (k === 'chat') {
          const cfg = data(OV), pos = cfg.place || 'br';
          if (pos === 'free') { x = (+cfg.fx || 0) * W; y = (+cfg.fy || 0) * H; }
          else {
            x = pos[1] === 'l' ? 16 : pos[1] === 'c' ? (W - w) / 2 : W - w - 16;
            y = Math.min(H * .75 - h, pos[0] === 'b' ? H - h - 150 : 84);
          }
        } else {
          const p = stage.spot(k);
          x = p[0] * W - (p[2] === 'c' ? w / 2 : 0); y = p[1] * H;
        }
        el.style.cssText = 'width:' + Math.round(w) + 'px;height:' + h + 'px;left:' + Math.round(limit(x, 0, W - w)) + 'px;top:' + Math.floor(limit(y, 0, stop - h)) + 'px';
        rects[k] = box(el);
      }
      if (!drag) {
        const part = (n, of) => Math.round(limit(1000 * n / of, 0, 1000));
        const at = pieces.map(k => { const b = rects[k]; return [part(b.left, W), part(b.top, H), part(b.width, W), part(b.height, H)].join('-'); }).join('.') || '-';
        if (at !== told) localStorage.setItem(ARR + 'at', told = at);
      }
      if (!pieces.includes(selected)) { if (menu) menu.remove(); menu = null; fields = ''; return; }
      const r = rects[selected];
      const overlap = pieces.filter(k => { const b = rects[k]; return b.left < r.right && b.top < r.bottom && b.right > r.left && b.bottom > r.top; });
      panel(selected, overlap);
      const s = Math.min(scale, W / menu.offsetWidth, H / menu.offsetHeight);
      const w = Math.ceil(menu.offsetWidth * s), h = Math.ceil(menu.offsetHeight * s);
      const floor = stop >= h ? stop : H, keep = fm.split('.').map(t => t.split('-').map(Number)).filter(b => b.length === 4)
        .map(b => ({ left: b[0] * W / 1000, top: b[1] * H / 1000, right: (b[0] + b[2]) * W / 1000, bottom: (b[1] + b[3]) * H / 1000 }));
      const at = clear(beside(r, w, h, W, floor, 14 * s), r, w, h, W, floor, 14 * s, keep);
      menu.style.cssText = 'left:' + at[0] + 'px;top:' + at[1] + 'px;transform:scale(' + s + ')';
      box(menu);
    }
    function storage(k) {
      if (k === ARR + 'reload') refresh();
      if ([OV, FC, ZOOM, BOX, CAP, CO].includes(k)) stage.fit();
    }
    function destroy() { sheet.remove(); layer.remove(); root.classList.remove('editing'); }
    return { update, draw, storage, destroy };
  }
  Y.mods.ovmenu = { open };
})(window.YG);
