using System;
using System.Diagnostics;
using System.IO;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// infm-v1 (LAB, default OFF; jacob 12-14 "우리도 그런 식으로 · 오버레이들만"): a test of drawing an in-match overlay INSIDE FM
    /// instead of in a separate transparent WebView2 window. Two pieces, both in one UI Toolkit document of our own (the same
    /// way as the achievement notice):
    ///   · a slim score strip (clock + score) while our match is live, and
    ///   · a GOAL card under it for 7 s when the score goes up (ours amber, theirs grey).
    /// Nothing in the game is changed; the pointer always goes through (every element ignores it). Its first error switches
    /// it off for the session and removes its objects. Once a minute while on, one log line says what it cost, so the PC can
    /// compare it with the WebView2 window: 'In-FM card (lab): ...'.
    ///
    /// Switch: BepInEx config [Lab] InFmCard, or the file BepInEx\config\yagobi-infm.txt (checked every 3 s, no restart):
    /// "1" on, "0" off; an optional second word picks the place: tc (top centre, default), tr (top right), bl (bottom left).
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private GameObject _ifObject;
        private PanelSettings _ifSettings;
        private VisualElement _ifStrip, _ifGoal;
        private Label _ifClock, _ifScore, _ifGoalTitle, _ifGoalScore, _ifGoalWho;
        private bool _ifOn, _ifBroken;
        private string _ifPlace = "tc", _ifBuiltPlace;
        private DateTime _ifNextSwitch = DateTime.MinValue, _ifNextLook = DateTime.MinValue, _ifGoalAt = DateTime.MinValue, _ifLogAt = DateTime.MinValue;
        private string _ifMatch, _ifClockText, _ifScoreText, _ifScorers;
        private int _ifHs = -1, _ifAs = -1;
        // cost counters for the minute log
        private readonly Stopwatch _ifWatch = new Stopwatch();
        private long _ifTicks, _ifTicksMax, _ifFrames, _ifUpdates, _ifGoals, _ifShownFrames;
        private double _ifCreateMs = -1;
        private const double IfGoalSeconds = 7, IfFadeIn = 0.25, IfFadeOut = 0.5;

        private void TickInFm()
        {
            if (_ifBroken) return;
            long t0 = Stopwatch.GetTimestamp();
            try
            {
                var now = DateTime.UtcNow;
                if (now >= _ifNextSwitch) { _ifNextSwitch = now.AddSeconds(3); ReadInFmSwitch(); }
                if (!_ifOn) { if (_ifObject != null) HideInFm("off"); return; }
                _ifFrames++;

                var card = LiveMatch.CardNow;
                if (card == null || _open)
                {
                    if (_ifObject != null) HideInFm(card == null ? "no live match" : "recap panel open");
                    return;
                }
                var c = card.Value;
                string key = c.Home + "|" + c.Away;
                if (_ifObject == null || _ifBuiltPlace != _ifPlace)
                {
                    if (_ifObject != null) HideInFm("place changed");
                    BuildInFm();
                }
                if (key != _ifMatch) { _ifMatch = key; _ifHs = _ifAs = -1; _ifGoalAt = DateTime.MinValue; }

                // Text changes at most 4 times a second; the labels are only touched when the text differs.
                if (now >= _ifNextLook)
                {
                    _ifNextLook = now.AddMilliseconds(250);
                    int hs = Whole(c.Hs), @as = Whole(c.As);
                    string clock = string.IsNullOrEmpty(c.Min) ? "" : c.Min + (c.Min.EndsWith("'") || c.Min.EndsWith("′") ? "" : "′");
                    string score = Short(c.Home) + "  " + (hs < 0 ? "-" : hs.ToString()) + " – " + (@as < 0 ? "-" : @as.ToString()) + "  " + Short(c.Away);
                    if (clock != _ifClockText) { _ifClockText = clock; _ifClock.text = clock; _ifUpdates++; }
                    if (score != _ifScoreText) { _ifScoreText = score; _ifScore.text = score; _ifUpdates++; }

                    if (_ifHs >= 0 && hs >= 0 && @as >= 0 && (hs > _ifHs || @as > _ifAs))
                    {
                        bool homeScored = hs > _ifHs;
                        bool ours = homeScored == c.MineHome;
                        _ifGoals++;
                        _ifGoalAt = now;
                        _ifScorers = c.Scorers;
                        var accent = ours ? AccentColor : DimColor;
                        _ifGoalTitle.text = ours ? "GOAL" : "실점";
                        _ifGoalTitle.style.color = new StyleColor(accent);
                        _ifGoal.style.borderLeftColor = new StyleColor(accent);
                        _ifGoalScore.text = score + (clock.Length > 0 ? "   " + clock : "");
                        _ifGoalWho.text = LastScorer(c.Scorers, homeScored ? c.Home : c.Away);
                        Plugin.L.LogInfo($"In-FM card (lab): goal {(ours ? "ours" : "theirs")} {hs}-{@as} at {clock}.");
                    }
                    else if (_ifGoalAt != DateTime.MinValue && c.Scorers != _ifScorers && (now - _ifGoalAt).TotalSeconds < IfGoalSeconds)
                    {
                        // The scorer text often comes with the next full read, a few seconds after the score.
                        _ifScorers = c.Scorers;
                        _ifGoalWho.text = LastScorer(c.Scorers, null);
                    }
                    if (hs >= 0) _ifHs = hs;
                    if (@as >= 0) _ifAs = @as;
                }

                // GOAL card: fade in, hold, fade out (opacity only, so no layout work while it shows).
                double age = (now - _ifGoalAt).TotalSeconds;
                if (_ifGoalAt != DateTime.MinValue && age < IfGoalSeconds)
                {
                    float a = age < IfFadeIn ? (float)(age / IfFadeIn) : age > IfGoalSeconds - IfFadeOut ? (float)((IfGoalSeconds - age) / IfFadeOut) : 1f;
                    if (_ifGoal.style.display != DisplayStyle.Flex) _ifGoal.style.display = DisplayStyle.Flex;
                    _ifGoal.style.opacity = new StyleFloat(Mathf.Clamp01(a));
                }
                else if (_ifGoal.style.display != DisplayStyle.None) _ifGoal.style.display = DisplayStyle.None;
                _ifShownFrames++;
            }
            catch (Exception e)
            {
                _ifBroken = true;
                Plugin.L.LogWarning("In-FM card (lab) switched off for this session after an error: " + e.Message);
                HideInFm("error");
            }
            finally
            {
                long spent = Stopwatch.GetTimestamp() - t0;
                _ifTicks += spent;
                if (spent > _ifTicksMax) _ifTicksMax = spent;
                LogInFmMinute();
            }
        }

        private void ReadInFmSwitch()
        {
            bool on = Plugin.InFmCard?.Value == true;
            string place = "tc";
            try
            {
                var path = Path.Combine(BepInEx.Paths.ConfigPath, "yagobi-infm.txt");
                if (File.Exists(path))
                {
                    var words = File.ReadAllText(path).Trim().Split(new[] { ' ', '\t', '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries);
                    if (words.Length > 0) on = words[0] == "1" || words[0].Equals("on", StringComparison.OrdinalIgnoreCase);
                    if (words.Length > 1 && (words[1] == "tr" || words[1] == "bl" || words[1] == "tc")) place = words[1];
                }
            }
            catch (Exception) { }
            if (on != _ifOn) Plugin.L.LogInfo("In-FM card (lab): " + (on ? "on (" + place + ")" : "off") + ".");
            _ifOn = on;
            _ifPlace = place;
        }

        private void BuildInFm()
        {
            long t0 = Stopwatch.GetTimestamp();
            var (host, root, how) = CreateDocument(OwnName + "InFm", 2f, out var own);
            _ifObject = host;
            _ifSettings = own;
            _ifBuiltPlace = _ifPlace;
            root.pickingMode = PickingMode.Ignore;

            var column = new VisualElement();
            column.pickingMode = PickingMode.Ignore;
            column.style.position = Position.Absolute;
            column.style.alignItems = new StyleEnum<Align>(_ifPlace == "tc" ? Align.Center : _ifPlace == "tr" ? Align.FlexEnd : Align.FlexStart);
            if (_ifPlace == "bl") { column.style.left = 24f; column.style.bottom = 96f; column.style.flexDirection = FlexDirection.ColumnReverse; }
            else if (_ifPlace == "tr") { column.style.right = 24f; column.style.top = 64f; }
            else { column.style.left = 0f; column.style.right = 0f; column.style.top = 64f; }

            // Score strip: 먹빛 box, amber tag, clock, score.
            _ifStrip = new VisualElement();
            _ifStrip.pickingMode = PickingMode.Ignore;
            _ifStrip.style.flexDirection = FlexDirection.Row;
            _ifStrip.style.alignItems = new StyleEnum<Align>(Align.Center);
            _ifStrip.style.backgroundColor = new StyleColor(new Color(BoxBg.r, BoxBg.g, BoxBg.b, 0.92f));
            _ifStrip.style.borderTopWidth = _ifStrip.style.borderBottomWidth = _ifStrip.style.borderLeftWidth = _ifStrip.style.borderRightWidth = new StyleFloat(1f);
            _ifStrip.style.borderTopColor = _ifStrip.style.borderBottomColor = _ifStrip.style.borderLeftColor = _ifStrip.style.borderRightColor = new StyleColor(CardBorder);
            Round(_ifStrip, 6f);
            Pad(_ifStrip, 10f, 5f);
            var tag = Text("야고비 · FM 안", 12f, AccentColor, wrap: false);
            tag.style.marginRight = new StyleLength(10f);
            _ifClock = Text("", 15f, DimColor, wrap: false);
            _ifClock.style.marginRight = new StyleLength(10f);
            _ifClock.style.minWidth = new StyleLength(40f);
            _ifScore = Text("", 15f, TextColor, wrap: false);
            _ifStrip.Add(tag); _ifStrip.Add(_ifClock); _ifStrip.Add(_ifScore);
            column.Add(_ifStrip);

            // GOAL card (hidden until a goal).
            _ifGoal = new VisualElement();
            _ifGoal.pickingMode = PickingMode.Ignore;
            _ifGoal.style.display = DisplayStyle.None;
            _ifGoal.style.marginTop = new StyleLength(8f);
            _ifGoal.style.marginBottom = new StyleLength(8f);
            _ifGoal.style.minWidth = new StyleLength(360f);
            _ifGoal.style.backgroundColor = new StyleColor(new Color(BoxBg.r, BoxBg.g, BoxBg.b, 0.95f));
            _ifGoal.style.borderLeftWidth = new StyleFloat(5f);
            _ifGoal.style.borderLeftColor = new StyleColor(AccentColor);
            Round(_ifGoal, 8f);
            Pad(_ifGoal, 18f, 10f);
            _ifGoalTitle = Text("GOAL", 28f, AccentColor, wrap: false);
            _ifGoalScore = Text("", 15f, TextColor, wrap: false);
            _ifGoalWho = Text("", 13.5f, DimColor, wrap: false);
            _ifGoalWho.style.marginTop = new StyleLength(2f);
            _ifGoal.Add(_ifGoalTitle); _ifGoal.Add(_ifGoalScore); _ifGoal.Add(_ifGoalWho);
            column.Add(_ifGoal);

            foreach (var label in new[] { tag, _ifClock, _ifScore, _ifGoalTitle, _ifGoalScore, _ifGoalWho }) label.pickingMode = PickingMode.Ignore;
            root.Add(column);
            _ifClockText = _ifScoreText = null;
            _ifCreateMs = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            Plugin.L.LogInfo($"In-FM card (lab): drawn inside FM at '{_ifPlace}' in {_ifCreateMs:0.0} ms, {how}.");
        }

        private void HideInFm(string why)
        {
            try { if (_ifObject != null) UnityEngine.Object.Destroy(_ifObject); } catch (Exception) { }
            try { if (_ifSettings != null) UnityEngine.Object.Destroy(_ifSettings); } catch (Exception) { }
            if (_ifObject != null) Plugin.L.LogInfo("In-FM card (lab): removed (" + why + ").");
            _ifObject = null; _ifSettings = null; _ifStrip = _ifGoal = null;
            _ifClock = _ifScore = _ifGoalTitle = _ifGoalScore = _ifGoalWho = null;
            _ifBuiltPlace = null;
        }

        private void LogInFmMinute()
        {
            var now = DateTime.UtcNow;
            if (_ifLogAt == DateTime.MinValue) { _ifLogAt = now; return; }
            if ((now - _ifLogAt).TotalSeconds < 60) return;
            if (_ifOn && _ifFrames > 0)
            {
                double f = Stopwatch.Frequency;
                Plugin.L.LogInfo($"In-FM card (lab) last minute: frames {_ifFrames}, shown {_ifShownFrames}, text updates {_ifUpdates}, goals {_ifGoals}, " +
                    $"our work avg {_ifTicks * 1e6 / f / _ifFrames:0.0} µs/frame, worst {_ifTicksMax * 1000.0 / f:0.00} ms, build {(_ifCreateMs < 0 ? "-" : _ifCreateMs.ToString("0.0"))} ms.");
            }
            _ifLogAt = now;
            _ifTicks = _ifTicksMax = _ifFrames = _ifUpdates = _ifGoals = _ifShownFrames = 0;
        }

        private static int Whole(string v) => int.TryParse(v, System.Globalization.NumberStyles.Integer, System.Globalization.CultureInfo.InvariantCulture, out var n) ? n : -1;

        private static string Short(string club)
        {
            if (string.IsNullOrEmpty(club)) return "?";
            club = club.Trim();
            return club.Length <= 14 ? club : club.Substring(0, 13) + "…";
        }

        /// <summary>The last name in the game's scorer text (best effort; the format differs by screen), or the club name.</summary>
        private static string LastScorer(string scorers, string club)
        {
            if (!string.IsNullOrWhiteSpace(scorers))
            {
                var parts = scorers.Split(new[] { ',', ';', '\n' }, StringSplitOptions.RemoveEmptyEntries);
                var last = parts[parts.Length - 1].Trim();
                if (last.Length > 0) return last.Length <= 40 ? last : last.Substring(0, 39) + "…";
            }
            return club ?? "";
        }
    }
}
