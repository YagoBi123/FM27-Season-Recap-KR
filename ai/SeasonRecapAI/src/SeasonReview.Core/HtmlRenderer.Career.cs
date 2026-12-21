using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Text.Json;

namespace SeasonReview
{
    // The manager's career graph (inline SVG) and, on the browser page only, the data of the
    // shareable season card that the page script draws.
    internal sealed partial class HtmlRenderer
    {
        // Also works for scriptless archived reports. Existing ink and type sizes stay with each card.
        private const string RecapStageStyles = @"
body[data-recap-stage=scrap] {
 --venue-back:radial-gradient(#ebc18a60 1px,transparent 1.8px) 0 0/8px 6px,repeating-linear-gradient(128deg,#8e593a 0 3px,#a26840 4px 6px);
 --venue-edge:#98673d; --venue-paper:repeating-linear-gradient(176deg,#87591c09 0 1px,transparent 1px 5px);
 --venue-badge:radial-gradient(circle at 6px 6px,#d95641 0 2px,#8f2b1a 3px,transparent 4px);
}
body[data-recap-stage=office] {
 --venue-back:repeating-linear-gradient(177deg,#684532 0 3px,#805336 4px,#775339 6px 8px);
 --venue-edge:#ab9262; --venue-paper:linear-gradient(117deg,#41605416,transparent 53%);
 --venue-badge:linear-gradient(#bca066,#987d4e) no-repeat 3px 3px/18px 2px;
}
body[data-recap-stage] #ygr3 .rd-0 :is(.rd-grid,.rd-metrics),
body[data-recap-stage] :is(.season-cards,.troom) { background:var(--venue-back) }
body[data-recap-stage] #ygr3 .rd-0 :is(.rd-metrics>div,.rd-box),
body[data-recap-stage] :is(.season-card,.troom-shelf,.page-summary .hero) {
 border-color:var(--venue-edge); box-shadow:inset 0 2px var(--venue-edge),0 2px 4px #1b110f55; border-radius:3px
}
body[data-recap-stage] #ygr3 .rd-0 :is(.rd-metrics>div,.rd-box>h3),
body[data-recap-stage] .season-cards .season-card {
 background-image:var(--venue-badge),var(--venue-paper)
}
body[data-recap-stage] #ygr3 .rd-4 .rd-box:has(.rd-plate) { border-color:var(--venue-edge); background:var(--venue-back) }
body[data-recap-stage=scrap] #ygr3 .rd-0 :is(.rd-face,.rd-thumb),
body[data-recap-stage=scrap] .troom .troom-crest { outline:2px solid #fff8e6; transform:rotate(-3deg) }
";

        private void WriteCareerGraph(StringBuilder h, CareerGraph graph)
        {
            if (graph.Steps.Count == 0) return;
            const double width = 960, height = 300, left = 80, right = 80, top = 44, bottom = 84;
            int n = graph.Steps.Count;
            double stepX = n > 1 ? (width - left - right) / (n - 1) : 0;
            double plot = height - top - bottom;

            h.Append("<figure class=\"career-graph\"><svg viewBox=\"0 0 960 300\" role=\"img\" aria-label=\"").Append(E(graph.Caption)).AppendLine("\">");
            for (int g = 0; g <= 4; g++)
            {
                string y = F(top + plot * g / 4);
                h.Append("<line class=\"cg-grid\" x1=\"").Append(F(left - 20)).Append("\" x2=\"").Append(F(width - right + 20))
                    .Append("\" y1=\"").Append(y).Append("\" y2=\"").Append(y).AppendLine("\"/>");
            }

            var points = new List<(double X, double? Y)>();
            for (int i = 0; i < n; i++)
            {
                var s = graph.Steps[i];
                double x = n > 1 ? left + stepX * i : width / 2;
                double? y = null;
                if (s.Position is int position && position > 0)
                {
                    int teams = Math.Max(position, s.Teams is int t && t > 1 ? t : 20);
                    double share = (position - 1) / (double)Math.Max(1, teams - 1);
                    y = top + plot * Math.Max(0, Math.Min(1, share));
                }
                points.Add((x, y));
            }
            for (int i = 1; i < n; i++)
            {
                if (points[i - 1].Y is not double y0 || points[i].Y is not double y1) continue;
                bool moved = graph.Steps[i - 1].Division != graph.Steps[i].Division || graph.Steps[i - 1].Club != graph.Steps[i].Club;
                h.Append("<line class=\"cg-line").Append(moved ? " moved" : "").Append("\" x1=\"").Append(F(points[i - 1].X)).Append("\" y1=\"")
                    .Append(F(y0)).Append("\" x2=\"").Append(F(points[i].X)).Append("\" y2=\"").Append(F(y1)).AppendLine("\"/>");
            }
            for (int i = 0; i < n; i++)
            {
                var s = graph.Steps[i];
                double x = points[i].X;
                string tone = s.Champion ? "champ" : s.Zone == "up" ? "up" : s.Zone == "down" ? "down"
                    : s.Zone != null && s.Zone.StartsWith("europe", StringComparison.Ordinal) ? "europe" : "plain";
                h.Append("<g class=\"cg-step ").Append(tone).Append(s.Current ? " now" : "").Append("\"><title>")
                    .Append(E($"{s.Season} · {s.Club} · {s.Division} · {s.PositionText}{(string.IsNullOrEmpty(s.Outcome) ? "" : " · " + s.Outcome)}"))
                    .Append("</title>");
                if (points[i].Y is double y)
                {
                    h.Append("<circle cx=\"").Append(F(x)).Append("\" cy=\"").Append(F(y)).Append("\" r=\"").Append(s.Current ? "9" : "7").Append("\"/>");
                    h.Append("<text class=\"cg-pos\" x=\"").Append(F(x)).Append("\" y=\"").Append(F(y - 15)).Append("\">").Append(E(s.PositionText)).Append("</text>");
                }
                h.Append("<text class=\"cg-season\" x=\"").Append(F(x)).Append("\" y=\"").Append(F(height - 52)).Append("\">")
                    .Append(E(s.Current ? s.Season + " " + graph.NowLabel : s.Season)).Append("</text>");
                bool changed = i == 0 || graph.Steps[i - 1].Club != s.Club || graph.Steps[i - 1].Division != s.Division;
                if (changed)
                {
                    h.Append("<text class=\"cg-club\" x=\"").Append(F(x)).Append("\" y=\"").Append(F(height - 32)).Append("\">").Append(E(Short(s.Club, 16))).Append("</text>");
                    h.Append("<text class=\"cg-division\" x=\"").Append(F(x)).Append("\" y=\"").Append(F(height - 14)).Append("\">").Append(E(Short(s.Division, 18))).Append("</text>");
                }
                h.AppendLine("</g>");
            }
            h.Append("</svg><figcaption>").Append(E(graph.Caption)).AppendLine("</figcaption></figure>");
        }

        private void WriteLevel(StringBuilder h, ManagerLevelCard level)
        {
            h.Append("<section class=\"level-card").Append(level.Compact ? " compact" : "").AppendLine("\">");
            h.Append("<div class=\"level-badge\"><span>Lv.</span><strong>").Append(level.Level).AppendLine("</strong></div>");
            h.Append("<div class=\"level-main\"><p class=\"level-title\">").Append(E(level.Title));
            if (!string.IsNullOrEmpty(level.Specialty)) h.Append("<em>").Append(E(level.Specialty)).Append("</em>");
            h.AppendLine("</p>");
            h.Append("<div class=\"level-bar\"><i style=\"width:").Append(F(Math.Round(level.Progress * 100, 1))).AppendLine("%\"></i></div>");
            h.Append("<p class=\"level-meta\"><span>").Append(E(level.XpText)).Append("</span><span>").Append(E(level.NextText))
                .Append("</span><b>").Append(E(level.Gained)).AppendLine("</b></p>");
            if (!string.IsNullOrEmpty(level.LevelUp)) h.Append("<p class=\"level-up\">").Append(E(level.LevelUp)).AppendLine("</p>");
            h.AppendLine("</div>");
            if (!level.Compact)
            {
                if (level.Parts.Count > 0)
                {
                    h.AppendLine("<dl class=\"level-parts\">");
                    foreach (var (label, value) in level.Parts)
                        h.Append("<div><dt>").Append(E(label)).Append("</dt><dd>").Append(E(value)).AppendLine("</dd></div>");
                    h.AppendLine("</dl>");
                }
                h.AppendLine("<ol class=\"level-ladder\">");
                foreach (var (text, reached) in level.Ladder)
                    h.Append("<li").Append(reached ? " class=\"reached\"" : "").Append('>').Append(E(text)).AppendLine("</li>");
                h.AppendLine("</ol>");
                if (!string.IsNullOrEmpty(level.Caption)) h.Append("<p class=\"note level-note\">").Append(E(level.Caption)).AppendLine("</p>");
            }
            h.AppendLine("</section>");
        }

        private void WriteTimelineCards(StringBuilder h, CareerTimeline timeline)
        {
            if (timeline.Seasons.Count == 0) return;
            bool ko = _doc.Language == "ko";
            if (RecapStage.Automatic && RecapStage.Trail(_doc.Data, ko) is string trail)
                h.Append("<p class='note' style='white-space:nowrap;overflow:auto'>")
                    .Append(ko ? "지나온 무대　" : "Stages　").Append(E(trail)).AppendLine("</p>");
            h.AppendLine("<ol class=\"season-cards\">");
            foreach (var card in timeline.Seasons.AsEnumerable().Reverse())
            {
                h.Append("<li class=\"season-card ").Append(card.Tone).Append(card.Current ? " now" : "").AppendLine("\">");
                h.Append("<p class=\"sc-head\"><b>").Append(E(card.Season)).Append("</b>");
                if (card.Current) h.Append("<i>").Append(E(timeline.NowLabel)).Append("</i>");
                h.AppendLine("</p>");
                h.Append("<p class=\"sc-club\">").Append(E(card.Club ?? "-")).Append("<span>").Append(E(card.Division ?? "")).AppendLine("</span></p>");
                h.Append("<p class=\"sc-pos\"><strong>").Append(E(card.Position ?? "-")).Append("</strong>");
                if (!string.IsNullOrEmpty(card.Outcome)) h.Append("<span>").Append(E(card.Outcome)).Append("</span>");
                h.AppendLine("</p>");
                if (!string.IsNullOrEmpty(card.Trophies)) h.Append("<p class=\"sc-trophies\">🏆 ").Append(E(card.Trophies)).AppendLine("</p>");
                if (!string.IsNullOrEmpty(card.Keywords)) h.Append("<p class=\"sc-keywords\">").Append(E(card.Keywords)).AppendLine("</p>");
                h.AppendLine("<dl>");
                if (!string.IsNullOrEmpty(card.Mvp)) h.Append("<div><dt>").Append(E(timeline.MvpLabel)).Append("</dt><dd>").Append(E(card.Mvp)).AppendLine("</dd></div>");
                if (!string.IsNullOrEmpty(card.Best)) h.Append("<div><dt>").Append(E(timeline.BestLabel)).Append("</dt><dd>").Append(E(card.Best)).AppendLine("</dd></div>");
                if (!string.IsNullOrEmpty(card.Score)) h.Append("<div><dt>").Append(E(timeline.ScoreLabel)).Append("</dt><dd>").Append(E(card.Score)).AppendLine("</dd></div>");
                h.AppendLine("</dl></li>");
            }
            h.AppendLine("</ol>");
        }

        private void WriteReplay(StringBuilder h, SeasonReplay replay)
        {
            h.Append("<h3>").Append(E(replay.Title)).AppendLine("</h3>");
            if (!_interactive)
            {
                h.Append("<p class=\"note\">").Append(E(replay.Intro)).AppendLine("</p>");
                return;
            }
            var data = new Dictionary<string, object>
            {
                ["play"] = replay.Play, ["pause"] = replay.Pause, ["restart"] = replay.Restart, ["speed"] = replay.Speed,
                ["round"] = replay.Round, ["position"] = replay.Position, ["points"] = replay.Points, ["record"] = replay.Record,
                ["home"] = replay.Home, ["away"] = replay.Away, ["teams"] = replay.Teams,
                ["matches"] = replay.Matches.Select(m => new Dictionary<string, object>
                {
                    ["d"] = m.Date, ["o"] = m.Opponent, ["h"] = m.Home, ["s"] = m.Score, ["r"] = m.Outcome.ToString(),
                    ["p"] = m.Position, ["pts"] = m.Points, ["e"] = m.Events,
                }).ToList(),
            };
            h.AppendLine("<div class=\"replay\">");
            h.Append("<script type=\"application/json\" class=\"replay-data\">").Append(JsonSerializer.Serialize(data)).AppendLine("</script>");
            h.AppendLine("</div>");
        }

        private static string Short(string text, int length) =>
            string.IsNullOrEmpty(text) ? "" : text.Length <= length ? text : text.Substring(0, length - 1) + "…";

        /// <summary>The share button and the card's figures as JSON; only on the interactive browser page.</summary>
        private void WriteShareData(StringBuilder h)
        {
            var card = _doc.Share;
            if (!_interactive || card == null) return;
            string color = "#b22234";
            try
            {
                var (r, g, b) = _art.ClubColor;
                color = $"#{r:x2}{g:x2}{b:x2}";
            }
            catch (Exception) { }
            string Picture(ArtworkImage image)
            {
                try { return image == null ? null : "data:" + image.Mime + ";base64," + Convert.ToBase64String(image.Bytes); }
                catch (Exception) { return null; }
            }
            var data = new Dictionary<string, object>
            {
                ["heading"] = card.Heading, ["save"] = card.Save, ["close"] = card.Close, ["hint"] = card.Hint,
                ["file"] = card.FileName, ["footer"] = card.Footer,
                ["club"] = card.Club, ["season"] = card.Season, ["division"] = card.Division,
                ["position"] = card.Position, ["outcome"] = card.Outcome, ["outcomeKey"] = card.OutcomeKey,
                ["figures"] = card.Figures.Select(f => new[] { f.Label, f.Value }).ToList(),
                ["keywords"] = card.Keywords, ["trophies"] = card.Trophies, ["trophyTitle"] = card.TrophyTitle,
                ["players"] = card.Players.Select(p => new[] { p.Label, p.Name, p.Value }).ToList(),
                ["badgeTitle"] = card.BadgeTitle, ["badgeScore"] = card.BadgeScore, ["badgeRank"] = card.BadgeRank,
                ["tiers"] = card.TierCounts,
                ["badges"] = card.TopBadges.Select(b => new object[] { b.Name, b.Tier }).ToList(),
                ["chartTitle"] = card.ChartTitle, ["positions"] = card.Positions, ["teams"] = card.Teams,
                ["moments"] = card.Moments.Select(m => new[] { m.Label, m.Value }).ToList(),
                ["color"] = color,
                ["crest"] = Picture(_art.Crest),
                ["medals"] = Enumerable.Range(0, 4).Select(tier => Picture(ReportArtwork.Medal(tier))).ToList(),
            };
            if (_doc.CareerShare is { } career)
                data["career"] = new Dictionary<string, object>
                {
                    ["heading"] = career.Heading, ["file"] = career.FileName, ["footer"] = career.Footer,
                    ["manager"] = career.Manager, ["subtitle"] = career.Subtitle,
                    ["level"] = career.Level, ["levelText"] = career.LevelText, ["levelTitle"] = career.LevelTitle,
                    ["specialty"] = career.Specialty, ["xp"] = career.XpText, ["progress"] = Math.Round(career.Progress, 3),
                    ["figures"] = career.Figures.Select(f => new[] { f.Label, f.Value }).ToList(),
                    ["steps"] = career.Steps.Select(st => new Dictionary<string, object>
                    {
                        ["season"] = st.Season, ["club"] = st.Club, ["position"] = st.Position, ["teams"] = st.Teams, ["tone"] = st.Tone, ["label"] = st.Label,
                    }).ToList(),
                    ["clubs"] = career.Clubs, ["trophies"] = career.Trophies,
                    ["trophyTitle"] = career.TrophyTitle, ["pathTitle"] = career.PathTitle, ["graphTitle"] = career.GraphTitle,
                    ["highlights"] = career.Highlights.Select(x => new[] { x.Label, x.Value }).ToList(),
                };
            h.Append("<div class=\"share-buttons\"><button type=\"button\" class=\"share-open\">").Append(E(card.Button)).Append("</button>");
            if (_doc.CareerShare != null)
                h.Append("<button type=\"button\" class=\"share-open share-career\">").Append(E(_doc.CareerShare.Button)).Append("</button>");
            h.AppendLine("</div>");
            // The default encoder escapes <, > and & as < …, so the JSON cannot end the script element.
            h.Append("<script type=\"application/json\" id=\"share-data\">").Append(JsonSerializer.Serialize(data)).AppendLine("</script>");
        }
    }
}
