using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace SeasonReview
{
    // mid-look-v1: what the middle of 전반기 and 겨울 이적시장 says in the picked look (BoardArt.RecapMidLook.cs paints it). Minutes, goals and
    // expected goals come from the page's match archive (MidBook); without them the ordinary middle, the eleven, stays. Nothing is predicted.
    internal sealed partial class ReportPanel
    {
        private bool _a3MidEleven;   // the switch in the middle stands on '선발 11명', kept for this session
        private readonly Dictionary<string, ArtworkImage> _a3Shots = new();   // goal pictures on show, one entry each, so a repaint loads nothing twice

        private BoardArt.PageLook A3MidPageLook => _a3Paint == 1 ? BoardArt.PageLook.App : _a3Paint == 2 ? BoardArt.PageLook.Clean : _a3Paint == 3 ? BoardArt.PageLook.Graph : BoardArt.PageLook.Cast;

        private void A3MidCoreOf(BoardArt.MidPage page, BoardArt.PageLook look, ref Action[] actions)
        {
            page.Core = look == BoardArt.PageLook.Cast || page.Kind == 1 ? null : page.Kind == 0
                ? look == BoardArt.PageLook.Graph ? A3MidMinutes() : look == BoardArt.PageLook.Clean ? A3MidOneMatch() : A3MidGames()
                : look == BoardArt.PageLook.Graph ? A3MidPairs() : look == BoardArt.PageLook.Clean ? A3MidOnePlace() : A3MidWages();
            if (page.Core == null) return;
            page.Core.Pitch = _a3MidEleven && page.Spots.Length > 0;
            if (page.Spots.Length == 0) return;   // no line-up to switch to
            page.Core.Act = actions.Length;
            actions = actions.Append(() => { _a3MidEleven = !_a3MidEleven; RxRefresh(); }).ToArray();
        }

        private MidBook.Game[] A3MidBook() => Rx.Flow.Matches.Select(m => MidBook.Find(Rx.Data.Club, m)).ToArray();
        private static string A3MidDay(DateTime? day) => day is DateTime d ? d.Month + "월 " + d.Day + "일" : "";
        /// <summary>을 or 를, 이 or 가 …: by the last sound; after a name in Latin letters or a digit nothing is guessed.</summary>
        private static string A3MidTail(string word, string closed, string open) => string.IsNullOrEmpty(word) || word[^1] is < '가' or > '힣' ? "" : (word[^1] - '가') % 28 != 0 ? closed : open;

        // ---------- 전반기, 데이터 그래픽 ----------
        private BoardArt.MidCore A3MidMinutes()
        {
            var games = Rx.Flow.Matches; var book = A3MidBook(); var states = book.Select(MidBook.Minutes).ToArray();
            int seen = states.Count(s => s != null); if (seen < 3 || seen * 2 < games.Length) return null;
            var sums = new int[3]; foreach (var s in states) if (s != null) foreach (var v in s) sums[1 - v]++;
            double times = sums[2] > 0 ? (double)sums[0] / sums[2] : 0;
            string head = sums[2] == 0 ? sums[0] > 0 ? "한 번도 뒤지지 않았어요" : "앞서지도 뒤지지도 않았어요" : sums[0] == 0 ? "아직 앞선 시간이 없어요"
                : times >= 2 ? "뒤진 시간의 " + (times >= 5 ? "다섯" : times >= 4 ? "네" : times >= 3 ? "세" : "두") + " 배 넘게 앞서 있었어요"
                : times > 1.05 ? "뒤진 시간보다 앞선 시간이 길어요" : times >= .95 ? "앞선 시간과 뒤진 시간이 비슷해요" : "앞선 시간보다 뒤진 시간이 길어요";
            return new BoardArt.MidCore { Kind = 1, Tab = "1분씩", Head = head, Sums = sums,
                Note = seen < games.Length ? $"{games.Length}경기 가운데 골 시간이 남은 {seen}경기를 1분씩 셌어요. 막대 하나가 한 경기예요." : $"{seen}경기를 1분씩 셌어요. 막대 하나가 한 경기예요.",
                Stripes = games.Select((m, i) => new BoardArt.MidStripe { State = states[i], Result = m.Outcome, Team = m.Opponent, Goals = states[i] == null ? Array.Empty<(int, bool)>() : book[i].Goals.Select(g => (g.Min, g.Us)).ToArray() }).ToArray() };
        }

        // ---------- 전반기, 깔끔 화이트 ----------
        private BoardArt.MidCore A3MidOneMatch()
        {
            var games = Rx.Flow.Matches; var book = A3MidBook(); BoardArt.MidCore best = null; double most = 0;
            for (int i = 0; i < games.Length; i++)
            {
                var g = book[i]; var m = games[i]; if (g is not { Full: true } || m.Outcome != 'W') continue;
                var goals = g.Goals.OrderBy(x => x.Min).ToArray(); int us = 0, them = 0, low = 0; MidBook.Goal win = null;
                foreach (var x in goals) { if (x.Us) us++; else them++; low = Math.Min(low, us - them); if (x.Us && us == g.Against + 1) win = x; }   // the goal that beat all they scored
                if (win == null) continue;
                int margin = g.For - g.Against; bool late = win.Min >= 80 && margin <= 2, back = low < 0;
                double worth = (late ? win.Min : 0) + (back ? 40 - 10 * low : 0) + margin * 8 + (g.Photo != null ? 25 : 0) + i * .01;
                if (worth <= most) continue;
                most = worth;
                string who = MidRecap.ShortName(win.Who); var man = Rx.Data.Players.FirstOrDefault(p => p != null && p.Name == win.Who);
                best = new BoardArt.MidCore { Kind = 2, Tab = "한 경기", Photo = g.Photo, Score = g.For + "-" + g.Against, Note = "전반기의 한 경기, " + A3MidDay(m.Date) + (m.Home ? " 홈" : " 원정"),
                    Head = late ? win.At + "분에 이겼어요." : back ? low < -1 ? $"{-low}골 뒤지다 뒤집었어요." : "먼저 내주고 뒤집었어요." : margin >= 3 ? margin + "골 차로 이겼어요." : win.At + "분 골로 이겼어요.",
                    Line = $"{m.Opponent}전" + (who.Length > 0 ? ", 결승골 " + who : ""),
                    Face = man == null && who.Length == 0 ? null : new BoardArt.MidMan { Name = who, Face = A3MidFace(man), Letter = A3MidMark(man, who), Note = win.At + "분 결승골" },
                    Goals = goals.Select(x => (x.Min, x.At, MidRecap.ShortName(x.Who), x.Us)).ToArray() };
            }
            return best;
        }

        // ---------- 전반기, 야고비 앱 ----------
        private BoardArt.MidCore A3MidGames()
        {
            var games = Rx.Flow.Matches; if (games.Length == 0) return null;
            var book = A3MidBook(); var ways = A3GraphRead()?.Ours; if (ways != null && ways.Length != games.Length) ways = null;
            string One(double v) => v.ToString("0.0", CultureInfo.InvariantCulture);
            string Scorers(MidBook.Game g) => g == null ? null : string.Join(", ", g.Goals.Where(x => x.Us && x.Who.Length > 0).GroupBy(x => MidRecap.ShortName(x.Who)).Select(x => x.Key + " " + string.Join("·", x.Select(y => y.At))));
            int from = Math.Max(0, games.Length - 18); var xg = book.Where(g => g is { Xg: not null, Xa: not null }).ToArray();
            string score = xg.Length > 0 ? $"경기당 기대 득점 {(xg.Average(g => g.Xg.Value)).ToString("0.00", CultureInfo.InvariantCulture)}, 상대는 {(xg.Average(g => g.Xa.Value)).ToString("0.00", CultureInfo.InvariantCulture)}" + (xg.Length < games.Length ? $" ({xg.Length}경기)" : "") : "골과 순위를 한 줄씩 봐요";
            return new BoardArt.MidCore { Kind = 3, Tab = "경기 표", Head = from > 0 ? $"최근 {games.Length - from}경기를 한 표에" : games.Length + "경기를 한 표에", Note = score,
                Cols = new[] { "R", "날짜", "상대", "결과", book.Any(g => g?.Goals.Length > 0) ? "우리 골" : "", xg.Length > 0 ? "기대 득점" : "", book.Any(g => g?.Shots != null) ? "슈팅" : "", ways != null ? "순위" : "" },
                Lines = games.Select((m, i) => (m, i)).Skip(from).Select(p => { var (m, i) = p; var g = book[i]; return new BoardArt.MidRow { Tone = m.Outcome == 'W' ? 2 : m.Outcome == 'L' ? 3 : 0, Cells = new[] {
                    (i + 1).ToString(), m.Date is DateTime d ? d.Month + "." + d.Day : "", m.Opponent + (m.Home ? " 홈" : " 원정"), m.GoalsFor + "-" + m.GoalsAgainst, Scorers(g),
                    g is { Xg: double a, Xa: double b } ? One(a) + "-" + One(b) : null, g is { Shots: int s, Faced: int t } ? s + "-" + t : null, ways != null ? ways[i] + "위" : null } }; }).ToArray() };
        }

        // ---------- 겨울, 데이터 그래픽 ----------
        private double A3MidMean(IEnumerable<PlayerSeason> men) { var rated = men.Where(p => p != null && RecapRcx.PlayerPage.Rated(p)).ToArray(); return rated.Length == 0 ? 0 : rated.Average(p => p.AverageRating); }

        private BoardArt.MidCore A3MidPairs()
        {
            var squad = MidRecap.Squad(Rx.Data); if (squad.Count(s => s.Rating > 0) < 4) return null;
            string Names(IEnumerable<PlayerSeason> men, double rate) => string.Join(", ", men.Select(p => MidRecap.ShortName(p.Name))) + (rate > 0 ? " " + A3PlayerRate(rate) : "");
            var pairs = squad.Select(s => { var back = s.Backup.Where(RecapRcx.PlayerPage.Rated).OrderByDescending(p => p.AverageRating).FirstOrDefault(); double b = back?.AverageRating ?? 0;
                return (Spot: s, Gap: s.Rating > 0 && b > 0 ? s.Rating - b : 0, Pair: new BoardArt.MidPair { Spot = s.Name, A = s.Rating, B = b, First = Names(s.First, s.Rating), Second = back != null ? "백업 " + Names(new[] { back }, b) : "평점 있는 백업 없음" }); }).ToArray();
            var wide = pairs.Where(p => p.Gap > 0).OrderByDescending(p => p.Gap).FirstOrDefault(); var bare = pairs.Where(p => p.Pair.B <= 0).ToArray();
            var better = pairs.Where(p => p.Gap < -.05).OrderBy(p => p.Gap).FirstOrDefault();
            foreach (var p in pairs) if (p.Pair == wide.Pair && p.Gap >= .2 || p.Pair.B <= 0 || p.Pair == better.Pair) p.Pair.Tone = 1;
            string head = bare.Length > 0 ? bare.Length == 1 ? $"{bare[0].Spot.Name}{A3MidTail(bare[0].Spot.Name, "은", "는")} 뒤를 받칠 선수가 없어요" : $"{A3Count10(bare.Length)} 자리는 뒤를 받칠 선수가 없어요"
                : better.Pair != null ? $"{better.Spot.Name}{A3MidTail(better.Spot.Name, "은", "는")} 백업 평점이 더 높아요" : wide.Pair != null ? $"주전과 백업 차이는 {wide.Spot.Name}{A3MidTail(wide.Spot.Name, "이", "가")} 가장 커요" : "자리마다 주전과 백업";
            return new BoardArt.MidCore { Kind = 4, Tab = "자리마다", Head = head, Note = "채운 점은 주전 평균 평점, 빈 점은 가장 좋은 백업이에요.", Pairs = pairs.Select(p => p.Pair).ToArray() };
        }

        // ---------- 겨울, 깔끔 화이트 ----------
        private BoardArt.MidCore A3MidOnePlace()
        {
            var d = Rx.Data; var squad = MidRecap.Squad(d); var jobs = A3MidJobs(squad); if (jobs.Count == 0) return null;
            var job = jobs[Math.Clamp(_a3MidTask, 0, jobs.Count - 1)]; if (job.Man == null) return null;
            BoardArt.MidMan Man(PlayerSeason p, string role) => new() { Name = MidRecap.ShortName(p.Name), Face = A3MidFace(p), Letter = A3MidMark(p, p.Name), Big = A3MidRate(p) is { Length: > 0 } r ? "평점 " + r : "평점 없음", Note = $"{role}, {p.Appearances}경기 {p.Minutes:#,0}분" };
            var others = (job.Spot == null ? Array.Empty<PlayerSeason>() : job.Spot.First.Concat(job.Spot.Backup).Where(p => p != job.Man).ToArray());
            string Role(PlayerSeason p) => job.Spot != null && job.Spot.First.Contains(p) ? "주전" : "백업";
            var facts = new List<string>(); string name = MidRecap.ShortName(job.Man.Name);
            if (job.Kind == 0) facts.Add(A3MidEnds(job.Man)); else if (job.Face.Note is { Length: > 0 } why) facts.Add(why);
            var mine = A3Wage(job.Man); if (mine != null && job.Kind != 2) facts.Add($"{name}의 주급은 {mine}이에요"); else if (job.Spot?.Why.FirstOrDefault() is { } more && !facts.Contains(more)) facts.Add(more);
            return new BoardArt.MidCore { Kind = 5, Tab = "한 자리", Note = job.Kind == 0 ? "이번 겨울에 먼저 붙잡을 사람" : job.Kind == 1 ? "이번 겨울에 한 자리만 고른다면" : "이번 겨울에 길을 정할 사람",
                Head = (job.Kind == 1 && job.Spot != null ? job.Spot.Name : name) + ".", Two = new[] { Man(job.Man, Role(job.Man)) }.Concat(others.Take(job.Spot is { Need: > 1 } ? 2 : 1).Select(p => Man(p, Role(p)))).ToArray(), Facts = facts.ToArray() };
        }

        // ---------- 겨울, 야고비 앱 ----------
        private BoardArt.MidCore A3MidWages()
        {
            var d = Rx.Data; var men = d.Players.Where(p => MidRecap.Available(p) && A3WageValue(p) > 0).OrderByDescending(p => A3WageValue(p)).ToArray(); if (men.Length < 5) return null;
            var squad = MidRecap.Squad(d); var jobs = A3MidJobs(squad); var picked = jobs.Count > 0 ? jobs[Math.Clamp(_a3MidTask, 0, jobs.Count - 1)].Man : null;
            var show = men.Take(14).ToList(); if (picked != null && !show.Contains(picked) && men.Contains(picked)) show[^1] = picked;
            double top = A3WageValue(show[0]).Value, all = men.Sum(p => A3WageValue(p).Value); int soon = MidRecap.Expiring(d).Length;
            string Place(PlayerSeason p) => squad.FirstOrDefault(s => s.First.Contains(p) || s.Backup.Contains(p))?.Name ?? "";
            return new BoardArt.MidCore { Kind = 6, Tab = "주급 표", Head = "주급과 계약을 한 표에", Note = $"{men.Length}명에게 한 주에 {A3Shown(all)}" + (soon > 0 ? $", 6개월 안에 끝나는 계약 {soon}명" : ""), Side = men.Length > show.Count ? $"주급이 많은 {show.Count}명" : null,
                Cols = new[] { "선수", "자리", "주급", "평점", "계약 끝" },
                Lines = show.Select(p => new BoardArt.MidRow { On = p == picked, Bar = (float)(A3WageValue(p).Value / top), LastTone = MidRecap.MonthsLeft(d, p) is int left && left <= 6 ? 3 : 0,
                    Cells = new[] { MidRecap.ShortName(p.Name), Place(p), A3Wage(p), A3MidRate(p) is { Length: > 0 } r ? r : "", p.ContractEnd is DateTime end ? $"{end.Year}년 {end.Month}월" : "" } }).ToArray() };
        }

        private ArtworkImage A3Shot(string name)
        {
            if (_a3Shots.TryGetValue(name, out var had)) return had;
            return _a3Shots[name] = GoalPhotos.File(name) == null ? null : new ArtworkImage("image/jpeg", new Lazy<byte[]>(() => GoalPhotos.Read(name)));   // read by the decoder's own worker
        }
    }
}
