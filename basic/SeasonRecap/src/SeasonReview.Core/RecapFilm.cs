using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>mvp-clip-v1: the short film before the season MVP, the twin of live/mod-mvpclip.js (its draw() in the same 1920 × 1080 places). Three hints,
    /// then two scenes that fit his position; the ceremony's stage lies under it and is seen when it ends. Drawn into CastInk, so System only; the panel puts it up.</summary>
    internal sealed class RecapFilm
    {
        internal sealed class Man { internal int Side, No; internal float X, Y; }
        internal sealed class Frame { internal float T, X, Y; internal Man[] Men = Array.Empty<Man>(); }
        internal sealed class Scene
        {
            internal string Kind = "", Title = "", Under = "", Word = "", Cry = ""; internal int Count, Me, By; internal bool Assist;
            internal Frame[] Frames = Array.Empty<Frame>(); internal int[] Plate = { 0x8b1e2d, 0xdfe6eb }, Rim = { 0xffb42b, 0x1c2733 };
            internal (float X, float Y, float To, bool Assist)[] Goals = Array.Empty<(float, float, float, bool)>();
            internal int[] Games = Array.Empty<int>(); internal (int N, string Word)[] Counts = Array.Empty<(int, string)>();
            internal float From, Till;
        }

        internal string Name = ""; internal int Ink = 0x7d1f2c; internal (string Head, string Text)[] Hints = Array.Empty<(string, string)>(); internal Scene[] Scenes = Array.Empty<Scene>();
        internal const float HintLong = 2.7f; internal float End { get; private set; } = HintLong;
        private const int Gold = 0xf3d27a, White = 0xffffff, Night = 0x1b1200;

        internal RecapFilm Plan()
        {
            float t = HintLong;
            foreach (var s in Scenes) { s.From = t; s.Till = t += s.Kind switch { "goals" => 4.2f, "clean" or "games" => 3.8f, _ => 2.8f }; }
            End = t; return this;
        }

        /// <summary>Without a word from the page: what FM's own numbers can tell. Never a zero.</summary>
        internal static RecapFilm Of(PlayerSeason p, IReadOnlyDictionary<string, double> stats, int ink)
        {
            string kind = MvpLine.Kind(p), nation = p.NationName; int no = p.SquadNumber ?? 0; int N(string k) => (int)Math.Round(MvpLine.Of(p, stats, k));
            var hints = new List<(string, string)>(); if (!string.IsNullOrWhiteSpace(nation)) hints.Add(("국적", nation.Trim())); else if (p.Age > 0) hints.Add(("나이", p.Age + "세"));
            if (MvpLine.Spot(p) is { Length: > 0 } spot) hints.Add(("포지션", spot)); if (no > 0) hints.Add(("등번호", no.ToString(CultureInfo.InvariantCulture))); else if (p.Age > 0 && !string.IsNullOrWhiteSpace(nation)) hints.Add(("나이", p.Age + "세"));
            (int, string)[] Three(params (int N, string Word)[] all) => all.Where(q => q.N > 0).Take(3).ToArray();
            var first = kind == "gk" ? Three((N("sv"), "선방")) : kind == "df" ? Three((N("tkc"), "태클 성공"), (N("int"), "가로채기"), (N("clr"), "걷어내기"), (N("blk"), "막은 슛")) : Three((p.Goals, "골"), (p.Assists, "도움"));
            var next = kind == "gk" ? Three((N("cs"), "무실점")) : kind == "df" ? Three((N("cs"), "무실점"), (p.Goals, "골"), (p.Assists, "도움")) : Three((N("cc"), "기회 창출"), (N("kp"), "키패스"), (N("tkc"), "태클 성공"), (N("int"), "가로채기"));
            var scenes = new List<Scene>();
            if (first.Length > 0) scenes.Add(new Scene { Kind = "count", Counts = first, Title = kind == "gk" ? "막아 낸 슛" : kind == "df" ? "공을 빼앗고 끊어 낸 횟수" : "이번 시즌에 만든 골", Under = "시즌 전체" });
            if (next.Length > 0) scenes.Add(new Scene { Kind = "count", Counts = next, Title = kind is "gk" or "df" ? "골문을 지킨 시즌" : "동료에게 열어 준 길", Under = "시즌 전체" });
            if (scenes.Count == 0 && p.Appearances > 0) scenes.Add(new Scene { Kind = "count", Counts = new[] { (p.Appearances, "경기") }, Title = "이번 시즌에 뛴 경기", Under = "시즌 전체" });
            return new RecapFilm { Name = p.Name ?? "", Ink = ink, Hints = hints.ToArray(), Scenes = scenes.ToArray() }.Plan();
        }

        // ---- what the page sends ----
        private const string D36 = "0123456789abcdefghijklmnopqrstuvwxyz";
        private static int Two(string s, int i) => Math.Max(0, D36.IndexOf(s[i])) * 36 + Math.Max(0, D36.IndexOf(s[i + 1]));
        private static float Place(string s, int i) => (Two(s, i) - 100) / 1000f;
        private static int Rgb(string s, int none) => s is { Length: 7 } && s[0] == '#' && int.TryParse(s.AsSpan(1), NumberStyles.HexNumber, CultureInfo.InvariantCulture, out int v) ? v : none;

        /// <summary>Null when nothing in it can be shown.</summary>
        internal static RecapFilm Read(JsonElement at)
        {
            static IEnumerable<JsonElement> List(JsonElement a, string name, int most) => a.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.Array ? v.EnumerateArray().Take(most) : Array.Empty<JsonElement>();
            static int Int(JsonElement v) => (int)Math.Clamp(RecapFun.Number(v) ?? 0, 0, 9999);
            var film = new RecapFilm { Name = RecapFun.Text(at, "full", 80) ?? "", Ink = Rgb(RecapFun.Text(at, "color", 7), 0x7d1f2c) };
            film.Hints = List(at, "hint", 3).Where(h => h.ValueKind == JsonValueKind.Array && h.GetArrayLength() == 2).Select(h => (RecapFun.Text(h[0], 12) ?? "", RecapFun.Text(h[1], 24) ?? "")).Where(h => h.Item2.Length > 0).ToArray();
            var scenes = new List<Scene>();
            foreach (var q in List(at, "sc", 2))
            {
                if (q.ValueKind != JsonValueKind.Object) continue;
                var s = new Scene { Kind = RecapFun.Text(q, "k", 8) ?? "", Title = RecapFun.Text(q, "t", 60) ?? "", Under = RecapFun.Text(q, "s", 60) ?? "", Word = RecapFun.Text(q, "w", 12) ?? "", Cry = RecapFun.Text(q, "cry", 8) ?? "" };
                bool ok = false;
                if (s.Kind == "play")
                {
                    s.Me = q.TryGetProperty("me", out var me) ? Int(me) : 0; s.By = q.TryGetProperty("by", out var by) ? Int(by) : 0; s.Assist = RecapFun.Number(q, "as") == 1;
                    var pal = List(q, "pal", 2).ToArray(); for (int i = 0; i < pal.Length; i++) if (pal[i].ValueKind == JsonValueKind.Array && pal[i].GetArrayLength() == 2) { s.Plate[i] = Rgb(RecapFun.Text(pal[i][0], 7), s.Plate[i]); s.Rim[i] = Rgb(RecapFun.Text(pal[i][1], 7), s.Rim[i]); }
                    var frames = new List<Frame>(); float last = -1f;
                    foreach (var f in List(q, "f", 240))
                    {
                        if (f.ValueKind != JsonValueKind.Array || f.GetArrayLength() != 2 || RecapFun.Number(f[0]) is not double t || RecapFun.Text(f[1], 400) is not { Length: >= 4 } line || t < last || t > 60000) continue;
                        var men = new List<Man>(); for (int i = 4; i + 7 <= line.Length; i += 7) men.Add(new Man { Side = Math.Max(0, D36.IndexOf(line[i])), No = Two(line, i + 1), X = Place(line, i + 3), Y = Place(line, i + 5) });
                        frames.Add(new Frame { T = last = (float)t, X = Place(line, 0), Y = Place(line, 2), Men = men.ToArray() });
                    }
                    s.Frames = frames.ToArray(); ok = frames.Count > 5;
                }
                else if (s.Kind == "goals")
                {
                    s.Goals = List(q, "L", 90).Where(g => g.ValueKind == JsonValueKind.Array && g.GetArrayLength() == 4).Select(g => ((float)Math.Clamp(RecapFun.Number(g[0]) ?? .9, 0, 1), (float)Math.Clamp(RecapFun.Number(g[1]) ?? .5, 0, 1), (float)Math.Clamp(RecapFun.Number(g[2]) ?? .5, 0, 1), Int(g[3]) == 1)).ToArray();
                    ok = s.Goals.Length > 0;
                }
                else if (s.Kind is "clean" or "games") { s.Games = List(q, "L", 80).Select(Int).ToArray(); ok = s.Games.Length > 0 && (s.Kind == "clean" ? s.Games.Any(g => g == 0) : s.Games.Any(g => g > 0)); }
                else if (s.Kind == "count") { s.Counts = List(q, "R", 3).Where(r => r.ValueKind == JsonValueKind.Array && r.GetArrayLength() == 2).Select(r => (Int(r[0]), RecapFun.Text(r[1], 16) ?? "")).Where(r => r.Item1 > 0).ToArray(); ok = s.Counts.Length > 0; }
                if (ok) scenes.Add(s);
            }
            film.Scenes = scenes.ToArray();
            return scenes.Count > 0 ? film.Plan() : null;
        }

        // ---- one still at t seconds; everything below is written in 1920 × 1080 ----
        private const float Z = 1456f / 1920f;
        private static float Cut(float v) => v < 0f ? 0f : v > 1f ? 1f : v;
        private static float At(float t, float a, float b) => Cut((t - a) / (b - a));
        private static float Out(float q) => 1f - (1f - q) * (1f - q) * (1f - q);
        private static float Lerp(float a, float b, float k) => a + (b - a) * k;
        private int Shade(float k) => k < 0f ? CastInk.Mix(Ink, 0, -k) : CastInk.Mix(Ink, White, k);
        // y = where the letters stand, as on the page's canvas
        private static void Say(CastInk g, string s, float x, float y, float size, int rgb = White, int align = -1, float room = 1500f, float a = 1f) => g.Say(s, align < 0 ? x : align == 0 ? x - room / 2f : x - room, y - size * .36f, room, size, rgb, a, align);

        internal void Draw(CastInk g, float t)
        {
            g.Begin(1456f, 818f); g.Lay(Z, 0f, 0f);
            var s = Scenes.FirstOrDefault(q => t >= q.From && t < q.Till) ?? (t >= HintLong && Scenes.Length > 0 ? Scenes[^1] : null);
            if (s == null) Hint(g, t);
            else
            {
                float u = Math.Min(t, s.Till) - s.From, d = s.Till - s.From;
                switch (s.Kind) { case "play": Play(g, s, u, d); break; case "goals": Goals(g, s, u, d); break; case "count": Count(g, s, u); break; default: Squares(g, s, u, d); break; }
            }
            float flash = 1f - (End - t) / .3f; foreach (var q in Scenes) flash = Math.Max(flash, 1f - Math.Abs(t - q.From) / .16f);
            if (flash <= 0f) return;
            if (flash > .45f) g.Words.Clear();   // words lie over every shape
            g.Box(0, 0, 1920, 1080, 0, 0xfff4d6, Math.Min(1f, flash) * .95f);
        }

        /// <summary>What lies over the stage until it is opened: the dark man on the club's rays.</summary>
        internal void Closed(CastInk g, float w, float h)
        {
            g.Begin(1456f, 818f); float z = Math.Max(w / 1920f, h / 1080f); g.Lay(z, (w - 1920f * z) / 2f, (h - 1080f * z) / 2f); Rays(g, 0f); Someone(g, 960f, 800f, 3.4f);
            Say(g, "?", 960, 610, 230, Gold, 0); g.Lay(1f, 0f, 0f);
            Say(g, "올해의 선수는 누구일까요?", w / 2f, h * .13f, 44, White, 0, w - 60f);
            g.Box(w / 2f - 150f, h - 104f, 300f, 64f, 12f, 0xd9a63c); g.Say("MVP 공개하기", w / 2f - 140f, h - 72f, 280f, 28f, Night, 1f, 0);
        }

        private void Rays(CastInk g, float t)
        {
            int top = Shade(-.32f), foot = Shade(-.86f); for (int i = 0; i < 27; i++) g.Box(-4, i * 40f - 1f, 1928, 42f, 0, CastInk.Mix(top, foot, i / 26f));
            for (int i = 0; i < 14; i++)
            {
                double turn = t * .035 + (i + 1) * Math.PI / 7; float c = (float)Math.Cos(turn), s = (float)Math.Sin(turn); void To(float x, float y) => g.To(960 + x * c - y * s, 560 + x * s + y * c);
                g.Start(); To(0, 0); To(-150, -1300); To(150, -1300); g.Fill(White, .05f);
            }
            for (int i = 0; i < 9; i++) g.Dot(960, 470, 620 - i * 66f, White, .024f);
        }

        // the silhouette of mod-mvpclip.js, its curves as points
        private static readonly float[] Figure = Outline();
        private static float[] Outline()
        {
            var at = new List<float>(); float px = 100, py = 18; at.Add(px); at.Add(py);
            void C(float a, float b, float c, float d, float e, float f) { for (int i = 1; i <= 6; i++) { float k = i / 6f, q = 1f - k; at.Add(px + 3 * q * q * k * a + 3 * q * k * k * c + k * k * k * e); at.Add(py + 3 * q * q * k * b + 3 * q * k * k * d + k * k * k * f); } px += e; py += f; }
            C(-27, 0, -43, 20, -43, 47); C(0, 13, 3, 24, 8, 33); C(4, 8, 8, 13, 9, 21); C(1, 9, -3, 14, -15, 19); C(-24, 9, -41, 20, -47, 62); px += 176; at.Add(px); at.Add(py);
            C(-6, -42, -23, -53, -47, -62); C(-12, -5, -16, -10, -15, -19); C(1, -8, 5, -13, 9, -21); C(5, -9, 8, -20, 8, -33); C(0, -27, -16, -47, -43, -47);
            return at.ToArray();
        }
        private static void Someone(CastInk g, float x, float foot, float z)
        {
            // in three pieces from top to bottom, so that every filled outline is a simple one
            g.Start(); for (int i = 0; i < Figure.Length; i += 2) g.To(x + (Figure[i] - 100f) * z, foot + (Figure[i + 1] - 200f) * z); g.Fill(0x0a0708, 1f);
        }

        private void Hint(CastInk g, float t)
        {
            Rays(g, t); Someone(g, 960, 780, 3.05f + .1f * At(t, 1.9f, HintLong)); Say(g, "?", 960, 560, 230, Gold, 0);
            Say(g, "올해의 선수는 누구일까요?", 960, 128, 68, White, 0, 1600, Out(At(t, 0f, .45f)));
            const float w = 400f, gap = 36f; int n = Hints.Length; float x0 = 960 - (n * w + (n - 1) * gap) / 2f;
            for (int i = 0; i < n; i++)
            {
                float k = At(t, .5f + i * .6f, .8f + i * .6f), x = x0 + i * (w + gap) + w / 2f, s = k > 0f ? Lerp(1.35f, 1f, Out(k)) : 1f;
                g.Box(x - w / 2f * s - 5f, 890 - 110 * s, w * s + 10f, 220 * s, 18, k > 0f ? 0xd9a63c : White, k > 0f ? 1f : .19f); g.Box(x - w / 2f * s, 890 - 105 * s, w * s, 210 * s, 14, 0x17120d);
                Say(g, Hints[i].Head, x, 890 - 48 * s, 32 * s, k > 0f ? 0xd8cfc6 : 0x6d6660, 0, w);
                if (k > 0f) Say(g, Hints[i].Text, x, 890 + 62 * s, (i == 0 ? 76 : 104) * s, i == 1 ? Gold : White, 0, w - 50, Math.Min(1f, k * 3f));
            }
        }

        private static float X(float x, bool half) => half ? x * 2000f - 200f : 120f + x * 1680f;
        private static float Y(float y) => 120f + y * 820f;
        private void Lawn(CastInk g, bool lines, bool half = false)
        {
            g.Box(-4, -4, 1928, 1088, 0, Shade(-.76f)); if (!lines) return;
            void Frame(float x, float y, float w, float h) { float l = X(x, half), r = X(x + w, half); g.Start(); g.To(l, Y(y)); g.To(r, Y(y)); g.To(r, Y(y + h)); g.To(l, Y(y + h)); g.Stroke(White, .4f, 4, true); }
            for (int i = half ? 4 : 0; i < 8; i += 2) g.Box(X(i / 8f, half), Y(0), half ? 250 : 210, 820, 0, White, .032f);
            Frame(half ? .5f : 0f, 0, half ? .5f : 1f, 1); Frame(.843f, .2f, .157f, .6f); Frame(.948f, .365f, .052f, .27f);
            g.Start(); for (int i = 0; i <= 40; i++) { double a = half ? -Math.PI / 2 + i * Math.PI / 40 : i * Math.PI / 20; g.To(X(.5f, half) + (half ? 120f : 110f) * (float)Math.Cos(a), Y(.5f) + (half ? 120f : 110f) * (float)Math.Sin(a)); } g.Stroke(White, .4f, 4);
            if (!half) { Frame(0, .2f, .157f, .6f); Frame(0, .365f, .052f, .27f); g.Line(X(.5f, false), Y(0), X(.5f, false), Y(1), White, .4f, 4); }
            g.Box(X(1, half), Y(.446f), 35, 88.6f, 0, White, .32f);
        }
        private static void Spot(CastInk g, float x, float y, float r, int fill, int rim, float wide = 5f, float a = 1f) { g.Dot(x, y, r + wide / 2f, rim, a); g.Dot(x, y, r - wide / 2f, fill, a); }
        private static void Foot(CastInk g, Scene s, float k)
        {
            float y = Lerp(1050, 1022, Out(k)), w = Math.Min(1100f, CastInk.Em(s.Title) * 56f); Say(g, s.Title, 120, y, 56, White, -1, 1100, k); Say(g, s.Under, 120 + w + 14, y, 35, 0xdcd5c8, -1, 1920 - 250 - w, k);
        }

        private void Play(CastInk g, Scene s, float t, float d)
        {
            var F = s.Frames; float end = F[^1].T, now = end * (1f - (float)Math.Pow(1f - Cut(t / (d - .55f)), 1.35)); int i = Array.FindLastIndex(F, f => f.T <= now); if (i < 0) i = 0;
            var a = F[i]; var b = F[Math.Min(F.Length - 1, i + 1)]; float u = b.T > a.T ? Cut((now - a.T) / (b.T - a.T)) : 0f, bx = Lerp(a.X, b.X, u), by = Lerp(a.Y, b.Y, u);
            Lawn(g, true); float qx = float.NaN, qy = 0f; int from = Array.FindIndex(F, f => f.T > now - 1300f); if (from < 0) from = i;
            for (int j = from; j <= i + 1; j++)
            {
                float x = X(j <= i ? F[j].X : bx, false), y = Y(j <= i ? F[j].Y : by), k = (j - from + 1f) / (i - from + 2f);
                if (!float.IsNaN(qx)) g.Line(qx, qy, x, y, White, .6f * k, 3f + 9f * k); qx = x; qy = y;
            }
            var stars = new List<(float X, float Y, int No, bool Star)>();
            foreach (var p in a.Men)
            {
                var q = Array.Find(b.Men, m => m.Side == p.Side && m.No == p.No) ?? p; float x = X(Lerp(p.X, q.X, u), false), y = Y(Lerp(p.Y, q.Y, u)); bool me = p.Side == 0 && p.No == s.Me, he = p.Side == 0 && s.By > 0 && p.No == s.By;
                if (me || he) stars.Add((x, y, p.No, s.Assist ? he : me)); else Spot(g, x, y, 19, p.Side < 2 ? s.Plate[p.Side] : 0xc9d3da, p.Side < 2 ? s.Rim[p.Side] : 0x3b4650, 4);
            }
            foreach (var m in stars.OrderBy(m => m.Star)) { Spot(g, m.X, m.Y, m.Star ? 33 : 26, m.Star ? Gold : White, m.Star ? White : Gold); Say(g, m.No.ToString(CultureInfo.InvariantCulture), m.X, m.Y + 12, m.Star ? 34 : 28, Night, 0, 60); }
            Spot(g, X(bx, false), Y(by), 12, White, 0x222222);
            float w = At(t, d - .6f, d - .1f);
            if (w > 0f)
            {
                g.Start(); float r = 30 + Out(w) * 190; for (int j = 0; j < 40; j++) g.To(X(bx, false) + r * (float)Math.Cos(j * Math.PI / 20), Y(by) + r * (float)Math.Sin(j * Math.PI / 20)); g.Stroke(Gold, 1f - w * .85f, 9, true);
                Say(g, s.Cry, 960, 470, Lerp(300, 220, Out(w)), Gold, 0);
            }
            Foot(g, s, At(t, .05f, .35f));
        }

        private void Goals(CastInk g, Scene s, float t, float d)
        {
            Lawn(g, true, true); const float w = 2.5f; float k = At(t, .15f, d - .75f) * (s.Goals.Length + w); int done = 0;
            for (int i = 0; i < s.Goals.Length; i++)
            {
                var q = s.Goals[i]; float a = Cut((k - i) / w), e = Out(a); if (a <= 0f) continue; if (a >= 1f) done++; int c = q.Assist ? White : Gold; float x0 = X(q.X, true), y0 = Y(q.Y), x = X(Lerp(q.X, 1.004f, e), true), y = Y(Lerp(q.Y, q.To, e));
                g.Line(x0, y0, x, y, c, a < 1f ? .95f : .5f, a < 1f ? 7 : 4); Spot(g, x0, y0, 15, c, Night); if (a < 1f) Spot(g, x, y, 11, White, 0x222222, 4);
            }
            Big(g, done, s.Word); Foot(g, s, At(t, 0f, .3f));
        }
        private static void Big(CastInk g, int n, string word, float a = 1f) { Say(g, n.ToString(CultureInfo.InvariantCulture), 112, 560, 330, Gold, -1, 640, a); Say(g, word, 120, 690, 88, White, -1, 640, a); }

        private static void Dots(CastInk g, float x, float y, int n, int cols, float z, float gap, int c, float a) { for (int i = 0; i < n; i++) g.Dot(x + i % cols * (z + gap) + z / 2f, y + i / cols * (z + gap) + z / 2f, z / 2f, c, a); }
        private void Count(CastInk g, Scene s, float t)
        {
            Lawn(g, false); bool one = s.Counts.Length == 1;
            for (int i = 0; i < s.Counts.Length; i++)
            {
                float e = Out(At(t, .1f + i * .3f, 1.7f + i * .3f)), a = Math.Min(1f, e * 4f); int v = s.Counts[i].N, n = (int)Math.Round(v * e), c = i > 0 ? White : Gold;
                if (one) { Big(g, n, s.Counts[i].Word, a); int cols = v > 180 ? 22 : 14; float z = 860f / cols - 12f; Dots(g, 940, Math.Max(130f, 500f - (float)Math.Ceiling(v / (float)cols) * (z + 12f) / 2f), Math.Min(n, cols * 16), cols, z, 12, c, a); }
                else { float x = 120 + i * (s.Counts.Length == 2 ? 860 : 580); Say(g, n.ToString(CultureInfo.InvariantCulture), x - 6, 340, 200, c, -1, 520, a); Say(g, s.Counts[i].Word, x, 425, 54, White, -1, 520, a); Dots(g, x, 480, Math.Min(n, 132), 12, 27, 12, c, i > 0 ? a * .69f : a); }
            }
            Foot(g, s, At(t, .05f, .35f));
        }

        private void Squares(CastInk g, Scene s, float t, float d)
        {
            Lawn(g, false); bool clean = s.Kind == "clean"; int n = s.Games.Length, cols = n > 48 ? 10 : 8, rows = (n + cols - 1) / cols, sofar = 0; float k = At(t, .15f, d - .8f) * n, w = 980f / cols, h = Math.Min(110f, 780f / rows);
            for (int i = 0; i < n; i++)
            {
                int v = s.Games[i]; bool on = i < k, hot = on && (clean ? v == 0 : v > 0); if (i < (int)k) sofar += clean ? v == 0 ? 1 : 0 : v;
                float z = hot ? 1f + .18f * (1f - Cut((k - i) / 3f)) : 1f, x = 820 + i % cols * w + w / 2f, y = 530 - rows * h / 2f + i / cols * h + h / 2f;
                g.Box(x - (w / 2f - 6) * z, y - (h / 2f - 6) * z, (w - 12) * z, (h - 12) * z, 10, hot ? Gold : White, hot ? 1f : .09f);
                if (on && (clean || v > 0)) Say(g, v.ToString(CultureInfo.InvariantCulture), x, y + h * .15f, h * .42f, hot ? Night : 0x8d8580, 0, w);
            }
            Big(g, sofar, clean ? "무실점" : s.Word); Foot(g, s, At(t, .05f, .35f));
        }
    }
}
