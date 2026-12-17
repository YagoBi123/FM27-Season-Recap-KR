using System;
using System.Globalization;
using System.Linq;
using UnityEngine;
using UnityEngine.UIElements;
using PlayerView = SeasonReview.RecapRcx.PlayerPage;
using PlayerMetric = SeasonReview.RecapRcx.PlayerPage.Metric;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // A row is a reference to the report snapshot, never a display name or a
        // sorted index. Duplicate names, changing column order and resize are safe.
        private PlayerSeason _rcxPlayer;
        private PlayerMetric _rcxSort = PlayerMetric.Rating;
        private bool _rcxDescending = true;
        private int _rcxFilter;

        private void RcxResetPlayers()
        {
            _rcxPlayer = null;
            _rcxSort = PlayerMetric.Rating;
            _rcxDescending = true;
            _rcxFilter = 0;
        }

        private float RcxPlayerText => RxWide ? 18f : RxSmall ? 14f : 16f;
        private string RcxRating(PlayerSeason p) => !PlayerView.Rated(p) ? "" :
            Rx.Strings?.Decimal(p.AverageRating) ?? p.AverageRating.ToString("0.00", CultureInfo.InvariantCulture);

        private void RcxChoosePlayer(PlayerSeason p, bool reveal = false)
        {
            if (p == null) return;
            _rcxPlayer = p;
            if (reveal) _rcxFilter = 0;
            RxRefresh();
        }

        private int RcxPageSize => RxWide ? 16 : RxSmall ? 5 : 11;

        private void RcxPlayersPage(VisualElement host)
        {
            var data = Rx.Players;
            if (data.Rows.Count == 0)
            {
                if (data.Official.Count > 0) RcxOfficial(host, data, 0f);
                else RxLabel(RxLine(host, RxRow), "이 시즌에 확인된 선수 기록이 없습니다.", RcxPlayerText, DimColor);
                return;
            }

            if (!data.HasRating && _rcxSort == PlayerMetric.Rating) _rcxSort = PlayerMetric.Apps;
            var rows = data.Ordered(_rcxSort, _rcxDescending, _rcxFilter);
            if (rows.Count == 0) rows = data.Ordered(_rcxSort, _rcxDescending, _rcxFilter = 0);
            if (_rcxPlayer == null || !rows.Contains(_rcxPlayer))
                _rcxPlayer = data.Mvp != null && rows.Contains(data.Mvp) ? data.Mvp : rows[0];
            VisualElement main = host, rail = null;
            if (RxWide)
            {
                var frame = RxLine(host);
                main = RxStack(frame, 78f);
                rail = RxStack(frame, 22f, RxGap);
            }
            var star = RxSmall ? _rcxPlayer : data.Mvp;
            if (star != null)
            {
                var top = RxLine(main);
                RcxPlayerHero(RxStack(top, 58f), data, star);
                if (!RxSmall && data.Leaders.Count > 0)
                    RcxPlayerLeaders(RxStack(top, 42f, RxGap), data);
            }
            else RcxPlayerLeaders(main, data);

            var body = RxLine(main, 0f, RxGap);
            var left = RxStack(body, 69f);
            if (!RxSmall && !RxWide) rail = RxStack(body, 31f, RxGap);
            RcxPlayerGrid(left, data, rows);
            if (RxWide && data.Top.Count > 0)
            {
                var lists = RxLine(main, 0f, RxGap);
                for (int i = 0; i < data.Top.Count; i++)
                    RcxPlayerTop(RxStack(lists, 1f, i == 0 ? 0f : RxGap), data.Top[i]);
            }

            if (rail != null)
            {
                RcxPlayerProfile(rail, data, _rcxPlayer);
                if (RxWide) RcxPlayerComparison(rail, data, _rcxPlayer);
            }
            if (data.Expected.TryGetValue(_rcxPlayer, out var xg))
            {
                var xgCard = RxCard(rail ?? main, "리그 기대 득점", RxGap, "90분당");
                var line = RxLine(xgCard, RxRow);
                RxLabel(line, xg.Value, RcxPlayerText + 6f, SeasonGold, true, .55f);
                RxLabel(line, "백분위 " + xg.Percentile, RcxPlayerText, SeasonInk("good"), true, 1f, true);
                RxLabel(RxLine(xgCard, RxRow), xg.AsOf + " · 같은 포지션 450분 이상", 14f, DimColor);
            }
            if (data.Official.Count > 0) RcxOfficial(RxWide ? rail : main, data, RxGap);
        }

        private VisualElement RcxPlayerPortrait(PlayerSeason p, float side)
        {
            var art = Rx.Doc.Artwork;
            float size = RxUnit(side);
            var portrait = art?.Face(p.PersonId);
            if (p == Rx.Players.Mvp && art?.MvpPortrait != null && (portrait == null || portrait == art.Kit))
                portrait = art.MvpPortrait;
            // Reuse the existing viewport-limited decoder. No picture per table row.
            return Picture(portrait, size, size) ?? Shirt(size, size, SeasonGold,
                p.SquadNumber > 0 ? p.SquadNumber.Value.ToString(CultureInfo.InvariantCulture) : null);
        }

        private static string RcxPosition(PlayerSeason p) =>
            string.Join(" · ", new[] { p.Position, p.SquadNumber > 0 ? p.SquadNumber.Value + "번" : null }
                .Where(s => !string.IsNullOrWhiteSpace(s)));

        private void RcxPlayerHero(VisualElement host, PlayerView data, PlayerSeason p)
        {
            bool winner = p == data.Mvp;
            string title = !winner ? "선택한 선수" : data.Final ? "시즌의 선수" : "시즌의 선수 후보";
            var card = RxCard(host, title, 0f, winner ? "야고비 선정" : "공식전");
            card.style.backgroundColor = new StyleColor(Color.Lerp(TileBg, SeasonGold, .065f));
            card.style.borderLeftColor = new StyleColor(SeasonGold);
            card.style.borderLeftWidth = new StyleFloat(RxUnit(4f));
            var band = RxLine(card, RxRow * 3.4f);
            var copy = RxStack(band, 1f);
            var name = RxLine(copy, RxRow * 1.28f);
            RxLabel(name, PlayerView.Mark(p), RxWide ? 29f : RxSmall ? 21f : 24f, TextColor, true);
            var pos = RcxPosition(p);
            if (pos.Length > 0) RxLabel(name, pos, RcxPlayerText, DimColor, false, 0f, true);
            RcxPlayerMetrics(copy, p);
            band.Add(RcxPlayerPortrait(p, RxRow * 3.3f));
            if (winner && !string.IsNullOrWhiteSpace(data.AwardReason))
            {
                var reason = RxLine(card, RxRow, 2f);
                RxLabel(reason, data.AwardReason, 14f, DimColor);
                if (RxHasDetail("awards")) RxButton(reason, "선정 기준", () => RxDetail("awards"));
            }
            else if (RxSmall && data.Mvp != null)
                RxButton(RxLine(card, RxRow), "시즌의 선수 · " + PlayerView.Mark(data.Mvp),
                    () => RcxChoosePlayer(data.Mvp, true));
        }

        private void RcxPlayerMetrics(VisualElement parent, PlayerSeason p)
        {
            var titles = RxLine(parent, RxRow * .8f);
            var figures = RxLine(parent, RxRow * 1.12f);
            void Cell(string title, string value, Color ink)
            {
                RxLabel(titles, title, 14f, DimColor);
                RxLabel(figures, value, RcxPlayerText + 5f, ink, true);
            }
            Cell("출전", p.Appearances.ToString(), TextColor);
            Cell("골", p.Goals.ToString(), TextColor);
            Cell("도움", p.Assists.ToString(), TextColor);
            Cell("골 관여", (p.Goals + p.Assists).ToString(), TextColor);
            if (PlayerView.Rated(p)) Cell("평점", RcxRating(p), SeasonGold);
        }

        private void RcxPlayerLeaders(VisualElement host, PlayerView data)
        {
            var card = RxCard(host, "부문별 1위", 0f, "팀 내 공식전");
            foreach (var entry in data.Leaders)
            {
                var row = RxLine(card, RxRow * 1.38f);
                RxLabel(row, entry.Title, RcxPlayerText, DimColor, false, .78f);
                RxLabel(row, entry.Name, RcxPlayerText, TextColor, true, 1.5f);
                RxLabel(row, entry.Value, RcxPlayerText + 3f, SeasonGold, true, .72f, true);
                RxAction(row, () => RcxChoosePlayer(entry.Player, true));
            }
        }

        private void RcxPlayerProfile(VisualElement host, PlayerView data, PlayerSeason p)
        {
            var card = RxCard(host, "선택한 선수", 0f, Rx.Doc.Season);
            var line = RxLine(card, RxRow * 2.9f);
            line.Add(RcxPlayerPortrait(p, RxRow * 2.8f));
            var details = RxStack(line, 1f, RxGap);
            RxLabel(RxLine(details, RxRow), PlayerView.Mark(p), RcxPlayerText + 3f, TextColor, true);
            string pos = RcxPosition(p);
            if (!string.IsNullOrEmpty(pos)) RxLabel(RxLine(details, RxRow), pos, RcxPlayerText, DimColor);
            RcxPlayerMetrics(card, p);
            int? percent = PlayerView.AppearanceShare(p, data.Matches);
            if (percent.HasValue)
            {
                var ap = RxLine(card, RxRow, RxGap);
                RxLabel(ap, "공식전 출전", RcxPlayerText, DimColor);
                RxLabel(ap, $"{p.Appearances} / {data.Matches}경기", RcxPlayerText, TextColor, true, 1f, true);
                RxBar(RxLine(card, 8f), percent.Value / 100f, SeasonInk("good"), 6f);
            }
            var rate = RxLine(card, RxRow, RxGap);
            RxLabel(rate, "경기당 골 관여", RcxPlayerText, DimColor);
            RxLabel(rate, PlayerView.PerGame(p), RcxPlayerText, SeasonGold, true, .6f, true);
            if (p.JoinedMidSeason)
                RxLabel(RxLine(card, RxRow), "* 시즌 도중 합류 · 전 소속팀 기록 포함 가능", 14f, DimColor);
            else if (p == data.Mvp && data.Minimum > 0)
                RxLabel(RxLine(card, RxRow), $"최소 {data.Minimum}경기 출전 · 평점 우선", 14f, DimColor);
        }

        private void RcxPlayerComparison(VisualElement host, PlayerView data, PlayerSeason p)
        {
            var card = RxCard(host, "팀 최고 기록과 비교", RxGap, "공식전");
            void Meter(string title, int value, int maximum, Color color)
            {
                if (maximum <= 0) return;
                var line = RxLine(card, RxRow);
                RxLabel(line, title, RcxPlayerText, DimColor);
                RxLabel(line, $"{value} / {maximum}", RcxPlayerText, TextColor, true, 1f, true);
                RxBar(RxLine(card, 8f), (float)value / maximum, color, 6f);
            }
            Meter("득점", p.Goals, data.MaxGoals, SeasonGold);
            Meter("도움", p.Assists, data.MaxAssists, SeasonInk("good"));
            Meter("골 관여", p.Goals + p.Assists, data.MaxContributions, SeasonGold);
            Meter("출전", p.Appearances, data.MaxApps, SeasonInk("good"));
        }

        private void RcxPlayerGrid(VisualElement host, PlayerView data, System.Collections.Generic.IReadOnlyList<PlayerSeason> rows)
        {
            int selected = 0;
            for (int i = 0; i < rows.Count; i++)
                if (ReferenceEquals(_rcxPlayer, rows[i])) { selected = i; break; }
            int start = selected / RcxPageSize * RcxPageSize;
            var card = RxCard(host);
            var controls = RxLine(card, RxRow);
            int end = Math.Min(rows.Count, start + RcxPageSize);
            RxLabel(controls, $"선수별 기록    {start + 1}–{end} / {rows.Count}명", RcxPlayerText, TextColor, true);
            if (data.Rows.Any(PlayerView.Front) && data.Rows.Any(p => !PlayerView.Front(p)))
            {
                void Filter(string label, int index) => RxButton(controls, label, () =>
                {
                    _rcxFilter = index;
                    _rcxPlayer = null;
                    RxRefresh();
                }, index == _rcxFilter);
                Filter("전체", 0);
                Filter("공격수·윙어", 1);
                Filter("그 외", 2);
            }
            if (start > 0)
                RxButton(controls, "앞 목록", () => RcxChoosePlayer(rows[start - RcxPageSize]));
            if (end < rows.Count)
                RxButton(controls, "다음 목록", () => RcxChoosePlayer(rows[end]));
            if (RxHasDetail("players")) RxButton(controls, "선수 상세", () => RxDetail("players"));

            var head = RxLine(card, RxRow, 5f);
            head.style.backgroundColor = new StyleColor(TitleBg);
            bool shares = RxWide && rows.Any(p => PlayerView.AppearanceShare(p, data.Matches).HasValue);
            RxLabel(head, "순번", 14f, DimColor, false, .54f);
            RxLabel(head, "선수", 14f, DimColor, false, 2.15f);
            if (data.HasPosition) RxLabel(head, "포지션", 14f, DimColor, false, .95f);
            void Sort(string title, PlayerMetric metric, float weight)
            {
                bool current = metric == _rcxSort;
                var cell = RxStack(head, weight);
                RxButton(cell, title + (current ? _rcxDescending ? " ↓" : " ↑" : ""), () =>
                {
                    _rcxDescending = !current || !_rcxDescending;
                    _rcxSort = metric;
                    RxRefresh();
                }, current);
            }
            Sort("출전", PlayerMetric.Apps, .8f);
            Sort("골", PlayerMetric.Goals, .8f);
            Sort("도움", PlayerMetric.Assists, .8f);
            if (data.HasRating) Sort("평점", PlayerMetric.Rating, .85f);
            Sort("골 관여", PlayerMetric.Contributions, 1.33f);
            if (shares) RxLabel(head, "공식전 출전 비율", 14f, DimColor, false, 1.6f, true);

            float rowHeight = (RxWide ? 32f : RxSmall ? 26f : 34f) * Math.Max(1f, TextScale);
            for (int i = start; i < end; i++)
            {
                var player = rows[i];
                bool active = player == _rcxPlayer;
                var line = RxLine(card, rowHeight);
                if (active || (i & 1) != 0)
                    line.style.backgroundColor = new StyleColor(active ? Color.Lerp(TileBg, SeasonGold, .15f) : TitleBg);
                RxLabel(line, (i + 1).ToString(), 14f, DimColor, false, .54f);
                string number = player.SquadNumber > 0 ? player.SquadNumber.Value + "　" : "";
                RxLabel(line, number + PlayerView.Mark(player), RcxPlayerText, active ? SeasonGold : TextColor, true, 2.15f);
                if (data.HasPosition) RxLabel(line, player.Position ?? "", RcxPlayerText, DimColor, false, .95f);
                RxLabel(line, player.Appearances.ToString(), RcxPlayerText, TextColor, false, .8f, true);
                RxLabel(line, player.Goals.ToString(), RcxPlayerText, TextColor, true, .8f, true);
                RxLabel(line, player.Assists.ToString(), RcxPlayerText, TextColor, false, .8f, true);
                if (data.HasRating) RxLabel(line, RcxRating(player), RcxPlayerText,
                    player.AverageRating >= 7 ? SeasonInk("good") : TextColor, true, .85f, true);
                int contributions = player.Goals + player.Assists;
                void Meter(string value, float fraction, float weight, Color ink)
                {
                    var cell = RxStack(line, weight);
                    var bar = RxLine(cell, rowHeight);
                    bar.style.paddingLeft = new StyleLength(RxUnit(14f));
                    if (fraction >= 0) RxBar(bar, fraction, ink);
                    RxLabel(bar, value, RcxPlayerText, TextColor, true, .75f, true);
                }
                Meter(contributions.ToString(), data.MaxContributions <= 0 || RxSmall ? -1f :
                    contributions / (float)data.MaxContributions, 1.33f, SeasonGold);
                if (shares)
                {
                    int? pc = PlayerView.AppearanceShare(player, data.Matches);
                    if (pc.HasValue) Meter(pc.Value + "%", pc.Value / 100f, 1.6f, SeasonInk("good"));
                    else RxStack(line, 1.6f);
                }
                RxAction(line, () => RcxChoosePlayer(player));
            }
            if (data.HasMidSeason)
                RxLabel(RxLine(card, 23f), "* 시즌 중 합류한 선수는 전 소속팀 기록이 포함될 수 있습니다.", 14f, DimColor);
        }

        private void RcxPlayerTop(VisualElement host, PlayerView.TopGroup group)
        {
            var card = RxCard(host, $"{group.Label} 상위 {group.Entries.Count}명", 0f, "공식전");
            for (int i = 0; i < group.Entries.Count; i++)
            {
                var entry = group.Entries[i];
                var row = RxLine(card, 30f);
                RxLabel(row, (i + 1).ToString(), 15f, DimColor, false, .25f);
                RxLabel(row, entry.Name, 16f, TextColor, true, 1.65f);
                if (entry.Player != null)
                {
                    int max = group.Label == "득점" ? Rx.Players.MaxGoals :
                        group.Label == "도움" ? Rx.Players.MaxAssists : 10;
                    double value = group.Label == "득점" ? entry.Player.Goals :
                        group.Label == "도움" ? entry.Player.Assists : entry.Player.AverageRating;
                    if (max > 0) RxBar(row, (float)value / max, group.Label == "득점" ? SeasonGold : SeasonInk("good"));
                    RxAction(row, () => RcxChoosePlayer(entry.Player, true));
                }
                RxLabel(row, entry.Value, 17f, TextColor, true, .55f, true);
            }
        }

        private void RcxOfficial(VisualElement host, PlayerView data, float gap)
        {
            var card = RxCard(host, "공식 수상", gap, data.Official.Count + "건");
            foreach (var award in data.Official.Take(RxWide ? 3 : 2))
            {
                var row = RxLine(card, RxRow);
                RxLabel(row, award.Name, RcxPlayerText, TextColor, true, 1.65f);
                if (!string.IsNullOrWhiteSpace(award.Recipient))
                    RxLabel(row, award.Recipient, RcxPlayerText, SeasonGold, false, 1f, true);
            }
            if (RxHasDetail("awards")) RxButton(RxLine(card, RxRow, 4f), "수상 내역 전체", () => RxDetail("awards"));
        }
    }
}
