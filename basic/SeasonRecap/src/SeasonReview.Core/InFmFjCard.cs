using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace SeasonReview
{
    /// <summary>fjcard-fm (v1 and scorer-r7 v2): the web 득점 카드's numbers, already formatted by mod-fjcard.js goalModel().
    /// The DLL only draws it (ReportPanel.InFmScorer). Absent parts are null. Parsed by InFmFjStore (GPT-74); drawn by GEMINI-68.</summary>
    internal sealed record FjCard
    {
        [JsonPropertyName("v")] public int V { get; init; }
        [JsonPropertyName("col")] public string Col { get; init; }
        [JsonPropertyName("score")] public FjScore Score { get; init; }
        [JsonPropertyName("who")] public FjWho Who { get; init; }
        [JsonPropertyName("tags")] public List<FjTag> Tags { get; init; }
        [JsonPropertyName("wm")] public int? Wm { get; init; }
        [JsonPropertyName("tiles")] public List<FjTile> Tiles { get; init; }
        [JsonPropertyName("race")] public FjRace Race { get; init; }
        [JsonPropertyName("ast")] public FjAst Ast { get; init; }
        [JsonPropertyName("foot")] public FjFoot Foot { get; init; }
        [JsonPropertyName("rank")] public FjRank Rank { get; init; }
        [JsonPropertyName("h")] public int H { get; init; }
        // v2 is still part of the same FjData envelope. Oldest first, including today.
        [JsonPropertyName("form")] public int[] Form { get; init; }
        [JsonPropertyName("graphs")] public FjGraphs Graphs { get; init; }
        [JsonPropertyName("polish")] public FjPolish Polish { get; init; }
    }

    // Optional R7 v2 presentation. The same goalModel supplies both surfaces.
    internal sealed class FjPolish
    {
        [JsonPropertyName("title")] public string Title { get; init; }
        [JsonPropertyName("detail")] public string Detail { get; init; }
        [JsonPropertyName("formLead")] public string FormLead { get; init; }
        [JsonPropertyName("formGold")] public string FormGold { get; init; }
        [JsonPropertyName("formTail")] public string FormTail { get; init; }
        [JsonPropertyName("fact")] public FjFact Fact { get; init; }
    }

    // Replaces the graph row. Missing numbers stay null, including missing xG.
    internal sealed class FjFact
    {
        [JsonPropertyName("title")] public string Title { get; init; }
        [JsonPropertyName("sub")] public string Sub { get; init; }
        [JsonPropertyName("label")] public string Label { get; init; }
        [JsonPropertyName("value")] public string Value { get; init; }
        [JsonPropertyName("xg")] public string Xg { get; init; }
        [JsonPropertyName("shots")] public string Shots { get; init; }
    }

    internal sealed class FjGraphs
    {
        // Ratings are independent of xG availability. A short sample uses today's measured chips.
        [JsonIgnore] public bool HasRatings => Ratings?.Length is >= 3 and <= 5;
        [JsonIgnore] public bool HasFacts => Shots.HasValue || OnTarget.HasValue || Xg.HasValue || Touches.HasValue || Passes > 0 || KeyPasses.HasValue || Rate is > 0 and <= 10;
        [JsonIgnore] public bool HasHistory => Season?.Length >= 3 || Games?.Count >= 3 || HasRatings;

        [JsonPropertyName("partial")] public bool Partial { get; init; }
        // Cumulative goals, aligned by fixture. The comparison is optional.
        [JsonPropertyName("season")] public int[] Season { get; init; }
        [JsonPropertyName("leader")] public int[] Leader { get; init; }
        [JsonPropertyName("leaderName")] public string LeaderName { get; init; }
        [JsonPropertyName("games")] public List<FjGame> Games { get; init; }
        // Real ratings only, oldest to newest within the last five appearances.
        [JsonPropertyName("ratings")] public double[] Ratings { get; init; }
        // Today's observed totals. The current feed has no individual shot positions.
        [JsonPropertyName("shots")] public int? Shots { get; init; }
        [JsonPropertyName("onTarget")] public int? OnTarget { get; init; }
        [JsonPropertyName("touches")] public int? Touches { get; init; }
        // today-plus-v1 / five-equal-v1 (jacob 12-15 22:32–22:52): pass accuracy, key passes, today's rating
        [JsonPropertyName("passes")] public int? Passes { get; init; }
        [JsonPropertyName("passesOk")] public int? PassesOk { get; init; }
        [JsonPropertyName("keyPasses")] public int? KeyPasses { get; init; }
        [JsonPropertyName("rate")] public double? Rate { get; init; }
        [JsonPropertyName("goals")] public int? Goals { get; init; }
        [JsonPropertyName("xg")] public double? Xg { get; init; }
    }

    internal sealed class FjGame
    {
        [JsonPropertyName("opp")] public string Opp { get; init; }
        // Missing is invalid, never silently converted to zero.
        [JsonPropertyName("xg")] public double Xg { get; init; } = -1;
        [JsonPropertyName("g")] public int G { get; init; } = -1;
    }

    internal sealed class FjScore { [JsonPropertyName("home")] public string Home { get; init; } [JsonPropertyName("away")] public string Away { get; init; } [JsonPropertyName("hs")] public int Hs { get; init; } = -1; [JsonPropertyName("as")] public int As { get; init; } = -1; [JsonPropertyName("min")] public string Min { get; init; } [JsonPropertyName("side")] public string Side { get; init; } [JsonPropertyName("comp")] public string Comp { get; init; } }
    internal sealed class FjWho { [JsonPropertyName("first")] public string First { get; init; } [JsonPropertyName("last")] public string Last { get; init; } [JsonPropertyName("faceKey")] public string FaceKey { get; init; } [JsonPropertyName("pick")] public bool Pick { get; init; } }
    internal sealed class FjTag { [JsonPropertyName("t")] public string T { get; init; } [JsonPropertyName("b")] public bool B { get; init; } }
    internal sealed class FjTile { [JsonPropertyName("label")] public string Label { get; init; } [JsonPropertyName("value")] public string Value { get; init; } [JsonPropertyName("unit")] public string Unit { get; init; } [JsonPropertyName("sub")] public string Sub { get; init; } [JsonPropertyName("hl")] public bool Hl { get; init; } }
    internal sealed class FjRace { [JsonPropertyName("title")] public string Title { get; init; } [JsonPropertyName("rows")] public List<FjRaceRow> Rows { get; init; } }
    internal sealed class FjRaceRow { [JsonPropertyName("rk")] public string Rk { get; init; } [JsonPropertyName("n")] public string N { get; init; } [JsonPropertyName("v")] public int V { get; init; } [JsonPropertyName("pct")] public double Pct { get; init; } [JsonPropertyName("me")] public bool Me { get; init; } }
    /// <summary>A text run: B = big bold number, Y = yellow, Up = green.</summary>
    internal sealed class FjSeg { [JsonPropertyName("t")] public string T { get; init; } [JsonPropertyName("b")] public int B { get; init; } [JsonPropertyName("y")] public int Y { get; init; } [JsonPropertyName("up")] public int Up { get; init; } }
    internal sealed class FjAst { [JsonPropertyName("name")] public string Name { get; init; } [JsonPropertyName("today")] public string Today { get; init; } [JsonPropertyName("line")] public List<FjSeg> Line { get; init; } }
    internal sealed class FjMs { [JsonPropertyName("hit")] public bool Hit { get; init; } [JsonPropertyName("label")] public string Label { get; init; } [JsonPropertyName("t")] public string T { get; init; } [JsonPropertyName("n")] public int? N { get; init; } [JsonPropertyName("pct")] public double Pct { get; init; } }
    internal sealed class FjFoot { [JsonPropertyName("ms")] public FjMs Ms { get; init; } [JsonPropertyName("today")] public List<List<FjSeg>> Today { get; init; } }
    internal sealed class FjCupFact
    {
        [JsonPropertyName("label")] public string Label { get; init; }
        [JsonPropertyName("value")] public string Value { get; init; }
    }

    internal sealed class FjRank
    {
        [JsonPropertyName("n")] public int N { get; init; }
        [JsonPropertyName("g")] public List<FjRankRow> G { get; init; }
        [JsonPropertyName("a")] public List<FjRankRow> A { get; init; }
        [JsonPropertyName("league")] public string League { get; init; }
        [JsonPropertyName("cup")] public bool Cup { get; init; }

        [JsonPropertyName("competition")] public string Competition { get; init; }
        [JsonPropertyName("facts")] public List<FjCupFact> Facts { get; init; }

        // Compare whole names, never prefixes. In particular EFL Cup and FA Cup are distinct.
        internal static string CompetitionKey(string name)
        {
            string key = string.Concat((name ?? "").Split((char[])null, System.StringSplitOptions.RemoveEmptyEntries)).ToUpperInvariant();
            if (key.StartsWith("UEFA", System.StringComparison.Ordinal)) key = key[4..];
            return key switch {
                "EFLCUP" or "EFL컵" or "CARABAOCUP" or "카라바오컵" => "EFL컵",
                "FACUP" or "FA컵" => "FA컵",
                "CHAMPIONSHIP" or "EFLCHAMPIONSHIP" or "SKYBETCHAMPIONSHIP" or
                "잉글랜드챔피언십" or "챔피언쉽" or "잉글랜드챔피언쉽" or "EFL챔피언십" or
                "스카이벳챔피언십" or "스카이벳챔피언쉽" => "챔피언십",
                "PREMIERLEAGUE" or "ENGLISHPREMIERLEAGUE" or "프리미어리그" or "잉글랜드프리미어리그" => "EPL",
                "EFLLEAGUEONE" or "LEAGUEONE" or "SKYBETLEAGUEONE" or "EFL리그원" => "리그원",
                "EFLLEAGUETWO" or "LEAGUETWO" or "SKYBETLEAGUETWO" or "EFL리그투" => "리그투",
                _ => key
            };
        }

        internal static string ShortCompetition(string name)
        {
            string key = CompetitionKey(name);
            if (key == "") return null;
            if (key is "챔피언십" or "EPL") return key;
            if (key is "리그원" or "리그투") return "리그 " + key[^1];
            name = name.Trim();
            if (name.StartsWith("UEFA", System.StringComparison.OrdinalIgnoreCase)) name = name[4..].TrimStart();
            return name.Length > 14 ? name[..13] + "…" : name;
        }

        // Older senders marked their *league* table Cup=true during cups. Require the new
        // scope field and a matching score tab before any such rows can be displayed.
        public bool MatchesCompetition(string matchComp) => Cup && !string.IsNullOrWhiteSpace(Competition) &&
            CompetitionKey(Competition) == CompetitionKey(matchComp) && CompetitionKey(Competition) != CompetitionKey(League);

        public bool HasCupBoard(string matchComp) => G?.Count > 0 && MatchesCompetition(matchComp);

        public bool IsCup(string matchComp)
        {
            if (Cup) return true;
            string key = CompetitionKey(matchComp);
            if (key is "" or "리그" or "경기" or "LEAGUE") return false;
            return IsCupKey(key) || (!string.IsNullOrWhiteSpace(League) && key != CompetitionKey(League));
        }

        internal static bool IsCupKey(string key) =>
                key.Contains("컵") || key.Contains("CUP") || key.Contains("TROPHY") || key.Contains("트로피") ||
                key.Contains("CHAMPIONSLEAGUE") || key.Contains("챔피언스") || key.Contains("EUROPA") ||
                key.Contains("유로파") || key.Contains("컨퍼런스") || key.Contains("CONFERENCELEAGUE") ||
                key.Contains("실드") || key.Contains("SHIELD") || key.Contains("플레이오프") || key.Contains("PLAYOFF") ||
                key.Contains("PLAY-OFF") || key.Contains("FRIENDLY") || key.Contains("친선");

        // This is the league snapshot, never the team leader or an unranked season substitute.
        // A dash row can carry an entirely different total. Do not use it for a gap.
        internal static int PositionOf(FjRankRow row)
        {
            string r = row?.Rk;
            if (string.IsNullOrEmpty(r)) return 0;
            if (r[0] == '=') r = r[1..];
            // lrank-v1b (Fable c44 FIX-1): a whole-league place (lb, from league-base.json) can be past 30
            int max = row.Lb == 1 ? 999 : 30;
            return r.Length is > 0 and <= 3 && r[0] != '0' &&
                int.TryParse(r, System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out int n)
                && n >= 1 && n <= max ? n : 0;
        }

        internal FjRankRow LeagueScorer(string comp)
        {
            if (G == null || G.Count == 0 || IsCup(comp) || CompetitionKey(comp) is "" or "경기" ||
                (!string.IsNullOrWhiteSpace(Competition) && CompetitionKey(Competition) != CompetitionKey(comp))) return null;
            FjRankRow mine = null;
            foreach (var row in G)
            {
                if (row?.Me != true) continue;
                if (mine != null || row.Lb == 1 || row.V < 3 || string.IsNullOrWhiteSpace(row.N) || PositionOf(row) == 0) return null;
                mine = row;
            }
            var first = G[0];
            if (mine == null || PositionOf(first) != 1 || string.IsNullOrWhiteSpace(first.N) ||
                first.V < mine.V || (first.V == mine.V) != (PositionOf(mine) == 1)) return null;
            return mine;
        }

        // Exact aliases only. Unknown names may fit as-is, but never invent a code from a prefix.
        public static string ClubCode(string team)
        {
            var name = (team ?? "").Trim();
            var key = name.ToUpperInvariant().Replace(" ", "").Replace(".", "");
            if (key.Length == 3 && key[0] is >= 'A' and <= 'Z' && key[1] is >= 'A' and <= 'Z' &&
                key[2] is >= 'A' and <= 'Z') return key;
            if (key.EndsWith("FC", System.StringComparison.Ordinal)) key = key[..^2];
            if (key.EndsWith("앨비언", System.StringComparison.Ordinal) || key.EndsWith("알비온", System.StringComparison.Ordinal))
                key = key[..^3];
            return key switch {
                "BIR" or "WBA" or "QPR" => key,
                "BIRMINGHAM" or "BIRMINGHAMCITY" or "버밍엄" or "버밍엄시티" or "버밍햄" or "버밍햄시티" => "BIR",
                "WESTBROM" or "WESTBROMWICH" or "WESTBROMWICHALBION" or
                    "웨스트브롬" or "웨스트브롬위치" or "웨스트브로미치" => "WBA",
                "QUEENSPARKRANGERS" or "퀸즈파크레인저스" or "퀸스파크레인저스" => "QPR",
                _ => name.Length <= 4 ? name : ""
            };
        }
    }
    internal sealed class FjRankRow { [JsonPropertyName("rk")] public string Rk { get; init; } [JsonPropertyName("n")] public string N { get; init; } [JsonPropertyName("team")] public string Team { get; init; } [JsonPropertyName("v")] public int V { get; init; } = -1; [JsonPropertyName("me")] public bool Me { get; init; } [JsonPropertyName("as")] public bool As { get; init; } [JsonPropertyName("up")] public int Up { get; init; } [JsonPropertyName("lb")] public int Lb { get; init; } }
}
