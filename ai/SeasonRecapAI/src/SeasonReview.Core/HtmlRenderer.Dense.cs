namespace SeasonReview
{
    // recap-dense-v1 (jacob 12-12 "너무 다 큼지막해서 눈에안들어와", 먹빛 feel): one clear type scale —
    // 12 / 13.5 / 15 / 18 / 26 / 40 (hero only). Smaller hero, four tiles in one row, two-column facts
    // on wide screens, tighter rows. Comes after every other theme layer so it wins.
    internal sealed partial class HtmlRenderer
    {
        private const string DenseStyles = @"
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
