/* cap-look-v1 · caption renderer only. Loaded on the first caption or settings preview. */
(function () {
  'use strict';
  window.YG.mods.caplook = function (api) {
    const { esc, coNums, coToneOf, coCatLbl, coNxHtml, capShort, coachName, coachAv, capActsHtml,
      capMinute, capSkin, ovCfg, state, hostMessage, sendCaption, bsvOn } = api;
    // A worn shop set or caption part always takes precedence over the web set.
    // cap-own-v1 (jacob 12-17 17:25 KST '채팅은 원래버전 유지' + '비서는 새로운게 더 좋아'): the 비서 follows the style on its own; the chat switch is chat only.
    const setScope = k => 'html[data-yg-set' + (k ? '="' + k + '"' : '') +
      '] body:not(.ysw-ovset):not([class*="ysk-ovset-"]):not([class*="ysk-cap-"]):not([data-ys-cap]) ';
    const setFor = k => setScope(k) + ':is(#ovRoot,#ovFan,.co-cappv):not(.skn) .cl-card';
    const legacy = setScope() + '#ovRoot.cap:not(.bsv):not(.skn)';
    const setCard = setFor();
    const style = document.createElement('style');
    style.id = 'capLookCss';
    style.textContent = `
/* Isolated from the old .cap-row, .cap-bd, p and coin-shop selectors. */
html.overlay:not(.ov-bw) #ovRoot.cap.cl-active:not(.skn), .co-cappv .cappv.cl-preview {
  display:block!important; width:580px!important; max-width:580px!important; min-width:0!important;
  padding:0!important; border:0!important; background:transparent!important; box-shadow:none!important
}
html.overlay.ov-bw #ovRoot.cap.cl-active {display:block!important; width:var(--ovbw)!important; max-width:none!important; padding:0!important; min-width:0!important; background:transparent!important; border:0!important}
.co-cappv .cappv.cl-preview {max-width:100%!important}
.co-cappv .cappv.cl-preview.st-pin {width:440px!important; padding:8px!important; background:#141e30!important; color:#d9e2f0}
.co-cappv .cl-card .cap-acts {pointer-events:none}
.co-cappv .cl-card .cap-acts button {pointer-events:none!important}
html.overlay #ovRoot.cap:is(.skn,.st-a,.st-c,.st-line) .cap-bd>p, .ovf-pin.skn p,
.co-cappv .cappv.cap.skn .cap-bd>p {display:block!important; -webkit-line-clamp:unset!important; overflow:visible!important; max-height:none!important; white-space:normal!important; word-break:keep-all; overflow-wrap:anywhere}
html.overlay #ovRoot.cap.empty:not(.cl-active) .cap-row {visibility:hidden}
html.overlay #ovRoot.cap .cap-nm, .ovf-pin.skn .op-h {flex-wrap:wrap; white-space:normal; overflow-wrap:anywhere}
html.overlay #ovRoot.cap .cap-acts .cap-qbtn {min-width:21px!important; padding:1px 4px!important}
html #ovFan>.ov-fan:not(.ovf-chip)>.ovf-pin.cl-slot:not(.skn), .cl-slot:not(.skn).ovf-pin, .ovf-capln.cl-slot {
  display:block!important; background:none!important; border:0!important; padding:0!important; box-shadow:none!important;
  flex:none; margin:4px 0 6px; width:100%; min-width:0; white-space:normal; overflow:visible; opacity:1
}
/* Give a 3-row chat room for the caption before trimming the scrolling list. */
#ovFan>.ov-fan:not(.ovf-chip):has(.cl-slot,.ovf-pin.skn) {min-height:min-content}
#ovFan>.ov-fan:not(.ovf-chip)>.ovf-row:has(.ovf-capln:is(.cl-slot,.skn)),
#ovFan>.ov-fan:not(.ovf-chip) .ovf-list:has(.ovf-capln:is(.cl-slot,.skn)) {min-height:min-content!important}
#ovFan>.ov-fan:not(.ovf-chip):has(.cl-slot,.ovf-pin.skn) .ovf-rows {contain:size; contain-intrinsic-height:25px}
html.co-sz-s .cl-card {--cl-av:.82}
html.co-sz-l .cl-card {--cl-av:1.12}
html.co-sz-xl .cl-card {--cl-av:1.24}
html.co-sz-xxl .cl-card {--cl-av:1.35}
html.co-sz-max .cl-card {--cl-av:1.45}
.cl-card {
  --cl-gold:#ffc154; --cl-tone:var(--cl-gold); --cl-bg:#0d1728; --cl-ink:#f1f5fb;
  --cl-z:calc(var(--cl-p) * var(--cl-av,1)); --cl-size:calc(var(--cl-base) * var(--cl-z));
  --cl-type:17.5px; --cl-base:74px; --cl-rail:5px;
  display:flex; align-items:flex-start; position:relative; width:100%; min-width:0; margin:0;
  color:var(--cl-ink); font-size:13px; line-height:1.35; font-weight:650; text-align:left;
  font-variant-numeric:tabular-nums; word-break:keep-all; white-space:normal; overflow-wrap:anywhere;
  letter-spacing:-.01em; text-shadow:none; -webkit-font-smoothing:antialiased
}
.cl-card, .cl-card * {box-sizing:border-box}
.cl-card.cl-t-g {--cl-tone:#54dc99}
.cl-card.cl-t-o {--cl-tone:#69bdff}
.cl-card.cl-t-r {--cl-tone:#ff7b6b}
.cl-card.cl-t-y {--cl-tone:#ff9c58}
.cl-card .cl-main {flex:1; min-width:0}
.cl-card .cl-top {display:flex; align-items:center; gap:4px 8px; flex-wrap:wrap; min-width:0; margin:0 0 5px}
.cl-card .cl-name {font-size:13px; font-weight:850; color:#fff}
.cl-card .cl-tag {color:var(--cl-tone); font-weight:800; font-size:13px}
.cl-card .cl-minute {font-size:13px; font-weight:700; color:#afbed1}
:is(.cl-card,.ovf-pin.skn) .cap-acts {display:inline-flex!important; flex:none; gap:3px; margin:0 0 0 auto; position:static!important; opacity:1!important}
:is(#ovRoot,.co-cappv) :is(.cl-card,.ovf-pin.skn) .cap-acts :is(.cap-qbtn,.cap-gear) {
  display:inline-grid!important; place-items:center; pointer-events:auto; cursor:pointer;
  position:static!important; margin:0!important; border:0!important; border-radius:5px!important;
  background:#223047!important; color:#d4dfed!important; width:22px!important; min-width:22px!important;
  height:22px!important; min-height:22px!important; padding:0!important; font:600 13px/1 "Segoe UI Symbol",sans-serif!important;
  box-shadow:none!important; opacity:1!important
}
:is(#ovRoot,.co-cappv) :is(.cl-card,.ovf-pin.skn) .cap-acts button:is(:hover,:focus-visible,.on) {outline:1px solid var(--cl-gold); background:#654619!important; color:white!important}
.cl-card .cl-body {min-width:0; position:relative}
.cl-card .cl-text {font-size:max(13px,calc(var(--cl-type) * var(--cl-f))); line-height:1.37; font-weight:650; color:var(--cl-ink); word-break:keep-all; text-wrap:pretty; overflow-wrap:anywhere}
.cl-card .cl-text .con {color:var(--cl-gold); font-weight:850; font-style:normal}
.cl-card .cl-follow {color:var(--cl-ink); margin-top:5px; font-size:max(13px,calc(var(--cl-type)*var(--cl-f)*.86)); line-height:1.42; font-weight:580}
.cl-card .cl-follow .con {font-style:normal; font-weight:780}
.cl-card .cl-body>.cl-reply {color:var(--cl-ink); margin:6px 0 0}
.cl-card .cl-facts {display:flex; flex-wrap:wrap; gap:4px; margin-top:6px}
:is(#ovRoot,.co-cappv) .cl-card .cl-facts>* {
  display:block!important; padding:2px 7px!important; background:#223047!important; border-radius:5px;
  color:#d5dfed!important; font-weight:700; font-family:inherit; font-size:13px!important; line-height:1.35;
  max-width:100%!important; margin:0!important; border:0!important; white-space:normal!important; overflow-wrap:anywhere
}
.cl-card .cl-facts .con {color:#fff; font-weight:850; font-style:normal}
.cl-card .cl-photo {position:relative; flex:none; width:var(--cl-size); height:var(--cl-size); border-radius:50%; background:var(--cl-tone)}
:is(#ovRoot.cap,#ovFan,.co-cappv) .cl-card .cl-photo .co-av {
  position:absolute!important; margin:0!important; inset:var(--cl-rail); width:auto!important; height:auto!important;
  display:grid!important; place-items:center; border:0!important; border-radius:inherit!important; box-shadow:none!important;
  cursor:default; background-color:#304461; background-repeat:no-repeat
}
:is(#ovRoot.cap,#ovFan,.co-cappv) .cl-card .cl-photo .co-def:before {content:attr(data-i); color:white; font-size:calc(var(--cl-size)*.4); font-weight:850; line-height:1}
.cl-card.cl-sample {--cl-left:62%}

.cl-b .cl-photo {z-index:1; width:calc(var(--cl-size) + 10px); height:calc(var(--cl-size) + 10px); margin-top:6px;
  background:conic-gradient(var(--cl-tone) var(--cl-left,100%),#425067 0)}
:is(#ovRoot.cap,#ovFan,.co-cappv) .cl-b .cl-photo .co-av {box-shadow:0 0 0 3px #10192a!important}
.cl-b .cl-main {margin-left:calc(-.52 * (var(--cl-size) + 10px)); padding:10px 14px 11px calc(var(--cl-size)*.52 + 18px);
  min-height:calc(var(--cl-size) + 20px); border:1px solid #354058; border-radius:14px;
  background:linear-gradient(110deg,#18263b,var(--cl-bg) 75%); display:flex; flex-direction:column; justify-content:center}
.cl-b .cl-tag {padding:2px 9px; border-radius:13px; background:color-mix(in srgb,var(--cl-tone) 15%,transparent)}
.cl-a {--cl-base:84px; --cl-type:19px; --cl-rail:0px; align-items:center; background:linear-gradient(90deg,#101b2e,#0b1422); border-radius:4px}
.cl-a .cl-photo {border-radius:4px 0 0 4px}
.cl-a .cl-photo:after {content:""; position:absolute; inset:0; background:linear-gradient(90deg,transparent 55%,#101b2e)}
.cl-a .cl-main {align-self:stretch; position:relative; padding:8px 14px 11px 12px; border-left:4px solid #f2b134; display:flex; flex-direction:column; justify-content:center}
.cl-a .cl-name {font-size:13px; color:#ffc154; border-right:1px solid #475569; padding-right:9px}
.cl-a .cl-tag:before {content:""; display:inline-block; width:7px; height:7px; background:var(--cl-tone); margin-right:6px; border-radius:1px}
.cl-a .cl-main:after, .cl-d .cl-body:after {content:""; position:absolute; height:2px; left:0; right:0; bottom:0;
  background:linear-gradient(90deg,var(--cl-tone) var(--cl-left,100%),transparent 0)}
.cl-c {--cl-base:40px; --cl-type:15.5px; --cl-rail:2px; gap:9px; align-items:center; border:1px solid #324159;
  border-radius:23px; background:#0b1321; padding:4px 10px 4px 5px}
.cl-c .cl-tag {color:#0b1321; background:var(--cl-tone); padding:3px 8px; border-radius:12px; max-width:30%; flex:none}
.cl-c .cl-body {flex:1; padding:5px 0}
.cl-c .cl-minute {max-width:20%}
.cl-c .cl-facts {margin-top:3px}
.cl-d {--cl-base:70px; --cl-type:16.5px; gap:12px}
:is(#ovRoot.cap,#ovFan,.co-cappv) .cl-d .cl-photo .co-av {box-shadow:0 0 0 3px var(--cl-bg)!important}
.cl-d .cl-top {background:#101a2c; border-radius:7px; padding:2px 5px 2px 10px}
.cl-d .cl-body {--cl-ink:#141b27; --cl-gold:#995100; padding:9px 14px 12px; background:#f4f6fa; border-radius:14px 14px 14px 5px}
.cl-d .cl-body:before {content:""; position:absolute; left:-8px; top:11px; border:8px solid transparent; border-right-color:#f4f6fa; border-left:0}
.cl-d .cl-body:after {left:14px; right:14px; bottom:3px; border-radius:1px}
:is(#ovRoot,.co-cappv) .cl-d .cl-facts>* {background:#e2e8f1!important; color:#374358!important}
.cl-d .cl-facts .con {color:#111d2d}
.cl-card.cl-small {--cl-base:48px; --cl-type:14px}
.cl-small .cl-top {gap:3px 5px; margin-bottom:3px}
.cl-small .cl-facts {margin-top:4px}
.cl-small.cl-a {--cl-base:56px; --cl-type:15px}
.cl-small.cl-a .cl-main {padding:5px 8px 8px; border-left-width:3px}
.cl-small.cl-b .cl-main {padding:6px 9px 8px calc(var(--cl-size)*.52 + 13px)}
.cl-small.cl-d {gap:10px; --cl-base:52px}
.cl-small.cl-d .cl-body {padding:6px 9px 9px}
.cl-small.cl-c {--cl-base:32px; --cl-type:13.5px; gap:6px; padding:4px 8px 4px 4px}
.cl-small.cl-c .cl-tag {padding:2px 6px; font-size:13px}
.cl-small.cl-c .cl-facts {gap:3px}
.cl-small.cl-c .cl-minute {font-size:13px}

/* For longer ticker lines keep the badge near the photo and give the copy the full remaining width. */
.cl-c.cl-long {display:grid; grid-template-columns:auto minmax(0,1fr) auto auto; gap:2px 8px; align-items:center}
.cl-c.cl-long .cl-photo {grid-area:1/1/3/2}
.cl-c.cl-long :is(.cl-tag,.cl-name) {grid-area:1/2; justify-self:start; max-width:none; padding:1px 8px}
.cl-c.cl-long .cl-minute {grid-area:1/3; max-width:none}
.cl-c.cl-long .cap-acts {grid-area:1/4}
.cl-c.cl-long .cl-body {grid-area:2/2/3/5; padding:0 2px 3px 0}

.cl-c.cl-small.cl-long .cl-photo {grid-area:1/1/2/2}
.cl-c.cl-small.cl-long .cl-body {grid-column-start:1; padding-inline:9px}
/* Keep the fan's question separate from the answer and both evidence chips. */
.cl-reply {
  display:flex; flex-wrap:wrap; align-items:center; gap:3px 7px; width:100%; min-width:0; margin:0 0 4px;
  font:650 13px/1.4 "Malgun Gothic",sans-serif; letter-spacing:normal; text-shadow:none
}
.cl-reply .cl-link {background:#243449; color:#ffd276; padding:1px 6px; font-weight:800; border-radius:5px; white-space:nowrap}
.cl-reply :is(.cl-nick,.cl-question), .cl-answer {max-width:100%; word-break:keep-all; white-space:normal; overflow-wrap:anywhere}
.cl-reply .cl-nick {font-weight:800}
.cl-reply .cl-question {opacity:.9}
.cl-small .cl-reply, .ovf-pin .cl-reply {font-size:13px; gap:2px 5px}
.cl-answer {display:block}
.cl-skin-facts {display:flex; gap:4px; flex-wrap:wrap; margin-top:4px}
.cl-skin-facts>span {border:1px solid currentColor; padding:1px 6px; border-radius:5px; font-size:13px}
.ovf-pin.skn.ovf-capln {flex:none}
html.overlay #ovRoot.cap.cl-active .cl-card .cap-acts button,
html.overlay #ovFan .cl-slot .cap-acts button {pointer-events:auto!important}
.cl-small.cl-c.cl-long {container-type:inline-size}
.cl-small.cl-c.cl-long .cl-text {font-size:max(13px,min(calc(var(--cl-type) * var(--cl-f)),3.85cqw))}

/* V2 keeps the same event, chips, interactive controls and user size factors. */
${setCard} {
  --cl-base:66px; --cl-rail:2px; --cl-type:18px; --cl-gold:var(--yg-key);
  --cl-tone:var(--yg-key); --cl-ink:var(--yg-ink);
  align-items:center; gap:12px; padding:12px 14px;
  background:var(--yg-paper); border:var(--yg-border) solid var(--yg-rim); border-radius:var(--yg-r);
  font-family:var(--yg-sans); color:var(--yg-ink); letter-spacing:-.02em
}
${setCard}:not(.cl-small,.cl-c) {font-size:15px}
${setCard}:not(.cl-small,.cl-c) .cl-facts>* {font-size:14px!important}
${setCard}.cl-small {--cl-base:42px; --cl-type:14px; padding:6px 8px; gap:8px}
/* Keep the ticker compact. Its long names and replies get the whole second row. */
${setCard}.cl-c {--cl-base:40px; --cl-type:15.5px; padding:5px 10px; gap:4px 8px}
${setCard}.cl-c.cl-small {--cl-base:32px; --cl-type:13.5px}
${setCard}.cl-c.cl-long .cl-photo {grid-row:1/2}
${setCard}.cl-c.cl-long .cl-body {grid-column-start:1}
${setCard} .cl-photo {width:var(--cl-size); height:var(--cl-size); margin:0; border-radius:50%; background:var(--yg-key)}
${setCard} .cl-photo .co-av {box-shadow:none!important}
${setCard} .cl-main {display:block; margin:0; min-height:0; align-self:center; border:0; padding:0; background:none}
${setCard} .cl-top {padding:0; background:none; border-radius:0}
${setCard} :is(.cl-name,.cl-tag,.cl-minute) {
  max-width:100%; padding:0; background:none; border:0; border-radius:0;
  font-size:1em; overflow-wrap:anywhere
}
${setCard} .cl-name {color:var(--yg-ink)}
${setCard} .cl-tag {color:var(--yg-key); flex:0 1 auto}
${setCard} .cl-minute {color:var(--yg-sub); font-family:var(--yg-num),var(--yg-sans)}
${setCard} .cap-acts button {background:var(--yg-inset)!important; color:var(--yg-sub)!important}
${setCard} .cap-acts button:is(.on,:hover,:focus-visible) {background:var(--yg-key)!important; color:var(--yg-inv)!important}
${setCard} .cl-body {--cl-ink:var(--yg-ink); --cl-gold:var(--yg-key); padding:0; background:none}
${setCard} .cl-text {font-weight:720}
${setCard} .cl-facts>*, ${setCard} .cl-link {
  background:var(--yg-inset)!important; color:var(--yg-ink)!important; border-radius:min(6px,var(--yg-r))
}
${setCard} .cl-link, ${setCard} .cl-facts .con {color:var(--yg-key)!important}
${setCard} :is(.cl-tag,.cl-body):before, ${setCard} :is(.cl-main,.cl-body,.cl-photo):after {content:none}
${setCard}:not(.cl-c):after {content:""; position:absolute; bottom:2px; left:14px; right:14px; height:2px;
  pointer-events:none; background:linear-gradient(90deg,var(--yg-key) var(--cl-left,100%),transparent 0)}

${setFor('a')}, ${setFor('c')} {border-top:3px solid var(--yg-key)}
${setFor('a')}, ${setFor('b')} {border-left:7px solid var(--yg-key)}
${setFor('e')} .cl-photo {border-radius:2px}
${setFor('e')} .cl-top {padding-bottom:4px; border-bottom:3px double var(--yg-ink)}
${setFor('e')} .cl-name {padding:2px 7px; background:var(--yg-hot); color:var(--yg-hotink)}
${setFor('e')} .cl-text {font-weight:800; font-family:var(--yg-serif); line-height:1.4}
${setFor('f')} {outline:1px solid #5b635d; outline-offset:-4px}
${setFor('f')}:before {content:""; position:absolute; top:3px; left:3px; right:3px; height:5px; pointer-events:none;
  background:radial-gradient(circle at 2.5px 50%,#797f73 2px,transparent 2.5px),
             radial-gradient(circle at calc(100% - 2.5px) 50%,#797f73 2px,transparent 2.5px)}
${setFor('f')} .con {font-family:var(--yg-num),monospace}
${setFor('g')} {--cl-gold:var(--yg-assist);box-shadow:inset 0 0 0 1px var(--yg-rule)}
${setFor('g')} :is(.cl-name,.cl-tag) {color:var(--yg-assist);font-weight:820}
${setFor('g')} .cl-name::before, ${setFor('g')}.cl-c .cl-tag::before {
  content:"";display:inline-block;width:22px;height:16px;margin-right:7px;vertical-align:-3px;
  background:var(--yg-assist);clip-path:polygon(0 35%,12% 35%,12% 65%,0 65%,0 35%,
    22% 35%,22% 13%,34% 13%,34% 87%,22% 87%,22% 35%,44% 35%,44% 0,56% 0,56% 100%,44% 100%,44% 35%,
    66% 35%,66% 20%,78% 20%,78% 80%,66% 80%,66% 35%,88% 35%,100% 35%,100% 65%,88% 65%,88% 35%)
}
${setFor('g')} .cl-photo {background:var(--yg-head);box-shadow:inset 0 0 0 1px var(--yg-rule)}
${setFor('g')} .cl-body {--cl-gold:var(--yg-assist)}
${setFor('g')} .cl-facts .con, ${setFor('g')} .cl-link {color:var(--yg-assist)!important}
${setFor('g')}:not(.cl-c)::after {background:linear-gradient(90deg,var(--yg-assist) var(--cl-left,100%),var(--yg-rule) 0)}
${setScope('g')} #ovRoot.cap:not(.bsv):not(.skn) .cap-nm b {background:var(--yg-assist)!important}

/* The host follows the measured card, so the container must not depend on the viewport. */
html.overlay #ovRoot.cap.cl-active, .cl-slot, .co-cappv .cappv.cl-preview {container:coach / inline-size}
html.overlay.ov-bw body #ovRoot#ovRoot.cap.cl-active {width:clamp(280px,var(--ovbw),var(--ov-limit,900px))!important}
.cl-card .cl-top>* {min-width:0; max-width:100%; overflow-wrap:anywhere}
@container coach (max-width:430px) {
  .cl-card {--cl-size:min(calc(var(--cl-base) * var(--cl-z)),18cqw)}
  ${setCard}:not(.cl-c) {display:grid; grid-template-columns:auto minmax(0,1fr); gap:4px 8px; padding:7px 9px}
  ${setCard}:not(.cl-c) .cl-main {display:contents}
  ${setCard}:not(.cl-c) .cl-body {grid-column:1/-1}
  ${setCard}:not(.cl-c) .cl-photo {width:min(42px,var(--cl-size)); height:min(42px,var(--cl-size))}
  ${setCard} .cl-top {margin:0; gap:3px 6px}
  .cl-card.cl-c:not(.cl-long) {display:grid; grid-template-columns:auto minmax(0,1fr) auto auto; gap:3px 5px}
  .cl-card.cl-c:not(.cl-long) .cl-body {grid-area:2/1/3/5}
  .cl-card.cl-c :is(.cl-tag,.cl-minute) {max-width:100%; overflow-wrap:anywhere}
  .cl-card.cl-c.cl-long .cl-photo {grid-row:1}
  .cl-card.cl-c.cl-long .cl-body {grid-column-start:1}
}
/* The old caption engine retains its bubble geometry and mute controls. */
${legacy} .cap-row {--capc:var(--yg-key)}
${legacy}:is(.st-c,.st-line) .cap-row, ${legacy} .cap-bd>p {
  background:var(--yg-paper)!important; color:var(--yg-ink)!important;
  border-color:var(--yg-rim)!important; font-family:var(--yg-font)
}
${legacy} .cap-nm b {background:var(--yg-key)!important; color:var(--yg-inv)!important; box-shadow:none!important}
${legacy} .cap-nm i, ${legacy} .cl-link {background:var(--yg-inset)!important; color:var(--yg-ink)!important}
${legacy} .cap-bd>p .con {color:var(--yg-key)!important}
`;
    document.head.appendChild(style);

    // A chip is plain copy, never a source of executable markup.
    function chipsOf(e) {
      return (Array.isArray(e.chips) ? e.chips : []).map(function (v) {
        const s = String(v == null ? '' : v).replace(/<[^>]*>/g, '').trim();
        if (!s) return '';
        const safe = esc(s).replace(/&amp;(amp|lt|gt|quot);/g, '&$1;').replace(/&(?:amp;)?#39;/g, "'");
        return '<span>' + safe + '</span>';
      }).filter(Boolean);
    }
    function badges(e) { return chipsOf(e).join(''); }
    function reply(e) {
      const q = e.reply;
      if (!q) return '';
      return '<span class="cl-reply"><span class="cl-link">💬 팬 질문</span>' +
        (q.nick ? '<span class="cl-nick">' + esc(q.nick) + '</span>' : '') +
        (q.question ? '<span class="cl-question">' + esc(q.question) + '</span>' : '') + '</span>';
    }
    // Preserve the shared event key when reading captions from an older overlay bundle.
    function schedule(e) {
      return capShort(e).replace(/(^|[^\d])1일 뒤(?:에)? (?=[^<>\n.]+전(?:이 있어요|\.\s*체력 안배))/g, '$1내일 ');
    }
    let prevText, prevKind, prevLen, prevCopy;
    function copy(e, cfg) {
      if (prevText !== e.text || prevKind !== e.k || prevLen !== cfg.capLen) {
        prevText = e.text; prevKind = e.k; prevLen = cfg.capLen;
        // Split plain copy only. Keep initials, scores and decimals intact. The HT
        // formatter and coloured player names can contain nested inline markup.
        const node = document.createElement('template');
        node.innerHTML = schedule(e).replace(/<br\s*\/?>/gi, '\n');
        const raw = (node.content.textContent || '').trim();
        const split = /(?:\n+|(?<!\b[A-Z])[.!?…~]+[”’"']*\s+)(?=\S)/.exec(raw);
        const end = split ? split.index + split[0].length : raw.length;
        const format = s => coNums(esc(s.trim()).replace(/&#39;/g, "'").replace(/\n/g, '<br>'));
        prevCopy = { title: format(raw.slice(0, end)), rest: format(raw.slice(end)) };
      }
      return prevCopy;
    }

    function card(e, cfg, compact, sample) {
      const look = cfg.capLook;
      const tn = coToneOf(e) || 'n';
      const category = String(e.catLbl || coCatLbl(e) || '').replace(/^[^가-힣A-Za-z0-9]+/, '');
      const stamp = e.k === 'half' ? '하프타임' : capMinute(e.when);
      const name = esc(coachName());
      const who = '<span class="cl-name">' + name + '</span>';
      const tag = category ? '<span class="cl-tag">' + esc(category) + '</span>' : '';
      const minute = stamp ? '<span class="cl-minute">' + esc(stamp) + '</span>' : '';
      const acts = capActsHtml();
      const line = copy(e, cfg), values = chipsOf(e);
      // Never infer a missing side or invent a zero. Preserve the producer's order.
      const chips = coNums(values.slice(0, 2).join(''));
      const nx = coNums(values.slice(2).join('')) + coNxHtml(e);
      const facts = s => s ? '<div class="cl-facts">' + s + '</div>' : '';
      const text = '<div class="cl-body"><div class="cl-text"><div class="cl-headline">' + line.title + '</div>' + facts(chips) +
        (line.rest ? '<div class="cl-follow">' + line.rest + '</div>' : '') + '</div>' + reply(e) + facts(nx) + '</div>';
      const ph = '<div class="cl-photo">' + coachAv() + '</div>';
      const ticker = look === 'c';
      const long = ticker && (e.reply || String(e.text || '').length > (compact ? 23 : 42) || nx || chips);
      const inside = ticker ? (tag || who) + text + minute + acts :
        '<div class="cl-main"><div class="cl-top">' + who + tag + minute + acts + '</div>' + text + '</div>';
      const size = '--cl-p:' + ({ s:.8, m:1, l:1.15, xl:1.32 }[cfg.capPh] || 1) +
        ';--cl-f:' + ({ s:.9, m:1, l:1.08, xl:1.16 }[cfg.capFs] || 1);
      return '<div class="cl-card cl-' + look + ' cl-t-' + tn + (compact ? ' cl-small' : '') +
        (long ? ' cl-long' : '') + (sample ? ' cl-sample' : '') + '" style="' + size + '" data-start="' + (+e.at || 0) + '" data-hold="' +
        (+e.hold || 0) + '">' + ph + inside + '</div>';
    }

    // Use the existing overlay tick. No interval, animation, or elapsed time in the DOM diff key.
    function progress(el, parent) {
      if (!el || el.classList.contains('cl-c')) return;
      const hold = +el.dataset.hold, at = +el.dataset.start;
      const left = at && hold > 0 ? Math.max(0, Math.min(100, Math.ceil(100 * (1 - (Date.now() - at) / hold)))) : 100;
      const target = parent || el;
      if (left !== target.__left) {
        target.__left = left;
        target.style.setProperty('--cl-left', left + '%');
      }
    }

    // The host clips a separate window to a union of circles and rounded rectangles.
    // Keep the photo and the little speech tail inside that region. Chat needs no shape.
    function geometry(root, el) {
      const shape = [], hot = [];
      function add(sel, rad) {
        const part = el.matches(sel) ? el : el.querySelector(sel);
        if (!part) return;
        const r = part.getBoundingClientRect();
        const box = [Math.round(r.left), Math.round(r.top), Math.round(r.right) - Math.round(r.left), Math.round(r.bottom) - Math.round(r.top)];
        shape.push(rad == null ? 'c,' + box.join(',') : 'r,' + box.join(',') + ',' + rad);
      }
      // V2 has one solid outer frame. Use its real radius for the host's existing clip.
      if (el.matches(setCard)) {
        add('.cl-card', parseFloat(getComputedStyle(el).borderTopRightRadius) || 0);
      } else if (el.classList.contains('cl-d')) {
        add('.cl-photo'); add('.cl-top', 7); add('.cl-body', 12);
        // Four narrow strips follow the solid triangle without including the black corners.
        const b = el.querySelector('.cl-body').getBoundingClientRect();
        for (let i = 0; i < 4; i++) shape.push('r,' + [Math.round(b.left)-8+i*2, Math.round(b.top)+18-i*2, 3, 2+i*4, 0].join(','));
      } else if (el.classList.contains('cl-b')) {
        add('.cl-photo'); add('.cl-main', 14);
      } else add('.cl-card', el.classList.contains('cl-c') ? 23 : 4);
      if (window.__ovHot) el.querySelectorAll('.cap-acts button').forEach(function (button) {
        const r = button.getBoundingClientRect();
        if (r.width && r.height) hot.push([Math.max(0, Math.round(r.left)-1), Math.max(0, Math.round(r.top)-1),
          Math.ceil(r.width)+2, Math.ceil(r.height)+2].join(':'));
      });
      return { shape: 'ov:shape:' + shape.join(';'), hot: 'ov:hot:' + hot.join(';'),
        size: 'ov:show:' + Math.ceil(root.offsetWidth) + 'x' + Math.ceil(root.offsetHeight) };
    }

    // captionview owns visibility, event selection, undo, pause and goal suppression.
    // Use its public hooks to paint only the selected event, before the native show.
    function bind(h) {
      let root, current, feed, active = false, last, shape, hot;
      const load = h.loadJson, size = h.capSize;
      h.coWhen = capMinute;
      h.loadJson = function (key, fallback) {
        const value = load(key, fallback);
        if (key === 'yagobi.cofeed' && value && value.ev && value.id === state.capMid) feed = value;
        return value;
      };
      // The four looks render their own question. Skins use the caption window's paragraph.
      h.capReply = function (ev) { return current === ev ? '' : reply(ev); };
      h.capShort = function (ev) {
        const bsv = bsvOn();
        if (state.ovMove || (!bsv && !ev.reply)) return schedule(ev);
        // Older captionview copies only a subset of the event. Never borrow another line's chips.
        if (feed && feed.id === state.capMid && feed.seq === state.capSeq && feed.ev.text === ev.text &&
            feed.ev.id === ev.id && !ev.chips && feed.ev.chips) ev.chips = feed.ev.chips;
        if (capSkin() || !bsv) {
          const extra = badges(ev);
          const answer = ev.reply ? '<span class="cl-answer">' + schedule(ev) + '</span>' : schedule(ev);
          return answer + (extra ? '<span class="cl-skin-facts">' + extra + '</span>' : '');
        }
        current = ev;
        return '<span data-cl-pending></span>';
      };
      h.capSize = function (node) {
        size(node);
        root = node;
        const next = !!current && !state.ovMove && !node.classList.contains('skn');
        if (state.capShape == null) shape = null;
        if (next !== node.classList.contains('cl-active')) node.classList.toggle('cl-active', next);
        if (next !== active) {
          if (!next && hot && hot !== 'ov:hot:') hostMessage('ov:hot:');
          active = next;
          last = shape = hot = null;
          // Let the pane re-issue its own geometry on return to a worn skin or move mode.
          state.capShape = state.capHot = null;
        }
      };
      h.hostMessage = function (msg) {
        if (!active || !/^ov:(shape|hot):/.test(msg)) hostMessage(msg);
      };
      h.sendCaption = function (msg) {
        const e = current;
        current = null;
        if (!state.ovMove && root && (root.classList.contains('empty') || (e && !String(e.text || '').trim()))) {
          if (window.__ovHot && hot !== 'ov:hot:') hostMessage(hot = 'ov:hot:');
          return sendCaption('ov:hide');
        }
        if (!active || !e || !/^ov:show:/.test(msg)) return sendCaption(msg);
        const cfg = ovCfg();
        const markup = card(cfg.hold === 0 && e === state.capEv ? Object.assign({}, e, {hold:0}) : e, cfg, false, false);
        if (last !== markup || !root.firstElementChild || !root.firstElementChild.classList.contains('cl-card')) {
          root.innerHTML = last = markup;
        }
        const el = root.firstElementChild;
        progress(el);
        const geo = geometry(root, el);
        if (shape !== geo.shape) hostMessage(shape = geo.shape);
        if (window.__ovHot && hot !== geo.hot) hostMessage(hot = geo.hot);
        sendCaption(geo.size);
      };
      return h;
    }
    return { bind, card, badges, reply, progress };
  };
})();
