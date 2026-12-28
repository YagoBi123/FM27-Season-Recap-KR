using System;
using System.Collections.Generic;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>voice-d-v1 (jacob 12-23 13:13 KST picked D '얼굴 크게 말풍선'): the 비서's picture stands large at the left, slanted at the top, the
    /// words beside it in a box 14 lower, one small picture at the right. Drawing: yagobi/cap-box-1223 (D). The web draws the same from the
    /// same fields (capMore in live/mod-infm.js); a change belongs in both.</summary>
    internal sealed partial class BoardArt
    {
        internal sealed partial class Voice
        {
            internal const float W = 600f, PhotoW = 92f, Tall = 92f, Low = 68f, Lift = (Tall - Low) / 2f, TextX = 14f, Edge = 14f, Gap = 14f, Pitch = 21f / 16f;   // Low: the plate; the round picture (PhotoW) stands out above and below it
            /// <summary>voice-bare-v1 (jacob 12-24 12:06 KST, the editions without the Yagobi window: "사진을 넣을수있게하던 아예 저 비서 동그라미 저걸 없애든"): there is no picture
            /// of the 비서, so the plate takes the whole width and the piece is only as tall as the plate, with a little room to the board above.</summary>
            internal bool Bare;
            internal float Lead => Bare ? 0f : PhotoW;   // room for the picture at the left
            internal float Full => W - Lead;
            private float Up => Bare ? 6f : Lift;        // where the plate begins
            private float Mid => Up + Low / 2f;
            internal struct Run { internal string Text; internal int Kind; }   // 0 words, 1 a name, 2 a figure
            internal sealed class Line { internal string Name, A, B; internal float Share; }
            internal string Stamp, Kind = "", When = "", Todo = "", Look = ""; internal bool Urgent, Idle;
            internal Line[] Lines = Array.Empty<Line>();   // half-time pairs, or the figures under a man (A over Name)
            internal string Man = "", Other = "", RingName = ""; internal int Share;
            internal int No, OtherNo, Cloth = 0x7a2a9a; internal bool Theirs;   // cap-shirt-v1: a man without a photo stands in his shirt; Cloth is his club's, set by the panel
            internal string Who = ""; internal int Turn, Turns = 1;   // Who: the man of the picture as the words call him. Which page of how many this is
            private Run[] _words; private Voice[] _others = Array.Empty<Voice>();   // the pictures of the other men named in the line
            private (float Size, Run[][] Rows)? _rows;

            private const int Pink = 0xff4fa3, Dark = 0x1d0f33;
            /// <summary>The worn theme; null = the plain look.</summary>
            internal Tone Skin;
            /// <summary>singles-v1: the frame round her picture, from the coin shop.</summary>
            internal Single Deco;
            private Single Drawn => Skin?.One is { Is: Single.Kind.Cap } one && !Urgent ? one : null;
            private const float DrawnK = Low / 76f;   // the drawing is 624 x 76, its right end is the end of the plate
            private float Tail => !Joined && Skin?.One is { Is: Single.Kind.Cap } one ? (624f - one.TailX) * DrawnK - Edge + 4f : 0f;
            private int Fill => Skin == null ? Dark : Skin.Bg;
            private int White => Skin == null ? 0xffffff : Urgent ? Alarm(Skin).Ink : Skin.Ink;
            private int Dim => Skin == null ? Urgent ? 0xffe3ee : 0xc9c3dd : Urgent ? Mix(Alarm(Skin).Plate, Alarm(Skin).Ink, .85f) : Skin.Soft;
            private int Hot => Skin == null ? Pink : Urgent ? Alarm(Skin).Ink : Skin.Ours2;
            private int Cool => Skin == null ? 0x8f6bff : Skin.Theirs;
            private int Fig => Skin == null ? 800 : 900;   // the figures a theme brings are the 900 ones
            internal static int Over(int below, float part) => Mix(below, 0xffffff, part);

            /// <summary>What stands in the box when there is nothing to keep: the score changed since the last line, or it is minutes old.</summary>
            internal static Voice Rest() => new() { Stamp = "rest", Idle = true, _words = new[] { new Run { Text = "경기를 보고 있어요" } } };
            /// <summary>An urgent line that has had its time stays without its alarm.</summary>
            internal Voice Calm() { var v = (Voice)MemberwiseClone(); v.Urgent = false; v._rows = null; return v; }
            /// <summary>Seconds this page needs to be read, as on the web.</summary>
            internal double Seconds { get { int n = 0; foreach (var r in _words) foreach (char ch in r.Text) if (ch != ' ') n++; return n <= 24 ? 4 : 6; } }
            /// <summary>What the picture at the right and the plate are drawn from. The same twice = nothing at the right moves.</summary>
            internal string Shows { get { if (Joined) return Urgent ? "row|u" : "row"; string s = Look + "|" + Man + "|" + Other + "|" + No + "|" + OtherNo + "|" + Share + RingName + (Theirs ? "|t" : "|") + (Urgent ? "u" : ""); foreach (var l in Lines) s += "|" + l.Name + l.A + "/" + l.B; return s; } }

            internal static Voice Read(string json)
            {
                try
                {
                    using var doc = JsonDocument.Parse(json); var r = doc.RootElement; var v = new Voice { Stamp = json };
                    static string S(JsonElement e, string k) => e.TryGetProperty(k, out var x) && x.ValueKind == JsonValueKind.String ? x.GetString() : "";
                    static int N(JsonElement e, string k) => e.TryGetProperty(k, out var x) && x.ValueKind == JsonValueKind.Number && x.TryGetInt32(out int n) ? n : 0;
                    v.Kind = S(r, "g"); v.When = S(r, "mn"); v.Todo = S(r, "td"); v.Urgent = N(r, "u") == 1;
                    var said = new List<Run>();
                    foreach (var p in r.GetProperty("p").EnumerateArray())
                    {
                        if (said.Count > 0) said.Add(new Run { Text = " " });
                        foreach (var q in p.EnumerateArray()) said.Add(new Run { Text = q[0].GetString(), Kind = q[1].GetInt32() });
                    }
                    if (said.Count == 0) return null;
                    v._words = said.ToArray();
                    if (r.TryGetProperty("z", out var z) && z.ValueKind == JsonValueKind.Object) Shown(v, z);
                    if (r.TryGetProperty("w", out var w) && w.ValueKind == JsonValueKind.Array)
                    {
                        var others = new List<Voice>(); foreach (var one in w.EnumerateArray()) { var o = new Voice(); Shown(o, one); if (o.Look != "" && Has(o.Who)) others.Add(o); if (others.Count == 4) break; }
                        v._others = others.ToArray();
                    }
                    return v;

                    static void Shown(Voice v, JsonElement z)
                    {
                        v.Look = S(z, "t"); v.Who = S(v.Look == "swap" ? z.GetProperty("a") : z, "n"); var lines = new List<Line>();
                        if (v.Look == "cells") foreach (var c in z.GetProperty("c").EnumerateArray()) lines.Add(new Line { Name = c[0].GetString(), A = c[1].GetString(), B = c[2].GetString(), Share = Math.Clamp(c[3].GetSingle(), 0f, 100f) });
                        else if (v.Look == "man") { v.Man = S(z, "nm"); v.No = N(z, "no"); v.Theirs = N(z, "op") == 1; foreach (var c in z.GetProperty("st").EnumerateArray()) lines.Add(new Line { A = c[0].GetString(), Name = c[1].GetString() }); }
                        else if (v.Look == "swap") { v.Man = S(z.GetProperty("a"), "nm"); v.No = N(z.GetProperty("a"), "no"); v.OtherNo = N(z.GetProperty("b"), "no"); v.Share = Math.Clamp(N(z.GetProperty("a"), "cond"), 0, 100); v.Other = S(z.GetProperty("b"), "nm"); }
                        else if (v.Look == "ring") { v.Share = Math.Clamp(N(z, "v"), 0, 100); v.RingName = S(z, "k"); }
                        else v.Look = "";
                        if (lines.Count > 3) lines.RemoveRange(3, lines.Count - 3);
                        v.Lines = lines.ToArray();
                    }
                }
                catch (Exception) { return null; }   // the older line takes it
            }

            /// <summary>cap-look-stay-v1: words alone, for a line that came without its pieces or with pieces that cannot be read.</summary>
            internal static Voice Of(string text) => string.IsNullOrWhiteSpace(text) ? null : new Voice { Stamp = text, _words = new[] { new Run { Text = text } } };

            /// <summary>cap-look-stay-v1 (jacob 12-26 15:33 KST '갑자기이렇게바뀜'): one letter the pack does not have sent the whole line to the older look, with another
            /// picture and its last row cut. Now only that letter changes. Null = no words are left.</summary>
            internal Voice Fit(BoardArt art)
            {
                Kind = art.Known(Kind); When = art.Known(When); Todo = art.Known(Todo); RingName = art.Known(RingName); Who = art.Known(Who); bool any = false;
                for (int i = 0; i < _words.Length; i++) { _words[i].Text = art.Known(_words[i].Text); any |= Has(_words[i].Text.Trim()); }
                Letters(art); foreach (var o in _others) { o.Who = art.Known(o.Who); o.RingName = art.Known(o.RingName); o.Letters(art); }
                return any ? this : null;
            }
            private void Letters(BoardArt art) { foreach (var l in Lines) { l.Name = art.Known(l.Name); l.A = art.Known(l.A); l.B = art.Known(l.B); } }

            // ---- where things stand; x and y are told inside the box ----
            private const float Cells = 179f, Bar = 54f, StatGap = 10f, FaceW = 40f, Drained = 44f, Tri = 7f;
            private bool Tired => Look == "man" && Lines.Length == 1 && Lines[0].Name == "체력" && Lines[0].A.EndsWith("%");   // condition alone is told by a bar
            private float StatW(BoardArt art, Line l) => Math.Max(art.Measure(l.A, Fig, 18f), art.Measure(l.Name, 600, 12f));
            private float PictureW(BoardArt art)
            {
                if (Joined) return 0f;
                if (Look == "cells") return Cells;
                if (Look == "swap") return FaceW + 10f + Drained + 10f + Tri + 10f + FaceW;
                if (Look == "ring") return 42f;
                if (Look != "man") return 0f;
                if (Tired) return FaceW + 10f + Drained;
                float w = FaceW; foreach (var l in Lines) w += StatGap + StatW(art, l); return w;
            }
            private float Room(BoardArt art) { if (Joined) return RowRoom(art) - RowDots; float p = PictureW(art); return Full - TextX - Edge - (p > 0f ? p + Gap : Tail); }
            private string Tag(string minute) { if (Idle) return ""; string when = When != "" ? When : minute ?? ""; if (Urgent) return when; return Kind != "" && when != "" ? Kind + " · " + when : Kind + when; }
            private string Head => Urgent ? "긴급" : "비서";
            // voice-stay-v1 (jacob 12-23 14:21 KST '기본 베이스는 있고 안에 내용만 바뀌는걸루'): the box keeps one size and one place for the whole match.
            internal float BoxW(BoardArt art, string minute) => Full;
            internal float BoxH(BoardArt art) => H(art);
            private const float Band = 21f;
            internal float H(BoardArt art) => Bare ? Up + Low : Tall;

            private const int Weight = 700;
            // ---- the pages: whole sentences, as many as two rows hold ----
            private static List<List<Run>> Cut(IEnumerable<Run> said)   // a word may hold several runs: "Kane이", "(성공률", "88%)."
            {
                var words = new List<List<Run>> { new() };
                foreach (var r in said)
                    for (int from = 0; from < r.Text.Length;)
                    {
                        int to = r.Text.IndexOf(' ', from); if (to < 0) to = r.Text.Length;
                        if (to > from) words[^1].Add(new Run { Text = r.Text.Substring(from, to - from), Kind = r.Kind });
                        if (to < r.Text.Length && words[^1].Count > 0) words.Add(new());
                        from = to + 1;
                    }
                if (words[^1].Count == 0) words.RemoveAt(words.Count - 1);
                return words;
            }

            private static float Wide(BoardArt art, List<Run> word, float size) { float w = 0f; foreach (var r in word) w += art.Measure(r.Text, Weight, size); return w; }

            // Words never break. More = they need a third row, or one word is wider than a row.
            private static (List<List<Run>> Rows, bool More) Wrap(BoardArt art, List<List<Run>> words, float size, float room, int most = 2)
            {
                float space = art.Measure(" ", Weight, size), x = 0f; var rows = new List<List<Run>> { new() }; bool more = false;
                foreach (var word in words)
                {
                    float wide = Wide(art, word, size); more |= wide > room;
                    if (x > 0f && x + space + wide > room) { if (rows.Count == most) return (rows, true); rows.Add(new()); x = 0f; }
                    if (x > 0f) { rows[^1].Add(new Run { Text = " " }); x += space; }
                    rows[^1].AddRange(word); x += wide;
                }
                return (rows, more);
            }

            /// <summary>voice-page-v1 (jacob PC 12-23, half-time: '공을…'): the line in pages that fit the box, so it is never cut. A page ends with a sentence; a sentence
            /// longer than a page turns at a space, in even pieces. Each page shows the man it speaks of.</summary>
            internal Voice[] Split(BoardArt art)
            {
                const float size = 16f; float side = PictureW(art); foreach (var o in _others) side = Math.Max(side, o.PictureW(art));
                float room = Joined ? RowRoom(art) - 10f - 4f * DotStep : Full - TextX - Edge - Math.Max(side > 0f ? side + Gap : 0f, Tail); int most = Joined ? 1 : 2;
                var all = Cut(_words); var pages = new List<List<List<Run>>>(); List<List<Run>> page = new();
                bool Fits(List<List<Run>> words) => !Wrap(art, words, size, room, most).More;
                if (!Wrap(art, all, size, Room(art), most).More) pages.Add(all);   // short enough for one page beside its own picture
                else for (int from = 0; from < all.Count;)
                {
                    int to = from; while (to < all.Count - 1 && !Ends(all[to])) to++;
                    var sentence = all.GetRange(from, to - from + 1); from = to + 1;
                    var both = new List<List<Run>>(page); both.AddRange(sentence);
                    if (Fits(both)) { page = both; continue; }
                    if (page.Count > 0) { pages.Add(page); page = new(); }
                    if (Fits(sentence)) { page = sentence; continue; }
                    float total = 0f; foreach (var w in sentence) total += Wide(art, w, size) + art.Measure(" ", Weight, size);
                    var best = Pieces(sentence, float.MaxValue);
                    for (float part = total / best.Count; part < total; part *= 1.05f) { var even = Pieces(sentence, part); if (even.Count <= best.Count) { best = even; break; } }
                    page = best[^1]; best.RemoveAt(best.Count - 1); pages.AddRange(best);
                }
                if (page.Count > 0) pages.Add(page);
                var made = new Voice[pages.Count];
                for (int i = 0; i < made.Length; i++)
                {
                    var v = made[i] = (Voice)MemberwiseClone(); v._rows = null; v.Turn = i; v.Turns = made.Length; v.Stamp = i + "/" + made.Length + "|" + Stamp;
                    var runs = new List<Run>(); foreach (var w in pages[i]) { if (runs.Count > 0) runs.Add(new Run { Text = " " }); runs.AddRange(w); }
                    v._words = runs.ToArray(); if (made.Length == 1 || Look == "cells") continue;
                    string text = ""; foreach (var r in runs) text += r.Text;
                    if (Look == "ring" ? text.Contains(Share + "%", StringComparison.Ordinal) : Has(Who) && text.Contains(Who, StringComparison.Ordinal)) continue;
                    var other = new Voice(); foreach (var o in _others) if (text.Contains(o.Who, StringComparison.Ordinal)) { other = o; break; }
                    v.Look = other.Look; v.Who = other.Who; v.Man = other.Man; v.Other = other.Other; v.No = other.No; v.OtherNo = other.OtherNo; v.Share = other.Share; v.RingName = other.RingName; v.Theirs = other.Theirs; v.Lines = other.Lines;
                }
                return made;

                static bool Ends(List<Run> word) => word[^1].Text[^1] is '.' or '!' or '?' or '。' or '~' or '…';
                List<List<List<Run>>> Pieces(List<List<Run>> words, float most)
                {
                    var cut = new List<List<List<Run>>> { new() }; float x = 0f;
                    foreach (var w in words)
                    {
                        float wide = Wide(art, w, size) + art.Measure(" ", Weight, size);
                        if (cut[^1].Count > 0 && (x + wide > most || !Fits(new List<List<Run>>(cut[^1]) { w }))) { cut.Add(new()); x = 0f; }
                        cut[^1].Add(w); x += wide;
                    }
                    return cut;
                }
            }

            // Every line in the same size. A single word wider than the row is the only thing that still ends in "…".
            private (float Size, Run[][] Rows) Rows(BoardArt art)
            {
                lock (_words)
                {
                    if (_rows is { } known) return known;
                    var words = Cut(_words); float room = Room(art);
                    for (float size = Joined && Turns == 1 ? 18f : Idle ? 14f : 16f; ; size -= 1f)
                    {
                        var (rows, more) = Wrap(art, words, size, room, Joined ? 1 : 2);
                        if (more && size > 15f) continue;
                        if (more) foreach (var row in rows) Trim(row, size, row == rows[^1]);
                        _rows = (size, rows.ConvertAll(r => r.ToArray()).ToArray());
                        return _rows.Value;
                    }

                    void Trim(List<Run> row, float size, bool dots)
                    {
                        float wide = Wide(art, row, size);
                        if (!dots && wide <= room) return;
                        float end = art.Measure("…", Weight, size);
                        while (row.Count > 0 && wide + end > room)
                        {
                            var last = row[^1]; wide -= art.Measure(last.Text, Weight, size); row.RemoveAt(row.Count - 1);
                            if (last.Text.Length > 1) { last.Text = last.Text.Substring(0, last.Text.Length - 1); row.Add(last); wide += art.Measure(last.Text, Weight, size); }
                        }
                        row.Add(new Run { Text = "…" });
                    }
                }
            }

            /// <summary>Middle of the first page dot, told inside the box; the others follow every DotStep.</summary>
            internal float DotX(BoardArt art, string minute)
            {
                float x = TextX + art.Measure(Head, 800, 12.5f) + 7f; string tag = Tag(minute);
                if (tag != "") x += art.Measure(tag, 700, 12.5f) + 20f;
                if (Todo != "") x += art.Measure(Task(art, x), 800, 12.5f) + 20f;
                return x + 4.5f;
            }
            // board-fit-v1: two long names ran under the picture at the right; the page dots keep their room too
            private string Task(BoardArt art, float x) => art.Cut("할 일 · " + Todo, 800, 12.5f, TextX + Room(art) - x - 14f - (Turns > 1 ? 6f + DotStep * Turns : 0f));

            // ---- pictures ----
            // cap-round-v1 (jacob 12-23 15:02 KST picked B '둥근 얼굴 + 얇은 판', 15:04 B2 '얼굴 92'): the plate runs from behind the picture to the right end; two layers show it.
            private Picture Base(BoardArt art, float scale)
            {
                var c = Canvas.Empty(W, Low, scale); float round = (Skin == null ? 8f : Skin.Round) * scale;
                for (int y = 0; y < c.H; y++) for (int x = 0; x < c.W; x++) c.Put(x, y, PlateAt((x + .5f) / c.W), x < c.W / 2 && !Bare ? 1f : Corner(x, y, c.W, c.H, round));
                if (Skin == null) { int line = Urgent ? 0xffffff : Pink; c.Box(0f, Low - 2f, W, 2f, line, line); return c.Done(); }
                float from = W - Edge - PictureW(art) - 12f;
                if (Skin.One != null && !Urgent) Cloth(c, Skin);
                else if (!Urgent) { Cloth(c, Skin, Band); if (PictureW(art) > 0f && (Skin.Head >= 0 || Skin.Wear == "bill")) c.Box(from, 0f, W - from, Low, Skin.Bg, Skin.Bg); }   // the band ends before the picture
                BoardArt.Edge(c, 0f, Skin, Low);
                return c.Done();
            }
            private Canvas On(BoardArt art, float scale, float wide, float from, float start)   // a layer with its part of the plate; start = where the plate begins to show
            {
                var plate = Base(art, scale); var c = Canvas.Empty(wide, H(art), scale); int dx = (int)Math.Round(from * scale), dy = (int)Math.Round(Up * scale);
                for (int y = 0; y < plate.H && y + dy < c.H; y++) for (int x = Math.Max(0, (int)Math.Round((start - from) * scale)); x < c.W && x + dx < plate.W; x++)
                    Buffer.BlockCopy(plate.Rgba, (y * plate.W + x + dx) * 4, c.Px, ((y + dy) * c.W + x) * 4, 4);
                return c;
            }

            /// <summary>The 비서 in a ring from pink to violet, larger than the plate.</summary>
            internal Picture Portrait(BoardArt art, float scale, Picture photo)
            {
                if (Deco != null) return Framed(art, On(art, scale, PhotoW, 0f, PhotoW / 2f), PhotoW, photo);
                if (Skin != null && Skin.Wear is "isle" or "nova") return Square(art, scale, photo);
                const float mid = PhotoW / 2f, rim = 3f; return Round(art, On(art, scale, PhotoW, 0f, mid), PhotoW, rim, 26f, photo);
            }
            private Picture Framed(BoardArt art, Canvas c, float wide, Picture photo)
            {
                double k = wide / 100.0 * c.S; c.Clear = true; Deco.Paint(false, c.W, c.H, k, 0, 0, c.Blend); float mx = (float)(Deco.PhotoX * k), my = (float)(Deco.PhotoY * k), r = (float)(Deco.PhotoR * k); bool has = photo.Rgba != null; int back = Skin?.Side ?? 0x4b1580;
                float fit = has ? 2f * r / Math.Min(photo.W, photo.H) : 0f;
                for (int y = Math.Max(0, (int)(my - r)); y < Math.Min(c.H, my + r + 1f); y++) for (int x = Math.Max(0, (int)(mx - r)); x < Math.Min(c.W, mx + r + 1f); x++)
                {
                    float u = x + .5f - mx, v = y + .5f - my, cover = Clamp(r - (float)Math.Sqrt(u * u + v * v) + .5f); if (cover <= 0f) continue; int ink = back;
                    if (has) { var (rgb, a) = Pixel(photo, (u + photo.W * fit / 2f) / fit - .5f, (v + r) / fit - .5f); ink = Mix(ink, rgb, a); }
                    c.Blend(x, y, ink, cover);
                }
                if (!has) { float size = wide * .2f, w = art.Measure("비서", 900, size); art.Text(c, "비서", 900, size, mx / c.S - w / 2f, my / c.S + .356f * size, Light(back) > .55f ? 0x161616 : 0xffffff); }
                Deco.Paint(true, c.W, c.H, k, 0, 0, c.Blend); return c.Done();
            }
            private Picture Round(BoardArt art, Canvas c, float wide, float rim, float letters, Picture photo)
            {
                float scale = c.S, mid = wide / 2f; c.Clear = true; bool has = photo.Rgba != null; float side = wide - 2f * rim, fit = has ? side / Math.Min(photo.W, photo.H) : 0f;
                for (int y = 0; y < c.H; y++) for (int x = 0; x < c.W; x++)
                {
                    float u = (x + .5f) / scale, v = (y + .5f) / scale, far = (float)Math.Sqrt((u - mid) * (u - mid) + (v - mid) * (v - mid)), cover = Clamp((mid - far) * scale + .5f); if (cover <= 0f) continue;
                    int ring = Skin?.One is { Is: Single.Kind.Cap } own ? own.RingInk : Skin != null ? Skin.Ours2 : Mix(0xff3d9a, 0x8a2be2, Clamp((u + v) / (2f * wide))), ink = Skin != null ? Skin.Side : ring;
                    if (has) { var (rgb, a) = Pixel(photo, (u - rim - (side - photo.W * fit) / 2f) / fit - .5f, (v - rim) / fit - .5f); ink = Mix(ink, rgb, a); }
                    c.Blend(x, y, Mix(ring, ink, Clamp((mid - rim - far) * scale + .5f)), cover);
                }
                if (!has) { float w = art.Measure("비서", 900, letters); art.Text(c, "비서", 900, letters, (wide - w) / 2f, mid + .356f * letters, Skin == null ? 0xffffff : Light(Skin.Side) > .55f ? 0x161616 : 0xffffff); }
                return c.Done();
            }

            private int Rest85 => Skin == null ? Over(PlateAt(.85f), .15f) : Mix(PlateAt(.85f), White, .16f);
            private int PlateAt(float part) => Skin != null ? Urgent ? Alarm(Skin).Plate : Skin.Bg : Urgent ? Mix(0xe0267f, 0xa01e9a, part) : Mix(0x160824, 0x241038, part);
            /// <summary>The box with its picture; the words are a layer of their own.</summary>
            internal Picture Plate(BoardArt art, float scale, string minute)
            {
                float w = BoxW(art, minute), mid = Mid; var c = On(art, scale, w, Lead, 0f);
                if (Drawn is { } own && PictureW(art) == 0f)
                {   // what stands out above or below the plate keeps its cover; on the plate its round corners stay
                    double k = DrawnK * scale; int top = (int)Math.Round(Up * scale), foot = top + (int)Math.Round(Low * scale);
                    own.Paint(true, c.W, c.H, k, c.W - 624 * k, top - 18 * k, (x, y, ink, a) => { c.Clear = y < top || y >= foot; c.Blend(x, y, ink, a); }); c.Clear = false;
                }
                float left = w - Edge - PictureW(art); int quiet = Dim, rest = Rest85;
                if (Look == "ring")
                {
                    float x = left + 21f; string s = Share + "%"; c.Ring(x, mid, 21f, 5f, 0f, rest, rest);
                    float up = RingName == "" ? 0f : 5.5f; art.Text(c, s, 800, 11f, x - art.Measure(s, 800, 11f) / 2f, mid - up + .356f * 11f, White);
                    if (RingName != "") { float size = Math.Min(11f, 11f * 29f / Math.Max(1f, art.Measure(RingName, 600, 11f))); art.Text(c, RingName, 600, size, x - art.Measure(RingName, 600, size) / 2f, mid + up + .356f * size, quiet); }
                }
                else if (Tired || Look == "swap")
                {
                    float x = left + FaceW + 10f; int cond = Cond;
                    art.Text(c, cond + "%", Fig, 15f, x, mid - 2f + .356f * 15f, CondInk);
                    c.Box(x, mid + 7f, Drained, 4f, rest, rest);
                    if (!Tired) for (float i = 0f; i < Tri; i += .5f) c.Box(x + Drained + 10f + i, mid - 5f + i * 5f / Tri, .5f, 10f - i * 10f / Tri, White, White);
                }
                else if (Look == "man")
                {
                    float x = left + FaceW;
                    foreach (var l in Lines)
                    {
                        float wide = StatW(art, l); x += StatGap;
                        art.Text(c, l.A, Fig, 18f, x + (wide - art.Measure(l.A, Fig, 18f)) / 2f, mid - 7.5f + .356f * 18f, White);
                        art.Text(c, l.Name, 600, 12f, x + (wide - art.Measure(l.Name, 600, 12f)) / 2f, mid + 9.5f + .356f * 12f, quiet); x += wide;
                    }
                }
                else if (Look == "cells")
                    for (int i = 0; i < Lines.Length; i++)
                    {
                        var l = Lines[i]; float y = mid + (i - (Lines.Length - 1) / 2f) * 19f, x = left + 82f, line = y + .356f * 13f;
                        art.Text(c, l.Name, 600, Math.Min(12f, 12f * 44f / Math.Max(1f, art.Measure(l.Name, 600, 12f))), left, y + .356f * 12f, quiet);
                        art.Text(c, l.A, 800, 13f, x - 5f - art.Measure(l.A, 800, 13f), line, White);
                        c.Box(x, y - 2f, Bar, 4f, rest, rest);
                        art.Text(c, l.B, 800, 13f, x + Bar + 5f, line, Skin == null ? 0xb9a5ff : Dim);
                    }
                return c.Done();
            }

            /// <summary>The label row and the words of one page.</summary>
            internal Picture Words(BoardArt art, float scale, string minute)   // the label keeps its line; one row or two are centred in what is left
            {
                float w = BoxW(art, minute), h = BoxH(art); var (size, rows) = Rows(art); float row = size * Pitch, x = TextX, y = Up + 3f;
                var c = Canvas.Empty(w, h, scale); c.Clear = true; float line = y + 8f + .356f * 12.5f; string tag = Tag(minute);
                bool banded = Skin != null && Skin.Head >= 0 && !Urgent; int over = banded ? Skin.Head : Drawn != null ? Skin.One.Look.Head : PlateAt(.15f), label = Skin == null ? 0xffffff : banded ? Skin.Tag : Drawn != null ? Skin.Soft : White;
                x = art.Text(c, Head, 800, 12.5f, x, line, Skin == null ? Urgent ? 0xffffff : 0xff7fae : Urgent ? White : banded || Drawn != null ? Skin.Tag : Skin.Light ? Skin.Big : Skin.Tag) + 7f;
                if (tag != "") x = Chip(tag, 700, Mix(over, label, .11f), Skin == null ? Urgent ? 0xffffff : 0xd9d3ee : label) + 6f;
                if (Todo != "") Chip(Task(art, x), 800, Skin == null ? Pink : label, Skin == null ? Dark : over);
                for (int i = 0; i < Turns && Turns > 1; i++) c.Disc(DotX(art, minute) + DotStep * i, y + 8f, 3f, i == Turn ? Skin == null ? Urgent ? 0xffffff : Pink : label : Mix(Skin == null ? PlateAt(.4f) : over, label, .3f));
                y = Up + Band + (Low - 2f - Band - rows.Length * row) / 2f;
                foreach (var runs in rows)
                {
                    x = TextX; foreach (var r in runs) x = art.Text(c, r.Text, Weight, size, x, y + row / 2f + .356f * size, RunInk(r));
                    y += row;
                }
                return c.Done();

                float Chip(string s, int weight, int back, int ink)
                {
                    float wide = art.Measure(s, weight, 12.5f) + 14f; Soft(c, x, y, wide, 16f, 3f, back); art.Text(c, s, weight, 12.5f, x + 7f, line, ink); return x + wide;
                }
            }

            private int RunInk(Run r) => Skin != null ? Urgent ? White : r.Kind == 1 ? Skin.Big : r.Kind == 2 ? Skin.Fine && Skin.Wear != "isle" ? Skin.Ours : Skin.Mark : Idle ? Skin.Soft : Skin.Ink
                : r.Kind == 1 ? 0xffd36a : r.Kind == 2 ? Urgent ? 0xa9e6ff : 0x7fd4ff : Idle ? 0x9d93b8 : 0xffffff;
            private const int Worn = 0xffb02e;
            private int CondInk => Urgent ? White : Skin == null ? Worn : Skin.Say(Worn);
            private int Cond { get { int cond = Share; if (Tired) int.TryParse(Lines[0].A.TrimEnd('%'), out cond); return Math.Clamp(cond, 0, 100); } }

            /// <summary>What moves on the box: the faces (the man the line is about, or the change), bars that grow, the ring that fills, a light over an urgent line.</summary>
            internal Part[] Parts(BoardArt art, string minute)
            {
                if (Joined) return Array.Empty<Part>();
                float x = BoxW(art, minute) - Edge - PictureW(art), mid = Mid;
                Part Face(string id, string who, int no, float at, float when) => new() { Id = id, Face = who, Shirt = no is > 0 and < 100 ? no.ToString() : " ", Fill = Cloth, Look = BoardArt.Look.Man, Move = Move.Pop, Ink = Hot, Edge = 2f, X = at, Y = mid - FaceW / 2f, W = FaceW, H = FaceW, At = when, For = .3f };
                Part Grow(string id, float at, float y, float w, int ink, Move move, float when) => new() { Id = id, Look = BoardArt.Look.Plain, Ink = ink, Move = move, X = at, Y = y, W = w, H = 4f, At = when, For = .55f };
                var list = new List<Part>();
                if (Look == "man" || Look == "swap") list.Add(Face(Look == "man" ? "man" : "out", Man, No, x, .3f));
                if (Tired || Look == "swap") list.Add(Grow("worn", x + FaceW + 10f, mid + 7f, Drained * Cond / 100f, Urgent ? White : Worn, Move.Right, .4f));
                if (Look == "swap") list.Add(Face("in", Other, OtherNo, x + PictureW(art) - FaceW, .45f));
                if (Look == "ring") list.Add(new Part { Id = "ring", Look = BoardArt.Look.Dial, Edge = Share, Ink = Urgent ? White : Hot, Fill = Rest85, Move = Move.None, X = x, Y = mid - 21f, W = 42f, H = 42f, At = .35f, For = .7f });
                if (Look == "cells") for (int i = 0; i < Lines.Length; i++)   // both sides grow towards each other and meet
                {
                    float y = mid + (i - (Lines.Length - 1) / 2f) * 19f - 2f, part = Bar * Lines[i].Share / 100f, when = .35f + .08f * i;
                    if (part > 0f) list.Add(Grow("us" + i, x + 82f, y, part, Hot, Move.Right, when));
                    if (part < Bar) list.Add(Grow("th" + i, x + 82f + part, y, Bar - part, Cool, Move.Left, when));
                }
                if (Urgent) { var light = Sweep(.55f, BoxW(art, minute), Low); light.Y = Up; list.Add(light); }
                return list.ToArray();
            }

            // The picture settles first, then the box comes out from behind it.
            internal const float Length = .8f;
            internal static float PhotoIn(float t) => Out(t / .25f);
            internal static float BoxIn(float t) => Out((t - .12f) / .35f);
            internal static float WordsIn(float t) => Clamp((t - .28f) / .2f);
        }

        // A box with round corners laid over what is there.
        private static void Soft(Canvas c, float x, float y, float w, float h, float round, int ink)
        {
            float s = c.S, l = x * s, t = y * s, r = (x + w) * s, b = (y + h) * s, q = Math.Min(round * s, Math.Min(r - l, b - t) / 2f);
            for (int j = Math.Max(0, (int)t); j < Math.Min(c.H, b); j++) for (int i = Math.Max(0, (int)l); i < Math.Min(c.W, r); i++)
            {
                float dx = Math.Abs(i + .5f - (l + r) / 2f) - (r - l) / 2f + q, dy = Math.Abs(j + .5f - (t + b) / 2f) - (b - t) / 2f + q;
                float far = Math.Min(Math.Max(dx, dy), 0f) + (float)Math.Sqrt(Math.Max(dx, 0f) * Math.Max(dx, 0f) + Math.Max(dy, 0f) * Math.Max(dy, 0f)) - q, a = Clamp(.5f - far);
                if (a > 0f) c.Blend(i, j, ink, a);
            }
        }
    }
}
