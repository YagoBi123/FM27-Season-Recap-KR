using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;

namespace SeasonReview
{
    // Only these two constants are needed from the rest of the game-independent core.
    static class SeasonSpec { public const string Team = "GameCurrentManagerClubTeam"; }
    static class MyTactic { public const int Slots = 11; }
    static class Cases
    {
        static void Check(bool pass, string what) { if (!pass) throw new Exception(what); }
        static async Task Main()
        {
            string dir = Path.Combine(AppContext.BaseDirectory, Guid.NewGuid().ToString("N"));
            Directory.CreateDirectory(dir);
            string flag = Path.Combine(dir, "ef-pi.flag");
            string report = Path.Combine(dir, "ef-pi-probe.txt");
            DateTime day = new DateTime(2030, 3, 8);
            PiProbe.Configure(dir);
            PiProbe.Owner("A", "club");
            Check(PiProbe.Take(day) == null && PiProbe.Json == "{\"ok\":false,\"why\":\"off\"}", "disabled");
            File.WriteAllText(flag, "");
            var seen = new HashSet<(int, bool, int)>();
            for (int p = 0; p < 4; p++)
            {
                var read = PiProbe.Take(day);
                Check(read.Index == p && PiProbe.Take(day) == null, "one job");
                read.Clock.Start();
                var raw = new GameRecord();
                raw.Values["CurrentGameDate"] = "2030-03-08";
                var query = PiProbe.Build(p);
                Check(query.Lists[0].Item.CaptureHuman, "manager context");
                foreach (var team in query.Lists.Skip(1))
                {
                    var t = new GameRecord();
                    raw.Lists[team.Key] = new() { t };
                    var ctx = team.Item.Contexts;
                    Check(team.Path == SeasonSpec.Team && (bool)ctx["Boolean"] && ctx["human"] == Spec.Human
                        && ctx["team"] == Spec.Self && team.Item.Lists.Count == 12, "D team");
                    foreach (var tactic in team.Item.Lists)
                    {
                        var item = tactic.Item;
                        int i = (int)item.Contexts["TeamSelectionIndex"], g = (int)item.Contexts["PlayerInstructionGroupID"];
                        bool ip = (bool)item.Contexts["InPossession"];
                        Check(i >= 0 && i < 11 && g >= 0 && g < 48 && seen.Add((i,ip,g)), "context");
                        Check(item.OwnerTeamContext && tactic.Path == "Tactic" && item.Values.Contains("PlayerInstructionGroupIsLocked")
                            && item.Values.Contains("SelectedPlayerInstruction") && item.Values.Contains("PlayerInstructionGroupOptions"), "values");
                        var row = new GameRecord();
                        t.Lists[tactic.Key] = new() { row };
                        if (item.Values.Contains("PlayerFromTeamSelectionIndex.TacticsRoleName"))
                            row.Values["PlayerFromTeamSelectionIndex.TacticsRoleName"] = ip ? "공격수" : "수비수";
                        if (i != 10) continue;
                        row.Values["PlayerInstructionGroupIsLocked"] = g == 3 ? "unknown" : ip ? "True" : "0";
                        row.Values["SelectedPlayerInstruction.PropertyValue"] = "raw\tline\nvalue";
                        row.Values["PlayerInstructionGroupOptions"] = new string('x', 200);
                    }
                }
                await PiProbe.Finish(read, raw);
                if (p < 3) Check(!File.Exists(report) && PiProbe.Json.Contains("notyet"), "no partial");
            }
            Check(seen.Count == 1056 && PiProbe.Take(day.AddHours(9)) == null, "four reads / one day");
            var lines = File.ReadAllLines(report);
            Check(lines.Count(x => x.StartsWith("# read=") && x.Contains(" wallMs=")) == 4, "time");
            var rows = lines.Where(x => x.StartsWith("10\t")).Select(x => x.Split('\t')).ToArray();
            Check(rows.Length == 96 && rows.All(x => x.Length == 7 && x[3] == (x[1] == "ip" ? "공격수" : "수비수")
                && x[5] == "raw line value" && x[6].Length == 120), "role and raw data");
            using var json = JsonDocument.Parse(PiProbe.Json);
            var root = json.RootElement;
            var slot = root.GetProperty("slots")[10];
            Check(root.GetProperty("ok").GetBoolean() && slot.GetProperty("i").GetInt32() == 10
                && slot.GetProperty("ip").GetProperty("47").GetBoolean() && !slot.GetProperty("oop").GetProperty("47").GetBoolean()
                && !slot.GetProperty("ip").TryGetProperty("3", out _) && !root.GetProperty("slots")[0].GetProperty("ip").EnumerateObject().Any(), "sparse booleans");
            File.Delete(flag);
            Check(PiProbe.Json.Contains("off"), "off after success");
            File.WriteAllText(flag, "");
            Check(PiProbe.Take(day) == null, "flag toggling");
            var next = PiProbe.Take(day.AddDays(1));
            PiProbe.Cancel(next);
            Check(PiProbe.Take(day.AddDays(1)) == null, "cancel");
            var match = new GameRecord();
            match.Values["IsDuringMatch"] = "True";
            await PiProbe.Finish(PiProbe.Take(day.AddDays(2)), match);
            Check(PiProbe.Take(day.AddDays(2)) == null && PiProbe.Json.Contains("notyet"), "match");
            var stale = PiProbe.Take(day.AddDays(3));
            PiProbe.Owner("B", "club");
            await PiProbe.Finish(stale, new GameRecord());
            Check(PiProbe.Take(day.AddDays(3)).Index == 0, "owner");
            File.Delete(flag);
            File.Delete(report);
            Directory.Delete(dir);
            Console.WriteLine("EF-2 PASS | 1056 contexts, 4 parts, off/day/owner/match/cancel gates, 96 TSV rows, sparse IP/OOP booleans");
        }
    }
}
