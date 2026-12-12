namespace SeasonReview
{
    internal static class HtmlTheme
    {
        public const string Styles = @"
:root { color-scheme:dark; --ink:#f3f4f6; --muted:#9aa8bc; --faint:#6f7a86; --line:#24324a; --hair:rgba(255,255,255,.06); --base:#0a101a; --panel:#111b2a; --soft:#17233a; --stripe:rgba(255,255,255,.018); --accent:#ece6d6; --gold:#f2ad3d; --acc-rgb:242,173,61; --on-accent:#1a1407; --gold-deep:#c98a24; --gold-soft:rgba(var(--acc-rgb),.13); --nav:rgba(15,18,22,.86); --gain:#5ad394; --cost:#ff8574; --tab-active:var(--gold); --radius:12px; --shadow:0 1px 0 rgba(255,255,255,.035) inset, 0 18px 40px -28px rgba(0,0,0,.9); }
* { box-sizing:border-box; }
html { scroll-padding-top:10px; }
body { margin:0; background:radial-gradient(1100px 520px at 50% -260px,rgba(var(--acc-rgb),.09),transparent 72%) no-repeat,var(--base); color:var(--ink); font:16px/1.68 'Pretendard','Pretendard Variable','Malgun Gothic','Apple SD Gothic Neo','Noto Sans KR','Noto Sans CJK KR',system-ui,sans-serif; letter-spacing:0; overflow-wrap:anywhere; -webkit-font-smoothing:antialiased; }
body:lang(ko) { word-break:keep-all; }
a { color:inherit; }
a:focus-visible, .table-scroll:focus-visible { outline:2px solid var(--gold); outline-offset:3px; border-radius:4px; }
.wrap { width:min(1280px, calc(100% - 72px)); margin:0 auto; }
.routes { height:0; position:relative; visibility:hidden; }
.route { position:absolute; top:0; left:0; }
.masthead { position:sticky; top:0; z-index:45; background:var(--nav); -webkit-backdrop-filter:blur(14px) saturate(1.2); backdrop-filter:blur(14px) saturate(1.2); border-bottom:1px solid var(--line); }
.brand { display:flex; min-height:58px; gap:12px; align-items:center; padding-block:8px; }
.brand a { display:flex; gap:10px; align-items:center; text-decoration:none; font-size:15px; font-weight:700; letter-spacing:.01em; }
.brand .season { margin-left:auto; color:var(--muted); font-size:13px; font-weight:600; padding:3px 11px; border:1px solid var(--line); border-radius:999px; }
.brand .symbol { width:28px; height:32px; filter:drop-shadow(0 2px 6px rgba(0,0,0,.5)); }
.nav-wrap { border-top:1px solid var(--hair); }
.tabs { display:flex; flex-wrap:wrap; align-items:center; gap:0 22px; }
.tabs a { position:relative; display:block; padding:11px 1px 10px; border-bottom:2px solid transparent; color:var(--muted); text-decoration:none; font-size:14px; font-weight:500; transition:color .15s; }
.tabs a:hover { color:var(--ink); }
body:not(:has(.route:target)) .tabs .tab-1,.tabs a:active { color:var(--ink); border-color:var(--tab-active); font-weight:700; }
.art { display:block; background:var(--picture) center/contain no-repeat; }
.cover-seal { display:inline-block; width:52px; height:52px; margin-left:12px; vertical-align:middle; }
.page { padding-top:30px; }
.chapter-head { display:flex; flex-wrap:wrap; align-items:flex-end; justify-content:space-between; gap:10px 24px; margin:0 0 22px; padding-bottom:18px; border-bottom:1px solid var(--line); }
.page-title { margin:0; font-size:clamp(28px,3.4vw,40px); line-height:1.2; font-weight:800; letter-spacing:-.025em; }
.page-title::before { display:block; margin-bottom:4px; color:var(--gold); font-size:13px; font-weight:800; letter-spacing:.12em; font-variant-numeric:tabular-nums; }
.page:nth-child(2) .page-title::before { content:'02'; } .page:nth-child(3) .page-title::before { content:'03'; } .page:nth-child(4) .page-title::before { content:'04'; }
.page:nth-child(5) .page-title::before { content:'05'; } .page:nth-child(6) .page-title::before { content:'06'; } .page:nth-child(7) .page-title::before { content:'07'; }
.page:nth-child(8) .page-title::before { content:'08'; } .page:nth-child(9) .page-title::before { content:'09'; } .page:nth-child(10) .page-title::before { content:'10'; }
.page:nth-child(11) .page-title::before { content:'11'; } .page:nth-child(12) .page-title::before { content:'12'; }
.page:nth-child(13) .page-title::before { content:'13'; } .page:nth-child(14) .page-title::before { content:'14'; }
.hero { position:relative; isolation:isolate; overflow:hidden; min-height:320px; display:grid; grid-template-columns:minmax(0,1.45fr) minmax(230px,1fr); align-items:center; gap:32px; padding:clamp(26px,3.8vw,52px); border:1px solid var(--line); border-radius:18px; background:radial-gradient(520px 340px at 14% 50%,rgba(var(--acc-rgb),.16),transparent 70%),linear-gradient(135deg,#1d232c 0%,#151a21 55%,#12161b 100%); box-shadow:var(--shadow); }
.hero::before { content:''; position:absolute; z-index:-1; right:-120px; top:-160px; width:520px; height:520px; border-radius:50%; border:1px solid rgba(var(--acc-rgb),.10); box-shadow:0 0 0 60px rgba(var(--acc-rgb),.025),0 0 0 120px rgba(var(--acc-rgb),.018); pointer-events:none; }
.hero::after { content:''; position:absolute; z-index:-1; left:0; right:0; top:0; height:3px; background:linear-gradient(90deg,transparent,var(--gold) 30%,var(--gold) 70%,transparent); opacity:.55; }
.hero-brand { display:flex; align-items:center; gap:clamp(20px,3.2vw,42px); min-width:0; }
.hero-copy { min-width:0; }
.crest { width:clamp(100px,13vw,184px); height:clamp(100px,13vw,184px); flex:none; filter:drop-shadow(0 14px 26px rgba(0,0,0,.55)); }
.band-tag { display:inline-flex; align-items:center; gap:7px; margin:0 0 14px; padding:4px 11px; border:1px solid rgba(var(--acc-rgb),.35); border-radius:999px; background:var(--gold-soft); color:var(--gold); font-size:12.5px; font-weight:700; letter-spacing:.04em; }
.band-tag::before { content:''; width:6px; height:6px; border-radius:50%; background:currentColor; box-shadow:0 0 0 3px rgba(var(--acc-rgb),.18); }
.hero h1 { font-size:clamp(36px,5.2vw,66px); line-height:1.18; letter-spacing:-.02em; font-weight:800; margin:0 0 10px; }
.hero h2 { font-size:clamp(20px,2.5vw,30px); line-height:1.25; margin:0 0 10px; color:var(--accent); font-weight:600; letter-spacing:-.015em; }
.hero .subtitle { color:var(--muted); margin:0 0 24px; font-size:15px; }
.cta { display:inline-flex; gap:10px; align-items:center; font-weight:700; border-radius:10px; padding:10px 18px; text-decoration:none; color:#1a1407; background:linear-gradient(180deg,#f6c46a,var(--gold)); box-shadow:0 8px 22px -10px rgba(var(--acc-rgb),.7),0 1px 0 rgba(255,255,255,.35) inset; transition:transform .15s,box-shadow .15s; }
.cta:hover { transform:translateY(-1px); box-shadow:0 12px 26px -10px rgba(var(--acc-rgb),.8),0 1px 0 rgba(255,255,255,.35) inset; }
.shelf { align-self:stretch; display:flex; flex-direction:column; justify-content:center; min-width:0; text-align:center; border-left:1px solid var(--hair); padding-left:28px; }
.shelf h3 { color:var(--gold); margin:0 0 16px; font-size:14px; font-weight:700; letter-spacing:.06em; }
.shelf ul { display:flex; flex-wrap:wrap; justify-content:center; gap:18px; padding:0; margin:0; list-style:none; }
.shelf li { margin:0; min-width:0; flex:1 1 100px; max-width:170px; }
.shelf .trophy-display { --trophy-height:clamp(116px,14vw,160px); }
.shelf .trophy-display::after { content:''; position:absolute; z-index:-1; inset:10% 0 -6%; background:radial-gradient(closest-side,rgba(var(--acc-rgb),.28),transparent); }
.shelf li > span:last-child { display:block; margin-top:12px; color:var(--ink); font-weight:700; font-size:15px; }
.shelf li:only-child { max-width:218px; }
.trophy-display { --trophy-height:96px; --trophy-aspect:.78; position:relative; z-index:0; display:flex; align-items:center; justify-content:center; height:var(--trophy-height); }
.trophy-display::before { content:''; position:absolute; left:15%; right:15%; bottom:-2px; height:14px; background:radial-gradient(ellipse,rgba(0,0,0,.5),transparent 70%); pointer-events:none; }
.trophy-display > .trophy-art { position:relative; width:100%; height:100%; }
.trophy-display > .trophy-photo { width:calc(var(--trophy-height) * var(--trophy-aspect)); max-width:100%; height:auto; aspect-ratio:var(--trophy-aspect); border-radius:6px; mask-image:linear-gradient(90deg,transparent,#000 16%,#000 84%,transparent), linear-gradient(0deg,transparent,#000 10%,#000 90%,transparent); mask-composite:intersect; }
.tiles { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px; margin:16px 0; }
.tile { position:relative; overflow:hidden; padding:16px 20px 17px; background:linear-gradient(180deg,#1a1f26,var(--panel)); border:1px solid var(--line); border-radius:var(--radius); box-shadow:var(--shadow); }
.tile::before { content:''; position:absolute; left:20px; top:0; width:28px; height:2px; border-radius:0 0 2px 2px; background:var(--gold); }
.tile .label { color:var(--muted); font-size:13px; font-weight:600; }
.tile .tnote { margin-top:4px; font-size:12.5px; font-weight:700; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } .tile .tnote.up { color:var(--gain); } .tile .tnote.down { color:var(--cost); } /* tile-vs-v1 */
.tile .value { margin-top:4px; font-size:clamp(24px,2.6vw,32px); line-height:1.15; font-weight:800; letter-spacing:-.02em; font-variant-numeric:tabular-nums; }
.notice { padding:11px 16px; border:1px solid rgba(var(--acc-rgb),.28); border-radius:10px; background:var(--gold-soft); color:var(--gold); margin:14px 0; font-weight:600; }
.pane,.group,.match-card,.pitch { min-width:0; padding:22px; border:1px solid var(--line); background:var(--panel); border-radius:var(--radius); box-shadow:var(--shadow); }
.pane { margin:16px 0; padding:clamp(18px,2.2vw,28px); }
.split,.group-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); align-items:start; gap:16px; }
.lineup-split { grid-template-columns:minmax(0,1.1fr) minmax(0,1.05fr); }
.lineup-split .pane,.lineup-split .pitch { margin:0; }
.competitions { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr)); align-items:start; gap:16px; margin-bottom:16px; }
.match-card { padding:0; overflow:hidden; }
.match-cover { position:relative; min-height:138px; padding:20px 20px 18px; display:grid; grid-template-columns:minmax(0,1fr); align-items:center; background:linear-gradient(135deg,#232a33,#1a1f26); border-bottom:1px solid var(--line); }
.match-cover:has(.art) { grid-template-columns:minmax(0,1fr) 96px; gap:12px; }
.match-card h3 { color:var(--ink); margin:0; font-size:19px; line-height:1.27; font-weight:750; letter-spacing:-.01em; }
.match-result { display:inline-block; color:var(--ink); margin:9px 0 0; font-weight:700; font-size:15px; padding:3px 11px; border-radius:999px; background:rgba(255,255,255,.06); border:1px solid var(--hair); }
.match-card.won { border-color:rgba(var(--acc-rgb),.42); box-shadow:0 0 0 1px rgba(var(--acc-rgb),.08),0 22px 46px -26px rgba(var(--acc-rgb),.45); }
.match-card.won .match-cover { background:radial-gradient(320px 180px at 85% 40%,rgba(var(--acc-rgb),.22),transparent 70%),linear-gradient(135deg,#2a2a22,#1c1f22); }
.match-card.won .match-result { color:#1a1407; background:linear-gradient(180deg,#f6c46a,var(--gold)); border-color:transparent; }
.match-card .facts { margin:6px 12px 12px; border-top:0; font-size:14px; }
.match-card .facts>div { padding:8px 6px; }
.finance-board { display:grid; grid-template-columns:minmax(0,1.3fr) minmax(0,1fr); gap:16px; align-items:start; margin-bottom:16px; }
.finance-kit { min-height:230px; border-radius:10px; border:1px solid var(--line); background:radial-gradient(closest-side,rgba(255,255,255,.07),transparent),var(--picture) center/auto 78% no-repeat,var(--soft); }
.finance-merch { display:grid; grid-template-columns:minmax(0,1fr) minmax(80px,116px); gap:10px; margin-top:14px; }
.finance-kit { min-height:120px; background:var(--picture) center/auto 82% no-repeat,radial-gradient(closest-side,rgba(255,255,255,.08),transparent),var(--soft); }
.finance-summary > .facts { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; border-top:0; margin:0; }
.finance-summary > .facts>div,.transfer-metrics .facts>div,.page-injuries .pane > .facts>div { display:block; background:var(--soft); padding:12px 15px; border:1px solid var(--hair); border-radius:10px; }
.finance-summary > .facts dt,.transfer-metrics .facts dt,.page-injuries .pane > .facts dt { font-size:13px; font-weight:600; }
.finance-summary > .facts dd,.transfer-metrics .facts dd,.page-injuries .pane > .facts dd { text-align:left; margin-top:4px; font-size:22px; font-weight:800; letter-spacing:-.015em; }
.transfer-metrics { margin:0 0 16px; }
.transfer-metrics .facts { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:10px; margin:0; border:0; }
.transfer-metrics .facts>div { background:linear-gradient(180deg,#1a1f26,var(--panel)); border-color:var(--line); box-shadow:var(--shadow); padding:15px 18px; }
.page-injuries .pane > .facts { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,132px),1fr)); gap:8px; margin:0 0 6px; border:0; }
.award-stack { display:grid; gap:16px; min-width:0; }
.rated-feedback { list-style:none; padding-left:0; display:grid; gap:8px; }
.rated-feedback li { display:flex; align-items:flex-start; gap:11px; margin:0; padding:11px 15px; border-radius:10px; background:var(--soft); border:1px solid var(--hair); }
.feedback-icon { display:inline-grid; place-items:center; flex:0 0 20px; width:20px; height:20px; margin-top:2px; border-radius:50%; }
.positive-smile { background:#3cc47a; color:#0e2b1b; font:14px/1 sans-serif; box-shadow:0 0 0 4px rgba(60,196,122,.14); }
.negative-dot { background:#e0645b; box-shadow:0 0 0 4px rgba(224,100,91,.14); }
.negative-dot::after { content:''; width:8px; height:2px; border-radius:1px; background:#2e0f0c; }
.rated-feedback:has(.positive-smile) li { border-left:3px solid #3cc47a; }
.rated-feedback:has(.negative-dot) li { border-left:3px solid #e0645b; }
h3 { font-size:17px; margin:26px 0 12px; color:var(--ink); font-weight:750; letter-spacing:-.01em; }
.group > h3,.pane > h3 { display:flex; align-items:center; gap:10px; }
.group > h3::before,.pane > h3::before { content:''; flex:none; width:4px; height:16px; border-radius:2px; background:var(--gold); }
.group h3:first-child,.pane h3:first-child { margin-top:0; }
p { margin:8px 0; }
.pane > p:first-child { font-size:17px; line-height:1.75; color:#dfe3e8; }
.note { color:var(--muted); font-size:13.5px; }
ul { margin:7px 0 8px; padding-left:22px; }
li { margin:5px 0; }
li::marker { color:var(--gold); }
.table-scroll { overflow:auto; min-width:0; margin:8px 0 6px; }
.table-scroll th, .table-scroll td { overflow-wrap:normal; word-break:keep-all; } .table-scroll th { white-space:nowrap; }
.group-grid > .group.wide { grid-column:1 / -1; }
table { border-collapse:separate; border-spacing:0; width:100%; font-size:15px; line-height:1.5; }
th,td { text-align:left; padding:10px 12px; border-bottom:1px solid var(--hair); vertical-align:top; }
th { color:var(--muted); font-size:12.5px; font-weight:700; letter-spacing:.03em; border-bottom:1px solid var(--line); white-space:nowrap; }
tbody tr { transition:background .12s; }
tbody tr:nth-child(even) { background:var(--stripe); }
tbody tr:hover { background:rgba(var(--acc-rgb),.06); }
tbody tr:last-child td { border-bottom:0; }
td.num,th.num { text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; }
td.gain,.facts dd.gain { color:var(--gain); font-weight:700; }
td.cost,.facts dd.cost { color:var(--cost); font-weight:700; }
.effect { display:inline-flex; justify-content:flex-end; align-items:center; gap:10px; min-width:150px; }
.effect span { display:block; width:var(--share); max-width:84px; height:6px; border-radius:3px; background:currentColor; opacity:.85; }
.facts { margin:10px 0 6px; border-top:1px solid var(--hair); }
.facts>div { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,auto); gap:14px; padding:9px 4px; border-bottom:1px solid var(--hair); }
.facts dt,.facts dd { margin:0; }
.facts dt { color:var(--muted); }
.facts dd { text-align:right; font-weight:700; font-variant-numeric:tabular-nums; }
.season-mvp { position:relative; isolation:isolate; overflow:hidden; display:flex; align-items:center; gap:clamp(18px,3vw,38px); padding:clamp(20px,2.8vw,34px); margin:0 0 16px; background:radial-gradient(480px 260px at 0% 50%,rgba(var(--acc-rgb),.17),transparent 70%),linear-gradient(135deg,#1f252e,#161a20); border:1px solid rgba(var(--acc-rgb),.32); border-radius:16px; box-shadow:var(--shadow); }
.season-mvp::after { content:'MVP'; position:absolute; z-index:-1; right:-10px; bottom:-38px; font-size:clamp(90px,14vw,180px); font-weight:900; letter-spacing:-.05em; line-height:1; color:rgba(var(--acc-rgb),.06); pointer-events:none; }
.mvp-portrait { width:clamp(100px,16vw,180px); aspect-ratio:1; flex:none; border-radius:14px; filter:drop-shadow(0 12px 22px rgba(0,0,0,.5)); }
.mvp-copy { min-width:0; flex:1; }
.mvp-label { display:inline-block; color:#1a1407; background:linear-gradient(180deg,#f6c46a,var(--gold)); margin:0 0 10px; padding:2px 11px; border-radius:999px; font-size:13px; font-weight:800; letter-spacing:.05em; }
.season-mvp .mvp-name { display:block; font-size:clamp(32px,4.4vw,52px); line-height:1.18; letter-spacing:-.015em; font-weight:800; margin:0 0 18px; }
.season-mvp .mvp-name::before { display:none; }
.mvp-copy .facts { display:flex; flex-wrap:wrap; gap:8px; margin:0; border:0; }
.mvp-copy .facts>div { display:block; min-width:96px; padding:9px 14px; background:rgba(0,0,0,.25); border:1px solid var(--hair); border-radius:10px; }
.mvp-copy .facts dt { font-size:12.5px; }
.mvp-copy .facts dd { text-align:left; font-size:24px; font-weight:800; }
.mvp-copy .facts>div:first-child dd { color:var(--gold); }
.mvp-selection { font-size:13px; color:var(--muted); margin:14px 0 0; max-width:70ch; }
.pitch { margin:0; padding:14px; background:var(--panel); }
.pitch figcaption { margin:0 4px 10px; color:var(--muted); font-size:13px; font-weight:600; }
.pitch-field { --pitch-row:clamp(43px,calc((100vh - 300px) / var(--pitch-lines)),74px); --chalk:rgba(255,255,255,.28); position:relative; overflow:hidden; display:grid; gap:3px; padding:15px 8px; color:#fff; background:repeating-linear-gradient(180deg,#2a4a31 0 10%,#25432c 10% 20%); border:1px solid #3d5c43; border-radius:10px; box-shadow:inset 0 0 60px rgba(0,0,0,.35); }
.pitch-field::before { content:''; position:absolute; inset:9px; border:1.5px solid var(--chalk); border-radius:2px; pointer-events:none; }
.pitch-field::after { content:''; position:absolute; left:9px; right:9px; top:50%; border-top:1.5px solid var(--chalk); pointer-events:none; }
.circle { content:''; width:72px; height:72px; border:1.5px solid var(--chalk); border-radius:100%; position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); pointer-events:none; }
.box { position:absolute; left:31%; width:38%; height:10%; border:1.5px solid var(--chalk); pointer-events:none; }
.box.north { top:9px; border-top:0; }.box.south { bottom:9px; border-bottom:0; }
.pitch-line { position:relative; z-index:1; min-width:0; min-height:var(--pitch-row); display:flex; align-items:center; }
.slot { flex:none; display:flex; flex-direction:column; align-items:center; gap:3px; min-width:0; text-align:center; font-size:13px; line-height:1.3; }
.player-name { max-width:100%; overflow-wrap:anywhere; }
.player-kit,.pitch-portrait { width:clamp(13px,calc(var(--pitch-row) - 42px),36px); aspect-ratio:1; filter:drop-shadow(0 3px 4px rgba(0,0,0,.45)); }
.pitch-rating { padding:0 7px; border-radius:999px; background:rgba(var(--acc-rgb),.92); color:#1a1407; font-size:11px; line-height:1.5; font-weight:800; font-variant-numeric:tabular-nums; }
.illustrated-cell { display:flex; align-items:center; gap:9px; }
.table-portrait { width:30px; height:32px; flex:none; }
.player-dot { width:16px; height:16px; margin:5px; border:2px solid #173e38; border-radius:50%; background:var(--gold); }
.slot .player-name { padding:2px 8px; border-radius:6px; background:rgba(9,14,11,.78); border:1px solid rgba(255,255,255,.08); font-weight:700; }
.pager { display:grid; grid-template-columns:auto auto auto; align-items:center; gap:10px; width:max-content; max-width:100%; }
.pager a { border:1px solid var(--line); border-radius:9px; padding:7px 14px; color:var(--ink); text-decoration:none; font-size:14px; font-weight:600; background:var(--panel); transition:background .15s,border-color .15s,transform .15s; }
.pager .previous { grid-area:1 / 1; }
.pager .next { grid-area:1 / 3; color:#1a1407; background:linear-gradient(180deg,#f6c46a,var(--gold)); border-color:transparent; font-weight:700; }
.page-position { grid-area:1 / 2; white-space:nowrap; text-align:center; color:var(--faint); font-size:13px; font-weight:600; font-variant-numeric:tabular-nums; }
.pager a:hover { background:var(--soft); border-color:var(--muted); }
.pager .next:hover { background:linear-gradient(180deg,#f3dca6,#e8c985); transform:translateY(-1px); }
.cover-pager { margin:0 0 14px auto; }
.pager-bottom { margin:28px auto 22px; }
.credits { margin:22px 0 30px; border-top:1px solid var(--line); padding-top:14px; color:var(--faint); font-size:12px; }
.credits p { margin:3px 0; }
.season-chart { margin:0 0 16px; }
.chart-layout { display:grid; grid-template-columns:minmax(0,1fr) minmax(220px,300px); gap:22px; align-items:start; }
.chart-plots { display:grid; gap:12px; min-width:0; }
.chart-plot { margin:0; padding:12px 12px 6px; border:1px solid var(--hair); border-radius:10px; background:var(--soft); }
.chart-plot figcaption { margin:0 4px 4px; color:var(--muted); font-size:12.5px; font-weight:700; letter-spacing:.03em; }
.chart-svg { display:block; width:100%; height:auto; overflow:visible; }
.chart-svg .grid { stroke:rgba(255,255,255,.07); stroke-width:1; }
.chart-svg .axis { fill:var(--faint); font-size:11px; font-weight:600; font-variant-numeric:tabular-nums; }
.position-line { fill:none; stroke:var(--gold); stroke-width:2.4; stroke-linejoin:round; stroke-linecap:round; filter:drop-shadow(0 3px 6px rgba(var(--acc-rgb),.35)); }
.points-line { fill:none; stroke:var(--gold); stroke-width:2.2; stroke-linejoin:round; }
.points-area { stroke:none; }
.chart-svg .dot { stroke:#11151a; stroke-width:1.6; }
.chart-svg .dot.w,.chart-svg .strip.w,.chart-legend .key-w { fill:var(--gain); background:var(--gain); }
.chart-svg .dot.d,.chart-svg .strip.d,.chart-legend .key-d { fill:#8b97a5; background:#8b97a5; }
.chart-svg .dot.l,.chart-svg .strip.l,.chart-legend .key-l { fill:var(--cost); background:var(--cost); }
.chart-svg .dot:hover { stroke:var(--ink); }
.chart-side .facts { margin-top:0; }
.chart-side .facts>div { grid-template-columns:minmax(0,1fr); gap:2px; padding:10px 4px; }
.chart-side .facts dd { text-align:left; font-size:19px; font-weight:800; }
.chart-legend { display:flex; flex-wrap:wrap; align-items:center; gap:6px 8px; margin:12px 4px 4px; color:var(--muted); font-size:13px; }
.chart-legend span { width:12px; height:12px; border-radius:3px; margin-left:6px; }
.chart-legend span:first-child { margin-left:0; }
.timeline { position:relative; list-style:none; margin:0; padding:0 0 0 4px; }
.timeline::before { content:''; position:absolute; left:139px; top:8px; bottom:8px; width:2px; border-radius:1px; background:linear-gradient(180deg,var(--gold),rgba(var(--acc-rgb),.08)); }
.timeline li { margin:0; }
.timeline-month { position:relative; margin:16px 0 6px !important; padding-left:162px; color:var(--gold); font-size:13px; font-weight:800; letter-spacing:.08em; }
.timeline-month:first-child { margin-top:0 !important; }
.timeline-event { position:relative; display:grid; grid-template-columns:124px minmax(0,1fr); gap:38px; align-items:center; padding:3px 0; }
.timeline-event time { color:var(--muted); font-size:12.5px; white-space:nowrap; font-weight:600; text-align:right; font-variant-numeric:tabular-nums; }
.timeline-event::before { content:''; position:absolute; left:129px; top:calc(50% - 6px); width:12px; height:12px; border-radius:50%; background:var(--panel); border:2.5px solid var(--tone,var(--muted)); box-shadow:0 0 0 4px var(--panel); }
.timeline-copy { display:flex; flex-wrap:wrap; align-items:baseline; gap:2px 12px; padding:8px 14px; border-radius:10px; background:var(--soft); border:1px solid var(--hair); border-left:3px solid var(--tone,var(--muted)); }
.timeline-copy strong { font-size:15px; font-weight:750; }
.timeline-copy span { color:var(--muted); font-size:13.5px; }
.tone-league { --tone:#8fb3ff; } .tone-win { --tone:var(--gain); } .tone-loss { --tone:var(--cost); }
.tone-trophy { --tone:var(--gold); } .tone-transfer { --tone:#b79cff; } .tone-injury { --tone:#ff9f5a; } .tone-award { --tone:#f2d98f; }
.tone-trophy .timeline-copy { background:linear-gradient(90deg,rgba(var(--acc-rgb),.16),var(--soft) 70%); }
.growth-cards { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr)); gap:12px; margin:10px 0 8px; }
.growth-card { --trend:var(--gain); position:relative; overflow:hidden; padding:16px 16px 12px; border-radius:12px; background:linear-gradient(160deg,color-mix(in srgb,var(--trend) 13%,transparent),var(--soft) 60%); border:1px solid color-mix(in srgb,var(--trend) 30%,transparent); }
.growth-card.falling { --trend:var(--cost); }
.growth-head { display:flex; align-items:center; gap:12px; }
.growth-portrait { width:46px; height:50px; flex:none; }
.growth-who { min-width:0; flex:1; }
.growth-trend { display:inline-block; margin:0 0 3px; padding:1px 8px; border-radius:999px; background:color-mix(in srgb,var(--trend) 20%,transparent); color:var(--trend); font-size:11.5px; font-weight:800; }
.growth-card h4 { margin:0; font-size:17px; line-height:1.3; font-weight:800; }
.growth-age { margin:1px 0 0; color:var(--muted); font-size:12.5px; }
.growth-change { margin:0; color:var(--trend); font-size:26px; font-weight:850; letter-spacing:-.02em; font-variant-numeric:tabular-nums; }
.growth-stats { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; margin:12px 0 0; }
.growth-stats div { padding:7px 8px; border-radius:8px; background:rgba(0,0,0,.22); }
.growth-stats dt { color:var(--muted); font-size:11.5px; }
.growth-stats dd { margin:1px 0 0; font-size:13.5px; font-weight:750; font-variant-numeric:tabular-nums; white-space:nowrap; }
.page-outlook .group:last-child:nth-child(odd) { grid-column:1 / -1; }
.feedback-split > .pane { margin:0 0 16px; }
.chal-list { list-style:none; display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,232px),1fr)); gap:10px; margin:12px 0 6px; padding:0; }
.chal-list .chal-state { font-weight:700; }
.chal-list .chal-done .chal-state { color:#5fd38a; }
.chal-list .chal-missed { opacity:.6; filter:grayscale(.7); }
.chal-list .chal-missed .chal-state { color:#ff7b7b; }
.chal-list .chal-going .chal-state { color:#ffd34d; }
.badges { list-style:none; display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,232px),1fr)); gap:10px; margin:12px 0 6px; padding:0; }
.badge { --medal:#c98a57; display:flex; align-items:center; gap:12px; margin:0; padding:11px 13px; border-radius:12px; background:linear-gradient(135deg,color-mix(in srgb,var(--medal) 16%,transparent),var(--soft) 70%); border:1px solid color-mix(in srgb,var(--medal) 34%,transparent); }
.badge.gold { --medal:#e8c46c; } .badge.silver { --medal:#c4cdd8; } .badge.bronze { --medal:#d39062; }
.badge.legend { --medal:#b58cff; grid-column:span 2; background:linear-gradient(120deg,color-mix(in srgb,#b58cff 26%,transparent),color-mix(in srgb,#5fd0ff 14%,transparent) 55%,var(--soft)); border-color:color-mix(in srgb,#b58cff 55%,transparent); }
.badge.legend .badge-medal { background:radial-gradient(circle at 35% 30%,#fff9,transparent 45%),conic-gradient(from 200deg,#b58cff,#5fd0ff,#ffd77a,#b58cff); color:#1a1030; }
.badge-medal { flex:none; display:grid; place-items:center; width:38px; height:38px; border-radius:50%; color:#1a1407; font-size:18px; background:radial-gradient(circle at 35% 30%,#fff8,transparent 45%),var(--medal); box-shadow:0 0 0 3px color-mix(in srgb,var(--medal) 25%,transparent),0 6px 14px -6px var(--medal); }
.badge div { min-width:0; display:flex; flex-direction:column; }
.badge strong { font-size:14.5px; font-weight:800; line-height:1.3; }
.badge span { color:var(--muted); font-size:12.5px; line-height:1.4; }
.badge em { font-style:normal; color:var(--medal); font-size:11px; font-weight:800; letter-spacing:.06em; }
.badge small { display:flex; align-items:center; gap:6px; color:var(--muted); font-size:10.5px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; }
.badge small i { font-style:normal; letter-spacing:0; text-transform:none; padding:1px 7px; border-radius:99px; font-size:10.5px; }
.badge-new { background:#ffd34d; color:#2a1d00; } .badge-again { background:var(--soft); color:var(--muted); border:1px solid var(--line); }
.badge-next { display:flex !important; align-items:center; gap:8px; margin-top:4px; font-size:11.5px !important; }
.badge-bar { flex:none; display:block; width:64px; height:5px; border-radius:9px; background:color-mix(in srgb,var(--muted) 22%,transparent); overflow:hidden; }
.badge-bar > span { display:block; height:100%; border-radius:9px; background:var(--medal,#8fb4ff); }
.badge-summary { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:14px; margin:10px 0 4px; padding:14px 16px; border-radius:14px; border:1px solid var(--line); background:linear-gradient(120deg,color-mix(in srgb,#e8c46c 12%,transparent),var(--soft) 65%); }
.badge-summary.rank-3,.badge-summary.rank-4 { background:linear-gradient(120deg,color-mix(in srgb,#b58cff 22%,transparent),color-mix(in srgb,#e8c46c 12%,transparent) 50%,var(--soft)); }
.badge-score span { color:var(--muted); font-size:11px; font-weight:800; letter-spacing:.08em; }
.badge-score strong { display:block; font-size:22px; font-weight:900; line-height:1.2; }
.badge-score p { margin:3px 0 0; font-size:13px; } .badge-score .badge-career { color:var(--muted); font-size:12px; }
.badge-tally { display:flex; gap:8px; list-style:none; margin:0; padding:0; }
.badge-tally li { --medal:#d39062; min-width:58px; text-align:center; padding:7px 8px; border-radius:10px; background:color-mix(in srgb,var(--medal) 18%,transparent); border:1px solid color-mix(in srgb,var(--medal) 45%,transparent); }
.badge-tally li.legend { --medal:#b58cff; } .badge-tally li.gold { --medal:#e8c46c; } .badge-tally li.silver { --medal:#c4cdd8; }
.badge-tally li.none { opacity:.38; }
.badge-tally b { display:block; font-size:20px; line-height:1.1; color:var(--medal); } .badge-tally span { font-size:11px; color:var(--muted); font-weight:700; }
.badge-near { margin:8px 0 4px; padding:10px 14px; border-radius:12px; border:1px dashed var(--line); }
.badge-near h4 { margin:0 0 6px; font-size:12px; color:var(--muted); letter-spacing:.06em; }
.badge-near ul { list-style:none; margin:0; padding:0; display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr)); gap:6px 16px; }
.badge-near li { display:flex; align-items:center; gap:10px; font-size:12.5px; } .badge-near li strong { min-width:96px; } .badge-near li > span:last-child { color:var(--muted); }
@media (max-width:620px) { .badge.legend { grid-column:auto; } }
.kit-shirt { width:clamp(22px,calc(var(--pitch-row) - 34px),44px); aspect-ratio:1; flex:none; filter:drop-shadow(0 3px 4px rgba(0,0,0,.5)); font-family:inherit; }
.emblem { position:relative; flex:none; width:58px; height:58px; padding:3px; border-radius:14px; background:linear-gradient(145deg,#e7a978,#8a4f26); box-shadow:0 6px 14px -6px rgba(0,0,0,.7); transition:transform .25s ease; }
.badge.silver .emblem { background:linear-gradient(145deg,#f3f6fa,#8792a1); } .badge.gold .emblem { background:linear-gradient(145deg,#ffe9a3,#c48a1b); }
.badge.legend .emblem { width:64px; height:64px; background:linear-gradient(145deg,#f0d8ff,#7a3fe0 55%,var(--gold)); animation:legendGlow 5s linear infinite; }
.emblem-art { display:block; width:100%; height:100%; border-radius:11px; background:var(--picture) center/cover no-repeat; }
.emblem-medal { position:absolute; left:-7px; top:-7px; width:24px; height:24px; background:var(--picture) center/contain no-repeat; filter:drop-shadow(0 2px 3px rgba(0,0,0,.6)); }
.badge:hover .emblem { transform:rotate(-4deg) scale(1.06); }
.medal-art { width:48px; height:48px; flex:none; filter:drop-shadow(0 6px 10px rgba(0,0,0,.45)); transition:transform .25s ease; }
.badge:hover .medal-art { transform:rotate(-8deg) scale(1.08); }
.badge.legend .medal-art { width:56px; height:56px; animation:legendGlow 5s linear infinite; }
.tally-medal { width:26px; height:26px; margin:0 auto 2px; }
.shirt-icon { display:block; flex:none; fill:#e8c46c; stroke:#3b2a07; stroke-width:1.2; stroke-linejoin:round; filter:drop-shadow(0 3px 4px rgba(0,0,0,.45)); }
.shirt-icon .shirt-trim { fill:none; stroke:#1b2430; stroke-width:1.6; }
.honour-face.art { background-size:cover; }
.honour-face.shirt-icon,.leader-face.shirt-icon,.growth-portrait.shirt-icon { padding:5px; box-sizing:border-box; background-color:var(--soft); border-radius:50%; }
.mvp-portrait.shirt-icon { padding:18px; box-sizing:border-box; background:radial-gradient(circle at 50% 40%,rgba(var(--acc-rgb),.18),transparent 70%); }
.badge,.codex-row li,.badge-near li { position:relative; cursor:help; outline:none; }
.badge:hover,.badge:focus,.badge:focus-within,.codex-row li:hover,.codex-row li:focus,.badge-near li:hover,.badge-near li:focus { z-index:40; }
.badges,.codex,.codex-row,.badge-near,.badge-group { overflow:visible; }
.badge:focus-visible,.codex-row li:focus-visible,.badge-near li:focus-visible { box-shadow:0 0 0 2px var(--gold); }
.badge .badge-pop,.codex-row .badge-pop,.badge-near .badge-pop { display:none; position:absolute; z-index:30; left:0; top:calc(100% + 6px); width:max(240px,100%); max-width:340px; padding:10px 12px; border-radius:10px; background:#0b111b; color:var(--ink); border:1px solid var(--gold); box-shadow:0 14px 30px -12px #000; font-size:12.5px; font-weight:500; line-height:1.5; letter-spacing:0; text-transform:none; white-space:normal; }
.badge-pop b { color:var(--gold); font-weight:800; }
.badge:hover .badge-pop,.badge:focus .badge-pop,.codex-row li:hover .badge-pop,.codex-row li:focus .badge-pop,.badge-near li:hover .badge-pop,.badge-near li:focus .badge-pop { display:block; }
.keywords { display:flex; flex-wrap:wrap; gap:8px; margin:14px 0 6px; }
.keywords span { padding:6px 14px; border-radius:99px; font-size:14px; font-weight:800; color:var(--gold); background:color-mix(in srgb,var(--gold) 12%,transparent); border:1px solid color-mix(in srgb,var(--gold) 40%,transparent); }
.keywords.stamps { gap:12px; margin:12px 0 8px; }
.keywords.stamps span { border-radius:8px; padding:5px 14px; font-size:15px; font-weight:900; letter-spacing:.02em; background:transparent; color:#ff8f80; border:2.5px solid #e5604f; transform:rotate(-4deg); box-shadow:inset 0 0 0 1px rgba(229,96,79,.25); }
.keywords.stamps span:nth-child(2) { color:var(--gold); border-color:var(--gold); transform:rotate(3deg); }
.keywords.stamps span:nth-child(3) { color:#8fe0b6; border-color:#3fbf7f; transform:rotate(-2deg); }
.share-open { position:fixed; right:24px; bottom:86px; z-index:20; padding:11px 18px; border-radius:99px; border:0; background:linear-gradient(180deg,#ffd27a,#e2a234); color:#1a1407; font:inherit; font-size:14.5px; font-weight:800; cursor:pointer; box-shadow:0 12px 26px -12px rgba(0,0,0,.9),0 0 0 3px rgba(var(--acc-rgb),.18); }
.share-open:hover { filter:brightness(1.06); } .share-open:disabled { opacity:.6; cursor:wait; }
.share-modal { position:fixed; inset:0; z-index:60; display:grid; place-items:center; padding:20px; background:rgba(3,6,11,.78); -webkit-backdrop-filter:blur(6px); backdrop-filter:blur(6px); }
.share-inner { display:flex; flex-direction:column; align-items:center; gap:8px; max-height:100%; }
.share-head { display:flex; align-items:center; gap:10px; width:100%; }
.share-head strong { flex:1; font-size:17px; }
.share-head button { padding:8px 16px; border-radius:8px; border:1px solid var(--line); background:var(--soft); color:var(--ink); font:inherit; font-size:14px; font-weight:700; cursor:pointer; }
.share-head .share-save { background:var(--gold); border-color:var(--gold); color:#1a1407; }
.share-hint { margin:0; width:100%; color:var(--muted); font-size:12.5px; }
.share-inner canvas { display:block; max-width:min(560px,92vw); max-height:calc(100vh - 130px); width:auto; height:auto; border-radius:14px; box-shadow:0 30px 60px -30px #000; }
.career-graph { margin:12px 0 6px; padding:14px 14px 8px; border-radius:var(--radius); background:var(--panel); border:1px solid var(--line); }
.career-graph svg { display:block; width:100%; height:auto; }
.career-graph figcaption { color:var(--muted); font-size:12.5px; margin-top:4px; }
.cg-grid { stroke:rgba(255,255,255,.06); stroke-width:1; }
.cg-line { stroke:var(--gold); stroke-width:3; stroke-linecap:round; } .cg-line.moved { stroke-dasharray:6 6; opacity:.7; }
.cg-step circle { fill:#0b111b; stroke:var(--muted); stroke-width:3; } .cg-step.now circle { stroke-width:4; }
.cg-step.champ circle { stroke:var(--gold); fill:var(--gold); } .cg-step.up circle { stroke:var(--gain); } .cg-step.down circle { stroke:var(--cost); } .cg-step.europe circle { stroke:#5aa9ff; }
.cg-step text { text-anchor:middle; fill:var(--muted); font-size:12px; }
.cg-step .cg-pos { fill:var(--ink); font-size:14px; font-weight:800; } .cg-step.champ .cg-pos { fill:var(--gold); }
.cg-step .cg-season { fill:var(--ink); font-size:12.5px; font-weight:700; } .cg-step .cg-club { font-size:11.5px; } .cg-step .cg-division { font-size:10.5px; fill:var(--faint); }
.level-card { display:grid; grid-template-columns:auto minmax(0,1fr); gap:6px 22px; align-items:center; margin:14px 0 8px; padding:18px 22px; border-radius:var(--radius); background:linear-gradient(120deg,rgba(var(--acc-rgb),.10),var(--panel) 55%); border:1px solid rgba(var(--acc-rgb),.35); }
.level-badge { width:92px; height:92px; border-radius:50%; display:grid; place-content:center; text-align:center; background:radial-gradient(circle at 50% 35%,rgba(var(--acc-rgb),.25),rgba(var(--acc-rgb),.06)); box-shadow:inset 0 0 0 4px rgba(var(--acc-rgb),.7); }
.level-badge span { color:var(--muted); font-size:12px; font-weight:800; line-height:1.3; } .level-badge strong { color:var(--gold); font-size:36px; font-weight:900; line-height:1.05; }
.level-title { margin:0; font-size:24px; font-weight:900; display:flex; flex-wrap:wrap; align-items:center; gap:10px; }
.level-title em { font-style:normal; font-size:12.5px; font-weight:800; color:#8cc4ff; padding:3px 11px; border-radius:99px; border:1px solid rgba(90,169,255,.55); background:rgba(90,169,255,.12); }
.level-bar { height:10px; margin:10px 0 6px; border-radius:99px; background:rgba(255,255,255,.08); overflow:hidden; } .level-bar i { display:block; height:100%; border-radius:inherit; background:linear-gradient(90deg,var(--gold-deep),var(--gold)); }
.level-meta { margin:0; display:flex; flex-wrap:wrap; gap:4px 16px; color:var(--muted); font-size:13px; } .level-meta b { color:var(--gold); }
.level-up { margin:8px 0 0; color:var(--gain); font-weight:800; font-size:14.5px; }
.level-parts { grid-column:1/-1; display:flex; flex-wrap:wrap; gap:8px; margin:10px 0 0; } .level-parts div { display:flex; gap:8px; padding:6px 12px; border-radius:99px; background:var(--soft); font-size:13px; } .level-parts dt { color:var(--muted); } .level-parts dd { margin:0; color:var(--gold); font-weight:800; }
.level-ladder { grid-column:1/-1; list-style:none; display:flex; flex-wrap:wrap; gap:6px; margin:10px 0 0; padding:0; } .level-ladder li { padding:4px 10px; border-radius:8px; border:1px dashed var(--line); color:var(--faint); font-size:12px; } .level-ladder li.reached { border-style:solid; border-color:rgba(var(--acc-rgb),.45); color:var(--ink); background:rgba(var(--acc-rgb),.08); }
.level-note { grid-column:1/-1; margin:8px 0 0; }
.level-card.compact { margin-top:16px; }
.season-cards { list-style:none; display:grid; grid-template-columns:repeat(auto-fill,minmax(230px,1fr)); gap:12px; margin:12px 0 6px; padding:0; }
.season-card { --tone:var(--muted); position:relative; padding:14px 16px 12px; border-radius:12px; background:var(--panel); border:1px solid var(--line); border-top:3px solid var(--tone); }
.season-card.champ { --tone:var(--gold); background:linear-gradient(180deg,rgba(var(--acc-rgb),.10),var(--panel) 60%); } .season-card.up { --tone:var(--gain); } .season-card.down { --tone:var(--cost); } .season-card.europe { --tone:#5aa9ff; }
.season-card.now { box-shadow:0 0 0 2px rgba(var(--acc-rgb),.35); }
.season-card p { margin:0; } .sc-head { display:flex; justify-content:space-between; align-items:center; font-size:15px; } .sc-head i { font-style:normal; font-size:11.5px; color:var(--gold); font-weight:800; }
.sc-club { font-weight:800; font-size:15px; margin-top:2px !important; } .sc-club span { display:block; color:var(--muted); font-weight:500; font-size:12.5px; }
.sc-pos { display:flex; align-items:baseline; gap:8px; margin:8px 0 4px !important; } .sc-pos strong { font-size:26px; font-weight:900; color:var(--ink); } .sc-pos span { color:var(--tone); font-weight:800; font-size:13px; }
.sc-trophies { color:var(--gold); font-size:13px; font-weight:700; } .sc-keywords { color:var(--gold); font-size:12.5px; opacity:.85; margin-top:2px !important; }
.season-card dl { margin:8px 0 0; display:grid; gap:2px; } .season-card dl div { display:flex; justify-content:space-between; gap:8px; font-size:12.5px; } .season-card dt { color:var(--muted); } .season-card dd { margin:0; text-align:right; font-weight:700; }
.share-buttons { position:fixed; right:24px; bottom:86px; z-index:20; display:flex; flex-direction:column; align-items:flex-end; gap:8px; }
.share-buttons .share-open { position:static; }
.share-open.share-career { background:linear-gradient(180deg,#8cc4ff,#4f8fe0); color:#06172e; box-shadow:0 12px 26px -12px rgba(0,0,0,.9),0 0 0 3px rgba(90,169,255,.18); }
.replay { margin:10px 0 8px; padding:14px 16px; border-radius:var(--radius); background:var(--panel); border:1px solid var(--line); }
.replay-controls { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-bottom:12px; }
.replay-controls button,.replay-controls select { padding:7px 14px; border-radius:8px; border:1px solid var(--line); background:var(--soft); color:var(--ink); font:inherit; font-size:13.5px; font-weight:700; cursor:pointer; }
.replay-controls .replay-play { background:var(--gold); border-color:var(--gold); color:#1a1407; min-width:84px; }
.replay-slider { flex:1; min-width:160px; accent-color:var(--gold); }
.replay-board { display:grid; grid-template-columns:minmax(0,1.4fr) minmax(0,1fr); gap:12px; margin-bottom:10px; }
.replay-match { padding:10px 14px; border-radius:10px; background:var(--soft); } .replay-round { font-weight:800; color:var(--gold); font-size:13px; margin-right:10px; } .replay-date { color:var(--muted); font-size:12.5px; }
.replay-line { margin:6px 0 0; display:flex; align-items:center; gap:10px; font-size:15px; } .replay-score { font-size:22px; font-weight:900; padding:0 10px; border-radius:8px; } .replay-score.w { color:var(--gain); } .replay-score.d { color:var(--muted); } .replay-score.l { color:var(--cost); }
.replay-events { display:flex; flex-wrap:wrap; gap:6px; margin-top:8px; min-height:26px; } .replay-events span { padding:3px 10px; border-radius:99px; background:rgba(var(--acc-rgb),.14); border:1px solid rgba(var(--acc-rgb),.45); color:var(--gold); font-size:12.5px; font-weight:800; }
.replay-stats { margin:0; display:grid; grid-template-columns:repeat(3,1fr); gap:8px; } .replay-stats div { padding:10px 12px; border-radius:10px; background:var(--soft); } .replay-stats dt { color:var(--muted); font-size:12px; } .replay-stats dd { margin:2px 0 0; font-size:22px; font-weight:900; white-space:nowrap; overflow-wrap:normal; } .replay-stats.two { grid-template-columns:repeat(2,1fr); }
.replay-chart { display:block; width:100%; height:auto; }
.rp-grid { stroke:rgba(255,255,255,.07); } .rp-axis { fill:var(--muted); font-size:11px; text-anchor:end; }
.rp-area { fill:rgba(var(--acc-rgb),.2); } .rp-unit { fill:var(--muted); font-size:11px; font-weight:700; } .rp-tag { fill:var(--gold); font-size:14px; font-weight:900; text-anchor:middle; }
.rp-line { fill:none; stroke:var(--gold); stroke-width:3; stroke-linejoin:round; } .rp-dot { fill:var(--gold); stroke:#0b111b; stroke-width:3; }
.rp-res.w { fill:var(--gain); } .rp-res.d { fill:#6f7a86; } .rp-res.l { fill:var(--cost); }
@media (max-width:720px) { .replay-board { grid-template-columns:1fr; } .level-card { grid-template-columns:1fr; } }
td.tone-urgent,td.tone-soon,td.tone-later { white-space:nowrap; font-weight:700; }
td.tone-urgent { color:#ff685f; } td.tone-soon { color:#ffa241; } td.tone-later { color:var(--ink); }
td.tone-good { color:var(--gain); font-weight:700; } td.tone-bad { color:var(--cost); font-weight:700; } td.tone-even { color:var(--ink); font-weight:700; }
td.tone-urgent::before,td.tone-soon::before,td.tone-later::before { content:''; display:inline-block; width:9px; height:9px; margin-right:7px; vertical-align:1px; border-radius:50%; border:2px solid currentColor; box-sizing:border-box; }
.paper { margin:14px 0 10px; padding:22px 26px 18px; border-radius:6px; background:#f1ead9; color:#1c1a16; font-family:'Noto Serif KR','Nanum Myeongjo','Batang',Georgia,serif; box-shadow:0 20px 40px -24px #000; }
.paper-mast { display:flex; justify-content:space-between; align-items:baseline; gap:12px; padding-bottom:8px; border-bottom:4px double #1c1a16; }
.paper-mast strong { font-size:30px; font-weight:900; letter-spacing:.02em; } .paper-mast span { font-size:12.5px; color:#5a5244; }
.paper-kicker { margin:12px 0 0; color:#9b2c1c; font-weight:800; font-size:13px; letter-spacing:.08em; }
.paper-head { margin:4px 0 6px; font-size:clamp(26px,3.4vw,40px); line-height:1.15; font-weight:900; color:#111; }
.paper-sub { margin:0 0 14px; font-size:15px; color:#3d372d; font-style:italic; border-bottom:1px solid #b9ae95; padding-bottom:10px; }
.paper-grid { display:grid; grid-template-columns:minmax(0,2fr) minmax(0,1fr); gap:22px; }
.paper-main p { margin:0 0 10px; font-size:15px; line-height:1.7; text-align:justify; } .paper-lead::first-letter { float:left; font-size:46px; line-height:.9; font-weight:900; margin:4px 8px 0 0; }
.paper-photo { float:right; width:150px; margin:0 0 10px 16px; } .paper-photo .art { display:block; width:150px; height:150px; background:var(--picture) center/cover no-repeat #d8cfb9; border:1px solid #8d836c; filter:grayscale(.35) contrast(1.05); }
.paper-photo figcaption { font-size:11.5px; color:#5a5244; margin-top:4px; line-height:1.4; }
.paper-quote { clear:both; margin:12px 0 0; padding:10px 16px; border-left:4px solid #9b2c1c; background:rgba(155,44,28,.06); } .paper-quote p { margin:0 !important; font-size:17px !important; font-weight:700; font-style:italic; } .paper-quote cite { display:block; margin-top:4px; font-size:12.5px; color:#5a5244; font-style:normal; }
.paper-side { border-left:1px solid #b9ae95; padding-left:18px; } .paper-side h4 { margin:0 0 6px; font-size:13px; letter-spacing:.08em; color:#9b2c1c; border-bottom:2px solid #1c1a16; padding-bottom:4px; }
.paper-side ul { margin:0 0 16px; padding-left:18px; font-size:14px; line-height:1.6; } .paper-side dl { margin:0; } .paper-side dl div { display:flex; justify-content:space-between; border-bottom:1px dotted #b9ae95; padding:4px 0; font-size:14px; } .paper-side dd { margin:0; font-weight:800; }
.paper-foot { margin-top:14px; padding-top:8px; border-top:1px solid #b9ae95; font-size:12.5px; color:#5a5244; }
@media (max-width:720px) { .paper-grid { grid-template-columns:1fr; } .paper-side { border-left:0; padding-left:0; } }
.awards { display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:10px; margin:10px 0 6px; }
.award { border-radius:12px; border:1px solid rgba(var(--acc-rgb),.4); background:linear-gradient(135deg,rgba(var(--acc-rgb),.12),var(--panel) 60%); overflow:hidden; }
.award summary { list-style:none; display:flex; align-items:center; gap:10px; padding:12px 14px; cursor:pointer; } .award summary::-webkit-details-marker { display:none; }
.award-icon { font-size:24px; } .award summary b { flex:1; font-size:15px; } .award summary i { font-style:normal; font-size:12px; color:var(--gold); font-weight:800; padding:3px 10px; border-radius:99px; border:1px dashed rgba(var(--acc-rgb),.6); }
.award[open] summary i { display:none; }
.award-winner { display:flex; align-items:center; gap:12px; padding:4px 14px 14px; animation:award-pop .45s ease both; }
.award-winner .award-face { width:48px; height:48px; flex:none; border-radius:50%; background:var(--picture) center/cover no-repeat var(--soft); box-shadow:0 0 0 2px var(--gold); }
.award-winner div { display:flex; flex-direction:column; } .award-winner strong { font-size:17px; font-weight:900; color:var(--gold); } .award-winner span { color:var(--muted); font-size:13px; }
@keyframes award-pop { from { opacity:0; transform:scale(.9) translateY(6px); } to { opacity:1; transform:none; } }
.style-card { margin:12px 0 8px; padding:18px 20px; border-radius:var(--radius); background:var(--panel); border:1px solid var(--line); }
.style-code { display:flex; gap:6px; } .style-code span { width:44px; height:52px; display:grid; place-items:center; border-radius:10px; background:linear-gradient(180deg,#ffd27a,#e2a234); color:#1a1407; font-size:28px; font-weight:900; }
.style-name { margin:10px 0 2px; font-size:22px; font-weight:900; } .style-summary { margin:0 0 12px; color:var(--muted); font-size:14px; }
.style-axes { list-style:none; margin:0; padding:0; display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:10px 18px; }
.style-ends { display:flex; justify-content:space-between; font-size:13px; color:var(--faint); font-weight:700; } .style-ends .win { color:var(--gold); }
.style-track { position:relative; height:8px; margin:5px 0 4px; border-radius:99px; background:linear-gradient(90deg,rgba(var(--acc-rgb),.35),rgba(90,169,255,.35)); } .style-track i { position:absolute; top:-4px; width:16px; height:16px; margin-left:-8px; border-radius:50%; background:var(--ink); box-shadow:0 0 0 3px #0b111b; }
.style-axes p { margin:0; font-size:12.5px; color:var(--muted); }
.style-history { margin:12px 0 0; display:flex; flex-wrap:wrap; gap:6px 12px; font-size:12.5px; color:var(--muted); } .style-history em { font-style:normal; color:var(--gold); font-weight:800; }
.ai-box { margin:16px 0 8px; padding:16px 18px; border-radius:var(--radius); border:1px dashed var(--gold); background:linear-gradient(135deg,rgba(var(--acc-rgb),.08),var(--panel) 60%); }
.ai-box h3 { margin:0 0 6px; } .ai-box > p { margin:0 0 10px; color:var(--muted); font-size:13.5px; }
.ai-box ol { margin:0; padding-left:20px; display:grid; gap:10px; } .ai-box li b { font-size:14px; }
.ai-box button { padding:7px 14px; border-radius:8px; border:1px solid var(--line); background:var(--soft); color:var(--ink); font:inherit; font-size:13.5px; font-weight:800; cursor:pointer; }
.ai-box .ai-apply { background:var(--gold); border-color:var(--gold); color:#1a1407; }
.ai-answer { display:block; width:100%; box-sizing:border-box; margin:6px 0; padding:8px 10px; border-radius:8px; border:1px solid var(--line); background:#0b111b; color:var(--ink); font:13px/1.5 ui-monospace,Consolas,monospace; resize:vertical; }
.ai-actions { display:flex; flex-wrap:wrap; align-items:center; gap:8px; } .ai-status { font-size:13px; font-weight:800; color:var(--gold); }
.rivalfans { margin:16px 0 8px; padding:14px 16px; border-radius:var(--radius); background:linear-gradient(135deg,rgba(127,179,255,.08),var(--panel) 60%); border:1px solid var(--line); }
.rivalfans h4 { margin:0 0 10px; font-size:15px; } .rivalfans ul { list-style:none; margin:0; padding:0; display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:10px; }
.rivalfans li { display:flex; gap:10px; padding:10px 12px; border-radius:12px; background:var(--soft); } .rivalfans li p { margin:0; font-size:12.5px; } .rivalfans li i { font-style:normal; margin-left:6px; font-size:11px; padding:1px 7px; border-radius:99px; background:rgba(127,179,255,.15); color:#9cc4ff; }
.rf-text { margin-top:3px !important; font-size:14px !important; line-height:1.55; word-break:keep-all; }
.docu { margin:14px 0 8px; display:grid; grid-template-columns:minmax(220px,300px) minmax(0,1fr); gap:16px; align-items:start; }
.docu-poster { aspect-ratio:2/3; display:flex; flex-direction:column; justify-content:flex-end; padding:22px 18px; border-radius:14px; color:#fff; background:linear-gradient(180deg,rgba(0,0,0,0) 20%,rgba(0,0,0,.85) 85%),radial-gradient(circle at 30% 20%,#b8121b,#3a0508 70%); box-shadow:0 24px 40px -20px #000; }
.docu-kicker { font-size:11px; font-weight:900; letter-spacing:.2em; color:#ff4a54; } .docu-poster h3 { margin:6px 0 8px; font:900 30px/1.15 'Noto Serif KR',Georgia,serif; word-break:keep-all; } .docu-poster p { margin:0 0 8px; font-size:13.5px; color:#e8d8d8; } .docu-poster em { font-style:normal; font-size:12px; color:#bbb; }
.docu-eps { list-style:none; margin:0; padding:0; display:grid; gap:8px; } .docu-eps li { display:flex; gap:12px; padding:12px 14px; border-radius:12px; background:var(--panel); border:1px solid var(--line); }
.docu-eps b { flex:0 0 32px; height:32px; display:grid; place-items:center; border-radius:8px; background:#b8121b; color:#fff; font-weight:900; } .docu-eps strong { font-size:15px; } .docu-eps p { margin:2px 0 0; color:var(--muted); font-size:13px; line-height:1.55; }
.docu > .note { grid-column:1/-1; }
@media (max-width:720px) { .docu { grid-template-columns:1fr; } .docu-poster { aspect-ratio:auto; min-height:260px; } }
.ai-corner { margin:18px 0 8px; display:grid; gap:16px; }
.presser { border-radius:var(--radius); background:var(--panel); border:1px solid var(--line); overflow:hidden; }
.presser-head { padding:16px 20px 12px; background:linear-gradient(120deg,rgba(127,179,255,.12),transparent 70%); border-bottom:1px solid var(--line); }
.presser-tag { font-size:11px; font-weight:900; letter-spacing:.16em; color:#7fb3ff; } .presser-head h3 { margin:4px 0 2px; font-size:19px; } .presser-head p { margin:0; font-size:12.5px; color:var(--muted); }
.presser-list { list-style:none; margin:0; padding:16px 20px; display:grid; gap:18px; }
.pq, .pa { display:flex; gap:10px; align-items:flex-start; } .pa { justify-content:flex-end; margin-top:8px; }
.pq-avatar { flex:0 0 38px; height:38px; display:grid; place-items:center; border-radius:50%; font-weight:900; font-size:15px; color:#fff; background:hsl(var(--h) 55% 42%); box-shadow:inset 0 0 0 2px rgba(255,255,255,.15); }
.pq-body { max-width:78%; padding:10px 14px; border-radius:4px 14px 14px 14px; background:var(--soft); }
.pq-who { margin:0 0 3px; display:flex; gap:8px; align-items:baseline; font-size:12.5px; } .pq-who span { color:var(--muted); font-size:11.5px; }
.pq-text { margin:0; font-size:14.5px; line-height:1.6; word-break:keep-all; }
.pa-body { max-width:78%; padding:10px 14px; border-radius:14px 4px 14px 14px; background:linear-gradient(135deg,rgba(var(--acc-rgb),.16),rgba(var(--acc-rgb),.06)); border:1px solid rgba(var(--acc-rgb),.35); }
.pa-who { margin:0 0 3px; font-size:12.5px; font-weight:900; color:var(--gold); text-align:right; } .pa-text { margin:0; font-size:15px; line-height:1.65; word-break:keep-all; }
.pa-avatar { flex:0 0 40px; width:40px; height:40px; border-radius:50%; background:var(--picture) center/contain no-repeat #fff1; display:grid; place-items:center; } .pa-blank { background:var(--soft); }
.col { padding:28px 34px 26px; border-radius:var(--radius); background:#f4efe4; color:#1d1a14; box-shadow:0 18px 40px -24px #000; }
.col-kicker { margin:0; font-size:11.5px; font-weight:900; letter-spacing:.18em; color:#9b2c1c; }
.col-title { color:#1d1a14; margin:8px 0 12px; font:900 28px/1.3 'Noto Serif KR','Nanum Myeongjo',Georgia,serif; letter-spacing:-.01em; word-break:keep-all; }
.col-byline { display:flex; align-items:center; gap:10px; margin:0 0 18px; padding-bottom:14px; border-bottom:1px solid #d6ccb6; font-size:13.5px; } .col-byline b { color:#1d1a14; } .col-byline span:last-child { color:#6b6254; } .col p, .col blockquote { color:inherit; } .col-byline .pq-avatar { flex-basis:32px; height:32px; font-size:13px; }
.col-body { font:16.5px/1.9 'Noto Serif KR','Nanum Myeongjo',Georgia,serif; columns:2 320px; column-gap:34px; }
.col-body p { margin:0 0 14px; word-break:keep-all; } .col-body p:first-child::first-letter { float:left; font-size:3.2em; line-height:.9; font-weight:900; margin:4px 8px 0 0; color:#9b2c1c; }
.col-pull { break-inside:avoid; margin:6px 0 18px; padding:10px 0 10px 16px; border-left:4px solid #9b2c1c; font-size:19px; font-weight:800; line-height:1.55; color:#3a2a1a; }
@media (max-width:720px) { .col { padding:20px; } .col-body { columns:1; } .pq-body, .pa-body { max-width:100%; } }
.fans { margin:6px 0; } .fans-top { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.3fr); gap:12px; }
.fans-mood { padding:16px 18px; border-radius:var(--radius); background:var(--panel); border:1px solid var(--line); display:grid; gap:4px; }
.fans-mood span { font-size:12.5px; color:var(--muted); font-weight:800; } .fans-mood strong { font-size:26px; font-weight:900; } .fans-mood em { font-style:normal; font-size:13px; color:var(--muted); }
.fans-gauge { height:10px; border-radius:99px; background:var(--soft); overflow:hidden; } .fans-gauge i { display:block; height:100%; border-radius:99px; background:var(--gold); }
.fans-mood.lv3 .fans-gauge i, .fans-mood.lv4 .fans-gauge i { background:var(--gain); } .fans-mood.lv0 .fans-gauge i, .fans-mood.lv1 .fans-gauge i { background:var(--cost); }
.fans-mood.lv4, .fans-mood.lv3 { border-color:rgba(76,201,140,.45); } .fans-mood.lv0, .fans-mood.lv1 { border-color:rgba(224,90,90,.5); }
.fans-trend { padding:14px 16px; border-radius:var(--radius); background:var(--panel); border:1px solid var(--line); } .fans-trend span { font-size:12.5px; color:var(--muted); font-weight:800; }
.fans-trend ol { list-style:none; margin:8px 0 0; padding:0; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:4px 14px; }
.fans-trend li { font-size:14px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } .fans-trend li b { display:inline-block; width:20px; color:var(--gold); }
.fans-feed-title { margin:16px 0 8px; font-size:15px; }
.fans-feed { list-style:none; margin:0; padding:0; display:grid; gap:8px; }
.fan-post { display:flex; gap:12px; padding:12px 14px; border-radius:12px; background:var(--panel); border:1px solid var(--line); border-left:3px solid #6f7a86; }
.fan-post.tpos { border-left-color:var(--gain); } .fan-post.tneg { border-left-color:var(--cost); }
.fan-avatar { flex:0 0 40px; height:40px; display:grid; place-items:center; font-size:22px; border-radius:50%; background:var(--soft); }
.fan-body { min-width:0; flex:1; } .fan-head { margin:0; display:flex; align-items:center; gap:8px; font-size:13px; } .fan-head span { color:var(--faint); font-size:12px; }
.fan-persona { font-style:normal; font-size:11px; font-weight:800; padding:1px 8px; border-radius:99px; background:var(--soft); color:var(--muted); border:1px solid var(--line); white-space:nowrap; }
.fan-persona.p-hooligan { color:#ff7a6b; border-color:rgba(255,122,107,.5); background:rgba(255,122,107,.12); } .fan-persona.p-onepick { color:#ffd27a; border-color:rgba(255,210,122,.5); background:rgba(255,210,122,.1); }
.fan-persona.p-analyst { color:#7fb3ff; border-color:rgba(127,179,255,.45); } .fan-persona.p-oldfan { color:#d9c4a0; } .fan-persona.p-transfer { color:#4cc98c; border-color:rgba(76,201,140,.45); }
.fan-persona.p-joker { color:#d79bff; border-color:rgba(215,155,255,.45); } .fan-persona.p-youth { color:#8be0a4; } .fan-persona.p-optimist { color:#ffe38a; } .fan-persona.p-pessimist { color:#9aa3ae; }
.fan-head em { font-style:normal; font-size:11px; font-weight:900; padding:1px 8px; border-radius:99px; background:rgba(240,98,98,.18); color:#ff8a7a; }
.fan-text { margin:4px 0 4px; font-size:15px; line-height:1.55; overflow-wrap:break-word; word-break:keep-all; } .fan-meta { margin:0; font-size:12px; color:var(--muted); }
.fan-replies { list-style:none; margin:8px 0 0; padding:8px 10px; border-radius:8px; background:rgba(0,0,0,.18); display:grid; gap:4px; font-size:13px; } .fan-replies b { color:var(--muted); margin-right:4px; } .fan-replies li { margin:0; padding:1px 0; line-height:1.45; }
@media (max-width:720px) { .fans-top { grid-template-columns:1fr; } }
.style-compat { margin-top:14px; display:grid; grid-template-columns:auto 1fr auto; gap:4px 12px; align-items:center; padding:12px 14px; border-radius:12px; background:rgba(255,120,170,.08); border:1px solid rgba(255,120,170,.3); }
.style-compat span { font-size:13px; font-weight:800; } .style-compat strong { font-size:20px; color:#ff8fb8; } .style-compat p { grid-column:1/-1; margin:0; color:var(--muted); font-size:13px; }
.compat-meter { height:8px; border-radius:99px; background:var(--soft); overflow:hidden; } .compat-meter i { display:block; height:100%; background:linear-gradient(90deg,#ff8fb8,#ffb36b); }
.derby { border-radius:var(--radius); overflow:hidden; border:1px solid var(--line); background:var(--panel); margin:8px 0; }
.derby header { padding:16px 20px; background:linear-gradient(120deg,rgba(240,98,98,.22),rgba(127,179,255,.14)); } .derby header span { font-size:11px; font-weight:900; letter-spacing:.18em; color:#ff8a7a; }
.derby header h3 { margin:2px 0; font-size:24px; } .derby header p { margin:0; color:var(--muted); font-size:13px; } .derby header em { display:inline-block; margin-top:6px; font-style:normal; font-weight:800; font-size:13px; padding:2px 10px; border-radius:99px; background:rgba(0,0,0,.25); }
.derby-all { padding:14px 20px 4px; } .derby-all p { margin:0 0 6px; font-size:12.5px; color:var(--muted); font-weight:800; } .derby-all small { color:var(--muted); font-size:12px; }
.derby-bar { display:flex; height:22px; border-radius:8px; overflow:hidden; margin-bottom:4px; } .derby-bar i { display:grid; place-items:center; font-style:normal; font-size:12px; font-weight:900; color:#0b111b; min-width:0; }
.derby-bar .w { background:var(--gain); } .derby-bar .d { background:#8a94a3; } .derby-bar .l { background:var(--cost); }
.derby-games { list-style:none; margin:0; padding:10px 20px 16px; display:flex; flex-wrap:wrap; gap:8px; }
.derby-games li { display:grid; padding:8px 12px; border-radius:10px; background:var(--soft); border-left:3px solid #8a94a3; min-width:120px; } .derby-games li.w { border-color:var(--gain); } .derby-games li.l { border-color:var(--cost); }
.derby-games b { font-size:20px; } .derby-games span { font-size:12px; color:var(--muted); } .derby-games small { font-size:11px; color:var(--faint); }
.stocks { margin:8px 0; padding:10px 14px; border-radius:var(--radius); background:#0b111b; border:1px solid var(--line); font-variant-numeric:tabular-nums; }
.stock-head, .stock { display:grid; grid-template-columns:minmax(0,2fr) 1fr 1fr 90px; gap:10px; align-items:center; padding:8px 4px; }
.stock-head span { font-size:11.5px; color:var(--muted); font-weight:800; text-align:right; } .stock { border-top:1px solid rgba(255,255,255,.05); } .stock > span { text-align:right; font-size:13.5px; color:var(--muted); }
.stock-name { display:flex; align-items:center; gap:8px; min-width:0; } .stock-name b { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } .stock-name em { font-style:normal; font-size:11px; color:var(--faint); white-space:nowrap; }
.stock-face { flex:0 0 30px; width:30px; height:30px; border-radius:50%; background:var(--picture) center/cover no-repeat var(--soft); } svg.stock-face { padding:5px; box-sizing:border-box; fill:var(--muted); }
.stock strong { text-align:right; font-size:15px; } .stock.up strong { color:#ff5d5d; } .stock.down strong { color:#4d9dff; } .stock.flat strong { color:var(--muted); }
.months { display:grid; grid-template-columns:repeat(auto-fill,minmax(130px,1fr)); gap:10px; margin:8px 0; }
.month { display:grid; justify-items:center; gap:1px; padding:12px 8px; border-radius:12px; background:var(--panel); border:1px solid var(--line); text-align:center; }
.month-name { font-size:13px; font-weight:800; color:var(--muted); } .month strong { font-size:34px; font-weight:900; line-height:1.1; } .month p { margin:0; font-size:13px; font-weight:700; } .month small { font-size:12px; color:var(--muted); } .month em { font-style:normal; font-size:11px; color:var(--faint); }
.month.g-a strong { color:var(--gain); } .month.g-b strong { color:#7fb3ff; } .month.g-c strong { color:var(--gold); } .month.g-f strong { color:var(--cost); }
.road { overflow-x:auto; padding:10px 2px 6px; } .road ol { list-style:none; margin:0; padding:0 0 0 4px; display:flex; gap:0; min-width:max-content; }
.road li { position:relative; display:grid; justify-items:center; gap:2px; width:132px; padding:26px 6px 0; text-align:center; }
.road li::before { content:''; position:absolute; top:12px; left:0; right:0; height:3px; background:var(--line); } .road li:first-child::before { left:50%; } .road li:last-child::before { right:50%; }
.road-dot { position:absolute; top:5px; width:17px; height:17px; border-radius:50%; background:var(--soft); border:3px solid #7a8698; z-index:1; }
.road li.z-champion .road-dot { background:var(--gold); border-color:#fff3; } .road li.z-up .road-dot, .road li.z-europe .road-dot { background:var(--gain); } .road li.z-down .road-dot { background:var(--cost); }
.road li.now .road-dot { box-shadow:0 0 0 5px rgba(var(--acc-rgb),.3); border-color:var(--gold); } .road li.moved::after { content:'✈'; position:absolute; top:-4px; left:-6px; font-size:12px; color:var(--muted); }
.road b { font-size:11.5px; color:var(--muted); } .road strong { font-size:13px; line-height:1.3; word-break:keep-all; } .road em { font-style:normal; font-size:12px; color:var(--gold); } .road-cups { margin:2px 0 0; font-size:14px; letter-spacing:-2px; }
.album { margin:8px 0; padding:18px; border-radius:var(--radius); background:#efe9dc; color:#1d1a14; } .album-sub { margin:0 0 12px; font:700 13px Georgia,'Noto Serif KR',serif; color:#6b6254; letter-spacing:.06em; }
.album-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(120px,1fr)); gap:14px; }
.album-card { margin:0; padding:8px 8px 10px; background:#fff; box-shadow:0 8px 16px -10px rgba(0,0,0,.5); transform:rotate(-1deg); text-align:center; } .album-card:nth-child(even) { transform:rotate(1.2deg); }
.album-photo { aspect-ratio:1; background:#d9d2c3; display:grid; place-items:center; overflow:hidden; } .album-face { width:100%; height:100%; background:var(--picture) center/cover no-repeat; filter:saturate(.9); } svg.album-face { width:60%; height:60%; fill:#9b917e; }
.album-card figcaption { display:grid; gap:1px; margin-top:6px; } .album-card b { font-size:13px; color:#1d1a14; } .album-card span { font-size:11px; color:#6b6254; } .album-card em { font:italic 11px Georgia,serif; color:#9b2c1c; }
.album-card.now { outline:2px solid var(--gold); }
.mvpv { margin:8px 0; } .mvpv-toggle { position:absolute; opacity:0; pointer-events:none; }
.mvpv-btn { display:inline-block; margin:0 0 12px; padding:8px 16px; border-radius:10px; background:var(--gold); color:#1a1407; font-weight:900; font-size:14px; cursor:pointer; }
.mvpv-toggle:checked + .mvpv-btn { background:var(--soft); color:var(--muted); }
.mvpv-cards { display:flex; justify-content:center; align-items:flex-end; gap:14px; flex-wrap:wrap; }
.mvpv-card { position:relative; display:grid; justify-items:center; gap:3px; width:200px; padding:16px 12px 14px; border-radius:16px; background:var(--panel); border:1px solid var(--line); text-align:center; transition:transform .4s ease, border-color .4s; }
.mvpv-card.win { padding-top:26px; }
.mvpv-face { display:block; width:76px; height:76px; border-radius:50%; background:var(--picture) center/cover no-repeat var(--soft); }
svg.mvpv-face { padding:14px; box-sizing:border-box; fill:var(--muted); }
.mvpv-card em { font-style:normal; font-size:11.5px; color:var(--gold); font-weight:800; } .mvpv-card strong { font-size:15.5px; } .mvpv-card small { font-size:12px; color:var(--muted); }
.mvpv-share { width:100%; display:flex; align-items:center; gap:8px; margin-top:6px; opacity:.25; filter:blur(4px); transition:opacity .5s, filter .5s; }
.mvpv-share i { flex:1; height:8px; border-radius:99px; background:var(--soft); overflow:hidden; } .mvpv-share i span { display:block; height:100%; background:var(--gold); transform:scaleX(0); transform-origin:left; transition:transform 1.2s cubic-bezier(.2,.8,.2,1) .2s; }
.mvpv-share b { font-size:16px; min-width:42px; text-align:right; }
.mvpv-crown { position:absolute; top:-12px; left:50%; transform:translate(-50%,6px); padding:2px 10px; border-radius:99px; background:var(--gold); color:#1a1407; font-size:12px; font-weight:900; opacity:0; transition:opacity .4s .9s, transform .4s .9s; white-space:nowrap; }
.mvpv-toggle:checked ~ .mvpv-cards .mvpv-share { opacity:1; filter:none; } .mvpv-toggle:checked ~ .mvpv-cards .mvpv-share i span { transform:scaleX(1); }
.mvpv-toggle:checked ~ .mvpv-cards .win { transform:translateY(-10px); border-color:var(--gold); box-shadow:0 18px 34px -18px rgba(var(--acc-rgb),.6); } .mvpv-toggle:checked ~ .mvpv-cards .win .mvpv-crown { opacity:1; transform:translate(-50%,0); }
.bigm { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:12px; margin:8px 0; }
.bigm-card { padding:16px 18px; border-radius:var(--radius); border:1px solid var(--line); background:linear-gradient(135deg,rgba(76,201,140,.14),var(--panel) 60%); }
.bigm-card.loss { background:linear-gradient(135deg,rgba(240,98,98,.16),var(--panel) 60%); }
.bigm-label { margin:0 0 6px; font-size:13px; font-weight:900; color:var(--gain); } .bigm-card.loss .bigm-label { color:var(--cost); }
.bigm-score { display:flex; align-items:baseline; gap:12px; } .bigm-score b { font-size:36px; font-weight:900; line-height:1; } .bigm-score span { font-size:18px; font-weight:800; }
.bigm-meta { margin:6px 0 8px; color:var(--muted); font-size:12.5px; }
.bigm-card ul { list-style:none; margin:0; padding:0; display:flex; flex-wrap:wrap; gap:6px; } .bigm-card li { padding:3px 10px; border-radius:99px; background:rgba(0,0,0,.22); font-size:12px; font-weight:700; }
.conq { margin:8px 0; padding:16px 18px; border-radius:var(--radius); background:var(--panel); border:1px solid var(--line); }
.conq-head { display:flex; flex-wrap:wrap; align-items:baseline; gap:6px 14px; } .conq-head strong { font-size:22px; font-weight:900; } .conq-head span { color:var(--muted); font-size:13.5px; }
.conq-meter { flex-basis:100%; height:9px; border-radius:99px; background:var(--soft); overflow:hidden; } .conq-meter span { display:block; height:100%; background:linear-gradient(90deg,#c48a1b,var(--gold)); }
.conq-flags { list-style:none; margin:14px 0 4px; padding:0; display:grid; grid-template-columns:repeat(auto-fill,minmax(92px,1fr)); gap:8px; }
.conq-flags li { display:grid; justify-items:center; gap:1px; padding:6px 4px; border-radius:10px; background:var(--soft); text-align:center; }
.conq-flags svg { width:34px; height:40px; } .conq-flags .pole { fill:#9aa3ae; } .conq-flags .cloth { fill:#3a4558; }
.conq-flags .w .cloth { fill:var(--gold); } .conq-flags .d .cloth { fill:#7b8796; } .conq-flags .l .cloth { fill:#b8454a; }
.conq-flags .none { opacity:.45; } .conq-flags .none .cloth { fill:none; stroke:#7b8796; stroke-dasharray:3 2; }
.conq-flags b { font-size:11.5px; line-height:1.25; overflow-wrap:normal; word-break:keep-all; } .conq-flags small { font-size:11px; color:var(--muted); }
.season-pick { position:relative; margin-left:auto; } .season-pick summary { list-style:none; cursor:pointer; user-select:none; } .season-pick summary::-webkit-details-marker { display:none; }
.season-pick[open] summary { border-color:var(--gold); color:var(--gold); }
.season-menu { position:absolute; right:0; top:calc(100% + 8px); z-index:60; min-width:200px; max-height:60vh; overflow:auto; padding:8px; border-radius:12px; background:#0b111b; border:1px solid var(--gold); box-shadow:0 18px 40px -16px #000; display:grid; gap:2px; }
.season-menu p { margin:2px 8px 6px; font-size:11.5px; color:var(--muted); font-weight:800; }
.season-menu a, .season-menu .current { display:block; padding:7px 10px; border-radius:8px; font-size:13.5px; color:var(--ink); text-decoration:none; white-space:nowrap; }
.season-menu a:hover { background:var(--soft); color:var(--gold); } .season-menu .current { color:#1a1407; background:var(--gold); font-weight:800; }
.glance { margin:14px 0 10px; } .glance > h3 { margin:0 0 10px; font-size:16px; }
.glance-room { display:block; position:relative; margin-bottom:12px; padding:14px 18px 0; border-radius:var(--radius); text-decoration:none; color:#f6e7c8; overflow:hidden;
  background:radial-gradient(500px 160px at 50% 0,rgba(255,214,140,.22),transparent 70%),repeating-linear-gradient(90deg,#3a2716 0 118px,#33220f 118px 122px); border:1px solid rgba(var(--acc-rgb),.35); }
.glance-room:hover { border-color:var(--gold); }
.glance-room-head { display:flex; align-items:center; gap:10px; } .glance-room-head .troom-crest { width:34px; height:34px; }
.glance-room-head span { font-size:12px; letter-spacing:.18em; color:#e8c37c; font-weight:800; } .glance-room-head strong { font-size:28px; line-height:1.2; color:#ffd27a; } .glance-room-head em { font-style:normal; font-size:13px; color:#d9c4a0; }
.glance-room-head b, .glance-go { margin-left:auto; font-size:12.5px; color:var(--gold); white-space:nowrap; }
.glance-cups { display:flex; align-items:flex-end; justify-content:center; gap:14px; flex-wrap:wrap; padding:10px 0 0; min-height:96px; }
.glance-cups figure { margin:0; display:grid; justify-items:center; } .glance-cups figure > svg { height:70px; width:auto; max-width:64px; filter:drop-shadow(0 8px 10px rgba(0,0,0,.6)); } .glance-cups .trophy-display { --trophy-height:104px; width:88px; filter:drop-shadow(0 0 14px rgba(255,220,150,.35)); }
.glance-cups figcaption { font-size:10.5px; color:#e8d6b4; margin-top:2px; }
.glance-cups figure.new > svg, .glance-cups figure.new .trophy-art { filter:drop-shadow(0 0 12px rgba(242,178,51,.75)) drop-shadow(0 8px 10px rgba(0,0,0,.6)); }
.glance-cups figure.new { background:radial-gradient(circle at 50% 42%,rgba(242,178,51,.42),transparent 68%); border-radius:12px; padding:2px 8px; }
.glance-cups figure.new figcaption { color:#ffd27a; font-weight:800; font-size:11.5px; }
.glance-room .troom-ledge { margin:2px -18px 0; }
.glance-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(230px,1fr)); gap:10px; }
.glance-card { display:flex; align-items:center; gap:12px; padding:12px 14px; border-radius:12px; background:var(--panel); border:1px solid var(--line); color:var(--ink); text-decoration:none; min-width:0; transition:border-color .15s, transform .15s; }
.glance-card:hover { border-color:var(--gold); transform:translateY(-2px); }
.glance-icon { flex:0 0 44px; height:44px; display:grid; place-items:center; font-size:24px; border-radius:12px; background:var(--soft); }
.glance-face { flex:0 0 44px; width:44px; height:44px; border-radius:50%; background:var(--picture) center/cover no-repeat var(--soft); }
svg.glance-face { padding:8px; box-sizing:border-box; fill:var(--muted); }
.glance-copy { display:grid; min-width:0; flex:1; } .glance-copy em { font-style:normal; font-size:11.5px; color:var(--gold); font-weight:800; }
.glance-copy strong { font-size:15px; line-height:1.35; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow-wrap:normal; word-break:keep-all; } .glance-copy small { font-size:12px; color:var(--muted); line-height:1.4; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; word-break:keep-all; }
.glance-card { position:relative; } .glance-card .glance-go { position:absolute; top:8px; right:12px; margin:0; font-size:11px; opacity:0; transition:opacity .15s; } .glance-card:hover .glance-go { opacity:1; }
.fort { margin:10px 0 8px; padding:18px 20px; border-radius:var(--radius); background:var(--panel); border:1px solid var(--line); }
.fort.level-4 { border-color:rgba(var(--acc-rgb),.5); background:linear-gradient(120deg,rgba(var(--acc-rgb),.10),var(--panel) 55%); }
.fort-top { display:flex; align-items:center; gap:22px; }
.fort-art { flex:0 0 150px; height:120px; display:grid; place-items:center; border-radius:16px; background:radial-gradient(circle at 50% 30%,rgba(120,150,200,.18),transparent 70%),var(--soft); }
.fort-art svg { width:130px; height:auto; }
.fort-main { flex:1; min-width:0; } .fort .grade-name { font-size:26px; }
.fort-gauge { height:10px; margin:12px 0 4px; border-radius:99px; background:var(--soft); overflow:hidden; } .fort-gauge span { display:block; height:100%; border-radius:99px; background:linear-gradient(90deg,#c48a1b,var(--gold)); }
.fort-next { margin:0; color:var(--gold); font-size:13px; font-weight:800; }
.fort-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; margin-top:16px; }
.fort-box { padding:12px 14px; border-radius:12px; background:var(--soft); min-width:0; }
.fort-box h4, .fort-history h4 { margin:0 0 10px; font-size:14px; } .fort-box h4 small { margin-left:6px; font-size:12px; font-weight:700; }
.fh { color:var(--gold); } .fa { color:#7fb3ff; }
.fort-strip { display:flex; flex-wrap:wrap; gap:5px; } .fort-strip span { width:22px; height:22px; border-radius:5px; box-sizing:border-box; }
.fort-strip .w { background:var(--gain); } .fort-strip .d { background:#6f7a86; } .fort-strip .l { background:var(--cost); }
.fort-strip .run { outline:2px solid var(--gold); outline-offset:1px; }
.fort-note { margin:8px 0 0; color:var(--muted); font-size:12px; }
.fort-vs { display:grid; gap:7px; } .fort-row { display:grid; grid-template-columns:52px minmax(0,1fr) 52px; align-items:center; gap:8px; }
.fort-row > b { font-size:14px; white-space:nowrap; } .fort-row > b:first-child { text-align:right; color:var(--gold); } .fort-row > b:last-child { color:#7fb3ff; }
.fort-row em { display:block; font-style:normal; font-size:11.5px; color:var(--muted); text-align:center; }
.fort-row i { display:block; height:7px; border-radius:99px; background:#3d6fb8; overflow:hidden; } .fort-row i span { display:block; height:100%; background:var(--gold); }
.fort-verdict { margin:10px 0 0; font-size:13px; font-weight:800; }
.fort-verdict.solo { margin:12px 0 0; padding:8px 12px; border-radius:10px; background:var(--soft); }
.fort-early { margin:6px 0 0; color:var(--muted); font-size:12px; }
.fort.locked .fort-art { position:relative; } .fort.locked .fort-art svg { filter:grayscale(1) brightness(.6); }
.fort-lock { position:absolute; right:10px; bottom:8px; font-size:26px; }
.fort.locked .grade-name { color:var(--muted); }
.fort.locked .grade-ladder li { opacity:.6; }
.fort-stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:10px; margin-top:16px; }
.fort-stats > div { padding:10px 12px; border-radius:12px; background:var(--soft); display:flex; flex-direction:column; gap:2px; min-width:0; }
.fort-stats span { color:var(--muted); font-size:12px; font-weight:700; }
.fort-stats b { font-size:20px; line-height:1.2; }
.fort-stats em { font-style:normal; color:var(--muted); font-size:11px; }
.fort.army { border-color:rgba(194,65,45,.35); }
.fort.army.level-4 { border-color:rgba(224,165,38,.55); background:linear-gradient(120deg,rgba(224,165,38,.10),var(--panel) 55%); }
.fort.army .fort-art { background:radial-gradient(circle at 50% 30%,rgba(220,90,70,.18),transparent 70%),var(--soft); }
.fort.army .fort-gauge span { background:linear-gradient(90deg,#a3321f,#ef7a4a); }
.fort.army .fort-next { color:#ef8a5a; }
.fort-list { margin:0; padding:0; list-style:none; display:grid; gap:6px; } .fort-list li { padding:6px 10px; border-radius:8px; background:rgba(0,0,0,.18); font-size:13px; }
.fort-list.bad li { border-left:3px solid var(--cost); } .fort-list.good li { border-left:3px solid var(--gain); }
.fort-safe { margin:0; padding:14px; text-align:center; font-weight:800; color:var(--gain); }
.fort-history { margin-top:14px; } .fort-history ol { list-style:none; margin:0; padding:0; display:flex; flex-wrap:wrap; gap:8px; }
.fort-history li { position:relative; display:grid; justify-items:center; width:112px; padding:8px 6px; border-radius:12px; background:var(--soft); border:1px solid var(--line); text-align:center; }
.fort-history li + li::before { content:'→'; position:absolute; left:-9px; top:38%; color:var(--faint); font-size:12px; }
.fort-history li.now { border-color:var(--gold); } .fh-art svg { width:64px; height:auto; }
.fort-history b { font-size:11.5px; color:var(--muted); } .fort-history strong { font-size:13px; } .fort-history em { font-style:normal; font-size:11px; color:var(--faint); }
@media (max-width:720px) { .fort-top { flex-direction:column; align-items:flex-start; } .fort-grid { grid-template-columns:1fr; } }
.grade-card { display:flex; align-items:center; gap:18px; margin:12px 0 8px; padding:16px 20px; border-radius:var(--radius); background:var(--panel); border:1px solid var(--line); }
.grade-icon { font-size:46px; width:70px; height:70px; display:grid; place-items:center; border-radius:16px; background:var(--soft); }
.grade-card.level-4 { border-color:rgba(var(--acc-rgb),.5); background:linear-gradient(120deg,rgba(var(--acc-rgb),.12),var(--panel) 60%); }
.grade-name { margin:0; font-size:22px; font-weight:900; } .grade-detail { margin:2px 0 8px; color:var(--muted); font-size:13.5px; }
.grade-ladder { list-style:none; display:flex; flex-wrap:wrap; gap:4px; margin:0; padding:0; } .grade-ladder li { padding:3px 10px; border-radius:8px; font-size:12px; color:var(--faint); border:1px dashed var(--line); }
.grade-ladder li.passed { color:var(--muted); border-style:solid; } .grade-ladder li.here { color:#1a1407; background:var(--gold); border:1px solid var(--gold); font-weight:800; }
.pcd-cards { display:grid; grid-template-columns:repeat(auto-fill,minmax(138px,1fr)); gap:12px; margin:12px 0 6px; }
.pcd { --c1:#a5703f; --c2:#5b3a1f; --ink-f:#fff3e3; position:relative; padding:12px 12px 10px; border-radius:16px 16px 22px 22px; background:linear-gradient(160deg,var(--c1),var(--c2)); color:var(--ink-f); text-align:center; box-shadow:0 14px 26px -16px #000, inset 0 0 0 2px rgba(255,255,255,.18); }
.pcd.silver { --c1:#d9dee6; --c2:#7d8796; --ink-f:#151a22; } .pcd.gold { --c1:#ffe08a; --c2:#c48a1b; --ink-f:#2a1a02; } .pcd.icon { --c1:#f4e7c3; --c2:#7a5cd6; --ink-f:#1a0f33; }
.pcd-top { display:flex; align-items:baseline; gap:6px; text-align:left; white-space:nowrap; overflow-wrap:normal; } .pcd-top strong { font-size:26px; font-weight:900; line-height:1; } .pcd-top span { font-size:12px; font-weight:800; } .pcd-top em { margin-left:auto; font-style:normal; font-size:12px; font-weight:800; opacity:.8; }
.pcd .pcd-face { display:block; width:74px; height:74px; margin:6px auto 4px; border-radius:50%; background:var(--picture) center/cover no-repeat rgba(0,0,0,.18); }
.pcd svg.pcd-face { padding:10px; box-sizing:border-box; fill:rgba(0,0,0,.35); }
.pcd-name { margin:0; font-size:14px; font-weight:900; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.pcd dl { display:grid; grid-template-columns:repeat(3,1fr); margin:6px 0 4px; } .pcd dl div { display:flex; flex-direction:column; } .pcd dt { font-size:10.5px; opacity:.75; } .pcd dd { margin:0; font-size:13px; font-weight:900; }
.pcd-tier { margin:0; font-size:11px; font-weight:800; letter-spacing:.06em; opacity:.85; }
.growth-lines { display:grid; grid-template-columns:repeat(auto-fill,minmax(250px,1fr)); gap:12px; margin:12px 0 6px; }
.gl { padding:12px 14px; border-radius:12px; background:var(--panel); border:1px solid var(--line); }
.gl-head { display:flex; align-items:center; gap:10px; } .gl-head .gl-face { width:34px; height:34px; flex:none; border-radius:50%; background:var(--picture) center/cover no-repeat var(--soft); }
.gl-head strong { flex:1; font-size:14.5px; } .gl-head span { font-size:12.5px; font-weight:800; color:var(--gold); }
.gl-chart { display:block; width:100%; height:auto; margin:6px 0; } .gl-chart polyline { fill:none; stroke:var(--gold); stroke-width:2.5; stroke-linejoin:round; } .gl-chart circle { fill:var(--gold); }
.gl-seasons { list-style:none; display:flex; gap:4px; margin:0; padding:0; overflow:hidden; } .gl-seasons li { flex:1; min-width:0; display:flex; flex-direction:column; align-items:center; padding:4px 2px; border-radius:8px; background:var(--soft); font-size:11px; }
.gl-seasons b { color:var(--muted); font-weight:700; } .gl-seasons span { font-size:13px; font-weight:900; } .gl-seasons i { font-style:normal; color:var(--faint); }
.troom { position:relative; isolation:isolate; margin:14px 0 12px; padding:30px 22px 20px; border-radius:16px; overflow:hidden; border:1px solid #6b4a2a; box-shadow:inset 0 0 90px rgba(0,0,0,.65), 0 24px 50px -30px #000;
  background:radial-gradient(520px 260px at 18% -60px,rgba(255,214,150,.30),transparent 70%), radial-gradient(520px 260px at 50% -60px,rgba(255,214,150,.26),transparent 70%), radial-gradient(520px 260px at 82% -60px,rgba(255,214,150,.30),transparent 70%), repeating-linear-gradient(90deg,#3b2515 0 116px,#2c1b0f 116px 120px), linear-gradient(180deg,#4b2f1a,#1f1209); }
.troom::after { content:''; position:absolute; inset:0; z-index:-1; pointer-events:none; background:linear-gradient(115deg,rgba(255,255,255,.07),transparent 28%,transparent 72%,rgba(255,255,255,.05)); }
.troom-lamps { position:absolute; top:0; left:0; right:0; display:flex; justify-content:space-around; pointer-events:none; }
.troom-lamps i { width:26px; height:9px; border-radius:0 0 14px 14px; background:#1a1008; box-shadow:0 6px 18px 4px rgba(255,214,150,.55); }
.troom-head { text-align:center; margin-bottom:6px; color:#f6deb0; }
.troom-head span { display:block; font-size:13px; font-weight:800; letter-spacing:.32em; color:#e9c46a; }
.troom-head strong { display:block; font-size:60px; line-height:1.15; font-weight:900; background:linear-gradient(180deg,#fff2c9,#e2a234); -webkit-background-clip:text; color:transparent; filter:drop-shadow(0 4px 10px rgba(0,0,0,.6)); }
.troom-head em { font-style:normal; font-size:12.5px; letter-spacing:.2em; color:#cfae78; font-weight:700; }
.troom-head .troom-crest { display:block; width:64px; height:64px; margin:0 auto 6px; background:var(--picture) center/contain no-repeat; filter:drop-shadow(0 6px 12px rgba(0,0,0,.6)); }
.troom-radio { position:absolute; opacity:0; pointer-events:none; }
.troom-tabs { position:relative; display:flex; flex-wrap:wrap; justify-content:center; gap:8px; margin:6px 0 4px; }
.troom-tabs label { cursor:pointer; padding:6px 14px; border-radius:99px; border:1px solid rgba(240,207,122,.45); background:rgba(0,0,0,.35); color:#f3d9a4; font-size:13.5px; font-weight:800; }
.troom-tabs label b { margin-left:4px; font-weight:900; }
.troom-room { display:none; }
.troom-head i { display:block; margin-top:4px; font-style:normal; font-size:18px; font-weight:900; color:#fff1cf; }
.troom-radio:nth-of-type(1):checked ~ .troom-rooms > .troom-room:nth-child(1) { display:block; }
.troom-radio:nth-of-type(1):checked ~ .troom-tabs label:nth-child(1) { background:linear-gradient(180deg,#f0cf7a,#b8862b); color:#2a1a05; border-color:#f0cf7a; }
.troom-radio:nth-of-type(2):checked ~ .troom-rooms > .troom-room:nth-child(2) { display:block; }
.troom-radio:nth-of-type(2):checked ~ .troom-tabs label:nth-child(2) { background:linear-gradient(180deg,#f0cf7a,#b8862b); color:#2a1a05; border-color:#f0cf7a; }
.troom-radio:nth-of-type(3):checked ~ .troom-rooms > .troom-room:nth-child(3) { display:block; }
.troom-radio:nth-of-type(3):checked ~ .troom-tabs label:nth-child(3) { background:linear-gradient(180deg,#f0cf7a,#b8862b); color:#2a1a05; border-color:#f0cf7a; }
.troom-radio:nth-of-type(4):checked ~ .troom-rooms > .troom-room:nth-child(4) { display:block; }
.troom-radio:nth-of-type(4):checked ~ .troom-tabs label:nth-child(4) { background:linear-gradient(180deg,#f0cf7a,#b8862b); color:#2a1a05; border-color:#f0cf7a; }
.troom-radio:nth-of-type(5):checked ~ .troom-rooms > .troom-room:nth-child(5) { display:block; }
.troom-radio:nth-of-type(5):checked ~ .troom-tabs label:nth-child(5) { background:linear-gradient(180deg,#f0cf7a,#b8862b); color:#2a1a05; border-color:#f0cf7a; }
.troom-radio:nth-of-type(6):checked ~ .troom-rooms > .troom-room:nth-child(6) { display:block; }
.troom-radio:nth-of-type(6):checked ~ .troom-tabs label:nth-child(6) { background:linear-gradient(180deg,#f0cf7a,#b8862b); color:#2a1a05; border-color:#f0cf7a; }
.troom-radio:nth-of-type(7):checked ~ .troom-rooms > .troom-room:nth-child(7) { display:block; }
.troom-radio:nth-of-type(7):checked ~ .troom-tabs label:nth-child(7) { background:linear-gradient(180deg,#f0cf7a,#b8862b); color:#2a1a05; border-color:#f0cf7a; }
.troom-radio:nth-of-type(8):checked ~ .troom-rooms > .troom-room:nth-child(8) { display:block; }
.troom-radio:nth-of-type(8):checked ~ .troom-tabs label:nth-child(8) { background:linear-gradient(180deg,#f0cf7a,#b8862b); color:#2a1a05; border-color:#f0cf7a; }
.troom-radio:nth-of-type(9):checked ~ .troom-rooms > .troom-room:nth-child(9) { display:block; }
.troom-radio:nth-of-type(9):checked ~ .troom-tabs label:nth-child(9) { background:linear-gradient(180deg,#f0cf7a,#b8862b); color:#2a1a05; border-color:#f0cf7a; }
.troom-radio:nth-of-type(10):checked ~ .troom-rooms > .troom-room:nth-child(10) { display:block; }
.troom-radio:nth-of-type(10):checked ~ .troom-tabs label:nth-child(10) { background:linear-gradient(180deg,#f0cf7a,#b8862b); color:#2a1a05; border-color:#f0cf7a; }
.troom-radio:nth-of-type(11):checked ~ .troom-rooms > .troom-room:nth-child(11) { display:block; }
.troom-radio:nth-of-type(11):checked ~ .troom-tabs label:nth-child(11) { background:linear-gradient(180deg,#f0cf7a,#b8862b); color:#2a1a05; border-color:#f0cf7a; }
.troom-radio:nth-of-type(12):checked ~ .troom-rooms > .troom-room:nth-child(12) { display:block; }
.troom-radio:nth-of-type(12):checked ~ .troom-tabs label:nth-child(12) { background:linear-gradient(180deg,#f0cf7a,#b8862b); color:#2a1a05; border-color:#f0cf7a; }
.troom-shelf { margin-top:20px; }
.troom-cases { display:grid; grid-template-columns:repeat(auto-fit,minmax(290px,1fr)); gap:18px; margin-top:16px; }
.troom-cases .troom-shelf { margin-top:0; padding:0 0 12px; border-radius:12px; background:radial-gradient(260px 120px at 50% 0,rgba(255,220,160,.22),transparent 75%), linear-gradient(180deg,rgba(0,0,0,.18),rgba(0,0,0,.32)); box-shadow:inset 0 0 0 1px rgba(255,220,160,.16), inset 0 18px 30px -20px rgba(255,230,190,.25); }
.troom-cases .troom-shelf.wide { grid-column:1/-1; }
.troom-cases .troom-shelf { display:flex; flex-direction:column; }
.troom-cases .troom-items { background:none; min-height:150px; flex:1; align-content:flex-end; }
.troom-cases .troom-ledge { margin:0 10px; }

.troom-items { display:flex; flex-wrap:wrap; justify-content:center; align-items:flex-end; gap:6px 14px; min-height:136px; padding:12px 10px 2px; background:linear-gradient(180deg,rgba(255,232,190,.07),transparent 70%); border-radius:10px 10px 0 0; }
.troom-ledge { height:14px; border-radius:3px; background:linear-gradient(180deg,#9a6636,#6a4320 55%,#2b1a0c); box-shadow:0 12px 20px -8px #000; }
.troom-cup { margin:0; width:100px; display:flex; flex-direction:column; align-items:center; }
.troom-cup .trophy-display { --trophy-height:118px; width:96px; filter:drop-shadow(0 0 16px rgba(255,220,150,.35)); }
.troom-svg { width:72px; height:112px; filter:drop-shadow(0 0 12px rgba(255,220,150,.35)) drop-shadow(0 6px 6px rgba(0,0,0,.5)); }
.troom-svg.ghost { filter:none; opacity:.8; }
.troom-cup figcaption,.troom-medal figcaption { margin-top:4px; text-align:center; font-size:11px; font-weight:800; color:#f3d9a4; line-height:1.25; }
.troom-cup figcaption span,.troom-medal figcaption span { display:block; font-size:10px; font-weight:600; color:#b99b6b; max-width:96px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.troom-more { align-self:center; padding:4px 10px; border-radius:99px; background:rgba(0,0,0,.35); color:#f3d9a4; font-weight:800; font-size:13px; }
.troom-plate { text-align:center; margin-top:8px; } .troom-plate span { display:inline-block; padding:4px 16px; border-radius:4px; background:linear-gradient(180deg,#f0cf7a,#b8862b); color:#2a1a05; font-weight:800; font-size:13px; box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 3px 8px rgba(0,0,0,.5); } .troom-plate b { font-weight:900; }
.troom-medal { margin:0; width:92px; display:flex; flex-direction:column; align-items:center; }
.troom-medal .troom-medal-art { display:block; width:58px; height:58px; background:var(--picture) center/contain no-repeat; filter:drop-shadow(0 0 12px rgba(190,150,255,.45)); }
.troom-empty { margin-top:16px; text-align:center; } .troom-empty p { margin:12px 0 0; color:#cfae78; font-size:14px; }
.badge-hint { margin:8px 0 2px; color:var(--muted); font-size:12.5px; }
.heatmap { display:grid; grid-template-columns:repeat(auto-fill,minmax(98px,1fr)); gap:8px; margin:12px 0 6px; }
.heat { --heat:#3b4a60; display:flex; flex-direction:column; gap:1px; padding:9px 10px; border-radius:10px; background:color-mix(in srgb,var(--heat) 30%,var(--soft)); border:1px solid color-mix(in srgb,var(--heat) 60%,transparent); }
.heat.l0 { --heat:#d8564a; } .heat.l1 { --heat:#d99a4a; } .heat.l2 { --heat:#8d9bb0; } .heat.l3 { --heat:#58b97c; } .heat.l4 { --heat:#2fd08a; }
.heat-month { font-size:12px; font-weight:800; color:var(--muted); }
.heat strong { font-size:24px; line-height:1.1; font-weight:900; } .heat small { font-size:10.5px; color:var(--muted); margin-top:-2px; }
.heat span:not(.heat-month) { font-size:12px; margin-top:3px; } .heat em { font-style:normal; font-size:11px; color:var(--muted); }
.heat-legend { display:flex; flex-wrap:wrap; gap:6px; list-style:none; margin:4px 0 8px; padding:0; }
.heat-legend li { --heat:#3b4a60; font-size:11px; color:var(--muted); padding:2px 8px; border-radius:99px; border:1px solid color-mix(in srgb,var(--heat) 60%,transparent); background:color-mix(in srgb,var(--heat) 22%,transparent); }
.heat-legend .l0 { --heat:#d8564a; } .heat-legend .l1 { --heat:#d99a4a; } .heat-legend .l2 { --heat:#8d9bb0; } .heat-legend .l3 { --heat:#58b97c; } .heat-legend .l4 { --heat:#2fd08a; }
.honours { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr)); gap:10px; margin:12px 0 6px; }
.honour { display:flex; align-items:center; gap:12px; padding:10px 12px; border-radius:12px; background:linear-gradient(150deg,rgba(var(--acc-rgb),.10),var(--soft) 65%); border:1px solid var(--line); }
.honour-face { width:46px; height:46px; flex:none; border-radius:50%; overflow:hidden; background-color:var(--soft); box-shadow:0 0 0 2px rgba(var(--acc-rgb),.45); }
.honour-face img { width:100%; height:100%; object-fit:cover; }
.honour div { min-width:0; }
.honour-kicker { margin:0; color:var(--gold); font-size:11px; font-weight:800; letter-spacing:.06em; }
.honour h4 { margin:1px 0 2px; font-size:15px; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.honour-text { margin:0; color:var(--muted); font-size:12.5px; line-height:1.4; }
.codex { display:grid; gap:10px; margin:10px 0 6px; }
.codex-row h4 { display:flex; align-items:baseline; gap:8px; margin:0 0 6px; font-size:13px; }
.codex-row h4 span { color:var(--muted); font-size:12px; font-weight:700; }
.codex-row ul { list-style:none; margin:0; padding:0; display:flex; flex-wrap:wrap; gap:5px; }
.codex-row li { --medal:#d39062; display:inline-flex; align-items:center; gap:5px; padding:3px 9px; border-radius:99px; font-size:12px; font-weight:700; background:color-mix(in srgb,var(--medal) 18%,transparent); border:1px solid color-mix(in srgb,var(--medal) 50%,transparent); }
.codex-icon { display:inline-block; width:20px; height:20px; margin-left:-5px; border-radius:6px; background:var(--picture) center/cover no-repeat; flex:none; } .codex-row li.locked .codex-icon { filter:grayscale(1) brightness(.55); }
.codex-row li.gold { --medal:#e8c46c; } .codex-row li.silver { --medal:#c4cdd8; } .codex-row li.legend { --medal:#b58cff; }
.codex-row li.now { box-shadow:0 0 0 1px var(--medal); }
.codex-row li i { font-style:normal; font-size:10px; padding:0 5px; border-radius:6px; background:#ffd34d; color:#2a1d00; }
.codex-row li.locked { background:transparent; border:1px dashed var(--line); color:var(--muted); font-weight:500; opacity:.55; }
.past-line { fill:none; stroke-width:1.6; stroke-dasharray:5 4; opacity:.75; }
.past-line.past-0 { stroke:#8fb3ff; } .past-line.past-1 { stroke:#b79cff; } .past-line.past-2 { stroke:#7fd1c7; }
.chart-legend .key-now { background:var(--gold); } .chart-legend .key-past.past-0 { background:#8fb3ff; } .chart-legend .key-past.past-1 { background:#b79cff; } .chart-legend .key-past.past-2 { background:#7fd1c7; }
.past-legend span { height:4px; border-radius:2px; }
.pane > .facts,.group > .facts { max-width:620px; }
.finance-summary > .facts,.page-injuries .pane > .facts { max-width:none; }
.group > h3,.pane > h3 { padding-bottom:9px; border-bottom:1px solid var(--line); font-size:15.5px; }
.group,.pane,.match-card,.pitch { border-radius:10px; }
.group { padding:16px 18px; }
table { font-size:14px; } th,td { padding:7px 10px; }
.facts>div { padding:6px 4px; font-size:14.5px; }
.headlines { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr)); gap:12px; margin:16px 0 4px; }
.headline { display:flex; align-items:center; gap:14px; padding:14px 16px; border-radius:10px; background:linear-gradient(160deg,rgba(var(--acc-rgb),.10),var(--soft) 60%); border:1px solid var(--hair); border-top:2px solid var(--gold); }
.headline-art { width:58px; height:62px; flex:none; filter:drop-shadow(0 6px 12px rgba(0,0,0,.45)); }
.headline-copy { min-width:0; }
.headline-kicker { margin:0; color:var(--gold); font-size:11.5px; font-weight:800; letter-spacing:.08em; }
.headline h4 { margin:2px 0 3px; font-size:16px; line-height:1.35; font-weight:800; }
.headline-text { margin:0; color:var(--muted); font-size:13px; line-height:1.45; }
.leaders { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr)); gap:12px; margin:0 0 14px; }
.leader-card { padding:14px 16px; border-radius:10px; background:var(--panel); border:1px solid var(--line); box-shadow:var(--shadow); }
.leader-card h4 { margin:0 0 8px; padding-bottom:7px; border-bottom:1px solid var(--line); color:var(--gold); font-size:13.5px; font-weight:800; }
.leader-card ol { list-style:none; margin:0; padding:0; }
.leader-card li { display:flex; align-items:center; gap:9px; margin:0; padding:6px 0; border-bottom:1px solid var(--hair); }
.leader-card li:last-child { border-bottom:0; }
.leader-rank { width:18px; color:var(--faint); font-weight:800; font-variant-numeric:tabular-nums; }
.leader-face { width:28px; height:30px; flex:none; }
.leader-name { flex:1; min-width:0; font-size:14px; }
.leader-value { font-weight:800; font-size:14px; font-variant-numeric:tabular-nums; }
.leader-card li.first .leader-rank,.leader-card li.first .leader-value { color:var(--gold); }
tr[class*=zone-] td { background:color-mix(in srgb,var(--zone) 9%,transparent); }
tr[class*=zone-] td:first-child { box-shadow:inset 5px 0 0 var(--zone); font-weight:700; }
tr.zone-champion { --zone:#f4c24d; } tr.zone-europe { --zone:#5c9efa; } tr.zone-europe2 { --zone:#ee66b3; } tr.zone-europe3 { --zone:#ebdc4d; } tr.zone-up { --zone:#54cc85; } tr.zone-playoff { --zone:#b38cfa; } tr.zone-down { --zone:#f2615c; }
tr.mine td { background:rgba(var(--acc-rgb),.13); color:var(--gold); font-weight:700; }
tr.group td { background:rgba(127,127,127,.12); color:var(--muted,inherit); font-size:.92em; font-weight:700; }
.profile-summary { margin:4px 0 10px; font-weight:700; font-size:14.5px; }
.profile { list-style:none; margin:0; padding:0; max-width:640px; }
.profile li { --tone:#4c5b72; display:grid; grid-template-columns:52px minmax(0,1fr) auto 96px 150px; align-items:center; gap:10px; margin:0; padding:7px 2px; border-bottom:1px solid var(--hair); font-size:14px; }
.profile li.strength { --tone:#33a05c; } .profile li.weakness { --tone:#cf4b45; }
.profile .chip { text-align:center; padding:2px 0; border-radius:5px; border:1px solid var(--tone); background:color-mix(in srgb,var(--tone) 26%,transparent); font-size:12px; font-weight:800; }
.profile .dots { display:flex; gap:3px; } .profile .dots i { width:10px; height:10px; border-radius:2px; background:rgba(255,255,255,.12); } .profile .dots i.on { background:var(--tone); }
.profile-value { text-align:right; font-weight:800; font-variant-numeric:tabular-nums; } .profile-rank { color:var(--muted); font-size:12.5px; }
@media (max-width:825px) {
 .hero { grid-template-columns:minmax(0,1fr); }
 .shelf { border-left:0; border-top:1px solid var(--hair); padding:18px 0 0; }
 .wrap { width:calc(100% - 36px); }
 .hero { padding:26px; min-height:345px; }
 .split,.group-grid,.lineup-split,.finance-board,.chart-layout { grid-template-columns:minmax(0,1fr); }
 .transfer-metrics .facts { grid-template-columns:repeat(2,minmax(0,1fr)); }
}
@media (max-width:520px) {
 .wrap { width:calc(100% - 28px); }
 .tabs { gap:0 14px; }
 .tabs a { font-size:13px; padding:8px 1px; }
 .brand .season { font-size:12px; }
 .chapter-head { gap:10px; }
 .pager a { font-size:13px; }
 table { font-size:14px; }
 .hero { grid-template-columns:minmax(0,1fr); gap:18px; }
 .hero-brand { flex-direction:column; align-items:flex-start; }
 .shelf { text-align:left; border-left:0; border-top:1px solid var(--hair); padding:14px 0 0; }
 .shelf li:only-child { max-width:105px; }
 .shelf ul { justify-content:flex-start; }
 .shelf .trophy-display { --trophy-height:105px; }
 .tiles { grid-template-columns:repeat(2,minmax(0,1fr)); }
 .trophy-art { max-height:110px; }
 .season-mvp { align-items:flex-start; flex-direction:column; }
 .slot { font-size:12px; }
 .match-card .facts>div,.facts>div { grid-template-columns:minmax(75px,1fr) minmax(0,1.15fr); }
 .timeline::before { left:7px; }
 .timeline-month { padding-left:28px; }
 .timeline-event { grid-template-columns:minmax(0,1fr); gap:4px; padding-left:28px; }
 .timeline-event::before { left:1px; top:9px; }
 .timeline-event { align-items:start; }
 .timeline-event time { padding-top:0; text-align:left; }
}
@media (prefers-reduced-motion:reduce) { * { transition:none !important; } }
@media print {
 :root { color-scheme:light; --ink:#1d1d1d; --muted:#4a4a4a; --faint:#666; --line:#ccc; --hair:#e2e2e2; --base:white; --panel:white; --soft:#f1f1f1; --stripe:#f7f7f7; --nav:white; --gain:#2f6b3f; --cost:#8a3328; --gold:#8a6a22; --shadow:none; }
 body { background:white; }
 .wrap { width:auto; }
 .masthead,.pager,.cta { display:none; }
 .page { display:block !important; break-before:page; padding-top:0; }
 .page:first-child { break-before:auto; }
 .hero { --accent:#eee; --muted:#ccc; --gold:#e3c27a; color:#fff; print-color-adjust:exact; }
 .tile,.transfer-metrics .facts>div { background:white; }
 .season-mvp { background:#f6f1e4; }
 .match-cover,.pitch-field,.finance-kit,.feedback-icon,.mvp-label,.pitch-rating { print-color-adjust:exact; }
 .match-cover,.match-card.won .match-cover { background:#f1f1f1; }
 .match-card h3 { color:var(--ink); }
 .pane,.group { break-inside:avoid; }
 tr { break-inside:avoid; }
}
/* ── Browser polish: motion, hover, filters, progress ── */
html { scroll-behavior:smooth; }
::selection { background:rgba(var(--acc-rgb),.35); color:var(--ink); }
::-webkit-scrollbar { width:11px; height:11px; } ::-webkit-scrollbar-track { background:var(--base); }
::-webkit-scrollbar-thumb { background:#28354b; border-radius:10px; border:3px solid var(--base); } ::-webkit-scrollbar-thumb:hover { background:#3a4a66; }
body { background:radial-gradient(1100px 520px at 50% -260px,rgba(var(--acc-rgb),.10),transparent 72%) no-repeat,radial-gradient(900px 600px at -10% 110%,rgba(80,120,255,.07),transparent 70%) no-repeat fixed,var(--base); }
@keyframes pageIn { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:none; } }
.page { animation:pageIn .38s cubic-bezier(.2,.7,.2,1) both; }
.page-title { background:linear-gradient(92deg,var(--ink) 35%,#f6cf86); -webkit-background-clip:text; background-clip:text; color:transparent; }
.tile,.headline,.honour,.badge,.heat,.growth-card,.match-card { transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease; }
.tile:hover,.headline:hover,.honour:hover,.badge:hover,.heat:hover,.growth-card:hover,.match-card:hover { transform:translateY(-3px); box-shadow:0 18px 36px -20px rgba(0,0,0,.95),0 0 0 1px rgba(var(--acc-rgb),.28); }
.group { transition:border-color .2s ease; } .group:hover { border-color:color-mix(in srgb,var(--gold) 24%,var(--line)); }
tbody tr { transition:background .12s ease; } tbody tr:hover td { background:rgba(var(--acc-rgb),.06); }
.tile .value { background:linear-gradient(180deg,#fff,#cfd6e2); -webkit-background-clip:text; background-clip:text; color:transparent; }
@keyframes legendGlow { to { filter:hue-rotate(360deg); } }
.badge.legend .badge-medal { animation:legendGlow 4s linear infinite; }
.badge-filter { display:flex; flex-wrap:wrap; gap:6px; margin:12px 0 4px; }
.badge-filter button { font:inherit; font-size:12.5px; font-weight:700; color:var(--muted); background:var(--soft); border:1px solid var(--line); border-radius:99px; padding:4px 13px; cursor:pointer; transition:background .15s,color .15s,border-color .15s; }
.badge-filter button:hover { color:var(--ink); border-color:var(--gold); }
.badge-filter button.on { color:#1a1407; background:var(--gold); border-color:var(--gold); }
.to-top { position:fixed; right:22px; bottom:22px; z-index:20; width:46px; height:46px; border-radius:50%; border:1px solid var(--line); background:var(--panel); color:var(--ink); font-size:18px; font-weight:800; cursor:pointer; opacity:0; pointer-events:none; transform:translateY(8px); transition:opacity .2s,transform .2s,background .15s; box-shadow:0 12px 28px -14px #000; }
.to-top.show { opacity:1; pointer-events:auto; transform:none; } .to-top:hover { background:var(--gold); color:#1a1407; }
.read-progress { position:fixed; left:0; top:0; height:3px; width:0; z-index:30; background:linear-gradient(90deg,var(--gold),#ffd98a); box-shadow:0 0 10px rgba(var(--acc-rgb),.6); pointer-events:none; }
.key-hint { position:fixed; left:50%; bottom:18px; z-index:20; transform:translate(-50%,10px); padding:6px 14px; border-radius:99px; background:rgba(11,17,27,.92); border:1px solid var(--line); color:var(--muted); font-size:12.5px; opacity:0; pointer-events:none; transition:opacity .3s,transform .3s; }
.key-hint.show { opacity:1; transform:translate(-50%,0); }
.key-hint kbd { font:inherit; font-weight:800; color:var(--ink); padding:0 6px; border:1px solid var(--line); border-radius:5px; background:var(--soft); }
@media (prefers-reduced-motion:reduce) { .page,.badge.legend .badge-medal { animation:none; } html { scroll-behavior:auto; } * { transition:none !important; } }
@media print { .to-top,.read-progress,.badge-filter,.key-hint { display:none !important; } .page-title,.tile .value { color:inherit; background:none; -webkit-background-clip:border-box; background-clip:border-box; } }";

        /// <summary>Small enhancements for the browser: arrow keys between pages, numbers that count up, achievement filters, a back-to-top button and a reading bar. The report works without it.</summary>
        /// <summary>Draws the shareable season card from the page's share-data JSON (browser page only).</summary>
        public const string ShareScript = @"(function () {
  var holder = document.getElementById('share-data');
  var openers = [].slice.call(document.querySelectorAll('.share-open'));
  if (!holder || !openers.length) return;
  var d;
  try { d = JSON.parse(holder.textContent); } catch (e) { openers.forEach(function (o) { o.remove(); }); return; }
  var FONT = 'Pretendard, ""Malgun Gothic"", ""Apple SD Gothic Neo"", ""Noto Sans KR"", ""Noto Sans CJK KR"", sans-serif';
  var W = 1080, P = 64;
  var GOLD = '#f2ad3d', INK = '#f3f4f6', MUTED = '#9aa8bc', LINE = 'rgba(255,255,255,.10)', PANEL = 'rgba(255,255,255,.045)';
  var TIER = ['#d08a57', '#c9d3e0', '#f2ad3d', '#b48cff'];

  function load(src) {
    return new Promise(function (ok) {
      if (!src) { ok(null); return; }
      var i = new Image();
      i.onload = function () { ok(i); };
      i.onerror = function () { ok(null); };
      i.src = src;
    });
  }
  function font(size, weight) { return (weight || 400) + ' ' + size + 'px ' + FONT; }
  function hexA(hex, a) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    var n = m ? parseInt(m[1], 16) : 0xb22234;
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function zoneColor(key) {
    if (key === 'champion') return GOLD;
    if (key === 'up') return '#5ad394';
    if (key === 'down') return '#ff8574';
    if (key === 'playoff') return '#c48bff';
    if (key && key.indexOf('europe') === 0) return '#5aa9ff';
    return MUTED;
  }
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function fit(c, text, max) {
    text = String(text == null ? '' : text);
    if (c.measureText(text).width <= max) return text;
    while (text.length > 1 && c.measureText(text + '…').width > max) text = text.slice(0, -1);
    return text + '…';
  }
  function box(c, x, y, w, h) {
    rr(c, x, y, w, h, 20);
    c.fillStyle = PANEL; c.fill();
    c.strokeStyle = LINE; c.lineWidth = 1.5; c.stroke();
  }
  function title(c, text, x, y) {
    if (!text) return;
    c.fillStyle = GOLD; c.fillRect(x, y - 21, 5, 26);
    c.fillStyle = INK; c.font = font(25, 800); c.fillText(text, x + 16, y);
  }
  function wrapLines(c, text, max) {
    var words = String(text || '').split(' '), lines = [], line = '';
    words.forEach(function (word) {
      var next = line ? line + ' ' + word : word;
      if (line && c.measureText(next).width > max) { lines.push(line); line = word; } else line = next;
    });
    if (line) lines.push(line);
    return lines;
  }

  function draw(c, img) {
    var H = c.canvas.height;
    var bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0e1727'); bg.addColorStop(1, '#070b13');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    var glow = c.createRadialGradient(W - 180, 60, 10, W - 180, 60, 640);
    glow.addColorStop(0, hexA(d.color, 0.42)); glow.addColorStop(1, hexA(d.color, 0));
    c.fillStyle = glow; c.fillRect(0, 0, W, 760);
    var gold = c.createRadialGradient(120, H, 10, 120, H, 700);
    gold.addColorStop(0, 'rgba(242,173,61,.10)'); gold.addColorStop(1, 'rgba(242,173,61,0)');
    c.fillStyle = gold; c.fillRect(0, H - 760, W, 760);
    var band = c.createLinearGradient(0, 0, W, 0);
    band.addColorStop(0, d.color || '#b22234'); band.addColorStop(1, GOLD);
    c.fillStyle = band; c.fillRect(0, 0, W, 10);
    c.textBaseline = 'alphabetic';

    // Club, season and final position
    var y = 70, tx = P;
    if (img.crest) {
      var s = 136, r = Math.min(s / img.crest.width, s / img.crest.height);
      var cw = img.crest.width * r, ch = img.crest.height * r;
      c.drawImage(img.crest, P + (s - cw) / 2, y + (s - ch) / 2, cw, ch);
      tx = P + s + 28;
    }
    var room = W - tx - P - (d.position ? 250 : 0);
    c.fillStyle = GOLD; c.font = font(22, 800); c.fillText(fit(c, d.heading, room), tx, y + 30);
    c.fillStyle = INK; c.font = font(54, 900); c.fillText(fit(c, d.club, room), tx, y + 92);
    c.fillStyle = MUTED; c.font = font(26, 500);
    c.fillText(fit(c, d.division || d.season || '', room), tx, y + 132);
    if (d.position) {
      c.textAlign = 'right';
      c.fillStyle = GOLD; c.font = font(100, 900); c.fillText(d.position, W - P, y + 98);
      if (d.outcome) {
        var zc = zoneColor(d.outcomeKey);
        c.font = font(23, 800);
        var ow = c.measureText(d.outcome).width + 34;
        rr(c, W - P - ow, y + 116, ow, 42, 21);
        c.fillStyle = hexA(zc.length === 7 ? zc : '#9aa8bc', 0.16); c.fill();
        c.strokeStyle = zc; c.lineWidth = 2; c.stroke();
        c.fillStyle = zc; c.fillText(d.outcome, W - P - 17, y + 145);
      }
      c.textAlign = 'left';
    }
    y += 186;

    // Season figures
    var figs = (d.figures || []).slice(0, 4);
    if (figs.length) {
      var gap = 16, bw = (W - 2 * P - gap * (figs.length - 1)) / figs.length;
      figs.forEach(function (f, i) {
        var x = P + i * (bw + gap);
        box(c, x, y, bw, 126);
        c.fillStyle = MUTED; c.font = font(21, 600); c.fillText(fit(c, f[0], bw - 40), x + 22, y + 40);
        c.fillStyle = INK; c.font = font(42, 900); c.fillText(fit(c, f[1], bw - 40), x + 22, y + 98);
      });
      y += 126 + 26;
    }

    // Season keywords
    if (d.keywords && d.keywords.length) {
      var kx = P;
      c.font = font(28, 800);
      d.keywords.forEach(function (k) {
        var w = c.measureText(k).width + 44;
        if (kx + w > W - P) { kx = P; y += 64; }
        rr(c, kx, y, w, 52, 26);
        c.fillStyle = 'rgba(242,173,61,.13)'; c.fill();
        c.strokeStyle = 'rgba(242,173,61,.55)'; c.lineWidth = 2; c.stroke();
        c.fillStyle = GOLD; c.fillText(k, kx + 22, y + 36);
        kx += w + 14;
      });
      y += 52 + 28;
    }

    // League position through the season
    var all = d.positions || [];
    var known = all.filter(function (p) { return p != null; });
    if (known.length >= 3) {
      var h = 230;
      box(c, P, y, W - 2 * P, h);
      title(c, d.chartTitle, P + 26, y + 46);
      var teams = Math.max(d.teams || 0, Math.max.apply(null, known), 2);
      var x0 = P + 74, x1 = W - P - 40, y0 = y + 76, y1 = y + h - 34, n = all.length;
      c.strokeStyle = LINE; c.lineWidth = 1;
      [0, 0.5, 1].forEach(function (t) {
        var gy = y0 + (y1 - y0) * t;
        c.beginPath(); c.moveTo(x0, gy); c.lineTo(x1, gy); c.stroke();
      });
      c.fillStyle = MUTED; c.font = font(18, 700); c.textAlign = 'right';
      c.fillText('1', x0 - 14, y0 + 6);
      c.fillText(String(teams), x0 - 14, y1 + 6);
      c.textAlign = 'left';
      var px = function (i) { return x0 + (x1 - x0) * (n > 1 ? i / (n - 1) : 0.5); };
      var py = function (p) { return y0 + (y1 - y0) * (p - 1) / (teams - 1); };
      var area = c.createLinearGradient(0, y0, 0, y1);
      area.addColorStop(0, 'rgba(242,173,61,.28)'); area.addColorStop(1, 'rgba(242,173,61,0)');
      c.beginPath();
      var first = -1, last = -1;
      all.forEach(function (p, i) {
        if (p == null) return;
        if (first < 0) { c.moveTo(px(i), py(p)); first = i; } else c.lineTo(px(i), py(p));
        last = i;
      });
      c.strokeStyle = GOLD; c.lineWidth = 4; c.lineJoin = 'round'; c.stroke();
      c.lineTo(px(last), y1); c.lineTo(px(first), y1); c.closePath();
      c.fillStyle = area; c.fill();
      c.beginPath(); c.arc(px(last), py(all[last]), 9, 0, Math.PI * 2);
      c.fillStyle = GOLD; c.fill();
      c.lineWidth = 3; c.strokeStyle = '#0b111b'; c.stroke();
      y += h + 26;
    }

    // Trophies
    if (d.trophies && d.trophies.length) {
      c.font = font(27, 800);
      var lines = wrapLines(c, d.trophies.join('  ·  '), W - 2 * P - 52);
      var th = 74 + lines.length * 40;
      box(c, P, y, W - 2 * P, th);
      title(c, d.trophyTitle, P + 26, y + 46);
      c.fillStyle = GOLD; c.font = font(27, 800);
      lines.forEach(function (line, i) { c.fillText(line, P + 26, y + 92 + i * 40); });
      y += th + 26;
    }

    // Players
    var ps = (d.players || []).slice(0, 4);
    if (ps.length) {
      var pg = 16, pw = (W - 2 * P - pg) / 2, ph = 116;
      ps.forEach(function (p, i) {
        var x = P + (i % 2) * (pw + pg), yy = y + Math.floor(i / 2) * (ph + pg);
        box(c, x, yy, pw, ph);
        c.fillStyle = GOLD; c.font = font(20, 800); c.fillText(fit(c, p[0], pw - 44), x + 22, yy + 36);
        c.fillStyle = INK; c.font = font(31, 900); c.fillText(fit(c, p[1], pw - 44), x + 22, yy + 76);
        c.fillStyle = MUTED; c.font = font(21, 600); c.fillText(fit(c, p[2], pw - 44), x + 22, yy + 104);
      });
      y += Math.ceil(ps.length / 2) * (ph + pg) + 10;
    }

    // Moments
    var ms = (d.moments || []).slice(0, 4);
    if (ms.length) {
      var rows = Math.ceil(ms.length / 2), mh = 34 + rows * 46, half = (W - 2 * P) / 2;
      box(c, P, y, W - 2 * P, mh);
      ms.forEach(function (m, i) {
        var x = P + 26 + (i % 2) * half, yy = y + 52 + Math.floor(i / 2) * 46;
        c.fillStyle = MUTED; c.font = font(21, 600); c.fillText(m[0], x, yy);
        var lw = c.measureText(m[0]).width;
        c.fillStyle = INK; c.font = font(23, 800); c.fillText(fit(c, m[1], half - 64 - lw), x + lw + 14, yy);
      });
      y += mh + 26;
    }

    // Achievements
    var badges = (d.badges || []).slice(0, 3);
    var ah = 160 + badges.length * 62;
    box(c, P, y, W - 2 * P, ah);
    title(c, d.badgeTitle, P + 26, y + 46);
    c.fillStyle = GOLD; c.font = font(56, 900); c.fillText(d.badgeScore || '', P + 26, y + 116);
    var sw = c.measureText(d.badgeScore || '').width;
    c.fillStyle = MUTED; c.font = font(22, 600); c.fillText(fit(c, d.badgeRank, W - 2 * P - sw - 470), P + 40 + sw, y + 112);
    var tiers = d.tiers || [0, 0, 0, 0];
    var tx2 = W - P - 26;
    c.textAlign = 'right';
    [0, 1, 2, 3].forEach(function (t) {
      c.font = font(30, 900); c.fillStyle = TIER[t];
      var label = String(tiers[t] || 0);
      c.fillText(label, tx2, y + 112);
      var lw = c.measureText(label).width;
      var medal = img.medals[t];
      if (medal) c.drawImage(medal, tx2 - lw - 50, y + 74, 44, 44);
      else { c.beginPath(); c.arc(tx2 - lw - 28, y + 96, 18, 0, Math.PI * 2); c.fill(); }
      tx2 -= lw + 74;
    });
    c.textAlign = 'left';
    badges.forEach(function (b, i) {
      var by = y + 150 + i * 62;
      c.strokeStyle = LINE; c.lineWidth = 1;
      c.beginPath(); c.moveTo(P + 26, by - 14); c.lineTo(W - P - 26, by - 14); c.stroke();
      var medal = img.medals[b[1]];
      if (medal) c.drawImage(medal, P + 26, by - 4, 46, 46);
      c.fillStyle = INK; c.font = font(27, 800); c.fillText(fit(c, b[0], W - 2 * P - 120), P + 86, by + 30);
    });
    y += ah + 34;

    c.fillStyle = MUTED; c.font = font(20, 600); c.textAlign = 'center';
    c.fillText(d.footer || '', W / 2, y + 6);
    c.textAlign = 'left';
    return y + 44;
  }


  var TONE = { champ: GOLD, up: '#5ad394', down: '#ff8574', europe: '#5aa9ff', plain: '#9aa8bc' };
  function drawCareer(c, img, k) {
    var H = c.canvas.height;
    var bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#101828'); bg.addColorStop(1, '#070b13');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    var glow = c.createRadialGradient(W / 2, 0, 10, W / 2, 0, 720);
    glow.addColorStop(0, 'rgba(242,173,61,.22)'); glow.addColorStop(1, 'rgba(242,173,61,0)');
    c.fillStyle = glow; c.fillRect(0, 0, W, 760);
    var side = c.createRadialGradient(0, H * 0.55, 10, 0, H * 0.55, 620);
    side.addColorStop(0, hexA(d.color, 0.30)); side.addColorStop(1, hexA(d.color, 0));
    c.fillStyle = side; c.fillRect(0, 0, W, H);
    var band = c.createLinearGradient(0, 0, W, 0);
    band.addColorStop(0, GOLD); band.addColorStop(1, d.color || '#b22234');
    c.fillStyle = band; c.fillRect(0, 0, W, 10);
    c.textBaseline = 'alphabetic';
    var y = 76;
    c.fillStyle = GOLD; c.font = font(23, 800); c.fillText(k.heading || '', P, y);
    c.fillStyle = INK; c.font = font(56, 900); c.fillText(fit(c, k.manager, W - 2 * P), P, y + 66);
    c.fillStyle = MUTED; c.font = font(25, 500); c.fillText(fit(c, k.subtitle, W - 2 * P), P, y + 108);
    y += 150;

    // Level
    box(c, P, y, W - 2 * P, 200);
    var cx = P + 100, cy = y + 100;
    c.beginPath(); c.arc(cx, cy, 70, 0, Math.PI * 2); c.fillStyle = 'rgba(242,173,61,.10)'; c.fill();
    c.lineWidth = 9; c.strokeStyle = 'rgba(255,255,255,.08)'; c.stroke();
    c.beginPath(); c.arc(cx, cy, 70, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.02, k.progress || 0));
    c.strokeStyle = GOLD; c.lineCap = 'round'; c.stroke(); c.lineCap = 'butt';
    c.textAlign = 'center';
    c.fillStyle = MUTED; c.font = font(20, 800); c.fillText('Lv.', cx, cy - 22);
    c.fillStyle = GOLD; c.font = font(58, 900); c.fillText(String(k.level || 1), cx, cy + 30);
    c.textAlign = 'left';
    var lx = P + 200, lw = W - P - 30 - lx;
    c.fillStyle = INK; c.font = font(44, 900); c.fillText(fit(c, k.levelTitle, lw), lx, y + 72);
    if (k.specialty) {
      c.font = font(22, 800);
      var spw = Math.min(lw, c.measureText(k.specialty).width + 32);
      rr(c, lx, y + 92, spw, 40, 20); c.fillStyle = 'rgba(90,169,255,.14)'; c.fill();
      c.strokeStyle = 'rgba(90,169,255,.6)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#8cc4ff'; c.fillText(fit(c, k.specialty, spw - 32), lx + 16, y + 120);
    }
    rr(c, lx, y + 150, lw, 14, 7); c.fillStyle = 'rgba(255,255,255,.08)'; c.fill();
    rr(c, lx, y + 150, Math.max(14, lw * (k.progress || 0)), 14, 7); c.fillStyle = GOLD; c.fill();
    c.fillStyle = MUTED; c.font = font(19, 600); c.textAlign = 'right';
    c.fillText(k.xp || '', W - P - 30, y + 136); c.textAlign = 'left';
    y += 200 + 26;

    // Figures
    var figs = (k.figures || []).slice(0, 4);
    if (figs.length) {
      var gap = 16, bw = (W - 2 * P - gap * (figs.length - 1)) / figs.length;
      figs.forEach(function (f, i) {
        var x = P + i * (bw + gap);
        box(c, x, y, bw, 122);
        c.fillStyle = MUTED; c.font = font(21, 600); c.fillText(fit(c, f[0], bw - 40), x + 22, y + 40);
        c.fillStyle = INK; c.font = font(46, 900); c.fillText(fit(c, f[1], bw - 40), x + 22, y + 98);
      });
      y += 122 + 26;
    }

    // Career graph
    var steps = k.steps || [];
    if (steps.length) {
      var gh = 280;
      box(c, P, y, W - 2 * P, gh);
      title(c, k.graphTitle, P + 26, y + 46);
      var x0 = P + 70, x1 = W - P - 70, y0 = y + 96, y1 = y + gh - 70, n = steps.length;
      c.strokeStyle = LINE; c.lineWidth = 1;
      [0, 0.5, 1].forEach(function (t) { var gy = y0 + (y1 - y0) * t; c.beginPath(); c.moveTo(P + 30, gy); c.lineTo(W - P - 30, gy); c.stroke(); });
      var pts = steps.map(function (st, i) {
        var px = n > 1 ? x0 + (x1 - x0) * i / (n - 1) : (x0 + x1) / 2, py = null;
        if (st.position) {
          var teams = Math.max(st.position, st.teams > 1 ? st.teams : 20);
          py = y0 + (y1 - y0) * (st.position - 1) / Math.max(1, teams - 1);
        }
        return [px, py];
      });
      for (var i = 1; i < n; i++) {
        if (pts[i - 1][1] == null || pts[i][1] == null) continue;
        c.beginPath(); c.moveTo(pts[i - 1][0], pts[i - 1][1]); c.lineTo(pts[i][0], pts[i][1]);
        c.setLineDash(steps[i - 1].club !== steps[i].club ? [10, 10] : []);
        c.strokeStyle = 'rgba(242,173,61,.85)'; c.lineWidth = 4; c.stroke();
      }
      c.setLineDash([]);
      var every = Math.max(1, Math.ceil(n / 10));
      steps.forEach(function (st, i) {
        var px = pts[i][0], py = pts[i][1], col = TONE[st.tone] || MUTED;
        if (py != null) {
          c.beginPath(); c.arc(px, py, i === n - 1 ? 12 : 9, 0, Math.PI * 2);
          c.fillStyle = st.tone === 'champ' ? GOLD : '#0b111b'; c.fill();
          c.lineWidth = 4; c.strokeStyle = col; c.stroke();
          c.textAlign = 'center'; c.fillStyle = st.tone === 'champ' ? GOLD : INK; c.font = font(19, 800);
          c.fillText(st.label || '', px, py - 20);
        }
        if (i % every === 0 || i === n - 1) {
          c.textAlign = 'center'; c.fillStyle = MUTED; c.font = font(17, 700);
          c.fillText(String(st.season || '').replace(/^20(\d\d)/, '$1'), px, y + gh - 36);
        }
      });
      c.textAlign = 'left';
      y += gh + 26;
    }

    // Path through clubs
    if (k.clubs && k.clubs.length) {
      c.font = font(28, 800);
      var lines = wrapLines(c, k.clubs.join('  →  '), W - 2 * P - 52);
      var ph = 74 + lines.length * 40;
      box(c, P, y, W - 2 * P, ph);
      title(c, k.pathTitle, P + 26, y + 46);
      c.fillStyle = INK; c.font = font(28, 800);
      lines.forEach(function (line, i) { c.fillText(line, P + 26, y + 92 + i * 40); });
      y += ph + 26;
    }

    // Trophies
    if (k.trophies && k.trophies.length) {
      c.font = font(26, 800);
      var tl = wrapLines(c, k.trophies.join('  ·  '), W - 2 * P - 52);
      var th = 74 + tl.length * 38;
      box(c, P, y, W - 2 * P, th);
      title(c, k.trophyTitle, P + 26, y + 46);
      c.fillStyle = GOLD; c.font = font(26, 800);
      tl.forEach(function (line, i) { c.fillText(line, P + 26, y + 90 + i * 38); });
      y += th + 26;
    }

    // Highlights
    var hs = k.highlights || [];
    if (hs.length) {
      var hh = 30 + hs.length * 50;
      box(c, P, y, W - 2 * P, hh);
      hs.forEach(function (row, i) {
        var yy = y + 54 + i * 50;
        c.fillStyle = MUTED; c.font = font(22, 600); c.fillText(row[0], P + 26, yy);
        c.fillStyle = INK; c.font = font(24, 800); c.textAlign = 'right';
        c.fillText(fit(c, row[1], W - 2 * P - 340), W - P - 26, yy); c.textAlign = 'left';
      });
      y += hh + 34;
    }

    c.fillStyle = MUTED; c.font = font(20, 600); c.textAlign = 'center';
    c.fillText(k.footer || d.footer || '', W / 2, y + 6);
    c.textAlign = 'left';
    return y + 44;
  }

  function save(canvas, name) {
    name = name || d.file || 'season-card.png';
    try {
      canvas.toBlob(function (blob) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = name;
        document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      }, 'image/png');
    } catch (e) { window.open(canvas.toDataURL('image/png')); }
  }

  function show(canvas, headingText, file) {
    var modal = document.createElement('div');
    modal.className = 'share-modal';
    var inner = document.createElement('div');
    inner.className = 'share-inner';
    var head = document.createElement('div');
    head.className = 'share-head';
    var heading = document.createElement('strong');
    heading.textContent = headingText || '';
    var saveButton = document.createElement('button');
    saveButton.type = 'button'; saveButton.className = 'share-save'; saveButton.textContent = d.save || 'Save';
    var closeButton = document.createElement('button');
    closeButton.type = 'button'; closeButton.className = 'share-close'; closeButton.textContent = d.close || 'Close';
    head.appendChild(heading); head.appendChild(saveButton); head.appendChild(closeButton);
    var hint = document.createElement('p');
    hint.className = 'share-hint'; hint.textContent = d.hint || '';
    inner.appendChild(head); inner.appendChild(hint); inner.appendChild(canvas);
    modal.appendChild(inner);
    document.body.appendChild(modal);
    function close() { modal.remove(); document.removeEventListener('keydown', onKey, true); }
    function onKey(e) {
      if (e.key === 'Escape') close();
      e.stopPropagation();
    }
    document.addEventListener('keydown', onKey, true);
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    closeButton.addEventListener('click', close);
    saveButton.addEventListener('click', function () { save(canvas, file); });
  }

  openers.forEach(function (opener) {
    var careerCard = opener.classList.contains('share-career');
    if (careerCard && !d.career) { opener.remove(); return; }
    opener.addEventListener('click', function () {
      opener.disabled = true;
      Promise.all([load(d.crest)].concat((d.medals || []).map(load))).then(function (list) {
        var img = { crest: list[0], medals: list.slice(1) };
        var paint = function (c) { return careerCard ? drawCareer(c, img, d.career) : draw(c, img); };
        var probe = document.createElement('canvas');
        probe.width = W; probe.height = 3200;
        var height = Math.ceil(paint(probe.getContext('2d')));
        var card = document.createElement('canvas');
        card.width = W; card.height = height;
        paint(card.getContext('2d'));
        show(card, careerCard ? d.career.heading : d.heading, careerCard ? d.career.file : d.file);
      }).catch(function () { }).then(function () { opener.disabled = false; });
    });
  });
})();
";

        /// <summary>Plays the season replay back (browser page only).</summary>
        public const string ReplayScript = @"(function () {
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function svg(tag, attrs) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  [].slice.call(document.querySelectorAll('.replay')).forEach(function (root) {
    var holder = root.querySelector('.replay-data');
    if (!holder) return;
    var d;
    try { d = JSON.parse(holder.textContent); } catch (e) { return; }
    var ms = d.matches || [];
    if (ms.length < 2) return;
    var known = ms.map(function (m) { return m.p; }).filter(function (p) { return p != null; });
    var most = 0;
    ms.forEach(function (m) { if (Number(m.pts) > most) most = Number(m.pts); });
    var top = Math.max(10, Math.ceil(most / 10) * 10);
    var W = 760, H = 240, L = 44, R = 44, T = 26, B = 46, n = ms.length;
    function px(i) { return L + (W - L - R) * (n > 1 ? i / (n - 1) : 0.5); }
    function py(v) { return T + (H - T - B) * (1 - v / top); }

    var bar = el('div', 'replay-controls');
    var play = el('button', 'replay-play', d.play); play.type = 'button';
    var restart = el('button', 'replay-restart', d.restart); restart.type = 'button';
    var speed = el('select', 'replay-speed');
    [1, 2, 4].forEach(function (s) { var o = el('option', null, d.speed + ' ×' + s); o.value = String(s); speed.appendChild(o); });
    var slider = el('input', 'replay-slider'); slider.type = 'range'; slider.min = '0'; slider.max = String(n - 1); slider.value = '0';
    bar.appendChild(play); bar.appendChild(restart); bar.appendChild(speed); bar.appendChild(slider);

    var board = el('div', 'replay-board');
    var match = el('div', 'replay-match');
    var round = el('span', 'replay-round'); var date = el('span', 'replay-date');
    var line = el('p', 'replay-line'); var score = el('b', 'replay-score'); var opp = el('span', 'replay-opp');
    line.appendChild(score); line.appendChild(opp);
    var events = el('div', 'replay-events');
    match.appendChild(round); match.appendChild(date); match.appendChild(line); match.appendChild(events);
    var stats = el('dl', 'replay-stats');
    function stat(label) { var w = el('div'); w.appendChild(el('dt', null, label)); var v = el('dd'); w.appendChild(v); stats.appendChild(w); return v; }
    var sPos = known.length ? stat(d.position) : null, sPts = stat(d.points), sRec = stat(d.record);
    if (!sPos) stats.className = 'replay-stats two';
    board.appendChild(match); board.appendChild(stats);

    var chart = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, 'class': 'replay-chart', role: 'img' });
    [0, top / 2, top].forEach(function (v) {
      chart.appendChild(svg('line', { x1: L, x2: W - R, y1: py(v), y2: py(v), 'class': 'rp-grid' }));
      var t = svg('text', { x: L - 10, y: py(v) + 4, 'class': 'rp-axis' }); t.textContent = String(v); chart.appendChild(t);
    });
    var unit = svg('text', { x: L, y: 12, 'class': 'rp-unit' }); unit.textContent = d.points; chart.appendChild(unit);
    var strip = svg('g', {}); chart.appendChild(strip);
    var area = svg('polygon', { 'class': 'rp-area', points: '' }); chart.appendChild(area);
    var path = svg('polyline', { 'class': 'rp-line', points: '' }); chart.appendChild(path);
    var dot = svg('circle', { r: 8, 'class': 'rp-dot', cx: px(0), cy: py(0) }); chart.appendChild(dot);
    var tag = svg('text', { 'class': 'rp-tag', x: px(0), y: py(0) - 14 }); chart.appendChild(tag);
    var bw = Math.max(2, (W - L - R) / n - 2);
    var bars = ms.map(function (m, i) {
      var r = svg('rect', { x: px(i) - bw / 2, y: H - 30, width: bw, height: 14, rx: 2, 'class': 'rp-res ' + (m.r === 'W' ? 'w' : m.r === 'D' ? 'd' : 'l') });
      r.style.opacity = '0'; strip.appendChild(r); return r;
    });

    root.innerHTML = '';
    root.appendChild(bar); root.appendChild(board); root.appendChild(chart);

    var at = 0, timer = null;
    function show(i) {
      at = Math.max(0, Math.min(n - 1, i));
      slider.value = String(at);
      var m = ms[at], pts = [px(0) + ',' + py(0)], w = 0, dr = 0, l = 0, lastPos = null, now = 0;
      for (var k = 0; k <= at; k++) {
        var x = ms[k];
        if (x.r === 'W') w++; else if (x.r === 'D') dr++; else l++;
        if (x.p != null) lastPos = x.p;
        now = Number(x.pts) || 0;
        pts.push(px(k) + ',' + py(now));
      }
      bars.forEach(function (b, k) { b.style.opacity = k <= at ? '1' : '0'; });
      path.setAttribute('points', pts.join(' '));
      area.setAttribute('points', pts.join(' ') + ' ' + px(at) + ',' + py(0) + ' ' + px(0) + ',' + py(0));
      dot.setAttribute('cx', px(at)); dot.setAttribute('cy', py(now));
      tag.setAttribute('x', px(at)); tag.setAttribute('y', py(now) - 14); tag.textContent = String(now);
      round.textContent = d.round + ' ' + (at + 1) + ' / ' + n;
      date.textContent = m.d || '';
      score.textContent = m.s; score.className = 'replay-score ' + (m.r === 'W' ? 'w' : m.r === 'D' ? 'd' : 'l');
      opp.textContent = (m.h ? d.home : d.away) + ' · ' + m.o;
      events.innerHTML = '';
      (m.e || []).forEach(function (t) { events.appendChild(el('span', null, t)); });
      if (sPos) sPos.textContent = lastPos != null ? String(lastPos) : '-';
      sPts.textContent = String(m.pts);
      sRec.textContent = w + '-' + dr + '-' + l;
    }
    function stop() { if (timer) clearInterval(timer); timer = null; play.textContent = d.play; }
    function start() {
      if (at >= n - 1) show(0);
      stop();
      play.textContent = d.pause;
      timer = setInterval(function () {
        if (at >= n - 1) { stop(); return; }
        show(at + 1);
      }, 900 / Number(speed.value || 1));
    }
    play.addEventListener('click', function () { if (timer) stop(); else start(); });
    restart.addEventListener('click', function () { stop(); show(0); start(); });
    speed.addEventListener('change', function () { if (timer) start(); });
    slider.addEventListener('input', function () { stop(); show(Number(slider.value)); });
    show(n - 1);
  });
})();
";

        /// <summary>The AI box of the browser page (AI edition): copy the request, paste the answer, show it, keep it in this browser.</summary>
        public const string AiScript = @"(function () {
  var box = document.querySelector('.ai-box');
  if (!box) return;
  var d = box.dataset, store = 'srai:' + (d.key || '');
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var status = box.querySelector('.ai-status');
  function say(t) { if (status) status.textContent = t; }
  function parse(text) {
    if (!text) return null;
    var a = text.indexOf('{'), b = text.lastIndexOf('}');
    if (a < 0 || b <= a) return null;
    try { var o = JSON.parse(text.slice(a, b + 1)); return o && typeof o === 'object' ? o : null; } catch (e) { return null; }
  }
  var personas = {}; try { personas = JSON.parse(d.personas || '{}'); } catch (e) {}
  var avatars = ['🦁','🐯','🦊','🐻','🐼','🐸','🐧','🦉','🐺','🐙','🦄','🐝','⚽','🧢','🧣','📣'];
  function apply(o) {
    var applied = false;
    var feed = document.querySelector('.fans-feed');
    if (feed && Array.isArray(o.fans) && o.fans.length) {
      var posts = o.fans.filter(function (p) { return p && p.text; }).slice(0, 20);
      posts.sort(function (x, y) { return (Number(y.likes) || 0) - (Number(x.likes) || 0); });
      feed.innerHTML = '';
      posts.forEach(function (p, i) {
        var tone = p.tone === 'pos' ? 'tpos' : p.tone === 'neg' ? 'tneg' : 'tmid';
        var li = el('li', 'fan-post ' + tone);
        li.appendChild(el('span', 'fan-avatar', avatars[i % avatars.length]));
        var body = el('div', 'fan-body');
        var head = el('p', 'fan-head'); head.appendChild(el('b', null, String(p.nick || 'fan').slice(0, 30)));
        var key = String(p.persona || '').toLowerCase();
        if (personas[key]) { var label = key === 'onepick' && !p.player ? (personas['onepick.any'] || personas[key]) : personas[key].replace('{player}', String(p.player || '')); head.appendChild(el('i', 'fan-persona p-' + key, label)); }
        if (i < 3) head.appendChild(el('em', null, '🔥'));
        body.appendChild(head);
        body.appendChild(el('p', 'fan-text', String(p.text).slice(0, 400)));
        var replies = Array.isArray(p.replies) ? p.replies.slice(0, 3) : [];
        body.appendChild(el('p', 'fan-meta', '👍 ' + (Number(p.likes) || 0) + ' · 💬 ' + replies.length));
        if (replies.length) {
          var ul = el('ul', 'fan-replies');
          replies.forEach(function (r) { if (!r || !r.text) return; var rl = el('li'); rl.appendChild(el('b', null, String(r.nick || 'fan').slice(0, 30))); rl.appendChild(document.createTextNode(' ' + String(r.text).slice(0, 200))); ul.appendChild(rl); });
          body.appendChild(ul);
        }
        li.appendChild(body); feed.appendChild(li);
      });
      var note = feed.parentNode && feed.parentNode.querySelector(':scope > .note');
      if (note && d.fansNote) note.textContent = d.fansNote.replace('{engine}', 'AI');
      applied = true;
    }
    var paper = o.newspaper;
    if (paper && typeof paper === 'object') {
      [['headline', '.paper-head'], ['subhead', '.paper-sub'], ['lead', '.paper-lead']].forEach(function (pair) {
        if (paper[pair[0]]) document.querySelectorAll(pair[1]).forEach(function (n) { n.textContent = String(paper[pair[0]]); });
      });
      if (paper.quote) document.querySelectorAll('.paper-quote p').forEach(function (n) { n.textContent = '“' + paper.quote + '”'; });
      applied = true;
    }
    var qa = Array.isArray(o.interview) ? o.interview.filter(function (x) { return x && x.q && x.a; }) : [];
    var colObj = o.column && typeof o.column === 'object' && !Array.isArray(o.column) ? o.column : null;
    var col = colObj && Array.isArray(colObj.paragraphs) ? colObj.paragraphs : Array.isArray(o.column) ? o.column : (typeof o.column === 'string' ? [o.column] : []);
    col = col.filter(function (x) { return typeof x === 'string' && x.trim(); });
    function hue(n) { var h = 17; for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) | 0; return Math.abs(h % 360); }
    function avatar(name) { var a = el('span', 'pq-avatar', (name || '?').trim().charAt(0) || '?'); a.style.setProperty('--h', hue(name || '')); return a; }
    if (qa.length || col.length) {
      var old = document.querySelector('.ai-corner'); if (old) old.parentNode.removeChild(old);
      var sec = el('section', 'ai-corner');
      if (qa.length) {
        var pr = el('div', 'presser'), head = el('header', 'presser-head');
        head.appendChild(el('span', 'presser-tag', '🎙️ PRESS CONFERENCE')); head.appendChild(el('h3', null, d.cornerInterview || 'Q&A'));
        head.appendChild(el('p', null, (d.cornerByline || '').replace('{engine}', 'AI'))); pr.appendChild(head);
        var ol = el('ol', 'presser-list');
        qa.slice(0, 8).forEach(function (x) {
          var li = el('li'), q = el('div', 'pq'), who = String(x.reporter || '기자');
          q.appendChild(avatar(who));
          var qb = el('div', 'pq-body'), qw = el('p', 'pq-who'); qw.appendChild(el('b', null, who)); if (x.outlet) qw.appendChild(el('span', null, String(x.outlet)));
          qb.appendChild(qw); qb.appendChild(el('p', 'pq-text', String(x.q))); q.appendChild(qb); li.appendChild(q);
          var a = el('div', 'pa'), ab = el('div', 'pa-body'); ab.appendChild(el('p', 'pa-who', d.cornerManager || '')); ab.appendChild(el('p', 'pa-text', String(x.a)));
          a.appendChild(ab); a.appendChild(el('span', 'pa-avatar pa-blank', '⚽')); li.appendChild(a); ol.appendChild(li);
        });
        pr.appendChild(ol); sec.appendChild(pr);
      }
      if (col.length) {
        var art = el('article', 'col');
        art.appendChild(el('p', 'col-kicker', 'COLUMN · ' + (d.cornerColumn || '')));
        art.appendChild(el('h3', 'col-title', (colObj && colObj.title) || d.cornerColumn || ''));
        if (colObj && colObj.columnist) {
          var by = el('p', 'col-byline'); by.appendChild(avatar(String(colObj.columnist))); by.appendChild(el('b', null, String(colObj.columnist)));
          if (colObj.outlet) by.appendChild(el('span', null, String(colObj.outlet))); art.appendChild(by);
        }
        var body = el('div', 'col-body');
        col.slice(0, 6).forEach(function (t, i) {
          body.appendChild(el('p', null, t));
          if (i === 0 && colObj && colObj.pullquote) body.appendChild(el('blockquote', 'col-pull', '“' + colObj.pullquote + '”'));
        });
        art.appendChild(body); sec.appendChild(art);
      }
      sec.appendChild(el('p', 'note', d.cornerNote || ''));
      box.parentNode.insertBefore(sec, box);
      applied = true;
    }
    if (Array.isArray(o.rivalfans) && o.rivalfans.length && feed) {
      var oldR = document.querySelector('.rivalfans'); if (oldR) oldR.parentNode.removeChild(oldR);
      var rs = el('section', 'rivalfans'); rs.appendChild(el('h4', null, d.rivalTitle || ''));
      var rl = el('ul');
      o.rivalfans.filter(function (x) { return x && x.text; }).slice(0, 8).forEach(function (x) {
        var li = el('li'); li.appendChild(avatar(String(x.team || '?')));
        var dv = el('div'), hp = el('p'); hp.appendChild(el('b', null, String(x.nick || 'fan'))); hp.appendChild(el('i', null, String(x.team || '')));
        dv.appendChild(hp); dv.appendChild(el('p', 'rf-text', String(x.text))); li.appendChild(dv); rl.appendChild(li);
      });
      rs.appendChild(rl); feed.parentNode.parentNode.insertBefore(rs, feed.parentNode.nextSibling); applied = true;
    }
    if (o.documentary && o.documentary.title) {
      var oldD = document.querySelector('.docu'); if (oldD) oldD.parentNode.removeChild(oldD);
      var ds = el('section', 'docu'), poster = el('div', 'docu-poster');
      poster.appendChild(el('span', 'docu-kicker', d.docuKicker || 'DOCUMENTARY')); poster.appendChild(el('h3', null, String(o.documentary.title)));
      poster.appendChild(el('p', null, String(o.documentary.tagline || ''))); ds.appendChild(poster);
      var eps = el('ol', 'docu-eps');
      (Array.isArray(o.documentary.episodes) ? o.documentary.episodes : []).slice(0, 8).forEach(function (ep, i) {
        var li = el('li'); li.appendChild(el('b', null, String(i + 1))); var dv = el('div'); dv.appendChild(el('strong', null, String(ep.title || ''))); dv.appendChild(el('p', null, String(ep.summary || ''))); li.appendChild(dv); eps.appendChild(li);
      });
      ds.appendChild(eps);
      var paperEl = document.querySelector('.paper');
      if (paperEl) paperEl.parentNode.insertBefore(ds, paperEl.nextSibling); else box.parentNode.insertBefore(ds, box);
      applied = true;
    }
    return applied;
  }
  var prompt = box.querySelector('.ai-prompt');
  box.querySelector('.ai-copy').addEventListener('click', function () {
    var text = prompt ? prompt.value : '';
    function fallback() { prompt.hidden = false; prompt.select(); try { document.execCommand('copy'); } catch (e) {} prompt.hidden = true; say(d.copied || 'OK'); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { say(d.copied || 'OK'); }, fallback);
    else fallback();
  });
  var answer = box.querySelector('.ai-answer');
  box.querySelector('.ai-apply').addEventListener('click', function () {
    var o = parse(answer.value);
    if (!o || !apply(o)) { say(d.failed || '?'); return; }
    try { localStorage.setItem(store, answer.value); } catch (e) {}
    say(d.done || 'OK');
  });
  box.querySelector('.ai-clear').addEventListener('click', function () {
    try { localStorage.removeItem(store); } catch (e) {}
    location.reload();
  });
  try { var kept = localStorage.getItem(store); if (kept) { var o = parse(kept); if (o && apply(o)) { answer.value = kept; say(d.done || ''); } } } catch (e) {}
})();
";

        public const string Script = @"(function () {
  var pages = [].slice.call(document.querySelectorAll('.page'));
  function current() { return pages.filter(function (p) { return p.offsetParent !== null; })[0] || pages[0]; }
  function go(link) { if (link) { location.hash = link.getAttribute('href'); window.scrollTo(0, 0); } }
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var page = current(); if (!page) return;
    if (e.key === 'ArrowRight') go(page.querySelector('.pager .next'));
    if (e.key === 'ArrowLeft') go(page.querySelector('.pager .previous'));
  });
  function countUp(el) {
    if (el.getAttribute('data-counted')) return;
    var m = el.textContent.trim().match(/^(\d{1,5})(\D{0,3})$/);
    el.setAttribute('data-counted', '1');
    if (!m || +m[1] < 3) return;
    var end = +m[1], suffix = m[2], start = null;
    function step(t) { if (!start) start = t; var k = Math.min(1, (t - start) / 750);
      el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))) + suffix; if (k < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  function animate() { var page = current(); if (page) [].forEach.call(page.querySelectorAll('.tile .value,.badge-tally b,.heat strong'), countUp); }
  window.addEventListener('hashchange', function () { setTimeout(animate, 40); });
  animate();
  [].forEach.call(document.querySelectorAll('ul.badges'), function (list) {
    var items = [].slice.call(list.children), cats = [];
    items.forEach(function (li) { var c = li.getAttribute('data-cat'); if (c && cats.indexOf(c) < 0) cats.push(c); });
    if (cats.length < 2) return;
    var bar = document.createElement('div'); bar.className = 'badge-filter';
    function add(label, cat) {
      var b = document.createElement('button'); b.type = 'button';
      var n = cat ? items.filter(function (li) { return li.getAttribute('data-cat') === cat; }).length : items.length;
      b.textContent = label + ' ' + n;
      b.onclick = function () {
        [].forEach.call(bar.children, function (x) { x.classList.remove('on'); }); b.classList.add('on');
        items.forEach(function (li) { li.style.display = !cat || li.getAttribute('data-cat') === cat ? '' : 'none'; });
      };
      bar.appendChild(b); return b;
    }
    add(list.getAttribute('data-all') || 'All', null).classList.add('on');
    cats.forEach(function (c) { add(c, c); });
    list.parentNode.insertBefore(bar, list);
  });
  var up = document.createElement('button'); up.className = 'to-top'; up.type = 'button'; up.setAttribute('aria-label', 'Top'); up.textContent = '↑';
  up.onclick = function () { window.scrollTo({ top: 0, behavior: 'smooth' }); }; document.body.appendChild(up);
  var bar = document.createElement('div'); bar.className = 'read-progress'; document.body.appendChild(bar);
  window.addEventListener('scroll', function () {
    var h = document.documentElement, room = h.scrollHeight - h.clientHeight;
    up.classList.toggle('show', h.scrollTop > 600); bar.style.width = (room > 0 ? h.scrollTop / room * 100 : 0) + '%';
  }, { passive: true });
  var hintText = document.body.getAttribute('data-keys');
  if (hintText && pages.length > 1) {
    var hint = document.createElement('div'); hint.className = 'key-hint';
    hint.innerHTML = '<kbd>←</kbd> <kbd>→</kbd> ' + hintText.replace(/[<>&]/g, '');
    document.body.appendChild(hint);
    setTimeout(function () { hint.classList.add('show'); }, 600);
    setTimeout(function () { hint.classList.remove('show'); }, 4200);
  }
})();";
    }
}
