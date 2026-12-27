using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text.Json;

namespace SeasonReview
{
    // goalfx-v1 (jacob 12-22 "goal 애니메이션 여러버전 … 코인샵에서 팔게" + "애니메이션도 다 넣자"): the centre-goal scenes sold in the coin shop.
    // This file is the art half: it reads a pack, paints letters and works out poses. System only, so all of it runs on a worker.
    // live/mod-goalfx.js plays the same packs in the shop preview. A change in the pack format or in Pose() belongs in both.
    // The packs are drawn by dev/goalfx/build.js.
    internal sealed class GoalFxArt
    {
        internal static readonly string[] Ids = { "manga", "arcade", "depart", "najeon", "jersey", "glass", "grass", "block", "pulse", "brush", "alley", "snack", "bill", "groovy",
            "net", "flood", "mosaic", "smoke", "shutter", "chant", "sea",
            "crst", "hanji", "pure", "dlab", "metro", "isle", "nova", "fcut", "term", "duel", "frost", "medal", "debut", "note", "pixel", "knit", "docu", "tifo", "tick",
            "wcup", "kleague", "news", "arena", "gift", "variety", "dragon", "space", "trophy", "marquee", "dancheong", "wave", "stained", "origami", "scratch", "thunder", "blossom", "cake",
            "seri", "liga", "bund", "roar", "road", "facup", "lcup", "copa", "pokal", "coppa", "shield", "sce", "dsc", "sci" };   // comp-sets-v1
        internal const string RowMark = "row-";   // goal-pair-v1: "row-<scene>" holds the scorer and assister cells (dev/goalfx/rows.js); the free plate draws its own
        internal static string Known(string id) => id == null ? null : Array.IndexOf(Ids, id) >= 0 ? id : SeasonOf(id).Length > 0 ? "sea" : null;
        // A season's goal scene is sold as s28 and says 28/29 on its ribbon. All seasons share one pack.
        internal static string SeasonOf(string id) => id is { Length: 3 } && id[0] == 's' && char.IsDigit(id[1]) && char.IsDigit(id[2])
            ? id.Substring(1) + "/" + (((id[1] - '0') * 10 + id[2] - '0' + 1) % 100).ToString("00") : "";

        internal enum Ease : byte { Line, Out, In, Back, Step }
        internal enum Move : byte { In, Out, Kick, Beat, Shake, Fly, Wipe, Drain }
        internal enum Part : byte { Sprite, Word, Number, Crest, Mark, Text, Code }

        internal struct Track
        {
            internal Move Move; internal Ease Ease; internal float At, Stagger, Length, X, Y, R, S, Sx, Sy, G; internal float? O;
        }

        internal struct PoseNow { internal float X, Y, Sx, Sy, R, O, W; }

        internal sealed class Node
        {
            internal Part Part; internal string[] Name; internal Track[] Tracks, Shadow;
            internal float X, Y, W, H, D, Step, TextX, FontSize, Quant, CodeW, CodeH, AltTurn, AltRise, Box, FlapAt, FlapStop;
            internal float CellX, CellW, CellMax, CellH;
            internal int Side = -1, Only = 7;
            internal string Lang; internal bool Whole, Reverse, FromRight, Minute, AlignRight, AlignMid, Flap, Cells;
            internal int[] Ink;
            internal string[] InkName;
        }

        internal struct Layer { internal float Grow, X, Y, Alpha; internal int Steps; internal string[] Ink, Tile, Multiply; internal string[][] Bands; }

        internal sealed class Face
        {
            internal string Latin, Hangul; internal float Gap, HangulGap, Skew, X, Y, W, H, Floor; internal int PixLatin, PixHangul;
            internal Layer[] Ops, Hot, Dim; internal float RollAt, RollLength; internal bool Pop, Flip;
        }

        internal sealed class Sprite { internal int W, H, At, X, Y; internal bool Tinted; }

        // Cells are 130 high. Hole and Text: 0 = scorer, 1 = assister. Text is where the letters begin, X is a sprite's own offset.
        internal sealed class RowSpec { internal float Y, Gap, NumberSkew; internal bool Round; internal float[][] Hole; internal float[] Text; internal string[] Name, Sub, Chip, Number; }

        // One thing on screen. Key names its picture: equal keys are the same pixels.
        internal sealed class Item
        {
            internal Node Node; internal int I, N; internal float X, Y, W, H; internal string Key, Label; internal int Num;   // Num: 1 old figure, 2 new figure
            internal float LabelX, LabelSize, RollBox; internal int LabelInk, Side = -1; internal bool LabelRight, LabelMid;
        }

        internal sealed class Call
        {
            internal int Kind, Home, Away, OldHome, OldAway, Club, Side = 1; internal bool English; internal string Word = "", Head = "", Season = "", Minute = "", HomeName = "", AwayName = ""; internal string[] Marks = Array.Empty<string>(); internal float Sharp = 1f;
            internal BoardArt.Picture Logo; internal string LogoOf;   // comp-mark-v1: stands where our emblem (the sprite em) stands
            internal string Plate; internal Dictionary<string, GoalBarInk.Shape> Parts; internal byte[] Into; internal bool Warm;   // goal-bar-v1: which plate of the competition, its logo in flat parts, memory to paint in, a rehearsal
        }

        internal sealed class Scene
        {
            internal readonly List<Item> Items = new(); internal readonly Dictionary<string, (int W, int H, byte[] Rgba)> Art = new(); internal float Settle; internal Call Call;
            internal GoalBar Bar; internal int BarW, BarH; internal byte[] BarPx;   // goal-bar-v1: one picture that is painted anew for every frame
        }

        internal readonly string Id;
        internal Track[] Stage; internal Node[] Nodes; internal Face Word, Num; internal RowSpec Row;
        private readonly Dictionary<string, Sprite> _sprites = new();
        private readonly Dictionary<string, Font> _fonts = new();
        private string[][] _tint, _clubs = Array.Empty<string[]>(); private byte[] _raw; private int _palette; private float _pad; private string _say;

        private GoalFxArt(string id) { Id = id; }
        internal bool HasMark => IsBar || _sprites.ContainsKey("em");
        internal bool IsBar { get; private set; }
        private float _barY, _barZ;

        // ---- reading ----

        internal static byte[] Resource(string name)
        {
            using var stream = typeof(GoalFxArt).Assembly.GetManifestResourceStream("SeasonReview.infm.goalfx-" + name + ".bin");
            if (stream == null) return null;
            using var copy = new MemoryStream((int)stream.Length);
            stream.CopyTo(copy);
            return copy.ToArray();
        }

        private static byte[] Inflate(byte[] packed)
        {
            using var deflate = new DeflateStream(new MemoryStream(packed), CompressionMode.Decompress);
            using var raw = new MemoryStream(packed.Length * 8);
            deflate.CopyTo(raw);
            return raw.ToArray();
        }

        internal static GoalFxArt Load(string id, Func<string, byte[]> read = null)
        {
            read ??= Resource;
            bool row = id != null && id.StartsWith(RowMark, StringComparison.Ordinal);
            if (!row && Known(id) == null || read(id) is not { } packed) return null;
            var b = Inflate(packed);
            if (b.Length < 8 || b[0] != 'G' || b[1] != 'X' || b[2] != '1') return null;
            int length = b[3] | b[4] << 8 | b[5] << 16, at = 6 + length;
            using var doc = JsonDocument.Parse(new ReadOnlyMemory<byte>(b, 6, length));
            var root = doc.RootElement;
            var art = new GoalFxArt(id) { _raw = b, _pad = Num1(root, "pad"), _say = root.TryGetProperty("say", out var say) ? say.GetString() : null };
            int colours = b[at++] + 1;
            art._palette = at; at += colours * 6;
            foreach (var s in root.GetProperty("sprites").EnumerateArray())
            {
                var one = new Sprite { W = s[1].GetInt32(), H = s[2].GetInt32(), At = at };
                if (row) { one.X = s[3].GetInt32(); one.Y = s[4].GetInt32(); }
                int size = one.W * one.H;
                for (int i = 0; i < size && !one.Tinted; i++) { int p = art._palette + b[at + i] * 6; one.Tinted = b[p + 3] > 0 && (b[p + 4] | b[p + 5]) != 0; }
                at += size;
                art._sprites[s[0].GetString()] = one;
            }
            if (at > b.Length) return null;
            art._tint = root.GetProperty("tint").EnumerateArray().Select(Names).ToArray();
            if (root.TryGetProperty("clubs", out var clubs)) art._clubs = clubs.EnumerateArray().Select(Names).ToArray();
            if (row) art.Row = RowOf(root);
            else
            {
                if (root.TryGetProperty("bar", out var bar)) { art.IsBar = true; art._barY = bar[0].GetSingle(); art._barZ = bar[1].GetSingle(); }
                art.Stage = Tracks(root, "stage");
                art.Word = FaceOf(root.GetProperty("word")); art.Num = FaceOf(root.GetProperty("num"));
                art.Nodes = root.GetProperty("nodes").EnumerateArray().Select(NodeOf).ToArray();
            }
            foreach (var f in root.GetProperty("fonts").EnumerateArray())
            {
                if (read("font-" + f.GetString()) is not { } font) return null;
                art._fonts[f.GetString()] = new Font(Inflate(font));
            }
            return art;
        }

        private static float Num1(JsonElement e, string name, float other = 0f) => e.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.Number ? v.GetSingle() : other;
        private static bool Flag(JsonElement e, string name) => e.TryGetProperty(name, out _);
        private static string[] Names(JsonElement e) => e.ValueKind == JsonValueKind.Array ? e.EnumerateArray().Select(x => x.GetString()).ToArray() : new[] { e.GetString() };
        private static string[] Names(JsonElement e, string name) => e.TryGetProperty(name, out var v) ? Names(v) : null;

        private static Track[] Tracks(JsonElement e, string name)
        {
            if (!e.TryGetProperty(name, out var list)) return Array.Empty<Track>();
            return list.EnumerateArray().Select(k =>
            {
                var t = new Track
                {
                    Move = k[0].GetString() switch { "out" => Move.Out, "kick" => Move.Kick, "beat" => Move.Beat, "shake" => Move.Shake, "fly" => Move.Fly, "wipe" => Move.Wipe, "drain" => Move.Drain, _ => Move.In },
                    At = k[1].GetSingle(), Stagger = k[2].GetSingle(), Length = k[3].GetSingle(),
                    Ease = k[4].ValueKind != JsonValueKind.String ? Ease.Line : k[4].GetString() switch { "o" => Ease.Out, "i" => Ease.In, "b" => Ease.Back, "q" => Ease.Step, _ => Ease.Line }
                };
                if (k.GetArrayLength() < 6) return t;
                var v = k[5];
                t.X = Num1(v, "x"); t.Y = Num1(v, "y"); t.R = Num1(v, "r"); t.S = Num1(v, "s"); t.Sx = Num1(v, "sx"); t.Sy = Num1(v, "sy"); t.G = Num1(v, "g");
                if (v.TryGetProperty("o", out var o)) t.O = o.GetSingle();
                return t;
            }).ToArray();
        }

        private static Layer[] Layers(JsonElement e, string name)
        {
            if (!e.TryGetProperty(name, out var list)) return null;
            return list.EnumerateArray().Select(op =>
            {
                int n = op.GetArrayLength();
                var l = new Layer { Grow = op[0].GetSingle(), X = op[1].GetSingle(), Y = op[2].GetSingle(), Alpha = n > 4 ? op[4].GetSingle() : 1f, Steps = n > 5 ? op[5].GetInt32() : 0 };
                var ink = op[3];
                if (ink.ValueKind != JsonValueKind.Object) l.Ink = Names(ink);
                else if (ink.TryGetProperty("t", out var tile)) { l.Tile = Names(tile); l.Multiply = Names(ink, "m"); }
                else l.Bands = ink.GetProperty("g").EnumerateArray().Select(Names).ToArray();
                return l;
            }).ToArray();
        }

        private static Face FaceOf(JsonElement e)
        {
            var f = new Face
            {
                Latin = e.GetProperty("fl").GetString(), Hangul = e.GetProperty("fh").GetString(), Gap = Num1(e, "gap"), HangulGap = Num1(e, "gh"), Skew = Num1(e, "skew"),
                X = Num1(e, "x"), Y = Num1(e, "y"), W = Num1(e, "w", 92f), H = Num1(e, "h"), Floor = Num1(e, "floor"),
                Ops = Layers(e, "ops"), Hot = Layers(e, "hot"), Dim = Layers(e, "dim"), Pop = Flag(e, "pop"), Flip = Flag(e, "flip")
            };
            if (e.TryGetProperty("pix", out var pix))
            {
                if (pix.ValueKind == JsonValueKind.Array) { f.PixLatin = pix[0].GetInt32(); f.PixHangul = pix[1].GetInt32(); }
                else f.PixLatin = f.PixHangul = pix.GetInt32();
            }
            if (e.TryGetProperty("roll", out var roll)) { f.RollAt = roll[0].GetSingle(); f.RollLength = roll[1].GetSingle(); }
            return f;
        }

        private static Node NodeOf(JsonElement e)
        {
            var n = new Node
            {
                Part = e.GetProperty("k").GetString() switch { "word" => Part.Word, "num" => Part.Number, "crest" => Part.Crest, "mark" => Part.Mark, "text" => Part.Text, "code" => Part.Code, _ => Part.Sprite },
                Name = Names(e, "n"), Tracks = Tracks(e, "tr"), Shadow = Flag(e, "shadow") ? Tracks(e, "shadow") : null,
                X = Num1(e, "x"), Y = Num1(e, "y"), D = Num1(e, "d"), Step = Num1(e, "step"), TextX = Num1(e, "tx"), FontSize = Num1(e, "fs"), Quant = Num1(e, "q"), CodeW = Num1(e, "w"), CodeH = Num1(e, "h"), Box = Num1(e, "box"),
                Side = (int)Num1(e, "side", -1f), Whole = Flag(e, "whole"), Lang = e.TryGetProperty("lang", out var lang) ? lang.GetString() : null, Reverse = Flag(e, "rev"), FromRight = Flag(e, "wr"), Minute = Flag(e, "min"), InkName = Names(e, "c"),
                AlignRight = e.TryGetProperty("al", out var al) && al.GetString() == "right", AlignMid = al.ValueKind == JsonValueKind.String && al.GetString() == "center"
            };
            if (e.TryGetProperty("only", out var only)) { n.Only = 0; foreach (var k in only.EnumerateArray()) n.Only |= 1 << k.GetInt32(); }
            if (e.TryGetProperty("alt", out var alt)) { n.AltTurn = alt[0].GetSingle(); n.AltRise = alt[1].GetSingle(); }
            if (e.TryGetProperty("flap", out var flap)) { n.Flap = true; n.FlapAt = flap[0].GetSingle(); n.FlapStop = flap[1].GetSingle(); }
            if (e.TryGetProperty("cells", out var c)) { n.Cells = true; n.CellX = Num1(c, "x"); n.CellW = Num1(c, "w"); n.CellMax = Num1(c, "max"); n.CellH = Num1(c, "h"); }
            return n;
        }

        // ---- motion ----

        private static float Clamp(float x) => x < 0f ? 0f : x > 1f ? 1f : x;
        internal static float Curve(Ease e, float p)
        {
            switch (e)
            {
                case Ease.Out: p = 1f - p; return 1f - p * p * p;
                case Ease.In: return p * p * p;
                case Ease.Back: p -= 1f; return 1f + 2.7f * p * p * p + 1.7f * p * p;
                case Ease.Step: return p < 1f ? MathF.Floor(p * 8f) / 8f : 1f;
                default: return p;
            }
        }

        private static float Spread(in Track k, int n) => n > 5 ? k.Stagger * 4f / (n - 1) : k.Stagger;   // a long word arrives as fast as a five letter one

        internal static PoseNow Pose(Track[] tracks, Node node, int i, int n, float t)
        {
            var r = new PoseNow { Sx = 1f, Sy = 1f, O = 1f, W = 1f };
            if (node != null)
            {
                r.R = (i % 2 == 1 ? 1f : -1f) * node.AltTurn; r.Y = (i % 2 == 1 ? 1f : -1f) * node.AltRise;
                if (node.Quant > 0f) t = MathF.Floor(t * node.Quant + 1e-4f) / node.Quant;
            }
            for (int a = 0; a < tracks.Length; a++)
            {
                ref readonly var k = ref tracks[a];
                float at = k.At + Spread(k, n) * i, m;
                if (k.Move == Move.Fly)
                {
                    m = t - at;
                    if (m <= 0f) continue;
                    r.X += k.X * m; r.Y += k.Y * m + k.G * m * m; r.R += k.R * m; r.O *= Clamp((k.Length - m) / (k.Length * .3f));
                    continue;
                }
                float p = Clamp((t - at) / k.Length);
                bool on = p > 0f && p < 1f;
                switch (k.Move)
                {
                    case Move.Kick: m = on ? MathF.Sin(p * MathF.PI) * (1f - p) : 0f; break;
                    case Move.Beat: m = on ? MathF.Sin(p * MathF.PI) : 0f; break;
                    case Move.Shake: m = on ? MathF.Sin(p * 27f) * (1f - p) : 0f; break;
                    case Move.Wipe: r.W = Math.Min(r.W, Curve(k.Ease, p)); if (p <= 0f) r.O = 0f; continue;
                    case Move.Drain: r.W = Math.Min(r.W, 1f - Curve(k.Ease, p)); continue;
                    case Move.Out: m = Curve(k.Ease, p); if (k.O is { } gone) r.O *= 1f - m * (1f - gone); break;
                    default: m = 1f - Curve(k.Ease, p); if (p <= 0f) r.O = 0f; else if (k.O is { } from) r.O *= 1f - (1f - from) * (1f - Clamp(p * 2f)); break;
                }
                if (m == 0f) continue;
                r.X += k.X * m; r.Y += k.Y * m; r.R += k.R * m;
                r.Sx *= (1f + k.S * m) * (1f + k.Sx * m); r.Sy *= (1f + k.S * m) * (1f + k.Sy * m);
            }
            return r;
        }

        private static float Last(Track[] tracks, int i, int n, float end)
        {
            for (int a = 0; a < tracks.Length; a++) end = Math.Max(end, tracks[a].At + Spread(tracks[a], n) * i + tracks[a].Length);
            return end;
        }

        // ---- colour ----

        private static int Hex(string s) => Convert.ToInt32(s.Substring(1), 16);
        internal static int Shade(int rgb, float k) => (int)(((rgb >> 16) & 255) * k) << 16 | (int)(((rgb >> 8) & 255) * k) << 8 | (int)((rgb & 255) * k);
        private static int InkOf(string s, int c, int d) => s == "C" ? c : s == "D" ? d : Hex(s);
        private static string At(string[] list, int kind) => list == null ? null : list.Length > 1 ? list[kind] : list[0];
        private (int C, int D) Tint(int kind, int club)
        {
            int One(string s) => s == "C" ? club : s == "D" ? Shade(club, .76f) : s == "E" ? Shade(club, .46f) : Hex(s);
            return (One(_tint[kind][0]), One(_tint[kind][1]));
        }

        private byte[] SpritePixels(Sprite s, int c, int d, bool flip)
        {
            var map = new uint[256];
            for (int i = 0; i < 256 && _palette + i * 6 + 5 < _raw.Length; i++)
            {
                int p = _palette + i * 6;
                uint One(int k, int sh) => (uint)Math.Min(255, _raw[p + k] + (((c >> sh) & 255) * _raw[p + 4] + ((d >> sh) & 255) * _raw[p + 5] + 127) / 255);
                map[i] = _raw[p + 3] == 0 ? 0u : One(0, 16) | One(1, 8) << 8 | One(2, 0) << 16 | (uint)_raw[p + 3] << 24;
            }
            var rgba = new byte[s.W * s.H * 4];
            for (int y = 0; y < s.H; y++)
            {
                int to = (flip ? s.H - 1 - y : y) * s.W * 4, from = s.At + y * s.W;
                for (int x = 0; x < s.W; x++, to += 4)
                {
                    uint v = map[_raw[from + x]];
                    if (v == 0) continue;
                    rgba[to] = (byte)v; rgba[to + 1] = (byte)(v >> 8); rgba[to + 2] = (byte)(v >> 16); rgba[to + 3] = (byte)(v >> 24);
                }
            }
            return rgba;
        }

        // ---- letters ----

        private struct Glyph { internal int Em, Adv, Ox, Top, W, H, At; }

        private sealed class Font
        {
            private readonly byte[] _b; internal readonly Dictionary<char, Glyph> Map = new();
            internal Font(byte[] b)
            {
                _b = b;
                int n = b[3] | b[4] << 8, at = 5 + n * 13;
                int S16(int i) => (short)(b[i] | b[i + 1] << 8);
                for (int i = 0; i < n; i++)
                {
                    int p = 5 + i * 13;
                    var g = new Glyph { Em = b[p + 2], Adv = S16(p + 3), Ox = S16(p + 5), Top = S16(p + 7), W = S16(p + 9), H = S16(p + 11), At = at };
                    at += (g.W * g.H + 1) / 2;
                    Map[(char)(b[p] | b[p + 1] << 8)] = g;
                }
            }
            private float At(in Glyph g, int x, int y)
            {
                if (x < 0 || y < 0 || x >= g.W || y >= g.H) return 0f;
                int i = y * g.W + x, v = _b[g.At + (i >> 1)];
                return ((i & 1) == 0 ? v >> 4 : v & 15) / 15f;
            }
            internal GoalBarInk.Shape Shape(in Glyph g)
            {
                var a = new byte[g.W * g.H];
                for (int i = 0; i < a.Length; i++) { int v = _b[g.At + (i >> 1)]; a[i] = (byte)(((i & 1) == 0 ? v >> 4 : v & 15) * 17); }
                return new GoalBarInk.Shape(g.W, g.H, a);
            }
            internal float Sample(in Glyph g, float x, float y)
            {
                int x0 = (int)MathF.Floor(x), y0 = (int)MathF.Floor(y);
                float fx = x - x0, fy = y - y0;
                return (At(g, x0, y0) * (1f - fx) + At(g, x0 + 1, y0) * fx) * (1f - fy) + (At(g, x0, y0 + 1) * (1f - fx) + At(g, x0 + 1, y0 + 1) * fx) * fy;
            }
        }

        // goal-bar-v1: one letter as a shape the bar can turn and scale, in parts of an em. Made once.
        private readonly Dictionary<(string, char), GoalBar.Glyph?> _barLetters = new();
        internal GoalBar.Glyph? BarLetter(string face, char c)
        {
            if (_barLetters.TryGetValue((face, c), out var made)) return made;
            if (_fonts.TryGetValue(face, out var font) && font.Map.TryGetValue(c, out var g))
            {
                float e = g.Em; made = new GoalBar.Glyph(font.Shape(g), g.Adv / e, g.Ox / e, g.Top / e, g.W / e, g.H / e);
            }
            return _barLetters[(face, c)] = made;
        }

        private sealed class Letter { internal Font Font; internal Glyph G; internal float X, Top, W, H, X0, X1; }
        private sealed class Line { internal float S, W, H, Left, Up, Low; internal Letter[] List; }

        private static bool IsHangul(char c) => c > 0x1100;
        internal bool Has(string word) => word is { Length: > 0 and <= 16 } && word.All(c => c == ' ' || _fonts[IsHangul(c) ? Word.Hangul : Word.Latin].Map.ContainsKey(c));

        private Line Measure(Face face, string text, float gap, float maxW, float maxH)
        {
            var list = new Letter[text.Length];
            float x = 0f, up = 0f, low = 0f, right = 0f, left = float.NaN;
            for (int i = 0; i < text.Length; i++)
            {
                if (!_fonts.TryGetValue(IsHangul(text[i]) ? face.Hangul : face.Latin, out var font) || !font.Map.TryGetValue(text[i], out var g)) { x += .3f; continue; }
                float e = g.Em;
                var l = list[i] = new Letter { Font = font, G = g, X = x + g.Ox / e, Top = g.Top / e, W = g.W / e, H = g.H / e };
                l.X0 = l.X - face.Skew * Math.Max(0f, l.H - l.Top); l.X1 = l.X + l.W + face.Skew * Math.Max(0f, l.Top);
                if (float.IsNaN(left)) left = l.X0;
                right = Math.Max(right, l.X1); up = Math.Max(up, l.Top); low = Math.Max(low, l.H - l.Top);
                x += g.Adv / e + gap;
            }
            if (float.IsNaN(left)) return null;
            float s = Math.Min(maxW / (right - left), maxH / (up + low));
            return new Line { S = s, W = (right - left) * s, H = (up + low) * s, Left = left, Up = up, Low = low, List = list };
        }

        // Squared distance to the nearest inked pixel (exact, two one-dimensional passes).
        private static float[] Distance(float[] a, int w, int h)
        {
            const float Far = 1e9f;
            int n = Math.Max(w, h);
            var d = new float[w * h]; var v = new int[n]; var z = new float[n + 1]; var f = new float[n];
            for (int i = 0; i < d.Length; i++) d[i] = a[i] > .5f ? 0f : Far;
            void Pass(int o, int step, int m)
            {
                int k = 0;
                for (int q = 0; q < m; q++) f[q] = d[o + q * step];
                v[0] = 0; z[0] = -Far; z[1] = Far;
                for (int q = 1; q < m; q++)
                {
                    float s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
                    while (k > 0 && s <= z[k]) { k--; s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
                    k++; v[k] = q; z[k] = s; z[k + 1] = Far;
                }
                k = 0;
                for (int q = 0; q < m; q++) { while (z[k + 1] < q) k++; int off = q - v[k]; d[o + q * step] = off * off + f[v[k]]; }
            }
            for (int x = 0; x < w; x++) Pass(x, w, h);
            for (int y = 0; y < h; y++) Pass(y * w, 1, w);
            return d;
        }

        private (int W, int H, byte[] Rgba, float X, float Uw, float Uh)? Paint(Layer[] ops, Line line, int from, int to, int kind, int c, int d, float q, float skew, int pix, bool flip)
        {
            float l0 = float.MaxValue, l1 = float.MinValue;
            for (int i = from; i < to; i++) if (line.List[i] is { } l) { l0 = Math.Min(l0, l.X0); l1 = Math.Max(l1, l.X1); }
            if (l1 < l0) return null;
            float scale = line.S * q, pad = _pad * q, basey = pad + line.Up * scale;
            int w = (int)MathF.Ceiling((l1 - l0) * scale + pad * 2f) + 1, h = (int)MathF.Ceiling(line.H * q + pad * 2f) + 1;
            var a = new float[w * h];
            for (int i = from; i < to; i++)
            {
                if (line.List[i] is not { } l) continue;
                float gs = scale / l.G.Em;
                for (int y = Math.Max(0, (int)MathF.Floor(basey - l.Top * scale) - 1); y < Math.Min(h, basey + (l.H - l.Top) * scale + 2f); y++)
                {
                    float yy = y + .5f, off = pad + (l.X - l0) * scale + skew * (basey - yy);
                    for (int x = Math.Max(0, (int)MathF.Floor(off) - 1); x < Math.Min(w, off + l.W * scale + 2f); x++)
                    {
                        float v = l.Font.Sample(l.G, (x + .5f - off) / gs - .5f, (yy - basey + l.Top * scale) / gs - .5f);
                        v = Clamp((v - .5f) * Math.Max(1f, .8f + .6f * gs) + .5f);   // enlarged edges stay crisp
                        if (v > a[y * w + x]) a[y * w + x] = v;
                    }
                }
            }
            if (pix > 0)   // big square pixels
            {
                float cell = line.H * q / pix;
                var b = new float[w * h];
                for (int y = 0; y < h; y++)
                    for (int x = 0; x < w; x++)
                    {
                        int px = (int)MathF.Floor(pad + (MathF.Floor((x - pad) / cell) + .5f) * cell + .5f), py = (int)MathF.Floor(pad + (MathF.Floor((y - pad) / cell) + .5f) * cell + .5f);
                        if (px >= 0 && py >= 0 && px < w && py < h) b[y * w + x] = a[py * w + px] > .45f ? 1f : 0f;
                    }
                a = b;
            }
            var ink = new float[w * h * 4];
            float[] dist = null;
            float Grown(int x, int y, float grow)
            {
                if (x < 0 || y < 0 || x >= w || y >= h) return 0f;
                int i = y * w + x;
                return grow <= 0f ? a[i] : Math.Max(a[i], Clamp(grow * q + .5f - MathF.Sqrt(dist[i])));
            }
            foreach (var op in ops)
            {
                if (op.Grow > 0f) dist ??= Distance(a, w, h);
                Sprite tile = null; byte[] tilePx = null;
                int flat = 0, mul = 0xffffff; int[] bands = null;
                if (op.Tile != null) { tile = _sprites[At(op.Tile, kind)]; tilePx = SpritePixels(tile, c, d, false); if (op.Multiply != null) mul = InkOf(At(op.Multiply, kind), c, d); }
                else if (op.Bands != null) bands = op.Bands.Select(s => InkOf(At(s, kind), c, d)).ToArray();
                else flat = InkOf(At(op.Ink, kind), c, d);
                int dx = (int)MathF.Round(op.X * q), dy = (int)MathF.Round(op.Y * q);
                for (int y = 0; y < h; y++)
                    for (int x = 0; x < w; x++)
                    {
                        float cover = op.Steps > 0 ? 0f : Grown(x - dx, y - dy, op.Grow);
                        for (int k = 1; k <= op.Steps && cover < 1f; k++)
                            cover = Math.Max(cover, Grown(x - (int)MathF.Round(op.X * q * k / op.Steps), y - (int)MathF.Round(op.Y * q * k / op.Steps), op.Grow));
                        if (cover <= 0f) continue;
                        int rgb = flat; cover *= op.Alpha;
                        if (bands != null) { float v = (y - pad) / (line.H * q); rgb = bands[v < .36f ? 0 : v < .68f ? 1 : 2]; }
                        if (tile != null)
                        {
                            int j = ((int)(y / q) % tile.H * tile.W + (int)(x / q) % tile.W) * 4;
                            cover *= tilePx[j + 3] / 255f;
                            rgb = tilePx[j] * ((mul >> 16) & 255) / 255 << 16 | tilePx[j + 1] * ((mul >> 8) & 255) / 255 << 8 | tilePx[j + 2] * (mul & 255) / 255;
                        }
                        int o = (y * w + x) * 4;
                        float was = ink[o + 3], sum = cover + was * (1f - cover);
                        if (sum <= 0f) continue;
                        for (int k = 0; k < 3; k++) ink[o + k] = (((rgb >> (16 - 8 * k)) & 255) * cover + ink[o + k] * was * (1f - cover)) / sum;
                        ink[o + 3] = sum;
                    }
            }
            var rgba = new byte[w * h * 4];
            for (int y = 0; y < h; y++)
                for (int x = 0; x < w; x++)
                {
                    int s = (y * w + x) * 4, o = ((flip ? h - 1 - y : y) * w + x) * 4;
                    if (ink[s + 3] <= 0f) continue;
                    for (int k = 0; k < 3; k++) rgba[o + k] = (byte)Math.Min(255f, ink[s + k] + .5f);
                    rgba[o + 3] = (byte)Math.Min(255f, ink[s + 3] * 255f + .5f);
                }
            return (w, h, rgba, (l0 - line.Left) * line.S - _pad, w / q, h / q);
        }

        // ---- the scorer and the assister ----

        private static RowSpec RowOf(JsonElement e)
        {
            float[] Floats(JsonElement list) => list.EnumerateArray().Select(v => v.GetSingle()).ToArray();
            var ink = e.GetProperty("ink"); var no = e.GetProperty("no");
            return new RowSpec
            {
                Y = Num1(e, "y"), Gap = Num1(e, "gap"), Round = Num1(e, "round") > 0f, Hole = e.GetProperty("hole").EnumerateArray().Select(Floats).ToArray(), Text = Floats(e.GetProperty("text")),
                Name = Names(ink, "name"), Sub = Names(ink, "sub"), Chip = Names(ink, "chip"), Number = new[] { no.GetProperty("ink").GetString(), no.GetProperty("fl").GetString() }, NumberSkew = Num1(no, "skew")
            };
        }

        internal int RowInk(string name, int kind, int club) { var (c, d) = Tint(kind, club); return InkOf(name, c, d); }

        // cell: 0 scorer, 1 assister, 2 the shirt of a player without a photo. A calm scene may have its own plates.
        internal (int W, int H, float X, float Y, byte[] Rgba) RowPlate(int cell, int kind, int club, bool flip)
        {
            string name = cell == 2 ? "shirt" : cell == 1 ? "h" : "m";
            if (kind == 2 && _sprites.ContainsKey(name + "c")) name += "c";
            var s = _sprites[name]; var (c, d) = Tint(kind, club);
            return (s.W, s.H, s.X, s.Y, SpritePixels(s, c, d, flip));
        }

        internal (float X, float Y, float W, float H) RowPlate(int cell, int kind)
        {
            string name = cell == 1 ? "h" : "m";
            var s = kind == 2 && _sprites.TryGetValue(name + "c", out var calm) ? calm : _sprites[name];
            return (s.X, s.Y, s.W, s.H);
        }

        // The shirt number in the scene's own figures, `tall` units high.
        internal (int W, int H, byte[] Rgba, float Uw, float Uh)? RowNumber(string text, float tall, int kind, int club, float sharp, bool flip)
        {
            var face = new Face { Latin = Row.Number[1], Hangul = Row.Number[1], Skew = Row.NumberSkew };
            if (Measure(face, text, 0f, 200f, tall) is not { } line) return null;
            var (c, d) = Tint(kind, club);
            var made = Paint(new[] { new Layer { Ink = new[] { Row.Number[0] }, Alpha = 1f } }, line, 0, text.Length, kind, c, d, sharp, face.Skew, 0, flip);
            return made is { } a ? (a.W, a.H, a.Rgba, a.Uw, a.Uh) : null;
        }

        // ---- the scene ----

        // `have` = pictures already on the graphics card: they are named, not painted again.
        // club-goal-v1: a pack may hold clubs, [code, drawing, how the name begins, ...]: the code stands by the crest, the drawing for the O of GOAL!. Same as clubOf() in mod-goalfx.js.
        internal (string Code, string Art) Club(string name)
        {
            string k = new((name ?? "").ToLowerInvariant().Where(c => c is >= 'a' and <= 'z' or >= '\uac00' and <= '\ud7a3').ToArray());
            if (k.Length == 0) return ("", "");
            foreach (var c in _clubs) for (int i = 2; i < c.Length; i++) if (k.StartsWith(c[i], StringComparison.Ordinal)) return (c[0], c[1]);
            if (k.Length < 3 || k[0] > 'z' || k[1] > 'z' || k[2] > 'z') return ("", "");
            foreach (var start in new[] { "afc", "fc" }) if (k.Length >= start.Length + 3 && k.StartsWith(start, StringComparison.Ordinal)) { k = k.Substring(start.Length); break; }
            return (k.Substring(0, 3).ToUpperInvariant(), "");
        }

        // goal-bar-v1: the bar is one box with one picture, the two crests lie over it. The bar's foot (_barY) stands just over the scorer's row.
        private GoalBarInk.Shape _ownMark;
        private Scene BuildBar(Call call, bool flip)
        {
            if (_ownMark == null && _sprites.TryGetValue("em", out var em)) _ownMark = ShapeOf(new BoardArt.Picture { W = em.W, H = em.H, Rgba = SpritePixels(em, 0, 0, false) });
            var bar = new GoalBar(Id, call.Plate)
            {
                Letters = BarLetter, Word = call.Word == "GOAL!" ? "GOAL" : call.Word, Home = call.Home, Away = call.Away, OldHome = call.OldHome, OldAway = call.OldAway, Marks = call.Marks,
                Logo = call.Parts, Whole = call.Parts != null ? null : call.Logo.Rgba != null ? ShapeOf(call.Logo) : _ownMark
            };
            float w = bar.Width * _barZ, h = bar.Height * _barZ, x = 640f - w / 2f, y = _barY - h, q = Math.Min(call.Sharp, 1240f / w);
            var scene = new Scene { Call = call, Bar = bar, Settle = bar.Settle, BarW = (int)MathF.Round(w * q), BarH = (int)MathF.Round(h * q) };
            int size = scene.BarW * scene.BarH * 4; scene.BarPx = call.Into?.Length == size ? call.Into : new byte[size];
            if (call.Warm) for (float t = .1f; t < 4.5f; t += .3f) bar.Paint(scene.BarPx, scene.BarW, scene.BarH, t, flip);   // the machine learns the work before the first goal
            bar.Paint(scene.BarPx, scene.BarW, scene.BarH, bar.Clock(0f, 9f), flip);
            var still = new Node { Tracks = Array.Empty<Track>() }; scene.Items.Add(new Item { Node = still, N = 1, X = x, Y = y, W = w, H = h, Key = "bar" });
            for (int side = 0; side < 2; side++)
            {
                var c = bar.CrestAt(side, 3.5f);
                scene.Items.Add(new Item { Node = new Node { Part = Part.Crest, Tracks = Array.Empty<Track>() }, N = 1, Side = side, X = x + (c.X - c.D / 2f) * _barZ, Y = y + (c.Y - c.D / 2f) * _barZ, W = c.D * _barZ, H = c.D * _barZ });
            }
            return scene;
        }
        internal static GoalBarInk.Shape ShapeOf(BoardArt.Picture p)
        {
            var a = new byte[p.W * p.H]; var c = new byte[a.Length * 3];
            for (int i = 0; i < a.Length; i++) { a[i] = p.Rgba[i * 4 + 3]; c[i * 3] = p.Rgba[i * 4]; c[i * 3 + 1] = p.Rgba[i * 4 + 1]; c[i * 3 + 2] = p.Rgba[i * 4 + 2]; }
            return new GoalBarInk.Shape(p.W, p.H, a, c);
        }
        /// <summary>A crest at the time of the picture that is on screen: how far from its place, how large, how clear.</summary>
        internal (float X, float Y, float S, float O) BarCrest(Scene scene, Item e, float at)
        {
            var now = scene.Bar.CrestAt(e.Side, at); var rest = scene.Items[0];
            return (rest.X + now.X * _barZ - e.X - e.W / 2f, rest.Y + now.Y * _barZ - e.Y - e.H / 2f, now.D * _barZ / Math.Max(1f, e.W), now.O);
        }

        internal Scene Build(Call call, ISet<string> have, bool flip)
        {
            if (IsBar) return BuildBar(call, flip);
            var scene = new Scene { Call = call };
            var (c, d) = Tint(call.Kind, call.Club);
            string tint = "#" + c.ToString("x6") + d.ToString("x6"), look = tint + "/" + call.Kind + "/" + call.Sharp.ToString("0.00", System.Globalization.CultureInfo.InvariantCulture);
            int hot = call.Home != call.OldHome ? 0 : call.Away != call.OldAway ? 1 : call.Side, kind = call.Kind;   // var-crest-v1: during a VAR check no score moves, the scorers' side tells the crest
            float q = call.Sharp;
            var word = Word;
            string said = call.Word == "GOAL!" && _say != null ? _say : call.Word;   // comp-look-v1: GOL and TOR where that is what they shout
            bool hangul = said.Length > 1 && IsHangul(said[^2]);
            float gap = hangul ? word.HangulGap : word.Gap, tall = word.H * (kind == 2 ? .8f : 1f);
            var line = Measure(word, said, gap, word.W, tall);

            string Art(string name)
            {
                var s = _sprites[name];
                string key = s.Tinted ? name + tint : name;
                if (!have.Contains(key) && !scene.Art.ContainsKey(key)) scene.Art[key] = (s.W, s.H, SpritePixels(s, c, d, flip));
                return key;
            }
            Item Put(Node node, int i, int n, float x, float y, float w, float h, string key)
            {
                var item = new Item { Node = node, I = i, N = n, X = x, Y = y, W = w, H = h, Key = key };
                scene.Items.Add(item);
                return item;
            }
            void PutWord(Node node, int i, int n, int from, int to, string key, Func<float, float, (float X, float Y)> where)
            {
                if (Paint(word.Ops, line, from, to, kind, c, d, q, word.Skew, hangul ? word.PixHangul : word.PixLatin, flip) is not { } a) return;
                scene.Art[key] = (a.W, a.H, a.Rgba);
                var (x, y) = where(a.X, a.Uw);
                Put(node, i, n, x, y, a.Uw, a.Uh, key);
            }

            foreach (var node in Nodes)
            {
                if ((node.Only & 1 << kind) == 0 || node.Lang != null && node.Lang != (call.English ? "en" : "ko")) continue;
                switch (node.Part)
                {
                    case Part.Sprite:
                    {
                        string name = node.Side >= 0 ? node.Name[node.Side == hot ? 0 : 1] : At(node.Name, kind);
                        if (name == "em" && call.Logo.Rgba != null)
                        {
                            var place = _sprites[name]; int size = Math.Max(place.W, place.H); string key = "em@" + call.LogoOf;
                            if (!have.Contains(key)) scene.Art[key] = (size * 2, size * 2, BoardArt.Fit(call.Logo, size * 2, size * 2, flip));
                            Put(node, 0, 1, node.X + (place.W - size) / 2f, node.Y + (place.H - size) / 2f, size, size, key);
                            break;
                        }
                        if (!string.IsNullOrEmpty(name)) Put(node, 0, 1, node.X, node.Y, _sprites[name].W, _sprites[name].H, Art(name));
                        break;
                    }
                    case Part.Code:
                    {
                        string code = Club(hot == 0 ? call.HomeName : call.AwayName).Code, name = At(node.Name, kind);
                        if (Has(code) && Measure(word, code, word.Gap, node.CodeW, node.CodeH) is { } tag && Paint(word.Ops, tag, 0, code.Length, kind, c, d, q, word.Skew, word.PixLatin, flip) is { } a)
                        {
                            string key = "c" + look + code;
                            scene.Art[key] = (a.W, a.H, a.Rgba);
                            Put(node, 0, 1, node.X + (node.CodeW - a.Uw) / 2f, node.Y - a.Uh / 2f, a.Uw, a.Uh, key);
                        }
                        else Put(node, 0, 1, node.X + (node.CodeW - _sprites[name].W) / 2f, node.Y - _sprites[name].H / 2f, _sprites[name].W, _sprites[name].H, Art(name));
                        break;
                    }
                    case Part.Word:
                    {
                        if (line == null) break;
                        int n = said.Length;
                        if (node.Cells)
                        {
                            float cw = Math.Min(node.CellMax, (node.CellW - 8f * (n - 1)) / n), x0 = node.CellX + (node.CellW - (cw + 8f) * n + 8f) / 2f;
                            var box = new Node { Tracks = Array.Empty<Track>() };
                            for (int i = 0; i < n; i++) Put(box, i, n, x0 + i * (cw + 8f), node.Y - node.CellH / 2f, cw, node.CellH, Art("cell"));
                            float s = Measure(word, said, gap, 1e6f, tall).S;
                            foreach (var l in line.List) if (l != null) s = Math.Min(s, Math.Min((cw - 12f) / (l.X1 - l.X0), tall / l.H));
                            line.S = s; line.H = (line.Up + line.Low) * s;
                            for (int i = 0; i < n; i++)
                            {
                                float mid = x0 + i * (cw + 8f) + cw / 2f;
                                PutWord(node, i, n, i, i + 1, "w" + i + look + said, (_, uw) => (mid - uw / 2f, node.Y - line.H / 2f - _pad));
                            }
                            break;
                        }
                        float px = word.X + (word.W - line.W) / 2f, py = word.Floor > 0f ? word.Floor - line.H : word.Y - line.H / 2f;
                        if (node.Whole) { PutWord(node, 0, 1, 0, n, "w" + look + said, (x, _) => (px + x, py - _pad)); break; }
                        if (node.Shadow != null)
                        {
                            var under = new Node { Tracks = node.Shadow };
                            for (int i = 0; i < n; i++) if (line.List[i] is { } l) Put(under, i, n, px + (l.X0 - line.Left) * line.S, word.Floor - 9f, (l.X1 - l.X0) * line.S + 24f, 30f, Art("shadow"));
                        }
                        for (int k = 0; k < n; k++)
                        {
                            int i = node.Reverse ? n - 1 - k : k;
                            if (_clubs.Length > 0 && i == 1 && call.Word == "GOAL!" && line.List[1] is { } o)
                            {
                                string pic = "m-" + (Club(hot == 0 ? call.HomeName : call.AwayName).Art is { Length: > 0 } own ? own : "ball");
                                var s = _sprites[pic]; float z = line.H * .95f / Math.Max(s.W, s.H);
                                Put(node, 1, n, px + ((o.X0 + o.X1) / 2f - line.Left) * line.S - s.W * z / 2f, py + (line.H - s.H * z) / 2f, s.W * z, s.H * z, Art(pic));
                                continue;
                            }
                            if (line.List[i] != null) PutWord(node, i, n, i, i + 1, "w" + i + look + said, (x, _) => (px + x, py - _pad));
                        }
                        break;
                    }
                    case Part.Number:
                    {
                        int to = node.Side == 0 ? call.Home : call.Away, was = node.Side == 0 ? call.OldHome : call.OldAway;
                        bool on = to != was;
                        for (int j = on ? 0 : 1; j < 2; j++)
                        {
                            string text = (j == 0 ? was : to).ToString(System.Globalization.CultureInfo.InvariantCulture);
                            var cap = Measure(Num, "0", 0f, 1e6f, Num.H); var l = Measure(Num, text, 0f, Num.W, 1e6f);
                            l.S = Math.Min(l.S, cap.S); l.Up = Math.Max(l.Up, cap.Up); l.Low = cap.Low; l.H = (l.Up + l.Low) * l.S;
                            string key = "n" + text + (on ? "+" : "-") + look;
                            if (Paint(on ? Num.Hot : Num.Dim, l, 0, text.Length, kind, c, d, q, Num.Skew, Num.PixLatin, flip) is not { } a) continue;
                            scene.Art[key] = (a.W, a.H, a.Rgba);
                            var item = Put(node, 0, 1, node.X - a.Uw / 2f, node.Y - a.Uh / 2f, a.Uw, a.Uh, key);
                            item.Num = on ? j + 1 : 0; item.RollBox = node.Box > 0f ? node.Box : Num.H * 1.15f;
                        }
                        break;
                    }
                    case Part.Crest: Put(node, 0, 1, node.X - node.D / 2f, node.Y - node.D / 2f, node.D, node.D, null).Side = node.Side == 2 ? hot : node.Side; break;   // 2 = the side that has scored
                    case Part.Mark:
                    {
                        string name = At(node.Name, kind);
                        int skip = Math.Max(0, call.Marks.Length - 3);
                        for (int i = 0; i + skip < call.Marks.Length; i++)
                        {
                            var item = Put(node, i, 3, node.X + i * node.Step, node.Y, _sprites[name].W, _sprites[name].H, Art(name));
                            item.Label = call.Marks[i + skip].TrimEnd('′', '\'') + "′"; item.LabelX = node.TextX;
                            item.LabelSize = node.FontSize * (item.Label.Length > 5 ? .62f : item.Label.Length > 4 ? .74f : 1f); item.LabelInk = InkOf(At(node.InkName, kind), c, d);
                        }
                        break;
                    }
                    default:
                    {
                        var item = Put(node, 0, 1, node.X, node.Y, 0f, 0f, null);
                        string text = node.Minute ? call.Minute.Length > 0 ? call.Minute.TrimEnd('′', '\'') + "′" : "" : node.Name[0] == "@head" ? call.Head : node.Name[0] == "@season" ? call.Season : node.Name[0];
                        item.Label = text; item.LabelSize = node.FontSize; item.LabelInk = InkOf(At(node.InkName, kind), c, d); item.LabelRight = node.AlignRight; item.LabelMid = node.AlignMid;
                        break;
                    }
                }
            }
            float end = Last(Stage, 0, 1, Num.RollAt + Num.RollLength);
            foreach (var item in scene.Items)
            {
                end = Last(item.Node.Tracks, item.I, item.N, end);
                if (item.Node.Flap) end = Math.Max(end, item.Node.FlapStop + item.I * .13f);
            }
            scene.Settle = end + .05f;
            return scene;
        }

        // Where one item is at time t, in scene units: the offset and scale round its own middle, and how far its figure or flap has turned.
        internal PoseNow At(Item e, float t, out float slide, out int flap)
        {
            var p = Pose(e.Node.Tracks, e.Node, e.I, e.N, t);
            slide = 0f; flap = -1;
            if (e.Num != 0)
            {
                float raw = Clamp((t - Num.RollAt) / Num.RollLength);
                if (Num.Pop)
                {
                    if (e.Num == 1) p.O *= 1f - Clamp((t - Num.RollAt) / .1f);
                    else { float s = 1.6f - .6f * Curve(Ease.Back, raw); p.O *= Clamp((t - Num.RollAt) / .08f); p.Sx *= s; p.Sy *= s; }
                }
                else if (Num.Flip)
                {
                    if (e.Num == 1) { p.Sy *= Math.Max(.02f, 1f - raw * 2f); if (raw >= .5f) p.O = 0f; }
                    else { p.Sy *= Math.Max(.02f, raw * 2f - 1f); if (raw < .5f) p.O = 0f; }
                }
                else { float u = Curve(Ease.Out, raw); slide = (e.Num == 1 ? -u : 1f - u) * e.RollBox; }
            }
            if (e.Node.Flap && t < e.Node.FlapStop + e.I * .13f)
            {
                float u = (t - e.Node.FlapAt - e.I * .05f) / .09f;
                if (u < 0f) p.O = 0f;
                else { flap = (int)u; p.Sy *= Math.Max(.03f, Math.Abs(MathF.Cos((u - flap) * MathF.PI))); }
            }
            if (Word.Floor > 0f && e.Node.Part == Part.Word) p.Y += (Word.Floor - e.Y - e.H / 2f) * (1f - p.Sy);   // squashed against the ground, not round the middle
            return p;
        }
        internal bool Rolls(Item e) => e.Num != 0 && !Num.Pop && !Num.Flip;
        internal static bool Wipes(Item e) { foreach (var k in e.Node.Tracks) if (k.Move is Move.Wipe or Move.Drain) return true; return false; }
    }
}
