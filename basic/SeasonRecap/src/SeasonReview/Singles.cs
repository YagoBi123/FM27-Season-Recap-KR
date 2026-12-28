using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;

namespace SeasonReview
{
    /// <summary>singles-v1 (jacob 12-27 '전부 만들기'): the coin shop's single pieces inside FM. The drawings are live/mod-singles.js; dev/singles/build.py turns them into filled outlines
    /// (infm/singles.bin), read when the first of them is worn. A piece is a line of colours like any other look (CompArt) with the name x + its id, and two layers: what lies
    /// under the words, and what stands at the right end. System only: the pictures are made on a worker.</summary>
    internal sealed class Single
    {
        internal enum Kind : byte { Cap, Pp, Other, Top, Fjc, Frame }
        private struct Shape { internal int[] Inks; internal float Cover, X1, Y1, X2, Y2; internal float[][] Rings; }
        internal Kind Is; internal CompArt Look; internal int Ring; internal float TailX, TailW, PhotoX, PhotoY, PhotoR; internal bool Club;
        private byte[] _all; private int _bgAt, _tailAt; private Shape[] _bg, _tail; private int[] _marks;

        /// <summary>Where the packed drawings come from; the looks tool sets its own.</summary>
        internal static Func<Stream> Source = () => typeof(Single).Assembly.GetManifestResourceStream("SeasonReview.infm.singles.bin");
        private static Dictionary<string, Single> _known; private static readonly object Gate = new();

        /// <summary>The piece with this name (x + id), or null. Any other name costs one look at its first letter.</summary>
        internal static Single Of(string id)
        {
            if (string.IsNullOrEmpty(id) || id[0] != 'x' || id.Length < 3) return null;
            lock (Gate)
            {
                if (_known == null) try { using var s = Source(); _known = Read(s); } catch (Exception) { _known = new(); }   // without the file the piece keeps the plain look
                return _known.TryGetValue(id, out var one) ? one : null;
            }
        }
        internal static Single Of(string id, Kind kind) => Of(id) is { } one && one.Is == kind ? one : null;
        internal static IEnumerable<string> Ids { get { Of("x--"); return _known.Keys; } }

        private static Dictionary<string, Single> Read(Stream packed)
        {
            using var z = new DeflateStream(packed, CompressionMode.Decompress); using var all = new MemoryStream(); z.CopyTo(all); var b = all.ToArray(); var known = new Dictionary<string, Single>(StringComparer.Ordinal);
            if (b.Length < 6 || b[0] != 'S' || b[1] != 'G' || b[2] != 'L' || b[3] != '1') throw new InvalidDataException("singles");
            int at = 6; int Int() { at += 4; return BitConverter.ToInt32(b, at - 4); } float Real() { at += 4; return BitConverter.ToSingle(b, at - 4); }
            for (int n = BitConverter.ToUInt16(b, 4); n > 0; n--)
            {
                string id = "x" + System.Text.Encoding.ASCII.GetString(b, at + 1, b[at]); at += 1 + b[at];
                var one = new Single { Is = (Kind)b[at], Club = b[at + 2] == 1, _all = b }; bool light = b[at + 1] == 1; at += 3;
                float round = Real(); one.TailX = Real(); one.TailW = Real(); one.PhotoX = Real(); one.PhotoY = Real(); one.PhotoR = Real();
                var k = new CompArt { Id = id, Light = light, Round = round, Bg = Int(), Bg2 = Int(), Head = Int(), Tag = Int(), Cell = Int(), Line = Int(), Ink = Int(), Soft = Int(), Dim = Int(), Hot = Int(), Mark = Int(), Bad = Int(), Fill = Int(), FillInk = Int(),
                    Track = Int(), Row = Int(), Theirs = Int(), Low = Int(), Side = Int(), Rule = new[] { Int() }, Num = Int() };
                one.Ring = Int(); one.Look = k; one._marks = new[] { k.Bg, k.Bg2, k.Head, k.Cell, k.Line, k.Track, k.Row, k.Theirs, k.Low, k.Side }; if (one.Club) one.Dye();
                int size = Int(); one._bgAt = at; at += size; size = Int(); one._tailAt = at; at += size; known[id] = one;
            }
            return known;
        }

        private Shape[] Shapes(int at)
        {
            var b = _all; var made = new Shape[BitConverter.ToUInt16(b, at)]; at += 2;
            for (int i = 0; i < made.Length; i++)
            {
                int stops = b[at]; var s = new Shape { Cover = b[at + 1] / 255f, Inks = new int[Math.Max(1, stops)] }; at += 2;
                if (stops > 0) { float V(int n) => BitConverter.ToInt16(b, at + n * 2) / 16f; s.X1 = V(0); s.Y1 = V(1); s.X2 = V(2); s.Y2 = V(3); at += 8; }
                for (int n = 0; n < s.Inks.Length; n++, at += 4) s.Inks[n] = BitConverter.ToInt32(b, at);
                s.Rings = new float[BitConverter.ToUInt16(b, at)][]; at += 2;
                for (int n = 0; n < s.Rings.Length; n++)
                {
                    var p = s.Rings[n] = new float[BitConverter.ToUInt16(b, at) * 2]; at += 2; int x = 0, y = 0;
                    for (int q = 0; q < p.Length; q += 2) { x += Step(); y += Step(); p[q] = x / 16f; p[q + 1] = y / 16f; }
                }
                made[i] = s;
            }
            return made;
            int Step() { int v = 0; for (int shift = 0; ; shift += 7) { int one = b[at++]; v |= (one & 127) << shift; if (one < 128) return (v & 1) == 0 ? v >> 1 : -(v + 1 >> 1); } }
        }

        // The club's colour stands in the drawings as 0x010203, its deeper shades as 04 and 05, a lighter one as 06.
        private static int _yarn = 0x1d4fb8;
        private static int Ink(int c) => c switch { 0x010203 => _yarn, 0x010204 => ConceptArt.Mix(_yarn, 0, .25), 0x010205 => ConceptArt.Mix(_yarn, 0, .45), 0x010206 => ConceptArt.Mix(_yarn, 0xffffff, .3), _ => c };
        internal int RingInk => Ink(Ring);
        internal static int Yarn => _yarn;
        /// <summary>Puts the colour of the managed club into the pieces that wear it.</summary>
        internal static void Tint(int club)
        {
            int yarn = CompArt.Yarn(club); lock (Gate) { if (yarn == _yarn) return; _yarn = yarn; if (_known != null) foreach (var one in _known.Values) if (one.Club) one.Dye(); }
        }
        private void Dye()
        {
            var k = Look; int n = 0;
            k.Bg = Ink(_marks[n++]); k.Bg2 = Ink(_marks[n++]); k.Head = Ink(_marks[n++]); k.Cell = Ink(_marks[n++]); k.Line = Ink(_marks[n++]); k.Track = Ink(_marks[n++]); k.Row = Ink(_marks[n++]); k.Theirs = Ink(_marks[n++]); k.Low = Ink(_marks[n++]); k.Side = Ink(_marks[n]);
        }

        internal delegate void Dot(int x, int y, int ink, float cover);
        /// <summary>Paints a layer: a point (x, y) of the drawing comes to (x * k + dx, y * k + dy) of a picture w x h pixels.</summary>
        internal void Paint(bool tail, int w, int h, double k, double dx, double dy, Dot put)
        {
            Shape[] shapes; lock (this) shapes = tail ? _tail ??= Shapes(_tailAt) : _bg ??= Shapes(_bgAt);
            const int Sub = 4; var cuts = new List<(float X, int Way)>(); float[] row = null;
            foreach (var s in shapes)
            {
                double x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
                foreach (var p in s.Rings) for (int i = 0; i < p.Length; i += 2) { x0 = Math.Min(x0, p[i]); x1 = Math.Max(x1, p[i]); y0 = Math.Min(y0, p[i + 1]); y1 = Math.Max(y1, p[i + 1]); }
                int left = Math.Max(0, (int)Math.Floor(x0 * k + dx)), right = Math.Min(w, (int)Math.Ceiling(x1 * k + dx)), top = Math.Max(0, (int)Math.Floor(y0 * k + dy)), foot = Math.Min(h, (int)Math.Ceiling(y1 * k + dy));
                if (right <= left || foot <= top) continue; if (row == null || row.Length < right - left) row = new float[right - left];
                double gx = s.X2 - s.X1, gy = s.Y2 - s.Y1, long2 = Math.Max(1e-6, gx * gx + gy * gy); int plain = Ink(s.Inks[0]);
                for (int j = top; j < foot; j++)
                {
                    Array.Clear(row, 0, right - left);
                    for (int q = 0; q < Sub; q++)
                    {
                        double y = (j + (q + .5) / Sub - dy) / k; cuts.Clear();
                        foreach (var p in s.Rings) for (int i = 0, o = p.Length - 2; i < p.Length; o = i, i += 2) if (p[i + 1] > y != p[o + 1] > y) cuts.Add(((float)((p[i] + (y - p[i + 1]) / (p[o + 1] - p[i + 1]) * (p[o] - p[i])) * k + dx), p[i + 1] > y ? 1 : -1));
                        if (cuts.Count > 1) cuts.Sort(static (a, b) => a.X.CompareTo(b.X)); int round = 0;
                        for (int i = 0; i + 1 < cuts.Count; i++)
                        {
                            round += cuts[i].Way; if (round == 0) continue; float a = Math.Max(cuts[i].X, left), b = Math.Min(cuts[i + 1].X, right);
                            for (int x = (int)a; x < b; x++) row[x - left] += (Math.Min(x + 1, b) - Math.Max(x, a)) / Sub;
                        }
                    }
                    for (int x = left; x < right; x++) if (row[x - left] > .004f)
                    {
                        int ink = plain;
                        if (s.Inks.Length > 1) { double t = Math.Clamp((((x + .5 - dx) / k - s.X1) * gx + ((j + .5 - dy) / k - s.Y1) * gy) / long2, 0, 1) * (s.Inks.Length - 1); int n = Math.Min((int)t, s.Inks.Length - 2); ink = ConceptArt.Mix(Ink(s.Inks[n]), Ink(s.Inks[n + 1]), t - n); }
                        put(x, j, ink, Math.Min(1f, row[x - left]) * s.Cover);
                    }
                }
            }
        }
    }
}
