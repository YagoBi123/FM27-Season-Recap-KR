// The main window owns the caption queue. A chat WebView holds only a short native lease.
// Keep this row out of the cached fan feed and out of the scrolling list.
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.chatcaption) return;
  const key = 'yagobi.capchat.v1';
  let host, mid, card, body, line, current, raw, parsed, observer, hide, expiry, page;

  function style() {
    const node = document.createElement('style');
    node.textContent = [
      '#ovFan .ovf-list>.ovf-capln{--edge:#efbf62;box-sizing:border-box;display:flex;flex:none;align-items:center;gap:11px;min-height:48px;padding:7px 16px 7px 10px;background:#182331;border-left:4px solid var(--edge);color:#f4f7fb;white-space:normal;text-align:left;text-shadow:none}',
      '#ovFan .ovf-list>.ovf-capln.urgent{--edge:#ff656c}',
      '#ovFan .ovf-capln>.co-av{box-sizing:border-box;display:grid;place-items:center;flex:none;width:32px!important;height:32px!important;border:2px solid var(--edge)!important;border-radius:50%!important;box-shadow:none!important;cursor:default;font-size:15px;font-weight:700;color:var(--edge)}',
      '#ovFan .ovf-capln>.ovf-copy{min-width:0;flex:1}',
      '#ovFan .ovf-capln .ovf-label{color:var(--edge);font-weight:700;font-size:12.5px;line-height:15px}',
      '#ovFan .ovf-capln .ovf-clip{overflow:hidden;max-height:36px}',
      '#ovFan .ovf-capln .ovf-say{font-size:15px;font-weight:700;line-height:18px;overflow-wrap:anywhere;white-space:normal}',
      '#ovFan>.ov-fan:not(.ovf-chip):has(.ovf-capln){min-height:min(156px,var(--ovmx,400px))}'
    ].join('');
    document.head.appendChild(node);
  }

  function clear() {
    if (!card) return;
    clearTimeout(expiry);
    clearTimeout(page);
    if (hide) hide.cancel();
    if (observer) observer.disconnect();
    card.remove();
    card = body = line = current = hide = observer = null;
  }

  function paginate() {
    clearTimeout(page);
    if (!line) return;
    const pages = Math.ceil(line.clientHeight / 36);
    let at = 0;
    function turn() {
      line.style.transform = 'translateY(-' + (at * 36) + 'px)';
      if (pages > 1) {
        at = (at + 1) % pages;
        page = setTimeout(turn, 3200);
      }
    }
    turn();
  }

  function show(list, c) {
    clear();
    card = document.createElement('div');
    card.className = 'ovf-capln' + (c.urgent ? ' urgent' : '');
    const av = Y.coachAv && Y.coachAv('');
    card.innerHTML = (av && av.includes('co-ph') ? av : '<span class="co-av">비</span>') +
      '<div class="ovf-copy"><div class="ovf-label">' + (c.urgent ? '긴급' : '비서') +
      '</div><div class="ovf-clip"><div class="ovf-say"></div></div></div>';
    body = card.lastElementChild;
    line = body.lastElementChild.firstElementChild;
    line.textContent = c.text;
    list.appendChild(card);
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(paginate);
      observer.observe(line);
    } else paginate();
  }

  function read() {
    try {
      const next = localStorage.getItem(key);
      if (next !== raw) {
        parsed = next ? JSON.parse(next) : null;
        raw = next;
      }
      return parsed;
    } catch (e) { return null; }
  }

  function refresh() {
    // board-web-v1: with the 정보판 in this window, the caption sits under it (mod-chatboard.js) instead of in the list.
    if (Y.mods.chatboard && Y.mods.chatboard.ownsCap) return clear();
    const c = mid && !document.hidden && read(), now = Date.now();
    if (!c || c.mid !== mid || typeof c.text !== 'string' || !c.text.trim() ||
        !Number.isFinite(c.until) || c.until <= now || c.until > now + 2300) return clear();
    const list = host.querySelector('.ovf-list');
    if (!list) return clear();
    if (!current || c.text !== current.text || c.urgent !== current.urgent ||
        c.mid !== current.mid || card.parentNode !== list) show(list, c);
    if (current && c.until === current.until) return;
    current = c;
    clearTimeout(expiry);
    const left = c.until - Date.now();
    if (left <= 0) return clear();
    expiry = setTimeout(refresh, left);
    // The compositor can hide a stale line even when the WebView's timers are throttled.
    if (hide) hide.cancel();
    if (card.animate) hide = card.animate([{ opacity: 1 }, { opacity: 0 }],
      { duration: left, easing: 'steps(1,end)', fill: 'forwards' });
  }

  style();
  window.addEventListener('storage', function (event) {
    if (event.key === 'yagobi.coach.photo') clear();
    else if (event.key && event.key !== key) return;
    refresh();
  });
  document.addEventListener('visibilitychange', refresh);
  Y.mods.chatcaption = { sync(el, id) { host = el; mid = id; refresh(); } };
})(window.YG);
