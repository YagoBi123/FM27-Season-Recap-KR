/* fm-skin-v1 (jacob 12-08 15:12 KST picked "FM 느낌으로 바꾸기"): the shared palette follows FM27 own in-match pop-up: dark purple #16121f, light edge #5a556a, purple accent #c77dff (was navy + yellow). */
/* 🪟 ov-uni-v1 (야고비 6; jacob 12-06 "셋다 통일"): the shared look of the windows over FM (chat, 비서 caption, 중계 노트) and their one
   "FM 위 창 진하기". Loaded only in those windows (never in the main window), so 야고비's startup does not grow. */
(function () {
  'use strict';
  var Y = window.YG = window.YG || {}, sent = '', at = 0;
  try { if (!document.getElementById('ovuni-css')) { var st = document.createElement('style'); st.id = 'ovuni-css'; st.textContent = "/* ov-uni-v1 (jacob 12-06 \"셋다 통일시키자\"): fan chat, 비서 caption (A/C/line/📌) and 선수 노트 share one panel look — navy #16121f, line #5a556a, yellow #c77dff. Bought skins keep their own look. Solid colours only (the caption window is colour-keyed); see-through comes from the one window 진하기 setting. */\nhtml.overlay.ovuni:not(.capwin):not(.notewin), html.overlay.ovuni:not(.capwin):not(.notewin) body { background: var(--uin8, #16121f) !important; }\nhtml.overlay.ovuni:not(.capwin):not(.notewin) #ovRoot:not(.cap) { background: var(--uin8, #16121f) !important; box-shadow: inset 0 0 0 1px var(--uin18, #5a556a); }\nhtml.overlay.ovuni:not(.capwin):not(.notewin) #ovRoot:not(.cap):before { background: var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.pop #ovStrip { background: var(--uin8, #16121f) !important; }\nhtml.overlay.ovuni .ovf-pin:not(.skn) { background: var(--uin10, #211b2e) !important; border-color: var(--uin18, #5a556a) !important; border-left-color: var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni .ovf-pin:not(.skn) .co-av { box-shadow: 0 0 0 2px var(--uin10, #211b2e), 0 0 0 3.5px var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni .ovf-pin:not(.skn) :is(.op-h,.op-h em){color:#dec4ff!important}\nhtml.overlay.ovuni .ovf-pin:not(.skn) p { color: var(--uin38, #e8ecf4) !important; }\nhtml.overlay.ovuni .ovf-pin:not(.skn) p .con { color: var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-a:not(.skn) p { background: var(--uin8, #16121f) !important; color: var(--uin38, #e8ecf4) !important; border-color: var(--uin18, #5a556a) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-a:not(.skn) p .con { color: var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-a:not(.skn) .cap-nm b, html.overlay.ovuni #ovRoot.cap.st-a:not(.skn) .cap-nm i { background: var(--uic10_14_2, #c77dff) !important; color: var(--uic10_4_0, #1a0b2e) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-a:not(.skn) .cap-ph .co-av { box-shadow: 0 0 0 4px var(--uin8, #16121f), 0 0 0 6px var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-a:not(.skn).idle p { color: var(--uin33, #b9c4da) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-c:not(.skn) .cap-row { background: var(--uin8, #16121f) !important; border: 2px solid var(--uin18, #5a556a) !important; border-left: 4px solid var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-c:not(.skn) p { background: var(--uin8, #16121f) !important; color: var(--uin38, #e8ecf4) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-c:not(.skn) p .con { color: var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-c:not(.skn) .cap-ph .co-av { box-shadow: 0 0 0 4px var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-c:not(.skn) .cap-nm i { background: var(--uic10_14_2, #c77dff) !important; color: var(--uic10_4_0, #1a0b2e) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-line:not(.skn) .cap-row { background: var(--uin8, #16121f) !important; border-color: var(--uin18, #5a556a) !important; border-left-color: var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-line:not(.skn) .cap-ph .co-av { box-shadow: 0 0 0 2px var(--uin8, #16121f), 0 0 0 4px var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-line:not(.skn) .cap-nm b { background: var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-line:not(.skn) p { color: var(--uin38, #e8ecf4) !important; }\nhtml.overlay.ovuni #ovRoot.cap.st-line:not(.skn) p .con { color: var(--uic10_14_2, #c77dff) !important; }\nhtml.overlay.ovuni #ovRoot.cap:not(.skn) p.cap-o { background: var(--uin10, #211b2e) !important; border-color: var(--uin10, #211b2e) !important; color: var(--uin33, #b9c4da) !important; }\n.cappv.uni.st-a:not(.skn) p, .cappv.uni.st-c:not(.skn) p { background: var(--uin8, #16121f) !important; color: var(--uin38, #e8ecf4) !important; border-color: var(--uin18, #5a556a) !important; }\n"; document.head.appendChild(st); } } catch (e) { }
  // Broadcast window only. CSS nesting keeps each rule inside the existing shell.
  if (document.documentElement.classList.contains("overlay") && !document.getElementById("yg-fan-paper")) {
    var sheet = document.createElement("style"); sheet.id = "yg-fan-paper"; sheet.textContent = `
/* The chat stays up all match, so its ground is dark in every look; the look of the 'other' slot colours the head strip, names and buttons.
   Do not change an independently worn frame, compact chat or the user's opacity. */
body:not([data-ys-other]) #ovFan,body[data-ys-other="muk"] #ovFan{--yf-paper:#101218;--yf-ink:#f4f6f9;--yf-hot:#ff6fa3;--yf-alt:#ffc84a;--yf-cell:#1e212b;--yf-line:#3b3f4d;--yf-band:linear-gradient(100deg,#6a1fa8,#76235f);--yf-title:#ffffff;--yf-radius:8px;}
body[data-ys-other="najeon"] #ovFan{--yf-paper:#1b0e0d;--yf-ink:#f8efdc;--yf-hot:#8fe8d4;--yf-alt:#e9cf8c;--yf-cell:#2f1a16;--yf-line:#8a6a38;--yf-band:linear-gradient(100deg,#0a2420,#0f302b);--yf-title:#f8efdc;--yf-radius:4px;}
body[data-ys-other="isle"] #ovFan{--yf-paper:#101218;--yf-ink:#f4f6f9;--yf-hot:#5fe6f5;--yf-alt:#ff9cc4;--yf-cell:#1e212b;--yf-line:#3b3f4d;--yf-band:linear-gradient(100deg,#05e3ff,#5aa0ff 60%,#9872ed);--yf-title:#37003c;--yf-radius:8px;}
body[data-ys-other="nova"] #ovFan{--yf-paper:#101218;--yf-ink:#f4f6f9;--yf-hot:#7ff0ff;--yf-alt:#ffd9f2;--yf-cell:#1e212b;--yf-line:#3b3f4d;--yf-band:linear-gradient(95deg,#0a17b0,#1326e6);--yf-title:#ffffff;--yf-radius:0px;}
body[data-ys-other="roar"] #ovFan{--yf-paper:#101218;--yf-ink:#f4f6f9;--yf-hot:#ff8a3c;--yf-alt:#ffd0a0;--yf-cell:#1e212b;--yf-line:#3b3f4d;--yf-band:#0b0b0b;--yf-title:#ffffff;--yf-radius:0px;}
body[data-ys-other="road"] #ovFan{--yf-paper:#101218;--yf-ink:#f4f6f9;--yf-hot:#2bea5e;--yf-alt:#c8ff9a;--yf-cell:#1e212b;--yf-line:#3b3f4d;--yf-band:#0c1a15;--yf-title:#ffffff;--yf-radius:8px;}
body[data-ys-other="facup"] #ovFan{--yf-paper:#101218;--yf-ink:#f4f6f9;--yf-hot:#ff8c9b;--yf-alt:#9cc3f5;--yf-cell:#1e212b;--yf-line:#3b3f4d;--yf-band:#c8102e;--yf-title:#ffffff;--yf-radius:0px;}
body[data-ys-other="lcup"] #ovFan{--yf-paper:#101218;--yf-ink:#f4f6f9;--yf-hot:#4fdc8f;--yf-alt:#a9bcff;--yf-cell:#1e212b;--yf-line:#3b3f4d;--yf-band:#0b4a35;--yf-title:#ffffff;--yf-radius:0px;}
body[data-ys-other="shield"] #ovFan{--yf-paper:#101218;--yf-ink:#f4f6f9;--yf-hot:#f3d27a;--yf-alt:#ffb3b8;--yf-cell:#1e212b;--yf-line:#3b3f4d;--yf-band:#7a0a12;--yf-title:#ffffff;--yf-radius:0px;}
body[data-ys-other="liga"] #ovFan{--yf-paper:#101218;--yf-ink:#f4f6f9;--yf-hot:#ff8078;--yf-alt:#8fb4ff;--yf-cell:#1e212b;--yf-line:#3b3f4d;--yf-band:#0b0a1a;--yf-title:#ffffff;--yf-radius:0px;}
body[data-ys-other="copa"] #ovFan{--yf-paper:#101218;--yf-ink:#f4f6f9;--yf-hot:#ff8a9c;--yf-alt:#e6c06a;--yf-cell:#1e212b;--yf-line:#3b3f4d;--yf-band:#17163d;--yf-title:#ffffff;--yf-radius:0px;}
body[data-ys-other="sce"] #ovFan{--yf-paper:#101218;--yf-ink:#f4f6f9;--yf-hot:#ffb347;--yf-alt:#ff976d;--yf-cell:#1e212b;--yf-line:#3b3f4d;--yf-band:#3d1f61;--yf-title:#ffffff;--yf-radius:0px;}
body[data-ys-other="seri"] #ovFan{--yf-paper:#101218;--yf-ink:#f4f6f9;--yf-hot:#8db4ff;--yf-alt:#5fd79c;--yf-cell:#1e212b;--yf-line:#3b3f4d;--yf-band:#1747c8;--yf-title:#ffffff;--yf-radius:0px;}
body[data-ys-other="coppa"] #ovFan{--yf-paper:#101218;--yf-ink:#f4f6f9;--yf-hot:#5fd79c;--yf-alt:#ff9a9f;--yf-cell:#1e212b;--yf-line:#3b3f4d;--yf-band:#0f2247;--yf-title:#ffffff;--yf-radius:0px;}
body[data-ys-other="sci"] #ovFan{--yf-paper:#101218;--yf-ink:#f4f6f9;--yf-hot:#54dcff;--yf-alt:#dcc38a;--yf-cell:#1e212b;--yf-line:#3b3f4d;--yf-band:#071a78;--yf-title:#ffffff;--yf-radius:0px;}
body[data-ys-other="bund"] #ovFan{--yf-paper:#101218;--yf-ink:#f4f6f9;--yf-hot:#ff8589;--yf-alt:#9cc3ee;--yf-cell:#1e212b;--yf-line:#3b3f4d;--yf-band:#2b2c2e;--yf-title:#ffffff;--yf-radius:0px;}
body[data-ys-other="pokal"] #ovFan{--yf-paper:#101218;--yf-ink:#f4f6f9;--yf-hot:#d9b56a;--yf-alt:#b6f0dc;--yf-cell:#1e212b;--yf-line:#3b3f4d;--yf-band:#012023;--yf-title:#ffffff;--yf-radius:0px;}
body[data-ys-other="dsc"] #ovFan{--yf-paper:#101218;--yf-ink:#f4f6f9;--yf-hot:#ffce00;--yf-alt:#ffffff;--yf-cell:#1e212b;--yf-line:#3b3f4d;--yf-band:#25282e;--yf-title:#ffffff;--yf-radius:0px;}
html.overlay:not(.ovl-c) body:is(:not([data-ys-other],[class*="ysk-ovset-"],.ysw-ovset),[data-ys-other="muk"],[data-ys-other="najeon"],[data-ys-other="isle"],[data-ys-other="nova"],[data-ys-other="roar"],[data-ys-other="road"],[data-ys-other="facup"],[data-ys-other="lcup"],[data-ys-other="shield"],[data-ys-other="liga"],[data-ys-other="copa"],[data-ys-other="sce"],[data-ys-other="seri"],[data-ys-other="coppa"],[data-ys-other="sci"],[data-ys-other="bund"],[data-ys-other="pokal"],[data-ys-other="dsc"]) #ovRoot #ovFan {
  & > .ov-fan:is(.ygcast,.ovf-chip):not(.ygcf-skin,.ov-fan-sample) {
    color:var(--yf-ink)!important;background:var(--yf-paper)!important;
    border:1px solid var(--yf-line)!important;border-radius:var(--yf-radius)!important;
    box-shadow:0 3px 10px #0003!important;font-variant-numeric:tabular-nums;
    padding:8px 12px!important;text-shadow:none!important;
    &::before {display:none!important}
    &.ovf-chip {font-size:14px!important;border-left:4px solid var(--yf-hot)!important;line-height:1.45}
    & > .ovf-h {
      color:var(--yf-title)!important;background:var(--yf-band)!important;
      border-radius:0!important;margin:-8px -12px 8px!important;padding:6px 12px!important;gap:8px!important;
      box-shadow:none!important;line-height:1.3;font-size:14px!important;
    }
    & > .ovf-h :is(.cc-live,span:not([class]),em,.ovf-grip,.co-tools>*,.ovf-ttl) {
      color:var(--yf-title)!important;opacity:1!important;text-shadow:none!important;font-weight:700;
    }
    & > .ovf-h .ovf-grip {background:transparent!important}
    body[data-ys-other=najeon] & > .ovf-h {padding-inline:20px!important}
    body[data-ys-other=najeon] & .ovf-say {padding-inline:6px;padding-bottom:5px}
    & > .ovf-h .cc-live {background:none!important;padding:0!important;letter-spacing:.04em;font-size:14px!important}
    & > .ovf-h .cc-live:before {display:block;background:currentColor;box-shadow:none}
    & > .ovf-h .cc-mt i {background:color-mix(in srgb,var(--yf-title) 35%,transparent)}
    & > .ovf-h .cc-mt i:first-child, & > .ovf-h .cc-mt:is(.l2,.l3,.l4,.l5) i:nth-child(2),
    & > .ovf-h .cc-mt:is(.l3,.l4,.l5) i:nth-child(3), & > .ovf-h .cc-mt:is(.l4,.l5) i:nth-child(4), & > .ovf-h .cc-mt.l5 i:nth-child(5) {background:var(--yf-title)}
    & > .ovf-h .cc-rx u {border:0;background:#10122655}
    & .ovf-rl > .fc-m:not(.sys,.don,.dq,.dqb,.subm,.fc-pkr) {
      color:var(--yf-ink)!important;line-height:1.5!important;padding:2px 0;margin:0;text-shadow:none!important;
      & > .fc-t {color:var(--yf-ink)!important;text-shadow:none!important}
      & > .fc-n {color:var(--yf-hot)!important;font-size:max(.85em,13px)!important;opacity:1!important;font-weight:700!important;text-shadow:none!important;margin-right:8px}
      & > :is(.fc-mo,.fc-tier,.fc-bd,.cc-bd) {background:var(--yf-cell)!important;color:var(--yf-ink)!important;font-size:12px!important;opacity:1!important;border:0!important}
      &[data-yg-side=them] {background:var(--yf-cell)!important;box-shadow:inset 3px 0 var(--yf-alt);padding-left:8px}
      &[data-yg-side=them] > .fc-n {color:var(--yf-alt)!important}
    }
    & .fc-m.sys:not(.cc-pl,.cc-g,.fc-pkt,.fc-pkr) {
      color:var(--yf-ink)!important;background:var(--yf-cell)!important;border-color:var(--yf-line)!important;
      & :is(.fc-t,.fc-t b,.cc-mh,.cc-mh small,.cc-sl b,.cc-mr b,small) {color:var(--yf-ink)!important;font-size:max(12px,.94em)!important;text-shadow:none!important;opacity:1}
    }
    & .ovf-rl > .fc-m:is(.dq,.don,.dqb,.subm) {
      background:var(--yf-cell)!important;color:var(--yf-ink)!important;border:0!important;
      border-radius:var(--yf-radius)!important;box-shadow:inset 3px 0 var(--yf-hot)!important;
      padding:5px 8px!important;line-height:1.45!important;
      & :is(.fc-n,.fc-t,.fc-da,.fc-da small,.fc-dk,.fc-dh em,.dq-rg) {background:none!important;color:var(--yf-ink)!important;opacity:1!important;font-size:max(.9em,12px)!important;text-shadow:none!important}
      & :is(.fc-tg,.fc-dc) {background:var(--yf-paper)!important;color:var(--yf-hot)!important;border:1px solid var(--yf-line)!important;font-size:12px!important;padding:1px 5px}
      & .fc-dc {margin-left:6px;letter-spacing:0}
    }
    & .cc-pl.cc-base {--p0:var(--yf-cell);--p1:var(--yf-hot);--p2:var(--yf-hot);--p3:var(--yf-ink);--p4:var(--yf-ink);--p5:var(--yf-paper);border-radius:var(--yf-radius)!important}
    & .cc-pl .cc-pi>span :is(b,small) {white-space:normal;overflow-wrap:anywhere;line-height:1.04}
    & .cc-pl .cc-pi>span {gap:2px}
    & .cc-pl .cc-pi>span b {font-size:clamp(12px,99cqi / var(--n),15.5px)}
    & .cc-pl .cc-pi>span small {font-size:clamp(12px,99cqi / var(--m),13px)}
    & .cc-pl .cc-pi>em, & .fc-tksum {font-family:Arial,"Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums}
    & .fc-tick {
      border:0!important;background:none!important;margin:0 0 6px;padding:0;gap:8px;align-items:center;
      & .fc-tks {padding:0;gap:6px;mask:none!important;-webkit-mask:none!important;overflow-x:hidden}
      & .fc-tks button.fc-tk {
        flex:0 0 auto;display:grid;grid-template-columns:20px minmax(0,1fr);grid-template-rows:auto auto;
        align-content:center;gap:0 6px!important;line-height:1.24;justify-items:start;position:relative;
        padding:4px 8px;min-width:0!important;max-width:calc(50% - 3px)!important;
        background:var(--yf-cell)!important;border:1px solid var(--yf-line)!important;
        border-radius:var(--yf-radius)!important;color:var(--yf-hot)!important;box-shadow:none!important;
        font-weight:800;font-size:14px!important;
        &.sub {color:var(--yf-alt)!important}
        &.wait {border-style:dashed!important}
        & > i {grid-column:1;grid-row:1/3;width:20px;height:20px;background:var(--yf-hot)!important;color:var(--yf-paper)!important;font-size:13px}
        &.sub > i {background:var(--yf-alt)!important}
        & > span {grid-column:2;max-width:100%;font-size:12px!important;color:var(--yf-ink)!important;font-weight:600;white-space:normal;overflow-wrap:anywhere;text-overflow:clip}
        & > .fc-tkh {position:absolute;right:5px;bottom:4px;color:var(--yf-hot)!important}
      }
      & .fc-tksum {flex:none;text-align:right;color:var(--yf-hot)!important;font-size:14px!important;font-weight:800;padding:0 2px}
    }
    & .fc-tkopen {border:1px solid var(--yf-line);background:var(--yf-cell);color:var(--yf-ink);font-size:13px}
    & .fc-tkopen :is(b,small,span) {color:var(--yf-hot)!important;font-size:13px}
    & .ovf-al>.fc-al {
      color:var(--yf-ink)!important;background:var(--yf-cell)!important;box-shadow:inset 3px 0 var(--yf-hot)!important;
      border:0!important;border-radius:var(--yf-radius)!important;max-height:none!important;gap:8px!important;
      padding:7px 12px!important;line-height:1.4!important;text-shadow:none!important;transform:none;
      &>div {flex:1;gap:8px;min-width:0;white-space:normal!important}
      & :is(b,em) {min-width:0;line-height:1.35!important;color:var(--yf-ink)!important;font-size:14px!important;text-shadow:none!important;font-weight:700!important}
      & b {overflow-wrap:anywhere;white-space:normal!important}
      & em {margin-left:auto;text-align:right;white-space:nowrap;flex:none;color:var(--yf-hot)!important;font-style:normal}
      & > .fc-tg {font-size:12px!important;font-weight:800;background:var(--yf-hot)!important;color:var(--yf-paper)!important;border-radius:var(--yf-radius)!important;padding:2px 6px}
    }
    & .ovf-say {padding:8px 0 0;gap:5px;border-color:var(--yf-line);background:none}
    & .ovf-say button {border-radius:var(--yf-radius);background:var(--yf-cell);border-color:var(--yf-line);color:var(--yf-ink);font-size:13px;font-weight:700}
    & .ovf-say button:is(.pr,.done,.hit) {background:var(--yf-hot);color:var(--yf-paper);border-color:var(--yf-hot)}
    & .ovf-say button:not(.ic) {flex-shrink:1}
    & .ovf-say button.pr::before, & .ovf-say button.pr::after {display:none}
    & .ovf-say.cd button, & .ovf-say button.no {opacity:1;border-style:dashed;background:var(--yf-cell);color:var(--yf-ink)}
    @container ygc (max-width:380px) {
      & .fc-tick .fc-tks button.fc-tk {grid-template-columns:minmax(0,1fr);justify-items:center;font-size:12px!important;padding:4px 5px;gap:2px!important}
      & .fc-tick .fc-tks button.fc-tk > i {position:absolute;top:4px;left:4px;width:15px;height:15px;font-size:12px}
      & .fc-tick .fc-tks button.fc-tk > span {grid-column:1;padding-left:17px}
      & .fc-tick .fc-tksum {font-size:12px!important}
      & .ovf-say button {padding:0 4px;font-size:12px}
      & .ovf-say button.ic {flex-basis:28px}
    }
    /* The WebView fit on a 1080p screen is normally .8. 15 CSS px = 12 real px. */
    @media (resolution < 1dppx) {
      &.ovf-chip, & .ovf-h :is(.cc-live,.ovf-grip,em,span,small,u),
      & .ovf-list .ovf-rows .ovf-rl .fc-m :is(.fc-n,.fc-bd,.fc-mo,.fc-tier,.cc-bd,.fc-dc,.fc-tg),
      & .ovf-rl .fc-m:is(.dq,.don,.dqb,.subm,.sys:not(.cc-pl)) .fc-t,
      & .cc-pl .cc-pi>span :is(b,small), & .fc-tick .fc-tks button.fc-tk,
      & .fc-tick .fc-tks button.fc-tk :is(i,span), & .fc-tick .fc-tksum,
      & .ovf-al>.fc-al :is(.fc-tg,b,em), & .ovf-say button {font-size:15px!important}
      & .ovf-say button {padding-inline:4px}
      & .ovf-h {gap:5px!important}
      & .ovf-h .cc-rx u {padding:0}
      & .fc-tick .fc-tks button.fc-tk {white-space:normal;overflow-wrap:anywhere}
    }
    @media (prefers-reduced-motion:no-preference) {
      html:not(.ov-rest):not(.yl-lite) & {animation:yfOn .42s cubic-bezier(.2,.75,.2,1) backwards!important}
      html:not(.ov-rest):not(.yl-lite) & .ovf-al>.fc-al {animation:yfOn .42s cubic-bezier(.2,.75,.2,1) var(--yf-age,0s) backwards,yfOff .27s ease-in calc(var(--ald,7s) + var(--yf-age,0s) - .27s) forwards!important}
    }
  }
}
@keyframes yfOn {from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@keyframes yfOff {from{opacity:1}to{opacity:0}}
`;
    document.head.appendChild(sheet);
  }
  // every non-goal window's alpha (Yagobi.exe ov:op); the note's own fade-out sets window.__pnFade while it steps the alpha down
  function sync(host, op) { if (window.__pnFade) return; var now = Date.now(), msg = 'ov:op:' + op; if (sent !== msg || now - at > 15000) { sent = msg; at = now; host(msg); } }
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
