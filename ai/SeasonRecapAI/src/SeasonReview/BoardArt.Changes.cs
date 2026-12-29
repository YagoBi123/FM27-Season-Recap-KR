using System;
using Step = SeasonReview.BoardArt.ChangeSet.Change;
using Effect = SeasonReview.BoardArt.ChangeSet.Action;

namespace SeasonReview
{
    internal sealed partial class BoardArt
    {
        internal ChangeSet MotionChanges(Card previous, Card card, Tone tone, string minute, Part[] current = null)
        {
            var b = BoardLook.Of(tone);
            var plan = new ChangeSet(b, card.Tall ? Width : Width - PanelW);
            if (b.Id == null || previous != null && (previous.GetType() != card.GetType() || previous.Tall != card.Tall))
                return plan;

            if (card is Grounds games)
            {
                if (previous is Grounds old) ScoreChanges(plan, old, games, b);
                return plan;
            }
            if (card is Table table && previous is Table last) RankChanges(plan, last, table, b);
            if (card is Chase chase && previous is Chase race && RaceChanges(plan, race, chase, tone)) return plan;
            if (card is Duel duel)
            {
                if (previous is Duel was && (was.Turned != duel.Turned || was.Us != duel.Us || was.Them != duel.Them)) return plan;
                DuelChanges(plan, previous as Duel, duel, b);
            }
            if (previous == null) return plan;
            current ??= Dressed(card, tone, minute);
            var before = Dressed(previous, tone, minute);
            foreach (var p in current)
            {
                if (p.Look != Look.Reel) continue;
                Part from = default;
                foreach (var old in before) if (old.Look == Look.Reel && old.Id == p.Id) { from = old; break; }
                if (from.Face == p.Face) continue;
                float width = DigitWidth(p, current);
                plan.Add(new Step { How = Effect.Digit, X = p.X, Y = p.Y, W = width, H = p.H,
                    FromX = from.X, FromY = from.Y, FromW = DigitWidth(from, before), FromH = from.H,
                    Ink = card is Duel or Table ? b.Lead : tone.Plate(p.X / Width) });
            }
            return plan;

            float DigitWidth(Part p, Part[] parts)
            {
                if (p.Face == null) return 0f;
                float width = Math.Min(p.W, Measure(p.Face, 900, p.H / 1.16f));
                foreach (var next in parts)
                    if (next.Look == Look.Reel && next.Y == p.Y && next.X > p.X) width = Math.Min(width, next.X - p.X);
                return width;
            }
        }

        private static void RankChanges(ChangeSet plan, Table was, Table now, BoardLook b)
        {
            if (!int.TryParse(was.Place, out int a) || !int.TryParse(now.Place, out int z) || z < 1 || a <= z) return;
            int ours = Array.FindIndex(now.Teams, static m => m.Us);
            int old = Array.FindIndex(was.Teams, static m => m.Us);
            if (ours < 0 || old < 0 || !Has(now.Teams[ours].Name) || was.Teams[old].Name != now.Teams[ours].Name) return;

            // Even a sliding three-team window must contain a known team we have passed.
            int bottom = ours;
            for (int i = ours + 1; i < now.Teams.Length; ++i)
            {
                var rival = now.Teams[i];
                if (!Has(rival.Name) || rival.Us) continue;
                for (int j = 0; j < old; ++j)
                    if (was.Teams[j].Name == rival.Name && !was.Teams[j].Us) bottom = i;
            }
            if (bottom <= ours) return;
            var l = LeagueLayout(now, b);
            float x = l.X - 7, w = l.W + 14, top = l.Start + l.Row * ours;
            plan.Add(new Step { How = Effect.Clear, X = x, Y = top, W = w, H = l.Row * (bottom - ours + 1), Ink = b.Body });
            for (int i = bottom; i >= ours; --i)
                plan.Add(new Step { How = Effect.Rank, X = x, Y = l.Start + i * l.Row, W = w, H = l.Row,
                    Offset = (i == ours ? bottom - ours : -1) * l.Row, First = i == ours });
        }

        private static bool RaceChanges(ChangeSet plan, Chase was, Chase now, Tone tone)
        {
            static string Player(Chase.Man m) => Has(m.Who) ? m.Who : m.Name;
            if (was.Men.Length != now.Men.Length || now.Men.Length is < 2 or > 3) return false;
            Span<int> start = stackalloc int[3];
            int leader = -1;
            for (int i = 0; i < now.Men.Length; ++i)
            {
                var m = now.Men[i];
                string who = Player(m);
                if (!Has(who)) return false;
                int before = -1;
                for (int j = 0; j < was.Men.Length; ++j)
                    if (who == Player(was.Men[j]) && m.Ours == was.Men[j].Ours)
                    {
                        if (before >= 0) return false;
                        before = j;
                    }
                if (before < 0) return false;
                for (int j = 0; j < i; ++j) if (start[j] == before) return false;
                start[i] = before;
                if (m.Ours && before > i && m.Place > 0 && was.Men[before].Place > m.Place && m.Goals >= was.Men[before].Goals) leader = i;
            }
            if (leader < 0) return false;
            float k = now.K, cell = ((now.End - 436f) / 3f + 142.6f) * k, step = cell + 4f * k;
            float x = now.Tall ? now.AtX(10) : 10, y = now.Tall ? now.AtY(31) : 31;
            plan.Add(new Step { How = Effect.Clear, X = x, Y = y, W = step * now.Men.Length - 4 * k, H = 66 * k, Ink = tone.Plate(.5f) });
            for (int i = 0; i <= now.Men.Length; ++i)
            {
                if (i == leader) continue;
                int j = i == now.Men.Length ? leader : i;
                plan.Add(new Step { How = Effect.Pass, X = x + step * j, Y = y, W = cell, H = 66 * k,
                    Offset = (start[j] - j) * step, First = j == leader });
            }
            return true;
        }

        private void ScoreChanges(ChangeSet plan, Grounds was, Grounds now, BoardLook b)
        {
            var a = LeagueLayout(was, b);
            var l = LeagueLayout(now, b);
            for (int i = 0; i < now.Games.Length; ++i)
            {
                var m = now.Games[i];
                if (!Has(m.Home) || !Has(m.Away) || !Read(m.Score, out int h, out int v)) continue;
                int index = -1;
                for (int j = 0; j < was.Games.Length; ++j)
                    if (was.Games[j].Home == m.Home && was.Games[j].Away == m.Away)
                    {
                        if (index >= 0) { index = -1; break; }
                        index = j;
                    }
                for (int j = 0; index >= 0 && j < now.Games.Length; ++j)
                    if (j != i && now.Games[j].Home == m.Home && now.Games[j].Away == m.Away) index = -1;
                if (index < 0 || !Read(was.Games[index].Score, out int oh, out int ov) || h < oh || v < ov || h == oh && v == ov) continue;
                float w = Cell(m.Score, l.W, l.Row), old = Cell(was.Games[index].Score, a.W, a.Row);
                plan.Add(new Step { How = Effect.Score, X = l.X + (l.W - w) / 2, Y = l.Start + i * l.Row, W = w, H = l.Row,
                    FromX = a.X + (a.W - old) / 2, FromY = a.Start + index * a.Row, FromW = old, FromH = a.Row });
            }
            float Cell(string score, float width, float row)
            {
                float size = Math.Min(row * .8f, now.Tall ? 18f : 16f);
                return Math.Min(width * .32f, Measure(score, 900, Math.Min(row * .65f, size * 1.3f)) + 12f);
            }
            static bool Read(string text, out int home, out int away)
            {
                home = away = -1;
                if (string.IsNullOrWhiteSpace(text)) return false;
                int cut = text.IndexOfAny(new[] { ':', '-', '–' });
                return cut > 0 && int.TryParse(text.AsSpan(0, cut), out home) && int.TryParse(text.AsSpan(cut + 1), out away) &&
                    home >= 0 && away >= 0;
            }
        }

        private void DuelChanges(ChangeSet plan, Duel was, Duel now, BoardLook b)
        {
            var l = LeagueLayout(now, b);
            for (int i = 0; i < now.Lines.Length; ++i)
            {
                var line = now.Lines[i];
                bool known = was != null && i < was.Lines.Length && line.Side == was.Lines[i].Side && line.Name == was.Lines[i].Name;
                float cy = l.Start + l.Row * (i + .5f);
                if (line.Side == 0)
                {
                    if (!known || now.Lines.Length != was.Lines.Length || l.Row != LeagueLayout(was, b).Row) continue;
                    float name = Has(line.Name) ? l.W * .21f : 0, fig = Has(line.A) || Has(line.B) ? l.W * .17f : 0;
                    float from = l.X + name + fig + 10f, w = l.W - name - 2 * fig - 20;
                    float left = Clamp(was.Lines[i].Share / 100f), right = Clamp(line.Share / 100f);
                    if (left != right)
                        plan.Add(new Step { How = Effect.Bar, X = from + w * Math.Min(left, right), Y = cy - 8,
                            W = w * Math.Abs(right - left), H = 16, First = right > left });
                    continue;
                }
                string text = line.A;
                if (!Has(text) || known && text == was.Lines[i].A) continue;
                int start = text.LastIndexOf('·') + 1;
                if (start > 0) while (start < text.Length && text[start] == ' ') ++start;
                int n = text.Length - start;
                if (n is < 2 or > 6) continue;
                bool results = true;
                for (int j = start; j < text.Length; ++j) results &= text[j] is '승' or '무' or '패';
                if (!results) continue;

                float size = Math.Min(l.Row * .8f, now.Tall ? 18 : 16);
                float edge = Math.Min(l.Row - 4, now.Tall ? 22 : 19) + 7;
                float x = l.X + edge, room = l.W - edge;
                float cell = Math.Min(size + 3, room * (start == 0 ? 1 : .6f) / n - 2);
                if (start > 0) x += Math.Min(room - n * (cell + 2) - 5, Measure(text.Substring(0, start), 700, size)) + 5;
                plan.Add(new Step { How = Effect.Clear, X = x, Y = cy - cell / 2, W = n * (cell + 2) - 2, H = cell, Ink = b.Ground(i) });
                for (int j = 0; j < n; ++j)
                    plan.Add(new Step { How = Effect.Result, X = x + j * (cell + 2), Y = cy - cell / 2, W = cell, H = cell,
                        First = j == n - 1, Delay = .19f * j / (n - 1) });
            }
        }
    }
}