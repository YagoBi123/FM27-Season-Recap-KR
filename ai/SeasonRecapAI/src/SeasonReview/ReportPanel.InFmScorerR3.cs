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
        private static float R3Header(ScorerFjView v) => v.Height * (v.Style == "c" ? 48f : 46f) / Mathf.Max(1f, v.BaseH);

        private void UpdateR3Size(ScorerFjView v, bool force = false)
        {
            if (v.Mode == null) return;
            bool desk = v.Style == "b", night = v.Style == "c";
            // The name wins extra width before any reduction to the text floor.
            float extra = Mathf.Max(0f, Mathf.Max((v.DomEm + v.MinuteEm) * 16 + 5, v.SideEm * 16) - 158);
            v.MiniW = (v.RankCount == 2 ? 480 : v.RankCount == 1 ? 420 : 372) + Mathf.Min(440f, extra > 0 ? Mathf.Max(148f, extra) : 0f);
            float w = v.Compact ? v.MiniW : v.LargeW;
            float h = v.Compact ? ScorerCompactH : v.LargeH;
            if (!v.Compact)
            {
                // Name first: never paint the unbound numbers of an earlier incident.
                if (!R3HasLower(v)) h -= desk ? 99 : night ? 112 : 119;
                if (desk && !v.SeasonVisible) h -= 54;
                if (v.ChipCount == 0) h -= desk ? 36 : 42;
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
            v.Mode.style.width = (v.Compact ? 42 : 74) * k;
            v.Mode.style.height = (v.Compact ? 36 : 30) * k;
            v.Mode.style.fontSize = Mathf.Max(floor, 16 * k);
            if (v.Compact)
            {
                v.SmallPhoto.style.width = 66 * k;
                float rankW = Mathf.Max(71 * k, 4.4f * floor);
                v.SmallRanks.style.width = v.RankCount * rankW;
                float scoreW = (v.SmallScore.text?.Length > 3 ? 72 : 52) * k;
                v.SmallScore.style.width = scoreW;
                float nameW = width - (66 + 53 + 12) * k - scoreW - v.RankCount * rankW;
                R3FitText(v.SmallName, 20 * k, floor, nameW - v.MinuteEm * Mathf.Max(16 * k, floor), v.DomEm);
                R3FitText(v.SmallAssist, 16 * k, floor, nameW, v.SideEm);
            }
            else LayoutR3Card(v, width, height, x, y, k, floor, head);
            SetScorerFold(ScorerFolded);
        }


        private static void LayoutR3Card(ScorerFjView v, float w, float h, float x, float y, float k, float floor, float head)
        {
            bool desk = v.Style == "b", night = v.Style == "c";
            bool lower = R3HasLower(v);
            float strip = v.ChipCount > 0 ? (desk ? 36 : 42) * y : 0;
            float middle = h - head - strip;
            float plotHeight = !lower ? 0 : night ? middle : (desk ? 99 : 119) * y;
            float metrics = !v.SeasonVisible ? 0 : desk ? 54 * y : night ? 111 * y : 324 * x;
            float left = night && lower ? (v.SeasonVisible ? 341 : 307) * x : w;
            float contentW = desk || night ? left : w - metrics;
            float contentH = night ? middle - metrics : middle - plotHeight - (desk ? metrics : 0);
            if (night && !lower && v.SeasonVisible) { contentW = w - 324 * x; contentH = middle; }
            R3CardRect(v.Header, 0, 0, w, head);

            // The old fixed score thirds could clip the last word of either club.
            // Reserve room for time and crests, then proportion the two name columns.
            float lead = Mathf.Clamp((v.CompetitionEm * 17 + R3Em(v.Minute.text) * 22 + 30) * k, 91 * k, 205 * x);
            v.Tab.style.width = lead;
            float available = w - lead - (91 + 42 + 24 + 95) * k;
            float weight = Mathf.Max(1f, v.HomeEm + v.AwayEm);
            float homePart = Mathf.Clamp(v.HomeEm / weight, .31f, .69f);
            float homeW = homePart * available, awayW = available - homeW;
            v.Home.style.flexGrow = homePart; v.Away.style.flexGrow = 1f - homePart;
            R3FitText(v.Home, 19 * k, floor, homeW, v.HomeEm);
            R3FitText(v.Away, 19 * k, floor, awayW, v.AwayEm);
            v.Home.style.whiteSpace = v.Away.style.whiteSpace = v.Comp.style.whiteSpace =
                new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
            v.Shirt.style.height = 28 * k;

            R3CardRect(v.Body, 0, head, contentW, contentH);
            float portrait = (desk ? 119 : night ? 113 : 131) * k;
            v.Portrait.style.width = portrait;
            v.PhotoBox.style.marginRight = 7 * k;
            float extra = desk && v.HasSeasonCount ? 128 * k : 0;
            if (desk)
            {
                v.BigTotal.style.width = extra;
                R3FitText(v.TotalNumber, 50 * k, floor, extra - 4.7f * Mathf.Max(18 * k, floor), R3Em(v.TotalNumber.text));
            }
            float bio = contentW - portrait - extra - 12 * v.K;
            bool two = v.AssistEm * floor > (night ? contentW - 20 * k : bio);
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
            R3FitText(v.FullName, (night ? 26 : 31) * k, floor, inline ? bio - 239 * k : bio, v.NameEm);
            v.Summary.style.fontSize = Mathf.Max(floor, (night ? 16 : desk ? 17 : 18) * k);
            v.Hero.style.paddingTop = v.Hero.style.paddingBottom = 3 * k;
            if (night)
            {
                v.Hero.style.paddingBottom = assistH + 5 * k;
                v.Portrait.style.marginBottom = assistH + 3 * k;
                R3CardRect(v.Detail, 9 * k, contentH - assistH - 3 * k, contentW - 18 * k, assistH);
            }
            R3FitText(v.Detail, 17 * k, floor, night ? contentW - 20 * k : bio, v.AssistEm);

            if (desk) R3CardRect(v.Metrics, 0, head + contentH, w, metrics);
            else if (night && lower) R3CardRect(v.Metrics, 0, head + contentH, left, metrics);
            else R3CardRect(v.Metrics, contentW, head, w - contentW, contentH);
            if (desk)
            {
                v.Ranks.style.width = w * v.RankCount / Mathf.Max(1, v.StatCount + v.RankCount);
            }
            else
            {
                float rankH = (night ? 44 : 49) * y;
                v.Ranks.style.height = v.StatCount == 0 ? (night && lower ? metrics : contentH) : rankH;
                bool stack = v.RankCount == 2 && (night && lower ? left : w - contentW) < 18.6f * floor;
                for (int i = 0; i < 2; ++i)
                {
                    var rank = v.Places[i];
                    rank.Box.style.flexDirection = stack ? FlexDirection.Column : FlexDirection.Row;
                    rank.Value.style.marginLeft = stack ? 0 : 5 * k;
                    rank.Value.style.fontSize = Mathf.Max(floor, (stack ? 17f : 20f) * k);
                }
            }
            R3CardRect(v.Strip, 0, desk || night ? h - strip : head + contentH, w, strip);
            SetScorerDisplay(v.Strip, strip > 0);
            foreach (var chip in v.Chips) chip.style.height = 28 * k;

            SetScorerDisplay(v.Graphs, lower);
            if (!lower) return;
            float graphW = night ? w - left : w;
            R3CardRect(v.Graphs, night ? left : 0, night ? head : desk ? head + contentH + metrics : h - plotHeight, graphW, plotHeight);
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
                    v.Percentage.style.fontSize = Mathf.Max(floor, (vertical ? 26 : 17) * k);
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
