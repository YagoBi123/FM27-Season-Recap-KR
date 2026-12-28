using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // recap-draw-v9 (coordinator 12-23: 데이터 그래픽 must look like the app's page): chapters 1 and 2 in that look are one picture laid
    // out as the web page (BoardArt.Graph.cs). Everything comes from what the ordinary chapter reads; every club's round-by-round
    // place comes from Yagobi's own table read (LivePublished.LabResults, the same numbers as the web's /api/lab/teams) when it is
    // there, else our own positions, else our points. The ordinary boxes stay one click away under '모든 기록', so nothing is lost.
    internal sealed partial class ReportPanel
    {
        private bool _a3GraphAll;   // '모든 기록 펼치기' under the picture, for this session

        /// <summary>True when the chapter is drawn as the app's page (v9: chapters 1 and 2 in 데이터 그래픽; v10: every chapter, every
        /// paint look). Chapter 3 keeps its roster, pitches and cards as boxes under the picture; the others fold theirs under '모든 기록'.</summary>
        private bool A3PaintedGraph(VisualElement host, int index)
        {
            if (index < 0 || index > 6 || _a3Paint == 0 || _a3PaintBroken || _a3Mid || LiveMatch.LiveNow || RxWidth < 900f || _rxPixelsPerUnit <= 0f) return false;
            A3DropPaint(keep: index == 2);
            BoardArt.GPage page;
            try
            {
                page = index switch { 0 => A3GraphOne(), 1 => A3GraphTwo(), 2 => A3GraphThree(), 3 => A3GraphFour(), 4 => A3GraphFive(), 5 => A3GraphSix(), _ => A3GraphSeven() };
            }
            catch (Exception e) { Plugin.L.LogWarning("[recap-draw] graph page " + (index + 1) + ": " + e.Message); page = null; }
            if (page == null) return false;
            var look = A3PageLook;
            page.Look = look;
            if (look == BoardArt.PageLook.Cast) { page.Ground = A3AirGround(); page.Crest = Rx.Cover.Club ?? Rx.Data.Club; page.Right = A3AirRight(); if (index == 0) page.Air = A3AirOne(page, A3GraphRead()); }
            float width = A3GraphWidth(page, index), scale = Mathf.Clamp(width * _rxPixelsPerUnit / page.Width, .6f, 2.4f);
            var image = new VisualElement { pickingMode = PickingMode.Ignore };
            image.style.width = new StyleLength(width);
            image.style.height = new StyleLength(width * BoardArt.GraphHeight(page) / page.Width);
            image.style.flexShrink = new StyleFloat(0f);
            image.style.alignSelf = new StyleEnum<Align>(Align.Center);   // v11: a page narrower than the panel sits in the middle
            image.style.position = new StyleEnum<Position>(Position.Relative);
            host.Add(image);
            var job = new A3PaintJob { Bind = _rxBinding, Letters = ArtLetters(), Graph = page, Look = look, Image = image, Width = width, Scale = scale };
            A3GraphRefit(job, page, index);
            if (index == 2)
            {
                // chapter 3 rebuilds on every pick or sort: the same picture is kept, a new player's is painted over the old one
                job.Part = "graph"; job.Key = page.Width + "|" + page.Face + "|" + page.Head1 + "|" + page.Head2 + "|" + string.Join("/", page.Kpis.Select(k => k.Value));
                var kept = _a3Keep.FirstOrDefault(j => j.Part == "graph" && j.Look == look && Math.Abs(j.Width - width) < .5f && j.Texture != null);
                if (kept != null)
                {
                    _a3Keep.Remove(kept);
                    var taken = kept.Texture; kept.Texture = null;   // v12: the texture now belongs to this job alone
                    SetPicture(image, taken);
                    if (kept.Key == job.Key) { job.Texture = taken; job.Slots = kept.Slots; job.Done = true; A3PaintSlots(job); }
                    else job.Old = taken;
                }
                else image.style.backgroundColor = new StyleColor(A3PageBack(look));
                _a3Paints.Add(job);
                var hero = _a3Hero; _a3Hero = null; _a3GraphTop = true;
                try { A3Players(host); }   // the roster, sorting, pitches and the best-XI cards; its hero part is the picture above
                finally { _a3GraphTop = false; _a3Hero = hero; }
                return true;
            }
            image.style.backgroundColor = new StyleColor(A3PageBack(look));
            _a3Paints.Add(job);
            // 모든 기록: the chapter's ordinary boxes, as the app folds its old cards under the page
            var fold = RxLine(host, RxRow, RxGap);
            RxLabel(fold, "모든 기록", 18f, TextColor, true, 0f);
            string[] what = { "다음 일정, 시즌 성적표, 홈과 원정, 대회별 기록", "리그 순위표, 작년과 비교, 대회별 성적, 컵 대회", "",
                "영입과 방출 명세, 예산, 주급 순위, 계약", "연속 기록, 월별 기록, 시즌 최다와 최소, 업적", "관중 기록, 팬과 이사회, 신문 기사, 팬 게시판", "남은 경기, 강등권과 차이, 계약 만료, 자리별 인원" };
            RxLabel(fold, what[index], 14f, DimColor, false, 1f);
            RxButton(fold, _a3GraphAll ? "접기" : "펼치기", () => { _a3GraphAll = !_a3GraphAll; RxRefresh(); }, _a3GraphAll);
            if (_a3GraphAll)
            {
                var hero = _a3Hero; _a3Hero = null;   // the picture already has the headline
                try
                {
                    if (index == 0)
                    {
                        A3Board(host);
                        _a3CoverStage = A3HasStage;
                        try { A3Home(host); } finally { _a3CoverStage = false; }
                    }
                    else A3DrawChapter(host, index);
                }
                finally { _a3Hero = hero; }
            }
            return true;
        }

        // v11 (jacob 12-23 PC photo "너무 한눈에안들어오게 큰거는"): the picture used the panel's whole width, so on a wide screen one
        // page was taller than the screen. 한 화면 (default) fits the whole page in the panel's height; 보통 is a third bigger; 크게
        // is the old full width. Never so small that the smallest letters (13 page units) fall under ~11.5 screen pixels.
        private int _a3GraphSize;   // 0 한 화면, 1 넓게, 2 보통, 3 크게 (button order); for this session, like 결산 모양
        private static readonly string[] A3GraphSizeNames = { "한 화면", "넓게", "보통", "크게" };

        // v15 (PC 6d6d881c: 17% empty on each side, small letters, ch1's bottom row cut): the page is laid out wider for a wide window
        // (1600–2800 units, small charts flow into fewer rows) and the width that draws letters biggest while the whole page still
        // fits is taken. The room leaves the chapter's title row and the 모든 기록 row on screen.
        // v18 (PC fa38835a: '한 화면' still scrolled on ch1/3/4/5/7, '숫자로 남은 시즌' below the fold): the panel height is a guess, so
        // the first layout measures the real room (the scroll view's height below the picture's top, less the 모든 기록 row) and the
        // page, not yet painted, is made smaller to fit. The room is remembered per chapter, size and panel size for the next build.
        private string A3FitKey(int index) => index + "|" + _a3GraphSize + "|" + _a3Paint + "|" + Mathf.RoundToInt(RxHeight) + "|" + Mathf.RoundToInt(RxWidth);

        private void A3GraphRefit(A3PaintJob job, BoardArt.GPage page, int index)
        {
            if (_a3GraphSize >= 2 || job.Done) return;   // 보통 and 크게 are meant to be bigger than the screen
            var image = job.Image;
            string key = A3FitKey(index);
            job.HoldUntil = DateTime.UtcNow.AddSeconds(.8);   // the worker waits for the measure (at most 0.8 s)
            bool measured = false;
            EventCallback<GeometryChangedEvent> fit = null;
            fit = DelegateSupport.ConvertDelegate<EventCallback<GeometryChangedEvent>>(new Action<GeometryChangedEvent>(_ =>
            {
                if (measured || job.Done || job.Job != null || image.panel == null || image.layout.height <= 1f) return;
                var view = FreshCurrentScroll();
                if (view == null || view.contentViewport.layout.height <= 1f) return;
                measured = true;
                image.UnregisterCallback(fit, TrickleDown.NoTrickleDown);
                float top = image.worldBound.yMin - view.contentContainer.worldBound.yMin;
                float room = view.contentViewport.layout.height - top - (index == 2 || index >= 10 ? 8f : RxUnit(RxRow) + RxGap + 8f);
                float h = image.layout.height;
                if (room > 100f) _a3Room[key] = room;
                if (h > room + 1f && room > 100f)
                {
                    float w = A3GraphPick(page, room);   // may also pick a wider layout (page.Width); the page is not painted yet
                    job.Width = w; job.Scale = Mathf.Clamp(w * _rxPixelsPerUnit / page.Width, .6f, 2.4f);
                    image.style.width = new StyleLength(w);
                    image.style.height = new StyleLength(w * BoardArt.GraphHeight(page) / page.Width);
                }
                job.HoldUntil = DateTime.MinValue;
            }));
            image.RegisterCallback(fit, TrickleDown.NoTrickleDown);
        }

        // v19 (PC 00121563: '한 화면' still scrolled on ch1/4/5/7: the 1600 layout is tall and the letters' floor stopped the cut,
        // while '넓게' fitted). Now both always fit the height. 한 화면: the layout (page width 1600–2800) that gives the biggest
        // letters with the whole page on screen; of equal ones the narrowest, so the page sits gathered in the middle (the 1600 page
        // when it fits, as jacob liked). 넓게: the narrowest layout that fills the panel's width and still fits the height.
        // The room is the real one measured last time for this chapter and panel, else a guess.
        private readonly Dictionary<string, float> _a3Room = new();

        private float A3GraphWidth(BoardArt.GPage page, int index = -1)
        {
            float room = index >= 0 && _a3Room.TryGetValue(A3FitKey(index), out var seen) ? seen : RxUnit(RxHeight) - RxUnit(RxRow) * 2.4f - 16f;
            return A3GraphPick(page, room);
        }

        private float A3GraphPick(BoardArt.GPage page, float room)
        {
            float full = RxUnit(RxWidth);
            page.Width = 1600f;
            if (_a3GraphSize == 3) return full;
            float Fit(float pw) { page.Width = pw; return room / Math.Max(1f, BoardArt.GraphHeight(page)); }
            if (_a3GraphSize == 2) return Math.Min(full, Math.Min(full / 1600f, Fit(1600f)) * 1600f * 1.3f);
            if (_a3GraphSize == 1)
                for (float pw = 1600f; pw <= 2800f; pw += 200f)
                    if (Fit(pw) >= full / pw) return full;   // page.Width stays at this pw
            bool wide = page.Rows.Any(r => r.Any(g => g.Kind == "awards"));   // award-wide-v1: with letters just as big, the page of the awards takes the wider layout, so its sides are not empty
            float bestS = 0f, bestW = 1600f;
            for (float pw = 1600f; pw <= 2800f; pw += 200f)
            {
                float s = Math.Min(full / pw, Fit(pw));
                if (s > bestS * (wide ? .999f : 1.02f)) { bestS = s; bestW = pw; }
            }
            page.Width = bestW;
            float least = .5f / Math.Max(.01f, _rxPixelsPerUnit);   // a very small window scrolls rather than shrinking letters below ~6.5 px
            return Math.Min(full, Math.Max(least, bestS) * bestW);
        }

        private void A3GraphSizeOptions(VisualElement page)
        {
            var row = RxLine(page, RxRow, RxGap);
            RxLabel(row, "그림 크기", 16f, DimColor);
            for (int i = 0; i < A3GraphSizeNames.Length; i++)
            {
                int size = i;
                RxButton(row, A3GraphSizeNames[i], () => { _a3GraphSize = size; if (_model != null) Render(_model, _pageIndex); else A3Reflow(); }, _a3GraphSize == size);
            }
        }

        // v13 (PC 19b77dff, 5월 3일: '중간 결산', '지금 15위' with every league game played): FM can still list a cup or play-off
        // fixture, so SeasonComplete stays false; the league itself is over
        // v14 (PC c903ebfa: the quiet pre-read right after a load read no fixtures, so '리그 0경기 남음' with 2 left): no fixtures left
        // counts only when the league games played reach a double round robin of the table; otherwise the games left come from it
        private int A3LeaguePlayed => Rx.Cover.Total?.Played ?? Rx.Data.Matches.Count(m => m.League && !m.Friendly);
        private int? A3LeagueFull => Rx.Data.LeagueSize is int teams && teams > 2 ? (teams - 1) * 2 : null;
        // v16: only a read taken too early (no fixtures, no line-ups: PartialRead) is doubted; a league with fewer games than a
        // double round robin (single round robin, conferences) ends normally
        private bool A3EarlyRead => PartialRead(_model);
        private bool A3LeagueOver => Rx.Data.LeagueFixturesRemaining == 0 && A3LeaguePlayed > 0 && !A3EarlyRead;
        private int A3LeagueLeft(A3Race race) => race.Left ?? (Rx.Data.LeagueFixturesRemaining > 0 ? Rx.Data.LeagueFixturesRemaining :
            A3EarlyRead && A3LeagueFull is int full && full > A3LeaguePlayed ? full - A3LeaguePlayed : 0);

        // ---------- what both pages read ----------
        private sealed class A3GraphData
        {
            internal RecapRcx.FlowStanding[] Table; internal int Me = -1, Teams, Pos, Points, Left, Up, Down;
            internal LeagueRecord Total; internal MatchResult[] Games;
            internal int[][] Places, Behind;   // per club (table order), after each of our league games; null when not read
            internal int[] Ours;               // our places, from the clubs' read or our own chart
        }

        private A3GraphData A3GraphRead()
        {
            var v = Rx.Cover; var d = Rx.Data; var race = new A3Race(Rx);
            if (!race.CompleteTable || v.Total == null || v.Total.Played <= 0 || v.Position is not int pos) return null;
            var g = new A3GraphData { Table = race.Table, Teams = race.Table.Length, Pos = pos, Points = v.Points ?? v.Total.Points, Total = v.Total,
                Left = A3LeagueLeft(race), Games = Rx.Flow.Matches };
            g.Me = Array.FindIndex(g.Table, t => t.IsOurs);
            if (g.Me < 0) return null;
            g.Up = race.Bands.Playoff > 0 ? race.Bands.Playoff : race.Bands.Promotion;
            g.Down = race.Bands.Relegation;
            A3GraphClubs(g, d);
            // v12 (PC 19b77dff: "시즌 내내 15위" from a few days of saved places): our own saved places count only when they cover
            // most of the season; otherwise the chapter shows the points line and no best/worst place
            if (g.Ours == null && Rx.Flow.HasPositions)
            {
                var saved = Rx.Flow.Rounds.Where(r => r.Position > 0).Select(r => r.Position.Value).ToArray();
                if (saved.Length >= Math.Max(5, (int)Math.Ceiling(g.Total.Played * .6))) g.Ours = saved;
            }
            return g;
        }

        // Every club's place after each of our games, from Yagobi's table read (as the web's flow()).
        private static void A3GraphClubs(A3GraphData g, SeasonData d)
        {
            var lab = LivePublished.LabResults;
            if (lab == null || lab.Teams.Length != g.Teams || !string.Equals(lab.Division, d.Division, StringComparison.OrdinalIgnoreCase)) return;
            var rows = new LivePublished.LabTeam[g.Teams];
            for (int i = 0; i < g.Teams; i++)
            {
                var name = g.Table[i].Team;
                var found = g.Table[i].IsOurs ? lab.Teams.FirstOrDefault(t => t.Mine == 1) : lab.Teams.FirstOrDefault(t => string.Equals(t.Name, name, StringComparison.OrdinalIgnoreCase));
                if (found == null || rows.Contains(found)) return;
                rows[i] = found;
            }
            var days = rows[g.Me].Games.Select(x => x.Day).OrderBy(x => x).ToArray();
            if (days.Length < 3 || days.Length != g.Total.Played) return;
            int n = g.Teams; var at = new int[n]; var pts = new int[n]; var gd = new int[n]; var gf = new int[n];
            var games = rows.Select(r => r.Games.OrderBy(x => x.Day).ToArray()).ToArray();
            g.Places = new int[n][]; g.Behind = new int[n][];
            for (int i = 0; i < n; i++) { g.Places[i] = new int[days.Length]; g.Behind[i] = new int[days.Length]; }
            for (int r = 0; r < days.Length; r++)
            {
                bool last = r == days.Length - 1;
                for (int i = 0; i < n; i++)
                    while (at[i] < games[i].Length && (games[i][at[i]].Day <= days[r] || last))
                    {
                        var x = games[i][at[i]++];
                        pts[i] += x.Gf > x.Ga ? 3 : x.Gf == x.Ga ? 1 : 0; gd[i] += x.Gf - x.Ga; gf[i] += x.Gf;
                    }
                var order = Enumerable.Range(0, n).ToArray();
                if (!last) order = order.OrderByDescending(i => pts[i]).ThenByDescending(i => gd[i]).ThenByDescending(i => gf[i]).ThenBy(i => i).ToArray();
                int top = order.Max(i => last ? g.Table[i].Points ?? pts[i] : pts[i]);
                for (int j = 0; j < n; j++) g.Places[order[j]][r] = j + 1;
                for (int i = 0; i < n; i++) g.Behind[i][r] = (last ? g.Table[i].Points ?? pts[i] : pts[i]) - top;
            }
            g.Ours = g.Places[g.Me];
        }

        private static string A3Rate(double x) => x.ToString("0.00", CultureInfo.InvariantCulture);
        /// <summary>The rank as the app writes it: level with another club = "공동 N위".</summary>
        private static string A3RankSay(A3GraphData g, Func<RecapRcx.FlowStanding, double> f)
        {
            double mine = f(g.Table[g.Me]); return (g.Table.Count(t => Math.Abs(f(t) - mine) < 1e-9) > 1 ? "공동 " : "") + A3RankOf(g, f) + "위";
        }
        private static int A3RankOf(A3GraphData g, Func<RecapRcx.FlowStanding, double> f)
        {
            double mine = f(g.Table[g.Me]); return 1 + g.Table.Count(t => f(t) > mine + 1e-9);
        }
        private static string A3Span(MatchResult[] games, int from, int count) =>
            $"{from + 1}–{from + count}R {games.Skip(from).Take(count).Count(m => m.Outcome == 'W')}승 {games.Skip(from).Take(count).Count(m => m.Outcome == 'D')}무 {games.Skip(from).Take(count).Count(m => m.Outcome == 'L')}패";

        // ---------- chapter 1 ----------
        private BoardArt.GPage A3GraphOne()
        {
            var g = A3GraphRead(); if (g == null) return null;
            var d = Rx.Data; var t = g.Total; var table = g.Table; int pos = g.Pos, pred = d.MediaPrediction ?? 0;
            var p = new BoardArt.GPage { Club = Rx.Cover.Club ?? d.Club, League = (Rx.Cover.League ?? d.Division) + " · " + t.Played + "경기" };
            string now = A3LeagueOver ? "최종 " : "지금 ";   // v13 (PC 19b77dff: '지금 15위' after the last league game)
            (p.Head1, p.Head2) = pred > 0 && pred != pos ? (pred + "위라던 팀,", now + pos + "위.") : pred == pos ? ("예상 그대로,", now + pos + "위.") : (p.Club + ",", now + pos + "위.");
            var sub = new List<string>();
            if (pred > 0 && pred != pos) sub.Add($"언론 예상보다 {Math.Abs(pred - pos)}계단 {(pred > pos ? "위" : "아래")}에 있어요.");
            string Near(RecapRcx.FlowStanding o) { int gap = (o.Points ?? 0) - g.Points; return $"{o.Position}위 {o.Team}{(gap == 0 ? "와 같은 승점" : gap > 0 ? $"와는 {gap}점 차" : $"보다 {-gap}점 앞")}"; }
            var near = new List<string>();
            if (g.Me > 0) near.Add(Near(table[g.Me - 1]));
            if (g.Down > 0 && pos < g.Down) near.Add("강등권 " + Near(table[g.Down - 1]));
            else if (g.Me + 1 < table.Length) near.Add(Near(table[g.Me + 1]));
            if (near.Count > 0) sub.Add(string.Join(", ", near) + "예요.");
            p.Sub = sub.ToArray();
            double Per(RecapRcx.FlowStanding s, int x) => s.Record != null && s.Record.Played > 0 ? x / (double)s.Record.Played : 0;
            int maxPts = table.Max(s => s.Points ?? 0), maxGf = table.Max(s => s.Record?.GoalsFor ?? 0), maxGa = table.Max(s => s.Record?.GoalsAgainst ?? 0);
            p.Kpis = new[]
            {
                ("승점", g.Points.ToString(), "점", g.Points / (float)Math.Max(1, maxPts), "리그 " + A3RankSay(g, s => s.Points ?? 0)),
                ("득점", t.GoalsFor.ToString(), "골", t.GoalsFor / (float)Math.Max(1, maxGf), "리그 " + A3RankSay(g, s => s.Record?.GoalsFor ?? 0)),
                ("실점", t.GoalsAgainst.ToString(), "골", 1f - t.GoalsAgainst / (float)Math.Max(1, maxGa) * .85f, "적은 순서 " + A3RankSay(g, s => -(s.Record?.GoalsAgainst ?? 0))),
                ("승률", (t.Won * 100.0 / t.Played).ToString("0.0", CultureInfo.InvariantCulture), "%", t.Won / (float)t.Played, "리그 " + A3RankSay(g, s => Per(s, s.Record?.Won ?? 0))),
            };
            // the big chart: every club's place, or ours, or our points
            int[] closest = Enumerable.Range(0, table.Length).Where(i => i != g.Me).OrderBy(i => Math.Abs((table[i].Points ?? 0) - g.Points)).ThenBy(i => Math.Abs(i - g.Me)).Take(2).ToArray();
            var big = new BoardArt.GChart { Teams = g.Teams, Up = g.Up, Down = g.Down,
                List = table.Select((s, i) => (s.Position, s.Team, (s.Points ?? 0).ToString(), i == g.Me, g.Places != null && closest.Contains(i))).ToArray() };
            if (g.Ours != null && g.Ours.Length >= 3)
            {
                big.Kind = "bump";
                if (g.Places != null) { big.Pos = g.Places; big.Ours = g.Me; big.Near = closest; }
                else { big.Pos = new[] { g.Ours }; big.Ours = 0; }
                int worst = g.Ours.Max(), best = g.Ours.Min(), at = Array.LastIndexOf(g.Ours, worst);
                big.Title = worst == best ? $"시즌 내내 {best}위" : worst <= g.Teams / 3 ? $"한 번도 {worst}위 밖으로 나가지 않았다" : $"가장 높이 {best}위, 가장 낮게 {worst}위";
                big.Sub = g.Places != null ? $"우리가 한 경기를 치를 때마다 다시 매긴 {g.Teams}팀의 순위" : "라운드마다 달라진 우리 순위";
                big.Marks = new[] { (at, $"가장 낮았던 {worst}위", true) };
                var legend = new List<(string, int)> { (p.Club, 0) };
                if (g.Places != null) legend.Add((string.Join(", ", closest.Select(i => table[i].Team)), 1));
                if (g.Up > 0) legend.Add(("승격 자리", 2));
                big.Legend = legend.ToArray();
            }
            else
            {
                big.Kind = "climb";
                var line = Rx.Flow.Rounds.Select(r => (float)r.Points).ToArray();
                if (line.Length < 2) { int sum = 0; line = g.Games.Select(m => (float)(sum += m.Outcome == 'W' ? 3 : m.Outcome == 'D' ? 1 : 0)).ToArray(); }
                big.V = line;
                var guides = new List<(float, string)> { (table[0].Points ?? 0, $"1위 {table[0].Team} {table[0].Points}") };
                if (g.Up > 1 && g.Up != pos) guides.Add((table[g.Up - 1].Points ?? 0, $"{g.Up}위 {table[g.Up - 1].Team} {table[g.Up - 1].Points}"));
                if (g.Down > 0 && g.Down != pos) guides.Add((table[g.Down - 1].Points ?? 0, $"{g.Down}위 {table[g.Down - 1].Team} {table[g.Down - 1].Points} · 강등권"));
                big.Guides = guides.ToArray();
                big.Title = $"{t.Played}경기에서 승점 {g.Points}";
                big.Sub = "경기마다 쌓인 우리 승점 · 점선은 지금 순위표의 승점";
                big.Legend = new[] { (p.Club, 0) };
                big.AxisRight = line.Length + "R";
            }
            p.Big = big;

            var games = g.Games;
            var row1 = new List<BoardArt.GChart>();
            if (games.Length >= 3)
            {
                int won = games.Count(m => m.Outcome == 'W'), one = games.Count(m => m.GoalsFor - m.GoalsAgainst == 1);
                row1.Add(new BoardArt.GChart { Kind = "margins", Title = $"{won}번 이겼고, 한 골 차 승리는 {one}번", Sub = "경기마다 몇 골 차였는지",
                    V = games.Select(m => (float)(m.GoalsFor - m.GoalsAgainst)).ToArray(), AxisRight = games.Length + "R" });
            }
            var played = table.Where(s => s.Record != null && s.Record.Played > 0).ToArray();
            if (played.Length >= 4)
            {
                float ax = (float)played.Average(s => Per(s, s.Record.GoalsFor)), ay = (float)played.Average(s => Per(s, s.Record.GoalsAgainst));
                float mx = (float)(t.GoalsFor / (double)t.Played), my = (float)(t.GoalsAgainst / (double)t.Played);
                row1.Add(new BoardArt.GChart { Kind = "scatter",
                    Title = mx > ax ? (my < ay ? "잘 넣고 덜 내주는 오른쪽 위" : "잘 넣지만 많이 내주는 오른쪽 아래") : (my < ay ? "덜 넣고 덜 내주는 왼쪽 위" : "덜 넣고 더 내주는 왼쪽 아래"),
                    Sub = $"경기당 득점과 실점, {played.Length}팀. 점선은 리그 평균",
                    Dots = played.Select(s => ((float)Per(s, s.Record.GoalsFor), (float)Per(s, s.Record.GoalsAgainst), s.Team, s.IsOurs)).ToArray() });
            }
            var months = Rx.Flow.Months.Where(m => m.Count > 0).ToArray();
            if (months.Length >= 2)
            {
                var best = A3BestMonth(months, m => m.Ppg);
                row1.Add(new BoardArt.GChart { Kind = "months", Title = $"승점을 가장 알뜰히 챙긴 달은 {best.Month}월", Sub = "달마다 딴 승점, 흐린 칸은 놓친 승점",
                    V = months.Select(m => (float)m.Points).ToArray(), V2 = months.Select(m => m.Count * 3f).ToArray(),
                    Labels = months.Select(m => m.Month + "월").ToArray(), Lit = Array.IndexOf(months, best), Faint = months.Select(m => A3ShortMonth(m)).ToArray() });
            }
            if (row1.Count > 0) p.Rows.Add(row1.ToArray());

            var row2 = new List<BoardArt.GChart>();
            if (games.Length >= 8)
            {
                var roll = new float[games.Length - 5];
                for (int i = 0; i < roll.Length; i++) roll[i] = games.Skip(i).Take(6).Sum(m => m.Outcome == 'W' ? 3 : m.Outcome == 'D' ? 1 : 0) / 6f;
                int hi = Array.IndexOf(roll, roll.Max()), lo = Array.IndexOf(roll, roll.Min());
                double avg = played.Sum(s => s.Points ?? 0) / (double)Math.Max(1, played.Sum(s => s.Record.Played));
                var first = table[0]; double leader = first.Record != null && first.Record.Played > 0 ? (first.Points ?? 0) / (double)first.Record.Played : avg;
                row2.Add(new BoardArt.GChart { Kind = "rolling", Weight = 1.45f, Title = $"가장 좋을 때 여섯 경기에서 승점 {Math.Round(roll[hi] * 6)}점을 땄다",
                    Sub = "최근 여섯 경기의 경기당 승점. 높을수록 잘나가던 때", V = roll,
                    Guides = new[] { ((float)leader, "1위 평균 " + A3Rate(leader)), ((float)avg, "리그 평균 " + A3Rate(avg)) },
                    Marks = new[] { (hi, A3Span(games, hi, 6), false), (lo, A3Span(games, lo, 6), true) }, AxisLeft = "6R", AxisRight = games.Length + "R" });
            }
            if (played.Length >= 4)
            {
                var strips = new List<(string, float[], float, string, int)>
                {
                    ("승점", played.Select(s => (float)(s.Points ?? 0)).ToArray(), g.Points, A3RankOf(g, s => s.Points ?? 0) + "위", A3RankOf(g, s => s.Points ?? 0)),
                    ("득점", played.Select(s => (float)s.Record.GoalsFor).ToArray(), t.GoalsFor, A3RankOf(g, s => s.Record?.GoalsFor ?? 0) + "위", A3RankOf(g, s => s.Record?.GoalsFor ?? 0)),
                    ("실점", played.Select(s => (float)-s.Record.GoalsAgainst).ToArray(), -t.GoalsAgainst, A3RankOf(g, s => -(s.Record?.GoalsAgainst ?? 0)) + "위", A3RankOf(g, s => -(s.Record?.GoalsAgainst ?? 0))),
                    ("득실 차", played.Select(s => (float)(s.Record.GoalsFor - s.Record.GoalsAgainst)).ToArray(), t.GoalsFor - t.GoalsAgainst,
                        A3RankOf(g, s => (s.Record?.GoalsFor ?? 0) - (s.Record?.GoalsAgainst ?? 0)) + "위", A3RankOf(g, s => (s.Record?.GoalsFor ?? 0) - (s.Record?.GoalsAgainst ?? 0))),
                };
                var five = A3RecentFive(table);   // v10: with Yagobi's table read (or FM's form text) every club's last five games
                if (five != null && five[g.Me] >= 0 && five.Count(x => x >= 0) * 2 >= table.Length)
                {
                    int r5 = 1 + five.Count(x => x > five[g.Me]);
                    strips.Add(("최근 5경기 승점", five.Where(x => x >= 0).Select(x => (float)x).ToArray(), five[g.Me], r5 + "위", r5));
                }
                var top = strips.OrderBy(s => s.Item5).First();
                row2.Add(new BoardArt.GChart { Kind = "strips", Weight = 1.1f, Title = $"리그에서 가장 앞선 숫자는 {top.Item1}, {top.Item4}", Sub = "점 하나가 한 팀, 오른쪽일수록 좋은 기록",
                    Strips = strips.Select(s => (s.Item1, s.Item2, s.Item3, s.Item4)).ToArray() });
            }
            if (row2.Count > 0) p.Rows.Add(row2.ToArray());

            if (games.Length >= 3)
            {
                // v18 (PC fa38835a: ch1 '4~5번째', ch5 '24~25번째' for the same 2연승): one rule, the latest of equal runs, as the records chapter
                int Run(Func<MatchResult, bool> keep, out int end) { int best = 0, now = 0; end = -1; for (int i = 0; i < games.Length; i++) { now = keep(games[i]) ? now + 1 : 0; if (now > 0 && now >= best) { best = now; end = i; } } return best; }
                int wins = Run(m => m.Outcome == 'W', out int wEnd), unbeaten = Run(m => m.Outcome != 'L', out int uEnd);
                var big2 = games.Where(m => m.Outcome == 'W').OrderByDescending(m => m.GoalsFor - m.GoalsAgainst).ThenByDescending(m => m.GoalsFor).FirstOrDefault();
                var nums = new List<(string, string, string)>
                {
                    (wins.ToString(), "연승", wins > 0 ? $"가장 길게 이어 이긴 때 · {wEnd - wins + 2}~{wEnd + 1}번째" : "아직 연승 없음"),
                    (unbeaten.ToString(), "경기 무패", unbeaten > 0 ? $"가장 오래 지지 않은 때 · {uEnd - unbeaten + 2}~{uEnd + 1}번째" : "아직 무패 구간 없음"),
                    (games.Count(m => m.GoalsAgainst == 0).ToString(), "번", "한 골도 내주지 않은 리그 경기"),
                };
                if (big2 != null) nums.Add(($"{big2.GoalsFor}-{big2.GoalsAgainst}", "", "가장 크게 이긴 날" + (big2.Date is DateTime day ? " · " + day.ToString("MM.dd") : "") + (A3LgKnown(big2.Opponent) ? " " + big2.Opponent : "")));
                p.Rows.Add(new[] { new BoardArt.GChart { Kind = "numbers", Title = "숫자로 남은 시즌", Sub = $"리그 {games.Length}경기에서", Numbers = nums.ToArray() } });
            }
            return p;
        }

        // ---------- chapter 2 ----------
        private BoardArt.GPage A3GraphTwo()
        {
            var g = A3GraphRead(); if (g == null) return null;
            var d = Rx.Data; var t = g.Total; var table = g.Table; int pos = g.Pos;
            var p = new BoardArt.GPage { Club = Rx.Cover.Club ?? d.Club, League = (Rx.Cover.League ?? d.Division) + " · " + t.Played + "경기" };
            int lead = (table[0].Points ?? 0) - g.Points;
            if (pos == 1) p.Head1 = $"2위와 {g.Points - (table.Length > 1 ? table[1].Points ?? 0 : 0)}점 차 선두,";
            else if (g.Down > 0 && pos >= g.Down) p.Head1 = $"잔류 자리까지 {(table[g.Down - 2].Points ?? 0) - g.Points}점,";
            else if (g.Down > 0 && pos > g.Teams / 2) p.Head1 = $"강등권까지 {g.Points - (table[g.Down - 1].Points ?? 0)}점,";
            else p.Head1 = $"1위까지 {lead}점,";
            p.Head2 = g.Left > 0 ? $"아직 {g.Left}경기." : "시즌 끝.";
            p.Sub = new[] { $"{g.Teams}팀 가운데 {pos}위, {t.Won}승 {t.Drawn}무 {t.Lost}패예요.", g.Left > 0 ? $"남은 경기를 모두 이기면 승점 {g.Points + 3 * g.Left}점이 돼요." : null }
                .Where(s => s != null).ToArray();
            var home = Rx.Flow.Home; var away = Rx.Flow.Away;
            double Ppg(LeagueRecord r) => r != null && r.Played > 0 ? r.Points / (double)r.Played : 0;
            var kpis = new List<(string, string, string, float, string)>();
            if (g.Ours != null && g.Ours.Length >= 3)
            {
                int best = g.Ours.Min(), worst = g.Ours.Max();
                kpis.Add(("가장 높았던 순위", best.ToString(), "위", -1f, (Array.IndexOf(g.Ours, best) + 1) + "R에 처음"));
                kpis.Add(("가장 낮았던 순위", worst.ToString(), "위", -1f, (Array.IndexOf(g.Ours, worst) + 1) + "R에 처음"));
            }
            else
            {
                int gd = t.GoalsFor - t.GoalsAgainst;
                kpis.Add(("득실 차", (gd > 0 ? "+" : gd < 0 ? "−" : "") + Math.Abs(gd), "골", -1f, "리그 " + A3RankSay(g, s => (s.Record?.GoalsFor ?? 0) - (s.Record?.GoalsAgainst ?? 0))));
                kpis.Add(("무실점", g.Games.Count(m => m.GoalsAgainst == 0).ToString(), "경기", -1f, $"리그 {g.Games.Length}경기 중"));
            }
            kpis.Add(("홈 경기당 승점", A3Rate(Ppg(home)), "점", (float)Ppg(home) / 3f, home != null ? $"{home.Won}승 {home.Drawn}무 {home.Lost}패" : ""));
            kpis.Add(("원정 경기당 승점", A3Rate(Ppg(away)), "점", (float)Ppg(away) / 3f, away != null ? $"{away.Won}승 {away.Drawn}무 {away.Lost}패" : ""));
            p.Kpis = kpis.ToArray();

            if (g.Behind != null)
            {
                var show = Enumerable.Range(0, Math.Min(5, g.Teams)).Concat(new[] { g.Me }).Distinct().ToArray();
                var ours = g.Behind[g.Me]; int far = ours.Min(), at = Array.IndexOf(ours, far);
                p.Big = new BoardArt.GChart { Kind = "gap", Teams = g.Teams, Pos = show.Select(i => g.Behind[i]).ToArray(), Ours = Array.IndexOf(show, g.Me),
                    Near = Enumerable.Range(0, show.Length).Where(i => show[i] != g.Me && show[i] < 3).ToArray(),
                    Title = far == 0 ? "한 번도 선두에서 밀리지 않았다" : $"선두와 가장 멀었을 때 {-far}점 차였다",
                    Sub = "라운드마다 선두보다 몇 점 뒤에 있었는지. 위로 갈수록 선두에 가까워요",
                    Marks = far < 0 ? new[] { (at, $"{at + 1}R, {-far}점 뒤", true) } : Array.Empty<(int, string, bool)>(),
                    List = show.Select(i => (table[i].Position, table[i].Team, g.Behind[i][^1] == 0 ? "선두" : "−" + -g.Behind[i][^1], i == g.Me, i < 3 && i != g.Me)).ToArray() };
            }
            else
            {
                int down = g.Down > 0 ? (table[g.Down - 1].Points ?? 0) : 0;
                p.Big = new BoardArt.GChart { Kind = "tablebars", Teams = g.Teams, Up = g.Up, Down = g.Down, Lit = g.Me,
                    Title = pos == 1 ? $"2위와 {g.Points - (table[1].Points ?? 0)}점 차 선두" : $"선두와 {lead}점" + (g.Down > 0 && pos < g.Down ? $", 강등권 첫 자리와 {g.Points - down}점" : ""),
                    Sub = "지금 순위표의 승점",
                    Legend = new[] { (p.Club, 0), ("승격·플레이오프 자리", 2) },
                    V = table.Select(s => (float)(s.Points ?? 0)).ToArray(), Labels = table.Select(s => s.Position + "위").ToArray() };
            }

            // every club, home and away, in today's table order
            var games = g.Games;
            var grid = new List<(string, int, string, string, int, int)>(); int beatAll = 0, lostAll = 0, matched = 0;
            foreach (var s in table)
            {
                if (s.IsOurs) continue;
                var vs = games.Where(m => string.Equals(m.Opponent, s.Team, StringComparison.OrdinalIgnoreCase)).ToArray();
                matched += vs.Length;
                var h = vs.FirstOrDefault(m => m.Home); var a = vs.FirstOrDefault(m => !m.Home);
                int Ink(MatchResult m) => m == null ? -1 : m.Outcome == 'W' ? 0 : m.Outcome == 'D' ? 1 : 2;
                grid.Add((s.Team, s.Position, h != null ? $"{h.GoalsFor}-{h.GoalsAgainst}" : "", a != null ? $"{a.GoalsFor}-{a.GoalsAgainst}" : "", Ink(h), Ink(a)));
                if (vs.Length > 1 && vs.All(m => m.Outcome == 'W')) beatAll++;   // same rule as the app: '만날 때마다' needs more than one meeting
                if (vs.Length > 1 && vs.All(m => m.Outcome == 'L')) lostAll++;
            }
            var gridChart = new BoardArt.GChart { Kind = "grid", Title = beatAll > 0 && lostAll > 0 ? $"{beatAll}팀은 만날 때마다 이겼고, {lostAll}팀에게는 만날 때마다 졌다" : beatAll > 0 ? $"{beatAll}팀은 만날 때마다 이겼다" : lostAll > 0 ? $"{lostAll}팀에게는 만날 때마다 졌다" : "만난 팀마다 남긴 점수", Sub = "왼쪽부터 지금 순위 순서. 밝은 칸이 이긴 경기", Grid = grid.ToArray() };
            if (matched * 2 < games.Length) gridChart.Empty = "경기 기록의 상대 이름을 순위표와 맞추지 못해 비워 뒀어요.";
            p.Rows.Add(new[] { gridChart });

            var row = new List<BoardArt.GChart>();
            if (g.Ours != null && g.Ours.Length >= 3)
            {
                int lo = g.Ours.Min(), hi = g.Ours.Max(); var counts = Enumerable.Range(lo, hi - lo + 1).Select(x => (float)g.Ours.Count(o => o == x)).ToArray();
                int most = Array.IndexOf(counts, counts.Max());
                row.Add(new BoardArt.GChart { Kind = "hist", Title = $"가장 오래 머문 자리는 {lo + most}위", Sub = $"{g.Ours.Length}라운드 가운데 {counts[most]:0}번",
                    V = counts, Labels = Enumerable.Range(lo, hi - lo + 1).Select(x => x + "위").ToArray(), Lit = most });
            }
            if (games.Length >= 6)
            {
                int six = Math.Max(1, Math.Min(6, g.Teams / 4));
                var tiers = new[] { ($"위쪽 {six}팀", 1, six), ("가운데", six + 1, g.Teams - six), ($"아래쪽 {six}팀", g.Teams - six + 1, g.Teams) };
                var bells = new List<(string, string, float, float)>();
                foreach (var (label, from, to) in tiers)
                {
                    var vs = games.Where(m => table.FirstOrDefault(x => string.Equals(x.Team, m.Opponent, StringComparison.OrdinalIgnoreCase)) is { } o && o.Position >= from && o.Position <= to).ToArray();
                    if (vs.Length == 0) continue;
                    float P(IEnumerable<MatchResult> x) { var a = x.ToArray(); return a.Length == 0 ? -1f : a.Sum(m => m.Outcome == 'W' ? 3 : m.Outcome == 'D' ? 1 : 0) / (float)a.Length; }
                    bells.Add((label, $"{vs.Count(m => m.Outcome == 'W')}승 {vs.Count(m => m.Outcome == 'D')}무 {vs.Count(m => m.Outcome == 'L')}패", P(vs.Where(m => m.Home)), P(vs.Where(m => !m.Home))));
                }
                if (bells.Count > 0)
                {
                    var first = bells[0]; var all = games.Where(m => table.FirstOrDefault(x => string.Equals(x.Team, m.Opponent, StringComparison.OrdinalIgnoreCase)) is { } o && o.Position <= six).ToArray();
                    float ppg = all.Length == 0 ? 0 : all.Sum(m => m.Outcome == 'W' ? 3 : m.Outcome == 'D' ? 1 : 0) / (float)all.Length;
                    row.Add(new BoardArt.GChart { Kind = "bells", Title = $"{first.Item1} 앞에서는 경기당 {A3Rate(ppg)}점", Sub = "상대 순위별 경기당 승점", Legend = new[] { ("홈", 0), ("원정", 1) }, Max = 3f,
                        Bells = bells.Select(b => (b.Item1, b.Item2, Math.Max(0f, b.Item3), b.Item4)).ToArray() });
                }
                var heat = new int[4, 5];
                foreach (var m in games) heat[Math.Min(3, m.GoalsAgainst), Math.Min(4, m.GoalsFor)]++;
                var common = games.GroupBy(m => (m.GoalsFor, m.GoalsAgainst)).OrderByDescending(x => x.Count()).First();
                row.Add(new BoardArt.GChart { Kind = "heat", Title = $"가장 자주 나온 스코어는 {common.Key.GoalsFor}–{common.Key.GoalsAgainst}, {common.Count()}번", Sub = "같은 점수로 끝난 경기 수", Heat = heat });
            }
            if (row.Count > 0) p.Rows.Add(row.ToArray());
            return p;
        }
    }
}
