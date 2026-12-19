/* fm-skin-v1 (jacob 12-08 15:12 KST picked "FM 느낌으로 바꾸기"): the shared palette follows FM27 own in-match pop-up: dark purple #16121f, light edge #5a556a, purple accent #c77dff (was navy + yellow). */
/* 🪟 ov-uni-v1 (야고비 6; jacob 12-06 "셋다 통일"): the shared look of the windows over FM (chat, 비서 caption, 중계 노트) and their one
   "FM 위 창 진하기". Loaded only in those windows (never in the main window), so 야고비's startup does not grow. */
(function () {
  'use strict';
  var Y = window.YG = window.YG || {}, sent = '', at = 0;
  try { if (!document.getElementById('ovuni-css')) { var st = document.createElement('style'); st.id = 'ovuni-css'; st.textContent = "/* ov-uni-v1 (jacob 12-06 \"셋다 통일시키자\"): fan chat, 비서 caption (A/C/line/📌) and 선수 노트 share one panel look — navy #16121f, line #5a556a, yellow #c77dff. Bought skins keep their own look. Solid colours only (the caption window is colour-keyed); see-through comes from the one window 진하기 setting. */\nhtml.overlay.ovuni:not(.capwin):not(.notewin), html.overlay.ovuni:not(.capwin):not(.notewin) body { background: var(--uin8, #16121f) !important; }\nhtml.overlay.ovuni:not(.capwin):not(.notewin) #ovRoot:not(.cap) { background: var(--uin8, #16121f) !important; box-shadow: inset 0 0 0 1px var(--uin18, #5a556a); }\nhtml.overlay.ovuni:not(.capwin):not(.notewin) #ovRoot:not(.cap):before { background: var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.pop #ovStrip { background: var(--uin8, #16121f) !important; }\nhtml.overlay.ovuni .ovf-pin:not(.skn) { background: var(--uin10, #211b2e) !important; border-color: var(--uin18, #5a556a) !important; border-left-color: var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni .ovf-pin:not(.skn) .co-av { box-shadow: 0 0 0 2px var(--uin10, #211b2e), 0 0 0 3.5px var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni .ovf-pin:not(.skn) .op-h { color: var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni .ovf-pin:not(.skn) p { color: var(--uin38, #e8ecf4) !important; }\nhtml.overlay.ovuni .ovf-pin:not(.skn) p .con { color: var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-a:not(.skn) p { background: var(--uin8, #16121f) !important; color: var(--uin38, #e8ecf4) !important; border-color: var(--uin18, #5a556a) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-a:not(.skn) p .con { color: var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-a:not(.skn) .cap-nm b, html.overlay.ovuni #ovRoot.cap.st-a:not(.skn) .cap-nm i { background: var(--uic10_14_2, #c77dff) !important; color: var(--uic10_4_0, #1a0b2e) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-a:not(.skn) .cap-ph .co-av { box-shadow: 0 0 0 4px var(--uin8, #16121f), 0 0 0 6px var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-a:not(.skn).idle p { color: var(--uin33, #b9c4da) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-c:not(.skn) .cap-row { background: var(--uin8, #16121f) !important; border: 2px solid var(--uin18, #5a556a) !important; border-left: 4px solid var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-c:not(.skn) p { background: var(--uin8, #16121f) !important; color: var(--uin38, #e8ecf4) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-c:not(.skn) p .con { color: var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-c:not(.skn) .cap-ph .co-av { box-shadow: 0 0 0 4px var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-c:not(.skn) .cap-nm i { background: var(--uic10_14_2, #c77dff) !important; color: var(--uic10_4_0, #1a0b2e) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-line:not(.skn) .cap-row { background: var(--uin8, #16121f) !important; border-color: var(--uin18, #5a556a) !important; border-left-color: var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-line:not(.skn) .cap-ph .co-av { box-shadow: 0 0 0 2px var(--uin8, #16121f), 0 0 0 4px var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-line:not(.skn) .cap-nm b { background: var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-line:not(.skn) p { color: var(--uin38, #e8ecf4) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-line:not(.skn) p .con { color: var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.cap:not(.skn) p.cap-o { background: var(--uin10, #211b2e) !important; border-color: var(--uin10, #211b2e) !important; color: var(--uin33, #b9c4da) !important; }\n.cappv.uni.st-a:not(.skn) p, .cappv.uni.st-c:not(.skn) p { background: var(--uin8, #16121f) !important; color: var(--uin38, #e8ecf4) !important; border-color: var(--uin18, #5a556a) !important; }\n"; document.head.appendChild(st); } } catch (e) { }
  // A saved live box may be shorter than the move controls plus the pinned sample.
  if (st) st.textContent += `
html.overlay #ovRoot :is(.ov-move,.ov-lines,.gs-mv,button[data-ovundo],button[data-ovdone],.ov-lines button,#ovEditSize){font-size:13px!important}
html.overlay body #ovRoot.gsroot .pn4[data-kind=goal] :is(.pn4-main em,.pn4-list b){font-size:13px!important}
html.overlay #ovRoot .ov-move{flex-wrap:wrap;gap:4px!important}
html.overlay #ovRoot .ov-move button{padding-inline:4px!important;margin-inline:0!important}html.overlay #ovRoot .ov-move .ov-lines button{height:24px;line-height:16px;padding-block:3px}
html.overlay #ovRoot .ov-move>span:first-child{flex:1 0 140px;word-break:keep-all}
html.overlay.chatwin #ovRoot #ovStrip.ov-strip{display:grid;grid-template-columns:42px repeat(auto-fit,minmax(94px,1fr))}
html.overlay.chatwin #ovStrip .ov-tag{grid-row:span 2;padding-inline:2px}
html.overlay.chatwin #ovStrip .ov-st{padding:3px 5px}
html.overlay.chatwin #ovStrip .ov-st small{font-size:13px;color:#d6e0f3}
html.overlay.chatwin #ovStrip .ov-st>div{gap:3px}html.overlay.chatwin #ovStrip .ov-st em{min-width:8px}
html.overlay.chatwin #ovStrip .ov-st :is(b,span){min-width:max-content}
html.overlay.chatwin #ovRoot:has(.ov-fan-sample){max-height:none!important}
html.overlay.chatwin #ovFan .ov-fan-sample{height:auto!important;min-height:min(calc(var(--ovn,4)*19px + 46px),var(--ovmx,400px))}
html.overlay.chatwin #ovFan .ov-fan-sample .ovf-pin p{display:block!important;white-space:normal!important;overflow-wrap:anywhere}
html.overlay.chatwin #ovFan .ov-fan-sample .ovf-row{container-type:inline-size!important;flex:1 0 auto!important}
html.overlay.chatwin #ovFan .ov-fan-sample .ovf-list{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(min(210px,100%),1fr));align-content:end;column-gap:8px}
html.overlay.chatwin #ovFan .ov-fan-sample :is(.fc-m,.fc-n,.fc-t,.op-h,em){font-size:13px!important;line-height:19px!important}
html.overlay.chatwin #ovFan .ov-fan-sample .fc-m{height:auto!important;min-height:20px;white-space:normal!important;overflow-wrap:anywhere;transform:none!important}html.overlay.chatwin #ovFan .ov-fan-sample .fc-m :is(.fc-n,.fc-t){white-space:normal!important}
html.overlay.chatwin.ov-bw #ovRoot:has(.ov-fan-sample){container-type:inline-size}
@container (max-width:400px){
  html.overlay.chatwin #ovHead .ov-move{padding-block:3px!important;line-height:16px!important;row-gap:2px!important}
  html.overlay.chatwin #ovStrip .ov-st{padding-block:1px;line-height:16px}
  html.overlay.chatwin #ovFan .ov-fan-sample>.ovf-h{padding-block:0!important;min-height:19px}
  html.overlay.chatwin #ovFan .ov-fan-sample>.ovf-pin{padding-block:4px;margin-bottom:4px}
  html.overlay.chatwin #ovFan .ov-fan-sample :is(.fc-m,.fc-n,.fc-t,.op-h,em,p){line-height:17px!important}
  html.overlay.chatwin #ovFan .ov-fan-sample .fc-m{min-height:17px}
}
`;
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
html.overlay.capwin.ov-bw #ovRoot.cap .cap-row{width:100%!important;min-width:0!important}
html.overlay.capwin.ov-bw #ovRoot.cap .cap-bd{min-width:0!important;overflow-wrap:anywhere}
html.overlay.capwin.ov-bw #ovRoot.cap .cap-nm{flex-wrap:wrap!important;white-space:normal!important}
html.overlay.chatwin #ovFan .ov-fan .ovf-h{flex-wrap:wrap!important;height:auto!important;row-gap:4px}
html.overlay.chatwin #ovFan .ov-fan,html.overlay.chatwin #ovFan .ov-fan .ovf-h :is(b,span,small){font-size:13px}
html.overlay.chatwin #ovFan .ov-fan :is(.fc-mo,.fc-bd.bj,.fc-bd.mgr){font-size:13px!important}
html.overlay.chatwin.ov-bh #ovRoot:has(#ovFan>.ov-fan:not(.ovf-chip,.ov-fan-sample)){max-height:none!important;overflow:hidden!important}
html.overlay.chatwin.ov-bh #ovFan>.ov-fan:not(.ovf-chip,.ov-fan-sample){height:min(var(--ovbh),var(--ovmx,400px))}
html.overlay.chatwin #ovFan>.ov-fan:not(.ovf-chip,.ov-fan-sample),
html.overlay.chatwin #ovFan>.ov-fan:not(.ovf-chip,.ov-fan-sample) :is(.ovf-row,.ovf-list){min-height:min-content!important}
html.overlay.chatwin #ovFan>.ov-fan:not(.ovf-chip,.ov-fan-sample) .ovf-rows{
  contain:size;contain-intrinsic-height:var(--ov-now,88px);min-height:var(--ov-now,88px)!important
}
html.overlay.chatwin #ovFan .ov-fan .ovf-rl .fc-m:last-child,
html.overlay.chatwin #ovFan .ov-fan .ovf-rl .fc-m.don:last-child .fc-t{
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
  function edit(moving, edge, barH) {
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
