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
        private string RcxRating(PlayerSeason p) => p == null || p.Appearances < 1 || p.AverageRating <= 0 || !PlayerView.Rated(p) ? "평점 없음" :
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

        // Only translate simple aliases for display. FM already localises compound positions.
        private static string RcxFmPosition(string raw) => raw?.Trim().ToUpperInvariant() switch
        {
            null or "" => null,
            "RB" or "DR" => "D (R)",
            "CB" or "DC" or "DCR" or "DCL" => "D (C)",
            "LB" or "DL" => "D (L)",
            "WBR" or "RWB" => "WB (R)",
            "WBL" or "LWB" => "WB (L)",
            "CDM" or "DMC" or "DMCL" or "DMCR" => "DM",
            "MR" or "RM" => "M (R)",
            "MC" or "MCL" or "MCR" or "CM" => "M (C)",
            "ML" or "LM" => "M (L)",
            "AMR" or "RW" => "AM (R)",
            "AMC" or "AMCL" or "AMCR" or "CAM" => "AM (C)",
            "AML" or "LW" => "AM (L)",
            "ST" or "STC" or "STCL" or "STCR" => "ST (C)",
            _ => raw.Trim()
        };

        private static string RcxPosition(PlayerSeason p) =>
            string.Join(" · ", new[] { RcxFmPosition(p.Position), p.SquadNumber > 0 ? p.SquadNumber.Value + "번" : null }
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
                if (data.HasPosition) RxLabel(line, RcxFmPosition(player.Position) ?? "", RcxPlayerText, DimColor, false, 1.15f);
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

        // The report DTO changed over time. Only these optional, public report fields
        // are probed on the UI thread when the squad view is opened; no FM handles.
        private static int? RxSnapshotNumber(PlayerSeason player, string key)
        {
            try
            {
                var type = typeof(PlayerSeason);
                object raw = type.GetProperty(key)?.GetValue(player) ?? type.GetField(key)?.GetValue(player);
                if (raw != null && int.TryParse(Convert.ToString(raw, CultureInfo.InvariantCulture),
                    NumberStyles.Integer, CultureInfo.InvariantCulture, out int n) && n >= 0) return n;
            }
            catch (Exception) { }
            return null;
        }

        private void RxShowPlayer(PlayerSeason player)
        {
            if (player == null) return;
            _rcxFilter = 0;
            _rcxPlayer = player;
            _rxPlayerDetails = true;
            RxSetPeoplePane(0);
        }

        private void RxSquadView(VisualElement host)
        {
            var data = Rx.Players;
            var controls = RxLine(host, RxRow);
            RxLabel(controls, "선수단 기록", 17f, TextColor, true);
            RxButton(controls, _rxPlayerDetails ? "전체 명단" : "상세 · 정렬", () =>
            {
                _rxPlayerDetails = !_rxPlayerDetails;
                RxRefresh();
            }, _rxPlayerDetails);
            if (_rxPlayerDetails) { RcxPlayersPage(host); return; }
            if (data.Rows.Count == 0) { RxBookRead(host, "outlook"); return; }
            var players = data.Rows.Select(p => new
            {
                P = p, Position = RcxFmPosition(p.Position) ?? "–",
                Age = RxSnapshotNumber(p, "Age"), Starts = RxSnapshotNumber(p, "Starts"),
                Minutes = RxSnapshotNumber(p, "Minutes") ?? RxSnapshotNumber(p, "MinutesPlayed")
            }).ToArray();
            bool minutes = players.Any(t => t.Minutes > 0);
            bool ages = players.Any(t => t.Age > 0);
            int Time(int? m, PlayerSeason p) => Math.Max(0, minutes ? m ?? 0 : p.Appearances);
            var sorted = players.OrderByDescending(t => Time(t.Minutes, t.P)).ThenByDescending(t => t.P.Appearances).ToArray();
            int maximum = Math.Max(1, sorted.Max(t => Time(t.Minutes, t.P)));
            int sum = sorted.Sum(t => Time(t.Minutes, t.P));
            bool paired = _rxGraphics && RxTwoColumns && sorted.Length > 9;
            bool detail = !paired && RxWidth > 650f * Math.Max(1f, TextScale);
            bool starts = detail && players.Any(t => t.Starts.HasValue);
            int count = paired ? (sorted.Length + 1) / 2 : sorted.Length;
            var frame = RxLine(host, 0f, RxGap);
            // rcx-squad-fill-v1 (PC kit3 2560: 그래픽형 lower ~40 % empty): like the 목차 page, the page is one screen
            // tall, the roster takes what the bands leave and its rows share that height (capped, so a short squad
            // does not turn into a few giant stripes).
            bool fill = _rxGraphics && !RxSmall && RxHeight > 1f;
            if (fill)
            {
                host.style.minHeight = new StyleLength(Math.Max(0f, RxUnit(RxHeight - 3f * RxGap)));
                frame.style.flexGrow = new StyleFloat(1f);
                frame.style.alignItems = new StyleEnum<Align>(Align.Stretch);
            }
            for (int part = 0; part < (paired ? 2 : 1); ++part)
            {
                int begin = part * count, end = Math.Min(sorted.Length, begin + count);
                var card = RxCard(RxStack(frame, 1f, part == 0 ? 0f : RxGap), $"{begin + 1}–{end} / {sorted.Length}명",
                    0f, minutes ? "출전 시간 순" : "출전 경기 순");
                if (fill) card.style.flexGrow = new StyleFloat(1f);
                for (int i = begin - 1; i < end; ++i)
                {
                    bool head = i < begin;
                    var entry = head ? null : sorted[i];
                    var p = entry?.P;
                    var row = RxLedgerLine(card, i - begin);
                    if (fill && !head)
                    {
                        row.style.height = new StyleLength(StyleKeyword.Auto);
                        row.style.minHeight = new StyleLength(RxUnit(RxLedgerHeight));
                        row.style.maxHeight = new StyleLength(RxUnit(RxLedgerHeight * 2f));
                        row.style.flexGrow = new StyleFloat(1f);
                    }
                    bool valid = p != null && p.Appearances > 0;
                    void Cell(string label, string value, float weight, bool right = true, Color? tone = null) =>
                        RxLabel(row, head ? label : value ?? "–", 14f, head ? DimColor : tone ?? TextColor, false, weight, right);
                    if (_rxGraphics)
                    {
                        var icon = RxStack(row);
                        RxFixed(icon, 29f);
                        if (!head) icon.Add(RcxPlayerPortrait(p, fill && RxWide ? 28f : 24f));
                    }
                    Cell("선수", p?.Name, 3.7f, false);
                    if (data.HasPosition && (detail || RxWidth > 490f)) Cell("역할", entry?.Position, 1.25f, false, DimColor);
                    if (ages && detail) Cell("나이", entry?.Age > 0 ? entry.Age.ToString() : null, .86f, true,
                        entry?.Age <= 21 ? SeasonGold : TextColor);
                    Cell("경기", p?.Appearances.ToString(), .84f);
                    if (starts) Cell("선발", entry?.Starts?.ToString(), .84f);
                    if (minutes) Cell("분", entry?.Minutes == 0 && valid ? null :
                        entry?.Minutes?.ToString("N0", CultureInfo.InvariantCulture), 1.35f);
                    if (RxWidth > 520f)
                    {
                        var track = RxStack(row, 1.2f, 6f);
                        if (!head) RxBar(RxLine(track, 7f), Time(entry.Minutes, p) / (float)maximum,
                            i == 0 ? SeasonGold : DimColor, _rxGraphics ? 6f : 4f);
                    }
                    Cell("골", valid ? p.Goals.ToString() : null, .75f);
                    Cell("도움", valid ? p.Assists.ToString() : null, .85f);
                    if (data.HasRating) Cell("평점", valid && PlayerView.Rated(p) ? RcxRating(p) : null, 1.18f,
                        true, valid && p.AverageRating >= 7 ? SeasonInk("good") : TextColor);
                    if (!head) RxAction(row, () => RxShowPlayer(p));
                }
            }
            var bands = RxLine(host, 0f, RxGap);
            var groups = RxCard(RxStack(bands, 1.4f), "포지션별 소계", 0f, "인원 · 골 · 도움");
            int at = 0;
            foreach (var g in players.GroupBy(t => t.Position).OrderByDescending(g => g.Count()))
            {
                var line = RxLedgerLine(groups, at++);
                RxLabel(line, g.Key, 14f, DimColor);
                RxBar(line, g.Count() / (float)players.Length, SeasonGold);
                var valid = g.Where(t => t.P.Appearances > 0);
                RxLabel(line, $"{g.Count()}명   {valid.Sum(t => t.P.Goals)}골   {valid.Sum(t => t.P.Assists)}도움",
                    14f, TextColor, true, 2.65f, true);
            }
            if (!ages) return;
            var ageCard = RxCard(RxTwoColumns ? RxStack(bands, 1f, RxGap) : host, "연령 분포",
                RxTwoColumns ? 0f : RxGap, minutes ? "출전 시간 비중" : "출전 비중");
            at = 0;
            foreach (var g in players.Where(t => t.Age > 0).GroupBy(t => t.Age <= 21 ? 0 : t.Age <= 25 ? 1 : t.Age <= 29 ? 2 : 3).OrderBy(g => g.Key))
            {
                string name = new[] { "21세 이하", "22~25세", "26~29세", "30세 이상" }[g.Key];
                var line = RxLedgerLine(ageCard, at++);
                RxLabel(line, name + "   " + g.Count() + "명", 14f, TextColor, false, 1.6f);
                if (sum == 0) continue;
                float share = g.Sum(t => Time(t.Minutes, t.P)) / (float)sum;
                RxBar(line, share, g.Key == 0 ? SeasonGold : DimColor);
                RxLabel(line, (100f * share).ToString("0.0", CultureInfo.InvariantCulture) + "%",
                    14f, TextColor, true, .85f, true);
            }
        }


        // rt-one-v1 (C#, jacob 12-18 ①②④): 결산 3쪽 = 시즌 기록 왕 from the frozen 'lineup.leaders' table (FM season numbers,
        // 1–5 per record, ties share the rank). Three cards a row on wide screens, one column otherwise; first place leads each card.
        private void RxLeadersView(VisualElement host)
        {
            var blocks = Rx.Doc.Sections.Where(s => s.Id == "lineup").SelectMany(s => s.Blocks).ToList();
            int at = blocks.FindIndex(b => b is Subheading sh && sh.Key == ReportBuilder.LeadersKey);
            var table = at >= 0 && at + 1 < blocks.Count ? blocks[at + 1] as Table : null;
            string At(string[] r, int i) => i < r.Length ? r[i] ?? "" : "";
            var rows = table != null && table.Headers.Length >= 4 ? table.Rows.ToList() : new System.Collections.Generic.List<string[]>();
            if (rows.Count == 0)
            {
                // Fable S-2: no leaders table (old or rebuilt recap without FM's season stats) → 득점왕·도움왕 from the squad rows, never an empty page
                foreach (var (label, unit, pick) in new (string, string, Func<PlayerSeason, int>)[] { ("득점왕", "골", p => p.Goals), ("도움왕", "도움", p => p.Assists) })
                {
                    var top = Rx.Players.Rows.Where(p => pick(p) > 0).OrderByDescending(pick).ThenByDescending(p => p.Appearances).Take(5).ToList();
                    foreach (var p in top) rows.Add(new[] { label, (1 + top.Count(o => pick(o) > pick(p))).ToString(), p.Name, pick(p) + unit });
                }
                if (rows.Count == 0) { RxEmpty(RxCard(host, "시즌 기록 왕", 0f, "FM 시즌 기록")); return; }
            }
            var groups = rows.GroupBy(r => At(r, 0)).ToList();
            int per = RxTwoColumns ? 3 : 1;
            for (int g = 0; g < groups.Count; g += per)
            {
                var line = RxLine(host);
                if (g > 0) line.style.marginTop = new StyleLength(RxUnit(RxGap));
                for (int k = 0; k < per; ++k)
                {
                    var col = RxStack(line, 1f, k > 0 ? RxGap : 0f);
                    if (g + k >= groups.Count) continue;   // keeps the last row's cards the same width
                    var grp = groups[g + k];
                    var card = RxCard(col, grp.Key, 0f, "1–5위");
                    int i = 0;
                    foreach (var r in grp)
                    {
                        bool first = At(r, 1) == "1";
                        var row = RxLedgerLine(card, i++, first);
                        RxLabel(row, At(r, 1) + "위", 14f, first ? SeasonGold : DimColor, first, .55f);
                        RxLabel(row, At(r, 2), first ? 15f : 14f, TextColor, first, 2.2f);
                        RxLabel(row, At(r, 3), first ? 16f : 14f, first ? SeasonGold : TextColor, true, .9f, true);
                        var who = Rx.Players.Rows.FirstOrDefault(p => p.Name == At(r, 2));
                        if (who != null) RxAction(row, () => RxShowPlayer(who));
                    }
                }
            }
            RxDetailLink(host, "lineup", "포메이션 상세");
        }

        private void RxXiView(VisualElement host, bool compare)
        {
            var pitches = Rx.Doc.Sections.Where(s => s.Id == "lineup").SelectMany(s => s.Blocks).OfType<Pitch>()
                .Where(p => p.Lines.Count > 0).ToArray();
            bool Tagged(Pitch p, string token) => (p.Caption ?? "").IndexOf(token, StringComparison.OrdinalIgnoreCase) >= 0;
            // A most-used XI is not an FM selection. Never turn two anonymous Pitch blocks
            // into an FM comparison or invent a second set of names from the first.
            var fm = pitches.FirstOrDefault(p => Tagged(p, "FM") && !Tagged(p, "야고비") && !Tagged(p, "Yagobi"));
            var yg = pitches.FirstOrDefault(p => Tagged(p, "야고비") || Tagged(p, "Yagobi"));
            var best = pitches.FirstOrDefault(p => Tagged(p, "베스트") || Tagged(p, "best")) ?? yg ?? fm;
            var first = RxLine(host);
            var left = RxStack(first, 1f);
            var right = RxTwoColumns ? RxStack(first, 1f, RxGap) : left;
            if (compare && (fm == null || yg == null))
            {
                // rc3 FIX-2 (Fable): no comparison yet → one short note, not two empty pitches
                var wait = RxCard(left, "FM 평점 XI vs 야고비 선정 XI", 0f, "선발 비교");
                RxLabel(RxLine(wait, RxRow), "경기별 평가가 6경기 이상 쌓이면 두 선발을 나란히 비교해요.", 14f, DimColor);
                return;
            }
            if (compare)
            {
                RxLineupField(left, "FM 평점 XI", fm, yg);
                RxLineupField(right, "야고비 선정 XI", yg, fm);
                if (fm != null && yg != null)
                {
                    var detail = RxCard(host, "다르게 뽑힌 자리", RxGap, "같은 배치 기준");
                    int at = 0;
                    bool same = fm.Lines.Count == yg.Lines.Count;
                    for (int i = 0; same && i < fm.Lines.Count; ++i)
                    {
                        var a = fm.Lines[i].OrderBy(t => t.X).ToArray();
                        var b = yg.Lines[i].OrderBy(t => t.X).ToArray();
                        if (a.Length != b.Length) { same = false; break; }
                        for (int j = 0; j < a.Length; ++j)
                        {
                            if (a[j].Name == b[j].Name && a[j].Number == b[j].Number) continue;
                            var row = RxLedgerLine(detail, at++);
                            RxLabel(row, $"{i+1}열 · {j+1}번", 14f, DimColor);
                            RxLabel(row, a[j].Name, 14f, TextColor, true, 1.65f);
                            RxLabel(row, b[j].Name, 14f, SeasonGold, true, 1.65f, true);
                        }
                    }
                    if (!same) { detail.Clear(); RxLabel(RxLine(detail, RxRow), "두 포메이션이 달라 자리별 대조를 생략했습니다.", 14f, DimColor); }
                    else if (at == 0) RxLabel(RxLine(detail, RxRow), "모든 자리가 같습니다.", 14f, DimColor);
                }
            }
            else
            {
                var shown = best ?? pitches.FirstOrDefault();
                RxLineupField(left, shown?.Caption ?? "베스트 XI", shown, null);
                var data = Rx.Players;
                // xi-data-v1 (jacob 12-18 '이런식으로 안나오던데' + the 데이터형 page shot): FM 안 데이터형 gets the web page's
                //   선발 상세 기록 table, 올해의 선수 percentile bars and 공격 포인트 순위 beside the pitch.
                if (!_rxGraphics && RxTwoColumns && shown != null && data.Rows.Count > 0)
                {
                    RxXiData(left, right, shown, data);
                    RxDetailLink(host, "lineup", "포메이션 상세");
                    return;
                }
                if (data.Mvp is { } star)
                {
                    if (_rxGraphics) RcxPlayerHero(right, data, star);
                    else
                    {
                        var card = RxCard(right, data.Final ? "올해의 선수" : "올해의 선수 후보", 0f, "공식전");
                        RxPair(card, "선수", star.Name, 0, SeasonGold);
                        RxPair(card, "경기", star.Appearances.ToString(), 1);
                        RxPair(card, "평점", RcxRating(star), 2, SeasonInk("good"));
                        RxAction(card, () => RxShowPlayer(star));
                    }
                }
                else RxEmpty(RxCard(right, "올해의 선수"));
                var list = RxCard(right, "공격 포인트", RxGap, "골 · 도움");
                var scorers = data.Rows.Where(p => p.Appearances > 0 && p.Goals + p.Assists > 0)
                    .OrderByDescending(p => p.Goals + p.Assists).ThenByDescending(p => p.Goals)
                    .Take(_rxGraphics ? 5 : 10).ToArray();
                if (scorers.Length == 0) RxEmpty(list);
                for (int i = 0; i < scorers.Length; ++i)
                {
                    var p = scorers[i];
                    var row = RxLedgerLine(list, i);
                    RxLabel(row, p.Name, 14f, TextColor, true, 1.8f);
                    RxBar(row, (float)(p.Goals + p.Assists) / Math.Max(1, data.MaxContributions), SeasonGold);
                    RxLabel(row, $"{p.Goals}골  {p.Assists}도움", 14f, TextColor, false, 1.2f, true);
                    RxAction(row, () => RxShowPlayer(p));
                }
            }
            RxDetailLink(host, "lineup", "포메이션 상세");
        }

        private void RxXiData(VisualElement left, VisualElement right, Pitch shown, RecapRcx.PlayerPage data)
        {
            PlayerSeason Find(string name)
            {
                if (string.IsNullOrWhiteSpace(name)) return null;
                var hit = data.Rows.Where(r => r.Name == name).ToArray();
                if (hit.Length == 1) return hit[0];
                string last = name.Trim().Split(' ')[^1];
                hit = data.Rows.Where(r => (r.Name ?? "").Trim().Split(' ')[^1] == last).ToArray();
                return hit.Length == 1 ? hit[0] : null;
            }
            var xi = new System.Collections.Generic.List<(PitchPlayer Spot, PlayerSeason P)>();
            for (int i = shown.Lines.Count - 1; i >= 0; --i)
                foreach (var t in shown.Lines[i].OrderBy(t => t.X))
                    if (!string.IsNullOrWhiteSpace(t.Name) && t.Name.Trim() != "-") xi.Add((t, Find(t.Name)));   // v1b F-2: RxLineupField skips these too
            bool slim = RxWidth / Math.Max(1f, TextScale) < 1000f;   // v1b S-2: near the two-column floor drop 나이 + 선발
            var table = RxCard(right, "선발 상세 기록", 0f, "모든 대회");
            if (xi.Count == 0) { RxEmpty(table); return; }   // v1b F-1
            int maxMin = Math.Max(1, xi.Max(x => x.P?.Minutes ?? 0));
            void Head(VisualElement row, bool h, PlayerSeason p, PitchPlayer t)
            {
                Color c = h ? DimColor : TextColor;
                RxLabel(row, h ? "자리" : RcxFmPosition(p?.Position) ?? "", 13f, DimColor, false, 1f);
                RxLabel(row, h ? "선수" : p?.Name ?? t.Name, 14f, h ? DimColor : TextColor, !h, 2.4f);
                if (!slim) RxLabel(row, h ? "나이" : p == null ? "–" : p.Age.ToString(), 14f, h ? DimColor : p?.Age <= 21 ? SeasonGold : c, false, .6f, true);
                RxLabel(row, h ? "경기" : p?.Appearances.ToString() ?? "–", 14f, c, false, .6f, true);
                if (!slim) RxLabel(row, h ? "선발" : p?.Starts?.ToString() ?? "–", 14f, c, false, .6f, true);
                if (h) RxLabel(row, "출전 시간", 13f, DimColor, false, 1.9f, true);
                else
                {
                    var cell = RxLine(row); cell.style.flexGrow = 1.9f; cell.style.flexBasis = 0;
                    RxBar(cell, (p?.Minutes ?? 0) / (float)maxMin, new Color(.75f, .78f, .84f));
                    RxLabel(cell, p == null || p.Minutes <= 0 ? "–" : p.Minutes.ToString("#,0", CultureInfo.InvariantCulture), 14f, c, false, .9f, true);
                }
                RxLabel(row, h ? "득점" : p?.Goals.ToString() ?? "–", 14f, h ? DimColor : p?.Goals > 0 ? SeasonGold : c, false, .6f, true);
                RxLabel(row, h ? "도움" : p?.Assists.ToString() ?? "–", 14f, h ? DimColor : p?.Assists > 0 ? SeasonGold : c, false, .6f, true);
                RxLabel(row, h ? "평점" : p == null ? "–" : RcxRating(p), 14f, h ? DimColor : SeasonInk("good"), !h, .75f, true);
            }
            Head(RxLedgerLine(table, -1), true, null, null);
            for (int i = 0; i < xi.Count; ++i)
            {
                var (t, p) = xi[i];
                var row = RxLedgerLine(table, i, p != null && p == data.Mvp);
                Head(row, false, p, t);
                if (p != null) RxAction(row, () => RxShowPlayer(p));
            }
            var known = xi.Where(x => x.P != null).Select(x => x.P).ToArray();
            if (known.Length > 0)
                RxLabel(RxLine(table, RxRow, 3f), (known.Length < xi.Count ? $"기록 찾은 {known.Length}명 합계  " : "선발 합계  ") + $"{known.Sum(p => p.Minutes):#,0}분  ·  {known.Sum(p => p.Goals)}골  ·  {known.Sum(p => p.Assists)}도움", 14f, DimColor, false, 1f, true);

            // v1b S-1: 올해의 선수 under the pitch (the pitch is shorter than the table), 공격 포인트 full right width.
            var a = RxStack(RxLine(left, 0f, RxGap), 1f);
            var b = RxStack(RxLine(right, 0f, RxGap), 1f);
            if (data.Mvp is { } star)
            {
                var card = RxCard(a, data.Final ? "올해의 선수" : "올해의 선수 후보", 0f, RcxFmPosition(star.Position) ?? "공식전");
                RxLabel(RxLine(card, RxRow + 4f), star.Name, 18f, TextColor, true);
                var pool = data.Rows.Where(r => r.Appearances > 0).ToArray();
                void Pct(string label, Func<PlayerSeason, double> get, string value)
                {
                    double me = get(star);
                    float f = pool.Length == 0 ? 0f : pool.Count(r => get(r) <= me) / (float)pool.Length;
                    var row = RxLine(card, RxRow);
                    RxLabel(row, label, 14f, DimColor, false, .9f);
                    var bar = RxLine(row); bar.style.flexGrow = 2f; bar.style.flexBasis = 0;
                    RxBar(bar, f, f >= .9f ? SeasonGold : new Color(.6f, .66f, .78f));
                    RxLabel(row, Mathf.RoundToInt(f * 100) + "%", 14f, f >= .9f ? SeasonGold : TextColor, false, .6f, true);
                    RxLabel(row, value, 14f, TextColor, false, .7f, true);
                }
                RxLabel(RxLine(card, RxRow - 2f), "선수단 내 백분위", 13f, DimColor);
                Pct("경기", r => r.Appearances, star.Appearances.ToString());
                Pct("출전 시간", r => r.Minutes, star.Minutes.ToString("#,0", CultureInfo.InvariantCulture));
                Pct("득점", r => r.Goals, star.Goals.ToString());
                Pct("도움", r => r.Assists, star.Assists.ToString());
                if (RecapRcx.PlayerPage.Rated(star)) Pct("평점", r => RecapRcx.PlayerPage.Rated(r) ? r.AverageRating : 0, RcxRating(star));
                RxAction(card, () => RxShowPlayer(star));
            }
            else RxEmpty(RxCard(a, "올해의 선수"));
            var list = RxCard(b, "공격 포인트 순위", 0f, "골 · 도움");
            var scorers = data.Rows.Where(p => p.Appearances > 0 && p.Goals + p.Assists > 0)
                .OrderByDescending(p => p.Goals + p.Assists).ThenByDescending(p => p.Goals).Take(9).ToArray();
            if (scorers.Length == 0) RxEmpty(list);
            for (int i = 0; i < scorers.Length; ++i)
            {
                var p = scorers[i];
                var row = RxLedgerLine(list, i, i == 0);
                RxLabel(row, p.Name, 14f, i == 0 ? SeasonGold : TextColor, i == 0, 2f);
                RxLabel(row, p.Goals.ToString(), 14f, TextColor, false, .5f, true);
                RxLabel(row, p.Assists.ToString(), 14f, TextColor, false, .5f, true);
                RxLabel(row, (p.Goals + p.Assists).ToString(), 14f, SeasonGold, true, .5f, true);
                RxAction(row, () => RxShowPlayer(p));
            }
        }

        private void RxLineupField(VisualElement parent, string title, Pitch pitch, Pitch other, bool grow = false)
        {
            if (pitch == null) { RxEmpty(RxCard(parent, title)); return; }
            bool same = other != null && other.Lines.Count == pitch.Lines.Count &&
                Enumerable.Range(0, pitch.Lines.Count).All(i => pitch.Lines[i].Count() == other.Lines[i].Count());
            var card = RxCard(parent, title, 0f, same ? "다른 자리 강조" : null);
            var field = new VisualElement();
            card.Add(field);
            if (_rxGraphics) Try(() => RxXiLegend(card));
            if (grow) { card.style.flexGrow = new StyleFloat(1f); field.style.flexGrow = new StyleFloat(1f); }   // rcx-fill-v2
            for (int i = 0; i < pitch.Lines.Count; ++i)
            {
                var team = pitch.Lines[i].OrderBy(s => s.X).ToArray();
                var peers = same ? other.Lines[i].OrderBy(s => s.X).ToArray() : null;
                // xi-infm-v1 (jacob 12-18 shot '이상하게나온다'): name plates sit on the grass (not full-width bands), no centre circle over
                //   the middle row, bigger faces, second line = rating + goals/assists instead of an unlabelled shirt number.
                // xi-pitch-v2 (jacob 12-19 2560 shot): 데이터형 too gets name plates on the grass (no full-width bars) and taller rows.
                float density = Math.Clamp((RxHeight - 106f) / Math.Max(1, pitch.Lines.Count), 66f, 115f);
                // xi-ring-v1: the ring face needs ~120px a row; a short page keeps 100 and a smaller ring
                float ringRow = Math.Clamp((RxHeight - 130f) / Math.Max(1, pitch.Lines.Count), 100f, 122f), ringBox = ringRow >= 116f ? 64f : 56f;
                var line = RxLine(field, (_rxGraphics ? ringRow : density) * Math.Max(1f, TextScale));
                line.style.justifyContent = new StyleEnum<Justify>(Justify.SpaceAround);
                var shift = RxSideShift(team.Select(s => s.X).ToArray());   // form-one-v1: FM's own column for every man
                float share = team.Length < 2 ? 24f : Math.Min(24f, team.Skip(1).Select((s, k) => s.X - team[k].X).Min() - .5f);
                if (!_rxGraphics) line.style.alignItems = new StyleEnum<Align>(Align.Center);
                if (grow)
                {
                    // m10-fix: start from a small row so the pitch never makes the page taller than the screen
                    line.style.height = new StyleLength(StyleKeyword.Auto);
                    line.style.minHeight = new StyleLength(RxUnit(56f * Math.Max(1f, TextScale)));
                    line.style.flexGrow = new StyleFloat(1f);
                }
                line.style.backgroundColor = new StyleColor(_rxGraphics ? i%2 == 0 ? PitchStripeA : PitchStripeB :
                    Color.Lerp(RxSurface.TitleBg, SeasonInk("good"), i%2 == 0 ? .08f : .05f));
                bool mid = i == pitch.Lines.Count / 2;
                if (mid)
                {
                    line.style.borderTopWidth = new StyleFloat(RxUnit(1f));
                    line.style.borderTopColor = new StyleColor(PitchMarking);
                }
                if (_absolute && !mid && (i == 0 || i == pitch.Lines.Count - 1))
                    Try(() => line.Add(PitchMark(i == 0, false)));
                for (int j = 0; j < team.Length; ++j)
                {
                    var p = team[j];
                    var slot = RxStack(line, 1f, 0f);
                    slot.style.flexGrow = new StyleFloat(0f);
                    slot.style.flexBasis = new StyleLength(StyleKeyword.Auto);
                    slot.style.width = new StyleLength(Length.Percent(share));
                    if (shift[j] != 0f) slot.style.left = new StyleLength(Length.Percent(shift[j]));
                    if (p.Deep) slot.style.top = new StyleLength(RxUnit(10f));
                    slot.style.maxWidth = new StyleLength(RxUnit(_rxGraphics ? 170f : 210f));
                    slot.style.paddingTop = slot.style.paddingBottom = new StyleLength(RxUnit(4f));
                    slot.style.borderTopLeftRadius = slot.style.borderTopRightRadius =
                        slot.style.borderBottomLeftRadius = slot.style.borderBottomRightRadius = new StyleLength(RxUnit(_rxGraphics ? 6f : 4f));
                    if (p.Name == "-" || string.IsNullOrWhiteSpace(p.Name))
                    {
                        // xi-pitch-v2: an unfilled spot says so instead of leaving an empty strip of grass
                        var none = RxLabel(RxLine(slot, 21f * Math.Max(1f, TextScale)), "출전 기준 미달", 13f, DimColor, false);
                        none.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);   // Fable N-3: both pitches
                        continue;
                    }
                    bool diff = same && (p.Name != peers[j].Name || p.Number != peers[j].Number);
                    var plate = diff ? Color.Lerp(RxSurface.TitleBg, SeasonGold, .20f) : RxSurface.TitleBg;
                    if (_rxGraphics) plate.a = diff ? .55f : 0f;   // xi-ring-v1: names sit on the grass, no dark plate
                    slot.style.backgroundColor = new StyleColor(plate);
                    if (diff)
                    {
                        slot.style.borderBottomWidth = new StyleFloat(RxUnit(3f));
                        slot.style.borderBottomColor = new StyleColor(SeasonGold);
                    }
                    var matches = Rx.Players.Rows.Where(q => q.Name == p.Name).Take(2).ToArray();
                    PlayerSeason player = matches.Length == 1 ? matches[0] : null;
                    if (_rxGraphics) RxXiRingFace(slot, p, player, ringBox, diff);
                    void Center(string text, Color ink, bool bold)
                    {
                        var label = RxLabel(RxLine(slot, 21f * Math.Max(1f, TextScale)), text, 14f, ink, bold);
                        if (_right) label.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                    }
                    bool focused = player != null && player == _rcxPlayer;
                    if (focused) slot.style.backgroundColor = new StyleColor(RxSurface.HeadRowBg);
                    var nameLabel = RxLabel(RxLine(slot, 21f * Math.Max(1f, TextScale)), p.Name, 14f, diff || focused ? SeasonGold : _rxGraphics ? Color.white : TextColor, true);
                    if (_right || _rxGraphics) nameLabel.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                    string ga = player == null && p.Goals == 0 && p.Assists == 0 ? "" : $"{p.Goals}골 {p.Assists}도움";
                    // Fable N-1: the stand-in keeper (named in the caption) is marked on his own plate too
                    bool standIn = i == pitch.Lines.Count - 1 && (pitch.Caption ?? "").Contains("GK") && (pitch.Caption ?? "").Contains(p.Name);
                    if (!_rxGraphics) Center((player != null ? RcxRating(player) : p.Rating ?? "평점 없음") + (ga.Length > 0 ? " · " + ga : "") + (standIn ? " · 최다 출전" : ""), DimColor, false);
                    else if (standIn) Center("최다 출전", DimColor, false);
                    if (player != null) RxAction(slot, () => RxShowPlayer(player));
                }
            }
        }


        // xi-ring-v1 (jacob 12-22 KST 시안 C '평점 고리 + 배지', same as the 야고비 홈 card): the ring round the photo is the
        // season FM rating (6.0–8.5), white badge = goals, blue badge = assists (always shown, 0 dimmed), position pill on top,
        // rating pill underneath. Ring textures are baked once per colour and 4% step and kept (at most a few dozen, 36 KB each).
        private readonly System.Collections.Generic.Dictionary<int, Texture2D> _rxRings = new();
        private static readonly Color[] RxRingInk =
        {
            new Color(.39f, .45f, .55f), new Color(.13f, .77f, .42f), new Color(.37f, .70f, .29f),
            new Color(.85f, .64f, .15f), new Color(.88f, .34f, .25f), new Color(.95f, .69f, .20f)
        };
        private static int RxRingTier(double rating, bool mvp) =>
            mvp ? 5 : rating <= 0 ? 0 : rating >= 7.5 ? 1 : rating >= 7.0 ? 2 : rating >= 6.5 ? 3 : 4;

        private Texture2D RxRingTexture(double rating, int tier)
        {
            int step = rating <= 0 ? 0 : (int)Math.Round(Math.Clamp((rating - 6.0) / 2.5, 0.0, 1.0) * 25.0);
            int key = tier * 100 + step;
            if (_rxRings.TryGetValue(key, out var cached) && cached != null) return cached;
            const int size = 96;
            var ink = RxRingInk[tier];
            var pixels = new byte[size * size * 4];
            for (int y = 0; y < size; y++)
            for (int x = 0; x < size; x++)
            {
                float dx = x - 47.5f, dy = y - 47.5f, r = (float)Math.Sqrt(dx * dx + dy * dy);
                float coverage = Math.Clamp(4.2f - Math.Abs(r - 43.5f), 0f, 1f);   // a 7px ring hugging the edge
                if (coverage <= 0f) continue;
                float angle = (float)(Math.Atan2(dx, dy) * 180.0 / Math.PI);       // rows are bottom-up: 0° = top, clockwise
                if (angle < 0f) angle += 360f;
                bool lit = angle < step * 14.4f;
                int i = (y * size + x) * 4;
                pixels[i] = (byte)(lit ? ink.r * 255f : 12f);
                pixels[i + 1] = (byte)(lit ? ink.g * 255f : 15f);
                pixels[i + 2] = (byte)(lit ? ink.b * 255f : 20f);
                pixels[i + 3] = (byte)Math.Round(coverage * (lit ? 255f : 140f));
            }
            Texture2D texture = null;
            Try(() =>
            {
                texture = UploadPicture(null, new ArtworkPixels(size, size, pixels), null, allowNativeFallback: false);
                if (texture == null) return;
                texture.hideFlags = HideFlags.HideAndDontSave;
                texture.wrapMode = TextureWrapMode.Clamp;
                texture.filterMode = FilterMode.Bilinear;
            });
            if (texture != null) _rxRings[key] = texture;
            return texture;
        }

        private static void RxRound(VisualElement e, float radius)
        {
            e.style.borderTopLeftRadius = e.style.borderTopRightRadius =
                e.style.borderBottomLeftRadius = e.style.borderBottomRightRadius = new StyleLength(radius);
        }

        private Label RxXiPill(VisualElement parent, string text, Color back, Color ink, float size, float height, float minWidth)
        {
            var label = RxLabel(parent, text, size, ink, true, 0f);
            label.style.backgroundColor = new StyleColor(back);
            label.style.height = new StyleLength(RxUnit(height));
            label.style.minWidth = new StyleLength(RxUnit(minWidth));
            label.style.paddingLeft = label.style.paddingRight = new StyleLength(RxUnit(5f));
            label.style.paddingTop = label.style.paddingBottom = new StyleLength(0f);
            label.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            RxRound(label, RxUnit(height / 2f));
            var edge = new Color(.06f, .07f, .1f);
            label.style.borderTopWidth = label.style.borderBottomWidth = label.style.borderLeftWidth = label.style.borderRightWidth = new StyleFloat(RxUnit(1.5f));
            label.style.borderTopColor = label.style.borderBottomColor = label.style.borderLeftColor = label.style.borderRightColor = new StyleColor(edge);
            return label;
        }

        private void RxXiRingFace(VisualElement slot, PitchPlayer p, PlayerSeason player, float box, bool diff)
        {
            double rating = player != null && player.Appearances > 0 && player.AverageRating > 0 && PlayerView.Rated(player) ? player.AverageRating
                : double.TryParse(p.Rating, NumberStyles.Float, CultureInfo.InvariantCulture, out var parsed) ? parsed : 0.0;
            int tier = RxRingTier(rating, player != null && player == Rx.Players.Mvp);
            float side = RxUnit(box), inner = box - 10f, pad = RxUnit(5f);
            var holder = new VisualElement();
            holder.style.width = holder.style.height = new StyleLength(side);
            holder.style.flexShrink = new StyleFloat(0f);
            holder.style.alignSelf = new StyleEnum<Align>(Align.Center);
            holder.style.marginTop = new StyleLength(RxUnit(9f));
            holder.style.marginBottom = new StyleLength(RxUnit(11f));
            slot.Add(holder);
            var ring = new VisualElement();
            ring.style.position = new StyleEnum<Position>(Position.Absolute);
            ring.style.left = ring.style.top = new StyleLength(0f);
            ring.style.width = ring.style.height = new StyleLength(side);
            var texture = RxRingTexture(rating, tier);
            if (texture != null) SetPicture(ring, texture);
            else
            {
                // no texture upload on this machine: a plain coloured circle still says the tier
                ring.style.borderTopWidth = ring.style.borderBottomWidth = ring.style.borderLeftWidth = ring.style.borderRightWidth = new StyleFloat(RxUnit(4f));
                ring.style.borderTopColor = ring.style.borderBottomColor = ring.style.borderLeftColor = ring.style.borderRightColor = new StyleColor(RxRingInk[tier]);
                RxRound(ring, side / 2f);
            }
            holder.Add(ring);
            var clip = new VisualElement();
            clip.style.position = new StyleEnum<Position>(Position.Absolute);
            clip.style.left = clip.style.top = new StyleLength(pad);
            clip.style.width = clip.style.height = new StyleLength(RxUnit(inner));
            clip.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden);
            clip.style.backgroundColor = new StyleColor(new Color(.08f, .1f, .13f));
            RxRound(clip, RxUnit(inner / 2f));
            float faceSide = RxUnit(inner);
            var face = player != null ? RcxPlayerPortrait(player, inner) : Shirt(faceSide, faceSide, SeasonGold, p.Number);
            if (face != null) clip.Add(face);
            holder.Add(clip);
            // position on top, centred over the ring
            string pos = player != null ? RcxFmPosition(player.Position) : null;
            if (!string.IsNullOrWhiteSpace(pos))
            {
                var top = new VisualElement();
                top.style.position = new StyleEnum<Position>(Position.Absolute);
                top.style.left = top.style.right = new StyleLength(RxUnit(-20f));
                top.style.top = new StyleLength(RxUnit(-9f));
                top.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                top.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
                holder.Add(top);
                RxXiPill(top, pos, new Color(.06f, .07f, .1f), Color.white, 10.5f, 16f, 0f);
            }
            // rating under the ring, in the ring colour
            var under = new VisualElement();
            under.style.position = new StyleEnum<Position>(Position.Absolute);
            under.style.left = under.style.right = new StyleLength(RxUnit(-20f));
            under.style.bottom = new StyleLength(RxUnit(-11f));
            under.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            under.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            holder.Add(under);
            string shown = rating > 0 ? rating.ToString("0.0", CultureInfo.InvariantCulture) + (tier == 5 ? "★" : "") : "–";
            RxXiPill(under, shown, RxRingInk[tier], new Color(.05f, .1f, .06f), 12.5f, 19f, 34f);
            // goals (white, left) and assists (blue, right); 0 stays, dimmed
            void Badge(int n, bool goals)
            {
                // xi-ring-v1d (jacob 12-22 KST 시안 B '공 · 축구화 그림'): ball + number on the left = goals, number + boot on the right = assists
                var back = goals ? Color.white : new Color(.35f, .66f, 1f);
                var ink = goals ? new Color(.07f, .07f, .07f) : new Color(.02f, .09f, .17f);
                var b = new VisualElement();
                b.style.position = new StyleEnum<Position>(Position.Absolute);
                b.style.top = new StyleLength(RxUnit(2f));
                if (goals) b.style.left = new StyleLength(RxUnit(-22f)); else b.style.right = new StyleLength(RxUnit(-22f));
                b.style.height = new StyleLength(RxUnit(22f));
                b.style.paddingLeft = b.style.paddingRight = new StyleLength(RxUnit(4f));
                b.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
                b.style.alignItems = new StyleEnum<Align>(Align.Center);
                b.style.backgroundColor = new StyleColor(back);
                RxRound(b, RxUnit(11f));
                var edge = new Color(.06f, .07f, .1f);
                b.style.borderTopWidth = b.style.borderBottomWidth = b.style.borderLeftWidth = b.style.borderRightWidth = new StyleFloat(RxUnit(1.5f));
                b.style.borderTopColor = b.style.borderBottomColor = b.style.borderLeftColor = b.style.borderRightColor = new StyleColor(edge);
                if (n == 0) b.style.opacity = new StyleFloat(.4f);
                holder.Add(b);
                var icon = RxXiIcon(goals);
                VisualElement pic = null;
                if (icon != null)
                {
                    pic = new VisualElement();
                    pic.style.width = new StyleLength(RxUnit(goals ? 13f : 15f));
                    pic.style.height = new StyleLength(RxUnit(goals ? 13f : 15f));   // the boot sits centred in a square texture
                    pic.style.flexShrink = new StyleFloat(0f);
                    SetPicture(pic, icon);
                }
                if (goals && pic != null) { pic.style.marginRight = new StyleLength(RxUnit(3f)); b.Add(pic); }
                var num = RxLabel(b, n.ToString(CultureInfo.InvariantCulture) + (pic == null ? (goals ? "골" : "도움") : ""), 12.5f, ink, true, 0f);
                num.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                num.style.paddingTop = num.style.paddingBottom = num.style.paddingLeft = num.style.paddingRight = new StyleLength(0f);
                if (!goals && pic != null) { pic.style.marginLeft = new StyleLength(RxUnit(3f)); b.Add(pic); }
            }
            Badge(p.Assists, false);
            Badge(p.Goals, true);
        }

        // xi-ring-v1d: the two badge icons, drawn once (ball 20×20, boot 22×16 in the web SVG's units), kept for the session.
        private Texture2D _rxBall, _rxBoot;
        private Texture2D RxXiIcon(bool ball)
        {
            var have = ball ? _rxBall : _rxBoot;
            if (have != null) return have;
            const int size = 64;
            float unit = ball ? size / 20f : size / 22f, lift = ball ? 0f : (size - 16f * unit) / 2f;
            var dark = ball ? new Color(.07f, .07f, .07f) : new Color(.02f, .09f, .17f);
            (float X, float Y)[] pent = { (10f, 5.6f), (13.4f, 8.1f), (12.1f, 12.1f), (7.9f, 12.1f), (6.6f, 8.1f) };
            (float X, float Y)[][] spokes = { new[] { (10f, 1f), (10f, 5.6f) }, new[] { (13.4f, 8.1f), (18.2f, 6.5f) }, new[] { (12.1f, 12.1f), (15f, 16.2f) },
                new[] { (7.9f, 12.1f), (5f, 16.2f) }, new[] { (6.6f, 8.1f), (1.8f, 6.5f) } };
            (float X, float Y)[] boot = { (3f, 1f), (9f, 1f), (10f, 7f), (19f, 10f), (20.6f, 11.2f), (20.6f, 13f), (18f, 14f), (2f, 14f), (.8f, 13.4f), (.6f, 12.2f) };
            static bool Inside((float X, float Y)[] poly, float x, float y)
            {
                bool on = false;
                for (int i = 0, j = poly.Length - 1; i < poly.Length; j = i++)
                    if ((poly[i].Y > y) != (poly[j].Y > y) && x < (poly[j].X - poly[i].X) * (y - poly[i].Y) / (poly[j].Y - poly[i].Y) + poly[i].X) on = !on;
                return on;
            }
            static float Seg(float x, float y, (float X, float Y) a, (float X, float Y) b)
            {
                float vx = b.X - a.X, vy = b.Y - a.Y, t = Math.Clamp(((x - a.X) * vx + (y - a.Y) * vy) / (vx * vx + vy * vy), 0f, 1f);
                float dx = x - (a.X + t * vx), dy = y - (a.Y + t * vy);
                return (float)Math.Sqrt(dx * dx + dy * dy);
            }
            var pixels = new byte[size * size * 4];
            for (int py = 0; py < size; py++)
            for (int px = 0; px < size; px++)
            {
                int white = 0, black = 0;
                for (int sy = 0; sy < 3; sy++)
                for (int sx = 0; sx < 3; sx++)
                {
                    // rows are bottom-up: flip so the drawing matches the web icon
                    float x = (px + (sx + .5f) / 3f) / unit, y = (size - 1 - py + (sy + .5f) / 3f - lift) / unit;
                    if (ball)
                    {
                        float r = (float)Math.Sqrt((x - 10f) * (x - 10f) + (y - 10f) * (y - 10f));
                        if (r > 9.8f) continue;
                        bool ink = r > 8.2f || Inside(pent, x, y) || spokes.Any(s2 => Seg(x, y, s2[0], s2[1]) < .6f);
                        if (ink) black++; else white++;
                    }
                    else
                    {
                        bool studs = y >= 14f && y <= 16f && new[] { 4f, 9f, 14f, 18f }.Any(c => Math.Abs(x - c) < .8f);
                        if (Inside(boot, x, y) || studs) black++;
                    }
                }
                int hit = white + black;
                if (hit == 0) continue;
                float k = black / (float)hit;
                var c = ball ? Color.Lerp(Color.white, dark, k) : dark;
                int o = (py * size + px) * 4;
                pixels[o] = (byte)(c.r * 255f); pixels[o + 1] = (byte)(c.g * 255f); pixels[o + 2] = (byte)(c.b * 255f);
                pixels[o + 3] = (byte)Math.Round(hit / 9f * 255f);
            }
            Texture2D texture = null;
            Try(() =>
            {
                texture = UploadPicture(null, new ArtworkPixels(size, size, pixels), null, allowNativeFallback: false);
                if (texture == null) return;
                texture.hideFlags = HideFlags.HideAndDontSave;
                texture.wrapMode = TextureWrapMode.Clamp;
                texture.filterMode = FilterMode.Bilinear;
            });
            if (ball) _rxBall = texture; else _rxBoot = texture;
            return texture;
        }

        private void RxXiLegend(VisualElement card)
        {
            var row = RxLine(card, 18f);
            row.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            RxLabel(row, "사진 둘레 고리 = 평점 (6.0~8.5)", 11.5f, DimColor, false, 0f);
        }

        private void BookPlayers(VisualElement host)
        {
            var players = Rx.Players.Rows.OrderByDescending(p => p.Appearances).ThenByDescending(p => p.Minutes).ToArray();
            if (_rxPlayerDetails || players.Length == 0) { RxSquadView(host); return; }
            var active = players.Where(p => p.Appearances > 0).ToArray();
            var selected = _rcxPlayer ?? active.OrderByDescending(p => p.Goals).ThenByDescending(p => p.Assists).FirstOrDefault() ?? players[0];
            _rcxPlayer = selected;
            var rated = active.Where(p => p.AverageRating > 0 && PlayerView.Rated(p)).ToArray();
            double mean = rated.Length > 0 ? rated.Average(p => p.AverageRating) : 0;
            int max = Math.Max(1, players.Max(p => p.Minutes));
            var pitches = Rx.Doc.Sections.Where(s => s.Id == "lineup").SelectMany(s => s.Blocks).OfType<Pitch>()
                .Where(q => q.Lines.Count > 0).ToArray();
            var chosen = pitches.FirstOrDefault(p => (p.Caption ?? "").Contains("베스트") ||
                (p.Caption ?? "").IndexOf("best", StringComparison.OrdinalIgnoreCase) >= 0) ?? pitches.FirstOrDefault();
            var split = RxLine(host, 0f, RxGap);
            bool fill = RxFillPage(host, split);
            var main = RxStack(split, 2.5f);
            bool paired = BookWidth >= (chosen == null ? 740f : 1000f) && players.Length > 15;
            var grid = RxLine(main);
            if (fill) { grid.style.flexGrow = new StyleFloat(1f); grid.style.alignItems = new StyleEnum<Align>(Align.Stretch); }
            int count = paired ? (players.Length + 1) / 2 : players.Length;
            for (int part = 0; part < (paired ? 2 : 1); part++)
            {
                int start = part * count, end = Math.Min(start + count, players.Length);
                var lane = RxStack(grid, 1f, part == 0 ? 0f : RxGap);
                var card = RxCard(lane, part == 0 ? "선수단 전체" : "선수단 · 계속", 0f, $"출전순  {start+1}–{end}");
                if (fill) card.style.flexGrow = new StyleFloat(1f);
                for (int i = start - 1; i < end; ++i)
                {
                    bool head = i < start;
                    var p = head ? null : players[i];
                    bool pick = selected == p;
                    var line = RxLedgerLine(card, i - start, pick);
                    if (fill && !head) RxGrowRow(line);
                    var ink = pick ? SeasonGold : head ? DimColor : TextColor;
                    BookCell(line, head ? "선수" : p.Name, 3.75f, false, ink, !head);
                    BookCell(line, head ? "출전" : p.Appearances.ToString(), .85f, true, ink);
                    BookCell(line, head ? "분" : p.Minutes == 0 && p.Appearances > 0 ? "미확인" :
                        p.Minutes.ToString("N0"), 1.35f, true, DimColor);
                    if (BookWidth >= 1030f)
                    {
                        var meter = RxStack(line, 1f, 4f);
                        if (!head) RxBar(RxLine(meter, 6f), p.Minutes / (float)max, pick ? SeasonGold : DimColor);
                    }
                    BookCell(line, head ? "골" : p.Goals.ToString(), .65f, true, ink);
                    BookCell(line, head ? "도움" : p.Assists.ToString(), .95f, true, ink);
                    bool valid = !head && p.Appearances > 0 && p.AverageRating > 0 && PlayerView.Rated(p);
                    var arrow = valid && p.AverageRating > mean ? "▲ " : valid && p.AverageRating < mean ? "▼ " : "";
                    RxLabel(line, head ? "평점" : valid ? arrow + RcxRating(p) : "평점 없음", 12f,
                        valid ? SeasonInk(p.AverageRating >= mean ? "good" : "bad") : DimColor, valid, 1.95f, true);
                    if (!head) RxAction(line, () => RcxChoosePlayer(p));
                }
            }
            var bottom = RxLine(main, 0f, RxGap);
            if (active.Length > 0)
            {
                int high = active.Max(p => p.Goals);
                var joint = active.Where(p => p.Goals == high).ToArray();
                if (high > 0)
                {
                    var scorers = RxCard(RxStack(bottom), joint.Length > 1 ? "공동 득점 선두" : "득점 선두");
                    var strip = RxLine(scorers, 48f);
                    BookValue(strip, high + "골");
                    var names = RxStack(strip, 1.8f);
                    foreach (var p in joint.Take(2)) BookCell(RxLine(names, RxLedgerHeight), p.Name, 1f, false,
                        p == selected ? SeasonGold : TextColor, true);
                }
            }
            var profile = RxCard(RxStack(bottom, 1.1f, bottom.childCount > 0 ? RxGap : 0f), selected.Name);
            var values = Rx.Data.PastPlayers.Where(p => p.Players != null)
                .Select(p => (Year: p.Season, Hits: p.Players.Where(q => q.Name == selected.Name &&
                    (selected.PersonId == null || selected.PersonId == q.PersonId)).Take(2).ToArray()))
                .Where(p => p.Hits.Length == 1).Take(8).Reverse().ToArray();
            var detail = RxLine(profile, RxLedgerHeight);
            if (values.Length > 1)
            {
                BookCell(detail, "시즌별 골", 1f, false, DimColor);
                BookSpark(detail, values.Select(v => v.Hits[0].Goals).ToArray(), SeasonGold);
                BookCell(detail, values[^1].Hits[0].Goals + "골", .75f, true, SeasonGold);
            }
            else BookCell(detail, $"{selected.Appearances}경기   {selected.Goals}골   {selected.Assists}도움");
            RxButton(RxLine(profile, RxRow), "선수 상세  ›", () => RxShowPlayer(selected), false, 1f);
            if (BookWidth >= 850f && max > 1)
            {
                var minutes = RxCard(RxStack(bottom, 1f, RxGap), "출전 시간 상위");
                int n = 0;
                foreach (var p in active.Where(p => p.Minutes > 0).OrderByDescending(p => p.Minutes).Take(2 + BookMore / 3))
                {
                    var row = RxLedgerLine(minutes, n++, p == selected);
                    BookCell(row, p.Name, 2.7f);
                    RxBar(row, p.Minutes / (float)max, SeasonGold);
                    BookCell(row, p.Minutes.ToString("N0"), 1.3f, true, SeasonGold);
                }
            }
            if (chosen != null)
            {
                var side = BookWidth >= 850 ? RxStack(split, 1f, RxGap) : main;
                RxLineupField(side, chosen.Caption ?? "선발 배치", chosen, null, fill && side != main);
            }
            if (rated.Length > 0)
                RxLabel(RxLine(main, RxRow), $"막대는 출전 시간   ·   ▲▼ 평점 보유 선수 {rated.Length}명 평균 {mean:0.00} 대비", 12f, DimColor);
            if (BookMore >= 4) RcxPlayerProfile(main, Rx.Players, selected);
        }


    }
}
