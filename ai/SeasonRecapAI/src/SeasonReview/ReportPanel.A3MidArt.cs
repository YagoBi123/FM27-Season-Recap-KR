using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // mid-cast-v1 (jacob 12-27 "다 조합을 잘 만들어바"): what the three painted pages of the half-season recap say (BoardArt.RecapMid.cs
    // paints them). The sums are MidRecap's and A3Race's; nothing is predicted and nothing is written to FM. When a page cannot be
    // painted (a live match, a narrow panel, no letters) the ordinary boxes stand in its place.
    internal sealed partial class ReportPanel
    {
        private int _a3MidTask;    // the job picked on the winter page, kept for this session
        private int _a3MidTable;   // the old chapter open in '표 더 보기'

        private static readonly string[] A3Counts = { "", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열" };
        private static string A3Count10(int n) => n > 0 && n < A3Counts.Length ? A3Counts[n] : n.ToString();
        private static string A3First(string name) => string.IsNullOrWhiteSpace(name) ? "" : StringInfo.GetNextTextElement(name.Trim()).ToUpperInvariant();
        private string A3MidMark(PlayerSeason p, string name) => A3MidHasFace(p) ? null : p?.SquadNumber > 0 ? p.SquadNumber.ToString() : A3First(MidRecap.ShortName(name));

        // The name only when its picture will come (the number would show through a cut-out face), else the number or letter.
        private bool A3MidHasFace(PlayerSeason p) => p != null && Rx.Doc.Artwork?.Face(p.PersonId) is { } face && face != Rx.Doc.Artwork.Kit;
        private string A3MidFace(PlayerSeason p) => A3MidHasFace(p) ? p.Name : null;

        private bool A3MidPainted(VisualElement host, int index)
        {
            if (index is < 0 or > 2 || _a3PaintBroken || LiveMatch.LiveNow || RxWidth < 900f || _rxPixelsPerUnit <= 0f) return false;
            BoardArt.MidPage mid; var look = A3MidPageLook;
            var actions = Array.Empty<Action>();
            try { mid = index == 0 ? A3MidFirst() : index == 1 ? A3MidSecond() : A3MidWinter(out actions); if (mid != null) A3MidCoreOf(mid, look, ref actions); }
            catch (Exception e) { Plugin.L.LogWarning("[recap-draw] mid page " + (index + 1) + ": " + e.Message); return false; }
            if (mid == null) return false;
            A3DropPaint(keep: true);
            var page = new BoardArt.GPage { Club = Rx.Cover.Club ?? Rx.Data.Club, Look = look, Mid = mid };
            int seat = 10 + index;   // its own place in the measured rooms, apart from the season's chapters
            float width = A3GraphWidth(page, seat), scale = Mathf.Clamp(width * _rxPixelsPerUnit / page.Width, .6f, 2.4f);
            var image = new VisualElement { pickingMode = PickingMode.Ignore };
            image.style.width = new StyleLength(width);
            image.style.height = new StyleLength(width * BoardArt.GraphHeight(page) / page.Width);
            image.style.flexShrink = new StyleFloat(0f);
            image.style.alignSelf = new StyleEnum<Align>(Align.Center);
            image.style.position = new StyleEnum<Position>(Position.Relative);
            host.Add(image);
            // a pick on the winter page paints the page again: the last picture stays up until the new one is there
            var job = new A3PaintJob { Bind = _rxBinding, Letters = ArtLetters(), Graph = page, Look = look, Image = image, Width = width, Scale = scale, Actions = actions, Part = "mid" + index, Key = null };
            A3GraphRefit(job, page, seat);
            var kept = _a3Keep.FirstOrDefault(j => j.Part == job.Part && j.Look == look && Math.Abs(j.Width - width) < .5f && j.Texture != null);
            if (kept != null)
            {
                _a3Keep.Remove(kept);
                job.Old = kept.Texture; kept.Texture = null;
                SetPicture(image, job.Old);
            }
            else image.style.backgroundColor = new StyleColor(look == BoardArt.PageLook.Cast ? new Color(.031f, .063f, .141f) : look == BoardArt.PageLook.Clean ? new Color(.937f, .937f, .949f) : A3PageBack(look));
            _a3Paints.Add(job);
            return true;
        }

        // 표 더 보기: the four chapters of the first version, one at a time.
        private void A3MidTables(VisualElement host)
        {
            string[] names = { "전반기 표", "선수 표", "후반기 표", "이적시장 표" };
            var keys = RxLine(host, RxRow, RxGap);
            for (int i = 0; i < names.Length; i++)
            {
                int at = i;
                RxButton(keys, names[i], () => { if (_a3MidTable == at) return; _a3MidTable = at; RxRefresh(); }, _a3MidTable == at, 1f);
            }
            switch (_a3MidTable)
            {
                case 0: A3MidHome(host); break;
                case 1: A3MidPlayers(host); break;
                case 2: A3MidAhead(host); break;
                default: A3MidMarket(host); break;
            }
        }

        /// <summary>Points still needed to end above every club below us at its pace of today; 0 when nothing can be said.</summary>
        private int A3MidNeed(A3Race race)
        {
            var v = Rx.Cover;
            if (!race.CompleteTable || race.Left is not > 0 || v.Position is not int place || v.Points is not int points || v.Total == null) return 0;
            double chase = race.Table.Where(t => t.Position > place && t.Points.HasValue && t.Record?.Played > 0)
                .Select(t => t.Points.Value + (double)t.Points.Value / t.Record.Played * (v.Total.Played + race.Left.Value - t.Record.Played))
                .DefaultIfEmpty(0).Max();
            int need = (int)Math.Floor(chase) + 1 - points;
            return need > 0 && need <= 3 * race.Left ? need : 0;
        }

        private static string A3MidWay(int need, int left)
        {
            int won = need / 3, drawn = need % 3;
            return won + drawn <= left ? $"{left}경기에서 {(won > 0 ? won + "승" : "")}{(drawn > 0 ? (won > 0 ? " " : "") + drawn + "무" : "")}면 돼요" : $"남은 경기는 {left}번이에요";
        }

        // The men most often chosen, on the lines FM gives them: across the pitch in order, wide men wide.
        private BoardArt.MidSpot[] A3MidSpots(Func<PlayerSeason, LineupPlayer, (string Value, int Tone, bool Dim)> say)
        {
            var men = Rx.Data.MatchLineup?.Players?.Where(p => p != null && p.Line is >= 0 and <= 6 && A3UsableName(p.Name)).ToArray();
            if (men == null || men.Length is < 7 or > 11) return Array.Empty<BoardArt.MidSpot>();
            var lines = men.GroupBy(p => p.Line.Value).OrderBy(g => g.Key).ToArray();
            var spots = new List<BoardArt.MidSpot>();
            for (int l = 0; l < lines.Length; l++)
            {
                var line = lines[l].OrderBy(p => p.IndexAcrossPitch).ToArray(); int n = line.Length;
                float y = l == 0 ? .03f : l == lines.Length - 1 ? 1f : lines.Length <= 3 ? .45f : .2f + .46f * (l - 1) / Math.Max(1, lines.Length - 3);
                for (int i = 0; i < n; i++)
                {
                    string code = (line[i].Position ?? "").Trim().ToUpperInvariant();
                    bool wide = code.Length > 1 && (code[^1] is 'L' or 'R') && !code.EndsWith("CL", StringComparison.Ordinal) && !code.EndsWith("CR", StringComparison.Ordinal);
                    float x = n switch { 1 => wide ? code[^1] == 'L' ? .14f : .86f : .5f, 2 => wide ? i == 0 ? .14f : .86f : i == 0 ? .34f : .66f, 3 => .14f + .36f * i, 4 => i == 0 ? .13f : i == 3 ? .87f : i == 1 ? .375f : .625f, _ => .08f + .84f * i / (n - 1) };
                    var man = line[i];
                    var p = Rx.Data.Players.FirstOrDefault(q => q != null && (man.PersonId.HasValue && q.PersonId.HasValue ? man.PersonId == q.PersonId : man.Name == q.Name));
                    var (value, tone, dim) = say(p, man);
                    spots.Add(new BoardArt.MidSpot { Name = MidRecap.ShortName(man.Name), Face = A3MidFace(p), Letter = A3MidMark(p, man.Name), Value = value, X = x, Y = wide && n >= 4 ? y + .03f : y, Tone = tone, Dim = dim });
                }
            }
            return spots.ToArray();
        }

        private string A3MidRate(PlayerSeason p) => p != null && RecapRcx.PlayerPage.Rated(p) ? A3PlayerRate(p.AverageRating) : "";
        private string A3MidRight() => A3AirRight() + (Rx.Cover.Total?.Played > 0 ? ", " + Rx.Cover.Total.Played + "경기" : "");

        // ---------- 전반기 ----------
        private BoardArt.MidPage A3MidFirst()
        {
            var v = Rx.Cover; var d = Rx.Data; var r = v.Total;
            if (r == null || r.Played <= 0 || v.Position is not int pos || pos <= 0) return null;
            var race = new A3Race(Rx); var games = Rx.Flow.Matches; int points = v.Points ?? r.Points;
            var page = new BoardArt.MidPage { Kind = 0, Title = (v.Club ?? d.Club) + (MidRecap.OpensItself(d) ? ", 전반기 끝" : $", {r.Played}경기까지"), Right = A3MidRight(), Place = pos + "위" };
            page.PlaceHead = d.MediaPrediction is int media && media > 0 ? media == pos ? "언론 예상도 " + media + "위였어요" : $"언론 예상은 {media}위였어요" : "지금 순위예요";
            if (race.CompleteTable)
            {
                string Gap(int at) => at >= 0 && at < race.Table.Length && race.Table[at].Points is int other ? $"{race.Table[at].Position}위와 {Math.Abs(other - points)}점" : null;
                var gaps = new[] { Gap(pos), Gap(pos - 2) }.Where(s => s != null).ToArray();
                if (gaps.Length > 0) page.PlaceNote = string.Join(", ", gaps) + " 차";
            }
            var mvp = Rx.Players.Mvp;
            if (mvp != null)
            {
                page.MvpHead = "전반기 MVP";
                page.Mvp = new BoardArt.MidMan { Name = MidRecap.ShortName(mvp.Name), Face = A3MidFace(mvp), Letter = A3MidMark(mvp, mvp.Name), Big = A3MidRate(mvp),
                    Note = mvp.Goals + mvp.Assists > 0 ? $"{mvp.Goals}골 {mvp.Assists}도움" : mvp.Appearances + "경기" };
            }
            page.Spots = A3MidSpots((p, man) => (A3MidRate(p), p != null && p == mvp ? 4 : 0, false));

            var places = MidRecap.LeaguePlaces(d, null);
            (string, int) Rank(string name) => places.FirstOrDefault(x => x.Name == name) is { } x ? ($"리그 {x.Rank}위", x.Quarter == 0 ? 2 : x.Quarter >= 2 ? 3 : 1) : (null, 1);
            var (made, madeTone) = Rank("득점"); var (given, givenTone) = Rank("실점");
            int? year = MidRecap.AgainstLastSeason(d, r.Played, points);
            var rows = new List<(string, string, string, int)>
            {
                (points.ToString(), "승점", year is int y ? "작년 " + (points - y) : "경기당 " + RxFlowRate((double)points / r.Played), 1),
                (r.Won + "승", "이긴 경기", $"{r.Drawn}무 {r.Lost}패", 1),
                (r.GoalsFor.ToString(), "넣은 골", made ?? "경기당 " + RxFlowRate((double)r.GoalsFor / r.Played), madeTone),
                (r.GoalsAgainst.ToString(), "내준 골", given ?? "경기당 " + RxFlowRate((double)r.GoalsAgainst / r.Played), givenTone),
            };
            if (v.Home?.Played > 0 && v.Away?.Played > 0) rows.Add((RxFlowRate((double)v.Home.Points / v.Home.Played), "홈 승점", "원정 " + RxFlowRate((double)v.Away.Points / v.Away.Played), 1));
            if (race.CompleteTable)
            {
                var top = games.Where(m => race.Opponents.TryGetValue(m.Opponent, out var t) && A3Story.Tier(t.Position, race.Table.Length) == 0).ToArray();
                int won = top.Count(m => m.Outcome == 'W'), lost = top.Count(m => m.Outcome == 'L');
                if (top.Length > 0) rows.Add((won + "승", A3Story.TierName(0, race.Table.Length) + " 상대", $"{top.Length - won - lost}무 {lost}패", won < lost ? 3 : won > lost ? 2 : 1));
            }
            page.Rows = rows.ToArray();

            page.Goals = games.Select(m => m.GoalsFor - m.GoalsAgainst).ToArray();
            var data = A3GraphRead();
            if (data?.Ours != null && data.Ours.Length == games.Length) page.Way = data.Ours;
            var months = new List<(int At, int Count, int Points, int Month)>();
            for (int i = 0; i < games.Length; i++)
            {
                if (games[i].Date is not DateTime day) { months.Clear(); break; }
                int pts = games[i].Outcome == 'W' ? 3 : games[i].Outcome == 'D' ? 1 : 0;
                if (months.Count > 0 && months[^1].Month == day.Month) { var m = months[^1]; months[^1] = (m.At, m.Count + 1, m.Points + pts, m.Month); }
                else months.Add((i, 1, pts, day.Month));
            }
            int best = months.Count > 0 ? months.Max(m => m.Points) : 0;
            page.Months = months.Select(m => (m.At, m.Count, $"{m.Month}월 {m.Points}점", m.Points == best)).ToArray();
            A3MidTarget(page, race, pos);
            return page;
        }

        private void A3MidTarget(BoardArt.MidPage page, A3Race race, int pos)
        {
            int left = race.Left ?? race.Remaining.Length, need = A3MidNeed(race);
            page.NeedHead = need > 0 ? $"{pos}위를 지키려면 더 필요해요" : "남은 리그 경기";
            page.Need = need > 0 ? need + "점" : left + "경기";
            page.NeedNote = need > 0 ? "남은 " + A3MidWay(need, left) : A3MidSplit(race) ?? "";
            page.Tiers = race.CompleteTable ? race.Remaining.Select(m => race.Opponents.TryGetValue(m.Opponent, out var t) ? A3Story.Tier(t.Position, race.Table.Length) : -1).ToArray() : Array.Empty<int>();
        }

        // ---------- 후반기 ----------
        private BoardArt.MidPage A3MidSecond()
        {
            var v = Rx.Cover; var d = Rx.Data; var race = new A3Race(Rx);
            if (v.Total == null || v.Total.Played <= 0 || v.Points is not int points || v.Position is not int pos || race.Left is not int left || left <= 0) return null;
            var games = Rx.Flow.Matches; int need = A3MidNeed(race);
            var page = new BoardArt.MidPage { Kind = 1, Title = $"후반기, {left}경기가 남았어요", Right = A3MidSplit(race)?.Replace(" · ", "경기, ") is { } split ? split + "경기" : A3MidRight(), Left = left, Now = $"지금 {points}점, {pos}위" };
            page.NeedHead = need > 0 ? $"{pos}위를 지키려면 {need}점이 더 필요해요" : "모은 승점과 남은 길";
            page.NeedNote = need > 0 ? "남은 " + A3MidWay(need, left) : $"지금 {points}점이에요";
            int sum = 0; var line = games.Select(m => sum += m.Outcome == 'W' ? 3 : m.Outcome == 'D' ? 1 : 0).ToArray();
            if (line.Length != v.Total.Played || sum != points) line = Enumerable.Range(1, v.Total.Played).Select(i => (int)Math.Round((double)points * i / v.Total.Played)).ToArray();   // a points deduction or a missing game: the straight way to today's points
            page.Points = line;
            var paces = MidRecap.Paces(points, left, v.Total, v.Home, v.Away, Rx.Flow.Months.LastOrDefault());
            if (paces.Length > 0)
            {
                var now = paces.First(p => p.Name == "지금처럼"); var most = paces.First(); var least = paces.Last(); int all = v.Total.Played + left;
                bool table = race.CompleteTable && race.Table.All(t => t.Points.HasValue && t.Record?.Played > 0);
                string Rank(int total) => table ? ", " + (1 + race.Table.Count(t => !t.IsOurs && (double)t.Points.Value / t.Record.Played * all > total)) + "위권" : "";
                page.Paces = new[] { most, now, least }.Where((p, i) => i == 1 || p.Total != now.Total).Select(p => (p.Total, p.Total + "점" + Rank(p.Total), p.Name.Replace("모두 ", "") + " 모으면", p == now ? 4 : p.Total > now.Total ? 2 : 3)).ToArray();
                page.Foot = "예측이 아니라 계산이에요. 다른 팀은 지금 속도 그대로라고 봤어요.";
            }
            var again = MidRecap.Rematches(games, race.Remaining);
            if (race.CompleteTable)
            {
                page.Cells = race.Remaining.Select(m => (race.Opponents.TryGetValue(m.Opponent, out var t) ? t.Position : 0, t == null ? -1 : A3Story.Tier(t.Position, race.Table.Length), again.Any(x => x.Next == m))).ToArray();
                page.CellNote = "빨강 " + A3Story.TierName(0, race.Table.Length) + (again.Length > 0 ? ", 테두리는 갚을 팀" : "");
            }
            if (again.Length > 0)
            {
                page.AgainHead = $"전반기에 진 {A3Count10(again.Length)} 팀, 다시 만나요";
                page.AgainSide = $"홈 {again.Count(x => x.Next.Home)}경기, 원정 {again.Count(x => !x.Next.Home)}경기";
                page.Again = again.Take(7).Select(x => (x.Next.Opponent, $"{x.Lost.GoalsFor}-{x.Lost.GoalsAgainst}", A3MidWhen(x.Next))).ToArray();
            }
            else
            {
                page.AgainHead = "다음 상대"; page.AgainSide = "상대의 지금 순위";
                page.Again = race.Remaining.Take(6).Select(m => (m.Opponent, race.Opponents.TryGetValue(m.Opponent, out var t) ? t.Position + "위" : "", A3MidWhen(m))).ToArray();
            }
            var people = new List<BoardArt.MidMan>();
            if (!d.Unavailable.Contains("players"))
            {
                BoardArt.MidMan Man(PlayerSeason p, string note, int tone) => new() { Name = MidRecap.ShortName(p.Name), Face = A3MidFace(p), Letter = A3MidMark(p, p.Name), Note = note, Tone = tone };
                foreach (var (p, days) in d.Players.Where(MidRecap.Available).Select(p => (p, MidRecap.InjuryDays(d, p))).Where(x => x.Item2 >= 7).OrderByDescending(x => x.p.Minutes).Take(1))
                    people.Add(Man(p, (d.Date is DateTime day ? day.AddDays(days).ToString("M월 d일") + "쯤 " : MidRecap.Length(days) + " 뒤 ") + "부상에서 돌아와요", 2));
                foreach (var p in MidRecap.Expiring(d).Where(p => p.Minutes > 0 && people.All(m => m.Name != MidRecap.ShortName(p.Name))).Take(3 - people.Count)) people.Add(Man(p, A3MidEnds(p), 3));
                foreach (var p in d.Players.Where(p => MidRecap.Available(p) && p.LoanIn == true && p.Appearances > 0 && people.All(m => m.Name != MidRecap.ShortName(p.Name))).OrderByDescending(p => p.Minutes).Take(Math.Min(1, 3 - people.Count)))
                    people.Add(Man(p, "임대가 끝나면 돌아가요", 4));
            }
            page.People = people.ToArray();
            return page;
        }

        private static string A3MidWhen(MatchResult m) => (m.Date is DateTime day ? day.Month + "." + day.Day + " " : "") + (m.Home ? "홈" : "원정");
        private string A3MidEnds(PlayerSeason p) => MidRecap.MonthsLeft(Rx.Data, p) is int m && m > 0 ? $"계약이 {m}개월 남았어요" : "계약이 이번 달에 끝나요";

        // ---------- 겨울 이적시장 ----------
        private sealed class A3MidJob { internal BoardArt.MidTask Face; internal string Head; internal PlayerSeason Man; internal MidRecap.Depth Spot; internal int Kind; }   // 0 keep, 1 find, 2 sell

        private BoardArt.MidPage A3MidWinter(out Action[] actions)
        {
            actions = Array.Empty<Action>();
            var d = Rx.Data; var race = new A3Race(Rx);
            if (d.Unavailable.Contains("players")) return null;
            var squad = MidRecap.Squad(d); var jobs = A3MidJobs(squad);
            if (squad.Length == 0 && jobs.Count == 0) return null;   // no line-up and nothing to decide: the ordinary boxes say what is there
            int? days = MidRecap.DaysToWindow(d); var open = MidRecap.WindowOpen(d.Season);
            var page = new BoardArt.MidPage { Kind = 2, Tasks = jobs.Select(j => j.Face).ToArray(),
                Title = days is not int n ? "이적시장 준비" : n > 0 ? $"겨울 이적시장, {n}일 뒤에 열려요" : n == 0 ? "겨울 이적시장이 오늘 열려요" : "겨울 이적시장이 열려 있어요",
                Right = open is DateTime from ? $"{from.Month}월 {from.Day}일부터 {from.AddMonths(1).Month}월 1일쯤까지" : A3MidRight(),
                TaskHead = jobs.Count > 0 ? $"겨울에 할 일 {A3Count10(jobs.Count)} 가지" : "겨울에 할 일" };
            _a3MidTask = Math.Clamp(_a3MidTask, 0, Math.Max(0, jobs.Count - 1)); page.Pick = _a3MidTask;
            actions = jobs.Select((_, i) => (Action)(() => { if (_a3MidTask == i) return; _a3MidTask = i; RxRefresh(); })).ToArray();
            page.Spots = A3MidSpots((p, man) =>
            {
                var job = p == null ? null : jobs.FirstOrDefault(j => j.Kind < 2 && j.Man == p);
                return job == null ? (A3MidRate(p), 0, jobs.Count > 0) : (job.Kind == 0 && MidRecap.MonthsLeft(d, p) is int m ? m + "개월" : A3MidRate(p), job.Face.Tone, false);
            });
            if (jobs.Count > 0) { var job = jobs[_a3MidTask]; page.RoadHead = job.Head + ", 세 가지 길"; page.Roads = A3MidRoads(job, squad); }
            else page.RoadHead = "모든 자리가 든든해요";

            var sell = jobs.FirstOrDefault(j => j.Kind == 2)?.Man; var money = new List<(string, string, string, int)>();
            if (!d.Unavailable.Contains("finances"))
            {
                if (d.TransferBudget is double budget && budget >= 0) money.Add(("이적 예산", A3Money(budget), "쓸 수 있는 돈", 0));
                if (d.WageBudgetRemaining is double room)
                {
                    money.Add(("한 주 주급 여유", A3Money(room), "지금", room < 0 ? 3 : 0));
                    if (sell != null && A3WageValue(sell) is double wage && wage > 0) money.Add((MidRecap.ShortName(sell.Name) + " 보내면", A3Shown(room * A3MoneyRate() + wage), "늘어난 주급 여유", 2));
                }
            }
            if (money.Count == 0) money.Add(("계약 6개월 이내", MidRecap.Expiring(d).Length + "명", "재정은 아직 읽지 못했어요", 0));
            page.Money = money.ToArray();
            if (open is DateTime first && race.CompleteTable)
            {
                var start = d.Date is DateTime today && today > first ? today : first;
                var games = race.Remaining.Where(m => m.Date is DateTime day && day >= start && day <= first.AddDays(31)).ToArray();
                page.Games = games.Take(7).Select(m => (A3MidWhen(m), race.Opponents.TryGetValue(m.Opponent, out var t) ? t.Position : 0, m.Opponent, t == null ? -1 : A3Story.Tier(t.Position, race.Table.Length))).ToArray();
                page.GamesHead = $"시장이 열려 있는 동안 리그 {A3Count10(games.Length)} 경기";
            }
            return page;
        }

        // At most three jobs: a contract that ends, the place the season's own numbers ask for, a wage that does not play.
        private List<A3MidJob> A3MidJobs(MidRecap.Depth[] squad)
        {
            var d = Rx.Data; var jobs = new List<A3MidJob>();
            MidRecap.Depth Of(PlayerSeason p) => squad.FirstOrDefault(s => s.First.Contains(p)) ?? squad.FirstOrDefault(s => s.Backup.Contains(p));
            BoardArt.MidTask Card(PlayerSeason p, string tag, string title, string note, int tone) => new() { Tag = tag, Title = title, Note = note, Face = A3MidFace(p), Letter = p == null ? "?" : A3MidMark(p, p.Name), Tone = tone };
            int most = d.Players.Where(MidRecap.Available).Select(p => p.Minutes).DefaultIfEmpty(0).Max();
            var ending = MidRecap.Expiring(d).FirstOrDefault(p => p.Minutes > 0 && p.Minutes * 5 >= most * 2);
            if (ending != null)
            {
                var spot = Of(ending); string where = spot?.Name ?? "주전";
                jobs.Add(new A3MidJob { Kind = 0, Man = ending, Spot = spot, Head = spot != null ? where : MidRecap.ShortName(ending.Name), Face = Card(ending, where, MidRecap.ShortName(ending.Name) + " 재계약", A3MidEnds(ending), 4) });
            }
            // the season's goals first, then the squad room's own scores (they weigh cover and age as well)
            var finds = new List<A3MidJob>(); var places = MidRecap.LeaguePlaces(d, null);
            foreach (var x in places.Where(x => x.Name is "득점" or "실점" && x.Quarter >= 2).OrderByDescending(x => x.Rank))
            {
                bool goals = x.Name == "득점";
                var spot = squad.Where(s => goals ? s.Spot is "ST" or "CAM" or "RW" or "LW" : s.Spot is "GK" or "CB" or "RB" or "LB").Where(s => s.Rating > 0).OrderBy(s => goals && s.Spot != "ST" ? 1 : 0).ThenBy(s => s.Rating).FirstOrDefault();
                if (spot == null) continue;
                var man = spot.First.OrderBy(p => RecapRcx.PlayerPage.Rated(p) ? p.AverageRating : 9d).FirstOrDefault();
                finds.Add(new A3MidJob { Kind = 1, Man = man, Spot = spot, Head = spot.Name, Face = Card(man, spot.Name, goals ? "골 넣을 선수 찾기" : "골문 앞을 지킬 선수 찾기", $"{x.Value}{(goals ? "" : " 내줬고")}, 리그 {x.Rank}위예요", 3) });
            }
            foreach (var spot in squad.Where(s => s.Level < 2 && finds.All(f => f.Spot != s) && s != jobs.FirstOrDefault()?.Spot).OrderBy(s => s.Level).ThenBy(s => s.Score))
            {
                var man = spot.First.OrderBy(p => RecapRcx.PlayerPage.Rated(p) ? p.AverageRating : 9d).FirstOrDefault();
                finds.Add(new A3MidJob { Kind = 1, Man = man, Spot = spot, Head = spot.Name, Face = Card(man, spot.Name, spot.Name + " 보강", spot.Why.FirstOrDefault() ?? "주전과 백업의 평점이 낮아요", 3) });
            }
            var spare = MidRecap.Unused(d).FirstOrDefault(p => p.LoanIn != true && p != ending && A3WageValue(p) > 0);
            jobs.AddRange(finds.Take(3 - jobs.Count - (spare != null ? 1 : 0)));
            if (spare != null) jobs.Add(new A3MidJob { Kind = 2, Man = spare, Spot = Of(spare), Head = MidRecap.ShortName(spare.Name), Face = Card(spare, "내보낼 선수", MidRecap.ShortName(spare.Name) + " 보내기", $"{spare.Minutes}분, 주급 {A3Wage(spare)}", 1) });
            return jobs;
        }

        private BoardArt.MidRoad[] A3MidRoads(A3MidJob job, MidRecap.Depth[] squad)
        {
            var d = Rx.Data; var p = job.Man; var roads = new List<BoardArt.MidRoad>();
            string name = p == null ? job.Head : MidRecap.ShortName(p.Name);
            BoardArt.MidRoad Own(string title, string note, string big, string side, int tone) => new() { Name = title, Note = note, Big = big, Side = side, Tone = tone, Face = A3MidFace(p), Letter = p == null ? "?" : A3MidMark(p, p.Name) };
            var behind = job.Spot?.Backup.FirstOrDefault(b => b != p);
            string back = behind == null ? "뒤 선수 없음" : A3MidRate(behind) is { Length: > 0 } rate ? "뒤 선수 " + rate : "뒤 선수 " + MidRecap.ShortName(behind.Name);
            if (job.Kind == 2)
            {
                string wage = A3Wage(p); var ahead = job.Spot?.First.FirstOrDefault(b => b != p);
                roads.Add(Own("이적시키기", p.ContractEnd is DateTime end ? $"계약 {end.Year}년 {end.Month}월까지" : p.Age + "세", A3Range(p.ValueMin, p.ValueMax) ?? "몸값 모름", "주급 " + wage + " 비어요", 2));
                roads.Add(Own("임대 보내기", "뛸 곳을 찾아 줘요", "주급 일부", "몫은 협상에서", 5));
                roads.Add(Own("남겨 두기", ahead != null ? $"앞 선수 {MidRecap.ShortName(ahead.Name)} {A3MidRate(ahead)}".TrimEnd() : "자리 경쟁", $"전반기 {p.Minutes}분", "주급 그대로", 5));
                return roads.ToArray();
            }
            string form = A3Join(A3MidRate(p) is { Length: > 0 } r ? "평점 " + r : null, back).Replace("  ·  ", ", ");
            roads.Add(job.Kind == 0 ? Own(name + " 잡기", form, "이적료 0원", "주급은 재계약에서", 0) : Own(name + " 계속 믿기", form, "이적료 0원", "지금 그대로", 0));
            // the club's own scouting only, at our squad's level: the best graded one we can pay (the cheaper of equals), then the youngest of the well-graded
            var list = job.Spot == null ? new List<MidRecap.Candidate>() : MidRecap.Candidates(d, new[] { job.Spot }, 12, A3MidPrice, A3MidBudget()).ToList();
            double Price(MidRecap.Candidate c) => A3MidPrice(c.Player.ValueMin ?? c.Player.ValueMax) ?? double.MaxValue;
            double have = A3MidBudget() ?? double.MaxValue;
            var cheap = list.OrderBy(c => Price(c) > have).ThenBy(c => MidRecap.GradeOrder(c.Grade)).ThenBy(Price).FirstOrDefault();
            var young = list.Where(c => c != cheap && c.Player.Age > 0).OrderBy(c => c.Player.Age <= 25 ? 0 : 1).ThenBy(c => MidRecap.GradeOrder(c.Grade)).ThenBy(c => c.Player.Age).FirstOrDefault() ?? list.FirstOrDefault(c => c != cheap);
            foreach (var c in new[] { cheap, young }.Where(c => c != null))
            {
                var q = c.Player; var (side, tone) = A3MidFits(q);
                roads.Add(new BoardArt.MidRoad { Name = q.Name, Letter = A3First(q.Name), Note = A3Join(q.Age > 0 ? q.Age + "세" : null, q.ClubName, side != null ? c.Grade : null).Replace("  ·  ", ", "),
                    Big = A3Range(q.ValueMin, q.ValueMax) ?? "몸값 모름", Side = side ?? (c.Grade != null ? "스카우트 " + c.Grade : c.OnList ? "영입 명단" : ""), Tone = tone });
            }
            if (roads.Count < 3) roads.Add(new BoardArt.MidRoad { Name = list.Count == 0 ? "새 얼굴 찾기" : "더 찾아보기", Letter = "+", Note = list.Count == 0 ? "우리 팀 수준에 맞는 스카우트 보고서가 더 필요해요" : "이 자리 스카우트 보고서가 더 필요해요", Big = "후보 " + list.Count + "명", Side = "스카우트 배정", Tone = 5 });
            return roads.ToArray();
        }

        /// <summary>A price text in the money FM shows; null when it is written in another money, so it is never compared wrongly.</summary>
        private double? A3MidPrice(string text)
        {
            if (!A3UsableName(text)) return null;
            A3MoneyInit();
            return text.Contains(_a3Unit ?? "£") && SeasonDataBuilder.ShownMoney(text) is double n && n >= 0 ? n : null;
        }

        /// <summary>The transfer budget in the money FM shows; null when it is not read.</summary>
        private double? A3MidBudget() => Rx.Data.Unavailable.Contains("finances") || Rx.Data.TransferBudget is not double budget || budget < 0
            ? null : budget * A3MoneyRate();

        private (string, int) A3MidFits(PlayerSeason p)
        {
            var d = Rx.Data;
            if (d.Unavailable.Contains("finances") || d.TransferBudget is not double budget || budget < 0) return (null, 5);
            double have = budget * A3MoneyRate(); double? low = A3MidPrice(p.ValueMin) ?? A3MidPrice(p.ValueMax), high = A3MidPrice(p.ValueMax) ?? low;
            return low is not double l ? (null, 5) : high <= have ? ("예산 안에 들어요", 2) : l > have ? ("예산보다 비싸요", 3) : ("예산에 빠듯해요", 4);
        }
    }
}
