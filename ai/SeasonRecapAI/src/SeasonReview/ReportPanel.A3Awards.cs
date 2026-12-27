using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // award-show-v1: the season's player awards in chapter 5 (jacob 12-27, trophy cabinet and the MVP as the browser recap's card).
    // The winners are picked by the rules of the app (app.js awardPicks, BestSigning), so both recaps name the same men.
    internal sealed partial class ReportPanel
    {
        private static readonly Dictionary<string, ArtworkImage> _a3Trophies = new(StringComparer.Ordinal);

        private static ArtworkImage A3Trophy(string key)
        {
            if (_a3Trophies.TryGetValue(key, out var had)) return had;
            string name = "SeasonReview.infm.award-" + key + ".png";
            return _a3Trophies[key] = typeof(ReportPanel).Assembly.GetManifestResourceInfo(name) == null ? null
                : new ArtworkImage("image/png", new Lazy<byte[]>(() =>   // read by the decoder's own worker
                {
                    using var from = typeof(ReportPanel).Assembly.GetManifestResourceStream(name);
                    using var to = new MemoryStream(); from.CopyTo(to); return to.ToArray();
                }));
        }

        /// <summary>The awards of a finished season, the MVP first; empty while the season runs or with fewer than three.</summary>
        private BoardArt.Award[] A3Awards()
        {
            var d = Rx.Data;
            if (!Rx.Players.Final || !d.SeasonComplete) return Array.Empty<BoardArt.Award>();
            var squad = d.Players.Where(p => p != null && !p.LoanedOut && A3UsableName(p.Name)).ToArray();
            int least = Math.Max(5, (int)Math.Ceiling((Rx.Cover.Total?.Played ?? 0) / 4.0));
            var regulars = squad.Where(p => p.Appearances >= least).ToArray();
            static double Rate(PlayerSeason p) => RecapRcx.PlayerPage.Rated(p) ? Math.Round(p.AverageRating, 2) : 0;   // as shown, so equal ratings are equal
            var rated = regulars.OrderByDescending(Rate).ThenByDescending(p => p.Appearances).FirstOrDefault();
            var mvp = Rx.Players.Mvp ?? regulars.Where(p => Rate(p) > 0).OrderByDescending(p => Rate(p) + (p.Goals + p.Assists) * .02).FirstOrDefault();
            var scorer = squad.OrderByDescending(p => p.Goals * 100 - p.Minutes / 10000.0).FirstOrDefault();
            var maker = squad.OrderByDescending(p => p.Assists * 100 - p.Minutes / 10000.0).FirstOrDefault();
            var iron = squad.OrderByDescending(p => p.Minutes).FirstOrDefault();
            var young = regulars.Where(p => p.Age > 0 && p.Age <= 21 && p != mvp && p != rated).OrderByDescending(Rate).ThenByDescending(p => p.Appearances).FirstOrDefault();
            var list = new List<BoardArt.Award>();
            string club = Rx.Cover.Club ?? d.Club;
            int ink = 0xb01e2d; if (Rx.Doc.Artwork != null) { var (r, g, b) = Rx.Doc.Artwork.ClubColor; ink = (int)r << 16 | (int)g << 8 | (int)b; }
            void Give(string key, string title, PlayerSeason p, string value, string unit, string note)
            {
                if (p != null && !string.IsNullOrEmpty(value))
                    list.Add(new BoardArt.Award { Key = key, Title = title, Name = p.Name, Face = p.Name, Club = club, Value = value, Unit = unit, Note = note, Ink = ink, Number = Math.Max(0, p.SquadNumber ?? 0) });
            }
            Give("mvp", "시즌 MVP", mvp, A3PlayerRate(mvp?.AverageRating), "", mvp?.Appearances + "경기");
            // where he stands in our own squad, said only when it is worth saying (as in mod-awards.js)
            static string Place(IEnumerable<PlayerSeason> men, Func<PlayerSeason, double> of, PlayerSeason p) => of(p) > 0 && men.Count(q => of(q) > of(p)) + 1 is < 6 and var at ? "팀 " + at + "위" : null;
            if (list.Count > 0)
            {
                // mvp-line-v1: his four numbers by position, a keeper's saves, a defender's tackles (RecapFun.cs MvpLine, as mvpLine in app.js)
                var stats = MvpLine.Stats(LiveHub.StatsFor(d.Date), d.Club, squad); IReadOnlyDictionary<string, double> Own(PlayerSeason p) => stats.TryGetValue(p, out var own) ? own : null;
                list[0].Season = MvpLine.Of(mvp, Own(mvp)).Select(q =>
                {
                    string at = q.Key == "rating" ? Place(regulars, Rate, mvp) : Place(squad, p => MvpLine.Of(p, Own(p), q.Key), mvp);
                    return q.Key == "rating" || q.Label.Length > 3 ? (q.Value, "", at == null ? q.Label : q.Label + ", " + at) : (q.Value, q.Label, at);
                }).ToArray();
                _a3FilmNext = A3FilmOf(mvp, Own(mvp), ink); list[0].Film = _a3FilmNext != null;
            }
            Give("goal", "득점왕", scorer?.Goals > 0 ? scorer : null, scorer?.Goals.ToString(), "골", scorer?.Appearances + "경기");
            Give("assist", "도움왕", maker?.Assists > 0 ? maker : null, maker?.Assists.ToString(), "도움", maker?.Appearances + "경기");
            Give("iron", "철강왕", iron?.Minutes > 0 ? iron : null, iron?.Minutes.ToString("N0", CultureInfo.InvariantCulture), "분", iron?.Appearances + "경기");
            var (signed, _, grade) = BestSigning.Of(d);
            Give("sign", "최고의 영입", signed, grade, "", signed?.Appearances + "경기");
            Give("young", "영플레이어", young, A3PlayerRate(young?.AverageRating), "", young?.Age + "세, 21세 이하 최고");
            return list.Count > 2 ? list.ToArray() : Array.Empty<BoardArt.Award>();
        }

        // Chapter 5 of the two box looks; without the painter the same list as a table.
        private void A3AwardShow(VisualElement host)
        {
            var awards = A3Awards();
            if (awards.Length == 0) return;
            if (_a3Rec != null) { A3RecAdd(host, new BoardArt.PageBox { Kind = BoardArt.BoxKind.Awards, Awards = awards }); return; }
            A3Grid(host, (1f, p => A3Table(p, "시즌 시상식", new[] { "상 이름", "선수", "기록", "" },
                awards.Select(a => new[] { a.Title, a.Name, a.Value + a.Unit, a.Note }), awards.Length, 2, highlight: 0, weights: new[] { 1.2f, 1.6f, 1f, .8f })));
        }
    }
}
