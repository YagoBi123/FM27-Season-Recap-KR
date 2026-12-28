using System;
using System.Collections.Generic;
using static SeasonReview.CastInk;

namespace SeasonReview
{
    /// <summary>cast-run-v1 (jacob 12-27, card "45번과 47번"): "컵에서 여기까지 온 길", once in the first half of a cup match, where a league match has its table. Our ties of this cup climb towards the cup.
    /// Rows: A = the stage, B = the score, C = 승부차기 or 합계; On 0 = won, 1 = today, 2 = still to come; the last one is the final. Tag = the name of the cup, League = its id. The page decides (live/mod-bcast.js),
    /// from results Yagobi has on file only.</summary>
    internal sealed class CastRun : CastTable
    {
        internal const float Wide = 372, High = 186;
        internal CastRun() { Kind = "run"; Length = 8f; }

        private readonly record struct Skin(int Back, int Head, int HeadTo, int Tag, int Ink, int Dim, int Way, int Hot, float Round);
        private static Skin Of(string id, CastTone c) => id switch   // drawn by us after what the 2026/27 broadcasts look like; colours only, no mark of theirs
        {
            "fa" => new(0xffffff, 0xd9231c, 0xd9231c, 0xffffff, 0x14161c, 0x59606d, 0xd9231c, 0xc41d17, 0f), "lc" => new(0x0c1b16, 0x0e7a43, 0x0e7a43, 0xffffff, 0xffffff, 0xb3c7bd, 0x2fcf7c, 0x7df0b2, 4f),
            "cdr" => new(0x0d1430, 0xb80f2a, 0xb80f2a, 0xffffff, 0xffffff, 0xb9c0d8, 0xf04a5f, 0xf0c14b, 0f), "dfb" => new(0x012023, 0x034c43, 0x034c43, 0xc3eedd, 0xffffff, 0xa5cbbf, 0xd2a94e, 0x9ff0cf, 0f),
            "cit" => new(0xffffff, 0x0b7a41, 0x0b7a41, 0xffffff, 0x10231a, 0x55655a, 0x0b7a41, 0xc0272d, 4f), "ucl" => new(0x050a3a, 0x0014f1, 0x010d93, 0xffffff, 0xffffff, 0xb6c0f2, 0x5fa8ff, 0x9fd4ff, 6f),
            "uel" => new(0x101012, 0x26262a, 0x26262a, 0xffffff, 0xffffff, 0xb9b9c0, 0xff7a1a, 0xff9a4d, 0f), "ecl" => new(0x101012, 0x26262a, 0x26262a, 0xffffff, 0xffffff, 0xb9b9c0, 0x2fdc6e, 0x6ff09c, 8f),
            _ => new(Mix(c.Deep, c.Main, .5f), c.From, c.To, c.On, c.Text, c.Dim, c.To, 0xffc94d, 10f),
        };

        internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
        {
            const float head = 36, cup = 44, left = 38, right = 40; var s = Of(S.League, c); int n = S.Rows.Count, now = Math.Max(0, S.Rows.FindIndex(r => r.On == 1)); bool final = now == n - 1, own = Has.Contains("#p");
            float e = Ease(t, 0, .35f), x = 14 - 40 * (1 - e), y = 620 - High, step = (Wide - left - right) / Math.Max(1, n - 1), low = y + 130, rise = 44f / Math.Max(1, n - 1); int soft = Mix(s.Back, s.Dim, .55f);
            k.Card(14, y, Wide, High); k.Box(x, y, Wide, High, s.Round, s.Back, e);
            if (s.Head == s.HeadTo) k.Box(x, y, Wide, head, s.Round, s.Round, 0, 0, s.Head, e); else k.Band(x, y, Wide, head, s.Round, false, s.Head, s.HeadTo, e);
            if (s.Head == 0x26262a) k.Box(x, y + head, Wide, 3, 0, s.Way, e);
            k.Say(S.Title, x + 13, y + head / 2, 170, 18.5f, s.Tag, e); k.Say(S.Tag, x + 190, y + head / 2, Wide - 203, 16.5f, s.Tag, e, 1);
            float X(float i) => x + left + i * step; float Y(float i) => low - i * rise;
            float run = (final ? now - cup * .5f / step : now) * Ease(t, .5f, 1.1f);   // the way is walked again, up to today
            for (float d = now + .16f; d < n - 1 - cup * .5f / step; d += 9f / step) k.Dot(X(d), Y(d), 2.1f, soft, Ease(t, 1.5f, .4f));   // still to come
            if (run > .01f) { k.Start(); k.To(X(0), Y(0)); k.To(X(run), Y(run)); k.Stroke(s.Way, e, 4.5f); }
            for (int i = 0; i < n; i++)
            {
                var r = S.Rows[i]; bool today = i == now, last = i == n - 1; float a = e * (today ? Ease(t, 1.3f, .3f) : i < now ? Seg(run, i - .25f, .25f) + (i == 0 ? 1 : 0) : Ease(t, 1.6f, .4f)), px = X(i), py = Y(i); a = Math.Min(e, a);
                float room = Math.Min(step - 5, 2 * Math.Min(px - x, x + Wide - px) - 4);
                if (last) { if (own) k.Show("#p", px - cup / 2, py - cup / 2 - 7, cup, cup, 0, a); else Cup(k, px, py - 5, final ? s.Hot : s.Ink, a); }
                else { k.Dot(px, py, today ? 9.5f : 8f, s.Way, a); if (!today) k.Dot(px, py, i < now ? 4.4f : 5.4f, s.Back, a); }
                if (i <= now) k.Say(today ? "오늘" : r.B, px - room / 2, py - (last ? 40 : 22), room, today ? 18f : 19f, today ? s.Hot : s.Ink, a, 0);
                k.Say(r.A, px - room / 2, py + 25, room, 14f, today ? s.Ink : s.Dim, a, 0); if (r.C.Length > 0) k.Say(r.C, px - room / 2, py + 42, room, 13f, s.Hot, a, 0);
            }
        }

        // A plain cup of our own, for whoever has no picture of the trophy.
        private static void Cup(CastInk k, float x, float y, int rgb, float a)
        {
            k.Start(); foreach (var (u, v) in new[] { (-11f, -15f), (11f, -15f), (10f, -4f), (6f, 3f), (2.4f, 6f), (2.4f, 11f), (8f, 12.5f), (8f, 16f), (-8f, 16f), (-8f, 12.5f), (-2.4f, 11f), (-2.4f, 6f), (-6f, 3f), (-10f, -4f) }) k.To(x + u, y + v); k.Fill(rgb, a);
            foreach (int way in new[] { -1, 1 }) { k.Start(); foreach (var (u, v) in new[] { (10.5f, -12f), (17f, -12f), (15.5f, -5f), (9f, -1f) }) k.To(x + way * u, y + v); k.Stroke(rgb, a, 2.6f); }
        }
    }
}
