using System;
using System.Linq;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // The boxes of a finished season: both halves side by side, the grades and the three games.
    internal sealed partial class ReportPanel
    {
        // Every league game must be there in order, or the halves would be cut in the wrong place.
        private bool A3EndSeries(out MatchResult[] games, out int?[] places)
        {
            var flow = Rx.Flow;
            games = flow.Matches;
            places = flow.HasPositions && flow.Rounds.Length == games.Length
                ? flow.Rounds.Select(r => r.Position).ToArray() : null;
            // The table has the last word on the final place.
            if (places != null && places.Length > 0 && Rx.Cover.Position is int final && final > 0) places[^1] = final;
            return (Rx.Cover.Final || Rx.Data.SeasonComplete) && games.All(m => m.Date.HasValue) &&
                (Rx.Cover.Total == null || games.Length == Rx.Cover.Total.Played);
        }

        private void A3Halves(VisualElement host, MidRecap.HalfSide first, MidRecap.HalfSide second)
        {
            var card = A3MidCard(host, "전반기와 후반기", first.Played == second.Played
                ? first.Played + "경기씩" : first.Played + "경기와 " + second.Played + "경기");
            var band = RxLine(card, 0f);
            band.style.backgroundColor = new StyleColor(RxSurface.TitleBg);
            Pad(band, RxUnit(12f), RxUnit(8f));
            A3Mark(band);
            var said = RxStack(band, 1f);
            A3MidText(said, MidRecap.HalvesLine(first, second), 20f, TextColor, true);
            A3MidText(said, MidRecap.HalvesPace(first, second), 14f, DimColor);
            double delta = Math.Round(second.Ppg, 2) - Math.Round(first.Ppg, 2);
            if (Math.Abs(delta) >= .005)
                RxLabel(band, (delta > 0 ? "▲ " : "▼ ") + MidRecap.Rate(Math.Abs(delta)), 24f, delta > 0 ? A3Win : A3Loss, true, 0f, true);

            var grey = Color.Lerp(TitleBg, DimColor, .75f);
            var head = RxLine(card, 28f, 4f);
            void Head(string text, Color ink, TextAnchor side, float grow)
            {
                var label = RxLabel(head, text, 16f, ink, true, grow);
                label.style.unityTextAlign = new StyleEnum<TextAnchor>(side);
            }
            Head("전반기", DimColor, TextAnchor.MiddleRight, 1f);
            Head("", DimColor, TextAnchor.MiddleCenter, .55f);
            Head("후반기", SeasonGold, TextAnchor.MiddleLeft, 1f);

            // One bar of a pair; the empty part keeps both bars starting at the middle.
            void Half(VisualElement row, string text, double share, bool better, bool left)
            {
                var side = RxLine(RxStack(row, 1f), 0f);
                void Value()
                {
                    var value = RxLabel(side, text, 16f, better ? TextColor : DimColor, better, 0f);
                    RxFixed(value, 64f);
                    value.style.unityTextAlign = new StyleEnum<TextAnchor>(left ? TextAnchor.MiddleLeft : TextAnchor.MiddleRight);
                }
                var rail = new VisualElement { pickingMode = PickingMode.Ignore };
                rail.style.flexGrow = new StyleFloat(1f);
                rail.style.minWidth = new StyleLength(0f);
                rail.style.height = new StyleLength(RxUnit(12f));
                rail.style.alignSelf = new StyleEnum<Align>(Align.Center);
                rail.style.alignItems = new StyleEnum<Align>(left ? Align.FlexEnd : Align.FlexStart);
                var fill = new VisualElement { pickingMode = PickingMode.Ignore };
                fill.style.height = new StyleLength(RxUnit(12f));
                fill.style.width = new StyleLength(Length.Percent(100f * (float)Math.Clamp(share, 0d, 1d)));
                fill.style.backgroundColor = new StyleColor(left ? grey : SeasonGold);
                rail.Add(fill);
                if (left) { Value(); side.Add(rail); } else { side.Add(rail); Value(); }
            }
            void Pair(string name, double a, double b, Func<double, string> text, bool high = true)
            {
                var row = A3MidRow(card, 34f);
                double top = Math.Max(a, b);
                if (top <= 0) top = 1;
                Half(row, text(a), a / top, high ? a >= b : a <= b, true);
                var middle = RxLabel(row, name, 14f, TextColor, true, .55f);
                middle.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                Half(row, text(b), b / top, high ? b >= a : b <= a, false);
            }
            string Whole(double x) => ((int)x).ToString();
            Pair("승점", first.Points, second.Points, x => Whole(x) + "점");
            Pair("승리", first.Won, second.Won, x => Whole(x) + "승");
            Pair("득점", first.For, second.For, x => Whole(x) + "골");
            Pair("실점", first.Against, second.Against, x => Whole(x) + "골", false);
            if (first.HomePpg is double h1 && second.HomePpg is double h2) Pair("홈 경기당", h1, h2, MidRecap.Rate);
            if (first.AwayPpg is double a1 && second.AwayPpg is double a2) Pair("원정 경기당", a1, a2, MidRecap.Rate);
        }

        private void A3EndForm(VisualElement host) =>
            A3FormCard(host, "후반기에 달라진 선수", MidRecap.Form(Rx.Data, MidRecap.Middle(Rx.Data.Season)));

        private void A3EndGrades(VisualElement host)
        {
            if (!Rx.Cover.Final && !Rx.Data.SeasonComplete) return;
            A3PlacesCard(host, "시즌 성적표", MidRecap.FinalPlaces(Rx.Data, LiveHub.StatsFor(Rx.Data.Date)), true);
        }

        private void A3EndTurns(VisualElement host)
        {
            if (!A3EndSeries(out var games, out var places)) return;
            var turns = MidRecap.SeasonTurns(games, places);
            if (turns.Length < 2) return;
            // what-if-v1 (jacob 12-28): the place the table would have shown had that one match gone the other way
            var what = A3WhatIfTable(new A3Race(Rx).Table); int ended = Rx.Cover.Position ?? 0;
            string Else(MatchResult g) => SeasonFate.Otherwise(what, g.Opponent, g.GoalsFor, g.GoalsAgainst) is > 0 and var at && at != ended ? (g.Outcome == 'L' ? "이겼다면 " : "졌다면 ") + at + "위" : null;
            if (_a3Rec != null)   // recap-draw-v4
            {
                A3RecAdd(host, new BoardArt.PageBox
                {
                    Kind = BoardArt.BoxKind.Turns, Title = "시즌을 바꾼 " + (turns.Length == 2 ? "두 경기" : "세 경기"), Hint = "리그",
                    Turns = turns.Select(t => (t.Match.Opponent, t.Note, RxFlowScore(t.Match) + " " + RxFlowResult(t.Match.Outcome), t.Match.Outcome,
                        A3Join(Else(t.Match) ?? RxFlowVenue(t.Match), t.Match.Date?.ToString("M월 d일"), t.Round + "번째 경기"))).ToArray(),
                });
                return;
            }
            var card = RxCard(host, "시즌을 바꾼 " + (turns.Length == 2 ? "두 경기" : "세 경기"), host.childCount == 0 ? 0f : RxGap, "리그");
            var line = A3Columns == 1 ? null : RxLine(card, 0f);
            foreach (var t in turns)
            {
                var g = t.Match;
                var ink = g.Outcome == 'W' ? A3Win : g.Outcome == 'L' ? A3Loss : TextColor;
                var box = line == null ? RxLine(card, 0f, 6f) : RxLine(RxStack(line, 1f, line.childCount == 0 ? 0f : RxGap), 0f);
                box.style.backgroundColor = new StyleColor(RxSurface.TileBg);
                box.style.borderLeftColor = new StyleColor(ink);
                box.style.borderLeftWidth = new StyleFloat(RxUnit(4f));
                Pad(box, RxUnit(12f), RxUnit(8f));
                A3Badge(box, g.Opponent, 44f);
                var text = RxStack(box, 1f, 12f);
                RxLabel(A3MidLine(text, 24f), t.Note, 16f, TextColor, true).tooltip = t.Note;
                RxLabel(A3MidLine(text, 34f), RxFlowScore(g) + " " + RxFlowResult(g.Outcome), 24f, ink, true);
                string where = RxWidth < 960f
                    ? A3Join(g.Opponent, g.Date?.ToString("M월 d일")) : A3Join(g.Opponent, Else(g) ?? RxFlowVenue(g), g.Date?.ToString("M월 d일"), t.Round + "번째 경기");
                RxLabel(A3MidLine(text, 20f), where, 14f, DimColor).tooltip = where;
            }
        }
    }
}
