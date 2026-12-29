using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>scorer-fm-v1: the scorer card, drawn like the web one (glassLab() and labCSS in live/mod-fjcard.js; a change belongs in both) and
    /// told in order: the plate and his face, the season count that rolls up, the three boxes one after the other, then the small graphs in
    /// them. After Ends nothing moves. The words and figures come from labModel(), already chosen and checked there.</summary>
    internal sealed partial class BoardArt
    {
        internal sealed partial class Scorer
        {
            internal const float W = 620f, SideW = 244f, SideX = 376f, Slant = 74f, Left = 18f, Room = 350f;
            internal const float InPlate = .45f, InSide = .1f, InCount = .4f, InBox = .6f, BoxStep = .13f, InGraph = .28f;

            internal sealed class Pic { internal string Kind = "", A = "", B = ""; internal float P, Q; internal int[] On = Array.Empty<int>(); internal string[] Who = Array.Empty<string>(); internal (string Name, string Value, float Is, bool Lit)[] Rows = Array.Empty<(string, string, float, bool)>(); }
            internal struct Box { internal string Label, Value; internal Pic Pic; }
            internal struct Run { internal string Text; internal bool Lit; }

            internal string Minute, Head, Help, Helper, Pre, Under, Name, Who, Sub, Number, Now, Was, WideKind, Note;
            internal bool Big;
            internal string[] Times;
            internal Box[] Boxes; internal Pic Wide; internal Run[] Title, Foot;
            internal string Stamp;          // the text it was read from

            internal float Down => Times.Length > 0 ? 36f : 0f;
            internal float H => 274f + Down;
            private float BoxY => 122f + Down;
            private float BoxW => Boxes.Length == 0 ? Room : (Room - 6f * (Boxes.Length - 1)) / Boxes.Length;

            /// <summary>Null when the text is not a whole card: the older card is shown then.</summary>
            internal static Scorer Read(string json)
            {
                if (string.IsNullOrEmpty(json)) return null;
                try
                {
                    using var doc = JsonDocument.Parse(json); var r = doc.RootElement;
                    string S(string key, int most = 80) { if (!r.TryGetProperty(key, out var v) || v.ValueKind != JsonValueKind.String) return ""; string s = v.GetString() ?? ""; return s.Length > most ? throw new FormatException(key) : s; }
                    int n = r.GetProperty("n").GetInt32(), was = r.GetProperty("was").GetInt32(); if (n is < 0 or > 999 || was < 0 || was > n) return null;
                    var c = new Scorer
                    {
                        Stamp = json, Minute = S("m", 12), Head = S("h"), Help = S("a"), Helper = S("af"), Pre = S("pre", 8), Under = S("u", 8), Name = S("name"), Who = S("who", 128), Sub = S("sub", 120), Number = S("no", 3),
                        Now = Num(n), Was = Num(was), Big = r.GetProperty("big").GetInt32() == 1
                    };
                    if (c.Name == "") return null;
                    var times = new List<string>(); foreach (var t in r.GetProperty("t").EnumerateArray()) if (times.Count < 5) times.Add(t.GetString()); c.Times = times.ToArray();
                    c.Foot = Runs(r.GetProperty("d"));
                    var boxes = new List<Box>();
                    foreach (var b in r.GetProperty("b").EnumerateArray()) if (boxes.Count < 3) boxes.Add(new Box { Label = b[0].GetString(), Value = b[1].GetString(), Pic = Picture(b, 2) });
                    c.Boxes = boxes.ToArray();
                    var w = r.GetProperty("w"); if (w.ValueKind == JsonValueKind.Object) { c.WideKind = w.GetProperty("k").GetString(); c.Title = Runs(w.GetProperty("t")); c.Note = w.GetProperty("n").GetString() ?? ""; c.Wide = Picture(w.GetProperty("p"), 0); }
                    return c;
                }
                catch (Exception e) when (e is JsonException or FormatException or InvalidOperationException or KeyNotFoundException or IndexOutOfRangeException) { return null; }

                static Run[] Runs(JsonElement a) { var l = new List<Run>(); foreach (var q in a.EnumerateArray()) l.Add(new Run { Text = q[0].GetString(), Lit = q[1].GetInt32() == 1 }); return l.ToArray(); }
                static string Word(JsonElement e) => e.ValueKind == JsonValueKind.Number ? e.GetRawText() : e.GetString() ?? "";
                static float Of(JsonElement e) => Math.Max(0f, Math.Min(100f, (float)e.GetDouble()));
                static int[] Ints(JsonElement a) { var l = new List<int>(); foreach (var q in a.EnumerateArray()) if (l.Count < 10) l.Add(q.GetInt32()); return l.ToArray(); }
                static string[] Names(JsonElement a) { var l = new List<string>(); foreach (var q in a.EnumerateArray()) if (l.Count < 2) l.Add(q.GetString() ?? ""); return l.ToArray(); }
                static Pic Picture(JsonElement a, int i)
                {
                    var p = new Pic { Kind = a[i].GetString() };
                    switch (p.Kind)
                    {
                        case "ball": case "climb": case "wdl": case "heap": p.On = Ints(a[i + 1]); break;
                        case "ring": p.P = Of(a[i + 1]); p.A = Word(a[i + 2]); break;
                        case "two": p.P = Of(a[i + 1]); p.Q = Of(a[i + 2]); p.A = Word(a[i + 3]); p.B = Word(a[i + 4]); break;
                        case "big": p.A = Word(a[i + 1]); p.B = Word(a[i + 2]); break;
                        case "line": p.P = Of(a[i + 1]); p.Q = Of(a[i + 2]); break;
                        case "faces": p.Who = Names(a[i + 1]); break;
                        case "duo": p.P = Of(a[i + 1]); p.Who = Names(a[i + 2]); break;
                        case "crest": case "field": case "ground": case "clock": break;
                        case "shirt": p.A = Word(a[i + 1]); break;
                        case "debut": p.A = Word(a[i + 1]); p.B = Word(a[i + 2]); break;
                        case "bars": case "cols": case "steps":
                            var rows = new List<(string, string, float, bool)>();
                            foreach (var q in a[i + 1].EnumerateArray()) if (rows.Count < 10) rows.Add((Word(q[0]), Word(q[1]), q[1].ValueKind == JsonValueKind.Number ? (float)q[1].GetDouble() : 0f, q.GetArrayLength() > 2 && q[2].GetInt32() == 1));
                            if (rows.Count == 0) throw new FormatException(p.Kind); p.Rows = rows.ToArray(); break;
                        default: throw new FormatException(p.Kind);   // a picture this version does not know
                    }
                    return p;
                }
            }

            internal bool Can(BoardArt art)
            {
                if (!art.Can(Minute + Head + Help + Pre + Under + Name + Sub + Number + Note)) return false;
                foreach (string t in Times) if (!art.Can(t)) return false;
                foreach (var q in Foot) if (!art.Can(q.Text)) return false;
                foreach (var q in Title ?? Array.Empty<Run>()) if (!art.Can(q.Text)) return false;
                foreach (var b in Boxes) if (!art.Can(b.Label + b.Value + b.Pic.A + b.Pic.B)) return false;
                if (Wide != null && !art.Can(Wide.A + (Wide.Kind == "debut" ? DebutWord : ""))) return false;
                foreach (var q in Wide?.Rows ?? Array.Empty<(string, string, float, bool)>()) if (!art.Can(q.Item1 + q.Item2)) return false;
                return true;
            }

            /// <summary>Seconds after which nothing moves any more.</summary>
            internal static float Ends(Layer[] layers, Part[] parts) { float t = InPlate; foreach (var l in layers) t = Math.Max(t, l.At + l.For); foreach (var p in parts) t = Math.Max(t, p.At + p.For); return t; }

            private int Gold(Kit k) => WideKind == "race" ? k.Mint : WideKind == "duo" ? k.Pink : k.Gold;
            internal Strip Count(Kit k) => new() { Size = 64f, Gap = -3f, Ink = CompArt.Cast(k.Wear?.Wear) ? k.Gold : k.Ink };
            private float CountX(BoardArt art) => Left + art.Measure(Pre, 700, 15f, -.3f) + 8f;

            // ---- layers: pictures that come in as a whole ----------------------------------------------------------------------
            internal Layer[] Layers(BoardArt art, float scale, Kit k)
            {
                if (k.Own) return CastLayers(art, scale, k);
                var list = new List<Layer>(); float Left = Scorer.Left + k.Shift, stop = End(k);
                // the plate: goal minute, how, who helped, the words around the season count
                var g = Canvas.Empty(W, H, scale); float round = k.Round * scale;
                for (int y = 0; y < g.H; y++) for (int x = 0; x < g.W; x++) { float a = Corner(x, y, g.W, g.H, round); if (a > 0f) g.Put(x, y, k.Bg, a); }
                int bandInk = k.Band >= 0 ? k.Band : k.Text;
                if (k.Wear != null) { if (!k.Clear) Cloth(g, k.Wear, KitBand); Edge(g, 0f, k.Wear, H, W); }
                if (k.Strip >= 0 && Boxes.Length > 0) g.Box(Left, BoxY, Math.Min(Room, Boxes.Length * (BoxW + 6f) - 6f), StripH, k.Strip, k.Strip);
                float cx = CountX(art) + k.Shift, at = Left + PillW(art, k), end = stop;
                var (fit, faceX, split) = StockHead(art, at, end);
                float portrait = Help != "" && Helper != "" ? 35f : 0f;
                CastText(art, g, Head, 700, 15 * fit, at + (split ? portrait : 0f), split ? 19 : 27, end - at, bandInk);
                if (Help != "") CastText(art, g, Help, 700, 15 * fit, faceX + portrait, split ? 35 : 27, end - faceX - portrait, bandInk);
                art.Text(g, Pre, 700, 15f, Left, Line(93f, 19f, 15f), k.Pink, -.3f);
                float under = cx + art.Measure(Now, 900, 64f, -3f) + 7f; art.Text(g, Under, 700, 15f, under, Line(93f, 19f, 15f), k.Pink, -.3f);
                list.Add(new Layer { Id = "plate", Picture = g.Done(), W = W, H = H });
                // GOAL 85′
                var p = Canvas.Empty(art.Measure(PillText, 800, 14f, -.2f) + 22f, 26f, scale); int gold = Big && k.Band < 0 ? k.Gold : k.Pill;
                p.Fill(gold); art.Text(p, PillText, 800, 14f, 11f, Line(0f, 26f, 14f), OnPaper(k.PillInk >= 0 ? k.PillInk : k.Bg, gold), -.2f);
                if (!k.Far) list.Add(new Layer { Id = "pill", Picture = p.Done(), X = Left, Y = 14f, W = p.W / scale, H = 26f });
                // his name
                float nx = under + art.Measure(Under, 700, 15f, -.3f) + 16f, room = stop - nx;
                var w = Canvas.Empty(room, 53f, scale); w.Clear = true;
                CastName(art, w, Name, 800, 25, 0, 15, room, k.Ink);
                CastText(art, w, Sub, 700, 16, 0, 42, room, k.Text);
                list.Add(new Layer { Id = "name", Picture = w.Done(), X = nx, Y = 54.5f, W = room, H = 53f });
                if (Times.Length > 0) list.Add(new Layer { Id = "times", Picture = Chips(art, scale, k), X = Left, Y = 122f, W = Room + 28f, H = 26f });
                for (int i = 0; i < Boxes.Length; i++)
                {
                    var b = Canvas.Empty(BoxW, 112f, scale); b.Fill(k.Cell); PaintBox(art, b, Boxes[i], k);
                    list.Add(new Layer { Id = "box" + i, Picture = b.Done(), X = Left + i * (BoxW + 6f), Y = BoxY, W = BoxW, H = 112f });
                }
                if (Wide != null)
                {
                    var b = Canvas.Empty(Room, 112f, scale); b.Fill(k.Cell); PaintWide(art, b, k);
                    list.Add(new Layer { Id = "wide", Picture = b.Done(), X = Left, Y = BoxY, W = Room, H = 112f });
                }
                var f = Canvas.Empty(378f, 18f, scale); f.Clear = true; float fx = 0f;
                float width = 0;
                foreach (var q in Foot) width += art.Measure(q.Text, q.Lit ? 800 : 700, 16);
                float fs = 16 * Math.Min(1f, 376 / Math.Max(1, width));
                foreach (var q in Foot) fx = art.Text(f, q.Text, q.Lit ? 800 : 700, fs, fx, Line(0f, 18f, fs), q.Lit ? k.Ink : k.Quiet);
                list.Add(new Layer { Id = "foot", Picture = f.Done(), X = Left, Y = 244f + Down, W = 378f, H = 18f });
                return list.ToArray();
            }
            private (float Fit, float FaceX, bool Split) StockHead(BoardArt art, float x, float right)
            {
                float head = art.Measure(Head, 700, 15), assist = art.Measure(Help, 700, 15);
                float room = right - x - (Help != "" && Helper != "" ? 35f : 0f);
                float fit = Math.Min(1, (room - 8) / Math.Max(1, head + assist));
                if (fit < .85f && head > 0 && assist > 0)
                    return (Math.Min(1, room / Math.Max(head, assist)), x, true);
                return (fit, x + fit * head + 8, false);
            }
            private string PillText => "GOAL " + Minute;
            private float PillW(BoardArt art, Kit k) => k.Far ? 0f : art.Measure(PillText, 800, 14f, -.2f) + 31f;   // nova says the minute on the photo
            private static float End(Kit k) => k.Shift > 0f ? W - 12f : 396f;
            private const float StripH = 30f;

            private Picture Chips(BoardArt art, float scale, Kit k)
            {
                var c = Canvas.Empty(Room + 28f, 26f, scale); c.Clear = true; float x = 0f;
                for (int i = 0; i < Times.Length; i++)
                {
                    bool last = i == Times.Length - 1; float w = 39f + art.Measure(Times[i], 800, 15f, -.2f);
                    c.Box(x, 0f, w, 26f, last ? k.Gold : k.Cell, last ? k.Gold : k.Cell); c.Disc(x + 17f, 13f, 6.7f, 0xffffff); c.Pentagon(x + 17f, 13f, 3f, k.Bg);
                    art.Text(c, Times[i], 800, 15f, x + 29f, Line(0f, 26f, 15f), OnPaper(last ? k.Bg : k.Ink, last ? k.Gold : k.Cell), -.2f); x += w + 6f;
                }
                return c.Done();
            }

            private void PaintBox(BoardArt art, Canvas g, Box b, Kit k)
            {
                float room = BoxW - 15f, x = 9f, y = 33f, size = 16f; var p = b.Pic;
                if (k.Own)
                {
                    float lean = k.Wear.Wear == "seri" ? 13f : 0f;
                    room = CellWidth(k)-20f-lean;
                    CastText(art,g,b.Label,700,15,x+lean,17,room,k.Quiet);
                    CastText(art,g,b.Value,800,17,x+lean*.15f,94,room,k.Ink);
                    if (CastGraph(art,g,k,p,x+lean*.5f,y,room)) return;
                }
                else
                {
                    if (k.Strip >= 0) g.Box(0f, 0f, BoxW, StripH, k.Strip, k.Strip);
                    CastText(art, g, b.Label, 600, 14, x, k.Strip >= 0 ? 15 : 17, room, k.Strip >= 0 ? Against(k.Strip) : k.Quiet);
                    CastText(art, g, b.Value, 800, size, x, 93, room, k.Ink);
                }
                if (p.Kind == "ball") for (int i = 0; i < p.On.Length; i++) { if (p.On[i] == 0) g.Hoop(x + 7.5f + 18f * i, y + 21f, 7.5f, 2f, Mix(k.Cell, k.Quiet, .6f)); }
                else if (p.Kind is "climb" or "heap") for (int i = 0; i < p.On.Length; i++) { bool on = i == p.On.Length - 1; string t = Num(p.On[i]); art.Text(g, t, on ? 800 : 700, 12f, x + 22f * i + 9f - art.Measure(t, on ? 800 : 700, 12f) / 2f, Line(y + 42f - Step(p, i) - 15f, 15f, 12f), on ? k.Gold : k.Quiet); }
                else if (p.Kind == "ring") { g.Hoop(x + 21f, y + 21f, 21f, 5f, k.Old); art.Text(g, p.A, 800, 13f, x + 21f - art.Measure(p.A, 800, 13f, -.6f) / 2f, Line(y, 42f, 13f), k.Ink, -.6f); }
                else if (p.Kind == "two") { float full = room - 22f; art.Text(g, p.A, 700, 13f, x + full * p.P / 100f + 5f, Line(y + 3f, 16f, 13f), k.Quiet); art.Text(g, p.B, 800, 13f, x + full * p.Q / 100f + 5f, Line(y + 23f, 16f, 13f), k.Gold); }
                else if (p.Kind == "shirt")
                {
                    const float s = 42f / 44f; var line = new float[Shirt44.Length]; for (int i = 0; i < line.Length; i++) line[i] = (i % 2 == 0 ? x : y) + Shirt44[i] * s;
                    g.Shape(line, k.Gold); art.Text(g, p.A, 900, 16f * s, x + 22f * s - art.Measure(p.A, 900, 16f * s) / 2f, y + 31f * s, k.Cell);
                }
                else if (p.Kind == "field")
                {
                    Frame(x + 1f, y + 1f, 60f, 40f); g.Stroke(x + 31f, y + 1f, x + 31f, y + 41f, 1.6f, k.Quiet); Frame(x + 1f, y + 12f, 9f, 18f); Frame(x + 52f, y + 12f, 9f, 18f);
                    for (float d = 17f; d < 49f; d += 7f) g.Box(x + d, y + 19.8f, Math.Min(4f, 49f - d), 2.4f, k.Gold, k.Gold);
                    g.Disc(x + 17f, y + 21f, 5f, k.Gold);
                    void Frame(float l, float t, float w, float h) { g.Stroke(l, t, l + w, t, 1.6f, k.Quiet); g.Stroke(l + w, t, l + w, t + h, 1.6f, k.Quiet); g.Stroke(l, t + h, l + w, t + h, 1.6f, k.Quiet); g.Stroke(l, t, l, t + h, 1.6f, k.Quiet); }
                }
                else if (p.Kind == "ground")
                {
                    var bowl = new List<float>(); Curve(3f, 18f, 11f, 9f, 47f, 9f, 55f, 18f); Curve(55f, 34f, 47f, 40f, 11f, 40f, 3f, 34f); g.Shape(bowl.ToArray(), k.Old);
                    g.Oval(x + 29f, y + 20f, 21f, 8f, k.Gold); g.Stroke(x + 29f, y + 12f, x + 29f, y + 28f, 1.4f, k.Cell); g.Stroke(x + 9f, y + 20f, x + 49f, y + 20f, 1.4f, k.Cell);
                    void Curve(float ax, float ay, float bx, float by, float cx, float cy, float dx, float dy)
                    { for (int i = 0; i <= 12; i++) { float t = i / 12f, q = 1f - t; bowl.Add(x + q * q * q * ax + 3f * q * q * t * bx + 3f * q * t * t * cx + t * t * t * dx); bowl.Add(y + q * q * q * ay + 3f * q * q * t * by + 3f * q * t * t * cy + t * t * t * dy); } }
                }
                else if (p.Kind == "line") g.Box(x + 3f, y + 20f, room - 12f, 4f, k.Old, k.Old);
            }
            private static readonly float[] Shirt44 = { 14f, 5f, 4f, 11f, 8f, 20f, 13f, 18f, 13f, 39f, 31f, 39f, 31f, 18f, 36f, 20f, 40f, 11f, 30f, 5f, 28.6f, 6.6f, 26f, 7.6f, 22f, 8f, 18f, 7.6f, 15.4f, 6.6f };
            private static float Step(Pic p, int i) => p.Kind == "heap" ? (float)Math.Round(5f + 21f * p.On[i] / Math.Max(1f, p.On.Max())) : (float)Math.Round(5f + 21f * i / Math.Max(1, p.On.Length - 1));

            private void PaintWide(BoardArt art, Canvas g, Kit k)
            {
                float x = 12f; int gold = Gold(k), name = k.Ink, lit = gold, note = k.Quiet; if (k.Strip >= 0) { g.Box(0f, 0f, Room, StripH, k.Strip, k.Strip); name = note = 0xffffff; lit = k.Lamp; }
                float titleW=art.Measure(Note,600,13);
                foreach (var q in Title) titleW+=art.Measure(q.Text,q.Lit?800:700,16);
                float fit = Math.Min(1, (Room-34)/Math.Max(1,titleW));
                foreach (var q in Title) x = art.Text(g, q.Text, q.Lit ? 800 : 700, 16f*fit, x, Line(9f, 20f, 16f*fit), q.Lit ? lit : name, -.2f);
                art.Text(g, Note, 600, 13f*fit, Room - 12f - art.Measure(Note, 600, 13f*fit, -.2f), Line(9f, 20f, 13f*fit), note, -.2f);
                var rows = Wide.Rows; int n = rows.Length; float y = 36f;
                if (Wide.Kind == "clock")
                {
                    g.Box(18f, y + 22f, 314f, 8f, k.Old, k.Old);
                    for (int i = 0; i < 3; i++) art.Text(g, i == 0 ? "0′" : i == 1 ? "45′" : "90′", 600, 14f, 18f + 314f * (i == 0 ? 0f : i == 1 ? .43f : .85f), Line(y + 42f, 18f, 14f), k.Quiet);
                }
                else if (Wide.Kind == "debut")
                {
                    float to = Room - 12f - DebutW(art) + 8f; art.Text(g, Wide.A, 700, 24f, to, Line(y + 11f, 28f, 24f), gold); art.Text(g, DebutWord, 400, 14f, to, Line(y + 39f, 18f, 14f), k.Quiet);
                }
                else if (Wide.Kind == "bars") for (int i = 0; i < n; i++)
                {
                    float top = RowY(i); bool on = rows[i].Lit; int ink = on ? gold : k.Quiet, w = on ? 800 : 600;
                    CastText(art,g,rows[i].Name,w,14,12,top+10,BarX-20,ink);
                    float h = n == 2 ? 16f : 8f; g.Box(BarX, top + 10f - h / 2f, BarFull, h, Mix(k.Cell, 0, .2f), Mix(k.Cell, 0, .2f));
                    art.Text(g, rows[i].Value, 800, 16f, Room - 12f - art.Measure(rows[i].Value, 800, 16f, -.6f), Line(top, 20f, 16f), on ? gold : k.Ink, -.6f);
                }
                else for (int i = 0; i < n; i++)
                {
                    float w = 326f / n, mid = 12f + w * (i + .5f); bool on = i == n - 1;
                    if (Wide.Kind == "steps")
                    {
                        if (i > 0) g.Box(mid - w, y + 34f, w, 2f, k.Old, k.Old);
                        Mid(rows[i].Name, 800, 18f, mid, Line(y, 20f, 18f), on ? gold : k.Ink); Mid(rows[i].Value, 700, 14f, mid, Line(y + 50f, 18f, 14f), on ? gold : k.Quiet);
                    }
                    else { Mid(rows[i].Value, 800, 15f, mid, Line(y + 49f - Tall(i) - 20f, 20f, 15f), on ? gold : k.Ink); Mid(rows[i].Name, 600, 13f, mid, Line(y + 49f, 19f, 13f), on ? gold : k.Quiet); }
                }
                void Mid(string t, int w, float size, float at, float line, int ink)
                {
                    float room=326f/n-3;
                    CastText(art,g,t,w,size,at-room/2,line-.356f*size,room,ink,.5f);
                }
            }
            private const string DebutWord = "만에 골";
            private float DebutW(BoardArt art) => 8f + Math.Max(art.Measure(Wide.A, 700, 24f), art.Measure(DebutWord, 400, 14f));
            private float RowY(int i) { int n = Wide.Rows.Length; float gap = (68f - 20f * n) / (n + 1); return 36f + gap + i * (20f + gap); }
            private float BarX => WideKind == "race" ? 148f : 106f;
            private float BarFull => Room - 12f - 32f - BarX;
            private float Most { get { float m = 1f; foreach (var r in Wide.Rows) m = Math.Max(m, r.Is); return m; } }
            private float Tall(int i) => (float)Math.Round(4f + 20f * Wide.Rows[i].Is / Most);

            // ---- parts: what grows, pops and rolls ----------------------------------------------------------------------------
            internal Part[] Parts(BoardArt art, Kit k)
            {
                if (k.Own) return CastParts(art, k);
                var list = new List<Part>(); float Left = Scorer.Left + k.Shift, face = Left + PillW(art, k);
                art.Reels(list, "n", Now, Now == Was ? null : Was, Count(k), CountX(art) + k.Shift, Line(50f, 62f, 64f), InCount);
                if (Help != "" && Helper != "")
                {
                    face = StockHead(art, face, End(k)).FaceX;
                    list.Add(Portrait("help", Helper, face, 14f, 26f, 0f, k.Old, 0f));
                }
                for (int i = 0; i < Boxes.Length; i++) Graph(art, list, "b" + i, Boxes[i].Pic, Left + i * (BoxW + 6f) + 9f, BoxY + 33f, BoxW - 15f, InBox + BoxStep * i + InGraph, k);
                if (Wide != null) Story(art, list, k);
                // The outer card moves once. A changed figure can turn in its own cell.
                for (int i = 0; i < list.Count; i++)
                {
                    var part = list[i]; part.At = part.Dx = part.Dy = 0;
                    part.Move = Move.None; part.For = part.Look == Look.Reel ? .42f : .01f;
                    list[i] = part;
                }
                return list.ToArray();
            }

            private static Part Grow(string id, float x, float y, float w, float h, int ink, Move move, float at, float length = .5f) => new() { Id = id, Look = Look.Plain, Ink = ink, Move = move, X = x, Y = y, W = w, H = h, At = at, For = length };
            // x, y: the middle; the football picture has room around the ball itself
            private static Part White(string id, float x, float y, float size, float at) => new() { Id = id, Look = Look.Ball, Move = Move.Pop, X = x - size * .835f, Y = y - size * .835f, W = size * 1.67f, H = size * 1.67f, At = at, For = .3f };

            private void Graph(BoardArt art, List<Part> list, string id, Pic p, float x, float y, float room, float at, Kit k)
            {
                switch (p.Kind)
                {
                    case "ball": for (int i = 0, n = 0; i < p.On.Length; i++) if (p.On[i] == 1) list.Add(White(id + "o" + i, x + 18f * i + 7.5f, y + 21f, 15f, at + .08f * n++)); break;
                    case "climb": case "heap": for (int i = 0; i < p.On.Length; i++) list.Add(Grow(id + "c" + i, x + 22f * i, y + 42f - Step(p, i), 18f, Step(p, i), i == p.On.Length - 1 ? k.Gold : k.Old, Move.Up, at + .1f * i, .4f)); break;
                    case "field": { var ball = White(id + "b", x + 51f, y + 21f, 11f, at + .1f); ball.Move = Move.Glide; ball.Dx = -34f; ball.For = .7f; list.Add(ball); break; }   // it runs the whole way up the pitch
                    case "ring": list.Add(new Part { Id = id + "r", Look = Look.Dial, Edge = p.P, Ink = k.Gold, Fill = k.Old, Move = Move.None, X = x, Y = y, W = 42f, H = 42f, At = at, For = .7f }); break;
                    case "two": { float full = room - 22f; list.Add(Grow(id + "a", x, y + 6.5f, full * p.P / 100f, 9f, k.Old, Move.Right, at)); list.Add(Grow(id + "z", x, y + 26.5f, full * p.Q / 100f, 9f, k.Gold, Move.Right, at + .1f, .6f)); break; }
                    case "line": { float l = x + 3f, w = room - 12f, a = l + w * p.P / 100f, b = l + w * p.Q / 100f; list.Add(Grow(id + "l", a, y + 20f, Math.Max(3f, b - a), 4f, k.Gold, Move.Right, at + .1f)); list.Add(Grow(id + "m", a - 2f, y + 15f, 4f, 14f, k.Quiet, Move.Up, at, .2f)); list.Add(White(id + "b", b, y + 22f, 18f, at + .5f)); break; }
                    case "wdl": { int all = Math.Max(1, p.On[0] + p.On[1] + p.On[2]), parts = (p.On[0] > 0 ? 1 : 0) + (p.On[1] > 0 ? 1 : 0) + (p.On[2] > 0 ? 1 : 0); float free = room - 2f * (parts - 1), l = x; for (int i = 0, n = 0; i < 3; i++) { if (p.On[i] == 0) continue; float w = free * p.On[i] / all; list.Add(Grow(id + "w" + i, l, y + 13f, w, 16f, i == 0 ? k.Gold : i == 1 ? k.Quiet : k.Old, Move.Right, at + .22f * n++, .3f)); l += w + 2f; } break; }
                    case "faces": for (int i = 0; i < p.Who.Length; i++) list.Add(Portrait(id + "f" + i, p.Who[i], x + 33f * i - (i > 0 ? 2f : 0f), y - (i > 0 ? 2f : 0f), i > 0 ? 46f : 42f, i > 0 ? 2f : 0f, k.Cell, at + .12f * i)); break;
                    case "crest": list.Add(new Part { Id = id + "t", Look = Look.TheirCrest, Move = Move.Pop, X = x, Y = y, W = 42f, H = 42f, At = at, For = .35f }); break;
                }
            }
            /// <summary>The large words of a box ("15경기"): attached to the plate from the first frame.</summary>
            internal Layer[] Words(BoardArt art, float scale, Kit k)
            {
                if (k.Own) return Array.Empty<Layer>();  // printed in the cells from the first frame
                var list = new List<Layer>(); float Left = Scorer.Left + k.Shift;
                for (int i = 0; i < Boxes.Length; i++)
                {
                    var p = Boxes[i].Pic; if (p.Kind != "big") continue;
                    float size = 29f, room = BoxW - 15f, unit = p.B == "" ? 0f : art.Measure(p.B, 900, 15f) + 2f; while (size > 17f && art.Measure(p.A, 900, size, -1.2f) + unit > room) size -= .5f;
                    var c = Canvas.Empty(room + 3f, 42f, scale); c.Clear = true; float x = art.Text(c, p.A, 900, size, 0f, Line(0f, 42f, size), k.Gold, -1.2f); if (unit > 0f) art.Text(c, p.B, 900, 15f, x + 2f, Line(0f, 42f, size), k.Gold);
                    list.Add(new Layer { Id = "word" + i, Picture = c.Done(), X = Left + i * (BoxW + 6f) + 9f, Y = BoxY + 33f, W = room + 3f, H = 42f });
                }
                return list.ToArray();
            }

            private void Story(BoardArt art, List<Part> list, Kit k)
            {
                float Left = Scorer.Left + k.Shift, at = InBox + InGraph, x = Left + 12f, y = BoxY + 36f; int gold = Gold(k), n = Wide.Rows.Length, soft = Mix(k.Cell, k.Quiet, .6f);
                if (Wide.Kind == "clock")
                {
                    list.Add(new Part { Id = "run", Look = Look.Fade, Ink = gold, Fill = k.Old, Move = Move.Right, X = x + 6f, Y = y + 22f, W = 314f * .97f, H = 8f, At = at, For = .9f });
                    list.Add(new Part { Id = "now", Look = Look.Dot, Ink = gold, Edge = 7f, Move = Move.Pop, X = x + 6f + 314f * .97f - 14f, Y = y + 14f, W = 24f, H = 24f, At = at + .6f, For = .4f });
                }
                else if (Wide.Kind == "debut")
                {
                    bool from = Wide.B != ""; float l = x, end = Left + Room - 12f - DebutW(art) - 10f, mid = y + 34f; Part Club(string id, Look look, float cx, float t) => new() { Id = id, Look = look, Face = "#" + Wide.B, Ink = k.Old, Move = Move.Pop, X = cx, Y = mid - 25f, W = 50f, H = 50f, At = t, For = .35f };
                    list.Add(Club("first", from ? Look.Club : Look.OurCrest, l, at)); l += 60f; if (from) { end -= 60f; list.Add(Club("second", Look.OurCrest, end + 10f, at + .45f)); }
                    list.Add(new Part { Id = "way", Look = Look.Fade, Ink = gold, Fill = k.Old, Move = Move.Right, X = l, Y = mid - 2f, W = end - l, H = 4f, At = at + .15f, For = .5f });
                    list.Add(new Part { Id = "tip", Look = Look.Tip, Ink = gold, Move = Move.Glide, X = end - 1f, Y = mid - 7f, W = 7f, H = 14f, Dx = l - end, At = at + .15f, For = .5f });
                }
                else if (Wide.Kind == "bars") for (int i = 0; i < n; i++) { float h = n == 2 ? 16f : 8f; list.Add(Grow("w" + i, Left + BarX, BoxY + RowY(i) + 10f - h / 2f, BarFull * Math.Max(.03f, Wide.Rows[i].Is / Most), h, Wide.Rows[i].Lit ? gold : soft, Move.Right, at + .14f * i, .65f)); }
                else if (Wide.Kind == "cols") for (int i = 0; i < n; i++) { float w = (326f - 6f * (n - 1)) / n; list.Add(Grow("w" + i, x + i * (w + 6f), y + 49f - Tall(i), w, Tall(i), i == n - 1 ? gold : soft, Move.Up, at + .5f * i / n, .4f)); }
                else if (Wide.Kind == "steps") for (int i = 0; i < n; i++)
                {
                    float w = 326f / n, mid = x + w * (i + .5f), t = at + .2f * i; bool on = i == n - 1;
                    if (i > 0) list.Add(Grow("l" + i, mid - w, y + 34f, w, 2f, k.Quiet, Move.Right, t - .18f, .2f));
                    if (on) list.Add(new Part { Id = "last", Look = Look.Dot, Ink = gold, Fill = k.Cell + 1, Edge = 2f, Move = Move.Pop, X = mid - 11f, Y = y + 24f, W = 22f, H = 22f, At = t + .15f, For = .35f });
                    list.Add(new Part { Id = "d" + i, Look = Look.Dot, Ink = on ? gold : k.Quiet, Fill = (on ? gold : k.Quiet) + 1, Move = Move.Pop, X = mid - 6f, Y = y + 29f, W = 12f, H = 12f, At = t, For = .3f });
                }
                else if (Wide.Kind == "duo")
                {
                    int balls = (int)Wide.P; float wide = 18f * balls - 3f, l = x + 163f - wide / 2f;
                    if (Wide.Who.Length == 2) { list.Add(Portrait("one", Wide.Who[0], x, y + 5f, 58f, 0f, k.Old, at)); list.Add(Portrait("two", Wide.Who[1], x + 268f, y + 5f, 58f, 0f, k.Old, at + .12f)); }
                    for (int i = 0; i < balls; i++) list.Add(White("o" + i, l + 18f * i + 7.5f, y + 34f, 15f, at + .2f + .06f * i));
                }
            }
        }

        /// <summary>A picture that comes in as a whole: fades, and moves in from Dx/Dy, or pops.</summary>
        internal struct Layer { internal string Id; internal Picture Picture; internal float X, Y, W, H, At, For, Dy; }
        internal static float Arrive(in Layer l, float t) => l.For <= 0f ? 1f : l.Id == "past" ? 1f - Out((t - l.At) / l.For) : Out((t - l.At) / l.For);
        /// <summary>The portrait and the plate enter together.</summary>
        internal static float SlideIn(float t) => -40f * (1f - Out(t / Scorer.InPlate));

        /// <summary>The colours of the scorer card.</summary>
        internal sealed class Kit
        {
            internal int Accent, FootBg, FootInk, Tile, TileInk, Today, TodayInk;
            internal int Bg = 0x1d0a33, Cell = 0x35184f, Old = 0x5b3a7a, Quiet = 0xcdb4e0, Gold = 0xffc84a, Pink = 0xff9dbf, Mint = 0x5ff0c0, Pill = 0xff4a86, Ink = 0xffffff, Text = 0xe5d3f3, Side = 0x4b1580, Side2 = 0xd23a8e;
            internal float Round = 8f; internal string Id = "lab";
            internal int Line = -1;   // the outline of its boxes, for a look whose boxes have the colour of the plate
            internal bool Own, Far, Clear; internal float Shift, Badge = 454f, BadgeW = 126f; internal int Strip = -1, Lamp = -1;   // a set with its own places (BoardArt.Cast.cs): the words move right of a field at the left; Strip: a band behind the names of the boxes, Lamp: what is lit on it
            internal Tone Wear; internal string Digits = ""; internal int Band = -1, PillInk = -1, Low = -1;   // a theme: what its plate wears, its figures, the ink on its title band and on the pill, the foot of the field
        }

        /// <summary>The slanted field at the right, his photo in it when there is one, and his number. Photo: straight RGBA, top row first.</summary>
        internal Picture Side(float scale, Kit k, float height, string number, Picture photo, string minute = null, string goals = null, string name = null, Picture logo = default)
        {
            if (k.Own) return SideOwn(scale, k, height, number, photo, minute, goals, name, logo);
            const float w = Scorer.SideW; var c = Canvas.Empty(w, height, scale);
            var back = k.Wear == null ? null : Canvas.Empty(w, height, scale); if (back != null) { back.Fill(k.Side); KitField(back, k); }
            double turn = 200 * Math.PI / 180, sx = Math.Sin(turn), sy = -Math.Cos(turn), run = Math.Abs(w * sx) + Math.Abs(height * sy);
            float fit = photo.Rgba == null ? 0f : Math.Max(w / photo.W, height / photo.H), ox = fit == 0f ? 0f : (w - photo.W * fit) / 2f, oy = fit == 0f ? 0f : (height - photo.H * fit) * .14f;
            for (int y = 0; y < c.H; y++)
            {
                float v = (y + .5f) / scale, edge = Scorer.Slant * (1f - v / height) * scale, low = Clamp((v / height - .54f) / .46f) * .8f;
                if (fit > 0f) { float foot = Clamp((v / height - .68f) / .2f); low += (.94f - low) * foot * foot * (3f - 2f * foot); }   // name-foot-v1 (PC 12-23): photo packs print the name there, under his number
                for (int x = 0; x < c.W; x++)
                {
                    float cover = Clamp(x + 1f - edge) * (x > c.W / 2 ? Corner(x, y, c.W, c.H, k.Round * scale) : 1f); if (cover <= 0f) continue;
                    float u = (x + .5f) / scale; int ink = Mix(k.Side, k.Side2, Clamp((float)(((u - w / 2) * sx + (v - height / 2) * sy) / run + .5)));
                    if (back != null) { int at = (y * back.W + x) * 4; ink = back.Px[at] << 16 | back.Px[at + 1] << 8 | back.Px[at + 2]; }
                    if (fit > 0f) { var (rgb, a) = Pixel(photo, (u - ox) / fit - .5f, (v - oy) / fit - .5f); ink = Mix(ink, rgb, a); }
                    c.Put(x, y, back != null ? fit > 0f ? Mix(ink, k.Low, low * (.75f + .25f * Clamp((v / height - .68f) / .2f))) : ink : Mix(ink, k.Side2, low), cover);
                }
            }
            if (back != null)
            {   // the slanted border in the theme's line, and its edge on around the field
                int line = k.Wear.Wear switch { "manga" or "snack" or "bill" or "hanji" => k.Ink, var id when CompArt.Of(id) is { } o => o.Rule[0], "depart" => k.Gold, _ => k.Pill }; c.Stroke(Scorer.Slant + 1.5f, 0f, 1.5f, height, 3f, line);
                Edge(c, Scorer.SideX, k.Wear, height, Scorer.W);
            }
            if (!string.IsNullOrEmpty(number) && Can(number)) { c.Lean = .21f; Text(c, number, 900, 44f, w - 20f - Measure(number, 900, 44f, -3f), Line(height - 50f, 46f, 44f), photo.Rgba == null && k.Wear?.Wear is "manga" or "jersey" or "snack" or "bill" or "groovy" or "hanji" or "pure" or "liga" or "sci" or "debut" ? k.Low : photo.Rgba == null && k.Wear?.One != null && Light(k.Side) > .45f ? 0x14161a : 0xffffff, -3f); }
            return c.Done();
        }

        private static (int Rgb, float A) Pixel(Picture p, float x, float y)
        {
            x = Math.Max(0f, Math.Min(p.W - 1f, x)); y = Math.Max(0f, Math.Min(p.H - 1f, y));
            int x0 = (int)x, y0 = (int)y, x1 = Math.Min(p.W - 1, x0 + 1), y1 = Math.Min(p.H - 1, y0 + 1); float fx = x - x0, fy = y - y0, r = 0f, g = 0f, b = 0f, a = 0f;
            void Add(int px, int py, float part) { int i = (py * p.W + px) * 4; float q = p.Rgba[i + 3] * part; r += p.Rgba[i] * q; g += p.Rgba[i + 1] * q; b += p.Rgba[i + 2] * q; a += q; }
            Add(x0, y0, (1f - fx) * (1f - fy)); Add(x1, y0, fx * (1f - fy)); Add(x0, y1, (1f - fx) * fy); Add(x1, y1, fx * fy);
            return a <= 0f ? (0, 0f) : ((int)(r / a + .5f) << 16 | (int)(g / a + .5f) << 8 | (int)(b / a + .5f), a / 255f);
        }

        /// <summary>A ring that fills, as a strip of pictures one under the other: the last one is the whole share.</summary>
        internal const int DialSteps = 16;
        internal static Picture Dial(float scale, int ink, int rest, float share)
        {
            int cell = Math.Max(1, (int)Math.Round(42f * scale)); var c = Canvas.Empty(1f, 1f, 1f); c.W = cell; c.H = cell * DialSteps; c.S = scale; c.Clear = true; c.Px = new byte[c.W * c.H * 4];
            for (int i = 0; i < DialSteps; i++) c.Ring(cell / scale / 2f, (i + .5f) * cell / scale, 21f, 5f, share / 100f * i / (DialSteps - 1), ink, rest);
            return c.Done();
        }
    }
}
