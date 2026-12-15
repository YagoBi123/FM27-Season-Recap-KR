using System;
using System.Linq;
using System.Text.Json;
using SeasonReview;

internal static class EF1Test
{
    static void Expect(bool ok, string label) { if (!ok) throw new Exception(label); }

    public static void Main()
    {
        const string cx = "TacticComplexity.", nested = "TacticalEffectiveness.TacticalUnderstanding.TacticalComplexity.",
            comp = "TacticalEffectiveness.TacticalUnderstanding.TacticalComprehension.";
        var spec = MyTactic.Build().Lists.Single(x => x.Key == MyTactic.Teams[0]).Item.Lists.Single(x => x.Key == MyTactic.Holders[0]).Item;
        Expect(spec.Contexts["human"] == Spec.Human, "human");
        foreach (var end in new[] { ".MaxValue", ".MinValue" })
        {
            foreach (var prefix in new[] { cx, nested })
                foreach (var name in new[] { "OverallEffectiveness", "TeamInstructionComplexity", "PlayerInstructionComplexity", "OppositionInstructionComplexity" })
                    Expect(spec.Values.Count(s => s == prefix + name + end) == 1, prefix + name + end);
            foreach (var name in new[] { "OverallEffectiveness", "Attributes", "MatchExposure" })
                Expect(spec.Values.Count(s => s == comp + name + end) == 1, comp + name + end);
        }
        var root = new GameRecord(); var team = new GameRecord(); var t = new GameRecord();
        root.Lists["TacIpD"] = new() { team };
        team.Lists["TacD"] = new() { t };
        root.Values["CurrentGameDate"] = "2030-03-04";
        var v = t.Values;
        v["Name"] = "Test";
        JsonElement Read() => JsonSerializer.Deserialize<JsonElement>(MyTactic.BuildJson(root, out _));
        v[cx + "OverallEffectiveness.MaxValue"] = "-1";
        var empty = Read();
        Expect(!empty.TryGetProperty("fam", out _) && !empty.TryGetProperty("intensity", out _), "empty fields hidden");
        v[nested + "OverallEffectiveness.MinValue"] = "70.7";
        v[cx + "TeamInstructionComplexity.MaxValue"] = "0";
        v[nested + "TeamInstructionComplexity.MaxValue"] = "20";
        v[nested + "PlayerInstructionComplexity.MinValue"] = "96";
        v[cx + "OppositionInstructionComplexity.MinValue"] = "100";
        v[comp + "OverallEffectiveness.MaxValue"] = "82";
        v[comp + "Attributes.MaxValue"] = "101";
        v[comp + "MatchExposure.MinValue"] = "50";
        v["TacticalIntensity"] = "A\r\n" + new string('x', 60);
        var data = Read();
        var complexity = data.GetProperty("fam").GetProperty("cx");
        var comprehension = data.GetProperty("fam").GetProperty("comp");
        Expect(complexity.GetProperty("overall").GetInt32() == 71 && complexity.GetProperty("team").GetInt32() == 0 &&
            complexity.GetProperty("player").GetInt32() == 96 && complexity.GetProperty("opp").GetInt32() == 100, "direct and nested percentages");
        Expect(comprehension.GetProperty("overall").GetInt32() == 82 && comprehension.GetProperty("exposure").GetInt32() == 50 &&
            !comprehension.TryGetProperty("attrs", out _), "comprehension bounds");
        Expect(data.GetProperty("intensity").GetProperty("raw").GetString() == v["TacticalIntensity"][..40], "raw cap");
        Expect(data.GetProperty("at").GetString() == "2030-03-04" && data.GetProperty("readAt").GetDateTime().Kind == DateTimeKind.Utc, "game day and UTC");
        Expect(!data.GetProperty("raw").TryGetProperty("TacD:" + cx + "OverallEffectiveness.MaxValue", out _), "no duplicate raw scores");
        var log = MyTactic.DetailLog(root);
        Expect(log.Length <= 900 && !log.Contains('\n') && !log.Contains('\r') && log.Contains("nested.overall=-/70.7") && log.Contains("comp.attrs=101/-"), "one-line raw log");
        Console.WriteLine("EF-1 PASS: human + 22 paths, direct/nested, bounds, omission, intensity, UTC, single-line log.");
    }
}
