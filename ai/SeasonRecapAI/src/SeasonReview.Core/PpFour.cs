using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace SeasonReview
{
    // Presentation-only helpers. All inputs come from the current live read.
    internal static class PpFour
    {
        internal static int Group(string position, bool off)
        {
            if (off) return 5;
            if (string.IsNullOrWhiteSpace(position)) return 4;
            bool Is(string code) => position.StartsWith(code, StringComparison.OrdinalIgnoreCase);
            if (Is("GK")) return 0;
            if (Is("DM") || Is("CDM") || Is("M") || Is("CM") || Is("AM") || Is("CAM") || Is("LM") || Is("RM")) return 2;
            if (Is("D") || Is("WB") || Is("SW") || Is("CB") || Is("LB") || Is("RB") || Is("LWB") || Is("RWB")) return 1;
            if (Is("LW") || Is("RW")) return 2;
            if (Is("ST") || Is("F") || Is("CF")) return 3;
            return 4;
        }

        // pos-line-v1 (jacob 12-19 '포지션순서가이상해'): inside one group, order by pitch line
        // (D, WB, DM, M, AM, ST) then right, centre, left; equal codes keep FM's order.
        internal static int Fine(string position)
        {
            if (string.IsNullOrWhiteSpace(position)) return 99;
            string p = position.Trim().ToUpperInvariant();
            int line = p.StartsWith("GK") ? 0 : p.StartsWith("SW") ? 1 : p.StartsWith("WB") || p is "LWB" or "RWB" ? 3
                : p.StartsWith("DM") || p == "CDM" ? 4 : p.StartsWith("AM") || p == "CAM" || p is "LW" or "RW" ? 6
                : p.StartsWith("ST") || p.StartsWith("F") || p == "CF" ? 7 : p.StartsWith("D") || p is "CB" or "LB" or "RB" ? 2
                : p.StartsWith("M") || p is "CM" or "LM" or "RM" ? 5 : 9;
            char e = p[p.Length - 1], s0 = p[0];
            int side = p is "LB" or "RB" or "LM" or "RM" or "LW" or "RW" or "LWB" or "RWB" ? (s0 == 'R' ? 0 : 2)
                : e == 'R' ? 0 : e == 'L' ? 2 : 1;
            return line * 3 + side;
        }

        internal static string GroupName(int group) => group switch
        {
            0 => "골키퍼", 1 => "수비", 2 => "미드필드", 3 => "공격", 5 => "교체되어 나감", _ => "기타"
        };

        internal static string Toggle(string expanded, string playerKey) =>
            string.IsNullOrEmpty(playerKey) || expanded == playerKey ? null : playerKey;

        internal static string Stat(in LiveMatch.PlayerSnap p, int index) => index switch
        {
            0 when p.Shots >= 0 && p.OnTarget >= 0 && p.OnTarget <= p.Shots => $"{p.Shots}/{p.OnTarget}",
            1 when p.Xg >= 0 && float.IsFinite(p.Xg) => p.Xg.ToString("0.00", CultureInfo.InvariantCulture),
            2 when p.PassesOk >= 0 && p.PassesOk <= p.Passes => $"{p.PassesOk}/{p.Passes}",
            3 when p.AerialOk >= 0 && p.AerialOk <= p.Aerial => $"{p.AerialOk}/{p.Aerial}",
            _ => null
        };

        internal readonly record struct Mark(int Order, int Slice, bool Home, bool Goal, string Time,
            string Name, string Label, string Body, LiveMatch.Inc Source = null);

        private static string ShortName(string name)
        {
            if (string.IsNullOrWhiteSpace(name)) return "";
            string n = name.Trim();
            if (n.Contains('?') || n.Contains('<') || n.Contains('>')) return "";
            int i = n.LastIndexOf(' ');
            return i < 0 ? n : n.Substring(i + 1);
        }

        // Also handles stoppage time without sorting 45+4 after a second-half 46'.
        internal static int Order(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return -1;
            var s = raw.AsSpan().Trim().TrimEnd('분').TrimEnd('′').TrimEnd('\'').Trim();
            int colon = s.IndexOf(':');
            if (colon >= 0) s = s.Slice(0, colon);
            int plus = s.IndexOf('+'), added = 0;
            if (plus >= 0 && !int.TryParse(s.Slice(plus + 1), out added)) return -1;
            if (!int.TryParse(plus < 0 ? s : s.Slice(0, plus), out int min)
                || min < 0 || min > 135 || added < 0 || added > 60) return -1;
            return min * 100 + added;
        }

        private static string Stamp(int order) =>
            order % 100 == 0 ? $"{order / 100}′" : $"{order / 100}+{order % 100}′";

        // Per snapshot, never static. Other callers may omit the scratch buffer.
        internal sealed class EventBuffer
        {
            internal readonly List<Mark> Items = new();
            internal readonly StringBuilder[] Lines = { new(), new() };
            internal readonly string[] Previous = new string[2];

            internal void Clear()
            {
                Items.Clear();
                Lines[0].Clear(); Lines[1].Clear();
                Array.Clear(Previous);
            }
        }

        // Count goals only up to each side's released score, after restoring chronological
        // order. Never guess an incident type for an unrecognised numeric FM code.
        internal static (string Home, string Away, string Ticker) Events(LiveMatch.Detail m, string safeHome, string safeAway,
            Action<Mark> released = null, EventBuffer buffer = null)
        {
            if (m == null) return ("", "", "");
            int clock = Order(m.time);
            int slice = Math.Min(m.cs is >= 0 ? m.cs.Value : int.MaxValue, m.lcs is >= 0 ? m.lcs.Value : int.MaxValue);
            buffer ??= new EventBuffer();
            buffer.Clear();
            var items = buffer.Items;
            bool Shown(int at) => at >= 0 && (m.done || clock < 0 || at <= clock);
            void Read(bool home, List<LiveMatch.Inc> list, List<LiveMatch.Man> men)
            {
                if (list != null) foreach (var i in list)
                {
                    if (i == null) continue;
                    int at = Order(i.time);
                    if (!Shown(at)) continue;
                    int.TryParse(i.slice, out int sl);
                    if (!m.done && sl > slice && (clock < 0 || clock / 100 < at / 100 + 2)) continue;
                    string name = ShortName(i.p);
                    if (name.Length == 0) continue;
                    string t = i.type ?? "", label;
                    int goal = LiveMatch.GoalIncidentKind(t);
                    bool side = home;
                    if (goal == 2)
                    {
                        // An own goal may be filed with the scorer's team or its beneficiary.
                        bool other = home ? LiveMatch.SideHasPlayer(m.aMen, m.aBench, i.p)
                                          : LiveMatch.SideHasPlayer(m.hMen, m.hBench, i.p);
                        if (!other) side = !home;
                        name += " (자책)";
                        label = "자책골";
                    }
                    else if (goal == 1) label = "골!";
                    else if (LiveMatch.IsRedIncidentForSide(i, men)) label = "퇴장";
                    else if (t == "38" || t.Contains("yellow", StringComparison.OrdinalIgnoreCase) || t.Contains("경고") || t.Contains("옐로")) label = "경고";
                    else if (t.Contains("sub", StringComparison.OrdinalIgnoreCase) || t.Contains("교체")) label = "교체";
                    else continue;
                    string second = ShortName(i.p2);
                    string tail = second.Length == 0 ? "" : goal == 1 ? " · 도움 " + second : label == "교체" ? " · " + second : "";
                    items.Add(new(at, sl, side, goal > 0, Stamp(at), name, label, name + tail, i));
                }
                if (men == null) return;
                // Some FM lists carry substitution times only on the men, not as incidents.
                for (int n = 0; n < men.Count; n++)
                {
                    var p = men[n];
                    if (p == null) continue;
                    int? when = p.off ?? p.on;
                    bool off = p.off != null || p.gone == true;
                    if (when == null && (n >= 11 || off) && !p.red && !p.yellow && p.x != null
                        && p.x.TryGetValue("MatchTime", out double v)) when = (int)v;
                    if (when is not (> 0 and <= 135) || !Shown(when.Value * 100) || (p.red && off)) continue;
                    string name = ShortName(p.name);
                    if (name.Length == 0) continue;
                    items.Add(new(when.Value * 100, off ? -2 : -1, home, false, $"{when}′", name,
                        off ? "교체 아웃" : "교체 투입", name));
                }
            }
            Read(true, m.hInc, m.hMen);
            Read(false, m.aInc, m.aMen);
            items.Sort((a, b) => a.Order != b.Order ? a.Order.CompareTo(b.Order) : a.Slice.CompareTo(b.Slice));
            int.TryParse(safeHome, out int h);
            int.TryParse(safeAway, out int a);
            var lines = buffer.Lines;
            var previous = buffer.Previous;
            Mark last = default;
            foreach (var mark in items)
            {
                if (mark.Goal)
                {
                    if ((mark.Home ? h-- : a--) <= 0) continue;
                    int k = mark.Home ? 0 : 1;
                    if (previous[k] != mark.Name)
                    {
                        if (lines[k].Length > 0) lines[k].Append(" · ");
                        lines[k].Append(mark.Name);
                        previous[k] = mark.Name;
                    }
                    lines[k].Append(' ').Append(mark.Time);
                }
                // Player badges must obey exactly the same clock, slice and score gates as the ticker.
                released?.Invoke(mark);
                last = mark;
            }
            string ticker = last.Time == null ? "" : last.Time + "  " + last.Label + "  " + last.Body;
            return (lines[0].ToString(), lines[1].ToString(), ticker);
        }
    }
}
