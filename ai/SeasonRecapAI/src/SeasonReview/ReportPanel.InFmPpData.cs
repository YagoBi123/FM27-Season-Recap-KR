using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.Threading.Tasks;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // One outstanding sample per board. Only this detached, fully managed snapshot
        // crosses the thread boundary. No links back to the panel, its buffers or LiveHub.
        private sealed class PpData
        {
            internal LiveMatch.Detail Detail;
            internal readonly LiveMatch.PlayerSnap[] Players = new LiveMatch.PlayerSnap[24];
            internal readonly string[] Fallback = new string[24], Full = new string[24], Sent = new string[11];
            internal readonly int[] Order = new int[24], Group = new int[24], TopOrder = new int[3];
            internal readonly string[] Position = new string[24], Display = new string[24], Summary = new string[24],
                Fitness = new string[24], Rating = new string[24], Word = new string[24];
            internal readonly byte[] Tone = new byte[24];
            internal readonly int[] SubOff = new int[PpMaxSubLines], SubOn = new int[PpMaxSubLines], SubMin = new int[PpMaxSubLines];
            internal int Total, Best, Count, Pairs;
            internal bool Four, ByRating, Body, ViewHome, ViewOurs, Held;
            internal string Home, Away, Hs, As, Min;
            internal double WorkerMs;
            internal string LeftGoals, RightGoals;
            internal DateTime NextAt;
            internal PpFour.Mark Last;
            internal string Ticker;
            internal readonly Pp4Events[] Marks = new Pp4Events[24];
            internal readonly string[] ShortNames = new string[24];
            internal readonly Dictionary<string, string> Aliases = new(StringComparer.Ordinal);
            internal readonly HashSet<string> Playing = new(StringComparer.OrdinalIgnoreCase);

            internal PpData Shape()
            {
                long start = Stopwatch.GetTimestamp();
                if (Four)
                {
                    Best = SortPp4(Total);
                }
                else SortMix();
                var men = ViewHome ? Detail.hMen : Detail.aMen;
                int cursor = 0;
                for (int i = 0; i < Total; i++)
                {
                    var p = Players[i];
                    Playing.Add(p.Name?.Trim());
                    Playing.Add(Full[i]);
                    Display[i] = PpResolvedName(Full[i]);
                    string cond = p.Cond > 0 ? Math.Min(100, p.Cond).ToString(CultureInfo.InvariantCulture) : "–";
                    Fitness[i] = Four ? cond : PpTabDigits(cond, "0.56em");
                    Rating[i] = PpTabDigits(p.Rating > 0 ? p.Rating.ToString("0.0", CultureInfo.InvariantCulture) : "–",
                        Four ? "0.57em" : "0.58em");
                    if (Body)
                    {
                        Tone[i] = PpBodyTone(p.Body);
                        Word[i] = PpBodyShort(p.Body, Tone[i]);
                    }
                    if (!Four) continue;
                    ShortNames[i] = PpResolvedShortName(Full[i]);
                    // CopySideMen skips gaps. Keep the extra-stat cursor in lockstep.
                    while (men != null && cursor < men.Count && string.IsNullOrWhiteSpace(men[cursor]?.name)) cursor++;
                    var extra = men != null && cursor < men.Count ? men[cursor++] : null;
                    Summary[i] = P4Summary(p, extra, Position[i], PpFour.Group(Position[i], false), P4On(i, p) > 0);
                }
                if (Four)
                {
                    var goals = PpFour.Events(Detail, Hs, As, Mark);
                    LeftGoals = ViewHome ? goals.Home : goals.Away;
                    RightGoals = ViewHome ? goals.Away : goals.Home;
                }
                WorkerMs = (Stopwatch.GetTimestamp() - start) * 1000d / Stopwatch.Frequency;
                return this;
            }

            // Preserve the original ambiguity rules: prefer one exact name, else
            // accept only one unique abbreviated hit. Never resolve via live state here.
            private int PlayerIndex(string raw)
            {
                if (string.IsNullOrWhiteSpace(raw)) return -1;
                if (!Aliases.TryGetValue(raw, out string name)) name = raw;
                int exact = -1, match = -1;
                for (int i = 0; i < Total; i++)
                {
                    if (string.Equals(name, Players[i].Name, StringComparison.OrdinalIgnoreCase))
                        exact = exact == -1 ? i : -2;
                    else if (exact == -1 && (string.Equals(Display[i], raw, StringComparison.OrdinalIgnoreCase) ||
                        string.Equals(ShortNames[i], raw, StringComparison.OrdinalIgnoreCase)))
                        match = match == -1 ? i : -2;
                }
                return exact == -1 ? match : exact;
            }

            private void Mark(PpFour.Mark mark)
            {
                Last = mark;
                Ticker = mark.Body;
                if (mark.Home != ViewHome || mark.Source == null) return;
                int player = PlayerIndex(mark.Source.p);
                if (player < 0) return;
                if (mark.Label == "골!")
                {
                    if (++Marks[player].Goals == 3) Ticker = Ticker.Insert(mark.Name.Length, " 해트트릭 완성");
                }
                else if (mark.Label == "경고") Marks[player].Yellow = " " + mark.Time;
                else if (mark.Label == "퇴장") Marks[player].Red = " " + mark.Time;
            }

            private int SortPp4(int total)
            {
                Array.Fill(TopOrder, -1);
                bool Ahead(int a, int b)
                {
                    if (b < 0) return true;
                    var x = Players[a]; var y = Players[b];
                    if (x.Rating != y.Rating) return x.Rating > y.Rating;
                    if (x.Goals != y.Goals) return x.Goals > y.Goals;
                    return x.Assists > y.Assists;
                }
                bool Before(int a, int b)
                {
                    int ga = Group[a], gb = Group[b];
                    if (ga != gb && (!ByRating || ga == 5 || gb == 5)) return ga < gb;
                    return ByRating && Ahead(a, b);
                }
                for (int i = 0; i < total; i++)
                {
                    var p = Players[i];
                    string pos = PpMatchPos(p.PosMask);
                    // If FM omitted an incoming player's position, inherit only an unambiguous slot.
                    if (pos == null && i >= 11 && (p.On > 0 || p.Mt > 0))
                    {
                        int slot = -1, minute = p.On > 0 ? p.On : p.Mt;
                        for (int j = 0; j < total; j++)
                        {
                            var gone = Players[j];
                            if (i == j || !gone.SubbedOff || gone.Red || (gone.Off > 0 ? gone.Off : gone.Mt) != minute) continue;
                            if (slot >= 0) { slot = -1; break; }
                            slot = j;
                        }
                        if (slot >= 0) pos = PpMatchPos(Players[slot].PosMask);
                    }
                    pos ??= Fallback[i];
                    Position[i] = pos ?? "";
                    Group[i] = PpFour.Group(pos, p.SubbedOff && (!p.Red || p.Off > 0));
                    int k = i;
                    while (k > 0 && Before(i, Order[k - 1])) { Order[k] = Order[k - 1]; --k; }
                    Order[k] = i;
                    if (p.Rating <= 0 || Group[i] == 5 || p.Red) continue;
                    for (int rank = 0; rank < 3; rank++)
                    {
                        if (!Ahead(i, TopOrder[rank])) continue;
                        for (int j = 2; j > rank; j--) TopOrder[j] = TopOrder[j - 1];
                        TopOrder[rank] = i;
                        break;
                    }
                }
                return TopOrder[0];
            }

            private void SortMix()
            {
                int total = Total;
                bool spoilerHeld = Held;
                // ppmix-v1: select '오늘의 선수' (highest-rated player on the viewed side; goals/assists tie-breaker)
                int mvpIdx = 0;
                float bestRt = -1f;
                int bestG = -1, bestA = -1;
                for (int i = 0; i < total; i++)
                {
                    var cand = Players[i];
                    float rt = cand.Rating;
                    int g = spoilerHeld ? 0 : cand.Goals;
                    int a = spoilerHeld ? 0 : cand.Assists;
                    if (rt > bestRt + 0.001f || (Math.Abs(rt - bestRt) <= 0.001f && (g > bestG || (g == bestG && a > bestA))))
                    {
                        bestRt = rt; bestG = g; bestA = a; mvpIdx = i;
                    }
                }
                Best = mvpIdx;
                int count = 0;
                var mask = new int[Players.Length];
                var groups = new byte[PpMaxRows];
                PpWebOrder(total, PpMaxRows, ref count, mask);
                Count = count;
                bool sortByRat = ByRating;
                for (int r = 0; r < count; r++)
                {
                    int idx = Order[r];
                    var p = Players[idx];
                    string posCode = Position[idx] = PpMatchPos(mask[idx]) ?? Fallback[idx]
                        ?? (p.No > 0 ? "#" + p.No.ToString(CultureInfo.InvariantCulture) : "-");
                    groups[r] = PpLineGroupOf(posCode, r == 0 ? (byte)0 : groups[r - 1]);
                }

                if (sortByRat)
                {
                    for (int i = 1; i < count; i++)
                    {
                        int cur = Order[i]; byte cg = groups[i]; int j = i - 1;
                        while (j >= 0 && (Players[Order[j]].SubbedOff == Players[cur].SubbedOff) && Players[Order[j]].Rating < Players[cur].Rating)
                        {
                            Order[j + 1] = Order[j]; groups[j + 1] = groups[j]; j--;
                        }
                        Order[j + 1] = cur; groups[j + 1] = cg;
                    }
                }
                else
                {
                    for (int i = 1; i < count; i++)
                    {
                        int cur = Order[i]; byte cg = groups[i]; int j = i - 1;
                        while (j >= 0 && !Players[Order[j]].SubbedOff && (Players[cur].SubbedOff ? false : groups[j] > cg))
                        {
                            Order[j + 1] = Order[j]; groups[j + 1] = groups[j]; j--;
                        }
                        Order[j + 1] = cur; groups[j + 1] = cg;
                    }
                }
            }

            private void PpWebOrder(int total, int maxRows, ref int count, int[] mask)
            {
                int n = total;
                var used = new bool[total];
                Pairs = 0;

                for (int i = 0; i < n && count < maxRows; i++)
                {
                    if (i >= 11) break;
                    var st = Players[i];
                    if (!st.SubbedOff || (st.Red && st.Off <= 0))
                    {
                        Order[count] = i;
                        mask[i] = st.PosMask;
                        count++;
                        used[i] = true;
                        continue;
                    }
                    int off = st.Off > 0 ? st.Off : st.Mt, pick = -1;
                    string sentIn = Sent[i];
                    if (sentIn != null)
                        for (int j = 11; j < n; j++)
                            if (!used[j] && !Players[j].SubbedOff && (Players[j].Name == sentIn || Full[j] == sentIn)) { pick = j; break; }
                    if (pick < 0) for (int j = 11; j < n; j++)
                    {
                        if (used[j] || Players[j].SubbedOff) continue;
                        int on = Players[j].On > 0 ? Players[j].On : Players[j].Mt;
                        if (off > 0 && on == off)
                        {
                            if (pick < 0) pick = j;
                            if (st.PosMask > 0 && Players[j].PosMask == st.PosMask) { pick = j; break; }
                        }
                    }
                    if (Pairs < PpMaxSubLines)
                    {
                        SubOff[Pairs] = i;
                        SubOn[Pairs] = pick;
                        SubMin[Pairs] = off;
                        Pairs++;
                    }
                    if (pick < 0) continue;
                    used[pick] = true;
                    Order[count] = pick;
                    mask[pick] = Players[pick].PosMask > 0 ? Players[pick].PosMask : st.PosMask;
                    count++;
                }

                for (int j = 11; j < n; j++)
                {
                    if (Players[j].SubbedOff && !Players[j].Red && Pairs < PpMaxSubLines)
                    {
                        int off = Players[j].Off > 0 ? Players[j].Off : Players[j].Mt;
                        int pick = -1;
                        for (int k = 11; k < n; k++)
                        {
                            if (k == j || used[k] || Players[k].SubbedOff) continue;
                            int on = Players[k].On > 0 ? Players[k].On : Players[k].Mt;
                            if (off > 0 && on == off) { pick = k; break; }
                        }
                        SubOff[Pairs] = j;
                        SubOn[Pairs] = pick;
                        SubMin[Pairs] = off;
                        Pairs++;
                    }
                }

                for (int j = 11; j < n && count < maxRows; j++)
                {
                    if (!used[j] && !Players[j].SubbedOff)
                    {
                        used[j] = true;
                        Order[count] = j;
                        mask[j] = Players[j].PosMask;
                        count++;
                    }
                }
            }
        }

        // Copy only the fields used by the palette, the bench, PpFour.Events and P4Summary.
        // In particular never hand a mutable source Man.x, incident or list to Task.Run.
        private static LiveMatch.Detail CopyPpDetail(LiveMatch.Detail d, bool four)
        {
            static LiveMatch.Bench Bench(LiveMatch.Bench b) => b == null ? null : new LiveMatch.Bench { name = b.name, no = b.no };
            static LiveMatch.Inc Incident(LiveMatch.Inc i) => i == null ? null : new LiveMatch.Inc
                { type = i.type, time = i.time, slice = i.slice, p = i.p, p2 = i.p2 };
            static LiveMatch.Man Man(LiveMatch.Man m) => m == null ? null : new LiveMatch.Man
            {
                name = m.name, red = m.red, yellow = m.yellow, on = m.on, off = m.off, gone = m.gone,
                saves = m.saves, tackles = m.tackles, interceptions = m.interceptions, dribbles = m.dribbles,
                keyPasses = m.keyPasses, x = m.x == null ? null : new Dictionary<string, double>(m.x, m.x.Comparer)
            };
            return new LiveMatch.Detail
            {
                date = d.date, time = d.time, done = d.done, cs = d.cs, lcs = d.lcs,
                HomePrimary = d.HomePrimary, AwayPrimary = d.AwayPrimary, homeLogo = d.homeLogo, awayLogo = d.awayLogo,
                qsSubs = d.qsSubs, qsStops = d.qsStops,
                hMen = four ? d.hMen?.ConvertAll(Man) : null, aMen = four ? d.aMen?.ConvertAll(Man) : null,
                hInc = four ? d.hInc?.ConvertAll(Incident) : null, aInc = four ? d.aInc?.ConvertAll(Incident) : null,
                hBench = d.hBench?.ConvertAll(Bench), aBench = d.aBench?.ConvertAll(Bench)
            };
        }

        private PpData _ppPending;
        private Task<PpData> _ppShape;
        private IEnumerator<(string Piece, string Op)> _ppPaint;
        private Action _ppAdvance;
        private long _ppTickSpent;
        private double _ppSampleMs, _ppPaintMs, _ppMaxSlice;
        private int _ppTurns, _ppWrites, _ppSkips;
        private DateTime _ppPerfNext;

        private void DropPpData()
        {
            // The detail controls are shared between slots. If a click interrupted a
            // partially applied order, the last selected row must bind them again.
            if (_ppPaint != null && _pp4 != null)
                foreach (var row in _pp4.Rows) if (row?.Expanded == true) row.Stamp = null;
            _ppPaint?.Dispose();
            _ppPaint = null;
            _ppShape = null;
            _ppPending = null;
        }

        private void AdvancePpData()
        {
            var d = _ppPending;
            if (d == null) return;
            long started = Stopwatch.GetTimestamp();
            try
            {
                var card = LiveMatch.CardNow;
                if (_ppNextData != d.NextAt || card == null || card.Value.Home != d.Home || card.Value.Away != d.Away ||
                    LiveMatch.MatchNow?.date != d.Detail.date || (_pp4 != null) != d.Four)
                {
                    DropPpData();
                    _ppNextData = default;
                    return;
                }
                if (_ppShape != null)
                {
                    if (!_ppShape.IsCompleted) return;
                    d = _ppShape.GetAwaiter().GetResult();
                    _ppShape = null;
                    _ppPaint = PaintPpData(d).GetEnumerator();
                }
                _ppTurns++;
                double before = _ppPaintMs;
                bool complete = BuildSlice(ref _ppPaint, "pp", nameof(RefreshInFmPpData), ref _ppPaintMs);
                _ppMaxSlice = Math.Max(_ppMaxSlice, _ppPaintMs - before);
                if (!complete) return;
                _ppPending = null;
                if (_hitchLab && (DateTime.UtcNow >= _ppPerfNext || _ppMaxSlice > 2 || _ppSampleMs > 2))
                {
                    _ppPerfNext = DateTime.UtcNow.AddSeconds(10);
                    try { Plugin.L.LogInfo(FormattableString.Invariant($"[infm-build] pp RefreshInFmPpData sample {_ppSampleMs:0.000} worker {d.WorkerMs:0.000} apply {_ppPaintMs:0.000} maxSlice {_ppMaxSlice:0.000} ms turns {_ppTurns} bound {_ppWrites} skipped {_ppSkips}")); }
                    catch (Exception) { }
                }
            }
            catch (Exception e)
            {
                OnInFmPieceError("pp", e, DateTime.UtcNow, ref _ppBroken, ref _ppErrMatch, ref _ppErrCount, ref _ppRetryAt);
                HideInFmPp("error");
            }
            finally
            {
                long elapsed = Stopwatch.GetTimestamp() - started;
                if (InFmPerf.Enabled) InFmPerf.AddPpQueueTime(elapsed, _ppTickSpent);
                _ppTicks += elapsed;
                if (_ppTickSpent + elapsed > _ppTicksMax) _ppTicksMax = _ppTickSpent + elapsed;
            }
        }
    }
}
