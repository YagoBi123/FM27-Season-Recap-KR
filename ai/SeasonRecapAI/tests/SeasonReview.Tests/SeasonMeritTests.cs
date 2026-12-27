using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using Xunit;

namespace SeasonReview.Tests
{
    public sealed class SeasonMeritTests
    {
        private static SeasonData Snapshot() => new SeasonData
        {
            Date = new DateTime(2027, 2, 17), Club = "City", Division = "League", Season = "2026/27",
            CompetitiveMatches = 10, LeaguePosition = 1, LeagueSize = 20
        };

        private static PlayerSeason Add(SeasonData d, string role, double rating = 7.5)
        {
            uint id = (uint)d.Players.Count + 1;
            var p = new PlayerSeason
            {
                Name = "Player " + id, PersonId = id, Minutes = 630, Appearances = 8,
                Goals = 10, Assists = 4, AverageRating = rating, Position = role
            };
            d.Players.Add(p);
            return p;
        }

        [Fact]
        public void GradeThresholdsAndUnplayedRows()
        {
            string[] grades = { "F", "D", "D+", "C", "C+", "B", "B+", "A", "A+", "S", "S+" };
            for (int score = 0; score <= 100; score++)
                Assert.Equal(grades[Math.Min(10, Math.Max(0, (score - 45) / 5))], SeasonMerit.Grade(score));
            var d = Snapshot();
            var p = Add(d, "ST");
            p.Minutes = 0;
            var report = SeasonMerit.For(d);
            Assert.True(report.Pending);
            Assert.Null(report.Players.Single().Score);
            Assert.Null(report.Players.Single().Grade);
            Assert.True(report.Shapes.All(x => x.Filled == 0 && x.Slots.Length == 11));
            var end = Snapshot();
            end.Date = new DateTime(2027, 6, 2);
            end.SeasonComplete = true;
            Assert.False(SeasonMerit.For(end).Pending);
        }

        [Fact]
        public void FullScaleKnownZeroAndBonusCap()
        {
            var d = Snapshot();
            var first = Add(d, "ST");
            var last = Add(d, "ST", 6.25);
            last.Goals = 0;
            last.Assists = 2;
            last.Minutes = 315;
            for (int i = 0; i < 7; ++i)
                d.Awards.Add(new SeasonAward { Recipient = first.Name, Name = "Cup " + i, Date = d.Date });
            var report = SeasonMerit.For(d);
            var a = report.Players[0];
            var b = report.Players[1];
            Assert.Equal("25,15,30,15,15,5,15", string.Join(",", a.Parts.Select(x => (int)x.Max)));
            Assert.Equal(5d, a.Parts[5].Value);
            Assert.Equal("득점 보너스", a.Parts.Last().Label);   // goal-bonus-v1: 10 goals in 10 matches = full 15
            Assert.Equal(15d, a.Parts.Last().Value);
            Assert.DoesNotContain(b.Parts, x => x.Label == "득점 보너스");
            Assert.Equal(100, a.Score.Value);
            Assert.Equal("S+", a.Grade);
            Assert.Equal(12.5d, b.Parts[0].Value);
            Assert.Equal(0d, b.Parts[1].Value);
            Assert.Equal(5d, b.Parts[2].Value);   // merit-w-v1: goals ×3, assists ×1.5 → (0·3 + .5·1.5) / 4.5 of 30
            Assert.Equal(7.5d, b.Parts[3].Value);
            Assert.Equal(40, b.Score.Value);
            Assert.Equal("0", b.Metrics[0].Actual);
            Assert.Equal(0d, b.Metrics[0].Value);
            Assert.True(b.Metrics.All(m => m.Benchmark.Contains("우리 팀")));
            Assert.True(b.Reasons.Length is 2 or 3 && b.Reasons.All(s => s.Any(char.IsDigit)));
        }

        [Fact]
        public void MissingDataRedistributesAndBadDatesCannotLeakStats()
        {
            var d = Snapshot();
            Add(d, "DC");
            Add(d, "DC", 7);
            var plain = SeasonMerit.For(d);
            Assert.Same(plain, SeasonMerit.For(d));
            Assert.Equal(0, plain.Players[0].Metrics.Length);
            Assert.Equal(100d, Math.Round(plain.Players[0].Parts.Where(p => p.Label is not ("개인 수상" or "득점 보너스")).Sum(p => p.Max), 1));
            const string stats = "{\"club\":\"City\",\"date\":\"2027-02-17\",\"players\":[" +
                "{\"id\":1,\"s\":{\"tkc\":15,\"int\":5}},{\"id\":2,\"s\":{\"tkc\":8}}]}";
            Assert.Equal(0, SeasonMerit.For(d, stats.Replace("02-17", "02-16")).Players[0].Metrics.Length);
            Assert.Equal(0, SeasonMerit.For(d, stats.Replace("City", "Other")).Players[0].Metrics.Length);
            Assert.Equal(0, SeasonMerit.For(d, "{").Players[0].Metrics.Length);
            var updated = SeasonMerit.For(d, stats);
            Assert.Same(updated, SeasonMerit.For(d, stats));
            var metric = updated.Players.First().Metrics.Single();
            Assert.Equal("태클 성공", metric.Label);
            Assert.Equal(30d, metric.Max);
            Assert.Equal(30d, metric.Value);
        }

        [Fact]
        public void HiddenAndProfileFieldsCannotAffectOrEscapeTheResponse()
        {
            string Serialize(int ability)
            {
                var d = Snapshot();
                var p = Add(d, "M (C)");
                p.Ca = p.Pa = ability;
                p.Attributes["Finishing"] = ability;
                p.CardOverall = ability;
                return JsonSerializer.Serialize(SeasonMerit.For(d), new JsonSerializerOptions { IncludeFields = true });
            }
            string json = Serialize(1);
            Assert.Equal(json, Serialize(190));
            Assert.False(json.Contains("\"Source\"") || json.Contains("Finishing"));
        }

        [Fact]
        public void LoanRowsRequireTheirOwnRecordsAndNeverUseParentTeamOrMinutes()
        {
            var d = Snapshot();
            var empty = Add(d, "ST");
            empty.LoanedOut = true;
            var loan = Add(d, "ST");
            loan.LoanedOut = true;
            loan.LoanClub = "Town";
            loan.LoanApps = 7;
            loan.LoanGoals = 0;
            loan.LoanRating = 6.25;
            d.Standings.Add(("Town", 20, new LeagueRecord { Played = 10 }, 9));
            var other = Add(d, "GK");
            other.LoanedOut = true;
            other.LoanClub = "Rovers";
            d.Departures.Add(new TransferDeal { Loan = true, PersonId = other.PersonId,
                NowClub = "Rovers", NowDivision = "Second League" });
            d.Departures.Add(new TransferDeal { Loan = true, PersonId = other.PersonId,
                NowClub = "Former Club", NowDivision = "Other" });
            other.LoanApps = 5;
            other.LoanRating = 6.25;
            var r = SeasonMerit.For(d);
            Assert.Null(r.Players[0].Apps);
            Assert.Null(r.Players[0].Rating);
            Assert.Null(r.Players[0].Score);
            var row = r.Players[1];
            Assert.Equal("League", row.League);
            Assert.Equal(0, row.Goals.Value);
            Assert.Null(row.Assists);
            Assert.Equal(0d, row.Parts.Single(x => x.Label == "팀 성적").Value);
            Assert.False(row.Parts.Any(x => x.Label == "출전 시간"));
            Assert.Equal("Second League", r.Players[2].League);
            Assert.Equal(50, r.Players[2].Score.Value);
            Assert.True(r.Shapes.All(x => x.Filled == 0));
        }

        [Fact]
        public void CorrectScopeAndStableKeysForHomonyms()
        {
            var d = Snapshot();
            var a = Add(d, "GK");
            Add(d, "DC").Name = a.Name;
            Add(d, "DR").PersonId = a.PersonId;
            Add(d, "ST").YouthTeam = "U18";
            Add(d, "ST").PersonId = null;
            d.Players.Add(a);
            d.Awards.Add(new SeasonAward { Recipient = a.Name, Name = "Award" });
            var rows = SeasonMerit.For(d).Players;
            Assert.Equal(3, rows.Length);
            Assert.Equal(3, rows.Select(p => p.Id).Distinct().Count());
            Assert.True(rows.All(p => p.Parts.Single(x => x.Label == "개인 수상").Value == 0));
            Assert.Same(a, rows[0].Source);
            var unavailable = Snapshot();
            Add(unavailable, "ST");
            unavailable.Unavailable.Add("players");
            Assert.Equal(0, SeasonMerit.For(unavailable).Players.Length);
        }

        [Fact]
        public void ThreeAndFiveBacksKeepTheirWidthAndPreferMostUsedOnATie()
        {
            var d = Snapshot();
            foreach (string role in "GK DL DCL DC DCR DR MC DM MC ST ST".Split(' ')) Add(d, role);
            d.MatchLineup = new TacticalLineup { Formation = "5-3-2 DM" };
            var report = SeasonMerit.For(d);
            Assert.Equal(6, report.Shapes.Length);
            Assert.Equal("5-3-2", report.Shapes[0].Name);
            foreach (var shape in report.Shapes)
            {
                var ids = shape.Slots.Where(s => s.Id != null).Select(s => s.Id).ToArray();
                Assert.Equal(11, shape.Slots.Length);
                Assert.Equal(ids.Length, ids.Distinct().Count());
                Assert.Equal(ids.Length, shape.Filled);
                Assert.Equal(shape.Total, report.Players.Where(p => ids.Contains(p.Id)).Sum(p => p.Score.Value));
                Assert.True(shape.Slots.All(s => s.Candidates.Length <= 3));
                if (shape.Name is "3-5-2" or "5-3-2")
                {
                    Assert.Equal(11, ids.Length);
                    Assert.Equal(shape.Name[0] - '0', shape.Slots.Count(s => s.Row == 1));
                }
            }
        }

        [Fact]
        public void DisplayLabelsKeepWingBacksAndCentralPlayersOnTheirOwnLines()
        {
            var d = Snapshot();
            foreach (string role in "GK LWB CB CB CB RWB CAM CDM CM CF ST".Split(' ')) Add(d, role);
            var shape = SeasonMerit.For(d).Shapes.Single(s => s.Name == "3-5-2");
            Assert.Equal(11, shape.Filled);
            Assert.Equal("2", shape.Slots.Single(s => s.Role == "WBL").Id);
            Assert.Equal("6", shape.Slots.Single(s => s.Role == "WBR").Id);
            Assert.Equal("8", shape.Slots.Single(s => s.Role == "DM").Id);
            var korean = Snapshot();
            Add(korean, "오른쪽 윙백");
            var wide = SeasonMerit.For(korean).Shapes.Single(s => s.Name == "3-5-2");
            Assert.Equal("1", wide.Slots.Single(s => s.Role == "WBR").Id);
            Assert.Null(wide.Slots.Single(s => s.Role == "WBL").Id);
        }

        // PC 12-26: Millar, a winger on 75, stood at DM before Solís, a holding midfielder on 59.
        [Theory]
        [InlineData("AML", "DM")]
        [InlineData("AML", "M/AM L")]
        [InlineData(null, "M/AM L")]
        [InlineData(null, "AM RL")]
        [InlineData("LW", "M C")]
        public void AWingerIsNoHoldingMidfielderWhateverFmCallsHisBestPosition(string used, string best)
        {
            var natural = new HashSet<string>();
            SeasonMerit.Naturals(new PlayerSeason { Position = used, BestPosition = best }, natural, new HashSet<string>());
            Assert.Contains("AML", natural);
            Assert.DoesNotContain("DM", natural);
            var holder = new HashSet<string>();
            SeasonMerit.Naturals(new PlayerSeason { Position = "DMCR", BestPosition = "M C" }, holder, new HashSet<string>());
            Assert.Contains("DM", holder);
        }

        // The real case (PC 12-23 to 12-26): the season's line-ups give the left winger Millar the slot 'DMCL', FM itself says 'M/AM (L)'.
        [Fact]
        public void ALineupSlotFmDoesNotKnowGivesNoRole()
        {
            var d = Snapshot();
            foreach (string role in "GK DL DC DC DR".Split(' ')) Add(d, role);
            var iwata = Add(d, "DMCR", 7.6); iwata.BestPosition = iwata.Positions = "DM, M (C)";
            var solis = Add(d, "DMCL", 6.7); solis.BestPosition = solis.Positions = "DM";
            var bird = Add(d, "DMCR", 7.0); bird.BestPosition = bird.Positions = "AM (C)";
            var millar = Add(d, "DMCL", 7.3); millar.BestPosition = "AM (L)"; millar.Positions = "M/AM (L)";
            var gray = Add(d, "AML", 7.4); gray.BestPosition = gray.Positions = "AM (RL)";
            Add(d, "AMR"); Add(d, "STC");
            var pivots = SeasonMerit.For(d).Shapes.Single(s => s.Name == "4-2-3-1").Slots.Where(s => s.Role == "DM").ToArray();
            Assert.Equal(new[] { iwata.PersonId.ToString(), solis.PersonId.ToString() }.OrderBy(x => x), pivots.Select(s => s.Id).OrderBy(x => x));
            Assert.All(pivots, s => Assert.DoesNotContain(millar.PersonId.ToString(), s.Candidates));
            // A right back read on the left (Laird). No position text from FM: the slot stays as read.
            Assert.Null(SeasonMerit.Placed(new PlayerSeason { Position = "DL", BestPosition = "D/WB (R)" }).Position);
            Assert.Equal("DMCL", SeasonMerit.Placed(new PlayerSeason { Position = "DMCL" }).Position);
        }

        [Fact]
        public void PlayersKeepTheirOwnRoleUnlessClearlyBetter()
        {
            var d = Snapshot();
            foreach (string role in "GK DL DC DC DR".Split(' ')) Add(d, role);
            var holder = Add(d, "CDM", 7.0);
            var second = Add(d, "CDM", 6.7);
            var ten = Add(d, "CAM", 6.9);
            var winger = Add(d, "LW", 7.1);
            winger.Positions = "M (LC), AM (L)";
            Add(d, "LW", 7.2); Add(d, "RW"); Add(d, "ST");
            var shape = SeasonMerit.For(d).Shapes.Single(s => s.Name == "4-2-3-1");
            var pivots = shape.Slots.Where(s => s.Role == "DM").Select(s => s.Id).ToArray();
            Assert.Contains(holder.PersonId.ToString(), pivots);
            Assert.Contains(second.PersonId.ToString(), pivots);
            Assert.Equal(ten.PersonId.ToString(), shape.Slots.Single(s => s.Role == "AMC").Id);
        }

        [Fact]
        public void ExactAssignmentLeavesVersatilePlayerForScarceRole()
        {
            var d = Snapshot();
            var versatile = Add(d, "DL");
            versatile.Positions = "D (LR)";
            var left = Add(d, "DL", 6);
            for (int i = 0; i < 4; i++) Add(d, "DCL", 6 + i * .25);
            Add(d, "unknown");
            d.MatchLineup = new TacticalLineup { Formation = "9-9-0" };
            var report = SeasonMerit.For(d);
            var xi = report.Shapes.Single(x => x.Name == "4-4-2");
            Assert.Equal(left.PersonId.ToString(), xi.Slots.Single(x => x.Role == "DL").Id);
            Assert.Equal(versatile.PersonId.ToString(), xi.Slots.Single(x => x.Role == "DR").Id);
            Assert.Null(xi.Slots.Single(x => x.Role == "GK").Id);
            var three = xi.Slots.First(x => x.Role == "DC").Candidates;
            Assert.Equal(3, three.Length);
            var score = report.Players.ToDictionary(p => p.Id, p => p.Score.Value);
            Assert.True(score[three[0]] >= score[three[1]] && score[three[1]] >= score[three[2]]);
        }
    }
}
