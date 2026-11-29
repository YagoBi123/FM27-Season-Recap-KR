using System;
using System.Globalization;
using System.Linq;
using System.Text;

namespace SeasonReview
{
    // v2.8 blocks in the browser: the wrapped deck, the jinx report, the manager type and the
    // FUT-style cards.
    internal sealed partial class HtmlRenderer
    {
        /// <summary>Writes one optional block; a failure leaves the block out instead of breaking the page.</summary>
        private static void Guard(StringBuilder h, Action<StringBuilder> write)
        {
            var part = new StringBuilder();
            try
            {
                write(part);
                h.Append(part);
            }
            catch (Exception) { /* the rest of the report still renders */ }
        }

        private static string Num(double value, string format = "0") => value.ToString(format, CultureInfo.InvariantCulture);

        // ── Wrapped ────────────────────────────────────────────────────────

        private void WriteWrapped(StringBuilder h, WrappedDeck deck)
        {
            int total = deck.Slides.Count + 1;
            h.Append("<div class=\"wrap-deck\" data-wrap><h3 class=\"wrap-title\">").Append(E(deck.Title)).AppendLine("</h3><div class=\"wrap-track\">");
            for (int i = 0; i < deck.Slides.Count; i++)
            {
                var s = deck.Slides[i];
                h.Append("<article class=\"wrap-slide th-").Append(E(s.Theme)).Append("\"><p class=\"wrap-kicker\">").Append(E(s.Kicker)).Append("</p>");
                if (s.Image?.Bytes != null)
                {
                    h.Append("<div class=\"wrap-pic\">");
                    Art(h, s.Image, "wrap-art");
                    h.Append("</div>");
                }
                h.Append("<strong class=\"wrap-big\">").Append(E(s.Big)).Append("</strong><h4>").Append(E(s.Title)).Append("</h4><p class=\"wrap-sub\">")
                    .Append(E(s.Sub)).Append("</p><span class=\"wrap-no\">").Append(i + 1).Append(" / ").Append(total).AppendLine("</span></article>");
            }
            h.Append("<article class=\"wrap-slide wrap-final th-navy\"><p class=\"wrap-kicker\">").Append(E(deck.Footer)).Append("</p><h4>").Append(E(deck.SummaryTitle)).Append("</h4><dl>");
            foreach (var (label, value) in deck.Summary) h.Append("<div><dt>").Append(E(label)).Append("</dt><dd>").Append(E(value)).Append("</dd></div>");
            h.Append("</dl>");
            if (deck.Tags.Count > 0)
            {
                h.Append("<p class=\"wrap-tags\">");
                foreach (var tag in deck.Tags) h.Append("<span>").Append(E(tag.StartsWith("#") ? tag : "#" + tag)).Append("</span>");
                h.Append("</p>");
            }
            h.Append("<span class=\"wrap-no\">").Append(total).Append(" / ").Append(total).AppendLine("</span></article></div>");
            h.Append("<div class=\"wrap-nav\"><button type=\"button\" data-wrap-prev>‹ ").Append(E(deck.PrevLabel)).Append("</button><span class=\"wrap-dots\"></span><button type=\"button\" data-wrap-next>")
                .Append(E(deck.NextLabel)).AppendLine(" ›</button></div>");
            h.Append("<p class=\"wrap-hint\">").Append(E(deck.Hint)).AppendLine("</p></div>");
        }

        // ── Jinx report ────────────────────────────────────────────────────

        private static void WriteJinxRows(StringBuilder h, string title, System.Collections.Generic.IEnumerable<JinxRow> rows)
        {
            h.Append("<div class=\"jinx-col\"><h4>").Append(E(title)).AppendLine("</h4>");
            foreach (var r in rows)
            {
                string tone = r.Tone > 0 ? " good" : r.Tone < 0 ? " bad" : "";
                h.Append("<div class=\"jrow").Append(tone).Append("\"><span class=\"jlabel\">").Append(E(r.Label)).Append("</span><span class=\"jbar\"><i style=\"width:")
                    .Append(Num(Math.Max(3, Math.Min(100, r.PointsPerGame / 3.0 * 100)))).Append("%\"></i></span><b>").Append(Num(r.PointsPerGame, "0.00"))
                    .Append("</b><small>").Append(r.Won).Append('-').Append(r.Drawn).Append('-').Append(r.Lost).Append("</small>");
                if (!string.IsNullOrEmpty(r.Verdict)) h.Append("<em>").Append(E(r.Verdict)).Append("</em>");
                h.AppendLine("</div>");
            }
            h.AppendLine("</div>");
        }

        private void WriteJinx(StringBuilder h, JinxReport report)
        {
            h.Append("<div class=\"jinx\" style=\"--avg:").Append(Num(report.Average / 3.0 * 100, "0.#")).AppendLine("%\">");
            h.Append("<div class=\"jinx-find\"><h4>").Append(E(report.FindingsTitle)).Append("</h4><ul>");
            foreach (var finding in report.Findings) h.Append("<li>").Append(E(finding)).Append("</li>");
            h.AppendLine("</ul></div><div class=\"jinx-grid\">");
            if (report.Days.Count > 0) WriteJinxRows(h, report.DaysTitle, report.Days);
            if (report.Situations.Count > 0) WriteJinxRows(h, report.SituationsTitle, report.Situations);
            h.Append("</div><p class=\"note\">").Append(E(report.AverageLabel)).Append(" · ").Append(E(report.Note)).AppendLine("</p></div>");
        }

        // ── Manager type ───────────────────────────────────────────────────

        private void WriteManagerType(StringBuilder h, ManagerTypeCard card)
        {
            h.Append("<div class=\"mtype\"><div class=\"mtype-head\"><small>").Append(E(card.Kicker)).Append("</small><strong class=\"mtype-code\">");
            foreach (char letter in card.Code ?? "") h.Append("<span>").Append(letter).Append("</span>");
            h.Append("</strong><h3>").Append(E(card.Name)).Append("</h3><p>").Append(E(card.Text)).AppendLine("</p></div><div class=\"mtype-axes\">");
            foreach (var axis in card.Axes)
            {
                h.Append("<div class=\"maxis\"><span class=\"pole").Append(axis.Left ? " on" : "").Append("\">").Append(E(axis.LeftLabel))
                    .Append("</span><span class=\"mbar\"><i style=\"width:").Append(Num(axis.Share * 100)).Append("%\"></i></span><span class=\"pole r")
                    .Append(axis.Left ? "" : " on").Append("\">").Append(E(axis.RightLabel)).Append("</span><small>").Append(E(axis.Why)).AppendLine("</small></div>");
            }
            h.AppendLine("</div>");
            if (card.History.Count > 0)
            {
                h.Append("<div class=\"mtype-hist\"><h4>").Append(E(card.HistoryTitle)).Append("</h4><ol>");
                foreach (var (season, code, name) in card.History)
                    h.Append("<li><b>").Append(E(season)).Append("</b><span>").Append(E(code)).Append("</span><em>").Append(E(name)).Append("</em></li>");
                h.AppendLine("</ol></div>");
            }
            h.Append("<p class=\"note\">").Append(E(card.Note)).AppendLine("</p></div>");
        }

        // ── FUT cards ──────────────────────────────────────────────────────

        private void WriteFutCard(StringBuilder h, FutCard c, string season, string extra = null)
        {
            h.Append("<div class=\"fut t").Append(c.Tier).Append(" k-").Append(E(c.Kind)).Append(extra == null ? "" : " " + extra).Append("\" tabindex=\"0\" title=\"").Append(E(c.Name + " · " + c.Line1 + " · " + c.Line2)).Append("\" data-ovr=\"").Append(c.Overall)
                .Append("\" data-pos=\"").Append(E(c.Position)).Append("\" data-name=\"").Append(E(c.Name)).Append("\" data-kind=\"").Append(E(c.Kind)).Append("\" data-tier=\"").Append(c.Tier)
                .Append("\" data-label=\"").Append(E(c.KindLabel)).Append("\" data-stats=\"").Append(E(string.Join("|", c.Stats.Select(s => s.Label + ":" + s.Value))))
                .Append("\" data-l1=\"").Append(E(c.Line1)).Append("\" data-l2=\"").Append(E(c.Line2)).Append("\"><div class=\"fut-in\">");
            h.Append("<div class=\"fut-top\"><b class=\"fut-ovr\">").Append(c.Overall).Append("</b><span class=\"fut-pos\">").Append(E(c.Position))
                .Append("</span>");
            Art(h, _art.Crest, "fut-crest");
            h.Append("</div><div class=\"fut-photo\">");
            PlayerArt(h, c.Portrait, "fut-face");
            h.Append("</div><span class=\"fut-kind\">").Append(E(c.KindLabel)).Append("</span><div class=\"fut-name\">").Append(E(c.Name)).Append("</div><ul class=\"fut-stats\">");
            foreach (var stat in c.Stats) h.Append("<li><b>").Append(stat.Value).Append("</b>").Append(E(stat.Label)).Append("</li>");
            // The card's foot holds two short lines (the base/form tag stays in the tooltip): longer text
            // wrapped to a third line and was cut by the card's pointed bottom.
            string foot2 = string.Join(" · ", (c.Line2 ?? "").Split(new[] { " · " }, StringSplitOptions.None).Take(2));
            h.Append("</ul><div class=\"fut-foot\"><span>").Append(E(c.Line1)).Append("</span><span>").Append(E(foot2)).Append("</span></div><span class=\"fut-season\">").Append(E(season)).Append("</span>");
            if (c.Delta is int delta && delta != 0)
                h.Append("<i class=\"fut-delta ").Append(delta > 0 ? "up" : "down").Append("\">").Append(delta > 0 ? "▲" : "▼").Append(Math.Abs(delta)).Append("</i>");
            h.AppendLine("</div></div>");
        }

        private void WriteFutSquad(StringBuilder h, FutSquad squad)
        {
            h.Append("<div class=\"fut-squad-wrap\"><div class=\"fut-save\" data-title=\"").Append(E(squad.ClubName)).Append("\" data-season=\"").Append(E(squad.SeasonLabel))
                .Append("\"><button type=\"button\" data-save=\"mvp\">📸 ").Append(E(squad.SaveMvpLabel)).Append("</button>");
            if (squad.Lines.Count > 0) h.Append("<button type=\"button\" data-save=\"tots\">📸 ").Append(E(squad.SaveTotsLabel)).Append("</button>");
            h.AppendLine("</div>");
            h.AppendLine("<div class=\"fut-squad\">");
            if (squad.Mvp != null)
            {
                h.Append("<div class=\"fut-hero\"><h4>").Append(E(squad.MvpTitle)).AppendLine("</h4>");
                WriteFutCard(h, squad.Mvp, squad.SeasonLabel, "big");
                h.AppendLine("</div>");
            }
            var shapes = squad.Shapes.Count > 0 ? squad.Shapes
                : squad.Lines.Count > 0 ? new System.Collections.Generic.List<FutShape> { new FutShape { Formation = squad.Formation, Lines = squad.Lines } } : new System.Collections.Generic.List<FutShape>();
            if (shapes.Count > 0)
            {
                h.AppendLine("<div class=\"fut-pitches\">");
                for (int s = 0; s < shapes.Count; s++)
                {
                    var shape = shapes[s];
                    h.Append("<div class=\"fut-pitch\" data-shape=\"").Append(s).Append('"').Append(s > 0 ? " hidden" : "").Append("><h4>")
                        .Append(E(squad.TotsTitle)).Append(" <small>").Append(E(shape.Formation)).AppendLine("</small></h4>");
                    if (shapes.Count > 1)
                    {
                        h.Append("<div class=\"fut-shapes\">");
                        for (int b = 0; b < shapes.Count; b++)
                            h.Append("<button type=\"button\" data-shape-pick=\"").Append(b).Append('"').Append(b == s ? " class=\"on\"" : "").Append('>')
                                .Append(E(shapes[b].Mine && !string.IsNullOrEmpty(squad.MineLabel) ? squad.MineLabel + " " + shapes[b].Formation : shapes[b].Formation)).Append("</button>");
                        h.AppendLine("</div>");
                    }
                    for (int line = shape.Lines.Count - 1; line >= 0; line--)
                    {
                        var row = shape.Lines[line];
                        var sides = shape.Sides != null && line < shape.Sides.Length ? shape.Sides[line] : null;
                        bool placed = sides != null && sides.Length == row.Count && sides.Distinct().Count() == sides.Length;
                        if (placed)
                        {
                            // The manager's own shape: each card in its column, as on the tactics screen.
                            h.AppendLine("<div class=\"fut-line fut-grid\">");
                            for (int i = 0; i < row.Count; i++)
                            {
                                h.Append("<div class=\"fut-slot\" style=\"grid-column:").Append(sides[i] + 3).Append("\">");
                                WriteFutCard(h, row[i], squad.SeasonLabel, "mini");
                                h.AppendLine("</div>");
                            }
                            h.AppendLine("</div>");
                            continue;
                        }
                        h.AppendLine("<div class=\"fut-line\">");
                        foreach (var card in row) WriteFutCard(h, card, squad.SeasonLabel, "mini");
                        h.AppendLine("</div>");
                    }
                    h.AppendLine("</div>");
                }
                h.AppendLine("</div>");
            }
            h.AppendLine("</div></div>");
        }

        private void WriteFutBinder(StringBuilder h, FutBinder binder)
        {
            h.Append("<p class=\"fut-summary\">").Append(E(binder.Summary)).AppendLine("</p><div class=\"fut-binder\">");
            foreach (var card in binder.Cards) WriteFutCard(h, card, binder.SeasonLabel);
            h.AppendLine("</div>");
        }

        private void WriteFutMovers(StringBuilder h, FutMovers movers)
        {
            h.AppendLine("<div class=\"fut-movers\">");
            void MoveList(string title, System.Collections.Generic.List<(FutCard Card, int Before)> list, string css)
            {
                if (list.Count == 0) return;
                h.Append("<div class=\"fut-move ").Append(css).Append("\"><h4>").Append(E(title)).AppendLine("</h4>");
                foreach (var (card, before) in list)
                {
                    h.Append("<div class=\"fut-move-row\">");
                    WriteFutCard(h, card, "", "mini");
                    h.Append("<p><b>").Append(E(card.Name)).Append("</b><span>").Append(before).Append(" → ").Append(card.Overall).Append("</span><em>")
                        .Append(card.Delta > 0 ? "▲" : "▼").Append(Math.Abs(card.Delta ?? 0)).AppendLine("</em></p></div>");
                }
                h.AppendLine("</div>");
            }
            MoveList(movers.UpTitle, movers.Up, "up");
            MoveList(movers.DownTitle, movers.Down, "down");
            h.AppendLine("</div>");
        }
    }

    internal sealed partial class HtmlRenderer
    {
        private void WriteFutTrend(StringBuilder h, FutTrend trend)
        {
            int n = trend.Seasons.Count;
            double X(int i) => n == 1 ? 50 : 5 + i * (90.0 / (n - 1));
            h.Append("<div class=\"fut-trend\"><div class=\"ft-head\"><span></span><span class=\"ft-seasons\">");
            for (int i = 0; i < n; i++) h.Append("<i style=\"left:").Append(Num(X(i), "0.#")).Append("%\">").Append(E(trend.Seasons[i])).Append("</i>");
            h.AppendLine("</span><span></span></div>");
            foreach (var row in trend.Rows)
            {
                var known = row.Values.Where(v => v.HasValue).Select(v => v.Value).ToList();
                int change = known[known.Count - 1] - known[0];
                h.Append("<div class=\"ft-row t").Append(row.Tier).Append(" k-").Append(E(row.Kind)).Append("\"><div class=\"ft-who\">");
                PlayerArt(h, row.Portrait, "ft-face");
                h.Append("<b>").Append(E(row.Name)).Append("</b><small>").Append(E(row.Position)).Append("</small></div><div class=\"ft-chart\">");
                var points = new System.Collections.Generic.List<(double X, double Y, int V)>();
                for (int i = 0; i < n; i++)
                    if (row.Values[i] is int v) points.Add((X(i), 44 - Math.Max(0, Math.Min(1, (v - 45) / 54.0)) * 32, v));
                h.Append("<svg class=\"ft-line\" viewBox=\"0 0 100 56\" preserveAspectRatio=\"none\" aria-hidden=\"true\"><polyline points=\"")
                    .Append(string.Join(" ", points.Select(p => Num(p.X, "0.#") + "," + Num(p.Y, "0.#")))).Append("\"/></svg>");
                foreach (var (x, y, v) in points)
                    h.Append("<span class=\"ft-dot\" style=\"left:").Append(Num(x, "0.#")).Append("%;top:").Append(Num(y, "0.#")).Append("px\"><b>").Append(v).Append("</b></span>");
                h.Append("</div><strong class=\"").Append(change > 0 ? "up" : change < 0 ? "down" : "").Append("\">").Append(change > 0 ? "▲" + change : change < 0 ? "▼" + (-change) : "=")
                    .AppendLine("</strong></div>");
            }
            h.Append("<p class=\"note\">").Append(E(trend.Note)).AppendLine("</p></div>");
        }

        private void WriteTotsHall(StringBuilder h, TotsHall hall)
        {
            h.AppendLine("<div class=\"tots-hall\">");
            if (hall.Regulars.Count > 0)
            {
                h.Append("<div class=\"th-regulars\"><h4>").Append(E(hall.RegularsTitle)).Append("</h4>");
                foreach (var (name, count) in hall.Regulars) h.Append("<span>👑 ").Append(E(name)).Append(" <b>×").Append(count).Append("</b></span>");
                h.AppendLine("</div>");
            }
            foreach (var (season, players) in hall.Seasons)
            {
                bool current = players.Any(p => p.Current);
                h.Append("<div class=\"th-season").Append(current ? " now" : "").Append("\"><b class=\"th-label\">").Append(E(season)).Append("</b><div class=\"th-players\">");
                foreach (var p in players)
                    h.Append("<span class=\"th-chip k-").Append(E(p.Kind ?? "tots")).Append("\"><em>").Append(E(p.Position)).Append("</em>").Append(E(p.Name)).Append("<b>").Append(p.Overall).Append("</b></span>");
                h.AppendLine("</div></div>");
            }
            h.Append("<p class=\"note\">").Append(E(hall.Note)).AppendLine("</p></div>");
        }
    }

    internal static class FunTheme
    {
        public const string Styles = @"
/* v2.10.2 tab groups */
.tab-sep { align-self:center; width:1px; height:14px; background:var(--line); margin:0 2px; }
/* v2.8 wrapped */
.wrap-deck { position:relative; margin:6px 0 10px; }
.wrap-title { margin:0 0 12px; font-size:20px; }
.wrap-track { display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:16px; padding:4px 0 12px; }
.wrap-deck.js .wrap-track { display:block; max-width:600px; margin:0 auto; padding:4px 0 8px; }
.wrap-deck.js .wrap-slide { display:none; }
.wrap-deck.js .wrap-slide.on { display:flex; animation:wrapIn .35s ease both; }
@keyframes wrapIn { from { opacity:0; transform:translateY(8px) scale(.985); } to { opacity:1; transform:none; } }
.wrap-slide { position:relative; width:100%; min-height:420px; box-sizing:border-box; padding:30px 30px 46px; border-radius:22px; display:flex; flex-direction:column; justify-content:center; overflow:hidden; color:#fff; box-shadow:0 22px 40px -24px rgba(0,0,0,.9); isolation:isolate; }
.wrap-slide:before { content:''; position:absolute; inset:-40%; z-index:-1; background:radial-gradient(circle at 30% 30%,rgba(255,255,255,.22),transparent 40%),radial-gradient(circle at 80% 75%,rgba(0,0,0,.25),transparent 45%); animation:wrapDrift 14s ease-in-out infinite alternate; }
@keyframes wrapDrift { to { transform:translate(8%,6%) rotate(12deg); } }
.th-blue { background:linear-gradient(140deg,#1f5bff,#0b1f66); } .th-green { background:linear-gradient(140deg,#13b36b,#06402a); }
.th-gold { background:linear-gradient(140deg,#f6c445,#8a5a07); color:#1a1205; } .th-red { background:linear-gradient(140deg,#ff4d4d,#5c0b14); }
.th-purple { background:linear-gradient(140deg,#9b4dff,#2d0b66); } .th-teal { background:linear-gradient(140deg,#11c5c0,#063f4a); }
.th-pink { background:linear-gradient(140deg,#ff4da6,#5e0b3c); } .th-navy { background:linear-gradient(140deg,#24324a,#0a101a); }
.wrap-kicker { margin:0 0 10px; font-size:13px; font-weight:800; letter-spacing:.12em; text-transform:uppercase; opacity:.85; }
.wrap-big { display:block; font-size:clamp(44px,7vw,72px); line-height:1.15; font-weight:900; letter-spacing:-.015em; margin:4px 0 12px; overflow-wrap:anywhere; }
.wrap-slide h4 { margin:0 0 8px; font-size:22px; line-height:1.3; }
.wrap-sub { margin:0; font-size:15px; opacity:.88; }
.wrap-pic { width:96px; height:96px; border-radius:50%; overflow:hidden; margin-bottom:12px; background:rgba(255,255,255,.14); box-shadow:0 0 0 3px rgba(255,255,255,.35); }
.wrap-art { width:100%; height:100%; background:var(--picture) center/cover no-repeat; }
.wrap-no { position:absolute; right:20px; bottom:16px; font-size:12px; opacity:.7; font-weight:700; }
.wrap-final dl { display:grid; grid-template-columns:1fr 1fr; gap:10px; margin:6px 0 12px; }
.wrap-final dl div { background:rgba(255,255,255,.07); border-radius:12px; padding:10px 12px; }
.wrap-final dt { font-size:12px; opacity:.7; } .wrap-final dd { margin:2px 0 0; font-size:18px; font-weight:800; }
.wrap-tags span { display:inline-block; margin:0 6px 6px 0; padding:3px 10px; border-radius:999px; background:rgba(var(--acc-rgb),.18); color:var(--gold); font-weight:700; font-size:13px; }
.wrap-nav { display:none; align-items:center; justify-content:center; gap:14px; margin-top:4px; }
.wrap-deck.js .wrap-nav { display:flex; }
.wrap-nav button:disabled { opacity:.35; cursor:default; }
.wrap-deck { outline:none; }
.wrap-nav button { cursor:pointer; border:1px solid var(--line); background:var(--soft); color:var(--ink); border-radius:999px; padding:7px 16px; font:inherit; font-weight:700; }
.wrap-nav button:hover { border-color:var(--gold); }
.wrap-dots { display:flex; gap:5px; } .wrap-dots i { width:9px; height:9px; border-radius:50%; background:var(--line); transition:all .2s; cursor:pointer; }
.wrap-dots i.on { background:var(--gold); width:22px; border-radius:5px; }
.wrap-hint { text-align:center; color:var(--muted); font-size:13px; margin:8px 0 0; }
/* v2.8 jinx */
.jinx-find { padding:14px 16px; border-radius:12px; background:linear-gradient(135deg,rgba(155,77,255,.16),rgba(var(--acc-rgb),.08)); border:1px solid rgba(155,77,255,.3); margin-bottom:14px; }
.jinx-find h4,.jinx-col h4 { margin:0 0 8px; font-size:15px; } .jinx-find ul { margin:0; padding-left:18px; } .jinx-find li { margin:3px 0; }
.jinx-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr)); gap:14px; }
.jrow { display:grid; grid-template-columns:minmax(90px,128px) 1fr 42px 58px; align-items:center; gap:8px; padding:5px 6px; border-radius:8px; font-size:14px; }
.jrow em { grid-column:1/-1; margin-top:-4px; font-size:12px; font-style:normal; color:var(--muted); }
.jrow.good { background:rgba(90,211,148,.08); } .jrow.good em { color:var(--gain); } .jrow.bad { background:rgba(255,133,116,.08); } .jrow.bad em { color:var(--cost); }
.jbar { position:relative; height:9px; border-radius:5px; background:var(--soft); overflow:hidden; }
.jbar:after { content:''; position:absolute; top:0; bottom:0; left:var(--avg); width:2px; background:var(--ink); opacity:.5; }
.jbar i { display:block; height:100%; background:linear-gradient(90deg,#3e6fd6,#7aa2ff); border-radius:5px; }
.jrow.good .jbar i { background:linear-gradient(90deg,#1f9d63,#5ad394); } .jrow.bad .jbar i { background:linear-gradient(90deg,#b3392f,#ff8574); }
.jrow b { text-align:right; } .jrow small { color:var(--muted); text-align:right; }
/* v2.8 manager type */
.mtype { display:grid; grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr); gap:18px 26px; align-items:center; }
.mtype-head small { color:var(--muted); font-weight:700; letter-spacing:.1em; }
.mtype-code { display:flex; gap:6px; margin:8px 0; } .mtype-code span { width:48px; height:58px; display:grid; place-items:center; font-size:32px; font-weight:900; border-radius:10px; background:linear-gradient(160deg,#2c3c5c,#141d2e); color:var(--gold); box-shadow:inset 0 0 0 1px rgba(var(--acc-rgb),.35); }
.mtype-head h3 { margin:4px 0 6px; font-size:24px; } .mtype-head p { margin:0; color:var(--muted); }
.maxis { display:grid; grid-template-columns:76px 1fr 76px; gap:8px; align-items:center; margin:8px 0; }
.maxis small { grid-column:1/-1; color:var(--muted); font-size:12px; margin-top:-4px; text-align:center; }
.pole { font-size:13px; color:var(--muted); font-weight:700; } .pole.r { text-align:right; } .pole.on { color:var(--gold); }
.mbar { height:10px; border-radius:6px; background:#3a2f55; overflow:hidden; } .mbar i { display:block; height:100%; background:linear-gradient(90deg,var(--gold),#c98a24); }
.mtype-hist { grid-column:1/-1; } .mtype-hist h4 { margin:0 0 6px; } .mtype-hist ol { list-style:none; display:flex; flex-wrap:wrap; gap:8px; margin:0; padding:0; }
.mtype-hist li { padding:6px 10px; border-radius:10px; background:var(--soft); display:flex; flex-direction:column; } .mtype-hist b { font-size:12px; color:var(--muted); }
.mtype-hist span { font-weight:900; color:var(--gold); letter-spacing:.08em; } .mtype-hist em { font-size:12px; font-style:normal; }
.mtype .note { grid-column:1/-1; }
@media (max-width:760px) { .mtype { grid-template-columns:1fr; } }
/* v2.8 FUT cards */
.fut { --c1:#e3b38a; --c2:#9a5c33; --c3:#5b3016; --ink2:#2a1608; position:relative; width:172px; height:252px; flex:none; filter:drop-shadow(0 12px 14px rgba(0,0,0,.55)); transition:transform .3s cubic-bezier(.2,.8,.2,1); transform-style:preserve-3d; }
.fut-in { position:absolute; inset:0; overflow:hidden; line-height:1.2; color:var(--ink2); background:radial-gradient(circle at 30% 18%,rgba(255,255,255,.55),transparent 38%),linear-gradient(160deg,var(--c1),var(--c2) 55%,var(--c3)); clip-path:polygon(10% 0,90% 0,100% 7%,100% 90%,50% 100%,0 90%,0 7%); }
.fut-in:before { content:''; position:absolute; inset:7px; clip-path:inherit; border:1px solid rgba(255,255,255,.35); pointer-events:none; }
.fut:hover,.fut:focus { transform:perspective(700px) rotateY(-10deg) rotateX(6deg) translateY(-4px) scale(1.03); outline:none; }
.fut.t1 { --c1:#f4f6f8; --c2:#aab3bd; --c3:#5f6873; --ink2:#1d232b; }
.fut.t2 { --c1:#fff2b0; --c2:#e6b93b; --c3:#8f6512; --ink2:#2b1d02; }
.fut.t3 { --c1:#fff6c9; --c2:#f0c23d; --c3:#5c3c00; --ink2:#241800; }
.fut.t4 { --c1:#4a3a12; --c2:#151007; --c3:#000; --ink2:#f6d77a; }
.fut.k-mvp { --c1:#ffd76b; --c2:#9b3cf0; --c3:#2a0e4a; --ink2:#fff; }
.fut.k-tots { --c1:#6fa0ff; --c2:#1438a8; --c3:#06123d; --ink2:#ffe27a; }
.fut.k-boot { --c1:#ff9ac4; --c2:#d6215f; --c3:#4a0620; --ink2:#fff; }
.fut.k-future { --c1:#8ff5e9; --c2:#0b9e95; --c3:#032f35; --ink2:#eafffd; }
.fut.t3 .fut-in:after,.fut.t4 .fut-in:after,.fut.k-mvp .fut-in:after,.fut.k-tots .fut-in:after,.fut.k-boot .fut-in:after,.fut.k-future .fut-in:after { content:''; position:absolute; inset:-50%; background:linear-gradient(115deg,transparent 40%,rgba(255,255,255,.55) 50%,transparent 60%); animation:futShine 4.5s ease-in-out infinite; pointer-events:none; }
@keyframes futShine { 0%,55% { transform:translateX(-60%); } 100% { transform:translateX(60%); } }
.fut-top { position:absolute; left:16px; top:20px; display:flex; flex-direction:column; align-items:center; line-height:1; z-index:2; }
.fut-ovr { font-size:34px; font-weight:900; letter-spacing:-.04em; } .fut-pos { font-size:13px; font-weight:800; margin-top:3px; }
.fut-crest { width:22px; height:22px; margin-top:6px; background-size:contain !important; }
.fut-photo { position:absolute; right:10px; top:16px; width:104px; height:104px; z-index:1; }
.fut-face { width:100%; height:100%; background:var(--picture) center/contain no-repeat; -webkit-mask-image:linear-gradient(to bottom,#000 78%,transparent); mask-image:linear-gradient(to bottom,#000 78%,transparent); }
.fut-photo .shirt-icon { width:84px; height:84px; margin:10px; }
.fut-kind { position:absolute; left:0; right:0; top:117px; text-align:center; font-size:10.5px; font-weight:900; letter-spacing:.14em; text-transform:uppercase; opacity:.85; z-index:2; }
.fut-name { position:absolute; left:8px; right:8px; top:131px; text-align:center; font-size:15px; font-weight:900; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; border-bottom:1px solid currentColor; padding-bottom:3px; z-index:2; }
.fut-stats { position:absolute; left:18px; right:18px; top:157px; list-style:none; margin:0; padding:0; display:grid; grid-template-columns:1fr 1fr; grid-template-rows:repeat(3,auto); grid-auto-flow:column; gap:2px 8px; font-size:12px; font-weight:700; z-index:2; }
.fut .fut-stats li { display:flex; gap:5px; align-items:baseline; white-space:nowrap; margin:0; padding:0; line-height:1.15; } .fut-stats b { font-size:14px; min-width:20px; }
.fut-foot { position:absolute; left:16px; right:16px; top:210px; text-align:center; font-size:10px; font-weight:700; line-height:1.3; opacity:.85; z-index:2; } .fut-foot span { display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } .fut-foot span + span { padding:0 8px; }
.fut-season { position:absolute; right:22px; top:22px; font-size:9px; font-weight:800; opacity:.6; z-index:2; writing-mode:vertical-rl; }
.fut-delta { position:absolute; left:50%; bottom:2px; transform:translateX(-50%); z-index:3; font-style:normal; font-weight:900; font-size:11px; padding:1px 7px; border-radius:999px; background:#0a101a; color:var(--gain); }
.fut-delta.down { color:var(--cost); }
.fut.big { width:206px; height:302px; } .fut.big .fut-in { transform:scale(1.198); transform-origin:0 0; width:172px; height:252px; }
.fut.mini { width:146px; height:214px; } .fut.mini .fut-in { transform:scale(.849); transform-origin:0 0; width:172px; height:252px; }
/* Small cards keep what reads at a glance; the match line and season tag only add noise there. */
.fut.mini .fut-delta,.fut.mini .fut-foot,.fut.mini .fut-season { display:none; }
.fut.mini .fut-kind { font-size:12px; top:116px; }
.fut.mini .fut-name { font-size:17px; top:131px; }
.fut.mini .fut-stats { top:160px; font-size:14px; gap:4px 8px; }
.fut.mini .fut-stats b { font-size:17px; min-width:22px; }
.fut.mini .fut-ovr { font-size:38px; } .fut.mini .fut-pos { font-size:15px; }
.fut-squad { display:grid; grid-template-columns:auto minmax(0,1fr); gap:22px; align-items:start; }
.fut-hero { text-align:center; } .fut-hero h4,.fut-pitch h4 { margin:0 0 10px; } .fut-hero .fut { margin:0 auto; }
.fut-pitch { padding:14px; border-radius:16px; background:repeating-linear-gradient(180deg,#1f5a33 0 34px,#1b5030 34px 68px); box-shadow:inset 0 0 0 2px rgba(255,255,255,.25); }
.fut-pitch h4 small { color:#cfe9d6; }
.fut-pitch[hidden] { display:none !important; }
.fut-line.fut-grid { display:grid; grid-template-columns:repeat(5,146px); justify-content:center; gap:0 12px; }
.fut-slot { display:flex; justify-content:center; }
@media (max-width:900px) { .fut-line.fut-grid { grid-template-columns:repeat(5,minmax(0,1fr)); } }
.fut-shapes { display:flex; flex-wrap:wrap; justify-content:center; gap:6px; margin:-2px 0 12px; }
.fut-shapes button { cursor:pointer; border:1px solid rgba(255,255,255,.35); background:rgba(0,0,0,.25); color:#e7f5ec; border-radius:999px; padding:5px 14px; font:inherit; font-size:13px; font-weight:800; }
.fut-shapes button:hover { border-color:#ffe27a; }
.fut-shapes button.on { background:#ffe27a; color:#1a1205; border-color:#ffe27a; }
.fut-line { display:flex; justify-content:center; gap:12px; margin:4px 0 12px; flex-wrap:wrap; }
.fut-summary { color:var(--muted); margin:0 0 12px; }
.fut-binder { display:grid; grid-template-columns:repeat(auto-fill,minmax(172px,1fr)); gap:18px 14px; justify-items:center; }
.fut-movers { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr)); gap:14px; }
.fut-move h4 { margin:0 0 8px; } .fut-move-row { display:flex; align-items:center; gap:14px; margin-bottom:10px; }
.fut-move-row p { margin:0; display:flex; flex-direction:column; } .fut-move-row span { color:var(--muted); }
.fut-move.up em { color:var(--gain); font-style:normal; font-weight:900; font-size:20px; } .fut-move.down em { color:var(--cost); font-style:normal; font-weight:900; font-size:20px; }
@media (max-width:760px) { .fut-squad { grid-template-columns:1fr; } .fut.mini { width:86px; height:126px; } .fut.mini .fut-in { transform:scale(.5); } }
/* v2.9 card value chart and TOTS hall */
.ft-head,.ft-row { display:grid; grid-template-columns:minmax(150px,210px) 1fr 56px; gap:12px; align-items:center; }
.ft-seasons { position:relative; height:16px; color:var(--muted); font-size:11px; } .ft-seasons i { position:absolute; transform:translateX(-50%); font-style:normal; white-space:nowrap; }
.ft-row { padding:6px 8px; border-radius:10px; margin:4px 0; background:var(--soft); --line-c:#d39062; }
.ft-row.t1 { --line-c:#c7ced6; } .ft-row.t2 { --line-c:#f0c23d; } .ft-row.t3 { --line-c:#ffe27a; } .ft-row.t4 { --line-c:#d4af37; }
.ft-row.k-mvp { --line-c:#c58cff; } .ft-row.k-tots { --line-c:#7aa2ff; } .ft-row.k-boot { --line-c:#ff7fb3; } .ft-row.k-future { --line-c:#5fe3d6; }
.ft-who { display:flex; align-items:center; gap:8px; min-width:0; } .ft-who b { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } .ft-who small { color:var(--muted); }
.ft-face { width:34px; height:34px; flex:none; border-radius:50%; background:var(--picture) center/cover no-repeat #223; }
.ft-chart { position:relative; height:56px; } .ft-line { position:absolute; inset:0; width:100%; height:100%; overflow:visible; } .ft-line polyline { fill:none; stroke:var(--line-c); stroke-width:3; stroke-linejoin:round; stroke-linecap:round; vector-effect:non-scaling-stroke; }
.ft-dot { position:absolute; width:9px; height:9px; margin:-4.5px 0 0 -4.5px; border-radius:50%; background:var(--line-c); } .ft-dot b { position:absolute; left:50%; bottom:9px; transform:translateX(-50%); font-size:12px; font-weight:800; white-space:nowrap; line-height:1; }
.ft-head { margin-bottom:8px; }
.ft-row strong { text-align:right; font-size:16px; } .ft-row strong.up { color:var(--gain); } .ft-row strong.down { color:var(--cost); }
.th-regulars { margin-bottom:12px; } .th-regulars h4 { margin:0 0 8px; } .th-regulars span { display:inline-block; margin:0 8px 8px 0; padding:5px 12px; border-radius:999px; background:linear-gradient(135deg,rgba(var(--acc-rgb),.22),rgba(var(--acc-rgb),.06)); border:1px solid rgba(var(--acc-rgb),.4); font-weight:700; }
.th-regulars b { color:var(--gold); }
.th-season { display:grid; grid-template-columns:86px 1fr; gap:10px; align-items:start; padding:10px 0; border-top:1px solid var(--line); }
.th-season.now .th-label { color:var(--gold); } .th-players { display:flex; flex-wrap:wrap; gap:6px; }
.th-chip { display:inline-flex; align-items:center; gap:6px; padding:4px 10px; border-radius:8px; background:linear-gradient(135deg,#1438a8,#0b1f66); color:#fff; font-size:13px; font-weight:700; }
.th-chip em { font-style:normal; font-size:10px; opacity:.75; } .th-chip b { color:#ffe27a; }
.th-chip.k-mvp { background:linear-gradient(135deg,#9b3cf0,#3a0f6a); } .th-chip.k-boot { background:linear-gradient(135deg,#d6215f,#5e0b3c); } .th-chip.k-future { background:linear-gradient(135deg,#0b9e95,#063f4a); }
@media (max-width:760px) { .ft-head,.ft-row { grid-template-columns:120px 1fr 44px; } .th-season { grid-template-columns:1fr; } }
@media (prefers-reduced-motion:reduce) { .wrap-slide:before,.fut-in:after { animation:none !important; } }
";

        public const string Script = @"(function () {
  // Team of the season: switch between formations.
  [].forEach.call(document.querySelectorAll('.fut-pitches'), function (box) {
    var pitches = box.querySelectorAll('.fut-pitch');
    [].forEach.call(box.querySelectorAll('[data-shape-pick]'), function (button) {
      button.addEventListener('click', function () {
        var pick = button.getAttribute('data-shape-pick');
        [].forEach.call(pitches, function (p) { if (p.getAttribute('data-shape') === pick) p.removeAttribute('hidden'); else p.setAttribute('hidden', ''); });
      });
    });
  });
  [].forEach.call(document.querySelectorAll('[data-wrap]'), function (deck) {
    var track = deck.querySelector('.wrap-track'), dots = deck.querySelector('.wrap-dots');
    if (!track) return;
    deck.classList.add('js');
    var slides = track.querySelectorAll('.wrap-slide'), at = 0;
    var prev = deck.querySelector('[data-wrap-prev]'), next = deck.querySelector('[data-wrap-next]');
    deck.setAttribute('tabindex', '0');
    for (var i = 0; i < slides.length; i++) {
      var dot = document.createElement('i');
      dot.addEventListener('click', (function (n) { return function () { show(n); }; })(i));
      dots.appendChild(dot);
    }
    // One slide at a time, centred: no sideways scrolling, nothing cut off at the edge.
    function show(n) {
      at = Math.max(0, Math.min(slides.length - 1, n));
      for (var k = 0; k < slides.length; k++) {
        slides[k].classList.toggle('on', k === at);
        dots.children[k].className = k === at ? 'on' : '';
      }
      if (prev) prev.disabled = at === 0;
      if (next) next.disabled = at === slides.length - 1;
    }
    if (prev) prev.addEventListener('click', function () { show(at - 1); });
    if (next) next.addEventListener('click', function () { show(at + 1); });
    deck.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { show(at - 1); e.preventDefault(); e.stopPropagation(); }
      if (e.key === 'ArrowRight') { show(at + 1); e.preventDefault(); e.stopPropagation(); }
    });
    var startX = null;
    track.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    track.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX; startX = null;
      if (Math.abs(dx) > 40) show(at + (dx < 0 ? 1 : -1));
    });
    show(0);
  });
})();";
    }
}
