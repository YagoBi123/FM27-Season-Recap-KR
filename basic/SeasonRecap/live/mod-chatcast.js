/* mod-chatcast.js — 방송 채팅 (cast-v1 · jacob 12-22 card "B 방송 채팅").
   The chat keeps its rows (닉 + 한 줄) and its pace. This file only dresses the window: a club-colour head band with LIVE and a
   chat-speed meter, a glass frame like the 정보판, the top row fading out instead of being cut, a GOAL banner for our goals
   (in the pinned slot for a few seconds; the list keeps it as one coloured row), the cheers gathered in one "× n" row and small sticker words on some lines.
   Loaded when a match chat opens (main window: mod-fanchat.js · game overlay: fanOvHtml in app.js), never at app start.
   A worn coin-shop chat frame (mod-chatframes.js) and the small C look keep their own design: nothing here applies to them.
   채팅 설정 › 방송 꾸밈 (기본 있음). Markup, row classes and the height maths (--ovn) of the chat are not changed. */
(function () {
  var Y = window.YG; if (!Y || Y.chatCast) return;
  var CSS = [
    // the window over the game
    '.ov-fan.ygcast{--cast:var(--yg-cast,#3a4a66);border-radius:10px!important;overflow:hidden;border:1px solid rgba(255,255,255,.14)!important;background:linear-gradient(180deg,rgba(20,16,28,.93),rgba(14,14,20,.93))!important;box-shadow:0 8px 24px rgba(0,0,0,.4)}',
    '.ov-fan.ygcast .ovf-h{margin:0 0 4px!important;padding:4px 8px!important;border:0!important;border-radius:6px!important;background:linear-gradient(90deg,var(--cast),color-mix(in srgb,var(--cast) 18%,transparent) 72%)!important;color:#e6ebf5!important}',
    '.ov-fan.ygcast .ovf-h>i{display:none!important}.ov-fan.ygcast .ovf-h>b{color:#fff!important}',
    '.cc-live{text-decoration:none;margin:0!important;font-weight:900;font-size:10.5px;letter-spacing:.3px;color:#fff;display:inline-flex;align-items:center;gap:3px;flex:none}.cc-live:before{content:"";width:6px;height:6px;border-radius:50%;background:#ff4d4d;box-shadow:0 0 0 2px rgba(255,77,77,.3)}',
    '.cc-mt{display:inline-flex;align-items:flex-end;gap:2px;height:12px;flex:none}.cc-mt i{width:3px;border-radius:1px;background:rgba(255,255,255,.28);height:4px;transition:height .5s}',
    '.cc-mt.l1 i:nth-child(-n+1),.cc-mt.l2 i:nth-child(-n+2),.cc-mt.l3 i:nth-child(-n+3),.cc-mt.l4 i:nth-child(-n+4),.cc-mt.l5 i{background:#f5b83d}',
    '.cc-mt i:nth-child(1){height:4px}.cc-mt i:nth-child(2){height:6px}.cc-mt i:nth-child(3){height:8px}.cc-mt i:nth-child(4){height:10px}.cc-mt i:nth-child(5){height:12px}',
    '.ov-fan.ygcast .ovf-rows{-webkit-mask-image:linear-gradient(180deg,transparent 0,#000 12px);mask-image:linear-gradient(180deg,transparent 0,#000 12px)}',
  // narrow-v1 (jacob's photo 12-22 16:51, a 440 px window): the head is always one line; when room runs out the least needed part leaves first
  // (speed meter → worn title → the words '팬 채팅' → mood → reaction spots). LIVE, the viewers and the window buttons always stay.
  '.ov-fan.ygcast{container-type:inline-size;container-name:ygc}',
  '.ov-fan.ygcast .ovf-h{display:flex!important;flex-wrap:nowrap!important;align-items:center!important;gap:6px!important;white-space:nowrap!important;overflow:hidden!important;min-width:0}',
  '.ov-fan.ygcast .ovf-h>*{flex:none;white-space:nowrap!important}.ov-fan.ygcast .ovf-h>b{margin:0!important}.ov-fan.ygcast .ovf-h>.ovf-ttl{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}.ov-fan.ygcast .ovf-h>em{margin-left:auto!important;flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}.ov-fan.ygcast .ovf-h>em.ovf-tip{flex:0 1 auto}',
  '@container ygc (max-width:425px){.ov-fan.ygcast .ovf-h>.ovf-std{display:none!important}}@container ygc (max-width:385px){.ov-fan.ygcast .ovf-h .cc-mt{display:none!important}}@container ygc (max-width:355px){.ov-fan.ygcast .ovf-h>b{display:none!important}}@container ygc (max-width:300px){.ov-fan.ygcast .ovf-h>em{display:none!important}}@container ygc (max-width:250px){.ov-fan.ygcast .ovf-h .cc-rx{display:none!important}}',
  // the gift strip never runs under today's total; the pinned poll keeps to one line when the options are spots to press
  '#ovFan .ov-fan.ygcast .fc-tick{overflow:hidden}#ovFan .ov-fan.ygcast .fc-tks{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 14px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 14px),transparent)}#ovFan .ov-fan.ygcast .fc-tksum{padding-left:4px}',
  '@container ygc (max-width:470px){#ovFan .ov-fan.ygcast .fc-tks button.fc-tk{min-width:0!important;max-width:46%}#ovFan .ov-fan.ygcast .fc-tks button.fc-tk>span{overflow:hidden;text-overflow:ellipsis;min-width:0}}',
  // tk-fade-v1 (jacob's photo 12-22 21:30: the last gift chip 'skydohyun5 Kris' cut hard before 오늘): over FM the strip cannot be scrolled, so a
  // chip that does not fit fades out over its last 34 px instead of ending in half a word
  '#ovFan .ov-fan.ygcast .fc-tks{overflow:hidden;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 34px),transparent calc(100% - 2px))!important;mask-image:linear-gradient(90deg,#000 calc(100% - 34px),transparent calc(100% - 2px))!important}',
  // top-big-v1 (jacob 12-22 22:05 "너무작궁", his second word on it; a 455 px window): everything above the chat lines was 10 to 12 px beside
  // 16 px chat lines. The head, the gift strip, the pinned poll and the badges come up to the size of the lines. To pay for it the head
  // drops what is said elsewhere: the words '팬 채팅' always, the worn title under 560 px, the speed meter under 430 px.
  '#ovFan .ov-fan.ygcast .ovf-h{font-size:14.5px!important;min-height:34px;gap:7px!important}#ovFan .ov-fan.ygcast .ovf-h>b{display:none!important}',
  '#ovFan .ov-fan.ygcast .ovf-h .cc-live{font-size:13px!important}#ovFan .ov-fan.ygcast .ovf-h .cc-mt{transform:scale(1.2);margin:0 3px}#ovFan .ov-fan.ygcast .ovf-h>span:not([class]){font-size:15px!important;font-weight:800}#ovFan .ov-fan.ygcast .ovf-h>em{font-size:14px!important;font-style:normal}',
  '#ovFan .ov-fan.ygcast .ovf-h .cc-rx u{width:30px;height:24px;line-height:22px;font-size:14px;border-radius:12px}',
  '@container ygc (max-width:560px){#ovFan .ov-fan.ygcast .ovf-h>.ovf-std,#ovFan .ov-fan.ygcast .ovf-h>.ovf-ttl{display:none!important}}@container ygc (max-width:430px){#ovFan .ov-fan.ygcast .ovf-h .cc-mt{display:none!important}}@container ygc (max-width:340px){#ovFan .ov-fan.ygcast .ovf-h>em{display:none!important}}',
  '#ovFan .ov-fan.ygcast .fc-tks button.fc-tk{min-height:29px;font-size:13.5px!important;padding:2px 10px 2px 4px}#ovFan .ov-fan.ygcast .fc-tks button.fc-tk>i{width:21px;height:21px;font-size:12.5px}#ovFan .ov-fan.ygcast .fc-tks button.fc-tk>span{font-size:13.5px!important}#ovFan .ov-fan.ygcast .fc-tksum{font-size:14px!important;font-weight:800}',
  '#ovFan .ov-fan.ygcast .ovf-px .fc-m.sys{font-size:15px!important;line-height:1.35}',
  '#ovFan .ov-fan.ygcast .fc-mo{font-size:13px!important;line-height:19px}#ovFan .ov-fan.ygcast .fc-bd{font-size:12.5px!important}#ovFan .ov-fan.ygcast .cc-bd{font-size:12.5px!important}',
  'html body #ovRoot #ovFan .ov-fan.ygcast::before{opacity:.05!important}',
    // our goal: one coloured row in the list; while it is fresh the same row stands as a banner in the pinned slot above the lines
    '.fc-m.sys.cc-g{position:relative;overflow:hidden;text-align:left!important;padding:3px 12px!important;margin:3px 0!important;border-radius:6px!important;color:#fff!important;background:linear-gradient(100deg,var(--yg-cast,#13893f),color-mix(in srgb,var(--yg-cast,#13893f) 55%,#000) 62%,#16121c)!important}',
    '.fc-m.sys.cc-g .cc-gb{display:none}.fc-m.sys.cc-g .fc-t{color:#fff!important;font-weight:800!important}',
    '.ovf-castg .fc-m.sys.cc-g:not(.cc-gd){display:flex!important;flex-direction:column;justify-content:center;align-items:flex-start;padding:6px 12px!important;margin:2px 0 4px!important}',
    '.ovf-castg .fc-m.sys.cc-g:not(.cc-gd):after{content:"";position:absolute;right:-24px;top:-30px;width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,rgba(245,184,61,.5),transparent 65%);pointer-events:none}',
    '.ovf-castg .fc-m.sys.cc-g:not(.cc-gd) .cc-gb{display:block;font-size:22px;line-height:24px;font-weight:900;font-style:italic;letter-spacing:1px;text-shadow:0 2px 0 rgba(0,0,0,.35)}',
    '.ovf-castg .fc-m.sys.cc-g:not(.cc-gd) .fc-t{font-size:11.5px!important;line-height:16px!important;color:#ffe3a6!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}',
    '.ov-fan.ygcast .ovf-row.ovf-gbr{min-height:calc(var(--ovn,10)*19px - 60px)!important}.ovf-castg{flex:none}',
    '.ovf-castg .cc-in .cc-gb{animation:ccPop .5s cubic-bezier(.2,1.5,.4,1) both}@keyframes ccPop{0%{transform:scale(.6);opacity:0}100%{transform:none;opacity:1}}',
    // cast-v1b ③: the other big moments use the same banner in their own colour (conceded stays calm)
    '.fc-m.sys.cc-g.cc-k-conc{background:linear-gradient(100deg,#4b5263,#2b2f3a)!important}.fc-m.sys.cc-g.cc-k-redu{background:linear-gradient(100deg,#6b2a26,#2b1a1a)!important}.fc-m.sys.cc-g.cc-k-redt{background:linear-gradient(100deg,#b3261e,#5a120e)!important}',
    '.fc-m.sys.cc-g.cc-k-half,.fc-m.sys.cc-g.cc-k-ftd{background:linear-gradient(100deg,#3a4a66,#1d2330)!important}.fc-m.sys.cc-g.cc-k-ftw{background:linear-gradient(100deg,#0f6b3f,#0a2e1e)!important}.fc-m.sys.cc-g.cc-k-ftl{background:linear-gradient(100deg,#4b5263,#2b2f3a)!important}',
    '.ovf-castg .fc-m.sys.cc-g:not(.cc-k-goal):not(.cc-gd) .cc-gb{font-size:16px;font-style:normal;letter-spacing:0;line-height:20px}.ovf-castg .fc-m.sys.cc-g:not(.cc-k-goal):not(.cc-gd):after{display:none}.ovf-castg .fc-m.sys.cc-g:not(.cc-k-goal):not(.cc-gd) .fc-t{color:#e6ebf5!important}',
    // cast-plate-v1: the goal as a small plate in the list (one time, in its place). --p0 plate, --p1 the panel behind the score, --p2 accent, --p3 words
    '.cc-pi{display:flex;align-items:center;gap:12px;height:100%}.fc-m.sys.cc-pl{display:block!important;position:relative;isolation:isolate;overflow:hidden;box-sizing:border-box;height:52px!important;min-height:0!important;padding:0 12px 0 15px!important;margin:4px 0!important;border:0!important;border-radius:3px!important;background:var(--p0)!important;color:var(--p3)!important;text-align:left!important;line-height:1.2!important;white-space:nowrap;container-type:inline-size;box-shadow:none!important}',
    '.cc-pl:before{content:"";position:absolute;left:0;top:0;bottom:0;width:5px;background:var(--p2)}.cc-pl:after{content:"";position:absolute;z-index:-1;right:-12px;top:0;bottom:0;width:calc(var(--sw,150px) + 26px);background:var(--p1);transform:skewX(-14deg)}',
    '.cc-pl .cc-pi>b{flex:none;font-size:25px;font-weight:800;letter-spacing:2.5px;color:inherit}.cc-pl .cc-pi>b i{font-style:normal;display:inline-block}.cc-pl .cc-pi>span{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:2px}.cc-pl .cc-pi>span b,.cc-pl .cc-pi>span small{overflow:hidden;text-overflow:ellipsis;color:inherit}.cc-pl .cc-pi>span b{font-size:15.5px;font-weight:800;color:var(--p3)!important}.cc-pl .cc-pi>span small{font-size:13px;font-weight:700;color:var(--p4,var(--p2))}',
    '.cc-pl .cc-pi>em{flex:none;display:flex;align-items:center;gap:6px;font-style:normal;font-size:24px;font-weight:800;font-variant-numeric:tabular-nums;color:var(--p5,var(--p3))}.cc-pl .cc-pi>em img{width:27px;height:27px;object-fit:contain}.cc-pl .cc-pi>em u{text-decoration:none;display:inline-block;min-width:14px;text-align:center}.cc-pl .cc-pi>em s{text-decoration:none;width:9px;height:3px;background:currentColor}',
    '.fc-m.sys.cc-pl.conc{height:44px!important}.cc-pl.conc .cc-pi>b{font-size:17px;letter-spacing:0;font-weight:800;opacity:.92}.cc-pl.conc .cc-pi>em{font-size:21px}.cc-pl.conc .cc-pi>span b{font-size:14.5px;font-weight:700}.fc-m.sys.cc-pl.conc{filter:saturate(.6) brightness(.86)}',
    '@container (max-width:330px){.cc-pl .cc-pi>em img{display:none}.cc-pl .cc-pi>b{font-size:21px;letter-spacing:1px}.cc-pl:after{width:92px}}@container (max-width:250px){.cc-pl .cc-pi>span small{display:none}}',
    '.ovf-castg .fc-m.sys.cc-pl.conc{margin-bottom:12px!important}',
    // it plays once: --t is how long ago the goal came, so a redraw goes on where it was
    '.cc-pl.go{animation:ccIn .4s cubic-bezier(.2,.8,.2,1) var(--t) both}.cc-pl.go .cc-pi>b i{animation:ccUp .3s cubic-bezier(.2,.9,.3,1) calc(var(--t) + .3s + var(--i)*.07s) both}.cc-pl.go .cc-pi>span,.cc-pl.go .cc-pi>em{animation:ccUp .3s ease-out calc(var(--t) + .55s) both}.cc-pl.go .cc-pi>em u.r{animation:ccRoll .4s cubic-bezier(.3,1.4,.5,1) calc(var(--t) + .85s) both}.cc-pl.go.conc .cc-pi>em u.r{animation:none}',
    '@keyframes ccIn{0%{clip-path:inset(0 100% 0 0)}100%{clip-path:inset(0)}}@keyframes ccUp{0%{transform:translateY(14px);opacity:0}100%{transform:none;opacity:1}}@keyframes ccRoll{0%{transform:translateY(-22px);opacity:0}100%{transform:none;opacity:1}}@media (prefers-reduced-motion:reduce){.cc-pl.go,.cc-pl.go *{animation:none!important}}',
    // ⑤ the head band follows the mood of the room
    '.ov-fan.ygcast .ovf-h:has(.cc-hot){background:linear-gradient(90deg,#d9541e,#f5a623 58%,color-mix(in srgb,#f5a623 20%,transparent))!important;box-shadow:0 0 14px rgba(245,166,35,.45)}.ov-fan.ygcast .ovf-h:has(.cc-cold){background:linear-gradient(90deg,#3b4252,rgba(59,66,82,.2))!important}',
    // ⑧ the other side's fans carry their club's colour
    '.ov-fan.ygcast .ovf-rl>.fc-m[data-yg-side="them"]{background:linear-gradient(90deg,color-mix(in srgb,var(--yg-cast2,#7a1326) 42%,transparent),transparent 75%);box-shadow:inset 3px 0 0 var(--yg-cast2,#a3253a);padding-left:6px}',
    // sys-v1: the manager's three reaction spots in the head, month badge steps, the waiting promise chip, the full-time chat card
  '.ov-fan.ygcast .cc-rx{display:inline-flex;gap:3px;margin-left:6px;flex:none}.ov-fan.ygcast .cc-rx u{text-decoration:none;display:inline-block;width:24px;height:18px;line-height:17px;text-align:center;font-size:11px;border:1px solid rgba(255,255,255,.34);border-radius:9px;background:rgba(0,0,0,.28);cursor:pointer;transition:transform .2s}',
  '.fc-mo.m1{opacity:.82}.fc-mo.m6{background:#1e3a8a!important;color:#fff!important}.fc-mo.y1{background:#f5b83d!important;color:#14100a!important}.fc-mo.y2{background:#5a3d0c!important;color:#ffd27a!important;box-shadow:0 0 0 1px #f5b83d inset}',
  '.fc-tk.wait{border-style:dashed!important;opacity:.92}',
  '.fc-m.sys.chatsum{display:block!important;text-align:left!important;background:rgba(245,184,61,.07)!important;border:1px solid rgba(245,184,61,.45)!important;border-radius:7px!important;padding:5px 9px!important;margin:3px 0!important;color:#e6ebf5!important}.cc-sl{font-size:12.5px;line-height:1.55;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cc-sl b{color:#ffd27a}',
  '.fc-rgt{font-size:12.5px;padding:4px 2px}.fc-rgme{padding:5px 8px;margin-bottom:6px;border:1px solid rgba(245,184,61,.4);border-radius:7px;background:rgba(245,184,61,.07)}.fc-rgme b,.fc-rgr b{color:#f5b83d}.fc-rgr{display:grid;grid-template-columns:16px minmax(0,1fr) 40px 40px 72px 44px;gap:0 6px;align-items:center;padding:3px 8px;border-bottom:1px solid rgba(255,255,255,.06)}.fc-rgr.hd{opacity:.66;font-size:11px}.fc-rgr i,.fc-rgr em{font-style:normal}.fc-rgr span,.fc-rgr em{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fc-rgr span{font-weight:700}.fc-rgr u{text-decoration:none;font-weight:500;font-size:11px}',
// ② one more nick badge
    '.cc-bd{display:inline-block;font-style:normal;font-size:9.5px;font-weight:800;line-height:15px;border-radius:9px;padding:0 6px;margin-right:4px;vertical-align:1px}.cc-bd.g{background:#f5b83d;color:#14100a}.cc-bd.n{background:var(--yg-cast,#1e3a8a);color:#fff}.cc-bd.h{background:#0f5132;color:#c9f7dc}',
    // ⑥ fans' man of the match · ⑦ the first half in three moments
    '.fc-m.sys.momv,.fc-m.sys.htrec{display:block!important;text-align:left!important;background:rgba(255,255,255,.05)!important;border:1px solid rgba(255,255,255,.1)!important;border-radius:6px!important;padding:5px 9px!important;margin:3px 0!important;color:#e6ebf5!important}',
    '.cc-mh{font-size:11.5px;font-weight:800;color:#ffd27a;margin-bottom:2px}.cc-mh small{font-weight:600;color:#aab4c6;margin-left:6px}',
    '.cc-mr{display:grid;grid-template-columns:84px 1fr 36px;gap:8px;align-items:center;font-size:12px;font-weight:700;line-height:19px}.cc-mr span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cc-mr i{height:7px;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden}.cc-mr u{display:block;height:100%;border-radius:4px;background:#59627a}.cc-mr.top u{background:#f5b83d}.cc-mr b{text-align:right;font-size:11.5px}',
    '.cc-rr{display:flex;gap:8px;align-items:center;font-size:12.5px;line-height:21px;white-space:nowrap;overflow:hidden}.cc-rr i{font-style:normal;font-size:10px;font-weight:800;border-radius:9px;padding:0 6px;line-height:15px;background:#5a3d0c;color:#ffd27a;flex:none}.cc-rr i.k-g{background:var(--yg-cast,#1e3a8a);color:#fff}.cc-rr i.k-c{background:#4b5263;color:#e6ebf5}.cc-rr i.k-r{background:#b3261e;color:#fff}',
    // the cheers in one row
    '.fc-m.sys.wave{text-align:left!important;background:none!important;border:0!important;box-shadow:none!important;color:#ffd27a!important;font-weight:800!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.fc-m.sys.wave .fc-t{color:inherit!important}.fc-m.sys.wave b{margin-left:8px;font-size:11px;color:#ffd27a}',
    // sticker words
    '.cc-em{display:inline-block;font-style:normal;font-size:10px;line-height:16px;font-weight:900;padding:0 5px;margin:0 1px 0 3px;border-radius:5px;vertical-align:1px;color:#fff;background:var(--yg-cast,#c0303f);transform:rotate(-4deg)}.cc-em.y{background:#f5b83d;color:#14100a;transform:rotate(3deg)}',
    '@media (prefers-reduced-motion:reduce){.ovf-castg .cc-in .cc-gb{animation:none}}'
  ].join('\n');
  try { var st = document.createElement('style'); st.id = 'yg-chatcast-css'; st.textContent = CSS; document.head.appendChild(st); } catch (e) { }

  // the club's colour, read once from its crest (kept per crest; white text must stay readable on it)
  var KEY = 'yagobi.castcol', asked = {}, cur = {};
  function apply(c, v) { if (c && c !== cur[v]) { cur[v] = c; try { document.documentElement.style.setProperty(v, c); } catch (e) { } } }
  function hsl(r, g, b) { r /= 255; g /= 255; b /= 255; var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = 0; if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; } return [h, s, l]; }
  function color(src, them) {
    var v = them ? '--yg-cast2' : '--yg-cast', K = KEY + (them ? '2' : ''); if (!src) return; var m = {}; try { m = JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) { m = {}; }
    if (m.s === src && m.c) return apply(m.c, v); if (asked[src]) return; asked[src] = 1;
    try { var im = new Image(); im.onload = function () { try {
        var cv = document.createElement('canvas'); cv.width = cv.height = 24; var cx = cv.getContext('2d'); cx.drawImage(im, 0, 0, 24, 24); var px = cx.getImageData(0, 0, 24, 24).data, B = {}, best = null;
        for (var i = 0; i < px.length; i += 4) { if (px[i + 3] < 200) continue; var q = hsl(px[i], px[i + 1], px[i + 2]); if (q[1] < 0.35 || q[2] < 0.15 || q[2] > 0.75) continue; var k = Math.round(q[0] / 24) % 15, b = B[k] || (B[k] = { n: 0, h: 0, s: 0 }); b.n += q[1]; b.h += q[0] * q[1]; b.s += q[1] * q[1]; if (!best || b.n > best.n) best = b; }
        var c = best && best.n > 6 ? 'hsl(' + Math.round(best.h / best.n) + ' ' + Math.round(Math.min(78, Math.max(45, best.s / best.n * 100))) + '% 34%)' : them ? '#59627a' : '#3a4a66';   // a crest without a clear colour (or none): slate
        localStorage.setItem(K, JSON.stringify({ s: src, c: c })); apply(c, v); } catch (e) { } };
      im.onerror = function () { apply(them ? '#59627a' : '#3a4a66', v); };
      im.src = src; } catch (e) { }
  }
  // head of the overlay window: LIVE + how fast the chat is going (lines of the last 12 s)
  function head(rows, logo, mood, logo2, rx) {
    color(logo); color(logo2, 1); var now = Date.now(), n = 0; (rows || []).forEach(function (r) { if (now - (r.at || 0) < 12000) n++; });
    var md = /열광/.test(mood || '') ? ' cc-hot' : /한숨|폭발/.test(mood || '') ? ' cc-cold' : '';
    return '<u class="cc-live' + md + '">LIVE</u><span class="cc-mt l' + (n >= 9 ? 5 : n >= 6 ? 4 : n >= 4 ? 3 : n >= 2 ? 2 : 1) + '" title="채팅 속도"><i></i><i></i><i></i><i></i><i></i></span>' + (rx ? '<span class="cc-rx" title="감독 반응"><u data-ovrx="clap">👏</u><u data-ovrx="fire">🔥</u><u data-ovrx="grr">😤</u></span>' : '');
  }
  // the freshest goal row of the feed, as a banner above the lines (~7 s); '' when there is none
  // cast-plate-v1: the plate stands in the list, in its place. When a burst of lines carries it out at the top within its first 8 s, it stays there,
  // on top of the lines, and is not in the list as well: it is never to be seen twice, and never gone at once.
  var KEEP = 8000, held = 0, cur = null, seen = 0, eye = null;
  // cast-plate-v1b: between two draws many lines can come at once and push it out. The list is watched while it is fresh, so it moves to the top before the next picture.
  function watch() {
    var fan = document.querySelector('.ov-fan'), box = fan && fan.parentElement; if (!box || eye && eye.box === box) return;
    if (eye) eye.disconnect(); eye = new MutationObserver(stay); eye.box = box; eye.observe(box, { childList: true, subtree: true });
  }
  function stay() {
    if (!cur || Date.now() - cur.at > KEEP) { if (eye) eye.disconnect(); eye = cur = null; return; }
    var fan = eye.box.querySelector('.ov-fan'), row = fan && fan.querySelector('.ovf-alrow'); if (!row || fan.querySelector('.ovf-castg,.ovf-al')) return;
    var all = row.querySelectorAll('.ovf-rl>.cc-pl'), e = all[all.length - 1];
    if (e) { seen = cur.at; var strip = e.parentElement; if (strip.getBoundingClientRect().bottom - e.getBoundingClientRect().top <= strip.parentElement.getBoundingClientRect().height) return; e.remove(); } else if (seen !== cur.at) return;   // its turn has not come yet
    held = cur.at; row.classList.add('ovf-gbr'); row.insertAdjacentHTML('beforebegin', '<div class="ovf-castg">' + cur.html + '</div>');
  }
  function plateNow(r, a) {
    if (a < 1500) r.html = r.html.replace(/cc-pl( go)?/, 'cc-pl go').replace(/--t:[^;]*;/, '--t:' + -a + 'ms;'); else r.html = r.html.replace('cc-pl go', 'cc-pl');
    if (a > KEEP) return '';
    if (held !== r.at) { cur = { at: r.at, html: r.html }; watch(); var all = document.querySelectorAll('.ov-fan .ovf-rl .cc-pl'), e = all[all.length - 1], l = e && e.closest('.ovf-list'); if (a < 1500 || !l || e.getBoundingClientRect().top > l.getBoundingClientRect().top + 150) return ''; held = r.at; cur = null; }
    var h = r.html; r.html = ''; return '<div class="ovf-castg">' + h + '</div>';
  }
  function goal(rows) {
    cur = null; var now = Date.now(); for (var i = (rows || []).length - 1; i >= 0; i--) { var r = rows[i], a = now - (r.at || 0); if (a > KEEP) break; if (r.html && r.html.indexOf(' cc-pl') > 0) return plateNow(r, a);
      if (a < 7000 && r.html && r.html.indexOf(' cc-g') > 0) return '<div class="ovf-castg">' + (a < 900 ? r.html.replace(' cc-g', ' cc-g cc-in') : r.html) + '</div>'; }
    return '';
  }
  // cast-plate-v1: [plate, panel, accent, words, small words, score] of each competition, the colours of its GOAL screen (ids of mod-compday.js); any other: the first Yagobi purple
  var TONE = { ucl: ['#0b0a5e', '#1a1fb0', '#59d3ff', '#fff'], uel: ['#121113', '#2b1a0f', '#ff6a00', '#fff', '#ffb27a'], ecl: ['#0b1410', '#135c25', '#1edc3c', '#fff'], epl: ['#37003c', '#5a1163', '#00ff85', '#fff'], fa: ['#c8102e', '#8f0a20', '#fff', '#fff', '#fff'],
    lc: ['#006b3b', '#00864a', '#fff', '#fff', '#c9f2dd'], shield: ['#b30d18', '#8d0811', '#f3d27a', '#fff'], liga: ['#d9302b', '#1b1b1f', '#fff', '#fff', '#fff'], bund: ['#c3010b', '#1a1a1c', '#fff', '#fff', '#ffd6d8'], seri: ['#06103f', '#1540a8', '#5fe0ff', '#fff'],
    cdr: ['#c90029', '#1a1033', '#ff8a9f', '#fff', '#fff'], sce: ['#171233', '#3a2352', '#ff4a14', '#fff', '#ffc64a'], cit: ['#fbfbf8', '#007a3b', '#ce2b37', '#14235c', '#14235c', '#fff'], sci: ['#0a2fd0', '#061a7d', '#19b5ff', '#fff', '#b8d4ff'], dfb: ['#141414', '#5a430c', '#ffce00', '#fff'], dsc: ['#23262b', '#3a3f47', '#ffce00', '#fff'], '': ['#26103c', '#5b1f78', '#ff7fa6', '#fff', '#ffb3cb'] };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function plate(o) {
    var T = TONE[o.comp] || TONE[''], a = Date.now() - (o.at || 0), im = function (s) { return s ? '<img src="' + esc(s) + '" alt="" onerror="this.remove()">' : ''; }, dg = String(o.h).length + String(o.a).length - 2, own = o.kind === 'goal';
    return '<div class="fc-m sys ' + (own ? 'goal' : 'conc') + ' cc-pl' + (a < 1500 ? ' go' : '') + (own ? '' : ' conc') + '" style="--t:' + -Math.min(a, 9999) + 'ms;--p0:' + T[0] + ';--p1:' + T[1] + ';--p2:' + T[2] + ';--p3:' + T[3] + (T[4] ? ';--p4:' + T[4] : '') + (T[5] ? ';--p5:' + T[5] : '') + ';--sw:' + ((own ? 137 : 126) + dg * 14) + 'px"><div class="cc-pi"><b>' + (own ? 'GOAL'.split('').map(function (c, i) { return '<i style="--i:' + i + '">' + c + '</i>'; }).join('') : '실점')
      + '</b><span class="fc-t"><b>' + esc(o.who) + '</b><small>' + esc(o.min) + "'" + (o.ast ? ' 도움 ' + esc(o.ast) : '') + '</small></span><em>' + im(o.hl) + '<u' + (o.roll === 'h' ? ' class="r"' : '') + '>' + o.h + '</u><s></s><u' + (o.roll === 'a' ? ' class="r"' : '') + '>' + o.a + '</u>' + im(o.al) + '</em></div></div>';
  }
  Y.chatCast = { head: head, color: color, goal: goal, plate: plate, TONE: TONE };
})();
