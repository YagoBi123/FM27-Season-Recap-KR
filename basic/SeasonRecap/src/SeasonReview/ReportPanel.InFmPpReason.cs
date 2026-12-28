using System;
using System.Collections.Generic;
using System.Globalization;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // pp-why-v1 (jacob 12-25 00:33 KST "B로 전부"): 선수 기록 opens with the men worth taking off, why, and who waits on the bench for that place; a column says what the last
    // 15 minutes did to each rating; the foot names the man of theirs to watch. The first row is the painted one of the other pieces (BoardArt.Stats). View only.
    internal sealed partial class ReportPanel
    {
        private sealed class P4WhyRow
        {
            public VisualElement Root; public Label Name, Value, Reason, Bench; public string NameCache, ValueCache, ReasonCache, BenchCache;
            public string Man, Key; public bool Warn; public bool? WarnShown;
        }

        /// <summary>The narrowest board whose name column still holds a surname.</summary>
        private static float P4Least(bool body) => body ? 420f : 390f;
        private static readonly Color P4Up = P4Rgb(0x78eacf), P4Down = P4Rgb(0xffa36b);
        private Color P4Good => _ppLook.Light ? _ppLook.Assist : P4Up;
        private Color P4Bad => _ppLook.Light ? _ppLook.CancelEdge : P4Down;

        private readonly FormBook _ppForm = new();
        private void NotePp4Form(PpData d)
        {
            if (d.Held || !TryWholeMinute(d.Min, out int minute) || !_ppForm.Turn(d.Detail.date + "|" + d.Home + "|" + d.Away, minute)) return;
            for (int i = 0; i < d.Total; i++) { var p = d.Players[i]; if (p.HasRating && !p.SubbedOff && !p.Red) _ppForm.Add(p.Name, p.Rating); }
        }

        private void BuildPp4Why(Pp4View v, VisualElement head)
        {
            float u = v.Unit; var box = v.WhyBox = P4Box(head); P4Paint(box, Set51.Sub, P4Tone.Head); P4Show(box, false);
            for (int i = 0; i < v.Why.Length; i++)
            {
                var row = v.Why[i] = new P4WhyRow { Root = P4Box(box, P4WhyH * u, false, 14 * u) }; row.Root.style.justifyContent = Justify.Center;
                if (i > 0) { row.Root.style.borderTopWidth = u; P4Paint(row.Root, Set51.Line, P4Tone.Top); }
                (Label, Label) Line(float high, float size, Color ink, P4Tone tone, float rightSize, bool bold)
                {
                    var line = P4Box(row.Root, high * u, true); var a = P4Text(line, "", size, ink, tone, bold); P4Grow(a);
                    a.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap); a.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis); a.style.overflow = _hidden;
                    var b = P4Text(line, "", rightSize, ink, tone, bold); b.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight); b.style.marginLeft = 10 * u; return (a, b);
                }
                (row.Name, row.Value) = Line(21, 16, P4Ink, P4Tone.Text, 16, true); (row.Reason, row.Bench) = Line(18, 12.5f, P4Grey, P4Tone.Dim, 12.5f, false);
                P4Click(row.Root, () =>
                {
                    if (row.Key == null || _mvPp.Folded) return;
                    P4HoverStop(v); v.Expanded = v.Tab == 0 ? PpFour.Toggle(v.Expanded, row.Key) : row.Key; v.Tab = 0; v.Reveal = v.Expanded != null;
                });
                P4Show(row.Root, false);
            }
        }

        private void BuildPp4Foe(Pp4View v, VisualElement body)
        {
            float u = v.Unit; var box = v.FoeBox = P4Box(body, P4FoeH * u, true, 14 * u);
            P4Paint(box, Set51.Head, P4Tone.Head); box.style.borderTopWidth = u; P4Paint(box, Set51.Line, P4Tone.Top);
            P4Text(box, "조심할 상대", 12.5f, P4Grey, P4Tone.Dim);
            v.FoeName = P4Text(box, "", 14, P4Ink, P4Tone.Text, true); v.FoeName.style.marginLeft = 10 * u;
            v.FoeNote = P4Text(box, "", 12.5f, P4Grey, P4Tone.Dim); v.FoeNote.style.marginLeft = 10 * u; P4Show(box, false);
        }

        private void DressPp4Why(Pp4View v)
        {
            foreach (var row in v.Why) if (row != null) row.WarnShown = null;
            foreach (var r in v.Rows) if (r != null) r.MoveTone = -2;
            foreach (var row in v.Why) if (row != null) P4WhyInk(row);
            foreach (var r in v.Rows) if (r?.Stamp is { } seen) P4MoveText(r, seen.Moved);
        }

        private void P4WhyInk(P4WhyRow row)
        {
            if (row.WarnShown == row.Warn) return; row.WarnShown = row.Warn;
            row.Value.style.color = new StyleColor(row.Warn ? P4Bad : P4Stock ? P4Ink : _ppLook.Text);
        }

        private static bool P4WhyHas(Pp4View v, in LiveMatch.PlayerSnap p)
        {
            for (int i = 0; i < v.Whys; i++) if (v.Why[i].Man == p.Name) return true;
            return false;
        }

        // Worst first: hurt, then a rating that fell, then tired legs, then a booking on a poor day. Nobody is named without a reason that can be read off the figures.
        private void BindPp4Why(Pp4View v, PpData d)
        {
            int count = 0, one = -1, two = -1, tiredest = -1; float a = 0f, b = 0f; bool on = d.ViewOurs && d.Detail.done != true;
            int limit = Mathf.Clamp(InFmCfg.GetInt("pp", "tired", 70), 0, 100);
            bool Plays(int i) { var p = _ppBuf[i]; return !string.IsNullOrEmpty(p.Name) && !p.SubbedOff && !p.Red && (i < 11 || p.HasRating || P4On(i, p) > 0); }
            if (on) for (int i = 0; i < d.Total; i++) if (Plays(i) && _ppBuf[i].HasCond && _ppBuf[i].Cond > 0 && (tiredest < 0 || _ppBuf[i].Cond < _ppBuf[tiredest].Cond)) tiredest = i;
            for (int i = 0; on && i < d.Total; i++)
            {
                if (!Plays(i)) continue; float worth = P4Why(d, i, limit, i == tiredest, out _, out _, out _); if (worth <= 0f) continue; count++;
                if (worth > a) { two = one; b = a; one = i; a = worth; } else if (worth > b) { two = i; b = worth; }
            }
            int shown = Mathf.Min(count, v.WhyMost);
            for (int n = 0; n < v.Why.Length; n++)
            {
                var row = v.Why[n]; P4Show(row.Root, n < shown); if (n >= shown) { row.Man = row.Key = null; continue; }
                int i = n == 0 ? one : two; var p = _ppBuf[i]; P4Why(d, i, limit, i == tiredest, out string value, out string reason, out row.Warn);
                row.Man = p.Name; row.Key = p.Name + "|" + p.No;
                SetPpText(row.Name, ref row.NameCache, d.ShortNames[i] ?? p.Name); SetPpText(row.Value, ref row.ValueCache, value); SetPpText(row.Reason, ref row.ReasonCache, reason);
                string bench = P4StandIn(d, i, n == 1 ? v.Why[0].Bench.text : null); SetPpText(row.Bench, ref row.BenchCache, bench); P4WhyInk(row);
            }
            if (shown != v.Whys) { v.Whys = shown; P4Show(v.WhyBox, shown > 0); }
            v.HeadSay = count > 0 ? "바꿀 만한 선수 " + ScoreText(count) + "명" : "선수 기록";
        }

        private float P4Why(PpData d, int i, int limit, bool tiredest, out string value, out string reason, out bool warn)
        {
            var p = _ppBuf[i]; value = reason = ""; warn = false; string rating = p.HasRating ? p.Rating.ToString("0.0", CultureInfo.InvariantCulture) : "";
            if (p.Injured) { value = rating; reason = "다쳤어요"; return 1000f; }
            float fell = p.HasRating && !string.Equals(d.Position[i], "GK", StringComparison.Ordinal) ? -(_ppForm.Moved(p.Name, p.Rating) ?? 0f) : 0f;
            bool tired = p.HasCond && p.Cond > 0 && p.Cond < limit;
            if (fell >= .35f) { value = rating; reason = "15분 새 평점이 " + fell.ToString("0.0", CultureInfo.InvariantCulture) + " 내려갔어요"; return 100f + fell * 100f + (tired ? 20f : 0f); }
            if (tired) { value = ScoreText(p.Cond) + "%"; warn = true; reason = tiredest ? "팀에서 가장 지쳤어요" : "많이 지쳤어요"; return 60f + (limit - p.Cond) * 2f; }
            if (p.Yellow && p.HasRating && p.Rating < 6.4f) { value = rating; reason = "경고가 있고 평점도 낮아요"; return 40f; }
            return 0f;
        }

        // The man on the bench who usually plays there, best season first. FM's bench list has no position, so ours comes from the season data.
        private string P4StandIn(PpData d, int man, string taken)
        {
            var bench = d.ViewHome ? d.Detail.hBench : d.Detail.aBench; string place = d.Position[man]; if (bench == null || string.IsNullOrEmpty(place)) return "";
            var squad = LiveHub.LastSeasonData; string best = null; double most = -1; int group = PpFour.Group(place, false);
            foreach (var sub in bench)
            {
                if (sub == null || string.IsNullOrWhiteSpace(sub.name) || PpIsAlreadyInMen(sub.name)) continue;
                string raw = sub.name.Trim(), full = (LiveHub.FullName(raw) ?? raw).Trim(), pos = LiveHub.PosByName(full); var p = P4FindPlayer(squad, raw, full, sub.no ?? 0); pos ??= p?.BestPosition;
                if (string.IsNullOrEmpty(pos) || PpFour.Group(pos, false) != group) continue;
                string name = "벤치 " + PpResolvedShortName(full); if (name == taken) continue;
                double worth = (string.Equals(pos, place, StringComparison.OrdinalIgnoreCase) ? 20 : 0) + (p is { Appearances: >= 3 } && double.IsFinite(p.AverageRating) ? p.AverageRating : 0);
                if (worth > most) { most = worth; best = name; }
            }
            return best ?? "";
        }

        private void BindPp4Foe(Pp4View v, PpData d)
        {
            LiveMatch.Man best = null; var men = d.ViewHome ? d.Detail.aMen : d.Detail.hMen;
            if (v.WhyMost > 1 && d.ViewOurs && !_mvPp.Folded && men != null && P4Clock(d) >= 900)
                foreach (var m in men)
                    if (m != null && !string.IsNullOrWhiteSpace(m.name) && m.gone != true && m.off is not > 0 && m.red != true && m.rating is > 0 and <= 10 && (best == null || m.rating > best.rating)) best = m;
            bool show = best?.rating >= 7.0;
            if (show != v.HasFoe) { v.HasFoe = show; P4Show(v.FoeBox, show); }
            if (!show) return;
            string note = best.goals is int g && g > 0 ? ScoreText(g) + "골" : best.shots is int s && s > 0 ? "슈팅 " + ScoreText(s) : best.assists is int t && t > 0 ? "도움 " + ScoreText(t) : best.keyPasses is int k && k > 0 ? "키패스 " + ScoreText(k) : "";
            SetPpText(v.FoeName, ref v.FoeNameCache, PpResolvedShortName(best.name) + " " + best.rating.Value.ToString("0.0", CultureInfo.InvariantCulture)); SetPpText(v.FoeNote, ref v.FoeNoteCache, note);
        }

        private void P4MoveText(Pp4Row r, float moved)
        {
            if (r.Move == null) return; int tone = moved >= .05f ? 1 : moved <= -.05f ? -1 : 0;
            if (tone != r.MoveTone) { r.MoveTone = tone; r.Move.style.color = new StyleColor(tone > 0 ? P4Good : P4Bad); }
            SetPpText(r.Move, ref r.MoveCache, tone == 0 ? "" : (tone > 0 ? "▲ " : "▼ ") + Mathf.Abs(moved).ToString("0.0", CultureInfo.InvariantCulture));
        }

        // The line with shots and passes comes back when the board is pulled taller; a click opens the same figures.
        private static void P4RowTall(Pp4View v, Pp4Row r)
        {
            bool tall = v.RowH >= 37f * v.Unit; if (r.Tall == tall || r.Info == null) return; r.Tall = tall;
            P4Show(r.Second, tall); r.Info.style.height = (tall ? 31f : 18f) * v.Unit; if (r.Face != null) { float side = (tall ? 26f : 23f) * v.Unit; r.Face.style.width = r.Face.style.height = side; Round(r.Face, side / 2f); }
        }

        private void P4BarFitness(Pp4Row r, int cond)
        {
            float u = _pp4.Unit; bool known = cond is > 0 and <= 100;
            if (r.GroundFitness == null || r.MeterStyle != "bar" + _ppLook.Id)
            {
                r.GroundFitness?.RemoveFromHierarchy(); r.MeterStyle = "bar" + _ppLook.Id; r.MeterBead = null; r.MeterCells = null;
                var cell = r.GroundFitness = P4Box(r.FitnessSlot, 18 * u, true); cell.style.width = (P4CondW - 4) * u;
                var lane = P4Box(cell, 5 * u); P4Grow(lane); lane.style.backgroundColor = new StyleColor(P4Stock ? new Color(1f, 1f, 1f, .14f) : _ppLook.Track); lane.style.overflow = _hidden; Round(lane, 2.5f * u);
                r.GroundFill = P4Box(lane, 5 * u); Round(r.GroundFill, 2.5f * u);
                r.GroundNumber = P4Text(cell, "", 12.5f, _ppLook.Text, true, false); r.GroundNumber.style.width = 36 * u; r.GroundNumber.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight);
            }
            var cue = r.Tile.Cue; var ink = cue != P4Cue.None && _ppLook.Family ? P4CueInk(cue) : r.Tired ? P4Bad : P4Stock ? P4Grey : _ppLook.Dim;
            r.GroundNumber.style.color = new StyleColor(ink); r.GroundNumber.text = known ? ScoreText(cond) + "%" : "";
            r.GroundFill.style.width = new StyleLength(Length.Percent(known ? cond : 0)); r.GroundFill.style.backgroundColor = new StyleColor(ink);
        }

        // Every tick while the board is up: cheap until the minute, the sentence, the width or the look changes.
        private void TickPp4Head(Pp4View v, DateTime now)
        {
            if (v.Head == null || !v.Ready) return; float k = v.Unit, w = Mathf.Round(v.Width / k); var h = v.HeadLine;
            if (h == null || h.Tab != v.HeadMinute || h.Say != v.HeadSay || h.W != w) h = v.HeadLine = new BoardArt.Head1 { Tab = v.HeadMinute, Say = v.HeadSay, W = w };
            var turn = StepSheet(v.Head, h.Stamp, w, BoardArt.Head1.H, h.Can, h.Paint, LineTone(_ppLook), k * _mvPp.Pp4Scale, now); bool on = turn == LineTurn.Show || turn == LineTurn.Wait && v.HeadOn;
            if (on) BandRect(v.Head.Box, 0f, 0f, v.Width, P4BandH * k);
            if (on == v.HeadOn) return; v.HeadOn = on; DeskShow(v.Head.Box, on);
            var hide = new StyleEnum<Visibility>(on ? Visibility.Hidden : Visibility.Visible); v.HeaderLine.style.visibility = hide; P4Show(v.Fade, !on && P4Stock); _ppHeaderBand.style.overflow = on ? _hidden : new StyleEnum<Overflow>(Overflow.Visible);
        }
    }
}
