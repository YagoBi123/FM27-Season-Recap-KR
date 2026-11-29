using System.Collections.Generic;

namespace SeasonReview
{
    // v2.8: the season "wrapped" deck, the jinx report, the manager type card and the
    // FUT-style player cards.

    /// <param name="Theme">Colour theme of the slide: blue, green, gold, red, purple, teal, pink or navy.</param>
    internal sealed record WrapSlide(string Kicker, string Big, string Title, string Sub, string Theme, ArtworkImage Image = null);

    /// <summary>The season told one slide at a time, ending with a summary card to share.</summary>
    internal sealed class WrappedDeck : Block
    {
        public string Title, Hint, PrevLabel, NextLabel, SummaryTitle, Footer;
        public readonly List<WrapSlide> Slides = new();
        public readonly List<(string Label, string Value)> Summary = new();
        public readonly List<string> Tags = new();
    }

    /// <param name="Tone">1 a lucky charm, -1 a jinx, 0 neither.</param>
    internal sealed record JinxRow(string Label, int Played, int Won, int Drawn, int Lost, double PointsPerGame, int Tone, string Verdict);

    /// <summary>Results by weekday and by situation (after a cup tie, after a break, …), with the clearest jinxes.</summary>
    internal sealed class JinxReport : Block
    {
        public string DaysTitle, SituationsTitle, FindingsTitle, Note, AverageLabel;
        public double Average;
        public readonly List<JinxRow> Days = new();
        public readonly List<JinxRow> Situations = new();
        public readonly List<string> Findings = new();
    }

    /// <param name="Share">0..1 towards the left pole.</param>
    internal sealed record TypeAxis(string LeftLabel, string RightLabel, double Share, bool Left, string Why);

    /// <summary>The manager as a four-letter type from squad use, youth, spending and play.</summary>
    internal sealed class ManagerTypeCard : Block
    {
        public string Kicker, Code, Name, Text, HistoryTitle, Note;
        public readonly List<TypeAxis> Axes = new();
        public readonly List<(string Season, string Code, string Name)> History = new();
    }

    internal sealed record FutStat(string Label, int Value);

    /// <param name="Tier">0 bronze, 1 silver, 2 gold, 3 rare gold, 4 elite.</param>
    /// <param name="Kind">normal, mvp, tots, boot or future (the special card designs).</param>
    internal sealed record FutCard(string Name, string Position, int Overall, int Tier, string Kind, string KindLabel,
        List<FutStat> Stats, ArtworkImage Portrait, int Line, int? Delta, string Line1, string Line2);

    /// <summary>The season MVP card and the team of the season as cards on a pitch.</summary>
    internal sealed class FutSquad : Block
    {
        public string MvpTitle, TotsTitle, Formation, SeasonLabel, SaveMvpLabel, SaveTotsLabel, ClubName, MineLabel;
        public FutCard Mvp;
        /// <summary>Team of the season by line, goalkeeper first (the first of <see cref="Shapes"/>).</summary>
        public readonly List<List<FutCard>> Lines = new();
        /// <summary>The same team in other formations; the first is the default (the manager's own when known).</summary>
        public readonly List<FutShape> Shapes = new();
    }

    internal sealed class FutShape
    {
        public string Formation;
        public bool Mine;
        public List<List<FutCard>> Lines = new();
        /// <summary>Side of the pitch of each card (-2 left ... 2 right), line by line; null = centred.</summary>
        public int[][] Sides;
    }

    /// <summary>Every card of the season, best first.</summary>
    internal sealed class FutBinder : Block
    {
        public string Summary, SeasonLabel, Note;
        public readonly List<string> TierNames = new();
        public readonly List<FutCard> Cards = new();
    }

    /// <summary>Cards that went up or down most since last season.</summary>
    internal sealed class FutMovers : Block
    {
        public string UpTitle, DownTitle;
        public readonly List<(FutCard Card, int Before)> Up = new(), Down = new();
    }

    /// <param name="Values">Card score per season (oldest first, this season last); null when the player was not there.</param>
    internal sealed record TrendRow(string Name, string Position, int Tier, string Kind, ArtworkImage Portrait, List<int?> Values);

    /// <summary>Each player's card score season by season: the "card value chart".</summary>
    internal sealed class FutTrend : Block
    {
        public string Note;
        public readonly List<string> Seasons = new();
        public readonly List<TrendRow> Rows = new();
    }

    internal sealed record TotsPlayer(string Position, string Name, int Overall, string Kind, bool Current);

    /// <summary>The team of the season of every recorded season, and its regulars.</summary>
    internal sealed class TotsHall : Block
    {
        public string Note, RegularsTitle;
        public readonly List<(string Season, List<TotsPlayer> Players)> Seasons = new();
        public readonly List<(string Name, int Count)> Regulars = new();
    }

    /// <summary>The season MVP card in a pack to open (browser), FIFA style.</summary>
    internal sealed class FutPack : Block
    {
        public string Title, Hint, SkipLabel, PanelNote, Season;
        public FutCard Card;
    }

    /// <param name="Kind">wrapped or pack.</param>
    internal sealed record CoverSpot(string Icon, string Title, string Sub, string Target, string Kind);

    internal sealed record ConquestEntry(string Team, int Played, int Won, int Drawn, int Lost, ArtworkImage Logo);

    /// <summary>Every opponent of the recorded seasons: beaten ones in colour, the rest as silhouettes.</summary>
    internal sealed class ConquestDex : Block
    {
        public string Summary, Note, NemesisLabel;
        public int Conquered;
        public readonly List<ConquestEntry> Entries = new();
    }

    internal sealed record Exhibit(string Icon, string Title, string Value, string Caption);

    /// <summary>The season's low points as a museum parody.</summary>
    internal sealed class BlackMuseum : Block
    {
        public string Intro, Note;
        public readonly List<Exhibit> Exhibits = new();
    }

    /// <param name="Level">0 storm … 4 sunny.</param>
    internal sealed record WeatherMonth(string Month, string Icon, string Label, string Temperature, string Record, int Level);

    /// <summary>The season as a weather report: one forecast per month.</summary>
    internal sealed class SeasonWeather : Block
    {
        public string Headline, Note;
        public readonly List<WeatherMonth> Months = new();
    }
}
