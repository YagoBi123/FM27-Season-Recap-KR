using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    /// <summary>
    /// A finished report as plain structure: all text is already in the chosen language, so
    /// the HTML and Markdown renderers only decide layout.
    /// </summary>
    internal sealed class ReportDocument
    {
        // Reuse the finished season read for the panel without serializing the underlying data.
        [System.Text.Json.Serialization.JsonIgnore]
        internal SeasonData Data;

        // Owned by this completed read. Neither rendering again nor switching chapters rescans the season.
        private Dictionary<string, string> _recapHeadlines;
        internal Dictionary<string, string> RecapHeadlines => _recapHeadlines ??= ReportBuilder.BuildRecapHeadlines(Data);
        public string Language, Title, Subtitle, Notice, Banner;
        public string Seal;   // yic-v2: the cover's seal (master · peak · win · draw · loss), null for none
        public string Club, Season, CoverTitle, StartReview, PreviousPage, NextPage, SectionMenu, GoalsLabel, AssistsLabel;
        /// <summary>motta-ui-v1: the wide-screen page list and the past-reviews menu.</summary>
        public string RailTitle, PastTitle;
        /// <summary>Browser hint for the arrow keys; also "all" for the achievement filter.</summary>
        public string KeysHint;
        public ReportArtwork Artwork;
        /// <summary>Names of the main tabs, by <see cref="ReportSection.TabGroup"/>.</summary>
        public readonly List<string> TabGroupNames = new();
        /// <summary>Figures for the shareable season card of the browser page; null when there is no league record.</summary>
        public ShareCard Share;
        /// <summary>Figures for the shareable career card; null before a career has a recorded season.</summary>
        public CareerCard CareerShare;
        public readonly List<(string Label, string Value)> Tiles = new();
        /// <summary>tile-vs-v1: one small "vs last season" line per tile (same order as Tiles; empty when none); ▲ better, ▼ worse anywhere in it.</summary>
        public readonly List<string> TileNotes = new();
        /// <summary>Big buttons on the cover to the most fun pages (season wrapped, MVP pack).</summary>
        public readonly List<CoverSpot> Spotlight = new();
        public readonly List<ReportSection> Sections = new();

        /// <summary>recap-join-v1: the sections that are pages of their own, in order.</summary>
        public List<ReportSection> Pages => Sections.Where(s => s.JoinedTo == null).ToList();

        /// <summary>recap-join-v1: the sections shown on a page, the page's own first unless a joined one asks to go first.</summary>
        public List<ReportSection> PageParts(ReportSection page)
        {
            var joined = Sections.Where(s => s.JoinedTo == page.Id).ToList();
            var parts = joined.Where(s => s.JoinFirst).ToList();
            parts.Add(page);
            parts.AddRange(joined.Where(s => !s.JoinFirst));
            return parts;
        }

        /// <summary>recap-join-v1: the page a section id is shown on (its own id when it is a page).</summary>
        public string PageOf(string id) => Sections.FirstOrDefault(s => s.Id == id)?.JoinedTo ?? id;
        /// <summary>This career's own report folder below the reports folder (e.g. "careers/Name_1a2b3c4d"), or null when unknown.</summary>
        public string CareerFolder;
        /// <summary>Other seasons' reports for the season menu of the browser page: label and link relative to the page.</summary>
        public readonly List<(string Label, string Href)> OtherSeasons = new();
        public string OtherSeasonsTitle;
        /// <summary>Texts of the AI box on the browser page (AI edition), by key.</summary>
        public readonly Dictionary<string, string> AiTexts = new();
        /// <summary>True once an AI answer has been put into this report.</summary>
        public bool AiApplied;
        /// <summary>The in-game date of this report, as text (e.g. "2028년 1월 3일").</summary>
        public string GameDateText;
        /// <summary>The in-game date the AI texts in this report were written on, or null.</summary>
        public string AiWrittenAt;
        public readonly List<string> Footer = new();
    }

    /// <summary>One season of the manager's career, for the career graph.</summary>
    internal sealed record CareerStep(string Season, string Club, string Division, int? Position, int? Teams,
        string PositionText, string Outcome, string Zone, bool Champion, bool Current);

    /// <summary>The manager's league finishes season by season: a chart in HTML, a table elsewhere.</summary>
    internal sealed class CareerGraph : Block
    {
        public string Caption, SeasonHeader, ClubHeader, DivisionHeader, PositionHeader, OutcomeHeader, NowLabel;
        public readonly List<CareerStep> Steps = new();

        /// <summary>The same seasons as a plain table, for the panel and Markdown.</summary>
        public Table AsTable()
        {
            var table = new Table
            {
                Headers = new[] { SeasonHeader, ClubHeader, DivisionHeader, PositionHeader, OutcomeHeader },
                Numeric = new[] { false, false, false, true, false },
                WrapText = true,
            };
            foreach (var step in Steps)
            {
                table.Rows.Add(new[] { step.Current ? step.Season + " " + NowLabel : step.Season, step.Club ?? "-", step.Division ?? "-",
                    step.PositionText ?? "-", string.IsNullOrEmpty(step.Outcome) ? "-" : step.Outcome });
                if (step.Current) table.HighlightRow = table.Rows.Count - 1;
            }
            return table;
        }
    }

    /// <summary>One win of a competition in the trophy room: the season and the club.</summary>
    internal sealed record TrophyWin(string Season, string Club);

    /// <summary>One shelf of the trophy room: a competition and every time it was won.</summary>
    internal sealed record TrophyRoomShelf(string Competition, ArtworkImage Image, List<TrophyWin> Wins);

    /// <summary>One room of the trophy room: the whole career or one club.</summary>
    internal sealed record TrophyRoomView(string Label, string Heading, ArtworkImage Crest, int Total, List<TrophyRoomShelf> Shelves,
        List<(string Name, string Season)> Medals);

    /// <summary>The career's trophies as a lit museum room, one shelf per competition, plus legend medals.
    /// With more than one club, the first room is the whole career and each club has its own.</summary>
    internal sealed class TrophyRoom : Block
    {
        public string Title, CountLabel, EmptyMessage, MedalTitle, WinsLabel;
        public readonly List<TrophyRoomView> Rooms = new();
    }

    /// <summary>The season as the front page of a (made-up) sports paper.</summary>
    internal sealed class Newspaper : Block
    {
        public string Masthead, Edition, Kicker, Headline, Subhead, Lead, PhotoCaption, Quote, QuoteBy, SideTitle, StatsTitle, Footer;
        public ArtworkImage Photo;
        public readonly List<string> Body = new();
        public readonly List<string> Side = new();
        public readonly List<(string Label, string Value)> Stats = new();
    }

    /// <summary>One prize of the season awards.</summary>
    internal sealed record AwardEntry(string Award, string Icon, string Winner, string Detail, ArtworkImage Portrait);

    /// <summary>The season awards, opened one envelope at a time in the browser.</summary>
    internal sealed class AwardsCeremony : Block
    {
        public string Open, Hint;
        public readonly List<AwardEntry> Awards = new();
    }

    /// <summary>One axis of the team style, e.g. attack against defence.</summary>
    internal sealed record StyleAxis(string Left, string Right, double Value, bool RightWins, string Detail);

    /// <summary>The team's style as four letters ("AHYF") with a nickname, the axes and earlier seasons' styles.</summary>
    internal sealed class TeamStyleCard : Block
    {
        public string Code, Name, Summary, HistoryTitle;
        /// <summary>How well this season's style matches last season's (0-100), or -1.</summary>
        public string CompatTitle, CompatText;
        public int CompatPercent = -1;
        public readonly List<StyleAxis> Axes = new();
        public readonly List<(string Season, string Code, string Name)> History = new();
    }

    /// <summary>A grade on a ladder, e.g. the home fortress from sandcastle to steel fortress.</summary>
    internal sealed class GradeCard : Block
    {
        public string Title, Grade, Detail, Icon;
        /// <summary>"home" (the fortress) or "away" (the away army): picks the drawings and colours.</summary>
        public string Kind = "home";
        /// <summary>Not enough games yet: the ladder is shown without a grade.</summary>
        public bool Locked;
        /// <summary>Small figures: label, value and a line under it.</summary>
        public string StatsTitle;
        public readonly List<(string Label, string Value, string Sub)> Stats = new();
        public int Level;
        public readonly List<string> Levels = new();
        /// <summary>How far to the next grade, e.g. "강철 요새까지 경기당 승점 0.13 더"; <see cref="Progress"/> 0…1, or -1 for none.</summary>
        public string NextText;
        public double Progress = -1;
        /// <summary>Every home league game in order: 'W', 'D' or 'L' and a tooltip. The longest unbeaten stretch is marked.</summary>
        public string StripTitle, StripNote;
        public readonly List<(char Outcome, string Tip)> Strip = new();
        public int RunStart = -1, RunLength;
        /// <summary>Home against away, figure by figure; HomeShare is the home part of the bar (0…1).</summary>
        public string CompareTitle, HomeLabel, AwayLabel, Verdict;
        public readonly List<(string Label, string Home, string Away, double HomeShare)> Compare = new();
        public string InvadersTitle, InvadersEmpty;
        public readonly List<string> Invaders = new();
        public string HighlightsTitle;
        public readonly List<string> Highlights = new();
        /// <summary>The grade season by season, oldest first, this season last.</summary>
        public string HistoryTitle;
        public readonly List<(string Season, int Level, string Grade, string Detail)> History = new();
    }

    /// <summary>One reply under a fan post.</summary>
    internal sealed record FanReply(string Nick, string Text);

    /// <summary>One fan post: who, when, what, how many likes; Tone 1 happy, 0 neutral, -1 angry.</summary>
    internal sealed class FanPost
    {
        public string Nick, Avatar, Ago, Text;
        /// <summary>What kind of fan wrote it (hooligan, casual, one player's fan…): the key and its label.</summary>
        public string PersonaKey, Persona;
        public int Likes, Tone;
        public bool Hot;
        public readonly List<FanReply> Replies = new();
    }

    /// <summary>
    /// The supporters' corner: a mood gauge, trending words and a community feed. The posts are
    /// made from the season's own figures; an AI edition may replace their text, keeping the shape.
    /// </summary>
    internal sealed class FanFeed : Block
    {
        public string Title, MoodTitle, MoodLabel, MoodText, TrendTitle, FeedTitle, HotLabel, Note, MoreLabel;
        /// <summary>recap-tidy2-v1: posts shown before "N more posts" (the in-game panel shows only these).</summary>
        public const int Shown = 6;
        public int Mood, MoodLevel;
        public readonly List<string> Trends = new();
        public readonly List<FanPost> Posts = new();
    }

    /// <summary>One candidate of the (score-based) season MVP vote.</summary>
    internal sealed record MvpCandidate(string Name, string Position, string Line, int Share, bool Winner, ArtworkImage Portrait);

    /// <summary>The MVP vote: three candidate cards, shares revealed on click (browser) or listed (panel).</summary>
    internal sealed class MvpVote : Block
    {
        public string Title, Reveal, Note, WinnerLabel;
        public readonly List<MvpCandidate> Candidates = new();
    }

    /// <summary>One match card: the sweetest win or the most painful defeat, with why it was picked.</summary>
    internal sealed record BigMatch(bool Win, string Label, string Opponent, string Score, string Meta, List<string> Reasons, string Kind = null);   // motta-flow-v1: Kind "goals" = the goal-fest card

    internal sealed class BigMatches : Block
    {
        public readonly List<BigMatch> Matches = new();
    }

    /// <summary>One league opponent on the away map: 'W' conquered, 'D' drew, 'L' lost there, '-' not visited yet.</summary>
    internal sealed record ConquestFlag(string Team, char State, string Score);

    /// <summary>The away counterpart of the fortress: flags of the grounds won at.</summary>
    internal sealed class AwayConquest : Block
    {
        public string Title, Grade, Summary, Legend;
        public int Conquered, Total;
        public readonly List<ConquestFlag> Flags = new();
    }

    internal sealed record DerbyMatch(string Date, string Venue, string Score, char Outcome, string Competition);

    /// <summary>The most-played opponent: the all-time record and this season's meetings.</summary>
    internal sealed class DerbyCard : Block
    {
        public string Title, Team, Subtitle, AllTimeTitle, Verdict;
        public int Played, Won, Drawn, Lost, For, Against;
        public readonly List<DerbyMatch> Matches = new();
    }

    internal sealed record StockRow(string Name, string Buy, string Now, double Change, string Grade, ArtworkImage Portrait);

    /// <summary>Signings as a (make-believe) stock board: fee paid, value now, change.</summary>
    internal sealed class StockBoard : Block
    {
        public string Title, Note, BuyLabel, NowLabel;
        public readonly List<StockRow> Rows = new();
    }

    internal sealed record MonthRow(string Label, int Played, int Won, int Drawn, int Lost, int For, int Against, string Grade, string Best);

    /// <summary>Month by month: results, goals and a school grade from points per game.</summary>
    internal sealed class MonthReport : Block
    {
        public string Title, Note, BestLabel, ScoreLabel;
        public readonly List<MonthRow> Months = new();
    }

    internal sealed record RoadStop(string Season, string Club, string Place, string Zone, List<string> Titles, bool Current);

    /// <summary>The career as one road: season, club, finish and trophies.</summary>
    internal sealed class CareerRoad : Block
    {
        public string Title, Note;
        public readonly List<RoadStop> Stops = new();
    }

    internal sealed record AlbumEntry(string Name, string Line, string Season, ArtworkImage Portrait, bool Current);

    /// <summary>Young regulars (21 or under, 10+ games), this season and earlier ones, as a yearbook.</summary>
    internal sealed class YouthAlbum : Block
    {
        public string Title, Subtitle;
        public readonly List<AlbumEntry> Entries = new();
    }

    /// <summary>One cover teaser: a fun figure from another page and a link to it.</summary>
    internal sealed record CoverTeaser(string Icon, string Label, string Value, string Sub, string Target, ArtworkImage Image);

    /// <summary>The cover's "at a glance" strip: the career trophy room in miniature and teasers of the fun pages.</summary>
    internal sealed class CoverTeasers : Block
    {
        public string Title, More;
        public TrophyRoomView Room;
        public string RoomTitle, RoomCount, RoomTarget;
        /// <summary>recap-glory-v1: this season (its trophies glow NEW and come first) and the NEW label; null = none won.</summary>
        public string RoomSeason, RoomNew;
        public readonly List<CoverTeaser> Items = new();
    }

    /// <summary>One player card: rating tier 0 bronze … 3 icon.</summary>
    internal sealed record PlayerCardEntry(string Name, string Position, int Age, string Rating, int Tier, string Apps, int Goals, int Assists,
        ArtworkImage Portrait, int? Number, string Note)
    {
        public readonly List<CardRank> TeamRanks = new();
    }

    // yu5-player-pro: one comparison set per metric for the card, panel and Markdown.
    internal sealed record CardRank(string Label, int Place, int Count, string Value, string Average, int Bar, int Tick)
    {
        public string Text => $"{Place}/{Count}";
    }

    internal sealed class PlayerCards : Block
    {
        public string NameHeader, PositionHeader, RatingHeader, TierHeader, AppsHeader, GoalsHeader, AssistsHeader, GoalsLabel, AssistsLabel, AppsLabel;
        public readonly List<string> TierNames = new();
        public readonly List<PlayerCardEntry> Cards = new();
        public string RankTitle, AverageLabel;

        public Table AsTable()
        {
            var table = new Table
            {
                Headers = new[] { NameHeader, PositionHeader, RatingHeader, TierHeader, AppsHeader, GoalsHeader, AssistsHeader },
                Numeric = new[] { false, false, true, false, true, true, true },
            };
            bool ranks = Cards.Any(c => c.TeamRanks.Count > 0);
            if (ranks)
            {
                table.Headers = table.Headers.Append(RankTitle).ToArray();
                table.Numeric = table.Numeric.Append(false).ToArray();
                table.WrapText = true;
            }
            foreach (var c in Cards)
            {
                var row = new[] { c.Name, c.Position ?? "-", c.Rating, c.Tier >= 0 && c.Tier < TierNames.Count ? TierNames[c.Tier] : "-",
                    c.Apps, c.Goals.ToString(System.Globalization.CultureInfo.InvariantCulture), c.Assists.ToString(System.Globalization.CultureInfo.InvariantCulture) };
                table.Rows.Add(ranks ? row.Append(string.Join(" · ", c.TeamRanks.Select(r => r.Label + " " + r.Text))).ToArray() : row);
            }
            return table;
        }
    }

    /// <summary>A player's seasons at the club: average rating, appearances and goals per season.</summary>
    internal sealed record GrowthLine(string Name, ArtworkImage Portrait, List<(string Season, double Rating, int Apps, int Goals)> Seasons, string Trend);

    internal sealed class GrowthChart : Block
    {
        public string NameHeader, SeasonsHeader, TrendHeader, Caption;
        public readonly List<GrowthLine> Players = new();

        public Table AsTable()
        {
            var table = new Table { Headers = new[] { NameHeader, SeasonsHeader, TrendHeader }, Numeric = new[] { false, false, false }, WrapText = true };
            foreach (var line in Players)
                table.Rows.Add(new[] { line.Name, string.Join(" → ", line.Seasons.Select(s => s.Rating > 0
                    ? s.Rating.ToString("0.00", System.Globalization.CultureInfo.InvariantCulture) : "-")), line.Trend ?? "" });
            return table;
        }
    }

    /// <summary>The manager level: title, experience bar and where this season's experience came from.</summary>
    internal sealed class ManagerLevelCard : Block
    {
        public int Level;
        public string LevelText, Title, Specialty, XpText, NextText, Gained, LevelUp, Caption;
        public double Progress;
        /// <summary>Only the title, bar and this season's gain (the cover); the career page shows everything.</summary>
        public bool Compact;
        public readonly List<(string Label, string Value)> Parts = new();
        /// <summary>Titles of the ladder, e.g. "Lv.15 노련한 전술가", with the reached ones marked.</summary>
        public readonly List<(string Text, bool Reached)> Ladder = new();
    }

    /// <summary>One recorded season of the career, as a card in the museum.</summary>
    internal sealed record CareerSeasonCard(string Season, string Club, string Division, string Position, string Outcome, string Tone,
        string Mvp, string Trophies, string Keywords, string Score, string Best, bool Current);

    internal sealed class CareerTimeline : Block
    {
        public string SeasonHeader, ClubHeader, PositionHeader, OutcomeHeader, MvpHeader, KeywordsHeader, NowLabel, MvpLabel, ScoreLabel, BestLabel;
        public readonly List<CareerSeasonCard> Seasons = new();

        public Table AsTable()
        {
            var table = new Table
            {
                Headers = new[] { SeasonHeader, ClubHeader, PositionHeader, OutcomeHeader, MvpHeader, KeywordsHeader },
                Numeric = new[] { false, false, true, false, false, false },
                WrapText = true,
            };
            foreach (var card in Seasons)
            {
                table.Rows.Add(new[] { card.Current ? card.Season + " " + NowLabel : card.Season, card.Club ?? "-", card.Position ?? "-",
                    string.IsNullOrEmpty(card.Outcome) ? "-" : card.Outcome, card.Mvp ?? "-", string.IsNullOrEmpty(card.Keywords) ? "-" : card.Keywords });
                if (card.Current) table.HighlightRow = table.Rows.Count - 1;
            }
            return table;
        }
    }

    /// <summary>One league match of the season replay.</summary>
    internal sealed record ReplayMatch(string Date, string Opponent, bool Home, string Score, char Outcome, int? Position, int Points, List<string> Events);

    /// <summary>The league season match by match, played back by the browser page's script.</summary>
    internal sealed class SeasonReplay : Block
    {
        public string Title, Play, Pause, Restart, Speed, Round, Position, Points, Record, Home, Away, Intro;
        public int Teams;
        public readonly List<ReplayMatch> Matches = new();
    }

    /// <summary>The career at a glance for the shareable career card.</summary>
    internal sealed class CareerCard
    {
        public string Button, Heading, FileName, Footer, Manager, Subtitle;
        public int Level;
        public string LevelText, LevelTitle, Specialty, XpText;
        public double Progress;
        public readonly List<(string Label, string Value)> Figures = new();
        public readonly List<(string Season, string Club, int? Position, int? Teams, string Tone, string Label)> Steps = new();
        public readonly List<string> Clubs = new();
        public readonly List<string> Trophies = new();
        public string TrophyTitle, PathTitle, GraphTitle;
        public readonly List<(string Label, string Value)> Highlights = new();
    }

    /// <summary>Everything the shareable season card shows; drawn by the browser page's script.</summary>
    internal sealed class ShareCard
    {
        public string Button, Heading, Save, Close, Hint, FileName, Footer;
        public string Club, Season, Division, Position, Outcome, OutcomeKey;
        public readonly List<(string Label, string Value)> Figures = new();
        public readonly List<string> Keywords = new();
        public readonly List<string> Trophies = new();
        public readonly List<(string Label, string Name, string Value)> Players = new();
        public string BadgeTitle, BadgeScore, BadgeRank;
        public readonly int[] TierCounts = new int[4];
        public readonly List<(string Name, int Tier)> TopBadges = new();
        public string ChartTitle, TrophyTitle;
        public readonly List<int?> Positions = new();
        public int Teams;
        public readonly List<(string Label, string Value)> Moments = new();
    }

    internal sealed class ReportSection
    {
        public string Id, Title;
        public string TabLabel, PagePosition;
        /// <summary>Tab group (highlights, story, matches, players, club); tabs of a group sit together.</summary>
        public int TabGroup;
        /// <summary>recap-join-v1: id of the page this section is shown on (below or, with <see cref="JoinFirst"/>,
        /// above that page's own content); null for a page of its own. Joined sections stay in
        /// <see cref="ReportDocument.Sections"/> so everything that reads all blocks still finds them.</summary>
        public string JoinedTo;
        public bool JoinFirst;
        public readonly List<Block> Blocks = new();

        public ReportSection Add(Block block) { Blocks.Add(block); return this; }
    }

    internal abstract class Block { }

    internal sealed class Paragraph : Block { public string Text; }

    internal sealed class Note : Block { public string Text; }

    /// <summary>Three short tags summing up the season, e.g. "#승격" "#언더독".</summary>
    internal sealed class Keywords : Block
    {
        public string Title;
        /// <summary>recap-glory-v1: "stamp" draws the items as rubber stamps (HTML); the panel shows them as chips.</summary>
        public string Style;
        public readonly List<string> Items = new();
    }

    internal sealed class Subheading : Block { public string Text, Key, Conclusion; }

    internal enum FeedbackTone { None, Positive, Negative }
    internal enum AmountSign { None, Positive, Negative }

    internal static class FinanceChange
    {
        public static AmountSign Sign(double? amount) =>
            amount > 0 ? AmountSign.Positive : amount < 0 ? AmountSign.Negative : AmountSign.None;
    }

    internal sealed class Bullets : Block
    {
        public FeedbackTone Feedback;
        public readonly List<string> Items = new();
    }

    internal sealed class SeasonMvp : Block
    {
        public string Title, Name, StatsSummary, Selection;
        public ArtworkImage Portrait;
        public readonly Facts Stats = new();
    }

    /// <summary>Label/value pairs, e.g. finance figures.</summary>
    internal sealed class Facts : Block
    {
        public readonly List<(string Label, string Value)> Items = new();
        private readonly Dictionary<int, AmountSign> _signs = new();

        public void AddAmount(string label, string display, double? signedAmount)
        {
            var sign = FinanceChange.Sign(signedAmount);
            if (sign != AmountSign.None) _signs.Add(Items.Count, sign);
            Items.Add((label, display));
        }

        public AmountSign SignAt(int index) => _signs.GetValueOrDefault(index);
    }

    internal sealed class Table : Block
    {
        public string[] Headers;
        /// <summary>Columns holding numbers (right-aligned in HTML).</summary>
        public bool[] Numeric;
        // Signed contribution for the effect column in finance comparisons.
        public readonly List<double> Effects = new();
        public readonly List<string[]> Rows = new();
        public readonly Dictionary<(int Row, int Column), ArtworkImage> Artwork = new();
        /// <summary>League table zones by row: champion, europe, up, playoff or down.</summary>
        public readonly Dictionary<int, string> RowZones = new();
        /// <summary>Colour of single cells: "urgent" (red), "soon" (orange) or "later" (plain), e.g. contract time left.</summary>
        public readonly Dictionary<(int Row, int Column), string> CellTones = new();
        /// <summary>The manager's own club, drawn highlighted.</summary>
        public int? HighlightRow;
        // Presentation metadata only. Keep the full table and export columns unchanged.
        internal PanelStandings PanelLeague;
        internal int[] PanelExpiryCounts;
        /// <summary>xbook-v1: band rows that head a group (a transfer window): drawn like the highlighted row, text only.</summary>
        public readonly HashSet<int> GroupRows = new();
        /// <summary>Let long texts wrap onto more lines in the panel (lists of names); other tables keep one line per row.</summary>
        public bool WrapText;
        /// <summary>panel-width-v1: a short table whose box should be used: this column takes the spare width (up to
        /// PanelLayout.GrowTableWidth), so the row fills its card without pushing a label away from its value.</summary>
        public int? GrowColumn;
        public void IllustrateLastRow(int column, ArtworkImage image)
        {
            if (image != null) Artwork[(Rows.Count - 1, column)] = image;
        }
    }

    internal sealed class TrophyShelf : Block
    {
        public string Title, EmptyMessage, WinnerLabel;
        public readonly List<string> Competitions = new();
        /// <summary>Text after a competition instead of the winner label, e.g. "×3 · 2024-25, 2026-27".</summary>
        public readonly Dictionary<string, string> Notes = new();
        public string Caption(string competition) =>
            competition + " · " + (competition != null && Notes.TryGetValue(competition, out var note) ? note : WinnerLabel);
        /// <summary>motta-cover-v1: competitions played this season but not won (yet), drawn as grey trophies on the cover.</summary>
        public readonly List<(string Name, string Note)> Entered = new();
        public string EnteredTitle;
    }

    /// <summary>motta-flow-v1: one game of the season flow (W/D/L chip). Auto = the season's big-match pick.</summary>
    internal sealed record FlowGame(string Id, char Outcome, string Score, string Opponent, string Meta, bool Cup, bool Auto);

    internal sealed record FlowMonth(string Month, string Summary, List<FlowGame> Games);

    /// <summary>
    /// motta-flow-v1 (jacob 12-11, from MOTTA's recap): every competitive game of the season as a W/D/L chip, month by month.
    /// The browser lets the reader pick "my match of the season" (kept in the browser); the panel marks the auto picks.
    /// </summary>
    internal sealed class SeasonFlow : Block
    {
        public string Legend, PickTitle, PickHint, PickClear, StoreKey, CupMark;
        public readonly List<FlowMonth> Months = new();
    }

    internal sealed class CompetitionCard : Block
    {
        public string Name, Outcome;
        public bool Winner;
        public Facts Facts = new();
    }

    internal sealed class Pitch : Block
    {
        // Adjacent recorded positions are at least 19 percentage points apart.
        public const float SlotWidthPercent = 18f;
        public string Caption;
        public readonly List<PitchPlayer[]> Lines = new();
    }

    // recap-xi-v1: Goals/Assists draw the ⚽/👟 marks under the name (0 = none shown).
    internal sealed record PitchPlayer(string Name, string Rating, float X, ArtworkImage Portrait, string Number = null, int Goals = 0, int Assists = 0,
        string Position = null, bool Deep = false);   // form-pc-v1: the slot he stands in here ("DR"), not his most used one · form-one-v1: half a step behind his row

    /// <summary>
    /// The league season match by match: cumulative points, results and, where known, the
    /// league position. The HTML report draws it; the panel and Markdown show <see cref="Summary"/>.
    /// </summary>
    internal sealed class SeasonChart : Block
    {
        /// <summary>Rounds of the whole season (played and still to play), for the width of the x axis.</summary>
        public int Length { get; set; }
        public string Title, PositionTitle, PointsTitle, Caption;
        public string WinLabel, DrawLabel, LossLabel, CurrentLabel;
        public ResultLine Results; // yu5-results-v1
        /// <summary>Axis label of a match, with "{n}" for its number, e.g. "{n}R".</summary>
        public string RoundLabel;
        public int Teams;
        public readonly Facts Summary = new();
        public readonly List<ChartRound> Rounds = new();
        /// <summary>Cumulative points of earlier seasons, drawn as thinner lines for comparison.</summary>
        public readonly List<PastLine> Previous = new();
        public bool HasPositions => Rounds.Exists(round => round.Position.HasValue);
    }

    // yu5-results-pro: keep the official result (also for shoot-outs) separate from the displayed score.
    internal sealed record ResultCell(char Outcome, string Day, string Left, string Right,
        bool Home, string Score, string Penalty, string Text, string Tip);

    internal sealed class ResultLine
    {
        public string Label, Summary;
        public readonly List<ResultCell> Games = new();
        public string Text => Games.Count == 0 ? Label :
            string.Join(" · ", Games.Select(g => g.Text).Prepend(Summary).Prepend(Label));
    }

    internal sealed record PastLine(string Label, int[] Points);

    internal sealed record ChartRound(int Round, int Points, int? Position, char Outcome, string Tooltip);

    /// <summary>Dated events of the season in order. The HTML report draws a timeline; the panel and Markdown a table.</summary>
    internal sealed class Timeline : Block
    {
        public string DateHeader, EventHeader, DetailHeader;
        public readonly List<TimelineEntry> Entries = new();

        public Table ToTable()
        {
            var table = new Table { Headers = new[] { DateHeader ?? "", EventHeader ?? "", DetailHeader ?? "" } };
            foreach (var entry in Entries)
                table.Rows.Add(new[] { entry.Date ?? "-", entry.Title ?? "-", string.IsNullOrEmpty(entry.Detail) ? "-" : entry.Detail });
            return table;
        }
    }

    /// <param name="Tone">Kind of event for styling: league, win, loss, trophy, transfer, injury or award.</param>
    internal sealed record TimelineEntry(string Month, string Date, string Title, string Detail, string Tone);

    /// <summary>Players whose average rating rose or fell most against the previous season.
    /// The HTML report draws cards; the panel and Markdown a table.</summary>
    internal sealed class PlayerGrowth : Block
    {
        public string NameLabel, TrendLabel, AppsLabel, ContributionLabel, RatingLabel, ChangeLabel;
        public readonly List<GrowthCard> Cards = new();

        public Table ToTable()
        {
            var table = new Table
            {
                Headers = new[] { NameLabel ?? "", TrendLabel ?? "", AppsLabel ?? "", ContributionLabel ?? "", RatingLabel ?? "", ChangeLabel ?? "" },
                Numeric = new[] { false, false, false, false, true, true },
            };
            foreach (var card in Cards)
            {
                table.Rows.Add(new[] { card.Name, card.Trend, card.Appearances, card.Contributions, card.RatingFlow, card.RatingChange });
                table.Effects.Add(card.Change);
                table.IllustrateLastRow(0, card.Portrait);
            }
            return table;
        }
    }

    internal sealed record GrowthCard(string Name, string Age, string Trend, bool Rising, string RatingFlow,
        string RatingChange, double Change, string Appearances, string Contributions, ArtworkImage Portrait);

    internal enum BadgeTier { Bronze, Silver, Gold, Legend }

    /// <summary>One achievement. <see cref="Next"/> and <see cref="Progress"/> describe the way to
    /// the next tier (null when there is none); <see cref="Times"/> counts the earlier seasons of
    /// this career that earned it (-1 when no earlier season remembers its achievements).</summary>
    internal sealed class Badge
    {
        public string Id, Name, Detail, Category, Next;
        /// <summary>How the achievement is earned, and its tier thresholds when it has steps.</summary>
        public string How, Steps;
        public BadgeTier Tier;
        public double? Progress;
        public int Times = -1;
        public bool First => Times == 0;
        public int Points => Tier switch { BadgeTier.Legend => 100, BadgeTier.Gold => 50, BadgeTier.Silver => 25, _ => 10 };
    }

    /// <summary>An achievement missed by a little: how close it came (0..1) and what was missing.</summary>
    internal sealed record NearMiss(string Name, string Detail, double Progress, string Category = null, string How = null, string Steps = null, string Id = null)
    {
        // yu5-ach-pro: a close call cannot round up to completed.
        public int PercentOfGoal => System.Math.Clamp((int)System.Math.Round(Progress * 100, System.MidpointRounding.AwayFromZero), 0, 99);
    }

    /// <summary>The season's achievements. The HTML report draws badges; the panel and Markdown list them.</summary>
    internal sealed class AchievementShelf : Block
    {
        public string LegendLabel, GoldLabel, SilverLabel, BronzeLabel;
        /// <summary>Summary line labels and values: score, season rank, best badge, career count.</summary>
        public string ScoreLabel, Score, RankLabel, Rank, CareerLabel, Career, NewLabel, TimesFormat, NearTitle;
        /// <summary>Labels of the detail box shown when an achievement is selected.</summary>
        public string HowLabel, StepsLabel, SeasonLabel, Hint, ListTitle, AllLabel;
        /// <summary>0..4: how good the season is by its achievement score.</summary>
        public int RankLevel;
        public readonly List<Badge> Badges = new();
        public readonly List<NearMiss> NearMisses = new();
        /// <summary>Category id → label, in display order.</summary>
        public readonly List<(string Id, string Label)> Categories = new();

        public string TierLabel(BadgeTier tier) => tier switch
        {
            BadgeTier.Legend => LegendLabel,
            BadgeTier.Gold => GoldLabel,
            BadgeTier.Silver => SilverLabel,
            _ => BronzeLabel,
        };

        public string CategoryLabel(string id) => Categories.FirstOrDefault(c => c.Id == id).Label ?? "";

        public int Count(BadgeTier tier) => Badges.Count(b => b.Tier == tier);

        /// <summary>"Earned before" text for a badge, or null.</summary>
        public string History(Badge badge) =>
            badge.First ? NewLabel : badge.Times > 0 && TimesFormat != null ? TimesFormat.Replace("{count}", (badge.Times + 1).ToString()) : null;

        public Facts ToFacts()
        {
            var facts = new Facts();
            if (Score != null) facts.Items.Add((ScoreLabel, Score));
            if (Rank != null) facts.Items.Add((RankLabel, Rank));
            if (Career != null) facts.Items.Add((CareerLabel, Career));
            foreach (var badge in Badges)
            {
                string detail = badge.Detail ?? "";
                if (History(badge) is string history) detail += " · " + history;
                if (badge.Next != null) detail += " · " + badge.Next;
                facts.Items.Add(((TierLabel(badge.Tier) ?? "") + " · " + badge.Name, detail));
            }
            foreach (var miss in NearMisses)
                facts.Items.Add((NearTitle + " · " + miss.Name, $"{miss.PercentOfGoal}% · {miss.Detail}"));
            return facts;
        }
    }

    /// <summary>One month of league football; Level 0 (poor) to 4 (excellent) by points per game.</summary>
    internal sealed record HeatCell(string Month, string Played, string Points, string Record, string Goals, string PerGame, string MonthEnd, int Level);

    /// <summary>The league season month by month as coloured tiles. The panel's text fallback and Markdown use <see cref="Table"/>.</summary>
    internal sealed class MonthlyHeatmap : Block
    {
        public Table Table;
        public string PointsLabel;
        public string[] LevelLabels;
        public readonly List<HeatCell> Cells = new();
    }

    /// <param name="State">1 reached, 0 still going (or a new goal), -1 missed.</param>
    internal sealed record ChallengeItem(string Id, string Category, string Name, BadgeTier Goal, string GoalLabel, string Status, int State, string How = null, string Steps = null);

    /// <summary>Challenges as achievement cards: last season's goals and how they are going, or next season's.</summary>
    internal sealed class ChallengeBoard : Block
    {
        public string ItemLabel, GoalLabel, StatusLabel, HowLabel, StepsLabel, Hint;
        public readonly List<ChallengeItem> Items = new();
        // yu5-ach-pro: display only. Preserve the original order used by the live snapshot.
        internal IEnumerable<ChallengeItem> DisplayItems => Items.OrderBy(item => item.State != 0);

        public Table ToTable()
        {
            var table = new Table { Headers = new[] { ItemLabel, GoalLabel, StatusLabel } };
            foreach (var item in DisplayItems)
                table.Rows.Add(new[] { item.Name, item.GoalLabel, (item.State > 0 ? "✓ " : item.State < 0 ? "✗ " : "") + item.Status });
            return table;
        }
    }

    internal sealed record CodexEntry(string Name, string Category, BadgeTier? Best, bool Now, string How = null, string Steps = null, string Id = null);

    /// <summary>Every achievement by category, earned or not. The panel and Markdown list the earned names.</summary>
    internal sealed class AchievementCodex : Block
    {
        public string Title, NowLabel, LockedLabel, HowLabel, StepsLabel, Hint;
        public string LegendLabel, GoldLabel, SilverLabel, BronzeLabel;
        /// <summary>Browser tools over the codex: overall progress, a search box and a shown-entries switch.</summary>
        public string ProgressLabel, SearchLabel, ShowAllLabel, ShowEarnedLabel, ShowLockedLabel, NoMatchLabel;
        public readonly List<(string Id, string Label)> Categories = new();
        public readonly List<CodexEntry> Entries = new();

        public string TierLabel(BadgeTier tier) => tier switch
        {
            BadgeTier.Legend => LegendLabel,
            BadgeTier.Gold => GoldLabel,
            BadgeTier.Silver => SilverLabel,
            _ => BronzeLabel,
        };

        public string CategoryLabel(string id) => Categories.FirstOrDefault(c => c.Id == id).Label ?? "";

        public IEnumerable<CodexEntry> In(string category) => Entries.Where(e => e.Category == category);

        public Facts ToFacts()
        {
            var facts = new Facts();
            foreach (var (id, label) in Categories)
            {
                var entries = In(id).ToList();
                if (entries.Count == 0) continue;
                var earned = entries.Where(e => e.Best != null).Select(e => e.Now ? e.Name + " (" + NowLabel + ")" : e.Name).ToList();
                facts.Items.Add((label + " " + earned.Count + "/" + entries.Count, earned.Count == 0 ? "-" : string.Join(", ", earned)));
            }
            return facts;
        }
    }

    /// <summary>Individual season titles for players, drawn as small portrait cards.</summary>
    internal sealed class PlayerHonours : Block
    {
        public readonly List<Headline> Titles = new();

        public Facts ToFacts()
        {
            var facts = new Facts();
            foreach (var title in Titles) facts.Items.Add((title.Kicker, title.Title + " · " + title.Text));
            return facts;
        }
    }

    internal sealed record LeaderEntry(string Name, string Value, ArtworkImage Face);

    internal sealed record LeaderList(string Title, List<LeaderEntry> Entries);

    /// <summary>The top three of a few categories side by side. Panel and Markdown get label/value pairs.</summary>
    internal sealed class Leaderboard : Block
    {
        public readonly List<LeaderList> Lists = new();

        public Facts ToFacts()
        {
            var facts = new Facts();
            foreach (var list in Lists)
                for (int i = 0; i < list.Entries.Count; i++)
                    facts.Items.Add((list.Title + " " + (i + 1).ToString(System.Globalization.CultureInfo.InvariantCulture),
                        list.Entries[i].Name + " · " + list.Entries[i].Value));
            return facts;
        }
    }

    internal sealed record Headline(string Kicker, string Title, string Text, ArtworkImage Image);

    /// <summary>The season's top stories as news cards on the cover.</summary>
    internal sealed class Headlines : Block
    {
        public readonly List<Headline> Stories = new();

        public Facts ToFacts()
        {
            var facts = new Facts();
            foreach (var story in Stories) facts.Items.Add((story.Kicker ?? "", story.Title + " — " + story.Text));
            return facts;
        }
    }

    internal enum ChipTone { Strength, Neutral, Weakness }

    /// <param name="Dots">1 to 5: how high the club ranks in the league for this measure.</param>
    internal sealed record ProfileStat(string Metric, string Value, string Rank, ChipTone Tone, int Dots);

    /// <summary>The club against the rest of the league: strengths and weaknesses as chips.</summary>
    internal sealed class TeamProfile : Block
    {
        public string StrengthLabel, NeutralLabel, WeaknessLabel, Summary;
        public readonly List<ProfileStat> Stats = new();

        public string ToneLabel(ChipTone tone) =>
            tone == ChipTone.Strength ? StrengthLabel : tone == ChipTone.Weakness ? WeaknessLabel : NeutralLabel;

        public Facts ToFacts()
        {
            var facts = new Facts();
            foreach (var stat in Stats)
                facts.Items.Add(((ToneLabel(stat.Tone) ?? "") + " · " + stat.Metric, stat.Value + " · " + stat.Rank));
            return facts;
        }
    }
}
