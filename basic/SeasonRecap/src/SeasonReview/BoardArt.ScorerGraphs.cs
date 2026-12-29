using System;

namespace SeasonReview
{
    internal sealed partial class BoardArt
    {
        // Shared by the small comparison graphs and the scoring race under the card.
        private static void CastMeter(Canvas c, string id, float x, float y, float w, float h, float ratio, int track, int ink)
        {
            ratio = Clamp(ratio);
            if (id is "liga" or "seri" or "shield" or "pokal")
            {
                int n = Math.Max(1, (int)(w / 10f)); float step = w / n;
                for (int i = 0; i < n; i++)
                {
                    float p = Clamp(n * ratio - i), u = x + i * step, span = step - 1.8f;
                    if (id == "shield") { c.Disc(u + span / 2, y + h / 2, Math.Min(h, span) / 2, Mix(track, ink, p)); continue; }
                    float lean = id == "liga" ? 0 : 2;
                    CastField(c, u, y, span, h, track, id, lean);
                    if (p > 0) CastField(c, u, y, span * p, h, ink, id, Math.Min(lean, p * span * .4f));
                }
                return;
            }
            if (id == "dsc")
            {
                for (int i = 0; i < 3; i++)
                {
                    float u = x + 2 - i, v = y + i * h / 3;
                    c.Box(u, v, w - 2, h / 3 - .5f, track, track);
                    int colour = ink == 0xc50000 ? i == 0 ? 0x15171b : i == 1 ? 0xdd0000 : 0xe0b000 : ink;
                    c.Box(u, v, (w - 2) * ratio, h / 3 - .5f, colour, colour);
                }
                return;
            }
            if (id is "coppa" or "sci")
            {
                for (int i = 0; i < 24; i++)
                {
                    float a = i / 24f, b = (i + 1) / 24f;
                    c.Stroke(x + a * w, y + h * .5f + MathF.Sin(i * MathF.PI * .25f) * 2, x + b * w, y + h * .5f + MathF.Sin((i + 1) * MathF.PI * .25f) * 2, 3.7f, a < ratio ? ink : track);
                }
                return;
            }
            if (id == "nova") { h = 3.5f; y += 2; }
            float shape = id switch { "isle" => 3, "roar" => 2, "road" or "copa" => h * .5f, _ => 0 };
            CastField(c, x, y, w, h, track, id == "isle" ? "seri" : id, shape);
            if (ratio > 0) CastField(c, x, y, w * ratio, h, ink, id == "isle" ? "seri" : id, Math.Min(shape, w * ratio / 2));
            if (id == "copa") c.Disc(x + ratio * (w - h) + h / 2, y + h / 2, h / 2 + 1, ink);
        }

        internal sealed partial class Scorer
        {
            private static bool CastGraph(BoardArt art, Canvas g, Kit k, Pic p, float x, float y, float w)
            {
                string id = k.Wear.Wear;
                if (p.Kind is "climb" or "heap")
                {
                    int n = p.On.Length;
                    float slot = Math.Min(32f, w / Math.Max(1, n));
                    for (int i = 0; i < n; i++)
                    {
                        bool last = i == n - 1; float h = Step(p, i), u = x + i * slot, b = slot - 3, cy = y + 41 - h - 8;
                        int ink = last ? k.Gold : Mix(k.Old, k.Quiet, i * .22f), text = k.Ink;
                        switch (id)
                        {
                            case "road":
                            case "copa":
                                float r = Math.Min(b * .5f, 8 + h * .29f); cy = y + 22;
                                g.Disc(u + b / 2, cy, r, ink); text = Against(ink); break;
                            case "liga":
                            case "roar":
                            case "bund":
                            case "lcup":
                                h = Math.Min(b + 6, h + 12); cy = y + 40 - h * .5f;
                                CastField(g, u, y + 40 - h, b, h, id == "bund" && !last ? 0x1d1d1d : ink, id, id == "roar" ? 6 : id == "lcup" ? 3 : 0);
                                text = id == "bund" && !last ? 0xffffff : Against(ink); break;
                            case "pokal":
                            case "shield":
                                int steps = (int)(h / 5) + 1; cy = y + 35 - steps * 5;
                                for (int q = 0; q < steps; q++) CastField(g, u, y + 38 - q * 5, b, 4, ink, id, id == "pokal" ? 2 : 1);
                                break;
                            case "nova": g.Box(u + b / 2 - 1.5f, y + 41 - h, 3, h, ink, ink); break;
                            case "sce":
                                float rise = Math.Min(b * .48f, h * .55f);
                                g.Disc(u + b * .5f, y + 40, rise, last ? k.Accent : ink); g.Box(u, y + 40, b, rise + 1, k.Cell, k.Cell);
                                g.Box(u, y + 40, b, 2, k.Gold, k.Gold); cy = y + 32 - rise; break;
                            default:
                                float lean = id is "seri" or "dsc" ? h * .2f : id == "sci" ? 2 : 0;
                                if (id == "coppa") ink = last ? 0x08753a : i == 0 ? 0xe3342f : 0xffc61a;
                                CastField(g, u, y + 41 - h, b, h, ink, id, lean); break;
                        }
                        CastText(art, g, Num(p.On[i]), 800, 14, u, cy, b, text, .5f);
                    }
                    return true;
                }
                if (p.Kind == "big")
                {
                    CastText(art, g, p.A + (p.B == "" ? "" : " " + p.B), 900, 28, x, y + 21, w, k.Gold); return true;
                }
                if (p.Kind == "two")
                {
                    for (int i = 0; i < 2; i++)
                    {
                        CastMeter(g, id, x, y + 6 + i * 21, w * .63f, 9, (i == 0 ? p.P : p.Q) / 100f, k.Old, i == 0 ? k.Quiet : k.Gold);
                        CastText(art, g, i == 0 ? p.A : p.B, 800, 14, x + w * .68f, y + 10 + i * 21, w * .32f, k.Ink);
                    }
                    return true;
                }
                if (p.Kind != "ring") return false;
                float v = p.P / 100, mx = x + 21, my = y + 21;
                bool below = false;
                switch (id)
                {
                    case "liga":
                        for (int i = 0; i < 25; i++)
                        {
                            int paint = Mix(k.Old, k.Accent, Clamp(25 * v - i));
                            g.Box(x + (i % 5) * 8, y + (i / 5) * 8, 6.6f, 6.6f, paint, paint);
                        }
                        break;
                    case "lcup":
                    case "sci":
                        CastField(g, x + 3, y + 2, 34, 38, k.Old, id, 3);
                        if (v > 0) CastField(g, x + 3, y + 40 - 38 * v, 34, 38, id == "lcup" ? k.Gold : k.Accent, id, 3);
                        break;
                    case "roar":
                    case "sce":
                        for (int i = 0; i < 24; i++)
                        {
                            float a = id == "sce" ? MathF.PI : -MathF.PI * .625f, b = (id == "sce" ? MathF.PI : 2 * MathF.PI) / 24;
                            float yy = my + (id == "sce" ? 10 : 0);
                            g.Stroke(mx + 16 * MathF.Cos(a + i * b), yy + 16 * MathF.Sin(a + i * b), mx + 16 * MathF.Cos(a + (i + 1) * b), yy + 16 * MathF.Sin(a + (i + 1) * b), 5, i < 24 * v ? k.Accent : k.Old);
                        }
                        if (id == "sce") g.Box(x, my + 12, 42, 2, k.Gold, k.Gold);
                        break;
                    case "pokal":
                        for (int i = 0; i < 10; i++) CastField(g, x + i / 5 * 21, y + 34 - i % 5 * 8, 19, 6, Mix(k.Old, k.Gold, Clamp(10 * v - i)), id, 3);
                        break;
                    case "isle":
                    case "nova":
                    case "road":
                    case "copa":
                        g.Ring(mx, my, 20, id == "nova" ? 2.4f : 5, v, id == "isle" || id == "copa" ? k.Accent : k.Gold, k.Old);
                        if (id == "copa") g.Disc(mx + 17 * MathF.Sin(v * 2 * MathF.PI), my - 17 * MathF.Cos(v * 2 * MathF.PI), 3, 0xffffff);
                        break;
                    default:
                        below = true;
                        if (id == "bund")
                        {
                            float tw = Math.Min(64, w * .65f);
                            g.Box(x, y, tw, 31, 0x1d1d1d, 0x1d1d1d);
                            CastText(art, g, p.A, 900, 24, x + 3, y + 15, tw - 6, 0xffffff, .5f);
                            CastMeter(g, id, x + tw + 5, y + 22, w - tw - 6, 8, v, k.Old, k.Gold); return true;
                        }
                        CastMeter(g, id, x, y + 31, w, id == "dsc" ? 11 : 7, v, k.Old, k.Gold); break;
                }
                CastText(art, g, p.A, 800, below ? 26 : 24, x + (below ? 0 : 49), y + (below ? 14 : 21), w - (below ? 0 : 49), k.Ink);
                return true;
            }
        }
    }
}
