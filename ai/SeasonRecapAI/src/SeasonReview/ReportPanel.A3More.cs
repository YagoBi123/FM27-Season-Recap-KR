using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // recap-a3-more-v1 (jacob 12-22 "페이지마다 정보들이 너무 부족해" → picked the v2 mockup):
    // one team-colour hero band per chapter (crest or face, chapter tag, one sentence, the six tiles)
    // and small graphics built only from values the save really gives. Nothing here guesses a
    // missing value: a card without data is simply not drawn.
    internal static class A3Story
    {
        internal static readonly string[] Chapters =
            { "지금까지", "순위·대회", "선수 기록", "이적·재정", "수상·기록", "팬·구단·신문", "다음 일정" };

        // Opponent tier by the current table: top third, middle, bottom third.
        internal static int Tier(int position, int teams)
        {
            if (position <= 0 || teams < 3) return -1;
            int third = (int)Math.Ceiling(teams / 3.0);
            return position <= third ? 0 : position <= 2 * third ? 1 : 2;
        }

        internal static string TierName(int tier, int teams)
        {
            int third = (int)Math.Ceiling(teams / 3.0);
            return tier switch
            {
                0 => "1~" + third + "위",
                1 => (third + 1) + "~" + 2 * third + "위",
                _ => (2 * third + 1) + "~" + teams + "위"
            };
        }

        internal static int AgeBand(int age) => age <= 0 ? -1 : age <= 21 ? 0 : age <= 25 ? 1 : age <= 29 ? 2 : 3;
        internal static readonly string[] AgeNames = { "21세 이하", "22~25세", "26~29세", "30세 이상" };
        internal static readonly string[] LineNames = { "골키퍼", "수비", "수비형 미드", "미드필더", "공격형 미드", "공격수" };
    }

    internal sealed partial class ReportPanel
    {
        private sealed class A3HeroText
        {
            internal int Chapter;
            internal string Headline, Sub;
            /// <summary>The record room's band: its own tag in place of the chapter, and the club of that season.</summary>
            internal string Tag, Club;
            internal PlayerSeason Face;
        }

        // Set by A3Draw for one chapter; the first stat strip of that chapter becomes the band.
        private A3HeroText _a3Hero;
        private int _a3StripAcross;

        private static readonly Color A3Ink = new Color(.05f, .08f, .13f);
        private static readonly Color A3Gold = new Color(1f, .81f, .40f);
        private static readonly Color A3Loss = new Color(.86f, .40f, .37f);
        private static readonly Color A3Win = new Color(.50f, .78f, .63f);

        private Color A3BandColor()
        {
            var art = _model?.Artwork;
            var band = Color.Lerp(A3Ink, TitleBg, .2f);
            if (art != null)
            {
                var (red, green, blue) = art.ClubColor;
                band = Color.Lerp(A3Ink, new Color(red / 255f, green / 255f, blue / 255f), .55f);
            }
            // White text must stay readable on a white or yellow club colour.
            for (int i = 0; i < 4 && band.grayscale > .30f; i++) band = Color.Lerp(band, A3Ink, .35f);
            return band;
        }

        private void A3Hero(VisualElement host, A3HeroText text, Action<VisualElement> last,
            (string Label, string Value, string Hint)[] tiles)
        {
            bool side = RxWidth >= 1480f;
            var hero = RxLine(host, 0f, host.childCount == 0 ? 0f : RxGap);
            var s = hero.style;
            s.alignItems = new StyleEnum<Align>(Align.Center);
            s.minHeight = new StyleLength(RxUnit(96f));
            bool ours = text.Club == null || text.Club == Rx.Data.Club;
            // recap-look-v1: the picked look draws its own band (cream on deep green, or black on white) instead of the club colour.
            bool look = _a3Paint != 0, clean = _a3Paint == 2;
            s.backgroundColor = new StyleColor(look ? (clean ? BoxBg : TileBg) : ours ? A3BandColor() : Color.Lerp(A3Ink, TitleBg, .2f));
            if (clean)
            {
                s.borderLeftWidth = s.borderRightWidth = s.borderBottomWidth = new StyleFloat(RxUnit(1f));
                s.borderLeftColor = s.borderRightColor = s.borderBottomColor = new StyleColor(CardBorder);
            }
            s.borderTopWidth = new StyleFloat(RxUnit(clean ? 3f : 2f));
            s.borderTopColor = new StyleColor(look ? SeasonGold : A3Gold);
            s.borderTopLeftRadius = s.borderTopRightRadius = s.borderBottomLeftRadius =
                s.borderBottomRightRadius = new StyleLength(RxUnit(_rxGraphics ? 9f : 3f));
            Pad(hero, RxUnit(A3Pad), RxUnit(6f));

            var mark = RxLine(hero, 84f);
            RxFixed(mark, 84f);
            mark.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            var art = _model?.Artwork;
            if (text.Face != null) A3PlayerFace(mark, text.Face, 78f);
            else if (ours && art?.Crest != null && Picture(art.Crest, RxUnit(76f), RxUnit(76f)) is { } crest) mark.Add(crest);
            else A3Badge(mark, text.Club ?? Rx.Data.Club, 64f);

            var words = RxStack(hero, side ? 1.35f : 1f, 12f);
            var tagLine = RxLine(words, 24f);
            var tag = RxLabel(tagLine, text.Tag ?? text.Chapter + "/7  " + A3Story.Chapters[Math.Clamp(text.Chapter - 1, 0, 6)],
                14f, clean ? Color.white : A3Ink, true, 0f);
            tag.style.backgroundColor = new StyleColor(look ? SeasonGold : A3Gold);
            Pad(tag, RxUnit(8f), 0f);
            float size = text.Headline.Length > 30 ? 24f : text.Headline.Length > 22 ? 27f : 30f;
            // recap-a3-fit2: lines grow when the sentence wraps instead of cutting it with '…'.
            var head = RxLabel(RxLine(words, 0f), text.Headline, size, look ? TextColor : Color.white, true);
            head.style.minHeight = new StyleLength(RxUnit(size + 14f));
            if (_wrap) head.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
            if (A3Layout.Known(text.Sub))
            {
                var sub = RxLabel(RxLine(words, 0f), text.Sub, 14f, look ? DimColor : new Color(.80f, .86f, .94f));
                sub.style.minHeight = new StyleLength(RxUnit(22f));
                if (_wrap) sub.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
            }
            if (side)
            {
                var right = RxStack(hero, 2f, 12f);
                _a3StripAcross = 6;
                A3StatStrip(right, last, tiles);
            }
            else A3StatStrip(host, last, tiles);
        }

        private A3HeroText A3Headline(int index)
        {
            try
            {
                return index switch
                {
                    0 => A3HeadHome(),
                    1 => A3HeadLeague(),
                    2 => A3HeadPlayers(),
                    3 => A3HeadMarket(),
                    4 => A3HeadRecords(),
                    5 => A3HeadClub(),
                    6 => A3HeadNext(),
                    _ => null
                };
            }
            catch (Exception) { return null; }
        }

        private A3HeroText A3Head(int chapter, string headline, string sub, PlayerSeason face = null) =>
            A3Layout.Known(headline) ? new A3HeroText { Chapter = chapter, Headline = headline, Sub = sub, Face = face } : null;

        private static string A3Join(params string[] parts) =>
            string.Join("  ·  ", parts.Where(A3Layout.Known));

        private A3HeroText A3HeadHome()
        {
            var v = Rx.Cover;
            var d = Rx.Data;
            if (!(v.Position > 0)) return null;
            int pos = v.Position.Value;
            // recap-a3-fit3 (PC check faa9c578: '달리고 있어요' after the last game): the league is over when the
            // season is, even before the final recap opens.
            bool over = v.Final || d.SeasonComplete || A3LeagueOver;   // v13
            string headline;
            if (d.MediaPrediction is int media && media > 0)
                headline = media == pos ? $"언론 예상 그대로 {pos}위" :
                    $"언론은 {media}위라 했는데 {pos}위" + (over ? "로 끝냈어요" : "를 달리고 있어요");
            else headline = over ? $"{pos}위로 시즌을 끝냈어요" : $"지금 {pos}위를 달리고 있어요";
            var race = new A3Race(Rx);
            string recent = null;
            var games = Rx.Flow.Matches;
            if (games.Length >= 5)
            {
                var last = games.TakeLast(5).ToArray();
                int w = last.Count(m => m.Outcome == 'W'), dr = last.Count(m => m.Outcome == 'D');
                recent = "최근 5경기 " + RxFlowRecord(w, dr, 5 - w - dr);
            }
            var goal = d.Unavailable.Contains("objectives") ? null :
                d.Objectives.FirstOrDefault(o => o != null && A3Layout.Known(o.Name) && o.Competition == d.Division);
            string gap = race.Peer != null ? race.Target.Name + " " + race.Gap : null;
            return A3Head(1, headline, A3Join(gap, recent,
                race.Left is int left ? left + "경기 남음" : null, goal != null ? "이사회 목표 " + goal.Name : null));
        }

        private A3HeroText A3HeadLeague()
        {
            var rounds = Rx.Flow.Rounds.Where(r => r.Position is > 0).ToArray();
            var v = Rx.Cover;
            string venues = v.Home?.Played > 0 && v.Away?.Played > 0
                ? "홈 경기당 " + RxFlowRate((double)v.Home.Points / v.Home.Played) + "점, 원정 " +
                  RxFlowRate((double)v.Away.Points / v.Away.Played) + "점" : null;
            if (rounds.Length >= 2)
            {
                int best = rounds.Min(r => r.Position.Value), worst = rounds.Max(r => r.Position.Value);
                return A3Head(2, $"가장 높이 {best}위, 가장 낮게 {worst}위",
                    A3Join(v.Position > 0 ? (v.Final || Rx.Data.SeasonComplete || A3LeagueOver ? "최종 " : "지금 ") + v.Position + "위" : null, venues));
            }
            return v.Position > 0 ? A3Head(2, $"{v.Position}위 · 승점 {v.Points}", venues) : null;
        }

        private A3HeroText A3HeadPlayers()
        {
            var lead = A3Scoring();
            if (lead == null) return null;
            var scorer = lead.Scorers.FirstOrDefault();
            var helper = lead.Helpers.FirstOrDefault();
            var rated = Rx.Players.Rows.Where(p => p.Appearances >= 5 && p.AverageRating is > 0 and <= 10 &&
                    A3Layout.Known(p.Name) && !A3Layout.Known(p.YouthTeam))
                .OrderByDescending(p => Math.Round(p.AverageRating, 2)).ThenByDescending(p => p.Appearances).FirstOrDefault();   // equal as shown: who played more, as in the app
            if (scorer == null && helper == null) return null;
            string headline = scorer != null ? $"득점 1위 {scorer.Name} {scorer.Goals}골" : $"도움 1위 {helper.Name} {helper.Assists}개";
            string sub = A3Join(scorer != null && helper != null ? $"도움 1위 {helper.Name} {helper.Assists}개" : null,
                rated != null ? $"평점 1위 {rated.Name} {A3PlayerRate(rated.AverageRating)} (5경기 이상)" : null);
            return A3Head(3, headline, sub, scorer ?? helper);
        }

        private A3HeroText A3HeadMarket()
        {
            var d = Rx.Data;
            if (d.Unavailable.Contains("transfers")) return null;
            var big = d.Arrivals.Where(t => t != null && A3UsableName(t.Player) && !t.Loan &&
                    double.IsFinite(t.Fee) && t.Fee > 0).OrderByDescending(t => t.Fee).FirstOrDefault();
            string money = A3Join(d.FeesPaid > 0 ? "영입 " + A3Money(d.FeesPaid) : null,
                d.FeesReceived > 0 ? "방출 " + A3Money(d.FeesReceived) : null);
            if (big != null) return A3Head(4, $"가장 큰 영입 {big.Player}, {A3Money(big.Fee)}", money);
            if (d.NetSpend is double net && double.IsFinite(net))
                return A3Head(4, (net < 0 ? "순수입 " : "순지출 ") + A3Money(Math.Abs(net)), money);
            return null;
        }

        private A3HeroText A3HeadRecords()
        {
            var squad = Rx.Players.Rows.Where(p => A3UsableName(p.Name)).ToArray();
            var awards = A3PlayerAwards(squad);
            var record = Rx.Records;
            string runs = A3Join(record.Unbeaten?.Count > 0 ? "최장 무패 " + record.Unbeaten.Count + "경기" : null,
                record.WinsRun?.Count > 0 ? "최장 연승 " + record.WinsRun.Count + "경기" : null);
            if (awards.Count > 0)
            {
                var top = awards.OrderByDescending(a => a.Value).ThenBy(a => a.Key, StringComparer.Ordinal).First();
                var face = squad.FirstOrDefault(p => string.Equals(p.Name.Trim(), top.Key, StringComparison.OrdinalIgnoreCase));
                var next = awards.Where(a => a.Key != top.Key).OrderByDescending(a => a.Value).Take(2)
                    .Select(a => a.Key + " " + a.Value + "번");
                return A3Head(5, $"경기 최우수 선수 {top.Value}번, {top.Key}", A3Join(string.Join(", ", next), runs), face);
            }
            return A3Layout.Known(runs) ? A3Head(5, runs, null) : null;
        }

        private A3HeroText A3HeadClub()
        {
            var d = Rx.Data;
            var gates = A3OfficialMatches().Where(g => g.Home && g.Attendance > 0).ToArray();
            double? average = gates.Length > 0 ? gates.Average(g => g.Attendance.Value) :
                d.HomeCrowd > 0 ? d.HomeCrowd : null;
            string board = A3Layout.Known(d.Board?.Overall) && d.Board.Overall.Length <= 14 ? "이사회 " + d.Board.Overall : null;
            string fans = A3Layout.Known(d.Supporters?.Overall) && d.Supporters.Overall.Length <= 14 ? "팬 " + d.Supporters.Overall : null;
            if (average is double avg)
            {
                string fill = d.StadiumCapacity > 0 ? $"좌석 {Math.Min(100, avg * 100 / d.StadiumCapacity.Value):0}% 채움" : null;
                return A3Head(6, $"평균 홈 관중 {avg:N0}명", A3Join(fill, board, fans));
            }
            return board != null ? A3Head(6, board, fans) : null;
        }

        private A3HeroText A3HeadNext()
        {
            var d = Rx.Data;
            if (d.SeasonComplete) return A3Head(7, "다음 시즌 준비", "계약·예산·친선 경기");
            var race = new A3Race(Rx);
            var first = race.Remaining.FirstOrDefault();
            if (first == null) return null;
            string when = null;
            if (first.Date is DateTime date && d.Date is DateTime today)
            {
                int days = (date.Date - today.Date).Days;
                if (days >= 0) when = days == 0 ? "오늘" : "D-" + days;
            }
            string headline = "다음 상대 " + first.Opponent + (when != null ? ", " + when : "");
            return A3Head(7, headline,
                A3Join(race.Left is int left ? "남은 리그 " + left + "경기" : null, race.Split));
        }

        // ---- small graphics ------------------------------------------------------------------------

        // Goals for (up) and against (down) under the result chips of the recent-games card.
        private void A3GoalBars(VisualElement card, MatchResult[] games)
        {
            if (games.Length < 3) return;
            int top = Math.Max(1, games.Max(g => Math.Max(g.GoalsFor, g.GoalsAgainst)));
            float unit = 26f / Math.Min(top, 5);
            var band = RxLine(card, 0f, 4f);
            foreach (var g in games)
            {
                var col = RxStack(band, 1f, band.childCount > 0 ? 3f : 0f);
                col.style.alignItems = new StyleEnum<Align>(Align.Center);
                var up = new VisualElement { pickingMode = PickingMode.Ignore };
                up.style.height = new StyleLength(RxUnit(28f));
                up.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd);
                up.style.alignSelf = new StyleEnum<Align>(Align.Stretch);
                up.style.alignItems = new StyleEnum<Align>(Align.Center);
                var f = new VisualElement { pickingMode = PickingMode.Ignore };
                f.style.width = new StyleLength(Length.Percent(60f));
                f.style.height = new StyleLength(RxUnit(Math.Min(g.GoalsFor, 5) * unit));
                f.style.backgroundColor = new StyleColor(A3Win);
                up.Add(f);
                col.Add(up);
                var axis = new VisualElement { pickingMode = PickingMode.Ignore };
                axis.style.height = new StyleLength(RxUnit(1f));
                axis.style.alignSelf = new StyleEnum<Align>(Align.Stretch);
                axis.style.backgroundColor = new StyleColor(CardBorder);
                col.Add(axis);
                var down = new VisualElement { pickingMode = PickingMode.Ignore };
                down.style.height = new StyleLength(RxUnit(28f));
                down.style.alignSelf = new StyleEnum<Align>(Align.Stretch);
                down.style.alignItems = new StyleEnum<Align>(Align.Center);
                var a = new VisualElement { pickingMode = PickingMode.Ignore };
                a.style.width = new StyleLength(Length.Percent(60f));
                a.style.height = new StyleLength(RxUnit(Math.Min(g.GoalsAgainst, 5) * unit));
                a.style.backgroundColor = new StyleColor(A3Loss);
                down.Add(a);
                col.Add(down);
            }
            int gf = games.Sum(g => g.GoalsFor), ga = games.Sum(g => g.GoalsAgainst);
            var foot = RxLine(card, 24f);
            RxLabel(foot, $"득 {gf}  ·  실 {ga}  ·  무실점 {games.Count(g => g.GoalsAgainst == 0)}경기", 14f, TextColor);
            RxLabel(foot, "위 = 넣은 골  ·  아래 = 내준 골", 14f, DimColor, false, 1f, true);
        }

        // League results split by the opponent's place in the current table.
        private void A3OppTiers(VisualElement host, A3Race race)
        {
            if (!race.CompleteTable || Rx.Flow.Matches.Length < 6) return;
            int teams = race.Table.Length;
            var rows = new (int P, int W, int D, int L, int F, int A)[3];
            int counted = 0;
            foreach (var m in Rx.Flow.Matches)
            {
                if (!race.Opponents.TryGetValue(m.Opponent, out var t)) continue;
                int tier = A3Story.Tier(t.Position, teams);
                if (tier < 0) continue;
                var r = rows[tier];
                r.P++; r.F += m.GoalsFor; r.A += m.GoalsAgainst;
                if (m.Outcome == 'W') r.W++; else if (m.Outcome == 'D') r.D++; else r.L++;
                rows[tier] = r;
                counted++;
            }
            if (counted < Rx.Flow.Matches.Length * 0.8) return;
            var data = Enumerable.Range(0, 3).Where(i => rows[i].P > 0).ToArray();
            A3Table(host, "상대 순위별 성적", new[] { "상대", "경기", "승", "무", "패", "득", "실", "경기당" },
                data.Select(i => new[] { A3Story.TierName(i, teams), rows[i].P.ToString(), rows[i].W.ToString(),
                    rows[i].D.ToString(), rows[i].L.ToString(), rows[i].F.ToString(), rows[i].A.ToString(),
                    RxFlowRate((3.0 * rows[i].W + rows[i].D) / rows[i].P) }),
                3, weights: new[] { 1.4f, .8f, .7f, .7f, .7f, .7f, .7f, 1.1f },
                suffix: (slot, i) =>
                {
                    var r = rows[data[i]];
                    RxBar(slot, (3f * r.W + r.D) / (3f * r.P), data[i] == 0 ? SeasonGold : DimColor, 8f);
                }, suffixWidth: 60f);
        }

        // Every club placed by its points: crests stacked like a ladder, the relegation and
        // play-off lines drawn where the table puts them.
        private void A3Ladder(VisualElement host, A3Race race)
        {
            var table = race.Table.Where(t => t.Points.HasValue).ToArray();
            if (!race.CompleteTable || table.Length < 6) return;
            int hi = table.Max(t => t.Points.Value), lo = table.Min(t => t.Points.Value);
            if (hi - lo < 3) return;
            if (_a3Rec != null)   // recap-draw-v2
            {
                float spanR = hi - lo;
                var usR = table.FirstOrDefault(t => t.IsOurs);
                var linesR = new[] { race.Bands.Promotion, race.Bands.Playoff, race.Bands.Relegation };
                A3RecAdd(host, new BoardArt.PageBox
                {
                    Kind = BoardArt.BoxKind.Ladder, Title = "승점 사다리", Hint = "높이 있을수록 승점이 많아요",
                    Clubs = table.Select(t => (t.Team, (hi - t.Points.Value) / spanR, t.IsOurs)).ToArray(),
                    Guides = linesR.Select((l, i) => (l, i)).Where(x => x.l > 0 && x.l <= table.Length)
                        .Select(x => ((hi - table[x.l - 1].Points.Value) / spanR, x.i)).ToArray(),
                    Foot = A3Join(usR != null ? "금테 = " + usR.Team + " " + usR.Position + "위 " + usR.Points + "점" : null, $"{hi}~{lo}점"),
                    FootRight = A3Join(race.Bands.Promotion > 0 ? "금색 = 승격" : null, race.Bands.Relegation > 0 ? "빨강 = 강등" : null),
                });
                return;
            }
            var card = RxCard(host, "승점 사다리", host.childCount == 0 ? 0f : RxGap, "높이 있을수록 승점이 많아요");
            var plot = RxLine(card, A3Columns <= 2 ? 190f : 240f);
            plot.style.position = new StyleEnum<Position>(Position.Relative);
            plot.style.alignItems = new StyleEnum<Align>(Align.FlexStart);
            float span = hi - lo;
            void Rule(int position, Color ink)
            {
                if (position <= 0 || position > table.Length) return;
                var at = table[position - 1].Points.Value;
                var line = new VisualElement { pickingMode = PickingMode.Ignore };
                var st = line.style;
                st.position = new StyleEnum<Position>(Position.Absolute);
                st.left = st.right = new StyleLength(0f);
                st.top = new StyleLength(Length.Percent(4f + 84f * (hi - at) / span));
                st.height = new StyleLength(RxUnit(1f));
                st.backgroundColor = new StyleColor(ink);
                plot.Add(line);
            }
            Rule(race.Bands.Promotion, SeasonGold);
            Rule(race.Bands.Playoff, Color.Lerp(SeasonGold, TitleBg, .43f));
            Rule(race.Bands.Relegation, A3Loss);
            for (int i = 0; i < table.Length; i++)
            {
                var t = table[i];
                var spot = new VisualElement { pickingMode = PickingMode.Ignore };
                var st = spot.style;
                st.position = new StyleEnum<Position>(Position.Absolute);
                st.left = new StyleLength(Length.Percent(1f + 94f * i / Math.Max(1, table.Length - 1)));
                st.top = new StyleLength(Length.Percent(84f * (hi - t.Points.Value) / span));
                st.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                st.alignItems = new StyleEnum<Align>(Align.Center);
                // recap-a3-fit2: names overlapped neighbours (PC check); ours gets a gold ring, its line sits in the foot.
                if (t.IsOurs)
                {
                    st.borderTopWidth = st.borderBottomWidth = st.borderLeftWidth = st.borderRightWidth = new StyleFloat(RxUnit(2f));
                    st.borderTopColor = st.borderBottomColor = st.borderLeftColor = st.borderRightColor = new StyleColor(SeasonGold);
                    st.borderTopLeftRadius = st.borderTopRightRadius = st.borderBottomLeftRadius =
                        st.borderBottomRightRadius = new StyleLength(RxUnit(15f));
                }
                A3Badge(spot, t.Team, t.IsOurs ? 24f : 18f);
                plot.Add(spot);
            }
            var foot = RxLine(card, 24f);
            var us = table.FirstOrDefault(t => t.IsOurs);
            RxLabel(foot, A3Join(us != null ? "금테 = " + us.Team + " " + us.Position + "위 " + us.Points + "점" : null,
                $"{hi}~{lo}점"), 14f, us != null ? SeasonGold : DimColor);
            RxLabel(foot, A3Join(race.Bands.Promotion > 0 ? "금색 = 승격" : null,
                race.Bands.Relegation > 0 ? "빨강 = 강등" : null), 14f, DimColor, false, 1f, true);
        }

        // Minutes by age band (first-team players this club uses, loanees out excluded).
        private void A3AgeBands(VisualElement host, PlayerSeason[] squad)
        {
            var used = squad.Where(p => !p.LoanedOut && p.Age > 0 && p.Minutes > 0).ToArray();
            if (used.Length < 8) return;
            var groups = Enumerable.Range(0, 4).Select(i => used.Where(p => A3Story.AgeBand(p.Age) == i).ToArray()).ToArray();
            long max = Math.Max(1, groups.Max(g => g.Sum(p => (long)p.Minutes)));
            long all = Math.Max(1, used.Sum(p => (long)p.Minutes));
            if (_a3Rec != null)   // recap-draw-v6
            {
                A3RecAdd(host, new BoardArt.PageBox
                {
                    Kind = BoardArt.BoxKind.Lines, Title = "나이대별 출전", Hint = "출전 시간",
                    Items = Enumerable.Range(0, 4).Select(i =>
                    {
                        long minutes = groups[i].Sum(p => (long)p.Minutes);
                        return ('m', A3Story.AgeNames[i] + "  " + groups[i].Length + "명", minutes.ToString("N0") + "분  " + (100.0 * minutes / all).ToString("0") + "%", minutes / (float)max, i == 0);
                    }).ToArray(),
                });
                return;
            }
            var card = RxCard(host, "나이대별 출전", host.childCount == 0 ? 0f : RxGap, "출전 시간");
            for (int i = 0; i < 4; i++)
            {
                long minutes = groups[i].Sum(p => (long)p.Minutes);
                var row = RxLine(card, RxRow);
                RxLabel(row, A3Story.AgeNames[i] + "  " + groups[i].Length + "명", 14f, TextColor, false, 1.1f);
                RxBar(row, minutes / (float)max, i == 0 ? SeasonGold : A3Win, 8f);
                RxLabel(row, minutes.ToString("N0") + "분  " + (100.0 * minutes / all).ToString("0") + "%", 14f,
                    TextColor, true, .9f, true);
            }
        }

        // Weekly wage, top first, with the season grade beside it.
        private void A3WageRank(VisualElement host, A3MeritBoard review)
        {
            if (Rx.Data.Unavailable.Contains("players")) return;
            var paid = Rx.Data.Players.Where(p => p != null && !p.LoanedOut && !A3Layout.Known(p.YouthTeam) && A3UsableName(p.Name) && p.WeeklyWage is double w &&
                double.IsFinite(w) && w > 0).ToArray();
            if (paid.Length < 6) return;
            // recap-a3-fit3: pounds wages go through FM's own rate, so one ranking in one money.
            var rows = paid.OrderByDescending(p => A3WageValue(p) ?? 0).Take(12).ToArray();
            double top = Math.Max(1e-9, A3WageValue(rows[0]) ?? 0);
            if (_a3Rec != null)   // recap-draw-v5
            {
                string Grade(PlayerSeason p) => review != null && review.ByPlayer.TryGetValue(p, out var merit) ? merit.Grade : null;
                A3RecAdd(host, new BoardArt.PageBox
                {
                    Kind = BoardArt.BoxKind.Meters, Title = "주급 순위", Hint = "주급 · 등급",
                    Meters = rows.Select(p => (p.Name, p.SquadNumber > 0 ? p.SquadNumber.Value.ToString() : StringInfo.GetNextTextElement(p.Name.Trim()),
                        p.Name, (float)((A3WageValue(p) ?? 0) / top), 0, A3Wage(p), false)).ToArray(),
                    MeterTail = rows.Select(p => Grade(p) ?? "").ToArray(),
                    MeterTailInk = rows.Select(p => A3RecInk(A3GradeColor(Grade(p)))).ToArray(),
                });
                return;
            }
            var card = RxCard(host, "주급 순위", host.childCount == 0 ? 0f : RxGap, "주급 · 등급");
            foreach (var p in rows)
            {
                var row = RxLine(card, 30f);
                A3PlayerFace(row, p, 22f);
                RxLabel(row, p.Name, 14f, TextColor, false, 1.5f);
                RxBar(row, (float)((A3WageValue(p) ?? 0) / top), Color.Lerp(SeasonGold, A3Win, .6f), 8f);
                RxLabel(row, A3Wage(p), 14f, TextColor, true, .8f, true);
                string grade = review != null && review.ByPlayer.TryGetValue(p, out var merit) ? merit.Grade : null;
                var g = RxLabel(row, grade ?? "", 14f, A3GradeColor(grade), true, 0f, true);
                RxFixed(g, 32f);
            }
        }

        // How many first-team contracts end in each year (30 June style season ends).
        private void A3ContractYears(VisualElement host)
        {
            var d = Rx.Data;
            if (d.Date is not DateTime today) return;
            if (d.Unavailable.Contains("players")) return;
            var squad = d.Players.Where(p => p != null && !p.LoanedOut && p.LoanIn != true && A3UsableName(p.Name) &&
                p.ContractEnd is DateTime end && end.Date >= today.Date).ToArray();
            if (squad.Length < 6) return;
            var years = squad.GroupBy(p => p.ContractEnd.Value.Year).OrderBy(g => g.Key).Take(6).ToArray();
            int max = years.Max(g => g.Count());
            if (_a3Rec != null)   // recap-draw-v5
            {
                var lead = years[0].OrderByDescending(p => p.Minutes).Take(4).Select(p => p.Name).ToArray();
                A3RecAdd(host, new BoardArt.PageBox
                {
                    Kind = BoardArt.BoxKind.Bars, Title = "계약이 끝나는 해", Hint = "1군 " + squad.Length + "명", Lit = 0,
                    Heights = years.Select(y => (4f + 62f * y.Count() / max) / 66f).ToArray(),
                    BarTop = years.Select(y => y.Count().ToString()).ToArray(),
                    BarLabel = years.Select(y => y.Key.ToString(CultureInfo.InvariantCulture)).ToArray(),
                    Note = years[0].Key + "년: " + string.Join(", ", lead) + (years[0].Count() > lead.Length ? " 외 " + (years[0].Count() - lead.Length) + "명" : ""),
                });
                return;
            }
            var card = RxCard(host, "계약이 끝나는 해", host.childCount == 0 ? 0f : RxGap, "1군 " + squad.Length + "명");
            var bars = RxLine(card, 110f);
            bars.style.alignItems = new StyleEnum<Align>(Align.FlexEnd);
            foreach (var y in years)
            {
                bool soon = y.Key == years[0].Key;
                var col = RxStack(bars, 1f, bars.childCount > 0 ? 6f : 0f);
                col.style.justifyContent = new StyleEnum<Justify>(Justify.FlexEnd);
                col.style.alignSelf = new StyleEnum<Align>(Align.Stretch);
                var n = RxLabel(RxLine(col, 20f), y.Count().ToString(), 14f, soon ? SeasonGold : TextColor, true);
                if (_right) n.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                var fill = new VisualElement { pickingMode = PickingMode.Ignore };
                fill.style.height = new StyleLength(RxUnit(4f + 62f * y.Count() / max));
                fill.style.backgroundColor = new StyleColor(soon ? SeasonGold : Color.Lerp(CardBorder, TextColor, .25f));
                col.Add(fill);
                var label = RxLabel(RxLine(col, 20f), y.Key.ToString(CultureInfo.InvariantCulture), 14f, DimColor);
                if (_right) label.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            }
            var first = years[0].OrderByDescending(p => p.Minutes).Take(4).Select(p => p.Name).ToArray();
            var line = RxLabel(RxLine(card, 0f, 4f), years[0].Key + "년: " + string.Join(", ", first) +
                (years[0].Count() > first.Length ? " 외 " + (years[0].Count() - first.Length) + "명" : ""), 14f, TextColor);
            if (_wrap) line.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal);
        }

        // Player-of-the-match count with one dot per award.
        private void A3PotmBoard(VisualElement host)
        {
            var squad = Rx.Players.Rows.Where(p => A3UsableName(p.Name)).ToArray();
            var awards = A3PlayerAwards(squad);
            if (awards.Count == 0) return;
            var rows = awards.OrderByDescending(a => a.Value).ThenBy(a => a.Key, StringComparer.Ordinal).Take(10).ToArray();
            if (_a3Rec != null)   // recap-draw-v4
            {
                A3RecAdd(host, new BoardArt.PageBox
                {
                    Kind = BoardArt.BoxKind.Meters, Title = "경기 최우수 선수 횟수", Hint = "공식 경기",
                    Meters = rows.Select(a =>
                    {
                        var player = squad.FirstOrDefault(p => string.Equals(p.Name.Trim(), a.Key, StringComparison.OrdinalIgnoreCase));
                        string tag = player?.SquadNumber > 0 ? player.SquadNumber.Value.ToString() : StringInfo.GetNextTextElement(a.Key.Trim());
                        return (player?.Name, tag, a.Key, -1f, a.Value, a.Value.ToString(), true);
                    }).ToArray(),
                });
                return;
            }
            var card = RxCard(host, "경기 최우수 선수 횟수", host.childCount == 0 ? 0f : RxGap, "공식 경기");
            foreach (var (name, count) in rows.Select(a => (a.Key, a.Value)))
            {
                var row = RxLine(card, 30f);
                var player = squad.FirstOrDefault(p => string.Equals(p.Name.Trim(), name, StringComparison.OrdinalIgnoreCase));
                if (player != null) A3PlayerFace(row, player, 22f);
                RxLabel(row, name, 14f, TextColor, false, 1.4f);
                var dots = RxLine(row, 22f);
                SeasonShare(dots, 1.3f);
                for (int i = 0; i < Math.Min(count, 8); i++)
                {
                    var dot = new VisualElement { pickingMode = PickingMode.Ignore };
                    var st = dot.style;
                    st.width = st.height = new StyleLength(RxUnit(14f));
                    st.marginRight = new StyleLength(RxUnit(4f));
                    st.backgroundColor = new StyleColor(SeasonGold);
                    st.borderTopLeftRadius = st.borderTopRightRadius = st.borderBottomLeftRadius =
                        st.borderBottomRightRadius = new StyleLength(RxUnit(7f));
                    dots.Add(dot);
                }
                var n = RxLabel(row, count.ToString(), 16f, SeasonGold, true, 0f, true);
                RxFixed(n, 28f);
            }
        }

        // First-team cover per line for next season: contracts that run past this season vs all.
        private void A3SquadLines(VisualElement host)
        {
            var d = Rx.Data;
            if (d.Date is not DateTime today) return;
            if (d.Unavailable.Contains("players")) return;
            var squad = d.Players.Where(p => p != null && !p.LoanedOut && p.LoanIn != true && A3UsableName(p.Name) &&
                !A3Layout.Known(p.YouthTeam) && p.PositionLine >= 0 && p.PositionLine <= 5).ToArray();
            if (squad.Length < 8) return;
            // The season ends by the next 1 July (European calendar); anything ending sooner leaves.
            var cut = new DateTime(today.Month >= 7 ? today.Year + 1 : today.Year, 7, 1);
            if (_a3Rec != null)   // recap-draw-v6
            {
                var items = new List<(char, string, string, float, bool)>();
                int top = Math.Max(1, Enumerable.Range(0, 6).Max(i => squad.Count(p => p.PositionLine == i)));
                for (int line = 0; line <= 5; line++)
                {
                    var everyone = squad.Where(p => p.PositionLine == line).ToArray();
                    if (everyone.Length == 0) continue;
                    int stay = everyone.Count(p => p.ContractEnd is DateTime end && end >= cut);
                    items.Add(('m', A3Story.LineNames[line], stay + " / " + everyone.Length + "명", stay / (float)top, stay < everyone.Length));
                }
                A3RecAdd(host, new BoardArt.PageBox { Kind = BoardArt.BoxKind.Lines, Title = "자리별 인원", Hint = "다음 시즌 계약 / 지금", Items = items.ToArray() });
                return;
            }
            var card = RxCard(host, "자리별 인원", host.childCount == 0 ? 0f : RxGap, "다음 시즌 계약 / 지금");
            int most = Math.Max(1, Enumerable.Range(0, 6).Max(i => squad.Count(p => p.PositionLine == i)));
            for (int line = 0; line <= 5; line++)
            {
                var all = squad.Where(p => p.PositionLine == line).ToArray();
                if (all.Length == 0) continue;
                int keep = all.Count(p => p.ContractEnd is DateTime end && end >= cut);
                var row = RxLine(card, 30f);
                RxLabel(row, A3Story.LineNames[line], 14f, TextColor, false, 1f);
                RxBar(row, keep / (float)most, keep < all.Length ? SeasonGold : A3Win, 8f);
                RxLabel(row, keep + " / " + all.Length + "명", 14f, keep < all.Length ? SeasonGold : TextColor, true, .7f, true);
            }
        }

        // The season in one line: one cell per league game, grouped by month, with the running points.
        private void A3SeasonPath(VisualElement host, bool narrow = false)
        {
            var flow = Rx.Flow;
            var games = flow.Matches;
            var months = flow.Months;
            if (games.Length < 6 || months.Length < 2 || months.Sum(m => m.Count) != games.Length ||
                flow.Rounds.Length != games.Length) return;
            var card = RxCard(host, "시즌 한 줄", host.childCount == 0 ? 0f : RxGap, "칸 = 리그 경기");
            var band = RxLine(card, 0f);
            foreach (var m in months)
            {
                if (m.FirstRound < 1 || m.LastRound > games.Length || m.Count <= 0) return;
                var part = RxStack(band, m.Count, band.childCount > 0 ? 6f : 0f);
                var cells = RxLine(part, 18f);
                for (int i = m.FirstRound - 1; i < m.LastRound; i++)
                {
                    var c = new VisualElement { pickingMode = PickingMode.Ignore };
                    c.style.flexGrow = new StyleFloat(1f);
                    c.style.height = new StyleLength(RxUnit(16f));
                    if (i > m.FirstRound - 1) c.style.marginLeft = new StyleLength(RxUnit(2f));
                    char o = games[i].Outcome;
                    c.style.backgroundColor = new StyleColor(o == 'W' ? A3Win : o == 'L' ? A3Loss : Color.Lerp(TitleBg, DimColor, .45f));
                    cells.Add(c);
                }
                // recap-a3-fit3: a short month keeps its name instead of '…'.
                RxLabel(RxLine(part, 20f), narrow && m.Count < 2 ? "" : m.Count >= 4 && !narrow ? m.Month + "월 " + flow.Rounds[m.LastRound - 1].Points + "점" :
                    m.Month + "월", 14f, DimColor);
            }
        }

        // Points made up of wins and draws, and how far the league season has gone.
        private void A3PointsMix(VisualElement host, A3Race race)
        {
            var r = Rx.Cover.Total;
            if (r == null || r.Played <= 0) return;
            int pts = 3 * r.Won + r.Drawn;
            var card = RxCard(host, "승점 구성", host.childCount == 0 ? 0f : RxGap, pts + "점");
            if (pts > 0)
            {
                var bar = RxLine(card, 24f);
                if (r.Won > 0)
                {
                    var w = RxLabel(bar, $"승 {r.Won} → {3 * r.Won}점", 14f, A3Ink, true, 3f * r.Won);
                    w.style.backgroundColor = new StyleColor(A3Win);
                    Pad(w, RxUnit(6f), 0f);
                }
                if (r.Drawn > 0)
                {
                    var dl = RxLabel(bar, $"무 {r.Drawn} → {r.Drawn}점", 14f, TextColor, true, Math.Max(r.Drawn, pts * .24f));
                    dl.style.backgroundColor = new StyleColor(Color.Lerp(TitleBg, DimColor, .45f));
                    Pad(dl, RxUnit(6f), 0f);
                }
            }
            if (race.Left is int left)
            {
                var line = RxLine(card, RxRow);
                RxLabel(line, "리그 진행", 14f, TextColor);
                RxLabel(line, r.Played + " / " + (r.Played + left) + "경기", 14f, TextColor, true, 1f, true);
                RxBar(RxLine(card, 10f), r.Played / (float)(r.Played + left), SeasonGold, 10f);
            }
        }

        // Same point of last season, only when the save holds one comparable season.
        private void A3LastYear(VisualElement host)
        {
            var old = A3LgPrevious();
            var rows = new[] { ("순위", old.Rank), ("승점", old.Points), ("득실차", old.Difference) }
                .Where(x => A3Layout.Known(x.Item2)).Select(x => new[] { x.Item1, x.Item2 }).ToArray();
            if (rows.Length == 0) return;
            if (_a3Rec != null)   // recap-draw-v2
            {
                A3RecAdd(host, new BoardArt.PageBox { Kind = BoardArt.BoxKind.Pairs, Title = "작년과 비교", Hint = "같은 리그",
                    Pairs = rows.Select(r => (r[0], r[1], r[1].Contains("▲"))).ToArray() });
                return;
            }
            var card = RxCard(host, "작년과 비교", host.childCount == 0 ? 0f : RxGap, "같은 리그");
            foreach (var r in rows)
            {
                var line = RxLine(card, RxRow);
                RxLabel(line, r[0], 14f, TextColor);
                RxLabel(line, r[1], 16f, r[1].Contains("▲") ? SeasonGold : TextColor, true, 2f, true);
            }
        }

        // Wage against the season score: every first-team player one dot.
        private void A3WageScatter(VisualElement host, A3MeritBoard review)
        {
            if (review == null || Rx.Data.Unavailable.Contains("players")) return;
            var dots = review.ByPlayer.Where(kv => kv.Value.Score.HasValue && A3WageValue(kv.Key) is double w &&
                double.IsFinite(w) && w > 0).Select(kv => (Player: kv.Key, Merit: kv.Value, Wage: A3WageValue(kv.Key).Value)).ToArray();
            if (dots.Length < 8) return;
            double top = dots.Max(d => d.Wage);
            if (_a3Rec != null)
            {
                // recap-draw-v5: the same picks as below (named first, at most four apart), drawn on the page
                var chosen = new List<(PlayerSeason Player, float X, float Y)>();
                foreach (var d in dots.OrderByDescending(d => d.Merit.Score).Take(4).Concat(dots.OrderByDescending(d => d.Wage - top * d.Merit.Score.Value / 100.0).Take(2)))
                {
                    float x = (float)(d.Wage / top), y = Math.Clamp(d.Merit.Score.Value / 100f, 0f, 1f);
                    if (chosen.Count >= 4 || chosen.Any(n => n.Player == d.Player || (Math.Abs(n.X - x) < .42f && Math.Abs(n.Y - y) < .12f))) continue;
                    chosen.Add((d.Player, x, y));
                }
                A3RecAdd(host, new BoardArt.PageBox
                {
                    Kind = BoardArt.BoxKind.Scatter, Title = "주급과 시즌 점수", Hint = "↖ 싸고 잘함",
                    Dots = dots.Select(d => ((float)(d.Wage / top), Math.Clamp(d.Merit.Score.Value / 100f, 0f, 1f), A3RecInk(A3GradeColor(d.Merit.Grade)),
                        chosen.Any(n => n.Player == d.Player) ? d.Player.Name + " " + d.Merit.Grade : null)).ToArray(),
                    Foot = "가로 주급 (최고 " + A3Shown(top) + ")  ·  세로 시즌 점수",
                });
                return;
            }
            var card = RxCard(host, "주급과 시즌 점수", host.childCount == 0 ? 0f : RxGap, "↖ 싸고 잘함");
            var plot = RxLine(card, A3Columns <= 2 ? 200f : 250f);
            plot.style.position = new StyleEnum<Position>(Position.Relative);
            plot.style.marginTop = new StyleLength(RxUnit(10f));
            plot.style.borderLeftWidth = plot.style.borderBottomWidth = new StyleFloat(RxUnit(1f));
            plot.style.borderLeftColor = plot.style.borderBottomColor = new StyleColor(CardBorder);
            // recap-a3-fit3 (PC check faa9c578: names overlapped): name a dot only where no named dot sits close,
            // and write the name toward the open side of the plot.
            var picks = dots.OrderByDescending(d => d.Merit.Score).Take(4)
                .Concat(dots.OrderByDescending(d => d.Wage - top * d.Merit.Score.Value / 100.0).Take(2));
            var named = new List<(PlayerSeason Player, float X, float Y)>();
            foreach (var d in picks)
            {
                float x = (float)(d.Wage / top), y = Math.Clamp(d.Merit.Score.Value / 100f, 0f, 1f);
                if (named.Count >= 4 || named.Any(n => n.Player == d.Player ||
                    (Math.Abs(n.X - x) < .42f && Math.Abs(n.Y - y) < .12f))) continue;
                named.Add((d.Player, x, y));
            }
            // recap-a3-fit5 (PC check e22490be R4: dots drawn over names): named dots are added last, on top.
            // recap-a3-fit7 (PC 4d08614c: dots still over 'Jay Stansfield A' / 'Bright Osayi-Samuel F'): every dot
            // first, then the names in a second layer on a dark backing, so no dot can cover a name.
            VisualElement Spot(float x, float y, bool left)
            {
                var spot = new VisualElement { pickingMode = PickingMode.Ignore };
                var st = spot.style;
                st.position = new StyleEnum<Position>(Position.Absolute);
                if (left) st.right = new StyleLength(Length.Percent(98f - 88f * x));
                else st.left = new StyleLength(Length.Percent(2f + 88f * x));
                st.top = new StyleLength(Length.Percent(88f * (1f - y)));
                st.flexDirection = new StyleEnum<FlexDirection>(left ? FlexDirection.RowReverse : FlexDirection.Row);
                st.alignItems = new StyleEnum<Align>(Align.Center);
                plot.Add(spot);
                return spot;
            }
            VisualElement Dot(VisualElement spot, float size, Color ink)
            {
                var dot = new VisualElement { pickingMode = PickingMode.Ignore };
                dot.style.width = dot.style.height = new StyleLength(RxUnit(size));
                dot.style.flexShrink = new StyleFloat(0f);
                dot.style.borderTopLeftRadius = dot.style.borderTopRightRadius = dot.style.borderBottomLeftRadius =
                    dot.style.borderBottomRightRadius = new StyleLength(RxUnit(size / 2f));
                dot.style.backgroundColor = new StyleColor(ink);
                spot.Add(dot);
                return dot;
            }
            // recap-a3-fit8 (PC 4f9d3939: named players had two dots): a named player's dot is drawn once, with its name.
            foreach (var d in dots.Where(t => !named.Any(n => n.Player == t.Player)))
            {
                float x = (float)(d.Wage / top), y = Math.Clamp(d.Merit.Score.Value / 100f, 0f, 1f);
                Dot(Spot(x, y, x > .55f), 11f, A3GradeColor(d.Merit.Grade));
            }
            foreach (var d in dots.Where(t => named.Any(n => n.Player == t.Player)))
            {
                float x = (float)(d.Wage / top), y = Math.Clamp(d.Merit.Score.Value / 100f, 0f, 1f);
                var spot = Spot(x, y, x > .55f);
                Dot(spot, 16f, A3GradeColor(d.Merit.Grade));
                var name = RxLabel(spot, d.Player.Name + " " + d.Merit.Grade, 14f, TextColor, true, 0f);
                name.style.backgroundColor = new StyleColor(new Color(TitleBg.r, TitleBg.g, TitleBg.b, .88f));
                name.style.paddingLeft = name.style.paddingRight = new StyleLength(RxUnit(4f));
                name.style.marginLeft = name.style.marginRight = new StyleLength(RxUnit(3f));
                Round(name, RxUnit(3f));
            }
            var foot = RxLine(card, 24f);
            RxLabel(foot, "가로 주급 (최고 " + A3Shown(top) + ")  ·  세로 시즌 점수", 14f, DimColor);
        }

        // One of the next league games as a big card: crest, date, place, table, form, this season's first meeting.
        private void A3NextCard(VisualElement p, A3Race race, MatchResult m)
        {
            var played = Rx.Data.Unavailable.Contains("matches") ? Array.Empty<MatchResult>() :
                Rx.Data.Matches.Where(g => g != null && g.League && !g.Friendly && !g.PlayOff).ToArray();
            race.Opponents.TryGetValue(m.Opponent, out var t);
            if (_a3Rec != null)   // recap-draw-v6
            {
                var items = new List<(char, string, string, float, bool)> { ('H', A3Join(m.Date?.ToString("MM.dd"), RxFlowVenue(m)), m.Opponent, 0f, false) };
                if (t != null)
                {
                    var rr = t.Record; string rrText = A3LgRecord(rr);
                    items.Add(('t', A3Join(t.Position + "위", t.Points + "점", rr != null && rrText != null ? "득실 " + A3LgDiff(rr.GoalsFor - rr.GoalsAgainst) : null, rrText), null, 0f, false));
                    if (A3LgForm(t) is string shape) items.Add(('t', "최근 5  " + shape, null, 0f, false));
                }
                var first = played.Where(g => string.Equals(g.Opponent, m.Opponent, StringComparison.OrdinalIgnoreCase)).OrderBy(g => g.Date ?? DateTime.MinValue).FirstOrDefault();
                if (first != null) items.Add(('t', "이번 시즌 첫 맞대결  " + (first.Home ? "홈 " : "원정 ") + first.GoalsFor + "-" + first.GoalsAgainst + " " + RxFlowResult(first.Outcome), null, 0f, false));
                A3RecAdd(p, new BoardArt.PageBox { Kind = BoardArt.BoxKind.Lines, Title = null, Items = items.ToArray(), ItemClub = new[] { m.Opponent } });
                return;
            }
            var card = RxCard(p, null, p.childCount == 0 ? 0f : RxGap);
            var top = RxLine(card, 64f);
            A3Badge(top, m.Opponent, 56f);
            var who = RxStack(top, 1f, 10f);
            RxLabel(RxLine(who, 20f), A3Join(m.Date?.ToString("MM.dd"), RxFlowVenue(m)), 14f, DimColor);
            RxLabel(RxLine(who, 30f), m.Opponent, 22f, TextColor, true);
            if (t != null)
            {
                var r = t.Record;
                string rec = A3LgRecord(r);
                RxLabel(RxLine(card, 24f), A3Join(t.Position + "위", t.Points + "점",
                    r != null && rec != null ? "득실 " + A3LgDiff(r.GoalsFor - r.GoalsAgainst) : null, rec), 14f, TextColor);
                if (A3LgForm(t) is string form) RxLabel(RxLine(card, 24f), "최근 5  " + form, 14f, TextColor);
            }
            var meet = played.Where(g => string.Equals(g.Opponent, m.Opponent, StringComparison.OrdinalIgnoreCase))
                .OrderBy(g => g.Date ?? DateTime.MinValue).FirstOrDefault();
            if (meet != null)
                RxLabel(RxLine(card, 24f), "이번 시즌 첫 맞대결  " + (meet.Home ? "홈 " : "원정 ") +
                    meet.GoalsFor + "-" + meet.GoalsAgainst + " " + RxFlowResult(meet.Outcome), 14f, DimColor);
        }

        // Points that make the relegation places unreachable, from every team's own games left.
        private void A3Safety(VisualElement host, A3Race race)
        {
            var v = Rx.Cover;
            int down = race.Bands.Relegation;
            if (!race.CompleteTable || down <= 1 || race.Left is not int left || v.Points is not int ours ||
                v.Total?.Played is not int played || v.Position >= down) return;
            int total = played + left;
            var below = race.Table.Where(t => t.Position >= down && t.Points.HasValue && t.Record?.Played > 0 &&
                t.Record.Played <= total).ToArray();
            if (below.Length == 0) return;
            int Ceiling(RecapRcx.FlowStanding team) => team.Points.Value + 3 * (total - team.Record.Played);
            int ceiling = below.Max(Ceiling);
            int need = ceiling + 1 - ours;
            if (_a3Rec != null)   // recap-draw-v6
            {
                var rows = below.OrderBy(x => x.Position).ToArray();
                A3RecAdd(host, new BoardArt.PageBox
                {
                    Kind = BoardArt.BoxKind.Lines, Title = "잔류 확정까지", Hint = "강등권 최대 승점",
                    Items = new[] { ('h', need <= 0 ? "잔류 확정" : need > 3 * left ? "남은 경기로는 확정 못 함" : need + "점 더 (" + (int)Math.Ceiling(need / 3.0) + "승이면 확정)", (string)null, 0f, need > 0) }
                        .Concat(rows.Select(t => ('c', t.Position + "위 " + t.Team, "지금 " + t.Points + "  ·  최대 " + Ceiling(t), 0f, false))).ToArray(),
                    ItemClub = new string[] { null }.Concat(rows.Select(t => t.Team)).ToArray(),
                });
                return;
            }
            var card = RxCard(host, "잔류 확정까지", host.childCount == 0 ? 0f : RxGap, "강등권 최대 승점");
            var head = RxLine(card, 34f);
            RxLabel(head, need <= 0 ? "잔류 확정" : need > 3 * left ? "남은 경기로는 확정 못 함" :
                need + "점 더 (" + (int)Math.Ceiling(need / 3.0) + "승이면 확정)", 18f, need <= 0 ? A3Win : SeasonGold, true);
            foreach (var t in below.OrderBy(x => x.Position).ToArray())
            {
                var row = RxLine(card, 30f);
                A3Badge(row, t.Team, 20f);
                RxLabel(row, " " + t.Position + "위 " + t.Team, 14f, TextColor, false, 1.6f);
                RxLabel(row, "지금 " + t.Points, 14f, DimColor, false, .7f, true);
                RxLabel(row, "최대 " + Ceiling(t), 14f, TextColor, true, .7f, true);
            }
        }
    }
}
