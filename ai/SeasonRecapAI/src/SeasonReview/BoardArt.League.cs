using System;
using System.Collections.Generic;

namespace SeasonReview
{
    internal sealed partial class BoardArt
    {
        internal sealed partial class Tone { internal int BoardClub; }

        // The split plate, current row, track and secretary line are independent colour pairs.
        // The same kit works at the full joined width and beside the fixed crest on a separate board.
        internal readonly struct BoardLook
        {
            internal readonly string Id;
            internal readonly int Lead, Label, Body, Ink, Focus, OnFocus, Track, Fill, Foot, OnFoot;
            private BoardLook(string id, int lead, int label, int body, int ink, int focus, int onFocus, int track, int fill, int foot, int onFoot)
            {
                Id = id; Lead = lead; Label = label; Body = body; Ink = ink; Focus = focus; OnFocus = onFocus;
                Track = track; Fill = fill; Foot = foot; OnFoot = onFoot;
            }
            internal static BoardLook Of(Tone t)
            {
                string id = t?.Wear;
                const int W = 0xffffff;
                int Shirt(int fallback) => t.BoardClub is <= 0 or > W || Contrast(t.BoardClub, W) < 2.1 ? fallback : t.BoardClub;
                int Red() => Shirt(0xd3010c);
                int ShirtInk() => Contrast(Red(), W) >= 4.5 ? W : 0x000000;
                return id switch
                {
                    "isle"   => new(id, W, 0x340434, 0xf7eff9, 0x340434, 0x340434, W, 0xdccbe4, 0xff2a86, 0x340434, W),
                    "liga"   => new(id, 0xcf3426, W, 0xf7f7f7, 0x0a0a0a, 0x05051c, W, 0xcfcfd6, 0xed4835, 0x05051c, W),
                    "bund"   => new(id, Red(), ShirtInk(), 0xebebed, 0x1d1d1d, Red(), ShirtInk(), 0xc4c4c9, Red(), 0x1d1d1d, W),
                    "seri"   => new(id, W, 0x022b61, 0x022b61, W, W, 0x022b61, 0x3e5f94, 0x24c8ff, 0x0a3f8c, W),
                    "nova"   => new(id, 0x0014f1, W, 0x010d93, W, 0x2b3cff, W, 0x4a58e8, 0x18e4ff, W, 0x010d93),
                    "facup"  => new(id, 0x3a3d40, W, 0xf6f6f4, 0x26282b, 0x3a3d40, W, 0xcfd0ce, Shirt(0xc4121f), 0x26282b, W),
                    "roar"   => new(id, W, 0x0a0a0a, 0x242427, W, 0xff6a00, 0x0a0a0a, 0x4a4a50, 0xff6a00, 0x0a0a0a, W),
                    "road"   => new(id, W, 0x0a0a0a, 0x242427, W, 0x1edc3c, 0x0a0a0a, 0x4a4a50, 0x1edc3c, 0x0a0a0a, W),
                    "lcup"   => new(id, W, 0x0b1a5a, 0xe4f1ea, 0x0d2b1c, 0x00864a, W, 0xb9d6c6, 0xd3121a, 0x00864a, W),
                    "shield" => new(id, 0xb30d18, W, W, 0x7a0a12, 0xb30d18, W, 0xece3e0, 0xb30d18, 0x7a0a12, W),
                    "pokal"  => new(id, 0xd9b56a, 0x012023, 0x034c43, W, 0xb6f0dc, 0x012023, 0x346b64, 0xd9b56a, 0xb6f0dc, 0x012023),
                    "copa"   => new(id, 0xe4002b, W, W, 0x1a1033, 0xe4002b, W, 0xcfc7e0, 0xe4002b, 0x1a1033, W),
                    "coppa"  => new(id, 0x12235c, W, 0xfbfaf6, 0x12235c, 0x08773d, W, 0xccd1e2, 0xc4231f, 0xeceef6, 0x12235c),
                    "sce"    => new(id, 0xff5a1f, 0x23103c, 0x3d1f61, W, 0xffb347, 0x23103c, 0x8a6cab, 0xff5a1f, 0xfff4ea, 0x23103c),
                    "sci"    => new(id, 0x0a35e8, W, 0x54dcff, 0x071a78, 0x071a78, W, 0xa8ecff, 0x0a35e8, W, 0x071a78),
                    "dsc"    => new(id, 0x15171b, W, W, 0x15171b, 0xdd0000, W, 0xcdd0d6, 0xdd0000, 0xffce00, 0x15171b),
                    _ => default
                };
            }

            internal int Clock => Id switch
            {
                "facup" => 0xc4121f, "isle" => 0x340434, "lcup" => 0xd3121a, "shield" => 0xf3d27a,
                "dsc" => 0xffce00, "nova" => 0x18e4ff, "roar" or "road" => Fill, "sce" => 0x23103c,
                "coppa" => 0x08773d, "sci" => 0x54dcff, _ => Label
            };
            internal int OnClock => Contrast(Clock, 0xffffff) >= 4.5 ? 0xffffff : Contrast(Clock, Lead) >= 4.5 ? Lead : 0x000000;
            internal int Ground(int i) => Id == "bund" && (i & 1) != 0 ? 0xffffff : Body;
            internal float Lean => Id == "seri" ? .24f : Id == "dsc" ? .2f : Id == "pokal" ? .15f : 0f;
            internal float Seam(float y, float h)
            {
                float f = y / h;
                return Id switch
                {
                    "isle" => f < .46f ? 7f - 26f * f : f < .54f ? 6f - 18f * (f - .46f) : 5f - 26f * (f - .54f),
                    "copa" or "road" => RoundedEdge(y, h, Math.Min(20f, h * .45f)),
                    "roar" or "shield" => -Math.Max(0f, Math.Abs(f - .5f) - .37f) * h,
                    "sci" or "coppa" => 5f * MathF.Sin(f * 2f * MathF.PI),
                    _ => (.5f - f) * h * Lean
                };
            }
            private static float RoundedEdge(float y, float h, float r)
            {
                float d = Math.Max(0f, r - Math.Min(y, h - y));
                return MathF.Sqrt(Math.Max(0f, r * r - d * d)) - r;
            }
        }

        // Only the moving edge needs pixels. The rest of a wipe is an opaque UI rectangle.
        // The non-league board continues to use this slot for its blank plate.
        internal const float TurnW = 80f;
        internal static Picture TurnPicture(float scale, Tone tone)
        {
            var b = BoardLook.Of(tone);
            if (b.Id == null) return tone.Joined ? default : Blank(scale, tone);
            if (b.Id is not ("nova" or "seri" or "coppa" or "roar" or "road" or "copa")) return default;
            var g = Canvas.Empty(TurnW, Height, scale);
            for (int j = 0; j < g.H; j++)
            {
                float y = (j + .5f) / g.S, d = Math.Abs(y - Height / 2f);
                float edge = b.Id switch
                {
                    "seri" => 31f - .24f * y,
                    "nova" => 58f - d * .5f,
                    "coppa" => 18f + 9f * MathF.Sin(y * .084f),
                    "roar" => 38f - Math.Max(0f, d - 22f),
                    _ => 4f + MathF.Sqrt(Math.Max(0f, 56f * 56f - d * d))
                };
                int beam = d < 3f ? 0xffd23a : d < 8f ? 0xff2fd0 : b.Fill;
                for (int i = 0; i < g.W; i++)
                {
                    float u = (i + .5f) / g.S - edge;
                    if (b.Id == "nova" && u < 0f)
                    {
                        int ray = (int)Math.Round(-u / 7f);
                        if (ray < 5) g.Put(i, j, beam, Clamp((1.4f - Math.Abs(u + ray * 7f)) * g.S + .5f) * (1f - ray * .15f));
                        continue;
                    }
                    int color = b.Id switch
                    {
                        "seri" => u < 14f ? b.Fill : u < 20f ? 0xffffff : b.Body,
                        "nova" => u < 1.4f ? beam : b.Body,
                        "coppa" => u < 10f ? 0x08773d : u < 20f ? 0xffffff : u < 30f ? b.Fill : b.Lead,
                        "copa" => u < 7f ? b.Ink : u < 12f ? b.Fill : b.Foot,
                        _ => u < 7f ? b.Fill : b.Foot
                    };
                    g.Put(i, j, color, Clamp(u * g.S + .5f));
                }
            }
            return g.Done();
        }

        // A single tiny transparent clock replaces a second full plate and its cropped copy.
        private Picture LeagueMinute(string text, float scale, Tone tone, BoardLook b)
        {
            float w = MinuteRoom(text, tone), y = MinuteLine(tone);
            var g = Canvas.Empty(w + 5f, MinuteH(tone.Tall), scale); g.Clear = true;
            BoardCell(g, b, 2f, y - 13.2f, w, 17f, b.Clock);
            Text(g, text, 800, TagSize(tone), 9f, y, b.OnClock);
            return g.Done();
        }

        // Rectilinear, round, clipped and inclined cells share the same scanline painter.
        private static void BoardCell(Canvas g, BoardLook b, float x, float y, float w, float h, int ink)
        {
            float bevel = b.Id is "roar" or "shield" ? .26f : 0f;
            float round = b.Id is "road" or "copa" ? .5f : b.Id is "isle" or "coppa" ? .22f : 0f;
            float r = Math.Min(w / 2f, h * round), lean = b.Lean;
            if (bevel + r + lean == 0f) { g.Box(x, y, w, h, ink, ink); return; }
            float t = y * g.S, end = (y + h) * g.S;
            for (int j = Math.Max(0, (int)t); j < Math.Min(g.H, end); j++)
            {
                float dy = (j + .5f - t) / g.S, edge = Math.Max(0f, Math.Min(dy, h - dy));
                float cut = edge < r ? r - MathF.Sqrt(Math.Max(0f, edge * (2f * r - edge))) : Math.Max(0f, bevel * h - edge);
                float from = x + lean * (h * .5f - dy), l = (from + cut) * g.S, right = (from + w - cut) * g.S;
                float cover = Math.Min(j + 1, end) - Math.Max(j, t);
                for (int i = Math.Max(0, (int)l); i < Math.Min(g.W, right); i++)
                    g.Blend(i, j, ink, cover * (Math.Min(i + 1, right) - Math.Max(i, l)));
            }
        }

        private static void LeaguePlate(Canvas g, BoardLook b, Tone tone, float split, float y0, float row, int count)
        {
            float radius = (b.Id is "road" or "copa" ? 20f : b.Id is "isle" or "coppa" ? 10f : 0f) * g.S;
            for (int y = 0; y < g.H; y++)
            {
                float at = (y + .5f) / g.S, edge = Math.Min(at, Height - at), seam = (split + b.Seam(at, Height)) * g.S;
                int right = b.Ground(Math.Clamp((int)((at - y0) / row), 0, Math.Max(0, count - 1)));
                float cut = b.Id == "roar" ? Math.Max(0f, 12f - edge) * g.S : 0f;
                for (int x = 0; x < g.W; x++)
                {
                    float a = cut > 0f ? Clamp(g.W - x - cut) : radius > 0f && x > g.W / 2 && !(tone.Joined && y > g.H / 2) ? Corner(x, y, g.W, g.H, radius) : 1f;
                    g.Put(x, y, x + 1f <= seam ? b.Lead : x >= seam ? right : Mix(right, b.Lead, seam - x), a);
                }
                if (b.Id is "isle" or "nova" or "seri" or "roar" or "road" or "pokal" or "coppa")
                {
                    int hue = b.Id == "coppa" ? at < 35f ? 0x08773d : at < 69f ? 0xffffff : b.Fill : b.Id == "pokal" ? 0xb6f0dc : b.Fill;
                    float w = b.Id == "nova" ? 1.5f : 4f;
                    for (int i = (int)seam; i < seam + w * g.S; i++) g.Blend(i, y, hue, Clamp(Math.Min(i + 1, seam + w * g.S) - Math.Max(i, seam)));
                }
            }
            if (b.Id == "facup") g.Box((tone.Tall ? Width : Width - PanelW) - 6f, 0, 6f, Height, b.Fill, b.Fill);
            if (b.Id == "shield")
            {
                g.Box(0, 0, Width, 3f, b.Clock, b.Clock); g.Box(0, Height - 3f, Width, 3f, b.Clock, b.Clock);
                g.Box(0, 0, 3f, Height, b.Clock, b.Clock); g.Box(Width - 3f, 0, 3f, Height, b.Clock, b.Clock);
            }
            if (b.Id == "dsc")
            {
                g.Box(0, 0, 3f, Height, 0x15171b, 0x15171b); g.Box(3f, 0, 3f, Height, 0xdd0000, 0xdd0000); g.Box(6f, 0, 3f, Height, b.Clock, b.Clock);
            }
        }

        // Bars are painted only when their data change. The UI retracts a single plain cover
        // over each one, keeping the pitch of the blocks, waves and markers fixed as they fill.
        private static void BoardBar(Canvas g, BoardLook b, float x, float cy, float w, float fraction, bool flipped)
        {
            if (w <= 0f) return;
            float f = Clamp(fraction), run = f * w;
            int fill = flipped ? b.Track : b.Fill, rail = flipped ? b.Fill : b.Track;
            void Band(float y, float h, int ink)
            {
                if (run > 0) g.Box(x, y, run, h, ink, ink);
                if (run < w) g.Box(x + run, y, w - run, h, rail, rail);
            }
            switch (b.Id)
            {
                case "liga": case "lcup": case "seri": case "shield": case "pokal":
                {
                    float pitch = b.Id switch { "liga" => 13f, "lcup" => 7f, "shield" => 12f, _ => 10f };
                    int n = Math.Max(1, (int)(w / pitch)), active = (int)Math.Round(f * n);
                    if (f > 0f && f < 1f && n > 1) active = Math.Clamp(active, 1, n - 1);
                    float step = w / n, unit = Math.Min(step - 2f, b.Id == "lcup" ? 3f : b.Id == "liga" ? 10f : 8f);
                    for (int i = 0; i < n; i++)
                    {
                        float mid = x + step * (i + .5f);
                        int color = i < active ? fill : rail;
                        if (b.Id == "shield")
                        {
                            g.Disc(mid, cy, 5f, color == b.Fill ? b.Ink : 0xcdbdb8);
                            g.Disc(mid, cy, 3.9f, color);
                        }
                        else BoardCell(g, b, mid - unit / 2f, cy - 5f, unit, 10f, color);
                    }
                    break;
                }
                case "bund":
                    Band(cy - 6f, 12f, fill);
                    if (run > 1f && run < w - 1f) g.Box(x + run - 1f, cy - 6f, 2f, 12f, 0xffffff, 0xffffff);
                    break;
                case "dsc":
                    Band(cy - 7f, 4f, flipped ? fill : 0x15171b);
                    Band(cy - 2f, 4f, fill);
                    Band(cy + 3f, 4f, flipped ? fill : 0xe0b000);
                    break;
                case "nova":
                {
                    g.Box(x, cy - 1.5f, w, 3f, rail, rail);
                    if (flipped) { g.Box(x, cy - 1.5f, run, 3f, fill, fill); break; }
                    for (int i = 0; i < run; i++)
                    {
                        float a = i / run;
                        int ink = a < .5f ? Mix(fill, 0x8f6bff, a * 2f) : a < .8f ? Mix(0x8f6bff, 0xff2fd0, (a - .5f) / .3f) : Mix(0xff2fd0, 0xffd23a, (a - .8f) * 5f);
                        g.Box(x + i, cy - 2.25f, 1f, 4.5f, ink, ink);
                    }
                    break;
                }
                case "coppa": case "sci":
                {
                    bool italianCup = b.Id == "coppa";
                    float phase = italianCup ? 2.6f : 1.9f, high = italianCup ? 5f : 8f;
                    if (italianCup && !flipped && f >= .6f) fill = f >= .8f ? 0x08773d : 0x12235c;
                    for (int i = (int)(x * g.S); i < (x + w) * g.S && i < g.W; i++)
                    {
                        float u = (i + .5f) / g.S - x;
                        float top = (cy - high / 2f + phase * MathF.Sin(6f * MathF.PI * u / w)) * g.S;
                        int color = u < run ? fill : rail;
                        for (int j = Math.Max(0, (int)top); j < Math.Min(g.H, top + high * g.S); j++)
                            g.Blend(i, j, color, Math.Min(j + 1, top + high * g.S) - Math.Max(j, top));
                    }
                    break;
                }
                case "sce":
                {
                    Band(cy + 3f, 3f, fill);
                    for (int i = 0; i < 8; i++)
                    {
                        float side = MathF.Sqrt(64f - i * i);
                        g.Box(x + run - side, cy + 4f - i, side * 2f, 1f, b.Focus, b.Focus);
                    }
                    break;
                }
                case "copa":
                    Band(cy - 2f, 4f, fill); g.Disc(x + run, cy, 5.5f, b.Ink); break;
                case "facup": Band(cy - 3f, 6f, fill); break;
                default:
                {
                    float thick = b.Id == "roar" ? 11f : b.Id == "road" ? 8f : 9f;
                    BoardCell(g, b, x, cy - thick / 2f, w, thick, rail);
                    if (run > .1f) BoardCell(g, b, x, cy - thick / 2f, run, thick, fill);
                    break;
                }
            }
        }

        // Text always stays whole. A long club name may use a second line before shrinking.
        private void BoardWords(Canvas g, string text, float x, float cy, float room, float size, int weight, int ink, int align = 0, float high = 0f)
        {
            if (string.IsNullOrEmpty(text) || room <= 0f) return;
            float w = Measure(text, weight, size);
            if (w > room * 1.15f && high >= 25f)
            {
                int best = -1;
                for (int i = 1; i < text.Length - 1; i++)
                    if (text[i] == ' ' && (best < 0 || Math.Abs(i * 2 - text.Length) < Math.Abs(best * 2 - text.Length))) best = i;
                if (best > 0)
                {
                    float small = Math.Min(size, high * .45f);
                    BoardWords(g, text.Substring(0, best), x, cy - high * .23f, room, small, weight, ink, align);
                    BoardWords(g, text.Substring(best + 1), x, cy + high * .23f, room, small, weight, ink, align);
                    return;
                }
            }
            if (w > room) { size *= room / w; w = room; }
            Text(g, text, weight, size, x + (room - w) * align * .5f, cy + .356f * size, ink);
        }

        private void BoardForm(Canvas g, string text, float x, float cy, float w, float size, int ink, BoardLook b)
        {
            int start = (text ?? "").LastIndexOf('·') + 1;
            if (start > 0) while (start < text.Length && text[start] == ' ') start++;
            int n = (text?.Length ?? 0) - start;
            bool results = n is >= 2 and <= 6;
            for (int i = start; results && i < text.Length; i++) results = text[i] is '승' or '무' or '패';
            if (!results) { BoardWords(g, text, x, cy, w, size, 700, ink); return; }
            float cell = Math.Min(size + 3f, w * (start == 0 ? 1f : .6f) / n - 2f);
            if (start > 0)
            {
                string words = text.Substring(0, start);
                float prefix = Math.Min(w - n * (cell + 2f) - 5f, Measure(words, 700, size));
                BoardWords(g, words, x, cy, prefix, size, 700, ink);
                x += prefix + 5f;
            }
            for (int i = start; i < text.Length; i++, x += cell + 2f)
            {
                int block = text[i] == '승' ? 0x12704c : text[i] == '무' ? 0x566071 : 0xb12b36;
                BoardCell(g, b, x, cy - cell * .5f, cell, cell, block);
                BoardWords(g, text[i].ToString(), x, cy, cell, Math.Min(cell * .82f, 15f), 700, 0xffffff, 1);
            }
        }

        private static (float Width, int Count, float Split, float Lead, float Room, bool Turns,
            float Row, float X, float End, float W, float Start) LeagueLayout(Card c, BoardLook b)
        {
            float width = c.Tall ? Width : Width - PanelW;
            int count = c is Duel du ? du.Lines.Length : c is Table ta ? ta.Teams.Length : ((Grounds)c).Games.Length;
            float split = c is Duel ? width * .415f : c is Table ? width * .327f : width * .294f;
            if (count == 0 && c is Duel) split = width - 12f;
            float inset = b.Lean > 0f ? 15f : b.Id is "copa" or "road" or "roar" or "shield" ? 16f : 8f;
            float lead = 15f, room = split - lead - inset - 5f;
            bool turns = c.Turn >= 0 && c.Turn < c.Turns && c.Turns is >= 2 and <= 8;
            float listRoom = Height - (turns ? 17f : 8f), row = Math.Min(48f, listRoom / Math.Max(1, count));
            float x = split + Math.Max(14f, inset + 4f), end = width - (b.Id == "facup" ? 19f : 14f), w = end - x;
            float start = 4f + (listRoom - row * count) / 2f;
            return (width, count, split, lead, room, turns, row, x, end, w, start);
        }

        // Called with either the still or the list of moving parts. Geometry is shared so
        // crests, digit strips, score text and each bar's reveal use exactly the same anchors.
        private void LeaguePage(Card c, Tone tone, BoardLook b, string minute, Canvas g, List<Part> parts)
        {
            var (width, count, split, lead, room, turns, row, x, end, w, start) = LeagueLayout(c, b);
            if (g != null)
            {
                LeaguePlate(g, b, tone, split, start, row, count);
                float title = 16f + MinuteRoom(minute, tone) + 7f, titleWidth = lead + room - title;
                string tag = c.Tag ?? "";
                if (c is Grounds ground && tag == ground.Head) tag = "";
                int splitAt = tag.IndexOf(" · ", StringComparison.Ordinal);
                if (splitAt > 0 && Measure(tag, 750, 14f) > titleWidth)
                {
                    BoardWords(g, tag.Substring(splitAt + 3), lead, 28f, room, 14f, 650, b.Label);
                    tag = tag.Substring(0, splitAt);
                }
                BoardWords(g, tag, title, MinuteY(tone.Tall) + MinuteLine(tone) - 4.5f, titleWidth, c.Tall ? 17f : 15f, 750, b.Label);
            }
            if (turns && parts != null)
            {
                float firstDot = (count == 0 ? width / 2f : x + w / 2f) - DotStep * c.Turns / 2f;
                int active = count == 0 ? b.Label : b.Ink, idle = Mix(count == 0 ? b.Lead : b.Body, active, .28f);
                for (int i = 0; i < c.Turns; i++)
                {
                    bool on = i == c.Turn;
                    parts.Add(new Part { Id = on ? "here" : "turn" + i, Look = Look.Dot, Ink = on ? active : idle, Fill = (on ? active : idle) + 1,
                        Move = on ? Move.Glide : Move.None, X = firstDot + i * DotStep + (on ? 0f : 3f), Y = 94f, W = on ? 10f : 4f, H = 4f,
                        Dx = on && i > 0 ? -DotStep : 0f, At = .1f, For = .4f });
                }
            }

            if (c is Duel d)
            {
                float half = (room - 8f) / 2f;
                for (int side = 0; side < 2; side++)
                {
                    bool left = side == 0, quiet = left ? d.Lean < 0 : d.Lean > 0;
                    string value = left ? d.A : d.B, up = left ? d.UpA : d.UpB;
                    float at = lead + side * (half + 8f), size = quiet ? 29f : c.Tall ? 41f : 36f;
                    float measure = Measure(value, 900, size), taken = Math.Min(half * .45f, RiseW(up));
                    if (measure > half - taken) size *= (half - taken) / measure;
                    int color = quiet && Contrast(Mix(b.Label, b.Lead, .17f), b.Lead) >= 3.4 ? Mix(b.Label, b.Lead, .17f) : b.Label;
                    var strip = new Strip { Size = size, Gap = -.025f * size, Ink = color };
                    float line = 50f + .356f * size;
                    if (g != null)
                    {
                        float after = Figure(g, value, strip, at, line);
                        if (taken > 0f)
                        {
                            g.Box(after + 3f, line - 7f, 7f, 1.8f, color, color);
                            g.Box(after + 5.6f, line - 9.6f, 1.8f, 7f, color, color);
                            BoardWords(g, up, after + 11f, line - 6f, taken - 11f, 12f, 800, color);
                        }
                        BoardWords(g, left ? d.Us : d.Them, at + 21f, 83f, half - 21f, c.Tall ? 16f : 15f, 700, b.Label, 0, 29f);
                    }
                    else
                    {
                        Reels(parts, left ? "a" : "b", value, left ? d.WasA : d.WasB, strip, at, line, .1f);
                        parts.Add(Crest(left ? "us" : "them", left != d.Turned, at, 74.5f, 17f));
                    }
                }
            }
            else if (c is Table table)
            {
                float size = Math.Min(c.Tall ? 57f : 50f, (room - 26f) / Math.Max(.1f, Measure(table.Place, 900, 1f)));
                var strip = new Strip { Size = size, Gap = -1f, Ink = b.Label };
                float line = 59f + .356f * size;
                if (g != null)
                {
                    float after = Figure(g, table.Place, strip, lead, line);
                    Text(g, "위", 800, 20f, after + 4f, line, b.Label);
                }
                else Reels(parts, "p", table.Place, null, strip, lead, line, .1f);
            }
            else if (c is Grounds grounds && g != null)
            {
                bool subtitle = !string.IsNullOrEmpty(grounds.Sub);
                BoardWords(g, grounds.Head, lead, subtitle ? 47f : 59f, room, c.Tall ? 23f : 20f, 800, b.Label, 0, 36f);
                BoardWords(g, grounds.Sub, lead, 78f, room, 15f, 600, b.Label);
            }

            for (int i = 0; i < count; i++)
            {
                float cy = start + row * (i + .5f), size = Math.Min(row * .8f, c.Tall ? 18f : 16f);
                float badge = Math.Min(row - 4f, c.Tall ? 22f : 19f), dy = cy - badge * .5f;
                bool focus = c is Table t ? t.Teams[i].Us : c is Grounds m && m.Games[i].Lit;
                int ink = focus ? b.OnFocus : b.Ink;
                if (focus && g != null)
                {
                    BoardCell(g, b, x - 6f, cy - row / 2f + 1f, w + 12f, row - 2f, b.Focus);
                    if (b.Id == "nova") g.Box(x - 6f, cy - row / 2f + 1f, 3f, row - 2f, b.Fill, b.Fill);
                }
                switch (c)
                {
                    case Duel duel:
                    {
                        var l = duel.Lines[i];
                        if (l.Side != 0)
                        {
                            if (g != null) BoardForm(g, l.A, x + badge + 7f, cy, w - badge - 7f, size, ink, b);
                            else parts.Add(Crest("side" + l.Side, l.Side == 1, x, dy, badge));
                            continue;
                        }
                        float name = Has(l.Name) ? w * .21f : 0f, fig = Has(l.A) || Has(l.B) ? w * .17f : 0f;
                        float from = x + name + fig + 10f, bw = w - name - 2f * fig - 20f;
                        if (g != null)
                        {
                            BoardWords(g, l.Name, x, cy, name - 4f, size, 650, ink);
                            BoardWords(g, l.A, x + name, cy, fig, size, 800, ink, 2);
                            BoardWords(g, l.B, end - fig, cy, fig, size, 700, ink, 2);
                            BoardBar(g, b, from, cy, bw, l.Share / 100f, duel.Turned);
                        }
                        else parts.Add(new Part { Id = "bar" + i, Look = Look.Plain, Move = Move.Uncover, Ink = b.Ground(i),
                            X = from - 8f, Y = cy - 8f, W = bw + 16f, H = 16f, At = .1f + .07f * i, For = .72f });
                        break;
                    }
                    case Table standings:
                    {
                        var team = standings.Teams[i];
                        float rank = 28f, teamX = x + rank + (standings.Badges ? badge + 6f : 0f);
                        if (g != null)
                        {
                            float points = Math.Min(w * .32f, Measure(team.Points, 800, size) + 5f);
                            BoardWords(g, team.Place, x, cy, rank - 4f, size, 800, ink, 1);
                            BoardWords(g, team.Name, teamX, cy, end - points - 5f - teamX, size, focus ? 800 : 650, ink);
                            BoardWords(g, team.Points, end - points, cy, points, size, 800, ink, 2);
                        }
                        else if (standings.Badges) parts.Add(new Part { Id = "club" + team.Name, Look = focus ? Look.OurCrest : Look.Club, Face = team.Name,
                            Ink = team.Ink, Move = Move.Pop, X = x + rank, Y = dy, W = badge, H = badge, At = .1f + .08f * i, For = .3f });
                        break;
                    }
                    case Grounds other:
                    {
                        var game = other.Games[i];
                        if (g != null)
                        {
                            float big = Math.Min(row * .65f, size * 1.3f), score = Math.Min(w * .32f, Measure(game.Score, 900, big) + 12f);
                            float edge = other.Badges ? badge + 6f : 0f, side = (w - score) / 2f - edge;
                            BoardWords(g, game.SayHome ?? game.Home, x + edge, cy, side, size, 700, ink, 0, row - 5f);
                            BoardWords(g, game.Score, x + (w - score) / 2f, cy, score - 1f, big, 900, ink, 1);
                            BoardWords(g, game.SayAway ?? game.Away, end - edge - side, cy, side, size, 700, ink, 2, row - 5f);
                        }
                        else if (other.Badges) for (int j = 0; j < 2; j++)
                        {
                            string club = j == 0 ? game.Home : game.Away;
                            parts.Add(new Part { Id = "club" + club, Look = Look.Club, Face = club, Ink = j == 0 ? game.Ink : game.Ink2,
                                Move = Move.Pop, X = j == 0 ? x : end - badge, Y = dy, W = badge, H = badge, At = .1f + .08f * i, For = .3f });
                        }
                        break;
                    }
                }
            }
        }
    }
}
