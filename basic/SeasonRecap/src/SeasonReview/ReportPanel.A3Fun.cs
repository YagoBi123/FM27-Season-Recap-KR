using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // season-fun-v1 (jacob 12-27 "네 가지 다 만들기"): the squad board, the tier table and the manager's card of a finished season, with the scores and the words of the
    // app's pages (live/mod-seasonfun.js). What only the page knows (goals two men made together, moved cards, earlier seasons) comes with RecapFun.
    // The paint looks draw them (BoardArt.RecapFun.cs); the plain look gets short tables.
    internal sealed partial class ReportPanel
    {
        private bool A3FunNow => Rx.Players.Final && Rx.Data.SeasonComplete;
        private RecapFun.Book A3FunBook => RecapFun.For(Rx.Data.Club, Rx.Data.Season);

        private void A3FunShow(VisualElement host, string title, string hint, BoardArt.FunBox box, Action<VisualElement> plain)
        {
            if (box == null) return;
            if (_a3Rec != null) A3RecAdd(host, new BoardArt.PageBox { Kind = BoardArt.BoxKind.Fun, Title = title, Hint = hint, Fun = box });
            else plain(host);
        }

        // ---- 올해의 팀 ----
        private BoardArt.FunBox A3FunSquad(A3MeritBoard review)
        {
            if (!A3FunNow || A3XiPlayers() is not { Length: 11 } xi) return null;
            var pitch = Rx.Doc.Sections.Where(s => s.Id == "lineup").SelectMany(s => s.Blocks).OfType<Pitch>().First(t => t.Lines.SelectMany(l => l).Any(s => s?.Name == xi[0].Name) && t.Lines.Sum(l => l.Count(s => xi.Any(p => p.Name == s?.Name))) == 11);
            var lines = pitch.Lines.Where(l => l.Any(s => s != null)).Reverse().ToArray();   // the keeper first
            var men = lines.SelectMany((l, i) => l.Where(s => s != null).OrderBy(s => s.X).Select((s, j) => (s, i, j))).Select(q =>
            {
                var p = xi.First(x => x.Name == q.s.Name);
                return new BoardArt.FunMan { Name = p.Name, Face = p.Name, Spot = MvpLine.Spot(new PlayerSeason { Position = q.s.Position ?? p.Position, PositionLine = p.PositionLine }), Mark = A3FunMark(review, p), Line = q.i, At = q.j };
            }).ToArray();
            var pairs = (A3FunBook?.Pairs ?? Array.Empty<RecapFun.Pair>()).Where(q => q.N > 1 && men.Any(m => m.Name == q.A) && men.Any(m => m.Name == q.B)).Take(4)
                .Select(q => new BoardArt.FunPair { A = q.A, B = q.B, N = q.N, Say = q.ByB > 0 ? $"{A3Last(q.A)} {q.ByA}도움, {A3Last(q.B)} {q.ByB}도움" : $"{A3Last(q.A)} 패스, {A3Last(q.B)} 마무리" }).ToArray();
            return new BoardArt.FunBox { Kind = "squad", Men = men, Pairs = pairs };
        }

        // the season score where there is one, else the average rating
        private static string A3FunMark(A3MeritBoard review, PlayerSeason p)
        {
            if (review.ByPlayer.TryGetValue(p, out var m) && m.Score is int score) return score.ToString(CultureInfo.InvariantCulture);
            return review.ByPlayer.Values.Any(q => q.Score != null) || !(p.AverageRating > 0) ? "–" : p.AverageRating.ToString("0.0", CultureInfo.InvariantCulture);
        }

        private void A3FunTeam(VisualElement host, A3MeritBoard review)
        {
            var box = A3FunSquad(review); bool scored = review.ByPlayer.Values.Any(q => q.Score != null);
            A3FunShow(host, "올해의 팀", box?.Pairs.Length > 0 ? "선 위의 숫자는 둘이 함께 만든 골" : scored ? "카드의 숫자는 시즌 점수" : "카드의 숫자는 시즌 평점", box, at =>
            {
                if (box.Pairs.Length > 0) A3Table(at, "골을 함께 만든 두 사람", new[] { "두 사람", "골", "누가 도왔나" }, box.Pairs.Select(q => new[] { A3Last(q.A) + ", " + A3Last(q.B), q.N + "골", q.Say }), 4, highlight: 0, weights: new[] { 1.6f, .6f, 1.6f });
            });
        }

        // ---- 티어표 ----
        private BoardArt.FunBox A3FunTiers(A3MeritBoard review)
        {
            if (!A3FunNow) return null;
            int least = Math.Max(3, (int)Math.Round((Rx.Cover.Total?.Played ?? 0) * .15, MidpointRounding.AwayFromZero)); var moved = A3FunBook?.Moved;
            var all = review.Squad.Where(p => p.Appearances >= least && A3UsableName(p.Name)).Select(p => (P: p, Score: review.ByPlayer[p].Score ?? -1)).Where(q => q.Score >= 0).OrderByDescending(q => q.Score).ThenByDescending(q => q.P.Minutes).ToArray();
            if (all.Length == 0) return null;
            char Row((PlayerSeason P, int Score) q)
            {
                if (moved != null && (q.P.PersonId is uint id && moved.TryGetValue("#" + id, out char to) || moved.TryGetValue(q.P.Name, out to))) return to;
                return q.Score >= 90 ? 'S' : q.Score >= 80 ? 'A' : q.Score >= 70 ? 'B' : 'C';
            }
            return new BoardArt.FunBox { Kind = "tier", Rows = "SABC".Select(k =>
            {
                var men = all.Where(q => Row(q) == k).ToArray();
                return new BoardArt.FunRow { Tier = k, Say = A3FunSay(k, men.Length), Fact = men.Length > 0 ? A3FunFact(k, men.Select(q => q.P).ToArray()) : null,
                    Men = men.Select(q => new BoardArt.FunMan { Name = q.P.Name, Face = q.P.Name, Spot = MvpLine.Spot(q.P), Mark = q.Score.ToString(CultureInfo.InvariantCulture) }).ToArray() };
            }).ToArray() };
        }

        private static string A3FunSay(char tier, int n) => tier switch { 'S' => n == 1 ? "팀을 끌고 간 선수" : n == 2 ? "팀을 끌고 간 두 사람" : "팀을 끌고 간 선수들", 'A' => "매주 믿고 썼어요", 'B' => "제 몫을 했어요", _ => "다음 시즌이 중요해요" };
        private static string A3FunFact(char tier, PlayerSeason[] men)
        {
            int n = men.Length, ga = men.Sum(p => p.Goals + p.Assists), games = men.Sum(p => p.Appearances); var top = men.OrderByDescending(p => p.Goals).First();
            string all = n switch { 1 => "한 명이", 2 => "둘이", 3 => "셋이", 4 => "넷이", 5 => "다섯이", 6 => "여섯이", _ => n + "명이" };
            if (tier == 'S' && ga > 4) return n > 1 ? $"골과 도움을 더해 {ga}개" : $"골과 도움 {ga}개";
            if (tier == 'B' && top.Goals > 4) return $"{A3Last(top.Name)}{A3MidTail(A3Last(top.Name), "은", "는")} {top.Goals}골";
            return tier == 'C' || n == 1 ? (n > 1 ? all + " 합쳐 " : "") + games + "경기" : $"{all} 평균 {Math.Round(games / (double)n, MidpointRounding.AwayFromZero)}경기";
        }

        private void A3FunTier(VisualElement host, A3MeritBoard review)
        {
            var box = A3FunTiers(review);
            A3FunShow(host, "티어표", "숫자는 시즌 점수", box, at => A3Table(at, "티어표", new[] { "줄", "선수", "" },
                box.Rows.Where(r => r.Men.Length > 0).Select(r => new[] { r.Tier.ToString(), string.Join(", ", r.Men.Take(8).Select(m => A3Last(m.Name) + " " + m.Mark)) + (r.Men.Length > 8 ? " 외 " + (r.Men.Length - 8) + "명" : ""), r.Say }), 4, left: 2, highlight: 0, weights: new[] { .3f, 4f, 1.2f }));
        }

        // ---- 감독 카드 ----
        private BoardArt.FunBox A3FunManager()
        {
            if (!A3FunNow) return null;
            var d = Rx.Data; var card = ReportBuilder.ComputeSubjects(d, _recapStrings); if (card.Total is not int total) return null;
            static string Plain(string why) => System.Text.RegularExpressions.Regex.Replace(why ?? "", @"\s*\([^)]*\)", "").Split(" · ")[0].Trim();
            var scores = new[] { ("result", "성적"), ("buy", "영입"), ("money", "살림"), ("grow", "키우기"), ("rot", "기회"), ("loan", "임대") }
                .Select(q => (Name: q.Item2, S: card.Subjects.FirstOrDefault(s => s.Key == q.Item1))).Where(q => q.S?.Score != null).Select(q => (q.Name, q.S.Score.Value, Plain(q.S.Why))).ToArray();
            var book = A3FunBook; var past = (book?.Seasons ?? Array.Empty<RecapFun.Past>()).Where(p => p.Season.Length > 0 && p.Season != d.Season).ToArray();
            string place = d.LeaguePosition is int at && at > 0 ? at + "위" : "", club = Rx.Cover.Club ?? d.Club, name = d.Details?.Manager?.Name;
            int? step = past.Length > 0 ? total - past[^1].Score : null;
            return new BoardArt.FunBox
            {
                Kind = "boss", Club = club, Score = total, Scores = scores, Name = A3UsableName(name) ? name : book?.Manager is { Length: > 0 } said ? said : club,
                Under = string.Join(" ", new[] { d.Season, Rx.Cover.League ?? d.Division, place }.Where(s => !string.IsNullOrEmpty(s))),
                Foot = step is int by ? by == 0 ? "작년과 같은 점수예요" : $"작년보다 {Math.Abs(by)}점 {(by > 0 ? "올랐어요" : "내려갔어요")}" : "첫 감독 카드예요",
                Shelf = past.Select(p => (p.Score, p.Place, p.Season)).Append((total, place, d.Season ?? "")).ToArray()
            };
        }

        private void A3FunBoss(VisualElement host)
        {
            var box = A3FunManager();
            A3FunShow(host, "감독 카드", "점수는 감독 성적표와 같아요", box, at => A3Grid(at, (1f, p => A3Table(p, "감독 카드 " + box.Score + "점", new[] { "과목", "점수", "까닭" },
                box.Scores.Select(s => new[] { s.Label, s.Value + "점", s.Why }), 6, weights: new[] { .6f, .6f, 3f }))));
        }
    }
}
