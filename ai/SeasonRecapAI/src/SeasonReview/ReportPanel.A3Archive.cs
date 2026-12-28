using System;
using System.Linq;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>in-fm-archive-v1 (jacob 12-23 "빈 곳만 채우기"): 구단 기록실. It takes the place of the list of six report files:
    /// every season of the career inside the game, the chosen season's numbers, and the club's all-time tables.</summary>
    internal sealed partial class ReportPanel
    {
        private const string A3ArchiveTitle = "구단 역사";
        private const int A3ArchiveRows = 12;
        private SeasonData _a3ArchiveOf;
        private ClubArchive _a3Archive;
        private string _a3ArchiveSeason;
        private int _a3ArchiveFrom;

        private void A3Archive(VisualElement page)
        {
            A3CareerStage(page);
            // The header's own buttons of past report files (the standalone edition has six): every season has its key below.
            for (int i = 0; _a3History != null && i < _a3History.childCount; ++i)
                if (_a3History.ElementAt(i).TryCast<Button>() is { } old && old.text?.Length >= 7 && old.text.Take(4).All(char.IsDigit))
                    old.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            // Built once per opened report, from data that is already in memory.
            if (_a3Archive == null || !ReferenceEquals(_a3ArchiveOf, Rx.Data))
            {
                _a3Archive = ClubArchive.Build(Rx.Data);
                _a3ArchiveOf = Rx.Data;
                _a3ArchiveSeason = null;
                _a3ArchiveFrom = 0;
            }
            var room = _a3Archive;
            if (room.Seasons.Count == 0)
            {
                RxLabel(RxLine(page, RxRow, RxGap), "첫 시즌을 치르면 기록이 쌓이기 시작해요.", 16f, DimColor);
                return;
            }
            var chosen = room.Seasons.FirstOrDefault(s => s.Key == _a3ArchiveSeason) ??
                room.Seasons.FirstOrDefault(s => !s.Open) ?? room.Seasons[0];
            var own = room.Seasons.Where(s => s.Club == Rx.Data.Club).ToArray();
            var bestPlace = own.Where(s => !s.Open && s.Position > 0).OrderBy(s => s.Position).ThenBy(s => s.Season, StringComparer.Ordinal).FirstOrDefault();
            var goals = room.Players.Where(p => p.Goals > 0).OrderByDescending(p => p.Goals).ThenBy(p => p.Apps).ToArray();
            int played = room.Won + room.Drawn + room.Lost;
            A3ArchiveBand(page, chosen);
            A3Stats(page,
                ("기록한 시즌", room.Seasons.Count.ToString(), room.Seasons[^1].Season + "부터"),
                ("리그 통산", played > 0 ? $"{room.Won}승 {room.Drawn}무 {room.Lost}패" : null, played > 0 ? "승률 " + Math.Round(100.0 * room.Won / played) + "%" : null),
                ("트로피", room.Titles.ToString(), room.Titles > 0 ? "커리어 전체" : "첫 트로피를 기다려요"),
                ("최고 순위", bestPlace == null ? null : bestPlace.Position + "위", bestPlace == null ? null : bestPlace.Season + " " + bestPlace.Division),
                ("통산 최다 골", goals.Length == 0 ? null : goals[0].Goals + "골", goals.FirstOrDefault()?.Name),
                ("통산 최다 출전", room.Players.Count == 0 ? null : room.Players[0].Apps + "경기", room.Players.FirstOrDefault()?.Name));
            A3Grid(page, (1.9f, p => A3ArchiveList(p, room, chosen)), (1f, p => A3ArchiveSeason(p, room, chosen)));
            A3Grid(page,
                (1.2f, p => A3ArchivePlaces(p, own)),
                (1f, p => A3Table(p, "통산 득점", new[] { "선수", "시즌", "경기", "골" }, goals.Take(10).Select(x =>
                    new[] { x.Name, x.Seasons.ToString(), x.Apps.ToString(), x.Goals.ToString() }), 10, weights: new[] { 2.2f, .8f, .8f, .8f })),
                (1f, p => A3Table(p, "통산 출전", new[] { "선수", "시즌", "도움", "경기" }, room.Players.Take(10).Select(x =>
                    new[] { x.Name, x.Seasons.ToString(), x.Assists.ToString(), x.Apps.ToString() }), 10, weights: new[] { 2.2f, .8f, .8f, .8f })));
            var meet = room.Opponents.Take(10).ToArray();
            A3Grid(page,
                (1f, p => A3Table(p, "한 시즌 최고 기록", new[] { "부문", "시즌", "기록" }, room.Records.Select(r => new[] { r.Name, r.Season, r.Value }), 10,
                    weights: new[] { 1.4f, .9f, 1.5f })),
                (1.2f, p => A3Table(p, "가장 많이 만난 상대", new[] { "상대", "경기", "승", "무", "패", "득", "실" }, meet.Select(m =>
                    new[] { m.Team, m.Played.ToString(), m.Won.ToString(), m.Drawn.ToString(), m.Lost.ToString(), m.For.ToString(), m.Against.ToString() }), 10,
                    weights: new[] { 2.2f, .8f, .7f, .7f, .7f, .7f, .7f }, prefix: (row, i) => A3Badge(row, meet[i].Team))));
        }

        /// <summary>The chosen season as the page's title: crest, season, and its four main numbers.</summary>
        private void A3ArchiveBand(VisualElement page, ArchiveSeason s)
        {
            bool played = s.Played > 0;
            string PerGame(int? n) => played && n.HasValue ? "경기당 " + ((double)n.Value / s.Played.Value).ToString("0.00") : null;
            int? margin = s.GoalsFor - s.GoalsAgainst;
            var text = new A3HeroText
            {
                Tag = s.Open ? "진행 중" : "최종 기록",
                Club = s.Club,
                Headline = s.Season + " " + s.Club + " 시즌",
                Sub = A3Join(s.Division, played ? "리그 " + s.Played + "경기" : null, played ? s.Record : null,
                    s.Titles.Count > 0 ? "트로피 " + s.Titles.Count + "개" : null),
            };
            A3Hero(page, text, null, new[]
            {
                (s.Open ? "지금 순위" : "최종 순위", s.Position > 0 ? s.Position + "위" : null, s.Teams > 0 ? s.Teams + "팀 중" : null),
                ("승점", played && s.Points.HasValue ? s.Points + "점" : null, PerGame(s.Points)),
                ("득점", played && s.GoalsFor.HasValue ? s.GoalsFor + "골" : null, PerGame(s.GoalsFor)),
                ("실점", played && s.GoalsAgainst.HasValue ? s.GoalsAgainst + "골" : null,
                    margin.HasValue ? "득실차 " + (margin > 0 ? "+" : "") + margin : null),
            });
        }

        /// <summary>Draws the room again after a choice, at the same place of the page.</summary>
        private void A3ArchiveAgain()
        {
            var at = Vector2.zero;
            if (_a3Sheet != null) Try(() => at = _a3Sheet.scrollOffset);
            A3ShowPane(1, "archive");
            if (_a3Sheet != null && _a3Layer != null) A3Restore(_a3Sheet, at, _a3Layer);
        }

        private void A3ArchiveList(VisualElement host, ClubArchive room, ArchiveSeason chosen)
        {
            int count = room.Seasons.Count;
            _a3ArchiveFrom = Math.Clamp(_a3ArchiveFrom, 0, (count - 1) / A3ArchiveRows * A3ArchiveRows);
            var rows = room.Seasons.Skip(_a3ArchiveFrom).Take(A3ArchiveRows).ToArray();
            bool clubs = room.Seasons.Any(s => s.Club != room.Seasons[0].Club), wide = A3Columns >= 3;
            var heads = new[] { "시즌", clubs ? "구단" : null, "리그", "순위", "승무패", wide ? "득실" : null, "승점", "트로피" };
            int[] use = Enumerable.Range(0, heads.Length).Where(i => heads[i] != null).ToArray();
            string[] Cells(string[] all) => use.Select(i => all[i]).ToArray();
            float[] weight = { 1.15f, 1.6f, 1.7f, .8f, 1f, 1f, .7f, 1.5f };
            A3Table(host, "모든 시즌", Cells(heads), rows.Select(s => Cells(new[]
                {
                    s.Season, s.Club, s.Division, s.Position > 0 ? s.Position + "위" : null, s.Played > 0 ? $"{s.Won}-{s.Drawn}-{s.Lost}" : null,
                    s.GoalsFor.HasValue && s.Played > 0 ? s.GoalsFor + ":" + s.GoalsAgainst : null, s.Played > 0 ? s.Points?.ToString() : null,
                    s.Titles.Count > 1 ? s.Titles[0] + " 외 " + (s.Titles.Count - 1) : s.Titles.Count == 1 ? s.Titles[0] : s.Open ? "진행 중" : null,
                })), A3ArchiveRows, clubs ? 3 : 2, Array.FindIndex(rows, s => s.Key == chosen.Key), weights: use.Select(i => weight[i]).ToArray(),
                pick: i => { _a3ArchiveSeason = rows[i].Key; A3ArchiveAgain(); });
            var foot = RxLine(host, RxRow, 4f);
            RxLabel(foot, "시즌을 누르면 그 시즌의 기록이 열려요", 14f, DimColor);
            if (count <= A3ArchiveRows) return;
            void Turn(string label, int to) => RxButton(foot, label, () => { _a3ArchiveFrom = to; A3ArchiveAgain(); });
            if (_a3ArchiveFrom > 0) Turn("최근 시즌", _a3ArchiveFrom - A3ArchiveRows);
            RxLabel(foot, $"{_a3ArchiveFrom + 1}~{_a3ArchiveFrom + rows.Length} / {count}", 14f, DimColor, false, 0f, true);
            if (_a3ArchiveFrom + A3ArchiveRows < count) Turn("이전 시즌", _a3ArchiveFrom + A3ArchiveRows);
        }

        private void A3ArchiveSeason(VisualElement host, ClubArchive room, ArchiveSeason s)
        {
            var card = RxCard(host, s.Season + (s.Club == Rx.Data.Club ? "" : " " + s.Club), 0f, s.Open ? "진행 중" : s.Division);
            // Place, points and goals are in the band on top of the page.
            int at = 0;
            void Pair(string label, string value, Color? ink = null)
            {
                if (A3Layout.Known(value)) RxPair(card, label, value, at++, ink);
            }
            var (place, points) = room.AgainstLast(s);
            Pair("지난 시즌보다", place);
            Pair(place == null ? "지난 시즌보다" : "", points);
            foreach (var title in s.Titles.Take(4)) Pair("트로피", title, SeasonGold);
            Pair("시즌 MVP", s.Mvp);
            Pair("팀 득점 1위", s.TopScorer == null ? null : s.TopScorer + " " + s.TopScorerGoals + "골");
            Pair("홈", s.Home);
            Pair("원정", s.Away);
            Pair("최장 연승 · 무패", s.WinRun > 0 && s.UnbeatenRun > 0 ? s.WinRun + "경기 · " + s.UnbeatenRun + "경기" : null);
            Pair("무실점", s.CleanSheets > 0 ? s.CleanSheets + "경기" : null);
            Pair("평균 관중", s.Crowd > 0 ? s.Crowd.Value.ToString("N0") + "명" : null);
            if (s.Signings?.Where(x => x != null && x.Fee > 0).OrderByDescending(x => x.Fee).FirstOrDefault() is { } buy)
                Pair("가장 비싼 영입", buy.Name);
            string file = A3ArchiveFile(s);
            if (file == null) return;
            RxButton(RxLine(card, RxRow, 6f), "그 시즌 결산을 브라우저로 열기", () =>
            {
                bool opened = TryOpen(() => System.Diagnostics.Process.Start("explorer.exe", "\"" + file + "\""), "explorer")
                    || TryOpen(() => System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(file) { UseShellExecute = true }), "shell")
                    || TryOpen(() => Application.OpenURL(new Uri(file).AbsoluteUri), "Unity");
                if (!opened) RxLabel(RxLine(card, RxRow), "파일을 열지 못했어요.", 14f, DimColor);
            }, false, 1f);
        }

        /// <summary>The report file written at that season's end, or null.</summary>
        private string A3ArchiveFile(ArchiveSeason s)
        {
            if (s.Open || Rx.Doc == null) return null;
            try
            {
                string season = s.Season.Replace('/', '-');
                bool own = s.Club == Rx.Data.Club;
                return PastReports(Rx.Doc, 200).FirstOrDefault(r => own ? r.Label == season
                    : r.Label.StartsWith(season + " · ", StringComparison.Ordinal) && r.Label.EndsWith(s.Club ?? "", StringComparison.OrdinalIgnoreCase)).Path;
            }
            catch (Exception e)
            {
                Plugin.L.LogWarning("Could not list past reports: " + e.Message);
                return null;
            }
        }

        // League place season by season: a taller bar is a better place. The newest seasons that fit.
        private void A3ArchivePlaces(VisualElement host, ArchiveSeason[] own)
        {
            var list = own.Where(s => s.Position > 0 && s.Teams > 1).Take(A3Columns >= 3 ? 16 : 12).Reverse().ToArray();
            if (list.Length < 2) return;
            var card = RxCard(host, "시즌별 리그 순위", 0f, "막대가 높을수록 높은 순위");
            var plot = RxLine(card, 0f, 4f);
            plot.style.alignItems = new StyleEnum<Align>(Align.FlexEnd);
            string division = null;
            var moves = 0;
            foreach (var s in list)
            {
                var col = RxStack(plot, 1f, plot.childCount > 0 ? 4f : 0f);
                bool moved = division != null && s.Division != null && s.Division != division;
                if (moved) moves++;
                division = s.Division ?? division;
                var place = RxLabel(RxLine(col, 22f), s.Position.ToString(), 14f, s.Position == 1 ? SeasonGold : TextColor, true);
                if (_right) place.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
                var bar = new VisualElement { pickingMode = PickingMode.Ignore };
                bar.style.height = new StyleLength(RxUnit(12f + 128f * (s.Teams.Value - s.Position.Value) / (s.Teams.Value - 1f)));
                bar.style.backgroundColor = new StyleColor(s.Position == 1 ? SeasonGold : s.Zone == "up" ? A3Win : s.Zone == "down" ? A3Loss :
                    Color.Lerp(TitleBg, SeasonGold, s.Open ? .22f : .45f));
                if (moved)
                {
                    bar.style.borderLeftWidth = new StyleFloat(RxUnit(3f));
                    bar.style.borderLeftColor = new StyleColor(TextColor);
                }
                col.Add(bar);
                var year = RxLabel(RxLine(col, 22f), s.Season.Length >= 4 ? "'" + s.Season.Substring(2, 2) : s.Season, 14f, DimColor);
                if (_right) year.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            }
            var foot = RxLine(card, 24f);
            RxLabel(foot, A3Join("금색 = 1위", list.Any(s => s.Zone == "up") ? "초록 = 승격" : null, list.Any(s => s.Zone == "down") ? "빨강 = 강등" : null,
                moves > 0 ? "왼쪽 줄 = 리그가 바뀐 해" : null), 14f, DimColor);
        }
    }
}
