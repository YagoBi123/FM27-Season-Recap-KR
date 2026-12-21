// A caption belongs to the visible match board, not to its rotating story pages.
// Loaded only by that board in info mode, or its settings preview.
(function () {
  'use strict';
  var stamp = 'yagobi.infoh', active = null, sequence = null, fontRevision = 0;
  var css = document.createElement('style');
  css.textContent = [
    '.pn-cap{--gold:#ffc94d;box-sizing:border-box;display:flex;align-items:center;gap:10px;padding:0 12px;',
    'height:36px;min-width:0;contain:inline-size;border-top:1px solid var(--pn-ln,#39414a);border-radius:0 0 6px 6px;',
    'background:var(--pn-bg,#1b2026);color:var(--pn-tx,#f5f7fb);text-align:left;white-space:normal;',
    'font:700 15px/21px Pretendard,"Pretendard Variable","Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums}',
    '.pn-cap,.pn-cap *{transition:none!important;animation:none!important}.pn-cap.two{height:58px}.pn-cap>*{flex:none;box-sizing:border-box}',
    '.pn-cap .co-av{display:inline-flex!important;align-items:center;justify-content:center;flex:0 0 28px!important;',
    'width:28px!important;height:28px!important;border:2px solid var(--gold)!important;border-radius:50%!important;',
    'margin:0!important;box-shadow:none!important;background-color:var(--primary,#273138);background-position:center;background-size:cover}',
    '.pn-cap .co-def:before{content:attr(data-i);color:var(--pn-tx,#fff);font:800 12px/1 sans-serif}',
    '.pn-cap .pn-cap-badge{background:var(--gold);color:#211705!important;border-radius:3px;padding:1px 6px;font-size:11px;font-weight:900;line-height:14px}',
    '.pn-cap .pn-cap-event{color:var(--event,var(--gold))!important;font-size:12px;font-weight:800;line-height:16px;white-space:nowrap}',
    '.pn-cap .pn-cap-event:empty{display:none}',
    '.pn-cap .pn-cap-text{flex:1 1 0;min-width:0;font-size:15px!important;line-height:21px!important;font-weight:700;',
    'color:var(--pn-tx,#fff)!important;white-space:pre-line;overflow-wrap:anywhere;word-break:normal;letter-spacing:normal}',
    '.pn-cap-preview{display:block;max-width:770px;margin:auto;background:#15191d;color:white;border-radius:6px}',
    '.pn-cap-preview>div:first-child{padding:10px 14px;font-weight:800;text-align:left}'
  ].join('');
  document.head.appendChild(css);
  if (document.fonts) document.fonts.addEventListener('loadingdone', function () { fontRevision++; });

  function create(avatar, event) {
    var bar = document.createElement('div');
    bar.className = 'pn-cap';
    bar.innerHTML = avatar() + '<b class="pn-cap-badge">비서</b><span class="pn-cap-event"></span><span class="pn-cap-text"></span>';
    bar.querySelector('.pn-cap-event').textContent = event;
    return bar;
  }
  function theme(bar, board) {
    // The row is a sibling, so the original card retains its fixed height, controls and progress bar.
    var cs = getComputedStyle(board), bg = cs.getPropertyValue('--pn-bg') || cs.backgroundColor;
    ['--pn-tx','--pn-ln','--pn-ac','--primary','--tint'].forEach(function (k) {
      bar.style.setProperty(k, cs.getPropertyValue(k));
    });
    if (!bg || bg === 'rgba(0, 0, 0, 0)') bg = '#15191d';
    bar.style.setProperty('--pn-bg', bg);
    var rgb = cs.color.match(/\d+/g);
    var light = rgb && +rgb[0] + +rgb[1] + +rgb[2] < 360;
    bar.style.setProperty('--event', light ? '#734300' : '#ffc94d');
    bar.style.background = 'linear-gradient(var(--tint,transparent),var(--tint,transparent)),var(--pn-bg)';
  }
  function clean(s) {
    // cofeed can contain emphasis, entities and explicit breaks. Never put feed markup in the live DOM.
    var t = document.createElement('template');
    t.innerHTML = String(s || '').replace(/<br\s*\/?>/gi, '\n');
    return t.content.textContent.trim();
  }
  function parts(node, text) {
    // Measure only a new speech or a changed font/width. Split on a natural pause before resorting to words.
    var out = [], seg = typeof Intl.Segmenter === 'function' && new Intl.Segmenter('ko', {granularity:'grapheme'});
    function fits(s) {
      node.textContent = s;
      return node.offsetHeight <= 43 && node.scrollWidth <= node.clientWidth + 1;
    }
    while (text) {
      if (fits(text)) { out.push(text); break; }
      var units = seg ? Array.from(seg.segment(text), function (u) { return u.segment; }) : Array.from(text);
      var lo = 1, hi = units.length - 1;
      while (lo < hi) {
        var mid = Math.ceil((lo + hi) / 2);
        if (fits(units.slice(0, mid).join(''))) lo = mid;
        else hi = mid - 1;
      }
      var head = units.slice(0, lo).join(''), pause = 0, word = 0;
      var boundary = /[.!?…~。！？,，]+[”’"']*(?=\s|$)|\s+/gu, hit;
      while ((hit = boundary.exec(head))) {
        if (/^\s/.test(hit[0])) word = boundary.lastIndex;
        else if (boundary.lastIndex < head.length || /^\s/.test(text.slice(head.length))) pause = boundary.lastIndex;
      }
      var end = pause || word || head.length;
      out.push(text.slice(0, end).trimEnd());
      text = text.slice(end).trimStart();
    }
    return out;
  }
  function plan(node, item, width) {
    var pages = parts(node, clean(item.ev.text)), elapsed = 0;
    var until = pages.map(function (s) {
      elapsed += Math.max(2700, 700 + Array.from(s).length * 105);
      return elapsed;
    });
    return { ev:item.ev, width:width, font:fontRevision, pages:pages, until:until, duration:pages.length > 1 ? elapsed : 0 };
  }
  function stop() {
    if (!active) return false;
    if (active.observer) active.observer.disconnect();
    if (active.bar) active.bar.remove();
    try {
      var h = JSON.parse(localStorage.getItem(stamp));
      if (h && h.at === active.at && h.mid === active.mid) localStorage.removeItem(stamp);
    } catch (_) {}
    active = null;
    return true;
  }
  window.addEventListener('pagehide', stop);
  function tick(root, m, now, repaint, mid, speech, avatar, beat, host, reserve) {
    var first = !active || active.mid !== mid, board = root.firstElementChild;
    if (!board) return stop();
    if (first) {
      stop();
      active = {mid:mid, at:0, height:0};
      // WebView fonts and skins can settle after the synchronous first measurement.
      // Observe just the board and current line; never poll layout on an idle tick.
      if (window.ResizeObserver) {
        var current = active;
        active.observer = new ResizeObserver(function () {
          if (current !== active || !root.isConnected || !current.board.isConnected) return;
          var a = current, text = a.text, base = Math.ceil(a.board.getBoundingClientRect().height);
          if (base !== a.base) { a.base = base; reserve(base + 58); }
          if (a.bar && a.bar.isConnected) {
            if (text.offsetHeight > 43 || text.scrollWidth > text.clientWidth + 1 || text.clientWidth !== a.width) {
              a.width = text.clientWidth;
              sequence = plan(text, a.item, a.width);
              a.page = Math.min(a.page, sequence.pages.length - 1);
              text.textContent = sequence.pages[a.page] || '';
            }
            a.height = text.offsetHeight > 22 ? 58 : 36;
            a.bar.classList.toggle('two', a.height === 58);
          }
          var r = root.getBoundingClientRect();
          host(Math.ceil(r.width), Math.ceil(r.height));
        });
        active.observer.observe(root);
      }
    }
    var a = active, changed = first || repaint || a.board !== board;
    if (changed) {
      a.board = board;
      a.base = Math.ceil(board.getBoundingClientRect().height);
      a.zoom = parseFloat(root.style.getPropertyValue('--gsz')) || 1;
      reserve(a.base + 58);
    }
    if (first || now - a.at >= 900) {
      a.at = now;
      var dpr = window.devicePixelRatio || 1;
      localStorage.setItem(stamp, JSON.stringify({at:now, mid:mid, h:Math.round((a.base + a.height) * dpr), dpr:dpr}));
    }
    var item = speech(m), ev = item && item.ev, prev = a.height;
    if (ev) {
      var age = now - ev.at;
      var same = sequence && sequence.ev === ev;
      if (item.hold && age > Math.max(item.hold, same ? sequence.duration : 0)) ev = null;
    }
    if (!ev) {
      if (a.bar) { if (a.observer) a.observer.unobserve(a.text); a.bar.remove(); a.bar = null; a.height = 0; }
      return changed || !!prev;
    }
    var label = String(item.label || '').replace(/^[^\p{L}\p{N}]+/u, '');
    var event = [label, item.minute !== label ? item.minute : ''].filter(Boolean).join(' ');
    if (!a.bar || a.ev !== ev || a.event !== event) {
      if (a.bar) { if (a.observer) a.observer.unobserve(a.text); a.bar.remove(); }
      a.ev = ev; a.event = event; a.page = -1;
      a.bar = create(avatar, event);
      a.item = item;
      a.text = a.bar.querySelector('.pn-cap-text');
      if (a.observer) a.observer.observe(a.text);
      changed = true;
    }
    if (changed || !a.bar.isConnected) {
      a.bar.style.zoom = 1 / a.zoom;
      root.appendChild(a.bar);
      theme(a.bar, board);
      a.width = a.text.clientWidth;
    }
    if (!same || sequence.width !== a.width || sequence.font !== fontRevision) {
      sequence = plan(a.text, item, a.width);
      a.page = -1;
    }
    var i = 0;
    while (i < sequence.pages.length - 1 && age >= sequence.until[i]) i++;
    if (i !== a.page) {
      a.page = i;
      a.text.textContent = sequence.pages[i] || '';
      a.height = a.text.offsetHeight > 22 ? 58 : 36;
      a.bar.classList.toggle('two', a.height === 58);
    }
    if (age <= (item.hold || 15000) || age < sequence.duration) beat(ev.text, ev.goal);
    return first || prev !== a.height;
  }
  function preview(box, avatar) {
    box.innerHTML = '<div class="pn-cap-preview"><div>경기 기록 · 미리보기</div></div>';
    var bar = create(avatar, '득점 60′');
    bar.lastElementChild.textContent = '너라면 잘 풀 거야!';
    box.firstElementChild.appendChild(bar);
    bar.classList.toggle('two', bar.lastElementChild.offsetHeight > 22);
  }
  window.YG.mods.infocap = { tick: tick, stop: stop, preview: preview };
})();
