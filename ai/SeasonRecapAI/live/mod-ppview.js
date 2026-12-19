/* Active player board and Match Centre table. */
(function () {
  'use strict';
  var Y = window.YG, esc = Y.esc, cleanName = Y.cleanName, H = Y.mods.pptab._view;
  var { cfg, save, DEF, C, BY, GROUPS, POS, posOf, ppLast, clubTone, numOf, f1, f2, pct } = H;
  if (Y.matchSet) Y.matchSet.board();
  var desk4 = H.pending; H.pending = null;
  var deskView, G4 = ['골키퍼', '수비', '미드필드', '공격', '포지션 미확인', '교체되어 나감'];
  var freeBoard = ':host(:not([data-ys-pp])):host-context(body:not(.ysw-ovset,[class*="ysk-ovset-"],[data-ys-pp]))';
  var css4 = `
    :host{display:block;color-scheme:dark;text-align:left;letter-spacing:normal;width:380px;max-width:100%;min-width:0;font-family:inherit;-webkit-font-smoothing:antialiased}
    *{box-sizing:border-box;min-width:0} [hidden]{display:none!important}
    .panel>*,.kit,.rating,.stm,.crest,.live,.ev,.f-shirt,.nav,.ticker b{flex:none}
    .body[hidden]~button{display:none}
    .body,.picker{flex:0 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#505057 transparent}
    .cut,.scorers span,.extra,.ticker span,.sub-strip .cut{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    :host([ov]) .header{cursor:move}
    .panel {
      --claret:#8a1f30;--amber:#f2b134;--rt-8:#2563eb;--rt-7:#16a34a;--rt-6:#d97706;--rt-5:#dc2626;
      display:flex;flex-direction:column;container-type:inline-size;user-select:none;
      width:var(--pp4w,380px);max-width:100%; border-radius:12px; overflow:hidden;
      background:#14181dee; color:#eef1f4; font-size:11.5px; line-height:1.2;
      font-variant-numeric:tabular-nums; white-space:nowrap; text-align:left;
    }
    button {
      display:flex; align-items:center; margin:0; padding:0; border:0;
      appearance:none; background:transparent; color:inherit; font:inherit;
      white-space:inherit; text-align:left; cursor:pointer;
    }
    button:focus-visible {outline:2px solid #f6c559;outline-offset:-2px}
    .header {padding:8px 12px;background:linear-gradient(90deg,#0004,transparent),var(--claret);color:var(--ink)}
    .score,.scorers,.pod,.tabs,.group,.name-line,.stm,.ticker,
    .sub-strip,.tier-bar,.bench-names {display:flex;align-items:center}
    .score {gap:8px;font-size:15px;font-weight:800;height:24px}
    .crest {display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--amber);font-size:12px;color:#211708}
    .crest.opp {background:#c8d9ff}
    .score strong {font-size:18px;letter-spacing:-.02em;font-weight:900;margin:0 1px}
    .live {display:flex;align-items:center;gap:5px;margin-left:auto;color:#fff;background:#0007;border-radius:10px;padding:2px 8px;font-size:12px}
    .live i {width:6px;height:6px;background:#43e38e;border-radius:50%}
    .scorers {height:18px;justify-content:space-between;font-weight:600}
    .ours .score strong,.ours .score .away,.ours .crest.opp,.ours .scorers,.ours [data-act="team"] {display:none!important}   /* pp-ours-only-v1 (jacob 12-15 '스코어는 필요없고 · 버밍엄만') */
    .pod {gap:6px;padding:7px 10px;background:#0f1216}
    .chip {display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:14px 17px;flex:1;height:41px;padding:5px 7px;column-gap:3px;border-radius:8px;background:#1c222a;font-size:13px;font-weight:700}
    .chip>span:first-child {grid-column:1/-1;color:#a8b4c0;font-weight:500;font-size:11.5px}
    .chip:hover,.nav:hover,.marker:hover .f-nm {color:var(--amber)}
    .tabs {height:28px;padding:0 10px;gap:3px}
    .nav {font-size:11.5px;font-weight:700;color:#c0cadb;padding:0 4px;height:23px;border-radius:5px}
    .nav[aria-pressed="true"] {color:#191e28;background:#f0f3fa}
    .nav[data-tab="3"]::after {content:"";margin-left:2px;border:3px solid transparent;border-bottom:0;border-top-color:currentColor}
    .nav[aria-pressed="true"][data-tab="3"]::after {border-top:0;border-bottom:4px solid currentColor}
    .col-hd {color:#9aa6b2;font-weight:700;font-size:11.5px}
    .note {margin-left:auto}
    .group {height:16px;background:#20242d;padding:0 11px;color:#a8b4c8;font-weight:700;justify-content:space-between}
    /* Shared column widths; toggling a stat releases exactly its width in both rows. */
    .row,.cols {width:100%;padding:0 10px}
    .cols {height:22px}
    .cols b {text-align:center;flex:none}
    .cols b:first-child {width:32px;margin-right:8px}
    .cols b:nth-child(2) {flex:1;text-align:left}
    .cols b:nth-child(3),.cols b:nth-child(4),.ga {width:26px;flex:none}
    .cols b:nth-child(5),.cols b:nth-child(6) {width:44px}
    .cols[aria-pressed=true] b:nth-child(6):after,.cols[aria-pressed=true] span:after{content:'↓'}
    .row {height:38px;border-top:1px solid #ffffff0d}
    .entry:nth-child(odd) .row {background:#ffffff05}
    .entry .row.hot {background:#1b2a20}
    .row.hot .rating {box-shadow:0 0 0 1px #2fd17a}
    .entry.expanded .row {background:#1a2438;box-shadow:inset 3px 0 #6399ff}
    .entry .row:hover {background:#252b36}
    .kit,.f-shirt {display:grid;place-items:center;font-size:12px;font-weight:800;color:#ffe7ae;background:#431e29;border-left:3px solid var(--amber);border-radius:4px;width:24px;height:20px}
    .gk {color:#bfffee;background:#153e36;border-color:#44dfba}
    .name {flex:1}
    .name-line {gap:3px;height:16px}
    .name-line b {font-size:13px;line-height:16px;font-weight:700;letter-spacing:-.1px}
    .name-line b,.chip b{overflow:hidden}
    .name-line b span,.chip b span {display:inline-block;transform-origin:left}
    .name small {display:block;font-size:11.5px;font-weight:500;color:#9aa6b2;line-height:14px}
    .name small strong {color:#cbd4e1}
    .ev {font-size:11.5px;line-height:14px;border-radius:3px;padding:0 5px;font-weight:700}
    .ev.g,.ev.in,.ticker b {color:#7bedad;background:#183d30}
    .ev.a {color:#a2cdff;background:#1c3353}
    .ev.y {color:#ffde77;background:#443611}
    .stm {width:55px;gap:5px;font-size:12px;font-weight:700;color:#e1e6f1;justify-content:flex-end}
    .meter {width:32px;height:4px;display:block;background:#383e4a;border-radius:2px;overflow:hidden}
    .row .kit {width:32px;margin-right:8px;font-size:11.5px;letter-spacing:-.2px;border:0;border-radius:5px;background:#252c35;color:#b8c2cc}
    .fc {width:24px;height:24px;border-radius:50%;border:2px solid var(--claret);background:#3a434e;overflow:hidden;flex:none;margin-right:7px}
    .fc img {width:100%;height:100%;object-fit:cover;object-position:50% 20%;display:block}
    .ga{text-align:center;height:22px;line-height:22px;overflow:hidden;color:#64707c;font-size:13px}
    .ga.on{color:#fff}
    .ga b{display:block;font-weight:900;transform:translateY(-50%)}
    .ga b:before{content:attr(data-old);display:block;height:22px}
    @media(prefers-reduced-motion:no-preference){.ga b{animation-duration:400ms}}
    @keyframes ppUp{from{transform:none}}@keyframes ppRoll{from{transform:none}}
    .row .stm {width:30px;height:30px;position:relative;display:grid;place-items:center;font-size:11.5px;font-weight:800;margin:0 7px;background:#14181d;border-radius:50%}
    .row .stm svg {position:absolute;inset:0;width:30px;height:30px;transform:rotate(-90deg)}
    .row .stm svg circle {fill:none;stroke-width:2.2}
    .row .stm b {position:absolute;inset:0;display:grid;place-items:center;font-variant-numeric:tabular-nums}
    .meter i {display:block;height:100%}
    .rating {display:inline-flex;align-items:center;justify-content:center;color:white;background:#36363b;width:38px;height:21px;font-size:13px;font-weight:800;border-radius:4px}
    .r8 {background:var(--rt-8)}
    .r7 {background:var(--rt-7)}
    .r6 {background:var(--rt-6)}
    .r5 {background:var(--rt-5)}
    .row .rating {width:40px;height:22px;border-radius:6px;margin:0 2px}
    .pod .rating {width:auto;height:auto;background:none;color:#cfd6dd;font-size:14px}
    .chip:first-child .rating {color:#2fd17a}
    .marker .rating,.sub-strip .rating {width:29px;height:17px;font-size:11.5px}
    .detail,.bench-summary {display:flex;align-items:center;height:42px;background:#182134;border-left:3px solid #6399ff}
    .detail span,.bench-summary span {flex:1;text-align:center;color:#adbed9}
    .detail span+span,.bench-summary span+span {border-left:1px solid #32405b}
    .detail b,.bench-summary b {display:block;color:white;line-height:17px;font-size:13px}
    .ticker {height:26px;gap:6px;padding:0 10px;background:#1b1e26;font-weight:700;border-top:1px solid #303441}
    .ticker.delta span {margin-left:auto;flex:none;white-space:nowrap;font-size:13px;font-weight:700;font-variant-numeric:tabular-nums}
    .ticker.delta em {min-width:0}
    .panel .cols b:nth-child(6){font-size:12px;letter-spacing:-.045em}
    .ticker b {padding:1px 5px;border-radius:3px}
    .ticker span {color:#b7c3d7;font-weight:500}

    .pitch {height:366px;position:relative;display:flex;flex-direction:column;justify-content:space-around;padding:8px 3px;background:#142820}
    .p-lines {position:absolute;inset:0}
    .f-row {position:relative;display:flex;justify-content:space-around}
    .f-row.pair {padding:0 49px}
    .f-row.stagger .marker:nth-child(2) {position:relative;top:11px}
    .marker {flex-direction:column;width:84px;gap:2px;font-weight:700}
    .f-top {position:relative}
    .f-shirt {background:var(--claret);border:2px solid var(--amber);border-radius:50%;height:30px;width:30px;font-size:13px;color:var(--ink)}
    .f-shirt.gk {background:#105447;border-color:#46dec3;color:#fff}
    .f-top .rating {position:absolute;right:-24px;top:0}
    .f-top .ev {position:absolute;right:29px;top:1px;padding:1px 3px}
    .f-top .ev.y {width:9px;height:12px;background:#ffd542;border-radius:1px;right:32px;top:5px}
    .f-nm {line-height:16px;padding:0 4px;border-radius:3px;background:#101b17;font-size:11.5px}
    .marker .meter {height:3px;width:36px}
    .sub-strip {height:30px;padding:0 10px;justify-content:space-between;font-weight:600;background:#20242f}
    .sub-strip strong {margin-right:6px}
    .sub-in,.sub-out {font-size:14px;font-weight:800;color:#47e997}
    .sub-out {color:#fa9293;margin-left:6px}
    .tier-bar {height:20px;justify-content:space-between;padding:0 10px;color:#cbd4e2}
    .tier-bar i {display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px}
    .reserves {padding:0 10px}
    .bench-summary {height:65px;background:#202530;border-radius:5px;border:0}
    .bench-summary b {font-size:18px;line-height:22px;margin-top:4px}
    .bench-names {height:40px;padding:0 10px;gap:8px;color:#aebbd0}
    .bench-names strong {margin-right:auto;color:#dde5f1}
    .bench-names b {display:grid;place-items:center;width:31px;height:28px;background:#2c3342;border-radius:4px;color:#eff4ff}
    .crest{position:relative;overflow:hidden}
    .crest:has(img:not([hidden])){background:#fff;color:transparent}
    .crest img{position:absolute;width:100%;height:100%;object-fit:contain}
    .scorers{gap:8px}.chip b{font-weight:inherit}
    .score strong{flex:none}.group small{font-size:11.5px}
    .col-hd[aria-pressed=true],.col-hd:hover,.tools button:hover,.more:hover{color:var(--amber)}
    .tools,.config,.out,.badges{display:flex;align-items:center;gap:5px}
    .tools{flex:1}.tools button,.more,.config button{font-weight:700;padding:0 6px;border-radius:5px;height:23px;color:#cfdbed}
    .more{font-size:15px;padding:0 2px;margin-left:auto}.tools button,.config button{background:#2b303a}
    .tools .back{margin-left:auto}.config{justify-content:space-between}
    .entry.off{opacity:.7}.entry.off:hover,.entry.off.expanded{opacity:1}
    .badges{gap:2px;flex:none}.badges .ev{padding:0 2px}
    .badges .ev.y {width:8px;height:11px;background:#f2c037;border-radius:1px}
    .badges .ev.in,.badges .ev.down {background:none;padding:0}
    .ev.r,.ev.down,.ticker b.red{color:#ff9398;background:#471a22}
    .ticker b.yellow{color:#ffde77;background:#443611}
    .ticker b.sub{color:#a2cdff;background:#1c3353}
    .name small{overflow:hidden;text-overflow:ellipsis}
    .stm b{font-weight:inherit}.detail small{display:block;font-size:11.5px}
    .follow {padding:5px 10px 6px;background:var(--yg-inset,#192537);color:var(--yg-ink,#f3f7fa);border-left:3px solid var(--yg-key,#ffd083);font-size:13px}
    .follow>div {display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
    .follow .gains {margin:5px 0}
    .follow .gains span {flex:1}
    .follow b {font-size:18px;display:block}
    .follow b,.follow strong {color:var(--yg-ink,#ffd083)}
    .follow button {background:var(--y7-w-gold,#ffcf82);color:#14202a;padding:4px 9px;border-radius:3px;font-size:13px;font-weight:700}
    .follow button:hover {box-shadow:inset 0 0 0 2px #fff}
    .card{color:#9ac0ff;padding:4px 8px}.extra{margin:0 12px 4px 42px;color:#c1cada;overflow:auto;scrollbar-width:thin}
    .pitch svg{width:100%;height:100%;pointer-events:none}.marker{max-width:100%}.marker .f-nm{max-width:100%}
    .f-row.dense .f-top .rating{right:-15px;top:-3px}.f-row.dense .ev{display:none}
    .f-row.dense .f-shirt{margin-right:10px}.f-row.dense .marker{width:20%}
    .sub-strip{gap:6px;width:100%}.sub-strip .cut{max-width:27%}
    .bench-names{width:100%}.bench-names:hover strong,.sub-strip:hover strong{color:var(--amber)}
    .bench-names span:empty{display:none}
    .ticker em{font-style:normal;color:#f1f4fa}.row:disabled,.bench-names:disabled{cursor:default}
    .nav span:not(:empty){margin-left:3px}
    @container (max-width:318px){.nav span{display:none}}
    /* Seven full rows plus the ticker at the 396px cap on 720p. */
    .panel.short .row{height:32px}
    /* pp-tight-v1 (Fable FIX-1): when the starters do not fit under the cap, rows go compact and the TOP 3 strip folds away */
    .panel.tight .pod{display:none}.panel.tight .row{height:25px}.panel.tight .name small{display:none}
    .panel.tight .fc{width:19px;height:19px;margin-right:5px}.panel.tight .row .stm{width:22px;height:22px;font-size:11px;margin:0 9px}.panel.tight .row .stm svg{width:22px;height:22px}.panel.tight .row .rating{height:18px;font-size:12px}
    @container (max-width:340px){
      .tabs{padding-left:4px;gap:0}.nav,.tools button{padding:0 2px}.score{gap:5px}.chip{padding:5px 4px}.sub-strip{gap:3px}
      .row,.cols{padding:0 5px}.row .kit,.cols b:first-child,.fc{margin-right:4px}
    }
    @container (max-width:285px){
      .nav,.tools button{padding:0 1px}.score{gap:3px}.tools{flex-wrap:wrap}
      .ev{padding:0 2px}
    }
    .picker>small{font-size:11.5px}
    .picker{font-size:12px;padding:4px 12px 12px}.config{padding:6px 0;position:sticky;top:0;background:#161618;z-index:1}
    .picker h5{font-size:11.5px;color:#a1afbb;margin:7px 0}.pickGroup{display:grid;grid-template-columns:repeat(2,1fr);gap:5px}
    .picker label{display:flex;align-items:center;cursor:pointer;gap:4px}.picker input{accent-color:#2ee6c5}
    .out{flex-wrap:wrap;padding:5px 0;gap:4px}.out button{padding:4px 6px;border-radius:6px;background:#2c2d30;font-size:11.5px}
    .empty{padding:20px 12px;color:#c5c5c9;font-size:12px}

    /* Overlay only. Keep long rows readable within the existing scrollable cap. */
    :host([ov]) .panel {
      font-size:13px;
      .crest,.nav,.nav span,.cols b,.col-hd,.rating,.row .kit,.row .stm b,.ev,.f-nm,.chip>span:first-child,.name small,.detail small,.picker,.picker>small,.picker h5,.out button,.empty {font-size:13px}
      &.tight .row :is(.rating,.stm) {font-size:13px}
      .row,.name-line,.sub-strip,.ticker,.chip,.score {height:auto}
      .row {min-height:35px}
      .row,.cols {padding-inline:6px}
      .name-line b {font-size:13px}
      .row .kit,.cols b:first-child,.fc {margin-right:4px}
      &.short .row {min-height:32px}
      &.tight .row {min-height:25px}
      .score {min-height:24px}
      .name-line {min-height:16px}
      .sub-strip,.ticker {min-height:26px;line-height:16px;padding-block:3px}
      .pitch {height:auto;min-height:366px;gap:6px}
      &.short .pitch {min-height:0;gap:2px;padding-block:3px}
      .f-row .marker {width:44%}
      .f-row:has(>.marker:nth-child(3)) .marker {width:32%}
      .f-row:has(>.marker:nth-child(4)) .marker {width:24%}
      .f-row.dense .marker {width:20%}
      &.short .marker {gap:1px}
      &.short .f-nm {line-height:14px;letter-spacing:-.25px}
      &.short .f-shirt {width:21px;height:21px;font-size:13px}
      &.short .f-top .rating {right:-25px}
      &.short .f-top .ev {right:22px}
      &.short .marker .meter {height:2px}
      &.short .f-row.stagger .marker:nth-child(2) {top:0}
      .marker .f-nm {padding-inline:2px}
      .chip {min-height:41px;grid-template-rows:16px auto;row-gap:2px}
      .chip>span:first-child {grid-column:1}
      .chip .rating {grid-row:1;grid-column:2}
      .chip b {grid-column:1/-1}
      .cut,.ticker span,.chip b {white-space:normal;overflow:visible;overflow-wrap:anywhere;text-overflow:clip}
      /* Keep name and stat on separate lines. */
      .name,.name-line b,.name small {min-width:0}
      .name-line b,.name small {white-space:nowrap;overflow:hidden;text-overflow:ellipsis;overflow-wrap:normal}
      .name-line b span,.chip b span {display:inline}
    }

    /* Board skins own the panel. */
    ${freeBoard}:host-context(html[data-yg-set]) .panel {
      --rt-8:#1f5aaf;--rt-7:#086845;--rt-6:var(--yg-average);--rt-5:#b73132;
      background:var(--yg-paper);color:var(--yg-ink);border-radius:var(--yg-r);
      outline:2px solid var(--yg-rim);outline-offset:-2px;
      button:focus-visible {outline-color:var(--yg-key)}
      .header {background:var(--yg-head);color:var(--yg-headink)}
      .score .cut {font-family:var(--yg-font)}
      .score strong,.live,.ga,.chip .rating {font-family:var(--yg-num)}
      .live {order:-1;margin:0;background:var(--yg-key);color:var(--yg-inv);border-radius:min(5px,var(--yg-r));font-size:15px;font-weight:800}
      .live i {background:currentColor}
      .pod {background:var(--yg-inset);box-shadow:inset 0 -1px var(--yg-rule)}
      .chip {background:none;border-radius:0}
      .chip+.chip {box-shadow:inset 1px 0 var(--yg-rule)}
      .chip>span:first-child,.nav,.col-hd,.more,.name small,.ga,.row .kit,.detail span,
      .bench-summary span,.tier-bar,.bench-names,.empty,.extra,.picker h5,.ticker span {color:var(--yg-sub)}
      .chip:first-child,.chip:first-child>span:first-child,.chip:hover,.col-hd:hover,.col-hd[aria-pressed=true],
      .cols b:nth-child(6),.ga.on,.more:hover,.tools button:hover,.card,.marker:hover .f-nm,
      .bench-names:hover strong,.sub-strip:hover strong,.nav:hover {color:var(--yg-key)}
      .nav,.tools button,.config button,.out button {border-radius:min(12px,var(--yg-r))}
      .nav[aria-pressed=true],.config button:hover,.out button:hover {background:var(--yg-key);color:var(--yg-inv)}
      .cols {box-shadow:inset 0 -1px var(--yg-ink)}
      .entry .row {background:none;border-color:var(--yg-rule)}
      .entry:nth-child(even) .row {background:var(--yg-alt)}
      .entry.expanded .row,.entry .row:enabled:hover:not(.scored) {background:var(--yg-inset);box-shadow:inset 3px 0 var(--yg-key)}
      .row .kit,.row .stm {background:none}
      .fc {background:var(--yg-track);border-color:var(--yg-rule)}
      .row .stm,.name small strong,.bench-names strong,.ticker em,.detail b,.bench-summary b {color:var(--yg-ink)}
      .row .stm circle:first-child {stroke:var(--yg-track)}
      .row .stm circle[stroke="#2fae5a"] {stroke:var(--yg-good)}
      .row .stm circle[stroke="#8fd14f"] {stroke:var(--yg-ok)}
      .row .stm circle[stroke="#f2c037"] {stroke:var(--yg-mid)}
      .row .stm circle[stroke="#f08a24"] {stroke:var(--yg-warn)}
      .row .stm circle[stroke="#e0453a"] {stroke:var(--yg-bad)}
      .badges .ev.in,.sub-in {color:var(--yg-good)}
      .badges .ev.down,.sub-out {color:var(--yg-bad)}
      .row.hot .rating {box-shadow:none}
      .rating {border-radius:min(5px,var(--yg-r))}
      .rating.r6 {color:var(--yg-score)}
      .pod .rating {color:inherit}
      .entry .row.scored {background:var(--yg-hot);color:var(--yg-hotink);box-shadow:none}
      .scored :is(.kit,.ga,.stm,small,.ev.in) {color:inherit}
      .scored .stm circle:nth-child(2) {stroke:currentColor}
      .scored .rating {color:var(--yg-hot);background:var(--yg-hotink)}
      .detail,.bench-summary,.sub-strip,.pitch,.tools button,.config button,.bench-names b,.out button {
        background:var(--yg-inset);color:var(--yg-ink);border-color:var(--yg-key)
      }
      .detail span+span,.bench-summary span+span {border-color:var(--yg-rule)}
      .pitch svg>path {fill:var(--yg-alt)}
      .pitch svg>g {stroke:var(--yg-rule)}
      .marker .f-nm,.config,.ticker {background:var(--yg-paper);color:var(--yg-ink)}
      .picker input {accent-color:var(--yg-key)}
      .ticker {border-color:var(--yg-rule)}
      .ticker b.goal {background:none;color:var(--yg-key)}
    }
    ${freeBoard}:host-context(html[data-yg-set="a"]) .panel {
      .header {box-shadow:inset 0 5px var(--yg-key)}
      .live {background:var(--yg-stripe1);border-right:4px solid var(--yg-key);border-radius:0;color:var(--yg-key)}
    }
    ${freeBoard}:host-context(html[data-yg-set="b"]) .panel {
      color-scheme:light;
      .live {background:none;color:var(--yg-lead)}
    }
    ${freeBoard}:host-context(html[data-yg-set="c"]) .panel .header {box-shadow:inset 0 5px var(--yg-key)}
    ${freeBoard}:host-context(html[data-yg-set="d"]) .panel {
      .live,.rating {border-radius:22px}
    }
    ${freeBoard}:host-context(html[data-yg-set="e"]) .panel {
      color-scheme:light;
      .header {box-shadow:inset 0 -1px var(--yg-ink),inset 0 -3px var(--yg-paper),inset 0 -4px var(--yg-ink)}
      .scored .name-line b {font-family:var(--yg-font);font-style:italic}
      .ticker {border-color:var(--yg-ink)}
    }
    ${freeBoard}:host-context(html[data-yg-set="g"]) .panel {
      .header {box-shadow:inset 0 -1px var(--yg-rule)}
      .live {padding:2px 6px;background:var(--yg-inset);color:var(--yg-key)}
      .live i {background:var(--yg-lamps);width:28px;height:10px;border-radius:0}
      .cols {box-shadow:inset 0 -1px var(--yg-rule)}
      .ticker {background:var(--yg-head)}
      .row.scored .rating {background:none;color:var(--yg-hotink);font-weight:900}
      .row .stm {font-size:12px}
      .row .stm svg {display:none}
      .row .stm b {bottom:3px}
      .row .stm::after {content:"";position:absolute;inset:auto 0 1px;height:3px;background:linear-gradient(to right,var(--st-ink,var(--yg-key)) var(--st-fill,0%),var(--st-rail,var(--yg-track)) 0)}
      .row.scored .stm {--st-ink:var(--yg-hotink);--st-rail:#afce61}
    }
    ${freeBoard}:host-context(html[data-yg-set="f"]) .panel {
      outline:1px solid #5b635d;
      .header {background:radial-gradient(circle,#af8439 1px,transparent 1.5px) bottom left / 5px 3px repeat-x,var(--yg-head)}
      .live {background:#23251b;color:var(--yg-key);box-shadow:inset 0 0 0 1px #505041;letter-spacing:1px}
      .row .rating,.stm b {font-family:var(--yg-num)}
      .row .rating {box-shadow:inset 0 0 0 1px #676b5a}
    }
    /* Shell only. */
    ${freeBoard}:host-context(html.y7-window) .panel {
      --yg-head:var(--y7-w-navy);--yg-rule:var(--y7-w-line);--yg-key:var(--y7-w-gold);
      border-radius:0 0 var(--y7-w-r) var(--y7-w-r);background:var(--y7-w-navy);color:var(--y7-w-ink);
      .header {background:var(--y7-w-band);color:var(--y7-w-ink)}
      .header .score,.header .score b {color:var(--y7-w-ink)}
      .header .score .live,.header .score .live b {background:var(--y7-w-gold);color:#122036}
      .header .score .live i {background:currentColor}
      .tabs,.cols {background:var(--y7-w-base);color:var(--y7-w-ink)}
      .tabs .nav,.cols .col-hd {color:var(--y7-w-sub);font-size:13px}
      .ticker {background:var(--y7-w-base);border-color:var(--y7-w-line)}
      .ticker em,.ticker span,.ticker b.goal {color:var(--y7-w-ink)}
      .tabs .nav[aria-pressed="true"] {background:var(--y7-w-gold);color:#161f27}
    }
  `;
  function txt(el, value) {
    value = value == null ? '' : String(value);
    if (el.textContent !== value) el.textContent = value;
  }
  function attr(el, name, value) { if (el.getAttribute(name) !== String(value)) el.setAttribute(name, value); }
  function visible(el, on) { if (el.hasAttribute('hidden') === !!on) el.toggleAttribute('hidden', !on); }
  function num4(n) { return n == null || n === '' || !isFinite(n) ? null : +n; }
  function valid4(p) { return p && p.name && p.name !== '?'; }
  function initial4(n) {
    var words = cleanName(n || '').trim().split(/\s+/);
    return (words[0].slice(0, 1) + (words.length > 1 ? words[words.length - 1][0] : words[0].slice(1, 2))).toUpperCase();
  }
  function crest4(el, name, src) {
    txt(el.firstChild, initial4(name).slice(0, 1));
    var img = el.querySelector('img');
    if (img._src === src) return;
    img._src = src; img.hidden = true;
    if (src) { img.onload = function () { img.hidden = false; }; img.onerror = function () { img.hidden = true; }; img.src = src; }
    else img.removeAttribute('src');
  }
  function rate4(el, v) {
    var r = v > 0 ? +f1(v) : 0;
    attr(el, 'class', 'rating' + (r ? ' r' + Math.max(5, Math.min(8, Math.floor(r))) : ''));
    txt(el, r ? f1(r) : '–');
  }
  function face4(img, id) {   // pp-pos-face-v1
    if (!img || img._id === id) return;
    img._id = id; img.hidden = true; img.onload = function () { img.hidden = img.naturalWidth < 8; };
    img.onerror = function () { img.hidden = true; };
    if (id != null) img.src = '/img/face/' + id; else img.removeAttribute('src');
  }
  // No FM bar samples in the WebView. Use PpCondDefaultFor's thresholds.
  function condColor4(v) {
    return v >= 90 ? '#2fae5a' : v >= 75 ? '#8fd14f' : v >= 60 ? '#f2c037' : v >= 45 ? '#f08a24' : '#e0453a';
  }
  function ring4(el, v) {   // pp-ring-v1 (jacob 12-15 '체력은 막대말고 원 안에 숫자')
    if (el._v === v) return;
    el._v = v;
    var arc = el.querySelectorAll('circle')[1], n = v == null ? 0 : Math.max(0, Math.min(100, v));
    el.style.setProperty('--st-fill', n + '%');
    arc.setAttribute('stroke-dasharray', n + ' 100');
    arc.setAttribute('stroke', condColor4(v));
    txt(el.querySelector('b'), v == null ? '–' : Math.round(v));
    attr(el, 'aria-label', v == null ? '체력 미확인' : '체력 ' + Math.round(v) + '%');
  }
  function meter4(el, v) {
    if (el._v === v) return;
    el._v = v;
    var bar = el.querySelector('i'), label = el.querySelector('b');
    bar.style.width = (v == null ? 0 : Math.max(0, Math.min(100, v))) + '%';
    bar.style.background = condColor4(v);
    if (label) txt(label, v == null ? '–' : Math.round(v));
    attr(el, 'aria-label', v == null ? '체력 미확인' : '체력 ' + Math.round(v) + '%');
  }
  // All incidents respect the clock, playback slice and the existing score hold.
  function events4(m, minute, score) {
    var out = [], used = [0, 0], slices = [m.cs, m.lcs].filter(function (x) { return num4(x) != null && x >= 0; });
    var current = m.live && !m.done && slices.length ? Math.min.apply(null, slices) : null;
    [m.hInc, m.aInc].forEach(function (list, side) {
      (list || []).forEach(function (i) {
        if (!i || !i.p || /disallow|cancel|overturn|withdraw|no.?goal|miss|취소|무효|실축/i.test(i.type || '')) return;
        var k = Y.mcIncKind(i.type), t = Y.mcIncMin(i), added = /(\d+)\s*\+\s*(\d+)/.exec(i.time);
        var label = added ? added[1] + '+' + added[2] : t;
        // 45+4 belongs before 46 once the second half has started. While the
        // first half is still in play, keep the actual clock gate for added time.
        if (added) {
          var afterBreak = +added[1] === 45 && (/second|half.?time|후반|하프타임|extra|연장/i.test(m.period || '') || minute > 60 || m.done);
          t = +added[1] + +added[2] / (afterBreak ? 100 : 1);
        }
        if (!/^(goal|og|yellow|red|sub)$/.test(k) || t == null || (m.live && !m.done && minute != null && t > minute) || (current != null && num4(i.slice) != null && +i.slice > current)) return;
        var o = k === 'og', home = !side, scorer = cleanName(i.p);
        // An own goal can be filed with the scorer's team or the beneficiary.
        if (o) {
          var opposite = (home ? m.aMen : m.hMen) || [], reserves = (home ? m.aBench : m.hBench) || [];
          if (!opposite.concat(reserves).some(p => valid4(p) && cleanName(p.name) === scorer)) home = !home;
        }
        out.push({ t: t, label: label, k: o ? 'goal' : k, own: o, home: home, name: scorer, help: !o && i.p2 && i.p2 !== i.p ? cleanName(i.p2) : '' });
      });
    });
    [m.hMen, m.aMen].forEach(function (list, side) {
      (list || []).forEach(function (p) {
        if (!valid4(p)) return;
        var t = num4(p.on != null ? p.on : p._came && p.x ? p.x.MatchTime : null);
        if (t > 0 && (minute == null || t <= minute) && !out.some(function (e) { return e.t === t && e.k === 'sub' && e.name === cleanName(p.name); }))
          out.push({ t: t, k: 'sub', home: !side, name: cleanName(p.name), help: '' });
      });
    });
    return out.sort(function (a, b) { return a.t - b.t; }).filter(function (e) {
      return e.k !== 'goal' || ++used[e.home ? 0 : 1] <= +(e.home ? score.hs : score.as);
    });
  }
  function scorers4(ev, home) {
    var by = new Map();
    ev.forEach(function (e) {
      if (e.home !== home) return;
      var n = ppLast(e.name) + (e.own ? ' (자책)' : '');
      by.set(n, (by.get(n) || '') + ' ' + e.label + '′');
    });
    return Array.from(by).map(function (a) { return a[0] + a[1]; }).join(' · ');
  }
  function spot4(p, q) {
    var raw = (p._came && p._ps) || posOf(p) || p.pos || (q && (q.bestPos || q.pos)) || '';
    var ps = String(raw).toUpperCase().split(/[ ,/]/)[0];
    return ps === 'MC' || ps === 'CM' ? 'CM' : POS[ps] || ps;
  }
  function group4(ps, off) {
    return off ? 5 : ps === 'GK' ? 0 : /^(DM|M|CM|AM)/.test(ps) ? 2 : /^(D|WB|SW)/.test(ps) ? 1 : /^(F|ST|CF)/.test(ps) ? 3 : 4;
  }
  // pos-line-v1 (jacob 12-19 '포지션순서가이상해'): inside a group, pitch line (D, WB, DM, M, AM, ST) then right, centre, left
  function fine4(ps) {
    var p = String(ps || '').toUpperCase(); if (!p) return 99;
    var line = /^GK/.test(p) ? 0 : /^SW/.test(p) ? 1 : /^(WB|LWB|RWB)/.test(p) ? 3 : /^(DM|CDM)/.test(p) ? 4 : /^(AM|CAM|LW$|RW$)/.test(p) ? 6 : /^(ST|F|CF)/.test(p) ? 7 : /^(D|CB|LB|RB)/.test(p) ? 2 : /^(M|CM|LM|RM)/.test(p) ? 5 : 9;
    var e = p.charAt(p.length - 1), side = /^(LB|RB|LM|RM|LW|RW|LWB|RWB)$/.test(p) ? (p.charAt(0) === 'R' ? 0 : 2) : e === 'R' ? 0 : e === 'L' ? 2 : 1;
    return line * 3 + side;
  }
  function byRating4(a, b) {
    return (b.rating || 0) - (a.rating || 0) || (b.p.goals || 0) - (a.p.goals || 0) || (b.p.assists || 0) - (a.p.assists || 0);
  }
  function model4(d, m, mh, opp) {
    var home = opp ? !mh : mh, list = ((home ? m.hMen : m.aMen) || []).filter(valid4), squad = new Map(), played = new Set();
    function fullName(n) { return cleanName(n).normalize('NFC').trim().replace(/\s+/g, ' '); }
    function faceId(p) {
      var id = p && p.id != null ? String(p.id).trim() : '';
      return id && !/^0+$/.test(id) ? id : null;
    }
    if (!opp) (d.squad || []).filter(valid4).forEach(function (q) {
      var k = fullName(q.name);
      if (k) squad.set(k, squad.has(k) ? null : q);
    });
    // mcOrder fills substitution and injury flags on its input. Keep the raw payload pristine.
    var men = list.map(function (p) { return Object.assign({}, p); });
    try { men = Y.mcOrder(men, men.length, d).men; } catch (e) { }
    var replaced = new Set(), unmatched = 0;
    men.forEach(function (q) {
      if (q._for) replaced.add(q._for);
      else if (q.on != null || q._came || q._cameOn) unmatched++;
    });
    var missing = men.filter(p=>p.gone===true && !p.red && p.off==null && !replaced.has(p)).length;
    function item(p) {
      var name = cleanName(p.name), q = squad.get(fullName(p.name)), ps = spot4(p, q);
      var off = p.off != null || (!p.red && (p._gone || p.gone === true));
      var pending = false;
      if (m.live && !m.done && p.off == null && !p.red) {
        pending = p.gone === true && !replaced.has(p) && missing>unmatched;
        if (pending || (p.gone !== true && +p.slot > 0)) off = false;
      }
      return { key: [home, name, p.no || ''].join('|'), p: p, name: name,
        pos: ps, g: group4(ps, off), off: !!off, rating: num4(p.rating), cond: num4(p.cond),
        pending: pending, fid: faceId(p) || faceId(q) };   // pp-pos-face-v1
    }
    var active = men.map(item).sort(function (a, b) { return a.g - b.g || (a.g < 5 ? fine4(a.pos) - fine4(b.pos) : 0); });
    active.forEach(function (x) { played.add(x.name); });
    var bench = ((home ? m.hBench : m.aBench) || []).filter(function (p) { return valid4(p) && !played.has(cleanName(p.name)); }).map(item);
    var ranked = active.filter(function (x) { return x.rating > 0; }).sort(byRating4);
    var minute = Y.mcMinute(m), score = Y.spoilSc ? Y.spoilSc(m) : m;
    var ev = events4(home ? Object.assign({}, m, { hMen: men }) : Object.assign({}, m, { aMen: men }), minute, score);
    // If incidents exist for this player, don't let aggregate totals reveal an
    // event still held by the clock, playback slice, or delayed scoreboard.
    var goalLog = new Set(), assistLog = new Set();
    ((home ? m.hInc : m.aInc) || []).forEach(function (i) {
      if (!i || !i.p || Y.mcIncKind(i.type) !== 'goal') return;
      goalLog.add(cleanName(i.p)); if (i.p2) assistLog.add(cleanName(i.p2));
    });
    return { home: home, goalLog: goalLog, assistLog: assistLog, list: active, hasBench: Array.isArray(home ? m.hBench : m.aBench), bench: bench, ranked: ranked, minute: minute, score: score, ev: ev, goals: ev.filter(function (e) { return e.k === 'goal'; }) };
  }

  var meterHtml4 = '<span class="meter"><i></i></span>';
  function part4(cls, html, tag) {
    var el = document.createElement(tag || 'div'); el.className = cls; el.innerHTML = html;
    if (tag === 'button') el.type = 'button';
    return el;
  }
  // The summary and drawer use the same values. An absent observation stays absent,
  // including the numerator of a ratio. A reported zero is a valid observation.
  function stats4(x) {
    var p = x.p, v = p.x || {}, line = [], details = [];
    var pair = function (a, b) { return num4(a) != null && b > 0 ? a + ' / ' + b : ''; };
    var air = pair(p.aerialOk != null ? p.aerialOk : v.AerialDuelsCompleted, p.aerial != null ? p.aerial : v.AerialDuelsAttempted);
    var pass = pair(p.passesOk, p.passes), accuracy = pass && pct(p.passesOk, p.passes) + '%';
    var shot = p.shots > 0 && num4(p.onTarget) != null ? p.shots + ' / ' + p.onTarget : '';
    var xg = f2(numOf(p, 'xg'));
    function add(label, value, summary) {
      if (value == null || value === '' || value === false) return;
      line.push([label, value, summary != null ? summary : label + ' ' + value]);
    }
    if (x.pending) add('출전 상태', '확인 중');
    if (x.off || p._came || p.on != null) {
      var label = x.off ? '교체 아웃' : '교체 투입', t = subTime4(x, x.off);
      if (t > 0) add(label, t + '′', label);
    }
    if (p.saves) add('선방', p.saves);
    if (p.shots) add('슛', p.shots);
    if (p.shots && xg) add('xG', xg);
    if (p.dribbles) add('드리블', p.dribbles);
    if (p.keyPasses) add('키패스', p.keyPasses);
    if (v.ChancesCreated) add('기회', v.ChancesCreated);
    if (v.Clearances) add('클리어', v.Clearances);
    if (v.ShotsBlockedDefending) add('차단', v.ShotsBlockedDefending);
    if (p.tackles) add('태클', p.tackles);
    if (p.interceptions) add('가로채기', p.interceptions);
    if (v.PossessionWon) add('회수', v.PossessionWon);
    if (v.CrossAttempts) add('크로스', v.CrossAttempts);
    if (air) add('공중볼', air, '공중볼 ' + air.replaceAll(' ', ''));
    if (accuracy) add('패스 ' + accuracy, pass, '패스 ' + accuracy);
    else if (p.passes != null && p.passes > 0) add('패스 시도', p.passes);
    if (shot || +xg > 0) {
      if (shot) details.push(['슛 / 유효', shot]);
      if (xg) details.push(['개인 xG', xg]);
      if (pass) details.push(['패스 ' + accuracy, pass]);
      if (air) details.push(['공중 경합', air]);
    } else if (x.pos) details.push(['포지션', x.pos]);
    // Fill out sparse player records using only values from the current match.
    var spare = line.filter(function (s) {
      var title = ({ '슛': '슛 / 유효', 'xG': '개인 xG', '공중볼': '공중 경합' })[s[0]] || s[0];
      return !details.some(function (d) { return d[0] === title; });
    });
    if (x.cond != null) spare.splice(Math.max(0, 3 - details.length), 0, ['체력', x.cond + '%']);
    if (x.rating > 0) spare.push(['평점', f1(x.rating)]);
    if (x.pos && details[0] && details[0][0] !== '포지션') spare.push(['포지션', x.pos]);
    if (p.no > 0) spare.push(['등번호', p.no]);
    if (!details.length && !spare.length) spare.push(['경기 기록', '–']);
    return { line: line.slice(0, 2).map(function (s) { return s[2]; }), details: details.concat(spare).slice(0, 4) };
  }
  function subTime4(x, off) {
    var p = x.p, t = num4(p[off ? 'off' : 'on']);
    if (t == null && p.x && (off ? x.off : p._came)) t = num4(p.x.MatchTime);
    return t > 0 ? Math.round(t) : null;
  }
  // Scale only overflowing names. Both font changes and the space left by badges can resize them.
  function fitName4(name) {
    if (!window.ResizeObserver) return;
    var fit = new ResizeObserver(function () {
      var w = name.clientWidth, text = name.firstChild;
      if (w) text.style.transform = 'scaleX(' + Math.min(1, w / text.offsetWidth) + ')';
    });
    fit.observe(name); fit.observe(name.firstChild);
  }
  function stopGa4(e) {
    var b = e.target;
    if (b.style.animationName === e.animationName && b.matches('.ga b')) b.style.animationName = '';
  }
  function ga4(el, n, label) {
    var old = el._v, b = el.firstChild;
    if (old === n) return;
    el._v = n;
    el.classList.toggle('on', n > 0);
    attr(el, 'aria-label', label + ' ' + n);
    txt(b, n || '–');
    attr(b, 'data-old', old || '–');
    // Restart consecutive rises without a forced layout.
    b.style.animationName = n > old && el.isConnected ? (b.style.animationName === 'ppUp' ? 'ppRoll' : 'ppUp') : '';
  }
  function marks4(x, model, cols, row) {
    var p = x.p, marks = [], sub = subTime4(x, x.off);
    function when(k, key) {
      return model.ev.filter(function (e) { return e.home === model.home && e.k === k && !e.own && e[key] === x.name; }).map(function (e) { return e.label + '′'; });
    }
    function eventMark(kind, key, label, n, short) {
      var el = row && row('.ga.' + kind), on = cols.includes(kind);
      if (el) {
        visible(el, on);
        if (el.hidden) {
          if (el._v != null) { el._v = undefined; el.firstChild.style.animationName = ''; }
          return;
        }
        if (model.score.wait && el._v == null) ga4(el, 0, label);
      }
      if (model.score.wait || !on) return;
      var times = when('goal', key);
      var logged = (kind === 'g' ? model.goalLog : model.assistLog).has(x.name);
      var count = times.length || (!logged && Number.isInteger(+n) && n > 0 ? +n : 0);
      var hint = label + ' ' + (times.length ? times.join(' ') : count);
      if (el) { ga4(el, count, label); attr(el, 'title', hint); }
      else if (count) marks.push([kind, hint, short || count + '골']);
    }
    eventMark('g', 'name', '골', p.goals);
    eventMark('a', 'help', '도움', p.assists, 'A');
    if (p.red || p.yellow) {
      var card = p.red ? '퇴장' : '경고', time = when(p.red ? 'red' : 'yellow', 'name')[0];
      marks.push([p.red ? 'r' : 'y', card + (time ? ' ' + time : ''), p.red ? '퇴' : '']);
    }
    if (p._inj && !x.off) marks.push(['r', '✚', '✚']);
    if (x.off || p._came || p.on != null) {
      var arrow = x.off ? '↓' : '↑';
      var label = arrow + (sub && (model.minute == null || sub <= model.minute) ? sub + '′' : '');
      marks.push([x.off ? 'down' : 'in', label, row ? label : arrow]);
    }
    return marks;
  }
  function newEntry4(ov) {
    var node = part4('entry', '<button type="button" class="row"><span class="kit"></span><span class="fc"><img alt="" hidden></span>' +
      '<span class="name"><span class="name-line"><b><span></span></b><span class="badges">' + '<span></span>'.repeat(3) + '</span></span>' +
      '<small><span></span></small></span>' +
      '<span class="ga g"><b>–</b></span><span class="ga a"><b>–</b></span>' +
      '<span class="stm"><svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8.9" stroke="#383e4a"/><circle cx="10" cy="10" r="8.9" pathLength="100" stroke-dasharray="0 100"/></svg><b></b></span><span class="rating"></span></button>' +
      '<div class="extra"></div><div class="detail">' + '<span><b></b><small></small></span>'.repeat(4) + '<button type="button" class="card" data-act="card" hidden>선수 카드 ›</button></div>');
    node._ov = ov; if (!ov) fitName4(node.querySelector('.name b'));
    return node;
  }
  function updateEntry4(node, x, model, cols, selected, bench, deskCard) {
    var p = x.p, q = function (s) { return node.querySelector(s); };
    node._x = x;
    node.classList.toggle('off', x.off || !!p.red);
    var b = q('.row'), chips = q('.badges'), marks = bench ? [] : marks4(x, model, cols, q), stats = stats4(x);
    if (bench) { visible(q('.ga.g'), false); visible(q('.ga.a'), false); }
    var info = stats.line.length ? ' · ' + stats.line.join(' · ') : '';
    // Only the visible, clock-gated goal in the current minute can tint a row.
    var last = model.ev[model.ev.length - 1];
    b.classList.toggle('scored', !!(!bench && !model.score.wait && cols.includes('g') && last && last.k === 'goal' &&
      !last.own && last.home === model.home && last.name === x.name && last.t != null && last.t === model.minute));
    b.classList.toggle('hot', !bench && x.rating >= 7); if (b.disabled !== bench) b.disabled = bench;
    attr(b, 'aria-expanded', !bench && selected);
    txt(q('.kit'), x.pos || '–'); q('.kit').classList.toggle('gk', x.pos === 'GK');   // pp-pos-face-v1 (jacob 12-15 '숫자말고 포지션 · 이름옆에 얼굴')
    face4(q('.fc img'), x.fid);
    var bodyW = bench || !cols.includes('body') ? '' : String(p.body || p.perf || '').trim(); if (/^(보통|normal|average)$/i.test(bodyW)) bodyW = '';
    var bodyFull = bodyW; if (Array.from(bodyW).length > 8) bodyW = '';   // pp-narrow-v1: FM's long mood sentence ('동기 부여가 됐으며 …') leaves the stat line; it stays in the tooltip
    var displayName = x.name;
    if (node._ov && !bench && !selected && (displayName.length > 18 || (displayName.length > 11 && /[가-힣]/.test(displayName)))) {
      var family = ppLast(x.name);
      if (family && family !== x.name) displayName = family.length > 16 ? family : Array.from(x.name)[0] + '. ' + family;
    }
    attr(b, 'title', [x.name, (x.pos || '–') + info].concat(marks.map(function (m) { return m[1]; })).concat(bodyFull ? [bodyFull] : []).join(' · '));
    txt(q('.name b span'), displayName); txt(q('small span'), (info + (bodyW ? ' · ' + bodyW : '')).replace(/^ · /, ''));
    // Keep full booking details in the tooltip beside the compact card.
    visible(chips, marks.length);
    Array.from(chips.children).forEach(function (chip, i) {
      var m = marks[i]; visible(chip, m);
      if (m) {
        attr(chip, 'class', 'ev ' + m[0]); attr(chip, 'title', m[1]);
        attr(chip, 'aria-label', m[1]);
        txt(chip, m[2] === '퇴' ? '퇴장' : m[2]);
      }
    });
    visible(q('.stm'), cols.includes('cond')); ring4(q('.stm'), x.cond);
    visible(q('.rating'), !bench && cols.includes('rt')); rate4(q('.rating'), x.rating);
    var extra = bench ? '' : cols.filter(function (k) { return DEF.indexOf(k) < 0; }).map(function (k) {
      var c = BY[k], v = k === 'body' ? (p.body || p.perf) : c[5] ? c[5](p) : c[4](p);
      if (k === 'body') return '';   /* body-tag-v1 (jacob 12-16 '컨디션 보통 뺄까 아님 다른곳에'): 컨디션 never adds a second line; an unusual one rides the stats line under the name */
      return v == null || v === '' ? '' : c[1] + ' ' + v;
    }).filter(Boolean).join('　');
    visible(q('.extra'), extra); txt(q('.extra'), extra); attr(q('.extra'), 'title', extra);
    node.classList.toggle('expanded', selected); visible(q('.detail'), selected);
    if (selected) {
      visible(q('.card'), deskCard);
      q('.detail').querySelectorAll('span').forEach(function (cell, i) {
        var stat = stats.details[i]; visible(cell, stat);
        if (stat) { txt(cell.firstChild, stat[1]); txt(cell.lastChild, stat[0]); }
      });
    }
  }
  // One expanded row owns the baseline. Only use public live frames, never a replay or a pending goal.
  function sampleFollow4(v, model, m, opp) {
    v.sample = null;
    var f = v.follow;
    if (!v.open || opp || !m.live || m.done) { v.follow = null; return; }
    if (/HalfTime|FullTime/i.test(m.period)) return;   // Fable: keep the count over half-time like the in-FM board
    if (f && (f.match !== v.id || f.key !== v.open)) f = v.follow = null;
    if (model.score.wait || m.hs != model.score.hs || m.as != model.score.as ||
        m.replay === true || m.replay === 'True' || model.minute == null) return;
    var rows = model.list.filter(function (x) { return x.key === v.open; });
    var x = rows[0];
    if (rows.length !== 1 || x.pending || x.off || x.p.red) { v.follow = null; return; }
    var p = x.p, paused = m.playing === false || m.playing === 'False' || m.overview === true || m.overview === 'True';
    var now = { minute: model.minute, id: p.id, paused: paused, counts: [p.shots, p.keyPasses, p.tackles].map(function (n) {
      return Number.isInteger(n) && n >= 0 ? n : null;
    }) };
    if (now.counts.some(function (n) { return n != null; })) v.sample = now;
    if (!f) return;
    if (now.id !== f.start.id || now.minute < f.last.minute) { v.follow = null; return; }
    if (f.end) return;
    if (!paused) f.ran = true;
    f.last = now;
    f.end = f.ran && paused;
  }
  function toggleFollow4(v) {
    if (v.follow) v.follow = null;
    else if (v.sample) v.follow = { match: v.id, key: v.open, start: v.sample, last: v.sample, ran: !v.sample.paused };
  }
  function followDelta4(first, last) {
    return first == null || last == null || last < first ? '—' : '+' + (last - first);
  }
  function showFollow4(v, n) {
    var f = v.follow, bar = v.followBar;
    if (!v.sample && !f) { if (bar) bar.remove(); return; }
    if (!bar) {
      bar = v.followBar = part4('follow', '<div><strong></strong><span></span></div>' +
        '<div class="gains"><span>슈팅 <b></b></span><span>키패스 <b></b></span><span>태클 <b></b></span></div>' +
        '<div><span></span><button type="button" data-act="follow"></button></div>');
    }
    if (bar.parentNode !== n) n.appendChild(bar);
    var top = bar.firstChild, gains = bar.children[1], action = bar.lastChild;
    visible(top, f); visible(gains, f);
    txt(action.lastChild, f ? '그만 보기' : '따라보기');
    txt(action.firstChild, f && f.end ? f.last.minute + '분에 멈췄어요.' : '다음 정지 화면까지 세요.');
    if (!f) return;
    txt(top.firstChild, f.start.minute + '분부터 늘어난 기록');
    txt(top.lastChild, '누적  ' + f.last.counts.map(function (n) { return n == null ? '—' : n; }).join(' / '));
    f.last.counts.forEach(function (n, i) {
      txt(gains.children[i].lastChild, followDelta4(f.start.counts[i], n));
    });
  }
  function place4(root, nodes) {
    // Move existing nodes on changes of rank or position; never replace all rows.
    nodes.forEach(function (n, i) { if (root.children[i] !== n) root.insertBefore(n, root.children[i] || null); });
    while (root.children.length > nodes.length) root.lastChild.remove();
  }
  function shape4(model) {
    var lines = [[], [], [], [], [], []], unknown = false;
    model.list.forEach(function (x) {
      if (x.off || x.pending || x.p.red) return;
      if (x.g === 4) { unknown = true; return; }
      var line = x.g === 0 ? 0 : x.g === 1 ? 1 : x.g === 3 ? 5 : /^DM/.test(x.pos) ? 2 : /^AM/.test(x.pos) ? 4 : 3;
      var pair = Math.floor((+(x.p.x || {}).Position || 0) / 1048576) % 4;
      x.side = /L$/.test(x.pos) ? -2 : /R$/.test(x.pos) ? 2 : pair === 1 ? -1 : pair === 2 ? 1 : 0;
      lines[line].push(x);
    });
    // wing-row-v1 (jacob 12-16 '양쪽 원래 윙이야'): AML/AMR keep their own band above the central midfield, as FM draws them
    //   (DM + 2 CM + AML/AMR + ST = 4-1-2-2-1, not 4-1-4-1). A side midfielder (ML/MR) stays in the midfield band.
    var counts = lines.slice(1).map(function (r) { return r.length; }).filter(Boolean);
    return { title: unknown || !lines[0].length || !lines[1].length ? '' : counts.join('-'),
      lines: lines.reverse().filter(function (r) { return r.length; }) };
  }
  function pitch4(view, model, shape, cols) {
    var rows = [];
    shape.lines.forEach(function (line) {
      line.sort(function (a, b) { return a.side - b.side; });
      // Handle an unusually crowded line without stacking one shirt on another.
      for (var k = 0; k < line.length; k += 5) rows.push(line.slice(k, k + 5));
    });
    var pitch = view.q('.pitch');
    visible(pitch, rows.length);
    pitch.style.height = view.ov ? 'auto' : Math.max(366, rows.length * 57 + 16) + 'px';
    rows.forEach(function (row, i) {
      var line = pitch.children[i + 1];
      if (!line) { line = part4('f-row', ''); pitch.appendChild(line); }
      line.classList.toggle('pair', i === 0 && row.length === 2);
      line.classList.toggle('stagger', row.length === 3 && /^AM/.test(row[0].pos) && row[1].pos === 'CM' && rows.length <= 5);
      line.classList.toggle('dense', row.length > 4);
      place4(line, row.map(function (x) {
        var v = view.pins.get(x.key);
        if (!v) {
          v = part4('marker', '<span class="f-top"><span class="ev"></span><span class="f-shirt"></span><span class="rating"></span></span><span class="f-nm cut"></span>' + meterHtml4, 'button');
          view.pins.set(x.key, v);
        }
        v._x = x;
        var top = v.firstChild, shirt = top.children[1], event = top.firstChild, marks = marks4(x, model, cols);
        txt(shirt, x.p.no > 0 ? x.p.no : '–'); shirt.classList.toggle('gk', x.pos === 'GK');
        rate4(top.lastChild, x.rating); visible(event, marks.length);
        if (marks.length) { attr(event, 'class', 'ev ' + marks[0][0]); txt(event, marks[0][2]); }
        txt(v.children[1], ppLast(x.name)); meter4(v.lastChild, x.cond);
        var hint = [x.name, x.pos, v.lastChild.getAttribute('aria-label'), '평점 ' + top.lastChild.textContent].concat(marks.map(function (m) { return m[1]; })).join(' · ');
        attr(v, 'title', hint); attr(v, 'aria-label', hint);
        return v;
      }));
    });
    while (pitch.children.length > rows.length + 1) pitch.lastChild.remove();
    return rows.length;
  }
  function swaps4(model) {
    var entered = model.list.filter(function (x) { return x.p.on != null || x.p._came; });
    var swaps = entered.map(function (x) {
      var t = subTime4(x, false);
      // Pair only unique, same-minute substitutions.
      var outgoing = t ? model.list.filter(function (y) { return y.off && subTime4(y, true) === t; }) : [];
      var single = outgoing.length === 1 && entered.filter(function (y) { return subTime4(y, false) === t; }).length === 1;
      return { t: t, up: x, down: single ? outgoing[0] : null };
    }).filter(function (s) { return s.t == null || model.minute == null || s.t <= model.minute; });
    return swaps.sort(function (a, b) { return (a.t || 0) - (b.t || 0); });
  }
  function strip4(el, swaps) {
    var last = swaps[swaps.length - 1];
    visible(el, last);
    if (!last) return;
    txt(el.firstChild, (last.t ? last.t + '′ ' : '') + '교체');
    [last.up, last.down].forEach(function (x, i) {
      var j = i * 3 + 1;
      for (var k = j; k < j + 3; k++) visible(el.children[k], x);
      if (!x) return;
      txt(el.children[j + 1], (x.p.no > 0 ? '#' + x.p.no + ' ' : '') + ppLast(x.name));
      rate4(el.children[j + 2], x.rating);
    });
    attr(el, 'title', swaps.map(function (s) { return (s.t ? s.t + '′ ' : '') + '↑ ' + s.up.name + (s.down ? ' ↓ ' + s.down.name : ''); }).join(' · '));
  }
  function bench4(v, model, left, stops) {
    var q = v.q, list = model.bench, names = q('.bench-names');
    var values = [model.hasBench ? list.length + '명' : '–', left == null ? '–' : left + '명', stops == null ? '–' : stops + '회'];
    q('.bench-summary').querySelectorAll('b').forEach(function (n, i) { txt(n, values[i]); });
    names.querySelectorAll('b').forEach(function (n, i) {
      var x = list[i]; visible(n, x);
      if (x) { txt(n, initial4(x.name)); attr(n, 'title', x.name); }
    });
    txt(names.firstChild, !model.hasBench ? '대기 명단 미확인' : !list.length ? '대기 명단 없음' : v.fullBench ? '대기 명단 접기' : '대기 명단');
    txt(names.lastChild, list.length > 3 ? '외 ' + (list.length - 3) + '명' : '');
    if (names.disabled !== !list.length) names.disabled = !list.length;
    attr(names, 'aria-expanded', !!v.fullBench);
    attr(names, 'title', list.map(function (x) { return x.name; }).join(' · '));
  }
  function picker4(view, cols) {
    var root = view.q('.picker'), key = cols.join(',');
    if (root._key === key) return;
    if (!root.firstChild) {
      root.innerHTML = '<div class="config"><b>보일 항목</b><button data-act="reset">기본으로</button><button data-act="pick">닫기</button></div><small>추가 항목을 누르면 한 칸 앞으로 이동해요.</small><div class="out"></div>' +
        GROUPS.map(function (g) { return '<h5>' + g + '</h5><div class="pickGroup">' + C.filter(function (c) { return c[3] === g; }).map(function (c) {
          return '<label><input type="checkbox" value="' + c[0] + '">' + esc(c[2]) + '</label>';
        }).join('') + '</div>'; }).join('');
    }
    root._key = key;
    root.querySelectorAll('input').forEach(function (i) { i.checked = cols.includes(i.value); });
    view.q('.out').innerHTML = cols.filter(function (k) { return !DEF.includes(k); }).map(function (k) { return '<button data-move="' + k + '">‹ ' + esc(BY[k][1]) + '</button>'; }).join('');
  }
  function create4(ov, size4) {
    var crest = '<span class="crest"><span></span><img alt="" hidden></span>';
    var box = part4(screen.height > 0 && screen.height <= 800 ? 'panel short' : 'panel',
      '<div class="header"><div class="score">' + crest + '<span class="us cut"></span><strong></strong><span class="away cut"></span>' + crest.replace('crest', 'crest opp') + '<span class="live"><i></i><span></span></span></div>' +
      '<div class="scorers"><span></span><span></span></div></div>' +
      '<div class="pod" aria-label="평점 TOP 3">' + [1,2,3].map(function (rank) { return '<button type="button" class="chip"><span>' + (rank === 1 ? '오늘 ' : '') + rank + '위</span><b><span></span></b><span class="rating"></span></button>'; }).join('') + '</div>' +
      '<div class="tabs"><button class="nav" data-tab="0">선발<span></span></button><button class="nav" data-tab="2">포메이션</button><button class="nav" data-tab="3">후보<span></span></button>' +
      '<button class="more" data-act="tools" aria-label="표시 설정과 팀 선택" title="항목 · 팀 선택 · 교체 아웃 · 표시 설정">⋯</button>' +
      '<span class="col-hd note"></span>' +
      '<div class="tools" hidden><button data-act="off"></button><button data-act="team"></button><button data-act="pick">항목</button>' +
      (ov ? '<button data-act="fold"></button><slot></slot>' : '') + '<button class="back" data-act="tools">돌아가기</button></div></div>' +
      '<button class="col-hd cols" data-tab="1" title="평점순 정렬 전환"><b>자리</b><b>선수</b><b>골</b><b>도움</b><b>체력</b><b>평점</b><span></span></button>' +
      '<div class="body"><div class="reserves" hidden><div class="bench-summary"><span>대기 선수<b></b></span><span>교체 가능<b></b></span><span>남은 기회<b></b></span></div></div><div class="entries"></div>' +
      '<div class="pitch" hidden><svg preserveAspectRatio="none" class="p-lines" viewBox="0 0 350 366" width="350" height="366" aria-hidden="true"><path fill="#183127" d="M0 0h350v73H0zm0 146h350v74H0zm0 147h350v73H0z"/><g fill="none" stroke="#385949" stroke-width="1.25"><path d="M12 10H338V356H12Z M12 183H338 M93 10V68H257V10 M93 356V298H257V356 M136 10V31H214V10 M136 356V335H214V356"/><path d="M148 68Q175 98 202 68 M148 298Q175 268 202 298"/><circle cx="175" cy="183" r="36"/><circle cx="175" cy="183" r="2" fill="#385949"/></g></svg></div><div class="empty"></div>' +
      '<div class="tier-bar" hidden><span><i class="r8"></i>8.0 이상</span><span><i class="r7"></i>7.0–7.9</span><span><i class="r6"></i>6.0–6.9</span><span><i class="r5"></i>6.0 미만</span></div></div>' +
      '<button type="button" class="bench-names" data-act="bench" hidden><strong></strong><b></b><b></b><b></b><span></span></button>' +
      '<button class="sub-strip" type="button" data-act="swaps" hidden><strong></strong><span class="sub-in">↑</span><span class="cut"></span><span class="rating"></span>' +
      '<span class="sub-out">↓</span><span class="cut"></span><span class="rating"></span></button>' +
      '<div class="picker" hidden></div><div class="ticker"><b></b><em class="cut"></em><span></span></div>');
    var q = function (s) { return box.querySelector(s); };
    var cols = q('.cols');
    if (window.ResizeObserver) new ResizeObserver(function ([e]) {
      if (e.contentRect.width) cols.style.width = e.contentRect.width + 'px';
    }).observe(q('.body'));
    if (!ov) box.querySelectorAll('.chip b').forEach(fitName4);
    box.addEventListener('animationend', stopGa4);
    box.addEventListener('animationcancel', stopGa4);
    var v = { q: q, ov: ov, box: box, tab: 0, pick: false, rows: new Map(), pins: new Map(), groups: G4.map(function (g, i) {
      return part4('group', '<span>' + g + '</span><small>' + (['GK', 'DF', 'MF', 'FW'][i] || '') + '</small>');
    }) };
    function refresh() {
      paint4(v, v.d, v.m, v.mh);
      if (ov) size4(v.box.getRootNode().host.parentNode, v.send);
    }
    if (ov) {
      q('.header').title = '끌어서 옮기기 · 모서리에서 크기 조절';
      q('.header').addEventListener('pointerdown', function (e) {
        if (!e.button) try { window.chrome.webview.postMessage('ov:grab'); } catch (e) { }
      });
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var act = b.dataset.act, c = cfg(), row = b.classList.contains('row'), key = e.detail === 0;
      var oldTab = v.tab;
      v.tools = act === 'tools' && !v.tools;
      if (b.dataset.tab != null) {
        v.tab = +b.dataset.tab;
        if ((v.tab === 3 || v.tab === 1) && oldTab === v.tab) v.tab = 0;
        v.off = false; v.pick = false; v.fullBench = false; v.open = null;
      } else if (act === 'off' || act === 'swaps') {
        v.off = act === 'swaps' || !v.off; v.open = null;
        if (v.tab > 1) v.tab = 0;
      } else if (row || b._x) {
        var x = row ? b.parentNode._x : b._x;
        v.open = v.open === x.key ? null : x.key;
        if (!row) { v.tab = 0; v.off = x.off; }
      } else if (act === 'follow') {
        x = b.closest('.entry')._x;
        if (x.key === v.open) toggleFollow4(v);
      } else if (act === 'bench') v.fullBench = !v.fullBench;
      else if (act === 'card') { Y.mcCardOpen(b.closest('.entry')._x.name, b); return; }
      else if (act === 'pick') { v.pick = !v.pick; if (ov && c.fold.all) { c.fold.all = false; save(c); } }
      else if (act === 'fold') { c.fold.all = !c.fold.all; v.pick = false; save(c); }
      else if (act === 'team') { c.fold.opp = !c.fold.opp; save(c); }
      else if (act === 'reset') { c.cols = DEF.slice(); save(c); }
      else if (b.dataset.move) {
        var i = c.cols.indexOf(b.dataset.move), j = i - 1;
        while (j >= 0 && DEF.includes(c.cols[j])) j--;
        if (j >= 0) { c.cols.splice(j, 0, c.cols.splice(i, 1)[0]); save(c); }
      } else if (act !== 'tools') return;
      var body = q('.body');
      if (!row && act !== 'tools' && act !== 'follow') body.scrollTop = 0;
      refresh();
      if ((act === 'off' || act === 'swaps') && v.off) body.scrollTop = body.scrollHeight;
      // Reveal the selected row without moving the match centre.
      if (row || b._x || act === 'follow') {
        var item = v.rows.get(x.key);
        if (item && body.contains(item)) {
          if (key && act !== 'follow') item.firstChild.focus({ preventScroll: true });
          var rect = item.getBoundingClientRect(), windowRect = body.getBoundingClientRect();
          if (rect.bottom > windowRect.bottom) body.scrollTop += Math.ceil(rect.bottom - windowRect.bottom);
          else if (rect.top < windowRect.top) body.scrollTop -= Math.ceil(windowRect.top - rect.top);
        }
      } else if (key && act === 'tools') {
        q(v.tools ? '.tools button:not([hidden])' : '.more').focus({ preventScroll: true });
      }
    });
    box.addEventListener('change', function (e) {
      if (!e.target.matches('input')) return;
      var c = cfg(), key = e.target.value;
      c.cols = c.cols.filter(function (k) { return k !== key; });
      if (e.target.checked) c.cols.push(key);
      if (!c.cols.length) { e.target.checked = true; return; }
      save(c); refresh();
    });
    box.addEventListener('keydown', function (e) { if (e.key === 'Escape') { v.pick = false; v.open = null; v.tools = false; refresh(); } });
    return v;
  }

  // The overlay WebView resizes to the panel. Its viewport height cannot select its own layout.
  // This table always reads p.rating. Yagobi Stat, if installed, supplies
  // that same FM field. Never substitute the independently computed position score.
  function ratingFeed4() {
    var cur = window.YG_YSTAT_CUR || '', other = window.YG_YSTAT_OTH || '';
    var preset = (window.YG_YSTAT || {}).preset || '';
    var id = [cur,other,preset].join('|');
    var src = cur === 'other' ? (other === 'aisel' ? 'YS' : other === 'fmupdate' ? 'FM' : '모드')
      : /salty|base|generous/.test(cur) || (!cur && preset && !/^stock/.test(preset)) ? 'YS' : 'FM';
    return { id: id, src: src };
  }
  function ratingChange4(v, model, m, e, feed, enabled) {
    var now = Date.now(), last = v.ratingMemo, min = model.minute;
    var valid = enabled && m.live && !m.done && m.replay !== true && m.replay !== 'True'
      && m.hs == model.score.hs && m.as == model.score.as && min != null;
    if (!valid) { v.ratingMemo = null; return null; }
    if (last && (last.match !== v.id || last.feed !== feed.id || last.min > min)) last = null;
    var event = e ? [e.k,e.t,e.home,e.name,e.help].join('|') : '';
    var until = last && event === last.event ? last.until : e && (last || e.t >= min - 1) ? now + 4000 : 0;
    var ratings = new Map(), row = null;
    model.list.forEach(function (x) {
      if (x.off || x.p.red || !(x.rating > 0 && x.rating <= 10)) return;
      var key = x.key + '|' + (x.p.id == null ? '' : x.p.id);
      ratings.set(key,ratings.has(key) ? null : Math.round(x.rating * 10));
    });
    if (last && now >= until) {
      model.list.forEach(function (x) {
        var key = x.key + '|' + (x.p.id == null ? '' : x.p.id);
        var a = last.ratings.get(key), b = ratings.get(key);
        if (a == null || b == null || a === b || row && Math.abs(b-a) <= row.size) return;
        row = {key:key, size:Math.abs(b-a), min:min, name:x.name, value:b, expires:now+4000,
          detail:feed.src+'  '+(a/10).toFixed(1)+' → '+(b/10).toFixed(1)+'  ('+(b>a?'+':'')+((b-a)/10).toFixed(1)+')'};
      });
      var old = last.row;
      if (!row && old && now < old.expires && ratings.get(old.key) === old.value) row = old;
    }
    v.ratingMemo = {match:v.id, feed:feed.id, min:min, event:event, until:until, ratings:ratings, row:row};
    return row;
  }
  function cap4() { return Math.floor((screen.height || 1080) * .55); }
  function paint4(v, d, m, mh) {
    var q = v.q, c = cfg(), hasOpp = !!((mh ? m.aMen : m.hMen) || []).length, opp = hasOpp && !!c.fold.opp && !v.ov;   // pp-ours-only-v1: the board over FM = our team only
    v.box.classList.toggle('ours', !!v.ov);
    var id = [m.date, m.home, m.away, opp, mh].join('|');
    if (v.id !== id) { v.id = id; v.rows.clear(); v.pins.clear(); v.tab = 0; v.off = false; v.fullBench = false; v.open = null; v.tools = false; v.pick = false; q('.body').scrollTop = 0; }
    v.d = d; v.m = m; v.mh = mh;
    if (!v.ov) v.box.style.maxHeight = 'min(90vh,' + cap4() + 'px)';
    var model = model4(d, m, mh, opp), home = model.home, sc = model.score, fold = v.ov && !!c.fold.all;
    sampleFollow4(v, model, m, opp);
    if (!v.open && v.followBar && v.followBar.parentNode) v.followBar.remove();
    var us = home ? m.home : m.away, them = home ? m.away : m.home, team = clubTone((home ? m.hcol : m.acol) || (!opp && d.color) || '#8a1f30', true);
    var other = clubTone((home ? m.acol : m.hcol) || (opp && d.color) || '#2a4fa8', true);
    v.box.style.setProperty('--ink', team.t);
    v.box.style.setProperty('--claret', team.c);
    var crests = q('.score').querySelectorAll('.crest');
    [us, them].forEach(function (name, i) {
      var badge = crests[i], lid = ((i === 0) === home) ? m.homeLogo : m.awayLogo;
      badge.style.setProperty('--claret', i ? other.c : team.c); badge.style.setProperty('--ink', i ? other.t : team.t);
      crest4(badge, name, Y.logoSrc && Y.logoSrc(lid, name));
    });
    txt(q('.us'), us); txt(q('.away'), them);
    txt(q('.score strong'), num4(m.hs) != null && num4(m.as) != null ? [home ? sc.hs : sc.as, home ? sc.as : sc.hs].join(' – ') : '·');
    var time = m.done ? '종료' : /HalfTime/i.test(m.period) ? 'HT' : model.minute != null ? model.minute + '′' : '';
    txt(q('.live span'), time); visible(q('.live'), time); visible(q('.live i'), m.live && !m.done);
    var field = v.tab === 2, bench = v.tab === 3, tools = fold || v.tools;
    var playing = model.list.filter(function (x) { return !x.off; });
    var offCount = model.list.length - playing.length, off = q('[data-act=off]');
    visible(q('.tools'), tools); visible(q('.back'), !fold); visible(q('.more'), !tools);
    visible(q('[data-act=team]'), hasOpp); txt(q('[data-act=team]'), opp ? '우리 팀' : '상대 팀');
    visible(off, offCount && !fold); attr(off, 'aria-expanded', !!v.off);
    txt(off, (v.off ? '▾' : '▸') + ' 교체 OUT ' + offCount);
    if (v.ov) {
      txt(q('[data-act=fold]'), fold ? '펼치기' : '접기');
      attr(q('[data-act=fold]'), 'aria-expanded', !fold);
    }
    v.box.querySelectorAll('[data-tab]').forEach(function (btn) {
      var i = +btn.dataset.tab;
      visible(btn, i === 1 ? !fold && !v.pick && v.tab < 2 : !tools);
      attr(btn, 'aria-pressed', !v.pick && (i === v.tab || i === 0 && v.tab === 1));
      if (i === 3) attr(btn, 'aria-expanded', !v.pick && bench);
    });
    visible(q('.note'), !tools && (field || bench));
    visible(q('.scorers'), !fold && (field || model.goals.length)); visible(q('.body'), !fold && !v.pick);
    visible(q('.pod'), !fold && !v.pick && model.ranked.length); visible(q('.picker'), !fold && v.pick);
    var e = model.ev[model.ev.length - 1], feed = ratingFeed4();
    var change = ratingChange4(v, model, m, e, feed, !fold && !v.pick && !field && !bench && c.cols.includes('rt'));
    visible(q('.ticker'), !fold && !v.pick && !!(e || change));
    if (fold) return;
    var a = scorers4(model.goals, home), b = scorers4(model.goals, !home);
    var swaps = field || bench ? swaps4(model) : [];
    var left = !opp && num4(m.qsSubs) != null && +m.qsSubs >= 0 ? +m.qsSubs : null;
    var stops = !opp && num4(m.qsStops) != null && +m.qsStops >= 0 ? +m.qsStops : null;
    if (field) {
      var shape = shape4(model), rated = playing.filter(function (x) { return x.rating > 0; });
      a = shape.title ? '전술 대형 ' + shape.title : '';
      b = rated.length ? '팀 평균 평점 ' + f2(rated.reduce(function (s, x) { return s + x.rating; }, 0) / rated.length) : '';
      txt(q('.note'), shape.title);
    } else if (bench) {
      txt(q('.note'), left == null ? '' : '교체 ' + swaps.length + ' / ' + (swaps.length + left));
    }
    txt(q('.scorers span'), a); txt(q('.scorers span:last-child'), b);
    attr(q('.scorers'), 'title', [a, b].filter(Boolean).join(' / '));
    txt(q('[data-tab="0"] span'), ' ' + playing.length);
    txt(q('[data-tab="3"] span'), model.hasBench ? ' ' + model.bench.length : '');
    var head = q('[data-tab="1"]'), any = false;
    DEF.forEach(function (key, i) {
      var on = c.cols.includes(key);
      visible(head.children[i + 2], on); any = any || on;
    });
    txt(head.children[5],feed.src+' 평점');
    attr(head.children[5],'title',(feed.src==='YS'?'야고비 Stat':feed.src)+' 경기 평점');
    visible(head.lastChild, !any); txt(head.lastChild, any ? '' : '평점순');
    if (v.pick) { picker4(v, c.cols); return; }
    q('.pod').querySelectorAll('.chip').forEach(function (chip, i) {
      var x = model.ranked[i]; visible(chip, x); if (!x) return;
      chip._x = x; txt(chip.querySelector('b span'), ppLast(x.name)); attr(chip, 'title', x.name + ' 상세');
      attr(chip, 'aria-label', (i + 1) + '위 ' + x.name + ' 평점 ' + f1(x.rating) + ' 상세');
      attr(chip, 'aria-expanded', x.key === v.open); rate4(chip.lastChild, x.rating);
    });
    var entries = q('.entries'), count = 0;
    visible(q('.reserves'), bench); visible(q('.bench-names'), bench); visible(q('.pitch'), field); visible(q('.tier-bar'), field);
    visible(entries, !field && (!bench || v.fullBench));
    strip4(q('.sub-strip'), swaps);
    if (bench) bench4(v, model, left, stops);
    if (field) count = pitch4(v, model, shape, c.cols);
    else if (!entries.hidden) {
      var list = bench ? model.bench : (v.off ? model.list : playing);
      if (v.tab === 1) list.sort(function (a, b) { return (a.off - b.off) || byRating4(a, b); });
      var last = -1, nodes = [];
      list.forEach(function (x) {
        last = x.g;   // pp-flat-v1: no 골키퍼/수비/미드필드/공격 bands, one plain list
        var n = v.rows.get(x.key);
        if (!n) { n = newEntry4(v.ov); v.rows.set(x.key, n); }
        updateEntry4(n, x, model, c.cols, !bench && v.open === x.key, bench, !v.ov && !opp && !!Y.mcCardOpen);
        if (!bench && v.open === x.key) showFollow4(v, n);
        nodes.push(n);
      });
      place4(entries, nodes); count = list.length;
    }
    visible(q('.empty'), !count && !bench);
    if (!count && !bench) txt(q('.empty'), field ? '선수 위치를 기다리고 있어요.' : '선수 기록을 기다리고 있어요.');
    q('.ticker').classList.toggle('delta',!!change);
    if (change) {
      attr(q('.ticker b'),'class',''); txt(q('.ticker b'),change.min+'′');
      txt(q('.ticker em'),ppLast(change.name)); txt(q('.ticker span'),change.detail);
      attr(q('.ticker'),'title',change.name+' · '+change.detail);
    } else if (e) {
      var label = e.own ? '자책골' : ({ goal: '골', yellow: '경고', red: '퇴장', sub: '교체' })[e.k];
      var goals = model.goals.filter(function (g) { return g.home === e.home && g.name === e.name && !g.own; }).length;
      var note = ppLast(e.name) + (e.k === 'goal' && !e.own && goals === 3 ? ' 해트트릭 완성' : '');
      var help = e.help && (e.k === 'goal' || e.k === 'sub') ? (e.k === 'goal' ? '· 도움 ' : '↔ ') + ppLast(e.help) : '';
      attr(q('.ticker b'), 'class', e.k); txt(q('.ticker b'), (e.label || e.t) + '′ ' + label);
      txt(q('.ticker em'), note); txt(q('.ticker span'), help); attr(q('.ticker'), 'title', note + ' ' + help);
    }
    tight4(v);
  }
  // pp-tight-v1 (Fable FIX-1 c32): the 38 px rows hide starters under the 55 % / 396 px cap (720p showed 7 of 11, no scroll sign).
  //   When the list overflows, rows go compact (25 px, no sub line, TOP 3 strip folded); they come back when the room returns.
  function tight4(v) {
    try {
      var box = v.box, body = v.q('.body'); if (!box || !body || body.hidden) return;
      var on = box.classList.contains('tight');
      if (!on && body.scrollHeight > body.clientHeight + 4) box.classList.add('tight');
      else if (on) { box.classList.remove('tight'); if (body.scrollHeight > body.clientHeight + 4) box.classList.add('tight'); }
    } catch (e) { }
  }
  // The ordinary stylesheet cannot reach inside the board. Mirror only the
  // effective PP id and reuse the cached, lazy sheet inside overlay shadows.
  // Called on mount or an equipment change, never from paint4.
  function ysMount(host) {
    var shadow = host && host.shadowRoot, sheet = document.getElementById('ysCss');
    if (!shadow) return;
    var id = document.body.getAttribute('data-ys-pp');
    if (!id || !sheet) { host.removeAttribute('data-ys-pp'); return; }
    if (!shadow.getElementById('ysCss')) shadow.appendChild(sheet.cloneNode(false));
    attr(host, 'data-ys-pp', id);
  }
  function ysSync() {
    document.querySelectorAll('yg-pp-four[ov]').forEach(ysMount);
  }
  function mount4(host, view) {
    if (!host.shadowRoot) {
      var shadow = host.attachShadow({ mode: 'open' }), style = document.createElement('style');
      style.textContent = css4; shadow.appendChild(style);
    }
    if (view.ov && view.box.parentNode !== host.shadowRoot) ysMount(host);
    if (view.box.parentNode !== host.shadowRoot) host.shadowRoot.appendChild(view.box);
  }
  if (window.customElements && !customElements.get('yg-pp-four')) customElements.define('yg-pp-four', class extends HTMLElement {
    connectedCallback() {
      if (this.hasAttribute('ov') || !desk4) return;
      deskView = deskView || create4(false);
      mount4(this, deskView); paint4(deskView, desk4.d, desk4.m, desk4.mh);
    }
  });
  function deskFour(d, m, mh) {
    desk4 = { d: d, m: m, mh: mh };
    if (deskView && deskView.box.isConnected) paint4(deskView, d, m, mh);
    return '<yg-pp-four></yg-pp-four>';
  }
  Y.mods.ppview = { deskFour, create4, mount4, paint4, cap4, visible, ysSync };
})();
