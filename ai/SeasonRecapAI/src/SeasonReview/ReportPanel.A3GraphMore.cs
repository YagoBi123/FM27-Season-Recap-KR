using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace SeasonReview
{
    // recap-draw-v10 (coordinator 12-23: "4, 5, 6, 7장도 같은 방식으로 … 3장은 누르는 상자를 두되 맨 위와 그래프 부분만"): chapters 3 to 7
    // as the app's pages, from what the ordinary chapter reads. Where the app shows a number FM does not give (other clubs' spending,
    // expected crowd when FM has none, a club's last five games without Yagobi's table read) the chart leaves it out and says so.
    internal sealed partial class ReportPanel
    {
        private bool _a3GraphTop;   // chapter 3: the picture is the top of the page, so A3Players leaves its hero part out

        private static string A3Last(string name) => BoardArt.Surname(name);

        private static BoardArt.GItem A3GI(string label, string note, float a, string text, int ink = 1, string face = null, string crest = null, float b = 0f) =>
            new BoardArt.GItem { Label = label, Note = note, A = a, B = b, Text = text, Ink = ink, Face = face, Crest = crest };

        private BoardArt.GPage A3GraphPage(string league) =>
            new BoardArt.GPage { Club = Rx.Cover.Club ?? Rx.Data.Club, League = league };

        private string A3GraphLeague() =>
            (Rx.Cover.League ?? Rx.Data.Division) + (Rx.Cover.Total?.Played > 0 ? " · " + Rx.Cover.Total.Played + "경기" : "");

        // v15 (PC 6d6d881c: '세인트 앤드류스 @ 나이트헤드 파크'): the ground's own name, without the sponsor's
        // v20 (PC ccda66a1: '1월이 가장 높았다, 1.80' beside a one-game 5월 at 3.00, and 지금 모양 5장's 최고 승률 = that 5월 100%):
        // a month with fewer than 3 league games is not picked as the best month (unless no month has 3) and is drawn pale
        private static bool A3ShortMonth(RecapRcx.FlowMonth m) => m.Count < 3;
        private static RecapRcx.FlowMonth A3BestMonth(IEnumerable<RecapRcx.FlowMonth> months, Func<RecapRcx.FlowMonth, double> by)
        {
            var all = months.Where(m => m.Count > 0).ToArray();
            var full = all.Where(m => !A3ShortMonth(m)).ToArray();
            return (full.Length > 0 ? full : all).OrderByDescending(by).ThenByDescending(m => m.Count).FirstOrDefault();   // ties: more games, as the app
        }

        private static string A3Ground(string name) { int at = name.IndexOf(" @ ", StringComparison.Ordinal); return at > 0 ? name.Substring(0, at).Trim() : name; }
        private static string A3Pct(double part, double all) => all > 0 ? (100d * part / all).ToString("0", CultureInfo.InvariantCulture) : "0";

        // ---------- chapter 3: the top of the page (the selected player) and two charts; the roster, pitches and cards stay boxes ----------
        private BoardArt.GPage A3GraphThree()
        {
            var review = A3Evaluation; if (review == null) return null;
            var active = review.Squad; if (active.Count == 0) return null;
            var scorer = active.OrderByDescending(x => x.Goals).ThenByDescending(x => x.Assists).First();
            if (_rcxPlayer == null || !active.Contains(_rcxPlayer))   // the same pick as A3Players
            {
                _rcxPlayer = scorer.Goals > 0 ? scorer : active.OrderByDescending(x => x.Appearances).First();
                _a3FirstPlayer = 0;
            }
            var p = _rcxPlayer;
            var played = active.Where(x => x.Appearances > 0 && A3UsableName(x.Name)).ToArray();
            if (played.Length < 3) return null;
            int teamGoals = Math.Max(played.Sum(x => x.Goals), Rx.Data.Matches.Where(m => m != null && !m.Friendly).Sum(m => m.GoalsFor)),   // v16: own goals count ('60골' under '63골')
                mostApps = played.Max(x => x.Appearances), mostMin = Math.Max(1, played.Max(x => x.Minutes));
            var page = A3GraphPage(null);
            page.Face = p.Name; page.Club = p.Name;
            string line = p.PositionLine >= 0 && p.PositionLine < A3Story.LineNames.Length ? A3Story.LineNames[p.PositionLine] : A3Layout.Known(p.Position) ? p.Position : null;
            page.League = string.Join(" · ", new[] { line, p.Age > 0 ? p.Age + "세" : null, p.SquadNumber > 0 ? "등번호 " + p.SquadNumber : null }.Where(s => s != null));
            int gaRank = 1 + played.Count(x => x.Goals + x.Assists > p.Goals + p.Assists);
            page.Head1 = p.Goals > 0 || p.Assists > 0 ? $"{p.Goals}골 {p.Assists}도움," : $"{p.Appearances}경기,";
            page.Head2 = p == scorer && p.Goals > 0 ? "팀 득점 1위." : gaRank == 1 && p.Goals + p.Assists > 0 ? "공격 포인트 1위." :
                RecapRcx.PlayerPage.Rated(p) && played.Where(RecapRcx.PlayerPage.Rated).All(x => x == p || x.AverageRating <= p.AverageRating) ? "평점 1위." : $"공격 포인트 {gaRank}위.";
            var sub = new List<string>();
            if (p.Goals > 0 && teamGoals > 0) sub.Add($"팀이 넣은 {teamGoals}골 가운데 {p.Goals}골을 넣었어요.");
            var creator = played.OrderByDescending(x => x.Assists).ThenByDescending(x => x.Goals).First();
            if (creator != p && creator.Assists > 0) sub.Add($"도움 1위는 {creator.Name} {creator.Assists}개예요.");
            else if (scorer != p && scorer.Goals > 0) sub.Add($"득점 1위는 {scorer.Name} {scorer.Goals}골이에요.");
            page.Sub = sub.ToArray();
            var rated = played.Where(x => RecapRcx.PlayerPage.Rated(x) && x.Appearances >= 5).ToArray();
            int rRank = 1 + rated.Count(x => x.AverageRating > p.AverageRating);
            page.Kpis = new[]
            {
                ("평점", A3PlayerRate(p.AverageRating) ?? "—", "", RecapRcx.PlayerPage.Rated(p) ? (float)(p.AverageRating / 10d) : -1f, rated.Contains(p) ? $"팀 {rRank}위 · 5경기 이상" : "5경기 미만"),
                ("경기", p.Appearances.ToString(), "경기", p.Appearances / (float)Math.Max(1, mostApps), p.Starts is int st ? $"선발 {st}경기" : "모든 대회"),
                ("출전 시간", p.Minutes.ToString("N0"), "분", p.Minutes / (float)mostMin, $"팀 {1 + played.Count(x => x.Minutes > p.Minutes)}위"),
                ("공격 포인트", (p.Goals + p.Assists).ToString(), "개", (p.Goals + p.Assists) / (float)Math.Max(1, played.Max(x => x.Goals + x.Assists)), p.Appearances > 0 ? "경기당 " + RecapRcx.PlayerPage.PerGame(p) + "개" : ""),
            };
            var ga = played.Where(x => x.Goals + x.Assists > 0).OrderByDescending(x => x.Goals + x.Assists).ThenByDescending(x => x.Goals).Take(10).ToArray();
            if (ga.Length > 0)
                page.Big = new BoardArt.GChart { Kind = "stack", Title = $"골과 도움을 합치면 {A3Last(ga[0].Name)} 1위", Sub = "공격 포인트가 많은 선수 순서 · 모든 대회",
                    Legend = new[] { ("골", 0), ("도움", 3) },
                    Items = ga.Select(x => A3GI(x.Name, x.Appearances + "경기", x.Goals, (x.Goals + x.Assists).ToString(), x == p ? 0 : 1, x.Name, null, x.Assists)).ToArray() };
            var row = new List<BoardArt.GChart>();
            if (rated.Length >= 3)
            {
                var best = rated.OrderByDescending(x => x.AverageRating).First();
                row.Add(new BoardArt.GChart { Kind = "dotrow", Title = $"평균 평점이 가장 높은 선수는 {A3Last(best.Name)}", Sub = "점 하나가 5경기 이상 뛴 선수 한 명, 오른쪽일수록 높은 평점",
                    Items = rated.Select(x => A3GI(x.Name, null, (float)x.AverageRating, x.Name + " " + A3PlayerRate(x.AverageRating), 1, x.Name)).ToArray() });
            }
            var aged = played.Where(x => x.Age > 0 && x.Minutes > 0).ToArray();
            if (aged.Length >= 4)
            {
                long minutes = aged.Sum(x => (long)x.Minutes);
                double avgAge = aged.Sum(x => (double)x.Age * x.Minutes) / minutes;
                long young = aged.Where(x => x.Age <= 25).Sum(x => (long)x.Minutes);
                float cut = aged.Select(x => (float)x.Minutes).OrderByDescending(m => m).Skip(Math.Min(aged.Length - 1, 9)).First();
                row.Add(new BoardArt.GChart { Kind = "xy", Weight = 1.5f, Title = $"평균 나이 {avgAge.ToString("0.0", CultureInfo.InvariantCulture)}세, 25세 이하가 뛴 시간의 {A3Pct(young, minutes)}%를 맡았다",
                    Sub = "나이와 뛴 시간 · 평균 나이는 뛴 시간으로 셈했어요", YLabel = "↑ 뛴 시간(분)", YLow = "0", YHigh = aged.Max(x => x.Minutes).ToString("N0"),
                    XLow = aged.Min(x => x.Age) + "세", XHigh = aged.Max(x => x.Age) + "세", XLabel = "나이 →", Band = (24f, 28f, "전성기 24~28세"),
                    Items = aged.Select(x => A3GI(x.Name, null, x.Age, x.Minutes >= cut || x == p ? A3Last(x.Name) : null, x == p ? 0 : 1, x.Name, null, x.Minutes)).ToArray() });
            }
            if (row.Count > 0) page.Rows.Add(row.ToArray());
            return page.Big == null && page.Rows.Count == 0 ? null : page;
        }

        // ---------- chapter 4: money ----------
        private BoardArt.GPage A3GraphFour()
        {
            var d = Rx.Data;
            bool transfers = !d.Unavailable.Contains("transfers"), finances = !d.Unavailable.Contains("finances");
            if (!transfers) return null;
            var squad = Rx.Players.Rows;
            var deals = d.Arrivals.Where(t => t != null && A3UsableName(t.Player)).Select(t => new A3DealView(t, true, squad))
                .Concat(d.Departures.Where(t => t != null && A3UsableName(t.Player)).Select(t => new A3DealView(t, false, squad))).ToArray();
            var incoming = deals.Where(t => t.Incoming).ToArray();
            var page = A3GraphPage(A3GraphLeague());
            double? net = d.NetSpend;
            page.Head1 = net is double n && double.IsFinite(n) && Math.Abs(n) > 0 ? (n >= 0 ? "순지출 " : "순수입 ") + A3Money(Math.Abs(n)) + "," : "이적 시장에서,";
            page.Head2 = $"새 얼굴 {d.Arrivals.Count}명.";
            var biggest = incoming.Where(t => t.Fee > 0).OrderByDescending(t => t.Fee).FirstOrDefault();
            if (biggest != null) page.Sub = new[] { $"가장 큰 영입은 {biggest.Deal.Player}예요." + (A3Layout.Known(biggest.Deal.OtherClub) ? $" {biggest.Deal.OtherClub}에서 {A3Money(biggest.Fee)}에 데려왔어요." : "") };
            var played = Rx.Players.Rows.Where(x => x.Appearances > 0).ToArray();
            var newcomers = incoming.Select(t => t.Player).Where(x => x != null).Distinct().ToArray();
            long minutes = played.Sum(x => (long)x.Minutes), newMin = newcomers.Sum(x => (long)x.Minutes);
            int goals = played.Sum(x => x.Goals), newGoals = newcomers.Sum(x => x.Goals);
            string Split(string money) { var parts = money?.Split(' '); return parts?.Length == 2 ? parts[0] : money; }
            string Unit(string money) { var parts = money?.Split(' '); return parts?.Length == 2 ? parts[1] : ""; }
            string paid = A3Money(d.FeesPaid), got = A3Money(d.FeesReceived);
            page.Kpis = new[]
            {
                ("쓴 돈", Split(paid) ?? "—", Unit(paid), -1f, d.Arrivals.Count + "명 영입 · 임대 포함"),
                ("번 돈", Split(got) ?? "—", Unit(got), -1f, d.Departures.Count + "명 방출 · 임대 포함"),
                ("새 얼굴이 뛴 시간", A3Pct(newMin, minutes), "%", minutes > 0 ? newMin / (float)minutes : 0f, newcomers.Length + "명 합계"),
                ("새 얼굴이 넣은 골", A3Pct(newGoals, goals), "%", goals > 0 ? newGoals / (float)goals : 0f, $"{newGoals}골 · 팀 {goals}골 중"),
            };
            // big: wage and rating of our squad (the app plots every club's spending; FM gives only ours)
            var paidPlayers = played.Where(x => x.Appearances >= 5 && RecapRcx.PlayerPage.Rated(x) && x.WeeklyWage is double w && w > 0 && double.IsFinite(w)).ToArray();
            if (finances && paidPlayers.Length >= 5)
            {
                double cnt = paidPlayers.Length, sx = paidPlayers.Sum(x => A3WageValue(x).Value), sy = paidPlayers.Sum(x => x.AverageRating),
                    sxx = paidPlayers.Sum(x => A3WageValue(x).Value * A3WageValue(x).Value), sxy = paidPlayers.Sum(x => A3WageValue(x).Value * x.AverageRating), den = cnt * sxx - sx * sx;
                double slope = Math.Abs(den) > 1e-9 ? (cnt * sxy - sx * sy) / den : 0, cut = (sy - slope * sx) / cnt;
                var over = paidPlayers.OrderByDescending(x => x.AverageRating - (cut + slope * A3WageValue(x).Value)).First();
                page.Big = new BoardArt.GChart { Kind = "xy", Title = $"주급보다 더 해 준 선수는 {A3Last(over.Name)}",
                    Sub = "점선은 우리 팀에서 그 주급일 때의 보통 평점. 위에 있을수록 몸값을 했어요", Legend = new[] { (over.Name, 0), ("새 얼굴", 3) },
                    YLabel = "↑ 평균 평점", YLow = A3PlayerRate(paidPlayers.Min(x => x.AverageRating)), YHigh = A3PlayerRate(paidPlayers.Max(x => x.AverageRating)),
                    XLow = A3Shown(paidPlayers.Min(x => A3WageValue(x))), XHigh = A3Shown(paidPlayers.Max(x => A3WageValue(x))), XLabel = "주급 →", Trend = true,
                    Items = paidPlayers.Select(x => A3GI(x.Name, null, (float)A3WageValue(x).Value, A3Last(x.Name), x == over ? 0 : newcomers.Contains(x) ? 2 : 1, x.Name, null, (float)x.AverageRating)).ToArray() };
            }
            var row = new List<BoardArt.GChart>();
            var fees = incoming.Where(t => t.Fee > 0).OrderByDescending(t => t.Fee).Take(5)
                .Concat(deals.Where(t => !t.Incoming && t.Fee > 0).OrderByDescending(t => t.Fee).Take(5)).ToArray();
            if (fees.Length > 0)
                row.Add(new BoardArt.GChart { Kind = "hbars", Weight = 1.15f, Title = $"{d.Arrivals.Count}명이 들어오고 {d.Departures.Count}명이 나갔다",
                    Sub = "이적료가 있는 거래만, 큰 순서 · 위는 영입, 아래는 방출",
                    Items = fees.Select(t => A3GI(t.Deal.Player, A3Layout.Known(t.Deal.OtherClub) ? t.Deal.OtherClub + (t.Incoming ? "에서" : "로") + (t.Deal.Loan ? " · 임대" : "") : t.Deal.Loan ? "임대" : null,
                        (float)t.Fee.Value, A3Money(t.Fee), t.Incoming ? 0 : 3, t.Incoming ? t.Player?.Name : null)).ToArray() });
            var wages = played.Concat(Rx.Players.Rows).Distinct().Where(x => x.WeeklyWage is double w && w > 0 && double.IsFinite(w)).OrderByDescending(x => A3WageValue(x)).Take(8).ToArray();
            if (finances && wages.Length >= 3)
                row.Add(new BoardArt.GChart { Kind = "hbars", Title = $"주급이 가장 많은 선수는 {A3Last(wages[0].Name)}", Sub = "주급 순서 · 새 얼굴은 다른 색",
                    Items = wages.Select(x => A3GI(x.Name, x.Appearances + "경기" + (RecapRcx.PlayerPage.Rated(x) ? " · 평점 " + A3PlayerRate(x.AverageRating) : ""),
                        (float)A3WageValue(x).Value, A3Wage(x), newcomers.Contains(x) ? 2 : 1, x.Name)).ToArray() });
            if (row.Count > 0) page.Rows.Add(row.ToArray());
            if (finances)
            {
                var meters = new List<BoardArt.GItem>();
                if (d.WeeklyWages is double ww && d.WeeklyWageBudget is double wb && wb > 0 && double.IsFinite(ww) && double.IsFinite(wb))
                    meters.Add(A3GI("주급 총액", "예산 " + A3Money(wb) + (ww > wb ? " · " + A3Money(ww - wb) + " 넘침" : " · 여유 " + A3Money(wb - ww)), (float)Math.Min(1d, ww / wb), A3Money(ww), 0));
                if (d.TransferBudget is double tb && d.TransferBudgetStart is double ts && ts > 0 && double.IsFinite(tb) && double.IsFinite(ts))
                    meters.Add(A3GI("남은 이적 예산", "시즌 시작 때 " + A3Money(ts), (float)Math.Max(0d, Math.Min(1d, tb / ts)), A3Money(tb), 2));
                int pts = played.Sum(x => x.Goals + x.Assists), newPts = newcomers.Sum(x => x.Goals + x.Assists);
                if (pts > 0) meters.Add(A3GI("새 얼굴이 만든 공격 포인트", $"팀 전체 {pts}개 중", newPts / (float)pts, newPts + "개", 3));
                if (meters.Count > 0)
                {
                    string title = d.WeeklyWages is double a && d.WeeklyWageBudget is double b && b > 0 ? $"주급 예산의 {(100d * a / b).ToString("0.#", CultureInfo.InvariantCulture)}%를 쓰고 있다" : "구단 재정";
                    page.Rows.Add(new[] { new BoardArt.GChart { Kind = "meters", Title = title, Sub = "구단 재정에서 읽은 값", Items = meters.ToArray() } });
                }
            }
            return page.Big == null && page.Rows.Count == 0 ? null : page;
        }

        // ---------- chapter 5: honours and records ----------
        private BoardArt.GPage A3GraphFive()
        {
            var d = Rx.Data; var record = Rx.Records;
            var page = A3GraphPage(A3GraphLeague());
            var awards = Rx.Players.Official.Where(a => A3Layout.Known(a.Recipient) && A3Layout.Known(a.Name) &&
                (!a.Date.HasValue || !d.Date.HasValue || a.Date.Value.Date <= d.Date.Value.Date)).ToArray();
            var squad = Rx.Players.Rows.Where(p => A3UsableName(p.Name)).ToArray();
            var potm = A3PlayerAwards(squad).OrderByDescending(a => a.Value).ThenBy(a => a.Key, StringComparer.Ordinal).ToArray();
            if (awards.Length > 0)
            {
                page.Head1 = "시상대에"; page.Head2 = awards.Length + "번 섰다.";
                var most = awards.GroupBy(a => a.Recipient).OrderByDescending(g => g.Count()).First();
                page.Sub = new[] { $"{most.Key}의 이름이 가장 많이, {most.Count()}번 불렸어요." };
            }
            else if (potm.Length > 0)
            {
                page.Head1 = "경기 최우수 선수,"; page.Head2 = $"{A3Last(potm[0].Key)} {potm[0].Value}번.";
                page.Sub = new[] { "공식 수상은 아직 없어요." + (potm.Length > 1 ? $" {potm[1].Key} {potm[1].Value}번이 뒤를 이어요." : "") };
            }
            else if (record.Unbeaten?.Count > 0) { page.Head1 = "가장 길게 지지 않은 때,"; page.Head2 = record.Unbeaten.Count + "경기."; }
            else return null;
            string Span(RecapRcx.RecordRun run) => run?.First > 0 ? run.First + "~" + run.Last + "번째 경기" : "리그";
            int league = Math.Max(1, record.LeagueCount);
            page.Kpis = new[]
            {
                ("최장 무패", (record.Unbeaten?.Count ?? 0).ToString(), "경기", (record.Unbeaten?.Count ?? 0) / (float)league, Span(record.Unbeaten)),
                ("최장 연승", (record.WinsRun?.Count ?? 0).ToString(), "경기", (record.WinsRun?.Count ?? 0) / (float)league, Span(record.WinsRun)),
                ("무실점", record.CleanSheets.ToString(), "경기", record.CleanSheets / (float)league, $"리그 {record.LeagueCount}경기 중"),
                d.BadgeScore is int score ? ("업적 점수", score.ToString(), "점", -1f, d.EarnedBadges.Count > 0 ? $"업적 {d.EarnedBadges.Count}개" : "시즌 누적")
                    : ("공식 수상", awards.Length.ToString(), "번", -1f, "선수와 감독"),
            };
            // big: points per game by season (as the app), else by month of this season
            var past = d.PastSeasons.Where(s => s != null && s.Played > 0).OrderBy(s => s.Season, StringComparer.Ordinal).TakeLast(4).ToList();
            var now = Rx.Cover.Total;
            if (past.Count >= 1 && now != null && now.Played > 0)
            {
                var seasons = past.Select(s => (s.Season, s.Division, s.Points / (double)s.Played, s.Position)).ToList();
                seasons.Add((d.Season, d.Division, (Rx.Cover.Points ?? now.Points) / (double)now.Played, Rx.Cover.Position));
                int rank = 1 + seasons.Count(s => s.Item3 > seasons[^1].Item3 + 1e-9);
                page.Big = new BoardArt.GChart { Kind = "cols", Title = $"경기당 승점은 {seasons.Count}시즌 중 {rank}번째", Sub = "시즌마다 리그 한 경기에서 딴 평균 승점 · 리그가 다른 시즌도 함께",
                    V = seasons.Select(s => (float)s.Item3).ToArray(), Texts = seasons.Select(s => s.Item3.ToString("0.00", CultureInfo.InvariantCulture)).ToArray(),
                    Labels = seasons.Select(s => s.Item1 ?? "").ToArray(), Notes = seasons.Select(s => s.Item2 ?? "").ToArray(),
                    Inside = seasons.Select(s => s.Item4 is int pos ? pos + "위" : "").ToArray(), Lit = seasons.Count - 1 };
            }
            else
            {
                var months = Rx.Flow.Months.Where(m => m.Count > 0).ToArray();
                if (months.Length >= 2)
                {
                    var best = A3BestMonth(months, m => m.Ppg);
                    page.Big = new BoardArt.GChart { Kind = "cols", Title = $"경기당 승점은 {best.Month}월이 가장 높았다, {best.Ppg.ToString("0.00", CultureInfo.InvariantCulture)}",
                        Sub = "달마다 리그 한 경기에서 딴 평균 승점 · 막대 안은 그 달의 승점 (지난 시즌 기록이 아직 없어 이번 시즌 달로 그렸어요)",
                        V = months.Select(m => (float)m.Ppg).ToArray(), Texts = months.Select(m => m.Ppg.ToString("0.00", CultureInfo.InvariantCulture)).ToArray(),
                        Labels = months.Select(m => m.Month + "월").ToArray(), Notes = months.Select(m => m.Count + "경기").ToArray(),
                        Inside = months.Select(m => m.Points + "점").ToArray(), Lit = Array.IndexOf(months, best), Faint = months.Select(m => A3ShortMonth(m)).ToArray() };
                }
            }
            var row = new List<BoardArt.GChart>();
            if (awards.Length > 0)
                row.Add(new BoardArt.GChart { Kind = "names", Title = "상을 받은 이름들", Sub = "이번 시즌 공식 수상",
                    Items = awards.Take(6).Select(a => A3GI(a.Recipient, a.Name, 0f, A3Layout.Known(a.Detail) ? a.Detail : a.Date?.ToString("yyyy.MM"), 1,
                        squad.Any(p => string.Equals(p.Name, a.Recipient, StringComparison.OrdinalIgnoreCase)) ? a.Recipient : null)).ToArray() });
            if (potm.Length > 0)
                row.Add(new BoardArt.GChart { Kind = "hbars", Title = $"경기 최우수 선수는 {A3Last(potm[0].Key)}가 가장 많이", Sub = "공식 경기에서 경기 최우수 선수로 뽑힌 횟수",
                    Items = potm.Take(7).Select((a, i) => A3GI(a.Key, null, a.Value, a.Value + "번", i == 0 ? 0 : 1,
                        squad.FirstOrDefault(p => string.Equals(p.Name.Trim(), a.Key, StringComparison.OrdinalIgnoreCase))?.Name)).ToArray() });
            var leads = new List<BoardArt.GItem>();
            var played = squad.Where(p => p.Appearances > 0).ToArray();
            if (played.Length > 0)
            {
                var g = played.OrderByDescending(p => p.Goals).First(); if (g.Goals > 0) leads.Add(A3GI(g.Name, "최다 득점", 0f, g.Goals + "골", 1, g.Name));
                var a = played.OrderByDescending(p => p.Assists).First(); if (a.Assists > 0) leads.Add(A3GI(a.Name, "최다 도움", 0f, a.Assists + "도움", 1, a.Name));
                var m = played.OrderByDescending(p => p.Minutes).First(); leads.Add(A3GI(m.Name, "최다 출전", 0f, m.Appearances + "경기 · " + m.Minutes.ToString("N0") + "분", 1, m.Name));
                var r = played.Where(p => p.Appearances >= 5 && RecapRcx.PlayerPage.Rated(p)).OrderByDescending(p => p.AverageRating).FirstOrDefault();
                if (r != null) leads.Add(A3GI(r.Name, "평균 평점 · 5경기 이상", 0f, A3PlayerRate(r.AverageRating), 1, r.Name));
            }
            if (leads.Count > 0 && row.Count < 2) row.Add(new BoardArt.GChart { Kind = "names", Title = "부문마다 가장 앞선 이름", Sub = "이번 시즌 우리 팀 기록", Items = leads.ToArray() });
            if (row.Count > 0) page.Rows.Add(row.ToArray());
            if (A3FunManager() is { } boss) page.Rows.Insert(0, new[] { new BoardArt.GChart { Kind = "fun", Title = "감독 카드", Sub = "점수는 감독 성적표와 같아요", Fun = boss } });   // season-fun-v1
            if (A3Awards() is { Length: > 0 } show) page.Rows.Insert(0, new[] { new BoardArt.GChart { Kind = "awards", Title = "시즌 시상식", Sub = "이번 시즌 우리 팀에서 상을 받은 선수들", Awards = show } });
            var gates = A3OfficialMatches();
            var nums = new List<(string, string, string)>();
            var peak = gates.Where(m => m.GoalsFor > 0).OrderByDescending(m => m.GoalsFor - m.GoalsAgainst).ThenByDescending(m => m.GoalsFor).FirstOrDefault();
            if (peak != null && peak.Outcome == 'W') nums.Add(($"{peak.GoalsFor}-{peak.GoalsAgainst}", "", "가장 크게 이긴 경기" + (A3LgKnown(peak.Opponent) ? " · " + peak.Opponent : "")));
            var crowd = gates.Where(m => m.Attendance > 0).OrderByDescending(m => m.Attendance).FirstOrDefault();
            if (crowd != null) nums.Add((crowd.Attendance.Value.ToString("N0"), "명", "가장 많이 온 날" + (A3LgKnown(crowd.Opponent) ? " · " + crowd.Opponent : "")));
            var high = Rx.Flow.Months.OrderByDescending(m => m.Points).FirstOrDefault();
            if (high != null && high.Points > 0) nums.Add((high.Points.ToString(), "점", $"한 달에 가장 많이 딴 승점 · {high.Month}월"));
            if (leads.Count > 0 && row.Count >= 2 && nums.Count < 4) nums.Add((leads[0].Text, "", leads[0].Note + " · " + leads[0].Label));
            if (nums.Count > 0) page.Rows.Add(new[] { new BoardArt.GChart { Kind = "numbers", Title = "기록으로 남은 시즌", Sub = "공식 경기에서", Numbers = nums.ToArray() } });
            return page;
        }

        // ---------- chapter 6: fans, club and paper ----------
        private BoardArt.GPage A3GraphSix()
        {
            var d = Rx.Data;
            var gates = A3OfficialMatches().Where(g => g.Home && g.Attendance > 0).ToArray();
            // v11: FM's own average first, the same number as the chapter's headline sentence (the game list gave 24,453 beside 24,452)
            double avg = Math.Round(d.HomeCrowd is double fm && fm > 0 ? fm : gates.Length > 0 ? gates.Average(g => g.Attendance.Value) : 0);
            if (avg <= 0) return null;
            var page = A3GraphPage((Rx.Cover.League ?? d.Division) + (gates.Length > 0 ? " · 홈 " + gates.Length + "경기" : ""));
            var blocks = Rx.Doc.Sections.SelectMany(s => s.Blocks).ToArray();
            var fans = blocks.OfType<FanFeed>().FirstOrDefault();
            string mood = A3Layout.Known(d.Supporters?.Overall) ? d.Supporters.Overall : fans?.MoodLabel;
            page.Head1 = "경기마다"; page.Head2 = avg.ToString("N0") + "명.";
            if (A3Layout.Known(mood)) page.Sub = new[] { mood };
            int cap = d.StadiumCapacity ?? 0;
            int full = cap > 0 ? gates.Count(g => g.Attendance >= cap * .95) : 0;
            var kpis = new List<(string, string, string, float, string)>();
            if (cap > 0) kpis.Add(("좌석 점유율", ((int)Math.Round(100d * avg / cap, MidpointRounding.AwayFromZero)).ToString(CultureInfo.InvariantCulture), "%", (float)Math.Min(1d, avg / cap), $"전체 {cap:N0}석"));
            if (cap > 0 && gates.Length > 0) kpis.Add(("거의 다 찬 날", full.ToString(), "경기", full / (float)gates.Length, $"홈 {gates.Length}경기 중"));
            if (d.SeasonTicketHolders is int season && season > 0) kpis.Add(("시즌권", season.ToString("N0"), "명", cap > 0 ? Math.Min(1f, season / (float)cap) : -1f, cap > 0 ? $"좌석의 {A3Pct(season, cap)}%" : "보유 인원"));
            if (gates.Length > 0) kpis.Add(("총관중", gates.Sum(g => (long)g.Attendance.Value).ToString("N0"), "명", -1f, $"홈 {gates.Length}경기"));
            page.Kpis = kpis.Take(4).ToArray();
            var high = gates.OrderByDescending(g => g.Attendance).FirstOrDefault(); var low = gates.OrderBy(g => g.Attendance).FirstOrDefault();
            var bars = new List<BoardArt.GItem>();
            if (high != null) bars.Add(A3GI("가장 많이 온 날", (A3LgKnown(high.Opponent) ? high.Opponent + "전" : "") + (high.Date.HasValue ? " · " + A3Day(high.Date) : ""), high.Attendance.Value, high.Attendance.Value.ToString("N0"), 1));
            if (cap > 0) bars.Add(A3GI("전체 좌석", A3Layout.Known(d.StadiumName) ? A3Ground(d.StadiumName) : null, cap, cap.ToString("N0"), 1));
            bars.Add(A3GI("평균 관중", gates.Length > 0 ? $"홈 {gates.Length}경기" : "구단 기록", (float)avg, avg.ToString("N0"), 0));
            // v11: an expected crowd within 2% (or 300) of the real one says nothing ("예상보다 1명이 더 찾아왔다")
            bool expected = d.ExpectedAttendance is double ex0 && ex0 > 0 && Math.Abs(avg - ex0) >= Math.Max(300d, avg * .02);
            if (expected && d.ExpectedAttendance is double exp) bars.Add(A3GI("예상 관중", "시즌 전 구단 예상", (float)exp, exp.ToString("N0"), 1));
            if (low != null && low != high) bars.Add(A3GI("가장 적게 온 날", (A3LgKnown(low.Opponent) ? low.Opponent + "전" : "") + (low.Date.HasValue ? " · " + A3Day(low.Date) : ""), low.Attendance.Value, low.Attendance.Value.ToString("N0"), 1));
            string bigTitle = expected && d.ExpectedAttendance is double e
                ? (avg >= e ? $"예상보다 {avg - e:N0}명이 더 찾아왔다" : $"예상보다 {e - avg:N0}명이 덜 왔다")
                : high != null ? $"가장 많이 온 날은 {(A3LgKnown(high.Opponent) ? high.Opponent + "전" : A3Day(high.Date))}" + (cap > 0 && high.Attendance >= cap * .98 ? ", 좌석이 다 찼다" : "") : "홈 관중";
            page.Big = new BoardArt.GChart { Kind = "hbars", Title = bigTitle,
                Sub = "홈 경기 관중" + (expected ? "" : d.ExpectedAttendance is double ex && ex > 0 ? " · 시즌 전 예상과 거의 같았어요" : " · 시즌 전 예상 관중은 FM에서 읽지 못했어요"), Items = bars.ToArray() };
            var row = new List<BoardArt.GChart>();
            var dated = gates.Where(g => g.Date.HasValue).OrderBy(g => g.Date).TakeLast(24).ToArray();
            if (dated.Length >= 3)
            {
                int top = dated.Max(g => g.Attendance.Value);
                var tops = dated.Where(g => g.Attendance == top).ToArray();
                row.Add(new BoardArt.GChart { Kind = "cols", Weight = 1.5f,
                    Title = tops.Length > 1 && tops.All(g => A3LgKnown(g.Opponent)) ? $"관중이 가장 많았던 경기는 {string.Join("와 ", tops.Take(2).Select(g => g.Opponent))}" : $"홈 관중이 가장 많았던 날은 {A3Day(tops[0].Date)}",
                    Sub = $"관중 기록이 있는 홈 {dated.Length}경기, {A3Day(dated[0].Date)} ~ {A3Day(dated[^1].Date)}",
                    V = dated.Select(g => (float)g.Attendance.Value).ToArray(), Texts = dated.Select(g => cap > 0 && g.Attendance >= cap * .98 ? "만석" : "").ToArray(),
                    Lit = Array.IndexOf(dated, tops[0]) });
            }
            var posts = fans?.Posts.Where(x => x != null && A3Layout.Known(x.Text)).OrderByDescending(x => x.Likes).Take(2).Select(x => x.Text).ToArray() ?? Array.Empty<string>();
            if (posts.Length > 0) row.Add(new BoardArt.GChart { Kind = "text", Title = "팬들은 이렇게 말했다", Sub = "팬 게시판에서 추천을 가장 많이 받은 글", Quotes = posts });
            if (row.Count > 0) page.Rows.Add(row.ToArray());
            var row2 = new List<BoardArt.GChart>();
            var paper = blocks.OfType<Newspaper>().FirstOrDefault(x => A3Layout.Known(x.Headline));
            if (paper != null)
                row2.Add(new BoardArt.GChart { Kind = "text", Weight = 1.1f, Title = "신문", Sub = A3Layout.Known(paper.Edition) ? paper.Edition : "이번 호",
                    PaperHead = paper.Headline, PaperBy = A3Layout.Known(paper.Subhead) ? paper.Subhead : null,
                    PaperBody = new[] { paper.Lead }.Where(x => A3Layout.Known(x)).ToArray() });
            var notes = new[] { ("이사회 종합 평가", d.Board?.Overall, 0), ("경기", d.Supporters?.Matches, 1), ("선수단", d.Supporters?.Squad, 1), ("구단 운영", d.Supporters?.Vision, 1) }
                .Where(n => A3Layout.Known(n.Item2)).Take(3).Select(n => new BoardArt.GItem { Label = n.Item1, Text = n.Item2, Ink = n.Item3 }).ToArray();
            if (notes.Length > 0) row2.Add(new BoardArt.GChart { Kind = "notes", Title = "이사회와 팬의 평가", Sub = "FM이 전하는 말 그대로", Items = notes });
            if (row2.Count > 0) page.Rows.Add(row2.ToArray());
            return page;
        }

        // ---------- chapter 7: what comes next ----------
        private BoardArt.GPage A3GraphSeven()
        {
            var d = Rx.Data; var race = new A3Race(Rx);
            var page = A3GraphPage(A3GraphLeague());
            var squad = d.Unavailable.Contains("players") ? Array.Empty<PlayerSeason>() :
                d.Players.Where(p => p != null && A3LgKnown(p.Name) && !p.LoanedOut && p.LoanIn != true && !A3LgKnown(p.YouthTeam)).ToArray();
            var next = race.Remaining.FirstOrDefault();
            var table = race.Table; int me = Array.FindIndex(table, t => t.IsOurs);
            var years = squad.Where(p => p.ContractEnd.HasValue).GroupBy(p => p.ContractEnd.Value.Year).OrderBy(g => g.Key).Take(5)
                .Select((g, i) => (g.Key + "년", g.Count() + "명", g.OrderByDescending(p => p.Minutes).Select(p => p.Name).ToArray(), i == 0)).ToArray();
            var first = years.Length > 0 ? years[0] : default;
            if (next != null && me >= 0)
            {
                page.Head1 = $"다음은 {next.Opponent},";
                int days = next.Date.HasValue && d.Date.HasValue ? (int)(next.Date.Value.Date - d.Date.Value.Date).TotalDays : -1;
                page.Head2 = days > 0 ? $"{days}일 뒤." : days == 0 ? "오늘." : "곧.";
                var before = Rx.Flow.Matches.Where(m => string.Equals(m.Opponent, next.Opponent, StringComparison.OrdinalIgnoreCase)).LastOrDefault();
                page.Sub = new[]
                {
                    string.Join(" · ", new[] { next.Date?.ToString("M월 d일"), next.Home ? "홈" : "원정", next.Competition }.Where(x => A3Layout.Known(x))),
                    before != null ? $"이번 시즌 맞대결은 {(before.Home ? "홈" : "원정")} {before.GoalsFor}-{before.GoalsAgainst} {(before.Outcome == 'W' ? "승리" : before.Outcome == 'D' ? "무승부" : "패배")}였어요." : null,
                }.Where(s => s != null).ToArray();
            }
            else if (years.Length > 0) { page.Head1 = "다음 시즌을 앞두고,"; page.Head2 = $"계약 {first.Item2.TrimEnd('명')}명 끝나."; }
            else return null;
            var kpis = new List<(string, string, string, float, string)>();
            int pts = Rx.Cover.Points ?? Rx.Cover.Total?.Points ?? 0;
            if (race.Left is int left && left > 0) kpis.Add(("남은 리그 경기", left.ToString(), "번", -1f, $"모두 이기면 {pts + 3 * left}점"));
            if (race.Target.Name != null && race.Gap != null) kpis.Add((race.Target.Name, race.Gap, "", -1f, race.Hint ?? ""));
            if (years.Length > 0) kpis.Add(($"{first.Item1}에 끝나는 계약", first.Item2.TrimEnd('명'), "명", squad.Length > 0 ? first.Item3.Length / (float)squad.Length : -1f, $"1군 {squad.Length}명 중"));
            var hurt = d.Injuries.Where(i => i != null && i.Active == true && A3Layout.Known(i.Player)).ToArray();
            kpis.Add(("부상", hurt.Length.ToString(), "명", -1f, hurt.Length > 0 ? string.Join(", ", hurt.Take(2).Select(i => A3Last(i.Player))) : "지금 없음"));
            page.Kpis = kpis.Take(4).ToArray();
            if (next != null && me >= 0 && Array.FindIndex(table, t => string.Equals(t.Team, next.Opponent, StringComparison.OrdinalIgnoreCase)) is int them && them >= 0)
            {
                var a = table[me]; var b = table[them]; int n = table.Length;
                double Per(LeagueRecord r, int x) => r != null && r.Played > 0 ? x / (double)r.Played : 0;
                double maxGf = table.Max(t => Per(t.Record, t.Record?.GoalsFor ?? 0)), maxGa = table.Max(t => Per(t.Record, t.Record?.GoalsAgainst ?? 0)); int maxPts = Math.Max(1, table.Max(t => t.Points ?? 0));
                var pairs = new List<(string, string, float, string, float, int)>
                {
                    ("순위", a.Position + "위", (n + 1 - a.Position) / (float)n, b.Position + "위", (n + 1 - b.Position) / (float)n, a.Position < b.Position ? 0 : a.Position > b.Position ? 1 : -1),
                    ("승점", a.Points + "점", (a.Points ?? 0) / (float)maxPts, b.Points + "점", (b.Points ?? 0) / (float)maxPts, a.Points > b.Points ? 0 : a.Points < b.Points ? 1 : -1),
                };
                double ag = Per(a.Record, a.Record?.GoalsFor ?? 0), bg = Per(b.Record, b.Record?.GoalsFor ?? 0), aa = Per(a.Record, a.Record?.GoalsAgainst ?? 0), ba = Per(b.Record, b.Record?.GoalsAgainst ?? 0);
                if (a.Record?.Played > 0 && b.Record?.Played > 0)
                {
                    pairs.Add(("경기당 득점", A3Rate(ag), (float)(ag / Math.Max(.01, maxGf)), A3Rate(bg), (float)(bg / Math.Max(.01, maxGf)), ag > bg ? 0 : ag < bg ? 1 : -1));
                    pairs.Add(("경기당 실점", A3Rate(aa), (float)(1 - aa / Math.Max(.01, maxGa) * .85), A3Rate(ba), (float)(1 - ba / Math.Max(.01, maxGa) * .85), aa < ba ? 0 : aa > ba ? 1 : -1));
                }
                var recent = A3RecentFive(table);
                string lastFive = null;
                if (recent != null && recent[me] >= 0 && recent[them] >= 0)
                    pairs.Add(("최근 5경기 승점", recent[me] + "점", recent[me] / 15f, recent[them] + "점", recent[them] / 15f, recent[me] > recent[them] ? 0 : recent[me] < recent[them] ? 1 : -1));
                else lastFive = $" · {b.Team}의 최근 5경기는 야고비가 리그 표를 읽을 때 나와요";
                int ahead = pairs.Count(x => x.Item6 == 0), behind = pairs.Count(x => x.Item6 == 1);
                page.Big = new BoardArt.GChart { Kind = "versus",
                    Title = ahead == pairs.Count ? $"{pairs.Count}가지 모두 우리가 앞선다" : behind == pairs.Count ? $"{pairs.Count}가지 모두 {b.Team}이 앞선다" : $"{pairs.Count}가지 가운데 {ahead}가지에서 우리가 앞선다",
                    Sub = "밝은 막대가 더 좋은 쪽" + lastFive,
                    Items = new[] { A3GI(a.Team, null, 0f, null, 0, null, a.Team), A3GI(b.Team, null, 0f, null, 1, null, b.Team) }, Pairs = pairs.ToArray() };
            }
            else if (years.Length > 0)
                page.Big = new BoardArt.GChart { Kind = "groups", Title = $"{first.Item1}에 {first.Item2.TrimEnd('명')}명의 계약이 끝난다", Sub = "해마다 뛴 시간이 많은 순서", Groups = years };
            var row = new List<BoardArt.GChart>();
            var rest = race.Remaining.Take(6).ToArray();
            if (rest.Length > 0 && table.Length > 0)
            {
                int top6 = 0;
                var lanes = rest.Select(m =>
                {
                    var o = table.FirstOrDefault(t => string.Equals(t.Team, m.Opponent, StringComparison.OrdinalIgnoreCase));
                    var before = Rx.Flow.Matches.Where(x => string.Equals(x.Opponent, m.Opponent, StringComparison.OrdinalIgnoreCase)).LastOrDefault();
                    if (o != null && o.Position <= 6) top6++;
                    return A3GI(m.Opponent, string.Join(" ", new[] { A3Day(m.Date), m.Home ? "홈" : "원정" }.Where(s => s != null)), o?.Position ?? 0,
                        before != null ? $"지난번 {before.GoalsFor}-{before.GoalsAgainst}" : "첫 맞대결", o != null && o.Position <= 6 ? 4 : 1, null, m.Opponent);
                }).ToArray();
                row.Add(new BoardArt.GChart { Kind = "lanes", Weight = 1.4f, Teams = table.Length, Up = race.Bands.Playoff > 0 ? race.Bands.Playoff : race.Bands.Promotion,
                    Title = $"다음 {rest.Length}경기에서 6위 안의 팀을 {top6}번 만난다", Sub = "오늘 순위표의 자리 · 색칠한 구간이 승격·플레이오프 자리", Items = lanes });
            }
            if (hurt.Length > 0)
                row.Add(new BoardArt.GChart { Kind = "names", Title = $"{hurt.Length}명이 돌아오길 기다린다", Sub = "부상 선수",
                    Items = hurt.Take(5).Select(i => A3GI(i.Player, i.Description, 0f, i.Duration ?? (i.Days > 0 ? i.Days + "일" : null), 1,
                        squad.Any(p => string.Equals(p.Name, i.Player, StringComparison.OrdinalIgnoreCase)) ? i.Player : null)).ToArray() });
            else if (me >= 0 && race.Bands.Relegation > 0 && table.Length >= race.Bands.Relegation && race.Left is int l2 && l2 > 0 && table[me].Position < race.Bands.Relegation)
            {
                var zone = table.Skip(race.Bands.Relegation - 1).Take(3).ToArray();
                var items = new List<BoardArt.GItem> { A3GI(table[me].Team, table[me].Position + "위 · 지금", table[me].Points ?? 0, table[me].Points + "점", 0, null, table[me].Team) };
                int most = 0;
                foreach (var z in zone)
                {
                    int theirs = Math.Max(0, (race.Left ?? 0) + ((Rx.Cover.Total?.Played ?? 0) - (z.Record?.Played ?? Rx.Cover.Total?.Played ?? 0)));
                    int max = (z.Points ?? 0) + 3 * theirs; most = Math.Max(most, max);
                    items.Add(A3GI(z.Team, z.Position + "위 · 최대", max, $"{z.Points} → {max}", 1, null, z.Team));
                }
                row.Add(new BoardArt.GChart { Kind = "hbars", Title = most < (table[me].Points ?? 0) ? $"강등권은 다 이겨도 {most}점까지" : $"강등권이 다 이기면 {most}점",
                    Sub = "지금 승점과, 남은 경기를 다 이겼을 때", Items = items.ToArray() });
            }
            if (row.Count > 0) page.Rows.Add(row.ToArray());
            if (years.Length > 0 && page.Big?.Kind != "groups")
            {
                string most = first.Item3.Length > 0 ? $", 가장 많이 뛴 이름은 {A3Last(first.Item3[0])}" : "";
                page.Rows.Add(new[] { new BoardArt.GChart { Kind = "groups", Title = $"{first.Item1}에 {first.Item2.TrimEnd('명')}명의 계약이 끝난다{most}", Sub = "해마다 뛴 시간이 많은 순서", Groups = years } });
            }
            return page;
        }

        // Every club's league points from its last five games (Yagobi's table read, else FM's own form text); -1 when not known.
        private int[] A3RecentFive(RecapRcx.FlowStanding[] table)
        {
            var d = Rx.Data; var res = Enumerable.Repeat(-1, table.Length).ToArray(); bool any = false;
            var lab = LivePublished.LabResults;
            if (lab != null && string.Equals(lab.Division, d.Division, StringComparison.OrdinalIgnoreCase))
                for (int i = 0; i < table.Length; i++)
                {
                    var t = table[i].IsOurs ? lab.Teams.FirstOrDefault(x => x.Mine == 1) : lab.Teams.FirstOrDefault(x => string.Equals(x.Name, table[i].Team, StringComparison.OrdinalIgnoreCase));
                    if (t == null || t.Games.Length < 5) continue;
                    res[i] = t.Games.OrderBy(x => x.Day).TakeLast(5).Sum(x => x.Gf > x.Ga ? 3 : x.Gf == x.Ga ? 1 : 0); any = true;
                }
            for (int i = 0; i < table.Length; i++)
            {
                if (res[i] >= 0) continue;
                string raw = table[i].IsOurs ? string.Concat(Rx.Flow.Matches.Select(m => m.Outcome)) :
                    d.TeamFormRaw.TryGetValue(table[i].Team ?? "", out var text) ? A3LeagueRules.Form(text) : null;
                if (raw == null || raw.Length < 5) continue;
                res[i] = raw.Substring(raw.Length - 5).Sum(ch => ch is 'W' or '승' ? 3 : ch is 'D' or '무' ? 1 : 0); any = true;   // A3LeagueRules.Form gives 승/무/패
            }
            return any ? res : null;
        }
    }
}
