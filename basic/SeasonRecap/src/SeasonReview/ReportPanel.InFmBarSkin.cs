using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Text.Json;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// infm-sbskin-v1 (LAB, default OFF / 'fm'): selectable broadcast scoreboard skins for the in-FM score bar.
    /// Default 'fm' keeps FM's own scoreboard and draws nothing. Supports 'band', 'slim', 'led', 'paper', plus
    /// 4 broadcast-era layouts ('stack', 'ribbon', 'split', 'wings'), coin-shop sets &amp; parts with >= 4.5:1 contrast.
    /// Never hides FM's native scoreboard (that belongs solely to task 23 'board').
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private bool _sbskinOn;
        private string _sbskinId = "fm", _sbskinBuilt;
        private VisualElement _sbHomeWing, _sbAwayWing, _sbScorePill, _sbLowerRow;
        private Label _sbStopChip;
        private string _sbStopCache;
        private readonly List<object> _sbPaintCbs = new();
        private DateTime _sbskinLogAt = DateTime.MinValue, _sbskinJsonCheckAt = DateTime.MinValue;
        private DateTime _sbskinJsonMtime = DateTime.MinValue;
        private string _sbskinJsonBoard;
        private long _sbskinTicks, _sbskinTicksMax, _sbskinFrames, _sbskinBuilds;

        private static string NormalizeSbSkin(string raw)
        {
            switch ((raw ?? "").Trim().ToLowerInvariant())
            {
                case "fm": case "off": case "none": return "fm";
                case "band": case "default": case "1": return "band";
                case "slim": case "capsule": return "slim";
                case "led": case "dot": return "led";
                case "paper": case "news": return "paper";
                case "stack": case "2004": return "stack";
                case "ribbon": case "2008": case "2012": return "ribbon";
                case "split": case "2016": return "split";
                case "wings": case "2023": case "club": return "wings";
                default: return null;
            }
        }

        private string ReadJsonBoardSkin()
        {
            var now = DateTime.UtcNow;
            if ((now - _sbskinJsonCheckAt).TotalSeconds < 2.5) return _sbskinJsonBoard;
            _sbskinJsonCheckAt = now;
            try
            {
                string p = Path.Combine(BepInEx.Paths.ConfigPath, "yagobi-infm.json");
                if (!File.Exists(p)) { _sbskinJsonBoard = null; return null; }
                var mt = File.GetLastWriteTimeUtc(p);
                if (mt == _sbskinJsonMtime) return _sbskinJsonBoard;
                _sbskinJsonMtime = mt;
                using var doc = JsonDocument.Parse(File.ReadAllText(p));
                if (doc.RootElement.ValueKind == JsonValueKind.Object && doc.RootElement.TryGetProperty("board", out var b) && b.ValueKind == JsonValueKind.String)
                    _sbskinJsonBoard = NormalizeSbSkin(b.GetString());
                else _sbskinJsonBoard = null;
            }
            catch (Exception) { _sbskinJsonBoard = null; }
            return _sbskinJsonBoard;
        }

        private string ActiveBarSkin => _sbskinOn ? (_sbskinId ?? "fm") : "band";
        private bool ShouldSkipBarForFmDefault => _sbskinOn && string.Equals(_sbskinId, "fm", StringComparison.OrdinalIgnoreCase);

        private void TickInFmBarSkin(DateTime now)
        {
            if (!_sbskinOn) return;
            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _sbskinFrames++;
                if (_barObject != null && _sbskinBuilt != ActiveBarSkin) HideInFmBar("sbskin changed");
            }
            finally
            {
                try
                {
                    long sp = Stopwatch.GetTimestamp() - t0; _sbskinTicks += sp; if (sp > _sbskinTicksMax) _sbskinTicksMax = sp;
                    if (_sbskinLogAt == DateTime.MinValue) _sbskinLogAt = now;
                    else if ((now - _sbskinLogAt).TotalSeconds >= 60 && _sbskinFrames > 0)
                    {
                        double f = Stopwatch.Frequency;
                        Plugin.L.LogInfo($"In-FM sbskin (lab) last minute: skin '{_sbskinId}', frames {_sbskinFrames}, builds {_sbskinBuilds}, our work avg {_sbskinTicks * 1e6 / f / _sbskinFrames:0.0} µs/frame, worst {_sbskinTicksMax * 1000.0 / f:0.00} ms.");
                        _sbskinLogAt = now; _sbskinTicks = _sbskinTicksMax = _sbskinFrames = _sbskinBuilds = 0;
                    }
                }
                catch (Exception) { }
            }
        }

        private InFmLook ResolveBarSkinLook(string skin)
        {
            var baseLook = TopPartLook;
            bool customSet = (_setsOn && !string.Equals(_setsActiveId, "muk", StringComparison.OrdinalIgnoreCase)) || (_partsOn && _activeTopPart != TopPartKind.None);
            if (skin == "led")
            {
                return customSet && baseLook.Light ? baseLook
                    : new InFmLook(Pc(6, 7, 9, 0.97f), Pc(122, 82, 16), Pc(122, 82, 16, 0.55f), Pc(255, 224, 140), Pc(235, 178, 72), Pc(255, 180, 0), Pc(255, 180, 0), Pc(148, 114, 54), Pc(242, 85, 85), Pc(24, 17, 6, 0.95f), false);
            }
            if (skin == "paper")
            {
                var pBg = customSet && !baseLook.Light ? baseLook.Bg : Pc(242, 236, 224, 0.97f);
                bool lt = RelLum(pBg) > 0.34f;
                return new InFmLook(pBg, lt ? Pc(24, 20, 16) : baseLook.Border, lt ? Pc(24, 20, 16, 0.28f) : baseLook.Divider,
                    EnsureContrast(lt ? Pc(20, 17, 14) : baseLook.Text, pBg, 4.8f, lt),
                    EnsureContrast(lt ? Pc(82, 72, 60) : baseLook.Dim, pBg, 4.55f, lt),
                    EnsureContrast(lt ? Pc(172, 16, 38) : baseLook.Accent, pBg, 4.6f, lt),
                    lt ? Pc(172, 16, 38) : baseLook.ClubEdge, lt ? Pc(112, 102, 90) : baseLook.OpponentEdge,
                    EnsureContrast(Pc(180, 34, 28), pBg, 4.5f, lt), lt ? Pc(224, 215, 198, 0.96f) : baseLook.CloseBg, lt);
            }
            return baseLook;
        }

        private static string Short3Club(string raw)
        {
            string s = ShortClub(raw).Replace(" ", "");
            if (s.Length == 0) return "?";
            bool ascii = true;
            for (int i = 0; i < s.Length; i++) if (s[i] > 127) { ascii = false; break; }
            if (ascii) return (s.Length <= 3 ? s : s.Substring(0, 3)).ToUpperInvariant();
            return s.Length <= 3 ? s : s.Substring(0, 3);
        }

        private void BuildSkinnedBarContent(VisualElement box, InFmLook look, Color edge)
        {
            long t0 = Stopwatch.GetTimestamp();
            _sbPaintCbs.Clear();
            string sk = ActiveBarSkin;
            _sbskinBuilt = sk; _sbStopChip = null; _sbStopCache = null; _sbLowerRow = null;
            bool slim = sk == "slim", led = sk == "led", paper = sk == "paper", stack = sk == "stack";
            bool ribbon = sk == "ribbon", split = sk == "split", wings = sk == "wings";
            bool underClock = ribbon || split || wings;

            float h = slim ? 34f : stack ? 54f : 40f;
            Round(box, slim ? 17f : led || split || wings ? 3f : paper ? 2f : 7f);
            Pad(box, slim ? 14f : wings || split ? 6f : 12f, _moveOn ? 4f : (stack ? 4f : 0f));
            box.style.backgroundColor = new StyleColor(ribbon ? Pc(12, 24, 52, 0.96f) : split || wings ? Pc(26, 10, 38, 0.96f) : look.Bg);
            box.style.borderLeftWidth = new StyleFloat(slim || split || wings ? 1f : paper ? 3f : 4f);
            box.style.borderRightWidth = new StyleFloat(sk == "band" ? 4f : 1f);
            box.style.borderLeftColor = new StyleColor(slim || split || wings ? look.Border : edge);
            box.style.borderRightColor = new StyleColor(sk == "band" ? look.OpponentEdge : look.Border);
            if (paper) { box.style.borderTopWidth = box.style.borderBottomWidth = new StyleFloat(2f); }

            _barTopBand = new VisualElement { pickingMode = PickingMode.Ignore };
            _barTopBand.style.position = Position.Absolute; _barTopBand.style.left = _barTopBand.style.right = _barTopBand.style.top = new StyleLength(0f);
            _barTopBand.style.height = new StyleLength(led ? 3f : 2f);
            _barTopBand.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, (sk == "band" || led) ? 0.45f : 0f));
            box.Add(_barTopBand);

            if (led) AddLedDotStrip(box, look.Accent);

            var outer = new VisualElement { pickingMode = PickingMode.Ignore };
            outer.style.flexDirection = FlexDirection.Column;
            outer.style.alignItems = new StyleEnum<Align>(split || wings ? Align.Center : Align.FlexStart);
            if (_moveOn) box.Add(_mvBar.BuildHandleBar(this, _barHolder, box, look, "점수판", _barPlace == "tr", _barPlace == "tc" ? 740f : BarSideX, BarTopY, 420f,
                f => { outer.style.display = f ? DisplayStyle.None : DisplayStyle.Flex; }));

            var row = _barRow = new VisualElement { pickingMode = PickingMode.Ignore };
            row.style.flexDirection = stack ? FlexDirection.Column : FlexDirection.Row;
            row.style.alignItems = new StyleEnum<Align>(stack ? Align.Stretch : Align.Center);
            if (!stack) row.style.minHeight = new StyleLength(h);

            _barHomeMark = BuildRedCardMark(edge, 0f, 6f); _barHomeMark.style.display = (slim || wings) ? DisplayStyle.None : DisplayStyle.Flex; _barHomeMark.style.width = new StyleLength(3.5f); _barHomeMark.style.height = new StyleLength(15f);
            _barAwayMark = BuildRedCardMark(look.OpponentEdge, 6f, 0f); _barAwayMark.style.display = (slim || wings) ? DisplayStyle.None : DisplayStyle.Flex; _barAwayMark.style.width = new StyleLength(3.5f); _barAwayMark.style.height = new StyleLength(15f);
            float nameFs = slim ? 16.5f : 18f, numFs = slim ? 19f : paper || led || wings || split ? 22f : 20f;
            _barHome = GoalLabel("", nameFs, look.Text, bold: slim || led || paper || ribbon || split || wings);
            _barAway = GoalLabel("", nameFs, look.Text, bold: slim || led || paper || ribbon || split || wings);
            for (int i = 0; i < 3; i++) { _barHomeReds[i] = BuildRedCardMark(look.CancelEdge, 4f, 0f); _barAwayReds[i] = BuildRedCardMark(look.CancelEdge, 0f, 4f); }

            _barHs = GoalLabel("-", numFs, look.Accent, bold: true);
            _barDash = GoalLabel(paper ? "—" : slim ? "-" : ":", slim ? 16f : 18f, look.Dim, bold: true);
            _barDash.style.marginLeft = _barDash.style.marginRight = new StyleLength(slim ? 4f : 6f);
            _barAs = GoalLabel("-", numFs, look.Accent, bold: true);

            _sbHomeWing = new VisualElement { pickingMode = PickingMode.Ignore }; _sbHomeWing.style.flexDirection = FlexDirection.Row; _sbHomeWing.style.alignItems = new StyleEnum<Align>(Align.Center);
            _sbAwayWing = new VisualElement { pickingMode = PickingMode.Ignore }; _sbAwayWing.style.flexDirection = FlexDirection.Row; _sbAwayWing.style.alignItems = new StyleEnum<Align>(Align.Center);
            _sbScorePill = new VisualElement { pickingMode = PickingMode.Ignore }; _sbScorePill.style.flexDirection = FlexDirection.Row; _sbScorePill.style.alignItems = new StyleEnum<Align>(Align.Center);

            if (stack)
            {
                _sbHomeWing.Add(_barHomeMark); _sbHomeWing.Add(_barHome); for (int i = 0; i < 3; i++) _sbHomeWing.Add(_barHomeReds[i]);
                _barHs.style.marginLeft = new StyleLength(14f); _sbHomeWing.Add(_barHs);
                _sbAwayWing.style.marginTop = new StyleLength(3f); _barAwayMark.style.marginLeft = new StyleLength(0f); _barAwayMark.style.marginRight = new StyleLength(6f);
                _sbAwayWing.Add(_barAwayMark); _sbAwayWing.Add(_barAway); for (int i = 0; i < 3; i++) _sbAwayWing.Add(_barAwayReds[i]);
                _barAs.style.marginLeft = new StyleLength(14f); _sbAwayWing.Add(_barAs);
                row.Add(_sbHomeWing); row.Add(_sbAwayWing);
            }
            else
            {
                if (ribbon || split || wings) { Pad(_sbHomeWing, 10f, 3f); Pad(_sbAwayWing, 10f, 3f); Round(_sbHomeWing, 3f); Round(_sbAwayWing, 3f); }
                _sbHomeWing.Add(_barHomeMark); _sbHomeWing.Add(_barHome);
                for (int i = 0; i < 3; i++) _sbHomeWing.Add(_barHomeReds[i]);

                _sbScorePill.style.marginLeft = _sbScorePill.style.marginRight = new StyleLength(slim ? 8f : 10f);
                Color spBg = slim ? Color.clear : ribbon ? Pc(10, 20, 46) : split ? Pc(8, 228, 132) : wings ? Pc(24, 9, 36) : led ? Pc(18, 13, 4) : look.CloseBg;
                _sbScorePill.style.backgroundColor = new StyleColor(spBg);
                if (!slim)
                {
                    _sbScorePill.style.borderTopWidth = _sbScorePill.style.borderBottomWidth = _sbScorePill.style.borderLeftWidth = _sbScorePill.style.borderRightWidth = new StyleFloat(1f);
                    _sbScorePill.style.borderTopColor = _sbScorePill.style.borderBottomColor = _sbScorePill.style.borderLeftColor = _sbScorePill.style.borderRightColor = new StyleColor(look.Border);
                    Round(_sbScorePill, paper || led ? 2f : 5f); Pad(_sbScorePill, 10f, 1f);
                }
                _sbScorePill.Add(_barHs); _sbScorePill.Add(_barDash); _sbScorePill.Add(_barAs);

                for (int i = 0; i < 3; i++) _sbAwayWing.Add(_barAwayReds[i]);
                _sbAwayWing.Add(_barAway); _sbAwayWing.Add(_barAwayMark);
                row.Add(_sbHomeWing); row.Add(_sbScorePill); row.Add(_sbAwayWing);
            }

            _barClockPill = new VisualElement { pickingMode = PickingMode.Ignore }; _barClockPill.style.flexDirection = FlexDirection.Row; _barClockPill.style.alignItems = new StyleEnum<Align>(Align.Center);
            Color clkBg = slim ? Color.clear : split ? Pc(246, 248, 252, 0.98f) : underClock ? Pc(18, 12, 30, 0.96f) : paper ? Pc(226, 217, 200) : new Color(edge.r, edge.g, edge.b, 0.16f);
            _barClockPill.style.backgroundColor = new StyleColor(clkBg); Round(_barClockPill, 4f); Pad(_barClockPill, slim ? 2f : 8f, 1f);
            Color minCol = split ? Pc(16, 20, 32) : underClock ? Color.white : look.Accent;
            Color perCol = split ? Pc(66, 76, 94) : underClock ? Pc(214, 220, 232) : look.Text;
            _barMin = GoalLabel("", slim ? 16.5f : 18f, minCol, bold: true); _barMin.style.marginRight = new StyleLength(slim ? 0f : 5f);
            _sbStopChip = GoalLabel("", 15f, split ? Pc(180, 20, 42) : Pc(255, 204, 78), bold: true); _sbStopChip.style.marginRight = new StyleLength(5f); _sbStopChip.style.display = DisplayStyle.None;
            _barPeriod = GoalLabel("", 16.5f, perCol, bold: paper || led);
            _barClockPill.Add(_barMin); _barClockPill.Add(_sbStopChip); if (!slim) _barClockPill.Add(_barPeriod);

            if (!underClock) { row.Add(BuildBarDivider(look.Divider)); row.Add(_barClockPill); }
            outer.Add(row);
            if (underClock) { _sbLowerRow = new VisualElement { pickingMode = PickingMode.Ignore }; _sbLowerRow.style.flexDirection = FlexDirection.Row; _sbLowerRow.style.marginTop = new StyleLength(2f); _sbLowerRow.Add(_barClockPill); outer.Add(_sbLowerRow); }
            box.Add(outer);
            _sbskinBuilds++; _sbskinTicks += Stopwatch.GetTimestamp() - t0;
        }

        private void AddLedDotStrip(VisualElement box, Color amber)
        {
            var strip = new VisualElement { pickingMode = PickingMode.Ignore };
            strip.style.position = Position.Absolute; strip.style.left = strip.style.right = new StyleLength(6f); strip.style.bottom = new StyleLength(2f); strip.style.height = new StyleLength(3f);
            Try(() =>
            {
                var cb = DelegateSupport.ConvertDelegate<Il2CppSystem.Action<MeshGenerationContext>>(new Action<MeshGenerationContext>(ctx =>
                {
                    var p = ctx.painter2D; if (p == null) return;
                    p.fillColor = new Color(amber.r, amber.g, amber.b, 0.25f);
                    float w = strip.layout.width > 10f ? strip.layout.width : 320f;
                    for (float x = 2f; x < w - 4f; x += 8f) { p.BeginPath(); p.Arc(new Vector2(x, 1.5f), 1.0f, 0f, 360f); p.Fill(); }
                }));
                strip.generateVisualContent = cb; _sbPaintCbs.Add(cb);
            });
            box.Add(strip);
        }

        private void ApplyBarSkinColorsAndNames(DateTime now, string home, string away, bool mineHome, Color edge, InFmLook look)
        {
            string sk = ActiveBarSkin;
            bool slim = sk == "slim", wings = sk == "wings", ribbon = sk == "ribbon", split = sk == "split";
            string hName = slim ? Short3Club(home) : (wings && _barHomeFlashUntil > now ? "GOAL!" : ShortClub(home));
            string aName = slim ? Short3Club(away) : (wings && _barAwayFlashUntil > now ? "GOAL!" : ShortClub(away));
            SetBarText(_barHome, ref _barHomeText, hName);
            SetBarText(_barAway, ref _barAwayText, aName);

            Color hCol = mineHome ? edge : Pc(44, 78, 138);
            Color aCol = !mineHome ? edge : Pc(138, 42, 58);
            if (sk == "band")
            {
                _barBox.style.borderLeftColor = new StyleColor(cCol(mineHome, edge, look.OpponentEdge));
                _barBox.style.borderRightColor = new StyleColor(cCol(!mineHome, edge, look.OpponentEdge));
            }
            if (wings && _sbHomeWing != null && _sbAwayWing != null)
            {
                _sbHomeWing.style.backgroundColor = new StyleColor(hCol);
                _sbAwayWing.style.backgroundColor = new StyleColor(aCol);
                _barHome.style.color = new StyleColor(EnsureContrast(Color.white, hCol, 4.5f, RelLum(hCol) > 0.36f));
                _barAway.style.color = new StyleColor(EnsureContrast(Color.white, aCol, 4.5f, RelLum(aCol) > 0.36f));
                _barHs.style.color = _barDash.style.color = _barAs.style.color = new StyleColor(Color.white);
            }
            else if (ribbon && _sbHomeWing != null && _sbAwayWing != null)
            {
                var plate = Pc(243, 246, 250, 0.98f); var ink = Pc(15, 23, 42);
                _sbHomeWing.style.backgroundColor = _sbAwayWing.style.backgroundColor = new StyleColor(plate);
                _barHome.style.color = _barAway.style.color = new StyleColor(ink);
                _barHs.style.color = _barDash.style.color = _barAs.style.color = new StyleColor(Color.white);
            }
            else if (split && _sbHomeWing != null && _sbAwayWing != null)
            {
                _sbHomeWing.style.backgroundColor = _sbAwayWing.style.backgroundColor = new StyleColor(Pc(34, 11, 46));
                _barHome.style.color = _barAway.style.color = new StyleColor(Color.white);
                _barHs.style.color = _barDash.style.color = _barAs.style.color = new StyleColor(Pc(16, 8, 24));
            }
            static Color cCol(bool ours, Color e, Color o) => ours ? e : o;
        }

        private static string FormatFixedKoreanPeriod(string period)
        {
            // Bug fix: when FM leaves period empty, never guess '연장' from minute > 90 (90+3' stoppage time); show nothing.
            string p = (period ?? "").Trim();
            if (p.Length == 0) return "";
            if (p.IndexOf("pen", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("shoot", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("승부", StringComparison.Ordinal) >= 0) return "승부차기";
            if (p.IndexOf("extra", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("연장", StringComparison.Ordinal) >= 0)
            {
                if (p.IndexOf("second", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("2nd", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("후반", StringComparison.Ordinal) >= 0) return "연장 후반";
                if (p.IndexOf("first", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("1st", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("전반", StringComparison.Ordinal) >= 0) return "연장 전반";
                return "연장";
            }
            if (p.IndexOf("second", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("2nd", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("후반", StringComparison.Ordinal) >= 0) return "후반";
            if (p.IndexOf("first", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("1st", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("전반", StringComparison.Ordinal) >= 0) return "전반";
            return "";
        }
    }
}
