using System;
using System.Globalization;
using System.Linq;
using System.Text;

namespace SeasonReview
{
    // Newspaper front page, awards envelopes, team style, grade ladder, player cards and growth
    // lines. Static HTML: the envelopes open with <details>, so no script is needed.
    internal sealed partial class HtmlRenderer
    {
        private const int RoomCupsPerShelf = 12;

        /// <summary>The trophy room: a lit wooden cabinet, one glass case per competition with a cup per win and a brass plate.
        /// With several clubs, tabs switch between the whole career and each club (radio buttons and CSS, no script).</summary>
        private void WriteTrophyRoom(StringBuilder h, TrophyRoom room)
        {
            if (room.Rooms.Count == 0) return;
            h.AppendLine("<section class=\"troom\">");
            h.AppendLine("<svg width=\"0\" height=\"0\" style=\"position:absolute\" aria-hidden=\"true\"><defs>"
                + "<linearGradient id=\"troom-silver\" x1=\"0\" x2=\"1\"><stop offset=\"0\" stop-color=\"#8e98a6\"/><stop offset=\".45\" stop-color=\"#f4f7fb\"/><stop offset=\"1\" stop-color=\"#7b8594\"/></linearGradient>"
                + "<linearGradient id=\"troom-gold\" x1=\"0\" x2=\"1\"><stop offset=\"0\" stop-color=\"#a8741c\"/><stop offset=\".45\" stop-color=\"#ffe39a\"/><stop offset=\"1\" stop-color=\"#9c6a14\"/></linearGradient>"
                + "</defs></svg>");
            h.AppendLine("<div class=\"troom-lamps\" aria-hidden=\"true\"><i></i><i></i><i></i><i></i></div>");
            int count = Math.Min(room.Rooms.Count, MaxRooms);
            bool tabs = count > 1;
            if (tabs)
            {
                for (int i = 0; i < count; i++)
                    h.Append("<input type=\"radio\" class=\"troom-radio\" name=\"troom-pick\" id=\"troom-pick-").Append(i).Append('"')
                        .Append(i == 0 ? " checked" : "").AppendLine(">");
                h.AppendLine("<nav class=\"troom-tabs\">");
                for (int i = 0; i < count; i++)
                    h.Append("<label for=\"troom-pick-").Append(i).Append("\">").Append(E(room.Rooms[i].Label)).Append(" <b>").Append(room.Rooms[i].Total).AppendLine("</b></label>");
                h.AppendLine("</nav>");
            }
            h.AppendLine("<div class=\"troom-rooms\">");
            for (int i = 0; i < count; i++) WriteRoomView(h, room, room.Rooms[i], tabs);
            h.AppendLine("</div></section>");
        }

        private const int MaxRooms = 12;

        private void WriteRoomView(StringBuilder h, TrophyRoom room, TrophyRoomView view, bool tabs)
        {
            h.AppendLine(tabs ? "<div class=\"troom-room\">" : "<div>");
            h.Append("<header class=\"troom-head\">");
            if (view.Crest?.Bytes != null) Art(h, view.Crest, "troom-crest");
            h.Append("<span>").Append(E(room.Title)).Append("</span>");
            if (!string.IsNullOrEmpty(view.Heading)) h.Append("<i>").Append(E(view.Heading)).Append("</i>");
            h.Append("<strong>").Append(view.Total).Append("</strong><em>").Append(E(room.CountLabel)).AppendLine("</em></header>");
            if (view.Shelves.Count == 0)
                h.Append("<div class=\"troom-empty\"><div class=\"troom-items\">").Append(RoomCup(null, true)).Append("</div><div class=\"troom-ledge\"></div><p>")
                    .Append(E(room.EmptyMessage)).AppendLine("</p></div>");
            int shelfIndex = 0;
            if (view.Shelves.Count > 0) h.AppendLine("<div class=\"troom-cases\">");
            foreach (var shelf in view.Shelves)
            {
                bool gold = shelfIndex++ % 3 == 0;
                h.Append("<div class=\"troom-shelf").Append(shelf.Wins.Count > 3 ? " wide" : "").AppendLine("\"><div class=\"troom-items\">");
                foreach (var win in shelf.Wins.Take(RoomCupsPerShelf))
                {
                    h.Append("<figure class=\"troom-cup\">");
                    if (shelf.Image?.Bytes != null) TrophyArt(h, shelf.Image, "trophy-art");
                    else h.Append(RoomCup(gold, false));
                    h.Append("<figcaption>").Append(E(win.Season));
                    if (!string.IsNullOrEmpty(win.Club)) h.Append("<span>").Append(E(win.Club)).Append("</span>");
                    h.AppendLine("</figcaption></figure>");
                }
                if (shelf.Wins.Count > RoomCupsPerShelf)
                    h.Append("<span class=\"troom-more\">+").Append(shelf.Wins.Count - RoomCupsPerShelf).AppendLine("</span>");
                h.Append("</div><div class=\"troom-ledge\"></div><div class=\"troom-plate\"><span>").Append(E(shelf.Competition))
                    .Append(" <b>×").Append(shelf.Wins.Count).AppendLine("</b></span></div></div>");
            }
            if (view.Shelves.Count > 0) h.AppendLine("</div>");
            if (view.Medals.Count > 0)
            {
                h.AppendLine("<div class=\"troom-shelf troom-medals\"><div class=\"troom-items\">");
                var medal = ReportArtwork.Medal(3);
                foreach (var (name, season) in view.Medals.Take(16))
                {
                    h.Append("<figure class=\"troom-medal\">");
                    if (medal?.Bytes != null) Art(h, medal, "troom-medal-art");
                    h.Append("<figcaption>").Append(E(name)).Append("<span>").Append(E(season)).AppendLine("</span></figcaption></figure>");
                }
                h.Append("</div><div class=\"troom-ledge\"></div><div class=\"troom-plate\"><span>").Append(E(room.MedalTitle))
                    .Append(" <b>×").Append(view.Medals.Count).AppendLine("</b></span></div></div>");
            }
            h.AppendLine("</div>");
        }

        /// <summary>A drawn cup for competitions without a trophy picture (silver or gold), or a faint outline for the empty room.</summary>
        private static string RoomCup(bool? gold, bool ghost)
        {
            string fill = ghost ? "none" : gold == true ? "url(#troom-gold)" : "url(#troom-silver)";
            string stroke = ghost ? "rgba(255,230,180,.35)" : "rgba(0,0,0,.35)";
            return "<svg class=\"troom-svg" + (ghost ? " ghost" : "") + "\" viewBox=\"0 0 64 96\" aria-hidden=\"true\">"
                + "<path d=\"M18 8h28v10c0 14-6 24-14 26-8-2-14-12-14-26Z\" fill=\"" + fill + "\" stroke=\"" + stroke + "\" stroke-width=\"1.5\"/>"
                + "<path d=\"M18 12c-8 0-12 4-11 10 1 7 7 11 13 12M46 12c8 0 12 4 11 10-1 7-7 11-13 12\" fill=\"none\" stroke=\"" + (ghost ? stroke : fill) + "\" stroke-width=\"4\"/>"
                + "<path d=\"M28 44h8v16h-8Z\" fill=\"" + fill + "\" stroke=\"" + stroke + "\" stroke-width=\"1.2\"/>"
                + "<path d=\"M20 60h24l3 10H17Z\" fill=\"" + fill + "\" stroke=\"" + stroke + "\" stroke-width=\"1.2\"/>"
                + "<path d=\"M14 70h36v12H14Z\" fill=\"" + (ghost ? "none" : "#2b1a0c") + "\" stroke=\"" + stroke + "\" stroke-width=\"1.2\"/></svg>";
        }

        private void WriteNewspaper(StringBuilder h, Newspaper paper)
        {
            h.AppendLine("<article class=\"paper\">");
            h.Append("<header class=\"paper-mast\"><strong>").Append(E(paper.Masthead)).Append("</strong><span>").Append(E(paper.Edition)).AppendLine("</span></header>");
            if (!string.IsNullOrEmpty(paper.Kicker)) h.Append("<p class=\"paper-kicker\">").Append(E(paper.Kicker)).AppendLine("</p>");
            h.Append("<h2 class=\"paper-head\">").Append(E(paper.Headline)).AppendLine("</h2>");
            h.Append("<p class=\"paper-sub\">").Append(E(paper.Subhead)).AppendLine("</p>");
            h.AppendLine("<div class=\"paper-grid\"><div class=\"paper-main\">");
            if (paper.Photo != null)
            {
                h.Append("<figure class=\"paper-photo\">");
                Art(h, paper.Photo, "paper-picture");
                h.Append("<figcaption>").Append(E(paper.PhotoCaption)).AppendLine("</figcaption></figure>");
            }
            h.Append("<p class=\"paper-lead\">").Append(E(paper.Lead)).AppendLine("</p>");
            foreach (var line in paper.Body) h.Append("<p>").Append(E(line)).AppendLine("</p>");
            h.Append("<blockquote class=\"paper-quote\"><p>“").Append(E(paper.Quote)).Append("”</p><cite>").Append(E(paper.QuoteBy)).AppendLine("</cite></blockquote>");
            h.AppendLine("</div><aside class=\"paper-side\">");
            if (paper.Side.Count > 0)
            {
                h.Append("<h4>").Append(E(paper.SideTitle)).AppendLine("</h4><ul>");
                foreach (var line in paper.Side) h.Append("<li>").Append(E(line)).AppendLine("</li>");
                h.AppendLine("</ul>");
            }
            if (paper.Stats.Count > 0)
            {
                h.Append("<h4>").Append(E(paper.StatsTitle)).AppendLine("</h4><dl>");
                foreach (var (label, value) in paper.Stats) h.Append("<div><dt>").Append(E(label)).Append("</dt><dd>").Append(E(value)).AppendLine("</dd></div>");
                h.AppendLine("</dl>");
            }
            h.AppendLine("</aside></div>");
            if (!string.IsNullOrEmpty(paper.Footer)) h.Append("<footer class=\"paper-foot\">").Append(E(paper.Footer)).AppendLine("</footer>");
            h.AppendLine("</article>");
        }

        private void WriteCeremony(StringBuilder h, AwardsCeremony ceremony)
        {
            if (ceremony.Awards.Count == 0) return;
            if (!string.IsNullOrEmpty(ceremony.Hint)) h.Append("<p class=\"badge-hint\">").Append(E(ceremony.Hint)).AppendLine("</p>");
            h.AppendLine("<div class=\"awards\">");
            foreach (var award in ceremony.Awards)
            {
                h.Append("<details class=\"award\"><summary><span class=\"award-icon\" aria-hidden=\"true\">").Append(E(award.Icon)).Append("</span><b>")
                    .Append(E(award.Award)).Append("</b><i>").Append(E(ceremony.Open)).AppendLine("</i></summary>");
                h.Append("<div class=\"award-winner\">");
                PlayerArt(h, award.Portrait, "award-face");
                h.Append("<div><strong>").Append(E(award.Winner)).Append("</strong>");
                if (!string.IsNullOrEmpty(award.Detail)) h.Append("<span>").Append(E(award.Detail)).Append("</span>");
                h.AppendLine("</div></div></details>");
            }
            h.AppendLine("</div>");
        }

        private void WriteStyle(StringBuilder h, TeamStyleCard style)
        {
            h.AppendLine("<section class=\"style-card\">");
            h.Append("<div class=\"style-code\">");
            foreach (char letter in style.Code ?? "") h.Append("<span>").Append(letter).Append("</span>");
            h.AppendLine("</div>");
            h.Append("<p class=\"style-name\">").Append(E(style.Name)).AppendLine("</p>");
            h.Append("<p class=\"style-summary\">").Append(E(style.Summary)).AppendLine("</p>");
            h.AppendLine("<ul class=\"style-axes\">");
            foreach (var axis in style.Axes)
            {
                h.Append("<li><div class=\"style-ends\"><span").Append(axis.RightWins ? "" : " class=\"win\"").Append('>').Append(E(axis.Left))
                    .Append("</span><span").Append(axis.RightWins ? " class=\"win\"" : "").Append('>').Append(E(axis.Right)).AppendLine("</span></div>");
                h.Append("<div class=\"style-track\"><i style=\"left:").Append(F(Math.Round(axis.Value * 100, 1))).AppendLine("%\"></i></div>");
                h.Append("<p>").Append(E(axis.Detail)).AppendLine("</p></li>");
            }
            h.AppendLine("</ul>");
            if (style.CompatPercent >= 0)
                h.Append("<div class=\"style-compat\"><span>💞 ").Append(E(style.CompatTitle)).Append("</span><div class=\"compat-meter\"><i style=\"width:")
                    .Append(style.CompatPercent).Append("%\"></i></div><strong>").Append(style.CompatPercent).Append("%</strong><p>").Append(E(style.CompatText)).AppendLine("</p></div>");
            if (style.History.Count > 0)
            {
                h.Append("<p class=\"style-history\"><b>").Append(E(style.HistoryTitle)).Append("</b>");
                foreach (var (season, code, name) in style.History)
                    h.Append("<span>").Append(E(season)).Append(" <em>").Append(E(code)).Append("</em> ").Append(E(name)).Append("</span>");
                h.AppendLine("</p>");
            }
            h.AppendLine("</section>");
        }

        private void WriteGrade(StringBuilder h, GradeCard grade)
        {
            bool away = grade.Kind == "away";
            h.Append("<section class=\"fort level-").Append(grade.Level).Append(away ? " army" : "").Append(grade.Locked ? " locked" : "").AppendLine("\">");
            h.AppendLine("<div class=\"fort-top\">");
            h.Append("<div class=\"fort-art\" aria-hidden=\"true\">").Append(away ? ArmyArt(grade.Level, grade.Locked ? "🔒" : grade.Icon) : FortressArt(grade.Level))
                .Append(grade.Locked ? "<span class=\"fort-lock\">🔒</span>" : "").AppendLine("</div>");
            h.Append("<div class=\"fort-main\"><p class=\"grade-name\">").Append(E(grade.Grade)).AppendLine("</p>");
            h.Append("<p class=\"grade-detail\">").Append(E(grade.Detail)).AppendLine("</p>");
            h.AppendLine("<ol class=\"grade-ladder\">");
            for (int i = 0; i < grade.Levels.Count; i++)
                h.Append("<li").Append(grade.Locked ? "" : i < grade.Level ? " class=\"passed\"" : i == grade.Level ? " class=\"here\"" : "").Append('>').Append(E(grade.Levels[i])).AppendLine("</li>");
            h.AppendLine("</ol>");
            if (grade.Progress >= 0)
            {
                string width = (Math.Max(0, Math.Min(1, grade.Progress)) * 100).ToString("0.#", CultureInfo.InvariantCulture);
                h.Append("<div class=\"fort-gauge\"><span style=\"width:").Append(width).Append("%\"></span></div>");
                h.Append("<p class=\"fort-next\">").Append(E(grade.NextText ?? "")).AppendLine("</p>");
            }
            h.AppendLine("</div></div>");
            if (grade.Stats.Count > 0)
            {
                h.Append("<div class=\"fort-stats\" aria-label=\"").Append(E(grade.StatsTitle ?? "")).AppendLine("\">");
                foreach (var (label, value, sub) in grade.Stats)
                    h.Append("<div><span>").Append(E(label)).Append("</span><b>").Append(E(value)).Append("</b><em>").Append(E(sub ?? "")).AppendLine("</em></div>");
                h.AppendLine("</div>");
            }
            if (grade.Compare.Count == 0 && !string.IsNullOrEmpty(grade.Verdict))
                h.Append("<p class=\"fort-verdict solo\">").Append(E(grade.Verdict)).AppendLine("</p>");

            h.AppendLine("<div class=\"fort-grid\">");
            if (grade.Strip.Count > 0)
            {
                h.Append("<div class=\"fort-box\"><h4>").Append(E(grade.StripTitle)).AppendLine("</h4><div class=\"fort-strip\">");
                for (int i = 0; i < grade.Strip.Count; i++)
                {
                    var (outcome, tip) = grade.Strip[i];
                    bool inRun = grade.RunStart >= 0 && i >= grade.RunStart && i < grade.RunStart + grade.RunLength;
                    h.Append("<span class=\"").Append(outcome == 'W' ? "w" : outcome == 'D' ? "d" : "l").Append(inRun ? " run" : "")
                        .Append("\" title=\"").Append(E(tip)).Append("\"></span>");
                }
                h.AppendLine("</div>");
                if (!string.IsNullOrEmpty(grade.StripNote)) h.Append("<p class=\"fort-note\">").Append(E(grade.StripNote)).AppendLine("</p>");
                h.AppendLine("</div>");
            }
            if (grade.Compare.Count > 0)
            {
                h.Append("<div class=\"fort-box\"><h4>").Append(E(grade.CompareTitle)).Append(" <small><b class=\"fh\">")
                    .Append(E(grade.HomeLabel)).Append("</b> · <b class=\"fa\">").Append(E(grade.AwayLabel)).AppendLine("</b></small></h4><div class=\"fort-vs\">");
                foreach (var (label, homeValue, awayValue, share) in grade.Compare)
                {
                    string w = (Math.Max(0, Math.Min(1, share)) * 100).ToString("0.#", CultureInfo.InvariantCulture);
                    h.Append("<div class=\"fort-row\"><b>").Append(E(homeValue)).Append("</b><div><em>").Append(E(label))
                        .Append("</em><i><span style=\"width:").Append(w).Append("%\"></span></i></div><b>").Append(E(awayValue)).AppendLine("</b></div>");
                }
                h.AppendLine("</div>");
                if (!string.IsNullOrEmpty(grade.Verdict)) h.Append("<p class=\"fort-verdict\">").Append(E(grade.Verdict)).AppendLine("</p>");
                h.AppendLine("</div>");
            }
            if (grade.InvadersTitle != null)
            {
                h.Append("<div class=\"fort-box\"><h4>").Append(E(grade.InvadersTitle)).AppendLine("</h4>");
                if (grade.Invaders.Count == 0) h.Append("<p class=\"fort-safe\">").Append(E(grade.InvadersEmpty)).AppendLine("</p>");
                else
                {
                    h.AppendLine("<ul class=\"fort-list bad\">");
                    foreach (var item in grade.Invaders) h.Append("<li>").Append(E(item)).AppendLine("</li>");
                    h.AppendLine("</ul>");
                }
                h.AppendLine("</div>");
            }
            if (grade.Highlights.Count > 0)
            {
                h.Append("<div class=\"fort-box\"><h4>").Append(E(grade.HighlightsTitle)).AppendLine("</h4><ul class=\"fort-list good\">");
                foreach (var item in grade.Highlights) h.Append("<li>").Append(E(item)).AppendLine("</li>");
                h.AppendLine("</ul></div>");
            }
            h.AppendLine("</div>");
            if (grade.History.Count > 1)
            {
                h.Append("<div class=\"fort-history\"><h4>").Append(E(grade.HistoryTitle)).AppendLine("</h4><ol>");
                for (int i = 0; i < grade.History.Count; i++)
                {
                    var (season, level, name, detail) = grade.History[i];
                    h.Append("<li class=\"lv").Append(level).Append(i == grade.History.Count - 1 ? " now" : "").Append("\"><span class=\"fh-art\">")
                        .Append(away ? ArmyArt(level, null) : FortressArt(level)).Append("</span><b>").Append(E(season)).Append("</b><strong>").Append(E(name))
                        .Append("</strong><em>").Append(E(detail)).AppendLine("</em></li>");
                }
                h.AppendLine("</ol></div>");
            }
            h.AppendLine("</section>");
        }

        private void WriteCoverTeasers(StringBuilder h, CoverTeasers teasers)
        {
            h.Append("<section class=\"glance\"><h3>").Append(E(teasers.Title)).AppendLine("</h3>");
            if (teasers.Room != null)
            {
                var room = teasers.Room;
                h.Append("<a class=\"glance-room\" href=\"#").Append(E(teasers.RoomTarget)).AppendLine("\">");
                h.Append("<div class=\"glance-room-head\">");
                if (room.Crest?.Bytes != null) Art(h, room.Crest, "troom-crest");
                h.Append("<span>").Append(E(teasers.RoomTitle)).Append("</span><strong>").Append(room.Total).Append("</strong><em>")
                    .Append(E(teasers.RoomCount)).Append("</em><b>").Append(E(teasers.More)).AppendLine("</b></div>");
                h.AppendLine("<div class=\"glance-cups\">");
                int shown = 0;
                // recap-glory-v1 ④: this season's trophies first, glowing, with NEW under them.
                foreach (bool pass in teasers.RoomSeason == null ? new[] { false } : new[] { true, false })
                {
                    int shelfIndex = 0;
                    foreach (var shelf in room.Shelves)
                    {
                        bool gold = shelfIndex++ % 3 == 0;
                        foreach (var win in shelf.Wins)
                        {
                            bool isNew = teasers.RoomSeason != null && win.Season == teasers.RoomSeason;
                            if (teasers.RoomSeason != null && isNew != pass) continue;
                            if (shown++ >= 12) break;
                            h.Append(isNew ? "<figure class=\"new\" title=\"" : "<figure title=\"").Append(E(shelf.Competition + " · " + win.Season)).Append("\">");
                            if (shelf.Image?.Bytes != null) TrophyArt(h, shelf.Image, "trophy-art");
                            else h.Append(RoomCup(gold || isNew, false));
                            h.Append("<figcaption>").Append(E(isNew ? win.Season + " · " + teasers.RoomNew : win.Season)).AppendLine("</figcaption></figure>");
                        }
                    }
                }
                if (room.Total > 12) h.Append("<span class=\"troom-more\">+").Append(room.Total - 12).AppendLine("</span>");
                h.AppendLine("</div><div class=\"troom-ledge\"></div></a>");
            }
            if (teasers.Items.Count > 0)
            {
                h.AppendLine("<div class=\"glance-grid\">");
                foreach (var item in teasers.Items)
                {
                    h.Append("<a class=\"glance-card\" href=\"#").Append(E(item.Target)).Append("\">");
                    if (item.Image?.Bytes != null) PlayerArt(h, item.Image, "glance-face");
                    else h.Append("<span class=\"glance-icon\" aria-hidden=\"true\">").Append(E(item.Icon)).Append("</span>");
                    h.Append("<span class=\"glance-copy\"><em>").Append(E(item.Label)).Append("</em><strong>").Append(E(item.Value)).Append("</strong>");
                    if (!string.IsNullOrEmpty(item.Sub)) h.Append("<small>").Append(E(item.Sub)).Append("</small>");
                    h.Append("</span><b class=\"glance-go\">").Append(E(teasers.More)).AppendLine("</b></a>");
                }
                h.AppendLine("</div>");
            }
            h.AppendLine("</section>");
        }

        private void WriteFanFeed(StringBuilder h, FanFeed feed)
        {
            h.Append("<section class=\"fans\"><div class=\"fans-top\"><div class=\"fans-mood lv").Append(feed.MoodLevel).Append("\"><span>").Append(E(feed.MoodTitle))
                .Append("</span><strong>").Append(E(feed.MoodLabel)).Append("</strong><div class=\"fans-gauge\"><i style=\"width:").Append(feed.Mood).Append("%\"></i></div><em>")
                .Append(E(feed.MoodText)).AppendLine("</em></div>");
            if (feed.Trends.Count > 0)
            {
                h.Append("<div class=\"fans-trend\"><span>").Append(E(feed.TrendTitle)).Append("</span><ol>");
                for (int i = 0; i < feed.Trends.Count; i++)
                    h.Append("<li><b>").Append(i + 1).Append("</b>").Append(E(feed.Trends[i].StartsWith("#") ? feed.Trends[i] : "#" + feed.Trends[i])).Append("</li>");
                h.AppendLine("</ol></div>");
            }
            // recap-tidy2-v1: the first posts show, the rest open with one button (pure CSS: a checkbox before the list).
            bool fold = feed.Posts.Count > FanFeed.Shown && !string.IsNullOrEmpty(feed.MoreLabel);
            h.Append("</div><h4 class=\"fans-feed-title\">").Append(E(feed.FeedTitle)).AppendLine("</h4>");
            if (fold) h.AppendLine("<input type=\"checkbox\" class=\"fans-more-toggle\" id=\"fans-more-toggle\" hidden>");
            h.AppendLine("<ul class=\"fans-feed\">");
            int index = 0;
            foreach (var post in feed.Posts)
            {
                h.Append("<li class=\"fan-post t").Append(post.Tone > 0 ? "pos" : post.Tone < 0 ? "neg" : "mid").Append(fold && index++ >= FanFeed.Shown ? " fan-extra" : "").Append("\"><span class=\"fan-avatar\">").Append(E(post.Avatar))
                    .Append("</span><div class=\"fan-body\"><p class=\"fan-head\"><b>").Append(E(post.Nick)).Append("</b>");
                if (!string.IsNullOrEmpty(post.Persona)) h.Append("<i class=\"fan-persona p-").Append(E(post.PersonaKey ?? "")).Append("\">").Append(E(post.Persona)).Append("</i>");
                h.Append("<span>").Append(E(post.Ago)).Append("</span>");
                if (post.Hot) h.Append("<em>").Append(E(feed.HotLabel)).Append("</em>");
                h.Append("</p><p class=\"fan-text\">").Append(E(post.Text)).Append("</p><p class=\"fan-meta\">👍 ").Append(post.Likes.ToString(CultureInfo.InvariantCulture))
                    .Append(" · 💬 ").Append(post.Replies.Count.ToString(CultureInfo.InvariantCulture)).AppendLine("</p>");
                if (post.Replies.Count > 0)
                {
                    h.Append("<ul class=\"fan-replies\">");
                    foreach (var reply in post.Replies)
                        h.Append("<li><b>").Append(E(reply.Nick)).Append("</b> ").Append(E(reply.Text)).Append("</li>");
                    h.Append("</ul>");
                }
                h.AppendLine("</div></li>");
            }
            h.Append("</ul>");
            if (fold)
                h.Append("<label for=\"fans-more-toggle\" class=\"fans-more\">")
                    .Append(E(feed.MoreLabel.Replace("{count}", (feed.Posts.Count - FanFeed.Shown).ToString(CultureInfo.InvariantCulture)))).Append("</label>");
            h.Append("<p class=\"note\">").Append(E(feed.Note)).AppendLine("</p></section>");
        }

        private string AiText(string key) => _doc.AiTexts.TryGetValue(key, out var text) ? text : key;

        private static string Initial(string name) => string.IsNullOrWhiteSpace(name) ? "?" : name.Trim().Substring(0, 1);

        private static int Hue(string name)
        {
            unchecked
            {
                int hash = 17;
                foreach (char c in name ?? "") hash = hash * 31 + c;
                return Math.Abs(hash % 360);
            }
        }

        private void WriteRivalFans(StringBuilder h, RivalFanFeed feed)
        {
            h.Append("<section class=\"rivalfans\"><h4>").Append(E(feed.Title)).AppendLine("</h4><ul>");
            foreach (var (team, nick, text) in feed.Posts)
                h.Append("<li><span class=\"pq-avatar\" style=\"--h:").Append(Hue(team)).Append("\">").Append(E(Initial(team))).Append("</span><div><p><b>").Append(E(nick))
                    .Append("</b><i>").Append(E(team)).Append("</i></p><p class=\"rf-text\">").Append(E(text)).AppendLine("</p></div></li>");
            h.Append("</ul><p class=\"note\">").Append(E(feed.Note)).AppendLine("</p></section>");
        }

        private void WriteDocumentary(StringBuilder h, AiDocumentary docu)
        {
            h.Append("<section class=\"docu\"><div class=\"docu-poster\"><span class=\"docu-kicker\">").Append(E(docu.Kicker)).Append("</span><h3>").Append(E(docu.Title))
                .Append("</h3><p>").Append(E(docu.Tagline)).Append("</p><em>").Append(E(docu.EpisodesLabel)).AppendLine("</em></div><ol class=\"docu-eps\">");
            int number = 1;
            foreach (var (title, summary) in docu.Episodes)
                h.Append("<li><b>").Append(number++).Append("</b><div><strong>").Append(E(title)).Append("</strong><p>").Append(E(summary)).AppendLine("</p></div></li>");
            h.Append("</ol><p class=\"note\">").Append(E(docu.Note)).AppendLine("</p></section>");
        }

        private void WriteAiCorner(StringBuilder h, AiCorner corner)
        {
            h.AppendLine("<section class=\"ai-corner\">");
            if (corner.Interview.Count > 0)
            {
                h.Append("<div class=\"presser\"><header class=\"presser-head\"><span class=\"presser-tag\">🎙️ PRESS CONFERENCE</span><h3>").Append(E(corner.InterviewTitle))
                    .Append("</h3><p>").Append(E(corner.Byline)).AppendLine("</p></header><ol class=\"presser-list\">");
                foreach (var (reporter, outlet, question, answer) in corner.Interview)
                {
                    string who = string.IsNullOrWhiteSpace(reporter) ? "기자" : reporter;
                    h.Append("<li><div class=\"pq\"><span class=\"pq-avatar\" style=\"--h:").Append(Hue(who)).Append("\">").Append(E(Initial(who))).Append("</span><div class=\"pq-body\"><p class=\"pq-who\"><b>")
                        .Append(E(who)).Append("</b>");
                    if (!string.IsNullOrWhiteSpace(outlet)) h.Append("<span>").Append(E(outlet)).Append("</span>");
                    h.Append("</p><p class=\"pq-text\">").Append(E(question)).AppendLine("</p></div></div>");
                    h.Append("<div class=\"pa\"><div class=\"pa-body\"><p class=\"pa-who\">").Append(E(corner.ManagerLabel)).Append("</p><p class=\"pa-text\">").Append(E(answer)).Append("</p></div>");
                    if (corner.Crest?.Bytes != null) Art(h, corner.Crest, "pa-avatar");
                    else h.Append("<span class=\"pa-avatar pa-blank\">⚽</span>");
                    h.AppendLine("</div></li>");
                }
                h.AppendLine("</ol></div>");
            }
            if (corner.Column.Count > 0)
            {
                h.Append("<article class=\"col\"><p class=\"col-kicker\">COLUMN · ").Append(E(corner.ColumnTitle)).AppendLine("</p>");
                h.Append("<h3 class=\"col-title\">").Append(E(string.IsNullOrWhiteSpace(corner.Headline) ? corner.ColumnTitle : corner.Headline)).AppendLine("</h3>");
                if (!string.IsNullOrWhiteSpace(corner.Columnist))
                    h.Append("<p class=\"col-byline\"><span class=\"pq-avatar\" style=\"--h:").Append(Hue(corner.Columnist)).Append("\">").Append(E(Initial(corner.Columnist)))
                        .Append("</span><b>").Append(E(corner.Columnist)).Append("</b>").Append(string.IsNullOrWhiteSpace(corner.Outlet) ? "" : "<span>" + E(corner.Outlet) + "</span>").AppendLine("</p>");
                h.AppendLine("<div class=\"col-body\">");
                for (int i = 0; i < corner.Column.Count; i++)
                {
                    h.Append("<p>").Append(E(corner.Column[i])).AppendLine("</p>");
                    if (i == 0 && !string.IsNullOrWhiteSpace(corner.PullQuote))
                        h.Append("<blockquote class=\"col-pull\">“").Append(E(corner.PullQuote)).AppendLine("”</blockquote>");
                }
                h.AppendLine("</div></article>");
            }
            h.Append("<p class=\"note\">").Append(E(corner.Note)).AppendLine("</p></section>");
        }

        /// <summary>The browser page's "use your own AI" box: copy the request, paste the answer (AI edition).</summary>
        private void WriteAiBox(StringBuilder h)
        {
            string key = (_doc.Club ?? "") + "|" + (_doc.Season ?? "");
            h.Append("<section class=\"ai-box\" data-key=\"").Append(E(key)).Append("\"");
            foreach (var name in new[] { "copied", "failed", "done", "fans.note", "corner.title", "corner.interview", "corner.column", "corner.byline", "corner.note", "corner.manager", "rival.title", "docu.kicker" })
                h.Append(" data-").Append(name.Replace('.', '-')).Append("=\"").Append(E(AiText("ai." + (name.StartsWith("fans") || name.StartsWith("corner") || name.StartsWith("rival") || name.StartsWith("docu") ? name : "box." + name)))).Append('"');
            var personas = new System.Collections.Generic.Dictionary<string, string>();
            foreach (var pair in _doc.AiTexts)
                if (pair.Key.StartsWith("fans.persona.", StringComparison.Ordinal)) personas[pair.Key.Substring("fans.persona.".Length)] = pair.Value;
            h.Append(" data-personas=\"").Append(E(System.Text.Json.JsonSerializer.Serialize(personas))).Append('"');
            h.AppendLine(">");
            h.Append("<h3>").Append(E(AiText("ai.box.title"))).Append("</h3><p>").Append(E(AiText("ai.box.intro"))).AppendLine("</p>");
            h.Append("<ol><li><b>").Append(E(AiText("ai.box.step1"))).Append("</b> <button type=\"button\" class=\"ai-copy\">📋 ").Append(E(AiText("ai.box.copy"))).AppendLine("</button></li>");
            h.Append("<li><b>").Append(E(AiText("ai.box.step2"))).Append("</b><textarea class=\"ai-answer\" rows=\"5\" placeholder=\"").Append(E(AiText("ai.box.paste"))).AppendLine("\"></textarea>");
            h.Append("<div class=\"ai-actions\"><button type=\"button\" class=\"ai-apply\">✨ ").Append(E(AiText("ai.box.apply"))).Append("</button><button type=\"button\" class=\"ai-clear\">")
                .Append(E(AiText("ai.box.clear"))).AppendLine("</button><span class=\"ai-status\" role=\"status\"></span></div></li></ol>");
            h.Append("<p class=\"note\">").Append(E(AiText("ai.box.auto"))).AppendLine("</p>");
            h.Append("<textarea class=\"ai-prompt\" readonly hidden>").Append(E(_aiPrompt)).AppendLine("</textarea></section>");
        }

        private void WriteDerby(StringBuilder h, DerbyCard d)
        {
            double total = Math.Max(1, d.Played);
            string Pct(int n) => (n * 100.0 / total).ToString("0.#", CultureInfo.InvariantCulture);
            h.Append("<section class=\"derby\"><header><span>⚔️ DERBY</span><h3>").Append(E(d.Team)).Append("</h3><p>").Append(E(d.Subtitle)).Append("</p><em>").Append(E(d.Verdict)).AppendLine("</em></header>");
            h.Append("<div class=\"derby-all\"><p>").Append(E(d.AllTimeTitle)).Append("</p><div class=\"derby-bar\"><i class=\"w\" style=\"width:").Append(Pct(d.Won)).Append("%\">").Append(d.Won)
                .Append("</i><i class=\"d\" style=\"width:").Append(Pct(d.Drawn)).Append("%\">").Append(d.Drawn).Append("</i><i class=\"l\" style=\"width:").Append(Pct(d.Lost)).Append("%\">").Append(d.Lost)
                .Append("</i></div><small>").Append(d.For).Append(" : ").Append(d.Against).AppendLine("</small></div><ul class=\"derby-games\">");
            foreach (var m in d.Matches)
                h.Append("<li class=\"").Append(m.Outcome == 'W' ? "w" : m.Outcome == 'D' ? "d" : "l").Append("\"><b>").Append(E(m.Score)).Append("</b><span>").Append(E(m.Venue))
                    .Append(string.IsNullOrEmpty(m.Competition) ? "" : " · " + E(m.Competition)).Append("</span><small>").Append(E(m.Date)).AppendLine("</small></li>");
            h.AppendLine("</ul></section>");
        }

        private void WriteStocks(StringBuilder h, StockBoard board)
        {
            h.Append("<section class=\"stocks\"><div class=\"stock-head\"><span></span><span>").Append(E(board.BuyLabel)).Append("</span><span>").Append(E(board.NowLabel)).AppendLine("</span><span></span></div>");
            foreach (var r in board.Rows)
            {
                string css = r.Change > 0.5 ? "up" : r.Change < -0.5 ? "down" : "flat";
                string arrow = css == "up" ? "▲" : css == "down" ? "▼" : "–";
                h.Append("<div class=\"stock ").Append(css).Append("\"><div class=\"stock-name\">");
                PlayerArt(h, r.Portrait, "stock-face");
                h.Append("<b>").Append(E(r.Name)).Append("</b><em>").Append(E(r.Grade)).Append("</em></div><span>").Append(E(r.Buy)).Append("</span><span>").Append(E(r.Now))
                    .Append("</span><strong>").Append(arrow).Append(' ').Append(Math.Abs(r.Change).ToString("0", CultureInfo.InvariantCulture)).AppendLine("%</strong></div>");
            }
            h.Append("<p class=\"note\">").Append(E(board.Note)).AppendLine("</p></section>");
        }

        private void WriteMonths(StringBuilder h, MonthReport report)
        {
            h.AppendLine("<div class=\"months\">");
            foreach (var m in report.Months)
            {
                string tier = m.Grade.StartsWith("A") ? "a" : m.Grade.StartsWith("B") ? "b" : m.Grade == "C" ? "c" : "f";
                h.Append("<div class=\"month g-").Append(tier).Append("\"><span class=\"month-name\">").Append(E(m.Label)).Append("</span><strong>").Append(E(m.Grade))
                    .Append("</strong><p>").Append(m.Won).Append("승 ").Append(m.Drawn).Append("무 ").Append(m.Lost).Append("패</p><small>").Append(m.For).Append(" : ").Append(m.Against)
                    .Append("</small><em>").Append(E(report.BestLabel)).Append(' ').Append(E(m.Best)).AppendLine("</em></div>");
            }
            h.Append("</div><p class=\"note\">").Append(E(report.Note)).AppendLine("</p>");
        }

        private void WriteRoad(StringBuilder h, CareerRoad road)
        {
            h.AppendLine("<div class=\"road\"><ol>");
            string lastClub = null;
            foreach (var stop in road.Stops)
            {
                bool moved = lastClub != null && stop.Club != lastClub;
                lastClub = stop.Club;
                h.Append("<li class=\"").Append(stop.Current ? "now " : "").Append(moved ? "moved " : "").Append("z-").Append(E(stop.Zone ?? "none")).Append("\"><span class=\"road-dot\"></span><b>")
                    .Append(E(stop.Season)).Append("</b><strong>").Append(E(stop.Club)).Append("</strong><em>").Append(E(stop.Place)).Append("</em>");
                if (stop.Titles.Count > 0)
                {
                    h.Append("<p class=\"road-cups\">");
                    foreach (var title in stop.Titles) h.Append("<span title=\"").Append(E(title)).Append("\">🏆</span>");
                    h.Append("</p>");
                }
                h.AppendLine("</li>");
            }
            h.Append("</ol></div><p class=\"note\">").Append(E(road.Note)).AppendLine("</p>");
        }

        private void WriteAlbum(StringBuilder h, YouthAlbum album)
        {
            h.Append("<section class=\"album\"><p class=\"album-sub\">").Append(E(album.Subtitle)).AppendLine("</p><div class=\"album-grid\">");
            foreach (var e in album.Entries)
            {
                h.Append("<figure class=\"album-card").Append(e.Current ? " now" : "").Append("\"><div class=\"album-photo\">");
                PlayerArt(h, e.Portrait, "album-face");
                h.Append("</div><figcaption><b>").Append(E(e.Name)).Append("</b><span>").Append(E(e.Line)).Append("</span><em>Class of ").Append(E(e.Season)).AppendLine("</em></figcaption></figure>");
            }
            h.AppendLine("</div></section>");
        }

        private int _votes;

        private void WriteMvpVote(StringBuilder h, MvpVote vote)
        {
            if (vote.Candidates.Count == 0) return;
            string id = "mvpv-" + (++_votes).ToString(CultureInfo.InvariantCulture);
            h.Append("<div class=\"mvpv\"><input type=\"checkbox\" class=\"mvpv-toggle\" id=\"").Append(id).Append("\"><label class=\"mvpv-btn\" for=\"")
                .Append(id).Append("\">🗳️ ").Append(E(vote.Reveal)).AppendLine("</label><div class=\"mvpv-cards\">");
            for (int i = 0; i < vote.Candidates.Count; i++)
            {
                var c = vote.Candidates[i];
                int order = i == 0 ? 2 : i == 1 ? 1 : 3;
                h.Append("<article class=\"mvpv-card").Append(c.Winner ? " win" : "").Append("\" style=\"order:").Append(order).Append("\">");
                h.Append("<span class=\"mvpv-crown\">").Append(E(vote.WinnerLabel)).Append("</span>");
                PlayerArt(h, c.Portrait, "mvpv-face");
                if (!string.IsNullOrEmpty(c.Position)) h.Append("<em>").Append(E(c.Position)).Append("</em>");
                h.Append("<strong>").Append(E(c.Name)).Append("</strong><small>").Append(E(c.Line)).Append("</small>");
                h.Append("<div class=\"mvpv-share\"><i><span style=\"width:").Append(c.Share).Append("%\"></span></i><b>").Append(c.Share).AppendLine("%</b></div></article>");
            }
            h.Append("</div><p class=\"note\">").Append(E(vote.Note)).AppendLine("</p></div>");
        }

        private void WriteBigMatches(StringBuilder h, BigMatches matches)
        {
            h.AppendLine("<div class=\"bigm\">");
            foreach (var m in matches.Matches)
            {
                h.Append("<article class=\"bigm-card ").Append(m.Kind == "goals" ? "goals" : m.Win ? "win" : "loss").Append("\"><p class=\"bigm-label\">").Append(m.Kind == "goals" ? "🔥 " : m.Win ? "⚡ " : "💔 ").Append(E(m.Label)).AppendLine("</p>");
                h.Append("<div class=\"bigm-score\"><b>").Append(E(m.Score)).Append("</b><span>").Append(E(m.Opponent)).AppendLine("</span></div>");
                h.Append("<p class=\"bigm-meta\">").Append(E(m.Meta)).AppendLine("</p>");
                if (m.Reasons.Count > 0)
                {
                    h.Append("<ul>");
                    foreach (var r in m.Reasons) h.Append("<li>").Append(E(r)).Append("</li>");
                    h.AppendLine("</ul>");
                }
                h.AppendLine("</article>");
            }
            h.AppendLine("</div>");
        }

        private void WriteConquest(StringBuilder h, AwayConquest conquest)
        {
            h.Append("<section class=\"conq\"><div class=\"conq-head\"><strong>").Append(E(conquest.Grade)).Append("</strong><span>").Append(E(conquest.Summary))
                .Append("</span><div class=\"conq-meter\"><span style=\"width:")
                .Append((conquest.Total == 0 ? 0 : conquest.Conquered * 100.0 / conquest.Total).ToString("0.#", CultureInfo.InvariantCulture)).AppendLine("%\"></span></div></div>");
            h.AppendLine("<ul class=\"conq-flags\">");
            foreach (var f in conquest.Flags)
            {
                string css = f.State switch { 'W' => "w", 'D' => "d", 'L' => "l", _ => "none" };
                h.Append("<li class=\"").Append(css).Append("\" title=\"").Append(E(f.Team + (f.Score.Length > 0 ? " " + f.Score : ""))).Append("\">")
                    .Append("<svg viewBox=\"0 0 40 46\" aria-hidden=\"true\"><rect x=\"4\" y=\"2\" width=\"2.4\" height=\"42\" rx=\"1\" class=\"pole\"/>")
                    .Append("<path d=\"M6.4 4 H36 L29 13 L36 22 H6.4Z\" class=\"cloth\"/></svg>")
                    .Append("<b>").Append(E(f.Team)).Append("</b>");
                if (f.Score.Length > 0) h.Append("<small>").Append(E(f.Score)).Append("</small>");
                h.AppendLine("</li>");
            }
            h.Append("</ul><p class=\"note\">").Append(E(conquest.Legend)).AppendLine("</p></section>");
        }

        /// <summary>The away army's grade as a banner: a big emblem on a pennant in the grade's colour.</summary>
        private static string ArmyArt(int level, string icon)
        {
            string[] icons = { "🛋️", "🧳", "🚩", "⚔️", "👑" };
            string[] colours = { "#5b6574", "#3d7bd9", "#2fa36b", "#c2412d", "#e0a526" };
            int at = Math.Max(0, Math.Min(4, level));
            string glyph = string.IsNullOrEmpty(icon) ? icons[at] : icon;
            return "<svg viewBox=\"0 0 120 96\" xmlns=\"http://www.w3.org/2000/svg\">"
                + "<ellipse cx=\"60\" cy=\"88\" rx=\"54\" ry=\"6\" fill=\"rgba(0,0,0,.28)\"/>"
                + "<line x1=\"30\" y1=\"8\" x2=\"30\" y2=\"88\" stroke=\"#8a6b3c\" stroke-width=\"4\" stroke-linecap=\"round\"/>"
                + "<path d=\"M32 10 H100 L88 34 L100 58 H32Z\" fill=\"" + colours[at] + "\"/>"
                + "<path d=\"M32 10 H100 L88 34 L100 58 H32Z\" fill=\"url(#armyShine)\"/>"
                + "<defs><linearGradient id=\"armyShine\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\".25\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\".15\"/></linearGradient></defs>"
                + "<text x=\"62\" y=\"44\" font-size=\"26\" text-anchor=\"middle\">" + glyph + "</text></svg>";
        }

        /// <summary>A small drawing of each fortress grade: sandcastle, wooden fence, stone wall, citadel, steel fortress.</summary>
        private static string FortressArt(int level)
        {
            const string open = "<svg viewBox=\"0 0 120 96\" xmlns=\"http://www.w3.org/2000/svg\">";
            const string ground = "<ellipse cx=\"60\" cy=\"88\" rx=\"54\" ry=\"6\" fill=\"rgba(0,0,0,.28)\"/>";
            switch (level)
            {
                case 0:
                    return open + ground
                        + "<path d=\"M18 86 Q60 60 102 86Z\" fill=\"#d9b778\"/>"
                        + "<rect x=\"38\" y=\"56\" width=\"44\" height=\"30\" rx=\"3\" fill=\"#e6c88d\"/>"
                        + "<path d=\"M34 58 L46 40 L58 58Z M62 58 L74 40 L86 58Z\" fill=\"#e9cf9a\"/>"
                        + "<rect x=\"55\" y=\"70\" width=\"10\" height=\"16\" rx=\"5\" fill=\"#b8955a\"/>"
                        + "<line x1=\"74\" y1=\"40\" x2=\"74\" y2=\"24\" stroke=\"#8a6b3c\" stroke-width=\"2\"/><path d=\"M74 24 L88 28 L74 32Z\" fill=\"#e85d4a\"/>"
                        + "<circle cx=\"44\" cy=\"74\" r=\"1.6\" fill=\"#b8955a\"/><circle cx=\"76\" cy=\"66\" r=\"1.4\" fill=\"#b8955a\"/></svg>";
                case 1:
                {
                    var sb = new StringBuilder(open + ground);
                    for (int i = 0; i < 9; i++)
                    {
                        int x = 14 + i * 11, top = 34 + (i % 2) * 6;
                        sb.Append("<path d=\"M").Append(x).Append(" 86 V").Append(top + 6).Append(" L").Append(x + 4.5).Append(' ').Append(top)
                            .Append(" L").Append(x + 9).Append(' ').Append(top + 6).Append(" V86Z\" fill=\"").Append(i % 2 == 0 ? "#a06a3a" : "#8c5a2f").Append("\"/>");
                    }
                    sb.Append("<rect x=\"12\" y=\"52\" width=\"100\" height=\"5\" fill=\"#6e4522\"/><rect x=\"12\" y=\"72\" width=\"100\" height=\"5\" fill=\"#6e4522\"/></svg>");
                    return sb.ToString();
                }
                case 2:
                {
                    var sb = new StringBuilder(open + ground);
                    sb.Append("<path d=\"M10 86 V44 H20 V36 H30 V44 H44 V36 H54 V44 H66 V36 H76 V44 H90 V36 H100 V44 H110 V86Z\" fill=\"#8e96a3\"/>");
                    for (int row = 0; row < 5; row++)
                        for (int col = 0; col < 6; col++)
                        {
                            int x = 12 + col * 17 + (row % 2) * 8, y = 48 + row * 8;
                            if (x > 100) continue;
                            sb.Append("<rect x=\"").Append(x).Append("\" y=\"").Append(y).Append("\" width=\"15\" height=\"6\" rx=\"1\" fill=\"").Append((row + col) % 3 == 0 ? "#a7afbb" : "#9ba3af").Append("\"/>");
                        }
                    sb.Append("</svg>");
                    return sb.ToString();
                }
                case 3:
                    return open + ground
                        + "<rect x=\"30\" y=\"46\" width=\"60\" height=\"40\" fill=\"#7f8ea6\"/>"
                        + "<path d=\"M30 46 V40 H38 V46 H46 V40 H54 V46 H66 V40 H74 V46 H82 V40 H90 V46Z\" fill=\"#7f8ea6\"/>"
                        + "<rect x=\"14\" y=\"32\" width=\"22\" height=\"54\" fill=\"#91a0b8\"/><rect x=\"84\" y=\"32\" width=\"22\" height=\"54\" fill=\"#91a0b8\"/>"
                        + "<path d=\"M12 34 L25 16 L38 34Z M82 34 L95 16 L108 34Z\" fill=\"#3e6fd1\"/>"
                        + "<path d=\"M50 86 V66 Q60 56 70 66 V86Z\" fill=\"#2a3446\"/>"
                        + "<rect x=\"22\" y=\"46\" width=\"6\" height=\"10\" rx=\"3\" fill=\"#2a3446\"/><rect x=\"92\" y=\"46\" width=\"6\" height=\"10\" rx=\"3\" fill=\"#2a3446\"/>"
                        + "<line x1=\"95\" y1=\"16\" x2=\"95\" y2=\"6\" stroke=\"#cfd6e2\" stroke-width=\"1.6\"/><path d=\"M95 6 L106 9 L95 12Z\" fill=\"#f2ad3d\"/></svg>";
                default:
                    return open
                        + "<defs><linearGradient id=\"steel\" x1=\"0\" x2=\"1\"><stop offset=\"0\" stop-color=\"#9aa7b8\"/><stop offset=\".5\" stop-color=\"#e8eef6\"/><stop offset=\"1\" stop-color=\"#8593a6\"/></linearGradient></defs>"
                        + "<circle cx=\"60\" cy=\"50\" r=\"44\" fill=\"rgba(242,173,61,.16)\"/>" + ground
                        + "<rect x=\"26\" y=\"44\" width=\"68\" height=\"42\" fill=\"url(#steel)\"/>"
                        + "<path d=\"M26 44 V38 H34 V44 H42 V38 H50 V44 H70 V38 H78 V44 H86 V38 H94 V44Z\" fill=\"url(#steel)\"/>"
                        + "<rect x=\"8\" y=\"30\" width=\"22\" height=\"56\" fill=\"url(#steel)\"/><rect x=\"90\" y=\"30\" width=\"22\" height=\"56\" fill=\"url(#steel)\"/>"
                        + "<rect x=\"48\" y=\"20\" width=\"24\" height=\"30\" fill=\"url(#steel)\"/>"
                        + "<path d=\"M6 32 L19 14 L32 32Z M88 32 L101 14 L114 32Z M46 22 L60 2 L74 22Z\" fill=\"#f2ad3d\"/>"
                        + "<path d=\"M50 86 V66 Q60 56 70 66 V86Z\" fill=\"#1d2433\"/><path d=\"M52 70 H68 M52 76 H68 M52 82 H68\" stroke=\"#f2ad3d\" stroke-width=\"1.4\"/>"
                        + "<rect x=\"16\" y=\"44\" width=\"6\" height=\"10\" rx=\"3\" fill=\"#1d2433\"/><rect x=\"98\" y=\"44\" width=\"6\" height=\"10\" rx=\"3\" fill=\"#1d2433\"/>"
                        + "<circle cx=\"60\" cy=\"34\" r=\"5\" fill=\"#f2ad3d\"/></svg>";
            }
        }

        private void WritePlayerCards(StringBuilder h, PlayerCards cards)
        {
            if (cards.Cards.Count == 0) return;
            h.AppendLine("<div class=\"pcd-cards\">");
            foreach (var card in cards.Cards)
            {
                string tier = card.Tier switch { 3 => "icon", 2 => "gold", 1 => "silver", _ => "bronze" };
                h.Append("<div class=\"pcd ").Append(tier).AppendLine("\">");
                h.Append("<div class=\"pcd-top\"><strong>").Append(E(card.Rating)).Append("</strong><span>").Append(E(card.Position ?? "")).Append("</span>");
                if (card.Number is int number) h.Append("<em>#").Append(number).Append("</em>");
                h.AppendLine("</div>");
                PlayerArt(h, card.Portrait, "pcd-face");
                h.Append("<p class=\"pcd-name\">").Append(E(card.Name)).AppendLine("</p>");
                h.Append("<dl><div><dt>").Append(E(cards.AppsLabel)).Append("</dt><dd>").Append(E(card.Apps)).Append("</dd></div>")
                    .Append("<div><dt>").Append(E(cards.GoalsLabel)).Append("</dt><dd>").Append(card.Goals).Append("</dd></div>")
                    .Append("<div><dt>").Append(E(cards.AssistsLabel)).Append("</dt><dd>").Append(card.Assists).AppendLine("</dd></div></dl>");
                h.Append("<p class=\"pcd-tier\">").Append(E(card.Tier >= 0 && card.Tier < cards.TierNames.Count ? cards.TierNames[card.Tier] : ""));
                if (!string.IsNullOrEmpty(card.Note)) h.Append(" · ").Append(E(card.Note));
                h.AppendLine("</p>");
                if (card.TeamRanks.Count > 0)
                {
                    h.Append("<div class=\"y5-ranks\"><strong>").Append(E(cards.RankTitle)).Append("</strong><span>│ ").Append(E(cards.AverageLabel)).Append("</span>");
                    foreach (var rank in card.TeamRanks)
                    {
                        h.Append("<div title=\"").Append(E(rank.Label + " " + rank.Value + " · " + cards.AverageLabel + " " + rank.Average))
                            .Append("\"><span>").Append(E(rank.Label)).Append("</span><span>").Append(E(rank.Value))
                            .Append("</span><b>").Append(E(rank.Text)).Append("</b><i><i style=\"width:")
                            .Append(rank.Bar).Append("%\"></i><i style=\"left:").Append(rank.Tick).Append("%\"></i></i></div>");
                    }
                    h.Append("</div>");
                }
                h.AppendLine("</div>");
            }
            h.AppendLine("</div>");
        }

        private void WriteGrowthChart(StringBuilder h, GrowthChart chart)
        {
            if (chart.Players.Count == 0) return;
            h.AppendLine("<div class=\"growth-lines\">");
            foreach (var line in chart.Players)
            {
                h.AppendLine("<div class=\"gl\">");
                h.Append("<div class=\"gl-head\">");
                PlayerArt(h, line.Portrait, "gl-face");
                h.Append("<strong>").Append(E(line.Name)).Append("</strong><span>").Append(E(line.Trend)).AppendLine("</span></div>");
                var rated = line.Seasons.Where(s => s.Rating > 0).ToList();
                if (rated.Count >= 2)
                {
                    double min = Math.Min(6.0, rated.Min(s => s.Rating)), max = Math.Max(7.6, rated.Max(s => s.Rating));
                    int n = line.Seasons.Count;
                    var points = new StringBuilder();
                    h.Append("<svg viewBox=\"0 0 240 70\" class=\"gl-chart\" role=\"img\">");
                    for (int i = 0; i < n; i++)
                    {
                        var point = line.Seasons[i];
                        if (point.Rating <= 0) continue;
                        double x = n > 1 ? 14 + 212.0 * i / (n - 1) : 120, y = 58 - 46 * (point.Rating - min) / Math.Max(0.1, max - min);
                        points.Append(F(x)).Append(',').Append(F(y)).Append(' ');
                    }
                    h.Append("<polyline points=\"").Append(points.ToString().Trim()).Append("\"/>");
                    for (int i = 0; i < n; i++)
                    {
                        var point = line.Seasons[i];
                        if (point.Rating <= 0) continue;
                        double x = n > 1 ? 14 + 212.0 * i / (n - 1) : 120, y = 58 - 46 * (point.Rating - min) / Math.Max(0.1, max - min);
                        h.Append("<circle cx=\"").Append(F(x)).Append("\" cy=\"").Append(F(y)).Append("\" r=\"3.5\"/>");
                    }
                    h.AppendLine("</svg>");
                }
                h.AppendLine("<ol class=\"gl-seasons\">");
                foreach (var entry in line.Seasons)
                    h.Append("<li><b>").Append(E(entry.Season)).Append("</b><span>").Append(entry.Rating > 0 ? E(entry.Rating.ToString("0.00", System.Globalization.CultureInfo.InvariantCulture)) : "-")
                        .Append("</span><i>").Append(entry.Apps).Append(" · ").Append(entry.Goals).AppendLine("</i></li>");
                h.AppendLine("</ol></div>");
            }
            h.AppendLine("</div>");
            if (!string.IsNullOrEmpty(chart.Caption)) h.Append("<p class=\"note\">").Append(E(chart.Caption)).AppendLine("</p>");
        }
    }
}
