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
        private void FinishR3Panels(bool goals, bool games, bool shots, bool ratings)
        {
            var v = _fjView;
            v.PlotActive[0] = goals; v.PlotActive[1] = games;
            v.PlotActive[2] = shots; v.PlotActive[3] = ratings;
            v.Ready = true;
            UpdateR3Size(v);
        }

        // Reuse the six measured-fact cells, without creating a plot or replacing
        // the scorer with the assist provider. The league board is never incremented.
        private void BindOpponentTiles(FjCard card, bool retry = false)
        {
            var v = _fjView;
            v.PendingOpponent = null;
            FjGraphs g;
            try { g = LiveHub.OpponentFacts(card, card.Graphs?.Goals); }
            catch (Exception) { g = card.Graphs; }
            if (retry && (g == card.Graphs || Filled(g) <= Filled(card.Graphs))) return;   // opp-retry-v1 (Fable): a late read never removes tiles
            static int Filled(FjGraphs x) => x == null ? 0 : (x.Shots != null ? 1 : 0) + (x.OnTarget != null ? 1 : 0) + (x.Xg != null ? 1 : 0) + (x.Rate != null ? 1 : 0);
            if (!retry && (g?.Shots == null || g.OnTarget == null || g.Xg == null || g.Rate == null))
                v.PendingOpponent = card with { Graphs = g };

            v.FactCount = 0;
            void Tile(string caption, string value, int ink = FjText)
            {
                var cell = v.Facts[v.FactCount++];
                cell.Cap.text = caption;
                cell.Value.text = value;
                cell.Value.style.color = new StyleColor(v.Palette.Ink(ink));
            }
            var me = FjPersonalRank(card, false);
            string totals = me == null ? "" : FjCount(me.V, "골");
            if (card.Rank?.OpponentAssists is int assists && assists >= 0)
                totals += (me == null ? "" : " · ") + FjCount(assists, "도움");
            if (totals.Length != 0) Tile(me == null ? "리그 도움" : card.Rank?.OpponentAssists is >= 0 ? "리그 골 · 도움" : "리그 득점", totals, FjGold);   // opp-ast-v1 (PC 12-20)
            if (me != null) Tile("득점 순위", FjPosition(me), FjGold);
            if (g?.Shots is int shots) Tile("오늘 슈팅", FjCount(shots, "회"));
            if (g?.OnTarget is int on) Tile("유효 슈팅", FjCount(on, "회"));
            if (g?.Xg is double xg) Tile("오늘 xG", FjDecimal(xg));
            if (g?.Rate is double rate) Tile("오늘 평점", FjDecimal(rate, "0.0"));
            for (int i = 0; i < v.Facts.Length; i++) SetScorerDisplay(v.Facts[i].Box, i < v.FactCount);
            v.OpponentTiles = v.FactCount > 0;
            SetScorerDisplay(v.TodayBox, v.OpponentTiles);
            string gap = FjLeaderGap(card, me);
            v.ChipCount = gap == null ? 0 : 1;
            v.Chips[0].text = gap ?? "";
            SetScorerDisplay(v.Chips[0], gap != null);
            UpdateR3Size(v);
        }

        private static bool R3HasLower(ScorerFjView v) => v.PlotCount > 0;
        private const float GoalPlotH = 140f, GoalTeamH = 34f;
        private static float R3HeaderH(string style) => style switch { "c" => 48f, "e" => 50f, "f" => 60f, _ => 46f };
        private static float R3Header(ScorerFjView v) => v.Height * R3HeaderH(v.Style) / Mathf.Max(1f, v.BaseH);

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
            if (!v.Compact && v.Pair?.Active == true)
            {
                bool fourLines = !string.IsNullOrEmpty(v.Pair.Assist.text) && !string.IsNullOrEmpty(v.Pair.Live.text);
                h = R3HeaderH(v.Style) + (v.FactCount > 3 ? 126 : fourLines ? 116 : 102)
                    + (R3HasLower(v) ? GoalPlotH : 0) + (v.TopWant > 0 ? GoalTeamH : 0) + (v.ChipCount > 0 ? R3StripH(v.Style) : 0);
            }
            else if (!v.Compact)
            {
                if (!R3HasLower(v)) h -= R3PlotH(v.Style);
                if (desk && !v.SeasonVisible) h -= 54;
                if (v.ChipCount == 0) h -= R3StripH(v.Style);
                if (v.OpponentTiles)
                    h = Mathf.Max(h, R3HeaderH(v.Style) + (v.FactCount == 6 ? 180 : 154) +
                        (v.ChipCount > 0 ? R3StripH(v.Style) : 0));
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


        // 9-p6. A late assist or leaderboard updates the existing identity. Neither
        // the league rank nor the presence of a second name selects a layout.
        private sealed class GoalPair
        {
            internal bool Active;
            internal VisualElement Box;
            internal Label Tag, Name, Assist, Live;
        }

        private GoalPair NewGoalPair(ScorerFjView v)
        {
            var box = new VisualElement { pickingMode = PickingMode.Ignore };
            box.style.position = Position.Absolute;
            box.style.backgroundColor = new StyleColor(v.Palette.Ink(FjPlate));
            Label Line(int token)
            {
                var line = GoalLabel("", v.FontFloor, v.Palette.Ink(token), true);
                line.style.position = Position.Absolute;
                line.style.unityTextAlign = TextAnchor.MiddleLeft;
                line.style.minWidth = line.style.minHeight = 0;
                line.style.overflow = Overflow.Hidden;
                line.style.whiteSpace = WhiteSpace.NoWrap;
                line.style.textOverflow = TextOverflow.Ellipsis;
                line.enableRichText = false;
                box.Add(line);
                return line;
            }
            var pair = new GoalPair { Box = box, Tag = Line(FjGold), Name = Line(FjText),
                Assist = Line(0x84def8), Live = Line(FjText) };
            pair.Tag.style.backgroundColor = new StyleColor(v.Palette.Ink(0x3f3022));
            pair.Tag.style.unityTextAlign = TextAnchor.MiddleCenter;
            v.Main.Add(box);
            return pair;
        }

        // Only use the already published lineup for this exact score. Suppress
        // ambiguous surnames, stale counters and snapshots of a different club.
        private static LiveMatch.Man GoalPlayer(FjCard card, string name, int? goals)
        {
            var m = LiveMatch.MatchNow;
            var score = card.Score;
            bool home = score.Side == "h";
            if (m == null || m.done || m.replay == "1" || string.Equals(m.replay, "True", StringComparison.OrdinalIgnoreCase) ||
                m.mineHome != home || score.Home != m.home || score.Away != m.away ||
                Whole(m.hs) != score.Hs || Whole(m.@as) != score.As) return null;
            var players = home ? m.hMen : m.aMen;
            if (players == null) return null;
            LiveMatch.Man found = null;
            int best = 0;
            foreach (var p in players)
            {
                int quality = FjPersonMatch(p?.name, name);
                if (quality == 0 || quality < best) continue;
                found = quality > best ? p : null;
                best = quality;
            }
            return found?.goals > 0 && (!goals.HasValue || found.goals == goals) &&
                found.goals <= (home ? score.Hs : score.As) ? found : null;
        }

        private static PlayerSeason GoalSeason(string team, string name)
        {
            var data = LiveHub.LastSeasonData;
            if (data == null || string.IsNullOrWhiteSpace(team) ||
                (!string.Equals(team, data.Club, StringComparison.OrdinalIgnoreCase) &&
                 !string.Equals(team, data.ClubLongName, StringComparison.OrdinalIgnoreCase))) return null;
            var m = LiveMatch.MatchNow;
            if (m != null && DateTime.TryParseExact(m.date, "yyyy-MM-dd", CultureInfo.InvariantCulture,
                DateTimeStyles.None, out var date) && (data.Date > date || data.Matches.Exists(r => r.Date >= date))) return null;
            PlayerSeason found = null;
            foreach (var list in new[] { data.Players, data.YouthPlayers })
            {
                if (list == null) continue;
                foreach (var p in list)
                {
                    if (p == null || p.LoanedOut || !string.Equals(p.Name?.Trim(), name, StringComparison.OrdinalIgnoreCase)) continue;
                    if (found != null) return null;
                    found = p;
                }
            }
            return found;
        }

        private string GoalSituation(FjCard card, bool reversal = false)
        {
            if (_scorerTheirs && _scorerOwnGoal) return "자책골";
            var s = card.Score;
            int us = s.Side == "a" ? s.As : s.Hs, them = s.Side == "a" ? s.Hs : s.As;
            if (us <= 0 || them < 0) return "";
            if (us == 1 && them == 0) return "선제골";
            if (us == them) return "동점골";
            if (us == them + 1)
                return reversal || card.Tags?.Exists(t => t?.T == "역전골") == true ? "역전골" : "앞서가는 골";
            if (us < them) return "만회골";
            string minute = (s.Min ?? "").TrimEnd('′', '\'').Split('+')[0];
            return us - them >= 3 || (int.TryParse(minute, out var n) && n >= 75) ||
                card.Tags?.Exists(t => t?.T == "쐐기골") == true ? "쐐기골" : "달아나는 골";
        }

        private void BindGoalPair(FjCard card, FjData source, bool season, FjRankRow goal, FjRankRow assist,
            string helper, int? seasonGoals, int? apps, int? today, PlayerSeason pre)
        {
            var v = _fjView;
            var pair = v.Pair ??= NewGoalPair(v);
            pair.Active = true;
            v.Highlight = pair.Tag.style;
            pair.Tag.style.color = new StyleColor(v.Palette.Ink(FjGold));
            string scorer = (FjPlain(card.Who.First) + " " + FjPlain(card.Who.Last)).Trim();
            if (string.Equals(scorer, _scorerActiveName, StringComparison.OrdinalIgnoreCase)) scorer = _scorerActiveName;
            pair.Name.text = scorer;
            string kind = IsAllowedGoalKind(source?.Kind, out var verified) ? verified : _scorerGoalPen && !_scorerTheirs && !_scorerPreviewMode ? "PK" : "";
            bool reversal = false;
            if (!_scorerPreviewMode && !_scorerOwnGoal &&
                (kind.Length == 0 || card.Score.Hs > 0 && card.Score.As > 0 && Math.Abs(card.Score.Hs - card.Score.As) == 1))
            {
                var evidence = FjMoments.GoalEvidence(card, scorer);
                if (kind.Length == 0) kind = evidence.Kind ?? "";
                reversal = evidence.Reversal;
            }
            string tag = GoalSituation(card, reversal);
            if (kind.Length > 0) tag = tag.Length > 0 ? tag + " · " + kind : kind;
            pair.Tag.text = (_scorerTheirs && !_scorerOwnGoal ? "상대 " : "") + (tag.Length > 0 ? tag : "득점") +
                (string.IsNullOrEmpty(v.MomentNo) ? "" : "  #" + v.MomentNo);
            pair.Assist.text = "";
            if (helper.Length > 0)
            {
                string number = _scorerPreviewMode ? null : ScorerShirt(helper, _scorerTheirs);
                string note = !string.IsNullOrEmpty(_scorerMoment?.AssistTag) ? FjPlain(_scorerMoment.AssistTag) :
                    assist != null ? (assist.Lb == 1 ? "모든 대회 " : FjCup(card) ? "대회 " : "리그 ") +
                        FjCount(assist.V, "도움 ") + FjPosition(assist) : FjAssistText(card.Ast, season).TrimStart(' ', '·');
                pair.Assist.text = "도움 " + (number == null ? "" : "#" + number + " ") + helper +
                    (note.Length > 0 ? " · " + note : "");
            }
            var parts = new List<string>(3);
            if (today > 0) parts.Add("오늘 " + FjCount(today, "골"));
            v.SeasonGoals = null;
            if (_scorerTheirs)
            {
                pair.Live.text = string.Join(" · ", parts);
                return;
            }
            var live = _scorerPreviewMode ? null : GoalPlayer(card, scorer, today);
            int? scored = today ?? live?.goals;
            int teamGoals = card.Score.Side == "h" ? card.Score.Hs : card.Score.As;
            if (!today.HasValue && scored > 0) parts.Add("오늘 " + FjCount(scored, "골"));
            double? rating = card.Graphs?.Rate ?? source?.Tdy?.R ?? live?.rating;
            double? xg = FjShotXg(card, source) ?? live?.xg;
            if (rating is > 0 and <= 10) parts.Add("평점 " + FjDecimal(rating.Value, "0.0"));
            if (xg is >= .005 and <= 200) parts.Add("xG " + FjDecimal(xg.Value));
            pair.Live.text = string.Join(" · ", parts);

            v.FactCount = 0;
            void Fact(string caption, string value, int ink = FjText)
            {
                if (v.FactCount >= v.Facts.Length || string.IsNullOrWhiteSpace(value) || value == "—") return;
                var cell = v.Facts[v.FactCount++];
                cell.Cap.text = caption;
                cell.Value.text = value;
                cell.Value.style.color = new StyleColor(v.Palette.Ink(ink));
            }
            if (season)
            {
                if (!seasonGoals.HasValue && pre?.ScorerGoals >= 0) seasonGoals = pre.ScorerGoals + scored;
                if (seasonGoals > 0 && !(seasonGoals < scored))
                {
                    Fact("모든 대회", FjCount(seasonGoals, "골"), FjGold);
                    v.SeasonGoals = v.Facts[0].Value;
                }
                if (apps > 0) Fact("시즌 출전", FjCount(apps, "경기"));
                if (pre?.ScorerAssists is int a && a >= 0)
                {
                    bool known = live?.assists >= 0 && live.assists <= teamGoals - scored;
                    Fact(known ? "시즌 도움" : "경기 전 도움", FjCount(known ? a + live.assists : a, "도움"));
                }
                if (pre?.AverageRating is > 0 and <= 10 && pre.Appearances > 0)
                    Fact("시즌 평균", FjDecimal(pre.AverageRating));
                // Car.G includes today. VsOpp excludes today. Never add today's goal twice.
                if (source?.Car?.G is > 0 && seasonGoals > 0 && source.Car.G >= seasonGoals)
                    Fact("구단 통산", FjCount(source.Car.G, "골"));
                if (source?.VsOpp is >= 0 and <= 65535 && scored > 0 && !(source.VsOpp + scored > source.Car?.G))
                    Fact("상대 누적", FjCount(source.VsOpp + scored, "골"));
                if (goal != null && !(goal.V > seasonGoals))
                    Fact(goal.Lb == 1 ? "시즌 순위" : FjCup(card) ? "대회 득점" : "리그 득점", FjPosition(goal));
            }
            int? shots = FjShotCount(card, source, scored) ?? live?.shots;
            if (shots is > 0 and <= 200 && !(shots < scored)) Fact("오늘 슈팅", FjCount(shots, "회"));
            int? on = card.Graphs?.OnTarget ?? live?.onTarget;
            if (on is > 0 and <= 200 && !(on > shots) && !(on < scored)) Fact("유효 슈팅", FjCount(on, "회"));
            var g = card.Graphs;
            int? passes = g?.Passes ?? live?.passes, passed = g?.Passes != null ? g.PassesOk : live?.passesOk;
            if (passes is > 0 and <= 999 && passed >= 0 && passed <= passes)
                Fact("패스 성공", FjNum(passed.Value) + "/" + FjNum(passes.Value));
            int? key = g?.KeyPasses ?? live?.keyPasses;
            if (key is >= 0 and <= 999) Fact("키패스", FjCount(key, "회"));
            if (g?.Touches is >= 0 and <= 999) Fact("터치", FjCount(g.Touches, "회"));
            // On a sparse frame, move the same confirmed total beside the season count.
            if (v.FactCount < 2 && scored > 0 && parts.Count > 0)
            {
                Fact("오늘 득점", FjCount(scored, "골"));
                parts.RemoveAt(0);
                pair.Live.text = string.Join(" · ", parts);
            }
            for (int i = 0; i < v.Facts.Length; i++) SetScorerDisplay(v.Facts[i].Box, i < v.FactCount);
            SetScorerDisplay(v.TodayBox, v.FactCount > 0);
        }

        private static void LayoutGoalPair(ScorerFjView v, float w, float head, float rowH, float k, float floor)
        {
            var pair = v.Pair;
            float photoW = Mathf.Min(112 * k, rowH);
            R3CardRect(v.Body, 0, head, photoW, rowH);
            v.Portrait.style.width = photoW;
            v.Portrait.style.marginBottom = v.PhotoBox.style.marginRight = 0;
            v.PhotoBox.style.width = v.PhotoBox.style.height = photoW - 10 * k;

            // Leave no reserved column or row for an unknown statistic or assist.
            int count = v.FactCount;
            float gridW = count == 0 ? 0 : count == 1 ? w * .19f : count == 2 ? w * .34f : w * .49f;
            float textW = w - photoW - gridW, pad = 9 * k, room = textW - 2 * pad;
            R3CardRect(pair.Box, photoW, head, textW, rowH);
            bool assisted = !string.IsNullOrEmpty(pair.Assist.text);
            bool live = !string.IsNullOrEmpty(pair.Live.text);
            float total = 26 + 35 + (assisted ? 24 : 0) + (live ? 24 : 0);
            float unit = Mathf.Min(k, (rowH - 6 * k) / total), top = (rowH - total * unit) / 2;
            void Place(Label line, float size, float height, bool badge = false)
            {
                bool on = !string.IsNullOrEmpty(line.text);
                SetScorerDisplay(line, on);
                if (!on) return;
                float em = R3Em(line.text), font = Mathf.Max(floor, size * k);
                float width = badge ? Mathf.Min(room, em * font + 16 * k) : room;
                R3CardRect(line, pad, top, width, height * unit);
                R3FitText(line, font, floor, width - 3 * k, em);
                top += height * unit;
            }
            Place(pair.Tag, 16, 26, true);
            Place(pair.Name, 25, 35);
            Place(pair.Assist, 16, 24);
            Place(pair.Live, 16, 24);
            if (count == 0) return;
            int rows = count > 3 ? 2 : 1;
            int first = (count + rows - 1) / rows;
            float inner = gridW - 12 * v.K, rh = rowH / rows;
            R3CardRect(v.TodayBox, w - gridW, head, gridW, rowH);
            for (int i = 0; i < count; ++i)
            {
                var cell = v.Facts[i];
                int row = i / first, col = i % first;
                float cw = inner / (row == 0 ? first : count - first);
                R3CardRect(cell.Box, col * cw, row * rh, cw, rh);
                cell.Box.style.borderLeftWidth = col == 0 ? 0 : k;
                cell.Box.style.borderTopWidth = row == 0 ? 0 : k;
                cell.Box.style.borderTopColor = new StyleColor(v.Palette.Ink(FjLine));
                R3FitText(cell.Cap, 16 * k, floor, cw - 6 * k, R3Em(cell.Cap.text));
                R3FitText(cell.Value, 21 * k, floor, cw - 6 * k, R3Em(cell.Value.text));
            }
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
            if (v.OpponentTiles) contentW = w * (v.FactCount == 1 ? .68f : .50f);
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

            if (v.Pair != null)
            {
                bool paired = v.Pair.Active;
                SetScorerDisplay(v.Pair.Box, paired);
                SetScorerDisplay(v.TopList, paired && v.TopWant > 0);
                SetScorerDisplay(v.Metrics, !paired && v.SeasonVisible);
                SetScorerDisplay(v.BigTotal, !paired && v.HasSeasonCount);
                SetScorerDisplay(v.Hero, !paired);
                SetScorerDisplay(v.Detail, !paired);
                if (paired)
                {
                    float chart = lower ? GoalPlotH * y : 0;
                    float teamH = v.TopWant > 0 ? GoalTeamH * y : 0;
                    LayoutGoalPair(v, w, head, middle - chart - teamH, k, floor * (13f / 12f));
                    if (teamH > 0) R3CardRect(v.TopList, 0, h - strip - teamH, w, teamH);
                    R3CardRect(v.Strip, 0, h - strip, w, strip);
                    foreach (var chip in v.Chips) chip.style.height = 28 * k;
                    SetScorerDisplay(v.Strip, strip > 0);
                    SetScorerDisplay(v.Graphs, lower);
                    if (lower)
                    {
                        R3CardRect(v.Graphs, 0, h - strip - teamH - chart, w, chart);
                        LayoutR3Plots(v, w, chart, k, floor);
                    }
                    return;
                }
            }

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
            float gap = Mathf.Max(1f, k), pw = w / Mathf.Max(1, v.PlotCount);
            int index = 0;
            for (int i = 0; i < v.Panes.Length; ++i)
            {
                if (!v.PlotActive[i]) continue;
                var section = v.Panes[i];
                R3CardRect(section.Box, index++ * pw, 0, pw - gap, h - 2 * gap);
                section.Box.style.paddingLeft = section.Box.style.paddingRight = 8 * k;
                section.Box.style.paddingTop = section.Box.style.paddingBottom = 5 * k;
                // The title and value occupy separate rows, even after a narrow resize.
                float room = pw - 28 * k;
                SetScorerDisplay(section.Head, !string.IsNullOrEmpty(section.Head.text));
                section.Title.style.height = section.Head.style.height = Mathf.Max(floor * 1.35f, 23 * k);
                R3FitText(section.Title, 17 * k, floor, room, R3Em(section.Title.text));
                R3FitText(section.Head, 16 * k, floor, room, R3Em(section.Head.text));
                if (section == v.Attempts)
                {
                    float ring = Mathf.Min(68 * k, pw * .38f);
                    v.Ring.style.width = v.Ring.style.height = ring;
                    R3FitText(v.Percentage, 18 * k, floor, ring - 4 * k, R3Em(v.Percentage.text));
                    section.Canvas.style.justifyContent = Justify.Center;
                    v.ShotText.style.flexGrow = 0;
                    v.ShotText.style.flexBasis = new StyleLength(StyleKeyword.Auto);
                    float space = room - (!string.IsNullOrEmpty(section.Head.text) ? ring : 0);
                    R3FitText(v.ShotGoals, 24 * k, floor, space, R3Em(v.ShotGoals.text));
                    R3FitText(v.ShotXg, 16 * k, floor, space, R3Em(v.ShotXg.text));
                }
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
            internal bool Bound, Enabled, OnLeft, Showing, Positioned, Slide;
            internal bool? SevenAbove; // null means no room reserved for the race.
            internal float Width, Height, CardWidth, CardHeight, DividerWidth, Reveal = -1;   // race-below-v1: Height = the strip under the card
        }

        private sealed class RaceTable
        {
            internal VisualElement Box, Heading;
            internal Label Title, Note, Unit, Gap;
            internal readonly RaceSlot[] Rows = new RaceSlot[6];
            internal int Count;
            internal string FullTitle, SmallTitle, MarkedTitle;
            internal float TeamEm, ScoreEm, GapEm;
            internal Color Accent, Back, Text, Muted, OnAccent;
        }

        private sealed class RaceSlot
        {
            internal VisualElement Box;
            internal Label Rank, Player, Club, Score, Gap;
            internal string Short, Family, Initial, Place, Jump;
            internal float ShortEm, FamilyEm, InitialEm;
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
                t.Note = Cell(t.Heading);
                t.Note.text = "소속";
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
            if (pane.Enabled) DirtySeven();
            pane.SevenAbove = null;
            pane.Bound = pane.Enabled = pane.Positioned = pane.Slide = false;
            pane.Goals.Count = pane.Assists.Count = 0;
            pane.Reveal = -1;
            HideRaceWindow(pane);
        }

        private static string RacePlain(string value) =>
            FjPlain(value).Replace('\n', ' ').Replace('\r', ' ').Replace('\t', ' ');

        // race-fix-v1: a long club name keeps its first word ('레이턴'), else its first 3 letters, never '—'.
        private static string RaceClub(string club)
        {
            if (club is "" or "—" or "–" or "-" or "?" or "？") return "";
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
            t.MarkedTitle = null;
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
                r.Jump = "… " + row.Rank;
                r.Place = row.Skipped ? r.Jump : row.Rank;
                string club = RacePlain(row.Team);
                r.Club.text = RaceClub(club);
                r.Score.text = FjNum(row.Value);
                r.Gap.text = FjNum(row.Gap);
                t.ScoreEm = Mathf.Max(t.ScoreEm, RaceEm(r.Score.text) + .25f);
                t.GapEm = Mathf.Max(t.GapEm, RaceEm(r.Gap.text) + .25f);
                if (r.Club.text.Length > 0)
                    t.TeamEm = Mathf.Max(t.TeamEm, Mathf.Max(2.6f, RaceEm(r.Club.text) + .38f));
                // The positive event and an improvement in rank have separate evidence.
                if (row.Focus && row.PlusOne)
                    t.MarkedTitle = t.FullTitle + (row.Up > 0 ? "  +1  ▲" + FjNum(row.Up) : "  +1");
                r.Box.style.backgroundColor = new StyleColor(row.Focus ? t.Accent : t.Back);
                r.Player.style.color = new StyleColor(row.Focus ? t.OnAccent : t.Text);
                r.Rank.style.color = r.Club.style.color = r.Gap.style.color =
                    new StyleColor(row.Focus ? t.OnAccent : t.Muted);
                r.Score.style.color = new StyleColor(row.Focus ? t.OnAccent : t.Accent);
            }
        }

        private void BindScorerRace(FjCard card, bool native, bool season, bool cup, FjLeagueRace opponentRace = null)
        {
            ClearScorerRace();
            var pane = _scorerSideRace;
            if (pane == null || !season || cup || _scorerPreviewMode || card?.Rank == null) return;
            try
            {
                if (InFmCfg.HasJson && !InFmCfg.GetBool("scorer", "race", true)) return;
                var source = _scorerTheirs ? opponentRace : LiveHub.ScorerLeagueRace(card, native);
                if (source == null) return;
                BindRaceTable(pane.Goals, source.G);
                BindRaceTable(pane.Assists, source.A);
                pane.Bound = pane.Goals.Count + pane.Assists.Count > 0;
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
            bool codes = t.TeamEm > 0 && club - name >= 4.55f * f;
            if (!codes) club = score;
            float room = (club - name) / f - .28f;
            if (room < 3.30f) return false;

            R3CardRect(t.Box, left, top, width, height);
            R3CardRect(t.Heading, 0, rule, width, head - 2 * rule);
            float titleW = club - 2 * pad;
            string caption = t.MarkedTitle != null && (RaceEm(t.MarkedTitle) + .28f) * f <= titleW ? t.MarkedTitle :
                (RaceEm(t.FullTitle) + .28f) * f <= titleW ? t.FullTitle : t.SmallTitle;
            if ((RaceEm(caption) + .18f) * f > titleW) return false;
            t.Title.text = caption;
            RaceLabelRect(t.Title, pad, titleW, head - 2 * rule, f);
            SetScorerDisplay(t.Note, codes);
            if (codes) RaceLabelRect(t.Note, club, score - club, head - 2 * rule, f);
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
            DirtySeven();
            if (pane == null || !pane.Bound) return;
            pane.SevenAbove = null;
            pane.Enabled = pane.Positioned = false;
            if (!v.Ready || folded || v.Compact || v.Width <= 0 || v.Height <= 0 || !ShowScorerSeason())
            {
                HideRaceWindow(pane);
                return;
            }
            // race-below-v1 (jacob 12-19 "오른쪽 말고 밑으로 · 둘이 가로로"): the strip sits under the card at the card's width,
            // 득점왕 left and 도움 right (one table alone takes the full width); head + up to 5 rows.
            bool both = pane.Goals.Count > 0 && pane.Assists.Count > 0;
            float tableW = both ? .5f * v.Width : v.Width;
            float rule = Mathf.Max(v.LayoutFloor / 14f, .8f * v.LayoutK);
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
            if (_sevenId != null && !_sevenLayoutFailed && !_mvScorer.Placing)
            {
                if (!pane.SevenAbove.HasValue) { HideRaceWindow(pane); return; }
                up = pane.SevenAbove.Value;
            }
            if (up ? card.yMin - root.yMin < span : root.yMax - card.yMax < span)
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
