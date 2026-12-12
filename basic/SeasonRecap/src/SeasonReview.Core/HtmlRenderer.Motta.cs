using System.Linq;
using System.Text;

namespace SeasonReview
{
    // motta-v1 (jacob 12-11 "이거 학습해" + "ui나 이런것도 고칠거있음 고치고", picked "전부 넣기"): ideas learned from MOTTA's
    // season recap v0.6.25, redrawn our own way. The cover leads with the numbers and a trophy row (won in gold, the rest
    // as grey shadows), the season flow shows every game as a W/D/L chip with a "my match of the season" pick, and wide
    // screens get every page in one list on the left.
    internal sealed partial class HtmlRenderer
    {
        private const string CupPath = "<svg class=\"trow-cup\" viewBox=\"0 0 40 46\" aria-hidden=\"true\"><path d=\"M10 4h20v10c0 7-4 12-10 12S10 21 10 14z M10 7H4c0 6 3 9 7 9 M30 7h6c0 6-3 9-7 9\"/><rect x=\"17\" y=\"26\" width=\"6\" height=\"8\"/><rect x=\"11\" y=\"34\" width=\"18\" height=\"6\" rx=\"1\"/></svg>";

        /// <summary>Won trophies in gold, and what was played for but not (yet) won as grey shadows, in one row.</summary>
        private void WriteTrophyRow(StringBuilder h, TrophyShelf shelf)
        {
            if (shelf.Competitions.Count == 0 && shelf.Entered.Count == 0) return;
            h.AppendLine("<section class=\"trow\">");
            if (shelf.Competitions.Count > 0)
            {
                h.Append("<div class=\"trow-set won\"><h3>").Append(E(shelf.Title)).AppendLine("</h3><ul>");
                foreach (var trophy in shelf.Competitions)
                {
                    h.Append("<li>");
                    var image = _art.TrophyOrDrawn(trophy);   // drawn-trophy-v1
                    if (image?.Bytes != null) TrophyArt(h, image, "cup trophy-art");
                    else h.Append(CupPath);
                    h.Append("<span>").Append(E(shelf.Caption(trophy))).AppendLine("</span></li>");
                }
                h.AppendLine("</ul></div>");
            }
            if (shelf.Entered.Count > 0)
            {
                h.Append("<div class=\"trow-set miss\"><h3>").Append(E(shelf.EnteredTitle)).AppendLine("</h3><ul>");
                foreach (var (name, note) in shelf.Entered)
                {
                    h.Append("<li>");
                    var image = _art.Trophy(name);
                    if (image?.Bytes != null) TrophyArt(h, image, "cup trophy-art");
                    else h.Append(CupPath);
                    h.Append("<span><b>").Append(E(name)).Append("</b>");
                    if (!string.IsNullOrEmpty(note)) h.Append("<small>").Append(E(note)).Append("</small>");
                    h.AppendLine("</span></li>");
                }
                h.AppendLine("</ul></div>");
            }
            h.AppendLine("</section>");
        }

        /// <summary>Every game as a chip, a row a month; clicking a chip keeps it as "my match of the season".</summary>
        private void WriteSeasonFlow(StringBuilder h, SeasonFlow flow)
        {
            h.Append("<div class=\"flow\" data-flow=\"").Append(E(flow.StoreKey)).AppendLine("\">");
            h.AppendLine("<div class=\"flow-grid\">");
            foreach (var month in flow.Months)
            {
                h.Append("<div class=\"flow-row\"><span class=\"flow-m\">").Append(E(month.Month)).Append("</span><span class=\"flow-chips\">");
                foreach (var g in month.Games)
                {
                    string css = g.Outcome == 'W' ? "w" : g.Outcome == 'L' ? "l" : "d";
                    h.Append("<button type=\"button\" class=\"flow-chip ").Append(css).Append(g.Auto ? " auto" : "").Append(g.Cup ? " cup" : "")
                        .Append("\" data-g=\"").Append(E(g.Id)).Append("\" data-score=\"").Append(E(g.Score)).Append("\" data-opp=\"").Append(E(g.Opponent))
                        .Append("\" data-meta=\"").Append(E(g.Meta)).Append("\" title=\"").Append(E(g.Score + " " + g.Opponent + " · " + g.Meta)).Append("\">")
                        .Append(E(g.Score));
                    if (g.Cup) h.Append("<i>").Append(E(flow.CupMark)).Append("</i>");
                    h.Append("</button>");
                }
                h.Append("</span><span class=\"flow-sum\">").Append(E(month.Summary)).AppendLine("</span></div>");
            }
            h.AppendLine("</div>");
            h.Append("<p class=\"note\">").Append(E(flow.Legend)).AppendLine("</p>");
            if (_interactive)
                h.Append("<div class=\"flow-pick\" hidden><h4>").Append(E(flow.PickTitle)).Append("</h4><p class=\"flow-pick-empty\">").Append(E(flow.PickHint))
                    .Append("</p><div class=\"flow-pick-card\" hidden><b class=\"fp-score\"></b><span class=\"fp-opp\"></span><small class=\"fp-meta\"></small>")
                    .Append("<button type=\"button\" class=\"fp-clear\">").Append(E(flow.PickClear)).AppendLine("</button></div></div>");
            h.AppendLine("</div>");
        }

        /// <summary>Every page in one list, grouped like the tabs; shown instead of the tabs on wide screens.</summary>
        private void WriteRail(StringBuilder h)
        {
            if (_pages.Count < 2) return;
            h.Append("<nav class=\"rail\" aria-label=\"").Append(E(_doc.RailTitle ?? _doc.SectionMenu)).AppendLine("\">");
            int lastGroup = -1;
            for (int index = 0; index < _pages.Count; index++)
            {
                var section = _pages[index];
                if (section.TabGroup != lastGroup)
                {
                    lastGroup = section.TabGroup;
                    string group = section.TabGroup >= 0 && section.TabGroup < _doc.TabGroupNames.Count ? _doc.TabGroupNames[section.TabGroup] : null;
                    if (!string.IsNullOrEmpty(group)) h.Append("<p class=\"rail-g\">").Append(E(group)).AppendLine("</p>");
                }
                h.Append("<a href=\"#").Append(E(section.Id)).Append("\" class=\"tab-").Append(index + 1).Append("\"><span>")
                    .Append(E(section.TabLabel ?? section.Title)).Append("</span><i>").Append(index + 1).AppendLine("</i></a>");
            }
            h.AppendLine("</nav>");
        }
    }

    internal static class MottaTheme
    {
        public const string Styles = @"
/* motta-v1: cover notice strip, trophy row, compact spotlight, season flow, wide-screen page list */
.notice.strip { margin:0 0 12px; padding:8px 14px; border-radius:8px; font-size:14px; }
.trow { display:flex; flex-wrap:wrap; gap:14px; margin:12px 0 4px; }
.trow-set { flex:1 1 100%; display:flex; align-items:center; flex-wrap:wrap; gap:10px 22px; min-width:0; padding:10px 16px; border:1px solid var(--line); border-radius:12px; background:var(--panel); }
.trow-set h3 { flex:0 0 auto; margin:0; font-size:13px; color:var(--muted); font-weight:700; letter-spacing:.04em; }
.trow-set ul { display:flex; flex-wrap:wrap; gap:16px; margin:0; padding:0; list-style:none; }
.trow-set li { display:flex; align-items:center; gap:10px; font-size:13.5px; }
.trow-set li > span { display:flex; flex-direction:column; gap:2px; color:var(--ink); font-weight:700; line-height:1.3; }
.trow-set li small { color:var(--muted); font-weight:600; font-size:12px; }
.trow-set .trophy-display { --trophy-height:56px; width:48px; }
.trow-cup { box-sizing:border-box; width:48px; height:56px; padding:9px 7px 8px; border-radius:6px; fill:var(--gold); background:radial-gradient(80% 70% at 50% 35%, rgba(234,179,8,.22), rgba(0,0,0,.35) 75%); box-shadow:inset 0 0 0 1px rgba(234,179,8,.35); }
.trow-set.miss .trophy-display, .trow-set.miss .trow-cup { filter:grayscale(1) brightness(.45); opacity:.55; }
.trow-set.miss .trow-cup { fill:var(--muted); }
.spotlight.compact { display:flex; flex-wrap:wrap; gap:8px; margin:18px 0 4px; }
.spotlight.compact .spot { padding:8px 14px; border-radius:999px; gap:8px; box-shadow:none; }
.spotlight.compact .spot:after { display:none; }
.spotlight.compact .spot-ico { font-size:16px; } .spotlight.compact .spot-copy b { font-size:14px; } .spotlight.compact .spot-copy small { display:none; } .spotlight.compact .spot i { font-size:14px; }
.flow { margin:6px 0 4px; }
.flow-grid { display:grid; grid-template-columns:44px minmax(0,max-content) max-content; align-items:center; gap:6px 16px; }
.flow-row { display:contents; }
.flow-m { color:var(--muted); font-weight:700; font-size:13px; }
.flow-chips { display:flex; flex-wrap:wrap; gap:5px; }
.flow-sum { color:var(--muted); font-size:12.5px; font-variant-numeric:tabular-nums; white-space:nowrap; }
.flow-chip { position:relative; min-width:46px; height:30px; padding:0 8px; border:0; border-radius:6px; font:700 12.5px/30px inherit; font-family:inherit; color:#fff; cursor:pointer; font-variant-numeric:tabular-nums; }
.flow-chip.w { background:#258550; } .flow-chip.d { background:#6d727a; } .flow-chip.l { background:#c44a40; }
.flow-chip.auto { outline:2px solid #f2b134; outline-offset:1px; box-shadow:inset 0 0 0 1px rgba(0,0,0,.35); }   /* fixed gold on every look (Fable FIX-1) */
.flow-chip.picked { box-shadow:0 0 0 3px #5fd0ff; }
.flow-chip.auto.picked { box-shadow:inset 0 0 0 1px rgba(0,0,0,.35), 0 0 0 5px #5fd0ff; }
.flow-chip i { position:absolute; top:-8px; right:-4px; font-style:normal; font-size:11px; line-height:14px; padding:0 4px; border-radius:6px; background:var(--panel); color:var(--ink); border:1px solid var(--line); }
.flow-chip:hover { filter:brightness(1.12); }
.flow-pick[hidden], .flow-pick-card[hidden], .flow-pick-empty[hidden] { display:none !important; }
.flow-pick { margin-top:12px; padding:12px 14px; border:1px dashed var(--line); border-radius:10px; }
.flow-pick h4 { margin:0 0 6px; font-size:14px; }
.flow-pick-empty { margin:0; color:var(--muted); font-size:13px; }
.flow-pick-card { display:flex; align-items:baseline; flex-wrap:wrap; gap:6px 12px; }
.flow-pick-card .fp-score { font-size:26px; } .flow-pick-card .fp-opp { font-weight:700; font-size:16px; } .flow-pick-card .fp-meta { color:var(--muted); }
.fp-clear { margin-left:auto; border:1px solid var(--line); background:transparent; color:var(--muted); border-radius:6px; padding:3px 10px; cursor:pointer; font:inherit; font-size:12px; }
html[data-theme=paper] .rail-g, html[data-theme=paper] .rail a i { color:#555; opacity:1; }
.page-summary .facts>div { grid-template-columns:minmax(120px,max-content) minmax(0,1fr); }
.page-summary .facts dd { text-align:left; }
.bigm-card.goals { background:linear-gradient(135deg,rgba(var(--acc-rgb),.18),var(--panel) 60%); } .bigm-card.goals .bigm-label { color:var(--gold); }
.rail { display:none; }
@media (min-width:1560px) {
  main.wrap { width:min(1280px, calc(100vw - 272px)); margin-left:max(232px, calc((100vw - 1280px) / 2)); margin-right:auto; }
  .rail { display:block; position:fixed; top:var(--rail-top,64px); left:max(16px, calc((100vw - 1280px) / 2 - 216px)); width:196px; max-height:calc(100vh - var(--rail-top,64px) - 16px); overflow:auto; padding:6px 0; font-size:13.5px; z-index:40; }
  .rail-g { margin:12px 12px 4px; color:var(--faint); font-size:11.5px; font-weight:700; letter-spacing:.06em; }
  .rail a { display:flex; justify-content:space-between; gap:8px; padding:6px 12px; border-radius:6px; color:var(--muted); font-weight:600; text-decoration:none; }
  .rail a i { font-style:normal; opacity:.6; font-size:11px; font-variant-numeric:tabular-nums; }
  .rail a:hover { color:var(--ink); background:var(--hair); }
  body:not(:has(.route:target)) .rail .tab-1 { color:var(--ink); background:var(--hair); box-shadow:inset 3px 0 var(--gold); }
  .nav-wrap .tabs, .nav-wrap .subtabs { display:none !important; }
  .nav-wrap { border-top:0; }
}
@media print { .rail, .flow-pick { display:none !important; } }
";

        public const string Script = @"
(function(){
  var masthead = document.querySelector('.masthead');
  function railTop(){ if (masthead) document.documentElement.style.setProperty('--rail-top', (masthead.getBoundingClientRect().height + 8) + 'px'); }
  railTop(); window.addEventListener('resize', railTop);
  document.querySelectorAll('.flow[data-flow]').forEach(function(flow){
    var key = flow.getAttribute('data-flow'), box = flow.querySelector('.flow-pick');
    if (!box) return;
    box.hidden = false;
    var empty = box.querySelector('.flow-pick-empty'), card = box.querySelector('.flow-pick-card');
    function show(id){
      flow.querySelectorAll('.flow-chip.picked').forEach(function(c){ c.classList.remove('picked'); });
      var chip = id ? flow.querySelector('.flow-chip[data-g=""' + id + '""]') : null;
      if (!chip) { empty.hidden = false; card.hidden = true; return; }
      chip.classList.add('picked');
      card.querySelector('.fp-score').textContent = chip.getAttribute('data-score');
      card.querySelector('.fp-opp').textContent = chip.getAttribute('data-opp');
      card.querySelector('.fp-meta').textContent = chip.getAttribute('data-meta');
      empty.hidden = true; card.hidden = false;
    }
    var saved = null; try { saved = localStorage.getItem(key); } catch (e) {}
    show(saved);
    flow.addEventListener('click', function(e){
      var chip = e.target.closest('.flow-chip');
      if (!chip) return;
      var id = chip.getAttribute('data-g');
      try { localStorage.setItem(key, id); } catch (err) {}
      show(id);
    });
    card.querySelector('.fp-clear').addEventListener('click', function(){
      try { localStorage.removeItem(key); } catch (err) {}
      show(null);
    });
  });
})();
";
    }
}
