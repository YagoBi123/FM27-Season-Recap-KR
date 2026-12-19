using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace SeasonReview
{
    /// <summary>
    /// What the in-game panel shows, as plain data: built from the same
    /// <see cref="ReportDocument"/> the HTML and Markdown reports are rendered from, so the panel
    /// can never show different numbers or wording. All text is plain (not escaped); the view
    /// decides how to draw it. No game or Unity types here, so it is unit tested.
    /// </summary>
    internal sealed class PanelModel
    {
        public string Title, Subtitle, Notice, Banner;
        public string Club, CoverTitle, PreviousPage, NextPage;
        public ReportArtwork Artwork;
        /// <summary>The report behind the panel, for the "open in browser" button; null for messages.</summary>
        public ReportDocument Document;
        internal RecapBoard Board; // only on the in-game season projection
        internal PanelModel Source; // flat model this projection was built from (Small falls back to it)
        internal PanelModel Key; // the controller's model: refresh, POTM and capsule lookups (never shown)
        /// <summary>Label of the Close button.</summary>
        public string Close;
        /// <summary>Set for states without a report ("Loading...", no career loaded); then there are no tabs.</summary>
        public string Message;
        public readonly List<(string Label, string Value)> Tiles = new();
        public readonly List<string> TileNotes = new();
        public readonly List<PanelTab> Tabs = new();

        /// <summary>recap-join-v1: the part of the page that shows a section (its rows only), or null.</summary>
        public PanelTab Section(string id) => Tabs.Select(t => t.PartOf(id)).FirstOrDefault(t => t != null);
    }

    internal sealed class PanelTab
    {
        /// <summary>The report section id, e.g. "league".</summary>
        public string Id;
        /// <summary>Short text for the tab button.</summary>
        public string Label;
        /// <summary>The section's full title, shown as the heading inside the tab.</summary>
        public string Title;
        public string PagePosition;
        /// <summary>Tab group: a little space separates the groups in the tab bar.</summary>
        public int Group;
        public readonly List<PanelRow> Rows = new();
        public readonly List<PanelBlock> Blocks = new();
        /// <summary>recap-join-v1: the sections drawn on this page, in order, each with the index of its first block
        /// in <see cref="Blocks"/>; one entry (this page's own id at 0) for a page without joined sections.</summary>
        public readonly List<(string Id, int FirstBlock)> Parts = new();

        /// <summary>recap-join-v1: one part of the page as a tab of its own (same rows), for the part's usual layout.</summary>
        public PanelTab Part(int index)
        {
            if (Parts.Count == 0 || (Parts.Count == 1 && Parts[0].Id == Id)) return this;
            var (id, first) = Parts[index];
            int end = index + 1 < Parts.Count ? Parts[index + 1].FirstBlock : Blocks.Count;
            var part = new PanelTab { Id = id, Label = Label, Title = Title, PagePosition = PagePosition, Group = Group };
            // The part's own rows only, its blocks pointing into them.
            foreach (var block in Blocks.Skip(first).Take(end - first))
            {
                part.Blocks.Add(block with { Start = part.Rows.Count });
                part.Rows.AddRange(Rows.Skip(block.Start).Take(block.Count));
            }
            part.Parts.Add((id, 0));
            return part;
        }

        /// <summary>recap-join-v1: the part of this page that shows a section id, or null.</summary>
        public PanelTab PartOf(string id)
        {
            int at = Parts.FindIndex(p => p.Id == id);
            return at < 0 ? null : Part(at);
        }

        /// <summary>recap-join-v1: whether a section id is shown on this page.</summary>
        public bool Shows(string id) => Id == id || Parts.Any(p => p.Id == id);
    }

    internal sealed record PanelBlock(Block Source, int Start, int Count);

    internal enum PanelRowKind
    {
        /// <summary>One cell: a heading inside a tab.</summary>
        Heading,
        /// <summary>One cell: running text.</summary>
        Text,
        /// <summary>One cell: a remark such as "Data unavailable."</summary>
        Note,
        /// <summary>One cell: the season's hashtags.</summary>
        Keywords,
        /// <summary>One cell: a list item.</summary>
        Bullet,
        PositiveBullet,
        NegativeBullet,
        /// <summary>Three cells: title, text, detail (e.g. the player of the season).</summary>
        Highlight,
        Mvp,
        /// <summary>Two cells: label and value.</summary>
        KeyValue,
        /// <summary>Column titles of a table.</summary>
        TableHeader,
        /// <summary>One table row.</summary>
        TableRow,
        Trophy,
        PitchLine,
        /// <summary>Coloured squares or chips, one per cell; <see cref="PanelRow.Tones"/> gives each one's colour
        /// ('W' win, 'D' draw, 'L' defeat, '-' none; lower case = outlined in gold).</summary>
        Squares,
    }

    internal sealed class PanelRow
    {
        public PanelRowKind Kind;
        public string[] Cells;
        public string Tones;
        public ArtworkImage Image;
        public ArtworkImage[] CellArtwork;
        public PitchPlayer[] PitchPlayers;
        public SeasonMvp Mvp;
        /// <summary>Column widths in percent (sum 100) for rows with more than one cell; shared by all rows of a table.</summary>
        public float[] Widths;
        /// <summary>Columns holding numbers (right-aligned). Null when no column is numeric.</summary>
        public bool[] Numeric;
        /// <summary>Financial sign of the last cell, if highlighted.</summary>
        public AmountSign ValueSign;
        /// <summary>Every second table row, for a striped background.</summary>
        public bool Alternate;
        /// <summary>Width a table needs for its longest texts, in reference units: the row is
        /// drawn no wider, so short tables do not spread their columns across a wide card.</summary>
        public float PreferredWidth;
        /// <summary>Width each table column needs for its longest text, in reference units.</summary>
        public float[] ColumnPixels;
        /// <summary>Columns that hold a picture in some row: rows without one keep the space, so names line up.</summary>
        public bool[] PicturedColumns;
        /// <summary>Long texts may wrap; otherwise a table row stays on one line.</summary>
        public bool WrapText;
        /// <summary>panel-width-v1: the table column that takes the spare width of the row (Table.GrowColumn), or -1.</summary>
        public int GrowColumn = -1;
        /// <summary>League table zone of the row (champion, europe, up, playoff, down), or null.</summary>
        public string Zone;
        /// <summary>Per-cell colour of a table row ("urgent", "soon", "later" or null).</summary>
        public string[] CellTones;
        /// <summary>The manager's own club in a league table.</summary>
        public bool Highlight;

        public string Text => Cells.Length > 0 ? Cells[0] : "";
    }

    // Match one club only. A rank by itself can identify the wrong team on a partial table.
    internal sealed record PanelStandings(int Club, string Header, string[] Gaps)
    {
        internal const int Radius = 2;

        internal static PanelStandings From(SeasonData data, Strings strings,
            List<(string Team, int? Position, LeagueRecord Record, int? Points)> rows)
        {
            int club = -1;
            for (int i = 0; i < rows.Count; ++i)
            {
                string team = rows[i].Team;
                if (string.IsNullOrWhiteSpace(team) || team is "-" or "?") continue;
                if (!string.Equals(team, data.Club, StringComparison.OrdinalIgnoreCase) &&
                    !string.Equals(team, data.ClubLongName, StringComparison.OrdinalIgnoreCase)) continue;
                if (club >= 0) return null;
                club = i;
            }
            if (club < 0 || rows[club].Position is null or <= 0) return null;
            int? own = rows[club].Points ?? data.PointsFromTable;
            var gaps = new string[rows.Count];
            for (int i = 0; i < rows.Count; ++i)
            {
                // Only the published table points reflect penalties. Do not reconstruct them from W/D/L.
                gaps[i] = i != club && rows[i].Points is int other && own is int basis
                    ? ((long)other - basis).ToString("+0;-0;0", CultureInfo.InvariantCulture)
                    : "–";
            }
            return new PanelStandings(club, strings.Code == "ko" ? "승점 차" : "Gap", gaps);
        }
    }

    internal static class PanelModelBuilder
    {
        /// <summary>Widest and narrowest a table column may get, measured in characters, before scaling to percent.</summary>
        internal const int MinColumnChars = 5, MaxColumnChars = 42;
        /// <summary>Characters added to every column for its left and right padding.</summary>
        internal const int ColumnPaddingChars = 2;
        /// <summary>
        /// About how many characters fit across one table row in the panel. A table that needs
        /// more gives the room to its number columns first; its text columns share the rest and wrap.
        /// </summary>
        internal const int LineChars = 90;
        /// <summary>Widths are whole multiples of 1/64 percent: exact as floats, so a row can be added up without rounding error.</summary>
        internal const float WidthStep = 1f / 64f;
        /// <summary>Share of the row given to the label of a label/value pair.</summary>
        internal const float KeyWidth = 45f;

        /// <summary>The report as tabs: one per report section, in report order.</summary>
        public static PanelModel Build(ReportDocument doc, Strings strings)
        {
            var model = new PanelModel
            {
                Title = doc.Title,
                Subtitle = doc.Subtitle,
                Notice = doc.Notice,
                Banner = doc.Banner,
                Club = doc.Club,
                CoverTitle = doc.CoverTitle,
                PreviousPage = doc.PreviousPage,
                NextPage = doc.NextPage,
                Artwork = doc.Artwork,
                Document = doc,
                Close = strings.Get("panel.close"),
            };
            model.Tiles.AddRange(doc.Tiles);
            model.TileNotes.AddRange(doc.TileNotes);

            foreach (var section in doc.Pages)
            {
                var key = "panel.tab." + section.Id;
                var tab = new PanelTab
                {
                    Id = section.Id,
                    Label = strings.Has(key) ? strings.Get(key) : section.Title,
                    Title = section.Title,
                    PagePosition = section.PagePosition,
                    Group = section.TabGroup,
                };
                foreach (var part in doc.PageParts(section))
                {
                    if (part != section && part.Blocks.Count == 0) continue;
                    tab.Parts.Add((part.Id, tab.Blocks.Count));
                    // recap-join-v1: a joined section starts under its own heading.
                    var blocks = part == section ? part.Blocks : part.Blocks.Prepend(new Subheading { Text = part.Title, Key = "join." + part.Id });
                    foreach (var block in blocks)
                    {
                        int start = tab.Rows.Count;
                        AddBlock(tab.Rows, block, doc.Artwork);
                        if (start != tab.Rows.Count)
                            tab.Blocks.Add(new PanelBlock(block, start, tab.Rows.Count - start));
                    }
                }
                model.Tabs.Add(tab);
            }
            return model;
        }

        /// <summary>A panel without a report: only a title and one message, e.g. "panel.loading".</summary>
        public static PanelModel Message(Strings strings, string messageKey) => new PanelModel
        {
            Title = strings.Get("panel.title"),
            Close = strings.Get("panel.close"),
            Message = strings.Get(messageKey),
        };

        private static void AddBlock(List<PanelRow> rows, Block block, ReportArtwork artwork)
        {
            switch (block)
            {
                case Subheading s:
                    rows.Add(Single(PanelRowKind.Heading, s.Text));
                    break;
                case Paragraph p:
                    rows.Add(Single(PanelRowKind.Text, p.Text));
                    break;
                case Note n:
                    rows.Add(Single(PanelRowKind.Note, n.Text));
                    break;
                case Keywords k when k.Items.Count > 0:
                    rows.Add(new PanelRow { Kind = PanelRowKind.Keywords, Cells = k.Items.Select(item => Clean(item)).ToArray() });
                    break;
                case Bullets b:
                    var kind = b.Feedback switch
                    {
                        FeedbackTone.Positive => PanelRowKind.PositiveBullet,
                        FeedbackTone.Negative => PanelRowKind.NegativeBullet,
                        _ => PanelRowKind.Bullet,
                    };
                    foreach (var item in b.Items) rows.Add(Single(kind, item));
                    break;
                case SeasonMvp mvp:
                    rows.Add(new PanelRow { Kind = PanelRowKind.Mvp, Cells = new[] { Clean(mvp.Name) }, Mvp = mvp });
                    break;
                case TrophyShelf trophies:
                    rows.Add(Single(PanelRowKind.Heading, trophies.Title));
                    if (trophies.Competitions.Count == 0) rows.Add(Single(PanelRowKind.Note, trophies.EmptyMessage));
                    foreach (var name in trophies.Competitions)
                    {
                        var trophy = Single(PanelRowKind.Trophy, trophies.Caption(name));
                        trophy.Image = artwork?.TrophyOrDrawn(name);   // drawn-trophy-v1
                        rows.Add(trophy);
                    }
                    // motta-cover-v1: what was played for and not (yet) won, as one quiet line under the trophies.
                    if (trophies.Entered.Count > 0)
                        rows.Add(Single(PanelRowKind.Note, Clean(trophies.EnteredTitle + " · " +
                            string.Join("  ·  ", trophies.Entered.Select(e => string.IsNullOrEmpty(e.Note) ? e.Name : e.Name + " (" + e.Note + ")")))));
                    break;
                case CompetitionCard card:
                    rows.Add(new PanelRow
                    {
                        Kind = PanelRowKind.Highlight,
                        Cells = new[] { "", Clean(card.Name), Clean(card.Outcome) },
                        Image = card.Winner ? artwork?.TrophyOrDrawn(card.Name) : artwork?.Trophy(card.Name),
                    });
                    AddBlock(rows, card.Facts, artwork);
                    break;
                case Pitch pitch:
                    rows.Add(Single(PanelRowKind.Note, pitch.Caption));
                    foreach (var line in pitch.Lines)
                        rows.Add(new PanelRow
                        {
                            Kind = PanelRowKind.PitchLine, Cells = line.Select(player => Clean(player.Name)).ToArray(), PitchPlayers = line,
                        });
                    break;
                case Facts f:
                    var keyValue = new[] { KeyWidth, 100f - KeyWidth };
                    var valueIsNumber = new[] { false, true };
                    for (int i = 0; i < f.Items.Count; i++)
                        rows.Add(new PanelRow
                        {
                            Kind = PanelRowKind.KeyValue,
                            Cells = new[] { Clean(f.Items[i].Label), Clean(f.Items[i].Value) },
                            Widths = keyValue,
                            Numeric = valueIsNumber,
                            ValueSign = f.SignAt(i),
                            Alternate = i % 2 == 1,
                        });
                    break;
                case Table t:
                    AddTable(rows, t);
                    break;
                case TrophyRoom room when room.Rooms.Count > 0:
                    // In the panel each club gets its own list (the whole-career room only when there is one club).
                    foreach (var view in room.Rooms.Count > 1 ? room.Rooms.Skip(1) : room.Rooms)
                    {
                        rows.Add(Single(PanelRowKind.Heading, room.Title + " · " + view.Heading + " · " + view.Total + " " + room.CountLabel));
                        if (view.Shelves.Count == 0) rows.Add(Single(PanelRowKind.Note, room.EmptyMessage));
                        foreach (var shelf in view.Shelves)
                        {
                            var cup = Single(PanelRowKind.Trophy, shelf.Competition + " ×" + shelf.Wins.Count + " · " + string.Join(", ", shelf.Wins.Select(w => w.Season)));
                            cup.Image = shelf.Image ?? artwork?.TrophyOrDrawn(shelf.Competition);
                            rows.Add(cup);
                        }
                        if (view.Medals.Count > 0)
                            rows.Add(Single(PanelRowKind.Note, room.MedalTitle + ": " + string.Join(" · ", view.Medals.Take(16).Select(m => m.Name + " (" + m.Season + ")"))));
                    }
                    break;
                case Newspaper paper:
                    rows.Add(Single(PanelRowKind.Note, paper.Masthead + " · " + paper.Edition));
                    rows.Add(new PanelRow { Kind = PanelRowKind.Highlight, Cells = new[] { Clean(paper.Kicker), Clean(paper.Headline), Clean(paper.Subhead) } });
                    rows.Add(Single(PanelRowKind.Text, paper.Lead));
                    foreach (var line in paper.Body) rows.Add(Single(PanelRowKind.Text, line));
                    if (!string.IsNullOrWhiteSpace(paper.Quote))
                        rows.Add(Single(PanelRowKind.Note, "“" + paper.Quote + "” — " + paper.QuoteBy));
                    foreach (var line in paper.Side) rows.Add(Single(PanelRowKind.Bullet, line));
                    if (paper.Stats.Count > 0)
                    {
                        var paperStats = new Facts();
                        paperStats.Items.AddRange(paper.Stats);
                        AddBlock(rows, paperStats, artwork);
                    }
                    if (!string.IsNullOrEmpty(paper.Footer)) rows.Add(Single(PanelRowKind.Note, paper.Footer));
                    break;
                case AwardsCeremony ceremony when ceremony.Awards.Count > 0:
                    var prizes = new Facts();
                    foreach (var prize in ceremony.Awards)
                        prizes.Items.Add((prize.Award, string.IsNullOrEmpty(prize.Detail) ? prize.Winner : prize.Winner + " · " + prize.Detail));
                    AddBlock(rows, prizes, artwork);
                    break;
                case TeamStyleCard style:
                    rows.Add(new PanelRow { Kind = PanelRowKind.Highlight, Cells = new[] { Clean(style.Code), Clean(style.Name), Clean(style.Summary) } });
                    var axes = new Facts();
                    foreach (var axis in style.Axes)
                        axes.Items.Add((axis.Left + " / " + axis.Right, (axis.RightWins ? axis.Right : axis.Left) + " · " + axis.Detail));
                    AddBlock(rows, axes, artwork);
                    if (style.History.Count > 0)
                        rows.Add(Single(PanelRowKind.Note, style.HistoryTitle + ": " + string.Join("  ·  ", style.History.Select(x => x.Season + " " + x.Code + " " + x.Name))));
                    break;
                case CoverTeasers glance when glance.Items.Count > 0 || glance.Room != null:
                    rows.Add(Single(PanelRowKind.Heading, glance.Title));
                    if (glance.Room != null)
                        rows.Add(Single(PanelRowKind.Note, glance.RoomTitle + " · " + glance.Room.Total + glance.RoomCount + " — "
                            + string.Join(", ", glance.Room.Shelves
                                // recap-glory-v1 ④: this season's trophies first, marked NEW.
                                .OrderByDescending(glanceShelf => glance.RoomSeason != null && glanceShelf.Wins.Any(w => w.Season == glance.RoomSeason))
                                .Select(glanceShelf => glanceShelf.Competition + " ×" + glanceShelf.Wins.Count
                                    + (glance.RoomSeason != null && glanceShelf.Wins.Any(w => w.Season == glance.RoomSeason) ? " " + glance.RoomNew : "")))));
                    {
                        var glanceFacts = new Facts();
                        foreach (var teaser in glance.Items)
                            glanceFacts.Items.Add((teaser.Label, string.IsNullOrEmpty(teaser.Sub) ? teaser.Value : teaser.Value + " · " + teaser.Sub));
                        AddBlock(rows, glanceFacts, artwork);
                    }
                    break;
                case RivalFanFeed rivalFans:
                    rows.Add(Single(PanelRowKind.Heading, rivalFans.Title));
                    foreach (var (team, nick, text) in rivalFans.Posts) rows.Add(Single(PanelRowKind.Bullet, "[" + team + "] " + nick + " · " + text));
                    rows.Add(Single(PanelRowKind.Note, rivalFans.Note));
                    break;
                case AiDocumentary documentary:
                    rows.Add(new PanelRow { Kind = PanelRowKind.Highlight, Cells = new[] { Clean(documentary.Kicker), Clean(documentary.Title), Clean(documentary.Tagline) } });
                    {
                        int episode = 1;
                        foreach (var (title, summary) in documentary.Episodes) rows.Add(Single(PanelRowKind.Bullet, (episode++) + ". " + title + " — " + summary));
                    }
                    rows.Add(Single(PanelRowKind.Note, documentary.Note));
                    break;
                case AiCorner corner:
                    rows.Add(Single(PanelRowKind.Heading, corner.Title));
                    rows.Add(Single(PanelRowKind.Note, corner.Byline));
                    if (corner.Interview.Count > 0) rows.Add(Single(PanelRowKind.Heading, corner.InterviewTitle));
                    foreach (var (reporter, outlet, question, answer) in corner.Interview)
                    {
                        string asker = string.IsNullOrEmpty(reporter) ? "Q" : reporter + (string.IsNullOrEmpty(outlet) ? "" : " (" + outlet + ")");
                        rows.Add(Single(PanelRowKind.Bullet, asker + ": " + question));
                        rows.Add(Single(PanelRowKind.Text, (corner.ManagerLabel ?? "A") + ": " + answer));
                    }
                    if (corner.Column.Count > 0) rows.Add(Single(PanelRowKind.Heading, string.IsNullOrEmpty(corner.Headline) ? corner.ColumnTitle : corner.Headline));
                    if (!string.IsNullOrEmpty(corner.Columnist)) rows.Add(Single(PanelRowKind.Note, corner.Columnist + (string.IsNullOrEmpty(corner.Outlet) ? "" : " · " + corner.Outlet)));
                    foreach (var paragraph in corner.Column) rows.Add(Single(PanelRowKind.Text, paragraph));
                    rows.Add(Single(PanelRowKind.Note, corner.Note));
                    break;
                case DerbyCard derby:
                    rows.Add(new PanelRow { Kind = PanelRowKind.Highlight, Cells = new[] { Clean(derby.Subtitle), Clean("⚔ " + derby.Team), Clean(derby.Verdict) } });
                    rows.Add(Single(PanelRowKind.Note, derby.AllTimeTitle + ": " + derby.Won + "-" + derby.Drawn + "-" + derby.Lost + " (" + derby.For + ":" + derby.Against + ")"));
                    rows.Add(new PanelRow
                    {
                        Kind = PanelRowKind.Squares,
                        Cells = derby.Matches.Select(match => Clean(match.Score + " " + match.Venue)).ToArray(),
                        Tones = new string(derby.Matches.Select(match => match.Outcome).ToArray()),
                    });
                    break;
                case StockBoard stocks:
                    {
                        var stockTable = new Table { Headers = new[] { "", stocks.BuyLabel, stocks.NowLabel, "%" }, Numeric = new[] { false, true, true, true } };
                        foreach (var r in stocks.Rows)
                            stockTable.Rows.Add(new[] { r.Name, r.Buy, r.Now, (r.Change > 0.5 ? "▲ " : r.Change < -0.5 ? "▼ " : "") + Math.Abs(r.Change).ToString("0", CultureInfo.InvariantCulture) + "%" });
                        AddTable(rows, stockTable);
                        rows.Add(Single(PanelRowKind.Note, stocks.Note));
                    }
                    break;
                case MonthReport months:
                    {
                        var monthTable = new Table { Headers = new[] { "", "", "W-D-L", months.ScoreLabel ?? "GF:GA", (months.BestLabel ?? "").TrimEnd(':', ' ') }, Numeric = new[] { false, false, false, true, false } };
                        foreach (var m in months.Months)
                            monthTable.Rows.Add(new[] { m.Label, m.Grade, m.Won + "-" + m.Drawn + "-" + m.Lost, m.For + ":" + m.Against, m.Best });
                        AddTable(rows, monthTable);
                    }
                    break;
                case ChallengeBoard challenges:
                    AddTable(rows, challenges.ToTable());
                    break;
                case WrappedDeck deck:
                    foreach (var slide in deck.Slides)
                        rows.Add(new PanelRow { Kind = PanelRowKind.Highlight, Cells = new[] { Clean(slide.Kicker), Clean(slide.Big), Clean(slide.Title + " · " + slide.Sub) } });
                    {
                        var wrapFacts = new Facts();
                        foreach (var item in deck.Summary) wrapFacts.Items.Add(item);
                        AddBlock(rows, wrapFacts, artwork);
                    }
                    break;
                case JinxReport jinx:
                    rows.Add(Single(PanelRowKind.Heading, jinx.FindingsTitle));
                    foreach (var finding in jinx.Findings) rows.Add(Single(PanelRowKind.Bullet, finding));
                    foreach (var (title, list) in new[] { (jinx.DaysTitle, jinx.Days), (jinx.SituationsTitle, jinx.Situations) })
                    {
                        if (list.Count == 0) continue;
                        rows.Add(Single(PanelRowKind.Heading, title));
                        var jinxTable = new Table { Headers = new[] { "", "W-D-L", "PPG", "" }, Numeric = new[] { false, false, true, false } };
                        foreach (var r in list)
                            jinxTable.Rows.Add(new[] { r.Label, r.Won + "-" + r.Drawn + "-" + r.Lost, r.PointsPerGame.ToString("0.00", CultureInfo.InvariantCulture), r.Verdict ?? "" });
                        AddTable(rows, jinxTable);
                    }
                    rows.Add(Single(PanelRowKind.Note, jinx.AverageLabel + " · " + jinx.Note));
                    break;
                case ManagerTypeCard managerType:
                    rows.Add(new PanelRow { Kind = PanelRowKind.Highlight, Cells = new[] { Clean(managerType.Kicker), Clean(managerType.Code), Clean(managerType.Name) } });
                    rows.Add(Single(PanelRowKind.Text, managerType.Text));
                    foreach (var axis in managerType.Axes)
                        rows.Add(Single(PanelRowKind.Bullet, (axis.Left ? "【" + axis.LeftLabel + "】 · " + axis.RightLabel : axis.LeftLabel + " · 【" + axis.RightLabel + "】") + "   " + axis.Why));
                    if (managerType.History.Count > 0)
                    {
                        rows.Add(Single(PanelRowKind.Heading, managerType.HistoryTitle));
                        rows.Add(new PanelRow { Kind = PanelRowKind.Keywords, Cells = managerType.History.Select(h => Clean(h.Season + " " + h.Code)).ToArray() });
                    }
                    rows.Add(Single(PanelRowKind.Note, managerType.Note));
                    break;
                case FutSquad futSquad:
                    if (futSquad.Mvp != null)
                        rows.Add(new PanelRow { Kind = PanelRowKind.Highlight, Cells = new[] { Clean(futSquad.MvpTitle), Clean(futSquad.Mvp.Overall + " " + futSquad.Mvp.Name), Clean(futSquad.Mvp.Line1) } });
                    if (futSquad.Lines.Count > 0) rows.Add(Single(PanelRowKind.Heading, futSquad.TotsTitle + " " + futSquad.Formation));
                    for (int line = futSquad.Lines.Count - 1; line >= 0; line--)
                        rows.Add(Single(PanelRowKind.Bullet, string.Join("   ", futSquad.Lines[line].Select(c => c.Position + " " + c.Name + " " + c.Overall))));
                    break;
                case FutBinder futBinder:
                    {
                        rows.Add(Single(PanelRowKind.Note, futBinder.Summary));
                        var futTable = new Table { Headers = new[] { "OVR", "", "", "", "" }, Numeric = new[] { true, false, false, false, false } };
                        foreach (var c in futBinder.Cards) futTable.Rows.Add(new[] { c.Overall.ToString(CultureInfo.InvariantCulture), c.Position, c.Name, c.KindLabel, c.Line1 });
                        AddTable(rows, futTable);
                    }
                    break;
                case FutMovers futMovers:
                    foreach (var (c, before) in futMovers.Up) rows.Add(Single(PanelRowKind.PositiveBullet, futMovers.UpTitle + "  " + c.Name + "  " + before + " → " + c.Overall));
                    foreach (var (c, before) in futMovers.Down) rows.Add(Single(PanelRowKind.NegativeBullet, futMovers.DownTitle + "  " + c.Name + "  " + before + " → " + c.Overall));
                    break;
                case FutTrend futTrend:
                    foreach (var r in futTrend.Rows)
                    {
                        var known = r.Values.Where(v => v.HasValue).Select(v => v.Value).ToList();
                        int change = known.Count >= 2 ? known[known.Count - 1] - known[0] : 0;
                        rows.Add(Single(change > 0 ? PanelRowKind.PositiveBullet : change < 0 ? PanelRowKind.NegativeBullet : PanelRowKind.Bullet,
                            r.Position + "  " + r.Name + "   " + string.Join(" → ", known) + (change != 0 ? "   (" + (change > 0 ? "▲" : "▼") + Math.Abs(change) + ")" : "")));
                    }
                    rows.Add(Single(PanelRowKind.Note, futTrend.Note));
                    break;
                case TotsHall totsHall:
                    if (totsHall.Regulars.Count > 0)
                        rows.Add(new PanelRow { Kind = PanelRowKind.Keywords, Cells = totsHall.Regulars.Select(r => Clean("👑 " + r.Name + " ×" + r.Count)).ToArray() });
                    foreach (var (season, players) in totsHall.Seasons)
                    {
                        rows.Add(Single(PanelRowKind.Heading, season));
                        rows.Add(Single(PanelRowKind.Text, string.Join("  ·  ", players.Select(p => p.Position + " " + p.Name + " " + p.Overall))));
                    }
                    rows.Add(Single(PanelRowKind.Note, totsHall.Note));
                    break;
                case FutPack futPack:
                    rows.Add(Single(PanelRowKind.Note, futPack.PanelNote));
                    break;
                case ConquestDex conquestDex:
                    rows.Add(new PanelRow { Kind = PanelRowKind.Highlight, Cells = new[] { Clean("🗺️"), Clean(conquestDex.Summary), Clean(conquestDex.NemesisLabel ?? "") } });
                    rows.Add(new PanelRow { Kind = PanelRowKind.Keywords, Cells = conquestDex.Entries.Where(e => e.Won > 0).Select(e => Clean("✓ " + e.Team + " " + e.Won + "-" + e.Drawn + "-" + e.Lost)).ToArray() });
                    if (conquestDex.Entries.Any(e => e.Won == 0))
                        rows.Add(new PanelRow { Kind = PanelRowKind.Keywords, Cells = conquestDex.Entries.Where(e => e.Won == 0).Select(e => Clean("🔒 " + e.Team + " " + e.Won + "-" + e.Drawn + "-" + e.Lost)).ToArray() });
                    rows.Add(Single(PanelRowKind.Note, conquestDex.Note));
                    break;
                case BlackMuseum museum:
                    rows.Add(Single(PanelRowKind.Note, museum.Intro));
                    foreach (var x in museum.Exhibits)
                        rows.Add(new PanelRow { Kind = PanelRowKind.Highlight, Cells = new[] { Clean(x.Icon + " " + x.Title), Clean(x.Value), Clean(x.Caption) } });
                    break;
                case SeasonWeather weather:
                    rows.Add(Single(PanelRowKind.Text, "📡 " + weather.Headline));
                    rows.Add(new PanelRow { Kind = PanelRowKind.Keywords, Cells = weather.Months.Select(w => Clean(w.Month + " " + w.Icon + " " + w.Temperature + " " + w.Label)).ToArray() });
                    break;
                case CareerRoad road:
                    foreach (var stop in road.Stops)
                        rows.Add(Single(stop.Current ? PanelRowKind.PositiveBullet : PanelRowKind.Bullet,
                            stop.Season + "  " + stop.Club + "  " + stop.Place + (stop.Titles.Count > 0 ? "  우승 " + stop.Titles.Count + "회" : "")   /* yic-v1: FM 글꼴엔 🏆가 없어 패널에 "×2"만 남던 것 */));
                    break;
                case YouthAlbum album:
                    rows.Add(Single(PanelRowKind.Note, album.Subtitle));
                    foreach (var entry in album.Entries)
                        rows.Add(Single(entry.Current ? PanelRowKind.PositiveBullet : PanelRowKind.Bullet, entry.Name + " — " + entry.Line + " (" + entry.Season + ")"));
                    break;
                case FanFeed fans:
                    rows.Add(new PanelRow { Kind = PanelRowKind.Highlight, Cells = new[] { Clean(fans.MoodTitle), Clean(fans.MoodLabel), Clean(fans.MoodText) } });
                    if (fans.Trends.Count > 0) rows.Add(new PanelRow { Kind = PanelRowKind.Keywords, Cells = fans.Trends.Select(trend => Clean(trend)).ToArray() });
                    rows.Add(Single(PanelRowKind.Heading, fans.FeedTitle));
                    foreach (var post in fans.Posts.Take(FanFeed.Shown))   // recap-tidy2-v1: the rest is in the browser view
                    {
                        var postKind = post.Tone > 0 ? PanelRowKind.PositiveBullet : post.Tone < 0 ? PanelRowKind.NegativeBullet : PanelRowKind.Bullet;
                        rows.Add(Single(postKind, (post.Hot ? fans.HotLabel + "  " : "") + (string.IsNullOrEmpty(post.Persona) ? "" : "[" + post.Persona + "] ") + post.Nick + " · " + post.Text + "   ▲" + post.Likes));
                        foreach (var reply in post.Replies) rows.Add(Single(PanelRowKind.Note, "↳ " + reply.Nick + ": " + reply.Text));
                    }
                    rows.Add(Single(PanelRowKind.Note, fans.Note));
                    break;
                case MvpVote vote when vote.Candidates.Count > 0:
                    foreach (var candidate in vote.Candidates)
                        rows.Add(Single(candidate.Winner ? PanelRowKind.PositiveBullet : PanelRowKind.Bullet,
                            (candidate.Winner ? vote.WinnerLabel + "  " : "") + candidate.Name + " — " + candidate.Share + "% · " + candidate.Line));
                    rows.Add(Single(PanelRowKind.Note, vote.Note));
                    break;
                case SeasonFlow flow:
                    // motta-flow-v1: a row of result squares a month (gold ring = the big-match picks), the month's sum at the end.
                    foreach (var month in flow.Months)
                    {
                        var cells = new List<string> { Clean(month.Month) };
                        var tones = new System.Text.StringBuilder("_");
                        foreach (var game in month.Games)
                        {
                            cells.Add(Clean(game.Cup ? game.Score + " " + flow.CupMark : game.Score));
                            tones.Append(game.Auto ? char.ToLowerInvariant(game.Outcome) : game.Outcome);
                        }
                        cells.Add(Clean(month.Summary));
                        tones.Append('_');
                        rows.Add(new PanelRow { Kind = PanelRowKind.Squares, Cells = cells.ToArray(), Tones = tones.ToString() });
                    }
                    rows.Add(Single(PanelRowKind.Note, flow.Legend));
                    break;
                case BigMatches bigMatches:
                    foreach (var match in bigMatches.Matches)
                    {
                        rows.Add(new PanelRow { Kind = PanelRowKind.Highlight, Cells = new[] { Clean(match.Label), Clean(match.Score + "  " + match.Opponent), Clean(match.Meta) } });
                        if (match.Reasons.Count > 0) rows.Add(new PanelRow { Kind = PanelRowKind.Keywords, Cells = match.Reasons.Select(reason => Clean(reason)).ToArray() });
                    }
                    break;
                case AwayConquest conquest:
                    rows.Add(new PanelRow { Kind = PanelRowKind.Highlight, Cells = new[] { "", Clean(conquest.Grade), Clean(conquest.Summary) } });
                    rows.Add(new PanelRow
                    {
                        Kind = PanelRowKind.Squares,
                        Cells = conquest.Flags.Select(flag => Clean(flag.Team)).ToArray(),
                        Tones = new string(conquest.Flags.Select(flag => flag.State).ToArray()),
                    });
                    rows.Add(Single(PanelRowKind.Note, conquest.Legend));
                    break;
                case GradeCard grade:
                    rows.Add(new PanelRow { Kind = PanelRowKind.Highlight, Cells = new[] { Clean(grade.Title), Clean(grade.Grade), Clean(grade.Detail) } });
                    rows.Add(Single(PanelRowKind.Note, string.Join(" → ", grade.Levels.Select((name, i) => i == grade.Level && !grade.Locked ? "[" + name + "]" : name))));
                    if (!string.IsNullOrEmpty(grade.NextText)) rows.Add(Single(PanelRowKind.Note, grade.NextText));
                    if (grade.Stats.Count > 0)
                    {
                        var gradeStats = new Facts();
                        var longSubs = new List<string>();
                        // rcx-kit9-v1 (PC kit9: '종합 점수' row wrapped): a long explanation leaves the value cell.
                        foreach (var (label, value, sub) in grade.Stats)
                        {
                            bool tooLong = !string.IsNullOrEmpty(sub) && (value + sub).Length > 34;
                            if (tooLong) longSubs.Add(label + " · " + sub);
                            gradeStats.Items.Add((label, string.IsNullOrEmpty(sub) || tooLong ? value : value + " · " + sub));
                        }
                        AddBlock(rows, gradeStats, artwork);
                        foreach (var note in longSubs) rows.Add(Single(PanelRowKind.Note, note));
                    }
                    if (grade.Compare.Count == 0 && !string.IsNullOrEmpty(grade.Verdict)) rows.Add(Single(PanelRowKind.Note, grade.Verdict));
                    if (grade.Strip.Count > 0)
                    {
                        rows.Add(Single(PanelRowKind.Heading, grade.StripTitle));
                        var tones = new StringBuilder();
                        for (int i = 0; i < grade.Strip.Count; i++)
                        {
                            bool inRun = grade.RunStart >= 0 && i >= grade.RunStart && i < grade.RunStart + grade.RunLength;
                            char outcome = grade.Strip[i].Outcome;
                            tones.Append(inRun ? char.ToLowerInvariant(outcome) : outcome);
                        }
                        rows.Add(new PanelRow { Kind = PanelRowKind.Squares, Cells = grade.Strip.Select(_ => "").ToArray(), Tones = tones.ToString() });
                        if (!string.IsNullOrEmpty(grade.StripNote)) rows.Add(Single(PanelRowKind.Note, grade.StripNote));
                    }
                    if (grade.Compare.Count > 0)
                    {
                        rows.Add(Single(PanelRowKind.Heading, grade.CompareTitle));
                        var vs = new Table { Headers = new[] { "", grade.HomeLabel, grade.AwayLabel }, Numeric = new[] { false, true, true } };
                        foreach (var (label, homeValue, awayValue, _) in grade.Compare) vs.Rows.Add(new[] { label, homeValue, awayValue });
                        AddTable(rows, vs);
                        if (!string.IsNullOrEmpty(grade.Verdict)) rows.Add(Single(PanelRowKind.Note, grade.Verdict));
                    }
                    if (grade.InvadersTitle != null)
                    {
                        rows.Add(Single(PanelRowKind.Heading, grade.InvadersTitle));
                        if (grade.Invaders.Count == 0) rows.Add(Single(PanelRowKind.PositiveBullet, grade.InvadersEmpty));
                        foreach (var item in grade.Invaders) rows.Add(Single(PanelRowKind.NegativeBullet, item));
                    }
                    if (grade.Highlights.Count > 0)
                    {
                        rows.Add(Single(PanelRowKind.Heading, grade.HighlightsTitle));
                        foreach (var item in grade.Highlights) rows.Add(Single(PanelRowKind.PositiveBullet, item));
                    }
                    if (grade.History.Count > 1)
                        rows.Add(Single(PanelRowKind.Note, grade.HistoryTitle + ": " + string.Join(" → ", grade.History.Select(x => x.Season + " " + x.Grade))));
                    break;
                case PlayerCards playerCards when playerCards.Cards.Count > 0:
                    AddTable(rows, playerCards.AsTable());
                    break;
                case GrowthChart growthChart when growthChart.Players.Count > 0:
                    rows.Add(Single(PanelRowKind.Note, growthChart.Caption));
                    AddTable(rows, growthChart.AsTable());
                    break;
                case ManagerLevelCard level:
                    rows.Add(new PanelRow
                    {
                        Kind = PanelRowKind.Highlight,
                        Cells = new[] { Clean(level.Specialty == null ? level.LevelText : level.LevelText + " · " + level.Specialty), Clean(level.LevelText + " " + level.Title),
                            Clean(level.XpText + " · " + level.NextText + " · " + level.Gained) },
                    });
                    if (!string.IsNullOrEmpty(level.LevelUp)) rows.Add(Single(PanelRowKind.PositiveBullet, level.LevelUp));
                    if (!level.Compact)
                    {
                        var parts = new Facts();
                        parts.Items.AddRange(level.Parts);
                        AddBlock(rows, parts, artwork);
                        rows.Add(Single(PanelRowKind.Note, string.Join("  ·  ", level.Ladder.Select(step => step.Reached ? "★ " + step.Text : step.Text))));
                        rows.Add(Single(PanelRowKind.Note, level.Caption));
                    }
                    break;
                case CareerTimeline careerTimeline when careerTimeline.Seasons.Count > 0:
                    AddTable(rows, careerTimeline.AsTable());
                    break;
                case SeasonReplay replay:
                    rows.Add(Single(PanelRowKind.Heading, replay.Title));
                    rows.Add(Single(PanelRowKind.Note, replay.Intro));
                    break;
                case CareerGraph graph when graph.Steps.Count > 0:
                    rows.Add(Single(PanelRowKind.Note, graph.Caption));
                    AddTable(rows, graph.AsTable());
                    break;
                case SeasonChart chart:
                    rows.Add(Single(PanelRowKind.Heading, chart.Title));
                    AddBlock(rows, chart.Summary, artwork);
                    if (!string.IsNullOrEmpty(chart.Caption)) rows.Add(Single(PanelRowKind.Note, chart.Caption));
                    // yu5-results-pro. The existing square renderer wraps whole games on narrow panels.
                    if (chart.Results is { } results)
                    {
                        rows.Add(Single(PanelRowKind.Note, results.Games.Count == 0 ? results.Label : results.Label + " · " + results.Summary));
                        if (results.Games.Count > 0) rows.Add(new PanelRow
                        {
                            Kind = PanelRowKind.Squares,
                            Cells = results.Games.Select(g => Clean(g.Text)).ToArray(),
                            Tones = new string(results.Games.Select(g => g.Outcome).ToArray())
                        });
                    }
                    break;
                case MonthlyHeatmap heat when heat.Table != null:
                    AddTable(rows, heat.Table);
                    break;
                case Timeline timeline when timeline.Entries.Count > 0:
                    AddTable(rows, timeline.ToTable());
                    break;
                case PlayerGrowth growth when growth.Cards.Count > 0:
                    AddTable(rows, growth.ToTable());
                    break;
                case AchievementShelf shelf:
                    AddBlock(rows, shelf.ToFacts(), artwork);
                    break;
                case Leaderboard board:
                    AddBlock(rows, board.ToFacts(), artwork);
                    break;
                case Headlines news:
                    AddBlock(rows, news.ToFacts(), artwork);
                    break;
                case PlayerHonours honours:
                    AddBlock(rows, honours.ToFacts(), artwork);
                    break;
                case AchievementCodex codex:
                    AddBlock(rows, codex.ToFacts(), artwork);
                    break;
                case TeamProfile profile:
                    if (!string.IsNullOrEmpty(profile.Summary)) rows.Add(Single(PanelRowKind.Text, profile.Summary));
                    AddBlock(rows, profile.ToFacts(), artwork);
                    break;
            }
        }

        private static void AddTable(List<PanelRow> rows, Table table)
        {
            var league = table.PanelLeague;
            bool gap = league != null && league.Gaps.Length == table.Rows.Count;
            int columns = table.Headers.Length + (gap ? 1 : 0);
            var numeric = new bool[columns];
            bool anyNumeric = false;
            for (int c = 0; c < columns; c++)
            {
                numeric[c] = table.Numeric != null && c < table.Numeric.Length && table.Numeric[c];
                anyNumeric |= numeric[c];
            }

            var cells = new List<string[]> { Fit(table.Headers, columns) };
            foreach (var row in table.Rows) cells.Add(Fit(row, columns));
            if (gap)
            {
                numeric[^1] = anyNumeric = true;
                cells[0][^1] = league.Header;
                for (int r = 0; r < league.Gaps.Length; ++r) cells[r + 1][^1] = league.Gaps[r];
            }
            var widths = ColumnWidths(cells, columns, numeric);
            float preferred = 0f;
            var pixels = new float[columns];
            var pictured = new bool[columns];
            for (int c = 0; c < columns; c++)
            {
                float longest = 0f;
                foreach (var line in cells) longest = Math.Max(longest, DisplayWidth(line[c]));
                int column = c;
                pictured[c] = table.Artwork.Keys.Any(key => key.Column == column);
                // Numbers need only their digits and padding; texts get a little air.
                // Numbers get room for bold digits (the highlighted row) and never fall below a
                // two-digit width, so a value is never cut to "…"; texts get a little air.
                pixels[c] = Math.Min(longest, table.WrapText ? 520f : 300f) + 2f * PanelLayout.CellPadding
                    + (numeric[c] ? 10f : 8f) + (pictured[c] ? 32f : 0f);
                if (numeric[c]) pixels[c] = Math.Max(pixels[c], 38f);
                preferred += pixels[c];
            }
            // panel-width-v1 (PC 221): a table that asks for it may be drawn up to GrowTableWidth; its grow column takes the rest.
            if (table.GrowColumn is int grow && grow >= 0 && grow < columns) preferred = Math.Max(preferred, PanelLayout.GrowTableWidth);

            for (int r = 0; r < cells.Count; r++)
                rows.Add(new PanelRow
                {
                    Kind = r == 0 ? PanelRowKind.TableHeader : PanelRowKind.TableRow,
                    Cells = cells[r],
                    CellArtwork = r == 0 || table.Artwork.Count == 0 ? null : Enumerable.Range(0, columns)
                        .Select(column => table.Artwork.TryGetValue((r - 1, column), out var image) ? image : null).ToArray(),
                    Widths = widths,
                    Numeric = anyNumeric ? numeric : null,
                    ValueSign = r > 0 && r <= table.Effects.Count ? FinanceChange.Sign(table.Effects[r - 1]) : AmountSign.None,
                    Alternate = r > 0 && r % 2 == 0,
                    PreferredWidth = preferred,
                    ColumnPixels = pixels,
                    PicturedColumns = pictured,
                    WrapText = table.WrapText,
                    GrowColumn = table.GrowColumn is int g && g >= 0 && g < columns ? g : -1,
                    Zone = r > 0 && table.RowZones.TryGetValue(r - 1, out var zone) ? zone : null,
                    Highlight = r > 0 && (table.HighlightRow == r - 1 || table.GroupRows.Contains(r - 1)),
                    CellTones = r == 0 || table.CellTones.Count == 0 ? null : Enumerable.Range(0, columns)
                        .Select(column => table.CellTones.TryGetValue((r - 1, column), out var tone) ? tone : null).ToArray(),
                });
        }

        /// <summary>Rough drawn width of a text at the panel's table size: Korean and other
        /// wide characters take about a full em, Latin letters and digits a bit over half.</summary>
        internal static float DisplayWidth(string text)
        {
            if (string.IsNullOrEmpty(text)) return 0f;
            float width = 0f;
            foreach (char ch in text) width += ch >= '\u1100' ? 14.5f : ch == ' ' ? 4.5f : ch >= '0' && ch <= '9' ? 9.4f : 8.6f;
            return width;
        }

        /// <summary>
        /// Column widths in percent of the row, from the longest text in each column. The widths
        /// of a row never add up to more than 100: each is rounded down to <see cref="WidthStep"/>,
        /// and a cell's padding is drawn inside its width, not added to it.
        ///
        /// Lengths are clamped so one long sentence cannot starve the other columns and a
        /// one-digit column stays readable. When a table needs more than <see cref="LineChars"/>,
        /// only the text columns give way (they wrap); number columns keep the room they need.
        /// </summary>
        internal static float[] ColumnWidths(List<string[]> rows, int columns, bool[] numeric = null)
        {
            var widths = new float[columns];
            if (columns == 0) return widths;

            const float narrowest = MinColumnChars + ColumnPaddingChars;
            var chars = new double[columns];
            double numbers = 0, text = 0;
            int textColumns = 0;
            for (int c = 0; c < columns; c++)
            {
                int longest = 0;
                foreach (var row in rows) longest = Math.Max(longest, row[c].Length);
                chars[c] = Math.Min(Math.Max(longest, MinColumnChars), MaxColumnChars) + ColumnPaddingChars;
                if (numeric != null && c < numeric.Length && numeric[c]) numbers += chars[c];
                else { text += chars[c]; textColumns++; }
            }

            double room = LineChars - numbers, least = textColumns * narrowest;
            if (numbers + text > LineChars && text > least && room >= least)
                for (int c = 0; c < columns; c++)
                    if (numeric == null || c >= numeric.Length || !numeric[c])
                        chars[c] = narrowest + (chars[c] - narrowest) * (room - least) / (text - least);

            double total = 0;
            foreach (var w in chars) total += w;
            for (int c = 0; c < columns; c++)
                widths[c] = (float)(Math.Floor(chars[c] / total * 100.0 / WidthStep) * WidthStep);
            return widths;
        }

        private static PanelRow Single(PanelRowKind kind, string text) => new PanelRow { Kind = kind, Cells = new[] { Clean(text) } };

        /// <summary>Exactly <paramref name="columns"/> cells: missing ones become empty, extra ones are dropped.</summary>
        private static string[] Fit(string[] row, int columns)
        {
            var cells = new string[columns];
            for (int c = 0; c < columns; c++) cells[c] = Clean(row != null && c < row.Length ? row[c] : null);
            return cells;
        }

        /// <summary>Never null, and on one line.</summary>
        private static string Clean(string text) =>
            string.IsNullOrEmpty(text) ? "" : text.Replace("\r\n", " ").Replace('\n', ' ').Replace('\r', ' ').Trim();
    }

    /// <summary>Rich-text helpers for the panel's labels (TextCore tags, as used by UI Toolkit).</summary>
    internal static class PanelText
    {
        /// <summary>
        /// Makes text safe for a rich-text label: every "&lt;" is wrapped in noparse so a name or
        /// sentence from the game can never be read as a tag. Text without "&lt;" is returned as is.
        /// </summary>
        public static string Escape(string text)
        {
            if (string.IsNullOrEmpty(text)) return "";
            return text.IndexOf('<') < 0 ? text : text.Replace("<", "<noparse><</noparse>");
        }

        public static string Bold(string text) => "<b>" + Escape(text) + "</b>";

        public static string SignedAmount(string text, AmountSign sign) => sign switch
        {
            AmountSign.Positive => "<color=#8FDCA6>" + Bold(text) + "</color>",
            AmountSign.Negative => "<color=#FDA29B>" + Bold(text) + "</color>",
            _ => Escape(text),
        };

        /// <summary>
        /// A whole row as one rich-text line, with each cell starting at its column's left edge
        /// (&lt;pos=..%&gt;). Used only when side-by-side elements are not available in the game.
        /// Cells are cut to what roughly fits, so columns never run into each other.
        /// </summary>
        /// <param name="charsPerLine">About how many characters fit across the whole row.</param>
        public static string PositionedRow(string[] cells, float[] widths, int charsPerLine, bool bold = false,
            AmountSign valueSign = AmountSign.None)
        {
            var line = new StringBuilder();
            float left = 0f;
            for (int c = 0; c < cells.Length; c++)
            {
                float width = widths != null && c < widths.Length ? widths[c] : 100f / cells.Length;
                int budget = Math.Max(1, (int)(charsPerLine * width / 100f) - 1);
                var cell = cells[c] ?? "";
                if (cell.Length > budget) cell = budget > 1 ? cell.Substring(0, budget - 1) + "…" : cell.Substring(0, 1);
                line.Append("<pos=").Append(left.ToString("0.#", CultureInfo.InvariantCulture)).Append("%>");
                line.Append(bold ? Bold(cell) : c == cells.Length - 1 ? SignedAmount(cell, valueSign) : Escape(cell));
                left += width;
            }
            return line.ToString();
        }
    }

    /// <summary>Where the panel sits on the screen (the PanelPosition setting).</summary>
    internal enum PanelPosition { Center, TopLeft, TopRight, BottomLeft, BottomRight }

    internal enum PanelSize { Large, Full, Small }

    /// <summary>Panel size and placement, in the panel's 1920x1080 reference units. Pure numbers; the view applies them.</summary>
    internal static class PanelLayout
    {
        public const float Width = 1100f, Height = 800f;
        /// <summary>The default centred window: wide enough for two or three columns of cards,
        /// small enough that a page can be taken in at once.</summary>
        public const float LargeWidth = 1280f, LargeHeight = 900f;
        /// <summary>Widest a label/value row gets, in reference units.</summary>
        public const float KeyValueMaxWidth = 520f;
        /// <summary>panel-width-v1: how wide a short table with a grow column may be drawn (its card, at most this).</summary>
        public const float GrowTableWidth = 720f;
        public const float LargeMaxWidthPercent = 94f, LargeMaxHeightPercent = 92f;

        /// <summary>The PanelSize setting; an old "FullScreen = false" still means the small window.</summary>
        public static PanelSize ParseSize(string text, bool fullScreen)
        {
            var wanted = (text ?? "").Trim();
            PanelSize size = string.Equals(wanted, "Full", StringComparison.OrdinalIgnoreCase) ? PanelSize.Full
                : string.Equals(wanted, "Small", StringComparison.OrdinalIgnoreCase) ? PanelSize.Small
                : PanelSize.Large;
            return !fullScreen && size != PanelSize.Full ? PanelSize.Small : size;
        }
        public const float FullScreenPadding = 28f;
        /// <summary>Text size factor while the review fills the game window (win-full-v2: 1, jacob found 1.15 too big; the window scales with the screen already).</summary>
        public const float FullTextBoost = 1f;
        /// <summary>Gap between the full review and the edge of the game window (win-full-v1).</summary>
        public const float FullScreenEdge = 14f;
        /// <summary>The panel never takes more than this share of the screen, whatever the resolution or window size.</summary>
        public const float MaxWidthPercent = 90f, MaxHeightPercent = 85f;
        /// <summary>Gap to the screen edge for corner positions.</summary>
        public const float EdgeGap = 40f;

        /// <summary>Space between the panel's edge and its content, on each side.</summary>
        public const float BoxPadding = 12f;
        /// <summary>Space kept free on the right of a tab for the vertical scroll bar.</summary>
        public const float ScrollBarRoom = 24f;
        /// <summary>Left and right padding of a table cell, drawn inside the cell's width.</summary>
        public const float CellPadding = 6f;
        /// <summary>Size of the text in rows and tables.</summary>
        public const float TextSize = 16f;
        public const int MaxPitchRowHeight = 104; // recap-pitch-tall-v1: fill the page (was 72, left space under the pitch)
        public const int MinPitchRowHeight = 46;

        // Reserve space in the scrolling area for the lineup title, pitch caption and card padding.
        public static int PitchRowHeight(float viewportHeight, int lines) =>
            Math.Clamp((int)((viewportHeight - 108f) / lines), MinPitchRowHeight, MaxPitchRowHeight);

        /// <summary>A cautious guess at how wide one character is, as a share of the text size (digits and bold capitals included).</summary>
        public const float CharWidth = 0.6f;

        /// <summary>
        /// Width of the panel on a screen that is <paramref name="screenWidth"/> reference units
        /// wide: the normal width, or the allowed share of a narrower screen. (The panel scales
        /// with the screen, so a 16:9 screen is always 1920 units wide, whatever its resolution;
        /// only a narrow window gets below the normal width.)
        /// </summary>
        public static float WidthOn(float screenWidth) => Math.Min(Width, screenWidth * MaxWidthPercent / 100f);

        /// <summary>Width of a table row inside a panel of the given width: what is left after the panel's padding and the scroll bar.</summary>
        public static float RowWidth(float panelWidth) => panelWidth - 2f * BoxPadding - ScrollBarRoom;

        /// <summary>Room for text in a cell that gets <paramref name="percent"/> of a row, after its padding.</summary>
        public static float CellTextWidth(float percent, float panelWidth) => RowWidth(panelWidth) * percent / 100f - 2f * CellPadding;

        /// <summary>Estimated width of a text on one line.</summary>
        public static float TextWidth(string text) => (text ?? "").Length * TextSize * CharWidth;

        public static bool TryParsePosition(string text, out PanelPosition position)
        {
            position = PanelPosition.Center;
            if (string.IsNullOrWhiteSpace(text)) return false;
            var wanted = text.Replace(" ", "").Replace("-", "").Replace("_", "");
            foreach (PanelPosition p in Enum.GetValues(typeof(PanelPosition)))
                if (string.Equals(p.ToString(), wanted, StringComparison.OrdinalIgnoreCase))
                {
                    position = p;
                    return true;
                }
            return false;
        }

        /// <summary>
        /// Margins that place the panel inside a full-screen column container: a number is a fixed
        /// gap, null means "auto" (takes the free space on that side). Two opposite autos centre it.
        /// </summary>
        public static (float? Left, float? Top, float? Right, float? Bottom) Margins(PanelPosition position)
        {
            switch (position)
            {
                case PanelPosition.TopLeft: return (EdgeGap, EdgeGap, null, null);
                case PanelPosition.TopRight: return (null, EdgeGap, EdgeGap, null);
                case PanelPosition.BottomLeft: return (EdgeGap, null, null, EdgeGap);
                case PanelPosition.BottomRight: return (null, null, EdgeGap, EdgeGap);
                default: return (null, null, null, null);
            }
        }
    }
}
