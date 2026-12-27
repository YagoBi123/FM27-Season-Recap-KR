using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using Xunit;

namespace SeasonReview.Tests
{
    /// <summary>office-v1: the FM control host against a pretend FM with its own clock. No real window, no real input.</summary>
    public class FmControlTests
    {
        private sealed class Fake : FmControl.IGame
        {
            public FmControl.Seen S = new() { Scope = "c|x", Date = "2028-10-20", State = "CanContinue", Front = true, Window = "w", Unread = 3, NextMatch = "2028-10-25", Match = "2028-10-25|바닛" };
            public int Presses, Swaps, Looks, Reads; public bool Down, Throw, Refuse; public Action OnPress, OnSwap;
            public Dictionary<string, bool> NewsNow = FmControl.StopKinds.ToDictionary(k => k, _ => false);
            public FmControl.Lineup L = Eleven();
            public FmControl.Seen Look() { Looks++; return Down ? null : Copy(S); }
            public bool Press(out string why) { why = Refuse ? "없음" : null; if (Refuse) return false; Presses++; if (Throw) throw new InvalidOperationException(); OnPress?.Invoke(); return true; }
            public void MarkNews() { }
            public Dictionary<string, bool> News(out string text) { text = "소식"; return NewsNow; }
            public void ReadLineup() { Reads++; }
            public bool LineupReady(out FmControl.Lineup l) { l = L == null ? null : new FmControl.Lineup { Tactic = L.Tactic, Match = L.Match, Men = L.Men.Select(m => new FmControl.Man { Slot = m.Slot, Id = m.Id, Name = m.Name, Roles = m.Roles }).ToList() }; return true; }
            public bool Swap(FmControl.Lineup now, int slot, long inId, out string why) { why = null; Swaps++; OnSwap?.Invoke(); return true; }
            private static FmControl.Seen Copy(FmControl.Seen s) => new() { Scope = s.Scope, Date = s.Date, State = s.State, Task = s.Task, Window = s.Window, Processing = s.Processing, TeamSelection = s.TeamSelection, Live = s.Live, Front = s.Front, Unread = s.Unread, Auto = s.Auto, NextMatch = s.NextMatch, Match = s.Match };
        }

        private static FmControl.Lineup Eleven() => new() { Tactic = "4-3-3", Match = "2028-10-25|바닛", Men = Enumerable.Range(0, 16).Select(i => new FmControl.Man { Slot = i, Id = 100 + i, Name = "P" + i, Roles = i < 11 ? "r" + i : null }).ToList() };

        private sealed class Rig
        {
            public long Now = 1_000_000; public Fake G = new(); public FmControl C; public string Session; private int _n;
            public Rig(params string[] test) { C = new FmControl(() => Now, "27.2", test); Hello(); foreach (var t in test) Post(new { op = "allow", session = Session, cap = t, on = true }); Tick(); }
            public void Hello() => Session = Post(new { op = "hello" }).GetProperty("session").GetString();
            public JsonElement Post(object o) => JsonDocument.Parse(C.Post(JsonSerializer.Serialize(o))).RootElement;
            public JsonElement St() => JsonDocument.Parse(C.Status()).RootElement;
            public void Tick(int n = 1, int ms = 1000) { for (int i = 0; i < n; i++) { Now += ms; C.Status(); C.Tick(G); } }
            public JsonElement Do(string op, string id = null) => Post(new { op, session = Session, id = id ?? "id" + ++_n });
            public JsonElement Until(string target = "matchday", string[] stops = null, int max = 5, int ms = 60000) => Post(new { op = "until", session = Session, id = "u" + ++_n, target, stops = stops ?? Array.Empty<string>(), max, ms });
            public string Last() => St().GetProperty("last").GetProperty("result").GetString();
            public string Text() => St().GetProperty("last").GetProperty("text").GetString();
        }
        private static bool Ok(JsonElement e) => e.GetProperty("ok").GetBoolean();
        private static void NextDay(Fake g) => g.S.Date = DateTime.Parse(g.S.Date).AddDays(1).ToString("yyyy-MM-dd");

        [Fact] // F01
        public void FirstInstallSendsNothing()
        {
            var r = new Rig(); Assert.False(Ok(r.Post(new { op = "allow", session = r.Session, cap = "step", on = true }))); Assert.False(Ok(r.Do("step"))); Assert.False(Ok(r.Until())); Assert.False(Ok(r.Do("swap"))); r.Tick(5);
            Assert.Equal(0, r.G.Presses); Assert.Equal(0, r.G.Swaps); Assert.False(r.St().GetProperty("caps").GetProperty("step").GetProperty("enabled").GetBoolean());
        }

        [Fact] // F02
        public void TwentyClicksSendOnce()
        {
            var r = new Rig("step"); r.G.OnPress = () => r.G.S.Processing = true; int ok = 0; for (int i = 0; i < 20; i++) { if (Ok(r.Do("step"))) ok++; r.Now += 100; r.C.Tick(r.G); }
            Assert.Equal(1, ok); Assert.Equal(1, r.G.Presses); r.G.S.Processing = false; NextDay(r.G); r.Tick(); Assert.Equal("done", r.Last()); Assert.False(Ok(r.Post(new { op = "step", session = r.Session, id = "id1" }))); r.Tick(3); Assert.Equal(1, r.G.Presses);
        }

        [Fact] // F03
        public void AnotherWindowOrScreenDropsIt()
        {
            var r = new Rig("step"); Assert.True(Ok(r.Do("step"))); r.G.S.Front = false; r.Tick(); Assert.Equal("dropped", r.Last()); Assert.Equal(0, r.G.Presses);
            r.G.S.Front = true; r.Tick(); Assert.True(Ok(r.Do("step"))); r.G.S.State = "SomethingNew"; r.Tick(); Assert.Equal(0, r.G.Presses);
        }

        [Fact] // F04
        public void NoAnswerIsUnconfirmedAndNeverResent()
        {
            var r = new Rig("step"); r.Do("step"); r.Tick(); Assert.Equal(1, r.G.Presses); r.Tick(25); Assert.Equal("unconfirmed", r.Last()); Assert.False(Ok(r.Do("step")));
            r.Hello(); r.Post(new { op = "allow", session = r.Session, cap = "step", on = true }); r.Tick(3); Assert.False(Ok(r.Do("step"))); Assert.Equal(1, r.G.Presses);
            Assert.True(Ok(r.Post(new { op = "resync", session = r.Session }))); r.Tick(3); Assert.Equal(1, r.G.Presses); Assert.True(Ok(r.Do("step")));
        }

        [Fact] // F04
        public void NewConnectionStartsWithNothingAllowedAndDropsWhatWasNotSent()
        {
            var r = new Rig("step"); r.Do("step"); string old = r.Session; r.Hello(); r.Tick(3); Assert.Equal(0, r.G.Presses); Assert.False(Ok(r.Post(new { op = "step", session = old, id = "z" }))); Assert.False(Ok(r.Do("step"))); Assert.Equal(0, r.G.Presses);
        }

        [Fact] // F05
        public void RequiredAnswerStopsBeforeTheNextStep()
        {
            var r = new Rig("until"); r.G.OnPress = () => { NextDay(r.G); r.G.S.Task = "기자회견"; }; Assert.True(Ok(r.Until())); r.Tick(8); Assert.Equal(1, r.G.Presses); Assert.Equal("arrived", r.Last()); Assert.Contains("기자회견", r.Text()); Assert.False(Ok(r.Until())); r.Tick(3); Assert.Equal(1, r.G.Presses);
        }

        [Fact] // F06 · K06
        public void MatchOrStopDropsTheRest()
        {
            var r = new Rig("until", "step", "swap"); r.G.OnPress = () => { NextDay(r.G); r.Do("stop"); }; r.Until(); r.Tick(6); Assert.Equal(1, r.G.Presses); Assert.Equal("stopped", r.Last());
            Assert.True(Ok(r.Do("step"))); r.G.S.Live = true; r.Tick(); Assert.Equal(1, r.G.Presses); int reads = r.G.Reads; Assert.False(Ok(r.Do("step"))); Assert.False(Ok(r.Do("lineup"))); r.Tick(3600, 1000); Assert.Equal(1, r.G.Presses); Assert.Equal(0, r.G.Swaps); Assert.Equal(reads, r.G.Reads);
        }

        [Fact]
        public void RunStopsAtItsLimitsAndTarget()
        {
            var r = new Rig("until"); r.G.S.NextMatch = "2029-01-01"; r.G.OnPress = () => NextDay(r.G); r.Until(max: 99); r.Tick(40); Assert.Equal(5, r.G.Presses);
            r = new Rig("until"); r.G.S.NextMatch = "2028-10-22"; r.G.OnPress = () => NextDay(r.G); r.Tick(); r.Until("eve"); r.Tick(20); Assert.Equal(1, r.G.Presses); Assert.False(Ok(r.Until("eve"))); Assert.Equal(1, r.G.Presses);
            r = new Rig("until"); r.G.S.NextMatch = "2029-01-01"; r.G.OnPress = () => NextDay(r.G); r.Tick(); r.Until(ms: 4000); r.Tick(30); Assert.InRange(r.G.Presses, 1, 2);
            r = new Rig("until"); r.G.S.NextMatch = null; r.Tick(); Assert.False(Ok(r.Until())); Assert.Equal(0, r.G.Presses);
        }

        [Fact]
        public void RunStopsOnNewsAndWhenNewsCannotBeRead()
        {
            var r = new Rig("until"); r.G.OnPress = () => { NextDay(r.G); r.G.NewsNow["injury"] = true; }; r.Until(stops: new[] { "injury" }); r.Tick(8); Assert.Equal(1, r.G.Presses); Assert.Contains("부상", r.Text());
            r = new Rig("until"); r.G.OnPress = () => { NextDay(r.G); r.G.NewsNow = null; }; r.Until(); r.Tick(20); Assert.Equal(1, r.G.Presses); Assert.Equal("stopped", r.Last());
            r = new Rig("until"); r.G.NewsNow.Remove("scout"); r.G.OnPress = () => NextDay(r.G); r.Until(stops: new[] { "scout" }); r.Tick(8); Assert.Equal(1, r.G.Presses);
        }

        [Fact]
        public void ConnectionLossAndCareerChange()
        {
            var r = new Rig("step"); r.Do("step"); r.Tick(); r.G.Down = true; r.Tick(8); Assert.Equal("unconfirmed", r.Last()); r.G.Down = false; r.Tick(2); Assert.Equal(1, r.G.Presses);
            r = new Rig("step"); r.Do("step"); r.G.S.Scope = "other|y"; r.Tick(2); Assert.Equal(0, r.G.Presses); Assert.False(Ok(r.Do("step")));
            r = new Rig("step"); r.G.Throw = true; r.Do("step"); r.Tick(3); Assert.Equal("unconfirmed", r.Last()); Assert.Equal(1, r.G.Presses);
            r = new Rig("step"); r.C.Other = () => true; Assert.False(Ok(r.Do("step")));
        }

        private static string Ticket(Rig r, int slot = 8, long inId = 111, long outId = 108)
        {
            r.Do("lineup"); r.Tick(2); var l = r.St().GetProperty("lineup"); var t = r.Post(new { op = "ticket", session = r.Session, id = "t" + r.Now, slot, @in = inId, @out = outId, key = l.GetProperty("key").GetString() }); return Ok(t) ? t.GetProperty("ticket").GetString() : null;
        }
        private static Rig SwapRig() { var r = new Rig("swap"); r.G.S.State = "SubmitTeam"; r.Tick(); return r; }
        private static void Trade(Fake g, int a, int b) { var x = g.L.Men.First(m => m.Slot == a); var y = g.L.Men.First(m => m.Slot == b); (x.Id, y.Id) = (y.Id, x.Id); (x.Name, y.Name) = (y.Name, x.Name); }

        [Fact] // K01
        public void ChangedBeforeSendingIsDropped()
        {
            foreach (var change in new Action<Fake>[] { g => g.S.Front = false, g => g.L.Tactic = "4-2-3-1", g => Trade(g, 9, 12), g => g.S.Task = "x", g => g.S.State = "CanContinue", g => g.L.Men[3].Roles = "zz", g => g.S.Live = true })
            { var r = SwapRig(); string t = Ticket(r); Assert.NotNull(t); change(r.G); r.Post(new { op = "swap", session = r.Session, id = "s", ticket = t }); r.Tick(3); Assert.Equal(0, r.G.Swaps); }
            var q = SwapRig(); string k = Ticket(q); q.Tick(16); Assert.False(Ok(q.Post(new { op = "swap", session = q.Session, id = "s", ticket = k }))); q.Tick(3); Assert.Equal(0, q.G.Swaps);
        }

        [Fact] // K02
        public void SameManOutsideBenchOrUsedTicketIsRefused()
        {
            var r = SwapRig(); Assert.Null(Ticket(r, 8, 108)); Assert.Null(Ticket(r, 8, 105)); Assert.Null(Ticket(r, 8, 999)); Assert.Null(Ticket(r, 12, 111, 112));
            string t = Ticket(r); r.G.OnSwap = () => Trade(r.G, 8, 11); r.Post(new { op = "swap", session = r.Session, id = "s", ticket = t }); r.Tick(6); Assert.False(Ok(r.Post(new { op = "swap", session = r.Session, id = "s2", ticket = t }))); r.Tick(3); Assert.Equal(1, r.G.Swaps);
        }

        [Fact] // K03
        public void ExactTradeIsAVerifiedDraftAndNothingIsSubmitted()
        {
            var r = SwapRig(); r.G.OnSwap = () => Trade(r.G, 8, 11); string t = Ticket(r); Assert.True(Ok(r.Post(new { op = "swap", session = r.Session, id = "s", ticket = t }))); r.Tick(6); Assert.Equal("VERIFIED_DRAFT", r.Last()); Assert.Equal(1, r.G.Swaps); Assert.Equal(0, r.G.Presses); Assert.Contains("제출 대기", r.Text());
        }

        [Fact] // K04
        public void AnythingElseMovedAsksThePersonAndIsNotRetried()
        {
            foreach (var (act, want) in new (Action<Fake>, string)[] { (g => { Trade(g, 8, 11); Trade(g, 9, 12); }, "REVIEW"), (g => { Trade(g, 8, 11); g.L.Men[8].Roles = "zz"; }, "REVIEW"), (g => { Trade(g, 8, 11); g.L.Tactic = "x"; }, "REVIEW"), (g => { }, "UNCHANGED") })
            { var r = SwapRig(); r.G.OnSwap = () => act(r.G); r.Post(new { op = "swap", session = r.Session, id = "s", ticket = Ticket(r) }); r.Tick(20); Assert.Equal(want, r.Last()); Assert.Equal(1, r.G.Swaps); }
        }

        [Fact] // K05
        public void UnreadableResultIsNeverASuccess()
        {
            var r = SwapRig(); r.G.OnSwap = () => r.G.L = null; r.Post(new { op = "swap", session = r.Session, id = "s", ticket = Ticket(r) }); r.Tick(20); Assert.Equal("unconfirmed", r.Last()); Assert.False(Ok(r.Do("step")));
            r = SwapRig(); Ticket(r); Assert.False(Ok(r.Post(new { op = "swap", session = r.Session, id = "s", ticket = "wrong" }))); r.Tick(3); Assert.Equal(0, r.G.Swaps);
        }

        [Fact]
        public void AnOlderDateIsAnotherSaveAndUnsupportedStaysOff()
        {
            var r = new Rig("step"); r.Do("step"); r.G.S.Date = "2028-10-01"; r.Tick(2); Assert.Equal(0, r.G.Presses); Assert.False(Ok(r.Do("step")));
            r = new Rig("step"); r.Do("step"); r.Tick(); r.G.S.Date = "2028-10-01"; r.Tick(2); Assert.Equal("unconfirmed", r.Last());
            r = new Rig("step"); r.C.Works = _ => false; Assert.False(Ok(r.Do("step")));
        }

        [Fact] // real game 2026-12-26: one press, FM rests on 4/27 and goes on to 4/28 by itself
        public void FmGoingOnByItselfIsSaidAndNothingMoreIsPressed()
        {
            var r = new Rig("step"); r.G.OnPress = () => r.G.S.Date = "2028-10-21"; r.Do("step"); r.Tick(3); Assert.Equal("하루 진행 확인 · 2028-10-21", r.Text()); Assert.False(r.St().GetProperty("rolls").GetBoolean());
            r.G.S.Date = "2028-10-22"; r.Tick(2); Assert.Equal("done", r.Last()); Assert.Contains("2028-10-22까지 더 넘어갔어요", r.Text()); Assert.True(r.St().GetProperty("rolls").GetBoolean()); Assert.Equal(1, r.G.Presses);
            r.G.S.Date = "2028-10-23"; r.Tick(2); Assert.Contains("2028-10-23까지", r.Text()); Assert.DoesNotContain("10-22까지", r.Text());
            r.Tick(70); r.G.S.Date = "2028-10-24"; r.Tick(2); Assert.DoesNotContain("10-24", r.Text());     // later than a minute = somebody played on
        }

        [Fact]
        public void WithFmsOwnTimerOnTheEveIsNotPromised()
        {
            var r = new Rig("until"); r.G.S.Auto = true; r.Tick(2); Assert.True(r.St().GetProperty("auto").GetBoolean()); var e = r.Until("eve"); Assert.False(Ok(e)); Assert.Contains("자동 진행", e.GetProperty("error").GetString()); r.Tick(3); Assert.Equal(0, r.G.Presses);
            Assert.True(Ok(r.Until("matchday"))); r.G.S.Auto = false; r = new Rig("until"); Assert.True(Ok(r.Until("eve")));
        }

        [Fact] // real game 2026-12-26 (third check): after the mail FM's button said 오늘의 경기 일정, a state of an unknown name
        public void AnUnknownButtonIsAnAnswerAndNeverPressed()
        {
            var r = new Rig("until"); r.G.S.State = "Messages"; r.G.OnPress = () => { if (r.G.Presses == 2) r.G.S.State = "NeverSeen"; }; r.Until("matchday"); r.Tick(30);
            Assert.Equal("stopped", r.Last()); Assert.Contains("처음 보는", r.Text()); Assert.Equal(2, r.G.Presses); Assert.Equal(JsonValueKind.Null, r.St().GetProperty("unconfirmed").ValueKind);
            r.Do("step"); r.Tick(5); Assert.Equal(2, r.G.Presses);
        }

        [Fact]
        public void ARunGoesOnThroughAScreenFmShowsFirst()
        {
            var r = new Rig("until"); r.G.S.Date = "2028-10-24"; r.G.S.State = "Messages"; r.G.OnPress = () => { if (r.G.Presses == 2) r.G.S.State = "Fixtures"; if (r.G.Presses == 3) r.G.S.State = "CanContinue"; if (r.G.Presses == 4) { r.G.S.Date = "2028-10-25"; r.G.S.State = "SubmitTeam"; r.G.S.TeamSelection = true; } };
            r.Until("matchday"); r.Tick(40); Assert.Equal("arrived", r.Last()); Assert.Equal(4, r.G.Presses); Assert.Equal(JsonValueKind.Null, r.St().GetProperty("unconfirmed").ValueKind);
            r = new Rig("step"); r.G.S.State = "Fixtures"; r.Tick(); r.Do("step"); r.Tick(6); Assert.Equal("done", r.Last()); Assert.Contains("화면을 먼저", r.Text()); Assert.Equal(1, r.G.Presses);
            Assert.Equal("decision", FmControl.PhaseOf(new() { State = "SquadNumbers" }));
        }

        [Fact]
        public void OnlyTheCheckedFmVersionOffersTheActionsAndTheyStartOff()
        {
            JsonElement Caps(string v) { long now = 1_000_000; var c = new FmControl(() => now, v); var g = new Fake(); c.Post("{\"op\":\"hello\"}"); now += 1000; c.Status(); c.Tick(g); return JsonDocument.Parse(c.Status()).RootElement.GetProperty("caps").Clone(); }
            foreach (var cap in FmControl.Caps)
            {
                Assert.True(Caps("27.2.1.2536568").GetProperty(cap).GetProperty("verified").GetBoolean()); Assert.False(Caps("27.2.1.2536568").GetProperty(cap).GetProperty("enabled").GetBoolean());
                Assert.False(Caps("27.2.2").GetProperty(cap).GetProperty("verified").GetBoolean());
            }
        }

        [Fact] // real game 2026-12-26 (second check): FM's button said 메시지, the press opened a message and the date stayed
        public void OpeningAMessageIsAnAnswerAndARunGoesOnThroughMail()
        {
            var r = new Rig("step"); r.G.S.State = "Messages"; r.Tick(); r.Do("step"); r.Tick(6); Assert.Equal("done", r.Last()); Assert.Contains("메시지", r.Text()); Assert.Equal(1, r.G.Presses);
            r = new Rig("until"); r.G.S.Date = "2028-10-23"; r.G.S.State = "Messages"; r.Tick(); r.G.OnPress = () => { if (r.G.Presses == 3) r.G.S.State = "CanContinue"; if (r.G.Presses == 4) r.G.S.Date = "2028-10-24"; }; r.Until("eve"); r.Tick(30); Assert.Equal("arrived", r.Last()); Assert.Equal(4, r.G.Presses);
            r = new Rig("until"); r.G.S.State = "Messages"; r.Tick(); r.Until("eve"); r.Tick(90, 700); Assert.Contains("멈췄어요", r.Text()); Assert.InRange(r.G.Presses, 5, 21);
        }

        [Fact]
        public void AMinuteStandingStillForgetsTheRollAndTheLogIsKorean()
        {
            var r = new Rig("step"); r.G.OnPress = () => r.G.S.Date = "2028-10-21"; r.Do("step"); r.Tick(3); r.G.S.Date = "2028-10-22"; r.Tick(70); Assert.True(r.St().GetProperty("rolls").GetBoolean());
            r.G.OnPress = () => r.G.S.Date = "2028-10-23"; r.Do("step"); r.Tick(70); Assert.False(r.St().GetProperty("rolls").GetBoolean());
            foreach (var l in r.St().GetProperty("log").EnumerateArray()) Assert.DoesNotMatch("[A-Za-z]", l.GetString().Replace("FM", ""));
        }

        [Fact]
        public void EveThatFmWentPastIsNotCalledTheEve()
        {
            var r = new Rig("until"); r.G.S.Date = "2028-10-23"; r.Tick(); r.G.OnPress = () => r.G.S.Date = "2028-10-24"; r.Until("eve"); r.Tick(6); Assert.Equal("arrived", r.Last()); r.G.S.Date = "2028-10-25"; r.Tick(2); Assert.Equal("rolled", r.Last()); Assert.Contains("2028-10-25까지 더", r.Text()); Assert.Equal(1, r.G.Presses);
            r = new Rig("until"); r.G.S.Date = "2028-10-23"; r.Tick(); r.G.OnPress = () => r.G.S.Date = "2028-10-25"; r.Until("eve"); r.Tick(6); Assert.Contains("지나쳐서", r.Text()); Assert.Equal(1, r.G.Presses);
            r = new Rig("until"); r.G.OnPress = () => { r.G.S.Date = "2028-10-21"; r.G.NewsNow = null; }; r.Until("eve"); r.Tick(2); r.G.S.Processing = true; r.Tick(5); Assert.Equal(1, r.G.Presses); Assert.True(r.St().GetProperty("busy").GetBoolean());
        }

        [Fact]
        public void ReloadedSaveTakesANewHelloWithoutPermissions()
        {
            var r = new Rig("step"); r.G.S.Date = "2028-10-01"; r.Tick(2); Assert.Equal(JsonValueKind.Null, r.St().GetProperty("sid").ValueKind);
            r.Hello(); r.Tick(2); Assert.True(r.St().GetProperty("fresh").GetBoolean()); Assert.False(Ok(r.Do("step")));
            r.Post(new { op = "allow", session = r.Session, cap = "step", on = true }); Assert.True(Ok(r.Do("step"))); r.Tick(); Assert.Equal(1, r.G.Presses);
        }

        [Fact]
        public void NamesComeWithoutFmsLinkMarks()
        {
            var r = SwapRig(); r.G.L.Men[8].Name = "\u0001AbC4=\u0002Jay Stansfield\u0001"; r.Do("lineup"); r.Tick(4); Assert.Equal("Jay Stansfield", r.St().GetProperty("lineup").GetProperty("men")[8].GetProperty("name").GetString());
        }

        [Fact]
        public void OnlyFmsOwnTaskListIsRequired()
        {
            string j = InboxRead.Json("ok", "2027-04-26", "x", new List<InboxRead.Item> { new() { Id = "1", Title = "구단 상황과 선수단 불만", Respond = true, Must = true }, new() { Id = "2", Title = "Quirk의 활약", Respond = true } }, null, true);
            var e = JsonDocument.Parse(j).RootElement; Assert.True(e.GetProperty("tasks").GetBoolean()); Assert.True(e.GetProperty("items")[0].GetProperty("must").GetBoolean()); Assert.False(e.GetProperty("items")[1].GetProperty("must").GetBoolean()); Assert.True(e.GetProperty("items")[1].GetProperty("respond").GetBoolean());
        }

        [Fact]
        public void NewsKindsCountOnlyNewMessages()
        {
            string J(params object[] items) => JsonSerializer.Serialize(new { state = "ok", at = 5, items });
            var old = OfficeNews.Ids(J(new { id = "1", title = "부상 보고" }));
            Assert.False(OfficeNews.Kinds(J(new { id = "1", title = "부상 보고" }), old, out _)["injury"]);
            var k = OfficeNews.Kinds(J(new { id = "1", title = "부상 보고" }, new { id = "2", title = "스카우트 보고 도착" }, new { id = "3", title = "이적 제안", respond = true }), old, out var text);
            Assert.True(k["scout"]); Assert.True(k["offer"]); Assert.True(k["ask"]); Assert.False(k["injury"]); Assert.Equal("스카우트 보고 도착", text);
            Assert.Null(OfficeNews.Kinds("{\"state\":\"failed\"}", old, out _)); Assert.Null(OfficeNews.Kinds(J(), null, out _)); Assert.Null(OfficeNews.Kinds("x", old, out _));
        }

        [Fact]
        public void BadBodiesAreRefused()
        {
            var r = new Rig("step"); foreach (var b in new[] { "", "[]", "{", "\"Space\"", "{\"op\":\"press Space\"}", "{\"op\":\"step\"}" }) Assert.False(Ok(JsonDocument.Parse(r.C.Post(b)).RootElement)); Assert.False(Ok(r.Post(new { op = "until", session = r.Session, id = "x", target = "forever" }))); r.Tick(3); Assert.Equal(0, r.G.Presses);
        }

        [Fact]
        public void NothingIsLookedAtWhenThePageIsClosed() { var r = new Rig(); int n = r.G.Looks; r.Now += 60_000; for (int i = 0; i < 20; i++) { r.Now += 1000; r.C.Tick(r.G); } Assert.Equal(n, r.G.Looks); }
    }
}
