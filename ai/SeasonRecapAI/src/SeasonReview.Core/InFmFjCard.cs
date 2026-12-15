using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace SeasonReview
{
    /// <summary>fjcard-fm (v1 and scorer-r7 v2): the web 득점 카드's numbers, already formatted by mod-fjcard.js goalModel().
    /// The DLL only draws it (ReportPanel.InFmScorer). Absent parts are null. Parsed by InFmFjStore (GPT-74); drawn by GEMINI-68.</summary>
    internal sealed class FjCard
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
    }

    internal sealed class FjGraphs
    {
        // Cumulative goals, aligned by fixture. The comparison is optional.
        [JsonPropertyName("season")] public int[] Season { get; init; }
        [JsonPropertyName("leader")] public int[] Leader { get; init; }
        [JsonPropertyName("leaderName")] public string LeaderName { get; init; }
        [JsonPropertyName("games")] public List<FjGame> Games { get; init; }
        // Today's observed totals. The current feed has no individual shot positions.
        [JsonPropertyName("shots")] public int? Shots { get; init; }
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

    internal sealed class FjScore { [JsonPropertyName("home")] public string Home { get; init; } [JsonPropertyName("away")] public string Away { get; init; } [JsonPropertyName("hs")] public int Hs { get; init; } [JsonPropertyName("as")] public int As { get; init; } [JsonPropertyName("min")] public string Min { get; init; } [JsonPropertyName("side")] public string Side { get; init; } [JsonPropertyName("comp")] public string Comp { get; init; } }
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
    internal sealed class FjRank { [JsonPropertyName("n")] public int N { get; init; } [JsonPropertyName("g")] public List<FjRankRow> G { get; init; } [JsonPropertyName("a")] public List<FjRankRow> A { get; init; } }
    internal sealed class FjRankRow { [JsonPropertyName("rk")] public string Rk { get; init; } [JsonPropertyName("n")] public string N { get; init; } [JsonPropertyName("team")] public string Team { get; init; } [JsonPropertyName("v")] public int V { get; init; } [JsonPropertyName("me")] public bool Me { get; init; } [JsonPropertyName("as")] public bool As { get; init; } [JsonPropertyName("up")] public int Up { get; init; } }
}
