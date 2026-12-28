using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    /// <summary>recap-draw trial (jacob 12-23 "인게임 시즌결산도 다 그려넣으면 … 똑같이"): page 1 of the in-FM recap painted like the web,
    /// in two looks (Look.App = 야고비 app recap, Look.Clean = 깔끔 화이트). System only: runs on a worker and in a console.
    /// Photos and crests are not painted: Slots says where the panel lays FM's own pictures.</summary>
    internal sealed partial class BoardArt
    {
        internal enum PageLook { App, Clean, Graph, Cast }
        internal sealed class Slot { internal string Kind, Id; internal float X, Y, W, H; }

        /// <summary>What page 1 says. Every figure comes from SeasonData on the real panel.</summary>
        internal sealed class PageOne
        {
            internal string Club, Season, League, Stage, Date, Headline, Lead, Sub;
            internal int Position, Teams, Points, Won, Drawn, Lost, GoalsFor, GoalsAgainst, Left, LeftHome, LeftAway, Predicted, CleanSheets, BestRun;
            internal string Form;              // W/D/L per league round, oldest first
            internal float PerGame; internal int Expected, MaxPoints;
            internal (string Label, string Value, int Tone)[] Race;    // tone 1 = good, -1 = bad
            internal (string Date, string Team, string Venue, string Pos, string Pts)[] Next;
            internal (string Name, string Line, string Big)[] People;  // five people of the season, centre = the best
            internal (string Name, int Goals)[] Scorers; internal (string Name, int Assists)[] Makers;
            internal (string Venue, string Record, int F, int A, int Pts, float PerGame)[] HomeAway;
            internal string TopScorer, Span;
            // everything else the old page and the app page show, so the drawn page loses nothing
            internal string[] Recent;                     // last league games, oldest first: "L 0-2"
            internal (string Month, int Pts)[] Months;
            internal string[][] Tiers, Around, Safety, Report, Moments, Cups, Grades;   // table rows as shown
            internal int AroundMine = -1; internal string SafetyHead, Board, BoardLine, BoardNote, Medals, RelTitle, RelLine, RelAvg;
            internal string[][] Pair;          // our row and the club we chase or run from: rank, club, games, points
            internal bool Chrome = true;       // the clean look's own top line; FM has its own chapter rail

            /// <summary>Missing parts become empty, so a thin save draws empty boxes instead of failing.</summary>
            internal void Settle()
            {
                string Z(string v) => v ?? "";
                Club = Z(Club); Season = Z(Season); League = Z(League); Stage = Z(Stage); Date = Z(Date); Headline = Z(Headline); Lead = Z(Lead); Sub = Z(Sub);
                Form = Z(Form); TopScorer = Z(TopScorer); Span = Z(Span); SafetyHead = Z(SafetyHead); Board = Z(Board); BoardLine = Z(BoardLine); BoardNote = Z(BoardNote); Medals = Z(Medals);
                RelTitle = string.IsNullOrEmpty(RelTitle) ? "순위 차이" : RelTitle; RelLine = Z(RelLine); RelAvg = Z(RelAvg);
                Race ??= Array.Empty<(string, string, int)>(); Next ??= Array.Empty<(string, string, string, string, string)>(); People ??= Array.Empty<(string, string, string)>();
                Scorers ??= Array.Empty<(string, int)>(); Makers ??= Array.Empty<(string, int)>(); HomeAway ??= Array.Empty<(string, string, int, int, int, float)>();
                Recent ??= Array.Empty<string>(); Months ??= Array.Empty<(string, int)>();
                Tiers ??= Array.Empty<string[]>(); Around ??= Array.Empty<string[]>(); Safety ??= Array.Empty<string[]>(); Report ??= Array.Empty<string[]>();
                Moments ??= Array.Empty<string[]>(); Cups ??= Array.Empty<string[]>(); Grades ??= Array.Empty<string[]>(); Pair ??= Array.Empty<string[]>();
                ScorerLines ??= Array.Empty<(string, string)>(); MakerLines ??= Array.Empty<(string, string)>();
                if (AroundMine >= Around.Length) AroundMine = -1;
                if (MaxPoints < Points) MaxPoints = Points;
            }
            internal (string Name, string Line)[] ScorerLines, MakerLines;
        }

        private sealed class Ink
        {
            internal int Page, Card, Head, Line, Text, Soft, Faint, Accent, Good, Bad, Draw, Frame, Chart, Fill, Pill, PillText;
            internal int GradA, GradB, Band, BandText, BandSoft;
            internal int Chip = 0x39504a, Track = 0x2c4742, Ring = 0x2f4a46, Box2 = 0x22392f, Mine = 0x3a3422, WinBar = 0x4f9e7f, DrawBar = 0x5d6d68, OnChip = 0x14201e, OnDraw = 0xf1ead8;
            // recap-draw-v7: colours that were written per look are ink now, so a third look reuses every part
            internal int Btn = 0x253e39, TileHi = 0x2f4440, Shade = 0x29433f, DrawChip = 0x3a4f4b, LossChip = 0x22392f, Plot = 0x253e39, LabelBg = 0x0c1413, Muted = 0x9a8a6a, OnGold = 0x1a1a1a;
            internal int GradeS = 0xe2bc6e, GradeA2 = 0xc9d9f0, GradeB2 = 0xedb07a;   // recap-draw-v8: S/A/B as A3GradeColor
            internal float Round = 4f;
        }

        private static Ink AppInk() => new()
        {
            Page = 0x0c1413, Card = 0x1a302e, Head = 0x253e39, Line = 0x2c4742, Text = 0xf1ead8, Soft = 0xb9c2b8, Faint = 0x7f8f88, Accent = 0xc5a46b,
            Good = 0x90e1bf, Bad = 0xf0907c, Draw = 0x5d6d68, Frame = 0x865839, Chart = 0xf7d9a0, Fill = 0x223a37, Pill = 0xc5a46b, PillText = 0x1a1a1a
        };

        private static Ink CleanInk() => new()
        {
            Page = 0xffffff, Card = 0xf5f5f7, Head = 0xffffff, Line = 0xe3e3e8, Text = 0x1d1d1f, Soft = 0x6e6e73, Faint = 0x9a9aa0, Accent = 0x0a6fd6,
            Good = 0x2fa35a, Bad = 0xd8453b, Draw = 0xb5b5bb, Frame = 0xffffff, Chart = 0xff9a3c, Fill = 0x3a2210, Pill = 0x0a6fd6, PillText = 0xffffff,
            GradA = 0xd6334a, GradB = 0xf0973a, Band = 0x000000, BandText = 0xf5f5f7, BandSoft = 0xa1a1a6,
            Chip = 0xd8d8de, Track = 0xe3e3e8, Ring = 0xe3e3e8, Box2 = 0xffffff, Mine = 0xfff1dc, WinBar = 0x7fd3a0, DrawBar = 0xc7c7cc, OnChip = 0xffffff, OnDraw = 0x1d1d1f,
            Btn = 0xe8e8ed, TileHi = 0xf5f5f7, Shade = 0xe9e9ee, DrawChip = 0xdedee3, LossChip = 0xf0f0f3, Plot = 0xffffff, LabelBg = 0xf5f5f7, Muted = 0xb0a890, OnGold = 0xffffff, Round = 14f,
            GradeS = 0xb7861c, GradeA2 = 0x33506b, GradeB2 = 0x80401a
        };

        /// <summary>recap-draw-v7 (coordinator 12-23: the 데이터 그래픽 look as a third choice, from the '시즌 결산 새 테마' thread's
        /// real2 v2 'calmer' look): deep purple-black page, white type, coral for ours, gold for the best, purple-grey for the rest.</summary>
        private static Ink GraphInk() => new()
        {
            Page = 0x150d1f, Card = 0x1c1329, Head = 0x21172f, Line = 0x3b2f4e, Text = 0xffffff, Soft = 0xb9aecb, Faint = 0x7d7091, Accent = 0xff4f64,
            Good = 0xff7888, Bad = 0x9b8db3, Draw = 0x4a3d5e, Frame = 0x3b2f4e, Chart = 0xff4f64, Fill = 0x33264a, Pill = 0xff4f64, PillText = 0xffffff,
            GradA = 0xff4f64, GradB = 0xffb81c, Band = 0x21172f, BandText = 0xffffff, BandSoft = 0xb9aecb,
            Chip = 0x33264a, Track = 0x2a1f3b, Ring = 0x33264a, Box2 = 0x21172f, Mine = 0x2e1a33, WinBar = 0xff7888, DrawBar = 0x5a4b72, OnChip = 0xffffff, OnDraw = 0xffffff,
            Btn = 0x2a1f3b, TileHi = 0x2e1a33, Shade = 0x2a1f3b, DrawChip = 0x4a3d5e, LossChip = 0x2a1f3b, Plot = 0x1c1329, LabelBg = 0x150d1f, Muted = 0x8a7ca3, OnGold = 0x150d1f, Round = 3f,
            GradeS = 0xffb81c, GradeA2 = 0xe2dcf0, GradeB2 = 0xff9a7a
        };

        private static Ink InkOf(PageLook look) => look == PageLook.App ? AppInk() : look == PageLook.Clean ? CleanInk() : look == PageLook.Cast ? AirInk() : GraphInk();

        internal static float PageHeight(PageLook look) => look == PageLook.Clean ? 3150f : 1930f;

        internal Picture DrawPageOne(PageOne d, PageLook look, float scale, List<Slot> slots, out float height)
        {
            height = PageHeight(look);
            d.Settle();
            var c = Canvas.Empty(1600f, height, scale);
            if (look == PageLook.Clean) PaintClean(c, d, CleanInk(), slots); else PaintApp(c, d, InkOf(look), slots);   // 데이터 그래픽 reuses the app page
            return c.Done();
        }

        // ---------- small tools ----------
        private void Say(Canvas c, string text, int weight, float size, float x, float top, float lineH, int ink, int align = 0, float room = 0f)
        {
            if (room > 0f && Measure(text, weight, size) is var wide && wide > room)   // a whole name in smaller letters reads better than half of one
            {
                size = Math.Max(size * .74f, size * room / wide * .995f);
                text = Cut(text, weight, size, room);
            }
            float w = Measure(text, weight, size);
            float left = align == 1 ? x - w / 2f : align == 2 ? x - w : x;
            Text(c, text, weight, size, left, Line(top, lineH, size), ink);
        }

        private void SayGrad(Canvas c, string text, int weight, float size, float x, float top, float lineH, int a, int b, int align = 0)
        {
            float w = Measure(text, weight, size), left = align == 1 ? x - w / 2f : align == 2 ? x - w : x;
            var t = Canvas.Empty(w + size * .2f, lineH, c.S); t.Clear = true;
            Text(t, text, weight, size, 0f, Line(0f, lineH, size), 0xffffff);
            int ox = (int)Math.Round(left * c.S), oy = (int)Math.Round(top * c.S);
            for (int py = 0; py < t.H; py++) for (int px = 0; px < t.W; px++)
            {
                float al = t.Px[(py * t.W + px) * 4 + 3] / 255f; if (al <= 0f) continue;
                int X = px + ox, Y = py + oy; if (X < 0 || Y < 0 || X >= c.W || Y >= c.H) continue;
                c.Blend(X, Y, Mix(a, b, Clamp((px + .6f * py) / (t.W + .6f * t.H))), al);
            }
        }

        private static void Plate(Canvas c, float x, float y, float w, float h, float r, int ink, float alpha = 1f)
        {
            int l = (int)(x * c.S), t = (int)(y * c.S), W = (int)Math.Round(w * c.S), H = (int)Math.Round(h * c.S); float R = r * c.S;
            for (int j = 0; j < H; j++) for (int i = 0; i < W; i++)
            {
                int X = l + i, Y = t + j; if (X < 0 || Y < 0 || X >= c.W || Y >= c.H) continue;
                float a = R > 0f ? Corner(i, j, W, H, R) : 1f; if (a > 0f) c.Blend(X, Y, ink, a * alpha);
            }
        }

        private static void HLine(Canvas c, float x, float y, float w, int ink, float thick = 1f) => c.Box(x, y, w, thick, ink, ink);
        private static void VLine(Canvas c, float x, float y, float h, int ink, float thick = 1f) => c.Box(x, y, thick, h, ink, ink);

        private static List<int> Running(string form)
        {
            var all = new List<int> { 0 }; int p = 0;
            foreach (char ch in form) { p += ch == 'W' ? 3 : ch == 'D' ? 1 : 0; all.Add(p); }
            return all;
        }

        /// <summary>Points after each round as a line with a filled field under it.</summary>
        private static void Climb(Canvas c, List<int> pts, float x, float y, float w, float h, int top, int line, int fillTop, int fillLow, float thick, int max)
        {
            int n = pts.Count - 1; if (n < 1) return;
            float X(int i) => x + w * i / n; float Y(float v) => y + h - h * v / max;
            for (float px = x; px < x + w; px += 1f / c.S)
            {
                float at = (px - x) / w * n; int i = Math.Min(n - 1, (int)at); float v = pts[i] + (pts[i + 1] - pts[i]) * (at - i);
                float yy = Y(v); c.Box(px, yy, 1f / c.S, y + h - yy, fillTop, fillLow);
            }
            for (int i = 0; i < n; i++) c.Stroke(X(i), Y(pts[i]), X(i + 1), Y(pts[i + 1]), thick, line);
        }

        // ---------- 야고비 app look ----------
        private void PaintApp(Canvas c, PageOne d, Ink k, List<Slot> slots)
        {
            c.Fill(k.Page);
            Say(c, "지금까지", 800, 30, 24, 14, 44, k.Text);
            VLine(c, 160, 22, 28, k.Faint, 1.5f);
            Say(c, d.Headline, 700, 20, 178, 14, 44, k.Text, 0, 1000);
            Say(c, d.Stage + " · " + d.Date, 600, 15, 1576, 14, 44, k.Soft, 2);

            // six tiles
            var tiles = new (string L, string V, string S)[]
            {
                ("리그 순위", d.Position + "위", d.Teams + "팀 · 예상 " + d.Predicted + "위"), ("승점", d.Points + "점", d.Won + "승 " + d.Drawn + "무 " + d.Lost + "패"),
                ("득점", d.GoalsFor + "골", "경기당 " + (d.GoalsFor / (float)Math.Max(1, d.Won + d.Drawn + d.Lost)).ToString("0.00") + "골"),
                ("실점", d.GoalsAgainst + "골", "경기당 " + (d.GoalsAgainst / (float)Math.Max(1, d.Won + d.Drawn + d.Lost)).ToString("0.00") + "골 · 득실 " + (d.GoalsFor - d.GoalsAgainst).ToString("+0;−0;0")),
                ("승률", (d.Won * 100f / Math.Max(1, d.Won + d.Drawn + d.Lost)).ToString("0.0") + "%", (d.Won + d.Drawn + d.Lost) + "경기 중 " + d.Won + "승"),
                ("남은 경기", d.Left + "경기", "일정 내 홈 " + d.LeftHome + " · 원정 " + d.LeftAway)
            };
            float tw = (1552f - 5 * 10f) / 6f;
            for (int i = 0; i < 6; i++)
            {
                float x = 24 + i * (tw + 10), y = 64;
                Plate(c, x, y, tw, 92, 6, i == 0 ? k.TileHi : k.Card);
                if (i == 0) c.Box(x, y, 4, 92, k.Accent, k.Accent);
                Say(c, tiles[i].L, 600, 15, x + 18, y + 14, 26, k.Soft);
                Say(c, tiles[i].V, 800, 34, x + tw - 18, y + 8, 44, i == 0 ? k.Chart : k.Text, 2);
                Say(c, tiles[i].S, 600, 14, x + 18, y + 58, 24, k.Soft, 0, tw - 30);
            }

            // wood frame behind the panels
            Plate(c, 16, 168, 1568, height(c) - 176, 8, k.Frame);
            void Panel(float x, float y, float w, float h, string title, string hint)
            {
                Plate(c, x, y, w, h, 4, k.Card);
                HLine(c, x, y + 44, w, k.Line);
                c.Box(x + 14, y + 14, 4, 18, k.Accent, k.Accent);
                Say(c, title, 800, 19, x + 26, y + 6, 34, k.Text);
                if (hint != null) Say(c, hint, 600, 14, x + w - 16, y + 8, 30, k.Soft, 2);
            }

            // season climb
            var pts = Running(d.Form); int n = pts.Count - 1;
            bool chart = n >= 2;
            Panel(c.S > 0 ? 26 : 0, 178, 1000, 330, "시즌 흐름", "누적 승점  /  1–" + n + "R");
            float gx = 82, gy = 236, gw = 920, gh = 184; int max = Math.Max(10, ((pts[n] + 9) / 10) * 10);
            if (!chart) Empty(c, k, 40, 240);
            else {
            for (int v = 0; v <= max; v += 10) { HLine(c, gx, gy + gh - gh * v / max, gw, k.Line); Say(c, v + "", 600, 13, gx - 10, gy + gh - gh * v / max - 10, 20, k.Faint, 2); }
            Climb(c, pts, gx, gy, gw, gh, 0, k.Chart, k.Shade, k.Card, 2.2f, max);
            for (int i = 1; i <= n; i++)
            {
                float X = gx + gw * i / n, Y = gy + gh - gh * pts[i] / max; char r = d.Form[i - 1];
                c.Disc(X, Y, 3.6f, r == 'W' ? k.Good : r == 'D' ? k.Chart : k.Bad);
            }
            for (int i = 1; i <= n; i += 4) Say(c, i + "R", 600, 13, gx + gw * i / n, gy + gh + 8, 20, k.Faint, 1);
            Say(c, n + "R", 600, 13, gx + gw, gy + gh + 8, 20, k.Faint, 1);
            Say(c, pts[n] + "점", 800, 15, gx + gw - 8, gy + gh - gh * pts[n] / max - 30, 22, k.Chart, 2);
            }
            float mw = (gw + 40) / Math.Max(1, d.Months.Length); int mbest = 1; foreach (var m in d.Months) mbest = Math.Max(mbest, m.Pts);
            for (int i = 0; i < d.Months.Length; i++)
            {
                float x = gx - 20 + i * mw; var m = d.Months[i];
                Plate(c, x + 3, 460, mw - 6, 36, 4, Mix(k.Card, k.Chart, .12f + .5f * m.Pts / mbest));
                Say(c, m.Month + " " + m.Pts + "점", 700, 13, x + mw / 2, 460, 36, m.Pts * 2 >= mbest ? k.OnGold : k.Text, 1);
            }

            // outlook
            Panel(1036, 178, 538, 330, "승점 전망", n + "경기 기준");
            var big = new (string L, string V)[] { ("경기당 승점", d.PerGame.ToString("0.00") + "점"), ("예상 승점", d.Expected + "점"), ("전승 시", d.MaxPoints + "점") };
            for (int i = 0; i < 3; i++)
            {
                float cx = 1036 + 538f / 6f * (2 * i + 1);
                Say(c, big[i].L, 600, 14, cx, 232, 22, k.Soft, 1);
                Say(c, big[i].V, 800, 30, cx, 254, 40, i == 1 ? k.Chart : k.Text, 1);
                if (i > 0) VLine(c, 1036 + 538f / 3f * i, 236, 58, k.Line);
            }
            float ry = 306;
            Plate(c, 1048, ry, 514, 26, 0, k.Head); Say(c, "순위 경쟁", 600, 14, 1058, ry, 26, k.Soft); Say(c, "승점 차", 600, 14, 1550, ry, 26, k.Soft, 2);
            for (int i = 0; i < d.Race.Length; i++)
            {
                float y = ry + 26 + i * 28; HLine(c, 1048, y + 28, 514, k.Line);
                Say(c, d.Race[i].Label, 700, 15, 1058, y, 28, k.Text);
                Say(c, d.Race[i].Value, 800, 15, 1550, y, 28, d.Race[i].Tone > 0 ? k.Good : d.Race[i].Tone < 0 ? k.Bad : k.Text, 2);
            }
            float fy = ry + 26 + d.Race.Length * 28 + 10;
            Say(c, "리그 " + n + "경기", 700, 14, 1058, fy, 24, k.Soft);
            float cw = (514f - 96f) / Math.Max(1, n);
            for (int i = 0; i < n; i++) { char r = d.Form[i]; Plate(c, 1142 + i * cw, fy + 5, cw - 1.5f, 14, 1.5f, r == 'W' ? k.Good : r == 'D' ? k.Chart : k.Bad); }
            float ly = fy + 30; string last = d.Form.Substring(Math.Max(0, n - 5));
            Say(c, "최근 " + last.Length + "경기", 700, 14, 1058, ly, 30, k.Soft);
            for (int i = 0; i < last.Length; i++)
            {
                char r = last[i]; float x = 1160 + i * 38; Plate(c, x, ly + 3, 32, 24, 4, r == 'W' ? k.Good : r == 'D' ? k.DrawChip : k.Bad);
                Say(c, r == 'W' ? "승" : r == 'D' ? "무" : "패", 800, 14, x + 16, ly + 3, 24, r == 'D' ? k.Text : k.OnChip, 1);
            }
            int w5 = 0, d5 = 0, l5 = 0; foreach (char r in last) { if (r == 'W') w5++; else if (r == 'D') d5++; else l5++; }
            Say(c, w5 + "승 " + d5 + "무 " + l5 + "패", 800, 15, 1550, ly, 30, k.Good, 2);

            MoreRows(c, d, k, slots, 518, Panel);
        }

        private void MoreRows(Canvas c, PageOne d, Ink k, List<Slot> slots, float top, Action<float, float, float, float, string, string> Panel)
        {
            // ---- row C: last 14, the drop, what is left to be safe ----
            float R = top;
            Panel(26, R, 520, 300, "최근 리그 " + d.Recent.Length + "경기", "왼쪽이 먼저");
            int rw = 0, rdw = 0, rl = 0, rf = 0, ra = 0; float slot = 492f / Math.Max(1, d.Recent.Length);
            if (d.Recent.Length == 0) Empty(c, k, 40, R + 60);
            for (int i = 0; i < d.Recent.Length; i++)
            {
                var g = d.Recent[i]; char r = g[0]; var sc = g.Substring(2).Split('-'); int.TryParse(sc[0], out int f); int a2 = 0; if (sc.Length > 1) int.TryParse(sc[1], out a2);
                f = Math.Min(f, 6); a2 = Math.Min(a2, 7);
                rf += f; ra += a2; if (r == 'W') rw++; else if (r == 'D') rdw++; else rl++;
                float x = 40 + i * slot;
                Plate(c, x + 2, R + 58, slot - 4, 24, 3, r == 'W' ? k.Good : r == 'D' ? k.Chip : k.Bad);
                Say(c, r == 'W' ? "승" : r == 'D' ? "무" : "패", 800, 13, x + slot / 2, R + 58, 24, r == 'D' ? k.OnDraw : k.OnChip, 1);
                Say(c, g.Substring(2), 600, 12, x + slot / 2, R + 86, 18, k.Soft, 1);
                float mid = R + 190; HLine(c, 40, mid, 492, k.Line);
                if (f > 0) Plate(c, x + slot * .25f, mid - f * 14, slot * .5f, f * 14, 1, k.Good);
                if (a2 > 0) Plate(c, x + slot * .25f, mid + 1, slot * .5f, a2 * 10, 1, k.Bad);
            }
            Say(c, rw + "승 " + rdw + "무 " + rl + "패", 800, 16, 40, R + 112, 26, k.Text);
            Say(c, (rw * 3 + rdw) + "점", 800, 16, 532, R + 112, 26, k.Chart, 2);
            Say(c, "득 " + rf + " · 실 " + ra, 600, 14, 40, R + 264, 24, k.Soft);
            Say(c, "위 = 넣은 골 · 아래 = 내준 골", 600, 13, 532, R + 264, 24, k.Faint, 2);

            Panel(556, R, 500, 300, d.RelTitle + " · 승점 구성", d.RelLine);
            RecapTable(c, k, 568, R + 54, 476, null, new[] { 1.1f, 2.2f, 1.2f, 1f }, new[] { 0, 0, 2, 2 }, d.Pair, 30, Array.FindIndex(d.Pair, x => x.Length > 1 && x[1] == d.Club));
            Say(c, d.RelAvg, 600, 14, 568, R + 118, 24, k.Soft);
            float pw = 476f; int pWin = d.Won * 3, pDraw = d.Drawn;
            float wPart = pWin + pDraw == 0 ? pw / 2 : Math.Max(120f, Math.Min(pw - 120f, pw * pWin / (pWin + pDraw)));
            Plate(c, 568, R + 160, wPart - 2, 26, 3, k.WinBar); Say(c, "승 " + d.Won + " → " + pWin + "점", 800, 14, 578, R + 160, 26, k.OnChip);
            Plate(c, 568 + wPart, R + 160, pw - wPart, 26, 3, k.DrawBar); Say(c, "무 " + d.Drawn + " → " + pDraw + "점", 800, 13, 568 + wPart + 8, R + 160, 26, k.Text);
            int gp = d.Won + d.Drawn + d.Lost;
            Say(c, "리그 진행", 600, 14, 568, R + 200, 24, k.Soft); Say(c, gp + " / " + (gp + d.Left) + "경기", 800, 14, 1044, R + 200, 24, k.Text, 2);
            Plate(c, 568, R + 228, 476, 8, 4, k.Track); Plate(c, 568, R + 228, 476f * gp / Math.Max(1, gp + d.Left), 8, 4, k.Chart);
            Say(c, d.Medals, 700, 14, 568, R + 252, 26, k.Accent, 0, 476);

            Panel(1066, R, 508, 300, "잔류 확정까지", "강등권 최대 승점");
            Say(c, d.SafetyHead, 800, 22, 1080, R + 52, 34, k.Good);
            RecapTable(c, k, 1078, R + 92, 484, new[] { "강등권", "지금", "최대" }, new[] { 2.4f, 1f, 1f }, new[] { 0, 2, 2 }, d.Safety, 34, -1, (r, i) => i == 2 ? k.Text : i == 0 ? k.Text : k.Soft);
            if (d.Safety.Length == 0) Empty(c, k, 1080, R + 100);

            // ---- row D: report card, moments, by competition ----
            R = top + 310;
            Panel(26, R, 520, 300, "시즌 성적표", "평가 · 근거");
            RecapTable(c, k, 38, R + 54, 496, new[] { "항목", "평가", "근거" }, new[] { 1f, .55f, 2.2f }, new[] { 0, 1, 2 }, d.Report, 34, -1,
                (r, i) => i == 1 ? (d.Report[r][1] == "F" ? k.Bad : d.Report[r][1].StartsWith("A") ? k.Good : k.Chart) : i == 0 ? k.Text : k.Soft);
            Say(c, d.BoardNote, 600, 13, 40, R + 262, 22, k.Faint, 0, 494);

            Panel(556, R, 500, 300, "시즌의 순간들", "모든 대회");
            RecapTable(c, k, 568, R + 54, 476, null, new[] { 1.6f, .8f, 1.8f }, new[] { 0, 1, 2 }, d.Moments, 34, -1,
                (r, i) => r == 0 && i < 2 ? k.Good : r == 1 && i < 2 ? k.Bad : i == 0 ? k.Text : k.Soft);

            Panel(1066, R, 508, 300, "대회별 기록", "");
            RecapTable(c, k, 1078, R + 54, 484, new[] { "대회", "경기", "승", "무", "패", "무실점" }, new[] { 2.2f, .8f, .6f, .6f, .6f, 1f }, new[] { 0, 2, 2, 2, 2, 2 }, d.Cups, 34);

            // ---- row E: table around us, by opponent rank, home and away, next ----
            R = top + 620;
            Panel(26, R, 620, 380, "우리 팀 주변 순위", "승점 차");
            RecapTable(c, k, 38, R + 54, 596, new[] { "순위", "구단", "경기", "승", "무", "패", "승점", "차" }, new[] { .7f, 2.4f, .7f, .6f, .6f, .6f, .8f, .7f }, new[] { 1, 0, 2, 2, 2, 2, 2, 2 }, d.Around, 32, d.AroundMine);

            Panel(656, R, 440, 380, "상대 순위별 · 홈과 원정", "경기당 승점");
            RecapTable(c, k, 668, R + 54, 416, new[] { "상대", "경기", "승", "무", "패", "득", "실", "경기당" }, new[] { 1.4f, .7f, .55f, .55f, .55f, .55f, .55f, 1f }, new[] { 0, 2, 2, 2, 2, 2, 2, 2 }, d.Tiers, 32, -1,
                (r, i) => i == 7 ? k.Chart : i == 0 ? k.Text : k.Soft);
            for (int i = 0; i < d.HomeAway.Length; i++)
            {
                var h = d.HomeAway[i]; float y = R + 200 + i * 86;
                Say(c, h.Venue, 800, 16, 680, y, 26, k.Text); Say(c, h.Record, 700, 15, 734, y, 26, k.Soft);
                Say(c, h.F + "득 " + h.A + "실", 600, 14, 1072, y, 26, k.Soft, 2);
                Say(c, h.Pts + "점", 800, 15, 680, y + 30, 22, i == 0 ? k.Good : k.Bad);
                Plate(c, 740, y + 37, 260, 8, 4, k.Track); Plate(c, 740, y + 37, 260 * h.PerGame / 3f, 8, 4, i == 0 ? k.Chart : k.Muted);
                Say(c, h.PerGame.ToString("0.00"), 800, 15, 1072, y + 30, 22, k.Text, 2);
            }

            Panel(1106, R, 468, 380, d.Next.Length > 0 ? "다음 " + Math.Min(3, d.Next.Length) + "경기" : "다음 경기", "상대 순위 · 승점");
            float ty = R + 54; Plate(c, 1118, ty, 444, 26, 0, k.Head);
            Say(c, "날짜", 600, 13, 1128, ty, 26, k.Soft); Say(c, "상대", 600, 13, 1196, ty, 26, k.Soft); Say(c, "장소", 600, 13, 1420, ty, 26, k.Soft, 1); Say(c, "순위", 600, 13, 1480, ty, 26, k.Soft, 1); Say(c, "승점", 600, 13, 1550, ty, 26, k.Soft, 2);
            if (d.Next.Length == 0) Empty(c, k, 1128, ty + 30);
            for (int i = 0; i < Math.Min(3, d.Next.Length); i++)
            {
                float y = ty + 26 + i * 40; HLine(c, 1118, y + 40, 444, k.Line);
                Say(c, d.Next[i].Date, 700, 15, 1128, y, 40, k.Text);
                slots.Add(new Slot { Kind = "crest", Id = d.Next[i].Team, X = 1196, Y = y + 9, W = 22, H = 22 });
                c.Disc(1207, y + 20, 11, k.Ring); Say(c, (d.Next[i].Team ?? " ").Substring(0, Math.Min(1, (d.Next[i].Team ?? "").Length)), 800, 11, 1207, y + 12, 16, k.Soft, 1);
                Say(c, d.Next[i].Team, 800, 16, 1226, y, 40, k.Text);
                Say(c, d.Next[i].Venue, 700, 14, 1420, y, 40, k.Soft, 1); Say(c, d.Next[i].Pos, 700, 14, 1480, y, 40, k.Text, 1); Say(c, d.Next[i].Pts, 800, 15, 1550, y, 40, k.Text, 2);
            }
            float by = ty + 26 + Math.Max(1, Math.Min(3, d.Next.Length)) * 40 + 24;
            Plate(c, 1118, by, 444, 120, 6, k.Box2);
            Say(c, "이사회 목표", 700, 14, 1132, by + 10, 24, k.Soft);
            Say(c, d.Board, 800, 17, 1132, by + 36, 28, k.Text, 0, 420);
            Say(c, d.BoardLine, 600, 14, 1132, by + 72, 24, k.Accent, 0, 420);

            // ---- row F: goals, assists, best grades ----
            R = top + 1010;
            Panel(26, R, 520, 386, "득점 상위 5명", "리그");
            Panel(556, R, 500, 386, "도움 상위 5명", "리그");
            void Board(float x, float w, (string Name, int N)[] rows, (string Name, string Line)[] lines, string unit)
            {
                float y = R + 58;
                if (rows.Length == 0) { Empty(c, k, x + 16, y); return; }
                var top = rows[0];
                slots.Add(new Slot { Kind = "face", Id = top.Name, X = x + 14, Y = y, W = 64, H = 64 });
                c.Disc(x + 46, y + 32, 32, k.Ring); Say(c, Initials(top.Name), 800, 20, x + 46, y + 18, 28, k.Soft, 1);
                Say(c, top.Name, 800, 22, x + 92, y + 4, 32, k.Text, 0, w - 220);
                Say(c, lines.Length > 0 ? lines[0].Line : "", 600, 14, x + 92, y + 36, 22, k.Soft);
                Say(c, top.N + unit, 800, 34, x + w - 16, y + 8, 48, k.Chart, 2);
                int best = Math.Max(1, rows[0].N); float ry2 = y + 82;
                for (int i = 1; i < rows.Length; i++)
                {
                    float yy = ry2 + (i - 1) * 56; HLine(c, x + 12, yy + 56, w - 24, k.Line);
                    Say(c, (i + 1) + "", 800, 15, x + 26, yy, 56, k.Faint, 1);
                    slots.Add(new Slot { Kind = "face", Id = rows[i].Name, X = x + 42, Y = yy + 12, W = 32, H = 32 });
                    c.Disc(x + 58, yy + 28, 16, k.Ring); Say(c, Initials(rows[i].Name), 800, 11, x + 58, yy + 20, 16, k.Soft, 1);
                    Say(c, rows[i].Name, 700, 16, x + 86, yy + 6, 24, k.Text, 0, w - 270);
                    Say(c, i < lines.Length ? lines[i].Line : "", 600, 13, x + 86, yy + 30, 20, k.Faint, 0, w - 270);
                    Plate(c, x + w - 160, yy + 24, 100, 8, 4, k.Track); Plate(c, x + w - 160, yy + 24, 100f * rows[i].N / best, 8, 4, k.Chart);
                    Say(c, rows[i].N + "", 800, 16, x + w - 16, yy, 56, k.Text, 2);
                }
            }
            var sc2 = new (string, int)[d.Scorers.Length]; for (int i = 0; i < sc2.Length; i++) sc2[i] = (d.Scorers[i].Name, d.Scorers[i].Goals);
            var mk = new (string, int)[d.Makers.Length]; for (int i = 0; i < mk.Length; i++) mk[i] = (d.Makers[i].Name, d.Makers[i].Assists);
            Board(26, 520, sc2, d.ScorerLines, "골"); Board(556, 500, mk, d.MakerLines, "도움");

            Panel(1066, R, 508, 386, "이번 시즌 최고 등급", "진행 중");
            if (d.Grades.Length == 0) Empty(c, k, 1080, R + 60);
            for (int i = 0; i < Math.Min(4, d.Grades.Length); i++)
            {
                float y = R + 60 + i * 74;
                slots.Add(new Slot { Kind = "face", Id = d.Grades[i][0], X = 1082, Y = y + 6, W = 52, H = 52 });
                c.Disc(1108, y + 32, 26, k.Ring); Say(c, Initials(d.Grades[i][0]), 800, 16, 1108, y + 20, 24, k.Soft, 1);
                Say(c, d.Grades[i][0], 800, 18, 1148, y + 8, 28, k.Text);
                Say(c, d.Grades[i][3], 600, 13, 1148, y + 36, 20, k.Soft);
                Plate(c, 1440, y + 14, 52, 36, 6, i == 0 ? k.Chart : k.Chip); Say(c, d.Grades[i][1], 800, 18, 1466, y + 14, 36, i == 0 ? k.OnGold : k.OnDraw, 1);
                Say(c, d.Grades[i][2], 800, 18, 1560, y + 14, 36, k.Text, 2);
                HLine(c, 1078, y + 70, 484, k.Line);
            }
            Say(c, "등급 = 시즌 평점 · 출전 · 공헌을 100점으로", 600, 13, 1080, R + 352, 22, k.Faint);
        }

        private static float height(Canvas c) => c.H / c.S;
        private void Empty(Canvas c, Ink k, float x, float y) => Say(c, "아직 기록 없음", 600, 15, x, y, 30, k.Faint);

        /// <summary>A plain table: head row on a darker strip, thin lines between rows, one row lit when it is ours.</summary>
        private void RecapTable(Canvas c, Ink k, float x, float y, float w, string[] heads, float[] rel, int[] align, string[][] rows, float rowH, int mine = -1, Func<int, int, int> tint = null)
        {
            float sum = 0; foreach (var r in rel) sum += r;
            float[] at = new float[rel.Length + 1]; for (int i = 0; i < rel.Length; i++) at[i + 1] = at[i] + w * rel[i] / sum;
            float X(int i) => align[i] == 0 ? x + at[i] + 10 : align[i] == 1 ? x + (at[i] + at[i + 1]) / 2 : x + at[i + 1] - 10;
            if (heads != null)
            {
                Plate(c, x, y, w, 26, 0, k.Head);
                for (int i = 0; i < heads.Length; i++) Say(c, heads[i], 600, 13, X(i), y, 26, k.Soft, align[i]);
                y += 26;
            }
            for (int r = 0; r < rows.Length; r++)
            {
                float yy = y + r * rowH;
                if (r == mine) { Plate(c, x, yy, w, rowH, 0, k.Mine); c.Box(x, yy, 3, rowH, k.Accent, k.Accent); }
                HLine(c, x, yy + rowH, w, k.Line);
                for (int i = 0; i < rows[r].Length && i < rel.Length; i++)
                {
                    int ink = tint?.Invoke(r, i) ?? (r == mine ? (k.Page == 0xffffff ? 0xb4561a : k.Chart) : i == 0 ? k.Text : k.Soft);
                    Say(c, rows[r][i], i == 0 || r == mine ? 700 : 600, 15, X(i), yy, rowH, ink, align[i], at[i + 1] - at[i] - 14);
                }
            }
        }

        private static string Initials(string name)
        {
            var p = name.Split(' '); return p.Length > 1 ? "" + p[0][0] + p[p.Length - 1][0] : name.Substring(0, Math.Min(2, name.Length));
        }

        // ---------- 깔끔 화이트 look ----------
        private void PaintClean(Canvas c, PageOne d, Ink k, List<Slot> slots)
        {
            c.Fill(k.Page);
            // top line: chapters as quiet words, the open one on a grey pill
            if (d.Chrome) {
            Say(c, "시즌 결산", 800, 17, 32, 10, 40, k.Text);
            string[] ch = { "지금까지", "순위·대회", "선수 기록", "이적·재정", "수상·기록", "팬·구단·신문", "다음 일정" };
            float all = 0; foreach (var s in ch) all += Measure(s, 600, 14) + 26; float cx0 = 800 - all / 2;
            for (int i = 0; i < ch.Length; i++)
            {
                float w = Measure(ch[i], 600, 14) + 26;
                if (i == 0) Plate(c, cx0, 13, w, 28, 14, 0xececf0);
                Say(c, ch[i], i == 0 ? 700 : 600, 14, cx0 + w / 2, 13, 28, i == 0 ? k.Text : k.Soft, 1); cx0 += w;
            }
            Say(c, d.Season, 700, 14, 1340, 10, 40, k.Text, 2);
            Plate(c, 1360, 13, 104, 28, 14, 0xececf0); Say(c, "보기 설정", 600, 14, 1412, 13, 28, k.Text, 1);
            Plate(c, 1474, 13, 94, 28, 14, k.Pill); Say(c, "공유/저장", 700, 14, 1521, 13, 28, k.PillText, 1);
            HLine(c, 0, 52, 1600, k.Line);
            }

            // hero
            slots.Add(new Slot { Kind = "crest", Id = d.Club, X = 760, Y = 74, W = 80, H = 92 });
            Say(c, d.Season + " " + d.League + " " + d.Stage, 600, 17, 800, 176, 28, k.Soft, 1);
            SayGrad(c, d.Position + "위.", 800, 96, 800, 204, 112, k.GradA, k.GradB, 1);
            Say(c, d.Lead, 800, 72, 800, 314, 92, k.Text, 1);
            Say(c, d.Sub, 600, 22, 800, 412, 34, k.Soft, 1);
            float bw = Measure("순위표 보기", 700, 15) + 40; Plate(c, 800 - bw - 8, 460, bw, 36, 18, k.Pill); Say(c, "순위표 보기", 700, 15, 800 - 8 - bw / 2, 460, 36, k.PillText, 1);
            Say(c, "선수 기록 보기 ›", 700, 15, 820, 460, 36, k.Accent);
            slots.Add(new Slot { Kind = "go", Id = "1", X = 800 - bw - 8, Y = 460, W = bw, H = 36 });
            slots.Add(new Slot { Kind = "go", Id = "2", X = 820, Y = 460, W = Measure("선수 기록 보기 ›", 700, 15), H = 36 });

            // five people of the season
            for (int i = 0; i < d.People.Length; i++)
            {
                float mid = (d.People.Length - 1) / 2f, cx = 800 + (i - mid) * 168, r = Math.Abs(i - mid) < .1f ? 62 : 52, cy = 600;
                slots.Add(new Slot { Kind = "face", Id = d.People[i].Name, X = cx - r, Y = cy - r, W = 2 * r, H = 2 * r });
                c.Disc(cx, cy, r, 0xe8e8ed); Say(c, Initials(d.People[i].Name), 800, r * .5f, cx, cy - r * .4f, r * .8f, 0x8e8e93, 1);
                Say(c, d.People[i].Name, 800, 15, cx, 670, 22, k.Text, 1, 160);
                Say(c, d.People[i].Line, 600, 13, cx, 692, 20, k.Soft, 1, 160);
                Say(c, d.People[i].Big, 800, 14, cx, 712, 20, k.Text, 1);
            }

            // stat strip
            int gp = d.Won + d.Drawn + d.Lost;
            var st = new (string L, string V, string U, string S)[]
            {
                ("리그 순위", d.Position + "", "위", d.Teams + "팀 · 예상 " + d.Predicted + "위"), ("승점", d.Points + "", "점", d.Won + "승 " + d.Drawn + "무 " + d.Lost + "패"),
                ("득점", d.GoalsFor + "", "골", "경기당 " + (d.GoalsFor / (float)Math.Max(1, gp)).ToString("0.00") + "골"), ("실점", d.GoalsAgainst + "", "골", "경기당 " + (d.GoalsAgainst / (float)Math.Max(1, gp)).ToString("0.00") + " · 득실 " + (d.GoalsFor - d.GoalsAgainst).ToString("+0;−0;0")),
                ("승률", (d.Won * 100f / Math.Max(1, gp)).ToString("0.0"), "%", gp + "경기 중 " + d.Won + "승"), ("남은 경기", d.Left + "", "경기", "홈 " + d.LeftHome + " · 원정 " + d.LeftAway)
            };
            float colW = 1240f / 6f;
            for (int i = 0; i < 6; i++)
            {
                float cx = 180 + colW * (i + .5f);
                if (i > 0) VLine(c, 180 + colW * i, 760, 76, k.Line);
                Say(c, st[i].L, 600, 13, cx, 758, 20, k.Soft, 1);
                float vw = Measure(st[i].V, 800, 32), uw = Measure(st[i].U, 700, 16);
                Say(c, st[i].V, 800, 32, cx - (vw + uw) / 2, 778, 40, k.Text); Say(c, st[i].U, 700, 16, cx - (vw + uw) / 2 + vw + 2, 790, 30, k.Text);
                Say(c, st[i].S, 600, 12, cx, 818, 18, k.Soft, 1);
            }

            // black band
            c.Box(0, 870, 1600, 750, k.Band, k.Band);
            var nums = new (string V, string U, string S)[]
            {
                (gp + "", "경기", d.Span), (d.GoalsFor + "", "골", d.TopScorer.Length > 0 ? "가장 많이 넣은 이름은 " + d.TopScorer + "." : "넣은 골"),
                (d.CleanSheets + "", "번", "골문을 끝까지 잠근 날."), (d.Won + "", "승", "가장 길게는 " + d.BestRun + "경기를 내리 이겼다.")
            };
            for (int i = 0; i < 4; i++)
            {
                float cx = 200 + 400 * i, vw = Measure(nums[i].V, 800, 92), uw = Measure(nums[i].U, 800, 34), x0 = cx - (vw + uw) / 2;
                SayGrad(c, nums[i].V, 800, 92, x0, 920, 110, k.GradA, k.GradB);
                SayGrad(c, nums[i].U, 800, 34, x0 + vw + 4, 976, 50, k.GradA, k.GradB);
                Say(c, nums[i].S, 600, 17, cx, 1040, 28, k.BandSoft, 1, 380);
            }
            // points and what they lead to
            float pw = Measure(d.Points + "", 800, 150);
            SayGrad(c, d.Points + "", 800, 150, 150, 1110, 170, k.GradA, k.GradB);
            SayGrad(c, "점", 800, 54, 150 + pw + 6, 1196, 70, k.GradA, k.GradB);
            Say(c, gp + "경기를 치르며 쌓은 승점이에요. 이 속도라면 시즌이 끝날 때", 600, 19, 150, 1282, 30, k.BandSoft);
            Say(c, d.Expected + "점, 남은 경기를 모두 이기면 " + d.MaxPoints + "점이 돼요.", 600, 19, 150, 1312, 30, k.BandSoft);
            var rows = new List<(string, string, int)> { ("경기당 승점", d.PerGame.ToString("0.00") + "점", 0), ("예상 승점", d.Expected + "점", 0), ("전승 시", d.MaxPoints + "점", 0) };
            foreach (var r in d.Race) rows.Add((r.Label, r.Value, r.Tone));
            for (int i = 0; i < rows.Count; i++)
            {
                float y = 1124 + i * 36; HLine(c, 860, y, 590, 0x2c2c2e);
                Say(c, rows[i].Item1, 600, 16, 860, y, 36, k.BandSoft);
                Say(c, rows[i].Item2, 800, 16, 1450, y, 36, rows[i].Item3 > 0 ? 0x5fd38a : rows[i].Item3 < 0 ? 0xff6b5e : k.BandText, 2);
            }
            // the climb
            var pts = Running(d.Form); int n = pts.Count - 1; int max = Math.Max(1, d.MaxPoints);
            if (n >= 2) {
            float gx = 150, gy = 1420, gw = 1300 * n / (float)(n + d.Left), gh = 170;
            Climb(c, pts, gx, gy, gw, gh, 0, k.Chart, 0x5a3416, k.Band, 3f, max);
            float lx = gx + gw, lyy = gy + gh - gh * d.Points / max, ex = 150 + 1300, ey = gy + gh - gh * d.Expected / max;
            for (float t = 0; t < 1f; t += .06f) c.Disc(lx + (ex - lx) * t, lyy + (ey - lyy) * t, 1.8f, 0x8e8e93);
            c.Disc(lx, lyy, 7, k.Chart); c.Disc(lx, lyy, 3.5f, 0xffffff);
            Say(c, n + "R · " + d.Points + "점", 800, 15, lx, lyy - 40, 24, k.BandText, 1);
            Say(c, "예상 " + d.Expected + "점", 700, 14, ex, ey + 10, 22, k.BandSoft, 2);
            Say(c, "1R", 600, 13, gx, gy + gh + 6, 20, 0x6e6e73, 0); Say(c, (n + d.Left) + "R", 600, 13, 1450, gy + gh + 6, 20, 0x6e6e73, 2);
            }

            // everything else, on quiet grey cards
            float cmw = 1548f / Math.Max(1, d.Months.Length); int cbest = 1; foreach (var m in d.Months) cbest = Math.Max(cbest, m.Pts);
            Say(c, "달마다 딴 승점", 800, 19, 26, 1636, 34, k.Text);
            for (int i = 0; i < d.Months.Length; i++)
            {
                var m = d.Months[i]; float x = 26 + i * cmw;
                Plate(c, x + 3, 1676, cmw - 6, 40, 10, Mix(0xfff4e8, 0xf0973a, .1f + .8f * m.Pts / cbest));
                Say(c, m.Month + " " + m.Pts + "점", 700, 15, x + cmw / 2, 1676, 40, k.Text, 1);
            }
            void Card(float x, float y, float w, float h, string title, string hint)
            {
                Plate(c, x, y, w, h, 14, k.Card);
                Say(c, title, 800, 19, x + 18, y + 8, 34, k.Text);
                if (!string.IsNullOrEmpty(hint)) Say(c, hint, 600, 14, x + w - 18, y + 10, 30, k.Soft, 2);
            }
            MoreRows(c, d, k, slots, 1736, Card);
        }
    }
}
