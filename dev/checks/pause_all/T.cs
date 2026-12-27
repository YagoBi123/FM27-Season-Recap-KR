// pause-all-v1, together-v1, cast-one-v1: the numbers and files behind '모든 오버레이 설정'.   dotnet run --project dev/checks/pause_all [-p:Ed=basic/SeasonRecap]
using System;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Threading;
using SeasonReview;

int good = 0, bad = 0;
void Is(string what, object got, object want) { if (Equals(got, want)) good++; else { bad++; Console.WriteLine($"FAIL {what}: {got ?? "null"} instead of {want ?? "null"}"); } }

// ---- the broadcast graphics share one place and one size ----
CastScene small = new CastDir { Shares = new[] { 43, 17, 40 } }, goal = new CastPath { Path = new CastMath.GoalPath { GoalX = 105, GoalY = 34, Seconds = 9 } }, race = new CastRace { S = new CastStore.Show() };
var first = new CastGrip.Area { X = 18, Y = 560, W = 300, H = 120 }; var tall = new CastGrip.Area { X = 18, Y = 180, W = 340, H = 200 };
var g = new CastGrip(); g.Read("");
Is("path has a top of its own at first", g.Low(goal), false);
g.Put(small, 700, 300, 120); g.Shift(small, first, 1456, 818); Is("small x", small.Dx, 700f - 18); Is("small y", small.Dy, 300f - 560);
g.Shift(goal, tall, 1456, 818); Is("path at the same left edge", goal.Dx, 700f - 18); Is("path at the same foot", goal.Dy + tall.Y + tall.H, 420f); Is("its foot stays", g.Low(goal), true);
g.Size(goal, 1.2f); Is("one size", new[] { "corner", "path", "race", "duel" }.All(p => Math.Abs(g.Zoom(p) - 1.2f) < .001), true); Is("same size again", g.Size(small, 1.2f), false);
string text = g.Write(); var h = new CastGrip(); h.Read(text); Is("written and read", h.Write(), text); h.Shift(goal, tall, 1456, 818); Is("path after a restart", goal.Dx, 700f - 18 * 1.2f);
g.Size(goal, 1f); g.Put(goal, 500, 100, 200); g.Shift(small, first, 1456, 818); Is("pulling the path pulls the small one", (small.Dx + 18, small.Dy + 560 + 120), (500f, 300f));
g.Put(race, 40, 60, 100); g.Shift(small, first, 1456, 818); Is("the race has its own place", small.Dx + 18, 500f);
// the scorer card is where they were put
g.Read("corner 24 400 1"); g.Keep = new CastGrip.Area { X = 24, Y = 250, W = 470, H = 150 }; g.Shift(goal, tall, 1456, 818);
var now = new CastGrip.Area { X = tall.X + goal.Dx, Y = tall.Y + goal.Dy, W = tall.W, H = tall.H }; Is("off the scorer card", now.Meets(g.Keep), false); Is("near it", (now.X, now.Y), (24f, 42f));
g.Keep = default; g.Shift(goal, tall, 1456, 818); Is("back when it is gone", goal.Dy + tall.Y, 200f);
g.Read("corner 24 400 1 path 900 80 1"); g.Shift(goal, tall, 1456, 818); Is("an old file keeps both", (goal.Dx + tall.X, goal.Dy + tall.Y), (900f, 80f));
g.Shift(small, first, 1456, 818); Is("an old file keeps both 2", small.Dx + first.X, 24f);

// the strip of the sample is as wide as its card; the one in the match has room for its buttons
var own = new CastGrip.Area { X = 10, Y = 400, W = 264, H = 114 };
var grip = new CastGrip { Plain = true }; grip.Seat(small, own, default, 1456, 818); Is("strip of the sample", (grip.Strip.X, grip.Strip.W), (10f, 264f)); Is("pulled at its end", grip.At(270, 385), CastGrip.Spot.Pull);
grip.Plain = false; grip.Seat(small, own, default, 1456, 818); Is("strip in the match", grip.Strip.W, CastGrip.Least);

// the samples of the two screens before and after the match
CastStore.Show Show(params (string A, string B, string C, double V, int On)[] rows) { var s = new CastStore.Show { Title = "우리 선수", Sub = "상대 선수", Tag = "예시", Note = "예시", Mark = 9, At = 4 }; foreach (var r in rows) s.Rows.Add(new CastStore.Row { A = r.A, B = r.B, C = r.C, V = r.V, On = r.On }); return s; }
var table = Show(("", "우리 팀", "", 61, 1), ("", "앞 팀", "", 64, 0), ("", "뒤 팀", "", 58, 0)); table.Mark = 82; table.At = -1; table.Tag = "우승선 82점"; table.Sub = table.Note = ""; table.Title = "순위 경쟁 (예시)";
foreach (CastScene s in new CastScene[] { small, new CastDuel { S = Show(("7.2", "평점", "6.9", 0, 1), ("12", "골", "3", 0, 1), ("2.4", "슈팅", "0.6", 0, 1), ("81%", "패스", "88%", 0, 2)) }, new CastRace { S = table } })
{
    var k = new CastInk(); k.Begin(1456, 818); s.Frame(k, new CastTone(), new Eye(), 3f);
    Is(s.GetType().Name + " is drawn on the screen", k.Body.W > 100 && k.Body.X >= 0 && k.Body.Y >= 0 && k.Body.X + k.Body.W <= 1456 && k.Body.Y + k.Body.H <= 818, true);
}

// ---- 교체 · 퇴장 · 부상 ----
InFmTogether.Box B(float x, float y, float w, float hh) => new(x, y, w, hh);
var seat = InFmTogether.Seat(B(1100, 150, 330, 92), 420, 120, 1456, 818); Is("right edges in line", (seat.X, seat.Y), (1010f, 150f));
seat = InFmTogether.Seat(B(24, 150, 330, 92), 420, 120, 1456, 818); Is("left edges in line", (seat.X, seat.Y), (24f, 150f));
seat = InFmTogether.Seat(B(1100, 780, 330, 30), 420, 120, 1456, 818); Is("wholly on the screen", seat.Y, 698f);
Is("alone", InFmTogether.Aside(B(10, 100, 300, 90), new InFmTogether.Box[0], 8, 818), 0f);
Is("under the first", InFmTogether.Aside(B(10, 100, 300, 90), new[] { B(10, 100, 300, 92) }, 8, 818), 100f);
Is("under both", InFmTogether.Aside(B(10, 100, 300, 90), new[] { B(10, 100, 300, 92), B(10, 200, 300, 90) }, 8, 818), 198f);
Is("over it at the foot", InFmTogether.Aside(B(10, 720, 300, 90), new[] { B(10, 720, 300, 90) }, 8, 818), -98f);
Is("beside it nothing moves", InFmTogether.Aside(B(10, 100, 300, 90), new[] { B(400, 100, 300, 90) }, 8, 818), 0f);

Is("a sample goes under the board", InFmTogether.Clear(B(560, 14, 320, 108), new[] { B(540, 6, 390, 70) }, 48, 818), 110f);
Is("no free place, it stays", InFmTogether.Clear(B(10, 100, 300, 600), new[] { B(10, 100, 300, 500) }, 8, 818), 0f);
Is("the space for the names counts only when they meet", InFmTogether.Clear(B(10, 200, 300, 90), new[] { B(10, 100, 300, 90) }, 48, 818), 0f);

// ---- which scenes are off ----
Func<string, string, bool> Has = InFmCfg.OffList.Has; Func<string, string, bool, string> With = InFmCfg.OffList.With;
Is("old word", Has("live", "kick") && Has("live", "rank"), true); Is("half", (Has("kick", "kick"), Has("kick", "rank")), (true, false));
Is("both halves", With("win,kick", "rank", false), "win,live"); Is("one back", With("win,live", "kick", true), "win,rank"); Is("the other back", With("win,rank", "rank", true), "win");
Is("off", With("", "kick", false), "kick"); Is("off twice", With("live", "kick", false), "live"); Is("on already", With("win", "kick", true), "win"); Is("null", With(null, "save", false), "save"); Is("from the web page", Has("kick,rank", "rank"), true);
Is("keys", string.Join(" ", new[] { "k|1", "r|1", "l|1", "c|1", "t|1", "w|1" }.Select(InFmMomentStore.SwitchOf)), "kick kick rank cup cup win");

// ---- the files ----
string dir = Directory.CreateTempSubdirectory("pauseall").FullName; InFmCfg.ConfigFolder = dir;
string F(string id) => Path.Combine(dir, InFmSizeState.FileName(id)); string json = null;
void Wait(Func<bool> done) { for (int i = 0; i < 200 && !done(); i++) Thread.Sleep(10); }
InFmCfg.SaveHttpJson("{\"on\":true,\"ui\":{\"quick\":false,\"cast\":\"long,dir,v2\"},\"pieces\":{\"subcard\":{\"on\":true,\"theirs\":true},\"notice\":{\"on\":true,\"place\":\"tr\"}}}");
json = Directory.GetFiles(dir, "*.json").Single(); JsonElement J() { lock (dir) for (int i = 0; ; i++) try { return JsonDocument.Parse(File.ReadAllText(json)).RootElement; } catch (Exception) when (i < 50) { Thread.Sleep(5); } }
string Ui(string key) => J().GetProperty("ui").TryGetProperty(key, out var v) ? v.ToString() : null;
Is("queued though 빠른 설정 is off", InFmCfg.QueuePieces(new[] { "subcard", "notice" }, false), true); Wait(() => !InFmCfg.QuickBusy); Is("no error", InFmCfg.QuickError ?? "", "");
Is("both off", (J().GetProperty("pieces").GetProperty("subcard").GetProperty("on").GetBoolean(), J().GetProperty("pieces").GetProperty("notice").GetProperty("on").GetBoolean()), (false, false));
Is("the rest of them stays", (J().GetProperty("pieces").GetProperty("subcard").GetProperty("theirs").GetBoolean(), J().GetProperty("pieces").GetProperty("notice").GetProperty("place").GetString(), Ui("cast")), (true, "tr", "long,dir,v2"));
Is("unknown piece", InFmCfg.QueuePieces(new[] { "subcard", "nobody" }, true), false);
InFmCfg.QueueCastAll(false); Is("cast off at once", InFmCfg.GetStr("ui", "cast", ""), "none"); Wait(() => Ui("cast") == "none" && Ui("castwas") != null); Is("cast off in the file", (Ui("cast"), Ui("castwas")), ("none", "long,dir,v2"));
InFmCfg.QueueCastAll(false); InFmCfg.QueueCastAll(true); Wait(() => Ui("cast") != "none"); Is("cast as before", Ui("cast"), "long,dir,v2");
InFmCfg.QueueMoment("kick", false); Is("kick off at once", InFmCfg.MomentIsOff("kick"), true); Is("rank stays", InFmCfg.MomentIsOff("rank"), false); Wait(() => Ui("mooff") == "kick"); Is("in the file", Ui("mooff"), "kick");
InFmCfg.QueueMoment("kick", true); Wait(() => Ui("mooff") == ""); Is("and back", Ui("mooff"), "");
// one of the three asked for = all three; the others not
Is("the corner of the notices", InFmCfg.NoticeId, "push-tr");
InFmCfg.SaveHttpJson("{\"resetPlace\":[\"molive\"]}"); Is("place of all", new[] { "subcard", "molive", "push-tr" }.All(InFmCfg.TakePlaceReset), true); Is("not of another corner", InFmCfg.TakePlaceReset("push-bl"), false);
InFmCfg.SaveHttpJson("{\"resetSize\":[\"subcard\"]}"); Is("size of all", new[] { "subcard", "molive", "push-tr" }.All(InFmCfg.TakeSizeReset), true); InFmCfg.SaveHttpJson("{\"resetSize\":[\"goal\"]}"); Is("goal alone", (InFmCfg.TakeSizeReset("goal"), InFmCfg.TakeSizeReset("subcard")), (true, false));
InFmCfg.SaveHttpJson("{\"setAlpha\":{\"subcard\":60}}"); Is("opacity of all", new[] { "subcard", "molive", "push-tr", "push-bl" }.All(id => InFmCfg.TakeSee(id) == .6f && File.ReadAllText(F(id)) == "-1 -1 a=0.60"), true); Is("goal untouched", InFmCfg.TakeSee("goal"), null);
// 선수 기록 is in the chat until it is switched on here
JsonElement Poll() => JsonDocument.Parse(InFmPushStore.MarkPolled()).RootElement;
Is("nothing to say", Poll().TryGetProperty("rec", out _), false);
InFmPushStore.MarkWebHost("?web=1&cpp=1"); Is("the chat has it", InFmPushStore.ChatPp, true);
InFmPushStore.AskRec("pp", true); InFmPushStore.MarkWebHost("?web=1&cpp=1"); Is("FM no longer stands down", InFmPushStore.ChatPp, false);
var said = Poll().GetProperty("rec"); long turn = said.GetProperty("n").GetInt64(); Is("the page is told", (said.GetProperty("pp").GetBoolean(), said.TryGetProperty("info", out _)), (true, false)); Is("the same turn on the next poll", Poll().GetProperty("rec").GetProperty("n").GetInt64(), turn);
InFmPushStore.AskRec("info", true); said = Poll().GetProperty("rec"); Is("both in one", (said.GetProperty("pp").GetBoolean(), said.GetProperty("info").GetBoolean(), said.GetProperty("n").GetInt64() > turn), (true, true, true));
InFmPushStore.AskRec("pp", false); InFmPushStore.MarkWebHost("?web=1&cpp=1"); Is("undone, the chat has it again", (Poll().GetProperty("rec").GetProperty("pp").GetBoolean(), InFmPushStore.ChatPp), (false, true));
Directory.Delete(dir, true);
Console.WriteLine($"{good}/{good + bad}"); return bad;

sealed class Eye : ICastEye
{
    public bool Ready => true;
    public bool Spot(double x, double y, double high, out float sx, out float sy) { sx = (float)(x * 13); sy = (float)(y * 10); return true; }
    public bool Man(int side, int no, out double x, out double y) { (x, y) = (50, 34); return true; }
}
