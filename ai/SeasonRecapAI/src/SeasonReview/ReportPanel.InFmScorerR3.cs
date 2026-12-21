using System;
using System.Collections.Generic;
using System.Globalization;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // InFmLook remains the single source for a worn skin. These tokens are
        // resolved only for the standard piece, once per document / chart bind.
        private static int R3CardInk(string style, int token)
        {
            if (style == "g")
                return token switch
                {
                    FjPlate => 0x091c20, FjSub or 0x081323 => 0x103836, FjCell => 0x112d31,
                    FjText => 0xf4faf8, FjDim or FjMuted => 0xbccfcd, FjLine => 0x42615f,
                    FjGold or 0x69e7c5 => 0xd0fb72, 0x84def8 => 0x9cdcff,
                    0x263a52 or 0x1d3653 or 0x21334b => 0x183448,
                    0x3f3022 or 0x113c39 => 0x233d30,
                    _ => token
                };
            bool d = style == "d", e = style == "e";
            if (d || e || style == "f")
            {
                // The graph raster and the UI share these exact RGB values.
                return token switch
                {
                    FjPlate => d ? 0x063831 : e ? 0xf3ddbc : 0x1e2424,
                    FjSub => d ? 0x0e463f : e ? 0xf3ddbc : 0x101514,
                    FjCell => d ? 0x063831 : e ? 0xf3ddbc : 0x101514,
                    FjText => d ? 0xf6fffc : e ? 0x271e18 : 0xfff8e8,
                    FjLine => d ? 0x316259 : e ? 0xbea17c : 0x47504d,
                    FjDim or FjMuted => d ? 0xc0ddd6 : e ? 0x614630 : 0xcbd3cc,
                    FjGold => d ? 0x83f4cf : e ? 0xa22a1b : 0xffbb48,
                    0x84def8 => d ? 0xa3ddff : e ? 0x7c251b : 0xb6e2d6,
                    0x69e7c5 => d ? 0x83f4cf : e ? 0xa22a1b : 0xffbb48,
                    0x081323 => d ? 0x052e29 : e ? 0xf3ddbc : 0x101514,
                    0x263a52 => d ? 0x11554a : e ? 0xf3ddbc : 0x39413c,
                    0x1d3653 or 0x21334b or 0x3f3022 or 0x113c39 => d ? 0x0e463f : e ? 0xf3ddbc : 0x101514,
                    _ => token
                };
            }
            bool b = style == "b", c = style == "c";
            return token switch
            {
                FjPlate => b ? 0xf9fbfc : c ? 0x1b1839 : 0x101e33,
                FjSub => b ? 0xf2f7f7 : c ? 0x241f49 : 0x0d1a2e,
                FjText => b ? 0x0c2944 : c ? 0xfcfaff : 0xf6f9ff,
                FjLine => b ? 0xbdd1d4 : c ? 0x514879 : 0x3d526d,
                FjDim or FjMuted => b ? 0x405b70 : c ? 0xd0cbef : 0xbdcee3,
                FjGold => b ? 0x065d5b : c ? 0xcefa69 : 0xffce59,
                FjCell => b ? 0xe3f0ee : c ? 0x2d2755 : 0x172c46,
                0x1d3653 => b ? 0xceebe5 : c ? 0x393269 : 0x1c324e,
                0x081323 => b ? 0x092641 : c ? 0x100f26 : 0x081423,
                0x84def8 => b ? 0x144c95 : c ? 0xc7bcff : 0x85dbfa,
                0x69e7c5 => b ? 0x007668 : c ? 0x83f1de : 0x7ceacf,
                0x263a52 or 0x21334b => b ? 0xe1ebef : c ? 0x322d58 : 0x243b57,
                0x3f3022 => b ? 0xd3efe6 : c ? 0x414532 : 0x49351d,
                0x113c39 => b ? 0xc8f2e5 : c ? 0x193d48 : 0x133e3b,
                _ => token
            };
        }

        // Unit advances are used only to reserve space before the UI is attached.
        // Keep the original strings and allow the longer Korean labels to wrap.
        private static float R3Em(string value)
        {
            if (string.IsNullOrEmpty(value)) return 0;
            float em = 0;
            foreach (char c in value)
                em += c switch {
                    ' ' or '.' or '·' or 'i' or 'j' or 'I' or 'l' or '\'' or '′' => .36f,
                    'M' or 'W' or 'm' or 'w' => .95f,
                    >= 'A' and <= 'Z' => .73f,
                    < (char)128 => .62f,
                    _ => 1.04f
                };
            return em;
        }

        // Only published facts are eligible. Measurements of zero (e.g. key passes)
        // are real; a missing measurement must never become a zero or a dummy tile.
        private void FinishR3Panels(FjCard card, FjData source, bool season, bool goals, bool games, bool shots, bool ratings)
        {
            var v = _fjView;
            v.PlotActive[0] = goals; v.PlotActive[1] = games;
            v.PlotActive[2] = shots; v.PlotActive[3] = ratings;
            v.FactCount = 0;
            bool usedRate = false;
            void Fact(string label, string value, int color = FjText)
            {
                if (v.FactCount == v.Facts.Length) return;
                var cell = v.Facts[v.FactCount++];
                cell.Cap.text = label;
                cell.Value.text = value;
                cell.Value.style.color = new StyleColor(v.Palette.Ink(color));
            }
            if (v.PlotCount <= 1)
            {
                var g = card.Graphs;
                int? scored = FjTodayGoals(card, source);
                int? tries = FjShotCount(card, source, scored);
                double? xg = FjShotXg(card, source);
                double? rate = g?.Rate ?? source?.Tdy?.R;
                bool validRate = rate is > 0 and <= 10;
                bool target = g?.OnTarget is >= 0 and <= 200 && (!tries.HasValue || g.OnTarget <= tries) && !(g.OnTarget < scored);   // fj-stale-v1
                bool touch = g?.Touches is >= 0 and <= 999;
                bool key = g?.KeyPasses is >= 0 and <= 999;
                bool pass = g?.Passes is > 0 and <= 999 && g.PassesOk >= 0 && g.PassesOk <= g.Passes;
                int known = (target ? 1 : 0) + (touch ? 1 : 0) + (key ? 1 : 0) +
                    (pass ? 1 : 0) + (xg.HasValue ? 1 : 0) + (validRate ? 1 : 0);
                bool six = known >= 6 || (known == 5 && tries.HasValue);
                if (tries.HasValue && known < 6) Fact("슈팅", FjCount(tries, "회"));
                if (target && (six || !tries.HasValue)) Fact("유효 슈팅", FjCount(g.OnTarget, "회"));
                if (xg.HasValue) Fact("xG", FjDecimal(xg.Value), FjGold);
                int room = (six ? 6 : 3) - (validRate ? 1 : 0);
                if (key && v.FactCount < room) Fact("키패스", FjCount(g.KeyPasses, "회"));
                if (touch && v.FactCount < room) Fact("터치", FjCount(g.Touches, "회"));
                if (pass && v.FactCount < room) Fact("패스 성공", FjNum(g.PassesOk.Value) + "/" + FjNum(g.Passes.Value));
                if (target && tries.HasValue && !six && v.FactCount < room) Fact("유효 슈팅", FjCount(g.OnTarget, "회"));
                if (validRate)
                {
                    Fact("평점", FjDecimal(rate.Value, "0.0"), 0x69e7c5);
                    usedRate = true;
                }
            }
            if (usedRate && !string.IsNullOrEmpty(v.Chips[3].text))
            {
                SetScorerDisplay(v.Chips[3], false);
                --v.ChipCount;
            }
            for (int i = 0; i < v.Facts.Length; i++) SetScorerDisplay(v.Facts[i].Box, i < v.FactCount);
            SetScorerDisplay(v.TodayBox, v.FactCount > 0);
            v.Ready = true;
            UpdateR3Size(v);
        }

        private static bool R3HasLower(ScorerFjView v) => v.PlotCount > 0 || v.FactCount > 0;
        private static float R3Header(ScorerFjView v) => v.Height *
            (v.Style switch { "c" => 48f, "e" => 50f, "f" => 60f, _ => 46f }) / Mathf.Max(1f, v.BaseH);

        // Natural row heights are shared by the initial identity, enrichment and
        // manual edge reflow. A missing row gives all of its space back to FM.
        private static float R3PlotH(string style) => style switch
        {
            "b" => 99, "c" => 112, "d" => 120, "e" => 127, "f" => 124, "g" => 112, _ => 119
        };
        private static float R3StripH(string style) => style switch
        {
            "b" or "f" or "g" => 36, "d" => 40, "e" => 39, _ => 42
        };

        private void UpdateR3Size(ScorerFjView v, bool force = false)
        {
            if (v.Mode == null) return;
            bool desk = v.Style == "b";
            // Derive compact width only from immutable goal fields. Leave an
            // assist slot; rank, form and season numbers belong to the large view.
            if (v.SmallTotal != null)
            {
                float fixedW = Mathf.Max(54, v.MinuteEm * 20 + 14) + (v.WideScore ? 85 : 60) + 58 + 76 + 18;
                v.MiniW = Mathf.Min(920f, fixedW + Mathf.Max(160f, v.DomEm * 20) + 186f);
            }
            else v.MiniW = Mathf.Clamp(210f + v.DomEm * 20 + v.MinuteEm * 16, 416f, 852f);
            float w = v.Compact ? v.MiniW : v.LargeW;
            float h = !v.Compact ? v.LargeH : v.Style switch { "d" => 60, "e" => 62, "f" or "g" => 64, _ => ScorerCompactH };
            if (!v.Compact)
            {
                // Name first: never paint the unbound numbers of an earlier incident.
                if (!R3HasLower(v)) h -= R3PlotH(v.Style);
                if (desk && !v.SeasonVisible) h -= 54;
                if (v.ChipCount == 0) h -= R3StripH(v.Style);
            }
            if (force || v.BaseW != w || v.BaseH != h)
            {
                v.BaseW = w; v.BaseH = h;
                _mvScorer.BindReflow(w * v.K, h * v.K, v.Reflow);
            }
            else ReflowScorer(v.Width, v.Height);
        }

        private static void R3CardRect(VisualElement box, float left, float top, float width, float height)
        {
            var s = box.style;
            s.left = left; s.top = top;
            s.width = Mathf.Max(0, width); s.height = Mathf.Max(0, height);
        }

        private static void R3FitText(Label label, float preferred, float minimum, float available, float em)
        {
            label.style.fontSize = Mathf.Max(minimum, Mathf.Min(preferred, available / Mathf.Max(1f, em)));
        }

        // The score row can lose a column's worth of space to a long added
        // minute or a wide score. Always refit from the original club name.
        private static void R3FitClub(Label label, string full, ref string shown, float em, float width, float target, float floor)
        {
            float min = Mathf.Max(.70f * target, floor);
            float room = Mathf.Max(1f, width - 3f) / min;
            string text = full ?? "";
            if (em > room)
            {
                text = BandNameText(text, false, room, false);
                em = R3Em(text);
                if (em > room && text.Length != 0)
                {
                    var alias = FjRank.ClubCode(full);
                    text = alias.Length > 0 && R3Em(alias) <= room ? alias :
                        System.Globalization.StringInfo.GetNextTextElement(text) + ".";
                    em = R3Em(text);
                }
            }
            if (shown != text) label.text = shown = text;
            R3FitText(label, target, min, width - 3f, em);
        }

        private void ReflowScorer(float width, float height)
        {
            var v = _fjView;
            if (v?.Mode == null || _scorerCard == null || v.BaseW <= 0 || v.BaseH <= 0) return;
            float x = width / v.BaseW, y = height / v.BaseH, k = Mathf.Min(x, y);
            float floor = 12f / (PpPanelScale() * Mathf.Max(.01f, _mvScorer.R3Zoom));
            v.Width = width; v.Height = height;
            var active = v.Compact ? v.Small : v.Main;
            active.style.width = width;
            active.style.height = height;
            if (v.LayoutK != k || v.LayoutFloor != floor)
            {
                v.LayoutK = k; v.LayoutFloor = floor;
                foreach (var a in v.Labels) a.Label.style.fontSize = Mathf.Max(floor, a.Size * k);
                foreach (var a in v.Squares) a.Element.style.width = a.Element.style.height = a.Side * k;
            }
            float head = v.Compact ? height : R3Header(v);
            v.Mode.style.right = Mathf.Max(8f, 7 * k);
            v.Mode.style.top = (head - (v.Compact ? 36 : 30) * k) / 2;
            v.Mode.style.width = (!v.Compact ? 74 : v.SmallTotal != null ? 60 : 42) * k;
            v.Mode.style.height = (v.Compact ? 36 : 30) * k;
            v.Mode.style.fontSize = Mathf.Max(floor, 16 * k);
            if (v.Compact && v.SmallTotal != null)
            {
                float minuteW = Mathf.Max(54, v.MinuteEm * 20 + 14) * k;
                float scoreW = (!v.HasScore ? 0 : v.WideScore ? 85 : 60) * k;
                v.SmallMinute.style.width = minuteW;
                v.SmallScore.style.width = scoreW;
                v.SmallPhoto.style.width = 58 * k;
                v.SmallRoom.style.width = 76 * k;
                float copyW = width - minuteW - scoreW - (58 + 76) * k - 12 * v.K;
                float first = Mathf.Max(160, v.DomEm * 20);
                float share = first / (first + 186f);
                v.SmallName.style.flexGrow = share;
                v.SmallAssist.style.flexGrow = 1f - share;
                R3FitText(v.SmallName, 20 * k, floor, copyW * share, v.DomEm);
                R3FitText(v.SmallAssist, 16 * k, floor, copyW * (1f - share), v.SideEm);
            }
            else if (v.Compact)
            {
                v.SmallRoom.style.width = 53 * k;
                v.SmallPhoto.style.width = 66 * k;
                float scoreW = (!v.HasScore ? 0 : v.WideScore ? 72 : 52) * k;
                v.SmallScore.style.width = scoreW;
                float nameW = width - (66 + 53 + 12) * k - scoreW;
                R3FitText(v.SmallName, 20 * k, floor, nameW - v.MinuteEm * Mathf.Max(16 * k, floor), v.DomEm);
                R3FitText(v.SmallAssist, 16 * k, floor, nameW, v.SideEm);
            }
            else LayoutR3Card(v, width, height, x, y, k, floor, head);
            SetScorerFold(ScorerFolded);
        }


        private static void LayoutR3Card(ScorerFjView v, float w, float h, float x, float y, float k, float floor, float head)
        {
            bool desk = v.Style == "b", night = v.Style == "c";
            bool touch = v.Style == "d", press = v.Style == "e", end = v.Style == "f";
            bool lower = R3HasLower(v);
            float strip = v.ChipCount > 0 ? R3StripH(v.Style) * y : 0;
            float middle = h - head - strip;
            float plotHeight = !lower ? 0 : night ? middle : R3PlotH(v.Style) * y;
            float metrics = !v.SeasonVisible ? 0 : desk ? 54 * y : night ? 111 * y : (press ? 205 : v.Style == "g" ? 276 : 324) * x;
            float left = night && lower ? (v.SeasonVisible ? 341 : 307) * x : w;
            float contentW = desk || night ? left : w - metrics;
            float contentH = night ? middle - metrics : middle - plotHeight - (desk ? metrics : 0);
            if (night && !lower && v.SeasonVisible) { contentW = w - 324 * x; contentH = middle; }
            R3CardRect(v.Header, 0, 0, w, head);

            // The old fixed score thirds could clip the last word of either club.
            // Reserve room for time and crests, then proportion the two name columns.
            // comp-fit-v1 (PC m8 2560: '챔피언십' wrapped to '챔피언 / 십'): measure with the sizes really drawn (the font floor wins at 2560)
            //   and count the tab's own padding (8+8) and the minute's 7 px gap; the competition never wraps (it ellipsizes at the cap).
            float compPx = Mathf.Max(17 * k, v.FontFloor), minPx = Mathf.Max(22 * k, v.FontFloor);
            float lead = Mathf.Clamp(v.CompetitionEm * compPx + R3Em(v.Minute.text) * minPx + 53 * k, 91 * k, 205 * x);
            if (v.Style == "g") lead += 32 * k;
            v.Tab.style.width = lead;
            v.HeaderRoom.style.width = 91 * k;
            float available = w - lead - (91 + 42 + 24 + (touch || end ? 112 : 95)) * k;
            if (end)
            {
                v.HomeLamp.style.width = v.AwayLamp.style.width = 18 * k;
                v.HomeLamp.style.height = v.AwayLamp.style.height = 27 * k;
            }
            float weight = Mathf.Max(1f, v.HomeEm + v.AwayEm);
            float homePart = Mathf.Clamp(v.HomeEm / weight, .31f, .69f);
            float homeW = homePart * available, awayW = available - homeW;
            v.Home.style.flexGrow = homePart; v.Away.style.flexGrow = 1f - homePart;
            R3FitClub(v.Home, v.HomeClub, ref v.HomeShown, v.HomeEm, homeW, 19 * k, floor);
            R3FitClub(v.Away, v.AwayClub, ref v.AwayShown, v.AwayEm, awayW, 19 * k, floor);
            v.Home.style.whiteSpace = v.Away.style.whiteSpace =
                new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
            v.Comp.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);   // comp-fit-v1
            v.Shirt.style.height = 28 * k;

            float ruleGap = press ? 2 * k : 0;
            R3CardRect(v.Body, 0, head + ruleGap, contentW, contentH - ruleGap);
            float portrait = (desk ? 119 : night ? 113 : touch ? 103 : press ? 111 : v.Style == "g" ? 112 : 131) * k;
            v.Portrait.style.width = portrait;
            v.PhotoBox.style.marginRight = 7 * k;
            // face-big-v1 (jacob 12-18 '둘다 사진을 좀더 키울까'): the photo fills the
            // portrait column (was ~25 px narrower) but never taller than the body.
            float photo = Mathf.Max(40 * k, Mathf.Min(portrait - 13 * k, contentH - ruleGap - 10 * k));
            v.PhotoBox.style.width = v.PhotoBox.style.height = photo;
            float extra = (desk || press) && v.HasSeasonCount ? 128 * k : 0;
            if (desk || press)
            {
                v.BigTotal.style.width = extra;
                R3FitText(v.TotalNumber, (press ? 48 : 50) * k, floor,
                    extra - 4.7f * Mathf.Max((press ? 16 : 18) * k, floor), R3Em(v.TotalNumber.text));
            }
            float bio = contentW - portrait - extra - 14 * v.K;
            float assistW = night ? contentW - 20 * k : bio;
            bool shortDetail = v.AssistEm * Mathf.Max(16 * k, floor) > assistW;
            float detailEm = shortDetail ? v.DetailBriefEm : v.AssistEm;
            bool two = detailEm * floor > assistW;
            float assistH = (two ? 2.55f : 1.36f) * Mathf.Max(16 * k, floor);
            bool inline = desk && bio >= v.NameEm * 29 * k + 239 * k;
            if (desk)
            {
                v.DeskLine.style.flexDirection = inline ? FlexDirection.Row : FlexDirection.Column;
                v.DeskLine.style.alignItems = inline ? Align.Center : Align.Stretch;
                v.Summary.style.marginLeft = inline ? 12 * k : 0f;
                v.Summary.style.paddingLeft = inline ? 9 * k : 0f;
                v.Summary.style.borderLeftWidth = inline ? k : 0f;
                v.Summary.style.borderLeftColor = new StyleColor(v.Palette.Ink(FjLine));
                v.Summary.style.flexShrink = 1f;
            }
            // Keep full strings across a drag. At the 70% threshold switch to
            // complete family names, restoring the original on expansion.
            float nameSize = (night ? 26 : press ? 32 : end ? 29 : 31) * k;
            float nameW = inline ? bio - 239 * k : bio;
            bool surname = v.NameEm * Mathf.Max(floor, nameSize * .70f) > nameW;
            if (surname != v.ShortPlayer)
            {
                v.FullName.text = surname ? v.FamilyName : v.PlayerName;
                v.ShortPlayer = surname;
            }
            if (shortDetail != v.ShortDetail)
            {
                v.Detail.text = shortDetail ? v.DetailBrief : v.DetailFull;
                v.ShortDetail = shortDetail;
            }
            R3FitText(v.FullName, nameSize, floor, nameW, surname ? v.DomEm : v.NameEm);
            v.Summary.style.fontSize = Mathf.Max(floor, (night || touch || press || end || v.Style == "g" ? 16 : desk ? 17 : 18) * k);
            v.Hero.style.paddingTop = v.Hero.style.paddingBottom = 3 * k;
            if (night)
            {
                v.Hero.style.paddingBottom = assistH + 5 * k;
                v.Portrait.style.marginBottom = assistH + 3 * k;
                R3CardRect(v.Detail, 9 * k, contentH - assistH - 3 * k, contentW - 18 * k, assistH);
            }
            R3FitText(v.Detail, 17 * k, floor, assistW, detailEm);

            if (desk) R3CardRect(v.Metrics, 0, head + contentH, w, metrics);
            else if (night && lower) R3CardRect(v.Metrics, 0, head + contentH, left, metrics);
            else R3CardRect(v.Metrics, contentW, head + ruleGap, w - contentW, contentH - ruleGap);
            if (desk)
            {
                v.Ranks.style.width = w * v.RankCount / Mathf.Max(1, v.StatCount + v.RankCount);
            }
            else if (press)
            {
                v.Ranks.style.height = (contentH - ruleGap) * v.RankCount / Mathf.Max(1, v.StatCount + v.RankCount);
                for (int i = 0; i < v.Stats.Length; ++i) v.Stats[i].Value.style.fontSize = Mathf.Max(floor, 18 * k);
                for (int i = 0; i < 2; ++i) v.Places[i].Value.style.fontSize = Mathf.Max(floor, 18 * k);
            }
            else
            {
                float rankH = (night || touch ? 44 : 49) * y;
                v.Ranks.style.height = v.StatCount == 0 ? (night && lower ? metrics : contentH) : rankH;
                bool stack = v.RankCount == 2 && (night && lower ? left : w - contentW) < 23 * Mathf.Max(floor, 16f * k);
                for (int i = 0; i < 2; ++i)
                {
                    var rank = v.Places[i];
                    rank.Box.style.flexDirection = stack ? FlexDirection.Column : FlexDirection.Row;
                    rank.Value.style.marginLeft = stack ? 0 : 5 * k;
                    rank.Value.style.fontSize = Mathf.Max(floor, (stack ? 17f : 20f) * k);
                }
            }
            bool footer = desk || night || touch || press || end;
            R3CardRect(v.Strip, 0, footer ? h - strip : head + contentH, w, strip);
            SetScorerDisplay(v.Strip, strip > 0);
            foreach (var chip in v.Chips) chip.style.height = 28 * k;

            SetScorerDisplay(v.Graphs, lower);
            if (!lower) return;
            float graphW = night ? w - left : w;
            R3CardRect(v.Graphs, night ? left : 0, night ? head : h - plotHeight - (footer ? strip : 0), graphW, plotHeight);
            LayoutR3Plots(v, graphW, plotHeight, k, floor);
        }

        private static void LayoutR3Plots(ScorerFjView v, float w, float h, float k, float floor)
        {
            bool night = v.Style == "c", desk = v.Style == "b", facts = v.FactCount != 0;
            float gap = Mathf.Max(1f, k);
            h -= gap;
            bool thin = facts && v.PlotCount == 1;
            float split = night ? w * (v.PlotActive[2] ? .39f : .50f) : w * .255f;
            int index = 0;
            for (int i = 0; i < v.Panes.Length; ++i)
            {
                if (!v.PlotActive[i]) continue;
                var section = v.Panes[i];
                float pw = thin ? split : w / Mathf.Max(1, v.PlotCount);
                float px = index * pw, py = 0, ph = h;
                if (night && v.PlotCount >= 2)
                {
                    bool span = v.PlotCount == 2 || (v.PlotCount == 3 && index == 2);
                    pw = span ? w : w * .5f;
                    ph = h * .5f;
                    px = span ? 0 : (index % 2) * pw;
                    py = (v.PlotCount == 2 ? index : index / 2) * ph;
                }
                R3CardRect(section.Box, px, py, pw - gap, ph - gap);
                section.Box.style.paddingLeft = section.Box.style.paddingRight = k * (pw < 172 * k ? 5 : 9);
                section.Box.style.paddingTop = section.Box.style.paddingBottom = (desk ? 4 : 6) * k;
                bool narrow = pw < 10.7f * floor;
                section.Title.style.fontSize = section.Head.style.fontSize = Mathf.Max(floor, (narrow ? 16 : 17) * k);
                if (section == v.Attempts)
                {
                    bool vertical = night && thin;
                    float ring = vertical ? Mathf.Min(105 * k, pw - 16 * k) :
                        Mathf.Min((desk ? 58 : 70) * k, Mathf.Min(ph - 38 * k, pw * .42f));
                    v.Ring.style.width = v.Ring.style.height = ring;
                    v.Percentage.style.fontSize = Mathf.Max(floor, (vertical ? 26 : (v.Style is "e" or "f") ? 22 : 17) * k);
                    section.Canvas.style.flexDirection = vertical ? FlexDirection.Column : FlexDirection.Row;
                    section.Canvas.style.justifyContent = Justify.Center;
                    v.ShotText.style.flexGrow = 0;
                    v.ShotText.style.flexBasis = new StyleLength(StyleKeyword.Auto);
                    v.ShotText.style.marginTop = vertical ? 8 * k : 0;
                }
                ++index;
            }
            if (!facts) return;
            float start = v.PlotCount > 0 ? split : 0;
            R3CardRect(v.TodayBox, start, 0, w - start, h);
            float inner = w - start - 12 * v.K;
            int cols = night ? (v.FactCount > 3 ? 2 : 1) : v.FactCount;
            int rows = (v.FactCount + cols - 1) / cols;
            float rowH = (h - 6 * v.K - 1.44f * Mathf.Max(17 * k, floor)) / rows;
            for (int i = 0; i < v.FactCount; i++)
            {
                var cell = v.Facts[i];
                float cw = inner / cols;
                R3CardRect(cell.Box, i % cols * cw, (i / cols) * rowH, cw, rowH);
                cell.Value.style.fontSize = Mathf.Max(floor, (v.FactCount > 3 ? 22 : 26) * k);
                cell.Box.style.borderLeftWidth = i % cols == 0 ? 0 : gap;
                cell.Box.style.borderTopWidth = i < cols ? 0 : gap;
                cell.Box.style.borderTopColor = new StyleColor(v.Palette.Ink(FjLine));
            }
        }

        // The sidecar is absolute, outside the clipped Main, inside the original move host.
        // Nothing in this tree participates in the width or hit area of the scorer.
        private ScorerSideRace _scorerSideRace;
        private float _scorerRibbonH;

        private sealed class ScorerSideRace
        {
            internal VisualElement Root, Host, Window, Paper;
            internal IStyle WindowStyle, PaperStyle, DividerStyle;
            internal readonly RaceTable Goals = new(), Assists = new();
            internal bool Bound, Enabled, OnLeft, Showing, Positioned, Slide, Line;   // race-line-v1: Line = one-line race (default)
            internal float Width, Height, CardWidth, CardHeight, DividerWidth, Reveal = -1;   // race-below-v1: Height = the strip under the card
        }

        private sealed class RaceTable
        {
            internal VisualElement Box, Heading;
            internal Label Title, Note, Unit, Gap;
            // race-line-v1 (jacob 12-21 '정신없는데' → picked A 한 줄 레이스): one line for the focus player only:
            // key · rank (▲ jump) · bar (our total against the leader, tick = the rival) · gap to the rival.
            internal VisualElement LineBox, Track, Fill, Tick;
            internal Label LineKey, LineRank, LineUp, LineGap;
            internal string GapLong, GapShort, GapTiny;
            internal float FillPart, TickPart;
            internal bool TeamOnly;   // race-team-v1: the line is the team-internal fallback, not the league board
            internal readonly RaceSlot[] Rows = new RaceSlot[6];
            internal int Count;
            internal string FullTitle, SmallTitle, Stamp;
            internal float TeamEm, ScoreEm, GapEm;
            internal Color Accent, Back, Text, Muted, OnAccent;
        }

        private sealed class RaceSlot
        {
            internal VisualElement Box;
            internal Label Rank, Player, Club, Score, Gap;
            internal string Short, Family, Initial, Place, Jump, Rk;
            internal float ShortEm, FamilyEm, InitialEm;
            internal int Value, Up;
            internal bool Focus;
        }

        private IEnumerable<(string Piece, string Op)> BuildScorerRace(VisualElement root)
        {
            var v = _fjView;
            var p = v.Palette;
            var pane = new ScorerSideRace { Root = root, Host = _scorerCard };
            VisualElement Block(VisualElement parent)
            {
                var b = new VisualElement { pickingMode = PickingMode.Ignore };
                b.style.position = Position.Absolute;
                parent.Add(b);
                return b;
            }
            Label Cell(VisualElement parent, TextAnchor align = TextAnchor.MiddleCenter)
            {
                var l = GoalLabel("", Mathf.Max(16 * v.K, v.FontFloor), p.Ink(FjText), true);
                l.pickingMode = PickingMode.Ignore;
                l.enableRichText = false;
                var s = l.style;
                s.position = Position.Absolute;
                s.paddingLeft = s.paddingRight = s.paddingTop = s.paddingBottom = 0;
                s.marginLeft = s.marginRight = s.marginTop = s.marginBottom = 0;
                s.minWidth = s.minHeight = 0;
                s.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
                s.unityTextAlign = new StyleEnum<TextAnchor>(align);
                parent.Add(l);
                return l;
            }
            pane.Window = Block(pane.Host);
            pane.WindowStyle = pane.Window.style;
            pane.WindowStyle.display = DisplayStyle.None;
            pane.WindowStyle.top = 0;
            if (_clip) pane.WindowStyle.overflow = _hidden;
            pane.Paper = Block(pane.Window);
            pane.PaperStyle = pane.Paper.style;
            pane.PaperStyle.top = 0;
            pane.PaperStyle.backgroundColor = new StyleColor(p.Ink(FjPlate));
            for (int b = 0; b < 2; b++)
            {
                bool goal = b == 0;
                var t = goal ? pane.Goals : pane.Assists;
                t.Box = Block(pane.Paper);
                t.Accent = p.Ink(goal ? FjGold : 0x84def8);
                t.OnAccent = p.Ink(FjPlate);
                // Custom looks can use a light or dark accent independently of the plate.
                if (!p.Stock)
                    t.OnAccent = t.Accent.r * .299f + t.Accent.g * .587f + t.Accent.b * .114f > .58f
                        ? FjRgb(0x091c20) : Color.white;
                t.Back = p.Ink(FjSub); t.Text = p.Ink(FjText); t.Muted = p.Ink(FjMuted);
                t.Box.style.backgroundColor = new StyleColor(p.Ink(FjLine));
                t.Heading = Block(t.Box);
                t.Heading.style.backgroundColor = new StyleColor(p.Ink(FjCell));
                // race-fix-v1: the race is league-only, the card's 시즌 득점 counts every competition → say 리그.
                t.FullTitle = goal ? "리그 득점왕 레이스" : "리그 도움 레이스";
                t.SmallTitle = goal ? "리그 득점" : "리그 도움";
                t.Title = Cell(t.Heading, TextAnchor.MiddleLeft);
                t.Title.style.color = new StyleColor(t.Accent);
                t.Note = Cell(t.Heading, TextAnchor.MiddleRight);
                t.Note.style.color = new StyleColor(t.Muted);
                t.Unit = Cell(t.Heading);
                t.Unit.text = goal ? "골" : "도움";
                t.Gap = Cell(t.Heading);
                t.Gap.text = "격차";
                if (_kickRunning) yield return ("scorer", "RaceHeading");
                for (int i = 0; i < t.Rows.Length; i++)
                {
                    var r = t.Rows[i] = new RaceSlot { Box = Block(t.Box) };
                    r.Rank = Cell(r.Box, TextAnchor.MiddleRight);
                    r.Player = Cell(r.Box, TextAnchor.MiddleLeft);
                    r.Club = Cell(r.Box);
                    r.Score = Cell(r.Box);
                    r.Gap = Cell(r.Box);
                    if (_kickRunning) yield return ("scorer", "RaceRow");
                }
                t.LineBox = Block(t.Box);
                t.LineBox.style.backgroundColor = new StyleColor(p.Ink(FjSub));
                t.LineKey = Cell(t.LineBox, TextAnchor.MiddleLeft);
                t.LineKey.style.color = new StyleColor(t.Accent);
                t.LineRank = Cell(t.LineBox, TextAnchor.MiddleLeft);
                t.LineRank.style.color = new StyleColor(t.Text);
                t.LineUp = Cell(t.LineBox, TextAnchor.MiddleLeft);
                t.LineUp.style.color = new StyleColor(FjRgb(0x7fd18b));
                t.Track = Block(t.LineBox);
                t.Track.style.backgroundColor = new StyleColor(p.Ink(FjLine));
                t.Fill = Block(t.Track);
                t.Fill.style.backgroundColor = new StyleColor(t.Accent);
                t.Fill.style.left = t.Fill.style.top = t.Fill.style.bottom = 0;
                t.Tick = Block(t.Track);
                t.Tick.style.backgroundColor = new StyleColor(t.Text);
                t.LineGap = Cell(t.LineBox, TextAnchor.MiddleRight);
                t.LineGap.style.color = new StyleColor(t.Muted);
                SetScorerDisplay(t.LineBox, false);
                if (_kickRunning) yield return ("scorer", "RaceLine");
            }
            pane.DividerStyle = Block(pane.Paper).style;
            pane.DividerStyle.top = pane.DividerStyle.bottom = 0;
            pane.DividerStyle.backgroundColor = new StyleColor(p.Ink(v.Style == "e" ? FjText : FjLine));
            _scorerSideRace = pane;
        }

        private static void HideRaceWindow(ScorerSideRace pane)
        {
            if (!pane.Showing) return;
            pane.Showing = false;
            pane.WindowStyle.display = DisplayStyle.None;
        }

        private void ClearScorerRace()
        {
            var pane = _scorerSideRace;
            if (pane == null) return;
            pane.Bound = pane.Enabled = pane.Positioned = pane.Slide = false;
            pane.Goals.Count = pane.Assists.Count = 0;
            pane.Goals.TeamOnly = pane.Assists.TeamOnly = false;
            pane.Reveal = -1;
            HideRaceWindow(pane);
        }

        private static string RacePlain(string value) =>
            FjPlain(value).Replace('\n', ' ').Replace('\r', ' ').Replace('\t', ' ');

        // race-fix-v1: a long club name keeps its first word ('레이턴'), else its first 3 letters, never '—'.
        private static string RaceClub(string club)
        {
            if (club.Length == 0 || club == "—") return "—";
            if (RaceEm(club) <= 4.5f) return club;
            int space = club.IndexOf(' ');
            if (space > 0 && RaceEm(club[..space]) <= 4.5f) return club[..space];
            var info = new StringInfo(club);
            return info.LengthInTextElements > 3 ? info.SubstringByTextElements(0, 3) : club;
        }

        // Reserve more than R3Em for wide latin letters, Korean, tabular figures and "=".
        private static float RaceEm(string text)
        {
            float em = .14f;
            foreach (char ch in text)
                em += ch switch {
                    ' ' or '.' or 'i' or 'l' or 'I' or '\'' => .39f,
                    'm' or 'w' or 'W' or 'M' or '…' => 1.08f,
                    >= 'A' and <= 'Z' or '=' or '+' => .86f,
                    < (char)128 => .69f,
                    _ => 1.08f
                };
            return em;
        }

        private static void BindRaceTable(RaceTable t, FjLeagueLine[] lines)
        {
            t.Count = Math.Min(lines.Length, t.Rows.Length);
            t.ScoreEm = t.GapEm = 2.48f;
            t.TeamEm = 0;
            t.Stamp = "최근 집계";
            for (int i = 0; i < t.Rows.Length; i++)
            {
                var r = t.Rows[i];
                SetScorerDisplay(r.Box, i < t.Count);
                if (i >= t.Count) continue;
                var row = lines[i];
                string full = RacePlain(row.Name);
                int split = full.LastIndexOf(' ');
                r.Family = split > 0 ? full.Substring(split + 1) : full;
                string first = StringInfo.GetNextTextElement(full);
                r.Short = split > 0 ? first + ". " + r.Family : full;
                r.Initial = split > 0 ? first + ". " + StringInfo.GetNextTextElement(r.Family) + "." : first + ".";
                r.ShortEm = RaceEm(r.Short);
                r.FamilyEm = RaceEm(r.Family);
                r.InitialEm = RaceEm(r.Initial);
                r.Focus = row.Focus;
                r.Rk = row.Rank;
                r.Value = row.Value;
                r.Up = row.PlusOne ? row.Up : 0;
                r.Jump = "… " + row.Rank;
                r.Place = row.Skipped ? r.Jump : row.Rank;
                string club = RacePlain(row.Team);
                r.Club.text = RaceClub(club);
                r.Score.text = FjNum(row.Value);
                r.Gap.text = FjNum(row.Gap);
                t.ScoreEm = Mathf.Max(t.ScoreEm, RaceEm(r.Score.text) + .25f);
                t.GapEm = Mathf.Max(t.GapEm, RaceEm(r.Gap.text) + .25f);
                t.TeamEm = Mathf.Max(t.TeamEm, RaceEm(r.Club.text) + .38f);
                // The positive event and an improvement in rank have separate evidence.
                if (row.Focus && row.PlusOne)
                    t.Stamp = row.Up > 0 ? "+1  ▲" + FjNum(row.Up) : "+1";
                r.Box.style.backgroundColor = new StyleColor(row.Focus ? t.Accent : t.Back);
                r.Player.style.color = new StyleColor(row.Focus ? t.OnAccent : t.Text);
                r.Rank.style.color = r.Club.style.color = r.Gap.style.color =
                    new StyleColor(row.Focus ? t.OnAccent : t.Muted);
                r.Score.style.color = new StyleColor(row.Focus ? t.OnAccent : t.Accent);
            }
            t.Note.text = t.Stamp;
            BindRaceLine(t);
        }

        // race-line-v1: words for the one line. No focus row (no assist on this goal, or our player is
        // not on FM's board) = no line; a tie at the top is '공동 1위' and its rival is the other leader.
        private static void BindRaceLine(RaceTable t)
        {
            t.GapLong = t.GapShort = t.GapTiny = null;
            if (t.Count < 2) return;
            int focus = -1;
            for (int i = 0; i < t.Count; i++) if (t.Rows[i].Focus) { focus = i; break; }
            if (focus < 0) return;
            var me = t.Rows[focus];
            int top = t.Rows[0].Value;
            if (top <= 0 || me.Value <= 0) return;
            bool assist = t.Unit.text == "도움";
            string unit = assist ? "도움" : "골";
            string rk = me.Rk ?? "";
            int pos = FjRank.PositionOf(new FjRankRow { Rk = rk });
            if (pos <= 0) return;   // race-line-v1b (Fable FIX-1): a dash row (no rank) makes no gap text
            bool tied = rk.StartsWith("=", StringComparison.Ordinal);
            bool lead = me.Value >= top;
            RaceSlot rival = null;
            if (lead) { for (int i = 0; i < t.Count; i++) if (i != focus) { rival = t.Rows[i]; break; } }
            else rival = t.Rows[0];
            if (rival == null) return;
            t.LineKey.text = assist ? "도움 " + me.Family : "리그 득점";   // sc-tidy-v1: league, not 시즌 (all competitions)
            t.LineRank.text = (tied ? "공동 " : "") + FjNum(pos) + "위";
            t.LineUp.text = me.Up > 0 ? "▲" + FjNum(me.Up) : "";
            int diff = me.Value - rival.Value;
            // sc-tidy-v1 (jacob 12-21 '득점왕 줄 이해하기가 어려운데'): a plain sentence right after the rank, no '+N', no long bar
            if (lead && diff == 0) { t.GapLong = rival.Family + "와 같은 " + FjNum(me.Value) + unit; t.GapShort = "동률 " + FjNum(me.Value) + unit; t.GapTiny = "동률"; }
            else if (lead) { t.GapLong = "2위 " + rival.Family + "보다 " + FjNum(diff) + unit + " 앞"; t.GapShort = "2위보다 " + FjNum(diff) + unit + " 앞"; t.GapTiny = FjNum(diff) + unit + " 앞"; }
            else { t.GapLong = "1위 " + rival.Family + "보다 " + FjNum(-diff) + unit + " 뒤"; t.GapShort = "1위보다 " + FjNum(-diff) + unit + " 뒤"; t.GapTiny = FjNum(-diff) + unit + " 뒤"; }
            t.FillPart = Mathf.Clamp01((float)me.Value / top);
            t.TickPart = Mathf.Clamp01((float)rival.Value / top);
        }

        private static bool HasRaceLine(RaceTable t) => (t.Count > 0 || t.TeamOnly) && t.GapLong != null;

        // race-team-v1 (jacob 12-21 'ㅇㅇ ㄱㄱ'): a scorer who is not on FM's league scorer board still gets a line,
        // from the card's own 팀 득점 순위 tile: '팀 내 득점 · 2위 · bar vs the team's top scorer · 시즌 3골 · 1위 X까지 4골'.
        // The season count is every competition (as the card's 시즌 득점). No tile rank = no line.
        private static void BindTeamLine(RaceTable t, FjCard card)
        {
            t.TeamOnly = false;
            t.GapLong = t.GapShort = t.GapTiny = null;
            var tile = card?.Tiles?.Find(x => x.Label == "팀 득점 순위");
            string rank = FjPlain(tile?.Value ?? "").Trim();
            bool tied = rank.StartsWith("공동 ", StringComparison.Ordinal);
            int? pos = FjValue(tied ? rank[3..] : rank, "위");
            if (pos is not > 0) return;
            FjTopRow me = null, first = null, next = null;
            if (tile.Top != null)
                foreach (var r in tile.Top)
                {
                    if (r == null || r.V is not >= 0) continue;
                    if (r.Me) me ??= r;
                    else if (first == null) first = r;
                    else next ??= r;
                }
            int? goals = FjSeasonCount(card, null) ?? me?.V;
            if (goals is not > 0) return;
            string Family(string n)
            {
                n = FjPlain(n ?? "").Trim();
                int sp = n.LastIndexOf(' ');
                return sp > 0 ? n[(sp + 1)..] : n;
            }
            string season = "시즌 " + FjNum(goals.Value) + "골";
            t.LineKey.text = "팀 내 득점";
            t.LineRank.text = (tied ? "공동 " : "") + FjNum(pos.Value) + "위";
            t.LineUp.text = "";
            t.GapLong = t.GapShort = season;
            t.FillPart = t.TickPart = -1;   // no bar without the team's leader
            var rival = first;
            if (rival?.V is int rv && rv > 0 && Family(rival.N).Length > 0)
            {
                int mine = me?.V ?? goals.Value;   // race-team-v1b (Fable S-1): gap and bar from the same tile rows as the rival
                int diff = mine - rv;
                bool lead = pos == 1;
                if (lead && diff >= 0)
                    t.GapLong = season + (diff == 0 ? " · " + Family(rival.N) + "와 같음" : " · 팀 2위 " + Family(rival.N) + "보다 " + FjNum(diff) + "골 앞");
                else if (!lead && diff < 0)
                    t.GapLong = season + " · 팀 1위 " + Family(rival.N) + "보다 " + FjNum(-diff) + "골 뒤";
                int top = Math.Max(mine, rv);
                t.FillPart = Mathf.Clamp01((float)mine / top);
                t.TickPart = Mathf.Clamp01((float)rv / top);
            }
            t.TeamOnly = true;
        }

        // race-line-v1: one row, height h. Drops the rival's name, then the bar, before giving up.
        private static bool LayoutRaceLine(RaceTable t, float top, float width, float h, float f)
        {
            SetScorerDisplay(t.Heading, false);
            for (int i = 0; i < t.Rows.Length; i++) SetScorerDisplay(t.Rows[i].Box, false);
            SetScorerDisplay(t.Box, true);
            SetScorerDisplay(t.LineBox, true);
            R3CardRect(t.Box, 0, top, width, h);
            R3CardRect(t.LineBox, 0, 0, width, h);
            float pad = .62f * f, gapX = .55f * f;
            float keyW = RaceEm(t.LineKey.text) * .9f * f;
            float rankW = RaceEm("공동 10위") * f;
            float upW = t.LineUp.text.Length > 0 ? RaceEm(t.LineUp.text) * f : 0;
            // sc-tidy-v1: no bar (a long thin bar with a tiny '+22' at the far end was hard to read); the words sit next to the rank
            const float gapSize = .96f;
            float gapW = RaceEm(t.GapLong) * gapSize * f;
            string gapText = t.GapLong;
            float room = width - 2 * pad - keyW - upW - 2 * gapX;
            float rankFit = (RaceEm(t.LineRank.text) + .2f) * 1.06f * f;
            if (rankFit + gapW > room)
            {
                gapW = RaceEm(t.GapShort) * gapSize * f;
                gapText = t.GapShort;
            }
            if (rankFit + gapW > room && t.GapTiny != null)
            {
                gapW = RaceEm(t.GapTiny) * gapSize * f;
                gapText = t.GapTiny;
            }
            if (rankFit + gapW > room) return false;
            bool bar = false;
            float barW = 0;
            float x = pad;
            RaceLabelRect(t.LineKey, x, keyW, h, .86f * f); x += keyW + gapX;
            RaceLabelRect(t.LineRank, x, rankW, h, 1.06f * f);
            float rankUsed = Mathf.Min(rankW, (RaceEm(t.LineRank.text) + .2f) * 1.06f * f);
            SetScorerDisplay(t.LineUp, upW > 0);
            if (upW > 0) RaceLabelRect(t.LineUp, x + rankUsed, upW, h, .78f * f);
            x += rankUsed + upW + gapX;
            SetScorerDisplay(t.Track, bar);
            if (bar)
            {
                float th = Mathf.Max(3f, .5f * f);
                R3CardRect(t.Track, x, (h - th) * .5f, barW, th);
                t.Fill.style.width = barW * t.FillPart;
                float tw = Mathf.Max(1.5f, .12f * f);
                R3CardRect(t.Tick, Mathf.Clamp(barW * t.TickPart - tw * .5f, 0, barW - tw), -.4f * th, tw, 1.8f * th);
                x += barW + gapX;
            }
            t.LineGap.text = gapText;
            t.LineGap.style.unityTextAlign = TextAnchor.MiddleLeft;
            t.LineGap.style.color = new StyleColor(t.Text);
            RaceLabelRect(t.LineGap, x, Mathf.Max(gapW, width - pad - x), h, gapSize * f);
            return true;
        }

        private void BindScorerRace(FjCard card, bool native, bool season, bool cup, FjLeagueRace opponentRace = null)
        {
            ClearScorerRace();
            var pane = _scorerSideRace;
            if (pane == null || !season || cup || _scorerPreviewMode) return;
            try
            {
                if (InFmCfg.HasJson && !InFmCfg.GetBool("scorer", "race", true)) return;
                // race-line-v1: 'line' (default) or the 6.0.42 two tables via scorer.racelook = table.
                pane.Line = !InFmCfg.HasJson || InFmCfg.GetStr("scorer", "racelook", "line") != "table";
                var source = card?.Rank == null ? null : _scorerTheirs ? opponentRace : LiveHub.ScorerLeagueRace(card, native);
                if (source != null)
                {
                    BindRaceTable(pane.Goals, source.G);
                    BindRaceTable(pane.Assists, source.A);
                }
                // race-team-v1: off the league board (or no board at all) → the team-internal line, our goals only.
                if (pane.Line && !_scorerTheirs && !HasRaceLine(pane.Goals)) BindTeamLine(pane.Goals, card);
                pane.Bound = pane.Goals.Count + pane.Assists.Count > 0 || pane.Goals.TeamOnly;
            }
            catch (Exception)
            {
                // Optional data must never interrupt the independent hero, graphs or hold.
                ClearScorerRace();
            }
        }

        private static void RaceLabelRect(Label label, float left, float width, float height, float size)
        {
            R3CardRect(label, left, 0, width, height);
            label.style.fontSize = size;
        }

        // All strings have already been formed. On an unusually short resized card,
        // keep the leader and the subject, skipping intervening rows before reducing type.
        private static bool LayoutRaceTable(RaceTable t, float left, float top, float width, float height, float f, float rule)
        {
            SetScorerDisplay(t.Box, t.Count > 0);
            SetScorerDisplay(t.LineBox, false);
            SetScorerDisplay(t.Heading, true);
            if (t.Count == 0) return true;
            float head = Mathf.Min(1.8f * f, height * .18f);
            if (head < 1.32f * f) head = 1.32f * f;
            int slots = t.Count;
            while (slots > 1 && (height - head) / slots < 1.20f * f + rule) --slots;
            if (slots < 2) return false;
            int focus = -1;
            for (int i = 0; i < t.Count; i++) if (t.Rows[i].Focus) focus = i;

            float pad = .36f * f;
            float gap = width - pad; // race-fix-v1: 격차 column removed (jacob 12-19)
            float score = gap - t.ScoreEm * f;
            float rankEm = 1.62f;
            for (int i = 0; i < t.Count; ++i)
            {
                var r = t.Rows[i];
                rankEm = Mathf.Max(rankEm, RaceEm(i == focus && i >= slots ? r.Jump : r.Place));
            }
            float name = pad + (rankEm + .46f) * f;
            float club = score - t.TeamEm * f;
            bool codes = club - name >= 4.55f * f;
            if (!codes) club = score;
            float room = (club - name) / f - .28f;
            if (room < 3.30f) return false;

            R3CardRect(t.Box, left, top, width, height);
            R3CardRect(t.Heading, 0, rule, width, head - 2 * rule);
            float titleW = score - 2 * pad;
            float noteW = RaceEm(t.Stamp) * f;
            bool longTitle = (RaceEm(t.FullTitle) + .28f) * f + noteW <= titleW;
            string caption = longTitle ? t.FullTitle : t.SmallTitle;
            if ((RaceEm(caption) + .18f) * f + noteW > titleW) return false;
            t.Title.text = caption;
            RaceLabelRect(t.Title, pad, titleW - noteW, head - 2 * rule, f);
            RaceLabelRect(t.Note, score - pad - noteW, noteW, head - 2 * rule, f);
            RaceLabelRect(t.Unit, score, gap - score, head - 2 * rule, f);
            SetScorerDisplay(t.Gap, false);

            float stride = (height - head) / slots;
            bool reserve = focus >= slots;
            int line = 0;
            for (int i = 0; i < t.Count; ++i)
            {
                var r = t.Rows[i];
                bool visible = i < (reserve ? slots - 1 : slots) || i == focus;
                SetScorerDisplay(r.Box, visible);
                if (!visible) continue;
                float h = stride - rule;
                R3CardRect(r.Box, 0, head + line * stride, width, h);
                r.Rank.text = i > line ? r.Jump : r.Place;
                r.Player.text = r.ShortEm <= room ? r.Short : r.FamilyEm <= room ? r.Family : r.Initial;
                if (r.ShortEm > room && r.FamilyEm > room && r.InitialEm > room) return false;
                RaceLabelRect(r.Rank, pad, rankEm * f, h, f);
                RaceLabelRect(r.Player, name, club - name, h, f);
                SetScorerDisplay(r.Club, codes);
                if (codes) RaceLabelRect(r.Club, club, score - club, h, f);
                RaceLabelRect(r.Score, score, gap - score, h, f);
                SetScorerDisplay(r.Gap, false);
                ++line;
            }
            return true;
        }

        // SetScorerFold is the last step of every R3 reflow (including manual zoom).
        private void ReflowScorerRace(ScorerFjView v, bool folded)
        {
            var pane = _scorerSideRace;
            if (pane == null || !pane.Bound) return;
            pane.Enabled = pane.Positioned = false;
            if (!v.Ready || folded || v.Compact || v.Width <= 0 || v.Height <= 0 || !ShowScorerSeason())
            {
                HideRaceWindow(pane);
                return;
            }
            float rule = Mathf.Max(v.LayoutFloor / 14f, .8f * v.LayoutK);
            if (pane.Line)
            {
                bool gl = HasRaceLine(pane.Goals), al = HasRaceLine(pane.Assists);
                if (!gl && !al) { HideRaceWindow(pane); return; }
                float lf = Mathf.Max(v.LayoutFloor, Mathf.Min(15f * v.LayoutK, v.Width / 30f));
                float lh = 2.25f * lf;
                float lineTop = 0;
                bool ok = true;
                if (gl) { ok = LayoutRaceLine(pane.Goals, 0, v.Width, lh, lf); lineTop = lh + rule; }
                else SetScorerDisplay(pane.Goals.Box, false);
                if (al) ok &= LayoutRaceLine(pane.Assists, lineTop, v.Width, lh, lf);
                else SetScorerDisplay(pane.Assists.Box, false);
                if (!ok) { HideRaceWindow(pane); return; }
                float lineH = lineTop + (al ? lh : -rule);
                pane.Width = pane.CardWidth = v.Width;
                pane.Height = lineH;
                pane.CardHeight = v.Height + Mathf.Max(0f, _scorerRibbonH);
                pane.WindowStyle.width = pane.PaperStyle.width = v.Width;
                pane.PaperStyle.height = lineH;
                pane.DividerWidth = rule;
                pane.DividerStyle.display = DisplayStyle.None;
                pane.Enabled = true;
                return;
            }
            // race-below-v1 (jacob 12-19 "오른쪽 말고 밑으로 · 둘이 가로로"): the strip sits under the card at the card's width,
            // 득점왕 left and 도움 right (one table alone takes the full width); head + up to 5 rows.
            bool both = pane.Goals.Count > 0 && pane.Assists.Count > 0;
            float tableW = both ? .5f * v.Width : v.Width;
            float f = Mathf.Max(v.LayoutFloor, Mathf.Min(16f * v.LayoutK, tableW / 15f));
            int rows = Mathf.Max(pane.Goals.Count, pane.Assists.Count);
            float tableH = Mathf.Max(1.8f * f, 1.32f * f) + Mathf.Min(5, rows) * (1.42f * f + rule);
            pane.Width = v.Width;
            pane.Height = tableH;
            pane.CardWidth = v.Width;
            pane.CardHeight = v.Height + Mathf.Max(0f, _scorerRibbonH);
            if (!(f > 0) || !LayoutRaceTable(pane.Goals, 0, 0, tableW, tableH, f, rule) ||
                !LayoutRaceTable(pane.Assists, both ? tableW : 0, 0, tableW, tableH, f, rule))
            {
                HideRaceWindow(pane);
                return;
            }
            pane.WindowStyle.width = pane.PaperStyle.width = v.Width;
            pane.PaperStyle.height = tableH;
            pane.DividerWidth = rule;
            pane.DividerStyle.width = rule;
            pane.DividerStyle.left = tableW - .5f * rule;
            pane.DividerStyle.display = both ? DisplayStyle.Flex : DisplayStyle.None;   // race-below-v1b: no stray line with one table
            pane.Enabled = true;
        }

        // The scorer's own intro is the only animation clock. Refreshes and repairs
        // do not start another intro. The fixed width inner plate slides under a mask.
        private void PlaceScorerRace(DateTime now)
        {
            var pane = _scorerSideRace;
            if (pane == null || !pane.Enabled) return;
            var card = pane.Host.worldBound;
            var root = pane.Root.worldBound;
            if (!(card.width > 0 && root.width > 0 && card.height > 0))
            {
                HideRaceWindow(pane);
                return;
            }
            // race-below-v1: under the card; above it when the screen bottom has no room; hidden when neither fits.
            float span = pane.Height * card.height / pane.CardHeight;
            bool up = root.yMax - card.yMax < span;
            if (up && card.yMin - root.yMin < span)
            {
                HideRaceWindow(pane);
                return;
            }
            float shown = pane.Height;
            if (pane.Slide)
            {
                float t = Mathf.Clamp01((float)(now - _fjView.IntroAt).TotalSeconds / .20f);
                shown *= t * (2f - t);
                if (t >= 1f) pane.Slide = false;
            }
            if (!pane.Positioned || up != pane.OnLeft || shown != pane.Reveal)
            {
                pane.WindowStyle.left = 0f;
                pane.WindowStyle.top = up ? -shown : pane.CardHeight;
                pane.WindowStyle.height = shown;
                pane.PaperStyle.left = 0f;
                pane.PaperStyle.top = up ? 0f : shown - pane.Height;
                pane.Positioned = true;
                pane.OnLeft = up;   // OnLeft now means 'above the card'
                pane.Reveal = shown;
            }
            if (pane.Showing) return;
            pane.Showing = true;
            pane.WindowStyle.display = DisplayStyle.Flex;
        }
    }
}
