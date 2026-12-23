using System;
using System.Globalization;
using System.Linq;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private float RxHomeSize => RxWide ? 19f : RxSmall ? 14f : 16f;

        // The same retained view serves Ctrl+F6 and the recap-only popup.
        // No additional ticker, reader, web service or selection state.
        private void RcxHomePage(VisualElement host)
        {
            var v = Rx.Home;
            var header = RxLine(host, RxRow);
            string who = string.Join("   ·   ", new[] { v.Club, Rx.Data.Division, Rx.Doc.Season }
                .Where(s => !string.IsNullOrWhiteSpace(s)));
            RxLabel(header, who.Length == 0 ? "홈 리포트" : who, RxHomeSize + 2f, SeasonGold, true);
            RxButton(header, "순위와 대회  ›", () => RxOpen(1));   // rc3 deck: flow sits on 순위·대회

            float usable = RxWidth / Math.Max(1f, TextScale);
            int across = usable >= 1120f ? 3 : usable >= 770f ? 2 : 1;
            float upper = RxSmall ? 224f : RxWide ? 458f : 350f;
            float lower = RxSmall ? 218f : RxWide ? 438f : 340f;
            float spare = across < 3 || RxSmall ? 0f :
                Math.Max(0f, RxHeight - RxRow - 4 * RxGap - upper - lower) / 2f;
            // Shrink sparse reports to content. Do not stretch a "no data" message
            // across a whole column when only the neighbouring card has data.
            VisualElement band = null;
            VisualElement Card(int i, string name, string hint, bool populated)
            {
                int column = i % across;
                if (column == 0) band = RxLine(host, 0f, RxGap);
                float weight = across != 3 ? 1f : column == 0 ? 38f : column == 1 ? 34f : 28f;
                var card = RxCard(RxStack(band, weight, column == 0 ? 0f : RxGap), name, 0f, hint);
                if (across == 3 && populated)
                {
                    card.style.minHeight = new StyleLength(RxUnit((i < 3 ? upper : lower) + spare));
                    card.style.justifyContent = new StyleEnum<Justify>(Justify.SpaceBetween);
                    card.style.flexGrow = new StyleFloat(1f);
                }
                return card;
            }

            RxHomeClub(Card(0, "목표와의 거리", v.Rail.Length == 0 ? null : v.Rail.Length + "팀", v.Rail.Length > 0), v);
            RxHomeSides(Card(1, "홈 요새 · 원정 군단", "공식전", v.Home.Played + v.Away.Played > 0), v);
            RxHomeMonths(Card(2, "시즌 흐름", "공식전", v.Months.Length > 0), v);
            int n = v.Recent.Length;
            RxHomeRecent(Card(3, n == 0 ? "최근 경기" : $"최근 {n}경기", n == 0 ? "리그" : "리그 · 오른쪽이 최신", n > 0), v);
            RxHomeSquad(Card(4, "선수단 확인", null, v.HasSquad), v);
            RxHomeAwards(Card(5, "이달 평점과 수상", null, Rx.Data.Date.HasValue), v);
        }

        private void RxHomeText(VisualElement parent, string text, Color ink, bool bold = false, float extra = 0f)
        {
            // A flex row with a minimum rather than a fixed height lets names,
            // translated goals and award text wrap without pushing over the next row.
            var row = RxLine(parent);
            row.style.minHeight = new StyleLength(RxUnit(RxRow));
            var label = RxLabel(row, text, RxHomeSize + extra, ink, bold);
            if (_wrap) label.style.whiteSpace = _wrapNormal;
        }

        private void RxHomeClub(VisualElement card, RecapRcx.HomeView v)
        {
            if (!string.IsNullOrWhiteSpace(v.Club)) RxHomeText(card, v.Club, TextColor, true, 1f);
            if (v.Position.HasValue || v.Points.HasValue)
            {
                float size = RxSmall ? 32f : RxWide ? 52f : 40f;
                var stats = RxLine(card, Math.Max(1f, TextScale) * (size + 13f));
                if (v.Position is int place) RxLabel(stats, place + "위   ", size, TextColor, true, 0f);
                if (v.Points is int points) RxLabel(stats, points + "점", size, SeasonGold, true);
            }
            if (string.IsNullOrWhiteSpace(v.Goal))
                RxHomeText(card, "확인된 이사회 리그 목표가 없어요.", DimColor);
            else
            {
                RxHomeText(card, "이사회 목표   " + v.Goal, DimColor);
                if (v.Target is int aim && v.Position is int here)
                {
                    int distance = aim - here;
                    string message = distance == 0 ? "현재 순위와 같아요" :
                        $"현재 {Math.Abs(distance)}계단 " + (distance > 0 ? "위" : "아래");
                    RxHomeText(card, $"목표 {aim}위 추정   ·   " + message, SeasonInk(distance >= 0 ? "good" : "bad"), true);
                }
                else RxHomeText(card, "목표와 현재 순위를 비교할 정보가 부족해요.", DimColor);
            }
            if (v.Rail.Length == 0)
            {
                RxHomeText(card, "전체 순위표가 확인되지 않아 순위 띠를 표시할 수 없어요.", DimColor);
                return;
            }

            int n = v.Rail.Length;
            var track = RxLine(card, RxWide ? 34f : 21f, 3f);
            track.style.alignItems = new StyleEnum<Align>(Align.Stretch);
            for (int i = 0; i < n; ++i)
            {
                int rank = i + 1;
                var lane = RxStack(track, 1f, i > 0 ? 2f : 0f);
                lane.style.borderTopWidth = new StyleFloat(RxUnit(3f));
                lane.style.borderTopColor = new StyleColor(v.Target == rank ? TextColor : TitleBg);
                var stripe = new VisualElement();
                stripe.style.flexGrow = new StyleFloat(1f);
                stripe.style.marginTop = new StyleLength(RxUnit(2f));
                stripe.style.backgroundColor = new StyleColor(v.Position == rank ? SeasonGold :
                    string.IsNullOrEmpty(v.Rail[i]) ? CardBorder : ZoneColor(v.Rail[i]));
                lane.Add(stripe);
            }
            // Keep each tick under its own cell. On dense tables the headline
            // still shows our numeric rank even if a two-digit tick would clip.
            var key = n <= 24 ? RxLine(card, RxRow) : null;
            for (int rank = 1; key != null && rank <= n; ++rank)
            {
                var cell = RxStack(key, 1f, rank == 1 ? 0f : 2f);
                bool mine = v.Position == rank;
                if (!(mine || rank == 1 || rank == n || rank % 6 == 0)) continue;
                var tick = RxLabel(RxLine(cell, RxRow), rank.ToString(CultureInfo.InvariantCulture),
                    RxSmall ? 14f : RxHomeSize, mine ? SeasonGold : DimColor, mine);
                if (_right) tick.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            }
            if (key == null) RxHomeText(card, $"1위부터 {n}위까지   ·   우리 {v.Position}위", DimColor);

            string ZoneName(string zone) => zone switch
            {
                "champion" => "우승", "up" => "승격", "playoff" => "플레이오프", "down" => "강등",
                "europe" => "대륙 대회", "europe2" => "대륙 대회 2", "europe3" => "대륙 대회 3", _ => null
            };
            var zones = v.Rail.Distinct().Where(z => ZoneName(z) != null).ToArray();
            if (zones.Length == 0 && !v.Target.HasValue) return;
            var legend = RxLine(card);
            legend.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap);
            if (v.Target.HasValue) RxLabel(legend, "━ 목표선(추정)   ", RxHomeSize, TextColor, true, 0f);
            foreach (string zone in zones)
            {
                RxLabel(legend, "■ ", RxHomeSize, ZoneColor(zone), false, 0f);
                RxLabel(legend, ZoneName(zone) + "   ", RxHomeSize, DimColor, false, 0f);
            }
        }

        private static string RxHomeNumber(double value) => value.ToString("0.00", CultureInfo.InvariantCulture);
        private static Color RxHomeInk(char result) => SeasonInk(result == 'W' ? "good" : result == 'L' ? "bad" : "neutral");

        private void RxHomeScores(VisualElement parent, MatchResult[] matches, bool showOutcome)
        {
            var band = RxLine(parent, RxRow, 2f);
            for (int i = 0; i < matches.Length; ++i)
            {
                var game = matches[i];
                var item = RxStack(band, 1f, i == 0 ? 0f : 2f);
                string outcome = game.Outcome == 'W' ? "승" : game.Outcome == 'L' ? "패" : "무";
                var line = RxLine(item, RxRow);
                line.style.backgroundColor = new StyleColor(TileBg);
                var label = RxLabel(line, $"{game.GoalsFor}–{game.GoalsAgainst}" + (showOutcome ? " " + outcome : ""),
                    RxHomeSize, RxHomeInk(game.Outcome), true);
                if (_right) label.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            }
        }

        private void RxHomeSides(VisualElement card, RecapRcx.HomeView v)
        {
            if (v.Home.Played + v.Away.Played == 0)
            {
                RxHomeText(card, "홈과 원정 공식전 기록이 없어요.", DimColor);
                return;
            }
            var pair = RxLine(card);
            pair.style.flexGrow = new StyleFloat(1f);
            Side("홈", v.Home, 0f);
            Side("원정", v.Away, RxGap);

            void Side(string name, RecapRcx.HomeSide site, float gap)
            {
                var column = RxStack(pair, 1f, gap);
                if (site.Played == 0)
                {
                    RxHomeText(column, name + " 공식전 기록이 없어요.", DimColor);
                    return;
                }
                column.style.justifyContent = new StyleEnum<Justify>(Justify.SpaceBetween);
                RxHomeText(column, name + " 승률", DimColor, true);
                RxLabel(RxLine(column, RxRow * 1.35f), site.WinPercent + "%", RxWide ? 37f : RxSmall ? 26f : 32f, TextColor, true);
                var result = RxLine(column, RxRow);
                RxLabel(result, $"{site.Won}승 {site.Drawn}무 {site.Lost}패", RxHomeSize, TextColor, true);
                RxLabel(result, RxHomeNumber(site.Ppg) + "점", RxHomeSize, DimColor, false, 0f, true);
                if (site.Recent.Length > 0) RxHomeScores(column, site.Recent, false);
                int steps = site.Level.HasValue ? site.Level.Value + 1 : site.LeaguePlayed;
                var meter = RxLine(column, RxWide ? 10f : 6f, RxGap);
                meter.style.alignItems = new StyleEnum<Align>(Align.Stretch);
                for (int i = 0; i < 5; ++i)
                    RxStack(meter, 1f, i == 0 ? 0f : 3f).style.backgroundColor =
                        new StyleColor(i >= steps ? CardBorder : site.Level.HasValue ? SeasonGold : DimColor);
                var grade = RxLine(column, RxRow, 3f);
                RxLabel(grade, site.Level.HasValue ? site.Grade : "리그 등급 준비", RxHomeSize, SeasonGold, true);
                RxLabel(grade, site.Level.HasValue ? $"{steps} / 5" : $"{steps}/5경기", RxHomeSize, DimColor, false, 0f, true);
            }
            RxHomeText(card, "승점은 경기당 평균 · 등급은 리그 5경기부터", DimColor);
        }

        private void RxHomeMonths(VisualElement card, RecapRcx.HomeView v)
        {
            if (v.Months.Length == 0)
            {
                RxHomeText(card, "날짜가 확인된 공식전이 없어요.", DimColor);
                return;
            }
            var months = RxLine(card);
            months.style.flexGrow = new StyleFloat(1f);
            for (int i = 0; i < v.Months.Length; ++i)
            {
                var m = v.Months[i];
                var tile = RxStack(months, 1f, i == 0 ? 0f : 5f);
                tile.style.backgroundColor = new StyleColor(TileBg);
                tile.style.justifyContent = new StyleEnum<Justify>(Justify.SpaceBetween);
                void Center(string value, Color ink, bool bold)
                {
                    var row = RxLine(tile);
                    row.style.minHeight = new StyleLength(RxUnit(RxRow));
                    var label = RxLabel(row, value, RxHomeSize, ink, bold);
                    if (_wrap) label.style.whiteSpace = _wrapNormal;
                    if (_right) label.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                }
                Center(m.Month + "월", TextColor, true);
                Center(m.Weather, m.Ppg >= 2 ? SeasonInk("good") : m.Ppg < 1 ? SeasonInk("bad") : TextColor, true);
                Center($"{m.Won}승 {m.Drawn}무 {m.Lost}패", DimColor, false);
                if (m.Position is int rank)
                    Center((m.Current ? "현재 " : "월말 ") + rank + "위", m.Current ? SeasonGold : TextColor, true);
                else Center("평균 " + RxHomeNumber(m.Ppg), DimColor, false);
            }

            var footer = RxLine(card, RxRow, RxGap);
            if (v.BestMonth is int best) RxLabel(footer, "최고의 달  " + best + "월", RxHomeSize, SeasonGold, true);
            if (v.Months.Length >= 2 && v.Months[^2].Position is int before && v.Months[^1].Position is int after)
            {
                int shift = before - after;
                var change = shift == 0 ? "리그 순위 유지" : $"리그 {Math.Abs(shift)}계단 " + (shift > 0 ? "상승" : "하락");
                RxLabel(footer, change, RxHomeSize, shift == 0 ? DimColor : SeasonInk(shift > 0 ? "good" : "bad"), true, 1.2f, true);
            }
            else RxLabel(footer, "비교할 순위가 없어요.", RxHomeSize, DimColor, false, 1.2f, true);
        }

        private void RxHomeRecent(VisualElement card, RecapRcx.HomeView v)
        {
            int n = v.Recent.Length;
            if (n == 0)
            {
                RxHomeText(card, v.RecentReason, DimColor);
                return;
            }
            int wins = 0, draws = 0;
            var line = new int[n];
            for (int i = 0; i < n; ++i)
            {
                char result = v.Recent[i].Outcome;
                if (result == 'W') ++wins;
                else if (result == 'D') ++draws;
                line[i] = 3 * wins + draws;
            }
            var totals = RxLine(card, RxRow);
            RxLabel(totals, $"{wins}승 {draws}무 {n - wins - draws}패", RxHomeSize, TextColor, true);
            RxLabel(totals, $"승점 {v.RecentPoints} / {3 * n}점", RxHomeSize, SeasonGold, true, 1f, true);
            if (n >= 2)
            {
                var graph = RxLine(card, RxSmall ? 72f : RxWide ? 186f : 122f, 4f);
                graph.style.flexGrow = new StyleFloat(1f);
                RxCoverPath(graph, line, Math.Max(1, v.RecentPoints), SeasonGold);
            }
            RxHomeScores(card, v.Recent, true);
            double recent = (double)v.RecentPoints / n;
            double diff = Math.Round(recent - v.SeasonPpg, 2, MidpointRounding.AwayFromZero);
            var foot = RxLine(card, RxRow, 4f);
            RxLabel(foot, "경기당 승점", RxHomeSize, DimColor);
            RxLabel(foot, "최근 " + RxHomeNumber(recent), RxHomeSize, TextColor, true);
            RxLabel(foot, "시즌 " + RxHomeNumber(v.SeasonPpg), RxHomeSize, DimColor);
            RxLabel(foot, diff.ToString("+0.00;-0.00;0.00", CultureInfo.InvariantCulture), RxHomeSize,
                diff == 0 ? DimColor : SeasonInk(diff > 0 ? "good" : "bad"), true, .68f, true);
        }

        private void RxHomeSquad(VisualElement card, RecapRcx.HomeView v)
        {
            if (!v.HasSquad)
            {
                RxHomeText(card, "이 결산에 선수단 명단이 없어요.", DimColor);
                return;
            }
            if (v.SharedNames.Length == 0) RxHomeText(card, "같은 성으로 표시되는 선수가 없어요.", DimColor);
            else
            {
                RxHomeText(card, "같은 성 주의", SeasonGold, true);
                foreach (var group in v.SharedNames) RxHomeText(card, group, TextColor, true, 2f);
            }

            var contracts = RxLine(card, RxRow * 1.2f, 4f);
            RxLabel(contracts, "6개월 안에 계약 만료", RxHomeSize, TextColor, true);
            if (v.Contracts is int count)
            {
                RxLabel(contracts, count + "명", RxHomeSize + 6f, count > 0 ? SeasonGold : TextColor, true, 0f, true);
                if (v.UnknownContracts > 0) RxHomeText(card, $"만료일 미확인 {v.UnknownContracts}명은 집계에서 제외했어요.", DimColor);
            }
            else RxHomeText(card, v.ContractReason, DimColor);
            RxHomeText(card, "팀 최다 출전 시간의 30% 이상 · 임대 영입 제외", DimColor);
            RxButton(RxLine(card, RxRow, 5f), "베스트 XI  ›", () => RxSetPeoplePane(1), false, 1f);
        }

        private void RxHomeAwards(VisualElement card, RecapRcx.HomeView v)
        {
            string when = Rx.Data.Date is DateTime today ? today.Month + "월" : "이달";
            if (Rx.Data.Date.HasValue)
            {
                RxHomeText(card, when + " 평점 1위", SeasonGold, true);
                RxHomeText(card, v.Rating, TextColor);
                RxHomeText(card, when + (v.SupplementaryAward ? " 수상 · 추가 기록" : " FM 수상"), SeasonGold, true);
                RxHomeText(card, v.Award, TextColor);
            }
            else RxHomeText(card, "날짜가 없어 이달 평점과 FM 수상을 확인할 수 없어요.", DimColor);
            // A separately published ballot belongs to this report only.
            // Never turn the rating leader or a game award into a ballot winner.
            RxHomeText(card, "야고비 수상 기록", SeasonGold, true);
            string line = null;
            if (_model != null && !PotmLines.TryGetValue(_model, out line) &&
                (_model.Source == null || !PotmLines.TryGetValue(_model.Source, out line)) && _model.Key != null)
                PotmLines.TryGetValue(_model.Key, out line);
            RxHomeText(card, line ?? "이 결산에 연결된 수상 기록이 없어요.", line == null ? DimColor : TextColor);
        }
    }
}
