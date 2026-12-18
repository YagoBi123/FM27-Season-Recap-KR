using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>
    /// Describes what to read from one game object: plain values by property path, and lists
    /// whose items are read with a nested spec. Paths are dot-separated property names relative
    /// to the object (e.g. "Club.Name").
    /// </summary>
    internal sealed class Spec
    {
        public readonly List<string> Values = new();
        public readonly List<ListSpec> Lists = new();
        public bool AwardHistory;
        public bool AwardEntry { get; init; }
        public bool ClubArtworkId, FixtureFinal, SeasonHonours;
        public bool FixtureLineup, MatchPlayer, TransferArtwork, CompetitionHistoryEntry;
        public bool PlayerInjuryHistory;
        /// <summary>v5.15: each item gets the owning team as its "team" and "human" contexts (the squad and training
        /// screens pass them for a player's training, morale and home-grown values). Only used under our own team.</summary>
        public bool OwnerTeamContext;
        /// <summary>EF-3: on Match keep the match as context, then on HomeTeam / AwayTeam use it as the source
        /// with the resolved side as its team. Only the timeline spec opts in.</summary>
        public bool MatchTeamContext;
        /// <summary>v5.15: this object is the human manager; the reader keeps it for the "human" context
        /// (<see cref="Human"/>, and the OwnerTeamContext items).</summary>
        public bool CaptureHuman;
        /// <summary>v5.15 (test): keep each item's own value for a later write (the focus dropdown rows).</summary>
        public bool KeepPayload;
        public string PlayerPath;
        public string CompetitionIdPath;
        public int SeasonYear;
        /// <summary>How many frames an unanswered value is waited for (0 = the reader's default). Small for the match tick.</summary>
        public int RequestFrames;
        // The short match reads consume exact scalar paths plus Stats.* only. Preserve
        // general record expansion for all other plans, including the full live read.
        public bool ShortMatchRead { get; init; }
        // LiveMatch.Build consumes its global Match branches synchronously. LastFixture
        // and other game-rooted objects have independent lifetimes and never borrow.
        internal bool TemporaryMatchGlobals { get; init; }

        /// <summary>
        /// Context values some properties need (e.g. "YearIndex" for a fixture list). They are
        /// supplied next to the object, the way the game's own screens do it. A value is an int,
        /// a bool, or <see cref="Self"/> for the object itself (e.g. the "team" context).
        /// </summary>
        public readonly Dictionary<string, object> Contexts = new();

        public static readonly object Self = new object();
        /// <summary>v5.15: the human manager read earlier with <see cref="CaptureHuman"/> (the object itself when not read yet).</summary>
        public static readonly object Human = new object();

        public Spec Context(string name, object value) { Contexts[name] = value; return this; }

        public Spec Value(params string[] paths) { Values.AddRange(paths); return this; }

        /// <summary>Reads a list; each item is read with <paramref name="item"/>. A single
        /// object (not a collection) is treated as a list of one.</summary>
        public Spec List(string path, Spec item, int maxItems = 200, string key = null)
        {
            Lists.Add(new ListSpec { Path = path, Key = key ?? path, Item = item, MaxItems = maxItems });
            return this;
        }

        /// <summary>Reads one referenced object with its own spec (and contexts).</summary>
        public Spec Object(string path, Spec item, string key = null) => List(path, item, 1, key);

        /// <summary>world-v1: items skip .. skip+take-1 of a list (see <see cref="ListSpec.Skip"/>).</summary>
        public Spec Chunk(string path, Spec item, int skip, int take, string key = null)
        {
            Lists.Add(new ListSpec { Path = path, Key = key ?? path, Item = item, MaxItems = take, Skip = skip < 0 ? 0 : skip });
            return this;
        }

        /// <summary>
        /// Objects the game keeps beside "game" at the top of its tree while they exist (the running "Match").
        /// Path = the node's name; read like one list item (with the item spec's contexts) into the list named Key.
        /// </summary>
        public readonly List<ListSpec> Globals = new();
        public Spec Global(string name, Spec item, string key) { Globals.Add(new ListSpec { Path = name, Key = key, Item = item, MaxItems = 1 }); return this; }
    }

    internal sealed class ListSpec
    {
        public string Path;
        public string Key; // name of the result list; lets one path be read with several contexts
        public Spec Item;
        public int MaxItems;
        /// <summary>world-v1 (전체 선수 훑기): items to pass over before reading (a later chunk of the same list). The list's whole
        /// size is kept in the parent record as "#n:" + Key, so a chunked read knows when it reached the end.</summary>
        public int Skip;
    }

    /// <summary>What came back: null for a value the game did not answer.</summary>
    internal sealed class GameRecord
    {
        public readonly Dictionary<string, string> Values = new();
        public readonly Dictionary<string, List<GameRecord>> Lists = new();
        public bool IsAwardDefinition { get; init; }
        internal bool BorrowedMatchRow { get; init; }

        /// <summary>Diagnostic notes per list path (runtime type, item count, problems).</summary>
        public readonly Dictionary<string, string> ListNotes = new();

        public string Get(string path) => Values.TryGetValue(path, out var v) ? v : null;

        internal GameRecord FirstItem(string path) =>
            Lists.TryGetValue(path, out var rows) && rows != null && rows.Count != 0 ? rows[0] : null;

        public List<GameRecord> Items(string path) =>
            Lists.TryGetValue(path, out var l) ? l : new List<GameRecord>();
    }
}
