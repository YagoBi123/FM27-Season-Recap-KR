using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // cast-look-v1 (jacob 12-27 "시즌결산은 1,4만들고"): what chapter 1 of 중계 그래픽 says (BoardArt.RecapAir.cs paints it). Every
    // figure is one the ordinary chapter shows or a count of the league results; nothing is guessed.
    internal sealed partial class ReportPanel
    {
        /// <summary>The club's colour, dark enough for a photo ground.</summary>
        private int A3AirGround()
        {
            if (_model?.Artwork is not { } art) return 0x7a1230;
            var (r, g, b) = art.ClubColor;
            float light = (.30f * r + .59f * g + .11f * b) / 255f, k = light > .42f ? .42f / light : 1f;
            return (int)(r * k) << 16 | (int)(g * k) << 8 | (int)(b * k);
        }

        private static int A3AirDark(int ink) => (int)((ink >> 16) * .5f) << 16 | (int)((ink >> 8 & 255) * .5f) << 8 | (int)((ink & 255) * .5f);

        private string A3AirRight() => string.Join(" ", new[] { Rx.Cover.League ?? Rx.Data.Division, Rx.Cover.Season ?? Rx.Data.Season }.Where(A3LgKnown));

        private BoardArt.AirPage A3AirOne(BoardArt.GPage page, A3GraphData g)
        {
            var d = Rx.Data; var t = g.Total; var games = g.Games; int pred = d.MediaPrediction ?? 0, ground = page.Ground;
            var air = new BoardArt.AirPage
            {
                Title = page.Club + (A3LeagueOver ? ", 시즌 끝" : $", {t.Played}경기까지"),
                Right = A3AirRight(),
            };
            var rows = new List<(string, string, string)>
            {
                ("순위", g.Pos + "위", pred > 0 ? $"예상 {pred}위" : g.Teams + "팀 중"),
                ("승점", g.Points.ToString(), "경기당 " + A3Rate(g.Points / (double)t.Played)),
                ("이긴 경기", t.Won + "승", $"{t.Drawn}무 {t.Lost}패"),
                ("넣은 골", t.GoalsFor.ToString(), "내준 골 " + t.GoalsAgainst),
            };
            if (games.Length >= 3)
            {
                rows.Add(("무실점 경기", games.Count(m => m.GoalsAgainst == 0).ToString(), games.Length + "경기 중"));
                int run = 0, best = 0, end = -1;   // the latest of equal runs, as the records chapter
                for (int i = 0; i < games.Length; i++) { run = games[i].Outcome == 'L' ? 0 : run + 1; if (run > 0 && run >= best) { best = run; end = i; } }
                if (best > 0)
                {
                    var from = games[end - best + 1].Date; var to = games[end].Date;
                    rows.Add(("가장 긴 무패", best + "경기", from is DateTime a && to is DateTime b
                        ? a.Year == b.Year && a.Month == b.Month ? a.Month + "월에" : $"{a.Month}월부터 {b.Month}월" : $"{end - best + 2}~{end + 1}번째"));
                }
            }
            air.Rows = rows.ToArray();

            var squad = Rx.Players.Rows.Where(p => p.Appearances > 0 && A3UsableName(p.Name)).ToArray();
            var rated = squad.Where(RecapRcx.PlayerPage.Rated).ToArray();
            int least = Math.Min(10, Math.Max(1, t.Played / 3));   // a few good games are not a season
            var star = rated.Where(p => p.Appearances >= least).DefaultIfEmpty(null).OrderByDescending(p => p?.AverageRating ?? 0d).First()
                ?? rated.OrderByDescending(p => p.AverageRating).FirstOrDefault();
            BoardArt.AirCard Man(PlayerSeason p, string note, string big) => new()
                { Kind = "card", Id = p.Name, Name = A3Last(p.Name), Note = note, Big = big, GroundA = ground, GroundB = A3AirDark(ground) };
            if (star != null) air.Left = Man(star, (A3LeagueOver ? "시즌 최고 평점 · " : "지금 최고 평점 · ") + star.Appearances + "경기", A3PlayerRate(star.AverageRating));

            // right: the cup we won, else the next league game while the season runs, else the man of the goals
            const int Violet = 0x3d2166, Deep = 0x220f3e;
            var won = Rx.Doc.Sections.SelectMany(s => s.Blocks).OfType<TrophyShelf>().SelectMany(s => s.Competitions).Where(A3Layout.Known).Distinct()
                .FirstOrDefault(name => Rx.Doc.Artwork?.TrophyOrDrawn(name) != null);
            if (won != null)
            {
                var cup = d.Cups.FirstOrDefault(c => c != null && string.Equals(c.Competition, won, StringComparison.OrdinalIgnoreCase));
                string note = cup != null && cup.Played > 0 ? (cup.LastMatch != null && !cup.PlayOff ? $"결승 {cup.LastMatch.GoalsFor}-{cup.LastMatch.GoalsAgainst}, " : "") + $"{cup.Played}경기 {cup.Won}승 {cup.Drawn}무 {cup.Lost}패"
                    : string.Equals(won, d.Division, StringComparison.OrdinalIgnoreCase) ? $"{t.Played}경기 {t.Won}승 {t.Drawn}무 {t.Lost}패" : "이번 시즌에 든 컵";
                air.Side = new BoardArt.AirCard { Kind = "cup", Id = won, Name = won + " 우승", Note = note, GroundA = Violet, GroundB = Deep };
            }
            var next = A3LeagueOver ? null : d.Upcoming.Where(m => m != null && m.League && m.Date.HasValue && A3LgKnown(m.Opponent)).OrderBy(m => m.Date).FirstOrDefault();
            if (air.Side == null && next != null && d.TeamIds.TryGetValue(next.Opponent, out var id) && Rx.Doc.Artwork?.ClubLogo(id) != null)
            {
                var them = g.Table.FirstOrDefault(s => string.Equals(s.Team, next.Opponent, StringComparison.OrdinalIgnoreCase));
                air.Side = new BoardArt.AirCard { Kind = "clublogo", Id = next.Opponent, Name = next.Opponent, Note = $"다음 경기 · {next.Date.Value.Month}월 {next.Date.Value.Day}일 {(next.Home ? "홈" : "원정")}",
                    Big = them != null ? them.Position + "위" : null, GroundA = Violet, GroundB = Deep };
            }
            if (air.Side == null)
            {
                var scorer = squad.OrderByDescending(p => p.Goals).ThenByDescending(p => p.Assists).FirstOrDefault();
                var maker = squad.OrderByDescending(p => p.Assists).ThenByDescending(p => p.Goals).FirstOrDefault();
                BoardArt.AirCard card = null;
                if (scorer != null && scorer != star && scorer.Goals > 0) card = Man(scorer, $"팀 최다 득점 · {scorer.Appearances}경기", scorer.Goals + "골");
                else if (maker != null && maker != star && maker.Assists > 0) card = Man(maker, $"팀 최다 도움 · {maker.Appearances}경기", maker.Assists + "도움");
                if (card != null) { card.GroundA = Violet; card.GroundB = Deep; }
                air.Side = card;
            }

            if (g.Ours != null && g.Ours.Length >= 3)
            {
                air.Way = g.Ours.Select(p => (float)p).ToArray(); air.Places = true; air.Expected = pred; air.WayTitle = "순위가 움직인 길";
            }
            else if (page.Big?.V is { Length: >= 3 } points) { air.Way = points; air.WayTitle = "승점이 쌓인 길"; }
            air.WayNote = page.Sub.FirstOrDefault();
            if (air.Way.Length == games.Length)
            {
                var months = new List<(int, string)>(); int was = 0;
                for (int i = 0; i < games.Length; i++) if (games[i].Date is DateTime day && day.Month != was) { was = day.Month; months.Add((i, was + "월")); }
                air.Months = months.ToArray();
            }
            else if (air.Way.Length > 1) air.Months = new[] { (0, "처음"), (air.Way.Length - 1, A3LeagueOver ? "끝" : "지금") };
            return air;
        }

        // The pictures over a photo ground: a player (standing on the plate's edge), the cup, the next opponent.
        private bool A3AirSlot(VisualElement box, BoardArt.Slot slot, float k)
        {
            float w = slot.W * k, h = slot.H * k; int sharp = Math.Clamp((int)(w * _rxPixelsPerUnit), 128, 512);
            VisualElement shown = null;
            if (slot.Kind == "card")
            {
                var player = Rx.Data.Players.FirstOrDefault(x => x != null && string.Equals(x.Name, slot.Id, StringComparison.Ordinal));
                if (player != null && Rx.Doc.Artwork?.Face(player.PersonId) is { } face && face != Rx.Doc.Artwork.Kit) shown = Picture(face, w, h, sharp, false);
                if (shown == null)   // no face: our crest in the middle of the ground
                {
                    box.style.paddingLeft = box.style.paddingTop = new StyleLength(w * .22f);
                    A3Badge(box, Rx.Cover.Club, w * .56f * _rxLayoutScale);
                    return true;
                }
            }
            else if (slot.Kind is "cut" or "cutdim")   // mid-cast-v1: the face on a man's card, cut to the card's window
            {
                var player = Rx.Data.Players.FirstOrDefault(x => x != null && string.Equals(x.Name, slot.Id, StringComparison.Ordinal));
                if (player == null || Rx.Doc.Artwork?.Face(player.PersonId) is not { } face || face == Rx.Doc.Artwork.Kit) return false;
                float side = w * .8f;   // the whole width of the head shows, eyes near the middle
                shown = Picture(face, side, side, sharp, false);
                if (shown == null) return false;
                shown.style.marginLeft = new StyleLength((w - side) / 2f);
                shown.style.marginTop = new StyleLength(-side * .1f);
                if (slot.Kind == "cutdim") shown.style.opacity = new StyleFloat(.5f);
            }
            else if (slot.Kind == "cup")
            {
                box.style.overflow = new StyleEnum<Overflow>(Overflow.Visible);
                if (Rx.Doc.Artwork?.TrophyOrDrawn(slot.Id) is { } cup) shown = TrophyDisplay(cup, w, h);
            }
            else if (Rx.Doc.Artwork is { } logos && slot.Id != null && Rx.Data.TeamIds.TryGetValue(slot.Id, out var club) && logos.ClubLogo(club) is { } logo)
                shown = Picture(logo, w, h, sharp, false);
            if (shown == null) return false;
            box.Add(shown);
            return true;
        }
    }
}
