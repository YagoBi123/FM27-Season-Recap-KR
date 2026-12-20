/* Solid panels for colour-keyed overlay windows. Opacity is set by the host. */
(function () {
  'use strict';
  var Y = window.YG = window.YG || {}, sent = '', at = 0;
  const fan = 'html.overlay.chatwin #ovFan', strip = 'html.overlay.chatwin #ovStrip';
  const caption = 'html.overlay.capwin.ov-bw #ovRoot.cap';
  var st = document.getElementById('ovuni-css');
  if (!st) try {
    const host = 'html.overlay.ovuni', panel = host + ':not(.capwin):not(.notewin)';
    const pin = host + ' .ovf-pin:not(.skn)', cap = host + ' #ovRoot.cap';
    const capA = cap + '.st-a:not(.skn)', capC = cap + '.st-c:not(.skn)', line = cap + '.st-line:not(.skn)';
    st = document.createElement('style');
    st.id = 'ovuni-css';
    st.textContent = `
${panel}, ${panel} body{background:var(--uin8, #16121f)!important}
${panel} #ovRoot:not(.cap){background:var(--uin8, #16121f)!important;box-shadow:inset 0 0 0 1px var(--uin18, #5a556a)}
${panel} #ovRoot:not(.cap):before{background:var(--uic10_14_2, #c77dff)!important}
${host} #ovRoot.pop #ovStrip{background:var(--uin8, #16121f)!important}
${pin}{background:var(--uin10, #211b2e)!important;border-color:var(--uin18, #5a556a)!important;border-left-color:var(--uic10_14_2, #c77dff)!important}
${pin} .co-av{box-shadow:0 0 0 2px var(--uin10, #211b2e), 0 0 0 3.5px var(--uic10_14_2, #c77dff)!important}
${pin} .op-h{color:var(--uic10_14_2, #c77dff)!important}
${pin} p{color:var(--uin38, #e8ecf4)!important}
${pin} p .con{color:var(--uic10_14_2, #c77dff)!important}
${capA} p{background:var(--uin8, #16121f)!important;color:var(--uin38, #e8ecf4)!important;border-color:var(--uin18, #5a556a)!important}
${capA} p .con{color:var(--uic10_14_2, #c77dff)!important}
${capA} .cap-nm b, ${capA} .cap-nm i{background:var(--uic10_14_2, #c77dff)!important;color:var(--uic10_4_0, #1a0b2e)!important}
${capA} .cap-ph .co-av{box-shadow:0 0 0 4px var(--uin8, #16121f), 0 0 0 6px var(--uic10_14_2, #c77dff)!important}
${capA}.idle p{color:var(--uin33, #b9c4da)!important}
${capC} .cap-row{background:var(--uin8, #16121f)!important;border:2px solid var(--uin18, #5a556a)!important;border-left:4px solid var(--uic10_14_2, #c77dff)!important}
${capC} p{background:var(--uin8, #16121f)!important;color:var(--uin38, #e8ecf4)!important}
${capC} p .con{color:var(--uic10_14_2, #c77dff)!important}
${capC} .cap-ph .co-av{box-shadow:0 0 0 4px var(--uic10_14_2, #c77dff)!important}
${capC} .cap-nm i{background:var(--uic10_14_2, #c77dff)!important;color:var(--uic10_4_0, #1a0b2e)!important}
${line} .cap-row{background:var(--uin8, #16121f)!important;border-color:var(--uin18, #5a556a)!important;border-left-color:var(--uic10_14_2, #c77dff)!important}
${line} .cap-ph .co-av{box-shadow:0 0 0 2px var(--uin8, #16121f), 0 0 0 4px var(--uic10_14_2, #c77dff)!important}
${line} .cap-nm b{background:var(--uic10_14_2, #c77dff)!important}
${line} p{color:var(--uin38, #e8ecf4)!important}
${line} p .con{color:var(--uic10_14_2, #c77dff)!important}
${host} #ovRoot.cap:not(.skn) p.cap-o{background:var(--uin10, #211b2e)!important;border-color:var(--uin10, #211b2e)!important;color:var(--uin33, #b9c4da)!important}
.cappv.uni.st-a:not(.skn) p, .cappv.uni.st-c:not(.skn) p{background:var(--uin8, #16121f)!important;color:var(--uin38, #e8ecf4)!important;border-color:var(--uin18, #5a556a)!important}
html.overlay #ovRoot :is(.ov-move,.ov-lines,.gs-mv,button[data-ovundo],button[data-ovdone],.ov-lines button,#ovEditSize){font-size:13px!important}
html.overlay body #ovRoot.gsroot .pn4 .pn4-main em:not(.gold,.cool){background:var(--yg-inset,#12382f)!important;color:var(--yg-ink,#fff)!important}
html.overlay body:not(.ysw-ovset,.ysw-ovtop,[data-ys-top],[data-ys-other]) #ovRoot.gsroot .pn4-tag{background:var(--pn-lead,var(--yg-key,#243755))!important;color:var(--pn-on-lead,var(--yg-inv,#fff))!important}
html.overlay body #ovRoot.gsroot .pn4-tag :is(b,small,i){color:inherit!important}
html.overlay body #ovRoot.gsroot .pn4[data-kind=goal] :is(.pn4-main em,.pn4-list b){font-size:13px!important}
html.overlay #ovRoot .ov-move{flex-wrap:wrap;gap:4px!important}
html.overlay #ovRoot .ov-move button{padding-inline:4px!important;margin-inline:0!important}html.overlay #ovRoot .ov-move .ov-lines button{height:24px;line-height:16px;padding-block:3px}
html.overlay #ovRoot .ov-move>span:first-child{flex:1 0 140px;word-break:keep-all}
html.overlay.chatwin #ovRoot #ovStrip.ov-strip{display:grid;grid-template-columns:42px repeat(auto-fit,minmax(94px,1fr))}
${strip} .ov-tag{grid-row:span 2;padding-inline:2px}
${strip} .ov-st{padding:3px 5px}
${strip} .ov-st small{font-size:13px;color:#d6e0f3}
${strip} .ov-st>div{gap:3px}${strip} .ov-st em{min-width:8px}
${strip} .ov-st :is(b,span){min-width:max-content}
@container (max-width:400px){${strip} .ov-st{padding-block:1px;line-height:16px}}
`;
    document.head.appendChild(st);
  } catch (e) {}
  // The host sizes the viewport to the content. Derive the ceiling from
  // physical display scale only, never from the last viewport width.
  var doc = document.documentElement;
  var chatWindow = doc.classList.contains('chatwin');
  if (chatWindow || (doc.classList.contains('capwin') && !doc.classList.contains('goalwin'))) {
    var fitScale = function () {
      var px = Math.floor(900 / Math.max(1, window.devicePixelRatio || 1)) + 'px';
      if (doc.style.getPropertyValue('--ov-limit') !== px) doc.style.setProperty('--ov-limit', px);
    };
    fitScale();
    window.addEventListener('resize', fitScale, { passive: true });
    var fit = document.createElement('style');
    fit.textContent = `
html.overlay.chatwin.ov-bw #ovRoot{width:clamp(240px,var(--ovbw),var(--ov-limit))!important}
html.overlay.capwin.ov-bw body #ovRoot#ovRoot.cap:not(.cl-active){width:clamp(280px,var(--ovbw),var(--ov-limit))!important;min-width:0!important}
${caption} .cap-row{width:100%!important;min-width:0!important}
${caption} .cap-bd{min-width:0!important;overflow-wrap:anywhere}
${caption} .cap-nm{flex-wrap:wrap!important;white-space:normal!important}
${fan} .ov-fan .ovf-h{flex-wrap:wrap!important;height:auto!important;row-gap:4px}
${fan} .ov-fan,${fan} .ov-fan .ovf-h :is(b,span,small){font-size:13px}
${fan} .ov-fan :is(.fc-mo,.fc-bd.bj,.fc-bd.mgr){font-size:13px!important}
html.overlay.chatwin.ov-bh #ovRoot:has(#ovFan>.ov-fan:not(.ovf-chip,.ov-fan-sample)){max-height:none!important;overflow:hidden!important}
html.overlay.chatwin.ov-bh #ovFan>.ov-fan:not(.ovf-chip,.ov-fan-sample){height:min(var(--ovbh),var(--ovmx,400px))}
${fan}>.ov-fan:not(.ovf-chip,.ov-fan-sample),
${fan}>.ov-fan:not(.ovf-chip,.ov-fan-sample) :is(.ovf-row,.ovf-list){min-height:min-content!important}
${fan}>.ov-fan:not(.ovf-chip,.ov-fan-sample) .ovf-rows{
  contain:size;contain-intrinsic-height:var(--ov-now,88px);min-height:var(--ov-now,88px)!important
}
${fan} .ov-fan .ovf-rl .fc-m:last-child,
${fan} .ov-fan .ovf-rl .fc-m.don:last-child .fc-t{
  -webkit-line-clamp:unset!important;white-space:normal!important;overflow-wrap:anywhere
}
`;
    document.head.appendChild(fit);
  }
  // Only the last row and the pinned caption need guaranteed space. Let
  // older rows leave the top instead of scrolling the entire frame away.
  var chatWatch;
  function watchLatest() {
    var pane = document.getElementById('ovFan');
    if (!pane || chatWatch || !window.ResizeObserver) return;
    var latest, sizes = new ResizeObserver(function () {
      if (latest) pane.style.setProperty('--ov-now', Math.ceil(latest.offsetHeight + 17) + 'px');
    });
    function follow() {
      var row = pane.querySelector('.ovf-rl > :last-child');
      if (row === latest) return;
      sizes.disconnect();
      if ((latest = row)) sizes.observe(row);
      else pane.style.removeProperty('--ov-now');
    }
    chatWatch = new MutationObserver(follow);
    chatWatch.observe(pane, {childList:true, subtree:true});
    follow();
  }
  // every non-goal window's alpha (Yagobi.exe ov:op); the note's own fade-out sets window.__pnFade while it steps the alpha down
  function sync(host, op) { if (chatWindow && !chatWatch) queueMicrotask(watchLatest); if (window.__pnFade) return; var now = Date.now(), msg = 'ov:op:' + op; if (sent !== msg || now - at > 15000) { sent = msg; at = now; host(msg); } }
  // The movable header belongs to the window, not to its saved content box.
  // Use the existing flow bar. An untitled live edge gets a badge only when
  // there is real free space outside the card in the host's viewport.
  var gauge, watched, watching;
  // Insert the preview after the live strip, before later theme overrides.
  function preview() {
    if (!chatWindow || !st || document.getElementById('ovChatEdit')) return;
    const link = document.createElement('link');
    link.id = 'ovChatEdit';
    link.rel = 'stylesheet';
    link.href = '/v6-ovchat-edit.css?b=' + encodeURIComponent(Y.state?.data?.version || '');
    link.onload = () => { if (Y.state?.ovMove) window.__y7Source?.paint(); };
    st.after(link);
  }
  if (Y.state?.ovMove) preview();
  function edit(moving, edge, barH) {
    if (moving) preview();
    var root = document.getElementById('ovRoot');
    if (!root) return;
    var bar = moving && root.querySelector('#ovHead>.ov-move,:scope.gsroot>.gs-mv');
    if (!moving && !edge) {
      if (gauge) gauge.remove();
      if (watching) watching.disconnect();
      watched = null;
      root.style.removeProperty('--ov-edit-h');
      return;
    }
    if (!gauge) {
      gauge = document.createElement('output');
      gauge.id = 'ovEditSize';
      gauge.setAttribute('aria-label', '본문 크기');
    }
    if (bar) {
      if (gauge.parentElement !== bar) bar.insertBefore(gauge, bar.querySelector('button.ov-undo,[data-ovdone]'));
      root.style.setProperty('--ov-edit-h', barH + 'px');
    } else if (edge) {
      if (gauge.parentElement !== document.body) document.body.appendChild(gauge);
    } else {
      gauge.remove();
      return;
    }
    function draw() {
      var r = root.getBoundingClientRect(), h = bar ? Math.ceil(bar.getBoundingClientRect().height) : 0;
      if (bar && h !== barH) { barH = h; root.style.setProperty('--ov-edit-h', h + 'px'); }
      var str = Math.round(r.width) + ' × ' + Math.max(0, Math.round(r.height - h)) + ' px';
      if (gauge.textContent !== str) gauge.textContent = str;
      if (!bar) {
        var y = r.top >= 27 ? r.top - 27 : r.bottom + 3;
        gauge.hidden = y + 24 > innerHeight || innerWidth < 132;
        gauge.style.top = y + 'px';
        gauge.style.left = Math.max(0, Math.min(r.left, innerWidth - 132)) + 'px';
      } else {
        gauge.hidden = false;
        if (bar.scrollWidth > bar.clientWidth + 1) gauge.hidden = true;
      }
    }
    draw();
    var node = bar || root;
    if (node !== watched && typeof ResizeObserver !== 'undefined') {
      if (watching) watching.disconnect();
      watched = node;
      watching = new ResizeObserver(draw);
      watching.observe(root);
      if (bar) watching.observe(bar);
    }
  }
  Y.mods = Y.mods || {}; Y.mods.ovuni = { sync: sync, edit: edit };
})();
