// The main window owns the caption queue. A chat WebView holds only a short native lease.
// Keep this row out of the cached fan feed and out of the scrolling list.
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.chatcaption) return;
  const key = 'yagobi.capchat.v1';
  let host, mid, card, body, line, current, raw, parsed, observer, hide, expiry, page, beat = 0, folded = 0;
  // cap-chat-v1 (jacob 12-22 picked 'A 채팅 맨 위 비서 자리'): with 비서 자리 = 팬 채팅 맨 위 the line stands in a fixed slot at the top of
  // the chat (photo, a small label, two big lines; red when urgent). When its time is up it folds to one thin line for a while,
  // so the last word is still there to read. The slot tells the other windows it is drawing (a beat every 2 s).
  const TOP = 'yagobi.stage.cap', BEAT = 'yagobi.capchat.at', KEEP = 40000;
  const CATS = { fit: '체력', flow: '흐름', plan: '전술', goal: '골', res: '결과', opp: '상대', half: '하프타임', end: '종료' };
  function top() { try { return localStorage.getItem(TOP) === 'chat'; } catch (e) { return false; } }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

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
      '#ovFan>.ov-fan:not(.ovf-chip):has(.ovf-capln){min-height:min(156px,var(--ovmx,400px))}',
      '#ovFan .ovf-capln.top{box-sizing:border-box;display:flex;flex:none;align-items:center;color:#f4f7fb;white-space:normal;text-align:left;text-shadow:none;--edge:#f5b83d;min-height:52px;margin:1px 0 4px;padding:6px 10px 6px 8px;gap:10px;border-radius:8px;border:1px solid rgba(192,132,252,.55);border-left:4px solid var(--edge);background:linear-gradient(90deg,rgba(124,58,237,.34),rgba(124,58,237,.10))}',
      '#ovFan .ovf-capln.top.urgent{--edge:#ff4d4d;border-color:rgba(255,120,110,.6);border-left-color:#ff4d4d;background:linear-gradient(90deg,rgba(179,38,30,.5),rgba(179,38,30,.12))}',
      '#ovFan .ovf-capln.top>.co-av{width:40px!important;height:40px!important;border-color:#c084fc!important;box-shadow:0 0 0 2px rgba(192,132,252,.25)!important}',
      '#ovFan .ovf-capln.top .ovf-label{color:#d9c8ff;font-size:11px;line-height:14px;white-space:nowrap}#ovFan .ovf-capln.top .ovf-label i{font-style:normal;font-weight:900;border-radius:4px;padding:0 5px;margin-left:5px;background:var(--edge);color:#14100a}#ovFan .ovf-capln.top.urgent .ovf-label i{color:#fff}',
      '#ovFan .ovf-capln.top .ovf-say{font-size:15.5px;font-weight:800;line-height:18px;color:#fff}',
      '#ovFan .ovf-capln.top.fold{min-height:0;padding:2px 8px;opacity:.72;transition:opacity .4s}#ovFan .ovf-capln.top.fold>.co-av{width:18px!important;height:18px!important;border-width:1px!important;box-shadow:none!important;font-size:10px}#ovFan .ovf-capln.top.fold .ovf-copy{display:flex;align-items:center;gap:7px}#ovFan .ovf-capln.top.fold .ovf-label i{display:none}#ovFan .ovf-capln.top.fold .ovf-clip{max-height:18px;flex:1;min-width:0}#ovFan .ovf-capln.top.fold .ovf-say{font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transform:none!important}',
      // the head gives room: with the 비서 in the chat only LIVE, the viewers, the mood and the window buttons stay
      '.ov-fan.ygcapin .ovf-h>b,.ov-fan.ygcapin .ovf-h>.ovf-std,.ov-fan.ygcapin .ovf-h .cc-mt{display:none!important}'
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
    card = body = line = current = hide = observer = null; folded = 0;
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
    const tp = top();
    card.className = 'ovf-capln' + (c.urgent ? ' urgent' : '') + (tp ? ' top' : '');
    const av = Y.coachAv && Y.coachAv('');
    card.innerHTML = (av && av.includes('co-ph') ? av : '') +   // voice-bare-v2: no picture = no circle
      '<div class="ovf-copy"><div class="ovf-label">' + (tp ? '비서' + (c.minute ? ' · ' + esc(String(c.minute).replace(/^(\d+):\d+['′]?$/, "$1'")) : '') + (c.urgent ? '<i>급해요</i>' : CATS[c.cat] ? '<i>' + CATS[c.cat] + '</i>' : '') : c.urgent ? '긴급' : '비서') +
      '</div><div class="ovf-clip"><div class="ovf-say"></div></div></div>';
    body = card.lastElementChild;
    line = body.lastElementChild.firstElementChild;
    line.textContent = c.text;
    place(list, tp);
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(paginate);
      observer.observe(line);
    } else paginate();
  }

  // top slot: right under the head of the chat window (above the gift strip and the pinned rows); else the end of the list
  function spot(list, tp) { const fan = tp && list.closest('.ov-fan'), head = fan && fan.querySelector(':scope>.ovf-h'); return head ? [fan, head.nextSibling] : [list, null]; }
  function placed(list, tp) { const s = spot(list, tp); return card.parentNode === s[0] && (!tp || s[0] === list || card.previousElementSibling === s[0].querySelector(':scope>.ovf-h')); }
  function place(list, tp) { const s = spot(list, tp); s[0].insertBefore(card, s[1]); }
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
    const tp = top();
    if (!tp && Y.mods.chatboard && Y.mods.chatboard.ownsCap) return clear();
    const c = mid && !document.hidden && read(), now = Date.now();
    if (tp && mid && !document.hidden && host && host.querySelector('.ovf-list') && now - beat > 2000) { beat = now; try { localStorage.setItem(BEAT, String(now)); } catch (e) { } }
    if (!c || c.mid !== mid || typeof c.text !== 'string' || !c.text.trim() ||
        !Number.isFinite(c.until) || c.until <= now || c.until > now + 2300) {
      // the time of the line is up: in the top slot it stays folded for a while (the same match, the slot still there)
      if (tp && card && current && current.mid === mid && host && host.querySelector('.ovf-list') && now - (folded || now) < KEEP) {
        if (!folded) { folded = now; clearTimeout(page); if (hide) { hide.cancel(); hide = null; } card.classList.add('fold'); clearTimeout(expiry); expiry = setTimeout(refresh, KEEP + 50); }
        const l0 = host.querySelector('.ovf-list'); if (l0 && !placed(l0, true)) place(l0, true);
        return;
      }
      return clear();
    }
    folded = 0;
    const list = host.querySelector('.ovf-list');
    if (!list) return clear();
    if (card && card.classList.contains('fold')) current = null;   // a line again: the slot opens
    if (!current || c.text !== current.text || c.urgent !== current.urgent ||
        c.mid !== current.mid || !card.classList.contains('top') !== !tp) show(list, c);
    else if (!placed(list, tp)) place(list, tp);   // the window drew itself again: the same card goes back, nothing restarts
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
  Y.mods.chatcaption = { sync(el, id) { host = el; mid = id; refresh(); }, top: top };
})(window.YG);
