using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace SeasonReview
{
    // Season chart (inline SVG), timeline and player growth cards.
    internal sealed partial class HtmlRenderer
    {
        private const double ChartWidth = 760, ChartLeft = 46, ChartRight = 14;

        private void WriteSeasonChart(StringBuilder h, SeasonChart chart)
        {
            if (chart.Rounds.Count == 0) return;
            h.AppendLine("<div class=\"pane season-chart\">");
            h.Append("<h3>").Append(E(chart.Title)).AppendLine("</h3>");
            h.AppendLine("<div class=\"chart-layout\"><div class=\"chart-plots\">");
            if (chart.HasPositions) WritePositionPlot(h, chart);
            WritePointsPlot(h, chart);
            h.AppendLine("</div><div class=\"chart-side\">");
            if (chart.Summary.Items.Count > 0) Block(h, chart.Summary);
            h.Append("<div class=\"chart-legend\" aria-hidden=\"true\">")
                .Append("<span class=\"key-w\"></span>").Append(E(chart.WinLabel))
                .Append("<span class=\"key-d\"></span>").Append(E(chart.DrawLabel))
                .Append("<span class=\"key-l\"></span>").Append(E(chart.LossLabel))
                .AppendLine("</div>");
            if (chart.Previous.Count > 0)
            {
                h.Append("<div class=\"chart-legend past-legend\" aria-hidden=\"true\"><span class=\"key-now\"></span>").Append(E(chart.CurrentLabel));
                for (int s = 0; s < chart.Previous.Count; s++)
                    h.Append("<span class=\"key-past past-").Append(s.ToString(CultureInfo.InvariantCulture)).Append("\"></span>").Append(E(chart.Previous[s].Label));
                h.AppendLine("</div>");
            }
            if (!string.IsNullOrEmpty(chart.Caption)) h.Append("<p class=\"note\">").Append(E(chart.Caption)).AppendLine("</p>");
            h.AppendLine("</div></div>");
            // yu5-results-pro. The recap owns no dashboard asset loader. Keep names and venues visible.
            if (chart.Results is { } results)
            {
                if (results.Games.Count == 0) h.Append("<p class=\"note\">").Append(E(results.Label)).AppendLine("</p>");
                else
                {
                    h.Append("<div class=\"y5-results\"><div class=\"y5-rhead\"><strong>").Append(E(results.Label))
                        .Append("</strong><span>").Append(E(results.Summary)).Append("</span></div><div class=\"y5-rgrid\">");
                    foreach (var game in results.Games)
                    {
                        h.Append("<div class=\"y5-game y5-").Append(game.Outcome).Append("\" title=\"").Append(E(game.Tip))
                            .Append("\"><div><span>").Append(E(game.Day)).Append(" · ").Append(game.Home ? "H" : "A")
                            .Append("</span><b>").Append(game.Outcome).Append(E(game.Penalty)).Append("</b></div><div><strong>")
                            .Append(E(game.Left)).Append("</strong><b>").Append(E(game.Score)).Append("</b><strong>")
                            .Append(E(game.Right)).Append("</strong></div></div>");
                    }
                    h.AppendLine("</div></div>");
                }
            }
            h.AppendLine("</div>");
        }

        private void WritePositionPlot(StringBuilder h, SeasonChart chart)
        {
            const double height = 210, top = 14, bottom = 28;
            int count = Span(chart);
            int teams = Math.Max(2, Math.Max(chart.Teams, chart.Rounds.Max(r => r.Position ?? 0)));
            double plot = height - top - bottom;
            double Y(int rank) => top + (rank - 1) / (double)(teams - 1) * plot;

            h.Append("<figure class=\"chart-plot\"><figcaption>").Append(E(chart.PositionTitle)).AppendLine("</figcaption>");
            h.Append("<svg class=\"chart-svg\" viewBox=\"0 0 ").Append(F(ChartWidth)).Append(' ').Append(F(height))
                .AppendLine("\" role=\"img\">");

            var marks = new SortedSet<int> { 1, teams };
            for (int p = 5; p < teams; p += 5) marks.Add(p);
            foreach (var p in marks)
            {
                double y = Y(p);
                h.Append("<line class=\"grid\" x1=\"").Append(F(ChartLeft)).Append("\" x2=\"").Append(F(ChartWidth - ChartRight))
                    .Append("\" y1=\"").Append(F(y)).Append("\" y2=\"").Append(F(y)).AppendLine("\"/>");
                h.Append("<text class=\"axis\" x=\"").Append(F(ChartLeft - 8)).Append("\" y=\"").Append(F(y + 4))
                    .Append("\" text-anchor=\"end\">").Append(p.ToString(CultureInfo.InvariantCulture)).AppendLine("</text>");
            }

            // flow-gap-v1 (FM코리아 12-12 '시즌 흐름 짤림'): a round without a saved position is bridged with a dashed stroke instead of breaking the line.
            var path = new StringBuilder();
            var gaps = new StringBuilder();
            bool open = false;
            string previous = null;
            foreach (var round in chart.Rounds)
            {
                if (round.Position is not int position) { open = false; continue; }
                string point = F(X(round.Round, count)) + " " + F(Y(position));
                if (!open && previous != null) gaps.Append(" M").Append(previous).Append(" L").Append(point);
                path.Append(open ? " L" : " M").Append(point);
                open = true;
                previous = point;
            }
            if (gaps.Length > 0) h.Append("<path class=\"position-line\" stroke-dasharray=\"3 4\" opacity=\".55\" d=\"").Append(gaps.ToString().Trim()).AppendLine("\"/>");
            if (path.Length > 0) h.Append("<path class=\"position-line\" d=\"").Append(path.ToString().Trim()).AppendLine("\"/>");

            foreach (var round in chart.Rounds)
            {
                if (round.Position is not int position) continue;
                h.Append("<circle class=\"dot ").Append(OutcomeClass(round.Outcome)).Append("\" cx=\"").Append(F(X(round.Round, count)))
                    .Append("\" cy=\"").Append(F(Y(position))).Append("\" r=\"3.6\"><title>").Append(E(round.Tooltip)).AppendLine("</title></circle>");
            }
            WriteRoundAxis(h, chart, height - 8);
            h.AppendLine("</svg></figure>");
        }

        private void WritePointsPlot(StringBuilder h, SeasonChart chart)
        {
            const double height = 200, top = 12, plotBottom = 150, stripTop = 158, stripHeight = 10;
            int count = Span(chart);
            int most = Math.Max(3, Math.Max(chart.Rounds.Max(r => r.Points), chart.Previous.Select(p => p.Points == null || p.Points.Length == 0 ? 0 : p.Points.Take(count).Max()).DefaultIfEmpty(0).Max()));
            double Y(int total) => plotBottom - total / (double)most * (plotBottom - top);

            h.Append("<figure class=\"chart-plot\"><figcaption>").Append(E(chart.PointsTitle)).AppendLine("</figcaption>");
            h.Append("<svg class=\"chart-svg\" viewBox=\"0 0 ").Append(F(ChartWidth)).Append(' ').Append(F(height))
                .AppendLine("\" role=\"img\">");
            h.AppendLine("<defs><linearGradient id=\"points-fill\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" style=\"stop-color:var(--gold)\" stop-opacity=\".32\"/><stop offset=\"1\" style=\"stop-color:var(--gold)\" stop-opacity=\"0\"/></linearGradient></defs>");

            int step = most <= 30 ? 10 : most <= 60 ? 20 : 25;
            for (int p = 0; p <= most; p += step)
            {
                double y = Y(p);
                h.Append("<line class=\"grid\" x1=\"").Append(F(ChartLeft)).Append("\" x2=\"").Append(F(ChartWidth - ChartRight))
                    .Append("\" y1=\"").Append(F(y)).Append("\" y2=\"").Append(F(y)).AppendLine("\"/>");
                h.Append("<text class=\"axis\" x=\"").Append(F(ChartLeft - 8)).Append("\" y=\"").Append(F(y + 4))
                    .Append("\" text-anchor=\"end\">").Append(p.ToString(CultureInfo.InvariantCulture)).AppendLine("</text>");
            }

            var line = new StringBuilder();
            line.Append('M').Append(F(X(1, count))).Append(' ').Append(F(Y(chart.Rounds[0].Points)));
            // Only the rounds played so far: a past season can be longer than this one.
            for (int i = 1; i < chart.Rounds.Count; i++)
                line.Append(" L").Append(F(X(chart.Rounds[i].Round, count))).Append(' ').Append(F(Y(chart.Rounds[i].Points)));
            string area = line.ToString() + " L" + F(X(chart.Rounds[chart.Rounds.Count - 1].Round, count)) + " " + F(plotBottom)
                + " L" + F(X(1, count)) + " " + F(plotBottom) + " Z";
            h.Append("<path class=\"points-area\" fill=\"url(#points-fill)\" d=\"").Append(area).AppendLine("\"/>");
            for (int s = 0; s < chart.Previous.Count; s++)
            {
                var past = chart.Previous[s];
                var pastLine = new StringBuilder();
                if (past.Points == null) continue;
                for (int i = 0; i < Math.Min(past.Points.Length, count); i++)
                    pastLine.Append(i == 0 ? "M" : " L").Append(F(X(i + 1, count))).Append(' ').Append(F(Y(past.Points[i])));
                h.Append("<path class=\"past-line past-").Append(s.ToString(CultureInfo.InvariantCulture)).Append("\" d=\"")
                    .Append(pastLine).Append("\"><title>").Append(E(past.Label)).AppendLine("</title></path>");
            }
            h.Append("<path class=\"points-line\" d=\"").Append(line).AppendLine("\"/>");

            double slot = (ChartWidth - ChartLeft - ChartRight) / count;
            double cell = Math.Max(1, slot - (count > 30 ? 1.5 : 3));
            foreach (var round in chart.Rounds)
            {
                double x = ChartLeft + (round.Round - 1) * slot + (slot - cell) / 2;
                h.Append("<rect class=\"strip ").Append(OutcomeClass(round.Outcome)).Append("\" x=\"").Append(F(x))
                    .Append("\" y=\"").Append(F(stripTop)).Append("\" width=\"").Append(F(cell)).Append("\" height=\"").Append(F(stripHeight))
                    .Append("\" rx=\"2\"><title>").Append(E(round.Tooltip)).AppendLine("</title></rect>");
            }
            WriteRoundAxis(h, chart, height - 8);
            h.AppendLine("</svg></figure>");
        }

        private static void WriteRoundAxis(StringBuilder h, SeasonChart chart, double y)
        {
            int count = Span(chart);
            int every = count <= 12 ? 1 : count <= 24 ? 2 : 5;
            for (int number = 1; number <= count; number++)
            {
                if (number != 1 && number != count && number % every != 0) continue;
                if (number != count && count - number < every / 2.0) continue; // keep the last label clear
                string label = (chart.RoundLabel ?? "{n}").Replace("{n}", number.ToString(CultureInfo.InvariantCulture));
                h.Append("<text class=\"axis\" x=\"").Append(F(X(number, count))).Append("\" y=\"").Append(F(y))
                    .Append("\" text-anchor=\"middle\">").Append(E(label)).AppendLine("</text>");
            }
        }

        // Width of the x axis: this season's rounds, or a longer past season drawn beside it.
        // With a known season length the axis is this season's; a longer past season (another
        // division) is cut at it.
        private static int Span(SeasonChart chart)
        {
            int played = chart.Rounds.Count == 0 ? 0 : chart.Rounds.Max(r => r.Round);
            if (chart.Length > 0) return Math.Max(1, Math.Max(played, Math.Min(80, chart.Length)));
            return Math.Max(1, Math.Max(played, chart.Previous.Select(p => p.Points?.Length ?? 0).DefaultIfEmpty(0).Max()));
        }

        // Centre of a match's slot, so the line, the dots and the result strip share one x axis.
        private static double X(int round, int count)
        {
            double slot = (ChartWidth - ChartLeft - ChartRight) / Math.Max(1, count);
            return ChartLeft + (round - 0.5) * slot;
        }

        private static string OutcomeClass(char outcome) => outcome == 'W' ? "w" : outcome == 'D' ? "d" : "l";

        private static string F(double value) => value.ToString("0.#", CultureInfo.InvariantCulture);

        // The player of the season on top, the player tables in two columns below.
        private void WritePlayers(StringBuilder h, ReportSection section)
        {
            var blocks = section.Blocks.ToList();
            if (blocks.Count > 0 && blocks[0] is SeasonMvp mvp)
            {
                WriteMvp(h, mvp);
                blocks.RemoveAt(0);
            }
            // The leaders and the scope note before the first heading span the page.
            while (blocks.Count > 0 && blocks[0] is not Subheading)
            {
                Block(h, blocks[0]);
                blocks.RemoveAt(0);
            }
            GroupGrid(h, blocks);
        }

        // The board on the left, the supporters on the right.
        private void WriteBoard(StringBuilder h, ReportSection section)
        {
            int supporters = section.Blocks.FindIndex(block => block is Subheading { Key: "board.supporters" });
            if (supporters <= 0)
            {
                Pane(h, section.Blocks);
                return;
            }
            // club-ledger-v1 (Fable C3): the 구단 살림 연표 is its own full-width box under 이사회 / 팬, not inside 팬.
            int ledger = section.Blocks.FindIndex(block => block is Subheading { Key: "ground.title" or "ledger.title" });   // home-ground-v1: 홈 구장 + 연표 below
            var feedback = ledger > supporters ? section.Blocks.Take(ledger).ToList() : section.Blocks;
            h.AppendLine("<div class=\"split feedback-split\">");
            Pane(h, feedback.Take(supporters));
            Pane(h, feedback.Skip(supporters));
            h.AppendLine("</div>");
            if (ledger <= supporters) return;
            // panel-width-v1: 홈 구장 (3 short columns) beside the 연표 instead of one more full-width box with a spread-out table.
            var rest = section.Blocks.Skip(ledger).ToList();
            int book = rest.FindIndex(block => block is Subheading { Key: "ledger.title" });
            if (book > 0)
            {
                h.AppendLine("<div class=\"split ground-split\">");
                Pane(h, rest.Take(book));
                Pane(h, rest.Skip(book));
                h.AppendLine("</div>");
            }
            else Pane(h, rest);
        }

        private void WriteLeaderboard(StringBuilder h, Leaderboard board)
        {
            if (board.Lists.Count == 0) return;
            h.AppendLine("<div class=\"leaders\">");
            foreach (var list in board.Lists)
            {
                h.Append("<section class=\"leader-card\"><h4>").Append(E(list.Title)).AppendLine("</h4><ol>");
                for (int i = 0; i < list.Entries.Count; i++)
                {
                    var entry = list.Entries[i];
                    h.Append(i == 0 ? "<li class=\"first\">" : "<li>").Append("<span class=\"leader-rank\">")
                        .Append((i + 1).ToString(CultureInfo.InvariantCulture)).Append("</span>");
                    PlayerArt(h, entry.Face, "leader-face");
                    h.Append("<span class=\"leader-name\">").Append(E(entry.Name)).Append("</span><span class=\"leader-value\">")
                        .Append(E(entry.Value)).AppendLine("</span></li>");
                }
                h.AppendLine("</ol></section>");
            }
            h.AppendLine("</div>");
        }

        private void WriteProfile(StringBuilder h, TeamProfile profile)
        {
            if (profile.Stats.Count == 0) return;
            if (!string.IsNullOrEmpty(profile.Summary)) h.Append("<p class=\"profile-summary\">").Append(E(profile.Summary)).AppendLine("</p>");
            h.AppendLine("<ul class=\"profile\">");
            foreach (var stat in profile.Stats)
            {
                string tone = stat.Tone == ChipTone.Strength ? "strength" : stat.Tone == ChipTone.Weakness ? "weakness" : "neutral";
                h.Append("<li class=\"").Append(tone).Append("\"><span class=\"chip\">").Append(E(profile.ToneLabel(stat.Tone)))
                    .Append("</span><span class=\"profile-metric\">").Append(E(stat.Metric)).Append("</span><span class=\"dots\" aria-hidden=\"true\">");
                for (int i = 0; i < 5; i++) h.Append(i < stat.Dots ? "<i class=\"on\"></i>" : "<i></i>");
                h.Append("</span><span class=\"profile-value\">").Append(E(stat.Value)).Append("</span><span class=\"profile-rank\">")
                    .Append(E(stat.Rank)).AppendLine("</span></li>");
            }
            h.AppendLine("</ul>");
        }

        private void WriteHeadlines(StringBuilder h, Headlines news)
        {
            if (news.Stories.Count == 0) return;
            h.AppendLine("<div class=\"headlines\">");
            foreach (var story in news.Stories)
            {
                h.Append("<article class=\"headline\">");
                Art(h, story.Image, "headline-art");
                h.Append("<div class=\"headline-copy\"><p class=\"headline-kicker\">").Append(E(story.Kicker)).Append("</p><h4>")
                    .Append(E(story.Title)).Append("</h4>");
                if (!string.IsNullOrEmpty(story.Text)) h.Append("<p class=\"headline-text\">").Append(E(story.Text)).Append("</p>");
                h.AppendLine("</div></article>");
            }
            h.AppendLine("</div>");
        }

        private void WriteHeatmap(StringBuilder h, MonthlyHeatmap heat)
        {
            if (heat.Cells.Count == 0) return;
            h.AppendLine("<div class=\"heatmap\">");
            foreach (var cell in heat.Cells)
            {
                h.Append("<div class=\"heat l").Append(cell.Level.ToString(CultureInfo.InvariantCulture)).Append("\"><span class=\"heat-month\">")
                    .Append(E(cell.Month)).Append("</span><strong>").Append(E(cell.Points)).Append("</strong><small>").Append(E(heat.PointsLabel))
                    .Append("</small><span>").Append(E(cell.Record)).Append(" · ").Append(E(cell.Goals)).Append("</span><em>").Append(E(cell.PerGame));
                if (cell.MonthEnd != null) h.Append(" · ").Append(E(cell.MonthEnd));
                h.AppendLine("</em></div>");
            }
            h.AppendLine("</div>");
            if (heat.LevelLabels != null)
            {
                h.Append("<ol class=\"heat-legend\">");
                for (int i = heat.LevelLabels.Length - 1; i >= 0; i--)
                    h.Append("<li class=\"l").Append(i.ToString(CultureInfo.InvariantCulture)).Append("\">").Append(E(heat.LevelLabels[i])).Append("</li>");
                h.AppendLine("</ol>");
            }
        }

        private void WriteHonours(StringBuilder h, PlayerHonours honours)
        {
            if (honours.Titles.Count == 0) return;
            h.AppendLine("<div class=\"honours\">");
            foreach (var title in honours.Titles)
            {
                h.Append("<article class=\"honour\">");
                PlayerArt(h, title.Image, "honour-face");
                h.Append("<div><p class=\"honour-kicker\">").Append(E(title.Kicker)).Append("</p><h4>").Append(E(title.Title))
                    .Append("</h4><p class=\"honour-text\">").Append(E(title.Text)).AppendLine("</p></div></article>");
            }
            h.AppendLine("</div>");
        }

        /// <summary>A popover with how an achievement is earned, shown on hover or focus (tap).</summary>
        private void WriteHow(StringBuilder h, string howLabel, string how, string stepsLabel, string steps)
        {
            if (string.IsNullOrEmpty(how) && string.IsNullOrEmpty(steps)) return;
            h.Append("<span class=\"badge-pop\" role=\"tooltip\">");
            if (!string.IsNullOrEmpty(how)) h.Append("<b>").Append(E(howLabel)).Append("</b> ").Append(E(how));
            if (!string.IsNullOrEmpty(steps)) h.Append("<br><b>").Append(E(stepsLabel)).Append("</b> ").Append(E(steps));
            h.Append("</span>");
        }

        private void WriteChallenges(StringBuilder h, ChallengeBoard board)
        {
            if (board.Items.Count == 0) return;
            h.AppendLine("<ul class=\"chal-list y5-goals\">");
            foreach (var item in board.DisplayItems)
            {
                string tier = item.Goal switch { BadgeTier.Legend => "legend", BadgeTier.Gold => "gold", BadgeTier.Silver => "silver", _ => "bronze" };
                string state = item.State > 0 ? "done" : item.State < 0 ? "missed" : "going";
                h.Append("<li class=\"badge ").Append(tier).Append(" chal-").Append(state).Append("\" tabindex=\"0\">");
                if (ReportArtwork.BadgeIcon(item.Id, item.Category) is { } icon)
                {
                    h.Append("<span class=\"emblem\" aria-hidden=\"true\">");
                    Art(h, icon, "emblem-art");
                    if (ReportArtwork.Medal((int)item.Goal) is { } corner) Art(h, corner, "emblem-medal");
                    h.Append("</span>");
                }
                h.Append("<div><small>").Append(E(board.GoalLabel)).Append(" ").Append(E(item.GoalLabel)).Append("</small><strong>")
                    .Append(E(item.Name)).Append("</strong><span class=\"chal-state\">")
                    .Append(item.State > 0 ? "✓ " : item.State < 0 ? "✗ " : "").Append(E(item.Status)).Append("</span></div>");
                WriteHow(h, board.HowLabel, item.How, board.StepsLabel, item.Steps);
                h.Append("</li>");
            }
            h.AppendLine("</ul>");
        }

        private void WriteCodex(StringBuilder h, AchievementCodex codex)
        {
            if (codex.Entries.Count == 0) return;
            if (!string.IsNullOrEmpty(codex.Hint)) h.Append("<p class=\"badge-hint\">").Append(E(codex.Hint)).AppendLine("</p>");
            // Progress over the whole codex and per category, then the search and the shown-entries switch.
            string Pct(int part, int whole) => (whole == 0 ? 0 : (int)Math.Round(part * 100.0 / whole)).ToString(CultureInfo.InvariantCulture);
            int allEarned = codex.Entries.Count(e => e.Best != null);
            h.Append("<div class=\"codex-overview\"><div class=\"codex-total\"><span>").Append(E(codex.ProgressLabel)).Append("</span><strong>")
                .Append(allEarned.ToString(CultureInfo.InvariantCulture)).Append(" / ").Append(codex.Entries.Count.ToString(CultureInfo.InvariantCulture))
                .Append("</strong><em>").Append(Pct(allEarned, codex.Entries.Count)).Append("%</em><b style=\"--p:").Append(Pct(allEarned, codex.Entries.Count)).Append("%\"></b></div><ul class=\"codex-cats\">");
            foreach (var (id, label) in codex.Categories)
            {
                var inCategory = codex.In(id).ToList();
                if (inCategory.Count == 0) continue;
                int got = inCategory.Count(e => e.Best != null);
                h.Append("<li><span>").Append(E(label)).Append("</span><strong>").Append(got.ToString(CultureInfo.InvariantCulture)).Append("/")
                    .Append(inCategory.Count.ToString(CultureInfo.InvariantCulture)).Append("</strong><b style=\"--p:").Append(Pct(got, inCategory.Count)).Append("%\"></b></li>");
            }
            h.AppendLine("</ul></div>");
            h.Append("<div class=\"codex-tools\"><input type=\"search\" class=\"codex-search\" placeholder=\"").Append(E(codex.SearchLabel)).Append("\" aria-label=\"")
                .Append(E(codex.SearchLabel)).Append("\"><div class=\"codex-show\" role=\"group\"><button type=\"button\"").Append(" data-show=\"all\">").Append(E(codex.ShowAllLabel))
                // recap-tidy2-v1: the codex opens folded (the progress bars only; the season's badges are the tiles above) — a button
                //   or a search opens the list (333 names were a wall of small print, and 'earned' repeated the tiles)
                .Append("</button><button type=\"button\" data-show=\"earned\">").Append(E(codex.ShowEarnedLabel))
                .Append("</button><button type=\"button\" data-show=\"locked\">").Append(E(codex.ShowLockedLabel))
                .Append("</button></div></div><p class=\"codex-nomatch\" hidden>").Append(E(codex.NoMatchLabel)).AppendLine("</p>");
            h.AppendLine("<div class=\"codex\">");
            foreach (var (id, label) in codex.Categories)
            {
                var entries = codex.In(id).ToList();
                if (entries.Count == 0) continue;
                int earned = entries.Count(e => e.Best != null);
                h.Append("<div class=\"codex-row\"><h4>").Append(E(label)).Append("<span>").Append(earned.ToString(CultureInfo.InvariantCulture))
                    .Append(" / ").Append(entries.Count.ToString(CultureInfo.InvariantCulture)).Append("</span></h4><ul>");
                foreach (var entry in entries)
                {
                    if (entry.Best is not BadgeTier tier)
                    {
                        h.Append("<li class=\"locked\" tabindex=\"0\" data-name=\"").Append(E(entry.Name)).Append("\">");
                        Art(h, ReportArtwork.BadgeIcon(entry.Id, entry.Category), "codex-icon");
                        h.Append(E(entry.Name));
                        WriteHow(h, codex.HowLabel, entry.How, codex.StepsLabel, entry.Steps);
                        h.Append("</li>");
                        continue;
                    }
                    string css = tier switch { BadgeTier.Legend => "legend", BadgeTier.Gold => "gold", BadgeTier.Silver => "silver", _ => "bronze" };
                    h.Append("<li class=\"").Append(css).Append(entry.Now ? " now" : "").Append("\" tabindex=\"0\" data-name=\"").Append(E(entry.Name)).Append("\">");
                    Art(h, ReportArtwork.BadgeIcon(entry.Id, entry.Category), "codex-icon");
                    h.Append(E(entry.Name));
                    if (entry.Now) h.Append("<i>").Append(E(codex.NowLabel)).Append("</i>");
                    WriteHow(h, codex.HowLabel, entry.How, codex.StepsLabel, entry.Steps);
                    h.Append("</li>");
                }
                h.AppendLine("</ul></div>");
            }
            h.AppendLine("</div>");
        }

        private void WriteBadges(StringBuilder h, AchievementShelf shelf)
        {
            if (shelf.Badges.Count == 0) return;
            string Tier(BadgeTier t) => t switch { BadgeTier.Legend => "legend", BadgeTier.Gold => "gold", BadgeTier.Silver => "silver", _ => "bronze" };
            string Percent(double v) => ((int)Math.Round(Math.Max(0, Math.Min(1, v)) * 100)).ToString(CultureInfo.InvariantCulture);

            // Summary: score and verdict on the left, a medal count per tier on the right.
            h.Append("<div class=\"badge-summary rank-").Append(shelf.RankLevel.ToString(CultureInfo.InvariantCulture)).Append("\"><div class=\"badge-score\">");
            if (shelf.Score != null) h.Append("<span>").Append(E(shelf.ScoreLabel)).Append("</span><strong>").Append(E(shelf.Score)).Append("</strong>");
            if (shelf.Rank != null) h.Append("<p>").Append(E(shelf.Rank)).Append("</p>");
            if (shelf.Career != null) h.Append("<p class=\"badge-career\">").Append(E(shelf.Career)).Append("</p>");
            h.Append("</div><ol class=\"badge-tally\">");
            foreach (var t in new[] { BadgeTier.Legend, BadgeTier.Gold, BadgeTier.Silver, BadgeTier.Bronze })
            {
                h.Append("<li class=\"").Append(Tier(t)).Append(shelf.Count(t) == 0 ? " none" : "").Append("\">");
                if (ReportArtwork.Medal((int)t) is { } tallyArt) Art(h, tallyArt, "tally-medal");
                h.Append("<b>")
                    .Append(shelf.Count(t).ToString(CultureInfo.InvariantCulture)).Append("</b><span>").Append(E(shelf.TierLabel(t))).Append("</span></li>");
            }
            h.AppendLine("</ol></div>");
            if (!string.IsNullOrEmpty(shelf.Hint)) h.Append("<p class=\"badge-hint\">").Append(E(shelf.Hint)).AppendLine("</p>");

            h.Append("<ul class=\"badges\" data-all=\"").Append(E(shelf.AllLabel ?? "")).AppendLine("\">");
            foreach (var badge in shelf.Badges)
            {
                h.Append("<li class=\"badge ").Append(Tier(badge.Tier)).Append("\" data-cat=\"").Append(E(shelf.CategoryLabel(badge.Category)))
                    .Append("\" tabindex=\"0\">");
                if (ReportArtwork.BadgeIcon(badge.Id, badge.Category) is { } badgeIcon)
                {
                    h.Append("<span class=\"emblem\" aria-hidden=\"true\">");
                    Art(h, badgeIcon, "emblem-art");
                    if (ReportArtwork.Medal((int)badge.Tier) is { } cornerMedal) Art(h, cornerMedal, "emblem-medal");
                    h.Append("</span>");
                }
                else if (ReportArtwork.Medal((int)badge.Tier) is { } medalArt) Art(h, medalArt, "medal-art");
                else h.Append("<span class=\"badge-medal\" aria-hidden=\"true\">").Append(badge.Tier == BadgeTier.Legend ? "♛" : "★").Append("</span>");
                h.Append("<div><small>").Append(E(shelf.CategoryLabel(badge.Category)));
                if (shelf.History(badge) is string history)
                    h.Append("<i class=\"").Append(badge.First ? "badge-new" : "badge-again").Append("\">").Append(E(history)).Append("</i>");
                h.Append("</small><strong>").Append(E(badge.Name)).Append("</strong><span>").Append(E(badge.Detail)).Append("</span>");
                if (badge.Next != null && badge.Progress is double progress)
                    h.Append("<span class=\"badge-next\"><span class=\"badge-bar\"><span style=\"width:").Append(Percent(progress))
                        .Append("%\"></span></span>").Append(E(badge.Next)).Append("</span>");
                h.Append("<em>").Append(E(shelf.TierLabel(badge.Tier))).Append("</em></div>");
                WriteHow(h, shelf.HowLabel, badge.How, shelf.StepsLabel, badge.Steps);
                h.AppendLine("</li>");
            }
            h.AppendLine("</ul>");

            if (shelf.NearMisses.Count > 0)
            {
                // yu5-ach-pro: only near-misses carry a measured distance to the first tier.
                var sample = shelf.NearMisses.Select(m => m.PercentOfGoal).OrderBy(v => v).ToArray();
                int n = sample.Length;
                string median = ((sample[(n - 1) / 2] + sample[n / 2]) / 2.0).ToString("0.#", CultureInfo.InvariantCulture);
                h.Append("<div class=\"badge-near y5-near\"><h4>").Append(E(shelf.NearTitle)).Append(" · n=").Append(n);
                if (n > 1)
                    h.Append("<span>").Append(_doc.Language == "ko" ? "세로선 · 중앙값 " : "Tick · Median ").Append(median).Append("%</span>");
                h.AppendLine("</h4><ul>");
                foreach (var miss in shelf.NearMisses)
                {
                    h.Append("<li tabindex=\"0\"><strong>").Append(E(miss.Name)).Append("</strong><b>")
                        .Append(miss.PercentOfGoal).Append("%</b><span>").Append(E(miss.Detail))
                        .Append("</span><span class=\"badge-bar\" aria-hidden=\"true\"><span style=\"width:")
                        .Append(miss.PercentOfGoal).Append("%\"></span>");
                    if (n > 1) h.Append("<i style=\"left:").Append(median).Append("%\"></i>");
                    h.Append("</span>");
                    WriteHow(h, shelf.HowLabel, miss.How, shelf.StepsLabel, miss.Steps);
                    h.AppendLine("</li>");
                }
                h.AppendLine("</ul></div>");
            }
        }

        private void WriteTimeline(StringBuilder h, Timeline timeline)
        {
            if (timeline.Entries.Count == 0) return;
            h.AppendLine("<ol class=\"timeline\">");
            string month = null;
            foreach (var entry in timeline.Entries)
            {
                if (entry.Month != month)
                {
                    month = entry.Month;
                    h.Append("<li class=\"timeline-month\">").Append(E(month)).AppendLine("</li>");
                }
                h.Append("<li class=\"timeline-event tone-").Append(E(entry.Tone ?? "league")).Append("\">");
                h.Append("<time>").Append(E(entry.Date)).Append("</time><div class=\"timeline-copy\"><strong>")
                    .Append(E(entry.Title)).Append("</strong>");
                if (!string.IsNullOrEmpty(entry.Detail)) h.Append("<span>").Append(E(entry.Detail)).Append("</span>");
                h.AppendLine("</div></li>");
            }
            h.AppendLine("</ol>");
        }

        private void WriteGrowth(StringBuilder h, PlayerGrowth growth)
        {
            if (growth.Cards.Count == 0) return;
            h.AppendLine("<div class=\"growth-cards\">");
            foreach (var card in growth.Cards)
            {
                h.Append(card.Rising ? "<article class=\"growth-card rising\">" : "<article class=\"growth-card falling\">");
                h.Append("<div class=\"growth-head\">");
                PlayerArt(h, card.Portrait, "growth-portrait");
                h.Append("<div class=\"growth-who\"><p class=\"growth-trend\">").Append(E(card.Trend)).Append("</p><h4>")
                    .Append(E(card.Name)).Append("</h4>");
                if (!string.IsNullOrEmpty(card.Age)) h.Append("<p class=\"growth-age\">").Append(E(card.Age)).Append("</p>");
                h.Append("</div><p class=\"growth-change\">").Append(E(card.RatingChange)).AppendLine("</p></div>");
                h.Append("<dl class=\"growth-stats\">");
                Stat(growth.RatingLabel, card.RatingFlow);
                Stat(growth.AppsLabel, card.Appearances);
                Stat(growth.ContributionLabel, card.Contributions);
                h.AppendLine("</dl></article>");
            }
            h.AppendLine("</div>");

            void Stat(string label, string value) =>
                h.Append("<div><dt>").Append(E(label)).Append("</dt><dd>").Append(E(value)).Append("</dd></div>");
        }
    }
}
