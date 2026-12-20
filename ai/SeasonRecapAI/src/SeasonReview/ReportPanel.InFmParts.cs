using System;
using System.Diagnostics;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// infm-parts-v1 (LAB, default OFF): applies Yagobi's 14 coin-shop overlay part skins
    /// (5 ovgoal: flood, mosaic, net, sea, smoke; 9 ovtop: board, bug, dot, flip2, pennant, scarf2, sea, slate3, ticket)
    /// onto in-FM GOAL, info, and score bar cards at build time, with automatic WCAG >= 4.5:1 contrast adjustment.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private enum GoalPartKind : byte { None = 0, Flood, Mosaic, Net, Sea, Smoke }
        private enum TopPartKind : byte { None = 0, Board, Bug, Dot, Flip2, Pennant, Scarf2, Sea, Slate3, Ticket }

        private readonly struct PartSkinSpec
        {
            public readonly bool OverrideBg, Light;
            public readonly Color Bg, Bg2, Border, Text, Dim, Accent, CloseBg;
            public readonly float Radius, LeftEdgeWidth;
            public PartSkinSpec(bool overrideBg, bool light, Color bg, Color bg2, Color border,
                Color text, Color dim, Color accent, Color closeBg, float radius, float leftEdgeWidth)
            {
                OverrideBg = overrideBg; Light = light; Bg = bg; Bg2 = bg2; Border = border;
                Text = text; Dim = dim; Accent = accent; CloseBg = closeBg; Radius = radius; LeftEdgeWidth = leftEdgeWidth;
            }
        }

        private static Color Pc(byte r, byte g, byte b, float a = 1f) => new Color(r / 255f, g / 255f, b / 255f, a);

        private static PartSkinSpec GetGoalPartSpec(GoalPartKind kind, InFmLook baseLook, Color club)
        {
            bool lt = baseLook.Light;
            return kind switch
            {
                GoalPartKind.Flood => new(true, lt, lt ? Pc(247, 244, 236, 0.97f) : Pc(24, 30, 40, 0.96f), Pc(255, 255, 255, lt ? 0.45f : 0.22f),
                    Pc(244, 179, 36), baseLook.Text, baseLook.Dim, lt ? Pc(168, 16, 42) : Pc(252, 201, 78), baseLook.CloseBg, 7f, 5f),
                GoalPartKind.Mosaic => new(false, lt, baseLook.Bg, Pc(242, 182, 50), Pc(242, 182, 50),
                    baseLook.Text, baseLook.Dim, baseLook.Accent, baseLook.CloseBg, 6f, 6f),
                GoalPartKind.Net => new(false, lt, baseLook.Bg, lt ? Pc(22, 19, 15, 0.12f) : Pc(255, 255, 255, 0.14f),
                    lt ? Pc(184, 13, 41) : Pc(244, 179, 36), baseLook.Text, baseLook.Dim, baseLook.Accent, baseLook.CloseBg, 6f, 5f),
                GoalPartKind.Sea => new(false, lt, baseLook.Bg, Pc(31, 78, 121), lt ? Pc(31, 78, 121) : Pc(158, 203, 255),
                    baseLook.Text, baseLook.Dim, lt ? Pc(23, 67, 112) : Pc(158, 203, 255), baseLook.CloseBg, 7f, 6f),
                GoalPartKind.Smoke => new(true, lt, lt ? Pc(245, 236, 224, 0.97f) : Pc(24, 17, 15, 0.96f), Pc(249, 115, 22, lt ? 0.24f : 0.34f),
                    lt ? Pc(194, 65, 12) : Pc(249, 115, 22), baseLook.Text, baseLook.Dim, lt ? Pc(180, 48, 10) : Pc(253, 186, 116), baseLook.CloseBg, 7f, 5f),
                _ => default,
            };
        }

        private static PartSkinSpec GetTopPartSpec(TopPartKind kind, Color club)
        {
            var dc = DarkenForContrast(club, 0.16f);
            return kind switch
            {
                TopPartKind.Board => new(true, false, Pc(25, 50, 36, 0.96f), Pc(230, 242, 233, 0.72f), Pc(185, 214, 194), Pc(236, 246, 239), Pc(184, 209, 193), Pc(253, 230, 138), Pc(18, 37, 26, 0.94f), 4f, 4f),
                TopPartKind.Bug => new(true, false, Pc(11, 15, 20, 0.96f), Pc(242, 182, 50), Pc(56, 64, 78), Pc(248, 250, 252), Pc(179, 190, 206), Pc(242, 182, 50), Pc(24, 30, 40, 0.94f), 4f, 5f),
                TopPartKind.Dot => new(true, false, Pc(5, 6, 8, 0.97f), Pc(251, 191, 36, 0.16f), Pc(63, 63, 70), Pc(253, 230, 138), Pc(245, 176, 42), Pc(251, 191, 36), Pc(18, 18, 22, 0.95f), 3f, 4f),
                TopPartKind.Flip2 => new(true, false, Pc(21, 21, 23, 0.96f), Pc(43, 43, 47), Pc(64, 64, 70), Pc(245, 245, 247), Pc(184, 188, 196), Pc(252, 203, 78), Pc(35, 35, 39, 0.95f), 6f, 4f),
                TopPartKind.Pennant => new(true, false, dc, Pc(242, 182, 50), Pc(242, 182, 50, 0.65f), Pc(255, 255, 255), Pc(228, 216, 220), Pc(253, 224, 112), new Color(dc.r * 0.72f, dc.g * 0.72f, dc.b * 0.72f, 0.95f), 0f, 6f),
                TopPartKind.Scarf2 => new(true, false, Pc(14, 14, 16, 0.95f), Pc(242, 182, 50), Pc(58, 58, 66), Pc(244, 245, 247), Pc(184, 190, 201), Pc(242, 182, 50), Pc(28, 28, 34, 0.94f), 4f, 5f),
                TopPartKind.Sea => new(true, false, Pc(13, 17, 23, 0.96f), Pc(31, 78, 121), Pc(112, 162, 214, 0.65f), Pc(244, 248, 252), Pc(180, 196, 216), Pc(158, 203, 255), Pc(23, 32, 46, 0.94f), 5f, 6f),
                TopPartKind.Slate3 => new(true, false, Pc(38, 43, 48, 0.96f), Pc(26, 29, 33), Pc(86, 94, 102), Pc(241, 244, 246), Pc(190, 198, 206), Pc(255, 218, 112), Pc(29, 33, 37, 0.94f), 4f, 4f),
                TopPartKind.Ticket => new(true, true, Pc(244, 239, 227, 0.97f), Pc(122, 31, 43), Pc(185, 168, 138), Pc(31, 26, 20), Pc(88, 76, 62), Pc(122, 31, 43), Pc(226, 217, 198, 0.95f), 6f, 5f),
                _ => default,
            };
        }

        private bool _partsOn;
        private string _partGoalSw, _partTopSw, _partGoalPush, _partTopPush;
        private GoalPartKind _activeGoalPart;
        private TopPartKind _activeTopPart;
        private VisualElement _igPartLayer;
        private DateTime _partsLogAt = DateTime.MinValue;
        private long _partsTicks, _partsFrames, _partsBuilds;

        private InFmLook GoalPartLook => _partsOn && _activeGoalPart != GoalPartKind.None
            ? ResolvePartLook(_igLook, GetGoalPartSpec(_activeGoalPart, _igLook, _igLook.ResolveClubEdge(TryGetOurClubColor()))) : _igLook;

        private InFmLook TopPartLook => _partsOn && _activeTopPart != TopPartKind.None
            ? ResolvePartLook(_igLook, GetTopPartSpec(_activeTopPart, _igLook.ResolveClubEdge(TryGetOurClubColor()))) : PieceLook("top");

        internal void ApplyInFmPushParts(string goalId, string topId)
        {
            _partGoalPush = NormalizeGoalPartName(goalId);
            _partTopPush = NormalizeTopPartName(topId);
            RefreshActiveInFmParts();
        }

        private void UpdateInFmParts(bool on, string swGoal, string swTop)
        {
            long t0 = Stopwatch.GetTimestamp();
            bool prevOn = _partsOn; _partsOn = on;
            _partGoalSw = NormalizeGoalPartName(swGoal);
            _partTopSw = NormalizeTopPartName(swTop);
            RefreshActiveInFmParts(prevOn != on);
            if (_partsOn) _partsTicks += Stopwatch.GetTimestamp() - t0;
        }

        private void RefreshActiveInFmParts(bool forceLog = false)
        {
            var wantGoal = _partsOn ? ParseGoalPart(_partGoalSw ?? _partGoalPush) : GoalPartKind.None;
            var wantTop = _partsOn ? ParseTopPart(_partTopSw ?? _partTopPush) : TopPartKind.None;
            bool gChanged = wantGoal != _activeGoalPart, tChanged = wantTop != _activeTopPart;
            _activeGoalPart = wantGoal; _activeTopPart = wantTop;
            if (forceLog || gChanged || tChanged)
                Plugin.L.LogInfo(_partsOn ? $"In-FM parts (lab): on (goal={GoalPartId(wantGoal)}, top={TopPartId(wantTop)})." : "In-FM parts (lab): off.");
            if (gChanged && _igObject != null) HideInFmGoal("part change");
            if (tChanged)
            {
                if (_infoObject != null) HideInFmInfo("part change");
                if (_barObject != null) HideInFmBar("part change");
            }
        }

        private static string StripPartPrefix(string raw, string prefix)
        {
            if (string.IsNullOrWhiteSpace(raw)) return null;
            string s = raw.Trim().ToLowerInvariant();
            if (s.StartsWith("ysk-")) s = s.Substring(4);
            if (s.StartsWith(prefix)) s = s.Substring(prefix.Length);
            return s.Length == 3 && s[0] == 's' && char.IsDigit(s[1]) && char.IsDigit(s[2]) ? "sea" : s;
        }

        private static string NormalizeGoalPartName(string raw) { string s = StripPartPrefix(raw, "ovgoal-"); return ParseGoalPart(s) != GoalPartKind.None ? s : null; }
        private static string NormalizeTopPartName(string raw) { string s = StripPartPrefix(raw, "ovtop-"); return ParseTopPart(s) != TopPartKind.None ? s : null; }

        private static GoalPartKind ParseGoalPart(string id) => id switch
        {
            "flood" => GoalPartKind.Flood, "mosaic" => GoalPartKind.Mosaic, "net" => GoalPartKind.Net,
            "sea" => GoalPartKind.Sea, "smoke" => GoalPartKind.Smoke, _ => GoalPartKind.None
        };

        private static TopPartKind ParseTopPart(string id) => id switch
        {
            "board" => TopPartKind.Board, "bug" => TopPartKind.Bug, "dot" => TopPartKind.Dot,
            "flip2" => TopPartKind.Flip2, "pennant" => TopPartKind.Pennant, "scarf2" => TopPartKind.Scarf2,
            "sea" => TopPartKind.Sea, "slate3" => TopPartKind.Slate3, "ticket" => TopPartKind.Ticket, _ => TopPartKind.None
        };

        private static string GoalPartId(GoalPartKind k) => k == GoalPartKind.None ? "none" : k.ToString().ToLowerInvariant();
        private static string TopPartId(TopPartKind k) => k == TopPartKind.None ? "none" : k.ToString().ToLowerInvariant();

        private static InFmLook ResolvePartLook(InFmLook baseLook, PartSkinSpec spec)
        {
            Color bg = spec.OverrideBg ? spec.Bg : baseLook.Bg;
            bool light = RelLum(bg) > 0.34f;
            Color closeBg = spec.OverrideBg ? spec.CloseBg : baseLook.CloseBg;
            Color pillBg = BlendBg(closeBg, bg);
            bool lightPill = RelLum(pillBg) > 0.34f;
            Color text = EnsureContrast(EnsureContrast(spec.Text, bg, 4.6f, light), pillBg, 4.55f, lightPill);
            Color dim = EnsureContrast(EnsureContrast(spec.Dim, bg, 4.55f, light), pillBg, 4.52f, lightPill);
            Color accent = EnsureContrast(EnsureContrast(spec.Accent, bg, 4.55f, light), pillBg, 4.52f, lightPill);
            Color div = light ? new Color(0.12f, 0.10f, 0.08f, 0.24f) : new Color(1f, 1f, 1f, 0.18f);
            Color opp = light ? Pc(108, 100, 90) : Pc(136, 145, 160);
            Color bad = EnsureContrast(light ? Pc(176, 32, 26) : Pc(242, 92, 92), bg, 4.5f, light);
            return new InFmLook(bg, spec.Border, div, text, dim, accent, accent, opp, bad, closeBg, light);
        }

        private static Color BlendBg(Color fg, Color under)
        {
            float a = Mathf.Clamp01(fg.a);
            return new Color(fg.r * a + under.r * (1f - a), fg.g * a + under.g * (1f - a), fg.b * a + under.b * (1f - a), 1f);
        }

        private static Color DarkenForContrast(Color c, float maxLum)
        {
            c.a = 1f;
            for (int i = 0; i < 16 && RelLum(c) > maxLum; i++) c = new Color(c.r * 0.86f, c.g * 0.86f, c.b * 0.86f, 1f);
            return new Color(c.r, c.g, c.b, 0.96f);
        }

        private static float SrgbChan(float v) => v <= 0.03928f ? v / 12.92f : Mathf.Pow((v + 0.055f) / 1.055f, 2.4f);
        private static float RelLum(Color c) => 0.2126f * SrgbChan(Mathf.Clamp01(c.r)) + 0.7152f * SrgbChan(Mathf.Clamp01(c.g)) + 0.0722f * SrgbChan(Mathf.Clamp01(c.b));
        private static float ContrastRatio(Color a, Color b) { float l1 = RelLum(a), l2 = RelLum(b); return l1 > l2 ? (l1 + 0.05f) / (l2 + 0.05f) : (l2 + 0.05f) / (l1 + 0.05f); }

        private static Color EnsureContrast(Color fg, Color bg, float minRatio, bool lightBg)
        {
            fg.a = 1f;
            if (ContrastRatio(fg, bg) >= minRatio) return fg;
            Color target = lightBg ? new Color(0.06f, 0.05f, 0.04f, 1f) : new Color(0.98f, 0.98f, 0.99f, 1f);
            for (int step = 1; step <= 20; step++)
            {
                Color cand = Color.Lerp(fg, target, step / 20f);
                if (ContrastRatio(cand, bg) >= minRatio) return cand;
            }
            return P4Contrast(bg);
        }

        private void DecorateGoalPart(VisualElement card, InFmLook look)
        {
            _igPartLayer = null;
            if (!_partsOn || _activeGoalPart == GoalPartKind.None || card == null) return;
            long t0 = Stopwatch.GetTimestamp();
            var club = look.ResolveClubEdge(TryGetOurClubColor());
            var spec = GetGoalPartSpec(_activeGoalPart, _igLook, club);
            Round(card, spec.Radius);
            card.style.borderLeftWidth = new StyleFloat(spec.LeftEdgeWidth);
            var layer = _igPartLayer = MakeAbsLayer();
            if (_activeGoalPart == GoalPartKind.Net)
            {
                layer.Add(MakeHorizBand(0f, true, 5f, spec.Bg2));
                layer.Add(MakeHorizBand(0f, false, 5f, spec.Bg2));
                for (int i = 0; i < 14; i++)
                {
                    layer.Add(MakeEdgeBox(18f + i * 38f, 0f, 1f, 8f, spec.Bg2, fromRight: false, fromBottom: false));
                    layer.Add(MakeEdgeBox(18f + i * 38f, 0f, 1f, 8f, spec.Bg2, fromRight: false, fromBottom: true));
                }
            }
            else if (_activeGoalPart == GoalPartKind.Flood)
            {
                layer.Add(MakeHorizBand(0f, true, 7f, spec.Bg2));
                layer.Add(MakeHorizBand(7f, true, 3f, new Color(spec.Bg2.r, spec.Bg2.g, spec.Bg2.b, spec.Bg2.a * 0.45f)));
            }
            else if (_activeGoalPart == GoalPartKind.Mosaic)
            {
                var strip = MakeHorizBand(0f, true, 5f, Color.clear);
                strip.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                for (int i = 0; i < 24; i++) strip.Add(MakeStripeTile(24f, 5f, i % 2 == 0 ? club : Pc(242, 182, 50)));
                layer.Add(strip);
            }
            else if (_activeGoalPart == GoalPartKind.Sea)
            {
                layer.Add(MakeHorizBand(0f, true, 4f, Pc(31, 78, 121)));
                layer.Add(MakeHorizBand(4f, true, 2f, Pc(158, 203, 255, 0.65f)));
                layer.Add(MakeStampPill("SEA", Pc(31, 78, 121), Pc(235, 245, 255)));
            }
            else if (_activeGoalPart == GoalPartKind.Smoke)
            {
                layer.Add(MakeHorizBand(0f, false, 7f, spec.Bg2));
                layer.Add(MakeHorizBand(7f, false, 4f, new Color(spec.Bg2.r, spec.Bg2.g, spec.Bg2.b, spec.Bg2.a * 0.45f)));
            }
            card.Insert(0, layer);
            _partsBuilds++; _partsTicks += Stopwatch.GetTimestamp() - t0;
        }

        private void DecorateTopPart(VisualElement box, VisualElement topBand, InFmLook look, bool isBar)
        {
            if (!_partsOn || _activeTopPart == TopPartKind.None || box == null) return;
            long t0 = Stopwatch.GetTimestamp();
            var club = _igLook.ResolveClubEdge(TryGetOurClubColor());
            var spec = GetTopPartSpec(_activeTopPart, club);
            Round(box, spec.Radius);
            box.style.borderLeftWidth = new StyleFloat(spec.LeftEdgeWidth);
            if (topBand != null && (_activeTopPart == TopPartKind.Ticket || _activeTopPart == TopPartKind.Board || _activeTopPart == TopPartKind.Bug))
                topBand.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            var layer = MakeAbsLayer();
            if (_activeTopPart == TopPartKind.Bug) layer.Add(MakeHorizBand(0f, false, 3f, Pc(242, 182, 50)));
            else if (_activeTopPart == TopPartKind.Ticket)
            {
                var nL = MakeEdgeBox(-5f, isBar ? 13f : 22f, 10f, 10f, Pc(24, 28, 34), false, false); Round(nL, 5f);
                var nR = MakeEdgeBox(-5f, isBar ? 13f : 22f, 10f, 10f, Pc(24, 28, 34), true, false); Round(nR, 5f);
                layer.Add(nL); layer.Add(nR);
                for (int i = 0; i < (isBar ? 4 : 12); i++)
                    layer.Add(MakeEdgeBox(isBar ? 74f : 10f + i * 30f, isBar ? 4f + i * 8f : 34f, isBar ? 2f : 14f, isBar ? 4f : 1f, Pc(122, 31, 43, 0.35f), false, false));
            }
            else if (_activeTopPart == TopPartKind.Board)
            {
                var f = MakeAbsLayer(); f.style.left = f.style.right = f.style.top = f.style.bottom = new StyleLength(3f);
                f.style.borderTopWidth = f.style.borderBottomWidth = f.style.borderLeftWidth = f.style.borderRightWidth = new StyleFloat(1f);
                f.style.borderTopColor = f.style.borderBottomColor = f.style.borderLeftColor = f.style.borderRightColor = new StyleColor(spec.Bg2);
                Round(f, 2f); layer.Add(f);
            }
            else if (_activeTopPart == TopPartKind.Dot)
            {
                var row = MakeHorizBand(2f, true, 3f, Color.clear); row.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                for (int i = 0; i < 28; i++) { var d = MakeStripeTile(2f, 2f, spec.Bg2); d.style.marginRight = new StyleLength(11f); row.Add(d); }
                layer.Add(row);
            }
            else if (_activeTopPart == TopPartKind.Flip2)
            {
                layer.Add(MakeHorizBand(isBar ? 18f : 20f, true, 1f, Pc(0, 0, 0, 0.65f)));
                layer.Add(MakeHorizBand(0f, false, 2f, Pc(10, 10, 12)));
            }
            else if (_activeTopPart == TopPartKind.Pennant)
            {
                layer.Add(MakeHorizBand(0f, true, 3f, Pc(242, 182, 50, 0.85f)));
                layer.Add(MakeEdgeBox(0f, 0f, 8f, isBar ? 38f : 28f, Pc(242, 182, 50, 0.88f), true, false));
            }
            else if (_activeTopPart == TopPartKind.Slate3) layer.Add(MakeHorizBand(0f, false, 3f, spec.Bg2));
            else if (_activeTopPart == TopPartKind.Scarf2)
            {
                var scarf = MakeHorizBand(0f, false, 5f, Color.clear); scarf.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                for (int i = 0; i < 26; i++) scarf.Add(MakeStripeTile(i % 2 == 0 ? 12f : 6f, 5f, i % 2 == 0 ? club : Pc(242, 182, 50)));
                layer.Add(scarf);
            }
            else if (_activeTopPart == TopPartKind.Sea)
            {
                layer.Add(MakeHorizBand(0f, true, 3f, Pc(31, 78, 121)));
                if (!isBar) layer.Add(MakeStampPill("SEA", Pc(31, 78, 121), Pc(235, 245, 255)));
            }
            box.Insert(0, layer);
            _partsBuilds++; _partsTicks += Stopwatch.GetTimestamp() - t0;
        }

        private static VisualElement MakeAbsLayer()
        {
            var e = new VisualElement { pickingMode = PickingMode.Ignore };
            e.style.position = new StyleEnum<Position>(Position.Absolute);
            e.style.left = e.style.right = e.style.top = e.style.bottom = new StyleLength(0f);
            return e;
        }

        private static VisualElement MakeHorizBand(float offset, bool top, float h, Color c)
        {
            var b = new VisualElement { pickingMode = PickingMode.Ignore };
            b.style.position = new StyleEnum<Position>(Position.Absolute);
            b.style.left = b.style.right = new StyleLength(0f);
            if (top) b.style.top = new StyleLength(offset); else b.style.bottom = new StyleLength(offset);
            b.style.height = new StyleLength(h); b.style.backgroundColor = new StyleColor(c);
            return b;
        }

        private static VisualElement MakeEdgeBox(float x, float y, float w, float h, Color c, bool fromRight, bool fromBottom)
        {
            var b = new VisualElement { pickingMode = PickingMode.Ignore };
            b.style.position = new StyleEnum<Position>(Position.Absolute);
            if (fromRight) b.style.right = new StyleLength(x); else b.style.left = new StyleLength(x);
            if (fromBottom) b.style.bottom = new StyleLength(y); else b.style.top = new StyleLength(y);
            b.style.width = new StyleLength(w); b.style.height = new StyleLength(h);
            b.style.backgroundColor = new StyleColor(c);
            return b;
        }

        private static VisualElement MakeStripeTile(float w, float h, Color c)
        {
            var t = new VisualElement { pickingMode = PickingMode.Ignore };
            t.style.width = new StyleLength(w); t.style.height = new StyleLength(h);
            t.style.backgroundColor = new StyleColor(c);
            return t;
        }

        private VisualElement MakeStampPill(string text, Color bg, Color fg)
        {
            var pill = MakeEdgeBox(46f, 6f, 0f, 0f, bg, true, false);
            pill.style.width = pill.style.height = new StyleLength(StyleKeyword.Auto);
            Round(pill, 3f); Pad(pill, 5f, 1f);
            pill.Add(GoalLabel(text, 13.5f, EnsureContrast(fg, bg, 4.55f, RelLum(bg) > 0.34f), bold: true));
            return pill;
        }

        private void LogInFmPartsMinute(DateTime now)
        {
            if (_partsLogAt == DateTime.MinValue) { _partsLogAt = now; return; }
            if ((now - _partsLogAt).TotalSeconds < 60) return;
            if (_partsOn)
            {
                double avgUs = _partsTicks * 1e6 / Stopwatch.Frequency / Math.Max(1, _partsFrames);
                Plugin.L.LogInfo($"In-FM parts (lab) last minute: goal '{GoalPartId(_activeGoalPart)}', top '{TopPartId(_activeTopPart)}', builds {_partsBuilds}, our work avg {avgUs:0.0} µs/frame.");
            }
            _partsLogAt = now; _partsTicks = _partsFrames = _partsBuilds = 0;
        }
    }
}
