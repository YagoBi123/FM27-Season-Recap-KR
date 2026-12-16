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
            internal VisualElement Rule;
            internal string HomeName, AwayName, Scorer, Announcement;
            internal bool Special, Cancel, HasWord, Offset, NoTransform;
            internal int Phase = -1;
            internal float LastOpacity = -1;
        }

        private static float BandR3Width(string style) => style == "b" ? 756f : style == "c" ? 780f : 768f;
        private static float BandR3Height(string style) => style == "b" ? 202f : style == "c" ? 214f : 210f;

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
            SetScorerDisplay(v.Lettering, !cancel && v.WordTexture != null);
            SetScorerDisplay(_igBandHero, cancel || v.WordTexture == null);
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
            bool special = cancel || _igBandOwnGoal;
            bool geometry = skin || s.Special != special || s.Cancel != cancel;
            s.Phase = -1;
            s.Special = special;
            s.Cancel = cancel;
            s.HomeName = NoEmoji(_igHomeRaw ?? _igSideHCache ?? "");
            s.AwayName = NoEmoji(_igAwayRaw ?? _igSideACache ?? "");
            s.Scorer = NoEmoji(_igHasIncident ? _igRawName ?? "" : _igHomeScored ? s.HomeName : s.AwayName);
            s.Announcement = cancel ? _igBandHeroCache ?? "득점 취소" :
                special ? (_igHomeScored ? s.HomeName : s.AwayName) + " 득점" : s.Scorer;
            _igSideH.text = s.HomeName;
            _igSideA.text = s.AwayName;
            _igBandWho.text = s.Announcement;
            s.Home.text = _igHs >= 0 ? ScoreText(_igHs) : "";
            s.Away.text = _igAs >= 0 ? ScoreText(_igAs) : "";
            s.Reason.text = cancel ? "VAR" : special ? "자책골" : _igBandMetaCache ?? "";
            SetScorerDisplay(v.Shirt, !special && !string.IsNullOrEmpty(v.Shirt.text));
            SetScorerDisplay(v.FaceFrame, !special);
            SetScorerDisplay(v.Lettering, !special && s.HasWord);
            SetScorerDisplay(_igBandHero, !special && !s.HasWord);
            if (geometry)
            {
                bool b = s.Style == "b", c = s.Style == "c";
                Color body = b ? Pc(245, 251, 247) : c ? Pc(33, 30, 71) : Pc(17, 38, 62);
                if (special) body = b ? Pc(249, 251, 252) : c ? Pc(27, 24, 57) : Pc(16, 30, 51);
                BandSurface(v.Plate, special ? null : R3Art(s.Style, false), body);
                BandSurface(v.ScorePlate, null, c ? Pc(16, 15, 41) : b ? Pc(11, 38, 63) : Pc(9, 20, 37));
                v.Shirt.style.backgroundColor = new StyleColor(Pc(12, 28, 48));
                BandType(v.Shirt, Color.white, TextAnchor.MiddleCenter);
                _igBandHero.style.color = new StyleColor(b ? Pc(13, 41, 64) : c ? Pc(204, 252, 101) : Color.white);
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
            bool b = s.Style == "b", c = s.Style == "c";
            if (!v.Folded)
            {
                if (s.Special)
                {
                    BandRect(v.Plate, .06f * width, .12f * height, .88f * width, .76f * height);
                    BandBorder(v.Plate, s.Cancel ? Pc(252, 121, 107) : c ? Pc(206, 250, 105) :
                        b ? Pc(6, 93, 91) : Pc(255, 206, 89), 8 * u, 0, 0, 4 * u, 0);
                }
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
            }
            LayoutBandTypeR3();
        }

        private float BandMinFs() => 12f / (PpPanelScale() * Mathf.Max(.01f, _mvGoal.R3Zoom));

        private static float BandEm(string text) => BandEm(text, out _);
        private static float BandEm(string text, out float longest)
        {
            float em = 0, run = 0;
            longest = 0;
            foreach (char ch in text ?? "")
            {
                float advance = ch == ' ' ? .34f : ch >= 0x2e80 ? 1.03f :
                    ch is 'i' or 'l' or 'I' or 't' or 'f' or '.' or '-' or '′' ? .39f :
                    ch is 'W' or 'M' or 'w' or 'm' ? .93f : .63f;
                run = ch == ' ' ? 0 : run + advance;
                longest = Mathf.Max(longest, run);
                em += advance;
            }
            return Mathf.Max(1f, em);
        }

        private static void BandCopy(Label l, string text, float left, float top, float width, float height,
            float target, float floor, Color ink, TextAnchor align, bool canWrap = false)
        {
            float em = BandEm(text, out float longest);
            float available = width - 3f;
            bool wrap = canWrap && available < target * em &&
                (height >= 2.35f * floor && available / em < .82f * target || available < floor * em);
            // Leave each hyphenated surname intact when a second line is used.
            float line = wrap ? Mathf.Max(longest, em / 1.65f) : em;
            float fs = Mathf.Min(target, available / line);
            if (wrap) fs = Mathf.Min(fs, height / 2.4f);
            BandRect(l, left, top, width, height);
            l.style.fontSize = Mathf.Max(floor, fs);
            BandType(l, ink, align, wrap);
        }

        private void LayoutBandTypeR3()
        {
            var v = _igBand;
            var s = v.R3;
            bool b = s.Style == "b", c = s.Style == "c", bar = v.Folded || s.Special || (!b && !c);
            float w = v.Width, h = v.Height;
            float x = w / BandR3Width(s.Style), y = h / BandR3Height(s.Style), u = Mathf.Min(x, y);
            float min = BandMinFs(), plate = bar ? (v.Folded ? 53f * R3Unit() : s.Special ? .304f * h : 53f * y) : 0;
            var gold = c ? Pc(206, 250, 105) : b ? Pc(135, 242, 202) : Pc(255, 206, 89);
            var white = Pc(246, 249, 255);
            var standard = b ? Pc(12, 41, 68) : white;
            var center = TextAnchor.MiddleCenter;
            var left = TextAnchor.MiddleLeft;
            var right = TextAnchor.MiddleRight;

            // The folded state is a single score row in every family.
            SetScorerDisplay(s.Dash, bar || !b);
            SetScorerDisplay(s.Rule, !c || bar);
            float digits = (_igHs >= 10 || _igAs >= 10) ? 1 : 0;
            if (bar)
            {
                float inset = (s.Special && !v.Folded ? .06f : .04f) * w;
                float top = s.Special && !v.Folded ? h * .12f : 0;
                float cy = top + plate * .5f + u;
                float half = (53 + 19 * digits) * x;
                float gap = 10 * x, sideWidth = w * .5f - inset - half - 70 * x;
                BandRect(v.ScorePlate, inset, top, w - 2 * inset, plate);
                BandBorder(v.ScorePlate, gold, 7 * u, s.Special ? 0 : 3 * u, 0, 0, 0);
                BandRect(s.Rule, w * .5f - inset - half, 0, half * 2, plate - 3 * u);
                s.Rule.style.backgroundColor = new StyleColor(c ? Pc(51, 44, 97) : b ? Pc(26, 66, 84) : Pc(28, 49, 76));
                BandCopy(_igSideH, s.HomeName, inset + 10 * x, top, sideWidth, plate, 22 * u, min, white, right, true);
                BandCopy(_igSideA, s.AwayName, w * .5f + half + 60 * x, top, sideWidth, plate, 22 * u, min, white, left, true);
                BandCircle(v.HomeLogo, w * .5f - half - 33 * x, cy, 29 * u, 0, Color.clear);
                BandCircle(v.AwayLogo, w * .5f + half + 33 * x, cy, 29 * u, 0, Color.clear);
                BandRect(s.Home, w * .5f - half + 4 * x, top, half - gap - 4 * x, plate);
                BandRect(s.Away, w * .5f + gap, top, half - gap - 4 * x, plate);
                BandRect(s.Dash, w * .5f - gap, top, 2 * gap, plate);
                s.Home.style.fontSize = s.Away.style.fontSize = Mathf.Max(min, 32 * u);
                s.Dash.style.fontSize = Mathf.Max(min, 21 * u);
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
                Color ink = s.Cancel ? b ? Pc(180, 51, 44) : Pc(252, 121, 107) : b ? Pc(6, 93, 91) : gold;
                BandCopy(s.Reason, s.Cancel ? "VAR" : "자책골", w * .12f, h * .424f, .23f * w, h * .44f, 44 * u, min, ink, center);
                BandCopy(_igMinute, _igMinText, .35f * w, h * .424f, .145f * w, h * .44f, 28 * u, min, standard, center);
                BandCopy(_igBandWho, s.Announcement, .51f * w, h * .424f, .39f * w, h * .44f, 28 * u, min, standard, left, true);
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
                (b ? 27 : c ? 28 : 33) * u, min, standard, left, true);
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
            if (s.NoTransform) return;
            bool entering = phase == 0;
            float dx = 0, dy = 0, scale;
            if (s.Style == "b")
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
