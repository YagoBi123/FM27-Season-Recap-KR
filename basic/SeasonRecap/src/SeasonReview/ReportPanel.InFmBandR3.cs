using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // The same document, verdict, mover and upload completion callback serve all
    // looks. R3 adds just a split score, a backing rule and a reason label.
    internal sealed partial class ReportPanel
    {
        private sealed class BandR3
        {
            internal string Style = "";
            internal Label Home, Away, Dash, Reason;
            internal VisualElement Rule, TimeTile, Lights;
            internal Label GroundClub;
            internal string GroundAssist;
            internal string HomeName, AwayName, Scorer, Announcement;
            internal bool Special, Cancel, Theirs, HasWord, Offset, NoTransform;
            internal bool SetBand => Style is "d" or "e" or "f" or "g";
            internal int LitHome = -1, LitAway = -1;
            internal int Phase = -1;
            internal float LastOpacity = -1;
        }

        private static float BandR3Width(string style) => style switch
        {
            "b" => 756f, "c" => 780f, "d" => 810f, "e" => 790f, "f" => 742f, "g" => 710f, _ => 768f
        };
        private static float BandR3Height(string style) => style switch
        {
            "b" => 202f, "c" => 214f, "d" => 84f, "e" => 168f, "f" => 204f, "g" => 128f, _ => 210f
        };

        private BandR3 CreateR3Band()
        {
            var v = _igBand;
            var s = new BandR3
            {
                Rule = BandBox(v.ScorePlate),
                Home = BandLabel(_igBandInner, Color.white),
                Away = BandLabel(_igBandInner, Color.white),
                Dash = BandLabel(_igBandInner, Color.white),
                Reason = BandLabel(_igBandInner, Color.white)
            };
            s.Dash.text = "–";
            HideR3Labels(s);
            return s;
        }

        private void PollBandStyle()
        {
            var v = _igBand;
            if (v?.Ready != true) return;
            string want = R3Style("goal");
            if (want != (v.R3?.Style ?? "") && (want.Length == 0 || !R3KickHold()))
                RefreshGoalLook();
            else if (v.Styled && Mathf.Abs(v.BaseWidth - BandR3Width(v.R3.Style) * R3Unit()) > .05f)
                ReflowBandStyle(v.R3.Style);
        }

        private void ReflowBandStyle(string style)
        {
            float w = style.Length == 0 ? PpPx(IgBandBoxW) : BandR3Width(style) * R3Unit();
            float h = style.Length == 0 ? PpPx(IgBandBoxH) : BandR3Height(style) * R3Unit();
            _igBand.BaseWidth = w;
            _mvGoal.BindReflow(w, h, LayoutGoalBand);
        }

        // Called by the final build slice, the existing skin-change callback or
        // ordinary style poll. Never entered from the released-goal bind.
        private bool SelectR3Band(GoalBandView v)
        {
            string style = R3Style("goal");
            if (style.Length != 0)
            {
                if (v.R3?.Style == style) return true;
                // Keep pre-warmed assets in use. A cold document retains its
                // original layout until the next ordinary poll outside kickoff.
                if (R3KickHold()) return v.Styled;
                R3Prime(style, false);
                var s = v.R3 ??= CreateR3Band();
                if (style == "g" && s.TimeTile == null)
                {
                    s.TimeTile = BandBox(v.Plate);
                    s.GroundClub = BandLabel(_igMainRow, Color.white);
                    s.Lights = GroundLights(v.Plate, 1f);
                    s.Lights.style.position = Position.Absolute;
                }
                s.Style = style;
                s.Phase = -1;
                s.LastOpacity = -1;
                var word = R3Word(style);
                s.HasWord = word != null;
                if (s.HasWord) SetPicture(v.Lettering, word);
                SetScorerDisplay(v.Ring, false);
                SetScorerDisplay(v.Badge, false);
                SetScorerDisplay(v.BadgeLogo, false);
                SetScorerDisplay(v.BadgeLetter, false);
                SetScorerDisplay(_igBandScore, false);
                SetScorerDisplay(_igBandMeta, false);
                SetScorerDisplay(s.Home, true);
                SetScorerDisplay(s.Away, true);
                _igBandLastWipe = 100f;
                BindR3Band(true);
                return true;
            }

            if (!v.LegacyWordReady)
            {
                v.LegacyWordReady = true;
                v.WordTexture = BakeBandWord();
                if (!v.Styled && v.WordTexture != null) SetPicture(v.Lettering, v.WordTexture);
            }
            if (v.Styled) RestoreSetBand(v);
            if (Mathf.Abs(v.BaseWidth - PpPx(IgBandBoxW)) > .05f)
                ReflowBandStyle("");
            return false;
        }

        private static void HideR3Labels(BandR3 s)
        {
            ShowGroundBand(s, false);
            SetScorerDisplay(s.Home, false);
            SetScorerDisplay(s.Away, false);
            SetScorerDisplay(s.Dash, false);
            SetScorerDisplay(s.Reason, false);
            SetScorerDisplay(s.Rule, false);
        }

        private void RestoreSetBand(GoalBandView v)
        {
            // Do not free R3Art/R3Word. They belong to the main-thread cache.
            var s = v.R3;
            HideR3Labels(s);
            s.Style = "";
            s.Offset = false;
            _igCard.style.marginTop = 0;
            _igCard.style.opacity = 1f;
            if (!s.NoTransform) SetR3Pose(s, 0f, 0f, 1f);
            bool cancel = _igMode is IgMode.Var or IgMode.BandPullback;
            SetScorerDisplay(v.Ring, true);
            SetScorerDisplay(v.Badge, true);
            SetScorerDisplay(v.FaceFrame, true);
            SetScorerDisplay(v.Lettering, !cancel && !_igTheirs && v.WordTexture != null);
            SetScorerDisplay(_igBandHero, cancel || _igTheirs || v.WordTexture == null);
            SetScorerDisplay(_igBandScore, true);
            SetScorerDisplay(_igBandMeta, !cancel);
            if (v.WordTexture != null) SetPicture(v.Lettering, v.WordTexture);
            _igSideH.text = NoEmoji(_igSideHCache ?? "");
            _igSideA.text = NoEmoji(_igSideACache ?? "");
            _igBandWho.text = NoEmoji(_igBandWhoCache ?? "");
            _igBandHero.text = _igBandHeroCache ?? "";
            BandType(_igSideH, Color.white, TextAnchor.MiddleCenter, false, true);
            BandType(_igSideA, Color.white, TextAnchor.MiddleCenter, false, true);
            BandType(_igBandWho, Color.white, TextAnchor.MiddleLeft, false, true);
            BandType(_igMinute, Color.white, TextAnchor.MiddleCenter, false, true);
            BandType(v.Shirt, Pc(214, 228, 247), TextAnchor.MiddleLeft, false, true);
            SetScorerDisplay(v.Shirt, true);
            BandBorder(_igMinute, Color.clear, 0, 0, 0, 0, 0);
            BandBorder(v.Shirt, Color.clear, 0, 0, 0, 0, 0);
            BandBorder(v.Plate, Color.clear, 0, 0, 0, 0, 0);
            BandBorder(v.ScorePlate, Color.clear, 0, 0, 0, 0, 0);
            v.Shirt.style.backgroundColor = new StyleColor(Color.clear);
            v.Club = v.Opponent = v.Background = -1;
            UpdateBandPictures(v, _igHomeScored);
            _igSettled = _igFullOpacity = false;
            ReflowBandStyle("");
        }

        private static void BandType(Label l, Color ink, TextAnchor position, bool wrap = false, bool legacy = false)
        {
            var t = l.style;
            t.color = new StyleColor(ink);
            t.unityTextAlign = new StyleEnum<TextAnchor>(position);
            try
            {
                t.whiteSpace = new StyleEnum<WhiteSpace>(wrap ? WhiteSpace.Normal : WhiteSpace.NoWrap);
                t.textOverflow = new StyleEnum<TextOverflow>(legacy ? TextOverflow.Ellipsis : TextOverflow.Clip);
            }
            catch (Exception) { } // older UI Toolkit interop omits some style setters
        }

        private static void BandBorder(VisualElement e, Color color, float radius, float top, float right, float bottom, float left)
        {
            var t = e.style;
            t.borderTopWidth = top; t.borderRightWidth = right;
            t.borderBottomWidth = bottom; t.borderLeftWidth = left;
            t.borderTopColor = t.borderRightColor = t.borderBottomColor = t.borderLeftColor = new StyleColor(color);
            Round(e, radius);
        }

        // Only called on a coalesced incident update or a real palette change.
        // Keep the original strings cached for immediate return to a worn set.
        private void BindR3Band(bool skin = false)
        {
            var v = _igBand;
            var s = v.R3;
            bool cancel = _igMode is IgMode.Var or IgMode.BandPullback;
            // Reuse the plain two-row layout, without the GOAL! graphic or lamp effects.
            bool special = cancel || _igBandOwnGoal || _igTheirs;
            bool geometry = skin || s.Special != special || s.Cancel != cancel || s.Theirs != _igTheirs ||
                (_igTheirs && _igBind == GoalBind.Names);
            s.Phase = -1;
            s.Special = special;
            s.Cancel = cancel;
            s.Theirs = _igTheirs;
            s.HomeName = NoEmoji(_igHomeRaw ?? _igSideHCache ?? "");
            s.AwayName = NoEmoji(_igAwayRaw ?? _igSideACache ?? "");
            s.Scorer = NoEmoji(_igHasIncident ? _igRawName ?? "" : _igHomeScored ? s.HomeName : s.AwayName);
            s.Announcement = cancel ? _igBandHeroCache ?? "득점 취소" :
                special && !s.Theirs ? (_igHomeScored ? s.HomeName : s.AwayName) + " 득점" : s.Scorer;
            // Layout writes the fitted strings once, also on fold/edge resize.
            s.Reason.text = cancel ? "VAR" : s.Theirs ? "실점" : special ? "자책골" : _igBandMetaCache ?? "";
            bool ground = s.Style == "g";
            if (ground)
                s.GroundAssist = !_igHasIncident || special || string.IsNullOrWhiteSpace(_igRawAssist)
                    ? "" : "도움  " + NoEmoji(_igRawAssist.Trim());
            SetScorerDisplay(v.Shirt, !special && !ground && s.Style is not ("d" or "f") && !string.IsNullOrEmpty(v.Shirt.text));
            SetScorerDisplay(v.FaceFrame, !special && !ground);
            SetScorerDisplay(v.Lettering, !special && s.HasWord);
            SetScorerDisplay(_igBandHero, !special && !s.HasWord);
            if (geometry)
            {
                if (s.Theirs && !s.NoTransform) SetR3Pose(s, 0, 0, 1);
                bool b = s.Style == "b", c = s.Style == "c";
                bool d = s.Style == "d", e = s.Style == "e", f = s.Style == "f";
                Color body = ground ? Pc(9, 28, 32) : d ? Pc(5, 46, 41) : e ? Pc(235, 212, 179) : f ? Pc(30, 36, 36) :
                    b ? (special ? Pc(249, 251, 252) : Pc(245, 251, 247)) :
                    c ? (special ? Pc(27, 24, 57) : Pc(33, 30, 71)) :
                    special ? Pc(16, 30, 51) : Pc(17, 38, 62);
                BandSurface(v.Plate, special ? null : R3Art(s.Style, false), body);
                BandSurface(v.ScorePlate, null, ground ? Pc(16, 56, 54) : d ? Pc(20, 83, 71) : e ? body : f ? Pc(12, 14, 13) :
                    c ? Pc(16, 15, 41) : b ? Pc(11, 38, 63) : Pc(9, 20, 37));
                v.Shirt.style.backgroundColor = new StyleColor(e ? Pc(39, 30, 24) : Pc(12, 28, 48));
                BandType(v.Shirt, e ? body : Color.white, TextAnchor.MiddleCenter);
                _igBandHero.style.color = new StyleColor(ground ? Pc(10, 35, 36) : d ? Pc(131, 244, 207) : e ? Pc(39, 30, 24) :
                    f ? Pc(255, 187, 72) : b ? Pc(13, 41, 64) : c ? Pc(204, 252, 101) : Color.white);
            }
            if (skin) ReflowBandStyle(s.Style);
            else if (geometry) LayoutR3Band();
            else LayoutBandTypeR3();
        }


        // Absolute positions are in design pixels, with independent x/y ratios.
        // Names, photographs and baked lettering retain a single uniform scale.
        private void LayoutR3Band()
        {
            var v = _igBand;
            var s = v.R3;
            float width = v.Width, height = v.Height;
            float x = width / BandR3Width(s.Style), y = height / BandR3Height(s.Style), u = Mathf.Min(x, y);
            float visible = v.Folded ? 53f * R3Unit() : height;
            _igCard.style.width = width;
            _igCard.style.height = visible;
            _igBandInner.style.width = _igBandInner.style.minWidth = new StyleLength(width);
            _igBandInner.style.height = visible;
            _igBandClip.style.width = width;
            BandRect(_igMainRow, 0, 0, width, height);
            SetScorerDisplay(s.Reason, !v.Folded);
            ShowGroundBand(s, s.Style == "g" && !v.Folded && !s.Special);
            bool b = s.Style == "b", c = s.Style == "c";
            if (!v.Folded)
            {
                if (s.Special)
                {
                    float pad = (s.Style == "d" ? .06f : .12f) * height;
                    BandRect(v.Plate, .06f * width, pad, .88f * width, height - 2 * pad);
                    BandBorder(v.Plate, s.Theirs && !s.Cancel ? _igTheirColor : s.Style == "e" ? Pc(165, 43, 27) : s.Cancel ? Pc(252, 121, 107) :
                        s.Style == "g" ? Pc(208, 251, 114) : s.Style == "d" ? Pc(131, 244, 207) : s.Style == "f" ? Pc(255, 187, 72) :
                        c ? Pc(206, 250, 105) : b ? Pc(6, 93, 91) : Pc(255, 206, 89),
                        (s.Style == "e" ? 0 : 8) * u, 0, 0, (s.Style == "d" ? 2 : 4) * u, 0);
                }
                else if (s.Style == "g")
                {
                    var g = InFmLook.FamilyById("g");
                    BandRect(v.Plate, 0, 0, width, height);
                    BandBorder(v.Plate, g.Rim, 9*u, u, u, u, u);
                    BandRect(s.TimeTile, 4*x, 4*y, 112*x, 118*y);
                    s.TimeTile.style.backgroundColor = new StyleColor(g.Accent);
                    Round(s.TimeTile, 6*u);
                    BandRect(s.Lights, 133*x, 17*y, 26*x, 12*y);
                    BandRect(_igBandHero, 8*x, 72*y, 106*x, 37*y);
                    _igBandHero.style.fontSize = Mathf.Max(BandMinFs(), 23*u);
                }
                else if (s.SetBand) LayoutSetFrame(v, x, y, u);
                else
                {
                    BandRect(v.Plate, 0, b || c ? 0 : 53 * y, width, b || c ? height : 157 * y);
                    BandBorder(v.Plate, b ? Pc(33, 203, 169) : c ? Pc(128, 103, 226) : Pc(245, 185, 51),
                        (c ? 10 : b ? 4 : 8) * u, c ? 3 * u : 0, 0, (c ? 3 : b ? 6 : 4) * u, 0);
                    if (c) v.Plate.style.borderTopColor = new StyleColor(Pc(200, 252, 108));

                    float cx = (b ? 659.5f : c ? 87f : 114f) * x;
                    float cy = (b ? 97.5f : c ? 107f : 130f) * y;
                    float d = (b ? 145 : 138) * u, inner = d - 8 * u;
                    Color edge = c ? Pc(204, 252, 101) : b ? Color.white : Pc(255, 208, 90);
                    BandCircle(v.FaceFrame, cx, cy, d, 4 * u, edge);
                    BandCircle(v.Photo, inner * .5f, inner * .5f, inner, 0, Color.clear);
                    BandRect(v.Initials, 0, 0, inner, inner);
                    v.Initials.style.fontSize = 42 * u;
                    BandBorder(v.Shirt, b ? Pc(145, 245, 208) : edge, 5 * u, 3 * u, 3 * u, 3 * u, 3 * u);
                    BandRect(v.Shirt, cx - 2 * u, cy + d * .5f - 34 * u, 75 * u, 39 * u);
                    v.Shirt.style.fontSize = Mathf.Max(BandMinFs(), 25 * u);

                    float wordW = (b ? 292 : c ? 328 : 329) * u, wordH = wordW * 94 / 411;
                    float midX = (b ? 428f : c ? 339f : 382.5f) * x;
                    float midY = (b ? 94f : c ? 84f : 107.5f) * y;
                    BandRect(v.Lettering, midX - wordW * .5f, midY - wordH * .5f, wordW, wordH);
                    BandRect(_igBandHero, midX - wordW * .5f, midY - wordH * .5f, wordW, wordH);
                    _igBandHero.style.fontSize = 58 * u;
                }
                // Keep the artwork and VAR treatment. Colours are sourced from the current match.
                if (!s.Cancel && _sevenLook.Broadcast7 && PieceId("goal") == _sevenId)
                {
                    var side = ClubStripe(s.Theirs ? _igTheirColor : Set51.Club(_sevenLook.Accent), _sevenLook.Bg, _sevenLook.Accent);
                    BroadcastKey(v.Plate, side, 6f * u);
                    v.Plate.style.borderBottomWidth = new StyleFloat(3f * u);
                    v.Plate.style.borderBottomColor = new StyleColor(s.Theirs ? side : _sevenLook.Accent);
                }
                else if (!s.Cancel && _sevenLook.TintedSeven && PieceId("goal") == _sevenId)
                {
                    // A theme change preserves the in-progress artwork and the club edge.
                    v.Plate.style.borderBottomWidth = new StyleFloat(4f * u);
                    var surface = InFmLook.FamilyById(s.Style).Bg;
                    v.Plate.style.borderBottomColor = new StyleColor(ClubStripe(_sevenLook.Accent, surface, _sevenLook.Bg));
                }
                else if (!s.Special && _sevenId != null && PieceId("goal") == _sevenId)
                    v.Plate.style.borderBottomColor = new StyleColor(_sevenLook.Accent);
            }
            LayoutBandTypeR3();
        }

        // Reuse the same seven artwork nodes and controls for the touchline,
        // extra edition and home end designs. No glyphs are built at bind.
        private void LayoutSetFrame(GoalBandView v, float x, float y, float u)
        {
            bool d = v.R3.Style == "d", e = v.R3.Style == "e";
            var ink = e ? Pc(39, 30, 24) : d ? Pc(131, 244, 207) : Pc(255, 187, 72);
            BandRect(v.Plate, 0, 0, v.Width, v.Height);
            float rim = (e ? 3 : 2) * u;
            BandBorder(v.Plate, e ? ink : d ? Pc(19, 70, 62) : Pc(14, 17, 16),
                (d ? 42 : e ? 0 : 6) * u, rim, rim, rim, rim);

            // Reclaim wordmark space at 720p when both zoom and width are small.
            bool narrow = d && BandMinFs() > 16f * x;
            float cx = (d ? (narrow ? 181 : 223) : e ? 467 : 56) * x, cy = (d ? 42 : e ? 106 : 154) * y;
            // face-big-v1: E photo 86 → 106 (fills the space under the score rule).
            float size = (d ? 60 : e ? 106 : 62) * u, inner = size - 4 * u;
            BandCircle(v.FaceFrame, cx, cy, size, 2 * u, ink);
            BandCircle(v.Photo, inner / 2, inner / 2, inner, 0, Color.clear);
            if (!d)
            {
                Round(v.FaceFrame, (e ? 5 : 9) * u);
                Round(v.Photo, (e ? 3 : 7) * u);
            }
            BandRect(v.Initials, 0, 0, inner, inner);
            v.Initials.style.fontSize = (e ? 30 : 21) * u;
            if (e)
            {
                BandBorder(v.Shirt, Pc(235, 212, 179), 4 * u, u, u, u, u);
                BandRect(v.Shirt, cx - 6 * u, cy + 19 * u, 52 * u, 26 * u);
                v.Shirt.style.fontSize = Mathf.Max(BandMinFs(), 17 * u);
            }

            float mx = (d ? (narrow ? 75 : 96) : e ? 295 : 241) * x, my = (d ? 42 : e ? 106 : 62) * y;
            float ww = (d ? (narrow ? 134 : 176) : e ? 222 : 312) * u;
            float wh = (d ? (narrow ? 52 : 68) : e ? 62 : 82) * u;
            BandRect(v.Lettering, mx - ww / 2, my - wh / 2, ww, wh);
            BandRect(_igBandHero, mx - ww / 2, my - wh / 2, ww, wh);
            _igBandHero.style.fontSize = (d ? 35 : e ? 49 : 59) * u;
        }

        private float BandMinFs() => 12f / (PpPanelScale() * Mathf.Max(.01f, _mvGoal.R3Zoom));

        private static float BandEm(string text)
        {
            float em = 0;
            foreach (char ch in text ?? "")
            {
                float advance = ch == ' ' ? .34f : ch >= 0x2e80 ? 1.03f :
                    ch is 'i' or 'l' or 'I' or 't' or 'f' or '.' or '-' or '′' ? .39f :
                    ch is 'W' or 'M' or 'w' or 'm' ? .97f : ch is >= 'A' and <= 'Z' ? .76f : .63f;
                em += advance;
            }
            return Mathf.Max(1f, em);
        }

        // Keep both halves of a surname. Only a space or an existing
        // hyphen may start a second line. Fit clubs using whole words.
        private static string BandNameText(string text, bool player, float room, bool twoLines)
        {
            if (string.IsNullOrEmpty(text) || BandEm(text) <= room) return text ?? "";
            text = text.Trim();
            if (twoLines)
            {
                int split = text.LastIndexOf(' ');
                if (split > 0 && BandEm(text[..split]) <= room && BandEm(text[(split + 1)..]) <= room)
                    return text[..split] + "\n" + text[(split + 1)..];
            }
            if (player)
            {
                string surname = LastPersonToken(text);
                if (twoLines && BandEm(surname) > room)
                {
                    int joint = surname.LastIndexOf('-') + 1;
                    if (joint > 1 && joint < surname.Length && BandEm(surname[..joint]) <= room &&
                        BandEm(surname[joint..]) <= room) return surname.Insert(joint, "\n");
                }
                return surname;
            }
            int end = text.Length;
            while (end > 0)
            {
                end = text.LastIndexOf(' ', end - 1);
                if (end > 0 && BandEm(text[..end]) <= room) return text[..end];
            }
            return text;
        }

        private static void BandCopy(Label l, string text, float left, float top, float width, float height,
            float target, float floor, Color ink, TextAnchor align, bool canWrap = false, bool player = false)
        {
            float available = Mathf.Max(1, width - 3f);
            float em = BandEm(text);
            bool wrap = false;
            if (canWrap)
            {
                float min = Mathf.Max(.7f * target, floor);
                if (!player) floor = min; // only a complete surname may step below 70%
                if (available < min * em)
                {
                    text = BandNameText(text, player, available / min, height >= 2.45f * min);
                    int cut = text.IndexOf('\n');
                    wrap = cut > 0;
                    em = wrap ? Mathf.Max(BandEm(text[..cut]), BandEm(text[(cut + 1)..])) : BandEm(text);
                    // An unbroken mononym or club name can outgrow even the
                    // surname slot. Preserve graphemes, never a partial glyph.
                    if (available < floor * em && text.Length != 0)
                    {
                        // Only the existing overflow path. Try both rows at the actual
                        // 12px floor before reducing a long surname to one initial.
                        string name = text.Replace("\n", "");
                        wrap = false;
                        if (player && height >= 2.45f * floor && BandEm(name) <= 2f * available / floor)
                        {
                            int[] ends = System.Globalization.StringInfo.ParseCombiningCharacters(name);
                            for (int i = ends.Length - 1; i > 0; --i)
                            {
                                int split = ends[i];
                                float first = BandEm(name[..split]);
                                if (first * floor > available) continue;
                                float second = BandEm(name[split..]);
                                if (second * floor > available) break;
                                // Prefer a balanced break over a very short last line.
                                if (!wrap || Mathf.Max(first, second) < em)
                                {
                                    text = name.Insert(split, "\n");
                                    em = Mathf.Max(first, second);
                                    wrap = true;
                                }
                                if (second >= first) break;
                            }
                        }
                        if (!wrap)
                        {
                            text = System.Globalization.StringInfo.GetNextTextElement(text) + ".";
                            em = BandEm(text);
                        }
                    }
                }
                if (l.text != text) l.text = text ?? "";
            }
            float fs = Mathf.Min(target, available / em);
            if (wrap) fs = Mathf.Min(fs, height / 2.45f);
            BandRect(l, left, top, width, height);
            l.style.fontSize = Mathf.Max(floor, fs);
            BandType(l, ink, align, wrap);
        }

        // Borrow the cached lamps as label backgrounds only for an expanded
        // F score. Multi-digit, cancelled and folded scores stay normal text.
        private void SetBandScores(BandR3 s, bool lamps)
        {
            if (lamps && _igHs is >= 0 and <= 9 && _igAs is >= 0 and <= 9 &&
                R3LampDigit(_igHs) is { } home && R3LampDigit(_igAs) is { } away &&
                R3LampDigit(10) is { } dash)
            {
                if (s.LitHome < 0)
                {
                    s.Home.text = s.Away.text = s.Dash.text = "";
                    SetPicture(s.Dash, dash);
                }
                if (s.LitHome != _igHs) SetPicture(s.Home, home);
                if (s.LitAway != _igAs) SetPicture(s.Away, away);
                s.LitHome = _igHs;
                s.LitAway = _igAs;
                return;
            }
            if (s.LitHome >= 0)
            {
                s.Home.style.backgroundImage = s.Away.style.backgroundImage =
                    s.Dash.style.backgroundImage = new StyleBackground(StyleKeyword.None);
                s.Dash.text = "–";
                s.LitHome = s.LitAway = -1;
            }
            s.Home.text = _igHs >= 0 ? ScoreText(_igHs) : "";
            s.Away.text = _igAs >= 0 ? ScoreText(_igAs) : "";
        }

        private static void BandScorePair(BandR3 s, float cx, float cy, float width, float height,
            float size, Color normal, Color accent, bool home)
        {
            float gap = width * .11f, box = width * .39f;
            BandRect(s.Home, cx - gap - box, cy - height / 2, box, height);
            BandRect(s.Away, cx + gap, cy - height / 2, box, height);
            BandRect(s.Dash, cx - gap, cy - height / 2, gap * 2, height);
            s.Home.style.fontSize = s.Away.style.fontSize = size;
            s.Dash.style.fontSize = size * .65f;
            s.Home.style.color = new StyleColor(home ? accent : normal);
            s.Away.style.color = new StyleColor(home ? normal : accent);
            s.Dash.style.color = new StyleColor(normal);
        }

        private static void ShowGroundBand(BandR3 s, bool show)
        {
            if (s.TimeTile == null) return;
            SetScorerDisplay(s.TimeTile, show);
            SetScorerDisplay(s.Lights, show);
            SetScorerDisplay(s.GroundClub, show);
        }

        // Do not infer an assist or scorer from the score delta. Late incident
        // data fills the same band, without rearming its presentation clock.
        private void LayoutGroundBand(GoalBandView v, float x, float y, float u, float min)
        {
            var s = v.R3;
            var g = InFmLook.FamilyById("g");
            var left = TextAnchor.MiddleLeft;
            var mid = TextAnchor.MiddleCenter;
            bool two = _igHs >= 10 || _igAs >= 10;
            bool assist = !string.IsNullOrEmpty(s.GroundAssist);
            SetScorerDisplay(s.Dash, true);
            SetScorerDisplay(s.Rule, false);
            BandBorder(_igMinute, Color.clear, 0, 0, 0, 0, 0);
            _igMinute.style.backgroundColor = s.Reason.style.backgroundColor = new StyleColor(Color.clear);
            BandCopy(_igMinute, _igMinText, 8*x, 15*y, 106*x, 60*y, 44*u, min, g.OnAccent, mid);
            string club = _igHomeScored ? s.HomeName : s.AwayName;
            BandCopy(s.GroundClub, _igHasIncident ? club : _igBandMetaCache ?? "득점",
                168*x, 6*y, 304*x, 33*y, 19*u, min, g.Accent, left, true);
            BandCopy(_igBandWho, s.Announcement, 133*x, 39*y, 340*x, (assist ? 52 : 80)*y,
                34*u, min, g.Text, left, true, _igHasIncident);
            BandCopy(s.Reason, s.GroundAssist ?? "", 133*x, 91*y, 340*x, 31*y, 18*u, min, g.Muted, left, true);

            // Home is always left, even after an away goal. The event controls the tint.
            BandRect(v.ScorePlate, 485*x, 5*y, 220*x, 118*y);
            BandBorder(v.ScorePlate, Color.clear, 6*u, 0, 0, 0, 0);
            BandCircle(v.HomeLogo, 539*x, 22*y, 25*u, 0, Color.clear);
            BandCircle(v.AwayLogo, 651*x, 22*y, 25*u, 0, Color.clear);
            BandScorePair(s, 595*x, 60*y, 200*x, 50*y, Mathf.Max(min, (two ? 36 : 42)*u),
                g.Text, g.Accent, _igHomeScored);
            BandCopy(_igSideH, s.HomeName, 489*x, 82*y, 102*x, 40*y, 16*u, min, g.Text, mid, true);
            BandCopy(_igSideA, s.AwayName, 599*x, 82*y, 102*x, 40*y, 16*u, min, g.Text, mid, true);
        }

        private void LayoutSetType(GoalBandView v, float x, float y, float u, float min)
        {
            var s = v.R3;
            bool d = s.Style == "d", e = s.Style == "e", two = _igHs >= 10 || _igAs >= 10;
            var ink = e ? Pc(39, 30, 24) : d ? Pc(246, 255, 252) : Pc(255, 248, 232);
            var key = e ? Pc(165, 43, 27) : d ? Pc(131, 244, 207) : Pc(255, 187, 72);
            var left = TextAnchor.MiddleLeft;
            var mid = TextAnchor.MiddleCenter;
            SetScorerDisplay(s.Dash, true);
            SetScorerDisplay(s.Rule, e);
            BandBorder(_igMinute, Color.clear, 0, 0, 0, 0, 0);
            Round(s.Reason, 0);
            bool plain = e && R3Art("e", false) == null;
            _igMinute.style.backgroundColor = s.Reason.style.backgroundColor = new StyleColor(plain ? key : Color.clear);

            if (e)
            {
                // E's dateline and double rule. A plain red backing replaces
                // the baked stamp if the graphics device rejected its upload.
                var paper = Pc(250, 230, 200);
                BandCopy(_igMinute, _igMinText, 3*x, 3*y, 166*x, 102*y, 83*u, min, paper, mid);
                BandCopy(s.Reason, _igBandMetaCache, (plain ? 3 : 21)*x, 105*y,
                    (plain ? 166 : 130)*x, (plain ? 60 : 47)*y, 18*u, min, paper, mid);
                BandRect(v.ScorePlate, 184*x, 3*y, 590*x, 45*y);
                BandBorder(v.ScorePlate, ink, 0, 0, 0, u, 0);
                BandRect(s.Rule, 0, 40*y, 590*x, u);
                s.Rule.style.backgroundColor = new StyleColor(ink);
                float side = two ? 190 : 208;
                BandCopy(_igSideH, s.HomeName, 184*x, 2*y, side*x, 40*y, 18*u, min, ink, TextAnchor.MiddleRight, true);
                BandCopy(_igSideA, s.AwayName, (774-side)*x, 2*y, side*x, 40*y, 18*u, min, ink, left, true);
                BandCircle(v.HomeLogo, (204+side)*x, 23*y, 24*u, 0, Color.clear);
                BandCircle(v.AwayLogo, (754-side)*x, 23*y, 24*u, 0, Color.clear);
                BandScorePair(s, 479*x, 23*y, (two ? 130 : 94)*x, 40*y,
                    (two ? 27 : 30)*u, ink, key, _igHomeScored);
                BandCopy(_igBandWho, s.Announcement, 532*x, 52*y, 244*x, 108*y, 31*u, min,
                    ink, left, true, _igHasIncident);
                return;
            }

            // D and F share the same event hierarchy and two-line team rail.
            float start = d ? (min > 16f * x ? 222 : 264) : 102;
            float split = d ? (two ? 462 : 490) : 475;
            float timeW = Mathf.Clamp(11 + BandEm(_igMinText) * Mathf.Max(19, min / x), 42, 105);
            float eventY = d ? 5 : 118;
            BandCopy(_igMinute, _igMinText, start*x, eventY*y, timeW*x, 31*y, 18*u, min, key, left);
            BandBorder(_igMinute, key, 0, 0, u, 0, 0);
            BandCopy(s.Reason, _igBandMetaCache, (start+timeW+9)*x, eventY*y,
                (split-start-timeW-14)*x, 31*y, 17*u, min, key, left);
            BandCopy(_igBandWho, s.Announcement, start*x, (eventY+31)*y,
                (split-start-6)*x, 41*y, (d ? 26 : 28)*u, min, ink, left, true, _igHasIncident);
            float teamX = split + 39, teamY = d ? 11 : 124, teamW = (d ? (two ? 645 : 673) : 720) - teamX;
            BandCopy(_igSideH, s.HomeName, teamX*x, teamY*y, teamW*x, 30*y, 17*u, min, ink, left, true);
            BandCopy(_igSideA, s.AwayName, teamX*x, (teamY+32)*y, teamW*x, 30*y, 17*u, min, ink, left, true);
            BandCircle(v.HomeLogo, (split+18)*x, (teamY+15)*y, 23*u, 0, Color.clear);
            BandCircle(v.AwayLogo, (split+18)*x, (teamY+47)*y, 23*u, 0, Color.clear);
            if (d)
            {
                float width = (two ? 144 : 116)*x;
                BandRect(v.ScorePlate, 802*x - width, 10*y, width, 64*y);
                BandBorder(v.ScorePlate, Color.clear, 32*u, 0, 0, 0, 0);
                BandScorePair(s, 802*x - width/2, 42*y, width-10*x, 56*y,
                    (two ? 31 : 36)*u, ink, key, _igHomeScored);
                return;
            }
            BandRect(v.ScorePlate, 474*x, 13*y, 249*x, 99*y);
            BandBorder(v.ScorePlate, Pc(72, 80, 73), 3*u, u, u, u, u);
            if (s.LitHome >= 0)
            {
                float cx = 598.5f*x, top = 62*y - 38.5f*u;
                BandRect(s.Home, cx - 86*u, top, 51.33f*u, 77*u);
                BandRect(s.Dash, cx - 17*u, top, 34*u, 77*u);
                BandRect(s.Away, cx + 34.67f*u, top, 51.33f*u, 77*u);
            }
            else BandScorePair(s, 598.5f*x, 62*y, 218*x, 88*y,
                (two ? 51 : 63)*u, ink, key, _igHomeScored);
        }

        private void LayoutBandTypeR3()
        {
            var v = _igBand;
            var s = v.R3;
            bool b = s.Style == "b", c = s.Style == "c", bar = v.Folded || s.Special || (!b && !c);
            float w = v.Width, h = v.Height;
            float x = w / BandR3Width(s.Style), y = h / BandR3Height(s.Style), u = Mathf.Min(x, y);
            bool d = s.Style == "d", e = s.Style == "e", f = s.Style == "f";
            float min = BandMinFs(), plate = bar ? (v.Folded ? 53f * R3Unit() :
                s.Special ? (d ? .39f : .304f) * h : 53f * y) : 0;
            float specialTop = (d ? .06f : .12f) * h;
            SetBandScores(s, f && !v.Folded && !s.Special);
            if (s.SetBand && !v.Folded && !s.Special)
            {
                if (s.Style == "g") LayoutGroundBand(v, x, y, u, min);
                else LayoutSetType(v, x, y, u, min);
                return;
            }
            var gold = s.Style == "g" ? Pc(208, 251, 114) : e ? Pc(165, 43, 27) : d ? Pc(131, 244, 207) : f ? Pc(255, 187, 72) :
                c ? Pc(206, 250, 105) : b ? Pc(135, 242, 202) : Pc(255, 206, 89);
            var white = e ? Pc(39, 30, 24) : Pc(246, 249, 255);
            s.Dash.style.color = new StyleColor(white);
            var standard = b ? Pc(12, 41, 68) : white;
            var center = TextAnchor.MiddleCenter;
            var left = TextAnchor.MiddleLeft;
            var right = TextAnchor.MiddleRight;

            // Same anchors for a confirmed correction in every set, irrespective of scoring side.
            // Use the cached labels only on bind/reflow. The ordinary and folded paths restore their geometry.
            if (s.Cancel && !v.Folded)
            {
                float top = specialTop, height = h - 2 * top;
                float mid = top + height * .5f;
                Color key = b ? Pc(6, 93, 91) : s.Style == "g" ? Pc(208, 251, 114) : gold;
                Color reverse = b || e ? Pc(255, 251, 244) : Pc(9, 24, 32);
                SetScorerDisplay(s.Rule, false);
                SetScorerDisplay(s.Dash, true);
                BandRect(v.ScorePlate, .08f*w, mid - .29f*height, .14f*w, .58f*height);
                BandBorder(v.ScorePlate, Color.clear, (d ? 18 : 4)*u, 0, 0, 0, 0);
                BandRect(v.HomeLogo, 0, 0, 0, 0);
                BandRect(v.AwayLogo, 0, 0, 0, 0);
                s.Reason.style.backgroundColor = new StyleColor(key);
                Round(s.Reason, (d ? 18 : 4)*u);
                _igMinute.style.backgroundColor = new StyleColor(Color.clear);
                BandBorder(_igMinute, Color.clear, 0, 0, 0, 0, 0);
                BandCopy(s.Reason, "VAR", .08f*w, mid - .30f*height, .14f*w, .60f*height, 28*u, min, reverse, center);
                BandCopy(_igMinute, _igMinText, .24f*w, top + .06f*height, .14f*w, .44f*height, 28*u, min, standard, left);
                BandCopy(_igBandWho, s.Announcement, .39f*w, top + .06f*height, .30f*w, .44f*height, 31*u, min, standard, left);
                BandCopy(_igSideH, s.HomeName, .24f*w, mid, .21f*w, .44f*height, 20*u, min, standard, left, true);
                BandCopy(_igSideA, s.AwayName, .47f*w, mid, .21f*w, .44f*height, 20*u, min, standard, left, true);
                BandScorePair(s, .80f*w, mid, .22f*w, .62f*height, (_igHs >= 10 || _igAs >= 10 ? 31 : 41)*u, key, key, false);
                return;
            }

            // The folded state is a single score row in every family.
            SetScorerDisplay(s.Dash, bar || !b);
            SetScorerDisplay(s.Rule, !c || bar);
            float digits = (_igHs >= 10 || _igAs >= 10) ? 1 : 0;
            if (bar)
            {
                float inset = (s.Special && !v.Folded ? .06f : .04f) * w;
                float top = s.Special && !v.Folded ? specialTop : 0;
                float cy = top + plate * .5f + u;
                float half = (53 + 19 * digits) * x;
                float gap = 10 * x, sideWidth = w * .5f - inset - half - 70 * x;
                BandRect(v.ScorePlate, inset, top, w - 2 * inset, plate);
                BandBorder(v.ScorePlate, gold, (e ? 0 : d ? 23 : 7) * u, s.Special ? 0 : 3 * u, 0, 0, 0);
                BandRect(s.Rule, w * .5f - inset - half, 0, half * 2, plate - 3 * u);
                var rule = e ? Pc(218, 190, 154) : d ? Pc(5, 46, 41) :
                    s.Style == "g" ? Pc(17, 45, 49) : f ? Pc(30, 36, 36) : c ? Pc(51, 44, 97) : b ? Pc(26, 66, 84) : Pc(28, 49, 76);
                s.Rule.style.backgroundColor = new StyleColor(rule);
                if (s.Theirs && !s.Cancel) gold = EnsureContrast(_igTheirColor, rule, 4.5f, e);
                float row = Mathf.Min(u, plate / 44f);
                BandCopy(_igSideH, s.HomeName, inset + 10 * x, top, sideWidth, plate, 22 * row, min, white, right, true);
                BandCopy(_igSideA, s.AwayName, w * .5f + half + 60 * x, top, sideWidth, plate, 22 * row, min, white, left, true);
                BandCircle(v.HomeLogo, w * .5f - half - 33 * x, cy, 29 * row, 0, Color.clear);
                BandCircle(v.AwayLogo, w * .5f + half + 33 * x, cy, 29 * row, 0, Color.clear);
                BandRect(s.Home, w * .5f - half + 4 * x, top, half - gap - 4 * x, plate);
                BandRect(s.Away, w * .5f + gap, top, half - gap - 4 * x, plate);
                BandRect(s.Dash, w * .5f - gap, top, 2 * gap, plate);
                s.Home.style.fontSize = s.Away.style.fontSize = Mathf.Max(min, 32 * row);
                s.Dash.style.fontSize = Mathf.Max(min, 21 * row);
            }
            else if (b)
            {
                BandRect(v.ScorePlate, 0, 0, 261 * x, h - 6 * u);
                BandBorder(v.ScorePlate, Pc(95, 226, 191), 3 * u, 0, 6 * u, 0, 0);
                BandRect(s.Rule, 15 * x, 97 * y, 225 * x, u);
                s.Rule.style.backgroundColor = new StyleColor(Pc(73, 103, 125));
                float split = (194 - digits * 13) * x;
                BandCopy(_igSideH, s.HomeName, 47 * x, 28 * y, split - 47 * x, 70 * y, 20 * u, min, white, left, true);
                BandCopy(_igSideA, s.AwayName, 47 * x, 98 * y, split - 47 * x, 70 * y, 20 * u, min, white, left, true);
                BandCircle(v.HomeLogo, 27 * x, 63 * y, 24 * u, 0, Color.clear);
                BandCircle(v.AwayLogo, 27 * x, 133 * y, 24 * u, 0, Color.clear);
                BandRect(s.Home, split, 28 * y, 246 * x - split, 70 * y);
                BandRect(s.Away, split, 98 * y, 246 * x - split, 70 * y);
                s.Home.style.fontSize = s.Away.style.fontSize = Mathf.Max(min, (digits > 0 ? 40 : 46) * u);
            }
            else
            {
                BandRect(v.ScorePlate, 525 * x, 15 * y, 240 * x, 184 * y);
                BandBorder(v.ScorePlate, Color.clear, 6 * u, 0, 0, 0, 0);
                BandCopy(_igSideH, s.HomeName, 564 * x, 19 * y, 196 * x, 38 * y, 18 * u, min, white, left, true);
                BandCopy(_igSideA, s.AwayName, 564 * x, 112 * y, 196 * x, 38 * y, 18 * u, min, white, left, true);
                BandCircle(v.HomeLogo, 545 * x, 38 * y, 22 * u, 0, Color.clear);
                BandCircle(v.AwayLogo, 545 * x, 131 * y, 22 * u, 0, Color.clear);
                float box = (45 + digits * 23) * x;
                BandRect(s.Home, 629 * x - box, 50 * y, box, 65 * y);
                BandRect(s.Away, 661 * x, 50 * y, box, 65 * y);
                BandRect(s.Dash, 629 * x, 50 * y, 32 * x, 65 * y);
                s.Home.style.fontSize = s.Away.style.fontSize = Mathf.Max(min, 49 * u);
                s.Dash.style.fontSize = Mathf.Max(min, 23 * u);
            }
            s.Home.style.color = new StyleColor(_igHomeScored && !s.Cancel ? gold : white);
            s.Away.style.color = new StyleColor(!_igHomeScored && !s.Cancel ? gold : white);
            if (v.Folded) return;
            s.Reason.style.backgroundColor = new StyleColor(Color.clear);
            _igMinute.style.backgroundColor = new StyleColor(Color.clear);
            BandBorder(_igMinute, Color.clear, 0, 0, 0, 0, 0);
            if (s.Special)
            {
                Color ink = s.Cancel ? b || e ? Pc(165, 43, 27) : Pc(252, 121, 107) : b ? Pc(6, 93, 91) : gold;
                float size = (d ? 21 : 28) * u, rowTop = specialTop + plate;
                if (s.Theirs && !s.Cancel)
                {
                    bool desk7 = _sevenLook.Broadcast7 && PieceId("goal") == _sevenId;
                    var labelInk = desk7 ? (RelLum(_igTheirColor) >= .179f ? Color.black : Color.white) : standard;
                    if (desk7) s.Reason.style.backgroundColor = new StyleColor(_igTheirColor);
                    BandCopy(s.Reason, "실점", .08f*w, rowTop, .16f*w, .44f*h, (d ? 21 : 36)*u, min, labelInk, center);
                    BandCopy(_igMinute, _igMinText, .25f*w, rowTop, .16f*w, .44f*h, size, min, standard, center);
                    BandRect(_igBandWho, .43f*w, rowTop, .48f*w, .44f*h);
                    BandType(_igBandWho, standard, left);
                    FitTheirBandName(s.Announcement, .47f*w, size);
                    return;
                }
                BandCopy(s.Reason, s.Cancel ? "VAR" : "자책골", w * .12f, rowTop, .23f * w, h * .44f, (d ? 22 : 44) * u, min, ink, center);
                BandCopy(_igMinute, _igMinText, .35f * w, rowTop, .145f * w, h * .44f, size, min, standard, center);
                BandCopy(_igBandWho, s.Announcement, .51f * w, rowTop, .39f * w, h * .44f, size, min, standard, left, true);
                return;
            }

            float chip = Mathf.Clamp(25 + BandEm(_igBandMetaCache) * (c ? 17 : 19), 78, 144);
            float chipX = b ? 282 : c ? 645 - chip / 2 : 564;
            float chipY = b ? 16 : c ? 155 : 89;
            float chipH = b ? 34 : c ? 33 : 37;
            BandCopy(s.Reason, _igBandMetaCache, chipX * x, chipY * y, chip * x, chipH * y,
                (c ? 17 : 19) * u, min, b ? Pc(4, 82, 76) : c ? Pc(24, 19, 51) : Pc(16, 32, 58), center);
            s.Reason.style.backgroundColor = new StyleColor(b ? Pc(199, 238, 229) : c ? Pc(204, 252, 101) : Pc(255, 208, 90));
            Round(s.Reason, 5 * u);
            float start = b ? 282 : c ? 175 : 215;
            float end = b ? 585 : c ? 516 : 650;
            float lineTop = b ? 130 : c ? 121 : 146;
            float lineH = b ? 62 : c ? 78 : 56;
            float timeFs = (b ? 27 : c ? 26 : 31) * u;
            float timeW = Mathf.Clamp(BandEm(_igMinText) * timeFs + (bar ? 20 : 5) * u, 43 * x, (bar ? 118 : 92) * x);
            float nameStart = start * x + timeW + (bar ? 16 : 9) * x;
            BandCopy(_igMinute, _igMinText, start * x, lineTop * y, timeW, lineH * y,
                timeFs, min, b ? Pc(0, 105, 95) : c ? white : gold, left);
            if (bar) BandBorder(_igMinute, Pc(118, 145, 172), 0, 0, 2 * u, 0, 0);
            BandCopy(_igBandWho, s.Announcement, nameStart, lineTop * y, end * x - nameStart, lineH * y,
                (b ? 27 : c ? 28 : 33) * u, min, standard, left, true, _igHasIncident);
        }


        // Transform the inner clip, not the outer edge grips or user's zoom
        // host. Only the lead-in and tail consume animation writes. The existing
        // duration, release time and immediate VAR pullback remain authoritative.
        private void AnimateR3Band(double age, double total)
        {
            var v = _igBand;
            var s = v.R3;
            bool clear = _igBuilt720 && _scorerOn && _scorerPlace == "tl" &&
                !_mvGoal.HasCustomPos && !_mvScorer.HasCustomPos && _fjView?.Compact != true && !v.Folded;
            if (s.Offset != clear)
            {
                s.Offset = clear;
                // Flex centring applies half of the margin to the top edge.
                _igCard.style.marginTop = clear ? 88f / PpPanelScale() : 0f;
            }
            SetBandWidth(100f);
            int phase;
            float f;
            if (_igMode == IgMode.BandPullback)
            {
                phase = 2;
                float t = Mathf.Clamp01((float)(age / IgBandPullback));
                f = 1f - t * t;
            }
            else if (age < .245)
            {
                phase = 0;
                float t = 1 - Mathf.Clamp01((float)(age / .245));
                f = 1f - t * t;
            }
            else if (age > total - .230)
            {
                phase = 2;
                f = Mathf.Clamp01((float)((total - age) / .230));
            }
            else { phase = 1; f = 1f; }
            if (phase == s.Phase && f == s.LastOpacity) return;
            s.Phase = phase;
            s.LastOpacity = f;
            _igCard.style.opacity = new StyleFloat(f);
            if (s.NoTransform || s.Theirs) return;
            bool entering = phase == 0;
            float dx = 0, dy = 0, scale;
            if (s.SetBand)
            {
                // Slide only. The dateline, narrow pill and lamps retain their
                // reading size for the whole existing animation interval.
                if (s.Style == "d") dx = v.Width * (entering ? -.34f : .22f);
                else dy = v.Height * (s.Style == "e" ? (entering ? .48f : -.36f) : (entering ? .18f : -.08f));
                scale = 1f;
            }
            else if (s.Style == "b")
            {
                dy = v.Height * (entering ? .51f : -.26f);
                scale = entering ? .80f : .92f;
            }
            else if (s.Style == "c")
            {
                if (entering) dx = v.Width * .27f;
                scale = entering ? .57f : .71f;
            }
            else
            {
                dx = v.Width * (entering ? -.36f : .18f);
                scale = entering ? .68f : .92f;
            }
            SetR3Pose(s, dx * (1 - f), dy * (1 - f), scale + (1f - scale) * f);
        }

        private void SetR3Pose(BandR3 s, float x, float y, float scale)
        {
            try
            {
                var t = _igBandClip.style;
                t.translate = new StyleTranslate(new Translate(new Length(x), new Length(y), 0f));
                t.scale = new StyleScale(new Scale(new Vector3(scale, scale, 1f)));
            }
            catch (Exception)
            {
                s.NoTransform = true;
                try { _igBandClip.style.translate = new StyleTranslate(new Translate(new Length(0), new Length(0), 0f)); }
                catch (Exception) { }
            }
        }
    }
}
