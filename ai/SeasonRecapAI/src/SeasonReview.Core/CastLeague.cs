using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>cast-league-v1 (jacob 12-26 "그 팝업 리그순위바뀌거나 그런거는 리그느낌더나게", picked "중계 순위표"): what a card about the table looks like in each league:
    /// its colours, its corners and a small pattern in the head. The colours are those of CompArt.cs. Nothing here is a mark of a league: the logo is the user's own
    /// picture or the emblem we drew. Any other league wears the look of the user, without a pattern.</summary>
    internal sealed class CastLeague
    {
        internal int Back, Head, HeadTo, Tag, Ink, Dim, Row, RowTo, RowInk, Hot; internal float Round; internal bool Light;
        private string _id = "";
        private readonly List<(float X, float Y)> _in = new(24), _out = new(24), _edge = new(24);

        private CastLeague(string id, int back, int head, int tag, int ink, int dim, int row, int rowInk, int hot, float round, bool light)
        { _id = id; Back = back; Head = HeadTo = head; Tag = tag; Ink = ink; Dim = dim; Row = RowTo = row; RowInk = rowInk; Hot = hot; Round = round; Light = light; }

        internal static CastLeague Of(string id, CastTone c) => id switch
        {
            "epl" => new(id, 0x1d0a2e, 0x2b0a3d, 0xffffff, 0xffffff, 0xcdbfe0, 0x00e58a, 0x12041c, 0x00e58a, 8, false),
            "liga" => new(id, 0xffffff, 0xff4b44, 0x1b1210, 0x1b1210, 0x655550, 0xff4b44, 0x1b1210, 0xd02a24, 12, true),
            "bund" => new(id, 0xffffff, 0xd20515, 0xffffff, 0x111111, 0x575757, 0xd20515, 0xffffff, 0xc00413, 0, true),
            "seri" => new(id, 0xffffff, 0x0a6fcb, 0xffffff, 0x0a1a3c, 0x52617c, 0x0a6fcb, 0xffffff, 0x0a6fcb, 3, true),
            _ => new("", CastInk.Mix(c.Deep, c.Main, .5f), c.From, c.On, c.Text, c.Dim, c.From, c.On, 0xffc94d, 10, false) { HeadTo = c.To, RowTo = c.To },
        };

        /// <summary>The pattern in a field of the head; the four corners it shares with the card are rounded with it. No pattern = the field stays as it is.</summary>
        internal void Field(CastInk k, float x, float y, float w, float h, float tl, float tr, float bl, float a)
        {
            if (_id.Length == 0 || !(a > .004f)) return;
            _edge.Clear(); Corner(x + tl, y + tl, tl, 2); Corner(x + w - tr, y + tr, tr, 3); _edge.Add((x + w, y + h)); Corner(x + bl, y + h - bl, bl, 1);
            void Part(int rgb, params (float X, float Y)[] at) { _in.Clear(); foreach (var p in at) _in.Add((x + p.X, y + p.Y)); Put(k, rgb, a); }
            switch (_id)
            {
                case "epl":   // slanted lights
                    Part(0x3d1457, (w * .25f, h), (w * .62f, 0), (w, 0), (w, h));
                    Part(0x00e58a, (w * .52f, h), (w * .86f, 0), (w, 0), (w, h * .35f), (w * .8f, h));
                    Part(0xff2d78, (w * .8f, h), (w, h * .35f), (w, h * .75f), (w * .92f, h));
                    break;
                case "liga":   // quarter circles in clear colours
                    const float s = 24;
                    for (int i = 0; i * s < w; i++) for (int j = 0; j * s < h; j++)
                    {
                        int rgb = ((i * 7 + j * 11 + i * j * 3) % 6) switch { 1 => 0xffc52e, 2 => 0xff8f86, 3 => 0x1f57d6, 5 => 0xffd9d2, _ => 0xff6a5e }, turn = (i * 3 + j * 5) % 4;
                        float cx = x + (i + (turn is 1 or 2 ? 1 : 0)) * s, cy = y + (j + (turn is 2 or 3 ? 1 : 0)) * s;
                        _in.Clear(); _in.Add((cx, cy)); for (int n = 0; n <= 6; n++) { double t = (turn + n / 6.0) * Math.PI / 2; _in.Add((cx + s * (float)Math.Cos(t), cy + s * (float)Math.Sin(t))); }
                        Put(k, rgb, a);
                    }
                    break;
                case "bund":   // the boards of a hoarding
                    for (float at = 0; at < w; at += 22) { Part(0xa30310, (at, 0), (at + 2.4f, 0), (at + 2.4f, h), (at, h)); Part(0xe5263a, (at + 2.4f, 0), (at + 3.8f, 0), (at + 3.8f, h), (at + 2.4f, h)); }
                    break;
                case "seri":   // facets
                    Part(0x0878d8, (0, 0), (w, 0), (w, h), (0, h)); Part(0x0a8bf0, (0, 0), (w * .3f, 0), (w * .12f, h), (0, h));
                    Part(0x094c9e, (w * .3f, 0), (w * .55f, 0), (w * .5f, h * .6f), (w * .12f, h)); Part(0x2ba7ff, (w * .55f, 0), (w * .85f, 0), (w * .5f, h * .6f));
                    Part(0x58beff, (w, 0), (w, h * .7f), (w * .5f, h * .6f), (w * .85f, 0)); Part(0x094c9e, (w * .5f, h * .6f), (w, h * .7f), (w, h), (w * .35f, h));
                    break;
            }
        }

        private void Corner(float x, float y, float r, int quarter)
        {
            if (r <= 0f) { _edge.Add((x, y)); return; }
            for (int i = 0; i <= 5; i++) { double t = (quarter + i / 5.0) * Math.PI / 2; _edge.Add((x + r * (float)Math.Cos(t), y + r * (float)Math.Sin(t))); }
        }

        // A canvas in FM cannot be cut to a shape, so each piece is cut to the field before it is drawn (both are convex).
        private void Put(CastInk k, int rgb, float a)
        {
            for (int e = 0; e < _edge.Count && _in.Count > 2; e++)
            {
                var (ax, ay) = _edge[e]; var (bx, by) = _edge[(e + 1) % _edge.Count]; float dx = bx - ax, dy = by - ay; if (Math.Abs(dx) + Math.Abs(dy) < .01f) continue;
                float Side((float X, float Y) p) => dx * (p.Y - ay) - dy * (p.X - ax);
                bool all = true; foreach (var p in _in) if (Side(p) < -.001f) { all = false; break; }
                if (all) continue;
                _out.Clear();
                for (int i = 0; i < _in.Count; i++)
                {
                    var p = _in[i]; var q = _in[(i + 1) % _in.Count]; float u = Side(p), v = Side(q);
                    if (u >= 0) _out.Add(p);
                    if (u >= 0 != v >= 0) { float m = u / (u - v); _out.Add((p.X + (q.X - p.X) * m, p.Y + (q.Y - p.Y) * m)); }
                }
                _in.Clear(); _in.AddRange(_out);
            }
            if (_in.Count < 3) return;
            k.Start(); foreach (var p in _in) k.To(p.X, p.Y); k.Fill(rgb, a);
        }
    }
}
