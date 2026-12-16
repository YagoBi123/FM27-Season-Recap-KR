using System.Linq;
using System.Text;

namespace SeasonReview
{
    /// <summary>The same report as Markdown, e.g. for forum posts.</summary>
    internal static class MarkdownRenderer
    {
        public static string Render(ReportDocument doc)
        {
            var m = new StringBuilder();
            m.Append("# ").AppendLine(Inline(doc.Title)).AppendLine();
            m.Append('*').Append(Inline(doc.Subtitle)).AppendLine("*").AppendLine();
            if (!string.IsNullOrEmpty(doc.Banner)) m.Append("**").Append(Inline(doc.Banner)).AppendLine("**").AppendLine();
            if (doc.Notice != null) m.Append("> ").AppendLine(Inline(doc.Notice)).AppendLine();

            if (doc.Tiles.Count > 0)
            {
                var header = new StringBuilder("|");
                var line = new StringBuilder("|");
                var values = new StringBuilder("|");
                foreach (var (label, value) in doc.Tiles)
                {
                    header.Append(' ').Append(Cell(label)).Append(" |");
                    line.Append("---|");
                    values.Append(" **").Append(Cell(value)).Append("** |");
                }
                m.AppendLine(header.ToString()).AppendLine(line.ToString()).AppendLine(values.ToString()).AppendLine();
            }

            foreach (var section in doc.Sections)
            {
                m.Append("## ").AppendLine(Inline(section.Title)).AppendLine();
                foreach (var block in section.Blocks) Block(m, block);
            }

            m.AppendLine("---").AppendLine();
            foreach (var line in doc.Footer) m.Append('*').Append(Inline(line)).AppendLine("*  ");
            return m.ToString();
        }

        private static void Block(StringBuilder m, Block block)
        {
            switch (block)
            {
                case Paragraph p:
                    m.AppendLine(Inline(p.Text)).AppendLine();
                    break;
                case Keywords k when k.Items.Count > 0:
                    m.AppendLine(Inline(string.Join("  ", k.Items))).AppendLine();
                    break;
                case Note n:
                    m.Append('*').Append(Inline(n.Text)).AppendLine("*").AppendLine();
                    break;
                case Subheading s:
                    m.Append("### ").AppendLine(Inline(s.Text)).AppendLine();
                    break;
                case Bullets b:
                    foreach (var item in b.Items) m.Append("- ").AppendLine(Inline(item));
                    m.AppendLine();
                    break;
                case SeasonMvp mvp:
                    m.Append("**").Append(Inline(mvp.Title)).Append(": ").Append(Inline(mvp.Name)).AppendLine("**  ");
                    m.Append(Inline(mvp.StatsSummary)).Append(' ').AppendLine(Inline(mvp.Selection)).AppendLine();
                    break;
                case TrophyShelf trophies:
                    m.Append("### ").AppendLine(Inline(trophies.Title)).AppendLine();
                    if (trophies.Competitions.Count == 0) m.AppendLine(Inline(trophies.EmptyMessage));
                    foreach (var title in trophies.Competitions) m.Append("- ").AppendLine(Inline(title));
                    m.AppendLine();
                    break;
                case CompetitionCard card:
                    m.Append("### ").AppendLine(Inline(card.Name)).AppendLine();
                    if (!string.IsNullOrEmpty(card.Outcome)) m.Append("**").Append(Inline(card.Outcome)).AppendLine("**").AppendLine();
                    Block(m, card.Facts);
                    break;
                case Pitch pitch:
                    m.Append("### ").AppendLine(Inline(pitch.Caption)).AppendLine();
                    foreach (var line in pitch.Lines) m.Append("- ").AppendLine(Inline(string.Join(" · ", line.Select(player => player.Name))));
                    m.AppendLine();
                    break;
                case Facts f:
                    foreach (var (label, value) in f.Items)
                        m.Append("- ").Append(Inline(label)).Append(": **").Append(Inline(value)).AppendLine("**");
                    m.AppendLine();
                    break;
                case SeasonChart chart:
                    m.Append("### ").AppendLine(Inline(chart.Title)).AppendLine();
                    Block(m, chart.Summary);
                    if (!string.IsNullOrEmpty(chart.Caption)) m.Append('*').Append(Inline(chart.Caption)).AppendLine("*").AppendLine();
                    if (chart.Results != null) m.AppendLine(Inline(chart.Results.Text)).AppendLine(); // yu5-results-v1
                    break;
                case MonthlyHeatmap heat when heat.Table != null:
                    Block(m, heat.Table);
                    break;
                case Timeline timeline when timeline.Entries.Count > 0:
                    Block(m, timeline.ToTable());
                    break;
                case PlayerGrowth growth when growth.Cards.Count > 0:
                    Block(m, growth.ToTable());
                    break;
                case AchievementShelf shelf:
                    Block(m, shelf.ToFacts());
                    break;
                case Leaderboard board:
                    Block(m, board.ToFacts());
                    break;
                case Headlines news:
                    Block(m, news.ToFacts());
                    break;
                case PlayerHonours honours:
                    Block(m, honours.ToFacts());
                    break;
                case AchievementCodex codex:
                    Block(m, codex.ToFacts());
                    break;
                case TeamProfile profile:
                    if (!string.IsNullOrEmpty(profile.Summary)) m.AppendLine(Inline(profile.Summary)).AppendLine();
                    Block(m, profile.ToFacts());
                    break;
                case TrophyRoom room:
                    foreach (var view in room.Rooms)
                    {
                        m.Append("### ").Append(Inline(room.Title + " · " + view.Heading)).Append(" (").Append(view.Total).AppendLine(")").AppendLine();
                        foreach (var shelf in view.Shelves)
                            m.Append("- ").AppendLine(Inline(shelf.Competition + " ×" + shelf.Wins.Count + " · " + string.Join(", ", shelf.Wins.Select(w => w.Season))));
                        m.AppendLine();
                    }
                    break;
                case Newspaper paper:
                    m.Append("## ").AppendLine(Inline(paper.Headline)).AppendLine();
                    m.Append("*").Append(Inline(paper.Subhead)).AppendLine("*").AppendLine();
                    m.AppendLine(Inline(paper.Lead)).AppendLine();
                    foreach (var line in paper.Body) m.AppendLine(Inline(line)).AppendLine();
                    m.Append("> ").Append(Inline(paper.Quote)).Append(" — ").AppendLine(Inline(paper.QuoteBy)).AppendLine();
                    break;
                case AwardsCeremony ceremony:
                    foreach (var prize in ceremony.Awards) m.Append("- **").Append(Inline(prize.Award)).Append("**: ").Append(Inline(prize.Winner))
                        .AppendLine(string.IsNullOrEmpty(prize.Detail) ? "" : " · " + Inline(prize.Detail));
                    m.AppendLine();
                    break;
                case TeamStyleCard style:
                    m.Append("**").Append(Inline(style.Code + " · " + style.Name)).AppendLine("**  ");
                    foreach (var axis in style.Axes) m.Append("- ").AppendLine(Inline((axis.RightWins ? axis.Right : axis.Left) + ": " + axis.Detail));
                    m.AppendLine();
                    break;
                case CoverTeasers glance when glance.Items.Count > 0 || glance.Room != null:
                    m.Append("**").Append(Inline(glance.Title)).AppendLine("**").AppendLine();
                    if (glance.Room != null) m.Append("- ").AppendLine(Inline(glance.RoomTitle + " · " + glance.Room.Total + glance.RoomCount));
                    foreach (var teaser in glance.Items)
                        m.Append("- ").AppendLine(Inline(teaser.Label + ": " + teaser.Value + (string.IsNullOrEmpty(teaser.Sub) ? "" : " (" + teaser.Sub + ")")));
                    m.AppendLine();
                    break;
                case RivalFanFeed rivalFans:
                    m.Append("**").Append(Inline(rivalFans.Title)).AppendLine("**").AppendLine();
                    foreach (var (team, nick, text) in rivalFans.Posts) m.Append("- [").Append(Inline(team)).Append("] **").Append(Inline(nick)).Append("**: ").AppendLine(Inline(text));
                    m.AppendLine();
                    break;
                case AiDocumentary documentary:
                    m.Append("### 🎬 ").AppendLine(Inline(documentary.Title)).AppendLine().AppendLine(Inline(documentary.Tagline)).AppendLine();
                    foreach (var (title, summary) in documentary.Episodes) m.Append("1. **").Append(Inline(title)).Append("** — ").AppendLine(Inline(summary));
                    m.AppendLine();
                    break;
                case AiCorner corner:
                    m.Append("### ").AppendLine(Inline(corner.Title)).AppendLine().AppendLine(Inline(corner.Byline)).AppendLine();
                    foreach (var (reporter, outlet, question, answer) in corner.Interview)
                        m.Append("**").Append(Inline(string.IsNullOrEmpty(reporter) ? "Q" : reporter + (string.IsNullOrEmpty(outlet) ? "" : " (" + outlet + ")"))).Append(":** ")
                            .AppendLine(Inline(question)).AppendLine().Append("A. ").AppendLine(Inline(answer)).AppendLine();
                    if (!string.IsNullOrEmpty(corner.Headline)) m.Append("#### ").AppendLine(Inline(corner.Headline)).AppendLine();
                    foreach (var paragraph in corner.Column) m.AppendLine(Inline(paragraph)).AppendLine();
                    break;
                case DerbyCard derby:
                    m.Append("**⚔ ").Append(Inline(derby.Team)).Append("** — ").Append(Inline(derby.Verdict)).Append(" · ").AppendLine(derby.Won + "-" + derby.Drawn + "-" + derby.Lost).AppendLine();
                    foreach (var match in derby.Matches) m.Append("- ").AppendLine(Inline(match.Date + " " + match.Venue + " " + match.Score));
                    m.AppendLine();
                    break;
                case StockBoard stocks:
                    foreach (var r in stocks.Rows) m.Append("- ").AppendLine(Inline(r.Name + ": " + r.Buy + " → " + r.Now + " (" + (r.Change >= 0 ? "+" : "") + System.Math.Round(r.Change) + "%)"));
                    m.AppendLine();
                    break;
                case MonthReport months:
                    foreach (var row in months.Months) m.Append("- ").AppendLine(Inline(row.Label + " " + row.Grade + " · " + row.Won + "-" + row.Drawn + "-" + row.Lost + " · " + row.For + ":" + row.Against));
                    m.AppendLine();
                    break;
                case ChallengeBoard challenges:
                    Block(m, challenges.ToTable());
                    break;
                case WrappedDeck deck:
                    foreach (var slide in deck.Slides) m.Append("- ").AppendLine(Inline(slide.Kicker + ": " + slide.Big + " — " + slide.Title + " (" + slide.Sub + ")"));
                    foreach (var (label, value) in deck.Summary) m.Append("- ").AppendLine(Inline(label + ": " + value));
                    m.AppendLine();
                    break;
                case JinxReport jinx:
                    foreach (var finding in jinx.Findings) m.Append("- ").AppendLine(Inline(finding));
                    foreach (var row in jinx.Days.Concat(jinx.Situations))
                        m.Append("- ").AppendLine(Inline(row.Label + " " + row.Won + "-" + row.Drawn + "-" + row.Lost + " (" + row.PointsPerGame.ToString("0.00", System.Globalization.CultureInfo.InvariantCulture) + ")"));
                    m.AppendLine();
                    break;
                case ManagerTypeCard managerType:
                    m.Append("- ").AppendLine(Inline(managerType.Code + " " + managerType.Name + " — " + managerType.Text));
                    foreach (var axis in managerType.Axes) m.Append("- ").AppendLine(Inline((axis.Left ? axis.LeftLabel : axis.RightLabel) + " · " + axis.Why));
                    m.AppendLine();
                    break;
                case FutSquad futSquad:
                    if (futSquad.Mvp != null) m.Append("- ").AppendLine(Inline(futSquad.MvpTitle + ": " + futSquad.Mvp.Name + " " + futSquad.Mvp.Overall));
                    foreach (var line in futSquad.Lines) m.Append("- ").AppendLine(Inline(string.Join(", ", line.Select(c => c.Position + " " + c.Name + " " + c.Overall))));
                    m.AppendLine();
                    break;
                case FutBinder futBinder:
                    foreach (var c in futBinder.Cards) m.Append("- ").AppendLine(Inline(c.Overall + " " + c.Position + " " + c.Name + " [" + c.KindLabel + "] " + c.Line1));
                    m.AppendLine();
                    break;
                case FutMovers futMovers:
                    foreach (var (c, before) in futMovers.Up.Concat(futMovers.Down)) m.Append("- ").AppendLine(Inline(c.Name + " " + before + " → " + c.Overall));
                    m.AppendLine();
                    break;
                case FutTrend futTrend:
                    foreach (var r in futTrend.Rows) m.Append("- ").AppendLine(Inline(r.Name + ": " + string.Join(" → ", r.Values.Where(v => v.HasValue).Select(v => v.Value))));
                    m.AppendLine();
                    break;
                case TotsHall totsHall:
                    foreach (var (season, players) in totsHall.Seasons) m.Append("- ").AppendLine(Inline(season + ": " + string.Join(", ", players.Select(p => p.Position + " " + p.Name + " " + p.Overall))));
                    foreach (var (name, count) in totsHall.Regulars) m.Append("- ").AppendLine(Inline(name + " ×" + count));
                    m.AppendLine();
                    break;
                case FutPack _:
                    break;
                case ConquestDex conquestDex:
                    m.Append("- ").AppendLine(Inline(conquestDex.Summary));
                    if (!string.IsNullOrEmpty(conquestDex.NemesisLabel)) m.Append("- ").AppendLine(Inline(conquestDex.NemesisLabel));
                    m.Append("- ").AppendLine(Inline(string.Join(", ", conquestDex.Entries.Select(e => (e.Won > 0 ? "✓ " : "✗ ") + e.Team + " " + e.Won + "-" + e.Drawn + "-" + e.Lost))));
                    m.AppendLine();
                    break;
                case BlackMuseum museum:
                    foreach (var x in museum.Exhibits) m.Append("- ").AppendLine(Inline(x.Icon + " " + x.Title + ": " + x.Value + " — " + x.Caption));
                    m.AppendLine();
                    break;
                case SeasonWeather weather:
                    m.Append("- ").AppendLine(Inline(weather.Headline));
                    m.Append("- ").AppendLine(Inline(string.Join("  ", weather.Months.Select(w => w.Month + " " + w.Icon + " " + w.Temperature))));
                    m.AppendLine();
                    break;
                case CareerRoad road:
                    foreach (var stop in road.Stops) m.Append("- ").AppendLine(Inline(stop.Season + " " + stop.Club + " " + stop.Place + (stop.Titles.Count > 0 ? " 🏆" + string.Join(", ", stop.Titles) : "")));
                    m.AppendLine();
                    break;
                case YouthAlbum album:
                    foreach (var entry in album.Entries) m.Append("- ").AppendLine(Inline(entry.Name + " — " + entry.Line + " (" + entry.Season + ")"));
                    m.AppendLine();
                    break;
                case FanFeed fans:
                    m.Append("**").Append(Inline(fans.MoodTitle)).Append("**: ").AppendLine(Inline(fans.MoodLabel + " (" + fans.MoodText + ")")).AppendLine();
                    foreach (var post in fans.Posts)
                    {
                        m.Append("- **").Append(Inline(post.Nick)).Append(string.IsNullOrEmpty(post.Persona) ? "" : " (" + Inline(post.Persona) + ")").Append("**: ").AppendLine(Inline(post.Text) + " (👍 " + post.Likes + ")");
                        foreach (var reply in post.Replies) m.Append("  - ").AppendLine(Inline(reply.Nick + ": " + reply.Text));
                    }
                    m.AppendLine().AppendLine(Inline(fans.Note)).AppendLine();
                    break;
                case MvpVote vote when vote.Candidates.Count > 0:
                    foreach (var candidate in vote.Candidates)
                        m.Append("- ").AppendLine(Inline((candidate.Winner ? vote.WinnerLabel + " " : "") + candidate.Name + " — " + candidate.Share + "% · " + candidate.Line));
                    m.AppendLine().AppendLine(Inline(vote.Note)).AppendLine();
                    break;
                case BigMatches bigMatches:
                    foreach (var match in bigMatches.Matches)
                        m.Append("- **").Append(Inline(match.Label)).Append("**: ").Append(Inline(match.Score + " " + match.Opponent + " (" + match.Meta + ")"))
                            .AppendLine(match.Reasons.Count > 0 ? " — " + Inline(string.Join(", ", match.Reasons)) : "");
                    m.AppendLine();
                    break;
                case AwayConquest conquest:
                    m.Append("**").Append(Inline(conquest.Grade)).Append("** · ").AppendLine(Inline(conquest.Summary)).AppendLine();
                    m.AppendLine(Inline(string.Join(", ", conquest.Flags.Where(flag => flag.State == 'W').Select(flag => flag.Team + " " + flag.Score)))).AppendLine();
                    break;
                case GradeCard grade:
                    m.Append("**").Append(Inline(grade.Grade)).Append("** · ").AppendLine(Inline(grade.Detail)).AppendLine();
                    if (!string.IsNullOrEmpty(grade.NextText)) m.AppendLine(Inline(grade.NextText)).AppendLine();
                    foreach (var (label, value, sub) in grade.Stats) m.Append("- ").AppendLine(Inline(label + ": " + value + (string.IsNullOrEmpty(sub) ? "" : " (" + sub + ")")));
                    if (grade.Stats.Count > 0) m.AppendLine();
                    if (!string.IsNullOrEmpty(grade.Verdict)) m.AppendLine(Inline(grade.Verdict)).AppendLine();
                    foreach (var item in grade.Invaders) m.Append("- ").AppendLine(Inline(item));
                    foreach (var item in grade.Highlights) m.Append("- ").AppendLine(Inline(item));
                    if (grade.Invaders.Count + grade.Highlights.Count > 0) m.AppendLine();
                    if (grade.History.Count > 1) m.AppendLine(Inline(grade.HistoryTitle + ": " + string.Join(" → ", grade.History.Select(x => x.Season + " " + x.Grade)))).AppendLine();
                    break;
                case PlayerCards playerCards when playerCards.Cards.Count > 0:
                    Block(m, playerCards.AsTable());
                    break;
                case GrowthChart growthChart when growthChart.Players.Count > 0:
                    Block(m, growthChart.AsTable());
                    break;
                case ManagerLevelCard level:
                    m.Append("**").Append(Inline(level.LevelText + " " + level.Title)).Append("** · ").Append(Inline(level.XpText + " · " + level.NextText + " · " + level.Gained)).AppendLine().AppendLine();
                    if (!string.IsNullOrEmpty(level.LevelUp)) m.AppendLine(Inline(level.LevelUp)).AppendLine();
                    break;
                case CareerTimeline careerTimeline when careerTimeline.Seasons.Count > 0:
                    Block(m, careerTimeline.AsTable());
                    break;
                case CareerGraph graph when graph.Steps.Count > 0:
                    Block(m, graph.AsTable());
                    break;
                case Table t:
                    m.Append('|');
                    foreach (var h in t.Headers) m.Append(' ').Append(Cell(h)).Append(" |");
                    m.AppendLine();
                    m.Append('|');
                    for (int i = 0; i < t.Headers.Length; i++)
                        m.Append(t.Numeric != null && i < t.Numeric.Length && t.Numeric[i] ? "---:|" : "---|");
                    m.AppendLine();
                    foreach (var row in t.Rows)
                    {
                        m.Append('|');
                        foreach (var cell in row) m.Append(' ').Append(Cell(cell)).Append(" |");
                        m.AppendLine();
                    }
                    m.AppendLine();
                    break;
            }
        }

        // Escape characters that would change Markdown meaning in running text.
        private static string Inline(string text)
        {
            if (string.IsNullOrEmpty(text)) return "";
            var s = new StringBuilder(text.Length);
            foreach (char c in text)
            {
                if (c == '\\' || c == '*' || c == '_' || c == '`' || c == '[' || c == ']' || c == '<' || c == '>' || c == '#')
                    s.Append('\\');
                s.Append(c == '\n' || c == '\r' ? ' ' : c);
            }
            return s.ToString();
        }

        private static string Cell(string text) => Inline(text).Replace("|", "\\|");
    }
}
