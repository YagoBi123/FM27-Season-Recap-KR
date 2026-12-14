using System;
using System.Collections.Generic;
using System.Diagnostics;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>One six-second pre-kick-off summary. The phase gate also protects queued work.</summary>
    internal sealed partial class ReportPanel
    {
        private const float LuTopY = 148f, LuRightX = 24f;
        private GameObject _luObject;
        private PanelSettings _luSettings;
        private VisualElement _luHolder, _luCard, _luTab;
        private Label _luClub, _luMeta, _luShapeTag, _luWatch, _luPitchFallback;
        private readonly VisualElement[] _luDots = new VisualElement[11];
        private readonly int[] _luBands = new int[6]; // GK, D, DM, M, AM, ST
        private IEnumerator<(string Piece, string Op)> _luSteps;
        private Action _luBuild, _luClose;
        private bool _lineupOn, _luBroken, _luVisible, _luDone;
        private int _luErrCount;
        private string _luMatchKey, _luHome, _luAway, _luDate, _luDataSig, _luErrMatch;
        private float _luAlpha, _luUnit, _luFontFloor, _luAppliedRight;
        private DateTime _luNextLook, _luShownAt, _luLogAt, _luRetryAt;
        private long _luTicks, _luTicksMax, _luFrames, _luUpdates, _luShownFrames;
        private double _luCreateMs = -1;

        // SI.Match.MatchPeriod.KickOff is distinct from FirstHalf and ExtraTimeKickOff.
        // No substring match: 00:00 during a later period must never reopen the card.
        private static bool LuPrePeriod(string p)
        {
            if (string.IsNullOrWhiteSpace(p)) return false;
            p = p.Trim();
            return p.Equals("KickOff", StringComparison.OrdinalIgnoreCase)
                || p.Equals("PreKickOff", StringComparison.OrdinalIgnoreCase)
                || p.Equals("PreMatch", StringComparison.OrdinalIgnoreCase)
                || p.Equals("BeforeKickOff", StringComparison.OrdinalIgnoreCase)
                || p.Equals("NotStarted", StringComparison.OrdinalIgnoreCase)
                || p is "경기 전" or "경기전" or "킥오프 전" or "킥오프";
        }

        private bool LuBeforeKickOff(LiveMatch.Detail m, DateTime now)
        {
            if (_luDone || m == null || m.replay == "True") return false;
            int clock = LiveMatch.ClockSeconds(m.time);
            int fast = LiveMatch.ClockSeconds(LiveMatch.BoardClock(m.time, now, false));
            bool pre = LuPrePeriod(m.period);
            // Keep the latch across a stale 00:00 tick, temporary feed loss or a replay.
            if (clock > 0 || fast > 0 || m.done || m.playing == "True" ||
                (!pre && !string.IsNullOrWhiteSpace(m.period) &&
                 !m.period.Trim().Equals("Invalid", StringComparison.OrdinalIgnoreCase)))
            {
                _luDone = true;
                return false;
            }
            return pre && clock == 0 && fast == 0;
        }

        private void TickInFmLineup()
        {
            var now = DateTime.UtcNow;
            if (!_lineupOn) { if (_luObject != null) HideInFmLineup("off"); return; }
            if (!CanRunInFmPiece("lineup", now, ref _luBroken, ref _luErrMatch, ref _luErrCount, ref _luRetryAt)) return;
            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _luFrames++;
                var m = LiveMatch.MatchNow;
                if (m == null || m.replay == "True" || string.IsNullOrWhiteSpace(m.home) || string.IsNullOrWhiteSpace(m.away))
                {
                    if (_luObject != null) HideInFmLineup("no live match");
                    return;
                }
                if (_luHome != m.home || _luAway != m.away || (!string.IsNullOrEmpty(_luDate) &&
                    !string.IsNullOrEmpty(m.date) && m.date != _luDate))
                {
                    if (_luObject != null) HideInFmLineup("match change");
                    _luHome = m.home; _luAway = m.away; _luDate = m.date;
                    _luMatchKey = m.home + "|" + m.away + "|" + m.date;
                    _luDone = false; _luShownAt = _luNextLook = default;
                }
                else if (string.IsNullOrEmpty(_luDate) && !string.IsNullOrEmpty(m.date))
                {
                    _luDate = m.date; _luMatchKey = m.home + "|" + m.away + "|" + m.date;
                }

                if (_luDone && _luObject == null) return;
                if (_luShownAt != default && (now - _luShownAt).TotalSeconds >= 6d) _luDone = true;
                if (!LuBeforeKickOff(m, now) || _mvLineup.IsClosed(_luMatchKey))
                {
                    if (_luObject != null) HideInFmLineup("end");
                    return;
                }
                if (_open || _ifAside) { SetLineupVisible(false); return; }
                if (_luObject == null || _luSteps != null || now >= _luNextLook)
                    EnqueueBuild("lineup", _luBuild ??= BuildInFmLineup, true);

                if (!_luVisible) return;
                _mvLineup.Tick(this, _luMatchKey, true, _luClose ??= CloseLineup);
                if (!_luVisible) return;
                double elapsed = (now - _luShownAt).TotalSeconds;
                float alpha = Mathf.Clamp01((float)(Math.Min(elapsed, 6d - elapsed) / .4d));
                if (_luAlpha != alpha) _luCard.style.opacity = new StyleFloat(_luAlpha = alpha);
                _luShownFrames++;
            }
            catch (Exception e)
            {
                OnInFmPieceError("lineup", e, now, ref _luBroken, ref _luErrMatch, ref _luErrCount, ref _luRetryAt);
                HideInFmLineup("error");
            }
            finally
            {
                try
                {
                    long sp = Stopwatch.GetTimestamp() - t0;
                    if (InFmPerf.Enabled) InFmPerf.Record(PerfPart.Lineup, sp);
                    _luTicks += sp;
                    if (sp > _luTicksMax) _luTicksMax = sp;
                    LogInFmLineupMinute(now);
                }
                catch (Exception) { }
            }
        }

        private void BuildInFmLineup()
        {
            var now = DateTime.UtcNow;
            try
            {
                var m = LiveMatch.MatchNow;
                if (!_lineupOn || _open || _ifAside || m == null || m.home != _luHome || m.away != _luAway
                    || (!string.IsNullOrEmpty(_luDate) && !string.IsNullOrEmpty(m.date) && m.date != _luDate)
                    || _mvLineup.IsClosed(_luMatchKey) || !LuBeforeKickOff(m, now)
                    || (_luShownAt != default && (now - _luShownAt).TotalSeconds >= 6d))
                {
                    SetLineupVisible(false);
                    return;
                }
                if (_luObject == null || _luSteps != null)
                {
                    if (_luObject == null && !PrepareInFmDocument("lineup")) return;
                    if (_luSteps == null)
                    {
                        _luCreateMs = 0;
                        _luSteps = BuildLineupSteps().GetEnumerator();
                    }
                    BuildSlice(ref _luSteps, "lineup", nameof(BuildInFmLineup), ref _luCreateMs);
                    return;
                }
                if (_luUnit != 1f / InFmTextK() || _luFontFloor != 11.5f / PpPanelScale())
                {
                    HideInFmLineup("scale");
                    return;
                }
                _luNextLook = now.AddMilliseconds(500);
                if (!_mvLineup.HasCustomPos)
                {
                    float right = RightBesidePp(LuRightX * _luUnit, 480f * _luUnit);
                    if (right != _luAppliedRight) _luHolder.style.right = new StyleLength(_luAppliedRight = right);
                }
                RefreshInFmLineup(now, m);
            }
            catch (Exception e)
            {
                OnInFmPieceError("lineup", e, now, ref _luBroken, ref _luErrMatch, ref _luErrCount, ref _luRetryAt);
                HideInFmLineup("build error");
            }
        }

        private static int LuBand(string pos)
        {
            if (string.IsNullOrWhiteSpace(pos)) return -1;
            pos = pos.Trim().ToUpperInvariant();
            if (pos.StartsWith("DM", StringComparison.Ordinal)) return 2;
            if (pos.StartsWith("AM", StringComparison.Ordinal) || pos is "LW" or "RW") return 4;
            return PpLineGroupOf(pos, byte.MaxValue) switch { 0 => 0, 1 => 1, 2 => 3, 3 => 5, _ => -1 };
        }

        private void RefreshInFmLineup(DateTime now, LiveMatch.Detail m)
        {
            var men = m.mineHome ? m.hMen : m.aMen;
            if (men == null || men.Count < 11) { SetLineupVisible(false); return; }
            Array.Clear(_luBands, 0, _luBands.Length);
            int known = 0, bestG = -1, bestA = -1;
            string watch = null;
            for (int i = 0; i < 11; i++)
            {
                var p = men[i];
                if (p == null || string.IsNullOrWhiteSpace(p.name) || p.on > 0 || p.gone == true)
                { SetLineupVisible(false); return; }
                // Match position first. Squad position is only a fallback, never use shirt numbers as positions.
                int mask = p.x != null && p.x.TryGetValue("Position", out var px) && px > 0 ? (int)px : 0;
                int band = LuBand(PpMatchPos(mask) ?? LiveHub.PosByName(p.name));
                if (band >= 0) { _luBands[band]++; known++; }
                var stats = LiveHub.SeasonByName(p.name);
                int g = stats?.Goals ?? 0, a = stats?.Assists ?? 0;
                if (g > bestG || g == bestG && a > bestA)
                { bestG = g; bestA = a; watch = p.name; }
            }
            if (bestG == 0 && bestA == 0) watch = men[10].name;
            var parts = new List<string>(5);
            for (int i = 1; i < _luBands.Length; ++i)
                if (_luBands[i] > 0) parts.Add(ScoreText(_luBands[i]));
            bool shapeKnown = known == 11 && _luBands[0] == 1 && parts.Count >= 2;
            string shape = shapeKnown ? string.Join("-", parts) : "선발";
            string sig = shape + "|" + watch + "|" + m.mineHome;
            if (_luDataSig != sig)
            {
                _luDataSig = sig;
                var edge = _igLook.ResolveClubEdge(TryGetOurClubColor());
                var tab = EnsureContrast(Color.Lerp(edge, Color.black, .25f), Color.white, 4.5f, true);
                _luCard.style.borderLeftColor = new StyleColor(edge);
                _luTab.style.backgroundColor = new StyleColor(tab);
                _luClub.style.color = new StyleColor(EnsureContrast(Color.Lerp(tab, Color.white, .76f), tab, 4.5f, false));
                SetLuText(_luClub, ShortClub(m.mineHome ? m.home : m.away));
                SetLuText(_luMeta, (m.mineHome ? "홈 vs " : "원정 vs ") + ShortClub(m.mineHome ? m.away : m.home) + "  ·  주목할 선수");
                SetLuText(_luShapeTag, shape);
                SetLuText(_luWatch, "  ·  " + FtName(watch));
                SetFtDisplay(_luPitchFallback, !shapeKnown);
                int placed = 0, column = 0;
                if (shapeKnown)
                {
                    for (int b = 0; b < _luBands.Length; b++)
                    {
                        int count = _luBands[b]; if (count == 0) continue;
                        float x = 8f + 90f * column++ / parts.Count;
                        for (int j = 0; j < count; j++)
                        {
                            var dot = _luDots[placed++];
                            SetFtDisplay(dot, true);
                            dot.style.left = new StyleLength((x - 3f) * _luUnit);
                            dot.style.top = new StyleLength((26f + (j - (count - 1) / 2f) * Mathf.Min(13f, 46f / count) - 3f) * _luUnit);
                        }
                    }
                }
                for (; placed < _luDots.Length; placed++) SetFtDisplay(_luDots[placed], false);
            }
            if (_luShownAt == default) _luShownAt = now;
            SetLineupVisible(true);
        }

        private IEnumerable<(string Piece, string Op)> BuildLineupSteps()
        {
            var (host, root, _) = CreateDocument(OwnName + "InFmLineup", 2.38f, out _luSettings);
            _luObject = host; root.pickingMode = PickingMode.Ignore;
            float u = _luUnit = 1f / InFmTextK(), floor = _luFontFloor = 11.5f / PpPanelScale();
            float Fs(float px) => Mathf.Max(px * u, floor);
            yield return ("lineup", "CreateDocument");

            var holder = _luHolder = MakeFtCol();
            holder.style.position = Position.Absolute;
            _luAppliedRight = RightBesidePp(LuRightX * u, 480f * u);
            holder.style.right = new StyleLength(_luAppliedRight); holder.style.top = new StyleLength(LuTopY * u);
            holder.style.alignItems = new StyleEnum<Align>(Align.FlexEnd);
            var box = _luCard = MakeFtRow();
            box.style.display = DisplayStyle.None;
            box.style.alignItems = new StyleEnum<Align>(Align.Stretch);
            box.style.backgroundColor = new StyleColor(new Color(14f/255, 15f/255, 19f/255, .92f));
            box.style.borderLeftWidth = new StyleFloat(4f * u);
            Round(box, 6f * u);
            if (_clip) box.style.overflow = _hidden;
            holder.Add(box); root.Add(holder);
            var tab = _luTab = MakeFtCol();
            tab.style.width = new StyleLength(84f * u);
            tab.style.flexShrink = new StyleFloat(0f);
            tab.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            tab.style.paddingLeft = new StyleLength(8f * u); tab.style.paddingRight = new StyleLength(4f * u);
            tab.Add(_luClub = GoalLabel("", Fs(11.5f), Color.white, true));
            var title = GoalLabel("선발 XI", Fs(13.5f), Color.white, true);
            title.style.marginTop = new StyleLength(u); tab.Add(title);
            box.Add(tab);
            yield return ("lineup", "ClubTab");

            var mid = MakeFtCol();
            mid.style.width = new StyleLength(274f * u);
            mid.style.flexShrink = new StyleFloat(0f);
            mid.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            Pad(mid, 10f * u, 0f);
            mid.Add(_luMeta = GoalLabel("", Fs(11.5f), new Color(168f/255, 174f/255, 184f/255, 1f), true));
            var row = MakeFtRow();
            row.style.marginTop = new StyleLength(3f * u);
            row.Add(_luShapeTag = GoalLabel("", Fs(20f), new Color(242f/255, 177f/255, 52f/255, 1f), true));
            _luShapeTag.style.flexShrink = new StyleFloat(0f);
            row.Add(_luWatch = GoalLabel("", Fs(14f), new Color(240f/255, 242f/255, 245f/255, 1f), true));
            _luWatch.style.flexShrink = new StyleFloat(1f); _luWatch.style.minWidth = new StyleLength(0f);
            mid.Add(row); box.Add(mid);
            yield return ("lineup", "FormationText");

            var slot = MakeFtRow(); slot.style.width = new StyleLength(118f * u);
            slot.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            slot.style.alignItems = new StyleEnum<Align>(Align.Center);
            slot.style.borderLeftWidth = new StyleFloat(u);
            slot.style.borderLeftColor = new StyleColor(new Color(1f, 1f, 1f, .11f));
            slot.style.backgroundColor = new StyleColor(new Color(1f, 1f, 1f, .04f));
            var pitch = MakeFtRow();
            pitch.style.width = new StyleLength(108f * u); pitch.style.height = new StyleLength(54f * u);
            pitch.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            pitch.style.backgroundColor = new StyleColor(new Color(18f/255, 53f/255, 37f/255, 1f));
            var line = new StyleColor(new Color(1f, 1f, 1f, .23f));
            void Stroke(VisualElement e)
            {
                e.style.borderLeftColor = e.style.borderRightColor = e.style.borderTopColor = e.style.borderBottomColor = line;
                e.style.borderLeftWidth = e.style.borderRightWidth = e.style.borderTopWidth = e.style.borderBottomWidth = new StyleFloat(u);
            }
            Stroke(pitch);
            var half = MakeFtCol(); half.style.position = Position.Absolute;
            half.style.left = new StyleLength(52.5f * u); half.style.width = new StyleLength(u);
            half.style.top = half.style.bottom = new StyleLength(0f); half.style.backgroundColor = line;
            pitch.Add(half);
            var circle = MakeFtCol(); circle.style.position = Position.Absolute;
            circle.style.left = new StyleLength(45f * u); circle.style.top = new StyleLength(18f * u);
            circle.style.width = circle.style.height = new StyleLength(16f * u);
            Stroke(circle); Round(circle, 8f * u);
            pitch.Add(circle); slot.Add(pitch); box.Add(slot);
            yield return ("lineup", "Pitch");

            for (int i = 0; i < _luDots.Length; i++)
            {
                var dot = _luDots[i] = MakeFtCol(); dot.style.position = Position.Absolute;
                dot.style.width = dot.style.height = new StyleLength(6f * u);
                dot.style.backgroundColor = new StyleColor(i == 0 ? new Color(1f, .8f, .3f, 1f) : Color.white);
                Round(dot, 3f * u); pitch.Add(dot);
                yield return ("lineup", "PitchDot");
            }
            // If player positions have not arrived, do not invent a formation.
            pitch.Add(_luPitchFallback = GoalLabel("XI", Fs(16f), Color.white, true));

            var head = MakeFtRow(); head.style.position = Position.Absolute;
            head.style.left = head.style.top = head.style.right = new StyleLength(0f);
            head.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd);
            Pad(head, 3f * u, 2f * u); box.Add(head);
            _mvLineup.AttachHeader(this, head, holder, box, _igLook, true, LuRightX, LuTopY, 480f * u, folded => {
                SetFtDisplay(mid, !folded); SetFtDisplay(slot, !folded);
                box.style.width = new StyleLength((folded ? 160f : 480f) * u);
                box.style.height = new StyleLength(folded ? Mathf.Max(38f * u, floor * 2.8f) : 64f * u);
            });
        }

        private void CloseLineup()
        {
            _luDone = true;
            SetLineupVisible(false);
        }

        private void SetLineupVisible(bool on)
        {
            if (_luCard == null || _luVisible == on) return;
            _luVisible = on;
            if (!on) _mvLineup.ClearHot();
            else _luCard.style.opacity = new StyleFloat(_luAlpha = 0f);
            _luCard.style.display = on ? DisplayStyle.Flex : DisplayStyle.None;
        }

        private void SetLuText(Label label, string text)
        {
            string value = NoEmoji(text ?? "");
            if (label.text == value) return;
            label.text = value; _luUpdates++;
        }

        private void HideInFmLineup(string why)
        {
            SetLineupVisible(false);
            _mvLineup.Detach();
            if (_luCard != null) _hovSets.RemoveAll(h => ReferenceEquals(h.Box, _luCard));
            _luSteps?.Dispose(); _luSteps = null;
            try { if (_luObject != null) UnityEngine.Object.Destroy(_luObject); } catch (Exception) { }
            try { if (_luSettings != null) UnityEngine.Object.Destroy(_luSettings); } catch (Exception) { }
            _luObject = null; _luSettings = null; _luHolder = _luCard = _luTab = null;
            _luClub = _luMeta = _luShapeTag = _luWatch = _luPitchFallback = null;
            Array.Clear(_luDots, 0, _luDots.Length);
            _luVisible = false; _luDataSig = null; _luNextLook = default;
        }

        private void LogInFmLineupMinute(DateTime now)
        {
            if (_luLogAt == DateTime.MinValue) { _luLogAt = now; return; }
            if ((now - _luLogAt).TotalSeconds < 60) return;
            if (_lineupOn && _luFrames > 0)
            {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM lineup last minute: frames {_luFrames}, shown {_luShownFrames}, text updates {_luUpdates}, " +
                    $"our work avg {_luTicks * 1e6 / f / _luFrames:0.0} µs/frame, worst {_luTicksMax * 1000.0 / f:0.00} ms, build {(_luCreateMs < 0 ? "-" : _luCreateMs.ToString("0.0"))} ms.");
            }
            _luLogAt = now; _luTicks = _luTicksMax = _luFrames = _luUpdates = _luShownFrames = 0;
        }
    }
}
