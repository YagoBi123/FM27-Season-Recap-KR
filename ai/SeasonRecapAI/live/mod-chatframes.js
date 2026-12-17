/* Chat reader, loaded only for an equipped frame. No feed writes, timers or extra network requests. */
(function (Y) {
  'use strict';
  const worn = [];
  let match, tail, first, root, observer, page;
  function frame(id) {
    return ' ygcf' + (worn.includes(id) ? ' ygcf-skin ygcf-' + id : '');
  }

  // r.at may be shared by several messages. Track the occurrence at the end of the previous batch.
  function read(id, rows, reply, nick) {
    if (page && Date.now() >= page.next) advance();
    const keys = rows.map(r => r.at + '|' + String(r.html || '').replace('fc-m fcs', 'fc-m'));
    if (match !== id) { match = id; tail = first = null; }
    const last = keys.lastIndexOf(tail);
    if (last < 0) first = null;
    else if (last < rows.length - 1) first = keys[last + 1];
    tail = keys[keys.length - 1];
    const boundary = keys.indexOf(first);
    return rows.map((r, i) => {
      const q = r.ask, paired = reply && q && q.row != null && q.row === reply.row &&
        q.id === id && reply.id === id && q.turn != null && q.turn === reply.turn;
      const tag = (i === boundary && i > 0 ? ' ygcf-in' : '') + (paired ? ' ygcf-ask' : '');
      const html = nick(r.html);
      return tag ? html.replace('class="fc-m', 'class="fc-m' + tag) : html;
    }).join('');
  }

  // Hide a clipped older row in full. At rest the strip still ends on the latest line.
  // An exceptionally tall message pages from its first line on the existing overlay tick.
  function advance() {
    const p = page;
    if (!p) return;
    p.offset = Math.max(0, p.offset - p.step);
    p.strip.style.marginBottom = -p.offset + 'px';
    p.next = Date.now() + 3800;
    if (!p.offset) p.next = Infinity;
  }
  function fit() {
    if (!root || !root.isConnected) return;
    const strip = root.firstElementChild, bottom = strip && strip.lastElementChild, h = root.clientHeight;
    if (!h || !bottom) return;
    let cut = 0;
    if (bottom.offsetHeight > h) {
      if (page && page.row === bottom && page.height === h && page.content === bottom.offsetHeight) return;
      const line = parseFloat(getComputedStyle(bottom).lineHeight) || 22;
      const step = Math.max(line, Math.floor(h / line - 1) * line);
      page = { row: bottom, height: h, content: bottom.offsetHeight, strip, offset: bottom.offsetHeight - h + step, step };
      advance();
    } else {
      page = null;
      strip.style.marginBottom = '';
      let room = h;
      for (let node = bottom; node; node = node.previousElementSibling) {
        const css = getComputedStyle(node);
        const height = node.offsetHeight + parseFloat(css.marginTop || 0) + parseFloat(css.marginBottom || 0);
        if (room + .5 < height) { cut = Math.max(0, room); break; }
        room -= height;
      }
    }
    root.style.clipPath = cut ? 'inset(' + cut + 'px 0 0 0)' : '';
  }
  function watch(fe) {
    const next = fe.querySelector('.ygcf .ovf-rows');
    if (!next) match = tail = first = null;
    if (root !== next) {
      if (observer) observer.disconnect();
      if (root) { root.style.clipPath = ''; if (root.firstElementChild) root.firstElementChild.style.marginBottom = ''; }
      page = null;
      root = next;
      if (root && window.ResizeObserver) {
        observer = new ResizeObserver(fit);
        observer.observe(root);
        observer.observe(root.firstElementChild);
      }
    }
    if (root && root.firstElementChild) fit();
  }

  const style = document.createElement('style');
  style.id = 'yg-chatframes';
  style.textContent = `
#ovRoot #ovFan .ygcf .ovf-rows {mask-image:none!important}
#ovRoot #ovFan .ygcf .ovf-rl > .ygcf-in {
  box-shadow:inset 0 1px color-mix(in srgb,var(--cf-accent,#efc262) 56%,transparent)!important
}
#ovRoot #ovFan .ygcf .ovf-rl > .ygcf-ask {
  border-inline-start:3px solid var(--cf-accent,#efc262)!important
}
#ovRoot #ovFan .ygcf :is(.ygcf-ask .fc-ask,.cl-reply .cl-link) {
  font-size:12px!important;line-height:1.4!important;text-shadow:none!important;
  background:var(--cf-accent,#efc262)!important;color:var(--cf-panel,#211d1a)!important;
  border-radius:4px!important;padding:1px 5px!important
}
#ovRoot #ovFan .ygcf .cl-reply .cl-nick {white-space:normal!important;overflow-wrap:anywhere!important}
/* End of reader styles. */
`.replaceAll('FRAME', '#ovRoot #ovFan .ov-fan.ygcf-skin');
  document.head.appendChild(style);
  Y.mods.chatframes = { frame, read, watch, styled: id => worn.includes(id) };
})(window.YG);
