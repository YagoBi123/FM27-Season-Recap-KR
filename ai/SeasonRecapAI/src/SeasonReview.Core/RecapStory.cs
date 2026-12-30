using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>season-story-v1 (jacob 12-28 "스토리로보기 … 단추하나"): up to ten wide cards and an optional match chosen by the manager. The words and figures are the
    /// page's own (live/mod-seasonstory.js build(), posted with RecapFun), or a shorter set from FM's numbers when 야고비's page is not open (ReportPanel.A3Story).
    /// Drawn into CastInk, so System only: 1456 × 770 is one card. Pictures: "#me" our crest, "#t" the league's trophy, "#c12" a club, "f34" a man's face.</summary>
    internal sealed class RecapStory
    {
        internal const float Wide = 1456f, High = 770f;
        internal sealed class Man { internal string Name = "", Say = ""; internal uint Id; internal int Goals; }
        internal sealed class Line { internal string Name = "", Score = "", Text = "", Who = "", Match = ""; internal uint Club; internal bool Lost; }
        internal sealed class Card
        {
            internal string Kind = "", Go = "", Under = "", Fate = "", Score = "", Day = "", Ask = "", Say = "", Rest = "";
            internal string[] Title = Array.Empty<string>(), Said = Array.Empty<string>(); internal int[] Places = Array.Empty<int>(); internal (int At, int Place)? Low;
            internal (string Value, string Label)[] Facts = Array.Empty<(string, string)>(); internal Line[] Lines = Array.Empty<Line>(); internal Man[] Men = Array.Empty<Man>(); internal Man Best;
            internal int N, Place, Right; internal uint Foe; internal bool Better;
        }

        internal string Club = "", Season = ""; internal Card[] Cards = Array.Empty<Card>();
        internal int Main = 0x7a1428, Accent = 0xffb52e, Accent2 = 0xf0a21c, Deep = 0x35091a; internal const int Night = 0x121316, White = 0xffffff, Green = 0x17402c, Red = 0xc8102e;

        // ---- colours: the twin of paint() in mod-seasonstory.js ----
        private static double Light(double r, double g, double b) { static double One(double v) => (v /= 255) <= .04045 ? v / 12.92 : Math.Pow((v + .055) / 1.055, 2.4); return .2126 * One(r) + .7152 * One(g) + .0722 * One(b); }
        private static double Light(int c) => Light(c >> 16 & 255, c >> 8 & 255, c & 255);
        internal RecapStory Paint(int club)
        {
            int r = club >> 16 & 255, g = club >> 8 & 255, b = club & 255; bool gray = Math.Max(r, Math.Max(g, b)) - Math.Min(r, Math.Min(g, b)) < 34; int main = club, accent = 0xffb52e;
            if (Light(club) > .36) { main = 0x1b1e25; if (!gray) accent = club; }
            else { for (int i = 0; i < 40 && Light(main) > .13; i++) main = CastInk.Mix(main, 0, .1f); if (Light(main) < .008 || gray) main = CastInk.Mix(0x1e2129, main, .3f); }
            Main = main; Accent = accent; Accent2 = CastInk.Mix(accent, 0, .13f); Deep = CastInk.Mix(main, 0, .58f); return this;
        }

        // ---- what the page sends ----
        /// <summary>Null when it holds fewer than three cards that can be shown.</summary>
        internal static RecapStory Read(JsonElement at)
        {
            static IEnumerable<JsonElement> List(JsonElement a, string name, int most) => a.ValueKind == JsonValueKind.Object && a.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.Array ? v.EnumerateArray().Take(most) : Array.Empty<JsonElement>();
            static string Str(JsonElement a, string name, int most = 60) => RecapFun.Text(a, name, most) ?? "";
            static int Int(JsonElement a, string name, int most = 9999) => a.ValueKind == JsonValueKind.Object ? (int)Math.Clamp(RecapFun.Number(a, name) ?? 0, 0, most) : 0;
            static uint Id(JsonElement a, string name) => a.ValueKind == JsonValueKind.Object && RecapFun.Number(a, name) is double v && v > 0 && v <= uint.MaxValue ? (uint)v : 0;
            static string Any(JsonElement v, int most) => v.ValueKind == JsonValueKind.Number ? v.GetRawText() : RecapFun.Text(v, most) ?? "";
            static (string, string)[] Pairs(JsonElement a, string name) => List(a, name, 4).Where(p => p.ValueKind == JsonValueKind.Array && p.GetArrayLength() == 2).Select(p => (Any(p[0], 16), Any(p[1], 24))).Where(p => p.Item1.Length > 0).ToArray();
            static string[] Words(JsonElement a, string name) => a.TryGetProperty(name, out var v) ? v.ValueKind == JsonValueKind.Array ? v.EnumerateArray().Take(2).Select(x => RecapFun.Text(x, 60) ?? "").Where(x => x.Length > 0).ToArray() : RecapFun.Text(v, 80) is { Length: > 0 } one ? new[] { one } : Array.Empty<string>() : Array.Empty<string>();
            static int Rgb(JsonElement a, string name, int none) => RecapFun.Text(a, name, 7) is { Length: 7 } s && s[0] == '#' && int.TryParse(s.AsSpan(1), NumberStyles.HexNumber, CultureInfo.InvariantCulture, out int v) ? v : none;
            static Man One(JsonElement p) => new() { Name = Str(p, "n", 40), Id = Id(p, "id"), Goals = Int(p, "g", 200), Say = Str(p, "h", 40) };

            if (at.ValueKind != JsonValueKind.Object) return null;
            var story = new RecapStory { Club = Str(at, "club", 60), Season = Str(at, "season", 12) };
            if (at.TryGetProperty("col", out var col) && col.ValueKind == JsonValueKind.Object) { story.Main = Rgb(col, "m", story.Main); story.Accent = Rgb(col, "a", story.Accent); story.Accent2 = Rgb(col, "a2", story.Accent2); story.Deep = Rgb(col, "dk", story.Deep); }
            var cards = new List<Card>();
            foreach (var q in List(at, "cards", 11))
            {
                if (q.ValueKind != JsonValueKind.Object) continue;
                var c = new Card { Kind = Str(q, "k", 8), Go = Str(q, "go", 10), Title = Words(q, "t"), Said = Words(q, "s") }; bool ok = c.Title.Length > 0;
                if (cards.Count == 10 && c.Kind != "mine") break;
                switch (c.Kind)
                {
                    case "cover": c.Fate = Str(q, "f", 6); break;
                    case "place":
                        c.Place = Int(q, "pos", 99); c.Places = List(q, "V", 80).Select(v => (int)Math.Clamp(RecapFun.Number(v) ?? 0, 0, 99)).ToArray(); c.Facts = Pairs(q, "rec"); ok = c.Place > 0;
                        var low = List(q, "lo", 2).Select(v => (int)(RecapFun.Number(v) ?? -1)).ToArray(); if (low.Length == 2 && low[0] >= 0 && low[0] < c.Places.Length && low[1] > 0) c.Low = (low[0], low[1]); break;
                    case "month": c.Lines = List(q, "L", 8).Select(g => new Line { Name = Str(g, "n"), Club = Id(g, "c"), Score = Str(g, "s", 8), Lost = Str(g, "r", 1) == "L" }).Where(g => g.Name.Length > 0).ToArray(); ok &= c.Lines.Length > 0; break;
                    case "turn":
                        if (q.TryGetProperty("o", out var foe)) { c.Under = Str(foe, "n"); c.Foe = Id(foe, "c"); }
                        c.Score = Str(q, "sc", 8); c.Day = Str(q, "w", 12); c.Ask = Str(q, "ask"); c.Say = Str(q, "say", 30); c.Place = Int(q, "q", 99); c.Better = Int(q, "up", 1) == 1; ok &= c.Place > 0 && c.Score.Length > 0; break;
                    case "goals": c.N = Int(q, "n", 400); c.Men = List(q, "P", 3).Select(One).ToArray(); c.Rest = Str(q, "rest", 40); ok = c.N > 0 && c.Men.Length == 3; break;
                    case "sign": c.Best = One(q); c.Facts = Pairs(q, "N"); ok &= c.Best.Name.Length > 0; break;
                    case "fans": c.Lines = List(q, "L", 3).Select(g => new Line { Text = Str(g, "x", 80), Who = Str(g, "n", 30), Match = Str(g, "m", 40) }).Where(g => g.Text.Length > 0).ToArray(); ok &= c.Lines.Length > 0; break;
                    case "quiz": c.Men = List(q, "P", 3).Select(One).ToArray(); c.Right = Int(q, "a", 2); ok &= c.Men.Length == 3; break;
                    case "mvp": c.Best = One(q); c.N = Int(q, "big", 999); c.Facts = Pairs(q, "N"); ok = c.Best.Name.Length > 0; break;
                    case "end": c.Facts = Pairs(q, "T"); if (q.TryGetProperty("mvp", out var best) && best.ValueKind == JsonValueKind.Object) c.Best = One(best); ok = c.Facts.Length > 0; break;
                    case "mine":
                        if (cards.LastOrDefault()?.Kind != "end") continue;
                        c.Go = ""; c.Under = Str(q, "o", 80).Trim(); c.Score = Str(q, "sc", 8); c.Day = Str(q, "w", 11);
                        string[] scores = c.Score.Split('-');
                        if (c.Under.Length == 0 || c.Under.Any(char.IsControl) || scores.Length != 2 ||
                            !scores.All(s => s.Length is 1 or 2 && s.All(ch => ch >= '0' && ch <= '9')) ||
                            !DateTime.TryParseExact(c.Day, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _)) continue;
                        c.Title = new[] { "내가 고른 한 경기" };
                        c.Said = MatchRows(Str(q, "line", 240), 30, 2);
                        c.Lines = MatchRows(Str(q, "scorers", 360), 30, 3).Select(s => new Line { Text = s }).ToArray();
                        ok = true; break;
                    default: ok = false; break;
                }
                if (ok) cards.Add(c);
                if (c.Kind == "mine") break;
            }
            story.Cards = cards.ToArray(); return story.Fix() is { Cards: { Length: > 2 } } ? story : null;
        }

        // Break long Korean text once on receipt. Keep each grapheme intact and use plain, non-rich FM labels.
        private static string[] MatchRows(string text, int width, int limit)
        {
            text = text.Replace('\r', ' ').Replace('\n', ' ').Replace('\t', ' ').Trim();
            if (text.Length == 0) return Array.Empty<string>();
            if (char.IsHighSurrogate(text[^1])) text = text[..^1];
            var at = StringInfo.ParseCombiningCharacters(text);
            var rows = new List<string>();
            for (int i = 0; i < at.Length && rows.Count < limit; i += width)
            {
                bool more = i + width < at.Length, cut = more && rows.Count + 1 == limit;
                int end = more ? at[i + width - (cut ? 1 : 0)] : text.Length;
                rows.Add(text[at[i]..end] + (cut ? "…" : ""));
            }
            return rows.ToArray();
        }

        /// <summary>A question without its answer card, or the answer without the question before it, would give the man away.</summary>
        internal RecapStory Fix()
        {
            int ask = Array.FindIndex(Cards, c => c.Kind == "quiz"); if (ask >= 0 && !(ask + 1 < Cards.Length && Cards[ask + 1].Kind == "mvp")) Cards = Cards.Where((_, i) => i != ask).ToArray();
            return this;
        }

        /// <summary>The chapter of the recap that tells more about a card (0–6), −1 = none.</summary>
        internal static int Chapter(Card c) => c?.Go switch { "home" => 0, "table" or "turn" => 1, "players" => 2, "market" => 3, "honours" => 4, "club" or "say" => 5, _ => -1 };
        /// <summary>How long a card moves; after that it stands still and nothing is drawn any more.</summary>
        internal static float Moves(Card c) => c?.Kind switch { "mine" => 0f, "place" => 2.4f, "goals" => 2.2f, "fans" => 2.2f, "turn" => 2f, "month" => 1.9f, _ => 1.4f };
        /// <summary>Where the three answers lie on the card, for the panel's click areas.</summary>
        internal static (float X, float Y, float W, float H) Answer(int i) => (690f, 150f + i * 186f, 700f, 166f);

        // ---- one card at t seconds; answer = the man picked in the quiz, −1 = none yet ----
        internal void Draw(CastInk g, int index, float t, int answer = -1)
        {
            g.Begin(Wide, High); var c = Cards[index]; bool dark = c.Kind is "month" or "mvp" || c.Fate == "champ";
            switch (c.Kind)
            {
                case "cover": Cover(g, c, t); break;
                case "place": Placed(g, c, t); break;
                case "month": Month(g, c, t); break;
                case "turn": Turned(g, c, t); break;
                case "goals": Goals(g, c, t); break;
                case "sign": Signed(g, c, t); break;
                case "fans": Fans(g, c, t); break;
                case "quiz": Quiz(g, c, t, answer); break;
                case "mvp": Best(g, c, t); break;
                case "mine": Mine(g, c); break;
                default: Whole(g, c, t); break;
            }
            float w = (Wide - 56f - (Cards.Length - 1) * 6f) / Cards.Length;
            for (int i = 0; i < Cards.Length; i++) g.Box(28f + i * (w + 6f), 20f, w, 5f, 2.5f, dark ? Night : White, i <= index ? .95f : .28f);
            Head(g, dark ? Night : White);
        }
        private void Head(CastInk g, int ink) { g.Show("#me", 50f, 46f, 38f, 42f, 0f); g.Say(Club + "  " + Season, 100f, 67f, 700f, 23f, ink); }

        private static float Up(CastInk g, float t, float from) { float q = CastInk.Ease(t, from, .5f); g.A = q; return (1f - q) * 34f; }
        // Title lines share one size, so that the shorter one is not the louder one.
        private static void Title(CastInk g, string[] lines, float x, float y, float size, float room, int ink, float t, float from = .15f)
        {
            float most = lines.Max(CastInk.Em); if (most * size > room) size = room / most;
            for (int i = 0; i < lines.Length; i++) { float d = Up(g, t, from + i * .12f); g.Say(lines[i], x, y + i * size * 1.12f + d, room + 4f, size, ink); }
            g.A = 1f;
        }
        private static void Words(CastInk g, string s, float x, float y, float size, float room, int ink, float t, float from, float a = 1f, int align = -1) { float d = Up(g, t, from); g.Say(s, align < 0 ? x : align == 0 ? x - room / 2f : x - room, y + d, room, size, ink, a, align); g.A = 1f; }
        private static void Facts(CastInk g, (string Value, string Label)[] list, float x, float y, float step, int ink, float t, float from, float size = 62f)
        {
            for (int i = 0; i < list.Length; i++) { Words(g, list[i].Value, x + i * step, y, size, step - 18f, ink, t, from + i * .1f); Words(g, list[i].Label, x + i * step, y + size * .82f, 24f, step - 14f, ink, t, from + i * .1f, .82f); }
        }
        private static string Initial(string name) => string.IsNullOrEmpty(name) ? "" : name.Substring(0, 1);
        // A man without a picture keeps his place as a plain round with his first letter; the panel's picture lies over it.
        private static void Face(CastInk g, Man m, float x, float y, float side, float a, bool shown)
        {
            if (m == null) return; if (m.Id > 0 && shown) g.Show("f" + m.Id.ToString(CultureInfo.InvariantCulture), x, y, side, side, 0f, a);
        }
        /// <summary>Set by the panel: which men have a picture of their own in FM's pack.</summary>
        internal Func<uint, bool> HasFace = _ => true;
        private void Man_(CastInk g, Man m, float x, float y, float side, float a, int plate, int ink)
        {
            if (m == null) return; bool own = m.Id > 0 && HasFace(m.Id); if (own) { Face(g, m, x, y, side, a, true); return; }
            float was = g.A; g.A *= a; g.Dot(x + side / 2f, y + side * .56f, side * .36f, plate, .9f); g.Say(Initial(m.Name), x, y + side * .56f, side, side * .3f, ink, 1f, 0); g.A = was;
        }
        internal static void Rays(CastInk g, float w, float h, float cx, float cy, int rgb, float a)
        {
            float far = w + h; for (int i = 0; i < 16; i++) { double from = i * Math.PI / 8, to = from + Math.PI / 16; g.Start(); g.To(cx, cy); g.To(cx + far * (float)Math.Cos(from), cy + far * (float)Math.Sin(from)); g.To(cx + far * (float)Math.Cos(to), cy + far * (float)Math.Sin(to)); g.Fill(rgb, a); }
        }

        private void Cover(CastInk g, Card c, float t)
        {
            bool cup = c.Fate == "champ"; int ink = cup ? Night : White; g.Box(0, 0, Wide, High, 0, cup ? Accent : c.Fate == "up" ? Green : c.Fate == "down" ? 0x1c1d24 : Main);
            if (cup) Rays(g, Wide, High, 1080f, 385f, Accent2, .9f);
            float q = CastInk.Ease(t, .1f, .8f), z = .92f + .08f * q; g.Show(cup ? "#t" : "#me", 1080f - 250f * z, 390f - 280f * z, 500f * z, 560f * z, 0f, q);
            Title(g, c.Title, 50f, c.Title.Length > 1 ? 330f : 380f, 150f, 740f, ink, t); float foot = c.Title.Length > 1 ? 626f : 524f;
            for (int i = 0; i < c.Said.Length; i++) Words(g, c.Said[i], 54f, foot + i * 46f, 32f, 740f, ink, t, .5f + i * .1f, .92f);
        }

        private void Placed(CastInk g, Card c, float t)
        {
            g.Box(0, 0, Wide, High, 0, Main); string n = c.Place.ToString(CultureInfo.InvariantCulture); float size = c.Place > 9 ? 300f : 360f, w = CastInk.Em(n) * size * .95f, d = Up(g, t, .1f);
            g.Say(n, 44f, 330f + d, w + 40f, size, Accent); g.Say("위", 52f + w, 410f + d, 200f, 140f, White); g.A = 1f;
            for (int i = 0; i < c.Said.Length; i++) Words(g, c.Said[i], 54f, 594f + i * 50f, 36f, 560f, White, t, .5f + i * .1f);
            var at = c.Places.Select((p, i) => (P: p, I: i)).Where(q => q.P > 0).ToArray(); const float x0 = 700f, x1 = 1340f, y0 = 220f, y1 = 560f;
            if (at.Length < 6) { Facts(g, c.Facts, 760f, 380f, 210f, White, t, .6f, 96f); return; }
            int best = at.Min(q => q.P), worst = Math.Max(best + 1, at.Max(q => q.P)), last = c.Places.Length - 1; float X(int i) => x0 + (x1 - x0) * i / Math.Max(1, last); float Y(int p) => y0 + (y1 - y0) * (p - best) / (worst - best);
            float run = CastInk.Seg(t, .4f, 1.5f) * (at.Length - 1); int whole = (int)run; g.Start(); for (int i = 0; i <= whole; i++) g.To(X(at[i].I), Y(at[i].P));
            if (whole < at.Length - 1) { float k = run - whole; var a = at[whole]; var b = at[whole + 1]; g.To(X(a.I) + (X(b.I) - X(a.I)) * k, Y(a.P) + (Y(b.P) - Y(a.P)) * k); }
            g.Stroke(White, 1f, 6f);
            if (c.Low is { } low && t > .7f) { float a = CastInk.Seg(t, .7f, .3f), x = X(low.At), y = Y(low.Place); g.Dot(x, y, 11f, White, a); g.Say(low.At + 1 + "라운드 " + low.Place + "위", Math.Clamp(x - 130f, x0 - 20f, x1 - 260f), y + 40f, 260f, 27f, White, a, x < x0 + 120f ? -1 : x > x1 - 120f ? 1 : 0); }
            float end = CastInk.Seg(t, 1.9f, .3f); g.Dot(X(at[^1].I), Y(at[^1].P), 15f, Accent, end); g.Say("마지막 " + c.Place + "위", x1 - 280f, Y(at[^1].P) - 48f, 300f, 32f, Accent, end, 1);
        }

        private void Month(CastInk g, Card c, float t)
        {
            g.Box(0, 0, Wide, High, 0, Accent); Title(g, c.Title, 50f, 320f, 140f, 560f, Night, t); if (c.Said.Length > 0) Words(g, c.Said[0], 54f, 592f, 32f, 560f, Night, t, .5f);
            int n = c.Lines.Length; float h = Math.Min(84f, 600f / n - 12f), y = 400f - (n * (h + 12f) - 12f) / 2f;
            for (int i = 0; i < n; i++)
            {
                var m = c.Lines[i]; float q = CastInk.Ease(t, .35f + i * .11f, .45f), x = 690f + (1f - q) * 60f, top = y + i * (h + 12f); int ink = m.Lost ? Night : White; g.A = q;
                if (m.Lost) { g.Box(x, top, 706f, h, 14f, Night, 1f); g.Box(x + 3f, top + 3f, 700f, h - 6f, 12f, Accent, 1f); } else g.Box(x, top, 706f, h, 14f, Night, 1f);
                if (m.Club > 0) g.Show("#c" + m.Club.ToString(CultureInfo.InvariantCulture), x + 22f, top + h * .16f, h * .68f, h * .68f, 0f);
                g.Say(m.Name, x + (m.Club > 0 ? h * .68f + 44f : 26f), top + h / 2f, 430f, h * .42f, ink); g.Say(m.Score, x + 530f, top + h / 2f, 150f, h * .46f, ink, 1f, 1); g.A = 1f;
            }
        }

        private void Turned(CastInk g, Card c, float t)
        {
            g.Box(0, 0, Wide, High, 0, Main); const float l = 640f, r = Wide, w = r - l; g.Box(l, 0, w, High, 0, 0x1f5c37); for (int i = 0; i < 7; i += 2) g.Box(l + i * w / 7f, 0, w / 7f, High, 0, White, .035f);
            void Frame(float x, float y, float fw, float fh) { g.Start(); g.To(x, y); g.To(x + fw, y); g.To(x + fw, y + fh); g.To(x, y + fh); g.Stroke(White, .38f, 3f, true); }
            Frame(l + 40f, 40f, w - 80f, High - 80f); Frame(l + 40f, 200f, 120f, 370f); Frame(r - 160f, 200f, 120f, 370f); g.Line(l + w / 2f, 40f, l + w / 2f, High - 40f, White, .38f, 3f);
            g.Start(); for (int i = 0; i < 40; i++) g.To(l + w / 2f + 130f * (float)Math.Cos(i * Math.PI / 20), High / 2f + 130f * (float)Math.Sin(i * Math.PI / 20)); g.Stroke(White, .38f, 3f, true);
            float q = CastInk.Ease(t, .2f, .6f), mid = l + w / 2f; g.A = q; g.Box(mid - 330f, 255f, 660f, 260f, 26f, Night, .82f); g.Show("#me", mid - 300f, 290f, 160f, 170f, 0f);
            if (c.Foe > 0) g.Show("#c" + c.Foe.ToString(CultureInfo.InvariantCulture), mid + 140f, 290f, 160f, 170f, 0f); g.Say(c.Score, mid - 135f, 372f, 270f, 118f, White, 1f, 0);
            g.Say(c.Under + (c.Day.Length > 0 ? ", " + c.Day : ""), mid - 300f, 482f, 600f, 25f, White, .85f, 0); g.A = 1f;
            Title(g, c.Title, 50f, c.Title.Length > 1 ? 250f : 300f, 122f, 550f, White, t, .3f);
            float d = Up(g, t, 1.1f); g.Box(50f, 540f + d, 550f, 158f, 20f, White); g.Say(c.Ask, 80f, 584f + d, 490f, 27f, Night); string place = c.Place + "위"; float size = 56f, all = CastInk.Em(place + (c.Say.Length > 0 ? ", " + c.Say : "")) * size; if (all > 490f) size *= 490f / all;
            g.Say(place, 80f, 646f + d, 300f, size, c.Better ? Green : Red); if (c.Say.Length > 0) g.Say(", " + c.Say, 80f + CastInk.Em(place) * size * .97f, 646f + d, 490f, size, Night); g.A = 1f;
        }

        private static readonly int[] Three = { 0xffb52e, 0xff6f89, 0xffffff };
        private void Goals(CastInk g, Card c, float t)
        {
            g.Box(0, 0, Wide, High, 0, Night); string n = c.N.ToString(CultureInfo.InvariantCulture); float d = Up(g, t, .1f), w = CastInk.Em(n) * 250f * .95f; g.Say(n, 44f, 270f + d, w + 40f, 250f, White); g.Say("골", 52f + w, 330f + d, 160f, 104f, White); g.A = 1f;
            if (c.Said.Length > 0) Words(g, c.Said[0], 54f, 450f, 32f, 590f, White, t, .4f);
            for (int i = 0; i < 3; i++) { Words(g, c.Men[i].Name + "  " + c.Men[i].Goals, 88f, 524f + i * 46f, 32f, 540f, Three[i], t, 1.5f + i * .1f); g.Dot(65f, 524f + i * 46f, 10f, Three[i], CastInk.Seg(t, 1.5f + i * .1f, .3f)); }
            if (c.Rest.Length > 0) { Words(g, c.Rest, 88f, 666f, 28f, 540f, 0xb9bcc4, t, 1.8f); g.Dot(65f, 666f, 10f, 0x5b606b, CastInk.Seg(t, 1.8f, .3f)); }
            int all = Math.Min(160, c.N), cols = all > 120 ? 16 : all > 60 ? 12 : 10, rows = (all + cols - 1) / cols; float step = Math.Min(690f / cols, 590f / rows), x0 = 1048f - step * cols / 2f, y0 = 410f - step * rows / 2f; int a = c.Men[0].Goals, b = a + c.Men[1].Goals, e = b + c.Men[2].Goals;
            for (int i = 0; i < all; i++) { float k = CastInk.Ease(t, .4f + 1.3f * i / all, .3f); if (k > 0f) g.Dot(x0 + (i % cols + .5f) * step, y0 + (i / cols + .5f) * step, step * .4f * k, i < a ? Three[0] : i < b ? Three[1] : i < e ? Three[2] : 0x5b606b, 1f); }
        }

        private void Signed(CastInk g, Card c, float t)
        {
            g.Box(0, 0, Wide, High, 0, Green); g.Box(0, 560f, Wide, High - 560f, 0, 0x102d1f); float q = CastInk.Ease(t, .3f, .6f); Man_(g, c.Best, 850f, 100f + (1f - q) * 40f, 460f, q, 0x2c6547, White);
            Title(g, c.Title, 50f, 250f, 126f, 760f, White, t); if (c.Said.Length > 0) Words(g, c.Said[0], 54f, 502f, 33f, 760f, White, t, .5f); Facts(g, c.Facts, 54f, 640f, 220f, White, t, .7f, 70f);
        }

        private void Fans(CastInk g, Card c, float t)
        {
            g.Box(0, 0, Wide, High, 0, 0x101b2a); g.Box(0, 600f, Wide, 170f, 0, 0x16331f, .8f); Title(g, c.Title, 50f, 330f, 100f, 560f, White, t); int n = c.Lines.Length; const float h = 142f; float y = 400f - (n * (h + 26f) - 26f) / 2f;
            for (int i = 0; i < n; i++)
            {
                var m = c.Lines[i]; string by = m.Who.Length > 0 ? m.Who + ", " + m.Match : ""; float size = 40f, room = 660f, w = Math.Min(room, Math.Max(CastInk.Em(m.Text) * size, CastInk.Em(by) * 24f)) + 64f, q = CastInk.Ease(t, .5f + i * .5f, .4f), high = by.Length > 0 ? h : 100f, x = i % 2 == 0 ? 680f : 1400f - w, top = y + i * (h + 26f) + (1f - q) * 24f; bool warm = i % 2 == 1;
                g.A = q; g.Box(x, top, w, high, 24f, warm ? Accent : White); g.Say(m.Text, x + 32f, top + (by.Length > 0 ? 52f : 50f), w - 60f, size, Night); if (by.Length > 0) g.Say(by, x + 32f, top + 104f, w - 60f, 24f, Night, .72f); g.A = 1f;
            }
        }

        private void Quiz(CastInk g, Card c, float t, int answer)
        {
            g.Box(0, 0, Wide, High, 0, Deep); Title(g, c.Title, 50f, 330f, 140f, 580f, White, t); Words(g, answer < 0 ? "한 명을 골라 보세요" : answer == c.Right ? "맞혔어요" : "아쉬워요", 54f, 612f, 36f, 560f, answer < 0 ? White : Accent, t, .8f);
            for (int i = 0; i < 3; i++)
            {
                var (x, y, w, h) = Answer(i); float d = Up(g, t, .3f + i * .12f); bool right = answer >= 0 && i == c.Right; if (answer >= 0 && !right) g.A *= i == answer ? .6f : .35f; int ink = right ? Night : White;
                g.Box(x, y + d, w, h, 20f, right ? Accent : White, right ? 1f : .14f); Man_(g, c.Men[i], x + 24f, y + 12f + d, h - 12f, 1f, CastInk.Mix(Deep, White, .3f), White); g.Say(c.Men[i].Name, x + 214f, y + 62f + d, w - 240f, 46f, ink); g.Say(c.Men[i].Say, x + 214f, y + 116f + d, w - 240f, 28f, ink, .82f); g.A = 1f;
            }
        }

        private void Best(CastInk g, Card c, float t)
        {
            g.Box(0, 0, Wide, High, 0, Accent); float q = CastInk.Ease(t, .1f, .7f); Rays(g, Wide, High, 1030f, 330f, Accent2, .55f);   // words lie over pictures, so no number behind him as on the page
            g.Box(0, 540f, Wide, High - 540f, 0, Main); Man_(g, c.Best, 790f, 60f + (1f - q) * 40f, 480f, q, Accent2, Night);
            Words(g, "올해의 선수", 54f, 340f, 34f, 600f, Night, t, .3f); Title(g, new[] { c.Best.Name }, 50f, 440f, 120f, 700f, Night, t, .4f); Facts(g, c.Facts, 54f, 630f, 190f, White, t, .7f, 72f);
        }

        private void Mine(CastInk g, Card c)
        {
            // A ticket, read from our side even for away matches. No empty caption when the goals or note are unknown.
            g.Box(0, 0, Wide, High, 0, Night);
            float y = c.Said.Length == 0 ? 294f : 220f;
            g.Say(c.Title[0], 54f, y - 66f, 900f, 62f, White);
            g.Say(c.Day, 980f, y - 62f, 420f, 36f, White, 1f, 1);
            g.Box(50f, y, 1356f, 304f, 28f, White);
            g.Box(78f, y + 24f, 388f, 256f, 18f, Main);
            int ink = CastInk.Contrast(Main, White) >= 4.5 ? White : 0;
            g.Say(Club, 98f, y + 83f, 348f, 32f, ink, 1f, 0);
            g.Say(c.Score, 98f, y + 181f, 348f, 106f, ink, 1f, 0);
            g.Dot(500f, y, 15f, Night, 1f); g.Dot(500f, y + 304f, 15f, Night, 1f);
            for (int i = 0; i < 13; i++) g.Box(498f, y + 26f + i * 20f, 4f, 10f, 2f, Night, .28f);
            float mid = y + 152f - c.Lines.Length * 19f;
            g.Say("상대", 540f, mid - 50f, 800f, 26f, 0x444c58);
            g.Say(c.Under, 540f, mid + 10f, 824f, 52f, Night);
            if (c.Lines.Length > 0) g.Say("우리 득점", 540f, mid + 73f, 138f, 26f, 0x444c58);
            for (int i = 0; i < c.Lines.Length; i++) g.Say(c.Lines[i].Text, 690f, mid + 73f + i * 36f, 672f, 28f, Night);
            if (c.Said.Length == 0) return;
            float top = c.Said.Length == 1 ? 632f : 604f;
            g.Box(56f, top - 26f, 8f, 52f + (c.Said.Length - 1) * 56f, 4f, Accent);
            for (int i = 0; i < c.Said.Length; i++) g.Say(c.Said[i], 92f, top + i * 56f, 1288f, 42f, White);
        }

        private void Whole(CastInk g, Card c, float t)
        {
            g.Box(0, 0, Wide, High, 0, Night); Title(g, new[] { Club, Season }, 50f, 330f, 104f, 560f, White, t); int[] plate = { Accent, Main, White, Green }, ink = { Night, White, Night, White }; int n = c.Facts.Length;
            float foot = c.Best != null ? 170f : 0f, h = (620f - foot - (n > 2 ? 16f : 0f)) / (n > 2 ? 2f : 1f);
            for (int i = 0; i < n; i++)
            {
                float d = Up(g, t, .2f + i * .1f), x = 680f + i % 2 * 364f, y = 100f + i / 2 * (h + 16f) + d, w = i % 2 == 0 && i == n - 1 ? 716f : 352f; g.Box(x, y, w, h, 22f, plate[i]); g.Say(c.Facts[i].Value, x + 28f, y + h * .36f, w - 50f, Math.Min(84f, h * .42f), ink[i]); g.Say(c.Facts[i].Label, x + 28f, y + h - 42f, w - 50f, 28f, ink[i], .86f); g.A = 1f;
            }
            if (c.Best == null) return;
            float e = Up(g, t, .7f); g.Box(680f, 736f - 150f + e, 716f, 150f, 22f, 0x26282f); Man_(g, c.Best, 700f, 598f + e, 138f, 1f, 0x44474f, White); g.Say("올해의 선수", 868f, 630f + e, 480f, 26f, 0xb9bcc4); g.Say(c.Best.Name, 868f, 682f + e, 500f, 48f, White); g.A = 1f;
        }

        // ---- 우승·승격·강등: the first page of a season that ended like that ----
        /// <summary>w × 770: a wide band over the first chapter, standing still.</summary>
        internal void First(CastInk g, float w, SeasonFate f, (string Value, string Label)[] facts, bool cup)
        {
            g.Begin(w, High); bool champ = f.Kind == "champ"; int ink = champ ? Night : White; g.Box(0, 0, w, High, 0, champ ? Accent : f.Kind == "up" ? Green : 0x1c1d24); float cx = w - Math.Max(330f, w * .23f), room = cx - 420f;
            if (champ) Rays(g, w, High, cx, High / 2f, Accent2, .9f);
            else for (int i = 0; i < 5; i++)   // a stair up, or down
                { float bw = 118f, x = cx - 320f + i * (bw + 12f), h = 110f + 90f * (f.Kind == "up" ? i : 4 - i); g.Box(x, High - h, bw, h, 14f, 14f, 0, 0, i == 4 ? f.Kind == "up" ? Accent : 0xcbd0dc : White, i == 4 ? 1f : .1f + .03f * i); }
            if (champ) g.Show(cup ? "#t" : "#me", cx - 250f, 70f, 500f, 630f, 0f);
            else { float h = 110f + 90f * (f.Kind == "up" ? 4 : 0); g.Show("#me", cx - 320f + 4 * 130f - 26f, High - h - 190f, 170f, 170f, 0f); }
            Head(g, ink); g.Say(f.Word, 50f, 290f, room, 200f, ink); for (int i = 0; i < f.Say.Length; i++) g.Say(f.Say[i], 56f, 440f + i * 52f, room, 38f, ink, .95f);
            for (int i = 0; i < facts.Length; i++) { g.Say(facts[i].Value, 56f + i * 250f, 612f, 234f, 72f, ink); g.Say(facts[i].Label, 56f + i * 250f, 676f, 236f, 27f, ink, .82f); }
        }
    }

    /// <summary>big-season-v1 inside FM: how a finished league season ended, by the rule of seasonFate() in live/mod-seasonpages.js. Null = a season like any other. Up and down
    /// only from what the table, the career line or a won play-off says, never from the place alone.</summary>
    internal sealed class SeasonFate
    {
        internal string Kind = "", Word = ""; internal string[] Say = Array.Empty<string>();

        /// <param name="table">place, points and zone (LiveHub's words) of every club, from the top</param>
        /// <param name="line">what the career list says of this season, e.g. "승격"</param>
        /// <param name="places">our place after each round, null or 0 = not known</param>
        internal static SeasonFate Of(int pos, int? points, (int Pos, int? Points, string Zone, bool Mine)[] table, string line, bool wonPlayOff, int? predicted, int?[] places)
        {
            if (pos <= 0) return null; table ??= Array.Empty<(int, int?, string, bool)>(); static bool Down(string z) => z is "down" or "relegation";
            string zone = table.FirstOrDefault(t => t.Mine).Zone ?? ""; line ??= ""; bool byPlayOff = wonPlayOff && zone == "playoff" && pos <= table.Length / 2.0;
            string kind = zone is "up" or "promotion" || line.Contains("승격") || byPlayOff ? "up" : Down(zone) || line.Contains("강등") ? "down" : ""; if (pos == 1 && zone != "playoff") kind = "champ"; if (kind.Length == 0) return null;
            int pred = predicted is > 0 ? predicted.Value : 0; string[] say;
            if (kind == "champ") say = pred > 1 ? new[] { "언론은 " + pred + "위라 했어요.", "마지막은 1위였어요." } : pred == 1 ? new[] { "언론은 1위라 했고,", "정말 1위로 끝냈어요." } : points is int own ? new[] { "승점 " + own + "점으로", "리그 1위에 올랐어요." } : new[] { "리그 1위에 올랐어요." };
            else if (kind == "up") say = new[] { pred > pos ? pred + "위라던 팀이 " + pos + "위예요." : pos + "위로 시즌을 마쳤어요.", byPlayOff ? "플레이오프를 이기고 올라가요." : "다음 시즌은 한 단계 위예요." };
            else
            {
                int high = places != null && places.Count(p => p > 0) > 9 ? places.Where(p => p > 0).Min(p => p.Value) : 99; var safe = table.Where(t => !t.Mine && !Down(t.Zone)).OrderBy(t => t.Pos).LastOrDefault(); int? gap = safe.Points - points;
                say = new[] { high < pos - 4 ? high + "위까지 올라갔던 시즌이에요." : pos + "위로 시즌을 마쳤어요.", gap > 0 ? "잔류까지 " + gap + "점이 모자랐어요." : gap == 0 ? "잔류한 팀과 승점은 같았어요." : "다음 시즌은 한 단계 아래예요." };
            }
            return new SeasonFate { Kind = kind, Word = kind == "champ" ? "챔피언" : kind == "up" ? "승격" : "강등", Say = say };
        }

        /// <summary>what-if-v1: our place had this league match gone the other way (the score turned round, a draw lost by one), by flip() in live/mod-seasonsum.js. 0 = cannot be said.</summary>
        internal static int Otherwise((string Team, int Points, int Diff, int For, bool Mine)[] table, string foe, int goalsFor, int goalsAgainst)
        {
            if (table == null || table.Length < 4 || !table.Any(t => t.Mine) || !table.Any(t => !t.Mine && string.Equals(t.Team, foe, StringComparison.OrdinalIgnoreCase))) return 0;
            bool lost = goalsFor < goalsAgainst, even = goalsFor == goalsAgainst; int by = even ? -1 : 2 * (goalsAgainst - goalsFor), mine = even ? 0 : goalsAgainst - goalsFor, his = even ? 1 : -mine;   // the score turned round; a draw becomes a defeat by one
            var rows = table.Select((t, i) =>
            {
                if (t.Mine) return (t.Mine, Points: t.Points + (lost ? 3 : even ? -1 : -3), Diff: t.Diff + by, For: t.For + mine, At: i);
                if (string.Equals(t.Team, foe, StringComparison.OrdinalIgnoreCase)) return (t.Mine, Points: t.Points + (lost ? -3 : even ? 2 : 3), Diff: t.Diff - by, For: t.For + his, At: i);
                return (t.Mine, t.Points, t.Diff, t.For, At: i);
            }).OrderByDescending(t => t.Points).ThenByDescending(t => t.Diff).ThenByDescending(t => t.For).ThenBy(t => t.At).ToArray();
            return Array.FindIndex(rows, t => t.Mine) + 1;
        }
    }
}
