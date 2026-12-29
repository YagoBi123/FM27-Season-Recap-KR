using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>line-v1 (jacob 12-24 19:29 KST "C. 얇은 한 줄"): one thin line for the small pieces: a substitution, the shootout, a short notice, the card before kick-off,
    /// a goal or a red card on the quiet board. A flat leaning tab, then the words; no photo. Same line on the settings page: live/mod-infmprev.js.
    /// System only: it is painted on a worker.</summary>
    internal sealed partial class BoardArt
    {
        private static int MatchInk(int ink, int paper, double ratio = 4.5)
        {
            if (Contrast(ink, paper) >= ratio) return ink;
            int goal = Contrast(0xffffff, paper) >= ratio ? 0xffffff : 0;
            for (int i = 1; i < 10; i++)
            {
                int shade = Mix(ink, goal, i * .1f);
                if (Contrast(shade, paper) >= ratio) return shade;
            }
            return goal;
        }

        internal sealed partial class Line1
        {
            internal const float H = 42f, Row2 = 32f;
            internal enum What : byte { Text, Up, Down, Form, Kicks, Crest, Score }
            internal enum Tint : byte { Ink, Soft, Hot, Warn }
            internal struct Bit { internal What What; internal string Text; internal float Size, Gap; internal int Weight; internal Tint Tint; internal bool Gives, End; internal Picture Crest; }

            internal string Kind = "", Tab = ""; internal bool Warn, Calm; internal float Least = 260f, Most = 640f;
            private float _tail;
            /// <summary>singles-v1: room at the right end for the drawing of a single piece.</summary>
            internal Line1 For(Tone tone) { float tail = tone?.One is { Is: Single.Kind.Other } one ? one.TailW + 6f : 0f; if (tail != _tail) { _tail = tail; _laid = false; } return this; }
            private float Last => After + _tail;
            internal readonly List<Bit> Bits = new();
            /// <summary>under-v1 (jacob 12-25 00:33 KST "B로 전부"): the small second row; empty = the thin line alone. Parts stand 16 apart.</summary>
            internal readonly List<Bit> Under = new();
            internal float Tall => Under.Count > 0 ? H + Row2 : H;
            /// <summary>Everything the picture depends on besides the look and the size.</summary>
            private string _stamp;
            internal string Stamp { get { if (_stamp != null) return _stamp; string s = Kind + "|" + Tab + (Warn ? "!" : Calm ? "," : ""); foreach (var b in Bits) s += "|" + b.Text + (b.What == What.Crest ? b.Crest.Rgba != null ? "c" : "-" : ""); if (Under.Count > 0) s += "||"; foreach (var b in Under) s += "|" + (b.What == What.Text ? b.Text : b.What.ToString()) + (b.Gap >= Apart ? "/" : ""); return _stamp = s; } }

            private Line1 Say(string text, float size, int weight, Tint tint, float gap, bool gives = false, bool end = false)
            { if (!string.IsNullOrEmpty(text)) Bits.Add(new Bit { Text = text, Size = size, Weight = weight, Tint = tint, Gap = gap, Gives = gives, End = end }); return this; }
            private Line1 Add(What what, string text, float gap, bool end = false, Picture crest = default) { Bits.Add(new Bit { What = what, Text = text, Gap = gap, End = end, Crest = crest }); return this; }
            /// <summary>The badge, or the club's name where there is none.</summary>
            private Line1 Club(Picture crest, string name, float gap, bool end = false) => crest.Rgba != null ? Add(What.Crest, name, gap, end, crest) : Say(name, 15f, 800, Tint.Ink, gap, false, end);

            private const float Apart = 16f;
            /// <summary>The second row from one string: parts between '|', what is *between stars* in the strong ink, a leading ▲ or ▼ as an arrow. Null or empty = no row.</summary>
            internal Line1 Below(string said)
            {
                foreach (string raw in (said ?? "").Split('|'))
                {
                    string part = raw.Trim(); if (part.Trim('*', '▲', '▼', ' ') == "") continue;
                    float gap = Under.Count == 0 ? 0f : Apart;
                    if (part[0] is '▲' or '▼') { Under.Add(new Bit { What = part[0] == '▲' ? What.Up : What.Down, Gap = gap }); gap = 7f; part = part.Substring(1).TrimStart(); }
                    bool strong = false; float space = 0f;
                    foreach (string piece in part.Split('*'))
                    {
                        string word = piece.Trim();
                        if (word != "") { Under.Add(new Bit { Text = word, Size = 15f, Weight = strong ? 820 : 600, Tint = strong ? Tint.Ink : Tint.Soft, Gap = gap + (piece[0] == ' ' ? 4.5f : 0f) + space }); gap = 0f; space = piece[piece.Length - 1] == ' ' ? 4.5f : 0f; }
                        else if (piece != "") space = 4.5f;
                        strong = !strong;
                    }
                }
                _stamp = null; return this;
            }

            internal static Line1 Sub(string minute, string comes, string goes, string rating, Picture badge = default, string club = "") => (club == "" ? new Line1 { Kind = "sub", Tab = minute } : new Line1 { Kind = "sub", Tab = minute }.Club(badge, club, 0f))   // the other side brings its badge
                .Add(What.Up, "", club == "" ? 0f : 13f).Say(comes, 20f, 800, Tint.Ink, 8f).Add(What.Down, "", 18f).Say(goes, 16f, 700, Tint.Soft, 8f).Say(rating, 14f, 700, Tint.Soft, 9f);
            /// <summary>Kicks: o scored, x missed, n the next one, _ still to come.</summary>
            internal static Line1 Shootout(Picture home, string homeName, string homeKicks, string score, string awayKicks, Picture away, string awayName) => new Line1 { Kind = "pk", Least = 0f }
                .Club(home, homeName, 0f).Add(What.Kicks, homeKicks, 11f).Add(What.Score, score, 14f).Add(What.Kicks, awayKicks, 14f).Club(away, awayName, 11f);
            internal static Line1 Note(string tab, bool warn, string name, string note) => new Line1 { Kind = "note", Tab = tab, Warn = warn }
                .Say(name, 20f, 800, Tint.Ink, 0f).Say(note, 14f, 650, Tint.Soft, string.IsNullOrEmpty(name) ? 0f : 11f, true);
            internal static Line1 Before(Picture crest, string club, string place, string form, string watch, string note)
            {
                var l = new Line1 { Kind = "pre", Tab = "상대" }.Club(crest, club, 0f).Say(place, 23f, 900, Tint.Ink, 11f);
                if (!string.IsNullOrEmpty(form)) l.Add(What.Form, form, 13f);
                if (!string.IsNullOrEmpty(watch)) l.Say("주의", 15f, 800, Tint.Hot, 20f).Say(watch, 15f, 700, Tint.Ink, 7f);
                return l.Say(note, 14f, 650, Tint.Soft, 16f, true);
            }
            internal static Line1 Big(string tab, bool warn, string name, string minute, string note, Picture home, string homeName, string score, Picture away, string awayName)
            {
                var l = new Line1 { Kind = "big", Tab = tab, Warn = warn, Least = 420f }.Say(name, 20f, 800, Tint.Ink, 0f).Say(minute, 14f, 800, Tint.Hot, 11f).Say(note, 14f, 650, Tint.Soft, 7f, true);
                return string.IsNullOrEmpty(score) ? l : l.Club(home, homeName, 22f, true).Say(score, 23f, 900, Tint.Ink, 9f, false, true).Club(away, awayName, 9f, true);
            }

            internal bool Can(BoardArt art)
            {
                if (!art.Can(Tab)) return false;
                foreach (var b in Bits) if (b.What is What.Text or What.Score && !art.Can(b.Text)) return false;
                foreach (var b in Under) if (b.What == What.Text && !art.Can(b.Text)) { Under.Clear(); break; }   // the line itself still stands
                return true;
            }

            private const float Dot = 19f, DotStep0 = 27f, Badge = 24f, Pip = 10f, PipStep = 14f, ScoreW = 92f, After = 12f;
            private static float Wide(BoardArt art, in Bit b) => b.What switch
            {
                What.Up or What.Down => 14f, What.Crest => Badge, What.Kicks => b.Text.Length * DotStep0 - (DotStep0 - Dot), What.Form => b.Text.Length * PipStep - (PipStep - Pip),
                What.Score => Math.Max(ScoreW, art.Measure(b.Text, 900, 27f) + 44f), _ => art.Measure(b.Text, b.Weight, b.Size)
            };
            internal float TabW(BoardArt art) => Tab == "" ? 0f : Math.Max(78f, art.Measure(Tab, 850, 18f) + 34f);
            private float Start(BoardArt art) => Tab == "" ? 12f : TabW(art) + 12f;

            private bool _laid; private float _w;
            /// <summary>The width of the line. Narrow type only when necessary. Keep every name and detail.</summary>
            internal float W(BoardArt art)
            {
                if (_laid) return _w;
                float FitRow(List<Bit> row, float margin)
                {
                    float text = 0f;
                    foreach (var b in row)
                    {
                        margin += b.Gap;
                        if (b.What == What.Text && b.Weight < 900) text += Wide(art, b);
                        else margin += Wide(art, b);
                    }
                    if (margin + text <= Most || text <= 0f) return margin + text;
                    float k = Math.Max(.5f, (Most - margin - 1f) / text);
                    for (int i = 0; i < row.Count; i++)
                    {
                        var b = row[i];
                        if (b.What != What.Text || b.Weight >= 900) continue;
                        b.Size = Math.Min(b.Size, Math.Max(12f, b.Size * k));
                        row[i] = b;
                        margin += Wide(art, b);
                    }
                    return margin;
                }
                float width = FitRow(Bits, Start(art) + Last);
                if (Under.Count > 0) width = Math.Max(width, FitRow(Under, 12f + After));
                _laid = true;
                return _w = (float)Math.Ceiling(Math.Max(Least, width));
            }

            internal Picture Paint(BoardArt art, float scale, Tone tone)
            {
                float w = W(art); var own = OwnLine(art, this, scale, tone); if (own.Rgba != null) return own;
                var d = LineDress.Of(tone); var t = tone.Bare(); if (Calm && t.Wear == "") { d.Tab = d.Tab2 = Mix(t.Plate(.5f), t.Soft, t.Light ? .55f : .24f); d.TabInk = Contrast(0xffffff, d.Tab) >= 4.5 ? 0xffffff : t.Ink; d.Hot = d.Soft; }   // a goal against is no feast
                float full = Tall; var c = Canvas.Empty(w, full, scale); float round = Math.Min(t.Round, H / 2f) * scale;
                for (int y = 0; y < c.H; y++) for (int x = 0; x < c.W; x++) { float cover = Corner(x, y, c.W, c.H, round); if (cover > 0f) c.Put(x, y, t.Plate((x + .5f) / c.W), cover); }
                if (t.Wear is not ("" or "crst")) Cloth(c, t, full > H ? H - 1f : H + 9f);   // no title band, no ruled line through the words
                float tab = TabW(art);
                if (tab > 0f)
                {
                    Slab(c, 0f, tab, 0f, d.Slant, Warn ? d.Warn : d.Tab, Warn ? d.Warn : d.Tab2);
                    art.Text(c, Tab, 850, 18f, (tab - d.Slant * .8f - art.Measure(Tab, 850, 18f)) / 2f, Line(0f, H, 18f), Warn ? d.WarnInk : d.TabInk);
                }
                if (_tail > 0f) t.One.Paint(true, c.W, c.H, scale, (w - _tail) * scale, 0, c.Blend);
                LowRow(art, c, w, t.Ink, d.Soft, d.Hot, d.Bad, Mix(t.Plate(.5f), d.Soft, .3f), t.Wear == "bill");
                float at = Start(art), end = w - Last; foreach (var b in Bits) if (b.End) end -= b.Gap + Wide(art, b);
                bool right = false;
                foreach (var b in Bits)
                {
                    if (b.End && !right) { right = true; at = Math.Max(at, end); }
                    at += b.Gap; float wide = Wide(art, b), mid = H / 2f;
                    switch (b.What)
                    {
                        case What.Text: art.Text(c, b.Text, b.Weight, b.Size, at, Line(0f, H, b.Size), b.Tint switch { Tint.Ink => t.Ink, Tint.Soft => d.Soft, Tint.Hot => d.Hot, _ => d.Bad }); break;
                        case What.Up: c.Shape(new[] { at, mid + 5.5f, at + 7f, mid - 5.5f, at + 14f, mid + 5.5f }, d.Hot); break;
                        case What.Down: c.Shape(new[] { at, mid - 5.5f, at + 7f, mid + 5.5f, at + 14f, mid - 5.5f }, d.Bad); break;
                        case What.Crest: Stamp1(c, b.Crest, at, (H - Badge) / 2f, Badge); break;
                        case What.Form:
                            for (int i = 0; i < b.Text.Length; i++) { char f = b.Text[i]; float tall = f == 'W' ? 22f : f == 'D' ? 13f : 5f; c.Box(at + i * PipStep, 32f - tall, Pip, tall, f == 'W' ? d.Hot : d.Off, f == 'W' ? d.Hot : d.Off); }
                            break;
                        case What.Kicks:
                            for (int i = 0; i < b.Text.Length; i++)
                            {
                                float x = at + i * DotStep0 + Dot / 2f, r = Dot / 2f, q = 3.6f;
                                switch (b.Text[i])
                                {
                                    case 'o': c.Disc(x, mid, r, d.Hot); break;
                                    case 'x': c.Hoop(x, mid, r, 2.5f, d.Foe); c.Stroke(x - q, mid - q, x + q, mid + q, 2.5f, d.Foe); c.Stroke(x - q, mid + q, x + q, mid - q, 2.5f, d.Foe); break;
                                    case 'n': c.Hoop(x, mid, r, 3f, t.Ink); c.Disc(x, mid, 2.5f, t.Ink); break;
                                    default: c.Hoop(x, mid, r, 2f, d.Off); break;
                                }
                            }
                            break;
                        case What.Score: Slab(c, at, at + wide, d.Slant, d.Slant, d.Tab, d.Tab2); art.Text(c, b.Text, 900, 27f, at + (wide - art.Measure(b.Text, 900, 27f)) / 2f, Line(0f, H, 27f), d.TabInk); break;
                    }
                    at += wide;
                }
                if (t.Wear != "") Edge(c, 0f, t, full, w);
                return c.Done();
            }

            private void LowRow(BoardArt art, Canvas c, float w, int ink, int soft, int up, int down, int rule, bool ruled = false)
            {
                if (Under.Count == 0) return;
                if (!ruled) c.Box(0f, H, w, 1f, rule, rule);
                float at = 12f, mid = H + Row2 / 2f;
                foreach (var b in Under)
                {
                    at += b.Gap;
                    if (b.What == What.Up) c.Shape(new[] { at + 1f, mid + 4.5f, at + 7f, mid - 4.5f, at + 13f, mid + 4.5f }, up);
                    else if (b.What == What.Down) c.Shape(new[] { at + 1f, mid - 4.5f, at + 7f, mid + 4.5f, at + 13f, mid - 4.5f }, down);
                    else art.Text(c, b.Text, b.Weight, b.Size, at, Line(H, Row2, b.Size), b.Tint == Tint.Ink ? ink : soft);
                    at += Wide(art, b);
                }
            }

            // A field with leaning ends: open to the left by `lean` at the foot, closed at the right by `slant` at the foot.
            internal static void Slab(Canvas c, float from, float to, float lean, float slant, int left, int right)
            {
                float high = H * c.S;   // a field stands in the first row only
                for (int y = 0; y < Math.Min(c.H, high); y++)
                {
                    float down = (y + .5f) / high, l = (from + lean * (1f - down)) * c.S, r = (to - slant * down) * c.S;
                    for (int x = Math.Max(0, (int)l); x < Math.Min(c.W, r); x++) c.Blend(x, y, left == right ? left : Mix(left, right, Clamp((x / c.S - from) / (to - from))), Clamp(Math.Min(r, x + 1) - Math.Max(l, x)));
                }
            }

            // A badge, made small by the mean of what lies under each point.
            private static void Stamp1(Canvas c, Picture p, float left, float top, float side)
            {
                if (p.Rgba == null) return; float k = Math.Max(p.W, p.H) / (side * c.S), x0 = left * c.S + (side * c.S - p.W / k) / 2f, y0 = top * c.S + (side * c.S - p.H / k) / 2f; int n = Math.Max(1, Math.Min(8, (int)Math.Ceiling(k)));
                for (int y = Math.Max(0, (int)y0); y < Math.Min(c.H, y0 + p.H / k); y++) for (int x = Math.Max(0, (int)x0); x < Math.Min(c.W, x0 + p.W / k); x++)
                {
                    float r = 0f, g = 0f, b = 0f, a = 0f;
                    for (int j = 0; j < n; j++) for (int i = 0; i < n; i++)
                    {
                        float u = (x + (i + .5f) / n - x0) * k, v = (y + (j + .5f) / n - y0) * k; if (u < 0f || v < 0f || u >= p.W || v >= p.H) continue;
                        int q = ((int)v * p.W + (int)u) * 4; float o = p.Rgba[q + 3]; r += p.Rgba[q] * o; g += p.Rgba[q + 1] * o; b += p.Rgba[q + 2] * o; a += o;
                    }
                    if (a > 0f) c.Blend(x, y, (int)(r / a + .5f) << 16 | (int)(g / a + .5f) << 8 | (int)(b / a + .5f), a / (255f * n * n));
                }
            }
        }

        /// <summary>The colours a line needs besides the plate. Off: what is still to come; Bad: the arrow of a man who goes off.</summary>
        internal struct LineDress
        {
            internal int Tab, Tab2, TabInk, Hot, Soft, Bad, Off, Foe, Warn, WarnInk; internal float Slant;

            internal static LineDress Of(Tone t)
            {
                int Read(int ink, double least)
                {
                    int said = ink; for (int i = 1; i < 25 && Math.Min(Contrast(said, t.Plate(.2f)), Contrast(said, t.Plate(.8f))) < least; i++) said = Mix(ink, t.Light ? 0x000000 : 0xffffff, i * .04f);
                    return said;
                }
                var d = new LineDress { Slant = 12f, Soft = Read(t.Soft, 4.5), Hot = Read(t.Lit, 4.5), Bad = Read(t.Light ? 0xb5480a : 0xff9d4d, 3.5), Foe = Read(t.Theirs, 4.2), Warn = 0xc9500f, WarnInk = 0xffffff };
                d.Off = Mix(t.Plate(.5f), d.Soft, .5f);
                void Tabs(int tab, int ink) { d.Tab = d.Tab2 = tab; d.TabInk = ink; d.Slant = 0f; }
                switch (t.Wear)
                {
                    case "manga": Tabs(0x111111, 0xffd400); d.Hot = 0xd0142a; d.Warn = 0xe6202e; break;
                    case "arcade": Tabs(0x2a2890, 0xffe24a); d.Hot = 0xffe24a; d.Warn = 0xc41f63; break;
                    case "depart": Tabs(0x34383f, 0xffc61a); d.Hot = 0xffc61a; d.Warn = 0xffc61a; d.WarnInk = 0x15171a; break;
                    case "najeon": Tabs(0x0c2620, 0x8fe8d4); d.Warn = 0x8e1f3a; break;
                    case "jersey": Tabs(t.Side, Contrast(t.Bg, t.Side) >= 4.5 ? t.Bg : Mix(t.Bg, 0x000000, .55f)); d.Hot = Read(t.Mark, 3.5); d.Warn = 0xa11b22; break;
                    case "alley": Tabs(0x120c18, 0xffd95e); d.Hot = 0xff8cc4; d.Warn = 0xc01868; break;
                    case "snack": Tabs(0xffe75e, 0xb3120a); d.Hot = 0xc3170f; d.Warn = 0xc3170f; break;
                    case "bill": Tabs(0xdcd6c8, 0x161616); d.Bad = 0xb01218; d.Warn = 0x161616; break;
                    case "groovy": Tabs(0x4a1d0c, 0xffe2a0); d.Hot = 0xb43a0e; d.Bad = 0x1f6f6b; d.Warn = 0xc2410f; break;
                    case "crst": Tabs(t.Row, t.Lit); break;
                    case "hanji": Tabs(0x17130f, 0xefe6d2); d.Slant = 12f; d.Hot = 0xa3201a; d.Warn = 0xb3261e; break;
                    case "dlab": Tabs(0xa8327a, 0xffffff); break;
                    case "metro": Tabs(0x1f4fd8, 0xffffff); d.Warn = 0xb5300f; break;
                    case var id when CompArt.Of(id) is { } o: Tabs(o.Head, o.Tag); d.Hot = o.Hot; d.Bad = o.Bad; d.Warn = o.Light ? o.Bad : o.Fill; d.WarnInk = o.Light ? 0xffffff : o.FillInk; if (o.Band != null) { d.Tab = o.Band[0]; d.Tab2 = o.Band[1]; } if (id is "isle" or "seri" or "coppa" or "sci") d.Slant = 9f; break;
                    default:
                        if (t.End >= 0) { d.Tab = t.Side; d.Tab2 = t.Side2; d.TabInk = 0xffffff; }                              // the managed club's colour
                        else if (t.Id == "lab") { d.Tab = Mix(t.Side, t.Side2, .35f); d.Tab2 = t.Side3; d.TabInk = 0xffffff; }   // the stock purple
                        else { d.Tab = d.Tab2 = t.Side3; d.TabInk = Contrast(0xffffff, t.Side3) >= 4.5 ? 0xffffff : 0x14161a; }  // a worn look: its accent, flat
                        break;
                }
                d.WarnInk = MatchInk(d.WarnInk, d.Warn);
                d.TabInk = MatchInk(d.TabInk, d.Tab);
                if (Contrast(d.TabInk, d.Tab2) < 4.5) d.Tab2 = d.Tab;
                d.Hot = Read(d.Hot, 4.5);
                d.Bad = Read(d.Bad, 4.5);
                d.Foe = Read(d.Foe, 4.5);
                return d;
            }
        }

        /// <summary>The door for a set that paints a line itself (the substitution of three coin-shop sets). Same data, same box: art.W wide, H tall. An empty picture = the shared line.</summary>
        private static Picture OwnLine(BoardArt art, Line1 line, float scale, Tone tone) => line.PaintSub(art, scale, tone);
    }
}
