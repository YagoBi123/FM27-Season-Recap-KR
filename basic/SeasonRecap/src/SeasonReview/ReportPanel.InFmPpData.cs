using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.Threading.Tasks;
using System.Text.Json;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // One outstanding sample per board. Only this detached, fully managed snapshot
        // crosses the thread boundary. No links back to the panel, its buffers or LiveHub.
        private sealed class PpData
        {
            internal readonly LiveMatch.Detail Detail = new();
            internal readonly LiveMatch.PlayerSnap[] Players = new LiveMatch.PlayerSnap[24];
            internal readonly string[] Fallback = new string[24], Full = new string[24], Sent = new string[11];
            internal readonly int[] Order = new int[24], Group = new int[24], TopOrder = new int[3];
            internal readonly string[] Position = new string[24], Display = new string[24], Summary = new string[24],
                Fitness = new string[24], Rating = new string[24], Word = new string[24];
            internal readonly byte[] Tone = new byte[24];

            // Do not infer the tactic from roster positions, x.Position or the
            // preferred role of a player. Only FM's in-possession slots reach the pitch.
            internal string PossessionJson, PitchCaption;
            internal bool PitchReady;
            internal readonly string[] PitchSlot = new string[24];
            private readonly string[] _ipNames = new string[11], _ipSlots = new string[11];
            private string _ipJson, _ipDay, _ipCaption;
            internal readonly int[] SubOff = new int[PpMaxSubLines], SubOn = new int[PpMaxSubLines], SubMin = new int[PpMaxSubLines];
            internal int Total, Best, Count, Pairs;
            internal bool Four, ByRating, Body, ViewHome, ViewOurs, Held;
            internal string Home, Away, Hs, As, Min;
            internal double WorkerMs;
            internal string LeftGoals, RightGoals;
            internal DateTime NextAt;
            internal PpFour.Mark Last;
            internal int LastPlayer = -1;
            internal string Ticker;
            internal readonly Pp4Events[] Marks = new Pp4Events[24];
            internal readonly string[] ShortNames = new string[24];
            internal readonly Dictionary<string, string> Aliases = new(StringComparer.Ordinal);
            internal readonly HashSet<string> Playing = new(StringComparer.OrdinalIgnoreCase);

            internal readonly Func<PpData> Work;
            private readonly Action<PpFour.Mark> _mark;
            private readonly PpFour.EventBuffer _events = new();
            private readonly PpRows<LiveMatch.Bench> _hBench = new(CopyBench), _aBench = new(CopyBench);
            private readonly PpRows<LiveMatch.Inc> _hInc = new(CopyIncident), _aInc = new(CopyIncident);
            private readonly PpRows<LiveMatch.Man> _hMen, _aMen;
            private readonly List<Dictionary<string, double>> _extras = new();
            private int _nextExtra;

            // Only immutable, keyed text survives Reset. Never share caches across workers.
            private struct RowText
            {
                internal string Name, Display, Short, Fitness, Rating;
                internal PpFollowStats Follow;
                internal bool Four;
                internal int Cond;
                internal float Value;
            }
            private readonly RowText[] _text = new RowText[24];
            internal PpFollowStats FollowInputs(int i) => _text[i].Follow;

            internal PpData()
            {
                Work = Shape;
                _mark = Mark;
                _hMen = new(CopyMan);
                _aMen = new(CopyMan);
            }

            internal void Reset()
            {
                Array.Clear(Players); Array.Clear(Fallback); Array.Clear(Full); Array.Clear(Sent);
                Array.Clear(PitchSlot);
                PossessionJson = PitchCaption = null;
                PitchReady = false;
                Array.Clear(Order); Array.Clear(Group); Array.Clear(TopOrder);
                Array.Clear(Position); Array.Clear(Display); Array.Clear(ShortNames); Array.Clear(Summary);
                Array.Clear(Fitness); Array.Clear(Rating); Array.Clear(Tone); Array.Clear(Word);
                Array.Clear(SubOn); Array.Clear(SubOff); Array.Clear(SubMin); Array.Clear(Marks);
                Total = Best = Count = Pairs = 0;
                Four = ByRating = Body = ViewHome = ViewOurs = Held = false;
                Home = Away = Hs = As = Min = LeftGoals = RightGoals = Ticker = null;
                WorkerMs = 0;
                NextAt = default;
                Last = default;
                LastPlayer = -1;
                Aliases.Clear();
                Playing.Clear();
                _events.Clear();
            }

            // Main thread only. Keep the null/empty distinctions and gaps in the
            // original lists. No source list, row or Man.x ever reaches the worker.
            internal void CopyDetail(LiveMatch.Detail d)
            {
                _nextExtra = 0;
                Detail.date = d.date; Detail.time = d.time; Detail.done = d.done;
                Detail.live = d.live; Detail.playing = d.playing; Detail.overview = d.overview; Detail.replay = d.replay;
                Detail.cs = d.cs; Detail.lcs = d.lcs;
                Detail.TickSeen = d.TickSeen; Detail.ConditionSeen = d.ConditionSeen; Detail.RatingSeen = d.RatingSeen;
                Detail.HomePrimary = d.HomePrimary; Detail.AwayPrimary = d.AwayPrimary;
                Detail.homeLogo = d.homeLogo; Detail.awayLogo = d.awayLogo;
                Detail.qsSubs = d.qsSubs; Detail.qsStops = d.qsStops;
                Detail.hMen = _hMen.Copy(Four ? d.hMen : null);
                Detail.aMen = _aMen.Copy(Four ? d.aMen : null);
                Detail.hInc = _hInc.Copy(Four ? d.hInc : null);
                Detail.aInc = _aInc.Copy(Four ? d.aInc : null);
                Detail.hBench = _hBench.Copy(d.hBench);
                Detail.aBench = _aBench.Copy(d.aBench);
            }

            private static void CopyBench(LiveMatch.Bench b, LiveMatch.Bench dst)
            {
                dst.name = b.name; dst.no = b.no; dst.cond = b.cond;
            }

            private static void CopyIncident(LiveMatch.Inc i, LiveMatch.Inc dst)
            {
                dst.type = i.type; dst.time = i.time; dst.slice = i.slice; dst.p = i.p; dst.p2 = i.p2;
            }

            private void CopyMan(LiveMatch.Man m, LiveMatch.Man dst)
            {
                dst.name = m.name; dst.red = m.red; dst.yellow = m.yellow;
                dst.goals = m.goals; dst.assists = m.assists; dst.cond = m.cond; dst.rating = m.rating;
                dst.ConditionSeen = m.ConditionSeen; dst.RatingSeen = m.RatingSeen;
                dst.on = m.on; dst.off = m.off; dst.gone = m.gone;
                dst.saves = m.saves; dst.tackles = m.tackles; dst.interceptions = m.interceptions;
                dst.dribbles = m.dribbles; dst.keyPasses = m.keyPasses;
                var src = m.x;
                if (src == null) { dst.x = null; return; }
                if (_nextExtra == _extras.Count) _extras.Add(null);
                var x = _extras[_nextExtra];
                if (x == null || !ReferenceEquals(x.Comparer, src.Comparer))
                    _extras[_nextExtra] = x = new Dictionary<string, double>(src.Count, src.Comparer);
                else x.Clear();
                _nextExtra++;
                foreach (var pair in src) x.Add(pair.Key, pair.Value);
                dst.x = x;
            }

            internal PpData Shape()
            {
                long start = Stopwatch.GetTimestamp();
                if (Four)
                {
                    Best = SortPp4(Total);
                    if (PossessionJson != null) { MatchPossession(); if (!PitchReady) MatchFieldSlots(); }   // pp-form-fb-v1
                }
                else SortMix();
                var men = ViewHome ? Detail.hMen : Detail.aMen;
                int cursor = 0;
                for (int i = 0; i < Total; i++)
                {
                    var p = Players[i];
                    Playing.Add(p.Name?.Trim());
                    Playing.Add(Full[i]);
                    ref var text = ref _text[i];
                    if (text.Display == null || text.Name != Full[i])
                    {
                        text.Name = Full[i];
                        text.Display = PpResolvedName(text.Name);
                        text.Short = null;
                    }
                    Display[i] = text.Display;
                    if (text.Fitness == null || text.Four != Four || text.Cond != p.Cond)
                    {
                        text.Cond = p.Cond;
                        string cond = p.HasCond ? p.Cond.ToString(CultureInfo.InvariantCulture) : "—";
                        text.Fitness = Four ? cond : PpTabDigits(cond, "0.56em");
                    }
                    if (text.Rating == null || text.Four != Four || text.Value != p.Rating)
                    {
                        text.Value = p.Rating;
                        text.Rating = PpTabDigits(p.HasRating ? p.Rating.ToString("0.0", CultureInfo.InvariantCulture) : "—",
                            Four ? "0.57em" : "0.58em");
                    }
                    text.Four = Four;
                    Fitness[i] = text.Fitness;
                    Rating[i] = text.Rating;
                    if (Body)
                    {
                        Tone[i] = PpBodyTone(p.Body);
                        Word[i] = PpBodyShort(p.Body, Tone[i]);
                    }
                    if (!Four) continue;
                    ShortNames[i] = text.Short ??= PpResolvedShortName(text.Name);
                    // CopySideMen skips gaps. Keep the extra-stat cursor in lockstep.
                    while (men != null && cursor < men.Count && string.IsNullOrWhiteSpace(men[cursor]?.name)) cursor++;
                    var extra = men != null && cursor < men.Count ? men[cursor++] : null;
                    Summary[i] = P4Summary(p, extra, Position[i], PpFour.Group(Position[i], false), P4On(i, p) > 0);
                    text.Follow = new PpFollowStats(p.Shots, extra?.keyPasses, extra?.tackles);   // basic: the three numbers 따라보기 needs (ai keeps the full PpSummaryInputs)
                }
                if (Four)
                {
                    var goals = PpFour.Events(Detail, Hs, As, _mark, _events);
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
                // Only a released, uniquely matched incident may colour a scorer row.
                LastPlayer = -1;
                if (mark.Home != ViewHome || mark.Source == null) return;
                int player = LastPlayer = PlayerIndex(mark.Source.p);
                if (player < 0) return;
                if (mark.Label == "골!")
                {
                    if (++Marks[player].Goals == 3) Ticker = Ticker.Insert(mark.Name.Length, " 해트트릭 완성");
                }
                else if (mark.Label == "경고") Marks[player].Yellow = " " + mark.Time;
                else if (mark.Label == "퇴장") Marks[player].Red = " " + mark.Time;
            }

            // The pooled sample retains the decoded strings only while its immutable
            // source is unchanged. Slot matching is repeated on a substitution.
            /* pp-form-fb-v1 (jacob 12-19 10′ shot: 포메이션 tab empty, '공 소유 시 선수 위치를 확인할 수 없습니다'): FM's 공 소유 시 sample comes from
               the 내 전술 read, which only ran for someone who had opened 전술 › 내 전술 that day. Without it the pitch now uses the positions
               FM gives each man in this match (the same ones the list shows), under '경기 포지션'. Needs exactly one keeper and 11 men. */
            private static string _fbWhyFx;
            private void MatchFieldSlots()
            {
                if (!ViewOurs) return;
                int keepers = 0, onField = 0, sentOff = 0;
                for (int i = 0; i < Total; ++i)
                {
                    var p = Players[i];
                    PitchSlot[i] = null;
                    if (p.Red) { ++sentOff; continue; }
                    if (p.SubbedOff) continue;
                    string code = Position[i];
                    if (code is not ("GK" or "SW" or "DL" or "DR" or "DC" or "WBL" or "WBR" or "DM" or "ML" or "MR" or "MC" or "AML" or "AMR" or "AMC" or "ST"))
                    {   // Fable P-1: once per match, the first position code the fallback could not place
                        string fx = Detail.date + "|" + Detail.home + "|" + Detail.away;
                        if (_fbWhyFx != fx) { _fbWhyFx = fx; try { Plugin.L.LogInfo("[pp] 경기 포지션 fallback off: " + p.Name + " position '" + (code ?? "") + "' mask " + p.PosMask); } catch (Exception) { } }
                        Array.Clear(PitchSlot); return;
                    }
                    PitchSlot[i] = code;
                    if (code == "GK") ++keepers;
                    ++onField;
                }
                if (keepers != 1 || onField + sentOff != 11) { Array.Clear(PitchSlot); return; }
                PitchCaption = "경기 포지션";
                PitchReady = true;
            }

            private void MatchPossession()
            {
                if (!ReferenceEquals(PossessionJson, _ipJson)) DecodePossession();
                // MyTactic is a pre-match cache, not a feed. An undated, stale, or
                // partially matched XI must not supply even a formation caption.
                if (!ViewOurs || _ipCaption == null || string.IsNullOrEmpty(_ipDay) || _ipDay != Detail.date) return;
                int used = 0, keepers = 0, onField = 0, sentOff = 0;
                for (int i = 0; i < Total; ++i)
                {
                    var p = Players[i];
                    if (p.Red) { ++sentOff; continue; }
                    if (p.SubbedOff) continue;
                    int found = -1;
                    for (int k = 0; k < _ipNames.Length; ++k)
                    {
                        string name = _ipNames[k];
                        if (string.IsNullOrEmpty(name) ||
                            (!string.Equals(name, Full[i], StringComparison.OrdinalIgnoreCase) &&
                             !string.Equals(name, p.Name, StringComparison.OrdinalIgnoreCase))) continue;
                        if (found >= 0) return;
                        found = k;
                    }
                    if (found < 0) found = IpInherit(i);   // ip-sub-v1: a sub takes the slot of the man he replaced
                    if (found < 0 || (used & (1 << found)) != 0 || _ipSlots[found] == null) return;
                    used |= 1 << found;
                    PitchSlot[i] = _ipSlots[found];
                    if (PitchSlot[i] == "GK") ++keepers;
                    ++onField;
                }
                if (keepers != 1 || onField + sentOff != 11) return;
                PitchCaption = _ipCaption;
                PitchReady = true;
            }

            // ip-sub-v1 (jacob 12-18 Leyton 82′ shot: 포메이션 empty after a 75′ sub): FM's 공 소유 시 sample is taken before
            // kick-off, so a player who came on is not in it. He gets the slot of the one starter who went off in the
            // same minute (not sent off), when that starter is in the sample; anything ambiguous still shows nothing.
            private int IpInherit(int i)
            {
                var p = Players[i];
                if (i < 11 || p.SubbedOff || p.Red) return -1;
                int minute = p.On > 0 ? p.On : p.Mt, gone = -1;
                for (int j = 0; j < Total && j < Sent.Length; ++j)   // FM's own '…와 교체' pair first
                    if (Sent[j] != null && (Sent[j] == p.Name || Sent[j] == Full[i]) && Players[j].SubbedOff && !Players[j].Red) { gone = j; break; }
                if (gone < 0 && minute <= 0) return -1;
                if (gone < 0)
                {
                    // ip-sub-v1b (Fable N-1): several off in that minute → the one with the same position mask, if only one
                    int any = 0, anyJ = -1, same = 0, sameJ = -1;
                    for (int j = 0; j < Total; ++j)
                    {
                        var g = Players[j];
                        if (j == i || !g.SubbedOff || g.Red || (g.Off > 0 ? g.Off : g.Mt) != minute) continue;
                        ++any; anyJ = j;
                        if (p.PosMask > 0 && g.PosMask == p.PosMask) { ++same; sameJ = j; }
                    }
                    gone = any == 1 ? anyJ : same == 1 ? sameJ : -1;
                }
                if (gone < 0) return -1;
                int found = -1;
                for (int k = 0; k < _ipNames.Length; ++k)
                {
                    string name = _ipNames[k];
                    if (string.IsNullOrEmpty(name) ||
                        (!string.Equals(name, Full[gone], StringComparison.OrdinalIgnoreCase) &&
                         !string.Equals(name, Players[gone].Name, StringComparison.OrdinalIgnoreCase))) continue;
                    if (found >= 0) return -1;
                    found = k;
                }
                return found;
            }

            private void DecodePossession()
            {
                _ipJson = PossessionJson;
                _ipDay = _ipCaption = null;
                Array.Clear(_ipNames); Array.Clear(_ipSlots);
                try
                {
                    using var doc = JsonDocument.Parse(_ipJson);
                    var root = doc.RootElement;
                    if (root.ValueKind != JsonValueKind.Object || !root.TryGetProperty("ok", out var ok) ||
                        ok.ValueKind != JsonValueKind.True) return;
                    static string Text(JsonElement o, string key) =>
                        o.TryGetProperty(key, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString()?.Trim() : null;
                    _ipDay = Text(root, "at");
                    string shape = Text(root, "ip");
                    _ipCaption = string.IsNullOrEmpty(shape) || shape.Contains('<') || shape.Contains('>') ||
                        shape.Length > 40 ? "공 소유 시" : "공 소유 시 · " + shape;
                    if (!root.TryGetProperty("men", out var men) || men.ValueKind != JsonValueKind.Array ||
                        men.GetArrayLength() > _ipNames.Length) return;
                    int n = 0;
                    foreach (var m in men.EnumerateArray())
                    {
                        if (m.ValueKind != JsonValueKind.Object) continue;
                        _ipNames[n] = Text(m, "name");
                        string code = Text(m, "ipPos");
                        if (int.TryParse(code, NumberStyles.None, CultureInfo.InvariantCulture, out int bits))
                            code = bits is > 0 and < 32768 && (bits & (bits - 1)) == 0 ? PpMatchPos(bits) : null;
                        else code = code?.ToUpperInvariant();
                        _ipSlots[n++] = code switch
                        {
                            "GK" or "SW" or "DL" or "DR" or "DC" or "WBL" or "WBR" or "DM" or
                            "ML" or "MR" or "MC" or "AML" or "AMR" or "AMC" or "ST" => code,
                            "LB" => "DL", "RB" => "DR", "CB" => "DC", "LWB" => "WBL", "RWB" => "WBR",
                            "CDM" => "DM", "CM" => "MC", "LM" => "ML", "RM" => "MR", "LW" => "AML",
                            "RW" => "AMR", "CAM" => "AMC", "CF" => "ST", _ => null
                        };
                    }
                }
                catch (Exception) { _ipCaption = null; }
            }

            private bool Ahead(int a, int b)
            {
                if (b < 0) return true;
                var x = Players[a]; var y = Players[b];
                if (x.Rating != y.Rating) return x.Rating > y.Rating;
                if (x.Goals != y.Goals) return x.Goals > y.Goals;
                return x.Assists > y.Assists;
            }

            private void InsertPp4(int[] order, int i, bool rating)
            {
                int k = i;
                while (k > 0)
                {
                    int other = order[k - 1], ga = Group[i], gb = Group[other];
                    bool before = ga != gb && (!rating || ga == 5 || gb == 5)
                        ? ga < gb : rating ? Ahead(i, other) : ga == gb && ga != 5 && PpFour.Fine(Position[i]) < PpFour.Fine(Position[other]);
                    if (!before) break;
                    order[k--] = other;
                }
                order[k] = i;
            }

            // During a spoiler hold a click may change sort mode without another
            // sample. Reorder the view only, using the same stable comparator.
            internal void CopyPp4Order(int[] destination, bool rating)
            {
                if (rating == ByRating) { Order.CopyTo(destination, 0); return; }
                for (int i = 0; i < Total; ++i) InsertPp4(destination, i, rating);
            }

            private int SortPp4(int total)
            {
                Array.Fill(TopOrder, -1);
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
                    InsertPp4(Order, i, ByRating);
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
                Span<int> mask = stackalloc int[24];
                Span<byte> groups = stackalloc byte[PpMaxRows];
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

            private void PpWebOrder(int total, int maxRows, ref int count, Span<int> mask)
            {
                int n = total;
                Span<bool> used = stackalloc bool[total];
                used.Clear();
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

        // Keep backing rows even across a short list or a temporary null entry.
        private sealed class PpRows<T> where T : class, new()
        {
            private readonly List<T> _rows = new(), _spares = new();
            private readonly Action<T, T> _copy;

            internal PpRows(Action<T, T> copy) => _copy = copy;

            internal List<T> Copy(List<T> source)
            {
                _rows.Clear();
                if (source == null) return null;
                int next = 0;
                foreach (var row in source)
                {
                    if (row == null) { _rows.Add(null); continue; }
                    if (next == _spares.Count) _spares.Add(new T());
                    T dst = _spares[next++];
                    _copy(row, dst);
                    _rows.Add(dst);
                }
                return _rows;
            }
        }

        // Main-thread leases. A discarded sample can still be shaping in the background.
        // Its slot is quarantined until completion, even after a hide, click or match switch.
        private sealed class PpPool
        {
            private readonly (PpData Data, Task<PpData> Writer)[] _slots = new (PpData, Task<PpData>)[2];
            private int _active = -1, _last = -1;

            internal PpData Rent(PpData released)
            {
                if (_active >= 0) return null; // includes multi-frame paint after the worker finished
                // pool-alt-v1: start after the last rented slot so the rows still painted
                // from it are not reset while the next sample shapes.
                for (int n = 0; n < _slots.Length; ++n)
                {
                    int i = (_last + 1 + n) % _slots.Length;
                    ref var slot = ref _slots[i];
                    if (released != null && ReferenceEquals(slot.Data, released)) continue;
                    if (slot.Writer != null)
                    {
                        if (!slot.Writer.IsCompleted) continue;
                        if (slot.Writer.IsFaulted) _ = slot.Writer.Exception;
                        slot.Writer = null;
                    }
                    if (slot.Data == null) slot.Data = new PpData();
                    else slot.Data.Reset();
                    _active = i;
                    _last = i;
                    return slot.Data;
                }
                return null;
            }

            internal Task<PpData> Track(Task<PpData> writer) => _slots[_active].Writer = writer;
            internal void Release() => _active = -1;
        }

        private readonly PpPool _ppPool = new();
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
            _ppPool.Release();
        }

        private void AdvancePpData()
        {
            var d = _ppPending;
            if (d == null || R3KickHold() || !InFmTimeLeft()) return;
            long started = Stopwatch.GetTimestamp();
            try
            {
                var card = LiveMatch.CardNow;
                bool frozen = ReferenceEquals(_ppReleased, d);
                if (_ppNextData != d.NextAt || card == null || InFmStatsHeld != frozen ||
                    (!frozen && (card.Value.Hs != d.Hs || card.Value.As != d.As)) ||
                    card.Value.Home != d.Home || card.Value.Away != d.Away ||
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
                _ppReleased = d; // only ever read this slot until Rent recycles it
                _ppPending = null;
                _ppPool.Release();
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
    // basic edition: 한 선수만 따라보기 (TOP 9 #01) reads only these three counts.
    internal readonly record struct PpFollowStats(int Shots, int? KeyPasses, int? Tackles);
}
