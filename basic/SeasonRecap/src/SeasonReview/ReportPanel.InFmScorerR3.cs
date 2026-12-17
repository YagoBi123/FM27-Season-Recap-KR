using System;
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
                bool target = g?.OnTarget is >= 0 and <= 200 && (!tries.HasValue || g.OnTarget <= tries);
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
            float lead = Mathf.Clamp((v.CompetitionEm * 17 + R3Em(v.Minute.text) * 22 + 30) * k, 91 * k, 205 * x);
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
            v.Home.style.whiteSpace = v.Away.style.whiteSpace = v.Comp.style.whiteSpace =
                new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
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
    }
}
