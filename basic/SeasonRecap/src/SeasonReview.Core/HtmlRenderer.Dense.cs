namespace SeasonReview
{
    // recap-dense-v1 (jacob 12-12 "너무 다 큼지막해서 눈에안들어와", 먹빛 feel): one clear type scale —
    // 12 / 13.5 / 15 / 18 / 26 / 40 (hero only). Smaller hero, four tiles in one row, two-column facts
    // on wide screens, tighter rows. Comes after every other theme layer so it wins.
    internal sealed partial class HtmlRenderer
    {
        private const string DenseStyles = @"
/* yu5-results-pro */
.y5-results { margin-top:12px; padding-top:12px; border-top:1px solid var(--hair); font-variant-numeric:tabular-nums; }
.y5-rhead,.y5-game>div { display:flex; justify-content:space-between; align-items:center; gap:6px; font-size:12px; color:var(--muted); }
.y5-rhead { flex-wrap:wrap; border-left:3px solid var(--gold); padding-left:8px; margin-bottom:8px; }
.y5-results strong { color:var(--ink); font-size:13px; }
.y5-rgrid { display:grid; gap:6px; grid-template-columns:repeat(auto-fit,minmax(min(100%,124px),1fr)); }
.y5-game { --tone:var(--muted); background:var(--soft); padding:6px 8px; border-top:2px solid var(--tone); }
.y5-game.y5-W { --tone:var(--gain); } .y5-game.y5-L { --tone:var(--cost); }
.y5-game b { color:var(--tone); white-space:nowrap; }
.y5-game strong { min-width:0; overflow-wrap:anywhere; font-weight:600; font-size:12px; }
.y5-game>div+div b { font-size:16px; color:var(--ink); }
/* yu5-player-pro */
.pcd .y5-ranks { background:var(--panel); color:var(--ink); padding:8px; margin:8px -6px 0; font-size:11px; text-align:left; font-variant-numeric:tabular-nums; }
.y5-ranks>span { float:right; color:var(--muted); }
.y5-ranks>strong { color:var(--gold); border-left:2px solid currentColor; padding-left:4px; }
.y5-ranks>div { display:grid; grid-template-columns:auto 1fr auto; text-align:right; gap:4px; margin-top:6px; }
.y5-ranks>div>span:first-child { color:var(--muted); text-align:left; }
.y5-ranks>div>i { grid-column:1/-1; position:relative; background:var(--line); height:3px; }
.y5-ranks i i:first-child { display:block; height:100%; background:var(--gold); }
.y5-ranks i i+i { position:absolute; height:7px; width:1px; top:-2px; background:var(--ink); }
/* yu5-ach-pro */
.badge-near.y5-near { border:none; padding:8px 0; font-variant-numeric:tabular-nums; }
.badge-near.y5-near h4 { display:flex; justify-content:space-between; flex-wrap:wrap; border-left:3px solid var(--gold); padding-left:8px; color:var(--ink); font-size:13px; }
.y5-near h4 span { color:var(--muted); font-size:12px; font-weight:400; }
.y5-near ul,.chal-list.y5-goals { gap:8px; grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr)); }
.y5-near li,.y5-goals li.badge { border:1px solid var(--hair); border-radius:2px; padding:12px; background:var(--soft); }
.y5-near li { display:grid; grid-template-columns:1fr auto; gap:6px; font-size:13px; }
.y5-near li>b { font-size:18px; font-weight:800; }
.y5-near li>span:not(.badge-pop) { grid-column:1/-1; color:var(--muted); font-size:12px; }
.y5-near .badge-bar { position:relative; overflow:visible; height:4px; width:100%; border-radius:0; }
.y5-near .badge-bar>span { border-radius:0; background:var(--gold); }
.y5-near .badge-bar i { position:absolute; top:-3px; height:10px; width:1px; background:var(--ink); }
.y5-goals li.chal-done { background:var(--panel); }
.chal-list.y5-goals .chal-going .chal-state { color:var(--gold); }
.chal-list.y5-goals .chal-done .chal-state { color:var(--gain); }
.chal-list.y5-goals .chal-missed .chal-state { color:var(--cost); }
body { line-height:1.5; }
.hero { min-height:0; gap:22px; padding:24px 30px; }
.hero h1 { font-size:clamp(28px,3.4vw,40px); line-height:1.12; }
.hero h2 { font-size:clamp(15px,1.5vw,18px); font-weight:600; }
.hero-tiles { grid-template-columns:repeat(4,minmax(0,1fr)); gap:8px; }
.hero-tiles .tile { padding:10px 12px; }
.tile .value,.hero-tiles .tile .value { font-size:clamp(20px,2vw,26px); }
.pane > p:first-child,.pane > .stamps + p { font-size:14px; line-height:1.55; max-width:760px; }
.pane > h3,.group > h3 { font-size:14px; padding-bottom:7px; }
.facts>div { padding:5px 4px; font-size:13.5px; }
/* facts-col-v1 (jacob 12-16, 주요 출전 명단): a long value no longer squeezes its label to one letter per line */
@media (min-width:521px) { .facts>div { grid-template-columns:minmax(min(6.5em,42%),auto) minmax(min(6em,50%),auto); } }
.facts dt,.facts dd { word-break:keep-all; overflow-wrap:anywhere; }
@media (min-width:1100px) {
 .pane:not(.finance-summary) > .facts,.group:not(.finance-summary) > .facts { max-width:none; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); column-gap:28px; }
 html .page-injuries .pane > .facts { grid-template-columns:repeat(auto-fit,minmax(min(100%,132px),1fr)); column-gap:8px; }
 html .transfer-metrics .facts { grid-template-columns:repeat(5,minmax(0,1fr)); column-gap:10px; }
 html .lineup-split .pane > .facts { grid-template-columns:minmax(0,1fr); }
}
table { font-size:13.5px; } th,td { padding:5px 9px; }
.glance-card { min-height:0; }
.level-title { font-size:18px; }
.level-badge strong { font-size:26px; }
.headline h4 { font-size:15px; }
@media (max-width:825px) {
 .hero { padding:20px; min-height:0; }
 .hero-tiles { grid-template-columns:repeat(2,minmax(0,1fr)); }
}
";
    }
}
