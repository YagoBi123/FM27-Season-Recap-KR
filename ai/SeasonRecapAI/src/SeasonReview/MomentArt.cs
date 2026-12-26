using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Text.Json;

namespace SeasonReview
{
    // momentfx-v1: the art half of the win, title/promotion, MOM and save scenes. It reads a pack, picks the layers this moment needs,
    // paints them and works out where they are at a given time. System only, so everything but At() runs on a worker.
    // live/mod-momentfx.js plays the same packs in the shop preview: a change in the pack format or in the motion belongs in both.
    // The packs are drawn by dev/momentfx/build.js.
    internal sealed class MomentArt
    {
        internal const float Width = 1280f, Height = 720f;

        internal sealed class Node
        {
            internal char Kind;   // s picture, g group, x window, c crest/face/trophy, n number, t line
            internal float X, Y, W, H, PivotX, PivotY, Font;
            internal string Name, Value, When, Align; internal int Ink;
            internal int CropAt, CropWidth; internal bool Full;
            internal int[] Mx, My, Turn, ScaleX, ScaleY, Shear, Opacity;
            internal Node[] Children;
            internal float[] Half;   // moment-pair-v1: the same where a win and the MOM share the window, 6 : 4
            internal float[] Wide;   // moment-wide-v1: zoom, shift x, shift y of a group over FM's statistics box (about 3 : 1)
        }

        internal struct Pose { internal float X, Y, Turn, ScaleX, ScaleY, Shear, Opacity; }

        private sealed class Sprite { internal string Name; internal byte[] Data; internal int W, H, Colours, At; internal float PadW, PadH, X, Y, Bw, Bh; }

        internal string Id; internal float Length, Size; internal bool Foot;
        internal Node[] Nodes;
        private Dictionary<string, Sprite> _sprites;

        internal static bool Exists(string id) => typeof(MomentArt).Assembly.GetManifestResourceInfo("SeasonReview.infm.moment-" + id + ".bin") != null;

        internal static MomentArt Load(string id)
        {
            using var pack = Open(id);
            return Read(pack);
        }

        internal static MomentArt Read(Stream pack)
        {
            var (data, at) = Unpack(pack);
            using var doc = Head(data, at);
            var root = doc.RootElement;
            var art = new MomentArt
            {
                Id = root.GetProperty("id").GetString(), Length = Num(root, "dur", 5f), Size = Num(root, "size", 1f), Foot = Flag(root, "foot"),
                Nodes = ReadNodes(root.GetProperty("nodes")), _sprites = Pictures(root, data, at)
            };
            // pack-share-v1: a picture that the scenes of one competition have in common lies once, in moment-<set>x.bin (dev/momentfx/pack.py).
            if (root.TryGetProperty("share", out var share) && share.ValueKind == JsonValueKind.Array && share.GetArrayLength() > 1)
            {
                var (from, start) = Unpack(Open(share[0].GetString()));
                using var list = Head(from, start);
                var shared = Pictures(list.RootElement, from, start);
                for (int i = 1; i < share.GetArrayLength(); i++) art._sprites[share[i].GetString()] = shared[share[i].GetString()];
            }
            return art;
        }

        private static Stream Open(string id) => typeof(MomentArt).Assembly.GetManifestResourceStream("SeasonReview.infm.moment-" + id + ".bin")
            ?? throw new FileNotFoundException("moment-" + id);

        // The unpacked bytes, and where the pictures start behind the description.
        private static (byte[] Data, int At) Unpack(Stream pack)
        {
            using var plain = new MemoryStream();
            using (var inflate = new DeflateStream(pack, CompressionMode.Decompress)) inflate.CopyTo(plain);
            var data = plain.ToArray();
            if (data.Length < 8 || data[0] != 'M' || data[1] != 'X' || data[2] != '1') throw new InvalidDataException("not a moment pack");
            return (data, 6 + (data[3] | data[4] << 8 | data[5] << 16));
        }

        private static JsonDocument Head(byte[] data, int at) => JsonDocument.Parse(data.AsMemory(6, at - 6));

        private static Dictionary<string, Sprite> Pictures(JsonElement root, byte[] data, int at)
        {
            var all = new Dictionary<string, Sprite>();
            foreach (var e in root.GetProperty("sprites").EnumerateArray())
            {
                float Part(int i) => e.GetArrayLength() > i && e[i].ValueKind == JsonValueKind.Number ? e[i].GetSingle() : 0f;
                var s = new Sprite { Name = e[0].GetString(), Data = data, W = (int)Part(1), H = (int)Part(2), X = Part(3), Y = Part(4), Bw = Part(5), Bh = Part(6) };
                s.Colours = data[at++] + 1; s.At = at;
                at += s.Colours * 6 + s.W * s.H;
                if (at > data.Length) throw new InvalidDataException("moment pack cut short");
                all[s.Name] = s;
            }
            return all;
        }

        private static Node[] ReadNodes(JsonElement list)
        {
            var nodes = new Node[list.GetArrayLength()];
            int i = 0;
            foreach (var e in list.EnumerateArray())
            {
                var n = nodes[i++] = new Node
                {
                    Kind = e.GetProperty("k").GetString()[0], X = Num(e, "x"), Y = Num(e, "y"), W = Num(e, "w"), H = Num(e, "h"),
                    Name = Word(e, "n"), Value = Word(e, "v"), When = Word(e, "f"), Align = Word(e, "al"), Font = Num(e, "fs"), Full = Flag(e, "full")
                };
                if (Word(e, "c") is { Length: 4 or >= 7 } ink)
                    n.Ink = Convert.ToInt32(ink.Length == 4 ? string.Concat(ink[1], ink[1], ink[2], ink[2]) + ink[3] + ink[3] : ink.Substring(1, 6), 16);
                bool own = e.TryGetProperty("p", out var pivot) && pivot.ValueKind == JsonValueKind.Array;
                n.PivotX = n.Kind == 'n' ? n.X : n.X + (own ? pivot[0].GetSingle() : n.W / 2f);
                n.PivotY = n.Y + (own ? pivot[1].GetSingle() : n.Kind == 'n' ? 0f : n.H / 2f);
                if (n.Kind == 'g') { n.W = Width; n.H = Height; }   // a group has no edge of its own
                if (e.TryGetProperty("u", out var crop) && crop.ValueKind == JsonValueKind.Array) { n.CropAt = (int)Math.Round(crop[0].GetDouble()); n.CropWidth = Math.Max(1, (int)Math.Round(crop[1].GetDouble())); }
                if (e.TryGetProperty("t", out var t) && t.ValueKind == JsonValueKind.Object)
                {
                    n.Mx = Keys(t, "x"); n.My = Keys(t, "y"); n.Turn = Keys(t, "r"); n.ScaleX = Keys(t, "sx"); n.ScaleY = Keys(t, "sy");
                    n.Shear = Keys(t, "k"); n.Opacity = Keys(t, "o");
                }
                if (e.TryGetProperty("hz", out var half) && half.ValueKind == JsonValueKind.Array && half.GetArrayLength() == 3) n.Half = new[] { half[0].GetSingle(), half[1].GetSingle(), half[2].GetSingle() };
                if (e.TryGetProperty("wz", out var wide) && wide.ValueKind == JsonValueKind.Array && wide.GetArrayLength() == 3) n.Wide = new[] { wide[0].GetSingle(), wide[1].GetSingle(), wide[2].GetSingle() };
                if (e.TryGetProperty("c", out var children) && children.ValueKind == JsonValueKind.Array) n.Children = ReadNodes(children);
            }
            return nodes;
        }

        private static float Num(JsonElement e, string name, float other = 0f) => e.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.Number ? v.GetSingle() : other;
        private static string Word(JsonElement e, string name) => e.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;
        private static bool Flag(JsonElement e, string name) =>
            e.TryGetProperty(name, out var v) && (v.ValueKind == JsonValueKind.True || v.ValueKind == JsonValueKind.Number && v.GetSingle() != 0f);
        private static int[] Keys(JsonElement e, string name)
        {
            if (!e.TryGetProperty(name, out var v) || v.ValueKind != JsonValueKind.Array || v.GetArrayLength() < 2) return null;
            var keys = new int[v.GetArrayLength() & ~1];
            for (int i = 0; i < keys.Length; i++) keys[i] = (int)Math.Round(v[i].GetDouble());
            return keys;
        }

        internal static bool Wanted(string when, ICollection<string> marks) =>
            string.IsNullOrEmpty(when) || (when[0] == '!' ? !marks.Contains(when.Substring(1)) : marks.Contains(when));

        // Straight lines between keys [frame, value, …], sixty frames a second.
        internal static float Key(int[] keys, float frame, float other)
        {
            if (keys == null) return other;
            int last = keys.Length - 2;
            if (frame <= keys[0]) return keys[1];
            if (frame >= keys[last]) return keys[last + 1];
            int lo = 0, hi = last / 2;
            while (hi - lo > 1) { int mid = (lo + hi) >> 1; if (keys[mid * 2] <= frame) lo = mid; else hi = mid; }
            lo *= 2; hi *= 2;
            return keys[lo + 1] + (keys[hi + 1] - keys[lo + 1]) * (frame - keys[lo]) / (keys[hi] - keys[lo]);
        }

        internal const float HalfHigh = 1090f, MateWidth = 1140f, MateHigh = 1466f;   // moment-pair-v1: units in sight, the win (1280 wide) and the MOM
        internal const float WideWidth = 1376f;   // how much of the wide arrangement must be in sight
        internal static Pose At(Node n, float seconds, bool wide = false, bool half = false)
        {
            float f = seconds * 60f;
            var p = new Pose { Opacity = Key(n.Opacity, f, 100f) / 100f };
            if (p.Opacity < .01f) { p.Opacity = 0f; return p; }
            p.X = Key(n.Mx, f, 0f) / 2f; p.Y = Key(n.My, f, 0f) / 2f; p.Turn = Key(n.Turn, f, 0f) / 573f;
            p.ScaleX = Key(n.ScaleX, f, 500f) / 500f; p.ScaleY = Key(n.ScaleY, f, 500f) / 500f; p.Shear = Key(n.Shear, f, 0f) / 1000f;
            var at = half && n.Half != null ? n.Half : wide ? n.Wide : null;
            if (at != null) { p.ScaleX *= at[0]; p.ScaleY *= at[0]; p.X += at[1]; p.Y += at[2]; }
            return p;
        }

        // FM's boxes turn and scale around their own centre and cannot shear. The same picture as: shift, turn, scale, and one more turn
        // inside (only needed while a cloth waves).
        internal static void Box(Node n, in Pose p, out float x, out float y, out float turn, out float scaleX, out float scaleY, out float inner)
        {
            double c = Math.Cos(p.Turn), s = Math.Sin(p.Turn);
            // turn · shear · scale
            double a = (c - s * p.Shear) * p.ScaleX, b = (s + c * p.Shear) * p.ScaleX, m = -s * p.ScaleY, d = c * p.ScaleY;
            double dx = n.X + n.W / 2.0 - n.PivotX, dy = n.Y + n.H / 2.0 - n.PivotY;   // centre seen from the pivot
            if (n.Kind == 'n') dx = dy = 0;
            x = (float)(p.X - dx + a * dx + m * dy); y = (float)(p.Y - dy + b * dx + d * dy);
            inner = 0f; turn = p.Turn; scaleX = p.ScaleX; scaleY = p.ScaleY;
            if (p.Shear == 0f) return;
            double e = (a + d) / 2, g = (a - d) / 2, h = (b + m) / 2, k = (b - m) / 2, q = Math.Sqrt(e * e + k * k), r = Math.Sqrt(g * g + h * h);
            double a1 = Math.Atan2(h, g), a2 = Math.Atan2(k, e);
            scaleX = (float)(q + r); scaleY = (float)(q - r);
            inner = (float)((a2 - a1) / 2); turn = (float)((a2 + a1) / 2);
        }

        // How wide a line is, in em: a long name is made smaller before it is drawn. Same table in mod-momentfx.js.
        internal static float Em(string line)
        {
            float w = 0f;
            foreach (char c in line)
                w += c >= 0x1100 ? .92f : c is ' ' or '.' or ',' or '\'' ? .28f : c is >= 'A' and <= 'Z' ? .68f : c == 0xb7 ? .3f : .57f;
            return w;
        }

        internal static string PictureKey(Node n) => n.CropWidth == 0 ? n.Name : n.Name + "|" + n.CropAt + "|" + n.CropWidth;

        // Where digit number i of a figure lies, from the figure's own centre.
        internal bool Digit(Node n, string figure, int i, out string key, out float x, out float y, out float w, out float h)
        {
            key = n.Name + figure[i]; x = y = w = h = 0f;
            if (!_sprites.TryGetValue(key, out var s)) return false;
            x = (i - (figure.Length - 1) / 2f) * n.W + s.X * n.H; y = s.Y * n.H; w = s.Bw * n.H; h = s.Bh * n.H;
            return true;
        }

        // Every picture this moment needs, each once, biggest work first left to the caller. Rows run bottom-up, as the graphics card wants them.
        internal IEnumerable<(string Key, int W, int H, byte[] Rgba)> Paint(ICollection<string> marks, IReadOnlyDictionary<string, string> numbers, int club)
        {
            var done = new HashSet<string>();
            foreach (var n in Used(Nodes, marks))
            {
                if (n.Kind == 's') { if (done.Add(PictureKey(n))) yield return Draw(n.Name, PictureKey(n), n.CropAt, n.CropWidth, club); }
                else if (n.Kind == 'n' && numbers.TryGetValue(n.Value, out var figure))
                    foreach (char c in figure) if (_sprites.ContainsKey(n.Name + c) && done.Add(n.Name + c)) yield return Draw(n.Name + c, n.Name + c, 0, 0, club);
            }
        }

        /// <summary>Is there a place for this picture of the match (h, a, u, p, l, t)?</summary>
        internal bool Uses(string picture) => Uses(Nodes, picture);
        private static bool Uses(Node[] nodes, string picture)
        {
            foreach (var n in nodes) if (n.Kind == 'c' && n.Value == picture || n.Children != null && Uses(n.Children, picture)) return true;
            return false;
        }

        private static IEnumerable<Node> Used(Node[] nodes, ICollection<string> marks)
        {
            foreach (var n in nodes)
            {
                if (!Wanted(n.When, marks)) continue;
                yield return n;
                if (n.Children != null) foreach (var c in Used(n.Children, marks)) yield return c;
            }
        }

        private (string, int, int, byte[]) Draw(string name, string key, int cropAt, int cropWidth, int club)
        {
            if (!_sprites.TryGetValue(name, out var s)) throw new InvalidDataException("no picture " + name);
            int from = 0, w = s.W;
            if (cropWidth > 0)
            {
                from = Math.Clamp((int)Math.Floor(cropAt / 1e4 * s.W), 0, s.W - 1);
                w = Math.Clamp((int)Math.Ceiling((cropAt + cropWidth) / 1e4 * s.W) - from, 1, s.W - from);
            }
            int cr = club >> 16 & 255, cg = club >> 8 & 255, cb = club & 255;
            var data = s.Data;
            var ink = new byte[s.Colours * 4];
            for (int i = 0; i < s.Colours; i++)
            {
                int p = s.At + i * 6; double t = (data[p + 4] + .66 * data[p + 5]) / 255.0;
                ink[i * 4] = Sum(data[p] + cr * t); ink[i * 4 + 1] = Sum(data[p + 1] + cg * t); ink[i * 4 + 2] = Sum(data[p + 2] + cb * t);
                ink[i * 4 + 3] = data[p + 3];
            }
            var rgba = new byte[w * s.H * 4];
            int pixels = s.At + s.Colours * 6;
            for (int y = 0; y < s.H; y++)
                for (int x = 0, to = (s.H - 1 - y) * w * 4, row = pixels + y * s.W + from; x < w; x++, to += 4)
                {
                    int c = data[row + x] * 4;
                    rgba[to] = ink[c]; rgba[to + 1] = ink[c + 1]; rgba[to + 2] = ink[c + 2]; rgba[to + 3] = ink[c + 3];
                }
            Bleed(rgba, w, s.H);
            return (key, w, s.H, rgba);
        }

        private static byte Sum(double v) => (byte)Math.Clamp(v, 0, 255);

        // A clear pixel beside a solid one takes its colour: scaling would otherwise pull a dark line around every shape.
        internal static void Bleed(byte[] rgba, int w, int h)
        {
            for (int y = 0; y < h; y++)
                for (int x = 0; x < w; x++)
                {
                    int at = (y * w + x) * 4;
                    if (rgba[at + 3] != 0) continue;
                    int from = x > 0 && rgba[at - 1] != 0 ? at - 4 : x < w - 1 && rgba[at + 7] != 0 ? at + 4
                        : y > 0 && rgba[at - w * 4 + 3] != 0 ? at - w * 4 : y < h - 1 && rgba[at + w * 4 + 3] != 0 ? at + w * 4 : -1;
                    if (from < 0) continue;
                    rgba[at] = rgba[from]; rgba[at + 1] = rgba[from + 1]; rgba[at + 2] = rgba[from + 2];
                }
        }
    }
}
