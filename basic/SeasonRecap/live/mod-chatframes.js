/* Chat reader, loaded only for an equipped frame. No feed writes, timers or extra network requests. */
(function (Y) {
  'use strict';
  const worn = ["scarf", "group", "radio", "bus", "glass", "forum", "prog", "s27", "phone", "karaoke", "stands", "washline"];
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

  // the people at the foot of the 관중석 window
  function crowd() {
    let h = '';
    for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const x = i * 29 - r * 14, y = 11 + r * 13; h += '<path d="M' + (x - 12) + ' ' + (y + 25) + 'q0-17 12-17t12 17Z" fill="' + ((i * 3 + r) % 4 ? '#c4122c' : '#f2f2f2') + '"/><circle cx="' + x + '" cy="' + y + '" r="8" fill="' + ['#f3c9a8', '#d9a27c', '#8f5f43'][(i + r) % 3] + '"/>'; }
    return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 232 36">' + h + '</svg>') + '")';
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
/* Keep the native line count, grip, caption, chat badges and equipment. */
FRAME {
  --cf-panel:#191922; --cf-head:#2e2b38; --cf-ink:#faf8ff; --cf-dim:#cfd5e2;
  --cf-accent:#ffcf78; --cf-away:#a9ceff; --cf-rule:#ffffff21; --cf-alt:#ffffff0a;
  --cf-left:43px; --cf-right:40px; --cf-x:5px; --cf-time:auto; --cf-end:6px;
  background:var(--cf-panel)!important;color:var(--cf-ink)!important;isolation:isolate;
  padding:0 9px 6px!important;border:1px solid color-mix(in srgb,var(--cf-accent) 45%,var(--cf-panel))!important;
  border-radius:10px!important;box-shadow:none!important;text-shadow:none!important;
}
FRAME::before,FRAME::after {content:none!important}
FRAME .ovf-h {
  display:flex!important;align-items:center!important;flex-wrap:wrap!important;
  column-gap:8px!important;row-gap:2px!important;min-height:36px!important;height:auto!important;flex:none!important;
  margin:0 -9px 4px!important;padding:6px 10px!important;box-sizing:border-box!important;
  background:var(--cf-head)!important;color:var(--cf-ink)!important;border-bottom:1px solid var(--cf-rule)!important
}
FRAME .ovf-h::before,FRAME .ovf-h::after {content:none!important}
FRAME .ovf-h :is(b,small,span,em) {
  min-width:0;max-width:100%;overflow-wrap:anywhere;white-space:normal!important;
  font-size:12px!important;line-height:1.45!important;text-shadow:none!important;
  color:var(--cf-ink)!important;opacity:1!important
}
FRAME .ovf-h b {font-weight:800!important;white-space:nowrap!important}
FRAME .ovf-h b::before {
  content:var(--cf-title)!important;display:inline!important;font-weight:800;line-height:1.4;
  font-size:15px!important;margin-right:8px!important;color:var(--cf-accent)!important
}
FRAME .ovf-h b::after {content:none!important}
FRAME .ovf-h > i {background:var(--cf-accent)!important;box-shadow:none!important}
FRAME .ovf-h .ovf-race {background:var(--cf-panel)!important;color:var(--cf-ink)!important;border-color:var(--cf-rule)!important}
FRAME .ovf-h .ovf-race * {color:var(--cf-accent)!important;font-size:12px!important}
FRAME .ovf-h em {color:var(--cf-accent)!important}
FRAME .ovf-h :is(.ovf-grip,button) {color:var(--cf-ink)!important;background-color:var(--cf-panel)!important}
FRAME > .ovf-pin {order:3}
FRAME :is(.ovf-capln,.ovf-pin):not(.skn) {
  flex:none!important;max-width:100%!important;box-sizing:border-box;
  margin:4px 0 0!important;border-top:1px solid var(--cf-accent)!important
}
/* For a short in-chat caption, keep the original photo and controls on the same line.
   Independent shop captions (.skn), standalone captions, and rich replies keep their card. */
FRAME .cl-slot .cl-card.cl-small:not(.cl-long):not(:has(.cl-reply,.cl-facts,.cl-tag)) {
  --cl-base:28px!important;--cl-size:28px!important;display:flex!important;
  padding:3px 6px!important;gap:6px!important;border:0!important;box-shadow:none!important;
  background:var(--cf-head)!important;color:var(--cf-ink)!important;align-items:center!important
}
FRAME .cl-slot .cl-small:not(.cl-long):not(:has(.cl-reply,.cl-facts,.cl-tag)) :is(.cl-main,.cl-top) {display:contents!important}
FRAME .cl-slot .cl-small:not(.cl-long):not(:has(.cl-reply,.cl-facts,.cl-tag)) :is(.cl-name,.cl-minute) {
  flex:none!important;font-size:12px!important;color:var(--cf-accent)!important;max-width:25%;white-space:normal!important;
  overflow-wrap:anywhere!important;background:none!important;padding:0!important
}
FRAME .cl-slot .cl-small:not(.cl-long):not(:has(.cl-reply,.cl-facts,.cl-tag)) .cl-body {flex:1!important;min-width:0!important}
FRAME .cl-slot .cl-small:not(.cl-long):not(:has(.cl-reply,.cl-facts,.cl-tag)) .cl-text {
  color:var(--cf-ink)!important;font-weight:650!important;font-family:system-ui,sans-serif!important;
  font-size:max(12px,calc(14px * var(--cl-f,1)))!important
}
FRAME .cl-slot .cl-small:not(.cl-long):not(:has(.cl-reply,.cl-facts,.cl-tag)) .cap-acts {order:2!important}
FRAME .cl-slot .cl-small:not(.cl-long):not(:has(.cl-reply,.cl-facts,.cl-tag))::after,
FRAME .cl-slot .cl-small:not(.cl-long):not(:has(.cl-reply,.cl-facts,.cl-tag)) .cl-photo::after {content:none!important}
FRAME .cl-slot .cl-small:not(.cl-long):not(:has(.cl-reply,.cl-facts,.cl-tag)) .cl-photo {background:var(--cf-accent)!important;border-radius:50%!important}
FRAME .cl-slot .cl-small:not(.cl-long):not(:has(.cl-reply,.cl-facts,.cl-tag)) .cap-acts button {color:var(--cf-ink)!important;background:var(--cf-panel)!important}
FRAME .ovf-row {gap:3px!important}
FRAME .ovf-rl > .fc-m:not(.pxh) {
  display:block!important;-webkit-line-clamp:none!important;white-space:normal!important;
  max-height:none!important;overflow-wrap:anywhere!important;text-overflow:clip!important
}
FRAME .ovf-rl > .fc-m :is(.fc-n,.fc-t) {
  white-space:normal!important;-webkit-line-clamp:none!important;
  overflow-wrap:anywhere!important;text-overflow:clip!important;max-width:100%!important
}
FRAME .ovf-rl > .fc-m:is(.subm,.don,.dq,.sys,.st-mgr,.st-bj) {background-color:#211d2c!important}
FRAME .ovf-rl > .fc-m:is(.subm,.don,.dq,.sys,.st-mgr,.st-bj) .fc-t {color:#fff!important}
FRAME .ovf-rl > .fc-m:is([data-yg-f],.fc-coq,.re) {
  --cf-name:var(--cf-dim);
  color:var(--cf-ink)!important;position:relative!important;display:block!important;
  font-size:15px;line-height:22px!important;margin:0!important;padding:0 5px!important;
  border-radius:3px!important;opacity:1!important;text-shadow:none!important
}
FRAME .ovf-rl > .fc-m:nth-child(even):is([data-yg-f],.fc-coq,.re) {background-color:var(--cf-alt)!important}
FRAME .ovf-rl > .fc-m:last-child:is([data-yg-f],.fc-coq,.re) {
  background-color:color-mix(in srgb,var(--cf-accent) 12%,var(--cf-panel))!important
}
FRAME .ovf-rl > .fc-m:is([data-yg-f],.fc-coq,.re) .fc-t {color:var(--cf-ink)!important;text-shadow:none!important;line-height:inherit!important}
body:not([class*="ysk-ovnick-"]) FRAME .ovf-rl > .fc-m:is([data-yg-f],.fc-coq,.re) .fc-n {
  color:var(--cf-name)!important;font-size:14px!important;font-weight:800!important;
  text-shadow:none!important;line-height:inherit!important;display:inline-block!important;
  margin:0 6px 0 0!important;vertical-align:top!important;overflow:visible!important
}
FRAME .ovf-rl > .fc-m[data-yg-f] {padding-inline:var(--cf-left) var(--cf-right)!important}
FRAME .ovf-rl > .fc-m[data-yg-side=us] {--cf-name:var(--cf-accent);--cf-side:"우리"}
FRAME .ovf-rl > .fc-m[data-yg-side=them] {--cf-name:var(--cf-away);--cf-side:"상대"}
FRAME .ovf-rl > .fc-m:is(.re,.fc-coq)[data-yg-clock] {padding-right:var(--cf-right)!important;padding-left:calc(5px + var(--cf-left) - 43px)!important}
FRAME .ovf-rl > .fc-m[data-yg-f]::before,FRAME .ovf-rl > .fc-m:is([data-yg-m],[data-yg-clock])::after {
  display:block!important;position:absolute!important;line-height:18px!important;text-align:center!important;
  font-size:12px!important;text-shadow:none!important;top:3px!important;font-weight:700!important;
  width:32px!important;white-space:nowrap!important;letter-spacing:0!important;font-variant-numeric:tabular-nums
}
FRAME .ovf-rl > .fc-m[data-yg-f]::before {
  content:var(--cf-side,none)!important;left:var(--cf-x)!important;color:var(--cf-name)!important;
  background-color:color-mix(in srgb,var(--cf-name) 10%,transparent)!important;border-radius:3px
}
FRAME .ovf-rl > .fc-m:is([data-yg-m],[data-yg-clock])::after {
  content:attr(data-yg-m)!important;left:var(--cf-time)!important;right:var(--cf-end)!important;
  color:var(--cf-dim)!important;font-style:normal!important
}
FRAME .ovf-rl > .fc-m[data-yg-clock]::after {content:attr(data-yg-clock)!important}
FRAME .ovf-rl > .fc-m.re .fc-re {display:inline!important;font-size:12px!important;color:var(--cf-away)!important}
FRAME .ovf-rl > .fc-m .fc-mo {font-size:12px!important;color:#f5eaff!important;background:#504064!important}
FRAME .ovf-rl > .fc-m .fc-ask {font-size:12px!important}
FRAME .ovf-rl > .fc-m:is(.re,.fc-coq) .fc-n {color:var(--cf-dim)!important}
FRAME .ovf-rl > .fc-m .fc-re {opacity:1!important}
@media(max-width:400px) {
  FRAME {padding-inline:6px!important}
  FRAME .ovf-h {margin-inline:-6px!important;column-gap:5px!important}
  FRAME .ovf-h b::before {font-size:13px!important;margin-right:5px!important}
  FRAME .ovf-rl > .fc-m[data-yg-f] {font-size:14px}
}

FRAME.ygcf-scarf {
  --cf-title:"응원 머플러";--cf-panel:#21171f;--cf-head:#371c2d;--cf-accent:#ffcf75;--cf-away:#a6caff;
  --thread:repeating-linear-gradient(124deg,var(--ovp-c1,#761d39) 0 13px,var(--ovp-c2,#f2b632) 13px 20px,#542234 20px 24px);
  background:var(--thread) bottom/100% 4px no-repeat,var(--cf-panel)!important
}
FRAME.ygcf-scarf .ovf-h {
  padding-top:11px!important;border-bottom:1px dashed #eeb46680!important;
  background:var(--thread) top/100% 6px no-repeat,var(--cf-head)!important
}
FRAME.ygcf-scarf .fc-m[data-yg-f]::before {border-left:2px solid currentColor;border-radius:0}
FRAME.ygcf-scarf :is(.ovf-pin,.ovf-capln) {border-top-style:dashed!important}
FRAME.ygcf-group {
  --cf-title:"우리끼리 톡";--cf-panel:#e8f1f8;--cf-head:#d2e4f2;--cf-ink:#102444;
  --cf-accent:#16507f;--cf-away:#852545;--cf-dim:#36516c;--cf-alt:transparent;--cf-rule:#86a5bf
}
FRAME.ygcf-group .ovf-h {border-top:3px solid var(--cf-accent)!important}
FRAME.ygcf-group .fc-m[data-yg-f]::before {border-radius:18px}
FRAME.ygcf-group .fc-m[data-yg-f] .fc-t {
  background:#fff!important;border-radius:3px 11px 11px 11px;padding:1px 7px;
  display:inline-block!important;vertical-align:top;box-sizing:border-box;line-height:20px!important
}
FRAME.ygcf-group .fc-m[data-yg-side=them] .fc-t {background:#fbe7ef!important}
FRAME.ygcf-group .fc-m[data-yg-f]:last-child {background-color:transparent!important}
FRAME.ygcf-group .fc-m[data-yg-f]:last-child .fc-t {background:#ffe295!important}
FRAME.ygcf-radio {
  --cf-title:"라디오 사연";--cf-panel:#221c17;--cf-head:#392b1d;--cf-accent:#ffca64;--cf-away:#a2caff;
  --cf-rule:#91672d;--cf-x:14px;--cf-left:51px
}
FRAME.ygcf-radio .ovf-h {
  padding-top:11px!important;
  background:linear-gradient(90deg,transparent 71%,#f99853 71% 71.5%,transparent 71.5%) top/100% 8px no-repeat,
   repeating-linear-gradient(90deg,#ffc572 0 1px,transparent 1px 8px) top/100% 5px no-repeat,var(--cf-head)!important
}
FRAME.ygcf-radio .fc-m[data-yg-f] {
  background-image:linear-gradient(var(--cf-name),var(--cf-name)),linear-gradient(var(--cf-name),var(--cf-name)),linear-gradient(var(--cf-name),var(--cf-name))!important;
  background-position:2px 9px,6px 6px,10px 10px!important;background-size:2px 6px,2px 12px,2px 4px!important;
  background-repeat:no-repeat!important
}
FRAME.ygcf-radio .fc-m[data-yg-f]::before {background-color:transparent!important}
FRAME.ygcf-bus {
  --cf-title:"원정 버스";--cf-panel:#101f2e;--cf-head:#16314a;--cf-accent:#ffdb79;--cf-away:#9fd0ff;
  --cf-rule:#668093;--cf-alt:transparent;--cf-x:44px;--cf-time:0px;--cf-end:auto;--cf-left:82px;--cf-right:5px
}
FRAME.ygcf-bus .ovf-h {border-top:3px solid var(--cf-accent)!important}
FRAME.ygcf-bus .fc-m[data-yg-f] {
  --stop:#101f2e;
  background:radial-gradient(circle at 37px 12px,var(--stop) 0 2px,#ffdb79 2.5px 4px,transparent 4.5px),
    linear-gradient(#a69367,#a69367) 36px 0/2px 100% no-repeat!important
}
FRAME.ygcf-bus .fc-m[data-yg-f]:last-child {--stop:#ffdb79}
FRAME.ygcf-bus .fc-m[data-yg-f]::before {background-color:transparent!important}
@media(min-width:471px) { FRAME.ygcf-bus .fc-m[data-yg-f] .fc-n {min-width:76px} }
FRAME.ygcf-glass {
  --cf-title:"유리석";--cf-panel:#17202e;--cf-head:#203042;--cf-accent:#a7e6ff;--cf-away:#ffbca0;
  --cf-alt:transparent;--cf-rule:#ffffff30;--cf-left:43px;
  border:1px solid #a6cada!important;border-radius:14px!important;box-shadow:inset 0 0 0 2px #304657!important
}
FRAME.ygcf-glass .ovf-h {
  background:linear-gradient(119deg,#283f56 0 31%,#354e69 31% 34%,#283f56 34% 35%,#354e69 35% 37%,#203042 37%)!important;
  border-top:1px solid #f2fdff!important
}
FRAME.ygcf-glass .fc-m[data-yg-f] {border-bottom:1px solid var(--cf-rule)!important}
FRAME.ygcf-glass .fc-m[data-yg-f]::before {border-radius:16px}
FRAME.ygcf-forum {
  --cf-title:"팬 포럼";--cf-panel:#f6f8fb;--cf-head:#e4edf6;--cf-ink:#12294b;--cf-dim:#455670;
  --cf-accent:#1e4f89;--cf-away:#912452;--cf-alt:transparent;--cf-rule:#c5d2e2
}
FRAME.ygcf-forum .ovf-h {border-top:3px solid var(--cf-accent)!important}
FRAME.ygcf-forum .fc-m:is(.re,[data-yg-f],.fc-coq) {border-bottom:1px solid var(--cf-rule)!important}
FRAME.ygcf-forum .fc-m:is(.re,[data-yg-f]) .fc-n {text-decoration:underline;text-decoration-color:#b7c9df;text-underline-offset:3px}
FRAME.ygcf-forum .ovf-rl > .fc-m.re {
  padding-left:20px!important;
  background:linear-gradient(#8da6cb,#8da6cb) 6px 4px/2px 9px no-repeat,linear-gradient(#8da6cb,#8da6cb) 6px 13px/9px 2px no-repeat!important
}
FRAME.ygcf-forum .fc-m.re .fc-re {font-weight:800;color:var(--cf-away)!important;opacity:1!important}
FRAME.ygcf-prog {
  --cf-title:"매치데이";--cf-panel:#f8f0dd;--cf-head:#efe1cb;--cf-ink:#20283b;--cf-dim:#554946;
  --cf-accent:#84203a;--cf-away:#1a547f;--cf-alt:transparent;--cf-rule:#d7cbb7;
  --cf-x:39px;--cf-time:0px;--cf-end:auto;--cf-left:78px;--cf-right:5px;border-radius:4px!important
}
FRAME.ygcf-prog .ovf-h {border-top:4px solid var(--cf-accent)!important;border-bottom:3px double var(--cf-accent)!important}
FRAME.ygcf-prog .fc-m[data-yg-f] {border-bottom:1px solid var(--cf-rule)!important}
FRAME.ygcf-prog .fc-m[data-yg-f]::before {background-color:transparent!important}
FRAME.ygcf-prog .fc-m[data-yg-f]::after {border-right:1px solid #b4787d}
@media(min-width:471px) {FRAME.ygcf-prog .fc-m[data-yg-f] .fc-n {min-width:76px;border-right:1px solid var(--cf-rule)}}
FRAME.ygcf-s27 {
  --cf-title:"경기장 입장권";--cf-panel:#22171d;--cf-head:#51202c;--cf-accent:#ffc857;--cf-away:#ffae92;
  --cf-rule:#856032;--cf-x:40px;--cf-time:0px;--cf-end:auto;--cf-left:80px;--cf-right:5px;
  border-top:3px solid var(--cf-accent)!important
}
FRAME.ygcf-s27 .ovf-h {background:linear-gradient(105deg,var(--ovp-c1,#731f39) -120%,#51202c 45%)!important}
FRAME.ygcf-s27 .ovf-h b::after {
  display:inline-block!important;position:static!important;transform:none!important;content:"27/28"!important;
  background:var(--cf-accent)!important;color:var(--cf-panel)!important;
  margin-left:6px!important;padding:1px 5px!important;font:800 12px/18px system-ui!important;border-radius:2px
}
FRAME.ygcf-s27 .fc-m[data-yg-f]::after {border-right:1px dashed #d9994e}
@media(min-width:471px) {FRAME.ygcf-s27 .fc-m[data-yg-f] .fc-n {min-width:76px}}

/* singles-v1 (jacob 12-27 "전부 만들기"): four more windows. They stand still; the size of the words and the number of lines are the user's own. */
FRAME.ygcf-phone {
  --cf-title:"휴대폰";--cf-panel:#eef1f6;--cf-head:#ffffff;--cf-ink:#14171c;--cf-dim:#4b5566;
  --cf-accent:#1557c4;--cf-away:#a32a4a;--cf-alt:transparent;--cf-rule:#cfd6e2;
  border:5px solid #14171c!important;border-radius:20px!important
}
FRAME.ygcf-phone .ovf-h {border-radius:14px 14px 0 0;background:linear-gradient(#14171c,#14171c) top/76px 5px no-repeat,var(--cf-head)!important;padding-top:9px!important}
FRAME.ygcf-phone .ovf-rl > .fc-m {margin:0 0 3px!important}
FRAME.ygcf-phone .fc-m:is([data-yg-f],.fc-coq,.re) .fc-t {
  display:inline-block!important;vertical-align:top;box-sizing:border-box;background:#fff!important;border-radius:4px 12px 12px 12px;padding:1px 9px;line-height:21px!important;box-shadow:0 0 0 1px #d9dfe9
}
FRAME.ygcf-phone .fc-m[data-yg-side=them] .fc-t {background:#fdeaf0!important}
FRAME.ygcf-phone .ovf-rl > .fc-m:last-child:is([data-yg-f],.fc-coq,.re) {background-color:transparent!important}
FRAME.ygcf-phone .ovf-rl > .fc-m:last-child:is([data-yg-f],.fc-coq,.re) .fc-t {background:#1f66d6!important;color:#fff!important;box-shadow:none}
FRAME.ygcf-karaoke {
  --cf-title:"다음 곡";--cf-panel:#34105f;--cf-head:#240a49;--cf-accent:#ffe14a;--cf-away:#9fe8ff;--cf-dim:#f3dcff;--cf-alt:transparent;--cf-rule:#ffffff2e;
  background:radial-gradient(circle at 88% 30%,#ffffff14 0 38px,transparent 39px),radial-gradient(circle at 12% 70%,#ffffff12 0 26px,transparent 27px),radial-gradient(circle at 74% 92%,#ffffff12 0 46px,transparent 47px),linear-gradient(135deg,#2a0d5e,#5d1786 60%,#9a2272)!important
}
FRAME.ygcf-karaoke .ovf-h {border-top:3px solid #ff5b8c!important}
FRAME.ygcf-karaoke .ovf-rl > .fc-m:is([data-yg-f],.fc-coq,.re) {text-align:center!important}
FRAME.ygcf-karaoke .fc-m:is([data-yg-f],.fc-coq,.re) .fc-t {font-weight:800!important;text-shadow:0 1px 0 #1d0742,0 0 3px #1d0742!important}
FRAME.ygcf-karaoke .ovf-rl > .fc-m:last-child:is([data-yg-f],.fc-coq,.re) {background-color:#1d0742a6!important}
FRAME.ygcf-karaoke .ovf-rl > .fc-m:last-child:is([data-yg-f],.fc-coq,.re) .fc-t {color:#7ff0ff!important}
FRAME.ygcf-stands {
  --cf-title:"관중석";--cf-panel:#1c2738;--cf-head:#131c2a;--cf-ink:#14171c;--cf-accent:#ffd257;--cf-away:#a9ceff;--cf-dim:#d7e0ee;--cf-alt:transparent;--cf-rule:#ffffff26;
  padding-bottom:38px!important;background:CROWD bottom left/232px 36px repeat-x,var(--cf-panel)!important
}
FRAME.ygcf-stands .ovf-h,FRAME.ygcf-stands .ovf-h :is(b,small,span) {--cf-ink:#f3f6fb}
FRAME.ygcf-stands .ovf-rl > .fc-m {margin:0 0 3px!important}
FRAME.ygcf-stands .fc-m:is([data-yg-f],.fc-coq,.re) .fc-t {
  display:inline-block!important;vertical-align:top;box-sizing:border-box;background:#fff!important;color:#14171c!important;border-radius:9px;padding:1px 9px;line-height:21px!important
}
FRAME.ygcf-stands .ovf-rl > .fc-m:last-child:is([data-yg-f],.fc-coq,.re) {background-color:transparent!important}
FRAME.ygcf-stands .ovf-rl > .fc-m:last-child:is([data-yg-f],.fc-coq,.re) .fc-t {background:#ffe08a!important}
FRAME.ygcf-stands .cl-slot .cl-small .cl-text,FRAME.ygcf-stands .cl-slot .cl-small .cap-acts button {color:#f3f6fb!important}
FRAME.ygcf-washline {
  --cf-title:"빨랫줄";--cf-panel:#cfeafa;--cf-head:#e9f6fd;--cf-ink:#12283a;--cf-dim:#2f4a5e;--cf-accent:#8a3b12;--cf-away:#1b4f86;--cf-alt:transparent;--cf-rule:#7fa9c4;
  background:linear-gradient(#a9daf6,#e3f4fd)!important
}
FRAME.ygcf-washline .ovf-h {border-bottom:3px solid #6b4a2a!important}
FRAME.ygcf-washline .ovf-rl > .fc-m {margin:0 0 5px!important}
FRAME.ygcf-washline .fc-m:is([data-yg-f],.fc-coq,.re) .fc-t {
  display:inline-block!important;vertical-align:top;box-sizing:border-box;padding:5px 16px 1px;line-height:20px!important;color:#12283a!important;
  background:linear-gradient(#c98a45,#c98a45) 20px 0/4px 5px no-repeat,linear-gradient(#c98a45,#c98a45) calc(100% - 20px) 0/4px 5px no-repeat,#fff!important;
  clip-path:polygon(9px 0,calc(100% - 9px) 0,100% 62%,calc(100% - 7px) 78%,calc(100% - 9px) 70%,calc(100% - 9px) 100%,9px 100%,9px 70%,7px 78%,0 62%)
}
FRAME.ygcf-washline .fc-m[data-yg-side=us] .fc-t {background:linear-gradient(#f1c088,#f1c088) 20px 0/4px 5px no-repeat,linear-gradient(#f1c088,#f1c088) calc(100% - 20px) 0/4px 5px no-repeat,#b3172b!important;color:#fff!important}
FRAME.ygcf-washline .ovf-rl > .fc-m:last-child:is([data-yg-f],.fc-coq,.re) {background-color:transparent!important}
FRAME:is(.ygcf-phone,.ygcf-karaoke,.ygcf-stands,.ygcf-washline) .ovf-rl > .fc-m :is(.fc-n,.fc-t) {opacity:1!important}

/* chat-real-v1 (jacob 12-17 20:43 KST '채팅 좀더 진짜 채팅창처럼'): every skin keeps its colours and header but the rows read
   like a real chat: nick (side colour) then the message on one line, no 우리/상대 tags, no minute column, no ruled log rows. */
FRAME .ovf-rl > .fc-m:is([data-yg-f],.fc-coq,.re)::before,
FRAME .ovf-rl > .fc-m:is([data-yg-f],.fc-coq,.re)::after {content:none!important;display:none!important;border:0!important}
FRAME .ovf-rl > .fc-m:is([data-yg-f],.fc-coq,.re) {
  padding:0 6px 0 8px!important;border-bottom:0!important;background-image:none!important;
  line-height:22px!important
}
FRAME .ovf-rl > .fc-m:last-child:is([data-yg-f],.fc-coq,.re) {background-color:color-mix(in srgb,var(--cf-accent) 12%,transparent)!important}
FRAME .ovf-rl > .fc-m[data-yg-f] .fc-n {min-width:0!important;border-right:0!important;text-decoration:none!important}
FRAME.ygcf-forum .ovf-rl > .fc-m.re {padding-left:20px!important}

`.replaceAll('FRAME', '#ovRoot #ovFan .ov-fan.ygcf-skin').replace('CROWD', crowd());
  document.head.appendChild(style);
  Y.mods.chatframes = { frame, read, watch, styled: id => worn.includes(id) };
})(window.YG);
