using System;
using System.Linq;
using System.Text.Json;

namespace SeasonReview
{
    // Compile with SeasonReview.Core/*.cs as a console test. Uses no game assemblies or real flags.
    internal static class TacticTimelineTest
    {
        static int checks;
        static void Check(bool ok, string name)
        {
            if (!ok) throw new Exception(name);
            checks++;
        }
        static GameRecord Add(GameRecord r, string k)
        {
            var child = new GameRecord();
            r.Lists[k] = new() { child };
            return child;
        }
        static GameRecord Data(int n, bool team = false)
        {
            var r = new GameRecord();
            var view = Add(r, "View");
            var us = Add(team ? r : view, "Us");
            var ip = Add(us, "IP");
            ip.Values["FormationName"] = n == 0 ? "4-4-2" : "3-5-2";
            ip.Values["MentalityString"] = n == 0 ? "일반형" : "공격형";
            ip.Values["CurrentTacticSlotName.PropertyValue"] = n == 0 ? "첫째" : "둘째";
            ip.Values["Tempo"] = n.ToString();
            Add(us, "OOP").Values["FormationName"] = n == 0 ? "4-5-1" : "5-4-1";
            var them = Add(view, "Them");
            var their = Add(them, "IP");
            their.Values["Mentality"] = "PRIVATE" + n;
            their.Values["Tempo"] = "PRIVATE" + n;
            their.Values["FormationName"] = n == 0 ? "4-3-3" : "3-4-3";
            Add(them, "OOP").Values["FormationName"] = their.Values["FormationName"];
            return r;
        }
        static GameRecord Match(string day, string time)
        {
            var r = new GameRecord();
            r.Values[SeasonSpec.Team + ".Name"] = "Home";
            var m = Add(r, SeasonSpec.MatchView);
            m.Values["HomeTeam.Name"] = "Home";
            m.Values["AwayTeam.Name"] = "Away";
            m.Values["FixtureDate"] = day;
            m.Values["MatchTime"] = time;
            m.Values["IsLiveMatch"] = "True";
            return r;
        }
        static void Route(TacticTimeline timeline, bool fallback)
        {
            var s = timeline.Build();
            var v = s.Globals.Single().Item;
            var them = v.Lists.Single(x => x.Key == "Them");
            Check(them.Path == (timeline.Home ? "AwayTeam" : "HomeTeam"), "opponent side");
            Check(them.Item.Lists.Count == 2 && them.Item.Lists.All(x => x.Path == "Tactic"
                && x.Item.Values.SequenceEqual(new[] { "FormationName" }) && x.Item.Lists.Count == 0),
                "shape only for opponent");
            var us = (fallback ? s : v).Lists.Single(x => x.Key == "Us");
            Check(fallback ? us.Path == SeasonSpec.Team && us.Item.Contexts["team"] == Spec.Self
                : v.MatchTeamContext && us.Item.MatchTeamContext && (bool)us.Item.Contexts["isHomeTeam"] == timeline.Home, "team context");
            var ip = us.Item.Lists.Single(x => x.Key == "IP").Item;
            Check(MyTactic.Instructions.All(ip.Values.Contains) && ip.Lists.Count == 0, "own instructions only, no players");
        }
        public static void Main()
        {
            Check(TacticTimeline.Minute("44:59") == 45 && TacticTimeline.Minute("45+2") == 47 &&
                TacticTimeline.Minute("90 + 5") == 95 && TacticTimeline.Minute("?") == null, "match minute");
            var a = new TacticTimeline("a", true);
            Route(a, false);
            Check(a.Take(Data(0), 1) == 0 && a.Via == "A" && a.Take(Data(0), 2) == 0, "baseline");
            Check(a.Take(Data(1), 3) == 6 && a.Entries.Count(x => x.kind == "opshape") == 1
                && a.Entries.All(x => x.min == 3) && !JsonSerializer.Serialize(a.Entries).Contains("PRIVATE"), "changes + privacy");
            Check(a.Entries.Any(x => x.from == "Tempo:0" && x.to == "Tempo:1") &&
                a.Entries.Any(x => x.to == "공 없을 때 5-4-1"), "instruction and OOP");
            Check(a.Take(null, 4) == 0 && a.Take(Data(0), 5) == 0 && a.Via == "A", "no false changes across missing data");
            for (int i = 1; i < 55; ++i) a.Take(Data(i), 5 + i);
            Check(a.Entries.Length == 40 && a.Entries.Last().min == 59, "latest 40");
            a.Started(13);
            Check(!a.Due(30012) && a.Due(30013), "30 real seconds");
            a.Timed(25.01); a.Timed(25);
            Check(!a.Stopped, "strictly above 25");
            a.Timed(26);
            Check(a.Stopped && !a.Due(long.MaxValue), "second slow read stops this match");
            var b = new TacticTimeline("b", false);
            Route(b, false);
            b.Take(new GameRecord(), 1);
            Route(b, true);
            Check(!b.Stopped && b.Way == "B" && b.Take(Data(0, true), 2) == 0 && b.Via == "B", "fallback");
            const string day = "2026-12-15";
            LiveMatch.TimelineFlag = null;
            Check(!LiveMatch.Build(Match(day, "15:12")).Contains("tacTl") && LiveMatch.DueTimeline(out _) == null, "default off");
            LiveMatch.TimelineFlag = typeof(TacticTimelineTest).Assembly.Location; // local test file exists
            Check(LiveMatch.Build(Match(day, "15:12")).Contains("\"tacTl\":[]"), "armed");
            LiveMatch.Tick(Match(day, "17:44"));
            var t = LiveMatch.DueTimeline(out int minute);
            Check(t != null && minute == 18, "uses last tick");
            LiveMatch.ApplyTimeline(t, Data(0), minute);
            LiveMatch.ApplyTimeline(t, Data(1), minute);
            using var live = JsonDocument.Parse(LiveHub.MatchPart);
            var tl = live.RootElement.GetProperty("liveMatch").GetProperty("match").GetProperty("tacTl");
            Check(tl.GetArrayLength() == 6 && tl[0].GetProperty("min").GetInt32() == 18, "live HTTP snapshot");
            var prior = LiveMatch.DetailOf(Match(day,"90:00").Items(SeasonSpec.MatchView).First(), "Home");
            Check(LiveMatch.FinishedTimeline(prior)?.Length == 6, "same last fixture");
            LiveMatch.Build(Match("2026-12-16", "00:01"));
            Check(LiveMatch.FinishedTimeline(prior) == null && LiveMatch.ApplyTimeline(t, Data(2), 30) == 0, "new key and late callback");
            LiveMatch.TimelineFlag = null;
            Check(LiveMatch.DueTimeline(out _) == null, "flag removed");
            Console.WriteLine($"EF-3 TacticTimeline PASS ({checks} checks)");
        }
    }
}
