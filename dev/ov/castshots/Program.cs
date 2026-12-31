// The small films of the settings window: every broadcast graphic drawn by the code FM runs, with made-up names, ten looks a second.
// usage: dotnet run --project dev/ov/castshots -- <live dir>/mod-ovshots.js
// Format: {kind: {w, h, still, n: [index of each look], f: [[shape or word index, …], …], s: [shape, …]}}; read by player.js here, which is put round it.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;
using SeasonReview;

internal static class Program
{
    // The camera of a match, high over the half way line.
    private sealed class Eye : ICastEye
    {
        public bool Ready => true;
        public bool Spot(double x, double y, double high, out float sx, out float sy) { double far = 1 - y / 68, k = .74 + .26 * (1 - far); sx = (float)(728 + (x - 52.5) * 12.6 * k); sy = (float)(690 - far * 530 * (1.12 - .12 * far) - high * 11 * k); return true; }
        internal bool Lies;   // on the grass: a man stands where the scene has him, only the two of a chase are asked for
        public bool Man(int side, int no, out double x, out double y) { if (Lies) { (x, y) = side == 1 ? (70, 26) : (71.6, 27); return side == 1 ? no == 9 : no == 5; } (x, y) = no switch { 9 => (70, 26), 10 => (60, 40), 7 => (76, 50), _ => (50, 34) }; return true; }
    }
    private static CastPlay.Dot D(double x, double y, bool hot = false) => new() { X = x, Y = y, Hot = hot };
    private static CastStore.Show Show(string kind, string title, string sub, string tag, string note, params (string A, string B, string C, double V, int On)[] rows)
    { var s = new CastStore.Show { Kind = kind, Title = title, Sub = sub, Tag = tag, Note = note, Mark = 9 }; foreach (var r in rows) s.Rows.Add(new CastStore.Row { A = r.A, B = r.B, C = r.C, V = r.V, On = r.On }); return s; }

    private static IEnumerable<CastScene> All()
    {
        CastPlay.Shot Shot(double x, double y, double end, double room, int block, params CastPlay.Dot[] foes) { var s = new CastPlay.Shot { X = x, Y = y, Metres = Math.Round(Math.Sqrt((105 - x) * (105 - x) + (34 - y) * (34 - y))), Room = room, EndY = end, KeeperY = 35.4, In = true, Block = block }; s.Foes.AddRange(foes); return s; }
        yield return new CastWall { S = Shot(84, 31, 32, 3, 3, D(89, 32, true), D(92, 31.6, true), D(95, 33.6, true), D(90, 40), D(86, 22), D(104, 34)), Name = "서도윤", When = "67′" };
        yield return new CastOpen { S = Shot(88, 38, 36, 4.2, 0, D(92, 41), D(93, 30), D(84, 24), D(97, 36), D(104, 34)), Name = "윤태오", When = "73′" };
        yield return new CastMouth { S = Shot(86, 30, 31.2, 3, 0, D(104, 34)), Name = "서도윤", When = "58′" };
        var run = new CastPlay.Run { Metres = 38, Seconds = 5 }; run.Way.AddRange(new[] { D(48, 18), D(58, 19), D(70, 24), D(80, 29), D(85, 33) });
        yield return new CastSprint { S = run, Name = "윤태오", When = "58′", Best = "오늘 가장 긴 질주", Was = "전 34m" };
        var solo = new CastPlay.Solo(); solo.Way.AddRange(new[] { D(58, 22), D(66, 26), D(74, 30), D(83, 33) }); foreach (var (no, x, y) in new[] { (4, 63d, 23d), (6, 71d, 31d), (3, 79d, 30d) }) { solo.Who.Add(no); solo.Beaten.Add(D(x, y, true)); }
        yield return new CastDribble { S = solo, Name = "서도윤", Turn = 2, When = "58′" };
        var back = new CastPlay.Back { Seconds = 3, X0 = 66, Y0 = 20, X = 78, Y = 28, Metres = 27, Men = 3 }; back.Ours.AddRange(new[] { D(76, 27, true), D(80, 31, true), D(79, 24, true), D(66, 40) }); back.Foes.AddRange(new[] { D(82, 28), D(88, 36) }); yield return new CastBack { S = back, When = "31′" };
        var sweep = new CastPlay.Out { X = 23, Y = 30, Metres = 23 }; sweep.Foes.AddRange(new[] { D(26, 33), D(38, 24) }); yield return new CastKeeper { S = sweep, Name = "한지우", When = "39′" };
        var ghost = new CastGhost { S = run, Name = "윤태오", When = "67′" }; ghost.Foes.AddRange(new[] { D(84, 38), D(88, 30), D(92, 36) }); yield return ghost;
        var reel = new CastPlay.Reel { Metres = 17, No = 9 };
        for (int f = 0; f < 18; f++)
        {
            double at = f / 17d; reel.Frames.Add(new CastPlay.Frame { T = f * .2, BallX = f < 13 ? 72 + 17 * f / 13d : 89 + 16 * (f - 12) / 5d, BallY = f < 13 ? 22 + f : 35 - (f - 12) * .4,
                No = new[] { 9, 10, 7, 4, 5, 6, 1 }, Side = new[] { 1, 1, 1, 2, 2, 2, 2 }, X = new[] { 71 + 18 * Math.Min(1, at * 1.3), 70 + 12 * at, 76 + 12 * at, 80 + 9 * at, 84 + 7 * at, 86 + 4 * at, 103 }, Y = new[] { 22 + 13 * Math.Min(1, at * 1.3), 44 - 3 * at, 54 - 5 * at, 27 + 7 * at, 38 - 1 * at, 46 - 3 * at, 34 } });
        }
        yield return new CastAgain(reel) { Name = "서도윤", Title = "위에서 다시 보기", When = "67′" };
        yield return new CastHard { Mark = 94, Block = 3, Metres = 27, Chance = .03, Name = "윤태오", Best = "시즌 10호" };
        yield return new CastScore { Ours = "윤태오", Theirs = "Miller", A = 3, B = 1, FoeNo = 3, Us = true };
        yield return new CastCombo { Passes = 14 }; yield return new CastSiege { Seconds = 42, Record = 31 };
        yield return new CastChase { Name = "윤태오", Foe = "5", Gap = 1.8, Turn = 1, No = 9 }; yield return new CastOne { Name = "윤태오", No = 9 };
        yield return new CastPen { Ours = true, Name = "윤태오", Role = "차는 선수", When = "67′", Fact = "이번 시즌 페널티 3골", Value = "16", Unit = "페널티 능력" };
        yield return new CastFree { S = new CastPlay.Kick { BallX = 76, BallY = 26, GoalX = 105, Metres = 31, Wall = 4 } };
        yield return new CastTail { From = "한지우", To = "윤태오", Metres = 35, Way = { (40, 20), (75, 30) } };
        var flag = new CastPlay.Line { No = 9, Last = 84, X = 85.6, Metres = 1.6, Y = 33, BallX = 60, BallY = 50 }; flag.Foes.AddRange(new[] { D(84, 24, true), D(79, 52), D(76, 10), D(102, 35) }); flag.Mates.AddRange(new[] { D(66, 60), D(70, 14) }); yield return new CastOffside { S = flag, Name = "윤태오", When = "52′" };
        var tries = new CastPlay.Tries { No = 9 }; for (int i = 0; i < 4; i++) tries.All.Add(new CastPlay.Try { X = 66 + 9 * i, Y = 20 + 11 * i, EndX = i == 0 ? 92 : 105, EndY = new[] { 40, 24, 36, 36 }[i], Result = "bmsg"[i], Min = 12 + 19 * i }); yield return new CastBat { S = tries, Turn = 4, Goal = true, Name = "윤태오" };
        yield return new CastWide { S = new CastPlay.Wide { Off = 1.1 }, Name = "서도윤", When = "83′" }; yield return new CastHeld { S = new CastPlay.Held { Us = 1, Them = 3 }, Name = "4번 박건" };
        var pull = new CastPlay.Pull { X0 = 72, Y0 = 34, X1 = 90, Y1 = 52, Room = 6.5, Men = 3 }; pull.Foes.AddRange(new[] { D(67, 28, true), D(77, 29, true), D(71, 40, true), D(94, 20) }); yield return new CastPull { S = pull, Name = "서도윤", To = "이든", When = "58′" };
        var fell = new CastPlay.CrossWatch(); foreach (var (x, y, us) in new[] { (96d, 44d, false), (99, 46, true), (101, 43, true), (97.5, 50, false), (102.5, 47, false), (98, 26, false), (91, 31, true) }) fell.All.Add(new CastPlay.Landing { X = x, Y = y, Ours = us }); int third = fell.Most(out int most); yield return new CastCross { S = fell.All, Third = third, Most = most };
        var path = new CastPath { Path = new CastMath.GoalPath { GoalX = 105, GoalY = 34, Seconds = 9 } }; foreach (var (no, x, y, tx, ty, name) in new[] { (4, 48d, 22d, 58d, 20d, "한지우"), (8, 58d, 20d, 70d, 40d, "박건"), (7, 70d, 40d, 88d, 48d, "이든"), (9, 88d, 48d, 94d, 36d, "윤태오") }) { path.Path.Touches.Add(new CastMath.Touch { No = no, X = x, Y = y, ToX = tx, ToY = ty }); path.Names.Add(name); }
        yield return path;
        yield return new CastFilm { Name = "윤태오", Over = "67′  시즌 9호 골", Under = "도움 서도윤", Hs = "2", As = "1" };
        yield return new CastBoard { Name = "윤태오", When = "67′", Hs = "2", As = "1" };
        yield return new CastDir { Shares = new[] { 43, 17, 40 }, When = "31′" };
        yield return new CastRing { No = 9, Name = "윤태오", Label = "오늘 슈팅", Value = "4번" };
        var tag = new CastTag(); foreach (var (no, name, line, hot) in new[] { (9, "윤태오", "슈팅 4번", true), (10, "서도윤", "키패스 3번", false), (7, "이든", "평점 7.9", false) }) tag.Men.Add(new CastTag.Man { No = no, Name = name, Line = line, Hot = hot }); yield return tag;
        var places = "GK DR DC DC DL DM DM AMR AMC AML ST".Split(' ').ToList(); var seats = CastMath.Seats(places); var xi = new CastXi { Shape = "4-2-3-1" }; string[] who = "한지우 강산 박건 최민 오하늘 정우 임찬 이든 서도윤 문결 윤태오".Split(' ');
        for (int i = 0; i < 11; i++) xi.Men.Add(new CastXi.Man { Name = who[i], Rate = (6.8 + i * .07).ToString("0.0", CultureInfo.InvariantCulture), No = new[] { 1, 2, 4, 5, 3, 6, 8, 7, 10, 11, 9 }[i], Deep = seats[i].Deep, Side = seats[i].Side, Best = i == 10 }); yield return xi;
        var pass = new CastPlay.Pass { Beaten = 5, X0 = 44, Y0 = 26, X1 = 82, Y1 = 38, Metres = 40 }; pass.Foes.AddRange(new[] { D(52, 30, true), D(56, 20, true), D(62, 38, true), D(68, 28, true), D(74, 40, true), D(88, 34), D(90, 26) }); yield return new CastOver { Pass = pass, From = "박건", To = "윤태오", When = "28′" };
        var much = new CastMath.Ring(); for (int i = 0; i < 6; i++) { var l = much.Next(); l.Ms = 1000 + i * 250; l.Slice = i; l.BallX = 70; l.BallY = 58; l.Men = 0; foreach (var (no, side, x, y) in new[] { (2, 1, 70d, 58d), (7, 1, 80d, 63d), (8, 1, 76d, 50d), (3, 2, 84d, 58d), (5, 2, 92d, 40d), (4, 2, 90d, 30d) }) { l.No[l.Men] = no; l.Side[l.Men] = side; l.X[l.Men] = x; l.Y[l.Men] = y; l.Men++; } much.Take(); }
        if (CastPlay.Free(much, true) is { } free) yield return new CastMore { S = free, When = "52′" };
        var count = new CastPlay.Break { Seconds = 7, Metres = 62 }; count.Way.AddRange(new[] { D(34, 40), D(52, 30), D(72, 26), D(92, 32) }); count.Foes.AddRange(new[] { D(80, 30), D(88, 38), D(104, 34) }); yield return new CastCount { S = count, When = "41′" };
        var turn = new CastTurn { From = "4-2-3-1", To = "3-5-2", When = "62′" }; double[] a0 = { 6, 24, 22, 22, 24, 40, 40, 60, 58, 60, 74 }, b0 = { 34, 60, 42, 26, 8, 42, 26, 58, 34, 10, 34 }, a1 = { 6, 44, 22, 20, 44, 40, 40, 72, 50, 22, 74 }, b1 = { 34, 62, 48, 34, 6, 44, 24, 42, 34, 20, 26 }; for (int i = 0; i < 11; i++) turn.Seats.Add(new CastPlay.Seat { X0 = a0[i], Y0 = b0[i], X1 = a1[i], Y1 = b1[i] }); yield return turn;
        yield return new CastAfter { When = "70′", S = new CastPlay.After { Title = "공격형으로 바꾼 뒤 10분", Shots0 = 1, Shots1 = 4, Xg0 = .08, Xg1 = .52 } };
        var table = Show("tower", "", "", "프리미어리그", "", ("2", "블루 유나이티드", "2", 0, 0), ("3", "우리 팀", "4", 2, 1), ("4", "레드 시티", "3", 1, 0)); foreach (var (r, w, x) in new[] { (0, 66, 66), (1, 63, 61), (2, 62, 62) }) { table.Rows[r].W = w; table.Rows[r].X = x; } yield return new CastTower { S = table };
        var lead = Show("lead", "윤태오", "", "프리미어리그", "", ("1", "Moretti", "1", 0, 0), ("2", "윤태오", "4", 3, 1), ("3", "Keller", "2", 1, 0), ("4", "Duarte", "3", 2, 0)); foreach (var (r, w, x) in new[] { (0, 18, 18), (1, 16, 15), (2, 15, 15), (3, 15, 15) }) { lead.Rows[r].W = w; lead.Rows[r].X = x; } yield return new CastLead(lead);
        var way = Show("run", "여기까지 온 길", "", "우리 컵", "", ("3라운드", "2-1", "", 0, 0), ("4라운드", "3-0", "", 0, 0), ("5라운드", "1-1", "승부차기", 0, 0), ("8강", "", "", 0, 1), ("준결승", "", "", 0, 2), ("결승", "", "", 0, 2)); yield return new CastRun { S = way };
        yield return new CastPoint { S = Show("point", "우승 포인트", "한 골 더 넣으면 우승 확정", "", "") };
        yield return new CastDuel { S = Show("duel", "윤태오", "Miller", "우리 공격수", "상대 수비수", ("14", "시즌 골", "2", 0, 1), ("7.4", "평점", "7.1", 0, 1), ("16", "스피드", "13", 0, 1), ("11", "몸싸움", "16", 0, 2)) };
        yield return new CastRace { S = Show("race", "작년보다 9점 많아요", "30경기까지", "리그", "", ("", "올해 우리", "", 61, 1), ("", "작년 우리", "", 52, 0), ("", "우리 최고 시즌", "", 58, 0)) };
        var climb = Show("climb", "8라운드 만에 7위에서 4위로", "최근 8라운드", "프리미어리그", "", ("3", "블루 유나이티드", "2,2,3,4,3,2,3,3", 0, 0), ("4", "우리 팀", "7,7,6,5,6,5,4,4", 0, 1), ("5", "레드 시티", "4,3,2,2,4,4,5,5", 0, 0), ("6", "그린 로버스", "5,6,7,7,7,6,7,6", 0, 0)); yield return new CastClimb { S = climb };
        var flow = Show("flow", "흐름이 넘어왔어요", "우리", "", "상대"); for (int i = 0; i < 20; i++) flow.Rows.Add(new CastStore.Row { V = i < 11 ? -2 - 2 * Math.Sin(i * .5) : 1 + (i - 11) * .5, A = i % 10 == 4 ? (i + 1) * 3 + "′" : "" }); flow.At = 11; yield return new CastFlip { S = flow };
    }

    private static int Main(string[] args)
    {
        var sb = new StringBuilder("{"); var c = CultureInfo.InvariantCulture; int n = 0;
        foreach (var scene in All())
        {
            // First through all looks: how much of the screen it takes. A card alone, also where a line on the grass goes with it; what lies on the grass only with the whole screen.
            float x0 = 1e9f, y0 = 1e9f, x1 = 0, y1 = 0; double end = Math.Min(scene.Length - .45, 5.2); bool wide = scene is CastFilm, loose = scene is CastRing or CastTag or CastBoard;   // loose: no card of its own, so as much as its drawing takes
            var k = new CastInk(); var eye = new Eye { Lies = CastLay.Marks(scene) != null }; if (eye.Lies) { var turf = new CastTurf(); if (!CastLay.Fits(scene, turf, eye, out _)) throw new InvalidOperationException(scene.Kind + " does not fit"); turf.Fresh(); scene.Turf = turf; loose = true; end = Math.Min(end, 4.7); }
            int looks = (int)(end * 10) + 1;
            for (int i = 0; i < looks; i++) { k.Begin(1456, 818); scene.Frame(k, new CastTone(), eye, i / 10f); if (eye.Lies) Bare(k); if (loose && i == 25) { for (int j = 0; j < k.Points.Count; j += 2) { x0 = Math.Min(x0, k.Points[j] - 14); x1 = Math.Max(x1, k.Points[j] + 14); y0 = Math.Min(y0, k.Points[j + 1] - 14); y1 = Math.Max(y1, k.Points[j + 1] + 14); } } if (k.Body.W > 0 && i > 8) { x0 = Math.Min(x0, k.Body.X); y0 = Math.Min(y0, k.Body.Y); x1 = Math.Max(x1, k.Body.X + k.Body.W); y1 = Math.Max(y1, k.Body.Y + k.Body.H); } }
            if (wide || x1 <= x0) { x0 = y0 = 0; x1 = 1456; y1 = 818; }
            float zoom = wide || eye.Lies ? 1f : 2f;   // half units for a card: it is shown nearly as large as it is
            var index = new Dictionary<string, int>(); var store = new List<string>(); var frames = new List<string>(); var order = new List<int>(); var known = new Dictionary<string, int>();
            for (int i = 0; i < looks; i++)
            {
                k.Begin(1456, 818); scene.Frame(k, new CastTone(), eye, i / 10f); if (eye.Lies) Bare(k); var now = new List<int>();
                int Put(string one) { if (!index.TryGetValue(one, out int at)) { at = index[one] = store.Count; store.Add(one); } return at; }
                string N(float v) => ((int)Math.Round(v * zoom)).ToString(c);
                foreach (var s in k.Shapes)
                {
                    float l = 1e9f, u = 1e9f, r = -1e9f, d = -1e9f; for (int j = 0; j < s.Count; j++) { float px = k.Points[s.From + 2 * j], py = k.Points[s.From + 2 * j + 1]; l = Math.Min(l, px); r = Math.Max(r, px); u = Math.Min(u, py); d = Math.Max(d, py); }
                    if (!wide && (r < x0 || l > x1 || d < y0 || u > y1)) continue;
                    var p = new StringBuilder("[").Append(s.Rgb.ToString(c)).Append(',').Append(Math.Round(s.A * 20) / 20 is var a ? a.ToString("0.##", c) : "").Append(',').Append(s.Wide > 0 ? (s.Closed ? -s.Wide * zoom : s.Wide * zoom).ToString("0.#", c) : "0"); if (a < .04) continue;
                    int lx = int.MinValue, ly = 0; for (int j = 0; j < s.Count; j++) { if (s.Cuts > 0 && k.Breaks.IndexOf(j, s.CutFrom, s.Cuts) >= 0) p.Append(",null"); int px = (int)Math.Round((k.Points[s.From + 2 * j] - x0) * zoom), py = (int)Math.Round((k.Points[s.From + 2 * j + 1] - y0) * zoom); if (px == lx && py == ly) continue; p.Append(',').Append(lx == int.MinValue ? px : px - lx).Append(',').Append(lx == int.MinValue ? py : py - ly); lx = px; ly = py; }
                    now.Add(Put(p.Append(']').ToString()));
                }
                foreach (var w in k.Words) if (w.A > .04) now.Add(Put("[" + JsonSerializer.Serialize(w.Text, new JsonSerializerOptions { Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping }) + "," + N(w.X - x0) + "," + N(w.Y - y0) + "," + N(w.W) + "," + N(w.Size) + "," + (Math.Round(w.A * 20) / 20).ToString("0.##", c) + "," + w.Rgb + "," + w.Align + "]"));
                string look = Runs(now); if (!known.TryGetValue(look, out int f)) { f = known[look] = frames.Count; frames.Add(look); } order.Add(f);
            }
            sb.Append(n++ > 0 ? "," : "").Append("\n\"" + scene.Kind + "\":{\"w\":" + (int)((x1 - x0) * zoom) + ",\"h\":" + (int)((y1 - y0) * zoom) + ",\"n\":[" + string.Join(",", order) + "],\"f\":[" + string.Join(",", frames) + "],\"s\":[" + string.Join(",", store) + "]}");
            Console.WriteLine(scene.Kind + " " + frames.Count + " looks, " + store.Count + " shapes, " + store.Sum(s => s.Length) / 1024 + " KB");
        }
        string player = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "player.js")), data = sb.Append("\n}").ToString().Replace("\n", "").Replace("\\", "\\\\").Replace("'", "\\'");
        File.WriteAllText(args[0], player.Replace("/*DATA*/", "'" + data + "'")); return 0;
    }
    // What lies on the grass is shown without the line at the bottom left: the settings say beside it what it is.
    private static void Bare(CastInk k)
    {
        var b = k.Body; bool In(CastInk.Shape s) { for (int i = 0; i < s.Count; i++) { float x = k.Points[s.From + i * 2], y = k.Points[s.From + i * 2 + 1]; if (x < b.X - 60 || x > b.X + b.W + 1 || y < b.Y - 1 || y > b.Y + b.H + 1) return false; } return true; }
        int n = k.Shapes.Count; while (n > 0 && In(k.Shapes[n - 1])) n--; if (n < k.Shapes.Count) { int at = k.Shapes[n].From; k.Shapes.RemoveRange(n, k.Shapes.Count - n); k.Points.RemoveRange(at, k.Points.Count - at); }
        k.Words.RemoveAll(w => w.Y > b.Y && w.Y < b.Y + b.H && w.X >= b.X - 60 && w.X < b.X + b.W); k.Body = default;
    }
    // 4,5,6,7 → 4,-3 (three more after it): most looks are long runs
    private static string Runs(List<int> all) { var o = new List<int>(); for (int i = 0; i < all.Count; i++) { int j = i; while (j + 1 < all.Count && all[j + 1] == all[j] + 1) j++; o.Add(all[i]); if (j > i) o.Add(i - j); i = j; } return "[" + string.Join(",", o) + "]"; }
}
